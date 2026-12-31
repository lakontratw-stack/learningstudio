(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 大圖版的畫面（2026-12-23）。首頁是一個大大的田字格：聽、寫、想、看，中間站著說說。
  // 原則：按得到的東西都很大；每一頁打開就說要做什麼；點錯了告訴他點到什麼，不扣分、不催。
  // d：{ icon, E, sid, name, state(), mutate, go(hash), zh(text, opt), en(text, opt), quiet(), stamp(type), town(), art(brain 的圖), films(), brain(root, type, level, back), notice }
  if (typeof document === "undefined") {
    L.TotsUI = {};
    return;
  }
  const T = L.Tots,
    D = L.TotsData,
    K = L.KidPics;
  let d = null,
    token = 0; // 換頁就加一：舊的聲音、計時、動畫都不再繼續
  const alive = (t) => () => t === token;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const still = () => g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (html) => {
    const x = document.createElement("template");
    x.innerHTML = html.trim();
    return x.content.firstElementChild;
  };
  const sfx = (n, k) => L.Sfx && L.Sfx.play(n, k);
  const TINTS = ["coral", "sky", "sun", "leaf", "plum", "paper"];
  const HOUSE = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 4.5l8 7M6.5 10v9.5h11V10M10 19.5v-5h4v5"/></svg>';
  const GRID = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z"/></svg>';
  const zy = (c, z) => (L.Zhuyin && L.Zhuyin.ready() ? `<zy-c class="zy" data-z="${d.E(L.Zhuyin.glyph(z))}">${c}</zy-c>` : c);
  const WORD = { hear: ["聽", "ㄊㄧㄥ"], write: ["寫", "ㄒㄧㄝˇ"], think: ["想", "ㄒㄧㄤˇ"], see: ["看", "ㄎㄢˋ"] };

  // ---------- 動的方式：像果凍一樣彈一下、噴出小點點 ----------
  function jelly(x, big = 1) {
    if (!x || !x.animate || still()) return;
    const k = 0.16 * big;
    x.animate(
      [{ transform: "scale(1,1)" }, { transform: `scale(${1 + k},${1 - k})`, offset: 0.22 }, { transform: `scale(${1 - k * 0.6},${1 + k * 0.7})`, offset: 0.46 }, { transform: `scale(${1 + k * 0.3},${1 - k * 0.28})`, offset: 0.7 }, { transform: "scale(1,1)" }],
      { duration: 620, easing: "ease-out" },
    );
  }
  function burst(x, n = 14) {
    if (!x || still()) return;
    const r = x.getBoundingClientRect(),
      box = el('<span class="tt-burst" aria-hidden="true"></span>');
    box.style.left = r.left + r.width / 2 + "px";
    box.style.top = r.top + r.height / 2 + "px";
    document.body.append(box);
    const C = ["#e4483b", "#f7c93c", "#3f86c4", "#58a657", "#8d62b8", "#f29cb7"];
    for (let i = 0; i < n; i++) {
      const p = el("<i></i>"),
        a = (Math.PI * 2 * i) / n + Math.random() * 0.4,
        far = Math.max(r.width, r.height) * (0.55 + Math.random() * 0.4);
      p.style.background = C[i % C.length];
      box.append(p);
      p.animate([{ transform: "translate(-50%,-50%) scale(.4)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * far}px),calc(-50% + ${Math.sin(a) * far}px)) scale(1)`, opacity: 1, offset: 0.6 }, { transform: `translate(calc(-50% + ${Math.cos(a) * far * 1.12}px),calc(-50% + ${Math.sin(a) * far * 1.12 + 26}px)) scale(.2)`, opacity: 0 }], { duration: 760, easing: "cubic-bezier(.15,.7,.3,1)", fill: "forwards" });
    }
    setTimeout(() => box.remove(), 820);
  }
  // 點一張圖，那張圖放大變成下一頁（瀏覽器支援時）
  function open(from, href) {
    const go = () => d.go(href);
    if (!document.startViewTransition || still() || !from) return go();
    from.classList.add("tt-from");
    document.documentElement.classList.add("tt-moving");
    const t = document.startViewTransition(
      () =>
        new Promise((r) => {
          g.addEventListener("hashchange", () => setTimeout(r, 40), { once: true });
          go();
          setTimeout(r, 500);
        }),
    );
    t.ready.catch(() => {}); // 換頁的動作做不出來也沒關係，頁面照樣會換
    t.finished.catch(() => {}).then(() => document.documentElement.classList.remove("tt-moving"));
  }
  const bindOpen = (root) =>
    root.querySelectorAll("[data-go]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.preventDefault();
        sfx("pop");
        open(b, b.dataset.go);
      });
    });

  // ---------- 每一頁的外框 ----------
  // back：左上角回去哪裡（沒給就是大圖首頁）；say：喇叭按下去說什麼（函式）
  function frame(root, area, o) {
    const t = ++token;
    d.quiet();
    const [w, z] = WORD[area];
    root.innerHTML =
      `<section class="tt is-${area}${o.cls ? " " + o.cls : ""}"><header class="tt-top"><a class="tt-home" href="#${o.back || "tot"}" aria-label="${o.back ? "回到上一頁" : "回到大圖首頁"}">${o.back ? d.icon("back") : HOUSE}</a>` +
      `<h1 tabindex="-1"><b>${zy(w, z)}</b>${o.name ? `<span>${o.name}</span>` : ""}</h1>${o.mid || ""}<button type="button" class="tt-say" aria-label="再聽一次">${d.icon("speaker")}</button></header><div class="tt-body"></div></section>`;
    const body = root.querySelector(".tt-body"),
      say = root.querySelector(".tt-say");
    say.onclick = () => {
      jelly(say, 0.8);
      if (o.say) o.say();
    };
    return { t, body, on: alive(t), root, setSay: (fn) => (o.say = fn) };
  }
  const pic = (name, cls) => K.svg(name, { cls: cls || "" });

  // ---------- 首頁：田字格 ----------
  // 四格的圖：留聲機放出聲音的圖、蠟筆畫線、排規律的積木、看得到星空的電視
  const INK = 'stroke="#10302c" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';
  const at = (name, x, y, s, r = 0) => `<g class="tt-float" style="--i:${Math.round(x) % 5}"><svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="-2 -2 36 36" overflow="visible"><g transform="rotate(${r} 16 16)">${K.group(name)}</g></svg></g>`;
  const VIEW = { hear: "110 14 590 420", write: "10 20 640 400", think: "20 0 660 400", see: "80 20 510 400" };
  const ART = {
    hear: () =>
      `<g ${INK}><path d="M150 330h170l22 62H128Z" fill="#8a5a3a"/><path d="M150 330h170v-18H150Z" fill="#c98a4b"/><circle cx="235" cy="306" r="13" fill="#f7c93c"/><path d="M235 300C235 236 292 252 316 226" fill="none" stroke-width="20"/><path d="M235 300C235 236 292 252 316 226" fill="none" stroke="#f7c93c" stroke-width="9"/><path d="M300 238C330 190 372 128 486 84 520 140 526 214 498 272 430 262 366 262 318 250Z" fill="#f7c93c"/><ellipse cx="497" cy="178" rx="34" ry="97" transform="rotate(-6 497 178)" fill="#fffdf6"/><ellipse cx="499" cy="178" rx="13" ry="52" transform="rotate(-6 499 178)" fill="#d9a51f"/></g>` +
      at("cat-face", 548, 60, 118, -8) + at("red-apple", 566, 208, 96, 10) + at("bus", 420, 296, 124, -4) + at("star", 372, 26, 62, 12),
    write: () =>
      `<path class="tt-draw" d="M96 116C190 40 262 70 262 158S150 280 214 330 372 300 372 208 470 96 486 190 420 300 400 262" fill="none" stroke="#e4483b" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<g class="tt-crayon"><g transform="translate(404 262) rotate(33)" ${INK}><path d="M0 0 58-27v54Z" fill="#fbe3d8"/><path d="M58-34h186v68H58Z" fill="#e4483b"/><path d="M86-34v68M216-34v68" fill="none"/><path d="M99-14h104v28H99Z" fill="#fbe3d8"/></g></g>` +
      at("honeybee", 20, 62, 112, -10) + at("tulip", 76, 262, 122, -6),
    think: () =>
      `<g ${INK}><path d="M196 384h470" fill="none"/><circle cx="262" cy="326" r="52" fill="#e4483b"/><path d="M330 378 389 270l59 108Z" fill="#f7c93c"/><circle cx="516" cy="326" r="52" fill="#e4483b"/><path d="M584 274h78v104h-78Z" fill="#fffdf6" stroke-dasharray="15 14"/><path d="M604 312c2-24 38-22 36 3-1 15-18 18-18 32M622 362v1" fill="none" stroke-width="9"/></g>` +
      `<g class="tt-float" style="--i:2" ${INK}><path d="M206 214 266 104l60 110Z" fill="#f7c93c"/></g><g class="tt-float" style="--i:4" ${INK}><rect x="40" y="112" width="104" height="104" fill="#3f86c4"/></g><g class="tt-float" style="--i:1" ${INK}><circle cx="400" cy="118" r="52" fill="#58a657"/></g>` +
      at("puzzle-piece", 118, 10, 104, 8),
    see: () =>
      `<g ${INK}><path d="M286 96 236 34M366 96l54-66" fill="none"/><rect x="96" y="92" width="470" height="290" rx="34" fill="#d2522e"/><rect x="128" y="122" width="334" height="230" rx="20" fill="#1d3f57"/><circle cx="514" cy="172" r="20" fill="#f7c93c"/><circle cx="514" cy="232" r="20" fill="#fffdf6"/><path d="M494 290h40M494 312h40" fill="none"/><path d="M170 382v26M492 382v26" fill="none" stroke-width="14"/></g>` +
      `<path d="M128 300c70-34 126 10 190-8s100-26 144-2v42a20 20 0 0 1-20 20H148a20 20 0 0 1-20-20Z" fill="#58a657" stroke="#10302c" stroke-width="5"/>` +
      at("crescent-moon", 330, 134, 92, 0) + at("star", 160, 142, 44, 8) + at("star", 252, 178, 32, -10) + at("rocket", 196, 196, 104, 0) + at("open-book", 470, 296, 122, 8),
  };
  function home(root, deps) {
    d = deps;
    const t = ++token,
      on = alive(t);
    d.quiet();
    const door = (k) => `<a class="tt-door is-${k}" href="#tot/${k}" data-go="tot/${k}" aria-label="${WORD[k][0]}"><svg viewBox="${VIEW[k]}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ART[k]()}</svg><b class="tt-word">${zy(...WORD[k])}</b></a>`;
    root.innerHTML = `<section class="tt-front"><h1 class="visually-hidden" tabindex="-1">${d.E(d.name)}的大圖首頁</h1><div class="tt-grid">${["hear", "write", "think", "see"].map(door).join("")}</div><button type="button" class="tt-me" aria-label="說說的小鎮">${L.Art.mascot("hello")}</button>${d.pal ? d.pal() : ""}</section>`;
    bindOpen(root);
    const me = root.querySelector(".tt-me");
    const doors = Array.from(root.querySelectorAll(".tt-door"));
    // 念到哪一格，哪一格就動一動
    async function hello() {
      if (T.todaySec(d.state(), d.sid) >= T.REST_SEC && !root.dataset.rested) return rest(root, on, hello);
      const say = ["聽一聽", "寫一寫", "想一想", "看一看"];
      if ((await d.zh(`${d.name}，今天想做什麼？`)) === false && !on()) return;
      for (let i = 0; i < 4; i++) {
        if (!on()) return;
        doors.forEach((x, k) => x.classList.toggle("is-call", k === i));
        await d.zh(say[i]);
        await wait(120);
      }
      doors.forEach((x) => x.classList.remove("is-call"));
    }
    me.onclick = () => {
      jelly(me);
      if (d.town) {
        sfx("pop");
        d.town(me);
      } else hello();
    };
    setTimeout(() => on() && hello(), 350);
  }
  // 玩了一陣子：說說想睡覺了
  function rest(root, on, then) {
    root.dataset.rested = "1";
    sfx("sleep");
    const box = el(`<div class="tt-rest" role="dialog" aria-label="休息一下"><span class="tt-moon">${pic("crescent-moon")}</span><button type="button" class="tt-sleep" aria-label="叫醒說說">${L.Art.mascot("sleep")}</button><p class="visually-hidden">說說想睡覺了。去喝口水，看看遠方吧。</p></div>`);
    root.append(box);
    d.zh("說說想睡覺了。我們去喝口水，看看遠遠的地方，等一下再來玩。");
    box.querySelector(".tt-sleep").onclick = () => {
      sfx("wake");
      box.remove();
      if (on() && then) then();
    };
  }

  // ---------- 做完了 ----------
  // got：拿到的圖；again、next：再玩一次、下一個（網址，沒有就不放）
  let also = ""; // 從英文路走進來的：做完也算走完那一站
  // 做完了，值得高興的事：給旁邊的大人看，他可以說給孩子聽（孩子還不識字）
  function proud(area, res, o, r) {
    const out = [];
    const words = [...new Set(o.words || [])].slice(0, 4);
    if (words.length) out.push({ id: "mastered", word: "", text: `聽懂了 ${words.join("、")}`, tell: `你今天聽懂了 ${words.join("、")}` });
    if (res.total > 1 && res.right === res.total) out.push({ id: "perfect", word: "", text: `${res.total} 題，第一下就都對了`, tell: `${res.total} 題，你第一下就都對了` });
    else if (res.total > 1) out.push({ id: "finish", word: "", text: `${res.total} 題，一題一題做完了`, tell: `${res.total} 題，你一題一題做完了` });
    if (!out.length) out.push({ id: "finish", word: "", text: `做完了，拿到 ${r.stars} 顆星`, tell: `你做完了，拿到 ${r.stars} 顆星` });
    return out;
  }
  function ending(f, area, id, res, o) {
    const sec = Math.round((Date.now() - o.t0) / 1000);
    const step = also;
    if (step) {
      o = { ...o, back: "tot/hear", next: L.TotsWeeksUI ? L.TotsWeeksUI.after(step) : "" };
      const again = o.again;
      o.again = () => ((also = step), again());
      also = "";
    }
    const r = d.mutate((s) => {
      if (o.save) o.save(s);
      if (step) T.mark(s, d.sid, step, res.star || T.starsOf(res.right, res.total), new Date());
      return T.finish(s, d.sid, id, { right: res.right, total: res.total, star: res.star, sec }, new Date());
    });
    const mark = d.stamp ? d.stamp(area) : null;
    const got = (o.got || []).slice(0, 8);
    // 圍著說說排成一個弧：一個就在頭頂，越多張得越開
    const fan = Math.min(156, 50 * (got.length - 1)),
      angle = (i) => Math.round(-90 - fan / 2 + (got.length > 1 ? (fan / (got.length - 1)) * i : 0));
    f.body.innerHTML =
      `<div class="tt-end"><div class="tt-show">${L.Art.mascot("cheer")}${got.map((x, i) => `<span class="tt-got" style="--i:${i};--a:${angle(i)}deg">${pic(x)}</span>`).join("")}${mark ? `<span class="tt-mark" aria-hidden="true">${mark.html}</span>` : ""}</div><p class="tt-stars" aria-label="${r.stars} 顆星">${[1, 2, 3].map((i) => `<span class="${i <= r.stars ? "is-on" : ""}" style="--i:${i}">${pic("star")}</span>`).join("")}</p>` +
      `<div class="tt-ways"><button type="button" class="tt-round" data-again aria-label="再玩一次">${d.icon("refresh")}</button>${o.next ? `<a class="tt-round is-big" href="#${o.next}" data-go="${o.next}" aria-label="下一個">${d.icon("arrow")}</a>` : ""}<a class="tt-round" href="#${o.back}" data-go="${o.back}" aria-label="選別的">${GRID}</a>${L.Joy ? `<button type="button" class="tt-round is-fam" data-family aria-label="跟家人擊掌">${L.Joy.handIcon()}</button>` : ""}</div></div>`;
    if (L.Joy) {
      L.Joy.swap(f.body.querySelector(".tt-show"), glad(1));
      L.Joy.ready(proud(area, res, o, r), { ask: { hear: "今天聽到哪一個英文字？說給我聽", think: "你是怎麼找到的？", write: "再寫一次給我看，好不好？" }[area] });
    }
    f.root.querySelector(".tt").classList.add("is-end");
    sfx("done");
    for (let i = 0; i < r.stars; i++) setTimeout(() => f.on() && sfx("star", i), 420 + i * 260);
    bindOpen(f.body);
    f.body.querySelector("[data-again]").onclick = () => o.again();
    if (mark) setTimeout(() => f.on() && sfx("stamp"), 1560);
    const say = () => d.zh(o.say(r) + (mark ? mark.say : ""));
    f.setSay(say);
    setTimeout(() => f.on() && say(), 700);
    setTimeout(() => f.on() && burst(f.body.querySelector(".tt-show"), 20), 300);
  }

  // ---------- 聽 ----------
  const pips = (n, on) => `<span class="tt-pips" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? "is-on" : ""}"></i>`).join("")}</span>`;
  function hear(root, deps) {
    d = deps;
    const s = d.state();
    const tell = () => d.zh("選一張圖，聽聽看英文怎麼說。");
    const f = frame(root, "hear", { say: tell });
    const due = T.dueWords(s, d.sid);
    const sets = [...T.SETS.values()];
    const next = sets.find((x) => T.setInfo(s, d.sid, x.id).met < x.words.length);
    const again = due.length >= 4 ? `<a class="tt-tile is-again" href="#tot/hear/again" data-go="tot/hear/again" aria-label="再聽一次以前聽過的"><span class="tt-stack">${due.slice(0, 3).map((w) => pic(w.pic)).join("")}</span><i class="tt-ear">${d.icon("refresh")}</i></a>` : "";
    const tile = (x, i) => {
      const q = T.setInfo(s, d.sid, x.id);
      return `<a class="tt-tile c-${TINTS[i % 5]}${next && x.id === next.id ? " is-next" : ""}" href="#tot/hear/${x.id}" data-go="tot/hear/${x.id}" data-en="${d.E(x.en)}" aria-label="${d.E(x.zh)}，認識 ${q.met} 個，一共 ${q.n} 個">${pic(x.pic)}${pips(q.n, q.met)}</a>`;
    };
    const t = T.of(s, d.sid).t;
    const star = (id) => `<span class="tt-mini" aria-hidden="true">${[1, 2, 3].map((k) => `<i class="${t[id] && t[id][1] >= k ? "is-on" : ""}"></i>`).join("")}</span>`;
    const combo = (x, i) => `<a class="tt-tile c-${TINTS[(i + 1) % 5]}" href="#tot/hear/${x.id}" data-go="tot/hear/${x.id}" data-en="${d.E(x.en)}" aria-label="${d.E(x.zh)}">${x.kind === "size" ? `<span class="tt-pair">${pic(x.pic)}${pic(x.pic)}</span>` : x.kind === "many" ? `<span class="tt-trio">${pic("duck").repeat(3)}</span>` : x.kind === "colour" ? `<span class="tt-pair is-even">${pic("#ball-red")}${pic("#hat-blue")}</span>` : pic(x.pic)}${star("hear/" + x.id)}</a>`;
    const act = (x, i) => `<a class="tt-tile is-wide c-${TINTS[(i + 2) % 5]}" href="#tot/hear/${x.id}" data-go="tot/hear/${x.id}" data-en="${d.E(x.en)}" aria-label="${d.E(x.zh)}"><svg viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENE[x.scene].back}${SCENE[x.scene].front}</svg>${star("hear/" + x.id)}</a>`;
    const road = L.TotsWeeksUI ? L.TotsWeeksUI.train(s, d) : null;
    f.body.innerHTML =
      (road ? road.html : "") +
      (L.ShopUI ? L.ShopUI.tile() : "") +
      drumTile() +
      (road ? `<h2 class="tt-sub">自己選</h2>` : "") +
      `<div class="tt-shelf">${again}${sets.map(tile).join("")}</div>` +
      `<h2 class="tt-sub"><span class="tt-subpic" aria-hidden="true">${pic("#ball-red")}${pic("#hat-blue")}</span>兩個字、三個字一起聽</h2><div class="tt-shelf">${D.COMBOS.map(combo).join("")}</div>` +
      `<h2 class="tt-sub"><span class="tt-subpic" aria-hidden="true">${pic("red-apple")}${pic("backhand-index-pointing-down")}</span>聽一句話，動手做</h2><div class="tt-shelf is-wide">${D.DO.map(act).join("")}</div>`;
    bindOpen(f.body);
    if (road) {
      road.bind(f.body, d);
      f.setSay(() => road.tell(d));
      road.tell(d);
    } else tell();
    // 這台裝置有沒有英文的聲音
    setTimeout(() => {
      if (f.on() && L.Read && L.Read.voice && !L.Read.voice("en") && "speechSynthesis" in g && g.speechSynthesis.getVoices().length)
        f.body.prepend(el(`<p class="tt-adult">給大人：這台裝置沒有英文的聲音。iPad 可以到「設定、輔助使用、朗讀內容、聲音」加入英文。</p>`));
    }, 1500);
  }
  const picOf = (o) => {
    if (o.n) return `<span class="tt-many" data-n="${o.n}">${Array.from({ length: o.n }, () => pic(o.pic)).join("")}</span>`;
    return `<span class="tt-one${o.small ? " is-small" : ""}">${pic(o.pic)}</span>`;
  };
  // 說說高興的樣子，和一般版同一套（js/cheer.js 挑、js/joy.js 畫）。擊掌要停下來按，這裡不用
  const glad = (streak) => {
    const c = L.Joy ? L.Joy.say({ streak }) : null;
    return !c || !c.mood || c.mood === "five" ? "jump" : c.mood;
  };
  // 問一題：選到對的才會往下。回傳第一下就點對了嗎
  function ask(f, q, streak) {
    return new Promise((done) => {
      const box = el(`<div class="tt-ask n-${q.opts.length}${q.cls ? " " + q.cls : ""}"><button type="button" class="tt-lis" aria-label="再聽一次">${L.Art.mascot("curious")}<span>${d.icon("speaker")}</span></button><button type="button" class="tt-slow" aria-label="慢慢說">${pic("snail")}</button><ul class="tt-opts n-${q.opts.length}">${q.opts.map((o, i) => `<li><button type="button" class="tt-opt c-${TINTS[(i + q.no) % 5]}" aria-label="第 ${i + 1} 張圖">${o.html}</button></li>`).join("")}</ul></div>`);
      f.body.replaceChildren(box);
      const bs = Array.from(box.querySelectorAll(".tt-opt")),
        lis = box.querySelector(".tt-lis");
      let first = true,
        miss = 0,
        shut = false;
      const say = async (slow) => {
        lis.classList.add("is-on");
        await d.en(q.say, { slow });
        lis.classList.remove("is-on");
      };
      f.setSay(() => say(false));
      lis.onclick = () => (jelly(lis, 0.7), say(false));
      box.querySelector(".tt-slow").onclick = (e) => (jelly(e.currentTarget, 0.8), say(true));
      bs.forEach((b, i) => {
        b.onclick = async () => {
          if (shut) return;
          const o = q.opts[i];
          if (!o.ok) {
            first = false;
            miss++;
            sfx("wrong");
            b.classList.remove("is-no");
            void b.offsetWidth;
            b.classList.add("is-no", "is-out");
            await d.en(o.name);
            if (!f.on() || shut) return;
            if (miss >= 2) bs[q.opts.findIndex((x) => x.ok)].classList.add("is-hint");
            say(miss >= 2);
            return;
          }
          shut = true;
          if (L.Sfx) L.Sfx.play("right", first ? streak + 1 : 1);
          b.classList.remove("is-hint");
          b.classList.add("is-yes");
          bs.forEach((x) => x !== b && x.classList.add("is-off"));
          jelly(b);
          burst(b, first ? 16 : 8);
          const mood = glad(first ? streak + 1 : 1);
          if (L.Joy) L.Joy.swap(lis, mood);
          if (L.Sfx && L.Sfx.act) L.Sfx.act(mood);
          if (o.word) b.append(el(`<b class="tt-en" lang="en">${d.E(o.word)}</b>`));
          await wait(260);
          await d.en(q.yes || o.name);
          // 家人錄的聲音（js/voices.js）：輪到了才放，說完再出下一題
          if (f.on() && L.Voices) await L.Voices.cue(first && streak >= 2 ? "streak" : "right", null, 150);
          await wait(420);
          if (f.on()) done(first);
        };
      });
      setTimeout(() => f.on() && say(false), 420);
    });
  }
  const bar = (n) => `<span class="tt-bar" aria-hidden="true">${"<i></i>".repeat(n)}</span>`;
  async function hearSet(root, deps, id) {
    d = deps;
    if (L.TotsWeeksUI && L.TotsWeeksUI.owns(id)) return L.TotsWeeksUI.open(root, deps, id);
    if (id === "store" && L.ShopUI) return L.ShopUI.tot(root, deps, L.ShopUI.fit(d.state(), d.sid), "");
    const act = D.DO.find((x) => x.id === id);
    if (act) return doIt(root, id);
    const combo = D.COMBOS.find((x) => x.id === id);
    if (!combo && id !== "again" && !T.SETS.has(id)) return d.go("tot/hear");
    const t0 = Date.now(),
      again = () => hearSet(root, deps, id);
    let qs,
      fresh = [];
    if (combo) qs = T.combos(combo.kind, 6).map((q) => ({ say: q.say, opts: q.opts.map((o) => ({ ok: o.ok, name: o.name, word: o.name, html: picOf(o) })), yes: q.opts.find((o) => o.ok).name }));
    else {
      const r = T.round(d.state(), d.sid, id);
      if (!r.qs.length) return d.go("tot/hear");
      fresh = r.fresh;
      qs = r.qs.map((q) => ({ w: q.w, say: q.say, opts: q.opts.map((w) => ({ ok: w.id === q.w.id, name: T.named(w), word: w.en, html: picOf({ pic: w.pic }) })), yes: T.named(q.w) }));
    }
    const f = frame(root, "hear", { back: "tot/hear", cls: "is-play", mid: bar(qs.length) });
    const marks = Array.from(root.querySelectorAll(".tt-bar i"));
    // 認識新的字：一張一張說給他聽，再自己點點看
    if (fresh.length) {
      const box = el(`<div class="tt-meet"><ul style="--n:${fresh.length}">${fresh.map((w, i) => `<li><button type="button" class="tt-opt c-${TINTS[i % 5]}" aria-label="${d.E(w.en)}">${pic(w.pic)}<b class="tt-en" lang="en">${d.E(w.en)}</b></button></li>`).join("")}</ul><div class="tt-teller"><button type="button" class="tt-lis" aria-label="從頭再聽一次">${L.Art.mascot("curious")}<span>${d.icon("speaker")}</span></button><button type="button" class="tt-round is-big" data-start aria-label="開始" hidden>${d.icon("arrow")}</button></div></div>`);
      f.body.append(box);
      const bs = Array.from(box.querySelectorAll(".tt-opt")),
        go = box.querySelector("[data-start]"),
        lis = box.querySelector(".tt-lis");
      let hand = false; // 孩子自己點了，就不再自動往下念
      const tell = async (i) => {
        bs.forEach((x, k) => x.classList.toggle("is-on", k === i));
        jelly(bs[i], 0.8);
        const [a, b] = T.meet(fresh[i]);
        lis.classList.add("is-on");
        await d.en(a);
        if (!f.on()) return;
        await wait(140);
        if (b !== a) await d.en(b);
        lis.classList.remove("is-on");
      };
      bs.forEach((b, i) => (b.onclick = () => ((hand = true), sfx("flip"), (go.hidden = false), tell(i))));
      f.setSay(async () => {
        hand = true;
        for (let i = 0; i < fresh.length && f.on(); i++) await tell(i);
      });
      lis.onclick = () => (jelly(lis, 0.7), root.querySelector(".tt-say").onclick());
      const ready = new Promise((r) => (go.onclick = () => (sfx("pop"), r())));
      await wait(500);
      for (let i = 0; i < fresh.length && f.on() && !hand; i++) {
        await tell(i);
        await wait(260);
      }
      if (!f.on()) return;
      go.hidden = false;
      if (!hand) {
        bs.forEach((x) => x.classList.remove("is-on"));
        d.zh("點圖可以再聽一次。準備好了，就按箭頭。");
      }
      await ready;
      if (!f.on()) return;
    }
    let right = 0,
      streak = 0;
    const last = new Map();
    for (let i = 0; i < qs.length; i++) {
      qs[i].no = i;
      const ok = await ask(f, qs[i], streak);
      if (!f.on()) return;
      streak = ok ? streak + 1 : 0;
      if (ok) right++;
      if (qs[i].w) last.set(qs[i].w.id, ok);
      marks[i].className = ok ? "is-ok" : "is-on";
    }
    const list = [...last].map(([wid, ok]) => ({ id: wid, ok }));
    const sets = [...T.SETS.keys()];
    const more = T.SETS.has(id) && T.SETS.get(id).words.some((w) => !T.of(d.state(), d.sid).w[w.id] && !fresh.includes(w));
    // 走在英文路上：這一組都認識了，下一站是聽句子
    const wk = L.TotsWeeksUI && T.SETS.has(id) ? L.TotsWeeks.WEEKS.find((w) => w.set === id) : null;
    const next = combo ? (D.COMBOS[D.COMBOS.indexOf(combo) + 1] || D.DO[0]).id : id === "again" ? "" : more ? id : wk ? wk.id + "-say" : sets[sets.indexOf(id) + 1] || D.COMBOS[0].id;
    ending(f, "hear", "hear/" + id, { right, total: qs.length }, {
      t0,
      again,
      back: "tot/hear",
      next: next && next !== id ? "tot/hear/" + next : "",
      got: fresh.length ? fresh.map((w) => w.pic) : [...new Set(qs.filter((q) => q.w).map((q) => q.w.pic))],
      words: qs.filter((q) => q.w && last.get(q.w.id)).map((q) => q.w.en),
      save: (s) => list.length && T.heard(s, d.sid, list, new Date()),
      say: (r) => (fresh.length ? `你認識了 ${fresh.length} 個新的英文字！` : r.stars === 3 ? "全部都聽懂了！" : "聽完了！再聽一次會更熟喔。"),
    });
    // 還有新的字：「下一個」就是同一組再來一輪
    if (next === id) {
      const b = el(`<button type="button" class="tt-round is-big" aria-label="下一輪新的字">${d.icon("arrow")}</button>`);
      b.onclick = () => (sfx("pop"), again());
      f.body.querySelector("[data-again]").after(b);
    }
  }

  // ---------- 聽一句話，動手做 ----------
  const S = 'stroke="#10302c" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
  const SCENE = {
    kitchen: {
      back:
        `<rect width="1000" height="620" fill="#fbe6a2"/><path d="M0 150H1000M0 300H1000M125 0V150M375 0V150M625 0V150M875 0V150M250 150V300M750 150V300" stroke="#f3d57c" stroke-width="5"/><rect y="450" width="1000" height="170" fill="#d9a873"/><path d="M0 450H1000" ${S}/>` +
        `<g ${S}><rect x="398" y="26" width="204" height="140" rx="8" fill="#cfe4ee"/><path d="M500 26V166M398 96H602" fill="none"/></g>` +
        `<g ${S}><path d="M118 408h174v24H118Z" fill="#a96f38"/><path d="M142 432 126 566M268 432l16 134" fill="none" stroke-width="16"/><ellipse cx="205" cy="318" rx="96" ry="22" fill="#8a5a3a"/></g>` +
        `<g ${S}><path d="M700 330 660 292l66-22h148l66 22-40 38Z" fill="#b98a52"/></g>` +
        `<g ${S}><path d="M352 346v214M648 346v214" stroke-width="24" fill="none"/><path d="M352 346v212M648 346v212" stroke="#a96f38" stroke-width="14" fill="none"/></g>`,
      front:
        `<g ${S}><path d="M109 318c8 14 184 14 192 0l-18 90H127Z" fill="#d9a25a"/><path d="M119 350c30 10 142 10 172 0M124 380c30 9 134 9 162 0M160 330l6 76M205 332v76M250 330l-6 76" fill="none" stroke="#a96f38" stroke-width="4"/></g>` +
        `<g ${S}><rect x="318" y="318" width="364" height="28" rx="8" fill="#c98a4b"/><ellipse cx="500" cy="312" rx="100" ry="14" fill="#fffdf6"/></g>` +
        `<g ${S}><path d="M700 330h200v236H700Z" fill="#d8b07a"/><path d="M700 330h200v54H700Z" fill="#e6c594"/><path d="M786 330h28v64h-28Z" fill="#f6ecd2"/></g>`,
    },
    room: {
      back:
        `<rect width="1000" height="620" fill="#cfe4ee"/><rect y="440" width="1000" height="180" fill="#e6c79a"/><path d="M0 440H1000" ${S}/><g ${S}><rect x="560" y="40" width="150" height="112" rx="6" fill="#fffdf6"/><path d="M572 140l40-52 30 34 20-20 36 38Z" fill="#58a657"/><circle cx="676" cy="74" r="13" fill="#f7c93c"/></g>` +
        `<g ${S}><path d="M100 402h380v150H100Z" fill="#c9a878" stroke="none"/><path d="M84 190q0-22 22-22t22 22v384H84Z" fill="#8a5a3a"/><rect x="128" y="318" width="352" height="66" rx="16" fill="#fffdf6"/><rect x="138" y="292" width="96" height="46" rx="20" fill="#fbe6a2"/></g>` +
        `<g ${S}><path d="M560 220h20v352h-20Z" fill="#a96f38"/><path d="M560 236h20M560 300h20" fill="none"/><rect x="556" y="224" width="28" height="110" rx="8" fill="#c98a4b"/><path d="M690 420v152" stroke-width="22" fill="none"/><path d="M690 420v150" stroke="#a96f38" stroke-width="12" fill="none"/></g>` +
        `<g ${S}><path d="M762 452 742 356h216l-20 96Z" fill="#d9a51f"/><path d="M762 452h176v24H762Z" fill="#8a5a3a"/></g>`,
      front:
        `<g ${S}><path d="M232 330c80-14 170-14 248 0v62H222Z" fill="#e4483b"/><path d="M228 352c84-12 172-12 252 0" fill="none" stroke="#fbe3d8" stroke-width="7"/><rect x="84" y="384" width="404" height="28" rx="8" fill="#a96f38"/><path d="M106 412v160M466 412v160" stroke-width="22" fill="none"/><path d="M106 412v158M466 412v158" stroke="#8a5a3a" stroke-width="12" fill="none"/></g>` +
        `<g ${S}><rect x="556" y="396" width="150" height="26" rx="8" fill="#c98a4b"/></g>` +
        `<g ${S}><path d="M756 462h188v112H756Z" fill="#f7c93c"/><path d="m850 484 9 19 21 2-16 14 5 21-19-11-19 11 5-21-16-14 21-2Z" fill="#fffdf6"/></g>`,
    },
    park: {
      back:
        `<rect width="1000" height="620" fill="#cfe4ee"/><path d="M0 400C200 340 380 372 560 392s300-14 440-40V620H0Z" fill="#b9d79c"/><path d="M0 400C200 340 380 372 560 392s300-14 440-40" fill="none" ${S}/><circle cx="880" cy="92" r="46" fill="#f7c93c" ${S}/>` +
        `<g ${S}><path d="M192 250h46v292q-23 10-46 0Z" fill="#8a5a3a"/><path d="M215 26c46-14 92 14 96 58 44 8 62 58 36 92 14 44-26 82-66 72-26 30-106 30-132 0-42 10-80-30-66-72-26-34-8-84 36-92 4-44 50-72 96-58Z" fill="#6fae5c"/></g>` +
        `<g ${S}><path d="M412 316h236v22H412ZM412 350h236v18H412Z" fill="#c98a4b"/><path d="M438 300v220M622 300v220" stroke-width="16" fill="none"/></g>` +
        `<ellipse cx="840" cy="506" rx="146" ry="64" fill="#8fcbe6" ${S}/>`,
      front:
        `<g ${S}><path d="M130 214c8-22 40-22 48-4 14-20 52-20 62 0 12-18 48-14 54 8 8 34-164 34-164-4Z" fill="#58a657"/></g>` +
        `<g ${S}><rect x="400" y="398" width="260" height="24" rx="8" fill="#a96f38"/></g>` +
        `<path d="M696 500c22-12 38 12 60 0s38 12 60 0 38 12 60 0 38 12 60 0 30 6 48 2c-2 40-66 68-144 68s-142-30-144-70Z" fill="#5fb0dc" ${S}/>`,
    },
    farm: {
      back:
        `<rect width="1000" height="620" fill="#cfe4ee"/><path d="M0 420H1000V620H0Z" fill="#c9db8e"/><path d="M0 420H1000" ${S}/><path d="M0 470H1000M0 530H1000M0 590H1000" stroke="#b3c974" stroke-width="7"/>` +
        `<g ${S}><path d="M106 236h228v312H106Z" fill="#d2522e"/><path d="M80 244 220 118l140 126Z" fill="#7a3324"/><path d="M160 330h120v218H160Z" fill="#4a2018"/><circle cx="220" cy="204" r="20" fill="#fbe6a2"/></g>` +
        `<g ${S}><path d="M872 262h74l34 86v82H872Z" fill="#3f86c4"/><path d="M890 280h48l24 62h-72Z" fill="#d7ecf4"/><path d="M680 356h192" fill="none"/></g>`,
      front:
        `<g ${S}><path d="M160 462h120v86H160Z" fill="#b8432a"/><path d="M160 462 280 548M280 462 160 548" fill="none" stroke="#fbe3d8" stroke-width="8"/><path d="M160 462h120v86H160Z" fill="none"/></g>` +
        `<g ${S}><path d="M424 372h244v22H424ZM424 440h244v22H424Z" fill="#fffdf6"/>${[430, 480, 530, 580, 630].map((x) => `<path d="M${x} 508V350l17-20 17 20v158Z" fill="#fffdf6"/>`).join("")}</g>` +
        `<g ${S}><path d="M672 362h200v68H672Z" fill="#2b659a"/><path d="M672 430h316" fill="none" stroke-width="10"/><circle cx="740" cy="438" r="36" fill="#2b2f33"/><circle cx="740" cy="438" r="14" fill="#e8e4d8"/><circle cx="928" cy="438" r="36" fill="#2b2f33"/><circle cx="928" cy="438" r="14" fill="#e8e4d8"/></g>`,
    },
  };
  async function doIt(root, id) {
    const t0 = Date.now(),
      { scene, things, orders } = T.doRound(id);
    const f = frame(root, "hear", { back: "tot/hear", cls: "is-play is-do", mid: bar(orders.length) });
    const marks = Array.from(root.querySelectorAll(".tt-bar i")),
      P = new Map(scene.places.map(([k, x, y]) => [k, [x, y]])),
      count = new Map();
    f.body.innerHTML =
      `<div class="tt-do"><div class="tt-line"><button type="button" class="tt-lis" aria-label="再聽一次">${L.Art.mascot("curious")}<span>${d.icon("speaker")}</span></button><button type="button" class="tt-slow" aria-label="慢慢說">${pic("snail")}</button></div>` +
      `<svg class="tt-stage" viewBox="0 0 1000 620" role="group" aria-label="${d.E(scene.zh)}"><g>${SCENE[scene.scene].back}</g><g class="s-in"></g><g>${SCENE[scene.scene].front}</g><g class="s-top"></g>${scene.places.map(([k, x, y]) => `<circle class="tt-spot" data-place="${k}" cx="${x}" cy="${y}" r="92" tabindex="0" role="button" aria-label="${k}"/>`).join("")}</svg>` +
      `<ul class="tt-tray">${things.map(([k, p], i) => `<li><button type="button" class="tt-thing c-${TINTS[i % 5]}" data-thing="${k}" aria-label="${k}">${pic(p)}</button></li>`).join("")}</ul></div>`;
    const stage = f.body.querySelector(".tt-stage"),
      lis = f.body.querySelector(".tt-lis"),
      tray = f.body.querySelector(".tt-tray"),
      spots = Array.from(stage.querySelectorAll(".tt-spot"));
    let now = 0,
      first = true,
      held = null, // 點起來的東西
      busy = false,
      right = 0,
      streak = 0,
      drag = null,
      done;
    const over = new Promise((r) => (done = r));
    const say = async (slow) => {
      lis.classList.add("is-on");
      await d.en(orders[now].say, { slow });
      lis.classList.remove("is-on");
    };
    f.setSay(() => say(false));
    lis.onclick = () => (jelly(lis, 0.7), say(false));
    f.body.querySelector(".tt-slow").onclick = (e) => (jelly(e.currentTarget, 0.8), say(true));
    const hold = (b) => {
      if (held) held.classList.remove("is-held");
      held = b;
      if (b) b.classList.add("is-held");
      stage.classList.toggle("is-wait", Boolean(b));
    };
    const spotNear = (x, y) => {
      const m = stage.getScreenCTM();
      if (!m) return null;
      const p = new DOMPoint(x, y).matrixTransform(m.inverse());
      let best = null,
        far = 165;
      for (const [k, [a, b]] of P) {
        const q = Math.hypot(p.x - a, p.y - b);
        if (q < far) ((far = q), (best = k));
      }
      return best;
    };
    function put(name, place) {
      const p = things.find((x) => x[0] === name)[1],
        [x, y] = P.get(place),
        n = count.get(place) || 0,
        s = 122,
        dx = [0, -62, 62, 0][n % 4];
      count.set(place, n + 1);
      const where = /^on /.test(place) ? ".s-top" : ".s-in";
      const G = document.createElementNS("http://www.w3.org/2000/svg", "g");
      G.setAttribute("class", "tt-put");
      G.innerHTML = `<svg x="${x + dx - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="-2 -2 36 36" overflow="visible">${K.group(p)}</svg>`;
      G.style.transformOrigin = `${x + dx}px ${y + s / 2}px`;
      stage.querySelector(where).append(G);
      jelly(G, 1.2);
    }
    async function drop(b, place) {
      if (busy || !b || !place) return hold(null);
      const o = orders[now],
        name = b.dataset.thing;
      hold(null);
      if (name === o.thing && place === o.place) {
        busy = true;
        b.closest("li").classList.add("is-gone");
        b.disabled = true;
        put(name, place);
        if (L.Sfx) L.Sfx.play("right", first ? streak + 1 : 1);
        burst(stage.querySelector(".tt-put:last-of-type") || stage, 12);
        marks[now].className = first ? "is-ok" : "is-on";
        if (first) ((right += 1), (streak += 1));
        else streak = 0;
        await wait(200);
        await d.en(`Yes! The ${name} is ${place}.`);
        await wait(380);
        if (!f.on()) return;
        now++;
        first = true;
        busy = false;
        if (now >= orders.length) return done();
        say(false);
        return;
      }
      first = false;
      sfx("wrong");
      b.classList.remove("is-no");
      void b.offsetWidth;
      b.classList.add("is-no");
      // 東西拿錯了，說那是什麼；東西對、地方不對，再說一次放哪裡
      busy = true;
      if (name !== o.thing) await d.en(`That's the ${name}.`);
      busy = false;
      if (f.on()) say(true);
    }
    tray.querySelectorAll(".tt-thing").forEach((b) => {
      b.addEventListener("pointerdown", (e) => {
        if (busy || b.disabled || e.button) return;
        const r = b.getBoundingClientRect();
        drag = { b, x: e.clientX, y: e.clientY, moved: false, ghost: null, w: r.width };
        b.setPointerCapture(e.pointerId);
      });
      b.addEventListener("pointermove", (e) => {
        if (!drag || drag.b !== b) return;
        if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
        if (!drag.moved) {
          drag.moved = true;
          hold(b);
          sfx("pick");
          drag.ghost = el(`<span class="tt-ghost" aria-hidden="true">${b.innerHTML}</span>`);
          drag.ghost.style.width = drag.ghost.style.height = Math.max(96, stage.getBoundingClientRect().width * 0.13) + "px";
          document.body.append(drag.ghost);
        }
        drag.ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px) translate(-50%,-60%)`;
        const k = spotNear(e.clientX, e.clientY);
        spots.forEach((x) => x.classList.toggle("is-over", x.dataset.place === k));
      });
      const up = (e) => {
        if (!drag || drag.b !== b) return;
        const g0 = drag;
        drag = null;
        spots.forEach((x) => x.classList.remove("is-over"));
        if (g0.ghost) g0.ghost.remove();
        if (g0.moved) {
          b.dataset.dragged = "1";
          setTimeout(() => delete b.dataset.dragged, 60);
          if (e.type === "pointerup") drop(b, spotNear(e.clientX, e.clientY));
          else hold(null);
        }
      };
      b.addEventListener("pointerup", up);
      b.addEventListener("pointercancel", up);
      // 也可以點一下東西、再點一下地方
      b.addEventListener("click", () => {
        if (busy || b.dataset.dragged) return;
        sfx("pick");
        jelly(b, 0.8);
        hold(held === b ? null : b);
      });
    });
    spots.forEach((x) => {
      const go = () => held && drop(held, x.dataset.place);
      x.addEventListener("click", go);
      x.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go()));
    });
    if (!T.of(d.state(), d.sid).t["hear/" + id]) await d.zh("聽聽看，把東西拖到它說的地方。");
    else await wait(400);
    if (!f.on()) return;
    say(false);
    await over;
    if (!f.on()) return;
    // 讓他看一下完成的樣子
    await wait(500);
    const at = D.DO.findIndex((x) => x.id === id),
      nx = D.DO[at + 1];
    ending(f, "hear", "hear/" + id, { right, total: orders.length }, {
      t0,
      again: () => doIt(root, id),
      back: "tot/hear",
      next: nx ? "tot/hear/" + nx.id : "",
      got: things.map((x) => x[1]),
      say: (r) => (r.stars === 3 ? "一整句英文都聽懂了！" : "都放好了！再玩一次，會聽得更清楚。"),
    });
  }

  // ---------- 寫 ----------
  const TRACE = {
    line: () => D.LINES.map(([id, name, from, to, s]) => ({ id: "line-" + id, name, from, to, strokes: s.map((p) => ({ d: p })) })),
    num: () => D.DIGITS.map(([n, zh, s]) => ({ id: "num-" + n, name: zh, n: Number(n), text: n, strokes: s.map((p) => ({ d: p })) })),
    zy: () => Object.keys(D.ZHUYIN).map((c) => ({ id: "zy-" + c, name: `${D.ZHUYIN[c][0]}的${c}`, word: D.ZHUYIN[c][0], pic: D.ZHUYIN[c][1], glyph: c })),
    char: () => Object.keys(D.CHARS).map((c) => ({ id: "char-" + c, name: D.CHARS[c][0], pic: D.CHARS[c][1], glyph: c })),
  };
  const allTrace = () => [...TRACE.line(), ...TRACE.num(), ...TRACE.zy(), ...TRACE.char()];
  function write(root, deps) {
    d = deps;
    const done = T.of(d.state(), d.sid).t;
    const tell = () => d.zh("選一個，用手指跟著畫。");
    const f = frame(root, "write", { say: tell });
    const cell = (x, inside, cls) => `<a class="tt-cell ${cls || ""}${done["write/" + x.id] ? " is-done" : ""}" href="#tot/write/${encodeURIComponent(x.id)}" data-go="tot/write/${encodeURIComponent(x.id)}" aria-label="${d.E(x.name)}${done["write/" + x.id] ? "，寫過了" : ""}">${inside}</a>`;
    const line = (x) => cell(x, `<svg viewBox="0 0 1024 1024" aria-hidden="true">${x.strokes.map((s) => `<path d="${s.d}"/>`).join("")}</svg><span class="tt-corner">${pic(x.from)}</span>`, "is-line");
    f.body.innerHTML =
      `<div class="tt-cells is-line">${TRACE.line().map(line).join("")}</div><h2 class="tt-sub">數字</h2><div class="tt-cells">${TRACE.num().map((x) => cell(x, `<svg viewBox="0 0 1024 1024" aria-hidden="true">${x.strokes.map((s) => `<path d="${s.d}"/>`).join("")}</svg>`)).join("")}</div>` +
      `<h2 class="tt-sub">注音</h2><div class="tt-cells is-zy">${TRACE.zy().map((x) => cell(x, `<b>${x.glyph}</b>`)).join("")}</div><h2 class="tt-sub">國字</h2><div class="tt-cells">${TRACE.char().map((x) => cell(x, `<b class="is-han">${x.glyph}</b>`)).join("")}</div>`;
    bindOpen(f.body);
    tell();
  }
  // 沿著中線一路拖過去：離開線就停下來等，不會算錯
  const SVGNS = "http://www.w3.org/2000/svg";
  async function trace(root, deps, id) {
    d = deps;
    const list = allTrace(),
      no = list.findIndex((x) => x.id === id);
    if (no < 0) return d.go("tot/write");
    const x = list[no],
      t0 = Date.now(),
      kind = id.split("-")[0];
    const tell = () => d.zh(kind === "line" ? x.name : kind === "num" ? x.name : kind === "zy" ? `${x.word}的${x.glyph}` : x.name);
    const f = frame(root, "write", { back: "tot/write", cls: "is-play is-trace", say: tell });
    let strokes = x.strokes;
    if (x.glyph) {
      try {
        await L.Write.load([x.glyph]);
      } catch (_) {
        // 筆順讀不到（離線又沒存過）：回去選別的
      }
      if (!f.on()) return;
      const gl = L.Write.has(x.glyph) ? L.Write.glyph(x.glyph) : null;
      if (!gl) return d.go("tot/write");
      strokes = gl.strokes.map((s) => ({ d: "M" + s.m.map((p) => p.join(" ")).join("L"), out: gl.zy ? "" : s.d }));
    }
    const fat = kind === "line" ? 96 : x.glyph && !strokes[0].out ? 84 : 92;
    f.body.innerHTML = `<div class="tt-trace"><svg class="tt-paper" viewBox="0 0 1024 1024" role="img" aria-label="${d.E(x.name)}，跟著畫">${kind === "line" ? "" : '<path class="tt-tian" d="M512 0V1024M0 512H1024"/>'}<g class="g-way"></g><g class="g-ink"></g><g class="g-end"></g><g class="g-me"></g></svg></div>`;
    const svg = f.body.querySelector("svg"),
      G = (c) => svg.querySelector(".g-" + c);
    const mk = (tag, a) => {
      const n = document.createElementNS(SVGNS, tag);
      for (const k in a) n.setAttribute(k, a[k]);
      return n;
    };
    // 底：淡淡的路（國字用真的字形）
    strokes.forEach((s) => G("way").append(s.out ? mk("path", { d: s.out, class: "is-shape" }) : mk("path", { d: s.d, style: `stroke-width:${fat}px` })));
    const face = (name, s) => `<svg x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" viewBox="-2 -2 36 36" overflow="visible">${K.group(name)}</svg>`;
    if (x.to) {
      const last = mk("path", { d: strokes[strokes.length - 1].d }),
        q = last.getPointAtLength(last.getTotalLength());
      G("end").innerHTML = `<g transform="translate(${Math.min(930, q.x + 60)} ${q.y})">${face(x.to, 150)}</g>`;
    }
    const guide = x.from || "honeybee";
    let k = 0,
      cur = null;
    function begin() {
      const s = strokes[k];
      const way = mk("path", { d: s.d });
      const len = way.getTotalLength(),
        n = Math.max(12, Math.round(len / 9));
      const pts = Array.from({ length: n + 1 }, (_, i) => {
        const p = way.getPointAtLength((len * i) / n);
        return [p.x, p.y];
      });
      const ink = mk("path", { d: s.d, class: "tt-ink", style: `stroke-width:${s.out ? 190 : fat}px` });
      ink.style.strokeDasharray = `${len + 5} ${len + 200}`;
      ink.style.strokeDashoffset = len + 5;
      if (s.out) {
        const cid = "ttc" + k + Math.random().toString(36).slice(2, 6),
          c = mk("clipPath", { id: cid });
        c.append(mk("path", { d: s.out }));
        ink.setAttribute("clip-path", `url(#${cid})`);
        G("ink").append(c);
      }
      G("ink").append(ink);
      cur = { pts, len, n, ink, at: 0, down: false, dash: len / n };
      G("me").innerHTML = `<g class="tt-ring"><circle r="86"/></g><g class="tt-dots"></g><g class="tt-bee">${face(guide, kind === "line" ? 170 : 150)}</g>`;
      // 前面的路：幾個小點，告訴他往哪裡走
      const dots = G("me").querySelector(".tt-dots");
      for (let i = 1; i <= Math.floor(len / 95); i++) {
        const p = way.getPointAtLength(i * 95);
        dots.append(mk("circle", { cx: p.x, cy: p.y, r: 11, "data-at": (i * 95) / len }));
      }
      place();
    }
    function place() {
      const p = cur.pts[cur.at];
      const t = `translate(${p[0]}px,${p[1]}px)`;
      G("me").querySelector(".tt-bee").style.transform = t;
      G("me").querySelector(".tt-ring").style.transform = t;
      cur.ink.style.strokeDashoffset = Math.max(0, cur.len + 5 - cur.at * cur.dash);
      G("me").querySelectorAll(".tt-dots circle").forEach((c) => c.classList.toggle("is-past", Number(c.dataset.at) <= cur.at / cur.n));
    }
    const pos = (e) => {
      const m = svg.getScreenCTM().inverse();
      return new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    };
    let tick = 0;
    function move(e) {
      if (!cur || !cur.down) return;
      const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const v of events.length ? events : [e]) {
        const p = pos(v);
        // 只往前找一小段：繞圈圈的時候不會直接跳到後面
        let best = -1,
          far = 118;
        const reach = Math.max(6, Math.ceil(130 / cur.dash));
        for (let i = cur.at; i <= Math.min(cur.n, cur.at + reach); i++) {
          const q = Math.hypot(p.x - cur.pts[i][0], p.y - cur.pts[i][1]);
          if (q < far) ((far = q), (best = i));
        }
        if (best > cur.at) {
          cur.at = best;
          if (Math.floor((cur.at / cur.n) * 6) > tick) ((tick = Math.floor((cur.at / cur.n) * 6)), sfx("tap"));
        }
      }
      place();
      if (cur.at >= cur.n - Math.max(1, Math.round(26 / cur.dash))) endStroke();
    }
    let over;
    const done = new Promise((r) => (over = r));
    function endStroke() {
      cur.at = cur.n;
      place();
      cur.ink.style.strokeDashoffset = 0;
      cur = null;
      tick = 0;
      sfx("stroke", k);
      k++;
      if (k < strokes.length) begin();
      else {
        G("me").innerHTML = "";
        over();
      }
    }
    svg.addEventListener("pointerdown", (e) => {
      if (!cur) return;
      const p = pos(e),
        q = cur.pts[cur.at];
      if (Math.hypot(p.x - q[0], p.y - q[1]) > 210) {
        // 沒從小動物這裡開始：小動物跳一下，提醒他在這裡
        jelly(G("me").querySelector(".tt-ring circle"), 1.6);
        sfx("tap");
        return;
      }
      cur.down = true;
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    svg.addEventListener("pointermove", move);
    for (const ev of ["pointerup", "pointercancel"]) svg.addEventListener(ev, () => cur && (cur.down = false));
    begin();
    const news = !T.of(d.state(), d.sid).log.some((q) => q.a[1] > 0);
    (async () => {
      await tell();
      if (f.on() && news && cur) d.zh("按住小動物，沿著點點往前走。");
    })();
    await done;
    if (!f.on()) return;
    await wait(350);
    // 寫好了：變出圖來
    const show = x.pic || (x.n ? `@many-${x.n}` : x.from);
    if (kind !== "line") {
      f.body.querySelector(".tt-trace").append(el(`<span class="tt-pop">${pic(show)}</span>`));
      sfx("pop");
      jelly(f.body.querySelector(".tt-pop"), 1.2);
      await d.zh(kind === "num" ? x.name : kind === "zy" ? `${x.word}的${x.glyph}` : x.name);
      await wait(300);
      if (!f.on()) return;
    }
    const nx = list[no + 1];
    ending(f, "write", "write/" + id, { right: 1, total: 1 }, {
      t0,
      again: () => trace(root, deps, id),
      back: "tot/write",
      next: nx ? "tot/write/" + encodeURIComponent(nx.id) : "",
      got: [show],
      say: () => (kind === "line" ? "畫好了，走得好穩！" : "寫好了，好漂亮！"),
    });
  }

  // ---------- 敲敲鼓（2026-12-31）：音樂教室的空靈鼓，走進來才載入（js/music/tot.js） ----------
  const DRUM = `<svg viewBox="-130 -128 260 262" aria-hidden="true"><ellipse cy="18" rx="118" ry="112" fill="rgba(16,48,44,.22)"/><circle cy="8" r="120" fill="#1f4f57" stroke="#10302c" stroke-width="6"/><circle r="120" fill="#2f6f79" stroke="#10302c" stroke-width="6"/>${[180, 140, 220, 95, 265, 50, 310, 0].map((a, i) => `<path class="tdd" style="--i:${i}" transform="rotate(${a})" d="M-22 -86a22 22 0 0 1 44 0l-7 40h-30z" fill="${i === 2 ? "#f7c93c" : "#5a98a2"}" stroke="#10302c" stroke-width="5" stroke-linejoin="round"/>`).join("")}</svg>`;
  const drumTile = () => (L.Music ? `<a class="td-door" href="#tot/hear/drum" data-go="tot/hear/drum" aria-label="敲敲鼓">${DRUM}<span class="td-pics">${["star", "tiger-face", "honeybee", "ewe", "shortcake", "snowman-without-snow"].map((p) => `<i>${pic(p)}</i>`).join("")}</span></a>` : "");
  function drumPage(root, deps, id) {
    d = deps;
    const f = frame(root, "hear", { back: "tot/hear", cls: "is-play is-drum", say: () => d.zh("敲敲看，每一片的聲音都不一樣。按一張圖，就有一首歌。") });
    f.body.innerHTML = `<div class="td-wait">${DRUM}</div>`;
    L.Music.load().then((ok) => {
      if (!f.on()) return;
      if (!ok) return d.go("tot/hear");
      L.MusicTot.play(f, d, kit, id);
    });
  }

  // ---------- 想 ----------
  const GAMES = [
    ["sequence", "找規律"], ["matrix", "九宮格"], ["pieces", "拼拼看"], ["recall", "記住順序"], ["tangram", "七巧板"], ["sudoku", "小數獨"],
  ];
  function think(root, deps) {
    d = deps;
    const t = T.of(d.state(), d.sid).t;
    const tell = () => d.zh("選一個來玩。");
    const f = frame(root, "think", { say: tell });
    const star = (id) => `<span class="tt-mini" aria-hidden="true">${[1, 2, 3].map((k) => `<i class="${t[id] && t[id][1] >= k ? "is-on" : ""}"></i>`).join("")}</span>`;
    f.body.innerHTML =
      `<div class="tt-shelf is-game"><a class="tt-tile c-sky" href="#tot/think/pairs" data-go="tot/think/pairs" aria-label="翻牌"><span class="tt-cards">${[0, 1, 2].map((i) => `<i style="--i:${i}">${i === 1 ? pic("cat-face") : ""}</i>`).join("")}</span>${star("think/pairs")}</a>` +
      `<a class="tt-tile c-sun" href="#tot/think/odd" data-go="tot/think/odd" aria-label="哪個不一樣"><span class="tt-four">${["dog-face", "bear", "rabbit-face", "bus"].map((p) => pic(p)).join("")}</span>${star("think/odd")}</a>` +
      GAMES.map(([id, name], i) => `<a class="tt-tile is-art c-${TINTS[(i + 2) % 5]}" href="#tot/think/${id}" data-go="tot/think/${id}" aria-label="${name}">${d.art(id)}</a>`).join("") +
      `</div>`;
    bindOpen(f.body);
    tell();
  }
  // 動腦的遊戲（js/brain.js）放進大圖版的外框：一題一個點，玩法用講的
  function brain(root, deps, type, lv) {
    d = deps;
    const t0 = Date.now(),
      n = L.Brain.TYPE[type].n;
    let line = "";
    const f = frame(root, "think", { back: "tot/think", cls: "is-play is-brain", mid: n > 1 ? bar(n) : "", say: () => line && d.zh(line) });
    const marks = Array.from(root.querySelectorAll(".tt-bar i"));
    const at = GAMES.findIndex((x) => x[0] === type),
      nx = GAMES[at + 1];
    deps.brain(f.body, type, lv, {
      ask: (text) => (line = text),
      step: (i) => marks.forEach((x, k) => (x.className = k < i ? "is-ok" : "")),
      end: (r) => {
        marks.forEach((x) => (x.className = "is-ok"));
        ending(f, "think", "think/" + type, { right: r.right || 1, total: r.total, star: r.stars || 1 }, {
          t0,
          again: () => brain(root, deps, type),
          back: "tot/think",
          next: nx ? "tot/think/" + nx[0] : "",
          got: [],
          say: () => (r.opened ? "過關了，下一次會更難一點點喔！" : r.stars === 3 ? "三顆星，全部亮起來了！" : "做完了！再玩一次會更熟。"),
        });
      },
    });
  }
  async function pairsGame(root, deps) {
    d = deps;
    const id = "think/pairs",
      t0 = Date.now(),
      rec = T.of(d.state(), d.sid).t[id];
    const cards = T.pairs(rec ? rec[0] : 0);
    const f = frame(root, "think", { back: "tot/think", cls: "is-play", say: () => d.zh("翻開兩張一樣的圖。") });
    const [cols, rows] = (g.innerWidth > g.innerHeight ? { 6: [3, 2], 8: [4, 2], 10: [5, 2], 12: [4, 3], 16: [6, 3], 20: [5, 4] } : { 6: [2, 3], 8: [2, 4], 10: [2, 5], 12: [3, 4], 16: [4, 4], 20: [4, 5] })[cards.length];
    f.body.innerHTML = `<ul class="tt-flip" style="--cols:${cols};--rows:${rows}">${cards.map((w, i) => `<li><button type="button" data-i="${i}" aria-label="第 ${i + 1} 張牌"><span class="a" aria-hidden="true">${L.Art.mascot("hello", "", null)}</span><span class="b c-${TINTS[Math.floor(i / 2) % 5]}">${pic(w.pic)}</span></button></li>`).join("")}</ul>`;
    const bs = Array.from(f.body.querySelectorAll("button"));
    let up = [],
      left = cards.length / 2,
      miss = 0,
      busy = false,
      seen = new Set(),
      over;
    const done = new Promise((r) => (over = r));
    bs.forEach((b, i) => {
      b.onclick = async () => {
        if (busy || up.includes(i) || b.classList.contains("is-got")) return;
        sfx("flip");
        b.classList.add("is-up");
        b.setAttribute("aria-label", cards[i].en);
        up.push(i);
        const say = d.en(cards[i].en);
        if (up.length < 2) return void seen.add(i);
        busy = true;
        const [a, c] = up;
        if (cards[a] === cards[c]) {
          await wait(240);
          if (L.Sfx) L.Sfx.play("right", cards.length / 2 - left + 1);
          [bs[a], bs[c]].forEach((x) => (x.classList.add("is-got"), jelly(x), burst(x, 8)));
          left--;
          up = [];
          busy = false;
          if (!left) {
            await say;
            over();
          }
          return;
        }
        // 翻過的牌還記錯才算錯
        if (seen.has(c) || seen.has(a)) miss++;
        seen.add(c);
        await say;
        await wait(420);
        if (!f.on()) return;
        [bs[a], bs[c]].forEach((x) => x.classList.remove("is-up"));
        up = [];
        busy = false;
      };
    });
    if (!rec) d.zh("翻開兩張一樣的圖。");
    await done;
    await wait(500);
    if (!f.on()) return;
    const n = cards.length / 2;
    ending(f, "think", id, { right: Math.max(1, n - Math.floor(miss / 3)), total: n }, { t0, again: () => pairsGame(root, deps), back: "tot/think", next: "tot/think/odd", got: [...new Set(cards.map((w) => w.pic))], say: () => "全部都找到了！" });
  }
  async function oddGame(root, deps) {
    d = deps;
    const t0 = Date.now(),
      qs = T.odd(6),
      tell = () => d.zh("哪一個跟別人不一樣？");
    const f = frame(root, "think", { back: "tot/think", cls: "is-play", mid: bar(qs.length), say: tell });
    const marks = Array.from(root.querySelectorAll(".tt-bar i"));
    let right = 0;
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i];
      const box = el(`<div class="tt-ask n-4 is-odd"><ul class="tt-opts n-4">${q.opts.map((o, k) => `<li><button type="button" class="tt-opt c-paper" aria-label="${d.E(o.w.zh)}">${picOf({ pic: o.w.pic })}</button></li>`).join("")}</ul></div>`);
      f.body.replaceChildren(box);
      const bs = Array.from(box.querySelectorAll(".tt-opt"));
      const ok = await new Promise((done) => {
        let first = true,
          shut = false;
        bs.forEach((b, k) => {
          b.onclick = async () => {
            if (shut) return;
            if (!q.opts[k].ok) {
              first = false;
              sfx("wrong");
              b.classList.remove("is-no");
              void b.offsetWidth;
              b.classList.add("is-no");
              d.zh(`${q.opts[k].w.zh}，再看看別的。`);
              return;
            }
            shut = true;
            if (L.Sfx) L.Sfx.play("right", first ? right + 1 : 1);
            b.classList.add("is-yes");
            jelly(b);
            burst(b, 12);
            bs.forEach((x) => x !== b && x.classList.add("is-same"));
            await wait(250);
            await d.zh(q.say);
            await wait(350);
            done(first);
          };
        });
        if (i === 0) tell();
      });
      if (!f.on()) return;
      if (ok) right++;
      marks[i].className = ok ? "is-ok" : "is-on";
    }
    ending(f, "think", "think/odd", { right, total: qs.length }, { t0, again: () => oddGame(root, deps), back: "tot/think", next: "tot/think/sequence", got: qs.map((q) => q.opts.find((o) => o.ok).w.pic), say: (r) => (r.stars === 3 ? "看得好仔細！" : "都找出來了！") });
  }

  // ---------- 看 ----------
  // 看：先選要聽故事、看電影、做實驗，還是出去找（2026-12-23 起，原本電影和實驗排在同一頁）
  const SEE = [
    ["books", "聽故事"],
    ["films", "看電影"],
    ["labs", "做實驗"],
    ["go", "出去找一找"],
  ];
  function see(root, deps) {
    d = deps;
    const f = frame(root, "see", { say: () => hello(true), cls: "is-play is-see4" });
    const art = {
      books: () => (L.StoryUI ? L.StoryUI.mini(L.Stories.get("g1-umbrella")) : pic("open-book")),
      films: () => `<span class="tt-screen">${pic("milky-way")}</span><i class="tt-play">${d.icon("play")}</i>`,
      labs: () => pic("seedling") + pic("magnet") + pic("butterfly"),
      go: () => pic("footprints") + pic("leaf-fluttering-in-wind") + pic("camera"),
    };
    const has = SEE.filter(([k]) => (k === "books" ? L.StoryUI && L.Stories : k === "go" ? L.Field && d.outing : true));
    f.body.innerHTML = `<div class="tt-four4">${has.map(([k, name]) => `<a class="tt-tile is-${k}" href="#tot/see/${k}" data-go="tot/see/${k}" aria-label="${name}">${art[k]()}</a>`).join("")}</div>`;
    bindOpen(f.body);
    const tiles = Array.from(f.body.querySelectorAll(".tt-tile"));
    async function hello(again) {
      if (!again) await d.zh("想看什麼？");
      for (let i = 0; i < has.length; i++) {
        if (!f.on()) return;
        tiles.forEach((x, k) => x.classList.toggle("is-call", k === i));
        await d.zh(has[i][1]);
        await wait(120);
      }
      tiles.forEach((x) => x.classList.remove("is-call"));
    }
    hello();
  }
  // 立體故事書：一、二年級的六本，加上世說新語裡最簡單的十六則，全部用念的。一頁八本，兩邊的大箭頭翻頁（用手指滑也可以）
  let bookPage = 0;
  function books(root, deps) {
    d = deps;
    const tell = () => d.zh("選一本，我念給你聽。"),
      all = [...L.Stories.by(1), ...L.Stories.by(2), ...L.Stories.old.filter((s) => s.g === 1)],
      pages = Math.ceil(all.length / 8);
    const f = frame(root, "see", { back: "tot/see", cls: `is-play is-books${pages > 1 ? " is-paged" : ""}`, say: tell, mid: pages > 1 ? bar(pages) : "" });
    const rec = L.Stories.record(d.state(), d.sid).b;
    const leaf = (way, name, icon) => (pages > 1 ? `<button type="button" class="tt-round tt-leaf is-${way}" aria-label="${name}">${icon}</button>` : "");
    f.body.innerHTML = `${leaf("back", "前面幾本", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 4-8 8 8 8"/></svg>')}<div class="tt-shelf is-book"></div>${leaf("fwd", "還有幾本", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8"/></svg>')}`;
    const shelf = f.body.querySelector(".tt-shelf"),
      marks = [...root.querySelectorAll(".tt-bar i")],
      [back, fwd] = ["back", "fwd"].map((k) => f.body.querySelector(`.is-${k}`));
    const show = () => {
      shelf.innerHTML = all
        .slice(bookPage * 8, bookPage * 8 + 8)
        .map((s) => `<a class="tt-tile is-cover${rec[s.id] ? " is-read" : ""}" href="#story/${s.id}" data-go="story/${s.id}" aria-label="${d.E(s.t)}">${L.StoryUI.cover(s)}</a>`)
        .join("");
      bindOpen(shelf);
      marks.forEach((x, i) => x.classList.toggle("is-on", i === bookPage));
      if (back) ((back.disabled = !bookPage), (fwd.disabled = bookPage === pages - 1));
    };
    const turn = (by) => {
      const to = bookPage + by;
      if (to < 0 || to >= pages) return;
      const it = by > 0 ? fwd : back,
        held = document.activeElement === it;
      bookPage = to;
      sfx("flip");
      show();
      if (held && it.disabled) (by > 0 ? back : fwd).focus({ preventScroll: true });
      if (!still() && shelf.animate) shelf.animate([{ transform: `translateX(${by * 70}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "cubic-bezier(.2,.8,.3,1)" });
      d.quiet();
      d.zh(by > 0 ? "這裡還有。" : "選一本，我念給你聽。");
    };
    bookPage = Math.min(bookPage, pages - 1);
    show();
    if (back) {
      back.onclick = () => turn(-1);
      fwd.onclick = () => turn(1);
      let x0 = 0,
        y0 = 0;
      shelf.addEventListener("touchstart", (e) => ((x0 = e.touches[0].clientX), (y0 = e.touches[0].clientY)), { passive: true });
      shelf.addEventListener("touchend", (e) => {
        const x = e.changedTouches[0].clientX - x0,
          y = e.changedTouches[0].clientY - y0;
        if (Math.abs(x) > 56 && Math.abs(x) > Math.abs(y) * 1.6) turn(x < 0 ? 1 : -1);
      });
    }
    tell();
  }
  function films(root, deps) {
    d = deps;
    const tell = () => d.zh("想看哪一部？");
    const f = frame(root, "see", { back: "tot/see", cls: "is-play is-films", say: tell });
    f.body.innerHTML = `<div class="tt-shelf is-two">${d.films().map((x) => `<a class="tt-tile is-film" href="#${x.href}" data-go="${x.href}" aria-label="電影：${d.E(x.title)}"><span class="tt-screen">${pic(x.pic)}</span><i class="tt-play">${d.icon("play")}</i></a>`).join("")}</div>`;
    bindOpen(f.body);
    tell();
  }
  function labs(root, deps) {
    d = deps;
    const tell = () => d.zh("想玩哪一個？");
    const f = frame(root, "see", { back: "tot/see", say: tell });
    const t = T.of(d.state(), d.sid).t;
    f.body.innerHTML = `<div class="tt-shelf">${D.SEE.map(([id, name, p], i) => `<a class="tt-tile c-${TINTS[(i + 2) % 5]}${t["see/" + id] ? " is-done" : ""}" href="#tot/see/${id}" data-go="tot/see/${id}" aria-label="${d.E(name)}">${pic(p)}</a>`).join("")}</div>`;
    bindOpen(f.body);
    tell();
  }
  // 出去找一找：今天的三個任務，任務用念的；回來拍一張，貼進自己的立體書
  function outing(root, deps) {
    d = deps;
    const list = L.Field.today(d.state(), d.sid, 1, new Date()),
      own = L.Field.list(d.state(), d.sid).length;
    const tell = () => d.zh("選一個，我告訴你要找什麼。");
    const f = frame(root, "see", { back: "tot/see", say: tell });
    f.body.innerHTML = `<div class="tt-shelf is-go">${list.map((x, i) => `<a class="tt-tile c-${TINTS[(i + 1) % 5]}" href="#tot/see/go/${x.id}" data-go="tot/see/go/${x.id}" aria-label="${d.E(x.t)}">${pic(x.pic)}<i class="tt-play">${pic("footprints")}</i></a>`).join("")}</div>${own ? `<div class="tt-shelf is-go is-mine"><a class="tt-tile is-own" href="#field/book" data-go="field/book" aria-label="打開我的觀察本">${pic("open-book")}<b>${own}</b></a></div>` : ""}`;
    bindOpen(f.body);
    tell();
  }
  function outOne(root, deps, id) {
    d = deps;
    const F = L.Field,
      x = F.get(id);
    if (!x) return d.go("tot/see/go");
    const tell = () => d.zh(`${x.t}。${x.go.join("")}${x.big ? "這個要找大人一起去。" : ""}找到了，回來按照相機，拍一張給我看。`);
    const f = frame(root, "see", { back: "tot/see/go", cls: "is-play is-out", say: tell });
    f.body.innerHTML =
      `<div class="tt-out"><button type="button" class="tt-tile is-find" aria-label="再聽一次要找什麼">${pic(x.pic)}${L.Art.mascot("curious")}</button>` +
      `<label class="tt-cam"><input type="file" accept="image/*" capture="environment" aria-label="拍一張照片"/>${pic("camera")}</label></div>`;
    const cam = f.body.querySelector(".tt-cam");
    f.body.querySelector(".is-find").onclick = (e) => (jelly(e.currentTarget, 0.6), tell());
    cam.querySelector("input").onchange = async (e) => {
      const file = e.target.files[0];
      if (!file || cam.classList.contains("is-busy")) return;
      cam.classList.add("is-busy");
      try {
        const blob = await F.shrink(file);
        const r = d.mutate((s) => {
          const one = F.add(s, d.sid, id, "", true, new Date());
          T.finish(s, d.sid, "see/go", {}, new Date());
          return one;
        });
        try {
          await F.photo.put(r.k, blob);
          if (r.gone.length) await F.photo.del(r.gone);
        } catch (e2) {
          // 照片存不下：這一筆也不要留
          d.mutate((s) => F.drop(s, d.sid, r.k));
          throw e2;
        }
        if (!f.on()) return;
        const mark = d.outing(),
          url = URL.createObjectURL(blob);
        sfx("camera");
        f.body.innerHTML = `<div class="tt-out is-got"><figure class="tt-photo"><img src="${url}" alt="你拍的照片"/>${mark ? `<span class="tt-mark" aria-hidden="true">${mark}</span>` : ""}</figure><div class="tt-ways"><a class="tt-round is-big" href="#field/book" data-go="field/book" aria-label="打開我的觀察本">${pic("open-book")}</a></div></div>`;
        f.body.querySelector("img").onload = () => URL.revokeObjectURL(url);
        bindOpen(f.body);
        const ph = f.body.querySelector(".tt-photo");
        setTimeout(() => f.on() && (sfx("stamp"), burst(ph, 20)), 350);
        f.setSay(() => d.zh("照片貼進你的書裡了。按這本書，打開來看。"));
        d.zh("哇，你找到了！照片貼進你的書裡了。按這本書，打開來看。");
      } catch (err) {
        cam.classList.remove("is-busy");
        d.notice(err.message, true);
        d.zh("這張照片打不開，再拍一張試試看。");
      }
    };
    tell();
  }
  function seeOne(root, deps, id) {
    d = deps;
    const no = D.SEE.findIndex((x) => x[0] === id),
      one = D.SEE[no],
      u = one && L.Units.get(id);
    if (!u) return d.go("tot/see/labs");
    const t0 = Date.now();
    const f = frame(root, "see", { back: "tot/see/labs", cls: "is-play is-lab" });
    const nx = D.SEE[no + 1] || D.SEE[0];
    f.body.innerHTML = `<div class="un-scene tt-lab"><figure></figure></div><div class="tt-ways"><a class="tt-round is-big" href="#tot/see/${nx[0]}" data-go="tot/see/${nx[0]}" aria-label="下一個">${d.icon("arrow")}</a></div>`;
    try {
      L.UnitScenes.draw(f.body.querySelector("figure"), u.v, { E: d.E, icon: d.icon, talk: (text) => d.zh(text) });
    } catch (e) {
      if (g.console) g.console.error(e);
      return d.go("tot/see/labs");
    }
    bindOpen(f.body);
    const cap = f.body.querySelector(".sc-cap");
    // 圖的比例、說明和按鈕多高：讓整張剛好放進一個畫面
    const fig = f.body.querySelector("figure"),
      svg = fig.querySelector(".sc-stage svg");
    const fit = () => {
      if (!f.on() || !svg || !svg.viewBox.baseVal.height) return;
      const vb = svg.viewBox.baseVal;
      f.body.style.setProperty("--r", (vb.width / vb.height).toFixed(4));
      f.body.style.setProperty("--ctl", Math.ceil(fig.offsetHeight - svg.getBoundingClientRect().height) + 2 + "px");
    };
    fit();
    requestAnimationFrame(fit);
    let touched = false,
      timer = 0;
    const caption = () => (cap ? cap.textContent.trim() : "");
    // 孩子動了圖，停下來的時候把說明念出來
    if (cap)
      new MutationObserver(() => {
        if (!touched) return;
        clearTimeout(timer);
        timer = setTimeout(() => f.on() && d.zh(caption()), 550);
      }).observe(cap, { childList: true, characterData: true, subtree: true });
    fig.addEventListener("pointerdown", () => (touched = true), true);
    f.setSay(() => d.zh(touched && caption() ? caption() : one[3]));
    d.zh(one[3]);
    // 動手玩過才算看過
    let saved = false;
    f.body.addEventListener("pointerup", () => {
      if (saved || Date.now() - t0 < 4000 || !touched) return;
      saved = true;
      d.mutate((s) => T.finish(s, d.sid, "see/" + id, { sec: (Date.now() - t0) / 1000 }, new Date()));
      if (d.stamp) d.stamp("see"); // 沒有這種章，只是記下今天有來
    });
  }

  // 網址裡的注音、國字會變成 %E3%84%85 這種寫法，要先換回來
  const plain = (x) => {
    try {
      return decodeURIComponent(x);
    } catch (_) {
      return x;
    }
  };
  function page(root, deps, path) {
    also = "";
    const [area, ...rest] = path.split("/"),
      id = plain(rest.join("/"));
    if (L.Music && /^hear\/drum(?:\/|$)/.test(path)) return drumPage(root, deps, id.slice(5));
    if (area === "hear") return id ? hearSet(root, deps, id) : hear(root, deps);
    if (area === "write") return id ? trace(root, deps, id) : write(root, deps);
    if (area === "see") {
      if (!id) return see(root, deps);
      if (id === "books" && L.StoryUI) return books(root, deps);
      if (id === "films") return films(root, deps);
      if (id === "labs") return labs(root, deps);
      if (id === "go" && L.Field) return outing(root, deps);
      if (id.startsWith("go/") && L.Field) return outOne(root, deps, id.slice(3));
      return seeOne(root, deps, id);
    }
    if (area === "think") {
      if (!id) return think(root, deps);
      if (id === "pairs") return pairsGame(root, deps);
      if (id === "odd") return oddGame(root, deps);
      const [type, lv] = id.split("/");
      if (GAMES.some((x) => x[0] === type)) return brain(root, deps, type, lv);
      return deps.go("tot/think");
    }
    return home(root, deps);
  }
  const stop = () => void token++;
  // 給英文路（js/tots-weeks-ui.js）、做怪獸和換衣服（js/tots-make.js）、便利商店用的
  const kit = { frame, ask, ending, bar, pic, el, wait, sfx, jelly, burst, bindOpen, picOf, TINTS, S, use: (deps) => (d = deps), play: (root, deps, id, step) => ((also = step || ""), hearSet(root, deps, id)), step: (k) => (also = k || "") };
  L.TotsUI = { page, stop, jelly, burst, open, SCENE, kit };
})(typeof window !== "undefined" ? window : globalThis);
