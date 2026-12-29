(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {}), doc = g.document;
  if (!doc || !L.UnitScenes || !L.UnitScenes.draw || typeof MutationObserver === "undefined") return;
  // 國小教室：選「立體」的人，「看」的圖放到實驗桌上（2026-12-29）。
  // 圖怎麼變成木板小劇場在 js/unit-stage.js，每一課自己的模型和動作在 js/unit-shows.js；這裡只管什麼時候放、放多大。
  // 選「平面」的人完全沒有變；平板畫不出立體、檔案載不到、顯示卡收回畫布的時候，也會自己回到原來的圖。
  const root = doc.documentElement, calm = Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  let able = null, engine = null, now = null;
  const can = () => {
    if (able !== null) return able;
    try {
      const x = doc.createElement("canvas").getContext("webgl2");
      able = Boolean(x && (x.getExtension("EXT_color_buffer_float") || x.getExtension("EXT_color_buffer_half_float")));
      const l = x && x.getExtension("WEBGL_lose_context");
      if (l) l.loseContext();
    } catch (_) {
      able = false;
    }
    return able;
  };
  const wants = () => root.dataset.look === "3d" && doc.body.dataset.mode !== "parent" && can();
  const css = (k) => g.getComputedStyle(root).getPropertyValue(k).trim();
  function load() {
    if (!engine)
      engine = new Promise((ok, no) => {
        const go = () => {
          const X = g.LAB3;
          X.setBase("js/lab3d/");
          const f = doc.fonts && doc.fonts.load ? Promise.race([Promise.all(["700 24px 'Studio Serif'", "700 24px 'Studio Sans'"].map((q) => doc.fonts.load(q, "看12")).map((p) => p.catch(() => 0))), new Promise((r) => g.setTimeout(r, 1200))]) : 0;
          Promise.all([X.load(), f]).then(() => ok(L.UnitStage(X)), no);
        };
        if (g.LAB3) return go();
        try { delete g.__THREE__; } catch (_) { /* 小鎮有自己的一份 three.js，兩份互不相干 */ }
        const s = doc.createElement("script");
        s.src = "js/lab3d.js";
        s.onload = go;
        s.onerror = () => (s.remove(), (engine = null), no(Error("沒有 lab3d.js")));
        doc.head.append(s);
      });
    return engine;
  }
  // 東西放到桌上的聲音，照 App 的音效開關
  let heard = 0;
  function sound(k) {
    const S = L.Sfx, t = g.performance.now();
    if (!S || !S.on || !S.on() || !S.SCORE || !S.SCORE.clack || t - heard < 70) return;
    heard = t;
    const b = k.g && k.g.b, a = b ? Math.sqrt((b[2] - b[0]) * (b[3] - b[1])) : 60;
    S.play("clack", Math.max(0, Math.min(5, Math.round(5 - a / 26))));
  }

  class Bench {
    constructor(fig, v, K) {
      this.fig = fig;
      this.cfg = (L.UnitShows && L.UnitShows.of(v)) || {};
      this.body = fig.querySelector(".sc-stage") || fig.querySelector(".sc-body");
      if (!this.body) return;
      this.svg = this.body.classList.contains("sc-stage");
      const w = (this.wrap = doc.createElement("div"));
      w.className = "ub-stage" + (this.svg ? "" : " is-box") + " is-" + v[0];
      this.body.replaceWith(w);
      w.append(this.body);
      fig.classList.add("is-ub");
      this.K = K;
      this.make();
      if (!this.desk) return;
      this.live = 0;
      this.watch = new MutationObserver(() => this.changed());
      for (const e of [this.body, ...fig.querySelectorAll(".sc-cap, .sc-ctl")]) this.watch.observe(e, { childList: true, subtree: true, attributes: true, characterData: true });
      this.size = new ResizeObserver(() => this.fit());
      this.size.observe(fig);
      if (!this.svg) this.size.observe(this.body);
      const at = (e) => (e.target.closest ? e.target.closest("button,[role=button],[data-act]") || e.target : null);
      this.on = [
        [w, "pointerdown", (e) => this.desk && this.desk.press(at(e))],
        [g, "pointerup", () => this.desk && this.desk.press(null)],
        [g, "pointercancel", () => this.desk && this.desk.press(null)],
        [w, "pointerover", (e) => e.pointerType === "mouse" && this.desk && this.desk.hover(at(e))],
        [w, "pointerleave", () => this.desk && this.desk.hover(null)],
        [fig, "input", () => (this.live = g.performance.now()), true],
        [g, "pointermove", (e) => this.peek(e), { passive: true }],
        [doc, "pointerleave", () => this.desk && this.desk.look(0, 0)],
        [fig, "focusin", () => this.focus()],
        [fig, "focusout", () => this.focus()],
        [this.body, "transitionrun", () => this.follow()],
        [this.body, "animationstart", () => this.follow()],
      ];
      for (const [t, k, f, o] of this.on) t.addEventListener(k, f, o);
    }
    make() {
      this.key = "";
      try {
        this.desk = new this.K.Theatre({ host: this.wrap, figure: this.fig, svg: () => (this.svg ? this.body.querySelector("svg, canvas") : this.body), box: !this.svg, edge: this.edge(), cfg: this.cfg, serif: css("--font-serif"), sans: css("--font-sans"), sound, calm, lost: () => this.lost() });
        this.fit(true);
        if (!this.desk.rect) throw Error("空的圖");
        this.wrap.classList.add("is-on");
        if (!calm) this.desk.rise();
      } catch (e) {
        if (g.console) g.console.warn("立體畫面畫不出來，留著平面的圖", e);
        this.undo();
      }
    }
    // 四邊留多少桌面（圖的單位）
    edge() { const n = this.fig.clientWidth < 460; if (this.fig.closest(".tt-lab")) return this.svg ? [22, 0, 34, 0] : [18, 18, 26, 18]; return this.cfg.edge || (n ? (this.svg ? [26, 24, 40, 24] : [22, 19, 32, 19]) : [30, 30, 44, 30]); }
    fit(first) {
      const d = this.desk, w = this.fig.clientWidth;
      if (!d || w < 40) return;
      const E = (d.o.edge = this.edge()), s = d.o.svg();
      if (!s) return;
      let k = 1;
      if (this.svg) {
        const vb = s.tagName === "CANVAS" ? [0, 0, s.width / 2, s.height / 2] : (s.getAttribute("viewBox") || "0 0 640 380").split(/[\s,]+/).map(Number), tall = this.cfg.tall || 1;
        // 小小孩那一頁：圖原本多大，桌面就剛好多大，左右鋪滿（那一頁自己算好了要放進一個畫面）
        if (this.fig.closest(".tt-lab")) (k = (w * vb[3]) / vb[2] / (vb[3] + E[0] + E[2])), (E[1] = E[3] = (w / k - vb[2]) / 2);
        else k = Math.min(w / (vb[2] + E[1] + E[3]), (Math.max(360, g.innerHeight * 0.74) * tall) / (vb[3] + E[0] + E[2]));
        this.wrap.style.width = ((vb[2] + E[1] + E[3]) * k).toFixed(2) + "px";
        this.wrap.style.padding = E.map((v) => (v * k).toFixed(2) + "px").join(" ");
        s.style.width = (vb[2] * k).toFixed(2) + "px";
        s.style.height = (vb[3] * k).toFixed(2) + "px";
      } else this.wrap.style.padding = E.map((v) => v + "px").join(" ");
      if (first || !d.rect || !this.svg) d.update({ still: true });
      if (!d.rect) return;
      const R = d.rect, w2 = (R[2] - R[0]) * k, h2 = (R[3] - R[1]) * k, key = w2.toFixed(1) + "x" + h2.toFixed(1);
      d.canvas.style.width = w2 + "px";
      d.canvas.style.height = h2 + "px";
      if (this.key !== key) (this.key = key), d.fit(w2, h2), d.update({ still: true });
      const un = this.fig.closest(".un.ub");
      if (un) { const b = spot(d.canvas, un); d.align(b[0] - seam(un), b[1], k); } // 木紋接著整張桌子
    }
    changed() {
      if (this.raf) return;
      this.raf = g.requestAnimationFrame((t) => {
        this.raf = 0;
        if (!this.desk) return;
        if (!this.wrap.isConnected) return this.undo(true);
        const fast = t - (this.then || 0) < Math.max(90, (this.desk.avg || 16) * 3) || t - this.live < 160;
        this.then = t;
        const R = this.desk.rect && this.desk.rect.join();
        this.desk.update({ live: fast, still: calm });
        if (this.desk.rect.join() !== R) this.fit();
      });
    }
    // 網頁的圖自己在動（慢慢移、慢慢變）：動完以前，每一格都照著擺
    follow() {
      if (this.run || !this.body.getAnimations) return;
      const step = () => {
        const more = this.desk && this.body.getAnimations({ subtree: true }).some((a) => a.playState === "running" && a.effect && a.effect.getComputedTiming().iterations !== Infinity);
        if (this.desk) this.desk.update({ live: true });
        this.run = more ? g.requestAnimationFrame(step) : 0;
      };
      this.run = g.requestAnimationFrame(step);
    }
    // 手指（滑鼠）往哪裡，眼睛就往那邊偏一點：看得到木板的另外一側
    peek(e) {
      if (calm || !this.desk) return;
      const b = this.wrap.getBoundingClientRect(), n = e.clientX > b.left - 80 && e.clientX < b.right + 80 && e.clientY > b.top - 80 && e.clientY < b.bottom + 80, c = (v) => Math.max(-1, Math.min(1, v));
      this.desk.look(n ? c(((e.clientX - b.left) / b.width) * 2 - 1) : 0, n ? c(((e.clientY - b.top) / b.height) * 2 - 1) : 0);
    }
    focus() {
      const f = doc.activeElement, t = f && this.body.contains(f) && f.matches(":focus-visible") ? f : null;
      if (!t) { if (this.ring) (this.ring.remove(), (this.ring = null)); return; }
      const r = (this.ring = this.ring || this.wrap.appendChild(Object.assign(doc.createElement("i"), { className: "ub-ring" }))), a = t.getBoundingClientRect(), b = this.wrap.getBoundingClientRect();
      Object.assign(r.style, { left: a.left - b.left - 5 + "px", top: a.top - b.top - 5 + "px", width: a.width + 10 + "px", height: a.height + 10 + "px" });
    }
    // 顯示卡收回了畫布（平板切到別的 App 太久）：再做一次；又不行就回到平面
    lost() {
      const d = this.desk;
      this.desk = null;
      this.wrap.classList.remove("is-on");
      if (d) d.dispose();
      if (this.tried) return this.undo();
      this.tried = true;
      g.setTimeout(() => this.wrap && this.wrap.isConnected && !this.gone && this.make(), 700);
    }
    undo(gone) {
      if (this.gone) return;
      this.gone = true;
      if (this.watch) this.watch.disconnect(), this.size.disconnect();
      for (const [t, k, f, o] of this.on || []) t.removeEventListener(k, f, o);
      g.cancelAnimationFrame(this.raf);
      g.cancelAnimationFrame(this.run);
      if (this.desk) this.desk.dispose();
      this.desk = null;
      if (now === this) now = null;
      if (gone) return;
      const s = this.svg && this.body.querySelector("svg");
      if (s) s.style.width = s.style.height = "";
      if (this.ring) this.ring.remove();
      this.body.querySelectorAll(".ub-pic, .ub-grid, .ub-rail, .ub-fill").forEach((e) => e.remove());
      this.body.querySelectorAll(".ub-v").forEach((e) => e.replaceWith(...e.childNodes));
      this.body.classList.remove("ub-poem");
      if (this.wrap && this.wrap.isConnected) this.wrap.replaceWith(this.body);
      this.fig.classList.remove("is-ub");
      page(this.fig, false);
    }
  }

  // 整頁的桌子：這一頁是國小教室的單元、選了立體，下面就是實驗桌
  function page(fig, on) {
    const un = fig.closest(".un");
    if (un) un.classList.toggle("ub", on), on ? seam(un) : un.classList.remove("ub-dim");
    return un;
  }
  // 排在哪裡：照版面算，不看畫面上正在滑進來的動作（動到一半量，木紋會差一截）
  function spot(e, top) {
    let x = 0, y = 0;
    for (; e && e !== top; e = e.offsetParent) (x += e.offsetLeft + (e.offsetParent ? e.offsetParent.clientLeft : 0)), (y += e.offsetTop + (e.offsetParent ? e.offsetParent.clientTop : 0));
    return [x, y];
  }
  // 頁尾也是同一塊木板：整頁的底色從這張桌子的左上角開始鋪，木紋才接得起來。回傳桌子左邊比 .un 往左多少
  function seam(un) {
    const left = (un.offsetWidth - parseFloat(g.getComputedStyle(un, "::before").width)) / 2, q = spot(un);
    if (!un.offsetWidth) return 0;
    doc.body.style.setProperty("--ub-x", (q[0] + left).toFixed(1) + "px");
    doc.body.style.setProperty("--ub-y", q[1].toFixed(1) + "px");
    return left;
  }
  // 窗外照進來的光：早上、傍晚、晚上不一樣（和數學實驗室門口同一套算法）
  function hour() {
    const M = L.MathRoom;
    try { const a = M.nowLight().alt; return a < -3 ? "night" : a < 8 ? "dusk" : "day"; } catch (_) { return "day"; }
  }
  function put(fig, v) {
    if (now) now.undo(!now.wrap.isConnected);
    if (!wants() || !fig.querySelector(".sc-stage svg, .sc-stage canvas, .sc-body")) return void page(fig, false);
    const un = page(fig, true);
    if (un) (un.dataset.light = hour()), un.classList.toggle("ub-dim", Boolean(L.UnitShows && L.UnitShows.of(v).night));
    fig.classList.add("ub-wait");
    load().then(
      (K) => {
        fig.classList.remove("ub-wait");
        if (!fig.isConnected || !wants() || (now && now.fig === fig)) return;
        now = new Bench(fig, v, K);
      },
      () => (fig.classList.remove("ub-wait"), page(fig, false)),
    );
  }
  const draw = L.UnitScenes.draw;
  let last = null;
  L.UnitScenes.draw = (fig, v, deps) => {
    const r = draw(fig, v, deps);
    last = [fig, v];
    try { put(fig, v); } catch (e) { if (g.console) g.console.warn(e); }
    return r;
  };
  // 做到一半換成平面或立體：圖的樣子、拉到哪裡都還在
  new MutationObserver(() => { if (last && last[0].isConnected && Boolean(now) !== wants()) put(...last); }).observe(root, { attributes: true, attributeFilter: ["data-look"] });
  // 離開這一頁：畫布馬上還給系統
  g.addEventListener("hashchange", () => g.setTimeout(() => { if (now && !now.wrap.isConnected) now.undo(true); }, 400));
  // 功課表：每一格放那一課的照片。照片是從立體畫面拍的，一個年級一張（js/lab3d/pics/u1–u6.webp，一排四格）；數學課用數學實驗室自己的照片（g1–g6）
  /*PICS*/const PICS = {
    1: "c1-spell c1-tone c1-combine c1-mark l1-seed l1-shadow l1-teeth l1-road e1-color write write2 write3",
    2: "c2-radical c2-opposite c2-sentence c2-card l2-season l2-color l2-helper l2-festival e2-animal c2-ask c2-order c2-double c2-same c2-diary l2-bubble l2-float l2-trash l2-mood l2-plan l2-snail e2-clothes e2-where write write2 write3",
    3: "c3-dict c3-measure c3-mark e3-abc e3-class n3-plant n3-magnet n3-air n3-water n3-animal s3-role s3-class s3-right s3-money write write2 write3",
    4: "c4-multi c4-complex c4-story e4-food e4-day n4-moon n4-light n4-circuit n4-insect n4-weather s4-map s4-land s4-old s4-fest write write2 write3",
    5: "c5-rhetoric c5-expo c5-poem e5-routine e5-can n5-sun n5-star n5-burn n5-solution n5-force n5-sound s5-where s5-land s5-first s5-sea c5-main c5-word c5-idiom e5-many e5-now e5-shop n5-leaf n5-flower n5-bend n5-animal n5-quake s5-qing s5-port write write2 write3",
    6: "c6-argue c6-classic c6-speech e6-past e6-ask n6-heat n6-land n6-coil n6-lever n6-eco n6-weather s6-japan s6-vote s6-law s6-world write write2 write3",
  };/*PICS*/
  const WHERE = new Map();
  const place = (list, k, n) => { const rows = Math.ceil(list.length / 4); list.forEach((id, i) => WHERE.set(/^write/.test(id) ? n + id : id, { f: k + n, x: ((i % 4) / 3) * 100, y: rows > 1 ? (Math.floor(i / 4) / (rows - 1)) * 100 : 0 })); };
  for (const n in PICS) place(PICS[n].split(" "), "u", n);
  let math = false; // 數學的照片清單在後面才載入的 js/math-room-data.js，第一次用到再讀
  const main = doc.getElementById("main");
  function shelf() {
    const on = root.dataset.look === "3d" && doc.body.dataset.mode !== "parent", again = main.querySelector(":scope > .un-daily"), hub = main.querySelector(":scope > .un-hub");
    if (again) again.classList.toggle("ub", on), on && seam(again); // 再考一次：也在同一張桌子上
    if (!hub) return;
    const lab = L.MathRoomData && L.MathRoomData.pics;
    if (!math && lab && lab.cols === 4) { math = true; for (const n in PICS) place(lab["g" + n] || [], "g", n); }
    const g0 = hub.querySelector('.un-grades [aria-checked="true"]'), n = g0 ? g0.dataset.g : "1";
    let w = 0;
    for (const a of hub.querySelectorAll(".un-cell")) {
      const old = a.querySelector(":scope > .ub-th");
      if (!on) { if (old) old.remove(); continue; }
      const at = WHERE.get(a.classList.contains("is-write") ? n + ["write", "write2", "write3"][w++ % 3] : (a.getAttribute("href") || "").split("/").pop());
      if (old || !at) continue;
      const i = doc.createElement("i");
      i.className = "ub-th";
      i.setAttribute("aria-hidden", "true");
      i.style.backgroundImage = `url("js/lab3d/pics/${at.f}.webp")`;
      i.style.backgroundPosition = `${at.x.toFixed(2)}% ${at.y.toFixed(2)}%`;
      a.prepend(i);
    }
  }
  // 寫字：示範筆順的時候，有一枝毛筆照著寫。筆和影子是一張圖（js/lab3d/pics/pen.webp），位置跟著 js/write-ui.js 自己的筆順動畫走
  let pen = null;
  function brush(board) {
    const box = doc.createElement("i");
    box.className = "ub-pen";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = "<i></i><i></i>";
    const [shade, body] = box.children, near = (dt, v) => 1 - Math.exp(-dt * v);
    let path = null, anim = null, len = 0, k = 1, raf = 0, last = 0, x = 0, y = 0, up = 1, show = 0, rest = 0, lean = 0;
    const frame = (t) => {
      const dt = Math.max(0.001, Math.min(0.05, (t - last) / 1000));
      last = t;
      raf = 0;
      // 筆尖走到哪裡：跟著墨水的最前面；寫到底了才提筆
      let to = null, down = false;
      if (path.isConnected) {
        const at = anim.playState === "running" ? Math.min(165, len * 0.4) + (len + 100) * (anim.effect.getComputedTiming().progress || 0) : len;
        to = path.getPointAtLength(Math.min(at, len));
        down = at < len || Math.hypot(to.x - x, to.y - y) > 12;
      }
      rest = down ? 0 : to ? rest + dt : 9; // 換一步、換一個字：馬上收走
      const ox = x, out = rest > 0.8;
      if (to) { x += (to.x - x) * near(dt, 34); y += (to.y - y) * near(dt, 34); }
      up += ((down ? 0 : 1) - up) * near(dt, down ? 26 : 11);
      show += ((out ? 0 : 1) - show) * near(dt, out ? 6 : 18);
      lean += (Math.max(-7, Math.min(7, ((x - ox) / dt) * 0.005)) - lean) * near(dt, 8);
      const off = out ? (1 - show) * 150 : 0; // 寫完了：往右上收走
      body.style.transform = `translate3d(${(x + up * 12 + off) * k}px, ${(y - up * 58 - off * 0.7) * k}px, 0) rotate(${lean.toFixed(2)}deg)`;
      shade.style.transform = `translate3d(${(x + up * 62 + off * 1.5) * k}px, ${(y + up * 6 - off * 0.2) * k}px, 0) rotate(${(lean * 0.6).toFixed(2)}deg)`;
      body.style.opacity = show.toFixed(3);
      shade.style.opacity = (show * (1 - up * 0.4)).toFixed(3);
      if (down || show > 0.01) raf = g.requestAnimationFrame(frame);
    };
    const start = (n) => {
      path = n;
      anim = n.getAnimations()[0];
      len = n.getTotalLength();
      k = box.clientWidth / 1024;
      rest = 0;
      if (show < 0.05) { const q = n.getPointAtLength(0); x = q.x + 60; y = q.y - 40; up = 1; lean = 0; }
      if (!raf) { last = g.performance.now(); raf = g.requestAnimationFrame(frame); }
    };
    const see = new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.getAnimations && n.matches(".hw-brush, .hw-line-ink") && n.getAnimations().length) start(n); });
    for (const q of board.querySelectorAll(".hw-done, .hw-hint")) see.observe(q, { childList: true });
    board.append(box);
    return { board, stop() { see.disconnect(); g.cancelAnimationFrame(raf); box.remove(); } };
  }
  let soon = 0;
  function desk() {
    shelf();
    // 停在功課表：先把立體的程式載進來，點進單元就不用等
    if (!engine && !soon && main.querySelector(":scope > .un-hub") && wants()) soon = g.setTimeout(() => { soon = 0; if (wants()) load().then(() => 0, () => 0); }, 1500);
    const board = main.querySelector(":scope > .hw-play .hw-board"), on = board && !calm && root.dataset.look === "3d" && doc.body.dataset.mode !== "parent";
    if (pen && (!on || pen.board !== board)) { pen.stop(); pen = null; }
    if (on && !pen) pen = brush(board);
  }
  if (main) {
    new MutationObserver(desk).observe(main, { childList: true });
    new MutationObserver(desk).observe(root, { attributes: true, attributeFilter: ["data-look"] });
    desk();
  }
  L.UnitBench = { get now() { return now; }, can, load };
})(window);
