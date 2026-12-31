// 照網頁決定是動手探索還是小挑戰。選了立體，就等立體的畫面載好再開始（載不到就用平面）
(function () {
  "use strict";
  const go = () => {
    if (window.Bench && window.Bench.wear) window.Bench.wear();
    MP.start(document.body.dataset.siteLayout === "quiz" ? "quiz" : "lab");
    if (window.Bench) window.Bench.go();
    // 小挑戰卡住的時候，先想一小步（js/steps.js）
    const meta = window.Steps && document.body.dataset.unit && window.LS.MathPlus.get(document.body.dataset.unit);
    if (meta) window.Steps.begin(meta.grade);
  };
  // 平面的時候，可以轉的立體形體用 kit3d.js 畫；立體的實驗桌自己會畫，就不用載
  let kit = null;
  MP.kit = () =>
    (kit =
      kit ||
      new Promise((ok) => {
        if (window.MP3 && !(window.Bench && window.MP3 === window.Bench.solid)) return ok();
        const s = document.createElement("script");
        s.src = "kit3d.js";
        s.onload = s.onerror = () => ok();
        document.head.append(s);
      }));
  const flat = () => MP.kit().then(go);
  if (window.Bench && window.Bench.on) window.Bench.ready.then((ok) => (ok ? go() : flat()), flat);
  else flat();
})();
