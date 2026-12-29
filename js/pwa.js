(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 網頁 App：離線快取（service worker）、安裝到主畫面、新版本提示、請瀏覽器保留資料。
  // 直接雙擊 index.html（file://）時沒有這些功能，其他功能照常使用。
  let installEvent = null;
  let waitingWorker = null;
  const listeners = { install: [], update: [], installed: [], activated: [] };
  const emit = (type) => listeners[type].forEach((fn) => fn());
  const on = (type, fn) => listeners[type].push(fn);

  const hosted = () =>
    ["http:", "https:"].includes(g.location && g.location.protocol);
  const supported = () =>
    hosted() && typeof navigator !== "undefined" && "serviceWorker" in navigator;
  function isStandalone() {
    try {
      return Boolean(
        (g.matchMedia && g.matchMedia("(display-mode: standalone)").matches) ||
          (typeof navigator !== "undefined" && navigator.standalone),
      );
    } catch (_) {
      return false;
    }
  }
  function isIOS() {
    if (typeof navigator === "undefined") return false;
    const ua = navigator.userAgent || "";
    return (
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    );
  }
  // 安裝方式：已安裝／可以直接安裝／iPhone、iPad 要用分享選單／直接開檔無法安裝／這個瀏覽器不支援。
  function installState() {
    if (isStandalone()) return "installed";
    if (!hosted()) return "file";
    if (installEvent) return "prompt";
    if (isIOS()) return "ios";
    return "manual";
  }
  async function promptInstall() {
    if (!installEvent) return false;
    const e = installEvent;
    installEvent = null;
    e.prompt();
    const choice = await e.userChoice;
    emit("install");
    return choice && choice.outcome === "accepted";
  }
  function track(reg) {
    if (!reg) return;
    const notify = (worker) => {
      waitingWorker = worker;
      emit("update");
    };
    if (reg.waiting && navigator.serviceWorker.controller) notify(reg.waiting);
    reg.addEventListener("updatefound", () => {
      const worker = reg.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        // 已經有舊版在控制這個頁面，新版裝好了：提示更新（第一次安裝不提示）。
        if (worker.state === "installed" && navigator.serviceWorker.controller)
          notify(worker);
      });
    });
  }
  let reloading = false;
  let requested = null; // 這個分頁要換新版：按了「立即更新」，或是自己換（換上的那一刻再問一次能不能重新載入）
  const TOLD = "learning-studio:updated"; // 剛換好：重新載入以後說一聲
  const TRIED = "learning-studio:auto-update"; // 上一次自己換是什麼時候
  const tab = (key, value) => {
    try {
      if (value === undefined) return g.sessionStorage.getItem(key);
      if (value === null) g.sessionStorage.removeItem(key);
      else g.sessionStorage.setItem(key, value);
    } catch (_) { /* 私密瀏覽、空間滿了：記不住也不影響 */ }
    return null;
  };
  function register() {
    if (!supported()) return Promise.resolve(null);
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloading || !waitingWorker) return; // 第一次安裝時接手頁面，不必重新載入
      if (requested && requested()) {
        reloading = true;
        tab(TOLD, "1");
        g.location.reload();
        return;
      }
      requested = null;
      // 別的分頁已經換上新版：這裡不自動重新載入（避免清掉正在寫的內容），請使用者自己重新整理。
      waitingWorker = null;
      emit("activated");
    });
    return navigator.serviceWorker
      .register("sw.js")
      .then((reg) => {
        track(reg);
        return reg;
      })
      .catch(() => null);
  }
  const hasUpdate = () => Boolean(waitingWorker);
  function applyUpdate() {
    return swap(() => true);
  }
  function swap(ok) {
    if (!waitingWorker) return false;
    requested = ok;
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
    return true;
  }
  // 剛才是不是換了新版（只問得到一次）
  function justUpdated() {
    const yes = tab(TOLD) === "1";
    if (yes) {
      tab(TOLD, null);
      tab(TRIED, String(Date.now() - REST + 60000)); // 換成功了：再有新的，隔一分鐘就可以
    }
    return yes;
  }
  // ---------- 自己換成新版（2026-12-29） ----------
  // 新版本在背景下載好，calm() 說現在換不會打斷人，就直接換上，不用按。
  // 別的分頁有人做到一半：不換（換了，那一頁之後才載入的檔案會是新版的，對不起來）。
  // 試過一次沒有換成：十分鐘內不再試，不會一直重新載入。
  const REST = 10 * 60 * 1000;
  let line = null,
    heard = false;
  function answer(busy) {
    if (typeof g.BroadcastChannel !== "function") return;
    // 同一個網站放了兩份 App，各問各的
    line = new g.BroadcastChannel("learning-studio:" + String(g.location.pathname || "/").replace(/[^/]*$/, ""));
    line.onmessage = (e) => {
      if (e.data === "busy?" && busy()) line.postMessage("busy");
      if (e.data === "busy") heard = true;
    };
  }
  function othersBusy(ms = 200) {
    if (!line) return Promise.resolve(false);
    heard = false;
    line.postMessage("busy?");
    return new Promise((done) => setTimeout(() => done(heard), ms)); // 睡著的分頁不會回答，就當作沒有人在用
  }
  async function autoUpdate(calm) {
    const last = Number(tab(TRIED)) || 0;
    if (!waitingWorker || requested || !calm() || Math.abs(Date.now() - last) < REST) return false;
    if ((await othersBusy()) || !waitingWorker || requested || !calm()) return false;
    tab(TRIED, String(Date.now()));
    return swap(calm);
  }
  // 平板上的 App 常常好幾天都沒有真的關掉，瀏覽器就不會去看有沒有新版本：叫回來的時候看一下，一小時最多一次
  let checked = Date.now();
  async function checkForUpdate(gap = 0) {
    if (!supported() || Date.now() - checked < gap) return false;
    checked = Date.now();
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return false;
      await reg.update();
      return true;
    } catch (_) {
      return false; // 沒有網路
    }
  }
  // ---------- 這台裝置用的是哪一版、網站上是哪一版 ----------
  // 版本代碼照全部檔案的內容算出來（tools/build.cjs），寫在 sw.js 裡，離線快取的名字也帶著它。畫面上只給後面那一段
  const code = (v) => String(v || "").split("-").pop();
  const versionIn = (text) => (/const VERSION = "([^"]+)"/.exec(String(text || "")) || [])[1] || "";
  // 現在用的這一版：先存的那一份。新的下載好了、還沒換上的時候，會有第二份排在後面
  async function running() {
    try {
      const reg = supported() && (await navigator.serviceWorker.getRegistration());
      if (!reg || !reg.active || !g.caches) return "";
      const head = "learning-studio:" + reg.scope + ":";
      return ((await g.caches.keys()).find((k) => k.startsWith(head)) || head).slice(head.length);
    } catch (_) {
      return "";
    }
  }
  async function onSite() {
    try {
      const res = await g.fetch("sw.js?now=" + Date.now(), { cache: "no-store" });
      return res.ok ? versionIn(await res.text()) : "";
    } catch (_) {
      return "";
    }
  }
  // 現在就去看有沒有新版本。state：
  // same 一樣新、ready 新的下載好了、broken 網站上的檔案不齊（裝不起來）、slow 還在下載、offline 連不上、none 沒有存離線版
  // tell(state)：要下載的時候先說一聲（"loading"）
  async function lookForUpdate(tell, ms = 180000) {
    const here = await running();
    if (!supported()) return { state: "none", here, site: "" };
    const site = await onSite();
    if (!site) return { state: "offline", here, site };
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg || !reg.active || !here) return { state: "none", here, site };
    if (here === site) return { state: "same", here, site };
    if (tell) tell("loading");
    try {
      if (!reg.installing && !reg.waiting) await reg.update();
    } catch (_) {
      return { state: "offline", here, site };
    }
    const worker = reg.installing;
    if (!worker) return { state: reg.waiting ? "ready" : "slow", here, site };
    const state = await new Promise((done) => {
      const see = () => {
        if (worker.state === "redundant") done("broken");
        else if (worker.state !== "installing") done("ready");
      };
      worker.addEventListener("statechange", see);
      setTimeout(() => done("slow"), ms);
      see();
    });
    return { state, here, site };
  }
  // 請瀏覽器把資料當成「要保留」：空間不足時比較不會被自動清掉。
  async function persist() {
    try {
      if (!navigator.storage || !navigator.storage.persist) return null;
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    } catch (_) {
      return null;
    }
  }
  async function persisted() {
    try {
      if (!navigator.storage || !navigator.storage.persisted) return null;
      return await navigator.storage.persisted();
    } catch (_) {
      return null;
    }
  }
  if (typeof g.addEventListener === "function") {
    g.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      installEvent = e;
      emit("install");
    });
    g.addEventListener("appinstalled", () => {
      installEvent = null;
      emit("installed");
    });
  }
  L.PWA = {
    hosted,
    supported,
    isStandalone,
    isIOS,
    installState,
    promptInstall,
    register,
    hasUpdate,
    applyUpdate,
    autoUpdate,
    answer,
    justUpdated,
    checkForUpdate,
    REST,
    running,
    lookForUpdate,
    code,
    persist,
    persisted,
    on,
  };
})(typeof window !== "undefined" ? window : globalThis);
