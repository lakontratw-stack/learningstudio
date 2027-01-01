(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 音效（2026-12-23）：答對、再想想、翻牌、寫完一筆、蓋章、蓋東西……全部當場用 Web Audio 合成，沒有音檔、不連網。
  // 音色像拇指琴和木頭。連續答對時，音一個一個往上爬（五聲音階），答錯只有一聲悶悶的木頭聲，不嚇人。
  // 開關記在這台裝置（預設開）；晚上九點以後自動小聲一半。瀏覽器要等第一次點畫面才准出聲。

  // ---------- 樂譜（純資料，測試用得到） ----------
  // 五聲音階：C D E G A 往上三個八度（MIDI 音高）
  const SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const step = (n) => SCALE[Math.max(0, Math.min(SCALE.length - 1, n))];
  // 每一種聲音：[幾秒後, 樂器, 音高或頻率, 大小]
  const SCORE = {
    // k：連續答對幾題（1 起）。從低往高爬，爬到頂就停在高處
    right: (k = 1) => {
      const n = Math.min(7, Math.max(1, k) - 1);
      return [[0, "kalimba", step(n), 0.5], [0.085, "kalimba", step(n + 2), 0.55]].concat(k >= 3 ? [[0.17, "kalimba", step(n + 3), 0.4]] : []);
    },
    wrong: () => [[0, "wood", 190, 0.34], [0.11, "wood", 160, 0.28]],
    tap: () => [[0, "tick", 1900, 0.2]],
    pick: () => [[0, "wood", 520, 0.2]],
    flip: () => [[0, "paper", 0, 0.3]],
    pop: () => [[0, "pop", 320, 0.4]],
    // k：第幾筆（0 起）
    stroke: (k = 0) => [[0, "kalimba", step(k % 8), 0.38]],
    stamp: () => [[0, "thud", 130, 0.9], [0.02, "paper", 0, 0.2], [0.24, "kalimba", 84, 0.36], [0.31, "kalimba", 88, 0.36], [0.38, "kalimba", 91, 0.4]],
    // 替你高興（js/joy.js）：擊掌（k 是 2 的話更大聲：跟家人的）、大家歡呼、拍手、心跳、吹捲、說說的小叫聲
    slap: (k = 1) => [[0, "clap", 1500, k > 1 ? 1 : 0.7], [0.006, "thud", 210, k > 1 ? 0.9 : 0.5]],
    cheer: () => Array.from({ length: 26 }, (_, i) => [0.05 + i * 0.045 + (i % 3) * 0.013, "clap", 1100 + ((i * 397) % 900), 0.3 * Math.min(1, (28 - i) / 14)]).concat([[0.02, "kalimba", 79, 0.4], [0.12, "kalimba", 84, 0.42], [0.22, "kalimba", 88, 0.46], [0.36, "bell", 96, 0.18]]),
    claps: () => [0, 0.17, 0.34, 0.51, 0.68].map((t, i) => [t, "clap", 1250 + (i % 2) * 260, 0.42]),
    beat: () => [[0, "thud", 96, 0.7], [0.19, "thud", 84, 0.5], [0.62, "thud", 96, 0.6], [0.81, "thud", 84, 0.4]],
    toot: () => [[0, "toot", 520, 0.3], [0.52, "toot", 620, 0.34]],
    boing: () => [[0, "chirp", 420, 0.34], [0.44, "chirp", 380, 0.24]],
    giggle: () => [[0, "chirp", 620, 0.26], [0.12, "chirp", 700, 0.28], [0.24, "chirp", 660, 0.24]],
    ooh: () => [[0, "coo", 380, 0.32]],
    drop: () => [[0, "slide", 1300, 0.16], [0.46, "wood", 420, 0.4], [0.56, "kalimba", 91, 0.26]],
    shake: () => Array.from({ length: 8 }, (_, i) => [i * 0.11, "paper", 0, i % 2 ? 0.22 : 0.3]),
    done: () => [[0, "kalimba", 72, 0.45], [0.1, "kalimba", 76, 0.45], [0.2, "kalimba", 79, 0.45], [0.32, "kalimba", 84, 0.55], [0.32, "kalimba", 91, 0.25], [0.46, "bell", 96, 0.16]],
    star: (k = 0) => [[0, "bell", step(5 + k), 0.24], [0.07, "bell", step(7 + k), 0.16]],
    build: () => [[0, "wood", 430, 0.4], [0.17, "wood", 480, 0.42], [0.34, "wood", 430, 0.4], [0.56, "pop", 260, 0.5], [0.66, "kalimba", 79, 0.4], [0.75, "kalimba", 84, 0.45], [0.84, "bell", 91, 0.2]],
    // 敲石膏（js/town-knock.js）。k：第幾下。第二下縫裡有光；第三下停一下下，整個裂開，一片一片掉在地上
    knock: (n = 1) => {
      const k = Math.max(1, Math.min(3, n || 1));
      return [[0.05, "wood", 250 + k * 34, 0.55], [0.052, "thud", 150 + k * 16, 0.5], [0.07, "crack", 2100, 0.2 + k * 0.06], [0.13, "tick", 2600, 0.16], [0.19, "tick", 1900, 0.12]].concat(
        k === 2 ? [[0.16, "bell", 88, 0.09], [0.28, "bell", 93, 0.09], [0.42, "bell", 96, 0.08]] : [],
        k >= 3
          ? [[0.3, "crack", 1300, 0.5], [0.31, "thud", 92, 0.9], [0.34, "bell", 84, 0.2], [0.4, "bell", 88, 0.18], [0.46, "bell", 91, 0.18], [0.54, "bell", 96, 0.16]].concat(
              Array.from({ length: 15 }, (_, i) => [0.5 + i * 0.062 + (i % 4) * 0.021, i % 3 ? "tick" : "wood", 520 + ((i * 397) % 1300), 0.24 * (1 - i / 19)]),
            )
          : [],
      );
    },
    // 起霧的窗戶（js/town-glass.js）：呵氣、手指擦過玻璃（吱）、開窗
    breath: () => [[0, "breath", 620, 0.42]],
    wipe: (k = 1) => [[0, "rub", 900 + (k % 4) * 170, 0.24]],
    window: () => [[0, "wood", 210, 0.3], [0.06, "steam", 0, 0.12], [0.34, "wood", 170, 0.34]],
    wake: () => [[0, "kalimba", 76, 0.35], [0.12, "kalimba", 81, 0.38]],
    sleep: () => [[0, "kalimba", 79, 0.3], [0.28, "kalimba", 76, 0.28], [0.56, "kalimba", 72, 0.3]],
    train: () => [[0, "steam", 0, 0.2], [0.24, "steam", 0, 0.16], [0.48, "steam", 0, 0.2], [0.72, "steam", 0, 0.16], [0.9, "whistle", 660, 0.13]],
    // 小鎮裡的東西（js/town-data.js）
    chime: () => [[0, "bell", 93, 0.24], [0.16, "bell", 88, 0.22], [0.32, "bell", 84, 0.22], [0.5, "bell", 81, 0.24]],
    bell: () => [[0, "bell", 79, 0.42], [0.5, "bell", 79, 0.34], [1, "bell", 79, 0.26]],
    siren: () => [[0, "whistle", 760, 0.12], [0.45, "whistle", 570, 0.12], [0.9, "whistle", 760, 0.1]],
    drum: () => [[0, "thud", 120, 0.8], [0.3, "thud", 120, 0.6], [0.45, "thud", 150, 0.7], [0.75, "thud", 120, 0.85]],
    wood: () => [[0, "wood", 330, 0.36], [0.15, "wood", 390, 0.32]],
    steam: () => [[0, "steam", 0, 0.22], [0.2, "steam", 0, 0.18], [0.42, "steam", 0, 0.14]],
    meow: () => [[0, "meow", 600, 0.5]], // 便利商店門口的貓
    coin: () => [[0, "bell", 98, 0.2], [0.09, "bell", 103, 0.22], [0.34, "wood", 620, 0.2]],
    fire: () => Array.from({ length: 11 }, (_, i) => [i * 0.12 + (i % 4) * 0.03, "tick", 900 + (i % 5) * 330, 0.13]),
    camera: () => [[0, "tick", 2400, 0.28], [0.08, "paper", 0, 0.24], [0.3, "tick", 1500, 0.2]],
    motor: () => Array.from({ length: 9 }, (_, i) => [i * 0.13, "wood", 110 + (i % 2) * 18, 0.26]),
    roll: () => Array.from({ length: 9 }, (_, i) => [i * (0.07 + i * 0.006), "wood", 520 - i * 36, 0.24 - i * 0.015]),
    stairs: () => [72, 76, 79, 84, 88, 91].map((m, i) => [i * 0.2, "kalimba", m, 0.38]),
    guitar: () => [64, 71, 76, 79, 83, 88].map((m, i) => [i * 0.055, "kalimba", m, 0.34]),
    bubble: () => Array.from({ length: 7 }, (_, i) => [i * 0.14, "pop", 300 + (i % 3) * 140, 0.26]),
    horn: () => [[0, "whistle", 220, 0.2], [0.02, "whistle", 277, 0.14]],
    // 立體故事書：翻一大頁、心跳
    page: () => [[0, "paper", 0, 0.2], [0.13, "paper", 0, 0.3], [0.3, "paper", 0, 0.2], [0.78, "thud", 150, 0.3]],
    // 紙雕的立體書：慢慢翻一張厚紙、手指把它掀起來、放下去、紙片一片一片站好
    leaf: () => [[0, "paper", 0, 0.18], [0.2, "paper", 0, 0.24], [0.46, "paper", 0, 0.2], [0.72, "paper", 0, 0.14]],
    lift: () => [[0, "paper", 0, 0.14]],
    settle: () => [[0, "paper", 0, 0.22], [0.17, "paper", 0, 0.16], [0.36, "thud", 150, 0.22]],
    fold: () => [[0, "tick", 900, 0.11], [0.02, "paper", 0, 0.14], [0.08, "tick", 1300, 0.09], [0.14, "tick", 1050, 0.08], [0.17, "thud", 190, 0.16], [0.25, "tick", 1500, 0.06]],
    heart: () => [[0, "thud", 92, 0.95], [0.2, "thud", 80, 0.7], [0.85, "thud", 92, 0.95], [1.05, "thud", 80, 0.7]],
    // 鉛筆寫字
    pencil: () => Array.from({ length: 5 }, (_, i) => [i * 0.11, "tick", 1500 + (i % 3) * 260, 0.07]),
    chalk: () => Array.from({ length: 6 }, (_, i) => [i * 0.16, "tick", 3000 - (i % 2) * 500, 0.16]),
    thunder: () => [[0.7, "rumble", 74, 0.34], [1.15, "rumble", 58, 0.26], [1.9, "rumble", 48, 0.16]], // 小鎮打雷：先看到光，過一下才聽到
    // 數學實驗桌（js/lab-bench.js）：木頭放到桌上、抽一張紙、塑膠片、銅的東西、玻璃、軟的東西、倒水。k 是東西多小（0 很大、5 很小：聲音越高越輕）
    clack: (k = 2) => ((k = Math.min(8, k)), [[0, "block", 420 + k * 92, 0.5 - k * 0.045], [0.105, "block", 455 + k * 98, 0.13], [0.16, "block", 470 + k * 100, 0.05]]),
    slide: () => [[0, "paper", 0, 0.16]],
    click: (k = 2) => ((k = Math.min(8, k)), [[0, "tick", 1700 + k * 220, 0.22], [0.016, "block", 1000 + k * 110, 0.08], [0.1, "tick", 2500, 0.05]]),
    clink: (k = 2) => ((k = Math.min(8, k)), [[0, "bell", 88 + k * 2, 0.13], [0.004, "tick", 3400, 0.12], [0.1, "bell", 89 + k * 2, 0.04]]),
    ting: () => [[0, "glassy", 2350, 0.15], [0.09, "glassy", 2420, 0.04]],
    pat: () => [[0, "thud", 210, 0.2], [0.01, "paper", 0, 0.05]],
    pour: () => [[0, "gurgle", 0, 0.3]],
    // 數學教室的抽屜：木頭滑出來，到底「叩」一聲
    drawer: () => [[0, "steam", 0, 0.16], [0.07, "steam", 0, 0.2], [0.16, "steam", 0, 0.12], [0.3, "block", 330, 0.42], [0.37, "block", 380, 0.08], [0.31, "tick", 3000, 0.08]],
    // 數學教室的桌燈：拉一下開關，燈亮（k 是 2）、燈滅
    switch: (k = 1) => [[0, "tick", 1700, 0.4], [0.045, "block", 1500, 0.2], [0.05, "tick", 3100, 0.3]].concat(k > 1 ? [[0.07, "bell", 91, 0.035]] : []),
    rain: () => Array.from({ length: 14 }, (_, i) => [i * 0.07 + (i % 3) * 0.02, "tick", 2600 - (i % 5) * 260, 0.07]),
  };
  const NAMES = Object.keys(SCORE);
  const loud = (hour) => (hour >= 21 || hour < 6 ? 0.45 : 1);

  L.Sfx = { NAMES, SCORE, SCALE, loud, play() {}, on: () => false, set() {}, loop() {} };
  if (typeof document === "undefined") return;

  // ---------- 樂器 ----------
  const Ctx = g.AudioContext || g.webkitAudioContext;
  let ac = null,
    out = null,
    noise = null;
  function ensure() {
    if (!Ctx) return false;
    if (!ac) {
      try {
        ac = new Ctx();
      } catch (_) {
        return false;
      }
      out = ac.createGain();
      const squash = ac.createDynamicsCompressor();
      squash.threshold.value = -16;
      squash.ratio.value = 5;
      out.connect(squash);
      squash.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== "running") ac.resume().catch(() => {});
    return true;
  }
  const tone = (type, f, t, dur, vol, to) => {
    const o = ac.createOscillator(),
      a = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.8);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a);
    a.connect(out);
    o.start(t);
    o.stop(t + dur + 0.05);
  };
  const hiss = (f, q, t, dur, vol, to) => {
    const s = ac.createBufferSource(),
      b = ac.createBiquadFilter(),
      a = ac.createGain();
    s.buffer = noise;
    b.type = "bandpass";
    b.Q.value = q;
    b.frequency.setValueAtTime(f, t);
    if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(vol, t + dur * 0.18);
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b);
    b.connect(a);
    a.connect(out);
    s.start(t, Math.random() * 0.5, dur + 0.05);
  };
  const PLAYERS = {
    kalimba(m, t, v) {
      const f = hz(m);
      tone("sine", f, t, 0.62, v * 0.5);
      tone("sine", f * 2, t, 0.26, v * 0.13);
      tone("triangle", f * 5.4, t, 0.05, v * 0.07);
    },
    bell(m, t, v) {
      const f = hz(m);
      tone("sine", f, t, 0.9, v * 0.5);
      tone("sine", f * 2.76, t, 0.4, v * 0.16);
    },
    wood(f, t, v) {
      tone("sine", f, t, 0.13, v * 0.75, f * 0.82);
      hiss(f * 3, 3, t, 0.035, v * 0.4);
    },
    tick: (f, t, v) => hiss(f, 6, t, 0.03, v),
    // 一塊木頭碰到木頭桌面：兩個很短的共鳴，加一點碰撞的雜音
    block(f, t, v) {
      tone("sine", f, t, 0.075, v * 0.62, f * 0.93);
      tone("sine", f * 2.41, t, 0.034, v * 0.26);
      tone("sine", f * 0.42, t, 0.09, v * 0.34);
      hiss(f * 3.4, 1.4, t, 0.014, v * 0.7);
    },
    glassy(f, t, v) {
      tone("sine", f, t, 0.5, v * 0.5);
      tone("sine", f * 2.32, t, 0.26, v * 0.22);
      tone("sine", f * 4.25, t, 0.1, v * 0.1);
    },
    // 倒水：沙沙的水柱，加上咕嘟咕嘟的泡泡，越倒越滿音越高
    gurgle(_, t, v) {
      hiss(1500, 0.7, t, 0.85, v * 0.34, 2500);
      for (let i = 0; i < 12; i++) {
        const u = i / 12;
        tone("sine", 300 + u * 420 + ((i * 397) % 170), t + 0.05 + u * 0.72 + ((i * 131) % 40) / 1000, 0.075, v * (0.2 + ((i * 53) % 30) / 160), 560 + u * 560);
      }
    },
    paper: (_, t, v) => hiss(900, 0.8, t, 0.15, v * 0.8, 3600),
    pop: (f, t, v) => tone("sine", f, t, 0.12, v * 0.6, f * 2.8),
    thud(f, t, v) {
      tone("sine", f, t, 0.2, v * 0.75, f * 0.42);
      hiss(420, 1, t, 0.05, v * 0.35);
    },
    // 石膏裂開：脆脆的一聲，後面一點沙沙的
    crack(f, t, v) {
      hiss(f, 1.4, t, 0.04, v);
      hiss(f * 1.9, 2.2, t + 0.018, 0.05, v * 0.7);
      hiss(f * 0.6, 0.8, t + 0.03, 0.2, v * 0.5, f * 0.3);
    },
    breath: (f, t, v) => (hiss(f, 0.6, t, 1.1, v, f * 0.55), hiss(f * 3.4, 0.5, t + 0.05, 0.8, v * 0.22, f * 1.8)),
    // 濕濕的玻璃：短短的一聲，音高往上滑
    rub: (f, t, v) => (tone("sine", f, t, 0.1, v * 0.5, f * 1.22), hiss(f * 2.2, 5, t, 0.11, v, f * 2.7)),
    steam: (_, t, v) => hiss(520, 0.7, t, 0.16, v, 260),
    // 遠遠的雷：低低的一陣
    rumble(f, t, v) {
      const s = ac.createBufferSource(),
        b = ac.createBiquadFilter(),
        a = ac.createGain();
      s.buffer = noise;
      s.loop = true;
      b.type = "lowpass";
      b.Q.value = 0.7;
      b.frequency.setValueAtTime(f * 3.2, t);
      b.frequency.exponentialRampToValueAtTime(f, t + 1.7);
      a.gain.setValueAtTime(0.0001, t);
      a.gain.exponentialRampToValueAtTime(v, t + 0.16);
      a.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      s.connect(b);
      b.connect(a);
      a.connect(out);
      s.start(t, Math.random() * 0.5);
      s.stop(t + 2);
    },
    // 拍手：兩聲很近的短雜音，悶悶的尾巴
    clap(f, t, v) {
      hiss(f, 1.1, t, 0.022, v * 1.1);
      hiss(f * 0.9, 0.9, t + 0.011, 0.09, v, f * 0.55);
    },
    // 說說的小叫聲：往上滑的短音
    chirp: (f, t, v) => tone("sine", f, t, 0.15, v, f * 1.7),
    coo(f, t, v) {
      tone("sine", f, t, 0.2, v, f * 1.55);
      tone("sine", f * 1.5, t + 0.17, 0.34, v * 0.9, f * 1.08);
    },
    slide: (f, t, v) => tone("sine", f, t, 0.46, v, f * 0.36),
    // 吹捲：有一點鼻音的喇叭
    toot(f, t, v) {
      const o = ac.createOscillator(),
        b = ac.createBiquadFilter(),
        a = ac.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(f * 0.86, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      b.type = "bandpass";
      b.Q.value = 2.2;
      b.frequency.setValueAtTime(900, t);
      b.frequency.linearRampToValueAtTime(1700, t + 0.12);
      a.gain.setValueAtTime(0.0001, t);
      a.gain.exponentialRampToValueAtTime(v, t + 0.03);
      a.gain.setValueAtTime(v, t + 0.27);
      a.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      o.connect(b);
      b.connect(a);
      a.connect(out);
      o.start(t);
      o.stop(t + 0.4);
    },
    // 貓叫：音高往上再往下，嘴巴「咪——嗷」張開再合起來
    meow(f, t, v) {
      const o = ac.createOscillator(),
        a = ac.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(f * 0.82, t);
      o.frequency.linearRampToValueAtTime(f * 1.32, t + 0.13);
      o.frequency.linearRampToValueAtTime(f * 1.16, t + 0.32);
      o.frequency.linearRampToValueAtTime(f * 0.74, t + 0.6);
      a.gain.setValueAtTime(0.0001, t);
      a.gain.exponentialRampToValueAtTime(v, t + 0.07);
      a.gain.setValueAtTime(v, t + 0.28);
      a.gain.exponentialRampToValueAtTime(0.0001, t + 0.64);
      a.connect(out);
      for (const [f0, f1, f2, q, k] of [[480, 1000, 540, 5, 0.9], [2300, 1550, 980, 7, 0.55]]) {
        const b = ac.createBiquadFilter(),
          e = ac.createGain();
        b.type = "bandpass";
        b.Q.value = q;
        b.frequency.setValueAtTime(f0, t);
        b.frequency.linearRampToValueAtTime(f1, t + 0.26);
        b.frequency.linearRampToValueAtTime(f2, t + 0.6);
        e.gain.value = k;
        o.connect(b);
        b.connect(e);
        e.connect(a);
      }
      o.start(t);
      o.stop(t + 0.7);
    },
    whistle(f, t, v) {
      tone("triangle", f, t, 0.55, v * 0.6);
      tone("triangle", f * 1.26, t, 0.55, v * 0.5);
    },
  };

  // ---------- 開關 ----------
  const KEY = "learning-studio-lite-v2:sfx";
  let on = true;
  try {
    on = g.localStorage.getItem(KEY) !== "0";
  } catch (_) {
    // 讀不到就照預設
  }
  function set(v) {
    on = Boolean(v);
    try {
      g.localStorage.setItem(KEY, on ? "1" : "0");
    } catch (_) {
      // 存不了：這次開著的時候有效
    }
    if (on) play("right", 1);
  }
  let ready = false; // 點過畫面了，可以出聲
  const wake = () => {
    ready = true;
    if (on) ensure();
  };
  for (const e of ["pointerdown", "keydown", "touchend"]) document.addEventListener(e, wake, { capture: true, passive: true });

  function play(name, k) {
    if (!on || !ready || !SCORE[name] || document.hidden || !ensure()) return;
    const t0 = ac.currentTime + 0.012;
    out.gain.setValueAtTime(0.62 * loud(new Date().getHours()), ac.currentTime);
    for (const [at, who, f, v] of SCORE[name](k)) PLAYERS[who](f, t0 + at, Math.max(0.0005, v));
  }

  // 放一段錄好的聲音（js/voices.js 家人的聲音）：開關、晚上小聲都和音效一樣。
  // 回傳 { done：播完給 true、沒有放或中途停掉給 false, stop() }
  function clip(pcm, rate) {
    let end = () => {};
    const done = new Promise((r) => (end = r));
    if (!on || !ready || document.hidden || !ensure()) return end(false), { done, stop() {} };
    const b = ac.createBuffer(1, pcm.length, rate),
      s = ac.createBufferSource(),
      a = ac.createGain();
    b.getChannelData(0).set(pcm);
    s.buffer = b;
    out.gain.setValueAtTime(0.62 * loud(new Date().getHours()), ac.currentTime);
    a.gain.value = 1.6; // 比音效大聲一點，聽得清楚
    s.connect(a);
    a.connect(out);
    s.onended = () => end(true);
    s.start(ac.currentTime + 0.02);
    setTimeout(() => end(true), (pcm.length / rate) * 1000 + 1500); // 播完的通知沒來：時間到也算播完
    return {
      done,
      stop() {
        end(false);
        try {
          a.gain.setTargetAtTime(0, ac.currentTime, 0.06);
          s.stop(ac.currentTime + 0.3);
        } catch (_) {
          // 已經停了
        }
      },
    };
  }

  // ---------- 背景的聲音：下雨、颱風、海浪、風、晚上的蟲（立體故事書） ----------
  // 都很小聲，念故事的時候聽得清楚；換場景時慢慢淡出、淡入
  let air = null; // { name, gain, stop() }
  const AIR = {
    rain: (o) => (wash(o, "bandpass", 2300, 0.5, 0.05), wash(o, "highpass", 5200, 0.4, 0.012)),
    storm: (o) => (wash(o, "bandpass", 1500, 0.4, 0.075), wash(o, "lowpass", 340, 0.7, 0.16, 0.13, 0.6)),
    sea: (o) => (wash(o, "lowpass", 620, 0.5, 0.1, 0.11, 0.75), wash(o, "bandpass", 1900, 0.6, 0.016, 0.11, 0.9)),
    wind: (o) => wash(o, "bandpass", 460, 1.3, 0.12, 0.17, 0.7),
    night: (o) => (cricket(o, 4300, 0.0075, 15, 0.62), cricket(o, 3700, 0.005, 13, 0.41), wash(o, "lowpass", 260, 0.6, 0.03)),
  };
  function wash(o, type, f, q, vol, beat = 0, deep = 0) {
    const s = ac.createBufferSource(),
      b = ac.createBiquadFilter(),
      a = ac.createGain();
    s.buffer = noise;
    s.loop = true;
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    a.gain.value = vol * (1 - deep / 2);
    s.connect(b);
    b.connect(a);
    a.connect(o.gain);
    s.start(0, Math.random() * 0.9);
    o.all.push(s);
    if (beat) {
      // 一陣一陣：海浪、風
      const l = ac.createOscillator(),
        k = ac.createGain();
      l.frequency.value = beat;
      k.gain.value = (vol * deep) / 2;
      l.connect(k);
      k.connect(a.gain);
      l.start();
      o.all.push(l);
    }
  }
  function cricket(o, f, vol, buzz, beat) {
    const s = ac.createOscillator(),
      a = ac.createGain(),
      l = ac.createOscillator(),
      k = ac.createGain(),
      b = ac.createOscillator(),
      c = ac.createGain(),
      out2 = ac.createGain();
    s.frequency.value = f;
    a.gain.value = 0.5;
    l.type = "square";
    l.frequency.value = buzz;
    k.gain.value = 0.5;
    l.connect(k);
    k.connect(a.gain);
    b.type = "square";
    b.frequency.value = beat;
    c.gain.value = vol / 2;
    out2.gain.value = vol / 2;
    b.connect(c);
    c.connect(out2.gain);
    s.connect(a);
    a.connect(out2);
    out2.connect(o.gain);
    for (const x of [s, l, b]) (x.start(), o.all.push(x));
  }
  function loop(name) {
    if (air && air.name === name) return;
    if (air) {
      const old = air;
      air = null;
      old.gain.gain.setTargetAtTime(0, ac.currentTime, 0.35);
      setTimeout(() => {
        old.all.forEach((x) => {
          try {
            x.stop();
          } catch (_) {
            // 已經停了
          }
        });
        old.gain.disconnect();
      }, 1800);
    }
    if (!name || !AIR[name] || !on || !ready || document.hidden || !ensure()) return;
    air = { name, gain: ac.createGain(), all: [] };
    air.gain.gain.value = 0;
    air.gain.connect(ac.destination);
    AIR[name](air);
    air.gain.gain.setTargetAtTime(0.9 * loud(new Date().getHours()), ac.currentTime + 0.1, 0.9);
  }
  document.addEventListener("visibilitychange", () => document.hidden && loop(""));

  // ---------- 原本就有的畫面：看畫面出現什麼，就放什麼聲音 ----------
  // 每一次點畫面或按鍵，最多放一次「答對／再想想」：畫面重畫好幾次也只響一次。
  let turn = 0,
    said = -1,
    run = 0; // 連續答對幾題
  for (const e of ["pointerdown", "keydown"]) document.addEventListener(e, () => turn++, { capture: true, passive: true });
  function result(ok, n) {
    if (said === turn) return;
    said = turn;
    if (ok) run = n || run + 1;
    else run = 0;
    play(ok ? "right" : "wrong", run);
  }
  // 說說做什麼動作，就有什麼聲音：答對的那一聲先響，動作的聲音跟在後面
  const ACT = { clap: "claps", heart: "beat", hug: "giggle", horn: "toot", jump: "boing", dance: "giggle", wow: "ooh", hat: "drop", pom: "shake", flag: "shake", gift: "pop", seal: "stamp", thumb: "pop", five: "ooh" };
  const act = (mood) => ACT[mood] && setTimeout(() => play(ACT[mood]), mood === "seal" ? 330 : mood === "hat" ? 120 : 260);
  const GOOD = ".cheer.is-new";
  const MISS = ".rd-result.is-miss,.fm-why.is-miss,.sp-why.is-miss,.ls-result.is-miss,.lt-result.is-miss,.warn.vocab-feedback-card,.warn.bt-feedback";
  function look(node) {
    if (node.nodeType !== 1) return;
    const has = (s) => (node.matches(s) ? node : node.querySelector(s));
    if (node.classList.contains("stamp-moment")) return play("stamp");
    const good = has(GOOD);
    if (good) {
      const m = /連對 (\d+)/.exec(good.textContent);
      const before = said;
      result(true, m ? Number(m[1]) : 1);
      if (said !== before) {
        act((/\bmd-(\w+)/.exec(good.className) || [])[1]);
        // 家人錄的聲音（js/voices.js）：輪到了才放，接在答對的聲音後面
        if (L.Voices) L.Voices.cue(/\bkd-(?:fixed|again)\b/.test(good.className) ? "fixed" : /\blv-[23]\b/.test(good.className) ? "streak" : "right", good.querySelector(".ch-text"));
      }
      return;
    }
    const glad = has(".jy-glad.is-new");
    if (glad && L.Voices) L.Voices.cue("done", glad.querySelector(".jy-glad-in"), 1500);
    const w = has(".warn");
    if (has(MISS) || (w && /^\s*(?:差一點|沒關係|正確答案是)/.test(w.textContent))) result(false);
  }
  function watch(root) {
    new g.MutationObserver((list) => {
      for (const m of list) m.addedNodes.forEach(look);
    }).observe(root, { childList: true, subtree: true });
  }
  const begin = () => {
    if (!g.MutationObserver) return;
    const main = document.querySelector("main");
    if (main) watch(main);
    new g.MutationObserver((list) => {
      for (const m of list) m.addedNodes.forEach((x) => x.nodeType === 1 && x.classList.contains("stamp-moment") && look(x));
    }).observe(document.body, { childList: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", begin);
  else begin();

  Object.assign(L.Sfx, { loop, play, clip, set, on: () => on, result, act, streak: () => run });
})(typeof window !== "undefined" ? window : globalThis);
