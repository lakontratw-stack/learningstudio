(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 跟讀錄音（我念念看）：錄下自己念的，再和標準發音對照。
  // - 錄音只放在這個分頁的記憶體（blob 網址），不存進學習資料、不放進備份、不送出。
  // - 換頁、離開分頁時丟掉，麥克風在錄完（或取消）的那一刻就關掉。
  // - 一次只錄一段；錄音有長度上限（單字 4 秒、句子 10 秒），時間到自動停。
  // 2026-11-22：Mac 的 Safari 錄完沒有聲音、沒有評價。Safari 錄成的 mp4 是分段的，Web Audio 常常解不開
  // （播不出來、聲音檢查拿不到取樣），錄好的資料也可能在停下來之後才到、或是空的。
  // 現在錄音的同時直接收下麥克風的取樣（Web Audio，在點擊裡喚醒的那個 AudioContext），播放和聲音檢查都用這份；
  // MediaRecorder 照樣一起錄，收不到取樣時才用它錄的檔案。
  // 2026-11-23：錄音檢查顯示 Safari 單獨收音、播放都正常，問題出在和瀏覽器的語音一起用的時候：
  // Safari 播語音（例如「聽例句」）時麥克風收到的全是 0（WebKit bug 218815），語音辨識開麥克風時也會把別的麥克風 mute。
  // 所以開麥克風前先停掉正在播的語音、等它真的停了；錄音的時候一直收到 0、或麥克風被 mute，就重新開一次麥克風
  // （第二次還是沒有聲音時，js/app.js 會先停掉 Safari 的語音辨識，見 js/hear.js 的 release()）。
  const LIMIT = { word: 4000, sentence: 10000 };
  const SLICE = 500; // MediaRecorder 每 0.5 秒交一次資料（Safari 不分段時，停下來以後常常拿不到）
  const LATE = 600; // 停下來以後，錄好的資料最多再等幾毫秒（Safari 有時候比「停了」的通知晚到）
  const FORCE = 2500; // 按了「念好了」以後最多等這麼久：瀏覽器一直沒說「停了」也照樣收尾，畫面不會卡住
  const MIN_PCM = 0.15; // 收到的取樣至少要有幾秒，才用取樣（太短表示沒收到聲音，改用錄好的檔案）
  const QUIET = 800; // 開麥克風前，等正在播的語音（speechSynthesis）停下來最多幾毫秒
  const SETTLE = 200; // 語音停了以後再等一下，才開麥克風
  const DEAD = 1; // 一開始連續這麼多秒全是 0：麥克風沒有聲音（真的麥克風安靜時也有一點雜音，不會剛好是 0；剛開的麥克風前面可能有一小段 0，所以等 1 秒）
  const MUTED = 300; // 麥克風被 mute 超過這麼多毫秒：沒有聲音
  const RETRIES = 2; // 一段錄音最多重新開幾次麥克風
  const AUDIO = { echoCancellation: true, noiseSuppression: true };
  // 錄音格式用瀏覽器自己預設的（每個瀏覽器都播得出自己錄的格式）；預設的建立不了時，才從這裡挑
  const TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/aac"];
  let session = null; // 正在錄音：{ id, stream, recorder, chunks, timer, cancelled, resolve }
  let waiting = 0; // 等待麥克風權限的那一次（換頁或再按一次時作廢）
  let player = null; // 正在播放：{ done, stop, end }
  let out = null; // 播放錄音用的 AudioContext（在按鈕的點擊裡建立或喚醒，Safari 才會出聲）
  const clips = new Map(); // id -> { url, type, ms, blob, auto（時間到自動停）, buffer?, note?（系統聽完的評價） }
  let trail = []; // 最近一次錄音的經過（錄音檢查用；只有時間和狀態，沒有聲音）
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // 音樂教室跟 Safari 說過「只放聲音」（js/music/sound.js）的話，就不准開麥克風：開之前先拿掉，讓它自己決定
  function free() {
    try {
      const a = g.navigator && g.navigator.audioSession;
      if (a && a.type !== "auto" && a.type !== "play-and-record") a.type = "auto";
    } catch (_) {
      // 沒有這個功能就算了
    }
  }
  // 瀏覽器的語音（speechSynthesis）正在念嗎
  function talking() {
    try {
      const ss = g.speechSynthesis;
      return Boolean(ss && (ss.speaking || ss.pending));
    } catch (_) {
      return false;
    }
  }
  function hush() {
    try {
      if (g.speechSynthesis) g.speechSynthesis.cancel();
    } catch (_) {
      // 沒有語音也可以錄
    }
  }
  // 等語音真的停下來（最多 QUIET 毫秒），再等一下
  async function quiet() {
    const end = Date.now() + QUIET;
    while (talking() && Date.now() < end) await sleep(50);
    await sleep(SETTLE);
  }
  const allZero = (d) => {
    for (let i = 0; i < d.length; i++) if (d[i] !== 0) return false;
    return true;
  };

  // 能直接收麥克風的取樣嗎（Web Audio）
  function canCapture(x) {
    return Boolean(
      x &&
        typeof x.createMediaStreamSource === "function" &&
        typeof x.createScriptProcessor === "function" &&
        typeof x.createGain === "function",
    );
  }
  function supported(w = g) {
    try {
      const n = w.navigator;
      const AC = w.AudioContext || w.webkitAudioContext;
      return Boolean(
        w.isSecureContext !== false &&
          n &&
          n.mediaDevices &&
          typeof n.mediaDevices.getUserMedia === "function" &&
          (typeof w.MediaRecorder === "function" || (typeof AC === "function" && canCapture(AC.prototype))) &&
          typeof w.URL === "function" &&
          typeof w.URL.createObjectURL === "function",
      );
    } catch (_) {
      return false;
    }
  }
  function pickType(MR = g.MediaRecorder) {
    if (!MR || typeof MR.isTypeSupported !== "function") return "";
    return (
      TYPES.find((t) => {
        try {
          return MR.isTypeSupported(t);
        } catch (_) {
          return false;
        }
      }) || ""
    );
  }
  // 錯誤轉成中文說明
  function explain(err) {
    const name = err && err.name;
    if (["NotAllowedError", "SecurityError", "PermissionDeniedError"].includes(name))
      return "沒有麥克風權限。請在瀏覽器的網站設定裡允許使用麥克風，再按一次「我念念看」。";
    if (["NotFoundError", "DevicesNotFoundError", "OverconstrainedError"].includes(name))
      return "找不到麥克風。接上有麥克風的耳機，或換一台裝置再試試。";
    if (["NotReadableError", "TrackStartError", "AbortError"].includes(name))
      return "麥克風正在被其他 App 使用，先關掉其他錄音或視訊再試一次。";
    return "這個瀏覽器暫時不能錄音，可以先用「聽例句」跟著念。";
  }
  function stopStream(stream) {
    try {
      stream.getTracks().forEach((t) => t.stop());
    } catch (_) {
      // 已經停了
    }
  }
  // 直接收麥克風的取樣：接在同一個 AudioContext 上（Safari 要用在點擊裡喚醒的那個，才收得到聲音），
  // 輸出接到音量 0 的節點，不會從喇叭放出來。音量條也從這裡算。收不了時回傳 false（改用 MediaRecorder）。
  // 同時看麥克風有沒有聲音（watch()、watchTrack()）。
  function captureOn(s, ac, onLevel, stream = s.stream) {
    if (!canCapture(ac)) return false;
    try {
      const src = ac.createMediaStreamSource(stream);
      const proc = ac.createScriptProcessor(2048, 1, 1);
      const mute = ac.createGain();
      mute.gain.value = 0;
      s.rate = ac.sampleRate;
      const cap = { src, proc, mute, stream, live: false, dead: 0, revived: false };
      proc.onaudioprocess = (e) => {
        if (session !== s || s.stopping || s.capture !== cap) return;
        const d = e.inputBuffer.getChannelData(0);
        s.pcm.push(new Float32Array(d));
        s.pcmLen += d.length;
        if (!cap.live) watch(s, cap, d);
        if (typeof onLevel === "function") {
          let sum = 0;
          for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
          onLevel(Math.min(1, Math.sqrt(sum / (d.length || 1)) * 4));
        }
      };
      src.connect(proc);
      proc.connect(mute);
      mute.connect(ac.destination);
      s.capture = cap;
      watchTrack(s, cap);
      // 還沒在跑（例如等麥克風權限等太久）：再叫醒一次（Safari 在用麥克風的時候允許）
      if (ac.state !== "running" && typeof ac.resume === "function") {
        const r = ac.resume();
        if (r && typeof r.catch === "function") r.catch(() => {});
      }
      return true;
    } catch (_) {
      return false;
    }
  }
  // 麥克風有沒有聲音：收到第一個不是 0 的取樣就是有；一直收到 0（Safari 播語音、語音辨識開麥克風時會這樣）就重新開一次
  function watch(s, cap, d) {
    if (!allZero(d)) {
      cap.live = true;
      s.note(s.retries ? "重新開的麥克風收到聲音了" : "收到聲音");
      return;
    }
    cap.dead += d.length;
    if (cap.dead >= (s.rate || 44100) * DEAD) revive(s, cap, "zeros");
  }
  // 麥克風被系統 mute（Safari 的語音辨識、語音開始時會這樣）：一陣子沒有恢復就重新開一次
  function watchTrack(s, cap) {
    const t = cap.stream && typeof cap.stream.getAudioTracks === "function" ? cap.stream.getAudioTracks()[0] : null;
    if (!t || typeof t.addEventListener !== "function") return;
    const later = () =>
      setTimeout(() => {
        if (t.muted && s.capture === cap) revive(s, cap, "mute");
      }, MUTED);
    t.addEventListener("mute", () => {
      if (s.capture !== cap) return;
      s.note("麥克風被 mute");
      later();
    });
    t.addEventListener("unmute", () => s.capture === cap && s.note("麥克風 unmute"));
    if (t.muted) {
      s.note("麥克風一開就是 mute");
      later();
    }
  }
  // 重新開一次麥克風，接著錄（前面沒有聲音的那段不留）。一段錄音最多 RETRIES 次。
  // 先問 js/app.js（onSilent）：它可能先停掉自己開麥克風的語音辨識；回傳 true 表示原本的麥克風還有人在用（先不要關）
  async function revive(s, cap, reason) {
    if (cap.revived || s.capture !== cap || session !== s || s.stopping) return;
    cap.revived = true;
    const what = reason === "mute" ? "麥克風被 mute" : `收到的全是 0（${DEAD} 秒）`;
    if (s.retries >= RETRIES) {
      s.note(what + "，不再重開");
      return;
    }
    s.retries++;
    s.note(`${what}，重新開麥克風（第 ${s.retries} 次）`);
    let keep = false;
    if (typeof s.onSilent === "function")
      try {
        keep = s.onSilent(reason, s.retries) === true;
      } catch (_) {
        keep = false;
      }
    let stream;
    try {
      free();
      stream = await g.navigator.mediaDevices.getUserMedia({ audio: AUDIO });
    } catch (err) {
      s.note("重新開麥克風失敗：" + ((err && err.name) || "Error"));
      return;
    }
    if (session !== s || s.stopping || s.capture !== cap) {
      stopStream(stream);
      return;
    }
    // 沒有聲音的那一段不留
    while (s.pcm.length && allZero(s.pcm[s.pcm.length - 1])) s.pcmLen -= s.pcm.pop().length;
    if (!captureOn(s, s.ac, s.onLevel, stream)) {
      s.note("重新開的麥克風收不到取樣");
      stopStream(stream);
      return;
    }
    s.streams.push(stream);
    captureOff(s, cap);
    // MediaRecorder 錄的是原本那支麥克風（沒有聲音）：不要了。要先拆掉，原本的麥克風關掉時它會自己停，不能當成錄完了
    dropRecorder(s);
    if (!keep) stopStream(cap.stream);
    s.note("重新開好了");
  }
  // 不用 MediaRecorder 了：拆掉、停掉，不要它錄的檔案（只用直接收到的取樣）
  function dropRecorder(s) {
    const r = s.recorder;
    s.recorder = null;
    s.chunks = [];
    if (!r) return;
    r.onstop = null;
    r.ondataavailable = null;
    r.onerror = null;
    try {
      if (r.state !== "inactive") r.stop();
    } catch (_) {
      // 已經停了
    }
  }
  function captureOff(s, c = s.capture) {
    if (s.capture === c) s.capture = null;
    if (!c) return;
    try {
      c.proc.onaudioprocess = null;
      c.src.disconnect();
      c.proc.disconnect();
      c.mute.disconnect();
    } catch (_) {
      // 已經拆了
    }
  }
  function joined(s) {
    if (!s.pcmLen) return null;
    const out = new Float32Array(s.pcmLen);
    let o = 0;
    for (const part of s.pcm) {
      out.set(part, o);
      o += part.length;
    }
    return out;
  }
  // 取樣包成 WAV（只有 Web Audio 播不出來、要用 <audio> 播時才做）
  function wav(pcm, rate) {
    const n = pcm.length;
    const r = Math.round(rate) || 44100;
    const buf = new ArrayBuffer(44 + n * 2);
    const v = new DataView(buf);
    const str = (o, t) => {
      for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i));
    };
    str(0, "RIFF");
    v.setUint32(4, 36 + n * 2, true);
    str(8, "WAVE");
    str(12, "fmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, r, true);
    v.setUint32(28, r * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    str(36, "data");
    v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      const x = Math.max(-1, Math.min(1, pcm[i]));
      v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
    }
    return new g.Blob([buf], { type: "audio/wav" });
  }
  // 音量條：只在畫面上顯示有沒有聽到聲音（0 到 1），不分析內容
  function meterOn(s, onLevel) {
    if (typeof onLevel !== "function") return;
    try {
      const AC = g.AudioContext || g.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const src = ctx.createMediaStreamSource(s.stream);
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      const buf = new Uint8Array(an.fftSize);
      const tick = () => {
        if (session !== s) return;
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128;
          sum += v * v;
        }
        onLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4));
        s.raf = g.requestAnimationFrame(tick);
      };
      s.ctx = ctx;
      s.raf = g.requestAnimationFrame(tick);
    } catch (_) {
      // 沒有音量條也可以錄
    }
  }
  function meterOff(s) {
    try {
      if (s.raf && g.cancelAnimationFrame) g.cancelAnimationFrame(s.raf);
      if (s.ctx && s.ctx.state !== "closed") s.ctx.close();
    } catch (_) {
      // 已經關了
    }
    s.ctx = null;
  }
  // 留下這一段：pcm（收到的取樣，有就優先用）和 blob（MediaRecorder 錄的檔案，可能沒有）
  function put(id, { blob = null, pcm = null, rate = 0 }, ms, auto) {
    drop(id);
    clips.set(id, {
      url: blob ? g.URL.createObjectURL(blob) : "",
      type: blob ? blob.type : "audio/wav",
      ms,
      blob,
      pcm,
      rate,
      auto: Boolean(auto),
    });
    return clips.get(id);
  }
  function drop(id) {
    const c = clips.get(id);
    if (!c) return;
    if (c.url)
      try {
        g.URL.revokeObjectURL(c.url);
      } catch (_) {
        // 已經釋放
      }
    clips.delete(id);
  }
  // 錄一段：回傳的 Promise 在錄完時給這段錄音（取消或沒有聲音時是 null）。
  // 沒有權限、沒有麥克風時 Promise 失敗，錯誤用 explain() 轉成說明。
  // opts：{ kind: "word" | "sentence", limit?: 毫秒, onStart?(limit, stream), onLevel?(0–1), onFinish?(cancelled), onStop?,
  //         onSilent?(reason: "zeros" | "mute", 第幾次) }
  // onStart 拿到錄音用的麥克風（給語音辨識一起聽）；onFinish 在停下來、麥克風關掉之前呼叫；
  // onSilent 在麥克風沒有聲音、要重新開麥克風之前呼叫（回傳 true：原本的麥克風還有人在用，先不要關）。
  // 正在播的語音（例如「聽例句」）會先停掉，等它停了才開麥克風。
  async function record(id, opts = {}) {
    cancel();
    stopPlayback();
    const my = ++waiting;
    // 收取樣用的 AudioContext：要在點擊裡喚醒（js/app.js 按下「我念念看」時已經呼叫 unlock()），這裡拿同一個
    const ac = unlock();
    trail = [];
    const t0 = Date.now();
    const note = (m) => {
      if (trail.length < 80) trail.push(`${Date.now() - t0}ms ${m}`);
    };
    // Safari 在播語音的時候，麥克風收到的全是 0：先停掉，等它真的停了再開麥克風
    const busy = talking();
    hush();
    if (busy) {
      note("先停掉正在播的語音");
      await quiet();
      if (my !== waiting) return null;
      note("語音停了");
    }
    note("開麥克風");
    free();
    const stream = await g.navigator.mediaDevices.getUserMedia({ audio: AUDIO });
    // 等權限的時候換了頁、又按了一次或取消了：這次的麥克風立刻關掉
    if (my !== waiting) {
      stopStream(stream);
      return null;
    }
    const s = {
      id,
      stream,
      streams: [stream], // 錄這段用過的麥克風（重新開過時不只一支），收尾時全部關掉
      recorder: null,
      chunks: [],
      pcm: [],
      pcmLen: 0,
      rate: 0,
      cancelled: false,
      started: Date.now(),
      onFinish: opts.onFinish,
      onSilent: opts.onSilent,
      onLevel: opts.onLevel,
      ac,
      retries: 0,
      note,
    };
    let type = "";
    let failed = null;
    if (typeof g.MediaRecorder === "function") {
      try {
        s.recorder = new g.MediaRecorder(stream);
      } catch (_) {
        try {
          type = pickType();
          s.recorder = new g.MediaRecorder(stream, type ? { mimeType: type } : undefined);
        } catch (err) {
          failed = err;
        }
      }
    }
    session = s;
    const capturing = captureOn(s, ac, opts.onLevel);
    note(capturing ? `收取樣（${s.rate}Hz）` : "收不到取樣，只用 MediaRecorder");
    if (!s.recorder && !capturing) {
      session = null;
      s.streams.forEach(stopStream);
      throw failed || Error("cannot record");
    }
    const done = new Promise((resolve) => {
      s.resolve = resolve;
    });
    let closed = false;
    // 收尾（只做一次）：麥克風關掉，留下這一段。取樣夠長就用取樣，不然用 MediaRecorder 錄的檔案
    s.complete = () => {
      if (closed) return;
      // 什麼都還沒拿到：Safari 錄好的資料可能晚一點才到，再等一下
      if (!s.cancelled && !s.pcmLen && !s.chunks.length && s.recorder && !s.waited) {
        s.waited = true;
        s.late = () => s.complete();
        s.lateTimer = setTimeout(s.complete, LATE);
        return;
      }
      closed = true;
      clearTimeout(s.timer);
      clearTimeout(s.lateTimer);
      clearTimeout(s.force);
      s.late = null;
      captureOff(s);
      s.streams.forEach(stopStream);
      meterOff(s);
      if (session === s) session = null;
      const ms = Date.now() - s.started;
      let clip = null;
      if (!s.cancelled) {
        const blob = s.chunks.length ? new g.Blob(s.chunks, { type: (s.recorder && s.recorder.mimeType) || type || "audio/webm" }) : null;
        const pcm = joined(s);
        if (pcm && s.rate && pcm.length >= s.rate * MIN_PCM) clip = put(id, { blob: blob && blob.size ? blob : null, pcm, rate: s.rate }, ms, s.auto);
        else if (blob && blob.size) clip = put(id, { blob }, ms, s.auto);
        note(`收尾：取樣 ${s.pcmLen} 個、檔案 ${blob ? blob.size : 0} bytes${s.retries ? "、重新開過 " + s.retries + " 次麥克風" : ""}`);
      } else note("取消");
      if (typeof opts.onStop === "function") opts.onStop(clip);
      s.resolve(clip);
    };
    if (s.recorder) {
      const recorder = s.recorder;
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size) {
          s.chunks.push(e.data);
          if (s.late) s.late();
        }
      };
      recorder.onstop = () => s.complete();
      recorder.onerror = () => {
        // 有直接收到取樣：MediaRecorder 壞了也照樣錄，只是不用它的檔案
        if (s.capture) {
          if (s.recorder === recorder) dropRecorder(s);
          return;
        }
        s.cancelled = true;
        try {
          if (recorder.state !== "inactive") recorder.stop();
          else s.complete();
        } catch (_) {
          s.complete();
        }
      };
      try {
        recorder.start(SLICE);
      } catch (_) {
        try {
          recorder.start();
        } catch (err) {
          s.recorder = null;
          if (!capturing) {
            session = null;
            s.streams.forEach(stopStream);
            throw err;
          }
        }
      }
    }
    const limit = opts.limit || LIMIT[opts.kind] || LIMIT.sentence;
    s.timer = setTimeout(() => {
      s.auto = true;
      finish();
    }, limit);
    if (!capturing) meterOn(s, opts.onLevel);
    if (typeof opts.onStart === "function") opts.onStart(limit, stream);
    return done;
  }
  // 錄好了：停下來，留下這段
  function finish() {
    const s = session;
    if (!s || s.stopping) return false;
    s.stopping = true;
    s.note(s.cancelled ? "停下來（不要了）" : "停下來");
    // 停下來之前先說一聲（語音辨識要在麥克風關掉前收尾；不要了就不用收尾）
    if (typeof s.onFinish === "function") {
      try {
        s.onFinish(Boolean(s.cancelled));
      } catch (_) {
        // 照樣停下來
      }
    }
    // 瀏覽器一直沒說「停了」：時間到也照樣收尾
    s.force = setTimeout(() => {
      s.waited = true;
      s.complete();
    }, FORCE);
    const r = s.recorder;
    if (r && r.state !== "inactive") {
      try {
        r.stop();
      } catch (_) {
        s.complete();
      }
    } else s.complete();
    return true;
  }
  // 不要了：停下來，不留
  function cancel() {
    waiting++;
    const s = session;
    if (!s) return false;
    s.cancelled = true;
    return finish();
  }
  function stopPlayback() {
    const p = player;
    player = null;
    if (!p) return;
    try {
      if (p.stop) p.stop();
    } catch (_) {
      // 已經停了
    }
    p.end(null);
  }
  // 在按鈕的點擊裡呼叫：建立或喚醒播放用的 AudioContext（Safari 要在點擊裡喚醒，之後才播得出聲音）
  function unlock() {
    try {
      const AC = g.AudioContext || g.webkitAudioContext;
      if (!AC) return null;
      if (!out || out.state === "closed") out = new AC();
      // suspended，或 Safari 的 interrupted（用麥克風、切換聲音裝置時）：在點擊裡叫醒
      if (out.state !== "running" && typeof out.resume === "function") {
        const r = out.resume();
        if (r && typeof r.catch === "function") r.catch(() => {});
      }
      return out;
    } catch (_) {
      return null;
    }
  }
  // AudioContext 有沒有在跑（喚醒最多等 0.4 秒）
  function running(ac) {
    if (ac.state === "running") return Promise.resolve(true);
    return new Promise((resolve) => {
      setTimeout(() => resolve(ac.state === "running"), 400);
      try {
        const r = ac.resume();
        if (r && typeof r.then === "function") r.then(() => resolve(ac.state === "running"), () => resolve(false));
      } catch (_) {
        resolve(false);
      }
    });
  }
  // 解碼錄音：新的瀏覽器回傳 Promise，舊的 Safari 只接受 callback
  const decode = (ac, buf) =>
    new Promise((resolve, reject) => {
      try {
        const r = ac.decodeAudioData(buf, resolve, reject);
        if (r && typeof r.then === "function") r.then(resolve, reject);
      } catch (err) {
        reject(err);
      }
    });
  // 解碼一次就留著（播放和聲音檢查共用）
  function decoded(c, ac) {
    if (!c.decoding)
      c.decoding = c.blob
        .arrayBuffer()
        .then((b) => decode(ac, b))
        .then((buf) => (c.buffer = buf));
    return c.decoding;
  }
  // 錄好的這段的取樣（給 js/hear.js 的聲音檢查）：{ data（單聲道）, rate, duration }，解碼不了時給 null
  function samples(id) {
    const c = clips.get(id);
    if (c && c.pcm && c.rate) return Promise.resolve({ data: c.pcm, rate: c.rate, duration: c.pcm.length / c.rate });
    if (!c || !c.blob || typeof c.blob.arrayBuffer !== "function") return Promise.resolve(null);
    const ac = unlock();
    if (!ac || typeof ac.decodeAudioData !== "function") return Promise.resolve(null);
    return decoded(c, ac)
      .then((buf) => {
        const ch = buf.numberOfChannels || 1;
        let data = buf.getChannelData(0);
        if (ch > 1) {
          const mix = new Float32Array(data.length);
          for (let k = 0; k < ch; k++) {
            const d = buf.getChannelData(k);
            for (let i = 0; i < mix.length; i++) mix[i] += d[i] / ch;
          }
          data = mix;
        }
        return { data, rate: buf.sampleRate, duration: buf.duration };
      })
      .catch(() => null);
  }
  // 播放錄好的這段。先用 Web Audio：直接解碼記憶體裡的錄音，不經過網址，網站的安全設定（CSP）擋不到；
  // 不行時再用 <audio> 播 blob 網址。Promise：播完給 true，播不出來給 false，被打斷（換頁、按了別的聲音）給 null。
  function play(id) {
    stopPlayback();
    const c = clips.get(id);
    if (!c) return Promise.resolve(false);
    return new Promise((resolve) => {
      const p = { done: false, stop: null, timer: 0 };
      p.end = (ok) => {
        if (p.done) return;
        p.done = true;
        clearTimeout(p.timer);
        if (player === p) player = null;
        resolve(ok);
      };
      player = p;
      const element = () => {
        if (p.done) return;
        let audio;
        try {
          if (!c.url && c.pcm) c.url = g.URL.createObjectURL(wav(c.pcm, c.rate));
          audio = new g.Audio(c.url);
        } catch (_) {
          p.end(false);
          return;
        }
        p.stop = () => audio.pause();
        audio.onended = () => p.end(true);
        audio.onerror = () => p.end(false);
        try {
          const r = audio.play();
          if (r && typeof r.catch === "function") r.catch(() => p.end(false));
        } catch (_) {
          p.end(false);
        }
      };
      const ac = unlock();
      // 收到的取樣：直接放進 AudioBuffer，不用解碼
      const fromPcm = () => {
        if (!c.buffer) {
          const b = ac.createBuffer(1, c.pcm.length, c.rate);
          if (typeof b.copyToChannel === "function") b.copyToChannel(c.pcm, 0);
          else b.getChannelData(0).set(c.pcm);
          c.buffer = b;
        }
        return c.buffer;
      };
      const usePcm = Boolean(c.pcm && ac && typeof ac.createBuffer === "function");
      if (!ac || (!usePcm && (!c.blob || typeof c.blob.arrayBuffer !== "function"))) {
        element();
        return;
      }
      running(ac)
        .then((ok) => {
          if (!ok) throw Error("audio context is not running");
          return usePcm ? fromPcm() : c.buffer || decoded(c, ac);
        })
        .then((buf) => {
          if (p.done) return;
          const src = ac.createBufferSource();
          src.buffer = buf;
          src.connect(ac.destination);
          src.onended = () => p.end(true);
          p.stop = () => {
            src.onended = null;
            try {
              src.stop();
            } catch (_) {
              // 還沒開始或已經停了
            }
          };
          src.start(0);
          // 保險：播完的通知沒來時（例如裝置的聲音被別的 App 搶走），時間到也算播完，畫面不會卡住
          p.timer = setTimeout(() => p.end(true), (buf.duration + 1.5) * 1000);
        })
        .catch(() => element());
    });
  }
  // 換頁、離開分頁：停止錄音和播放，丟掉所有錄音
  function reset() {
    cancel();
    stopPlayback();
    Array.from(clips.keys()).forEach(drop);
  }
  L.Shadow = {
    free,
    LIMIT,
    TYPES,
    wav,
    supported,
    pickType,
    explain,
    record,
    finish,
    cancel,
    play,
    unlock,
    stopPlayback,
    reset,
    samples,
    // 系統聽完的評價跟著錄音：錄音丟掉時一起丟掉
    note: (id) => (clips.has(id) ? clips.get(id).note || null : null),
    setNote(id, value) {
      if (!clips.has(id)) return false;
      clips.get(id).note = value;
      return true;
    },
    has: (id) => clips.has(id),
    // 最近一次錄音的經過（錄音檢查用）
    trail: () => trail.slice(),
    talking,
    DEAD,
    RETRIES,
    recording: () => (session ? session.id : null),
    playing: () => Boolean(player),
  };
})(typeof window !== "undefined" ? window : globalThis);
