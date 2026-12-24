(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 聽句子用的圖卡（2026-12-24）：一句英文話就是一張圖。四張圖只差一個地方，整句都要聽懂才點得對。
  // 每一張 320 × 240，用圖庫的圖加上自己畫的東西拼起來；墨線和小鎮、故事書同一種畫法。
  // 用法：L.TotsCards.draw("wear", { who: "pig", item: "hat", hue: "blue" }) → 一段 svg
  const A = L.TownArt,
    K = L.KidPics,
    S = L.StoryArt;
  if (!A || !K || !S) return;
  const { p, r, c, e, C, INK, PAPER, range } = A;
  const NONE = 'stroke="none"';
  const n1 = (v) => Math.round(v * 10) / 10;
  const line = (d, w = 5, col = INK) => p(d, "none", `stroke="${col}" stroke-width="${w}"`);
  const flip = (cx, inner) => `<g transform="translate(${n1(2 * cx)} 0) scale(-1 1)">${inner}</g>`;
  const turn = (a, x, y, inner) => `<g transform="rotate(${a} ${n1(x)} ${n1(y)})">${inner}</g>`;
  const pic = (name, cx, foot, s) => A.pic(name, cx, foot, s);

  // ---------- 名字 → 圖。臉（頭很大，表情清楚）和站著的各一種 ----------
  const FACE_OF = { cat: "cat-face", dog: "dog-face", cow: "cow-face", pig: "pig-face", horse: "horse-face", rabbit: "rabbit-face", mouse: "mouse-face", tiger: "tiger-face", monkey: "monkey-face", sheep: "ewe", bird: "bird", duck: "duck", fish: "tropical-fish", chick: "front-facing-baby-chick" };
  const STAND = { cat: "cat", dog: "dog", cow: "cow", pig: "pig", rabbit: "rabbit", mouse: "mouse", sheep: "ewe" };
  const WORD = new Map((L.TotsData ? L.TotsData.WORDS : []).flatMap(([, , , , ws]) => ws.filter((x) => x[2][0] !== "@").map(([w, , q]) => [w, q])));
  const nameOf = (w) => (K.has(w) ? w : WORD.get(w) || FACE_OF[w] || w);
  const face = (w) => FACE_OF[w] || nameOf(w);
  const stand = (w) => STAND[w] || nameOf(w);

  // ---------- 背景 ----------
  const sky = (f) => r(-6, -6, 332, 252, f, 0, NONE);
  const BG = {
    plain: () => sky("#fffaf0"),
    room: () => sky("#fbeecb") + r(-6, 178, 332, 70, "#e8c793", 0, NONE) + line("M-6 178H326", 4),
    out: () => sky("#d3eaf3") + p("M-6 180Q80 164 170 174T326 168V246H-6Z", "#bcdc97", NONE) + line("M-6 180Q80 164 170 174T326 168", 4),
    night: () => sky("#1f4159") + [[40, 40], [96, 78], [150, 30], [214, 62], [286, 34], [262, 98], [22, 104]].map(([x, y]) => c(x, y, 2.6, "#f6edc6", NONE)).join("") + p("M-6 186Q80 170 170 180T326 174V246H-6Z", "#3d7a64", NONE) + line("M-6 186Q80 170 170 180T326 174", 4),
    sea: () => sky("#d3eaf3") + p("M-6 128q16 -12 32 0t32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0V246H-6Z", "#8fcbe6", NONE) + line("M-6 128q16 -12 32 0t32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0", 4),
    beach: () => sky("#d3eaf3") + r(-6, 108, 332, 60, "#8fcbe6", 0, NONE) + line("M-6 108H326", 4) + p("M-6 164Q90 150 170 160T326 154V246H-6Z", "#f0dcae", NONE) + line("M-6 164Q90 150 170 160T326 154", 4),
    road: () => sky("#d3eaf3") + p("M-6 150Q80 138 170 146T326 142V246H-6Z", "#bcdc97", NONE) + line("M-6 150Q80 138 170 146T326 142", 4) + r(-6, 192, 332, 60, "#8b9599", 0, NONE) + line("M-6 192H326", 4) + p("M20 222h44M112 222h44M204 222h44M296 222h30", "", `stroke="${PAPER}" stroke-width="6"`),
    snow: () => sky("#c9dbe6") + p("M-6 172Q80 156 170 166T326 160V246H-6Z", "#ffffff", NONE) + line("M-6 172Q80 156 170 166T326 160", 4),
  };
  // 幾個一樣的東西：1–6 個，每一個都一樣大（是數數，不是比大小）
  const SPOTS = {
    1: [[0, 0, 104]], 2: [[-37, 0, 78], [37, 0, 78]], 3: [[0, -72, 72], [-37, 0, 72], [37, 0, 72]], 4: [[-36, -74, 70], [36, -74, 70], [-36, 0, 70], [36, 0, 70]],
    5: [[-26, -68, 58], [26, -68, 58], [-50, 0, 58], [0, 0, 58], [50, 0, 58]], 6: [[-50, -68, 58], [0, -68, 58], [50, -68, 58], [-50, 0, 58], [0, 0, 58], [50, 0, 58]],
  };
  const many = (name, n, x, foot) => SPOTS[n].map(([dx, dy, s]) => pic(name, x + dx, foot + dy, s)).join("");
  const crumbs = (x, y) => [[0, 0], [12, 8], [-8, 14], [6, 22], [18, 26]].map(([a, b]) => c(x + a, y + b, 3, "#c98a4b", NONE)).join("");
  const zzz = (x, y) => [["z", 0, 0, 30], ["z", 20, -22, 38], ["z", 46, -48, 48]].map(([s, a, b, z]) => `<text x="${x + a}" y="${y + b}" font-size="${z}" font-weight="900" font-family="var(--font-sans, sans-serif)" fill="#3f86c4" stroke="${INK}" stroke-width="3" paint-order="stroke">${s}</text>`).join("");
  const notes = (x, y) => pic("musical-note", x, y, 48) + pic("musical-note", x + 34, y - 30, 38);

  // ---------- 有表情的動物（只有頭，自己畫的） ----------
  // 原點在下巴，寬大約 130
  const HEAD = {
    bear: ["#b9794a", (f) => c(-42, -104, 20, f) + c(42, -104, 20, f) + c(-42, -104, 9, "#f0cfa0", NONE) + c(42, -104, 9, "#f0cfa0", NONE), "#f0cfa0"],
    rabbit: ["#f2ece0", (f) => p("M-40 -92Q-58 -176 -34 -184Q-10 -176 -12 -100Z", f) + p("M40 -92Q58 -176 34 -184Q10 -176 12 -100Z", f) + p("M-33 -104Q-42 -158 -32 -164Q-20 -158 -20 -108ZM33 -104Q42 -158 32 -164Q20 -158 20 -108Z", C.pink, NONE), "#ffffff"],
    cat: ["#f2a33c", (f) => p("M-58 -70L-54 -126L-16 -108Z", f) + p("M58 -70L54 -126L16 -108Z", f) + p("M-48 -86L-46 -112L-28 -102ZM48 -86L46 -112L28 -102Z", "#f7c9b8", NONE), "#fbe3b8"],
    dog: ["#d9a870", (f) => p("M-52 -96Q-92 -92 -84 -36Q-66 -20 -52 -52Z", "#8a5a3a") + p("M52 -96Q92 -92 84 -36Q66 -20 52 -52Z", "#8a5a3a"), "#fbeedd"],
    pig: ["#f4a9b8", (f) => p("M-54 -80L-58 -124L-22 -106Z", f) + p("M54 -80L58 -124L22 -106Z", f), "#f7c3cd"],
    panda: ["#fffdf8", () => c(-44, -104, 20, C.dark) + c(44, -104, 20, C.dark), "#fffdf8"],
    monkey: ["#a9713f", (f) => c(-64, -58, 19, f) + c(64, -58, 19, f) + c(-64, -58, 9, "#f0cfa0", NONE) + c(64, -58, 9, "#f0cfa0", NONE), "#f0cfa0"],
    frog: ["#86bf5c", (f) => c(-32, -108, 21, f) + c(32, -108, 21, f), "#e3efc0"],
  };
  const tear = (x, y) => p(`M${x} ${y}q-7 13 0 18q8 -5 0 -18Z`, "#8fcbe6", 'stroke-width="3"');
  // 心情畫在臉上：開心、難過、生氣、想睡、害怕、生病、很熱、很冷
  function head(kind, mood) {
    const [f, ears, belly] = HEAD[kind];
    const skin = mood === "cold" ? "#c3d9e6" : f;
    const base = ears(skin) + (kind === "frog" ? e(0, -56, 72, 52, skin) : c(0, -58, 62, skin));
    const patch = kind === "panda" ? p("M-44 -70a18 22 20 1 0 30 8a18 20 20 0 0 -30 -8ZM44 -70a18 22 -20 1 1 -30 8a18 20 -20 0 1 30 -8Z", C.dark, NONE) : "";
    const snout = kind === "pig" ? e(0, -42, 22, 15, "#ee8fa3") + c(-8, -42, 3.6, INK, NONE) + c(8, -42, 3.6, INK, NONE) : kind === "bear" || kind === "dog" || kind === "monkey" ? e(0, -36, 30, 22, belly, NONE) + e(0, -48, 9, 6.5, INK, NONE) : kind === "rabbit" || kind === "cat" ? p("M-7 -48h14l-7 8Z", C.pink, 'stroke-width="3"') : kind === "panda" ? e(0, -46, 9, 6.5, INK, NONE) : "";
    const eyeW = kind === "frog" ? 32 : 25,
      eyeY = kind === "frog" ? -108 : -66;
    const both = (fn) => fn(-eyeW) + fn(eyeW);
    const white = kind === "panda";
    const ink = white ? "#ffffff" : INK;
    const dot = (k = 6.5) => both((x) => c(x, eyeY, k, ink, NONE));
    const arc = (d) => both((x) => line(`M${x - 11} ${eyeY}${d}`, 5.5, ink));
    const my = kind === "pig" ? -18 : kind === "frog" ? -44 : -26;
    const M = {
      happy: () => arc("q11 -14 22 0") + p(`M-22 ${my - 4}h44q-3 24 -22 24t-22 -24Z`, "#b9322a", 'stroke-width="4.5"') + c(-46, -40, 9, "#f7a99a", NONE) + c(46, -40, 9, "#f7a99a", NONE),
      sad: () => dot() + line(`M${-eyeW - 14} ${eyeY - 14}l22 -9M${eyeW + 14} ${eyeY - 14}l-22 -9`, 5) + line(`M-16 ${my + 14}q16 -18 32 0`, 5.5) + tear(-eyeW - 6, eyeY + 12) + tear(eyeW + 6, eyeY + 12),
      angry: () => dot() + line(`M${-eyeW - 14} ${eyeY - 23}l26 12M${eyeW + 14} ${eyeY - 23}l-26 12`, 7) + line(`M-18 ${my + 12}q18 -14 36 0`, 6) + [[-74, -122], [74, -122]].map(([x, y]) => c(x, y, 9, "#d9dfe2", 'stroke-width="3.5"') + c(x + (x < 0 ? -14 : 14), y - 13, 6, "#d9dfe2", 'stroke-width="3"')).join(""),
      sleepy: () => arc("q11 10 22 0") + e(0, my + 2, 9, 11, "#b9322a", 'stroke-width="4.5"') + `<g transform="translate(52 -104) scale(.86)">${zzz(0, 0)}</g>`,
      scared: () => both((x) => c(x, eyeY, 14, "#fff", 'stroke-width="4.5"') + c(x, eyeY, 4.5, INK, NONE)) + line(`M-20 ${my + 6}l10 -9l10 9l10 -9l10 9`, 5.5) + line("M-86 -30q-8 -10 0 -20t0 -20M86 -30q8 -10 0 -20t0 -20", 5, "#3f86c4"),
      sick: () => arc("q11 9 22 0") + c(-46, -40, 12, "#e9836f", NONE) + c(46, -40, 12, "#e9836f", NONE) + line(`M-14 ${my + 8}q14 -10 28 0`, 5) + turn(-24, 10, my + 8, r(8, my, 66, 13, PAPER, 6) + c(74, my + 6, 9, C.red, 'stroke-width="3.5"')),
      hot: () => dot() + p(`M-13 ${my - 2}h26v16q0 16 -13 16t-13 -16Z`, "#ee8fa3", 'stroke-width="4.5"') + c(-46, -42, 12, "#ee6a55", NONE) + c(46, -42, 12, "#ee6a55", NONE) + tear(-64, -96) + tear(66, -100) + tear(44, -128),
      cold: () => dot() + line(`M-22 ${my + 6}l9 -8l9 8l9 -8l9 8l9 -8`, 5.5) + line("M-82 -84l-12 -8M-84 -60h-15M82 -84l12 -8M84 -60h15", 5, "#3f86c4"),
    };
    return base + patch + snout + (M[mood] || M.happy)();
  }

  // ---------- 小怪獸：眼睛、耳朵、手、腿、牙齒，要幾個就幾個 ----------
  function monster({ part, n, hue = "green", all }) {
    const N = all || { eyes: 2, ears: 2, hands: 2, legs: 2, teeth: 0, [part]: n },
      f = K.HUE[hue];
    const row = (k, gap) => range(k).map((i) => (i - (k - 1) / 2) * gap);
    let s = BG.plain() + e(160, 224, 92, 9, "#e4ddc8", NONE);
    s += row(N.legs, N.legs > 3 ? 30 : 40).map((x) => r(160 + x - 10, 176, 20, 42, f, 6) + p(`M${160 + x - 15} 224h30q0 -16 -15 -16t-15 16Z`, C.sun)).join("");
    // 耳朵沿著頭的弧度長，越外面越歪
    s += row(N.ears, N.ears > 3 ? 27 : 40).map((x) => { const y = 62 + 40 * (x / 60) ** 2; return `<g transform="translate(${n1(160 + x)} ${n1(y)}) rotate(${n1(x * 0.62)})">${p("M-14 4L0 -42L14 4Z", f) + p("M-5 -4L0 -26L5 -4Z", "#ffd9cf", NONE)}</g>`; }).join("");
    // 手：左邊先、右邊後，一層一層
    s += range(N.hands).map((i) => {
      const side = i % 2 ? 1 : -1,
        y = 112 + Math.floor(i / 2) * 32 + (N.hands === 1 ? 10 : 0),
        x = 160 + side * 64;
      return line(`M${x} ${y}q${side * 26} 6 ${side * 36} -20`, 20) + line(`M${x} ${y}q${side * 26} 6 ${side * 36} -20`, 11, f) + c(x + side * 38, y - 24, 13, "#ffd9cf", 'stroke-width="4.5"');
    }).join("");
    s += p("M92 188Q84 60 160 52Q236 60 228 188Q160 206 92 188Z", f);
    const q = N.eyes > 3 ? 14 : N.eyes > 2 ? 17 : N.eyes === 1 ? 27 : 20;
    s += row(N.eyes, q * 2 + 3).map((x) => c(160 + x, 102, q, "#fff", 'stroke-width="4.5"') + c(160 + x, 104, q * 0.42, INK, NONE)).join("");
    s += p("M118 140h84q-4 40 -42 40t-42 -40Z", "#7c2430");
    s += row(N.teeth, 78 / Math.max(4, N.teeth)).map((x) => p(`M${n1(160 + x - 7)} 141h14l-7 17Z`, "#fff", 'stroke-width="3"')).join("");
    return s;
  }

  // ---------- 在哪裡 ----------
  // 每個地方：[背景, 後面那一層, 放的位置 [x, 腳底, 大小], 前面那一層]
  const boxBack = p("M92 138H228L214 122H106Z", "#8a5a3a") + p("M92 138L64 112L92 100L118 122ZM228 138L256 112L228 100L202 122Z", "#e3b27a");
  const boxFront = r(92, 138, 136, 80, "#c98a4b", 3) + r(146, 138, 28, 30, "#f3d9ac", 0, 'stroke-width="4"');
  const boxShut = p("M92 138L108 116H212L228 138Z", "#e3b27a") + r(92, 138, 136, 80, "#c98a4b", 3) + p("M146 138L150 116H170L174 138V160H146Z", "#f3d9ac", 'stroke-width="4"');
  const table = r(54, 128, 212, 17, C.oak, 6) + r(74, 145, 17, 73, C.bark, 3) + r(229, 145, 17, 73, C.bark, 3);
  const chairB = r(100, 46, 14, 172, C.bark, 4) + r(206, 46, 14, 172, C.bark, 4) + r(100, 54, 120, 22, C.oak, 6) + r(100, 88, 120, 16, C.oak, 6);
  const chairF = r(90, 142, 140, 18, C.oak, 6) + r(98, 160, 15, 58, C.bark, 3) + r(207, 160, 15, 58, C.bark, 3);
  const bedB = r(30, 66, 18, 152, C.bark, 6) + r(272, 104, 18, 114, C.bark, 6) + r(48, 112, 224, 34, PAPER, 10) + e(80, 112, 30, 15, "#fff");
  const bedF = p("M108 118Q190 104 272 118V152H108Z", C.red) + r(40, 148, 242, 18, C.oak, 5);
  const treeB = p("M146 218Q154 170 146 130h28q-8 40 0 88Z", C.bark) + p("M160 12c40 -10 70 14 72 44 30 14 28 56 0 66 -22 24 -58 20 -72 6 -14 14 -50 18 -72 -6 -28 -10 -30 -52 0 -66 2 -30 32 -54 72 -44Z", C.leaf);
  const treeF = p("M92 108q12 -20 32 -8q14 -18 36 -2q16 -16 34 0q20 -12 32 10q-20 22 -40 10q-14 16 -34 4q-18 12 -32 -2q-18 8 -28 -12Z", "#4c9449");
  const bagB = line("M130 74q0 -30 30 -30t30 30", 12) + line("M130 74q0 -30 30 -30t30 30", 5, C.sky) + p("M100 104Q160 84 220 104V130H100Z", "#234c70");
  const bagF = p("M96 112H224V196Q224 218 202 218H118Q96 218 96 196Z", C.sky) + r(116, 152, 88, 46, "#6fa8d8", 8) + line("M116 166h88", 4);
  const PLACE = {
    "in the box": ["room", boxBack, [160, 158, 108], boxFront],
    "on the box": ["room", boxShut, [160, 124, 104], ""],
    "behind the box": ["room", "", [160, 168, 116], boxShut],
    "in front of the box": ["room", `<g transform="translate(22 -8)">${boxShut}</g>`, [128, 230, 104], ""],
    "on the table": ["room", table, [160, 134, 104], ""],
    "under the table": ["room", "", [160, 218, 72], table],
    "on the chair": ["room", chairB, [160, 150, 92], chairF],
    "under the chair": ["room", chairB, [160, 219, 60], chairF],
    "on the bed": ["room", bedB, [186, 128, 100], bedF],
    "under the bed": ["room", bedB, [160, 222, 60], bedF],
    "in the tree": ["out", treeB, [160, 112, 88], treeF],
    "under the tree": ["out", treeB, [226, 222, 84], ""],
    "behind the tree": ["out", "", [192, 214, 104], p("M130 220Q142 170 132 120h56q-10 50 2 100Z", C.bark) + p("M160 0c60 -10 104 14 106 50 6 60 -50 82 -106 74 -56 8 -112 -14 -106 -74 2 -36 46 -60 106 -50Z", C.leaf)],
    "in the bag": ["room", bagB, [160, 142, 96], bagF],
    "on the flower": ["out", line("M160 218V120", 14) + line("M160 218V120", 6, C.leaf) + p("M160 190q30 -26 54 -8q-22 24 -54 8Z", C.leaf) + range(7).map((i) => c(160 + 38 * Math.cos((i / 7) * 6.283), 126 + 20 * Math.sin((i / 7) * 6.283), 22, C.pink)).join("") + e(160, 126, 32, 17, C.sun), [160, 130, 76], ""],
    "on the mushroom": ["out", p("M134 218Q142 180 136 158H184Q178 180 186 218Z", "#fbeedd") + p("M76 162Q80 96 160 94Q240 96 244 162Q160 178 76 162Z", C.red) + c(116, 134, 11, "#fff", NONE) + c(160, 146, 13, "#fff", NONE) + c(206, 132, 11, "#fff", NONE), [160, 104, 78], ""],
    "on the rock": ["out", p("M70 218Q66 168 110 156Q134 130 176 142Q230 144 248 218Z", C.stone) + line("M118 180q20 -8 34 4M186 172q18 0 26 12", 4), [160, 150, 84], ""],
    "in the water": ["sea", "", [160, 186, 104], p("M-6 168q16 -12 32 0t32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0V246H-6Z", "#6fb9de", 'fill-opacity=".92"')],
    "on the boat": ["sea", "", [160, 166, 104], p("M62 150H258L230 200H90Z", C.brick) + p("M-6 192q16 -12 32 0t32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0V246H-6Z", "#6fb9de")],
    "on the beach": ["beach", pic("palm-tree", 252, 206, 150), [118, 220, 112], ""],
  };

  // ---------- 開著、關著 ----------
  const OPEN = {
    door: (on) => BG.room() + r(104, 34, 112, 184, on ? "#cfe8f2" : C.bark, 4) + (on ? p("M108 176Q160 160 212 172V214H108Z", "#bcdc97", NONE) + pic("tulip", 160, 212, 62) + p("M104 34L62 54V230L104 218Z", C.oak) + c(72, 140, 5, C.sun) : r(118, 50, 84, 66, C.oak, 4) + r(118, 130, 84, 70, C.oak, 4) + c(204, 130, 7, C.sun)) + r(104, 34, 112, 184, "none", 4),
    window: (on) => BG.room() + r(84, 40, 152, 118, "#bfe0ee", 4) + p("M88 138Q160 112 232 134V154H88Z", "#bcdc97", NONE) + (on ? p("M84 40L36 26V172L84 158ZM236 40L284 26V172L236 158Z", "#dff0f6") + line("M60 33V165M260 33V165M36 98L84 98M236 98L284 98", 4) + `<g transform="translate(0 0)">${pic("butterfly", 160, 122, 62)}</g>` : line("M160 40V158M84 99H236", 7) + line("M104 60l18 -14M180 62l18 -14", 4, "#fff")) + r(84, 40, 152, 118, "none", 4) + r(74, 158, 172, 15, C.oak, 4),
    box: (on) => BG.room() + (on ? boxBack + pic("star", 160, 156, 78) + boxFront : boxShut),
    book: (on) => BG.room() + (on ? p("M160 98Q106 70 46 92V200Q106 178 160 206Q214 178 274 200V92Q214 70 160 98Z", PAPER) + line("M160 98V206M70 118q38 -8 66 4M70 142q38 -8 66 4M184 122q28 -12 66 -4M184 146q28 -12 66 -4", 4.5) : p("M92 66q0 -14 14 -14H228V194H106q-14 0 -14 14Z", C.red) + p("M92 208q0 -14 14 -14H228V214H106q-14 0 -14 -6Z", PAPER) + r(124, 84, 76, 46, PAPER, 5)),
  };

  // ---------- 正在做什麼：動物加上道具 ----------
  const ACT = {
    sleeping: (w) => BG.night() + e(140, 214, 104, 18, "#d9a5b0") + turn(-90, 140, 170, pic(face(w), 152, 224, 116)) + p("M36 218Q40 168 110 176Q176 184 240 218Z", C.sky) + line("M70 200q40 -14 80 2", 4) + zzz(196, 118),
    swimming: (w) => BG.sea() + pic(face(w), 150, 188, 122) + p("M-6 162q16 -12 32 0t32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0V246H-6Z", "#6fb9de") + line("M36 150q-14 -16 -30 -10M44 134q-8 -20 -26 -22M270 150q14 -16 30 -10M262 134q8 -20 26 -22", 5.5, "#fff"),
    running: (w) => BG.road() + flip(186, pic(stand(w), 186, 200, 136)) + line("M22 96h64M10 126h58M26 156h50", 7) + c(100, 192, 10, "#fff", 'stroke-width="4"') + c(80, 182, 7, "#fff", 'stroke-width="4"'),
    singing: (w) => BG.room() + pic(face(w), 124, 214, 136) + turn(-20, 226, 180, pic("studio-microphone", 222, 224, 92)) + notes(232, 90),
    eating: (w) => BG.room() + pic(face(w), 122, 178, 132) + p("M172 178H292Q286 216 232 216T172 178Z", PAPER) + p("M184 178q12 -26 30 -14q18 -22 36 0q22 -8 28 14Z", "#e9b25c") + crumbs(178, 146),
    painting: (w) => BG.room() + line("M206 60L182 222M266 60L290 222", 12) + line("M206 60L182 222M266 60L290 222", 5, C.oak) + r(184, 50, 104, 104, PAPER, 4) + c(214, 84, 13, C.red, NONE) + p("M200 142q22 -34 44 -10t34 -8v18h-78Z", C.leaf, NONE) + c(258, 78, 10, C.sun, NONE) + pic(face(w), 98, 214, 132) + turn(24, 160, 150, r(152, 108, 11, 62, C.oak, 3) + p("M150 110q8 -26 15 0Z", C.red)),
    reading: (w) => BG.room() + pic(face(w), 160, 172, 138) + p("M160 164Q112 142 58 158V224Q112 208 160 230Q208 208 262 224V158Q208 142 160 164Z", C.red) + p("M160 160Q114 138 66 152V214Q114 200 160 222Q206 200 254 214V152Q206 138 160 160Z", PAPER) + line("M160 160V222", 4),
    dancing: (w) => BG.room() + e(160, 212, 74, 10, "#d8b27c", NONE) + turn(-14, 160, 200, pic(stand(w), 160, 206, 132)) + notes(62, 116) + notes(238, 96) + line("M74 188q-16 8 -10 22M250 188q16 8 10 22", 5),
    cooking: (w) => BG.room() + pic(face(w), 112, 212, 132) + p("M66 88q-22 -34 14 -40q10 -26 36 -14q30 -10 38 18q28 12 4 40Z", "#fff") + r(68, 84, 88, 20, "#fff", 4) + p("M192 158H288V196Q288 218 266 218H214Q192 218 192 196Z", C.slate) + r(184, 146, 112, 15, C.slate, 7) + line("M182 176h-14M298 176h14", 10) + line("M222 134q-10 -14 0 -26t0 -26M256 134q-10 -14 0 -26t0 -26", 5.5, "#fff"),
    "riding a bike": (w) => BG.road() + pic("bicycle", 164, 214, 158) + pic(face(w), 158, 126, 92) + line("M18 122h42M8 148h38", 7),
  };

  // ---------- 天氣 ----------
  const drops = (n) => range(n).map((i) => line(`M${18 + ((i * 47) % 300)} ${70 + ((i * 61) % 120)}l-7 18`, 5, "#3f86c4")).join("");
  const WEATHER = {
    "in the sun": (w) => BG.out() + pic("sun", 254, 96, 88) + pic(face(w), 126, 216, 124) + line("M100 158h22M136 158h22M122 156h14", 7) + r(92, 146, 34, 22, C.dark, 8) + r(132, 146, 34, 22, C.dark, 8),
    "in the rain": (w) => sky("#aebfc9") + p("M-6 180Q80 164 170 174T326 168V246H-6Z", "#94b48a", NONE) + line("M-6 180Q80 164 170 174T326 168", 4) + pic("cloud", 84, 92, 104) + pic("cloud", 230, 84, 92) + pic(face(w), 160, 222, 118) + drops(16),
    "in the snow": (w) => BG.snow() + pic(face(w), 160, 220, 124) + range(18).map((i) => c(16 + ((i * 53) % 296), 22 + ((i * 37) % 150), 6, "#fff", 'stroke-width="2.6"')).join(""),
    "in the wind": (w) => BG.out() + turn(-10, 160, 210, pic(face(w), 160, 216, 124)) + line("M10 60h92q26 0 22 -20t-24 -8M14 96h58M206 74h70q24 0 22 -20t-22 -8M224 112h84", 6) + turn(40, 262, 150, pic("fallen-leaf", 262, 170, 46)) + turn(-20, 54, 150, pic("fallen-leaf", 48, 166, 42)),
  };

  // ---------- 一張一張 ----------
  const bust = (name, mood, x, k = 1.18, pose) => `<g transform="translate(${x} ${n1(250 + 12 * k)}) scale(${k})">${S.who(name, mood, pose)}</g>`;
  const KID = { boy: "小杉", girl: "小羽", man: "爸爸", woman: "媽媽", grandpa: "阿公", grandma: "阿嬤" };
  const DRAW = {
    one: ({ w }) => BG.plain() + e(160, 214, 88, 9, "#e9e0c8", NONE) + pic(nameOf(w), 160, 212, 176),
    size: ({ w, big }) => BG.out() + (big ? pic(nameOf(w), 146, 220, 204) : pic(nameOf(w), 146, 214, 74)) + pic("tulip", 286, 218, 48),
    tint: ({ w, hue, big }) => (big === undefined ? BG.plain() + e(160, 214, 88, 9, "#e9e0c8", NONE) + pic(`#${w}-${hue}`, 160, 214, 180) : BG.out() + pic(`#${w}-${hue}`, 146, big ? 224 : 216, big ? 208 : 82) + pic("tulip", 286, 218, 48)),
    many: ({ w, n }) => BG.plain() + `<g transform="translate(160 ${n > 2 ? 212 : 186}) scale(1.34)">${many(nameOf(w), n, 0, 0)}</g>`,
    has: ({ who, w, n = 1, hue }) => BG.room() + pic(face(who), 88, 216, 140) + (hue ? pic(`#${w}-${hue}`, 236, 212, 124) : many(nameOf(w), n, 238, n > 2 ? 212 : 204)),
    eat: ({ who, w }) => BG.out() + pic(face(who), 112, 214, 150) + pic(nameOf(w), 226, 186, 100) + crumbs(182, 168),
    like: ({ who, yes, w }) =>
      sky(yes ? "#fdf1cf" : "#e3ecef") + bust(KID[who], yes ? "happy" : "sad", 82, 1.18, yes ? "up,down" : "down,down") + c(148, 128, 7, PAPER, 'stroke-width="4"') + c(162, 108, 11, PAPER, 'stroke-width="4"') + p("M176 84Q172 34 222 32Q300 24 306 82Q308 136 250 138Q182 144 176 84Z", PAPER) + pic(nameOf(w), 241, 130, 88) +
      (yes ? pic("red-heart", 282, 200, 66) : c(282, 176, 29, C.red) + line("M270 164l24 24M294 164l-24 24", 9, "#fff")),
    tray: ({ a, b }) => BG.room() + e(160, 194, 142, 30, "#d9dfe2") + e(160, 188, 128, 23, PAPER, 'stroke-width="4"') + pic(nameOf(a), 98, 192, 104) + pic(nameOf(b), 222, 192, 104),
    pair: ({ a, b }) => BG.out() + pic(nameOf(a), 92, 216, 134) + pic(nameOf(b), 230, 216, 134),
    hang: ({ a, b }) => BG.out() + line("M-6 44Q160 70 326 44", 5) + [[a, 92], [b, 228]].map(([w, x]) => r(x - 30, 48, 9, 24, C.oak, 3) + r(x + 21, 48, 9, 24, C.oak, 3) + pic(nameOf(w), x, 188, 126)).join(""),
    wear: ({ who, item, hue = "red" }) => {
      const x = 160,
        low = who === "sheep" || who === "bird" || who === "duck";
      const body = BG.plain() + pic(face(who), x, 232, low ? 150 : 166);
      if (item === "glasses") return body + pic("glasses", x, 190, 128);
      if (item === "scarf") return body + p("M88 206Q160 234 232 206L238 226Q160 256 82 226Z", K.HUE[hue]) + p("M196 218L220 246L190 250L180 224Z", K.HUE[hue]) + line("M112 214l-4 18M142 222l-2 18M178 222l2 14M208 214l4 14", 4);
      return body + pic(`#hat-${hue}`, x, 116, 122);
    },
    monster,
    place: ({ w, at }) => {
      const [bg, back, [x, y, s], front] = PLACE[at];
      return BG[bg]() + back + pic(nameOf(FACE_OF[w] || w), x, y, s) + front;
    },
    open: ({ w, on }) => OPEN[w](on),
    light: ({ on }) => sky(on ? "#fff0b8" : "#2c3d4a") + r(-6, 190, 332, 60, on ? "#e8c793" : "#1f2c36", 0, NONE) + line("M-6 190H326", 4) + (on ? p("M100 104L40 200H280L220 104Z", "#fff8dc", NONE) : "") + line("M160 104V204", 14) + line("M160 104V204", 6, C.oak) + e(160, 208, 46, 9, C.oak) + p("M112 108L132 44H188L208 108Z", on ? C.sun : "#6d7f8a"),
    ride: ({ who, w }) => {
      const [bg, x, y, z, vx, vy, vs, front] = RIDE[w];
      const a = pic(face(who), x, y, z),
        b = pic(nameOf(w), vx, vy, vs);
      return BG[bg]() + (front ? b + a : a + b);
    },
    act: ({ who, doing }) => ACT[doing](who),
    feel: ({ who, mood }) => (mood === "hot" ? BG.out() + pic("sun", 278, 78, 70) : mood === "cold" ? BG.snow() : BG.plain()) + `<g transform="translate(160 218) scale(1.12)">${head(who, mood)}</g>`,
    weather: ({ who, at }) => WEATHER[at](who),
    sky: ({ w, n }) => (w === "star" || w === "rocket" ? BG.night() : BG.out()) + { 1: [[160, 128]], 2: [[92, 120], [228, 112]], 3: [[70, 100], [160, 142], [250, 96]], 4: [[62, 84], [252, 78], [116, 154], [208, 150]], 5: [[50, 84], [160, 76], [270, 84], [104, 152], [216, 150]] }[n].map(([x, y]) => pic(nameOf(w), x, y, n > 3 ? 70 : n > 1 ? 86 : 110)).join(""),
  };
  // 坐在上面：[背景, 動物的 x, 腳底, 大小, 車子的 x, 腳底, 大小, 動物畫在前面嗎]
  const RIDE = {
    car: ["road", 164, 142, 96, 160, 220, 170], bus: ["road", 160, 112, 88, 160, 224, 164], train: ["road", 176, 104, 84, 160, 220, 158], truck: ["road", 128, 112, 88, 160, 222, 172], "fire truck": ["road", 176, 112, 84, 160, 222, 168],
    boat: ["sea", 112, 154, 92, 160, 216, 158], plane: ["out", 160, 124, 84, 160, 214, 196, 1], helicopter: ["out", 122, 162, 76, 164, 216, 190, 1], rocket: ["night", 176, 136, 78, 160, 236, 196, 1], bike: ["road", 158, 126, 92, 164, 214, 158],
  };
  const draw = (kind, o = {}) => (DRAW[kind] ? `<svg class="tc tn-it" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${DRAW[kind](o)}</svg>` : "");
  L.TotsCards = { draw, head, kinds: Object.keys(DRAW), PLACES: Object.keys(PLACE), ACTS: Object.keys(ACT), WEATHERS: Object.keys(WEATHER), HEADS: Object.keys(HEAD), RIDES: Object.keys(RIDE), KID, nameOf };
})(typeof window !== "undefined" ? window : globalThis);
