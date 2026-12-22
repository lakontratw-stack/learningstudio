// 電影課（2026-12-10）：把一門課做成「一鏡到底」的短片。在 App 裡一步一步看，也能自動播放，或下載成上課用的離線檔。
// 參考 Cinematic Deck（MIT 授權，Gary Hsieh）的做法：一場一個概念、每一拍一個鏡頭、每場最後停在重點卡、目錄可以跳到每一場。
// 為了孩子自學，這裡改成：先猜猜看再演給你看、可以自己拖拖看、節奏交給孩子（自動播放時才不等人）。
// 畫面用 Canvas 2D 自己算 3D（鏡頭、投影都在這個檔案），不用外部套件，舊平板也跑得動。
// 一部片 = { id, title, world, start: { state, cam }, scenes: [{ id, title, concepts, beats: [...] }] }，
// 每一拍（beat）= { kind: move | predict | reveal | explore | recap, dur, cam, state, caption, headline, ... }：
// state 是這一拍結束時世界的樣子（數字會慢慢變過去），cam 是這一拍結束時鏡頭的位置。世界（world）只負責「照 state 畫出來」。
(function FilmModule(g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  const FILMS = {};
  const WORLDS = {};
  const SOURCES = { film: FilmModule };

  // ---------- 數學 ----------
  const D2R = Math.PI / 180;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const EASE = {
    linear: (t) => t,
    inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    out: (t) => 1 - Math.pow(1 - t, 3),
    in: (t) => t * t * t,
    sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  };
  // 角度走最短的那一邊
  const angLerp = (a, b, t) => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
  const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  };
  // 方位角（從北方順時針：東 90）和高度角 → 單位向量；x 往東、y 往北、z 往上
  const dir = (az, alt) => {
    const a = az * D2R,
      h = alt * D2R,
      c = Math.cos(h);
    return [c * Math.sin(a), c * Math.cos(a), Math.sin(h)];
  };
  // 每次都一樣的亂數（同一個種子畫出同一片山、同一群星星的閃爍）
  function rng(seed) {
    let s = 2166136261;
    for (const ch of String(seed)) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
    return () => {
      s = Math.imul(s ^ (s >>> 15), 2246822507);
      s = Math.imul(s ^ (s >>> 13), 3266489909);
      return ((s ^= s >>> 16) >>> 0) / 4294967296;
    };
  }

  // ---------- 鏡頭 ----------
  // pivot（px, py, pz）是鏡頭繞著轉的中心；dist 是鏡頭離中心多遠；az、el 是鏡頭在中心的哪個方位、多高；
  // lookAz、lookAlt 是鏡頭看的方向（沒給就看著中心）；fov 是畫面較短那一邊的視角。dist = 0 就是站在中心往外看。
  const CAM0 = { px: 0, py: 0, pz: 0, dist: 20, az: 180, el: 20, fov: 40 };
  function normCam(key, prev) {
    const base = prev ? { ...prev } : { ...CAM0 };
    if (base.lookAuto) {
      delete base.lookAz;
      delete base.lookAlt;
    }
    delete base.lookAuto;
    const c = { ...base, ...key };
    if (c.lookAz === undefined || c.lookAlt === undefined) {
      c.lookAz = (c.az + 180) % 360;
      c.lookAlt = -c.el;
      c.lookAuto = true;
    } else if (!key || (key.lookAz === undefined && key.lookAlt === undefined && base.lookAz !== undefined)) c.lookAuto = false;
    return c;
  }
  function mixCam(a, b, t) {
    return {
      px: lerp(a.px, b.px, t),
      py: lerp(a.py, b.py, t),
      pz: lerp(a.pz, b.pz, t),
      dist: lerp(a.dist, b.dist, t),
      az: angLerp(a.az, b.az, t),
      el: lerp(a.el, b.el, t),
      lookAz: angLerp(a.lookAz, b.lookAz, t),
      lookAlt: lerp(a.lookAlt, b.lookAlt, t),
      fov: lerp(a.fov, b.fov, t),
    };
  }
  // sx、sy：把畫面中心移開（卡片擋住一邊時，讓主角留在看得到的地方）
  function view(c, w, h, sx = 0, sy = 0) {
    const pivot = [c.px, c.py, c.pz];
    const pos = V.add(pivot, V.mul(dir(c.az, c.el), c.dist));
    const f = dir(c.lookAz, c.lookAlt);
    const up = Math.abs(f[2]) > 0.999 ? [0, 1, 0] : [0, 0, 1];
    const r = V.norm(V.cross(f, up));
    const u = V.cross(r, f);
    // 直的小畫面：視角放寬一點，左右才不會被切掉
    const focal = (Math.min(w, h) / 2 / Math.tan((c.fov * D2R) / 2)) * (h > w * 1.1 ? 0.88 : 1);
    const cx = w / 2 + sx,
      cy = h / 2 + sy;
    const near = 0.05;
    const v = {
      cam: c,
      pos,
      f,
      r,
      u,
      focal,
      cx,
      cy,
      w,
      h,
      // 世界裡的一點 → 螢幕 [x, y, 深度]；在鏡頭後面就是 null
      project(p) {
        const dx = p[0] - pos[0],
          dy = p[1] - pos[1],
          dz = p[2] - pos[2];
        const z = dx * f[0] + dy * f[1] + dz * f[2];
        if (z < near) return null;
        const x = dx * r[0] + dy * r[1] + dz * r[2];
        const y = dx * u[0] + dy * u[1] + dz * u[2];
        return [cx + (x / z) * focal, cy - (y / z) * focal, z];
      },
      // 無限遠的方向（星星、太陽） → 螢幕
      projectDir(d) {
        const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
        if (z < 0.02) return null;
        const x = d[0] * r[0] + d[1] * r[1] + d[2] * r[2];
        const y = d[0] * u[0] + d[1] * u[1] + d[2] * u[2];
        return [cx + (x / z) * focal, cy - (y / z) * focal, z];
      },
      // 世界的一點在鏡頭座標的深度（拿來排前後）
      depth(p) {
        return (p[0] - pos[0]) * f[0] + (p[1] - pos[1]) * f[1] + (p[2] - pos[2]) * f[2];
      },
      // 一條 3D 折線 → 螢幕上的幾段（切掉鏡頭後面的部分）
      path(pts) {
        const out = [];
        let cur = [];
        let prev = null,
          prevZ = 0;
        for (const p of pts) {
          const z = v.depth(p);
          if (prev) {
            if ((prevZ >= near) !== (z >= near)) {
              const t = (near - prevZ) / (z - prevZ);
              const q = v.project(V.lerp(prev, p, clamp(t + (z >= near ? 1e-4 : -1e-4))));
              if (q) cur.push(q);
              if (z < near && cur.length > 1) out.push(cur);
              if (z < near) cur = [];
            }
          }
          if (z >= near) {
            const q = v.project(p);
            if (q) cur.push(q);
          }
          prev = p;
          prevZ = z;
        }
        if (cur.length > 1) out.push(cur);
        return out;
      },
    };
    return v;
  }

  // ---------- 時間軸 ----------
  const KIND_DUR = { move: 6, reveal: 10, predict: 1.4, explore: 1.4, recap: 1.4, hold: 4 };
  const WAITS = new Set(["predict", "explore", "recap"]);
  // 播放速度（倍）：動畫、自動播放的倒數和重點卡、旁白都照這個速度。按鈕依序換（到最快再回到最慢），鍵盤 < > 慢一點、快一點
  const SPEEDS = [0.75, 1, 1.25, 1.5];
  function speedStep(cur, dir, wrap) {
    let i = SPEEDS.indexOf(cur);
    if (i < 0) i = SPEEDS.indexOf(1);
    i += dir;
    if (wrap) i = (i + SPEEDS.length) % SPEEDS.length;
    return SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, i))];
  }
  function compile(film) {
    const beats = [];
    let st = { ...(film.start.state || {}) };
    let cam = normCam(film.start.cam || {});
    film.scenes.forEach((sc, si) => {
      sc.beats.forEach((b, i) => {
        // set：這一拍一開始就直接換掉的值（例如換到另一天），state：這一拍結束時要變成的值
        const from = b.set ? { ...st, ...b.set } : st;
        const to = b.state ? { ...from, ...b.state } : from;
        const toCam = b.cam ? normCam(b.cam, cam) : cam;
        beats.push({
          ...b,
          si,
          bi: i,
          scene: sc,
          from,
          to,
          fromCam: cam,
          toCam,
          dur: b.dur || KIND_DUR[b.kind] || 4,
          last: i === sc.beats.length - 1,
        });
        st = to;
        cam = toCam;
      });
    });
    return beats;
  }
  // timing：{ key: [開始, 結束] }，這個值只在這一拍的這一段時間裡變化（0 是一拍的開頭、1 是結尾），用來安排畫面上東西出現的先後
  function mixState(a, b, t, beat) {
    const out = { ...a };
    const lin = beat && beat.linear ? new Set(beat.linear) : null;
    const win = (beat && beat.timing) || null;
    const ez = EASE[(beat && beat.ease) || "sine"];
    for (const k in b) {
      const x = a[k],
        y = b[k];
      if (typeof x === "number" && typeof y === "number") {
        let tt = t;
        if (win && win[k]) tt = clamp((t - win[k][0]) / Math.max(1e-6, win[k][1] - win[k][0]));
        out[k] = lerp(x, y, lin && lin.has(k) ? tt : ez(tt));
      } else out[k] = t > 0 || x === undefined ? y : x;
    }
    return out;
  }
  // 自動播放時，重點卡停多久（Cinematic Deck 的規則：至少 3 秒，每一點 1.5 秒）
  const recapDwell = (b) => Math.max(3, 1.5 * ((b.recap && b.recap.points.length) || 2)) + 2;
  // 一個字算一個單位，英文一個字算一個（畫面上的字數規則用）
  const units = (s) => (String(s).match(/[㐀-鿿＀-￯]|[A-Za-z0-9.°%]+|[^\s]/g) || []).length;

  // ---------- 聲音：程式產生的背景音樂和提示音（預設關閉） ----------
  function Sound() {
    let ac = null,
      master = null,
      verb = null,
      on = false,
      timer = 0,
      mood = "day",
      step = 0;
    const CHORDS = {
      day: [
        [48, 55, 59, 62, 64],
        [45, 52, 55, 59, 60],
        [41, 48, 52, 57, 59],
        [43, 50, 52, 57, 59],
      ],
      night: [
        [38, 45, 48, 52, 53],
        [34, 41, 45, 50, 53],
        [31, 38, 41, 46, 50],
        [33, 40, 43, 48, 52],
      ],
    };
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    function ensure() {
      if (ac) return true;
      const AC = g.AudioContext || g.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0;
      master.connect(ac.destination);
      // 自己做的殘響：衰減的雜訊
      verb = ac.createConvolver();
      const len = Math.floor(ac.sampleRate * 3);
      const ir = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      verb.buffer = ir;
      const wet = ac.createGain();
      wet.gain.value = 0.55;
      verb.connect(wet);
      wet.connect(master);
      return true;
    }
    function note(m, t0, dur, gain, type = "triangle", cut = 1400) {
      const o1 = ac.createOscillator(),
        o2 = ac.createOscillator(),
        f = ac.createBiquadFilter(),
        a = ac.createGain();
      o1.type = type;
      o2.type = type;
      o1.frequency.value = hz(m);
      o2.frequency.value = hz(m) * 1.004;
      f.type = "lowpass";
      f.frequency.value = cut;
      a.gain.setValueAtTime(0, t0);
      a.gain.linearRampToValueAtTime(gain, t0 + Math.min(2.5, dur * 0.35));
      a.gain.linearRampToValueAtTime(0, t0 + dur);
      o1.connect(f);
      o2.connect(f);
      f.connect(a);
      a.connect(master);
      a.connect(verb);
      o1.start(t0);
      o2.start(t0);
      o1.stop(t0 + dur + 0.1);
      o2.stop(t0 + dur + 0.1);
    }
    function chord() {
      if (!on || !ac) return;
      const set = CHORDS[mood] || CHORDS.day;
      const c = set[step++ % set.length];
      const t0 = ac.currentTime + 0.05;
      c.forEach((m, i) => note(m, t0 + i * 0.12, 9.5, i ? 0.045 : 0.06));
      // 夜晚加幾顆星星一樣的小鈴聲
      if (mood === "night")
        for (let k = 0; k < 3; k++) {
          const m = [72, 74, 76, 79, 81][Math.floor(Math.random() * 5)];
          note(m, t0 + 1.5 + Math.random() * 6, 3, 0.02, "sine", 4000);
        }
    }
    return {
      get on() {
        return on;
      },
      set(v) {
        on = Boolean(v);
        if (on && !ensure()) {
          on = false;
          return;
        }
        if (!ac) return;
        if (ac.state === "suspended") ac.resume();
        const t = ac.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(master.gain.value, t);
        master.gain.linearRampToValueAtTime(on ? 0.9 : 0, t + 0.8);
        clearInterval(timer);
        if (on) {
          chord();
          timer = setInterval(chord, 8000);
        }
      },
      mood(m) {
        mood = m === "night" ? "night" : "day";
      },
      cue(ok) {
        if (!on || !ac) return;
        const t0 = ac.currentTime + 0.02;
        if (ok) [76, 83, 88].forEach((m, i) => note(m, t0 + i * 0.09, 1.6, 0.06, "sine", 5000));
        else [57, 55].forEach((m, i) => note(m, t0 + i * 0.16, 1.2, 0.05, "sine", 1500));
      },
      stop() {
        clearInterval(timer);
        if (ac) ac.close().catch(() => {});
        ac = null;
        on = false;
      },
    };
  }

  // ---------- 旁白：瀏覽器內建的中文語音（預設關閉；沒有中文語音就不顯示） ----------
  function Narrator() {
    const ss = g.speechSynthesis;
    let voice = null,
      on = false,
      busy = false,
      rate = 1;
    const pick = () => {
      if (!ss) return;
      const vs = ss.getVoices();
      voice = vs.find((x) => /zh[-_]TW/i.test(x.lang)) || vs.find((x) => /zh[-_](Hant|HK)/i.test(x.lang)) || vs.find((x) => /^zh/i.test(x.lang)) || null;
    };
    if (ss) {
      pick();
      try {
        ss.addEventListener("voiceschanged", pick);
      } catch (_) {}
    }
    return {
      get ok() {
        return Boolean(ss);
      },
      get on() {
        return on;
      },
      get busy() {
        return on && busy;
      },
      set(v) {
        on = Boolean(v) && Boolean(ss);
        if (!on && ss) ss.cancel();
      },
      // 播放速度（倍）
      rate(r) {
        rate = r;
      },
      say(text) {
        if (!on || !ss || !text) return;
        ss.cancel();
        const u = new SpeechSynthesisUtterance(String(text).replace(/[「」]/g, ""));
        if (voice) u.voice = voice;
        u.lang = voice ? voice.lang : "zh-TW";
        u.rate = Math.max(0.5, Math.min(2, 0.95 * rate));
        busy = true;
        u.onend = u.onerror = () => (busy = false);
        ss.speak(u);
      },
      stop() {
        if (ss) ss.cancel();
        busy = false;
      },
    };
  }

  // ---------- 圖示（離線檔也要能用，所以自己帶） ----------
  const ICON = {
    prev: '<path d="M15 5 8 12l7 7"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    list: '<path d="M5 7h14M5 12h14M5 17h9"/>',
    sound: '<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
    mute: '<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="m17 10 4 4M21 10l-4 4"/>',
    voice: '<path d="M7 4h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-5l-5 4v-4a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"/><path d="M9 9h6M9 12h4"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    replay: '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/>',
    down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
  };
  const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICON[n] || ""}</svg>`;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // ---------- 樣式（App 和離線檔共用，掛載時才加進頁面） ----------
  const CSS = `
.fm{position:fixed;inset:0;z-index:2000;background:#05080f;color:#f7f3ea;font-family:"Studio Serif","Songti TC","Noto Serif TC","Noto Serif CJK TC","PMingLiU",serif;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.fm.fm-inline{position:absolute}
.fm canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.fm button{font:inherit;color:inherit;cursor:pointer}
.fm .fm-vign{position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 90% at 50% 45%,transparent 55%,rgba(0,0,0,.42) 100%)}
.fm .fm-scrim{position:absolute;left:0;right:0;bottom:0;height:34%;pointer-events:none;background:linear-gradient(to top,rgba(3,6,12,.78),rgba(3,6,12,.38) 48%,transparent)}
.fm .fm-top{position:absolute;left:0;right:0;top:0;height:22%;pointer-events:none;background:linear-gradient(to bottom,rgba(3,6,12,.5),transparent)}
.fm .fm-bar{position:absolute;left:clamp(14px,3vw,36px);right:clamp(14px,3vw,36px);top:max(10px,env(safe-area-inset-top));display:flex;gap:4px;pointer-events:none;opacity:.9}
.fm .fm-bar i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.18);overflow:hidden;position:relative}
.fm .fm-bar i b{position:absolute;inset:0;width:0;background:#f5c84c;transition:width .4s ease}
.fm .fm-place{position:absolute;left:clamp(16px,3.2vw,40px);top:calc(max(10px,env(safe-area-inset-top)) + 18px);font-size:clamp(13px,1.5vw,16px);letter-spacing:.16em;color:rgba(247,243,234,.86);text-shadow:0 1px 6px rgba(0,0,0,.6);pointer-events:none;font-variant-numeric:tabular-nums;white-space:nowrap}
.fm .fm-chapter{position:absolute;left:clamp(16px,3.2vw,40px);top:calc(max(10px,env(safe-area-inset-top)) + 46px);pointer-events:none;opacity:0;transform:translateY(6px);transition:opacity .9s ease,transform .9s ease}
.fm .fm-chapter.on{opacity:1;transform:none}
.fm .fm-chapter small{display:block;font-size:clamp(12px,1.3vw,14px);letter-spacing:.3em;color:#f5c84c}
.fm .fm-chapter strong{display:block;font-size:clamp(22px,3.4vw,40px);font-weight:600;letter-spacing:.08em;text-shadow:0 2px 18px rgba(0,0,0,.65)}
.fm .fm-headline{position:absolute;left:50%;top:16%;transform:translate(-50%,8px);font-size:clamp(26px,4.6vw,58px);font-weight:700;letter-spacing:.18em;text-align:center;white-space:nowrap;color:#fffaf0;text-shadow:0 3px 24px rgba(0,0,0,.55),0 0 2px rgba(0,0,0,.5);opacity:0;transition:opacity 1s ease,transform 1s ease;pointer-events:none}
.fm .fm-headline.on{opacity:1;transform:translate(-50%,0)}
.fm .fm-caption{position:absolute;left:50%;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 64px);transform:translateX(-50%);width:min(860px,88vw);text-align:center;pointer-events:none}
.fm .fm-caption p{margin:0;font-size:clamp(17px,2.15vw,25px);line-height:1.6;letter-spacing:.04em;text-shadow:0 2px 10px rgba(0,0,0,.85);opacity:0;transform:translateY(6px);transition:opacity .7s ease,transform .7s ease}
.fm .fm-caption p.on{opacity:1;transform:none}
.fm .fm-guess{position:absolute;left:50%;top:calc(max(10px,env(safe-area-inset-top)) + 22px);transform:translateX(-50%);padding:6px 14px;border-radius:99px;background:rgba(8,14,24,.7);border:1px solid rgba(255,255,255,.18);font-size:15px;white-space:nowrap;opacity:0;transition:opacity .5s ease;pointer-events:none}
.fm .fm-guess.on{opacity:1}
.fm .fm-guess.ok{border-color:#7fd4a8;color:#c9f2da}
.fm .fm-guess.no{border-color:#f0a482;color:#ffd9c7}
.fm .fm-card{position:absolute;left:50%;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 62px);transform:translate(-50%,16px);width:min(720px,94vw);background:#fffdf8;color:#10302c;border-radius:6px;padding:clamp(14px,2vw,20px) clamp(16px,2.4vw,26px);box-shadow:0 24px 60px rgba(0,0,0,.45),0 0 0 1px rgba(16,48,44,.08);opacity:0;visibility:hidden;transition:opacity .5s ease,transform .5s ease,visibility 0s .5s}
.fm .fm-card.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .5s ease,transform .5s ease}
.fm .fm-card::before{content:"";position:absolute;inset:0;border-radius:6px;pointer-events:none;background:repeating-linear-gradient(transparent 0 31px,rgba(58,129,116,.07) 31px 32px);-webkit-mask:linear-gradient(transparent 44px,#000 44px);mask:linear-gradient(transparent 44px,#000 44px)}
.fm h1,.fm h2,.fm p,.fm ol{font-family:inherit}
.fm .fm-kicker{margin:0 0 6px;font-size:13px;letter-spacing:.3em;color:#ad3b1a;font-weight:700}
.fm .fm-card h2{margin:0 0 12px;font-size:clamp(18px,2.2vw,23px);line-height:1.4;font-weight:700;color:#10302c}
.fm .fm-opts{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.fm .fm-opts button{min-height:46px;padding:10px 14px;border-radius:6px;border:1.5px solid #c9c4b2;background:#fff;color:#10302c;font-size:clamp(16px,1.9vw,19px);text-align:center;transition:transform .15s ease,border-color .2s,background .2s}
.fm .fm-opts button:hover{border-color:#174d47;transform:translateY(-1px)}
.fm .fm-opts button:focus-visible{outline:3px solid #f5c84c;outline-offset:2px}
.fm .fm-opts button.ok{border-color:#3a8174;background:#e3f2ea}
.fm .fm-opts button.no{border-color:#d2522e;background:#fbe3d8}
.fm .fm-opts button[disabled]{cursor:default}
.fm .fm-fb{margin:12px 0 0;min-height:1.5em;font-size:16px;line-height:1.55}
.fm .fm-fb b{color:#174d47}
.fm .fm-fb.no b{color:#ad3b1a}
.fm .fm-count{float:right;font-size:13px;color:#5b6e69;letter-spacing:.1em}
.fm .fm-explore label{display:block;font-size:16px;margin:0 0 8px}
.fm .fm-explore input[type=range]{width:100%;height:36px;accent-color:#d2522e}
.fm .fm-read{margin:4px 0 14px;font-size:clamp(17px,2vw,21px);font-weight:700;font-variant-numeric:tabular-nums}
.fm .fm-recap ol{margin:0 0 12px;padding-left:1.3em;font-size:clamp(16px,1.9vw,19px);line-height:1.7}
.fm .fm-recap li{opacity:0;transform:translateX(-6px);transition:opacity .5s ease,transform .5s ease}
.fm .fm-recap li.on{opacity:1;transform:none}
.fm .fm-concepts{margin:0 0 14px;font-size:14px;color:#5b6e69;line-height:1.7}
.fm .fm-concepts button{border:0;background:#edf5f0;color:#174d47;border-radius:4px;padding:2px 8px;margin:2px 4px 2px 0;font-size:14px}
.fm .fm-concepts span{display:inline-block;background:#f6f2e8;border-radius:4px;padding:2px 8px;margin:2px 4px 2px 0}
.fm .fm-row{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}
.fm .fm-go{min-height:46px;padding:10px 20px;border-radius:6px;border:0;background:#174d47;color:#fffdf8;font-size:17px;font-weight:700;display:inline-flex;align-items:center;gap:6px}
.fm .fm-go svg{width:20px;height:20px;stroke:currentColor;stroke-width:2.2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.fm .fm-go.ghost{background:transparent;color:#174d47;border:1.5px solid #c9c4b2}
.fm .fm-cue{position:absolute;right:clamp(16px,3vw,36px);bottom:calc(max(18px,env(safe-area-inset-bottom)) + 70px);padding:10px 18px;border-radius:99px;border:1px solid rgba(255,255,255,.35);background:rgba(8,14,24,.55);font-size:16px;letter-spacing:.12em;display:none;align-items:center;gap:8px;animation:fmPulse 1.8s ease-in-out infinite}
.fm .fm-cue.on{display:flex}
.fm .fm-cue svg{width:18px;height:18px;stroke:currentColor;stroke-width:2.2;fill:none}
@keyframes fmPulse{50%{border-color:rgba(245,200,76,.9)}}
.fm .fm-ctl{position:absolute;left:50%;transform:translateX(-50%);bottom:max(12px,env(safe-area-inset-bottom));display:flex;gap:6px;padding:6px;border-radius:99px;background:rgba(6,10,18,.55);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);transition:opacity .5s ease}
.fm.fm-idle .fm-ctl{opacity:0}
.fm .fm-ctl button{width:44px;height:44px;border-radius:50%;border:0;background:transparent;display:grid;place-items:center}
.fm .fm-ctl button:hover,.fm .fm-ctl button[aria-pressed=true]{background:rgba(255,255,255,.14)}
.fm .fm-ctl button:focus-visible{outline:2px solid #f5c84c}
.fm .fm-ctl svg{width:22px;height:22px;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.fm .fm-ctl button[hidden]{display:none}
.fm .fm-ctl .fm-speed{font-size:14px;font-weight:700;letter-spacing:0;font-variant-numeric:tabular-nums;color:inherit}
.fm .fm-ctl .fm-speed[data-on]{color:#f5c84c;background:rgba(255,255,255,.14)}
.fm .fm-drawer{position:absolute;top:0;right:0;bottom:0;width:min(380px,88vw);background:rgba(8,13,22,.94);border-left:1px solid rgba(255,255,255,.1);transform:translateX(102%);transition:transform .4s ease;overflow:auto;padding:max(18px,env(safe-area-inset-top)) 18px 24px}
.fm .fm-drawer.on{transform:none}
.fm .fm-drawer h2{margin:4px 0 14px;font-size:18px;letter-spacing:.2em;color:#f5c84c}
.fm .fm-drawer ol{list-style:none;margin:0;padding:0}
.fm .fm-drawer li button{display:flex;gap:12px;align-items:baseline;width:100%;padding:10px 8px;border:0;border-radius:6px;background:transparent;text-align:left;font-size:17px}
.fm .fm-drawer li button:hover,.fm .fm-drawer li button[aria-current=true]{background:rgba(255,255,255,.08)}
.fm .fm-drawer li button small{color:#f5c84c;font-variant-numeric:tabular-nums;min-width:2em}
.fm .fm-drawer li button.sub{padding-left:46px;font-size:14px;color:rgba(247,243,234,.72)}
.fm .fm-over{position:absolute;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;text-align:center;padding:24px;background:radial-gradient(80% 70% at 50% 50%,rgba(3,6,12,.25),rgba(3,6,12,.72))}
.fm .fm-over.on{display:flex}
.fm.fm-over-on .fm-ctl,.fm.fm-over-on .fm-cue,.fm.fm-over-on .fm-place,.fm.fm-over-on .fm-scrim{display:none}
.fm .fm-hint{margin:10px 0 0;font-size:15px;line-height:1.55;color:#4c615c}
.fm.fm-side .fm-card{left:auto;right:clamp(16px,2.4vw,30px);top:50%;bottom:auto;width:min(410px,35vw);max-height:calc(100% - 150px);overflow:auto;transform:translate(16px,-50%)}
.fm.fm-side .fm-card.on{transform:translate(0,-50%)}
.fm.fm-side .fm-opts{grid-template-columns:1fr}
.fm.fm-side .fm-opts button{text-align:left;padding-left:18px}
.fm.fm-side .fm-cue{right:auto;left:calc((100% - min(410px,35vw) - 30px) / 2);transform:translateX(-50%)}
.fm .fm-over .fm-kick{font-size:clamp(13px,1.6vw,16px);letter-spacing:.5em;color:#f5c84c;margin:0 0 10px}
.fm .fm-over h1{color:#fffaf0;margin:0;font-size:clamp(44px,9vw,108px);font-weight:700;letter-spacing:.14em;line-height:1.1;text-shadow:0 6px 40px rgba(0,0,0,.6)}
.fm .fm-over .fm-sub{margin:14px 0 30px;font-size:clamp(17px,2.2vw,24px);letter-spacing:.12em;color:rgba(247,243,234,.88)}
.fm .fm-over .fm-row{justify-content:center}
.fm .fm-over .fm-go{background:#f5c84c;color:#10302c}
.fm .fm-over .fm-go.ghost{background:rgba(255,255,255,.06);color:#f7f3ea;border-color:rgba(255,255,255,.35)}
.fm .fm-over .fm-meta{margin:22px 0 0;font-size:14px;color:rgba(247,243,234,.7);letter-spacing:.08em}
.fm .fm-credits{position:absolute;left:0;right:0;bottom:max(10px,env(safe-area-inset-bottom));font-size:11px;color:rgba(247,243,234,.45);letter-spacing:.04em;padding:0 16px}
.fm .fm-map{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;width:min(980px,92vw);margin:0 0 26px}
.fm .fm-map button{padding:14px 12px;border-radius:6px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);text-align:left;font-size:16px;line-height:1.45}
.fm .fm-map button:hover{background:rgba(255,255,255,.12)}
.fm .fm-map small{display:block;color:#f5c84c;font-size:12px;letter-spacing:.2em;margin-bottom:4px}
.fm .fm-fade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .6s ease}
.fm .fm-fade.on{opacity:1}
@media (max-width:640px){.fm .fm-opts{grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px}.fm .fm-opts button{padding:8px 8px;font-size:16px}.fm .fm-headline{top:13%;letter-spacing:.1em}.fm .fm-card{bottom:calc(max(12px,env(safe-area-inset-bottom)) + 62px)}.fm .fm-caption{bottom:calc(max(12px,env(safe-area-inset-bottom)) + 60px)}.fm .fm-ctl button{width:40px;height:40px}.fm .fm-ctl .fm-speed{font-size:13px}}
@media (prefers-reduced-motion:reduce){.fm *{transition-duration:.01s!important;animation:none!important}}
`;
  // 播放器放在 Shadow DOM 裡：App 的樣式不會影響它，它的樣式也不會影響 App
  function injectCSS(doc, into) {
    const s = doc.createElement("style");
    s.textContent = CSS;
    into.appendChild(s);
  }

  // ---------- 播放器 ----------
  function mount(host, id, opts = {}) {
    const film = FILMS[id];
    if (!film) throw Error("找不到這部電影課：" + id);
    const worldDef = WORLDS[film.world];
    if (!worldDef) throw Error("找不到這部電影課的畫面：" + film.world);
    const doc = host.ownerDocument || g.document;
    const shade = host.attachShadow ? host.shadowRoot || host.attachShadow({ mode: "open" }) : host;
    shade.innerHTML = "";
    injectCSS(doc, shade);
    const beats = compile(film);
    const firstOf = film.scenes.map((_, si) => beats.findIndex((b) => b.si === si));
    const concepts = opts.concepts || null; // 這門課實際有的概念標題（App 裡才有）
    const root = doc.createElement("div");
    root.className = "fm" + (opts.inline ? " fm-inline" : "");
    root.setAttribute("role", "region");
    root.setAttribute("aria-label", `電影課：${film.title}`);
    root.tabIndex = -1;
    const sceneBar = film.scenes.map(() => "<i><b></b></i>").join("");
    root.innerHTML = `<canvas aria-hidden="true"></canvas><div class="fm-vign"></div><div class="fm-top"></div><div class="fm-scrim"></div>
<div class="fm-bar" aria-hidden="true">${sceneBar}</div>
<div class="fm-place" aria-hidden="true"></div>
<div class="fm-chapter" aria-hidden="true"><small></small><strong></strong></div>
<div class="fm-headline" aria-hidden="true"></div>
<div class="fm-guess" aria-live="polite"></div>
<div class="fm-caption" aria-live="polite"><p></p></div>
<section class="fm-card fm-ask" aria-labelledby="fm-ask-q" aria-hidden="true"><p class="fm-kicker">先猜猜看<span class="fm-count"></span></p><h2 id="fm-ask-q"></h2><div class="fm-opts"></div><p class="fm-fb" aria-live="polite"></p></section>
<section class="fm-card fm-explore" aria-hidden="true"><p class="fm-kicker">拖拖看</p><label for="fm-range"></label><input id="fm-range" type="range"><p class="fm-read" aria-live="polite"></p><p class="fm-hint"></p><div class="fm-row"><button type="button" class="fm-go" data-act="next">繼續${svg("next")}</button></div></section>
<section class="fm-card fm-recap" aria-hidden="true"><p class="fm-kicker"></p><h2></h2><ol></ol><p class="fm-concepts"></p><div class="fm-row"><button type="button" class="fm-go" data-act="next"></button></div></section>
<button type="button" class="fm-cue" data-act="next">繼續${svg("next")}</button>
<div class="fm-ctl" role="toolbar" aria-label="播放控制">
<button type="button" data-act="prev" aria-label="上一步" title="上一步（←）">${svg("prev")}</button>
<button type="button" data-act="auto" aria-label="自動播放" aria-pressed="false" title="自動播放（A）">${svg("play")}</button>
<button type="button" data-act="next" aria-label="下一步" title="下一步（→）">${svg("next")}</button>
<button type="button" data-act="outline" aria-label="目錄" title="目錄（T）">${svg("list")}</button>
<button type="button" class="fm-speed" data-act="speed" aria-label="播放速度：1 倍" title="播放速度（按一下換；鍵盤 &lt; 慢一點、&gt; 快一點）">1×</button>
<button type="button" data-act="sound" aria-label="聲音" aria-pressed="false" title="背景音樂（M）">${svg("mute")}</button>
<button type="button" data-act="voice" aria-label="旁白" aria-pressed="false" title="旁白">${svg("voice")}</button>
<button type="button" data-act="close" aria-label="結束" title="結束（Esc）">${svg("close")}</button>
</div>
<nav class="fm-drawer" aria-label="電影課目錄" aria-hidden="true"><h2>目錄</h2><ol></ol></nav>
<div class="fm-over fm-title"><p class="fm-kick">電影課</p><h1></h1><p class="fm-sub"></p><div class="fm-row"><button type="button" class="fm-go" data-start="self">${svg("play")}開始看</button><button type="button" class="fm-go ghost" data-start="present">上課模式</button><button type="button" class="fm-go ghost" data-start="auto">自動播放</button></div><p class="fm-meta"></p><p class="fm-credits"></p></div>
<div class="fm-over fm-end"><p class="fm-kick">看完了</p><h1></h1><p class="fm-sub"></p><div class="fm-map"></div><div class="fm-row"><button type="button" class="fm-go" data-act="replay">${svg("replay")}從頭再看</button><button type="button" class="fm-go ghost" data-act="download" hidden>${svg("down")}下載上課影片</button><button type="button" class="fm-go ghost" data-act="close">${opts.exitLabel || "結束"}</button></div></div>
<div class="fm-fade"></div>`;
    shade.appendChild(root);
    const $ = (s) => root.querySelector(s);
    const canvas = $("canvas");
    const ctx = canvas.getContext("2d");
    const world = worldDef.create({ film, opts, doc });
    const sound = Sound();
    const narr = Narrator();
    const media = g.matchMedia ? g.matchMedia("(prefers-reduced-motion: reduce)") : null;
    let reduced = Boolean(media && media.matches);
    let mode = "self"; // self 自己看（遇到問題、拖拖看、重點卡會停）| present 上課（每一拍都停）| auto 自動播放
    let phase = "title"; // title | play | end
    let bi = 0,
      bt = 0,
      holding = false,
      waiting = false,
      paused = false,
      speed = 1;
    let liveFrom = null,
      liveCam = null,
      explore = null,
      chapterTimer = 0,
      idleTimer = 0,
      raf = 0,
      last = 0,
      clock = 0,
      dpr = 1,
      maxDpr = Math.min(2, g.devicePixelRatio || 1),
      cost = [],
      fadeT = 0,
      shiftX = 0,
      shiftY = 0,
      shiftDirty = true,
      shiftTarget = [0, 0];
    const answers = {};
    let destroyed = false;

    // 標題畫面
    $(".fm-title h1").textContent = film.title;
    $(".fm-title .fm-sub").textContent = film.sub || "";
    $(".fm-title .fm-meta").textContent = `${film.scenes.length} 場・${film.minutes ? `約 ${film.minutes} 分鐘・` : ""}遇到問題會停下來等你`;
    $(".fm-title .fm-credits").textContent = (film.credits || []).join("　");
    $(".fm-end h1").textContent = film.title;
    $(".fm-end .fm-sub").textContent = film.endLine || "每一場的重點都在這裡，點一下可以回去再看";
    $(".fm-end .fm-map").innerHTML = film.scenes
      .map((sc, si) => `<button type="button" data-jump="${si}"><small>第 ${si + 1} 場</small>${esc((sc.recapTitle || sc.title) + "")}</button>`)
      .join("");
    $(".fm-drawer ol").innerHTML =
      `<li><button type="button" data-jump="title"><small>00</small>片頭</button></li>` +
      film.scenes
        .map((sc, si) => {
          const rb = beats.findIndex((b) => b.si === si && b.kind === "recap");
          return `<li><button type="button" data-jump="${si}"><small>${String(si + 1).padStart(2, "0")}</small>${esc(sc.title)}</button></li>${rb >= 0 ? `<li><button type="button" class="sub" data-beat="${rb}">重點：${esc(beats[rb].recap.title)}</button></li>` : ""}`;
        })
        .join("") +
      `<li><button type="button" data-jump="end"><small>終</small>片尾</button></li>`;
    if (opts.onDownload) $('.fm-end [data-act="download"]').hidden = false;
    if (!narr.ok) $('[data-act="voice"]').hidden = true;
    if (opts.standalone) $('[data-act="close"]').hidden = true;
    if (opts.standalone) $('.fm-end [data-act="close"]').hidden = true;

    // ---------- 畫面大小與解析度 ----------
    function fit() {
      const r = root.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width * dpr)),
        h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        shiftDirty = true;
      }
      // 橫的大畫面：問題卡放在右邊；直的或小畫面：放在下面
      const side = r.width >= 860 && r.width / Math.max(1, r.height) >= 1.2;
      if (root.classList.contains("fm-side") !== side) {
        root.classList.toggle("fm-side", side);
        shiftDirty = true;
      }
    }
    // 卡片擋住的那一邊：把 3D 畫面的中心移到沒被擋住的地方
    function measureShift() {
      shiftDirty = false;
      const on = root.querySelector(".fm-card.on");
      if (!on) return (shiftTarget = [0, 0]);
      const r = root.getBoundingClientRect(),
        c = on.getBoundingClientRect();
      if (!r.width || !c.width) return (shiftTarget = [0, 0]);
      if (root.classList.contains("fm-side")) shiftTarget = [((c.left - r.left) / 2 - r.width / 2) * dpr, 0];
      else shiftTarget = [0, Math.min(0, ((c.top - r.top) * 0.5 - r.height / 2) * 0.9) * dpr];
    }
    dpr = maxDpr;
    const ro = g.ResizeObserver ? new g.ResizeObserver(fit) : null;
    if (ro) ro.observe(root);
    else g.addEventListener("resize", fit);
    // 依「畫一格花多久」調整解析度：只降 3D 畫面，字永遠清楚（不看兩格之間隔多久，30 Hz 的螢幕不代表電腦慢）
    function adapt(ms) {
      cost.push(ms);
      if (cost.length < 45) return;
      const avg = cost.reduce((a, b) => a + b, 0) / cost.length;
      cost = [];
      if (avg > 13 && dpr > 1) dpr = Math.max(1, dpr - 0.25);
      else if (avg < 5 && dpr < maxDpr) dpr = Math.min(maxDpr, dpr + 0.25);
      else return;
      fit();
    }

    // ---------- 狀態 ----------
    function beatState(b, t) {
      const p = clamp(b.dur ? t / b.dur : 1);
      const from = liveFrom || b.from;
      let st = mixState(from, b.to, p, b);
      if (explore && b.kind === "explore") st = { ...st, [explore.key]: explore.value };
      const camT = EASE[b.camEase || "inOut"](p);
      let cam = mixCam(liveCam || b.fromCam, b.toCam, reduced ? (p > 0 ? 1 : 0) : camT);
      return { st, cam, p };
    }
    function titleState() {
      const s = film.start;
      const cam = normCam(s.cam || {});
      // 片頭鏡頭慢慢繞
      const c = { ...cam, az: cam.az + (reduced ? 0 : Math.sin(clock / 14) * 10), el: cam.el + (reduced ? 0 : Math.sin(clock / 9) * 1.5) };
      return { st: { ...(s.state || {}), ...(s.title || {}) }, cam: c };
    }
    function endState() {
      const b = beats[beats.length - 1];
      const e = film.end || {};
      const cam = normCam(e.cam || {}, b.toCam);
      return { st: { ...b.to, ...(e.state || {}) }, cam: { ...cam, az: cam.az + (reduced ? 0 : clock * 2) } };
    }
    function current() {
      if (phase === "title") return titleState();
      if (phase === "end") return endState();
      const b = beats[bi];
      const s = beatState(b, bt);
      if (!reduced && b.drift !== false) {
        // 呼吸一樣的小幅鏡頭漂移，讓停住的畫面也是活的
        s.cam = { ...s.cam, az: s.cam.az + Math.sin(clock / 11) * 0.5, el: s.cam.el + Math.sin(clock / 7.3) * 0.25, lookAz: s.cam.lookAz + Math.sin(clock / 13) * 0.35 };
      }
      return s;
    }

    // ---------- 畫面上的字 ----------
    const caption = $(".fm-caption p");
    function setCaption(text) {
      caption.classList.remove("on");
      void caption.offsetWidth;
      caption.textContent = text || "";
      if (text) caption.classList.add("on");
    }
    function setHeadline(text) {
      const h = $(".fm-headline");
      if (!text) {
        h.classList.remove("on");
        return;
      }
      if (h.textContent !== text) {
        h.classList.remove("on");
        void h.offsetWidth;
        h.textContent = text;
      }
      h.classList.add("on");
    }
    function chapter(si) {
      const c = $(".fm-chapter");
      c.querySelector("small").textContent = `第 ${si + 1} 場`;
      c.querySelector("strong").textContent = film.scenes[si].title;
      c.classList.add("on");
      clearTimeout(chapterTimer);
      chapterTimer = setTimeout(() => c.classList.remove("on"), 3600);
    }
    function bar() {
      const items = root.querySelectorAll(".fm-bar i b");
      items.forEach((el, si) => {
        let w = 0;
        if (phase === "end") w = 100;
        else if (phase === "play") {
          if (si < beats[bi].si) w = 100;
          else if (si === beats[bi].si) {
            const n = film.scenes[si].beats.length;
            w = ((beats[bi].bi + (holding || waiting ? 1 : clamp(bt / beats[bi].dur))) / n) * 100;
          }
        }
        el.style.width = w.toFixed(1) + "%";
      });
    }
    function cards(which) {
      for (const k of ["ask", "explore", "recap"]) {
        const el = $(".fm-" + k);
        const on = k === which;
        el.classList.toggle("on", on);
        el.setAttribute("aria-hidden", String(!on));
      }
      shiftDirty = true;
    }
    function cue(on) {
      $(".fm-cue").classList.toggle("on", on);
    }
    function guess(text, ok) {
      const el = $(".fm-guess");
      el.className = "fm-guess" + (text ? " on" : "") + (ok === true ? " ok" : ok === false ? " no" : "");
      el.textContent = text || "";
    }

    // ---------- 一拍開始 ----------
    function enter(i, how = {}) {
      const prevBeat = phase === "play" ? beats[bi] : null;
      if (how.live && phase === "play") {
        // 從現在的畫面接下去（拖拖看之後、或上一拍還沒播完就按下一步）
        const s = current();
        liveFrom = s.st;
        liveCam = s.cam;
      } else {
        liveFrom = null;
        liveCam = null;
      }
      if (how.fade || reduced) flash();
      phase = "play";
      bi = i;
      bt = 0;
      holding = false;
      waiting = false;
      explore = null;
      const b = beats[i];
      showOver(null);
      cue(false);
      if (!prevBeat || prevBeat.si !== b.si) chapter(b.si);
      if (b.kind !== "reveal" && !(prevBeat && prevBeat.kind === "predict" && b.kind === "reveal")) guess("");
      sound.mood(b.to.night > 0.5 || b.mood === "night" ? "night" : "day");
      setHeadline(b.headline || "");
      let text = b.caption || "";
      if (b.kind === "reveal") {
        const a = answers[i - 1];
        if (a && !a.auto) {
          guess(a.ok ? `你猜「${a.text}」：猜對了` : `你猜「${a.text}」：一起看看為什麼`, a.ok);
        }
      }
      setCaption(WAITS.has(b.kind) ? "" : text);
      if (b.kind === "predict") openAsk(b);
      else if (b.kind === "explore") openExplore(b);
      else if (b.kind === "recap") openRecap(b);
      else cards(null);
      narr.say(b.kind === "predict" ? b.ask.q : b.kind === "recap" ? `重點：${b.recap.title}。${b.recap.points.join("。")}` : text);
      bar();
      highlightDrawer();
      if (opts.onBeat) opts.onBeat(b.si, b.bi);
    }
    function openAsk(b) {
      const card = $(".fm-ask");
      card.querySelector("h2").textContent = b.ask.q;
      card.querySelector(".fm-fb").textContent = "";
      card.querySelector(".fm-fb").className = "fm-fb";
      card.querySelector(".fm-count").textContent = "";
      const box = card.querySelector(".fm-opts");
      box.innerHTML = b.ask.options.map((o, k) => `<button type="button" data-opt="${k}">${esc(o.t)}</button>`).join("");
      box.querySelectorAll("[data-opt]").forEach((el) => (el.onclick = () => pick(Number(el.dataset.opt))));
      cards("ask");
      waiting = true;
      setTimeout(() => {
        const f = box.querySelector("button");
        if (f && phase === "play" && beats[bi] === b && mode !== "auto") f.focus({ preventScroll: true });
      }, 450);
    }
    function pick(k, auto = false) {
      const b = beats[bi];
      if (!b || b.kind !== "predict" || answers[bi]) return;
      const o = b.ask.options[k];
      const right = b.ask.options.findIndex((x) => x.ok);
      const ok = Boolean(o.ok);
      answers[bi] = auto ? { auto: true } : { k, ok, text: o.t };
      waiting = false;
      holding = true;
      const card = $(".fm-ask");
      card.querySelectorAll("[data-opt]").forEach((el, j) => {
        el.disabled = true;
        if (j === right) el.classList.add("ok");
        else if (j === k && !ok) el.classList.add("no");
      });
      const fb = card.querySelector(".fm-fb");
      if (auto) {
        fb.className = "fm-fb";
        fb.innerHTML = `<b>答案是「${esc(b.ask.options[right].t)}」</b>　${esc(b.ask.because || "")}`;
      } else if (ok) {
        fb.className = "fm-fb";
        fb.innerHTML = `<b>猜對了！</b>　${esc(b.ask.because || "接下來看看為什麼。")}`;
      } else {
        fb.className = "fm-fb no";
        fb.innerHTML = `<b>答案是「${esc(b.ask.options[right].t)}」</b>　${esc(o.why || "")}`;
      }
      sound.cue(ok || auto);
      if (!auto) narr.say(ok ? "猜對了！" : `答案是${b.ask.options[right].t}。${o.why || ""}`);
      const wait = auto ? 3200 : ok ? 1800 : 3600;
      setTimeout(() => {
        if (destroyed || phase !== "play" || beats[bi] !== b) return;
        if (mode === "present" && !auto) {
          holding = true;
          waiting = false;
          cue(true);
        } else next();
      }, wait);
    }
    function openExplore(b) {
      const c = b.control;
      const card = $(".fm-explore");
      card.querySelector("label").textContent = c.label;
      const input = card.querySelector("input");
      input.min = c.min;
      input.max = c.max;
      input.step = c.step || 1;
      const v0 = b.to[c.key] !== undefined ? b.to[c.key] : c.min;
      input.value = v0;
      explore = { key: c.key, value: Number(v0) };
      const read = card.querySelector(".fm-read");
      const show = () => {
        const s = { ...b.to, [c.key]: explore.value };
        read.textContent = c.readout ? c.readout(s, world) : String(explore.value);
      };
      input.oninput = () => {
        explore.value = Number(input.value);
        show();
      };
      show();
      card.querySelector(".fm-hint").textContent = b.caption || "";
      cards("explore");
      waiting = true;
    }
    function openRecap(b) {
      const card = $(".fm-recap");
      card.querySelector(".fm-kicker").textContent = `第 ${b.si + 1} 場・重點`;
      card.querySelector("h2").textContent = b.recap.title;
      const ol = card.querySelector("ol");
      ol.innerHTML = b.recap.points.map((x) => `<li>${esc(x)}</li>`).join("");
      const lis = ol.querySelectorAll("li");
      lis.forEach((li, k) => setTimeout(() => li.classList.add("on"), reduced ? 0 : 350 + k * 650));
      const cs = (b.scene.concepts || []).filter((t) => !concepts || concepts.includes(t));
      const cp = card.querySelector(".fm-concepts");
      cp.innerHTML = cs.length
        ? `課本概念：${cs.map((t) => (opts.onConcept ? `<button type="button" data-concept="${esc(t)}">${esc(t)}</button>` : `<span>${esc(t)}</span>`)).join("")}`
        : "";
      cp.querySelectorAll("[data-concept]").forEach((el) => (el.onclick = () => opts.onConcept(el.dataset.concept)));
      const nextScene = film.scenes[b.si + 1];
      card.querySelector("[data-act]").innerHTML = nextScene ? `下一場：${esc(nextScene.title)}${svg("next")}` : `看完了${svg("next")}`;
      cards("recap");
      waiting = true;
      setTimeout(() => {
        const btn = card.querySelector("[data-act]");
        if (phase === "play" && beats[bi] === b && mode !== "auto") btn.focus({ preventScroll: true });
      }, 600);
    }
    function showOver(which) {
      $(".fm-title").classList.toggle("on", which === "title");
      $(".fm-end").classList.toggle("on", which === "end");
      root.classList.toggle("fm-over-on", Boolean(which));
    }
    function flash() {
      const f = $(".fm-fade");
      f.style.transition = "none";
      f.style.opacity = "0.85";
      void f.offsetWidth;
      f.style.transition = "";
      f.style.opacity = "";
      fadeT = 0;
    }
    function highlightDrawer() {
      root.querySelectorAll(".fm-drawer [data-jump]").forEach((el) => {
        const on = phase === "play" && el.dataset.jump === String(beats[bi].si);
        if (on) el.setAttribute("aria-current", "true");
        else el.removeAttribute("aria-current");
      });
    }

    // ---------- 前進、後退、跳 ----------
    function next() {
      if (phase === "title") return start(mode);
      if (phase === "end") return;
      const b = beats[bi];
      if (b.kind === "predict" && !answers[bi]) {
        // 沒猜就按下一步：直接看答案
        pick(b.ask.options.findIndex((x) => x.ok), true);
        return;
      }
      if (bi >= beats.length - 1) return finale();
      const live = b.kind === "explore" || (!holding && !waiting && bt < b.dur);
      enter(bi + 1, { live });
    }
    function prev() {
      if (phase === "end") return enter(beats.length - 1, { fade: true });
      if (phase !== "play") return;
      if (bi === 0) return toTitle();
      // 一拍才剛開始就按上一步：回到上一拍的開頭；不然回到這一拍的開頭
      enter(bt < 1.2 ? bi - 1 : bi, { fade: true });
    }
    function jump(si) {
      if (si === "title") return toTitle();
      if (si === "end") return finale();
      drawer(false);
      enter(firstOf[Number(si)], { fade: true });
    }
    function finale() {
      phase = "end";
      cards(null);
      cue(false);
      guess("");
      setCaption("");
      setHeadline("");
      showOver("end");
      bar();
      narr.say(`看完了。${film.title}的每一場重點都在這裡。`);
      sound.mood("night");
      if (opts.onEnd) opts.onEnd();
      setTimeout(() => {
        const f = root.querySelector(".fm-end .fm-go");
        if (f) f.focus({ preventScroll: true });
      }, 300);
    }
    function toTitle() {
      phase = "title";
      cards(null);
      cue(false);
      guess("");
      setCaption("");
      setHeadline("");
      showOver("title");
      bar();
    }
    function start(m) {
      setMode(m);
      enter(0, { fade: false });
    }
    function setMode(m) {
      mode = m;
      const a = $('[data-act="auto"]');
      a.setAttribute("aria-pressed", String(m === "auto"));
      a.innerHTML = svg(m === "auto" ? "pause" : "play");
      a.setAttribute("aria-label", m === "auto" ? "停止自動播放" : "自動播放");
      root.classList.toggle("fm-auto", m === "auto");
      poke();
    }
    function drawer(on) {
      const d = $(".fm-drawer");
      const open = on === undefined ? !d.classList.contains("on") : on;
      d.classList.toggle("on", open);
      d.setAttribute("aria-hidden", String(!open));
      if (open) {
        const f = d.querySelector('[aria-current="true"]') || d.querySelector("button");
        if (f) f.focus({ preventScroll: true });
      }
    }
    function setSound(v) {
      sound.set(v);
      const b = $('[data-act="sound"]');
      b.setAttribute("aria-pressed", String(sound.on));
      b.innerHTML = svg(sound.on ? "sound" : "mute");
      if (opts.prefs) opts.prefs.set("sound", sound.on);
    }
    function setVoice(v) {
      narr.set(v);
      $('[data-act="voice"]').setAttribute("aria-pressed", String(narr.on));
      if (opts.prefs) opts.prefs.set("voice", narr.on);
    }
    function setSpeed(v, quiet) {
      speed = SPEEDS.includes(Number(v)) ? Number(v) : 1;
      narr.rate(speed);
      const b = $('[data-act="speed"]');
      b.textContent = `${speed}×`;
      b.setAttribute("aria-label", `播放速度：${speed} 倍`);
      b.toggleAttribute("data-on", speed !== 1);
      if (!quiet && opts.prefs && opts.prefs.put) opts.prefs.put("speed", speed === 1 ? null : speed);
    }
    function exit() {
      if (opts.onExit) opts.onExit();
      else if (!opts.standalone) destroy();
    }

    // ---------- 每一格 ----------
    function frame(now) {
      if (destroyed) return;
      raf = g.requestAnimationFrame(frame);
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
      last = now;
      if (paused || doc.hidden) return;
      clock += dt;
      fadeT += dt;
      if (phase === "play") tick(dt);
      const t0 = g.performance ? g.performance.now() : 0;
      draw();
      if (g.performance) adapt(g.performance.now() - t0);
      if (phase === "play") bar();
    }
    function tick(dt) {
      const b = beats[bi];
      bt += dt * speed;
      if (holding || waiting) {
        if (b.kind === "predict" && mode === "auto" && !answers[bi] && bt > (b.wait || 6)) pick(b.ask.options.findIndex((x) => x.ok), true);
        if (b.kind === "predict" && mode === "auto" && !answers[bi]) {
          const left = Math.max(0, Math.ceil(((b.wait || 6) - bt) / speed));
          const el = $(".fm-ask .fm-count");
          const txt = left ? `想一想… ${left}` : "";
          if (el.textContent !== txt) el.textContent = txt;
        }
        if (b.kind === "explore" && mode === "auto") {
          // 自動播放：慢慢把拉桿從頭拉到尾
          const c = b.control;
          const p = clamp((bt - 0.8) / Math.max(2, (b.auto || 8) - 1.6));
          explore.value = lerp(c.min, c.max, EASE.sine(p));
          $(".fm-explore input").value = explore.value;
          $(".fm-explore .fm-read").textContent = c.readout ? c.readout({ ...b.to, [c.key]: explore.value }, world) : String(Math.round(explore.value));
          if (bt > (b.auto || 8)) next();
        }
        if (b.kind === "recap" && mode === "auto" && bt > recapDwell(b)) next();
        return;
      }
      if (bt >= b.dur) {
        if (narr.busy && mode !== "present") return; // 旁白還沒唸完就等一下
        if (WAITS.has(b.kind)) {
          waiting = true;
          return;
        }
        if (mode === "present") {
          holding = true;
          cue(true);
        } else next();
      }
    }
    let lastDraw = 0;
    function draw() {
      const s = current();
      fit();
      const w = canvas.width,
        h = canvas.height;
      if (shiftDirty) measureShift();
      const now = clock;
      const k = reduced || !lastDraw ? 1 : 1 - Math.exp(-Math.max(0, now - lastDraw) * 4.5);
      lastDraw = now || 1e-6;
      shiftX += (shiftTarget[0] - shiftX) * k;
      shiftY += (shiftTarget[1] - shiftY) * k;
      const v = view(s.cam, w, h, shiftX, shiftY);
      // ui：字和線的大小（跟著畫面大小，不跟著鏡頭的視角）
      const ui = dpr * clamp(Math.min(w, h) / dpr / 720, 0.85, 1.6);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      world.draw(ctx, s.st, v, { w, h, dpr, ui, t: clock, reduced, phase });
      const place = phase === "play" ? beats[bi].place || (world.place ? world.place(s.st) : "") : world.place && phase === "end" ? world.place(s.st) : "";
      const pl = $(".fm-place");
      if (pl.textContent !== place) pl.textContent = place;
    }

    // ---------- 操作 ----------
    function onClick(e) {
      const t = e.target.closest("[data-act],[data-start],[data-jump],[data-beat]");
      if (!t || !root.contains(t)) return;
      poke();
      if (t.dataset.start) {
        unlockAudio();
        return start(t.dataset.start);
      }
      if (t.dataset.jump !== undefined) {
        drawer(false);
        return jump(t.dataset.jump);
      }
      if (t.dataset.beat !== undefined) {
        drawer(false);
        return enter(Number(t.dataset.beat), { fade: true });
      }
      const a = t.dataset.act;
      if (a === "next") next();
      else if (a === "prev") prev();
      else if (a === "auto") {
        if (phase === "title") return start("auto");
        setMode(mode === "auto" ? "self" : "auto");
        if (mode === "auto" && holding) next();
      } else if (a === "outline") drawer();
      else if (a === "sound") setSound(!sound.on);
      else if (a === "voice") setVoice(!narr.on);
      else if (a === "speed") setSpeed(speedStep(speed, 1, true));
      else if (a === "close") exit();
      else if (a === "replay") start(mode);
      else if (a === "download" && opts.onDownload) opts.onDownload();
    }
    function unlockAudio() {
      // 瀏覽器規定要在按下按鈕時才能開聲音
      if (opts.prefs && opts.prefs.get("sound")) setSound(true);
      if (opts.prefs && opts.prefs.get("voice")) setVoice(true);
    }
    function onKey(e) {
      if (destroyed) return;
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.key !== "Escape") {
        if (!(e.target.type === "range" && (e.key === "Enter" || e.key === " "))) return;
      }
      const k = e.key;
      let used = true;
      if (k === "ArrowRight" || k === "PageDown" || k === " " || k === "Enter") {
        if ((k === " " || k === "Enter") && e.target && e.target.tagName === "BUTTON" && root.contains(e.target)) return;
        next();
      } else if (k === "ArrowLeft" || k === "PageUp") prev();
      else if (k === "t" || k === "T") drawer();
      else if (k === "a" || k === "A") setMode(mode === "auto" ? "self" : "auto");
      else if (k === "m" || k === "M") setSound(!sound.on);
      else if (k === "k" || k === "K") paused = !paused;
      else if (k === "<" || k === ",") setSpeed(speedStep(speed, -1, false));
      else if (k === ">" || k === ".") setSpeed(speedStep(speed, 1, false));
      else if (k === "Escape") {
        if ($(".fm-drawer").classList.contains("on")) drawer(false);
        else exit();
      } else if (/^[1-9]$/.test(k) && Number(k) <= film.scenes.length) jump(Number(k) - 1);
      else used = false;
      if (used) {
        e.preventDefault();
        poke();
      }
    }
    let touch = null;
    function onTouchStart(e) {
      if (e.touches.length !== 1) return;
      touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
    }
    function onTouchEnd(e) {
      if (!touch) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touch.x,
        dy = t.clientY - touch.y;
      const quick = Date.now() - touch.t < 600;
      touch = null;
      if (!quick || Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.7) return;
      if (e.target.closest(".fm-card,.fm-drawer,.fm-ctl,input")) return;
      if (dx < 0) next();
      else prev();
    }
    function poke() {
      root.classList.remove("fm-idle");
      clearTimeout(idleTimer);
      if (mode === "auto") idleTimer = setTimeout(() => root.classList.add("fm-idle"), 2600);
    }
    function onMotion() {
      reduced = Boolean(media && media.matches);
    }
    root.addEventListener("click", onClick);
    root.addEventListener("pointermove", poke);
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchend", onTouchEnd);
    doc.addEventListener("keydown", onKey);
    if (media && media.addEventListener) media.addEventListener("change", onMotion);

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      g.cancelAnimationFrame(raf);
      clearTimeout(chapterTimer);
      clearTimeout(idleTimer);
      doc.removeEventListener("keydown", onKey);
      if (media && media.removeEventListener) media.removeEventListener("change", onMotion);
      if (ro) ro.disconnect();
      else g.removeEventListener("resize", fit);
      sound.stop();
      narr.stop();
      if (world.destroy) world.destroy();
      shade.innerHTML = "";
    }

    // 開場：上次的播放速度（這台裝置記得），直接跳到某一場，或停在片頭
    setSpeed(opts.speed || (opts.prefs && opts.prefs.value ? opts.prefs.value("speed") : 1), true);
    fit();
    if (opts.scene !== undefined && opts.scene !== null && firstOf[opts.scene] >= 0) {
      setMode(opts.mode || "self");
      enter(firstOf[opts.scene]);
    } else toTitle();
    raf = g.requestAnimationFrame(frame);
    root.focus({ preventScroll: true });
    return {
      root,
      destroy,
      jump,
      next,
      prev,
      start,
      get state() {
        return { phase, scene: phase === "play" ? beats[bi].si : null, beat: bi, mode, speed };
      },
      setSpeed,
      // 測試用：直接畫某一拍的某個時間點
      _seek(i, t) {
        if (phase !== "play" || bi !== i) enter(i);
        bt = t;
        liveFrom = null;
        liveCam = null;
        measureShift();
        shiftX = shiftTarget[0];
        shiftY = shiftTarget[1];
        draw();
      },
      _pause(on) {
        paused = Boolean(on);
      },
      _beats: beats,
    };
  }

  // ---------- 離線檔（上課影片） ----------
  // 把播放器、這部片的畫面和資料放進一個 HTML 檔：不用網路、不用安裝 App，上課時一拍一拍講，也能自動播放。
  function standalone(id, extra = {}) {
    const film = FILMS[id];
    const w = WORLDS[film.world];
    // 程式和資料裡的「</script」要改寫，不然瀏覽器會以為 <script> 在那裡結束
    const safe = (t) => t.replace(/<\/(script)/gi, "<\\/$1");
    const data = safe((w.data || []).map((k) => `window.LS.${k}=${JSON.stringify(L[k])};`).join(""));
    const parts = [SOURCES.film].concat(w.sources || []);
    const code = safe(parts.map((f) => `(${f.toString()})(window);`).join("\n"));
    const opts = JSON.stringify({ standalone: true, art: extra.art || null, concepts: extra.concepts || null });
    const title = `${film.title}：電影課`;
    return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(title)}</title><style>html,body{margin:0;height:100%;background:#05080f}</style></head><body><div id="film"></div><script>window.LS=window.LS||{};${data}</script><script>${code}</script><script>(function(){var o=${opts};window.LS.Film.mount(document.getElementById("film"),${JSON.stringify(id)},o);})();</script></body></html>`;
  }

  // ---------- 註冊 ----------
  function register(film) {
    FILMS[film.id] = film;
  }
  function world(name, def) {
    WORLDS[name] = def;
  }
  // 這門課（課程名稱）有沒有電影課
  function forCourse(title) {
    return Object.values(FILMS).find((f) => f.match && f.match.test(String(title || ""))) || null;
  }
  // 某個概念（標題）在哪一場
  function sceneOf(film, conceptTitle) {
    if (!film) return -1;
    return film.scenes.findIndex((sc) => (sc.concepts || []).includes(conceptTitle));
  }

  L.Film = {
    register,
    world,
    mount,
    standalone,
    forCourse,
    sceneOf,
    compile,
    get films() {
      return { ...FILMS };
    },
    get worlds() {
      return { ...WORLDS };
    },
    // 給各個世界用的工具
    kit: { D2R, clamp, lerp, smooth, EASE, angLerp, V, dir, rng, view, normCam, mixCam, mixState, units, esc, SPEEDS, speedStep },
    SOURCES,
  };
})(typeof window !== "undefined" ? window : globalThis);
