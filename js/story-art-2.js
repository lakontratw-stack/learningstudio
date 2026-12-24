(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 英文小書（js/tots-books.js）用的東西（2026-12-24）。畫法和 js/story-art.js 一樣：原點在腳底中間，墨線 5。
  const A = L.TownArt,
    S = L.StoryArt;
  if (!A || !S) return;
  const { C, INK, PAPER, p, r, c, e, pic, range } = A;
  const { FACE, HAT, beast, line, tube, G } = S;
  const NONE = 'stroke="none"';
  const HUE = L.KidPics.HUE;
  const n1 = (v) => Math.round(v * 10) / 10;

  // 兔子：毛會變成踩到的顏色
  const FUR = { white: "#fbf7ee", red: "#e8604f", orange: "#f08a35", brown: "#8a5f42", yellow: "#f7c93c", blue: "#6fa8d8", green: "#7fb765" };
  const splash = (hue) => p("M-112 0Q-130 -20 -92 -26Q-84 -44 -44 -34Q-10 -52 34 -36Q74 -48 88 -26Q132 -22 112 0Q0 14 -112 0Z", FUR[hue] || HUE[hue]) + line("M-62 -18q16 -8 34 -2M30 -22q18 -6 32 2", 5, "#fff");

  // 雪人：0 只有身體、1 眼睛、2 鼻子、3 嘴巴、4 手、5 鼻子不見了、6 香蕉鼻子
  function snowman(k = "0") {
    const n = Number(k),
      nose = n >= 2 && n !== 5;
    return (
      (n >= 4 ? tube("M-46 -92L-104 -128M-88 -118L-98 -146M-94 -122L-118 -118", "#8a5a3a", 6) + tube("M46 -92L104 -128M88 -118L98 -146M94 -122L118 -118", "#8a5a3a", 6) : "") +
      c(0, -58, 60, "#ffffff") + c(0, -150, 44, "#ffffff") + p("M-34 -126Q0 -108 34 -126L38 -112Q0 -92 -38 -112Z", C.red) + p("M20 -112L36 -76L20 -74L8 -104Z", C.red) + c(0, -72, 5, INK, NONE) + c(0, -46, 5, INK, NONE) +
      (n >= 1 ? c(-16, -160, 6, INK, NONE) + c(16, -160, 6, INK, NONE) : "") +
      (n >= 3 ? range(5).map((i) => c(-18 + i * 9, -130 + [0, 5, 7, 5, 0][i], 3, INK, NONE)).join("") : "") +
      (nose ? (n === 6 ? `<g transform="translate(-4 -124) rotate(-52)">${pic("banana", 20, 2, 52)}</g>` : p("M-4 -154L56 -144L-4 -138Z", C.orange)) : "")
    );
  }

  // 小船：只有前面的船身（鴨子站在後面）
  const hull = () => p("M-190 -74H190L150 0H-146Z", C.brick) + line("M-178 -50H178", 7, "#f7dfb5") + p("M-190 -74H190V-60H-190Z", C.oak);
  // 八隻腳的章魚，要穿幾隻襪子就穿幾隻
  function octo(k = "0", mood = "happy") {
    const n = Number(k),
      f = "#ef7d6a",
      X = [-154, -110, -66, -22, 22, 66, 110, 154],
      hues = ["red", "blue", "yellow", "green", "orange", "purple", "pink", "blue"];
    const legs = X.map((x) => tube(`M${x * 0.32} -70Q${x * 0.86} -66 ${x} -14`, f, 17)).join("");
    const socks = X.slice(0, n).map((x, i) => p(`M${x - 13} -34h26v18q10 2 10 16h-36Z`, HUE[hues[i]]) + line(`M${x - 13} -28h26`, 5, "#fff")).join("");
    return legs + p("M-64 -66Q-84 -196 0 -200Q84 -196 64 -66Q0 -44 -64 -66Z", f) + `<g transform="translate(0 -118) scale(1.35)">${FACE[mood]()}</g>` + socks;
  }
  const fishy = (hat) => pic("#fish-yellow", 0, 0, 150) + (hat ? G(20, -92, 1, HAT.top()) : "");
  // 太陽、月亮：有臉的
  const rays = (q, k) => range(12).map((i) => { const a = (i * Math.PI) / 6; return line(`M${n1(q * Math.cos(a))} ${n1(-110 + q * Math.sin(a))}L${n1(k * Math.cos(a))} ${n1(-110 + k * Math.sin(a))}`, 12) + line(`M${n1(q * Math.cos(a))} ${n1(-110 + q * Math.sin(a))}L${n1(k * Math.cos(a))} ${n1(-110 + k * Math.sin(a))}`, 6, C.orange); }).join("");
  const sunny = (mood = "happy") => rays(86, 108) + c(0, -110, 72, C.sun) + `<g transform="translate(0 -112) scale(1.55)">${FACE[mood]()}</g>`;
  const moony = (mood = "calm") => p("M40 -206A98 98 0 1 0 74 -40A82 82 0 1 1 40 -206Z", "#fbeeb4") + `<g transform="translate(-34 -112) scale(1.05)">${FACE[mood]()}</g>`;

  // 司機：車窗裡看得到他（sleep 睡著了）
  const driver = (mood = "smile") =>
    r(-150, -176, 300, 152, "#f0c243", 26) + r(-126, -158, 252, 92, "#cfe8f2", 12) + G(-4, -92, 1.05, p("M-46 44Q-44 6 0 4Q44 6 46 44Z", "#9cc4dc") + c(0, -20, 31, C.skin) + `<g transform="translate(0 -20)">${FACE[mood]()}${HAT.cap("#2f6a8c")}</g>`) + r(-126, -158, 252, 92, "none", 12) + r(-150, -58, 300, 34, "#f0c243", 0, NONE) + line("M-150 -58H150", 5) + c(-104, -40, 13, "#fff6d0") + c(104, -40, 13, "#fff6d0") + r(-44, -50, 88, 20, C.dark, 5) + r(-128, -24, 44, 24, C.dark, 8) + r(84, -24, 44, 24, C.dark, 8) + (mood === "sleep" ? [["z", 60, -188, 34], ["z", 86, -212, 44], ["z", 118, -240, 56]].map(([t, x, y, q]) => `<text x="${x}" y="${y}" font-size="${q}" font-weight="900" font-family="sans-serif" fill="#3f86c4">${t}</text>`).join("") : "");

  // 積木塔：高的、倒下來的
  const cube = (x, y, k, s = 44) => r(x - s / 2, y - s, s, s, HUE[["red", "blue", "yellow", "green", "orange", "purple"][k % 6]], 5) + r(x - s / 4, y - s * 0.75, s / 2, s / 2, "rgba(255,255,255,.45)", 3, NONE);
  const blocks = (how = "up") =>
    how === "down"
      ? [[-110, 0, 0], [-58, -2, 1], [0, 0, 2], [54, 0, 3], [112, 0, 4], [-20, -44, 5], [84, -44, 1]].map(([x, y, k], i) => `<g transform="rotate(${[0, 14, 0, -8, 0, 24, -18][i]} ${x} ${y - 22})">${cube(x, y, k)}</g>`).join("")
      : [[-48, 0], [0, 0], [48, 0], [-24, -46], [24, -46], [0, -92], [0, -138], ...(how === "big" ? [[0, -184], [0, -230]] : [])].map(([x, y], k) => cube(x, y, k)).join("");

  // 大蘿蔔：in 還在土裡、out 拔出來了（兔子抓著另一頭）
  const top = () => [[-62, -96, -26], [-30, -130, -12], [0, -142, 0], [32, -128, 12], [62, -92, 26]].map(([x, y, a]) => p(`M0 0Q${x * 0.4 - 12} ${y * 0.6} ${x} ${y}Q${x * 0.7 + 14} ${y * 0.5} 0 0Z`, a % 24 ? "#6fae5c" : C.leaf)).join("");
  const carrotIn = () => G(0, -34, 1.2, top()) + p("M-44 -30Q0 -56 44 -30V0H-44Z", C.orange) + p("M-134 0Q-118 -24 -44 -20Q0 -8 44 -20Q118 -24 134 0Z", "#8a5a3a");
  const carrotOut = () => G(-96, -96, 0.9, `<g transform="rotate(-70)">${top()}</g>`) + p("M-104 -132Q-60 -150 8 -126Q90 -100 150 -84Q96 -66 8 -66Q-70 -64 -104 -76Q-120 -104 -104 -132Z", C.orange) + line("M-52 -130q8 14 2 26M0 -118q8 14 2 26M44 -84q6 -8 2 -18", 4, "#c96a1e");

  // 小老鼠穿大人的東西
  const mouseIn = (what) => {
    const m = (x, y, s) => pic("mouse-face", x, y, s);
    if (what === "coat") return pic("coat", 0, 0, 230) + m(0, -168, 84);
    if (what === "hat") return p("M-24 0q24 -14 48 0Z", "#c9c6bd") + pic("womans-hat", 0, -10, 210) + tube("M34 -10q40 6 62 -8", "#c9a0a8", 5);
    if (what === "shoe") return m(24, -58, 84) + pic("running-shoe", 0, 0, 230);
    return m(0, -106, 104) + p("M-46 -118H46V-34Q46 -4 14 0H-10Q-46 -2 -46 -34Z", C.red) + r(-52, -132, 104, 28, PAPER, 9) + line("M-46 -74H46", 9, "#fff") + line("M-46 -118V-34Q-46 -2 -10 0H14Q46 -4 46 -34V-118", 5);
  };
  // 紙袋：full 裝滿、torn 破了
  const bag = (how = "full") =>
    (how === "full" ? pic("red-apple", -30, -112, 58) + pic("red-apple", 24, -118, 58) + pic("banana", 0, -138, 56) : "") + p(how === "torn" ? "M-62 0L-58 -124L58 -124L62 0L30 0L14 -34L-6 0L-22 -26L-34 0Z" : "M-62 0L-58 -124H58L62 0Z", "#d0a566") + line("M-58 -96H58", 4, "#a97f42") + p("M-22 -124q0 -36 22 -36t22 36", "none", 'stroke-width="7"');
  // 空的櫃子
  const cupboard = () => r(-110, -230, 220, 230, C.bark, 8) + r(-94, -214, 188, 94, "#fbeecb", 3) + r(-94, -110, 188, 94, "#fbeecb", 3) + line("M-94 -164H94M-94 -62H94", 7, C.oak) + pic("spider", 52, -168, 40) + line("M52 -214V-206", 3);
  // 三明治塔
  const sand = () => range(3).map((k) => G(0, -k * 58, 1, r(-86, -22, 172, 22, "#e9b25c", 10) + p("M-90 -22q22 -14 45 0t45 0 45 0 45 0v-8h-180Z", C.leaf) + r(-82, -42, 164, 12, C.sun, 3))).join("") + r(-86, -196, 172, 24, "#e9b25c", 12) + line("M0 -196v-34", 5) + c(0, -236, 9, C.red);
  // 房子（貓在屋頂上的時候用）
  const home = () => r(-130, -150, 260, 150, C.cream, 4) + p("M-156 -146L0 -246L156 -146Z", C.brick) + r(-28, -92, 56, 92, C.bark, 4) + c(16, -44, 4.5, C.sun) + r(-108, -112, 56, 50, C.pale, 4) + r(52, -112, 56, 50, C.pale, 4) + line("M-80 -112v50M-108 -87h56M80 -112v50M52 -87h56", 4);
  // 獅子：趴著睡（sleep）、醒著（happy）、大吼（roar）
  function lion(mood = "sleep") {
    const mane = range(14).map((i) => c(n1(-58 + 74 * Math.cos((i / 14) * 6.283)), n1(-104 + 70 * Math.sin((i / 14) * 6.283)), 21, "#9a5a2c")).join("");
    const face = mood === "roar" ? line("M-22 -14l12 6M22 -14l-12 6", 6) + c(-12, 0, 4.5, INK, NONE) + c(12, 0, 4.5, INK, NONE) + p("M-19 12H19Q19 42 0 42T-19 12Z", "#7c2430") + p("M-14 12h9l-4 9ZM14 12h-9l4 9Z", "#fff", 'stroke-width="2.500"') : FACE[mood]();
    return tube("M150 -26Q206 -30 196 -84", "#e3a13c", 11) + c(195, -92, 14, "#9a5a2c") + p("M-20 0Q-30 -84 60 -88Q156 -90 160 0Z", "#f0b04a") + r(84, -26, 62, 26, "#f0b04a", 13) + mane + c(-58, -104, 62, "#f7bd55") + e(-58, -86, 32, 24, "#fbe3b8", NONE) + `<g transform="translate(-58 -106) scale(1.42)">${face}</g>` + (mood === "roar" ? "" : e(-58, -100, 9, 6.500, INK, NONE)) + r(-108, -28, 58, 28, "#f0b04a", 14) + r(-46, -28, 58, 28, "#f0b04a", 14) + (mood === "sleep" ? [["z", 6, -190, 32], ["z", 34, -214, 42], ["z", 68, -244, 54]].map(([t, x, y, q]) => `<text x="${x}" y="${y}" font-size="${q}" font-weight="900" font-family="sans-serif" fill="#3f86c4">${t}</text>`).join("") : "");
  }
  // 咬著東西的狗
  const dogWith = (what, s = 74) => pic("dog", 0, 0, 190) + `<g transform="rotate(-10 -96 -84)">${pic(what, -96, -44, s)}</g>`;
  // 鑰匙掛在脖子上的狗
  const dogKey = () => G(0, -58, 1, pic("dog-face", 0, -6, 180) + p("M-58 -26Q0 14 58 -26L62 -8Q0 34 -62 -8Z", C.red) + pic("key", 0, 60, 60));
  // 白板上的家：動物園的門
  const gate = () => r(-150, -190, 26, 190, C.wood, 4) + r(124, -190, 26, 190, C.wood, 4) + p("M-166 -176Q0 -260 166 -176V-134Q0 -216 -166 -134Z", C.leaf) + `<text x="0" y="-172" text-anchor="middle" font-size="54" font-weight="900" font-family="sans-serif" fill="${PAPER}">ZOO</text>` + range(9).map((i) => p(`M${-124 + i * 28} 0V-60l10 -12l10 12V0Z`, PAPER)).join("");
  // 三層的生日蛋糕
  const cake = () => r(-104, -56, 208, 56, "#f7c3cd", 8) + r(-72, -104, 144, 50, PAPER, 8) + p("M-104 -44q17 20 35 0t35 0 34 0 35 0 35 0 34 0V-56H-104Z", C.red, NONE) + line("M-104 -44q17 20 35 0t35 0 34 0 35 0 35 0 34 0", 4) + [-44, 0, 44].map((x, i) => r(x - 5, -138, 10, 34, [C.sky, C.sun, C.leaf][i], 3) + p(`M${x} -162q-11 12 0 22q11 -10 0 -22Z`, C.orange)).join("");
  // 鍋子裡的湯
  const soup = () => p("M-96 -96H96V-30Q96 0 64 0H-64Q-96 0 -96 -30Z", C.slate) + e(0, -96, 96, 22, C.orange) + c(-34, -98, 9, "#e2612a", 'stroke-width="3.5"') + c(26, -92, 9, "#e2612a", 'stroke-width="3.5"') + line("M-96 -72h-22M96 -72h22", 12) + line("M-30 -132q-14 -18 0 -34t0 -34M30 -132q-14 -18 0 -34t0 -34", 6, "#fff");

  Object.assign(S.PROP, {
    兔: (hue = "white", mood = "happy", pose = "") => beast("rabbit", FUR[hue], hue === "white" ? C.pink : "#fbe3d8", { face: mood, l: pose.includes("l"), r: pose.includes("r") }),
    潑: (hue = "red") => splash(hue),
    雪人: snowman,
    船身: hull,
    八腳: octo,
    魚: (x = "") => fishy(x === "hat"),
    日: sunny,
    月: moony,
    雨雲: (mood = "happy") => S.cloudy("#a9bcc7", mood, 1.05) + range(5).map((i) => line(`M${-64 + i * 32} 14l-8 26`, 7, C.sky)).join(""),
    彩虹臉: () => S.PROP.彩虹() + `<g transform="translate(0 -150) scale(1.1)">${FACE.happy()}</g>`,
    司機: driver,
    積木: blocks,
    蘿蔔: (x = "in") => (x === "out" ? carrotOut() : carrotIn()),
    鼠穿: mouseIn,
    紙袋果: bag,
    空櫃: cupboard,
    三明治: sand,
    屋: home,
    狗咬: (w = "book") => dogWith({ book: "closed-book", ruler: "straight-ruler", pencil: "pencil", shoe: "running-shoe" }[w]),
    狗鑰匙: dogKey,
    園門: gate,
    蛋糕: cake,
    湯: soup,
    獅: lion,
    襪子: () => p("M-34 -150H30V-70Q30 -56 50 -50Q92 -40 92 -18Q92 0 70 0H-4Q-34 0 -34 -30Z", C.red) + p("M50 -50Q92 -40 92 -18Q92 0 70 0H34Q30 -30 50 -50Z", "#b9322a") + r(-42, -166, 80, 28, PAPER, 9) + line("M-34 -106H30", 9, "#fff"),
    問號: () => c(0, -60, 54, C.sun) + `<text x="0" y="-32" text-anchor="middle" font-size="84" font-weight="900" font-family="sans-serif" fill="${INK}">?</text>`,
    醫貓: () => pic("cat-face", 0, 0, 170) + r(-58, -150, 116, 30, PAPER, 8) + p("M-8 -148h16v9h9v10h-9v9h-16v-9h-9v-10h9Z", C.red, NONE),
    長頸氣球: () => pic("giraffe", 0, 0, 250) + line("M-26 -150Q-70 -190 -84 -232", 4) + pic("#balloon-red", -86, -216, 104),
  });
  Object.assign(S.TALL, {
    兔: 236, 潑: 52, 雪人: 206, 船身: 76, 八腳: 204, 魚: { "": 150, hat: 196 }, 日: 222, 月: 210, 雨雲: 160, 彩虹臉: 200, 司機: 204, 積木: { "": 184, big: 276, down: 110 }, 蘿蔔: { "": 205, out: 160 },
    鼠穿: { "": 215, coat: 250, shoe: 230 }, 紙袋果: 195, 空櫃: 232, 三明治: 245, 屋: 248, 狗咬: 190, 狗鑰匙: 236, 園門: 250, 蛋糕: 165, 湯: 205, 襪子: 166, 獅: { "": 196, sleep: 250 }, 問號: 116, 醫貓: 170, 長頸氣球: 320,
  });
})(typeof window !== "undefined" ? window : globalThis);
