(function () {
  "use strict";
  window.LS = window.LS || {};
  LS.Router = {
    current: () => location.hash.slice(1) || "home",
    go: (path) => {
      location.hash = path;
    },
    start: (render) => {
      const change = () => {
        render();
        // 換頁以後從新頁面的標題開始讀（沒有標題時放在主內容區）
        const main = document.getElementById("main");
        const h1 = main.querySelector("h1");
        if (h1) {
          if (!h1.hasAttribute("tabindex")) h1.setAttribute("tabindex", "-1");
          h1.focus({ preventScroll: true });
        } else main.focus();
        window.scrollTo(0, 0);
      };
      // 換頁的動作（js/door.js）：點的那一張長成下一頁；沒有的時候直接換
      window.addEventListener("hashchange", () => (LS.Door ? LS.Door.run(change) : change()));
      if (LS.Door) LS.Door.first();
      render();
    },
  };
})();
