(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 平面／立體（2026-12-25）：會按的、會拿的東西可以變成立體的；要讀的字、選項、圖表和紙都不變。
  // 每個人自己選，記在這台裝置（和音效一樣），不寫進學習紀錄。沒選過就是原來的平面。
  // 立體的說說、手、貼紙、獎牌是先用 Blender 算好的小圖（js/solid-pics.js，選了立體才載入），
  // 放在原本 SVG 的同一個位置，所以動作照舊，平板也不用現場算 3D。按鈕和字母格是 css/look.css 畫的。
  const FILE = "js/solid-pics.js";
  const doc = g.document || null;
  let parts = null; // { 名字: [網址, x, y, 寬, 高] }，x、y 從那個零件的原點算，單位和 SVG 一樣
  let chosen = "flat"; // 現在在用的人選了哪一種
  let loading = null;
  let force = ""; // 示範的小圖：不管現在選了什麼，這一張一定要畫成這種（"3d"、"flat"）
  let store = { get: () => null, set: () => {}, key: "look:" };

  const clean = (v) => (v === "3d" || v === "flat" ? v : "");
  // 這個人選過什麼："3d"、"flat"，還沒選過是空的
  const get = (sid) => clean(store.get(store.key + (sid || "")));
  const ready = () => Boolean(parts);
  // 現在畫的東西要不要立體的。家長專區照原來的樣子
  const on = () => (force ? force === "3d" && ready() : chosen === "3d" && ready() && !(doc && doc.body && doc.body.dataset.mode === "parent"));
  const n1 = (v) => Math.round(v * 100) / 100;
  // 一個零件的圖；沒有這個零件（或現在是平面）就是空的，呼叫的地方照舊畫平的
  function part(name, dx = 0, dy = 0) {
    const p = on() ? parts[name] : null;
    return p ? `<image href="${p[0]}" x="${n1(p[1] + dx)}" y="${n1(p[2] + dy)}" width="${p[3]}" height="${p[4]}"/>` : "";
  }

  function take(raw) {
    const out = {};
    for (const [k, v] of Object.entries(raw || {})) {
      const bin = g.atob(v[0]),
        u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      out[k] = [g.URL.createObjectURL(new g.Blob([u8], { type: "image/webp" })), v[1], v[2], v[3], v[4]];
    }
    parts = out;
    // 樣式表裡也用得到的兩張：飛出來的小星星
    for (const k of ["spark", "star5"]) if (out[k]) doc.documentElement.style.setProperty(`--sd-${k}`, `url("${out[k][0]}")`);
  }
  // 載入立體的圖（安裝時就存好了，離線也能用）。載不到就維持平面，下次再試
  function load() {
    if (parts) return Promise.resolve(true);
    if (!doc || !g.Promise) return Promise.resolve(false);
    if (!loading)
      loading = new Promise((done) => {
        const s = doc.createElement("script");
        const end = (ok) => {
          loading = null;
          done(ok);
        };
        s.src = FILE;
        s.onload = () => {
          try {
            take(L.SolidPics);
            L.SolidPics = null; // 圖已經換成網址，這一大包字不用留著
          } catch (_) {
            parts = null;
          }
          end(ready());
        };
        s.onerror = () => {
          s.remove();
          end(false);
        };
        doc.head.appendChild(s);
      });
    return loading;
  }

  // 畫面上已經畫好的說說、小機器人、獎牌換成現在的樣子（位置、大小、動作都不變）
  function redraw(root) {
    if (!doc) return;
    (root || doc).querySelectorAll("svg[data-fig]").forEach((el) => {
      const make = { m: L.Art && L.Art.mascotIn, r: L.Art && L.Art.robotIn, d: L.Art && L.Art.medalIn, j: L.Joy && L.Joy.figureIn, h: L.Joy && L.Joy.bigHandIn }[el.dataset.fig];
      if (make) el.innerHTML = make(...(el.dataset.arg || "").split("|"));
    });
  }
  function paint() {
    if (!doc) return;
    const v = chosen === "3d" && ready() ? "3d" : "flat";
    if (doc.documentElement.dataset.look !== v) doc.documentElement.dataset.look = v;
  }
  // 換人、開 App：照這個人選的樣子。回傳的 Promise：要等圖載入的話，載好了才完成
  function use(sid) {
    chosen = get(sid) || "flat";
    paint();
    if (chosen !== "3d" || ready()) return Promise.resolve(on());
    return load().then((ok) => {
      if (ok && chosen === "3d") {
        paint();
        redraw();
      }
      return ok;
    });
  }
  // 按了切換：馬上換，也記下來
  function set(sid, v) {
    const want = clean(v) || "flat";
    store.set(store.key + (sid || ""), want);
    return use(sid).then((ok) => {
      redraw();
      return want === "flat" || ok;
    });
  }
  // 畫一張示範圖：sample("3d", () => L.Joy.figure("hat"))
  function sample(v, draw) {
    force = v;
    try {
      return draw();
    } finally {
      force = "";
    }
  }
  const setup = (o) => (store = { ...store, ...o });

  L.Look = { FILE, setup, get, set, use, load, ready, on, part, sample, redraw };
})(typeof window !== "undefined" ? window : globalThis);
