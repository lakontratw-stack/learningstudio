(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 立體書的圖（2026-12-23）：故事裡的人、動物、東西，和封面。
  // 全部自己畫（圖庫的小圖來自 Fluent Emoji，見 js/kid-pics.js）；原點在腳底中間，墨線 5，和小鎮的圖同一種畫法。
  // 名字怎麼寫：圖庫的名字直接用；「who:阿哲:shock」是人（後面是表情，可以再加 :動作）；「名字:參數」是下面 PROP 裡的東西。
  const A = L.TownArt,
    K = L.KidPics;
  const { C, INK, PAPER, p, r, c, e, t, pic, board, awning, range } = A;
  const NONE = 'stroke="none"';
  const n1 = (v) => Math.round(v * 10) / 10;
  const G = (x, y, s, inner, rot) => `<g transform="translate(${n1(x)} ${n1(y)})${rot ? ` rotate(${rot})` : ""}${s !== 1 ? ` scale(${s})` : ""}">${inner}</g>`;
  const line = (d, w = 5, col = INK) => p(d, "none", `stroke="${col}" stroke-width="${w}"`);
  // 粗的線加墨色外框：手、辮子、繩子
  const tube = (d, col, w = 11) => line(d, w + 9) + line(d, w, col);

  // ---------- 表情（以臉的中心為原點，半徑 30 左右） ----------
  const eyes = {
    dot: () => c(-11, 1, 3.8, INK, NONE) + c(11, 1, 3.8, INK, NONE),
    happy: () => line("M-16 3q5 -8 10 0M6 3q5 -8 10 0", 4),
    shut: () => line("M-16 0q5 6 10 0M6 0q5 6 10 0", 4),
    wide: () => c(-11, 0, 8, "#fff", 'stroke-width="3.5"') + c(11, 0, 8, "#fff", 'stroke-width="3.5"') + c(-10, 1, 3.4, INK, NONE) + c(12, 1, 3.4, INK, NONE),
    side: () => c(-8, 1, 3.8, INK, NONE) + c(14, 1, 3.8, INK, NONE),
    down: () => c(-11, 5, 3.6, INK, NONE) + c(11, 5, 3.6, INK, NONE) + line("M-17 0q6 -4 11 0M6 0q6 -4 11 0", 3),
  };
  const mouth = {
    smile: () => line("M-7 12q7 6 14 0", 3.8),
    grin: () => p("M-10 10h20q-1 12 -10 12t-10 -12Z", "#b9322a", 'stroke-width="3.5"'),
    o: () => e(0, 15, 4.6, 6, "#b9322a", 'stroke-width="3.2"'),
    sad: () => line("M-7 17q7 -7 14 0", 3.8),
    flat: () => line("M-6 14h12", 3.8),
    wavy: () => line("M-9 15q4 -5 9 0t9 0", 3.6),
    tiny: () => line("M-3 13q3 3 6 0", 3.6),
  };
  const brow = {
    up: () => line("M-17 -13q6 -5 11 -2M6 -15q6 -3 11 2", 3.4),
    sad: () => line("M-18 -8l11 -5M7 -13l11 5", 3.4),
    angry: () => line("M-18 -13l12 5M6 -8l12 -5", 3.8),
    lift: () => line("M-17 -9q6 -2 11 0M6 -16q6 -4 11 0", 3.4),
  };
  const cheeks = c(-20, 10, 5, "#f7a99a", NONE) + c(20, 10, 5, "#f7a99a", NONE);
  const FACE = {
    smile: () => cheeks + eyes.dot() + mouth.smile(),
    happy: () => cheeks + eyes.happy() + mouth.grin(),
    calm: () => eyes.shut() + mouth.smile(),
    sleep: () => cheeks + eyes.shut() + mouth.tiny(),
    shock: () => eyes.wide() + brow.up() + mouth.o(),
    sad: () => eyes.down() + brow.sad() + mouth.sad(),
    cry: () => eyes.shut() + brow.sad() + mouth.sad() + p("M-17 8q-5 9 0 12q6 -3 0 -12ZM17 8q-5 9 0 12q6 -3 0 -12Z", C.water, 'stroke-width="3"'),
    worry: () => eyes.dot() + brow.sad() + mouth.wavy(),
    angry: () => eyes.dot() + brow.angry() + mouth.flat(),
    think: () => eyes.side() + brow.lift() + mouth.flat(),
    look: () => eyes.down() + mouth.tiny(),
    shut: () => line("M-18 -6l9 6l-9 6M18 -6l-9 6l9 6", 4) + cheeks + mouth.o(), // 用力憋氣
  };

  // ---------- 頭髮（以頭的中心為原點，頭半徑 31） ----------
  const HAIR = {
    short: (h) => ({ f: p("M-32 -2a32 33 0 0 1 64 0q-6 -12 -10 -13q-14 6 -30 2q-14 -2 -24 11Z", h) }),
    spike: (h) => ({ f: p("M-32 0q-6 -18 4 -26q-2 -8 8 -8q4 -10 14 -5q8 -8 16 2q12 -2 14 10q10 8 8 27q-6 -14 -12 -14l-8 8l-6 -9l-9 9l-6 -9l-9 9q-8 -4 -14 6Z", h) }),
    side: (h) => ({ f: p("M-32 2a32 34 0 0 1 64 -2q-8 -10 -14 -20q-18 14 -44 12Z", h) }),
    bob: (h) => ({ b: p("M-38 26q-4 -62 38 -62t38 62q-8 8 -18 4h-40q-10 4 -18 -4Z", h), f: p("M-31 0a31 32 0 0 1 62 0q-14 -4 -20 -16q-14 14 -42 16Z", h) }),
    long: (h) => ({ b: p("M-36 56q-6 -92 36 -92t36 92q-16 8 -36 4t-36 -4Z", h), f: p("M-31 0a31 32 0 0 1 62 0q-10 -4 -16 -16q-16 14 -46 16Z", h) }),
    pony: (h) => ({ b: tube("M26 -16q34 0 26 46", h, 15), f: p("M-32 -1a32 33 0 0 1 64 0q-12 -4 -18 -16q-14 14 -46 16Z", h) + c(29, -17, 6, C.red) }),
    braids: (h) => ({ b: tube("M-29 12q-12 16 -8 44", h, 13) + tube("M29 12q12 16 8 44", h, 13), f: p("M-32 4a32 34 0 0 1 64 0q-14 -6 -32 -24q-16 20 -32 24Z", h) + c(-37, 48, 5, C.red) + c(37, 48, 5, C.red) }),
    buns: (h) => ({ b: c(-25, -28, 13, h) + c(25, -28, 13, h), f: p("M-32 2a32 34 0 0 1 64 0q-14 -6 -32 -22q-16 18 -32 22Z", h) }),
    bun: (h) => ({ b: c(0, -36, 15, h), f: p("M-33 6a33 36 0 0 1 66 0q-8 -20 -33 -21t-33 21Z", h) }),
    curl: (h) => ({ f: [[-28, -4], [-24, -20], [-10, -30], [8, -31], [22, -22], [29, -6]].map(([x, y]) => c(x, y, 12, h)).join("") + p("M-26 -8a28 27 0 0 1 54 0q-26 -10 -54 0Z", h, NONE) }),
    bald: (h) => ({ f: p("M-32 4q-8 -4 -4 -16q6 -2 8 4Z", h) + p("M32 4q8 -4 4 -16q-6 -2 -8 4Z", h) + line("M-6 -30q6 -6 12 0", 4) }),
    thin: (h) => ({ f: p("M-33 4a33 35 0 0 1 14 -30q-4 14 -8 18ZM33 4a33 35 0 0 0 -14 -30q4 14 8 18Z", h) + line("M-14 -28q14 -9 28 0", 5, h) }),
    none: () => ({}),
  };
  const HAT = {
    cap: (f) => p("M-32 -10a32 28 0 0 1 64 0Z", f) + p("M-34 -10h74q6 8 -8 9h-66q-6 -4 0 -9Z", f) + c(0, -36, 3.5, PAPER, NONE),
    post: (f) => p("M-33 -12q-2 -28 33 -28t33 28Z", f) + p("M-35 -12h70q2 10 -10 10h-50q-12 0 -10 -10Z", C.dark) + p("M-8 -28h16v10h-16Z", C.sun, 'stroke-width="3"'),
    straw: () => p("M-60 -8L0 -52L60 -8Q0 8 -60 -8Z", "#ecd2a0") + line("M-30 -28Q0 -16 30 -28M-14 -40Q0 -34 14 -40", 3.5, "#c79a63"),
    rain: (f) => p("M-36 18q-8 -58 36 -58t36 58q-6 4 -10 0q2 -40 -26 -40t-26 40q-4 4 -10 0Z", f),
    hard: (f) => p("M-36 -8a36 32 0 0 1 72 0Z", f) + p("M-42 -8h84v7h-84Z", f) + p("M-8 -38h16v30h-16Z", PAPER, 'stroke-width="3.5"'),
    top: () => p("M-24 -22V-62h48v40Z", C.dark) + r(-24, -36, 48, 10, C.plum) + r(-40, -26, 80, 9, C.dark, 4),
    phone: () => line("M-34 0a34 36 0 0 1 68 0", 6, C.dark) + r(-42, -8, 14, 24, C.red, 6) + r(28, -8, 14, 24, C.red, 6),
    band: (f) => p("M-32 -12q32 -14 64 0l-1 9q-31 -13 -62 0Z", f),
  };

  // ---------- 人 ----------
  const SIZE = {
    kid: { leg: 38, tor: 58, sh: 23, hip: 22, head: 1.08 },
    small: { leg: 28, tor: 48, sh: 20, hip: 20, head: 1.06 },
    adult: { leg: 72, tor: 80, sh: 30, hip: 25, head: 0.98 },
    old: { leg: 56, tor: 76, sh: 29, hip: 27, head: 0.98 },
  };
  // o：{ age, top, bot, hair:[樣子, 顏色], hat:[樣子, 顏色], face, l, r（左右手的動作）, hold:[圖, 大小, 左手嗎], skirt, stripe, apron, glasses, beard, coat, bag, num }
  function figure(o) {
    const s = SIZE[o.age || "kid"],
      top = o.top || C.red,
      bot = o.bot || C.navy,
      skin = o.skin || C.skin,
      ty = -s.leg - s.tor, // 肩膀
      hy = ty - 27 * s.head, // 頭的中心
      [hs, hc] = o.hair || ["short", "#2b1c12"],
      H = HAIR[hs](hc);
    const arm = (side, how) => {
      // 從肩膀到手：side -1 是畫面左邊
      const x0 = side * (s.sh - 3),
        y0 = ty + 13;
      const to = {
        down: [side * (s.sh + 12), ty + s.tor * 0.86, side * (s.sh + 12), ty + s.tor * 0.4],
        up: [side * (s.sh + 24), ty - 52, side * (s.sh + 22), ty - 8],
        wave: [side * (s.sh + 32), ty - 30, side * (s.sh + 30), ty + 20],
        out: [side * (s.sh + 40), ty + 14, side * (s.sh + 18), ty + 20],
        front: [side * 9, ty + s.tor * 0.55, side * (s.sh + 16), ty + s.tor * 0.55],
        hip: [side * (s.hip - 1), ty + s.tor * 0.72, side * (s.sh + 30), ty + s.tor * 0.5],
        chin: [side * 15, ty - 4, side * (s.sh + 20), ty + 34],
        cheek: [side * 25, ty - 16, side * (s.sh + 26), ty + 22],
        fwd: [side * (s.sh + 28), ty + 34, side * (s.sh + 10), ty + 30],
        back: [side * (s.hip - 8), ty + s.tor * 0.6, side * (s.sh + 20), ty + s.tor * 0.4],
      }[how || "down"];
      return { x: to[0], y: to[1], svg: tube(`M${n1(x0)} ${n1(y0)}Q${n1(to[2])} ${n1(to[3])} ${n1(to[0])} ${n1(to[1])}`, o.sleeve || top, 11) + c(to[0], to[1], 7.5, skin, 'stroke-width="4"') };
    };
    const al = arm(-1, o.l),
      ar = arm(1, o.r),
      behind = (h) => h === "back";
    const held = o.hold
      ? (() => {
          const [what, size, left] = o.hold,
            a = left === "both" ? { x: 0, y: (al.y + ar.y) / 2 } : left ? al : ar;
          return what[0] === "<" ? G(a.x, a.y, size, what) : pic(what, a.x, a.y + size * 0.5, size);
        })()
      : "";
    const step = o.run ? 1 : 0;
    const legs = o.skirt
      ? line(`M-9 ${-s.leg - 6}V-4M9 ${-s.leg - 6}V-4`, 17) + line(`M-9 ${-s.leg - 6}V-4M9 ${-s.leg - 6}V-4`, 8, skin) + e(-12, -3, 12, 6, o.shoe || C.dark) + e(12, -3, 12, 6, o.shoe || C.dark)
      : step
        ? tube(`M-8 ${-s.leg}Q-16 ${-s.leg * 0.5} -38 ${-s.leg * 0.5}`, bot, 14) + e(-48, -s.leg * 0.5, 7, 13, o.shoe || PAPER) + tube(`M8 ${-s.leg}Q30 ${-s.leg * 0.7} 24 -6`, bot, 14) + e(30, -4, 13, 7, o.shoe || PAPER)
        : r(-s.hip + 1, -s.leg - 6, s.hip - 3, s.leg + 3, bot, 5) + r(2, -s.leg - 6, s.hip - 3, s.leg + 3, bot, 5) + e(-s.hip / 2 - 3, -3, 13, 7, o.shoe || C.dark) + e(s.hip / 2 + 3, -3, 13, 7, o.shoe || C.dark);
    const body = `M${-s.sh + 6} ${ty}Q0 ${ty - 6} ${s.sh - 6} ${ty}Q${s.sh + 3} ${ty + 4} ${s.sh} ${ty + 22}L${s.hip} ${-s.leg}H${-s.hip}L${-s.sh} ${ty + 22}Q${-s.sh - 3} ${ty + 4} ${-s.sh + 6} ${ty}Z`;
    const mid = (k) => ty + s.tor * k;
    const torso =
      p(body, top) +
      (o.stripe ? range(3).map((i) => line(`M${-s.sh + 5} ${mid(0.32 + i * 0.22)}H${s.sh - 5}`, 6, o.stripe)).join("") : "") +
      (o.skirt ? p(`M${-s.hip + 1} ${mid(0.62)}H${s.hip - 1}L${s.hip + 13} ${-s.leg + 16}Q0 ${-s.leg + 24} ${-s.hip - 13} ${-s.leg + 16}Z`, bot) : "") +
      (o.apron ? p(`M-13 ${mid(0.14)}H13V${mid(0.42)}H${s.hip - 2}V${-s.leg + 14}H${-s.hip + 2}V${mid(0.42)}H-13Z`, o.apron) : "") +
      (o.coat ? p(`M${-s.sh + 2} ${ty + 6}Q0 ${ty - 10} ${s.sh - 2} ${ty + 6}L${s.hip + 13} ${-s.leg + 24}Q0 ${-s.leg + 34} ${-s.hip - 13} ${-s.leg + 24}Z`, o.coat) + line(`M0 ${ty + 6}V${-s.leg + 28}`, 4) + c(7, mid(0.4), 3, INK, NONE) + c(7, mid(0.7), 3, INK, NONE) : "") +
      (o.num ? r(-15, mid(0.26), 30, 27, PAPER, 3, 'stroke-width="3.5"') + t(0, mid(0.26) + 21, o.num, 20) : "") +
      (o.tie ? p(`M-6 ${ty}h12l-3 10l5 26l-8 8l-8 -8l5 -26Z`, o.tie, 'stroke-width="3.5"') : "") +
      (o.bag ? line(`M${-s.sh + 4} ${ty + 4}L${s.hip} ${mid(0.8)}`, 7, C.oak) + r(s.hip - 12, mid(0.72), 34, 32, o.bag, 6) : "") +
      (o.scarf ? p(`M${-s.sh + 4} ${ty - 6}Q0 ${ty + 14} ${s.sh - 4} ${ty - 6}V${ty + 8}Q0 ${ty + 26} ${-s.sh + 4} ${ty + 8}Z`, o.scarf) : "");
    const k = s.head;
    const head =
      `<g transform="translate(0 ${n1(hy)}) scale(${k})${o.tilt ? ` rotate(${o.tilt})` : ""}">` +
      c(-31, 4, 6.5, skin) + c(31, 4, 6.5, skin) + c(0, 0, 31, skin) +
      (o.old ? line("M-24 -2q-3 2 -3 5M24 -2q3 2 3 5M-13 22q4 2 6 0", 2.6, "#c98a6a") : "") +
      (FACE[o.face] || FACE.smile)() +
      (o.beard ? p("M-20 14Q-14 40 0 40T20 14Q10 24 0 18Q-10 24 -20 14Z", o.beard) : "") +
      (H.f || "") +
      (o.glasses ? c(-11, 1, 10, "none", 'stroke-width="3.4"') + c(11, 1, 10, "none", 'stroke-width="3.4"') + line("M-1 0h2", 3.4) : "") +
      (o.hat ? HAT[o.hat[0]](o.hat[1]) : "") + `</g>`;
    const hairBack = H.b ? `<g transform="translate(0 ${n1(hy)}) scale(${k})${o.tilt ? ` rotate(${o.tilt})` : ""}">${H.b}</g>` : "";
    return (behind(o.l) ? al.svg : "") + (behind(o.r) ? ar.svg : "") + (o.pack ? r(-s.sh - 8, mid(0.1), s.sh * 2 + 16, s.tor * 0.7, o.pack, 12) : "") + hairBack + legs + torso + head + (behind(o.l) ? "" : al.svg) + (o.hold && o.over ? held : "") + (behind(o.r) ? "" : ar.svg) + (o.hold && !o.over ? held : "");
  }

  // ---------- 故事裡的每一個人 ----------
  const black = "#2b1c12",
    brown = "#5a3a26",
    gray = "#c9c6bd",
    white = "#ece8dc";
  const CAST = {
    // 二年級
    小杉: { top: C.leaf, stripe: PAPER, bot: "#3a6ea5", hair: ["short", black] },
    阿公: { age: "old", old: 1, top: "#e9e2cf", bot: "#6b6f72", hair: ["bald", white], glasses: 1 },
    小羽: { top: C.sun, bot: C.red, skirt: 1, hair: ["pony", brown] },
    林叔叔: { age: "adult", top: "#9cc4dc", bot: C.navy, hair: ["short", black], hat: ["cap", "#2f6a8c"], tie: C.navy },
    花花阿嬤: { age: "old", old: 1, top: C.plum, bot: "#6b4f7d", hair: ["bun", gray] },
    高中生: { age: "adult", top: PAPER, bot: "#51565a", hair: ["side", black], glasses: 1 },
    阿樂: { top: C.orange, bot: "#3f6d5c", hair: ["spike", black] },
    阿嬤: { age: "old", old: 1, top: "#d98a9c", bot: "#7a5a6b", hair: ["bun", white] },
    // 三年級
    小岑: { top: C.sky, bot: C.sun, skirt: 1, hair: ["buns", black] },
    哥哥: { age: "kid", top: C.brick, bot: "#4a5a66", hair: ["side", black] },
    月阿嬤: { age: "old", old: 1, top: "#5f9e8f", bot: "#54606a", hair: ["bun", white], glasses: 1 },
    阿土伯: { age: "old", old: 1, top: "#cfd8c8", bot: "#5b7a94", hair: ["thin", gray], hat: ["straw"] },
    // 四年級
    阿哲: { top: "#3fb0a3", bot: "#38465a", hair: ["short", black] },
    老闆: { age: "adult", top: C.plum, bot: C.dark, hair: ["curl", "#8a8f98"], hat: ["top"], apron: C.cream },
    媽媽: { age: "adult", top: C.pink, bot: "#6a7f94", hair: ["bob", brown], apron: "#fff3cf" },
    哲阿公: { age: "old", old: 1, top: "#8fb0c9", bot: "#5a5f63", hair: ["thin", gray] },
    小語: { top: "#c9a06a", bot: "#6a4b35", skirt: 1, hair: ["bob", black], glasses: 1 },
    阿強: { top: C.sun, bot: "#3f6d9c", hair: ["spike", brown] },
    老師: { age: "adult", top: "#e9e2cf", bot: C.leaf, skirt: 1, hair: ["long", brown] },
    小滿: { top: C.red, bot: "#4a5f7a", hair: ["pony", black], scarf: C.sun },
    種石伯: { age: "old", old: 1, top: "#7f95a3", bot: "#6a5a48", hair: ["thin", white], beard: white },
    // 五年級
    小光: { top: C.sun, bot: "#3a5a7a", hair: ["spike", black] },
    外婆: { age: "old", old: 1, top: "#a9779f", bot: "#5a5470", hair: ["bun", gray], glasses: 1 },
    阿德叔: { age: "adult", top: C.orange, bot: C.dark, hair: ["short", black], hat: ["hard", C.red], coat: C.orange, sleeve: C.orange, shoe: C.sun },
    林伯伯: { age: "old", old: 1, top: "#8aa07a", bot: "#6a5a48", hair: ["bald", white] },
    我: { top: "#5fa8d3", bot: "#4a4f55", hair: ["short", black] },
    姊姊: { age: "kid", top: "#e8a0a8", bot: "#4a5f7a", hair: ["long", black] },
    爸爸: { age: "adult", top: "#7aa389", bot: "#54606a", hair: ["side", black], glasses: 1 },
    選手: { top: C.red, bot: C.navy, hair: ["short", brown], num: "18", shoe: PAPER },
    宇翔: { top: C.red, bot: C.navy, hair: ["spike", black], num: "17", shoe: PAPER },
    對手: { top: C.sky, bot: C.dark, hair: ["side", black], num: "18", shoe: PAPER },
    隊友: { top: C.red, bot: C.navy, hair: ["pony", black], num: "19", shoe: PAPER },
    體育老師: { age: "adult", top: C.leaf, bot: C.dark, hair: ["short", black], hat: ["cap", C.sun] },
    // 六年級
    若晴: { top: "#7f9fd0", bot: "#3a4a6a", skirt: 1, hair: ["braids", black] },
    同學: { top: "#e8b04a", bot: "#3a4a6a", hair: ["short", black] },
    吳伯伯: { age: "old", old: 1, top: "#8d9aa0", bot: "#4f5a60", hair: ["thin", white] },
    少年: { age: "kid", top: "#d9cbb0", bot: "#7a6248", hair: ["short", "#3a2a1c"], apron: "#9a7a52" },
    老校長: { age: "old", old: 1, top: "#5a5248", bot: "#4a4238", hair: ["thin", white], glasses: 1, tie: "#8a3a2c" },
    老周: { age: "old", old: 1, top: "#4f9a6a", bot: "#2f5a44", hair: ["thin", gray], hat: ["post", "#2f7a50"], bag: C.oak },
    小海: { top: PAPER, stripe: C.sky, bot: "#e8705a", skirt: 1, hair: ["braids", black] },
    小姐: { age: "adult", top: "#e9c7a0", bot: "#5a6a7a", hair: ["bob", brown], glasses: 1 },
    阿德: { age: "adult", top: "#5f87b0", bot: "#3a4450", hair: ["curl", black], hat: ["phone"] },
  };
  const who = (name, face, pose = "", hold) => {
    const o = { ...CAST[name] };
    if (face) o.face = face;
    const [l, q, x] = pose.split(",");
    if (l) o.l = l;
    if (q) o.r = q;
    if (x === "run" || x === "sit") o[x] = 1;
    else if (x) o.tilt = Number(x);
    if (hold) {
      const [what, size, where] = hold.split("@");
      o.hold = [PROP[what] ? PROP[what]() : what, Number(size || 40), where === "both" ? "both" : where === "l"];
    }
    return (o.robe ? L.StoryArt.robe : figure)(o); // 古時候的人穿長袍（js/story-art-3.js）
  };

  // ---------- 動物（站著的） ----------
  function beast(kind, f, belly, o = {}) {
    const face = `<g transform="translate(0 -122)">`;
    const ear = {
      bear: c(-27, -150, 14, f) + c(27, -150, 14, f) + c(-27, -150, 6, belly, NONE) + c(27, -150, 6, belly, NONE),
      rabbit: (o.limp ? p("M-26 -144Q-66 -186 -54 -236Q-14 -206 -4 -152Z", f) + p("M26 -144Q66 -186 54 -236Q14 -206 4 -152Z", f) + p("M-26 -154Q-52 -186 -46 -214Q-20 -188 -14 -156ZM26 -154Q52 -186 46 -214Q20 -188 14 -156Z", belly, NONE) : p("M-22 -146Q-42 -214 -20 -222Q0 -214 -4 -150Z", f) + p("M22 -146Q42 -214 20 -222Q0 -214 4 -150Z", f) + p("M-19 -156Q-28 -200 -19 -206Q-9 -200 -11 -156ZM19 -156Q28 -200 19 -206Q9 -200 11 -156Z", belly, NONE)),
      frog: "",
    }[kind];
    const arm = (s, up) => tube(up ? `M${s * 26} -76Q${s * 50} -84 ${s * 48} -118` : `M${s * 26} -76Q${s * 46} -62 ${s * 38} -38`, f, 13);
    const head =
      kind === "frog"
        ? c(-20, -150, 15, f) + c(20, -150, 15, f) + e(0, -120, 40, 31, f) + c(-20, -151, 8, "#fff", 'stroke-width="3"') + c(20, -151, 8, "#fff", 'stroke-width="3"') + c(-19, -150, 3.6, INK, NONE) + c(21, -150, 3.6, INK, NONE) + (o.sing ? p("M-14 -118h28q-2 18 -14 18t-14 -18Z", "#b9322a") : line("M-18 -114q18 14 36 0", 4)) + c(-28, -114, 5, "#f7a99a", NONE) + c(28, -114, 5, "#f7a99a", NONE)
        : c(0, -122, 37, f) + (kind === "bear" ? e(0, -110, 16, 12, belly) : "") + face + (o.face ? FACE[o.face]() : FACE.smile()) + `</g>` + (kind === "bear" ? e(0, -117, 5.5, 4, INK, NONE) : p("M-4 -117h8l-4 4Z", C.pink, 'stroke-width="2.6"'));
    return (o.back || "") + ear + r(-24, -26, 20, 26, f, 9) + r(4, -26, 20, 26, f, 9) + e(0, -56, 33, 38, o.shirt || f) + (o.shirt ? (o.dots ? [[-14, -70], [12, -64], [-4, -46], [16, -40], [-18, -40]].map(([x, y]) => c(x, y, 4, PAPER, NONE)).join("") : "") : e(0, -52, 18, 22, belly, NONE)) + head + arm(-1, o.l) + arm(1, o.r) + (o.hold ? pic(o.hold, 44, -10 - (o.r ? 74 : 0), o.size || 46) : "");
  }

  // ---------- 東西 ----------
  const sheet = (w, h, inner, f = PAPER) => r(-w / 2, -h, w, h, f, 6) + inner;
  const stone = (x, y, w, h, f, i) => p(`M${x + 4} ${y}Q${x - 2} ${y - h * 0.5} ${x + w * 0.16} ${y - h}L${x + w * (0.7 + 0.1 * (i % 2))} ${y - h - 3}Q${x + w + 2} ${y - h * 0.6} ${x + w - 3} ${y}Z`, f, 'stroke-width="4"');
  const wall = (rows, w = 250) => range(rows).map((k) => range(5 - (k % 2 ? 0 : 0)).map((i) => stone(-w / 2 + (i * w) / 5 + (k % 2 ? 12 : -4), -k * 34, w / 5 + 2, 34, ["#b9b3a2", "#cfc9b8", "#a59f90", "#c4bca8"][(i * 3 + k * 2) % 4], i + k)).join("")).join("");
  const cloudy = (f, face, s = 1, o = {}) => `<g transform="scale(${s})">${p("M-92 -8Q-132 -44 -92 -72Q-84 -122 -34 -112Q0 -156 44 -120Q92 -126 94 -76Q132 -48 96 -8Q50 8 0 2T-92 -8Z", f)}${o.arms ? tube("M-100 -40Q-124 -30 -132 -46", f, 12) + tube("M100 -40Q124 -30 132 -46", f, 12) : ""}<g transform="translate(0 -56) scale(1.25)">${FACE[face]()}</g></g>`;
  const bugFace = (x, y, s, face) => `<g transform="translate(${x} ${y}) scale(${s})">${FACE[face]()}</g>`;
  const PROP = {
    // 一年級
    bigleaf: () => p("M-128 -30Q-70 -118 34 -96Q112 -80 132 -26Q60 10 -20 2Q-90 0 -128 -30Z", C.leaf) + line("M-150 -26Q-40 -52 132 -26M-50 -44L-26 -84M10 -46L36 -84M-30 -40L-14 -6M34 -42L52 -4", 5),
    leaftent: () => tube("M-92 0Q-96 -70 -60 -112", "#7fb24f", 7) + tube("M92 0Q96 -70 60 -112", "#7fb24f", 7) + p("M-146 -96Q-90 -176 10 -170Q112 -164 150 -92Q70 -118 0 -112Q-76 -110 -146 -96Z", C.leaf) + line("M-146 -96Q0 -150 150 -92M-52 -122L-30 -158M22 -126L44 -160", 5),
    彩虹: () => ["#e4483b", "#f08a35", "#f7c93c", "#58a657", "#3f86c4", "#8d62b8"].map((f, i) => line(`M${-196 + i * 17} 0A${196 - i * 17} ${196 - i * 17} 0 0 1 ${196 - i * 17} 0`, 18, f)).join("") + line("M-205 0A205 205 0 0 1 205 0M-102 0A102 102 0 0 1 102 0M-205 0H-102M102 0H205", 5),
    trail: () => e(0, -6, 130, 7, "#e9f5f8", 'stroke="#b9d9e4" stroke-width="3"') + [[-80, -20], [-20, -26], [40, -20], [96, -26]].map(([x, y]) => p(`M${x} ${y - 9}q2 7 9 9q-7 2 -9 9q-2 -7 -9 -9q7 -2 9 -9Z`, C.sun, 'stroke-width="2.6"')).join(""),
    小熊: (face = "smile", x = "") => beast("bear", "#b9794a", "#f0cfa0", { face, shirt: C.sky, dots: 1, l: x === "ear" || x === "up", r: x === "up" }),
    小熊心: (face = "calm") => beast("bear", "#b9794a", "#f0cfa0", { face, shirt: C.sky, dots: 1 }) + pic("red-heart", 0, -34, 40),
    熊媽媽: (face = "smile") => `<g transform="scale(1.34)">${beast("bear", "#9a6238", "#ecc792", { face, shirt: C.brick })}</g>`,
    小兔: () => beast("rabbit", "#f2ece0", C.pink, { hold: "carrot", r: 1, size: 54 }),
    青蛙: () => e(0, -4, 78, 13, "#4f9150") + beast("frog", "#86bf5c", "#e3efc0", { sing: 1 }) + pic("musical-note", 70, -120, 44),
    床熊: () => r(-128, -118, 18, 118, C.oak, 6) + r(110, -80, 18, 80, C.oak, 6) + r(-118, -52, 236, 34, C.oak, 6) + r(-112, -78, 224, 34, PAPER, 10) + p("M-112 -92Q-108 -116 -66 -114Q-40 -112 -40 -88Z", PAPER) + G(-66, -26, 0.82, c(-27, -96, 13, "#b9794a") + c(27, -96, 13, "#b9794a") + c(0, -70, 36, "#b9794a") + e(0, -58, 16, 11, "#f0cfa0") + `<g transform="translate(0 -72)">${FACE.sleep()}</g>` + e(0, -65, 5, 4, INK, NONE)) + p("M-34 -86Q30 -112 112 -80V-40H-40Q-48 -66 -34 -86Z", C.sky) + [[0, -70], [36, -62], [70, -72], [92, -54], [18, -52]].map(([x, y]) => c(x, y, 5, PAPER, NONE)).join(""),
    圍巾: (n = "4") => p(`M${-34 * n} -34Q${-20 * n} -62 0 -36T${34 * n} -34V-4Q${20 * n} 14 0 -10T${-34 * n} -4Z`, C.red) + range(n * 2).map((i) => line(`M${-34 * n + 20 + i * 34} -44q6 18 2 40`, 7, C.cream)).join("") + range(4).map((i) => line(`M${34 * n + 2} ${-30 + i * 8}h14`, 4)).join(""),
    象圍巾: (face) =>
      pic("elephant", 0, 0, 260) + p("M6 -214Q48 -156 8 -84L-34 -92Q-2 -156 -32 -212Z", C.red) + line("M-14 -194L26 -186M-2 -164L36 -160M-6 -134L32 -130M-16 -110L20 -102", 7, C.cream) +
      (face === "long" ? p("M-32 -100Q-10 -52 60 -44Q150 -36 214 -12L204 10Q140 -10 52 -14Q-50 -22 -66 -92Z", C.red) + range(6).map((i) => line(`M${8 + i * 34} ${-62 + i * 7}l-8 34`, 7, C.cream)).join("") + range(3).map((i) => line(`M${208 - i * 2} ${-8 + i * 7}l14 5`, 4)).join("") : p("M-34 -96L-44 -34L-14 -30L8 -86Z", C.red) + line("M-36 -66l30 4", 7, C.cream) + line("M-42 -34v12M-30 -32v12M-18 -30v12", 4)),
    象: () => pic("elephant", 0, 0, 260),
    噴嚏: (hat = "") => range(5).map((i) => line(`M${-60 + i * 8} ${-30 - i * 22}q50 ${-10 + i * 8} 118 ${-20 + i * 16}`, 6, "#8fb4c4")).join("") + (hat ? "" : pic("womans-hat", 92, -96, 66)),
    織鼠: () => pic("mouse", -10, 0, 150) + G(64, 0, 1, c(0, -34, 32, C.red) + line("M-26 -44Q0 -66 26 -42M-31 -28Q0 -50 31 -26M-24 -12Q4 -32 28 -14", 4, "#f29a86") + line("M-20 -76L18 -20M22 -80L-14 -22", 5, C.oak)),
    短圍巾: () => G(0, 0, 1, p("M-40 -44H40V-10H-40Z", C.red) + range(3).map((i) => line(`M${-24 + i * 24} -42v30`, 7, C.cream)).join("") + range(4).map((i) => line(`M44 ${-40 + i * 9}h12`, 4)).join("")),
    火車圍: () => pic("elephant", -150, 0, 210) + pic("rabbit", 6, 0, 130) + pic("mouse", 104, 0, 84) + pic("bird", 176, 0, 70) + p("M-206 -112Q-120 -140 -78 -88Q-20 -40 24 -66Q70 -84 104 -40Q140 -20 184 -30L182 -12Q136 0 96 -22Q64 -60 28 -46Q-30 -14 -96 -70Q-140 -112 -198 -88Z", C.red) + [[-160, -116], [-104, -92], [-54, -54], [0, -54], [56, -66], [104, -28], [150, -20]].map(([x, y]) => line(`M${x} ${y - 10}l-4 22`, 6, C.cream)).join(""),
    // 二年級
    布兔: (face = "smile") => beast("rabbit", "#f3d9c8", "#fbeee4", { limp: 1, face, shirt: "#e9a8a0" }) + line("M-6 -50l12 12M6 -50l-12 12", 3.4),
    手電筒: () => G(0, 0, 1, p("M-22 0V-60H22V0Z", C.navy) + p("M-22 -60L-38 -92H38L22 -60Z", C.sun) + e(0, -92, 38, 10, "#fff6d0") + r(-7, -44, 14, 18, C.red, 5)),
    手狗: () => tube("M88 0Q64 -34 36 -52", C.skin, 30) + p("M52 -78Q28 -96 -22 -92L-78 -84Q-88 -74 -76 -68L-26 -66L-66 -56Q-72 -46 -60 -42L-14 -40Q24 -26 54 -40Z", C.skin) + p("M8 -88Q4 -124 20 -138Q36 -130 32 -90Z", C.skin) + c(-6, -78, 4, INK, NONE),
    手蝶: () =>
      [-1, 1].map((s) => `<g transform="scale(${s} 1)">${tube("M8 -30Q20 -6 34 0", C.skin, 24)}${[[-60, 96], [-84, 104], [-108, 100], [-130, 84]].map(([y, x]) => line(`M26 -58L${x} ${y}`, 31)).join("")}${[[-60, 96], [-84, 104], [-108, 100], [-130, 84]].map(([y, x]) => line(`M26 -58L${x} ${y}`, 21, C.skin)).join("")}${e(26, -56, 24, 24, C.skin)}${line("M50 -72L92 -94M48 -84L84 -112M50 -62L92 -74", 3.4)}${tube("M12 -70Q0 -92 -12 -116", C.skin, 9)}</g>`).join(""),
    手影: () => G(0, 0, 1, tube("M-60 0Q-40 -60 -20 -74", C.skin, 24) + tube("M60 0Q40 -60 20 -74", C.skin, 24) + p("M-34 -74Q-96 -124 -86 -150Q-50 -146 -10 -98Z", C.skin) + p("M34 -74Q96 -124 86 -150Q50 -146 10 -98Z", C.skin) + line("M-14 -92Q-20 -118 -12 -128M14 -92Q20 -118 12 -128", 11) + line("M-14 -92Q-20 -118 -12 -128M14 -92Q20 -118 12 -128", 5, C.skin)),
    公車: (face = "sad", x = "") =>
      r(-170, -158, 340, 134, "#f0c243", 24) + r(-170, -70, 340, 20, C.red) + r(-150, -140, 62, 52, "#d6ecf2", 8) + r(-78, -140, 50, 52, "#d6ecf2", 8) + r(-18, -140, 50, 52, "#d6ecf2", 8) + r(46, -142, 54, 116, "#a8d2df", 6) + line("M73 -140V-28", 4) + r(112, -140, 50, 52, "#d6ecf2", 8) +
      G(-119, -108, 0.55, c(0, 0, 31, C.skin) + FACE.smile() + HAT.cap("#2f6a8c")) + (x === "full" ? G(-53, -106, 0.55, c(0, 0, 31, C.skin) + FACE.happy() + HAIR.bob(black).f) + G(7, -106, 0.55, c(0, 0, 31, C.skin) + FACE.happy() + HAIR.bun(gray).f) + G(137, -106, 0.55, c(0, 0, 31, C.skin) + FACE.smile() + HAIR.spike(brown).f) : "") +
      r(-60, -192, 88, 34, PAPER, 8) + t(-16, -165, "17", 30) + c(-104, -20, 24, C.dark) + c(-104, -20, 9, C.slate) + c(104, -20, 24, C.dark) + c(104, -20, 9, C.slate) + r(-180, -48, 14, 18, C.cream, 4) + (face === "sad" ? line("M118 -170q14 -18 28 0t28 0", 5, C.slate) : pic("musical-note", 150, -160, 50)),
    娃娃車: () => c(-34, -16, 15, C.dark) + c(-34, -16, 5, C.slate) + c(34, -16, 15, C.dark) + c(34, -16, 5, C.slate) + line("M-30 -26L30 -44M30 -26L-30 -44", 6, C.slate) + p("M-56 -86H56Q56 -40 0 -40T-56 -86Z", C.sky) + pic("baby", 12, -74, 60) + p("M-56 -86Q-56 -138 -4 -138V-86Z", C.navy) + tube("M54 -86L84 -124", C.slate, 5),
    站牌: () => r(-5, -190, 10, 190, C.slate, 3) + c(0, -196, 34, C.sky) + t(0, -183, "17", 36, PAPER) + r(-32, -150, 64, 56, PAPER, 4) + line("M-20 -134h40M-20 -120h40M-20 -106h26", 4, C.slate),
    謝卡: () => G(0, 0, 1, r(-78, -108, 156, 108, PAPER, 8) + `<g transform="translate(0 -18) scale(.38)">${"@BUS"}</g>`).replace("@BUS", r(-170, -158, 340, 134, "#f0c243", 24) + r(-150, -140, 300, 52, "#d6ecf2", 8) + c(-90, -20, 26, C.dark) + c(90, -20, 26, C.dark) + `<g transform="translate(0 -62) scale(1.4)">${FACE.happy()}</g>`) + pic("red-heart", 62, -76, 40),
    日曆: (day = "二", x = "") => r(-62, -166, 124, 166, PAPER, 6) + r(-62, -166, 124, 36, C.red, 6) + t(0, -139, "星期", 26, PAPER) + `<g${x === "tilt" ? ' transform="rotate(16 0 -66)"' : ""}>${t(0, -34, day, 84)}</g>` + c(-34, -166, 6, C.slate) + c(34, -166, 6, C.slate) + (x === "gap" ? line("M-62 -8l12 -8l12 8l12 -8l12 8l12 -8l12 8l12 -8l12 8l12 -8l12 8", 3.5) : ""),
    星期三: (face = "cry", x = "") => `<g${x ? ` transform="rotate(${x})"` : ""}>` + tube("M-20 -22V-4", PAPER, 8) + tube("M20 -22V-4", PAPER, 8) + tube("M-44 -70Q-66 -60 -62 -40", PAPER, 8) + tube(face === "happy" ? "M44 -70Q66 -84 68 -108" : "M44 -70Q66 -60 62 -40", PAPER, 8) + p("M-46 -138H46V-22l-9 7l-9 -7l-9 7l-9 -7l-10 7l-9 -7l-9 7l-9 -7l-9 7l-10 -7Z", PAPER) + t(0, -98, "三", 44, C.red) + `<g transform="translate(0 -62)">${FACE[face]()}</g></g>`,
    桌: () => r(-130, -112, 260, 16, C.oak, 6) + r(-116, -98, 16, 98, C.wood, 4) + r(100, -98, 16, 98, C.wood, 4),
    膠水: () => p("M-24 0V-62Q-24 -80 -10 -82V-96H10V-82Q24 -80 24 -62V0Z", PAPER) + r(-24, -52, 48, 30, C.sky, 3) + p("M-7 -96L0 -124L7 -96Z", C.red),
    鞦韆: () => line("M-92 0L-62 -226L-32 0M92 0L62 -226L32 0", 15) + line("M-92 0L-62 -226L-32 0M92 0L62 -226L32 0", 6, C.red) + tube("M-62 -226H62", C.red, 8) + `<g transform="rotate(-24 0 -226)">${line("M-20 -224V-62M20 -224V-62", 4)}${r(-30, -62, 60, 10, C.oak, 4)}<g transform="translate(0 -30) scale(.62)">${figure({ ...CAST.阿樂, face: "happy", l: "up", r: "up" })}</g></g>`,
    // 三年級
    小螢: (face = "smile", x = "") =>
      p("M-30 -96Q-96 -136 -92 -76Q-70 -52 -28 -74Z", "#eaf3f0") + p("M30 -96Q96 -136 92 -76Q70 -52 28 -74Z", "#eaf3f0") + e(0, -38, 27, 36, "#ffe27a") + line("M-25 -48Q0 -40 25 -48M-26 -30Q0 -22 26 -30M-20 -14Q0 -8 20 -14", 4, "#d9a51f") + e(0, -78, 26, 22, C.dark) + (x === "apron" ? p("M-18 -92H18V-62H-18Z", C.red) : "") + c(0, -118, 29, "#51463e") + bugFace(0, -116, 0.86, face).replace(new RegExp(INK, "g"), PAPER) + line("M-12 -144Q-22 -168 -36 -166M12 -144Q22 -168 36 -166", 4) + c(-38, -166, 5, C.sun) + c(38, -166, 5, C.sun),
    飛蛾: (face = "sad", x = "") =>
      p("M-16 -92Q-104 -164 -114 -86Q-112 -40 -20 -50Z", "#cbb9a6") + p("M16 -92Q104 -164 114 -86Q112 -40 20 -50Z", "#cbb9a6") + p("M-18 -52Q-84 -36 -62 0Q-34 8 -8 -34Z", "#b6a28d") + p("M18 -52Q84 -36 62 0Q34 8 8 -34Z", "#b6a28d") + c(-72, -92, 14, "#efe3d2") + c(72, -92, 14, "#efe3d2") + c(-72, -92, 5, "#8a7461", NONE) + c(72, -92, 5, "#8a7461", NONE) + e(0, -54, 20, 40, "#e4d6c6") + c(0, -112, 29, "#efe5d8") + bugFace(0, -110, 0.88, face) + tube("M-12 -138Q-24 -160 -40 -160", "#efe5d8", 5) + tube("M12 -138Q24 -160 40 -160", "#efe5d8", 5) +
      (x === "jar" ? G(0, -10, 0.8, PROP.瓶子()) : x === "flower" ? G(0, -10, 0.8, PROP.瓶子("flower")) : x === "bag" ? r(-26, -58, 52, 42, C.oak, 6) + pic("blossom", 0, -20, 34) : ""),
    瓶子: (x = "") => p("M-26 0Q-34 0 -34 -10V-54Q-34 -66 -20 -70V-82H20V-70Q34 -66 34 -54V-10Q34 0 26 0Z", x === "moon" ? "#2f5872" : "#dff0f2") + (x === "moon" ? c(2, -34, 17, "#fdf0c0", 'stroke-width="3"') : x === "flower" ? p("M-30 -30H30V-10Q30 -4 24 -4H-24Q-30 -4 -30 -10Z", C.water, NONE) + line("M0 -10V-104", 5, C.leaf) + [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a} 0 -112)">${e(0, -128, 9, 15, PAPER, 'stroke-width="3.6"')}</g>`).join("") + c(0, -112, 7, C.sun) : line("M-20 -54V-24", 5, PAPER)) + r(-23, -86, 46, 8, C.slate, 3),
    螢店: () => p("M-140 0Q-152 -132 -98 -182H98Q152 -132 140 0Z", "#a9754a") + p("M-150 -172Q-110 -262 0 -262T150 -172Q80 -192 0 -190T-150 -172Z", C.leaf) + r(-104, -122, 128, 88, "#fff1b8", 6) + line("M-104 -78H24M-40 -122V-34", 5) + [[-86, C.water], [-64, C.pink], [-18, C.sun], [6, C.leaf]].map(([x, f]) => c(x, -90, 9, f)).join("") + [[-84, C.plum], [-60, C.orange], [-20, C.water], [4, C.red]].map(([x, f]) => r(x - 8, -58, 17, 20, f, 4)).join("") + p("M42 0V-104a32 32 0 0 1 64 0V0Z", C.brick) + c(94, -56, 5, C.sun) + r(-92, -176, 184, 40, PAPER, 8) + t(0, -145, "便利商店", 34) + [-70, -36, 0, 36, 70].map((x) => c(x, -204 + Math.abs(x) * 0.14, 8, "#ffe27a")).join(""),
    餅乾盒: (x = "") => (x === "open" ? `<g transform="translate(96 -8) rotate(24)">${e(0, -46, 62, 20, "#c23f34")}${e(0, -50, 48, 14, "#e8685a")}</g>` : "") + p("M-78 -62V-14Q-78 6 0 6T78 -14V-62Z", "#c23f34") + e(0, -62, 78, 24, x === "open" ? "#f3e3c0" : "#e8685a") + (x === "open" ? pic("thread", -34, -52, 46) + c(8, -64, 8, C.sky) + c(28, -58, 8, C.sun) + c(16, -50, 7, C.leaf) + line("M38 -72L62 -52", 4, C.slate) : pic("blossom", 0, -44, 40)) + range(5).map((i) => c(-56 + i * 28, -22 + Math.abs(i - 2) * -3, 8, C.cream, 'stroke-width="3"')).join(""),
    藏寶圖: () => `<g transform="rotate(-4)">` + p("M-98 -138L-40 -146L20 -136L98 -144L94 -72L100 -4L36 2L-30 -6L-98 0L-92 -70Z", "#f0dba6") + pic("deciduous-tree", -56, -54, 66) + p("M18 -70h30v24h-30ZM14 -70L33 -90L52 -70Z", C.pale, 'stroke-width="4"') + line("M-34 -52Q-6 -22 40 -34", 5, C.brick).replace("/>", ' stroke-dasharray="3 12"/>') + line("M56 -48l24 24M80 -48l-24 24", 8, C.red) + t(-10, -112, "阿月的寶藏", 24) + `</g>`,
    榕樹: () => p("M-44 0Q-26 -70 -40 -128H40Q26 -70 46 0Q30 -14 14 0Q0 -12 -14 0Q-28 -14 -44 0Z", C.bark) + [[-112, -170, 62], [-62, -224, 70], [12, -246, 74], [84, -214, 70], [122, -162, 56], [0, -174, 78]].map(([x, y, q]) => c(x, y, q, "#4f9150")).join("") + [[-112, -170, 57], [-62, -224, 65], [12, -246, 69], [84, -214, 65], [122, -162, 51], [0, -174, 80]].map(([x, y, q]) => c(x, y, q, "#4f9150", NONE)).join("") + line("M-96 -118V-62M-78 -112V-40M82 -116V-52M102 -112V-74M-60 -108V-76", 5, C.bark) + line("M-40 -220q12 -14 26 0M30 -204q12 -14 26 0M-90 -176q12 -14 26 0M70 -168q12 -14 26 0", 5, "#2f6b3d"),
    彈珠罐: () => p("M-44 0Q-54 0 -54 -12V-78Q-54 -92 -38 -96H38Q54 -92 54 -78V-12Q54 0 44 0Z", "#dcecef") + [[-30, -16, C.sky], [-2, -16, C.red], [28, -16, C.leaf], [-18, -40, C.sun], [12, -40, C.plum], [36, -40, C.orange], [-2, -64, "#3fb0a3"]].map(([x, y, f]) => c(x, y, 14, f) + p(`M${x - 6} ${y + 4}q6 -12 12 -2`, "", `stroke="${PAPER}" stroke-width="3.6"`)).join("") + r(-42, -112, 84, 18, C.oak, 5),
    彈珠: () => [[-62, C.sky], [-22, C.red], [20, C.sun], [60, C.leaf]].map(([x, f], i) => c(x, -16 - (i % 2) * 2, 16, f) + p(`M${x - 7} ${-12 - (i % 2) * 2}q7 -13 14 -2`, "", `stroke="${PAPER}" stroke-width="4"`)).join(""),
    停車: () => r(-5, -170, 10, 170, C.slate, 3) + r(-40, -224, 80, 80, C.sky, 12) + t(0, -162, "P", 64, PAPER),
    鏟洞: () => e(0, -4, 86, 16, "#8a5a3a") + p("M44 -6Q60 -44 96 -40Q130 -34 126 -4Z", "#a9754a") + `<g transform="rotate(18 -20 -20)">${tube("M-26 -140V-40", C.oak, 6)}${p("M-42 -44H-10V-10Q-26 8 -42 -10Z", C.slate)}</g>`,
    阿朵: (face = "smile", x = "") => cloudy(x === "gray" ? "#b9c4ca" : PAPER, face, x === "thin" ? 1 : 0.92, { arms: x === "hug" }),
    烏雲: (face = "think") => cloudy("#7c8f9c", face, 1.25),
    雲們: () => `<g transform="translate(-128 0)">${cloudy(PAPER, "happy", 0.62, { arms: 1 })}</g><g transform="translate(128 0)">${cloudy("#eef1ee", "happy", 0.62, { arms: 1 })}</g><g transform="translate(0 -34)">${cloudy("#dfe6e6", "happy", 0.74, { arms: 1 })}</g>`,
    大雨雲: () => `<g transform="scale(1.5 1.15)">${cloudy("#9fb0ba", "happy", 1)}</g>`,
    菜苗: (x = "") => p("M-128 0Q-120 -20 0 -20T128 0Z", x === "dry" ? "#c99a62" : "#8a5a3a") + (x === "dry" ? line("M-90 -8l20 -6l12 8M-20 -14l14 8l18 -6M50 -10l18 -4l14 8", 3.5) : "") + [-92, -46, 0, 46, 92].map((v, i) => (x === "dry" ? line(`M${v} -16Q${v + 4} -40 ${v + 18} -36`, 6, "#8a9a4a") + p(`M${v + 16} -38q14 0 14 16q-14 -2 -14 -16Z`, "#c4b45a", 'stroke-width="3.5"') : pic("seedling", v, -10, 56 + (i % 2) * 8))).join(""),
    // 四年級
    等攤: () => A.stall(230, C.plum, C.lilac, "等一下", p("M-60 -62V-118H-24V-62ZM-14 -62V-130H22V-62ZM34 -62V-112H68V-62Z", "#c9a06a") + line("M-54 -106h24M-8 -118h24M40 -100h22", 4), { f: "#6b4f7d" }),
    氣球攤: () => A.stall(210, C.red, PAPER, "射氣球", [[-58, C.sun], [-22, C.sky], [16, C.pink], [54, C.leaf], [-40, C.orange, 1], [0, C.plum, 1], [40, C.red, 1]].map(([x, f, u]) => c(x, u ? -138 : -100, 18, f)).join("")),
    金魚攤: () => A.stall(210, C.sky, PAPER, "撈金魚", p("M-82 -62Q-82 -100 0 -100T82 -62Z", C.water) + pic("fish", -30, -66, 44) + pic("tropical-fish", 34, -68, 40)),
    棉花糖: () => tube("M0 0V-70", "#ecd2a0", 5) + c(-20, -96, 26, C.pink) + c(20, -96, 26, C.pink) + c(0, -120, 28, C.pink) + c(0, -100, 28, C.pink, NONE),
    紙袋: (x = "") => p("M-40 0L-46 -92L-34 -84L-20 -94L-6 -84L8 -94L22 -84L36 -94L46 -90L40 0Z", "#c9a06a") + (x === "open" ? pic("alarm-clock", 0, -78, 62) + [[-54, -118], [52, -126], [0, -160]].map(([a, b]) => pic("glowing-star", a, b + 14, 30)).join("") : "") + t(0, -34, "5分", 28),
    騎車: (face = "shock") => c(-52, -34, 34, "none", 'stroke-width="8"') + c(56, -34, 34, "none", 'stroke-width="8"') + c(-52, -34, 5, C.slate) + c(56, -34, 5, C.slate) + tube("M-52 -34L-16 -84L36 -78L4 -34H-52M36 -78L56 -34M-16 -84L4 -34", C.red, 5) + line("M-28 -92H-4", 9) + tube("M36 -78L32 -104L50 -110", C.slate, 5) + `<g transform="translate(-14 -52)">${tube("M4 -34Q28 -20 18 8", "#38465a", 13)}${e(24, 10, 12, 6, PAPER)}<g transform="translate(0 36)">${figure({ ...CAST.阿哲, face, l: "front", r: "out", bot: "none" }).replace(/<rect x="-21"[^>]*>|<rect x="2"[^>]*>|<ellipse cx="-14" [^>]*>|<ellipse cx="14" [^>]*>/g, "")}</g></g>`,
    茶: () => pic("hot-beverage", 0, 0, 90),
    書桌: (x = "") => r(-94, -92, 188, 16, "#d9a866", 5) + r(-82, -76, 164, 26, "#b9824a", 4) + r(-80, -50, 12, 50, C.slate, 3) + r(68, -50, 12, 50, C.slate, 3) + (x === "bag" ? p("M-34 -92L-40 -138L-16 -130L4 -140L34 -132L40 -92Z", "#eee3c8") + p("M-6 -122l18 4l-4 16l-18 -2Z", C.dark, NONE) + e(54, -96, 11, 5, C.red) : ""),
    腳印: () => [[-84, -16], [-34, -40], [18, -16], [72, -40]].map(([x, y]) => e(x, y, 14, 10, C.bark, NONE) + [-14, -5, 6, 15].map((d, i) => c(x + d, y - 16 - (i % 3 ? 4 : 0), 5.4, C.bark, NONE)).join("")).join(""),
    貓窩: () => pic("cat", -26, -44, 128) + [[-70, 0], [-30, 1], [10, 0], [48, 1]].map(([x, d], i) => `<g transform="translate(${x} ${-52 + d * 4})">${c(0, 0, 18, ["#f2a65a", "#f7d9a8", "#e8904a", "#fbe6c4"][i])}${p("M-15 -10l-2 -14l12 6ZM15 -10l2 -14l-12 6Z", ["#f2a65a", "#f7d9a8", "#e8904a", "#fbe6c4"][i], 'stroke-width="4"')}${line("M-8 0q3 4 6 0M2 0q3 4 6 0", 3)}</g>`).join("") + p("M-112 -48H92V0H-112Z", "#c9a06a") + p("M-112 -48L-140 -30M92 -48L122 -32", "", 'stroke-width="6"') + pic("sandwich", 124, 0, 54),
    消防畫: () => r(-70, -112, 140, 112, PAPER, 5) + pic("fire-engine", 0, -10, 100) + r(-10, -122, 20, 14, C.sun, 3),
    筆記本: (x = "") => r(-62, -88, 124, 88, PAPER, 5) + r(-62, -88, 14, 88, C.brick, 4) + line("M-36 -66H46M-36 -46H46M-36 -26H18", 4, C.slate) + (x === "done" ? line("M4 -34l12 14l26 -38", 8, C.red) : ""),
    石牆: (n = "2") => wall(Number(n)),
    菜宅: (x = "") => `<g transform="translate(0 -26)">${wall(3, 262)}</g>` + (x === "sprout" ? [-84, -42, 0, 42, 84].map((v) => pic("seedling", v, -4, 50)).join("") : x === "full" ? [-96, -48, 0, 48, 96].map((v, i) => PROPcab(v, 6 - (i % 2) * 8, 0.62)).join("") : p("M-126 0Q0 -22 126 0Z", C.bark)) ,
    高麗菜: () => PROPcab(0, 0, 1),
    漁船: (x = "") => p("M-150 -52H150L118 0H-116Z", x || C.sky) + line("M-140 -36H140", 6, PAPER) + r(-40, -112, 88, 60, PAPER, 5) + r(-28, -100, 26, 22, C.pale, 3) + r(12, -100, 26, 22, C.pale, 3) + r(-54, -126, 116, 14, C.red, 4) + tube("M-96 -52V-170M-96 -160L-150 -76", C.slate, 5) + line("M84 -52V-150", 6),
    石頭: () => p("M-46 0L-54 -34L-20 -66L30 -58L54 -20L40 0Z", "#b9b3a2") + line("M-20 -66L-8 -28L40 0M-8 -28L-46 0", 4, "#8f897a"),
    // 五年級
    收音機: (x = "") => r(-88, -92, 176, 92, C.brick, 12) + c(-42, -44, 32, "#f3e3c0") + range(3).map((i) => line(`M${-62 + i * 4} ${-58 + i * 14}H${-22 - i * 4}`, 4)).join("") + r(8, -80, 66, 26, x === "on" ? "#ffe9a3" : "#8a8272", 4) + line("M40 -78v22", 4, C.red) + c(24, -28, 11, C.cream) + c(58, -28, 11, C.cream) + tube("M70 -92L112 -190", C.slate, 4) + (x === "on" ? line("M-104 -80q-14 36 0 72M-122 -92q-22 48 0 96", 5, C.sun) : ""),
    遙控器: () => `<g transform="rotate(-14)">${r(-26, -120, 52, 120, C.dark, 12)}${c(0, -98, 9, C.red)}${range(6).map((i) => c(-10 + (i % 2) * 20, -72 + Math.floor(i / 2) * 18, 6, C.slate)).join("")}</g>` + [60, 88].map((x) => r(x - 10, -54, 20, 50, C.leaf, 4) + r(x - 5, -62, 10, 9, C.slate, 2)).join(""),
    老電話: () => pic("telephone", 0, 0, 140),
    溪屋: (x = "") => (x === "broken" ? p("M-100 0V-112L-52 -92L-34 -126L-4 -70L30 -46L34 0Z", "#e6d3b0") + r(-76, -74, 34, 36, C.navy, 3) + p("M-128 -98L-40 -164L-8 -140L-60 -92Z", C.brick) + p("M40 0l22 -26l30 8l18 18Z", "#b08a5a") : r(-96, -112, 192, 112, "#e6d3b0", 4) + p("M-124 -104L0 -186L124 -104Z", C.brick) + r(-70, -84, 48, 44, "#ffe9a3", 4) + p("M20 0V-72H68V0Z", C.bark)) + p("M-170 0Q-120 -20 -70 -6T40 -6T170 0L170 16H-170Z", "#6f8f94"),
    林伯狗: () => figure({ ...CAST.林伯伯, face: "calm", coat: "#5a7a94", sleeve: "#5a7a94", l: "down", r: "down" }) + pic("dog-face", -26, -96, 58),
    粥: () => p("M-58 -46H58Q54 0 18 0H-18Q-54 0 -58 -46Z", C.sky) + e(0, -46, 58, 13, PAPER) + c(-14, -48, 4, C.leaf, NONE) + c(10, -45, 4, C.leaf, NONE) + c(24, -49, 4, C.orange, NONE) + line("M-20 -70q-10 -12 0 -24t0 -24M6 -70q-10 -12 0 -24t0 -24M32 -70q-10 -12 0 -24t0 -24", 5, "#a9bcc0"),
    阿羅: (x = "") => e(0, -12, 92, 20, C.dark) + p("M-92 -22V-40Q-92 -68 0 -68T92 -40V-22Q92 0 0 0T-92 -22Z", "#dfe3df") + e(0, -52, 74, 15, "#f6f7f3") + e(0, -56, 24, 7, C.slate) + r(-44, -40, 88, 24, C.dark, 12) + line("M-26 -30q6 -8 12 0M14 -30q6 -8 12 0", 5, "#6fe08a") + line("M-104 -4l-14 6M104 -4l14 6M-96 4l-10 10M96 4l10 10", 5) + (x === "name" ? r(-30, -76, 60, 24, C.sun, 4) + t(0, -57, "阿羅", 22) : ""),
    新機: () => e(0, -10, 84, 16, INK) + p("M-84 -16V-30Q-84 -50 0 -50T84 -30V-16Q84 2 0 2T-84 -16Z", C.dark) + e(0, -36, 66, 12, "#454b50") + r(-30, -28, 60, 12, "#8fd3ea", 6),
    窗外燈: () => r(-92, -170, 184, 170, "#1b2b3d", 6) + p("M-92 -44Q-30 -96 20 -62T92 -72V0H-92Z", "#24413f") + pic("glowing-star", 34, -72, 50) + line("M-86 -160l-12 34M-40 -164l-14 40M10 -160l-12 36M60 -164l-14 40M-60 -112l-10 28M-8 -108l-10 28M78 -112l-10 28", 3.5, "#8fb4d4") + r(-92, -170, 184, 170, "none", 6, `stroke="${C.wood}" stroke-width="13"`) + line("M0 -168V-2M-90 -86H90", 9, C.wood),
    空位: () => e(0, -76, 120, 70, "#fff4d0", `stroke="${C.oak}" stroke-width="6" stroke-dasharray="16 13"`),
    狗窩: () => e(0, -14, 120, 26, C.brick) + e(0, -26, 96, 18, C.peach) + pic("dog", 0, -20, 118),
    儲藏: () => r(-110, -200, 220, 200, "#c9a06a", 4) + line("M-110 -132H110M-110 -66H110", 9) + pic("package", -56, -138, 66) + pic("umbrella", 48, -138, 64) + pic("teddy-bear", 60, -72, 60) + r(-90, -106, 70, 36, C.sky, 4),
    照片: () => r(-66, -104, 132, 104, PAPER, 4) + r(-54, -92, 108, 72, "#e0b47c", 2) + e(0, -54, 38, 18, "#f6e6c4", `stroke="${C.brick}" stroke-width="4" stroke-dasharray="9 8"`),
    棒子: () => `<g transform="rotate(-12)">${r(-70, -26, 140, 24, C.sun, 12)}${r(-28, -26, 26, 24, C.red)}</g>`,
    終點: () => r(-126, -200, 12, 200, C.slate, 3) + r(114, -200, 12, 200, C.slate, 3) + r(-132, -230, 264, 48, PAPER, 6) + range(12).map((i) => r(-126 + i * 21, -226 + (i % 2) * 20, 21, 20, INK, 0, NONE)).join(""),
    全班: () => range(20).map((n) => { const i = n % 10, back = n < 10; return `<g transform="translate(${-198 + i * 42 + (back ? 21 : 0)} ${back ? -52 : 0}) scale(.62)">${figure({ top: C.red, bot: C.navy, hair: [["short", "pony", "spike", "bob", "side", "buns", "curl"][(n * 3) % 7], [black, brown, black][n % 3]], face: ["happy", "smile", "happy", "calm", "smile"][n % 5], l: n % 10 === 0 || n === 6 ? "up" : "down", r: n % 10 === 9 || n === 13 ? "up" : "down", num: String(back ? n + 11 : n - 9) })}</g>`; }).join(""),
    // 六年級
    匾: (x = "") => (x === "small" ? "" : line("M-120 -128V-160M120 -128V-160", 6, C.slate)) + r(-168, -132, 336, 112, "#3a2a20", 8) + r(-154, -120, 308, 88, "#54392a", 4, `stroke="${C.sun}" stroke-width="4"`) + ["學", "無", "止", "竟"].map((s, i) => t(-108 + i * 72, -52, s, 58, "#ffd35a")).join(""),
    小木牌: () => r(-134, -86, 268, 86, C.oak, 6) + t(0, -52, "這塊匾少了一個「土」", 23) + t(0, -20, "每個走進來的人，都站在上面", 18),
    梯子: () => line("M-34 0L-14 -220M34 0L14 -220M-30 -44H30M-26 -88H26M-22 -132H22M-18 -176H18", 14) + line("M-34 0L-14 -220M34 0L14 -220M-30 -44H30M-26 -88H26M-22 -132H22M-18 -176H18", 5, C.oak),
    校史: () => p("M0 -14Q-60 -40 -118 -20V-110Q-60 -128 0 -100Q60 -128 118 -110V-20Q60 -40 0 -14Z", "#f0dfb8") + line("M0 -100V-14", 4) + r(-92, -100, 64, 62, "#8a7a62", 3) + G(-60, -40, 0.24, figure({ ...CAST.少年, face: "sad" })) + line("M26 -92Q60 -104 96 -92M26 -72Q60 -84 96 -72M26 -52Q60 -64 80 -56", 4, C.slate),
    木工: () => r(-110, -70, 220, 16, C.oak, 5) + r(-96, -54, 16, 54, C.wood, 3) + r(80, -54, 16, 54, C.wood, 3) + r(-70, -98, 110, 28, "#a96f38", 3) + t(-14, -76, "學無", 24, C.cream) + `<g transform="rotate(30 70 -90)">${r(62, -130, 14, 46, C.sun, 4)}${p("M62 -84h14l-7 20Z", C.slate)}</g>` + p("M-60 -4q10 -16 22 0q10 -14 22 0q12 -16 26 0Z", "#e9c58a"),
    落葉掃: () => pic("fallen-leaf", -54, 0, 60) + pic("maple-leaf", -4, 4, 52) + `<g transform="rotate(14 60 0)">${tube("M60 -170V-54", C.oak, 6)}${p("M40 -56H80L92 0H28Z", "#d9b25a")}${line("M46 -40L38 -6M60 -44V-6M74 -40L82 -6", 4)}</g>`,
    校門: () => r(-160, -190, 40, 190, "#c97a5a", 4) + r(120, -190, 40, 190, "#c97a5a", 4) + r(-172, -206, 64, 18, C.stone, 3) + r(108, -206, 64, 18, C.stone, 3),
    綠郵筒: (x = "") => r(-46, -22, 92, 22, "#2f5a44", 4) + p("M-52 -22V-138Q-52 -176 0 -176T52 -138V-22Z", "#3f9a64") + r(-34, -140, 68, 16, "#1f4632", 6) + r(-34, -112, 68, 34, PAPER, 4) + t(0, -86, "郵筒", 26) + p("M-52 -46h104", "") + (x === "letter" ? `<g transform="translate(0 -138) rotate(-6)">${r(-30, -40, 60, 44, PAPER, 3)}${line("M-30 -40L0 -18L30 -40", 4)}</g>` : "") + line("M-40 -160q6 -8 16 -10", 5, "#8fd0a4"),
    信: (x = "") => r(-108, -124, 216, 124, PAPER, 5) + (x === "back" ? line("M-108 -124L0 -52L108 -124", 5) + c(0, -56, 12, C.red) : x === "home" ? r(60, -112, 36, 36, C.leaf, 2) + line("M40 -104q14 8 28 0M40 -92q14 8 28 0", 3.5, C.slate) + t(-20, -76, "港口", 24) + t(-6, -46, "綠色郵筒旁邊", 24) + t(-6, -16, "小海收", 26) : t(-6, -66, "太平洋", 34) + t(6, -24, "阿爸收", 34) + r(66, -112, 32, 36, "none", 2, `stroke="${C.slate}" stroke-width="3" stroke-dasharray="6 6"`)),
    郵車: () => c(-70, -32, 32, "none", 'stroke-width="9"') + c(74, -32, 32, "none", 'stroke-width="9"') + tube("M-70 -32H20L74 -32M-20 -34L-34 -84M20 -34L58 -94L74 -32M58 -94L48 -126L30 -128", "#3f9a64", 12) + r(-62, -96, 50, 14, C.dark, 6) + r(-112, -112, 54, 40, "#2f7a50", 5) + pic("envelope", -85, -76, 34),
    堤: () => p("M-180 0L-160 -58H160L180 0Z", C.stone) + line("M-90 -58L-100 0M0 -58V0M90 -58L100 0M-168 -30H168", 4, "#a9a493"),
    世界圖: () => r(-120, -150, 240, 150, C.water, 6) + p("M-96 -120Q-60 -140 -34 -112Q-40 -84 -64 -60Q-80 -36 -92 -66Q-112 -90 -96 -120ZM60 -128Q100 -136 106 -104Q96 -60 70 -52Q48 -78 44 -104Q44 -122 60 -128Z", C.grass) + line("M-70 -86Q0 -40 74 -86", 5, C.red).replace("/>", ' stroke-dasharray="4 13"/>') + c(-70, -88, 8, C.red) + c(74, -88, 8, C.sun),
    鹽: () => p("M-70 0Q-30 -44 10 -26Q50 -34 76 0Z", PAPER) + [[-30, -30], [10, -46], [44, -36], [-6, -58], [28, -64]].map(([x, y]) => r(x, y, 9, 9, PAPER, 1, 'stroke-width="3"')).join(""),
    小七: (face = "smile", x = "") =>
      tube("M-18 -30V-8M18 -30V-8", C.slate, 12) + e(-22, -4, 18, 8, C.dark) + e(22, -4, 18, 8, C.dark) + r(-42, -98, 84, 70, "#e6e9e4", 14) + r(-22, -84, 44, 30, C.navy, 6) + line("M-16 -68h6l5 -9l8 18l6 -9h6", 4, "#6fe08a") + tube(x === "wave" ? "M42 -84Q68 -92 68 -124" : "M42 -84Q64 -70 58 -46", C.slate, 9) + tube("M-42 -84Q-64 -70 -58 -46", C.slate, 9) + r(-48, -168, 96, 66, "#f4f5f0", 24) + r(-38, -158, 76, 46, C.navy, 18) + (x === "off" ? line("M-22 -134h14M8 -134h14", 5, C.slate) : bugFace(0, -138, 0.9, face).replace(new RegExp(INK, "g"), "#8ff0ff").replace(/#f7a99a/g, "#2f5f78")) + line("M0 -168V-190", 5) + c(0, -196, 7, x === "off" ? C.slate : C.red),
    觀測站: () => p("M-120 0V-64A120 104 0 0 1 120 -64V0Z", "#dfe3df") + p("M-24 0V-52a24 24 0 0 1 48 0V0Z", C.slate) + r(-92, -76, 48, 34, "#ffe9a3", 6) + r(44, -76, 48, 34, "#ffe9a3", 6) + t(0, -110, "13", 48) + tube("M96 -128L150 -190", C.slate, 5) + p("M118 -214Q132 -160 184 -168Q176 -214 118 -214Z", PAPER) + line("M-120 -22H120", 4, C.slate),
    地球: (x = "") => c(0, -110, 108, "#3f86c4") + p("M-60 -186Q-20 -204 6 -178Q0 -148 -30 -146Q-48 -116 -76 -128Q-90 -160 -60 -186ZM26 -140Q70 -156 88 -120Q84 -70 52 -52Q30 -72 34 -100Q14 -118 26 -140ZM-54 -74Q-30 -86 -18 -62Q-24 -34 -44 -32Q-62 -50 -54 -74Z", C.leaf, 'stroke-width="4"') + line("M-90 -100Q-50 -112 -20 -98M10 -190Q46 -190 70 -170M0 -26Q30 -20 54 -36", 10, PAPER) + (x === "mark" ? c(58, -104, 20, "none", `stroke="${C.red}" stroke-width="7"`) : ""),
    控制臺: () => p("M-130 0V-76L-108 -100H108L130 -76V0Z", "#5a6670") + r(-96, -180, 192, 84, C.navy, 8) + c(-40, -138, 28, "#cfcabb") + c(-48, -146, 6, "#a9a493", NONE) + c(-32, -128, 5, "#a9a493", NONE) + line("M10 -138h12l8 -22l12 44l10 -22h28", 5, "#6fe08a") + [-86, -50, -14, 22, 58].map((x, i) => c(x + 8, -50, 9, [C.red, C.sun, C.leaf, C.sky, C.orange][i])).join(""),
    太空人: (x = "") => tube("M-16 -56V-12M16 -56V-12", PAPER, 24) + e(-20, -4, 22, 9, C.slate) + e(20, -4, 22, 9, C.slate) + r(-54, -140, 108, 78, "#c9cdc8", 14) + r(-40, -138, 80, 88, PAPER, 18) + r(-20, -108, 40, 24, C.sky, 5) + tube(x === "wave" ? "M40 -122Q74 -128 78 -166" : "M40 -122Q64 -104 58 -78", PAPER, 19) + tube("M-40 -122Q-64 -104 -58 -78", PAPER, 19) + c(0, -178, 46, PAPER) + e(0, -178, 34, 32, "#dff0f2") + G(0, -176, 0.74, FACE.happy() + HAIR.curl(black).f),
    腳印月: () => [[-60, -8], [-14, -20], [34, -8], [80, -20]].map(([x, y]) => e(x, y, 17, 8, "#6d6b66", 'stroke-width="3.5"') + line(`M${x - 8} ${y - 4}v8M${x} ${y - 5}v10M${x + 8} ${y - 4}v8`, 3)).join(""),
    天線: () => tube("M-30 0L0 -84L30 0M0 -84V-110", C.slate, 6) + p("M-64 -176Q-40 -96 44 -106Q36 -176 -64 -176Z", PAPER) + line("M-10 -140L-44 -186", 5) + c(-46, -188, 6, C.red),
  };
  function PROPcab(x, y, s) {
    return G(x, y, s, p("M-72 -34Q-84 -92 -22 -104Q0 -122 24 -104Q84 -92 72 -34Q58 2 0 2T-72 -34Z", "#9ccb6a") + p("M-46 -30Q-58 -78 0 -88Q58 -78 46 -30Q30 -4 0 -4T-46 -30Z", "#c9e39a") + line("M0 -86V-10M-34 -66Q-14 -50 0 -44M34 -66Q14 -50 0 -44M-60 -54Q-52 -40 -46 -34M60 -54Q52 -40 46 -34", 4, "#6fa34a"));
  }

  // 說說自己也可以站進書裡（顏色寫死，因為貼圖裡用不到網頁的樣式）
  const BUDDY = `.mascot{stroke:none}.ms-shape{fill:${PAPER};stroke:${INK};stroke-width:3.2;stroke-linejoin:round}.ms-eyes ellipse,.ms-o{fill:${INK}}.ms-shine{fill:#fff}.ms-lid,.ms-mouth{fill:none;stroke:${INK};stroke-width:3.2;stroke-linecap:round}.ms-cheek{fill:#f0a482;opacity:.75}.ms-dots circle{fill:#8dbcb0}.ms-spark path,.ms-bulb path{fill:#f5c84c;stroke:${INK};stroke-width:2;stroke-linejoin:round}.ms-stamp circle{fill:#d2522e}.ms-stamp path{fill:none;stroke:#fff;stroke-width:3.6;stroke-linecap:round;stroke-linejoin:round}.ms-z path,.ms-wave,.ms-q{fill:none;stroke:#3a8174;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}.wr path,.wr circle,.wr rect{stroke:${INK};stroke-width:2.6;stroke-linejoin:round;stroke-linecap:round}.wr-lens{fill:rgba(255,255,255,.28)}.wr .wr-line{fill:none}.wr-dark{fill:#23332f}.wr .wr-shine{fill:none;stroke:rgba(255,255,255,.7);stroke-width:2}.wr-bowtie .wr-a{fill:#6b4a7a}.wr-bowtie .wr-b{fill:#b98bc9}.wr-bow .wr-a{fill:#d2522e}.wr-bow .wr-b{fill:#f2a28c}.wr-cap .wr-a{fill:#8dbcb0}.wr .wr-dot{fill:#fff;stroke-width:1.6}.wr-cap .wr-b{fill:#f5c84c}.wr-flower .wr-a{fill:#ffc4d6;stroke-width:2}.wr-flower .wr-b{fill:#f5c84c;stroke-width:2}.wr .wr-band{fill:none;stroke-width:8}.wr .wr-band-in{fill:none;stroke:#3a8174;stroke-width:4}.wr-phones .wr-a{fill:#d2522e}.wr-crown .wr-a{fill:#f5c84c}.wr-crown .wr-b{fill:#d2522e;stroke-width:1.8}.wr-crown .wr-c{fill:#8dbcb0;stroke-width:1.6}`;
  const buddy = (pose) => {
    const s = L.Art.mascotPaper(pose),
      vb = /viewBox="([-\d. ]+)"/.exec(s)[1],
      [, , w, h] = vb.split(" ").map(Number);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 3}" height="${h * 3}" viewBox="${vb}"><style>${BUDDY}</style>${s.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</svg>`;
  };
  // 一個名字 → 圖。「who:阿哲:shock:down,wave:手電筒@.5」、「公車:happy:full」、圖庫的名字
  const memo = new Map();
  function get(name) {
    if (memo.has(name)) return memo.get(name);
    const b = name.split(":");
    let v = null;
    if (b[0] === "說說" && L.Art) v = { key: name, src: { svg: buddy(b[1] || "hello") } };
    else if (b[0] === "who" && CAST[b[1]]) v = { key: name, src: { tn: who(b[1], b[2], b[3], b[4]), vb: [-150, -330, 300, 350] } };
    else if (Object.prototype.hasOwnProperty.call(PROP, b[0])) v = { key: name, src: { tn: PROP[b[0]](...b.slice(1)), vb: [-260, -340, 520, 370] } };
    else if (K && K.has(name)) v = { key: name, src: { kp: K.body(name) } };
    memo.set(name, v);
    return v;
  }
  // 畫在網頁上（不立體的時候、封面、選項的小圖）：cx、腳底 by、高 h，單位跟外面的 svg 一樣
  const put = (name, cx, by, h) => {
    const a = get(name);
    if (!a) return "";
    if (a.src.svg) return `<g transform="translate(${n1(cx - h * 0.58)} ${n1(by - h)}) scale(${n1((h / 130) * 100) / 100})">${L.Art.mascotPaper(name.split(":")[1] || "hello").replace(/^<svg[^>]*>/, '<g class="mascot">').replace(/<\/svg>$/, "</g>")}</g>`;
    if (a.src.kp !== undefined) return `<g class="tn">${pic(name, cx, by, h)}</g>`;
    return `<g class="tn" transform="translate(${n1(cx)} ${n1(by)}) scale(${n1((h / tall(name)) * 100) / 100})">${a.src.tn}</g>`;
  };
  // 自己畫的圖大約多高（人 190、東西看路徑），選項的小圖用
  const TALL = {}; // 路徑看不出多高的，直接寫（js/story-art-2.js）
  const tall = (name) => {
    const b = name.split(":");
    if (TALL[b[0]]) return TALL[b[0]][b[1]] || TALL[b[0]][""] || TALL[b[0]];
    if (b[0] === "who") {
      const o = CAST[b[1]] || {},
        s = SIZE[o.age || (o.robe ? "adult" : "kid")];
      return ((b[3] || "").endsWith(",sit") ? 15 : s.leg) + s.tor + 62;
    }
    const ys = [...(get(name).src.tn || "").matchAll(/(?:cy|y)="(-?[\d.]+)"/g)].map((q) => -Number(q[1]));
    return Math.max(120, ...ys.filter((v) => v < 330));
  };
  L.StoryArt = { BUDDY, get, put, tall, TALL, figure, CAST, PROP, FACE, HAIR, HAT, who, beast, cloudy, line, tube, G };
})(typeof window !== "undefined" ? window : globalThis);
