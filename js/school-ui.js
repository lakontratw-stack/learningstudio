(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 課程頁最上面：一棟切開來的學校（2026-12-23）
  // 每間房間就是一個地方：國小教室、寫字、立體故事書、說說的小鎮、出門任務、音樂教室、學校教材。房間裡畫的是孩子自己的東西：
  // 黑板上是他這一年級的功課表、書架上有顏色的是讀過的書、門口掛著今天的任務、鐘是現在幾點。
  const A = L.TownArt;
  const { C, INK, PAPER, p, r, c, e, t, m, pic, kid, range } = A;
  const n1 = (v) => Math.round(v * 10) / 10;
  const SUBJECT = { chi: "#f6cdbd", eng: "#a9d0e4", life: "#f3c98b", sci: "#8cc79b", soc: "#e3cfa5", math: "#f7c93c", write: "#fffdf6" };
  // 別的圖放進房間裡：換成有位置、有大小的 <svg>
  const put = (svg, x, y, w, h) => svg.replace("<svg ", `<svg x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" `);
  const room = (w, inner, fit = "xMidYMax slice") => `<svg class="sch-in tn" viewBox="0 0 ${w} 300" preserveAspectRatio="${fit}" aria-hidden="true"><g class="tn-item">${inner}</g></svg>`;
  const floor = (w, f = "#dcb988") => r(-400, 262, w + 800, 60, f, 0) + p(`M-400 262H${w + 400}`);
  const desk = (x, w = 88) => p(`M${x - w / 2 + 10} 240V292M${x + w / 2 - 10} 240V292`) + r(x - w / 2 + 6, 236, w - 12, 36, "#e0a765", 0) + r(x - w / 2, 224, w, 15, C.oak, 5);

  // ---------- 五間房間 ----------
  function unitRoom(o) {
    // 黑板上的功課表：五天、一天四節，顏色是科目；今天那一天上面有一個箭頭
    const cells = o.table
      .slice(0, 5)
      .map((day, i) => day.slice(0, 4).map((s, j) => r(330 + i * 60, 62 + j * 32, 52, 26, SUBJECT[s] || PAPER, 5, 'stroke-width="3.5"')).join(""))
      .join("");
    const today = o.now.getDay() >= 1 && o.now.getDay() <= 5 ? m("nod", 356 + (o.now.getDay() - 1) * 60, 40, p(`M${344 + (o.now.getDay() - 1) * 60} 38h24l-12 15Z`, C.sun, 'stroke-width="4"')) : "";
    const kids = [
      [72, C.red, 0],
      [196, C.sky, 1],
      [446, C.leaf, 0],
      [576, C.plum, 1],
    ];
    return room(
      680,
      r(-400, 206, 1500, 56, "rgba(16,48,44,.1)", 0, 'stroke="none"') + floor(680) + r(306, 26, 340, 178, C.wood, 12) + r(320, 40, 312, 150, "#245f50", 5) + cells + today + r(430, 203, 92, 11, C.oak, 4) +
        kids.map(([x, f, long], i) => m("hop", x, 262, `<g transform="translate(0 272)">${kid(x, f, "", { s: 0.86, long })}</g>`, i) + desk(x)).join("") +
        m("hop", 322, 240, put(L.Art.mascot("curious"), 268, 138, 108, 94), 2) + desk(322, 112) +
        pic("open-book", 72, 228, 40) + pic("pencil", 214, 228, 32) + pic("red-apple", 470, 227, 28) + pic("open-book", 576, 228, 40),
    );
  }
  function writeRoom(o) {
    return room(
      480,
      r(-400, 206, 1400, 56, "rgba(16,48,44,.09)", 0, 'stroke="none"') + floor(480) +
        m("swing", 366, 14, p("M366 14L300 44M366 14L432 44", "", 'stroke-width="4"') + r(282, 42, 168, 168, PAPER, 4) + p("M366 46V206M286 126H446", "", `stroke="#eba793" stroke-width="3" stroke-dasharray="9 8"`) + r(292, 52, 148, 148, "none", 0, 'stroke="#d2522e" stroke-width="4"') + `<text x="366" y="176" font-size="134" fill="#d2522e" class="sch-word">${o.word}</text>` + c(366, 14, 6, C.sun)) +
        m("hop", 118, 262, `<g transform="translate(0 270)">${kid(118, C.sun, "", { s: 0.92, long: 1 })}</g>`) +
        p("M48 247V294M248 247V294") + r(42, 240, 212, 38, "#e0a765") + r(30, 232, 236, 15, C.oak, 5) + r(86, 217, 74, 12, PAPER, 3, 'stroke-width="4"') +
        r(196, 196, 36, 38, C.sky, 6) + m("nod", 214, 200, p("M205 198L198 158M216 198V148M226 198L236 162", "", 'stroke-width="8"') + p("M205 198L198 158", "", 'stroke="#e4483b" stroke-width="4"') + p("M216 198V148", "", 'stroke="#f7c93c" stroke-width="4"') + p("M226 198L236 162", "", 'stroke="#58a657" stroke-width="4"')),
    );
  }
  function storyRoom(o) {
    // 書架：有顏色的是讀過的，其他是鉛筆線
    const spines = o.books.map((b, i) => {
      const row = i < 9 ? 0 : 1,
        k = i % 9,
        h = 54 + ((i * 7) % 4) * 4,
        y = row ? 184 : 108;
      return r(256 + k * 18.6, y - h, 17, h, b || "#fffaf0", 2, b ? 'stroke-width="3"' : 'stroke="#c9bd97" stroke-width="2.5"');
    });
    return room(
      450,
      r(-400, 206, 1400, 56, "rgba(16,48,44,.08)", 0, 'stroke="none"') + floor(450) + r(240, 30, 192, 170, "#b98354", 8) + r(252, 42, 168, 68, "#8a5a3a", 0, 'stroke="none"') + r(252, 118, 168, 68, "#8a5a3a", 0, 'stroke="none"') + spines.join("") + p("M246 112H426M246 188H426", "", 'stroke-width="6"') +
        e(168, 284, 188, 18, "#d2522e") + e(168, 281, 150, 12, "#f2a07f", 'stroke="none"') +
        r(52, 236, 232, 15, C.oak, 5) + p("M72 251V286M264 251V286") + put(o.book, 66, 104, 200, 136) +
        m("nod", 356, 262, put(L.Art.mascot("proud"), 308, 184, 96, 84)),
    );
  }
  function townRoom(o) {
    return room(
      390,
      r(-400, 206, 1300, 56, "rgba(16,48,44,.08)", 0, 'stroke="none"') + floor(390) + r(106, 88, 262, 146, PAPER, 6) + `<svg x="118" y="100" width="238" height="122" viewBox="0 62 420 215" overflow="hidden">${o.town}</svg>` + r(118, 100, 238, 122, "none", 0) + p("M237 100V222", "", 'stroke-width="7"') +
        p("M92 82H382", "", 'stroke-width="9"') + m("swing", 104, 86, p("M96 86H150Q148 150 98 178Z", "#e4483b") + p("M112 88q0 40 -10 78M130 88q-2 36 -20 66", "", 'stroke-width="3"')) + m("swing", 370, 86, p("M378 86H324Q326 150 376 178Z", "#e4483b") + p("M362 88q0 40 10 78M344 88q2 36 20 66", "", 'stroke-width="3"')) +
        r(98, 232, 278, 13, C.oak, 4) + pic("potted-plant", 52, 282, 88) + pic("tulip", 330, 234, 44),
    );
  }
  function fieldRoom(o) {
    return room(
      290,
      r(-400, 206, 1300, 56, "rgba(16,48,44,.08)", 0, 'stroke="none"') + floor(290) + r(150, 84, 122, 182, C.wood, 6) + `<svg x="162" y="96" width="98" height="170" viewBox="0 0 104 172" preserveAspectRatio="xMidYMid slice" overflow="hidden"><rect x="-10" width="130" height="172" fill="#bfe3f2" stroke="none"/>${c(82, 28, 15, C.sun)}<path d="M-6 118q30 -40 64 -20t60 -10v90h-130Z" fill="#8fbf6a"/><path d="M34 172Q40 140 62 112" stroke-width="16" stroke="#efe0bb"/>${pic("deciduous-tree", 84, 140, 60)}</svg>` + r(162, 96, 98, 170, "none", 0) +
        m("swing", 154, 180, p("M150 86L106 104V288L150 266Z", "#e4483b") + c(116, 198, 5, C.sun)) + e(212, 280, 62, 9, "#8a5a3a") +
        p("M14 118H92", "", 'stroke-width="8"') + m("swing", 54, 118, p("M54 118v14") + pic("backpack", 54, 206, 80)) +
        (o.pic ? m("nod", 54, 214, `<g transform="translate(54 212) rotate(-5)">${r(-30, 0, 60, 58, PAPER, 6, 'stroke-width="4"')}${pic(o.pic, 0, 52, 46)}</g>`, 1) : ""),
      "xMaxYMax meet",
    );
  }

  // 音樂教室（最下面一整層）：中間是會自己彈的鋼琴，紙捲上的洞打到他會的地方；左邊地毯上是空靈鼓；右邊架子上一捲就是一首歌，會了的有顏色
  function musicRoom(o) {
    const x0 = 414, y0 = 78, W = 330, kw = (W - 24) / 17;
    const keys = range(17).map((i) => r(x0 + 12 + i * kw, 196, kw, 32, PAPER, 2, 'stroke-width="3"')).join("") + range(16).filter((i) => ![2, 6, 9, 13].includes(i)).map((i) => r(x0 + 12 + (i + 1) * kw - 5.6, 196, 11.2, 19, INK, 1.5, 'stroke="none"')).join("");
    const holes = o.tune.map(([a, h, on]) => `<rect x="${n1(x0 + 62 + a * 188)}" y="${n1(160 - h * 48)}" width="14" height="8.5" rx="4.2" ${on ? `fill="#2c2017" stroke="#2c2017"` : `fill="#fffaf0" stroke="#a07f48"`} stroke-width="2"/>`).join("");
    const drum = e(214, 268, 74, 21, "#1f4f57") + e(214, 259, 74, 23, "#2f6f79") + [90, 40, 140, 0, 180, 320, 220, 270].map((d) => { const t = (d * Math.PI) / 180; return e(n1(214 + Math.cos(t) * 48), n1(259 + Math.sin(t) * 14.5), 12.5, 4.6, "#5a98a2", 'stroke-width="3"'); }).join("") + e(214, 259, 15, 5, "#5a98a2", 'stroke-width="3"');
    const note = (x, y, k, f) => m("swing", x, y, `<path d="M${x} ${y}V${y + 34}M${x} ${y}q12 3 13 15" stroke-width="5" fill="none"/><ellipse cx="${x - 7}" cy="${y + 36}" rx="8.5" ry="6.500" fill="${f}" transform="rotate(-18 ${x - 7} ${y + 36})"/>`, k);
    const colors = ["#e4572e", "#f7c93c", "#58a657", "#3d86b4", "#8a5fa8", "#d98a94"];
    const shelf = r(858, 62, 262, 202, "#b98354", 8) + range(3).map((j) => r(870, 74 + j * 63, 238, 54, "#8a5a3a", 0, 'stroke="none"') + range(8).map((i) => { const k = j * 8 + i, on = k < o.can, x = 877 + i * 28.6, y = 90 + j * 63; return r(x, y, 23, 38, on ? colors[k % 6] : "#fbf1d6", 5, on ? 'stroke-width="3"' : 'stroke="#c9b083" stroke-width="2.5"') + (on ? r(x + 4, y + 13, 15, 12, PAPER, 2, 'stroke="none"') : ""); }).join("") + p(`M864 ${128 + j * 63}H1114`, "", 'stroke-width="6"')).join("");
    return room(
      1146,
      r(-400, 206, 2000, 56, "rgba(16,48,44,.09)", 0, 'stroke="none"') + floor(1146) +
        e(214, 282, 176, 17, "#a9d0e4") + e(214, 280, 138, 11, "#d3e8f2", 'stroke="none"') + m("hop", 214, 262, `<g transform="translate(0 262)">${kid(214, C.leaf, "", { s: 0.9 })}</g>`, 1) + drum +
        m("nod", 262, 250, p("M298 214L250 252", "", 'stroke-width="7.500"') + p("M298 214L250 252", "", 'stroke="#e0a765" stroke-width="3"') + c(249, 252, 8, C.red)) + m("nod", 168, 250, p("M130 216L176 252", "", 'stroke-width="7.500"') + p("M130 216L176 252", "", 'stroke="#e0a765" stroke-width="3"') + c(178, 252, 8, C.sun), 1) +
        // 鋼琴
        r(360, 262, 446, 40, "#d9a25e") + p("M360 278H806", "", 'stroke-width="3"') + p(`M${x0 + 20} 232V262M${x0 + W - 20} 232V262`, "", 'stroke-width="14"') + r(x0 + 26, 218, W - 52, 40, "#0f322d", 0) + r(x0, y0, W, 112, "#17443e", 8) + r(x0 - 11, y0 - 13, W + 22, 19, "#235e55", 5) + r(x0 + 48, y0 + 12, 234, 84, "#f3e6c4", 3) + holes + r(x0 + 48, y0 + 88, 234, 9, C.sun, 0, 'stroke-width="3"') + r(x0 - 9, 190, W + 18, 46, "#17443e", 6) + keys + p(`M${x0 + 2} 193H${x0 + W - 2}`, "", 'stroke="#c0392b" stroke-width="4"') +
        note(372, 92, 0, C.red) + note(338, 140, 1, C.sun) + note(836, 96, 2, C.sky) +
        m("hop", 784, 262, `<g transform="translate(0 262)">${kid(784, C.plum, "", { s: 0.9, long: 1 })}</g>`, 2) + pic("open-book", 784, 236, 40) + shelf,
    );
  }

  // 學校教材（一整層）：左邊掛著書包、下面是鞋櫃；中間的桌上立著這學期的課本（有幾包就有幾本）；右邊牆上的日曆數著還有幾天考試
  function bagRoom(o) {
    const W = 1146, x0 = 470;
    const hook = (x, f, g2, i) => c(x, 78, 5, C.dark) + m("swing", x, 80, p(`M${x - 13} 100Q${x - 13} 80 ${x} 80T${x + 13} 100`, "", 'stroke-width="8"') + r(x - 33, 98, 66, 84, f, 16) + p(`M${x - 33} 128H${x + 33}V114Q${x + 33} 98 ${x + 17} 98H${x - 17}Q${x - 33} 98 ${x - 33} 114Z`, g2) + r(x - 23, 140, 46, 32, PAPER, 7, 'stroke-width="4"') + r(x - 6, 124, 12, 12, C.sun, 3, 'stroke-width="3"'), i);
    const books = (o.packs.length ? o.packs : [{ t: "", tone: "#c9bd97" }]).slice(0, 6), bw = 44;
    const stand = books.map((b, i) => { const x = x0 + 56 + i * (bw + 3), h = 116 - (i % 3) * 8, txt = Array.from(b.t.replace(/\s/g, "")).slice(0, 5); return r(x, 212 - h, bw, h, b.t ? b.tone : "#fffaf0", 4, b.t ? "" : 'stroke="#c9b083"') + (b.t ? p(`M${x + 5} ${212 - h + 14}H${x + bw - 5}M${x + 5} 200H${x + bw - 5}`, "", `stroke="${PAPER}" stroke-width="3"`) + txt.map((s, k) => t(x + bw / 2, 212 - h + 34 + k * 17, s, 15, PAPER)).join("") : ""); }).join("");
    const cal = `<g>${r(934, 58, 132, 150, PAPER, 7)}${r(934, 58, 132, 36, C.red, 7)}${c(964, 58, 6, C.slate)}${c(1036, 58, 6, C.slate)}${t(1000, 84, o.left === null ? "考試" : "還有", 21, PAPER)}${o.left === null ? pic("pencil", 1000, 184, 66) : t(1000, o.left === 0 ? 162 : 170, o.left === 0 ? "今天" : String(o.left), o.left === 0 ? 46 : o.left > 99 ? 56 : 72, INK)}${o.left ? t(1000, 198, "天", 21, INK) : ""}</g>`;
    return room(
      W,
      r(-400, 206, 2000, 56, "rgba(16,48,44,.09)", 0, 'stroke="none"') + floor(W) +
        // 掛書包的木條
        r(250, 66, 236, 22, C.oak, 6) + hook(290, C.red, C.brick, 0) + hook(368, C.sun, "#d9a01f", 1) + hook(446, C.leaf, "#3f7f3e", 2) +
        // 矮櫃
        r(48, 208, 356, 78, "#d9a25e", 6) + range(3).map((i) => p(`M${137 + i * 89} 208V286`)).join("") + pic("running-shoe", 92, 280, 50) + pic("umbrella", 182, 280, 56) + pic("soccer-ball", 270, 278, 46) + r(330, 246, 60, 12, C.sky, 3) + r(326, 258, 66, 12, C.red, 3) + r(332, 270, 56, 12, C.sun, 3) +
        // 桌子和課本
        p(`M${x0 + 20} 232V294M${x0 + 400} 232V294`, "", 'stroke-width="13"') + r(x0, 212, 420, 24, C.oak, 6) + r(x0 + 36, 92, 14, 120, C.wood, 4) + stand + r(x0 + 56 + books.length * (bw + 3) + 2, 150, 14, 62, C.wood, 4) +
        m("hop", x0 + 352, 262, `<g transform="translate(0 268)">${kid(x0 + 352, C.plum, "", { s: 0.96, long: 1 })}</g>`, 1) + pic("open-book", x0 + 352, 226, 56) +
        m("nod", 1000, 58, cal, 2) + r(906, 218, 190, 14, C.oak, 4) + pic("potted-plant", 930, 220, 62) + pic("pencil", 1052, 222, 44),
    );
  }

  // ---------- 屋頂上的鐘樓 ----------
  function tower(now) {
    const h = ((now.getHours() % 12) + now.getMinutes() / 60) * 30,
      k = now.getMinutes() * 6;
    return `<svg class="sch-tower tn" viewBox="0 0 300 206" aria-hidden="true"><g class="tn-item">${m("swing", 0, 0, "")}${p("M150 58V6") + p("M150 8q18 -9 32 0t30 0v30q-14 9 -30 0t-32 0Z", C.sun)}${p("M52 112L150 44L248 112Z", "#d2522e")}${r(74, 112, 152, 100, "#fbe6a2")}${c(150, 158, 37, PAPER)}${range(12).map((i) => p("M150 126v5", "", `transform="rotate(${i * 30} 150 158)" stroke-width="4"`)).join("")}<path d="M150 158V139" transform="rotate(${n1(h)} 150 158)" stroke-width="7"/><path d="M150 158V132" transform="rotate(${k} 150 158)" stroke-width="4.5"/>${c(150, 158, 4, C.brick)}</g></svg>`;
  }
  // o：{ E, now, table（五天的科目）, line（國小教室接下來）, word, wrote, books（十八本的顏色，沒讀過的是空的）, book（立體書的圖）, read, town, built, pic, pages, tune（紙捲上的洞：[左右 0–1, 高低 0–1, 會了沒]）, can（會幾首）, played }
  function html(o) {
    const E = o.E, bag = o.bag ? ["bag", "學校教材", o.bag.line, bagRoom(o.bag)] : null;
    const list = [
      bag && o.bag.first ? bag : null,
      ["unit", "國小教室", o.line, unitRoom(o)],
      ["write", "寫字", o.wrote, writeRoom(o)],
      o.book ? ["story", "立體故事書", o.read, storyRoom(o)] : null,
      o.town ? ["town", "說說的小鎮", o.built, townRoom(o)] : null,
      o.pages ? ["field", "出門任務", o.pages, fieldRoom(o)] : null,
      o.tune ? ["music", "音樂教室", o.played, musicRoom(o)] : null,
      bag && !o.bag.first ? bag : null,
    ].filter(Boolean);
    return `<section class="sch" aria-label="學校"><div class="sch-house"><div class="sch-roof" aria-hidden="true">${tower(o.now)}</div><nav class="sch-rooms" aria-label="內建的內容">${list.map(([id, name, line, art]) => `<a class="sch-room is-${id}" href="#${id}">${art}<span class="sch-sign"><b>${name}</b><small>${E(line)}</small></span></a>`).join("")}</nav></div></section>`;
  }
  // 手指或滑鼠碰到哪一間，那一間裡的東西就動一下
  function live(root) {
    if (g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.querySelectorAll(".sch-room").forEach((a) => {
      let off = 0;
      a.addEventListener("pointerenter", () => {
        if (off) return;
        a.classList.add("is-go");
        off = setTimeout(() => ((off = 0), a.classList.remove("is-go")), 2400);
      });
    });
  }
  L.SchoolUI = { html, live };
})(typeof window !== "undefined" ? window : globalThis);
