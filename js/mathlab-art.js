(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 數學實驗室的插圖（2026-12-22）：原網站首頁有些單元只有一個符號（四、六年級），或兩個單元用同一張圖；
  // 這裡替那些單元各畫一張，畫的就是那個實驗在做的事。480×270，顏色和原網站的圖一致。其他單元用原本的圖。
  const G = "#8fc3a0", Y = "#f0cf7e", B = "#9cc7e0", C = "#e8967a", W = "#fffdf6", K = "#24523f";
  const svg = (s) => `<svg viewBox="0 0 480 270" aria-hidden="true"><g stroke="${K}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${s}</g></svg>`;
  const rect = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const path = (d, f = "none", extra = "") => `<path d="${d}" fill="${f}" ${extra}/>`;
  const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const P = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)].map((v) => v.toFixed(1)).join(" ");
  const sector = (cx, cy, r, a, b, f) => path(`M${cx} ${cy}L${P(cx, cy, r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 0 ${P(cx, cy, r, b)}Z`, f);
  const thin = 'stroke-width="1.5"', dash = 'stroke-dasharray="5 7"';
  const house = (x, y, k, f) => path(`M${x} ${y}h${60 * k}v${-48 * k}l${-30 * k} ${-30 * k}l${-30 * k} ${30 * k}Z`, f) + rect(x + 23 * k, y - 26 * k, 14 * k, 26 * k, W);
  const car = (x, y, f) => path(`M${x} ${y}h72v-16l-14-4l-12-16h-26l-10 16h-10Z`, f) + dot(x + 17, y, 8, W) + dot(x + 55, y, 8, W);
  const bars = [70, 120, 92, 150];
  const ART = {
    // 十二塊餅乾、八顆糖，剛好分成四份
    "common-factors": svg(rep(4, (i) => { const x = 34 + i * 106; return rect(x, 58, 94, 154, W, 16) + rep(3, (k) => dot(x + 22 + k * 25, 102, 10, Y)) + rep(2, (k) => rect(x + 24 + k * 27, 150, 19, 19, C, 5)); })),
    "g4-angle": svg(path("M90 215A150 150 0 0 1 390 215Z", W) + rep(19, (i) => path(`M${P(240, 215, 150, i * 10)}L${P(240, 215, i % 3 ? 140 : 130, i * 10)}`, "none", thin)) + sector(240, 215, 78, 0, 60, Y) + path(`M425 215H240L${P(240, 215, 195, 60)}`) + dot(240, 215, 5, K)),
    "g4-triangle": svg(path("M40 200L102 82L164 200Z", G) + path("M196 200V92L286 200Z", Y) + path("M196 184h16v16") + path("M300 200L450 106L396 200Z", B)),
    "g4-rounding": svg(path("M45 160H435") + rep(11, (i) => path(`M${60 + i * 36} ${i % 5 ? 152 : 142}V${i % 5 ? 168 : 178}`)) + path("M276 128Q350 48 412 126", "none") + path("M399 122l14 6l4-15") + dot(276, 160, 11, C) + dot(60, 160, 9, W) + dot(420, 160, 9, Y)),
    "g4-area": svg(rep(4, (r) => rep(7, (c) => (r === 0 && c > 3 ? "" : rect(121 + c * 34, 67 + r * 34, 34, 34, (r + c) % 2 ? "#b9dcc3" : G)))) + path("M113 59H265V93H367V211H113Z", "none", 'stroke-width="5" stroke-dasharray="1 12"')),
    "g4-charts": svg(path("M80 45V220H415") + bars.map((h, i) => rect(110 + i * 76, 220 - h, 44, h, [G, Y, B, C][i])).join("") + path(bars.map((h, i) => `${i ? "L" : "M"}${132 + i * 76} ${196 - h}`).join("")) + bars.map((h, i) => dot(132 + i * 76, 196 - h, 5, W)).join("")),
    // 12×8 的長方形，用最大的正方形剛好鋪滿
    "g6-gcd": svg(rep(2, (r) => rep(3, (c) => rect(108 + c * 88, 47 + r * 88, 88, 88, [[G, Y, B], [Y, B, G]][r][c]))) + rep(11, (i) => path(`M${130 + i * 22} 47V223`, "none", 'stroke-width="1" opacity=".35"')) + rep(7, (i) => path(`M108 ${69 + i * 22}H372`, "none", 'stroke-width="1" opacity=".35"'))),
    // 四分之三裡放二分之一：一個，再半個
    "g6-fraction": svg(rep(4, (i) => rect(60 + i * 90, 66, 90, 54, i < 3 ? G : W)) + rect(60, 152, 180, 54, Y) + rect(240, 152, 90, 54, Y) + path("M330 152h90v54h-90", "none", dash) + path("M330 52V220", "none", dash)),
    "g6-ratio": svg(rep(2, (i) => rect(56 + i * 38, 56, 38, 38, C)) + rep(3, (i) => rect(56 + i * 38, 104, 38, 38, B)) + path("M196 100h44m-12-10l12 10l-12 10") + rep(4, (i) => rect(262 + (i % 2) * 38, 38 + (i >> 1) * 38, 38, 38, C)) + rep(6, (i) => rect(262 + (i % 3) * 38, 128 + Math.floor(i / 3) * 38, 38, 38, B))),
    // 圓滾一圈，走了三個多直徑
    "g6-perimeter": svg(path("M50 205H440") + rep(4, (i) => path(`M${76 + i * 100} 197V215`)) + dot(76, 155, 50, W) + path("M76 155V205") + `<g opacity=".45">${dot(233, 155, 50, G)}${path("M233 155V105")}</g>` + dot(390, 155, 50, Y) + path("M390 155V205") + path("M76 205H390", "none", `stroke="${C}" stroke-width="7"`)),
    // 拼起來的底是圓周的一半（半徑 70，每片寬 36.65）
    "g6-circle-area": svg(rep(12, (i) => sector(92, 135, 70, i * 30, i * 30 + 30, i % 2 ? Y : G)) + path("M180 135h30m-10-9l10 9l-10 9") + rep(6, (i) => { const w = 36.65, x = 228 + i * w; return path(`M${x} 170L${x + w / 2} 100L${x + w} 170Z`, G) + path(`M${x + w / 2} 100h${w}L${x + w} 170Z`, Y); })),
    "g6-speed": svg(path("M40 122H440M40 214H440") + rep(5, (i) => path(`M${56 + i * 58} 96V108M${56 + i * 34} 188V200`, "none", thin)) + car(346, 114, C) + car(230, 206, B)),
    "g6-scale": svg(path("M44 222L436 27.5M44 222L436 222", "none", dash) + house(122.9, 222, 0.62, Y) + house(250, 222, 1.62, G) + dot(44, 222, 5, K)),
  };
  // 領域（顏色照這個分）：數與計算、量與測量、圖形、資料。沒有列到的新單元用「圖形」的底色，不寫領域。
  const FIELDS = { num: "數與計算", size: "量與測量", form: "圖形與空間", data: "資料與圖表" };
  const LIST = {
    num: "multiplication g3-fractions g4-rounding factors common-factors common-multiples fractions arithmetic-lab g6-gcd g6-fraction g6-ratio",
    size: "capacity weight clock g3-millimeter g3-area g3-volume g4-area area g6-perimeter g6-circle-area g6-speed",
    form: "g3-angle g4-angle g4-triangle circle triangle polygon symmetry solids sphere g6-scale",
    data: "g4-charts",
  };
  const OF = {};
  for (const [f, ids] of Object.entries(LIST)) for (const id of ids.split(" ")) OF[id] = f;
  // 一排放幾張圖：兩張、三張輪流，不留下孤單的一張
  function rows(n) {
    const out = [];
    for (let k = 2; n > 0; k = k === 2 ? 3 : 2) {
      let take = Math.min(k, n);
      if (n - take === 1) take = take === 3 ? 2 : 3;
      out.push(take);
      n -= take;
    }
    return out;
  }
  L.MathArt = { ART, FIELDS, art: (u) => (L.MathPlus && L.MathPlus.get(u.id) ? u.art : ART[u.id] || u.art), field: (id) => OF[id] || (L.MathPlus ? L.MathPlus.field(id) : ""), rows };
})(typeof window !== "undefined" ? window : globalThis);
