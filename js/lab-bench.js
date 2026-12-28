(function (g) {
  "use strict";
  // 數學實驗室的立體畫面（2026-12-27）：把單元裡的圖換成實驗桌上的教具。放在每個單元網頁的 <head>。
  // 原本的 SVG 還在（看不見，照樣可以點、可以拖），它就是資料；這裡看著它，一改變就把桌上的東西擺成一樣。
  // 所以出題、計算、批改都沒有動；切回「平面」只是把畫布拿掉。畫的程式在 js/lab3d.js（原始碼 tools/lab3d/）。
  const doc = g.document,
    root = doc.documentElement,
    me = doc.currentScript,
    BASE = me ? me.src.replace(/[^/]*$/, "") : "js/";
  const query = new URLSearchParams(g.location.search).get("look");
  const app = (() => {
    try {
      return g.parent !== g && g.parent.LS ? g.parent.LS : null; // 放在 App 的框框裡
    } catch (_) {
      return null;
    }
  })();
  const calm = Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const Bench = (g.Bench = { on: false, ready: null, set, rules: {}, stages: new Set(), redraw });
  if (app) root.classList.add("in-app");

  const can = () => {
    try {
      const x = doc.createElement("canvas").getContext("webgl2");
      return Boolean(x && (x.getExtension("EXT_color_buffer_float") || x.getExtension("EXT_color_buffer_half_float")));
    } catch (_) {
      return false;
    }
  };
  let engine = null; // 載入一次
  function load() {
    if (!engine)
      engine = new Promise((ok, no) => {
        const s = doc.createElement("script");
        s.src = BASE + "lab3d.js";
        s.onload = () => {
          const X = g.LAB3;
          X.setBase(BASE + "lab3d/");
          Promise.all([X.load(), fonts()]).then(() => ok(X), no);
        };
        s.onerror = () => (s.remove(), no(Error("沒有 lab3d.js")));
        doc.head.append(s);
      });
    return engine;
  }
  // 字要先準備好，才印得到木牌上
  function fonts() {
    if (!doc.fonts || !doc.fonts.load) return Promise.resolve();
    const list = [doc.fonts.load("700 24px 'Studio Serif'", "0123456789分與合")];
    return Promise.race([Promise.all(list).catch(() => 0), new Promise((r) => g.setTimeout(r, 1500))]);
  }
  const css = (k) => g.getComputedStyle(root).getPropertyValue(k).trim();
  const own = () => Boolean(g.MP);

  // 東西放到桌上的聲音（在 App 裡才有，照 App 的音效開關）。一次來很多樣，只響前幾聲
  const TONE = { wood: "clack", paper: "slide", plastic: "click", metal: "clink", glass: "ting", soft: "pat", pour: "pour" };
  let heard = 0,
    many = 0;
  function sound(kind, n) {
    const S = app && app.Sfx,
      name = TONE[kind];
    if (!S || !name || !S.on() || !S.SCORE[name]) return;
    const t = g.performance.now();
    if (t - heard > 420) many = 0;
    if (many > 8 || t - heard < 34) return;
    heard = t;
    many++;
    const a = n && n.sh ? Math.sqrt(n.sh.w * n.sh.h) : 40;
    S.play(name, Math.max(0, Math.min(5, Math.round(5 - a / 22)))); // 小的東西聲音高
  }

  // ---------- 一塊會動的板子 ----------
  const EDGE = { big: [40, 44, 54, 44], small: [14, 14, 30, 14], roof: [36, 14, 34, 14], none: [0, 0, 0, 0] };
  class Stage {
    // host：圖所在的元素；o：{ svg 找圖的方法, box 是不是一塊網頁, plain 不要桌面（在紙上的小板子）, rules, scale }
    constructor(host, o) {
      this.host = host;
      this.o = o;
      const w = (this.wrap = doc.createElement("div"));
      w.className = "l3-stage" + (o.plain ? " is-plain" : "") + (o.box && !o.only ? " is-box" : "") + (o.only ? " is-through" : "");
      host.replaceWith(w);
      w.append(host);
      this.live = false;
      this.make();
      this.look = new MutationObserver(() => this.changed());
      this.look.observe(host, { childList: true, subtree: true, attributes: true, characterData: true });
      this.size = new ResizeObserver(() => this.fit());
      this.size.observe(w.closest("[data-l3-lay]") || w.parentElement);
      this.size.observe(host);
      this.size.observe(doc.querySelector("main") || doc.body); // 上面的東西變高變矮，木紋的位置也要跟著對
      // 拖著東西、拉桿在動的時候，東西馬上跟著走，不要慢慢滑
      this.on = [
        [host, "pointerdown", (e) => { const t = e.target.closest && e.target; if (!t) return; this.live = Boolean(t.closest("[data-drag]")) || !o.own; const a = t.closest("[data-act],button,[role=button]"); if (a && this.desk) this.desk.press(a); }],
        [g, "pointerup", () => { this.live = false; if (this.desk) this.desk.press(null); }],
        [g, "pointercancel", () => { this.live = false; if (this.desk) this.desk.press(null); }],
        [host, "focusin", () => this.focus()],
        [host, "focusout", () => this.focus()],
        [g, "scroll", () => this.ring && this.focus(), { passive: true }],
        // 樣式表裡慢慢轉、慢慢移的東西（天平）：動完以前，每一格都照著擺
        [host, "transitionrun", () => this.follow()],
        [host, "animationstart", () => this.follow()],
      ];
      if (o.scroll) this.on.push([host, "scroll", () => this.desk && this.desk.update({ live: true }), { passive: true, capture: true }]);
      for (const [t, k, f, q] of this.on) t.addEventListener(k, f, q);
      Bench.stages.add(this);
    }
    make() {
      const { o } = this;
      this.desk = new g.LAB3.Desk({ host: this.wrap, svg: () => (o.box ? this.host : o.many ? this.all() : this.find()), own: o.own, box: o.box, only: o.only, area: o.area, emoji: o.emoji, rules: o.rules, scale: o.scale, front: o.front, serif: css("--serif"), sans: css("--sans"), paper: o.paper, bare: o.bare, sheet: o.sheet, base: o.base, fine: o.fine, keep: Bench.keep, sound, window: o.scroll ? () => this.window() : null, lost: () => this.lost(), drawn: () => this.wrap.classList.add("is-on") });
      this.fit(true);
      if (this.o.scroll) this.chase();
      if (!calm && !Bench.keep) this.desk.rise();
    }
    find() {
      return this.o.svg ? this.host.querySelector(this.o.svg) : this.host.matches("svg") ? this.host : this.host.querySelector("svg");
    }
    // 板子上全部的圖（有的單元按了「顯示答案」會多一張）
    all() {
      const q = [...this.host.querySelectorAll("svg")];
      return q.length ? q : null;
    }
    // 會左右捲的長圖：現在看到哪一段
    window() {
      const q = this.host.querySelector(this.o.scroll),
        k = this.k || 1;
      return q ? [q.scrollLeft / k, q.clientWidth / k] : null;
    }
    // 圖重新畫過，捲到哪裡要接著；剛剛動的那個角色如果跑出去了，就慢慢捲過去
    chase() {
      const q = this.host.querySelector(this.o.scroll);
      if (!q) return;
      if (q !== this.strip) {
        this.strip = q;
        q.scrollLeft = this.left || 0;
        q.addEventListener("scroll", () => ((this.left = q.scrollLeft), this.ends(q)), { passive: true });
      }
      this.ends(q);
      const now = [...q.querySelectorAll("text")].filter((t) => /[^\d\s]/.test(t.textContent)).map((t) => t.getAttribute("x") * this.k),
        old = this.at || now,
        i = now.findIndex((x, j) => x !== old[j]);
      this.at = now;
      const x = i < 0 ? null : Math.max(...now.filter((v, j) => v !== old[j]));
      if (x === null) return;
      const w = q.clientWidth,
        to = x > q.scrollLeft + w - 90 ? x - w + 170 : x < q.scrollLeft + 60 ? x - 90 : null;
      if (to !== null) q.scrollTo({ left: Math.max(0, to), behavior: calm ? "auto" : "smooth" });
    }
    // 左邊、右邊還有沒有：有的那一邊暗一點，看得出來還可以捲
    ends(q) {
      const L = q.scrollLeft > 3,
        R = q.scrollLeft + q.clientWidth < q.scrollWidth - 3;
      this.wrap.dataset.more = (L ? "l" : "") + (R ? "r" : "");
    }
    follow() {
      if (this.go || !this.desk || !this.host.getAnimations) return;
      const step = () => {
        const run = this.desk && this.host.getAnimations({ subtree: true }).some((a) => a.playState === "running" && a.effect && a.effect.getComputedTiming().iterations !== Infinity);
        this.go = run ? g.requestAnimationFrame(step) : 0;
        if (this.desk) this.desk.update({ live: true });
      };
      this.go = g.requestAnimationFrame(step);
    }
    // 顯示卡收回了畫布（平板切到別的 App 太久）：再做一次；又不行就回到平面
    lost() {
      const d = this.desk;
      this.desk = null;
      this.wrap.classList.remove("is-on");
      if (d) d.dispose();
      if (this.tried) return;
      this.tried = true;
      g.setTimeout(() => Bench.on && Bench.stages.has(this) && this.make(), 600);
    }
    changed() {
      if (this.raf) return;
      this.raf = g.requestAnimationFrame((now) => {
        this.raf = 0;
        if (!this.desk) return;
        if (!this.wrap.isConnected) return void this.dispose(true);
        const fast = now - (this.then || 0) < 70; // 一格一格在變（播動畫、拉桿）
        this.then = now;
        if (!this.o.box && (this.find() !== this.was || (this.o.many && this.all().length - 1 !== this.count))) this.fit(true, this.live || fast);
        else this.desk.update({ live: this.live || fast, still: calm });
        if (this.o.scroll) this.chase();
        this.focus();
      });
    }
    // 同一欄裡，板子下面還有多少東西（按鈕、說明）
    below(lay) {
      let h = 0;
      for (let p = this.wrap; p && p !== lay; p = p.parentElement) {
        for (let e = p.nextElementSibling; e && p.parentElement !== lay; e = e.nextElementSibling) if (e.offsetHeight) h += e.offsetHeight + 8;
      }
      const u = this.o.under && doc.querySelector(this.o.under);
      if (u) h += u.offsetHeight + 40;
      return Math.min(h, this.o.most || g.innerHeight * 0.4);
    }
    room() {
      let p = this.wrap.parentElement;
      while (p && !p.clientWidth) p = p.parentElement; // display: contents 的外層沒有寬度
      return p ? p.clientWidth : 0;
    }
    // 圖有多大、桌面留多少：寬的時候看高度夠不夠，整塊板子和按鈕要在一個畫面裡
    fit(draw, live) {
      const d = this.desk,
        s = this.o.box ? this.host : this.find();
      if (!d || !s) return;
      this.was = s;
      const vb = this.o.box ? null : (s.getAttribute("viewBox") || "0 0 640 380").split(/[\s,]+/).map(Number),
        scale = this.o.scale || 1,
        plain = this.o.plain,
        wide = g.innerWidth > 900,
        E = plain ? EDGE.none : this.o.edge || (g.innerWidth < 560 ? (this.o.roof ? EDGE.roof : EDGE.small) : EDGE.big),
        P = plain ? [60, 60, 60, 60] : E === EDGE.small || E === EDGE.roof ? [8, 8, 8, 8] : [18, 18, 18, 18], // 紙比圖大一圈
        room = this.room();
      if (!room) return;
      let W, k;
      if (this.o.only) {
        // 網頁還看得到，只有裡面的圖換成立體的
        k = 1;
        d.o.edge = d.o.edgeFront = E;
        d.o.scale = 1;
      } else if (this.o.box) {
        // 網頁做的板子：照它本來的大小；太小的話整塊放大
        const wide2 = this.wrap.clientWidth - E[1] - E[3],
          z = this.o.zoom && g.innerWidth > 900 ? this.o.zoom : 1;
        this.wrap.style.padding = `${E[0]}px ${E[1]}px ${E[2]}px ${E[3]}px`;
        this.wrap.style.setProperty("--l3-room", Math.floor(wide2) + "px");
        this.wrap.style.setProperty("--l3-tall", Math.floor(g.innerHeight - this.wrap.getBoundingClientRect().top - g.scrollY - E[0] - E[2] - 12) + "px");
        Object.assign(s.style, z === 1 ? { transform: "", transformOrigin: "", width: "" } : { transform: `scale(${z})`, transformOrigin: "0 0", width: wide2 / z + "px" });
        this.wrap.style.height = z === 1 ? "" : s.offsetHeight * z + E[0] + E[2] + "px";
        d.o.zoom = z;
        k = 1;
        d.o.edge = E;
        d.o.scale = 1;
        this.wrap.style.width = "";
      } else if (this.o.scroll) {
        // 長長的圖：高度照比例，左右用捲的
        const w = vb[2] * scale;
        k = Math.max(this.o.least || 1, Math.min(1.5, (room - E[1] - E[3]) / w));
        this.wrap.style.padding = E.map((v) => (v * k).toFixed(2) + "px").join(" ");
        s.style.width = (w * k).toFixed(2) + "px";
        s.style.height = (vb[3] * scale * k).toFixed(2) + "px";
        this.wrap.style.setProperty("--l3-in", E.map((v, i) => ((v - P[i]) * k).toFixed(2) + "px").join(" ")); // 紙的四邊在哪裡（紙比畫布小一圈）
        d.o.edge = E;
        this.k = k;
      } else {
        const w = vb[2] * scale,
          more = this.o.many ? this.all().slice(1) : [],
          h = vb[3] * scale + more.reduce((t, q) => t + q.viewBox.baseVal.height * scale + g.LAB3.GAP, 0);
        const lay = this.o.free ? null : this.wrap.closest("[data-l3-lay]");
        let full = plain ? Math.min(room, this.o.max || room) : Math.min(room, 860);
        if (lay && wide) {
          const all = lay.clientWidth,
            tools = lay.querySelector(".mp-tools"),
            top = this.wrap.getBoundingClientRect().top + g.scrollY,
            tall = g.innerHeight - top - (tools ? Math.max(58, tools.offsetHeight) : this.below(lay)) - 10; // 板子加上下面的按鈕，要在一個畫面裡
          full = Math.min(all - (this.o.side || 330), this.o.max || 900);
          full = Math.min(full, (Math.max(400, tall) / (h + E[0] + E[2])) * (w + E[1] + E[3]));
          lay.style.setProperty("--l3-w", Math.floor(full) + "px");
        }
        k = full / (w + E[1] + E[3]);
        if (!(k > 0.05)) return;
        W = w * k;
        this.wrap.style.width = Math.floor(full) + "px";
        this.wrap.style.padding = E.map((v) => (v * k).toFixed(2) + "px").join(" ");
        s.style.width = W.toFixed(2) + "px";
        for (const q of more) Object.assign(q.style, { width: (q.viewBox.baseVal.width * scale * k).toFixed(2) + "px", marginTop: (g.LAB3.GAP * k).toFixed(2) + "px" });
        this.count = more.length;
        d.o.edge = E;
      }
      d.o.pad = P;
      if (draw || !d.rect) d.update({ still: !d.rect || calm, live });
      const R = d.rect,
        w2 = (R[2] - R[0]) * k,
        h2 = (R[3] - R[1]) * k,
        key = [w2.toFixed(1), h2.toFixed(1)].join();
      if (this.o.scroll) this.wrap.style.setProperty("--l3-paper", (h2 - (E[0] - P[0] + E[2] - P[2]) * k).toFixed(2) + "px");
      d.canvas.style.width = w2 + "px";
      d.canvas.style.height = h2 + "px";
      if (this.o.only) Object.assign(d.canvas.style, { left: R[0] + "px", top: R[1] + "px" });
      if (this.key !== key) {
        this.key = key;
        d.fit(w2, h2);
        d.update({ still: calm, live: true });
      }
      const b = d.canvas.getBoundingClientRect();
      d.align(b.left + g.scrollX, b.top + g.scrollY, k);
      this.k = k;
    }
    // 鍵盤選到哪一塊：圖看不見，在上面畫一個框
    focus() {
      const f = doc.activeElement,
        t = f && this.host.contains(f) && f.matches("[data-act],[tabindex]") && f.matches(":focus-visible") ? f : null;
      if (!t) {
        if (this.ring) (this.ring.remove(), (this.ring = null));
        return;
      }
      const r = (this.ring = this.ring || this.wrap.appendChild(Object.assign(doc.createElement("i"), { className: "l3-ring" }))),
        a = t.getBoundingClientRect(),
        b = this.wrap.getBoundingClientRect();
      Object.assign(r.style, { left: a.left - b.left - 4 + "px", top: a.top - b.top - 4 + "px", width: a.width + 8 + "px", height: a.height + 8 + "px" });
    }
    dispose(gone) {
      this.look.disconnect();
      this.size.disconnect();
      for (const [t, k, f] of this.on) t.removeEventListener(k, f);
      g.cancelAnimationFrame(this.raf);
      g.cancelAnimationFrame(this.go);
      if (this.desk) this.desk.dispose();
      this.desk = null;
      Bench.stages.delete(this);
      if (gone) return;
      if (this.ring) this.ring.remove();
      const s = this.o.box ? this.host : this.find();
      if (s) for (const k of ["width", "height", "transform", "transformOrigin"]) s.style[k] = "";
      if (this.wrap.isConnected) this.wrap.replaceWith(this.host);
    }
  }

  // ---------- 不會動的圖（小挑戰、選項） ----------
  const queue = [];
  let busy = false;
  function picture(svg, o) {
    if (svg.closest(".l3-pic") || (!o.box && !svg.getAttribute("viewBox"))) return;
    const wrap = doc.createElement(o.box ? "div" : "span"),
      c = doc.createElement("canvas");
    wrap.className = "l3-pic" + (o.box ? " is-html" : "");
    if (o.white) wrap.classList.add("is-white");
    c.setAttribute("aria-hidden", "true");
    svg.replaceWith(wrap);
    wrap.append(svg, c);
    queue.push({ svg, c, wrap, o });
    next();
  }
  function next() {
    if (busy || !queue.length) return;
    busy = true;
    g.requestAnimationFrame(() => {
      const q = queue.shift();
      try {
        if (Bench.on && q.wrap.isConnected) paint(q);
      } catch (_) {
        /* 畫不出來就留著平面的圖 */
      }
      busy = false;
      next();
    });
  }
  function paint(q) {
    const b = q.svg.getBoundingClientRect();
    if (b.width < 8) return;
    const o = q.o,
      vb = o.box ? [0, 0, b.width, b.height] : q.svg.getAttribute("viewBox").split(/[\s,]+/).map(Number),
      k = Math.min(b.width / vb[2], b.height / vb[3]), // 圖的一個單位是幾個 px
      out = o.done ? 0 : 14, // 四邊多畫 14 px：木框和影子才不會被切齊
      e = 2 + out / k,
      drop = o.drop || 0, // 最下面的字超出圖的框：再往下多畫一點
      w = b.width + out * 2,
      h = b.height + out * 2 + drop * k;
    const pct = (v, all) => (v / all) * 100 + "%"; // 用百分比：卡片後來變寬，圖也跟著變
    if (out) Object.assign(q.c.style, { inset: `${pct(-out, b.height)} auto auto ${pct(-out, b.width)}`, width: pct(w, b.width), height: pct(h, b.height), maxWidth: "none" });
    g.LAB3.picture2(q.svg, q.c, w, h, { edge: [e, e, e + drop, e], pad: Array(4).fill(e + drop + 24), own: o.own, box: o.box, emoji: o.emoji, rules: o.rules, front: o.front, bare: o.bare, back: o.paper, white: o.white, scale: o.own || o.box ? 1 : Math.max(o.front ? 1.65 : 1, Math.min(2, b.width / vb[2])), serif: css("--serif"), sans: css("--sans"), paper: o.paper, n: 24 });
    q.wrap.classList.add("is-on");
    if (q.o.done) q.o.done(q.c);
  }
  // ---------- 字看不看得清楚 ----------
  // 桌子是深色的木頭，紙是白的。寫在木頭上的字要亮、寫在紙上的字要深；本來就有顏色的字（紅的時針、綠的分針）留著顏色，只調深淺。
  // 每次畫面變了就重新看一遍；切回平面全部還原。
  const inks = new Map();
  let inkTimer = 0;
  const rgb = (c) => { const m = String(c).match(/[\d.]+/g); return m ? [m[0] / 255, m[1] / 255, m[2] / 255, m.length > 3 ? Number(m[3]) : 1] : [0, 0, 0, 0]; };
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  // 這個字的下面是什麼：紙（有底色的框框）、桌上的圖、木頭
  function under(e, memo) {
    if (!e || e === doc.body || e === root) return "wood";
    if (memo.has(e)) return memo.get(e);
    const cs = g.getComputedStyle(e),
      P = Bench.page ? Bench.page.cfg : {};
    // light：直接放在木頭上的盤子、袋子，裡面是淺色的；wood：掛在紙外面的說明，底下是木頭
    let v = P.light && e.matches(P.light) ? "paper" : P.wood && e.matches(P.wood) ? "wood" : null;
    if (!v && cs.display === "contents") v = under(e.parentElement, memo); // 只是包著，自己的底色不會畫出來
    if (v) {
      memo.set(e, v);
      return v;
    }
    const b = rgb(cs.backgroundColor);
    if (b[3] > 0.35) v = lum(b) > 0.3 ? "paper" : "dark";
    else if (cs.backgroundImage !== "none" && !/url/.test(cs.backgroundImage)) {
      const m = cs.backgroundImage.match(/rgba?\([^)]*\)/),
        q = m ? rgb(m[0]) : null;
      if (q && q[3] > 0.35) v = lum(q) > 0.3 ? "paper" : "dark";
    }
    if (!v && e.classList.contains("l3-stage")) {
      const s = [...Bench.stages].find((x) => x.wrap === e);
      v = s && s.o.sheet === false && !s.o.base && !(s.desk && s.desk.front) ? "wood" : "paper"; // base：下面墊著盤子，裡面是淺色的
    }
    if (!v) v = under(e.parentElement, memo);
    memo.set(e, v);
    return v;
  }
  function plainInk() {
    for (const [e, old] of inks) { e.style.color = old[0]; e.style.textShadow = old[1]; if (!e.getAttribute("style")) e.removeAttribute("style"); }
    inks.clear();
  }
  function inkPass() {
    inkTimer = 0;
    plainInk();
    corner();
    const main = doc.querySelector("main");
    if (!Bench.on || !main) return;
    for (const e of main.querySelectorAll(".l3-note")) {
      const v = !e.textContent.trim() && !e.querySelector("img,svg,canvas,input,button");
      if (e.classList.contains("is-blank") !== v) e.classList.toggle("is-blank", v);
    }
    const memo = new Map(),
      seen = new Set(),
      todo = [],
      w = doc.createTreeWalker(main, g.NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const e = w.currentNode.parentElement;
      if (!w.currentNode.data.trim() || !e || seen.has(e)) continue;
      seen.add(e);
      if (e.closest("svg,script,style,noscript,option,select") || !e.offsetWidth) continue;
      const where = under(e, memo);
      if (where === "dark") continue;
      const cs = g.getComputedStyle(e),
        c = rgb(cs.color),
        l = lum(c),
        L = where === "wood" ? 0.075 : 0.84;
      if (c[3] < 0.05) continue; // 本來就藏起來的字（已經換成立體的東西）不要叫出來
      if ((Math.max(l, L) + 0.05) / (Math.min(l, L) + 0.05) >= 4.5) continue;
      const hi = Math.max(c[0], c[1], c[2]),
        lo = Math.min(c[0], c[1], c[2]),
        hue = hi - lo > 0.16;
      let to;
      if (!hue) to = where === "wood" ? "#f8e8c8" : "#3a2413";
      else {
        // 往白（或往黑）調，調到看得清楚為止
        const end = where === "wood" ? [1, 0.96, 0.86] : [0.05, 0.03, 0.01];
        let k = 0.1, q = c;
        for (; k < 1; k += 0.08) {
          q = [0, 1, 2].map((i) => c[i] + (end[i] - c[i]) * k);
          const m = lum(q);
          if ((Math.max(m, L) + 0.05) / (Math.min(m, L) + 0.05) >= 4.8) break;
        }
        to = `rgb(${q.map((v) => Math.round(v * 255)).join(" ")})`;
      }
      todo.push([e, to, where === "wood" ? "var(--carve)" : "none"]);
    }
    for (const [e, to, sh] of todo) {
      inks.set(e, [e.style.color, e.style.textShadow]);
      e.style.setProperty("color", to, "important");
      e.style.setProperty("text-shadow", sh, "important");
    }
  }
  // 桌角空著的時候，放一把三角板、一枝鉛筆（只是擺著，點不到）。有字、有紙、有按鈕的地方不放
  let bits = null;
  function corner() {
    const W = root.clientWidth, H = g.innerHeight, w = 420, h = Math.round(w * 0.792), main = doc.querySelector("main");
    let free = Bench.on && W >= 940 && Boolean(main);
    if (free) {
      const box = { l: W - w + 34, t: H - h + 30, r: W, b: H },
        hit = (r) => r.width > 2 && r.height > 2 && r.right > box.l && r.left < box.r && r.bottom > box.t && r.top < box.b,
        x = doc.createTreeWalker(main, g.NodeFilter.SHOW_TEXT),
        q = doc.createRange();
      for (const e of main.querySelectorAll("button,input,select,summary,img,canvas,.l3-stage,.l3-note,.readout-card,.question,.mp-task,aside,details")) if (hit(e.getBoundingClientRect())) { free = false; break; }
      while (free && x.nextNode()) if (x.currentNode.data.trim()) { q.selectNodeContents(x.currentNode); if (hit(q.getBoundingClientRect())) free = false; }
    }
    if (free && !bits) {
      bits = doc.createElement("img");
      bits.className = "l3-corner";
      bits.alt = "";
      bits.src = BASE + "lab3d/corner.webp";
      doc.body.append(bits);
    } else if (!free && bits) bits.remove(), (bits = null);
  }
  const inkSoon = () => { if (!inkTimer) inkTimer = g.setTimeout(inkPass, 60); };

  // ---------- 任務做到了：木頭印章蓋下來 ----------
  let won = false;
  function stampIt() {
    const box = doc.querySelector(".mp-task"),
      on = Boolean(box && box.querySelector("i.on"));
    if (on === won) return;
    won = on;
    if (!on || !Bench.on) return;
    const s = doc.createElement("span");
    s.className = "l3-seal" + (calm ? " is-calm" : "");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = `<img class="l3-ink" src="${BASE}lab3d/seal.webp" alt=""><i class="l3-shade"></i><img class="l3-stamper" src="${BASE}lab3d/stamp.webp" alt="">`;
    box.append(s);
    if (app && app.Sfx) g.setTimeout(() => app.Sfx.play("stamp"), calm ? 0 : 330);
  }

  // ---------- 找出這一頁的圖 ----------
  let watch = null,
    inkWatch = null;
  function scan() {
    if (!Bench.on) return;
    const cfg = Bench.page || null;
    if (own()) {
      const lay = doc.querySelector(".triangle-layout");
      if (lay) lay.dataset.l3Lay = "own";
      doc.querySelectorAll(".mp-board").forEach((b) => {
        if (b.closest(".l3-stage") || !b.querySelector("svg.mp-svg")) return;
        new Stage(b, { own: true, svg: "svg.mp-svg", plain: Boolean(b.closest(".mp-op")), paper: b.closest(".mp-op") ? "#fffdf6" : undefined });
      });
      doc.querySelectorAll(".question-visual svg.mp-svg, .option svg.mp-svg").forEach((s) => picture(s, { own: true, bare: true, paper: "#ffffff", white: true }));
    } else if (cfg) cfg.scan({ Stage, picture, doc });
  }
  function redraw() {
    for (const s of Bench.stages) s.fit(true);
  }
  // 現在外面是白天還是晚上（和門口那間教室同一套算法）：窗戶照進來的光不一樣
  function hour() {
    const want = new URLSearchParams(g.location.search).get("light");
    if (want) return want;
    const M = app && app.MathRoom;
    if (!M) return "night";
    const a = M.nowLight().alt;
    return a < -3 ? "night" : a < 8 ? "dusk" : "day";
  }
  // 可以轉的立體形體改用實驗桌的畫法。畫法可能比單元的程式先載好（快取裡拿的時候），所以單元要開始以前再叫一次
  let drawn = null;
  function wear() {
    if (!Bench.on || !drawn || !own() || (g.MP3 && g.MP3 === Bench.solid)) return;
    Bench.flat3 = Bench.flat3 || g.MP3;
    g.MP3 = Bench.solid = { supported: () => true, viewer: drawn.viewer, shot: drawn.shot };
  }
  Bench.wear = wear;
  function start() {
    root.classList.add("l3", "l3-wait");
    root.dataset.light = hour();
    Bench.on = true;
    return load().then(
      (X) => {
        if (!Bench.on) return false;
        drawn = X;
        wear();
        root.classList.remove("l3-wait");
        return true;
      },
      () => {
        stop();
        return false;
      },
    );
  }
  function stop() {
    Bench.on = false;
    root.classList.remove("l3", "l3-wait");
    if (watch) watch.disconnect();
    watch = null;
    if (inkWatch) inkWatch.disconnect();
    inkWatch = null;
    g.clearTimeout(inkTimer);
    inkTimer = 0;
    plainInk();
    corner();
    delete root.dataset.light;
    doc.querySelectorAll(".l3-seal").forEach((e) => e.remove());
    doc.querySelectorAll(".is-blank").forEach((e) => e.classList.remove("is-blank"));
    for (const s of [...Bench.stages]) s.dispose();
    doc.querySelectorAll(".l3-pic").forEach((w) => w.replaceWith(w.firstElementChild));
    queue.length = 0;
    if (Bench.page && Bench.page.undo) Bench.page.undo();
    doc.querySelectorAll("[data-l3-lay]").forEach((e) => (delete e.dataset.l3Lay, e.style.removeProperty("--l3-w")));
    if (Bench.solid && g.MP3 === Bench.solid) g.MP3 = Bench.flat3;
  }
  // 手指（滑鼠）往哪裡，眼睛就往那邊偏一點：看得到積木的另外一側
  if (!calm) {
    const look = (e, off) => {
      for (const s of Bench.stages) {
        if (!s.desk) continue;
        const b = s.wrap.getBoundingClientRect(),
          near = !off && e.clientX > b.left - 60 && e.clientX < b.right + 60 && e.clientY > b.top - 60 && e.clientY < b.bottom + 60;
        s.desk.look(near ? Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1)) : 0, near ? Math.max(-1, Math.min(1, ((e.clientY - b.top) / b.height) * 2 - 1)) : 0);
      }
    };
    g.addEventListener("pointermove", (e) => look(e), { passive: true });
    for (const k of ["pointerup", "pointercancel"]) g.addEventListener(k, (e) => e.pointerType !== "mouse" && look(e, true), { passive: true });
    doc.addEventListener("pointerleave", (e) => look(e, true));
  }
  // 網頁都畫好以後呼叫（自己的單元由 start.js 叫，其他的等網頁載入完）
  Bench.go = () => {
    if (!Bench.on) return;
    scan();
    const box = doc.querySelector("main") || doc.body;
    if (watch) watch.disconnect();
    let t = 0;
    watch = new MutationObserver(() => {
      if (t) return;
      t = g.requestAnimationFrame(() => ((t = 0), scan()));
    });
    watch.observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }); // 換分頁的時候
    inkPass();
    if (inkWatch) inkWatch.disconnect();
    inkWatch = new MutationObserver(() => (stampIt(), inkSoon()));
    inkWatch.observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class", "aria-pressed", "disabled"] });
  };
  // 換成平面或立體：正在做的題目、擺好的東西都還在
  function set(v) {
    if ((v === "3d") === Bench.on) return Promise.resolve(Bench.on);
    if (v !== "3d")
      return (g.MP && g.MP.kit ? g.MP.kit() : Promise.resolve()).then(() => {
        if (!Bench.flat3 && g.MP3 && g.MP3 !== Bench.solid) Bench.flat3 = g.MP3;
        stop();
        if (g.MP && g.MP.again) g.MP.again();
        return false;
      });
    if (!can()) return Promise.resolve(false);
    return (Bench.ready = start()).then((ok) => {
      if (ok && g.MP && g.MP.again) g.MP.again();
      if (ok) Bench.go();
      return ok;
    });
  }

  const want = query || (app && app.MathLook ? app.MathLook() : "3d");
  if (want !== "flat" && can()) Bench.ready = start();
  else Bench.ready = Promise.resolve(false);
  g.addEventListener("resize", () => { for (const s of Bench.stages) s.fit(); if (Bench.on) inkSoon(); });
})(window);
