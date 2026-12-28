(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 今天你當店長（2026-12-27）：標示、價錢牌、錢、秤面這些「印刷品」，都畫在 canvas 上，立體的店和平面的店用同一張。
  // 錢是店裡自己的練習用錢幣（只有數字和「練習用」），不是照真的鈔票畫的。
  if (typeof document === "undefined") return;
  const SANS = '"PingFang TC", "Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", "Heiti TC", sans-serif';
  const INK = "#1d2a2c",
    CREAM = "#fffaf0";
  const make = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return [c, c.getContext("2d")];
  };
  const font = (x, px, w = 700) => (x.font = `${w} ${px}px ${SANS}`);
  // 寫一行字，太長就縮小
  function text(x, t, px, py, size, o = {}) {
    let s = size;
    font(x, s, o.w || 800);
    while (o.max && s > 12 && x.measureText(t).width > o.max) font(x, --s, o.w || 800);
    x.fillStyle = o.c || INK;
    x.textAlign = o.a || "left";
    x.textBaseline = o.b || "alphabetic";
    if (o.line) {
      x.lineJoin = "round";
      x.strokeStyle = o.line;
      x.lineWidth = o.lw || s * 0.22;
      x.strokeText(t, px, py);
    }
    x.fillText(t, px, py);
    return { s, w: x.measureText(t).width };
  }
  // 一段字自己換行（中文一個字一個字、數字和英文不拆開），回傳用了幾行
  function para(x, t, px, py, size, max, lead = 1.42, o = {}) {
    font(x, size, o.w || 700);
    x.fillStyle = o.c || INK;
    x.textAlign = "left";
    x.textBaseline = "alphabetic";
    const parts = String(t).match(/[0-9A-Za-z.%:]+|\s+|./gu) || [];
    let line = "",
      n = 0;
    const out = [];
    for (const p of parts) {
      // 標點不放在一行的開頭
      if (line && x.measureText(line + p).width > max && !/^[，。、：；）」]$/.test(p)) (out.push(line), (line = p.trim() ? p : ""));
      else line += p;
    }
    if (line) out.push(line);
    for (const l of out) x.fillText(l, px, py + n++ * size * lead);
    return out.length;
  }
  const round = (x, a, b, w, h, r) => {
    x.beginPath();
    if (x.roundRect) x.roundRect(a, b, w, h, r);
    else x.rect(a, b, w, h);
  };
  const mix = (hex, to, k) => {
    const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)),
      a = p(hex),
      b = p(to);
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join()})`;
  };
  const dark = (hex) => {
    const [r, gg, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return r * 0.3 + gg * 0.59 + b * 0.11 < 150;
  };
  // 圖（js/kid-pics.js 的 SVG）變成可以畫在 canvas 上的圖片
  const pics = {};
  function pic(name) {
    if (pics[name]) return pics[name];
    return (pics[name] = new Promise((ok) => {
      const K = L.KidPics;
      if (!name || !K || !K.has(name)) return ok(null);
      const m = new Image();
      m.onload = () => ok(m);
      m.onerror = () => ok(null);
      m.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 32 32">${K.group(name, 0)}</svg>`);
    }));
  }
  const bars = (x, a, b, w, h, seed = 1) => {
    x.fillStyle = "#fff";
    x.fillRect(a - 8, b - 6, w + 16, h + 12);
    x.fillStyle = "#1a1f22";
    let p = a,
      s = seed * 7919 + 13;
    while (p < a + w - 3) {
      s = (s * 1103515245 + 12345) % 2147483648;
      const k = 1.5 + (s % 5) * 1.1;
      x.fillRect(p, b, k, h);
      p += k + 1.6 + ((s >> 5) % 4) * 1.2;
    }
  };
  // 自己的牌子：一個小小的對話框
  const brand = (x, a, b, s, c) => {
    x.fillStyle = c;
    round(x, a, b, s * 3.5, s * 1.36, s * 0.42);
    x.fill();
    x.beginPath();
    x.moveTo(a + s * 0.6, b + s * 1.3);
    x.lineTo(a + s * 0.45, b + s * 1.78);
    x.lineTo(a + s * 1.15, b + s * 1.3);
    x.fill();
    text(x, "說說選", a + s * 1.75, b + s * 1.03, s * 0.9, { a: "center", c: dark(c) ? "#fff" : INK, w: 900 });
  };

  // 印刷的小花樣：放射的光、圖底下的影子、色塊上面一點亮
  const rays = (x, cx, cy, R, c, a, y0, y1) => {
    x.save();
    x.beginPath();
    x.rect(0, y0, x.canvas.width, y1 - y0);
    x.clip();
    x.globalAlpha = a;
    x.fillStyle = c;
    for (let i = 0; i < 22; i++) {
      const p = (i / 22) * 2 * Math.PI,
        q = p + Math.PI / 22;
      x.beginPath();
      x.moveTo(cx, cy);
      x.lineTo(cx + Math.cos(p) * R, cy + Math.sin(p) * R);
      x.lineTo(cx + Math.cos(q) * R, cy + Math.sin(q) * R);
      x.fill();
    }
    x.restore();
  };
  const lift = (x, fn) => {
    x.save();
    x.shadowColor = "rgba(60,32,12,.38)";
    x.shadowBlur = 26;
    x.shadowOffsetY = 14;
    fn();
    x.restore();
  };
  const gloss = (x, a, b, w, h) => {
    const s = x.createLinearGradient(0, b, 0, b + h);
    s.addColorStop(0, "rgba(255,255,255,.22)");
    s.addColorStop(0.5, "rgba(255,255,255,.04)");
    s.addColorStop(1, "rgba(0,0,0,.16)");
    x.fillStyle = s;
    x.fillRect(a, b, w, h);
  };
  // ---------- 正面 ----------
  const SIZE = { carton: [496, 800], box: [560, 800], bag: [614, 800], rice: [720, 600], bottle: [1024, 640] };
  async function front(o) {
    const [w, h] = SIZE[o.form],
      [c, x] = make(w, h),
      im = await pic(o.pic),
      light = mix(o.tone, "#ffffff", 0.82);
    if (o.form === "bottle") {
      // 瓶子的標籤：半圈，看得清楚的是中間一半
      x.fillStyle = CREAM;
      x.fillRect(0, 0, w, h);
      x.fillStyle = o.tone;
      x.fillRect(0, 0, w, 74);
      x.fillRect(0, h - 74, w, 74);
      const m = w / 2;
      gloss(x, 0, 0, w, 74);
      gloss(x, 0, h - 74, w, 74);
      x.fillStyle = "#d9a94a";
      x.fillRect(0, 78, w, 6);
      x.fillRect(0, h - 84, w, 6);
      rays(x, m, 184, 420, mix(o.tone, "#ffffff", 0.7), 0.5, 84, h - 84);
      if (im) lift(x, () => x.drawImage(im, m - 92, 92, 184, 184));
      text(x, o.name, m, 372, 92, { a: "center", max: 470, w: 900 });
      if (o.front) {
        x.fillStyle = o.tone;
        round(x, m - 230, 406, 460, 92, 20);
        x.fill();
        text(x, o.front, m, 470, 54, { a: "center", max: 430, c: dark(o.tone) ? "#fff" : INK });
      } else brand(x, m - 84, 420, 48, "#16807a");
      return c;
    }
    if (o.form === "rice") {
      x.fillStyle = CREAM;
      x.fillRect(0, 0, w, h);
      x.fillStyle = o.tone;
      x.fillRect(0, 0, w, 168);
      gloss(x, 0, 0, w, 168);
      x.fillStyle = "#d9a94a";
      x.fillRect(0, 172, w, 7);
      text(x, o.name, w / 2, 120, 104, { a: "center", max: 640, c: "#fff", w: 900 });
      if (im) lift(x, () => x.drawImage(im, 60, 214, 320, 320));
      brand(x, 420, 300, 66, "#16807a");
      return c;
    }
    const s = x.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, light);
    s.addColorStop(1, mix(o.tone, "#ffffff", 0.62));
    x.fillStyle = s;
    x.fillRect(0, 0, w, h);
    rays(x, w / 2, h * 0.27 + w * 0.31, h * 0.9, "#ffffff", 0.34, 0, h);
    // 斜斜的一大塊顏色，上面一條金線
    x.beginPath();
    x.moveTo(0, h * 0.62 - 12);
    x.quadraticCurveTo(w * 0.5, h * 0.5 - 12, w, h * 0.66 - 12);
    x.lineTo(w, h * 0.7);
    x.lineTo(0, h * 0.7);
    x.fillStyle = "#e0b050";
    x.fill();
    const s2 = x.createLinearGradient(0, h * 0.55, 0, h);
    s2.addColorStop(0, mix(o.tone, "#ffffff", 0.1));
    s2.addColorStop(1, mix(o.tone, "#101418", 0.22));
    x.fillStyle = s2;
    x.beginPath();
    x.moveTo(0, h * 0.62);
    x.quadraticCurveTo(w * 0.5, h * 0.5, w, h * 0.66);
    x.lineTo(w, h);
    x.lineTo(0, h);
    x.fill();
    text(x, o.name, w / 2, h * 0.2, o.form === "carton" ? 96 : 104, { a: "center", max: w * 0.88, w: 900 });
    if (im) lift(x, () => x.drawImage(im, w / 2 - w * 0.31, h * 0.27, w * 0.62, w * 0.62));
    brand(x, w / 2 - 105, h * 0.83, 60, CREAM);
    return c;
  }
  // ---------- 背面：標示 ----------
  function back(o) {
    const [w, h] = SIZE[o.form],
      [c, x] = make(w, h),
      bottle = o.form === "bottle",
      rice = o.form === "rice",
      a = bottle ? 270 : 40,
      W = bottle ? 484 : w - 80;
    x.fillStyle = bottle || rice ? CREAM : "#fbf9f2";
    x.fillRect(0, 0, w, h);
    x.fillStyle = o.tone;
    if (bottle) (x.fillRect(0, 0, w, 74), x.fillRect(0, h - 74, w, 74));
    else x.fillRect(0, 0, w, rice ? 74 : 92);
    if (!bottle) text(x, o.name, w / 2, rice ? 54 : 66, rice ? 46 : 54, { a: "center", c: dark(o.tone) ? "#fff" : INK, max: w - 60 });
    const clock = o.back.find((r) => Array.isArray(r[1]));
    if (clock) {
      // 做好的時間：時鐘貼紙
      const cx = w / 2,
        cy = h * 0.56,
        R = Math.min(w * 0.4, h * 0.33);
      text(x, clock[0], cx, h * 0.2, 52, { a: "center" });
      dialClock(x, cx, cy, R, clock[1]);
      return c;
    }
    let y = bottle ? 138 : rice ? 146 : 176;
    const n = o.back.length,
      long = o.back.some((r) => String(r[1]).length > 12),
      big = bottle ? (n > 2 ? 60 : 72) : rice ? 62 : long ? 46 : n > 2 ? 62 : 74,
      small = bottle ? 38 : 40;
    for (const [k, v] of o.back) {
      if (bottle && v !== "" && n < 3) {
        // 瓶子的標籤：寫在正中間
        text(x, k, w / 2, y, small, { a: "center", c: "#4a5a58", w: 700 });
        text(x, v, w / 2, y + big * 1.16, big * 1.12, { a: "center", w: 900, max: W });
        y += big * 1.16 + small * 1.95;
        continue;
      }
      if (v === "") {
        // 小標題（例如：每 100 毫升）
        x.fillStyle = INK;
        x.fillRect(a, y - small * 1.02, W, small * 1.42);
        text(x, k, a + 12, y + 2, small * 0.96, { c: "#fff", max: W - 20 });
        y += small * 1.75;
        continue;
      }
      if (String(v).length <= 7 && n > 2) {
        // 短的：項目和內容放同一行
        text(x, k, a, y + 8, small, { c: "#4a5a58", w: 700 });
        text(x, v, a + W, y + 14, big * 0.92, { a: "right", w: 900, max: W * 0.62 });
        y += big * 1.12;
        x.fillStyle = "rgba(29,42,44,.25)";
        x.fillRect(a, y - big * 0.68, W, 3);
        y += big * 0.32;
        continue;
      }
      text(x, k, a, y, small, { c: "#4a5a58", w: 700 });
      const day = /^(\d{4} 年) (.+日)$/.exec(v) || /^(.+日) (\d\d:\d\d)$/.exec(v);
      if (day) {
        // 日期分兩行寫，後面那一行大一點，站遠也看得到
        const b = bottle ? 84 : rice ? 86 : 96;
        text(x, day[1], a, y + b * 0.86, b * 0.72, { w: 900, max: W });
        text(x, day[2], a, y + b * 1.94, b, { w: 900, max: W });
        y += b * 1.94 + small * 1.75;
        continue;
      }
      y += big * 1.16;
      const l = String(v).length <= 14 && big > 50 ? (text(x, v, a, y, big, { max: W, w: 900 }), 1) : para(x, v, a, y, big, W, 1.36, { w: 800 });
      y += big * 1.36 * (l - 1) + small * 1.75;
    }
    if (!bottle && !rice && y < h - 130) bars(x, a + 6, h - 104, 200, 66, o.name.length + n), brand(x, w - 210, h - 104, 46, "#16807a");
    return c;
  }
  // 時鐘：短針、長針
  function dialClock(x, cx, cy, R, [hh, mm]) {
    x.save();
    x.translate(cx, cy);
    x.fillStyle = "#fff";
    x.strokeStyle = INK;
    x.lineWidth = R * 0.07;
    x.beginPath();
    x.arc(0, 0, R, 0, 7);
    x.fill();
    x.stroke();
    x.textAlign = "center";
    x.textBaseline = "middle";
    font(x, R * 0.24, 800);
    x.fillStyle = INK;
    for (let i = 1; i <= 12; i++) x.fillText(String(i), Math.sin((i * Math.PI) / 6) * R * 0.77, -Math.cos((i * Math.PI) / 6) * R * 0.77 + R * 0.015);
    const hand = (a, l, w, c) => {
      x.strokeStyle = c;
      x.lineWidth = w;
      x.lineCap = "round";
      x.beginPath();
      x.moveTo(-Math.sin(a) * R * 0.1, Math.cos(a) * R * 0.1);
      x.lineTo(Math.sin(a) * l, -Math.cos(a) * l);
      x.stroke();
    };
    hand(((hh % 12) + mm / 60) * (Math.PI / 6), R * 0.44, R * 0.095, "#c9402f");
    hand((mm / 60) * 2 * Math.PI, R * 0.64, R * 0.06, INK);
    x.fillStyle = INK;
    x.beginPath();
    x.arc(0, 0, R * 0.075, 0, 7);
    x.fill();
    x.restore();
  }
  // 掛在推車上的 A、B、C、D；on 選了、n 排第幾
  function letter(ch, o = {}) {
    const [c, x] = make(196, 148);
    x.fillStyle = o.on ? "#16807a" : "#f7c93c";
    x.fillRect(0, 0, 196, 148);
    x.strokeStyle = o.on ? "#0c4a46" : "#c79a12";
    x.lineWidth = 8;
    x.strokeRect(4, 4, 188, 140);
    text(x, ch, o.n ? 66 : 98, 112, 104, { a: "center", w: 900, c: o.on ? "#fff" : INK });
    if (o.n) {
      x.fillStyle = "#f7c93c";
      x.beginPath();
      x.arc(142, 74, 42, 0, 7);
      x.fill();
      text(x, String(o.n), 142, 98, 66, { a: "center", w: 900 });
    }
    return c;
  }
  // ---------- 價錢牌 ----------
  // o：{ name, price, sub, deal, fresh（剛寫上去的）, on（選了）, n（排第幾）, letter }
  function card(o) {
    const [c, x] = make(560, 292),
      red = "#c9302a";
    x.fillStyle = o.on ? "#dff0e6" : o.deal ? "#ffe88a" : "#fffaf0";
    x.fillRect(0, 0, 560, 292);
    x.fillStyle = o.on ? "#16807a" : o.deal ? red : "#16807a";
    x.fillRect(0, 0, 560, 66);
    text(x, o.name, o.letter ? 74 : 18, 48, 42, { c: "#fff", w: 800, max: o.n ? 390 : 520 - (o.letter ? 56 : 0) });
    if (o.letter) {
      x.fillStyle = "#f7c93c";
      round(x, 12, 10, 48, 46, 10);
      x.fill();
      text(x, o.letter, 36, 47, 38, { a: "center", w: 900 });
    }
    const y = 206,
      empty = o.price === "" || o.price === undefined;
    if (empty) text(x, "？", 404, y + 12, 140, { a: "right", w: 900, c: "#8a918c" });
    else text(x, String(o.price), 452, y + (o.sub || o.deal ? 4 : 26), o.sub || o.deal ? 142 : 168, { a: "right", w: 900, c: o.fresh ? red : INK, max: 330 });
    text(x, "元", 466, y + (o.sub || o.deal ? 2 : 24), 62, { w: 800, c: o.fresh ? red : INK });
    if (o.deal) {
      x.fillStyle = red;
      round(x, 14, 222, 532, 60, 12);
      x.fill();
      text(x, o.deal, 280, 268, 46, { a: "center", c: "#fff", w: 900, max: 500 });
    } else if (o.sub) {
      x.fillStyle = "rgba(29,42,44,.1)";
      x.fillRect(14, 226, 532, 54);
      text(x, o.sub, 280, 268, 42, { a: "center", w: 800, max: 500 });
    }
    if (o.n) {
      x.fillStyle = "#f7c93c";
      x.beginPath();
      x.arc(506, 34, 30, 0, 7);
      x.fill();
      text(x, String(o.n), 506, 52, 48, { a: "center", w: 900 });
    }
    x.strokeStyle = o.on ? "#16807a" : "rgba(29,42,44,.35)";
    x.lineWidth = o.on ? 14 : 6;
    x.strokeRect(3, 3, 554, 286);
    return c;
  }
  // ---------- 錢 ----------
  const METAL = { 1: ["#c98352", "#8e5028", "#e7b48d"], 5: ["#d4d7d8", "#8f9597", "#f6f7f7"], 10: ["#d4d7d8", "#8f9597", "#f6f7f7"], 50: ["#e2bd5b", "#a37a1f", "#f7e3a4"] },
    BILL = { 100: ["#c8505c", "#f6d5d3"], 500: ["#93623a", "#f0ddc6"], 1000: ["#3f6fae", "#d5e2f2"] };
  const kept = {};
  function money(v) {
    if (kept[v]) return kept[v];
    if (v >= 100) {
      const [c, x] = make(680, 320),
        [k, soft] = BILL[v];
      x.fillStyle = soft;
      x.fillRect(0, 0, 680, 320);
      // 一圈一圈的花紋
      x.strokeStyle = k;
      x.globalAlpha = 0.32;
      x.lineWidth = 2.4;
      for (let i = 0; i < 22; i++) {
        x.beginPath();
        for (let a = 0; a <= 6.4; a += 0.08) {
          const r = 34 + i * 7 + Math.sin(a * 9 + i * 0.5) * 9;
          x[a ? "lineTo" : "moveTo"](500 + Math.cos(a) * r * 1.15, 160 + Math.sin(a) * r);
        }
        x.stroke();
      }
      x.globalAlpha = 1;
      x.strokeStyle = k;
      x.lineWidth = 16;
      x.strokeRect(8, 8, 664, 304);
      text(x, String(v), 40, 212, 176, { w: 900, c: k, max: 400 });
      text(x, "元", 40 + (v >= 1000 ? 384 : 306), 206, 74, { w: 800, c: k });
      text(x, "說說銀行　練習用", 44, 278, 40, { w: 700, c: k });
      return (kept[v] = c);
    }
    const [c, x] = make(256, 256),
      [m, d, l] = METAL[v],
      s = x.createLinearGradient(40, 20, 216, 236);
    s.addColorStop(0, l);
    s.addColorStop(0.45, m);
    s.addColorStop(1, mix(m, d, 0.4));
    x.fillStyle = d;
    x.fillRect(0, 0, 256, 256);
    x.fillStyle = s;
    x.beginPath();
    x.arc(128, 128, 126, 0, 7);
    x.fill();
    x.strokeStyle = d;
    x.lineWidth = 5;
    x.beginPath();
    x.arc(128, 128, 108, 0, 7);
    x.stroke();
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * 2 * Math.PI;
      x.fillStyle = d;
      x.beginPath();
      x.arc(128 + Math.cos(a) * 116, 128 + Math.sin(a) * 116, 2.6, 0, 7);
      x.fill();
    }
    text(x, String(v), 128, v >= 10 ? 164 : 168, v >= 10 ? 124 : 142, { a: "center", w: 900, c: "#33261a" });
    text(x, "元", 128, 214, 40, { a: "center", w: 800, c: "#33261a" });
    return (kept[v] = c);
  }
  // 給按鈕用的圖（圓的去掉四個角）
  const urls = {};
  function moneyURL(v) {
    if (urls[v]) return urls[v];
    const m = money(v);
    if (v >= 100) return (urls[v] = m.toDataURL("image/png"));
    const [c, x] = make(256, 256);
    x.beginPath();
    x.arc(128, 128, 126, 0, 7);
    x.clip();
    x.drawImage(m, 0, 0);
    return (urls[v] = c.toDataURL("image/png"));
  }
  // ---------- 秤 ----------
  // 秤面：max 最多幾公克、big 大格、small 小格
  function dial({ max, big, small }) {
    const S = 760,
      [c, x] = make(S, S);
    x.fillStyle = "#fffdf6";
    x.fillRect(0, 0, S, S);
    x.translate(S / 2, S / 2);
    const n = Math.round(max / small),
      R = S * 0.485,
      per = Math.round(big / small);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI,
        b = i % per === 0,
        m = per === 10 && i % 5 === 0;
      x.strokeStyle = b ? INK : "#51605e";
      x.lineWidth = b ? 9 : m ? 6 : 4;
      x.beginPath();
      x.moveTo(Math.sin(a) * R, -Math.cos(a) * R);
      const r = R - (b ? 58 : m ? 44 : 32);
      x.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
      x.stroke();
      if (!b) continue;
      const t = max > 1000 ? (i ? `${(i * small) / 1000}` : "0") : String(i * small),
        q = R - (max > 1000 ? 104 : 96);
      text(x, t, Math.sin(a) * q, -Math.cos(a) * q + 2, max > 1000 ? 78 : 50, { a: "center", b: "middle", w: 800 });
    }
    text(x, max > 1000 ? "公斤" : "公克", 0, 128, 50, { a: "center", b: "middle", w: 700, c: "#51605e" });
    text(x, `最多 ${max / 1000} 公斤`, 0, 186, 32, { a: "center", b: "middle", w: 700, c: "#51605e" });
    return c;
  }
  // 電子秤的螢幕：l [[小字, 數字, 單位]…]
  function screen(l) {
    const [c, x] = make(936, 240),
      w = 936 / l.length;
    x.fillStyle = "#10281f";
    x.fillRect(0, 0, 936, 240);
    l.forEach(([k, v, u], i) => {
      const a = i * w;
      if (i) {
        x.fillStyle = "rgba(141,255,190,.25)";
        x.fillRect(a - 2, 26, 4, 188);
      }
      text(x, k, a + 30, 58, 40, { c: "#7fcfa4", w: 700 });
      const un = text(x, u, a + w - 24, 196, 48, { a: "right", c: "#9dffc6", w: 700 });
      text(x, v, a + w - 40 - un.w, 200, 138, { a: "right", c: "#b6ffd6", w: 800, max: w - un.w - 74 });
    });
    return c;
  }
  // 紙箱上印的字
  function carton(name, n) {
    const [c, x] = make(480, 320);
    x.fillStyle = "#b98a55";
    x.fillRect(0, 0, 480, 320);
    x.fillStyle = "rgba(255,244,214,.34)";
    x.fillRect(0, 128, 480, 26);
    text(x, name, 240, 92, 62, { a: "center", w: 900, c: "#4a2f15", max: 420 });
    text(x, `${n} 瓶`, 240, 262, 96, { a: "center", w: 900, c: "#4a2f15" });
    return c;
  }
  // 夾在板子上的報表：圓形圖（名字和百分率直接寫在旁邊）、長條圖（要自己看刻度讀出來）。
  // n：答對以後，把問到的那幾塊留著、其他的變淡，寫上答案
  const PIE = ["#1f6fb0", "#e0761a", "#1c9a83", "#c23b52"];
  function report(c, { date = "", n = null } = {}) {
    const [k, x] = make(1200, 940);
    x.fillStyle = "#fffdf6";
    x.fillRect(0, 0, 1200, 940);
    text(x, c.title, 60, 108, 62, { w: 900 });
    text(x, date, 1140, 104, 44, { a: "right", w: 600, c: "#4b5a5c" });
    x.fillStyle = INK;
    x.fillRect(60, 142, 1080, 7);
    (c.kind === "bar" ? bar : pie)(x, c, n);
    return k;
  }
  function pie(x, c, n) {
    const cx = 600,
      cy = 552,
      R = 262;
    text(x, "全部", 60, 224, 46, { w: 700 });
    text(x, `${c.total} 元`, 172, 226, 66, { w: 900 });
    let a = -Math.PI / 2;
    c.rows.forEach(([name, v], i) => {
      const b = a + (v / 100) * 2 * Math.PI,
        m = (a + b) / 2,
        on = n !== null && c.at.includes(i),
        ox = cx + (on ? Math.cos(m) * 26 : 0),
        oy = cy + (on ? Math.sin(m) * 26 : 0);
      x.beginPath();
      x.moveTo(ox, oy);
      x.arc(ox, oy, R, a, b);
      x.closePath();
      x.fillStyle = PIE[i % 4];
      x.globalAlpha = n === null || on ? 1 : 0.42;
      x.fill();
      x.globalAlpha = 1;
      x.lineWidth = 7;
      x.strokeStyle = "#fffdf6";
      x.stroke();
      // 從那一塊拉一條線出來，寫名字和百分率
      const right = Math.cos(m) >= 0,
        px = ox + Math.cos(m) * (R - 34),
        py = oy + Math.sin(m) * (R - 34),
        qx = cx + (right ? 1 : -1) * (R + 58),
        qy = Math.max(300, Math.min(800, cy + Math.sin(m) * (R + 30))); // 最下面要留一行寫答案
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(cx + Math.cos(m) * (R + 30), cy + Math.sin(m) * (R + 30));
      x.lineTo(qx, qy);
      x.lineWidth = 5;
      x.strokeStyle = INK;
      x.stroke();
      x.beginPath();
      x.arc(px, py, 9, 0, 7);
      x.fillStyle = INK;
      x.fill();
      const tx = qx + (right ? 14 : -14),
        al = right ? "left" : "right";
      text(x, name, tx, qy - 12, 44, { a: al, w: 700, max: 210 });
      text(x, `${v}%`, tx, qy + 56, 68, { a: al, w: 900, max: 210 });
      if (on) text(x, `${n} 元`, tx, qy + 122, 58, { a: al, w: 900, c: "#b3321f", max: 230 });
      a = b;
    });
  }
  function bar(x, c, n) {
    const top = Math.max(...c.rows.map((r) => r[1])) + c.step,
      m = top / c.step,
      x0 = 176,
      x1 = 1130,
      y0 = 822,
      y1 = 236,
      y = (v) => y0 - ((y0 - y1) * v) / top,
      w = (x1 - x0) / c.rows.length;
    text(x, c.unit, x0 - 22, 206, 42, { a: "right", w: 700, c: "#4b5a5c" });
    for (let i = 0; i <= m; i++) {
      x.fillStyle = i ? "rgba(29,42,44,.22)" : INK;
      x.fillRect(x0, y(i * c.step) - (i ? 1.5 : 3), x1 - x0, i ? 3 : 6);
      if (!(i % (m > 6 ? 2 : 1))) text(x, String(i * c.step), x0 - 22, y(i * c.step) + 16, 46, { a: "right", w: 700 });
    }
    c.rows.forEach(([name, v], i) => {
      const on = n === null || c.at.includes(i),
        a = x0 + w * (i + 0.21);
      x.globalAlpha = on ? 1 : 0.32;
      x.fillStyle = PIE[0];
      round(x, a, y(v), w * 0.58, y0 - y(v), [10, 10, 0, 0]);
      x.fill();
      x.globalAlpha = 1;
      text(x, name, x0 + w * (i + 0.5), 886, 48, { a: "center", w: 800, max: w - 14 });
      if (n !== null && on) text(x, String(v), x0 + w * (i + 0.5), y(v) - 18, 62, { a: "center", w: 900, c: "#b3321f", line: "#fffdf6" });
    });
  }
  L.ShopWorkArt = { front, back, letter, card, money, moneyURL, dial, screen, carton, report, pic, SIZE };
})(typeof window !== "undefined" ? window : globalThis);
