(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 換頁（2026-12-23）：點哪一張，那一張就長大，變成下一頁最上面那張同樣顏色的紙；
  // 回去的時候，那張紙縮回原來的卡片，而且回到剛剛捲到的地方。
  // 瀏覽器做不到、或家裡設定「減少動態效果」的時候，就直接換頁。大圖版、星球、立體書有自己的換法，不管它
  const doc = g.document;
  if (!doc || !doc.documentElement) return;
  const root = doc.documentElement;
  const CARD = ".t-ticket,.td-story,.td-field,.t-card,.sch-room,.nb,.gm-tile,.d-game,.vt-card,.wq-card,.wq-mix,.wq-auto,.vocab-set-card,.fd-tag,.sy-today,.d-play-list a,.d-quest,.mode-card,.th,.un-cell";
  const ROOM = "main > .tn,.th,main > .page-head,.un-hero,.un-top,.ml-hero,.hw-hero,.sy-head,.fd-head,.d-today,.today-hero,.workspace > .sidebar,.gm-stage,.vocab-question";
  const OWN = /^(tot(\/|$)|town\/sky|film\/|math\/|story\/|field\/book|unlock|parent|teacher|edit\/|data$|ai$|pics$|try$|vocab\/(new|edit))/;
  const still = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const seen = (e) => {
    const r = e.getBoundingClientRect();
    return r.width > 24 && r.height > 24 && r.bottom > 40 && r.top < g.innerHeight - 40 && r.right > 0 && r.left < g.innerWidth;
  };
  const cardOf = (a) => (a.querySelector && a.querySelector(".br-card-art")) || a.closest(CARD);
  // 單字地圖的卡片是藍的：長大變成那片海，不是上面的標題
  const room = () => doc.querySelector("main > .ws") || Array.from(doc.querySelectorAll(ROOM)).find((e) => e.getClientRects().length) || null;

  let tap = null,
    trail = [], // 走過的頁：回到上一頁時，捲回原來的地方
    here = null,
    named = null;
  const place = new Map();
  // 上一頁、下一頁：捲到哪裡由這裡管，瀏覽器不要自己先捲
  if ("scrollRestoration" in g.history) g.history.scrollRestoration = "manual";
  doc.addEventListener(
    "click",
    (e) => {
      const a = e.target instanceof Element ? e.target.closest("a[href^='#'],button,.th") : null;
      tap = a ? { el: cardOf(a), tab: Boolean(a.closest(".tabs,.brand")), at: Date.now() } : null;
    },
    true,
  );
  const call = (e) => {
    if (named) named.style.viewTransitionName = "";
    named = e;
    if (e) e.style.viewTransitionName = "door";
  };

  // Safari 的核心（WebKit 2.52）有個毛病：黏在上面的（position: sticky）東西參加過換頁的動作以後，就不畫出來了，
  // 整條選單會不見。放開再黏回去，它就會重新畫（位置和捲動都不變）
  const wake = (e) => {
    if (!e || g.getComputedStyle(e).position !== "sticky") return;
    e.style.position = "relative";
    void e.offsetHeight;
    e.style.position = "";
  };

  function run(change) {
    const to = L.Router.current(),
      was = here,
      hit = tap && Date.now() - tap.at < 1500 ? tap : null;
    tap = null;
    here = to;
    if (was !== null) place.set(was, g.scrollY);
    const back = was !== null && trail[trail.length - 2] === to && !(hit && hit.tab);
    if (back) trail.pop();
    else trail = [...trail.slice(-30), to];
    const go = () => {
      change();
      if (back && place.get(to)) g.scrollTo(0, place.get(to));
    };
    if (was === null || was === to || !doc.startViewTransition || still() || doc.hidden || root.classList.contains("tt-moving") || OWN.test(to) || OWN.test(was)) return go();
    // 往前：卡片 → 下一頁的紙；往回：這一頁的紙 → 原來的卡片
    const from = !back && hit && hit.el && hit.el.isConnected && seen(hit.el) ? hit.el : back ? room() : null;
    call(from && seen(from) ? from : null);
    root.classList.add("door-on");
    const t = doc.startViewTransition(() => {
      call(null);
      go();
      const main = doc.getElementById("main");
      if (main) main.classList.remove("enter"); // 已經有換頁的動作，內容不用再浮上來一次
      if (!from) return;
      const link = back ? Array.from(doc.querySelectorAll("main a[href]")).find((a) => a.getAttribute("href") === "#" + was) : null,
        end = back ? link && cardOf(link) : room();
      if (!end || !seen(end)) return;
      const c = g.getComputedStyle(end).backgroundColor;
      root.style.setProperty("--door", /^rgba\(0, 0, 0, 0\)$|^transparent$/.test(c) ? "var(--sheet)" : c);
      call(end);
    });
    t.ready
      .then(() => {
        if (!named) return;
        const r = back ? ["0px", "26px"] : ["26px", "0px"];
        root.animate({ borderRadius: r }, { duration: 480, easing: "cubic-bezier(0.3, 0.9, 0.25, 1)", pseudoElement: "::view-transition-group(door)" });
      })
      .catch(() => {}); // 動作做不出來也沒關係，頁面照樣會換
    t.updateCallbackDone.catch((e) => setTimeout(() => { throw e; }, 0));
    t.finished
      .catch(() => {})
      .then(() => {
        const last = named;
        call(null);
        root.classList.remove("door-on");
        wake(doc.querySelector(".topbar"));
        wake(last); // 課程左邊那一欄也是黏著的
      });
  }
  L.Door = { run, first: () => ((here = L.Router.current()), (trail = [here])) };
})(typeof window !== "undefined" ? window : globalThis);
