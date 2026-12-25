(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 世說新語第二到第十卷用的人和東西（2026-12-25）。畫法和 js/story-art-3.js 一樣：原點在腳底中間，墨線 5。
  const A = L.TownArt,
    S = L.StoryArt;
  if (!A || !S || !S.gu) return;
  const { C, INK, p, r, c, e, pic, range } = A;
  const { HAIR, HAT, CAST, line, tube, G } = S;
  const { Q, NONE, n1, pin, text, blob, dots, roof, crown, leaves, trunk, cloudBox, horse, ox, fish, wheel, gate, door, desk, roll, cup, waves, jiao, robe } = S.gu;

  // ---------- 帽子、頭髮 ----------
  Object.assign(HAT, {
    // 皇帝的冕：上面一塊平平的板，前後垂著珠子
    mian: (f = Q.mo) => p("M-24 -24L-18 -52H18L24 -24Z", f) + p("M-33 -10q0 -20 33 -21q33 1 33 21q-32 -12 -66 0Z", f) + pin(-32, -34, 34, -34) + range(6).map((i) => line(`M${-40 + i * 16} -56v24`, 2.6, Q.teng) + c(-40 + i * 16, -42, 3.4, Q.zhu, NONE) + c(-40 + i * 16, -31, 3.4, "#fffaf0", NONE)).join("") + p("M-50 -68H50L46 -54H-46Z", f) + line("M-46 -61H46", 3, Q.teng),
    // 小皇帝的金冠
    xiao: (f = Q.teng) => p("M-15 -34L-19 -58L-8 -49L0 -64L8 -49L19 -58L15 -34Z", f) + c(0, -46, 4, Q.zhu, 'stroke-width="2.6"'),
    // 北方人的毛帽
    fur: (f = "#8a5f3c") => p("M-37 0q-6 -52 37 -54q43 2 37 54l-12 2q0 -22 -6 -24q-19 -8 -38 0q-6 2 -6 24Z", f) + p("M-34 -22q34 -18 68 0l-3 14q-31 -14 -62 0Z", "#d9b98b") + c(0, -56, 8, "#d9b98b"),
    // 包著頭的布
    bao: (f = "#c9b98f") => p("M-34 -6q-4 -44 34 -46q38 2 34 46q-32 -16 -68 0Z", f) + p("M28 -30q22 -10 24 6q-8 12 -22 6ZM30 -22q20 10 12 24q-14 -2 -16 -16Z", f) + line("M-30 -18q30 -12 60 0", 3.4, "rgba(16,48,44,.4)"),
  });
  Object.assign(HAIR, {
    // 貴婦人：高高的髻、兩支金簪、一朵花
    noble: (h) => ({ b: p("M-22 -30Q-34 -64 -6 -66Q10 -78 22 -62Q38 -52 22 -30Z", h), f: p("M-33 9a33 39 0 0 1 66 0q-6 -16 -16 -23q-9 -8 -17 -9q-8 1 -17 9q-10 7 -16 23Z", h) + pin(-30, -50, 30, -46) + line("M26 -46v16", 2.6, Q.teng) + c(26, -26, 4, Q.zhu, 'stroke-width="2.6"') + pic("hibiscus", -24, -38, 26) }),
    // 小孩：頭髮垂下來、旁邊綁一個、前面留一撮、後面紮一束
    tiao: (h) => ({ f: p("M-37 27Q-46 -42 0 -43T37 27Q31 33 25 27Q29 4 22 -13Q12 -7 0 -8T-22 -13Q-29 4 -25 27Q-31 33 -37 27Z", h) + line("M-9 -34q9 -5 18 0", 3, "#5a4030") }),
    side: (h) => ({ b: c(25, -40, 16, h), f: p("M-33 8a33 38 0 0 1 66 0q-4 -15 -14 -22q-22 12 -44 0q-6 9 -8 22Z", h) + line("M13 -32q10 -8 19 3", 6, Q.hua) }),
    peach: (h) => ({ f: p("M-15 -30Q-18 -47 0 -44Q18 -47 15 -30Q11 -15 0 -11Q-11 -15 -15 -30Z", h) + line("M-29 -12q3 -8 8 -12M29 -12q-3 -8 -8 -12", 2.6, "#c9a184") + p("M-7 -41q7 -9 14 0q-7 5 -14 0Z", Q.zhu, 'stroke-width="2.6"') }),
    tail: (h) => ({ b: p("M-7 -40Q-10 -66 12 -70Q38 -72 42 -44Q28 -54 16 -46Q8 -42 8 -36Z", h) + r(-10, -47, 20, 9, Q.lan, 3, 'stroke-width="3"'), f: p("M-33 8a33 38 0 0 1 66 0q-6 -18 -16 -24q-20 2 -30 -6q-14 12 -20 30Z", h) }),
    // 剪短了的頭髮（陶侃的媽媽）
    crop: (h) => ({ f: p("M-35 18q-6 -56 35 -57t35 57q-8 2 -10 -4q2 -20 -8 -30q-18 0 -28 -8q-12 10 -15 24q0 12 -1 18q-4 4 -8 0Z", h) }),
  });

  // ---------- 人：名字 年紀 衣服 領子 腰帶 頭 鬍子 其他 ----------
  // 年紀 a 大人、k 大孩子、s 小孩、o 老人；頭：jin 布巾、guan 冠、mian 冕、li 斗笠…或髮型 knot zong tuft loop low noble wild none
  const AGE = { a: "adult", k: "kid", s: "small", o: "old" },
    HEI = "#2b1c12",
    col = (x) => (x[0] === "#" ? x : Q[x] || x);
  `
張玄之 s teng zhu hua tiao -
大人甲 a qing mo ochre jin must
大人乙 a zi juan mo jin:#5a4a3c long
鍾毓 k lan bai zhu zong -
鍾會 s tao bai lv peach -
鍾會大 a lv bai zhu jin must
文帝 a mo teng zhu mian must
何晏 s bai zhu hua side -
孔坦 a qing bai mo jin must
楊兒 k zhu bai mo tail -
孺子 k lan bai he zong -
康伯 s #c4b28c juan he tiao - short slim
韓母 a dai juan he low - skirt:he slim
韓康伯 a lan bai teng jin must
客甲 a lv teng he jin:#5a4a3c must
客乙 a #b07a4a juan hua jin long
季方 s tao bai lv tuft -
元帝 a zhu mo teng guan long
明帝 s teng zhu hua xiao -
長安人 a hui juan he li must slim
魏明帝 a #5b4a7c teng zhu mian must
小兒 s #c4b28c juan he knot - short slim
病人 a #ddd5c2 bai hui knot must
主人 a ochre bai mo jin long
顧和 a #7fa08f bai zhu jin must
顧敷 s zhu bai teng peach -
孝武帝 k teng zhu mo xiao -
孝武帝大 a #8a3a30 teng teng mian must
鄰人 a he juan ochre knot must short slim
郝隆 a #c98a5a bai mo jin must
顧愷之 a tao bai hua jin must
王敦 a zhu mo teng guan must
公主 a tao bai zhu noble - skirt:teng
宮女甲 a lan bai zhu loop - skirt:bai band:#86a9c4
宮女乙 a #a9c98f bai zhu loop - skirt:bai band:#a9c98f
老王戎 a teng zhu hua jin long
蔡謨 a hua bai teng guan long
謝尚 a #5f8f8a bai teng guan must
阮咸 a lv bai he knot must
富人 a zi teng teng guan must
王導 a #3f6f6a bai teng guan long
陸玩 a ochre bai hua jin must
劉惔 a bai hua hua jin -
王澄 a zhu teng mo guan must
羅友 a #b08a5a juan he knot must
桓伊 a hua teng zhu guan must
遠客 a hui juan he li must slim
衛展 a #6d6a45 juan mo guan long
外甥 a lan bai mo jin -
桓溫 a #8a3a30 teng teng guan must armor:#7b6a58
少年桓溫 a #b5653a bai mo knot -
參軍 a #6f97b8 juan he jin must
謝玄 k #8f6aa8 teng teng knot -
謝將軍 a #8f6aa8 teng teng helm - armor:#8b9ba0 cape:zhu
王恭 a bai lv lv jin -
王忱 a ochre teng mo jin must
王粲 a qing juan he jin must
曹丕 a hua teng zhu jin must
皇帝曹丕 a hua teng zhu mian must
庾亮 a #4f6a8f bai teng guan long
小叔敖 s lv juan he tiao -
顧榮 a #b0552f juan mo jin must
端肉人 a he juan mo bao - short slim
恩人 a #5f6f52 juan he knot must short slim
謝據 k #a9c98f bai he knot -
荀巨伯 a hua bai he jin must
胡兵 a #8a6a4a #d9b875 he fur must:#7a4a24 short slim armor:#6b5a48
呂安 a #c4603a bai mo jin must
嵇喜 a zi teng teng guan must
嵇康 a #dfe6e4 hua hua knot must
小嵇紹 s #dfe6e4 hua hua side -
嵇紹 a #dfe6e4 hua zhu jin -
阮裕 a #6f8a5a bai he jin long
鄭玄 a he bai mo jin long
服虔 a #5f7a8a juan zhu jin must
服虔僕 a #a98f5a juan he bao must short slim
苻堅 a #3f3f4a teng zhu mian long
郗超 a zi bai teng jin long
郗超少 a zi bai teng jin must
康僧淵 a ochre he 0 none must:#7a4a24 monk nose
滿奮 a qing bai he jin must
晉武帝 a #a8382f teng mo mian must
桓沖 a #5a6a7c juan he knot must
桓沖新 a zhu teng teng guan must
桓夫人 a tao bai zhu low - skirt:hua slim
鄧艾 a #5f7a55 juan teng helm must armor:#8b9ba0
司馬昭 a mo zhu teng guan long
王坦之 a #4f6a4a bai teng guan must
范啟 a #c49a5a bai mo jin long:#b7b2a6
張華 a #8a5f42 teng mo guan long
荀隱 a bai zhu zhu jin -
孫楚 a #6f97b8 bai he knot must
王濟 a zhu bai teng jin must
阮修 a #8f8f6a juan mo knot must
司馬道子 a zi teng teng guan must
謝重 a lan bai hua jin -
小書僮 s qing bai zhu peach - short slim
桓玄 a #3f3f4a zhu teng guan must
桓道恭 a #7a6a4a juan zhu jin must
殷仲堪 a #5a7a7a bai mo guan long
殷仲堪少 a #5a7a7a bai mo knot -
簡文帝 a #e0c98a bai lv jin must
羊祜 a #6f8a5a bai teng jin long
劉爰之 a lan juan he jin -
莊子 a bai lv he knot long
惠子 a hua juan zhu jin must
子敬 a bai hua lv jin -
張翰 a #b0702f bai lv jin must
阮籍 a #4a5a78 juan he knot must
樵夫 a he juan mo li must short slim
許璪 a tao juan he jin must
蔡系 a #8a5a3f juan mo jin must
謝萬 a bai zi zi jin must
郗鑒 a #a5623a teng teng guan long:#8d8a80
郗姑娘 a teng zhu zhu noble - skirt:bai band:#cf4a34
門生 a qing juan he jin -
王家郎甲 a zhu teng mo guan -
王家郎乙 a lan bai mo guan -
王家郎丙 a lv teng zhu guan -
夏侯玄 a #3f4a6a bai teng jin must
周顗 a #5f4a6a teng teng guan long
褚裒 a hui bai he jin must
沈充 a zhu teng mo guan must
祖約 a zi teng mo jin must
阮孚 a #8f5f34 bai he knot must
黃鬚帝 a he juan zhu helm must:#d9a03c armor:#8b9ba0 cape:hua
賣飯婆婆 o #a98f5a juan he low:#d8d2c4 - skirt:he slim old
荀勖 a #5f7f4a bai mo guan must
廚娘 a ochre juan he bao - skirt:dai slim
安道少 k lv bai mo tail -
范宣 o he bai mo jin long:#b7b2a6 old
石崇 a #8f2f3f teng teng guan must
王愷 a #2f5f5a teng teng guan must
管家 a hui juan mo jin must
車夫 a he juan ochre li must short slim
衛玠 s bai zhu hua tiao -
樂廣 a #6a5aa0 bai teng jin long
官差 a #3f4a5a juan zhu jin must short slim
書僮 k qing bai he side -
王安期 a #3a6a8f bai teng guan must
曹植 a bai lan hua jin -
謝石 a #4f6a8f bai ochre jin long
車胤 a lv juan he jin -
袁羊 a tao bai mo jin must
少年石勒 k #a98f5a juan he wild - short slim
石勒 a #6b4530 #d9b875 zhu fur long:#5b3a2a
讀書人 a qing bai mo jin must
崔烈 a zi bai teng guan long
袁宏 a #a98f5a juan he knot - short slim
袁宏大 a hua bai teng guan must
孫綽 a #8a7a3a bai zhu jin must
左思 a #7a8a5a juan he knot must
皇甫謐 o hui bai he jin long:#c9c4b8 old
慧遠 o ochre he 0 none long:#e6e2d8 monk old
小沙彌甲 s #c4b28c he 0 none - monk
小沙彌乙 s #cbb47e he 0 none - monk
陳母 o dai juan he low:#8a857c - skirt:he slim old
陳遺 a #a5856a juan mo jin must short slim
小吏 a hui juan he jin must short slim
周文王 a teng bai zhu guan long:#8d8a80
郗愔 o #6f5a3a teng teng guan long:#b7b2a6 old
王衍 a bai mo teng guan must
郭氏 a zi teng teng noble - skirt:zhu
乳母年輕 a lan bai he low - skirt:dai slim
乳母 o lan juan he low:#9a948a - skirt:dai slim old
漢武帝 a mo zhu teng mian long
東方朔 a teng mo zhu jin must
范逵 a hua teng mo guan must cape:#8a5f42
陶母短髮 a lan bai hua crop:#6a5f58 - skirt:dai slim
殷羨 a #5f7a8a bai teng guan must
王述 a #6f97b8 bai zhu guan must
戴淵 a #4f5f3f juan zhu wild - short slim
戴將軍 a #4f5f3f teng zhu helm must armor:#8b9ba0 cape:zhu
強盜甲 a he juan mo bao:#cf4a34 must short slim
強盜乙 a dai juan ochre wild must short slim
陸機 a bai lan lan jin must
殷浩 a #7f9a8a bai hua jin must
殷浩老 o #7f9a8a bai hua jin long:#c9c4b8 old
許允婦 a zhu teng teng noble - skirt:zhu
許允 a hua bai zhu guan -
許家婢女 k lan bai he loop - slim
桓範 a #5f5a4a juan mo guan long
`
    .trim()
    .split("\n")
    .forEach((x) => {
      const [name, age, top, trim, sash, head, beard, ...more] = x.split(" ");
      const o = { robe: 1, age: AGE[age], top: col(top), trim: col(trim), sash: sash === "0" ? 0 : col(sash) };
      const [h, hc] = head.split(":");
      if (h === "xiao") Object.assign(o, { hair: ["knot", HEI], hat: ["xiao"] });
      else if (HAT[h] && h !== "none") o.hat = hc ? [h, hc] : [h];
      else o.hair = [h, hc || HEI];
      if (beard !== "-") o.beard = [beard.split(":")[0], beard.split(":")[1] || HEI];
      for (const m of more) {
        const [k, v] = m.split(":");
        o[k] = v ? col(v) : 1;
      }
      if (o.short) o.bot = Q.dai;
      CAST[name] = o;
    });

  // ---------- 東西 ----------
  const spark = (list, f = "#fff3b8") => list.map(([x, y, q = 1]) => G(x, y, q, p("M0 -13q2 11 13 13q-11 2 -13 13q-2 -11 -13 -13q11 -2 13 -13Z", f, 'stroke-width="3"'))).join("");
  const steam = (x, y, n = 3) => range(n).map((i) => line(`M${x + (i - (n - 1) / 2) * 20} ${y}q-8 -12 0 -24t0 -24`, 4, "#b9ab8c")).join("");
  const flame = (x, y, s = 1) => G(x, y, s, p("M-26 0q-16 -30 4 -56q2 18 14 22q6 -30 2 -50q34 26 30 84Z", C.orange) + p("M-9 -2q-2 -18 9 -30q12 14 9 30Z", Q.teng, NONE));
  const glow = (x, y, q) => `<circle cx="${x}" cy="${y}" r="${q}" fill="#ffe08a" stroke="none" opacity=".34"/>`;
  const coin = (x, y, q = 17) => c(x, y, q, Q.teng, 'stroke-width="3.6"') + r(x - q * 0.3, y - q * 0.3, q * 0.6, q * 0.6, "#8a6a2f", 0, NONE);
  const coins = (rows, w = 34, q = 17) => rows.map((n, j) => range(n).map((i) => coin((i - (n - 1) / 2) * w, -q - j * q * 1.36, q)).join("")).join("");
  const bowl = (f = "#8fc0a9", w = 56, h = 62) => p(`M${-w} ${-h}H${w}Q${w - 4} -8 ${w * 0.46} 0H${-w * 0.46}Q${-w + 4} -8 ${-w} ${-h}Z`, f) + line(`M${-w + 5} ${-h * 0.62}H${w - 5}`, 4, "rgba(16,48,44,.34)");
  const plate = (w = 104, f = "#e8f0ea") => p(`M${-w} -20H${w}Q${w * 0.7} 0 ${w * 0.4} 0H${-w * 0.4}Q${-w * 0.7} 0 ${-w} -20Z`, f) + e(0, -20, w, 9, f, 'stroke-width="4"');
  // 掛著的畫：上下兩根軸
  const hang = (w, h, inner) => line(`M0 ${-h - 34}L${-w * 0.5} ${-h - 10}M0 ${-h - 34}L${w * 0.5} ${-h - 10}`, 4) + r(-w - 12, -h - 18, w * 2 + 24, 15, Q.he, 6) + r(-w, -h - 6, w * 2, h - 6, "#f6ecd2", 0) + r(-w + 12, -h + 8, w * 2 - 24, h - 36, "#fffaf0", 0, 'stroke-width="3"') + inner + r(-w - 16, -16, w * 2 + 32, 15, Q.he, 6) + c(-w - 18, -8, 7, Q.teng) + c(w + 18, -8, 7, Q.teng);
  // 畫裡的人頭：eyes 是 yes / no / mist，hairs 是臉上的三根毛
  const face = (eyes, hairs, hat = "jin") => G(0, -98, 1.5, p("M-52 60Q-46 22 0 22T52 60Z", "#6f97b8") + line("M-10 26L4 44L16 26", 6, "#fffaf0") + c(0, -6, 31, C.skin) + G(0, -6, 1, HAT[hat]()) + (eyes === "no" ? e(-11, -4, 7, 5, "#fff", 'stroke-width="2.6"') + e(11, -4, 7, 5, "#fff", 'stroke-width="2.6"') : e(-11, -4, 7, 5, "#fff", 'stroke-width="2.6"') + e(11, -4, 7, 5, "#fff", 'stroke-width="2.6"') + c(-11, -4, 3.4, INK, NONE) + c(11, -4, 3.4, INK, NONE)) + (eyes === "mist" ? line("M2 -12q10 -5 20 0M2 -5q10 -5 20 0M2 2q10 -5 20 0", 4, "rgba(255,255,255,.86)") : "") + line("M-18 -13q6 -4 13 -1M18 -13q-6 -4 -13 -1", 3) + line("M-7 12q7 5 14 0", 3.4) + line("M-12 8q6 -4 11 0q6 -4 12 0", 3.6) + (hairs ? line("M22 2l13 -7M23 6l14 0M22 10l12 7", 3) : ""));
  const lampStand = () => glow(0, -150, 78) + p("M-34 0Q-30 -14 0 -16T34 0Z", Q.he) + line("M0 -12V-120", 13) + line("M0 -12V-120", 6, "#c98a4b") + p("M-34 -130H34Q30 -112 0 -112T-34 -130Z", "#8fc0a9") + p("M-10 -132q-9 -18 10 -40q19 22 10 40Z", C.orange, 'stroke-width="3.6"') + p("M-4 -133q-2 -10 4 -18q7 9 4 18Z", "#fff3b8", NONE);
  const table = (w, f = "#9c5b3a", h = 44) => r(-w, -h, w * 2, 13, f, 4) + p(`M${-w + 10} ${-h + 13}L${-w + 4} 0h14L${-w + 26} ${-h + 13}ZM${w - 10} ${-h + 13}L${w - 4} 0h-14L${w - 26} ${-h + 13}Z`, f);
  const bed = (w = 190) => r(-w, -46, w * 2, 20, "#b07a4a", 4) + range(5).map((i) => p(`M${n1(-w + 12 + i * ((w * 2 - 24) / 5))} -26h${n1((w * 2 - 24) / 5 - 8)}v14q-14 -10 ${n1(-((w * 2 - 24) / 5 - 8) / 2)} -10t${n1(-((w * 2 - 24) / 5 - 8) / 2)} 10Z`, "#7a4a2e", 'stroke-width="3.6"')).join("") + r(-w, -12, w * 2, 12, "#8a5f42", 3);
  const hut = (w = 120) => r(-w * 0.72, -104, w * 1.44, 104, "#ead9b0", 2) + r(-26, -74, 52, 74, "#8a5f42", 2) + line("M0 -74V0", 3) + p(`M${-w} -92Q${-w * 0.5} -188 0 -196T${w} -92Q${w * 0.5} -76 0 -78T${-w} -92Z`, "#d9b36a") + range(7).map((i) => line(`M${n1(-w * 0.78 + i * w * 0.26)} ${n1(-92 - 8 * Math.sin((i / 6) * Math.PI))}L${n1(-w * 0.4 + i * w * 0.133)} ${n1(-142 - 34 * Math.sin((i / 6) * Math.PI))}`, 3, "#a97f42")).join("");
  const coat = (f, trim, patch = "") => p("M-34 -150Q0 -164 34 -150L118 -112L98 -62L54 -84L62 0H-62L-54 -84L-98 -62L-118 -112Z", f) + line("M-14 -156L10 -96M22 -156L-24 -70", 15) + line("M-14 -156L10 -96M22 -156L-24 -70", 7, trim) + r(-60, -66, 120, 13, trim, 3) + patch;
  const clothes = (x, f, trim) => G(x, -34, 0.76, coat(f, trim));
  const drip = (x, y, s = 1) => G(x, y, s, p("M0 -46q-24 32 0 46q24 -14 0 -46Z", C.water) + line("M-6 -14q0 8 6 9", 3, "#fff"));
  const nest = () => p("M-46 0Q-40 26 0 28T46 0Q0 14 -46 0Z", "#a97f42") + line("M-40 6l24 14M-14 6l26 16M14 4l20 14M40 4l-26 18", 3, "#6b4a30");
  const magpie = (x, y, s = 1) => G(x, y, s, p("M20 -20L84 -4L80 8L14 -4Z", Q.mo) + p("M-34 -26Q-30 -54 0 -50Q32 -46 28 -16Q10 2 -18 -4Q-36 -10 -34 -26Z", "#fffdf8") + p("M-36 -30Q-40 -58 -14 -60Q8 -60 10 -40Q-10 -28 -36 -30Z", Q.mo) + p("M-38 -44L-60 -38L-38 -34Z", "#6f7a78", 'stroke-width="3.6"') + c(-22, -46, 3, "#fff", NONE) + p("M-4 -34Q28 -40 40 -14Q14 -10 -4 -34Z", "#3f5f86", 'stroke-width="4"'));
  const tower = (n) => range(n).map((i) => { const w = 92 - i * 13, y = -i * 62; return r(-w * 0.74, y - 44, w * 1.48, 44, "#ead9b0", 0) + range(4).map((k) => r(n1(-w * 0.66 + k * w * 0.42), y - 44, 8, 44, Q.zhu, 0, 'stroke-width="3"')).join("") + roof(0, y - 40, w, 24, "#54687a"); }).join("");
  const stalk = (x, a, f = "#c9b04a") => `<g transform="translate(${x} 0) rotate(${a})">${line("M0 0Q-2 -70 4 -116", 6, "#8fae4a")}${p("M0 -40Q-26 -66 -38 -104Q-12 -88 0 -40ZM2 -30Q28 -60 44 -90Q14 -80 2 -30Z", "#a9c95e", 'stroke-width="3.4"')}${range(6).map((i) => e(8 + i * 7, -118 + i * i * 2.2 + (i % 2 ? 7 : -3), 7, 4.6, f, 'stroke-width="2.6"')).join("")}</g>`;
  const letter = (x, y, a, s = 1) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${a}) scale(${s})">${r(-40, -26, 80, 52, "#fff6df", 2)}${r(-9, -26, 18, 52, Q.zhu, 0, 'stroke-width="3"')}${line("M-30 -12h12M-30 0h12M22 -10h12", 2.6, "#b9ab8c")}</g>`;
  const coral = (s = 1) => G(0, 0, s, line("M0 -30Q-6 -90 2 -150M-2 -70Q-44 -90 -56 -146M-30 -98Q-62 -98 -78 -122M0 -90Q42 -104 58 -160M26 -106Q58 -104 80 -132M2 -140Q-12 -172 -22 -196M2 -146Q22 -176 34 -204M-54 -136Q-64 -160 -60 -182M56 -150Q72 -176 70 -196", 21) + line("M0 -30Q-6 -90 2 -150M-2 -70Q-44 -90 -56 -146M-30 -98Q-62 -98 -78 -122M0 -90Q42 -104 58 -160M26 -106Q58 -104 80 -132M2 -140Q-12 -172 -22 -196M2 -146Q22 -176 34 -204M-54 -136Q-64 -160 -60 -182M56 -150Q72 -176 70 -196", 12, "#d9402f") + line("M-3 -40Q-8 -90 0 -140M-52 -132Q-60 -158 -58 -174M54 -148Q68 -170 67 -186", 3.4, "#f59a80"));
  const hopBuddy = (x, y, s, kind) => pic(kind, x, y, s);
  // 躺著的人（頭在左邊）：belly 是露出來的肚子
  const lying = (top, trim, faceKey, belly, extra = "") =>
    p("M-104 -2Q-116 -46 -60 -56Q-20 -58 0 -60Q40 -112 84 -64Q130 -52 170 -34L176 -4Z", top) +
    (belly ? p("M2 -58Q40 -112 84 -62Q60 -40 40 -40T2 -58Z", C.skin) + c(44, -70, 3.6, "#c98a6a", NONE) + line("M0 -58Q12 -34 40 -36T86 -60", 11) + line("M0 -58Q12 -34 40 -36T86 -60", 5, trim) : "") +
    e(184, -20, 9, 17, Q.mo) + e(200, -18, 9, 17, Q.mo) +
    `<g transform="translate(-134 -40) rotate(-78)">${c(-30, 4, 6.5, C.skin)}${c(30, 4, 6.5, C.skin)}${c(0, 0, 31, C.skin)}${(S.FACE[faceKey] || S.FACE.happy)()}${HAT.jin()}</g>` + extra;

  const NEW = {
    // ===== 第二卷：聰明的孩子 =====
    門牙: () => pic("tooth", 0, 0, 122) + spark([[-62, -96], [60, -52, 0.8]], "#fff"),
    米粒: () => [[-70, -10, 20], [-34, -26, -30], [4, -8, 10], [40, -30, 50], [76, -12, -20], [-8, -48, 0], [54, -58, 30]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${e(0, 0, 15, 8, "#fffaf0", 'stroke-width="4"')}</g>`).join(""),
    狗洞: () => r(-128, -150, 256, 150, "#efe2c2", 2) + range(2).map((i) => line(`M-128 ${-50 - i * 50}H128`, 3, "#d9c8a0")).join("") + r(-138, -170, 276, 24, Q.dai, 4) + range(8).map((i) => line(`M${-120 + i * 34} -168v20`, 3, "rgba(16,48,44,.4)")).join("") + p("M-56 0V-52Q-56 -104 0 -104T56 -52V0Z", "#4a3a30") + pic("dog-face", 0, 0, 96),
    汗珠: () => drip(-54, -30, 0.9) + drip(4, 0, 1.3) + drip(58, -42, 0.8),
    方屋: () => p("M-168 0L-120 -104H120L168 0Z", "#efe0bb", 'stroke-width="4"') + line("M-126 -14L-92 -88H92L126 -14H36", 12, "#fff") + line("M-126 -14L-92 -88H92L126 -14H36M-126 -14H-30", 6, Q.zhu) + text(0, -36, "何", 48, Q.zhu),
    楊梅盤: () => plate(110, "#dbe9e2") + [[-66, -40], [-28, -44], [12, -42], [52, -42], [-46, -72], [-6, -76], [34, -72], [14, -102], [-26, -102]].map(([x, y]) => c(x, y, 21, "#a8283f") + range(5).map((i) => c(x + 11 * Math.cos(i * 1.26), y + 11 * Math.sin(i * 1.26), 2.8, "#e0607a", NONE)).join("")).join("") + p("M14 -122Q30 -148 54 -138Q42 -116 14 -122Z", Q.lv),
    月影: () => c(0, -100, 98, "#fdf0c0") + p("M-34 -128q-22 -44 -8 -52q14 4 16 44q14 -44 28 -42q8 14 -14 52q26 12 24 40q-4 40 -44 40t-40 -42q2 -26 38 -40Z", "#e4d08f", NONE) + e(50, -66, 20, 13, "#e4d08f", NONE) + e(48, -140, 13, 9, "#e4d08f", NONE),
    玉兔: () => pic("rabbit", -34, 0, 130) + p("M34 -44H106L94 0H46Z", "#a9b3a0") + e(70, -44, 36, 9, "#7f8a78") + line("M62 -118L72 -46", 17) + line("M62 -118L72 -46", 8, "#c98a4b"),
    桂樹: () => trunk() + crown(leaves(), "#5f9452", "#8dbb62") + [[-98, -170], [-70, -200], [-40, -160], [-14, -212], [16, -180], [50, -206], [84, -172], [104, -146], [-60, -140], [40, -146], [4, -146]].map(([x, y]) => range(4).map((i) => c(x + 7 * Math.cos(i * 1.57), y + 7 * Math.sin(i * 1.57), 5, Q.teng, 'stroke-width="2.4"')).join("")).join(""),
    眼睛: () => p("M-124 -70Q-60 -136 0 -136T124 -70Q60 -14 0 -14T-124 -70Z", "#fffdf8") + c(0, -76, 48, "#8a5a3a") + c(0, -76, 32, "#5f3b24", 'stroke-width="3"') + c(0, -76, 21, INK, NONE) + c(-15, -92, 9, "#fff", NONE) + line("M-104 -96L-126 -118M-62 -124L-74 -150M0 -136V-164M62 -124L74 -150M104 -96L126 -118", 7),
    短襖: () => coat("#b5653a", Q.juan, range(3).map((i) => line(`M-46 ${-34 + i * 11}H46`, 3, "rgba(16,48,44,.3)")).join("") + c(34, -30, 0.1, "none", NONE)),
    熨斗: () => p("M-96 -46H56Q50 0 18 0H-58Q-90 0 -96 -46Z", "#8b8478") + e(-20, -46, 76, 15, "#5b4a44") + [[-60, -50], [-30, -56], [2, -52], [30, -48]].map(([x, y]) => c(x, y, 11, "#d9542f", 'stroke-width="3.4"')).join("") + line("M54 -38L164 -66", 19) + line("M54 -38L164 -66", 10, "#c98a4b") + steam(-20, -70, 2),
    炭火: () => [[-52, -14], [-18, -12], [18, -14], [54, -12], [-34, -34], [2, -36], [36, -34]].map(([x, y], i) => p(`M${x - 22} ${y + 13}L${x - 16} ${y - 11}L${x + 13} ${y - 14}L${x + 22} ${y + 10}Z`, i % 2 ? "#5b4a44" : "#d9542f")).join("") + flame(-6, -44, 0.92),
    灶: () => p("M-112 0V-86H112V0Z", "#c98f62") + range(3).map((i) => line(`M-112 ${-28 - i * 28}H112`, 3, "#a26c44")).join("") + p("M-36 0V-32Q-36 -60 0 -60T36 -32V0Z", "#4a3a30") + flame(0, -2, 0.62) + p("M-76 -92H76Q66 -128 0 -128T-76 -92Z", "#8b8478") + r(-90, -98, 180, 14, "#5b5a52", 6) + p("M-60 -110H60Q56 -150 0 -152T-60 -110Z", "#b98a5a") + r(-10, -166, 20, 16, "#8a5f42", 5) + steam(0, -172, 3),
    城門: () => r(-170, -120, 340, 120, "#c9b99a", 2) + range(3).map((j) => range(8).map((i) => line(`M${-170 + i * 44 + (j % 2) * 22} ${-j * 40}v-40`, 2.8, "#a59674")).join("") + line(`M-170 ${-40 - j * 40}H170`, 2.8, "#a59674")).join("") + range(8).map((i) => r(-170 + i * 46, -140, 26, 22, "#c9b99a", 1, 'stroke-width="4"')).join("") + p("M-38 0V-48Q-38 -86 0 -86T38 -48V0Z", "#5b3d2a") + r(-92, -196, 184, 58, "#ead9b0", 0) + range(5).map((i) => r(-84 + i * 40, -196, 10, 58, Q.zhu, 0, 'stroke-width="3"')).join("") + roof(0, -192, 128, 46),
    虎籠: () => G(0, -10, 0.92, S.PROP.虎()) + range(9).map((i) => tube(`M${-176 + i * 44} 0V-196`, "#8a5f42", 8)).join("") + tube("M-196 -192H196", "#8a5f42", 11) + tube("M-196 -10H196", "#8a5f42", 11),
    藥包: () => p("M-62 0L-74 -74L-40 -104H40L74 -74L62 0Z", "#e6d2a0") + line("M-74 -74H74", 4) + line("M0 -104V0M-68 -40H68", 6, Q.zhu) + p("M0 -104q-24 -26 -34 -10q4 14 34 10q24 -26 34 -10q-4 14 -34 10Z", Q.zhu, 'stroke-width="4"') + c(0, -40, 23, "#fffaf0", 'stroke-width="3.6"') + text(0, -28, "藥", 32),
    瘧鬼: () => p("M-52 0Q-70 -96 0 -104Q70 -96 52 0Q38 -16 26 0Q12 -18 0 0Q-14 -18 -26 0Q-40 -16 -52 0Z", "#8f86bd") + p("M-34 -90L-46 -128L-14 -100ZM34 -90L46 -128L14 -100Z", Q.teng) + e(-18, -62, 12, 14, "#fff") + e(18, -62, 12, 14, "#fff") + c(-15, -59, 5, INK, NONE) + c(15, -59, 5, INK, NONE) + p("M-20 -36Q0 -18 20 -36L12 -38L6 -30L0 -38L-6 -30L-12 -38Z", "#fff", 'stroke-width="3.4"') + tube("M-56 -48Q-84 -56 -88 -84M56 -48Q84 -56 88 -84", "#8f86bd", 9),
    油燈: lampStand,
    厚被: () => r(-112, -34, 224, 34, "#3f5f86", 15) + r(-116, -72, 232, 40, Q.zhu, 18) + r(-110, -110, 220, 40, Q.teng, 18) + [[-70, -90], [-20, -90], [30, -90], [80, -90]].map(([x, y]) => pic("cherry-blossom", x, y + 14, 28) || c(x, y, 8, "#fff")).join("") + line("M-92 -52H92M-88 -18H88", 4, "rgba(255,250,240,.7)"),
    // ===== 第三卷：好奇怪的人 =====
    曬衣竿: () => tube("M-190 0L-160 -190M-130 0L-160 -190M190 0L160 -190M130 0L160 -190", "#93bb6b", 7) + clothes(-86, "#cf4a34", Q.teng) + clothes(0, "#3f5f86", "#fffaf0") + clothes(86, "#7f5877", Q.teng) + tube("M-200 -160H200", "#93bb6b", 8),
    書堆: () => [[-58, 0], [10, 0], [76, 0], [-24, -26], [44, -26], [8, -52]].map(([x, y], i) => roll(x, y, ["#e2c284", "#ecd19a", "#d9b06a"][i % 3])).join("") + G(-104, 0, 0.8, r(-12, -62, 24, 62, "#a9c4d6", 3) + line("M-12 -44H12M-12 -20H12", 3, "#fff")),
    曬書人: () => lying("#c98a5a", Q.bai, "happy", 1) + G(44, -112, 0.5, p("M0 -8Q-26 -24 -54 -12V-58Q-26 -70 0 -52Q26 -70 54 -58V-12Q26 -24 0 -8ZM0 -52V-8", "#fff6df", 'stroke-dasharray="9 8" stroke-width="6"')),
    甘蔗: () => [[-40, -8, 0.94], [0, 0, 1.06], [42, 7, 0.88]].map(([x, a, s]) => `<g transform="translate(${x} 0) rotate(${a}) scale(${s})">${r(-12, -220, 24, 220, "#7f5a7a", 4)}${range(6).map((i) => r(-14, -36 - i * 36, 28, 8, "#c9b27a", 3, 'stroke-width="3.4"')).join("")}${line("M-5 -12V-208", 3, "#b58fae")}${p("M0 -214Q-54 -258 -84 -212Q-40 -226 0 -196ZM0 -214Q54 -262 88 -214Q42 -230 0 -196ZM0 -212Q-8 -274 26 -290Q22 -244 8 -200Z", "#7fae5e", 'stroke-width="4"')}</g>`).join(""),
    漆箱: (x = "") => (x === "empty" ? "" : range(9).map((i) => e(-62 + (i % 5) * 31 + (i > 4 ? 15 : 0), -84 - (i > 4 ? 14 : 0), 18, 12, "#8f3a26", 'stroke-width="4"')).join("")) + p("M-96 -78H96L88 0H-88Z", "#33343a") + p("M-84 -64H84L79 -12H-79Z", Q.zhu, 'stroke-width="4"') + line("M-60 -38q14 -18 30 0t30 0t30 0t30 0", 4.6, Q.teng) + r(-102, -84, 204, 14, "#33343a", 4) + (x === "empty" ? line("M-60 -92q60 -14 120 0", 4, "#74757b") : ""),
    棗子: () => [[-50, -16], [-12, -14], [28, -16], [62, -14], [-32, -40], [8, -42], [44, -38], [-6, -66]].map(([x, y], i) => `<g transform="rotate(${i * 27} ${x} ${y})">${e(x, y, 20, 14, "#9c3f2a")}${line(`M${x - 9} ${y - 4}q8 -5 16 0`, 3, "#d98a74")}</g>`).join(""),
    澡豆: () => p("M-120 -34H20Q14 0 -20 0H-80Q-114 0 -120 -34Z", Q.teng) + e(-50, -34, 70, 13, C.water) + G(72, 0, 1, p("M-44 -48H44Q40 -6 18 0H-18Q-40 -6 -44 -48Z", "#a9d6d0", 'fill-opacity=".8"') + p("M-40 -48Q-20 -78 0 -76T40 -48Z", "#f3e6c0")),
    李籃: () => [[-42, -66], [-10, -72], [24, -70], [50, -62], [-26, -92], [10, -96], [38, -88]].map(([x, y]) => c(x, y, 18, "#c8405a")).join("") + p("M-72 -56H72L54 0H-54Z", "#d0a566") + line("M-68 -38H68M-62 -20H62M-36 -56V0M0 -56V0M36 -56V0", 3.4, "#8a5f42") + line("M-62 -56Q0 -160 62 -56", 10) + line("M-62 -56Q0 -160 62 -56", 4.4, "#d0a566"),
    鑽核: () => p("M-54 -52Q-40 -104 10 -104T74 -52Q60 -4 10 -4T-54 -52Z", "#b07a4a") + line("M-30 -40q20 -20 40 -10t44 -14M-20 -72q24 -12 60 -4", 3.6, "#7a4a2e") + c(22, -56, 11, "#4a3020", 'stroke-width="3.4"') + line("M22 -58L-60 -164", 13) + line("M22 -58L-34 -130", 5, "#cfd8d6") + line("M-34 -130L-60 -164", 11, "#c98a4b") + p("M40 -92l10 -14M58 -80l16 -8M50 -34l16 8", "none", 'stroke="#d99a4a" stroke-width="5"'),
    彭蜞: () => line("M-60 -30Q-96 -48 -104 -18M-58 -20Q-88 -20 -92 4M60 -30Q96 -48 104 -18M58 -20Q88 -20 92 4M-50 -12Q-70 4 -66 12M50 -12Q70 4 66 12", 9) + line("M-60 -30Q-96 -48 -104 -18M-58 -20Q-88 -20 -92 4M60 -30Q96 -48 104 -18M58 -20Q88 -20 92 4M-50 -12Q-70 4 -66 12M50 -12Q70 4 66 12", 3.4, "#8f8a5a") + p("M-64 -44Q-40 -70 0 -70T64 -44Q60 -8 0 -4T-64 -44Z", "#8f8a5a") + p("M-58 -54Q-92 -76 -80 -100Q-66 -92 -66 -80Q-54 -92 -46 -84Q-44 -66 -58 -54ZM58 -54Q92 -76 80 -100Q66 -92 66 -80Q54 -92 46 -84Q44 -66 58 -54Z", "#b0a56a") + c(-16, -76, 8, "#fff", 'stroke-width="3.4"') + c(16, -76, 8, "#fff", 'stroke-width="3.4"') + c(-15, -76, 3.4, INK, NONE) + c(17, -76, 3.4, INK, NONE) + line("M-12 -30q12 9 24 0", 3.6),
    富宅: () => r(-128, -132, 256, 132, "#f3e2bd", 2) + range(4).map((i) => r(-128 + i * 80, -132, 16, 132, Q.zhu, 0)).join("") + r(-36, -92, 72, 92, "#a5402e", 2) + line("M0 -92V0", 3.6) + c(-9, -46, 4, Q.teng, 'stroke-width="2.6"') + c(9, -46, 4, Q.teng, 'stroke-width="2.6"') + roof(0, -128, 168, 58, "#3f6a62") + pic("red-paper-lantern", -76, -56, 50) + pic("red-paper-lantern", 76, -56, 50),
    小屋: () => hut(118),
    曬褲: () => tube("M-118 0V-232M118 0V-232", "#93bb6b", 7) + tube("M-140 -222H140", "#93bb6b", 8) + p("M-78 -216H78L92 -92H20L0 -150L-20 -92H-92Z", "#e2cfa4") + line("M-78 -200H78M0 -200V-154", 4) + r(-58, -138, 30, 26, "#8fb8b0", 2, 'stroke-width="3" stroke-dasharray="6 5"') + line("M-60 -216v-14M60 -216v-14", 7, Q.he),
    棋盤石: () => p("M-116 -52L-84 -84H84L116 -52Z", "#cfd6d2") + p("M-116 -52H116V-34H-116Z", "#a9b3ae") + p("M-46 -66Q0 -98 46 -66Q0 -54 -46 -66Z", "#e4eae6", 'stroke-width="4"') + r(-84, -34, 24, 34, "#8b9591", 2) + r(60, -34, 24, 34, "#8b9591", 2) + c(-76, -66, 6, INK, NONE) + c(-60, -74, 6, INK, NONE) + c(74, -64, 6, "#fff", 'stroke-width="3"') + c(60, -74, 6, "#fff", 'stroke-width="3"') + line("M-30 -104q-8 -8 0 -16M0 -110q-8 -8 0 -16M30 -104q-8 -8 0 -16", 4, "#8fc0cf"),
    鵲樹: () => G(0, 0, 1.06, trunk() + crown(leaves(), "#7fae5e", "#a9cd82")) + G(52, -200, 0.94, nest()) + magpie(54, -196, 0.8),
    小鵲: () => p("M-34 -8Q-44 -66 0 -70T36 -8Q4 6 -34 -8Z", Q.mo) + p("M-22 -10Q-24 -40 0 -42T24 -10Q2 0 -22 -10Z", "#fffdf8", 'stroke-width="3.6"') + c(-12, -54, 4, "#fff", NONE) + c(12, -54, 4, "#fff", NONE) + p("M-10 -46L0 -32L10 -46Z", C.orange, 'stroke-width="3.4"') + line("M-10 0v10M10 0v10", 4),
    供桌: () => p("M-150 -62H150L162 0H-162Z", "#b8402f") + p("M-150 -62H150L153 -44H-153Z", Q.teng, 'stroke-width="4"') + r(-160, -74, 320, 15, "#7b3a28", 4) + G(-96, -74, 0.62, plate(70) + fish(0, -34, 0.9)) + G(0, -74, 0.7, plate(66) + p("M-44 -22Q-40 -70 6 -70T50 -22Z", "#d99a5a") + line("M-24 -44h50M-20 -58h36", 4, "#a5653a")) + G(96, -74, 0.72, plate(60) + [[-26, -38], [8, -38], [38, -36], [-8, -64], [22, -64]].map(([x, y]) => c(x, y, 18, "#e9902f")).join("")) + line("M-44 -74V-138M44 -74V-138", 7) + line("M-44 -74V-138M44 -74V-138", 3, Q.zhu) + steam(-44, -142, 1) + steam(44, -142, 1),
    空碗: () => bowl("#a9b8a4") + e(0, -62, 56, 13, "#7f8f7c") + line("M70 -10L116 -58M80 -4L126 -52", 7, Q.he),
    // ===== 第四卷：好朋友，好心人 =====
    黏菜: () => plate(116, "#dbe9e2") + p("M-74 -26Q-84 -66 -40 -76Q-10 -100 24 -78Q74 -74 74 -26Z", "#e9e2bd") + line("M-54 -34q10 -30 34 -36M-20 -30q0 -30 22 -44M22 -32q-4 -26 20 -38M52 -34q0 -20 -12 -30", 7, "#6f9a4a") + line("M30 -76Q44 -110 66 -128M18 -80Q36 -116 62 -136", 4, "#e9e2bd") + line("M52 -112L150 -170M58 -128L156 -184", 9) + line("M52 -112L150 -170M58 -128L156 -184", 4, "#a5402e") + steam(-40, -92, 2),
    香囊: () => line("M0 -190V-150", 5, Q.zhu) + p("M0 -156Q-76 -132 -70 -78Q-62 -34 0 -30T70 -78Q76 -132 0 -156Z", "#7f4f9a") + p("M-44 -134Q0 -112 44 -134", "none", `stroke="${Q.teng}" stroke-width="7"`) + pic("hibiscus", 0, -50, 62) + range(5).map((i) => line(`M${-16 + i * 8} -30v34`, 4.4, Q.zhu)).join("") + r(-20, -38, 40, 11, Q.teng, 4),
    竹蓆: () => p("M-150 0L-116 -58H132L166 0Z", "#cfd68f") + range(12).map((i) => line(`M${-138 + i * 25} -4L${-108 + i * 21} -54`, 2.6, "#8fae62")).join("") + p("M-150 0L-116 -58H132L166 0Z", "none", `stroke="${Q.lv}" stroke-width="7"`) + p("M-150 0L-116 -58H132L166 0Z", "none"),
    草墊: () => p("M-120 0L-92 -44H104L132 0Z", "#d9b86a") + range(16).map((i) => line(`M${-112 + i * 15} -4l${n1((8 - i) * 1.4 + 6)} -36`, 3, "#a97f42")).join("") + line("M-124 -2l-14 6M-96 -40l-16 -6M108 -40l14 -8M134 -4l14 6", 4, "#a97f42"),
    驢: () => G(0, 0, 0.94, horse("#a39a8c", "#5f5850", "#c4603a")) + p("M-54 -168Q-74 -214 -92 -216Q-92 -182 -70 -160ZM-38 -170Q-34 -220 -18 -226Q-10 -190 -26 -160Z", "#a39a8c") + p("M-110 -132l-14 6l10 8Z", "#d98a74", 'stroke-width="3.4"'),
    雙頭蛇: () => tube("M-110 -14Q-60 -44 -20 -14T70 -22Q110 -40 96 -84", "#6f8a4a", 24) + tube("M66 -24Q40 -60 56 -98", "#6f8a4a", 20) + [[96, -96], [54, -110]].map(([x, y]) => G(x, y, 1, p("M-22 14Q-28 -18 0 -20T22 14Q0 26 -22 14Z", "#6f8a4a") + c(-8, -4, 3.6, "#fff", NONE) + c(8, -4, 3.6, "#fff", NONE) + line("M0 20v12l-6 7M0 32l6 7", 3.4, Q.zhu))).join("") + line("M-96 -18l12 -8M-60 -30l10 10M-20 -14l10 8M24 -10l10 -10", 5, "#c9d68f"),
    土堆: () => p("M-120 0Q-96 -56 -40 -62Q10 -90 56 -58Q104 -50 122 0Z", "#a5764e") + dots([[-60, -26], [-14, -44], [36, -30], [76, -18], [-86, -10], [6, -14]], 6, "#7a5236", 3) + pic("seedling", 8, -66, 54),
    錢: () => coins([6, 5, 4, 2]) + line("M112 -8Q150 -30 132 -66T160 -108", 9) + line("M112 -8Q150 -30 132 -66T160 -108", 4, Q.zhu) + coin(124, -34, 15) + coin(140, -62, 15) + coin(136, -90, 15),
    烤肉: () => p("M-110 -46H110L96 -18H-96Z", "#5b5a52") + line("M-80 -18L-92 0M80 -18L92 0", 9) + range(3).map((i) => line(`M${-70 + i * 58} -40V-140`, 7) + line(`M${-70 + i * 58} -40V-140`, 3, "#c98a4b") + [[-62], [-88], [-114]].map(([y], j) => r(-88 + i * 58, y - 11, 36, 23, j % 2 ? "#a5402e" : "#c46a3a", 7)).join("")).join("") + [[-70], [-20], [36], [80]].map(([x]) => flame(x, -44, 0.3)).join("") + steam(0, -148, 3),
    鳳門: () => gate("鳳"),
    屐: () => [[-58, 0], [58, 0]].map(([x]) => G(x, 0, 1, r(-14, -30, 16, 30, "#8a5f34", 2) + r(20, -30, 16, 30, "#8a5f34", 2) + p("M-50 -44Q-48 -56 -30 -56H34Q50 -54 50 -42V-30H-50Z", "#c98a4b") + p("M-22 -56Q-10 -88 8 -88T36 -56", "none", `stroke="${INK}" stroke-width="13"`) + p("M-22 -56Q-10 -88 8 -88T36 -56", "none", `stroke="${Q.zhu}" stroke-width="6"`))).join("") + spark([[0, -96, 0.8], [104, -92, 0.7]]),
    // ===== 第五卷：只用一句話 =====
    山臉: () => p("M-150 0Q-176 -150 -92 -206Q0 -250 92 -206Q176 -150 150 0Z", C.skin) + p("M-46 -30Q-24 -66 -8 -140Q0 -160 10 -140Q26 -66 48 -30Q0 -14 -46 -30Z", "#6ea596") + p("M-10 -132Q0 -160 12 -132Q6 -118 0 -124Q-6 -116 -10 -132Z", "#fff", 'stroke-width="3.6"') + e(-82, -118, 40, 20, C.water) + e(84, -118, 40, 20, C.water) + line("M-104 -118q10 -7 20 0t20 0M62 -118q10 -7 20 0t20 0", 4, "#fff") + G(-86, -146, 0.5, pic("evergreen-tree", -30, 0, 60) + pic("evergreen-tree", 20, 4, 50)) + G(84, -146, 0.5, pic("evergreen-tree", -20, 4, 50) + pic("evergreen-tree", 30, 0, 60)) + line("M-52 -2Q0 22 54 -4", 6),
    琉璃屏: () => range(4).map((i) => { const X = -140 + i * 70; return r(X, -178, 70, 178, "#bfe3ea", 2, 'fill-opacity=".62"') + line(`M${X + 14} -150l26 -20M${X + 12} -118l44 -34`, 5, "#fff"); }).join("") + range(5).map((i) => tube(`M${-140 + i * 70} 0V-184`, Q.zhu, 5)).join("") + tube("M-146 -180H146M-146 -8H146", Q.zhu, 5),
    水牛: (x = "") => ox("#66727a") + p("M-116 -128Q-178 -128 -196 -184Q-162 -156 -112 -156ZM-84 -156Q-34 -158 -2 -188Q-18 -130 -80 -128Z", "#5a5148") + (x === "pant" ? p("M-150 -88q-28 -6 -32 10q10 16 34 6M-176 -106q-20 -2 -20 10", "none", 'stroke="#8fa6b0" stroke-width="6"') + drip(-60, -178, 0.5) + drip(-128, -170, 0.5) : ""),
    衣箱: () => r(-96, -88, 192, 88, "#a5542e", 6) + p("M-104 -88Q-100 -124 0 -126T104 -88Z", "#c46a3a") + r(-15, -98, 30, 32, Q.teng, 4) + c(0, -84, 5, INK, NONE) + line("M-62 -84V-4M62 -84V-4", 9, Q.teng),
    舊衣: () => coat("#a9b0a4", "#d9d2bd", r(-46, -44, 26, 24, "#b5653a", 1, 'stroke-width="3" stroke-dasharray="6 4"') + r(18, -32, 24, 22, "#6f97b8", 1, 'stroke-width="3" stroke-dasharray="6 4"') + line("M-96 -92l18 14M88 -88l-12 14", 4)),
    新衣: () => line("M0 -196V-160M-126 -128Q0 -188 126 -128", 6, Q.he) + coat(Q.zhu, Q.teng) + spark([[-104, -150], [108, -154, 0.8], [76, -20, 0.8]]),
    鳳凰: () => [[-150, -150, "#cf4a34"], [-166, -96, Q.teng], [-150, -42, "#3f8f7a"], [-120, -186, "#3f8f7a"]].map(([x, y, f]) => p(`M10 -96Q${x * 0.5} ${y - 34} ${x} ${y}Q${x * 0.5} ${y + 26} 14 -76Z`, f) + c(x + 8, y, 13, Q.teng) + c(x + 8, y, 5.4, "#3f5f86", NONE)).join("") + p("M-10 -60Q-6 -116 50 -116Q74 -150 66 -186Q92 -214 112 -186Q118 -128 86 -76Q50 -32 -10 -60Z", "#e0563c") + p("M4 -86Q40 -150 -20 -186Q-40 -128 4 -86Z", Q.teng) + p("M110 -190L142 -178L108 -170Z", Q.teng, 'stroke-width="4"') + c(94, -186, 5, INK, NONE) + p("M84 -204q-8 -28 6 -32q2 14 8 18q6 -14 14 -10q0 18 -12 26Z", Q.zhu, 'stroke-width="4"') + line("M30 -50L26 0M54 -56L56 0M14 0h22M46 0h22", 6),
    簸箕: () => p("M-130 -18Q-124 -66 0 -70T130 -18Q60 0 0 0T-130 -18Z", "#d0a566") + e(0, -36, 104, 24, "#ecd19a", 'stroke-width="4"') + range(16).map((i) => e(-70 + (i % 8) * 20, -36 + (i > 7 ? 12 : -4), 7, 4, "#fffaf0", 'stroke-width="2.4"')).join("") + [[-90, -112, 20], [-40, -138, -20], [16, -120, 40], [70, -148, 0], [112, -112, -30], [-10, -170, 10]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${p("M-13 0Q0 -12 13 0Q0 5 -13 0Z", "#c99a4a", 'stroke-width="3"')}</g>`).join("") + line("M-130 -84q-22 -16 -8 -34M136 -84q22 -16 8 -34", 5, "#b9ab8c"),
    水盆: () => p("M-118 -58H118Q108 0 60 0H-60Q-108 0 -118 -58Z", "#b98a5a") + e(0, -58, 118, 24, C.water) + line("M-60 -60q14 -8 28 0t28 0M10 -52q14 -8 28 0t28 0", 4, "#fff") + dots([[-30, -50], [-6, -46], [20, -52], [44, -48]], 5, "#8b7a5a", 2.6),
    雲龍: () => G(-20, -40, 0.92, jiao("up") + p("M-86 -262Q-104 -300 -86 -318Q-74 -290 -58 -268ZM-40 -268Q-34 -308 -10 -320Q-10 -288 -22 -262Z", Q.teng)) + G(0, 0, 1, cloudBox(180, 92)),
    鬼衣: (x = "") => p("M-40 -214Q0 -234 40 -214L126 -150L98 -96L62 -120L74 -18Q48 6 30 -14Q14 8 0 -10Q-16 8 -32 -14Q-50 6 -74 -18L-62 -120L-98 -96L-126 -150Z", "#dbe4ea") + line("M-18 -222L8 -150M24 -222L-26 -116", 13, "#9fb3c2") + e(0, -216, 26, 9, "#4a5a78") + (x === "empty" ? text(0, -52, "？", 62, "#4a5a78") : line("M-100 -20q-14 14 -30 6M100 -20q14 14 30 6", 5, "#9fb3c2")),
    雲月: () => c(20, -130, 74, "#fdf0c0") + p("M-150 -70Q-120 -112 -64 -96Q-30 -124 20 -104Q70 -118 96 -92Q150 -94 156 -66Q80 -50 20 -58Q-70 -46 -150 -70Z", "#e8eef2", 'fill-opacity=".94"') + p("M-60 -36Q-20 -56 40 -46Q88 -54 116 -34Q50 -20 -60 -36Z", "#cfdae2", 'fill-opacity=".9" stroke-width="4"'),
    紅繩: () => line("M-70 -30Q-70 -76 0 -76T70 -30T0 12T-70 -30ZM-46 -32Q-44 -58 0 -58T46 -32T0 -6T-46 -32ZM60 -10Q110 -4 124 -46T168 -74", 21) + line("M-70 -30Q-70 -76 0 -76T70 -30T0 12T-70 -30ZM-46 -32Q-44 -58 0 -58T46 -32T0 -6T-46 -32ZM60 -10Q110 -4 124 -46T168 -74", 12, "#cf3f36") + line("M-58 -50l12 10M-20 -72l8 14M24 -72l-2 14M60 -48l-12 8M-58 -8l12 -8M-16 8l6 -12M28 6l-6 -12", 3, "#f59a80"),
    矛米: () => line("M-70 0L20 -150", 13) + line("M-70 0L20 -150", 6, Q.he) + p("M10 -142L56 -214L34 -132Z", "#cfd8d6") + G(58, -206, 0.8, bowl("#8fc0a9") + p("M-50 -62Q-30 -98 0 -98T50 -62Z", "#fffaf0") + steam(0, -104, 2)) + G(124, 0, 1, line("M0 0V-60", 16) + line("M0 0V-60", 7, Q.he) + r(-24, -72, 48, 12, Q.teng, 4) + p("M-11 -72L-9 -160L0 -182L9 -160L11 -72Z", "#dfe6e4")),
    枯枝老人: () => p("M-120 0Q-104 -110 -124 -210L-96 -270L-84 -262L-92 -200Q-60 -226 -30 -224L60 -240L62 -226L-26 -206Q-70 -200 -78 -150Q-74 -70 -56 0Z", "#8a7560") + line("M-122 -200L-160 -250M58 -234L104 -262M20 -230L40 -262", 9) + line("M-122 -200L-160 -250M58 -234L104 -262M20 -230L40 -262", 4, "#8a7560") + G(14, -26, 0.96, S.who("鄉老", "shock", "up,up")) + line("M70 -206l12 10M84 -196l-2 14", 5, Q.zhu),
    井: () => tube("M-92 -60V-196M92 -60V-196", "#8a5f42", 11) + roof(0, -190, 128, 40, "#8a5f42") + tube("M-104 -128H104", "#c98a4b", 17) + line("M112 -128v28h18", 9) + G(0, -136, 1, pic("baby", 0, 12, 74) + p("M-46 6Q0 26 46 6L40 24Q0 40 -40 24Z", "#eaa391")) + line("M-40 -116V-70M-40 -116h2", 5, Q.juan) + p("M-112 0V-56H112V0Z", "#b9b4a6") + range(6).map((i) => line(`M${-90 + i * 36} -28v28M${-72 + i * 36} -56v28`, 3, "#8d887a")).join("") + line("M-112 -28H112", 3, "#8d887a") + e(0, -58, 100, 17, "#4a5a5e"),
    瞎馬: () => G(0, 0, 1, horse("#6f6a66", "#33343a", Q.hua)) + r(-108, -170, 40, 17, "#fffaf0", 4, 'stroke-width="3.6"') + G(16, -106, 0.74, robe({ top: Q.hui, trim: Q.juan, sash: Q.he, hair: ["knot", HEI], beard: ["must", HEI], face: "calm", l: "front", r: "front", sit: 1 }) + r(-34, -102, 68, 17, "#fffaf0", 4, 'stroke-width="4"')),
    // ===== 第六卷：動物、樹和天空 =====
    花馬: () => horse("#e9dcc4", "#8a5f42", Q.hua) + p("M-34 -104H66L74 -34H-42Z", "#2f7f6a") + range(3).map((j) => range(4).map((i) => coin(-20 + i * 26, -90 + j * 23, 8.6)).join("")).join("") + p("M-34 -104H66L74 -34H-42Z", "none", `stroke="${Q.teng}" stroke-width="4"`),
    花毯: () => p("M-104 -112H104L116 0H-116Z", "#2f7f6a") + p("M-90 -98H90L98 -14H-98Z", "none", `stroke="${Q.teng}" stroke-width="6"`) + range(3).map((j) => range(6).map((i) => coin(-70 + i * 28, -80 + j * 27, 10)).join("")).join("") + range(11).map((i) => line(`M${-112 + i * 22} 0v14`, 4, Q.teng)).join(""),
    坐床: () => bed(180) + p("M-168 -46L-150 -58H150L168 -46Z", "#dcbf7d", 'stroke-width="4"'),
    鼠印: () => p("M-164 -20L-120 -88H120L164 -20Z", "#d9c49a") + p("M-164 -20H164V0H-164Z", "#b07a4a") + p("M-140 -28Q-90 -70 -30 -52T60 -60T132 -34Z", "#e9dcbc", 'stroke-width="0"') + [[-104, -36], [-74, -48], [-42, -42], [-10, -54], [24, -48], [56, -60], [90, -50]].map(([x, y]) => e(x, y, 6, 4.4, "#6b5a48", NONE) + [[-7, -5], [-2, -8], [4, -8], [8, -4]].map(([a, b]) => c(x + a, y + b, 2, "#6b5a48", NONE)).join("")).join("") + line("M-112 -30Q-60 -44 -20 -46T96 -52", 2.6, "#8a7560"),
    稻: () => [[-96, -10], [-64, -5], [-34, -8], [-6, 3], [26, -4], [56, 6], [88, 8], [-50, 6], [10, -12], [72, -2]].map(([x, a], i) => stalk(x, a, i % 2 ? "#e2c24a" : "#d2ae3c")).join("") + p("M-130 0Q-110 -16 -60 -12T60 -12T130 0Z", "#7fae5e"),
    飯碗: () => p("M-50 -60Q-46 -108 0 -110T50 -60Z", "#fffdf6") + [[-22, -78], [0, -92], [20, -76], [-4, -70]].map(([x, y]) => e(x, y, 6, 3.6, "#f0e6cc", 'stroke-width="2"')).join("") + bowl("#a5402e", 58, 64) + steam(0, -116, 2),
    魚池: () => p("M-190 0Q-206 -40 -120 -54Q0 -76 120 -54Q206 -40 190 0Z", "#b9b4a6") + p("M-162 -4Q-170 -34 -104 -44Q0 -60 104 -44Q170 -34 162 -4Z", "#7fbfd6") + fish(-66, -26, 0.5, "#e0673c") + fish(44, -18, 0.46, "#f2b84a", 180) + fish(-4, -40, 0.34, "#fffaf0") + line("M-120 -24q12 -7 24 0t24 0M70 -36q12 -7 24 0t24 0", 3.6, "#fff") + p("M96 -10Q88 -30 118 -30T140 -10Z", Q.lv, 'stroke-width="4"') + G(120, -30, 1, line("M0 0V-34", 5, Q.lv) + p("M0 -30Q-26 -44 -18 -66Q-6 -58 0 -72Q6 -58 18 -66Q26 -44 0 -30Z", "#eaa3b0", 'stroke-width="4"')),
    寺: () => r(-104, -84, 208, 84, "#e8c98f", 0) + range(5).map((i) => r(-104 + i * 48, -84, 14, 84, Q.zhu, 0, 'stroke-width="4"')).join("") + r(-24, -62, 48, 62, "#7b3a28", 2) + roof(0, -80, 146, 44, "#7a5a3a") + r(-62, -166, 124, 40, "#e8c98f", 0) + range(4).map((i) => r(-60 + i * 37, -166, 10, 40, Q.zhu, 0, 'stroke-width="3.4"')).join("") + roof(0, -162, 98, 44, "#7a5a3a") + line("M0 -214V-240", 9) + c(0, -244, 9, Q.teng),
    山路: () => p("M-180 0L-104 -190L-52 -92L20 -232L96 -84L132 -140L186 0Z", "#6ea596") + p("M-104 -190L-80 -146L-94 -134L-112 -150L-124 -140ZM20 -232L46 -180L28 -168L14 -184L-2 -176Z", "#fff", 'stroke-width="4"') + p("M-60 0Q40 -14 20 -40T-40 -76Q-70 -96 -10 -112T40 -150L48 -148Q70 -124 18 -104T0 -76Q70 -60 62 -34T10 0Z", "#e9d6a6") + pic("evergreen-tree", -120, 0, 62) + pic("evergreen-tree", 124, 0, 70),
    窗月: () => r(-106, -196, 212, 196, "#8a3f30", 5) + r(-90, -180, 180, 164, "#24405f", 2) + c(24, -112, 42, "#fdf0c0") + [[-60, -150], [-40, -70], [66, -56]].map(([x, y]) => c(x, y, 3.4, "#fff", NONE)).join("") + range(6).map((i) => line(`M${-64 + i * 26} -180V-16`, 5, "#8a3f30")).join("") + line("M-90 -98H90", 6, "#8a3f30"),
    落葉: () => pic("maple-leaf", -70, -20, 66) + pic("fallen-leaf", 6, -84, 58) + pic("maple-leaf", 72, -40, 54) + pic("fallen-leaf", -24, 0, 50) + pic("maple-leaf", 40, 0, 46) + line("M-120 -120q34 -20 66 0t66 0M-40 -160q34 -20 66 0t66 0", 5, "#c9b27a"),
    湯碗: () => bowl("#6f97b8", 74, 66) + e(0, -66, 74, 18, "#dfe8b8") + e(-24, -68, 18, 7, Q.lv, 'stroke-width="3.4"') + e(16, -62, 20, 7, Q.lv, 'stroke-width="3.4"') + G(30, -72, 0.4, fish(0, 0, 1, "#fffaf0")) + steam(0, -92, 3),
    小柳: () => line("M0 0Q-6 -50 2 -96", 12) + line("M0 0Q-6 -50 2 -96", 5, "#7a5236") + [[-46, -34], [-30, -20], [-16, -30], [42, -32], [30, -18], [14, -28], [58, -52], [-60, -56]].map(([x, y]) => line(`M2 -94Q${x * 0.9} -122 ${x * 1.2} ${y}`, 8, "#4f7f45") + line(`M2 -94Q${x * 0.9} -122 ${x * 1.2} ${y}`, 4, "#a9cd82")).join("") + p("M-46 0Q-30 -18 0 -16T46 0Z", "#a5764e"),
    大柳: () => p("M-56 0Q-24 -70 -44 -130Q-70 -184 -46 -218L46 -214Q24 -170 42 -122Q30 -60 66 0Q0 16 -56 0Z", "#7a5236") + line("M-22 -20Q-6 -80 -20 -140M18 -16Q10 -80 18 -130", 4, "#5b3d2a") + crown([[-104, -232, 50], [-46, -266, 56], [22, -274, 58], [84, -250, 52], [118, -220, 42], [-6, -232, 56]], "#8dbb62", "#b7d98e") + range(12).map((i) => { const x = -152 + i * 27, y = -206 + 14 * Math.sin(i), z = -30 - ((i * 37) % 60); return line(`M${x} ${n1(y)}Q${x - 10} -120 ${x + 4} ${z}`, 9, "#4f7f45") + line(`M${x} ${n1(y)}Q${x - 10} -120 ${x + 4} ${z}`, 4.4, i % 2 ? "#8dbb62" : "#a9cd82"); }).join(""),
    真人: () => G(70, 0, 0.92, p("M-90 0Q-96 -90 -30 -150Q20 -180 66 -120Q110 -70 100 0Z", "#a9b3a0") + line("M-30 -150Q-14 -90 -40 -30M40 -140Q30 -80 56 -20", 4)) + G(-24, 0, 1.06, robe({ age: "old", old: 1, top: "#cfd6c4", trim: Q.lv, sash: Q.he, hair: ["wild", "#efece2"], beard: ["long", "#efece2"], face: "calm", l: "front", r: "front", sit: 1 })) + p("M-60 -16Q-58 -56 -24 -58T14 -16Z", "#cfd6c4") + line("M-52 -44Q-24 -62 6 -44", 13, C.skin) + line("M-52 -44Q-24 -62 6 -44", 0.1),
    // ===== 第七卷：不慌不忙 =====
    旗: (ch = "") => line("M-70 0V-300", 13) + line("M-70 0V-300", 5, Q.he) + c(-70, -304, 9, Q.teng) + p("M-64 -286H96Q82 -250 98 -214Q84 -188 96 -160H-64Z", "#3f5f86") + p("M-50 -272H78Q68 -248 78 -214Q70 -190 76 -174H-50Z", "#5b7fa8", NONE) + text(14, -192, ch, 88, Q.juan),
    長船: () => p("M-262 -104Q-196 -40 -72 -36H84Q206 -42 262 -112L240 -34Q206 6 134 8H-134Q-206 6 -240 -34Z", "#8a4f36") + line("M-246 -74Q-170 -20 -60 -18H84Q184 -22 248 -80", 5, "#c79a63") + range(7).map((i) => line(`M${-150 + i * 50} -14v16`, 3.4, "#5b3326")).join("") + p("M-262 -104q-16 -20 0 -34q14 12 14 42ZM262 -112q16 -20 0 -34q-14 12 -14 42Z", Q.zhu),
    帆: () => line("M0 0V-312", 13) + line("M0 0V-312", 6, "#a97f42") + p("M4 -300L150 -262Q166 -180 144 -86L4 -66Z", "#f0e2c0") + range(5).map((i) => line(`M4 ${-262 + i * 40}L${156 - i * 1.5} ${-228 + i * 30}`, 4, "#b98a5a")).join("") + p("M0 -312Q-30 -330 -58 -314Q-36 -300 0 -296Z", Q.zhu, 'stroke-width="4"'),
    火苗: () => r(-170, -30, 340, 30, "#8a3f30", 3) + flame(-110, -24, 1.1) + flame(-30, -26, 1.6) + flame(60, -24, 1.24) + flame(128, -24, 0.9) + p("M-140 -150q20 -20 10 -44M20 -176q24 -18 12 -44M110 -130q18 -16 10 -36", "none", 'stroke="#8d887a" stroke-width="8" opacity=".6"'),
    火屋: () => door() + G(-60, -180, 1, flame(0, 0, 1.1)) + G(10, -196, 1, flame(0, 0, 1.4)) + G(84, -176, 1, flame(0, 0, 1)) + p("M-10 -300q-20 -20 0 -30M60 -276q20 -20 4 -40", "none", 'stroke="#8d887a" stroke-width="9" opacity=".6"'),
    木鞋: () => G(-52, 0, 0.9, r(-14, -30, 16, 30, "#8a5f34", 2) + r(20, -30, 16, 30, "#8a5f34", 2) + p("M-50 -44Q-48 -56 -30 -56H34Q50 -54 50 -42V-30H-50Z", "#c98a4b") + line("M-22 -56Q-10 -88 8 -88T36 -56", 12) + line("M-22 -56Q-10 -88 8 -88T36 -56", 5, Q.hua)) + `<g transform="translate(62 -34) rotate(74) scale(.9)">${r(-14, -30, 16, 30, "#8a5f34", 2)}${r(20, -30, 16, 30, "#8a5f34", 2)}${p("M-50 -44Q-48 -56 -30 -56H34Q50 -54 50 -42V-30H-50Z", "#c98a4b")}</g>`,
    帳床: () => bed(170) + r(-158, -72, 316, 28, "#eaa391", 10) + r(-150, -92, 70, 26, "#fffaf0", 10) + tube("M-168 -44V-228M168 -44V-228", Q.zhu, 8) + p("M-176 -236H176L168 -208Q140 -190 112 -208Q84 -190 56 -208Q28 -190 0 -208Q-28 -190 -56 -208Q-84 -190 -112 -208Q-140 -190 -168 -208Z", Q.lv) + p("M-168 -214Q-120 -150 -150 -50H-168ZM168 -214Q120 -150 150 -50H168Z", "#a9c98f") + c(-150, -112, 7, Q.teng) + c(150, -112, 7, Q.teng),
    帽子: () => G(0, 10, 1.5, HAT.jin()),
    坦腹: () => bed(196) + G(-8, -44, 0.92, lying("#fffaf0", Q.lv, "calm", 1)) + G(-60, -104, 1, c(0, 0, 21, "#e2b04a") + p("M12 -18q12 4 14 14q-10 0 -14 -4Z", "#fffaf0", NONE) + dots([[-8, -4], [2, 8], [4, -8]], 2.4, "#8a5a2a", 1.6)),
    柱子: () => p("M-36 0H36L30 -18H-30Z", "#b9b4a6") + r(-23, -300, 46, 282, "#b8402f", 2) + r(-13, -300, 9, 282, "#e0705a", 0, NONE) + r(-34, -316, 68, 22, "#3f6a62", 4),
    裂柱: () => p("M-36 0H36L30 -18H-30Z", "#b9b4a6") + r(-23, -300, 46, 282, "#b8402f", 2) + p("M-6 -300L10 -250L-8 -214L12 -166L-4 -130L8 -96L-12 -60L14 -100L2 -132L20 -168L2 -216L20 -252L10 -300Z", "#33343a", 'stroke-width="3"') + p("M-23 -236Q-2 -226 -8 -190T-23 -150ZM23 -140Q6 -120 12 -90T23 -70Z", "#4a3a30", NONE) + p("M44 -330L-16 -262H20L-10 -204L64 -282H28L70 -330Z", Q.teng) + line("M34 -196l24 -10M36 -160l26 4M-34 -190l-22 -12", 5, C.orange),
    閃電: () => G(0, -196, 0.76, cloudBox(150, 110, "#7f8a96")) + p("M20 -214L-44 -108H-4L-34 -4L56 -132H14L48 -214Z", Q.teng),
    蝨子: () => line("M56 -44L112 6", 23) + line("M56 -44L112 6", 13, "#c98a4b") + c(0, -92, 74, "#eaf3f0") + c(0, -92, 74, "none", `stroke="#8b9ba0" stroke-width="8"`) + e(0, -86, 24, 34, "#b0a080") + c(0, -126, 14, "#b0a080") + line("M-22 -104l-22 -12M-24 -86h-24M-22 -68l-22 12M22 -104l22 -12M24 -86h24M22 -68l22 12M-6 -138l-8 -12M6 -138l8 -12", 5) + line("M-20 -92H20M-20 -78H20", 3, "#7a6a4a") + c(-5, -128, 2.6, INK, NONE) + c(5, -128, 2.6, INK, NONE),
    牛棚: () => r(-126, -128, 252, 128, "#c9a56a", 2) + range(7).map((i) => line(`M${-108 + i * 36} -128V0`, 3, "#8a5f42")).join("") + p("M-70 0V-92H70V0Z", "#5b4030") + pic("cow-face", 0, 0, 104) + p("M-156 -116Q-80 -206 0 -214T156 -116Q80 -100 0 -100T-156 -116Z", "#d9b36a") + range(9).map((i) => line(`M${-128 + i * 32} ${n1(-114 - 6 * Math.sin((i / 8) * 3.14))}L${-66 + i * 16.5} ${n1(-160 - 36 * Math.sin((i / 8) * 3.14))}`, 3, "#a97f42")).join(""),
    錢箱: () => G(0, -78, 0.86, coins([4, 3], 32)) + r(-84, -82, 168, 82, "#8a5f42", 5) + r(-84, -50, 168, 13, Q.teng, 0) + r(-16, -58, 32, 32, Q.teng, 4) + c(0, -42, 5, INK, NONE),
    棋局: () => table(128, "#a5643a", 58) + p("M-108 -58L-82 -96H82L108 -58Z", "#e6c27a") + range(8).map((i) => line(`M${-92 + i * 26.3} -60L${-70 + i * 20} -94`, 2, "#8a5f34")).join("") + range(5).map((i) => line(`M${-104 + i * 5.6} ${-64 - i * 7.4}H${104 - i * 5.6}`, 2, "#8a5f34")).join("") + [[-52, -72, 0], [-28, -80, 1], [-6, -70, 0], [18, -82, 1], [42, -72, 1], [4, -90, 0], [-40, -90, 1], [58, -86, 0]].map(([x, y, k]) => e(x, y, 9, 5.4, k ? "#fffdf6" : "#2c2c30", 'stroke-width="2.6"')).join("") + G(-112, -58, 0.5, bowl("#7b3a28", 34, 34)) + G(112, -58, 0.5, bowl("#7b3a28", 34, 34)),
    軍營: () => [[-104, 0.84], [104, 0.84], [0, 1.1]].map(([x, s]) => G(x, 0, s, p("M-84 0L0 -124L84 0Z", "#e6dcc0") + p("M-22 0L0 -62L22 0Z", "#6b5a48") + line("M0 -124V-172", 7) + p("M4 -170L56 -154L4 -136Z", Q.zhu, 'stroke-width="4"') + line("M-60 -10L-12 -100M60 -10L12 -100", 3, "#b9ab8c"))).join(""),
    金鞭: () => `<g transform="rotate(28 0 -90)">${line("M0 0V-176", 19)}${line("M0 0V-176", 11, Q.teng)}${range(7).map((i) => c(0, -26 - i * 22, 6.4, ["#cf4a34", "#3f8f7a", "#3f5f86"][i % 3], 'stroke-width="3"')).join("")}${r(-13, -14, 26, 34, "#7b3a28", 6)}${line("M0 -176Q30 -210 60 -186T110 -206", 8)}${line("M0 -176Q30 -210 60 -186T110 -206", 3.4, "#7b3a28")}</g>` + spark([[-74, -130], [86, -60, 0.9], [-40, -34, 0.7]]),
    彗星: () => `<g transform="rotate(-24 0 -120)">${p("M-150 -120Q-20 -196 190 -206Q90 -150 200 -132Q80 -122 170 -62Q20 -66 -150 -120Z", "#bcd9ee", 'fill-opacity=".9"')}${p("M-140 -120Q0 -166 130 -164Q50 -134 126 -120Q40 -110 100 -86Q0 -88 -140 -120Z", "#e8f4fb", NONE)}${c(-134, -120, 34, "#fff8dc")}${c(-134, -120, 19, "#ffe08a", NONE)}</g>`,
    // ===== 第八卷：手很巧，眼睛很亮 =====
    裴楷像: (x = "") => hang(88, 214, face("yes", x !== "plain")),
    無睛畫: () => hang(88, 214, face("no", 0, "guan")),
    有睛畫: () => hang(88, 214, face("yes", 0, "guan")) + spark([[-104, -170], [106, -130, 0.8]]),
    畫中人: () => hang(88, 214, face("mist", 0, "guan")),
    彈棋: () => p("M-140 -46L-100 -92H100L140 -46Z", "#d6ddd8") + p("M-140 -46H140V-28H-140Z", "#a9b3ae") + r(-104, -28, 28, 28, "#8b9591", 2) + r(76, -28, 28, 28, "#8b9591", 2) + p("M-52 -68Q0 -116 52 -68Q0 -54 -52 -68Z", "#eef3ef", 'stroke-width="4"') + [[-104, -60], [-84, -70], [-66, -80]].map(([x, y]) => e(x, y, 10, 6, "#cf4a34", 'stroke-width="3"')).join("") + [[104, -60], [84, -70], [66, -80]].map(([x, y]) => e(x, y, 10, 6, "#2c2c30", 'stroke-width="3"')).join("") + line("M-30 -104q10 -18 26 -20M14 -126l14 2l-8 11", 5, Q.zhu),
    手巾: () => p("M-60 -126L64 -118L48 0L-14 -20L-70 -4Z", "#fffaf0") + line("M-46 -110L48 -104M-52 -22L36 -18", 5, Q.lan) + line("M-20 -100Q-8 -60 -20 -28M20 -98Q28 -60 18 -26", 3, "#cbbf9f"),
    車輪: () => wheel(0, 66) + line("M78 -10q16 -4 18 -18M-80 -10q-18 -4 -18 -20", 5, "#b9ab8c"),
    秤木: () => line("M0 -238V-206", 8) + c(0, -240, 10, Q.teng) + `<g transform="rotate(-4 0 -200)">${tube("M-150 -200H150", "#8a5f42", 8)}${range(9).map((i) => c(-128 + i * 32, -200, 3, Q.teng, NONE)).join("")}</g>` + line("M-116 -190L-156 -96M-116 -190L-76 -96M108 -200V-116", 4) + r(-176, -98, 120, 34, "#c98a4b", 4) + c(-176, -81, 16, "#ecd19a", 'stroke-width="4"') + c(-176, -81, 7, "none", 'stroke="#8a5f34" stroke-width="3"') + p("M86 -116H130L138 -64H78Z", "#5b5a52") + tube("M-20 0L0 -204L20 0", "#a97f42", 8),
    高樓: (x = "") => (x === "fall" ? [[-120, -14, 8], [-40, -20, -14], [50, -16, 20], [120, -18, -8], [-80, -50, 30], [10, -56, -24], [80, -58, 12], [-20, -90, 6]].map(([a, b, k], i) => `<g transform="translate(${a} ${b}) rotate(${k})">${r(-52, -9, 104, 18, i % 3 ? "#c98a4b" : Q.zhu, 3)}</g>`).join("") + G(-54, -92, 0.72, `<g transform="rotate(-18)">${roof(0, 0, 92, 30)}</g>`) + p("M-190 0Q-170 -60 -120 -40Q-90 -96 -20 -76Q60 -120 100 -60Q170 -60 190 0", "none", 'stroke="#b9ab8c" stroke-width="10" opacity=".7"') : x === "half" ? tower(2) + range(4).map((i) => tube(`M${-60 + i * 40} -124V-196`, "#c98a4b", 6)).join("") + tube("M-76 -170H76", "#c98a4b", 6) : tower(4) + line("M0 -254V-284", 8) + c(0, -288, 8, Q.teng) + (x === "prop" ? tube("M172 0L64 -150", "#7a5236", 19) + c(172, -4, 15, "#ecd19a", 'stroke-width="4"') : "")),
    鐘架: () => tube("M-164 0V-190M164 0V-190", Q.zhu, 11) + tube("M-184 -190H184M-164 -92H164", Q.zhu, 11) + c(-188, -190, 9, Q.teng) + c(188, -190, 9, Q.teng) + range(4).map((i) => G(-114 + i * 76, -98, 0.9 - i * 0.07, p("M-26 -76H26L34 0Q0 -14 -34 0Z", "#5f8f7a") + line("M-26 -52H26M-29 -32H29", 3.4, "#a9d0bd") + r(-6, -90, 12, 15, "#5f8f7a", 3))).join("") + range(5).map((i) => G(-124 + i * 62, -6, 0.74 - i * 0.05, p("M-26 -76H26L34 0Q0 -14 -34 0Z", "#6fa08a") + line("M-27 -46H27", 3.4, "#a9d0bd") + r(-6, -90, 12, 15, "#6fa08a", 3))).join(""),
    玉尺: () => `<g transform="rotate(-14 0 -56)">${r(-150, -74, 300, 36, "#9fd3b0", 6)}${range(13).map((i) => line(`M${-132 + i * 22} -74v${i % 3 ? 11 : 20}`, 3.4, "#2f6f55")).join("")}${line("M-136 -46H136", 3, "#e4f6ea")}</g>` + spark([[-120, -120], [30, -110, 0.8], [140, -90]]),
    雲日: () => range(12).map((i) => { const a = (i * Math.PI) / 6; return line(`M${n1(Math.cos(a) * 86)} ${n1(-130 + Math.sin(a) * 86)}L${n1(Math.cos(a) * 112)} ${n1(-130 + Math.sin(a) * 112)}`, 9, "#f2b84a"); }).join("") + c(0, -130, 72, "#f6c65a") + p("M-140 -96Q-116 -140 -66 -126Q-40 -160 6 -140Q50 -164 78 -132Q134 -136 142 -100Q80 -78 10 -86Q-70 -70 -140 -96Z", "#fffdf8", 'fill-opacity=".86"') + line("M-90 -110q30 -10 60 0t60 0t50 0", 3.4, "#dbe4ea"),
    賦圖: () => r(-176, -134, 18, 134, Q.he, 6) + r(158, -134, 18, 134, Q.he, 6) + r(-160, -126, 320, 118, "#fffaf0", 0) + p("M-150 -40Q-120 -96 -92 -52Q-66 -112 -34 -50Q-10 -84 14 -44V-18H-150Z", "#9fc0a4", 'stroke-width="3.4"') + p("M-150 -28Q-60 -44 20 -26T150 -30V-16H-150Z", C.water, 'stroke-width="3.4"') + G(84, -28, 0.42, S.gu.gate("")) + G(38, -30, 0.3, hut()) + G(128, -30, 0.3, hut()) + c(-118, -104, 9, Q.zhu, 'stroke-width="3"') + pic("bird", 6, -88, 22),
    竹片堆: () => [[-104, -8, 4], [-36, -8, -6], [36, -8, 3], [104, -8, -4], [-70, -26, 12], [0, -26, -8], [70, -26, 10], [-36, -44, -14], [34, -44, 6], [0, -62, 0], [-86, -44, 24], [84, -46, -22]].map(([x, y, a], i) => `<g transform="translate(${x} ${y}) rotate(${a})">${r(-42, -9, 84, 17, i % 3 ? "#cfd68f" : "#a9c96e", 4)}${line("M-14 -9v17M20 -9v17", 2.8, "#7f9a4a")}</g>`).join(""),
    竹盾: () => e(0, -108, 72, 106, "#cfd68f") + range(5).map((i) => line(`M${-48 + i * 24} ${n1(-108 - 96 * Math.sqrt(1 - ((-48 + i * 24) / 72) ** 2))}V${n1(-108 + 96 * Math.sqrt(1 - ((-48 + i * 24) / 72) ** 2))}`, 3, "#8fae62")).join("") + range(6).map((i) => line(`M${n1(-68 * Math.sqrt(1 - ((i - 2.5) / 3.2) ** 2))} ${-178 + i * 28}H${n1(68 * Math.sqrt(1 - ((i - 2.5) / 3.2) ** 2))}`, 3, "#8fae62")).join("") + e(0, -108, 72, 106, "none", `stroke="${Q.he}" stroke-width="8"`) + c(0, -108, 19, Q.zhu),
    大鼓: () => tube("M-94 0L-52 -96M94 0L52 -96M-70 -40H70", Q.zhu, 10) + p("M-86 -196Q-112 -146 -86 -96H86Q112 -146 86 -196Z", "#c8452f") + e(0, -196, 87, 21, "#f6ead0") + dots(range(9).map((i) => [-72 + i * 18, -176 + 9 * Math.sin((i / 8) * Math.PI)]), 4, Q.teng, 2.4) + dots(range(9).map((i) => [-72 + i * 18, -114 + 9 * Math.sin((i / 8) * Math.PI)]), 4, Q.teng, 2.4) + line("M-46 -252L-14 -206M50 -256L20 -206", 12) + line("M-46 -252L-14 -206M50 -256L20 -206", 5, "#c98a4b") + c(-48, -256, 9, Q.zhu) + c(52, -260, 9, Q.zhu),
    珊瑚: () => coral() + p("M-58 -40H58L46 0H-46Z", "#3f6a62") + line("M-52 -26H52", 4, Q.teng),
    豆粥: () => bowl("#33343a", 82, 68) + e(0, -68, 82, 20, "#a5402e") + dots([[-44, -70], [-18, -64], [8, -74], [34, -66], [54, -72], [-4, -60]], 7, "#7b2a20", 3) + steam(0, -96, 4),
    韭菜: () => plate(96, "#dbe9e2") + range(9).map((i) => `<g transform="translate(${-60 + i * 15} -26) rotate(${(i - 4) * 9})">${line("M0 0V-66", 9)}${line("M0 0V-66", 4.6, i % 2 ? "#5f9a4a" : "#7fbf5a")}</g>`).join("") + r(-44, -46, 88, 13, Q.zhu, 4),
    // ===== 第九卷：讀書寫字，想事情 =====
    鼠洞車: () => r(-190, -176, 380, 176, "#ead9b0", 2) + range(3).map((i) => line(`M-190 ${-44 - i * 44}H190`, 3, "#cbb582")).join("") + p("M66 0V-34Q66 -72 104 -72T142 -34V0Z", "#4a3a30") + pic("mouse-face", 104, -2, 52) + G(-66, 0, 0.74, p("M20 -58H186V-40H20Z", Q.he) + r(56, -150, 118, 92, "#d9a24a", 4) + p("M38 -146Q114 -200 192 -146Z", Q.zhu) + wheel(114, 38)) + line("M-130 -104q-16 -8 -8 -24M-108 -128q-10 -10 0 -22", 5, "#b9ab8c") + pic("cow-face", -92, -4, 78) + text(-14, -128, "？", 44, Q.zhu),
    燈籠: () => glow(0, -86, 104) + line("M0 -200V-146", 7, Q.he) + r(-22, -148, 44, 13, Q.mo, 3) + p("M-26 -136H26Q66 -110 62 -78T26 -30H-26Q-66 -46 -62 -78T-26 -136Z", "#e4573c") + line("M-40 -128Q-58 -82 -34 -36M40 -128Q58 -82 34 -36M0 -136V-30", 3.4, "#f5a08a") + r(-22, -34, 44, 12, Q.mo, 3) + range(3).map((i) => line(`M${-8 + i * 8} -22v24`, 4, Q.teng)).join(""),
    書卷: () => p("M-76 -52H76Q92 -52 92 -28T76 -4H-76Q-92 -4 -92 -28T-76 -52Z", "#ecd19a") + e(78, -28, 15, 24, "#fff6df") + p("M78 -28m-7 0q7 -13 13 0t-9 8", "none", 'stroke="#b08a4a" stroke-width="3.4"') + line("M-16 -52V-4", 9, Q.zhu) + line("M-8 -52V-4", 3, "#fff"),
    煮豆: () => range(5).map((i) => line(`M${-66 + i * 32} 0L${-40 + i * 20} -34`, 8) + line(`M${-66 + i * 32} 0L${-40 + i * 20} -34`, 3.6, "#a9a24a")).join("") + [[-50], [-4], [42]].map(([x]) => flame(x, -4, 0.66)).join("") + p("M-88 -140H88Q92 -62 50 -50H-50Q-92 -62 -88 -140Z", "#6b665e") + e(0, -140, 88, 22, "#d9c48a") + [[-48, -146], [-12, -138], [26, -148], [58, -138], [6, -156]].map(([x, y]) => c(x, y, 14, "#c9b04a") + c(x - 4, y - 2, 1.9, INK, NONE) + c(x + 5, y - 2, 1.9, INK, NONE) + line(`M${x - 3} ${y + 6}q3.500 -4 7 0`, 2.2)).join("") + drip(-52, -160, 0.34) + drip(30, -162, 0.34) + line("M-96 -124q-26 0 -24 -22t26 -14M96 -124q26 0 24 -22t-26 -14", 8) + steam(0, -180, 3),
    豆苗: () => line("M0 0Q-10 -80 4 -190M0 -60Q-50 -80 -70 -120M0 -100Q44 -112 64 -150", 11) + line("M0 0Q-10 -80 4 -190M0 -60Q-50 -80 -70 -120M0 -100Q44 -112 64 -150", 5, "#7fae5e") + [[-84, -128, -30], [74, -160, 24], [-30, -150, -20], [34, -200, 14], [2, -210, 0]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${p("M0 14Q-32 0 -20 -30Q0 -26 0 14Q0 -26 20 -30Q32 0 0 14Z", "#8dbb62", 'stroke-width="4"')}</g>`).join("") + [[-36, -64, 24], [34, -92, -20], [-12, -118, 12]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${p("M-30 0Q-16 -15 0 -13T30 0Q16 15 0 13T-30 0Z", "#a9cd62", 'stroke-width="4"')}${c(-13, 0, 5.4, "#d9e8a0", 'stroke-width="2.4"')}${c(1, 0, 5.4, "#d9e8a0", 'stroke-width="2.4"')}${c(14, 0, 5.4, "#d9e8a0", 'stroke-width="2.4"')}</g>`).join("") + p("M-74 0Q-40 -20 0 -18T74 0Z", "#8a5a3a"),
    銅鏡: () => p("M-46 0L-14 -56H14L46 0H26L6 -34H-6L-26 0Z", Q.zhu) + c(0, -128, 84, "#c99a3f") + c(0, -128, 68, "#f7efcf") + p("M-44 -150Q-20 -186 26 -180Q-16 -168 -34 -126Z", "#fff", NONE) + range(12).map((i) => { const a = (i * Math.PI) / 6; return c(n1(76 * Math.cos(a)), n1(-128 + 76 * Math.sin(a)), 3.4, "#8a6a2f", NONE); }).join("") + spark([[70, -196], [-86, -70, 0.8]]),
    崔家門: () => gate("崔"),
    米袋: () => p("M-54 0Q-82 -20 -70 -74Q-62 -112 -28 -120H28Q62 -112 70 -74Q82 -20 54 0Z", "#e6d2a0") + p("M-28 -120Q-42 -146 -24 -152Q0 -140 24 -152Q42 -146 28 -120Z", "#e6d2a0") + line("M-32 -120H32", 9, Q.zhu) + c(0, -56, 30, "#fffaf0", 'stroke-width="4"') + text(0, -40, "米", 42),
    大船: () => p("M-246 -86Q-160 -44 -40 -40H110Q200 -44 246 -96L226 -30Q196 8 130 8H-130Q-200 6 -226 -36Z", "#8a4f36") + line("M-232 -60Q-150 -18 -40 -16H112Q186 -18 236 -66", 5, "#c79a63") + r(-104, -108, 180, 68, "#ead9b0", 0) + range(5).map((i) => r(-104 + i * 42.5, -108, 10, 68, Q.zhu, 0, 'stroke-width="3.4"')).join("") + roof(-14, -104, 118, 34, "#3f6a62") + line("M128 -44V-262", 11) + line("M128 -44V-262", 5, "#a97f42") + p("M124 -254L18 -238Q36 -196 20 -162L124 -150Z", "#f0e2c0") + range(3).map((i) => line(`M28 ${-222 + i * 26}L122 ${-230 + i * 27}`, 3, "#b9ab8c")).join("") + pic("red-paper-lantern", -168, -44, 46),
    鐘: () => line("M-86 0V-214H86V0", 13) + line("M-86 0V-214H86V0", 6, Q.zhu) + p("M-20 -214V-190H20V-214Z", Q.mo) + p("M-44 -186H44L60 -40Q0 -62 -60 -40Z", "#5f8f7a") + line("M-47 -150H47M-52 -110H52M-56 -76H56", 4, "#a9d0bd") + dots([[-22, -130], [0, -130], [22, -130], [-24, -94], [0, -94], [24, -94]], 5, "#a9d0bd", 2.4) + line("M96 -110l22 -8M98 -88l24 0M-96 -110l-22 -8M-98 -88l-24 0", 5, Q.teng),
    瀑布: () => p("M-150 0V-150Q-140 -230 -70 -250Q0 -280 70 -250Q144 -226 150 -150V0Z", "#7f9f8f") + p("M-34 -252Q-20 -130 -46 0H58Q34 -130 40 -252Z", "#bfe3f0") + line("M-14 -236Q-4 -120 -20 -10M12 -240Q12 -120 14 -10M30 -220Q28 -110 38 -20", 5, "#fff") + p("M-110 0Q-84 -36 -40 -22Q0 -44 44 -22Q90 -34 112 0Z", "#e8f4f8") + pic("evergreen-tree", -104, -130, 74) + pic("evergreen-tree", 106, -120, 80),
    石碑: () => p("M-128 0Q-128 -48 -60 -52H64Q104 -52 112 -28L150 -44Q172 -26 150 -10L112 -6L104 0Z", "#8b9591") + line("M-80 -46Q-60 -20 -86 0M-20 -50V0M44 -50Q34 -20 50 0", 4, "#66706c") + c(150, -28, 3.6, INK, NONE) + p("M-70 -50V-230Q-66 -278 0 -282T70 -230V-50Z", "#b9c2bd") + r(-52, -216, 104, 150, "#cfd8d3", 3, 'stroke-width="3.6"') + ["黃絹幼婦", "外孫齏臼"].map((w, j) => [...w].map((ch, i) => text(24 - j * 48, -184 + i * 35, ch, 30)).join("")).join(""),
    紙鋪: () => r(-124, -120, 248, 120, "#ead9b0", 2) + p("M-146 -110L-124 -162H124L146 -110Z", Q.zhu) + range(5).map((i) => p(`M${-124 + i * 50} -162L${-146 + i * 58} -110h29L${-99 + i * 50} -162Z`, "#fffaf0", 'stroke-width="3"')).join("") + r(-108, -52, 216, 52, "#a5643a", 3) + [[-72, 5], [-8, 3], [58, 1]].map(([x, n]) => range(n).map((i) => r(x - 28, -64 - i * 9, 56, 9, "#fffdf6", 1, 'stroke-width="3"')).join("")).join("") + r(-34, -206, 68, 50, "#fffaf0", 4) + text(0, -168, "紙", 44, Q.zhu),
    // ===== 第十卷：心裡的秤 =====
    鍋巴: () => [[-58, -14, -8], [10, -16, 12], [66, -12, -16], [-24, -42, 20], [38, -44, -10]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${p("M-44 6Q-50 -20 -16 -22Q10 -30 34 -18Q52 -4 38 12Q0 22 -44 6Z", "#dca24a")}${line("M-26 -6q8 -7 16 0M4 -10q8 -7 16 0M-10 6q8 -7 16 0", 3, "#a5662a")}</g>`).join("") + spark([[-86, -66, 0.8], [90, -64, 0.8]]),
    錢庫: (x = "") => r(-160, -190, 320, 190, "#a5764e", 3) + r(-138, -168, 276, 168, "#4a3a30", 0) + (x === "empty" ? line("M-138 -168L-92 -36H92L138 -168M-92 -36L-138 0M92 -36L138 0", 4, "#7a6450") + line("M-20 -70q20 -16 40 0", 4, "#7a6450") + coin(48, -17, 13) : G(0, 0, 1, coins([8, 7, 6, 4, 2])) + spark([[-90, -110], [70, -124, 0.8]])) + roof(0, -184, 200, 40, "#54687a") + p("M-160 -168L-198 -156V6L-160 0ZM160 -168L198 -156V6L160 0Z", "#8a5f42"),
    錢繞床: () => bed(120) + r(-108, -72, 216, 28, "#8fb8b0", 11) + r(-104, -92, 60, 24, "#fffaf0", 9) + range(3).map((j) => range(13 - j).map((i) => coin(-192 + j * 16 + i * 32, -14 - j * 15, 17)).join("")).join("") + spark([[-170, -84], [168, -90, 0.9], [20, -120, 0.7]]),
    嬰兒: () => p("M-60 0Q-84 -50 -40 -76H40Q84 -50 60 0Q0 16 -60 0Z", "#eaa391") + line("M-52 -30Q0 -6 52 -30", 6, "#fffaf0") + pic("baby", 0, -34, 84),
    髮束: () => [[-38, -8], [38, 8]].map(([x, a]) => `<g transform="translate(${x} -168) rotate(${a})">${p("M-24 0Q-34 80 -16 168Q0 186 16 168Q34 80 24 0Q0 -14 -24 0Z", "#3a2a20")}${line("M-10 12Q-16 90 -6 160M8 12Q14 90 6 160", 3.4, "#7a6450")}${r(-27, 8, 54, 15, Q.zhu, 5)}${p("M0 8q-26 -24 -34 -6q4 14 34 6q26 -24 34 -6q-4 14 -34 6Z", Q.zhu, 'stroke-width="4"')}</g>`).join(""),
    信堆: () => letter(-70, -26, -12) + letter(16, -24, 6) + letter(88, -28, 16) + letter(-40, -60, 14) + letter(44, -64, -10) + letter(4, -96, 4) + letter(-84, -86, -24, 0.8) + letter(94, -92, 26, 0.8),
    水信: () => waves(240, -52, "#4a97c6", 5) + letter(-130, -58, -18, 0.9) + letter(-24, -66, 10, 0.95) + letter(96, -54, -8, 0.9) + letter(178, -40, 24, 0.7) + letter(-190, -30, 30, 0.62) + p("M-240 0V-26q24 -16 48 0t48 0 48 0 48 0 48 0 48 0 48 0 48 0 48 0 48 0V0Z", "#8fcbe6"),
    碎珊瑚: () => [[-110, -14, 20], [-60, -22, -40], [-10, -14, 70], [44, -20, 10], [96, -16, -60], [-34, -44, 34], [64, -46, -20]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${line("M-28 0Q0 -8 28 2M4 -4Q10 -18 22 -22", 17)}${line("M-28 0Q0 -8 28 2M4 -4Q10 -18 22 -22", 9, "#d9402f")}</g>`).join("") + spark([[-80, -84], [10, -96], [92, -84, 0.8]], "#fff") + line("M-130 -60l-20 -14M130 -60l20 -14M0 -110v-22", 6, Q.zhu),
    笛: () => `<g transform="rotate(-6)">${r(-110, -60, 220, 20, "#c98a4b", 8)}${range(6).map((i) => c(-10 + i * 18, -50, 3.6, INK, NONE)).join("")}${c(-70, -50, 5, INK, NONE)}${r(-104, -62, 10, 24, Q.zhu, 2, 'stroke-width="3"')}${r(94, -62, 10, 24, Q.zhu, 2, 'stroke-width="3"')}</g>`,
    茶: () => cup(0, 0, 1.5) + steam(0, -62, 2),
  };
  void hopBuddy;
  for (const k of Object.keys(NEW)) if (S.PROP[k] && k !== "茶") throw Error("這個圖已經有了：" + k);
  if (S.PROP.茶) delete NEW.茶;
  Object.assign(S.PROP, NEW);
  S.NEW4 = Object.keys(NEW);
  // 真正有多高（量出來的）：封面、手卷和平面的畫面用
  Object.assign(S.TALL, {
    門牙: 109, 米粒: 72, 狗洞: 170, 汗珠: 79, 方屋: 104, 楊梅盤: 141, 月影: 198, 玉兔: 118, 桂樹: 266, 眼睛: 164, 短襖: 157, 熨斗: 118, 炭火: 121, 灶: 220, 城門: 262, 虎籠: 196, 藥包: 120, 瘧鬼: 128, 油燈: 228, 厚被: 110, 曬衣竿: 190, 書堆: 69, 曬書人: 143, 甘蔗: 307, 漆箱: { "": 110, empty: 99 }, 棗子: 83, 澡豆: 76, 李籃: 114, 鑽核: 164, 彭蜞: 100, 富宅: 210, 小屋: 197, 曬褲: 232, 棋盤石: 126, 鵲樹: 282, 小鵲: 70, 供桌: 190, 空碗: 75, 黏菜: 184, 香囊: 190, 竹蓆: 58, 草墊: 48, 驢: 226, 雙頭蛇: 130, 土堆: 114, 錢: 108, 烤肉: 196, 鳳門: 304, 屐: 106, 山臉: 228, 琉璃屏: 184, 水牛: { "": 188, pant: 201 }, 衣箱: 126, 舊衣: 157, 新衣: 196, 鳳凰: 236, 簸箕: 178, 水盆: 82, 雲龍: 334, 鬼衣: { "": 225, empty: 225 }, 雲月: 204, 紅繩: 78, 矛米: 328, 枯枝老人: 270, 井: 254, 瞎馬: 237, 花馬: 206, 花毯: 112, 坐床: 58, 鼠印: 88, 稻: 133, 飯碗: 164, 魚池: 102, 寺: 253, 山路: 232, 窗月: 196, 落葉: 170, 湯碗: 140, 小柳: 102, 大柳: 332, 真人: 192, 旗: 313, 長船: 146, 帆: 322, 火苗: 220, 火屋: 330, 木鞋: 91, 帳床: 236, 帽子: 68, 坦腹: 129, 柱子: 316, 裂柱: 330, 閃電: 313, 蝨子: 166, 牛棚: 215, 錢箱: 127, 棋局: 96, 軍營: 189, 金鞭: 199, 彗星: 280, 裴楷像: { "": 248, plain: 248 }, 無睛畫: 248, 有睛畫: 248, 畫中人: 248, 彈棋: 126, 手巾: 126, 車輪: 132, 秤木: 250, 高樓: { "": 296, half: 196, prop: 296, fall: 149 }, 鐘架: 199, 玉尺: 133, 雲日: 242, 賦圖: 156, 竹片堆: 71, 竹盾: 214, 大鼓: 269, 珊瑚: 204, 豆粥: 144, 韭菜: 92, 鼠洞車: 179, 燈籠: 200, 書卷: 52, 煮豆: 228, 豆苗: 240, 銅鏡: 212, 崔家門: 304, 米袋: 152, 大船: 262, 鐘: 214, 瀑布: 265, 石碑: 282, 紙鋪: 219, 鍋巴: 81, 錢庫: { "": 248, empty: 248 }, 錢繞床: 129, 嬰兒: 109, 髮束: 180, 信堆: 125, 水信: 97, 碎珊瑚: 132, 笛: 73,
  });
})(typeof window !== "undefined" ? window : globalThis);
