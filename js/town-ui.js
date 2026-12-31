(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 說說的小鎮：畫面（2026-12-23）。一條橫著走的長長的街，七區接在一起。
  // d：{ icon, E, sid, name, grade, tot, state(), mutate, go(hash), zh(text), en(text), quiet(), notice }
  if (typeof document === "undefined") {
    L.TownUI = {};
    return;
  }
  const A = L.TownArt,
    D = L.TownData,
    W = L.Town,
    P = L.TownPark;
  const { C, INK, PAPER, p, r, c, e, t, pic, range } = A;
  const H = D.H;
  let d = null,
    token = 0,
    live = null; // 正在看的那一頁：{ stop }
  const alive = (n) => () => n === token;
  const wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const still = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const sfx = (n, k) => L.Sfx && L.Sfx.play(n, k);
  const el = (html) => {
    const x = document.createElement("template");
    x.innerHTML = html.trim();
    return x.content.firstElementChild;
  };
  const n1 = (v) => Math.round(v * 10) / 10;
  const WX = () => (L.WeatherUI && L.WeatherUI.chip && L.Weather ? L.WeatherUI : null); // 天氣（js/weather-ui.js）
  // 固定的亂數：同一個東西每次都在同一個地方
  const rnd = (a) => {
    const x = Math.sin(a * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const DEFS = '<radialGradient id="tn-glow"><stop offset="0" stop-color="#ffe9a3" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9a3" stop-opacity="0"/></radialGradient><linearGradient id="tn-beam"><stop offset="0" stop-color="#ffedb0" stop-opacity=".9"/><stop offset="1" stop-color="#ffedb0" stop-opacity="0"/></linearGradient>';
  const HUES = ["red", "yellow", "pink", "purple", "orange", "blue"];

  // ---------- 廣場 ----------
  // 每一樣：{ x, y, on: 有沒有東西, art, name, say }；沒有紀錄的時候是鉛筆線
  const BUBBLE = "M38 12C70 6 100 6 116 14c14 8 16 44 8 58-8 14-34 18-62 18L40 108l4-20C24 86 12 76 10 58 8 34 16 16 38 12Z";
  const BOOKS = [C.red, C.sky, C.sun, C.leaf, C.plum, C.orange, C.water, C.pink];
  const SAY = {
    house: () => [`這是我的家！我什麼都還不懂，要靠${d.name}教我。`, null],
    tower: (x) => (x.books.length ? [`這裡有 ${x.books.length} 本書，是你讀懂的概念和讀完的故事書。最上面這本是「${x.books[x.books.length - 1].title}」。`, ["去書架", "student"]] : ["這是書塔。課程裡每讀懂一個概念，或讀完一本立體故事書，就多一本。", ["去書架", "student"]]),
    tree: (x) => (x.words.length ? [`這棵樹有 ${x.words.length} 片葉子，一片就是你答對過的一個單字${x.words.some((w) => w.ripe) ? "。熟練的字會結果子" : ""}。`, ["練單字", "vocab"]] : ["這棵樹會長單字。每答對一個單字，就長一片葉子。", ["練單字", "vocab"]]),
    tiles: (x) => (x.days ? [`你來學習了 ${x.days} 天，一天鋪一塊磚。沒來的日子，磚也不會不見。`, null] : ["這是廣場的地磚。來學習一天，就鋪一塊。", null]),
    flags: (x) => (x.chars.length ? [`旗子上是你會寫的字，一共 ${x.chars.length} 個。`, ["去寫字", "write"]] : ["這裡要掛旗子。會寫一個字，就掛上一面。", ["去寫字", "write"]]),
    kites: (x) => (x.kites.length ? [`天上有 ${x.kites.length} 個風箏：${x.kites.map((k) => k.name).join("、")}。動腦遊樂場玩過一種，就多一個。`, ["去動腦", "brain"]] : ["動腦遊樂場玩過一種遊戲，天上就多一個風箏。", ["去動腦", "brain"]]),
    train: (x) => (x.cars.length ? [`火車有 ${x.cars.length} 節車廂，一節就是數學實驗室做過的一個小挑戰。`, ["去數學實驗室", "mathlab"]] : ["數學實驗室每做一個單元的小挑戰，火車就多一節車廂。", ["去數學實驗室", "mathlab"]]),
    flowers: (x) => [`這些花是每日新字開的，做完一天開一朵，現在有 ${x.flowers} 朵。`, ["去自學", "daily"]],
  };
  function plazaThings(x) {
    const out = [];
    const add = (key, X, y, on, art, o = {}) => out.push({ key, x: X, y, on, art, ...o });
    add("flags", 610, 640, x.chars.length > 0, () => {
      const list = x.chars.slice(-24),
        n = Math.max(list.length, 8),
        rows = n > 12 ? 2 : 1;
      let s = A.post(-250, 420, 14) + A.post(250, 420, 14);
      for (let k = 0; k < rows; k++) {
        const y0 = -408 + k * 74,
          m = Math.min(12, n - k * 12);
        s += p(`M-250 ${y0}Q0 ${y0 + 66} 250 ${y0}`);
        for (let i = 0; i < m; i++) {
          const u = (i + 0.5) / m,
            X0 = -250 + 500 * u,
            Y0 = y0 + 66 * 2 * u * (1 - u),
            ch = list[k * 12 + i];
          s += `<g class="mv mv-swing${ch ? "" : " is-blank"}" style="transform-origin:${n1(X0)}px ${n1(Y0)}px;--i:${i}">${p(`M${n1(X0 - 19)} ${n1(Y0)}h38v34l-19 14l-19 -14Z`, ch ? BOOKS[(k * 12 + i) % 8] : PAPER)}${ch ? t(X0, Y0 + 28, ch, 26, [2].includes((k * 12 + i) % 8) ? INK : PAPER) : ""}</g>`;
        }
      }
      return s;
    });
    add("house", 236, 628, true, () => `<g class="tn-chim">${A.r(58, -322, 38, 80, C.brick, 4)}${A.r(50, -334, 54, 18, C.brick, 5)}</g>` + `<g transform="translate(-196 -286) scale(2.62)" stroke-width="1.95">${p(BUBBLE, PAPER)}${c(48, 40, 11, C.pale)}${p("M48 29v22M37 40h22")}${c(93, 39, 11, C.pale)}${p("M93 28v22M82 39h22")}${p("M59 89V70a11.5 11.5 0 0 1 23 0V89.4Z", C.brick)}${c(77, 76, 1.6, C.sun, 'stroke="none"')}${e(32, 58, 7, 4, "#f7c9b5", 'stroke="none"')}${e(109, 56, 7, 4, "#f7c9b5", 'stroke="none"')}</g>` + A.ni(`<g transform="translate(-196 -286) scale(2.62)" stroke-width="1.95">${c(48, 40, 11, "#ffd766")}${p("M48 29v22M37 40h22")}${c(93, 39, 11, "#ffd766")}${p("M93 28v22M82 39h22")}</g>`));
    add("tower", 612, 660, x.books.length > 0, () => {
      const list = x.books.slice(-42),
        n = Math.max(list.length, 7),
        cols = Math.ceil(n / 14),
        w = cols * 128 + 40;
      let s = r(-w / 2, -24, w, 24, C.oak, 6);
      for (let i = 0; i < n; i++) {
        const col = Math.floor(i / 14),
          row = i % 14,
          X0 = -w / 2 + 20 + col * 128 + (rnd(i) - 0.5) * 16,
          y = -24 - (row + 1) * 25,
          b = i < list.length;
        s += `<g class="${b ? "" : "is-blank"}">${r(X0 + 4, y, 112 + rnd(i + 9) * 12, 25, b ? BOOKS[i % 8] : PAPER, 4)}${p(`M${n1(X0 + 22)} ${y}v25M${n1(X0 + 34)} ${y}v25`, "", 'stroke-width="3.5"')}</g>`;
      }
      return s;
    });
    add("tiles", 1110, 822, x.days > 0, () => {
      let s = "";
      for (let i = 0; i < 100; i++) {
        const row = Math.floor(i / 25),
          col = i % 25,
          y = -96 + row * 24,
          w = 26 + row * 1.6,
          X0 = -12.5 * w + col * w + (row % 2 ? w / 2 : 0);
        s += `<path class="${i < x.days ? "" : "is-blank"}" d="M${n1(X0)} ${y}h${n1(w)}l-5 24h${n1(-w)}Z" fill="${i < x.days ? [C.peach, C.cream, C.mint, C.pale, C.lilac][(i * 7 + row) % 5] : PAPER}" stroke-width="3"/>`;
      }
      return s;
    });
    add("tree", 1110, 740, x.words.length > 0, () => {
      const list = x.words.slice(0, 260),
        n = list.length;
      let s = p("M-34 0q14 -60 6 -150q-4 -50 -70 -96M34 0q-14 -60 -6 -150q4 -60 66 -110M-28 -150q10 -70 0 -150M28 -150q-6 -60 24 -140", "") + p("M-36 0Q-12 -80 -22 -168L-88 -262L-66 -272L-10 -200L-14 -318H12L14 -204L74 -280L92 -266L24 -168Q12 -80 36 0Z", C.bark);
      s += `<g class="crown">${[[0, -400, 128], [-124, -350, 96], [124, -352, 98], [-64, -470, 92], [72, -468, 92], [0, -310, 96]].map(([X0, y, q]) => c(X0, y, q, n ? "#dbe8c4" : PAPER)).join("")}${n ? [[0, -400, 124], [-124, -350, 92], [124, -352, 94], [-64, -470, 88], [72, -468, 88], [0, -310, 92]].map(([X0, y, q]) => c(X0, y, q, "#dbe8c4", 'stroke="none"')).join("") : ""}</g>`;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996,
          q = Math.sqrt((i + 0.6) / Math.max(n, 70)),
          X0 = Math.cos(a) * q * 196,
          y = -392 + Math.sin(a) * q * 146;
        s += list[i].ripe ? `<g data-w="${i}">${c(X0, y, 11, C.red, 'stroke-width="3.5"')}${p(`M${n1(X0)} ${n1(y - 10)}q2 -8 8 -9`, "", 'stroke-width="3.5"')}</g>` : `<path data-w="${i}" d="M0 0q13 -15 30 0q-17 15 -30 0Z" transform="translate(${n1(X0)} ${n1(y)}) rotate(${Math.round(rnd(i) * 300)})" fill="${[C.leaf, "#7fb85a", "#a7cc6a", "#4c9a55"][i % 4]}" stroke-width="2.6"/>`;
      }
      return s;
    });
    add("train", 1448, 616, x.cars.length > 0, () => A.post(0, 150, 14) + r(-74, -214, 148, 76, C.sky, 10) + t(0, -163, "火車", 46, PAPER) + r(-108, -18, 216, 18, C.stone, 4));
    add("kites", 1660, 640, x.kites.length > 0, () => {
      const n = Math.max(x.kites.length, 4),
        at = [[-120, -430], [20, -500], [150, -400], [-30, -330], [90, -290], [-190, -310], [230, -510], [-240, -470], [250, -300], [-110, -240]];
      let s = p("M-26 0L0 -92L26 0M-14 -44h28", "", 'stroke-width="9"');
      for (let i = 0; i < n; i++) {
        const [X0, y] = at[i],
          b = i < x.kites.length;
        s += `<g class="mv mv-sway${b ? "" : " is-blank"}" style="transform-origin:0px -92px;--i:${i % 4}">${p(`M0 -92Q${X0 * 0.7} ${y * 0.4 - 60} ${X0} ${y + 44}`, "", 'stroke-width="2.5"')}${p(`M${X0} ${y - 46}L${X0 + 34} ${y}L${X0} ${y + 44}L${X0 - 34} ${y}Z`, b ? BOOKS[(i * 3) % 8] : PAPER)}${p(`M${X0} ${y - 46}V${y + 44}M${X0 - 34} ${y}h68`, "", 'stroke-width="3"')}${p(`M${X0} ${y + 44}q12 12 0 24t0 24`, "", `stroke="${b ? BOOKS[(i * 3 + 2) % 8] : "#c9c3ab"}" stroke-width="5"`)}</g>`;
      }
      return s;
    });
    return out;
  }
  // ---------- 一區 ----------
  // 地：先是紙的顏色；蓋得越多越綠。鐵軌在天際線上，路在最前面
  function groundHTML(pl, w, x) {
    const share = x.total ? x.done / x.total : 0;
    let s = `<rect class="tn-land" x="-3" y="505" width="${w + 3}" height="395"/><rect class="tn-green" x="-3" y="505" width="${w + 3}" height="395" style="opacity:${n1(share * share * 0.9 + (share === 1 ? 0.1 : 0))}"/>`;
    s += x.patches.map(([X0, y, q, id]) => `<ellipse class="tn-patch" data-p="${id}" cx="${n1(X0)}" cy="${n1(y - 6)}" rx="${q}" ry="${y > 720 ? 44 : 34}"/>`).join("");
    if (pl.river) s += `<path class="tn-water${x.built.has("c4-complex") ? "" : " is-dry"}" d="M${pl.river + 40} 507C${pl.river + 70} 600 ${pl.river - 70} 660 ${pl.river - 60} 760S${pl.river - 110} 850 ${pl.river - 110} 838H${pl.river + 110}C${pl.river + 100} 760 ${pl.river + 190} 640 ${pl.river + 150} 507Z"/>`;
    if (pl.sea) s += `<path class="tn-water${x.built.has("s5-sea") ? "" : " is-dry"}" d="M${pl.sea + 60} 507C${pl.sea + 10} 590 ${pl.sea + 130} 650 ${pl.sea + 90} 720S${pl.sea + 300} 780 ${pl.sea + 330} 838H${w}V507Z"/><path class="tn-wave" d="${[[2010, 580], [2270, 560], [2120, 640], [2330, 690], [2290, 800]].map(([a, b]) => `M${a + D.PAD} ${b}q12 -9 24 0t24 0t24 0`).join("")}"/>`;
    if (pl.g) s += `<path class="tn-path" d="M-30 505C-10 600 -66 700 -52 840H52C66 720 -4 620 30 505Z"/><path class="tn-line" d="M-30 505C-10 600 -66 700 -52 836M30 505C-4 620 66 720 52 836"/>`;
    s += `<path class="tn-line" d="M0 505H${w}"/><path class="tn-sleeper" d="M8 501H${w}"/><path class="tn-railline" d="M0 497H${w}M0 505H${w}"/>`;
    s += `<rect class="tn-road" x="-3" y="836" width="${w + 3}" height="64"/><path class="tn-line" d="M0 836H${w}"/><path class="tn-dash" d="M12 870H${w}"/>`;
    if (pl.id === "g1") s += `<g class="tn-zebra">${range(6).map((i) => `<path d="M${D.PAD + 908 + i * 34} 842h20l-8 52h-20Z"/>`).join("")}</g>`;
    return s;
  }
  // 路邊的燈：學過「讓燈泡亮起來」以後，晚上會亮
  const lampHTML = (x, on) => `<g class="tn-item tn-lamp${on ? "" : " is-empty"}" transform="translate(${x} 838)">${r(-5, -176, 10, 176, "#4a5a5a", 3)}${p("M-24 -170H24L15 -212H-15Z", on ? C.cream : PAPER)}${p("M-28 -170H28M0 -212v-12", "", 'stroke-width="7"')}${on ? A.glow(0, -186, 120) : ""}</g>`;
  const treeHTML = ([x, y, z], on, i) => `<g class="tn-item tn-tree${on ? "" : " is-empty"}" transform="translate(${x} ${y})">${pic(i % 3 === 1 ? "evergreen-tree" : "deciduous-tree", 0, 0, z)}</g>`;
  const FLOWER_AT = [-96, 88, -60, 54, -122, 118, -26, 24];
  const askSign = `<g class="tn-ask" aria-hidden="true"><g>${p("M0 -8L-13 -30H13Z", C.sun)}${r(-34, -96, 68, 68, C.sun, 20)}${t(0, -44, "?", 56)}</g></g>`;
  function itemHTML(id, w, o, st) {
    const u = L.Units.get(id);
    const on = st.built.has(id) && !st.hold.has(id);
    const zz = on && st.sleepy.has(id);
    const label = on ? `${w.name}，${u.t}${zz ? "，想睡覺了" : "，蓋好了"}` : `還沒蓋：${u.q}`;
    const n = on ? st.flowers(id) : 0;
    const bed = range(n).map((i) => pic(`#flower-${HUES[i % HUES.length]}`, FLOWER_AT[i], 16 + (i % 2) * 6, 40)).join("");
    return `<g class="tn-item tn-unit${on ? "" : " is-empty"}${zz ? " is-sleepy" : ""}" data-u="${id}" transform="translate(${w.x} ${w.y})" role="button" tabindex="0" aria-label="${d.E(label)}"><g class="art">${A.ART[id](o)}</g>${bed}${zz ? `<g class="zz" aria-hidden="true">${t(60, -196, "z", 34)}${t(84, -222, "z", 44)}${t(114, -254, "Z", 58)}</g>` : ""}${!on && st.wish === id ? askSign : ""}</g>`;
  }
  const placeHTML = (pl, st, o) => {
    const q = placeInner(pl, st, o);
    return `<svg class="tn-place" data-place="${pl.id}" viewBox="0 0 ${pl.width} ${H}" style="aspect-ratio:${pl.width}/${H}" role="group" aria-label="${q.label}">${q.html}</svg>`;
  };
  function placeInner(pl, st, o) {
    const w = pl.width;
    if (pl.id === "plaza") {
      const x = st.extras,
        things = plazaThings(x);
      const patches = things.filter((q) => q.on && q.key !== "tiles" && q.key !== "kites").map((q) => [q.x, q.y + 6, q.key === "house" ? 240 : q.key === "tree" ? 230 : q.key === "flags" ? 0 : 170, "x-" + q.key]);
      patches.push(...P.patches(x.friends));
      const bloom = range(Math.min(60, x.flowers)).map((i) => pic(`#flower-${HUES[i % HUES.length]}`, 70 + ((i * 263) % 1780), 834 - (i % 3) * 5, 44)).join("");
      return { label: "廣場", html: `${groundHTML(pl, w, { done: 0, total: 0, patches, built: st.built })}${treeHTML([404, 596, 128], true, 0)}${treeHTML([1300, 594, 118], x.words.length > 20, 1)}${[492, 772, 1540].map((x0) => lampHTML(x0, st.lit)).join("")}${things.map((q) => `<g class="tn-item tn-thing${q.on ? "" : " is-empty"}" data-x="${q.key}" transform="translate(${q.x} ${q.y})" role="button" tabindex="0" aria-label="${d.E(SAY[q.key](x)[0])}">${q.art()}</g>`).join("")}${P.friendsHTML(x.friends, d.tot, d.E, st.soon)}${bloom ? `<g class="tn-item tn-thing" data-x="flowers" role="button" tabindex="0" aria-label="${d.E(SAY.flowers(x)[0])}">${bloom}</g>` : ""}` };
    }
    const ids = Object.keys(pl.items),
      done = ids.filter((id) => st.built.has(id) && !st.hold.has(id));
    const patches = done.filter((id) => D.WHERE.get(id).y > 505).map((id) => { const q = D.WHERE.get(id); return [q.x, q.y + 6, 190, id]; });
    const back = ids.filter((id) => D.WHERE.get(id).y <= 505),
      rest = ids.filter((id) => D.WHERE.get(id).y > 505).sort((a, b) => D.WHERE.get(a).y - D.WHERE.get(b).y);
    const cut = rest.findIndex((id) => D.WHERE.get(id).y > 700);
    const trees = pl.trees.map((q, i) => ({ y: q[1], html: treeHTML(q, done.length >= Math.ceil(((i + 1) * ids.length) / (pl.trees.length + 1)), i) }));
    const one = (id) => itemHTML(id, D.WHERE.get(id), o, st);
    const far = trees.filter((q) => q.y < 700).map((q) => q.html).join(""),
      near = trees.filter((q) => q.y >= 700).map((q) => q.html).join("");
    // 天文臺蓋好以後，晚上看得到這個季節的星座
    const stars = pl.id === "g5" && done.includes("n5-star") ? skyMark(o.now) : "";
    return { label: `${pl.name}，${pl.sub}，蓋好 ${done.length} 樣，一共 ${ids.length} 樣`, html: `${stars}${back.map(one).join("")}${groundHTML(pl, w, { done: done.length, total: ids.length, patches, built: st.built })}${far}${rest.slice(0, cut).map(one).join("")}${pl.lamps.map((x0) => lampHTML(x0, st.lit)).join("")}${near}${rest.slice(cut).map(one).join("")}` };
  }
  // 冬天的獵戶座、夏天的天蠍座（春秋換成北斗七星）
  function skyMark(now) {
    const mo = now.getMonth() + 1;
    const S = mo >= 12 || mo <= 3 ? [[[0, 0], [92, 14], [40, 86], [56, 94], [72, 102], [18, 176], [112, 168]], "M0 0L40 86L18 176M92 14L72 102L112 168M40 86L56 94L72 102"] : mo >= 6 && mo <= 9 ? [[[0, 0], [14, 44], [4, 86], [58, 66], [88, 96], [104, 140], [108, 184], [148, 206], [186, 190]], "M0 0L58 66M14 44L58 66M4 86L58 66L88 96L104 140L108 184L148 206L186 190"] : [[[0, 0], [52, 18], [92, 44], [140, 58], [150, 106], [214, 118], [222, 66]], "M0 0L52 18L92 44L140 58L150 106L214 118L222 66L140 58"];
    return `<g class="tn-stars" transform="translate(500 90) scale(1.25)"><path d="${S[1]}"/>${S[0].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 === 0 ? 5.5 : 4}"/>`).join("")}</g>`;
  }
  // 遠山、雲、星星：走得比較慢
  function farHTML(w) {
    let s = "";
    for (let i = 0; i < Math.ceil(w / 330); i++) {
      const x = i * 330 + rnd(i) * 90 - 80,
        h = 90 + rnd(i + 40) * 120,
        q = 230 + rnd(i + 80) * 130;
      s += `<path class="m${i % 2}" d="M${n1(x - q)} 520Q${n1(x - q * 0.35)} ${n1(505 - h * 1.05)} ${n1(x)} ${n1(505 - h)}T${n1(x + q)} 520Z"/>`;
    }
    for (let i = 0; i < Math.ceil(w / 460); i++) {
      const x = i * 460 + rnd(i + 7) * 210,
        y = 70 + rnd(i + 17) * 170,
        z = 0.75 + rnd(i + 27) * 0.6;
      s += `<path class="cl" transform="translate(${n1(x)} ${n1(y)}) scale(${n1(z)})" d="M0 60a30 30 0 0 1 6 -59a44 44 0 0 1 82 -14a34 34 0 0 1 52 28a24 24 0 0 1 -4 45Z"/>`;
    }
    for (let i = 0; i < Math.ceil(w / 60); i++) s += `<circle class="st" cx="${n1(rnd(i + 3) * w)}" cy="${n1(rnd(i + 5) * 360 + 10)}" r="${n1(1.8 + rnd(i + 9) * 2.6)}"/>`;
    return `<svg class="tn-far" viewBox="0 0 ${w} ${H}" style="aspect-ratio:${w}/${H}" aria-hidden="true">${s}</svg>`;
  }
  // 太陽或月亮：月亮學過以後，才看得到今天真正的樣子
  function lightHTML(now, st) {
    const night = W.sky(now) === "night",
      k = W.moon(now);
    if (!night) return `<svg class="tn-sun" viewBox="-60 -60 120 120" aria-hidden="true"><g class="tn-item">${range(12).map((i) => `<path d="M0 -40v-12" transform="rotate(${i * 30})"/>`).join("")}${c(0, 0, 32, C.sun)}</g></svg>`;
    const real = st.built.has("n4-moon") || st.extras.friends.some((w) => w.id === "sky/moon");
    return `<svg class="tn-sun is-moon" viewBox="-60 -60 120 120" aria-hidden="true"><g class="tn-item${real ? "" : " is-empty"}">${c(0, 0, 42, real ? "#33566d" : PAPER)}${real ? p(A.moonShape(0, 0, 42, k), "#fdf0c0") : ""}</g></svg>`;
  }
  // 火車：車頭加上數學實驗室做過的單元
  function trainHTML(cars) {
    const w = 190 + cars.length * 150;
    return `<svg class="tn-train" viewBox="0 0 ${w} 130" style="aspect-ratio:${w}/130" aria-hidden="true"><g class="tn-item"><g transform="translate(${w - 96} 122)">${pic("locomotive", 0, 0, 150, 'transform="scale(-1 1)"')}</g>${cars.map((x, i) => `<g transform="translate(${w - 190 - (i + 1) * 150 + 10} 122)">${p("M130 -22h26", "", 'stroke-width="8"')}${r(0, -92, 134, 74, BOOKS[i % 8], 12)}${r(14, -78, 106, 32, PAPER, 6)}${t(67, -54, d.E(Array.from(x.short || x.title).slice(0, 4).join("")), 24)}${c(32, -12, 13, "#3a4a4a")}${c(102, -12, 13, "#3a4a4a")}</g>`).join("")}</g></svg>`;
  }

  // ---------- 這一頁要的資料 ----------
  function look(now, hold = new Set(), wish = null, soon = new Set()) {
    const s = d.state();
    const built = new Set(W.built(s, d.sid));
    const extras = W.extras(s, d.sid);
    return { built, hold, wish, soon, sleepy: new Set(W.sleepy(s, d.sid, now)), extras, lit: built.has("n4-circuit") && !hold.has("n4-circuit"), flowers: (id) => W.flowers(s, d.sid, id) };
  }
  // 廣場多寬：大圖版的字搬進來才需要右半邊
  const layout = (x) => {
    let x0 = 0;
    return D.PLACES.map((q) => {
      const width = q.id === "plaza" ? (x.friends.length || d.tot ? P.WIDTH : 1920) : q.w;
      const out = { ...q, width, x0 };
      x0 += width;
      return out;
    });
  };

  // ---------- 紙夥伴（js/pal-ui.js）：選過的孩子，他會跟在說說旁邊 ----------
  const PET = 118; // 離說說幾單位
  function petWho() {
    if (!L.Pal || !L.PalUI || !L.PalUI.fig) return null;
    const q = L.Pal.look(d.state(), d.sid);
    return q.pal ? { k: q.pal.k, c: q.pal.c, s: Math.min(q.step, q.seen || q.step), name: L.PalUI.nameOf(q.pal) } : null;
  }
  function petHTML() {
    const q = petWho();
    return q ? `<button type="button" class="tn-pal" aria-label="${d.E(q.name)}">${L.PalUI.fig(q, q.s, { live: 1, frame: "foot", solid: Boolean(L.Look && L.Look.get(d.sid) === "3d") })}</button>` : "";
  }

  // ---------- 整頁 ----------
  function page(root, deps, focus) {
    d = deps;
    if (live) live.stop();
    const n = ++token,
      on = alive(n);
    d.quiet();
    const now = new Date();
    const old = W.of(d.state(), d.sid);
    const fresh = W.fresh(d.state(), d.sid);
    const hold = new Set(fresh); // 還沒演給他看的，先畫成鉛筆線
    let st = look(now, hold);
    // 大圖版：上次來以後才聽懂的字，等一下一個一個搬進來
    const soon = d.tot ? st.extras.friends.slice(old.f).filter((w) => P.seats.has(w.id)) : [];
    st.soon = new Set(soon.map((w) => w.id));
    const places = layout(st.extras);
    const total = places.reduce((a, q) => a + q.width, 0);
    const o = { now, moon: W.moon(now), built: (id) => st.built.has(id) };
    const phase = W.sky(now);
    const gx = (id) => { const q = D.WHERE.get(id); return places.find((v) => v.id === q.place.id).x0 + q.x; };
    let wish = d.tot || !d.grade ? null : W.wish(d.state(), d.sid, d.grade, now);
    st.wish = wish;
    const landed = L.TownSky && L.TownSky.landed ? L.TownSky.landed() : ""; // 剛從天空降落
    root.innerHTML =
      `<section class="tn sky-${phase}${phase === "night" ? " is-night" : ""}" aria-label="${d.E(d.name)}的小鎮"><svg class="tn-defs" width="0" height="0" aria-hidden="true"><defs>${DEFS}</defs></svg>` +
      `<div class="tn-sky">${farHTML(Math.round(total * 0.36 + 2600))}${lightHTML(now, st)}</div>` +
      `<div class="tn-view" tabindex="-1"><div class="tn-world">${places.map((q) => placeHTML(q, st, o)).join("")}${trainHTML(st.extras.cars)}<div class="tn-buddy" aria-hidden="true"><i>${L.Art.mascot("hello")}</i>${WX() ? `<svg class="tn-umbs" viewBox="-4 -10 150 130">${WX().UMB}</svg>` : ""}</div>${petHTML()}</div></div>` +
      `<header class="tn-head">${d.tot ? `<a class="tt-home" href="#home" aria-label="回到大圖首頁">${d.icon("back")}</a>` : ""}<div><h1 tabindex="-1">${d.E(d.name)}的小鎮</h1><p class="tn-count"></p></div>${L.TownSky && L.TownSky.flyButton ? L.TownSky.flyButton() : ""}${WX() ? WX().chip({ tot: d.tot }) : ""}${L.TownGlass && L.Town3D && L.Town3D.can() ? L.TownGlass.button(d.tot) : ""}</header>` +
      `<button type="button" class="tn-go is-left" aria-label="往左走">${d.icon("back")}</button><button type="button" class="tn-go is-right" aria-label="往右走">${d.icon("arrow")}</button>` +
      `<nav class="tn-map" aria-label="小鎮的每一區">${places.map((q) => `<button type="button" data-to="${q.id}"><b>${q.g ? "一二三四五六"[q.g - 1] : d.icon("home")}</b><small>${q.g ? `<i></i>` : "廣場"}</small></button>`).join("")}</nav>` +
      `<div class="tn-panel" role="dialog" aria-label="說說" aria-live="polite" hidden></div>${landed ? L.TownSky.wipeHTML(true) : ""}</section>`;
    const box = root.querySelector(".tn"),
      view = root.querySelector(".tn-view"),
      world = root.querySelector(".tn-world"),
      far = root.querySelector(".tn-far"),
      buddy = root.querySelector(".tn-buddy"),
      pet = root.querySelector(".tn-pal"), // 紙夥伴（選過的孩子才有）
      panel = root.querySelector(".tn-panel"),
      map = Array.from(root.querySelectorAll(".tn-map button"));
    let k = 1; // 一單位是幾個像素
    const node = (id) => world.querySelector(`[data-u="${id}"]`);

    // ---------- 立體的畫面（js/town-3d.js） ----------
    // 選了立體、這台裝置也畫得出來才有。上面那些 SVG 還在：看不見，可是還是真的按鈕
    const wide = () => view.clientWidth >= 700;
    const G =
      L.Town3D && L.Town3D.can()
        ? L.Town3D.stage(box, view, {
            st: () => st,
            places,
            tot: d.tot,
            wear: L.Town3D.wear(),
            orb: wide() ? { span: [0.32, 0.87, 0.78, 0.92], size: 1 } : { span: [0.2, 0.82, 0.76, 0.85], size: 0.72 },
            thunder: () => sfx("thunder"),
            sky: (w) => hush(w),
            enter: (T, B) => {
              B.set(mood);
              B.stand(at, T.lib.depth(footing), true);
              const F0 = T.friend(L, petWho());
              if (F0) F0.stand(at + aside * PET, T.lib.depth(footing) + 8, true, aside);
            },
            after: () => ringAt(),
          })
        : null;
    const solid = () => (G ? G.T : null); // 現在畫的是立體的才有
    // 平面的小鎮：天空的顏色、雨、雪也跟著天氣（立體的畫不出來時也是用這個）
    let F = null;
    const flatWx = () => {
      if (F || !WX()) return;
      F = WX().flat(box, {
        page: true,
        thunder: () => sfx("thunder"),
        sky: (w) => hush(w),
        light: (date, night, w) => {
          const x = root.querySelector(".tn-sun"),
            y = el(lightHTML(date, st)),
            q = w.side * 0.5 + 0.5;
          y.style.cssText = `right:auto;left:${n1(wide() ? 34 + q * 50 : 10 + q * 66)}%;top:${n1((wide() ? 3 : 13) + (1 - Math.sin(q * Math.PI)) * 9)}%`;
          y.onclick = x.onclick;
          x.replaceWith(y);
          clear();
        },
      });
    };
    // 背景的聲音：下雨、打雷、晚上的蟲（小小聲，音效關掉就沒有）
    const hush = (w) => L.Sfx && L.Sfx.loop && L.Sfx.loop(w.storm > 0.3 ? "storm" : w.rain > 0.28 ? "rain" : w.phase === "night" && w.cloud < 0.5 && !w.rain ? "night" : w.wind > 0.55 ? "wind" : "");
    // 鏡頭：平常跟著捲動走；靠近一樣東西的時候（敲石膏）看 near
    let near = null; // { cx, k, up, eye, id }
    const usual = () => ({ cx: (view.scrollLeft + view.clientWidth / 2) / k, k, up, eye: 930 });
    const aim = () => {
      if (!G) return;
      const q = near || usual();
      G.look(q.cx, q.k, view.clientWidth, tall(), q.up, q.eye);
    };
    // 靠近的時候，畫面鋪到最下面（地圖收起來了）
    const tall = () => (near ? box.clientHeight : view.clientHeight);
    const full = () => ({ ...usual(), up: up + box.clientHeight - view.clientHeight }); // 鋪滿以後，看到的還是平常那個樣子
    // 慢慢靠過去；to 是空的就是慢慢回來
    const glide = (to, ms) =>
      new Promise((done) => {
        if (!near) {
          near = full();
          box.classList.add("is-near");
          view.inert = true; // 靠近看的時候，街上別的東西先不能按
          aim();
          L.Town3D.draw(); // 馬上畫：畫布變高了，不要閃一下
        }
        const a = near,
          t0 = performance.now();
        const step = (t) => {
          if (!on() || !solid()) return (near = null), done();
          const u = Math.max(0, Math.min(1, (t - t0) / ms)),
            z = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2,
            b = to || full(),
            mix = (x, y) => x + (y - x) * z,
            kk = a.k * Math.pow(b.k / a.k, z);
          near = u >= 1 && to ? to : { cx: mix(a.cx, b.cx), k: kk, up: mix(a.up / a.k, b.up / b.k) * kk, eye: mix(a.eye, b.eye) };
          aim();
          if (u < 1) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });
    // 說話的框、天氣蓋住下面的時候，街往上讓：平面的用 CSS 推（--lift），立體的是鏡頭往下看
    let up = 0,
      upTo = 0;
    function raise(v) {
      box.style.setProperty("--lift", v + "px");
      if (!G || v === upTo) return;
      upTo = v;
      const a = up,
        t0 = performance.now();
      const step = (t) => {
        if (upTo !== v || !on()) return;
        const u = still() ? 1 : Math.max(0, Math.min(1, (t - t0) / 420));
        up = a + (v - a) * (1 - Math.pow(1 - u, 3));
        aim();
        if (u < 1) requestAnimationFrame(step);
      };
      step(t0 + (still() ? 999 : 0));
    }
    // 一個 SVG 的按鈕 ↔ 立體的那一樣
    const keyOf = (x) => (!x ? "" : x.dataset.u || (x.dataset.x ? "x-" + x.dataset.x : x.dataset.f ? "f:" + x.dataset.f : ""));
    const nodeOf = (id) => (id.startsWith("x-") ? world.querySelector(`[data-x="${id.slice(2)}"]`) : id.startsWith("f:") ? world.querySelector(`[data-f="${id.slice(2)}"]`) : node(id));
    // 滑鼠、手指點在哪一樣上面
    const under = (q) => {
      const T = solid(),
        o = T.canvas.getBoundingClientRect();
      return T.hit(q.clientX - o.left, q.clientY - o.top);
    };
    // 用鍵盤走的人：框住現在這一樣
    const ring = el('<i class="tn-ring" aria-hidden="true" hidden></i>');
    let ringed = "";
    function ringAt() {
      const T = ringed && solid(),
        q = T && T.where(ringed);
      ring.hidden = !q;
      if (q) ring.style.cssText = `left:${n1(q.x - 10)}px;top:${n1(q.y - 10)}px;width:${n1(q.w + 20)}px;height:${n1(q.h + 20)}px`;
    }
    if (G) {
      view.before(ring);
      world.addEventListener("focusin", (q) => ((ringed = q.target.matches(":focus-visible") ? keyOf(q.target) : ""), G.wake()));
      world.addEventListener("focusout", () => ((ringed = ""), G.wake()));
      let over = 0;
      view.addEventListener("pointermove", (q) => {
        if (q.pointerType !== "mouse" || over || grab || !solid()) return;
        over = setTimeout(() => {
          over = 0;
          if (!solid() || grab) return;
          const h = under(q);
          world.style.cursor = h ? "pointer" : "";
          if (panel.hidden) (solid().pickOn(h && !/^x-(tiles|flowers|sun)$/.test(h.id) ? h.id : null), G.wake(60));
        }, 60);
      });
    }

    let at = 0,
      aside = -1, // 紙夥伴在說說的哪一邊
      footing = 832,
      mood = "hello"; // 說說站在哪裡、什麼表情

    // ---------- 鏡頭 ----------
    const size = () => {
      k = world.clientHeight / H;
      box.style.setProperty("--k", k);
      if (near && !near.id) near = full();
      else if (near && solid()) near = { ...solid().closeUp(near.id, view.clientWidth, tall(), k), id: near.id };
      aim();
    };
    let tick = 0;
    // 平面的：星座走到月亮那裡就先不畫（月亮前面不會有星星）
    const clear = () => {
      const s = world.querySelector(".tn-stars"),
        m = root.querySelector(".tn-sun.is-moon");
      if (!s) return;
      const a = s.getBoundingClientRect(),
        b = m && m.getBoundingClientRect();
      s.style.visibility = b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top ? "hidden" : "";
    };
    const scrolled = () => {
      tick = 0;
      const x = view.scrollLeft;
      aim();
      if (!solid()) (far.style.transform = `translate3d(${n1(-x * 0.36)}px,0,0)`), clear();
      const mid = (x + view.clientWidth / 2) / k;
      const here = places.find((q) => mid >= q.x0 && mid < q.x0 + q.width) || places[0];
      map.forEach((b) => b.setAttribute("aria-current", String(b.dataset.to === here.id)));
      box.classList.toggle("at-start", x < 8);
      box.classList.toggle("at-end", x > view.scrollWidth - view.clientWidth - 8);
    };
    view.addEventListener("scroll", () => { if (!tick) tick = requestAnimationFrame(scrolled); }, { passive: true });
    const seen = new ResizeObserver(() => { const mid = (view.scrollLeft + view.clientWidth / 2) / k; size(); view.scrollLeft = mid * k - view.clientWidth / 2; scrolled(); if (solid()) orbRoom(); });
    size();
    seen.observe(view);
    const look2 = (x, ms = 700) =>
      new Promise((done) => {
        const to = Math.max(0, Math.min(view.scrollWidth - view.clientWidth, x * k - view.clientWidth / 2)),
          from = view.scrollLeft,
          far2 = Math.abs(to - from);
        if (still() || far2 < 4 || !ms) {
          view.scrollLeft = to;
          return done();
        }
        const t0 = performance.now(),
          T = Math.min(1500, ms + far2 * 0.12);
        const step = (q) => {
          if (!on()) return done();
          const u = Math.max(0, Math.min(1, (q - t0) / T)),
            z = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
          view.scrollLeft = from + (to - from) * z;
          if (u < 1) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });
    // 滑鼠：滾輪和拖拉也能走
    view.addEventListener("wheel", (q) => { if (Math.abs(q.deltaY) > Math.abs(q.deltaX) && !q.ctrlKey) ((view.scrollLeft += q.deltaY), q.preventDefault()); }, { passive: false });
    let grab = null,
      moved = false;
    view.addEventListener("pointerdown", (q) => { moved = false; if (q.pointerType === "mouse" && q.button === 0) grab = { x: q.clientX, s: view.scrollLeft }; });
    g.addEventListener("pointermove", drag);
    g.addEventListener("pointerup", drop);
    function drag(q) {
      if (!grab) return;
      if (Math.abs(q.clientX - grab.x) > 6) moved = true;
      if (moved) view.scrollLeft = grab.s - (q.clientX - grab.x);
    }
    function drop() {
      grab = null;
      setTimeout(() => (moved = false), 0);
    }
    root.querySelector(".is-left").onclick = () => look2((view.scrollLeft + view.clientWidth * 0.5 - view.clientWidth * 0.8) / k, 420);
    root.querySelector(".is-right").onclick = () => look2((view.scrollLeft + view.clientWidth * 0.5 + view.clientWidth * 0.8) / k, 420);
    map.forEach((b) => (b.onclick = () => { shut(); sfx("tap"); const q = places.find((v) => v.id === b.dataset.to); look2(q.x0 + Math.min(q.width / 2, view.clientWidth / k / 2 - 20 + 0)); }));

    // ---------- 說說 ----------
    // side：紙夥伴站在說說的哪一邊（-1 左邊、1 右邊），不要擋住說說旁邊那樣東西
    function stand(x, y = 832, quick, side = -1) {
      footing = y;
      aside = side;
      if (solid()) {
        solid().guide().stand(x, solid().lib.depth(y), quick || still());
        if (pet && solid().pal) solid().pal.stand(x + side * PET, solid().lib.depth(y) + 8, quick || still(), side);
        G.wake(1800);
      }
      if (pet) {
        pet.style.left = n1((x + side * PET) * k) + "px";
        pet.style.bottom = n1((H - y - 6) * k) + "px";
        pet.firstElementChild.setAttribute("az", side < 0 ? -0.62 : 0.62); // 看著說說那一邊
        if (!quick && !still()) pet.firstElementChild.play("walk", { ms: 900, wait: 120 });
      }
      buddy.style.left = n1(x * k) + "px";
      buddy.style.bottom = n1((H - y) * k) + "px";
      buddy.classList.toggle("is-back", x < at);
      if (!quick && !still()) {
        buddy.classList.remove("is-hop");
        void buddy.offsetWidth;
        buddy.classList.add("is-hop");
      }
      at = x;
    }
    // 摸摸他：跳一下；接著再摸，就去看他長得多大了
    if (pet) {
      let last = 0;
      pet.onclick = () => {
        const t = performance.now(),
          p = solid() && solid().pal;
        if (t - last < 2600) return d.go("pal");
        last = t;
        sfx("boing");
        if (p) (p.play("hop"), p.play("wag"), G.wake(1600));
        else (pet.firstElementChild.play("hop"), pet.firstElementChild.play("wag"));
      };
    }
    const face = (how) => {
      mood = how;
      buddy.firstElementChild.innerHTML = L.Art.mascot(how);
      if (solid()) (solid().guide().set(how), G.wake(700));
    };
    const redo = () => stand(at, footing, true);
    // 卡片開在右邊的時候，那樣東西要走到卡片左邊那一塊的中間，才不會被蓋住一半：要多走幾單位（開在下面的是 0）
    const room = () => {
      if (d.tot) return 0;
      const was = panel.hidden;
      panel.hidden = false;
      const left = panel.offsetLeft;
      panel.hidden = was;
      return left > box.clientWidth * 0.4 ? (view.clientWidth - left) / 2 / k : 0;
    };
    // card：等一下會打開一張卡片
    const beside = (id, quick, card) => {
      const X = gx(id),
        w = D.WHERE.get(id),
        // 立體的有前後：站在後面那一排，會被前面那一排擋住臉，所以站在最前面。卡片開在下面會蓋住前面，才站到後面去
        back = w.y > 505 && w.y < 832 && (!G || (card && !room()));
      const right = X - 132 < 70;
      stand(right ? X + 132 : X - 132, back ? w.y + 20 : 832, quick, right ? 1 : -1);
    };
    new ResizeObserver(redo).observe(view);

    // ---------- 數字 ----------
    function counts() {
      const pr = W.progress(d.state(), d.sid),
        sum = pr.reduce((a, q) => a + q.done, 0) - hold.size,
        zz = [...st.sleepy].filter((id) => !hold.has(id)).length;
      root.querySelector(".tn-count").textContent = d.tot ? "" : sum ? `蓋好 ${sum} 樣${zz ? `，${zz} 樣想睡覺了` : ""}` : "";
      for (const q of pr) {
        const i = map.find((b) => b.dataset.to === q.id).querySelector("i");
        i.style.setProperty("--p", `${Math.round((q.done / q.n) * 100)}%`);
        i.parentElement.setAttribute("aria-label", `蓋好 ${q.done} 樣，一共 ${q.n} 樣`);
      }
    }

    // ---------- 說話的框 ----------
    let shown = null;
    function shut() {
      panel.hidden = true;
      box.classList.remove("has-panel");
      raise(0);
      if (shown) shown.classList.remove("is-pick");
      shown = null;
      if (solid()) (solid().pickOn(null), G.wake());
      if (G && footing < 832) stand(at); // 卡片關了，回到最前面
      d.quiet();
    }
    // y：東西的腳底（沒給就不用讓）。窄的畫面上，街往上推到剛好看得到那樣東西
    function open(html, mark, y) {
      if (shown) shown.classList.remove("is-pick");
      shown = mark || null;
      if (shown) shown.classList.add("is-pick");
      if (solid()) (solid().pickOn(keyOf(shown) || null), G.wake());
      panel.innerHTML = `<button type="button" class="tn-x" aria-label="關起來">${d.icon("x")}</button><div class="tn-say zy-on zy-btn">${html}</div>`;
      panel.hidden = false;
      const lift = () => {
        const low = y && panel.offsetLeft < box.clientWidth * 0.4;
        const need = low ? view.clientHeight - world.clientHeight + y * k + 18 - panel.offsetTop : 0;
        raise(Math.max(0, Math.min(need, world.clientHeight * 0.62)));
      };
      lift();
      requestAnimationFrame(() => !panel.hidden && lift()); // 標上注音以後會高一點
      box.classList.add("has-panel");
      panel.classList.remove("is-in", "is-quiz");
      void panel.offsetWidth;
      panel.classList.add("is-in");
      panel.querySelector(".tn-x").onclick = () => (sfx("tap"), shut());
      panel.querySelectorAll("[data-href]").forEach((b) => (b.onclick = () => (sfx("pop"), d.go(b.dataset.href))));
    }
    const speak = (text) => (/^[\x00-\x7F’“”…]+$/.test(text) ? d.en(text) : d.zh(text));
    const lineOf = (id) => {
      const q = D.WHERE.get(id).line;
      return typeof q === "function" ? q(o) : q;
    };
    // 動一動：每一樣東西都有自己的動法
    function play(id) {
      const x = node(id);
      if (!x) return;
      x.classList.remove("is-go");
      void x.getBoundingClientRect();
      x.classList.add("is-go");
      if (solid() && !still()) (solid().play(id), G.wake(3600));
      sfx(D.WHERE.get(id).sound);
      clearTimeout(x._t);
      x._t = setTimeout(() => x.classList.remove("is-go"), 3200);
    }

    // 蓋好的：說說說一句，再考一題
    async function visit(id, quiz) {
      const w = D.WHERE.get(id),
        u = L.Units.get(id),
        x = node(id),
        rec = L.Units.of(d.state(), d.sid).u[id];
      look2(gx(id) + room());
      beside(id, false, !d.tot);
      play(id);
      face("hello");
      if (d.tot) return void speak(lineOf(id));
      const mine = rec && rec.s ? rec.s : "";
      const zz = st.sleepy.has(id);
      open(`<h2>${d.E(w.name)}</h2><p class="tn-line"${L.Units.isEnglish(lineOf(id)) && !mine ? ' lang="en"' : ""}>${mine ? `<span>你教過我：</span>「${d.E(mine)}」` : L.Units.zyText(lineOf(id), u, d.E)}</p><div class="tn-quiz"></div>`, x, w.y);
      speak(mine ? `你教過我：${mine}` : lineOf(id));
      const slot = panel.querySelector(".tn-quiz");
      // 手機的畫面小：先讓他看那樣東西動一動，按了才出題
      if (box.clientWidth < 700 && box.clientHeight < 760) more(id, slot, u, zz);
      else if (quiz || zz || (W.of(d.state(), d.sid).w[id] || [])[3] !== W.dayKey(now)) ask(id, slot, zz);
      else more(id, slot, u);
    }
    function more(id, slot, u, zz) {
      slot.innerHTML = `<div class="tn-acts"><button type="button" class="tn-b" data-again>${zz ? "它想睡覺了，叫醒它" : "考我一題"}</button><button type="button" class="tn-b is-soft" data-href="unit/${id}">再讀一次「${d.E(u.t)}」</button></div>`;
      slot.querySelector("[data-again]").onclick = () => {
        sfx("pop");
        panel.classList.add("is-quiz"); // 畫面小：只留題目
        ask(id, slot, zz);
      };
      slot.querySelector("[data-href]").onclick = () => d.go("unit/" + id);
    }
    function ask(id, slot, zz) {
      const q = W.ask(d.state(), d.sid, id, now),
        u = L.Units.get(id);
      if (!q) return;
      let first = true;
      slot.innerHTML = `${zz ? `<p class="tn-kick">它想睡覺了，答對一題叫醒它。</p>` : ""}<p class="tn-q"><b>${L.Units.zyText(q.text, u, d.E)}</b><button type="button" class="tn-hear" aria-label="念題目">${d.icon("speaker")}</button></p><ul>${q.opts.map((x, i) => `<li><button type="button" class="tn-opt" data-i="${i}"${L.Units.isEnglish(x.text) ? ' lang="en"' : ""}>${L.Units.zyText(x.text, u, d.E)}</button></li>`).join("")}</ul><p class="tn-why" role="status" hidden></p>`;
      slot.querySelector(".tn-hear").onclick = () => d.zh(`${q.text}……${q.opts.map((x) => x.text).join("，")}`);
      const bs = Array.from(slot.querySelectorAll(".tn-opt")),
        why = slot.querySelector(".tn-why");
      // 一、二年級：先選（念給他聽），再確定（js/sure.js）
      const answer = (i, b) => {
        const ok = q.opts[i].ok;
        if (!ok) {
          first = false;
          b.classList.add("is-no");
          b.disabled = true;
          sfx("wrong");
          face("think");
          why.hidden = false;
          why.textContent = "不是這個，再想一想。";
          return;
        }
        if (sure) sure.off();
        bs.forEach((v) => (v.disabled = true));
        b.classList.add("is-yes");
        sfx("right", first ? 3 : 1);
        const res = d.mutate((s) => (L.Profiles && L.Profiles.markActive(s, d.sid), W.answer(s, d.sid, id, q.k, first, now)));
        why.hidden = false;
        why.innerHTML = `<b>${first ? "答對了！" : "對，就是這個。"}</b>${L.Units.zyPlain(q.why, d.E)}${res.bloom ? "<span>旁邊開了一朵花。</span>" : first ? "" : "<span>這一題明天再考你一次。</span>"}`;
        face(first ? "cheer" : "proud");
        st = look(now, hold, wish);
        redraw(id);
        if (first) play(id);
        counts();
        slot.append(el(`<div class="tn-acts"><button type="button" class="tn-b" data-ok>好</button></div>`));
        const okb = slot.querySelector("[data-ok]");
        okb.onclick = () => (sfx("tap"), shut());
        okb.focus({ preventScroll: true });
      };
      const sure = L.Sure ? L.Sure.wire(bs, { list: slot.querySelector("ul"), cls: "is-town", keep: true, commit: answer, say: (i) => q.opts[i].text.replace(/\{[^}]*\}/g, "") }) : null;
      if (!sure) bs.forEach((b, i) => (b.onclick = () => answer(i, b)));
    }
    // 重畫一樣東西（醒來了、多了一朵花、蓋好了）
    function redraw(id) {
      const x = node(id);
      if (!x) return null;
      const tmp = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      tmp.innerHTML = itemHTML(id, D.WHERE.get(id), o, st);
      const y = tmp.firstElementChild;
      x.replaceWith(y);
      hit(y);
      if (shown === x) ((shown = y), y.classList.add("is-pick"));
      if (solid()) {
        const on1 = st.built.has(id) && !st.hold.has(id);
        solid().refresh(id, { on: on1, sleepy: on1 && st.sleepy.has(id), flowers: on1 ? st.flowers(id) : 0 });
        solid().wish(st.wish);
        G.wake();
      }
      return y;
    }
    // 還沒蓋的：說說問這個單元的問題
    function vacant(id) {
      const u = L.Units.get(id),
        x = node(id);
      look2(gx(id) + room());
      beside(id, false, !d.tot);
      face("curious");
      sfx("tap");
      if (d.tot) return void d.zh("這裡還沒有顏色。等你長大一點，學會了再來教我。");
      const name = L.Units.SUBJECTS[u.s].name;
      open(`<p class="tn-kick">${L.Units.GRADE[u.g]}${name}，大約十分鐘</p><h2>${d.E(u.q)}</h2><p class="tn-line">我想把這裡蓋起來，可是我不懂。你學會了，回來教我好不好？</p><div class="tn-acts"><button type="button" class="tn-b is-main" data-href="unit/${id}">去學「${d.E(u.t)}」</button></div>`, x, D.WHERE.get(id).y);
      d.zh(`${u.q}我想把這裡蓋起來，可是我不懂。你學會了，回來教我好不好？`);
    }
    // 廣場的東西
    function thing(key, target) {
      const x = st.extras;
      if (key === "tree" && target && target.dataset.w !== undefined) {
        const w = x.words[Number(target.dataset.w)];
        sfx("pop");
        open(`<h2 class="tn-word" lang="en">${d.E(w.word)}</h2><p class="tn-line">${d.E(w.zh)}</p><div class="tn-acts"><button type="button" class="tn-b" data-hear>再聽一次</button><button type="button" class="tn-b is-soft" data-href="vocab">練單字</button></div>`, world.querySelector('[data-x="tree"]'), 640);
        panel.querySelector("[data-hear]").onclick = () => d.en(w.word);
        return void d.en(w.word);
      }
      const y = world.querySelector(`[data-x="${key}"]`);
      if (key === "train") ride();
      y.classList.remove("is-go");
      void y.getBoundingClientRect();
      y.classList.add("is-go");
      setTimeout(() => y.classList.remove("is-go"), 3000);
      if (solid() && !still()) (solid().play("x-" + key), G.wake(3400));
      sfx({ house: "wood", tower: "flip", tree: "pop", tiles: "tap", flags: "flip", kites: "flip", train: "train", flowers: "pop" }[key] || "tap");
      const [text, link] = SAY[key](x);
      // 走過去看（花和地磚鋪在整個廣場，不用走）
      const spot = { house: 236, tower: 612, flags: 610, tree: 1110, train: 1448, kites: 1660 }[key];
      if (spot && !(key === "train" && !x.cars.length && riding)) {
        look2(spot + room());
        stand(spot < 400 ? spot + 290 : spot - 190, box.clientWidth < 1000 ? 724 : 832);
      }
      if (d.tot) return void d.zh(text);
      open(`<p class="tn-line is-big">${d.E(text)}</p>${link ? `<div class="tn-acts"><button type="button" class="tn-b is-soft" data-href="${link[1]}">${link[0]}</button></div>` : ""}`, y, 720);
      d.zh(text);
    }
    async function friend(id, y) {
      const w = L.Tots.word(id);
      if (solid()) (solid().jelly("f:" + id, 1.4), G.wake(900));
      else if (L.TotsUI && L.TotsUI.jelly) L.TotsUI.jelly(y.firstElementChild, 1.2);
      sfx("pop");
      const [, line] = L.Tots.meet(w);
      await d.en(w.en);
      if (on() && line !== w.en) d.en(line);
    }

    const lightUp = () => (solid() && solid().lamps(true), world.querySelectorAll(".tn-lamp").forEach((x) => (x.outerHTML = lampHTML(Number(/translate\(([-\d.]+)/.exec(x.getAttribute("transform"))[1]), true))));
    // 腳下的地變綠、河裡海裡有水、整區越來越綠
    function paintGround(id) {
      const w = D.WHERE.get(id),
        place = world.querySelector(`[data-place="${w.place.id}"]`);
      if (!world.querySelector(`[data-p="${id}"]`) && w.y > 505) {
        const q = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
        for (const [a, b] of Object.entries({ class: "tn-patch is-new", "data-p": id, cx: w.x, cy: w.y, rx: 190, ry: w.y > 720 ? 44 : 34 })) q.setAttribute(a, b);
        place.querySelector(".tn-green").after(q);
      }
      if (id === "c4-complex" || id === "s5-sea") place.querySelectorAll(".tn-water").forEach((x) => x.classList.remove("is-dry"));
      const ids = Object.keys(w.place.items),
        share = ids.filter((x) => st.built.has(x) && !hold.has(x)).length / ids.length;
      place.querySelector(".tn-green").style.opacity = share * share * 0.9;
    }

    // ---------- 蓋起來：顏色從腳底長上來 ----------
    // 立體的、可以動的：不是上色，是把石膏敲開（js/town-knock.js）。回傳有沒有敲開
    async function knock(id) {
      const T = solid();
      if (!T || still() || !L.TownKnock || !T.knockable(id)) return false;
      const q = T.closeUp(id, view.clientWidth, box.clientHeight, k);
      T.guide().stand(q.x, q.z);
      T.makeWay(id);
      d.zh(knock.n++ ? "這個也乾了，敲三下！" : "你教會我了！石膏乾了，敲三下，把它敲開！");
      await glide({ ...q, id }, 1250);
      if (!on() || !solid()) return away(id), false;
      const ok = await L.TownKnock.run({ box, id, T: solid, mallet: q.m, wake: (ms) => G.wake(ms), on, sfx, zh: d.zh, hop: () => solid() && solid().guide().hop() });
      if (!ok && on()) away(id);
      return ok;
    }
    knock.n = 0;
    // 慢的電腦：東西還在一樣一樣擺出來。等這一樣站好了再敲，不然會敲到空的
    async function placed(id) {
      const t0 = performance.now(),
        up = () => { const q = solid().things && solid().things.get(id); return !solid().things || (q && !q.pop); };
      while (on() && solid() && !up() && performance.now() - t0 < 12000) (G.wake(300), await wait(80));
    }
    // 畫面下面那一塊是暗的嗎（字要用白的）：剛畫完馬上看
    const darkBelow = () => {
      if (!solid()) return false;
      L.Town3D.draw();
      const w = view.clientWidth,
        h = tall();
      return solid().bright(w * 0.2, h * 0.8, w * 0.8, h * 0.96) < 0.24;
    };
    // 鏡頭回到平常的樣子
    async function away(id) {
      view.inert = false;
      if (!near) return void box.classList.remove("is-near");
      if (solid()) (solid().makeWay(null), await glide(null, 1050));
      near = null;
      if (!on()) return;
      box.classList.remove("is-near");
      aim();
      if (solid()) L.Town3D.draw();
      beside(id);
      if (document.activeElement === document.body && node(id)) node(id).focus({ preventScroll: true }); // 用鍵盤的人，從剛剛那一樣接著走
    }
    async function build(id, quick) {
      const w = D.WHERE.get(id);
      let open = false; // 石膏已經敲開了
      if (!quick) {
        await look2(gx(id));
        if (!on()) return;
        beside(id);
        face("curious");
        await wait(quick ? 0 : 380);
        if (solid()) await placed(id);
        if (!on()) return;
        open = await knock(id);
        if (!on()) return;
      }
      if (!open) sfx("build");
      hold.delete(id);
      st = look(now, hold, wish);
      const before = node(id);
      if (!before) return;
      const tmp = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      tmp.innerHTML = itemHTML(id, w, o, st);
      const y = tmp.firstElementChild;
      before.after(y);
      paintGround(id);
      if (solid()) {
        solid().wish(st.wish);
        G.wake(2600);
        if (!open) await Promise.race([solid().grow(id, still() ? 0 : quick ? 0.66 : 1.5), wait(quick ? 1400 : 2600)]); // 換到別的分頁，畫面會停：不要一直等
      } else if (!still()) {
        const b = before.getBBox(),
          cid = "tnc" + Math.random().toString(36).slice(2, 7);
        const clip = document.createElementNS("http://www.w3.org/2000/svg", "clipPath");
        clip.id = cid;
        const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        rect.setAttribute("x", b.x - 60);
        rect.setAttribute("width", b.width + 120);
        clip.append(rect);
        y.append(clip);
        const art = y.querySelector(".art");
        art.setAttribute("clip-path", `url(#${cid})`);
        const T = quick ? 620 : 1000,
          t0 = performance.now(),
          bottom = b.y + b.height + 30,
          tall = b.height + 60;
        await new Promise((done) => {
          const step = (q) => {
            const u = Math.max(0, Math.min(1, (q - t0) / T)),
              z = 1 - Math.pow(1 - u, 2);
            rect.setAttribute("y", bottom - tall * z);
            rect.setAttribute("height", tall * z);
            if (u < 1 && on()) requestAnimationFrame(step);
            else done();
          };
          requestAnimationFrame(step);
        });
        art.removeAttribute("clip-path");
        clip.remove();
      }
      before.remove();
      if (!on()) return;
      hit(y);
      if (solid()) (solid().jelly(id, quick ? 0.6 : 1), G.wake(900));
      else if (L.TotsUI && L.TotsUI.jelly) L.TotsUI.jelly(y.querySelector(".art"), quick ? 0.5 : 0.9);
      if (id === "n4-circuit") lightUp();
      counts();
    }
    async function show(ids) {
      box.classList.add("is-busy");
      const many = ids.length > 3;
      if (many) {
        // 以前就讀過很多：前面的直接上色，最後八樣演給他看
        d.mutate((s) => W.settle(s, d.sid, ids, now));
        const old = ids.slice(0, -8);
        old.forEach((id) => hold.delete(id));
        st = look(now, hold, wish);
        for (const id of old) {
          redraw(id);
          paintGround(id);
          if (solid()) solid().grow(id, 0);
        }
        if (old.includes("n4-circuit")) lightUp();
        ids = ids.slice(-8);
        counts();
      }
      for (const [i, id] of ids.entries()) {
        if (!on()) return;
        // 很多的時候一樣一樣很快上色，最後一樣留給他敲
        if (many && (i < ids.length - 1 || !solid() || still())) {
          await look2(gx(id), 260);
          await build(id, true);
          await wait(120);
        } else {
          await build(id);
          if (!on()) return;
          d.mutate((s) => W.settle(s, d.sid, [id], now)); // 看過一樣記一樣，看到一半離開也不會重來
          face("cheer");
          sfx("done");
          if (solid()) solid().burst(id, 22);
          else if (L.TotsUI && L.TotsUI.burst) L.TotsUI.burst(node(id), 18);
          play(id);
          const rec = L.Units.of(d.state(), d.sid).u[id],
            name = D.WHERE.get(id).name,
            line = rec && rec.s ? `你教我的是：${rec.s}` : lineOf(id);
          const plate = near ? L.TownKnock.plate(box, d.E(name), L.Units.zyText(line, L.Units.get(id), d.E), darkBelow()) : null;
          await Promise.all([speak(`${name}蓋好了！`), wait(plate ? 1500 : 0)]);
          await Promise.all([speak(line), wait(plate ? Math.min(6000, 1400 + Array.from(line).length * 130) : 0)]);
          await wait(300);
          if (plate) plate.gone();
          if (near) await away(id);
        }
      }
      if (!on()) return;
      st = look(now, hold, wish);
      box.classList.remove("is-busy");
    }

    // ---------- 大圖版：新聽懂的字搬進來 ----------
    async function moveIn(list) {
      box.classList.add("is-busy");
      const slow = list.length <= 8;
      const spot = (w) => P.seats.get(w.id);
      for (const [i, w] of list.entries()) {
        if (!on()) return;
        // 太多了（第一次就懂很多字）：前面的一個一個來，後面的一起搬進來
        if (i === 40) {
          world.querySelectorAll(".tn-friend.is-soon").forEach((q) => (q.classList.remove("is-soon"), solid() && solid().arrive(q.dataset.f)));
          sfx("done");
          break;
        }
        const y = world.querySelector(`[data-f="${w.id}"]`);
        if (slow || i % 10 === 0) await look2(spot(w)[0], slow ? 500 : 300);
        if (!on() || !y) return;
        y.classList.remove("is-soon");
        sfx("pop");
        if (solid()) (solid().arrive(w.id), G.wake(900));
        else if (L.TotsUI && L.TotsUI.jelly) L.TotsUI.jelly(y.firstElementChild, 1.3);
        if (slow) {
          if (solid()) solid().burst("f:" + w.id, 14);
          else if (L.TotsUI && L.TotsUI.burst) L.TotsUI.burst(y, 12);
          await d.en(w.en);
          await wait(160);
        } else await wait(70);
      }
      if (!on()) return;
      d.mutate((s) => W.met(s, d.sid, st.extras.friends.length));
      st.soon = new Set();
      box.classList.remove("is-busy");
    }

    // ---------- 第一次來：說說的故事 ----------
    function story() {
      const lines = [`嗨，${d.name}！我是說說。這裡是我的小鎮，可是大部分的地方還沒有顏色。`, "因為我什麼都不懂，所以蓋不出來。", "你學會一樣，就教我一樣，我就把它蓋起來，塗上顏色！"];
      return new Promise((done) => {
        let i = 0;
        const next = () => {
          if (!on()) return done();
          if (i >= lines.length) {
            shut();
            return done();
          }
          face(["hello", "think", "cheer"][i]);
          open(`<p class="tn-line is-big">${d.E(lines[i])}</p><div class="tn-acts"><button type="button" class="tn-b is-main" data-next>${i < lines.length - 1 ? "然後呢？" : "好！"}</button></div>`, null, 846);
          panel.querySelector(".tn-x").onclick = () => ((i = lines.length), next());
          panel.querySelector("[data-next]").onclick = () => (sfx("pop"), i++, next());
          d.zh(lines[i]);
        };
        next();
      });
    }

    // 還不知道他幾年級：先問，選好就走到那一區
    function askGrade() {
      face("curious");
      open(`<h2>你現在幾年級？</h2><p class="tn-line">我想先蓋你那一區。</p><div class="tn-grades">${range(6).map((i) => `<button type="button" class="tn-b" data-g="${i + 1}">${"一二三四五六"[i]}</button>`).join("")}</div>`, null, 846);
      d.zh("你現在幾年級？我想先蓋你那一區。");
      panel.querySelectorAll("[data-g]").forEach((b) => {
        b.onclick = async () => {
          const q = Number(b.dataset.g);
          sfx("pop");
          d.mutate((s) => L.Units.setGrade(s, d.sid, q));
          d.grade = q;
          const old2 = wish;
          wish = W.wish(d.state(), d.sid, q, now);
          st = look(now, hold, wish);
          shut();
          if (old2) redraw(old2);
          if (wish) (redraw(wish), vacant(wish));
        };
      });
    }

    // ---------- 火車開過去 ----------
    let riding = false;
    async function ride() {
      const tr = world.querySelector(".tn-train");
      if (riding || still()) return;
      riding = true;
      sfx("train");
      if (solid()) {
        const cars = st.extras.cars.slice(0, 9).map((x) => Array.from(x.short || x.title).slice(0, 4).join("")),
          sec = Math.max(7, (view.clientWidth / k + cars.length * 150) / 300);
        solid().train(cars, sec);
        G.wake(sec * 1000);
        await wait(sec * 1000 + 300);
        riding = false;
        return;
      }
      const w = tr.getBoundingClientRect().width;
      const a = view.scrollLeft - w,
        b = view.scrollLeft + view.clientWidth + 40;
      tr.style.visibility = "visible";
      const run = tr.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], { duration: Math.max(6000, (b - a) * 5), easing: "linear" });
      await run.finished.catch(() => {});
      tr.style.visibility = "";
      riding = false;
    }

    // ---------- 點得到的範圍：線和線中間也算 ----------
    function hit(x, b = x.getBBox()) {
      const q = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      q.setAttribute("class", "hit");
      q.setAttribute("x", b.x);
      q.setAttribute("y", b.y);
      q.setAttribute("width", b.width);
      q.setAttribute("height", b.height);
      x.prepend(q);
    }
    // 天上的太陽和月亮：大圖版點了會念
    const orbSay = (root.querySelector(".tn-sun").onclick = () => {
      const w = L.Tots && L.Tots.word(phase === "night" ? "sky/moon" : "sky/sun");
      if (!w || !(d.tot || st.extras.friends.length)) return;
      sfx("pop");
      if (L.TotsUI && L.TotsUI.jelly) L.TotsUI.jelly(root.querySelector(".tn-sun > g"), 1);
      d.en(w.en);
    });
    // 先全部量好，再一起放：量一個、放一個，整張圖每次都要重排，打開小鎮會多等好幾秒
    Array.from(world.querySelectorAll(".tn-unit,.tn-friend,.tn-thing:not([data-x='tiles'])"), (x) => [x, x.getBBox()]).forEach(([x, b]) => hit(x, b));
    const act = (q) => {
      let x = q.target.closest("[data-u],[data-x],[data-f]"),
        leaf = q.target.closest("[data-w]");
      if (solid() && q.type === "click" && (q.clientX || q.clientY)) {
        const h = under(q);
        if (h && h.id === "x-sun") return void orbSay();
        x = h && nodeOf(h.id);
        leaf = h && h.leaf !== undefined ? { dataset: { w: String(h.leaf) } } : null;
      }
      if (!x) return shut();
      if (box.classList.contains("is-busy")) return;
      if (sheet) sheet.shut();
      if (x.dataset.f) return friend(x.dataset.f, x);
      if (x.dataset.x) return thing(x.dataset.x, leaf);
      const id = x.dataset.u;
      if (st.built.has(id) && !hold.has(id)) visit(id);
      else vacant(id);
    };
    world.addEventListener("click", (q) => !moved && act(q));
    world.addEventListener("keydown", (q) => (q.key === "Enter" || q.key === " ") && (q.preventDefault(), act(q)));
    const esc = (q) => q.key === "Escape" && (sheet ? sheet.shut() : !panel.hidden && shut());
    document.addEventListener("keydown", esc);
    live = {
      here: () => (map.find((b) => b.getAttribute("aria-current") === "true") || map[0]).dataset.to,
      stop() {
        seen.disconnect();
        g.removeEventListener("pointermove", drag);
        g.removeEventListener("pointerup", drop);
        document.removeEventListener("keydown", esc);
        if (G) G.stop();
        if (F) F.stop();
        if (sheet) sheet.shut();
        chipOff();
        if (L.Sfx && L.Sfx.loop) L.Sfx.loop("");
        live = null;
      },
    };

    // ---------- 今天的天氣 ----------
    let sheet = null;
    const chipOff = WX() ? WX().chipOn(box) : () => {};
    // 太陽、月亮走的那一段天空：不要躲在左上角的牌子後面
    const orbRoom = () => {
      const T = L.Town3D && L.Town3D.T,
        h = root.querySelector(".tn-head"),
        w = view.clientWidth;
      if (!G || !T || !w) return;
      const r = (h.offsetLeft + h.offsetWidth) / w,
        top = (h.offsetTop + h.offsetHeight) / Math.max(1, view.clientHeight);
      T.orbSpan = r < 0.66 ? [Math.max(0.3, r + 0.07), 0.91, 0.8, 0.92] : [0.16, 0.86, 0.88 - top - 0.03, 0.93 - top];
      if (T.wx) T.light();
    };
    function openWx() {
      if (sheet || !WX()) return;
      shut();
      real(); // 看的是今天真的天氣
      sheet = WX().open(box, {
        icon: d.icon,
        zh: d.zh,
        hold: (date) => (solid() ? G.hold(date) : F && F.hold(date)),
        close: () => {
          sheet = null;
          box.classList.remove("has-wx", "has-panel");
          raise(0);
          const c = box.querySelector("[data-wx-chip]");
          if (c) c.focus({ preventScroll: true });
        },
      });
      box.classList.add("has-wx");
      // 窄的畫面：街往上讓，看得到小鎮跟著變
      const low = sheet.el.offsetWidth > box.clientWidth * 0.8;
      if (low) {
        raise(Math.max(0, Math.min(sheet.el.offsetHeight - 14, world.clientHeight * 0.62)));
        box.classList.add("has-panel");
      }
      sheet.el.querySelector(".tn-x").focus({ preventScroll: true });
    }
    const wxChip = box.querySelector("[data-wx-chip]");
    if (wxChip)
      wxChip.onclick = () => {
        sfx("tap");
        if (d.tot) return void d.zh(WX().spoken());
        if (sheet) sheet.shut();
        else openWx();
      };

    // ---------- 起霧的窗戶：在上面寫字，天氣會變（js/town-glass.js） ----------
    let back = null; // 「換回今天的天氣」
    const real = () => {
      if (back) back.remove();
      back = null;
      if (G) G.pretend(null);
    };
    async function pane(auto) {
      if (!solid() || near) return;
      if (sheet) sheet.shut();
      shut();
      if (G.held) G.hold(null);
      d.quiet();
      near = full();
      box.classList.add("is-near", "is-glass");
      view.inert = true;
      aim();
      const c = await L.TownGlass.run({
        box, auto, on, sfx, zh: d.zh, E: d.E, icon: d.icon, tot: d.tot, wx: G.wx, T: solid, wake: (ms) => G.wake(ms), weather: (w) => G.pretend(w),
      });
      near = null;
      view.inert = false;
      if (!on()) return;
      box.classList.remove("is-near", "is-glass");
      aim();
      if (solid()) L.Town3D.draw();
      if (c) {
        // 寫出來的天氣留著，可以在裡面走一走；想換回來就按一下
        if (back) back.remove();
        back = el(`<button type="button" class="tn-b tg-back"><b>${c}</b><span>換回今天的天氣</span></button>`);
        back.onclick = () => (sfx("pop"), real());
        root.querySelector(".tn-head").append(back);
      }
      const b = box.querySelector("[data-glass]");
      if (b && !auto) b.focus({ preventScroll: true });
    }
    const glassB = box.querySelector("[data-glass]");
    if (glassB) glassB.onclick = () => (sfx("tap"), pane());

    // 起飛：穿過雲，從天空看整個小鎮
    const sky = root.querySelector("[data-sky]");
    if (sky)
      sky.onclick = async () => {
        sfx("page");
        shut();
        sky.disabled = true;
        L.TownSky.from = (map.find((b) => b.getAttribute("aria-current") === "true") || map[0]).dataset.to;
        await L.TownSky.shutClouds(box);
        if (on()) d.go("town/sky");
      };

    // ---------- 開場 ----------
    counts();
    const myPlace = places.find((q) => q.g === d.grade) || places[0];
    const zone = focus && !D.WHERE.has(focus) ? places.find((q) => q.id === focus) : null; // #town/g3：直接到那一區
    const start = zone ? zone.x0 + Math.min(zone.width / 2, 620) : focus && D.WHERE.has(focus) ? gx(focus) : fresh.length ? gx(fresh[0]) : !old.i || d.tot || !d.grade ? places[0].x0 + 700 : wish ? gx(wish) : myPlace.x0 + 600;
    const park = !zone && d.tot && (soon.length || old.i); // 大圖版：直接到字住的地方
    view.scrollLeft = (park ? (soon.length ? P.seats.get(soon[0].id)[0] : 2260) : start) * k - view.clientWidth / 2;
    if (park) stand(1810, 832, true);
    else if (zone) stand(start - 60, 832, true);
    else if (!old.i || d.tot || !d.grade) stand(box.clientWidth < 700 ? 640 : 470, 832, true);
    else if (focus && D.WHERE.has(focus)) beside(focus, true);
    else if (fresh.length) beside(fresh[0], true);
    else if (wish) beside(wish, true);
    else stand(start, 832, true);
    scrolled();
    if (G) {
      G.start();
      G.ready.then((ok) => (ok ? on() && orbRoom() : on() && flatWx()));
    } else flatWx();
    const wantWx = focus === "weather";
    if (wantWx) focus = "";
    (async () => {
      // 立體的要先出來，再開始演（太久就先演平面的）
      if (G) await Promise.race([G.ready, wait(2600)]);
      if (!on()) return;
      if (landed) {
        await L.TownSky.openClouds(box);
        if (!on()) return;
      }
      await wait(still() || landed ? 0 : 420);
      if (!on()) return;
      if (!old.i) {
        if (d.tot) {
          await d.zh(`嗨，${d.name}！這是我們的小鎮。你聽得懂的英文，都會搬來這裡住。`);
          if (!on()) return;
          d.mutate((s) => W.told(s, d.sid));
        } else {
          if (fresh.length) await look2(places[0].x0 + 700, 0);
          await story();
          if (!on()) return;
          d.mutate((s) => W.told(s, d.sid));
        }
      }
      if (soon.length) {
        await d.zh("有新朋友搬進來了！");
        if (!on()) return;
        await moveIn(soon);
        if (!on()) return;
      } else if (d.tot && !st.extras.friends.length) {
        // 還沒有人住：走過去看空房子，請他去聽一聽
        await look2(2196, 900);
        if (!on()) return;
        stand(1810);
        d.zh("這裡的房子都還空空的。去按耳朵那一格，聽懂一個字，它就會搬進來。");
      }
      // 真的下雨、起霧的日子：今天第一次來，窗戶是霧的
      if (!fresh.length && !soon.length && old.i && !focus && solid() && L.TownGlass && L.TownGlass.due(G.wx)) {
        await pane(true);
        if (!on()) return;
      }
      if (fresh.length) {
        if (!old.i && !d.tot) await d.zh("你已經學會的，我先蓋給你看！");
        await show(fresh);
        if (!on()) return;
      }
      if (st.extras.cars.length) ride();
      if (wantWx) return void openWx();
      if (focus && !fresh.length && D.WHERE.has(focus)) return void (st.built.has(focus) ? visit(focus) : vacant(focus));
      if (zone && !fresh.length) return;
      if (!d.tot && !d.grade && !focus) return void askGrade();
      if (!d.tot && wish && !focus) {
        if (!old.i || fresh.length) {
          await wait(500);
          if (!on()) return;
        }
        vacant(wish);
      }
    })();
  }
  let offHome = null; // 「今天」的頭圖和路
  const stop = () => {
    token++;
    if (offHome) offHome();
    offHome = null;
    if (live) live.stop();
  };

  // ---------- 「今天」最上面：整條街就是頭圖（2026-12-23） ----------
  // hello：招呼的字（日期、早安、換人）。說說站在想蓋的那塊地旁邊，把他想不通的問題說出來
  function hero(deps, hello) {
    d = deps;
    const now = new Date(),
      s = d.state(),
      wish = d.grade && !d.adult ? W.wish(s, d.sid, d.grade, now) : null,
      fresh = d.adult ? [] : W.fresh(s, d.sid),
      id = fresh[0] || wish || null,
      st = look(now, new Set(fresh), fresh.length ? null : wish),
      phase = W.sky(now),
      zz = st.sleepy.size,
      o = { now, moon: W.moon(now), built: (x) => st.built.has(x) };
    // 大人的「今天」只有廣場：樹上的葉子、書塔、地磚照大人自己的紀錄；右邊接一片草地，沒有年級的街區
    const EAST = 2600,
      places = layout(st.extras).slice(0, d.adult ? 1 : undefined),
      total = places[places.length - 1].x0 + places[places.length - 1].width + (d.adult ? EAST : 0),
      w = id ? D.WHERE.get(id) : { x: 1190, y: 740, place: D.PLACES[0] }, // 沒有想蓋的：在單字樹旁邊聊天
      home = places.find((q) => q.id === w.place.id),
      X = home.x0 + w.x,
      side = !id || (w.x < 330 && X < 600) ? 1 : -1, // 說說站在左邊；整條街的最左邊放不下、或是在單字樹旁邊（不要擋住樹），才站右邊
      gx = X + side * 196,
      gy = w.y > 505 ? Math.max(w.y + 8, 690) : 812,
      WEST = (g.innerWidth || 0) > 2000 ? 1040 : 620, // 廣場的左邊再往外畫一小段草地：招呼的字放在那裡的天空，房子和樹才不會擠在字後面
      lo = Math.max(-WEST, X - 2600),
      hi = Math.min(total, X + ((g.innerWidth || 0) > 2000 ? 2700 : 1900));
    heroNow = { st, places, tot: false, pose: fresh.length ? "cheer" : id ? "curious" : "hello" };
    // 遠山和雲：畫得比街寬，左右各多一點，動一動滑鼠才有遠近
    let far = "";
    for (let i = 0; i < Math.ceil((hi - lo + 1200) / 330); i++) {
      const x = lo - 500 + i * 330 + rnd(i) * 90,
        h = 90 + rnd(i + 40) * 120,
        q = 230 + rnd(i + 80) * 130;
      far += `<path class="m${i % 2}" d="M${n1(x - q)} 520Q${n1(x - q * 0.35)} ${n1(505 - h * 1.05)} ${n1(x)} ${n1(505 - h)}T${n1(x + q)} 520Z"/>`;
    }
    let sky = "";
    for (let i = 0; i < Math.ceil((hi - lo + 800) / 520); i++) sky += `<path class="cl" transform="translate(${n1(lo - 300 + i * 520 + rnd(i + 7) * 240)} ${n1(-70 + rnd(i + 17) * 290)}) scale(${n1(0.8 + rnd(i + 27) * 0.75)})" d="M0 60a30 30 0 0 1 6 -59a44 44 0 0 1 82 -14a34 34 0 0 1 52 28a24 24 0 0 1 -4 45Z"/>`;
    for (let i = 0; i < Math.ceil((hi - lo) / 46); i++) sky += `<circle class="st" cx="${n1(lo + rnd(i + 3) * (hi - lo))}" cy="${n1(rnd(i + 5) * 560 - 230)}" r="${n1(1.8 + rnd(i + 9) * 2.8)}"/>`;
    const guide = L.Art.mascot(fresh.length ? "cheer" : id ? "curious" : "hello").replace("<svg ", `<svg x="${n1(gx - 84)}" y="${n1(gy - 146)}" width="168" height="146" `) + (WX() ? `<svg x="${n1(gx - 84)}" y="${n1(gy - 146)}" width="168" height="146" viewBox="-4 -10 150 130" overflow="visible">${WX().UMB}</svg>` : "");
    // 日期旁邊的天氣：點了走進小鎮，看今天一整天
    if (WX()) hello = hello.replace(/<p class="today-date">[^<]*<\/p>/, (x) => `<div class="th-top">${x}${WX().chip({ href: "#town/weather" })}</div>`);
    const street = places
      .filter((q) => q.x0 < hi && q.x0 + q.width > lo)
      .map((q) => `<g transform="translate(${q.x0} 0)">${placeInner(q, st, o).html}</g>`)
      .join("")
      .replace(/ role="button" tabindex="0"/g, "")
      .replace(/ aria-label="[^"]*"/g, "");
    const west = lo < 0 ? `<g transform="translate(${-WEST} 0)">${groundHTML(places[0], WEST, { done: 0, total: 0, patches: [], built: st.built })}${[[-100, 594, 112], [-406, 592, 104, 1], [-524, 600, 136], [-760, 596, 120], [-900, 592, 100, 1]].filter(([x]) => x > -WEST).map(([x, y, z, i]) => treeHTML([x + WEST, y, z], true, i || 0)).join("")}</g>` : "";
    const east = d.adult ? `<g transform="translate(${places[0].width} 0)">${groundHTML(places[0], EAST, { done: 0, total: 0, patches: [], built: st.built })}${[[180, 598, 128], [330, 592, 104, 1], [640, 600, 146], [930, 594, 112, 1], [1060, 596, 122], [1420, 600, 138], [1760, 592, 108, 1]].map(([x, y, z, i]) => treeHTML([x, y, z], true, i || 0)).join("")}</g>` : "";
    const u = !fresh.length && wish ? L.Units.get(wish) : null;
    const words = st.extras.words.length;
    const [line, act, href] = d.adult
      ? words
        ? [`你學會的 ${words} 個字，都長在這棵樹上。`, ...(L.Daily && L.Daily.learner(s, d.sid) ? ["看單字地圖", "daily/map"] : ["去看單字本", "vocab"])]
        : ["每學會一個字，這棵樹就長一片葉子。", "學今天的新字", "daily"]
      : fresh.length
      ? L.TownKnock && L.TownKnock.can() && fresh.length < 4
        ? [fresh.length > 1 ? `有 ${fresh.length} 樣東西的石膏乾了，可以敲開了！` : `「${w.name}」的石膏乾了，可以敲開了！`, fresh.length > 1 ? "去敲開它們" : "去敲開它", "town"]
        : [`「${w.name}」可以蓋起來了！`, "去看它蓋起來", "town"]
      : u
        ? [u.q, `去學「${u.t}」`, `unit/${wish}`]
        : !d.grade
          ? ["這是我的小鎮。大部分的地方還沒有顏色，你可以教我嗎？", "帶我逛一逛", "town"]
          : zz
            ? [`有 ${zz} 樣東西想睡覺了。`, "去叫醒它們", "town"]
            : ["這一區都蓋好了！", "從天空看看", "town/sky"];
    return (
      `<section class="tn th sky-${phase}${phase === "night" ? " is-night" : ""}" data-x="${n1(X)}" data-gx="${n1(gx)}" data-gy="${n1(gy)}" data-wy="${n1(w.y)}" data-lo="${n1(lo)}" data-hi="${n1(hi)}"${id ? " data-plot" : ""}><svg class="tn-defs" width="0" height="0" aria-hidden="true"><defs>${DEFS}</defs></svg>` +
      `<div class="th-light">${lightHTML(now, st)}</div>` +
      `<svg class="th-world tn-place" aria-hidden="true"><g class="th-sky">${sky}</g><g class="th-far">${far}</g><g class="th-street">${west}${east}${street}<g class="th-train">${st.extras.cars.length ? trainInner(st.extras.cars) : ""}</g><g class="th-guide">${guide}</g></g></svg>` +
      `<div class="th-hello">${hello}</div>` +
      `<a class="th-say" href="#${href}"><b class="zy-on" data-read>${d.E(line)}</b><i>${d.E(act)}${d.icon("arrow")}</i></a>` +
      // 路口的牌子：上面一塊「開始今天」（還沒走完的時候），下面一塊走進小鎮
      (d.start || !d.adult
        ? `<div class="th-post${d.start ? " has-start" : ""}">${d.start ? `<button type="button" class="th-start" data-today-go><b>${d.E(d.start.text)}</b><small>${d.E(d.start.note)}</small>${d.icon("arrow")}</button>` : ""}${d.adult ? "" : `<a class="sk-btn th-go" href="#town"><span>走進小鎮</span>${d.icon("arrow")}</a>`}</div>`
        : "") +
      `</section>`
    );
  }
  let heroNow = null; // 立體的頭圖要用的：{ st, places, pose }
  // 火車放進頭圖裡：和街上的一樣，畫在天際線的鐵軌上
  function trainInner(cars) {
    const list = cars.slice(0, 9),
      w0 = 190 + list.length * 150;
    return `<g class="tn-item" data-w="${w0}"><g transform="translate(${w0 - 96} 0)">${pic("locomotive", 0, 0, 150, 'transform="scale(-1 1)"')}</g>${list.map((_, i) => `<g transform="translate(${w0 - 190 - (i + 1) * 150 + 10} 0)">${p("M130 -22h26", "", 'stroke-width="8"')}${r(0, -92, 134, 74, BOOKS[i % 8], 12)}${r(14, -78, 106, 32, PAPER, 6)}${c(32, -14, 15, C.dark)}${c(102, -14, 15, C.dark)}</g>`).join("")}</g>`;
  }
  // 排好、接上手：視窗多大就看多寬，滑鼠動一動有遠近，點街上的東西就走過去
  function heroOn(root) {
    const box = root.querySelector(".th");
    if (!box) return () => {};
    const world = box.querySelector(".th-world"),
      say = box.querySelector(".th-say"),
      light = box.querySelector(".tn-sun"),
      far = box.querySelector(".th-far"),
      sky = box.querySelector(".th-sky"),
      train = box.querySelector(".th-train"),
      num = (k) => Number(box.dataset[k]);
    const X = num("x"),
      gx = num("gx"),
      gy = num("gy"),
      lo = num("lo"),
      hi = num("hi"),
      side = gx < X ? -1 : 1; // 說說在那塊地的左邊還是右邊
    const clouds = Array.from(sky.querySelectorAll(".cl")).map((x) => [x, Number(x.getAttribute("transform").match(/-?[\d.]+/)[0])]),
      hello = box.querySelector(".th-hello");
    let view = { x: 0, y: 0, k: 1 };
    // 立體的畫面：和小鎮頁同一個畫布、同一條街
    const H3 = heroNow,
      foot3 = 832; // 立體的說說站在最前面，才不會被前面那一排擋住臉
    let G = null,
      push = 0, // 滑鼠帶著鏡頭左右走一點點
      look = 0,
      veil = null;
    const aim = () => G && view.k && G.look(view.x + box.clientWidth / 2 / view.k + push, view.k, box.clientWidth, box.clientHeight);
    const cover = () => G && G.T && (G.T.veil(veil), G.wake());
    if (L.Town3D && L.Town3D.can() && H3)
      G = L.Town3D.stage(box, world, {
        st: () => H3.st,
        places: H3.places,
        tot: H3.tot,
        wear: L.Town3D.wear(),
        orb: { span: [0.6, 0.86, 0.85, 0.96], size: 1 },
        sky: () => (look = performance.now() + 200),
        // 畫面暗的時候（傍晚、打雷），招呼的字換成淺的：量字後面真的有多亮
        after: () => {
          const t = performance.now();
          if (t < look || !L.Town3D.T) return;
          look = t + 5000;
          const y = L.Town3D.T.bright(hello.offsetLeft, hello.offsetTop, hello.offsetLeft + hello.offsetWidth, hello.offsetTop + hello.offsetHeight),
            dim = box.classList.contains("is-dim");
          if (dim ? y > 0.25 : y < 0.21) box.classList.toggle("is-dim", !dim);
        },
        enter: (T, B) => {
          look = 0;
          B.set(H3.pose);
          B.stand(gx, T.lib.depth(foot3), true);
          orb();
          T.veil(veil);
        },
      });
    // 太陽畫在平面那一顆的位置（字和按鈕已經讓好了）
    const orb = () => {
      const T = G && L.Town3D.T;
      if (!T) return;
      const a = light.getBoundingClientRect(),
        b = box.getBoundingClientRect();
      T.orbFix = [(a.left + a.width / 2 - b.left) / b.width, 1 - (a.top + a.height / 2 - b.top) / b.height];
      T.orbSize = a.width / 119;
      if (T.wx) T.light();
    };
    const fit = () => {
      const w = box.clientWidth,
        h = box.clientHeight,
        phone = w < 700;
      if (!w || !h) return;
      const k = phone ? 0.45 : h < 380 ? 0.36 : Math.max(0.5, Math.min(0.7, h * 0.00098)),
        vw = w / k,
        vh = h / k,
        x = Math.max(lo, Math.min(hi - vw, (side > 0 ? gx + 60 : X) - vw * (phone ? 0.825 : w < 1100 ? 0.79 : 0.73)));
      view = { x, y: 900 - vh, k };
      world.setAttribute("viewBox", `${n1(x)} ${n1(900 - vh)} ${n1(vw)} ${n1(vh)}`);
      // 立體的有遠近：越後面的越往中間靠
      const at3 = G && L.Town3D.spot({ cx: x + vw / 2, k, w, h }, gx, foot3, 0),
        px3 = G && L.Town3D.spot({ cx: x + vw / 2, k, w, h }, X, Math.max(520, num("wy")), 0);
      aim();
      // 招呼的字後面不放雲
      const edge = x + (hello.offsetLeft + hello.offsetWidth) / k;
      for (const [c0, cx] of clouds) c0.style.display = cx < edge && !phone ? "none" : "";
      // 字後面有高高的東西（樹、房子、旗子）：真的在那一行字後面，才把那一段淡掉。沒有碰到字的樹、房子都完整
      const o = box.getBoundingClientRect();
      let hx = phone ? hello.offsetLeft + hello.offsetWidth + 40 : 0,
        hl = Infinity; // 從哪裡開始淡（字左邊的樹不用跟著缺一角）
      if (!phone) {
        const words = document.createRange(),
          tall = Array.from(box.querySelectorAll(".th-street .tn-item, .th-street .tn-big"), (e) => e.getBoundingClientRect()).filter((q) => q.width);
        for (const e of hello.children) {
          words.selectNodeContents(e);
          for (const l of words.getClientRects())
            for (const q of l.width ? tall : [])
              if (q.top < l.bottom + 10 && q.left < l.right + 28 && q.right > l.left + 10) {
                hx = Math.max(hx, l.right - o.left + 76); // 字的後面完全乾淨，再過去才慢慢出現
                hl = Math.min(hl, Math.max(q.left, l.left) - o.left - 8);
              }
        }
      }
      box.style.setProperty("--hl", n1(hl < 1e4 ? Math.max(0, hl) : 0) + "px");
      box.style.setProperty("--hx", n1(hx) + "px");
      box.style.setProperty("--hy", n1(hello.offsetTop + hello.offsetHeight + 26) + "px");
      veil = hx > 0 && !phone ? { l: hl < 1e4 ? Math.max(0, hl) - 20 : 0, r: hx, b: hello.offsetTop + hello.offsetHeight + 26, soft: 74 } : null;
      cover();
      // 煙囪剛好在字的後面：整根不畫，不要剩下半截
      const chim = box.querySelector(".tn-chim");
      if (chim) {
        chim.style.display = "";
        const q = chim.getBoundingClientRect();
        if (!phone && q.width && q.left - o.left < hx && q.top - o.top < hello.offsetTop + hello.offsetHeight + 26) chim.style.display = "none";
      }
      // 說的話：框的尾巴指著說說
      const px = at3 ? at3.x : (gx - x) * k,
        py = at3 ? at3.y - 150 * k * at3.s : h - (900 - (gy - 146)) * k,
        from = hello.offsetLeft + hello.offsetWidth + 20, // 招呼的字到這裡
        plot = "plot" in box.dataset && side < 0 && !phone ? (px3 ? px3.x : (X - x) * k) - 84 : 0; // 那塊地從這裡開始
      // 泡泡放在招呼和那塊地中間；放不下就到另一邊
      say.style.maxWidth = plot - from > 250 ? n1(Math.min(400, plot - from)) + "px" : "";
      const bw = say.offsetWidth,
        top = Math.max(20, py - say.offsetHeight - 22);
      let left = phone ? px - bw * 0.5 : plot ? Math.min(px - bw * 0.62, plot - bw) : px - bw * (side < 0 ? 0.88 : 0.12);
      if (!phone && left < from - 2 && top < hello.offsetTop + hello.offsetHeight) left = plot - bw >= from - 2 ? plot - bw : px - bw * 0.12;
      left = Math.max(16, Math.min(w - bw - 16, left));
      const tail = Math.max(34, Math.min(bw - 34, px - left)),
        far2 = px - left - tail; // 尾巴到了框的邊邊還差多少：往說說那邊斜過去
      say.style.setProperty("--tail", n1(tail) + "px");
      say.style.setProperty("--lean", (Math.abs(far2) < 4 ? -10 : n1(Math.max(-46, Math.min(46, (Math.atan2(far2, 24) * 180) / Math.PI)))) + "deg");
      if (phone) {
        say.style.left = say.style.top = "";
      } else {
        say.style.left = n1(left) + "px";
        say.style.top = n1(top) + "px";
      }
      // 太陽、月亮：照現在幾點，從右邊的天空慢慢走過去
      const now = new Date(),
        t = now.getHours() + now.getMinutes() / 60,
        night = box.classList.contains("is-night"),
        u = night ? ((t < 12 ? t + 24 : t) - 18.25) / 11.25 : (t - 5.5) / 12.75,
        q = Math.max(0, Math.min(1, u));
      light.style.left = n1((phone ? 74 : 60) + q * (phone ? 14 : 26)) + "%";
      light.style.top = n1((phone ? 11 : 15) - Math.sin(q * Math.PI) * (phone ? 7 : 11)) + "%";
      // 手機上名字長一點，太陽會碰到換人的按鈕：往右讓，右邊放不下就往上讓
      if (phone) {
        const a = light.getBoundingClientRect(),
          b = (hello.querySelector(".th-who") || hello.querySelector(".greet")).getBoundingClientRect(),
          e = box.getBoundingClientRect();
        if (a.left < b.right + 6 && a.right > b.left - 6 && a.bottom > b.top - 4) {
          if (b.right + 10 + a.width < e.right - 6) light.style.left = n1((parseFloat(light.style.left) / 100) * w + b.right + 10 - a.left) + "px";
          else {
            light.style.left = n1(e.width - a.width - 12) + "px";
            light.style.top = n1(Math.max(2, b.top - e.top - a.height - 4)) + "px";
          }
        }
      }
      orb();
      // 平面的：月亮前面不會有星星
      if (night && !(G && G.T)) {
        const m = light.getBoundingClientRect();
        for (const e of sky.querySelectorAll(".st")) {
          const q = e.getBoundingClientRect();
          e.style.visibility = q.right > m.left && q.left < m.right && q.bottom > m.top && q.top < m.bottom ? "hidden" : "";
        }
      }
    };
    fit();
    let F = null;
    const flatWx = () => {
      if (F || !WX()) return;
      box.classList.remove("is-dim");
      F = WX().flat(box, { sky: (w) => box.classList.toggle("is-dim", w.kind === "storm") });
    };
    const chipOff = WX() ? WX().chipOn(box) : () => {};
    if (!G) flatWx();
    if (G) {
      G.start();
      G.ready.then((ok) => {
        if (!ok && box.isConnected) flatWx();
        if (!ok || !G.T) return;
        fit();
        const cars = H3.st.extras.cars.slice(0, 9).map((q) => Array.from(q.short || q.title).slice(0, 4).join(""));
        if (cars.length && !still()) (G.T.train(cars, 11 + (190 + cars.length * 150) * 0.002), G.wake(16e3));
      });
    }
    const seen = new ResizeObserver(fit);
    seen.observe(box);
    if (hello.querySelector(".greet")) seen.observe(hello.querySelector(".greet")); // 字型到了，名字會變寬
    const zy = new MutationObserver(() => fit()); // 標上注音以後，框會變高
    zy.observe(say, { childList: true, subtree: true });
    const off = [() => seen.disconnect(), () => zy.disconnect(), () => G && G.stop(), () => F && F.stop(), chipOff, () => L.Town3D && L.Town3D.T && (L.Town3D.T.orbFix = null)];
    const listen = (x, k, f, q) => (x.addEventListener(k, f, q), off.push(() => x.removeEventListener(k, f, q)));
    if (!still()) {
      let tick = 0,
        mx = 0,
        my = 0;
      const move = () => {
        tick = 0;
        if (G && G.T) {
          push = mx * 26;
          return aim();
        }
        far.style.transform = `translate(${n1(mx * -26)}px,${n1(my * -8)}px)`;
        sky.style.transform = `translate(${n1(mx * -54)}px,${n1(my * -16)}px)`;
      };
      listen(box, "pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const q = box.getBoundingClientRect();
        mx = ((e.clientX - q.left) / q.width) * 2 - 1;
        my = ((e.clientY - q.top) / q.height) * 2 - 1;
        if (!tick) tick = requestAnimationFrame(move);
      });
      // 做過數學小挑戰的：火車開過天際線一次
      const cars = train.firstElementChild;
      if (cars) {
        const w0 = Number(cars.dataset.w),
          to = view.x + box.clientWidth / view.k + 60;
        train.setAttribute("transform", `translate(${n1(view.x - w0 - 60)} 497)`);
        const go = train.animate([{ transform: `translate(${n1(view.x - w0 - 60)}px,497px)` }, { transform: `translate(${n1(to)}px,497px)` }], { duration: 11000 + w0 * 2, delay: 900, easing: "linear", fill: "both" });
        off.push(() => go.cancel());
      }
    } else if (train.firstElementChild) train.remove();
    // 點街上的東西：走過去看
    listen(box, "click", (e) => {
      if (e.target.closest("a,button")) return;
      const x = e.target.closest("[data-u]"),
        o = box.getBoundingClientRect(),
        h = G && G.T ? G.T.hit(e.clientX - o.left, e.clientY - o.top) : null,
        id = h ? (D.WHERE.has(h.id) ? h.id : "") : x ? x.dataset.u : "";
      sfx("pop");
      d.go(id ? `town/${id}` : "town");
    });
    return () => off.forEach((f) => f());
  }

  // ---------- 今天的計畫：從小鎮那條街，轉下來的一條路 ----------
  // 照每一站真的在哪裡畫（卡片有高有低）；說說站在現在這一站，路的最後有一面旗子
  function roadOn(plan) {
    const marks = plan ? Array.from(plan.querySelectorAll(".plan-mark")) : [];
    if (!marks.length) return () => {};
    const step = (x) => x.parentElement.classList,
      all = marks.every((x) => step(x).contains("is-done")),
      now = marks.find((x) => step(x).contains("is-now")) || marks.find((x) => !step(x).contains("is-done")) || marks[marks.length - 1];
    const box = el('<div class="way" aria-hidden="true"><svg><path class="way-f"/><path class="way-e"/><path class="way-d"/><path class="way-c"/><g class="way-flag"><path d="M0 6V-62"/><path d="M0 -62q17 -10 32 0t30 0v32q-15 10 -30 0t-32 0Z"/></g></svg></div>'),
      guide = el(`<div class="way-guide" aria-hidden="true">${L.Art.mascot(all ? "cheer" : step(now).contains("is-later") ? "sleep" : "hello")}</div>`);
    plan.prepend(box);
    plan.append(guide);
    const svg = box.firstElementChild,
      [f, e, dash] = ["f", "e", "d"].map((k) => svg.querySelector(".way-" + k)),
      finish = svg.querySelector(".way-c"),
      flag = svg.querySelector(".way-flag");
    const draw = () => {
      const q = plan.getBoundingClientRect();
      if (!q.width) return;
      const head = plan.closest(".today-page").querySelector(".th, .today-hero"),
        gap = head ? Math.max(0, q.top - head.getBoundingClientRect().bottom) : 0,
        top = gap + 4, // 蓋過頭圖下面那條線：街和路是通的
        at = marks.map((x) => {
          const m = x.getBoundingClientRect();
          return [m.left - q.left + m.width / 2, m.top - q.top + m.height / 2 + top, m.width];
        });
      const [cx, , size] = at[0],
        hw = size * 0.36,
        r0 = hw * 1.5,
        end = q.height + top + (size < 50 ? 84 : 40),
        W0 = cx + 90;
      box.style.top = n1(-top) + "px";
      svg.setAttribute("viewBox", `0 0 ${n1(W0)} ${n1(end + 10)}`);
      svg.style.width = n1(W0) + "px";
      svg.style.height = n1(end + 10) + "px";
      // 每一站都在路中間；站和站之間左右輪流彎一點
      const stops = [0, ...at.map((x) => x[1]), end];
      const side = (y) => {
        let i = 1;
        while (i < stops.length - 1 && y > stops[i]) i++;
        const a = stops[i - 1],
          b = stops[i];
        return Math.sin(((y - a) / (b - a)) * Math.PI) * (i % 2 ? 1 : -1) * Math.min(hw * 0.7, (b - a) / 13);
      };
      const mid = [],
        left = [],
        right = [];
      for (let y = 0; y <= end; y += y < 4 ? 0.5 : y < r0 ? 1.5 : 5) {
        const x = cx + side(y),
          open = y < r0 ? r0 - Math.sqrt(Math.max(0, r0 * r0 - (r0 - y) * (r0 - y))) : 0; // 從街上轉下來的兩個圓角
        mid.push(`${n1(x)} ${n1(y + 2)}`);
        left.push(`${n1(Math.max(-40, x - hw - open))} ${n1(y + 2)}`);
        right.push(`${n1(x + hw + open)} ${n1(y + 2)}`);
      }
      // 上面多畫一點點，把頭圖下面那條墨線蓋掉
      f.setAttribute("d", `M${n1(cx - hw - r0)} -1L${left.join("L")}L${[...right].reverse().join("L")}L${n1(cx + hw + r0)} -1Z`);
      e.setAttribute("d", `M${left.join("L")}M${right.join("L")}M${left[left.length - 1]}L${right[right.length - 1]}`);
      dash.setAttribute("d", `M${mid.join("L")}`);
      // 終點：一排格子和一面旗子
      const x1 = cx + side(end - 5) - hw,
        c0 = (hw * 2) / 6;
      finish.setAttribute("d", range(12).map((i) => ((i + (i > 5 ? 1 : 0)) % 2 ? "" : `M${n1(x1 + (i % 6) * c0)} ${n1(end - c0 * (i > 5 ? 2 : 1))}h${n1(c0)}v${n1(c0)}h${n1(-c0)}Z`)).join(""));
      flag.setAttribute("transform", `translate(${n1(cx + hw + (all ? 12 : 0))} ${n1(end - 2)}) scale(${size < 50 ? 0.72 : 1})`);
      // 都走完了，說說站在旗子旁邊；還沒走完，站在現在這一站上面
      const g0 = all ? [cx - 6, end + 8] : at[marks.indexOf(now)];
      guide.style.left = n1(g0[0]) + "px";
      guide.style.top = n1(g0[1] - top) + "px";
    };
    draw();
    const seen = new ResizeObserver(draw);
    seen.observe(plan);
    return () => seen.disconnect();
  }
  // 剛剛換了平面／立體：街上馬上換成那一種
  function relook(root) {
    if (live && live.here) return page(root, d, live.here());
    if (offHome && root.querySelector(".th")) liveHome(root);
  }
  function liveHome(root) {
    if (offHome) offHome();
    const a = heroOn(root),
      b = roadOn(root.querySelector(".today-page .plan"));
    offHome = () => (a(), b());
  }
  // 讀完一個單元：說說站在鉛筆畫的那塊地旁邊
  function plot(deps, id) {
    d = deps;
    const w = D.WHERE.get(id);
    if (!w) return "";
    const now = new Date(),
      s = d.state(),
      st = look(now, new Set([...W.fresh(s, d.sid), id])),
      phase = W.sky(now),
      o = { now, moon: W.moon(now), built: (x) => st.built.has(x) };
    const high = w.y < 505;
    const vw = 620,
      vh = 480,
      x = w.x - vw / 2,
      top = high ? w.y - 250 : w.y + 64 - vh;
    // 框比圖寬的時候，兩邊繼續是山和地（viewBox 外面也畫）
    const hills = range(10).map((i) => `<path class="m${i % 2}" d="M${n1(x - 1000 + i * 260)} ${n1(w.y - 60)}q130 ${n1(-130 - rnd(i + w.x) * 80)} 260 ${n1(-110 - rnd(i + 4) * 60)}t270 170Z"/>`).join("");
    const guide = L.Art.mascot("cheer").replace("<svg ", `<svg x="${n1(x + 14)}" y="${high ? top + vh - 172 : w.y - 118}" width="164" height="142" `);
    if (L.Town3D && L.Town3D.can()) setTimeout(() => plotOn(st, id));
    return `<a class="tn tn-plot sky-${phase}${phase === "night" ? " is-night" : ""}" href="#town" aria-label="去小鎮看「${d.E(w.name)}」蓋起來"><svg class="tn-place" viewBox="${n1(x)} ${n1(top)} ${vw} ${vh}" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs>${DEFS}</defs>${high ? "" : hills}${high ? "" : `<rect class="tn-land" x="${n1(x - 1000)}" y="${w.y - 96}" width="${vw + 2000}" height="200"/><path class="tn-line" d="M${n1(x - 1000)} ${w.y - 96}h${vw + 2000}"/>`}${itemHTML(id, w, o, st).replace(/ role="button" tabindex="0" aria-label="[^"]*"/, "")}${guide}</svg></a>`;
  }
  // 立體的：真的把那一塊街搬過來，說說在旁邊跳
  function plotOn(st, id) {
    const box = document.querySelector(".tn-plot");
    if (!box || !L.Town3D.can()) return;
    const w = D.WHERE.get(id),
      places = layout(st.extras),
      X = places.find((q) => q.id === w.place.id).x0 + w.x,
      back = w.y <= 505, // 彩虹、熱氣球在後面：退遠一點，看得到全部
      foot = back ? 862 : Math.max(w.y + 64, 742),
      vh = back ? 730 : 480,
      gy = back ? 838 : foot - 22;
    const G = L.Town3D.stage(box, null, {
      st: () => st,
      places,
      tot: false,
      wear: L.Town3D.wear(),
      orb: { span: [0.62, 0.86, 0.8, 0.88], size: 0.6 },
      enter: (T, B) => {
        B.set("cheer");
        B.stand(X - 168, T.lib.depth(gy), true);
        // 進了小鎮就可以敲：靠近它拍，擋在前面的先蹲下去，小木槌在旁邊等他
        if (!L.TownKnock || !L.TownKnock.can()) return;
        T.ensure(true);
        near = T.knockable(id);
        if (!near) return;
        const q = fit();
        B.stand(q.x, q.z, true);
        T.makeWay(id, true);
        T.holdMallet(id, q.m);
      },
    });
    let near = false;
    function fit() {
      const h = box.clientHeight,
        k = h / vh,
        q = h && near && L.Town3D.T ? L.Town3D.T.closeUp(id, box.clientWidth, h, h / 900) : null;
      if (q) G.look(q.cx, q.k, box.clientWidth, h, q.up, q.eye);
      else if (h) G.look(X - 30, k, box.clientWidth, h, (foot - 900) * k);
      return q;
    }
    fit();
    const seen = new ResizeObserver(fit);
    seen.observe(box);
    G.start();
    G.ready.then(async (ok) => {
      if (!ok) return seen.disconnect();
      for (let i = 0; i < 4 && box.isConnected && G.T && !still(); i++) (G.T.guide().hop(), G.wake(900), await wait(760));
    });
    offHome = () => (seen.disconnect(), G.stop());
  }
  // 小照片：先畫平面的，立體的拍好了再換上去
  function dressUp() {
    document.querySelectorAll("[data-t3]:not(.is-3d)").forEach((x) => {
      const [kind, a, b, on] = x.dataset.t3.split("|");
      const job =
        kind === "thing"
          ? L.Town3D.photo(`thing:${a}:${b}`, [{ key: "u:" + a, x: 0, y: 806, keep: 0, on: b === "1" }], { fit: 1.08, px: 520 })
          : L.Town3D.photo(`scene:${a}:${b}:${on}:${L.Town3D.wear()}`, [{ id: "a", key: "u:" + a, x: 108, y: 806, s: 0.82, keep: 0, on: on === "1" }, { id: "b", key: "u:" + b, x: 318, y: 806, s: 0.82, keep: 0, on: false }], { vb: [0, 550, 420, 300], px: 840, buddy: { x: 222, y: 846, s: 0.62, pose: "proud", wear: L.Town3D.wear() } });
      job.then((u) => {
        if (!x.isConnected) return;
        if (!u) return kind === "thing" && d && (x.outerHTML = flatThing(a)); // 拍不出來：放回平面的
        if (kind === "thing") x.innerHTML = `<img src="${u}" alt="">`;
        else (x.setAttribute("href", u), x.previousElementSibling.remove());
        x.classList.add("is-3d");
      });
    });
  }
  const solidSoon = () => L.Town3D && L.Town3D.can() && setTimeout(dressUp);
  // 小鎮上的一樣東西，單獨一張圖（「今天」的計畫用）
  function flatThing(id) {
    const w = D.WHERE.get(id),
      now = new Date();
    return `<svg class="tn tn-thing1" viewBox="${n1(w.x - 150)} ${w.y - 252} 300 276" aria-hidden="true"><defs>${DEFS}</defs>${itemHTML(id, w, { now, moon: W.moon(now), built: () => false }, look(now)).replace(/ role="button" tabindex="0" aria-label="[^"]*"/, "")}</svg>`;
  }
  function thing(deps, id) {
    d = deps;
    if (!D.WHERE.get(id)) return "";
    if (solidSoon()) return `<span class="t3-thing" data-t3="thing|${id}|${W.built(d.state(), d.sid).includes(id) ? 1 : 0}"></span>`;
    return flatThing(id);
  }
  // 課程頁的入口：左邊上了色、右邊還是鉛筆線
  // 上一次蓋好的，和說說下一個想蓋的（420 × 300，地面在 206）
  function scene(deps) {
    d = deps;
    const now = new Date(),
      s = d.state(),
      built = W.built(s, d.sid),
      wish = d.grade ? W.wish(s, d.sid, d.grade, now) : null,
      o = { now, moon: W.moon(now), built: () => true };
    const one = (id, x, on) => `<g class="tn-item${on ? "" : " is-empty"}" transform="translate(${x} 256) scale(0.82)">${A.ART[id](o)}</g>`;
    const last = built[built.length - 1],
      A0 = last || "n4-light",
      B0 = wish && wish !== last ? wish : "n5-star",
      t3 = solidSoon();
    return {
      n: built.length,
      art: `<rect width="420" height="300" fill="#d8ebf4" stroke="none"/><path d="M-40 214q90 -130 190 -90t200 -20t170 110Z" fill="#bad4c9" stroke="none"/><rect y="206" width="420" height="94" fill="#f6f0de" stroke="none"/>${last ? '<ellipse cx="106" cy="252" rx="150" ry="36" fill="#cde3b3" stroke="none"/>' : ""}<path d="M0 206H420" stroke="#b9b29a" stroke-width="4"/><g>${one(A0, 108, Boolean(last))}${one(B0, 318, false)}${L.Art.mascot("proud").replace("<svg ", '<svg x="172" y="206" width="104" height="90" ')}</g>${t3 ? `<image data-t3="scene|${A0}|${B0}|${last ? 1 : 0}" width="420" height="300"/>` : ""}`,
    };
  }
  // 第一次打開：小鎮的一角，左邊學會了、右邊還是鉛筆線（不看任何人的紀錄）
  function demo() {
    const o = { now: new Date(2026, 5, 1, 10), moon: 0.5, built: () => true };
    const one = (id, x, y, z, on) => `<g class="tn-item${on ? "" : " is-empty"}" transform="translate(${x} ${y}) scale(${z})">${A.ART[id](o)}</g>`;
    return `<span class="tn sky-day tn-demo" aria-hidden="true"><svg class="tn-place" viewBox="0 0 760 540" preserveAspectRatio="xMidYMax slice"><path class="m1" d="M-60 360Q60 210 190 262T430 240T640 214T860 372Z"/><path class="m0" d="M-60 372Q120 268 260 316T560 300T860 380Z"/>${c(640, 92, 40, C.sun)}<rect class="tn-land" x="-60" y="352" width="900" height="200"/><ellipse class="tn-patch" cx="150" cy="420" rx="250" ry="52"/><ellipse class="tn-patch" cx="372" cy="462" rx="130" ry="34"/><path class="tn-line" d="M-60 352H840"/>${one("e1-color", 300, 356, 0.62, true)}${one("l1-seed", 104, 424, 0.92, true)}${one("n4-light", 640, 430, 0.95, false)}${one("n5-star", 478, 420, 0.72, false)}${one("c1-spell", 262, 466, 0.78, true)}<rect class="tn-road" x="-60" y="484" width="900" height="60"/><path class="tn-line" d="M-60 484H840"/><path class="tn-dash" d="M-40 514H840"/>${L.Art.mascot("proud").replace("<svg ", '<svg x="346" y="352" width="140" height="120" ')}</svg></span>`;
  }
  // 給「從天空看」（js/town-sky.js）用的零件
  const parts = (deps) => ((d = deps), { look, plazaThings, lampHTML, trainHTML, BOOKS, HUES, SAY });
  L.TownUI = { page, stop, hero, live: liveHome, relook, plot, thing, scene, demo, parts };
})(typeof window !== "undefined" ? window : globalThis);
