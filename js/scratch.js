(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 計算紙（2026-12-23）：做題目的時候，旁邊打開一張方格紙，用手指或筆寫計算過程。
  // 題目不會被蓋住：寬的畫面放右邊、直的畫面放下面，題目自己縮進去。寫的內容不存，換一頁就是一張新的紙。
  const PENS = [
    ["ink", "黑筆", "#10302c"],
    ["red", "紅筆", "#d2522e"],
    ["blue", "藍筆", "#2f6c8f"],
  ];
  let deps = null,
    pad = null; // { el, canvas, ctx, strokes, undone, tool, pen, sawPen, path }

  const wide = () => g.innerWidth >= 900 && g.innerWidth > g.innerHeight * 0.95;
  function size() {
    if (!pad) return;
    const c = pad.canvas,
      r = c.getBoundingClientRect(),
      k = Math.min(3, g.devicePixelRatio || 1);
    c.width = Math.max(1, Math.round(r.width * k));
    c.height = Math.max(1, Math.round(r.height * k));
    pad.k = k;
    draw();
  }
  function line(s) {
    const x = pad.ctx,
      p = s.p;
    x.globalCompositeOperation = s.t === "erase" ? "destination-out" : "source-over";
    x.strokeStyle = x.fillStyle = s.c;
    x.lineCap = x.lineJoin = "round";
    if (p.length === 1) {
      x.beginPath();
      x.arc(p[0][0], p[0][1], (s.w * p[0][2]) / 2, 0, 7);
      x.fill();
      return;
    }
    // 一小段一小段畫，粗細跟著筆的力道；轉彎的地方用中點連成曲線
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1],
        b = p[i],
        z = p[i - 2] || a;
      x.beginPath();
      x.lineWidth = s.w * ((a[2] + b[2]) / 2);
      x.moveTo((z[0] + a[0]) / 2, (z[1] + a[1]) / 2);
      x.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      x.stroke();
    }
    const a = p[p.length - 2],
      b = p[p.length - 1];
    x.beginPath();
    x.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    x.lineTo(b[0], b[1]);
    x.stroke();
  }
  function draw() {
    const x = pad.ctx;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, pad.canvas.width, pad.canvas.height);
    x.setTransform(pad.k, 0, 0, pad.k, 0, 0);
    pad.strokes.forEach(line);
    x.globalCompositeOperation = "source-over";
  }
  function bind() {
    const c = pad.canvas;
    let cur = null,
      id = null;
    const at = (e) => {
      const r = c.getBoundingClientRect();
      const f = e.pointerType === "pen" && e.pressure ? 0.55 + e.pressure * 0.9 : 1;
      return [e.clientX - r.left, e.clientY - r.top, f];
    };
    c.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      if (e.pointerType === "pen") pad.sawPen = true;
      // 用過觸控筆以後，手掌和手指碰到不算
      if (pad.sawPen && e.pointerType === "touch") return;
      if (id !== null) return;
      e.preventDefault();
      id = e.pointerId;
      try {
        c.setPointerCapture(id);
      } catch (_) {
        // 有的瀏覽器不讓抓住這支筆：照樣可以寫
      }
      const erase = pad.tool === "erase" || e.button === 5;
      cur = { t: erase ? "erase" : "pen", c: erase ? "#000" : pad.pen, w: erase ? 30 : 2.8, p: [at(e)] };
      pad.strokes.push(cur);
      pad.undone = [];
      draw();
    });
    c.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id || !cur) return;
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const x of list.length ? list : [e]) {
        const q = at(x),
          l = cur.p[cur.p.length - 1];
        if (Math.hypot(q[0] - l[0], q[1] - l[1]) >= 1.2) cur.p.push(q);
      }
      draw();
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      cur = null;
      tools();
    };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
  }
  function tools() {
    if (!pad) return;
    pad.el.querySelectorAll("[data-pen]").forEach((b) => b.setAttribute("aria-pressed", String(pad.tool === "pen" && pad.pen === b.dataset.pen)));
    pad.el.querySelector("[data-act='erase']").setAttribute("aria-pressed", String(pad.tool === "erase"));
    pad.el.querySelector("[data-act='undo']").disabled = !pad.strokes.length;
    pad.el.querySelector("[data-act='clear']").disabled = !pad.strokes.length;
  }
  function place() {
    if (!pad) return;
    const layer = document.querySelector(".ml-layer");
    const host = layer || document.body;
    if (pad.el.parentNode !== host) host.append(pad.el);
    document.documentElement.classList.toggle("pad-side", wide());
    document.documentElement.classList.toggle("pad-below", !wide());
    // 上面那一條（頁首或數學單元的工具列）不蓋住
    const top = layer ? layer.querySelector(".ml-bar") : document.querySelector(".topbar");
    pad.el.style.setProperty("--pad-top", (top ? Math.floor(top.getBoundingClientRect().height) : 0) + "px");
    requestAnimationFrame(size);
  }
  function open(path) {
    if (pad) return;
    const el = document.createElement("aside");
    el.className = "pad";
    el.setAttribute("aria-label", "計算紙");
    el.innerHTML =
      `<header>${PENS.map(([k, name, c]) => `<button type="button" class="pad-pen" data-pen="${c}" aria-label="${name}" title="${name}"><i style="--c:${c}"></i></button>`).join("")}` +
      `<button type="button" data-act="erase" aria-pressed="false"><span>橡皮擦</span></button><button type="button" data-act="undo"><span>復原</span></button><button type="button" data-act="clear"><span>換一張</span></button>` +
      `<button type="button" class="pad-x" data-act="close" aria-label="收起計算紙">${deps.icon("x")}</button></header><canvas aria-label="在這裡寫計算過程"></canvas>`;
    const canvas = el.querySelector("canvas");
    pad = { el, canvas, ctx: canvas.getContext("2d"), strokes: [], undone: [], tool: "pen", pen: PENS[0][2], sawPen: false, path };
    el.querySelectorAll("[data-pen]").forEach(
      (b) =>
        (b.onclick = () => {
          pad.tool = "pen";
          pad.pen = b.dataset.pen;
          tools();
        }),
    );
    const act = {
      erase: () => (pad.tool = pad.tool === "erase" ? "pen" : "erase"),
      undo: () => {
        pad.strokes.pop();
        draw();
      },
      clear: () => {
        pad.strokes = [];
        pad.tool = "pen";
        draw();
      },
      close,
    };
    el.querySelectorAll("[data-act]").forEach(
      (b) =>
        (b.onclick = () => {
          act[b.dataset.act]();
          tools();
        }),
    );
    el.onkeydown = (e) => {
      if (e.key === "Escape") close();
    };
    document.documentElement.classList.add("has-pad");
    // 紙的大小變了（例如手持機變高），畫好的字留著
    if (g.ResizeObserver) (pad.ro = new ResizeObserver(() => pad && size())).observe(canvas);
    place();
    bind();
    tools();
    paint();
  }
  function close() {
    if (!pad) return;
    if (pad.ro) pad.ro.disconnect();
    pad.el.remove();
    pad = null;
    document.documentElement.classList.remove("has-pad", "pad-side", "pad-below");
    paint();
  }
  let btn = null;
  const paint = () => {
    if (btn) btn.setAttribute("aria-pressed", String(Boolean(pad)));
    if (L.Scratch.changed) L.Scratch.changed(Boolean(pad)); // 今天你當店長：店要讓出位置
  };
  // 換頁：同一個單元裡換題目不收；換到別的地方就收起來
  const unitOf = (path) => String(path || "").split("/").slice(0, 2).join("/");
  function onRoute(path) {
    if (!pad) return;
    if (unitOf(path) !== unitOf(pad.path)) close();
    else place();
  }
  function init(d) {
    deps = d;
    btn = d.button;
    btn.onclick = () => (pad ? close() : open(d.path()));
    g.addEventListener("resize", place);
  }
  L.Scratch = { init, open, close, onRoute, place, isOpen: () => Boolean(pad), changed: null };
})(typeof window !== "undefined" ? window : globalThis);
