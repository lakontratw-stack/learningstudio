(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 世說新語（js/shishuo/NN.js）用的人和東西（2026-12-25；第二到第十卷另外加的在 js/story-art-4.js）：魏晉的衣服、髮型、房子、船和鶴。
  // 畫法和 js/story-art.js 一樣：原點在腳底中間，墨線 5。衣服的領子是右衽（從看的人這邊看，像英文字母 y）。
  const A = L.TownArt,
    S = L.StoryArt;
  if (!A || !S) return;
  const { C, INK, PAPER, p, r, c, e, t, pic, range } = A;
  const { FACE, HAIR, HAT, CAST, line, tube, G } = S;
  const NONE = 'stroke="none"';
  const n1 = (v) => Math.round(v * 10) / 10;
  // 顏料：朱砂、赭石、藤黃、青、花青、石綠、墨、紫、絹
  const Q = { zhu: "#cf4a34", ochre: "#d99a4a", teng: "#f0c24b", qing: "#8fb8b0", hua: "#3f5f86", lv: "#6f9a68", mo: "#33343a", zi: "#7f5877", juan: "#f2e4c4", bai: "#fffaf0", lan: "#86a9c4", tao: "#eaa391", he: "#8a5f42", hui: "#b9b4a6", dai: "#54687a" };

  // ---------- 髮型（頭的中心是原點，頭半徑 31） ----------
  const pin = (x0, y0, x1, y1, f = Q.teng) => line(`M${x0} ${y0}L${x1} ${y1}`, 9) + line(`M${x0} ${y0}L${x1} ${y1}`, 3.6, f);
  Object.assign(HAIR, {
    // 大人：頭髮束在頭頂，插一支簪
    knot: (h) => ({ b: c(0, -43, 12, h), f: p("M-32 3a32 35 0 0 1 64 0q-8 -17 -32 -18t-32 18Z", h) + r(-10, -39, 20, 8, Q.teng, 3, 'stroke-width="3.6"') }),
    // 小孩：兩邊各一個小髻（總角），綁紅繩
    zong: (h) => ({ b: c(-24, -33, 13, h) + c(24, -33, 13, h), f: p("M-32 3a32 35 0 0 1 64 0q-15 -5 -32 -21q-17 16 -32 21Z", h) + line("M-31 -23l12 7M31 -23l-12 7", 9) + line("M-31 -23l12 7M31 -23l-12 7", 4, C.red) }),
    // 更小的孩子：剃得光光的，留額頭上一撮
    tuft: (h) => ({ f: p("M-15 -30q15 -12 30 0q-2 17 -15 16q-13 1 -15 -16Z", h) + p("M-33 2q-5 -8 0 -15q7 3 6 12ZM33 2q5 -8 0 -15q-7 3 -6 12Z", h) }),
    // 女孩：雙環髻
    loop: (h) => ({ b: line("M-9 -30Q-40 -34 -34 -58Q-14 -66 -9 -30M9 -30Q40 -34 34 -58Q14 -66 9 -30", 19) + line("M-9 -30Q-40 -34 -34 -58Q-14 -66 -9 -30M9 -30Q40 -34 34 -58Q14 -66 9 -30", 10, h), f: p("M-32 5a32 36 0 0 1 64 0q-16 -5 -32 -23q-16 18 -32 23Z", h) + c(0, -33, 6, C.red, 'stroke-width="3.6"') }),
    // 大人的女子：低低的髻，一支木簪
    low: (h) => ({ b: c(4, -39, 17, h), f: p("M-33 9a33 39 0 0 1 66 0q-5 -15 -14 -22q-18 0 -30 -6q-14 8 -22 28Z", h) + pin(-20, -45, 27, -39, Q.he) }),
    // 周處：束不好的亂髮
    wild: (h) => ({ b: p("M-14 -30Q-22 -60 -4 -54Q2 -72 12 -54Q26 -60 16 -30Z", h), f: p("M-33 6q-8 -20 4 -32q2 -8 12 -8q12 -8 26 -2q14 0 18 14q10 10 6 28q-4 -12 -10 -14l-7 9l-8 -11l-8 10l-9 -10l-8 11q-8 -6 -16 5Z", h) + line("M-12 -36h26", 8) + line("M-12 -36h26", 3.6, Q.zhu) }),
  });
  Object.assign(HAT, {
    // 讀書人的黑布巾
    jin: (f = Q.mo) => p("M20 -30Q50 -26 40 6Q34 0 25 -9Z", f) + p("M-33 -10q-4 -38 32 -42q38 2 34 42q-32 -14 -66 0Z", f) + line("M-29 -22q28 -11 58 0", 3.6, "#74757b"),
    // 做官的人：高高的冠
    guan: (f = Q.mo) => p("M-21 -24L-13 -62Q6 -70 22 -58L20 -24Z", f) + line("M-4 -64V-26M9 -64V-26", 3.4, "#8b8c90") + p("M-33 -11q0 -21 33 -22q33 1 33 22q-32 -12 -66 0Z", f) + pin(-32, -35, 34, -35) + line("M-30 2Q-27 30 -8 36M30 2Q27 30 8 36", 3.2),
    // 士兵的頭盔
    helm: (f = "#9fb0b5") => line("M0 -48V-62", 6) + p("M-13 -60Q0 -84 13 -60Q0 -52 -13 -60Z", Q.zhu) + p("M-36 14q-8 -62 36 -64q44 2 36 64l-11 4q2 -26 -6 -34q-19 -7 -38 0q-8 8 -6 34Z", f) + line("M0 -49V-18M-34 -14Q0 -28 34 -14", 3.6),
    // 船夫：斗笠
    li: () => p("M-60 -6L0 -52L60 -6Q0 10 -60 -6Z", "#d9b875") + line("M-32 -26Q0 -14 32 -26M-16 -38Q0 -32 16 -38", 3.5, "#a97f42"),
    // 雪天的風帽
    hood: (f = Q.zhu) => p("M-39 34q-14 -84 39 -84t39 84q-8 6 -13 0q6 -52 -26 -52t-26 52q-5 6 -13 0Z", f),
  });
  // 鬍子：短鬚、長鬚
  const BEARD = {
    must: (f) => line("M-15 13q8 -5 14 0q6 -5 14 0", 5.4, f) + p("M-7 23Q-4 45 0 47Q4 45 7 23Q0 27 -7 23Z", f, 'stroke-width="3.6"'),
    long: (f) => line("M-15 13q8 -5 14 0q6 -5 14 0", 5.4, f) + p("M-22 12Q-20 60 0 70Q20 60 22 12Q15 26 0 24Q-15 26 -22 12Z", f),
  };

  // ---------- 穿長袍的人 ----------
  const SZ = { small: [26, 47, 19, 1.06], kid: [38, 58, 22, 1.08], adult: [72, 82, 30, 0.98], old: [58, 78, 29, 0.98] };
  // o：{ age, top 袍子, trim 領子袖口, sash 腰帶, skirt 裙子, band 裙子的直條, bot 褲子, hair, hat, beard:[樣子, 顏色], slim 窄袖, short 短衣, armor 盔甲, cape 披風, hold… }
  function robe(o) {
    const [leg0, tor, sh, k] = SZ[o.age || "adult"],
      leg = o.sit ? 15 : leg0,
      top = o.top || Q.qing,
      trim = o.trim || Q.bai,
      skin = o.skin || C.skin,
      ty = -(leg + tor),
      hy = ty - 27 * k,
      wy = ty + tor * (o.skirt ? 0.42 : 0.6),
      ww = sh * 0.88,
      hem = o.short || o.run ? -leg * 0.46 : -7,
      hw = sh + (o.short || o.run ? 9 : 15),
      W = o.slim ? 15 : { small: 17, kid: 22, adult: 36, old: 33 }[o.age || "adult"];
    const [hs, hc] = o.hair || ["knot", "#2b1c12"],
      H = HAIR[hs](hc);
    // 手：H 是手的位置，T、B 是袖口的上下兩端（袖子寬，會往下垂）
    const POSE = {
      down: [sh + 12, ty + tor * 0.88, sh + 13, ty + tor * 0.4],
      up: [sh + 22, ty - 54, sh + 26, ty - 6],
      wave: [sh + 32, ty - 30, sh + 30, ty + 20],
      out: [sh + 42, ty + 12, sh + 18, ty + 16],
      fwd: [sh + 30, ty + 32, sh + 12, ty + 26],
      front: [7, ty + tor * 0.54, sh + 17, ty + tor * 0.5],
      bow: [5, ty + 24, sh + 24, ty + 30],
      hip: [sh * 0.86, ty + tor * 0.7, sh + 32, ty + tor * 0.46],
      chin: [15, ty - 3, sh + 22, ty + 36],
      cheek: [25, ty - 15, sh + 28, ty + 24],
      back: [sh - 10, ty + tor * 0.6, sh + 18, ty + tor * 0.42],
    };
    const arm = (side, how) => {
      const [hx, h0, cx, cy] = POSE[how || "down"] || POSE.down,
        x = side * hx,
        hang = !how || how === "down" || how === "hip" || how === "back";
      const T = hang ? [x + side * 7, h0 - 9] : [x - side * (how === "up" ? 1 : 7), h0 + (how === "up" || how === "wave" ? 13 : -5)];
      const B = hang ? [x - side * W * 0.72, h0 - 2] : [T[0] - side * (how === "up" ? -7 : W * 0.12), T[1] + W];
      const y0 = ty + 6,
        ux = side * (sh - 7),
        uy = ty + Math.min(tor * 0.44, 34);
      const low = hang ? [x - side * W * 0.7, (uy + h0) / 2] : [side * (cx - W * 0.1), Math.max(cy + W * 0.72, B[1] - 6)];
      const sleeve = p(`M${n1(side * (sh - 5))} ${n1(y0)}Q${n1(side * cx)} ${n1(cy - 8)} ${n1(T[0])} ${n1(T[1])}L${n1(B[0])} ${n1(B[1])}Q${n1(low[0])} ${n1(low[1])} ${n1(ux)} ${n1(uy)}Z`, o.sleeve || top);
      const cuff = line(`M${n1(T[0])} ${n1(T[1])}L${n1(B[0])} ${n1(B[1])}`, 12) + line(`M${n1(T[0])} ${n1(T[1])}L${n1(B[0])} ${n1(B[1])}`, 5, trim);
      const bare = how === "up" || how === "wave" ? tube(`M${n1(T[0])} ${n1(T[1] + 5)}L${n1(x)} ${n1(h0 + 3)}`, skin, 8) : "";
      return { x, y: h0, svg: bare + c(x, h0, 7.5, skin, 'stroke-width="4"') + sleeve + cuff };
    };
    const al = arm(-1, o.l),
      ar = arm(1, o.r),
      rear = (h) => h === "back";
    const held = o.hold
      ? (() => {
          const [what, size, left] = o.hold,
            a = left === "both" ? { x: 0, y: (al.y + ar.y) / 2 } : left ? al : ar;
          return what[0] === "<" ? G(a.x, a.y, size, what) : pic(what, a.x, a.y + size * 0.5, size);
        })()
      : "";
    const shoe = o.shoe || Q.mo,
      bot = o.bot || Q.juan;
    const legs = o.sit
      ? ""
      : o.run
        ? tube(`M-7 ${-leg - 4}Q-16 ${-leg * 0.55} -36 ${-leg * 0.5}`, bot, 13) + e(-45, -leg * 0.5, 7, 12, shoe) + tube(`M7 ${-leg - 4}Q28 ${-leg * 0.7} 22 -6`, bot, 13) + e(28, -4, 12, 7, shoe)
        : o.short
          ? tube(`M${-sh * 0.42} ${hem - 6}V-9M${sh * 0.42} ${hem - 6}V-9`, bot, 13) + e(-sh * 0.42 - 3, -4, 12, 6.5, shoe) + e(sh * 0.42 + 3, -4, 12, 6.5, shoe)
          : e(-sh * 0.46, -4, 13, 6.5, shoe) + e(sh * 0.46, -4, 13, 6.5, shoe);
    const shoulders = `M${-sh + 6} ${ty}Q0 ${ty - 6} ${sh - 6} ${ty}Q${sh + 3} ${ty + 4} ${sh} ${ty + 22}`;
    const top2 = o.skirt || top;
    const lower = o.sit
      ? p(`M${-ww} ${wy}L${-sh - 27} -15Q${-sh - 34} 0 ${-sh - 14} 0H${sh + 14}Q${sh + 34} 0 ${sh + 27} -15L${ww} ${wy}Z`, top2) + (o.band ? [-0.7, -0.25, 0.25, 0.7].map((q) => line(`M${n1(ww * q)} ${wy + 10}Q${n1((sh + 16) * q)} ${n1(wy + 30)} ${n1((sh + 26) * q)} -5`, 8, o.band)).join("") : "") + line(`M${-ww * 0.5} ${wy + 14}Q${-sh * 0.7} ${wy + 34} ${-sh - 8} -12M${ww * 0.5} ${wy + 14}Q${sh * 0.7} ${wy + 34} ${sh + 8} -12`, 3)
      : p(`M${-ww} ${wy}L${-hw} ${hem}Q0 ${hem + 9} ${hw} ${hem}L${ww} ${wy}Z`, top2) +
        (o.band ? [-0.62, -0.2, 0.22, 0.64].map((q) => p(`M${n1(ww * (q - 0.13))} ${wy + 8}L${n1(hw * (q - 0.14))} ${n1(hem + 5)}L${n1(hw * (q + 0.12))} ${n1(hem + 5)}L${n1(ww * (q + 0.1))} ${wy + 8}Z`, o.band, NONE)).join("") : line(`M${n1(-ww * 0.4)} ${wy + 16}L${n1(-hw * 0.46)} ${hem}M${n1(ww * 0.42)} ${wy + 16}L${n1(hw * 0.5)} ${hem}`, 3)) +
        p(`M${-hw} ${hem}Q0 ${hem + 9} ${hw} ${hem}L${n1(hw - 1.6)} ${hem - 10}Q0 ${hem - 1} ${n1(-hw + 1.6)} ${hem - 10}Z`, o.hem || trim, 'stroke-width="3.4"');
    // 領子：右衽，看起來像 y
    const neck = o.monk ? "" : line(`M-9 ${ty}L4 ${n1(ty + tor * 0.3)}`, 15) + line(`M-9 ${ty}L4 ${n1(ty + tor * 0.3)}`, 8, trim);
    const lap = line(`M10 ${ty - 1}L${n1(-ww * 0.72)} ${n1(wy - 5)}`, 15) + line(`M10 ${ty - 1}L${n1(-ww * 0.72)} ${n1(wy - 5)}`, 8, o.monk ? Q.zhu : trim);
    const belt = o.sash === 0 ? "" : r(-ww - 2, wy - 7, ww * 2 + 4, 14, o.sash || Q.zhu, 4) + (o.sit ? "" : line(`M5 ${wy + 6}Q2 ${wy + 20} 6 ${n1(wy + Math.min(34, leg * 0.6 + 8))}M12 ${wy + 6}Q14 ${wy + 18} 15 ${n1(wy + Math.min(28, leg * 0.5 + 6))}`, 8) + line(`M5 ${wy + 6}Q2 ${wy + 20} 6 ${n1(wy + Math.min(34, leg * 0.6 + 8))}M12 ${wy + 6}Q14 ${wy + 18} 15 ${n1(wy + Math.min(28, leg * 0.5 + 6))}`, 3.4, o.sash || Q.zhu) + r(1, wy - 9, 16, 17, o.sash || Q.zhu, 5));
    const armor = o.armor ? p(`M${-sh + 3} ${ty + 10}Q0 ${ty + 22} ${sh - 3} ${ty + 10}V${n1(wy - 2)}H${-sh + 3}Z`, o.armor) + range(3).map((i) => line(`M${-sh + 4} ${n1(ty + 26 + i * 12)}H${sh - 4}`, 3)).join("") + range(4).map((i) => line(`M${n1(-sh + 3 + ((sh * 2 - 6) / 5) * (i + 1))} ${ty + 20}V${n1(wy - 4)}`, 2.6)).join("") : "";
    const torso = p(`${shoulders}L${ww} ${wy + 3}H${-ww}L${-sh} ${ty + 22}Q${-sh - 3} ${ty + 4} ${-sh + 6} ${ty}Z`, top) + neck + lap + armor + belt;
    const spin = `translate(0 ${n1(hy)}) scale(${k})${o.tilt ? ` rotate(${o.tilt})` : ""}`;
    const head =
      `<g transform="${spin}">` + c(-31, 4, 6.5, skin) + c(31, 4, 6.5, skin) + c(0, 0, 31, skin) +
      (o.old ? line("M-24 -2q-3 2 -3 5M24 -2q3 2 3 5", 2.6, "#c98a6a") : "") +
      (o.monk ? line("M-20 -20q6 -7 13 -8M11 -28q8 2 12 9", 3, "#c9a184") : "") +
      (FACE[o.face] || FACE.smile)() + (o.nose ? p("M-4 -8Q-12 12 -9 15Q0 21 9 15Q12 12 4 -8Z", "#f0b98d", 'stroke-width="3"') : "") + (o.beard ? BEARD[o.beard[0]](o.beard[1]) : "") + (H.f || "") + (o.hat ? HAT[o.hat[0]](o.hat[1]) : "") + `</g>`;
    const hairBack = H.b && !(o.hat && o.hat[0] !== "li") ? `<g transform="${spin}">${H.b}</g>` : "";
    const cape = o.cape ? p(`M${-sh + 2} ${ty + 4}Q${-sh - 30} ${ty + tor} ${-sh - 34} ${hem - 6}Q0 ${hem + 12} ${sh + 34} ${hem - 6}Q${sh + 30} ${ty + tor} ${sh - 2} ${ty + 4}Z`, o.cape) : "";
    return cape + (rear(o.l) ? al.svg : "") + (rear(o.r) ? ar.svg : "") + hairBack + legs + lower + torso + head + (o.hold && !o.over ? "" : held) + (rear(o.l) ? "" : al.svg) + (rear(o.r) ? "" : ar.svg) + (o.hold && !o.over ? held : "");
  }
  S.robe = robe;

  // ---------- 第一卷的人 ----------
  const hei = "#2b1c12",
    hui = "#b7b2a6",
    bai = "#ece8dc";
  Object.assign(CAST, {
    曹操: { robe: 1, top: Q.zhu, trim: Q.mo, sash: Q.teng, armor: "#7b6a58", cape: "#7c2f2b", hat: ["guan", Q.mo], beard: ["must", hei] },
    兵甲: { robe: 1, age: "adult", short: 1, slim: 1, top: "#c98a5a", trim: Q.juan, sash: Q.he, armor: "#8b9ba0", bot: "#7a6a58", hat: ["helm"] },
    兵乙: { robe: 1, age: "adult", short: 1, slim: 1, top: "#b8785a", trim: Q.juan, sash: Q.he, armor: "#8b9ba0", bot: "#6f6456", hat: ["helm"], beard: ["must", hei] },
    藍田: { robe: 1, top: "#6f97b8", trim: Q.bai, sash: Q.zhu, hat: ["jin"], beard: ["must", hei] },
    羲之: { robe: 1, top: Q.bai, trim: Q.mo, sash: Q.lv, hat: ["jin"], beard: ["long", hei] },
    罵客: { robe: 1, top: Q.zi, trim: Q.teng, sash: Q.mo, hat: ["jin"], beard: ["must", hei] },
    王戎: { robe: 1, age: "small", top: Q.teng, trim: Q.zhu, sash: Q.hua, hair: ["zong", hei] },
    童甲: { robe: 1, age: "small", short: 1, slim: 1, top: Q.qing, trim: Q.bai, sash: Q.zhu, bot: Q.dai, hair: ["tuft", hei] },
    童乙: { robe: 1, age: "small", short: 1, slim: 1, top: Q.tao, trim: Q.bai, sash: Q.lv, bot: Q.he, hair: ["zong", hei] },
    童丙: { robe: 1, age: "kid", short: 1, slim: 1, top: "#a9c98f", trim: Q.bai, sash: Q.ochre, bot: Q.dai, hair: ["knot", hei] },
    路人: { robe: 1, top: Q.ochre, trim: Q.juan, sash: Q.he, slim: 1, hat: ["li"], beard: ["must", hei] },
    元方: { robe: 1, age: "small", top: Q.zhu, trim: Q.bai, sash: Q.mo, hair: ["zong", hei] },
    太丘: { robe: 1, top: Q.dai, trim: Q.bai, sash: Q.teng, hat: ["guan"], beard: ["long", hei] },
    友人: { robe: 1, top: Q.lv, trim: Q.teng, sash: Q.he, hat: ["jin", "#5a4a3c"], beard: ["must", hei] },
    孔融: { robe: 1, age: "kid", top: Q.lan, trim: Q.bai, sash: Q.zhu, hair: ["zong", hei] },
    門吏: { robe: 1, short: 1, slim: 1, top: Q.he, trim: Q.juan, sash: Q.mo, bot: Q.dai, hat: ["jin"], beard: ["must", hei] },
    李元禮: { robe: 1, top: Q.mo, trim: Q.zhu, sash: Q.teng, hat: ["guan"], beard: ["long", hei] },
    陳韙: { robe: 1, age: "old", old: 1, top: Q.zi, trim: Q.juan, sash: Q.mo, hat: ["guan", "#4a3b46"], beard: ["long", hui] },
    賓客: { robe: 1, top: Q.qing, trim: Q.mo, sash: Q.ochre, hat: ["jin"], beard: ["must", hei] },
    謝安: { robe: 1, top: Q.hua, trim: Q.bai, sash: Q.teng, hat: ["jin"], beard: ["long", hei] },
    道韞: { robe: 1, age: "kid", top: Q.tao, trim: Q.zhu, sash: Q.zhu, skirt: Q.bai, band: Q.zhu, hair: ["loop", hei] },
    胡兒: { robe: 1, age: "kid", top: "#a9c98f", trim: Q.bai, sash: Q.he, hair: ["zong", hei] },
    謝童: { robe: 1, age: "small", top: Q.teng, trim: Q.bai, sash: Q.lv, hair: ["tuft", hei] },
    楊修: { robe: 1, top: Q.lv, trim: Q.bai, sash: Q.zhu, hat: ["guan"] },
    匠甲: { robe: 1, short: 1, slim: 1, top: Q.ochre, trim: Q.juan, sash: Q.mo, bot: Q.he, hair: ["knot", hei], beard: ["must", hei] },
    匠乙: { robe: 1, short: 1, slim: 1, top: Q.dai, trim: Q.juan, sash: Q.zhu, bot: Q.he, hair: ["knot", hei] },
    管寧: { robe: 1, top: Q.bai, trim: Q.hua, sash: Q.hua, hat: ["jin", Q.hua] },
    華歆: { robe: 1, top: Q.ochre, trim: Q.zhu, sash: Q.zhu, hat: ["jin"] },
    王朗: { robe: 1, top: Q.lan, trim: Q.bai, sash: Q.mo, hat: ["jin"], beard: ["must", hei] },
    落難人: { robe: 1, short: 1, slim: 1, top: Q.hui, trim: Q.juan, sash: Q.he, bot: "#8a8172", hair: ["knot", hei] },
    陶侃: { robe: 1, top: Q.qing, trim: Q.mo, sash: Q.zhu, hat: ["guan"] },
    陶公: { robe: 1, top: Q.zhu, trim: Q.mo, sash: Q.teng, hat: ["guan"], beard: ["long", hei] },
    陶母: { robe: 1, top: Q.lan, trim: Q.bai, sash: Q.hua, skirt: Q.dai, slim: 1, hair: ["low", "#6a5f58"] },
    差人: { robe: 1, short: 1, slim: 1, top: Q.ochre, trim: Q.juan, sash: Q.mo, bot: Q.he, hat: ["li"] },
    周處: { robe: 1, short: 1, slim: 1, top: "#8f3a30", trim: Q.mo, sash: Q.teng, bot: Q.mo, hair: ["wild", hei] },
    周公: { robe: 1, top: Q.hua, trim: Q.bai, sash: Q.teng, hat: ["guan"], beard: ["must", hei] },
    陸雲: { robe: 1, top: Q.bai, trim: Q.lv, sash: Q.lv, hat: ["jin", "#4b6a58"] },
    鄉人: { robe: 1, short: 1, slim: 1, top: Q.lv, trim: Q.juan, sash: Q.he, bot: Q.he, hair: ["knot", hei], beard: ["must", hei] },
    鄉婦: { robe: 1, top: Q.teng, trim: Q.zhu, sash: Q.zhu, skirt: Q.zi, slim: 1, hair: ["low", hei] },
    鄉老: { robe: 1, age: "old", old: 1, short: 1, slim: 1, top: Q.hui, trim: Q.juan, sash: Q.he, bot: Q.he, hair: ["knot", bai], beard: ["long", bai] },
    子猷: { robe: 1, top: Q.lan, trim: Q.bai, sash: Q.hua, cape: Q.zhu, hat: ["jin"], beard: ["must", hei] },
    船夫: { robe: 1, short: 1, slim: 1, top: "#a98f5a", trim: Q.juan, sash: Q.he, bot: Q.dai, hat: ["li"], cape: "#c9a861" },
    安道: { robe: 1, top: Q.lv, trim: Q.bai, sash: Q.mo, hat: ["jin", "#5a4a3c"], beard: ["long", hei] },
    支公: { robe: 1, monk: 1, top: Q.ochre, trim: Q.he, sash: 0, hair: ["none"], beard: ["must", hui] },
  });
  // ---------- 東西 ----------
  const text = (x, y, s, z, f = INK) => `<text x="${n1(x)}" y="${n1(y)}" font-size="${z}" fill="${f}" style="font-family:'Songti TC','Noto Serif TC','Noto Serif CJK TC',serif;font-weight:900">${s}</text>`;
  const blob = (list, f, k = 5) => list.map(([x, y, q]) => c(x, y, q, f)).join("") + list.map(([x, y, q]) => c(x, y, q - k * 0.5, f, NONE)).join("");
  const dots = (list, q, f, w = 3.4) => list.map(([x, y]) => c(x, y, q, f, `stroke-width="${w}"`)).join("");
  // 瓦片屋頂：兩邊翹起來。cx 中間、y 屋簷的高度、w 半寬、h 高
  const roof = (cx, y, w, h, f = Q.dai) => {
    const eave = `M${n1(cx - w)} ${n1(y - 8)}Q${n1(cx - w * 0.72)} ${n1(y + 1)} ${n1(cx - w * 0.5)} ${n1(y + 1)}H${n1(cx + w * 0.5)}Q${n1(cx + w * 0.72)} ${n1(y + 1)} ${n1(cx + w)} ${n1(y - 8)}Q${n1(cx + w * 0.72)} ${n1(y - h * 0.5)} ${n1(cx + w * 0.62)} ${n1(y - h)}H${n1(cx - w * 0.62)}Q${n1(cx - w * 0.72)} ${n1(y - h * 0.5)} ${n1(cx - w)} ${n1(y - 8)}Z`;
    const n = Math.max(5, Math.round((w * 1.2) / 17));
    return p(eave, f) + range(n - 1).map((i) => { const u = (i + 1) / n - 0.5; return line(`M${n1(cx + u * w * 1.2)} ${n1(y - h + 5)}L${n1(cx + u * w * 1.36)} ${n1(y - 2)}`, 3, "rgba(16,48,44,.55)"); }).join("") + r(cx - w * 0.68, y - h - 9, w * 1.36, 12, Q.mo, 5) + p(`M${n1(cx - w * 0.68)} ${n1(y - h - 6)}q-12 -4 -10 -18q12 2 17 14Z`, Q.mo, 'stroke-width="4"') + p(`M${n1(cx + w * 0.68)} ${n1(y - h - 6)}q12 -4 10 -18q-12 2 -17 14Z`, Q.mo, 'stroke-width="4"');
  };
  const snowOn = (d) => p(d, "#ffffff", 'stroke-width="4"');
  // 樹：一團一團的葉子，結果子
  const crown = (list, f, lite) => blob(list, f) + list.map(([x, y, q]) => line(`M${n1(x - q * 0.5)} ${n1(y - q * 0.24)}q${n1(q * 0.22)} ${n1(-q * 0.42)} ${n1(q * 0.62)} ${n1(-q * 0.42)}`, 4, lite)).join("");
  const LI = [[-96, -128], [-66, -104], [-34, -132], [-8, -106], [22, -136], [52, -108], [84, -130], [104, -156], [-112, -160], [-46, -168], [6, -166], [50, -172], [-78, -192], [-20, -206], [32, -210], [78, -196]];
  const leaves = (f) => [[-92, -160, 42], [-52, -196, 46], [4, -216, 50], [58, -198, 46], [94, -160, 42], [-34, -148, 44], [34, -148, 44]].map((q) => q);
  const trunk = (f = "#7a5236") => p("M-17 0Q-9 -46 -18 -98L-52 -134L-40 -142L-4 -112L4 -150L16 -150L14 -110L44 -140L56 -130L20 -92Q12 -44 21 0Q0 9 -17 0Z", f);
  const plumTree = (n = 16, fruit = "#c8405a", bend = 1) => trunk() + crown(leaves(), "#7fae5e", "#a9cd82") + (bend ? line("M-70 -128Q-108 -112 -118 -82M66 -128Q106 -114 116 -84", 9, "#7a5236") + line("M-70 -128Q-108 -112 -118 -82M66 -128Q106 -114 116 -84", 3, "#a5764e") + dots([[-104, -92], [-118, -72], [-92, -78], [-126, -88], [104, -94], [118, -74], [92, -80], [127, -90]], 9.5, fruit) : "") + dots(LI.slice(0, n), 10, fruit) + LI.slice(0, n).map(([x, y]) => c(x - 3, y - 3, 2.4, "#fff", NONE)).join("");
  // 梅子林：在腦袋裡的，外面一朵雲
  const ume = (x, s) => G(x, 0, s, trunk() + crown(leaves(), "#6f9f52", "#9cc677") + dots(LI, 10, "#d8dc6a"));
  const cloudBox = (w, h, f = "#fffdf6") => {
    const n = 9, pts = range(n).map((i) => { const a = Math.PI + (i / (n - 1)) * Math.PI; return [Math.cos(a) * w, -h * 0.5 + Math.sin(a) * h * 0.52]; });
    return blob([...pts.map(([x, y], i) => [x, y, w * (0.26 + 0.05 * (i % 2))]), ...range(6).map((i) => [-w * 0.86 + (i * w * 1.72) / 5, -h * 0.26, w * 0.26])], f, 6) + r(-w * 0.96, -h * 0.62, w * 1.92, h * 0.5, f, 20, NONE);
  };
  const pine = (snow, s = 1) => G(0, 0, s, p("M-14 0Q-4 -60 -20 -110Q-34 -150 -6 -196L10 -192Q-10 -150 6 -112Q18 -60 16 0Q0 8 -14 0Z", "#7a5236") + line("M-12 -104Q-48 -112 -70 -100M0 -130Q44 -136 66 -122M-10 -176Q-40 -186 -56 -176", 13) + line("M-12 -104Q-48 -112 -70 -100M0 -130Q44 -136 66 -122M-10 -176Q-40 -186 -56 -176", 5, "#7a5236") +
    [[-78, -106, 54, 20], [70, -130, 58, 21], [-60, -182, 48, 19], [18, -212, 62, 24], [-6, -160, 40, 15]].map(([x, y, a, b]) => p(`M${x - a} ${y + b * 0.5}Q${x - a - 6} ${y - b * 0.6} ${x - a * 0.5} ${y - b * 0.7}Q${x - a * 0.2} ${y - b * 1.5} ${x + a * 0.2} ${y - b * 0.9}Q${x + a * 0.7} ${y - b * 1.2} ${x + a} ${y}Q${x + a * 0.9} ${y + b * 0.9} ${x + a * 0.4} ${y + b * 0.6}Q${x} ${y + b} ${x - a} ${y + b * 0.5}Z`, "#4f8a63") + (snow ? snowOn(`M${x - a * 0.92} ${y - b * 0.1}Q${x - a} ${y - b * 0.8} ${x - a * 0.5} ${y - b * 0.8}Q${x - a * 0.2} ${y - b * 1.6} ${x + a * 0.2} ${y - b}Q${x + a * 0.7} ${y - b * 1.3} ${x + a * 0.96} ${y - b * 0.1}Q${x + a * 0.5} ${y - b * 0.4} ${x + a * 0.2} ${y - b * 0.1}Q${x - a * 0.3} ${y - b * 0.5} ${x - a * 0.92} ${y - b * 0.1}Z`) : line(`M${x - a * 0.5} ${y - b * 0.2}q${a * 0.24} -${b * 0.5} ${a * 0.6} -${b * 0.3}`, 4, "#86b98f"))).join(""));
  // 竹子
  const bamboo = (snow) => [[-46, -214, -5], [-12, -262, 1], [26, -236, 4], [56, -190, 8]].map(([x, y, a], i) => `<g transform="rotate(${a} ${x} 0)">${tube(`M${x} 0V${y}`, i % 2 ? "#7fae5e" : "#93bb6b", 7)}${range(5).map((k) => line(`M${x - 8} ${n1((y / 5) * (k + 0.6))}h16`, 3.6)).join("")}${[0.42, 0.62, 0.8, 0.98].map((k, j) => { const s = (i + j) % 2 ? 1 : -1, yy = y * k; return p(`M${x} ${n1(yy)}q${s * 22} -20 ${s * 48} -4q${s * -24} 12 ${s * -48} 4Z`, "#5f9a55", 'stroke-width="3.8"') + (snow ? line(`M${x + s * 12} ${n1(yy - 10)}q${s * 14} -6 ${s * 28} 2`, 6, "#fff") : ""); }).join("")}</g>`).join("");
  // 馬：朝左
  const horse = (f = "#b98052", mane = "#4a3226", sad = Q.zhu) => tube("M88 -108Q124 -100 118 -52", mane, 13) + r(-58, -62, 20, 62, f, 8) + r(-26, -62, 19, 62, "#9c6a42", 8) + r(38, -62, 19, 62, "#9c6a42", 8) + r(66, -62, 20, 62, f, 8) + [[-58, 20], [-26, 19], [38, 19], [66, 20]].map(([x, w]) => r(x, -13, w, 13, Q.mo, 4)).join("") +
    p("M-66 -58Q-76 -116 -26 -122H62Q98 -120 92 -58Q12 -40 -66 -58Z", f) + p("M-28 -116Q-46 -150 -62 -178L-108 -160Q-124 -152 -120 -138Q-112 -126 -92 -134L-78 -138Q-76 -96 -62 -76Z", f) + p("M-58 -182L-54 -206L-42 -184Z", f) + p("M-46 -190Q-30 -166 -14 -122L-30 -116Q-44 -150 -58 -176Z", mane) + c(-80, -160, 4.4, INK, NONE) + line("M-112 -140q6 -2 10 -6", 3.4) + p("M-16 -126Q14 -138 46 -126L52 -92Q16 -84 -22 -92Z", sad) + line("M-18 -100Q16 -92 50 -100", 4, Q.teng) + line("M-96 -168L-90 -134M-92 -150Q-50 -130 -16 -112", 4, "#5b3d2a");
  // 黃牛：朝左；魚：朝左
  const ox = (f = "#b9793f") => tube("M92 -98Q118 -84 112 -44", "#8a5528", 8) + c(111, -40, 8, "#5b3d2a", 'stroke-width="4"') + r(-60, -46, 22, 46, f, 8) + r(-28, -46, 21, 46, "#9a6231", 8) + r(36, -46, 21, 46, "#9a6231", 8) + r(66, -46, 22, 46, f, 8) + [[-60, 22], [-28, 21], [36, 21], [66, 22]].map(([x, w]) => r(x, -11, w, 11, Q.mo, 4)).join("") +
    p("M-70 -40Q-88 -96 -52 -116Q-30 -126 -14 -112H64Q102 -108 96 -42Q14 -24 -70 -40Z", f) + p("M-66 -92Q-50 -52 -28 -46L-66 -44Q-86 -62 -66 -92Z", "#d9a871", 'stroke-width="3.6"') + line("M-118 -134Q-126 -160 -106 -166M-78 -138Q-66 -162 -84 -172", 13) + line("M-118 -134Q-126 -160 -106 -166M-78 -138Q-66 -162 -84 -172", 5, Q.juan) + p("M-128 -122Q-146 -124 -150 -110Q-136 -104 -124 -110ZM-66 -124Q-50 -130 -44 -116Q-58 -108 -70 -112Z", f) + p("M-126 -132Q-98 -148 -70 -134Q-66 -100 -80 -74Q-98 -58 -114 -74Q-128 -100 -126 -132Z", f) + p("M-118 -88Q-98 -100 -78 -88Q-76 -66 -98 -62Q-120 -66 -118 -88Z", "#e8c79b", 'stroke-width="4"') + c(-112, -112, 4.2, INK, NONE) + c(-84, -112, 4.2, INK, NONE) + c(-105, -78, 2.8, INK, NONE) + c(-90, -78, 2.8, INK, NONE) + line("M-58 -112Q-50 -70 -66 -44", 9) + line("M-58 -112Q-50 -70 -66 -44", 4, Q.zhu);
  const fish = (x, y, s, f = "#9fb8c2", a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${p("M34 0Q62 -26 72 -24Q62 0 72 24Q62 26 34 0Z", f)}${p("M-52 2Q-30 -28 8 -24Q36 -18 46 0Q36 20 8 24Q-28 26 -52 2Z", f)}${p("M-6 -25Q8 -42 24 -34L18 -21Z", f, 'stroke-width="4"')}${line("M-28 -16Q-18 2 -28 18", 3.6)}${line("M-8 -10q8 10 0 20M10 -11q8 11 0 22", 3, "rgba(16,48,44,.5)")}${c(-38, -4, 3.4, INK, NONE)}</g>`;
  const wheel = (x, q, f = Q.he) => c(x, -q, q, f) + c(x, -q, q * 0.68, Q.juan) + range(8).map((i) => { const a = (i * Math.PI) / 4; return line(`M${n1(x)} ${-q}L${n1(x + Math.cos(a) * q * 0.7)} ${n1(-q + Math.sin(a) * q * 0.7)}`, 4); }).join("") + c(x, -q, q * 0.2, f);
  // 屏風：四扇，漆成紅色，上面畫山水
  const screen = (f = "#b8402f", x = "") => range(4).map((i) => { const X = -152 + i * 76, d = i % 2 ? 8 : 0; return p(`M${X} ${-d}V${-186 - d}L${X + 76} ${-186 - (8 - d)}V${-(8 - d)}Z`, f) + p(`M${X + 9} ${-24 - d}V${-174 - d}L${X + 67} ${-174 - (8 - d)}V${-24 - (8 - d)}Z`, "#f0dfb4", 'stroke-width="3.6"'); }).join("") +
    (x === "crane" ? [[-110, -70], [40, -84]].map(([X, Y]) => p(`M${X} ${Y}q18 -30 52 -28q-6 24 -30 34Z`, "#fff", 'stroke-width="3"')).join("") : p("M-140 -52Q-112 -118 -92 -76Q-70 -140 -44 -74Q-10 -128 10 -66Q40 -146 66 -72Q92 -116 140 -54V-32H-140Z", Q.qing, 'stroke-width="3"') + p("M-140 -36Q-70 -58 0 -40T140 -40V-32H-140Z", Q.lv, 'stroke-width="3"') + c(98, -136, 13, Q.zhu, 'stroke-width="3"')) + range(3).map((i) => line(`M${-76 + i * 76} ${i % 2 ? -194 : -186}V0`, 5)).join("");
  // 古時候的大門：高高的屋頂，兩扇門板；ch 是寫在門上的字
  const gate = (ch = "", x = "") => (x === "half" ? "" : r(-134, -226, 268, 30, "#8a3f30", 3) + range(7).map((i) => r(-122 + i * 38, -222, 16, 20, Q.teng, 2, 'stroke-width="3"')).join("")) +
    r(-142, -200, 30, 200, "#a54b38", 3) + r(112, -200, 30, 200, "#a54b38", 3) + r(-150, -12, 46, 12, C.stone, 3) + r(104, -12, 46, 12, C.stone, 3) +
    (x === "half" ? r(-112, -112, 104, 112, "#c98a4b", 2) + line("M-86 -112V0M-60 -112V0M-34 -112V0", 3.4) + `<g transform="rotate(24 70 -10)">${r(20, -96, 92, 96, "#c98a4b", 2)}${line("M43 -96V0M66 -96V0M89 -96V0", 3.4)}</g>` + pic("wood", 66, 6, 80) : r(-112, -196, 224, 196, "#c98a4b", 2) + line("M0 -196V0", 5) + range(2).map((k) => range(3).map((j) => range(3).map((i) => c(-88 + k * 112 + i * 32, -170 + j * 26, 4.6, Q.teng, 'stroke-width="2.6"')).join("")).join("")).join("") + (ch ? r(-62, -122, 124, 116, "#f2e4c4", 4) + text(0, -24, ch, 104) : [-22, 22].map((X) => c(X, -78, 12, Q.teng) + c(X, -78, 6, "#c98a4b", 'stroke-width="3"')).join("")) + roof(0, -222, 206, 58));
  // 城裡人家的門：小一點，有矮牆
  const door = (snow) => r(-168, -96, 116, 96, "#f3ead6", 2) + r(52, -96, 116, 96, "#f3ead6", 2) + p("M-178 -90L-170 -114H-44V-90Z", Q.dai) + p("M178 -90L170 -114H44V-90Z", Q.dai) + (snow ? snowOn("M-178 -100Q-172 -124 -150 -122H-46V-108Q-110 -98 -178 -100Z") + snowOn("M178 -100Q172 -124 150 -122H46V-108Q110 -98 178 -100Z") : "") + r(-58, -168, 16, 168, Q.he, 2) + r(42, -168, 16, 168, Q.he, 2) + r(-42, -142, 84, 142, "#b9794a", 2) + line("M0 -142V0M-42 -70H42", 4) + c(-9, -70, 5, Q.teng, 'stroke-width="3"') + c(9, -70, 5, Q.teng, 'stroke-width="3"') + roof(0, -162, 98, 42) + (snow ? snowOn("M-98 -172Q-66 -168 -60 -204Q-58 -222 -40 -222H40Q58 -222 60 -204Q66 -168 98 -172Q80 -156 50 -170Q24 -158 0 -170Q-26 -156 -50 -170Q-78 -156 -98 -172Z") : "");
  // 矮桌、墊子
  const desk = (w = 104, f = "#9c5b3a") => r(-w, -52, w * 2, 13, f, 4) + p(`M${-w + 12} -39Q${-w + 4} -18 ${-w + 14} 0h12Q${-w + 20} -20 ${-w + 32} -39ZM${w - 12} -39Q${w - 4} -18 ${w - 14} 0h-12Q${w - 20} -20 ${w - 32} -39Z`, f);
  const slips = (x, y, s = 1, chars = "") => G(x, y, s, range(9).map((i) => r(-54 + i * 12, -62, 12, 62, i % 2 ? "#e2c284" : "#ecd19a", 1.5, 'stroke-width="3"')).join("") + line("M-54 -47H54M-54 -14H54", 3.4, Q.zhu) + [...chars].map((ch, i) => text(42 - i * 24, -24, ch, 15)).join(""));
  const roll = (x, y, f = "#e2c284") => r(x - 34, y - 17, 68, 17, f, 8) + e(x + 34, y - 8.5, 6, 8.5, "#f3e3bd", 'stroke-width="3.6"') + line(`M${x - 8} ${y - 17}v17`, 5, Q.zhu);
  const cup = (x, y, s = 1, f = "#8fc0a9") => G(x, y, s, p("M-24 -34H24Q22 0 8 0H-8Q-22 0 -24 -34Z", f) + e(0, -34, 24, 7, "#e8f3ea"));
  const waves = (w, y, f, n = 5) => p(`M${-w} 0V${y}${range(n).map((i) => `q${n1(w / n / 2)} -22 ${n1(w / n)} -2t${n1(w / n)} 2`).join("")}V0Z`, f);
  // 雪
  const flake = (x, y, q) => c(x, y, q, "#fff", NONE);
  // 小船：竹篷，船尾有燈
  const boat = (x = "") => p("M-214 -66Q-150 -30 -40 -30H96Q172 -32 216 -74L200 -26Q170 6 120 6H-108Q-170 4 -196 -26Z", "#8a5f42") + line("M-200 -46Q-130 -12 -30 -12H100Q164 -14 206 -50", 4, "#c79a63") + p("M-62 -30V-74Q-58 -128 14 -128T90 -74V-30Z", "#d0a566") + line("M-62 -72Q14 -98 90 -72M-46 -104Q14 -120 74 -104M-30 -124V-30M14 -128V-30M58 -124V-30", 3.6, "#8a5f42") + (x.includes("snow") ? snowOn("M-68 -72Q-62 -138 14 -138T96 -72Q74 -94 54 -84Q34 -100 14 -86Q-8 -100 -26 -84Q-48 -94 -68 -72Z") + snowOn("M-214 -70Q-190 -60 -168 -50Q-190 -40 -206 -52Z") : "") + (x.includes("lamp") ? line("M150 -44V-122L176 -128", 6) + pic("red-paper-lantern", 178, -76, 52) : "");
  // 鶴：站著、張開翅膀、垂著頭（羽毛剪過）、飛
  const legsOf = (x0, x1) => line(`M${x0} -70L${x0 - 3} -36L${x0 + 3} 0M${x1} -70L${x1 + 4} -36L${x1 - 1} 0M${x0 - 9} 0h20M${x1 - 10} 0h20`, 6) + line(`M${x0} -70L${x0 - 3} -36L${x0 + 3} 0M${x1} -70L${x1 + 4} -36L${x1 - 1} 0`, 2, "#6f7a78");
  function crane(how = "stand") {
    const W = "#fffdf8",
      K2 = Q.mo;
    if (how === "fly")
      return p("M-14 -104Q-60 -196 -140 -214Q-124 -150 -44 -88Z", W) + p("M-140 -214Q-150 -188 -136 -172Q-110 -140 -70 -112L-54 -122Q-104 -160 -140 -214Z", K2) + line("M60 -86L132 -62M56 -78L126 -48", 6) + p("M-60 -96Q0 -132 66 -98Q84 -84 66 -72Q0 -52 -56 -78Z", W) + p("M4 -108Q40 -212 128 -236Q122 -156 50 -92Z", W) + p("M128 -236Q146 -204 126 -180Q100 -146 70 -112L58 -124Q104 -170 128 -236Z", K2) + tube("M-54 -88Q-104 -84 -140 -112", W, 13) + line("M-84 -88Q-112 -92 -138 -110", 12, K2) + c(-146, -116, 13, W) + p("M-156 -124q8 -12 20 -4l-4 6q-8 -2 -16 -2Z", Q.zhu, 'stroke-width="3"') + p("M-156 -118L-190 -122L-156 -110Z", "#6f7a78", 'stroke-width="4"') + c(-149, -116, 2.6, INK, NONE);
    const sad = how === "sad",
      up = how === "up";
    const neck = sad ? "M-34 -104Q-70 -150 -78 -112Q-84 -78 -66 -58" : "M-34 -108Q-66 -146 -44 -172Q-30 -192 -46 -210";
    const [hx, hy] = sad ? [-64, -48] : [-48, -214];
    const head = `<g transform="translate(${hx} ${hy})${sad ? " rotate(-62)" : ""}">${c(0, 0, 14, W)}${p("M-11 -8q9 -13 22 -4l-4 7q-8 -3 -18 -3Z", Q.zhu, 'stroke-width="3"')}${p("M-10 -4L-46 4L-10 6Z", "#6f7a78", 'stroke-width="4"')}${sad ? line("M-6 0q4 4 8 0", 3) : c(-3, 0, 2.8, INK, NONE)}</g>`;
    return legsOf(-6, 14) + (up ? p("M-20 -118Q-52 -200 -120 -236Q-116 -164 -44 -92Z", W) + p("M-120 -236Q-134 -208 -118 -188Q-96 -154 -62 -118L-48 -130Q-92 -176 -120 -236Z", K2) : "") + p(`M-46 -108Q-30 -136 20 -132Q70 -126 ${sad ? "78 -84Q66 -70 40 -70" : "104 -92Q86 -74 48 -70"}H-10Q-44 -76 -46 -108Z`, W) + (sad ? p("M24 -122Q74 -116 82 -84L72 -78L66 -86L58 -76L50 -86L42 -78Z", "#8b8c90") : p("M34 -126Q92 -118 118 -72Q92 -72 78 -84Q82 -66 74 -58Q50 -74 40 -98Z", K2)) + line("M-24 -116Q6 -100 40 -108", 3.6, "#c9c4b6") + (up ? p("M-2 -122Q28 -214 104 -248Q106 -170 40 -100Z", W) + p("M104 -248Q120 -218 104 -196Q82 -160 58 -124L44 -136Q82 -184 104 -248Z", K2) : "") + tube(neck, W, 13) + line(sad ? "M-62 -132Q-80 -122 -76 -84" : "M-48 -140Q-54 -156 -44 -172Q-34 -186 -42 -200", 10, K2) + head;
  }
  // 老虎：走過來的、倒下的
  function tiger(how = "walk") {
    const f = "#f0a23e",
      st = (d) => line(d, 7, Q.mo);
    if (how === "down") return p("M-40 0Q-50 -64 40 -68Q120 -66 128 0Z", f) + st("M24 -66Q18 -44 28 -26M56 -66Q50 -44 60 -26M88 -58Q84 -40 92 -26") + tube("M124 -12Q170 -14 178 -40", f, 13) + G(-66, 0, 1, pic("tiger-face", 0, 0, 122)) + line("M-86 -122q8 -10 16 0t16 0M-34 -128q6 -8 12 0t12 0", 5, Q.teng);
    return tube("M104 -104Q164 -112 160 -176", f, 15) + line("M152 -132l18 -4M154 -152l16 0", 7, Q.mo) + r(-52, -64, 32, 64, f, 13) + r(-10, -58, 30, 58, "#d98f33", 13) + r(44, -58, 30, 58, "#d98f33", 13) + r(78, -64, 32, 64, f, 13) + p("M-62 -60Q-72 -128 0 -134H70Q126 -130 114 -56Q30 -40 -62 -60Z", f) + p("M-30 -54Q30 -44 84 -54Q60 -76 24 -76T-30 -54Z", "#fff3dc", NONE) + st("M4 -132Q-4 -108 4 -88M34 -134Q26 -108 34 -86M64 -132Q58 -108 66 -86M92 -120Q86 -102 94 -84") + G(-76, -34, 1, pic("tiger-face", 0, 0, 144)) + p("M-150 -188l10 16M-4 -196l-10 16", "", NONE);
  }
  // 蛟：水裡的大蛇，頭上沒有角
  const jiao = (how = "up") => {
    const f = "#4f9a8f",
      b = "#d6ead0";
    const hump = (x, w, h) => p(`M${x - w} 6Q${x - w} ${-h} ${x} ${-h}T${x + w} 6H${x + w * 0.42}Q${x + w * 0.4} ${-h * 0.42} ${x} ${-h * 0.42}T${x - w * 0.42} 6Z`, f) + range(3).map((i) => p(`M${n1(x - w * 0.5 + i * w * 0.42)} ${n1(-h * (0.88 + (i === 1 ? 0.12 : 0)))}l8 -20l12 17Z`, Q.teng, 'stroke-width="4"')).join("");
    const head = (x, y, s) => G(x, y, s, p("M-58 6Q-66 -28 -22 -36Q8 -62 44 -34Q58 -10 40 14Q10 34 -30 26Q-54 22 -58 6Z", f) + p("M-54 12Q-22 26 26 14Q8 34 -28 28Q-48 24 -54 12Z", b, 'stroke-width="3.6"') + c(-4, -20, 11, "#fff", 'stroke-width="3.6"') + c(-7, -19, 4.6, INK, NONE) + line("M-20 -38L8 -36", 5) + c(-48, -8, 3.4, INK, NONE) + p("M-44 18l5 11l6 -8M-24 23l5 10l6 -10", "#fff", 'stroke-width="3"') + line("M-54 -2Q-84 -10 -92 -32M-52 8Q-82 14 -98 2", 4.6, Q.teng) + p("M36 -34Q66 -52 78 -30Q62 -22 46 -20ZM42 -8Q74 -10 78 12Q58 12 40 4Z", Q.teng, 'stroke-width="4"'));
    if (how === "swim") return hump(-40, 58, 78) + hump(74, 50, 62) + p("M140 6Q150 -34 188 -46Q180 -20 190 4Z", f) + head(-140, -44, 0.86);
    return hump(94, 56, 92) + p("M178 6Q184 -34 222 -46Q212 -18 224 4Z", f) + tube("M8 6Q60 -80 -6 -132Q-52 -168 -22 -214", f, 42) + range(6).map((i) => line(`M${[2, 18, 24, 10, -16, -30][i]} ${[-20, -44, -72, -104, -130, -158][i]}l${[22, 24, 24, 18, 12, 18][i]} ${[8, 4, -4, -14, -18, -8][i]}`, 4, b)).join("") + head(-50, -226, 1.05);
  };
  // 一排人在遠方走：頭盔和長槍
  const troop = () => range(6).map((i) => { const x = -156 + i * 62, y = i % 2 ? -8 : 0; return line(`M${x + 22} ${y}V${y - 176}`, 8) + line(`M${x + 22} ${y}V${y - 176}`, 3, Q.he) + p(`M${x + 14} ${y - 172}l8 -26l8 26Z`, "#cfd8d6", 'stroke-width="4"') + G(x, y, 0.62, p("M-34 0V-86Q-32 -108 0 -108T34 -86V0Z", i % 2 ? "#b8785a" : "#c98a5a") + p("M-24 -14V-84H24V-14Z", "#8b9ba0") + c(0, -134, 31, C.skin) + `<g transform="translate(0 -134)">${FACE[["sad", "worry", "shut"][i % 3]]()}${HAT.helm()}</g>`); }).join("");
  const crowd = () => ["鄉人:happy:up,up", "鄉婦:happy:up,wave", "鄉老:happy:out,up"].map((q, i) => { const [n, f, z] = q.split(":"); return G(-122 + i * 122, i === 1 ? -10 : 0, 0.98, S.who(n, f, z)); }).join("");
  const steps = (d, f = "#b9cddb") => d.map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${e(0, 0, 8, 13, f, NONE)}${e(0, 15, 6, 6, f, NONE)}</g>`).join("");
  const NEW = {
    // ----- 望梅止渴 -----
    曹旗: () => line("M-70 0V-300", 13) + line("M-70 0V-300", 5, Q.he) + c(-70, -304, 9, Q.teng) + p("M-64 -286H96Q82 -250 98 -214Q84 -188 96 -160H-64Z", Q.zhu) + p("M-50 -272H78Q68 -248 78 -214Q70 -190 76 -174H-50Z", "#e6644c", NONE) + text(14, -192, "曹", 88, Q.juan),
    軍隊: troop,
    馬: () => horse(),
    空葫蘆: () => `<g transform="rotate(150 0 -70)">${p("M-14 -128Q-34 -118 -26 -96Q-52 -84 -50 -50Q-46 -14 0 -14T50 -50Q52 -84 26 -96Q34 -118 14 -128Z", "#d9a24a")}${r(-9, -146, 18, 20, Q.he, 4)}${line("M-26 -96Q0 -84 26 -96", 5, Q.zhu)}</g>` + p("M36 -8q-9 14 0 18q9 -4 0 -18Z", C.water, 'stroke-width="3.4"'),
    梅林: () => G(0, -24, 1, cloudBox(196, 250) + ume(-104, 0.72) + ume(104, 0.72) + ume(0, 0.92)) + c(-120, 0, 15, "#fffdf6") + c(-150, 18, 8, "#fffdf6"),
    梅樹: () => ume(0, 1.16),
    梅子: () => line("M0 -86Q8 -112 34 -120", 6, "#6b4a30") + p("M8 -104Q36 -124 60 -100Q34 -84 8 -104Z", Q.lv) + c(0, -46, 44, "#cfd65e") + line("M2 -88Q-16 -54 -2 -10", 4, "#a4ab3a") + c(-18, -62, 8, "#f3f6c0", NONE),
    泉: () => p("M-190 0Q-170 -40 -100 -34Q-50 -64 20 -44Q110 -60 190 0Z", "#a7b59a") + p("M-150 0Q-130 -26 -60 -22T70 -26T160 0Z", C.water) + line("M-100 -10q16 -8 32 0t32 0M20 -10q16 -8 32 0t32 0", 4, "#fff"),
    // ----- 急性子吃雞蛋 -----
    蛋案: (x = "") => desk() + e(-10, -56, 50, 11, "#8fc0a9") + (x === "empty" ? "" : p("M-34 -66Q-36 -104 -10 -106T14 -66Q8 -54 -10 -54T-34 -66Z", "#fff4e2")) + cup(70, -52, 0.86) + line("M-88 -56L-44 -66M-90 -62L-46 -72", 7) + line("M-88 -56L-44 -66M-90 -62L-46 -72", 3, Q.zhu),
    滾蛋: (x = "") => (x === "sit" ? "" : line("M-74 -10q22 -14 40 0M-86 -34q18 -10 34 -4M66 -10q-20 -14 -36 0M84 -38q-18 -10 -34 -2M-40 -96q40 -28 84 2", 5, Q.ochre)) + `<g transform="rotate(${x === "sit" ? 0 : 58} 0 -40)">${p("M-32 -40Q-30 -88 0 -90T32 -40Q28 -8 0 -8T-32 -40Z", "#fff4e2")}${line("M-14 -66q4 -10 12 -11", 5, "#fff")}</g>` + (x === "face" ? `<g transform="translate(0 -40) scale(.72)">${FACE.happy()}</g>` : ""),
    破蛋: () => p("M-84 0Q-96 -20 -58 -24Q-30 -42 0 -28Q40 -44 62 -22Q96 -18 82 0Z", "#fffaf0") + e(4, -22, 24, 13, Q.teng) + p("M-68 -18l-16 -30l16 8l8 -14l10 16l14 -8l0 28Z", "#fff4e2", 'stroke-width="4"') + p("M58 -14l4 -26l12 8l12 -14l4 18l14 2l-10 16Z", "#fff4e2", 'stroke-width="4"'),
    屏風: (x = "") => screen("#b8402f", x),
    火盆: () => p("M-54 -48H54L40 -14H-40Z", Q.mo) + line("M-34 -14L-44 0M34 -14L44 0", 9) + [[-28, -52], [0, -56], [28, -52]].map(([x, y]) => c(x, y, 13, "#5b4a44", 'stroke-width="4"')).join("") + p("M-22 -60q-6 -22 8 -36q2 14 12 18q8 -18 4 -34q22 16 20 52Z", C.orange) + p("M-8 -60q0 -12 8 -20q8 10 8 20Z", Q.teng, NONE),
    牆: () => r(-120, -220, 240, 220, "#efe2c2", 2) + range(3).map((i) => line(`M-120 ${-60 - i * 60}H120`, 3, "#d9c8a0")).join("") + r(-128, -236, 256, 20, Q.dai, 4),
    // ----- 路邊的李子 -----
    李樹: (x = "") => plumTree(x === "few" ? 5 : 16),
    李子: (x = "") => line("M2 -84Q4 -104 18 -114", 6, "#6b4a30") + p("M10 -98Q34 -118 56 -98Q32 -82 10 -98Z", Q.lv) + (x === "bite" ? p("M-42 -44Q-44 -86 0 -86Q26 -86 36 -66Q18 -62 22 -48Q6 -44 14 -28Q2 -22 10 -8Q-40 0 -42 -44Z", "#c8405a") + p("M36 -66Q18 -62 22 -48Q6 -44 14 -28Q2 -22 10 -8Q34 -14 40 -40Q42 -56 36 -66Z", "#f0d489") + line("M62 -70l16 -8M66 -46h18M62 -22l16 8", 5, Q.lv) : c(0, -44, 42, "#c8405a") + line("M2 -84Q-14 -52 0 -6", 4, "#96293f") + c(-16, -60, 8, "#f3a9b4", NONE)),
    落李: () => dots([[-70, -10], [-20, -8], [34, -12], [84, -9]], 12, "#c8405a", 4) + pic("fallen-leaf", 8, 4, 30),
    // ----- 門外的客人 -----
    人家: () => door(),
    牛車: () => p("M20 -58H186V-40H20Z", Q.he) + r(56, -150, 118, 92, "#d9a24a", 4) + line("M96 -150V-58M136 -150V-58", 3.6) + p("M38 -146Q114 -200 192 -146Z", Q.zhu) + line("M38 -146Q114 -200 192 -146", 5) + r(70, -136, 38, 50, Q.juan, 3) + wheel(114, 38) + line("M24 -50H-60", 9) + line("M24 -50H-60", 4, Q.he) + G(-112, 0, 0.94, ox()),
    竹馬: () => line("M-60 0L46 -104", 13) + line("M-60 0L46 -104", 6, "#93bb6b") + G(58, -84, 1, pic("horse-face", 0, 0, 74)),
    日中: () => range(12).map((i) => { const a = (i * Math.PI) / 6; return line(`M${n1(Math.cos(a) * 74)} ${n1(-100 + Math.sin(a) * 74)}L${n1(Math.cos(a) * 98)} ${n1(-100 + Math.sin(a) * 98)}`, 10, Q.zhu); }).join("") + c(0, -100, 60, Q.zhu),
    // ----- 十歲的客人 -----
    大門: (ch = "", x = "") => gate(ch, x),
    書案: () => desk(116) + roll(-62, -52) + roll(-44, -66, "#ecd19a") + r(18, -60, 44, 9, Q.mo, 3) + line("M78 -56L104 -108", 9) + line("M78 -56L104 -108", 4, Q.he) + p("M74 -48l4 -14l9 5Z", INK),
    孔老: () => G(-84, 0, 1.02, robe({ top: Q.he, trim: Q.bai, sash: Q.mo, hat: ["guan"], beard: ["long", hei], face: "calm", l: "down", r: "bow" })) + G(84, 0, 1.02, robe({ age: "old", old: 1, top: Q.bai, trim: Q.lv, sash: Q.lv, hair: ["knot", bai], beard: ["long", bai], face: "smile", l: "out", r: "down" })),
    // ----- 雪像什麼 -----
    雪窗: () => r(-150, -170, 300, 170, "#8a3f30", 4) + r(-136, -156, 272, 142, "#c3d6e2", 2) + p("M-136 -60Q-90 -96 -40 -66T60 -72T136 -54V-14H-136Z", "#fff", 'stroke-width="3.4"') + [[-110, -130, 6], [-70, -108, 5], [-24, -136, 7], [18, -106, 5], [58, -132, 6], [104, -112, 7], [-92, -86, 5], [80, -90, 5], [-4, -88, 4]].map(([x, y, q]) => flake(x, y, q)).join("") + line("M-68 -156V-14M0 -156V-14M68 -156V-14", 9, "#8a3f30") + r(-160, -20, 320, 20, "#a54b38", 3),
    撒鹽: () => [[-104, -216, 9], [-60, -186, 7], [-20, -232, 10], [26, -196, 8], [70, -226, 9], [106, -188, 7], [-84, -146, 8], [-36, -138, 9], [12, -152, 7], [58, -142, 9], [96, -140, 8], [-6, -188, 6]].map(([x, y, q], i) => `<g transform="rotate(${i * 23} ${x} ${y})">${r(x - q, y - q, q * 2, q * 2, "#fff", 2, 'stroke-width="3.6"')}</g>`).join("") + p("M-56 -40H56Q52 0 20 0H-20Q-52 0 -56 -40Z", "#8fc0a9") + p("M-56 -40Q-30 -78 0 -72Q32 -80 56 -40Z", "#fff"),
    柳: () => p("M-20 0Q-6 -70 -28 -140Q-40 -190 -12 -232L16 -230Q-4 -190 10 -140Q26 -70 26 0Q0 10 -20 0Z", "#7a5236") + crown([[-58, -236, 46], [0, -262, 54], [60, -238, 46]], "#8dbb62", "#b7d98e") + [[-124, -58, -96], [-96, -96, -70], [-66, -110, -40], [-34, -128, -20], [40, -124, 20], [70, -104, 44], [98, -90, 74], [126, -56, 98]].map(([x, y, x0]) => line(`M${x0} -230Q${x} -190 ${x} ${y}`, 8) + line(`M${x0} -230Q${x} -190 ${x} ${y}`, 3.4, "#8dbb62") + range(4).map((i) => p(`M${x} ${n1(y - 8 - i * 26)}q-15 4 -17 19q16 -2 17 -19ZM${x} ${n1(y - 20 - i * 26)}q15 4 17 19q-16 -2 -17 -19Z`, "#a5cc77", 'stroke-width="3"')).join("")).join(""),
    柳絮: () => [[-110, -60, 17], [-54, -120, 21], [4, -58, 16], [58, -132, 20], [108, -76, 17], [-20, -178, 14], [-88, -180, 13], [96, -190, 14]].map(([x, y, q]) => range(8).map((i) => { const a = (i * Math.PI) / 4; return line(`M${x} ${y}L${n1(x + Math.cos(a) * q)} ${n1(y + Math.sin(a) * q)}`, 4, "#d8d2be"); }).join("") + c(x, y, q * 0.62, "#ffffff", 'stroke="#cfc8b0" stroke-width="3"')).join(""),
    // ----- 一個字的謎 -----
    活門: (x = "") => gate(x === "half" ? "" : "活", x),
    字塊: (...k) => k.map((ch, i) => { const n = k.length, w = n > 3 ? 88 : 104, x = (i - (n - 1) / 2) * (w + 12); return ch === "＋" || ch === "＝" ? text(x, -34, ch, 62, Q.zhu) : r(x - w / 2, -w, w, w, i === n - 1 && k.includes("＝") ? Q.teng : Q.juan, 9) + text(x, -w * 0.18, ch, w * 0.82); }).join(""),
    酪杯: (x = "") => p("M-56 -74H56Q54 -8 26 0H-26Q-54 -8 -56 -74Z", "#8fc0a9") + line("M-54 -44H54", 4, "#5d8f7a") + (x === "open" ? e(0, -74, 56, 14, "#fffaf0") : e(0, -76, 64, 15, "#a54b38") + r(-9, -104, 18, 18, "#a54b38", 6) + p("M-60 -80Q0 -58 60 -80L56 -66Q0 -44 -56 -66Z", "#a54b38", NONE)),
    合蓋: () => c(0, -92, 90, "#a54b38") + c(0, -92, 72, "#c2604a", 'stroke-width="4"') + text(0, -52, "合", 112, Q.juan),
    // ----- 割開的蓆子 -----
    蓆: (x = "") => { const one = (x0, x1) => r(x0, -112, x1 - x0, 112, "#dcbf7d", 5) + range(9).map((i) => line(`M${x0 + 8} ${-100 + i * 11}H${x1 - 8}`, 3, "#b8954d")).join("") + r(x0, -112, 13, 112, Q.hua, 4) + r(x1 - 13, -112, 13, 112, Q.hua, 4); return x === "cut" ? one(-222, -26) + p("M-26 -112l10 14l-10 14l10 14l-10 14l10 14l-10 14l10 14l-10 14Z", "#dcbf7d") + one(26, 222) + p("M26 -112l-10 14l10 14l-10 14l10 14l-10 14l10 14l-10 14l10 14Z", "#dcbf7d") : one(-200, 200); },
    菜畦: () => p("M-190 0Q-176 -30 -120 -26H120Q176 -30 190 0Z", "#8a5a3a") + range(5).map((i) => G(-136 + i * 68, -20, 0.92, p("M0 4Q-34 -6 -32 -44Q-8 -38 0 -8ZM0 4Q34 -6 32 -44Q8 -38 0 -8Z", Q.lv) + p("M0 4Q-14 -30 0 -60Q14 -30 0 4Z", "#93bb6b"))).join(""),
    金片: () => p("M-96 0Q-80 -26 -20 -22Q40 -34 96 0Z", "#8a5a3a") + p("M-34 -18L-22 -56L26 -62L40 -26L8 -12Z", Q.teng) + line("M-14 -48L18 -52", 4, "#fff3b8") + [[-62, -66], [58, -84], [6, -100]].map(([x, y]) => p(`M${x} ${y - 13}q2 11 13 13q-11 2 -13 13q-2 -11 -13 -13q11 -2 13 -13Z`, "#fff3b8", 'stroke-width="3"')).join(""),
    鋤: () => line("M-52 0L46 -150", 13) + line("M-52 0L46 -150", 6, "#c98a4b") + p("M30 -168L76 -156L66 -124L20 -138Z", "#8b9ba0"),
    軒車: () => G(-122, 0, 0.86, horse("#efe6d6", "#6d6157", Q.zi)) + line("M-60 -62H40", 9) + line("M-60 -62H40", 4, Q.he) + r(30, -112, 144, 56, "#8f3a30", 5) + range(4).map((i) => r(42 + i * 32, -102, 22, 34, Q.teng, 3, 'stroke-width="3.4"')).join("") + line("M102 -112V-220", 11) + line("M102 -112V-220", 5, Q.teng) + p("M10 -204Q102 -286 194 -204Q170 -190 148 -204Q126 -190 102 -204Q78 -190 56 -204Q34 -190 10 -204Z", Q.zi) + line("M20 -200v26M184 -200v26", 4, Q.zhu) + wheel(102, 44, "#a54b38") + G(150, -58, 0.52, robe({ top: Q.zi, trim: Q.teng, sash: Q.teng, hat: ["guan"], beard: ["long", hei], face: "calm", l: "front", r: "front", sit: 1 })),
    刀: () => `<g transform="rotate(-34)">${p("M-8 -40L-10 -150Q-2 -168 10 -172L12 -40Z", "#dfe6e4")}${r(-13, -42, 30, 10, Q.teng, 3)}${r(-8, -34, 19, 40, Q.he, 6)}</g>`,
    // ----- 一罈退回來的魚 -----
    魚梁: () => waves(230, -40, C.water) + range(11).map((i) => tube(`M${-150 + i * 30} 0V${-104 + Math.abs(i - 5) * 9}`, "#c79a63", 8)).join("") + tube("M-162 -44Q0 -92 162 -44", "#a97f42", 7) + tube("M-162 -18Q0 -54 162 -18", "#a97f42", 7) + fish(-84, -122, 0.72, "#9fb8c2", -34) + fish(92, -138, 0.62, "#b7c9cc", 28) + p("M-230 0V-20q24 -14 46 0t46 0 46 0 46 0 46 0 46 0 46 0 46 0 46 0 46 0V0Z", "#68b0d6"),
    魚罈: (x = "") => p("M-44 -112H44Q92 -84 78 -32Q70 0 34 0H-34Q-70 0 -78 -32Q-92 -84 -44 -112Z", "#9c6a42") + line("M-74 -66Q0 -46 74 -66M-76 -52Q0 -32 76 -52", 4, "#d9b875") + (x === "seal" ? "" : fish(-20, -140, 0.72, "#e0a878", 66) + fish(20, -146, 0.76, "#d99a68", 112)) + r(-52, -128, 104, 20, "#7b5236", 8) + (x === "seal" ? p("M-58 -124Q-50 -160 0 -160T58 -124Z", "#d9c08a") + line("M-54 -122Q0 -108 54 -122", 8, Q.zhu) + r(-20, -150, 40, 78, Q.zhu, 3) + text(0, -98, "封", 34, Q.juan) : line("M-44 -206q-12 -14 0 -28t0 -28M0 -220q-12 -14 0 -28t0 -28M44 -206q-12 -14 0 -28t0 -28", 5, "#c9b48a")),
    母信: () => `<g transform="rotate(-3)">${r(-92, -150, 184, 150, "#fff6df", 3)}${range(6).map((i) => line(`M${72 - i * 29} -134V-16`, 2.6, "#d98a74")).join("")}${["汝為吏以", "官物見餉", "非唯不益", "乃增吾憂"].map((w, j) => [...w].map((ch, i) => text(57 - j * 29, -112 + i * 29, ch, 23)).join("")).join("")}</g>`,
    織機: () => r(-100, -14, 200, 14, Q.he, 3) + tube("M-88 -10L-60 -180M88 -10L60 -180", "#a97f42", 9) + r(-76, -188, 152, 14, Q.he, 4) + r(-66, -120, 132, 78, "#a9c4d6", 2) + range(9).map((i) => line(`M${-58 + i * 14.500} -174V-42`, 2.4)).join("") + r(-74, -126, 148, 12, Q.he, 4) + range(3).map((i) => line(`M-64 ${-60 - i * 14}H64`, 4, Q.hua)).join(""),
    木屑: () => p("M-120 0Q-104 -40 -50 -44Q-20 -78 26 -60Q80 -58 96 -26Q118 -18 124 0Z", "#e6c58c") + range(12).map((i) => line(`M${-90 + i * 16} ${-12 - (i % 4) * 11}q8 -12 16 -2`, 4, "#b98f4d")).join("") + G(74, -34, 1, line("M0 0L46 -128", 12) + line("M0 0L46 -128", 5, Q.he) + p("M-26 10L20 -8L10 -40L-34 -24Z", "#8b9ba0")),
    // ----- 第三個大害 -----
    虎: tiger,
    蛟: jiao,
    浪: () => waves(250, -58, "#4a97c6", 5) + p("M-250 0V-30q25 -18 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0V0Z", "#8fcbe6"),
    鄉親: crowd,
    鑼: () => line("M-60 0V-190H60V0", 13) + line("M-60 0V-190H60V0", 5, Q.zhu) + line("M-24 -190V-150M24 -190V-150", 4) + c(0, -108, 48, Q.teng) + c(0, -108, 30, "#f7dc86", 'stroke-width="4"') + line("M66 -120l20 -10M68 -92l22 4M-66 -120l-20 -10M-68 -92l-22 4", 5, Q.ochre),
    橋: () => p("M-230 0V-28Q-120 -128 0 -128T230 -28V0H150Q140 -72 0 -78Q-140 -72 -150 0Z", "#c9b99a") + line("M-230 -28Q-120 -128 0 -128T230 -28", 5) + range(7).map((i) => line(`M${-150 + i * 50} ${n1(-104 - 22 * Math.cos(((i - 3) / 3) * 1.4))}v-34`, 8)).join("") + line("M-176 -100Q-90 -168 0 -168T176 -100", 9) + line("M-176 -100Q-90 -168 0 -168T176 -100", 4, Q.zhu),
    // ----- 雪夜的小船 -----
    小船: boat,
    雪門: () => door(1),
    雪松: () => pine(1),
    松: () => pine(0),
    竹: () => bamboo(0),
    雪竹: () => bamboo(1),
    酒爐: () => p("M-46 -52H46L36 0H-36Z", "#a54b38") + p("M-16 -10q-6 -20 6 -32q4 10 12 10q4 -8 2 -14q14 14 10 36Z", Q.teng, 'stroke-width="3.4"') + p("M-34 -96H34Q40 -56 24 -52H-24Q-40 -56 -34 -96Z", "#8fc0a9") + e(0, -96, 34, 8, "#e8f3ea") + tube("M34 -82Q58 -84 60 -98", "#8fc0a9", 7) + line("M-14 -120q-8 -10 0 -20t0 -20M12 -120q-8 -10 0 -20t0 -20", 4.6, "#fff"),
    琴: () => desk(128, Q.mo) + p("M-120 -56Q-124 -74 -100 -74H96Q126 -74 122 -56Z", "#8f3a30") + range(5).map((i) => line(`M-108 ${-71 + i * 3}H112`, 1.6, Q.juan)).join("") + range(6).map((i) => c(-70 + i * 28, -60, 2.6, Q.teng, NONE)).join("") + G(0, -96, 0.9, r(-62, -118, 124, 118, "#f2e4c4", 2) + p("M-54 -22Q-26 -92 -4 -40Q22 -98 54 -22Z", Q.qing, 'stroke-width="3"') + c(30, -92, 9, Q.zhu, 'stroke-width="3"') + r(-70, -126, 140, 10, Q.he, 4) + r(-70, -4, 140, 10, Q.he, 4)),
    雪腳印: (x = "") => (x === "one" ? "" : steps([[118, -22, 78], [84, -40, 74], [40, -28, 80], [0, -46, 76], [-42, -32, 80], [-84, -50, 76], [-126, -36, 80]])) + steps([[-120, -96, -100], [-80, -82, -98], [-38, -100, -102], [2, -86, -98], [44, -104, -100], [86, -90, -98], [124, -108, -102]]),
    // ----- 兩隻鶴 -----
    鶴: crane,
    羽: () => [[-70, -14, -18], [-8, -30, 30], [58, -14, -40], [20, -58, 8]].map(([x, y, a], i) => `<g transform="translate(${x} ${y}) rotate(${a})">${p("M-34 0Q-10 -17 34 -3Q-6 15 -34 0Z", i % 2 ? Q.mo : "#fffdf8", 'stroke-width="4"')}${line("M-44 2L30 -2", 3, i % 2 ? "#8b8c90" : INK)}</g>`).join(""),
    魚籃: () => fish(-20, -72, 0.62, "#9fb8c2", 60) + fish(18, -76, 0.66, "#b7c9cc", 118) + p("M-54 -56H54L40 0H-40Z", "#d0a566") + line("M-50 -38H50M-46 -20H46M-26 -56V0M0 -56V0M26 -56V0", 3.4, "#8a5f42") + line("M-46 -56Q0 -128 46 -56", 9) + line("M-46 -56Q0 -128 46 -56", 4, "#d0a566"),
    岩: () => p("M-150 0Q-160 -60 -110 -84Q-90 -140 -30 -122Q20 -160 60 -106Q120 -104 128 -52Q160 -30 150 0Z", "#a9b3a0") + p("M-110 -84Q-60 -70 -30 -122M60 -106Q40 -60 86 -40M-60 0Q-50 -40 -10 -46", "", 'fill="none" stroke-width="4"') + p("M-104 -82Q-88 -134 -34 -118Q-56 -96 -104 -82Z", "#8fb87c", 'stroke-width="4"'),
  };
  Object.assign(S.PROP, NEW);
  S.NEW = Object.keys(NEW);
  // 後面幾卷（js/story-art-4.js）也用這些畫法
  S.gu = { Q, NONE, n1, pin, text, blob, dots, roof, crown, leaves, trunk, cloudBox, pine, bamboo, horse, ox, fish, wheel, gate, door, desk, slips, roll, cup, waves, jiao, robe };
  // 真正有多高（量出來的）：封面、手卷和平面的畫面用
  Object.assign(S.TALL, {
    曹旗: 316, 軍隊: 209, 馬: 209, 空葫蘆: 147, 梅林: 333, 梅樹: 312, 梅子: 123, 泉: 55, 蛋案: { "": 109, empty: 90 }, 滾蛋: { "": 113, sit: 93 }, 破蛋: 57, 屏風: 197, 火盆: 115, 牆: 239,
    李樹: 269, 李子: 117, 落李: 27, 人家: 231, 牛車: 176, 竹馬: 148, 日中: 201, 大門: 307, 書案: 111, 孔老: 252, 雪窗: 173, 撒鹽: 249, 柳: 319, 柳絮: 207, 活門: { "": 307, half: 203 }, 字塊: 107,
    酪杯: { "": 107, open: 91 }, 合蓋: 185, 蓆: 115, 菜畦: 78, 金片: 116, 鋤: 171, 軒車: 248, 刀: 155, 魚梁: 176, 魚罈: { "": 279, seal: 163 }, 母信: 158, 織機: 191, 木屑: 165, 虎: { "": 199, down: 135 },
    蛟: { "": 280, swim: 101 }, 浪: 73, 鄉親: 244, 鑼: 193, 橋: 171, 小船: { "": 131, snow: 141, "snow-lamp": 141 }, 雪門: 231, 雪松: 245, 松: 243, 竹: 272, 雪竹: 273, 酒爐: 163, 琴: 212, 雪腳印: 123,
    鶴: { "": 233, up: 251, sad: 135, fly: 239 }, 羽: 76, 魚籃: 117, 岩: 141,
  });
})(typeof window !== "undefined" ? window : globalThis);
