(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 替你高興（2026-12-24）：答對的時候，說說變大、跳出來，每次的動作和表情不一樣；對的答案畫上紅筆圈；
  // 連續答對的時候停一下，跟說說擊掌；做完以後，跟家人擊掌。說什麼話、挑哪個動作在 js/cheer.js，樣子在 css/joy.css。
  // 不擋路：每一個動作都在一秒多就停下來，隨時可以按「下一題」；系統設定減少動態時，只有擺好姿勢的圖。
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  // 立體的樣子（js/look.js）：同一個位置換成算好的圖；現在是平面、或沒有那張圖，就照舊畫平的
  const part = (name, dx, dy) => (L.Look ? L.Look.part(name, dx, dy) : "");

  // ---------- 說說高興的樣子 ----------
  // 身體和平常的說說一樣（js/art.js），多了手、更多表情和手上的東西。畫面大小 212 × 174，身體在中間偏下。
  const BODY = '<path class="b" d="M38 12C70 6 100 6 116 14c14 8 16 44 8 58-8 14-34 18-62 18L40 108l4-20C24 86 12 76 10 58 8 34 16 16 38 12Z"/>';
  const EYES = {
    open: '<ellipse class="e" cx="56" cy="45" rx="5.4" ry="6.6"/><ellipse class="e" cx="84" cy="43" rx="5.4" ry="6.6"/><circle class="w" cx="58" cy="42.3" r="1.9"/><circle class="w" cx="86" cy="40.3" r="1.9"/>',
    arc: '<path class="s" d="M48.5 48q7-10.500 14 0M76.500 46q7-10.500 14 0"/>',
    wide: '<ellipse class="e" cx="55" cy="43" rx="7.4" ry="9"/><ellipse class="e" cx="85" cy="41" rx="7.4" ry="9"/><circle class="w" cx="57.8" cy="39" r="2.9"/><circle class="w" cx="87.8" cy="37" r="2.9"/><circle class="w" cx="52.5" cy="47" r="1.5"/><circle class="w" cx="82.5" cy="45" r="1.5"/>',
    wink: '<ellipse class="e" cx="56" cy="45" rx="5.4" ry="6.6"/><circle class="w" cx="58" cy="42.3" r="1.9"/><path class="s" d="M76.500 46q7-9 14 0"/>',
  };
  const MOUTH = {
    grin: '<path class="m" d="M55.500 56.500q15 3 29-2q2 18.500-13.500 19.500q-14.500.5-15.500-17.500Z"/><path class="t" d="M62 70.500q7.500-6.500 16-1.500q-3 5.500-7.500 5.700q-5.500.2-8.500-4.200Z"/>',
    smile: '<path class="s" d="M59 57q11 12 22-1.200"/>',
    o: '<ellipse class="m" cx="70" cy="64" rx="6.5" ry="8.5"/><path class="t" d="M65.500 68q4.500-4 9 0q-1.500 4-4.500 4.200q-3 0-4.500-4.200Z"/>',
    toot: '<circle class="m" cx="72" cy="61" r="4"/>',
  };
  const cheeks = (puff) => [[44, 58], [97, 56]].map(([x, y]) => `<ellipse class="c" cx="${x}" cy="${y + (puff ? 3 : 0)}" rx="${puff ? 11 : 8}" ry="${puff ? 7 : 5}"/>`).join("");
  // 手：張開的（open）、併起來的（mitt）、比讚的（fist）。先畫粗的墨色，再畫細一點的白色，就有一圈外框；s 是大小，外框一樣粗
  const SHAPE = {
    open: ["M0 1v6", 21, "M-7-3-9-15M0-4V-19M7-3 9-15M-9 5-17 0", 8.6],
    mitt: ["M0-7V7", 15, "M-3 2-11-4", 8],
    fist: ["M-4 3h8", 21, "M-5-4-6-17", 9.4],
  };
  // 立體的手：每一種角度、大小都是分開算的（光從左上角來），所以先把轉和放大抵消，圖才是正的
  const num = (v) => String(v).replace(".", "_");
  function hand(x, y, turn, { s = 1, flip = false, kind = "open", cls = "" } = {}) {
    const img = part(`hand-${kind}${num(turn)}${flip ? "f" : ""}x${num(s)}`);
    if (img) return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${flip ? -s : s} ${s})"><g class="mv ${cls}"><g transform="scale(${flip ? -1 / s : 1 / s} ${1 / s}) rotate(${-turn})">${img}</g></g></g>`;
    const [a, aw, b, bw] = SHAPE[kind],
      ink = 7 / s;
    const more = kind === "fist" ? '<path class="l" d="M4-4.500h6M5 1h6.500M4 6.500h5.500"/>' : "";
    return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${flip ? -s : s} ${s})"><g class="mv ${cls}"><path class="o" d="${a}" stroke-width="${aw + ink}"/><path class="o" d="${b}" stroke-width="${bw + ink}"/><path class="i" d="${a}" stroke-width="${aw}"/><path class="i" d="${b}" stroke-width="${bw}"/>${more}</g></g>`;
  }
  const at = (x, y, s, cls, inner, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><g class="mv ${cls}">${inner}</g></g>`;
  const spark = (x, y, s, cls = "") => at(x, y, s, `tw ${cls}`, part("spark") || '<path class="k" d="M0-10c1.200 6.400 3.600 8.800 10 10-6.400 1.200-8.800 3.600-10 10-1.200-6.400-3.600-8.800-10-10 6.400-1.200 8.800-3.600 10-10Z"/>');
  const note = (x, y, s, cls = "") => at(x, y, s, `up ${cls}`, part("note") || '<path class="nl" d="M-4 8V-10L10-13V5"/><ellipse class="e" cx="-8" cy="8" rx="5" ry="4"/><ellipse class="e" cx="6" cy="5" rx="5" ry="4"/>');
  const heart = (x, y, s, cls) => at(x, y, s, cls, part("heart") || '<path class="h" d="M0 18C-34-4-22-30 0-14C22-30 34-4 0 18Z"/><path class="g" d="M-13-10q3-5 8-4"/>');
  // 彩球：一圈波浪
  const POM = (() => {
    const p = (t, r) => `${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`;
    let d = `M${p(0, 16)}`;
    for (let i = 0; i < 11; i++) d += `Q${p(((i + 0.5) / 11) * 6.283, 26)} ${p(((i + 1) / 11) * 6.283, 16)}`;
    return d + "Z";
  })();
  const pom = (x, y, cls) => at(x, y, 1, `pom ${cls}`, part(cls === "p2" ? "pom2" : "pom1") || `<path class="pf" d="${POM}"/><path class="l" d="M-8-9 0 0M9-8 0 0M10 7 0 0M-3 12 0 0M-12 3 0 0"/>`);
  const left = (cls = "l1") => hand(0, 72, -62, { cls });
  const right = (cls = "r1") => hand(140, 62, 62, { flip: true, cls });
  // 每一種動作：眼睛、嘴巴、手和東西
  const MOODS = {
    jump: { eyes: "arc", mouth: "grin", front: () => hand(4, 8, -28, { cls: "l1" }) + hand(134, 4, 28, { flip: true, cls: "r1" }) + spark(-14, 62, 0.9, "d1") + spark(154, 60, 1.1, "d2") + spark(70, -32, 0.8, "d3") },
    clap: { eyes: "arc", mouth: "grin", front: () => `<g class="mv claps">${part("claps") || '<path class="s" d="M37 84l-9-4M103 82l9-4M34 98H23M107 97h11"/>'}</g>` + hand(58, 101, 24, { kind: "mitt", s: 1.25, cls: "cl" }) + hand(82, 100, -24, { kind: "mitt", s: 1.25, flip: true, cls: "cr" }) },
    dance: { eyes: "arc", mouth: "smile", front: () => hand(-2, 70, -70, { cls: "l1" }) + hand(140, 44, 62, { flip: true, cls: "r1" }) + note(-16, 14, 1, "d1") + note(150, 2, 1.15, "d2") },
    wow: { eyes: "wide", mouth: "o", front: () => hand(22, 76, 24, { kind: "mitt", s: 1.2, cls: "l1" }) + hand(118, 73, -24, { kind: "mitt", s: 1.2, flip: true, cls: "r1" }) + `<g class="mv bang">${part("bang") || '<path d="M-2 4-14-10M-10 22-26 16M138 2 150-12M146 20 162 13"/>'}</g>` },
    heart: { eyes: "arc", mouth: "smile", front: () => heart(70, 94, 1.12, "bh") + hand(40, 100, 30, { kind: "mitt", s: 1.15, cls: "l1" }) + hand(101, 99, -30, { kind: "mitt", s: 1.15, flip: true, cls: "r1" }) + heart(-8, 8, 0.34, "up d1") + heart(150, 0, 0.44, "up d2") },
    flag: { eyes: "wink", mouth: "grin", front: () => left() + at(128, 60, 1, "flag", part("flag") || '<path class="pole" d="M0 14V-62"/><path class="cloth" d="M1.500-61C14-69 24-53 42-60V-27C24-20 14-36 1.500-28Z"/><text x="21.500" y="-36">讚</text>', 5) + hand(128, 64, 4, { kind: "mitt", s: 1.15, flip: true }) },
    horn: { eyes: "arc", mouth: "toot", puff: true, front: () => `<g transform="translate(75 62) rotate(12)"><g class="mv roll">${part("horn-roll") || '<path class="so" d="M12 0H74"/><path class="strip" d="M12 0H74"/><path class="dash" d="M12 0H74"/><path class="curl" d="M74 0a7 7 0 1 1-6 10"/>'}</g>${part("horn-cone") || '<path class="cone" d="M-1-3.500 14-7.500V7.500L-1 3.500Z"/>'}</g>` + hand(20, 88, -20, { cls: "l1" }) + hand(124, 24, 40, { flip: true, cls: "r1" }) + note(-16, 20, 0.9, "d1") },
    thumb: { eyes: "wink", mouth: "smile", front: () => hand(0, 82, -50, { cls: "l1" }) + hand(118, 82, 6, { kind: "fist", s: 1.75, cls: "th" }) + spark(150, 42, 0.9, "d2") },
    hat: { eyes: "open", mouth: "grin", bare: true, front: () => at(78, 8, 1, "hat", part("hat") || '<path class="hc" d="M-19 4 0-36 19 4Q0 10-19 4Z"/><circle class="w" cx="-3" cy="-17" r="3.200"/><circle class="w" cx="6" cy="-6" r="3"/><circle class="w" cx="-9" cy="-3" r="2.700"/><circle class="k" cx="0" cy="-37" r="6"/>', 8) + left() + right() + spark(-12, 14, 0.8, "d1") + spark(152, 14, 0.9, "d2") },
    pom: { eyes: "arc", mouth: "grin", front: () => pom(-2, 28, "p1") + pom(142, 66, "p2") + spark(-10, 80, 0.7, "d3") },
    // 送一張貼紙（喜歡的東西）
    gift: { eyes: "arc", mouth: "grin", front: (o) => at(70, 99, 0.92, "gift", part("sticker-" + (o.sticker || "star")) || `<circle class="gb" r="27"/><circle class="gc" r="22"/><g transform="translate(-15 -15) scale(1.25)" class="gi">${o.icon || ""}</g>`, -8) + hand(39, 106, 40, { kind: "mitt", s: 1.1, cls: "l1" }) + hand(101, 104, -40, { kind: "mitt", s: 1.1, flip: true, cls: "r1" }) + spark(150, 26, 0.9, "d2") },
    // 蓋一個章：讚、棒、優……
    seal: { eyes: "wink", mouth: "grin", front: (o) => left() + at(120, 84, 1, "seal", part(`seal-${(o.seal || "讚").codePointAt(0).toString(16)}`) || `<circle class="so1" r="27"/><circle class="so2" r="21"/><text y="9.500">${esc(o.seal || "讚")}</text>`, -12) + spark(-12, 20, 0.8, "d1") },
    // 連續答對：擊掌
    five: { eyes: "open", mouth: "grin", front: () => hand(0, 80, -50, { cls: "l1" }) + hand(127, 38, 12, { s: 2.2, flip: true, cls: "palm" }) },
    // 以前錯過、今天答對：抱一個
    hug: { eyes: "arc", mouth: "smile", front: () => hand(-16, 62, -80, { s: 1.15, cls: "l1" }) + hand(154, 56, 80, { s: 1.15, flip: true, cls: "r1" }) + heart(70, -22, 0.42, "up d3") },
  };
  // mood：哪一種動作；sticker：哪一張貼紙（js/art.js 的圖示名字）；seal：章上的字；wear：說說穿的（{ head: "cap" }）
  const MOUTHS = { grin: "mouth-grin", smile: "mouth-smile", o: "mouth-o", toot: "mouth-toot" };
  // 圖的裡面（切換平面、立體時只換裡面）
  function figureIn(mood, sticker = "", seal = "", worn = "") {
    const m = MOODS[mood] || MOODS.jump,
      o = { sticker, seal, icon: icon(sticker || "star").replace(/^<svg[^>]*>|<\/svg>$/g, "") },
      dress = m.bare || !worn || !L.Art || !L.Art.wearSVG ? "" : L.Art.wearSVG(Object.fromEntries(worn.split(",").map((id, i) => [i, id])));
    const body = part("body");
    const face = body
      ? `${body}${part(m.puff ? "cheeks-puff" : "cheeks")}<g class="jy-eyes">${part("eyes-" + m.eyes)}</g>${part(MOUTHS[m.mouth])}`
      : `${BODY}${cheeks(m.puff)}<g class="jy-eyes">${EYES[m.eyes]}</g>${MOUTH[m.mouth]}`;
    return `<g class="jy-all"><g class="jy-body">${face}${dress}</g>${m.front(o)}</g>`;
  }
  function figure(mood, o = {}) {
    const k = MOODS[mood] ? mood : "jump",
      arg = [k, o.sticker || "", o.seal || "", o.wear && L.Art && L.Art.wearList ? L.Art.wearList(o.wear) : ""];
    return `<svg class="jy jy-${k}" viewBox="-34 -48 212 174" aria-hidden="true" focusable="false" data-fig="j" data-arg="${esc(arg.join("|"))}">${figureIn(...arg)}</svg>`;
  }

  // ---------- 一則稱讚 ----------
  const still = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const sfx = (n, k) => L.Sfx && L.Sfx.play && L.Sfx.play(n, k);
  const icon = (n) => (L.Art ? L.Art.icon(n) : "");
  // 說什麼、現在是誰（小孩或大人、名字）：app.js 會接上。還沒接上的時候照小孩的一般說法
  let ask = (ctx) => L.Cheer.praise(ctx);
  let who = () => ({ name: "", tone: "kid" });
  const setup = (o) => {
    if (o && o.say) ask = o.say;
    if (o && o.who) who = o.who;
  };
  const say = (ctx = {}) => ask(ctx);
  const wear = () => (L.Art && L.Art.wearing ? L.Art.wearing() : null);
  // 誰出來：說說（正在做的動作）、小機器人
  function pic(c) {
    if (!c || c.art === "none") return "";
    if (c.art === "robot") return L.Art.robot(c.pose || "happy");
    return figure(c.mood, { sticker: c.sticker, seal: c.seal, wear: wear() });
  }
  // 旁邊飛出來的東西：星星、愛心、煙火圈、泡泡、彩虹（字跳舞的 wave 是字自己動）
  function fx(c) {
    const big = c.level >= 2;
    const n = { sparks: big ? 12 : 8, hearts: 6, rings: big ? 4 : 3, rise: big ? 10 : 8, rainbow: 1 }[c.style] || 0;
    if (!n) return "";
    return `<span class="ch-fx fx-${c.style}" aria-hidden="true">${(c.style === "hearts" ? `<i>${icon("heart")}</i>` : "<i></i>").repeat(n)}</span>`;
  }
  // 換行的規矩：數字和後面的量詞不拆開（「5 題」）；字一個一個跳的時候，標點跟著前面的字，不會自己跑到下一行的開頭
  const glue = (t) => String(t).replace(/(\d) (?=\p{Script=Han})/gu, "$1\u00a0");
  const bits = (t) => (glue(t).match(/[「『（]*(?:\d[\d,.]*\u00a0?)?(?:[A-Za-z][A-Za-z'’-]*|\S)?[，。！？、；：…」』）%]*\s?/gu) || []).filter(Boolean);
  // c：L.Cheer.praise 的結果。o.fresh：第一次畫（跳出來、跑動畫）；重畫的時候只有文字和擺好姿勢的圖。
  // 字一個一個跳的時候，跳的字是 CSS 畫的（螢幕閱讀器和複製文字只會拿到一次完整的話）
  function card(c, o = {}) {
    if (!c) return "";
    const fresh = o.fresh !== false,
      moving = fresh && !still(),
      art = c.art || "mascot",
      p = pic(c),
      out = moving ? fx(c) : "";
    let at = 0;
    const box = !p
      ? out
      : c.mood === "five" && art === "mascot"
        ? `<button type="button" class="ch-art ch-five" data-five aria-label="跟說說擊掌">${p}${out}</button>`
        : `<span class="ch-art" aria-hidden="true">${p}${out}</span>`;
    const chip = c.streak >= 2 ? `<span class="ch-streak${c.milestone ? " is-hot" : ""}">${icon("flame")}連對 ${c.streak}</span>` : "";
    const text =
      moving && c.style === "wave"
        ? `<strong class="ch-say is-wave"><span class="visually-hidden">${esc(c.text)}</span><span class="ch-wave" aria-hidden="true">${bits(c.text)
            .map((w) => `<span class="ch-w">${Array.from(w).map((ch) => `<span class="ch-ch" data-ch="${esc(ch)}" style="--i:${at++}"></span>`).join("")}</span>`)
            .join("")}</span></strong>`
        : `<strong class="ch-say">${esc(glue(c.text))}</strong>`;
    return `<div class="cheer lv-${c.level} art-${art} kd-${c.kind || "right"}${c.mood ? ` md-${c.mood}` : ""}${c.style ? ` st-${c.style}` : ""}${fresh ? " is-new" : ""}">${box}<p class="ch-text">${text}${chip}${c.note ? `<span class="ch-note">${esc(c.note)}</span>` : ""}${c.sub ? `<span class="ch-sub">${icon("sparkle")}${esc(c.sub)}</span>` : ""}</p></div>`;
  }

  // ---------- 紅筆：把答對的那一個圈起來、打勾 ----------
  // 幾格合起來的範圍（從 el 的左上角算起）
  function around(el, list) {
    const o = el.getBoundingClientRect(),
      r = list.map((x) => x.getBoundingClientRect());
    const left = Math.min(...r.map((x) => x.left)),
      top = Math.min(...r.map((x) => x.top));
    return { left: Math.round(left - o.left - el.clientLeft), top: Math.round(top - o.top - el.clientTop), width: Math.round(Math.max(...r.map((x) => x.right)) - left), height: Math.round(Math.max(...r.map((x) => x.bottom)) - top) };
  }
  // 每一次畫的都有一點不一樣，像真的用手圈的。fresh：剛答對，一筆一筆畫出來；不是的話直接是畫好的樣子
  const NS = "http://www.w3.org/2000/svg";
  function loop(w, h, rand = Math.random) {
    const turn = Math.PI * 2 + 0.42,
      from = -2.5 + rand() * 0.3,
      N = 46,
      n = 0.42, // 方方的圈：貼著選項的框
      a = rand() * 6,
      pts = [];
    for (let i = 0; i <= N; i++) {
      const t = from + (turn * i) / N,
        c = Math.cos(t),
        s = Math.sin(t),
        out = 4 + (i / N) * 5 + Math.sin(t * 2 + a) * 1.6 + Math.sin(t * 3 + a * 2) * 1.1;
      pts.push([w / 2 + Math.sign(c) * Math.abs(c) ** n * (w / 2 + out), h / 2 + Math.sign(s) * Math.abs(s) ** n * (h / 2 + out)]);
    }
    const f = (x) => x.toFixed(1);
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)],
        p1 = pts[i],
        p2 = pts[i + 1],
        p3 = pts[Math.min(pts.length - 1, i + 2)];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
    }
    return d;
  }
  // box：真正要圈的那一格（el 裡面的輸入框，可以好幾格一起圈）；沒給就是 el 自己
  function mark(el, o = {}) {
    if (!el || el.querySelector(":scope > .jy-pen")) return;
    const at = o.box ? around(el, [].concat(o.box)) : null;
    const w = at ? at.width : el.offsetWidth,
      h = at ? at.height : el.offsetHeight;
    if (!w || !h) return;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "jy-pen");
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    const x = w - 15, // 勾打在右上角，字在下面看得到
      y = -5;
    const lines = [loop(w, h), `M${x - 13} ${y + 1}Q${x - 6} ${y + 6} ${x - 2} ${y + 14}Q${x + 7} ${y - 11} ${x + 25} ${y - 24}`].slice(0, o.tick === false ? 1 : 2);
    for (const d of lines) {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    }
    if (el.ownerDocument.defaultView.getComputedStyle(el).position === "static") el.style.position = "relative";
    if (at) {
      Object.assign(svg.style, { left: `${at.left}px`, top: `${at.top}px` });
      svg.style.setProperty("width", `${w}px`, "important");
      svg.style.setProperty("height", `${h}px`, "important");
    }
    el.appendChild(svg);
    if (o.fresh === false || still()) return;
    let wait = 40;
    for (const p of svg.children) {
      const n = Math.ceil(p.getTotalLength()) + 2,
        ms = p === svg.firstChild ? 430 : 200;
      p.style.strokeDasharray = `${n} ${n}`;
      const a = p.animate([{ strokeDashoffset: n }, { strokeDashoffset: 0 }], { duration: ms, delay: wait, easing: p === svg.firstChild ? "cubic-bezier(.5,.1,.35,1)" : "ease-in", fill: "backwards" });
      a.onfinish = () => (p.style.strokeDasharray = "");
      wait += ms + 50;
    }
  }

  // 改了答案：圈擦掉
  const wipe = (el) => el && el.querySelectorAll(".jy-pen").forEach((x) => x.remove());

  // ---------- 從畫面邊邊探頭出來說一句，兩秒多就回去 ----------
  // 數學的小挑戰：題目在另一個網頁裡，稱讚的卡片放不進去
  function peek(c, host) {
    if (!c || !host) return;
    const old = host.querySelector(":scope > .jy-peek");
    if (old) old.remove();
    const el = document.createElement("div");
    el.className = "jy-peek is-new";
    el.setAttribute("aria-hidden", "true"); // 題目那邊已經說「答對了」
    el.innerHTML = `<span class="jy-peek-art">${pic(c)}</span><p><strong>${esc(c.text)}</strong>${c.note ? `<span>${esc(c.note)}</span>` : ""}</p>`;
    host.appendChild(el);
    setTimeout(() => el.classList.add("is-out"), 2500);
    setTimeout(() => el.remove(), 3000);
    return el;
  }

  // ---------- 一顆星星飛到上面的進度 ----------
  // from：答對的那一個；bar：進度條；old、now：進度條原來和現在的長度（%）。星星到了，進度才往前走
  function hop(from, bar, old, now) {
    const go = () => bar.style.setProperty("--value", now);
    if (!bar) return;
    if (!from || still() || !bar.animate) return go();
    const a = from.getBoundingClientRect(),
      b = bar.getBoundingClientRect();
    if (!a.width || b.bottom < 0) return go();
    bar.style.setProperty("--value", old);
    bar.classList.add("is-fed");
    const star = document.createElement("span");
    star.className = "jy-star";
    star.setAttribute("aria-hidden", "true");
    star.innerHTML = part("star5") ? `<svg viewBox="-16 -16 32 32">${part("star5")}</svg>` : '<svg viewBox="-16 -16 32 32"><path d="m0-14 4.300 8.800 9.700 1.400-7 6.800 1.700 9.600L0 8l-8.700 4.600L-7 3l-7-6.800 9.700-1.400Z"/></svg>';
    const x0 = Math.min(a.right - 30, a.left + a.width * 0.9),
      y0 = a.top + 6,
      x1 = b.left + (b.width * parseFloat(now)) / 100,
      y1 = b.top + b.height / 2;
    star.style.left = `${x1 - 14}px`;
    star.style.top = `${y1 - 14}px`;
    document.body.appendChild(star);
    const dx = x0 - x1,
      dy = y0 - y1,
      up = Math.min(-40, -Math.abs(dx) * 0.12);
    const path = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        k = 1 - t;
      path.push({ transform: `translate(${(dx * k).toFixed(1)}px, ${(dy * k + up * 4 * t * k).toFixed(1)}px) rotate(${Math.round(-300 * k)}deg) scale(${(0.7 + Math.sin(Math.PI * t) * 0.75 + t * 0.1).toFixed(2)})`, opacity: i ? 1 : 0 });
    }
    const run = star.animate(path, { duration: 620, delay: 420, easing: "cubic-bezier(.45,.05,.6,1)", fill: "backwards" });
    const end = () => {
      star.remove();
      if (!bar.isConnected) return;
      go();
      bar.classList.add("is-in");
      setTimeout(() => bar.classList.remove("is-fed", "is-in"), 700);
    };
    run.onfinish = end;
    run.oncancel = end;
  }

  // ---------- 彩色紙片：會飄、會轉、慢慢掉下來（大的慶祝用） ----------
  const PAPER = ["#f7c93c", "#e4483b", "#a9d0e4", "#7fb069", "#ef8a6f", "#fffdf8", "#c9b3e0"];
  // 立體的紙片：轉到正面亮一點、背面暗一點（k 是 1 到 -1），先算好每個顏色的五種深淺
  const TONES = {};
  function tone(hex, k) {
    const i = Math.round((k + 1) * 2);
    const list = (TONES[hex] =
      TONES[hex] ||
      [0.72, 0.84, 1, 1.05, 1.14].map((m) => {
        const c = [1, 3, 5].map((j) => Math.min(255, Math.round(parseInt(hex.slice(j, j + 2), 16) * m)));
        return `rgb(${c.join(",")})`;
      }));
    return list[i];
  }
  function confetti(o = {}) {
    if (still() || !document.body) return;
    const old = document.querySelector(".jy-paper");
    if (old) old.remove();
    const cv = document.createElement("canvas");
    cv.className = "jy-paper";
    cv.setAttribute("aria-hidden", "true");
    const W = g.innerWidth,
      H = g.innerHeight,
      dpr = Math.min(2, g.devicePixelRatio || 1);
    cv.width = W * dpr;
    cv.height = H * dpr;
    (o.host || document.body).appendChild(cv);
    const c = cv.getContext("2d");
    if (!c) return cv.remove();
    c.scale(dpr, dpr);
    // from：從哪裡噴出來 [x, y, 往哪邊（弧度）, 開多大]
    const from = o.from || [[W * 0.06, H * 0.92, -1.15, 0.5], [W * 0.94, H * 0.92, -1.99, 0.5]];
    const n = o.n || 130,
      R = Math.random,
      kick = Math.min(1.25, Math.max(0.72, H / 820)) * (o.kick || 1);
    const bits = Array.from({ length: n }, (_, i) => {
      const [x, y, dir, wide] = from[i % from.length],
        a = dir + (R() - 0.5) * wide * 2,
        v = (620 + R() * 760) * kick;
      return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 8 + R() * 9, h: 6 + R() * 9, r: R() * 6.3, vr: (R() - 0.5) * 9, f: R() * 6.3, vf: 5 + R() * 9, s: R() * 6.3, c: PAPER[(R() * PAPER.length) | 0], k: i % 9 === 0 ? 2 : i % 4 === 0 ? 1 : 0 };
    });
    const solid = Boolean(L.Look && L.Look.on());
    let t0 = 0,
      past = 0;
    const LIFE = o.life || 3400;
    const tick = (t) => {
      if (!cv.isConnected) return;
      if (!t0) t0 = past = t;
      const dt = Math.min(0.034, (t - past) / 1000),
        age = t - t0;
      past = t;
      c.clearRect(0, 0, W, H);
      c.globalAlpha = age > LIFE - 600 ? Math.max(0, (LIFE - age) / 600) : 1;
      for (const b of bits) {
        const drag = Math.exp(-(b.k === 2 ? 1.7 : 2.3) * dt);
        b.vx = b.vx * drag + Math.sin(age / 420 + b.s) * 34 * dt * 8;
        b.vy = b.vy * drag + 560 * dt;
        if (b.vy > 210) b.vy = 210;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.r += b.vr * dt;
        b.f += b.vf * dt;
        if (b.y > H + 30) continue;
        c.save();
        c.translate(b.x, b.y);
        c.rotate(b.r);
        c.scale(1, Math.cos(b.f));
        c.fillStyle = solid ? tone(b.c, Math.cos(b.f)) : b.c;
        c.strokeStyle = "#10302c";
        c.lineWidth = 1.6;
        c.beginPath();
        if (b.k === 1) c.arc(0, 0, b.w / 2, 0, 6.3);
        else if (b.k === 2) c.rect(-3, -b.h * 1.8, 6, b.h * 3.6);
        else c.rect(-b.w / 2, -b.h / 2, b.w, b.h);
        c.fill();
        if (!solid) c.stroke();
        c.restore();
      }
      if (age < LIFE) g.requestAnimationFrame(tick);
      else cv.remove();
    };
    g.requestAnimationFrame(tick);
  }

  // ---------- 跟說說擊掌：連對 5 題以上，他把手舉高 ----------
  const BOOM = "M0-46 9-24 30-37 24-14 48-9 27 4 40 24 16 19 13 44-3 25-20 41-21 17-45 20-29 2-47-13-23-15-27-38-7-25Z";
  const boom = (word, cls = "") => `<span class="jy-boom ${cls}" aria-hidden="true"><svg viewBox="-54 -54 108 108">${(word === "啪" && part("boom-pa")) || `<path d="${BOOM}"/><text y="8">${esc(word)}</text>`}</svg></span>`;
  const buzz = (ms) => {
    try {
      if (g.navigator && g.navigator.vibrate) g.navigator.vibrate(ms);
    } catch (_) {
      // 這台不會震動
    }
  };
  function slap(btn) {
    if (!btn || btn.classList.contains("is-hit")) return;
    btn.classList.add("is-hit");
    btn.setAttribute("aria-label", "擊掌了");
    sfx("slap");
    buzz(30);
    const box = btn.closest(".cheer");
    if (box) box.classList.add("is-hit");
    const old = btn.querySelector(".jy");
    if (old) old.outerHTML = figure("jump", { wear: wear() });
    btn.insertAdjacentHTML("beforeend", boom("啪"));
    if (still()) return;
    const r = btn.getBoundingClientRect();
    confetti({ n: 60, kick: 0.62, life: 2300, from: [[r.left + r.width * 0.72, r.top + r.height * 0.4, -1.57, 1.5]] });
  }
  if (typeof document !== "undefined") {
    document.addEventListener("click", (e) => {
      const b = e.target && e.target.closest ? e.target.closest("[data-five]") : null;
      if (b) slap(b);
    });
  }

  // ---------- 把畫面上的說說換成正在高興的說說（大圖版：身體的大小、位置不變，多了手和動作） ----------
  function swap(host, mood) {
    const m = host && host.querySelector(".mascot");
    if (!m) return;
    back(host);
    const b = document.createElement("i");
    b.className = "jy-over is-new";
    b.setAttribute("aria-hidden", "true");
    b.innerHTML = figure(mood, { wear: wear() });
    m.style.animation = "none"; // 正在跳出來的話，先量好原來的大小和位置
    const r = m.getBoundingClientRect(),
      h = host.getBoundingClientRect(),
      k = host.offsetWidth ? h.width / host.offsetWidth : 1,
      W = r.width / k;
    // 說說的圖是 150 × 130（左上角 -4、-10），高興的是 212 × 174（左上角 -34、-48）
    Object.assign(b.style, { width: `${(W * 212) / 150}px`, left: `${(r.left - h.left) / k - host.clientLeft - (W * 30) / 150}px`, top: `${(r.top - h.top) / k - host.clientTop - (W * 38) / 150}px` });
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    host.appendChild(b);
    m.style.visibility = "hidden";
  }
  function back(host) {
    const b = host && host.querySelector(":scope > .jy-over"),
      m = host && host.querySelector(".mascot");
    if (b) b.remove();
    if (m) m.style.visibility = "";
  }

  // ---------- 大的手（跟家人擊掌） ----------
  const PALM = "M-26 34C-34 10-33-6-26-16-8-26 14-26 27-14 34 0 32 20 24 36 14 48-14 48-26 34Z";
  const FINGERS = [["M-20-14-27-64", 19], ["M-4-20-6-78", 20], ["M12-18 16-70", 19], ["M25-8 39-48", 17], ["M-25 22C-40 14-48 4-59-5", 20]];
  // 圖的裡面：立體的兩隻手是分開算的（大人的那隻已經翻好面了，左右不用再翻）
  function bigHandIn(cls = "", color = "#fffdf8") {
    const img = cls === "is-flip" ? part("fam-big", -8) : part("fam-kid");
    if (img) return img;
    const line = (w, c) => FINGERS.map(([d, k]) => `<path d="${d}" stroke="${c}" stroke-width="${k + w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
    return `${line(9, "#10302c")}<path d="${PALM}" fill="${color}" stroke="#10302c" stroke-width="9" stroke-linejoin="round"/>${line(0, color)}<path d="${PALM}" fill="${color}"/><g class="bh-l"><path d="M-16 4C-6-6 8-8 22-2M-19 16C-6 8 8 10 17 22M-15 35C-12 24-14 18-21 9"/></g>`;
  }
  function bigHand(cls = "", color = "#fffdf8") {
    return `<svg class="bh ${cls}" viewBox="-78 -100 148 160" aria-hidden="true" focusable="false" data-fig="h" data-arg="${cls}|${color}">${bigHandIn(cls, color)}</svg>`;
  }
  const handIcon = () => `<svg class="icon jy-hi" viewBox="-78 -100 148 160" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${FINGERS.map(([d, k]) => `<path d="${d}" stroke-width="${k}"/>`).join("")}</g><path d="${PALM}" fill="currentColor"/></svg>`;

  // ---------- 值得高興的事（結果頁） ----------
  // list：L.Cheer.highlights 的結果；o：{ name 孩子的名字, tone, ask 大人可以問的問題（沒給就用第一件事的）, family：false 就沒有擊掌（睡前）, tall：放在窄的一欄, art：false 就不畫說說（同一頁已經有一個了） }
  let pending = null; // 「跟家人擊掌」要用的
  // 只先準備好（大圖版的結果頁有自己的樣子，只放一顆擊掌的按鈕）
  const ready = (list, o = {}) => (pending = { ...who(), ...o, list: list || [] });
  const isEn = (w) => /^[\x20-\x7e]+$/.test(w);
  const item = (x) => `<li>${x.word ? `<b${isEn(x.word) ? ' lang="en"' : ""}>${esc(x.word)}</b>` : ""}<span>${esc(x.text)}</span></li>`;
  function glad(list, o = {}) {
    ready(list, o);
    const some = pending.list.length > 0;
    const mood = some ? { fixed: "hug", again: "hug", mastered: "hat", left: "hat", gap: "wow", perfect: "horn", streak: "pom", finish: "heart", think: "heart", letters: "clap" }[pending.list[0].id] || "clap" : "clap";
    return `<section class="jy-glad${some ? "" : " is-plain"}${o.tall ? " is-tall" : ""}${o.art === false ? " no-art" : ""}${o.fresh === false ? "" : " is-new"}" aria-labelledby="jy-glad-h">${o.art === false ? "" : `<span class="jy-glad-art" aria-hidden="true">${figure(mood, { wear: wear() })}</span>`}<div class="jy-glad-in"><h2 id="jy-glad-h">${some ? "值得高興的事" : "做完了！"}</h2>${some ? `<ul>${pending.list.map(item).join("")}</ul>` : ""}${L.PalUI && L.PalUI.line ? L.PalUI.line(o.fresh !== false) : ""}</div>${o.family === false ? "" : `<button type="button" class="jy-fam" data-family>${handIcon()}<span>跟家人擊掌</span></button>`}</section>`;
  }

  // ---------- 跟家人擊掌：一人一隻手，同時拍在螢幕上 ----------
  // 兩邊都按著，或一前一後不到 0.7 秒，都算同時（整隻手拍上去，平板有時候會自己取消那個觸控，所以放開以後再等一下）。
  // 只有滑鼠的電腦：先按一邊、再按另一邊；鍵盤：一個人按 F，一個人按 J。
  const NEAR = 700,
    HOLD = 5000;
  function family(o = pending || who()) {
    if (typeof document === "undefined" || document.querySelector(".jf")) return;
    const before = document.activeElement;
    const kid = o.tone === "adult" ? "你" : o.name || "孩子";
    const list = (o.list || []).slice(0, 3);
    const first = list[0] || null;
    const q = o.ask || (first && first.ask) || "今天哪一題最難？你是怎麼想到的？";
    const mouse = Boolean(g.matchMedia && g.matchMedia("(hover: hover) and (pointer: fine)").matches);
    const box = document.createElement("div");
    box.className = "jf";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "跟家人擊掌");
    box.innerHTML =
      `<div class="jf-sides"><button type="button" class="jf-side is-kid" data-side="0" aria-label="${esc(kid)}的手"><i class="jf-wave" aria-hidden="true"></i><span class="jf-hand">${bigHand()}</span><b>${esc(kid)}的手</b></button><button type="button" class="jf-side is-big" data-side="1" aria-label="家人的手"><i class="jf-wave" aria-hidden="true"></i><span class="jf-hand">${bigHand("is-flip")}</span><b>家人的手</b></button><div class="jf-boom" aria-hidden="true"><svg viewBox="-54 -54 108 108">${part("fam-star") || `<path d="${BOOM}"/>`}</svg></div><div class="jf-word" aria-hidden="true"><svg viewBox="-60 -34 120 68">${part("fam-word") || '<text y="17">啪！</text>'}</svg></div></div>` +
      `<p class="jf-say" role="status"><strong>一人一隻手</strong><span>喊一、二、三，一起拍下去${mouse ? "<small>用鍵盤：一個人按 F，一個人按 J</small>" : ""}</span></p>` +
      `<section class="jf-note" aria-label="值得高興的事" hidden><div class="jf-paper"><h2 tabindex="-1">${list.length ? (o.tone === "adult" ? "值得高興的事" : `今天的${esc(kid)}`) : "擊掌成功！"}</h2>${list.length ? `<ul class="jf-list">${list.map(item).join("")}</ul>` : ""}${o.tone === "adult" ? "" : `<div class="jf-talk"><p><b>可以跟${esc(kid)}說</b><q>${esc(first ? `${first.tell}，我好高興！` : "我看到你一題一題做到最後，好高興！")}</q></p><p><b>可以問${esc(kid)}</b><q>${esc(q)}</q></p></div>`}<div class="actions center"><button type="button" class="big" data-jf-ok>好了</button><button type="button" class="secondary" data-jf-again>${handIcon()}再擊一次掌</button></div></div></section>` +
      `<button type="button" class="jf-x" aria-label="關掉">${icon("x")}</button>`;
    document.body.appendChild(box);
    document.documentElement.classList.add("has-jf");
    const sides = [...box.querySelectorAll(".jf-side")].map((el) => ({ el, on: 0, until: 0 }));
    const say = box.querySelector(".jf-say"),
      note = box.querySelector(".jf-note");
    let state = "wait";
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const ready = (x) => x.on > 0 || x.until > Date.now();
    const paint = () => {
      if (state !== "wait") return;
      sides.forEach((x, i) => {
        x.el.classList.toggle("is-down", ready(x));
        x.el.classList.toggle("is-call", !ready(x) && ready(sides[1 - i]));
      });
      const only = sides.findIndex((x, i) => ready(x) && !ready(sides[1 - i]));
      const text = only < 0 ? "一人一隻手" : only === 0 ? "家人的手，快來！" : `${kid}的手，快來！`;
      const st = say.querySelector("strong");
      if (st.textContent !== text) st.textContent = text;
    };
    const down = (i, hold = 0) => {
      if (state !== "wait") return;
      const x = sides[i];
      if (!ready(x)) sfx("pop");
      if (hold) x.until = Date.now() + hold;
      else x.on++;
      paint();
      if (ready(sides[1 - i])) hit();
      else if (hold) later(paint, hold + 30);
    };
    const up = (i) => {
      const x = sides[i];
      x.on = Math.max(0, x.on - 1);
      if (!x.on) x.until = Math.max(x.until, Date.now() + NEAR);
      later(paint, NEAR + 30);
    };
    const hit = () => {
      state = "hit";
      box.classList.add("is-hit");
      say.hidden = true;
      sfx("slap", 2);
      later(() => sfx("cheer"), 160);
      buzz([50, 40, 90]);
      if (!still()) {
        const W = g.innerWidth,
          H = g.innerHeight;
        confetti({ host: box, n: 190, life: 4200, kick: 1.05, from: [[W / 2, H * 0.52, -1.57, 1.3], [W / 2, H * 0.52, -0.5, 0.7], [W / 2, H * 0.52, -2.64, 0.7]] });
      }
      if (o.onHit) o.onHit();
      later(() => {
        state = "note";
        box.classList.add("is-note");
        note.hidden = false;
        note.querySelector("h2").focus({ preventScroll: true });
      }, still() ? 700 : 1350);
    };
    const again = () => {
      state = "wait";
      sides.forEach((x) => ((x.on = 0), (x.until = 0)));
      note.hidden = true;
      say.hidden = false;
      box.classList.remove("is-hit", "is-note");
      paint();
      sides[0].el.focus({ preventScroll: true });
    };
    const keys = { f: 0, j: 1 };
    const onKey = (e) => {
      if (e.key === "Escape") return e.preventDefault(), close();
      if (e.key === "Tab") {
        const all = [...box.querySelectorAll("button")].filter((b) => b.offsetParent !== null || b.getClientRects().length);
        const at = all.indexOf(document.activeElement);
        const to = e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : at === all.length - 1 ? 0 : at + 1;
        e.preventDefault();
        if (all[to]) all[to].focus();
        return;
      }
      const i = keys[String(e.key).toLowerCase()];
      if (i === undefined || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (state === "wait") e.preventDefault();
      down(i);
    };
    const offKey = (e) => {
      const i = keys[String(e.key).toLowerCase()];
      if (i !== undefined) up(i);
    };
    sides.forEach((x, i) => {
      const held = new Set();
      x.el.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse") return; // 滑鼠一次只能按一邊：放開也算（下面的 click）
        e.preventDefault();
        held.add(e.pointerId);
        down(i);
      });
      const off = (e) => held.delete(e.pointerId) && up(i);
      for (const t of ["pointerup", "pointercancel", "pointerleave"]) x.el.addEventListener(t, off);
      x.el.addEventListener("click", (e) => {
        if (e.pointerType === "touch" || e.pointerType === "pen") return;
        down(i, HOLD);
      });
      x.el.addEventListener("contextmenu", (e) => e.preventDefault());
    });
    function close() {
      timers.forEach(clearTimeout);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("keyup", offKey, true);
      g.removeEventListener("hashchange", close);
      document.documentElement.classList.remove("has-jf");
      box.remove();
      if (before && before.isConnected && before.focus) before.focus({ preventScroll: true });
      if (o.onClose) o.onClose();
    }
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("keyup", offKey, true);
    g.addEventListener("hashchange", close);
    box.querySelector(".jf-x").onclick = close;
    box.querySelector("[data-jf-ok]").onclick = close;
    box.querySelector("[data-jf-again]").onclick = again;
    sides[0].el.focus({ preventScroll: true });
    return { close };
  }
  if (typeof document !== "undefined")
    document.addEventListener("click", (e) => {
      if (e.target && e.target.closest && e.target.closest("[data-family]")) family();
    });

  L.Joy = { MOODS: Object.keys(MOODS), figure, figureIn, bigHandIn, setup, say, card, pic, mark, wipe, peek, hop, confetti, slap, swap, back, ready, glad, family, handIcon, still };
})(typeof window !== "undefined" ? window : globalThis);
