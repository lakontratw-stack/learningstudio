(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 國小教室：可以動手的圖（2026-12-23）。每個單元的「看」裡面有一張，都是用程式畫的，不連網。
  // 一張圖是一個函式：S.名字(放圖的地方, 參數)。能動的都用按鈕和拉桿，鍵盤也可以操作；說明文字在圖的下面。
  if (typeof document === "undefined") {
    L.UnitScenes = { names: [] };
    return;
  }
  const S = {};
  let c = { E: (x) => x, icon: () => "", talk: () => {} };
  const INK = "#10302c", RED = "#d2522e", SUN = "#f5c84c", LEAF = "#4f8a4a", SKY = "#2f6c8f", SOIL = "#a9784a", WATER = "#9fcbe0", PAPER = "#fffefa", GREY = "#c9c4b2";
  const rad = (d) => (d * Math.PI) / 180;
  const f = (n) => Math.round(n * 10) / 10;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const el = (html) => {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  const still = () => g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 一張圖的外框：上面是圖，中間一句說明，下面是控制
  function frame(root, w, h, label) {
    root.innerHTML = `<div class="sc-stage"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${c.E(label || "")}"></svg></div><p class="sc-cap" role="status"></p><div class="sc-ctl"></div>`;
    const svg = root.querySelector("svg"),
      cap = root.querySelector(".sc-cap"),
      ctl = root.querySelector(".sc-ctl");
    return { svg, ctl, draw: (x) => (svg.innerHTML = x), cap: (x) => (cap.textContent = x) };
  }
  function plain(root) {
    root.innerHTML = `<div class="sc-body"></div><p class="sc-cap" role="status"></p><div class="sc-ctl"></div>`;
    return { body: root.querySelector(".sc-body"), ctl: root.querySelector(".sc-ctl"), cap: (x) => (root.querySelector(".sc-cap").textContent = x) };
  }
  // 一排選一個
  function seg(at, names, fn, on = 0, label = "") {
    const box = el(`<div class="sc-seg" role="group" aria-label="${c.E(label)}">${names.map((n) => `<button type="button" aria-pressed="false">${c.E(n)}</button>`).join("")}</div>`);
    const bs = Array.from(box.children);
    const set = (i) => {
      bs.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
      fn(i);
    };
    bs.forEach((b, i) => (b.onclick = () => set(i)));
    at.append(box);
    set(on);
    return set;
  }
  function range(at, o, fn) {
    const id = "sc" + Math.random().toString(36).slice(2, 8);
    const box = el(`<div class="sc-range"><label for="${id}">${c.E(o.label)}</label><input id="${id}" type="range" min="${o.min}" max="${o.max}" step="${o.step || 1}" value="${o.value}"><output for="${id}"></output></div>`);
    const i = box.querySelector("input"),
      out = box.querySelector("output");
    const run = () => {
      const v = Number(i.value);
      out.textContent = o.text ? o.text(v) : "";
      if (o.text) i.setAttribute("aria-valuetext", o.text(v));
      fn(v);
    };
    i.oninput = run;
    at.append(box);
    run();
    return { get: () => Number(i.value), set: (v) => ((i.value = v), run()) };
  }
  function btn(at, name, fn, cls = "secondary") {
    const b = el(`<button type="button" class="${cls}">${name}</button>`);
    b.onclick = fn;
    at.append(b);
    return b;
  }
  function toggle(at, name, on, fn) {
    const b = el(`<button type="button" class="sc-tog" aria-pressed="${on}">${c.E(name)}</button>`);
    b.onclick = () => {
      const v = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(v));
      fn(v);
    };
    at.append(b);
    return b;
  }
  const T = (x, y, t, size = 26, more = "") => `<text x="${f(x)}" y="${f(y)}" font-size="${size}" text-anchor="middle" ${more}>${c.E(t)}</text>`;
  const zySpan = (ch, z) => (z && L.Zhuyin && L.Zhuyin.ready() ? `<zy-c class="zy" data-z="${c.E(L.Zhuyin.glyph(z))}">${c.E(ch)}</zy-c>` : c.E(ch));

  // ---------- 國語 ----------
  // 注音推在一起
  S.blend = (root, list) => {
    const p = plain(root);
    let i = 0;
    const show = () => {
      const x = list[i],
        word = x[x.length - 1],
        tone = x[x.length - 2],
        parts = x.slice(0, -2);
      p.body.innerHTML = `<div class="sc-blend">${parts.map((s) => `<b>${s}</b>`).join("")}<i>${tone}</i><button type="button" class="sc-word" hidden>${c.E(word)}</button></div>`;
      p.ctl.innerHTML = "";
      const row = p.body.firstElementChild,
        w = row.querySelector(".sc-word");
      w.onclick = () => c.talk(word);
      let said = false;
      const r = range(p.ctl, { min: 0, max: 100, value: 0, label: "推在一起", text: () => "" }, (v) => {
        row.style.setProperty("--gap", `${(100 - v) * 0.9}px`);
        const ok = v >= 96;
        w.hidden = !ok;
        row.classList.toggle("is-done", ok);
        p.cap(ok ? `${parts.join("")}${tone}，是「${word}」` : v > 45 ? "越來越近，念快一點" : "一個一個念，再慢慢推近");
        if (ok && !said) (said = true), c.talk(word);
      });
      btn(p.ctl, "下一個", () => ((i = (i + 1) % list.length), show()));
      return r;
    };
    show();
  };
  // 四個聲調的高低
  S.tone = (root) => {
    const four = [["媽", "ㄇㄚ", "第一聲", "M20 40H180", "又高又平"], ["麻", "ㄇㄚˊ", "第二聲", "M20 110L180 34", "往上揚"], ["馬", "ㄇㄚˇ", "第三聲", "M20 90Q80 170 110 130T180 60", "先低再高"], ["罵", "ㄇㄚˋ", "第四聲", "M20 34L180 140", "往下掉"]];
    const p = plain(root);
    p.body.innerHTML = `<div class="sc-tones">${four.map((x) => `<button type="button"><b>${zySpan(x[0], x[1])}</b><svg viewBox="0 0 200 170" aria-hidden="true"><path d="M20 160H180M20 20V160" class="ax"/><path d="${x[3]}" class="ln"/><circle r="13" class="dot"><animateMotion dur="0.9s" path="${x[3]}" begin="indefinite" fill="freeze"/></circle></svg><span>${x[2]}</span></button>`).join("")}</div>`;
    p.cap("點一個字，聽聽看聲音怎麼走");
    p.body.querySelectorAll("button").forEach((b, i) => {
      b.onclick = () => {
        c.talk(four[i][0]);
        p.cap(`${four[i][0]}，${four[i][2]}，${four[i][4]}`);
        const a = b.querySelector("animateMotion");
        if (a.beginElement && !still()) b.classList.add("is-go"), a.beginElement();
      };
    });
  };
  // 同一句話換標點
  S.marks = (root, lines) => {
    const p = plain(root);
    const M = [["。", "告訴別人一件事，平平地說完"], ["？", "在問別人，聲音往上揚"], ["！", "心情很強，說得有力"]];
    let line = 0,
      m = 0;
    p.body.innerHTML = `<button type="button" class="sc-line"><span></span><b></b></button>`;
    const b = p.body.firstElementChild;
    const show = () => {
      b.children[0].textContent = lines[line];
      b.children[1].textContent = M[m][0];
      p.cap(M[m][1]);
    };
    b.onclick = () => c.talk(lines[line] + M[m][0]);
    seg(p.ctl, M.map((x) => x[0]), (i) => ((m = i), show()), 0, "換標點");
    seg(p.ctl, lines, (i) => ((line = i), show()), 0, "換句子");
  };
  // 字的部首：用筆順資料，把前面幾筆塗紅
  S.hanzi = (root, list) => {
    const p = plain(root);
    p.body.innerHTML = `<div class="sc-han"><svg viewBox="0 0 1024 1024" role="img"></svg></div>`;
    const svg = p.body.querySelector("svg");
    const show = (i) => {
      const [ch, k, note] = list[i];
      const gl = L.Write && L.Write.glyph(ch);
      svg.setAttribute("aria-label", ch);
      svg.innerHTML = gl ? gl.strokes.map((s, n) => `<path d="${s.d}" fill="${n < k ? RED : INK}"/>`).join("") : `<text x="512" y="800" font-size="800" text-anchor="middle">${ch}</text>`;
      p.cap(`${ch}：${note}`);
    };
    let now = 0;
    seg(p.ctl, list.map((x) => x[0]), (i) => ((now = i), show(i)), 0, "選一個字");
    if (L.Write) L.Write.load(list.map((x) => x[0])).then(() => root.contains(svg) && show(now)).catch(() => {});
  };
  // 相反的樣子
  S.opposite = (root, pairs) => {
    const p = frame(root, 640, 300, "相反的樣子");
    const art = {
      高: () => [kid(150, 252, SKY, 1.36, 0), kid(478, 252, RED, 0.72)],
      長: () => [`<path d="M40 140h230l34 20-34 20H40z" fill="${SUN}"/><path d="M270 140l34 20-34 20z" fill="${INK}"/>`, `<path d="M400 140h70l34 20-34 20h-70z" fill="${SUN}"/><path d="M470 140l34 20-34 20z" fill="${INK}"/>`],
      多: () => [Array.from({ length: 12 }, (_, i) => `<circle cx="${70 + (i % 4) * 56}" cy="${96 + Math.floor(i / 4) * 56}" r="20" fill="${RED}"/>`).join(""), `<circle cx="450" cy="150" r="20" fill="${RED}"/><circle cx="506" cy="150" r="20" fill="${RED}"/>`],
      粗: () => [`<path d="M150 66V206" stroke="${LEAF}" stroke-width="74" stroke-linecap="round"/>`, `<path d="M480 36V236" stroke="${LEAF}" stroke-width="14" stroke-linecap="round"/>`],
    };
    seg(p.ctl, pairs.map((x) => x.join("、")), (i) => {
      const [a, b] = pairs[i],
        d = art[a] ? art[a]() : ["", ""];
      p.draw(`<path d="M320 30V270" stroke="${GREY}" stroke-dasharray="4 8" stroke-width="3"/>${d[0]}${d[1]}${T(150, 292, a, 32)}${T(478, 292, b, 32)}`);
      p.cap(`${a}和${b}，意思剛好相反`);
    }, 0, "選一組");
  };
  // 句子轉盤
  S.builder = (root, reels) => {
    const NAME = ["什麼時候", "誰", "在哪裡", "怎麼做", "做什麼"];
    const p = plain(root);
    const at = reels.map((r) => Math.floor(Math.random() * r.length));
    p.body.innerHTML = `<div class="sc-reels">${reels.map((r, i) => `<button type="button"><small>${NAME[i]}</small><b></b></button>`).join("")}</div>`;
    const bs = Array.from(p.body.querySelectorAll("button"));
    const text = () => reels.map((r, i) => r[at[i]]).join("") + "。";
    const show = () => {
      bs.forEach((b, i) => (b.lastElementChild.textContent = reels[i][at[i]]));
      p.cap(text());
    };
    bs.forEach((b, i) => (b.onclick = () => ((at[i] = (at[i] + 1) % reels[i].length), show())));
    btn(p.ctl, `${c.icon("speaker")}念這一句`, () => c.talk(text()));
    btn(p.ctl, "全部換一換", () => (at.forEach((_, i) => (at[i] = Math.floor(Math.random() * reels[i].length))), show()));
    show();
  };
  // 一張卡片
  S.letter = (root, a) => {
    const p = plain(root);
    const parts = [["to", a.to, "寫給誰，後面放冒號"], ["body", a.body, "想說的話：說出是哪一件事"], ["wish", a.wish, "一句祝福"], ["from", a.from, "自己的名字"], ["date", a.date, "日期"]];
    p.body.innerHTML = `<div class="sc-letter">${parts.map(([k, t]) => `<button type="button" class="p-${k}">${c.E(t)}</button>`).join("")}</div>`;
    p.cap("點卡片上的字，看看每個部分是什麼");
    const bs = p.body.querySelectorAll("button");
    bs.forEach((b, i) => (b.onclick = () => (bs.forEach((x) => x.classList.toggle("is-on", x === b)), p.cap(parts[i][2]))));
  };
  // 一格一格換：標題和一句話
  S.tabs = (root, list) => {
    const p = plain(root);
    p.body.innerHTML = `<button type="button" class="sc-say"><b></b><span></span></button>`;
    const b = p.body.firstElementChild;
    let now = 0;
    b.onclick = () => c.talk(`${list[now][0]}。${list[now][1]}`);
    seg(p.ctl, list.map((x) => (Array.from(x[0]).length > 9 ? "第 " + (list.indexOf(x) + 1) + " 種" : x[0])), (i) => {
      now = i;
      b.children[0].textContent = list[i][0];
      b.children[1].textContent = list[i][1];
    }, 0, "選一個");
  };
  // 有圖的分頁：圖是照名字畫的，沒有畫過的名字就不該用這一種
  const flower = (x, y, s = 1, col = RED, stem = 0) =>
    `<g transform="translate(${f(x)} ${f(y)}) scale(${s})">${stem ? `<path d="M0 0q${stem > 0 ? 6 : -6} ${Math.abs(stem) / 2} 0 ${Math.abs(stem)}" stroke="${LEAF}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M0 ${Math.abs(stem) * 0.62}q30-24 46-4-22 20-46 4z" fill="${LEAF}"/>` : ""}${[0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="0" cy="-25" rx="14" ry="20" fill="${col}" stroke="${INK}" stroke-width="3" transform="rotate(${a})"/>`).join("")}<circle r="13" fill="${SUN}" stroke="${INK}" stroke-width="3"/></g>`;
  // 一個孩子：(x, y) 是腳的中間
  const kid = (x, y, top = RED, s = 1, hair = 1) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-16-6v-40h32v40" fill="none" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/><path d="M-24-112h48l12 72h-72z" fill="${top}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cy="-140" r="30" fill="#f2c9a5" stroke="${INK}" stroke-width="4"/><path d="M-31-138a31 31 0 0 1 62 0q-14-14-32-14t-30 14z" fill="${INK}"/>${hair ? `<path d="M-30-142q-12 22-4 40M30-142q12 22 4 40" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round"/>` : ""}<circle cx="-10" cy="-136" r="3.6" fill="${INK}"/><circle cx="10" cy="-136" r="3.6" fill="${INK}"/><path d="M-8-122q8 7 16 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
  const floor = (col, y = 236) => `<path d="M0 ${y}H640V280H0z" fill="${col}"/><path d="M0 ${y}H640" stroke="${INK}" stroke-width="4"/>`;
  const PIC = {
    一朵花: () => `${floor("#b9c98a", 244)}${flower(320, 104, 1.7, RED, 84)}`,
    一束花: () => `${floor("#e9dcc6", 250)}<path d="M320 226L232 96M320 226L276 70M320 226L322 60M320 226L368 70M320 226L410 96" stroke="${LEAF}" stroke-width="8"/>${[[232, 100, SUN], [412, 100, SUN], [276, 76, RED], [366, 76, RED], [320, 58, "#e79ab4"]].map(([x, y, k]) => flower(x, y, 1, k)).join("")}<path d="M262 142h116l-34 74 22 34h-92l22-34z" fill="#cfe4ee" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M294 214h52" stroke="${RED}" stroke-width="12" stroke-linecap="round"/>`,
    一盆花: () => `${floor("#e9dcc6", 250)}${[[262, 86, RED, 62], [320, 62, SUN, 86], [380, 88, "#e79ab4", 60]].map(([x, y, k, s]) => flower(x, y, 1, k, s)).join("")}<path d="M244 156h152l-18 94H262z" fill="#c4683c" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M234 148h172v24H234z" fill="#d98154" stroke="${INK}" stroke-width="4"/>`,
    一排花: () => `${floor("#b9c98a", 232)}${[0, 1, 2, 3, 4, 5, 6].map((i) => flower(68 + i * 84, 138, 1, [RED, SUN, "#e79ab4"][i % 3], 94)).join("")}`,
    鴨子的腳: () => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M186 26h28v86l78 104q-22 16-46-2-22 22-46 2-24 20-46-2-24 18-46 2l78-104z" fill="#ee9b3a"/><path d="M200 116l-68 92M200 116v104M200 116l68 92" fill="none"/><path d="M426 26v96l-66 92M426 122v104M426 122l68 88M426 122l44-34" fill="none" stroke="#c98a2b" stroke-width="20"/></g>${T(200, 262, "鴨子：有蹼", 25)}${T(426, 262, "雞：腳趾分開", 25)}`,
    老鷹的嘴: () => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M60 230q-6-150 100-164 74-4 96 52-6 58-54 66-20 14-16 46z" fill="#fffdf5"/><path d="M222 88q90-8 112 48 6 34-10 58-6-36-42-40l-52 2z" fill="${SUN}"/><path d="M174 96l44 12" stroke-width="8" stroke-linecap="round"/><circle cx="192" cy="118" r="10" fill="${INK}"/><path d="M400 230q-4-84 62-92 48 0 60 38-4 32-34 40-8 4-8 14z" fill="#b98b5e"/><path d="M518 164l44 16-46 14z" fill="#8a6a45"/><circle cx="490" cy="170" r="7" fill="${INK}"/></g>${T(170, 266, "老鷹：像鉤子", 25)}${T(474, 266, "麻雀：短短的", 25)}`,
    兔子的後腿: () => `${floor("#b9c98a", 244)}<path d="M470 120q60-86 130-20" fill="none" stroke="${INK}" stroke-width="4" stroke-dasharray="4 12" stroke-linecap="round"/><path d="M604 84l2 24-24-6z" fill="${INK}"/><g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><circle cx="196" cy="176" r="20" fill="#fffdf5"/><path d="M210 200q-10-86 90-90 50 0 84 22l24 104H250q-36-4-40-36z" fill="#e7dccb"/><path d="M392 74q-14-66 10-66 22 8 14 68zM420 78q6-62 28-56 18 14-10 64z" fill="#e7dccb"/><path d="M362 112q12-46 58-42 48 6 50 46-4 30-44 30-44 2-64-34z" fill="#e7dccb"/><circle cx="436" cy="104" r="6" fill="${INK}"/><path d="M386 234v-52" stroke-width="22" stroke-linecap="round"/><path d="M386 234v-52" stroke="#e7dccb" stroke-width="14" stroke-linecap="round"/><path d="M220 176q36-42 78-8 18 22 2 46h44q20 4 16 26H246q-46-14-26-64z" fill="${RED}"/></g>${T(96, 132, "紅色的", 24)}${T(96, 164, "是後腿", 24)}`,
    魚的鰭: () => `<path d="M0 0H640V280H0z" fill="#dcebf2"/><g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M250 92q50-62 130-24l-8 30zM290 186q18 52 70 44l4-52zM150 140L64 72q22 68 0 134z" fill="${RED}"/><path d="M140 140q86-90 236-66 88 18 122 66-40 58-128 68-150 14-230-68z" fill="#8fb9c9"/><path d="M414 88q26 52-2 108" fill="none"/><circle cx="452" cy="126" r="9" fill="${INK}"/><path d="M346 142q-54 2-62 38 46 6 72-18z" fill="${RED}"/></g>${T(562, 100, "紅色的", 24)}${T(562, 132, "都是鰭", 24)}`,
    在家裡: () => `${floor("#e2b877")}<path d="M60 40h150v110H60z" fill="#cfe4ee" stroke="${INK}" stroke-width="4"/><path d="M135 40v110M60 95h150" stroke="${INK}" stroke-width="4"/><path d="M250 236v-70q0-26 26-26h230q26 0 26 26v70z" fill="#cfe3cc" stroke="${INK}" stroke-width="4"/>${kid(330, 234, RED)}${kid(446, 234, SKY, 0.8, 0)}<path d="M352 166l38 12 38-12v36l-38 12-38-12z" fill="${PAPER}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M390 178v36" stroke="${INK}" stroke-width="4"/>`,
    在學校: () => `${floor("#d9cbb0")}<path d="M210 34h380v130H210z" fill="#2f6b57" stroke="${INK}" stroke-width="5"/><g stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"><path d="M250 80h90M250 110h140M250 138h70"/><path d="M480 130l34-66 34 66z"/></g>${kid(140, 234, RED)}<path d="M162 150l40-30" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M330 236v-50h180v50" fill="none" stroke="${INK}" stroke-width="6"/><path d="M316 178h208v14H316z" fill="#b98654" stroke="${INK}" stroke-width="4"/>`,
    在球隊: () => `${floor("#dba262")}<path d="M548 236V54" stroke="${INK}" stroke-width="8"/><path d="M500 30h90v74h-90z" fill="${PAPER}" stroke="${INK}" stroke-width="4"/><path d="M462 104h48" stroke="${RED}" stroke-width="8"/><path d="M466 108l8 40h26l8-40" fill="none" stroke="${INK}" stroke-width="3"/>${kid(170, 234, SKY)}${kid(290, 234, SKY, 0.94, 0)}<circle cx="392" cy="82" r="28" fill="#e07b34" stroke="${INK}" stroke-width="4"/><path d="M364 82h56M392 54v56" stroke="${INK}" stroke-width="3"/><path d="M314 148q30-52 54-54" stroke="${INK}" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round" fill="none"/>`,
    在商店: () => `${floor("#e9dcc6")}<path d="M40 36h230v200H40z" fill="${PAPER}" stroke="${INK}" stroke-width="4"/><path d="M40 100h230M40 166h230" stroke="${INK}" stroke-width="4"/>${[[70, 100], [116, 100], [162, 100], [208, 100], [76, 166], [130, 166], [184, 166], [90, 232], [160, 232], [220, 232]].map(([x, y], i) => `<path d="M${x} ${y - 40}h28v38h-28z" fill="${[RED, SUN, LEAF, SKY][i % 4]}" stroke="${INK}" stroke-width="3"/>`).join("")}${kid(360, 234, RED)}<path d="M450 160h160v76H450z" fill="#8fb9c9" stroke="${INK}" stroke-width="4"/><path d="M494 160v-34h72v34" fill="${INK}"/><path d="M386 156l42 0" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><circle cx="438" cy="152" r="13" fill="${SUN}" stroke="${INK}" stroke-width="4"/>`,
    早餐: () => `${floor("#e2b877", 220)}<ellipse cx="250" cy="216" rx="138" ry="24" fill="${PAPER}" stroke="${INK}" stroke-width="4"/><path d="M150 204V128q-26-10-16-40 14-30 54-26h124q42-4 54 26 10 30-16 40v76z" fill="#d9964c" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M172 186v-66q-20-10-12-28 10-12 34-10h112q26-2 34 10 8 18-12 28v66z" fill="#f4dcae"/><g stroke="#c08a2a" stroke-width="5" fill="${SUN}" stroke-linecap="round"><path d="M520 216V60" fill="none"/>${[0, 1, 2, 3].map((i) => `<ellipse cx="502" cy="${76 + i * 28}" rx="10" ry="17" transform="rotate(-32 502 ${76 + i * 28})"/><ellipse cx="538" cy="${76 + i * 28}" rx="10" ry="17" transform="rotate(32 538 ${76 + i * 28})"/>`).join("")}<ellipse cx="520" cy="48" rx="10" ry="18"/></g>${T(520, 258, "小麥", 25)}`,
    衣服: () => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M110 190q-42 0-40-34 4-26 32-26 2-34 36-36 32 0 38 30 32-4 38 26 2 36-40 40z" fill="#fff"/><path d="M142 190v40M120 196q-24 6-30 24M164 196q24 6 30 24" fill="none" stroke="#7d5632"/><path d="M276 92h96q20 0 20 26v92q0 20-20 20h-96z" fill="#cfe4ee"/><ellipse cx="276" cy="161" rx="22" ry="69" fill="#a9cbdc"/><path d="M486 74l-54 34 20 40 22-12v94h112v-94l22 12 20-40-54-34q-16 22-44 22t-44-22z" fill="${RED}"/></g>${T(142, 262, "棉花", 25)}${T(330, 262, "布", 25)}${T(530, 262, "衣服", 25)}<path d="M222 160h26M404 160h24" stroke="${INK}" stroke-width="6"/><path d="M244 148l16 12-16 12zM424 148l16 12-16 12z" fill="${INK}"/>`,
    手機: () => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round"><rect x="262" y="26" width="116" height="222" rx="16" fill="${INK}"/><rect x="274" y="46" width="92" height="176" fill="#cfe4ee"/><rect x="70" y="50" width="92" height="66" fill="${LEAF}"/><path d="M84 50V36M108 50V36M132 50V36M84 116v14M108 116v14M132 116v14" /><rect x="76" y="170" width="78" height="46" rx="6" fill="${SUN}"/><path d="M154 184h10v18h-10" /><circle cx="526" cy="84" r="40" fill="#8fb9c9"/><circle cx="526" cy="84" r="18" fill="${INK}"/><rect x="478" y="166" width="96" height="58" fill="${PAPER}"/></g><g stroke="${RED}" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round"><path d="M176 86l74 36M180 194l70-26M474 96l-84 32M464 192l-76-24"/></g>${T(526, 250, "螢幕", 23)}${T(526, 148, "鏡頭", 23)}${T(116, 156, "晶片", 23)}${T(116, 246, "電池", 23)}`,
    天氣: () => `<circle cx="320" cy="140" r="112" fill="#8fb9c9" stroke="${INK}" stroke-width="5"/><path d="M252 74q44-32 84-20-6 32-34 38-8 30-32 24-26-8-18-42zM348 118q42-22 72 6 12 44-22 74-34 10-38-28-30-22-12-52zM250 158q34-6 40 22-6 30-26 40-24-24-14-62z" fill="#b9c98a" stroke="${INK}" stroke-width="3"/><g fill="none" stroke="${RED}" stroke-width="7" stroke-linecap="round"><path d="M96 214v-46h26v-24h26v70zM66 218h106" fill="${INK}" stroke="${INK}"/><path d="M112 128q-8-20 10-30t4-30M140 128q-8-20 10-30t4-30" stroke="#8d978f"/><path d="M186 84q60-62 150-58" stroke-dasharray="2 14"/></g><path d="M330 12l26 14-24 16z" fill="${RED}"/><g transform="translate(536 134)" fill="none" stroke="${SKY}" stroke-width="9" stroke-linecap="round"><path d="M0-54a54 54 0 0 1 52 40M0 54a54 54 0 0 1-52-40"/><path d="M0-28a28 28 0 1 1-27 22"/></g>${T(536, 236, "颱風", 25)}${T(120, 256, "排放氣體", 25)}`,
  };
  S.pics = (root, list) => {
    const p = frame(root, 640, 280, "插圖");
    seg(p.ctl, list.map((x) => x[0]), (i) => (p.draw(PIC[list[i][0]] ? PIC[list[i][0]]() : ""), p.svg.setAttribute("aria-label", list[i][0]), p.cap(`${list[i][0]}：${list[i][1]}`)), 0, "選一個");
  };
  // 有先後順序的：一條路，走到哪一站就亮哪一站
  S.path = (root, list) => {
    const p = plain(root);
    p.body.innerHTML = `<div class="sc-path"><ol style="--n:${list.length}">${list.map((x) => `<li><button type="button"><i></i><b>${c.E(x[0])}</b></button></li>`).join("")}</ol><button type="button" class="sc-say"><span></span></button></div>`;
    const bs = Array.from(p.body.querySelectorAll("li button")), say = p.body.querySelector(".sc-say");
    let now = 0;
    const set = (i) => {
      now = i;
      bs.forEach((b, k) => (b.setAttribute("aria-pressed", String(k === i)), b.classList.toggle("is-past", k < i)));
      say.firstElementChild.textContent = list[i][1];
      next.disabled = i === list.length - 1;
    };
    say.onclick = () => c.talk(`${list[now][0]}。${list[now][1]}`);
    bs.forEach((b, i) => (b.onclick = () => set(i)));
    const next = btn(p.ctl, "下一步", () => set(Math.min(list.length - 1, now + 1)));
    btn(p.ctl, "從頭看", () => set(0));
    p.cap("一步一步看，每一步做一件事");
    set(0);
  };
  // 多音字
  S.poly = (root, list) => {
    const p = plain(root);
    p.body.innerHTML = `<div class="sc-poly"></div>`;
    const box = p.body.firstElementChild;
    seg(p.ctl, list.map((x) => x[0]), (i) => {
      const [ch, ...ws] = list[i];
      const zs = ws.map((w) => (L.Zhuyin ? L.Zhuyin.annotate(w).find((x) => x.c === ch).z : ""));
      box.innerHTML = ws.map((w, k) => `<button type="button"><b>${zySpan(ch, zs[k])}</b><span>${c.E(w)}</span></button>`).join("");
      box.querySelectorAll("button").forEach((b, k) => (b.onclick = () => c.talk(ws[k])));
      // 單獨一個字不標注音：它正好有兩種念法
      root.querySelector(".sc-cap").innerHTML = `「<span class="no-zy">${c.E(ch)}</span>」：${ws.map((w, k) => `${c.E(w)}念 ${c.E(zs[k])}`).join("，")}`;
    }, 0, "選一個字");
    p.ctl.classList.add("no-zy");
  };
  // 一句原文、一句意思
  S.poem = (root, list) => {
    const p = plain(root);
    p.body.innerHTML = `<div class="sc-poem">${list.map(([a]) => `<button type="button">${c.E(a)}</button>`).join("")}</div>`;
    const bs = p.body.querySelectorAll("button");
    p.cap("點一句，看看是什麼意思");
    bs.forEach((b, i) => (b.onclick = () => {
      bs.forEach((x) => x.classList.toggle("is-on", x === b));
      p.cap(list[i][1]);
      c.talk(list[i][0]);
    }));
    btn(p.ctl, `${c.icon("speaker")}從頭念一遍`, () => c.talk(list.map((x) => x[0]).join("，") + "。"));
  };

  // ---------- 英語 ----------
  S.words = (root, list) => {
    const p = plain(root);
    p.body.innerHTML = `<div class="sc-words">${list.map(([en, zh, col]) => `<button type="button"${col ? ` style="--c:${col}" class="has-c"` : ""}><b lang="en">${c.E(en)}</b><span>${c.E(zh)}</span></button>`).join("")}</div>`;
    p.cap("點一張，聽聽怎麼念，再跟著說");
    p.body.querySelectorAll("button").forEach((b, i) => (b.onclick = () => (c.talk(list[i][0].replace("→", ", ")), p.cap(`${list[i][0]}，${list[i][1]}`))));
  };
  S.phonics = (root) => {
    const A = "b c h m p r".split(" "), V = "a e i o u".split(" "), Z = "t g n".split(" ");
    const W = { bat: "球棒、蝙蝠", bag: "袋子", ban: "禁止", beg: "乞求", bet: "打賭", bit: "一點點", big: "大的", bin: "箱子", bog: "沼澤", but: "但是", bug: "小蟲", bun: "小圓麵包", cat: "貓", can: "罐頭、會", cot: "小床", cut: "剪", hat: "帽子", hag: "", hen: "母雞", hit: "打", hot: "熱的", hog: "大豬", hut: "小屋", hug: "擁抱", mat: "墊子", man: "男人", met: "遇見了", men: "男人（很多個）", mug: "馬克杯", pat: "輕拍", pan: "平底鍋", pet: "寵物", peg: "掛鉤", pen: "筆", pit: "坑洞", pig: "豬", pin: "別針", pot: "鍋子", put: "放", pun: "雙關語", rat: "老鼠", rag: "抹布", ran: "跑了", rot: "腐爛", rug: "小地毯", run: "跑" };
    delete W.hag;
    const p = plain(root);
    const at = [1, 0, 0],
      R = [A, V, Z];
    p.body.innerHTML = `<div class="sc-cvc">${R.map((r, i) => `<span><button type="button" aria-label="上一個">${c.icon("chevron")}</button><b lang="en"></b><button type="button" aria-label="下一個">${c.icon("chevron")}</button></span>`).join("")}</div>`;
    const cols = Array.from(p.body.querySelectorAll("span"));
    const word = () => R.map((r, i) => r[at[i]]).join("");
    const show = () => {
      cols.forEach((x, i) => (x.children[1].textContent = R[i][at[i]]));
      const w = word();
      p.cap(W[w] ? `${w}：${W[w]}` : `${w} 念得出來，但不是常見的字。再轉轉看`);
      p.body.firstElementChild.classList.toggle("is-word", Boolean(W[w]));
    };
    cols.forEach((x, i) => {
      const go = (d) => ((at[i] = (at[i] + d + R[i].length) % R[i].length), show(), W[word()] && c.talk(word()));
      x.children[0].onclick = () => go(-1);
      x.children[2].onclick = () => go(1);
    });
    btn(p.ctl, `${c.icon("speaker")}連起來念`, () => c.talk(word()));
    show();
  };
  S.talk = (root, lines) => {
    const p = plain(root);
    const first = lines[0][0];
    p.body.innerHTML = `<div class="sc-talk">${lines.map(([who, en, zh]) => `<button type="button" class="${who === first ? "a" : "b"}"><small>${c.E(who)}</small><b lang="en">${c.E(en)}</b><span>${c.E(zh)}</span></button>`).join("")}</div>`;
    p.cap("點一句聽一句，兩個人輪流說說看");
    const bs = Array.from(p.body.querySelectorAll("button"));
    bs.forEach((b, i) => (b.onclick = () => c.talk(lines[i][1])));
    btn(p.ctl, `${c.icon("play")}從頭聽`, async () => {
      for (const [i, b] of bs.entries()) {
        if (!root.isConnected) return;
        bs.forEach((x) => x.classList.toggle("is-on", x === b));
        if ((await c.talk(lines[i][1])) === false) break;
      }
      bs.forEach((x) => x.classList.remove("is-on"));
    });
  };

  // ---------- 生活 ----------
  S.seed = (root) => {
    const p = frame(root, 640, 380, "種子長大");
    range(p.ctl, { min: 0, max: 14, value: 0, label: "第幾天", text: (v) => `第 ${v} 天` }, (d) => {
      const k = (a, b) => Math.max(0, Math.min(1, (d - a) / (b - a)));
      const sw = 1 + 0.35 * k(0, 2), root1 = 110 * k(2, 6), stem = 170 * k(4, 10), leaf = k(7, 12);
      p.draw(
        `<path d="M0 0H640V230H0z" fill="#dcebf2"/><circle cx="560" cy="60" r="34" fill="${SUN}"/><path d="M0 230H640V380H0z" fill="${SOIL}"/><path d="M0 230H640" stroke="#7d5632" stroke-width="6"/>` +
          (root1 ? `<path d="M320 285q-6 ${root1 / 2} 4 ${root1 * 0.72}M320 ${285 + root1 * 0.3}q-34 14-46 ${root1 * 0.24}M321 ${285 + root1 * 0.42}q30 14 44 ${root1 * 0.2}" fill="none" stroke="#f3e6cf" stroke-width="7" stroke-linecap="round"/>` : "") +
          `<g transform="translate(320 276) scale(${sw})"><ellipse rx="22" ry="15" fill="#5f8f3e"/>${d > 1 ? `<path d="M-20 0Q0-10 20 0" stroke="#fff6" stroke-width="3" fill="none"/>` : ""}</g>` +
          (stem ? `<path d="M320 266Q326 ${266 - stem / 2} 320 ${266 - stem}" fill="none" stroke="${LEAF}" stroke-width="10" stroke-linecap="round"/>` : "") +
          (leaf ? `<g fill="${LEAF}"><path transform="translate(320 ${266 - stem}) scale(${leaf}) rotate(-28)" d="M0 0q50-46 104-10-46 38-104 10z"/><path transform="translate(320 ${266 - stem}) scale(${-leaf} ${leaf}) rotate(-28)" d="M0 0q50-46 104-10-46 38-104 10z"/></g>` : ""),
      );
      p.cap(d < 1 ? "乾乾的種子，硬硬的" : d < 3 ? "喝了水，變大、變軟" : d < 5 ? "先長出根，往下鑽" : d < 8 ? "芽冒出來了，往上長" : d < 12 ? "長出葉子，開始自己做養分" : "葉子張開，照太陽");
    });
  };
  S.shadow = (root) => {
    const p = frame(root, 640, 340, "太陽和影子");
    range(p.ctl, { min: 6.5, max: 17.5, step: 0.25, value: 8, label: "幾點鐘", text: (v) => `${v < 12 ? "上午" : v < 13 ? "中午" : "下午"} ${Math.floor(v) > 12 ? Math.floor(v) - 12 : Math.floor(v)} 點${v % 1 ? ` ${Math.round((v % 1) * 60)} 分` : ""}` }, (h) => {
      const a = ((h - 6) / 12) * 180, sx = 320 + 270 * Math.cos(rad(a)), sy = 280 - 240 * Math.sin(rad(a));
      const len = Math.min(290, 90 / Math.tan(rad(Math.max(8, a <= 90 ? a : 180 - a)))) || 0, dir = a < 90 ? -1 : 1, tip = 320 + dir * Math.max(len, 10);
      p.draw(`<path d="M0 0H640V280H0z" fill="#dcebf2"/><path d="M0 280H640V340H0z" fill="#dcc99a"/><path d="M50 280A270 240 0 0 1 590 280" fill="none" stroke="${SUN}" stroke-width="3" stroke-dasharray="3 11"/><path d="M308 284H332L${f(tip + 10)} 304 ${f(tip - 10)} 306z" fill="#10302c" opacity=".55"/><circle cx="${f(sx)}" cy="${f(sy)}" r="28" fill="${SUN}"/>${kid(320, 286, RED, 0.62)}${T(60, 326, "西邊", 22)}${T(580, 326, "東邊", 22)}`);
      p.cap(Math.abs(a - 90) < 14 ? "中午太陽高，影子很短" : `太陽在${a < 90 ? "東" : "西"}邊，影子就在${a < 90 ? "西" : "東"}邊${len > 170 ? "，而且拉得很長" : ""}`);
    });
  };
  S.teeth = (root) => {
    const p = frame(root, 640, 300, "換牙");
    const order = [4, 5, 3, 6, 2, 7, 1, 8, 0, 9];
    range(p.ctl, { min: 5, max: 12, value: 6, label: "幾歲", text: (v) => `${v} 歲` }, (age) => {
      const n = Math.max(0, Math.min(10, Math.round((age - 5.6) * 1.6)));
      const row = (y, up) => Array.from({ length: 10 }, (_, i) => {
        const k = order.indexOf(i), neu = k < n, gap = k === n && age > 5 && age < 12;
        const x = 112 + i * 46.2, w = neu ? 40 : 33, h = neu ? 58 : 42;
        return gap ? "" : `<rect x="${f(x - w / 2)}" y="${up ? y : y - h}" width="${w}" height="${h}" rx="11" fill="${neu ? "#fff" : "#fff4d6"}" stroke="${INK}" stroke-width="3"/>`;
      }).join("");
      p.draw(`<path d="M60 60Q320-10 580 60Q640 150 580 240Q320 310 60 240Q0 150 60 60z" fill="${RED}"/><path d="M80 82Q320 30 560 82L560 218Q320 270 80 218z" fill="#8c2b1c"/><path d="M200 236Q320 170 440 236Q320 268 200 236z" fill="#f0a482"/>${row(74, true)}${row(226, false)}`);
      p.cap(age < 6 ? "都是小小的乳牙" : age < 12 ? "乳牙一顆一顆掉，換成大一點的恆牙" : "大約十二歲，乳牙差不多換完了");
    });
  };
  S.street = (root) => {
    const p = frame(root, 640, 320, "過馬路");
    const st = [["小紅人", RED, "停在路邊等，不要站到馬路上"], ["小綠人", LEAF, "先左右看，車子都停了再走"], ["小綠人在閃", LEAF, "還沒走，就等下一次。已經走到一半，快步走完"]];
    seg(p.ctl, st.map((x) => x[0]), (i) => {
      const go = i === 1;
      p.draw(
        `<path d="M0 0H640V320H0z" fill="#e9e2cf"/><path d="M0 90H640V240H0z" fill="#5a6663"/>${[0, 1, 2, 3, 4].map((k) => `<path d="M${262 + k * 26} 96h15v138h-15z" fill="#fff"/>`).join("")}` +
          `<g transform="translate(${i === 0 ? 130 : 40} 130)"><path d="M0 40V14q0-12 12-12h74q10 0 16 10l12 28z" fill="${SKY}"/><circle cx="26" cy="44" r="14" fill="${INK}"/><circle cx="90" cy="44" r="14" fill="${INK}"/></g>` +
          // 行人號誌：上面是站著的小紅人，下面是走路的小綠人
          `<g transform="translate(546 6)" fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><rect width="74" height="140" rx="9" fill="${INK}"/><g stroke="${i === 0 ? "#ff6a45" : "#3b4d49"}"><circle cx="37" cy="17" r="4"/><path d="M37 30v16M33 32v28M41 32v28M26 32v14M48 32v14"/></g><g stroke="${i === 0 ? "#3b4d49" : "#6fd06a"}">${i === 2 && !still() ? `<animate attributeName="opacity" values="1;.15;1" dur=".7s" repeatCount="indefinite"/>` : ""}<circle cx="39" cy="83" r="4"/><path d="M38 96l-2 16M36 112l-10 16M36 112l9 7 4 11M38 97l-11 9M38 97l11 9"/></g></g>` +
          kid(320, go ? 214 : 314, SUN, 0.48),
      );
      p.cap(st[i][2]);
    }, 0, "號誌");
  };
  S.season = (root) => {
    const p = frame(root, 640, 320, "四季的樹");
    const Q = [["春", "#e6f0dc", "#f0a7b5", "花開了，早上涼涼的", 1], ["夏", "#d3e8f2", LEAF, "最熱，太陽很大，要多喝水", 1], ["秋", "#f6ead0", "#d98a2b", "早晚變涼，有些葉子變黃、變紅", 0.9], ["冬", "#e3e8ec", "#b9b6a6", "最冷，有些樹的葉子掉光了", 0.25]];
    seg(p.ctl, Q.map((x) => x[0] + "天"), (i) => {
      const [, bg, leaf, t, n] = Q[i];
      const pts = [[320, 92], [262, 122], [378, 122], [232, 172], [408, 172], [300, 150], [350, 160], [320, 122], [276, 178], [366, 190]];
      p.draw(`<path d="M0 0H640V320H0z" fill="${bg}"/>${i === 1 ? `<circle cx="540" cy="70" r="44" fill="${SUN}"/>` : ""}<path d="M0 262H640V320H0z" fill="${i === 3 ? "#cfc6ac" : "#9dba7c"}"/><path d="M308 270V178L250 130M322 200L390 134M316 190V110M314 270h16V170" stroke="#7d5632" stroke-width="16" stroke-linecap="round" fill="none"/>${pts.slice(0, Math.round(pts.length * n)).map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${i === 3 ? 12 : 42}" fill="${leaf}" opacity="${0.8 + (k % 3) * 0.1}"/>`).join("")}${i === 2 || i === 3 ? [180, 230, 300, 400, 450].map((x, k) => `<ellipse cx="${x}" cy="${278 + (k % 2) * 14}" rx="13" ry="6" fill="${i === 2 ? "#c4632a" : "#a88a5a"}"/>`).join("") : ""}`);
      p.cap(`${Q[i][0]}天：${t}`);
    }, 0, "季節");
  };
  S.mix = (root) => {
    const p = frame(root, 640, 300, "顏料混色");
    const C = { 紅: "#d63a2f", 黃: "#f4c928", 藍: "#2563a8", 白: "#ffffff" };
    const R = { 紅: ["#d63a2f", "紅色"], 黃: ["#f4c928", "黃色"], 藍: ["#2563a8", "藍色"], 白: ["#ffffff", "白色"], 紅黃: ["#ee8427", "橘色"], 黃藍: ["#4b9444", "綠色"], 紅藍: ["#6d3d84", "紫色"], 紅黃藍: ["#6b4a32", "暗暗的咖啡色"], 紅白: ["#f0a3a0", "粉紅色"], 黃白: ["#fae79a", "淡黃色"], 藍白: ["#9cc1e4", "淡藍色"], 紅黃白: ["#f7c08d", "淡橘色"], 黃藍白: ["#a9cf9f", "淡綠色"], 紅藍白: ["#bda1cb", "淡紫色"], 紅黃藍白: ["#a99682", "灰灰的咖啡色"] };
    const on = new Set(["黃", "藍"]);
    const show = () => {
      const k = ["紅", "黃", "藍", "白"].filter((x) => on.has(x)).join("");
      const r = R[k] || ["#efe8d8", ""];
      p.draw(`<ellipse cx="320" cy="150" rx="290" ry="136" fill="#efe4cd" stroke="${INK}" stroke-width="4"/><ellipse cx="540" cy="190" rx="26" ry="20" fill="#f3efe2" stroke="${INK}" stroke-width="4"/>${Object.keys(C).map((x, i) => `<circle cx="${170 + i * 100}" cy="82" r="30" fill="${C[x]}" stroke="${INK}" stroke-width="${on.has(x) ? 6 : 2}"/>`).join("")}<path d="M196 196Q230 144 310 152T440 176Q474 226 392 248T250 252Q170 240 196 196z" fill="${r[0]}"/>`);
      p.cap(k ? (k.length > 1 ? `${Array.from(k).join("＋")}，變成${r[1]}` : `只有${r[1]}，再加一種看看`) : "按下面的顏料，擠到調色盤上");
    };
    Object.keys(C).forEach((x) => toggle(p.ctl, x, on.has(x), (v) => (v ? on.add(x) : on.delete(x), show())));
    show();
  };
  S.phone = (root) => {
    const p = plain(root);
    let n = "";
    p.body.innerHTML = `<div class="sc-phone"><output aria-live="polite"></output><div>${"123456789*0#".split("").map((x) => `<button type="button">${x}</button>`).join("")}</div></div>`;
    const out = p.body.querySelector("output");
    const show = () => (out.textContent = n || "　");
    p.cap("試著撥緊急電話。這是假的電話，不會真的打出去");
    p.body.querySelectorAll("button").forEach((b) => (b.onclick = () => {
      if (n.length >= 3) n = "";
      n += b.textContent;
      show();
      if (n === "119") p.cap("119：火災、受傷、生病很嚴重。要說發生什麼事、在哪裡、有沒有人受傷");
      else if (n === "110") p.cap("110：請警察幫忙。要說發生什麼事、在哪裡、對方的樣子");
      else if (n.length === 3) p.cap(`${n} 不是求救的電話，再試一次`);
      else p.cap("繼續按……");
    }));
    btn(p.ctl, "清掉", () => ((n = ""), show(), p.cap("火災、受傷撥 119，壞人、迷路撥 110")));
    show();
  };
  S.festival = (root) => {
    const F = [["春節", 1.5, "農曆正月初一", "吃年糕、放鞭炮、說吉祥話"], ["元宵節", 2.1, "農曆正月十五", "吃元宵、湯圓，看花燈"], ["端午節", 6, "農曆五月初五", "吃粽子，划龍舟"], ["中秋節", 9.2, "農曆八月十五", "吃月餅，全家賞月"], ["冬至", 12.2, "國曆十二月二十二日前後", "吃湯圓，這天白天最短"]];
    const p = frame(root, 640, 330, "一年的節日");
    const at = (m, r) => [320 + r * Math.sin(rad(((m - 1) / 12) * 360)), 165 - r * Math.cos(rad(((m - 1) / 12) * 360))];
    seg(p.ctl, F.map((x) => x[0]), (i) => {
      p.draw(`<circle cx="320" cy="165" r="118" fill="none" stroke="${INK}" stroke-width="3"/>${Array.from({ length: 12 }, (_, k) => { const [x, y] = at(k + 1, 143); return T(x, y + 7, `${k + 1}月`, 19, `fill="#5b6e69"`); }).join("")}${F.map((x, k) => { const [a, b] = at(x[1], 118); return `<circle cx="${f(a)}" cy="${f(b)}" r="${k === i ? 19 : 11}" fill="${k === i ? RED : SUN}" stroke="${INK}" stroke-width="3"/>`; }).join("")}${T(320, 158, F[i][0], 44)}${T(320, 194, F[i][2], 20)}`);
      p.cap(`${F[i][0]}：${F[i][3]}`);
    }, 0, "節日");
  };

  // ---------- 自然 ----------
  S.plant = (root) => {
    const P = [["花", "花開過以後，有的會結出果實"], ["果實", "包著種子，保護它"], ["葉", "照太陽，製造養分"], ["莖", "撐住身體，把水送到葉子"], ["根", "抓住泥土，吸收水分"]];
    const p = frame(root, 640, 420, "植物的身體");
    seg(p.ctl, P.map((x) => x[0]), (i) => {
      const o = (k) => `opacity="${i === k ? 1 : 0.32}"`;
      p.draw(
        `<path d="M0 300H640V420H0z" fill="${SOIL}" opacity=".55"/><g ${o(4)} fill="none" stroke="#efe0c4" stroke-width="9" stroke-linecap="round"><path d="M320 300V400M320 320q-50 20-70 66M320 330q48 22 74 60M320 350q-24 12-32 44"/></g><path ${o(3)} d="M320 304V120" stroke="${LEAF}" stroke-width="16" stroke-linecap="round"/><path ${o(3)} d="M320 200q60-8 96-54" stroke="${LEAF}" stroke-width="10" fill="none" stroke-linecap="round"/>` +
          `<g ${o(2)} fill="#5f9a4d"><path d="M320 262q-86-60-168-14 74 64 168 14z"/><path d="M320 228q80-46 150 6-74 48-150-6z"/></g><path ${o(2)} d="M320 262q-80-16-150-12M320 228q74 2 134 6" stroke="#3c6b30" stroke-width="3" fill="none"/>` +
          `<g ${o(0)}>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="320" cy="58" rx="22" ry="36" fill="#ef8f8a" transform="rotate(${a} 320 92)"/>`).join("")}<circle cx="320" cy="92" r="20" fill="${SUN}"/></g><g ${o(1)}><circle cx="428" cy="138" r="32" fill="${RED}"/><path d="M428 108l-14-12M428 108l14-12M428 108v-18" stroke="${LEAF}" stroke-width="6"/>${i === 1 ? `<g fill="#fff3d0"><ellipse cx="418" cy="140" rx="4" ry="8"/><ellipse cx="438" cy="140" rx="4" ry="8"/><ellipse cx="428" cy="152" rx="4" ry="8"/></g>` : ""}</g>`,
      );
      p.cap(`${P[i][0]}：${P[i][1]}`);
    }, 4, "植物的部分");
  };
  S.magnet = (root) => {
    const p = frame(root, 640, 260, "兩塊磁鐵");
    let flip = false,
      gap = 220;
    const bar = (x, a, b) => `<g transform="translate(${x} 90)"><rect width="80" height="70" fill="${a === "N" ? RED : SKY}"/><rect x="80" width="80" height="70" fill="${b === "N" ? RED : SKY}"/>${T(40, 47, a, 34, `fill="#fff" font-weight="700"`)}${T(120, 47, b, 34, `fill="#fff" font-weight="700"`)}</g>`;
    let r = null;
    const show = () => {
      const near = gap < 70, same = flip; // 左邊那塊的右端是 S；右邊沒轉時左端是 N
      const d = near ? (same ? 78 : 0) : gap;
      const x1 = 320 - d / 2 - 160, x2 = 320 + d / 2;
      const arrow = (x, dir) => `<path d="M${x} 205h${dir * 46}m${-dir * 14}-10l${dir * 14} 10-${dir * 14} 10" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
      p.draw(`${bar(x1, "N", "S")}${bar(x2, flip ? "S" : "N", flip ? "N" : "S")}${near ? (same ? arrow(x1 + 100, -1) + arrow(x2 + 60, 1) : T(320, 215, "吸住了", 28)) : gap < 150 ? (same ? arrow(x1 + 100, -1) + arrow(x2 + 60, 1) : arrow(x1 + 60, 1) + arrow(x2 + 100, -1)) : ""}`);
      p.cap(gap >= 150 ? "離得遠，幾乎沒感覺。把它們推近一點" : same ? "S 極碰 S 極，互相推開" : "S 極碰 N 極，吸在一起");
    };
    r = range(p.ctl, { min: 0, max: 260, value: 220, label: "距離", text: (v) => (v < 70 ? "很近" : v < 150 ? "有點近" : "很遠") }, (v) => ((gap = v), show()));
    btn(p.ctl, "右邊的磁鐵轉過來", () => ((flip = !flip), r.set(r.get())));
  };
  S.syringe = (root) => {
    const p = frame(root, 640, 230, "堵住口的針筒");
    let air = true,
      push = 0;
    const show = () => {
      const d = air ? push * 1.9 : Math.min(push * 0.05, 3), x = 440 - d, W = x - 120;
      const n = 26;
      const dots = air ? Array.from({ length: n }, (_, i) => `<circle cx="${f(130 + ((i * 97) % 100) / 100 * (W - 20))}" cy="${84 + ((i * 53) % 70)}" r="5" fill="${SKY}"/>`).join("") : `<rect x="122" y="72" width="${f(W - 2)}" height="86" fill="${WATER}"/>`;
      p.draw(`<rect x="86" y="104" width="34" height="22" fill="${INK}"/><rect x="70" y="92" width="20" height="46" rx="6" fill="${RED}"/><rect x="120" y="70" width="340" height="90" rx="6" fill="#fff" stroke="${INK}" stroke-width="4"/>${dots}<rect x="${f(x)}" y="72" width="18" height="86" fill="${INK}"/><path d="M${f(x + 18)} 115H${f(x + 150)}" stroke="${INK}" stroke-width="16"/><rect x="${f(x + 146)}" y="76" width="14" height="78" rx="6" fill="${INK}"/>`);
      p.cap(air ? (push < 8 ? "裡面是空氣，用力推推看" : push < 70 ? "空氣被擠在一起，變小了" : "推得越裡面越難推；放手，它會彈回來") : push < 8 ? "裡面是水，用力推推看" : "推不動！水幾乎不能壓縮");
    };
    seg(p.ctl, ["裝空氣", "裝水"], (i) => ((air = i === 0), show()), 0, "裡面裝什麼");
    const r = range(p.ctl, { min: 0, max: 100, value: 0, label: "用力推", text: () => "" }, (v) => ((push = v), show()));
    btn(p.ctl, "放手", () => r.set(0));
  };
  S.states = (root) => {
    const p = frame(root, 640, 320, "水的三態");
    const dots = Array.from({ length: 28 }, (_, i) => i);
    range(p.ctl, { min: -20, max: 120, step: 5, value: 20, label: "溫度", text: (v) => `攝氏 ${v} 度` }, (t) => {
      const ice = t < 0, gas = t >= 100;
      const pos = (i) => {
        if (ice) return [236 + (i % 7) * 28, 178 + Math.floor(i / 7) * 28];
        const k = gas ? 1 : Math.max(0, t / 100) * 0.35;
        const up = i / 28 < k;
        return up ? [150 + ((i * 137) % 340), 40 + ((i * 71) % 130)] : [210 + ((i * 89) % 220), 196 + ((i * 47) % 70)];
      };
      p.draw(`<path d="M190 120V270q0 16 16 16H434q16 0 16-16V120" fill="none" stroke="${INK}" stroke-width="6"/>${!ice && !gas ? `<path d="M194 186H446V270q0 12-12 12H206q-12 0-12-12z" fill="${WATER}" opacity=".6"/>` : ""}${ice ? `<rect x="220" y="162" width="200" height="118" rx="8" fill="#e4f1f7" stroke="${SKY}" stroke-width="3"/>` : ""}${dots.map((i) => { const [x, y] = pos(i); return `<circle cx="${x}" cy="${y}" r="9" fill="${SKY}"/>`; }).join("")}<g transform="translate(560 40)"><rect x="-12" width="24" height="200" rx="12" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cy="212" r="24" fill="${RED}" stroke="${INK}" stroke-width="4"/><rect x="-5" y="${f(190 - ((t + 20) / 140) * 176)}" width="10" height="${f(((t + 20) / 140) * 176 + 14)}" fill="${RED}"/></g>`);
      p.cap(ice ? "冰是固體：排得整整齊齊，有固定的形狀" : gas ? "沸騰了，水變成看不見的水蒸氣，跑到空氣裡" : t === 0 ? "0 度：冰開始融化，或水開始結冰" : t > 60 ? "水很熱，蒸發得比較快" : "水是液體：會流動，也會慢慢蒸發");
    });
  };
  S.moon = (root) => {
    const p = frame(root, 640, 340, "月亮的變化");
    range(p.ctl, { min: 1, max: 30, value: 8, label: "農曆幾號", text: (v) => `農曆${v === 1 ? "初一" : v < 11 ? "初" + "一二三四五六七八九十"[v - 1] : v < 20 ? "十" + "一二三四五六七八九"[v - 11] : v === 20 ? "二十" : v < 30 ? "二十" + "一二三四五六七八九"[v - 21] : "三十"}` }, (d) => {
      const a = ((d - 1) / 29.5) * 360, k = Math.cos(rad(a)), R = 120, right = a <= 180;
      // 亮的那一邊是半圓，另一邊是橢圓弧
      const rx = Math.abs(k) * R;
      const lit = right ? `M320 40A${R} ${R} 0 0 1 320 280A${f(rx)} ${R} 0 0 ${k > 0 ? 0 : 1} 320 40z` : `M320 40A${R} ${R} 0 0 0 320 280A${f(rx)} ${R} 0 0 ${k > 0 ? 1 : 0} 320 40z`;
      p.draw(`<path d="M0 0H640V340H0z" fill="#12303a"/>${[[60, 60], [120, 210], [560, 90], [510, 250], [80, 290], [590, 300]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join("")}<circle cx="320" cy="160" r="${R}" fill="#29454d"/>${d === 1 || d === 30 ? "" : `<path d="${lit}" fill="#f7e9b4"/>`}`);
      p.cap(d <= 1 || d >= 30 ? "看不見月亮：亮的那一面背對我們" : d < 6 ? "彎彎的眉月，傍晚在西邊" : d < 10 ? "上弦月：右半邊亮" : d < 14 ? "越來越圓" : d < 18 ? "滿月：亮的那一面整個對著我們" : d < 21 ? "開始變小了" : d < 25 ? "下弦月：左半邊亮" : "又變成彎彎的，清晨在東邊");
    });
  };
  S.mirror = (root) => {
    const p = frame(root, 640, 320, "光的反射");
    let goal = 35;
    const at = (a, r) => [320 + r * Math.sin(rad(a)), 280 - r * Math.cos(rad(a))];
    let r = null;
    const show = (a) => {
      const [x1, y1] = at(-a, 270), [x2, y2] = at(a, 250), [gx, gy] = at(goal, 232);
      const hit = Math.abs(a - goal) <= 2;
      p.draw(`<path d="M100 284H540" stroke="${SKY}" stroke-width="12"/><path d="M110 292l-12 14M170 292l-12 14M230 292l-12 14M290 292l-12 14M350 292l-12 14M410 292l-12 14M470 292l-12 14M530 292l-12 14" stroke="${SKY}" stroke-width="4"/><path d="M320 280V40" stroke="${GREY}" stroke-width="3" stroke-dasharray="6 9"/><path d="M${f(x1)} ${f(y1)}L320 280L${f(x2)} ${f(y2)}" fill="none" stroke="${SUN}" stroke-width="10" stroke-linejoin="round"/><g transform="translate(${f(x1)} ${f(y1)}) rotate(${-a + 180})"><rect x="-16" y="-10" width="32" height="46" rx="6" fill="${INK}"/></g><path transform="translate(${f(gx)} ${f(gy)}) scale(1.5)" d="M0-17l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="${hit ? RED : "#fff"}" stroke="${INK}" stroke-width="2.5"/>`);
      p.cap(hit ? "照到了！進來多斜，出去就多斜" : `光斜斜地進來 ${a} 度，就斜斜地出去 ${a} 度。轉一轉，照到星星`);
    };
    r = range(p.ctl, { min: 10, max: 70, value: 58, label: "手電筒的角度", text: (v) => `${v} 度` }, show);
    btn(p.ctl, "換一顆星星", () => {
      let n = goal;
      while (Math.abs(n - r.get()) < 8 || n === goal) n = 15 + Math.floor(Math.random() * 50);
      goal = n;
      show(r.get());
    });
  };
  S.circuit = (root) => {
    const p = frame(root, 640, 320, "電路");
    let kind = 0,
      on = true,
      out = false,
      rm = null;
    const bulb = (x, y, lit, bright, gone) => gone ? `<g transform="translate(${x} ${y})"><path d="M-26 0h14M12 0h14" stroke="${INK}" stroke-width="6"/>${T(0, 8, "拿掉", 18)}</g>` : `<g transform="translate(${x} ${y})">${lit ? `<circle r="${bright > 0.8 ? 52 : 38}" fill="${SUN}" opacity="${bright * 0.45}"/>` : ""}<circle r="26" fill="${lit ? (bright > 0.8 ? "#ffdf6b" : "#f3dfa0") : "#fff"}" stroke="${INK}" stroke-width="5"/><path d="M-10 6l7-14 6 14 7-14" fill="none" stroke="${INK}" stroke-width="3"/></g>`;
    const show = () => {
      const has = kind > 0 && out;
      const loop1 = on && (kind === 1 ? !has : true);
      const bright = kind === 1 ? 0.5 : 1;
      p.draw(
        `<path d="M110 250V90H530V250H380M260 250H110" fill="none" stroke="${INK}" stroke-width="6"/>${kind === 2 ? `<path d="M200 90V170H440V90" fill="none" stroke="${INK}" stroke-width="6"/>` : ""}` +
          `<g transform="translate(260 250)"><rect y="-26" width="104" height="52" rx="6" fill="${SUN}" stroke="${INK}" stroke-width="5"/><rect x="104" y="-11" width="14" height="22" fill="${INK}"/>${T(24, 9, "−", 30)}${T(84, 9, "＋", 26)}</g>` +
          `<g transform="translate(440 250)"><circle r="7" fill="${INK}"/><circle cx="60" r="7" fill="${INK}"/><path d="M0 0L${on ? "60 0" : "50-36"}" stroke="${RED}" stroke-width="8" stroke-linecap="round"/><rect x="4" y="-3" width="52" height="6" fill="#fffefa" ${on ? 'opacity="0"' : ""}/></g>` +
          (kind === 0 ? bulb(320, 90, loop1, 1) : kind === 1 ? bulb(230, 90, loop1, bright) + bulb(410, 90, loop1, bright, has) : bulb(320, 90, on, 1) + bulb(320, 170, on && !has, 1, has)),
      );
      p.cap(!on ? "開關打開了，電路斷掉，燈不亮" : kind === 0 ? "接成一圈，燈亮了" : kind === 1 ? (has ? "串聯：拿掉一個，另一個也不亮" : "串聯：兩個都亮，但是比較暗") : has ? "並聯：拿掉一個，另一個還是亮" : "並聯：各接各的，兩個都很亮");
    };
    seg(p.ctl, ["一個燈泡", "串聯", "並聯"], (i) => ((kind = i), (out = false), rm && rm.setAttribute("aria-pressed", "false"), rm && (rm.hidden = i === 0), show()), 0, "怎麼接");
    toggle(p.ctl, "開關接通", true, (v) => ((on = v), show()));
    rm = toggle(p.ctl, "拿掉一個燈泡", false, (v) => ((out = v), show()));
    rm.hidden = true;
  };
  S.insect = (root) => {
    const p = frame(root, 640, 280, "昆蟲的一生");
    const A = [
      [["卵", "產在葉子上，小小一顆"], ["幼蟲", "毛毛蟲一直吃葉子，脫皮長大"], ["蛹", "不吃不動，身體在裡面大改造"], ["成蟲", "蝴蝶飛出來，吸花蜜、產卵"]],
      [["卵", "產在土裡"], ["若蟲", "樣子像爸媽，只是還沒有長翅膀，脫皮長大"], ["成蟲", "翅膀長好了，可以飛、可以產卵"]],
    ];
    const leaf = `<path d="M120 210q200-90 400 0-200 70-400 0z" fill="#7fae63"/>`;
    const art = [
      [`${leaf}${[290, 320, 350].map((x) => `<ellipse cx="${x}" cy="196" rx="11" ry="14" fill="#fff6d8" stroke="${INK}" stroke-width="3"/>`).join("")}`, `${leaf}<g fill="${LEAF}" stroke="${INK}" stroke-width="3">${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${230 + i * 34}" cy="${176 - (i % 2) * 8}" r="22"/>`).join("")}</g><circle cx="412" cy="162" r="4" fill="${INK}"/>`, `<path d="M140 50H500" stroke="#7d5632" stroke-width="12" stroke-linecap="round"/><path d="M320 52v14q42 24 30 92-10 48-30 60-22-14-30-60-12-68 30-92z" fill="#a8b86a" stroke="${INK}" stroke-width="4"/><path d="M300 100q20 10 42 0M296 134q24 12 50 0M300 168q20 10 42 0" stroke="${INK}" stroke-width="3" fill="none"/>`, `<g stroke="${INK}" stroke-width="4"><path d="M314 140Q200 20 170 96T300 160zM326 140Q440 20 470 96T340 160z" fill="${RED}"/><path d="M314 156Q210 170 226 226T316 180zM326 156Q430 170 414 226T324 180z" fill="${SUN}"/><path d="M320 104V204" stroke-width="14" stroke-linecap="round"/><path d="M318 104q-10-30-30-36M322 104q10-30 30-36" fill="none"/></g>`],
      [`<path d="M0 190H640V280H0z" fill="${SOIL}"/>${[290, 312, 334, 356].map((x) => `<ellipse cx="${x}" cy="232" rx="9" ry="20" fill="#fff0cf" stroke="${INK}" stroke-width="3"/>`).join("")}`, `<g stroke="${INK}" stroke-width="4" fill="#8bb060"><ellipse cx="330" cy="170" rx="70" ry="22"/><circle cx="246" cy="160" r="22"/><path d="M360 176l44-60 30 88" fill="none" stroke-width="8"/><path d="M280 186l-14 34M310 190v32M238 140q-14-34-44-44M248 138q-2-34-24-54" fill="none"/></g><circle cx="240" cy="156" r="4.5" fill="${INK}"/>`, `<g stroke="${INK}" stroke-width="4" fill="#8bb060"><ellipse cx="330" cy="160" rx="120" ry="26"/><path d="M250 142Q400 96 500 158 380 176 250 160z" fill="#c4b06a"/><circle cx="196" cy="150" r="30"/><path d="M184 122q-18-44-62-56M198 120q-2-46-32-72" fill="none"/><path d="M380 170l56-84 40 124" fill="none" stroke-width="10"/><path d="M250 184l-20 44M300 188v44" fill="none"/></g><circle cx="188" cy="144" r="5" fill="${INK}"/>`],
    ];
    let kind = 0,
      set = null;
    const inner = el(`<div class="sc-ctl"></div>`);
    const steps = () => {
      inner.innerHTML = "";
      set = seg(inner, A[kind].map((x) => x[0]), (i) => {
        p.draw(art[kind][i]);
        p.cap(`${A[kind][i][0]}：${A[kind][i][1]}`);
      }, 0, "階段");
    };
    seg(p.ctl, ["蝴蝶（有蛹）", "蝗蟲（沒有蛹）"], (i) => ((kind = i), steps()), 0, "哪一種昆蟲");
    p.ctl.after(inner);
  };
  S.forecast = (root) => {
    const D = [["高溫 33 度，低溫 26 度，降雨機率 10%", ["帽子", "水壺"], "很熱、不太會下雨：防曬，多喝水"], ["高溫 17 度，低溫 12 度，降雨機率 80%", ["雨傘", "外套"], "又冷又濕：雨傘和外套都要"], ["高溫 31 度，低溫 26 度，降雨機率 70%，午後雷陣雨", ["雨傘", "水壺"], "白天熱、下午可能下雨：帶水，也帶傘"], ["高溫 15 度，低溫 10 度，降雨機率 10%", ["外套"], "很冷，但不太會下雨：穿外套"]];
    const ALL = ["雨傘", "外套", "帽子", "水壺"];
    const p = plain(root);
    let i = 0,
      on = new Set();
    const show = () => {
      on = new Set();
      p.body.innerHTML = `<div class="sc-cast"><small>明天的天氣</small><b>${D[i][0]}</b><div>${ALL.map((x) => `<button type="button" class="sc-tog" aria-pressed="false">${x}</button>`).join("")}</div></div>`;
      p.cap("書包裡要放什麼？選好再按檢查");
      p.body.querySelectorAll("button").forEach((b) => (b.onclick = () => {
        const v = !on.has(b.textContent);
        v ? on.add(b.textContent) : on.delete(b.textContent);
        b.setAttribute("aria-pressed", String(v));
      }));
    };
    btn(p.ctl, "檢查書包", () => {
      const miss = D[i][1].filter((x) => !on.has(x));
      p.cap(miss.length ? `還少了${miss.join("、")}。再看一次氣溫和降雨機率` : D[i][2]);
    }, "primary");
    btn(p.ctl, "換一天", () => ((i = (i + 1) % D.length), show()));
    show();
  };
  // 太陽的路線：用臺灣的緯度（北緯 24 度）和三個日子的太陽直射緯度真的算出來
  S.sunpath = (root) => {
    const p = frame(root, 640, 400, "太陽一天的路線");
    const PHI = rad(24), D = [["夏至", 23.44], ["春分、秋分", 0], ["冬至", -23.44]];
    let k = 0,
      hour = 9;
    const sun = (dec, H) => {
      const d = rad(dec), h = Math.asin(Math.sin(PHI) * Math.sin(d) + Math.cos(PHI) * Math.cos(d) * Math.cos(H));
      const e = -Math.cos(d) * Math.sin(H), n = Math.sin(d) * Math.cos(PHI) - Math.cos(d) * Math.cos(H) * Math.sin(PHI);
      return { h, e, n, z: Math.sin(h) };
    };
    const XY = (e, n, z) => [320 + e * 230, 290 - n * 78 - z * 240];
    const show = () => {
      const arc = (dec) => {
        let s = "";
        for (let H = -120; H <= 120; H += 3) {
          const q = sun(dec, rad(H));
          if (q.h < 0) continue;
          s += (s ? "L" : "M") + XY(q.e, q.n, q.z).map(f).join(" ");
        }
        return s;
      };
      const now = sun(D[k][1], rad((hour - 12) * 15)), up = now.h > 0.01;
      const [sx, sy] = XY(now.e, now.n, now.z), L0 = up ? Math.min(1.1, 0.24 / Math.tan(now.h)) : 0, m = Math.hypot(now.e, now.n) || 1;
      const [tx, ty] = XY((-now.e / m) * L0, (-now.n / m) * L0, 0);
      p.draw(`<ellipse cx="320" cy="290" rx="230" ry="78" fill="#d9e4bf" stroke="${INK}" stroke-width="3"/>${T(320, 204, "北", 24)}${T(320, 394, "南", 24)}${T(572, 298, "東", 24)}${T(68, 298, "西", 24)}${D.map((x, i) => `<path d="${arc(x[1])}" fill="none" stroke="${i === k ? RED : GREY}" stroke-width="${i === k ? 6 : 3}"/>`).join("")}${up ? `<path d="M320 290L${f(tx)} ${f(ty)}" stroke="${INK}" stroke-width="9" stroke-linecap="round" opacity=".6"/>` : ""}<path d="M320 290V232" stroke="${SOIL}" stroke-width="9" stroke-linecap="round"/>${up ? `<circle cx="${f(sx)}" cy="${f(sy)}" r="19" fill="${SUN}" stroke="${INK}" stroke-width="3"/>` : ""}`);
      const len = (Math.acos(-Math.tan(PHI) * Math.tan(rad(D[k][1]))) * 2 * 24) / (2 * Math.PI);
      p.cap(`${D[k][0]}：白天大約 ${f(len)} 小時，中午太陽的高度大約 ${Math.round(k === 0 ? 89 : 90 - 24 + D[k][1])} 度${up ? "" : "。現在太陽還沒升起，或已經下山"}`);
    };
    seg(p.ctl, D.map((x) => x[0]), (i) => ((k = i), show()), 0, "哪一天");
    range(p.ctl, { min: 5, max: 19, step: 0.5, value: 9, label: "幾點鐘", text: (v) => `${Math.floor(v)} 點${v % 1 ? "半" : ""}` }, (v) => ((hour = v), show()));
  };
  // 星座：亮星的位置照赤經、赤緯畫
  S.sky = (root) => {
    const p = frame(root, 640, 420, "四季的星座");
    const V = [
      { n: "夏天：天蠍座", c: [16.9, -31], s: 11.5, st: [[16.49, -26.4, "心宿二", -1], [16.09, -19.8], [16.0, -22.6], [15.98, -26.1], [16.35, -25.6], [16.6, -28.2], [16.84, -34.3], [16.87, -38], [16.9, -42.4], [17.2, -43.2], [17.62, -43], [17.79, -40.1], [17.71, -39], [17.56, -37.1]], l: [[1, 2], [2, 3], [2, 4], [4, 0], [0, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13]], t: "夏天晚上在南邊，像一個大鉤子。紅紅的亮星是心宿二" },
      { n: "夏天：織女和牽牛", c: [19.7, 27], s: 7.5, st: [[18.62, 38.8, "織女星"], [19.85, 8.9, "牽牛星"], [20.69, 45.3, "天津四", -1]], l: [[0, 1], [1, 2], [2, 0]], t: "夏天晚上快到頭頂的地方，三顆亮星連成一個大三角形" },
      { n: "冬天：獵戶座", c: [5.95, -4], s: 11, st: [[5.92, 7.4, "參宿四", -1], [5.42, 6.35], [5.53, -0.3], [5.6, -1.2], [5.68, -1.94], [5.8, -9.67], [5.24, -8.2, "參宿七"], [6.75, -16.7, "天狼星"]], l: [[0, 1], [0, 4], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 2]], t: "冬天晚上很好認：中間三顆星排成一條線，是獵人的腰帶。左下方最亮的是天狼星" },
      { n: "北邊：北極星", c: [12.6, 71], s: 8.6, polar: true, st: [[11.06, 61.75], [11.03, 56.4], [11.9, 53.7], [12.26, 57], [12.9, 55.96], [13.4, 54.9], [13.79, 49.3], [2.5, 89.26, "北極星"]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]], d: [[0, 7]], t: "北斗七星杓口的兩顆星連起來，往前延長五倍，就是北極星" },
    ];
    seg(p.ctl, V.map((x) => x.n), (i) => {
      const v = V[i];
      const at = ([ra, de]) => {
        if (v.polar) {
          const r = (90 - de) * v.s, a = rad(ra * 15 - 178);
          return [330 + r * Math.sin(a), 92 + r * Math.cos(a)];
        }
        return [320 - (ra - v.c[0]) * 15 * Math.cos(rad(v.c[1])) * v.s, 210 - (de - v.c[1]) * v.s];
      };
      const P = v.st.map(at);
      p.draw(`<path d="M0 0H640V420H0z" fill="#12303a"/>${Array.from({ length: 40 }, (_, k) => `<circle cx="${(k * 173) % 640}" cy="${(k * 97) % 420}" r="${1 + (k % 3) * 0.6}" fill="#fff" opacity=".5"/>`).join("")}${v.l.map(([a, b]) => `<path d="M${P[a].map(f).join(" ")}L${P[b].map(f).join(" ")}" stroke="#8fb7c4" stroke-width="2.5"/>`).join("")}${(v.d || []).map(([a, b]) => `<path d="M${P[a].map(f).join(" ")}L${P[b].map(f).join(" ")}" stroke="${SUN}" stroke-width="2.5" stroke-dasharray="6 8"/>`).join("")}${P.map(([x, y], k) => `<circle cx="${f(x)}" cy="${f(y)}" r="${v.st[k][2] ? 9 : 5.5}" fill="${v.st[k][2] === "心宿二" || v.st[k][2] === "參宿四" ? "#ff9b73" : "#fff6cf"}"/>${v.st[k][2] ? `<text x="${f(v.st[k][3] ? x - 16 : x + 16)}" y="${f(y + 7)}" font-size="22"${v.st[k][3] ? ' text-anchor="end"' : ""} fill="#f7e9b4">${v.st[k][2]}</text>` : ""}`).join("")}`);
      p.cap(v.t);
    }, 0, "看哪裡");
  };
  S.fire = (root) => {
    const p = frame(root, 640, 320, "燃燒的三個條件");
    const on = [true, true, true],
      N = ["可以燒的東西", "氧氣", "熱到燃點"],
      M = ["沒有可以燒的東西了，像關掉瓦斯", "隔開了氧氣，像蓋上鍋蓋", "溫度降到燃點以下，像用水澆"];
    const show = () => {
      const lit = on.every(Boolean);
      p.draw(`<path d="M0 270H640V320H0z" fill="#dcc99a"/>${on[0] ? `<rect x="284" y="150" width="72" height="122" rx="6" fill="#fff8e4" stroke="${INK}" stroke-width="4"/>` : `<ellipse cx="320" cy="268" rx="46" ry="9" fill="#fff8e4" stroke="${INK}" stroke-width="4"/>`}<path d="M320 ${on[0] ? 150 : 262}v-20" stroke="${INK}" stroke-width="5"/>${lit ? `<path d="M320 26q52 54 26 92-10 18-26 18t-26-18Q268 80 320 26z" fill="${RED}"/><path d="M320 66q24 28 12 50-5 10-12 10t-12-10q-12-22 12-50z" fill="${SUN}"/>` : `<path d="M320 118q-16-14 0-30t0-30 0-30" fill="none" stroke="${GREY}" stroke-width="6" stroke-linecap="round"/>`}${on[1] ? [[120, 90], [180, 170], [470, 80], [530, 160], [430, 210], [90, 210]].map(([x, y]) => `<g><circle cx="${x}" cy="${y}" r="20" fill="#dcebf2" stroke="${SKY}" stroke-width="3"/>${T(x, y + 7, "氧", 19)}</g>`).join("") : `<path d="M236 274V40q0-20 20-20H384q20 0 20 20V274" fill="none" stroke="${SKY}" stroke-width="7"/>`}`);
      p.cap(lit ? "三樣都有，火燒起來了。拿掉一樣試試看" : "火熄了：" + on.map((v, i) => (v ? "" : M[i])).filter(Boolean).join("；"));
    };
    N.forEach((x, i) => toggle(p.ctl, x, true, (v) => ((on[i] = v), show())));
    show();
  };
  S.litmus = (root) => {
    const p = frame(root, 640, 320, "石蕊試紙");
    const Q = [["醋", 0], ["檸檬汁", 0], ["食鹽水", 1], ["糖水", 1], ["小蘇打水", 2], ["肥皂水", 2]];
    const B = "#3f6fae", R = "#cf4a4a", CAB = ["#d9466f", "#7d4fa0", "#3f8f7a"];
    seg(p.ctl, Q.map((x) => x[0]), (i) => {
      const k = Q[i][1];
      const strip = (x, base, tip, name) => `<g transform="translate(${x} 30)"><rect width="46" height="96" fill="${base}"/><rect y="96" width="46" height="84" fill="${tip}"/><rect width="46" height="180" fill="none" stroke="${INK}" stroke-width="3"/>${T(23, 206, "", 1)}</g>${T(x + 23, 24, name, 20)}`;
      p.draw(`<path d="M150 150V270q0 24 24 24H326q24 0 24-24V150" fill="none" stroke="${INK}" stroke-width="6"/><path d="M154 176H346V268q0 22-22 22H176q-22 0-22-22z" fill="${WATER}" opacity=".5"/>${strip(176, B, k === 0 ? R : B, "藍色試紙")}${strip(278, R, k === 2 ? B : R, "紅色試紙")}<g transform="translate(450 110)"><path d="M0 0V130q0 34 34 34h26q34 0 34-34V0" fill="${CAB[k]}" stroke="${INK}" stroke-width="6"/></g>${T(497, 90, "紫色高麗菜汁", 20)}${T(250, 278, Q[i][0], 24)}`);
      p.cap(`${Q[i][0]}是${["酸性：藍色試紙變紅", "中性：兩種試紙都不變色", "鹼性：紅色試紙變藍"][k]}`);
    }, 0, "放哪一種水溶液");
  };
  S.friction = (root) => {
    const p = frame(root, 640, 240, "摩擦力");
    const G = [["光滑的木地板", "#e2b877", 520], ["短短的草地", "#8fb56b", 260], ["軟軟的沙地", "#dcc99a", 110]];
    const best = [0, 0, 0];
    let k = 0,
      raf = 0;
    const show = (x) => p.draw(`<path d="M0 170H640V240H0z" fill="${G[k][1]}"/>${k === 1 ? Array.from({ length: 40 }, (_, i) => `<path d="M${i * 16 + 6} 172l3-13 3 13" stroke="${LEAF}" stroke-width="3" fill="none"/>`).join("") : ""}${best.map((b, i) => (b ? `<path d="M${50 + b} 170v-${26 + i * 24}" stroke="${INK}" stroke-width="3"/>${T(50 + b, 136 - i * 24, G[i][0].slice(-2), 18)}` : "")).join("")}<g transform="translate(${f(50 + x)} 148) rotate(${f(x * 2.6)})"><circle r="22" fill="${RED}" stroke="${INK}" stroke-width="4"/><path d="M-22 0h44" stroke="#fff" stroke-width="4"/></g>`);
    seg(p.ctl, G.map((x) => x[0]), (i) => (cancelAnimationFrame(raf), (k = i), show(0), p.cap("用一樣的力推，球會滾多遠？")), 0, "地面");
    btn(p.ctl, "推一下", () => {
      cancelAnimationFrame(raf);
      const d = G[k][2], t0 = performance.now(), T0 = still() ? 1 : 900 + d * 2.4;
      const step = (t) => {
        if (!root.isConnected) return;
        const u = Math.min(1, (t - t0) / T0);
        show(d * (1 - (1 - u) * (1 - u)));
        if (u < 1) raf = requestAnimationFrame(step);
        else {
          best[k] = d;
          show(d);
          p.cap(best.every(Boolean) ? "地面越粗糙，摩擦力越大，球越快停下來" : `在${G[k][0]}停在這裡。換一種地面再推`);
        }
      };
      raf = requestAnimationFrame(step);
    }, "primary");
  };
  let audio = null;
  S.wave = (root) => {
    const p = frame(root, 640, 240, "聲音的波");
    let big = 60,
      fast = 5;
    const show = () => {
      let d = "";
      for (let x = 0; x <= 600; x += 3) d += (d ? "L" : "M") + (20 + x) + " " + f(120 - (big * Math.sin((x / 600) * fast * 2 * Math.PI)));
      p.draw(`<path d="M20 120H620" stroke="${GREY}" stroke-width="2"/><path d="${d}" fill="none" stroke="${SKY}" stroke-width="7" stroke-linejoin="round"/>`);
      p.cap(`${big > 66 ? "振動很大，很大聲" : big > 33 ? "不大不小" : "振動很小，很小聲"}；${fast > 8 ? "振動很快，聲音很高" : fast > 4 ? "不高不低" : "振動很慢，聲音很低"}`);
    };
    range(p.ctl, { min: 10, max: 100, value: 60, label: "振動的大小", text: () => "" }, (v) => ((big = v), show()));
    range(p.ctl, { min: 2, max: 12, value: 5, label: "振動的快慢", text: () => "" }, (v) => ((fast = v), show()));
    btn(p.ctl, `${c.icon("speaker")}聽聽看`, () => {
      const A = g.AudioContext || g.webkitAudioContext;
      if (!A) return p.cap("這台裝置不能發出這個聲音");
      audio = audio || new A();
      audio.resume && audio.resume();
      const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime;
      o.type = "triangle";
      o.frequency.value = 110 * Math.pow(2, (fast - 2) / 3);
      v.gain.setValueAtTime(0, t);
      v.gain.linearRampToValueAtTime((big / 100) * 0.35, t + 0.04);
      v.gain.linearRampToValueAtTime(0, t + 1.1);
      o.connect(v).connect(audio.destination);
      o.start(t);
      o.stop(t + 1.15);
    }, "primary");
  };
  S.heat = (root) => {
    const p = frame(root, 640, 320, "熱怎麼傳");
    const dash = (n) => (still() ? "" : `<animate attributeName="stroke-dashoffset" from="${n}" to="0" dur="1.6s" repeatCount="indefinite"/>`);
    seg(p.ctl, ["傳導", "對流", "輻射"], (i) => {
      const fire = (x, y) => `<path transform="translate(${x} ${y})" d="M0-52q34 34 18 60Q12 20 0 20T-18 8Q-34-18 0-52z" fill="${RED}"/>`;
      p.draw(
        i === 0
          ? `<defs><linearGradient id="scg"><stop offset="0" stop-color="${RED}"/><stop offset=".55" stop-color="${SUN}"/><stop offset="1" stop-color="#cdd6d8"/></linearGradient></defs>${fire(120, 270)}<rect x="96" y="172" width="440" height="30" rx="15" fill="url(#scg)" stroke="${INK}" stroke-width="4"/><path d="M190 150H470" stroke="${RED}" stroke-width="7" stroke-dasharray="26 18">${dash(44)}</path><path d="M470 136l26 14-26 14z" fill="${RED}"/>${T(320, 250, "一個接一個往旁邊傳", 24)}`
          : i === 1
            ? `<path d="M180 60V240q0 20 20 20H440q20 0 20-20V60" fill="${WATER}" fill-opacity=".45" stroke="${INK}" stroke-width="6"/>${fire(320, 316)}<path d="M320 236V100Q320 76 296 76H240Q214 76 214 102V210Q214 236 240 236H300M320 100Q320 76 344 76H400Q426 76 426 102V210Q426 236 400 236H340" fill="none" stroke="${RED}" stroke-width="7" stroke-dasharray="20 16">${dash(36)}</path>${T(320, 40, "熱的往上，冷的下來補位", 24)}`
            : `<circle cx="110" cy="110" r="58" fill="${SUN}" stroke="${INK}" stroke-width="4"/>${[0, 1, 2].map((k) => `<path d="M190 ${110 + k * 34}q20-22 40 0t40 0 40 0 40 0 40 0 40 0" fill="none" stroke="${RED}" stroke-width="6" stroke-dasharray="22 12">${dash(34)}</path>`).join("")}${kid(528, 256, SKY, 1, 0)}${T(320, 290, "中間沒有東西，熱也傳得過去", 24)}`,
      );
      p.cap(["傳導：熱沿著東西傳過去，金屬傳得最快", "對流：水和空氣流動，把熱帶走", "輻射：太陽、火爐的熱，不用靠東西就傳過來"][i]);
    }, 0, "傳熱的方法");
  };
  S.river = (root) => {
    const p = frame(root, 640, 320, "河流的上中下游");
    const V = [["上游", "M0 0L250 250H390L640 0V320H0z", [[270, 222, 34, 0], [330, 214, 42, 1], [376, 230, 26, 0]], "坡陡、水急，把河谷切得又窄又深。石頭又大又有稜角"], ["中游", "M0 90L170 250H470L640 90V320H0z", [[230, 236, 24, 2], [290, 230, 22, 2], [350, 238, 26, 2], [410, 232, 20, 2]], "坡變緩，一邊侵蝕一邊堆積。石頭被磨得比較圓"], ["下游", "M0 190L80 246H560L640 190V320H0z", Array.from({ length: 12 }, (_, i) => [120 + i * 36, 240 - (i % 2) * 5, 9, 2]), "地勢平、水流慢，沙子堆下來。石頭又小又圓"]];
    seg(p.ctl, V.map((x) => x[0]), (i) => {
      const [, land, rocks, t] = V[i];
      const y = [190, 200, 218][i];
      p.draw(`<path d="M0 0H640V320H0z" fill="#dcebf2"/><path d="M${[185, 116, 40][i]} ${y}H${[455, 524, 600][i]}V262H${[185, 116, 40][i]}z" fill="${WATER}"/><path d="${land}" fill="${SOIL}"/>${rocks.map(([x, yy, r, k]) => (k === 2 ? `<ellipse cx="${x}" cy="${yy}" rx="${r}" ry="${r * 0.72}" fill="#b8b3a2" stroke="${INK}" stroke-width="3"/>` : `<path d="M${x - r} ${yy + r * 0.6}l${r * 0.4}-${r * 1.3} ${r * 0.9}-${r * 0.2} ${r * 0.8} ${r * 0.9} -${r * 0.3} ${r * 0.7}z" fill="#b8b3a2" stroke="${INK}" stroke-width="3"/>`)).join("")}`);
      p.cap(`${V[i][0]}：${t}`);
    }, 0, "河流的哪一段");
  };
  S.coil = (root) => {
    const p = frame(root, 640, 330, "電磁鐵");
    let turns = 20,
      cells = 1,
      on = true,
      rev = false;
    const show = () => {
      const n = on ? Math.round((turns / 10) * cells * 1.5) : 0, w = turns / 2;
      p.draw(
        `<g transform="translate(150 70)"><rect x="-18" y="-12" width="14" height="64" fill="${INK}"/><rect x="-6" width="300" height="40" fill="#b8bec0" stroke="${INK}" stroke-width="4"/><path d="M294 0l40 20-40 20z" fill="#b8bec0" stroke="${INK}" stroke-width="4"/>${Array.from({ length: w }, (_, i) => `<path d="M${f(20 + i * (240 / w))} -8q9 28 0 56" stroke="${RED}" stroke-width="${f(Math.min(7, 150 / w))}" fill="none"/>`).join("")}</g>${on ? T(130, 40, rev ? "S" : "N", 30, `fill="${rev ? SKY : RED}" font-weight="700"`) + T(486, 62, rev ? "N" : "S", 30, `fill="${rev ? RED : SKY}" font-weight="700"`) : ""}` +
          Array.from({ length: n }, (_, i) => `<g transform="translate(${470 + ((i * 29) % 58) - 26} ${108 + Math.floor(i / 2) * 15}) rotate(${(i * 37) % 60 - 30})"><path d="M-5-10v18a5 5 0 0 0 10 0v-20a7 7 0 0 0-14 0v18" fill="none" stroke="#6b7a7d" stroke-width="3"/></g>`).join("") +
          `<g transform="translate(150 240)">${Array.from({ length: cells }, (_, i) => `<g transform="translate(${i * 86} 0)"><rect width="70" height="38" rx="5" fill="${SUN}" stroke="${INK}" stroke-width="4"/><rect x="70" y="10" width="10" height="18" fill="${INK}"/></g>`).join("")}</g><path d="M166 118V180H130V260H150M410 118V200H${156 + cells * 86}V260H${146 + cells * 86}" fill="none" stroke="${RED}" stroke-width="4"/>`,
      );
      p.cap(on ? `吸起大約 ${n} 個迴紋針${n >= 15 ? "，變得很強" : ""}` : "沒有通電，磁力不見了，迴紋針都掉下來");
    };
    range(p.ctl, { min: 10, max: 50, step: 10, value: 20, label: "繞幾圈", text: (v) => `${v} 圈` }, (v) => ((turns = v), show()));
    range(p.ctl, { min: 1, max: 3, value: 1, label: "電池", text: (v) => `${v} 顆串聯` }, (v) => ((cells = v), show()));
    toggle(p.ctl, "通電", true, (v) => ((on = v), show()));
    toggle(p.ctl, "電池反過來接", false, (v) => ((rev = v), show()));
  };
  S.lever = (root) => {
    const p = frame(root, 640, 280, "翹翹板");
    let a = 3,
      b = 3;
    const show = () => {
      const d = 20 * a - 60 * b, t = Math.max(-13, Math.min(13, -d * 0.12)), eq = d === 0;
      p.draw(`<path d="M0 240H640V280H0z" fill="#9dba7c"/><path d="M320 168L282 240H358z" fill="${INK}"/><g transform="translate(320 164) rotate(${f(t)})"><rect x="-290" y="-7" width="580" height="14" rx="7" fill="${SOIL}" stroke="${INK}" stroke-width="3"/>${[1, 2, 3, 4, 5, 6].map((k) => `<path d="M${k * 46} -7v14M-${k * 46} -7v14" stroke="${INK}" stroke-width="2"/>`).join("")}${kid(-a * 46, -6, RED, 0.5)}${kid(b * 46, -6, SKY, 0.8, 0)}</g>${T(Math.max(74, Math.min(236, 320 - a * 46)), 268, "妹妹 20 公斤", 21)}${T(Math.min(566, Math.max(404, 320 + b * 46)), 268, "爸爸 60 公斤", 21)}`);
      p.cap(eq ? "平衡了！離支點三倍遠，三分之一的重量就撐得住" : d > 0 ? "妹妹把爸爸翹起來了！" : "爸爸那邊比較低。讓爸爸坐近一點，妹妹坐遠一點");
    };
    range(p.ctl, { min: 1, max: 6, value: 3, label: "妹妹離中間", text: (v) => `${v} 格` }, (v) => ((a = v), show()));
    range(p.ctl, { min: 1, max: 6, value: 3, label: "爸爸離中間", text: (v) => `${v} 格` }, (v) => ((b = v), show()));
  };
  S.chain = (root) => {
    const N = ["稻子", "蝗蟲", "青蛙", "蛇", "老鷹"];
    const p = plain(root);
    // 拿掉一種：被牠吃的會變多，吃牠的會變少，再往兩邊影響
    const effect = (gone, i) => {
      if (i === gone) return 0;
      const d = Math.abs(i - gone);
      return i < gone ? (d % 2 ? 1 : -1) : -1;
    };
    p.body.innerHTML = `<div class="sc-chain">${N.map((x, i) => `<button type="button"><b>${x}</b><span></span></button>${i < 4 ? "<i aria-hidden='true'>→</i>" : ""}`).join("")}</div>`;
    const bs = Array.from(p.body.querySelectorAll("button"));
    const show = (gone) => {
      bs.forEach((b, i) => {
        const e = gone === null ? 2 : effect(gone, i);
        b.dataset.e = e;
        b.lastElementChild.textContent = e === 2 ? "" : e === 0 ? "不見了" : e > 0 ? "變多" : "變少";
      });
      p.cap(gone === null ? "箭頭指向吃它的動物。點一種，看看它不見了會怎樣" : `${N[gone]}不見了：${bs.map((b, i) => (i === gone ? "" : `${N[i]}${b.lastElementChild.textContent}`)).filter(Boolean).join("，")}`);
    };
    bs.forEach((b, i) => (b.onclick = () => show(i)));
    btn(p.ctl, "全部回來", () => show(null));
    show(null);
  };
  S.cycle = (root) => {
    const p = frame(root, 640, 360, "水循環");
    const V = [["蒸發", "太陽曬熱海水，水變成看不見的水蒸氣，往上跑"], ["變成雲", "上面比較冷，水蒸氣凝結成小水滴，聚成雲"], ["下雨", "水滴越聚越大，就變成雨落下來"], ["流回大海", "雨水流進河裡，也滲進土裡，最後回到大海"]];
    const arrow = (d, on) => `<path d="${d}" fill="none" stroke="${on ? RED : GREY}" stroke-width="${on ? 9 : 5}" stroke-linecap="round" stroke-dasharray="${on ? "18 14" : "4 12"}">${on && !still() ? `<animate attributeName="stroke-dashoffset" from="32" to="0" dur="1.2s" repeatCount="indefinite"/>` : ""}</path>`;
    seg(p.ctl, V.map((x) => x[0]), (i) => {
      p.draw(`<path d="M0 0H640V360H0z" fill="#dcebf2"/><circle cx="560" cy="60" r="40" fill="${SUN}"/><path d="M0 270L130 90 250 210 330 270V360H0z" fill="#9dba7c"/><path d="M130 90l34 52h-62z" fill="#fff"/><path d="M300 262Q360 290 640 276V360H270z" fill="${SKY}"/><path d="M190 190Q230 250 330 290" fill="none" stroke="${SKY}" stroke-width="${i === 3 ? 14 : 8}"/><g fill="#fff" opacity="${i >= 1 && i <= 2 ? 1 : 0.65}"><circle cx="220" cy="66" r="32"/><circle cx="262" cy="52" r="40"/><circle cx="306" cy="68" r="30"/><rect x="214" y="66" width="98" height="32" rx="16"/></g>${i === 2 ? [226, 250, 274, 298].map((x) => `<path d="M${x} 112l-10 30M${x + 6} 156l-10 30" stroke="${SKY}" stroke-width="5" stroke-linecap="round"/>`).join("") : ""}${arrow("M500 262Q510 180 490 110", i === 0)}${arrow("M470 86Q410 50 340 58", i === 1)}${arrow("M196 206Q240 262 330 300", i === 3)}`);
      p.cap(V[i][1]);
    }, 0, "水現在到哪裡");
  };

  // ---------- 社會 ----------
  S.vote = (root, names) => {
    const p = plain(root);
    const n = names.map(() => 0),
      ALL = 25;
    p.body.innerHTML = `<div class="sc-vote">${names.map((x) => `<button type="button"><b>${c.E(x)}</b><i></i><span>0</span></button>`).join("")}</div>`;
    const bs = Array.from(p.body.querySelectorAll("button"));
    const show = () => {
      const sum = n.reduce((a, b) => a + b, 0), top = Math.max(...n), win = names.filter((_, i) => n[i] === top);
      bs.forEach((b, i) => {
        b.style.setProperty("--n", n[i]);
        b.lastElementChild.textContent = n[i];
      });
      p.cap(!sum ? "全班 25 人，點一個選項就投一票" : sum < ALL ? `已經投了 ${sum} 票，還有 ${ALL - sum} 個人` : win.length > 1 ? "同票了！可以再討論一次，或只選最高的重新投票" : `「${win[0]}」最多票。照結果做，也要聽聽其他 ${ALL - top} 個人的想法`);
    };
    bs.forEach((b, i) => (b.onclick = () => n.reduce((a, x) => a + x, 0) < ALL && (n[i]++, show())));
    btn(p.ctl, "讓大家投完", () => {
      while (n.reduce((a, x) => a + x, 0) < ALL) n[Math.floor(Math.random() * n.length)]++;
      show();
    });
    btn(p.ctl, "重新投票", () => (n.fill(0), show()));
    show();
  };
  S.shop = (root) => {
    const A = [["午餐", 60, 1], ["鉛筆（舊的寫完了）", 10, 1], ["貼紙", 25, 0], ["扭蛋", 30, 0], ["飲料", 20, 0], ["存起來", 20, 2]];
    const p = plain(root);
    const on = new Set();
    p.body.innerHTML = `<div class="sc-shop">${A.map((x) => `<button type="button" class="sc-tog" aria-pressed="false"><b>${x[0]}</b><span>${x[1]} 元</span></button>`).join("")}</div>`;
    const show = () => {
      const sum = [...on].reduce((a, i) => a + A[i][1], 0);
      const need = A.every((x, i) => x[2] !== 1 || on.has(i));
      p.cap(sum > 100 ? `一共 ${sum} 元，超過了！拿掉一樣` : `用了 ${sum} 元，剩 ${100 - sum} 元。${!on.size ? "你有 100 元，想買什麼？" : !need ? "需要的都買了嗎？" : on.has(5) ? "需要的先買，還存了一點，很好" : "需要的都有了，剩下的可以存起來"}`);
    };
    p.body.querySelectorAll("button").forEach((b, i) => (b.onclick = () => {
      on.has(i) ? on.delete(i) : on.add(i);
      b.setAttribute("aria-pressed", String(on.has(i)));
      show();
    }));
    show();
  };
  S.town = (root) => {
    const P = [["車站", 2, 2, "#d2522e"], ["學校", 4, 2, "#2f6c8f"], ["圖書館", 2, 0, "#8a5a0e"], ["公園", 0, 2, "#4f8a4a"], ["醫院", 2, 4, "#6b4a7a"]];
    const DIR = ["北邊", "南邊", "東邊", "西邊"];
    const p = frame(root, 640, 420, "小鎮地圖");
    let a = 0,
      b = 1;
    const map = () => p.draw(`<path d="M110 10H530V410H110z" fill="#f1ead8"/>${[0, 1, 2, 3, 4].map((i) => `<path d="M${150 + i * 85} 10V410M110 ${40 + i * 85}H530" stroke="#fff" stroke-width="${i === 2 ? 26 : 14}"/>`).join("")}${P.map(([n, x, y, col], i) => `<g transform="translate(${150 + x * 85} ${40 + y * 85})"><rect x="-39" y="-25" width="78" height="50" rx="5" fill="${col}" stroke="${i === a || i === b ? INK : "none"}" stroke-width="5"/>${T(0, 8, n, 21, `fill="#fff"`)}</g>`).join("")}<g transform="translate(585 66)"><path d="M0-40l14 44-14-10-14 10z" fill="${INK}"/>${T(0, 34, "北", 24)}</g>`);
    const ask = () => {
      do {
        a = Math.floor(Math.random() * P.length);
        b = Math.floor(Math.random() * P.length);
      } while (a === b || (P[a][1] !== P[b][1] && P[a][2] !== P[b][2]));
      map();
      p.cap(`${P[b][0]}在${P[a][0]}的哪一邊？`);
    };
    DIR.forEach((n, i) => btn(p.ctl, n, () => {
      const dx = P[b][1] - P[a][1], dy = P[b][2] - P[a][2], ok = dx === 0 ? (dy < 0 ? 0 : 1) : dx > 0 ? 2 : 3;
      if (i === ok) {
        p.cap(`對，${P[b][0]}在${P[a][0]}的${n}。反過來，${P[a][0]}在${P[b][0]}的${DIR[ok ^ 1]}`);
        clearTimeout(ask.t);
        ask.t = setTimeout(() => root.isConnected && ask(), 3200);
      } else p.cap(`再看一次：先找到${P[a][0]}，再看${P[b][0]}在它的哪一邊。上面是北`);
    }));
    ask();
  };
  S.terrain = (root) => {
    const p = frame(root, 640, 280, "五種地形");
    const V = [["平原", "M0 200H640V280H0z", "又平又大，適合種稻、蓋房子", `<g fill="${LEAF}">${Array.from({ length: 26 }, (_, i) => `<path d="M${20 + i * 24} 200l4-20 4 20z"/>`).join("")}</g>`], ["盆地", "M0 40L150 210H490L640 40V280H0z", "四周高、中間低，像一個盆子", `<g fill="#fff" stroke="${INK}" stroke-width="3">${[250, 300, 350].map((x, i) => `<rect x="${x}" y="${160 - i * 12}" width="36" height="${50 + i * 12}"/>`).join("")}</g>`], ["丘陵", "M0 210Q80 110 170 180T330 170 480 180 640 160V280H0z", "矮矮的、坡比較緩，可以種茶、種水果", `<g fill="none" stroke="${LEAF}" stroke-width="7" stroke-linecap="round"><path d="M56 170q26-18 52 0M210 190q26-14 52 0M400 184q24-14 48 0M556 176q22-12 44 0"/></g>`], ["山地", "M0 230L120 90 190 150 320 30 450 160 530 90 640 210V280H0z", "又高又陡，要保護森林和水源", `<path d="M320 30l40 40-24-6-18 16-14-18-20 8z" fill="#fff"/>`], ["海岸", "M0 150H260Q330 170 380 230V280H0z", "靠近大海，可以捕魚，也有漂亮的風景", `<path d="M360 214H640V280H376z" fill="${SKY}"/><path d="M470 210h90l-16 26h-58z" fill="${RED}"/><path d="M514 210v-56l36 46z" fill="#fff" stroke="${INK}" stroke-width="3"/>`]];
    seg(p.ctl, V.map((x) => x[0]), (i) => {
      p.draw(`<path d="M0 0H640V280H0z" fill="#dcebf2"/><path d="${V[i][1]}" fill="${i === 3 ? "#7f9a6a" : i === 4 ? "#dcc99a" : "#b9c98a"}" stroke="${INK}" stroke-width="4"/>${V[i][3]}`);
      p.cap(`${V[i][0]}：${V[i][2]}`);
    }, 0, "地形");
  };
  S.twmap = (root, kind) => {
    const D = L.LandData;
    const p = frame(root, 640, 610, "臺灣的地圖");
    const X = (lon) => 325 + (lon - 121) * 137.5, Y = (lat) => 294 - (lat - 23.65) * 150;
    const poly = (list) => "M" + list.map(([a, b]) => `${f(X(a))} ${f(Y(b))}`).join("L") + "z";
    const land = D ? `<path d="${poly(D.outline)}" fill="#cfdcae" stroke="${INK}" stroke-width="3"/>${(D.islands || []).map((x) => `<path d="${poly(x.pts)}" fill="#cfdcae" stroke="${INK}" stroke-width="2"/>`).join("")}` : "";
    const V = kind === "where"
      ? [["四周的海", "東邊是太平洋，西邊是臺灣海峽，南邊是巴士海峽", `${T(548, 300, "太平洋", 30, `fill="${SKY}"`)}${T(128, 190, "臺灣海峽", 30, `fill="${SKY}"`)}${T(326, 596, "巴士海峽", 28, `fill="${SKY}"`)}`], ["經線和緯線", "直的是經線，橫的是緯線。臺灣本島大約在東經 120 到 122 度、北緯 22 到 25 度", [120, 121, 122].map((a) => `<path d="M${X(a)} 0V610" stroke="${RED}" stroke-width="2.5" stroke-dasharray="7 7"/>${T(X(a) + 34, 26, `東經 ${a}`, 18)}`).join("") + [22, 23, 24, 25].map((a) => `<path d="M0 ${f(Y(a))}H640" stroke="${SKY}" stroke-width="2.5" stroke-dasharray="7 7"/>${T(46, Y(a) - 8, `北緯 ${a}`, 18)}`).join("")], ["北回歸線", "北緯 23.5 度，經過嘉義和花蓮。夏至那天中午，太陽幾乎在頭頂", `<path d="M0 ${f(Y(23.44))}H640" stroke="${RED}" stroke-width="5"/>${T(540, Y(23.44) - 12, "北回歸線", 24, `fill="${RED}"`)}<circle cx="${f(X(120.42))}" cy="${f(Y(23.44))}" r="8" fill="${INK}"/><circle cx="${f(X(121.45))}" cy="${f(Y(23.44))}" r="8" fill="${INK}"/>${T(X(120.42) - 6, Y(23.44) + 32, "嘉義", 20)}${T(X(121.45) + 40, Y(23.44) + 32, "花蓮", 20)}`]]
      : [["高山", "玉山 3952 公尺，是臺灣最高的山。高山都在中間", `<path d="M${f(X(121.42))} ${f(Y(24.55))}L${f(X(121.28))} ${f(Y(24.2))} ${f(X(121.1))} ${f(Y(23.8))} ${f(X(120.96))} ${f(Y(23.47))} ${f(X(120.86))} ${f(Y(23))} ${f(X(120.76))} ${f(Y(22.6))}" fill="none" stroke="#8d7a55" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/><path transform="translate(${f(X(120.957))} ${f(Y(23.47))})" d="M0-16l15 24h-30z" fill="${RED}"/><path d="M${f(X(120.957) + 14)} ${f(Y(23.47))}H470" stroke="${INK}" stroke-width="3"/>${T(512, Y(23.47) + 9, "玉山", 28)}`], ["平原和盆地", "嘉南平原最大，種很多稻米。臺北盆地四周有山", `<ellipse cx="${f(X(120.32))}" cy="${f(Y(23.4))}" rx="23" ry="66" transform="rotate(10 ${f(X(120.32))} ${f(Y(23.4))})" fill="${SUN}" opacity=".75"/><path d="M${f(X(120.24))} ${f(Y(23.2))}L176 398" stroke="${INK}" stroke-width="3"/>${T(118, 414, "嘉南平原", 26)}<circle cx="${f(X(121.5))}" cy="${f(Y(25.05))}" r="14" fill="${SUN}"/>${T(X(121.5) - 104, Y(25.05) - 14, "臺北盆地", 26)}`], ["最長的河", "濁水溪大約 186 公里。從高山很快流到海，又短又急", `<path d="M${f(X(121.28))} ${f(Y(24.12))}L${f(X(121.14))} ${f(Y(23.96))} ${f(X(120.92))} ${f(Y(23.82))} ${f(X(120.68))} ${f(Y(23.81))} ${f(X(120.45))} ${f(Y(23.83))} ${f(X(120.24))} ${f(Y(23.84))}" fill="none" stroke="${SKY}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>${T(X(120.24) - 58, Y(23.84) - 14, "濁水溪", 26)}`]];
    seg(p.ctl, V.map((x) => x[0]), (i) => (p.draw(`<path d="M0 0H640V610H0z" fill="#dcebf2"/>${land}${V[i][2]}`), p.cap(V[i][1])), 0, "看什麼");
  };
  S.dig = (root) => {
    const V = [["一堆貝殼", "住在這裡的人常吃貝類，可能離海邊不遠"], ["磨過的石斧", "他們會磨石頭做工具，用來砍樹、耕種"], ["破掉的陶罐", "他們會用土燒成容器，可以煮東西、裝水"], ["煉鐵的爐渣", "他們會煉鐵，做出更堅固的工具"], ["玻璃珠子", "可能是和很遠的地方交換來的"]];
    const p = frame(root, 640, 300, "考古現場");
    const open = new Set();
    const A = [(x, y) => `<g fill="#fff3dc" stroke="${INK}" stroke-width="3">${[0, 1, 2, 3].map((k) => `<path d="M${x - 34 + k * 20} ${y + (k % 2) * 12}q12-24 24 0-12 12-24 0z"/>`).join("")}</g>`, (x, y) => `<path d="M${x - 26} ${y + 20}l10-46q16-10 32 0l10 46q-26 12-52 0z" fill="#8e9a94" stroke="${INK}" stroke-width="3"/>`, (x, y) => `<path d="M${x - 24} ${y - 20}h48l-8 10q22 34-16 40-38-6-16-40z" fill="${RED}" stroke="${INK}" stroke-width="3"/><path d="M${x} ${y - 20}l-6 20 10 10" stroke="${INK}" stroke-width="3" fill="none"/>`, (x, y) => `<path d="M${x - 30} ${y + 16}l12-30 20-4 20 12 8 22z" fill="#4a4f4d" stroke="${INK}" stroke-width="3"/>`, (x, y) => `<g stroke="${INK}" stroke-width="3">${[0, 1, 2, 3, 4].map((k) => `<circle cx="${x - 28 + k * 14}" cy="${y + Math.abs(k - 2) * -5 + 8}" r="8" fill="${[SKY, LEAF, SUN, LEAF, SKY][k]}"/>`).join("")}</g>`];
    const at = [[92, 200], [214, 236], [326, 196], [440, 238], [556, 200]];
    const show = () => p.draw(`<path d="M0 0H640V110H0z" fill="#dcebf2"/><path d="M0 110H640V300H0z" fill="${SOIL}"/><path d="M0 160H640M0 270H640" stroke="#7d5632" stroke-width="3" stroke-dasharray="14 10"/>${at.map(([x, y], i) => (open.has(i) ? `<ellipse cx="${x}" cy="${y}" rx="54" ry="38" fill="#c99b6a"/>${A[i](x, y)}` : `<ellipse cx="${x}" cy="${y}" rx="34" ry="22" fill="#8c6038"/>${T(x, y + 9, "？", 28, `fill="#fff"`)}`)).join("")}`);
    V.forEach((x, i) => {
      const b = btn(p.ctl, `挖 ${i + 1}`, () => {
        open.add(i);
        b.textContent = x[0];
        show();
        p.cap(`挖到${x[0]}：${x[1]}`);
      });
    });
    p.cap("小心地挖開來，猜猜以前的人怎麼生活");
    show();
  };
  S.timeline = (root, list) => {
    const p = frame(root, 640, 230, "時間線");
    const a = list[0][0], b = list[list.length - 1][0], X = (y) => 50 + ((y - a) / (b - a)) * 540, now = new Date().getFullYear();
    seg(p.ctl, list.map((x) => String(x[0])), (i) => {
      p.draw(`<path d="M30 150H610" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${list.map(([y], k) => `<circle cx="${f(X(y))}" cy="150" r="${k === i ? 17 : 9}" fill="${k === i ? RED : PAPER}" stroke="${INK}" stroke-width="4"/>`).join("")}<text x="${f(Math.max(110, Math.min(530, X(list[i][0]))))}" y="108" text-anchor="middle" font-size="76" font-family="var(--font-en)">${list[i][0]}</text>${T(50, 204, String(a), 20, `fill="#5b6e69"`)}${T(590, 204, String(b), 20, `fill="#5b6e69"`)}`);
      p.cap(`${list[i][1]}，大約 ${now - list[i][0]} 年以前`);
    }, 0, "年份");
  };

  // 動一下：ms 毫秒裡從 0 走到 1（關掉動畫的人直接看結果）；圖不在畫面上就停
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  function tween(at, ms, fn, done) {
    if (still()) return fn(1), done && done(), () => {};
    let t0 = 0,
      id = 0;
    const step = (t) => {
      t0 = t0 || t;
      const k = Math.min(1, (t - t0) / ms);
      if (!at.isConnected) return;
      fn(k);
      if (k < 1) id = requestAnimationFrame(step);
      else if (done) done();
    };
    fn(0);
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }
  // 一直動的：fn(經過幾秒, 一共幾秒) 回傳 false 就停
  function loop(at, fn) {
    let last = 0,
      sum = 0,
      id = 0,
      on = true;
    const step = (t) => {
      if (!on || !at.isConnected) return (on = false);
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      sum += dt;
      if (!document.hidden && fn(dt, sum) === false) return (on = false);
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return { stop: () => ((on = false), cancelAnimationFrame(id)), get on() { return on; } };
  }
  L.UnitScenes = {
    get names() {
      return Object.keys(S);
    },
    // 給 js/units-scenes-2.js、js/units-scenes-5.js 用的零件
    kit: { S, frame, plain, seg, range, btn, toggle, T, f, rad, el, pick, still, tween, loop, ease, kid, zySpan, INK, RED, SUN, LEAF, SKY, SOIL, WATER, PAPER, GREY, get c() { return c; } },
    draw(root, v, deps) {
      c = { ...c, ...deps };
      root.innerHTML = "";
      root.className = "sc at-" + v[0];
      if (!S[v[0]]) return false;
      S[v[0]](root, v[1]);
      return true;
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
