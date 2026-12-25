(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 世說新語的十幅手卷（2026-12-25）：一卷一幅山水，布、紙、山、樹、天氣都不一樣。
  // 遠的一層（天、日月、遠山）和近的一層（近山、地、樹、水）分開畫：拉動的時候遠的走得慢，看起來就有前有後。
  // 全部是程式畫的，沒有照著哪一幅古畫；用了三種古時候真的有的作法：青綠山水、金碧樓臺、深藍色的紙上用金粉畫（磁青紙）
  const n1 = (v) => Math.round(v * 10) / 10;
  const rnd = (a) => {
    const x = Math.sin(a * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const H = 470, // 畫多高
    STEP = 344, // 一則多寬
    HEAD = 330, // 右邊的題字
    TAIL = 210, // 左邊的結尾
    N = 12,
    W = HEAD + TAIL + STEP * N,
    FAR = 3400; // 遠的那一層多寬
  const at = (i) => W - HEAD - (i + 0.5) * STEP; // 第一則在最右邊

  // ---------- 畫法 ----------
  const P = (d, fill, line, w = 2.5, more = "") => `<path d="${d}" fill="${fill}"${line ? ` stroke="${line}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ""}${more}/>`;
  const box = (x, y, w, h, fill, more = "") => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${fill}"${more}/>`;
  const disc = (x, y, r, fill, more = "") => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}"${more}/>`;
  // 一層一層的山，山上有幾條紋路
  function hills(w, y, amp, step, fill, line, seed) {
    let q = `M0 ${H}V${y}`,
      ribs = "";
    for (let x = 0, i = 0; x < w; i++) {
      const b = step * (0.7 + 0.7 * rnd(i + seed)),
        h = amp * (0.45 + 0.75 * rnd(i * 3 + seed)),
        a = x + b * 0.5;
      q += `C${n1(x + b * 0.2)} ${n1(y - h * 0.2)} ${n1(a - b * 0.18)} ${n1(y - h)} ${n1(a)} ${n1(y - h)}S${n1(x + b * 0.82)} ${n1(y - h * 0.15)} ${n1(x + b)} ${y}`;
      for (let k = -1; k <= 1; k++) ribs += `M${n1(a + k * b * 0.07)} ${n1(y - h * (0.94 - Math.abs(k) * 0.12))}q${n1(k * b * 0.06)} ${n1(h * 0.3)} ${n1(k * b * 0.13)} ${n1(h * 0.55)}`;
      x += b;
    }
    return P(`${q}V${H}Z`, fill) + P(q.slice(q.indexOf("V") + 1).replace(/^[\d.]+/, `M0 ${y}`), "none", line) + P(ribs, "none", line, 2, ' opacity=".55"');
  }
  // 一根一根站起來的山（第八卷）：每一座自己畫，後面的先畫；頂上有一層亮的顏色
  function crags(w, y, amp, step, fill, top, line, seed) {
    return range(Math.ceil(w / step) + 1)
      .map((i) => {
        const b = step * (0.62 + 0.5 * rnd(i + seed)),
          h = amp * (0.42 + 0.62 * rnd(i * 5 + seed)),
          x = i * step + (rnd(i * 7 + seed) - 0.5) * step * 0.4,
          l = x - b * 0.5,
          r = x + b * 0.5,
          t = y - h;
        const d = `M${n1(l - b * 0.14)} ${y}Q${n1(l + b * 0.06)} ${n1(y - h * 0.3)} ${n1(l + b * 0.04)} ${n1(y - h * 0.62)}Q${n1(l + b * 0.08)} ${n1(t + h * 0.02)} ${n1(x - b * 0.12)} ${n1(t)}Q${n1(x + b * 0.18)} ${n1(t - h * 0.03)} ${n1(r - b * 0.16)} ${n1(t + h * 0.16)}Q${n1(r + b * 0.02)} ${n1(y - h * 0.5)} ${n1(r + b * 0.16)} ${y}Z`;
        const cap = `M${n1(l + b * 0.05)} ${n1(y - h * 0.62)}Q${n1(l + b * 0.08)} ${n1(t + h * 0.02)} ${n1(x - b * 0.12)} ${n1(t)}Q${n1(x + b * 0.18)} ${n1(t - h * 0.03)} ${n1(r - b * 0.16)} ${n1(t + h * 0.16)}Q${n1(r - b * 0.06)} ${n1(y - h * 0.66)} ${n1(r)} ${n1(y - h * 0.54)}Q${n1(x + b * 0.16)} ${n1(y - h * 0.7)} ${n1(x)} ${n1(y - h * 0.56)}Q${n1(x - b * 0.22)} ${n1(y - h * 0.74)} ${n1(l + b * 0.05)} ${n1(y - h * 0.62)}Z`;
        return P(d, fill, line) + P(cap, top) + P(`M${n1(x - b * 0.16)} ${n1(t + h * 0.2)}q${n1(-b * 0.05)} ${n1(h * 0.24)} ${n1(-b * 0.02)} ${n1(h * 0.5)}M${n1(x + b * 0.1)} ${n1(t + h * 0.16)}q${n1(b * 0.08)} ${n1(h * 0.26)} ${n1(b * 0.06)} ${n1(h * 0.56)}`, "none", line, 2, ' opacity=".5"');
      })
      .join("");
  }
  const wavy = (y, k = 7) => `M0 ${y}Q${n1(W * 0.12)} ${y - 18} ${n1(W * 0.25)} ${y - 4}T${n1(W * 0.5)} ${y - 8}T${n1(W * 0.75)} ${y - 2}T${W} ${y - k}`;
  const ground = (y, fill, line) => P(`${wavy(y)}V${H}H0Z`, fill) + P(wavy(y), "none", line);
  const mist = (w, y, h) => box(0, y, w, h, "url(#hs-mist)");
  const ripples = (n, x0, x1, y0, y1, color, seed) => P(range(n).map((i) => `M${n1(x0 + rnd(i + seed) * (x1 - x0))} ${n1(y0 + rnd(i + seed + 50) * (y1 - y0))}q12 -6 24 0t24 0`).join(""), "none", color);
  // 一朵捲捲的雲；一條長長的金雲
  const curl = (x, y, s, fill, line) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${s})">${P("M-92 0q-26 -4 -22 -26q6 -20 30 -14q2 -30 36 -30q28 0 34 24q20 -22 44 -8q18 12 8 32q28 -2 30 12q-2 10 -22 10Z", fill, line, 2.5 / s)}${P("M-70 -8q-16 -2 -12 -14q8 -10 18 0M-30 -36q10 -16 26 -6q8 12 -4 20q-12 2 -12 -8M34 -26q12 -10 20 0q4 12 -8 14", "none", line, 2.5 / s)}</g>`;
  const band = (x, y, w, r, fill, line) => {
    const n = Math.max(2, Math.round(w / (r * 1.7))),
      s = w / n;
    return P(`M${n1(x)} ${n1(y)}q${n1(-r * 0.7)} ${n1(-r * 0.5)} 0 ${-r}${range(n).map((i) => `q${n1(s * 0.5)} ${n1(-r * (0.55 + 0.7 * rnd(i + x)))} ${n1(s)} 0`).join("")}q${n1(r * 0.7)} ${n1(r * 0.5)} 0 ${r}Z`, fill, line);
  };
  const birds = (x, y, n, s, line) => P(range(n).map((i) => `M${n1(x + i * 22 * s)} ${n1(y + Math.abs(i - (n - 1) / 2) * 12 * s)}q${n1(8 * s)} ${n1(-8 * s)} ${n1(14 * s)} 0q${n1(6 * s)} ${n1(-8 * s)} ${n1(14 * s)} 0`).join(""), "none", line, 2.4);
  const stars = (n, x0, x1, y1, fill, seed) => range(n).map((i) => { const x = x0 + rnd(i + seed) * (x1 - x0), y = 14 + rnd(i * 3 + seed) * y1, q = 1.6 + rnd(i + 9) * 3.6; return q > 3.8 ? P(`M${n1(x)} ${n1(y - q * 2.2)}q${n1(q * 0.34)} ${n1(q * 1.9)} ${n1(q * 2.2)} ${n1(q * 2.2)}q${n1(-q * 1.9)} ${n1(q * 0.34)} ${n1(-q * 2.2)} ${n1(q * 2.2)}q${n1(-q * 0.34)} ${n1(-q * 1.9)} ${n1(-q * 2.2)} ${n1(-q * 2.2)}q${n1(q * 1.9)} ${n1(-q * 0.34)} ${n1(q * 2.2)} ${n1(-q * 2.2)}Z`, fill) : disc(x, y, q * 0.8, fill); }).join("");
  // 樹：沒有墨線，只有一圈淡淡的線，才不會和故事裡的人搶
  const crown = (x, y, s, fill, line, seed = 0) => { const q = [[-44, 0, 30], [-18, -24, 34], [18, -26, 33], [46, -2, 29], [0, 6, 36]]; return q.map(([a, b, r], i) => disc(x + a * s, y + b * s, r * s * (0.9 + 0.2 * rnd(i + seed)), fill, ` stroke="${line}" stroke-width="5"`)).join("") + q.map(([a, b, r], i) => disc(x + a * s, y + b * s, r * s * (0.9 + 0.2 * rnd(i + seed)) - 1.4, fill)).join(""); };
  const stem = (x, y, h, s, line, fill = "#8a6a4a") => P(`M${n1(x - 7 * s)} ${y}Q${n1(x + 2 * s)} ${n1(y - h * 0.5)} ${n1(x - 4 * s)} ${n1(y - h)}L${n1(x + 6 * s)} ${n1(y - h)}Q${n1(x + 10 * s)} ${n1(y - h * 0.5)} ${n1(x + 9 * s)} ${y}Z`, fill, line);
  const blossom = (x, y, s, seed) => stem(x, y, 76 * s, s, "#6b4a34") + crown(x, y - 94 * s, s, "#f3bcc4", "#d58a98", seed) + range(16).map((i) => disc(x + (rnd(i + seed) - 0.5) * 118 * s, y - 94 * s + (rnd(i + seed + 30) - 0.6) * 66 * s, 4.4 * s, i % 3 ? "#fff3f1" : "#e58a9c")).join("");
  const maple = (x, y, s, seed) => stem(x, y, 80 * s, s, "#5f3a26", "#7f5538") + crown(x, y - 98 * s, s, ["#dd6a3a", "#e79a3c", "#c9482f"][seed % 3], ["#b04a24", "#b9741f", "#992f1c"][seed % 3], seed) + P(range(9).map((i) => `M${n1(x + (rnd(i + seed) - 0.5) * 100 * s)} ${n1(y - 92 * s + (rnd(i + seed + 30) - 0.6) * 60 * s)}l${n1(6 * s)} ${n1(-8 * s)}l${n1(6 * s)} ${n1(8 * s)}`).join(""), "none", "#fbd9a0", 2.4, ' opacity=".8"');
  const willow = (x, y, s, seed, leaf = "#a8c47c", line = "#7f9f5a") => stem(x, y, 104 * s, s, "#6b4a34") + crown(x + 4 * s, y - 118 * s, s * 0.82, leaf, line, seed) + P(range(11).map((i) => { const a = x - 62 * s + i * 13 * s, t = y - (118 - 26 * Math.sin((i / 10) * Math.PI)) * s; return `M${n1(a)} ${n1(t)}q${n1(-10 * s)} ${n1(34 * s)} ${n1((rnd(i + seed) - 0.5) * 14 * s)} ${n1((58 + 30 * rnd(i + seed + 5)) * s)}`; }).join(""), "none", line, 3.4);
  const cane = (x, y, s, seed, stalk = "#8fae6a", leaf = "#6f9455") => range(6).map((i) => { const a = x + (i - 2.5) * 21 * s, h = (190 + 110 * rnd(i + seed)) * s, lean = (rnd(i * 3 + seed) - 0.5) * 34 * s; return P(`M${n1(a)} ${y}Q${n1(a + lean * 0.2)} ${n1(y - h * 0.5)} ${n1(a + lean)} ${n1(y - h)}`, "none", stalk, 6 * s) + P(range(5).map((k) => { const f = 0.2 + k * 0.17, u = a + lean * f * f; return `M${n1(u - 4 * s)} ${n1(y - h * f)}h${n1(8 * s)}`; }).join(""), "none", "#e9eccb", 2.4) + P(range(6).map((k) => { const f = 0.46 + k * 0.1, u = a + lean * f * f, m = k % 2 ? 1 : -1; return `M${n1(u)} ${n1(y - h * f)}q${n1(m * 12 * s)} ${n1(-2 * s)} ${n1(m * 26 * s)} ${n1(14 * s)}M${n1(u)} ${n1(y - h * f)}q${n1(m * 16 * s)} ${n1(4 * s)} ${n1(m * 20 * s)} ${n1(26 * s)}`; }).join(""), "none", leaf, 4.6 * s); }).join("");
  const pine = (x, y, s, leaf = "#7fa386", line = "#567a63", bark = "#7f5a40") => P(`M${n1(x - 6 * s)} ${y}Q${n1(x + 10 * s)} ${n1(y - 60 * s)} ${n1(x - 8 * s)} ${n1(y - 128 * s)}l${n1(8 * s)} 0Q${n1(x + 26 * s)} ${n1(y - 60 * s)} ${n1(x + 9 * s)} ${y}Z`, bark, line) + [[-34, -92, 40], [30, -112, 38], [-6, -138, 44], [40, -76, 30]].map(([a, b, w]) => P(`M${n1(x + (a - w) * s)} ${n1(y + b * s)}Q${n1(x + (a - w * 0.5) * s)} ${n1(y + (b - 22) * s)} ${n1(x + a * s)} ${n1(y + (b - 19) * s)}T${n1(x + (a + w) * s)} ${n1(y + b * s)}Q${n1(x + a * s)} ${n1(y + (b + 11) * s)} ${n1(x + (a - w) * s)} ${n1(y + b * s)}Z`, leaf, line)).join("");
  // 樓臺：一層或兩層，屋角翹起來
  const eave = (x, y, w, h, fill, line) => P(`M${n1(x - w)} ${n1(y)}Q${n1(x - w * 0.7)} ${n1(y - h * 0.18)} ${n1(x - w * 0.52)} ${n1(y - h)}H${n1(x + w * 0.52)}Q${n1(x + w * 0.7)} ${n1(y - h * 0.18)} ${n1(x + w)} ${n1(y)}Q${n1(x)} ${n1(y + h * 0.16)} ${n1(x - w)} ${n1(y)}Z`, fill, line) + P(range(7).map((i) => `M${n1(x + (i - 3) * w * 0.14)} ${n1(y - h + 3)}L${n1(x + (i - 3) * w * 0.2)} ${n1(y + 1)}`).join(""), "none", line, 1.8, ' opacity=".5"');
  const hall = (x, y, s, o) => box(x - 74 * s, y - 60 * s, 148 * s, 60 * s, o.wall) + P(range(6).map((i) => `M${n1(x + (i - 2.5) * 27 * s)} ${n1(y - 60 * s)}V${y}`).join(""), "none", o.post, 6 * s) + eave(x, y - 56 * s, 108 * s, 40 * s, o.roof, o.line) + (o.two ? box(x - 46 * s, y - 138 * s, 92 * s, 44 * s, o.wall) + P(range(4).map((i) => `M${n1(x + (i - 1.5) * 28 * s)} ${n1(y - 138 * s)}v${n1(44 * s)}`).join(""), "none", o.post, 5 * s) + eave(x, y - 134 * s, 76 * s, 36 * s, o.roof, o.line) : "");
  const sail = (x, y, s, line, cloth = "#fff6df", hull = "#a9794f") => P(`M${n1(x - 26 * s)} ${n1(y - 6 * s)}Q${n1(x)} ${n1(y + 8 * s)} ${n1(x + 28 * s)} ${n1(y - 7 * s)}L${n1(x + 18 * s)} ${n1(y + 6 * s)}H${n1(x - 18 * s)}Z`, hull, line, 2) + P(`M${n1(x + 2 * s)} ${n1(y - 4 * s)}V${n1(y - 52 * s)}L${n1(x + 26 * s)} ${n1(y - 40 * s)}Q${n1(x + 28 * s)} ${n1(y - 22 * s)} ${n1(x + 22 * s)} ${n1(y - 10 * s)}Z`, cloth, line, 2);
  // 魚鱗一樣的浪，一排一排
  const swell = (y, r, fill, line, foam, seed) => { const n = Math.ceil(W / (r * 2)) + 1; const top = range(n).map((i) => `q${r} ${n1(-r * (0.7 + 0.5 * rnd(i + seed)))} ${r * 2} 0`).join(""); return P(`M${-r} ${y}${top}V${H}H${-r}Z`, fill) + P(`M${-r} ${y}${top}`, "none", line) + P(range(n).filter((i) => i % 2 === seed % 2).map((i) => `M${n1(-r + i * r * 2 + r * 0.5)} ${n1(y + r * 0.18)}q${n1(r * 0.5)} ${n1(-r * 0.5)} ${r} 0`).join(""), "none", foam, 2.2); };
  const between = (list, f) => list.map((i, k) => f(at(i) + STEP * 0.5 + 6, k)).join(""); // 兩則中間

  // ---------- 十幅 ----------
  // cloth 上下的織錦；silk 底色；line、wash 還沒讀的那一則的線和淡色；air 一攤開飄什麼
  const LAND = {
    // 青綠山水：從梅林走到河邊，再走進下雪的晚上
    1: {
      cloth: "#6f978f", silk: "#efddb2", line: "#7d673b", wash: "#f3e4bd", air: "petal",
      far: () => disc(FAR - 560, 92, 30, "#d8553c") + disc(FAR - 1700, 80, 24, "#d8553c") + hills(FAR, 330, 200, 300, "#b9d0bd", "#8fa88f", 3),
      near: () => {
        const [s0, s1] = [at(10) - STEP * 0.62, at(10) + STEP * 0.6],
          sea = at(8) - STEP * 0.1;
        return mist(W, 236, 150) + hills(W, 372, 118, 230, "#9fc0a4", "#7b9a7e", 21) + mist(W, 318, 110) + ground(402, "#e2ca90", "#b1935a") +
          // 河：從陶侃的魚梁流到蛟那裡，再流過王子猷的船
          P(`M${n1(s0)} 424Q${n1((s0 + sea) / 2)} 404 ${n1(sea)} 420L${n1(sea + 60)} ${H}H${n1(s0 - 60)}Z`, "#8fc0cf") + ripples(46, s0, sea, 428, 462, "#fff8e6", 0) +
          // 雪：蓋在山上、岸上，天上也在下
          box(s0, 0, s1 - s0, H, "url(#hs-snow)") + range(60).map((i) => disc(s0 + 30 + rnd(i + 7) * (s1 - s0 - 60), rnd(i + 90) * 400, 2 + rnd(i) * 3.6, "#fff")).join("") + disc(at(10) - 104, 96, 46, "#fffdf0", ' opacity=".4"') + disc(at(10) - 104, 96, 33, "#fffdf0", ' stroke="#7f97a8" stroke-width="2.5"');
      },
    },
    // 春天早上：桃花、風箏
    2: {
      cloth: "#c77d86", silk: "#f5ead0", line: "#92704a", wash: "#fbf1dc", air: "petal",
      far: () => disc(FAR - 640, 104, 36, "#f0a07a") + curl(FAR - 1100, 120, 0.8, "#fff8ea", "#d9b993") + curl(FAR - 2100, 92, 0.66, "#fff8ea", "#d9b993") + curl(500, 118, 0.76, "#fff8ea", "#d9b993") + hills(FAR, 336, 170, 320, "#cfe0c8", "#a5c0a2", 11),
      near: () => mist(W, 246, 140) + hills(W, 380, 92, 260, "#bcd59c", "#94b277", 5) + mist(W, 330, 90) + ground(404, "#dfe0a6", "#b3b270") +
        between([0, 2, 5, 7, 9, 11], (x, k) => blossom(x + (k % 2 ? -10 : 6), 424 - (k % 3) * 7, 0.94 + (k % 3) * 0.14, k * 7)) +
        [[at(1) - 96, 96, "#e8705a", 1], [at(6) - 100, 78, "#6fa3b8", -1], [at(10) - 60, 104, "#f0b84a", 1]].map(([x, y, f, m]) => P(`M${n1(x)} ${n1(y + 34)}Q${n1(x - 40 * m)} ${n1(y + 130)} ${n1(x - 6 * m)} ${n1(y + 210)}`, "none", "#b9a27c", 1.8) + P(`M${n1(x)} ${n1(y - 36)}L${n1(x + 27)} ${y}L${n1(x)} ${n1(y + 36)}L${n1(x - 27)} ${y}Z`, f, "#92704a") + P(`M${n1(x)} ${n1(y - 36)}V${n1(y + 36)}M${n1(x - 27)} ${y}H${n1(x + 27)}`, "none", "#92704a", 2) + P(`M${n1(x)} ${n1(y + 36)}q10 12 0 22t4 22`, "none", f, 4)).join(""),
    },
    // 竹林：早晨的霧
    3: {
      cloth: "#7c8a4e", silk: "#ecebcc", line: "#6f7440", wash: "#f7f6df", air: "bamboo",
      far: () => disc(FAR - 700, 118, 52, "#e8964e") + hills(FAR, 330, 150, 280, "#cbd8b4", "#a3b58a", 31) + range(8).map((i) => `<g opacity=".34">${cane(240 + i * 430 + rnd(i) * 90, 380, 0.96, i * 5, "#a9bf8a", "#a0b87f")}</g>`).join(""),
      near: () => mist(W, 200, 190) + hills(W, 388, 70, 280, "#bccb92", "#93a466", 41) + mist(W, 340, 80) + ground(406, "#d6d79e", "#a6a865") +
        between([0, 1, 3, 4, 6, 8, 9, 11], (x, k) => cane(x + (k % 2 ? 6 : -4), 420 - (k % 3) * 5, 0.86 + (k % 4) * 0.09, k * 9 + 2)) + range(26).map((i) => { const x = rnd(i + 3) * W; return P(`M${n1(x)} 438q-3 -15 -10 -20M${n1(x)} 438q0 -18 2 -26M${n1(x)} 438q4 -14 12 -18`, "none", "#8f9d56", 2.6); }).join(""),
    },
    // 春江：柳樹、遠遠的帆、一座橋
    4: {
      cloth: "#4f7f8c", silk: "#e9ebd8", line: "#5f7468", wash: "#f7f8e9", air: "willow",
      far: () => disc(FAR - 1500, 96, 28, "#e2694a") + hills(FAR, 318, 170, 360, "#b4cdd6", "#8aa9b6", 51) + box(0, 312, FAR, 160, "#cfe3e4") + range(9).map((i) => sail(200 + i * 370 + rnd(i) * 120, 338 + (i % 3) * 12, 0.62 + 0.2 * rnd(i + 4), "#7f98a0")).join("") + birds(FAR - 900, 130, 5, 1, "#7f98a0") + birds(900, 104, 4, 0.9, "#7f98a0"),
      near: () => box(0, 356, W, 60, "#a9d0d8") + P(wavy(358), "none", "#7fb0bc") + ripples(110, 0, W, 366, 400, "#f4fbf6", 3) + ground(412, "#cfdba0", "#9bb06a") +
        // 橋：在第六則和第七則中間
        ((x) => P(`M${n1(x - 128)} 420Q${n1(x)} 296 ${n1(x + 128)} 420H${n1(x + 84)}Q${n1(x)} 336 ${n1(x - 84)} 420Z`, "#cfc6b2", "#8b8270") + P(range(9).map((i) => { const q = -1 + i * 0.25; return `M${n1(x + q * 118)} ${n1(420 - 62 * (1 - q * q) - 4)}v-18`; }).join("") + `M${n1(x - 118)} 398Q${n1(x)} 276 ${n1(x + 118)} 398`, "none", "#a5553a", 4))(at(5) - STEP * 0.5) +
        between([0, 2, 4, 7, 9, 11], (x, k) => willow(x + (k % 2 ? 8 : -6), 428 - (k % 3) * 5, 0.98 + (k % 3) * 0.12, k * 5)),
    },
    // 金碧樓臺：金色的雲裡，露出一座一座的屋頂
    5: {
      cloth: "#a5462f", silk: "#ecd59b", line: "#80592a", wash: "#fbeec9", air: "gold",
      far: () => hills(FAR, 300, 170, 330, "#9fb9a0", "#76937a", 61) + range(9).map((i) => hall(210 + i * 380 + (rnd(i) - 0.5) * 120, 330 + (i % 3) * 16, 0.82 + 0.24 * rnd(i + 8), { wall: "#f4e2b8", post: "#c0452f", roof: i % 2 ? "#3f7468" : "#4f6a86", line: "#7a5528", two: i % 3 !== 1 })).join("") + range(12).map((i) => band(i * 300 - 60 + rnd(i) * 80, 250 + (i % 4) * 34, 250 + 90 * rnd(i + 3), 26, "#f6dc98", "#c79a48")).join(""),
      near: () => range(16).map((i) => band(i * 300 - 80 + rnd(i + 5) * 60, 372 + (i % 3) * 16, 300 + 90 * rnd(i + 2), 30, i % 2 ? "#f8e2a4" : "#f3d487", "#c79a48")).join("") + between([1, 4, 7, 10], (x, k) => hall(x - 8, 416, 0.98 + (k % 2) * 0.1, { wall: "#f8e8c2", post: "#c0452f", roof: k % 2 ? "#3f7468" : "#4f6a86", line: "#6f4a22", two: 1 })) + ground(410, "#e0be74", "#a97f38") + range(20).map((i) => band(i * 240 - 40 + rnd(i) * 70, 470, 130 + 80 * rnd(i + 7), 15, "#f8e2a4", "#c79a48")).join(""),
    },
    // 一天：右邊天亮，走到左邊，天黑了，星星出來
    6: {
      cloth: "#3f5f86", silk: "#d9e6dc", line: "#6a6a52", wash: "#f8f1da", tail: "#e8cd8a", air: "star", dark: [9, 10, 11],
      far: () => box(0, 0, FAR, H, "url(#hs-day)") + stars(80, 0, FAR * 0.27, 230, "#fff3c9", 3) + `<g transform="translate(${FAR * 0.14} 98)">${disc(0, 0, 58, "#fff3c9", ' opacity=".16"')}${P("M20 -34a36 36 0 1 0 14 54a30 30 0 1 1 -14 -54Z", "#fff0b8")}</g>` + disc(FAR * 0.4, 250, 44, "#f6c86a") + disc(FAR * 0.66, 78, 34, "#fff2c4") + disc(FAR * 0.94, 206, 40, "#f3a06a") + curl(FAR * 0.55, 128, 0.9, "#fffdf6", "#b9cfd6") + curl(FAR * 0.76, 104, 0.76, "#fffdf6", "#b9cfd6") + birds(FAR * 0.6, 150, 7, 1.1, "#7d8f94") + birds(FAR * 0.84, 126, 4, 1, "#a58a72") + hills(FAR, 336, 160, 330, "url(#hs-hill)", "#7f9a8a", 71),
      near: () => mist(W, 262, 110) + hills(W, 384, 96, 240, "url(#hs-hill2)", "#6f8f6f", 81) + P(`${wavy(406)}V${H}H0Z`, "url(#hs-land)") + P(wavy(406), "none", "#7f9565") + between([1, 4, 6, 9], (x, k) => pine(x + (k % 2 ? 10 : -8), 426, 0.96 + (k % 2) * 0.14, k > 2 ? "#4f7a6c" : "#7fa386", k > 2 ? "#2f5248" : "#567a63")) + between([3, 8], (x) => willow(x, 428, 1.02, 3)),
    },
    // 大海：右邊風平浪靜，中間是大風浪
    7: {
      cloth: "#2f6f94", silk: "#dfe8e0", line: "#54707a", wash: "#f5f9f0", air: "spray",
      far: () => disc(FAR - 520, 96, 32, "#e98a5a") + hills(FAR, 300, 110, 520, "#b9cfcf", "#8fadb0", 91) + box(0, 296, FAR, 180, "#bcdce2") + range(3).map((i) => curl(FAR * 0.38 + i * 210, 92 + (i % 2) * 26, 1.25, "#93a7b2", "#6d8390")).join("") + P(`M${n1(FAR * 0.44)} 118l-22 46h18l-14 44l40 -56h-18l16 -34Z`, "#f7d56a", "#a9893a", 2) + curl(FAR * 0.12, 110, 0.8, "#fffdf6", "#a9c0c6") + birds(FAR - 1000, 150, 4, 1.1, "#6d8390"),
      near: () => swell(330, 58, "#93c6d6", "#6aa6bb", "#eaf6f4", 3) + sail(at(2) + STEP * 0.48, 352, 1.5, "#54707a") + swell(362, 50, "#74b3cb", "#4f93ae", "#eaf6f4", 6) + swell(392, 44, "#5fa3c0", "#417f9c", "#f4fbf8", 9) + ground(418, "#e4d3a2", "#b19a62") + P(wavy(417), "none", "#fffdf6", 7, ' stroke-dasharray="60 16 30 12"') + between([0, 3, 6, 8, 10], (x, k) => P(`M${n1(x - 46)} 436Q${n1(x - 40)} 392 ${n1(x - 8)} 388Q${n1(x + 22)} 372 ${n1(x + 36)} 404Q${n1(x + 54)} 410 ${n1(x + 52)} 436Z`, k % 2 ? "#a9b3a6" : "#97a59d", "#667a74") + P(`M${n1(x - 20)} 402l14 18M${n1(x + 14)} 396l8 22`, "none", "#667a74", 2)) + range(30).map((i) => disc(rnd(i + 6) * W, 446 + rnd(i) * 16, 2.6 + rnd(i + 2) * 2, "#c9b47c")).join(""),
    },
    // 千巖萬壑：一根一根站起來的山，瀑布從上面掛下來
    8: {
      cloth: "#5f5890", silk: "#efe3c4", line: "#6b6a4e", wash: "#faf1d9", air: "mist",
      far: () => disc(FAR - 1900, 90, 30, "#d8553c") + crags(FAR, 350, 290, 190, "#a9c8cd", "#8db4c0", "#7598a3", 13) + mist(FAR, 210, 170) + crags(FAR, 370, 200, 230, "#a3c7ad", "#84b196", "#64907a", 29),
      near: () => mist(W, 270, 130) + between([1, 4, 7, 10], (x, k) => crags(1, 418, 300 + (k % 2) * 40, 150, "#86b39a", "#4f94a4", "#4b7868", k * 17 + 4).replace(/<path/, `<g transform="translate(${n1(x - 6)} 0)"><path`) + "</g>" + P(`M${n1(x - 20)} ${200 - (k % 2) * 26}Q${n1(x - 26)} 300 ${n1(x - 32)} 414H${n1(x - 2)}Q${n1(x - 10)} 300 ${n1(x - 8)} ${200 - (k % 2) * 26}Z`, "#f4fbf8", "#8fb3b0", 2) + P(`M${n1(x - 17)} 236V396M${n1(x - 12)} 260V404`, "none", "#a9ced0", 2) + curl(x - 14, 424, 0.5, "#fffdf6", "#a9c3b4")) + hills(W, 392, 60, 240, "#aecb9c", "#82a271", 37) + ground(408, "#dccd96", "#aa9558") + between([2, 5, 8, 11], (x, k) => pine(x + (k % 2 ? 6 : -6), 426, 1.06 + (k % 2) * 0.12)),
    },
    // 深藍色的紙，用金粉畫：晚上，月亮很圓，窗子裡有燈
    9: {
      cloth: "#8a6a34", silk: "#1d2d4e", line: "#d8b65f", wash: "#2a3c62", air: "firefly", dark: range(12), haze: "#1d2d4e",
      far: () => stars(120, 0, FAR, 250, "#ecd189", 5) + disc(FAR - 900, 112, 78, "#f7e3a4", ' opacity=".14"') + disc(FAR - 900, 112, 50, "#f7e3a4") + disc(FAR - 2500, 100, 34, "#f7e3a4", ' opacity=".9"') + hills(FAR, 334, 190, 300, "#263a60", "#c9a550", 103),
      near: () => mist(W, 262, 120) + hills(W, 386, 104, 250, "#2d4269", "#d8b65f", 113) + between([1, 5, 9], (x, k) => hall(x - 4, 414, 1.02, { wall: "#f7d98a", post: "#8a6a34", roof: "#33496f", line: "#e2c06a", two: k % 2 })) + ground(410, "#233556", "#d8b65f") + between([0, 3, 7, 11], (x, k) => pine(x, 426, 1.04 + (k % 2) * 0.12, "#2f4a6e", "#d8b65f", "#4a4a5a")) + ripples(60, 0, W, 428, 462, "#6f6a58", 8),
    },
    // 秋天：楓樹、排成人字的雁
    10: {
      cloth: "#a5642f", silk: "#f3e0b6", line: "#8a5f30", wash: "#fcf0d2", air: "maple",
      far: () => disc(FAR - 760, 150, 46, "#e8814a") + birds(FAR - 1200, 96, 9, 1.2, "#7d6248") + birds(1000, 120, 7, 1.1, "#7d6248") + hills(FAR, 332, 180, 300, "#e2c48c", "#bd9a5e", 121),
      near: () => mist(W, 246, 140) + hills(W, 380, 104, 240, "#d9a962", "#b07f3e", 131) + mist(W, 334, 90) + ground(404, "#e6c078", "#b58a45") + between([0, 1, 3, 5, 6, 8, 10, 11], (x, k) => maple(x + (k % 2 ? 8 : -6), 426 - (k % 3) * 6, 0.92 + (k % 3) * 0.14, k)) + range(40).map((i) => { const x = rnd(i + 13) * W, y = 440 + rnd(i) * 22; return P(`M${n1(x)} ${n1(y)}q6 -8 13 -2q-5 8 -13 2Z`, ["#dd6a3a", "#e79a3c", "#c9482f"][i % 3]); }).join(""),
    },
  };

  // 一張畫用到的漸層：m 是這一卷的紙色
  function defs(n) {
    const v = LAND[n],
      m = v.haze || v.wash,
      stop = (o, c, a) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`;
    return `<defs><linearGradient id="hs-mist" x1="0" y1="0" x2="0" y2="1">${stop(0, m, 0) + stop(0.55, m, 0.94) + stop(1, m, 0)}</linearGradient>${
      n === 1 ? `<linearGradient id="hs-snow">${stop(0, "#eaf1f4", 0) + stop(0.2, "#dfeaf0", 0.78) + stop(0.8, "#dfeaf0", 0.78) + stop(1, "#eaf1f4", 0)}</linearGradient>` : ""
    }${
      n === 6
        ? `<linearGradient id="hs-day">${stop(0, "#1c2c50") + stop(0.2, "#2c4470") + stop(0.31, "#8a6f94") + stop(0.4, "#f2ad7c") + stop(0.5, "#cfe3e2") + stop(0.66, "#a9d5e2") + stop(0.82, "#cfe3dc") + stop(0.94, "#f7dcb4") + stop(1, "#f6cfa4")}</linearGradient><linearGradient id="hs-hill">${stop(0, "#2f4a66") + stop(0.24, "#4a5f7a") + stop(0.4, "#b98f86") + stop(0.55, "#b9d3bb") + stop(1, "#c9dab8")}</linearGradient><linearGradient id="hs-hill2">${stop(0, "#2f5560") + stop(0.2, "#4a6f68") + stop(0.34, "#a59a72") + stop(0.5, "#a6c793") + stop(1, "#bcd59c")}</linearGradient><linearGradient id="hs-land">${stop(0, "#4a6a5c") + stop(0.2, "#6f8a66") + stop(0.34, "#cdb277") + stop(0.5, "#cfdb9f") + stop(1, "#dfe0a6")}</linearGradient>`
        : ""
    }</defs>`;
  }
  const memo = new Map();
  const once = (k, f) => (memo.has(k) || memo.set(k, f()), memo.get(k));
  L.Lands = {
    H, STEP, HEAD, TAIL, W, FAR, at, LAND, n1, rnd,
    far: (n) => once("f" + n, () => `<svg class="hs-far" viewBox="0 0 ${FAR} ${H}" width="${FAR}" height="${H}" aria-hidden="true">${defs(n).replace(/id="hs-/g, 'id="hf-')}${LAND[n].far().replace(/url\(#hs-/g, "url(#hf-")}</svg>`),
    near: (n) => once("n" + n, () => defs(n) + LAND[n].near()),
  };
})(typeof window !== "undefined" ? window : globalThis);
