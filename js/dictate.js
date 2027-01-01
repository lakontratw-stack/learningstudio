(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 用說的回答（2026-12-23）：「說給別人聽」和簡答題可以用講的，系統把聲音變成文字。
  // 麥克風的隱私沿用「我念念看：系統聽」的設定（js/hear.js）：
  //   local（預設）：只用瀏覽器在裝置上的辨識，聲音不離開這台裝置；cloud：裝置上不行時用瀏覽器的雲端服務；off：不辨識。
  // 錄音不存；只留下變成的文字，孩子可以再改。辨識不能用時，告訴孩子可以按鍵盤上的麥克風。
  const LANGS = ["cmn-Hant-TW", "zh-TW"];
  const api = () => g.SpeechRecognition || g.webkitSpeechRecognition || null;

  // 一段一段聽到的話接成句子：段落之間加逗號，最後加句號（純文字，測試用得到）
  const END = /[，。！？、；：…,.!?;:]$/;
  function join(before, parts, live = "") {
    const base = String(before || "").replace(/\s+$/, "");
    const said = parts.map((x) => String(x).replace(/\s+/g, "")).filter(Boolean);
    let out = "";
    said.forEach((x, i) => {
      out += x;
      if (i < said.length - 1 || live) out += END.test(x) ? "" : "，";
    });
    if (live) out += String(live).replace(/\s+/g, "");
    else if (out && !END.test(out)) out += "。";
    if (!out) return base;
    const gap = base && !END.test(base) ? "，" : "";
    return base + gap + out;
  }

  // 這台裝置可以怎麼聽：{ how: "local" | "cloud" | "none", why }
  async function can() {
    const R = api();
    const mode = L.Hear ? L.Hear.mode() : "local";
    if (mode === "off") return { how: "none", why: "off" };
    if (!R) return { how: "none", why: "api" };
    if (typeof R.available === "function" && R.prototype && "processLocally" in R.prototype)
      for (const lang of LANGS) {
        let s = "";
        try {
          s = String(await R.available({ langs: [lang], processLocally: true }));
        } catch (_) {
          s = "";
        }
        if (s === "available") return { how: "local", lang };
        if (s === "downloadable" && mode !== "cloud") return { how: "none", why: "download", lang };
        if (s === "downloading" && mode !== "cloud") return { how: "none", why: "downloading", lang };
      }
    if (mode === "cloud") return { how: "cloud", lang: "zh-TW" };
    return { how: "none", why: "setting" };
  }

  // 下載裝置上的中文辨識（瀏覽器自己下載語言包）。要在按鈕的點擊裡呼叫
  async function install() {
    const R = api();
    const c = await can();
    if (!R || typeof R.install !== "function" || !c.lang) return false;
    try {
      return Boolean(await R.install({ langs: [c.lang], processLocally: true }));
    } catch (_) {
      return false;
    }
  }

  L.Dictate = { join, can, install };
  if (typeof document === "undefined") return;

  let deps = null,
    live = null; // 正在聽的那一次：{ rec, box, area, before, parts, stop }
  function stop() {
    if (live) live.stop();
  }
  const TIP = "也可以點一下輸入框，按鍵盤上的麥克風，用說的輸入。";
  const WHY = {
    off: "家長關掉了語音辨識。" + TIP,
    api: "這個瀏覽器不能把聲音變成文字。" + TIP,
    download: "要先下載中文語音辨識。請家長到「家長 › 我念念看：系統聽」下載。" + TIP,
    downloading: "中文語音辨識還在下載，等一下再試。" + TIP,
    setting: "這台裝置要請家長先打開語音辨識（家長 › 我念念看：系統聽）。" + TIP,
  };
  async function start(area, box) {
    stop();
    if (L.Read && L.Read.stop) L.Read.stop();
    const note = box.querySelector(".dc-note");
    const how = await can();
    if (how.how === "none") {
      note.textContent = WHY[how.why];
      note.hidden = false;
      area.focus();
      return;
    }
    const R = api();
    const rec = new R();
    rec.lang = how.lang;
    rec.continuous = true;
    rec.interimResults = true;
    if (how.how === "local") rec.processLocally = true;
    const me = { rec, box, area, before: area.value, parts: [], done: false };
    const put = (text) => {
      area.value = text;
      area.dispatchEvent(new Event("input", { bubbles: true }));
    };
    const show = (on) => {
      box.classList.toggle("is-live", on);
      const b = box.querySelector(".dc-btn");
      b.setAttribute("aria-pressed", String(on));
      b.innerHTML = on ? `<i class="dc-dot" aria-hidden="true"></i><span>說完了</span>` : `${deps.icon("mic")}<span>${me.parts.length ? "再說一段" : "用說的"}</span>`;
    };
    me.stop = () => {
      if (me.done) return;
      me.done = true;
      try {
        rec.stop();
      } catch (_) {
        // 已經停了
      }
      if (live === me) live = null;
      show(false);
      put(join(me.before, me.parts));
      note.hidden = !me.parts.length;
      note.textContent = me.parts.length ? "聽到的字不一定全對，可以自己改。" : "";
      area.focus();
    };
    rec.onresult = (e) => {
      if (me.done) return;
      const parts = [];
      let now = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) parts.push(r[0].transcript);
        else now += r[0].transcript;
      }
      me.parts = now && !parts.length && !me.parts.length ? [] : parts.length ? parts : me.parts;
      put(join(me.before, me.parts, now));
      if (now) me.last = now;
    };
    rec.onerror = (e) => {
      const map = { "not-allowed": "麥克風沒有打開。請在瀏覽器的設定裡允許這個網站用麥克風。", "service-not-allowed": WHY.setting, "audio-capture": "找不到麥克風。", network: "現在連不上語音辨識。" + TIP, "language-not-supported": "這台裝置還不能辨識中文。" + TIP };
      if (map[e.error]) {
        me.stop();
        note.textContent = map[e.error];
        note.hidden = false;
      }
    };
    rec.onend = () => {
      // 最後一段還沒定稿就停了：用最後聽到的
      if (!me.done && !me.parts.length && me.last) me.parts = [me.last];
      me.stop();
    };
    live = me;
    note.hidden = true;
    try {
      if (L.Shadow && L.Shadow.free) L.Shadow.free(); // Safari：說過「只放聲音」就開不了麥克風
      rec.start();
      show(true);
    } catch (_) {
      live = null;
      me.done = true;
      note.textContent = "麥克風正在用，等一下再試。";
      note.hidden = false;
    }
  }
  // 在輸入框上面放一個「用說的」
  function attach(area) {
    if (area.dataset.dc) return;
    area.dataset.dc = "1";
    const box = document.createElement("div");
    box.className = "dc";
    box.innerHTML = `<button type="button" class="dc-btn secondary" aria-pressed="false">${deps.icon("mic")}<span>用說的</span></button><p class="dc-note" role="status" hidden></p>`;
    area.before(box);
    box.querySelector(".dc-btn").onclick = () => (live && live.area === area ? stop() : start(area, box));
  }
  const WHERE = ".notebook textarea,.quiz-item textarea,.checkpoint textarea,.un-say textarea,.fd-write textarea,.aq.is-make textarea,.xt-w textarea";
  function init(d) {
    deps = d;
    const scan = () => d.main.querySelectorAll(WHERE).forEach(attach);
    new MutationObserver(() => {
      if (live && !live.area.isConnected) stop();
      scan();
    }).observe(d.main, { childList: true, subtree: true });
    scan();
    g.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", () => document.hidden && stop());
  }
  Object.assign(L.Dictate, { init, attach, stop, on: () => Boolean(live) });
})(typeof window !== "undefined" ? window : globalThis);
