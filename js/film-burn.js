// 電影課〈燃燒與生鏽〉（2026-12-10）：一張長長的實驗桌、八個實驗，一鏡到底。
// 鏡頭沿著實驗桌移動：空氣的成分 → 罩住的蠟燭（公平的實驗、搧風）→ 氧氣助燃 → 燃燒三要素和燃點 → 滅火（含油鍋安全）
// → 鋼絲絨生鏽（水、醋、消耗氧氣）→ 防鏽 → 天平上的鋼絲絨和燃燒、生鏽的比較。
// 數字照課本（空氣：氮氣約 78%、氧氣約 21%、其他約 1%；燃點：紙約 230°C、木炭約 350°C），和 A–H 卷一樣。
(function BurnFilm(g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  if (!L.Film) return;
  const { D2R, clamp, lerp, smooth, rng } = L.Film.kit;

  // 實驗桌上每一站的位置（x，單位大約是公寸）
  const AT = { air: -40, candleA: -27.6, candleB: -25.4, grill: -19, incense: -12, triangle: 0, paper: 4.2, forest: 12, pan: 17.5, campfire: 22, tubes: 30, dish: 34.5, fence: 41, shield: 45.2, balance: 55 };
  const TABLE = [-50, 64];
  const IGNITE_PAPER = 230,
    IGNITE_COAL = 350;
  const AIR_PARTS = { nitrogen: 78, oxygen: 21, other: 1 };
  const SHIELDS = [
    ["保持乾燥", "用完擦乾"],
    ["塗油", "做一層保護膜"],
    ["上油漆", "做一層保護膜"],
    ["電鍍", "鍍上一層金屬"],
    ["合金", "例如不鏽鋼"],
  ];

  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rgb = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
  const N2 = [120, 146, 196],
    O2 = [226, 92, 64],
    OTHER = [150, 160, 150],
    RUST = [168, 84, 40],
    STEEL = [138, 144, 152];

  function create({ opts }) {
    let UI = 1;
    let fontFam = '"Studio Serif","Songti TC","Noto Serif TC","Noto Serif CJK TC","PMingLiU",serif';
    // 空氣的 100 格：78 個氮氣、21 個氧氣、1 個其他；先在瓶子裡亂跑，再排成 10 × 10 的格子
    const AIR = [];
    {
      const r = rng("air100");
      const types = [];
      for (let i = 0; i < 100; i++) types.push(i < 78 ? 0 : i < 99 ? 1 : 2);
      for (let i = 0; i < 100; i++) AIR.push({ t: types[i], u: r(), w: r(), ph: r() * 6.283, sp: 0.6 + r() * 0.8, cell: i, delay: r() * 0.35 });
    }
    // 罩住的瓶子裡的氣體（氧氣會被用掉）
    const JAR_GAS = [];
    {
      const r = rng("jargas");
      for (let i = 0; i < 18; i++) JAR_GAS.push({ o2: i % 4 === 0, u: r(), w: r(), ph: r() * 6.283, gone: r() });
    }
    // 森林的樹（防火線在中間）
    const TREES = [];
    {
      const r = rng("forest");
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 4; j++) {
          const x = -1.55 + i * 0.36 + (r() - 0.5) * 0.12;
          if (Math.abs(x - 0.18) < 0.3) continue; // 防火線
          TREES.push({ x, y: -0.55 + j * 0.36 + (r() - 0.5) * 0.12, h: 0.32 + r() * 0.16, ph: r() * 6.283 });
        }
    }
    // 雨滴、火花
    const DROPS = [];
    {
      const r = rng("rain");
      for (let i = 0; i < 60; i++) DROPS.push({ x: (r() - 0.5) * 3.2, y: (r() - 0.5) * 0.8, ph: r(), sp: 0.7 + r() * 0.5 });
    }
    const SPARKS = [];
    {
      const r = rng("sparks");
      for (let i = 0; i < 40; i++) SPARKS.push({ a: r() * 6.283, s: 0.4 + r() * 0.8, ph: r(), up: r() });
    }

    // ---------- 小工具 ----------
    function label(ctx, x, y, text, size, color, o = {}) {
      ctx.font = `${o.bold ? 700 : 500} ${Math.round(size)}px ${fontFam}`;
      ctx.textAlign = o.align || "center";
      ctx.textBaseline = o.base || "middle";
      ctx.lineJoin = "round";
      if (o.halo !== false) {
        ctx.lineWidth = Math.max(2, size * 0.24);
        ctx.strokeStyle = o.halo || "rgba(255,252,244,.92)";
        ctx.strokeText(text, x, y);
      }
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }
    // 紙卡（白底、圓角）
    function tag(ctx, x, y, text, size, o = {}) {
      ctx.font = `${o.bold === false ? 500 : 700} ${Math.round(size)}px ${fontFam}`;
      const tw = ctx.measureText(text).width;
      const pw = tw + size * 1.1,
        ph = size * 1.7;
      ctx.save();
      ctx.globalAlpha *= o.a === undefined ? 1 : o.a;
      ctx.fillStyle = o.bg || "#fffdf8";
      ctx.strokeStyle = o.line || "rgba(16,48,44,.25)";
      ctx.lineWidth = 1.2 * UI;
      rrect(ctx, x - pw / 2, y - ph / 2, pw, ph, size * 0.35);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = o.color || "#10302c";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x, y + size * 0.04);
      ctx.restore();
      return [pw, ph];
    }
    function rrect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
    }
    function poly(ctx, pts) {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    }
    // 凸包：圓柱的輪廓
    function hull(ps) {
      const p = ps.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      if (p.length < 3) return p;
      const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lo = [],
        up = [];
      for (const q of p) {
        while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
        lo.push(q);
      }
      for (let i = p.length - 1; i >= 0; i--) {
        const q = p[i];
        while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
        up.push(q);
      }
      up.pop();
      lo.pop();
      return lo.concat(up);
    }
    function ring(v, x, y, z, r, n = 28) {
      const pts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283;
        const p = v.project([x + Math.cos(a) * r, y + Math.sin(a) * r, z]);
        if (!p) return null;
        pts.push(p);
      }
      return pts;
    }
    const K = (v, p) => v.focal / p[2]; // 這個深度一個單位是幾個像素
    // 地上的影子（柔和的橢圓）
    function shadowAt(ctx, v, x, y, r, a = 0.22) {
      const pts = ring(v, x, y, 0.005, r, 20);
      if (!pts) return;
      ctx.fillStyle = `rgba(60,40,20,${a})`;
      poly(ctx, pts);
      ctx.closePath();
      ctx.fill();
    }
    // 不透明的圓柱（蠟燭、木頭）
    function solidCyl(ctx, v, x, y, z0, r, h, col, o = {}) {
      const top = ring(v, x, y, z0 + h, r),
        bot = ring(v, x, y, z0, r);
      if (!top || !bot) return null;
      const sil = hull(top.concat(bot));
      const xs = sil.map((p) => p[0]);
      const x0 = Math.min(...xs),
        x1 = Math.max(...xs);
      const gr = ctx.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, rgb(mix(col, [40, 30, 20], 0.35)));
      gr.addColorStop(0.35, rgb(mix(col, [255, 255, 255], 0.25)));
      gr.addColorStop(1, rgb(mix(col, [30, 20, 10], 0.5)));
      ctx.fillStyle = gr;
      poly(ctx, sil);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgb(mix(col, [255, 255, 255], o.topLight === undefined ? 0.35 : o.topLight));
      poly(ctx, top);
      ctx.closePath();
      ctx.fill();
      return { top, bot, x0, x1 };
    }
    // 玻璃瓶：mouthDown 是倒過來罩住東西的瓶子
    function glass(ctx, v, x, y, z0, r, h, o = {}) {
      const top = ring(v, x, y, z0 + h, r, 32),
        bot = ring(v, x, y, z0, r, 32);
      if (!top || !bot) return null;
      const sil = hull(top.concat(bot));
      const xs = sil.map((p) => p[0]);
      const x0 = Math.min(...xs),
        x1 = Math.max(...xs);
      const a = o.a === undefined ? 1 : o.a;
      ctx.save();
      ctx.globalAlpha *= a;
      const gr = ctx.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, "rgba(170,205,225,.30)");
      gr.addColorStop(0.25, "rgba(255,255,255,.18)");
      gr.addColorStop(0.6, "rgba(190,220,236,.10)");
      gr.addColorStop(1, "rgba(150,190,215,.32)");
      ctx.fillStyle = gr;
      poly(ctx, sil);
      ctx.closePath();
      ctx.fill();
      // 水
      if (o.water) {
        const wt = ring(v, x, y, z0 + o.water, r * 0.97, 32);
        if (wt) {
          ctx.fillStyle = "rgba(90,160,220,.28)";
          poly(ctx, hull(wt.concat(ring(v, x, y, z0 + 0.02, r * 0.97, 32))));
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(70,140,210,.6)";
          ctx.lineWidth = 1.2 * UI;
          poly(ctx, wt);
          ctx.closePath();
          ctx.stroke();
        }
      }
      // 封住的那一頭
      const closed = o.mouthDown ? top : bot;
      ctx.fillStyle = "rgba(200,226,240,.22)";
      poly(ctx, closed);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(90,120,140,.55)";
      ctx.lineWidth = 1.4 * UI;
      poly(ctx, sil);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.75)";
      ctx.lineWidth = 1.6 * UI;
      poly(ctx, top);
      ctx.closePath();
      ctx.stroke();
      // 亮光
      const hl = v.project([x - r * 0.55, y - r * 0.8, z0 + h * 0.85]),
        hl2 = v.project([x - r * 0.55, y - r * 0.8, z0 + h * 0.18]);
      if (hl && hl2) {
        ctx.strokeStyle = "rgba(255,255,255,.55)";
        ctx.lineWidth = Math.max(1.5, r * K(v, hl) * 0.12);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(hl[0], hl[1]);
        ctx.lineTo(hl2[0], hl2[1]);
        ctx.stroke();
      }
      ctx.restore();
      return { top, bot, x0, x1, sil };
    }
    // 火焰：(x, y) 是火焰底部，s 是大小（像素），k 是旺的程度
    function flame(ctx, x, y, s, t, k, seed = 0) {
      if (k <= 0.02) return;
      const fl = 1 + 0.07 * Math.sin(t * 13 + seed) + 0.05 * Math.sin(t * 23.7 + seed * 2.3);
      const H = s * k * fl,
        W = s * 0.36 * Math.sqrt(k);
      const sway = Math.sin(t * 3.1 + seed) * W * 0.3;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const gl = ctx.createRadialGradient(x, y - H * 0.45, 0, x, y - H * 0.45, H * 1.5);
      gl.addColorStop(0, `rgba(255,190,90,${0.32 * Math.min(1, k)})`);
      gl.addColorStop(1, "rgba(255,150,60,0)");
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(x, y - H * 0.45, H * 1.5, 0, 6.283);
      ctx.fill();
      ctx.restore();
      const drop = (hh, ww, col) => {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x - ww, y - hh * 0.05, x - ww * 0.9, y - hh * 0.55, x + sway, y - hh);
        ctx.bezierCurveTo(x + ww * 0.9, y - hh * 0.55, x + ww, y - hh * 0.05, x, y);
        ctx.fillStyle = col;
        ctx.fill();
      };
      drop(H, W, "rgba(255,138,40,.92)");
      drop(H * 0.72, W * 0.62, "rgba(255,206,90,.95)");
      drop(H * 0.42, W * 0.34, "rgba(255,248,214,.98)");
      ctx.fillStyle = "rgba(90,140,255,.5)";
      ctx.beginPath();
      ctx.ellipse(x, y - H * 0.06, W * 0.36, H * 0.07, 0, 0, 6.283);
      ctx.fill();
    }
    function smoke(ctx, x, y, s, t, a, seed = 0) {
      if (a <= 0.02) return;
      ctx.save();
      ctx.strokeStyle = `rgba(120,120,125,${0.45 * a})`;
      ctx.lineWidth = Math.max(1.5, s * 0.08);
      ctx.lineCap = "round";
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        for (let i = 0; i <= 16; i++) {
          const q = i / 16;
          const xx = x + Math.sin(q * 5 + t * 1.6 + k * 2 + seed) * s * 0.18 * q + (k - 1) * s * 0.06;
          const yy = y - q * s * (1.6 + k * 0.3);
          if (i) ctx.lineTo(xx, yy);
          else ctx.moveTo(xx, yy);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    // 小溫度計（貼在畫面上的位置）
    function thermo(ctx, x, y, hgt, temp, marks, a) {
      if (a <= 0.02) return;
      ctx.save();
      ctx.globalAlpha *= a;
      const w = 14 * UI;
      ctx.fillStyle = "#fffdf8";
      ctx.strokeStyle = "rgba(16,48,44,.4)";
      ctx.lineWidth = 1.4 * UI;
      rrect(ctx, x - w / 2, y - hgt, w, hgt, w / 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y + w * 0.4, w * 0.85, 0, 6.283);
      ctx.fillStyle = "#d2522e";
      ctx.fill();
      const f = clamp(temp / 400);
      ctx.fillStyle = "#d2522e";
      ctx.fillRect(x - w * 0.22, y - f * (hgt - w * 0.6), w * 0.44, f * (hgt - w * 0.6) + w * 0.2);
      for (const [tv, name, col] of marks) {
        const yy = y - clamp(tv / 400) * (hgt - w * 0.6);
        ctx.strokeStyle = col;
        ctx.lineWidth = 2 * UI;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.9, yy);
        ctx.lineTo(x + w * 0.9, yy);
        ctx.stroke();
        label(ctx, x + w * 1.2, yy, name, 14 * UI, col, { align: "left", bold: true });
      }
      label(ctx, x, y + w * 1.9, `${Math.round(temp)}°C`, 16 * UI, "#10302c", { bold: true });
      ctx.restore();
    }

    // ---------- 背景、牆、桌子 ----------
    function backdrop(ctx, v, st, info) {
      const { w, h } = info;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#efe7d6");
      bg.addColorStop(1, "#e4d8c0");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      // 牆上的方格（實驗筆記本）
      ctx.strokeStyle = "rgba(58,129,116,.08)";
      ctx.lineWidth = 1;
      const camX = v.cam.px;
      for (let x = Math.floor(camX - 30); x <= camX + 30; x++) {
        const a = v.project([x, 7, 0]),
          b = v.project([x, 7, 9]);
        if (a && b) {
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
      }
      for (let z = 0; z <= 9; z += 1) {
        const a = v.project([camX - 30, 7, z]),
          b = v.project([camX + 30, 7, z]);
        if (a && b) {
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
      }
      // 架子和上面的瓶瓶罐罐（剪影）
      for (const z of [3.4, 5.6]) {
        const a = v.project([camX - 30, 6.6, z]),
          b = v.project([camX + 30, 6.6, z]);
        if (a && b) {
          ctx.strokeStyle = "rgba(120,90,60,.35)";
          ctx.lineWidth = Math.max(2, 0.08 * K(v, a));
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
        for (let x = Math.floor((camX - 30) / 2.3) * 2.3; x < camX + 30; x += 2.3) {
          const kind = Math.abs(Math.round(x * 7 + z * 3)) % 4;
          const p = v.project([x, 6.6, z]);
          if (!p) continue;
          const k = K(v, p);
          ctx.fillStyle = "rgba(110,140,130,.16)";
          ctx.beginPath();
          if (kind === 0) {
            // 燒瓶
            ctx.moveTo(p[0] - 0.08 * k, p[1] - 0.9 * k);
            ctx.lineTo(p[0] + 0.08 * k, p[1] - 0.9 * k);
            ctx.lineTo(p[0] + 0.38 * k, p[1]);
            ctx.lineTo(p[0] - 0.38 * k, p[1]);
          } else if (kind === 1) ctx.rect(p[0] - 0.2 * k, p[1] - 0.7 * k, 0.4 * k, 0.7 * k);
          else if (kind === 2) {
            ctx.rect(p[0] - 0.09 * k, p[1] - 1.0 * k, 0.18 * k, 1.0 * k);
            ctx.rect(p[0] + 0.15 * k, p[1] - 0.8 * k, 0.18 * k, 0.8 * k);
          } else ctx.arc(p[0], p[1] - 0.3 * k, 0.3 * k, 0, 6.283);
          ctx.fill();
        }
      }
    }
    function table(ctx, v, st) {
      const camX = v.cam.px;
      const x0 = Math.max(TABLE[0], camX - 40),
        x1 = Math.min(TABLE[1], camX + 40);
      const a = v.project([x0, -3, 0]),
        b = v.project([x1, -3, 0]),
        c = v.project([x1, 3.2, 0]),
        d = v.project([x0, 3.2, 0]);
      const a2 = v.project([x0, -3, -0.4]),
        b2 = v.project([x1, -3, -0.4]);
      if (a && b && c && d) {
        ctx.fillStyle = "#c9a57a";
        poly(ctx, [a, b, c, d]);
        ctx.closePath();
        ctx.fill();
        // 木紋
        ctx.strokeStyle = "rgba(120,80,40,.18)";
        ctx.lineWidth = 1.2 * UI;
        for (let yy = -2.6; yy < 3.2; yy += 0.9) {
          const p = v.project([x0, yy, 0.001]),
            q = v.project([x1, yy, 0.001]);
          if (p && q) {
            ctx.beginPath();
            ctx.moveTo(p[0], p[1]);
            ctx.lineTo(q[0], q[1]);
            ctx.stroke();
          }
        }
        if (a2 && b2) {
          ctx.fillStyle = "#9c7651";
          poly(ctx, [a, b, b2, a2]);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // ---------- 各站的東西 ----------
    // 1. 一瓶空氣，裡面的 100 格
    function airStation(ctx, v, st, info) {
      const x = AT.air;
      shadowAt(ctx, v, x, 0, 1.25);
      const j = glass(ctx, v, x, 0, 0, 1.1, 2.4);
      if (!j) return;
      const bc = v.project([x, 0, 0.25]),
        tc = v.project([x, 0, 2.15]);
      if (!bc || !tc) return;
      const k = K(v, bc);
      const g1 = st.grid || 0;
      // 格子的位置：瓶子右邊
      const { w, h } = info;
      const size = Math.min(h * 0.46, w * 0.28);
      const gx = Math.min(w - size - 230 * UI, j.x1 + 50 * UI),
        gy = h * 0.5 - size / 2 - 10 * UI;
      const cell = size / 10;
      if (g1 > 0.01) {
        ctx.save();
        ctx.globalAlpha *= smooth(0, 0.3, g1);
        ctx.fillStyle = "rgba(255,253,248,.92)";
        ctx.strokeStyle = "rgba(16,48,44,.25)";
        ctx.lineWidth = 1.2 * UI;
        rrect(ctx, gx - cell * 0.4, gy - cell * 0.4, size + cell * 0.8, size + cell * 0.8, 8 * UI);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      for (const p of AIR) {
        const col = p.t === 0 ? N2 : p.t === 1 ? O2 : OTHER;
        const wob = info.reduced ? 0 : 1;
        const jx = bc[0] + (p.u - 0.5) * 2 * 1.1 * k * 0.78 + Math.sin(info.t * p.sp + p.ph) * 3 * UI * wob;
        const jy = lerp(bc[1], tc[1], 0.05 + p.w * 0.9) + Math.cos(info.t * p.sp * 1.3 + p.ph) * 3 * UI * wob;
        const q = smooth(p.delay, p.delay + 0.65, g1);
        const cx = gx + (p.cell % 10) * cell + cell / 2,
          cy = gy + Math.floor(p.cell / 10) * cell + cell / 2;
        const X = lerp(jx, cx, q),
          Y = lerp(jy, cy, q);
        const sz = lerp(Math.max(2.5 * UI, 0.07 * k), cell * 0.84, q);
        ctx.fillStyle = rgb(col);
        if (q > 0.6) {
          rrect(ctx, X - sz / 2, Y - sz / 2, sz, sz, sz * 0.18);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(X, Y, sz / 2, 0, 6.283);
          ctx.fill();
        }
      }
      const gt = st.gridText || 0;
      if (gt > 0.01) {
        const right = gx + size + cell * 1.2 + 200 * UI < w;
        const lx = right ? gx + size + cell * 1.2 : gx,
          ly = right ? gy + cell * 1.5 : gy + size + cell * 1.3;
        const rows = [
          [N2, `氮氣 約 ${AIR_PARTS.nitrogen} 格（${AIR_PARTS.nitrogen}%）`],
          [O2, `氧氣 約 ${AIR_PARTS.oxygen} 格（${AIR_PARTS.oxygen}%）`],
          [OTHER, `其他 約 ${AIR_PARTS.other} 格（${AIR_PARTS.other}%）`],
        ];
        ctx.save();
        ctx.globalAlpha *= gt;
        rows.forEach(([col, text], i) => {
          const yy = ly + i * 24 * UI;
          ctx.fillStyle = rgb(col);
          ctx.fillRect(lx, yy - 7 * UI, 14 * UI, 14 * UI);
          label(ctx, lx + 22 * UI, yy, text, 17 * UI, "#10302c", { align: "left", bold: true });
        });
        ctx.restore();
      }
      if ((st.airLabel === undefined ? 1 : st.airLabel) > 0.01 && g1 < 0.5) tag(ctx, bc[0], bc[1] + 0.55 * k, "空氣", 16 * UI, { a: 1 - g1 * 2 });
    }
    // 2. 兩支蠟燭，右邊那支被罩住
    function candleStation(ctx, v, st, info) {
      const t = info.t;
      const lit = st.lit || 0;
      const burn = st.burn || 0;
      const jarR = 0.9 * (st.jarSize || 1);
      let coverZ = lerp(3.2, 0, smooth(0, 1, st.cover || 0));
      let flameB = lit;
      let o2Left = 1 - burn;
      // 拖拖看：瓶子的大小（迴圈示範，瓶子越大燒得越久）
      if ((st.loop || 0) > 0.5) {
        const cyc = 8,
          ph = (t % cyc) / cyc;
        const life = 0.18 + 0.55 * ((st.jarSize || 1) ** 2 / 1.96);
        coverZ = lerp(3.2, 0, smooth(0.02, 0.12, ph)) + lerp(0, 3.2, smooth(0.9, 0.98, ph));
        const burnT = clamp((ph - 0.12) / life);
        o2Left = 1 - burnT;
        flameB = ph < 0.12 || ph > 0.9 ? 1 : 1 - smooth(0.75, 1, burnT);
      } else flameB = lit * (1 - smooth(0.62, 0.86, burn));
      for (const [x, k2, which] of [
        [AT.candleA, lit, "A"],
        [AT.candleB, flameB, "B"],
      ]) {
        shadowAt(ctx, v, x, 0, 0.32);
        solidCyl(ctx, v, x, 0, 0, 0.18, 1.0, [246, 238, 222]);
        const wt = v.project([x, 0, 1.0]),
          wk = v.project([x, 0, 1.09]);
        if (wt && wk) {
          ctx.strokeStyle = "#3a2a1a";
          ctx.lineWidth = Math.max(1.5, 0.025 * K(v, wt));
          ctx.beginPath();
          ctx.moveTo(wt[0], wt[1]);
          ctx.lineTo(wk[0], wk[1]);
          ctx.stroke();
          flame(ctx, wk[0], wk[1], 0.42 * K(v, wk), t, k2, which === "A" ? 1 : 2);
          if (which === "B" && lit > 0.5 && k2 < 0.05) smoke(ctx, wk[0], wk[1], 0.6 * K(v, wk), t, 1, 3);
        }
      }
      // 罩住的瓶子和裡面的氣體
      const x = AT.candleB;
      if (coverZ < 3.15 || (st.cover || 0) > 0.01) {
        const j = glass(ctx, v, x, 0, coverZ, jarR, 2.1 * (st.jarSize ? 0.85 + 0.15 * st.jarSize : 1), { mouthDown: true });
        if (j && coverZ < 0.3) {
          const bc = v.project([x, 0, 0.2]),
            tc = v.project([x, 0, 1.9]);
          if (bc && tc) {
            const k = K(v, bc);
            for (const p of JAR_GAS) {
              let a = 1;
              if (p.o2) a = smooth(p.gone * 0.8, p.gone * 0.8 + 0.12, o2Left);
              if (a < 0.02) continue;
              const X = bc[0] + (p.u - 0.5) * 2 * jarR * k * 0.75 + Math.sin(t * 1.3 + p.ph) * 3 * UI;
              const Y = lerp(bc[1], tc[1], p.w) + Math.cos(t * 1.1 + p.ph) * 3 * UI;
              ctx.fillStyle = rgb(p.o2 ? O2 : N2, 0.9 * a);
              ctx.beginPath();
              ctx.arc(X, Y, Math.max(2.4 * UI, 0.05 * k), 0, 6.283);
              ctx.fill();
            }
          }
        }
      }
      // 公平的實驗：三種變因
      const fair = st.fair || 0;
      if (fair > 0.01) {
        const { w, h } = info;
        const pw = Math.min(w * 0.4, 520 * UI),
          x0 = Math.max(24 * UI, v.cx - pw - Math.min(w * 0.24, 300 * UI)),
          y0 = h * 0.27;
        const rows = [
          ["操縱變因（改變的）", "蠟燭有沒有被瓶子罩住", "#d2522e"],
          ["控制變因（相同的）", "蠟燭的大小和長度、點燃的方法和時間", "#3a8174"],
          ["應變變因（觀察的）", "蠟燭過了多久才熄滅", "#5a62b0"],
        ];
        ctx.save();
        ctx.globalAlpha *= fair;
        ctx.fillStyle = "rgba(255,253,248,.95)";
        ctx.strokeStyle = "rgba(16,48,44,.2)";
        ctx.lineWidth = 1.2 * UI;
        rrect(ctx, x0, y0, pw, 30 * UI + rows.length * 50 * UI, 10 * UI);
        ctx.fill();
        ctx.stroke();
        label(ctx, x0 + 18 * UI, y0 + 20 * UI, "公平的實驗：一次只改變一個條件", 16 * UI, "#10302c", { align: "left", bold: true, halo: false });
        rows.forEach(([k, val, col], i) => {
          const yy = y0 + 52 * UI + i * 50 * UI;
          const show = smooth(i / 3, i / 3 + 0.3, fair);
          ctx.globalAlpha = fair * show;
          label(ctx, x0 + 18 * UI, yy, k, 15 * UI, col, { align: "left", bold: true, halo: false });
          label(ctx, x0 + 18 * UI, yy + 21 * UI, val, 16 * UI, "#10302c", { align: "left", halo: false });
        });
        ctx.restore();
      }
    }
    // 2b. 烤肉架：搧風
    function grillStation(ctx, v, st, info) {
      const x = AT.grill,
        t = info.t;
      const fan = st.fan || 0;
      shadowAt(ctx, v, x, 0, 0.9);
      // 架子（盒子）
      const corners = (z) => [
        [x - 0.8, -0.45, z],
        [x + 0.8, -0.45, z],
        [x + 0.8, 0.45, z],
        [x - 0.8, 0.45, z],
      ];
      const top = corners(0.55).map((p) => v.project(p)),
        bot = corners(0.15).map((p) => v.project(p));
      if (top.some((p) => !p) || bot.some((p) => !p)) return;
      ctx.fillStyle = "#3a3634";
      poly(ctx, [bot[0], bot[1], top[1], top[0]]);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#2a2725";
      poly(ctx, top);
      ctx.closePath();
      ctx.fill();
      // 腳
      for (const [dx, dy] of [
        [-0.7, -0.4],
        [0.7, -0.4],
      ]) {
        const p = v.project([x + dx, dy, 0.15]),
          q = v.project([x + dx, dy, 0]);
        if (p && q) {
          ctx.strokeStyle = "#2a2725";
          ctx.lineWidth = Math.max(2, 0.05 * K(v, p));
          ctx.beginPath();
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(q[0], q[1]);
          ctx.stroke();
        }
      }
      // 木炭
      const hot = 0.35 + 0.65 * fan;
      const r = rng("coal");
      for (let i = 0; i < 9; i++) {
        const p = v.project([x - 0.6 + (i % 5) * 0.3 + (r() - 0.5) * 0.08, -0.25 + Math.floor(i / 5) * 0.35, 0.6]);
        if (!p) continue;
        const k = K(v, p);
        const flick = 0.8 + 0.2 * Math.sin(t * (3 + i) + i);
        const gr = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 0.16 * k);
        gr.addColorStop(0, rgb(mix([80, 30, 20], [255, 170, 60], hot * flick)));
        gr.addColorStop(1, "#1e1a18");
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.ellipse(p[0], p[1], 0.16 * k, 0.1 * k, 0, 0, 6.283);
        ctx.fill();
      }
      for (let i = 0; i < 5; i++) {
        const p = v.project([x - 0.55 + i * 0.27, 0, 0.62]);
        if (p) flame(ctx, p[0], p[1], 0.32 * K(v, p) * (0.5 + 0.9 * fan), t, 0.35 + 0.75 * fan, i * 1.7);
      }
      // 扇子和風
      if (fan > 0.01) {
        const p = v.project([x - 1.9, -0.6, 0.9]);
        if (p) {
          const k = K(v, p);
          const ang = info.reduced ? -0.3 : -0.3 + Math.sin(t * 7) * 0.35;
          ctx.save();
          ctx.globalAlpha *= smooth(0, 0.3, fan);
          ctx.translate(p[0], p[1]);
          ctx.rotate(ang);
          ctx.fillStyle = "#f2e2b8";
          ctx.strokeStyle = "#8a6a3a";
          ctx.lineWidth = 1.5 * UI;
          ctx.beginPath();
          ctx.moveTo(0, 0.25 * k);
          ctx.arc(0, 0.25 * k, 0.55 * k, -Math.PI * 0.85, -Math.PI * 0.15);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = "#8a6a3a";
          ctx.lineWidth = Math.max(2, 0.05 * k);
          ctx.beginPath();
          ctx.moveTo(0, 0.25 * k);
          ctx.lineTo(0, 0.6 * k);
          ctx.stroke();
          ctx.restore();
          // 風（往木炭吹）
          ctx.save();
          ctx.globalAlpha *= fan;
          ctx.strokeStyle = "rgba(90,160,220,.75)";
          ctx.lineWidth = 2.4 * UI;
          ctx.lineCap = "round";
          for (let i = 0; i < 3; i++) {
            const ph = (t * 0.9 + i / 3) % 1;
            const a1 = v.project([x - 1.5 + ph * 1.0, -0.5 + i * 0.25, 0.85 - i * 0.08]);
            const a2 = v.project([x - 1.1 + ph * 1.0, -0.5 + i * 0.25, 0.8 - i * 0.08]);
            if (a1 && a2) {
              ctx.globalAlpha = fan * Math.sin(ph * Math.PI);
              ctx.beginPath();
              ctx.moveTo(a1[0], a1[1]);
              ctx.lineTo(a2[0], a2[1]);
              ctx.stroke();
            }
          }
          ctx.restore();
          if (fan > 0.6) tag(ctx, p[0], p[1] + 0.9 * k, "搧風：送進更多氧氣", 15 * UI, { a: smooth(0.6, 0.9, fan) });
        }
      }
    }
    // 3. 線香和氧氣瓶
    function incenseStation(ctx, v, st, info) {
      const t = info.t;
      const on = st.incense || 0;
      const x = AT.incense;
      // 左邊：一般空氣；右邊：氧氣
      for (const [dx, name, tint] of [
        [-1.2, "空氣", null],
        [1.2, "氧氣", true],
      ]) {
        shadowAt(ctx, v, x + dx, 0, 0.75);
        const j = glass(ctx, v, x + dx, 0, 0, 0.65, 1.9);
        if (tint && j) {
          // 淡淡的紅點：氧氣
          const bc = v.project([x + dx, 0, 0.3]),
            tc = v.project([x + dx, 0, 1.6]);
          if (bc && tc) {
            const k = K(v, bc);
            for (let i = 0; i < 14; i++) {
              const X = bc[0] + (((i * 37) % 10) / 10 - 0.5) * 1.0 * k + Math.sin(t + i) * 2 * UI;
              const Y = lerp(bc[1], tc[1], ((i * 53) % 14) / 14) + Math.cos(t * 1.2 + i) * 2 * UI;
              ctx.fillStyle = rgb(O2, 0.75);
              ctx.beginPath();
              ctx.arc(X, Y, Math.max(2.2 * UI, 0.04 * k), 0, 6.283);
              ctx.fill();
            }
          }
        }
        const lb = v.project([x + dx, -0.7, 0.05]);
        if (lb) tag(ctx, lb[0], lb[1] + 14 * UI, name, 15 * UI, { color: tint ? "#ad3b1a" : "#10302c" });
      }
      if (on < 0.01) return;
      // 線香：先在空氣瓶上方，揭曉時放進氧氣瓶
      const dip = smooth(0, 1, st.dip || 0);
      const flare = st.flare || 0;
      const tx = x + lerp(-0.2, 1.2, dip),
        tz = lerp(2.5, 1.15, dip) + (dip > 0 ? 0 : 0.0);
      const tip = v.project([tx, 0, tz]),
        top = v.project([tx + 0.25, 0, tz + 1.6]);
      if (!tip || !top) return;
      const k = K(v, tip);
      ctx.save();
      ctx.globalAlpha *= on;
      ctx.strokeStyle = "#7a5636";
      ctx.lineWidth = Math.max(2, 0.04 * k);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tip[0], tip[1]);
      ctx.lineTo(top[0], top[1]);
      ctx.stroke();
      const glowR = (0.05 + 0.12 * flare) * k * (1 + 0.1 * Math.sin(t * 9));
      ctx.globalCompositeOperation = "lighter";
      const gr = ctx.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], glowR * 3);
      gr.addColorStop(0, "rgba(255,200,120,.95)");
      gr.addColorStop(0.3, "rgba(255,110,40,.6)");
      gr.addColorStop(1, "rgba(255,80,20,0)");
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(tip[0], tip[1], glowR * 3, 0, 6.283);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      if (flare > 0.3) flame(ctx, tip[0], tip[1] + 0.02 * k, 0.32 * k, t, smooth(0.3, 0.9, flare), 5);
      if (flare > 0.4)
        for (const s of SPARKS.slice(0, 16)) {
          const ph = (t * 1.4 + s.ph) % 1;
          const X = tip[0] + Math.cos(s.a) * s.s * ph * 0.5 * k,
            Y = tip[1] - Math.abs(Math.sin(s.a)) * s.s * ph * 0.6 * k;
          ctx.fillStyle = `rgba(255,200,90,${(1 - ph) * flare})`;
          ctx.fillRect(X, Y, 2.4 * UI, 2.4 * UI);
        }
      if (flare < 0.3) smoke(ctx, tip[0], tip[1], 0.5 * k, t, 0.8 * (1 - flare), 7);
      ctx.restore();
    }
    // 4. 燃燒三要素（站著的大三角形）
    const TRI = [
      ["可燃物", "會燒的東西（紙、木炭）", [150, 100, 60]],
      ["助燃物", "氧氣", [70, 120, 200]],
      ["達到燃點", "溫度夠高", [210, 82, 46]],
    ];
    function triangle(ctx, v, st, info) {
      const sides = [st.tri1 || 0, st.tri2 || 0, st.tri3 || 0];
      if (Math.max(...sides) < 0.01) return;
      const x = AT.triangle,
        y = 0.6,
        z0 = 0.35,
        S = 2.7;
      const P = [
        [x - S / 2, y, z0],
        [x + S / 2, y, z0],
        [x, y, z0 + (S * Math.sqrt(3)) / 2],
      ];
      const C = [x, y, z0 + (S * Math.sqrt(3)) / 6];
      // 每一邊：(0) 底邊＝可燃物、(1) 右邊＝助燃物、(2) 左邊＝燃點
      const edges = [
        [P[0], P[1]],
        [P[1], P[2]],
        [P[2], P[0]],
      ];
      edges.forEach(([a, b], i) => {
        const pr = sides[i];
        if (pr < 0.01) return;
        const mid = [(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2];
        const out = [mid[0] - C[0], 0, mid[2] - C[2]];
        const off = (1 - pr) * 1.2;
        const A = v.project([a[0] + out[0] * off, y, a[2] + out[2] * off]),
          B = v.project([b[0] + out[0] * off, y, b[2] + out[2] * off]);
        if (!A || !B) return;
        const k = K(v, A);
        ctx.save();
        ctx.globalAlpha *= pr;
        ctx.strokeStyle = rgb(TRI[i][2]);
        ctx.lineWidth = Math.max(6, 0.17 * k);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(A[0], A[1]);
        ctx.lineTo(B[0], B[1]);
        ctx.stroke();
        const L2 = v.project([mid[0] + out[0] * (0.75 + off), y, mid[2] + out[2] * (0.75 + off)]);
        if (L2) {
          label(ctx, L2[0], L2[1] - 9 * UI, TRI[i][0], 20 * UI, rgb(TRI[i][2]), { bold: true });
          label(ctx, L2[0], L2[1] + 13 * UI, TRI[i][1], 14 * UI, "#34504b");
        }
        ctx.restore();
      });
      const c = v.project(C);
      if (c) {
        const f = Math.min(...sides);
        flame(ctx, c[0], c[1] + 0.35 * K(v, c), 0.95 * K(v, c), info.t, f * 1.1, 9);
      }
    }
    // 4b. 紙、酒精燈、溫度計
    function paperStation(ctx, v, st, info) {
      const on = st.paper || 0;
      if (on < 0.01) return;
      const x = AT.paper,
        t = info.t;
      const temp = st.temp === undefined ? 25 : st.temp;
      const burnP = smooth(IGNITE_PAPER, IGNITE_PAPER + 25, temp);
      ctx.save();
      ctx.globalAlpha *= on;
      // 架子
      const b0 = v.project([x + 0.6, 0, 0]),
        b1 = v.project([x + 0.6, 0, 2.0]),
        arm = v.project([x, 0, 2.0]);
      if (b0 && b1 && arm) {
        ctx.strokeStyle = "#5b5450";
        ctx.lineWidth = Math.max(2, 0.05 * K(v, b0));
        ctx.beginPath();
        ctx.moveTo(b0[0], b0[1]);
        ctx.lineTo(b1[0], b1[1]);
        ctx.lineTo(arm[0], arm[1]);
        ctx.stroke();
      }
      // 紙（夾在架子上，下緣從燒焦開始）
      const pc = [
        [x - 0.4, 0, 1.95],
        [x + 0.4, 0, 1.95],
        [x + 0.4, 0, 1.4],
        [x - 0.4, 0, 1.4],
      ].map((p) => v.project(p));
      if (!pc.some((p) => !p)) {
        ctx.fillStyle = "#fffdf6";
        poly(ctx, pc);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(16,48,44,.25)";
        ctx.lineWidth = 1 * UI;
        ctx.stroke();
        // 字
        const k = K(v, pc[0]);
        ctx.strokeStyle = "rgba(16,48,44,.25)";
        for (let i = 0; i < 4; i++) {
          const a = v.project([x - 0.3, 0, 1.85 - i * 0.1]),
            b = v.project([x + 0.3 - (i % 2) * 0.15, 0, 1.85 - i * 0.1]);
          if (a && b) {
            ctx.beginPath();
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            ctx.stroke();
          }
        }
        if (burnP > 0.01) {
          const ch = lerp(1.4, 1.75, burnP);
          const cc = [
            [x - 0.4, 0, ch],
            [x + 0.4, 0, ch],
            [x + 0.4, 0, 1.4],
            [x - 0.4, 0, 1.4],
          ].map((p) => v.project(p));
          if (!cc.some((p) => !p)) {
            const gr = ctx.createLinearGradient(0, cc[2][1], 0, cc[0][1]);
            gr.addColorStop(0, "rgba(30,20,15,.95)");
            gr.addColorStop(1, "rgba(120,70,30,.0)");
            ctx.fillStyle = gr;
            poly(ctx, cc);
            ctx.closePath();
            ctx.fill();
          }
          for (let i = 0; i < 4; i++) {
            const p = v.project([x - 0.3 + i * 0.2, 0, 1.42]);
            if (p) flame(ctx, p[0], p[1], 0.38 * k, t, burnP * (0.8 + 0.3 * Math.sin(i * 2.1)), 11 + i);
          }
        }
      }
      // 酒精燈
      const lamp = st.lamp || 0;
      shadowAt(ctx, v, x, 0, 0.45);
      solidCyl(ctx, v, x, 0, 0, 0.36, 0.42, [214, 230, 236], { topLight: 0.4 });
      solidCyl(ctx, v, x, 0, 0.42, 0.08, 0.16, [180, 180, 175]);
      const wk = v.project([x, 0, 0.6]);
      if (wk && lamp > 0.01) flame(ctx, wk[0], wk[1], 0.62 * K(v, wk), t, lamp, 13);
      const lt = v.project([x, -0.5, 0.0]);
      if (lt && lamp > 0.01) tag(ctx, lt[0], lt[1] + 16 * UI, "酒精燈", 14 * UI, { a: lamp });
      // 溫度計
      const th = v.project([x + 1.6, 0, 0.3]);
      if (th) {
        const hgt = 1.7 * K(v, th);
        thermo(
          ctx,
          th[0],
          th[1],
          hgt,
          temp,
          [
            [IGNITE_PAPER, `紙的燃點 約 ${IGNITE_PAPER}°C`, "#d2522e"],
            [IGNITE_COAL, `木炭 約 ${IGNITE_COAL}°C`, "#7a4a2a"],
          ],
          1,
        );
      }
      ctx.restore();
    }
    // 5a. 森林和防火線
    function forestStation(ctx, v, st, info) {
      const on = st.forest || 0;
      if (on < 0.01) return;
      const x = AT.forest,
        t = info.t;
      const fire = st.forestFire || 0;
      ctx.save();
      ctx.globalAlpha *= on;
      // 板子
      const pts = [
        [x - 1.8, -0.8, 0.02],
        [x + 1.8, -0.8, 0.02],
        [x + 1.8, 0.75, 0.02],
        [x - 1.8, 0.75, 0.02],
      ].map((p) => v.project(p));
      if (!pts.some((p) => !p)) {
        ctx.fillStyle = "#8fae6e";
        poly(ctx, pts);
        ctx.closePath();
        ctx.fill();
        // 防火線
        const fb = [
          [x - 0.1, -0.8, 0.025],
          [x + 0.46, -0.8, 0.025],
          [x + 0.46, 0.75, 0.025],
          [x - 0.1, 0.75, 0.025],
        ].map((p) => v.project(p));
        if (!fb.some((p) => !p)) {
          ctx.fillStyle = "#b08a5c";
          poly(ctx, fb);
          ctx.closePath();
          ctx.fill();
        }
        const lb = v.project([x + 0.18, -0.95, 0.02]);
        if (lb) tag(ctx, lb[0], lb[1] + 16 * UI, "防火線：移走可燃物", 15 * UI);
      }
      // 樹（從後面畫到前面）
      const front = lerp(-1.9, 0.0, fire); // 火燒到哪裡（防火線在 -0.1 停下來）
      const list = TREES.slice().sort((a, b) => b.y - a.y);
      for (const tr of list) {
        const b = v.project([x + tr.x, tr.y, 0.02]),
          tp = v.project([x + tr.x, tr.y, 0.02 + tr.h]);
        if (!b || !tp) continue;
        const k = K(v, b);
        const left = tr.x < -0.1;
        const burnt = left ? smooth(tr.x - 0.05, tr.x + 0.5, front) : 0;
        const burning = left ? clamp(1 - Math.abs(front - (tr.x + 0.2)) / 0.45) : 0;
        const col = mix([60, 118, 74], [40, 34, 30], burnt);
        ctx.fillStyle = rgb(col);
        ctx.beginPath();
        ctx.moveTo(tp[0], tp[1]);
        ctx.lineTo(b[0] + 0.1 * k, b[1]);
        ctx.lineTo(b[0] - 0.1 * k, b[1]);
        ctx.closePath();
        ctx.fill();
        if (burning > 0.05) {
          flame(ctx, b[0], b[1], 0.34 * k, t, burning, tr.ph * 3);
          smoke(ctx, tp[0], tp[1] - 0.1 * k, 0.6 * k, t, burning * 0.7, tr.ph);
        }
      }
      ctx.restore();
    }
    // 5b. 油鍋（蓋上鍋蓋；潑水會飛濺）
    function panStation(ctx, v, st, info) {
      const on = st.pan || 0;
      if (on < 0.01) return;
      const x = AT.pan,
        t = info.t;
      const lid = smooth(0, 1, st.lid || 0);
      const splash = st.splash || 0;
      ctx.save();
      ctx.globalAlpha *= on;
      // 爐子
      solidCyl(ctx, v, x, 0, 0, 0.75, 0.28, [70, 72, 76], { topLight: 0.15 });
      // 鍋子
      const rim = ring(v, x, 0, 0.42, 0.62, 32),
        base = ring(v, x, 0, 0.3, 0.52, 32);
      if (rim && base) {
        ctx.fillStyle = "#26272b";
        poly(ctx, hull(rim.concat(base)));
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#c9a447";
        const oil = ring(v, x, 0, 0.4, 0.55, 32);
        if (oil) {
          poly(ctx, oil);
          ctx.closePath();
          ctx.fill();
        }
        const h0 = v.project([x + 0.6, 0, 0.42]),
          h1 = v.project([x + 1.4, -0.2, 0.46]);
        if (h0 && h1) {
          ctx.strokeStyle = "#26272b";
          ctx.lineWidth = Math.max(3, 0.08 * K(v, h0));
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(h0[0], h0[1]);
          ctx.lineTo(h1[0], h1[1]);
          ctx.stroke();
        }
      }
      // 油上的火
      const fireK = (1 - smooth(0.55, 0.95, lid)) * (1 + 1.3 * smooth(0.05, 0.4, splash));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283;
        const p = v.project([x + Math.cos(a) * 0.3, Math.sin(a) * 0.25, 0.42]);
        if (p) flame(ctx, p[0], p[1], 0.38 * K(v, p), t, fireK * (0.7 + 0.3 * Math.sin(i * 1.7)), 20 + i);
      }
      // 飛濺的熱油
      if (splash > 0.02) {
        const c = v.project([x, 0, 0.5]);
        if (c) {
          const k = K(v, c);
          for (const s of SPARKS) {
            const q = clamp((splash - 0.05) / 0.5);
            const d = q * s.s * 1.2 * k;
            const X = c[0] + Math.cos(s.a) * d,
              Y = c[1] - Math.abs(Math.sin(s.a)) * d * 1.1 + q * q * 0.6 * k;
            ctx.fillStyle = `rgba(255,${120 + Math.round(s.up * 80)},40,${(1 - q * 0.6) * 0.95})`;
            ctx.beginPath();
            ctx.arc(X, Y, (2.5 + 2.5 * s.up) * UI, 0, 6.283);
            ctx.fill();
          }
          // 不能潑水
          const xa = smooth(0.45, 0.65, splash);
          if (xa > 0.01) {
            ctx.save();
            ctx.globalAlpha *= xa;
            ctx.strokeStyle = "#d2322e";
            ctx.lineWidth = Math.max(8, 0.14 * k);
            ctx.lineCap = "round";
            const R = 0.75 * k;
            ctx.beginPath();
            ctx.moveTo(c[0] - R, c[1] - R * 0.9 - 0.3 * k);
            ctx.lineTo(c[0] + R, c[1] + R * 0.9 - 0.3 * k);
            ctx.moveTo(c[0] + R, c[1] - R * 0.9 - 0.3 * k);
            ctx.lineTo(c[0] - R, c[1] + R * 0.9 - 0.3 * k);
            ctx.stroke();
            ctx.restore();
            const tall = info.h > info.w;
            const tx = tall ? c[0] : c[0] + 1.25 * k + 90 * UI,
              ty = tall ? c[1] + 1.0 * k : c[1] - 0.7 * k;
            tag(ctx, tx, ty, "油鍋起火：不能潑水", 18 * UI, { a: xa, color: "#ad1f1a" });
          }
          const sa = smooth(0.7, 0.9, splash);
          const tall2 = info.h > info.w;
          if (sa > 0.01) tag(ctx, tall2 ? c[0] : c[0] + 1.25 * k + 90 * UI, (tall2 ? c[1] + 1.0 * k : c[1] - 0.7 * k) + 38 * UI, "告訴大人・離開・求助", 17 * UI, { a: sa, bg: "#174d47", color: "#fffdf8", line: "rgba(0,0,0,0)" });
        }
      }
      // 鍋蓋
      if (lid > 0.01) {
        const z = lerp(1.8, 0.44, lid);
        const lr = ring(v, x, 0, z, 0.64, 32),
          lt = v.project([x, 0, z + 0.28]);
        if (lr && lt) {
          ctx.fillStyle = "rgba(170,175,182,.95)";
          const pts = hull(lr.concat([lt]));
          poly(ctx, pts);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(60,62,66,.8)";
          ctx.lineWidth = 1.5 * UI;
          ctx.stroke();
          const kn = v.project([x, 0, z + 0.36]);
          if (kn) {
            ctx.fillStyle = "#26272b";
            ctx.beginPath();
            ctx.arc(kn[0], kn[1], 0.07 * K(v, kn), 0, 6.283);
            ctx.fill();
          }
          if (lid > 0.9) tag(ctx, lt[0], lt[1] - 0.35 * K(v, lt), "蓋上鍋蓋：隔絕氧氣", 15 * UI, { a: smooth(0.9, 1, lid) });
        }
      }
      ctx.restore();
    }
    // 5c. 營火和水
    function campfireStation(ctx, v, st, info) {
      const on = st.campfire || 0;
      if (on < 0.01) return;
      const x = AT.campfire,
        t = info.t;
      const water = st.water || 0;
      ctx.save();
      ctx.globalAlpha *= on;
      shadowAt(ctx, v, x, 0, 0.8, 0.3);
      // 木頭
      for (const [a, c] of [
        [0.5, [120, 80, 50]],
        [-0.5, [105, 70, 44]],
        [1.6, [130, 88, 55]],
      ]) {
        const p = v.project([x - Math.cos(a) * 0.6, -Math.sin(a) * 0.3, 0.1]),
          q = v.project([x + Math.cos(a) * 0.6, Math.sin(a) * 0.3, 0.1]);
        if (p && q) {
          ctx.strokeStyle = rgb(c);
          ctx.lineWidth = Math.max(4, 0.16 * K(v, p));
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(q[0], q[1]);
          ctx.stroke();
        }
      }
      const fk = 1 - smooth(0.25, 0.8, water);
      for (let i = 0; i < 5; i++) {
        const p = v.project([x - 0.3 + i * 0.15, (i % 2) * 0.1, 0.18]);
        if (p) flame(ctx, p[0], p[1], 0.7 * K(v, p), t, fk * (0.75 + 0.35 * Math.sin(i * 1.3)), 30 + i);
      }
      // 水桶和水
      if (water > 0.01) {
        const bk = v.project([x - 1.15, -0.3, 1.25]);
        if (bk) {
          const k = K(v, bk);
          ctx.save();
          ctx.translate(bk[0], bk[1]);
          ctx.rotate(0.9 * smooth(0, 0.25, water));
          // 水桶：桶身、桶口、提把
          const gb = ctx.createLinearGradient(-0.26 * k, 0, 0.26 * k, 0);
          gb.addColorStop(0, "#5f7486");
          gb.addColorStop(0.4, "#a9bccb");
          gb.addColorStop(1, "#56697a");
          ctx.fillStyle = gb;
          ctx.beginPath();
          ctx.moveTo(-0.28 * k, -0.3 * k);
          ctx.lineTo(0.28 * k, -0.3 * k);
          ctx.lineTo(0.21 * k, 0.2 * k);
          ctx.lineTo(-0.21 * k, 0.2 * k);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#3f78b8";
          ctx.beginPath();
          ctx.ellipse(0, -0.3 * k, 0.28 * k, 0.07 * k, 0, 0, 6.283);
          ctx.fill();
          ctx.strokeStyle = "#47596a";
          ctx.lineWidth = Math.max(2, 0.03 * k);
          ctx.beginPath();
          ctx.ellipse(0, -0.3 * k, 0.28 * k, 0.07 * k, 0, 0, 6.283);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, -0.3 * k, 0.3 * k, Math.PI * 1.05, Math.PI * 1.95);
          ctx.stroke();
          ctx.restore();
          const tgt = v.project([x, 0, 0.3]);
          const fl = smooth(0.15, 0.3, water) * (1 - smooth(0.8, 1, water));
          if (tgt && fl > 0.01) {
            ctx.strokeStyle = `rgba(80,150,220,${0.8 * fl})`;
            ctx.lineWidth = Math.max(4, 0.09 * k);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(bk[0] + 0.2 * k, bk[1] - 0.15 * k);
            ctx.quadraticCurveTo(lerp(bk[0], tgt[0], 0.6), bk[1] - 0.3 * k, tgt[0], tgt[1]);
            ctx.stroke();
          }
        }
        // 水蒸氣
        const sp = v.project([x, 0, 0.5]);
        const sa = smooth(0.3, 0.6, water) * (1 - smooth(0.85, 1, water) * 0.5);
        if (sp && sa > 0.01) {
          const k = K(v, sp);
          for (let i = 0; i < 6; i++) {
            const ph = (t * 0.5 + i / 6) % 1;
            ctx.fillStyle = `rgba(255,255,255,${0.55 * sa * (1 - ph)})`;
            ctx.beginPath();
            ctx.arc(sp[0] + Math.sin(i * 2 + t) * 0.3 * k, sp[1] - ph * 1.2 * k, (0.12 + ph * 0.25) * k, 0, 6.283);
            ctx.fill();
          }
        }
        const th = v.project([x + 1.4, 0, 0.3]);
        if (th)
          thermo(ctx, th[0], th[1], 1.5 * K(v, th), lerp(560, 120, smooth(0.3, 0.9, water)), [[IGNITE_COAL, `木頭、木炭的燃點`, "#7a4a2a"]], smooth(0.1, 0.3, water));
      }
      ctx.restore();
    }
    // 5. 小小的燃燒三角形（滅火時拿掉哪一邊）
    function triIcon(ctx, st, info) {
      const a = st.triIcon || 0;
      if (a < 0.01) return;
      const off = Math.round(st.triOff || 0); // 1 可燃物、2 助燃物、3 燃點
      const { w, h } = info;
      const S = 92 * UI,
        cx = w - S - 40 * UI,
        cy = h * 0.3;
      const P = [
        [cx - S / 2, cy + S * 0.29],
        [cx + S / 2, cy + S * 0.29],
        [cx, cy - S * 0.58],
      ];
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = "rgba(255,253,248,.92)";
      rrect(ctx, cx - S * 0.95, cy - S * 0.95, S * 1.9, S * 1.75, 10 * UI);
      ctx.fill();
      [
        [P[0], P[1]],
        [P[1], P[2]],
        [P[2], P[0]],
      ].forEach(([p, q], i) => {
        const gone = off === i + 1;
        ctx.strokeStyle = gone ? "rgba(16,48,44,.18)" : rgb(TRI[i][2]);
        ctx.setLineDash(gone ? [6 * UI, 6 * UI] : []);
        ctx.lineWidth = 7 * UI;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
        ctx.stroke();
      });
      ctx.setLineDash([]);
      if (off) label(ctx, cx, cy + S * 0.58, `拿掉「${TRI[off - 1][0]}」`, 15 * UI, rgb(TRI[off - 1][2]), { bold: true });
      ctx.restore();
    }
    // 6a. 三支試管和鋼絲絨
    function wool(ctx, x, y, r, rust, t, seed) {
      const rr = rng("wool" + seed);
      const col = mix(STEEL, RUST, clamp(rust));
      ctx.strokeStyle = rgb(col);
      ctx.lineWidth = Math.max(1, r * 0.06);
      ctx.beginPath();
      for (let i = 0; i < 22; i++) {
        const a = rr() * 6.283,
          b = rr() * 6.283;
        ctx.moveTo(x + Math.cos(a) * r * rr(), y + Math.sin(a) * r * 0.8 * rr());
        ctx.quadraticCurveTo(x + (rr() - 0.5) * r * 2, y + (rr() - 0.5) * r * 1.6, x + Math.cos(b) * r * rr(), y + Math.sin(b) * r * 0.8 * rr());
      }
      ctx.stroke();
      if (rust > 0.2) {
        ctx.fillStyle = rgb(RUST, 0.8 * rust);
        for (let i = 0; i < 10 * rust; i++) {
          ctx.beginPath();
          ctx.arc(x + (rr() - 0.5) * r * 1.6, y + (rr() - 0.5) * r * 1.2, r * 0.07, 0, 6.283);
          ctx.fill();
        }
      }
    }
    function tubesStation(ctx, v, st, info) {
      const on = st.tubes || 0;
      if (on < 0.01) return;
      const x = AT.tubes,
        t = info.t;
      const days = st.days || 0;
      const p7 = clamp(days / 7);
      const rusts = [0.04 * p7, 0.62 * p7, Math.min(1, 1.12 * p7)];
      const names = ["不滴水", "滴水", "滴醋（酸性）"];
      ctx.save();
      ctx.globalAlpha *= on;
      // 試管架
      const r0 = v.project([x - 1.4, 0, 0.5]),
        r1 = v.project([x + 1.4, 0, 0.5]);
      if (r0 && r1) {
        ctx.strokeStyle = "#a07a50";
        ctx.lineWidth = Math.max(4, 0.12 * K(v, r0));
        ctx.beginPath();
        ctx.moveTo(r0[0], r0[1]);
        ctx.lineTo(r1[0], r1[1]);
        ctx.stroke();
      }
      [-1, 0, 1].forEach((d, i) => {
        const tx = x + d * 1.0;
        shadowAt(ctx, v, tx, 0, 0.25);
        // 液體（滴水、滴醋）
        const j = glass(ctx, v, tx, 0, 0.05, 0.2, 1.25, { water: i === 0 ? 0 : 0.12 });
        const wp = v.project([tx, 0, 0.32]);
        if (wp) wool(ctx, wp[0], wp[1], 0.17 * K(v, wp), rusts[i], t, i);
        const lb = v.project([tx, -0.3, 0]);
        if (lb) tag(ctx, lb[0], lb[1] + 18 * UI, names[i], 15 * UI, { color: i === 2 ? "#ad3b1a" : "#10302c" });
      });
      if (days > 0.05) {
        const top = info.h > info.w ? v.project([x, 0, 1.75]) : v.project([x - 1.85, 0, 1.15]);
        if (top) tag(ctx, top[0], top[1], `第 ${Math.min(7, Math.floor(days + 0.001))} 天`, 17 * UI, { bg: "#174d47", color: "#fffdf8", line: "rgba(0,0,0,0)" });
      }
      ctx.restore();
    }
    // 6b. 倒插在水裡的瓶子：生鏽用掉氧氣，水面上升約 1/5
    function dishStation(ctx, v, st, info) {
      const on = st.dish || 0;
      if (on < 0.01) return;
      const x = AT.dish,
        t = info.t;
      const rise = st.rise || 0;
      ctx.save();
      ctx.globalAlpha *= on;
      shadowAt(ctx, v, x, 0, 1.0);
      glass(ctx, v, x, 0, 0, 0.95, 0.35, { water: 0.25 });
      const H = 2.2,
        z0 = 0.08;
      const level = z0 + 0.17 + rise * (H * 0.2);
      const j = glass(ctx, v, x, 0, z0, 0.42, H, { mouthDown: true, water: level - z0 });
      const wp = v.project([x, 0, z0 + H - 0.3]);
      if (wp) wool(ctx, wp[0], wp[1], 0.24 * K(v, wp), 0.15 + 0.75 * rise, t, 7);
      // 1/5 的記號
      if (rise > 0.6) {
        const a = v.project([x + 0.6, 0, z0 + 0.17]),
          b = v.project([x + 0.6, 0, z0 + 0.17 + H * 0.2]);
        if (a && b) {
          const al = smooth(0.6, 0.9, rise);
          ctx.strokeStyle = `rgba(210,82,46,${al})`;
          ctx.lineWidth = 2 * UI;
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(a[0] + 8 * UI, a[1]);
          ctx.lineTo(b[0] + 8 * UI, b[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
          label(ctx, b[0] + 14 * UI, (a[1] + b[1]) / 2, "上升約 1/5", 16 * UI, `rgba(173,59,26,${al})`, { align: "left", bold: true });
          label(ctx, b[0] + 14 * UI, (a[1] + b[1]) / 2 + 20 * UI, "（氧氣約占空氣的 1/5）", 13 * UI, `rgba(52,80,75,${al})`, { align: "left" });
        }
      }
      const lb = v.project([x, -1.0, 0]);
      if (lb) tag(ctx, lb[0], lb[1] + 18 * UI, "溼的鋼絲絨", 15 * UI);
      ctx.restore();
    }
    // 7a. 鐵欄杆：油漆是保護膜，剝落的地方會生鏽
    function fenceStation(ctx, v, st, info) {
      const on = st.fence || 0;
      if (on < 0.01) return;
      const x = AT.fence,
        t = info.t;
      const chip = st.chipRust || 0;
      ctx.save();
      ctx.globalAlpha *= on;
      const paint = [47, 93, 80];
      const bars = [-0.9, 0, 0.9];
      // 橫桿
      for (const z of [0.5, 2.3]) {
        const a = v.project([x - 1.3, 0, z]),
          b = v.project([x + 1.3, 0, z]);
        if (a && b) {
          ctx.strokeStyle = rgb(paint);
          ctx.lineWidth = Math.max(5, 0.13 * K(v, a));
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
      }
      for (const bx of bars) {
        const a = v.project([x + bx, 0, 0]),
          b = v.project([x + bx, 0, 2.8]);
        if (!a || !b) continue;
        const k = K(v, a);
        ctx.strokeStyle = rgb(paint);
        ctx.lineWidth = Math.max(6, 0.18 * k);
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
        // 尖頭
        ctx.fillStyle = rgb(paint);
        ctx.beginPath();
        ctx.moveTo(b[0] - 0.13 * k, b[1]);
        ctx.lineTo(b[0] + 0.13 * k, b[1]);
        ctx.lineTo(b[0], b[1] - 0.3 * k);
        ctx.closePath();
        ctx.fill();
        // 中間那根的剝落處
        if (bx === 0) {
          const c = v.project([x, -0.05, 1.45]);
          if (c) {
            ctx.fillStyle = rgb(mix(STEEL, RUST, chip));
            ctx.beginPath();
            ctx.ellipse(c[0], c[1], 0.1 * k, (0.16 + 0.22 * chip) * k, 0, 0, 6.283);
            ctx.fill();
            if (chip > 0.3) {
              ctx.fillStyle = rgb(RUST, 0.5 * chip);
              ctx.beginPath();
              ctx.ellipse(c[0], c[1] + 0.35 * chip * k, 0.05 * k, 0.4 * chip * k, 0, 0, 6.283);
              ctx.fill();
            }
            tag(ctx, c[0] + 0.85 * k, c[1], chip > 0.5 ? "剝落的地方生鏽了" : "油漆剝落", 15 * UI, { color: chip > 0.5 ? "#ad3b1a" : "#10302c" });
          }
        }
      }
      // 雨
      const rain = st.rain || 0;
      if (rain > 0.01 && !info.reduced) {
        ctx.strokeStyle = `rgba(80,140,210,${0.55 * rain})`;
        ctx.lineWidth = 1.6 * UI;
        for (const d of DROPS) {
          const ph = (t * d.sp + d.ph) % 1;
          const z = lerp(3.4, 0.2, ph);
          const a = v.project([x + d.x, d.y, z]),
            b = v.project([x + d.x, d.y, z - 0.18]);
          if (a && b) {
            ctx.beginPath();
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            ctx.stroke();
          }
        }
      }
      const lb = v.project([x - 0.9, -0.4, 2.6]);
      if (lb && (st.coatLabel || 0) > 0.01) tag(ctx, lb[0] - 70 * UI, lb[1], "油漆：一層保護膜", 15 * UI, { a: st.coatLabel });
      ctx.restore();
    }
    // 7b. 防鏽的方法（五個小站）
    function shieldStation(ctx, v, st, info) {
      const on = st.shield || 0;
      if (on < 0.01) return;
      const t = info.t;
      SHIELDS.forEach(([name, sub], i) => {
        const a = smooth(i / 5, i / 5 + 0.18, on);
        if (a < 0.01) return;
        const x = AT.shield + i * 1.7;
        const p = v.project([x, 0, 0.55]),
          b = v.project([x, 0, 0]);
        if (!p || !b) return;
        const k = K(v, p);
        ctx.save();
        ctx.globalAlpha *= a;
        shadowAt(ctx, v, x, 0, 0.5);
        solidCyl(ctx, v, x, 0, 0, 0.5, 0.18, [236, 226, 204], { topLight: 0.3 });
        const s = 0.6 * k;
        ctx.translate(p[0], p[1] - 0.1 * k);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (i === 0) {
          // 毛巾擦乾鐵件
          ctx.fillStyle = "#8a9096";
          ctx.fillRect(-s * 0.7, -s * 0.15, s * 1.4, s * 0.3);
          ctx.fillStyle = "#e9a3a0";
          ctx.save();
          ctx.translate(Math.sin(t * 3) * s * 0.3, -s * 0.35);
          ctx.fillRect(-s * 0.35, -s * 0.25, s * 0.7, s * 0.5);
          ctx.restore();
        } else if (i === 1) {
          // 油罐
          ctx.fillStyle = "#c48a2c";
          ctx.fillRect(-s * 0.3, -s * 0.5, s * 0.6, s * 0.7);
          ctx.strokeStyle = "#c48a2c";
          ctx.lineWidth = s * 0.1;
          ctx.beginPath();
          ctx.moveTo(s * 0.3, -s * 0.4);
          ctx.lineTo(s * 0.75, -s * 0.75);
          ctx.stroke();
          ctx.fillStyle = "rgba(220,180,60,.9)";
          ctx.beginPath();
          ctx.arc(s * 0.8, -s * 0.55 + ((t * 0.8) % 1) * s * 0.4, s * 0.06, 0, 6.283);
          ctx.fill();
        } else if (i === 2) {
          // 刷子和油漆
          ctx.fillStyle = "#8a9096";
          ctx.fillRect(-s * 0.7, -s * 0.1, s * 1.4, s * 0.28);
          ctx.fillStyle = "#2f5d50";
          ctx.fillRect(-s * 0.7, -s * 0.1, s * 1.4 * (0.4 + 0.6 * ((t * 0.3) % 1)), s * 0.28);
          ctx.fillStyle = "#7a5636";
          ctx.fillRect(-s * 0.08, -s * 0.85, s * 0.16, s * 0.5);
          ctx.fillStyle = "#2f5d50";
          ctx.fillRect(-s * 0.18, -s * 0.4, s * 0.36, s * 0.25);
        } else if (i === 3) {
          // 鍍了一層的鑰匙
          ctx.strokeStyle = "#d9c06a";
          ctx.lineWidth = s * 0.14;
          ctx.beginPath();
          ctx.arc(-s * 0.35, -s * 0.2, s * 0.22, 0, 6.283);
          ctx.moveTo(-s * 0.13, -s * 0.2);
          ctx.lineTo(s * 0.6, -s * 0.2);
          ctx.moveTo(s * 0.4, -s * 0.2);
          ctx.lineTo(s * 0.4, s * 0.0);
          ctx.moveTo(s * 0.55, -s * 0.2);
          ctx.lineTo(s * 0.55, -s * 0.05);
          ctx.stroke();
          ctx.strokeStyle = "rgba(255,255,255,.8)";
          ctx.lineWidth = s * 0.04;
          ctx.beginPath();
          ctx.moveTo(-s * 0.05, -s * 0.25);
          ctx.lineTo(s * 0.5, -s * 0.25);
          ctx.stroke();
        } else {
          // 不鏽鋼湯匙
          const gr = ctx.createLinearGradient(-s * 0.4, 0, s * 0.4, 0);
          gr.addColorStop(0, "#9aa3ab");
          gr.addColorStop(0.5, "#f4f6f8");
          gr.addColorStop(1, "#8a939b");
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.ellipse(0, -s * 0.55, s * 0.24, s * 0.32, 0, 0, 6.283);
          ctx.fill();
          ctx.fillRect(-s * 0.05, -s * 0.3, s * 0.1, s * 0.55);
        }
        ctx.restore();
        tag(ctx, b[0], b[1] + 22 * UI, name, 16 * UI, { a });
        label(ctx, b[0], b[1] + 46 * UI, sub, 13 * UI, `rgba(52,80,75,${a})`);
      });
    }
    // 8. 天平：鋼絲絨燒過變重
    function balanceStation(ctx, v, st, info) {
      const on = st.balance || 0;
      if (on < 0.01) return;
      const x = AT.balance,
        t = info.t;
      const ign = st.ignite || 0;
      const tilt = (st.tilt || 0) * 9 * D2R;
      ctx.save();
      ctx.globalAlpha *= on;
      shadowAt(ctx, v, x, 0, 0.9);
      solidCyl(ctx, v, x, 0, 0, 0.55, 0.14, [120, 110, 100], { topLight: 0.2 });
      const base = v.project([x, 0, 0.14]),
        top = v.project([x, 0, 1.9]);
      if (!base || !top) return void ctx.restore();
      const k = K(v, top);
      ctx.strokeStyle = "#6a625a";
      ctx.lineWidth = Math.max(4, 0.09 * k);
      ctx.beginPath();
      ctx.moveTo(base[0], base[1]);
      ctx.lineTo(top[0], top[1]);
      ctx.stroke();
      // 橫桿（左邊往下）
      const arm = 1.4;
      const L0 = [x - Math.cos(tilt) * arm, 0, 1.9 - Math.sin(tilt) * arm],
        R0 = [x + Math.cos(tilt) * arm, 0, 1.9 + Math.sin(tilt) * arm];
      const lp = v.project(L0),
        rp = v.project(R0);
      if (lp && rp) {
        ctx.strokeStyle = "#4e4741";
        ctx.lineWidth = Math.max(4, 0.08 * k);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(lp[0], lp[1]);
        ctx.lineTo(rp[0], rp[1]);
        ctx.stroke();
      }
      for (const [P0, left] of [
        [L0, true],
        [R0, false],
      ]) {
        const hang = v.project(P0),
          pan = v.project([P0[0], 0, P0[2] - 0.9]);
        if (!hang || !pan) continue;
        const kk = K(v, pan);
        ctx.strokeStyle = "rgba(78,71,65,.8)";
        ctx.lineWidth = 1.5 * UI;
        ctx.beginPath();
        ctx.moveTo(hang[0], hang[1]);
        ctx.lineTo(pan[0] - 0.4 * kk, pan[1]);
        ctx.moveTo(hang[0], hang[1]);
        ctx.lineTo(pan[0] + 0.4 * kk, pan[1]);
        ctx.stroke();
        ctx.fillStyle = "#8b8178";
        ctx.beginPath();
        ctx.ellipse(pan[0], pan[1], 0.5 * kk, 0.12 * kk, 0, 0, 6.283);
        ctx.fill();
        const burnt = left ? smooth(0.2, 0.7, ign) : 0;
        // 鋼絲絨：燒過變成深色
        const rr = rng(left ? "bwL" : "bwR");
        ctx.strokeStyle = rgb(mix(STEEL, [40, 42, 52], burnt));
        ctx.lineWidth = Math.max(1, 0.012 * kk);
        ctx.beginPath();
        for (let i = 0; i < 26; i++) {
          const a1 = rr() * 6.283;
          ctx.moveTo(pan[0] + Math.cos(a1) * 0.28 * kk * rr(), pan[1] - 0.12 * kk - Math.abs(Math.sin(a1)) * 0.18 * kk * rr());
          ctx.quadraticCurveTo(pan[0] + (rr() - 0.5) * 0.6 * kk, pan[1] - 0.25 * kk * rr(), pan[0] + (rr() - 0.5) * 0.5 * kk, pan[1] - 0.1 * kk);
        }
        ctx.stroke();
        if (left && ign > 0.02 && ign < 0.85) {
          const fa = Math.sin(clamp(ign / 0.85) * Math.PI);
          for (const s of SPARKS) {
            const ph = (t * 1.8 + s.ph) % 1;
            const d = ph * s.s * 0.6 * kk;
            ctx.fillStyle = `rgba(255,${150 + Math.round(s.up * 90)},60,${(1 - ph) * fa})`;
            ctx.fillRect(pan[0] + Math.cos(s.a) * d, pan[1] - 0.2 * kk - Math.abs(Math.sin(s.a)) * d, 2.4 * UI, 2.4 * UI);
          }
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const gr = ctx.createRadialGradient(pan[0], pan[1] - 0.15 * kk, 0, pan[0], pan[1] - 0.15 * kk, 0.5 * kk);
          gr.addColorStop(0, `rgba(255,170,70,${0.6 * fa})`);
          gr.addColorStop(1, "rgba(255,120,40,0)");
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.arc(pan[0], pan[1] - 0.15 * kk, 0.5 * kk, 0, 6.283);
          ctx.fill();
          ctx.restore();
        }
        if ((st.tilt || 0) > 0.8) tag(ctx, pan[0], pan[1] + 30 * UI, left ? "燒過的：變重" : "沒燒的", 15 * UI, { a: smooth(0.8, 1, st.tilt), color: left ? "#ad3b1a" : "#10302c" });
      }
      ctx.restore();
    }
    // 8b. 燃燒和生鏽的比較
    function compareCard(ctx, st, info, v) {
      const a = st.compare || 0;
      if (a < 0.01) return;
      const { w, h } = info;
      const cw = Math.min(w * 0.44, 540 * UI),
        x0 = Math.max(24 * UI, v.cx - cw - Math.min(w * 0.04, 50 * UI)),
        y0 = h * 0.24;
      const rows = [
        ["", "燃燒", "生鏽"],
        ["和氧氣作用", "會", "會"],
        ["速度", "很快", "很慢"],
        ["發光、發熱", "明顯", "不明顯"],
        ["火焰", "有", "沒有"],
      ];
      const rh = 40 * UI;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = "rgba(255,253,248,.96)";
      ctx.strokeStyle = "rgba(16,48,44,.2)";
      ctx.lineWidth = 1.2 * UI;
      rrect(ctx, x0, y0, cw, rh * rows.length + 16 * UI, 10 * UI);
      ctx.fill();
      ctx.stroke();
      rows.forEach((r, i) => {
        const yy = y0 + 8 * UI + rh * (i + 0.5);
        const show = smooth(i / rows.length, i / rows.length + 0.25, a);
        ctx.globalAlpha = a * show;
        if (i === 1) {
          ctx.fillStyle = "rgba(245,200,76,.25)";
          ctx.fillRect(x0 + 6 * UI, yy - rh / 2, cw - 12 * UI, rh);
        }
        label(ctx, x0 + cw * 0.06, yy, r[0], 16 * UI, "#34504b", { align: "left", halo: false, bold: true });
        label(ctx, x0 + cw * 0.58, yy, r[1], 17 * UI, i === 0 ? "#d2522e" : "#10302c", { bold: i === 0 || i === 1, halo: false });
        label(ctx, x0 + cw * 0.84, yy, r[2], 17 * UI, i === 0 ? rgb(RUST) : "#10302c", { bold: i === 0 || i === 1, halo: false });
      });
      ctx.restore();
    }

    // ---------- 一格 ----------
    function draw(ctx, st, v, info) {
      if (info.w < 2) return;
      UI = info.ui || Math.min(info.w, info.h) / 720;
      ctx.globalAlpha = 1;
      backdrop(ctx, v, st, info);
      table(ctx, v, st);
      const dim = st.dim || 0;
      if (dim > 0.01) {
        ctx.fillStyle = `rgba(20,14,10,${dim})`;
        ctx.fillRect(0, 0, info.w, info.h);
      }
      // 只畫鏡頭附近的站
      const near = (x) => Math.abs(x - v.cam.px) < 26;
      if (near(AT.air)) airStation(ctx, v, st, info);
      if (near(AT.candleB)) candleStation(ctx, v, st, info);
      if (near(AT.grill)) grillStation(ctx, v, st, info);
      if (near(AT.incense)) incenseStation(ctx, v, st, info);
      if (near(AT.triangle)) triangle(ctx, v, st, info);
      if (near(AT.paper)) paperStation(ctx, v, st, info);
      if (near(AT.forest)) forestStation(ctx, v, st, info);
      if (near(AT.pan)) panStation(ctx, v, st, info);
      if (near(AT.campfire)) campfireStation(ctx, v, st, info);
      if (near(AT.tubes)) tubesStation(ctx, v, st, info);
      if (near(AT.dish)) dishStation(ctx, v, st, info);
      if (near(AT.fence)) fenceStation(ctx, v, st, info);
      if (near(AT.shield + 3)) shieldStation(ctx, v, st, info);
      if (near(AT.balance)) balanceStation(ctx, v, st, info);
      triIcon(ctx, st, info);
      compareCard(ctx, st, info, v);
      ctx.globalAlpha = 1;
    }
    function place(st) {
      return st.where || "實驗桌";
    }
    return { draw, place, destroy() {} };
  }

  // ---------- 給拖拖看用的說明 ----------
  const readJar = (st) => {
    const s = st.jarSize || 1;
    if (s < 0.85) return "小瓶子：裡面的氧氣少，蠟燭很快就熄滅";
    if (s > 1.15) return "大瓶子：裡面的氧氣多，蠟燭燒得比較久";
    return "中瓶子：蠟燭燒的時間介於大、小瓶子中間";
  };
  const readDays = (st) => {
    const d = Math.min(7, Math.floor((st.days || 0) + 0.001));
    if (d === 0) return "第 0 天：三支的鋼絲絨都還是銀灰色";
    if (d <= 2) return `第 ${d} 天：滴醋的已經開始變紅褐色，滴水的也慢慢生鏽`;
    return `第 ${d} 天：不滴水的幾乎沒變；滴水的生鏽了；滴醋的鏽得最厲害`;
  };

  // ---------- 片子 ----------
  const CAM = (x, o = {}) => ({ px: x, py: 0, pz: 1.0, dist: 8, az: 180, el: 12, fov: 38, ...o });
  const OFF = (keys, to = 0.2) => Object.fromEntries(keys.map((k) => [k, [0, to]]));
  const film = {
    id: "burn",
    world: "lab",
    title: "燃燒與生鏽",
    sub: "一鏡到底：一張實驗桌上的八個實驗",
    minutes: 8,
    match: /燃燒與生鏽/,
    credits: ["數字照課本：空氣中氮氣約 78%、氧氣約 21%；燃點：紙約 230°C、木炭約 350°C", "用火的實驗一定要有大人在旁邊"],
    endLine: "燃燒和生鏽，都是物質和氧氣的故事。點一下，回去再看任何一個實驗",
    kinds: { airParts: "air", roleM: "candle", roleR: "candle", fairDesign: "candle", ignition: "triangle", fireTriangle: "out", rustPair: "rust", rustproof: "protect" },
    start: {
      state: { where: "實驗桌", grid: 0, gridText: 0, lit: 0, cover: 0, burn: 0, fair: 0, loop: 0, jarSize: 1, fan: 0, incense: 0, dip: 0, flare: 0, tri1: 0, tri2: 0, tri3: 0, paper: 0, lamp: 0, temp: 25, forest: 0, forestFire: 0, pan: 0, lid: 0, splash: 0, campfire: 0, water: 0, triIcon: 0, triOff: 0, tubes: 0, days: 0, dish: 0, rise: 0, fence: 0, rain: 0, chipRust: 0, coatLabel: 0, shield: 0, balance: 0, ignite: 0, tilt: 0, compare: 0, dim: 0 },
      cam: CAM(-30, { dist: 26, el: 20, pz: 0.6, fov: 40 }),
    },
    end: { state: { dim: 0 }, cam: CAM(8, { dist: 60, el: 24, pz: 0.5, fov: 40 }) },
    scenes: [
      {
        id: "air",
        title: "空氣裡有什麼",
        recapTitle: "空氣的成分",
        concepts: ["空氣是由哪些氣體組成的？"],
        beats: [
          { kind: "move", dur: 7, cam: CAM(AT.air + 1.6, { pz: 1.3, dist: 9 }), state: { where: "實驗 1・空氣的成分" }, headline: "一瓶空氣", caption: "瓶子裡裝滿了空氣。空氣看不見，它是由好幾種氣體混合而成的。" },
          {
            kind: "predict",
            ask: {
              q: "空氣中最多的是哪一種氣體？",
              options: [
                { t: "氮氣", ok: true },
                { t: "氧氣", why: "氧氣大約占 21%，比氮氣少很多。" },
                { t: "二氧化碳", why: "二氧化碳很少，只是「其他氣體」約 1% 的一部分。" },
              ],
              because: "空氣中最多的是氮氣，約占 78%。",
            },
          },
          {
            kind: "reveal",
            dur: 10,
            cam: CAM(AT.air + 2.6, { pz: 1.3, dist: 9.5 }),
            state: { grid: 1, gridText: 1 },
            timing: { grid: [0.04, 0.62], gridText: [0.62, 0.85] },
            headline: "100 格空氣",
            caption: "把空氣分成 100 格：氮氣約 78 格、氧氣約 21 格、其他氣體約 1 格。",
          },
          { kind: "recap", recap: { title: "空氣的成分", points: ["空氣是好幾種氣體混合而成", "氮氣約 78%，是最多的", "氧氣約 21%，會幫助燃燒", "其他氣體約 1%"] } },
        ],
      },
      {
        id: "candle",
        title: "罩住的蠟燭",
        recapTitle: "罩住的蠟燭先熄滅",
        concepts: ["為什麼蓋住蠟燭，火會熄滅？", "如何設計公平的科學實驗？", "空氣流通為什麼會影響火勢？"],
        beats: [
          {
            kind: "move",
            dur: 9,
            cam: CAM((AT.candleA + AT.candleB) / 2, { pz: 1.0, dist: 7.2, el: 10 }),
            state: { where: "實驗 2・罩住的蠟燭", grid: 0, gridText: 0, lit: 1, cover: 1 },
            timing: { grid: [0, 0.15], gridText: [0, 0.15], lit: [0.4, 0.55], cover: [0.68, 0.98] },
            headline: "兩支蠟燭",
            caption: "點燃兩支一樣的蠟燭，再用玻璃瓶罩住其中一支。",
          },
          {
            kind: "predict",
            ask: {
              q: "被瓶子罩住的蠟燭會怎樣？",
              options: [
                { t: "比較快熄滅", ok: true },
                { t: "燒得比較久", why: "瓶子裡的氧氣用完了，火就沒辦法繼續燒。" },
                { t: "和另一支一樣", why: "瓶子擋住新鮮空氣，罩住的那支會先熄滅。" },
              ],
              because: "燃燒需要氧氣；瓶子裡的氧氣用完，火就熄了。",
            },
          },
          {
            kind: "reveal",
            dur: 11,
            state: { burn: 1 },
            timing: { burn: [0.05, 0.85] },
            headline: "先熄滅",
            caption: "罩住的蠟燭用掉瓶子裡的氧氣，又沒有新鮮空氣進來，所以先熄滅。",
          },
          {
            kind: "move",
            dur: 9,
            cam: CAM((AT.candleA + AT.candleB) / 2 + 1.2, { pz: 1.1, dist: 8.2, el: 10 }),
            state: { fair: 1 },
            timing: { fair: [0.08, 0.6] },
            headline: "公平的實驗",
            caption: "公平的實驗一次只改變一個條件：這裡只改變「有沒有罩住」，其他都相同。",
          },
          {
            kind: "explore",
            state: { fair: 0, loop: 1, jarSize: 1 },
            control: { key: "jarSize", min: 0.6, max: 1.4, step: 0.01, label: "拖拖看：瓶子的大小（其他條件都一樣）", readout: readJar },
            caption: "這次的操縱變因是「瓶子的大小」，應變變因是「燒多久」。",
          },
          {
            kind: "move",
            dur: 9,
            cam: CAM(AT.grill, { pz: 0.8, dist: 7.5, el: 16 }),
            state: { loop: 0, fan: 1 },
            timing: { fan: [0.35, 0.8] },
            headline: "搧風",
            caption: "烤肉時搧風，讓空氣流通、送來更多氧氣，木炭會燒得更旺。",
          },
          { kind: "recap", recap: { title: "罩住的蠟燭先熄滅", points: ["燃燒會用掉氧氣", "罩住的蠟燭得不到新鮮空氣", "公平的實驗一次只改變一個條件", "空氣流通，火會燒得更旺"] } },
        ],
      },
      {
        id: "oxygen",
        title: "氧氣會助燃",
        recapTitle: "氧氣會幫助燃燒",
        concepts: ["為什麼燃燒需要氧氣？", "如何證明氧氣能幫助燃燒？"],
        beats: [
          {
            kind: "move",
            dur: 8,
            cam: CAM(AT.incense, { pz: 1.3, dist: 8, el: 10 }),
            state: { where: "實驗 3・氧氣會助燃", fan: 0, incense: 1 },
            timing: { fan: [0, 0.2], incense: [0.5, 0.8] },
            headline: "快熄的線香",
            caption: "一支快要熄滅的線香，只剩一點點紅光。右邊的瓶子裡裝滿了氧氣。",
          },
          {
            kind: "predict",
            ask: {
              q: "把線香放進裝滿氧氣的瓶子，會怎樣？",
              options: [
                { t: "燒得更旺", ok: true },
                { t: "馬上熄滅", why: "氧氣會幫助燃燒，線香反而燒得更旺。" },
                { t: "沒有變化", why: "瓶子裡的氧氣比空氣多，線香會燒得更旺。" },
              ],
              because: "氧氣是助燃物，能幫助燃燒。",
            },
          },
          {
            kind: "reveal",
            dur: 9,
            state: { dip: 1, flare: 1 },
            timing: { dip: [0.05, 0.4], flare: [0.38, 0.6] },
            headline: "更旺了",
            caption: "線香在氧氣裡燒得更旺，甚至冒出火焰。氧氣能幫助燃燒，叫做助燃物。",
          },
          { kind: "recap", recap: { title: "氧氣會幫助燃燒", points: ["氧氣是助燃物", "氧氣多，燃燒更旺", "線香放進氧氣瓶，會燒得更旺"] } },
        ],
      },
      {
        id: "triangle",
        title: "燃燒三要素",
        recapTitle: "燃燒三要素",
        concepts: ["燃燒三要素是什麼？", "什麼是燃點？"],
        beats: [
          {
            kind: "move",
            dur: 9,
            cam: CAM(AT.triangle, { pz: 1.5, dist: 10, el: 8 }),
            state: { where: "實驗 4・燃燒三要素", incense: 0, dip: 0, flare: 0, tri1: 1, tri2: 1, tri3: 1 },
            timing: { incense: [0, 0.2], tri1: [0.3, 0.5], tri2: [0.5, 0.7], tri3: [0.7, 0.9] },
            headline: "燃燒三要素",
            caption: "燃燒要同時有三樣：可燃物、助燃物（氧氣），而且溫度要達到燃點。",
          },
          {
            kind: "move",
            dur: 7,
            cam: CAM(AT.paper + 0.6, { pz: 1.1, dist: 7, el: 10 }),
            state: { paper: 1 },
            timing: { paper: [0.3, 0.6] },
            headline: "一張紙",
            caption: "桌上的紙一直碰到空氣，卻不會自己燒起來。",
          },
          {
            kind: "predict",
            ask: {
              q: "紙碰到空氣，為什麼不會自己燒起來？",
              options: [
                { t: "溫度沒有達到燃點", ok: true },
                { t: "旁邊沒有氧氣", why: "紙的周圍有空氣，空氣裡有氧氣。" },
                { t: "紙不會燃燒", why: "紙是可燃物，溫度夠高就會燃燒。" },
              ],
              because: "溫度要達到燃點，才會開始燃燒。",
            },
          },
          {
            kind: "reveal",
            dur: 11,
            state: { lamp: 1, temp: 300 },
            timing: { lamp: [0, 0.12], temp: [0.15, 0.75] },
            headline: "達到燃點",
            caption: "用酒精燈加熱，溫度到了紙的燃點（約 230°C），紙就燒起來了。木炭的燃點約 350°C。",
          },
          { kind: "recap", recap: { title: "燃燒三要素", points: ["可燃物：會燒的東西", "助燃物：氧氣", "達到燃點：溫度夠高", "燃點：開始燃燒的溫度"] } },
        ],
      },
      {
        id: "out",
        title: "滅火的方法",
        recapTitle: "滅火：破壞一個要素",
        concepts: ["如何移除可燃物來滅火？", "如何隔絕氧氣來滅火？", "為什麼降低溫度可以滅火？", "油鍋起火為什麼不能用水？"],
        beats: [
          {
            kind: "move",
            dur: 10,
            cam: CAM(AT.forest, { pz: 0.6, dist: 7.5, el: 26 }),
            state: { where: "實驗 5・滅火的方法", paper: 0, lamp: 0, temp: 25, tri1: 0, tri2: 0, tri3: 0, forest: 1, forestFire: 1, triIcon: 1, triOff: 1 },
            timing: { ...OFF(["paper", "lamp", "tri1", "tri2", "tri3"]), forest: [0.25, 0.45], forestFire: [0.45, 0.95], triIcon: [0.5, 0.7] },
            headline: "移除可燃物",
            caption: "在森林裡做防火線，把那裡的樹木和雜草移走，火燒到這裡就停了。",
          },
          {
            kind: "move",
            dur: 9,
            cam: CAM(AT.pan + 0.3, { pz: 0.7, dist: 6.2, el: 20 }),
            state: { pan: 1, lid: 1, triOff: 2 },
            timing: { pan: [0.2, 0.4], lid: [0.5, 0.72] },
            headline: "隔絕氧氣",
            caption: "小型油鍋起火時，大人可以蓋上合適的鍋蓋，隔絕氧氣，火就熄了。",
          },
          {
            kind: "move",
            dur: 9,
            cam: CAM(AT.campfire + 0.3, { pz: 0.8, dist: 7, el: 16 }),
            state: { campfire: 1, water: 1, triOff: 3 },
            timing: { campfire: [0.2, 0.4], water: [0.42, 0.9] },
            headline: "降低溫度",
            caption: "用水澆熄營火：水吸收熱量，溫度降到燃點以下，火就熄了。",
          },
          {
            kind: "predict",
            cam: CAM(AT.pan + 0.3, { pz: 0.7, dist: 6.2, el: 20 }),
            state: { lid: 0, triIcon: 0 },
            ask: {
              q: "油鍋起火，可以直接潑水嗎？",
              options: [
                { t: "不可以", ok: true },
                { t: "可以，水能滅火", why: "水碰到很燙的油會讓油飛濺，火反而變大。" },
                { t: "潑很多水就可以", why: "潑水會讓熱油飛濺，水越多越危險。" },
              ],
              because: "熱油遇到水會飛濺，火勢會擴大。",
            },
          },
          {
            kind: "reveal",
            dur: 9,
            state: { splash: 1 },
            timing: { splash: [0.05, 0.6] },
            headline: "不能潑水",
            caption: "熱油遇到水會飛濺，火勢變大。發現油鍋起火，要馬上告訴大人、離開、求助。",
          },
          { kind: "recap", recap: { title: "滅火：破壞一個要素", points: ["移除可燃物：例如防火線", "隔絕氧氣：例如蓋上鍋蓋", "降低溫度：例如用水澆熄營火", "油鍋起火不能潑水"] } },
        ],
      },
      {
        id: "rust",
        title: "鐵生鏽",
        recapTitle: "鐵生鏽",
        concepts: ["鐵生鏽會出現什麼變化？", "水為什麼會影響鐵生鏽？", "酸性水溶液如何影響生鏽？", "鐵生鏽會消耗氧氣嗎？"],
        beats: [
          {
            kind: "move",
            dur: 9,
            cam: CAM(AT.tubes, { pz: 0.75, dist: 5.2, el: 12 }),
            state: { where: "實驗 6・鐵生鏽", splash: 0, pan: 0, campfire: 0, forest: 0, tubes: 1, days: 0 },
            timing: { ...OFF(["splash", "pan", "campfire", "forest"]), tubes: [0.4, 0.7] },
            headline: "鋼絲絨",
            caption: "三支試管裡放一樣大的鋼絲絨：一支不滴水、一支滴水、一支滴醋。",
          },
          {
            kind: "predict",
            ask: {
              q: "放幾天以後，哪一支的鋼絲絨鏽得最厲害？",
              options: [
                { t: "滴醋的", ok: true },
                { t: "滴水的", why: "滴水的會生鏽，但滴醋的更嚴重：酸性會讓鐵更容易生鏽。" },
                { t: "不滴水的", why: "乾燥的鋼絲絨幾乎不會生鏽。" },
              ],
              because: "水會讓鐵生鏽，酸性的水更嚴重。",
            },
          },
          {
            kind: "reveal",
            dur: 11,
            state: { days: 7 },
            linear: ["days"],
            timing: { days: [0.05, 0.9] },
            headline: "滴醋鏽最多",
            caption: "幾天後：不滴水的幾乎沒變，滴水的生鏽了，滴醋的鏽得最厲害，變成紅褐色。",
          },
          {
            kind: "explore",
            state: { days: 3 },
            control: { key: "days", min: 0, max: 7, step: 0.1, label: "拖拖看：放了幾天", readout: readDays },
            caption: "鐵生鏽會變成紅褐色的鐵鏽，慢慢變得鬆脆、損壞。",
          },
          {
            kind: "move",
            dur: 10,
            cam: CAM(AT.dish + 0.4, { pz: 1.1, dist: 7, el: 10 }),
            state: { dish: 1, rise: 1, days: 7 },
            timing: { dish: [0.25, 0.45], rise: [0.45, 0.92] },
            headline: "用掉氧氣",
            caption: "溼的鋼絲絨放在倒插的瓶子裡，水面慢慢上升約 1/5：生鏽用掉了瓶裡的氧氣。",
          },
          { kind: "recap", recap: { title: "鐵生鏽", points: ["鐵生鏽會變成紅褐色的鐵鏽", "有水更容易生鏽，酸性的水更嚴重", "生鏽會消耗氧氣"] } },
        ],
      },
      {
        id: "protect",
        title: "防鏽",
        recapTitle: "防鏽的方法",
        concepts: ["保持乾燥為什麼能防鏽？", "塗油和油漆為什麼能防鏽？", "什麼是電鍍防鏽？", "為什麼合金可以改善防鏽能力？"],
        beats: [
          {
            kind: "move",
            dur: 9,
            cam: CAM(AT.fence, { pz: 1.4, dist: 8, el: 9 }),
            state: { where: "實驗 7・防鏽", tubes: 0, dish: 0, rise: 0, fence: 1, rain: 1, coatLabel: 1 },
            timing: { ...OFF(["tubes", "dish"]), fence: [0.35, 0.6], rain: [0.5, 0.8], coatLabel: [0.7, 0.9] },
            headline: "鐵欄杆",
            caption: "鐵欄杆塗了油漆，雨水碰不到鐵。可是有一塊油漆剝落了……",
          },
          {
            kind: "predict",
            ask: {
              q: "油漆剝落的地方會怎樣？",
              options: [
                { t: "比較容易生鏽", ok: true },
                { t: "不會生鏽", why: "露出來的鐵會碰到水和氧氣，就會生鏽。" },
                { t: "鏽會自己消失", why: "鐵鏽不會自己消失，還會越來越多。" },
              ],
              because: "露出的鐵碰到水和氧氣，就會生鏽。",
            },
          },
          {
            kind: "reveal",
            dur: 9,
            state: { chipRust: 1 },
            timing: { chipRust: [0.1, 0.8] },
            headline: "剝落處生鏽",
            caption: "油漆像一層保護膜，擋住水和氧氣；剝落的地方露出鐵，很快就生鏽了。",
          },
          {
            kind: "move",
            dur: 12,
            cam: CAM(AT.shield + 3.4, { pz: 0.7, dist: 8.2, el: 11 }),
            state: { shield: 1, rain: 0, coatLabel: 0 },
            timing: { shield: [0.15, 0.92], rain: [0, 0.3], coatLabel: [0, 0.2] },
            headline: "防鏽的方法",
            caption: "擦乾、塗油、上油漆、電鍍，或改用不鏽鋼這種合金，都能防鏽。",
          },
          { kind: "recap", recap: { title: "防鏽的方法", points: ["保持乾燥：用完擦乾", "塗油、上油漆：做一層保護膜", "電鍍：鍍上一層金屬", "合金：例如不鏽鋼"] } },
        ],
      },
      {
        id: "compare",
        title: "燃燒和生鏽",
        recapTitle: "燃燒和生鏽",
        concepts: ["燃燒與生鏽有什麼相同和不同？", "拉瓦節如何用實驗解釋燃燒？"],
        beats: [
          {
            kind: "move",
            dur: 9,
            cam: CAM(AT.balance, { pz: 1.3, dist: 8, el: 10 }),
            state: { where: "實驗 8・燃燒和生鏽", fence: 0, shield: 0, balance: 1 },
            timing: { ...OFF(["fence", "shield"]), balance: [0.4, 0.65] },
            headline: "天平",
            caption: "天平兩邊放一樣重的鋼絲絨。把左邊的鋼絲絨點燃……",
          },
          {
            kind: "predict",
            ask: {
              q: "左邊的鋼絲絨燒過以後，天平會怎樣？",
              options: [
                { t: "左邊往下沉（變重）", ok: true },
                { t: "左邊往上翹（變輕）", why: "燒過的鋼絲絨和氧氣結合，反而變重了。" },
                { t: "保持平衡", why: "鋼絲絨燒的時候和氧氣結合，重量會改變。" },
              ],
              because: "鋼絲絨燃燒時和氧氣結合，變重了。",
            },
          },
          {
            kind: "reveal",
            dur: 10,
            state: { ignite: 1, tilt: 1 },
            timing: { ignite: [0.04, 0.5], tilt: [0.5, 0.8] },
            headline: "變重了",
            caption: "燒過的鋼絲絨變重了：燃燒是物質和氧氣結合。拉瓦節就是用實驗證據，修正了舊的想法。",
          },
          {
            kind: "move",
            dur: 10,
            cam: CAM(AT.balance - 2.4, { pz: 1.3, dist: 9.5, el: 10 }),
            state: { compare: 1 },
            timing: { compare: [0.1, 0.5] },
            headline: "相同和不同",
            caption: "燃燒和生鏽都會和氧氣作用。燃燒很快、會發光發熱；生鏽很慢，沒有火焰。",
          },
          { kind: "recap", recap: { title: "燃燒和生鏽", points: ["相同：都會和氧氣作用", "燃燒很快，會發光、發熱", "生鏽很慢，沒有火焰", "拉瓦節用實驗修正舊的想法"] } },
        ],
      },
    ],
  };

  L.Film.world("lab", { create, data: [], sources: [BurnFilm] });
  L.Film.register(film);
  L.Burn = { AT, AIR_PARTS, IGNITE_PAPER, IGNITE_COAL, SHIELDS, readJar, readDays };
})(typeof window !== "undefined" ? window : globalThis);
