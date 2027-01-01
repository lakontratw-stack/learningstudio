(() => {
  "use strict";
  // 錄音檢查（家長專區 › 我念念看：系統聽 › 檢查錄音，網址 #mic-check）。
  // 2026-11-23：Mac 的 Safari 念完聽不到自己的聲音。這裡一次試好幾種收音和播放的方法，
  // 看是哪一步出問題，結果可以複製給我們（不含名字和學習內容）。
  // 第二版：第 1 次檢查發現單獨收音、播放都正常，問題應該出在和瀏覽器的語音一起用的時候，所以再加：
  // 第 2 步完全照「我念念看」的程式和家長的設定錄一次；第 3 步先播一次例句（瀏覽器的語音），播完馬上再錄一次；
  // 第 4、5 步（設定是雲端辨識時）在瀏覽器的語音辨識一起聽的時候，每 0.25 秒記一次 App 收到的音量。
  // 檢查時的錄音只在這個畫面的記憶體，不存下來、不送出；檢查完就關掉麥克風。
  const L = (window.LS = window.LS || {});
  const g = window;
  const AC = () => g.AudioContext || g.webkitAudioContext;
  const clock = () => (g.performance && typeof g.performance.now === "function" ? g.performance.now() : Date.now());
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const name = (err) => (err ? `${err.name || "Error"}${err.message ? ": " + err.message : ""}` : "unknown");
  const tryIt = (fn, fallback = null) => {
    try {
      return fn();
    } catch (_) {
      return fallback;
    }
  };
  const db = (x) => (x > 0 ? Math.round(20 * Math.log10(x)) : -Infinity);

  function supported() {
    return Boolean(g.navigator && g.navigator.mediaDevices && typeof g.navigator.mediaDevices.getUserMedia === "function" && AC());
  }

  // 收到的取樣：多長、多大聲、最大、是不是全是 0（Safari 有時候收到的是一片 0）
  function measure(parts, len, rate) {
    if (!len) return { seconds: 0, rms: -Infinity, peak: 0, zeros: 1 };
    let sum = 0;
    let peak = 0;
    let zeros = 0;
    for (const p of parts)
      for (let i = 0; i < p.length; i++) {
        const v = p[i];
        sum += v * v;
        const a = Math.abs(v);
        if (a > peak) peak = a;
        if (v === 0) zeros++;
      }
    return { seconds: rate ? len / rate : 0, rms: db(Math.sqrt(sum / len)), peak: Math.round(peak * 1000) / 1000, zeros: zeros / len };
  }
  function joined(parts, len) {
    const out = new Float32Array(len);
    let o = 0;
    for (const p of parts) {
      out.set(p, o);
      o += p.length;
    }
    return out;
  }

  // A、C：ScriptProcessor 直接收取樣（App 用的方法）
  function tapProcessor(ac, src) {
    const r = { ok: false, calls: 0, parts: [], len: 0, rate: ac.sampleRate, err: "", stop() {} };
    try {
      const proc = ac.createScriptProcessor(2048, 1, 1);
      const mute = ac.createGain();
      mute.gain.value = 0;
      proc.onaudioprocess = (e) => {
        if (r.stopped) return;
        r.calls++;
        const d = e.inputBuffer.getChannelData(0);
        r.parts.push(new Float32Array(d));
        r.len += d.length;
      };
      src.connect(proc);
      proc.connect(mute);
      mute.connect(ac.destination);
      r.stop = () => {
        r.stopped = true;
        tryIt(() => {
          proc.onaudioprocess = null;
          proc.disconnect();
          mute.disconnect();
        });
      };
      r.ok = true;
    } catch (err) {
      r.err = name(err);
    }
    return r;
  }
  // B：AnalyserNode 每 50 毫秒看一次音量（也拿來畫音量條）
  function tapAnalyser(ac, src, onLevel) {
    const r = { ok: false, polls: 0, max: 0, sum: 0, err: "", stop() {} };
    try {
      const an = ac.createAnalyser();
      an.fftSize = 2048;
      src.connect(an);
      const f = new Float32Array(an.fftSize);
      const b = new Uint8Array(an.fftSize);
      const t = setInterval(() => {
        let s = 0;
        if (typeof an.getFloatTimeDomainData === "function") {
          an.getFloatTimeDomainData(f);
          for (let i = 0; i < f.length; i++) s += f[i] * f[i];
        } else {
          an.getByteTimeDomainData(b);
          for (let i = 0; i < b.length; i++) s += ((b[i] - 128) / 128) ** 2;
        }
        const rms = Math.sqrt(s / an.fftSize);
        r.polls++;
        r.sum += rms;
        if (rms > r.max) r.max = rms;
        if (typeof onLevel === "function") onLevel(Math.min(1, rms * 4));
      }, 50);
      r.stop = () => {
        clearInterval(t);
        tryIt(() => src.disconnect(an));
      };
      r.ok = true;
    } catch (err) {
      r.err = name(err);
    }
    return r;
  }
  // E、F：MediaRecorder（分段交資料、不分段），記下每一段多大、停了以後資料什麼時候到
  function tapRecorder(stream, slice) {
    const r = { ok: false, slice, type: "", sizes: [], chunks: [], err: "", stopAt: null, lastAt: null, asked: 0, stop() {} };
    r.done = Promise.resolve();
    if (typeof g.MediaRecorder !== "function") {
      r.err = "沒有 MediaRecorder";
      return r;
    }
    try {
      const rec = new g.MediaRecorder(stream);
      r.type = rec.mimeType || "";
      rec.ondataavailable = (e) => {
        const size = e.data ? e.data.size : 0;
        r.sizes.push(size);
        if (size) r.chunks.push(e.data);
        if (!r.type && e.data && e.data.type) r.type = e.data.type;
        if (r.asked) r.lastAt = Math.round(clock() - r.asked);
      };
      r.done = new Promise((res) => {
        rec.onstop = () => {
          r.stopAt = Math.round(clock() - r.asked);
          res();
        };
      });
      rec.onerror = (e) => (r.err = "onerror " + name(e && e.error));
      if (slice) rec.start(slice);
      else rec.start();
      r.stop = () => {
        r.asked = clock();
        try {
          if (rec.state !== "inactive") rec.stop();
        } catch (err) {
          r.err = name(err);
        }
      };
      r.ok = true;
    } catch (err) {
      r.err = name(err);
    }
    return r;
  }
  // 錄好的檔案解不解得開（Web Audio）
  function decode(ac, blob) {
    return new Promise((resolve) => {
      const done = (x) => resolve(x);
      blob
        .arrayBuffer()
        .then((buf) => {
          let settled = false;
          const ok = (b) => {
            if (settled) return;
            settled = true;
            const ch = b.getChannelData(0);
            done({ ok: true, seconds: Math.round(b.duration * 100) / 100, rms: measure([ch], ch.length, b.sampleRate).rms });
          };
          const fail = (err) => {
            if (settled) return;
            settled = true;
            done({ ok: false, err: name(err) });
          };
          try {
            const p = ac.decodeAudioData(buf, ok, fail);
            if (p && typeof p.then === "function") p.then(ok, fail);
          } catch (err) {
            fail(err);
          }
          setTimeout(() => fail({ name: "Timeout" }), 4000);
        })
        .catch((err) => done({ ok: false, err: name(err) }));
    });
  }

  // 一輪：拿麥克風、同時用幾種方法收音 seconds 秒、停下來、整理結果
  async function phase(ctxA, audio, seconds, opts, log) {
    const ph = { audio, seconds };
    const t = clock();
    let stream;
    try {
      if (L.Shadow && L.Shadow.free) L.Shadow.free();
      stream = await g.navigator.mediaDevices.getUserMedia({ audio });
    } catch (err) {
      ph.error = name(err);
      return ph;
    }
    ph.gumMs = Math.round(clock() - t);
    const track = stream.getAudioTracks()[0];
    if (track) {
      ph.track = {
        label: track.label,
        readyState: track.readyState,
        muted: track.muted,
        settings: tryIt(() => track.getSettings(), {}),
      };
      track.addEventListener("mute", () => log("麥克風 mute"));
      track.addEventListener("unmute", () => log("麥克風 unmute"));
      track.addEventListener("ended", () => log("麥克風 ended"));
    }
    ph.ctxA = [ctxA ? ctxA.state : "none"];
    if (ctxA && ctxA.state !== "running") {
      await Promise.race([tryIt(() => ctxA.resume(), Promise.resolve()), wait(400)]).catch(() => {});
      ph.ctxA.push(ctxA.state);
    }
    // C：拿到麥克風以後才建立的 AudioContext
    let ctxC = null;
    try {
      ctxC = new (AC())();
      ph.ctxC = [ctxC.state];
      if (ctxC.state !== "running") {
        await Promise.race([ctxC.resume(), wait(400)]).catch(() => {});
        ph.ctxC.push(ctxC.state);
      }
    } catch (err) {
      ph.ctxC = ["error " + name(err)];
    }
    const srcA = ctxA ? tryIt(() => ctxA.createMediaStreamSource(stream)) : null;
    const srcC = ctxC ? tryIt(() => ctxC.createMediaStreamSource(stream)) : null;
    const A = srcA ? tapProcessor(ctxA, srcA) : null;
    const B = srcA ? tapAnalyser(ctxA, srcA, opts.onLevel) : null;
    const C = srcC ? tapProcessor(ctxC, srcC) : null;
    const E = opts.recorders ? tapRecorder(stream, 500) : null;
    const F = opts.recorders ? tapRecorder(stream, 0) : null;
    for (let left = seconds; left > 0; left--) {
      if (typeof opts.onTick === "function") opts.onTick(left);
      await wait(1000);
    }
    if (typeof opts.onTick === "function") opts.onTick(0);
    for (const r of [E, F]) if (r) r.stop();
    await Promise.race([Promise.all([E && E.done, F && F.done].filter(Boolean)), wait(2000)]);
    await wait(800); // 停了以後才到的資料
    for (const r of [A, B, C]) if (r) r.stop();
    ph.ctxA.push(ctxA ? ctxA.state : "none");
    if (ctxC) ph.ctxC.push(ctxC.state);
    stream.getTracks().forEach((x) => x.stop());
    if (typeof opts.onLevel === "function") opts.onLevel(0);
    ph.rateA = ctxA ? ctxA.sampleRate : 0;
    ph.rateC = ctxC ? ctxC.sampleRate : 0;
    const proc = (r) => (r ? (r.ok ? { calls: r.calls, ...measure(r.parts, r.len, r.rate) } : { err: r.err }) : { err: "沒有建立" });
    ph.A = proc(A);
    ph.B = B ? (B.ok ? { polls: B.polls, max: db(B.max), avg: db(B.polls ? B.sum / B.polls : 0) } : { err: B.err }) : { err: "沒有建立" };
    ph.C = proc(C);
    for (const [k, r] of [
      ["E", E],
      ["F", F],
    ]) {
      if (!r) continue;
      const total = r.sizes.reduce((a, b) => a + b, 0);
      ph[k] = { type: r.type, sizes: r.sizes, total, stopAt: r.stopAt, lastAt: r.lastAt, err: r.err };
      if (total && ctxA) {
        const blob = new g.Blob(r.chunks, { type: r.type || "audio/mp4" });
        ph[k].decode = await decode(ctxA, blob);
        ph[k].blob = blob;
      }
    }
    // 播放測試用：最清楚的那份取樣
    const best = [A, C].filter((r) => r && r.ok && r.len).sort((a, b) => measure(b.parts, b.len, b.rate).rms - measure(a.parts, a.len, a.rate).rms)[0];
    if (best) ph.pcm = { data: joined(best.parts, best.len), rate: best.rate, from: best === A ? "A" : "C" };
    if (ctxC) tryIt(() => ctxC.close());
    return ph;
  }

  const SAY = "Hello, can you hear me? One, two, three.";
  const countdown = async (seconds, opts) => {
    for (let left = seconds; left > 0; left--) {
      if (typeof opts.onTick === "function") opts.onTick(left);
      await wait(1000);
    }
    if (typeof opts.onTick === "function") opts.onTick(0);
  };
  // 每 0.25 秒的音量（dB；全是 0 的格子加上 (0)）
  function slots(data, rate) {
    const out = [];
    const n = Math.max(1, Math.round(rate / 4));
    for (let i = 0; i < data.length; i += n) {
      let sum = 0;
      let zero = true;
      const end = Math.min(data.length, i + n);
      for (let k = i; k < end; k++) {
        sum += data[k] * data[k];
        if (data[k] !== 0) zero = false;
      }
      out.push(`${db(Math.sqrt(sum / (end - i)))}${zero ? "(0)" : ""}`);
    }
    return out;
  }
  // 念一次例句（和 App 的「聽例句」一樣用瀏覽器的英文語音），念完才回來：結果是 "播完了（毫秒）" 或原因
  function speakOnce(text) {
    return new Promise((resolve) => {
      const ss = g.speechSynthesis;
      if (!ss || typeof g.SpeechSynthesisUtterance !== "function") {
        resolve("沒有語音");
        return;
      }
      const t0 = clock();
      let over = false;
      const end = (m) => {
        if (over) return;
        over = true;
        clearTimeout(timer);
        resolve(`${m}（${Math.round(clock() - t0)}ms）`);
      };
      const timer = setTimeout(() => end("等太久"), 9000);
      try {
        const u = new g.SpeechSynthesisUtterance(text);
        u.lang = "en-US";
        u.rate = 0.85;
        const en = ss.getVoices().filter((v) => /^en/i.test(v.lang));
        const voice = en.find((v) => /^en[-_]US/i.test(v.lang) && v.localService) || en.find((v) => v.localService) || en[0];
        if (voice) u.voice = voice;
        u.onend = () => end("播完了");
        u.onerror = (e) => end("出錯 " + ((e && e.error) || ""));
        ss.cancel();
        ss.speak(u);
      } catch (err) {
        end("播不出來 " + name(err));
      }
    });
  }
  // 第 2、3 步：完全照「我念念看」錄一次（L.Shadow.record、L.Hear.listen／release／settle，用家長在這台裝置的設定）
  async function realFlow(seconds, opts, n) {
    const r = {
      kind: "real",
      n,
      mode: L.Hear ? L.Hear.mode() : "none",
      busyBefore: L.Hear && L.Hear.busy ? L.Hear.busy() : false,
      id: `check:${n}:${SAY}`,
    };
    if (!L.Shadow) {
      r.error = "沒有 L.Shadow";
      return r;
    }
    let listening = null;
    let started = null;
    const begun = new Promise((res) => (started = res));
    const done = L.Shadow.record(r.id, {
      kind: "sentence",
      limit: (seconds + 6) * 1000,
      onStart(limit, stream) {
        if (L.Hear) {
          listening = L.Hear.listen(SAY, { stream });
          r.via = listening.via;
          r.skip = listening.skip;
        }
        started();
      },
      onLevel: opts.onLevel,
      // 和 js/app.js 一樣：麥克風一直沒有聲音時，自己開麥克風的語音辨識（Safari）先停掉
      onSilent(reason, k) {
        if (!L.Hear || !listening) return false;
        listening = L.Hear.release(listening, k);
        if (listening.released) r.released = true;
        return Boolean(listening.via && L.Hear.shares());
      },
      onFinish(cancelled) {
        if (!listening) return;
        if (cancelled) listening.abort();
        else listening.stop();
      },
    });
    const failed = await Promise.race([begun.then(() => null), done.then(() => null, (err) => err)]);
    if (failed) {
      r.error = name(failed);
      r.trail = L.Shadow.trail ? L.Shadow.trail() : [];
      return r;
    }
    await countdown(seconds, opts);
    L.Shadow.finish();
    const clip = await Promise.race([done, wait(5000).then(() => "timeout")]).catch((err) => ({ error: name(err) }));
    if (clip === "timeout") r.error = "錄音沒有收尾（5 秒）";
    else if (clip && clip.error) r.error = clip.error;
    r.clip = clip && clip !== "timeout" && !clip.error ? { pcm: clip.pcm ? clip.pcm.length : 0, rate: clip.rate || 0, blob: clip.blob ? clip.blob.size : 0, type: clip.type || "", ms: clip.ms } : null;
    const x = r.clip ? await L.Shadow.samples(r.id).catch(() => null) : null;
    if (x) {
      r.level = measure([x.data], x.data.length, x.rate);
      r.slots = slots(x.data, x.rate);
      const a = L.Hear ? L.Hear.analyze(x.data, x.rate) : null;
      if (a) r.sound = { heard: a.heard, level: a.level, duration: Math.round(a.duration * 100) / 100 };
      if (L.Hear && L.Hear.settle) r.marked = L.Hear.settle(listening, a);
    }
    const rec = listening ? await listening.stop().catch(() => null) : null;
    if (rec)
      r.rec = {
        via: rec.via,
        error: rec.error || "",
        transcript: (rec.segments || []).map((alts) => (alts && alts[0] ? alts[0].transcript : "")).filter(Boolean).join(" | "),
      };
    r.busyAfter = L.Hear && L.Hear.busy ? L.Hear.busy() : false;
    r.trail = L.Shadow.trail ? L.Shadow.trail() : [];
    if (typeof opts.onLevel === "function") opts.onLevel(0);
    return r;
  }
  // 第 4、5 步：瀏覽器的語音辨識（雲端）一起聽的時候，App 收到的音量（每 0.25 秒一格）。
  // 先錄 1 秒（還沒有語音辨識），再開語音辨識聽 3 秒。audio 是麥克風的設定（降噪開著／關掉）。
  async function srTimeline(audio, opts, log) {
    const r = { kind: "sr", audio, slots: [], srAt: null, events: [] };
    const R = g.SpeechRecognition || g.webkitSpeechRecognition;
    if (!R) {
      r.error = "沒有語音辨識";
      return r;
    }
    let stream;
    try {
      if (L.Shadow && L.Shadow.free) L.Shadow.free();
      stream = await g.navigator.mediaDevices.getUserMedia({ audio });
    } catch (err) {
      r.error = name(err);
      return r;
    }
    const t0 = clock();
    const ev = (m) => r.events.push(`${Math.round(clock() - t0)}ms ${m}`);
    const track = stream.getAudioTracks()[0];
    if (track) {
      r.track = track.label;
      track.addEventListener("mute", () => ev("麥克風 mute"));
      track.addEventListener("unmute", () => ev("麥克風 unmute"));
      track.addEventListener("ended", () => ev("麥克風 ended"));
    }
    const ac = L.Shadow && typeof L.Shadow.unlock === "function" ? L.Shadow.unlock() : null;
    const src = ac ? tryIt(() => ac.createMediaStreamSource(stream)) : null;
    let slot = { sum: 0, n: 0, zeros: 0 };
    let proc = null;
    if (src)
      try {
        proc = ac.createScriptProcessor(2048, 1, 1);
        const mute = ac.createGain();
        mute.gain.value = 0;
        proc.onaudioprocess = (e) => {
          const d = e.inputBuffer.getChannelData(0);
          for (let i = 0; i < d.length; i++) {
            slot.sum += d[i] * d[i];
            if (d[i] === 0) slot.zeros++;
          }
          slot.n += d.length;
          if (typeof opts.onLevel === "function") opts.onLevel(Math.min(1, Math.sqrt(slot.sum / (slot.n || 1)) * 4));
        };
        src.connect(proc);
        proc.connect(mute);
        mute.connect(ac.destination);
      } catch (err) {
        r.error = "收不到取樣 " + name(err);
      }
    const timer = setInterval(() => {
      r.slots.push(slot.n ? `${db(Math.sqrt(slot.sum / slot.n))}${slot.zeros === slot.n ? "(0)" : ""}` : "—");
      slot = { sum: 0, n: 0, zeros: 0 };
    }, 250);
    let rec = null;
    const words = [];
    const start = () => {
      try {
        rec = new R();
        rec.lang = "en-US";
        rec.continuous = true;
        rec.interimResults = true;
        if ("processLocally" in rec) rec.processLocally = false;
        rec.onstart = () => ev("辨識 start");
        rec.onaudiostart = () => ev("辨識 audiostart");
        rec.onspeechstart = () => ev("辨識 speechstart");
        rec.onresult = (e) => {
          const list = e.results || [];
          for (let i = e.resultIndex || 0; i < list.length; i++) if (list[i] && list[i][0]) words[i] = list[i][0].transcript;
        };
        rec.onerror = (e) => ev("辨識 error " + (e && e.error));
        rec.onend = () => ev("辨識 end");
        r.srAt = r.slots.length;
        try {
          if (track && track.readyState === "live") {
            rec.start(track);
            r.withTrack = true;
          } else rec.start();
        } catch (_) {
          rec = new R();
          rec.lang = "en-US";
          rec.continuous = true;
          rec.interimResults = true;
          rec.onerror = (e) => ev("辨識 error " + (e && e.error));
          rec.onend = () => ev("辨識 end");
          rec.start();
          r.withTrack = false;
        }
        ev("開始辨識");
      } catch (err) {
        r.error = "語音辨識開不了 " + name(err);
      }
    };
    await countdownWith(1, opts, 3);
    start();
    await countdownWith(3, opts);
    if (typeof opts.onTick === "function") opts.onTick(0);
    try {
      if (rec) rec.stop();
    } catch (_) {
      // 已經停了
    }
    await wait(1500);
    clearInterval(timer);
    if (proc) tryIt(() => {
      proc.onaudioprocess = null;
      proc.disconnect();
      src.disconnect();
    });
    stream.getTracks().forEach((x) => x.stop());
    r.transcript = words.filter(Boolean).join(" ");
    if (typeof opts.onLevel === "function") opts.onLevel(0);
    if (log) log(`語音辨識一起聽（${audio.echoCancellation ? "降噪開著" : "降噪關掉"}）完成`);
    return r;
  }
  async function countdownWith(seconds, opts, offset = 0) {
    for (let left = seconds; left > 0; left--) {
      if (typeof opts.onTick === "function") opts.onTick(left + offset);
      await wait(1000);
    }
  }

  // 整個檢查：第 1 步和 App 一樣的麥克風設定，同時試 A–F；第 2 步完全照「我念念看」錄一次；
  // 第 3 步先播一次例句，播完馬上照「我念念看」再錄一次；
  // 設定是雲端辨識時，第 4、5 步看語音辨識一起聽的時候，App 收到的聲音（降噪開著、關掉各一次）。
  // opts.onPhase(key)：key 是 phase1、real1、tts、real2、sr1、sr2。
  // 要在按鈕的點擊裡呼叫（用的 AudioContext 要在點擊裡喚醒，和 App 一樣）。
  async function run(opts = {}) {
    const t0 = clock();
    const events = [];
    const log = (m) => events.push(`${Math.round(clock() - t0)}ms ${m}`);
    const ctxA = L.Shadow && typeof L.Shadow.unlock === "function" ? L.Shadow.unlock() : tryIt(() => new (AC())());
    const report = {
      at: new Date().toISOString(),
      ua: g.navigator.userAgent,
      origin: g.location ? g.location.origin : "",
      secure: g.isSecureContext !== false,
      recorder: typeof g.MediaRecorder === "function",
      worklet: Boolean(ctxA && ctxA.audioWorklet),
      ctxStart: ctxA ? ctxA.state : "none",
      mode: L.Hear ? L.Hear.mode() : "none",
      shares: L.Hear && L.Hear.shares ? L.Hear.shares() : null,
      busy: L.Hear && L.Hear.busy ? L.Hear.busy() : false,
      events,
      phases: [],
      real: [],
    };
    if (ctxA) ctxA.addEventListener("statechange", () => log("AudioContext → " + ctxA.state));
    const step = (key) => typeof opts.onPhase === "function" && opts.onPhase(key, report.mode);
    step("phase1");
    report.phases.push(await phase(ctxA, { echoCancellation: true, noiseSuppression: true }, opts.first || 3, { ...opts, recorders: true }, log));
    step("real1");
    report.real.push(await realFlow(opts.real || 3, opts, 1));
    step("tts");
    report.tts = await speakOnce(SAY);
    log("例句 " + report.tts);
    step("real2");
    report.real.push(await realFlow(opts.real || 3, opts, 2));
    if (report.mode === "cloud" || opts.sr) {
      step("sr1");
      report.sr = [await srTimeline({ echoCancellation: true, noiseSuppression: true }, opts, log)];
      step("sr2");
      report.sr.push(await srTimeline({ echoCancellation: false, noiseSuppression: false, autoGainControl: false }, opts, log));
    }
    report.ctxEnd = ctxA ? ctxA.state : "none";
    return report;
  }

  // 播放測試（要在按鈕的點擊裡呼叫）：結果是 "播完了" 或失敗的原因
  let playing = null;
  function stopTest() {
    if (playing) tryIt(playing);
    playing = null;
  }
  function wav(pcm, rate) {
    return L.Shadow && typeof L.Shadow.wav === "function" ? L.Shadow.wav(pcm, rate) : null;
  }
  function playElement(url) {
    return new Promise((resolve) => {
      const a = new g.Audio(url);
      let done = false;
      const end = (x) => {
        if (done) return;
        done = true;
        resolve(x);
      };
      a.onended = () => end("播完了");
      a.onerror = () => end("錯誤 " + (a.error ? a.error.code : ""));
      playing = () => {
        a.pause();
        end("停了");
      };
      try {
        const p = a.play();
        if (p && typeof p.then === "function") p.catch((err) => end("沒有播 " + name(err)));
      } catch (err) {
        end("沒有播 " + name(err));
      }
      setTimeout(() => end("時間到（沒有播完的通知）"), 12000);
    });
  }
  function play(kind, report) {
    stopTest();
    const ph = report && report.phases[0];
    const pcm = (ph && ph.pcm) || (report && report.phases[1] && report.phases[1].pcm);
    const ac = L.Shadow && typeof L.Shadow.unlock === "function" ? L.Shadow.unlock() : null;
    if (kind === "app1" || kind === "app2") {
      const k = kind === "app1" ? 0 : 1;
      const r = report && report.real && report.real[k];
      if (!r || !r.clip) return Promise.resolve(`第 ${k + 2} 步沒有錄到`);
      return L.Shadow.play(r.id).then((ok) => (ok === true ? "播完了" : ok === null ? "被打斷了" : "播不出來"));
    }
    if (kind === "speech") {
      return new Promise((resolve) => {
        try {
          const u = new g.SpeechSynthesisUtterance("Hello, can you hear me?");
          u.lang = "en-US";
          u.onend = () => resolve("播完了");
          u.onerror = (e) => resolve("錯誤 " + (e.error || ""));
          g.speechSynthesis.cancel();
          g.speechSynthesis.speak(u);
          playing = () => g.speechSynthesis.cancel();
        } catch (err) {
          resolve("沒有播 " + name(err));
        }
      });
    }
    if (kind === "pcm" || kind === "beep") {
      if (!ac) return Promise.resolve("沒有 AudioContext");
      if (kind === "pcm" && !pcm) return Promise.resolve("沒有收到取樣");
      return new Promise((resolve) => {
        const state0 = ac.state;
        const go = () => {
          try {
            let node;
            if (kind === "pcm") {
              const b = ac.createBuffer(1, pcm.data.length, pcm.rate);
              b.getChannelData(0).set(pcm.data);
              node = ac.createBufferSource();
              node.buffer = b;
            } else {
              node = ac.createOscillator();
              node.frequency.value = 660;
            }
            const gain = ac.createGain();
            gain.gain.value = kind === "beep" ? 0.2 : 1;
            node.connect(gain);
            gain.connect(ac.destination);
            node.onended = () => resolve(`播完了（AudioContext ${state0} → ${ac.state}）`);
            playing = () => tryIt(() => node.stop());
            node.start();
            if (kind === "beep") node.stop(ac.currentTime + 0.5);
            setTimeout(() => resolve(`時間到（AudioContext ${ac.state}）`), (kind === "pcm" ? pcm.data.length / pcm.rate : 0.5) * 1000 + 3000);
          } catch (err) {
            resolve("錯誤 " + name(err));
          }
        };
        if (ac.state === "running") go();
        else
          Promise.race([tryIt(() => ac.resume(), Promise.resolve()), wait(500)])
            .catch(() => {})
            .then(() => (ac.state === "running" ? go() : resolve(`AudioContext 沒有在跑（${ac.state}）`)));
      });
    }
    if (kind === "wav") {
      if (!pcm) return Promise.resolve("沒有收到取樣");
      const blob = wav(pcm.data, pcm.rate);
      if (!blob) return Promise.resolve("不能做 WAV");
      const url = g.URL.createObjectURL(blob);
      return playElement(url).then((x) => {
        tryIt(() => g.URL.revokeObjectURL(url));
        return x;
      });
    }
    if (kind === "file") {
      const blob = ph && ((ph.E && ph.E.blob) || (ph.F && ph.F.blob));
      if (!blob) return Promise.resolve("沒有錄好的檔案");
      const url = g.URL.createObjectURL(blob);
      return playElement(url).then((x) => {
        tryIt(() => g.URL.revokeObjectURL(url));
        return x;
      });
    }
    return Promise.resolve("不認得的測試");
  }

  // 複製給我們的文字（不含名字和學習內容）
  const TESTS = [
    ["app1", "照「我念念看」播第 2 步錄的"],
    ["app2", "照「我念念看」播第 3 步錄的（先播過例句）"],
    ["pcm", "Web Audio 播第 1 步收到的聲音"],
    ["wav", "<audio> 播收到的聲音（WAV）"],
    ["file", "<audio> 播錄好的檔案"],
    ["beep", "Web Audio 嗶一聲"],
    ["speech", "瀏覽器念 Hello（標準發音用的）"],
  ];
  function text(report, answers = {}) {
    if (!report) return "";
    const lines = [];
    const proc = (x) =>
      x.err ? `錯誤 ${x.err}` : `呼叫 ${x.calls} 次、${x.seconds.toFixed(2)} 秒、音量 ${x.rms} dB、最大 ${x.peak}、全是 0 的比例 ${Math.round(x.zeros * 100)}%`;
    const rec = (x) =>
      `${x.type || "?"}、${x.sizes.length} 段（${x.sizes.slice(0, 12).join(", ")}${x.sizes.length > 12 ? "…" : ""}）共 ${x.total} bytes、停了 +${x.stopAt}ms、最後一段 ${x.lastAt === null ? "沒有" : "+" + x.lastAt + "ms"}${x.err ? "、" + x.err : ""}、解碼 ${x.decode ? (x.decode.ok ? `成功 ${x.decode.seconds} 秒 ${x.decode.rms} dB` : "失敗 " + x.decode.err) : "沒有試（沒有資料）"}`;
    lines.push(`錄音檢查 ${report.at}`);
    lines.push(`瀏覽器 ${report.ua}`);
    lines.push(`網址 ${report.origin}（安全 ${report.secure ? "是" : "否"}）MediaRecorder ${report.recorder ? "有" : "沒有"} AudioWorklet ${report.worklet ? "有" : "沒有"}`);
    lines.push(`AudioContext 一開始 ${report.ctxStart}，最後 ${report.ctxEnd}；我念念看的系統聽設定 ${report.mode || "?"}`);
    lines.push(`語音辨識能直接聽 App 的麥克風：${report.shares === null || report.shares === undefined ? "?" : report.shares ? "能" : "不能"}；這台裝置記下「一邊辨識就錄不到聲音」：${report.busy ? "是" : "否"}`);
    report.phases.forEach((ph, i) => {
      lines.push(`[第 ${i + 1} 步：和 App 一樣的麥克風設定，幾種收音方法一起試]`);
      if (ph.error) {
        lines.push(`拿不到麥克風：${ph.error}`);
        return;
      }
      const s = ph.track ? ph.track.settings || {} : {};
      lines.push(
        `麥克風 ${ph.track ? ph.track.label : "?"}（${ph.gumMs}ms）${["sampleRate", "channelCount", "echoCancellation", "noiseSuppression", "autoGainControl"]
          .filter((k) => k in s)
          .map((k) => `${k}=${s[k]}`)
          .join(" ")}`,
      );
      lines.push(`ctxA ${ph.ctxA.join(" → ")}（${ph.rateA}Hz）；ctxC ${(ph.ctxC || []).join(" → ")}（${ph.rateC}Hz）`);
      lines.push(`A ScriptProcessor（點擊時的 AudioContext）：${proc(ph.A)}`);
      lines.push(`B Analyser（點擊時的 AudioContext）：${ph.B.err ? "錯誤 " + ph.B.err : `看了 ${ph.B.polls} 次、最大 ${ph.B.max} dB、平均 ${ph.B.avg} dB`}`);
      lines.push(`C ScriptProcessor（拿到麥克風後才建立的）：${proc(ph.C)}`);
      if (ph.E) lines.push(`E MediaRecorder 每 0.5 秒：${rec(ph.E)}`);
      if (ph.F) lines.push(`F MediaRecorder 不分段：${rec(ph.F)}`);
      if (ph.pcm) lines.push(`播放測試用的取樣：${ph.pcm.from}`);
    });
    (Array.isArray(report.real) ? report.real : report.real ? [report.real] : []).forEach((real, i) => {
      lines.push(i === 0 ? "[第 2 步：照「我念念看」錄（前面沒有播語音）]" : "[第 3 步：先播一次例句（瀏覽器的語音），播完馬上照「我念念看」錄]");
      if (i === 1 && report.tts) lines.push(`例句：${report.tts}`);
      if (real.error) lines.push(`錯誤 ${real.error}`);
      lines.push(
        `語音辨識 ${real.via ? "有（" + real.via + "）" : "沒有（" + (real.skip || "?") + "）"}${real.released ? "，麥克風沒有聲音時停掉了" : ""}${real.marked ? "，記下「一邊辨識就錄不到聲音」" : ""}`,
      );
      if (real.clip)
        lines.push(`錄到：取樣 ${real.clip.pcm} 個（${real.clip.rate}Hz）、檔案 ${real.clip.blob} bytes ${real.clip.type}、${real.clip.ms}ms`);
      if (real.level) lines.push(`收到的聲音：音量 ${real.level.rms} dB、最大 ${real.level.peak}、全是 0 的比例 ${Math.round(real.level.zeros * 100)}%`);
      if (real.slots) lines.push(`每 0.25 秒：${real.slots.join(" ")}`);
      if (real.sound) lines.push(`聲音檢查：${real.sound.heard ? "有聽到" : "沒聽到"}、音量 ${real.sound.level} dB、${real.sound.duration} 秒`);
      if (real.rec) lines.push(`語音辨識結果：${real.rec.transcript || "（沒有字）"}${real.rec.error ? "、錯誤 " + real.rec.error : ""}`);
      if (real.trail && real.trail.length) lines.push(`經過：${real.trail.join("；")}`);
    });
    (report.sr || []).forEach((x, i) => {
      lines.push(`[第 ${i + 4} 步${i ? "（降噪關掉）" : "（降噪開著）"}：語音辨識一起聽的時候，App 收到的音量，每 0.25 秒一格]`);
      if (x.error) lines.push(`錯誤 ${x.error}`);
      lines.push(`辨識從第 ${x.srAt === null ? "?" : x.srAt + 1} 格開始${x.withTrack === undefined ? "" : x.withTrack ? "（呼叫 start(track)）" : "（呼叫 start()）"}`);
      lines.push(`音量 ${x.slots.map((v, k) => (k === x.srAt ? "| " : "") + v).join(" ")}`);
      lines.push(`辨識到：${x.transcript || "（沒有字）"}`);
      if (x.events.length) lines.push(`事件：${x.events.join("；")}`);
    });
    lines.push("[播放測試]");
    for (const [k, label] of TESTS) {
      const a = answers[k] || {};
      lines.push(`${label}：${a.result || "沒有試"}${a.heard ? `；${a.heard === "yes" ? "聽得到" : "聽不到"}` : ""}`);
    }
    if (report.events.length) lines.push(`[事件] ${report.events.join("；")}`);
    return lines.join("\n");
  }

  L.MicCheck = { supported, run, play, stopTest, text, TESTS };
})();
