(function () {
  "use strict";
  const L = window.LS,
    $ = (s) => document.querySelector(s),
    E = (s) =>
      String(s ?? "").replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c],
      );
  // AI 自動整理（選用）：預設是複製貼上；家長在家長專區填入 API 金鑰後才會直接連到 AI 服務。
  const AI = L.AI;
  let aiRun = null; // 正在進行的自動整理：{ controller }
  let storageBlocked = false;
  // loadedRaw：目前 state 對應到瀏覽器裡的哪一份內容；寫入前比對，
  // 若另一個分頁已經改過，就先載入最新資料，不把別人的變更蓋掉。
  let loadedRaw = null;
  // tabStudent：這個分頁選的是哪位學生。兩個小孩各開一個分頁時，
  // 另一個分頁的操作不會把這裡換成別人。
  const TAB_STUDENT_KEY = "learning-studio-lite-v2:tab-student";
  let tabStudent = null;
  let state,
    request = null,
    validated = null,
    editingCourseId = null,
    images = [],
    dragIndex = null,
    teacherDraft = {},
    previewStudent = false;
  const roleFiles = { teacher: [], student: [] };
  // 單字練習：新增單字本的草稿、照片、預覽，以及進行中的練習。
  const vocabImages = [];
  const emptyVocabDraft = () => ({ title: "", grade: "", level: "A", text: "" });
  let vocabDraft = emptyVocabDraft(),
    vocabParsed = null,
    vocabSession = null,
    vocabSize = 10,
    // 單字表裡勾選的字（換到別本單字本就清空）
    wordPick = { setId: null, ids: new Set() };
  const main = $("#main");
  const modes = {
    A: ["故事模式", "從生活故事和比喻開始，用簡單的話慢慢懂。"],
    B: ["引導模式", "照著步驟想，弄懂每一步為什麼。"],
    C: ["概念模式", "直接抓住定義、原理和適用的條件。"],
  };
  const countWords = ["零", "一", "兩", "三", "四"];
  const clone = (x) => JSON.parse(JSON.stringify(x));
  // 插畫與圖示（js/art.js）
  const Art = L.Art;
  const icon = (name, cls) => Art.icon(name, cls);
  const pad2 = (n) => String(n).padStart(2, "0");
  const reduceMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 中文標題的換行：在標點後面分段，每一段盡量排在同一行（不會把「變成」拆成兩行）。
  // 只處理純文字（已經跳脫過的字串）；含有標籤的 HTML 原樣回傳。
  function ph(html) {
    if (!html || html.includes("<")) return html;
    const parts = String(html).match(/[^，。、？！：；]+[，。、？！：；]*|[，。、？！：；]+/g) || [html];
    return parts.length < 2 ? html : parts.map((x) => `<span class="ph">${x}</span>`).join("");
  }
  // 每一頁的標題區：小標（中文）、大標題、說明
  // scene：標題右邊的一景（js/play-art.js 的 SCENES）
  function pageHead(title, lead = "", kicker = "", scene = "") {
    const art = scene && L.PlayArt ? L.PlayArt.sceneHTML(scene) : "";
    return `<header class="page-head${art ? " has-scene" : ""}">${kicker ? `<p class="kicker">${kicker}</p>` : ""}<h1>${ph(title)}</h1>${lead ? `<p class="lead">${lead}</p>` : ""}${art}</header>`;
  }
  const crumbTo = (href, text) =>
    `<p class="crumb"><a href="${href}">${icon("back")}${text}</a></p>`;
  // 進度圓環中間的「3/8」
  const ringLabel = (n, total) => `${n}<span class="of">/${total}</span>`;
  // 提示訊息：畫面下方的小卡片。一般訊息幾秒後淡出（文字仍留著給螢幕閱讀器），錯誤訊息留到下一則或點一下關閉。
  function notice(s, error = false) {
    const el = $("#notice");
    el.className = "";
    el.textContent = s;
    if (s) {
      void el.offsetWidth; // 重新播放出現的動畫
      el.className = error ? "error show" : "show";
    }
  }
  function safe(fn) {
    return function (e) {
      try {
        const result = fn(e);
        if (result && typeof result.catch === "function")
          result.catch((err) =>
            notice(err.message || "無法完成操作，請再試一次。", true),
          );
      } catch (err) {
        notice(err.message || "無法完成操作，請再試一次。", true);
      }
    };
  }
  const STALE_MESSAGE =
    "資料剛在另一個分頁被更新，這裡已換成最新內容，請再做一次剛才的動作。";
  function rememberTabStudent(id) {
    tabStudent = id || null;
    try {
      if (tabStudent) sessionStorage.setItem(TAB_STUDENT_KEY, tabStudent);
      else sessionStorage.removeItem(TAB_STUDENT_KEY);
    } catch (_) {
      // 無法使用 sessionStorage 時，只在這次開啟期間記得。
    }
  }
  // 讀進新資料後，套回這個分頁自己選的學生（只改記憶體，不寫入）。
  // 這個分頁還沒選學生（或選的學生被刪掉）時就維持「沒有選」，不跟著別的分頁。
  function applyTabStudent() {
    if (tabStudent && state.students.some((st) => st.id === tabStudent))
      state.currentStudent = tabStudent;
    else {
      state.currentStudent = null;
      if (tabStudent) rememberTabStudent(null);
    }
  }
  function commit(next, force = false) {
    loadedRaw = L.Storage.save(next, force ? undefined : loadedRaw);
    state = next;
    rememberTabStudent(state.currentStudent);
    updateStudentChip();
    if (L.Cloud) L.Cloud.changed(); // 自動同步：停手一下子就傳出去（沒打開就什麼都不做）
  }
  function mutate(fn) {
    if (storageBlocked)
      throw Error(
        "本機資料讀取失敗，請先到資料管理下載原始備份，再還原或清除。",
      );
    const next = clone(state);
    const result = fn(next);
    // 學會了新的東西：夥伴多幾摺（js/pal.js；記錯了也不能擋住真正的紀錄）
    if (L.Pal && next.currentStudent)
      try {
        L.Pal.touch(next, next.currentStudent);
      } catch (_) {
        /* 下次再算 */
      }
    try {
      commit(next);
    } catch (error) {
      if (error.code !== "STALE") throw error;
      syncFromStorage();
      throw Error(STALE_MESSAGE);
    }
    return result;
  }
  // 這個分頁畫面上顯示的資料摘要：同步後若沒有變，就不必重畫（不打斷正在做的事）。
  function viewSignature() {
    if (!state) return "";
    const path = L.Router.current(),
      st = currentStudent();
    const view = {
      path,
      student: st && [st.id, st.name],
      students: state.students.map((x) => [x.id, x.name]),
      courses: state.courses.map((c) => [
        c.id,
        c.updatedAt || c.createdAt,
        c.document.course.title,
      ]),
    };
    if (path.startsWith("learn/")) {
      const id = decodeURIComponent(path.slice(6));
      view.progress = st ? (state.progress[st.id] || {})[id] || null : null;
    } else if (path === "student")
      view.progress = st ? state.progress[st.id] || null : null;
    else if (path === "data")
      view.progress = state.students.map((x) => L.Profiles.summary(state, x.id));
    else if (path === "parent")
      view.progress = state.students.map((x) => [
        L.Profiles.summary(state, x.id),
        L.Vocab.overview(state, x.id),
        L.Profiles.lastActive(state, x.id),
        state.mathlab ? state.mathlab[x.id] || null : null,
        state.units ? state.units[x.id] || null : null,
        state.write ? state.write[x.id] || null : null,
      ]);
    else if (path === "stamps") view.stamps = st && state.stamps ? state.stamps[st.id] || null : null;
    else if (path === "math" || path.startsWith("math/")) view.math = st && state.mathlab ? state.mathlab[st.id] || null : null;
    // 只看首頁：正在讀單元、寫字的時候不重畫
    else if (path === "unit") view.units = st && state.units ? state.units[st.id] || null : null;
    else if (path === "write") view.write = st && state.write ? state.write[st.id] || null : null;
    else if (path === "exam" || path.startsWith("exam/"))
      view.exam = st ? [state.exams ? state.exams[st.id] || null : null, state.progress[st.id] || null, L.Vocab.records(state, st.id)] : null;
    else if (path === "vocab" || path.startsWith("vocab/set/") || path.startsWith("vocab/test/"))
      view.vocab = [
        vocabSets().map((x) => [x.id, x.updatedAt || x.createdAt]),
        st ? L.Vocab.records(state, st.id) : null,
      ];
    else if (path === "daily" || path === "daily/book" || path === "daily/domains")
      view.daily = [
        L.Daily.customized(state)
          ? L.Daily.domains(state).map((d) => [d.id, d.name, d.updatedAt || d.createdAt || "", d.words.length])
          : "builtin",
        st ? L.Daily.learner(state, st.id) : null,
      ];
    // 首頁、集章本這一類只是看的畫面：這個人的紀錄有變就換成新的（別台裝置剛做完的也會出現）
    if (st && L.Merge && HUBS.has(path.replace(/^(story\/shishuo)\/\d+$/, "$1").replace(/^bag\/(?!add$)[a-z0-9-]+$/, "bag"))) view.kid = L.Merge.STORES.map((k) => L.Merge.readStore(state, k, st.id) || null);
    return JSON.stringify(view);
  }
  const HUBS = new Set(["home", "student", "stamps", "pal", "play", "brain", "story", "story/shishuo", "field", "unit", "write", "math", "vocab", "daily", "daily/map", "music", "bag"]);
  // 輸入框裡的文字屬於哪位學生、哪一節；換了就不把文字搬過去。
  function inputContext() {
    const path = L.Router.current(),
      st = currentStudent();
    let chunk = "";
    if (st && path.startsWith("learn/")) {
      const map = state.progress[st.id] || {};
      const p = map[decodeURIComponent(path.slice(6))];
      chunk = p ? p.currentChunk : "";
    }
    return [path, st ? st.id : "", chunk].join("|");
  }
  function rerender(keepInputs) {
    const typed = [];
    if (keepInputs)
      main.querySelectorAll("textarea[id], input[id]").forEach((el) => {
        if (el.readOnly || ["file", "checkbox", "radio"].includes(el.type))
          return;
        if (el.value) typed.push([el.id, el.value]);
      });
    render();
    for (const [id, value] of typed) {
      const el = document.getElementById(id);
      if (el && !el.value) el.value = value;
    }
  }
  // 另一個分頁寫入後，換成瀏覽器裡的最新資料（這個分頁的學生不變）。
  function syncFromStorage(message) {
    const before = viewSignature(),
      context = inputContext();
    try {
      const info = L.Storage.loadWithInfo();
      if (info.from === 1) return;
      state = info.state;
      loadedRaw = info.raw;
      storageBlocked = false;
    } catch (err) {
      storageBlocked = true;
      notice("另一個分頁寫入的資料無法讀取：" + err.message, true);
      return;
    }
    applyTabStudent();
    updateStudentChip();
    if (L.Cloud) L.Cloud.changed();
    refreshView(before, context, message);
  }
  // 別台裝置的紀錄進來了（js/cloud.js 的自動同步）：寫進瀏覽器，換成合起來的樣子。
  // 剛好另一個分頁也寫過（STALE）：先換成最新的，由同步再合一次
  function adoptRemote(next) {
    const before = viewSignature(),
      context = inputContext();
    try {
      loadedRaw = L.Storage.save(next, loadedRaw);
    } catch (error) {
      if (error.code === "STALE") syncFromStorage();
      throw error;
    }
    state = next;
    rememberTabStudent(state.currentStudent);
    updateStudentChip();
    refreshView(before, context);
  }
  // 資料換過以後，畫面上的內容沒變就不重畫；備課工作室不重畫，避免清掉還沒儲存的備課修改。
  function refreshView(before, context, message) {
    const path = L.Router.current();
    // 正在備課、新增單字本、練習單字、造句或修改每日新字的單字時不重畫，避免打斷手上的事。
    if (
      path === "teacher" ||
      path === "cloud" ||
      path.startsWith("edit/") ||
      path === "vocab/new" ||
      path === "vocab/practice" ||
      path === "daily/today" ||
      path === "daily/custom" ||
      path === "daily/guess" ||
      path.startsWith("ai-tour/") ||
      path.startsWith("daily/domain/")
    )
      return;
    if (viewSignature() === before) return;
    rerender(inputContext() === context);
    if (message) notice(message);
  }
  function button(id, fn) {
    const el = $("#" + id);
    if (el) el.addEventListener("click", safe(fn));
  }
  function download(name, text, type = "application/json;charset=utf-8") {
    const u = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = u;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    // iPhone／iPad 的主畫面 App 可能晚一點才讀檔，保留久一點
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  // ---------- 學生 ----------
  const currentStudent = () => (state ? L.Profiles.current(state) : null);
  // 說說的衣櫃（2026-11-28）：現在學習的人（小孩）讓說說穿的東西；大人自己學沒有
  const currentWear = () => {
    const st = currentStudent();
    return st && L.Stamps && !L.Profiles.isAdult(st) ? L.Stamps.wearing(state, st.id) : null;
  };
  // 頭像字：中文名字取最後一個字（小明→明、小華→華），數字結尾取數字（學生 1→1），其他取第一個字母。
  function initial(name) {
    const chars = Array.from(name.trim());
    const last = chars[chars.length - 1] || "?";
    return /[\p{Script=Han}\p{N}]/u.test(last) ? last : chars[0].toUpperCase();
  }
  // 頭像顏色：依加入的順序分配，兄弟姊妹各有自己的顏色（改名也不變）
  const AVATAR_TONES = ["teal", "sun", "sky", "plum", "leaf", "coral", "rose", "slate"];
  function avatarTone(st) {
    const i = state ? state.students.findIndex((x) => x.id === st.id) : -1;
    return i >= 0 ? AVATAR_TONES[i % AVATAR_TONES.length] : Art.tone(st.id);
  }
  function avatar(st, size = "") {
    return `<span class="avatar tone-${avatarTone(st)}${L.Profiles.isAdult(st) ? " is-adult" : ""}${size ? " avatar-" + size : ""}" aria-hidden="true">${E(initial(st.name))}</span>`;
  }
  // 大人的名字旁邊標上「大人」（小孩不標）
  const roleTag = (st) => (L.Profiles.isAdult(st) ? '<span class="role-tag">大人</span>' : "");
  const anyAdult = () => Boolean(state && state.students.some((x) => L.Profiles.isAdult(x)));
  // 新增的人是小孩還是大人
  function rolePickHTML(name, value = "kid") {
    return `<fieldset class="role-pick"><legend>身份</legend>${Object.entries(L.Profiles.ROLES)
      .map(
        ([k, label]) =>
          `<label class="role-opt"><input type="radio" name="${name}" value="${k}"${k === value ? " checked" : ""}><span>${label}</span></label>`,
      )
      .join("")}</fieldset>`;
  }
  const readRole = (root, name) => {
    const x = root.querySelector(`input[name="${name}"]:checked`);
    return x ? x.value : "kid";
  };
  function names(list) {
    return list.map((st) => "「" + st.name + "」").join("、");
  }
  function updateStudentChip() {
    const chip = $("#student-chip");
    if (!chip) return;
    const st = currentStudent();
    chip.hidden = !st;
    if (!st) closeWho();
    chip.innerHTML = st
      ? avatar(st) + `<span class="chip-name">${E(st.name)}</span>${icon("chevron")}`
      : "";
    if (st) chip.setAttribute("aria-label", `目前學生：${st.name}（切換學生）`);
    else chip.removeAttribute("aria-label");
  }
  // 誰在學習？gate：還沒有選人時放在頁面上（大頭像）；menu：頁首的切換選單。兩者不會同時出現。
  function whoHTML(gate) {
    const st = currentStudent();
    const none = !state.students.length;
    const locked = Lock.required();
    const list = state.students
      .map((s) => {
        const on = Boolean(st && st.id === s.id);
        return `<button type="button" class="student-btn${on ? " active" : ""}" data-student="${E(s.id)}" aria-pressed="${on}">${avatar(s, gate ? "xl" : "")}<span class="chip-name">${E(s.name)}</span>${roleTag(s)}${!gate && on ? icon("check", "check-mark") : ""}</button>`;
      })
      .join("");
    const addButton = locked
      ? `<a class="button quiet${gate ? " add-tile" : ""}" href="${unlockHref()}">${icon("lock")}新增一個人（家長）</a>`
      : `<button type="button" class="secondary${gate ? " add-tile" : ""}" id="add-student-toggle" aria-expanded="false" aria-controls="add-student-form">${icon("plus")}新增一個人</button>`;
    const form = `<form id="add-student-form" class="add-student"${none && !locked ? "" : " hidden"}><label for="new-student-name">${none ? "你的名字" : "名字或暱稱"}</label><div class="inline-row"><input id="new-student-name" maxlength="20" autocomplete="off" placeholder="例如：小明、媽媽"><button type="submit">${none ? "新增並開始" : "新增"}</button>${none ? "" : '<button type="button" class="quiet" id="add-student-cancel">取消</button>'}</div>${rolePickHTML("new-student-role")}</form>`;
    if (!gate)
      return `<h2 id="who-title">誰在學習？</h2><div class="student-list" role="group" aria-labelledby="who-title">${list}</div><div class="actions" style="margin-top:12px">${addButton}</div>${form}${whoSetHTML(st)}<div class="who-foot"><span class="muted"${cloudOn() ? ` data-cloud-line>${E(L.CloudUI.line())}` : ">每個人的進度分開保存"}</span><a href="#parent">${anyAdult() ? "管理家人" : "管理孩子"}</a></div>`;
    const lead = none
      ? locked
        ? "請家長解鎖後，先寫下孩子的名字。"
        : "先寫下名字，選小孩或大人。每個人的學習進度會分開保存。"
      : "點自己的名字，再開始學習。每個人的進度分開保存。";
    return `<section class="who-gate students" aria-labelledby="students-title">${Art.mascot(none ? "curious" : "hello")}<h1 id="students-title">${none ? "先寫下名字吧" : "誰在學習？"}</h1><p class="lead">${lead}</p>${none ? (locked ? `<p><a class="button secondary" href="${unlockHref()}">${icon("lock")}新增孩子（家長）</a></p>` : "") : `<div class="student-list">${list}${addButton}</div>`}${form}</section>`;
  }
  // 名字選單下面的兩個開關：大圖版（每個孩子各記各的）、音效（這台裝置）
  const totOn = (st) => Boolean(st && L.Tots && L.TotsUI && L.TotsUI.page && !L.Profiles.isAdult(st) && L.Tots.isOn(state, st.id));
  function whoSetHTML(st) {
    const row = (attr, on, title, line) => `<button type="button" class="who-switch" role="switch" aria-checked="${on}" ${attr}><span><b>${title}</b><small>${line}</small></span><i aria-hidden="true"></i></button>`;
    return `<div class="who-set">${st && L.Tots && L.TotsUI && L.TotsUI.page && !L.Profiles.isAdult(st) ? row("data-tot", totOn(st), "大圖版", `${E(st.name)}還不識字也能自己玩`) : ""}${L.Sfx ? row("data-sfx", L.Sfx.on(), "音效", "答對、蓋章的聲音") : ""}${st && L.Look ? row("data-look", L.Look.get(st.id) === "3d", "立體畫面", "說說、按鈕和獎牌變成立體的") : ""}</div>`;
  }
  // 平面、立體（js/look.js）：每個人自己選，記在這台裝置，跟學習紀錄沒有關係
  function pickLook(st, v) {
    const root = document.documentElement;
    return L.Look.set(st.id, v).then((ok) => {
      if (!ok) return notice("立體的圖還沒下載好，連上網路以後再試一次。", true);
      if (L.TownUI && L.TownUI.relook) L.TownUI.relook(main); // 小鎮和「今天」的頭圖：整條街也跟著換
      if (!motion()) return;
      root.classList.remove("lk-pop");
      void root.offsetWidth;
      root.classList.add("lk-pop");
      setTimeout(() => root.classList.remove("lk-pop"), 700);
    });
  }
  // 還沒選過的人：打開「今天」，下面浮上來兩張小圖讓他自己挑。挑過就不再出現
  const LOOK_LATER = L.Storage.KEY + ":look-later:";
  let lookLater = false; // 這次打開按了「之後再選」
  function lookOfferHTML(st) {
    if (!L.Look || !L.Joy || lookLater || L.Look.get(st.id)) return "";
    const pick = (v, name) => `<button type="button" class="lk-pick is-${v}" data-look-pick="${v}"><span class="lk-demo" aria-hidden="true"><span class="lk-face">${v === "flat" ? L.Look.sample("flat", () => L.Joy.figure("hat")) : ""}</span><i>a</i><i>b</i><i>c</i></span><b>${name}</b></button>`;
    return `<section class="lk-offer" aria-labelledby="lk-offer-t"><div><h2 id="lk-offer-t">畫面要哪一種？</h2><p>之後想換，點右上角的名字</p></div><div class="lk-picks" role="group" aria-labelledby="lk-offer-t">${pick("flat", "平面")}${pick("3d", "立體")}</div><button type="button" class="lk-later" aria-label="之後再選">${icon("x")}</button></section>`;
  }
  function bindLookOffer(st) {
    const box = main.querySelector(".lk-offer");
    if (!box) return;
    // 立體的示範圖要先載入（安裝時就存好了）；載不到就只留平面，不讓他選一個看不到的
    L.Look.load().then((ok) => {
      if (!box.isConnected) return;
      if (!ok) return box.remove();
      box.querySelector(".lk-pick.is-3d .lk-face").innerHTML = L.Look.sample("3d", () => L.Joy.figure("hat"));
      box.classList.add("is-ready");
    });
    // 先不選：這次先收起來，下次打開再問；按過兩次就不再問了（名字的選單裡一直都能換）
    box.querySelector(".lk-later").onclick = () => {
      box.remove();
      lookLater = true;
      const n = Number(deviceGet(LOOK_LATER + st.id)) || 0;
      if (n >= 1) L.Look.set(st.id, "flat");
      deviceSet(LOOK_LATER + st.id, n >= 1 ? null : "1");
    };
    box.querySelectorAll("[data-look-pick]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const v = b.dataset.lookPick;
          pickLook(st, v);
          deviceSet(LOOK_LATER + st.id, null);
          box.remove();
          const h = main.querySelector("h1");
          if (h) {
            h.setAttribute("tabindex", "-1");
            h.focus({ preventScroll: true });
          }
          notice(v === "3d" ? "換成立體了。想換回來，點右上角的名字。" : "維持平面。想試試立體，點右上角的名字。");
        })),
    );
  }
  // 「今天」的頭圖：孩子是整條小鎮，大人只有廣場（樹、書塔、地磚照自己的紀錄）
  const townHeroHTML = (st, hello, start = null) => (L.TownUI && L.TownUI.hero ? L.TownUI.hero({ ...townDeps(st), adult: L.Profiles.isAdult(st), start }, hello) : "");
  // 還沒用過幾次的孩子：「今天」最上面提議換成大圖版（按過「先不用」就不再出現；存在這台裝置）
  const TOT_NO = L.Storage.KEY + ":tot-no:";
  function totOfferHTML(st) {
    if (!L.Tots || !L.TotsUI || !L.TotsUI.page || L.Profiles.isAdult(st) || L.Tots.isOn(state, st.id) || deviceGet(TOT_NO + st.id)) return "";
    if (((state.activity || {})[st.id] || []).length >= 3) return "";
    const box = (c, p) => `<i class="is-${c}">${L.KidPics.svg(p)}</i>`;
    return `<section class="tot-offer" aria-labelledby="tot-offer-t"><span class="to-pic" aria-hidden="true">${box("hear", "cat-face")}${box("write", "pencil")}${box("think", "puzzle-piece")}${box("see", "rocket")}</span><div><h2 id="tot-offer-t">${E(st.name)}還不識字嗎？</h2><p>換成大圖版：四張大圖，全部用講的。可以自己聽英文找圖、描注音、玩圖形遊戲、看電影課。</p><div class="actions"><button type="button" id="tot-yes">換成大圖版</button><button type="button" class="quiet" id="tot-no">先不用</button></div></div></section>`;
  }
  function setTot(st, on) {
    mutate((s) => L.Tots.setOn(s, st.id, on));
    closeWho();
    if (on && L.Router.current() !== "home") L.Router.go("home");
    else if (!on && L.Router.current().startsWith("tot")) L.Router.go("home");
    else render();
    notice(on ? `「${st.name}」換成大圖版了。要換回來，點右上角的名字。` : `「${st.name}」換回一般版了。`);
  }
  function bindWho(root) {
    const tot = root.querySelector("[data-tot]"),
      snd = root.querySelector("[data-sfx]");
    if (tot) tot.onclick = safe(() => setTot(currentStudent(), !totOn(currentStudent())));
    const look = root.querySelector("[data-look]");
    if (look)
      look.onclick = () => {
        const next = look.getAttribute("aria-checked") !== "true";
        look.setAttribute("aria-checked", String(next));
        pickLook(currentStudent(), next ? "3d" : "flat").then(() => look.isConnected && look.setAttribute("aria-checked", String(L.Look.on())));
        const offer = main.querySelector(".lk-offer");
        if (offer) offer.remove();
      };
    if (snd)
      snd.onclick = () => {
        L.Sfx.set(!L.Sfx.on());
        snd.setAttribute("aria-checked", String(L.Sfx.on()));
      };
    root.querySelectorAll("[data-student]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          mutate((s) => L.Profiles.select(s, b.dataset.student));
          closeWho();
          notice(`現在是「${currentStudent().name}」在學習。`);
          render();
        })),
    );
    const form = root.querySelector("#add-student-form"),
      toggle = root.querySelector("#add-student-toggle"),
      cancel = root.querySelector("#add-student-cancel");
    if (!form) return;
    if (toggle)
      toggle.onclick = () => {
        form.hidden = false;
        toggle.setAttribute("aria-expanded", "true");
        $("#new-student-name").focus();
      };
    if (cancel)
      cancel.onclick = () => {
        form.hidden = true;
        if (toggle) {
          toggle.setAttribute("aria-expanded", "false");
          toggle.focus();
        }
      };
    form.onsubmit = safe((e) => {
      e.preventDefault();
      parentOnly();
      const name = $("#new-student-name").value;
      const role = readRole(form, "new-student-role");
      const added = mutate((s) => {
        const st = L.Profiles.add(s, name, role);
        L.Profiles.select(s, st.id);
        return st;
      });
      closeWho();
      notice(`已新增「${added.name}」${role === "adult" ? "（大人）" : ""}，現在是${added.name}在學習。`);
      render();
    });
  }
  // 頁首的「誰在學習？」選單
  function openWho() {
    const menu = $("#who-menu"),
      chip = $("#student-chip");
    if (!menu || !chip || chip.hidden) return;
    menu.innerHTML = whoHTML(false);
    menu.hidden = false;
    chip.setAttribute("aria-expanded", "true");
    bindWho(menu);
    const first = menu.querySelector(".student-btn.active") || menu.querySelector("button");
    if (first) first.focus();
  }
  function closeWho(focusChip = false) {
    const menu = $("#who-menu"),
      chip = $("#student-chip");
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    menu.innerHTML = "";
    if (chip) {
      chip.setAttribute("aria-expanded", "false");
      if (focusChip && !chip.hidden) chip.focus();
    }
  }
  // ---------- 本機存檔 ----------
  // 收在頁面下方的抽屜裡：學生可以把進度存成檔案、讀回來；家長可以讀以前存的課程。
  // 把目前學生在某門課的進度存成本機檔案
  function bindStudentSave() {
    main.querySelectorAll("[data-save-student]").forEach(
      (b) =>
        (b.onclick = safe(async () => {
          const who = currentStudent();
          if (!who) throw Error("請先點選是誰在學習。");
          const course = L.CourseEngine.get(state, b.dataset.saveStudent);
          const progress = L.CourseEngine.progress(state, course.id);
          const description = $(
            "#student-" + course.id + "-save-description",
          ).value;
          const record = L.LocalFiles.create(
            "student",
            description,
            course.document,
            progress,
            who.name,
          );
          await saveRecord(record);
          notice(`「${who.name}」的學習進度已存成本機檔案。`);
        })),
    );
  }
  function studentSaveRowsHTML() {
    const st = currentStudent();
    if (!st) return "";
    const rows = state.courses
      .filter((c) => (state.progress[st.id] || {})[c.id])
      .map((c) => {
        const d = c.document;
        return `<div class="save-row"><strong>${E(d.course.title)}</strong>${saveDescriptionHTML("student-" + c.id, d.course.subject, d.course.grade)}<div class="actions"><button class="secondary" data-save-student="${E(c.id)}">${icon("save")}存成學生本機檔案</button></div></div>`;
      })
      .join("");
    return rows
      ? `<h3>把${E(st.name)}的進度存成檔案</h3><p class="muted">換電腦或給老師看時使用。檔案會記錄是誰的進度。</p><div class="save-rows">${rows}</div>`
      : "";
  }
  function localFilesHTML(role) {
    const teacherRole = role === "teacher";
    return `<details class="drawer local-files" id="${role}-files"><summary>${icon("folder")}<span>${teacherRole ? "教師存檔：讀取以前存的課程" : "進階：把一門課的進度存成檔案、讀回來"}</span></summary><div class="drawer-body"><p class="muted">只讀取你選的檔案或資料夾，不會上傳。${teacherRole ? "存檔會依科目與年級分類；學生書架上的課程也會列入分類。" : "學生存檔會記錄是誰的進度，讀取時會放回那位學生。"}</p>${teacherRole ? "" : studentSaveRowsHTML()}<h3>讀取存檔</h3><div class="fields"><div><label for="${role}-file-query">依描述搜尋</label><input id="${role}-file-query" list="${role}-descriptions" placeholder="${teacherRole ? "例如：期中複習" : "例如：小明 期中複習"}"><datalist id="${role}-descriptions"></datalist></div><div><label for="${role}-file-subject">依科目篩選</label><select id="${role}-file-subject"><option value="">全部科目</option></select></div><div><label for="${role}-file-grade">依年級篩選</label><select id="${role}-file-grade"><option value="">全部年級</option></select></div><div><span class="label-like" aria-hidden="true">本機存檔</span><div class="filepick compact"><label for="${role}-file-input" class="button secondary">${icon("upload")}選取本機存檔</label><input id="${role}-file-input" class="visually-hidden" type="file" accept=".json,.learning-studio.json,application/json" multiple></div></div></div><div class="actions local-file-actions"><button id="${role}-choose-folder" class="secondary">${icon("folder")}選取存檔資料夾</button><button id="${role}-search" class="secondary">${icon("search")}搜尋已選檔案</button></div><div id="${role}-file-results" class="local-file-results" aria-live="polite"></div></div></details>`;
  }
  function saveDescriptionHTML(role, subject = "", grade = "") {
    const categories =
      subject && grade
        ? `<div class="meta"><span class="badge">科目：${E(subject)}</span><span class="badge">年級：${E(grade)}</span></div>`
        : "";
    return `<div class="local-save">${categories}<label for="${role}-save-description">存檔描述（必填，供日後搜尋）</label><input id="${role}-save-description" maxlength="300" placeholder="例如：期中複習第二版"><small>科目與年級會自動沿用課程設定；檔名與篩選器也會顯示這兩項分類。</small></div>`;
  }
  async function saveRecord(record) {
    const text = L.LocalFiles.serialize(record);
    const name = L.LocalFiles.filename(record);
    if (window.showSaveFilePicker) {
      let handle;
      try {
        handle = await window.showSaveFilePicker({
          suggestedName: name,
          types: [
            {
              description: "Learning Studio 本機存檔",
              accept: { "application/json": [".json"] },
            },
          ],
        });
        const writable = await handle.createWritable();
        await writable.write(text);
        await writable.close();
      } catch (error) {
        if (error && error.name === "AbortError")
          throw Error("已取消存檔，沒有寫入任何檔案。");
        throw Error("無法寫入本機檔案，請確認資料夾權限：" + error.message);
      }
    } else {
      download(name, text);
    }
  }
  async function readLocalFiles(role, files) {
    for (const file of Array.from(files || [])) {
      if (file.size > L.LocalFiles.MAX_FILE_BYTES) {
        roleFiles[role].push({
          name: file.name,
          error: "檔案過大，未讀取。",
        });
        continue;
      }
      try {
        const value = L.LocalFiles.parse(await file.text(), role);
        const duplicate = roleFiles[role].some(
          (entry) =>
            entry.value &&
            entry.value.role === value.role &&
            entry.value.title === value.title &&
            entry.value.student === value.student &&
            entry.value.description === value.description &&
            entry.value.saved_at === value.saved_at,
        );
        if (duplicate) {
          roleFiles[role].push({
            name: file.name,
            error: "重複檔案，已略過。",
          });
        } else roleFiles[role].push({ name: file.name, value });
      } catch (error) {
        roleFiles[role].push({ name: file.name, error: error.message });
      }
    }
    renderLocalFileResults(role);
  }
  function renderLocalFileResults(role) {
    const area = $("#" + role + "-file-results");
    if (!area) return;
    const query = $("#" + role + "-file-query").value;
    const subject = $("#" + role + "-file-subject");
    const grade = $("#" + role + "-file-grade");
    const selectedSubject = subject.value;
    const selectedGrade = grade.value;
    const valid = roleFiles[role].filter(
      (entry) =>
        entry.value &&
        L.LocalFiles.matches(entry.value, query, {
          subject: selectedSubject,
          grade: selectedGrade,
        }),
    );
    const errors = roleFiles[role].filter((entry) => entry.error);
    const descriptions = $("#" + role + "-descriptions");
    const categories = roleFiles[role]
      .filter((entry) => entry.value)
      .map((entry) => L.LocalFiles.categories(entry.value));
    if (Array.isArray(state?.courses))
      state.courses.forEach((course) => {
        categories.push({
          subject: course.document.course.subject,
          grade: course.document.course.grade,
        });
      });
    const subjects = Array.from(new Set(categories.map((item) => item.subject)))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, "zh-Hant"));
    const grades = Array.from(new Set(categories.map((item) => item.grade)))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, "zh-Hant"));
    subject.innerHTML =
      '<option value="">全部科目</option>' +
      subjects
        .map((value) => `<option value="${E(value)}">${E(value)}</option>`)
        .join("");
    grade.innerHTML =
      '<option value="">全部年級</option>' +
      grades
        .map((value) => `<option value="${E(value)}">${E(value)}</option>`)
        .join("");
    if (subjects.includes(selectedSubject)) subject.value = selectedSubject;
    if (grades.includes(selectedGrade)) grade.value = selectedGrade;
    descriptions.innerHTML = Array.from(
      new Set(
        roleFiles[role]
          .filter((entry) => entry.value)
          .map((entry) => entry.value.description),
      ),
    )
      .map((value) => `<option value="${E(value)}"></option>`)
      .join("");
    // 選了檔案就打開抽屜，讓結果看得到
    const drawer = area.closest("details");
    if (drawer && roleFiles[role].length) drawer.open = true;
    area.innerHTML = !roleFiles[role].length
      ? '<p class="muted">還沒有選檔案。選好之後，這裡會列出可以讀取的存檔；空白搜尋會列出全部。</p>'
      : (valid.length
        ? valid
            .map((entry) => {
              const category = L.LocalFiles.categories(entry.value);
              return `<article class="local-file-row"><div><div class="meta">${entry.value.student ? `<span class="badge">學生：${E(entry.value.student)}</span>` : ""}<span class="badge">${E(category.subject)}</span><span class="badge">${E(category.grade)}</span></div><strong>${E(entry.value.title)}</strong><p>${E(entry.value.description)}</p><small>${E(entry.name)} · ${E(new Date(entry.value.saved_at).toLocaleString("zh-TW"))}</small></div><button data-open-local="${roleFiles[role].indexOf(entry)}">${icon("upload")}讀取此檔案</button></article>`;
            })
            .join("")
        : '<p class="muted">沒有符合這段描述的有效存檔。</p>') +
      errors
        .map(
          (entry) =>
            `<div class="error"><strong>${E(entry.name)}</strong>：${E(entry.error)}</div>`,
        )
        .join("");
    area.querySelectorAll("[data-open-local]").forEach(
      (button) =>
        (button.onclick = safe(() => {
          const record =
            roleFiles[role][Number(button.dataset.openLocal)].value;
          if (role === "teacher") {
            startPreview(record.payload.course, null);
            notice("已讀取教師課程存檔，尚未寫入瀏覽器資料。");
          } else openStudentRecord(record);
        })),
    );
    if (role === "student") filterCourseLibrary();
  }
  // 學生存檔依檔案裡的名字放回那位學生；沒有這位學生時詢問是否新增。
  function openStudentRecord(record) {
    if (storageBlocked)
      throw Error(
        "本機資料讀取失敗，請先到資料管理下載原始備份，再還原或清除。",
      );
    const options = {};
    const now = currentStudent();
    if (record.student) {
      const existing = L.Profiles.findByName(state, record.student);
      if (existing) {
        if (
          now &&
          now.id !== existing.id &&
          !confirm(
            `這個存檔是「${existing.name}」的進度，目前是「${now.name}」在學習。讀入後會切換成「${existing.name}」，確定嗎？`,
          )
        ) {
          notice("已取消讀取。");
          return;
        }
        options.studentId = existing.id;
      } else {
        if (Lock.required())
          throw Error(
            `這個存檔是「${record.student}」的進度，但名單上還沒有「${record.student}」。新增孩子需要家長密碼，請家長解鎖後再讀取。`,
          );
        if (
          !confirm(
            `這個存檔是「${record.student}」的進度，目前還沒有這位學生。要新增「${record.student}」、讀入進度並切換成${record.student}嗎？`,
          )
        ) {
          notice("已取消讀取。");
          return;
        }
        options.newStudentName = record.student;
      }
    } else {
      const st = currentStudent();
      if (!st)
        throw Error(
          "這是舊版存檔，沒有記錄學生名字。請先在上方點選要讀入進度的學生。",
        );
      if (
        !confirm(`這是舊版存檔，沒有記錄學生名字。要把進度讀進「${st.name}」嗎？`)
      ) {
        notice("已取消讀取。");
        return;
      }
      options.studentId = st.id;
    }
    let imported;
    const done = (r) => r.state.progress[r.studentId][r.courseId].completed.length;
    try {
      imported = L.LocalFiles.importStudent(state, record, options);
    } catch (error) {
      if (error.code !== "TITLE_CONFLICT") throw error;
      // 先試算套用到書架版本後剩幾節，再請使用者決定。
      options.resolveConflict = "migrate";
      imported = L.LocalFiles.importStudent(state, record, options);
      const inFile = record.payload.progress.completed.length,
        after = done(imported);
      if (
        !confirm(
          error.message +
            `\n\n要把這份進度套用到書架上的版本嗎？存檔裡完成 ${inFile} 節，套用後會是 ${after} 節${after < inFile ? "（有些概念在書架上的版本裡不同，完成紀錄無法沿用）" : ""}。改過答案的練習會依新答案重新核對。`,
        )
      ) {
        notice("已取消讀取，書架上的課程和進度都沒有變更。");
        return;
      }
    }
    if (Lock.required() && imported.state.courses.length > state.courses.length)
      throw Error(
        "這個存檔裡的課程還不在書架上。放上新的課程需要家長密碼，請家長解鎖後再讀取。",
      );
    const who = imported.state.students.find(
      (st) => st.id === imported.studentId,
    ).name;
    const after = done(imported);
    if (
      imported.replaced &&
      !confirm(
        `「${who}」在這門課目前完成 ${imported.replaced.completed} 節；讀入這個存檔（${new Date(record.saved_at).toLocaleString("zh-TW")}）後會是 ${after} 節。${after < imported.replaced.completed ? "完成的節數會變少。" : ""}確定以存檔取代目前進度？`,
      )
    ) {
      notice("已取消讀取，瀏覽器中的學生進度未變更。");
      return;
    }
    try {
      commit(imported.state);
    } catch (error) {
      if (error.code !== "STALE") throw error;
      syncFromStorage();
      throw Error(
        "資料剛在另一個分頁被更新，這裡已換成最新內容，請再讀取一次存檔。",
      );
    }
    notice(
      imported.migrated
        ? `已把「${who}」的進度套用到書架上的最新版本。`
        : imported.replaced
          ? `已從學生存檔更新「${who}」的學習進度。`
          : `已讀入「${who}」的課程與學習進度。`,
    );
    if (L.Router.current() === "student") library();
    else L.Router.go("student");
  }
  function filterCourseLibrary() {
    const cards = main.querySelectorAll("[data-course-card]");
    if (!cards.length) return;
    const subject = $("#student-file-subject")?.value || "";
    const grade = $("#student-file-grade")?.value || "";
    let visible = 0;
    cards.forEach((card) => {
      const shown =
        (!subject || card.dataset.subject === subject) &&
        (!grade || card.dataset.grade === grade);
      card.hidden = !shown;
      if (shown) visible += 1;
    });
    const empty = $("#course-library-empty");
    if (empty) empty.hidden = visible > 0;
  }
  function bindLocalFiles(role) {
    const input = $("#" + role + "-file-input");
    input.onchange = safe(async () => {
      await readLocalFiles(role, input.files);
      input.value = "";
    });
    button(role + "-search", () => renderLocalFileResults(role));
    $("#" + role + "-file-query").oninput = () => renderLocalFileResults(role);
    $("#" + role + "-file-subject").onchange = () =>
      renderLocalFileResults(role);
    $("#" + role + "-file-grade").onchange = () => renderLocalFileResults(role);
    const folder = $("#" + role + "-choose-folder");
    renderLocalFileResults(role);
    if (!window.showDirectoryPicker) {
      folder.disabled = true;
      folder.textContent = "此瀏覽器不支援資料夾選取";
      return;
    }
    folder.onclick = safe(async () => {
      let files;
      try {
        const handle = await window.showDirectoryPicker({ mode: "read" });
        files = [];
        for await (const entry of handle.values()) {
          if (entry.kind === "file" && /\.json$/i.test(entry.name))
            files.push(await entry.getFile());
        }
      } catch (error) {
        if (error && error.name === "AbortError")
          throw Error("已取消選取資料夾。");
        throw Error("無法讀取資料夾，請確認權限：" + error.message);
      }
      if (!files.length) throw Error("所選資料夾沒有 JSON 存檔。");
      await readLocalFiles(role, files);
    });
  }
  function advanced(value) {
    return L.CourseReport.render(value);
  }
  // 單字本的錯誤訊息本身就是中文說明，不經過課程欄位名稱的轉換。
  function vocabIssues(errors) {
    const list = Array.from(
      new Set(
        errors.map((m) =>
          /^無法讀取(單字本|回答)：|找不到可讀取/.test(m)
            ? "讀不懂這份回答的格式（可能沒有貼完整，或複製時多了符號）。"
            : m,
        ),
      ),
    );
    return `<details open><summary>檢查結果</summary><ul>${list
      .slice(0, 30)
      .map((m) => `<li>${E(m)}</li>`)
      .join("")}</ul>${list.length > 30 ? `<p class="muted">還有 ${list.length - 30} 項。</p>` : ""}</details>`;
  }
  function issuesFor(req, errors) {
    const kind = req && (req.kind === "repair" ? req.context.targetKind : req.kind);
    return ["vocab", "sentences", "adultSentences", "dailyWords"].includes(kind)
      ? vocabIssues(errors)
      : advanced(errors);
  }
  function exportClassroom(doc) {
    download(
      L.HtmlExport.filename(doc),
      L.HtmlExport.create(doc),
      "text/html;charset=utf-8",
    );
  }
  // ---------- ChatGPT 橋接 ----------
  // 預設：複製貼上交給家長自己的 ChatGPT。家長開啟 API 自動整理時，上方換成「自動整理」，
  // 複製貼上收在下方，隨時可以改用。aiTitle：自動整理時的標題。
  function bridgeHTML(title, paste = true, aiTitle = title) {
    const manual = `<ol class="bridge-steps"><li><strong>複製要交給 ChatGPT 的內容</strong><label for="bridge-prompt" class="visually-hidden">要交給 ChatGPT 的內容</label><textarea id="bridge-prompt" class="prompt" readonly>${E(request?.prompt || "")}</textarea><div class="actions"><button id="copy-prompt">${icon("cards")}複製內容</button><a class="button secondary" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">開啟 ChatGPT ${icon("link")}</a></div></li>${paste ? `<li><strong>把 ChatGPT 的完整回答貼回來</strong><label for="bridge-response">把 ChatGPT 的完整回答貼在這裡</label><textarea id="bridge-response" placeholder="整段貼上即可，前後多出的說明文字或程式碼框都沒關係"></textarea><div class="actions"><button id="parse-response">${icon("check")}確認回答</button></div></li>` : ""}</ol>`;
    const result = '<div id="bridge-result" aria-live="polite"></div>';
    const head = (t) => (t ? `<h3>${t}</h3>` : "");
    if (!request || !AI.enabledFor(request))
      return `<div class="bridge">${head(title)}${manual}${result}</div>`;
    return `<div class="bridge">${head(aiTitle)}${aiPanelHTML()}${result}<details class="manual-bridge"><summary>改用複製貼上（交給你自己的 ChatGPT）</summary>${manual}</details></div>`;
  }
  // ---------- AI 自動整理 ----------
  const askName = (kind) => (AI.enabledFor(kind) ? "AI" : "ChatGPT");
  const isKidKind = (req) => AI.KID_KINDS.includes(AI.kindOf(req));
  // 每日新字的造句批改（小孩或大人的句子）：說明和結果都和孩子的回饋一樣簡短
  const isSentenceKind = (req) => ["sentences", "adultSentences"].includes(AI.kindOf(req));
  function abortAI() {
    if (aiRun) aiRun.controller.abort();
    aiRun = null;
  }
  // 正在等 AI 回答時，不重複送出（避免連按多送、多用額度）
  function aiBusy() {
    if (!aiRun) return false;
    notice("AI 正在處理上一個要求，請等它完成，或按「取消」。");
    return true;
  }
  function aiPanelText() {
    const p = AI.status().provider;
    const n = (request.files || []).length;
    if (isSentenceKind(request))
      return request.context && request.context.items && request.context.items.length === 1
        ? `會把這一句送到 ${E(p.name)} 批改，通常幾秒鐘就好。`
        : `會把你寫的句子送到 ${E(p.name)}，請它一句一句批改。`;
    if (AI.kindOf(request) === "dailyWords")
      return request.context && request.context.existing && request.context.existing.length
        ? `會把領域名稱和已經有的字送到 ${E(p.name)}，請它整理新的字，通常要 10 秒到 1 分鐘。`
        : `會把領域名稱和說明送到 ${E(p.name)}，請它準備這個領域的字，通常要 10 秒到 1 分鐘。`;
    return isKidKind(request)
      ? `會把你寫的內容送到 ${E(p.name)}，請它給你回饋。`
      : `會把${n ? `教材文字和 ${n} 張照片（縮小後）` : "教材內容"}直接送到 ${E(p.name)} 整理，通常要 10 秒到 2 分鐘，教材多時會更久。`;
  }
  function aiPanelHTML() {
    const p = AI.status().provider;
    const label = isSentenceKind(request)
      ? "請 AI 批改"
      : isKidKind(request)
        ? "請 AI 小老師看看"
        : `用 ${E(p.short)} 自動整理`;
    // 等待的秒數不放在朗讀區，螢幕閱讀器只念出進行到哪一步
    return `<div class="ai-run"><p>${aiPanelText()}</p><div class="actions"><button id="ai-run">${icon("sparkle")}${label}</button><button id="ai-cancel" type="button" class="quiet" hidden>取消</button></div><p class="ai-status" id="ai-status-line"><span id="ai-status" role="status"></span><span id="ai-seconds" aria-hidden="true"></span></p></div>`;
  }
  // 孩子看到的說明：用孩子聽得懂的話，家長需要的細節收在「技術細節」
  const KID_ERRORS = {
    quota: "AI 現在的使用次數用完了，請等一下再試。",
    busy: "AI 現在很忙，請等一下再試。",
    timeout: "AI 太久沒有回答，已經停止了。請再按一次。",
    truncated: "AI 的回答不完整，請再按一次。",
    empty: "AI 沒有給出回答，請再按一次。",
    blocked: "AI 沒辦法回答這段內容，請換個說法再試。",
    network: "連不上 AI，請確認網路。",
    offline: "這台裝置現在沒有連上網路。",
    cancel: "已取消。",
  };
  function aiErrorHTML(err, kid) {
    const toSettings = ["off", "nokey", "key", "permission", "billing", "model"].includes(err.code) && !kid;
    const text = kid ? KID_ERRORS[err.code] || "AI 的設定需要家長檢查一下。" : err.message;
    return `<div class="error">${E(text)}${toSettings ? ' <a href="#ai">到 AI 自動整理設定 →</a>' : ""}${kid ? `<br>也可以先${request && isSentenceKind(request) ? "自己檢查" : "用自評"}，或請家長幫忙看看。` : ""}${aiDetailHTML(kid ? { detail: err.message + (err.detail ? "｜" + err.detail : "") } : err)}</div>`;
  }
  // 把目前準備好的內容交給 AI；回答一樣要通過格式檢查，不完整時自動請 AI 修正一次。
  async function runAI(callback) {
    const runButton = $("#ai-run");
    if (!request || !runButton) return;
    const kid = isKidKind(request);
    if (!kid) parentOnly();
    // 依畫面上最新的教材、照片或孩子的回答重新準備（例如改了說明或加了照片後再按一次）
    if (typeof request.refresh === "function") {
      request = request.refresh();
      const promptBox = $("#bridge-prompt");
      if (promptBox) promptBox.value = request.prompt;
      const note = runButton.closest(".ai-run").querySelector("p");
      if (note) note.innerHTML = aiPanelText();
    }
    const req = request;
    const bridge = runButton.closest(".bridge"),
      status = $("#ai-status"),
      seconds = $("#ai-seconds"),
      cancel = $("#ai-cancel"),
      result = $("#bridge-result");
    if (!AI.enabledFor(req)) {
      // 在另一個分頁關掉了自動整理
      result.innerHTML = aiErrorHTML({ message: AI.message("off"), code: "off" }, kid);
      const manual = bridge.querySelector(".manual-bridge");
      if (manual) manual.open = true;
      return;
    }
    abortAI();
    const controller = new AbortController();
    aiRun = { controller };
    const visible = () => request === req && document.body.contains(bridge);
    const current = () => visible() && !controller.signal.aborted;
    let userCancelled = false,
      failed = false;
    runButton.disabled = true;
    cancel.hidden = false;
    cancel.onclick = () => {
      userCancelled = true;
      controller.abort();
    };
    result.innerHTML = "";
    if (!kid && $("#course-preview")) invalidateCoursePreview();
    const started = Date.now();
    let lastTouch = started;
    const phase = (text) => (status.textContent = text + "……");
    const tick = () => {
      seconds.textContent = `（${Math.round((Date.now() - started) / 1000)} 秒）`;
      // 家長等 AI 整理時也算在操作中：不會因為 10 分鐘沒碰畫面而上鎖、中斷整理
      if (!kid && Date.now() - lastTouch > 30000) {
        lastTouch = Date.now();
        Lock.touch();
      }
    };
    phase(isSentenceKind(req) ? "AI 正在看你寫的句子" : kid ? "AI 正在看你寫的內容" : "正在交給 AI");
    tick();
    const ticker = setInterval(tick, 1000);
    let value = null;
    try {
      const first = await AI.run(req, req.files || [], {
        signal: controller.signal,
        onStatus: phase,
      });
      if (!current()) return;
      let parsed = L.ManualChatGPTAdapter.parse(req, first.text);
      if (!parsed.ok) {
        phase("回答的格式不完整，正在請 AI 修正");
        const fix = L.PromptEngine.repair(first.text, parsed.errors, req);
        const second = await AI.run(fix, [], { signal: controller.signal });
        if (!current()) return;
        parsed = L.ManualChatGPTAdapter.parse(req, second.text);
        if (!parsed.ok) {
          failed = true;
          result.innerHTML = kid
            ? `<div class="error">AI 的回答不完整，請再按一次，或先${isSentenceKind(req) ? "自己檢查" : "用自評"}。</div>`
            : '<div class="error">AI 的回答格式還是不完整。可以再按一次，或展開下方的「改用複製貼上」，把修正內容交給 ChatGPT。</div>' +
              issuesFor(req, parsed.errors);
          $("#bridge-prompt").value = L.PromptEngine.repair(second.text, parsed.errors, req).prompt;
          return;
        }
      }
      value = parsed.value;
    } catch (err) {
      if (!err || !err.ai) throw err;
      if (err.code === "cancel") {
        // 只有按了「取消」才說明；換成複製貼上的結果、換頁等情況不必多說
        if (userCancelled && visible()) result.innerHTML = '<p class="tip">已取消。</p>';
        return;
      }
      if (current()) {
        failed = true;
        result.innerHTML = aiErrorHTML(err, kid);
      }
      return;
    } finally {
      clearInterval(ticker);
      if (aiRun && aiRun.controller === controller) aiRun = null;
      if (document.body.contains(runButton)) {
        runButton.disabled = false;
        cancel.hidden = true;
        status.textContent = "";
        seconds.textContent = "";
        if (failed) runButton.textContent = "再試一次";
      }
    }
    if (!value || !visible() || controller.signal.aborted) return;
    result.innerHTML =
      kid || isSentenceKind(req)
        ? ""
        : '<div class="success">AI 整理好了，也通過了格式檢查，請查看下方結果。</div>';
    callback(value, req);
  }
  function invalidateCoursePreview() {
    validated = null;
    const preview = $("#course-preview");
    if (preview) preview.innerHTML = "";
  }
  // 貼回的回答沒通過檢查時，告訴家長是哪一種情況：沒貼完整（結尾不見了）、讀不懂格式，或內容要修正。
  // 括號是否成對只看字串外面的部分，所以內容裡的括號不會干擾判斷。
  function replyCut(raw) {
    const t = String(raw).replace(/```\s*$/, "").trim();
    const start = t.indexOf("{");
    if (start < 0) return false;
    let depth = 0,
      inString = false,
      escaped = false;
    for (let i = start; i < t.length; i++) {
      const c = t[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (c === "\\") escaped = true;
        else if (c === '"') inString = false;
      } else if (c === '"') inString = true;
      else if (c === "{" || c === "[") depth++;
      else if (c === "}" || c === "]") depth--;
    }
    return depth > 0 || inString;
  }
  function replyProblem(raw, errors) {
    const unreadable = errors.some((m) => /^無法讀取|找不到可讀取/.test(m));
    if (!unreadable)
      return "回答還有幾個地方要修正（列在下面）。請複製上方的修正內容交給 ChatGPT，再貼回它的新回答。";
    if (replyCut(raw))
      return "回答沒有完整貼上，結尾不見了。請確認 ChatGPT 已經回答完，再把整段回答重新貼上；素材很多時，可以分成兩次整理。";
    return "讀不懂這份回答的格式。請把 ChatGPT 的回答重新完整貼上；回答在程式碼框裡時，按框右上角的「複製」最不容易出錯。也可以把上方的修正內容交給 ChatGPT，再貼回它的新回答。";
  }
  // auto：家長或孩子剛按下「交給 AI」，開啟自動整理時直接開始，不用再按一次。
  function bindBridge(callback, auto = false) {
    const responseField = $("#bridge-response");
    if (responseField)
      responseField.addEventListener("input", () => {
        if ($("#course-preview")) invalidateCoursePreview();
        $("#bridge-result").innerHTML = "";
      });
    button("copy-prompt", async () => {
      try {
        await navigator.clipboard.writeText($("#bridge-prompt").value);
        notice("已複製，可貼到你的 ChatGPT。");
      } catch (_) {
        $("#bridge-prompt").focus();
        $("#bridge-prompt").select();
        notice("請按 Ctrl+C 或 ⌘C 複製已選取的內容。");
      }
    });
    button("parse-response", () => {
      const raw = $("#bridge-response").value,
        result = L.ManualChatGPTAdapter.parse(request, raw);
      if (!result.ok) {
        if ($("#course-preview")) invalidateCoursePreview();
        $("#bridge-result").innerHTML =
          `<div class="error">${E(replyProblem(raw, result.errors))}</div>` +
          issuesFor(request, result.errors);
        const repair = L.PromptEngine.repair(raw, result.errors, request);
        $("#bridge-prompt").value = repair.prompt;
        return;
      }
      // 用複製貼上完成了：停掉還在等的自動整理，晚到的回答不會蓋掉這裡的結果
      abortAI();
      $("#bridge-result").innerHTML =
        '<div class="success">回答已通過檢查，請查看下方結果。</div>';
      $("#bridge-prompt").value = request.prompt;
      callback(result.value, request);
    });
    if ($("#ai-run")) {
      button("ai-run", () => runAI(callback));
      if (auto) safe(() => runAI(callback))();
    }
  }
  // ---------- 今天（首頁） ----------
  const WEEKDAY = ["日", "一", "二", "三", "四", "五", "六"];
  function weekHTML(days) {
    return `<ul class="week" aria-label="最近 7 天">${days.map((d) => `<li class="${[d.on ? "on" : "", d.today ? "today" : ""].join(" ").trim()}" aria-label="${d.date.getMonth() + 1}月${d.date.getDate()}日${d.on ? "，有學習" : ""}"><i></i>${d.today ? "今" : WEEKDAY[d.date.getDay()]}</li>`).join("")}</ul>`;
  }
  // 今天頁「這週的學習」：每天下面加上那天蓋的章（小圓點：紅＝新字、藍＝單字、綠＝課程）
  function weekStampsHTML(days, sid) {
    const rec = state.stamps && state.stamps[sid] && state.stamps[sid].days ? state.stamps[sid].days : {};
    const NAME = L.Stamps ? L.Stamps.NAME : {};
    return `<ul class="week week-stamps" aria-label="最近 7 天">${days
      .map((d) => {
        const k = L.Profiles.dayKey(d.date);
        const types = Object.prototype.hasOwnProperty.call(rec, k) && Array.isArray(rec[k]) ? rec[k] : [];
        const label = `${d.date.getMonth() + 1}月${d.date.getDate()}日${d.on ? "，有學習" : ""}${types.length ? `，蓋了${types.map((t) => NAME[t]).join("、")}的章` : ""}`;
        return `<li class="${[d.on ? "on" : "", d.today ? "today" : ""].join(" ").trim()}" aria-label="${label}"><i></i>${d.today ? "今" : WEEKDAY[d.date.getDay()]}<span class="wk-stamps" aria-hidden="true">${types.map((t) => `<b class="wk-dot wd-${t}"></b>`).join("")}</span></li>`;
      })
      .join("")}</ul>`;
  }
  // 連續學習幾天（今天或昨天為止）
  function streakOf(days) {
    let n = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].on) n++;
      else if (days[i].today) continue;
      else break;
    }
    return n;
  }
  // 說明太長時只留前面一段
  function clipText(text, n) {
    const chars = Array.from(String(text || "").replace(/\s+/g, " ").trim());
    return chars.length > n ? chars.slice(0, n).join("") + "……" : chars.join("");
  }
  // 今天：一張「今天的計畫」。做完的打勾，現在要做的最醒目，晚上新的概念留到明天。
  function home() {
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    if (totOn(st)) return totPage("");
    const now = new Date();
    const hour = now.getHours();
    // 晚上九點以後「明天再讀」的安排只給小孩；大人照常
    const late = !L.Profiles.isAdult(st) && (hour >= 21 || hour < 5);
    const hello = hour < 5 ? "晚安" : hour < 11 ? "早安" : hour < 18 ? "午安" : "晚安";
    const date = now.toLocaleDateString("zh-TW", { month: "long", day: "numeric", weekday: "long" });
    const map = state.progress[st.id] || {};
    const started = state.courses.filter((c) => map[c.id]);
    const course = started.find((c) => c.id === st.currentCourse) || started[0] || null;
    const sets = vocabSets();
    const o = L.Vocab.overview(state, st.id, now);
    const days = L.Profiles.week(state, st.id, now);
    const daysOn = days.filter((d) => d.on).length;
    const streak = streakOf(days);
    // 今天練過單字了嗎（任何一個字今天有練習紀錄）
    const recs = L.Vocab.records(state, st.id);
    const todayKey = L.Profiles.dayKey(now);
    const wordsToday = Object.keys(recs).some(
      (k) => recs[k] && typeof recs[k].last === "string" && L.Profiles.dayKey(new Date(recs[k].last)) === todayKey,
    );
    // 今天的路（js/today.js）：第一站複習 15 個舊字，第二站學 3 個新的。一大堆到期的字不寫在這裡，每天拿 15 個就好
    const route = todayPlan(st, now),
      rev = route.stops.find((x) => x.id === "review") || null,
      second = route.stops.find((x) => x.id !== "review") || null;
    const bedtime = late && Boolean(rev) && !rev.done;
    // 計畫裡的每一步：state 是 done（做完了）、now（現在做）、next（接著做）、later（明天再做）
    const steps = [];
    let side = "",
      sideWords = "";
    if (rev && !rev.done)
      steps.push({
        state: "now",
        html: (mark, cls) =>
          `<article class="t-card t-words is-${cls}${bedtime ? " is-night" : ""}"><div class="t-body"><p class="t-label">${mark}${icon(bedtime ? "moon" : "cards")}${bedtime ? "睡前複習" : "先複習"}</p><h2>${rev.did ? `再 ${rev.words.length} 個舊字` : `${rev.n} 個舊字`}</h2>${fiveCardsHTML(rev)}<p class="t-sub">${bedtime ? "複習完就去睡，睡著的時候會記得更牢。" : `大約 ${L.Today.minutes(rev.words.length)} 分鐘。忘記了沒關係，明天會再出來一次。`}</p><div class="actions"><button id="today-due" class="${cls === "now" ? "big" : "secondary"}">${bedtime ? "睡前複習" : "開始複習"} ${icon("arrow")}</button></div></div></article>`,
      });
    else if (rev)
      steps.push({
        state: "done",
        html: (mark) =>
          `<article class="t-card t-words is-done"><div class="t-body"><p class="t-label">${mark}${icon("cards")}複習</p><h3>${rev.did >= L.Today.SIZE ? "今天的舊字複習好了" : `${rev.did} 個舊字複習好了`}</h3>${fiveCardsHTML(rev)}</div>${Art.stamp("完成")}</article>`,
      });
    else if (sets.length && !second) {
      const fresh = Math.max(0, o.words - o.practiced);
      sideWords = `<article class="t-card t-side-words"><p class="t-label">${icon("cards")}單字</p><h3>今天沒有要複習的字</h3><p class="t-sub">${fresh ? `還有 ${fresh} 個新字可以學。` : "每個字都練過了，過幾天再複習。"}</p><div class="actions"><a class="button secondary small" href="#vocab">${fresh ? "學新的字" : "去單字練習"} ${icon("arrow")}</a></div></article>`;
    } else
      sideWords = `<article class="t-card t-side-words"><p class="t-label">${icon("cards")}單字</p><h3>還沒有單字本</h3><p class="t-sub">家長拍下課本的單字表，就能整理成單字本，每天練一點。</p><div class="actions"><a class="button secondary small" href="#vocab">看看單字練習</a></div></article>`;
    let next = "",
      finished = null,
      promotedNew = null;
    // 第二站是每日新字或國小教室的時候，正在讀的課放在下面的捷徑（一條路只有兩站，才走得完）
    let aside = null;
    if (course && second && second.id !== "concept") {
      const d = course.document,
        p = map[course.id],
        pending = L.CheckpointEngine.pending(d, p),
        chunk = d.chunks.find((c) => c.id === p.currentChunk) || d.chunks[0];
      if (p.completed.length < d.chunks.length || pending)
        aside = { href: `#learn/${encodeURIComponent(course.id)}`, icon: "book", tone: "sky", title: pending ? "玩概念連連看" : `讀「${chunk.title}」`, detail: `${d.course.title}，學會 ${p.completed.length} / ${d.chunks.length} 個概念` };
    } else if (course) {
      const d = course.document,
        p = map[course.id],
        total = d.chunks.length,
        n = p.completed.length,
        pending = L.CheckpointEngine.pending(d, p),
        done = n === total && !pending,
        chunk = d.chunks.find((c) => c.id === p.currentChunk) || d.chunks[0],
        idx = d.chunks.indexOf(chunk),
        tone = Art.tone(d.course.title + d.course.subject),
        href = `#learn/${encodeURIComponent(course.id)}`;
      if (done) {
        // 整門課完成：今天真正要做的事排在前面（到書架挑下一門課，或認識新的字），完成的課在後面
        finished = d.course.title;
        const newCourses = state.courses.length - started.length;
        const freshSet = sets.find((set) => L.Vocab.setStats(state, st.id, set, now).new > 0);
        if (!steps.some((x) => x.state === "now")) {
          if (newCourses > 0)
            steps.push({
              state: "now",
              html: (mark, cls) =>
                `<article class="t-card t-start is-${cls}"><p class="t-label">${mark}${icon("book")}書架上還有 ${newCourses} 門新課</p><h2>${ph("選下一門課，開始第一個概念")}</h2><p class="t-sub">一次學一個概念：讀懂、試試看，再用自己的話說給別人聽。</p><div class="actions"><a class="button${cls === "now" ? " big" : " secondary"}" href="#student">到書架挑一門 ${icon("arrow")}</a></div></article>`,
            });
          else if (freshSet) {
            promotedNew = freshSet;
            const count = L.Vocab.setStats(state, st.id, freshSet, now).new;
            steps.push({
              state: "now",
              html: (mark, cls) =>
                `<article class="t-card t-words is-${cls}"><div class="t-body"><p class="t-label">${mark}${icon("cards")}認識新的字</p><p class="big-num"><b>${count}</b><span>個新字等你認識</span></p><p class="t-sub">${E(freshSet.document.set.title)}</p><div class="actions"><button id="today-new" class="${cls === "now" ? "big" : "secondary"}">開始學新的字 ${icon("arrow")}</button></div></div><div class="deck" aria-hidden="true"><i></i><i></i><i>Aa</i></div></article>`,
            });
          }
        }
        steps.push({
          state: "done",
          html: (mark) =>
            `<a class="t-card t-course-done tone-${tone}" href="${href}"><div class="t-body"><p class="t-label">${mark}${icon("trophy")}${E(d.course.subject)}</p><h3>「${E(d.course.title)}」每個概念都懂了</h3><p class="t-sub">蓋過的章和自己寫的話，都在完成頁。</p><div class="actions"><span class="button secondary small">看完成頁 ${icon("arrow")}</span></div></div>${Art.stamp("完成")}</a>`,
        });
      }
      else if (late)
        steps.push({
          state: "later",
          html: (mark) =>
            `<article class="t-card t-tomorrow tone-${tone}"><p class="t-label">${mark}${icon("moon")}明天再讀</p><h3>${pending ? "明天玩「概念連連看」" : `明天讀「${E(chunk.title)}」`}</h3><p class="t-sub">${E(d.course.title)} · ${pending ? "把學過的概念連起來" : `第 ${idx + 1} 個概念`}。今天先休息，睡飽了記得更牢。</p><p class="t-later"><a href="${href}">還是想現在讀</a></p></article>`,
        });
      else {
        next = pending ? "概念連連看" : chunk.title;
        const upcoming = pending ? [] : d.chunks.slice(idx + 1, idx + 3);
        steps.push({
          state: "now",
          html: (mark, cls) =>
            `<a class="t-card t-continue tone-${tone} is-${cls}" href="${href}"><p class="t-label">${mark}${icon(pending ? "map" : "book")}${pending ? "概念連連看等你完成" : cls === "next" ? "再讀新的概念" : n ? "繼續上次的課" : "開始第一個概念"}</p><h2>${ph(E(pending ? "把學過的概念連起來" : chunk.title))}</h2><p class="t-course">${E(d.course.subject)} · ${E(d.course.title)}</p>${pending ? "" : `<p class="t-teaser">${E(chunk.core_concept)}</p>`}<div class="t-now">${Art.ring(n, total, ringLabel(n, total), `完成 ${n} / ${total} 個概念`)}<p><b>${pending ? `把 ${pending.chunks.length} 個概念連起來` : `第 ${idx + 1} 個概念`}</b>${E(modes[p.mode][0])} · 完成 ${n} / ${total}</p></div>${upcoming.length && cls === "now" ? `<p class="t-next">接下來${upcoming.map((c) => `<span>${E(c.title)}</span>`).join("")}</p>` : ""}<div class="actions"><span class="button${cls === "now" ? " big" : " secondary"}">${pending ? "去玩概念連連看" : "繼續學習"} ${icon("arrow")}</span></div></a>`,
        });
      }
    } else if (state.courses.length && second) aside = { href: "#student", icon: "book", tone: "sky", title: "到書架挑一門課", detail: `有 ${state.courses.length} 門課，一次讀一個概念` };
    else if (state.courses.length)
      steps.push({
        state: late ? "later" : "now",
        html: (mark, cls) =>
          `<article class="t-card t-start is-${cls}"><p class="t-label">${mark}${icon("book")}書架上有 ${state.courses.length} 門課</p><h2>${ph(late ? "明天選一門課，開始第一個概念" : "選一門課，開始第一個概念")}</h2><p class="t-sub">一次學一個概念：讀懂、試試看，再用自己的話說給別人聽。</p><div class="actions"><a class="button${cls === "now" ? " big" : " secondary"}" href="#student">到書架挑一門 ${icon("arrow")}</a></div></article>`,
      });
    else
      side =
        `<article class="t-card t-side-words"><p class="t-label">${icon("book")}書架</p><h3>書架還是空的</h3><p class="t-sub">請家長到家長專區，把課本或講義整理成課程，或先載入示範課程。</p><div class="actions"><a class="button secondary small" href="#parent">${Lock.required() ? icon("lock") : ""}到家長專區</a></div></article>` +
        side;
    side += promotedNew ? "" : sideWords;
    // 捷徑：放著聽、再念念看、我的筆記、還比較遠的段考（一排小捷徑，不是一張張大卡片）
    const shortcuts = [];
    if (L.Listen && L.Daily.learner(state, st.id)) {
      const n = L.Listen.items(state, st.id, "daily-recent", now).length;
      if (n) shortcuts.push({ href: "#listen/daily-recent", icon: "headphones", tone: "sky", title: "放著聽", detail: `最近學的 ${n} 個字，坐車、睡前都能聽` });
    }
    // 動腦遊樂場：讀書之餘放鬆（今天還沒玩到 15 分鐘時才放）
    if (L.Brain && L.Brain.todaySec(state, st.id, now) < L.Brain.REST_SEC)
      shortcuts.push({ href: "#brain", icon: "brain", tone: "plum", title: "動腦一下", detail: "讀書累了？玩幾題邏輯遊戲放鬆一下" });
    const sayList = L.SpeakLog && shadowReady() ? L.SpeakLog.tricky(state, st.id, 8) : [];
    if (sayList.length)
      shortcuts.push({
        href: "#say",
        icon: "mic",
        tone: "coral",
        title: "再念念看",
        detail: `${sayList.length} 個字還沒念清楚：<span lang="en">${sayList.slice(0, 3).map((x) => E(x.word)).join("、")}${sayList.length > 3 ? "…" : ""}</span>`,
        raw: true,
      });
    // 每日新字：設定好了就放進今天的計畫（在課程之後）；還沒設定時放一張介紹卡
    const daily = dailyTodayStep(st, now, late);
    if (daily.step) steps.push(daily.step);
    if (daily.side) side += daily.side;
    // 段考：兩週內放進今天的計畫（三天內排在最前面）；還比較遠或沒填日期的放在捷徑
    const exam = L.Exam ? L.Exam.next(state, st.id, now) : null;
    const examDays = exam ? L.Exam.daysLeft(exam, now) : null;
    let examLine = "",
      examTodo = 0,
      examTotals = null;
    if (exam) {
      const esc = L.Exam.scope(state, st.id, exam);
      examTotals = esc.totals;
      examLine = examStatsLine(esc.totals);
      // 今天複習：照剩下的天數排的概念（段考複習頁的「今天複習」）
      const pl = L.Exam.plan(esc, exam, now);
      const todo = pl && pl.days !== 0 ? pl.todo : [];
      examTodo = todo.length;
      const doneToday = Boolean(pl) && pl.days !== 0 && !todo.length && pl.today.length > 0;
      const todayLine = todo.length ? `今天讀 ${todo.length} 個重點：${todo.slice(0, 2).map((x) => `「${E(x.title)}」`).join("")}${todo.length > 2 ? "…" : ""}` : "";
      const when = L.Exam.countdown(exam, now);
      if (examDays !== null && examDays <= 14) {
        const rest = late && examDays > 1;
        const step =
          doneToday && !rest
            ? {
                state: "done",
                html: (mark) =>
                  `<a class="t-card t-exam is-done" href="${examHref(exam.id)}"><div class="t-body"><p class="t-label">${mark}${icon("calendar")}段考複習</p><h3>今天的 ${pl.today.length} 個重點讀完了</h3><p class="t-sub">${E(exam.title)}・${E(when)}${examLine ? `・${examLine}` : ""}</p></div>${Art.stamp("完成")}</a>`,
              }
            : {
                state: rest ? "later" : "now",
                html: (mark, cls) =>
                  `<article class="t-card t-exam is-${cls}${examDays <= 3 ? " is-soon" : ""}"><p class="t-label">${mark}${icon("calendar")}段考複習</p><h2>${ph(`${E(exam.title)}・${E(when)}`)}</h2><p class="t-sub">${rest ? "今天先休息，明天再複習。" : todayLine || examLine || "重點整理再看一遍，考試更有把握。"}</p><div class="actions"><a class="button${cls === "now" ? " big" : " secondary"}" href="${examHref(exam.id)}">${examDays === 0 ? "考前看一眼重點" : "去複習"} ${icon("arrow")}</a></div></article>`,
              };
        const firstNow = steps.findIndex((x) => x.state === "now");
        const firstOpen = steps.findIndex((x) => x.state !== "done");
        if (step.state === "done") steps.splice(firstOpen < 0 ? steps.length : firstOpen, 0, step);
        else if (firstNow < 0 || rest) steps.push(step);
        else steps.splice(examDays <= 3 ? firstNow : firstNow + 1, 0, step);
      } else
        shortcuts.unshift({ href: examHref(exam.id), icon: "calendar", tone: "coral", title: `段考複習・${E(when)}`, detail: E(examLine || exam.title), raw: true });
    }
    // 學校教材：寫了考試日期就放進今天的計畫（一個星期內排在最前面）
    const bag = L.Bag ? bagToday(st, now, late) : {};
    if (bag.step) {
      const open = steps.findIndex((x) => x.state !== "done"), first = steps.findIndex((x) => x.state === "now");
      if (bag.step.state === "done") steps.splice(open < 0 ? steps.length : open, 0, bag.step);
      else if (bag.step.state === "later" || first < 0) steps.push(bag.step);
      else steps.splice(bag.left <= 7 ? first : first + 1, 0, bag.step);
    } else if (bag.short) shortcuts.unshift(bag.short);
    // 我的筆記：上次用自己的話說的那一句
    const voice = latestVoice(st);
    if (voice)
      shortcuts.push({
        href: voice.cid ? `#learn/${encodeURIComponent(voice.cid)}` : "#student",
        icon: "chat",
        tone: "teal",
        title: `我的筆記：「${E(voice.title)}」`,
        detail: E(clipText(voice.text, 40)),
        raw: true,
      });
    if (aside && !late) shortcuts.push(aside);
    // 國小教室和寫字是內建的，不用先備課：沒有設定每日新字的孩子，這就是第二站；其他時候放在捷徑
    const school = late ? null : schoolToday(st, now);
    if (school) {
      const u = school.unit;
      const about = u ? `${GRADE_NAME[u.g]}${L.Units.SUBJECTS[u.s].name}，大約十分鐘${school.again ? "，這次的題目換過了" : ""}` : "";
      const more = [];
      if (second && second.id === "unit" && second.done) {
        const got = school.today;
        steps.push({
          state: "done",
          html: (mark) =>
            `<a class="t-card t-unit${got ? ` un-is-${got.s}` : ""} is-done" href="${got ? `#unit/${got.id}` : "#unit"}"><div class="t-body"><p class="t-label">${mark}${icon("blocks")}國小教室</p><h3>${got ? `「${E(got.t)}」讀完了` : "今天的單元讀完了"}</h3><p class="t-sub">明天再讀下一個。</p></div>${Art.stamp("完成")}</a>`,
        });
        if (u) more.push({ href: `#unit/${u.id}`, icon: "blocks", tone: "leaf", title: `讀「${u.t}」`, detail: about });
      } else if (u && !school.read && (second && second.id === "unit"))
        steps.push({
          state: "now",
          html: (mark, cls) =>
            `<article class="t-card t-unit un-is-${u.s} is-${cls}"><p class="t-label">${mark}${icon("blocks")}國小教室</p><h2>${E(u.q)}</h2><p class="t-sub">${about}</p><div class="actions"><a class="button big" href="#unit/${u.id}">讀「${E(u.t)}」 ${icon("arrow")}</a><a class="button secondary" href="#unit">看功課表</a></div></article>`,
        });
      else if (u) more.push({ href: `#unit/${u.id}`, icon: "blocks", tone: "leaf", title: `讀「${u.t}」`, detail: about });
      else if (!school.grade) more.push({ href: "#unit", icon: "blocks", tone: "leaf", title: "國小教室", detail: "選年級，讀國語、自然、社會" });
      if (school.due) more.unshift({ href: "#unit/daily", icon: "blocks", tone: "leaf", title: `再考 ${school.due} 題`, detail: "在國小教室答錯過的，今天再試一次" });
      if (school.write && school.write.chars.length && !school.write.done)
        more.push({ href: "#write/today", icon: "pencil", tone: "coral", title: `寫 ${school.write.chars.length} 個字`, detail: school.write.chars.join("、") });
      shortcuts.unshift(...more);
    }
    // 同時有兩件「現在做」時，第一件是現在、第二件是接著做
    let seenNow = false;
    for (const step of steps)
      if (step.state === "now") {
        if (seenNow) step.state = "next";
        seenNow = true;
      }
    const MARK = { done: icon("check"), later: icon("moon") };
    const plan = steps
      .map((step, i) => {
        const m = MARK[step.state] || String(i + 1),
          html = step.html(`<span class="t-step" aria-hidden="true">${m}</span>`, step.state),
          kind = (html.match(/class="t-card (t-[a-z-]+)/) || [])[1];
        const pic = step.state === "done" || kind === "t-words" ? "" : kind === "t-unit" && L.TownUI && L.TownUI.thing ? L.TownUI.thing(townDeps(st), school.unit.id) : STEP_PIC[kind] && L.KidPics ? L.KidPics.svg(STEP_PIC[kind], { ink: 1.5 }) : "";
        return `<li class="plan-step is-${step.state}${pic ? " has-pic" : ""}"><span class="plan-mark" aria-hidden="true">${m}</span>${html}${pic ? `<span class="plan-pic" aria-hidden="true">${pic}</span>` : ""}</li>`;
      })
      .join("");
    // 集章本併進「這週的學習」：每天蓋了哪幾種章、這週和這個月幾個章、離獎勵還差幾個
    let stampLine = "";
    if (L.Stamps) {
      const weekCount = L.Stamps.count(state, st.id, days.map((d) => L.Profiles.dayKey(d.date)));
      const month = L.Stamps.monthCount(state, st.id, now);
      const goal = !L.Profiles.isAdult(st) && state.stamps && state.stamps[st.id] && state.stamps[st.id].goal;
      const pct = goal ? Math.min(100, (goal.got / goal.n) * 100).toFixed(1) : 0;
      stampLine = `<a class="t-week-stamps" href="#stamps"><span class="tws-head">${icon("trophy")}<b>集章本</b><span class="tws-count">這週 ${weekCount} 個章・這個月 ${month} 個</span>${icon("next")}</span>${
        goal
          ? `<span class="tws-goal${goal.got >= goal.n ? " is-reached" : ""}"><span class="tws-bar" aria-hidden="true"><span style="--value:${pct}%"></span></span><small>${goal.got >= goal.n ? `集滿了！請家長兌換「${E(goal.prize)}」` : `還差 ${goal.n - goal.got} 個換「${E(goal.prize)}」`}</small></span>`
          : ""
      }</a>`;
    }
    const week = `<article class="t-card t-week"><p class="t-label">${icon("calendar")}這週的學習</p>${L.Stamps ? weekStampsHTML(days, st.id) : weekHTML(days)}<p class="t-sub">${streak >= 2 ? `已經連續 ${streak} 天，繼續保持！` : daysOn ? `最近 7 天學了 ${daysOn} 天。` : "今天來學一點吧！"}</p>${stampLine}</article>`;
    // 手機的頭圖放不下第二塊牌子：走進小鎮變成最後一張票（css 的 only-phone）
    const townTicket = L.TownUI && L.KidPics && !L.Profiles.isAdult(st) ? `<a class="t-ticket only-phone" href="#town" style="--c:#f7dc8c">${L.KidPics.svg("house")}<span><b>走進小鎮</b><small>學會的東西都在街上，點一點有題目</small></span></a>` : "";
    const shortcutsHTML = shortcuts.length || townTicket
      ? `<nav class="t-tickets" data-n="${shortcuts.length}" aria-label="其他可以做的事">${shortcuts
          .map((x) => {
            const [pic, tint] = ticketLook(x.href);
            return `<a class="t-ticket" href="${x.href}" style="--c:${tint}">${L.KidPics ? L.KidPics.svg(pic) : icon(x.icon)}<span><b>${x.raw ? x.title : E(x.title)}</b><small>${x.raw ? x.detail : E(x.detail)}</small></span></a>`;
          })
          .join("")}${townTicket}</nav>`
      : "";
    const nextText = next === "概念連連看" ? "玩概念連連看" : next ? `讀「${E(next)}」` : "";
    // 段考快到了：今天先做什麼（讀幾個重點、練錯過的題目、還沒熟的字）
    const examLead = () => {
      if (examDays === 0) return `今天就是「${E(exam.title)}」，考前看一眼重點就好，加油！`;
      const read = examTodo ? `讀 ${examTodo} 個重點` : "";
      const what = [examTotals.wrong ? "錯過的題目" : "", examTotals.weak ? "還沒熟的字" : ""].filter(Boolean).join("和");
      const practice = what ? `把${what}練一練` : "";
      const todo = read && practice ? `${read}，再${practice}` : read || practice;
      return `「${E(exam.title)}」${E(L.Exam.countdown(exam, now))}，${todo ? `今天先${todo}。` : "重點整理再看一遍就好。"}`;
    };
    const lead = exam && examDays !== null && examDays <= 3 && !late
      ? examLead()
      : bedtime
      ? `睡前複習 ${rev.words.length} 個字就好，新的明天再學吧。`
      : late
        ? "今天辛苦了，早點休息，明天見！"
        : route.done
          ? `今天的路走完了！<span class="one-go">想做什麼都可以。</span>`
          : route.stops.length && !(second && second.id === "concept")
            ? todayLead(route)
            : rev && !rev.done && next
              ? `先複習 ${rev.words.length} 個舊字，<span class="one-go">再${nextText}吧。</span>`
              : rev && next
                ? `舊字複習好了！<span class="one-go">接著${nextText}吧。</span>`
                : next
                  ? `接著${nextText}吧。`
                  : rev && !rev.done
                    ? `今天先複習 ${rev.words.length} 個舊字。`
                    : finished
                      ? `「${E(finished)}」整門課完成了！${promotedNew ? "今天來認識新的字吧。" : state.courses.length > started.length ? "到書架挑下一門課吧。" : "可以回頭複習，說給家人聽。"}`
                      : "今天想學什麼呢？";
    // 計畫有幾站，右邊就放幾張卡（一樣高）；其他的排在下面
    const cards = [L.PalUI && L.PalUI.card && !L.Profiles.isAdult(st) ? L.PalUI.card(palDeps(st)) : "", ...pairCards(st), week, side].filter(Boolean),
      beside = Math.min(steps.length, 3);
    const helloHTML = `<p class="today-date">${E(date)}</p><h1 class="display greet">${hello}，<span class="who-name">${E(st.name)}${Art.doodle("underline")}</span></h1><p class="lead">${lead}</p>${state.students.length > 1 ? `<p class="switch">不是${E(st.name)}？<button type="button" class="link-btn" data-open-who>換人</button></p>` : ""}`;
    // 整條小鎮就是頭圖（零件沒載入時用原來的色塊）
    const start = !route.stops.length || route.done || (late && !bedtime) ? null : { text: bedtime ? "睡前複習" : route.at || (rev && rev.did) || (second && second.did) ? "繼續今天" : "開始今天", note: bedtime ? `${rev.words.length} 個字` : `大約 ${route.minutes} 分鐘` };
    const town = townHeroHTML(
      st,
      `<p class="today-date">${E(date)}</p><h1 class="display greet">${hello}，<span class="who-name">${E(st.name)}</span></h1>${state.students.length > 1 ? `<button type="button" class="th-who" data-open-who aria-label="不是${E(st.name)}？換人" title="換人">${icon("refresh")}</button>` : ""}<p class="lead">${lead}</p>`,
      start,
    );
    main.innerHTML = `<section class="today-page${late ? " night" : ""}${town ? " has-town" : ""}">${town || `<div class="today-hero"><div class="today-hello">${helloHTML}</div><div class="today-buddy" aria-hidden="true">${Art.mascot(late ? "sleep" : "hello")}</div></div>`}${steps.length ? `<div class="today-layout"><section class="plan" aria-labelledby="plan-title"><h2 class="plan-title" id="plan-title">${late ? "睡前的計畫" : route.done ? "今天走完了" : "今天的路"}</h2><ol class="plan-list">${plan}</ol></section><aside class="today-side" aria-label="我的學習">${cards.slice(0, beside).join("")}</aside></div>` : ""}${totOfferHTML(st)}${shortcutsHTML}${cards.length > beside ? `<section class="today-more" aria-label="${beside ? "還有" : "我的學習"}">${cards.slice(beside).join("")}</section>` : ""}${late ? "" : lookOfferHTML(st)}</section>`;
    button("today-due", () => startMixed(rev.words, { night: bedtime }));
    bindToday(main);
    if (promotedNew) button("today-new", () => startVocab({ mode: "set", setId: promotedNew.id }));
    bindLookOffer(st);
    button("tot-yes", () => setTot(st, true));
    button("tot-no", () => {
      deviceSet(TOT_NO + st.id, "1");
      const box = main.querySelector(".tot-offer");
      if (box) box.remove();
      notice("之後想換，點右上角的名字就可以。");
    });
    button("today-daily", () => startDailyToday());
    // 頭圖和路要量過畫面才畫得準；離開這一頁就收掉
    if (L.TownUI && L.TownUI.live) L.TownUI.live(main);
  }
  // ---------- 備課工作室（家長專區） ----------
  const crumb = () => crumbTo("#parent", "家長專區");
  // 備課與新增單字本的第 2 步標題
  const bridgeHeadHTML = (title, note = "") =>
    `<header><span class="step-no">2</span><div><h2>${title}</h2>${note ? `<p class="muted">${note}</p>` : ""}</div></header>`;
  function teacher() {
    // 開啟 API 自動整理時：按鈕直接交給 AI；圖片的說明也要照實寫（會送出縮小後的圖片）
    const auto = AI.enabledFor("course"),
      who = AI.status().provider;
    main.innerHTML =
      crumb() +
      pageHead(
        "把好教材，變成好理解的課。",
        `準備教材 → 交給 ${auto ? "AI" : "ChatGPT 或其他 AI"} 整理 → 檢查後放上書架。`,
        `${icon("pencil")}備課工作室`,
      ) +
      `<ol class="flow-steps" aria-label="備課的三個步驟"><li>準備教材</li><li>交給 AI 整理</li><li>檢查與儲存</li></ol><div class="studio"><section class="card step-card"><header><span class="step-no">1</span><div><h2>準備你的教材</h2><p class="muted">填好課程資料，貼上課文，或加入課本照片。</p></div></header><div class="fields"><div><label for="title">課程名稱</label><input id="title" placeholder="例如：看見生活中的水循環"></div><div><label for="subject">科目</label><input id="subject" placeholder="例如：自然科學"></div><div><label for="grade">適用年級</label><input id="grade" placeholder="例如：國小五年級"></div><div><label for="default-mode">建議學習方式</label><select id="default-mode"><option value="A">A 故事模式</option><option value="B" selected>B 引導模式</option><option value="C">C 概念模式</option></select></div><div class="wide"><label for="source">貼上教材文字</label><textarea id="source" placeholder="貼上課文、講義或你想教的概念……"></textarea></div></div><div class="dropzone" id="dropzone">${icon("camera")}<p class="dz-title">把教材圖片拖到這裡</p><label for="image-input" class="button secondary">${icon("upload")}選擇圖片</label><input id="image-input" class="visually-hidden" type="file" accept="image/*" multiple><small>${auto ? `按下「用 ${E(who.short)} 整理」時，圖片會依這個順序縮小後送到 ${E(who.name)}。` : "僅在本頁預覽，不辨識圖片文字。請在 ChatGPT 依此順序自行上傳原圖。"}</small></div><div id="images" class="images"></div>${interestsCheckHTML("course-interests")}<div class="actions" style="margin-top:24px"><button id="generate" class="big">${auto ? `${icon("sparkle")}用 ${E(who.short)} 整理成課程 →` : "準備交給 ChatGPT 的內容 →"}</button></div></section><section class="card step-card" id="teacher-bridge">${bridgeHeadHTML(auto ? "交給 AI 整理" : "帶回 ChatGPT 的回答", "先完成上方教材設定，或直接匯入已完成的課程檔。")}<div class="filepick"><label for="course-import" class="button secondary">${icon("upload")}匯入課程檔</label><input type="file" id="course-import" class="visually-hidden" accept=".json,application/json"><small>已經有整理好的課程檔（.json）時，直接匯入。</small></div></section><section id="course-preview"></section>${localFilesHTML("teacher")}</div>`;
    bindLocalFiles("teacher");
    for (const key of ["title", "subject", "grade", "source"])
      $("#" + key).value = teacherDraft[key] || "";
    $("#default-mode").value = teacherDraft.mode || "B";
    for (const id of ["title", "subject", "grade", "source", "default-mode"])
      $("#" + id).oninput = () => captureDraft();
    bindImages();
    $("#course-import").onchange = safe(async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      invalidateCoursePreview();
      try {
        if (f.size > L.Validator.COURSE_MAX_FILE_BYTES)
          throw Error("檔案過大，請使用 6 MB 以下的課程檔。");
        acceptCourse(await f.text());
      } catch (err) {
        notice(err.message, true);
      }
    });
    // 依目前的教材和圖片準備要交給 AI 的內容。自動整理再按一次時也會重新準備，用的是最新的教材。
    const prepareCourse = () => {
      captureDraft();
      if (!teacherDraft.title || !teacherDraft.subject || !teacherDraft.grade)
        throw Error("請先填寫課程名稱、科目與年級。");
      if (!teacherDraft.source.trim() && !images.length)
        throw Error("請先加入文字或圖片教材。");
      // 自動整理時，提示裡只寫「圖片 1、圖片 2」，不送檔名（檔名可能有孩子的名字）
      const named = !AI.enabledFor("course");
      const req = L.ManualChatGPTAdapter.prepare(
        "course",
        {
          title: teacherDraft.title,
          subject: teacherDraft.subject,
          grade: teacherDraft.grade,
          learning_mode: teacherDraft.mode,
          ...(useInterests("#course-interests") ? { interests: L.Profiles.familyInterests(state) } : {}),
        },
        teacherDraft.source,
        images.map((x, i) => (named ? x.file.name : `圖片 ${i + 1}`)),
      );
      // 自動整理時一起送出的圖片（和提示裡的圖片順序相同）
      req.files = images.map((x) => x.file);
      req.refresh = prepareCourse;
      return req;
    };
    button("generate", () => {
      if (aiBusy()) return;
      const next = prepareCourse();
      validated = null;
      $("#course-preview").innerHTML = "";
      request = next;
      const aiNow = AI.enabledFor(request);
      $("#teacher-bridge").innerHTML =
        bridgeHeadHTML(aiNow ? "交給 AI 整理" : "與 ChatGPT 一起整理") +
        bridgeHTML(
          "帶著教材，開啟你的 ChatGPT",
          true,
          `交給 ${E(AI.status().provider.name)} 整理成課程`,
        );
      // 畫面是在自動整理開啟時畫的，按下才直接送出；別的分頁剛開啟時，先讓家長看過說明再按
      bindBridge((doc) => startPreview(doc, null), auto && aiNow);
      $("#teacher-bridge").scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
    if (validated) showPreview(validated);
  }
  function captureDraft() {
    teacherDraft = {
      title: $("#title").value,
      subject: $("#subject").value,
      grade: $("#grade").value,
      source: $("#source").value,
      mode: $("#default-mode").value,
    };
  }
  // 備課工作室與新增單字本各有自己的照片清單。
  const imageList = () =>
    L.Router.current().startsWith("vocab") ? vocabImages : images;
  function bindImages() {
    renderImages();
    $("#image-input").onchange = safe((e) => addImages(e.target.files));
    const zone = $("#dropzone");
    zone.ondragover = (e) => {
      e.preventDefault();
      zone.classList.add("dragover");
    };
    zone.ondragleave = () => zone.classList.remove("dragover");
    zone.ondrop = safe((e) => {
      e.preventDefault();
      zone.classList.remove("dragover");
      if (e.dataTransfer.files.length) addImages(e.dataTransfer.files);
    });
  }
  function addImages(files) {
    const list = imageList();
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        notice("只接受圖片檔案。", true);
        continue;
      }
      if (file.size > 20000000) {
        notice("單張圖片請小於 20 MB。", true);
        continue;
      }
      if (list.length >= 30) {
        notice("每次最多放入 30 張圖片。", true);
        break;
      }
      list.push({ file, url: URL.createObjectURL(file) });
    }
    renderImages();
  }
  function renderImages() {
    const el = $("#images");
    if (!el) return;
    const images = imageList();
    el.innerHTML = images
      .map(
        (im, i) =>
          `<div class="image-item" draggable="true" data-image="${i}"><img src="${im.url}" alt="教材圖片 ${i + 1}"><small>${i + 1}. ${E(im.file.name)}</small><div class="actions"><button class="secondary" data-move="${i},-1" aria-label="圖片 ${i + 1} 往前移" ${i === 0 ? "disabled" : ""}>↑</button><button class="secondary" data-move="${i},1" aria-label="圖片 ${i + 1} 往後移" ${i === images.length - 1 ? "disabled" : ""}>↓</button><button class="quiet" data-remove="${i}">刪除</button></div></div>`,
      )
      .join("");
    el.querySelectorAll("[data-move]").forEach(
      (b) =>
        (b.onclick = () => {
          const [i, d] = b.dataset.move.split(",").map(Number);
          [images[i], images[i + d]] = [images[i + d], images[i]];
          renderImages();
        }),
    );
    el.querySelectorAll("[data-remove]").forEach(
      (b) =>
        (b.onclick = () => {
          URL.revokeObjectURL(images[+b.dataset.remove].url);
          images.splice(+b.dataset.remove, 1);
          renderImages();
        }),
    );
    el.querySelectorAll("[data-image]").forEach((item) => {
      item.ondragstart = (e) => {
        dragIndex = +item.dataset.image;
        e.dataTransfer.setData("text/plain", String(dragIndex));
      };
      item.ondragover = (e) => e.preventDefault();
      item.ondrop = (e) => {
        e.preventDefault();
        if (dragIndex === null) return;
        images.splice(+item.dataset.image, 0, images.splice(dragIndex, 1)[0]);
        dragIndex = null;
        renderImages();
      };
      item.ondragend = () => (dragIndex = null);
    });
  }
  function acceptCourse(raw) {
    invalidateCoursePreview();
    const r = L.Validator.parseCourse(raw);
    if (!r.ok) {
      $("#course-preview").innerHTML =
        `<div class="error">${AI.enabledFor("course") ? "課程資料不完整，尚未儲存。可以按下方的按鈕請 AI 修正，或改用複製貼上交給 ChatGPT。" : "課程資料不完整，尚未儲存。請回到 ChatGPT 修正。"}</div>` +
        advanced(r.errors);
      request = { ...L.PromptEngine.repair(raw, r.errors), kind: "course" };
      $("#teacher-bridge").innerHTML =
        bridgeHeadHTML("修正課程資料") +
        bridgeHTML("請 ChatGPT 修正課程", true, "請 AI 修正課程");
      bindBridge((doc) => startPreview(doc, null));
      return;
    }
    startPreview(r.value, null);
  }
  // courseId：預覽的是書架上的哪門課（修改模式）；新課程傳 null。
  function startPreview(doc, courseId) {
    // 預覽換成別的內容（貼回的回答、匯入的檔案）時，停掉還在等的自動整理
    abortAI();
    editingCourseId =
      courseId && state.courses.some((c) => c.id === courseId)
        ? courseId
        : null;
    showPreview(doc);
  }
  function markSaved(id, text) {
    const b = $("#" + id);
    if (!b) return;
    b.disabled = true;
    b.textContent = text;
  }
  function saveAsNew() {
    parentOnly();
    const saved = mutate((s) => {
      const doc = clone(validated);
      doc.course.title = L.CourseEngine.uniqueTitle(s, doc.course.title);
      return L.CourseEngine.add(s, doc);
    });
    const renamed = saved.document.course.title !== validated.course.title;
    editingCourseId = saved.id;
    showPreview(clone(saved.document));
    markSaved("update-course", "已儲存 ✓");
    filmReminder(saved);
    notice(
      renamed
        ? `書架上已有同名課程，這份另存為「${saved.document.course.title}」。可以到「我的學習」開始。`
        : "課程已儲存到此瀏覽器，可以到「我的學習」開始。",
    );
  }
  // 新課程還沒有電影課：存好的時候提醒家長。電影課要請 Claude 照這門課量身做，
  // 這裡附上一段可以直接貼給 Claude 的話（課名、年級科目、概念清單）。已經有電影課的課（同名的副本也算）不提醒。
  function filmReminder(course) {
    const box = $("#save-choice");
    const d = course && course.document;
    if (!box || !d || !L.Film || L.Film.forCourse(d.course.title)) return;
    const meta = [d.course.grade, d.course.subject].filter(Boolean).join(" ");
    const text = [
      "請幫我替 Learning Studio 的新課程做一部電影課。",
      `課程：〈${d.course.title}〉${meta ? `（${meta}）` : ""}`,
      `概念：${d.chunks.map((c, i) => `${i + 1}. ${c.title}`).join("　")}`,
      "做法照前面幾部電影課：專屬畫面、先猜猜看、重點卡；做好裝進 App，跑完測試。",
    ].join("\n");
    box.innerHTML = `<div class="tip film-remind" role="status"><p><strong>「${E(d.course.title)}」還沒有電影課。</strong>電影課要請 Claude 照這門課的內容量身做。想做的話，按「複製給 Claude 的話」，貼到和 Claude 的對話裡就好。</p><details class="film-remind-text"><summary>要複製的內容</summary><textarea id="film-remind-text" rows="5" readonly>${E(text)}</textarea></details><div class="actions"><button type="button" id="film-remind-copy" class="secondary">${icon("copy")}複製給 Claude 的話</button><button type="button" id="film-remind-close" class="quiet">知道了</button></div></div>`;
    button("film-remind-copy", async () => {
      try {
        await navigator.clipboard.writeText(text);
        notice("已複製，貼到和 Claude 的對話裡就好。");
      } catch (_) {
        const det = box.querySelector(".film-remind-text");
        if (det) det.open = true;
        const ta = $("#film-remind-text");
        ta.focus();
        ta.select();
        notice("沒辦法自動複製：請按 ⌘C（或 Ctrl+C）複製選好的文字。", true);
      }
    });
    button("film-remind-close", () => {
      box.innerHTML = "";
    });
  }
  const lossText = (losses) =>
    losses
      .map(
        (x) =>
          `「${x.student.name}」的完成紀錄從 ${x.before} 節變成 ${x.after} 節`,
      )
      .join("、");
  // 用目前預覽的內容更新書架上的課程。先試算每位學生更新後剩幾節；
  // 會變少時先說明並詢問，完成後回報實際的數字。
  function updateExisting(id) {
    parentOnly();
    const doc = clone(validated);
    // 只有改了課名、而且新課名撞到別門課時才加編號；沿用原本的課名就維持不變。
    if (doc.course.title !== L.CourseEngine.get(state, id).document.course.title)
      doc.course.title = L.CourseEngine.uniqueTitle(state, doc.course.title, id);
    const impact = L.CourseEngine.previewUpdate(state, id, doc);
    const losses = impact.filter((x) => x.after < x.before);
    if (
      losses.length &&
      !confirm(
        `這次更新會讓${lossText(losses)}（新內容裡有些概念和原本不同）。\n\n確定要更新嗎？想保留進度，請按「取消」，改用「另存成新課程」。`,
      )
    ) {
      notice("已取消更新，書架上的課程和進度都沒有變更。");
      return;
    }
    mutate((s) => L.CourseEngine.update(s, id, doc));
    editingCourseId = id;
    showPreview(clone(L.CourseEngine.get(state, id).document));
    markSaved("update-course", "已儲存 ✓");
    const counts = impact
      .map((x) => `${x.student.name} ${x.after} 節`)
      .join("、");
    notice(
      `已更新「${doc.course.title}」。` +
        (doc.course.title !== validated.course.title
          ? `書架上已有另一門同名課程，這門課改名為「${doc.course.title}」。`
          : "") +
        (!impact.length
          ? ""
          : losses.length
            ? `${lossText(losses)}；其他學生的進度都保留了。`
            : `${names(impact.map((x) => x.student))}的進度都保留了（${counts}）。`),
    );
  }
  function showSaveChoice(existing, count) {
    const impact = L.CourseEngine.previewUpdate(
      state,
      existing.id,
      validated,
    );
    const losses = impact.filter((x) => x.after < x.before);
    const keep = impact.length
      ? "（保留" + E(impact.map((x) => x.student.name).join("、")) + "的進度）"
      : "";
    const update = `<button id="choice-update"${losses.length ? ' class="secondary"' : ""}>${losses.length ? "仍要更新原課程" : "更新原課程" + keep}</button>`;
    const copy = `<button id="choice-copy"${losses.length ? "" : ' class="secondary"'}>另存成新課程</button>`;
    $("#save-choice").innerHTML =
      `<div class="warn save-choice" role="group" aria-labelledby="save-choice-title"><p id="save-choice-title"><strong>書架上已經有「${E(existing.document.course.title)}」。</strong>${count > 1 ? `（共 ${count} 門同名，會更新最近修改的那一門。）` : ""}要用這份內容更新它，還是另存成一門新課程？</p>${losses.length ? `<p class="choice-warning"><strong>注意：</strong>這份內容的概念和書架上的不一樣，更新後${E(lossText(losses))}。建議另存成新課程。</p>` : ""}<div class="actions">${losses.length ? copy + update : update + copy}<button id="choice-cancel" class="quiet">取消</button></div></div>`;
    button("choice-update", () => updateExisting(existing.id));
    button("choice-copy", () => saveAsNew());
    button("choice-cancel", () => {
      $("#save-choice").innerHTML = "";
    });
    $(losses.length ? "#choice-copy" : "#choice-update").focus();
  }
  function showPreview(doc) {
    validated = doc;
    if (editingCourseId && !state.courses.some((c) => c.id === editingCourseId))
      editingCourseId = null;
    const editing = editingCourseId
      ? L.CourseEngine.get(state, editingCourseId)
      : null;
    const learners = editing ? L.CourseEngine.learners(state, editing.id) : [];
    const c = doc.chunks[0];
    const saveButtons = editing
      ? `<button id="update-course" class="big">${icon("save")}儲存修改</button><button id="save-copy" class="secondary">另存成新課程</button>`
      : `<button id="save-course" class="big">${icon("save")}儲存到書架</button>`;
    const editingNote = editing
      ? `<p class="tip">這是書架上的「${E(editing.document.course.title)}」。改完按「儲存修改」會直接更新這門課${learners.length ? "，" + E(learners.map((st) => st.name).join("、")) + "的進度會保留" : ""}；想保留原版，就按「另存成新課程」。</p>`
      : "";
    $("#course-preview").innerHTML =
      `<div class="card step-card preview-card"><header><span class="step-no">3</span><div><p class="kicker" style="margin:0">檢查與儲存</p><h2>${E(doc.course.title)}</h2></div></header><p>${E(doc.course.summary)}</p><div class="meta"><span class="badge">${doc.chunks.length} 個概念</span><span class="badge">${E(doc.course.grade)}</span><span class="badge">${E(doc.course.subject)}</span></div>${editingNote}<div class="preview-actions"><div class="actions">${saveButtons}<button id="student-preview" class="secondary">${icon("eye")}學生預覽</button><button id="teacher-preview" class="secondary">${icon("list")}備課大綱</button><button id="edit-course" class="secondary">${icon("edit")}編輯備課教材</button></div><div class="actions"><button id="save-teacher-file" class="quiet">${icon("save")}存成教師本機檔案</button><button id="export-course" class="quiet">${icon("download")}匯出上課投影片</button></div></div>${saveDescriptionHTML("teacher", doc.course.subject, doc.course.grade)}<div id="save-choice"></div><div id="editor-area"></div><div id="preview-content"></div>${advanced(doc)}</div>`;
    const preview = (student) => {
      previewStudent = student;
      $("#preview-content").innerHTML = student
        ? `<div class="tip">學生預覽（實際練習請先儲存課程）</div><label for="preview-chunk" style="margin-top:16px">預覽哪個概念？</label><select id="preview-chunk">${doc.chunks.map((chunk, i) => `<option value="${i}">${i + 1}. ${E(chunk.title)}</option>`).join("")}</select><div id="preview-lesson" style="margin-top:20px">${lessonReading(c)}</div>`
        : doc.chunks
            .map(
              (x, i) =>
                `<details><summary>${i + 1}. ${E(x.title)}</summary><p>${E(x.core_concept)}</p><p>費曼練習：${E(x.feynman.question)}</p><p>${x.quiz.length} 道練習題</p></details>`,
            )
            .join("");
      if (student)
        $("#preview-chunk").onchange = () => {
          const chunk = doc.chunks[Number($("#preview-chunk").value)];
          if (chunk) $("#preview-lesson").innerHTML = lessonReading(chunk);
        };
    };
    preview(previewStudent);
    button("edit-course", () => {
      const controls = [
        "edit-course",
        "save-course",
        "update-course",
        "save-copy",
        "export-course",
        "teacher-preview",
        "student-preview",
      ]
        .map((id) => $("#" + id))
        .filter(Boolean);
      const previous = controls.map((el) => el.disabled);
      controls.forEach((el) => (el.disabled = true));
      $("#save-choice").innerHTML = "";
      L.TeacherEditor.render(
        $("#editor-area"),
        validated,
        (updated) => {
          previewStudent = false;
          showPreview(updated);
          notice(
            editingCourseId
              ? "修改已套用到預覽。按「儲存修改」就會更新書架上的課程。"
              : "修改已套用到預覽。請儲存課程或匯出上課投影片。",
          );
        },
        () => controls.forEach((el, i) => (el.disabled = previous[i])),
      );
    });
    button("teacher-preview", () => preview(false));
    button("student-preview", () => preview(true));
    button("save-course", () => {
      const text = JSON.stringify(validated);
      const same = state.courses.find(
        (course) => JSON.stringify(course.document) === text,
      );
      if (same) {
        editingCourseId = same.id;
        showPreview(validated);
        markSaved("update-course", "已儲存 ✓");
        notice("書架上已經有這門課，內容完全相同，不需要再儲存。");
        return;
      }
      const titled = state.courses
        .filter(
          (course) => course.document.course.title === validated.course.title,
        )
        .sort((a, b) =>
          String(b.updatedAt || b.createdAt).localeCompare(
            String(a.updatedAt || a.createdAt),
          ),
        );
      if (titled.length) showSaveChoice(titled[0], titled.length);
      else saveAsNew();
    });
    button("update-course", () => updateExisting(editingCourseId));
    button("save-copy", () => saveAsNew());
    button("save-teacher-file", async () => {
      const record = L.LocalFiles.create(
        "teacher",
        $("#teacher-save-description").value,
        validated,
      );
      await saveRecord(record);
      notice("教師課程已存成角色標記的本機檔案。");
    });
    button("export-course", () => exportClassroom(validated));
  }
  // 書架、單字本架上的空位：補滿一排（電腦三本一排、iPad 兩本一排），只是裝飾
  // 書架上只有一門課時，寬卡片裡畫出這門課的學習地圖：懂了的蓋小印章、現在學到哪一個
  function bookMapHTML(d, p) {
    const done = new Set(p ? p.completed : []);
    const now = p && !p.completed.includes(p.currentChunk) ? p.currentChunk : null;
    const list = d.chunks.slice(0, 12);
    return `<ol class="book-map" aria-label="學習地圖">${list
      .map((c, i) => {
        const cls = done.has(c.id) ? "done" : c.id === now ? "now" : "";
        return `<li${cls ? ` class="${cls}"` : ""}><span class="bm-dot" aria-hidden="true">${done.has(c.id) ? "懂" : i + 1}</span><span class="bm-title">${E(c.title)}</span>${cls === "done" ? '<span class="visually-hidden">（懂了）</span>' : cls === "now" ? '<span class="visually-hidden">（現在學到這裡）</span>' : ""}</li>`;
      })
      .join("")}${d.chunks.length > list.length ? `<li class="more">還有 ${d.chunks.length - list.length} 個</li>` : ""}</ol>`;
  }
  function shelfSlots(n, cls) {
    const in3 = (3 - (n % 3)) % 3,
      in2 = n % 2;
    let out = "";
    for (let i = 0; i < Math.max(in3, in2); i++)
      out += `<div class="${cls}${i < in3 ? " in3" : ""}${i < in2 ? " in2" : ""}" aria-hidden="true"></div>`;
    return out;
  }
  // ---------- 我的學習（書架） ----------
  function library() {
    updateStudentChip();
    const st = currentStudent();
    const parent = !Lock.required(); // 上鎖時不顯示家長才能用的按鈕
    const shelf = state.courses.length
      ? `<div class="books${state.courses.length === 1 ? " single" : ""}" id="course-library">${state.courses
          .map((c) => {
            const d = c.document,
              total = d.chunks.length,
              p = st ? (state.progress[st.id] || {})[c.id] : null,
              n = p?.completed?.length || 0,
              waiting = p ? L.CheckpointEngine.pending(d, p) : null,
              done = p && n === total && !waiting;
            const status = st
              ? `${n} / ${total} 個概念已完成${p?.mode ? " · " + modes[p.mode][0] : ""}${waiting ? " · 等你玩概念連連看" : ""}`
              : `共 ${total} 個概念`;
            const cta = st
              ? `<a class="button" href="#learn/${encodeURIComponent(c.id)}">${p ? (done ? "回頭複習" : waiting ? "去玩概念連連看" : "繼續學習") : "選擇學習方式"} ${icon("arrow")}</a>`
              : '<p class="book-pick">先在上方點選是誰在學習</p>';
            // 一本一本的筆記本：貼紙上是書名，下面是下一個要讀的概念，一個圓點就是一個概念
            const next = done ? "" : waiting ? "概念連連看" : (d.chunks.find((x) => p && x.id === p.currentChunk) || d.chunks[0]).title;
            const got = new Set(p ? p.completed : []);
            const dots = d.chunks.map((x) => `<i${got.has(x.id) ? ' class="is-on"' : p && x.id === p.currentChunk ? ' class="is-now"' : ""}></i>`).join("");
            return `<article class="nb tone-${Art.tone(d.course.title + d.course.subject)}" data-course-card data-subject="${E(d.course.subject)}" data-grade="${E(d.course.grade)}"><span class="nb-rings" aria-hidden="true"></span><div class="nb-label"><p>${E(d.course.subject)}<span>${E(d.course.grade)}</span></p><h2>${E(d.course.title)}</h2></div>${done ? `<span class="nb-seal">${Art.stamp("完成")}</span>` : ""}${next ? `<p class="nb-next"><small>${p ? "下一個" : "第一個概念"}</small><b>${ph(E(next))}</b></p>` : `<p class="nb-next"><small>全部完成</small><b>每個概念都懂了</b></p>`}<div class="nb-dots" aria-hidden="true">${dots}</div><p class="nb-status">${E(status)}</p>${state.courses.length === 1 ? bookMapHTML(d, p) : ""}<div class="nb-go">${cta}</div></article>`;
          })
          .join(
            "",
          )}</div><p id="course-library-empty" class="muted" hidden>沒有符合目前科目或年級的課程。</p>`
      : `<div class="empty">${Art.mascot("curious")}<h2>你的學習書架，等著第一本課程。</h2><p class="muted">家長可以到家長專區的備課工作室，把課本或講義整理成課程；也可以先載入示範課程試試。</p><div class="actions center">${parent ? `<button id="shelf-demo">${icon("sparkle")}載入示範課程</button><a class="button secondary" href="#teacher">到備課工作室 ${icon("arrow")}</a>` : `<a class="button secondary" href="${unlockHref("teacher")}">${icon("lock")}家長解鎖後備課</a>`}</div></div>`;
    main.innerHTML =
      (st
        ? pageHead(
            `${E(st.name)}，今天想理解什麼？`,
            "一次一個概念：讀懂、試試看，再用自己的話說給別人聽。",
            `${icon("book")}我的書架`,
          )
        : whoHTML(true)) +
      (st ? roomsHTML(st) : "") +
      `<section class="shelf" aria-label="課程書架">${state.courses.length ? `<h2 class="nb-title">${st ? "家裡準備的課" : "書架上的課程"}</h2>` : ""}${shelf}</section>${state.courses.length ? `<p class="vocab-parent shelf-parent">${parent ? '家長：<a href="#teacher">＋ 備課，加一門課</a>' : `家長：<a href="${unlockHref("teacher")}">${icon("lock")}解鎖後備課</a>`}${st && L.Exam ? `<span class="vp-sep" aria-hidden="true">・</span><a href="#exam">段考複習包</a>` : ""}</p>` : ""}`;
    if (!st) bindWho(main);
    if (L.SchoolUI) L.SchoolUI.live(main);
    button("shelf-demo", () => {
      parentOnly();
      if (!L.demoCourse) throw Error("找不到示範課程。");
      if (
        !state.courses.some(
          (c) => c.document.course.title === L.demoCourse.course.title,
        )
      )
        mutate((s) => L.CourseEngine.add(s, L.demoCourse));
      library();
      notice("示範課程已放上書架。");
    });
  }
  // 一段一段排：換行的地方分成段落，段落之間留一點空間
  const paras = (text) =>
    String(text || "")
      .split(/\n+/)
      .filter((x) => x.trim())
      .map((x) => `<p>${E(x)}</p>`)
      .join("") || "";
  // Preserve every character while keeping unusually long source passages manageable.
  function readingText(text) {
    const chars = Array.from(String(text || ""));
    if (chars.length <= 600) return paras(text);
    const segments = [];
    while (chars.length) {
      let end = Math.min(500, chars.length);
      if (chars.length > 500) {
        for (let i = 499; i >= 299; i--) {
          if (/[。！？\n]/.test(chars[i])) {
            end = i + 1;
            break;
          }
        }
      }
      segments.push(chars.splice(0, end).join(""));
    }
    return (
      paras(segments[0]) +
      segments
        .slice(1)
        .map(
          (part, i) =>
            `<details><summary>閱讀下一段（${i + 2}/${segments.length}）</summary><div class="reading">${paras(part)}</div></details>`,
        )
        .join("")
    );
  }
  function lessonReading(c, withTitle = true) {
    return `${withTitle ? `<h1>${E(c.title)}</h1>` : ""}<div class="concept"><span class="concept-label">核心概念</span><div class="reading">${readingText(c.core_concept)}</div></div>${c.visual && L.Visual ? L.Visual.html(c.visual) : ""}<section class="reading-block"><h2>${icon("book")}理解這個概念</h2><div class="reading">${readingText(c.lesson)}</div></section><section class="example"><h3>${icon("star")}看一個例子</h3><div class="reading">${readingText(c.example)}</div></section>${c.analogy ? `<details class="extra"><summary>${icon("sparkle")}換個生活比喻想想</summary><div class="reading">${readingText(c.analogy)}</div></details>` : ""}<details class="extra misconception"><summary>${icon("warning")}容易混淆的地方</summary><ul>${c.misconceptions.map((x) => `<li>${E(x)}</li>`).join("")}</ul></details>${c.interaction ? `<details class="extra"><summary>${icon("bulb")}延伸活動建議</summary><div class="reading">${paras(c.interaction)}</div></details>` : ""}`;
  }
  // ---------- 單節學習 ----------
  // 每個概念分三步：讀懂 → 試試看 → 說給別人聽。同一個概念重畫時停在原本那一步。
  const STAGES = [
    ["read", "讀懂"],
    ["try", "試試看"],
    ["explain", "說給別人聽"],
  ];
  const MODE_ICON = { A: "chat", B: "route", C: "target" };
  const MODE_TONE = { A: "sun", B: "teal", C: "plum" };
  const MODE_SAMPLE = {
    A: "「這就像分披薩一樣……」",
    B: "「先……，接著……，所以……」",
    C: "「定義是……，在……的時候成立。」",
  };
  let lessonStage = { key: "", stage: "read" };
  // 這次打開以來，每一題答錯了幾次（答錯兩次才直接給解答）
  const quizMisses = Object.create(null);
  // 剛剛完成的概念：蓋章的動畫只在這一刻播一次（回頭複習時不再播）
  let justStamped = null,
    justNote = "";
  function stageFor(key) {
    if (lessonStage.key !== key) lessonStage = { key, stage: "read" };
    return lessonStage.stage;
  }
  function showStage(stage, move = true) {
    lessonStage.stage = stage;
    const order = STAGES.map((x) => x[0]);
    let shown = null;
    main.querySelectorAll(".stage").forEach((el) => {
      el.hidden = el.dataset.stage !== stage;
      if (!el.hidden) shown = el;
    });
    growNotes();
    main.querySelectorAll(".stepper [data-stage-go]").forEach((b) => {
      const k = b.dataset.stageGo;
      if (k === stage) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
      b.classList.toggle("done", order.indexOf(k) < order.indexOf(stage));
    });
    if (move && shown) {
      shown.focus({ preventScroll: true });
      const top = main.querySelector(".lesson-head");
      if (top && top.getBoundingClientRect().top < 0)
        top.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
    }
  }
  // ---------- 電影課（js/film.js）：一門課的重點做成一鏡到底的動畫，邊看邊猜 ----------
  const filmOf = (title) => (L.Film ? L.Film.forCourse(title) : null);
  const filmHref = (film, si = -1) => `#film/${encodeURIComponent(film.id)}${si >= 0 ? "/" + (si + 1) : ""}`;
  // 這個概念在電影課的哪一場（有的話，讀懂的地方放一個入口）
  function filmChip(film, title, whole = false) {
    if (film && whole)
      return `<a class="film-chip" href="${filmHref(film)}">${icon("play")}<span><small>先看電影課・${film.scenes.length} 場・約 ${film.minutes} 分鐘</small><b>${E(film.title)}</b></span></a>`;
    const si = film ? L.Film.sceneOf(film, title) : -1;
    if (si < 0) return "";
    return `<a class="film-chip" href="${filmHref(film, si)}">${icon("play")}<span><small>電影課・第 ${si + 1} 場</small><b>${E(film.scenes[si].title)}</b></span></a>`;
  }
  // A 到 H 卷某一種題目，在哪一部電影課的哪一場
  function filmForKind(kind, q) {
    if (!L.Film) return null;
    for (const f of Object.values(L.Film.films)) {
      // 有的題型要看題目內容才知道去哪一場（例如「好的做法」說的是哪一個時候）
      const k = f.kinds && f.kinds[kind];
      const sid = typeof k === "function" ? k(q || {}) : k;
      const si = sid ? f.scenes.findIndex((x) => x.id === sid) : -1;
      if (si >= 0) return { film: f, si };
    }
    return null;
  }
  let filmPlayer = null, // 正在播的電影課：{ path, back, player, layer }
    filmChunk = null; // 從電影課的重點卡點了某個概念：回到課程後打開它
  function closeFilm() {
    if (!filmPlayer) return;
    const f = filmPlayer;
    filmPlayer = null;
    try {
      f.player.destroy();
    } finally {
      f.layer.remove();
    }
  }
  function filmPage(path) {
    const [, rawId = "", rawScene = ""] = path.split("/");
    let id = "";
    try {
      id = decodeURIComponent(rawId);
    } catch (_) {
      id = "";
    }
    const film = L.Film ? L.Film.films[id] : null;
    if (!film) {
      closeFilm();
      main.innerHTML = `<div class="empty">${Art.mascot("curious")}<h2>找不到這部電影課</h2><div class="actions center"><a class="button" href="#student">我的書架</a></div></div>`;
      return;
    }
    const course = state.courses.find((c) => film.match.test(c.document.course.title)) || null;
    main.innerHTML = `<div class="film-page"><h1 class="visually-hidden">電影課：${E(film.title)}</h1></div>`;
    // 同一頁重畫（資料同步、換人）：繼續播，不要從頭開始
    if (filmPlayer && filmPlayer.path === path && document.body.contains(filmPlayer.layer)) return;
    const back = filmPlayer
      ? filmPlayer.back
      : lastPath && !lastPath.startsWith("film/")
        ? lastPath
        : course
          ? "learn/" + encodeURIComponent(course.id)
          : "student";
    closeFilm();
    const layer = document.createElement("div");
    layer.className = "film-layer";
    document.body.append(layer);
    const concepts = course ? course.document.chunks.map((c) => c.title) : null;
    const si = Number(rawScene) - 1;
    const player = L.Film.mount(layer, id, {
      scene: Number.isInteger(si) && si >= 0 && si < film.scenes.length ? si : undefined,
      concepts,
      onConcept: course
        ? (title) => {
            const ch = course.document.chunks.find((c) => c.title === title);
            filmChunk = ch ? { courseId: course.id, chunkId: ch.id } : null;
            L.Router.go("learn/" + encodeURIComponent(course.id));
          }
        : null,
      onExit: () => L.Router.go(back),
      onDownload: () => download(`${film.title}-電影課.html`, L.Film.standalone(id, { concepts }), "text/html;charset=utf-8"),
      // 這台裝置記得的設定：背景音樂、旁白（開或關）、播放速度（倍）
      prefs: {
        get: (k) => deviceGet("ls-film-" + k) === "1",
        set: (k, v) => deviceSet("ls-film-" + k, v ? "1" : null),
        value: (k) => deviceGet("ls-film-" + k),
        put: (k, v) => deviceSet("ls-film-" + k, v === null || v === undefined ? null : String(v)),
      },
      exitLabel: back.startsWith("learn/") ? "回到課程" : back.startsWith("exam") ? "回到段考複習" : "結束",
    });
    filmPlayer = { path, back, player, layer };
  }
  function learn(id, reviewCompleted = false, previewId = null) {
    flushDraft();
    abortAI();
    const st = currentStudent();
    if (!st) {
      notice("請先點選是誰在學習。", true);
      L.Router.go("student");
      return;
    }
    notice("");
    const wrapper = L.CourseEngine.get(state, id);
    const doc = wrapper.document;
    const film = filmOf(doc.course.title);
    // 畫面繪製時不寫入資料（避免兩個分頁互相觸發重畫與寫入）。
    const p = L.CourseEngine.progress(state, id);
    if (!p) {
      const rec = ["A", "B", "C"].includes(doc.course.learning_mode) ? doc.course.learning_mode : "B";
      main.innerHTML =
        `<div class="mode-page">` +
        crumbTo("#student", "我的書架") +
        pageHead(
          E(doc.course.title),
          `${E(st.name)}，先選一種適合自己的理解方式。選擇會保存在你的進度裡。`,
          `${icon("route")}選擇學習方式`,
        ) +
        (film ? `<p class="mode-film">${filmChip(film, "", true)}</p>` : "") +
        `<div class="mode-grid">${Object.entries(modes)
          .map(
            ([k, v]) =>
              `<article class="mode-card tone-${MODE_TONE[k]}${k === rec ? " recommended" : ""}"><span class="mode-icon">${icon(MODE_ICON[k])}</span>${k === rec ? '<span class="badge mode-flag">老師建議</span>' : ""}<h2>${v[0]}</h2><p>${v[1]}</p><p class="mode-sample">${MODE_SAMPLE[k]}</p><button data-mode="${k}"${k === rec ? "" : ' class="secondary"'}>用${v[0]}開始 ${icon("arrow")}</button></article>`,
          )
          .join(
            "",
          )}</div><p class="muted mode-note">三種方式學到的內容都一樣，只是引導和說明的方式不同。</p></div>`;
      main.querySelectorAll("[data-mode]").forEach(
        (b) =>
          (b.onclick = safe(() => {
            mutate((s) => L.CourseEngine.start(s, id, b.dataset.mode));
            learn(id);
            landOn(PAGE_HEAD);
          })),
      );
      return;
    }
    const pending = L.CheckpointEngine.pending(doc, p),
      total = doc.chunks.length,
      n = p.completed.length,
      allDone = n === total && !pending,
      chunk =
        doc.chunks.find((c) => c.id === (previewId || p.currentChunk)) ||
        doc.chunks[0];
    const positions = new Set(L.CheckpointEngine.positions(total));
    const fresh = justStamped === st.id + "|" + id + "|" + chunk.id ? chunk.id : null;
    justStamped = null;
    // 正在玩概念連連看時，目錄標出那一格，而不是概念
    const atCheckpoint = Boolean(pending && !reviewCompleted && !previewId);
    // 整門課完成、不是在複習某個概念：顯示完成頁，目錄裡沒有「現在這一個」
    const atDone = allDone && !reviewCompleted && !previewId;
    const navItems = doc.chunks
      .map((c, i) => {
        const doneC = p.completed.includes(c.id);
        const here = c.id === chunk.id && !atCheckpoint && !atDone;
        const cls = [doneC ? "done" : "", here ? "active" : "", !doneC && i > n ? "later" : ""]
          .filter(Boolean)
          .join(" ");
        const k = i + 1;
        const passed = (p.checkpoints || {})[String(k)] === "PASS";
        const marker = positions.has(k)
          ? `<li class="cp-marker${passed ? " passed" : ""}${atCheckpoint && k === n ? " active" : ""}">${icon(passed ? "check" : "map")}${k === total ? "最後的概念連連看" : "概念連連看"}</li>`
          : "";
        // 完成的概念蓋上小小的「懂」字印章
        return `<li><button data-chunk="${E(c.id)}" class="${cls}"${here ? ' aria-current="true"' : ""} aria-label="${E(c.title)}${doneC ? "（已完成）" : ""}"><span class="chunk-no">${doneC ? `<span class="mini-stamp${c.id === fresh ? " fresh" : ""}">懂</span>` : i + 1}</span><span>${E(c.title)}</span></button></li>${marker}`;
      })
      .join("");
    const nowLabel = atCheckpoint ? "概念連連看" : atDone ? "整門課完成" : chunk.title;
    main.innerHTML = `<div class="workspace"><aside class="sidebar" id="course-rail" aria-label="課程目錄"><a class="rail-back" href="#student" aria-label="回到我的書架">${icon("back")}<span>我的書架</span></a><div class="rail-course"><p class="kicker" style="margin:0">${E(doc.course.subject)} · ${E(doc.course.grade)}</p><h2>${E(doc.course.title)}</h2></div>${film ? `<a class="rail-film" href="${filmHref(film)}">${icon("play")}<span><b>看電影課</b><small>${film.scenes.length} 場・約 ${film.minutes} 分鐘</small></span></a>` : ""}<div class="rail-top"><p class="learner">${avatar(st)}<span>${E(st.name)} 的學習</span></p><div class="rail-progress">${Art.ring(n, total, ringLabel(n, total))}<div><small>${n} / ${total} 個概念已完成</small><span class="badge">${icon(MODE_ICON[p.mode])}${modes[p.mode][0]}</span><p class="rail-now"><span>${E(doc.course.title)}</span><b>${E(nowLabel)}</b></p></div></div><button type="button" class="secondary small rail-toggle" aria-expanded="false" aria-controls="chunk-nav">${icon("list")}目錄</button></div><ol class="chunk-nav" id="chunk-nav">${navItems}</ol></aside><article class="lesson" id="lesson"></article></div>`;
    const rail = $("#course-rail"),
      toggle = rail.querySelector(".rail-toggle");
    toggle.onclick = () => {
      const open = !rail.classList.contains("open");
      rail.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
    };
    main.querySelectorAll("[data-chunk]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const target = b.dataset.chunk;
          const index = doc.chunks.findIndex((c) => c.id === target);
          if (
            index > p.completed.length ||
            (pending && !p.completed.includes(target))
          ) {
            learn(id, true, target);
          } else {
            mutate((s) => L.CourseEngine.navigate(s, id, target));
            learn(id, true);
          }
          landOn(PAGE_HEAD);
        })),
    );
    // 從電影課的重點卡點了這門課的某個概念：照目錄的規則打開它（只做一次）
    if (filmChunk && filmChunk.courseId === id && !previewId) {
      const want = filmChunk.chunkId;
      filmChunk = null;
      const nb = Array.from(main.querySelectorAll("[data-chunk]")).find((b) => b.dataset.chunk === want);
      if (nb && want !== chunk.id) {
        nb.click();
        return;
      }
    }
    if (previewId) {
      $("#lesson").innerHTML =
        `<header class="lesson-head"><p class="kicker">預習 · 第 ${doc.chunks.indexOf(chunk) + 1} 個概念 · 共 ${total} 個</p><h1>${E(chunk.title)}</h1></header><div class="tip preview-note"><strong>預習概念</strong>：完成紀錄依課程順序累積。${pending ? "先完成概念連連看，再繼續學後面的概念。" : "回到目前進度完成練習後，就能繼續累積完成紀錄。"}<div class="actions"><button id="resume-learning">返回目前學習進度 ${icon("arrow")}</button></div></div>${lessonReading(chunk)}`;
      button("resume-learning", () => {
        if (!pending && p.completed.length < doc.chunks.length)
          mutate((s) =>
            L.CourseEngine.navigate(s, id, doc.chunks[p.completed.length].id),
          );
        learn(id);
        landOn(PAGE_HEAD);
      });
      return;
    }
    if (pending && !reviewCompleted) {
      renderCheckpoint(id, doc, p, pending);
      return;
    }
    if (atDone) {
      courseDone(id, doc, p, st);
      return;
    }
    const idx = doc.chunks.indexOf(chunk);
    const stage = stageFor(st.id + "|" + id + "|" + chunk.id);
    const doneThis = p.completed.includes(chunk.id);
    const mastery = p.mastery[chunk.id];
    const nextChunk = doc.chunks[p.completed.length];
    const nextLabel = pending
      ? "去玩概念連連看"
      : p.completed.length === total
        ? "回到學習書架"
        : nextChunk && nextChunk.id !== chunk.id
          ? `下一個概念：${E(nextChunk.title)}`
          : "前往目前學習進度";
    const kidAI = AI.enabledFor("feynman");
    const draftKey = "e|" + st.id + "|" + id + "|" + chunk.id;
    const draft = draftGet(draftKey);
    // 剛完成時，完成卡片上寫的回饋（AI 的回饋或自評的結果）
    const doneNote = fresh ? justNote : "";
    justNote = "";
    const hint =
      p.mode === "C"
        ? "請包含定義、推理、應用與限制條件。"
        : p.mode === "A"
          ? "試著加入一個生活中的例子。"
          : "試著說明每一步為什麼會這樣。";
    $("#lesson").innerHTML =
      `${allDone ? `<p class="done-ribbon">${Art.stamp("完成")}<span>整門課已經完成，正在複習。</span><button type="button" class="quiet small" data-course-done>看完成頁 ${icon("arrow")}</button></p>` : ""}<header class="lesson-head"><p class="kicker">第 ${idx + 1} 個概念 · 共 ${total} 個${doneThis ? ' <span class="badge done">已完成 ✓</span>' : ""}</p><h1>${E(chunk.title)}</h1><p class="mode-line"><span class="badge">${icon(MODE_ICON[p.mode])}${modes[p.mode][0]}</span><span class="mode-desc">${E(modes[p.mode][1])}</span></p></header>${doneThis && !fresh && !allDone && !pending && nextChunk && nextChunk.id !== chunk.id ? `<div class="success done-top"><span>這個概念已經完成了。可以再複習一次，或直接前往下一個概念。</span><button type="button" class="small" data-go-next>${nextLabel} ${icon("arrow")}</button></div>` : ""}<ol class="stepper" aria-label="學習步驟">${STAGES.map(([k, label], i) => `<li><button type="button" data-stage-go="${k}"${k === stage ? ' aria-current="step"' : ""}><span class="step-dot">${i + 1}</span><span>${label}</span></button></li>`).join("")}</ol>` +
      `<section class="stage" data-stage="read" tabindex="-1" aria-label="讀懂"${stage === "read" ? "" : " hidden"}>${filmChip(film, chunk.title)}${lessonReading(chunk, false)}<div class="stage-next"><p>讀完了嗎？試著回答幾個問題。</p><button type="button" data-stage-go="try">試試看 ${icon("arrow")}</button></div></section>` +
      `<section class="stage" data-stage="try" tabindex="-1" aria-label="試試看"${stage === "try" ? "" : " hidden"}><div class="section-title"><h2>${icon("pencil")}動手練習</h2></div><p class="muted">先試著回答，再看看解釋。不計時，可以重試。</p><div id="quizzes" class="quiz-list"></div><div class="stage-next"><p>練習完了，換你當小老師。</p><button type="button" data-stage-go="explain">說給別人聽 ${icon("arrow")}</button></div></section>` +
      `<section class="stage" data-stage="explain" tabindex="-1" aria-label="說給別人聽"${stage === "explain" ? "" : " hidden"}><div class="explain-prompt"><span class="buddy" aria-hidden="true">${Art.mascot(p.explanations?.[chunk.id] ? "think" : "curious")}</span><div class="bubble"><small>用自己的話，說給別人聽</small>${E(chunk.feynman.question)}</div></div><div class="notebook"><label for="explanation">我的說明<span class="muted small">像在教第一次聽到的朋友</span></label><textarea id="explanation" class="ruled" placeholder="想像你正在向第一次接觸這個概念的朋友解釋……">${E(draft ?? (p.explanations?.[chunk.id] || ""))}</textarea><p class="hint-line">${icon("bulb")}<span>${hint}</span><span class="draft-status">${draft !== null ? "接著上次寫的" : ""}</span></p></div><div class="actions explain-actions${doneThis ? " after-done" : ""}"><button id="self-check" class="${doneThis ? "secondary" : "big"}">${icon("check")}${doneThis ? "再檢查一次" : "自己檢查理解"}</button><button id="ask-feynman" class="${doneThis ? "quiet" : "secondary big"}">${icon(kidAI ? "sparkle" : "family")}${kidAI ? "請 AI 小老師看看" : "請家長幫忙看看"}</button></div><div id="feynman-area"></div></section>${doneThis ? `<div class="done-card${fresh ? " fresh" : ""}" tabindex="-1"><span class="done-seal">${Art.stamp("懂了")}${fresh ? doneBuddy("jump") : ""}</span><div class="done-text" id="done-text"><strong>${fresh ? "蓋章！這個概念你懂了。" : "這個概念完成了！"}</strong><p>${fresh && doneNote ? `${E(doneNote)} ` : ""}${mastery !== undefined && mastery < 100 ? `理解評估 ${E(mastery)}/100。` : fresh ? "" : "已記錄你的自評。"}${fresh ? "" : "想再練習，可以切換上面的步驟。"}</p></div>${fresh ? `<button type="button" class="secondary jy-fam-go" data-family>${L.Joy.handIcon()}跟家人擊掌</button>` : ""}<button id="next-chunk" class="big" aria-describedby="done-text">${nextLabel} ${icon("arrow")}</button></div>` : ""}`;
    main.querySelectorAll("[data-stage-go]").forEach(
      (b) => (b.onclick = () => showStage(b.dataset.stageGo)),
    );
    main.querySelectorAll("[data-course-done]").forEach(
      (b) =>
        (b.onclick = () => {
          learn(id);
          landOn(PAGE_HEAD);
        }),
    );
    // 說說跟著孩子寫的說明換表情：還沒寫→好奇、寫一點→想一想、寫滿 30 字→開心
    const buddy = main.querySelector(".explain-prompt .buddy"),
      field = $("#explanation");
    if (buddy && field) {
      let mood = "";
      const react = () => {
        const n = field.value.trim().length;
        const next = n === 0 ? "curious" : n < 30 ? "think" : "cheer";
        if (next !== mood) {
          mood = next;
          buddy.innerHTML = Art.mascot(next);
        }
      };
      field.addEventListener("input", react);
      react();
    }
    if (pending) {
      const reminder = document.createElement("div");
      reminder.className = "warn resume-note";
      reminder.innerHTML =
        `你正在複習學過的概念。要繼續學後面的概念，先完成概念連連看。<div class="actions"><button id="return-checkpoint">回到概念連連看 ${icon("arrow")}</button></div>`;
      $("#lesson").prepend(reminder);
      button("return-checkpoint", () => {
        learn(id);
        landOn(PAGE_HEAD);
      });
    }
    renderQuiz(id, doc, chunk, p);
    growNotes();
    // 蓋章的那一下：手機輕輕震一下
    if (fresh)
      try {
        if (navigator.vibrate) navigator.vibrate(24);
      } catch (_) {}
    bindDraft($("#explanation"), draftKey, main.querySelector(".notebook .draft-status"));
    button("self-check", () => openSelfCheck(id, chunk));
    // 畫面是在孩子的 AI 批改開啟時畫的（按鈕寫「請 AI」），按下才直接送出
    const kidAuto = AI.enabledFor("feynman");
    // 依孩子現在寫的說明準備；請 AI 再看一次時，也用最新改過的說明
    const askFeynman = () => {
      const explanation = $("#explanation").value;
      if (!explanation.trim()) throw Error("請先寫下自己的說明。");
      const req = L.ManualChatGPTAdapter.prepare(
        "feynman",
        doc,
        chunk,
        p.mode,
        explanation,
      );
      req.input = explanation;
      req.refresh = askFeynman;
      return req;
    };
    button("ask-feynman", () => {
      if (aiBusy()) return;
      request = askFeynman();
      main
        .querySelectorAll('[id^="short-"]')
        .forEach((el) => (el.innerHTML = ""));
      $("#feynman-area").innerHTML = bridgeHTML(
        "請家長幫忙：交給 ChatGPT 看看你的說明",
        true,
        "請 AI 小老師看看你的說明",
      );
      bindBridge((result, req) => finishFeynman(id, chunk, req.input, result), kidAuto);
    });
    main.querySelectorAll("[data-go-next]").forEach((b) => (b.onclick = () => $("#next-chunk").click()));
    // 剛完成：跟家人擊掌的時候，大人看得到他今天說了什麼、可以問什麼
    if (doneThis && fresh) L.Joy.ready([{ id: "mastered", word: "", text: `「${chunk.title}」用自己的話說出來了`, tell: `你把「${chunk.title}」用自己的話說出來了` }], { ask: chunk.feynman.question });
    button("next-chunk", () => {
      if (pending) {
        learn(id);
        landOn(PAGE_HEAD);
        return;
      }
      if (p.completed.length === doc.chunks.length) L.Router.go("student");
      else {
        mutate((s) =>
          L.CourseEngine.navigate(s, id, doc.chunks[p.completed.length].id),
        );
        learn(id);
        landOn(PAGE_HEAD);
      }
    });
  }
  // 自己檢查理解：一項一項勾。ticks 是上一次勾的結果：還沒全部做到時留著，標出還沒做到的項目
  function openSelfCheck(id, chunk, ticks = null) {
    abortAI();
    main.querySelectorAll('[id^="short-"]').forEach((el) => (el.innerHTML = ""));
    const missing = ticks ? ticks.filter((x) => !x).length : 0;
    $("#feynman-area").innerHTML =
      `<div class="self-check${ticks ? " retry" : ""}">` +
      (ticks
        ? `<p class="warn" role="status">還有 ${missing} 項還沒做到。把說明補充一下，再勾一次。</p>`
        : '<p class="tip">一項一項想想看：真的做到了才打勾。這是你自己的學習紀錄。</p>') +
      chunk.feynman.pass_criteria
        .map(
          (x, i) =>
            `<label class="criterion${ticks && !ticks[i] ? " missing" : ""}"><input type="checkbox" data-criterion="${i}"${ticks && ticks[i] ? " checked" : ""}><span>${E(x)}</span></label>`,
        )
        .join("") +
      `<button id="complete-local">${icon("check")}確認自評結果</button></div>`;
    const panel = $("#feynman-area").querySelector(".self-check");
    panel.classList.add("enter");
    if (ticks) {
      const warn = panel.querySelector(".warn");
      warn.tabIndex = -1;
      warn.focus({ preventScroll: true });
    }
    panel.querySelectorAll("[data-criterion]").forEach(
      (box) =>
        (box.onchange = () =>
          box.closest(".criterion").classList.toggle("missing", Boolean(ticks) && !box.checked)),
    );
    button("complete-local", () => {
      const explanation = $("#explanation").value;
      const now = Array.from(main.querySelectorAll("[data-criterion]")).map((x) => x.checked);
      const result = L.FeynmanEngine.selfCheck(chunk, explanation, now);
      finishFeynman(id, chunk, explanation, result, now);
    });
    $("#feynman-area").scrollIntoView({ block: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
  }
  function finishFeynman(id, chunk, explanation, result, ticks = null) {
    dropDraft();
    const before = L.CourseEngine.progress(state, id).completed.includes(chunk.id);
    const stamped = mutate((s) => {
      L.CourseEngine.progress(s, id).explanations[chunk.id] = explanation;
      L.CourseEngine.complete(s, id, result);
      L.Profiles.markActive(s, s.currentStudent);
      // 新完成一個概念：集章本蓋「課程」章
      const done = L.CourseEngine.progress(s, id).completed.includes(chunk.id);
      return !before && done && L.Stamps ? L.Stamps.award(s, s.currentStudent, "course", new Date()) : null;
    });
    // 說明已經存進進度，草稿可以丟掉了
    draftSet("e|" + state.currentStudent + "|" + id + "|" + chunk.id, "");
    const doneNow = L.CourseEngine.progress(state, id).completed.includes(chunk.id);
    if (!before && doneNow) {
      justStamped = state.currentStudent + "|" + id + "|" + chunk.id;
      justNote = result.feedback || "";
    }
    learn(id, true);
    stampMoment(stamped);
    if (result.result === "PASS" && !before) {
      // 完成卡片就是這一刻的回饋：捲到卡片中間，焦點放在「下一個概念」
      const card = main.querySelector(".done-card");
      if (card) {
        card.scrollIntoView({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" });
        const next = $("#next-chunk");
        (next || card).focus({ preventScroll: true });
      }
      return;
    }
    if (result.result !== "PASS" && ticks) {
      openSelfCheck(id, chunk, ticks);
      return;
    }
    showLearningFeedback(
      "#feynman-area",
      result,
      result.result === "PASS"
        ? "又說明了一次，還是懂！"
        : doneNow
          ? "看看回饋再練習；原本的完成紀錄還在。"
          : "再想一想，這個概念還差一點。",
    );
  }
  function showLearningFeedback(selector, result, summary) {
    const area = $(selector);
    area.innerHTML = `<div class="${result.result === "PASS" ? "success" : "warn"} feedback" role="status" tabindex="-1"><strong>${E(summary)}</strong>${result.feedback ? "<p>" + E(result.feedback) + "</p>" : ""}</div>`;
    area.firstElementChild.focus({ preventScroll: true });
    area.scrollIntoView({ block: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
  }

  function renderQuiz(id, doc, chunk, p) {
    const kidAuto = AI.enabledFor("shortAnswer");
    const quizRun = cheerRun(); // 這一頁的題目連對幾題
    $("#quizzes").innerHTML = chunk.quiz
      .map(
        (q, i) =>
          `<article class="quiz-item" data-q="${i}"><h3><span class="q-no">${i + 1}</span><span>${E(q.question)}</span></h3>${q.type === "short_answer" ? `<label for="q-${i}">我的回答</label><textarea id="q-${i}"></textarea><div class="actions" style="margin-top:12px"><button class="secondary" data-check="${i}">看參考答案</button><button class="quiet" data-short="${i}">${icon(AI.enabledFor("shortAnswer") ? "sparkle" : "family")}${AI.enabledFor("shortAnswer") ? "請 AI 小老師看看" : "請家長幫忙看看"}</button></div>` : `<div class="options" role="radiogroup" aria-label="第 ${i + 1} 題的選項">${(q.type === "true_false" ? [true, false] : q.options).map((o, j) => `<label class="option"><input type="radio" name="q-${i}" value="${q.type === "true_false" ? o : j}"><span>${E(q.type === "true_false" ? (o ? "是" : "否") : o)}</span></label>`).join("")}</div><button class="secondary" data-check="${i}">${icon("check")}確認答案</button>`}<div class="answer" id="answer-${i}" aria-live="polite"></div><div id="short-${i}"></div></article>`,
      )
      .join("");
    // fresh：剛答對（紅筆當場圈起來）；以前就答對的，直接是圈好的樣子
    const markQuiz = (i, correct, fresh = false) => {
      const item = main.querySelector(`.quiz-item[data-q="${i}"]`);
      if (!item) return;
      item.querySelectorAll(".option").forEach((o) => o.classList.remove("is-right", "is-wrong"));
      const chosen = item.querySelector("input:checked");
      if (chosen) chosen.closest(".option").classList.add(correct ? "is-right" : "is-wrong");
      if (correct) {
        if (chosen) L.Joy.mark(chosen.closest(".option"), { fresh });
        item.classList.add("solved");
        item.querySelectorAll('input[type="radio"]').forEach((x) => (x.disabled = true));
        const check = item.querySelector("[data-check]");
        if (check) check.hidden = true;
      }
    };
    // 換了答案就把上一次的對錯記號拿掉
    main.querySelectorAll('.quiz-item input[type="radio"]').forEach(
      (r) =>
        (r.onchange = () =>
          r
            .closest(".quiz-item")
            .querySelectorAll(".option")
            .forEach((o) => o.classList.remove("is-right", "is-wrong"))),
    );
    chunk.quiz.forEach((q, i) => {
      const a = p.quizAttempts[chunk.id + ":" + q.id]?.slice(-1)[0];
      if (!a) return;
      if (q.type === "short_answer") $("#q-" + i).value = a.response;
      else {
        const input = $(`input[name="q-${i}"][value="${a.response}"]`);
        if (input) input.checked = true;
      }
      if (q.type !== "short_answer") markQuiz(i, a.correct);
      // 上次答錯：只說可以再試，不先把解答攤開
      $("#answer-" + i).innerHTML =
        q.type !== "short_answer" && !a.correct
          ? '<div class="tip">上次練習：差一點，可以再試一次。</div>'
          : '<div class="tip">上次練習：' +
            (q.type === "short_answer" ? "已查看參考答案" : "回答正確") +
            "<br>" +
            E(a.explanation) +
            "</div>";
    });
    // 答錯第一次：先給提示、讓孩子再想；第二次答錯或按「看解答」才顯示解答
    const missKey = (q) => state.currentStudent + "|" + id + "|" + chunk.id + "|" + q.id;
    const reveal = (i) => {
      const q = chunk.quiz[i];
      $("#answer-" + i).innerHTML = `<div class="tip answer-reveal" id="reveal-${i}" tabindex="-1"><strong>看看解答：</strong><br>${E(q.explanation)}</div>`;
      // 選項裡標出正確答案，其他的淡下來；這一題先告一段落（下次回來可以再試）
      const item = main.querySelector(`.quiz-item[data-q="${i}"]`);
      if (item && q.type !== "short_answer") {
        item.classList.add("revealed");
        item.querySelectorAll('input[type="radio"]').forEach((x) => (x.disabled = true));
        const check = item.querySelector("[data-check]");
        if (check) check.hidden = true;
        const key = item.querySelector(`input[value="${q.type === "true_false" ? String(q.answer) : Number(q.answer)}"]`);
        const opt = key && key.closest(".option");
        if (opt) {
          opt.classList.add("is-key");
          opt.insertAdjacentHTML("beforeend", `<b class="key-tag">${icon("check")}正確答案</b>`);
          key.setAttribute("aria-describedby", "reveal-" + i);
        }
      }
      // 按鈕不見了：焦點移到解答上，鍵盤和螢幕閱讀器接著讀解答
      const tip = $("#answer-" + i).firstElementChild;
      if (tip) tip.focus({ preventScroll: true });
    };
    main.querySelectorAll("[data-check]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const i = +b.dataset.check,
            q = chunk.quiz[i];
          let answer;
          if (q.type === "short_answer") {
            answer = $("#q-" + i).value;
            if (!answer.trim()) {
              $("#answer-" + i).innerHTML = '<div class="warn" role="alert">先寫下你的回答，再看參考答案。</div>';
              $("#q-" + i).focus();
              return;
            }
          } else {
            const selected = $(`input[name="q-${i}"]:checked`);
            if (!selected) {
              // 提醒就寫在這一題下面
              $("#answer-" + i).innerHTML = '<div class="warn" role="alert">先選一個答案，再按「確認答案」。</div>';
              const first = main.querySelector(`input[name="q-${i}"]`);
              if (first) first.focus();
              return;
            }
            answer =
              q.type === "true_false"
                ? selected.value === "true"
                : Number(selected.value);
          }
          const result = L.QuizEngine.check(q, answer);
          mutate((s) => {
            L.QuizEngine.record(s, id, chunk.id, q.id, answer);
            L.Profiles.markActive(s, s.currentStudent);
          });
          if (q.type !== "short_answer") markQuiz(i, result.correct, true);
          // 鼓勵：第一次作答就答對、試了幾次才答對，說的不一樣；一題接一題都對，連對也算
          const tried = quizMisses[missKey(q)] || 0;
          const misses = (quizMisses[missKey(q)] = result.correct ? 0 : (quizMisses[missKey(q)] || 0) + 1);
          const quizCheer = q.type !== "short_answer" ? cheerNext(quizRun, result.correct, { first: !tried, retry: tried > 0 }) : null;
          $("#answer-" + i).innerHTML =
            q.type === "short_answer"
              ? `<div class="tip"><strong>參考答案：</strong>${E(q.answer)}<br>${E(result.explanation)}</div>`
              : result.correct
                ? `<div class="success has-cheer">${cheerHTML(quizCheer)}<p>${E(result.explanation)}</p></div>`
                : misses >= 2
                  ? `<div class="warn"><strong>沒關係，看看解答：</strong><br>${E(result.explanation)}</div>`
                  : `<div class="warn"><strong>差一點，再想一想。</strong><br>${q.hint ? E(q.hint) : "換一個答案試試看，也可以回去看看「讀懂」裡的例子。"}<div class="actions"><button type="button" class="quiet small" data-reread>${icon("book")}回去讀懂</button><button type="button" class="quiet small" data-reveal="${i}">${icon("eye")}看解答</button></div></div>`;
          const area = $("#answer-" + i);
          const back = area.querySelector("[data-reread]");
          if (back) back.onclick = () => showStage("read");
          const show = area.querySelector("[data-reveal]");
          if (show) show.onclick = () => reveal(i);
          // 答對後「確認答案」收起來：焦點移到結果上，鍵盤和螢幕閱讀器不會迷路
          if (result.correct && q.type !== "short_answer") {
            const msg = $("#answer-" + i).firstElementChild;
            if (msg) {
              msg.tabIndex = -1;
              msg.focus({ preventScroll: true });
              cheerBurst(msg, quizCheer);
            }
          }
          showResult(b.closest(".quiz-item"), area.firstElementChild);
        })),
    );
    main.querySelectorAll("[data-short]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          if (aiBusy()) return;
          const i = +b.dataset.short,
            q = chunk.quiz[i];
          // 依孩子現在寫的回答準備；請 AI 再看一次時，也用最新改過的回答
          const askShort = () => {
            const answer = $("#q-" + i).value;
            if (!answer.trim()) throw Error("請先寫下回答。");
            const req = L.ManualChatGPTAdapter.prepare(
              "shortAnswer",
              doc,
              chunk,
              q,
              answer,
            );
            req.input = answer;
            req.refresh = askShort;
            return req;
          };
          request = askShort();
          main
            .querySelectorAll('[id^="short-"]')
            .forEach((el) => (el.innerHTML = ""));
          $("#feynman-area").innerHTML = "";
          $("#short-" + i).innerHTML = bridgeHTML(
            "請家長幫忙：交給 ChatGPT 看看這道簡答題",
            true,
            "請 AI 小老師看看這道簡答題",
          );
          bindBridge((result, req) => {
            mutate((s) => {
              L.QuizEngine.record(s, id, chunk.id, q.id, req.input);
              L.Profiles.markActive(s, s.currentStudent);
            });
            $("#bridge-result").textContent =
              (result.feedback || "") +
              " " +
              (result.result === "PASS"
                ? "回答已符合要求。"
                : "請參考回饋再試一次。");
          }, kidAuto);
        })),
    );
  }
  // 概念連連看：點兩個概念畫一條線、寫下它們的關係，再把這些線寫成自己的說明
  // 蓋好章，說說在旁邊替他高興（js/joy.js）
  const doneBuddy = (mood) => `<span class="done-buddy is-new" aria-hidden="true">${L.Joy.pic({ mood })}</span>`;
  // 整門課完成的那一頁：大大的「完成」章、說說在旁邊、一路蓋過的章，和孩子自己寫過的一句話
  // 整門課完成：值得高興的事（都看紀錄：弄懂幾個、自己寫了幾段說明、連連看過了幾關）
  function courseProud(doc, p) {
    const n = doc.chunks.length,
      said = doc.chunks.filter((c) => ((p.explanations || {})[c.id] || "").trim()).length,
      links = Object.values(p.checkpoints || {}).filter((x) => x === "PASS").length;
    const out = [{ id: "mastered", word: "", text: `${n} 個概念都弄懂了`, tell: `「${doc.course.title}」${n} 個概念，你都弄懂了` }];
    if (said > 1) out.push({ id: "said", word: "", text: `用自己的話說明了 ${said} 個概念`, tell: `你用自己的話，說明了 ${said} 個概念` });
    if (links > 0) out.push({ id: "links", word: "", text: `概念連連看過了 ${links} 關`, tell: `概念連連看，你過了 ${links} 關` });
    return out;
  }
  function courseDone(id, doc, p, st) {
    const total = doc.chunks.length;
    const positions = new Set(L.CheckpointEngine.positions(total));
    const tiles = [];
    doc.chunks.forEach((c, i) => {
      tiles.push(`<li><span class="mini-stamp">懂</span><span class="cd-name">${E(c.title)}</span></li>`);
      if (positions.has(i + 1))
        tiles.push(`<li class="cd-cp"><span class="mini-stamp cp">過</span><span class="cd-name">${i + 1 === total ? "最後的連連看" : "概念連連看"}</span></li>`);
    });
    const notes = p.checkpointNotes || {};
    let quote = null;
    if (notes[String(total)]) quote = { text: notes[String(total)], where: "最後的概念連連看" };
    else
      for (const c of doc.chunks.slice().reverse()) {
        const t = (p.explanations || {})[c.id];
        if (t && t.trim()) {
          quote = { text: t, where: c.title };
          break;
        }
      }
    $("#lesson").innerHTML =
      `<section class="course-done"><div class="cd-hero"><div class="cd-seal">${Art.stamp("完成")}<span class="cd-buddy is-new" aria-hidden="true">${L.Joy.pic({ mood: "hat" })}</span></div><div class="cd-text"><p class="kicker">${E(doc.course.subject)} · ${E(doc.course.title)}</p><h1>整門課完成了！</h1><p class="lead">${E(st.name)} 把 ${total} 個概念都弄懂了，也說得出它們怎麼連在一起。</p></div></div>` +
      L.Joy.glad(courseProud(doc, p), { art: false, ...(total > 1 ? { ask: `「${doc.chunks[0].title}」和「${doc.chunks[total - 1].title}」有什麼關係？舉一個例子給我聽` } : {}) }) +
      `<h2 class="cd-label">${icon("check")}一路蓋過的章</h2><ol class="cd-stamps">${tiles.map((t, i) => t.replace("<li", `<li style="--i:${i}"`)).join("")}</ol>` +
      (quote ? `<figure class="cd-quote"><blockquote>${E(clipText(quote.text, 90))}</blockquote><figcaption>${E(st.name)} 在「${E(quote.where)}」寫的</figcaption></figure>` : "") +
      `<div class="actions cd-actions"><a class="button big" href="#student">回到書架 ${icon("arrow")}</a><button type="button" class="secondary" id="review-start">${icon("book")}從第一個概念複習</button></div></section>`;
    button("review-start", () => {
      mutate((s) => L.CourseEngine.navigate(s, id, doc.chunks[0].id));
      learn(id, true);
      landOn(PAGE_HEAD);
    });
  }
  function renderCheckpoint(id, doc, p, pending) {
    flushDraft();
    const st = currentStudent();
    const draftKey = "c|" + st.id + "|" + id + "|" + pending.key;
    const linkKey = "l|" + st.id + "|" + id + "|" + pending.key;
    const count = pending.chunks.length;
    const titles = pending.chunks.map((c) => c.title);
    let links = [];
    try {
      const saved = JSON.parse(draftGet(linkKey) || "[]");
      if (Array.isArray(saved))
        links = saved
          .filter((l) => l && Number.isInteger(l.a) && Number.isInteger(l.b) && l.a !== l.b && l.a >= 0 && l.b >= 0 && l.a < count && l.b < count)
          .map((l) => ({ a: l.a, b: l.b, t: typeof l.t === "string" ? l.t.slice(0, 200) : "" }));
    } catch (_) {
      links = [];
    }
    const draft = draftGet(draftKey);
    const heading =
      (pending.final ? "最後一站：" : "") +
      `把這${countWords[count] || count}個概念，連起來。`;
    $("#lesson").innerHTML =
      `<section class="checkpoint"><p class="kicker">${icon("map")}${pending.final ? "最後的概念連連看" : "概念連連看"}</p><h1>${heading}</h1><p class="lead">${pending.final ? "這是整門課的最後一站。說說看這些概念怎麼連在一起，連起來就完成整門課了！" : "你已經學會這幾個概念了。說說看它們怎麼連在一起，連起來就能繼續往下學。"}</p><div class="cp-board"><p class="cp-how">${icon("link")}<span>點兩個概念，畫一條線，再寫下它們有什麼關係。</span></p><div class="cp-map-wrap"><svg class="cp-lines" aria-hidden="true" focusable="false"></svg><ol class="cp-map" style="--n:${count}" aria-label="要連起來的概念">${pending.chunks.map((c, i) => `<li><button type="button" class="cp-node" data-node="${i}" aria-pressed="false"><span class="cp-dot" aria-hidden="true">${doc.chunks.indexOf(c) + 1}</span><strong>${E(c.title)}</strong><span class="cp-core">${E(c.core_concept)}</span></button></li>`).join("")}</ol></div><ul class="cp-links" aria-label="我畫的線" aria-live="polite"></ul><div class="cp-links-actions" hidden><button type="button" id="cp-to-notes" class="secondary small">${icon("pencil")}把這些線寫進說明</button></div></div><div class="explain-prompt">${Art.mascot("think")}<div class="bubble"><small>連起來說說看</small>${ph("這些概念如何互相影響？用一個共同的例子，把它們串起來。")}</div></div><div class="notebook"><label for="checkpoint-explanation">我的連連看說明<span class="muted small">至少 30 個字</span></label><textarea id="checkpoint-explanation" class="ruled" placeholder="例如：先……，再用……，最後……">${E(draft || "")}</textarea><p class="hint-line">${icon("bulb")}<span>用同一個例子，把每一條線說清楚。</span><span class="draft-status">${draft ? "接著上次寫的" : ""}</span></p></div><div class="actions explain-actions"><button id="local-checkpoint" class="big">${icon("check")}自己檢查理解</button><button id="ask-checkpoint" class="secondary big">${icon(AI.enabledFor("checkpoint") ? "sparkle" : "family")}${AI.enabledFor("checkpoint") ? "請 AI 小老師看看" : "請家長幫忙看看"}</button></div><div id="checkpoint-area"></div></section>`;
    bindDraft($("#checkpoint-explanation"), draftKey, main.querySelector(".checkpoint .draft-status"));
    growNotes();
    // ---- 連線 ----
    const wrap = main.querySelector(".cp-map-wrap"),
      svg = main.querySelector(".cp-lines"),
      list = main.querySelector(".cp-links"),
      nodes = Array.from(main.querySelectorAll(".cp-node"));
    let picked = null;
    const saveLinks = () => draftSet(linkKey, links.length ? JSON.stringify(links) : "");
    const pairName = (l) => `「${titles[l.a]}」和「${titles[l.b]}」`;
    // 線畫在點和點之間：橫排時從上方繞過去，直排（手機）時從左邊繞過去
    const drawLines = () => {
      if (!document.body.contains(svg)) return;
      const box = wrap.getBoundingClientRect();
      const dots = nodes.map((n) => {
        const r = n.querySelector(".cp-dot").getBoundingClientRect();
        return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, r: r.width / 2 };
      });
      svg.setAttribute("viewBox", `0 0 ${Math.max(1, box.width)} ${Math.max(1, box.height)}`);
      const row = dots.length > 1 && Math.abs(dots[0].y - dots[dots.length - 1].y) < 4;
      svg.innerHTML = links
        .map((l, k) => {
          const A = dots[l.a],
            B = dots[l.b];
          if (!A || !B) return "";
          if (row) {
            const lift = Math.min(70, 26 + Math.abs(B.x - A.x) * 0.16 + k * 6);
            return `<path d="M${A.x} ${A.y - A.r} C${A.x} ${A.y - A.r - lift} ${B.x} ${B.y - B.r - lift} ${B.x} ${B.y - B.r}"/>`;
          }
          const bow = 14 + Math.abs(B.y - A.y) * 0.12 + k * 8;
          return `<path d="M${A.x - A.r} ${A.y} C${A.x - A.r - bow} ${A.y} ${B.x - B.r - bow} ${B.y} ${B.x - B.r} ${B.y}"/>`;
        })
        .join("");
    };
    const paint = () => {
      const linked = new Set();
      links.forEach((l) => {
        linked.add(l.a);
        linked.add(l.b);
      });
      nodes.forEach((n, i) => {
        n.classList.toggle("linked", linked.has(i));
        n.setAttribute("aria-pressed", String(picked === i));
      });
      list.innerHTML = links
        .map(
          (l, k) =>
            `<li class="cp-link"><span class="cp-pair"><b>${E(titles[l.a])}</b>${icon("link")}<b>${E(titles[l.b])}</b></span><label class="visually-hidden" for="cp-rel-${k}">${E(pairName(l))}有什麼關係</label><textarea id="cp-rel-${k}" class="cp-rel" data-rel="${k}" maxlength="200" rows="1" placeholder="它們有什麼關係？">${E(l.t)}</textarea><button type="button" class="quiet small cp-unlink" data-unlink="${k}" aria-label="拿掉${E(pairName(l))}的線">${icon("x")}</button></li>`,
        )
        .join("");
      main.querySelector(".cp-links-actions").hidden = !links.length;
      const fit = (el) => {
        el.style.height = "auto";
        el.style.height = el.scrollHeight + 2 + "px";
      };
      list.querySelectorAll("[data-rel]").forEach((input) => {
        fit(input);
        input.oninput = () => {
          links[Number(input.dataset.rel)].t = input.value;
          saveLinks();
          fit(input);
          // 寫了字以後，「先寫下關係」的提醒就拿掉
          if (input.value.trim() && input.getAttribute("aria-invalid")) {
            input.removeAttribute("aria-invalid");
            input.removeAttribute("aria-describedby");
            const warn = input.closest(".cp-link").querySelector(".cp-warn");
            if (warn) warn.remove();
          }
        };
      });
      list.querySelectorAll("[data-unlink]").forEach(
        (b) =>
          (b.onclick = () => {
            links.splice(Number(b.dataset.unlink), 1);
            saveLinks();
            paint();
          }),
      );
      drawLines();
    };
    nodes.forEach(
      (n, i) =>
        (n.onclick = () => {
          if (picked === null || picked === i) {
            picked = picked === i ? null : i;
            paint();
            return;
          }
          const a = Math.min(picked, i),
            b = Math.max(picked, i);
          picked = null;
          let k = links.findIndex((l) => l.a === a && l.b === b);
          if (k < 0) {
            links.push({ a, b, t: "" });
            k = links.length - 1;
            saveLinks();
          }
          paint();
          const input = $("#cp-rel-" + k);
          if (input) input.focus();
        }),
    );
    button("cp-to-notes", () => {
      const field = $("#checkpoint-explanation");
      const empty = links.findIndex((l) => !l.t.trim());
      if (empty >= 0) {
        // 提醒寫在那一條線的旁邊（不是跳出來的訊息），再把游標放進要寫的地方
        const input = $("#cp-rel-" + empty);
        if (!input) return;
        const row = input.closest(".cp-link");
        let warn = row.querySelector(".cp-warn");
        if (!warn) {
          warn = document.createElement("p");
          warn.className = "warn cp-warn";
          warn.id = "cp-warn-" + empty;
          warn.setAttribute("role", "alert");
          row.appendChild(warn);
        }
        warn.textContent = `先寫下${pairName(links[empty])}有什麼關係，再放進說明。`;
        input.setAttribute("aria-invalid", "true");
        input.setAttribute("aria-describedby", warn.id);
        input.focus();
        return;
      }
      let rows = field.value.replace(/\s+$/, "").split("\n").filter((x, i, a) => x || i < a.length - 1);
      for (const l of links) {
        const head = pairName(l) + "：";
        const line = head + l.t.trim();
        const at = rows.findIndex((r) => r.startsWith(head));
        if (at >= 0) rows[at] = line;
        else rows.push(line);
      }
      rows = rows.filter((r) => r.trim());
      field.value = rows.join("\n");
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
    });
    paint();
    if (typeof ResizeObserver === "function") new ResizeObserver(() => drawLines()).observe(wrap);
    // 通過以後，草稿和線都不需要了
    const clearDrafts = () => {
      draftSet(draftKey, "");
      draftSet(linkKey, "");
    };
    const kidAuto = AI.enabledFor("checkpoint");
    // 通過：和每個概念完成時一樣，蓋一個章、說說在旁邊慶祝，下一步的按鈕拿到焦點
    const passed = (afterFeedback) => {
      dropDraft();
      clearDrafts();
      // 通過以後：檢查的按鈕收起來、說明和線都定稿（已經存進學習紀錄）
      main.querySelector(".checkpoint .explain-actions").hidden = true;
      const field = $("#checkpoint-explanation");
      field.readOnly = true;
      const status = main.querySelector(".checkpoint .draft-status");
      if (status) status.textContent = "已存進學習紀錄";
      main.querySelectorAll(".cp-node").forEach((b) => (b.disabled = true));
      main.querySelectorAll(".cp-rel").forEach((t) => (t.readOnly = true));
      main.querySelectorAll(".cp-unlink").forEach((b) => (b.hidden = true));
      const linksActions = main.querySelector(".cp-links-actions");
      if (linksActions) linksActions.hidden = true;
      main.querySelector(".cp-board").classList.add("locked");
      // 目錄也跟著變：連連看打勾，下一個概念亮一下
      const next = doc.chunks[p.completed.length];
      const marker = main.querySelector(".cp-marker.active");
      if (marker) {
        marker.classList.add("passed", "just-passed");
        const mark = marker.querySelector(".icon");
        if (mark) mark.outerHTML = icon("check");
      }
      if (next) {
        const nb = Array.from(main.querySelectorAll("[data-chunk]")).find((b) => b.dataset.chunk === next.id);
        if (nb) nb.classList.add("unlocked");
      }
      const area = $("#checkpoint-area");
      const card = pending.final
        ? `<div class="done-card fresh cp-done cp-final" tabindex="-1"><span class="done-seal">${Art.stamp("完成")}${doneBuddy("horn")}</span><div class="done-text" id="cp-done-text"><strong>蓋章！「${E(doc.course.title)}」整門課完成了。</strong><p>${doc.chunks.length} 個概念都懂了，也說得出它們怎麼連在一起。</p></div><button id="continue-checkpoint" class="big" aria-describedby="cp-done-text">看看完成的課程 ${icon("arrow")}</button></div>`
        : `<div class="done-card fresh cp-done" tabindex="-1"><span class="done-seal">${Art.stamp("通過")}${doneBuddy("dance")}</span><div class="done-text" id="cp-done-text"><strong>蓋章！這幾個概念連起來了。</strong><p>${next ? `後面的概念解鎖了，下一個是「${E(next.title)}」。` : "後面的概念解鎖了。"}</p></div><button id="continue-checkpoint" class="big" aria-describedby="cp-done-text">${next ? `下一個概念：${E(next.title)}` : "繼續學習"} ${icon("arrow")}</button></div>`;
      if (afterFeedback) area.insertAdjacentHTML("beforeend", card);
      else area.innerHTML = card;
      button("continue-checkpoint", () => {
        learn(id);
        landOn(PAGE_HEAD);
      });
      try {
        if (navigator.vibrate) navigator.vibrate(24);
      } catch (_) {}
      const done = area.querySelector(".cp-done");
      done.scrollIntoView({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" });
      $("#continue-checkpoint").focus({ preventScroll: true });
    };
    // 依孩子現在寫的說明準備；請 AI 再看一次時，也用最新改過的說明
    const askCheckpoint = () => {
      const exp = $("#checkpoint-explanation").value;
      if (!exp.trim()) throw Error("請先寫下你的說明。");
      const req = L.ManualChatGPTAdapter.prepare(
        "checkpoint",
        doc,
        pending.chunks,
        p.mode,
        exp,
      );
      req.input = exp;
      req.refresh = askCheckpoint;
      return req;
    };
    button("ask-checkpoint", () => {
      if (aiBusy()) return;
      request = askCheckpoint();
      $("#checkpoint-area").innerHTML = bridgeHTML(
        "請家長幫忙：交給 ChatGPT 看看你的說明",
        true,
        "請 AI 小老師看看你的說明",
      );
      bindBridge((result, req) => {
        mutate((s) => {
          L.CheckpointEngine.submit(s, id, { ...result, note: (req && req.input) || "" });
          L.Profiles.markActive(s, s.currentStudent);
        });
        notice("");
        showLearningFeedback(
          "#checkpoint-area",
          result,
          result.result === "PASS"
            ? pending.final
              ? "概念連連看完成，整門課完成了！"
              : "概念連連看完成，後面的概念解鎖了。"
            : "看看回饋，再補充一下你的說明。",
        );
        if (result.result === "PASS") passed(true);
      }, kidAuto);
    });
    button("local-checkpoint", () => {
      abortAI();
      $("#checkpoint-area").innerHTML =
        '<div class="self-check"><p class="tip">自己檢查：誠實勾選做到的每一項。這是你自己的學習紀錄。</p>' +
        pending.chunks
          .map(
            (c) =>
              `<label class="criterion"><input type="checkbox" class="cp-criterion"><span>我能解釋「${E(c.title)}」，並連結到其他概念。</span></label>`,
          )
          .join("") +
        `<label class="criterion"><input type="checkbox" class="cp-criterion"><span>我用同一個例子把這些概念串起來，也想過容易弄錯的地方。</span></label><button id="pass-checkpoint">${icon("check")}確認自評結果</button></div>`;
      button("pass-checkpoint", () => {
        const panel = $("#checkpoint-area .self-check");
        // 還不能通過：提醒寫在自評清單上面，再把焦點放到要補的地方
        const warn = (text, target) => {
          let w = panel.querySelector(".cp-check-warn");
          if (!w) {
            w = document.createElement("p");
            w.className = "warn cp-check-warn";
            w.setAttribute("role", "alert");
            panel.prepend(w);
          }
          w.textContent = text;
          if (target) target.focus();
        };
        const field = $("#checkpoint-explanation");
        if (field.value.trim().length < 30) {
          warn(`說明還差 ${30 - field.value.trim().length} 個字：用同一個例子，把這些概念的關係寫清楚。`);
          // 和連線的欄位一樣：標出要補的欄位，指向那一句提醒；寫夠了就拿掉
          const w = panel.querySelector(".cp-check-warn");
          w.id = "cp-check-warn";
          field.setAttribute("aria-invalid", "true");
          field.setAttribute("aria-describedby", "cp-check-warn");
          field.addEventListener("input", function clear() {
            if (field.value.trim().length < 30) return;
            field.removeAttribute("aria-invalid");
            field.removeAttribute("aria-describedby");
            field.removeEventListener("input", clear);
          });
          field.focus();
          return;
        }
        const open = Array.from(main.querySelectorAll(".cp-criterion")).find((x) => !x.checked);
        if (open) {
          warn("還有沒勾的項目：真的做到了再打勾；還沒做到的，先補充說明。", open);
          return;
        }
        mutate((s) => {
          L.CheckpointEngine.submit(s, id, {
            result: "PASS",
            mastery: 100,
            retry_chunk: null,
            note: field.value,
          });
          L.Profiles.markActive(s, s.currentStudent);
        });
        passed(false);
      });
    });
  }
  // ---------- 單字練習 ----------
  const statusText = {
    new: "還沒練",
    learning: "學習中",
    wrong: "錯題本",
    mastered: "熟練",
  };
  const vocabSets = () => (state && state.vocab ? state.vocab.sets : []);
  function speechReady() {
    try {
      return (
        "speechSynthesis" in window &&
        window.speechSynthesis.getVoices().some((v) => /^en/i.test(v.lang))
      );
    } catch (_) {
      return false;
    }
  }
  // 念出英文：有錄好的音檔（js/voice.js，例如用 OmniVoice 做的）就播音檔，
  // 沒有或播不出來時才用瀏覽器內建的語音。
  // opts.slow：慢慢念（聽寫用，用內建語音放慢）
  function speak(text, opts = {}) {
    // 念的時候不要錄到自己的聲音：停掉正在錄的、正在播的錄音
    if (L.Shadow) {
      L.Shadow.cancel();
      L.Shadow.stopPlayback();
    }
    if (opts.slow) {
      ttsSpeak(text, 0.6);
      return;
    }
    if (L.Voice && L.Voice.has(text)) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {
        // 沒有內建語音也可以播音檔
      }
      L.Voice.play(text).then((ok) => {
        if (!ok) ttsSpeak(text);
      });
      return;
    }
    ttsSpeak(text);
  }
  // 用瀏覽器內建的英文語音念單字（免費、不需要帳號或 API 金鑰）。
  // 優先用裝在這台裝置上的語音（不必連網），其次才用瀏覽器的線上語音。
  function ttsSpeak(text, rate = 0.85) {
    if (L.Voice) L.Voice.stop();
    try {
      if (!("speechSynthesis" in window)) throw Error("no speech");
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = rate;
      const en = window.speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
      const us = (v) => /^en[-_]US/i.test(v.lang);
      const voice =
        en.find((v) => us(v) && v.localService) ||
        en.find((v) => v.localService) ||
        en.find(us) ||
        en[0];
      if (voice) u.voice = voice;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (_) {
      notice("這個瀏覽器沒有英文語音，暫時無法念出單字。", true);
    }
  }
  // 聽發音：只有圖示時用 aria-label 說明；有文字時，看得到的文字就是按鈕名稱
  const speakButton = (word, text = "") =>
    `<button type="button" class="speak" data-speak="${E(word)}"${text ? "" : ` aria-label="念出 ${E(word)}"`} title="聽發音">${icon("speaker")}${text ? `<span>${text}</span>` : ""}</button>`;
  function bindSpeak(root = main) {
    root
      .querySelectorAll("[data-speak]")
      .forEach((b) => (b.onclick = () => speak(b.dataset.speak)));
    bindShadow(root);
  }
  // ---------- 喜歡的事（js/profiles.js 的 interests） ----------
  // 整理課程、單字本時：例子和例句用孩子喜歡的事（家長可以取消勾選）
  function interestsCheckHTML(id) {
    const likes = L.Profiles.familyInterests(state);
    if (!likes.length) return "";
    return `<label class="check interests-check"><input type="checkbox" id="${id}" checked><span>例子和例句用孩子喜歡的事：${E(likes.join("、"))}<small>只送出這幾個主題，不含名字；在「資料管理」的學生管理可以修改。</small></span></label>`;
  }
  const useInterests = (sel) => {
    const box = $(sel);
    return Boolean(box && box.checked);
  };
  // 填喜歡的事：點選常見的主題（有圖示），其他的寫在「其他」；最多 5 個
  function likesPickHTML(st, id, legend) {
    const P = L.Profiles;
    const adult = P.isAdult(st);
    const ideas = P.INTEREST_IDEAS[adult ? "adult" : "kid"];
    const mine = P.interestsOf(st);
    const low = (x) => x.toLowerCase();
    const known = new Set(ideas.map((x) => low(x.name)));
    const picked = new Set(mine.map(low));
    const other = mine.filter((x) => !known.has(low(x)));
    return `<fieldset class="likes-pick" data-likes-pick><legend>${legend}</legend><div class="like-chips">${ideas
      .map(
        (x) =>
          `<label class="like-chip"><input type="checkbox" name="${id}-idea" value="${E(x.name)}"${picked.has(low(x.name)) ? " checked" : ""}><span>${icon(x.icon)}${E(x.name)}</span></label>`,
      )
      .join("")}</div><div class="like-other"><label for="${id}-other">其他</label><input id="${id}-other" data-likes-other maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="${adult ? "例如：登山、爵士樂" : "例如：鋼琴、跳舞"}" value="${E(other.join("、"))}"></div><p class="like-count" data-likes-count aria-live="polite"></p></fieldset>`;
  }
  // 選了哪些（交給 L.Profiles.setInterests）；沒有這一欄時是 undefined
  function likesPickValue(root) {
    const box = root && root.querySelector("[data-likes-pick]");
    if (!box) return undefined;
    const chips = Array.from(box.querySelectorAll(".like-chip input:checked"), (x) => x.value);
    return [...chips, box.querySelector("[data-likes-other]").value].join("、");
  }
  // 選滿 5 個：其他的圖示先不能點（「其他」寫的也算）
  function bindLikesPick(root) {
    const box = root && root.querySelector("[data-likes-pick]");
    if (!box) return;
    const MAX = L.Profiles.MAX_INTERESTS;
    const update = () => {
      const n = L.Profiles.splitInterests(likesPickValue(root)).length;
      box.querySelectorAll(".like-chip input").forEach((x) => {
        x.disabled = !x.checked && n >= MAX;
        x.closest(".like-chip").classList.toggle("is-off", x.disabled);
      });
      box.classList.toggle("is-over", n > MAX);
      box.querySelector("[data-likes-count]").textContent =
        n > MAX ? `最多 ${MAX} 個，現在有 ${n} 個，請少選幾個。` : n === MAX ? `選了 ${MAX} 個，選滿了。` : n ? `選了 ${n} 個，最多 ${MAX} 個。` : `可以選 ${MAX} 個。`;
    };
    box.addEventListener("change", update);
    box.querySelector("[data-likes-other]").addEventListener("input", update);
    update();
  }
  // 重畫畫面時留住還沒儲存的選擇
  function likesPickKeep(root) {
    const box = root && root.querySelector("[data-likes-pick]");
    return box ? { on: Array.from(box.querySelectorAll(".like-chip input:checked"), (x) => x.value), other: box.querySelector("[data-likes-other]").value } : null;
  }
  function likesPickRestore(root, keep) {
    const box = root && root.querySelector("[data-likes-pick]");
    if (!box || !keep) return;
    box.querySelectorAll(".like-chip input").forEach((x) => (x.checked = keep.on.includes(x.value)));
    box.querySelector("[data-likes-other]").value = keep.other;
    box.dispatchEvent(new Event("change"));
  }
  // ---------- 放著聽（js/listen.js） ----------
  let listenView = null; // 正在聽的來源 { sid, source }
  let listenPlayer = null;
  let listenList = []; // 這一次的字
  let listenLock = null; // 螢幕保持亮著（Wake Lock）
  let listenItem = -1; // 畫面上顯示的是第幾個字
  let listenTimer = null; // 睡前定時：{ end（幾點停）, id（每秒更新的計時器） }
  const listenTimerOn = () => Boolean(listenTimer && Date.now() < listenTimer.end);
  function listenOptions() {
    return L.Listen.options(deviceGet(L.Listen.KEY));
  }
  // 英文和中文的語音：優先用裝在這台裝置上的
  function voiceFor(lang) {
    try {
      const all = window.speechSynthesis.getVoices();
      if (lang === "zh") {
        const zh = all.filter((v) => /^(zh|cmn)/i.test(v.lang));
        const tw = (v) => /^(zh[-_](TW|Hant)|cmn[-_]Hant)/i.test(v.lang);
        const yue = (v) => /^(zh[-_]HK|yue)/i.test(v.lang); // 粵語放在最後
        return zh.find((v) => tw(v) && v.localService) || zh.find(tw) || zh.find((v) => !yue(v) && v.localService) || zh.find((v) => !yue(v)) || zh[0] || null;
      }
      const en = all.filter((v) => /^en/i.test(v.lang));
      const us = (v) => /^en[-_]US/i.test(v.lang);
      return en.find((v) => us(v) && v.localService) || en.find((v) => v.localService) || en.find(us) || en[0] || null;
    } catch (_) {
      return null;
    }
  }
  // 念一段：念完 true、念不出來 false、被打斷 null。瀏覽器偶爾不通知念完，所以另外算一個最長的時間。
  function speakPromise(text, lang, rate) {
    return new Promise((resolve) => {
      let done = false;
      let timer = null;
      const finish = (v) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(v);
      };
      try {
        if (!("speechSynthesis" in window)) throw Error("no speech");
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === "zh" ? "zh-TW" : "en-US";
        u.rate = rate;
        // 睡前定時的最後一分鐘：小聲一點
        if (listenTimerOn() && listenTimer.end - Date.now() < 60000) u.volume = 0.5;
        const v = voiceFor(lang);
        if (v) u.voice = v;
        u.onend = () => finish(true);
        u.onerror = (e) => finish(e && (e.error === "interrupted" || e.error === "canceled") ? null : false);
        timer = setTimeout(() => finish(true), 5000 + (Array.from(text).length * (lang === "zh" ? 400 : 120)) / rate);
        window.speechSynthesis.speak(u);
      } catch (_) {
        finish(false);
      }
    });
  }
  function listenSay(step) {
    const o = listenOptions();
    const rate = step.lang === "zh" ? (o.slow ? 0.85 : 1) : o.slow ? 0.62 : 0.85;
    if (step.lang === "en" && !o.slow && L.Voice && L.Voice.has(step.text))
      return L.Voice.play(step.text).then((ok) => (ok === false ? speakPromise(step.text, "en", rate) : ok));
    return speakPromise(step.text, step.lang, rate);
  }
  function listenCancel() {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {
      // 沒有內建語音
    }
    if (L.Voice) L.Voice.stop();
  }
  async function keepAwake(on) {
    try {
      if (on && !listenLock && navigator.wakeLock) {
        const lock = await navigator.wakeLock.request("screen");
        listenLock = lock;
        lock.addEventListener("release", () => {
          if (listenLock === lock) listenLock = null;
        });
      } else if (!on && listenLock) {
        const lock = listenLock;
        listenLock = null;
        await lock.release();
      }
    } catch (_) {
      listenLock = null;
    }
  }
  function mediaSession(on) {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const actions = { play: () => listenPlayer && listenPlayer.play(), pause: () => listenPlayer && listenPlayer.pause(), previoustrack: () => listenPlayer && listenPlayer.prev(), nexttrack: () => listenPlayer && listenPlayer.next() };
    for (const [k, fn] of Object.entries(actions))
      try {
        ms.setActionHandler(k, on ? fn : null);
      } catch (_) {
        // 這個瀏覽器不支援這個按鈕
      }
    try {
      if (!on) ms.metadata = null;
      ms.playbackState = !on ? "none" : listenPlayer && listenPlayer.state === "playing" ? "playing" : "paused";
    } catch (_) {
      // 舊的瀏覽器
    }
  }
  function ensureListenPlayer() {
    if (listenPlayer) return listenPlayer;
    listenPlayer = L.Listen.player({
      say: listenSay,
      wait: (ms) => new Promise((r) => setTimeout(r, ms)),
      cancel: listenCancel,
      // 設了睡前定時：聽完從頭再聽，直到時間到
      loop: () => listenOptions().loop || listenTimerOn(),
      onStep: (step) => listenShow(step),
      onState: (s) => listenState(s),
    });
    // 回到這個分頁時，還在聽就再請螢幕保持亮著
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && listenPlayer.state === "playing") keepAwake(true);
    });
    // 坐車模式：按 Esc 或離開全螢幕就回到一般的畫面
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.body.classList.contains("car-mode")) carMode(false);
    });
    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && document.body.classList.contains("car-mode")) carMode(false);
    });
    return listenPlayer;
  }
  function listenStop() {
    listenTimerSet(0);
    carMode(false);
    if (listenPlayer && listenPlayer.state !== "idle") listenPlayer.stop();
    keepAwake(false);
    mediaSession(false);
  }
  // 睡前定時：幾分鐘後停下來（0 是不定時）
  function listenTimerSet(min) {
    if (listenTimer) clearInterval(listenTimer.id);
    listenTimer = null;
    const left = $("#lp-timer-left");
    if (left) left.textContent = "";
    if (!min) return;
    listenTimer = { end: Date.now() + min * 60000, id: 0 };
    const tick = () => {
      if (!listenTimer) return;
      const ms = listenTimer.end - Date.now();
      const box = $("#lp-timer-left");
      if (ms <= 0) {
        clearInterval(listenTimer.id);
        listenTimer = null;
        if (listenPlayer && listenPlayer.state === "playing") listenPlayer.pause();
        const sel = $("#lp-timer");
        if (sel) sel.value = "0";
        if (box) box.textContent = "";
        const tip = $("#lp-tip");
        if (tip) tip.textContent = "時間到了，晚安！";
        return;
      }
      if (box) box.textContent = ms < 60000 ? "不到 1 分鐘" : `還有 ${Math.ceil(ms / 60000)} 分鐘`;
    };
    listenTimer.id = setInterval(tick, 1000);
    tick();
  }
  // 坐車模式：全螢幕、深色、大字、大按鈕
  function carMode(on) {
    const was = document.body.classList.contains("car-mode");
    document.body.classList.toggle("car-mode", on);
    const b = $("#lp-car");
    if (b) b.setAttribute("aria-pressed", String(on));
    try {
      if (on && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
      else if (!on && was && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    } catch (_) {
      // 不支援全螢幕：還是用深色大字
    }
    if (on) {
      const x = $("#lp-car-exit");
      if (x) x.focus({ preventScroll: true });
    }
  }
  function listenNowHTML(it) {
    if (!it) return "";
    return `<p class="lp-word" lang="en" data-k="word">${E(it.word)}</p><p class="lp-zh" data-k="zh">${it.pos ? `<span class="pos">${E(it.pos)}</span>` : ""}${E(it.zh)}</p>${
      it.example ? `<p class="lp-ex" lang="en" data-k="example">${E(it.example)}</p>${it.example_zh ? `<p class="lp-exzh" data-k="example_zh">${E(it.example_zh)}</p>` : ""}` : ""
    }${it.mine ? `<p class="lp-mine" data-k="mine"><b>${E(it.mineLabel)}</b><span lang="en">${E(it.mine)}</span></p>` : ""}`;
  }
  // 念到哪裡：換字時換上這個字，正在念的那一行亮起來
  function listenShow(step) {
    const box = $("#lp-now");
    if (!box || !step) return;
    const n = listenList.length;
    if (step.i !== listenItem) {
      listenItem = step.i;
      box.innerHTML = listenNowHTML(listenList[step.i]);
      const count = $("#lp-count");
      if (count) count.textContent = `${step.i + 1} / ${n}`;
      const bar = $("#lp-bar");
      if (bar) bar.style.setProperty("--value", (((step.i + 1) / n) * 100).toFixed(1) + "%");
      main.querySelectorAll("[data-lq]").forEach((b) => {
        const on = Number(b.dataset.lq) === step.i;
        b.classList.toggle("is-on", on);
        if (on) b.setAttribute("aria-current", "true");
        else b.removeAttribute("aria-current");
      });
      if (listenPlayer.state === "playing") listenMeta();
    }
    const kind = { word2: "word", mine_label: "mine" }[step.kind] || step.kind;
    box.querySelectorAll("[data-k]").forEach((el) => el.classList.toggle("is-on", listenPlayer.state === "playing" && el.dataset.k === kind));
  }
  // 鎖定畫面和車上的螢幕：顯示正在念的字
  function listenMeta() {
    const it = listenList[listenPlayer ? listenPlayer.item : 0];
    if (!("mediaSession" in navigator) || !it || typeof MediaMetadata !== "function") return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: it.word, artist: it.zh, album: "放著聽" });
    } catch (_) {
      // 不支援 MediaMetadata
    }
  }
  function listenState(s) {
    if (s === "playing") listenMeta();
    const b = $("#lp-play");
    if (b) {
      const playing = s === "playing";
      b.innerHTML = `${icon(playing ? "pause" : "play")}<span>${playing ? "暫停" : s === "paused" ? "繼續聽" : s === "done" ? "再聽一次" : "開始聽"}</span>`;
      b.classList.toggle("is-playing", playing);
    }
    const tip = $("#lp-tip");
    if (tip && s === "done") tip.textContent = "聽完了！可以換一組字，或再聽一次。";
    const box = $("#lp-now");
    if (box && s !== "playing") box.querySelectorAll(".is-on").forEach((el) => el.classList.remove("is-on"));
    keepAwake(s === "playing");
    mediaSession(s === "playing" || s === "paused");
  }
  // 「怎麼念」收起來時的一行摘要
  function listenSummary(o, voices) {
    return [
      o.twice ? "單字念兩次" : "單字念一次",
      o.zh && voices.zh ? "中文" : "",
      o.example ? "例句" : "",
      o.mine ? "我寫的句子" : "",
      o.slow ? "慢慢念" : "",
      o.gap === "long" ? "停久一點" : "",
      o.loop ? "從頭再聽" : "",
    ]
      .filter(Boolean)
      .join("・");
  }
  function listenPage(source) {
    listenStop();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const now = new Date();
    const srcs = L.Listen.sources(state, st.id, now);
    const has = (id) => srcs.some((x) => x.id === id && x.count);
    const pick =
      source && srcs.some((x) => x.id === source)
        ? source
        : listenView && listenView.sid === st.id && has(listenView.source)
          ? listenView.source
          : (srcs.find((x) => x.count) || srcs[0] || {}).id || null;
    listenView = { sid: st.id, source: pick };
    listenList = pick ? L.Listen.items(state, st.id, pick, now) : [];
    listenItem = -1;
    const o = listenOptions();
    const voices = { en: speechReady(), zh: Boolean(voiceFor("zh")) };
    const P = ensureListenPlayer();
    P.load(L.Listen.steps(listenList, o, voices));
    const current = srcs.find((x) => x.id === pick);
    const groups = new Map();
    for (const x of srcs) groups.set(x.group, [...(groups.get(x.group) || []), x]);
    const sourceHTML = srcs.length
      ? Array.from(groups, ([g, list]) => `<fieldset class="ls-group"><legend>${E(g)}</legend>${list
          .map(
            (x) =>
              `<label class="ls-source${x.count ? "" : " is-empty"}"><input type="radio" name="ls-source" value="${E(x.id)}"${x.id === pick ? " checked" : ""}${x.count ? "" : " disabled"}><span>${E(x.label)}</span><small>${x.count ? `${x.count} 個字` : "沒有字"}</small></label>`,
          )
          .join("")}</fieldset>`).join("")
      : `<p class="muted">還沒有可以聽的字。先到「自學」開始每日新字，或請家長新增單字本。</p>`;
    const toggle = (k, label, note = "", disabled = false) =>
      `<label class="check ls-opt"><input type="checkbox" data-ls-opt="${k}"${o[k] && !disabled ? " checked" : ""}${disabled ? " disabled" : ""}><span>${label}${note ? `<small>${note}</small>` : ""}</span></label>`;
    const optionsHTML =
      toggle("twice", "單字念兩次") +
      toggle("zh", "念中文意思", voices.zh ? "單字和例句的中文" : "這台裝置沒有中文語音，中文只顯示在畫面上", !voices.zh) +
      toggle("example", "念例句") +
      toggle("mine", "念我寫的句子", "每日新字自己寫過的句子") +
      toggle("slow", "慢慢念") +
      `<fieldset class="ls-seg"><legend>每一段中間停多久</legend><div>${[
        ["short", "短一點"],
        ["long", "長一點，跟著念"],
      ]
        .map(([v, t]) => `<label><input type="radio" name="ls-gap" value="${v}"${o.gap === v ? " checked" : ""}><span>${t}</span></label>`)
        .join("")}</div></fieldset>` +
      toggle("loop", "聽完從頭再聽");
    const n = listenList.length;
    const player = !voices.en
      ? `<div class="warn">這台裝置沒有英文語音，不能放著聽。可以換一個瀏覽器（例如 Chrome、Safari）試試。</div>`
      : !n
        ? `<div class="empty listen-empty">${Art.mascot("curious")}<h2>這裡還沒有字</h2><p class="muted">選一組有字的，或先到「自學」學今天的新字。</p></div>`
        : `<section class="card listen-player" aria-label="播放"><p class="lp-source">${icon("headphones")}<span>${E(current ? current.label : "")}</span><span class="lp-count" id="lp-count">1 / ${n}</span></p><div class="lp-now" id="lp-now" aria-live="polite">${listenNowHTML(listenList[0])}</div><div class="lp-bar" aria-hidden="true"><span id="lp-bar" style="--value:${((1 / n) * 100).toFixed(1)}%"></span></div><div class="lp-controls"><button type="button" id="lp-prev" class="icon-btn secondary lp-skip" aria-label="上一個字">${icon("skipback")}</button><button type="button" id="lp-play" class="lp-play">${icon("play")}<span>開始聽</span></button><button type="button" id="lp-next" class="icon-btn secondary lp-skip" aria-label="下一個字">${icon("skipnext")}</button></div><div class="lp-extras"><button type="button" id="lp-car" class="secondary small" aria-pressed="false">${icon("car")}坐車模式</button><label class="lp-timer" for="lp-timer">${icon("moon")}<span>定時停止</span><select id="lp-timer">${[[0, "不定時"], [10, "10 分鐘"], [20, "20 分鐘"], [30, "30 分鐘"]].map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select><span class="lp-timer-left" id="lp-timer-left" aria-live="polite"></span></label></div><p class="lp-tip" id="lp-tip">${"wakeLock" in navigator ? "聽的時候，螢幕會保持亮著。" : "聽的時候請讓螢幕保持亮著，關掉螢幕可能會停下來。"}</p><button type="button" id="lp-car-exit" class="lp-car-exit">${icon("x")}離開坐車模式</button></section>`;
    const queue = n
      ? `<section class="card listen-queue" aria-labelledby="lq-title"><h2 id="lq-title">${icon("list")}這一次的字</h2><ol class="lq-list">${listenList
          .map(
            (it, i) =>
              `<li><button type="button" class="lq-item${i === 0 ? " is-on" : ""}" data-lq="${i}"${i === 0 ? ' aria-current="true"' : ""}><span class="lq-no">${i + 1}</span><span class="lq-word" lang="en">${E(it.word)}</span><small>${E(it.zh)}</small></button></li>`,
          )
          .join("")}</ol></section>`
      : "";
    main.innerHTML =
      pageHead("放著聽", "把字、中文意思和例句一個一個念給你聽。坐車、睡前、做別的事的時候都可以聽；選「長一點，跟著念」可以跟著說一遍。", `${icon("headphones")}放著聽`, "listen") +
      `<div class="listen-layout"><div class="listen-main">${player}${queue}</div><div class="listen-side"><section class="card listen-sources" aria-labelledby="ls-title"><h2 id="ls-title">${icon("cards")}要聽什麼</h2>${sourceHTML}</section><details class="card listen-options" id="ls-opts"><summary><span class="lo-title">${icon("gear")}怎麼念</span><span class="lo-sum" id="lo-sum">${E(listenSummary(o, voices))}</span></summary><div class="lo-body">${optionsHTML}</div></details></div></div>`;
    listenItem = n ? 0 : -1;
    main.querySelectorAll('input[name="ls-source"]').forEach((r) => (r.onchange = () => L.Router.go("listen/" + encodeURIComponent(r.value))));
    const save = () => {
      const next = { ...listenOptions() };
      main.querySelectorAll("[data-ls-opt]:not(:disabled)").forEach((x) => (next[x.dataset.lsOpt] = x.checked));
      const gap = main.querySelector('input[name="ls-gap"]:checked');
      if (gap) next.gap = gap.value;
      deviceSet(L.Listen.KEY, JSON.stringify(L.Listen.options(next)));
      const sum = $("#lo-sum");
      if (sum) sum.textContent = listenSummary(listenOptions(), voices);
      // 正在聽的時候改了：從這個字重新念
      P.load(L.Listen.steps(listenList, listenOptions(), voices), true);
    };
    main.querySelectorAll('[data-ls-opt], input[name="ls-gap"]').forEach((x) => (x.onchange = save));
    button("lp-play", () => {
      if (P.state === "done") P.jump(0);
      // 第一次按播放：在按鈕的點擊裡開始念，iPhone／iPad 才會出聲
      P.toggle();
    });
    button("lp-prev", () => P.prev());
    button("lp-next", () => P.next());
    button("lp-car", () => {
      carMode(true);
      // 在車上只要按一次：還沒開始就直接開始聽
      if (P.state !== "playing") {
        if (P.state === "done") P.jump(0);
        P.play();
      }
    });
    button("lp-car-exit", () => {
      carMode(false);
      const b = $("#lp-car");
      if (b) b.focus({ preventScroll: true });
    });
    const timer = $("#lp-timer");
    if (timer) timer.onchange = () => listenTimerSet(Number(timer.value));
    main.querySelectorAll("[data-lq]").forEach((b) => (b.onclick = () => P.jump(Number(b.dataset.lq))));
  }
  // ---------- 段考複習（js/exam.js、js/exam-pack.js） ----------
  let examQuiz = null; // 正在練的題目：{ examId, sid, mode, items: [{ courseId, chunkId, qid, state }], position, results, shown }
  let examEditing = null; // 正在修改哪一次段考的範圍（"new" 是新增）
  const examHref = (id, tail = "") => "#exam/" + encodeURIComponent(id) + tail;
  const examStatsLine = (t) =>
    [t.questions ? `錯過的題目 ${t.wrong} 題` : "", t.words ? `還沒熟的字 ${t.weak} 個` : ""].filter(Boolean).join("・");
  const examScopeText = (sc) =>
    [sc.courses.length ? `${sc.courses.length} 門課` : "", sc.sets.length ? `${sc.sets.length} 本單字本` : ""].filter(Boolean).join("・") || "範圍是空的";
  function examDateText(exam) {
    if (!exam.date) return "";
    const [y, m, d] = exam.date.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("zh-TW", { month: "long", day: "numeric", weekday: "short" });
  }
  // 讀懂的日子：今天、昨天、11月15日
  function readDayText(key) {
    const [y, m, d] = key.split("-").map(Number);
    const days = Math.round((localDay(new Date()) - new Date(y, m - 1, d)) / 864e5);
    return days <= 0 ? "今天" : days === 1 ? "昨天" : `${m}月${d}日`;
  }
  // 今天複習：照剩下的天數排今天讀哪幾個概念（js/exam.js 的 plan）
  function examTodayHTML(pl) {
    if (!pl || !pl.total) return "";
    const left = pl.total - pl.read;
    let msg,
      list = pl.today;
    if (pl.days === 0) {
      list = pl.glance;
      msg = list.length ? "今天考試，加油！考前看一眼這幾個錯過題目的重點就好。" : "今天考試，加油！考前看一眼重點就好。";
    } else if (!left) {
      list = [];
      msg = "每個概念都讀懂了！考前把錯過的題目和還沒熟的字再練一練。";
    } else if (!pl.todo.length) msg = `今天的 ${pl.today.length} 個讀完了！明天再繼續。`;
    else if (pl.days === null) msg = `每天讀 ${pl.per} 個，慢慢讀完。`;
    else if (pl.days === 1) msg = `明天就考了，今天把剩下的 ${pl.todo.length} 個讀完。`;
    else if (pl.days === 2) msg = `還有 2 天：今天讀 ${pl.per} 個，明天讀完剩下的。`;
    else msg = `還有 ${pl.days} 天：每天讀 ${pl.per} 個，考前一天總複習。`;
    const items = list
      .map((x) => {
        const read = Boolean(x.readOn) && pl.days !== 0;
        return `<li class="et-item${read ? " is-read" : ""}"><button type="button" class="et-open" data-exam-open="${E(x.courseId)}" data-chunk="${E(x.chunkId)}"><span class="et-no" aria-hidden="true">${read ? icon("check") : x.no}</span><span class="et-text"><b>${E(x.title)}${x.wrong ? `<span class="ec-tag is-wrong">錯 ${x.wrong} 題</span>` : ""}</b><small>第 ${x.no} 個・${E(x.subject)}</small></span><span class="et-go">${read ? "讀懂了" : pl.days === 0 ? "看一眼" : "去讀"}${icon("next")}</span></button></li>`;
      })
      .join("");
    const pct = ((pl.read / pl.total) * 100).toFixed(1);
    return `<section class="card exam-today${!left || (pl.days !== 0 && !pl.todo.length) ? " is-done" : ""}" aria-labelledby="et-title"><div class="et-head"><div><h2 id="et-title">${icon("sun")}今天複習</h2><p class="et-msg">${msg}</p></div><div class="et-progress"><p>複習了 <b>${pl.read}</b> / ${pl.total} 個概念</p><span class="et-bar" aria-hidden="true"><span style="--value:${pct}%"></span></span></div></div>${items ? `<ol class="et-list">${items}</ol>` : ""}</section>`;
  }
  function examChip(exam, now) {
    const n = L.Exam.daysLeft(exam, now);
    const cls = n === null ? " is-none" : n < 0 ? " is-past" : n <= 3 ? " is-soon" : "";
    return `<span class="exam-chip${cls}">${icon("calendar")}${E(L.Exam.countdown(exam, now))}</span>`;
  }
  function defaultExamTitle(st) {
    const n = L.Exam.list(state, st.id).length;
    return n < 3 ? `第${"一二三"[n]}次段考` : "段考";
  }
  // 家長選範圍：名稱、日期、課程、單字本
  function examFormHTML(st, exam) {
    const sets = vocabSets();
    const chosenC = new Set(exam ? exam.courses : []);
    const chosenS = new Set(exam ? exam.sets : []);
    const courseList = state.courses.length
      ? `<fieldset class="exam-pick"><legend>考哪幾門課</legend><div class="exam-pick-list">${state.courses
          .map((c) => {
            const d = c.document;
            return `<label class="check"><input type="checkbox" name="exam-course" value="${E(c.id)}"${chosenC.has(c.id) ? " checked" : ""}><span><strong>${E(d.course.title)}</strong><small>${E(d.course.subject)} · ${E(d.course.grade)} · ${d.chunks.length} 個概念</small></span></label>`;
          })
          .join("")}</div></fieldset>`
      : `<p class="muted exam-pick-none">書架上還沒有課程。</p>`;
    const setList = sets.length
      ? `<fieldset class="exam-pick"><legend>考哪幾本單字本</legend><div class="exam-pick-list">${sets
          .map(
            (x) =>
              `<label class="check"><input type="checkbox" name="exam-set" value="${E(x.id)}"${chosenS.has(x.id) ? " checked" : ""}><span><strong>${E(x.document.set.title)}</strong><small>${E(x.document.set.grade)} · ${x.document.words.length} 個字</small></span></label>`,
          )
          .join("")}</div></fieldset>`
      : `<p class="muted exam-pick-none">還沒有單字本。</p>`;
    return `<form id="exam-form" class="card exam-form" aria-labelledby="exam-form-title"><h2 id="exam-form-title">${icon("calendar")}${exam ? "修改段考範圍" : "新增段考範圍"}</h2><div class="fields"><div><label for="exam-title">名稱</label><input id="exam-title" maxlength="${L.Exam.TITLE_MAX}" autocomplete="off" value="${E(exam ? exam.title : defaultExamTitle(st))}"></div><div><label for="exam-date">考試日期（可以不填）</label><input id="exam-date" type="date" value="${E(exam ? exam.date : "")}"></div></div>${courseList}${setList}<div class="actions"><button type="submit">${icon("save")}${exam ? "儲存修改" : "建立段考複習"}</button><button type="button" class="quiet" id="exam-form-cancel">取消</button></div></form>`;
  }
  function bindExamForm(st, exam) {
    const form = $("#exam-form");
    if (!form) return;
    form.onsubmit = safe((e) => {
      e.preventDefault();
      parentOnly();
      const input = {
        title: $("#exam-title").value,
        date: $("#exam-date").value,
        courses: Array.from(form.querySelectorAll('input[name="exam-course"]:checked'), (x) => x.value),
        sets: Array.from(form.querySelectorAll('input[name="exam-set"]:checked'), (x) => x.value),
      };
      const saved = mutate((s) =>
        exam ? L.Exam.update(s, st.id, exam.id, input, new Date()) : L.Exam.create(s, st.id, input, new Date()),
      );
      examEditing = null;
      if (exam) {
        examPage(exam.id);
        notice("已儲存段考範圍。");
      } else {
        L.Router.go("exam/" + saved.id);
        notice(`已建立「${saved.title}」，可以開始複習了。`);
      }
    });
    button("exam-form-cancel", () => {
      examEditing = null;
      if (exam) examPage(exam.id);
      else examListPage();
    });
  }
  function examListPage() {
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const now = new Date();
    const exams = L.Exam.list(state, st.id, now);
    const locked = Lock.required();
    const cards = exams
      .map((e) => {
        const sc = L.Exam.scope(state, st.id, e);
        const line = examStatsLine(sc.totals);
        const n = L.Exam.daysLeft(e, now);
        return `<article class="card exam-card${n !== null && n < 0 ? " is-past" : ""}"><div class="exam-card-head">${examChip(e, now)}<h2>${E(e.title)}</h2><p class="muted">${[examDateText(e), examScopeText(sc)].filter(Boolean).map(E).join("・")}</p></div>${line ? `<p class="exam-card-stats">${line}</p>` : ""}<div class="actions"><a class="button${n !== null && n < 0 ? " secondary" : ""}" href="${examHref(e.id)}">打開 ${icon("arrow")}</a></div></article>`;
      })
      .join("");
    const add = locked
      ? `<a class="button secondary" href="${unlockHref("exam")}">${icon("lock")}家長解鎖後新增</a>`
      : `<button id="exam-add" class="${exams.length ? "secondary" : "big"}">${icon("plus")}新增段考範圍</button>`;
    main.innerHTML =
      pageHead(
        `${E(st.name)}的段考複習`,
        "家長選好這次考哪幾門課、哪幾本單字本，就能看重點、練錯過的題目和還沒熟的字，也可以下載可列印的複習包。",
        `${icon("calendar")}段考複習`,
        "exam",
      ) +
      `<div class="stack">${exams.length ? `<div class="exam-list">${cards}</div>` : examEditing === "new" ? "" : `<div class="empty">${Art.mascot("curious")}<h2>還沒有段考範圍</h2><p class="muted">段考快到了嗎？請家長選好這次考的課程和單字本。</p></div>`}${examEditing === "new" && !locked ? examFormHTML(st, null) : `<div class="actions center">${add}</div>`}</div>`;
    button("exam-add", () => {
      parentOnly();
      examEditing = "new";
      examListPage();
      const t = $("#exam-title");
      if (t) t.focus();
    });
    bindExamForm(st, null);
  }
  function examPage(id) {
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    let exam;
    try {
      exam = L.Exam.get(state, st.id, id);
    } catch (_) {
      main.innerHTML = `<div class="empty">${Art.mascot("curious")}<h2>找不到這次段考</h2><p class="muted">可能已經刪掉了，或是換了一個人在學習。</p><div class="actions center"><a class="button" href="#exam">看所有段考</a></div></div>`;
      return;
    }
    const now = new Date();
    const sc = L.Exam.scope(state, st.id, exam);
    const t = sc.totals;
    const pl = L.Exam.plan(sc, exam, now);
    const todayTodo = new Set(pl && pl.days !== 0 ? pl.todo.map((x) => x.courseId + "/" + x.chunkId) : []);
    const locked = Lock.required();
    const W = L.Exam.WORDS_MAX;
    const wrongQ = L.Exam.quizItems(sc, "wrong").length;
    const someQ = L.Exam.quizItems(sc, "all").length;
    // A 到 H 卷（js/packs.js）：範圍裡有對得上題型包的課程才出現，一個科目一份
    const paperHow = { 自然: "題目和圖都是用公式算出來的", 社會: "題目從課程內容整理成的表格配出來" };
    const paperRow = paperGroups(sc)
      .map(
        (g) =>
          `<div class="ep-row ep-paper"><div class="ep-text"><h3>${E(g.subject)} A 到 H 卷</h3><p class="muted">${g.packs.map((p) => `〈${E(p.title)}〉`).join("")}一卷 ${g.packs.reduce((n, p) => n + p.count, 0)} 題。${paperHow[g.subject] || "題目照課程內容出"}，八卷換不同的例子、難度一樣；答錯時會說可能卡在哪裡。</p></div><div class="actions paper-pick">${L.Packs.VERSIONS.map((v) => `<button type="button" class="secondary small" data-paper="${v}" data-subject="${E(g.subject)}" aria-label="${E(g.subject)} ${v} 卷">${v} 卷</button>`).join("")}<button type="button" class="quiet small" data-paper-print="${E(g.subject)}">${icon("print")}下載${E(g.subject)} A 到 H 卷和答案</button></div></div>`,
      )
      .join("");
    // 電影課：範圍裡的課程有做成電影課的，一門一列
    const filmRows = sc.courses
      .map((c) => filmOf(c.title))
      .filter((f, i, a) => f && a.indexOf(f) === i)
      .map(
        (f) =>
          `<div class="ep-row ep-film"><div class="ep-text"><h3>電影課〈${E(f.title)}〉</h3><p class="muted">${f.scenes.length} 場、約 ${f.minutes} 分鐘的一鏡到底動畫：先猜猜看，再看畫面演出答案；每一場最後有重點卡。</p></div><div class="actions"><a class="button secondary" href="${filmHref(f)}">${icon("play")}看電影課</a></div></div>`,
      )
      .join("");
    const tile = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
    const tiles = [
      t.concepts ? tile("學完的概念", `${t.done}<small> / ${t.concepts}</small>`) : "",
      t.questions ? tile("錯過的題目", `${t.wrong}<small> 題</small>`) : "",
      t.words ? tile("熟練的字", `${t.mastered}<small> / ${t.words}</small>`) : "",
    ].join("");
    const empty = !sc.courses.length && !sc.sets.length;
    const practice = empty
      ? `<div class="warn">範圍裡的課程和單字本都已經刪掉了，請家長重新選範圍。</div>`
      : `<section class="card exam-practice" aria-labelledby="ep-title"><h2 id="ep-title">${icon("pencil")}練一練</h2>${
          t.questions
            ? `<div class="ep-row"><div class="ep-text"><h3>練習題</h3><p class="muted">${wrongQ ? `有 ${t.wrong} 題之前答錯過，先練這些。` : t.fresh ? `還有 ${t.fresh} 題沒做過。` : "每一題都答過了，可以再練一次。"}答錯的題目會記下來。</p></div><div class="actions">${
                wrongQ ? `<button data-exam-quiz="wrong">${icon("refresh")}練錯過的題目（${wrongQ}）</button>` : ""
              }<button data-exam-quiz="all"${wrongQ ? ' class="secondary"' : ""}>${icon("play")}${someQ < t.questions ? `練 ${someQ} 題` : `全部 ${someQ} 題`}</button></div></div>`
            : ""
        }${
          t.words
            ? `<div class="ep-row"><div class="ep-text"><h3>單字</h3><p class="muted">${t.weak ? `還有 ${t.weak} 個字沒熟${t.wrongWords ? `，其中 ${t.wrongWords} 個在錯題本` : ""}。` : "每個字都熟練了！"}</p></div><div class="actions">${
                t.weak ? `<button data-exam-words="weak">${icon("cards")}${t.weak > W ? `練 ${W} 個還沒熟的字` : `練還沒熟的字（${t.weak}）`}</button>` : ""
              }<button data-exam-words="all"${t.weak ? ' class="secondary"' : ""}>${icon("play")}${t.words > W ? `練 ${W} 個字` : `全部單字（${t.words}）`}</button><a class="button quiet" href="#listen/${encodeURIComponent("exam:" + exam.id)}">${icon("headphones")}放著聽</a></div></div>`
            : ""
        }${filmRows}${paperRow}<div class="ep-row ep-print"><div class="ep-text"><h3>可列印的複習包</h3><p class="muted">重點整理、練習題、單字表和單字練習，最後一頁是答案；★ 是之前答錯過的。</p></div><div class="actions"><button id="exam-pack" class="secondary">${icon("print")}下載複習包</button></div></div></section>`;
    let no = 0;
    const review = sc.courses.length
      ? `<section class="exam-review" aria-labelledby="er-title"><div class="section-title"><h2 id="er-title">${icon("book")}重點整理</h2></div><p class="muted er-tip">先看標題，自己說說看是什麼意思，再打開看重點。</p>${sc.courses
          .map(
            (c) =>
              `<div class="card exam-course"><div class="ec-head"><h3>${E(c.subject)}｜${E(c.title)}</h3><p class="muted">學完 ${c.chunks.filter((x) => x.done).length} / ${c.chunks.length} 個概念${c.started ? "" : "・還沒開始這門課"}</p></div><ol class="exam-concepts">${c.chunks
                .map((ch) => {
                  no++;
                  const wrong = ch.questions.filter((x) => x.state === "wrong").length;
                  const ids = `data-course="${E(c.id)}" data-chunk="${E(ch.id)}"`;
                  const tags = ch.readOn
                    ? `<span class="ec-tag is-read">${icon("check")}讀懂了</span>`
                    : (todayTodo.has(c.id + "/" + ch.id) ? '<span class="ec-tag is-today">今天讀</span>' : "") + (ch.done ? "" : '<span class="ec-tag">還沒學</span>');
                  const foot = ch.readOn
                    ? `<div class="ec-foot is-read"><p>${icon("check")}${readDayText(ch.readOn)}讀懂了</p><button type="button" class="link-btn" data-exam-unread ${ids}>改回還沒讀懂</button></div>`
                    : `<div class="ec-foot"><button type="button" class="ec-read" data-exam-read ${ids}>${icon("check")}我讀懂了</button><p class="muted">讀完了，說得出是什麼意思，就按一下。</p></div>`;
                  return `<li><details class="exam-concept${ch.readOn ? " is-read" : ""}" ${ids}><summary><span class="ec-no">${ch.readOn ? icon("check") : no}</span><span class="ec-line"><span class="ec-title">${E(ch.title)}</span>${wrong ? `<span class="ec-tag is-wrong">錯 ${wrong} 題</span>` : ""}${tags}</span></summary><div class="ec-body"><p class="ec-core">${E(ch.core)}</p>${ch.example ? `<p class="ec-ex"><b>例子</b>${E(ch.example)}</p>` : ""}${
                    ch.misconceptions.length ? `<div class="ec-myth"><b>小心這些錯誤想法</b><ul>${ch.misconceptions.map((m) => `<li>${E(m)}</li>`).join("")}</ul></div>` : ""
                  }${ch.explanation ? `<div class="ec-mine"><b>我寫過的說明</b><p>${E(ch.explanation)}</p></div>` : ""}${foot}</div></details></li>`;
                })
                .join("")}</ol><p class="ec-link"><a href="#learn/${encodeURIComponent(c.id)}">到這門課複習 ${icon("arrow")}</a>${filmOf(c.title) ? `<a href="${filmHref(filmOf(c.title))}">${icon("play")}看電影課</a>` : ""}</p></div>`,
          )
          .join("")}</section>`
      : "";
    const STATUS = { wrong: "錯題本", new: "還沒練", learning: "練習中", mastered: "熟練" };
    const words = sc.sets.length
      ? `<section class="card exam-words" aria-labelledby="ew-title"><h2 id="ew-title">${icon("cards")}要考的單字</h2>${sc.sets
          .map(
            (x) =>
              `<h3>${E(x.title)}<small>${x.words.length} 個字</small></h3><ul class="ew-list">${x.words
                .map(
                  (w) =>
                    `<li class="ew s-${w.status}"><span class="ew-en" lang="en">${E(w.entry.word)}</span><small>${E(w.entry.zh)}</small><span class="visually-hidden">（${STATUS[w.status]}）</span>${speakButton(w.entry.word)}</li>`,
                )
                .join("")}</ul>`,
          )
          .join("")}<ul class="ew-legend" aria-hidden="true">${Object.entries(STATUS)
          .map(([k, v]) => `<li><i class="s-${k}"></i>${v}</li>`)
          .join("")}</ul></section>`
      : "";
    const editing = examEditing === exam.id && !locked;
    const parent = editing
      ? examFormHTML(st, exam)
      : `<section class="card exam-parent" aria-labelledby="xp-title"><h2 id="xp-title">${icon("family")}家長</h2>${
          locked
            ? `<p class="muted">要修改範圍或刪除，請先<a href="${unlockHref("exam/" + exam.id)}">${icon("lock")}輸入家長密碼</a>。</p>`
            : `<div class="actions"><button id="exam-edit" class="secondary">${icon("edit")}修改範圍</button><button id="exam-delete" class="quiet">${icon("trash")}刪除這次段考</button></div>`
        }</section>`;
    main.innerHTML =
      crumbTo("#exam", "所有段考") +
      pageHead(E(exam.title), `${examChip(exam, now)}<span class="exam-when">${[examDateText(exam), examScopeText(sc)].filter(Boolean).map(E).join("・")}</span>`, `${icon("calendar")}段考複習`) +
      `<div class="stack">${examTodayHTML(pl)}${tiles ? `<dl class="kid-stats exam-stats">${tiles}</dl>` : ""}${practice}${review}${words}${parent}</div>`;
    bindSpeak();
    bindExamRead(st, exam);
    main.querySelectorAll("[data-exam-quiz]").forEach((b) => (b.onclick = safe(() => startExamQuiz(st, exam, b.dataset.examQuiz))));
    main.querySelectorAll("[data-paper]").forEach((b) => (b.onclick = safe(() => startPaper(st, exam, b.dataset.paper, b.dataset.subject))));
    main.querySelectorAll("[data-paper-print]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const g = paperIds(st, exam, b.dataset.paperPrint);
          if (!g) throw Error("這次的範圍沒有可以出 A 到 H 卷的課程。");
          const name = [fileSafe(exam.title) || "段考", fileSafe(st.name), g.subject].filter(Boolean).join("-") + "-A到H卷.html";
          download(name, L.Packs.printHTML(g.ids, { title: exam.title }), "text/html;charset=utf-8");
          notice(`已下載${g.subject} A 到 H 卷和答案卷。用瀏覽器打開，按「A 卷」到「H 卷」就只印那一卷。`);
        })),
    );
    main.querySelectorAll("[data-exam-words]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const keys = L.Exam.wordKeys(L.Exam.scope(state, st.id, exam), b.dataset.examWords);
          if (!keys.length) throw Error("沒有要練的字了。");
          startVocab({ mode: "keys", keys, size: L.Exam.WORDS_MAX, back: { href: examHref(exam.id), label: "回到段考複習" } });
        })),
    );
    button("exam-pack", () => {
      download(L.ExamPack.filename(exam, st.name), L.ExamPack.create(state, st.id, exam, { date: new Date() }), "text/html;charset=utf-8");
      notice("已下載複習包。用瀏覽器打開，就可以列印。");
    });
    button("exam-edit", () => {
      parentOnly();
      examEditing = exam.id;
      examPage(exam.id);
      const f = $("#exam-form");
      if (f) {
        f.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
        $("#exam-title").focus({ preventScroll: true });
      }
    });
    button("exam-delete", () => {
      parentOnly();
      if (!confirm(`刪除「${exam.title}」？孩子的作答紀錄和單字紀錄都會留著。`)) return;
      mutate((s) => L.Exam.remove(s, st.id, exam.id));
      examEditing = null;
      L.Router.go("exam");
      notice(`已刪除「${exam.title}」。`);
    });
    bindExamForm(st, exam);
  }
  // 今天複習和重點整理：打開概念、我讀懂了、改回還沒讀懂
  function examConcept(cid, chid) {
    return main.querySelector(`details.exam-concept[data-course="${CSS.escape(cid)}"][data-chunk="${CSS.escape(chid)}"]`);
  }
  function bindExamRead(st, exam) {
    main.querySelectorAll("[data-exam-open]").forEach(
      (b) =>
        (b.onclick = () => {
          const d = examConcept(b.dataset.examOpen, b.dataset.chunk);
          if (!d) return;
          d.open = true;
          d.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
          d.querySelector("summary").focus({ preventScroll: true });
        }),
    );
    // 重畫以後回到同一個概念（收起來，看得到打勾）
    const back = (cid, chid) => {
      const d = examConcept(cid, chid);
      if (!d) return;
      d.scrollIntoView({ block: "nearest" });
      d.querySelector("summary").focus({ preventScroll: true });
    };
    main.querySelectorAll("[data-exam-read]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const cid = b.dataset.course,
            chid = b.dataset.chunk;
          const now = new Date();
          const stamped = mutate((s) => {
            const fresh = !L.Exam.isRead(L.Exam.get(s, st.id, exam.id), cid, chid);
            L.Exam.markRead(s, st.id, exam.id, cid, chid, now);
            L.Profiles.markActive(s, st.id);
            return fresh && L.Stamps ? L.Stamps.award(s, st.id, "course", now) : null;
          });
          const ex = L.Exam.get(state, st.id, exam.id);
          const sc = L.Exam.scope(state, st.id, ex);
          const pl = L.Exam.plan(sc, ex, now);
          const ch = sc.courses.find((c) => c.id === cid).chunks.find((x) => x.id === chid);
          const say = !pl || !pl.total
            ? ""
            : pl.read === pl.total
              ? "每個概念都讀懂了！"
              : pl.days !== 0 && pl.todo.length
                ? `今天還有 ${pl.todo.length} 個：「${pl.todo[0].title}」${pl.todo.length > 1 ? "等" : ""}。`
                : pl.days !== 0
                  ? "今天的份量讀完了，明天再繼續！"
                  : "";
          examPage(exam.id);
          back(cid, chid);
          const head = `讀懂了「${ch.title}」！${say}`;
          if (stamped) stampMoment(stamped, head);
          else notice(head);
        })),
    );
    main.querySelectorAll("[data-exam-unread]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const cid = b.dataset.course,
            chid = b.dataset.chunk;
          mutate((s) => L.Exam.unmarkRead(s, st.id, exam.id, cid, chid));
          examPage(exam.id);
          back(cid, chid);
          const d = examConcept(cid, chid);
          notice(`「${d ? d.querySelector(".ec-title").textContent : "這個概念"}」改回還沒讀懂，再讀一次吧。`);
        })),
    );
  }
  // 練習題：一次一題，答完馬上看對錯和解釋
  function startExamQuiz(st, exam, mode) {
    const items = L.Exam.quizItems(L.Exam.scope(state, st.id, exam), mode);
    if (!items.length) throw Error(mode === "wrong" ? "沒有答錯過的題目了。" : "這次的範圍沒有練習題。");
    examQuiz = {
      examId: exam.id,
      sid: st.id,
      mode,
      items: items.map((x) => ({ courseId: x.courseId, chunkId: x.chunkId, qid: x.q.id, state: x.state })),
      position: 0,
      results: [],
    };
    const path = "exam/" + exam.id + "/quiz";
    notice("");
    if (L.Router.current() === path) examQuizPage(exam.id);
    else L.Router.go(path);
  }
  // 從課程裡找出這一題（課程改過、題目不見了就給 null）
  function examQuestion(it) {
    const c = state.courses.find((x) => x.id === it.courseId);
    const ch = c && c.document.chunks.find((x) => x.id === it.chunkId);
    const q = ch && ch.quiz.find((x) => x.id === it.qid);
    return q ? { q, subject: c.document.course.subject, course: c.document.course.title, chunk: ch.title } : null;
  }
  const examAnswerLabel = (q) => (q.type === "true_false" ? (q.answer ? "是" : "否") : q.type === "multiple_choice" ? q.options[q.answer] : q.answer);
  function examQuizPage(id) {
    const st = currentStudent();
    if (!examQuiz || !st || examQuiz.sid !== st.id || examQuiz.examId !== id) {
      L.Router.go("exam/" + id);
      return;
    }
    const total = examQuiz.items.length;
    while (examQuiz.position < total && !examQuestion(examQuiz.items[examQuiz.position])) examQuiz.position++;
    if (examQuiz.position >= total) {
      examQuizSummary(id);
      return;
    }
    const it = examQuiz.items[examQuiz.position];
    const f = examQuestion(it);
    const q = f.q;
    const res = examQuiz.results[examQuiz.position] || null;
    const last = examQuiz.position === total - 1;
    const fresh = examQuiz.shown !== examQuiz.position;
    examQuiz.shown = examQuiz.position;
    if (fresh) examQuiz.shownAt = performance.now(); // 想了多久從這一題出現算起
    const pos = examQuiz.position + (res ? 1 : 0);
    const option = (o, j) => {
      const value = q.type === "true_false" ? o : j;
      const label = q.type === "true_false" ? (o ? "是" : "否") : o;
      const chosen = Boolean(res) && res.response === value;
      const key = Boolean(res) && value === q.answer;
      const cls = !res ? "" : chosen ? (res.correct ? " is-right" : " is-wrong") : key ? " is-key" : "";
      return `<label class="option${cls}"><input type="radio" name="eq" value="${E(String(value))}"${chosen ? " checked" : ""}${res ? " disabled" : ""}><span>${E(label)}</span>${key && !chosen ? `<b class="key-tag">${icon("check")}正確答案</b>` : ""}</label>`;
    };
    const field =
      q.type === "short_answer"
        ? `<label for="eq-text">我的回答</label><textarea id="eq-text"${res ? " readonly" : ""}>${res ? E(res.response) : ""}</textarea>`
        : `<div class="options" role="radiogroup" aria-labelledby="eq-q">${(q.type === "true_false" ? [true, false] : q.options).map(option).join("")}</div>`;
    const fb = !res
      ? ""
      : q.type === "short_answer"
        ? `<div class="tip"><strong>參考答案：</strong>${E(q.answer)}<br>${E(q.explanation)}<br><small>和你寫的比一比，意思一樣就對了。</small></div>`
        : res.correct
          ? `<div class="success has-cheer">${cheerHTML(res.cheer || (res.cheer = cheerSay({ streak: 1, who: st })), { fresh: Boolean(res.cheerNew) })}<p>${E(q.explanation)}</p></div>`
          : `<div class="warn"><strong>正確答案是「${E(examAnswerLabel(q))}」</strong><br>${E(q.explanation)}</div>`;
    if (fresh) window.scrollTo(0, 0);
    main.innerHTML = `<div class="vocab-quiz exam-quiz"><h1 class="visually-hidden">段考複習</h1><div class="quiz-top"><a class="quiz-close" href="${examHref(id)}" aria-label="結束練習" title="結束練習">${icon("x")}</a><div class="quiz-progress" role="progressbar" aria-label="練習進度" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${pos}" style="--value:${((pos / total) * 100).toFixed(1)}%"><span></span></div><span class="quiz-count">${examQuiz.position + 1} / ${total}</span><span class="quiz-who">${avatar(st)}${E(st.name)}</span></div><form id="eq-form" class="card vocab-question quiz-item exam-question${res ? " revealed" : ""}${fresh ? " enter" : ""}" tabindex="-1" aria-labelledby="eq-label eq-q"><p class="q-label" id="eq-label">${icon("book")}<span>${E(f.subject)}・${E(f.chunk)}</span>${it.state === "wrong" ? '<span class="eq-was">上次答錯</span>' : ""}</p><h2 class="eq-q" id="eq-q">${E(q.question)}</h2>${field}<div class="answer" id="eq-feedback" aria-live="polite">${fb}</div><div class="actions eq-actions">${
      res ? `<button type="button" id="eq-next" class="big">${last ? "看結果" : "下一題"} ${icon("arrow")}</button>` : `<button type="submit" class="big">${q.type === "short_answer" ? "看參考答案" : "確認答案"}</button>`
    }</div></form></div>`;
    const card = $("#eq-form");
    if (res && res.correct) examMark(card, res, st, examQuiz.position, total);
    card.onsubmit = safe((e) => {
      e.preventDefault();
      if (examQuiz.results[examQuiz.position]) return;
      let response;
      if (q.type === "short_answer") {
        response = $("#eq-text").value;
        if (!response.trim()) throw Error("先寫下你的回答，再看參考答案。");
      } else {
        const sel = card.querySelector('input[name="eq"]:checked');
        if (!sel) throw Error("先選一個答案，再按「確認答案」。");
        response = q.type === "true_false" ? sel.value === "true" : Number(sel.value);
      }
      const r = mutate((s) => {
        const out = L.Exam.answer(s, st.id, it.courseId, it.chunkId, it.qid, response, new Date());
        L.Profiles.markActive(s, st.id);
        return out;
      });
      notice("");
      examQuiz.run = examQuiz.run || cheerRun();
      // 問答題自己對答案，不算連對
      const ms = examQuiz.shownAt ? performance.now() - examQuiz.shownAt : 0;
      const cheer = r.correct === null ? null : cheerNext(examQuiz.run, r.correct, { who: st, again: it.state === "wrong", think: Cheer.isThink("quiz", ms), at: { i: examQuiz.position, n: examQuiz.items.length } });
      examQuiz.results[examQuiz.position] = { response, correct: r.correct, cheer, cheerNew: Boolean(cheer) };
      examQuizPage(id);
      const just = examQuiz.results[examQuiz.position];
      if (just && just.cheerNew) {
        just.cheerNew = false;
        cheerBurst($("#eq-feedback"), just.cheer);
      }
      const nx = $("#eq-next");
      if (nx) nx.focus({ preventScroll: true });
      const now = $("#eq-form");
      if (now) showResult(now, nx);
    });
    button("eq-next", () => {
      examQuiz.position += 1;
      examQuizPage(id);
      const next = $("#eq-form") || main.querySelector(".exam-summary h1");
      if (next) next.focus({ preventScroll: true });
    });
    if (fresh && !res) card.focus({ preventScroll: true });
  }
  // ---------- A 到 H 卷（2026-12-09，js/packs.js）：照 ChemFig Studio 的做法，題目和圖用公式算 ----------
  let paperRun = null; // { examId, sid, version, subject, ids, questions, position, results: [{ choice, correct }] }
  const paperPacks = (sc) => (L.Packs && sc ? L.Packs.forCourses(sc.courses) : []);
  // 一個科目一份卷子：[{ subject, packs }]，照題型包的順序
  function paperGroups(sc) {
    const groups = [];
    for (const p of paperPacks(sc)) {
      const g = groups.find((x) => x.subject === p.subject);
      if (g) g.packs.push(p);
      else groups.push({ subject: p.subject, packs: [p] });
    }
    return groups;
  }
  const paperIds = (st, exam, subject) => {
    const groups = paperGroups(L.Exam.scope(state, st.id, exam));
    const g = groups.find((x) => x.subject === subject) || groups[0];
    return g ? { subject: g.subject, ids: g.packs.map((p) => p.id) } : null;
  };
  const paperPath = (id, version, subject) => `exam/${id}/paper/${version}/${encodeURIComponent(subject)}`;
  const fileSafe = (t) => String(t).replace(/[^\p{L}\p{N} ._-]/gu, "").trim();
  function startPaper(st, exam, version, subject) {
    const g = paperIds(st, exam, subject);
    if (!g) throw Error("這次的範圍沒有可以出 A 到 H 卷的課程。");
    paperRun = { examId: exam.id, sid: st.id, version, subject: g.subject, ids: g.ids, questions: L.Packs.paper(g.ids, version).questions, position: 0, results: [] };
    notice("");
    const path = paperPath(exam.id, version, g.subject);
    if (L.Router.current() === path) paperPage(exam.id, version, g.subject);
    else L.Router.go(path);
  }
  function paperPage(id, version, subject) {
    const st = currentStudent();
    let exam = null;
    try {
      exam = st ? L.Exam.get(state, st.id, id) : null;
    } catch (_) {
      exam = null;
    }
    if (!exam || !L.Packs || !L.Packs.VERSIONS.includes(version)) {
      L.Router.go(exam ? "exam/" + id : "exam");
      return;
    }
    if (!paperRun || paperRun.sid !== st.id || paperRun.examId !== id || paperRun.version !== version || (subject && paperRun.subject !== subject)) {
      // 直接打開網址（例如重新整理）：從第一題重新開始這一卷
      const g = paperIds(st, exam, subject);
      if (!g) {
        L.Router.go("exam/" + id);
        return;
      }
      paperRun = { examId: id, sid: st.id, version, subject: g.subject, ids: g.ids, questions: L.Packs.paper(g.ids, version).questions, position: 0, results: [] };
    }
    const run = paperRun;
    const total = run.questions.length;
    if (run.position >= total) {
      paperSummary(exam);
      return;
    }
    const q = run.questions[run.position];
    const res = run.results[run.position] || null;
    const last = run.position === total - 1;
    const fresh = run.shown !== run.position;
    run.shown = run.position;
    if (fresh) run.shownAt = performance.now();
    const pos = run.position + (res ? 1 : 0);
    const option = (o, j) => {
      const chosen = Boolean(res) && res.choice === j;
      const key = Boolean(res) && j === q.answer;
      const cls = !res ? "" : chosen ? (res.correct ? " is-right" : " is-wrong") : key ? " is-key" : "";
      return `<label class="option${cls}"><input type="radio" name="pq" value="${j}"${chosen ? " checked" : ""}${res ? " disabled" : ""}><span>${E(o)}</span>${key && !chosen ? `<b class="key-tag">${icon("check")}正確答案</b>` : ""}</label>`;
    };
    const steps = `<details class="pk-steps"${res && !res.correct ? " open" : ""}><summary>怎麼算的</summary><ol>${q.steps.map((x) => `<li>${E(x)}</li>`).join("")}</ol></details>`;
    const fb = !res
      ? ""
      : res.correct
        ? `<div class="success has-cheer">${cheerHTML(res.cheer, { fresh: Boolean(res.cheerNew) })}<p>${E(q.explain)}</p>${steps}</div>`
        : `<div class="warn"><strong>正確答案是「${E(q.options[q.answer])}」</strong><p class="pk-why">你選的答案，可能是：${E(q.wrong[res.choice])}</p><p>${E(q.explain)}</p>${steps}</div>`;
    const pack = L.Packs.PACKS.find((p) => p.id === q.pack);
    if (fresh) window.scrollTo(0, 0);
    // 圖是 js/packs.js 從數字畫出來的 SVG 或表格（裡面的文字都已經跳脫）
    main.innerHTML = `<div class="vocab-quiz exam-quiz paper-quiz"><h1 class="visually-hidden">段考練習卷</h1><div class="quiz-top"><a class="quiz-close" href="${examHref(id)}" aria-label="結束練習" title="結束練習">${icon("x")}</a><div class="quiz-progress" role="progressbar" aria-label="練習進度" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${pos}" style="--value:${((pos / total) * 100).toFixed(1)}%"><span></span></div><span class="quiz-count">${run.position + 1} / ${total}</span><span class="quiz-who">${avatar(st)}${E(st.name)}</span></div><form id="pq-form" class="card vocab-question quiz-item exam-question${res ? " revealed" : ""}${fresh ? " enter" : ""}" tabindex="-1" aria-labelledby="pq-label pq-q"><p class="q-label" id="pq-label">${icon("pencil")}<span>${E(run.subject)} ${E(version)} 卷・${E(pack ? `〈${pack.title}〉` : "")}</span></p><h2 class="eq-q" id="pq-q">${E(q.prompt)}</h2>${q.figure ? `<div class="pk-figure">${q.figure}</div>` : ""}<div class="options" role="radiogroup" aria-labelledby="pq-q">${q.options.map(option).join("")}</div><div class="answer" id="pq-feedback" aria-live="polite">${fb}</div><div class="actions eq-actions">${
      res ? `<button type="button" id="pq-next" class="big">${last ? "看結果" : "下一題"} ${icon("arrow")}</button>` : `<button type="submit" class="big">確認答案</button>`
    }</div></form></div>`;
    const card = $("#pq-form");
    if (res && res.correct) examMark(card, res, st, run.position, total);
    card.onsubmit = safe((e) => {
      e.preventDefault();
      if (run.results[run.position]) return;
      const sel = card.querySelector('input[name="pq"]:checked');
      if (!sel) throw Error("先選一個答案，再按「確認答案」。");
      const choice = Number(sel.value),
        correct = choice === q.answer;
      run.streak = run.streak || cheerRun();
      const cheer = cheerNext(run.streak, correct, { who: st, think: Cheer.isThink("quiz", run.shownAt ? performance.now() - run.shownAt : 0), at: { i: run.position, n: total } });
      const now = (run.results[run.position] = { choice, correct, cheer, cheerNew: Boolean(cheer) });
      notice("");
      paperPage(id, version, run.subject);
      if (now.cheerNew) {
        now.cheerNew = false;
        cheerBurst($("#pq-feedback"), cheer);
      }
      const nx = $("#pq-next");
      if (nx) nx.focus({ preventScroll: true });
      showResult($("#pq-form"), nx);
    });
    button("pq-next", () => {
      run.position += 1;
      paperPage(id, version, run.subject);
      const next = $("#pq-form") || main.querySelector(".paper-summary h1");
      if (next) next.focus({ preventScroll: true });
    });
    if (fresh && !res) card.focus({ preventScroll: true });
  }
  function paperSummary(exam) {
    const run = paperRun;
    const total = run.questions.length;
    const right = run.results.filter((r) => r && r.correct).length;
    const misses = run.questions.map((q, i) => ({ q, r: run.results[i] })).filter((x) => x.r && !x.r.correct);
    // 可能卡住的地方：同一種錯誤合在一起
    const why = new Map();
    for (const x of misses) {
      const w = x.q.wrong[x.r.choice];
      why.set(w, (why.get(w) || 0) + 1);
    }
    const VS = L.Packs.VERSIONS;
    const next = VS[(VS.indexOf(run.version) + 1) % VS.length];
    window.scrollTo(0, 0);
    const fresh = !run.seen;
    run.seen = true;
    const best = run.streak ? run.streak.best : 0,
      proud = [];
    if (right === total) proud.push({ id: "perfect", word: "", text: `${total} 題全部答對`, tell: `${run.version} 卷 ${total} 題，你全部答對` });
    else if (best >= 3) proud.push({ id: "streak", word: "", text: `連續答對 ${best} 題`, tell: `${run.version} 卷，你連續答對 ${best} 題` });
    if (misses.length >= 2) proud.push({ id: "finish", word: "", text: `錯了 ${misses.length} 題，還是一路做到最後`, tell: `錯了 ${misses.length} 題，你還是一路做到最後` });
    main.innerHTML = `<div class="vocab-quiz"><section class="card vocab-summary paper-summary"><h1 tabindex="-1">${E(run.subject)} ${E(run.version)} 卷：答對 ${right} / ${total} 題</h1><p class="muted">${
      misses.length ? "下面是答錯的題目和可能卡住的地方。換一卷再做，數字和例子都不一樣，做對了才是真的懂。" : "全部答對！換一卷試試看，數字和例子都不一樣。"
    }</p>${L.Joy.glad(proud, { fresh })}${
      why.size
        ? `<h2 class="pk-sub">可能卡住的地方</h2><ul class="pk-why-list">${[...why]
            .sort((a, b) => b[1] - a[1])
            .map(([w, n]) => `<li>${E(w)}${n > 1 ? `<b>×${n}</b>` : ""}</li>`)
            .join("")}</ul>`
        : ""
    }${
      misses.length
        ? `<h2 class="pk-sub">答錯的題目</h2><ol class="pk-miss">${misses
            .map((x) => {
              const fk = filmForKind(x.q.kind, x.q);
              return `<li><p>第 ${x.q.no} 題：${E(x.q.prompt)}</p><p class="muted">正確答案：${E(x.q.options[x.q.answer])}</p>${fk ? `<p><a class="film-chip small" href="${filmHref(fk.film, fk.si)}">${icon("play")}<span><small>電影課〈${E(fk.film.title)}〉第 ${fk.si + 1} 場</small><b>${E(fk.film.scenes[fk.si].title)}</b></span></a></p>` : ""}</li>`;
            })
            .join("")}</ol>`
        : ""
    }<div class="actions"><button type="button" id="pq-again" class="secondary">${icon("refresh")}這一卷再做一次</button><button type="button" id="pq-next-paper" class="big">${icon("play")}做${E(run.subject)} ${next} 卷</button><a class="button quiet" href="${examHref(exam.id)}">回到段考複習</a></div></section></div>`;
    main.querySelector(".paper-summary h1").focus({ preventScroll: true });
    const st = currentStudent();
    button("pq-again", () => startPaper(st, exam, run.version, run.subject));
    button("pq-next-paper", () => startPaper(st, exam, next, run.subject));
  }
  // 段考複習、練習卷答對了：紅筆圈起來，一顆星星飛到上面的進度
  function examMark(card, res, st, at, total) {
    const on = card.querySelector(".option.is-right");
    L.Joy.mark(on, { fresh: Boolean(res.cheerNew) });
    if (res.cheerNew && cheerTone(st) === "kid") L.Joy.hop(on, main.querySelector(".quiz-progress"), `${((at / total) * 100).toFixed(1)}%`, `${(((at + 1) / total) * 100).toFixed(1)}%`);
  }
  // 段考複習做完，值得高興的事
  function examGlad(rows, graded, right, fresh) {
    const back = rows.filter((x) => x.it.state === "wrong" && x.r.correct).length,
      miss = graded.length - right,
      best = examQuiz.run ? examQuiz.run.best : 0,
      list = [];
    const add = (id, text, tell = text) => list.push({ id, word: "", text, tell });
    if (back) add("again", `以前錯過的，今天答對了 ${back} 題`);
    if (graded.length >= 3 && !miss) add("perfect", `${graded.length} 題全部答對`);
    else if (best >= 5) add("streak", `連續答對 ${best} 題`);
    if (miss >= 2 && list.length < 2) add("finish", `錯了 ${miss} 題，還是一路做到最後`, `錯了 ${miss} 題，你還是一路做到最後`);
    const hard = rows.find((x) => x.r.correct === false) || rows[0];
    return L.Joy.glad(list, { fresh, ask: hard ? `「${hard.f.chunk}」在講什麼？用你的話說給我聽` : "" });
  }
  function examQuizSummary(id) {
    const rows = examQuiz.items
      .map((it, i) => ({ it, r: examQuiz.results[i], f: examQuestion(it) }))
      .filter((x) => x.r && x.f);
    const graded = rows.filter((x) => x.r.correct !== null);
    const right = graded.filter((x) => x.r.correct).length;
    const wrong = graded.length - right;
    const open = rows.length - graded.length;
    // 結果的等級（標題換著說、獎牌、慶祝的樣子）：同一次結果只挑一次
    const tierE = graded.length ? examQuiz.tierE || (examQuiz.tierE = Cheer.tier(right, graded.length, cheerTone())) : null;
    const title = tierE ? tierE.title : "練習完成！";
    const message = wrong
      ? "答錯的題目記下來了，下次按「練錯過的題目」會先練這些。"
      : graded.length
        ? "這些題目都會了，考試的時候也這樣想就對了。"
        : "和參考答案比一比，意思一樣就對了。";
    window.scrollTo(0, 0);
    const celebrate = !examQuiz.celebrated;
    examQuiz.celebrated = true;
    main.innerHTML = `<div class="vocab-quiz"><section class="card vocab-summary exam-summary"><div class="summary-hero">${tierE && tierE.medal ? medalHTML(tierE, celebrate) : Art.stamp(graded.length && !wrong ? "滿分" : "完成")}<h1 tabindex="-1">${title}</h1>${graded.length ? `<p class="summary-score">答對 <span class="num">${right}</span> / ${graded.length} 題</p>` : ""}${bestStreakHTML(examQuiz.run ? examQuiz.run.best : 0)}${open ? `<p class="muted" style="margin:0">${graded.length ? "另外 " : ""}${open} 題問答題自己對了答案。</p>` : ""}<p class="muted" style="margin:0">${message}</p></div>${examGlad(rows, graded, right, celebrate)}<ul class="vocab-results exam-results">${rows
      .map((x) => {
        const ok = x.r.correct === null ? "open" : x.r.correct ? "ok" : "no";
        return `<li class="${ok}"><span class="r-mark" role="img" aria-label="${ok === "ok" ? "答對" : ok === "no" ? "答錯" : "自己對答案"}">${icon(ok === "ok" ? "check" : ok === "no" ? "x" : "eye")}</span><span class="r-word"><span class="r-q">${E(x.f.q.question)}</span><span class="zh">${E(x.f.chunk)}</span></span></li>`;
      })
      .join("")}</ul><div class="actions">${wrong ? `<button id="eq-retry" class="big">${icon("refresh")}再練一次錯的題目</button>` : ""}<a class="button secondary${wrong ? "" : " big"}" href="${examHref(id)}">回到段考複習</a></div></section></div>`;
    if (celebrate && tierE) party(main.querySelector(".summary-hero"), tierE.party, tierE.confetti);
    main.querySelector(".exam-summary h1").focus({ preventScroll: true });
    button("eq-retry", () => {
      examQuiz = {
        ...examQuiz,
        items: graded.filter((x) => !x.r.correct).map((x) => ({ ...x.it, state: "wrong" })),
        position: 0,
        results: [],
        shown: null,
      };
      examQuizPage(id);
    });
  }
  // 家長專區的孩子卡片：段考複習的入口
  function examKidLine(k) {
    if (!L.Exam || L.Profiles.isAdult(k)) return "";
    const now = new Date();
    const ex = L.Exam.next(state, k.id, now);
    const t = ex && L.Exam.scope(state, k.id, ex).totals;
    return `<p class="kid-exam">${icon("calendar")}<span>${ex ? `段考複習：${E(ex.title)}（${E(L.Exam.countdown(ex, now))}${t.concepts ? `・複習了 ${t.read} / ${t.concepts} 個概念` : ""}）` : "段考快到了？"}</span><button type="button" class="link-btn" data-kid-exam="${E(k.id)}">${ex ? "打開" : "整理段考範圍"}</button></p>`;
  }
  // ---------- 集章本（js/stamps.js） ----------
  // 蓋了章：說一聲，有設獎勵時說還差幾個
  // 這個章讓說說拿到的新衣服（小孩才有）
  function newWear(res) {
    const st = currentStudent();
    return res && st && L.Stamps && !L.Profiles.isAdult(st) ? L.Stamps.unlockedAt(res.total) : [];
  }
  function stampNotice(res, head = "") {
    if (!res) return;
    const g = res.goal;
    const got = newWear(res);
    notice(
      head +
        `蓋了一個「${res.label}」章！` +
        (g ? (res.reached ? `集滿 ${g.n} 個章了，請家長兌換「${g.prize}」。` : g.got < g.n ? `離「${g.prize}」還差 ${g.n - g.got} 個。` : "") : `這個月有 ${res.month} 個章。`) +
        (got.length ? `說說有新衣服了：${got.map((x) => x.name).join("、")}！` : ""),
    );
  }
  // 蓋章的那一刻：印章蓋下去的動畫，集滿時多一點慶祝。只是畫面上的效果（aria-hidden），
  // 螢幕閱讀器讀的是畫面下方的提示訊息。點一下、按 Esc、換頁或幾秒後就消失；系統設定「減少動態效果」時不播動畫。
  function stampMoment(res, head = "") {
    stampNotice(res, head);
    if (!res) return;
    // 畫面上已經有大大的印章：下方的提示訊息只留給螢幕閱讀器
    const note = $("#notice");
    if (note) note.classList.add("is-behind");
    const old = document.querySelector(".stamp-moment");
    if (old) old.remove();
    const g = res.goal;
    const sub = res.reached
      ? `集滿 ${g.n} 個章了！請家長兌換「${E(g.prize)}」。`
      : g && g.got < g.n
        ? `離「${E(g.prize)}」還差 ${g.n - g.got} 個`
        : `這個月第 ${res.month} 個章`;
    const COLORS = ["var(--coral)", "var(--sky)", "var(--leaf)", "#efbc45"];
    const bits = res.reached
      ? Array.from({ length: 18 }, (_, i) => `<i style="--a:${i * 20}deg;--d:${110 + (i % 3) * 36}px;--c:${COLORS[i % 4]}"></i>`).join("")
      : "";
    const el = document.createElement("div");
    el.className = "stamp-moment" + (res.reached ? " is-reached" : "");
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<div class="sm-card"><span class="sm-burst">${bits}</span><span class="sm-stamp ds-${res.type}">${icon(STAMP_ICON[res.type])}<b>${E(res.label)}</b></span><p class="sm-title">${res.reached ? "集滿了！" : `蓋了一個「${E(res.label)}」章`}</p><p class="sm-sub">${sub}</p>${newWear(res).length ? `<p class="sm-new"><span class="sm-new-pic">${Art.mascot("cheer", "", { x: newWear(res)[0].id })}</span><span>說說有新衣服了：<b>${newWear(res).map((x) => E(x.name)).join("、")}</b>！到集章本換上。</span></p>` : ""}</div>`;
    document.body.append(el);
    let done = false;
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    function close() {
      if (done) return;
      done = true;
      document.removeEventListener("keydown", onKey);
      el.classList.add("is-out");
      setTimeout(() => el.remove(), 260);
    }
    el.addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    setTimeout(close, res.reached ? 3600 : 2200);
  }
  let stampView = null; // 集章本正在看的月份 { year, month }
  // 一天裡的小章：每種章一個顏色、一個圖示（每日新字是鉛筆、單字是字卡、課程是書、每週任務是旗子）
  const STAMP_ICON = { daily: "pencil", vocab: "cards", course: "book", quest: "flag", write: "pencil", unit: "blocks", hear: "headphones", story: "book", field: "leaf" };
  const dayStamp = (t) => `<span class="day-stamp ds-${t}" aria-hidden="true">${icon(STAMP_ICON[t])}</span>`;
  function stampsPage() {
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const now = new Date();
    if (!stampView || stampView.sid !== st.id) stampView = { sid: st.id, year: now.getFullYear(), month: now.getMonth() };
    const { year, month } = stampView;
    const S = L.Stamps;
    const rec = (state.stamps && state.stamps[st.id]) || {};
    // 大人自己學：只有集章的日曆，沒有家長設的獎勵
    const adult = L.Profiles.isAdult(st);
    const goal = adult ? null : rec.goal || null;
    const cells = S.month(state, st.id, year, month, now);
    const first = S.firstMonth(state, st.id);
    const canPrev = first ? year * 12 + month > first.year * 12 + first.month : false;
    const canNext = year * 12 + month < now.getFullYear() * 12 + now.getMonth();
    const monthTotal = cells.reduce((n, c) => n + (c ? c.types.length : 0), 0);
    const weekday = "日一二三四五六";
    const grid = cells
      .map((c) =>
        !c
          ? '<li class="sd is-pad" aria-hidden="true"></li>'
          : `<li class="sd${c.today ? " is-today" : ""}${c.future ? " is-future" : ""}${c.types.length ? " has-stamp" : ""}" aria-label="${month + 1} 月 ${c.day} 日${c.types.length ? "：" + c.types.map((t) => S.NAME[t]).join("、") : ""}"><span class="sd-n" aria-hidden="true">${c.day}</span>${c.types.length ? `<span class="sd-stamps" aria-hidden="true">${c.types.map(dayStamp).join("")}</span>` : ""}</li>`,
      )
      .join("");
    const goalHTML = goal
      ? `<section class="card stamp-goal${goal.got >= goal.n ? " is-reached" : ""}" aria-labelledby="sg-title">${goal.got >= goal.n ? Art.stamp("集滿") : ""}<p class="sg-label">${icon("star")}集滿 ${goal.n} 個章，可以換</p><h2 id="sg-title">${E(goal.prize)}</h2><div class="sg-bar" role="progressbar" aria-label="集章的進度" aria-valuemin="0" aria-valuemax="${goal.n}" aria-valuenow="${Math.min(goal.got, goal.n)}" style="--value:${Math.min(100, (goal.got / goal.n) * 100).toFixed(1)}%"><span></span></div><p class="sg-count"><b>${Math.min(goal.got, goal.n)}</b> / ${goal.n} 個章${goal.got >= goal.n ? "・集滿了！請家長兌換。" : `・還差 ${goal.n - goal.got} 個`}</p></section>`
      : "";
    // 說說的衣櫃：照真的集章數拿到；點一下穿上、再點一下脫下（每個部位一樣）
    const wd = adult ? null : S.wardrobe(state, st.id);
    const wardrobeHTML = wd
      ? `<section class="card wardrobe" aria-labelledby="wd-title"><div class="wd-head"><span class="wd-me" aria-hidden="true">${Art.mascot("proud")}</span><div><h2 id="wd-title">${icon("hanger")}說說的衣櫃</h2><p class="muted">集到的章越多，說說能穿戴的東西越多。頭上、臉上、脖子各穿一樣；點一下穿上，再點一下脫下。</p><p class="wd-next">${wd.next ? `已經有 <b>${wd.total}</b> 個章，再集 <b>${wd.next.left}</b> 個可以拿到「${E(wd.next.name)}」。` : `已經有 <b>${wd.total}</b> 個章，衣櫃裡的東西全部拿到了！`}</p></div></div><ul class="wd-items">${wd.items
          .map(
            (x) =>
              `<li><button type="button" class="wd-item${x.got ? "" : " is-locked"}${x.on ? " is-on" : ""}" data-wear="${x.id}" aria-pressed="${x.on}"${x.got ? "" : " disabled"}><span class="wd-pic" aria-hidden="true">${Art.mascot("hello", "", { [x.slot]: x.id })}</span><span class="wd-name">${E(x.name)}</span><span class="wd-need">${x.got ? (x.on ? `${icon("check")}穿著` : S.SLOT_NAME[x.slot]) : `${icon("lock")}集滿 ${x.need} 個章`}</span></button></li>`,
          )
          .join("")}</ul></section>`
      : "";
    const locked = Lock.required();
    const history = Array.isArray(rec.done) && rec.done.length
      ? `<div class="stamp-history"><h3>兌換過的獎勵</h3><ul>${rec.done
          .slice(0, 5)
          .map((x) => `<li><span>${E(new Date(x.at).toLocaleDateString("zh-TW", { month: "numeric", day: "numeric" }))}</span>${E(x.prize)}<small>（${x.n} 個章）</small></li>`)
          .join("")}</ul></div>`
      : "";
    const parent = locked
      ? `<p class="muted">家長可以設定「集滿幾個章換什麼獎勵」。<a href="${unlockHref("stamps")}">${icon("lock")}家長解鎖後設定</a></p>`
      : `<form id="stamp-goal-form" class="stamp-goal-form"><p class="sgf-row"><label for="sg-n">集滿</label><input id="sg-n" type="number" inputmode="numeric" min="${S.GOAL_MIN}" max="${S.GOAL_MAX}" value="${goal ? goal.n : 20}"><span>個章，可以換</span><label for="sg-prize" class="visually-hidden">獎勵</label><input id="sg-prize" maxlength="${S.PRIZE_MAX}" autocomplete="off" placeholder="例如：去吃冰淇淋" value="${goal ? E(goal.prize) : ""}"></p><div class="actions"><button type="submit" class="secondary">${icon("save")}${goal ? "更新獎勵" : "設定獎勵"}</button>${goal && goal.got >= goal.n ? `<button type="button" id="stamp-redeem">${icon("check")}兌換了</button>` : ""}${goal ? `<button type="button" class="quiet" id="stamp-goal-clear">取消獎勵</button>` : ""}</div><p class="muted">改了要集的數目或獎勵，會從 0 開始重新集；兌換以後，多集的章會留到下一次。</p></form>`;
    main.innerHTML =
      `<header class="page-head st-head"><div><h1>${ph(`${E(st.name)}的集章本`)}</h1><p class="lead">做完一件事，就蓋一個章。同一天、同一種只蓋一個。</p></div>${L.PlayArt.stampsHTML(S.TYPES.filter((k) => k !== "hear" || (state.tots && state.tots[st.id])), S.month(state, st.id, now.getFullYear(), now.getMonth(), now).find((c) => c && c.today)?.types || [], S.NAME)}</header>` +
      `<div class="stack">${goalHTML}${wardrobeHTML}<section class="card stamp-month" aria-labelledby="sm-title"><div class="sm-head"><button type="button" class="icon-btn secondary" id="stamp-prev" aria-label="上一個月"${canPrev ? "" : " disabled"}>${icon("back")}</button><h2 id="sm-title">${year} 年 ${month + 1} 月</h2><button type="button" class="icon-btn secondary" id="stamp-next" aria-label="下一個月"${canNext ? "" : " disabled"}>${icon("arrow")}</button></div><p class="sm-total">這個月 <b>${monthTotal}</b> 個章・全部 ${S.total(state, st.id)} 個</p><div class="sm-week" aria-hidden="true">${Array.from(weekday, (d) => `<span>${d}</span>`).join("")}</div><ol class="stamp-grid">${grid}</ol><ul class="stamp-legend">${S.TYPES.map((t) => `<li>${dayStamp(t)}${S.NAME[t]}</li>`).join("")}</ul></section>${adult ? "" : `<section class="card stamp-parent" aria-labelledby="sp-title"><h2 id="sp-title">${icon("family")}家長：獎勵</h2>${parent}${history}</section>`}</div>`;
    main.querySelectorAll("[data-wear]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const id = b.dataset.wear;
          const it = S.WEAR.find((x) => x.id === id);
          const on = S.wearing(state, st.id)[it.slot] !== id;
          mutate((s) => S.setWear(s, st.id, id, on));
          Art.setWear(currentWear());
          stampsPage();
          notice(on ? `說說戴上了「${it.name}」！` : `說說拿下了「${it.name}」。`);
          const again = main.querySelector(`[data-wear="${id}"]`);
          if (again) again.focus({ preventScroll: true });
        })),
    );
    button("stamp-prev", () => {
      stampView.month -= 1;
      if (stampView.month < 0) {
        stampView.month = 11;
        stampView.year -= 1;
      }
      stampsPage();
    });
    button("stamp-next", () => {
      stampView.month += 1;
      if (stampView.month > 11) {
        stampView.month = 0;
        stampView.year += 1;
      }
      stampsPage();
    });
    const form = $("#stamp-goal-form");
    if (form)
      form.onsubmit = safe((e) => {
        e.preventDefault();
        parentOnly();
        const g = mutate((s) => L.Stamps.setGoal(s, st.id, $("#sg-n").value, $("#sg-prize").value));
        stampsPage();
        notice(`已設定：集滿 ${g.n} 個章，可以換「${g.prize}」。`);
      });
    button("stamp-redeem", () => {
      parentOnly();
      const r = mutate((s) => L.Stamps.redeem(s, st.id, new Date()));
      stampsPage();
      notice(`已兌換「${r.prize}」，重新開始集章。`);
    });
    button("stamp-goal-clear", () => {
      parentOnly();
      if (!confirm("取消這個獎勵？已經蓋的章會留著。")) return;
      mutate((s) => L.Stamps.clearGoal(s, st.id));
      stampsPage();
      notice("已取消獎勵，蓋的章都留著。");
    });
  }
  // ---------- 再念念看：「我念念看」時系統沒聽清楚的字（js/speak-log.js） ----------
  // 每個字可以聽發音、再念一次；連續念清楚 2 次就離開這一頁。
  function sayMeanings() {
    const map = new Map();
    const add = (entry) => {
      if (!entry || !entry.word || !entry.zh) return;
      const k = L.SpeakLog.wordKey(entry.word);
      if (k && !map.has(k)) map.set(k, entry.zh);
    };
    try {
      L.Vocab.bankIndex(state).forEach((x) => add(x.entry));
    } catch (_) {
      // 沒有單字本
    }
    try {
      if (L.Daily) L.Daily.index(state).forEach((x) => add(x.entry));
    } catch (_) {
      // 沒有每日新字
    }
    return map;
  }
  // 錄音檢查：念完聽不到自己的聲音時，一次試好幾種收音和播放的方法（js/mic-check.js），結果可以複製給我們
  let micReport = null;
  let micAnswers = {};
  function micCheckPage() {
    micReport = null;
    micAnswers = {};
    const head = pageHead(
      "檢查錄音",
      "「我念念看」念完聽不到自己的聲音時，用這裡檢查：一次試好幾種收音和播放的方法，看是哪一步出問題。檢查時的錄音只在這個畫面，不會存下來。",
      `${icon("mic")}錄音檢查`,
    );
    if (!L.MicCheck || !L.MicCheck.supported()) {
      main.innerHTML = head + `<section class="card"><p>這個瀏覽器不能錄音（沒有麥克風的功能，或網址不是 https／本機）。</p></section>`;
      return;
    }
    const tests = L.MicCheck.TESTS.map(
      ([k, label]) =>
        `<li class="mc-test" data-test="${k}"><span class="mc-name">${E(label)}</span><span class="mc-act"><button type="button" class="secondary small" data-mc-play="${k}">${icon("play")}播放</button><span class="mc-ans" role="group" aria-label="${E(label)}：聽得到嗎？"><button type="button" class="quiet small" data-mc-heard="yes" aria-pressed="false">聽得到</button><button type="button" class="quiet small" data-mc-heard="no" aria-pressed="false">聽不到</button></span></span><small class="mc-res" aria-live="polite"></small></li>`,
    ).join("");
    main.innerHTML =
      head +
      `<div class="stack mic-check"><section class="card"><h2>1. 對著麥克風說話</h2><p>按「開始檢查」，照畫面上的提示一直說話，大約 15 秒（設定是雲端辨識時再多 10 秒）。中間會播一次例句，播的時候先聽，播完再接著念。可以一直念這句：</p><p class="mc-say" lang="en">Hello, can you hear me? One, two, three.</p><div class="mc-run"><button type="button" class="big" id="mc-start">${icon("mic")}開始檢查</button><span class="mc-meter" aria-hidden="true"><span></span></span><span class="mc-time" id="mc-time"></span></div><p class="muted" id="mc-status" role="status"></p></section><section class="card" id="mc-play" hidden><h2>2. 播放測試</h2><p>一個一個按「播放」，再按「聽得到」或「聽不到」。</p><ol class="mc-tests">${tests}</ol></section><section class="card" id="mc-result" hidden><h2>3. 把結果傳給我們</h2><p>按「複製檢查結果」，貼到對話裡就好。結果只有瀏覽器和錄音的技術資料，沒有名字和學習內容。</p><div class="actions"><button type="button" id="mc-copy">${icon("copy")}複製檢查結果</button></div><details class="mc-details"><summary>看檢查結果</summary><pre id="mc-text"></pre></details></section></div>`;
    const meter = main.querySelector(".mc-meter span");
    const status = $("#mc-status");
    const refresh = () => {
      const pre = $("#mc-text");
      if (pre) pre.textContent = L.MicCheck.text(micReport, micAnswers);
    };
    button("mc-start", () => {
      const b = $("#mc-start");
      b.disabled = true;
      L.MicCheck.stopTest();
      status.textContent = "準備麥克風……";
      L.MicCheck.run({
        onPhase: (key) =>
          (status.textContent =
            {
              phase1: "第 1 步：請一直說話……",
              real1: "第 2 步（和我念念看一樣）：繼續念……",
              tts: "正在播例句：先聽，不用念……",
              real2: "第 3 步：例句播完了，馬上接著念……",
              sr1: "第 4 步（語音辨識一起聽）：繼續念……",
              sr2: "第 5 步（降噪關掉，語音辨識一起聽）：繼續念……",
            }[key] || ""),
        onTick: (left) => ($("#mc-time").textContent = left ? `${left}` : ""),
        onLevel: (v) => meter && meter.style.setProperty("--lv", String(Math.max(0.04, v))),
      })
        .then((rep) => {
          micReport = rep;
          micAnswers = {};
          const ph = rep.phases[0] || {};
          const heard = (x) => x && !x.err && x.rms > -70;
          status.textContent = ph.error
            ? `拿不到麥克風（${ph.error}）。請確認瀏覽器允許這個網站使用麥克風。`
            : heard(ph.A) || heard(ph.C)
              ? "收到聲音了。接著做播放測試。"
              : "幾乎沒有收到聲音。還是請做播放測試，再把結果傳給我們。";
          $("#mc-play").hidden = false;
          $("#mc-result").hidden = false;
          main.querySelectorAll(".mc-test").forEach((li) => {
            li.querySelector(".mc-res").textContent = "";
            li.querySelectorAll("[data-mc-heard]").forEach((x) => x.setAttribute("aria-pressed", "false"));
          });
          refresh();
        })
        .catch((err) => (status.textContent = "檢查失敗：" + (err && err.message ? err.message : err)))
        .finally(() => {
          b.disabled = false;
          b.innerHTML = `${icon("refresh")}再檢查一次`;
          $("#mc-time").textContent = "";
        });
    });
    main.querySelectorAll("[data-mc-play]").forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.mcPlay;
          const li = b.closest(".mc-test");
          const res = li.querySelector(".mc-res");
          res.textContent = "播放中……";
          L.MicCheck.play(k, micReport).then((r) => {
            res.textContent = r;
            micAnswers[k] = { ...(micAnswers[k] || {}), result: r };
            refresh();
          });
        }),
    );
    main.querySelectorAll("[data-mc-heard]").forEach(
      (b) =>
        (b.onclick = () => {
          const li = b.closest(".mc-test");
          const k = li.dataset.test;
          li.querySelectorAll("[data-mc-heard]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
          micAnswers[k] = { ...(micAnswers[k] || {}), heard: b.dataset.mcHeard };
          refresh();
        }),
    );
    button("mc-copy", () => {
      const t = L.MicCheck.text(micReport, micAnswers);
      const done = () => notice("複製好了，貼到對話裡就好。");
      const manual = () => {
        const d = main.querySelector(".mc-details");
        if (d) d.open = true;
        const pre = $("#mc-text");
        const r = document.createRange();
        r.selectNodeContents(pre);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        notice("沒辦法自動複製：結果已經選好，請按 ⌘C（或 Ctrl+C）複製。", true);
      };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, manual);
        else manual();
      } catch (_) {
        manual();
      }
    });
  }
  function sayPage() {
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const list = L.SpeakLog ? L.SpeakLog.tricky(state, st.id, 8) : [];
    const zh = list.length ? sayMeanings() : new Map();
    const head = pageHead(
      "這幾個字再念念看",
      "上次念的時候，系統沒聽清楚這些字。先聽一次發音，再按「我念念看」；連續念清楚 2 次，這個字就會離開這裡。",
      `${icon("mic")}再念念看`,
      "say",
    );
    if (!list.length) {
      main.innerHTML = `${head}<div class="empty">${Art.mascot("cheer")}<h2>每個字都念清楚了！</h2><p class="muted">之後「我念念看」系統沒聽清楚的字，會放到這裡。</p><div class="actions center"><a class="button" href="#home">回到今天</a></div></div>`;
      return;
    }
    const items = list
      .map(
        (x) =>
          `<li class="say-item"><div class="say-word"><strong lang="en">${E(x.word)}</strong>${zh.get(x.word) ? `<span class="say-zh">${E(zh.get(x.word))}</span>` : ""}<span class="say-count">沒聽清楚 ${x.m} 次${x.ok ? `・已經念清楚 ${x.ok} 次` : ""}</span></div><div class="listen-row">${speakButton(x.word, "聽發音")}${shadowHTML(x.word, "word", x.word)}</div></li>`,
      )
      .join("");
    main.innerHTML = `${head}${shadowReady() ? "" : '<p class="tip">這個瀏覽器不能錄音，可以先聽發音跟著念。</p>'}<ol class="say-list">${items}</ol><p class="say-back"><a href="#home">${icon("back")}回到今天</a></p>`;
    bindSpeak();
  }
  // ---------- 跟讀錄音（我念念看，js/shadow.js） ----------
  // 錄下自己念的，錄完馬上先播自己的、再播標準的發音。錄音只在這個畫面的記憶體，
  // 不存進資料、不送出；換頁時（render）丟掉，離開分頁時關掉麥克風。
  // 不能錄音的瀏覽器（沒有麥克風 API、直接開檔案的 Safari 等）不顯示這個按鈕。
  // 念完以後系統也聽一次（js/hear.js）：聲音檢查一定有；家長允許語音辨識時，再一個字一個字比對、給星星。
  const shadowReady = () => Boolean(L.Shadow && L.Shadow.supported());
  // 系統聽完的評價卡片：星星、每個字（沒聽清楚的字可以點來聽）、聽到的句子、聲音檢查、小提醒
  function hearCardHTML(ev) {
    const stars =
      ev.stars === null
        ? ""
        : `<span class="hear-stars" role="img" aria-label="${ev.stars} 顆星（最多 3 顆）">${[1, 2, 3]
            .map((i) => `<span class="hear-star${i <= ev.stars ? " on" : ""}">${icon("star")}</span>`)
            .join("")}</span>`;
    const many = ev.words && ev.words.filter((w) => w.status).length > 1;
    const wordLabel = (w) =>
      w.heard ? `${w.say}：系統聽成 ${w.heard}，點一下聽 ${w.say} 怎麼念` : `${w.say}：系統沒聽到，點一下聽怎麼念`;
    const words = many
      ? `<p class="hear-words" lang="en">${ev.words
          .map((w) =>
            !w.status || w.status === "ok"
              ? `<span class="hear-w${w.status ? " is-ok" : ""}">${E(w.text)}</span>`
              : `<button type="button" class="hear-w is-${w.status}" data-say="${E(w.say)}" title="${E(wordLabel(w))}" aria-label="${E(wordLabel(w))}">${E(w.text)}${icon("speaker")}</button>`,
          )
          .join(" ")}</p><p class="hear-heard">系統聽到：<span lang="en">${E(ev.transcript)}</span></p>`
      : "";
    const checks = ev.checks.length
      ? `<ul class="hear-checks">${ev.checks.map((c) => `<li class="${c.ok ? "is-ok" : "is-no"}">${icon(c.ok ? "check" : "info")}<span>${E(c.label)}</span></li>`).join("")}</ul>`
      : "";
    const tip = ev.tip ? `<p class="hear-tip">${icon("bulb")}<span>${E(ev.tip)}</span></p>` : "";
    const note = ev.note ? `<p class="hear-note">${E(ev.note)}</p>` : "";
    // 哪些是量出來的、哪些是語音辨識的看法（2026-11-24）
    const src =
      ev.checks.length || ev.stars !== null
        ? `<p class="hear-src">${icon("info")}<span>${ev.checks.length ? "聲音大小、快慢和停頓，是這台裝置量出來的。" : ""}${ev.stars !== null ? "星星看的是語音辨識有沒有聽懂每個字，不是發音分數。" : ""}</span></p>`
        : "";
    // 三顆星：說說跳出來替他高興，動作換著來；標題是系統聽到的結果，不換
    const great = ev.stars === 3;
    const look = great ? ev.look || (ev.look = cheerSay({ streak: 1, text: ev.title })) : null;
    return `<div class="hear-head${great ? " is-great is-new" : ""}">${great ? `<span class="hear-mascot" aria-hidden="true">${L.Joy.pic(look)}</span>` : ""}${stars}<strong class="hear-title">${E(ev.title)}</strong></div>${words}${checks}${tip}${note}${src}`;
  }
  // 念給螢幕閱讀器聽的一句話
  const hearSpoken = (ev) => `${ev.stars ? ev.stars + " 顆星。" : ""}${ev.title}${ev.tip || ""}`;
  // text：要念的英文；kind：word（最長 4 秒）或 sentence（最長 10 秒）；
  // focus：這次要練的字（記在「我念念看」的紀錄裡，沒念清楚時放進「再念念看」）
  function shadowHTML(text, kind = "sentence", focus = kind === "word" ? text : "") {
    if (!text || !shadowReady()) return "";
    return `<span class="shadow" data-shadow="${E(text)}" data-kind="${kind === "word" ? "word" : "sentence"}"${focus ? ` data-focus="${E(focus)}"` : ""}><button type="button" class="shadow-rec" aria-pressed="false">${icon("mic", "i-mic")}<span class="shadow-label">我念念看</span><span class="shadow-time" aria-hidden="true"></span></button><button type="button" class="shadow-play" hidden>${icon("play")}<span>對照聽</span></button><span class="visually-hidden" role="status" data-shadow-status></span></span>`;
  }
  function bindShadow(root = main) {
    if (!shadowReady()) return;
    // 畫面換成別的內容（例如按了「下一個字」）時，正在錄的那一段已經不在畫面上：停掉、不留
    if (L.Shadow.recording() && !document.querySelector(".shadow.is-rec")) L.Shadow.cancel();
    // 先確認這台裝置能不能在裝置上辨識英文（不用等）
    if (L.Hear) L.Hear.prepare();
    root.querySelectorAll(".shadow[data-shadow]").forEach((box) => {
      if (box.dataset.bound) return;
      box.dataset.bound = "1";
      const text = box.dataset.shadow;
      const kind = box.dataset.kind;
      const id = kind + ":" + text;
      const rec = box.querySelector(".shadow-rec");
      const again = box.querySelector(".shadow-play");
      const label = box.querySelector(".shadow-label");
      const time = box.querySelector(".shadow-time");
      const status = box.querySelector("[data-shadow-status]");
      let ticker = 0;
      let ticket = 0; // 每錄一次加一：上一次的評價晚到時不顯示
      const say = (s) => (status.textContent = s);
      // 評價卡片放在「聽例句」那一排（或單字答案）的下面
      const host = box.closest(".listen-row, .vocab-answer") || box;
      const cardEl = () => {
        const el = host.nextElementSibling;
        return el && el.classList.contains("hear-card") && el.dataset.for === id ? el : null;
      };
      const card = () => {
        let el = cardEl();
        if (el) return el;
        el = document.createElement("div");
        el.className = "hear-card";
        el.dataset.for = id;
        host.after(el);
        return el;
      };
      const clearCard = () => {
        const el = cardEl();
        if (el) el.remove();
      };
      const showCard = (ev) => {
        const el = card();
        el.classList.remove("is-wait");
        el.innerHTML = hearCardHTML(ev);
        if (ev.stars === 3) confetti(el.querySelector(".hear-head"), 20);
        el.querySelectorAll("[data-say]").forEach((b) => b.addEventListener("click", () => speak(b.dataset.say)));
      };
      // 念完：聲音檢查（在這台裝置上）和語音辨識的結果都好了，再給評價
      const evaluate = (clip, listening) => {
        const my = ++ticket;
        if (listening && listening.via) {
          const el = card();
          el.classList.add("is-wait");
          el.innerHTML = `<div class="hear-head"><span class="hear-dots" aria-hidden="true"><i></i><i></i><i></i></span><strong class="hear-title">系統正在聽你念的……</strong></div>`;
        }
        Promise.all([
          L.Shadow.samples(id)
            .then((x) => (x ? L.Hear.analyze(x.data, x.rate) : null))
            .catch(() => null),
          listening ? listening.stop().catch(() => null) : Promise.resolve(null),
        ]).then(([sound, rec]) => {
          if (my !== ticket || !L.Shadow.has(id)) return;
          // 停掉語音辨識以後才錄到聲音（Safari）：記下來，之後只錄音
          if (L.Hear.settle(listening, sound))
            notice("這個瀏覽器不能一邊錄你的聲音、一邊讓系統聽字。之後「我念念看」會先錄你的聲音，只檢查聲音。", true);
          const ev = L.Hear.judge({ text, kind, sound, rec, skip: listening ? listening.skip : null, auto: clip.auto });
          if (ev.empty) {
            clearCard();
            return;
          }
          L.Shadow.setNote(id, ev);
          // 記下這一次（次數、星星、沒聽清楚的字；不存錄音）
          const st = currentStudent();
          if (st && L.SpeakLog)
            try {
              mutate((s) => {
                if (L.SpeakLog.record(s, st.id, ev, box.dataset.focus ? [box.dataset.focus] : [], new Date()))
                  L.Profiles.markActive(s, st.id);
              });
            } catch (_) {
              // 存不了也不影響這次的評價
            }
          if (!box.isConnected) return;
          showCard(ev);
          say(hearSpoken(ev));
        });
      };
      const idle = () => {
        clearInterval(ticker);
        box.classList.remove("is-rec", "is-wait");
        box.style.removeProperty("--lv");
        rec.setAttribute("aria-pressed", "false");
        time.textContent = "";
        label.textContent = L.Shadow.has(id) ? "再念一次" : "我念念看";
        again.hidden = !L.Shadow.has(id);
      };
      // 先播自己念的，停一下，再播標準的發音。
      // 自己的錄音播不出來時說一聲，標準的發音照樣播；被打斷（換頁、按了別的聲音）時就停在那裡。
      const compare = () => {
        if (L.Shadow.recording()) L.Shadow.finish();
        L.Shadow.unlock();
        box.classList.add("is-playing");
        say("先播你念的，再播標準的發音。");
        L.Shadow.play(id).then((ok) => {
          box.classList.remove("is-playing");
          if (ok === null || !box.isConnected) return;
          if (!ok) {
            say("沒辦法播放剛剛的錄音，先聽標準的發音。");
            notice("沒辦法播放剛剛的錄音，先聽標準的發音。", true);
          }
          setTimeout(
            () => {
              if (box.isConnected) speak(text);
            },
            ok ? 350 : 0,
          );
        });
      };
      again.addEventListener("click", compare);
      rec.addEventListener("click", () => {
        // 在點擊裡先喚醒播放用的聲音（Safari 要這樣，錄完以後才播得出來）
        L.Shadow.unlock();
        if (L.Shadow.recording() === id) {
          L.Shadow.finish();
          return;
        }
        if (box.classList.contains("is-wait")) return;
        // 正在播的語音（例句）由 L.Shadow.record 停掉，等它停了才開麥克風（Safari 播語音時麥克風收不到聲音）
        ticket++;
        clearCard();
        box.classList.add("is-wait");
        label.textContent = "準備麥克風…";
        let listening = null;
        L.Shadow.record(id, {
          kind,
          onStart(limit, stream) {
            // 系統一起聽同一支麥克風（家長在家長專區設定；不能辨識時只做聲音檢查）
            if (L.Hear) listening = L.Hear.listen(text, { stream });
            const end = Date.now() + limit;
            box.classList.remove("is-wait");
            box.classList.add("is-rec");
            rec.setAttribute("aria-pressed", "true");
            label.textContent = "念好了";
            const left = () => (time.textContent = Math.max(0, Math.ceil((end - Date.now()) / 1000)) + " 秒");
            left();
            ticker = setInterval(left, 250);
            say("正在錄音，念完按「念好了」。");
          },
          onLevel(v) {
            box.style.setProperty("--lv", v.toFixed(2));
          },
          // 麥克風一直沒有聲音，要重新開一次：Safari 的語音辨識自己開麥克風時會這樣，
          // 第二次還是沒有聲音就先停掉語音辨識（這次只錄你的聲音）。回傳 true：語音辨識還在聽原本的麥克風
          onSilent(reason, n) {
            if (!L.Hear || !listening) return false;
            listening = L.Hear.release(listening, n);
            return Boolean(listening.via && L.Hear.shares());
          },
          // 錄音停下來、麥克風關掉之前：語音辨識先收尾；不要這段了就直接停
          onFinish(cancelled) {
            if (!listening) return;
            if (cancelled) listening.abort();
            else listening.stop();
          },
        })
          .then((clip) => {
            idle();
            if (!clip || !box.isConnected) {
              if (listening) listening.abort();
              return;
            }
            compare();
            if (L.Hear) evaluate(clip, listening);
          })
          .catch((err) => {
            if (listening) listening.abort();
            idle();
            const msg = L.Shadow.explain(err);
            say(msg);
            notice(msg, true);
          });
      });
      idle();
      // 同一段錄音的評價還在（例如切換了「一塊一塊學」）：照樣顯示
      if (L.Hear && L.Shadow.has(id) && L.Shadow.note(id)) showCard(L.Shadow.note(id));
    });
  }
  // 例句中把這個字加粗；找不到就原樣顯示。
  function exampleHTML(w) {
    const p = L.Vocab.clozeParts(w.example, w.word, false);
    return p
      ? `${E(p.before)}<strong>${E(p.answer)}</strong>${E(p.after)}`
      : E(w.example);
  }
  function wordRowHTML(w, recs, editable = true, showDistractors = editable, pick = null) {
    const k = L.Vocab.key(w.word);
    const status = recs
      ? L.Vocab.status(Object.prototype.hasOwnProperty.call(recs, k) ? recs[k] : null)
      : null;
    // 可以勾選時，字的前面有一個勾選框（pick 是目前勾選的 id）
    const box = pick
      ? `<label class="pick"><input type="checkbox" data-pick="${E(w.id)}"${pick.has(w.id) ? " checked" : ""}><span class="visually-hidden">勾選 ${E(w.word)}</span></label>`
      : "";
    return `<article class="word-row${pick && pick.has(w.id) ? " picked" : ""}" data-word-row="${E(w.id)}"><div class="word-head">${box}<strong class="en" lang="en">${E(w.word)}</strong>${w.pos ? `<span class="pos">${E(w.pos)}</span>` : ""}${speakButton(w.word)}${status ? `<span class="badge st-${status}">${statusText[status]}</span>` : ""}</div><span class="word-zh">${E(w.zh)}</span><p class="word-def" lang="en">${E(w.definition)}</p><p class="word-ex"><span lang="en">${exampleHTML(w)}</span>${w.example_zh ? `<small>${E(w.example_zh)}</small>` : ""}</p>${showDistractors && w.distractors.length ? `<p class="muted distractors">干擾選項：${w.distractors.map((d) => `<span lang="en">${E(d.word)}</span>${d.zh ? `（${E(d.zh)}）` : ""}`).join("、")}</p>` : ""}${editable ? `<div class="word-tools"><button class="secondary small" data-edit-word="${E(w.id)}" aria-expanded="false">${icon("edit")}修改</button><button class="quiet small" data-delete-word="${E(w.id)}" aria-label="刪除 ${E(w.word)}">${icon("trash")}刪除</button></div><div data-word-editor="${E(w.id)}"></div>` : ""}</article>`;
  }
  // 「熟練 3 · 學習中 2 · 錯題 2 · 還沒練 1」：每一項不在中間換行
  const statLine = (st) =>
    [
      ["熟練", st.mastered],
      ["學習中", st.learning],
      ["錯題", st.wrong],
      ["還沒練", st.new],
    ]
      .map(([k, v]) => `<span class="nowrap">${k} ${v}</span>`)
      .join(" · ");
  // 熟練度分段條：熟練／學習中／錯題／還沒練
  function segBarHTML(st) {
    const label = `熟練 ${st.mastered}、學習中 ${st.learning}、錯題 ${st.wrong}、還沒練 ${st.new}`;
    return `<div class="seg-bar" role="img" aria-label="${label}"><span class="s-mastered" style="--n:${st.mastered}"></span><span class="s-learning" style="--n:${st.learning}"></span><span class="s-wrong" style="--n:${st.wrong}"></span><span class="s-new" style="--n:${st.new}"></span></div>`;
  }
  const legendHTML = () =>
    '<ul class="legend" aria-hidden="true"><li><i class="s-mastered"></i>熟練</li><li><i class="s-learning"></i>學習中</li><li><i class="s-wrong"></i>錯題</li><li><i class="s-new"></i>還沒練</li></ul>';
  function vocabHome() {
    updateStudentChip();
    const st = currentStudent();
    const list = vocabSets();
    const now = new Date();
    const o = st ? L.Vocab.overview(state, st.id, now) : null;
    const sizes = [5, 10, 20, "all"];
    const today =
      st && list.length
        ? `<section class="vt-cards" aria-label="錯題本和熟練的字"><div class="vt-card is-wrong"><svg viewBox="-15 -13 30 26" aria-hidden="true"><path d="M-10 0C-6 -8 5 -8 11 0C5 8 -6 8 -10 0Z"/><path d="M-13 0H6"/></svg><div><h2><b>${o.wrong}</b> 個字在錯題本</h2><p>答錯的字要再答對兩次才會離開，第二次要在隔天以後。</p>${o.wrong ? `<a class="button secondary" href="${testHref("wrong")}">練習錯過的字</a>` : '<button type="button" class="secondary" disabled>練習錯過的字</button>'}</div></div><div class="vt-card is-mastered"><svg viewBox="-13 -15 26 26" aria-hidden="true"><path d="M0 -6q1 -5 5 -7" fill="none"/><path d="M0 -6C4 -10 11 -7 9 1C8 7 4 10 0 8C-4 10 -8 7 -9 1C-11 -7 -4 -10 0 -6Z"/></svg><div><h2><b>${o.mastered}</b> 個字熟練了</h2><p>一共 ${o.words} 個字。隔幾天都還記得，葉子就會結成蘋果。</p></div></div></section>`
        : "";
    const cards = list
      .map((set) => {
        const d = set.document;
        const stats = st ? L.Vocab.setStats(state, st.id, set, now) : null;
        const done = stats && stats.mastered === stats.total;
        return `<article class="card vocab-set-card tone-${Art.tone(d.set.title)}"><div class="set-cover"><span class="badge">${E(d.set.grade)}</span><small>${d.words.length} 個字</small><span class="vs-fan" aria-hidden="true" lang="en">${d.words.slice(0, 3).map((w) => `<i>${E(w.word)}</i>`).join("")}</span></div><h2>${E(d.set.title)}</h2>${stats ? `${segBarHTML(stats)}<p class="set-line">${statLine(stats)}</p>` : '<p class="set-line muted">先在上方點選是誰在學習</p>'}${done ? '<p class="set-line"><span class="badge done">全部熟練 ✓</span></p>' : ""}<div class="actions">${st ? `<a class="button" href="${testHref("set:" + set.id)}">${icon("play")}練習這本</a><button type="button" class="secondary" data-dictate-set="${E(set.id)}" aria-expanded="false">${icon("pencil")}聽寫</button><a class="button secondary" href="#listen/${encodeURIComponent("set:" + set.id)}">${icon("headphones")}放著聽</a>` : ""}<a class="button secondary" href="#vocab/set/${encodeURIComponent(set.id)}">${icon("list")}單字表</a></div>${st ? `<div class="dictate-pick" data-dictate-pick="${E(set.id)}" hidden><p>聽寫：聽到什麼就寫什麼。要寫單字還是例句？</p><div class="actions"><button type="button" class="secondary" data-dictate="word" data-set="${E(set.id)}">寫單字</button><button type="button" class="secondary" data-dictate="sentence" data-set="${E(set.id)}">寫例句</button></div></div>` : ""}</article>`;
      })
      .join("");
    // 今天沒有要複習的字：改成學新的字（第一本還有新字的單字本）
    const freshSet = st && o && !o.due ? list.find((set) => L.Vocab.setStats(state, st.id, set, now).new > 0) : null;
    const tree = () => {
      const recs = L.Vocab.records(state, st.id);
      return L.WordTree.html(Array.from(L.Vocab.bankIndex(state), ([k, x]) => ({ word: x.entry.word, zh: x.entry.zh, st: L.Vocab.status(Object.prototype.hasOwnProperty.call(recs, k) ? recs[k] : null) })), E);
    };
    const quiz = st ? testHTML(st, now) : "";
    main.innerHTML =
      (st && list.length && L.WordTree
        ? `<header class="page-head vt-head"><div class="vt-text"><h1>${ph(`${E(st.name)}，今天背單字嗎？`)}</h1>${o.due ? `<p class="vt-due"><b>${vocabSize === "all" ? o.due : Math.min(o.due, vocabSize)}</b><span>個字，複習完就好</span></p>${vocabSize !== "all" && o.due > vocabSize ? '<p class="vt-queue">其他的字在後面排隊，每天會輪到幾個。</p>' : ""}` : '<p class="lead">要複習的字都複習好了，明天再來看看！</p>'}<div class="vt-go">${o.due || !freshSet ? `<button id="practice-due" class="big"${o.due ? "" : " disabled"}>開始複習 ${icon("arrow")}</button>` : `<button id="practice-fresh" class="big">學新的字 ${icon("arrow")}</button>`}<label class="size" for="vocab-size">每次<select id="vocab-size">${sizes.map((v) => `<option value="${v}"${String(vocabSize) === String(v) ? " selected" : ""}>${v === "all" ? "全部" : v + " 個字"}</option>`).join("")}</select></label></div></div>${tree()}</header>`
        : st
        ? pageHead(
            `${E(st.name)}，今天背單字嗎？`,
            "每個人的熟練度分開記錄；錯的字會自動回來再考，記住的字隔幾天再複習。",
            `${icon("cards")}單字練習`,
          )
        : whoHTML(true)) +
      `<div class="stack">${quiz}${today}<section aria-label="單字本">${
        list.length
          ? `<div class="section-title"><h2>${icon("book")}單字本</h2></div><div class="vocab-sets${list.length === 1 ? " single" : ""}">${cards}</div><p class="vocab-parent">${Lock.required() ? `家長：<a href="${unlockHref("vocab/new")}">${icon("lock")}解鎖後新增單字本</a>` : '家長：<a href="#vocab/new">＋ 新增單字本</a>'}${currentStudent() && L.Exam ? `<span class="vp-sep" aria-hidden="true">・</span><a href="#exam">段考複習包</a>` : ""}</p>`
          : `<div class="empty">${Art.mascot("curious")}<h2>還沒有單字本。</h2><p class="muted">家長拍下課本的單字表，按「新增單字本」交給 AI 整理；也可以先載入示範單字本試試。</p><div class="actions center">${Lock.required() ? `<a class="button secondary" href="${unlockHref("vocab/new")}">${icon("lock")}家長解鎖後新增單字本</a>` : `<a class="button" href="#vocab/new">${icon("plus")}新增單字本</a><button id="vocab-demo" class="secondary">載入示範單字本</button>`}</div></div>`
      }</section></div>`;
    if (!st) bindWho(main);
    else if (L.WordTree) L.WordTree.live(main, { say: (w) => speak(w), pop: () => L.Sfx && L.Sfx.play("pop") });
    button("practice-due", () => startVocab({ mode: "due" }));
    if (freshSet) button("practice-fresh", () => startVocab({ mode: "set", setId: freshSet.id }));
    // 聽寫：先選寫單字還是寫例句
    main.querySelectorAll("[data-dictate-set]").forEach(
      (b) =>
        (b.onclick = () => {
          const pick = main.querySelector(`[data-dictate-pick="${CSS.escape(b.dataset.dictateSet)}"]`);
          if (!pick) return;
          pick.hidden = !pick.hidden;
          b.setAttribute("aria-expanded", String(!pick.hidden));
          if (!pick.hidden) pick.querySelector("button").focus();
        }),
    );
    main.querySelectorAll("[data-dictate]").forEach(
      (b) => (b.onclick = safe(() => startVocab({ mode: "set", setId: b.dataset.set, dictation: b.dataset.dictate }))),
    );
    const size = $("#vocab-size");
    if (size)
      size.onchange = () => {
        setVocabSize(size.value);
      };
    if (quiz) bindTest(st, main);
    button("vocab-demo", () => {
      parentOnly();
      mutate((s) => L.Vocab.addSet(s, L.demoVocab));
      vocabHome();
      notice("已載入示範單字本。");
    });
  }
  function startVocab(opts) {
    const st = currentStudent();
    if (!st) throw Error("請先點選是誰在學習。");
    vocabSession = L.Vocab.buildSession(
      state,
      st.id,
      { ...opts, size: opts.size || vocabSize },
      new Date(),
      Math.random,
      speechReady(),
    );
    if (!vocabSession.items.length) {
      vocabSession = null;
      throw Error("目前沒有要練習的字。");
    }
    // 睡前複習：練習畫面換成夜晚的顏色
    vocabSession.night = Boolean(opts.night);
    // 從哪裡開始練的，練完（或中途結束）就回到哪裡
    vocabSession.back = opts.back || null;
    // 練習前每個字的狀態：完成時算出「升級成熟練」「離開錯題本」等進步
    const recs = L.Vocab.records(state, st.id);
    vocabSession.before = {};
    for (const q of vocabSession.items)
      vocabSession.before[q.key] = L.Vocab.status(
        Object.prototype.hasOwnProperty.call(recs, q.key) ? recs[q.key] : null,
      );
    notice("");
    if (L.Router.current() === "vocab/practice") vocabPractice();
    else L.Router.go("vocab/practice");
  }
  // 一次練幾個字：單字頁上面和選考法的地方是同一個設定
  function setVocabSize(value) {
    vocabSize = value === "all" ? "all" : Number(value);
    for (const id of ["vocab-size", "wq-size"]) {
      const el = $("#" + id);
      if (el) el.value = String(vocabSize);
    }
  }
  // ---------- 自己選考法：單字測驗、練習單字本（規則在 js/word-test.js，畫面在 js/word-test-ui.js） ----------
  // 選考法的那一頁。source：known、due、wrong、daily、set:<單字本>、pick:<單字本>（單字表上勾選的字）
  const testHref = (source) => "#vocab/test/" + encodeURIComponent(source);
  let testPick = { sid: "", source: "" }; // 上次選了哪些字（每個人分開；重新開啟就回到預設）
  function testSource(st, list) {
    return testPick.sid === st.id && list.some((x) => x.id === testPick.source) ? testPick.source : L.WordTest.first(list);
  }
  // 單字頁上的「單字測驗」
  function testHTML(st, now = new Date()) {
    if (!L.WordTestUI) return "";
    const list = L.WordTest.sources(state, st.id, now);
    if (!list.length) return "";
    const at = testSource(st, list);
    return `<section class="wq" data-wq aria-labelledby="wq-title"><div class="wq-head"><div><h2 id="wq-title">單字測驗</h2><p>同一個字，四種考法：${L.WordTest.ABLE}</p></div>${L.WordTestUI.picker(list, at, vocabSize)}</div><div data-wq-stage>${testStageHTML(st, at)}</div></section>`;
  }
  // keys：單字表上勾選的字；auto：平台上要不要有「幫我選」
  const testStageHTML = (st, source, { keys = null, auto = false } = {}) => L.WordTestUI.stage(L.WordTest.example(state, st.id, source, Math.random, source === "pick" ? keys : null), { voice: speechReady(), auto });
  // back：考完（或中途結束）回到哪裡
  function bindTest(st, root, { back = null, keys = null, auto = false, onPick = null } = {}) {
    const box = root.querySelector("[data-wq-stage]");
    if (!box) return;
    const pick = $("#wq-source"),
      size = $("#wq-size");
    const go = (mode) => startTest(mode, { source: pick.value, keys: pick.value === "pick" ? keys : null, back });
    const cards = () => {
      box.querySelectorAll("[data-test]").forEach((b) => (b.onclick = safe(() => go(b.dataset.test))));
      // 「看英文解釋」那張卡有兩顆按鈕：按到圖，就當作按了第一顆
      box.querySelectorAll("[data-two]").forEach(
        (card) =>
          (card.onclick = (e) => {
            if (!e.target.closest("button")) card.querySelector(`[data-test="${card.dataset.two}"]`).click();
          }),
      );
    };
    const redraw = () => {
      box.innerHTML = testStageHTML(st, pick.value, { keys, auto });
      cards();
    };
    cards();
    size.onchange = () => setVocabSize(size.value);
    pick.onchange = () => {
      if (pick.value !== "pick") testPick = { sid: st.id, source: pick.value };
      size.hidden = pick.value === "pick"; // 勾選的字全部都練，不問幾個
      redraw();
      if (onPick) onPick(pick.value);
    };
    // 英文語音常常晚一點才載入（Safari 第一次打開）：載入以後，聽的那張卡就可以按了
    if (!speechReady()) {
      let tries = 0;
      const wait = () => {
        if (!box.isConnected) return;
        if (speechReady()) return redraw();
        if (++tries < 8) setTimeout(wait, 700);
      };
      setTimeout(wait, 400);
    }
  }
  // 開始。keys：指定哪些字（勾選的字、同一批字換一種考法、再考一次錯的）；skip：剛剛考過、先不要出的；marks：這批字前面考過的結果
  function startTest(mode, { source = "known", keys = null, skip = [], marks = null, back = null } = {}) {
    const st = currentStudent();
    if (!st) throw Error("請先點選是誰在學習。");
    const run = L.WordTest.build(state, st.id, { mode, source, size: vocabSize, keys, skip }, new Date(), Math.random, speechReady());
    if (!run.items.length) throw Error("這裡還沒有可以考的字。");
    run.test.marks = marks || {};
    run.back = back;
    run.before = {};
    for (const q of run.items) run.before[q.key] = L.Vocab.status(wordRec(st.id, q.key, q.from === "daily"));
    vocabSession = run;
    notice("");
    if (L.Router.current() === "vocab/practice") vocabPractice();
    else L.Router.go("vocab/practice");
  }
  // 選考法的那一頁：練習這本、練習勾選的字、練習錯過的字、自學頁的「測驗」都先到這裡。不想選的按「幫我選」
  function vocabTest(want) {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    // 單字表上勾選的字（重新整理以後沒有勾選了，就是整本）
    const setId = want.startsWith("pick:") ? want.slice(5) : "";
    const keys = setId ? tickedKeys(setId) : [];
    if (setId && !keys.length) want = "set:" + setId;
    const list = [...(keys.length ? [{ id: "pick", name: "勾選的字", n: keys.length }] : []), ...L.WordTest.sources(state, st.id)];
    const at = (keys.length && list[0]) || list.find((x) => x.id === want) || list.find((x) => x.id === testSource(st, list));
    if (!at) {
      L.Router.go("vocab");
      return;
    }
    if (at.id !== "pick") testPick = { sid: st.id, source: at.id };
    const href = (id) => testHref(id === "pick" ? "pick:" + setId : id);
    const title = (id) => {
      const x = list.find((y) => y.id === id);
      const name = x.book ? x.name : { pick: `勾選的 ${x.n} 個字`, wrong: "錯題本的字", due: "該複習的字", daily: "每日新字" }[id] || "學過的字";
      return ph(`${E(name)}，想怎麼練？`);
    };
    const back = { href: href(at.id), label: "回去選考法" };
    main.innerHTML =
      (setId ? crumbTo("#vocab/set/" + encodeURIComponent(setId), "單字表") : at.id === "daily" ? crumbTo("#daily", "每日新字") : crumbTo("#vocab", "單字練習")) +
      `<header class="page-head wq-top"><div><h1 tabindex="-1">${title(at.id)}</h1><p class="lead">同一個字，四種考法：${L.WordTest.ABLE}</p></div>${L.WordTestUI.picker(list, at.id, vocabSize)}</header><section class="wq" data-wq aria-label="選一種考法"><div data-wq-stage>${testStageHTML(st, at.id, { keys, auto: true })}</div></section>`;
    bindTest(st, main, {
      back,
      keys,
      auto: true,
      // 換一批字：標題、網址跟著換（回上一頁不會一格一格退）
      onPick: (id) => {
        main.querySelector("h1").innerHTML = title(id);
        back.href = href(id);
        history.replaceState(history.state, "", back.href);
      },
    });
  }
  // 焦點還在換頁時放的地方（主內容區、頁面的標題；js/router.js），沒有放在孩子要操作的東西上
  function focusIsLoose() {
    const at = document.activeElement;
    return !at || at === main || at === document.body || (at.tagName === "H1" && main.contains(at));
  }
  const TYPE_ICON = { en2def: "eye", def2en: "book", zh2en: "chat", en2zh: "eye", spell: "pencil", recall: "book", cloze: "edit", listen: "ear", dictate: "ear" };
  function questionHTML(q) {
    const pos = q.pos ? `<span class="pos">${E(q.pos)}</span>` : "";
    // 聽寫：念出來（可以再聽、慢慢念），寫下聽到的
    if (q.type === "dictate")
      return `<p class="vocab-listen dictate-listen">${speakButton(q.say, "再聽一次")}<button type="button" class="secondary dictate-slow" data-slow="${E(q.say)}">${icon("hourglass")}慢慢念</button></p>${
        q.mode === "word"
          ? `<details class="hint"><summary>想不起來？看中文提示</summary><p>${E(q.ask || q.zh)}${pos}</p></details>`
          : `<p class="muted dictate-note">注意每個字的拼法，句子開頭大寫、句尾加上標點。</p>${q.example_zh ? `<details class="hint is-line"><summary>聽不清楚？看中文意思</summary><p>${E(q.example_zh)}</p></details>` : ""}`
      }`;
    if (q.type === "en2def" || q.type === "en2zh")
      return `<p class="vocab-word"><span class="en" lang="en">${E(q.word)}</span>${pos}${speakButton(q.word)}</p>`;
    if (q.type === "def2en" || q.type === "recall")
      return `<p class="vocab-prompt" lang="en">${E(q.clue || q.definition)}</p>${q.type === "recall" && !q.result ? `<details class="hint"><summary>想不起來？看中文提示</summary><p>${E(q.ask || q.zh)}${pos}</p></details>` : ""}`;
    if (q.type === "zh2en" || q.type === "spell")
      return `<p class="vocab-word zh">${E(q.ask || q.zh)}${pos}</p>${q.type === "spell" ? `<p class="muted" lang="en">${E(q.clue || q.definition)}</p><p>${speakButton(q.word, "聽發音")}</p>` : ""}`;
    if (q.type === "cloze")
      return `<p class="vocab-prompt" lang="en">${E(q.cloze.before)}<span class="blank"><span class="visually-hidden" lang="zh-Hant">（空格）</span></span>${E(q.cloze.after)}</p>`;
    return `<p class="vocab-listen">${speakButton(q.word, "再聽一次")}</p><details class="hint"><summary>聽不到？看中文提示</summary><p>${E(q.ask || q.zh)}${pos}</p></details>`;
  }
  function answersHTML(q) {
    const done = Boolean(q.result);
    if (q.type === "dictate") {
      const field =
        q.mode === "sentence"
          ? `<textarea id="dictate-input" class="dictate-input" lang="en" rows="2" maxlength="300" autocomplete="off" autocapitalize="sentences" autocorrect="off" spellcheck="false"${done ? " disabled" : ""}>${done ? E(q.result.typed) : ""}</textarea>`
          : `<input id="dictate-input" class="dictate-input" lang="en" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"${done ? ` value="${E(q.result.typed)}" disabled` : ""}>`;
      return `<form id="dictate-form" class="spell-form dictate-form${q.mode === "sentence" ? " is-sentence" : ""}"><label for="dictate-input">${q.mode === "sentence" ? "寫下聽到的句子" : "寫下聽到的字"}</label><div class="inline-row">${field}${done ? "" : '<button type="submit" class="big">確認</button>'}</div></form>`;
    }
    if (q.type === "recall") return L.WordTestUI.spellForm(q); // 看英文解釋拼單字：一格一個字母
    if (q.type === "spell")
      return `<form id="spell-form" class="spell-form"><label for="spell-input">拼出這個字</label><div class="inline-row"><input id="spell-input" lang="en" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"${done ? ` value="${E(q.result.typed)}" disabled` : ""}>${done ? "" : '<button type="submit" class="big">確認</button>'}</div></form>`;
    return `<div class="choices">${q.options
      .map((o, i) => {
        const cls = !done
          ? ""
          : i === q.answer
            ? " correct"
            : i === q.result.chosen
              ? " wrong"
              : "";
        // 中文的選項：可以標注音、可以念出來（低年級看得懂英文，不一定認得這個國字）
        const zh = q.type === "en2zh";
        return `<button type="button" class="choice${zh ? " zy-on" : ""}${cls}" data-choice="${i}"${zh ? " data-read" : ""}${done ? " disabled" : ""}><span class="choice-key">${i + 1}</span><span lang="${zh ? "zh-Hant" : "en"}">${E(o)}</span></button>`;
      })
      .join("")}</div>`;
  }
  // 拼錯的字：多寫的字母劃掉、少寫的字母補上（螢幕閱讀器念原本寫的）
  function letterDiffHTML(typed, want) {
    const a = Array.from(String(typed));
    const b = Array.from(String(want));
    const m = a.length;
    const n = b.length;
    if (!m || m * n > 6400) return E(typed);
    const same = (x, y) => x.toLowerCase() === y.toLowerCase();
    const T = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--)
      for (let j = n - 1; j >= 0; j--) T[i][j] = same(a[i], b[j]) ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    let i = 0;
    let j = 0;
    let out = "";
    while (i < m && j < n) {
      if (same(a[i], b[j])) {
        out += E(a[i++]);
        j++;
      } else if (T[i + 1][j] >= T[i][j + 1]) out += `<del>${E(a[i++])}</del>`;
      else out += `<ins>${E(b[j++])}</ins>`;
    }
    while (i < m) out += `<del>${E(a[i++])}</del>`;
    while (j < n) out += `<ins>${E(b[j++])}</ins>`;
    return `<span class="visually-hidden">${E(typed)}</span><span class="letter-diff" aria-hidden="true">${out}</span>`;
  }
  // 聽寫的結果：寫單字看拼法；寫例句一個字一個字比（同音字、數字不算對），這個字寫對了就算這一題答對
  function dictationResult(q, typed) {
    const t = String(typed || "").trim();
    if (q.mode !== "sentence") return { correct: L.Vocab.checkSpelling(t, q.word) };
    const cmp = L.Hear ? L.Hear.compare(q.say, [t], { strict: true }) : null;
    const form = String(q.form || q.word).toLowerCase();
    const esc = form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const wordOk = new RegExp(`(^|[^a-z'])${esc}(?=$|[^a-z'])`).test(t.toLowerCase());
    const full = cmp ? cmp.ratio === 1 : t.toLowerCase() === String(q.say).toLowerCase();
    return {
      correct: wordOk,
      full,
      marks: cmp ? cmp.words : null,
      missed: cmp ? cmp.missed : 0,
      capital: !/^[A-Z]/.test(q.say) || /^[A-Z]/.test(t),
      end: !/[.!?]["'”’]?$/.test(q.say) || /[.!?]["'”’]?$/.test(t),
    };
  }
  function dictationFeedbackHTML(q) {
    const r = q.result;
    if (q.mode !== "sentence")
      return r.correct ? "" : `<p class="dictate-was">你寫的是：<span class="en" lang="en">${letterDiffHTML(r.typed, q.word)}</span></p>`;
    const words = r.marks
      ? `<p class="dictate-words" lang="en">${r.marks
          .map((w) =>
            !w.status || w.status === "ok"
              ? `<span class="hear-w${w.status ? " is-ok" : ""}">${E(w.text)}</span>`
              : `<span class="hear-w is-${w.status}"><span>${E(w.text)}</span><small lang="zh-Hant">${w.heard ? `你寫 <span lang="en">${E(w.heard)}</span>` : "漏寫了"}</small></span>`,
          )
          .join(" ")}</p>`
      : "";
    const fixes = [!r.capital ? "句子開頭要大寫。" : "", !r.end ? "句尾要加上標點。" : ""].join("");
    return `${words}<p class="dictate-was">你寫的是：<span lang="en">${E(r.typed)}</span></p>${fixes ? `<p class="dictate-tip">${icon("bulb")}<span>${fixes}</span></p>` : ""}`;
  }
  function feedbackTitle(q) {
    const r = q.result;
    if (q.type === "recall") return r.correct ? "拼對了！" : "差一點，正確的拼法是：";
    if (q.type !== "dictate") return r.correct ? "答對了！" : "差一點，再記一次：";
    if (q.mode !== "sentence") return r.correct ? "寫對了！" : "差一點，正確的拼法是：";
    if (r.full) return r.capital && r.end ? "整句都寫對了！" : "每個字都寫對了！";
    if (r.correct) return `「${q.form}」寫對了，句子還有 ${r.missed} 個地方要改：`;
    return "差一點，再聽一次：";
  }
  function feedbackHTML(q, last) {
    const r = q.result;
    return `<div class="${r.correct ? "success" : "warn"} vocab-feedback-card${q.cheer ? " has-cheer" : ""}" role="status">${q.cheer ? cheerHTML(q.cheer, { fresh: q.cheerNew }) : `<strong>${E(feedbackTitle(q))}</strong>`}${q.type === "dictate" ? dictationFeedbackHTML(q) : ""}<p class="vocab-answer"><span class="en" lang="en">${E(q.word)}</span>${q.pos ? `<span class="pos">${E(q.pos)}</span>` : ""}${speakButton(q.word)}${shadowHTML(q.word, "word")}<span>${E(q.zh)}</span></p>${!r.correct && q.type === "spell" ? `<p>你寫的是：<span class="en" lang="en">${E(r.typed)}</span></p>` : ""}${!r.correct && q.type === "recall" ? `<p class="dictate-was">你寫的是：<span class="en" lang="en">${letterDiffHTML(r.typed, q.word)}</span></p>` : ""}${q.clue === q.definition ? "" : `<p lang="en">${E(q.definition)}</p>`}<p><span lang="en">${exampleHTML(q)}</span>${q.example_zh ? `<br><small>${E(q.example_zh)}</small>` : ""}</p></div><div class="actions sheet-actions"><button id="vocab-next" class="big">${last ? "看結果" : "下一題"} ${icon("arrow")}</button></div>`;
  }
  function vocabPractice() {
    const st = currentStudent();
    if (!vocabSession || !st || st.id !== vocabSession.studentId) {
      const daily = Boolean(vocabSession && vocabSession.source === "daily");
      vocabSession = null;
      L.Router.go(daily ? "daily" : "vocab");
      return;
    }
    const total = vocabSession.items.length;
    if (vocabSession.position >= total) {
      vocabSummary();
      return;
    }
    const q = vocabSession.items[vocabSession.position];
    const last = vocabSession.position === total - 1;
    if (!q.result && !q.shownAt) q.shownAt = performance.now(); // 答得快不快從這一題出現算起
    // 新的一題才播放出現的動畫（答完同一題重畫時不再播）
    const fresh = vocabSession.shown !== vocabSession.position;
    vocabSession.shown = vocabSession.position;
    if (!fresh) settleEnter();
    // 新的一題從畫面最上面開始（上一題可能為了看答案捲到下面）
    else window.scrollTo(0, 0);
    document.body.dataset.theme = vocabSession.night ? "night" : "day";
    setThemeColor();
    const pos = vocabSession.position + (q.result ? 1 : 0);
    main.innerHTML = `<div class="vocab-quiz"><h1 class="visually-hidden">單字練習</h1><div class="quiz-top"><a class="quiz-close" href="${vocabSession.back ? vocabSession.back.href : "#vocab"}" aria-label="結束練習" title="結束練習">${icon("x")}</a><div class="quiz-progress" role="progressbar" aria-label="練習進度" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${pos}" style="--value:${((pos / total) * 100).toFixed(1)}%"><span></span></div><span class="quiz-count">${vocabSession.position + 1} / ${total}</span>${vocabSession.run && vocabSession.run.n >= 2 ? `<span class="quiz-streak${q.cheerNew ? " is-bump" : ""}" title="連續答對 ${vocabSession.run.n} 題"><span class="visually-hidden">連續答對</span>${icon("flame")}${vocabSession.run.n}</span>` : ""}${vocabSession.night ? `<span class="quiz-mode">${icon("moon")}睡前複習</span>` : ""}<span class="quiz-who">${avatar(st)}${E(st.name)}</span></div><article class="card vocab-question${fresh ? " enter" : ""}${q.cheerNew ? " is-just" : ""}" data-type="${q.type}" data-key="${E(q.key)}" tabindex="-1" aria-labelledby="vq-label vq-main"><p class="q-label" id="vq-label">${icon(TYPE_ICON[q.type] || "cards")}${E(q.title)}</p><div id="vq-main">${questionHTML(q)}</div>${answersHTML(q)}<div id="vocab-feedback" aria-live="polite">${q.result ? feedbackHTML(q, last) : ""}</div></article><p class="vocab-keys">${["dictate", "spell", "recall"].includes(q.type) ? "寫好按 <kbd>Enter</kbd> 確認，再按 <kbd>Enter</kbd> 下一題。" : "也可以用鍵盤：按 <kbd>1</kbd>–<kbd>4</kbd> 選答案，<kbd>Enter</kbd> 下一題。"}</p></div>`;
    // 剛答對：說說跳出來（只播一次）、紅筆圈起來、一顆星星飛到上面的進度，連對 3 題起撒彩帶
    if (q.result && q.result.correct) {
      const [on, box] = answerSpot();
      L.Joy.mark(on, { box, fresh: Boolean(q.cheerNew) });
      if (q.cheerNew && cheerTone(st) === "kid") L.Joy.hop(box || on, main.querySelector(".quiz-progress"), `${((vocabSession.position / total) * 100).toFixed(1)}%`, `${((pos / total) * 100).toFixed(1)}%`);
    }
    if (q.cheerNew) {
      q.cheerNew = false;
      cheerBurst($("#vocab-feedback"), q.cheer);
    }
    bindSpeak();
    main.querySelectorAll("[data-choice]").forEach(
      (b) => (b.onclick = safe(() => answerVocab(Number(b.dataset.choice)))),
    );
    const form = $("#spell-form");
    if (form) {
      form.onsubmit = safe((e) => {
        e.preventDefault();
        answerVocab(null, $("#spell-input").value);
      });
      if (q.type === "recall") L.WordTestUI.bindCells(form, q.word);
    }
    const dform = $("#dictate-form");
    if (dform) {
      dform.onsubmit = safe((e) => {
        e.preventDefault();
        answerVocab(null, $("#dictate-input").value);
      });
      // 寫例句：Enter 確認（Shift＋Enter 換行）
      const area = dform.querySelector("textarea");
      if (area)
        area.addEventListener("keydown", (ev) => {
          if (ev.key !== "Enter" || ev.shiftKey || ev.isComposing || ev.keyCode === 229) return;
          ev.preventDefault();
          dform.requestSubmit();
        });
    }
    main.querySelectorAll("[data-slow]").forEach((b) => (b.onclick = () => speak(b.dataset.slow, { slow: true })));
    // 看完提示接著寫：游標回到要寫字的地方（用鍵盤打開的不動，不然提示還沒念到就跳走了）
    const tip = main.querySelector(".hint > summary"),
      pad = (form || dform) && (form || dform).querySelector("input, textarea");
    if (tip && pad && !q.result) tip.addEventListener("click", (e) => e.detail && setTimeout(() => pad.focus({ preventScroll: true }), 0));
    if (tip && !q.result) tip.addEventListener("click", () => (q.hinted = true)); // 看過提示又關起來，也算看過
    button("vocab-next", () => nextVocab());
    // 焦點：答完放在「下一題」；新的一題放在題目卡上（螢幕閱讀器會念出題目），拼字題放在輸入框。
    // 剛換頁時路由會把焦點放回 main，所以等這一輪結束再放一次。
    const target = q.result
      ? $("#vocab-next")
      : form
        ? $("#spell-input")
        : dform
          ? $("#dictate-input")
          : main.querySelector(".vocab-question");
    const place = () => {
      if (target && document.body.contains(target)) target.focus({ preventScroll: true });
    };
    place();
    setTimeout(() => {
      if (focusIsLoose()) place();
    }, 0);
    if (q.result) keepAnswerVisible();
    else if (fresh && (form || dform)) {
      // 橫放的手機很矮：要寫字的地方在畫面下面，先捲上來一點（題目還看得到）
      const low = (form || dform).querySelector("input, textarea").getBoundingClientRect().bottom - (window.innerHeight - 72);
      const room = $("#vq-main").getBoundingClientRect().top;
      if (low > 0 && room > 0) window.scrollBy(0, Math.min(low, room));
    }
    if (!q.result && (q.type === "listen" || q.type === "dictate") && !q.played) {
      q.played = true;
      speak(q.type === "dictate" ? q.say : q.word);
    }
  }
  // 答對的地方（紅筆圈起來的）：選的那一個、拼的格子、寫字的那一格。輸入框裡面不能放東西，圈畫在外面那一排、照框的位置
  function answerSpot() {
    const one = main.querySelector("button.choice.correct") || main.querySelector(".df-cells");
    if (one) return [one, null];
    const box = main.querySelector("#spell-input, #dictate-input");
    return box ? [box.parentElement, box] : [null, null];
  }
  // 手機上答案卡固定在下方：頁面留出答案卡的高度，正確答案捲到答案卡上面看得到的地方。
  // 標注音的時候，答案卡會晚一點才變高（注音是畫完以後才加上去的），高度變了就再算一次
  // 「下一題」掉到畫面下面：捲上來一點；keep（剛才的答案）還要看得到，上面留 gap
  function bringNext(next, keep, gap) {
    if (!next) return;
    const r = next.getBoundingClientRect();
    // 手機下面有「念給我聽」那一排或分頁列：要在它們上面才看得到
    const floor = [...document.querySelectorAll(".rd-dock, .tabs")].reduce((y, el) => {
      const b = el.getBoundingClientRect();
      return getComputedStyle(el).position === "fixed" && b.height && b.top > window.innerHeight / 2 && b.left < r.right && b.right > r.left ? Math.min(y, b.top) : y;
    }, window.innerHeight);
    // 替他高興的說說也要看得到（還有位子的話）
    const art = main.querySelector(".success.has-cheer .ch-art");
    const low = Math.max(r.bottom + 16, art ? art.getBoundingClientRect().bottom : 0) - floor,
      room = keep ? keep.getBoundingClientRect().top - gap : low;
    if (low > 0 && room > 0) window.scrollBy({ top: Math.min(low, room), behavior: reduceMotion() ? "auto" : "smooth" });
  }
  // 課程、段考複習、練習卷：上面有選單，剛才的答案要在選單下面；el（下一題，或說明的卡片）要看得到
  const showResult = (card, el) => {
    // 選單、手機上黏在選單下面的進度：捲動以後會停在哪裡
    const bar = [".topbar", ".quiz-top"].reduce((y, sel) => {
      const el = document.querySelector(sel),
        c = el && getComputedStyle(el);
      return c && /sticky|fixed/.test(c.position) ? Math.max(y, (parseFloat(c.top) || 0) + el.offsetHeight) : y;
    }, 0);
    bringNext(el, card.querySelector(".option.is-right, .option.is-wrong, .option.is-key") || card.querySelector(".answer"), bar + 16);
  };
  function keepAnswerVisible() {
    const sheet = $("#vocab-feedback");
    if (!sheet) return;
    const quiz = main.querySelector(".vocab-quiz");
    const target = main.querySelector("button.choice.correct") || main.querySelector("#spell-form, #dictate-form");
    // 平板、電腦：解說比較長的字，「下一題」會掉到畫面下面：捲上來一點（答案還要看得到）
    if (getComputedStyle(sheet).position !== "fixed") return bringNext($("#vocab-next"), target, 24);
    const fit = () => {
      sheet.classList.toggle("is-long", sheet.scrollHeight > window.innerHeight * 0.7); // 要捲的時候，說說不伸出去（css/joy.css）
      quiz.style.paddingBottom = sheet.offsetHeight + 24 + "px";
      if (!target) return;
      // 說說的頭伸在答案卡上面：答案要在他的頭上面，不能被擋住
      const head = sheet.querySelector(".has-cheer .ch-art");
      const limit = Math.min(window.innerHeight - sheet.offsetHeight, head ? head.getBoundingClientRect().top + 14 : Infinity) - 12;
      const r = target.getBoundingClientRect();
      if (r.bottom > limit) window.scrollBy({ top: r.bottom - limit, behavior: reduceMotion() ? "auto" : "smooth" });
    };
    fit();
    if (!("ResizeObserver" in window)) return;
    const watch = new ResizeObserver(() => (sheet.isConnected ? fit() : watch.disconnect()));
    watch.observe(sheet);
    setTimeout(() => watch.disconnect(), 2500);
  }
  // 答錯的有沒有再試（家長看得到）：今天第一次答錯記一題，後來答對了再記一題。同一題一天只算一次
  const missed = new Map(); // "學生|哪一題" → [哪一天, 改對了沒有]
  function tried(s, what, ok) {
    if (!L.Pal) return;
    const sid = s.currentStudent, key = sid + "|" + what, day = L.Pal.dayKey(new Date()), was = missed.get(key);
    if (!ok && (!was || was[0] !== day)) (missed.set(key, [day, false]), L.Pal.note(s, sid, { w: 1 }));
    else if (ok && was && was[0] === day && !was[1]) ((was[1] = true), L.Pal.note(s, sid, { r: 1 }));
  }
  function answerVocab(choice, typed) {
    const q = vocabSession && vocabSession.items[vocabSession.position];
    if (!q || q.result) return;
    const st = currentStudent();
    if (!st || st.id !== vocabSession.studentId) {
      const daily = vocabSession.source === "daily";
      vocabSession = null;
      L.Router.go(daily ? "daily" : "vocab");
      throw Error("學習的人換了，這次練習先結束。");
    }
    if (q.type === "spell" && !String(typed || "").trim())
      throw Error("請先拼出這個字。");
    // 看英文解釋拼單字：還沒寫、寫太多，都先不算（格子的數目看得到，多一個字母通常是按到了）
    const put = q.type === "recall" ? L.Vocab.fill(q.word, typed) : null;
    if (put && put.blank) throw Error("請先把空格填上字母。");
    if (put && put.over) throw Error(`多了 ${put.over} 個字母，刪掉再按確認。`);
    if (q.type === "dictate" && !String(typed || "").trim())
      throw Error(q.mode === "sentence" ? "請先寫下聽到的句子。" : "請先寫下聽到的字。");
    const dictated = q.type === "dictate" ? dictationResult(q, typed) : null;
    const correct = dictated
      ? dictated.correct
      : put
        ? put.ok
        : q.type === "spell"
          ? L.Vocab.checkSpelling(typed, q.word)
          : choice === q.answer;
    // 這一題有提示、而且沒有打開（false）；沒有提示的題目是 null
    const tip = main.querySelector("#vq-main .hint");
    const hinted = tip ? tip.open || Boolean(q.hinted) : null;
    // 每日新字的複習記在每日新字裡；單字本的練習記在單字庫
    const daily = q.from ? q.from === "daily" : vocabSession.source === "daily";
    const before = wordRec(st.id, q.key, daily); // 答這一題以前的紀錄（稱讚說「上次錯的字」「升級成熟練」用）
    const gap = gapOf(st.id, q.key); // 隔了幾天（要在記下這一題以前算）
    // 自己選了比較簡單的考法：已經比較熟的字答對只記一次，不升級（js/word-test.js 的 EASY）。「幫我選」照原本的規則
    const climb = vocabSession.source !== "test" || vocabSession.test.mode === "auto" || L.WordTest.climbs(q.type, before);
    mutate((s) => {
      if (daily) L.Daily.recordReview(s, s.currentStudent, q.key, correct, new Date(), climb);
      else L.Vocab.record(s, s.currentStudent, q.key, correct, new Date(), climb);
      L.Profiles.markActive(s, s.currentStudent);
      tried(s, "word|" + q.key, correct);
    });
    q.result = { correct, chosen: choice, typed: put ? put.text : typed || "", ...(put ? { raw: typed } : {}), ...(dictated || {}) };
    // 鼓勵：連對、照真的發生的事換著說（聽寫保留「每個字都寫對了！」這種帶著資訊的話）
    vocabSession.run = vocabSession.run || cheerRun();
    const ms = q.shownAt ? performance.now() - q.shownAt : 0;
    q.did = {
      kind: ["spell", "recall", "dictate"].includes(q.type) ? "spell" : "right",
      letters: (String(q.word).match(/[a-z]/gi) || []).length,
      think: Cheer.isThink(q.type, ms),
      facts: wordFacts(before, wordRec(st.id, q.key, daily), gap),
    };
    q.cheer = cheerNext(vocabSession.run, correct, {
      ...q.did,
      text: q.type === "dictate" ? feedbackTitle(q) : "",
      who: st,
      at: { i: vocabSession.position, n: vocabSession.items.length },
      quick: Cheer.isQuick(q.type, ms),
      nohint: hinted === false,
    });
    q.cheerNew = Boolean(q.cheer);
    vocabSession.bump = correct;
    vocabPractice();
  }
  function nextVocab() {
    if (!vocabSession) return;
    vocabSession.position += 1;
    // 「開始今天」和自學頁的複習：做完一疊（5 個）停一下，想休息就休息。剩不到 3 個就一口氣做完
    const left = vocabSession.items.length - vocabSession.position;
    const long = (vocabSession.source === "mix" && !vocabSession.more) || vocabSession.source === "daily";
    if (long && vocabSession.position % L.Today.GROUP === 0 && left >= 3) return restStop();
    vocabPractice();
  }
  // 一疊做完了：這一疊翻開來看，再決定要接著做還是先休息（做過的已經記下來了，等一下從下一疊開始）
  function restStop() {
    const st = currentStudent();
    if (!st || st.id !== vocabSession.studentId) return vocabPractice(); // 換人了：由練習畫面處理
    const { items, position: at, night } = vocabSession;
    const group = items.slice(at - L.Today.GROUP, at);
    // 「開始今天」的可能是分好幾次做的：今天一共做了幾個，看紀錄；自學頁的只算這一次
    const plan = vocabSession.source === "mix" ? todayPlan(st).stops.find((x) => x.id === "review") : null;
    const rev = plan || { seen: items.slice(0, at).map((q) => ({ ok: Boolean(q.result && q.result.correct) })), words: items.slice(at) };
    const did = rev.seen.length,
      left = items.length - at;
    const right = group.filter((q) => q.result && q.result.correct).length;
    // 晚上先請他去睡，白天先請他接著做
    const stay = `<button type="button" id="rest-go" class="${night ? "secondary" : "big"}">接著複習 ${Math.min(L.Today.GROUP, left)} 個 ${icon("arrow")}</button>`,
      leave = `<a class="button ${night ? "big" : "quiet"}" href="${vocabSession.back ? vocabSession.back.href : "#home"}">${night ? `${icon("moon")}先去睡，明天再來` : "先休息，等一下再來"}</a>`;
    main.innerHTML = `<div class="vocab-quiz is-today is-rest"><section class="card vocab-summary"><div class="summary-hero">${handsHTML(rev)}<h1 tabindex="-1">${ph(`${did} 個好了，還有 ${left} 個`)}</h1><p class="muted">${right === group.length ? "這一疊全部答對。" : `這一疊答對 ${right} 個，錯的字明天會再出來一次。`}</p></div>${openCardsHTML(group, true)}<div class="actions center">${night ? leave + stay : stay + leave}</div></section></div>`;
    window.scrollTo(0, 0);
    bindSpeak();
    button("rest-go", () => vocabPractice());
    main.querySelector("h1").focus({ preventScroll: true });
    if (L.Sfx) L.Sfx.play("pop");
  }
  function vocabSummary() {
    // 練完一次（單字本、聽寫、每日新字的複習）：集章本蓋「單字」章，同一次練習只蓋一次
    if (!vocabSession.stamped && L.Stamps && currentStudent()) {
      vocabSession.stamped = true;
      const sid = currentStudent().id;
      try {
        const stamped = mutate((s) => L.Stamps.award(s, sid, "vocab", new Date()));
        setTimeout(() => stampMoment(stamped), 0);
      } catch (_) {
        // 存不了就不蓋章，練習結果照樣顯示
      }
    }
    const items = vocabSession.items;
    const back = vocabSession.back || null;
    const right = items.filter((q) => q.result && q.result.correct).length;
    const wrongKeys = items
      .filter((q) => q.result && !q.result.correct)
      .map((q) => q.key);
    // 和練習前比較：哪些字升級了
    const st = currentStudent();
    const mixed = vocabSession.source === "mix"; // 「開始今天」的複習：兩邊的字都有
    const both = mixed || vocabSession.source === "test"; // 單字測驗也是
    const daily = vocabSession.source === "daily";
    const recs = st ? (both ? { ...L.Daily.reviewRecords(state, st.id), ...L.Vocab.records(state, st.id) } : daily ? L.Daily.reviewRecords(state, st.id) : L.Vocab.records(state, st.id)) : {};
    const before = vocabSession.before || {};
    const growth = { mastered: 0, leftWrong: 0, started: 0 };
    for (const k of new Set(items.map((q) => q.key))) {
      const now = L.Vocab.status(Object.prototype.hasOwnProperty.call(recs, k) ? recs[k] : null);
      const was = before[k];
      if (now === "mastered" && was !== "mastered") growth.mastered++;
      if (was === "wrong" && now !== "wrong") growth.leftWrong++;
      if (was === "new" && now !== "new") growth.started++;
    }
    const rate = items.length ? right / items.length : 0;
    const night = Boolean(vocabSession.night);
    const dictation = Boolean(vocabSession.dictation);
    // 結果的等級（標題換著說、獎牌、慶祝的樣子）：同一次結果只挑一次
    const tierV = vocabSession.tierV || (vocabSession.tierV = Cheer.tier(right, items.length, cheerTone(st)));
    const title = night
      ? "複習完了，晚安！"
      : !dictation
        ? tierV.title
        : right === items.length
          ? onceFrom(vocabSession, "title", ["聽寫全部寫對了！", "聽寫滿分！", "聽寫一題都沒錯！"])
          : rate >= 0.7
            ? onceFrom(vocabSession, "title", ["聽寫表現很好！", "聽寫大部分都寫對了！", "聽寫很準，寫得好！"])
            : onceFrom(vocabSession, "title", ["聽寫完成！", "聽寫完成，辛苦了！"]);
    const message = night
      ? "睡覺的時候，大腦會幫你把今天複習的字記得更牢。明天見！"
      : right === items.length
        ? "每個字都記住了。過幾天會再請你複習，記得更牢。"
        : daily
          ? "答錯的字很快會再回來複習，多練幾次就記住了。"
          : rate >= 0.7
            ? "錯的字已經放進錯題本，之後會再出現。"
            : "沒關係，錯的字已經放進錯題本，多練幾次就記住了。";
    const masteredAll = growth.mastered ? Object.values(recs).filter((r) => L.Vocab.status(r) === "mastered").length : 0;
    const chips = [
      growth.mastered ? `<li>${icon("trophy")}${growth.mastered} 個字升級成熟練</li>` : "",
      masteredAll > growth.mastered ? `<li>${icon("medal")}一共有 ${masteredAll} 個熟練的字了</li>` : "",
      growth.leftWrong ? `<li>${icon("check")}${growth.leftWrong} 個字${daily ? "不用再加強了" : "離開錯題本"}</li>` : "",
      growth.started ? `<li>${icon("sparkle")}${growth.started} 個新字開始學</li>` : "",
      wrongKeys.length
        ? `<li class="wrongs">${icon("refresh")}${wrongKeys.length} 個字${daily ? "要再加強" : "放進錯題本"}</li>`
        : "",
    ].join("");
    document.body.dataset.theme = night ? "night" : "day";
    setThemeColor();
    window.scrollTo(0, 0);
    const celebrate = !vocabSession.celebrated;
    vocabSession.celebrated = true;
    if (mixed && !night) return mixedSummary(st, { items, right, wrongKeys, tierV, title, celebrate });
    if (vocabSession.source === "test") return testSummary(st, { items, right, wrongKeys, tierV, title, celebrate, chips });
    main.innerHTML = `<div class="vocab-quiz"><section class="card vocab-summary tier-${tierV.id}"><div class="summary-hero">${night ? Art.mascot("sleep") : ""}${!night && tierV.medal ? medalHTML(tierV, celebrate) : Art.stamp(right === items.length ? "滿分" : "完成")}<h1 tabindex="-1">${title}</h1>${chips ? `<ul class="growth">${chips}</ul>` : ""}<p class="summary-score">答對 <span class="num">${right}</span> / ${items.length} 題</p>${bestStreakHTML(vocabSession.run ? vocabSession.run.best : 0)}<p class="muted" style="margin:0">${message}</p></div>${vocabGlad(items, { fresh: celebrate, family: !night, art: !night })}<ul class="vocab-results">${items
      .map(
        (q) =>
          `<li class="${q.result && q.result.correct ? "ok" : "no"}"><span class="r-mark" role="img" aria-label="${q.result && q.result.correct ? "答對" : "答錯"}">${icon(q.result && q.result.correct ? "check" : "x")}</span><span class="r-word"><span class="en" lang="en">${E(q.word)}</span><span class="zh">${E(q.zh)}</span></span>${speakButton(q.word)}</li>`,
      )
      .join("")}</ul><div class="actions">${wrongKeys.length ? `<button id="vocab-retry" class="big">${icon("refresh")}再練一次錯的字</button>` : ""}<a class="button secondary${wrongKeys.length ? "" : " big"}" href="${back ? back.href : "#vocab"}">${back ? back.label : "回到單字練習"}</a>${L.Stamps ? `<a class="button quiet" href="#stamps">${icon("trophy")}看集章本</a>` : ""}</div></section></div>`;
    bindSpeak();
    if (celebrate && !night) party(main.querySelector(".summary-hero"), tierV.party, tierV.confetti);
    main.querySelector(".vocab-summary h1").focus({ preventScroll: true });
    button("vocab-retry", () =>
      daily
        ? startDailyReview({ keys: wrongKeys, size: "all" })
        : startVocab({ mode: "keys", keys: wrongKeys, size: "all", night, back }),
    );
  }
  // 自己選考法的，考完：成績下面是一座小階梯，這批字哪一種考過了、對幾題；點一格就拿同一批字換那一種考
  function testSummary(st, { items, right, wrongKeys, tierV, title, celebrate, chips }) {
    const T = L.WordTest;
    const { mode, source } = vocabSession.test;
    const back = vocabSession.back;
    const mix = mode === "mix",
      auto = mode === "auto"; // 「幫我選」：照熟練度出題，不算哪一種考過了
    const got = T.tally(items);
    const marks = auto ? {} : mix ? got : { ...vocabSession.test.marks, [mode]: got[mode] };
    const speech = speechReady();
    const batch = items.map((q) => ({ k: q.key, from: q.from }));
    const wrong = batch.filter((x) => wrongKeys.includes(x.k));
    // 綜合練習：錯最多的那一種；單一考法：下一種
    const next = mix ? T.weakest(got) : T.harder(mode, speech);
    const m = T.mode(mode),
      to = next ? T.mode(next) : null;
    const tag = (x) => x.tag || x.name;
    const from = T.sources(state, st.id).find((x) => x.id === source);
    const what = auto ? (from ? from.name : "勾選的字") : m.name;
    const goNext = to ? `<button type="button" id="wq-next" class="${wrong.length && !mix ? "secondary" : "big"}">${mix ? `只考「${tag(to)}」` : `這 ${batch.length} 個字，換成${tag(to)}`} ${icon("arrow")}</button>` : "";
    const retry = wrong.length ? `<button type="button" id="vocab-retry" class="${goNext && mix ? "secondary" : "big"}">${icon("refresh")}再${auto ? "練" : "考"}錯的 ${wrong.length} 個字</button>` : "";
    // 還有別的字才有「換一批」（勾選的字、整本都考過了就沒有）
    const done = new Set(batch.map((x) => x.k));
    const more = Boolean(from) && T.pool(state, st.id, source).some((x) => !done.has(x.k));
    const other = (cls) => (more ? `<button type="button" id="wq-other" class="${cls}">${icon("cards")}換一批字</button>` : "");
    const home = `<a class="button quiet" href="${back ? back.href : "#vocab"}">${icon("back")}${back ? back.label : "回到單字練習"}</a>`;
    const line = auto
      ? wrong.length
        ? "錯的字會再回來複習。也可以拿這批字，自己選一種考法。"
        : "全部答對了。想再試試，自己選一種考法。"
      : mix
        ? to
          ? `「${tag(to)}」還不穩，可以拿這批字單獨考。`
          : "四種考法都答對了。"
        : wrong.length
          ? "錯的字會再回來複習。也可以拿同一批字換一種考法。"
          : `${m.pass}${to ? to.then : "過幾天再考一次，會記得更久。"}`;
    main.innerHTML = `<div class="vocab-quiz is-test${mix ? " is-mix" : ""}"><section class="card vocab-summary tier-${tierV.id}"><div class="summary-hero"><p class="wq-what">${E(what)}</p>${tierV.medal ? medalHTML(tierV, celebrate) : ""}<h1 tabindex="-1">${title}</h1><p class="summary-score">答對 <span class="num">${right}</span> / ${items.length} 題</p>${bestStreakHTML(vocabSession.run ? vocabSession.run.best : 0)}${chips ? `<ul class="growth">${chips}</ul>` : ""}</div>${vocabGlad(items, { fresh: celebrate })}<div class="actions center">${mix ? goNext + retry : wrong.length ? retry + goNext : goNext}${goNext || retry ? "" : other("big")}</div><section class="wq-again" aria-labelledby="wq-again-title"><h2 id="wq-again-title">${mix ? "四種考法，各對幾題" : auto ? "同一批字，自己選考法" : "同一批字，換一種考法"}</h2><p>${line}</p>${L.WordTestUI.steps(marks, { at: mix || auto ? null : mode, next, voice: speech, n: batch.length, fresh: celebrate })}</section><ul class="vocab-results">${items
      .map(
        (q) =>
          `<li class="${q.result && q.result.correct ? "ok" : "no"}"><span class="r-mark" role="img" aria-label="${q.result && q.result.correct ? "答對" : "答錯"}">${icon(q.result && q.result.correct ? "check" : "x")}</span><span class="r-word"><span class="en" lang="en">${E(q.word)}</span><span class="zh">${E(q.zh)}</span>${mix ? `<span class="wq-kind">${E(T.mode(T.OF_KIND[q.type]).name)}</span>` : ""}</span>${speakButton(q.word)}</li>`,
      )
      .join("")}</ul><div class="actions center">${goNext || retry ? other("quiet") : ""}${home}${L.Stamps ? `<a class="button quiet" href="#stamps">${icon("trophy")}看集章本</a>` : ""}</div></section></div>`;
    bindSpeak();
    if (celebrate) party(main.querySelector(".summary-hero"), tierV.party, tierV.confetti);
    main.querySelector(".vocab-summary h1").focus({ preventScroll: true });
    const again = (id, keys, keep) => startTest(id, { source, keys, marks: keep, back });
    button("vocab-retry", () => again(mode, wrong, null));
    if (to) button("wq-next", () => again(next, batch, mix ? null : marks));
    if (more) button("wq-other", () => startTest(mode, { source, skip: [...done], back }));
    main.querySelectorAll("[data-again]").forEach((b) => (b.onclick = safe(() => again(b.dataset.again, batch, mix || auto ? null : marks))));
  }
  // 首頁蓋著的五張卡，複習完一張一張翻開；按卡片聽發音
  function openCardsHTML(items, fresh) {
    // 卡片裡大約有 104 px 寬，照最長的那個字有多寬決定字級（m、w 寬，i、l、t 窄），才不會把一個字拆成兩行
    const wide = (x) => Array.from(x).reduce((m, c) => m + (/[mwMW]/.test(c) ? 0.94 : /[fijlrt]/.test(c) ? 0.38 : /[A-Z]/.test(c) ? 0.74 : 0.6), 0);
    const size = (w) => Math.max(13, Math.min(23, Math.floor(104 / Math.max(...String(w).split(/[\s-]+/).map(wide)))));
    return `<ul class="five-open${fresh ? " fresh" : ""}${items.length > 5 ? " is-many" : ""}" style="--k:${Math.min(5, items.length)}">${items
      .map((q, i) => {
        const ok = Boolean(q.result && q.result.correct);
        return `<li class="${ok ? "ok" : "no"}" style="--i:${i}"><button type="button" data-speak="${E(q.word)}" title="聽發音"><span class="r-mark" role="img" aria-label="${ok ? "答對" : "答錯"}">${icon(ok ? "check" : "refresh")}</span><b lang="en" style="--fs:${size(q.word)}px">${E(q.word)}</b><small>${E(q.zh)}</small>${icon("speaker")}</button></li>`;
      })
      .join("")}</ul>`;
  }
  // 「開始今天」的複習做完了：上面是今天的路（說說走到下一站），下面一顆大按鈕接著走
  function mixedSummary(st, { items, right, wrongKeys, tierV, title, celebrate }) {
    const p = todayPlan(st);
    const again = vocabSession.more || !wrongKeys.length ? "" : `<button id="vocab-retry" class="secondary">${icon("refresh")}再練一次錯的 ${wrongKeys.length} 個</button>`;
    main.innerHTML = `<div class="vocab-quiz is-today"><section class="card vocab-summary tier-${tierV.id}">${todayRoadHTML(p, celebrate && !vocabSession.more ? Math.max(0, p.at - 1) : null)}<div class="summary-hero"><h1 tabindex="-1">${p.done && !vocabSession.more ? ph("今天的路走完了！") : right === items.length ? title : "複習好了！"}</h1><p class="summary-score">答對 <span class="num">${right}</span> / ${items.length} 題</p></div>${openCardsHTML(items, celebrate)}${wrongKeys.length ? '<p class="t-hint">錯的字明天會再出來一次。</p>' : ""}${vocabGlad(items, { fresh: celebrate })}<div class="actions center">${todayNextHTML(p)}${again}</div></section></div>`;
    bindSpeak();
    bindToday(main);
    if (celebrate) party(main.querySelector(".road, .summary-hero"), tierV.party, tierV.confetti);
    main.querySelector(".vocab-summary h1").focus({ preventScroll: true });
    button("vocab-retry", () => startMixed(items.filter((q) => wrongKeys.includes(q.key)).map((q) => ({ k: q.key, from: q.from })), { more: true }));
  }
  function captureVocabDraft() {
    vocabDraft = {
      title: $("#vocab-title").value,
      grade: $("#vocab-grade").value,
      level: $("#vocab-level").value,
      text: $("#vocab-text").value,
    };
  }
  function vocabNew() {
    // 開啟 API 自動整理時：按鈕直接交給 AI；照片的說明也要照實寫（會送出縮小後的照片）
    const auto = AI.enabledFor("vocab"),
      who = AI.status().provider;
    main.innerHTML =
      crumb() +
      pageHead(
        "把課本的單字表，變成單字本。",
        auto
          ? `拍照 → 交給 ${E(who.name)} → 存成單字本。AI 讀照片、寫解釋和干擾選項；之後的練習都在這裡離線進行。`
          : "拍照 → 交給 ChatGPT → 帶回單字本。ChatGPT 讀照片、寫解釋和干擾選項；之後的練習都在這裡離線進行。",
        `${icon("cards")}新增單字本`,
      ) +
      `<ol class="flow-steps" aria-label="新增單字本的三個步驟"><li>拍下單字表</li><li>交給 AI 整理</li><li>檢查後存進單字庫</li></ol><div class="studio"><section class="card step-card"><header><span class="step-no">1</span><div><h2>單字本設定</h2><p class="muted">寫下名稱和年級，加入課本照片或直接打出單字。</p></div></header><div class="fields"><div><label for="vocab-title">單字本名稱</label><input id="vocab-title" maxlength="100" placeholder="例如：Unit 3 Animals"></div><div><label for="vocab-grade">適用年級</label><input id="vocab-grade" maxlength="50" placeholder="例如：國小五年級"></div><div class="wide"><label for="vocab-level">英文解釋的難度</label><select id="vocab-level">${Object.entries(L.Vocab.LEVELS).map(([k, v]) => `<option value="${k}">${k} ${v}</option>`).join("")}</select></div><div class="wide"><label for="vocab-text">單字文字（可省略，有照片就不用填）</label><textarea id="vocab-text" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="也可以直接貼上或打出單字，一行一個"></textarea></div></div><div class="dropzone" id="dropzone">${icon("camera")}<p class="dz-title">把課本照片拖到這裡</p><label for="image-input" class="button secondary">${icon("upload")}選擇照片</label><input id="image-input" class="visually-hidden" type="file" accept="image/*" multiple><small>${auto ? `按下「用 ${E(who.short)} 整理」時，照片會依這個順序縮小後送到 ${E(who.name)}。` : "照片只在這個畫面預覽，不會被讀取或上傳；請在 ChatGPT 依這個順序自己上傳照片。"}</small></div><div id="images" class="images"></div>${interestsCheckHTML("vocab-interests")}<div class="actions" style="margin-top:24px"><button id="vocab-generate" class="big">${auto ? `${icon("sparkle")}用 ${E(who.short)} 整理成單字本 →` : "準備交給 ChatGPT 的內容 →"}</button></div></section><section class="card step-card" id="vocab-bridge">${bridgeHeadHTML(auto ? "交給 AI 整理" : "帶回 ChatGPT 的回答", "先完成上方設定，或直接匯入單字本檔。")}<div class="filepick"><label for="vocab-import" class="button secondary">${icon("upload")}匯入單字本檔</label><input type="file" id="vocab-import" class="visually-hidden" accept=".json,application/json"><small>已經有下載過的單字本檔（.json）時，直接匯入。</small></div></section><section id="vocab-preview"></section></div>`;
    $("#vocab-title").value = vocabDraft.title;
    $("#vocab-grade").value = vocabDraft.grade;
    $("#vocab-level").value = vocabDraft.level;
    $("#vocab-text").value = vocabDraft.text;
    for (const id of ["vocab-title", "vocab-grade", "vocab-level", "vocab-text"])
      $("#" + id).oninput = () => captureVocabDraft();
    $("#vocab-level").onchange = () => captureVocabDraft();
    bindImages();
    // 依目前的設定和照片準備要交給 AI 的內容。自動整理再按一次時也會重新準備，用的是最新的照片。
    const prepareVocab = () => {
      captureVocabDraft();
      if (!vocabDraft.title.trim() || !vocabDraft.grade.trim())
        throw Error("請先填寫單字本名稱與年級。");
      if (!vocabDraft.text.trim() && !vocabImages.length)
        throw Error("請先加入課本照片或單字文字。");
      // 自動整理時，提示裡只寫「圖片 1、圖片 2」，不送檔名（檔名可能有孩子的名字）
      const named = !AI.enabledFor("vocab");
      const req = L.ManualChatGPTAdapter.prepare(
        "vocab",
        {
          title: vocabDraft.title.trim(),
          grade: vocabDraft.grade.trim(),
          level: vocabDraft.level,
          ...(useInterests("#vocab-interests") ? { interests: L.Profiles.familyInterests(state) } : {}),
        },
        vocabDraft.text,
        vocabImages.map((x, i) => (named ? x.file.name : `圖片 ${i + 1}`)),
      );
      // 自動整理時一起送出的照片（和提示裡的照片順序相同）
      req.files = vocabImages.map((x) => x.file);
      req.refresh = prepareVocab;
      return req;
    };
    button("vocab-generate", () => {
      if (aiBusy()) return;
      const next = prepareVocab();
      vocabParsed = null;
      $("#vocab-preview").innerHTML = "";
      request = next;
      const aiNow = AI.enabledFor(request);
      $("#vocab-bridge").innerHTML =
        bridgeHeadHTML(aiNow ? "交給 AI 整理" : "與 ChatGPT 一起整理") +
        bridgeHTML(
          vocabImages.length
            ? `帶著 ${vocabImages.length} 張照片，開啟你的 ChatGPT`
            : "帶著單字，開啟你的 ChatGPT",
          true,
          `交給 ${E(AI.status().provider.name)} 整理成單字本`,
        );
      // 畫面是在自動整理開啟時畫的，按下才直接送出；別的分頁剛開啟時，先讓家長看過說明再按
      bindBridge((value, req) => showVocabPreview(value, req), auto && aiNow);
      $("#vocab-bridge").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("#vocab-import").onchange = safe(async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 3000000) throw Error("檔案過大，請使用 3 MB 以下的單字本檔。");
      const r = L.Vocab.parseSet(await f.text());
      if (!r.ok) {
        $("#vocab-preview").innerHTML =
          '<div class="error">這個檔案不是有效的單字本。</div>' + vocabIssues(r.errors);
        return;
      }
      showVocabPreview(r.value);
    });
    if (vocabParsed) showVocabPreview(vocabParsed);
  }
  // 家長自己打了單字時，核對 AI 整理好的單字：少了、多了，或寫法被改了（例如 insisted 變成 insist）。
  // 有照片時，多出來的字可能來自照片，只提少了和改了寫法的字。
  function typedDiff(value, doc) {
    if (!Array.isArray(value.typed)) return null;
    const diff = L.Vocab.diffWords(value.typed, doc.words.map((w) => w.word));
    return { ...diff, extra: value.photos ? [] : diff.extra };
  }
  function typedDiffHTML(diff) {
    if (!diff) return "";
    const en = (w) => `<span lang="en">${E(w)}</span>`;
    const items = [
      ...diff.changed.map(([a, b]) => `<li>你打的 ${en(a)}，變成了 ${en(b)}</li>`),
      ...(diff.missing.length ? [`<li>少了：${diff.missing.map(en).join("、")}</li>`] : []),
      ...(diff.extra.length ? [`<li>多了：${diff.extra.map(en).join("、")}</li>`] : []),
    ];
    if (!items.length) return "";
    return `<div class="warn"><strong>和你打的單字不一樣</strong><ul>${items.join("")}</ul><p>可以再請 AI 整理一次，或先存下來，再到單字表修改。</p></div>`;
  }
  // AI 抄下的單子和整理好的單字對不上、但不必擋住存檔的地方（少了、多了、拼法差一點）
  function listedNotesHTML(notes) {
    if (!notes || !notes.length) return "";
    return `<div class="warn"><strong>AI 抄下的單子和單字本有幾個地方對不上</strong><ul>${notes.map((n) => `<li>${E(n)}</li>`).join("")}</ul></div>`;
  }
  // 干擾選項的長短（2026-12-09）：答案常常是四個選項裡最長（或最短）的，孩子只看長短就猜得到。
  // b：{ word, definition }，各是 Vocab.lengthBias 的結果；where：preview（存檔前的預覽）或 sheet（單字表）。
  // 見 docs/shortcut-2026-12-09.md。
  function balanceHTML(b, where = "preview") {
    if (!b) return "";
    const line = (x, what) => {
      if (!x || !x.skew) return "";
      if (x.skew === "middle")
        return `<li>${x.n} 個字裡只有 ${x.longest + x.shortest} 個，${what}是四個選項裡最長或最短的（平均該有一半）：答案幾乎都排在中間</li>`;
      const n = x.skew === "long" ? x.longest : x.shortest;
      const list = x.words.slice(0, 12).join("、") + (x.words.length > 12 ? " 等" : "");
      return `<li>${x.n} 個字裡有 ${n} 個，${what}是四個選項裡${x.skew === "long" ? "最長" : "最短"}的（平均只該有四分之一）：<span lang="en">${E(list)}</span></li>`;
    };
    const items = line(b.word, "答案的英文字") + line(b.definition, "答案的英文解釋");
    if (!items) return "";
    const fix =
      where === "sheet"
        ? "想讓每種題目都公平，可以在下面的單字表修改干擾選項，或重新請 ChatGPT 整理這本單字本（新的說明已經要求長短相近）。"
        : "想讓每種題目都公平，可以請 ChatGPT 重新整理一次（新的說明已經要求長短相近），或存檔後在單字表修改干擾選項。";
    return `<div class="warn"><strong>干擾選項的長短會洩漏答案</strong><ul>${items}</ul><p>孩子只看長短（挑最長、最短或中間的）就可能猜對。練習「看中文選英文」「看解釋選單字」「看單字選解釋」時，App 會自動換上同一本裡長短不一樣的字；「例句填空」和「聽發音選字」只能用 AI 給的干擾選項（換別的字可能也填得進去），長短的線索還在。${fix}</p></div>`;
  }
  // 對照單子：所有單字照順序排成一張清單，旁邊放家長加入的照片，存檔前一眼就能比對。
  // 和家長打的字不一樣的字畫上波浪底線。
  function compareHTML(doc, withPhotos, diff) {
    const photos = withPhotos ? vocabImages : [];
    const off = new Set(
      diff ? [...diff.changed.map((p) => p[1]), ...diff.extra].map(L.Vocab.norm) : [],
    );
    const side = photos.length
      ? `<div class="compare-side"><button type="button" class="quiet compare-zoom">${icon("search")}<span>放大照片</span></button><div class="compare-photos" id="compare-photos">${photos.map((im, i) => `<img src="${im.url}" alt="照片 ${i + 1}" data-compare-zoom>`).join("")}</div></div>`
      : "";
    const items = doc.words
      .map((w) =>
        off.has(L.Vocab.norm(w.word))
          ? `<li class="is-off"><span class="w">${E(w.word)}</span><span class="visually-hidden" lang="zh-Hant">（和你打的不一樣）</span></li>`
          : `<li><span class="w">${E(w.word)}</span></li>`,
      )
      .join("");
    return `<section class="compare${photos.length ? " has-photos" : ""}" aria-labelledby="compare-title"><h3 id="compare-title">${icon("eye")}對照單子看一遍</h3><p class="muted">共 ${doc.words.length} 個字，照單子上的順序排列。請對照${photos.length ? "照片或" : ""}手上的單子，看有沒有少字、多字，或拼法不一樣。</p><div class="compare-body">${side}<ol class="word-glance" role="list" lang="en">${items}</ol></div></section>`;
  }
  function bindCompare(root) {
    const box = root.querySelector(".compare");
    const toggle = root.querySelector(".compare-zoom");
    if (!box || !toggle) return;
    const flip = () => {
      const on = !box.classList.contains("zoomed");
      box.classList.toggle("zoomed", on);
      toggle.querySelector("span").textContent = on ? "縮小照片" : "放大照片";
    };
    toggle.onclick = flip;
    box.querySelectorAll("[data-compare-zoom]").forEach((img) => (img.onclick = flip));
  }
  function showVocabPreview(value, req) {
    // 預覽換成別的內容（貼回的回答、匯入的檔案）時，停掉還在等的自動整理
    abortAI();
    // 記下這次要核對的單字（家長打的字）和照片張數，回到這一頁重畫預覽時也用得到。
    // 匯入的單字本檔沒有這些資料：不核對，也不放照片。
    if (req && req.context && req.kind === "vocab")
      value = {
        ...value,
        typed: Array.isArray(req.context.typed) ? req.context.typed : null,
        photos: req.context.photos || 0,
      };
    vocabParsed = value;
    const doc = value.document;
    const index = L.Vocab.bankIndex(state);
    const already = doc.words
      .filter((w) => index.has(L.Vocab.key(w.word)))
      .map((w) => w.word);
    const diff = typedDiff(value, doc);
    $("#vocab-preview").innerHTML =
      `<div class="card step-card preview-card"><header><span class="step-no">3</span><div><p class="kicker" style="margin:0">檢查後存進單字庫</p><h2>${E(doc.set.title)}</h2></div></header><div class="meta"><span class="badge">${doc.words.length} 個字</span><span class="badge">${E(doc.set.grade)}</span><span class="badge">解釋難度 ${E(doc.set.level)}</span></div>${typedDiffHTML(diff)}${listedNotesHTML(value.notes)}${balanceHTML(value.balance)}${value.unclear.length ? `<div class="warn">AI 看不清楚的字：<span lang="en">${E(value.unclear.join("、"))}</span>。存檔後可以在單字表手動新增。</div>` : ""}${already.length ? `<p class="tip">這些字已經在單字庫裡：<span lang="en">${E(already.join("、"))}</span>。孩子之前的練習紀錄會接著算，題目會用這本的內容。</p>` : ""}${compareHTML(doc, Boolean(value.photos), diff)}<p class="muted">也看一下中文和例句是否正確；存檔後都可以在單字表修改。</p><div class="actions" style="margin-bottom:20px"><button id="vocab-save" class="big">${icon("save")}存進單字庫</button></div><div class="word-list compact">${doc.words.map((w) => wordRowHTML(w, null, false, true)).join("")}</div></div>`;
    bindSpeak($("#vocab-preview"));
    bindCompare($("#vocab-preview"));
    button("vocab-save", () => {
      parentOnly();
      const set = mutate((s) => L.Vocab.addSet(s, doc));
      vocabParsed = null;
      vocabDraft = emptyVocabDraft();
      vocabImages.splice(0).forEach((im) => URL.revokeObjectURL(im.url));
      L.Router.go("vocab/set/" + encodeURIComponent(set.id));
      notice(
        set.document.set.title !== doc.set.title
          ? `已存進單字庫。書架上已有同名的單字本，這本改名為「${set.document.set.title}」。`
          : "已存進單字庫。",
      );
    });
  }
  function wordFormHTML(w, id) {
    const v = w || {
      word: "",
      pos: "",
      zh: "",
      definition: "",
      example: "",
      example_zh: "",
      distractors: [],
    };
    const lines = v.distractors
      .map((d) => [d.word, d.zh, d.definition].join(" | "))
      .join("\n");
    const field = (name, label, value, area) =>
      `<div${area ? ' class="wide"' : ""}><label for="${id}-${name}">${label}</label>${area ? `<textarea id="${id}-${name}" rows="3">${E(value)}</textarea>` : `<input id="${id}-${name}" value="${E(value)}" autocomplete="off">`}</div>`;
    return `<form class="word-form" data-form="${E(id)}"><div class="fields">${field("word", "英文單字", v.word)}${field("pos", "詞性（例如 n.）", v.pos)}${field("zh", "中文意思", v.zh)}${field("definition", "英文解釋", v.definition, true)}${field("example", "例句（要包含這個字）", v.example, true)}${field("example_zh", "例句翻譯（可省略）", v.example_zh, true)}${field("distractors", "干擾選項（一行一個：英文 | 中文 | 英文解釋；可省略，會改用單字庫裡的其他字）", lines, true)}</div><div class="form-errors" role="alert"></div><div class="actions"><button type="submit">${w ? "儲存修改" : "加入單字表"}</button><button type="button" class="quiet" data-cancel="${E(id)}">取消</button></div></form>`;
  }
  function readWordForm(form, id) {
    const val = (name) => form.querySelector("#" + CSS.escape(id + "-" + name)).value;
    return {
      word: val("word"),
      pos: val("pos"),
      zh: val("zh"),
      definition: val("definition"),
      example: val("example"),
      example_zh: val("example_zh"),
      distractors: val("distractors")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [word = "", zh = "", ...rest] = line.split("|").map((x) => x.trim());
          return { word, zh, definition: rest.join(" | ") };
        }),
    };
  }
  // 單字表的表單：先整本檢查，有錯就留在表單上顯示，不會存進去。
  function bindWordForm(holder, id, setId, makeDoc, done) {
    const form = holder.querySelector("form");
    form.querySelector("[data-cancel]").onclick = () => {
      holder.innerHTML = "";
      done(null);
    };
    form.onsubmit = safe((e) => {
      e.preventDefault();
      parentOnly();
      const next = makeDoc(readWordForm(form, id));
      const r = L.Vocab.validateSet(next);
      const box = form.querySelector(".form-errors");
      if (!r.ok) {
        box.className = "form-errors error";
        box.innerHTML =
          "<ul>" +
          r.errors
            .slice(0, 8)
            .map((m) => `<li>${E(m)}</li>`)
            .join("") +
          "</ul>";
        box.focus();
        return;
      }
      mutate((s) => L.Vocab.updateSet(s, setId, next));
      done(r.value);
    });
    form.querySelector("input").focus();
  }
  // 單字表上勾選的字（[{ k, from }]，給選考法的那一頁用）；沒有勾選，或勾的是別本，就是空的
  function tickedKeys(id) {
    const set = wordPick.setId === id && vocabSets().find((x) => x.id === id);
    if (!set) return [];
    const keys = set.document.words.filter((w) => wordPick.ids.has(w.id)).map((w) => L.Vocab.key(w.word));
    return Array.from(new Set(keys), (k) => ({ k, from: "vocab" }));
  }
  // 單字表：孩子看到的是唯讀的單字表（edit = false）；
  // 家長在 #vocab/edit/… 修改單字、看干擾選項、匯出練習卷或刪除這本。
  // 單字表的勾選：逐個勾、全選，勾好以後一起練習、列印、另存或刪除
  function bindPick(id, set, doc, editing) {
    const total = doc.words.length;
    const picked = () => doc.words.filter((w) => wordPick.ids.has(w.id));
    const all = $("#pick-all"),
      count = $("#pick-count"),
      area = $("#pick-area");
    // 工具列上的那一行字：平常是勾了幾個；有提醒時（不能刪、刪好了）也寫在這裡，捲到哪裡都看得到
    const say = (text, warn = false) => {
      count.textContent = text;
      count.classList.toggle("is-warn", warn);
    };
    const paint = () => {
      const n = wordPick.ids.size;
      all.checked = n > 0 && n === total;
      all.indeterminate = n > 0 && n < total;
      say(n ? `已勾選 ${n} / ${total} 個字` : editing ? "勾選單字：可以匯出、另存成新的一本，或一起刪除。" : "勾選想練習的字，或按全選。");
      main.querySelectorAll("#pick-bar .pick-n").forEach((b) => (b.textContent = n));
      main.querySelectorAll("#pick-bar .pick-actions button, #pick-clear").forEach((b) => {
        b.disabled = !n;
      });
      $("#pick-bar").classList.toggle("has-pick", n > 0);
      main.querySelectorAll("[data-pick]").forEach((box) => {
        box.checked = wordPick.ids.has(box.dataset.pick);
        box.closest(".word-row").classList.toggle("picked", box.checked);
      });
    };
    main.querySelectorAll("[data-pick]").forEach(
      (box) =>
        (box.onchange = () => {
          if (box.checked) wordPick.ids.add(box.dataset.pick);
          else wordPick.ids.delete(box.dataset.pick);
          area.innerHTML = "";
          paint();
        }),
    );
    all.onchange = () => {
      wordPick.ids = all.checked ? new Set(doc.words.map((w) => w.id)) : new Set();
      area.innerHTML = "";
      paint();
    };
    button("pick-clear", () => {
      wordPick.ids = new Set();
      area.innerHTML = "";
      paint();
      all.focus();
    });
    button("pick-practice", () => L.Router.go(testHref("pick:" + id).slice(1))); // 先選考法（勾選的字用 tickedKeys 拿）
    // 只印勾選的字：練習卷的標題寫上字數
    button("pick-export", () => {
      const words = picked();
      const part = { ...set, document: { ...doc, set: { ...doc.set, title: `${doc.set.title}（${words.length} 個字）` }, words } };
      download(L.VocabExport.filename(part), L.VocabExport.create(part), "text/html;charset=utf-8");
    });
    // 另存成新的單字本：先問名稱
    button("pick-saveas", () => {
      const open = $("#pick-saveas").getAttribute("aria-expanded") === "true";
      $("#pick-saveas").setAttribute("aria-expanded", String(!open));
      if (open) {
        area.innerHTML = "";
        return;
      }
      const n = wordPick.ids.size;
      area.innerHTML = `<form class="card pick-form" id="pick-saveas-form"><label for="pick-title">新單字本的名稱</label><input id="pick-title" maxlength="100" value="${E(Array.from(`${doc.set.title}（精選 ${n} 字）`).slice(0, 100).join(""))}"><p class="muted small">會把勾選的 ${n} 個字複製成一本新的單字本；這一本不會改變。</p><div class="actions"><button type="submit">${icon("save")}另存 ${n} 個字</button><button type="button" class="quiet" id="pick-saveas-cancel">取消</button></div></form>`;
      $("#pick-saveas-cancel").onclick = () => {
        area.innerHTML = "";
        $("#pick-saveas").setAttribute("aria-expanded", "false");
        $("#pick-saveas").focus();
      };
      $("#pick-saveas-form").onsubmit = safe((e) => {
        e.preventDefault();
        parentOnly();
        const next = clone(doc);
        next.set = { ...next.set, title: $("#pick-title").value.trim() || doc.set.title };
        next.words = clone(picked());
        const made = mutate((s) => L.Vocab.addSet(s, next));
        wordPick = { setId: null, ids: new Set() };
        L.Router.go("vocab/edit/" + encodeURIComponent(made.id));
        notice(`已另存成「${made.document.set.title}」，共 ${made.document.words.length} 個字。`);
      });
      const title = $("#pick-title");
      title.focus();
      title.select();
    });
    button("pick-delete", () => {
      parentOnly();
      const words = picked();
      if (words.length === total) {
        say("單字本至少要留一個字。要整本移除，請按最下面的「刪除這本」。", true);
        return;
      }
      if (!confirm(`確定從這本刪除勾選的 ${words.length} 個字？\n${words.map((w) => w.word).join("、")}`)) return;
      const next = clone(doc);
      next.words = next.words.filter((w) => !wordPick.ids.has(w.id));
      mutate((s) => L.Vocab.updateSet(s, id, next));
      wordPick.ids = new Set();
      // 刪好以後留在原來的位置：焦點回到全選，結果寫在工具列上
      const y = window.scrollY;
      vocabSet(id, true);
      window.scrollTo(0, y);
      const allBox = $("#pick-all");
      if (allBox) allBox.focus({ preventScroll: true });
      const line = $("#pick-count");
      if (line) line.textContent = `已刪除 ${words.length} 個字：${words.map((w) => w.word).join("、")}。`;
    });
    paint();
  }
  function vocabSet(id, edit = false) {
    updateStudentChip();
    const set = L.Vocab.getSet(state, id);
    const doc = set.document;
    const st = currentStudent();
    const recs = st ? L.Vocab.records(state, st.id) : null;
    const stats = st ? L.Vocab.setStats(state, st.id, set) : null;
    const editing = edit && !Lock.required();
    renderedUnlocked = editing && Lock.isSet();
    const route = "vocab/edit/" + encodeURIComponent(id);
    // 勾選：孩子可以只練勾選的字；家長可以只印、另存成新的一本、一次刪除
    if (wordPick.setId !== id) wordPick = { setId: id, ids: new Set() };
    const ids = new Set(doc.words.map((w) => w.id));
    for (const x of Array.from(wordPick.ids)) if (!ids.has(x)) wordPick.ids.delete(x);
    const canPick = editing || Boolean(st);
    // 按鈕上的字就是它的名稱（手機上換成短的寫法，裡面帶著勾了幾個字）
    const act = (idName, cls, ic, full, short, extra = "") =>
      `<button type="button" id="${idName}" class="${cls}"${extra}>${icon(ic)}<span class="pick-full">${full}</span><span class="pick-short">${short}</span></button>`;
    const n0 = '<b class="pick-n">0</b>';
    // 第一行：全選、勾了幾個、取消（不換行）；第二行：勾了以後才出現的按鈕
    const pickBar = canPick
      ? `<div class="pick-bar" id="pick-bar"><div class="pick-row"><label class="pick-all"><input type="checkbox" id="pick-all" aria-describedby="pick-count"><span>全選</span></label><p class="pick-count" id="pick-count" aria-live="polite"></p><button type="button" id="pick-clear" class="quiet small"><span class="pick-full">取消勾選</span><span class="pick-short">取消</span></button></div><div class="pick-actions">${
          editing
            ? act("pick-export", "small", "print", "匯出勾選的字", "匯出") +
              act("pick-saveas", "secondary small", "save", "另存成新的單字本", "另存", ' aria-expanded="false"') +
              act("pick-delete", "danger small", "trash", "刪除勾選的字", "刪除")
            : act("pick-practice", "small", "play", `練習勾選的 ${n0} 個字`, `練習勾選的 ${n0} 個字`)
        }</div></div><div id="pick-area"></div>`
      : "";
    const bankNote = `<details class="bank-note"><summary>${icon("info")}題庫怎麼出題？</summary><p>按「練習這本」，先選要怎麼考：看英選中、看中選英、看英文解釋（選單字或拼單字）、聽英拼字，或是混著出。拼出來的照平常的規則升級；用選的比較簡單，看英選中、看中選英最多幫一個字升到第 2 級，看英文解釋選單字最多到第 3 級。</p><p>不想選就按「幫我選」：每個字有 6 種題型（看單字選解釋、看解釋選單字、看中文選英文、例句填空、聽發音選字、拼字），新的字先考「認得」，答對越多次題型越難，最後考拼字。</p><p>每次練習的選項順序都會重新打亂；干擾選項不夠時，會從同一本的其他字補。AI 給的干擾選項如果常常比答案短（或長），看中文選英文、看解釋選單字、看單字選解釋會換上同一本裡長短不一樣的字，挑最長或最短的猜不到。</p><p>在該複習的時候答對，就升一級，下次隔 1、2、4、7、14 天再考；還沒到複習日就先練，只記下答對、不會提早升級。答錯就回到錯題本；要再答對兩次才離開，第二次要在隔天以後（當天可以先練一次）。隔 1、2、4 天都還記得（大約一週），就算熟練。</p></details>`;
    const words = `<section aria-labelledby="words-title"><div class="section-title"><h2 id="words-title">${icon("cards")}單字表</h2></div>${pickBar}<div class="word-list" id="word-list">${doc.words.map((w) => wordRowHTML(w, editing ? null : recs, editing, editing, canPick ? wordPick.ids : null)).join("")}</div>${editing ? `<details class="add-word"><summary>${icon("plus")}手動新增單字</summary><div id="add-word-area"></div></details>` : ""}</section>`;
    if (editing)
      main.innerHTML =
        crumb() +
        pageHead(
          `修改「${E(doc.set.title)}」`,
          `${E(doc.set.grade)} · ${doc.words.length} 個字 · 解釋難度 ${E(doc.set.level)}：${E(L.Vocab.LEVELS[doc.set.level])}。可以修改或刪除單字、看到干擾選項，也可以手動新增單字。`,
          `${icon("cards")}單字本`,
        ) +
        `<div class="stack"><section class="card set-panel set-tools"><div class="set-actions"><button id="set-export">${icon("print")}匯出練習卷（可列印）</button><button id="set-rename" class="secondary" aria-expanded="false">${icon("pencil")}修改名稱與年級</button><button id="set-download" class="secondary">${icon("download")}下載單字本檔</button><a class="button quiet" href="#vocab/set/${encodeURIComponent(id)}">${icon("eye")}看孩子的畫面</a></div><div id="set-rename-area"></div>${balanceHTML({ word: L.Vocab.lengthBias(doc.words, "word"), definition: L.Vocab.lengthBias(doc.words, "definition") }, "sheet")}</section>${words}<section class="card danger-zone"><h2>刪除這本單字本</h2><p class="muted">單字本會從單字庫移除；孩子的練習紀錄會保留，同一個字之後再加回來會接著算。</p><button id="set-delete" class="danger">${icon("trash")}刪除這本</button></section></div>`;
    else
      main.innerHTML =
        crumbTo("#vocab", "單字練習") +
        pageHead(
          E(doc.set.title),
          `${E(doc.set.grade)} · ${doc.words.length} 個字`,
          `${icon("list")}單字表`,
        ).replace("</header>", `<span class="vs-fan ph-fan" aria-hidden="true" lang="en">${doc.words.slice(0, 3).map((w) => `<i>${E(w.word)}</i>`).join("")}</span></header>`) +
        `<div class="stack"><section class="card set-panel"><div class="set-actions">${st ? `<a id="set-practice" class="button big" href="${testHref("set:" + id)}">${icon("play")}練習這本</a>` : '<a class="button big" href="#vocab">先選擇是誰在學習</a>'}</div>${stats ? `<div class="set-stats"><p class="muted" style="margin-bottom:8px">${E(st.name)}：${statLine(stats)}</p>${segBarHTML(stats)}${legendHTML()}</div>` : ""}${bankNote}</section>${words}<p class="vocab-parent">家長：<a href="${Lock.required() ? unlockHref(route) : "#" + route}">${Lock.required() ? icon("lock") : ""}修改這本單字本、印練習卷</a></p></div>`;
    bindSpeak();
    button("set-export", () =>
      download(
        L.VocabExport.filename(set),
        L.VocabExport.create(set),
        "text/html;charset=utf-8",
      ),
    );
    button("set-download", () =>
      download(
        String(doc.set.title).replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g, "_").slice(0, 80) +
          ".vocab.json",
        JSON.stringify(doc, null, 2),
      ),
    );
    button("set-delete", () => {
      parentOnly();
      if (
        !confirm(
          `確定刪除「${doc.set.title}」？單字本會從單字庫移除；孩子的練習紀錄會保留，同一個字之後再加回來會接著算。`,
        )
      )
        return;
      mutate((s) => L.Vocab.removeSet(s, id));
      L.Router.go("vocab");
      notice(`已刪除「${doc.set.title}」。`);
    });
    if (canPick) bindPick(id, set, doc, editing);
    button("set-rename", () => {
      const area = $("#set-rename-area");
      if (area.innerHTML) {
        area.innerHTML = "";
        $("#set-rename").setAttribute("aria-expanded", "false");
        return;
      }
      $("#set-rename").setAttribute("aria-expanded", "true");
      area.innerHTML = `<form class="word-form" id="set-rename-form"><div class="fields"><div><label for="rename-title">單字本名稱</label><input id="rename-title" maxlength="100" value="${E(doc.set.title)}"></div><div><label for="rename-grade">適用年級</label><input id="rename-grade" maxlength="50" value="${E(doc.set.grade)}"></div><div class="wide"><label for="rename-level">英文解釋的難度</label><select id="rename-level">${Object.entries(L.Vocab.LEVELS).map(([k, v]) => `<option value="${k}"${k === doc.set.level ? " selected" : ""}>${k} ${v}</option>`).join("")}</select></div></div><div class="actions"><button type="submit">儲存</button></div></form>`;
      $("#set-rename-form").onsubmit = safe((e) => {
        e.preventDefault();
        parentOnly();
        const next = clone(doc);
        next.set = {
          title: $("#rename-title").value,
          grade: $("#rename-grade").value,
          level: $("#rename-level").value,
        };
        const r = L.Vocab.validateSet(next);
        if (!r.ok) throw Error(r.errors[0]);
        const saved = mutate((s) => L.Vocab.updateSet(s, id, next));
        vocabSet(id, true);
        notice(
          saved.document.set.title !== r.value.set.title
            ? `已更新。已有同名的單字本，這本改名為「${saved.document.set.title}」。`
            : "已更新單字本名稱與年級。",
        );
      });
      $("#rename-title").focus();
    });
    main.querySelectorAll("[data-edit-word]").forEach(
      (b) =>
        (b.onclick = () => {
          const wid = b.dataset.editWord;
          const holder = main.querySelector(
            `[data-word-editor="${CSS.escape(wid)}"]`,
          );
          if (holder.innerHTML) {
            holder.innerHTML = "";
            b.setAttribute("aria-expanded", "false");
            return;
          }
          const w = doc.words.find((x) => x.id === wid);
          holder.innerHTML = wordFormHTML(w, "edit-" + wid);
          b.setAttribute("aria-expanded", "true");
          bindWordForm(
            holder,
            "edit-" + wid,
            id,
            (entry) => {
              const next = clone(doc);
              next.words = next.words.map((x) => (x.id === wid ? entry : x));
              return next;
            },
            (saved) => {
              b.setAttribute("aria-expanded", "false");
              if (!saved) return;
              const changed =
                L.Vocab.key(saved.words.find((x) => x.id === wid).word) !==
                L.Vocab.key(w.word);
              vocabSet(id, true);
              notice(
                changed
                  ? "已儲存。改了拼字，這個字的練習紀錄會重新開始。"
                  : "已儲存修改。",
              );
            },
          );
        }),
    );
    main.querySelectorAll("[data-delete-word]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          parentOnly();
          const w = doc.words.find((x) => x.id === b.dataset.deleteWord);
          if (doc.words.length === 1)
            throw Error("單字本至少要有一個字；要整本移除請按「刪除這本」。");
          if (!confirm(`確定從這本刪除「${w.word}」？`)) return;
          const next = clone(doc);
          next.words = next.words.filter((x) => x.id !== w.id);
          mutate((s) => L.Vocab.updateSet(s, id, next));
          vocabSet(id, true);
          notice(`已刪除「${w.word}」。`);
        })),
    );
    const add = main.querySelector(".add-word");
    if (add)
      add.ontoggle = () => {
      const holder = $("#add-word-area");
      if (!add.open) {
        holder.innerHTML = "";
        return;
      }
      holder.innerHTML = wordFormHTML(null, "add");
      bindWordForm(
        holder,
        "add",
        id,
        (entry) => {
          const next = clone(doc);
          next.words.push(entry);
          return next;
        },
        (saved) => {
          if (!saved) {
            add.open = false;
            return;
          }
          vocabSet(id, true);
          notice("已加入單字表。");
        },
      );
    };
  }
  // ---------- 資料管理 ----------
  // ---------- 每日新字（自學） ----------
  // 大人和小孩都可以自學：每天從選好的領域學 3 個新字，每個字先認識、再用它造一個句子；
  // 寫好可以請 AI 批改，也可以自己檢查。學過的字隔天開始複習（題目畫面和單字練習共用）。
  const Daily = L.Daily;
  const DOMAIN_TONES = { ai: "sky", business: "sun", procurement: "teal", indirect: "plum" };
  const domainTone = (d) => (d ? DOMAIN_TONES[d.builtin || d.id] || Art.tone(d.name) : "slate");
  const domainTag = (d) =>
    `<span class="d-domain tone-${domainTone(d)}">${E(d ? d.name : "已刪除的領域")}</span>`;
  const levelName = (lv) => (Daily.LEVELS[lv] || Daily.LEVELS.kid).label;
  // 正在練的那一組：{ sid, day, set, step, shown }。step 是第幾個字（0 起算）、"sum"（看看我的句子）或 "done"（完成）。
  let dailyView = null;
  // 句子本的篩選與顯示數量、AI 加字的預覽：只在畫面的記憶體裡
  let bookFilter = "all",
    bookLimit = 60,
    wordsPreview = null;
  const dailyDraft = (sid, day, k) => `d|${sid}|${day}|${k}`;
  // 「明天」「後天」「11月20日」
  function dueDayText(iso) {
    const d = new Date(iso);
    const days = Math.round((localDay(d) - localDay(new Date())) / 86400000);
    if (days <= 0) return "今天";
    if (days === 1) return "明天";
    if (days === 2) return "後天";
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }
  function dayTitle(k) {
    const [y, m, d] = k.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("zh-TW", { month: "long", day: "numeric", weekday: "long" });
  }
  // 程度和領域的設定（第一次使用時是整頁，之後收在每日新字頁面下方）
  function dailyFormHTML(ln, first) {
    const level = ln ? ln.level : Daily.defaultLevel(L.Profiles.roleOf(currentStudent()));
    const all = Daily.domains(state);
    const picked = new Set(ln ? ln.domains : all.map((d) => d.id));
    const levels = Object.entries(Daily.LEVELS)
      .map(
        ([k, v]) =>
          `<label class="d-choice"><input type="radio" name="d-level" value="${k}"${k === level ? " checked" : ""}><span class="d-choice-body"><b>${v.label}</b><small>${v.note}</small></span></label>`,
      )
      .join("");
    const locked = Lock.required();
    const doms = all
      .map((d) => {
        const sample = d.words.slice(0, 3).map((w) => w.word).join(", ");
        const tile = `<label class="d-choice d-dom tone-${domainTone(d)}"><input type="checkbox" name="d-domain" value="${E(d.id)}"${picked.has(d.id) ? " checked" : ""}><span class="d-choice-body"><b>${E(d.name)}</b>${d.note ? `<small>${E(d.note)}</small>` : ""}<small class="d-sample">${d.words.length ? `<span lang="en">${E(sample)}${d.words.length > 3 ? "…" : ""}</span> · ${d.words.length} 個字` : "還沒有字"}</small></span></label>`;
        if (first) return tile;
        // 修改這個領域：改名、說明、單字表、刪除（上鎖時先輸入家長密碼，解鎖後回到這裡）
        const id = E(d.id);
        const edit = locked
          ? `<a class="button quiet small d-dom-edit" href="${unlockHref("daily")}" data-dom-unlock="${id}">${icon("lock")}<span>修改</span><span class="visually-hidden">「${E(d.name)}」（要先輸入家長密碼）</span></a>`
          : `<button type="button" class="quiet small d-dom-edit" data-dom-edit="${id}" aria-expanded="false" aria-controls="dde-${id}">${icon("edit")}<span>修改</span><span class="visually-hidden">「${E(d.name)}」</span></button>`;
        const editor = locked
          ? ""
          : `<div class="d-dom-editor tone-${domainTone(d)}" id="dde-${id}" role="group" aria-labelledby="dde-${id}-title" hidden><p class="d-dom-editor-title" id="dde-${id}-title">修改「${E(d.name)}」</p><div class="d-dom-fields"><div><label for="dde-${id}-name">領域名稱</label><input id="dde-${id}-name" maxlength="30" autocomplete="off" enterkeyhint="done" value="${E(d.name)}"></div><div><label for="dde-${id}-note">說明（選填）</label><input id="dde-${id}-note" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="例如：出國旅行會用到的英文" value="${E(d.note || "")}"></div></div><div class="d-dom-actions"><button type="button" class="small" data-dom-save="${id}">${icon("save")}儲存</button><button type="button" class="quiet small" data-dom-cancel="${id}">取消</button><span class="d-dom-more"><a class="button quiet small" href="#daily/domain/${encodeURIComponent(d.id)}">${icon("list")}單字表（${d.words.length} 個字）</a><button type="button" class="quiet small d-dom-delete" data-dom-delete="${id}">${icon("trash")}刪除</button></span></div></div>`;
        return `<div class="d-dom-item" data-dom="${id}">${tile}${edit}${editor}</div>`;
      })
      .join("");
    // 自選領域：自己新增想學的領域（上鎖時先輸入家長密碼）
    const custom = Lock.required()
      ? `<a class="d-choice d-custom" href="${unlockHref("daily/custom")}"><span class="d-custom-icon" aria-hidden="true">${icon("lock")}</span><span class="d-choice-body"><b>自選領域</b><small>新增領域要先輸入家長密碼</small></span></a>`
      : `<a class="d-choice d-custom" href="#daily/custom"><span class="d-custom-icon" aria-hidden="true">${icon("plus")}</span><span class="d-choice-body"><b>自選領域</b><small>工作、興趣、旅行都可以：輸入想學的領域，AI 幫你準備字</small></span></a>`;
    const who = currentStudent();
    const likesField = `<div class="d-likes">${likesPickHTML(who, "d-likes", "喜歡的事（選填）")}<p class="field-note">寫句子的時候，會提醒你可以寫這些事；請 AI 批改或準備字的時候，也會用這些主題寫例句（只送出主題，不含名字）。</p></div>`;
    return `<form id="d-setup" class="d-setup"><fieldset><legend>程度</legend><div class="d-choices d-levels">${levels}</div></fieldset><fieldset id="d-dom-set" tabindex="-1"><legend>想學的領域（可以選好幾個，每天輪流挑字）</legend><div class="d-choices d-domains">${doms}${custom}</div></fieldset>${likesField}<div class="actions"><button type="submit"${first ? ' class="big"' : ""}>${first ? `開始 ${icon("arrow")}` : `${icon("save")}儲存設定`}</button></div></form>`;
  }
  // 改了領域以後重畫首頁：「程度和領域」保持打開，還沒儲存的勾選留著，焦點回到剛剛的地方
  function refreshDailyHome(focus) {
    const form = $("#d-setup");
    const keep = form && {
      level: (form.querySelector('input[name="d-level"]:checked') || {}).value,
      boxes: new Map(Array.from(form.querySelectorAll('input[name="d-domain"]'), (x) => [x.value, x.checked])),
      likes: likesPickKeep(form),
    };
    dailyHome();
    const drawer = $("#d-settings");
    const f = $("#d-setup");
    if (!drawer || !f) return;
    drawer.open = true;
    if (keep) {
      const r = keep.level && f.querySelector(`input[name="d-level"][value="${CSS.escape(keep.level)}"]`);
      if (r) r.checked = true;
      likesPickRestore(f, keep.likes);
      f.querySelectorAll('input[name="d-domain"]').forEach((x) => {
        if (keep.boxes.has(x.value)) x.checked = keep.boxes.get(x.value);
      });
    }
    const el = focus && main.querySelector(focus);
    if (el) {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: "nearest" });
    }
  }
  // 上鎖時按了「修改」：解鎖後回到首頁，直接打開那個領域的修改表單（10 分鐘內有效）
  let pendingDomEdit = null;
  // 單字表從哪裡進來：自學首頁（"daily"）或領域管理頁，決定上方「回到」哪裡
  let domainReturn = null;
  function bindDomainEditors(form) {
    const editorOf = (id) => form.querySelector(`#dde-${CSS.escape(id)}`);
    const itemOf = (id) => form.querySelector(`.d-dom-item[data-dom="${CSS.escape(id)}"]`);
    const close = (id, back = true) => {
      const item = itemOf(id);
      if (!item) return;
      item.classList.remove("is-editing");
      const ed = editorOf(id);
      ed.hidden = true;
      // 沒有儲存就關掉：下次打開是原本的名稱和說明
      ed.querySelectorAll("input").forEach((i) => (i.value = i.defaultValue));
      const b = item.querySelector("[data-dom-edit]");
      b.setAttribute("aria-expanded", "false");
      if (back) b.focus();
    };
    const open = (id) => {
      form.querySelectorAll(".d-dom-item.is-editing").forEach((x) => close(x.dataset.dom, false));
      const item = itemOf(id);
      if (!item) return;
      item.classList.add("is-editing");
      const ed = editorOf(id);
      ed.hidden = false;
      item.querySelector("[data-dom-edit]").setAttribute("aria-expanded", "true");
      const input = ed.querySelector("input");
      input.focus({ preventScroll: true });
      input.select();
      ed.scrollIntoView({ block: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
    };
    const save = safe((id) => {
      parentOnly();
      const before = Daily.getDomain(state, id);
      const old = before.name;
      const d = mutate((s) =>
        Daily.editDomain(s, id, { name: $(`#dde-${CSS.escape(id)}-name`).value, note: $(`#dde-${CSS.escape(id)}-note`).value }),
      );
      notice(d.name !== old ? `已把「${old}」改成「${d.name}」。` : `已儲存「${d.name}」。`);
      refreshDailyHome(`[data-dom-edit="${CSS.escape(id)}"]`);
    });
    form.querySelectorAll("[data-dom-edit]").forEach((b) => (b.onclick = () => open(b.dataset.domEdit)));
    form.querySelectorAll("[data-dom-cancel]").forEach((b) => (b.onclick = () => close(b.dataset.domCancel)));
    form.querySelectorAll("[data-dom-save]").forEach((b) => (b.onclick = () => save(b.dataset.domSave)));
    // 在修改的表單裡按 Enter 是儲存這個領域（不是儲存整個設定），Esc 是取消
    form.querySelectorAll(".d-dom-editor input").forEach((input) =>
      input.addEventListener("keydown", (e) => {
        const id = input.closest(".d-dom-item").dataset.dom;
        if (e.key === "Enter" && !e.isComposing) {
          e.preventDefault();
          save(id);
        } else if (e.key === "Escape") {
          e.preventDefault();
          close(id);
        }
      }),
    );
    form.querySelectorAll("[data-dom-delete]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          parentOnly();
          const d = Daily.getDomain(state, b.dataset.domDelete);
          if (!confirm(`要刪除「${d.name}」嗎？這個領域的 ${d.words.length} 個字會一起刪除；學過的字、寫過的句子和複習紀錄都會保留。`))
            return;
          mutate((s) => Daily.removeDomain(s, d.id));
          notice(`已刪除「${d.name}」。`);
          refreshDailyHome("#d-dom-set");
        })),
    );
    form.querySelectorAll(".d-dom-more a").forEach((a) => a.addEventListener("click", () => (domainReturn = "daily")));
    form.querySelectorAll("[data-dom-unlock]").forEach((a) =>
      a.addEventListener("click", () => {
        pendingDomEdit = { id: a.dataset.domUnlock, at: Date.now() };
      }),
    );
    return open;
  }
  function bindDailySetup(after) {
    const form = $("#d-setup");
    if (!form) return;
    const openEditor = bindDomainEditors(form);
    bindLikesPick(form);
    if (pendingDomEdit && !Lock.required()) {
      const p = pendingDomEdit;
      pendingDomEdit = null;
      const drawer = $("#d-settings");
      // 等換頁做完（換頁時焦點會先放到標題、捲回頁首）再打開
      if (drawer && Date.now() - p.at < 10 * 60 * 1000 && form.querySelector(`[data-dom-edit="${CSS.escape(p.id)}"]`))
        setTimeout(() => {
          if (!document.body.contains(form)) return;
          drawer.open = true;
          openEditor(p.id);
        }, 0);
    }
    const custom = form.querySelector(".d-custom");
    if (custom)
      custom.addEventListener("click", () => {
        const st = currentStudent();
        if (!st) return;
        const setup = {
          level: (form.querySelector('input[name="d-level"]:checked') || {}).value,
          domains: Array.from(form.querySelectorAll('input[name="d-domain"]:checked'), (x) => x.value),
        };
        customView = customView && customView.sid === st.id ? { ...customView, setup } : newCustomView(st.id, setup);
      });
    form.onsubmit = safe((e) => {
      e.preventDefault();
      const st = currentStudent();
      if (!st) throw Error("請先點選是誰在學習。");
      const level = (form.querySelector('input[name="d-level"]:checked') || {}).value;
      const domains = Array.from(form.querySelectorAll('input[name="d-domain"]:checked'), (x) => x.value);
      const first = !Daily.learner(state, st.id);
      const likes = likesPickValue(form);
      mutate((s) => {
        Daily.setup(s, st.id, { level, domains });
        if (typeof likes === "string") L.Profiles.setInterests(s, st.id, likes);
      });
      const started = !Daily.today(state, st.id).planned;
      notice(
        first
          ? "設定好了！今天的新字已經排好。"
          : started
            ? "設定已儲存。今天開始練的字不變，接下來會照新的設定挑字。"
            : "設定已儲存，今天的字已經照新的設定重新排好。",
      );
      after();
    });
  }
  function dailySetup(st) {
    main.innerHTML = `<section class="daily-page d-first">${pageHead(`${E(st.name)}，每天 ${Daily.SIZE} 個新字，用它們造句`, "大人和小孩都可以自學。先選程度和想學的領域，之後隨時可以修改。", `${icon("pencil")}每日新字`)}<ol class="d-how" aria-label="每天怎麼練"><li><b>認識 ${Daily.SIZE} 個字</b><span>聽發音，看例句和中文意思。</span></li><li><b>每個字造一個句子</b><span>寫你自己的句子，寫越多記越牢。</span></li><li><b>看看寫得對不對</b><span>請 AI 批改，或自己檢查。學過的字隔天開始複習。</span></li></ol>${dailyFormHTML(null, true)}</section>`;
    bindDailySetup(() => {
      dailyHome();
      window.scrollTo(0, 0);
      const h = main.querySelector("h1");
      if (h) h.focus({ preventScroll: true });
    });
  }
  // 句子本裡的一句（每日新字首頁的「最近寫的句子」也用）
  function bookItemHTML(x, idx) {
    const chips = x.k
      .map((k) => {
        const hit = idx.get(k);
        return `<span class="d-chip tone-${domainTone(hit && hit.domain)}" lang="en">${E(hit ? hit.entry.word : k.slice(2))}</span>`;
      })
      .join("");
    const fb = x.fb;
    return `<li class="db-item${fb ? " v-" + fb.v : ""}"><div class="db-head">${chips}${x.kind === "mix" ? '<span class="badge soft">挑戰句</span>' : ""}${fb ? `<span class="d-verdict v-${fb.v}">${Daily.VERDICTS[fb.v]}</span>` : ""}</div><p class="db-text"><span lang="en">${E(x.text)}</span>${speakButton(x.text)}</p>${usedChunkHTML(x, "db-chunk")}${x.was ? `<p class="db-was"><span class="db-label">原本寫的</span><span lang="en">${E(x.was)}</span></p>` : ""}${fb && !fb.ok && fb.c !== x.text ? `<p class="db-fixed"><span class="db-label">改好的句子</span><span lang="en">${E(fb.c)}</span></p>` : ""}${fb ? `<p class="db-note">${E(fb.n)}</p>` : ""}</li>`;
  }
  // 選的領域還有幾個沒學過的字：明天有幾個、一共還剩幾個（最多數到 7；不算正在學的這一組）
  function dailyLeft(ln, now, words = []) {
    const list = Daily.pickWords(state, ln, 7, Daily.addDays(Daily.dayKey(now), 1), new Set(words.map((w) => w.k)));
    return { n: list.length, tomorrow: Math.min(Daily.SIZE, list.length) };
  }
  const tomorrowLine = (left) => (left.tomorrow ? `明天會有 ${left.tomorrow} 個新字。` : "選的領域都學完了，加一個領域，明天才有新的字。");
  function dailyHome() {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const ln = Daily.learner(state, st.id);
    if (!ln) {
      dailySetup(st);
      return;
    }
    domainReturn = null;
    const now = new Date();
    const t = Daily.today(state, st.id, now);
    const sum = Daily.stats(state, st.id, now);
    const idx = Daily.index(state);
    const set = t.sets[t.current];
    const total = set.words.length;
    const written = set.words.filter((w) => w.sentences.length).length;
    const extra = t.current > 0;
    const finished = Boolean(set.done);
    const slips = set.words
      .map(
        (w, i) =>
          `<li class="d-slip tone-${domainTone(w.domain)}${w.sentences.length ? " is-written" : ""}${w.adv ? " is-adv" : ""}" style="--i:${i}"><span class="d-slip-tab">${E(w.domain ? w.domain.name : "")}</span><span class="d-slip-word" lang="en">${E(w.word)}</span>${w.adv ? `<span class="d-slip-adv" title="一塊一塊學">${icon("blocks")}<span class="visually-hidden">（一塊一塊學）</span></span>` : ""}${finished && w.entry ? `<span class="d-slip-zh">${E(w.entry.zh)}</span>` : ""}<span class="d-slip-mark">${w.sentences.length ? icon("check") + '<span class="visually-hidden">已造句</span>' : '<span class="visually-hidden">還沒造句</span>'}</span></li>`,
      )
      .join("");
    let title, lead, cta;
    const left = dailyLeft(ln, now, set.words);
    // 快學完了先說一聲，不要等到哪天突然沒有字；做完今天的，上面那一句已經說了
    const few = !total || left.n > 6 || (!left.n && finished) ? "" : `<p class="d-few">${icon("info")}<span>${left.n ? `選的領域只剩 ${left.n} 個新字` : "選的領域只剩今天這一組新字"}，可以先加一個領域</span></p>`;
    const domainsButton = `<button type="button" class="quiet d-cta-domains" data-open-settings="domains">${icon("gear")}修改領域</button>`;
    if (!total) {
      title = "選的領域裡沒有新的字了";
      lead = E(Daily.NO_MORE);
      cta = `<button type="button" class="secondary" data-open-settings>${icon("gear")}選別的領域</button><a class="button secondary" href="${Lock.required() ? unlockHref("daily/custom") : "#daily/custom"}" data-custom-fresh>${icon(Lock.required() ? "lock" : "plus")}自選領域</a>`;
    } else if (finished) {
      title = extra ? `又多學了 ${total} 個字！` : `<span class="ph">今天的 ${total} 個字</span><span class="ph">完成了！</span>`;
      lead =
        sum.streak >= 2
          ? `已經連續 ${sum.streak} 天達成目標。${tomorrowLine(left)}`
          : `${tomorrowLine(left)}想多練一點，先複習舊字，會記得更牢。`;
      cta = `${left.n ? `<button id="d-more" class="secondary">${icon("plus")}再學 ${left.tomorrow} 個新字</button>` : ""}<button id="d-open" class="quiet">看看今天的句子</button><a class="button quiet" href="#listen/daily-today">${icon("headphones")}放著聽</a>${domainsButton}`;
    } else {
      title = extra ? `${E(st.name)}，再學 ${total} 個字` : `${E(st.name)}，今天的 ${total} 個字`;
      lead = written
        ? `已經寫了 ${written} / ${total} 句，寫完就完成了。`
        : "每個字先認識一下，再用它造一個句子。";
      cta = `<button id="d-start" class="big">${written === 0 ? "開始造句" : written < total ? "繼續造句" : "看看我的句子"} ${icon("arrow")}</button><a class="button quiet" href="#listen/daily-today">${icon("headphones")}放著聽</a>${domainsButton}`;
    }
    const date = now.toLocaleDateString("zh-TW", { month: "long", day: "numeric", weekday: "long" });
    const hero = `<section class="d-today${finished ? " is-finished" : ""}" aria-labelledby="d-title"><div class="d-today-head"><p class="kicker">${icon("pencil")}每日新字<span class="d-date">${E(date)}</span></p><h1 id="d-title" tabindex="-1">${ph(title)}</h1><p class="lead">${lead}</p></div>${total ? `<ol class="d-slips${total <= 3 ? " is-few" : ""}" style="--n:${total}" aria-label="${extra ? "這一組的字" : "今天的字"}">${slips}</ol>` : ""}<div class="actions d-cta">${cta}</div>${few}${finished ? `<div class="d-seal" aria-hidden="true">${Art.stamp("完成")}</div>` : ""}</section>`;
    const next = sum.due ? null : Daily.nextDue(state, st.id, now);
    const review = `<article class="card d-review${sum.due ? " is-due" : ""}"><h2>${icon("refresh")}複習</h2>${
      sum.due
        ? `<p class="big-num"><b>${Math.min(L.Today.SIZE, sum.due)}</b><span>個舊字，大約 ${L.Today.minutes(Math.min(L.Today.SIZE, sum.due))} 分鐘</span></p>${sum.due > L.Today.SIZE ? '<p class="d-queue">其他的在後面排隊，每天會輪到幾個。</p>' : ""}<div class="actions"><button id="d-review"${finished || !total ? ' class="big"' : ' class="secondary"'}>開始複習 ${icon("arrow")}</button>${sum.learned >= 4 ? `<a class="button quiet" href="#vocab/test/daily">${icon("target")}單字測驗</a>` : ""}</div>`
        : `<p>${sum.learned ? `今天沒有要複習的字。${next ? `下次複習是${dueDayText(next)}。` : ""}` : "完成今天的字以後，這些字隔天會回來複習，記得更牢。"}</p>${sum.learned >= 4 ? `<div class="actions"><a class="button secondary" href="#vocab/test/daily">${icon("target")}單字測驗</a></div>` : ""}`
    }<dl class="d-totals"><div><dt>學過的字</dt><dd>${sum.learned}</dd></div><div><dt>寫過的句子</dt><dd>${sum.sentences}</dd></div><div><dt>熟練的字</dt><dd>${sum.mastered}</dd></div></dl></article>`;
    const week = `<article class="card d-week"><h2>${icon("calendar")}這週</h2>${sum.goalDays ? `<p class="big-num"><b>${Daily.week(ln, now).filter((x) => x.on).length}</b><span>天學完新字</span></p><p class="d-week-line">${sum.streak >= 2 ? `已經連續 ${sum.streak} 天。` : `從開始到現在，一共 ${sum.goalDays} 天。`}</p>` : ""}${weekHTML(Daily.week(ln, now))}${sum.goalDays ? "" : '<p class="d-week-line">學完今天的新字，就會亮一格。</p>'}</article>`;
    const recent = ln.sentences.slice(-3).reverse();
    const book = `<section class="d-recent" aria-labelledby="d-recent-title"><div class="section-title"><h2 id="d-recent-title">${icon("chat")}最近寫的句子</h2></div>${recent.length ? `<ul class="db-list">${recent.map((x) => bookItemHTML(x, idx)).join("")}</ul><p class="d-more-link"><a href="#daily/book">打開我的句子本（${ln.sentences.length} 句）${icon("arrow")}</a></p>` : '<p class="muted">寫過的句子都會收在這裡，之後可以回來讀。</p>'}</section>`;
    const names = Daily.chosen(state, ln).map((d) => d.name).join("、");
    const settings = `<details class="drawer d-settings" id="d-settings"><summary>${icon("gear")}<span>程度：${E(levelName(ln.level))}　領域：${E(names)}</span></summary><div class="drawer-body">${dailyFormHTML(ln, false)}</div></details>`;
    const parent = `<p class="vocab-parent">${Lock.required() ? `家長：<a href="${unlockHref("daily/domains")}">${icon("lock")}解鎖後管理領域和單字</a>` : '家長：<a href="#daily/domains">管理領域和單字</a>'}</p>`;
    main.innerHTML = `<div class="daily-page">${hero}<div class="d-side">${review}${week}${playCardHTML(st, ln)}</div>${book}${settings}${parent}</div>`;
    // 每週任務：這一週還沒記下的時候記下；三個都完成了就蓋「任務」章
    if (ln) settleQuests(st);
    bindAnyGame(st);
    bindSpeak();
    bindDailySetup(() => dailyHome());
    const open = (step, setIndex = t.current) => {
      dailyView = { sid: st.id, day: t.day, set: setIndex, step, shown: null };
      if (L.Router.current() === "daily/today") dailySession();
      else L.Router.go("daily/today");
    };
    button("d-start", () => {
      if (Daily.today(state, st.id).planned) mutate((s) => Daily.start(s, st.id, new Date()));
      open(null);
    });
    button("d-open", () => open("sum"));
    button("d-more", () => {
      const index = mutate((s) => Daily.addSet(s, st.id, t.day));
      open(0, index);
    });
    button("d-review", () => startDailyReview({ size: L.Today.SIZE }));
    main.querySelectorAll("[data-open-settings]").forEach(
      (b) =>
        (b.onclick = () => {
          const d = $("#d-settings");
          d.open = true;
          // 「修改領域」：直接到領域那一段
          const target = b.dataset.openSettings === "domains" ? $("#d-dom-set") || d : d;
          if (target !== d) target.focus({ preventScroll: true });
          target.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
        }),
    );
    // 從這裡新增領域：照已經儲存的設定（不用設定區塊裡還沒儲存的選擇）
    main.querySelectorAll("[data-custom-fresh]").forEach((a) =>
      a.addEventListener("click", () => {
        if (customView) customView.setup = null;
      }),
    );
  }
  // 複習：題目畫面和單字練習共用（js/vocab-engine.js 出題，紀錄寫在每日新字裡）
  function startDailyReview(opts = {}) {
    const st = currentStudent();
    if (!st) throw Error("請先點選是誰在學習。");
    vocabSession = Daily.buildReview(
      state,
      st.id,
      { size: opts.size || 10, keys: opts.keys },
      new Date(),
      Math.random,
      speechReady(),
    );
    if (!vocabSession.items.length) {
      vocabSession = null;
      throw Error("目前沒有要複習的字。");
    }
    vocabSession.back = { href: "#daily", label: "回到每日新字" };
    const recs = Daily.reviewRecords(state, st.id);
    vocabSession.before = {};
    for (const q of vocabSession.items)
      vocabSession.before[q.key] = L.Vocab.status(
        Object.prototype.hasOwnProperty.call(recs, q.key) ? recs[q.key] : null,
      );
    notice("");
    if (L.Router.current() === "vocab/practice") vocabPractice();
    else L.Router.go("vocab/practice");
  }
  // ---------- 造句（一個字一個字來，最後看看全部的句子） ----------
  const firstOpen = (set) => {
    const i = set.words.findIndex((w) => !w.sentences.length);
    return i < 0 ? "sum" : i;
  };
  function dailySession() {
    const st = currentStudent();
    const ln = st ? Daily.learner(state, st.id) : null;
    if (!ln) {
      dailyView = null;
      L.Router.go("daily");
      return;
    }
    if (!dailyView || dailyView.sid !== st.id)
      dailyView = { sid: st.id, day: Daily.dayKey(new Date()), set: null, step: null, shown: null };
    const v = Daily.dayView(state, st.id, dailyView.day, false);
    if (!v) {
      dailyView = null;
      L.Router.go("daily");
      return;
    }
    if (dailyView.set === null || dailyView.set >= v.sets.length) dailyView.set = v.current;
    const set = v.sets[dailyView.set];
    if (dailyView.step === null) dailyView.step = set.done ? "done" : firstOpen(set);
    if (typeof dailyView.step === "number" && dailyView.step >= set.words.length) dailyView.step = "sum";
    if (dailyView.step === "done" && !set.done) dailyView.step = "sum";
    if (dailyView.step === "done") dailyDoneView(st, v, set);
    else if (dailyView.step === "sum") dailySumView(st, ln, v, set);
    else dailyWordView(st, ln, v, set, dailyView.step);
  }
  // 換到新的一步才播放出現的動畫、從頁首開始；同一步重畫時不再播
  function dailyFresh(tag) {
    const fresh = dailyView.shown !== tag;
    dailyView.shown = tag;
    if (fresh) window.scrollTo(0, 0);
    else settleEnter();
    return fresh;
  }
  function dailyFocus(selector, fresh) {
    if (!fresh) return;
    const place = () => {
      const h = main.querySelector(selector);
      if (h) h.focus({ preventScroll: true });
    };
    place();
    setTimeout(place, 0);
  }
  function dailyTop(st, set, active) {
    const total = set.words.length;
    const written = set.words.filter((w) => w.sentences.length).length;
    const dots = set.words
      .map(
        (w, j) =>
          `<li><button type="button" class="ds-dot${w.sentences.length ? " on" : ""}${j === active ? " now" : ""}" data-ds-go="${j}" aria-label="第 ${j + 1} 個字 ${E(w.word)}${w.sentences.length ? "（已造句）" : ""}"${j === active ? ' aria-current="step"' : ""}><span class="ds-dot-word" lang="en">${E(w.word)}</span><span class="ds-dot-num" aria-hidden="true">${j + 1}</span></button></li>`,
      )
      .join("");
    return `<div class="quiz-top ds-top"><a class="quiz-close" href="#daily" aria-label="回到每日新字" title="回到每日新字">${icon("x")}</a><ol class="ds-dots" aria-label="這一組的字">${dots}<li><button type="button" class="ds-dot ds-dot-sum${active === "sum" ? " now" : ""}" data-ds-go="sum" aria-label="看看我的句子"${active === "sum" ? ' aria-current="step"' : ""}>${icon("list")}</button></li></ol><span class="quiz-count" aria-label="已經造句 ${written} 個字，共 ${total} 個字">${written} / ${total}</span><span class="quiz-who">${avatar(st)}<span class="chip-name">${E(st.name)}</span></span></div>`;
  }
  // 頂端的字：換到另一個字（或看看我的句子）之前，先把正在寫的句子存起來
  function bindDailyTop(beforeLeave) {
    main.querySelectorAll("[data-ds-go]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          if (beforeLeave) beforeLeave();
          const go = b.dataset.dsGo;
          dailyView.step = go === "sum" ? "sum" : Number(go);
          dailySession();
        })),
    );
    const close = main.querySelector(".ds-top .quiz-close");
    if (close && beforeLeave)
      close.addEventListener("click", () => {
        try {
          beforeLeave();
        } catch (_) {
          // 存不進去（例如沒有英文字母）：草稿還在，下次回來可以接著寫
        }
      });
  }
  // 用了哪一種形式：「過去式」「同一家族的名詞，複數」
  function formText(f) {
    if (!f) return "";
    if (f.fam) {
      const pn = L.English.posName(f.fam.pos) || "字";
      const extra = f.label && !/^(單數|形容詞|副詞|不可數名詞|複數名詞)$/.test(f.label) ? `，${f.label}` : "";
      return `同一家族的${pn}${extra}`;
    }
    return f.label || "";
  }
  // 語塊的英文：someone、something 這些要換成自己內容的地方，畫成空格
  const chunkHTML = (text) =>
    L.English.chunkParts(text)
      .map((p) => (p.slot ? `<span class="ds-slot">${E(p.text)}</span>` : E(p.text)))
      .join("");
  // 進階：例句拆成一塊一塊，有這個字的那一塊上色
  function blocksHTML(e) {
    const list = Daily.blocksOf(e);
    const f = Daily.full(e);
    const key = list.findIndex((b) => L.English.findUse(b, f));
    return `<p class="ds-blocks" lang="en">${list.map((b, i) => `<span class="ds-block${i === key ? " is-key" : ""}">${E(b)}</span>`).join("")}</p>`;
  }
  // 語塊排排看：例句的語塊打散，照英文的順序點回去（也可以拖到句子上）。
  // 只是畫面上的練習，不寫入資料；排對了念一次整句。
  const canOrder = (e) => Daily.blocksOf(e).length > 1;
  const orderButtonHTML = (e) =>
    canOrder(e)
      ? `<button type="button" class="ds-order-btn" id="ds-order" aria-expanded="false" aria-controls="ds-order-game">${icon("blocks")}<span>排排看</span></button>`
      : "";
  const orderGameHTML = (e) =>
    canOrder(e)
      ? `<div class="ds-order" id="ds-order-game" hidden><p class="ds-order-lead">照英文的順序，一塊一塊點進句子裡（也可以拖過去）。</p><p class="ds-order-line" id="ds-order-line" lang="en"></p><div class="ds-order-tray" id="ds-order-tray" role="group" aria-label="還沒排的語塊" lang="en"></div><p class="ds-order-say" id="ds-order-say" role="status"></p></div>`
      : "";
  function bindOrder(e) {
    const btn = $("#ds-order"),
      game = $("#ds-order-game");
    if (!btn || !game) return;
    const blocks = Daily.blocksOf(e);
    const plain = game.closest(".ds-blocks-figure").querySelector(".ds-blocks");
    const line = $("#ds-order-line"),
      tray = $("#ds-order-tray"),
      say = $("#ds-order-say"),
      lead = game.querySelector(".ds-order-lead"),
      label = btn.querySelector("span");
    const key = blocks.findIndex((b) => L.English.findUse(b, Daily.full(e)));
    let placed = 0,
      misses = 0,
      slips = 0,
      dragged = false;
    // 還沒排的位置畫成虛線框，看得出還有幾塊
    const slots = () => {
      line.querySelectorAll(".ds-order-slot").forEach((s) => s.remove());
      line.insertAdjacentHTML("beforeend", '<span class="ds-order-slot" aria-hidden="true"></span>'.repeat(blocks.length - placed));
    };
    // kb：用鍵盤操作時才移動焦點（滑鼠、觸控不必，免得一直出現焦點框）
    const start = (kb = false) => {
      placed = 0;
      misses = 0;
      slips = 0;
      line.innerHTML = "";
      line.classList.remove("is-done");
      lead.hidden = false;
      tray.hidden = false;
      tray.innerHTML = Daily.orderStart(blocks)
        .map((p) => `<button type="button" class="ds-block ds-order-piece" data-text="${E(p.text)}">${E(p.text)}</button>`)
        .join("");
      slots();
      say.textContent = "";
      plain.hidden = true;
      game.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      label.textContent = "看答案";
      const first = tray.querySelector("button");
      if (kb && first) first.focus();
    };
    const close = () => {
      game.hidden = true;
      plain.hidden = false;
      btn.setAttribute("aria-expanded", "false");
      label.textContent = "排排看";
    };
    const place = (piece, kb = false) => {
      if (!piece || !piece.isConnected || placed >= blocks.length) return;
      const r = Daily.orderTry(blocks, placed, piece.dataset.text);
      tray.querySelectorAll(".is-hint").forEach((x) => x.classList.remove("is-hint"));
      if (!r.ok) {
        misses++;
        slips++;
        piece.classList.remove("is-wrong");
        void piece.offsetWidth;
        piece.classList.add("is-wrong");
        if (misses >= 2) {
          const hint = Array.from(tray.querySelectorAll(".ds-order-piece")).find((x) => x.dataset.text === r.next);
          if (hint) hint.classList.add("is-hint");
          say.textContent = "提示：下一塊是亮起來的那一塊。";
        } else say.textContent = "不是這一塊。看看中文，想想句子接下來是哪一塊。";
        return;
      }
      misses = 0;
      const span = document.createElement("span");
      span.className = "ds-block is-placed" + (placed === key ? " is-key" : "");
      span.textContent = piece.dataset.text;
      line.insertBefore(span, line.querySelector(".ds-order-slot"));
      const next = piece.nextElementSibling || piece.previousElementSibling;
      piece.remove();
      placed++;
      slots();
      if (r.done) {
        line.classList.add("is-done");
        lead.hidden = true;
        tray.hidden = true;
        // 一塊都沒放錯：多一點慶祝（說法換著來，都是真的：有沒有放錯過）
        const oc = cheerSay({
          streak: 0,
          only: true,
          pool: slips ? ["排對了！這就是例句的順序。", "排好了！句子就是這樣排的。", "排對了！"] : ["一塊都沒放錯，排對了！", "一次都沒放錯！", "每一塊都放對了！"],
        });
        if (!slips) oc.level = 2;
        say.innerHTML = cheerHTML(oc);
        if (!slips) confetti(line, 18);
        label.textContent = "再排一次";
        if (kb) btn.focus();
        if (speechReady()) speak(e.example);
      } else {
        say.textContent = `放好了，還有 ${blocks.length - placed} 塊。`;
        if (kb && next) next.focus();
      }
    };
    // 點擊事件的 detail 是 0：用鍵盤（Enter、空白鍵）按的
    btn.addEventListener("click", (ev) => {
      if (game.hidden || placed === blocks.length) start(ev.detail === 0);
      else close();
    });
    tray.addEventListener("click", (ev) => {
      if (dragged) {
        dragged = false;
        return;
      }
      place(ev.target.closest(".ds-order-piece"), ev.detail === 0);
    });
    // 拖拉：拖到上面的句子放開就是放進去；拖到別的地方放開就回到原位
    tray.addEventListener("pointerdown", (ev) => {
      const piece = ev.target.closest(".ds-order-piece");
      if (!piece || (ev.pointerType === "mouse" && ev.button !== 0)) return;
      const sx = ev.clientX,
        sy = ev.clientY,
        box = piece.getBoundingClientRect();
      let ghost = null;
      const over = (m) => {
        const r = line.getBoundingClientRect();
        return m.clientX >= r.left - 12 && m.clientX <= r.right + 12 && m.clientY >= r.top - 18 && m.clientY <= r.bottom + 18;
      };
      const move = (m) => {
        if (!ghost) {
          if (Math.hypot(m.clientX - sx, m.clientY - sy) < 8) return;
          ghost = piece.cloneNode(true);
          ghost.classList.add("ds-order-ghost");
          ghost.removeAttribute("data-text");
          ghost.style.width = box.width + "px";
          document.body.append(ghost);
          piece.classList.add("is-lifted");
        }
        if (m.cancelable) m.preventDefault();
        ghost.style.transform = `translate(${Math.round(m.clientX - (sx - box.left))}px, ${Math.round(m.clientY - (sy - box.top))}px) rotate(-2deg)`;
        line.classList.toggle("is-over", over(m));
      };
      const end = (u) => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
        line.classList.remove("is-over");
        if (!ghost) return;
        ghost.remove();
        piece.classList.remove("is-lifted");
        // 放開時瀏覽器還會送出一次點擊：這次拖拉已經處理過了
        dragged = true;
        setTimeout(() => (dragged = false), 0);
        if (u.type === "pointerup" && over(u)) place(piece);
      };
      window.addEventListener("pointermove", move, { passive: false });
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    });
  }
  function chunksHTML(e, list, picked) {
    const tiles = list
      .map((c) => {
        const on = c.en === picked;
        return `<li><button type="button" class="ds-chunk${on ? " is-picked" : ""}" data-chunk="${E(c.en)}" aria-pressed="${on}"><span class="ds-chunk-en" lang="en">${chunkHTML(c.en)}</span>${c.zh ? `<span class="ds-chunk-zh">${E(c.zh)}</span>` : ""}</button>${speakButton(c.en)}</li>`;
      })
      .join("");
    return `<section class="ds-chunks" aria-labelledby="ds-chunks-title"><h2 class="ds-chunks-title" id="ds-chunks-title">${icon("blocks")}一塊一塊學</h2><p class="ds-chunks-lead">英文是一塊一塊用的。先把整塊學起來，再把空格換成自己的內容，就是你的句子。</p><figure class="ds-blocks-figure">${blocksHTML(e)}${orderGameHTML(e)}${e.example_zh ? `<figcaption>${E(e.example_zh)}</figcaption>` : ""}<div class="listen-row">${speakButton(e.example, "聽例句")}${shadowHTML(e.example, "sentence", e.word)}${orderButtonHTML(e)}</div></figure>${tiles ? `<p class="ds-chunks-label">常用的語塊：點一塊，用它造句</p><ul class="ds-chunk-list">${tiles}</ul>` : ""}</section>`;
  }
  function dailyChecksHTML(c, word, chunk = null) {
    if (c.empty) return "";
    const item = (ok, text, tool = "") =>
      `<li class="${ok ? "ok" : "todo"}">${icon(ok ? "check" : "info")}<span>${text}</span>${tool}</li>`;
    const warn = (text) => `<li class="alert">${icon("warning")}<span>${text}</span></li>`;
    const form = c.form ? formText(c.form) : "";
    const capEnd = c.capital && c.end;
    return [
      c.cjk ? warn("句子裡有中文，請用英文寫。") : "",
      c.copied ? warn("和例句一樣喔，試著寫你自己的句子。") : "",
      chunk
        ? item(
            chunk.used,
            chunk.used
              ? `用到了${chunk.other ? "另一塊" : ""}語塊 <b lang="en">${chunkHTML(chunk.text)}</b>`
              : `還沒用到這一塊（動詞可以換時態，someone、something 換成你的內容）`,
          )
        : "",
      item(
        c.uses,
        c.uses
          ? `用到了 <b lang="en">${E(c.form ? c.form.text : word)}</b>${form ? `（${E(form)}）` : ""}`
          : `還沒用到 <b lang="en">${E(word)}</b>（可以換時態、單複數，或用同一家族的字）`,
      ),
      item(c.long, c.long ? `是完整的句子（${c.words} 個字）` : `再多寫一點，至少 ${c.minWords} 個英文字`),
      item(
        capEnd,
        capEnd ? "開頭大寫，句尾有標點" : !c.capital ? "第一個字母要大寫" : "句尾加上 . ? 或 !",
        capEnd ? "" : `<button type="button" class="link-btn ds-fix-inline" data-ds-fix="${!c.capital ? "cap" : "end"}">幫我改</button>`,
      ),
    ].join("");
  }
  // 文法小幫手：每一項都有改好的寫法，按「改好」直接換掉
  const issueId = (x) => `${x.start}:${x.end}:${x.to}`;
  function grammarHTML(issues) {
    if (!issues.length) return "";
    const items = issues
      .slice(0, 6)
      .map(
        (x) =>
          `<li class="ds-issue"><p class="ds-issue-fix"><span class="ds-was" lang="en">${E(x.before)}</span><span class="ds-arrow" aria-hidden="true"></span><span class="visually-hidden">改成</span><span class="ds-now" lang="en">${E(x.after)}</span></p><p class="ds-issue-why">${E(x.msg)}</p><button type="button" class="secondary small" data-ds-issue="${E(issueId(x))}">改好</button></li>`,
      )
      .join("");
    return `<div class="ds-grammar-head"><h2>${icon("bulb")}文法小幫手</h2>${issues.length > 1 ? `<button type="button" class="quiet small" data-ds-issue="all">全部改好</button>` : ""}</div><ul class="ds-issues">${items}</ul>`;
  }
  // 字卡上的「字的變化」：時態、單複數、比較級，以及同一家族、詞性不同的字
  function formsHTML(e) {
    const f = Daily.full(e);
    const rows = L.English.table(f);
    const fam = /\s/.test(e.word.trim()) ? [] : f.family;
    if (!rows.length && !fam.length) return "";
    const rowsHTML = rows.length
      ? `<dl class="ds-forms-rows">${rows.map((r) => `<div><dt>${r.label}</dt><dd lang="en">${E(r.text)}</dd></div>`).join("")}</dl>`
      : "";
    const famHTML = fam.length
      ? `<div class="ds-family"><p class="ds-family-label">同一家族</p><ul>${fam
          .map(
            (x) =>
              `<li><b lang="en">${E(x.word)}</b>${x.pos ? `<span class="pos">${E(x.pos)}</span>` : ""}${x.zh ? `<small>${E(x.zh)}</small>` : ""}</li>`,
          )
          .join("")}</ul></div>`
      : "";
    return `<section class="ds-forms" aria-label="字的變化"><p class="ds-forms-title">字的變化<small>${rows.length && fam.length ? "時態、單複數和同一家族的字，用哪一個造句都可以" : fam.length ? "用同一家族的字造句也可以" : "用哪一種形式造句都可以"}</small></p>${rowsHTML}${famHTML}</section>`;
  }
  // 一句要交給 AI 批改的句子
  function sentenceRequest(st, ln, id) {
    const role = L.Profiles.roleOf(st);
    const make = () => {
      const it = Daily.item(state, st.id, id);
      if (!it) throw Error("找不到這個句子，請再寫一次。");
      const r = L.PromptEngine.sentences(ln.level, [it], role, L.Profiles.interestsOf(st));
      r.refresh = make;
      return r;
    };
    return make();
  }
  // AI 批改的區塊（造句那一步）：已經批改過就顯示結果，正在檢查時放 AI 或複製貼上的步驟
  function dailyReviewHTML(x) {
    const f = x.fb;
    const tools = [];
    if (!f.ok && f.c !== x.text)
      tools.push(`<button type="button" class="secondary small" data-ds-adopt="${E(x.id)}">${icon("check")}改成這一句</button>`);
    if (!f.ok && f.b && f.b !== x.text && f.b !== f.c)
      tools.push(`<button type="button" class="quiet small" data-ds-adopt="${E(x.id)}" data-which="b">用「也可以這樣說」的句子</button>`);
    if (!f.ok && f.v !== "great") tools.push(`<button type="button" class="quiet small" data-ds-self>${icon("edit")}我自己改</button>`);
    return `<section class="ds-review v-${f.v}" aria-labelledby="ds-review-title"><h2 id="ds-review-title" class="ds-review-title">${icon("sparkle")}AI 的批改</h2>${dailyFeedbackHTML(x)}${tools.length ? `<div class="actions ds-review-tools">${tools.join("")}</div>` : ""}<p class="ai-note">${icon("info")}<span>AI 的批改是參考，它也會出錯。覺得怪怪的，可以問大人或查字典。</span></p><p class="ds-stale">${icon("info")}<span>句子改過了。按「檢查這一句」，再請 AI 看一次。</span></p></section>`;
  }
  function checkPanelHTML() {
    const auto = AI.enabledFor(request);
    const kid = isKidKind(request);
    const title = `<h2 class="ds-review-title">${icon("sparkle")}檢查這一句</h2>`;
    if (auto && !kid && Lock.required())
      return `<section class="ds-review is-checking">${title}<p class="tip">用 AI 批改大人的句子，要先輸入家長密碼。 <a href="${unlockHref("daily/today")}">${icon("lock")}輸入家長密碼</a></p></section>`;
    if (auto) return `<section class="ds-review is-checking">${bridgeHTML("交給 ChatGPT 批改這一句", true, "請 AI 檢查這一句")}</section>`;
    // 還沒開啟 AI 自動批改：小孩先用文法小幫手，請家長幫忙；大人可以複製貼上給自己的 ChatGPT
    if (kid)
      return `<section class="ds-review is-checking">${title}<p class="muted">家長開啟「孩子練習時的 AI 批改」以後，按這個按鈕就會直接批改。現在可以先看上面的文法小幫手，或請家長幫你看看。</p><details class="ds-chatgpt"><summary>請 ChatGPT 批改（複製貼上）</summary>${bridgeHTML("")}</details></section>`;
    return `<section class="ds-review is-checking">${title}<p class="muted">把這一句交給你自己的 ChatGPT，再把回答貼回來就能看到批改。想要按一下就批改，可以請家長到「<a href="${Lock.required() ? unlockHref("ai") : "#ai"}">AI 自動整理</a>」開啟。</p>${bridgeHTML("")}</section>`;
  }
  function dailyWordView(st, ln, v, set, i) {
    const w = set.words[i];
    const e = w.entry;
    const fresh = dailyFresh(`${v.day}|${dailyView.set}|${i}`);
    const last = i === set.words.length - 1;
    request = null;
    if (!e) {
      main.innerHTML = `<div class="daily-session">${dailyTop(st, set, i)}<article class="card ds-sheet"><h1 class="ds-word" tabindex="-1" lang="en">${E(w.word)}</h1><p>這個字已經從領域裡刪除了，可以直接寫下一個字。</p><div class="actions"><button id="ds-next" class="big">${last ? "看看我的句子" : "下一個字"} ${icon("arrow")}</button></div></article></div>`;
      bindDailyTop(null);
      button("ds-next", () => {
        dailyView.step = last ? "sum" : i + 1;
        dailyView.check = null;
        dailySession();
      });
      return;
    }
    const first = w.sentences[0] || null;
    const key = dailyDraft(st.id, v.day, w.k);
    const draft = draftGet(key);
    const value = draft !== null ? draft : first ? first.text : "";
    const fe = Daily.full(e);
    // 進階（一塊一塊學）：每個字自己選；選了以後用語塊造句
    const adv = w.adv;
    const chunkList = adv ? Daily.chunksOf(e) : [];
    if (!dailyView.pick) dailyView.pick = {};
    // 選的那一塊：這次點過的、句子記下的（都要還在這個字的語塊裡），不然是第一塊
    const inList = (c) => Boolean(c) && chunkList.some((x) => x.en === c);
    let picked = adv
      ? [dailyView.pick[w.k], first && first.chunk].find(inList) || (chunkList[0] ? chunkList[0].en : "")
      : "";
    const holder = (c) => (c ? `用 ${c} 寫一個你自己的句子` : `用 ${e.word} 寫一個你自己的句子`);
    const toggle = `<button type="button" class="ds-adv-toggle" id="ds-adv" aria-pressed="${adv}">${icon("blocks")}<span>進階：一塊一塊學</span></button>`;
    const plain = `<figure class="ds-example"><blockquote><p lang="en">${exampleHTML(e)}</p></blockquote>${e.example_zh ? `<figcaption>${E(e.example_zh)}</figcaption>` : ""}<div class="listen-row">${speakButton(e.example, "聽例句")}${shadowHTML(e.example, "sentence", e.word)}</div></figure>${e.phrases.length ? `<p class="ds-phrases"><span class="ds-phrases-label">常見搭配</span>${e.phrases.map((p) => `<span class="ds-phrase" lang="en">${E(p)}</span>`).join("")}</p>` : ""}`;
    const card = `<header class="ds-card"><div class="ds-meta-row"><p class="ds-meta">${domainTag(w.domain)}<span class="ds-level">${Daily.WORD_LEVELS[e.level] || ""}</span><span class="ds-step">第 ${i + 1} 個字</span></p>${toggle}</div><h1 class="ds-word" tabindex="-1"><span lang="en">${E(e.word)}</span>${speakButton(e.word)}</h1><p class="ds-zh">${e.pos ? `<span class="pos">${E(e.pos)}</span>` : ""}${E(e.zh)}</p><p class="ds-def" lang="en">${E(e.definition)}</p>${adv ? chunksHTML(e, chunkList, picked) : plain}${formsHTML(e)}${!first && !set.done ? `<p class="ds-known"><button type="button" class="link-btn" id="ds-known">這個字我已經會了，換一個</button></p>` : ""}</header>`;
    const label = adv && picked
      ? `${icon("blocks")}<span>用這一塊造句：</span><span class="ds-pick" id="ds-pick" lang="en">${chunkHTML(picked)}</span>`
      : `${icon("pencil")}<span>換你用 <b lang="en">${E(e.word)}</b> 造一個句子</span>`;
    // 喜歡的事：每個字輪流提一件，想不到要寫什麼時可以寫自己喜歡的事
    const likes = L.Profiles.interestsOf(st);
    const idea = likes.length ? `<p class="ds-idea">${icon("star")}<span>也可以寫你喜歡的「${E(likes[i % likes.length])}」。</span></p>` : "";
    const write = `<section class="ds-write notebook${adv ? " is-adv" : ""}" aria-label="造句"><label for="ds-text">${label}</label>${e.hint ? `<p class="ds-hint">${icon("bulb")}<span>${E(e.hint)}</span></p>` : ""}${idea}<textarea id="ds-text" class="ruled ds-text" lang="en" maxlength="300" autocomplete="off" autocapitalize="sentences" autocorrect="off" spellcheck="true" enterkeyhint="${last ? "done" : "next"}" placeholder="${E(holder(picked))}">${E(value)}</textarea><ul class="ds-checks" id="ds-checks"></ul><div class="ds-grammar" id="ds-grammar" aria-live="polite" hidden></div><p class="hint-line">${icon("speaker")}<span>寫好按「聽聽看」，用耳朵再檢查一次；按「檢查這一句」請 AI 批改。</span><span class="draft-status"></span></p></section>`;
    // AI 的批改：存好的句子批改過就直接顯示；按了「檢查這一句」時放 AI（或複製貼上）的步驟
    let review = "";
    if (first && first.fb) review = dailyReviewHTML(first);
    else if (first && dailyView.check === w.k) {
      request = sentenceRequest(st, ln, first.id);
      review = checkPanelHTML();
    }
    const nav = `<div class="actions ds-nav"><button type="button" class="quiet" id="ds-listen">${icon("speaker")}聽聽看</button><span class="ds-gap"></span>${i > 0 ? `<button type="button" class="secondary" id="ds-prev">${icon("back")}上一個字</button>` : ""}<button type="button" class="secondary" id="ds-check">${icon("sparkle")}檢查這一句</button><button type="button" class="big" id="ds-next">${last ? "看看我的句子" : "下一個字"} ${icon("arrow")}</button></div>`;
    main.innerHTML = `<div class="daily-session">${dailyTop(st, set, i)}<article class="ds-sheet tone-${domainTone(w.domain)}${fresh ? " enter" : ""}">${card}${write}<div class="ds-review-area" id="ds-review">${review}</div>${nav}</article></div>`;
    const field = $("#ds-text"),
      checks = $("#ds-checks"),
      gbox = $("#ds-grammar");
    let shownGrammar = "";
    // 正在打最後一個字時，跟這個字有關的提醒先不出現
    const typingNow = () =>
      document.activeElement === field && field.selectionEnd === field.value.length && /[A-Za-z'’]$/.test(field.value);
    const issuesNow = (typing) => {
      const c = Daily.check(field.value, e, ln.level);
      return field.value.trim() && !c.cjk ? L.English.grammar(field.value, fe, { typing }) : [];
    };
    const refresh = (typing = typingNow()) => {
      const c = Daily.check(field.value, e, ln.level);
      // 進階：先看選的那一塊；沒用到時，用到這個字別的語塊也算
      let cu = null;
      if (adv && picked) {
        const got = Daily.chunkUsed(field.value, e, picked, first && first.chunk);
        cu = { text: got || picked, used: Boolean(got), other: Boolean(got) && got !== picked };
      }
      checks.innerHTML = dailyChecksHTML(c, e.word, cu);
      const html = grammarHTML(field.value.trim() && !c.cjk ? L.English.grammar(field.value, fe, { typing }) : []);
      if (html !== shownGrammar) {
        gbox.innerHTML = html;
        shownGrammar = html;
      }
      gbox.hidden = !html;
      const card = main.querySelector(".ds-review:not(.is-checking)");
      if (card && first && first.fb) card.classList.toggle("is-stale", field.value.replace(/\s+/g, " ").trim() !== first.text);
    };
    refresh(false);
    field.addEventListener("input", () => refresh());
    field.addEventListener("blur", () => refresh(false));
    bindDraft(field, key, main.querySelector(".ds-write .draft-status"));
    growNotes();
    bindSpeak();
    if (adv) bindOrder(e);
    // 改好：換掉句子裡的那一段，游標放在句尾，繼續寫
    const put = (text) => {
      field.value = text;
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.focus();
      field.setSelectionRange(field.value.length, field.value.length);
      refresh(false);
    };
    const keepFocus = (ev) => {
      if (ev.target.closest("button")) ev.preventDefault();
    };
    gbox.addEventListener("mousedown", keepFocus);
    checks.addEventListener("mousedown", keepFocus);
    gbox.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-ds-issue]");
      if (!b) return;
      const list = issuesNow(false);
      if (b.dataset.dsIssue === "all") {
        put(L.English.fixAll(field.value, list));
        notice("全部改好了，再讀一次看看。");
        return;
      }
      const x = list.find((y) => issueId(y) === b.dataset.dsIssue);
      if (!x) return refresh(false);
      put(L.English.fix(field.value, x));
      notice(`改好了：${x.after}`);
    });
    checks.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-ds-fix]");
      if (!b) return;
      put(b.dataset.dsFix === "cap" ? L.English.capitalize(field.value) : L.English.endPunct(field.value));
    });
    // 存下正在寫的句子（空的就不存）；沒改過就不寫入。進階時一起記下用的語塊
    const save = () => {
      const text = field.value;
      if (!text.trim()) return false;
      dropDraft();
      const cleaned = text.replace(/\s+/g, " ").trim();
      // 記下的語塊：選的那一塊、原本記下的、這個字其他的語塊，先用到的那一塊
      const chunkNow = adv ? Daily.chunkUsed(cleaned, e, picked, first && first.chunk) : "";
      const chunkChanged = adv && first && (first.chunk || "") !== chunkNow;
      if (!first || first.text !== cleaned || chunkChanged)
        mutate((s) => {
          Daily.saveSentence(s, st.id, v.day, w.k, text, new Date(), adv ? chunkNow : undefined);
          L.Profiles.markActive(s, st.id);
        });
      draftSet(key, "");
      return true;
    };
    // 進階的開關：這個字改成一塊一塊學（或回到一般的造句）；正在寫的句子留著
    button("ds-adv", () => {
      flushDraft();
      mutate((s) => Daily.setAdvanced(s, st.id, v.day, w.k, !adv));
      notice(adv ? "回到一般的造句。" : "一塊一塊學：點一塊語塊，用它造句。");
      dailySession();
      const t = $("#ds-adv");
      if (t) t.focus({ preventScroll: true });
    });
    // 點一塊語塊：用這一塊造句
    main.querySelectorAll("[data-chunk]").forEach(
      (b) =>
        (b.onclick = () => {
          picked = b.dataset.chunk;
          dailyView.pick[w.k] = picked;
          main.querySelectorAll("[data-chunk]").forEach((x) => {
            const on = x.dataset.chunk === picked;
            x.classList.toggle("is-picked", on);
            x.setAttribute("aria-pressed", String(on));
          });
          const pk = $("#ds-pick");
          if (pk) pk.innerHTML = chunkHTML(picked);
          field.placeholder = holder(picked);
          refresh(false);
          field.focus({ preventScroll: true });
          field.scrollIntoView({ block: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
        }),
    );
    const move = (step) => {
      const had = save();
      if (!had && !w.sentences.length && step !== i - 1) notice("這個字還沒造句，等一下再回來寫也可以。");
      dailyView.step = step;
      dailyView.check = null;
      dailySession();
    };
    const showReview = () => {
      const area = $("#ds-review");
      if (area && area.firstElementChild)
        area.firstElementChild.scrollIntoView({ block: "nearest", behavior: reduceMotion() ? "auto" : "smooth" });
    };
    button("ds-next", () => move(last ? "sum" : i + 1));
    button("ds-prev", () => move(i - 1));
    button("ds-listen", () => {
      if (!field.value.trim()) throw Error("先寫一個句子，再聽聽看。");
      speak(field.value);
    });
    // 檢查這一句：先存好，再請 AI 批改（開啟 AI 自動批改時直接開始）
    button("ds-check", () => {
      if (!field.value.trim()) {
        field.focus();
        throw Error("先寫一個句子，再檢查。");
      }
      if (first && first.fb && first.text === field.value.replace(/\s+/g, " ").trim()) {
        notice("這一句已經批改好了，結果在下面。");
        showReview();
        return;
      }
      save();
      dailyView.check = w.k;
      dailySession();
      showReview();
    });
    if (request)
      bindBridge((value, req) => {
        const n = mutate((s) => Daily.applyFeedback(s, st.id, v.day, value, req.context.items, new Date()));
        dailyView.check = null;
        notice(n ? "批改好了，結果在句子下面。" : "送出以後句子又改過了，請再檢查一次。");
        dailySession();
        showReview();
      }, true);
    // 改成 AI 改好的句子（或「也可以這樣說」的句子）
    main.querySelectorAll("[data-ds-adopt]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          dropDraft();
          mutate((s) => {
            Daily.adopt(s, st.id, b.dataset.dsAdopt, b.dataset.which === "b" ? "b" : "c", new Date());
            L.Profiles.markActive(s, st.id);
          });
          draftSet(key, "");
          notice("已經改好了。大聲唸一次，把正確的寫法記起來。");
          dailySession();
          const f2 = $("#ds-text");
          if (f2) f2.focus({ preventScroll: true });
        })),
    );
    main.querySelectorAll("[data-ds-self]").forEach(
      (b) =>
        (b.onclick = () => {
          field.focus();
          field.setSelectionRange(field.value.length, field.value.length);
        }),
    );
    // Enter：下一個字（Shift＋Enter 才換行；用輸入法選字時不算）
    field.addEventListener("keydown", (ev) => {
      if (ev.key !== "Enter" || ev.shiftKey || ev.isComposing || ev.keyCode === 229) return;
      ev.preventDefault();
      $("#ds-next").click();
    });
    button("ds-known", () => {
      if (!confirm(`確定已經會了「${e.word}」嗎？這個字之後不會再出現，會換成一個新的字。`)) return;
      const next = mutate((s) => Daily.markKnown(s, st.id, v.day, w.k));
      draftSet(key, "");
      dailyView.shown = null;
      dailyView.check = null;
      notice(next ? "換好了，這是新的字。" : "選的領域裡沒有別的新字了。");
      dailySession();
    });
    bindDailyTop(() => {
      save();
      dailyView.check = null;
    });
    dailyFocus(".ds-word", fresh);
  }
  // AI 改過的地方：刪掉的字畫線、加上的字標出來（改太多時只顯示改好的句子）
  function diffHTML(a, b) {
    const A = a.trim().split(/\s+/),
      B = b.trim().split(/\s+/);
    if (A.length > 80 || B.length > 80) return E(b);
    const m = A.length,
      n = B.length;
    const T = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = m - 1; i >= 0; i--)
      for (let j = n - 1; j >= 0; j--)
        T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    const out = [];
    let i = 0,
      j = 0,
      changed = 0;
    while (i < m && j < n) {
      if (A[i] === B[j]) {
        out.push(E(B[j]));
        i++;
        j++;
      } else if (T[i + 1][j] >= T[i][j + 1]) {
        out.push(`<del>${E(A[i++])}</del>`);
        changed++;
      } else {
        out.push(`<ins>${E(B[j++])}</ins>`);
        changed++;
      }
    }
    while (i < m) {
      out.push(`<del>${E(A[i++])}</del>`);
      changed++;
    }
    while (j < n) {
      out.push(`<ins>${E(B[j++])}</ins>`);
      changed++;
    }
    return changed > Math.max(m, n) ? E(b) : out.join(" ");
  }
  // AI 的批改：改了哪裡、說明、也可以這樣說。按了「改成這一句」以後，比對的是原本寫的和現在的句子
  function dailyFeedbackHTML(x) {
    const f = x.fb;
    const from = f.ok && x.was ? x.was : x.text;
    const to = f.ok ? x.text : f.c;
    return `<div class="ds-fb"><p class="ds-fb-head"><span class="d-verdict v-${f.v}">${Daily.VERDICTS[f.v]}</span>${f.ok ? `<span class="ds-adopted">${icon("check")}已經改好了</span>` : ""}</p>${from !== to ? `<p class="ds-fixed"><span class="visually-hidden">${f.ok ? "原本寫的：" + E(from) + "；" : ""}改好的句子：${E(to)}</span><span class="ds-diff" lang="en" aria-hidden="true">${diffHTML(from, to)}</span>${speakButton(to)}</p>` : ""}<p class="ds-note">${E(f.n)}</p>${f.b && f.b !== x.text ? `<p class="ds-better"><span class="ds-better-label">也可以這樣說</span><span lang="en">${E(f.b)}</span>${speakButton(f.b)}</p>` : ""}</div>`;
  }
  const usedChunkHTML = (x, cls = "ds-used-chunk") =>
    x.chunk ? `<p class="${cls}"><span class="ds-chunk-tag">${icon("blocks")}語塊</span><span class="ds-mini-block" lang="en">${chunkHTML(x.chunk)}</span></p>` : "";
  function sentenceHTML(x) {
    const adopt = x.fb && !x.fb.ok && x.fb.c !== x.text;
    return `<li class="ds-sentence${x.fb ? " v-" + x.fb.v : ""}" data-sentence="${E(x.id)}">${usedChunkHTML(x)}<p class="ds-said"><span lang="en">${E(x.text)}</span>${speakButton(x.text)}</p>${x.fb ? dailyFeedbackHTML(x) : ""}<div class="ds-tools">${adopt ? `<button type="button" class="secondary small" data-ds-adopt="${E(x.id)}">${icon("check")}改成這一句</button>` : ""}<button type="button" class="quiet small" data-ds-edit="${E(x.id)}" aria-expanded="false">${icon("edit")}改寫</button><button type="button" class="quiet small" data-ds-del="${E(x.id)}">${icon("trash")}刪除</button></div><div class="ds-editor" data-ds-editor="${E(x.id)}" hidden></div></li>`;
  }
  // 換個形式再造一句：這個字還沒用過的時態、單複數或同一家族的字
  function triesHTML(w) {
    if (!w.entry) return "";
    if (w.adv) {
      // 一塊一塊學的字：還沒用過的語塊
      const usedChunks = new Set(w.sentences.map((x) => x.chunk).filter(Boolean));
      const rest = Daily.chunksOf(w.entry)
        .filter((c) => !usedChunks.has(c.en))
        .slice(0, 3);
      if (rest.length)
        return `<div class="ds-try is-chunks"><span class="ds-try-label">換一塊語塊再造一句</span>${rest
          .map(
            (c) =>
              `<button type="button" class="ds-try-chip ds-try-block" data-ds-try="${E(w.k)}" data-try-chunk="${E(c.en)}" lang="en">${chunkHTML(c.en)}</button>`,
          )
          .join("")}</div>`;
    }
    const used = new Set(w.sentences.map((x) => (Daily.usedForm(x.text, w.entry) || {}).key).filter(Boolean));
    const list = L.English.suggest(Daily.full(w.entry), used).slice(0, 3);
    if (!list.length) return "";
    return `<div class="ds-try"><span class="ds-try-label">換個形式再造一句</span>${list
      .map(
        (t) =>
          `<button type="button" class="ds-try-chip" data-ds-try="${E(w.k)}" data-try="${E(`${t.text}（${t.label}）`)}"><span>${E(t.label)}</span><b lang="en">${E(t.text)}</b></button>`,
      )
      .join("")}</div>`;
  }
  const sentenceFieldHTML = (id, label, value = "", placeholder = "") =>
    `<label for="${id}" class="visually-hidden">${label}</label><textarea id="${id}" class="ds-line" lang="en" rows="2" maxlength="300" autocomplete="off" autocapitalize="sentences" autocorrect="off" spellcheck="true" placeholder="${E(placeholder)}">${E(value)}</textarea>`;
  // 挑戰句：這一組的字排在寫句子的地方正上方，邊寫邊看；用到的字會亮起來
  function mixBankHTML(set, tag) {
    const words = set.words.filter((w) => w.word);
    if (!words.length) return "";
    const id = `ds-mix-bank-${tag}`;
    return `<div class="ds-mix-bank"><p class="ds-mix-bank-label" id="${E(id)}">${dailyView.set ? "這" : "今天的"} ${words.length} 個字</p><ul aria-labelledby="${E(id)}">${words
      .map(
        (w) =>
          `<li data-mix-k="${E(w.k)}"><span class="ds-mix-tick" aria-hidden="true">${icon("check")}</span><b lang="en">${E(w.word)}</b>${w.entry && w.entry.zh ? `<small>${E(w.entry.zh)}</small>` : ""}<span class="visually-hidden" data-mix-state></span></li>`,
      )
      .join("")}</ul></div>`;
  }
  const MIX_TIP = "用到的字會亮起來，至少要用 2 個。";
  const mixFieldHTML = (id, label, value, placeholder) =>
    `<div class="ds-mix-field">${sentenceFieldHTML(id, label, value, placeholder)}<p class="ds-mix-count" data-mix-count aria-live="polite">${MIX_TIP}</p></div>`;
  // 邊寫邊看用到哪幾個字（和 js/daily-engine.js 的挑戰句一樣：這一天每一組的字都算，任何形式都可以）。
  // verb：按鈕做的事（新的挑戰句是「加入」，改寫是「儲存」）
  function bindMixBank(form, v, verb = "加入") {
    const field = form && form.querySelector("textarea");
    const line = form && form.querySelector("[data-mix-count]");
    if (!field || !line) return;
    const entries = new Map();
    v.sets.forEach((x) => x.words.forEach((w) => w.entry && !entries.has(w.k) && entries.set(w.k, w.entry)));
    const update = () => {
      const t = field.value;
      const has = t.trim() !== "";
      const on = new Set();
      if (has) entries.forEach((e, k) => Daily.uses(t, e) && on.add(k));
      form.querySelectorAll("[data-mix-k]").forEach((li) => {
        const used = on.has(li.dataset.mixK);
        li.classList.toggle("is-used", used);
        li.querySelector("[data-mix-state]").textContent = used ? "（用到了）" : "";
      });
      const n = on.size;
      const text = !has
        ? MIX_TIP
        : n >= 2
          ? `用到 ${n} 個字，可以${verb === "加入" ? "加入挑戰句" : verb}了！`
          : n === 1
            ? `用到 1 個字，再用 1 個就可以${verb}。`
            : "還沒用到這幾個字，至少要用 2 個。";
      line.classList.toggle("is-ready", n >= 2);
      if (line.textContent !== text) line.textContent = text;
    };
    field.addEventListener("input", update);
    update();
  }
  function dailySumView(st, ln, v, set) {
    const fresh = dailyFresh(`${v.day}|${dailyView.set}|sum`);
    const total = set.words.length;
    const written = set.words.filter((w) => w.sentences.length).length;
    const missing = total - written;
    const items = set.words
      .map(
        (w, j) =>
          `<li class="ds-item tone-${domainTone(w.domain)}"><div class="ds-item-head">${domainTag(w.domain)}<strong lang="en">${E(w.word)}</strong>${w.entry ? `<span class="ds-item-zh">${E(w.entry.zh)}</span>` : ""}</div>${
            w.sentences.length
              ? `<ul class="ds-sentences">${w.sentences.map(sentenceHTML).join("")}</ul>${triesHTML(w)}<button type="button" class="quiet small ds-add" data-ds-add="${E(w.k)}" aria-expanded="false">${icon("plus")}再造一句</button><form class="ds-add-form ds-inline-form" data-ds-add-form="${E(w.k)}" hidden>${sentenceFieldHTML("ds-add-" + j, `再用 ${w.word} 造一句`, "", `再用 ${w.word} 寫一句`)}<div class="actions"><button type="submit" class="secondary small">${icon("plus")}加入</button><button type="button" class="quiet small" data-ds-add-cancel>取消</button></div></form>`
              : `<p class="ds-missing">還沒造句。<button type="button" class="secondary small" data-ds-go="${j}">去寫 ${icon("arrow")}</button></p>`
          }</li>`,
      )
      .join("");
    const names = set.words.slice(0, 2).map((w) => w.word);
    const mixHTML =
      total >= 2
        ? `<section class="ds-mix" aria-labelledby="ds-mix-title"><h2 id="ds-mix-title">${icon("star")}挑戰句</h2><p>用今天的兩個字以上寫一個句子，例如把 <b lang="en">${E(names[0])}</b> 和 <b lang="en">${E(names[1])}</b> 放進同一句。${L.Profiles.interestsOf(st).length ? `可以寫你喜歡的「${E(L.Profiles.interestsOf(st)[0])}」。` : ""}</p>${v.mix.length ? `<ul class="ds-sentences">${v.mix.map(sentenceHTML).join("")}</ul>` : ""}<form id="ds-mix-form" class="ds-inline-form">${mixBankHTML(set, "new")}${mixFieldHTML("ds-mix-text", "挑戰句", "", "寫一個用到兩個字以上的句子")}<div class="actions"><button type="submit" class="secondary">${icon("plus")}加入挑戰句</button></div></form></section>`
        : "";
    // 批改：這一天還沒批改過的句子
    const all = ln.sentences.filter((x) => x.day === v.day);
    const pend = Daily.pending(state, st.id, v.day);
    request = null;
    let check = "";
    if (all.length && !pend.length)
      check = `<section class="ds-check is-done"><h2>${icon("check")}每一句都批改好了</h2><p class="muted">改寫或再造新的句子以後，可以再請 AI 看一次。</p></section>`;
    else if (pend.length) {
      const role = L.Profiles.roleOf(st);
      request = L.PromptEngine.sentences(ln.level, pend, role, L.Profiles.interestsOf(st));
      request.refresh = () => L.PromptEngine.sentences(ln.level, Daily.pending(state, st.id, v.day), role, L.Profiles.interestsOf(st));
      const auto = AI.enabledFor(request);
      const locked = auto && !isKidKind(request) && Lock.required();
      const bridge = bridgeHTML("交給 ChatGPT 批改", true, "請 AI 批改");
      check = `<section class="ds-check" aria-labelledby="ds-check-title"><h2 id="ds-check-title">${icon("sparkle")}看看寫得對不對</h2><p class="muted">${pend.length === all.length ? `一共 ${pend.length} 句。` : `有 ${pend.length} 句還沒批改。`}</p>${
        auto
          ? locked
            ? `<p class="tip">用 AI 批改大人的句子，要先輸入家長密碼。 <a href="${unlockHref("daily/today")}">${icon("lock")}輸入家長密碼</a></p>`
            : bridge
          : `<details class="ds-chatgpt"><summary>請 ChatGPT 批改（複製貼上）</summary>${bridge}</details>`
      }<details class="ds-self"${auto ? "" : " open"}><summary>自己檢查</summary><ul><li>按 ${icon("speaker")} 聽一次，聽起來順嗎？</li><li>是誰在做什麼？主詞和動詞都有了嗎？</li><li>時間對嗎？已經發生的事用過去式。</li><li>和例句比一比，這個字的用法一樣嗎？</li></ul></details></section>`;
    }
    const finish = !total
      ? `<p class="tip">${E(Daily.NO_MORE)}</p>`
      : set.done
        ? `<div class="ds-finished">${icon("check")}<span>這一組已經完成了。改寫或再造新的句子一樣會存下來。</span><a class="button secondary" href="#daily">回到每日新字</a></div>`
        : `<div class="ds-finish"><button id="ds-finish" class="big">${icon("check")}${dailyView.set ? `完成這 ${set.words.length} 個字` : `完成今天的 ${set.words.length} 個字`}</button><p class="muted">${missing ? `還有 ${missing} 個字沒有造句，寫完才能完成。` : "完成以後，這些字明天開始會回來複習。"}</p></div>`;
    main.innerHTML = `<div class="daily-session">${dailyTop(st, set, "sum")}<section class="ds-sum${fresh ? " enter" : ""}"><header class="ds-sum-head"><h1 tabindex="-1">${set.done ? "這一組的句子" : "看看我的句子"}</h1><p class="lead">${missing ? `還有 ${missing} 個字沒有造句，寫完就能完成。` : "讀一讀、聽一聽，再請 AI 看看，或自己檢查。"}</p></header><ol class="ds-list">${items}</ol>${mixHTML}${check}${finish}</section></div>`;
    bindSpeak();
    bindDailyTop(null);
    const again = () => {
      dailyView.shown = `${v.day}|${dailyView.set}|sum`;
      dailySession();
    };
    // 改寫
    main.querySelectorAll("[data-ds-edit]").forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.dsEdit;
          const holder = main.querySelector(`[data-ds-editor="${CSS.escape(id)}"]`);
          const x = ln.sentences.find((y) => y.id === id);
          if (!holder || !x) return;
          const opening = holder.hidden;
          holder.hidden = !opening;
          b.setAttribute("aria-expanded", String(opening));
          if (!opening) return;
          const mix = x.kind === "mix";
          holder.innerHTML = `<form class="ds-inline-form">${mix ? mixBankHTML(set, "edit-" + id) + mixFieldHTML("ds-edit-" + id, "改寫這一句", x.text) : sentenceFieldHTML("ds-edit-" + id, "改寫這一句", x.text)}<div class="actions"><button type="submit" class="secondary small">${icon("save")}儲存</button><button type="button" class="quiet small" data-ds-edit-cancel>取消</button></div>${x.fb ? '<p class="muted">儲存以後，這一句要重新批改。</p>' : ""}</form>`;
          if (mix) bindMixBank(holder.querySelector("form"), v, "儲存");
          const field = holder.querySelector("textarea");
          field.focus();
          field.setSelectionRange(field.value.length, field.value.length);
          holder.querySelector("[data-ds-edit-cancel]").onclick = () => {
            holder.hidden = true;
            b.setAttribute("aria-expanded", "false");
            b.focus();
          };
          holder.querySelector("form").onsubmit = safe((ev) => {
            ev.preventDefault();
            // 一塊一塊學的字：改寫以後看用到哪一塊語塊
            const word = x.kind === "word" ? set.words.find((y) => y.k === x.k[0]) : null;
            const chunk = word && word.adv && word.entry ? Daily.chunkUsed(field.value, word.entry, x.chunk) : undefined;
            mutate((s) => {
              Daily.editSentence(s, st.id, id, field.value, new Date(), chunk);
              L.Profiles.markActive(s, st.id);
            });
            notice("已經存好改寫的句子。");
            again();
          });
        }),
    );
    main.querySelectorAll("[data-ds-del]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          if (!confirm("要刪除這一句嗎？")) return;
          mutate((s) => Daily.removeSentence(s, st.id, b.dataset.dsDel));
          notice("已刪除這一句。");
          again();
        })),
    );
    // 再造一句（也可以從「換個形式再造一句」打開，提示要用哪一種形式）
    const addParts = (k) => ({
      b: main.querySelector(`[data-ds-add="${CSS.escape(k)}"]`),
      form: main.querySelector(`[data-ds-add-form="${CSS.escape(k)}"]`),
    });
    const openAdd = (k, hint, chunk = "") => {
      const { b, form } = addParts(k);
      if (!b || !form) return;
      const field = form.querySelector("textarea");
      const w = set.words.find((x) => x.k === k);
      form.dataset.chunk = chunk;
      field.placeholder = chunk ? `用這一塊再寫一句：${chunk}` : hint ? `用 ${hint}再寫一句` : `再用 ${w ? w.word : ""} 寫一句`;
      form.hidden = false;
      b.setAttribute("aria-expanded", "true");
      field.focus();
    };
    main.querySelectorAll("[data-ds-add]").forEach((b) => {
      const k = b.dataset.dsAdd;
      const { form } = addParts(k);
      if (!form) return;
      b.onclick = () => {
        if (form.hidden) openAdd(k, "");
        else {
          form.hidden = true;
          b.setAttribute("aria-expanded", "false");
        }
      };
      form.querySelector("[data-ds-add-cancel]").onclick = () => {
        form.hidden = true;
        b.setAttribute("aria-expanded", "false");
        b.focus();
      };
      form.onsubmit = safe((ev) => {
        ev.preventDefault();
        const chunk = form.dataset.chunk || "";
        const w = set.words.find((x) => x.k === k);
        const text = form.querySelector("textarea").value;
        // 一塊一塊學的字：記下用到的語塊（先看選的那一塊）
        const used = w && w.adv && w.entry ? Daily.chunkUsed(text, w.entry, chunk) : "";
        const added = mutate((s) => {
          const x = Daily.addSentence(s, st.id, { day: v.day, k, text, chunk: used }, new Date());
          L.Profiles.markActive(s, st.id);
          return x;
        });
        const f = w && w.entry ? Daily.usedForm(added.text, w.entry) : null;
        notice(
          added.chunk
            ? chunk && added.chunk !== chunk
              ? `又多了一個句子！這一句用了另一塊語塊「${added.chunk}」。`
              : `又多了一個句子！用了語塊「${added.chunk}」。`
            : chunk
              ? `又多了一個句子！這一句沒有用到「${chunk}」，下次試試看。`
              : f
                ? `又多了一個句子！這一句用了 ${f.text}（${formText(f)}）。`
                : "又多了一個句子！",
        );
        again();
      });
    });
    main.querySelectorAll("[data-ds-try]").forEach(
      (b) => (b.onclick = () => openAdd(b.dataset.dsTry, b.dataset.try || "", b.dataset.tryChunk || "")),
    );
    main.querySelectorAll("[data-ds-adopt]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          mutate((s) => {
            Daily.adopt(s, st.id, b.dataset.dsAdopt, "c", new Date());
            L.Profiles.markActive(s, st.id);
          });
          notice("已經改好了。大聲唸一次，把正確的寫法記起來。");
          again();
        })),
    );
    const mixForm = $("#ds-mix-form");
    if (mixForm) bindMixBank(mixForm, v);
    if (mixForm)
      mixForm.onsubmit = safe((ev) => {
        ev.preventDefault();
        mutate((s) => {
          Daily.addSentence(s, st.id, { day: v.day, mix: true, text: $("#ds-mix-text").value }, new Date());
          L.Profiles.markActive(s, st.id);
        });
        notice("挑戰成功！已經加入挑戰句。");
        again();
      });
    // Enter 送出（Shift＋Enter 換行）
    main.querySelectorAll("textarea.ds-line").forEach((field) =>
      field.addEventListener("keydown", (ev) => {
        if (ev.key !== "Enter" || ev.shiftKey || ev.isComposing || ev.keyCode === 229) return;
        ev.preventDefault();
        field.form.requestSubmit();
      }),
    );
    if (request)
      bindBridge((value, req) => {
        const n = mutate((s) => Daily.applyFeedback(s, st.id, v.day, value, req.context.items, new Date()));
        notice(n ? `批改好了，一共 ${n} 句。` : "送出以後句子又改過了，請再請 AI 看一次。");
        again();
        const first = main.querySelector(".ds-fb");
        if (first) first.scrollIntoView({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" });
      });
    button("ds-finish", () => {
      const stamped = mutate((s) => {
        Daily.finishSet(s, st.id, v.day, new Date());
        L.Profiles.markActive(s, st.id);
        return L.Stamps ? L.Stamps.award(s, st.id, "daily", new Date()) : null;
      });
      dailyView.step = "done";
      dailySession();
      stampMoment(stamped);
    });
    dailyFocus(".ds-sum-head h1", fresh);
  }
  // 完成時：今天的字住在地圖的哪一區（和同一區學過的字一起）
  function doneMapHTML(st, set) {
    const html = wordMapCompactHTML(L.WordMap.atlas(state, st.id, new Set(set.words.map((w) => w.k))));
    if (!html) return "";
    return `<section class="ds-done-map" aria-labelledby="ds-map-title"><h2 id="ds-map-title">${icon("map")}今天的字住在哪一區？</h2>${html}<p class="ds-done-map-link"><a href="#daily/map">打開我的單字地圖 ${icon("arrow")}</a></p></section>`;
  }
  // 新字學完了，值得高興的事：認識了幾個、寫了幾句、今天的路走完了
  function dailyGlad(p, set, count, extra, fresh) {
    const list = [];
    if (p.done && !extra) list.push({ id: "perfect", word: "", text: "今天的路，從頭走到尾了", tell: "你今天的路，從頭走到尾了" });
    list.push({ id: "mastered", word: "", text: `認識了 ${set.words.length} 個新字`, tell: `你今天認識了 ${set.words.length} 個新字` });
    if (count) list.push({ id: "letters", word: "", text: `自己寫了 ${count} 個句子`, tell: `你自己寫了 ${count} 個英文句子` });
    const w = set.words[set.words.length - 1];
    return L.Joy.glad(list, { fresh, ask: w ? `${w.word} 是什麼意思？你寫的句子念給我聽` : "" });
  }
  function dailyDoneView(st, v, set) {
    const fresh = dailyFresh(`${v.day}|${dailyView.set}|done`);
    const ln = Daily.learner(state, st.id);
    const sum = Daily.stats(state, st.id, new Date());
    const extra = dailyView.set > 0;
    const count = ln.sentences.filter((x) => x.day === v.day).length;
    const left = dailyLeft(ln, new Date(), set.words);
    const lead =
      (sum.streak >= 2 ? `已經連續 ${sum.streak} 天達成目標！` : tomorrowLine(left)) +
      `今天一共寫了 ${count} 個句子。`;
    const p = todayPlan(st);
    main.innerHTML = `<div class="daily-session"><section class="card ds-done${fresh ? " fresh" : ""}">${extra ? "" : todayRoadHTML(p, fresh ? Math.max(0, p.at - 1) : null)}<div class="ds-done-hero">${extra ? Art.mascot("cheer") + Art.stamp("完成") : ""}<h1 tabindex="-1">${extra ? `又學會 ${set.words.length} 個字了！` : `<span class="ph">今天的 ${set.words.length} 個字</span><span class="ph">完成了！</span>`}</h1><p class="lead">${lead}</p></div><ul class="ds-done-words">${set.words
      .map(
        (w) =>
          `<li class="tone-${domainTone(w.domain)}"><span class="ds-done-word" lang="en">${E(w.word)}</span><small>${E(w.entry ? w.entry.zh : "")}</small>${speakButton(w.word)}</li>`,
      )
      .join("")}</ul><p class="muted ds-done-note">這些字明天開始會回來複習。寫過的句子都收在句子本裡。</p>${dailyGlad(p, set, count, extra, fresh)}<div class="actions center ds-done-go">${extra ? '<a class="button big" href="#daily">回到每日新字</a>' : todayNextHTML(p)}</div>${doneMapHTML(st, set)}<nav class="actions center ds-done-more" aria-label="還想多練"><a class="button quiet" href="#daily/guess">${icon("target")}和小 AI 比填空</a><a class="button quiet" href="#play">${icon("gamepad")}玩小遊戲</a>${left.n ? `<button id="ds-more" class="quiet">${icon("plus")}再學 ${left.tomorrow} 個新字</button>` : ""}${L.Stamps ? `<a class="button quiet" href="#stamps">${icon("trophy")}看集章本</a>` : ""}</nav></section></div>`;
    bindSpeak();
    bindWordMap(main, L.WordMap.atlas(state, st.id, new Set(set.words.map((w) => w.k))));
    button("ds-more", () => {
      const index = mutate((s) => Daily.addSet(s, st.id, v.day));
      dailyView = { sid: st.id, day: v.day, set: index, step: 0, shown: null };
      dailySession();
    });
    bindToday(main);
    dailyFocus(".ds-done h1", fresh);
  }
  // ---------- 我的句子本 ----------
  function dailyBook() {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const ln = Daily.learner(state, st.id);
    if (!ln) {
      L.Router.go("daily");
      return;
    }
    const idx = Daily.index(state);
    const now = new Date();
    const filters = [
      ["all", "全部"],
      ["great", "很好"],
      ["fix", "小修改"],
      ["retry", "再想想"],
      ["none", "還沒批改"],
    ];
    const match = (x) =>
      bookFilter === "all" || (bookFilter === "none" ? !x.fb : Boolean(x.fb && x.fb.v === bookFilter));
    const count = (f) => ln.sentences.filter((x) => (f === "all" ? true : f === "none" ? !x.fb : x.fb && x.fb.v === f)).length;
    const list = ln.sentences.filter(match).slice().reverse();
    const shown = list.slice(0, bookLimit);
    const groups = [];
    for (const x of shown) {
      const g = groups[groups.length - 1];
      if (g && g.day === x.day) g.items.push(x);
      else groups.push({ day: x.day, items: [x] });
    }
    const chips = `<div class="d-filters" role="group" aria-label="篩選句子">${filters
      .map(([f, label]) => `<button type="button" class="d-filter" data-book-filter="${f}" aria-pressed="${bookFilter === f}">${label}<span>${count(f)}</span></button>`)
      .join("")}</div>`;
    const days = groups
      .map((g) => `<section class="db-day" aria-label="${E(dayTitle(g.day))}"><h2>${E(dayTitle(g.day))}</h2><ul class="db-list">${g.items.map((x) => bookItemHTML(x, idx)).join("")}</ul></section>`)
      .join("");
    const statusText2 = { new: "還沒複習", learning: "學習中", wrong: "要加強", mastered: "熟練" };
    const learned = Object.entries(ln.review)
      .map(([k, r]) => ({ k, r, hit: idx.get(k) }))
      .filter((x) => x.hit)
      .sort((a, b) => Date.parse(a.r.due) - Date.parse(b.r.due));
    const known = Object.entries(ln.seen)
      .filter(([, x]) => x.known)
      .map(([k]) => ({ k, hit: idx.get(k) }));
    const wordsHTML = learned.length
      ? `<ul class="db-words">${learned
          .map(({ r, hit }) => {
            const status = L.Vocab.status(r.seen ? r : null);
            const due = Date.parse(r.due) <= now.getTime();
            return `<li class="tone-${domainTone(hit.domain)}"><span class="db-word" lang="en">${E(hit.entry.word)}</span><small>${E(hit.entry.zh)}</small><span class="badge st-${status}">${statusText2[status]}</span><small class="muted">${due ? "今天要複習" : `下次複習：${dueDayText(r.due)}`}</small></li>`;
          })
          .join("")}</ul>`
      : '<p class="muted">學完第一組新字以後，學過的字會列在這裡。</p>';
    const knownHTML = known.length
      ? `<h3>按過「我已經會了」的字</h3><ul class="db-known">${known
          .map(({ k, hit }) => `<li><span lang="en">${E(hit ? hit.entry.word : k.slice(2))}</span><button type="button" class="quiet small" data-unknow="${E(k)}">放回去練習</button></li>`)
          .join("")}</ul>`
      : "";
    main.innerHTML =
      crumbTo("#daily", "每日新字") +
      pageHead("我的句子本", "每一句都是自己寫的。被 AI 改過的句子，可以再讀一次改好的寫法。", `${icon("chat")}${E(st.name)}的句子`, "book") +
      `<div class="stack daily-book">${ln.sentences.length ? chips + (days || '<p class="muted">沒有符合的句子。</p>') + (list.length > shown.length ? `<div class="actions center"><button type="button" id="book-more" class="secondary">再顯示 ${Math.min(60, list.length - shown.length)} 句</button></div>` : "") : `<div class="empty">${Art.mascot("curious")}<h2>還沒有句子</h2><p class="muted">到每日新字學今天的字，寫下的句子都會收在這裡。</p><div class="actions center"><a class="button" href="#daily">去每日新字</a></div></div>`}<details class="drawer db-learned"><summary>${icon("cards")}<span>學過的字（${learned.length}）</span></summary><div class="drawer-body">${learned.length ? `<p class="db-map-link"><a href="#daily/map">${icon("map")}看單字地圖：意思相近的字住在同一區</a></p>` : ""}${wordsHTML}${knownHTML}</div></details></div>`;
    bindSpeak();
    main.querySelectorAll("[data-book-filter]").forEach(
      (b) =>
        (b.onclick = () => {
          bookFilter = b.dataset.bookFilter;
          bookLimit = 60;
          dailyBook();
          const again = main.querySelector(`[data-book-filter="${bookFilter}"]`);
          if (again) again.focus();
        }),
    );
    button("book-more", () => {
      bookLimit += 60;
      dailyBook();
    });
    main.querySelectorAll("[data-unknow]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          mutate((s) => Daily.unknow(s, st.id, b.dataset.unknow));
          notice("放回去了，之後還會挑到這個字。");
          dailyBook();
          const d = main.querySelector(".db-learned");
          if (d) d.open = true;
        })),
    );
  }
  // ---------- 小小 AI：和小 AI 比填空、單字地圖、AI 小旅行（2026-11-24；同一天的第二版：轉盤、小機器人、收集式地圖、旅行地圖；
  // 2026-11-26 猜字頁改成填空：只看前面猜下一個字，常常是亂猜；AI 小旅行第 4 站還是猜下一個字，那一站講的就是這個） ----------
  // 都在這台裝置上算（js/tiny-lm.js、js/word-map.js、js/ai-tour.js），不連網、不送出。
  // 畫面上標清楚哪些是真的算出來的（真的算）、哪些是 App 畫來說明想法的（示意）。
  const TL = L.TinyLM;
  let tlTemp = 50; // 大膽程度的滑桿（0–100，50 是 1.0）：只在畫面的記憶體裡
  const tempOf = (v) => (v <= 50 ? 0.25 * Math.pow(4, v / 50) : Math.pow(2, (v - 50) / 50));
  const tempWord = (t) => (t < 0.45 ? "很小心" : t < 0.85 ? "小心" : t <= 1.2 ? "普通" : t <= 1.6 ? "大膽" : "很大膽");
  const tempText = () => {
    const t = tempOf(tlTemp);
    return `${tempWord(t)}（${t.toFixed(1)}）`;
  };
  const srcTag = (real) =>
    `<span class="src-tag ${real ? "is-real" : "is-demo"}">${icon(real ? "check" : "eye")}${real ? "真的算" : "示意"}</span>`;
  const num = (n) => Number(n).toLocaleString("zh-TW");
  const pct = (p) => (p > 0 && p < 0.005 ? "<1%" : `${Math.round(p * 100)}%`);
  const motion = () => !reduceMotion();
  // 鍵盤提示：只在有滑鼠和鍵盤的裝置顯示（CSS 決定）
  const kbdHint = (html) => `<p class="kbd-hint" aria-hidden="true">${icon("gamepad")}<span>${html}</span></p>`;
  // 這個畫面還在的時候才接鍵盤；打字的地方（輸入框、滑桿）不接
  function keysWhile(el, fn) {
    const on = (e) => {
      if (!document.body.contains(el)) {
        document.removeEventListener("keydown", on);
        return;
      }
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
      const t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      fn(e);
    };
    document.addEventListener("keydown", on);
  }
  // 彩色紙片（答對、贏了）：host 要是 position: relative
  function confetti(host, n = 18) {
    if (!host || !motion()) return;
    const box = document.createElement("span");
    box.className = "confetti";
    box.setAttribute("aria-hidden", "true");
    const colors = ["#f5c84c", "#3a8174", "#d2522e", "#2f6c8f", "#f0a482", "#8fe0cc"];
    for (let i = 0; i < n; i++) {
      const b = document.createElement("i");
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.6;
      const d = 46 + Math.random() * 64;
      b.style.setProperty("--x", `${Math.round(Math.cos(a) * d)}px`);
      b.style.setProperty("--y", `${Math.round(Math.sin(a) * d - 26)}px`);
      b.style.setProperty("--r", `${Math.round(Math.random() * 540 - 270)}deg`);
      b.style.setProperty("--c", colors[i % colors.length]);
      b.style.setProperty("--d", `${(0.75 + Math.random() * 0.45).toFixed(2)}s`);
      box.appendChild(b);
    }
    host.appendChild(box);
    setTimeout(() => box.remove(), 1500);
  }
  // ---------- 鼓勵（2026-11-27，2026-12-24 大改）：答對的稱讚、連續答對、獎牌 ----------
  // 說什麼、說說做什麼動作在 js/cheer.js；畫面（說說、紅筆圈、飛到進度條的星星、擊掌）在 js/joy.js。
  // 結果頁照成績給獎牌、慶祝（彩帶、煙火、氣球輪流）、破紀錄有緞帶、值得高興的事、跟家人擊掌。
  // 稱讚只說真的發生的事（見 js/cheer.js）。系統設定減少動態時，只有文字和擺好姿勢的圖。
  const Cheer = L.Cheer;
  const cheerTone = (st) => Cheer.tone(st || currentStudent());
  const cheerSeen = Cheer.history(); // 最近說過的話、用過的樣子（整個 App 共用）
  // 喜歡的事的圖示（貼紙常常用這些）
  function likesOf(st) {
    if (!st || !L.Profiles || !L.Profiles.interestsOf || !L.Profiles.INTEREST_IDEAS) return [];
    const names = new Set(L.Profiles.interestsOf(st));
    const I = L.Profiles.INTEREST_IDEAS;
    return [...I.kid, ...I.adult].filter((x) => names.has(x.name)).map((x) => x.icon);
  }
  // 要說的稱讚（加上叫名字、喜歡的事、最近用過的）
  function cheerSay(ctx = {}) {
    const st = ctx.who || currentStudent();
    const t = ctx.tone || cheerTone(st);
    return Cheer.praise({ ...ctx, tone: t, name: t === "kid" && st ? st.name : "", likes: likesOf(st), recent: cheerSeen });
  }
  const cheerWho = () => {
    const st = currentStudent();
    return { name: st ? st.name : "", tone: cheerTone(st) };
  };
  L.Joy.setup({ say: cheerSay, who: cheerWho });
  // 家人的聲音只放給小孩聽；試用的時候不放
  if (L.Voices)
    L.Voices.setup({
      who: () => {
        const st = currentStudent();
        return { sid: st ? st.id : "", kid: Boolean(st) && !TRIAL && !L.Profiles.isAdult(st) };
      },
    }); // 國小教室、動腦、數學……也說一樣的話（js/units-ui.js、js/brain.js）
  // 一次練習（或一局遊戲）的連對：{ n 現在連對幾題, best 最多, miss 上一題答錯 }
  const cheerRun = () => ({ n: 0, best: 0, miss: false });
  // 答完一題：更新連對；答對時回傳要說的話（記在題目上，重畫時同一句、同一個樣子）
  function cheerNext(run, correct, ctx = {}) {
    const s = Cheer.streak(run.n, correct, run.best);
    const back = run.miss;
    run.n = s.n;
    run.best = s.best;
    run.miss = !correct;
    if (!correct) return null;
    return cheerSay({ ...ctx, streak: s.n, back: ctx.back === undefined ? back : ctx.back });
  }
  // 這個字的複習紀錄（每日新字、小遊戲記在 Daily；單字本記在 Vocab）
  function wordRec(sid, k, daily = true) {
    try {
      const recs = daily ? L.Daily.reviewRecords(state, sid) : L.Vocab.records(state, sid);
      return recs && Object.prototype.hasOwnProperty.call(recs, k) ? recs[k] : null;
    } catch (_) {
      return null;
    }
  }
  // 這個字上一次出現是幾天前（每日新字和單字本兩邊都看，比較近的那一次）；從來沒有就是 0
  function gapOf(sid, k, now = new Date()) {
    const days = [wordRec(sid, k, true), wordRec(sid, k, false)]
      .filter((r) => r && r.seen > 0 && r.last)
      .map((r) => {
        const d = new Date(r.last);
        return Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
      })
      .filter((n) => Number.isFinite(n) && n >= 0);
    return days.length ? Math.min(...days) : 0;
  }
  // 答對時可以說的真的紀錄：上次答錯、以前錯過幾次、隔了幾天、第一次答、一共答對幾次、這次升級成熟練（沒記下來就什麼都不說）
  function wordFacts(prev, now, gap = 0) {
    if (!now || now.lastResult !== true) return {};
    const was = L.Vocab.status(prev),
      is = L.Vocab.status(now);
    return {
      fixed: Boolean(prev && prev.seen > 0 && prev.lastResult === false),
      wrong: prev ? Number(prev.wrong) || 0 : 0,
      gap,
      firstSeen: !prev || !prev.seen,
      times: now.right,
      mastered: is === "mastered" && was !== "mastered",
      left: was === "wrong" && is !== "wrong", // 錯題本裡沒有這個字了
    };
  }
  const cheerHTML = (c, o) => L.Joy.card(c, o);
  // 小遊戲答對了：紅筆圈起選的那一個、抓到的那一句、排好的字母
  function penMark() {
    const slots = Array.from(main.querySelectorAll(".lt-slots [data-lt-slot], .lt-slots .lt-slot"));
    if (slots.length) L.Joy.mark(slots[0].parentElement, { box: slots });
    else L.Joy.mark(main.querySelector("button.choice.correct, .sp-line.is-chosen"));
  }
  // 結果頁：值得高興的事（最多三件，都照真的紀錄）、跟家人擊掌。items：每一題 { word, ok, kind, letters, think, facts }；run：{ best }
  const gladHTML = (items, run, o = {}) => L.Joy.glad(Cheer.highlights(items, run || {}), o);
  const vocabGlad = (items, o) => gladHTML(items.map((q) => ({ word: q.word, ok: Boolean(q.result && q.result.correct), ...(q.did || {}) })), vocabSession.run, o);
  // 連對 3 題起撒彩帶；5 題起是跟說說擊掌，按下去才噴
  function cheerBurst(host, c) {
    if (host && c && c.level === 2) confetti(host, 18);
  }
  // 蓋章的畫面（集章本）還在的時候，等它關掉再做（最多等 6 秒）
  function afterStamp(fn) {
    let tries = 0;
    const wait = () => {
      if (document.querySelector(".stamp-moment") && tries++ < 40) setTimeout(wait, 150);
      else fn();
    };
    setTimeout(wait, 40);
  }
  // 結果頁的慶祝：彩帶、煙火、氣球（Cheer.tier 輪流挑）。蓋章的畫面還在的時候，獎牌、緞帶和慶祝等它關掉再出來
  function party(host, kind, n = 24) {
    if (!host || !motion()) return;
    host.classList.add("is-wait");
    afterStamp(() => {
      host.classList.remove("is-wait");
      if (n && document.body.contains(host)) partyNow(host, kind, n);
    });
  }
  function partyNow(host, kind, n) {
    if (kind !== "fireworks" && kind !== "balloons") {
      confetti(host, n);
      return;
    }
    const box = document.createElement("span");
    box.className = kind === "fireworks" ? "fireworks" : "balloons";
    box.setAttribute("aria-hidden", "true");
    const colors = ["#f5c84c", "#3a8174", "#d2522e", "#2f6c8f", "#e86f9a", "#8fe0cc"];
    if (kind === "fireworks") {
      const spots = [
        [24, 34, 0],
        [76, 26, 260],
        [50, 14, 520],
        [36, 18, 820],
        [64, 40, 1040],
      ].slice(0, n >= 30 ? 5 : n >= 20 ? 4 : 3);
      for (const [x, y, t] of spots) {
        const fw = document.createElement("span");
        fw.className = "fw";
        fw.style.setProperty("--fx", `${x}%`);
        fw.style.setProperty("--fy", `${y}%`);
        for (let i = 0; i < 14; i++) {
          const d = document.createElement("i");
          const a = (Math.PI * 2 * i) / 14;
          const r = 38 + (i % 2) * 14;
          d.style.setProperty("--x", `${Math.round(Math.cos(a) * r)}px`);
          d.style.setProperty("--y", `${Math.round(Math.sin(a) * r)}px`);
          d.style.setProperty("--c", colors[(i + t / 260) % colors.length | 0]);
          d.style.setProperty("--t", `${t}ms`);
          fw.appendChild(d);
        }
        box.appendChild(fw);
      }
    } else {
      const count = n >= 30 ? 8 : n >= 20 ? 6 : 5;
      for (let i = 0; i < count; i++) {
        const b = document.createElement("i");
        b.style.setProperty("--x", `${Math.round(6 + (88 * (i + 0.5)) / count + (Math.random() * 8 - 4))}%`);
        b.style.setProperty("--c", colors[i % colors.length]);
        b.style.setProperty("--t", `${Math.round(Math.random() * 500 + i * 90)}ms`);
        b.style.setProperty("--s", (0.85 + Math.random() * 0.35).toFixed(2));
        b.style.setProperty("--w", `${Math.round(Math.random() * 30 - 15)}px`);
        box.appendChild(b);
      }
    }
    host.appendChild(box);
    setTimeout(() => box.remove(), 3200);
  }
  // 結果頁：獎牌、新紀錄的緞帶、最多連對
  const medalHTML = (t, fresh = true) => (t && t.medal ? `<span class="medal-box">${Art.medal(t.medal, t.medalName, fresh && motion())}<span class="medal-name">${E(t.medalName)}</span></span>` : "");
  const recordHTML = () => `<p class="new-record">${icon("trophy")}新紀錄！</p>`;
  const bestStreakHTML = (n) => (n >= 3 ? `<p class="best-streak">${icon("flame")}最多連續答對 <b>${n}</b> 題</p>` : "");
  // 結果頁的話換著說：同一次結果只挑一次（重畫時不變）
  function onceFrom(holder, key, list) {
    if (!holder) return list[0];
    holder.picks = holder.picks || {};
    if (!Object.prototype.hasOwnProperty.call(holder.picks, key)) holder.picks[key] = list[Math.floor(Math.random() * list.length) % list.length];
    return holder.picks[key];
  }

  // 大膽程度（temperature）滑桿：同一頁可以有好幾個（轉盤下、接著寫），拉一個，其他的跟著動
  function tempHTML(id, small = false) {
    const t = tempText();
    return `<div class="tl-temp${small ? " is-small" : ""}"><label for="${id}">${icon("target")}大膽程度</label><div class="tl-temp-row"><span class="tl-temp-end">小心</span><input type="range" id="${id}" data-temp min="0" max="100" step="1" value="${tlTemp}" aria-valuetext="${E(t)}"><span class="tl-temp-end">大膽</span></div><output for="${id}" class="tl-temp-out" data-temp-out>${E(t)}</output>${small ? "" : '<p class="tl-temp-note">小心：幾乎都挑最大塊的字。大膽：小塊的字也常被挑到。</p>'}</div>`;
  }
  function bindTemp(box, onChange) {
    box.querySelectorAll("input[data-temp]").forEach((el) =>
      el.addEventListener("input", () => {
        tlTemp = Number(el.value);
        const text = tempText();
        main.querySelectorAll("input[data-temp]").forEach((x) => {
          if (x !== el) x.value = String(tlTemp);
          x.setAttribute("aria-valuetext", text);
        });
        main.querySelectorAll("[data-temp-out]").forEach((o) => (o.textContent = text));
        onChange(tempOf(tlTemp));
      }),
    );
  }
  // 小 AI 讀過什麼（數字都是真的）：平常只顯示一行，點開看細節
  function tlSourceText(c, fill = false) {
    return `小 AI 在這台裝置上算，不連網。它讀過 App 裡 ${num(c.model.words)} 個英文字；${fill ? "要填的這一句" : "要猜的那一句"}，它沒讀過。`;
  }
  function tlSourceHTML(c, extra = "", fill = false) {
    const n = c.corpus.counts;
    const parts = [`內建例句 ${num(n.examples)} 句`, `常用語塊 ${num(n.chunks)} 個`];
    if (n.books) parts.push(`單字本的例句 ${num(n.books)} 句`);
    if (n.mine) parts.push(`你寫的句子 ${num(n.mine)} 句`);
    const how = fill
      ? "填空的時候，它把每個選項放進空格，看「前面兩個字＋這個選項＋後面兩個字」連起來，像不像它讀過的句子。它記得哪兩個字、三個字常常連在一起：同樣的組合讀過越多次，越有把握。"
      : "它記得哪兩個字、三個字常常連在一起：同樣的組合讀過越多次，越有把握；只讀過一次，就不太相信。";
    return `<details class="tl-src"><summary>${srcTag(true)}<span>${tlSourceText(c, fill)}</span><span class="tl-src-more">它讀過什麼？</span></summary><div class="tl-src-body"><p>它讀過：${parts.join("、")}。${extra}</p><p>${how}轉盤上每一塊的大小，就是它算出來的機率。</p></div></details>`;
  }

  // ---------- 轉盤 ----------
  const WHEEL = ["#3a8174", "#e0a03a", "#2f6c8f", "#a2648f"];
  const WR = 104;
  const pol = (deg, r) => {
    const a = (deg * Math.PI) / 180;
    return [120 + r * Math.sin(a), 120 - r * Math.cos(a)];
  };
  function slicePath(a0, a1) {
    if (a1 - a0 >= 359.99) return `M 120 ${120 - WR} A ${WR} ${WR} 0 1 1 119.99 ${120 - WR} Z`;
    const [x0, y0] = pol(a0, WR);
    const [x1, y1] = pol(a1, WR);
    return `M 120 120 L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${WR} ${WR} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
  }
  // 第 k 塊從幾度開始（從上面的指針順時針量）
  const startOf = (shares, k) => shares.slice(0, k).reduce((a, p) => a + p * 360, 0);
  // 轉盤：每一塊的大小是機率。字寫在塊裡（太小的塊不寫，看旁邊的說明）；字跟著轉，但一直是正的
  function wheelSVG(words, shares) {
    let slices = "",
      labels = "";
    words.forEach((w, k) => {
      const a0 = startOf(shares, k);
      const a1 = a0 + shares[k] * 360;
      if (shares[k] > 0.0005) slices += `<path d="${slicePath(a0, a1)}" fill="${WHEEL[k % WHEEL.length]}"/>`;
      if (shares[k] >= 0.12) {
        const [lx, ly] = pol((a0 + a1) / 2, WR * 0.62);
        const x = lx.toFixed(1);
        const lines = labLines(w);
        const fs = lines.length > 1 ? 12 : w.length > 9 ? 12 : w.length > 7 ? 13 : 14;
        const body = lines.length > 1 ? lines.map((t, i) => `<tspan x="${x}" dy="${i ? 1.15 : -0.575}em">${E(t)}</tspan>`).join("") : E(w);
        labels += `<g class="wh-lab" style="transform-origin:${x}px ${ly.toFixed(1)}px"><text x="${x}" y="${ly.toFixed(1)}" font-size="${fs}">${body}</text></g>`;
      }
    });
    return `<svg class="wheel" viewBox="0 0 240 240" aria-hidden="true" focusable="false"><circle class="wh-back" cx="120" cy="120" r="${WR + 7}"/><g class="wh-rot">${slices}<g class="wh-labs" lang="en">${labels}</g></g><circle class="wh-rim" cx="120" cy="120" r="${WR}"/><g class="wh-hub"><circle cx="120" cy="120" r="22"/><rect class="wh-face" x="106" y="111" width="28" height="18" rx="7"/><rect class="wh-eye" x="113" y="115" width="4" height="8" rx="2"/><rect class="wh-eye" x="123" y="115" width="4" height="8" rx="2"/></g><path class="wh-pin" d="M120 30 108 6h24Z"/></svg>`;
  }
  // 好幾個字的詞（machine learning、self-driving car）分兩行寫，兩行盡量一樣長
  function labLines(w) {
    const parts = String(w).split(/\s+/).filter(Boolean);
    if (parts.length < 2) return [String(w)];
    let best = null;
    for (let i = 1; i < parts.length; i++) {
      const a = parts.slice(0, i).join(" "),
        b = parts.slice(i).join(" ");
      if (!best || Math.max(a.length, b.length) < Math.max(best[0].length, best[1].length)) best = [a, b];
    }
    return best;
  }
  // 轉盤上的字太長就縮小，不要超出轉盤（量畫出來的寬度；量不到就照原本的大小）
  const LAB_MAX = 72;
  function fitWheel(svg) {
    if (!svg) return;
    for (const t of svg.querySelectorAll(".wh-lab text")) {
      let wide = 0;
      try {
        const parts = t.querySelectorAll("tspan");
        for (const x of parts.length ? parts : [t]) wide = Math.max(wide, x.getComputedTextLength());
      } catch (e) {
        continue;
      }
      if (wide > LAB_MAX) t.setAttribute("font-size", Math.max(8.5, (Number(t.getAttribute("font-size")) * LAB_MAX) / wide).toFixed(1));
    }
  }
  // 轉到第 k 塊（在那一塊裡隨便一個位置，不靠邊），多轉 3～4 圈。done(新的角度)
  function spinTo(svg, shares, k, rot, done) {
    const at = startOf(shares, k) + shares[k] * 360 * (0.2 + 0.6 * Math.random());
    const turns = 3 + Math.floor(Math.random() * 2);
    const target = rot + turns * 360 + ((((-at - rot) % 360) + 360) % 360);
    if (!motion()) {
      svg.style.setProperty("--rot", `${target}deg`);
      done(target);
      return;
    }
    svg.classList.add("is-spinning");
    void svg.getBoundingClientRect();
    svg.style.setProperty("--rot", `${target}deg`);
    setTimeout(() => {
      svg.classList.remove("is-spinning");
      done(target);
    }, 2000);
  }

  // ---------- 小 AI 為什麼這樣選 ----------
  function tlWhy(p, stop) {
    const c = stop.context;
    const list = TL.score(p.model, p.tokens.slice(0, stop.at).map((x) => x.w), stop.options);
    const text = (w) => stop.options.find((o) => o.toLowerCase() === w) || w;
    const fmt = (arr, key) =>
      arr
        .slice()
        .sort((x, y) => y[key] - x[key])
        .map((x) => `<b lang="en">${E(text(x.w))}</b> ${x[key]} 次`)
        .join("、");
    const pair = [c.a, c.b].filter(Boolean).join(" ");
    const seen3 = list.filter((x) => x.tri > 0);
    const seen2 = list.filter((x) => x.bi > 0);
    if (seen3.length && c.a) return `小 AI 讀過「<span lang="en">${E(pair)}</span>」後面接 ${fmt(seen3, "tri")}，所以那一塊最大。`;
    if (seen2.length)
      return `${c.a ? `「<span lang="en">${E(pair)}</span>」後面接這幾個字，小 AI 一次都沒讀過，只好看前一個字：` : ""}它讀過「<span lang="en">${E(c.b)}</span>」後面接 ${fmt(seen2, "bi")}。`;
    const seen1 = list.filter((x) => x.uni > 0);
    return `「<span lang="en">${E(c.b || pair)}</span>」後面接這 4 個字，小 AI 都沒讀過，只好看哪個字它比較常讀到${seen1.length ? `：${fmt(seen1, "uni")}` : ""}。這次它幾乎是用猜的。`;
  }
  // 不看選項的話，小 AI 最想填的字（不算 the、a 這種小字）
  function ideasHTML(stop) {
    const ids = stop.ideas || [];
    if (!ids.length) return "";
    const c = stop.context;
    const pair = [c.a, c.b].filter(Boolean).join(" ");
    const note =
      ids[0].tri > 0 && c.triTotal <= 2 && c.a
        ? `「<span lang="en">${E(pair)}</span>」連在一起，它只讀過 ${c.triTotal} 次，所以沒有很有把握。`
        : "";
    return `<p class="tg-ideas">${icon("bulb")}<span>不看選項的話，小 AI 最想填：${ids.map((x) => `<b lang="en">${E(x.w)}</b>（${pct(x.p)}）`).join("、")}。${note}</span></p>`;
  }

  // 填空：小 AI 為什麼這樣選（它看空格前後的字）
  function fillWhy(p, stop) {
    const list = TL.fill(p.model, stop.left, stop.right, stop.options);
    const show = (w) => stop.options.find((o) => o.toLowerCase() === w) || w;
    const before = stop.at > 0 && p.tokens[stop.at - 1].word ? p.tokens[stop.at - 1].text : "";
    const nextTok = p.tokens[stop.end + 1];
    const after = nextTok && nextTok.word ? nextTok.text : "";
    const ev = [];
    for (const x of list) {
      const words = show(x.w).split(/\s+/);
      if (x.before && before) ev.push({ n: x.before, html: `「<span lang="en">${E(before)} <b>${E(words[0])}</b></span>」${x.before} 次` });
      if (x.after && after) ev.push({ n: x.after, html: `「<span lang="en"><b>${E(words[words.length - 1])}</b> ${E(after)}</span>」${x.after} 次` });
    }
    ev.sort((a, b) => b.n - a.n);
    const around = [before && `前面的「<span lang="en">${E(before)}</span>」`, after && `後面的「<span lang="en">${E(after)}</span>」`].filter(Boolean).join("和");
    if (ev.length) return `小 AI 看空格${around}：它讀過${ev.slice(0, 3).map((x) => x.html).join("、")}。`;
    // 沒有線索：前面、後面的字都沒和這 4 個字連在一起過。uni 是它平常讀到幾次（好幾個字的詞算第一個字）
    const nb = [before, after].filter(Boolean).map((x) => `「<span lang="en">${E(x)}</span>」`).join("和");
    const multi = stop.options.some((o) => /\s/.test(o));
    const seen = list.filter((x) => x.uni > 0).sort((x, y) => y.uni - x.uni);
    const counts = seen.map((x) => `<b lang="en">${E(show(x.w).split(/\s+/)[0])}</b> ${x.uni} 次`).join("、");
    return `小 AI 讀過的句子裡，這 4 個字都沒有和空格旁邊的${nb || "字"}連在一起過。沒有線索，它只好看這幾個字平常讀到幾次，大概估一估${seen.length ? `${multi ? "（好幾個字的詞看第一個字）" : ""}：${counts}` : ""}。這次它幾乎是用猜的。`;
  }
  function fillIdeasHTML(stop) {
    const ids = stop.ideas || [];
    if (!ids.length) return "";
    return `<p class="tg-ideas">${icon("bulb")}<span>不看選項的話，小 AI 最想填：${ids.map((x) => `<b lang="en">${E(x.w)}</b>（${pct(x.p)}）`).join("、")}。</span></p>`;
  }
  // 填空的選項換成和答案一樣的形式：答案是 suppliers（複數），別的名詞也用複數；答案是 predicted，別的動詞也用過去式。
  // 換不了的字（片語、詞性不一樣）照原本的樣子。pool：今天的字（key → 原本的字）
  function shapeFor(hit, entry, pool) {
    if (!hit || !hit.text || !entry || typeof entry.word !== "string") return null;
    const surf = hit.text.toLowerCase();
    if (surf === entry.word.toLowerCase()) return null;
    const t = L.English.inflect(entry.word, entry.pos, entry.forms);
    let form = null;
    if (t.kinds.includes("noun") && t.noun && t.noun.pl && surf === t.noun.pl.toLowerCase()) form = ["noun", "pl"];
    else if (t.kinds.includes("verb") && t.verb)
      for (const k of ["s", "past", "pp", "ing"])
        if (t.verb[k] && surf === String(t.verb[k]).toLowerCase()) {
          form = ["verb", k];
          break;
        }
    if (!form) return null;
    return (word) => {
      const e = pool.get(L.Vocab.key(word));
      if (!e || /\s/.test(e.word)) return word;
      const u = L.English.inflect(e.word, e.pos, e.forms);
      if (!u.kinds.includes(form[0])) return word;
      const v = form[0] === "noun" ? u.noun && u.noun.pl : u.verb && u.verb[form[1]];
      return v || word;
    };
  }

  // ---------- 讓小 AI 接著寫：一個字一個字寫 ----------
  // box：放的地方；model：沒讀過這一句的小 AI；prefix：句子開頭的字（小寫）；
  // onTemp：這裡的大膽程度滑桿拉了以後，通知外面（轉盤跟著變）。回傳 { temp() }
  function mountWriter(box, model, prefix, onTemp = null) {
    const MAX = 16,
      MIN = 4;
    const w = { words: [], end: null, last: null, auto: false };
    const ctx = () => prefix.concat(w.words);
    const cands = () => TL.candidates(model, ctx(), tempOf(tlTemp), TL.TOP_K, w.words.length < MIN);
    const startText = TL.detok(prefix);
    const lineHTML = () => {
      let prev = prefix[prefix.length - 1] || "";
      const html = w.words
        .map((x, i) => {
          const isP = !TL.isWord(x);
          let t = x === "i" ? "I" : x;
          if (TL.isEnd(prev) && !isP) t = t.charAt(0).toUpperCase() + t.slice(1);
          prev = x;
          return `${isP ? "" : " "}<span class="tw-w${isP ? " is-p" : ""}${i === w.words.length - 1 ? " is-new" : ""}">${E(t)}</span>`;
        })
        .join("");
      return `<span class="tw-start">${E(startText)}</span>${html}${w.end ? "" : '<span class="tw-caret" aria-hidden="true"></span>'}`;
    };
    // 猜到的字不在前五名：標在「其他」這一行，寫出猜到哪個字（不然看不出來它選了誰）
    const restHTML = (n, p, picked) =>
      `<li class="tw-rest${picked ? " is-picked" : ""}"><span>其他 ${n} 個字${picked ? `（這次猜到 <b${picked === TL.EOS ? "" : ' lang="en"'}>${picked === TL.EOS ? "說完了" : E(picked)}</b>）` : ""}</span><span class="tw-cp">${pct(p)}</span></li>`;
    const candHTML = (list, picked) => {
      const top = list.slice(0, 5);
      const rest = list.slice(5).reduce((s, x) => s + x.p, 0);
      return `<ol class="tw-cands">${top
        .map(
          (x) =>
            `<li class="${x.w === picked ? "is-picked" : ""}"><span class="tw-cw"${x.w === TL.EOS ? "" : ' lang="en"'}>${x.w === TL.EOS ? "（說完了）" : E(x.w)}</span><span class="tw-bar" aria-hidden="true"><i style="--p:${x.p.toFixed(4)}"></i></span><span class="tw-cp">${pct(x.p)}</span></li>`,
        )
        .join("")}${list.length > 5 ? restHTML(list.length - 5, rest, top.some((x) => x.w === picked) ? null : picked) : ""}</ol>`;
    };
    const endText = { eos: "它猜「說完了」，就停了。", punct: "寫到句點，停了。", max: "寫太長了，先停。" };
    const render = () => {
      const head = w.last ? `小 AI 剛剛從這幾個字裡挑了 <b lang="en">${E(w.last.pick === TL.EOS ? "（說完了）" : w.last.pick)}</b>：` : "下一個字，小 AI 想的是：";
      box.innerHTML = `<header class="tw-head"><span class="tw-bot">${Art.robot(w.end ? "happy" : w.auto ? "think" : "idle")}</span><div><h3>讓小 AI 接著寫</h3><p>從這一句的開頭，一個字一個字猜。它只看前面兩個字。</p></div></header><p class="tw-line" lang="en" aria-live="polite">${lineHTML()}</p><p class="tw-say">${w.end ? `${icon("check")}${endText[w.end]}` : head}</p>${w.end ? "" : candHTML(w.last ? w.last.list : cands(), w.last ? w.last.pick : null)}${tempHTML("tw-t", true)}<div class="actions tw-actions">${w.end ? `<button type="button" class="secondary" data-tw-reset>${icon("refresh")}重新寫一句</button>` : `<button type="button" data-tw-step>${icon("pencil")}寫一個字</button><button type="button" class="secondary" data-tw-auto>${w.auto ? `${icon("pause")}停一下` : `${icon("play")}自動寫完`}</button>${w.words.length ? `<button type="button" class="quiet" data-tw-reset>${icon("refresh")}重來</button>` : ""}`}</div><p class="tw-note">小 AI 不懂整句的意思，句子常常怪怪的。這就是為什麼 AI 寫的東西要檢查。</p>`;
      bindTemp(box, () => {
        if (!w.last && !w.end) {
          const old = box.querySelector(".tw-cands");
          if (old) old.outerHTML = candHTML(cands(), null);
        }
        if (onTemp) onTemp();
      });
      const on = (sel, fn) => {
        const b = box.querySelector(sel);
        if (b) b.onclick = fn;
      };
      on("[data-tw-step]", () => {
        w.auto = false;
        step();
        render();
        const b = box.querySelector("[data-tw-step]") || box.querySelector("[data-tw-reset]");
        if (b) b.focus({ preventScroll: true });
      });
      on("[data-tw-auto]", () => {
        w.auto = !w.auto;
        if (w.auto) run();
        else render();
        const b = box.querySelector("[data-tw-auto]") || box.querySelector("[data-tw-reset]");
        if (b) b.focus({ preventScroll: true });
      });
      on("[data-tw-reset]", () => {
        w.words = [];
        w.end = null;
        w.last = null;
        w.auto = false;
        render();
        const b = box.querySelector("[data-tw-step]");
        if (b) b.focus({ preventScroll: true });
      });
    };
    function step() {
      if (w.end) return;
      const list = cands();
      const pick = TL.sample(list);
      w.last = { list, pick };
      if (pick === TL.EOS) w.end = "eos";
      else {
        w.words.push(pick);
        if (TL.isEnd(pick)) w.end = "punct";
        else if (w.words.length >= MAX) w.end = "max";
      }
    }
    function run() {
      if (!motion()) {
        while (!w.end) step();
        w.auto = false;
        render();
        return;
      }
      const tick = () => {
        if (!w.auto || !document.body.contains(box)) return;
        step();
        if (w.end) w.auto = false;
        render();
        if (w.auto) setTimeout(tick, 480);
        else {
          const b = box.querySelector("[data-tw-reset]");
          if (b) b.focus({ preventScroll: true });
        }
      };
      tick();
    }
    render();
    return {
      temp() {
        if (!w.last && !w.end) {
          const old = box.querySelector(".tw-cands");
          if (old) old.outerHTML = candHTML(cands(), null);
        }
      },
    };
  }

  // ---------- 填空／猜下一個字：你和小 AI 比賽 ----------
  // 填空頁（mode: "fill"）和 AI 小旅行第 4 站（猜下一個字）共用。specs：[{ text, zh, word, pos, hit, shape }]；
  // opts：{ mode（"fill" 填空：整句都看得到，空格是今天的字；不寫就是猜下一個字）, others（選項用的字）,
  //         end（結束時另外的按鈕）, today（句子是今天的字的例句） }
  // 每一題：你先選 → 換小 AI：拉大膽程度、轉轉盤 → 一起看答案（比分、小 AI 為什麼這樣選）。
  function guessGame(root, specs, opts = {}) {
    const st = currentStudent();
    const c = TL.forState(state, st ? st.id : null);
    const fill = opts.mode === "fill";
    let puzzles = [];
    let g = null;
    const fresh = () => {
      puzzles = specs
        .map((sp) => {
          const p = fill ? TL.cloze(c.corpus.items, sp, opts.others || [], Math.random, sp.shape || null) : TL.puzzle(c.corpus.items, sp, opts.others || [], Math.random);
          if (p) p.zh = sp.zh || "";
          return p;
        })
        .filter(Boolean);
      g = { i: 0, j: 0, phase: "ask", me: null, ai: null, landed: null, rot: 0, tally: {}, spinning: false, score: { me: 0, ai: 0, n: 0 }, marks: [], writer: null };
    };
    fresh();
    const cur = () => puzzles[g.i];
    const now = () => cur().stops[g.j];
    const lastStop = () => g.j === cur().stops.length - 1;
    const lastAll = () => lastStop() && g.i === puzzles.length - 1;
    const sharesOf = (p, stop) =>
      TL.temper(fill ? TL.fill(p.model, stop.left, stop.right, stop.options) : TL.score(p.model, p.tokens.slice(0, stop.at).map((x) => x.w), stop.options), tempOf(tlTemp)).map(
        (x) => x.p,
      );
    // 句子顯示到空格（看答案時顯示到答案）；今天的字後面緊接著同一個詞的字（machine ___ learning、project ___ files）時，
    // 那幾個字先露出來（peek），不然句子切在那裡看起來像文法錯了。all：整句都顯示
    function lineHTML(p, stop, filled, all = false) {
      if (fill) return lineFill(p, stop, filled);
      const upto = all ? p.tokens.length - 1 : stop.at + (stop.peek || 0);
      let html = "";
      p.tokens.forEach((t, k) => {
        if (k > upto) return;
        let piece;
        if (k === stop.at && !filled) piece = '<span class="tl-blank"><span class="visually-hidden">空格</span><span aria-hidden="true">＿＿＿</span></span>';
        else {
          const m = g.marks.find((x) => x.i === g.i && x.at === k);
          const peek = !filled && k > stop.at ? " is-peek" : "";
          piece = m ? `<span class="tl-tok is-stop ${m.me ? "is-right" : "is-wrong"}">${E(t.text)}</span>` : `<span class="tl-tok${peek}">${E(t.text)}</span>`;
        }
        html += (html && t.word ? " " : "") + piece;
      });
      if (upto < p.tokens.length - 1) html += ' <span class="tl-more" aria-hidden="true">⋯</span>';
      return html;
    }
    // 填空：整句都顯示，今天的字（好幾個字的詞整個）挖成一個空格；看答案時填進去
    function lineFill(p, stop, filled) {
      let html = "";
      p.tokens.forEach((t, k) => {
        if (k > stop.at && k <= stop.end) return;
        let piece;
        if (k === stop.at) {
          const m = g.marks.find((x) => x.i === g.i && x.at === k);
          piece =
            filled && m
              ? `<span class="tl-tok is-stop ${m.me ? "is-right" : "is-wrong"}">${E(stop.answer)}</span>`
              : '<span class="tl-blank"><span class="visually-hidden">空格</span><span aria-hidden="true">＿＿＿</span></span>';
        } else piece = `<span class="tl-tok">${E(t.text)}</span>`;
        html += (html && t.word ? " " : "") + piece;
      });
      return html;
    }
    // 空格後面先露出來的字（小 AI 看不到）
    const peekText = (p, stop) =>
      stop.peek
        ? p.tokens
            .slice(stop.at + 1, stop.at + 1 + stop.peek)
            .map((t) => t.text)
            .join(" ")
        : "";
    function boardHTML() {
      const pips = puzzles.map((_, k) => `<span class="tg-pip${k < g.i ? " is-done" : k === g.i ? " is-now" : ""}"></span>`).join("");
      return `<div class="tg-board"><div class="tg-side is-me"><span class="tg-ava" aria-hidden="true">你</span><span class="tg-name">你</span><b class="tg-pts" data-pts="me">${g.score.me}</b></div><div class="tg-mid"><span class="tl-progress">第 ${g.i + 1} / ${puzzles.length} 句</span><span class="tg-pips" aria-hidden="true">${pips}</span></div><div class="tg-side is-ai"><b class="tg-pts" data-pts="ai">${g.score.ai}</b><span class="tg-name">小 AI</span><span class="tg-ava is-bot" aria-hidden="true">${Art.robot("idle")}</span></div><p class="visually-hidden" data-score-say>比分：你 ${g.score.me}，小 AI ${g.score.ai}</p></div>`;
    }
    function legendHTML(stop, shares) {
      return `<ul class="wh-legend">${stop.options
        .map((w, k) => {
          const ans = g.phase === "shown" && w.toLowerCase() === stop.key;
          const tags =
            (g.me === w ? '<span class="tl-tag is-me">你選的</span>' : "") +
            (g.ai === w ? '<span class="tl-tag is-ai">小 AI 選的</span>' : "") +
            (g.tally[w] ? `<span class="tl-tag is-try">再轉 ${g.tally[w]} 次</span>` : "");
          return `<li class="wh-row${ans ? " is-answer" : ""}${g.landed === w ? " is-landed" : ""}"><span class="wh-sw" style="background:${WHEEL[k % WHEEL.length]}" aria-hidden="true"></span><span class="wh-w" lang="en">${E(w)}${ans ? icon("check") : ""}</span><span class="wh-p">${pct(shares[k])}</span>${tags ? `<span class="wh-tags">${tags}</span>` : ""}</li>`;
        })
        .join("")}</ul>`;
    }
    // 畫轉盤和說明（大膽程度改了，每一塊的大小跟著變）；已經轉到一個字時，讓指針還是指著它
    function paint() {
      const host = root.querySelector("[data-wheel]");
      if (!host) return;
      const p = cur(),
        stop = now();
      const shares = sharesOf(p, stop);
      host.innerHTML = wheelSVG(stop.options, shares);
      fitWheel(host.querySelector(".wheel"));
      if (g.landed) {
        const k = stop.options.indexOf(g.landed);
        const mid = startOf(shares, k) + (shares[k] * 360) / 2;
        g.rot -= (((g.rot + mid) % 360) + 360) % 360;
      }
      host.querySelector(".wheel").style.setProperty("--rot", `${g.rot}deg`);
      legend(shares);
    }
    function legend(shares) {
      const leg = root.querySelector("[data-legend]");
      if (leg) leg.innerHTML = legendHTML(now(), shares || sharesOf(cur(), now()));
    }
    const onTemp = () => {
      if (!g.spinning) paint();
      if (g.writer) g.writer.temp();
    };
    function drawAsk(focus) {
      const p = cur(),
        stop = now();
      Object.assign(g, { phase: "ask", me: null, ai: null, landed: null, rot: 0, tally: {}, writer: null });
      const hint = stop.focus && opts.today ? "空格裡是今天學的字。" : "";
      const ask = fill ? `${hint}看整句的意思，你先選。` : `${hint}下一個字是什麼？你先選。`;
      root.innerHTML = `${boardHTML()}<p class="tl-line" lang="en">${lineHTML(p, stop, false)}</p><p class="tl-ask">${ask}</p><div class="tl-opts" role="group" aria-label="選一個字">${stop.options
        .map((o, k) => `<button type="button" class="tl-opt" data-tl-opt="${E(o)}" lang="en"><span class="tl-key" aria-hidden="true">${k + 1}</span><span class="tl-opt-w">${E(o)}</span></button>`)
        .join("")}</div>${kbdHint("鍵盤：<kbd>1</kbd>–<kbd>4</kbd> 選字，<kbd>Enter</kbd> 轉轉盤、下一個")}<div class="tg-stage" data-stage></div>`;
      root.querySelectorAll("[data-tl-opt]").forEach((b) => (b.onclick = () => choose(b.dataset.tlOpt)));
      if (focus) {
        const first = root.querySelector(".tl-opt");
        if (first) first.focus({ preventScroll: true });
      }
    }
    // 你選好了：換小 AI
    function choose(word) {
      if (g.phase !== "ask") return;
      g.me = word;
      g.phase = "ai";
      root.querySelectorAll("[data-tl-opt]").forEach((b) => {
        const on = b.dataset.tlOpt === word;
        b.classList.toggle("is-mine", on);
        b.classList.toggle("is-off", !on);
        b.setAttribute("aria-pressed", String(on));
        if (!on) b.setAttribute("aria-disabled", "true");
      });
      const ask = root.querySelector(".tl-ask");
      if (ask) ask.innerHTML = `你選了 <b lang="en">${E(word)}</b>。換小 AI 了！`;
      const stage = root.querySelector("[data-stage]");
      const peek = peekText(cur(), now());
      stage.innerHTML = `<section class="tg-ai" aria-label="換小 AI 猜"><div class="tg-ai-head"><span class="tg-ai-bot" data-bot>${Art.robot("think")}</span><p class="tg-bubble" data-bubble>換我了！我也從這&nbsp;4&nbsp;個字裡挑。${fill ? "我看空格前面和後面的字，算哪一個放進去最像我讀過的句子。" : "哪一塊越大，我越可能挑到它。"}${peek ? `<span class="tg-bubble-note">空格後面的 <b lang="en">${E(peek)}</b> 我看不到，我只看前面的字。</span>` : ""}</p></div><div class="tg-wheel-box" data-wheel></div><div class="tg-wheel-side"><p class="tg-wheel-title">${srcTag(true)}<span>小 AI 心裡，每個字的機率</span></p><div data-legend></div></div>${tempHTML("tl-t")}<div class="actions tg-spin-row"><button type="button" class="big" data-tg-spin>${icon("refresh")}讓小 AI 轉轉盤</button></div></section><section class="tg-result" data-result hidden></section>`;
      paint();
      bindTemp(stage, onTemp);
      stage.querySelector("[data-tg-spin]").onclick = () => spin(false);
      stage.scrollIntoView({ block: "nearest", behavior: motion() ? "smooth" : "auto" });
      stage.querySelector("[data-tg-spin]").focus({ preventScroll: true });
    }
    function spin(practice) {
      if (g.spinning || (!practice && g.phase !== "ai")) return;
      const p = cur(),
        stop = now();
      const shares = sharesOf(p, stop);
      let r = Math.random(),
        k = 0;
      for (; k < shares.length - 1; k++) {
        r -= shares[k];
        if (r < 0) break;
      }
      const word = stop.options[k];
      g.spinning = true;
      const bot = root.querySelector("[data-bot]");
      const bubble = root.querySelector("[data-bubble]");
      if (bot) bot.innerHTML = Art.robot("think");
      if (bubble) bubble.textContent = "轉呀轉……";
      root.querySelectorAll("input[data-temp]").forEach((x) => (x.disabled = true));
      root.classList.add("is-spinning");
      spinTo(root.querySelector(".wheel"), shares, k, g.rot, (rot) => {
        g.rot = rot;
        g.spinning = false;
        g.landed = word;
        root.classList.remove("is-spinning");
        root.querySelectorAll("input[data-temp]").forEach((x) => (x.disabled = false));
        if (!document.body.contains(root)) return;
        if (!practice) {
          g.ai = word;
          settle();
          return;
        }
        g.tally[word] = (g.tally[word] || 0) + 1;
        if (bot) bot.innerHTML = Art.robot(word.toLowerCase() === stop.key ? "happy" : "idle");
        if (bubble) bubble.innerHTML = `這次轉到 <b lang="en">${E(word)}</b>。`;
        legend(shares);
        const tally = root.querySelector("[data-tally]");
        if (tally) {
          const n = Object.values(g.tally).reduce((a, b) => a + b, 0);
          tally.textContent = `再轉了 ${n} 次：${stop.options
            .filter((o) => g.tally[o])
            .map((o) => `${o} ${g.tally[o]} 次`)
            .join("、")}。`;
        }
      });
    }
    function bump(who, right) {
      const el = root.querySelector(`[data-pts="${who}"]`);
      if (!el) return;
      el.textContent = String(g.score[who]);
      const say = root.querySelector("[data-score-say]");
      if (say) say.textContent = `比分：你 ${g.score.me}，小 AI ${g.score.ai}`;
      if (!right || !motion()) return;
      el.classList.remove("is-bump");
      void el.offsetWidth;
      el.classList.add("is-bump");
      const plus = document.createElement("span");
      plus.className = "tg-plus";
      plus.setAttribute("aria-hidden", "true");
      plus.textContent = "+1";
      el.parentElement.appendChild(plus);
      setTimeout(() => plus.remove(), 1100);
    }
    // 一起看答案
    function settle() {
      const p = cur(),
        stop = now();
      const meRight = g.me.toLowerCase() === stop.key;
      const aiRight = g.ai.toLowerCase() === stop.key;
      const full = lastStop();
      g.score.n++;
      if (meRight) g.score.me++;
      if (aiRight) g.score.ai++;
      g.marks.push({ i: g.i, at: stop.at, me: meRight, ai: aiRight });
      g.phase = "shown";
      root.querySelector(".tl-line").innerHTML = lineHTML(p, stop, true, full);
      root.querySelectorAll("[data-tl-opt]").forEach((b) => {
        const w = b.dataset.tlOpt;
        b.classList.toggle("is-answer", w.toLowerCase() === stop.key);
        b.classList.toggle("is-ai", w === g.ai);
      });
      const bot = root.querySelector("[data-bot]");
      if (bot) bot.innerHTML = Art.robot(aiRight ? "happy" : "oops");
      const bubble = root.querySelector("[data-bubble]");
      if (bubble) bubble.innerHTML = `我選 <b lang="en">${E(g.ai)}</b>${aiRight ? "，猜對了！" : "……猜錯了。"}`;
      const row = root.querySelector(".tg-spin-row");
      if (row) row.hidden = true;
      bump("me", meRight);
      bump("ai", aiRight);
      g.run = g.run || cheerRun();
      const meCheer = cheerNext(g.run, meRight, { last: lastAll() });
      const say = `${meRight ? `${meCheer.text}你選 ${g.me}，答對了。` : `你選 ${g.me}，答案是 ${stop.answer}。`}${aiRight ? `小 AI 選 ${g.ai}，也猜對了。` : `小 AI 選 ${g.ai}，猜錯了。`}`;
      const res = root.querySelector("[data-result]");
      res.innerHTML = `${meCheer ? cheerHTML(meCheer) : ""}<div class="tg-face" role="status"><p class="visually-hidden">${E(say)}</p><div class="tg-card is-me ${meRight ? "is-right" : "is-wrong"}" aria-hidden="true"><span class="tg-card-who">你選</span><b lang="en">${E(g.me)}</b><span class="tg-mark">${icon(meRight ? "check" : "x")}${meRight ? "答對了！" : "不是這個"}</span></div><span class="tg-vs" aria-hidden="true">VS</span><div class="tg-card is-ai ${aiRight ? "is-right" : "is-wrong"}" aria-hidden="true"><span class="tg-card-who">小 AI 選</span><b lang="en">${E(g.ai)}</b><span class="tg-mark">${icon(aiRight ? "check" : "x")}${aiRight ? "猜對了" : "猜錯了"}</span></div></div>${meRight ? "" : `<p class="tg-answer">答案是 <b lang="en">${E(stop.answer)}</b>。</p>`}${full && p.zh ? `<p class="tl-zh">${E(p.zh)}</p>` : ""}${full ? `<div class="listen-row">${speakButton(p.text, "聽這一句")}</div>` : ""}<div class="tg-why"><p class="tl-why">${icon("info")}<span>${fill ? fillWhy(p, stop) : tlWhy(p, stop)}</span></p>${fill ? fillIdeasHTML(stop) : ideasHTML(stop)}<div class="tg-again"><button type="button" class="secondary small" data-tg-again>${icon("refresh")}再轉一次看看（不算分）</button><span class="tg-tally" data-tally role="status"></span></div></div>${full ? '<section class="tw" data-writer aria-label="讓小 AI 接著寫"></section>' : ""}<div class="actions tl-next"><button type="button" class="big" data-tl-next>${lastAll() ? "看結果" : full ? "下一句" : "下一個字"} ${icon("arrow")}</button></div>`;
      res.hidden = false;
      bindSpeak(res);
      res.querySelector("[data-tg-again]").onclick = () => spin(true);
      res.querySelector("[data-tl-next]").onclick = goNext;
      if (full)
        g.writer = mountWriter(res.querySelector("[data-writer]"), p.model, p.tokens.slice(0, 2).map((x) => x.w), () => {
          if (!g.spinning) paint();
        });
      legend();
      if (meCheer && meCheer.level >= 2) confetti(res.querySelector(".tg-card.is-me"), meCheer.level >= 3 ? 30 : 18);
      res.scrollIntoView({ block: "nearest", behavior: motion() ? "smooth" : "auto" });
      res.querySelector("[data-tl-next]").focus({ preventScroll: true });
    }
    function goNext() {
      if (g.spinning || g.phase !== "shown") return;
      if (!lastStop()) g.j++;
      else if (g.i < puzzles.length - 1) {
        g.i++;
        g.j = 0;
      } else {
        drawEnd(true);
        return;
      }
      drawAsk(true);
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: "start", behavior: motion() ? "smooth" : "auto" });
    }
    function drawEnd(focus) {
      g.phase = "end";
      const s = g.score;
      const win = s.me > s.ai,
        tie = s.me === s.ai;
      const msg = win
        ? `你贏了小 AI！你懂整句的意思，它只會看${fill ? "空格旁邊的幾個字" : "前面兩個字"}。`
        : tie
          ? "你和小 AI 平手！"
          : "這次小 AI 贏了，再玩一次看看！";
      const say = win ? "你贏了！我要再多讀一點句子。" : tie ? "我們猜對一樣多！" : "耶，我贏了！不過我是用猜的喔。";
      root.innerHTML = `<div class="tl-end"><div class="tg-final"><div class="tg-final-side is-me"><span class="tg-ava" aria-hidden="true">你</span><b>${s.me}</b><span>你</span></div><span class="tl-vs" aria-hidden="true">比</span><div class="tg-final-side is-ai"><span class="tg-final-bot" aria-hidden="true">${Art.robot(win ? "oops" : tie ? "happy" : "cheer")}</span><b>${s.ai}</b><span>小 AI</span></div></div><p class="tg-bubble is-end">${E(say)}</p><p class="tl-end-total">${fill ? `一共填了 ${s.n} 個空格。` : `一共猜了 ${s.n} 個字。`}</p>${(() => {
        const t = Cheer.tier(s.me, s.n, cheerTone());
        return t.medal ? `<div class="tl-end-medal">${medalHTML(t)}<p>你答對 <b>${s.me}</b> / ${s.n}</p></div>` : "";
      })()}${bestStreakHTML(g.run ? g.run.best : 0)}<h2 class="tl-end-title" tabindex="-1">${E(msg)}</h2><p class="tl-end-lesson">${icon("bulb")}<span>AI 是看它讀過的句子來猜的：讀得越多、越好，猜得越準。可是它還是會猜錯，所以 AI 寫的東西要檢查。</span></p><div class="actions center"><button type="button" class="big" data-tl-again>${icon("refresh")}再玩一次</button>${opts.end || ""}</div></div>`;
      root.querySelector("[data-tl-again]").onclick = () => {
        fresh();
        drawAsk(true);
      };
      if (win || tie) party(root.querySelector(".tg-final"), Cheer.PARTY[Math.floor(Math.random() * Cheer.PARTY.length)], 28);
      if (focus) root.querySelector(".tl-end-title").focus();
    }
    if (!puzzles.length) {
      root.innerHTML = '<p class="muted">這幾個句子太短，沒辦法玩。換一天再來試試看！</p>';
      return;
    }
    keysWhile(root, (e) => {
      const a = document.activeElement;
      const onControl = a && a !== document.body && /^(BUTTON|A|SUMMARY)$/.test(a.tagName);
      if (g.phase === "ask" && /^[1-4]$/.test(e.key)) {
        const b = root.querySelectorAll("[data-tl-opt]")[Number(e.key) - 1];
        if (b) {
          e.preventDefault();
          b.click();
        }
      } else if (e.key === "Enter" && !onControl) {
        if (g.phase === "ai" && !g.spinning) {
          e.preventDefault();
          spin(false);
        } else if (g.phase === "shown" && !g.spinning) {
          e.preventDefault();
          goNext();
        }
      }
    });
    drawAsk(false);
  }
  // 今天的字的例句（還沒有今天的字時用 AI 小旅行的例句）；填空時空格是今天的字，選項的形式跟著答案（shape）
  function guessSpecs(st) {
    const ln = st ? Daily.learner(state, st.id) : null;
    const specs = [];
    let others = [];
    if (ln) {
      const t = Daily.today(state, st.id, new Date());
      const set = t.sets[t.current];
      const pool = new Map(set.words.filter((w) => w.entry).map((w) => [L.Vocab.key(w.entry.word), w.entry]));
      for (const w of set.words)
        if (w.entry && w.entry.example) {
          const hit = L.English.findUse(w.entry.example, Daily.full(w.entry));
          specs.push({ text: w.entry.example, zh: w.entry.example_zh || "", word: w.entry.word, pos: w.entry.pos || "", hit, shape: shapeFor(hit, w.entry, pool) });
        }
      others = set.words.map((w) => (w.entry && w.entry.word) || w.word);
    }
    if (specs.length >= 2) return { specs, others, today: true };
    return { specs: L.AiTour.GUESS.map((x) => ({ ...x })), others: ["robot", "translate", "learn", "classify", "computer", "predict"], today: false };
  }
  function guessPage() {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const c = TL.forState(state, st.id);
    const { specs, others, today } = guessSpecs(st);
    main.innerHTML =
      `<div class="stack gm-page tl-page"><div class="gm-top"><a class="gm-back" href="#daily">${icon("back")}<span>每日新字</span></a><h1 class="gm-title" tabindex="-1">${L.PlayArt ? L.PlayArt.pic("guess") : icon("robot")}和小 AI 比填空</h1></div><section class="card tl-game" id="tl-game" aria-label="填空"></section><p class="gm-how">看整句的意思，選出空格裡的字。小 AI 也來填：它看空格前後的字，算哪個字放進去最像它讀過的句子。</p>${tlSourceHTML(c, today ? "要填的句子是今天的字的例句，空格就是今天的字。" : "今天還沒有字，先用 AI 小旅行的例句玩。", true)}</div>`;
    guessGame($("#tl-game"), specs, {
      mode: "fill",
      others,
      today,
      end: `<a class="button secondary" href="#daily">回到每日新字</a><a class="button quiet" href="#ai-tour">${icon("rocket")}AI 小旅行</a>`,
    });
  }

  // ---------- 單字地圖：收集式 ----------
  // 每個領域是一塊大陸；每一區列出全部的字：學過的亮起來、今天的字閃閃發亮、還沒學到的是問號。
  // 點一個字：看意思、例句，聽發音。分區是 App 內建的主題分組，不是 AI 算的。
  function todayKeys(st) {
    const t = Daily.today(state, st.id, new Date());
    return new Set(t.sets[t.current].words.map((w) => w.k));
  }
  function slotHTML(a, w) {
    if (!w.learned && !w.today) return `<li class="wm-word is-locked" aria-hidden="true"><span class="wm-q">?</span></li>`;
    return `<li class="wm-word${w.today ? " is-today" : ""}"><button type="button" class="wm-chip" data-wm="${E(w.k)}" aria-expanded="false" aria-controls="wm-detail-${E(a.id)}"><span class="wm-en" lang="en">${E(w.word)}</span><small>${E(w.zh)}</small>${w.today ? '<span class="wm-today">今天</span>' : ""}</button></li>`;
  }
  function areaHTML(cont, a, compact = false) {
    const words = compact ? a.words.filter((w) => w.learned || w.today).concat(a.words.filter((w) => !w.learned && !w.today).slice(0, 4)) : a.words;
    const hidden = a.words.length - words.length;
    const left = a.total - a.learned;
    const p = a.total ? Math.min(1, a.learned / a.total) : 0;
    return `<section class="wm-area${a.today ? " has-today" : ""}${a.learned === a.total ? " is-full" : ""}" aria-label="${E(a.name)}"><header class="wm-head"><h3>${E(a.name)}</h3><span class="wm-count">${a.learned} / ${a.total}</span></header><ul class="wm-words">${words.map((w) => slotHTML(a, w)).join("")}${hidden > 0 ? `<li class="wm-more" aria-hidden="true">＋${hidden}</li>` : ""}</ul><p class="visually-hidden">${a.learned === a.total ? "這一區的字都學過了。" : `這一區還有 ${left} 個字沒學到。`}</p><p class="wm-meter"><span class="wm-bar" aria-hidden="true"><i style="--p:${p.toFixed(3)}"></i></span><span>${a.learned === a.total ? "收集完了！" : `學過 ${a.learned} 個，還有 ${left} 個`}</span></p><div class="wm-detail" id="wm-detail-${E(a.id)}" hidden></div></section>`;
  }
  // 點一個字：意思、例句，聽發音（同一時間只打開一個）
  function bindWordMap(box, conts) {
    const find = (k) => {
      for (const ct of conts) for (const a of ct.areas) for (const w of a.words) if (w.k === k) return { a, w };
      return null;
    };
    box.querySelectorAll("[data-wm]").forEach(
      (b) =>
        (b.onclick = () => {
          const hit = find(b.dataset.wm);
          if (!hit) return;
          const panel = document.getElementById(`wm-detail-${hit.a.id}`);
          const open = b.getAttribute("aria-expanded") === "true";
          box.querySelectorAll("[data-wm][aria-expanded='true']").forEach((x) => x.setAttribute("aria-expanded", "false"));
          box.querySelectorAll(".wm-detail").forEach((x) => {
            x.hidden = true;
            x.innerHTML = "";
          });
          if (open || !panel) return;
          const { w } = hit;
          b.setAttribute("aria-expanded", "true");
          let ex = null;
          try {
            ex = w.example && w.entry ? L.English.findUse(w.example, Daily.full(w.entry)) : null;
          } catch (_) {
            ex = null;
          }
          const exHTML = w.example
            ? ex && Number.isFinite(ex.start)
              ? `${E(w.example.slice(0, ex.start))}<mark>${E(w.example.slice(ex.start, ex.end))}</mark>${E(w.example.slice(ex.end))}`
              : E(w.example)
            : "";
          panel.innerHTML = `<div class="wm-card"><div class="wm-card-top"><p class="wm-card-word"><span lang="en">${E(w.word)}</span>${speakButton(w.word)}</p><p class="wm-card-zh">${w.pos ? `<span class="pos">${E(w.pos)}</span>` : ""}${E(w.zh)}</p><span class="wm-card-tag${w.today ? " is-today" : ""}">${w.today ? "今天的字" : "學過了"}</span><button type="button" class="quiet small wm-close" data-wm-close aria-label="收起來">${icon("x")}</button></div>${w.example ? `<p class="wm-card-ex" lang="en">${exHTML}</p>${w.example_zh ? `<p class="wm-card-exzh">${E(w.example_zh)}</p>` : ""}<div class="listen-row">${speakButton(w.example, "聽例句")}</div>` : ""}</div>`;
          panel.hidden = false;
          bindSpeak(panel);
          speak(w.word);
          panel.querySelector("[data-wm-close]").onclick = () => {
            b.setAttribute("aria-expanded", "false");
            panel.hidden = true;
            panel.innerHTML = "";
            b.focus();
          };
          panel.scrollIntoView({ block: "nearest", behavior: motion() ? "smooth" : "auto" });
        }),
    );
  }
  function wordMapPage() {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const ln = Daily.learner(state, st.id);
    const conts = ln ? L.WordMap.atlas(state, st.id, todayKeys(st)) : [];
    const learned = conts.reduce((n, x) => n + x.learned, 0);
    const total = conts.reduce((n, x) => n + x.total, 0);
    const head = pageHead(
      "單字地圖",
      "每個領域是一座島，學過的字會在島上亮起來。點一座島，看看住在那裡的字。",
      `${icon("map")}${E(st.name)}的字`,
    );
    if (!conts.some((x) => x.learned || x.today)) {
      main.innerHTML =
        crumbTo("#daily", "每日新字") +
        head +
        `<div class="empty">${Art.mascot("curious")}<h2>地圖還是空的</h2><p class="muted">學完第一組新字以後，學過的字就會亮起來。</p><div class="actions center"><a class="button" href="#daily">去每日新字</a></div></div>`;
      return;
    }
    const lands = conts
      .map((ct, k) => {
        const p = ct.total ? ct.learned / ct.total : 0;
        return `<details class="wm-land-sec tone-${domainTone(ct.dom)}" style="--land:${L.WordSea.colour(ct, k)}" id="wm-land-${E(ct.id)}"${ct.learned || ct.today ? " open" : ""}><summary><h2 class="wm-land-name"><b>${E(ct.zh)}</b>${ct.zh !== ct.name ? `<small lang="en">${E(ct.name)}</small>` : ""}</h2><span class="wm-land-meter"><span class="wm-bar" aria-hidden="true"><i style="--p:${p.toFixed(3)}"></i></span><span>收集 ${ct.learned} / ${ct.total}</span></span>${icon("chevron")}</summary><div class="wm-areas">${ct.areas.map((a) => areaHTML(ct, a)).join("")}</div></details>`;
      })
      .join("");
    main.innerHTML =
      crumbTo("#daily", "每日新字") +
      head +
      L.WordSea.html(conts, { E, mascot: Art.mascot("hello"), learned, total }) +
      `<div class="stack wm-page"><div class="wm-lands">${lands}</div><p class="wm-src"><span class="src-tag is-group">${icon("map")}內建分組</span><span>分區是 App 內建的主題分組（依意思和用途分好的），不是 AI 算的；自己加的領域，放在自己的那一區。</span></p></div>`;
    bindWordMap(main, conts);
    L.WordSea.live(main);
    main.querySelectorAll("[data-wm-go]").forEach(
      (b) =>
        (b.onclick = () => {
          const sec = document.getElementById(`wm-land-${b.dataset.wmGo}`);
          if (!sec) return;
          sec.open = true;
          sec.scrollIntoView({ block: "start", behavior: motion() ? "smooth" : "auto" });
          const sum = sec.querySelector("summary");
          if (sum) sum.focus({ preventScroll: true });
        }),
    );
  }
  // 完成今天的字時：今天的字住在哪一區（小地圖）
  function wordMapCompactHTML(conts) {
    const areas = conts.flatMap((ct) => ct.areas.filter((a) => a.today).map((a) => ({ ct, a })));
    if (!areas.length) return "";
    return `<div class="wm is-compact"><div class="wm-areas">${areas.map(({ ct, a }) => `<div class="tone-${domainTone(ct.dom)}">${areaHTML(ct, a, true)}</div>`).join("")}</div><p class="wm-src"><span class="src-tag is-group">${icon("map")}內建分組</span><span>分區是 App 內建的主題分組，不是 AI 算的。</span></p></div>`;
  }

  // ---------- AI 小旅行 ----------
  const Tour = L.AiTour;
  const tourOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function tourDotsHTML(done, now) {
    return `<ol class="tour-dots" aria-label="五站">${Tour.STATIONS.map(
      (sx) =>
        `<li><a href="#ai-tour/${sx.n}" class="tour-dot${tourOwn(done, String(sx.n)) ? " is-done" : ""}${sx.n === now ? " is-now" : ""}"${sx.n === now ? ' aria-current="step"' : ""}><span class="visually-hidden">第 ${sx.n} 站 ${E(sx.title)}${tourOwn(done, String(sx.n)) ? "（走過了）" : ""}</span><span aria-hidden="true">${tourOwn(done, String(sx.n)) && sx.n !== now ? icon("check") : sx.n}</span></a></li>`,
    ).join("")}</ol>`;
  }
  // 旅行地圖：一條路，五站加終點；小機器人站在下一站（都走完了就在終點）
  const TOUR_Y = [48, 104, 40, 100, 44, 92]; // 寬畫面上每一站的高度（px），路線彎彎的
  const TOUR_ICON = { token: "blocks", map: "map", attention: "eye", predict: "target", chat: "chat" };
  function tourPathSVG() {
    const n = TOUR_Y.length;
    const xs = TOUR_Y.map((_, i) => ((i + 0.5) * 600) / n);
    let d = `M ${xs[0]} ${TOUR_Y[0]}`;
    for (let i = 1; i < n; i++) {
      const mx = (xs[i - 1] + xs[i]) / 2;
      d += ` C ${mx} ${TOUR_Y[i - 1]} ${mx} ${TOUR_Y[i]} ${xs[i]} ${TOUR_Y[i]}`;
    }
    return `<svg class="tp-road" viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="tp-road-edge" d="${d}"/><path class="tp-road-base" d="${d}"/><path class="tp-road-dash" d="${d}"/></svg>`;
  }
  function aiTourHome() {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const done = Tour.done(state, st.id);
    const count = Tour.count(state, st.id);
    const next = Tour.nextStation(state, st.id);
    const n = TOUR_Y.length;
    const here = (pose, text) => `<span class="tp-here"><span class="tp-bot">${Art.robot(pose)}</span><span class="tp-say">${text}</span></span>`;
    const stops = Tour.STATIONS.map((sx, i) => {
      const ok = tourOwn(done, String(sx.n));
      const isNext = sx.n === next;
      return `<li class="tp-stop${ok ? " is-done" : ""}${isNext ? " is-next" : ""}" style="--x:${(((i + 0.5) * 100) / n).toFixed(2)};--y:${TOUR_Y[i]}">${isNext ? here(count ? "wave" : "idle", count ? "下一站在這裡！" : "從這裡出發！") : ""}<a href="#ai-tour/${sx.n}"${isNext ? ' aria-current="step"' : ""}><span class="tp-node" aria-hidden="true">${ok ? icon("check") : icon(TOUR_ICON[sx.id] || "flag")}</span><span class="tp-label"><small>第 ${sx.n} 站${ok ? " · 走過了" : ""}</small><b>${E(sx.title)}</b></span>${srcTag(sx.real)}</a></li>`;
    }).join("");
    const goal = `<li class="tp-stop tp-goal${count === Tour.MAX ? " is-done is-next" : ""}" style="--x:${(((n - 0.5) * 100) / n).toFixed(2)};--y:${TOUR_Y[n - 1]}">${count === Tour.MAX ? here("cheer", "五站都走完了！") : ""}<span class="tp-pin"><span class="tp-node" aria-hidden="true">${icon("trophy")}</span><span class="tp-label"><small>終點</small><b>看懂 AI 了</b></span></span></li>`;
    main.innerHTML =
      crumbTo("#daily", "每日新字") +
      pageHead("AI 小旅行：AI 是怎麼寫字的？", "跟著小 AI 走五站，每站幾分鐘：看懂 AI 怎麼讀字、猜字、寫字，也知道為什麼要檢查 AI 說的話。", `${icon("rocket")}玩一玩`, "tour") +
      `<div class="stack tour-home"><section class="card tour-trip" aria-labelledby="tour-trip-title"><div class="tour-trip-head"><div><h2 id="tour-trip-title">${count === Tour.MAX ? "五站都走完了！" : count ? `走完 ${count} / ${Tour.MAX} 站了` : "準備出發"}</h2><p>${count === Tour.MAX ? "想再玩一次，點任何一站都可以。" : "每一站玩一玩，再答對一題小問題，就算走完；走完一站會蓋一個「課程」章。"}</p></div>${next ? `<a class="button big" href="#ai-tour/${next}">${count ? `繼續：第 ${next} 站` : "從第 1 站出發"} ${icon("arrow")}</a>` : ""}</div><div class="tour-map">${tourPathSVG()}<ol class="tour-path">${stops}${goal}</ol></div></section><p class="tour-note">${icon("info")}<span>「真的算」是在這台裝置上真的算出來的；「示意」是 App 畫來說明想法的。每一站最下面都有「大人看更多」。</span></p></div>`;
  }
  // 第 1 站：切字器
  function tokToyHTML() {
    return `<div class="tok-toy"><label for="tok-in">打一句英文（也可以打中文試試看）</label><input id="tok-in" type="text" maxlength="80" value="My robot loves dinosaurs!" autocomplete="off" autocapitalize="off" spellcheck="false" lang="en"><div class="tok-try" role="group" aria-label="試試這些">${["supplier", "unbelievable", "Learning Studio", "我愛恐龍"]
      .map((x) => `<button type="button" class="small secondary" data-tok="${E(x)}">${E(x)}</button>`)
      .join("")}</div><p class="tok-out" id="tok-out" lang="en"></p><p class="tok-count" id="tok-count" role="status"></p><p class="tok-note">${icon("info")}<span>這個小切字器只讀過 App 裡的英文（大多是 AI 和工作上的字），所以 love 這種常見的字它也可能沒讀過，會被切開。真的 AI 讀過的字多很多。</span></p></div>`;
  }
  function bindTokToy(bpe) {
    const input = $("#tok-in"),
      out = $("#tok-out"),
      cnt = $("#tok-count");
    const draw = () => {
      const parts = TL.split(bpe, input.value);
      out.innerHTML = parts
        .map((p, k) => `${p.gap ? '<span class="tok-gap" aria-hidden="true"></span>' : ""}<span class="tok tok-c${k % 5}${p.kind === "other" ? " is-other" : ""}" style="--i:${k}">${E(p.text)}</span>`)
        .join("");
      const other = parts.some((p) => p.kind === "other");
      cnt.textContent = parts.length
        ? `一共 ${parts.length} 塊：${parts.map((p) => p.text).join("｜")}${other ? "。中文字它沒讀過，只好一個字切一塊；真的 AI 讀過很多中文，常見的詞也會是一整塊。" : ""}`
        : "";
    };
    input.addEventListener("input", draw);
    main.querySelectorAll("[data-tok]").forEach(
      (b) =>
        (b.onclick = () => {
          input.value = b.dataset.tok;
          draw();
        }),
    );
    draw();
  }
  // 第 2 站：字的地圖（示意）
  function mapToyHTML() {
    const M = Tour.MAP;
    const boxes = Object.entries(M.groups)
      .map(([id, name]) => {
        const pts = M.points.filter((p) => p.g === id);
        const x0 = Math.max(1, Math.min(...pts.map((p) => p.x)) - 9),
          x1 = Math.min(99, Math.max(...pts.map((p) => p.x)) + 9),
          y0 = Math.max(1, Math.min(...pts.map((p) => p.y)) - 10),
          y1 = Math.min(99, Math.max(...pts.map((p) => p.y)) + 7);
        return `<span class="em-region g-${id}" style="--x:${x0};--y:${y0};--w:${x1 - x0};--h:${y1 - y0}"><span>${E(name)}</span></span>`;
      })
      .join("");
    const pts = M.points
      .map((p) => `<button type="button" class="em-pt g-${p.g}" data-em="${p.w}" style="--x:${p.x};--y:${p.y}" aria-pressed="false" aria-label="${p.w}，${E(p.zh)}" lang="en">${p.w}</button>`)
      .join("");
    return `<div class="em-toy"><div class="em-map" id="em-map">${boxes}<svg class="em-lines" id="em-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"></svg>${pts}</div><p class="em-say" id="em-say" role="status">點一個字，看看誰住在它旁邊。</p><div class="em-ana"><p class="em-ana-q"><b lang="en">dog → puppy</b> 是「變成小時候」的方向。從 <b lang="en">cat</b> 往同一個方向走，會走到哪裡？</p><div class="actions" role="group" aria-label="選一個字">${M.analogy.options
      .map((o) => `<button type="button" class="secondary small" data-ana="${o}" lang="en">${o}</button>`)
      .join("")}</div><p class="em-ana-say" id="em-ana-say" role="status"></p></div></div>`;
  }
  function bindMapToy() {
    const M = Tour.MAP;
    const lines = $("#em-lines"),
      say = $("#em-say"),
      anaSay = $("#em-ana-say");
    const at = (w) => M.points.find((p) => p.w === w);
    const seg = (a, b, cls) => `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${cls}" vector-effect="non-scaling-stroke"/>`;
    let arrows = "";
    let near = "";
    const paint = () => (lines.innerHTML = near + arrows);
    main.querySelectorAll("[data-em]").forEach(
      (b) =>
        (b.onclick = () => {
          const p = at(b.dataset.em);
          const nb = M.points
            .filter((q) => q !== p)
            .map((q) => ({ q, d: Math.hypot(q.x - p.x, q.y - p.y) }))
            .sort((x, y) => x.d - y.d)
            .slice(0, 3);
          main.querySelectorAll("[data-em]").forEach((x) => {
            const on = x === b;
            x.setAttribute("aria-pressed", String(on));
            x.classList.toggle("is-near", nb.some((n) => n.q.w === x.dataset.em));
          });
          near = nb.map((n) => seg(p, n.q, "em-near")).join("");
          paint();
          say.innerHTML = `<b lang="en">${p.w}</b>（${E(p.zh)}）的鄰居：${nb.map((n) => `<b lang="en">${n.q.w}</b>（${E(n.q.zh)}）`).join("、")}。意思越接近，住得越近。`;
        }),
    );
    main.querySelectorAll("[data-ana]").forEach(
      (b) =>
        (b.onclick = () => {
          const a = M.analogy;
          const right = b.dataset.ana === a.answer;
          arrows = seg(at(a.from), at(a.to), "em-arrow") + (right ? seg(at(a.start), at(a.answer), "em-arrow is-answer") : "");
          paint();
          main.querySelectorAll("[data-ana]").forEach((x) => x.classList.toggle("is-picked", x === b));
          anaSay.innerHTML = right
            ? `${icon("check")}<span>對！<b lang="en">dog → puppy</b> 和 <b lang="en">cat → kitten</b> 是同一個方向：都是「小時候」。AI 也會用這種方向找出字和字的關係。</span>`
            : `${icon("info")}<span>再看看地圖：從 <b lang="en">dog</b> 到 <b lang="en">puppy</b> 是往右下走一點。從 <b lang="en">cat</b> 也往右下走一點，是哪個字？</span>`;
          anaSay.className = "em-ana-say " + (right ? "is-right" : "is-wrong");
        }),
    );
  }
  // 第 3 站：誰在看誰（示意）
  function attToyHTML() {
    return `<div class="att-toy"><div class="att-tabs" role="group" aria-label="換一句">${Tour.ATTENTION.map(
      (x, i) => `<button type="button" class="small secondary att-tab" data-att="${i}" aria-pressed="${i === 0}">第 ${i + 1} 句</button>`,
    ).join("")}</div><div class="att-stage" id="att-stage"></div></div>`;
  }
  function bindAttToy() {
    const stage = $("#att-stage");
    let cur = 0;
    const arcs = (x) => {
      const box = stage.querySelector(".att-box"),
        svg = stage.querySelector(".att-arcs");
      if (!box || !svg) return;
      const r0 = box.getBoundingClientRect();
      const spot = (k) => {
        const el = box.querySelector(`[data-k="${k}"]`);
        const r = el.getBoundingClientRect();
        return { x: r.left - r0.left + r.width / 2, y: r.top - r0.top };
      };
      const from = spot(x.it);
      svg.setAttribute("viewBox", `0 0 ${Math.round(r0.width)} ${Math.round(r0.height)}`);
      svg.innerHTML = Object.entries(x.weights)
        .map(([k, w]) => {
          const to = spot(k);
          const lift = 14 + Math.min(70, Math.abs(to.x - from.x) * 0.22);
          const cy = Math.min(from.y, to.y) - lift;
          return `<path d="M ${from.x.toFixed(1)} ${from.y.toFixed(1)} Q ${((from.x + to.x) / 2).toFixed(1)} ${cy.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}" style="stroke-width:${(1.5 + 7 * w).toFixed(1)}px;opacity:${(0.3 + 0.65 * w).toFixed(2)}"/>`;
        })
        .join("");
    };
    const draw = (i, choice = null) => {
      cur = i;
      const x = Tour.ATTENTION[i];
      const shown = choice !== null;
      const words = x.words
        .map((w, k) => {
          if (k === x.it) return `<span class="att-w is-it" data-k="${k}">${E(w)}</span>`;
          if (!shown && x.choices.includes(k)) return `<button type="button" class="att-w is-choice" data-k="${k}" data-att-pick="${k}">${E(w)}</button>`;
          const cls = shown && k === x.answer ? " is-answer" : shown && k === x.clue ? " is-clue" : "";
          return `<span class="att-w${cls}" data-k="${k}">${E(w)}</span>`;
        })
        .join(" ");
      const list = Object.entries(x.weights)
        .sort((a, b) => b[1] - a[1])
        .map(([k, w]) => `<li><span lang="en">${E(x.words[k].replace(/[.,]$/, ""))}</span><span class="att-bar" aria-hidden="true"><i style="--p:${w}"></i></span><span>${Math.round(w * 100)}%</span></li>`)
        .join("");
      stage.innerHTML = `<p class="att-ask">${shown ? `${choice === x.answer ? `${icon("check")}答對了！` : `${icon("info")}其實是 <b lang="en">${E(x.words[x.answer])}</b>。`}${E(x.why)}` : "先猜猜看：<b lang=\"en\">it</b> 指的是誰？點一下那個字。"}</p><div class="att-box${shown ? " is-shown" : ""}"><svg class="att-arcs" aria-hidden="true" focusable="false"></svg><p class="att-line" lang="en">${words}</p></div>${shown ? `<p class="att-legend-title">it 回頭看每個字有多用力（示意）</p><ul class="att-legend">${list}</ul>` : ""}`;
      stage.querySelectorAll("[data-att-pick]").forEach((b) => (b.onclick = () => draw(i, Number(b.dataset.attPick))));
      main.querySelectorAll("[data-att]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.att) === i)));
      if (shown) requestAnimationFrame(() => arcs(x));
    };
    main.querySelectorAll("[data-att]").forEach((b) => (b.onclick = () => draw(Number(b.dataset.att))));
    draw(0);
    // 畫面寬度改了，線要重畫（換行的位置會變）
    const again = () => {
      if (!document.body.contains(stage)) {
        window.removeEventListener("resize", again);
        return;
      }
      const box = stage.querySelector(".att-box.is-shown");
      if (box) arcs(Tour.ATTENTION[cur]);
    };
    window.addEventListener("resize", again);
  }
  // 第 5 站：跟 AI 聊天（示意；切成小塊是真的用第 1 站的切字器）
  let chatTicket = 0;
  function chatToyHTML() {
    return `<div class="chat-toy"><p class="chat-pick">選一個問題問 AI：</p><div class="chat-qs" role="group" aria-label="選一個問題">${Tour.CHAT.map(
      (x, i) => `<button type="button" class="secondary chat-q" data-chat="${i}"><span lang="en">${E(x.q)}</span><small>${E(x.zh)}</small></button>`,
    ).join("")}</div><div class="chat-stage" id="chat-stage"></div></div>`;
  }
  function bindChatToy(bpe) {
    const stage = $("#chat-stage");
    main.querySelectorAll("[data-chat]").forEach(
      (b) =>
        (b.onclick = () => {
          const x = Tour.CHAT[Number(b.dataset.chat)];
          const my = ++chatTicket;
          main.querySelectorAll("[data-chat]").forEach((q) => q.classList.toggle("is-picked", q === b));
          stage.innerHTML = `<div class="chat-packed"><p class="chat-packed-title">${icon("eye")}AI 收到的樣子</p><pre class="chat-pre"><span class="chat-role">〔系統〕</span>你是友善的小幫手，用簡單的英文回答。\n<span class="chat-role">〔使用者〕</span><span lang="en">${E(x.q)}</span>\n<span class="chat-role">〔AI〕</span></pre></div><div class="chat-bubbles"><p class="chat-me" lang="en">${E(x.q)}</p><div class="chat-ai-row"><span class="chat-bot" aria-hidden="true">${Art.robot("think")}</span><p class="chat-ai" id="chat-ai" lang="en"></p></div></div><p class="chat-verdict" id="chat-verdict" role="status"></p>`;
          const out = $("#chat-ai"),
            verdict = $("#chat-verdict"),
            bot = stage.querySelector(".chat-bot");
          const parts = TL.split(bpe, x.a);
          let k = 0;
          const finish = () => {
            out.insertAdjacentHTML("beforeend", '<span class="tok is-end">（說完了）</span>');
            verdict.className = "chat-verdict " + (x.fake ? "is-fake" : "is-true");
            verdict.innerHTML = `${icon(x.fake ? "warning" : "check")}<span>${E(x.note)}</span>`;
            if (bot) bot.innerHTML = Art.robot(x.fake ? "oops" : "happy");
          };
          const step = () => {
            if (my !== chatTicket || !document.body.contains(out)) return;
            if (k >= parts.length) return finish();
            const p = parts[k];
            out.insertAdjacentHTML("beforeend", `${p.gap ? '<span class="tok-gap" aria-hidden="true"></span>' : ""}<span class="tok tok-c${k % 5}">${E(p.text)}</span>`);
            k++;
            setTimeout(step, 70);
          };
          if (reduceMotion()) {
            out.innerHTML = parts.map((p, i) => `${p.gap ? '<span class="tok-gap" aria-hidden="true"></span>' : ""}<span class="tok tok-c${i % 5}">${E(p.text)}</span>`).join("");
            finish();
          } else step();
        }),
    );
  }
  function tourWordsHTML(sx) {
    const idx = Daily.index(state);
    return `<section class="card tour-words" aria-labelledby="tw-title"><h2 id="tw-title">${icon("cards")}這一站的英文字</h2><ul class="tw-list">${sx.words
      .map(
        (w) =>
          `<li><span class="tw-en" lang="en">${E(w.en)}</span>${speakButton(w.en)}<span class="tw-zh"><span class="pos">${E(w.pos)}</span>${E(w.zh)}</span>${idx.has(L.Vocab.key(w.en)) ? '<span class="tw-bank">每日新字裡也有這個字</span>' : ""}</li>`,
      )
      .join("")}</ul></section>`;
  }
  function aiTourStation(n) {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const sx = Tour.station(n);
    if (!sx) {
      L.Router.go("ai-tour");
      return;
    }
    const done = Tour.done(state, st.id);
    const isDone = tourOwn(done, String(sx.n));
    let toy = "",
      label = "",
      bind = () => {};
    if (sx.id === "token") {
      const bpe = TL.bpeFor(state, st.id);
      toy = tokToyHTML();
      label = `真的在你的裝置上切：它讀了 App 裡 ${num(bpe.words)} 種英文字，學會 ${num(bpe.merges)} 種「兩塊合成一塊」。`;
      bind = () => bindTokToy(bpe);
    } else if (sx.id === "map") {
      toy = mapToyHTML();
      label = "地圖是 App 畫的；真的 AI 的地圖有幾百到幾千個方向，畫不出來。";
      bind = bindMapToy;
    } else if (sx.id === "attention") {
      toy = attToyHTML();
      label = "線的粗細是 App 設定的，用來說明 AI 怎麼回頭看。";
      bind = bindAttToy;
    } else if (sx.id === "predict") {
      const c = TL.forState(state, st.id);
      toy = `<div class="tl-game is-tour" id="tl-game" aria-label="猜下一個字"></div>`;
      label = tlSourceText(c);
      bind = () => guessGame($("#tl-game"), Tour.GUESS.map((x) => ({ ...x })), { others: ["translate", "learn", "robot", "classify"] });
    } else if (sx.id === "chat") {
      const bpe = TL.bpeFor(state, st.id);
      toy = chatToyHTML();
      label = "回答是 App 先寫好的；切成小塊是真的用第 1 站的切字器切的。";
      bind = () => bindChatToy(bpe);
    }
    const prevN = sx.n > 1 ? sx.n - 1 : null;
    const nextN = sx.n < Tour.MAX ? sx.n + 1 : null;
    const check = `<section class="card tour-check" aria-labelledby="tc-title"><h2 id="tc-title">${icon("bulb")}小問題</h2><p class="tour-q">${E(sx.check.q)}</p><div class="tour-opts" role="group" aria-label="選一個答案">${sx.check.options
      .map((o, i) => `<button type="button" class="tour-opt${isDone && i === sx.check.answer ? " is-right" : ""}" data-tc="${i}"><span class="tour-key" aria-hidden="true">${String.fromCharCode(65 + i)}</span><span>${E(o)}</span></button>`)
      .join("")}</div><p class="tour-say${isDone ? " is-right" : ""}" id="tc-say" role="status">${isDone ? `${icon("check")}<span>${E(sx.check.right)}</span>` : ""}</p><div class="actions tour-next" id="tc-next"${isDone ? "" : " hidden"}>${nextN ? `<a class="button big" href="#ai-tour/${nextN}">下一站：${E(Tour.station(nextN).title)} ${icon("arrow")}</a>` : `<a class="button big" href="#ai-tour">看看走完的五站 ${icon("arrow")}</a>`}</div></section>`;
    const nav = `<nav class="actions tour-nav" aria-label="換一站">${prevN ? `<a class="button quiet" href="#ai-tour/${prevN}">${icon("back")}上一站</a>` : ""}<span class="ds-gap"></span>${nextN ? `<a class="button secondary" href="#ai-tour/${nextN}">下一站 ${icon("arrow")}</a>` : ""}</nav>${kbdHint(`鍵盤：<kbd>←</kbd> <kbd>→</kbd> 換一站${sx.id === "predict" ? "，<kbd>1</kbd>–<kbd>4</kbd> 選字" : ""}`)}`;
    const wide = window.matchMedia && window.matchMedia("(min-width: 900px)").matches;
    main.innerHTML =
      `<div class="stack gm-page tour-station"><header class="gm-top tour-head"><a class="gm-back" href="#ai-tour">${icon("back")}<span>AI 小旅行</span></a><h1 class="gm-title" tabindex="-1">${E(sx.title)}</h1><div class="gm-meta">${isDone ? `<span class="tour-done-tag">${icon("check")}走過了</span>` : ""}${tourDotsHTML(done, sx.n)}</div></header><div class="tour-guide"><span class="tour-guide-bot">${Art.robot("wave")}</span><div class="tour-bubble"><p>${E(sx.short)}。</p><details class="tour-intro"${wide ? " open" : ""}><summary>${icon("book")}說明</summary><p>${E(sx.intro)}</p></details></div></div><section class="card tour-toy" aria-label="玩玩看"><p class="tour-src">${srcTag(sx.real)}<span>${label}</span></p>${toy}</section>${check}${tourWordsHTML(sx)}<details class="drawer tour-more"><summary>${icon("info")}<span>大人看更多</span></summary><div class="drawer-body"><p>${E(sx.more)}</p></div></details>${nav}</div>`;
    bind();
    bindSpeak();
    const say = $("#tc-say"),
      nextBox = $("#tc-next");
    let tries = 0;
    main.querySelectorAll("[data-tc]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const i = Number(b.dataset.tc);
          const right = i === sx.check.answer;
          main.querySelectorAll("[data-tc]").forEach((x) => {
            x.classList.toggle("is-right", right && x === b);
            x.classList.toggle("is-wrong", !right && x === b);
          });
          say.className = "tour-say " + (right ? "is-right" : "is-wrong");
          // 答對：小機器人稱讚（第一次就答對、或想一想才答對），再說明
          say.innerHTML = right
            ? `${cheerHTML(cheerSay({ streak: 1, first: !tries, retry: tries > 0, art: "robot", who: st }))}<span>${E(sx.check.right)}</span>`
            : `${icon("info")}<span>${E(sx.check.wrong)}</span>`;
          tries += 1;
          if (!right) return;
          nextBox.hidden = false;
          const now = new Date();
          const res = mutate((s) => {
            const fresh = Tour.finish(s, st.id, sx.n, now);
            if (!fresh) return null;
            L.Profiles.markActive(s, st.id);
            return { stamp: L.Stamps ? L.Stamps.award(s, st.id, "course", now) : null };
          });
          if (res) {
            const tag = main.querySelector(".tour-head .gm-meta");
            if (tag && !tag.querySelector(".tour-done-tag")) tag.insertAdjacentHTML("afterbegin", `<span class="tour-done-tag">${icon("check")}走過了</span>`);
            const dots = main.querySelector(".tour-dots");
            if (dots) dots.outerHTML = tourDotsHTML(Tour.done(state, st.id), sx.n);
            const bot = main.querySelector(".tour-guide-bot");
            if (bot) bot.innerHTML = Art.robot("cheer");
            if (res.stamp) stampMoment(res.stamp);
            else notice(Tour.count(state, st.id) === Tour.MAX ? "五站都走完了！" : `第 ${sx.n} 站走完了！`);
          }
        })),
    );
    // 鍵盤：← → 換一站
    const box = main.querySelector(".tour-station");
    keysWhile(box, (e) => {
      if (e.key === "ArrowLeft" && prevN) {
        e.preventDefault();
        L.Router.go(`ai-tour/${prevN}`);
      } else if (e.key === "ArrowRight" && nextN) {
        e.preventDefault();
        L.Router.go(`ai-tour/${nextN}`);
      }
    });
    const h = main.querySelector(".tour-head h1");
    if (h) h.focus({ preventScroll: true });
  }
  // 自學頁的「玩一玩」：每週任務、六種小遊戲、和小 AI 比填空、單字地圖、AI 小旅行
  function playCardHTML(st, ln) {
    const conts = ln ? L.WordMap.atlas(state, st.id, new Set()) : [];
    const learned = conts.reduce((n, x) => n + x.learned, 0);
    const total = conts.reduce((n, x) => n + x.total, 0);
    const count = Tour.count(state, st.id);
    // 2026-11-26：每週任務和六種小遊戲（全部在 #play）
    const quests = ln ? Games.quests(state, st.id) : null;
    return `<article class="card d-play"><h2>${icon("sparkle")}玩一玩<a class="d-play-all" href="#play">全部${icon("arrow")}</a></h2>${quests ? questStripHTML(quests) : ""}${gameTilesHTML(st)}<ul class="d-play-list">${playRow("#daily/guess", "guess", "和小 AI 比填空", "用今天的字和小 AI 比賽")}${playRow("#daily/map", "map", "單字地圖", learned ? `收集了 ${learned} / ${total} 個字` : "學過的字會亮起來")}${playRow("#ai-tour", "tour", "AI 小旅行", count === Tour.MAX ? "五站都走完了" : count ? `走完 ${count} / ${Tour.MAX} 站` : "五站看懂 AI 怎麼寫字")}</ul></article>`;
  }
  // ---------- 小遊戲（2026-11-26，js/games.js） ----------
  // 玩一玩（#play）：每週任務和六種小遊戲。題目都從學習的人選的領域裡的字來，只用那些字本身的資料；
  // 答對記成一次練習（不升級），答錯的字回到要複習的字裡（Daily.recordPractice）。還沒學過的字標「新字」，不記。
  const Games = L.Games;
  let gv = null; // 正在玩的遊戲（只在畫面的記憶體）：{ id, sid, rounds, i, cur, results, … }
  const GAME = (id) => Games.GAMES.find((x) => x.id === id);
  const gameNew = (x) => (x && x.fresh ? '<span class="gm-new">新字</span>' : "");
  // 這一週的任務：還沒記下、或三個都完成還沒蓋章時寫入一次（蓋章時播蓋章的動畫）
  function settleQuests(st) {
    if (!st || !Daily.learner(state, st.id)) return null;
    const q = Games.quests(state, st.id);
    if (q.saved && !(q.done && !q.stamped)) return q;
    let stamp = null;
    try {
      stamp = mutate((s) => Games.settle(s, st.id, new Date()));
    } catch (_) {
      return q;
    }
    if (stamp) setTimeout(() => stampMoment(stamp, "這週的三個任務都完成了！"), 0);
    return Games.quests(state, st.id);
  }
  function weekLabel(q) {
    const d = new Date(q.week + "T00:00:00");
    const e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 6);
    return `${d.getMonth() + 1}/${d.getDate()}–${e.getMonth() + 1}/${e.getDate()}`;
  }
  function questsHTML(q) {
    const items = q.list
      .map(
        (x) =>
          `<li class="gq-item${x.done ? " is-done" : ""}"><span class="gq-icon">${icon(x.done ? "check" : x.icon)}</span><span class="gq-text"><a href="${x.href}">${E(x.title)}</a><span class="gq-bar" role="progressbar" aria-label="${E(x.title)}的進度" aria-valuemin="0" aria-valuemax="${x.goal}" aria-valuenow="${x.n}" style="--value:${((x.n / x.goal) * 100).toFixed(1)}%"><span></span></span></span><span class="gq-n"><b>${x.n}</b> / ${x.goal} ${E(x.unit)}</span></li>`,
      )
      .join("");
    const doneN = q.list.filter((x) => x.done).length;
    const foot = q.done ? (q.stamped ? "三個都完成了！蓋了一個「任務」章。" : "三個都完成了！") : "三個都完成，蓋一個「任務」章。";
    return `<section class="card gm-quests${q.done ? " is-done" : ""}" aria-labelledby="gq-title"><div class="gq-head"><h2 id="gq-title">${icon("flag")}本週任務</h2><span class="gq-week">${weekLabel(q)}・完成 ${doneN} / 3</span></div><ol class="gq-list">${items}</ol><p class="gq-foot">${foot}<small>進度照真的紀錄算：每日新字完成的日子、造的句子、念的次數、練習過的字和玩過的遊戲。</small></p></section>`;
  }
  function questStripHTML(q) {
    const doneN = q.list.filter((x) => x.done).length;
    const next = q.list.find((x) => !x.done);
    return `<a class="d-quest${q.done ? " is-done" : ""}" href="#play"><span class="d-quest-dots" aria-hidden="true">${q.list.map((x) => `<i${x.done ? ' class="on"' : ""}></i>`).join("")}</span><span class="d-quest-text"><b>本週任務 ${doneN} / 3</b><small>${q.done ? "三個都完成了！" : `下一個：${E(next.title)}（${next.n} / ${next.goal}）`}</small></span>${icon("arrow")}</a>`;
  }
  // 這個人可以玩的遊戲（看圖猜字只給小孩）
  const gamesOf = (st) => Games.gamesFor(Boolean(st && L.Profiles.isAdult(st)));
  const gameTilesHTML = (st) =>
    `<ul class="d-games">${gamesOf(st).map((g) => `<li><a class="d-game" href="#play/${g.id}" style="--c:${L.PlayArt.tint(g.id)}">${L.PlayArt.pic(g.id)}<span class="d-game-name">${E(g.name)}</span></a></li>`).join("")}<li><button type="button" class="d-game" data-any-game style="--c:${L.PlayArt.tint("random")}">${L.PlayArt.pic("random")}<span class="d-game-name">幫我選</span></button></li></ul>`;
  // 「幫我選」：隨便挑一個遊戲，和上一次不一樣
  let lastGame = "";
  const bindAnyGame = (st) => {
    const b = main.querySelector("[data-any-game]");
    if (b)
      b.onclick = () => {
        const list = gamesOf(st).filter((x) => x.id !== lastGame);
        lastGame = list[Math.floor(Math.random() * list.length)].id;
        if (L.Sfx) L.Sfx.play("roll");
        L.Router.go(`play/${lastGame}`);
      };
  };
  function bestText(st, id) {
    const b = (k) => Games.best(state, st.id, k);
    if (id === "riddle") return b("riddle") !== null ? `最好 ${b("riddle")} 顆星` : "";
    if (id === "family" || id === "spot") return b(id) !== null ? `最好答對 ${b(id)} 題` : "";
    if (id === "listen") return b("listen") !== null ? `最好答對 ${b("listen")} 句` : "";
    if (id === "letters" || id === "picture") return b(id) !== null ? `最好 ${b(id)} 顆星` : "";
    if (id === "chunks") return b("chunks") !== null ? `最好組出 ${b("chunks")} 個字` : "";
    if (id === "survival") return b("survival") !== null ? `最好答對 ${b("survival")} 題` : "";
    if (id === "memory") {
      const c = b("memory-chunk"),
        w = b("memory-word");
      return c !== null ? `語塊最少 ${c} 步` : w !== null ? `單字最少 ${w} 步` : "";
    }
    return "";
  }
  function needSetupHTML() {
    return `<div class="empty">${Art.mascot("curious")}<h2>先選程度和領域</h2><p class="muted">小遊戲的題目都從你選的領域裡的字來。先到每日新字選好程度和領域，學幾個字再來玩。</p><div class="actions center"><a class="button" href="#daily">去每日新字</a></div></div>`;
  }
  const NOT_ENOUGH = {
    riddle: "要有 3 個以上的字。",
    family: "要有 3 個以上「有同一家族的字」的字，而且例句裡用的是原本的樣子。多學幾個字再來玩；自己建的領域，可以請家長幫字加上同一家族的字。",
    spot: "要有 3 個以上的字，而且領域裡要有意思不一樣的字可以換。",
    listen: "要有 4 句以上的例句。",
    memory: "要有 4 個以上中文意思不重疊的字。",
    letters: "要有 3 個以上「一個英文字、3 到 12 個字母」而且中文意思不重疊的字。",
    chunks: "要有 3 個以上可以切成字塊的字（一個英文字、5 個字母以上）。多學幾個字再來玩。",
    flash: "要有 3 個以上的字。",
    survival: "要先學幾個字。",
  };
  function notEnoughHTML(id) {
    return `${gameTop(id)}<div class="empty">${Art.mascot("think")}<h2>還不夠字玩這個遊戲</h2><p class="muted">${E(NOT_ENOUGH[id])}</p><div class="actions center"><a class="button" href="#daily">去每日新字</a><a class="button secondary" href="#play">玩別的遊戲</a></div></div>`;
  }
  function truthHTML(adult = false) {
    const pic = adult ? "" : "<li><b>看圖猜字</b>：孩子學的字（入門和常用程度）有內建的圖，是用 ChatGPT 畫的，每張都有人看過：四張圖都對得上這個字，圖裡沒有英文字。太抽象、畫不出來的字不出這個遊戲。家長也可以自己加圖，確認過才會出題。</li>";
    return `<details class="card gm-truth"><summary>${icon("info")}題目從哪裡來？</summary><div class="gm-truth-body"><p>每一題都從你選的領域裡的字來（內建的或自己建的領域都一樣），用的是那個字本身的資料：中文、英文解釋、例句和翻譯、語塊、同一家族的字。App 不請 AI 出題，每一題都只有一個正確答案。</p><ul><li><b>全家對戰</b>：和複習一樣的題目，每個人考自己學過的字。</li><li><b>解釋猜謎</b>：英文解釋（遮住這個字）、長什麼樣子、中文、例句挖空。</li><li><b>字的家族</b>：例句挖空，選項是同一家族、詞性不一樣、放進去句子就說不通的字。內建的字每一題都人工看過；其他的字只出文法上一定不通的選項。</li><li><b>語塊翻翻牌</b>：字卡上的語塊（或單字）和中文；中文意思重疊的不會同時出現。</li><li><b>抓出 AI 說錯的</b>：說錯的那一句，是 App 故意把另一個字的中文意思或英文解釋換過來的，不是真的 AI 說的；換過來的字一定和這個字意思不一樣。例句是真的例句，翻譯答完才出現，所以要看懂英文才抓得到。</li><li><b>聽聽看</b>：選項都是真的例句或它的翻譯，只有一句是念出來的那一句。</li>${pic}</ul><p>答對算一次練習，不會讓字提早升級；答錯的字會回到要複習的字裡。還沒學過的字標「新字」，玩了也不會記進複習。</p></div></details>`;
  }
  function playHub() {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    gv = null;
    const ln = Daily.learner(state, st.id);
    const head = pageHead("玩一玩", "用自己學的字玩遊戲。題目都從你選的領域裡的字來；答對算一次練習，答錯的字會回到要複習的字裡。", `${icon("gamepad")}${E(st.name)}的遊戲`, "play");
    if (!ln) {
      main.innerHTML = crumbTo("#daily", "每日新字") + head + needSetupHTML();
      return;
    }
    const q = settleQuests(st);
    const cards = gamesOf(st).map((g) => {
      const b = bestText(st, g.id);
      return `<li><a class="gm-card gm-tile" href="#play/${g.id}" style="--c:${L.PlayArt.tint(g.id)}">${L.PlayArt.pic(g.id)}<span class="gm-card-text"><b class="gm-card-name">${E(g.name)}</b><span class="gm-card-line">${E(g.line)}</span>${b ? `<span class="gm-card-best">${icon("trophy")}${E(b)}</span>` : ""}</span></a></li>`;
    }).join("") + `<li><button type="button" class="gm-card gm-tile" data-any-game style="--c:${L.PlayArt.tint("random")}">${L.PlayArt.pic("random")}<span class="gm-card-text"><b class="gm-card-name">幫我選</b><span class="gm-card-line">不知道玩什麼？丟一次骰子</span></span></button></li>`;
    main.innerHTML =
      crumbTo("#daily", "每日新字") +
      head +
      `<div class="stack gm-hub">${q ? questsHTML(q) : ""}<section aria-labelledby="gm-list-title"><h2 class="gm-section" id="gm-list-title">${icon("gamepad")}小遊戲</h2><ul class="gm-grid">${cards}</ul></section>${aiPlayHTML(st, ln)}${truthHTML(L.Profiles.isAdult(st))}</div>`;
    bindAnyGame(st);
  }
  // ---------- 動腦遊樂場（2026-12-10）：讀書之餘放鬆的邏輯遊戲（題目和玩法在 js/brain.js） ----------
  function brainHub() {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const B = L.Brain;
    B.stop();
    const mins = Math.floor(B.todaySec(state, st.id, new Date()) / 60);
    const counts = B.TYPES.map((t) => t.levels);
    const lines = [`讀書累了，來動動腦。四類十種邏輯遊戲，每種 ${Math.min(...counts)}～${Math.max(...counts)} 關。`, `拿到一顆星就打開下一關，三顆星多開一關。`];
    // 不知道玩什麼：轉轉盤（js/brain-wheel.js）。停在哪一格，按鈕就換成那一個
    const head = L.BrainWheel
      ? `<header class="page-head bw-head"><div class="bw-text"><h1>動腦遊樂場</h1><p class="lead" id="bw-line">${lines.join("")}</p><div class="actions"><button type="button" class="big" data-spin>${icon("refresh")}<span>轉一轉</span></button><a class="button big" id="bw-go" href="#brain" hidden></a></div></div>${L.BrainWheel.html(B.TYPES, B.art)}</header>`
      : pageHead("動腦遊樂場", lines.join(""), `${icon("brain")}${E(st.name)}的動腦時間`);
    const today = `<p class="br-today">${icon("clock")}<span><b>${mins ? `今天動腦 ${mins} 分鐘` : "今天還沒玩"}</b><small>一天玩到 15 分鐘，會提醒你起來休息一下</small></span></p>`;
    const cats = B.CATS.map((c) => {
      const cards = B.TYPES.filter((t) => t.cat === c.id)
        .map((t) => {
          const open = B.opened(state, st.id, t.id);
          const stars = B.starTotal(state, st.id, t.id);
          return `<li><a class="gm-card br-card is-${c.id}" href="#brain/${t.id}"><span class="br-card-art">${B.art(t.id)}</span><span class="gm-card-text"><b class="gm-card-name">${E(t.name)}</b><span class="gm-card-line">${E(t.line)}</span><span class="gm-card-best">${icon("star")}第 ${open} / ${t.levels} 關${stars ? `・${stars} 顆星` : ""}</span></span></a></li>`;
        })
        .join("");
      return `<section aria-labelledby="br-cat-${c.id}"><h2 class="gm-section" id="br-cat-${c.id}">${E(c.name)}<small class="br-cat-line">${E(c.line)}</small></h2><ul class="gm-grid br-grid">${cards}</ul></section>`;
    }).join("");
    main.innerHTML = head + `<div class="stack br-hub">${today}${cats}<details class="card gm-truth"><summary>${icon("info")}題目從哪裡來？</summary><div class="gm-truth-body"><p>每一題都是 App 照關卡用程式出的，不請 AI 出題，也不照抄任何測驗的題目。每一題都用另一種方法再算一次，確定只有一個答案。</p><p>同一關每次玩，題目都不一樣。前幾關給小一點的孩子，後面幾關大人玩也有挑戰。</p><p>這些是動腦遊戲，不是智力測驗：不算分數、不和別人比，只記你自己打開到第幾關、拿到幾顆星。</p></div></details></div>`;
    if (L.BrainWheel)
      L.BrainWheel.live(main, {
        types: B.TYPES,
        sound: (n, k) => L.Sfx && L.Sfx.play(n, k),
        go: (id) => L.Router.go(`brain/${id}`),
        stop: (id) => {
          const t = B.TYPE[id],
            go = $("#bw-go"),
            spin = main.querySelector("[data-spin]");
          if (!go || !spin) return;
          $("#bw-line").textContent = `${t.name}：${t.line}`;
          go.href = `#brain/${id}`;
          go.innerHTML = `玩${E(t.name)}，第 ${B.opened(state, st.id, id)} 關 ${icon("arrow")}`;
          go.hidden = false;
          spin.classList.add("secondary");
          spin.querySelector("span").textContent = "再轉一次";
          go.focus({ preventScroll: true });
        },
      });
  }
  function brainGame(rest) {
    const B = L.Brain;
    const [type, lv] = rest.split("/");
    if (!B.TYPE[type]) {
      location.hash = "#brain";
      return;
    }
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    brainStart(main, st, type, lv, { back: "#brain" });
  }
  // back：左上角回去哪裡；auto：題目和對錯自動念出來（還不識字的孩子）
  function brainStart(root, st, type, lv, o) {
    const B = L.Brain;
    const sid = st.id;
    const open = B.opened(state, sid, type);
    const want = Number.parseInt(lv, 10);
    const level = Number.isInteger(want) && want >= 1 && want <= open ? want : open;
    const quiet = () => {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {
        // 沒有內建語音
      }
    };
    B.play(root, {
      type,
      level,
      seed: `${sid}:${Date.now()}`,
      back: o.back,
      auto: Boolean(o.auto),
      tot: o.tot,
      open: () => B.opened(state, sid, type),
      starsAt: (l) => B.starsAt(state, sid, type, l),
      speak: (text) => {
        quiet();
        return speakPromise(text, "zh", 0.95);
      },
      quiet,
      party: (el) => party(el, "confetti", 30),
      recent: brainRecent(sid, type),
      onDone: (r) => mutate((s) => B.finish(s, sid, type, level, r.stars, r.seconds, new Date())),
    });
  }
  // 動腦遊樂場最近出過的題（「看起來一樣」的代號，每個人每種遊戲最多 40 個），存在這台裝置：下一局先避開，
  // 才不會一直玩到一樣的題。只是避開重複用的，不進資料備份；清掉也只是可能早一點遇到玩過的題。
  const BRAIN_RECENT = L.Storage.KEY + ":brain-recent";
  function brainRecent(sid, type) {
    const read = () => {
      try {
        const v = JSON.parse(deviceGet(BRAIN_RECENT) || "{}");
        return v && typeof v === "object" && !Array.isArray(v) ? v : {};
      } catch (_) {
        return {};
      }
    };
    const key = `${sid}:${type}`;
    const start = read()[key];
    const set = new Set(Array.isArray(start) ? start.filter((x) => typeof x === "string").slice(-40) : []);
    return {
      has: (k) => set.has(k),
      add: (k) => {
        set.delete(k);
        set.add(k);
        while (set.size > 40) set.delete(set.values().next().value);
        const all = read();
        all[key] = [...set];
        deviceSet(BRAIN_RECENT, JSON.stringify(all));
      },
    };
  }
  // ---------- 數學實驗室（2026-12-22） ----------
  // 單元有兩種：mathlab/ 的網頁（清單 js/mathlab-data.js，來源見 mathlab/LICENSE.txt），和 App 自己做的 js/mathplus/（清單、課本對照在 js/mathplus-data.js）。
  // 這裡做孩子選年級、選單元的頁面；打開單元時，上面是 App 自己的一條（返回、看不懂、動手探索／小挑戰），下面用框框（iframe）放單元的網頁。
  // 照康軒版的學期和順序排；翰林版的主題一樣，只是先後不同，孩子自己挑想學的。
  const MATH_PREFS = L.Storage.KEY + ":mathlab"; // 這台裝置記得每個孩子選的年級、上次看的單元（不進資料備份）
  const GRADE_NAME = ["", "一年級", "二年級", "三年級", "四年級", "五年級", "六年級"];
  // 放在框框裡時藏起原網站的頁首（App 的上方那一條有返回和切換），和「意見回饋」（會打開 Google 表單，把孩子帶出 App）
  const MATH_FRAME_CSS =
    ".site-header,.site-feedback-launcher,.site-feedback-dialog{display:none!important}" +
    ".jy-pen{position:absolute!important;inset:0;z-index:3;width:100%!important;max-width:none!important;height:100%!important;max-height:none!important;margin:0!important;overflow:visible!important;pointer-events:none}.jy-pen path{fill:none;stroke:#d63a2a;stroke-width:4.4;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}.jy-pen path+path{stroke-width:6.4}"; // 紅筆圈（js/joy.js）
  let mathFrom = null; // 剛點到的那張圖在畫面上的位置（打開時從這裡展開）
  main.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest(".ml-open-link, .ml-last");
    const art = a && a.querySelector(".ml-art, .ml-last-art");
    if (!art) return;
    const b = art.getBoundingClientRect();
    mathFrom = { top: Math.max(0, b.top), left: Math.max(0, b.left), right: Math.max(0, innerWidth - b.right), bottom: Math.max(0, innerHeight - b.bottom) };
  });
  let mathLayer = null; // 打開中的單元：{ el, frame, file }
  const mathData = () => L.MathLabData || { source: {}, grades: {}, units: [] };
  const mathUnit = (id) => mathData().units.find((u) => u.id === id) || null;
  function mathByFile(file) {
    for (const u of mathData().units) {
      if (u.explore === file) return { unit: u, quiz: false };
      if (u.quiz && u.quiz === file) return { unit: u, quiz: true };
    }
    return null;
  }
  // 框框裡的網頁是哪一個單元：App 自己做的單元都用同一個網頁，後面的 ?u= 是單元代號
  const mathFileOf = (where) => {
    const name = decodeURIComponent(where.pathname.split("/").pop() || "");
    return where.pathname.includes("/js/mathplus/") ? `../js/mathplus/${name}${where.search}` : name;
  };
  function mathAll() {
    try {
      const v = JSON.parse(deviceGet(MATH_PREFS) || "{}");
      return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    } catch (_) {
      return {};
    }
  }
  function mathPrefs(sid) {
    const p = mathAll()[sid];
    return p && typeof p === "object" && !Array.isArray(p) ? p : {};
  }
  function mathRemember(sid, patch) {
    const all = mathAll();
    all[sid] = { ...mathPrefs(sid), ...patch };
    deviceSet(MATH_PREFS, JSON.stringify(all));
  }
  function closeMath() {
    document.body.classList.remove("ml-open");
    if (!mathLayer) return;
    const m = mathLayer;
    mathLayer = null;
    if (m.help && "speechSynthesis" in window) window.speechSynthesis.cancel();
    if (L.Read && L.Read.leaveMath) L.Read.leaveMath();
    m.el.remove();
  }
  const mathWhere = (u) => GRADE_NAME[u.grade] + (u.tag ? "　" + u.tag.replace(/\s*·\s*/, "　") : "");
  // ---------- 國小教室（js/units.js、js/units-ui.js） ----------
  // 孩子的年級：國小教室、數學、寫字各記各的；自己那一頁還沒選過，就先用別頁選過的。都沒選過是 0
  function kidGrade(sid, first) {
    const a = { unit: L.Units ? L.Units.of(state, sid).g : 0, math: mathPrefs(sid).grade, write: L.Write ? L.Write.of(state, sid).g : 0 };
    return [a[first], a.unit, a.math, a.write].find((x) => Number.isInteger(x) && x >= 1 && x <= 6) || 0;
  }
  // 今天可以讀的單元和可以寫的字。年級是孩子在國小教室或數學選過的；都沒選過，就先請他去選
  function schoolToday(st, now) {
    if (!L.Units || !L.UnitsUI || L.Profiles.isAdult(st)) return null;
    const w = L.Units.of(state, st.id);
    const grade = kidGrade(st.id, "unit");
    const key = L.Units.dayKey(now);
    return {
      grade,
      due: L.Units.due(state, st.id, now).length,
      unit: grade ? L.Units.next(state, st.id, grade, now) || L.Units.again(state, st.id, grade, now) : null, // 都讀過了：再來一次，題目不一樣
      again: Boolean(grade) && !L.Units.next(state, st.id, grade, now),
      read: w.log.some((x) => x.d === key),
      today: w.log.filter((x) => x.d === key).map((x) => L.Units.get(x.u)).filter(Boolean).pop() || null, // 今天讀的那一個
      write: grade && L.Write && L.WriteUI ? L.Write.today(state, st.id, now, 6, kidGrade(st.id, "write")) : null,
    };
  }
  // ---------- 開始今天（js/today.js，2026-12-24）：先複習 15 個舊字，再學 3 個新的，走完一站自動接下一站 ----------
  function todayPlan(st, now = new Date()) {
    const school = schoolToday(st, now);
    const map = state.progress[st.id] || {};
    const started = state.courses.filter((c) => map[c.id]);
    const c = started.find((x) => x.id === st.currentCourse) || started[0] || null;
    const open = c && (map[c.id].completed.length < c.document.chunks.length || L.CheckpointEngine.pending(c.document, map[c.id]));
    const stamps = ((state.stamps || {})[st.id] || {}).days || {};
    return L.Today.plan(state, st.id, now, {
      unit: school && !school.read ? school.unit : null,
      unitDone: Boolean(school && school.read),
      concept: open ? { id: c.id } : null,
      conceptDone: (stamps[L.Profiles.dayKey(now)] || []).includes("course"),
    });
  }
  const todayLead = (p) => {
    const rev = p.stops.find((x) => x.id === "review"),
      two = p.stops.find((x) => x.id !== "review");
    const what = !two ? "" : two.id === "daily" ? (two.did ? `把剩下的 ${two.n - two.did} 句寫完` : `學 ${two.n} 個新字`) : two.unit ? `讀「${E(two.unit.t)}」` : "";
    if (rev && !rev.done) return two && !two.done ? `先複習 ${rev.words.length} 個舊字，<span class="one-go">再${what}。</span>` : `複習 ${rev.words.length} 個舊字，<span class="one-go">今天就走完了。</span>`;
    return `${rev ? "舊字複習好了！" : ""}<span class="one-go">${rev ? "接著" : "今天"}${what}。</span>`;
  };
  // 要複習的字是一疊一疊的卡片，5 張一疊：還沒複習的蓋著，複習過的翻開打勾。
  // 都複習完了：只有幾個字就把字列出來；字多的時候留著翻開的卡片，只列明天要再看的
  function fiveCardsHTML(rev) {
    if (!rev.done) return handsHTML(rev);
    const chips = (list) => `<ul class="t-daily-words five-done">${list.map((x) => `<li${x.ok ? ' class="is-written"' : ""} lang="en">${E(x.word)}</li>`).join("")}</ul>`;
    if (rev.seen.length <= L.Today.GROUP) return chips(rev.seen);
    const seen = rev.seen.slice(0, L.Today.SIZE),
      again = seen.filter((x) => !x.ok);
    return handsHTML({ seen, words: [] }) + (again.length ? `<p class="t-sub five-again">明天再看一次：</p>${chips(again.slice(0, 6))}` : '<p class="t-sub">每一個都記得</p>');
  }
  function handsHTML(rev) {
    const cards = [...rev.seen.map((x) => `<i class="is-up${x.ok ? "" : " is-no"}">${icon(x.ok ? "check" : "refresh")}</i>`), ...rev.words.map(() => '<i class="is-down"></i>')];
    const hands = [];
    for (let i = 0; i < cards.length; i += L.Today.GROUP) hands.push(cards.slice(i, i + L.Today.GROUP));
    return `<div class="hands${hands.length === 1 ? " is-one" : ""}" aria-hidden="true">${hands.map((h) => `<div class="five">${h.join("")}</div>`).join("")}</div>`;
  }
  // 走到哪一站了：每一站做完的時候放在最上面，說說從剛剛那一站走過去
  function todayRoadHTML(p, from = null) {
    if (!p.stops.length) return "";
    const name = { review: "複習", daily: "學新字", unit: "國小教室", concept: "讀課程" };
    const n = p.stops.length;
    return `<div class="road" style="--n:${n};--at:${p.at};--from:${from === null ? p.at : from}" role="img" aria-label="今天的路：${p.done ? "走完了" : `一共 ${n} 站，走到第 ${p.at + 1} 站`}"><ol aria-hidden="true">${p.stops
      .map((x, i) => `<li class="${x.done ? "is-done" : i === p.at ? "is-now" : ""}"><i>${x.done ? icon("check") : i + 1}</i><span>${name[x.id]}</span></li>`)
      .join("")}<li class="is-flag${p.done ? " is-up" : ""}"><svg viewBox="0 0 60 64"><path d="M10 62V4"/><path d="M10 5q11 -7 22 0t22 0v24q-11 7 -22 0t-22 0Z"/></svg><span>完成</span></li></ol><span class="road-me" aria-hidden="true">${Art.mascot(p.done ? "cheer" : "hello")}</span></div>`;
  }
  // 下一步：還有一站沒走就接著走；都走完了，還有力氣可以再複習 5 個
  function todayNextHTML(p, { home = true } = {}) {
    const stop = p.stops[p.at];
    if (!stop) return `${home ? `<a class="button big" href="#home">回到今天 ${icon("arrow")}</a>` : ""}${p.more ? `<button type="button" class="secondary" data-today-more>${icon("refresh")}再複習 ${Math.min(L.Today.GROUP, p.more)} 個</button>` : ""}`;
    const text = stop.id === "review" ? `複習 ${stop.words.length} 個舊字` : stop.id === "daily" ? (stop.did ? "把句子寫完" : `學 ${stop.n} 個新字`) : stop.id === "unit" ? `讀「${E(stop.unit.t)}」` : "讀新的概念";
    return `<button type="button" class="big" data-today-go>${p.at || stop.id === "review" ? "接著" : ""}${text} ${icon("arrow")}</button>`;
  }
  function startToday() {
    const st = currentStudent();
    if (!st) throw Error("請先點選是誰在學習。");
    const p = todayPlan(st);
    const stop = p.stops[p.at];
    if (!stop) return void L.Router.go("home");
    if (stop.id === "review") return startMixed(stop.words, { night: isLate(st) });
    if (stop.id === "daily") return startDailyToday();
    if (stop.id === "unit") return void L.Router.go("unit/" + stop.unit.id);
    L.Router.go("learn/" + encodeURIComponent(stop.concept.id));
  }
  function bindToday(root) {
    root.querySelectorAll("[data-today-go]").forEach((b) => (b.onclick = safe(() => startToday())));
    root.querySelectorAll("[data-today-more]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const st = currentStudent();
          const now = new Date();
          const list = L.Today.pick(L.Today.known(state, st.id, now).filter((x) => !L.Today.touched(x.r, now) && L.Vocab.isDue(x.r, now)), L.Today.GROUP);
          if (!list.length) throw Error("今天要複習的字都複習好了。");
          startMixed(list, { more: true });
        })),
    );
  }
  // 混在一起的複習：單字本的字、每日新字的字一起出，答案各自記在原來的地方
  function startMixed(list, { night = false, more = false } = {}) {
    const st = currentStudent();
    if (!st) throw Error("請先點選是誰在學習。");
    vocabSession = L.Today.build(state, st.id, list, new Date(), Math.random, speechReady());
    if (!vocabSession.items.length) {
      vocabSession = null;
      throw Error("目前沒有要複習的字。");
    }
    vocabSession.night = night;
    vocabSession.more = more;
    vocabSession.back = { href: "#home", label: "回到今天" };
    vocabSession.before = {};
    for (const q of vocabSession.items) vocabSession.before[q.key] = L.Vocab.status(wordRec(st.id, q.key, q.from === "daily"));
    notice("");
    if (L.Router.current() === "vocab/practice") vocabPractice();
    else L.Router.go("vocab/practice");
  }
  // 音樂教室（js/music.js；其他的檔在 js/music/，走進來才載入）
  function musicPage(sub) {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const deps = {
      ...palDeps(st),
      cheer: () => L.Joy && L.Joy.confetti && L.Joy.confetti(),
      // 今天第一次彈會一句、彈完一首：蓋一個「課程」的章（不另外開新的章：還沒更新的裝置不認得，會合不起來）
      stamp: () => {
        const got = mutate((s) => (L.Profiles.markActive(s, st.id), L.Stamps ? L.Stamps.award(s, st.id, "course", new Date()) : null));
        if (got) stampMoment(got);
      },
    };
    const show = () => L.MusicUI.page(main, deps, sub);
    if (L.Music.ready()) return show();
    const path = L.Router.current();
    main.innerHTML = `<section class="mu mu-wait" aria-busy="true"><p role="status">正在打開琴蓋</p></section>`;
    L.Music.load().then((ok) => {
      if (L.Router.current() !== path) return;
      if (ok) return show();
      main.innerHTML = `<div class="empty">${Art.mascot("curious")}<h2>音樂教室沒有打開</h2><p>可能是網路斷了，等一下再試一次</p><div class="actions center"><button type="button" class="button" id="music-again">再試一次</button><a class="button secondary" href="#student">回課程</a></div></div>`;
      button("music-again", () => render());
    });
  }
  // 學校教材（js/bag.js；其他的檔在 js/bag/，走進來才載入。課文、題目在家長自己放進來的教材包，不在網站裡）
  function bagPage(sub) {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const deps = {
      ...palDeps(st),
      name: st.name,
      grade: kidGrade(st.id, "unit") || 0,
      talk: (t, o) => (L.Read && L.Read.talk ? L.Read.talk(t, { rate: L.Read.pref().slow ? 0.68 : 0.95, ...o }) : Promise.resolve(false)),
      cheer: () => L.Joy && L.Joy.confetti && L.Joy.confetti(),
      // 今天第一次做完一樣：蓋一個「課程」的章（和音樂教室一樣，不另外開新的章）
      stamp: () => {
        const got = mutate((s) => (L.Profiles.markActive(s, st.id), L.Stamps ? L.Stamps.award(s, st.id, "course", new Date()) : null));
        if (got) stampMoment(got);
      },
    };
    const show = () => L.BagUI.page(main, deps, sub);
    if (L.Bag.ready()) return show();
    const path = L.Router.current();
    main.innerHTML = `<section class="bg bg-wait" aria-busy="true"><p role="status">正在拿書包</p></section>`;
    L.Bag.load().then((ok) => {
      if (L.Router.current() !== path) return;
      if (ok) return show();
      main.innerHTML = `<div class="empty">${Art.mascot("curious")}<h2>學校教材沒有打開</h2><p>可能是網路斷了，等一下再試一次</p><div class="actions center"><button type="button" class="button" id="bag-again">再試一次</button><a class="button secondary" href="#student">回課程</a></div></div>`;
      button("bag-again", () => render());
    });
  }
  // 這個孩子在用的教材：同年級的、或以前打開過的。最快要考試的排前面
  function bagsOf(st, now = new Date()) {
    if (!L.Bag) return [];
    const g = kidGrade(st.id, "unit") || 0;
    return L.Bag.packs()
      .map((m) => ({ m, left: L.Bag.daysLeft(state, st.id, m.id, now), used: Boolean(L.Bag.of(state, st.id, m.id).n) }))
      .filter((x) => x.used || x.m.grade === g || (!g && !L.Profiles.isAdult(st)))
      .sort((a, b) => (a.left === null || a.left < 0 ? 999 : a.left) - (b.left === null || b.left < 0 ? 999 : b.left) || Number(b.used) - Number(a.used));
  }
  const BAG_TASK = { r: "讀課文", c: "寫生字", w: "詞語", f: "看重點", q: "測一測" };
  // 「今天」頁：寫了考試日期的教材放進今天的計畫；還沒寫的放在捷徑
  function bagToday(st, now, late) {
    const x = bagsOf(st, now)[0];
    if (!x) return {};
    const { m, left } = x,
      p = L.Bag.plan(state, st.id, m, now),
      name = L.Bag.nameOf(m),
      say = (t) => { if (t === "w") return "訂正錯題"; if (t === "e") return "寫一張模擬考"; const l = m.lessons.find((y) => y.id === t.slice(0, -1)); return `${BAG_TASK[t.slice(-1)]}「${l ? l.t : ""}」`; };
    const href = `#bag/${encodeURIComponent(m.id)}`;
    if (left === null || left < 0) return { short: { href, icon: "book", tone: "sky", title: name, detail: p.rest.length ? `接著${say(p.rest[0])}` : "今天的功課都做完了" } };
    const when = left === 0 ? "就是今天" : `還有 ${left} 天`;
    if (!p.rest.length) return { left, step: { state: "done", html: (mark) => `<a class="t-card t-bag is-done" href="${href}"><div class="t-body"><p class="t-label">${mark}${icon("book")}學校教材</p><h3>聯絡簿的 ${p.done.length} 樣功課都做完了</h3><p class="t-sub">${E(name)}，${when}</p></div>${Art.stamp("完成")}</a>` } };
    return { left, step: { state: late && left > 1 ? "later" : "now", html: (mark, cls) => `<article class="t-card t-bag is-${cls}${left <= 3 ? " is-soon" : ""}"><p class="t-label">${mark}${icon("book")}學校教材</p><h2>${ph(`${E(name)}，${when}`)}</h2><p class="t-sub">${late && left > 1 ? "今天先休息，明天再做聯絡簿上的功課" : `今天${p.done.length ? "還有" : ""} ${p.rest.length} 樣：${E(p.rest.slice(0, 3).map(say).join("、"))}`}</p><div class="actions"><a class="button${cls === "now" ? " big" : " secondary"}" href="${href}">打開聯絡簿 ${icon("arrow")}</a></div></article>` } };
  }
  const isLate = (st, hour = new Date().getHours()) => !L.Profiles.isAdult(st) && (hour >= 21 || hour < 5);
  // 課程頁最上面：一棟切開來的學校（js/school-ui.js），五間房間就是五個地方，畫的是孩子自己的紀錄。
  // 大人的名下也要看得到：家長會先用自己的帳號看過，再讓孩子用（「今天」的建議只給孩子）
  function roomsHTML(st) {
    if (!L.Units || !L.UnitsUI || !L.SchoolUI) return "";
    const g0 = kidGrade(st.id, "unit"),
      n = g0 || 3,
      now = new Date();
    const next = g0 ? L.Units.next(state, st.id, g0, now) : null;
    const w = L.Write ? Object.keys(L.Write.of(state, st.id).c).length : 0;
    const today = g0 && L.Write && L.WriteUI ? L.Write.today(state, st.id, now, 6, kidGrade(st.id, "write")) : null;
    const rec = L.Stories ? L.Stories.record(state, st.id).b : {};
    const read = L.Stories ? L.Stories.done(state, st.id).map((id) => L.Stories.get(id)) : [],
      lore = read.filter((s) => s.w).length,
      tales = read.length - lore;
    const field = L.FieldUI && L.FieldUI.page ? L.Field.today(state, st.id, storyDeps(st).grade, now)[0] : null;
    const pages = L.Field ? L.Field.list(state, st.id).length : 0;
    const town = L.TownUI && L.TownUI.scene ? L.TownUI.scene(townDeps(st)) : null;
    return L.SchoolUI.html({
      E,
      now,
      table: L.Units.timetable(n).map((day) => day.map((x) => (x.kind === "unit" ? L.Units.get(x.id).s : x.kind))),
      line: next ? `接下來「${next.t}」` : g0 ? `${GRADE_NAME[g0]}的單元都讀過了` : "一到六年級的國語、英語、生活、自然、社會",
      word: today && today.chars.length ? today.chars[0] : "永",
      wrote: w ? `寫過 ${w} 個字` : "注音和國字，照著筆順寫",
      books: L.Stories ? L.Stories.all.map((s) => (rec[s.id] ? s.c.bg : "")) : [],
      book: L.StoryUI && L.StoryUI.card ? L.StoryUI.mini(L.StoryUI.card(storyDeps(st), true).next) : "",
      read: lore ? `${tales ? `讀過 ${tales} 本，` : ""}世說新語 ${lore} 則` : tales ? `讀過 ${tales} 本，每本有兩個結局` : L.Stories && L.Stories.old.length ? `${L.Stories.all.length} 本立體書，${L.Stories.old.length} 則世說新語` : "",
      town: town && town.art,
      built: town && town.n ? `蓋好 ${town.n} 樣東西` : "每讀完一個單元，多一樣東西",
      pic: field && field.pic,
      pages: field ? (pages ? `觀察本有 ${pages} 頁` : "放下平板，去看、去摸、去問") : "",
      ...musicRoomData(st),
      ...bagRoomData(st, now),
    });
  }
  // 音樂教室的門口：學到一半的是哪一首、會了幾首、紙捲上的洞打到哪裡（js/music.js 的小抄，不用載入整份歌）
  function musicRoomData(st) {
    if (!L.Music) return {};
    const can = L.Music.look(state, st.id).can.length,
      half = L.Music.half(state, st.id),
      got = half ? half.got : can ? 1 : 0;
    return { tune: L.Music.DOOR.map(([a, b]) => [a, b, got > a]), can, played: half ? `接著練「${half.n}」` : can ? `會彈 ${can} 首了` : "鋼琴、空靈鼓，自己彈彈看" };
  }
  // 學校教材的門口：掛著書包的置物櫃，桌上立著這學期的課本，牆上的日曆數著還有幾天考試
  function bagRoomData(st, now) {
    if (!L.Bag) return {};
    const all = L.Bag.packs(), x = bagsOf(st, now)[0] || null;
    const line = !all.length ? "把學校的課本放進來" : !x ? `${all.length} 包教材` : x.left !== null && x.left >= 0 ? `${L.Bag.nameOf(x.m)}，${x.left ? `還有 ${x.left} 天` : "就是今天"}` : L.Bag.nameOf(x.m);
    return { bag: { packs: all.map((m) => ({ t: m.title, tone: m.tone })), left: x && x.left !== null && x.left >= 0 ? x.left : null, line, first: Boolean(x) } };
  }
  // 這一頁是不是給一、二年級看的（決定要不要先標注音）
  function youngPage() {
    const p = L.Router.current();
    const book = L.Stories && p.startsWith("story/") ? L.Stories.get(p.slice(6)) : null;
    if (book) return book.g <= 2;
    if (/^math\/shop\/[12]$/.test(p)) return true;
    if (!L.Units || !/^(unit|town|story|field)(\/|$)/.test(p)) return false;
    const u = L.Units.get(p.slice(5));
    if (u && !p.startsWith("town")) return u.g <= 2;
    const st = currentStudent();
    return Boolean(st) && [1, 2].includes(kidGrade(st.id, "unit") || (p.startsWith("town") ? 0 : 1));
  }
  function unitPage(id) {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const deps = {
      icon,
      E,
      sid: st.id,
      state: () => state,
      mutate,
      notice,
      go: (h) => L.Router.go(h),
      talk: (text) => (L.Read ? L.Read.talk(text) : speakPromise(text, "zh", 0.9)),
      grade: kidGrade(st.id, "unit") || 1,
      // 功課表上的數學課：數學實驗室同一個年級的單元
      math: (n) => mathData().units.filter((u) => u.grade === n && u.quiz).map((u) => ({ id: u.id, title: u.title, best: mathBest(st.id, u) })),
      stamp: () => {
        const got = mutate((s) => (L.Profiles.markActive(s, st.id), L.Stamps ? L.Stamps.award(s, st.id, "unit", new Date()) : null));
        if (got) setTimeout(() => stampMoment(got), 350);
      },
      onEnter: () => L.Read && L.Read.refresh && L.Read.refresh(),
      plot: (x) => (L.TownUI && L.TownUI.plot ? L.TownUI.plot(townDeps(st), x) : ""),
      // 今天的路：讀完單元以後，走到哪一站、下一步是什麼
      road: () => {
        const p = todayPlan(st);
        return L.Profiles.isAdult(st) || !p.stops.length ? null : { html: todayRoadHTML(p, Math.max(0, p.at - 1)), next: todayNextHTML(p, { home: false }), done: p.done, bind: () => bindToday(main) };
      },
    };
    if (!id) L.UnitsUI.hub(main, deps);
    else if (id === "daily") L.UnitsUI.daily(main, deps);
    else L.UnitsUI.unit(main, deps, id);
  }
  // ---------- 說說的小鎮（js/town.js、js/town-ui.js） ----------
  function townDeps(st) {
    const say = (lang) => (text) => (L.Read && L.Read.talk ? L.Read.talk(text, lang === "en" ? { lang: "en", rate: 0.82 } : { rate: 0.95 }) : Promise.resolve(false));
    return {
      icon,
      E,
      sid: st.id,
      name: st.name,
      grade: kidGrade(st.id, "unit") || 0, // 0：還沒選過年級，說說會問
      tot: totOn(st),
      state: () => state,
      mutate,
      notice,
      go: (h) => L.Router.go(h),
      zh: say("zh"),
      en: say("en"),
      quiet: () => L.Read && L.Read.stop && L.Read.stop(),
    };
  }
  function townPage(id) {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    if (id === "sky" && L.TownSky && L.TownSky.can()) return void L.TownSky.page(main, townDeps(st), L.TownSky.from);
    L.TownUI.page(main, townDeps(st), id === "sky" ? "" : id);
  }
  // ---------- 紙夥伴（js/pal.js、js/pal-ui.js）：一張色紙，學會越多就多摺幾摺 ----------
  const palDeps = (st) => ({
    icon,
    E,
    sid: st.id,
    tot: totOn(st),
    adult: L.Profiles.isAdult(st),
    solid: () => Boolean(L.Look && L.Look.get(st.id) === "3d"),
    state: () => state,
    mutate,
    notice,
    go: (h) => L.Router.go(h),
    zh: (text) => (L.Read && L.Read.talk ? L.Read.talk(text, { rate: 0.95 }) : Promise.resolve(false)),
    quiet: () => L.Read && L.Read.stop && L.Read.stop(),
  });
  if (L.PalUI && L.PalUI.setup) L.PalUI.setup(() => { const st = currentStudent(); return st && L.Pal ? palDeps(st) : null; });
  function palPage() {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    L.PalUI.page(main, palDeps(st));
  }
  // ---------- 立體故事書（js/stories*.js、js/story-ui.js；立體的畫面在 js/world3d.js） ----------
  function storyDeps(st) {
    return {
      icon,
      E,
      sid: st.id,
      name: st.name,
      grade: kidGrade(st.id, "unit") || 0,
      tot: totOn(st),
      state: () => state,
      mutate,
      notice,
      go: (h) => L.Router.go(h),
      zh: (text, o = {}) => (L.Read && L.Read.talk ? L.Read.talk(text, { rate: L.Read.pref().slow ? 0.68 : o.rate || 0.92 }) : Promise.resolve(false)),
      quiet: () => L.Read && L.Read.stop && L.Read.stop(),
      // 故事讀到最後一頁：記下來，今天的第一本蓋一個章。章蓋在「讀完了」的畫面上，不另外跳出來
      finish: (id, way, sec = 0) => {
        const r = mutate((s) => {
          L.Profiles.markActive(s, st.id);
          if (totOn(st) && L.Tots) L.Tots.finish(s, st.id, "see/story-" + id, { sec }, new Date()); // 大圖版的週報也算
          return L.Stories.finish(s, st.id, id, way, new Date());
        });
        const got = mutate((s) => (L.Stamps ? L.Stamps.award(s, st.id, "story", new Date()) : null));
        const wear = got ? newWear(got) : [];
        return { ...r, stamp: got ? `<span class="sm-stamp ds-story">${icon(STAMP_ICON.story)}<b>${E(got.label)}</b></span>${wear.length ? `<small>說說有新衣服了：${wear.map((x) => E(x.name)).join("、")}</small>` : ""}` : "" };
      },
      score: (id, n) => mutate((s) => L.Stories.grade(s, st.id, id, n)),
    };
  }
  function storyPage(id) {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const roll = /^shishuo(?:\/(\d{1,2}))?$/.exec(id || ""); // 世說新語的書架，後面可以接第幾卷
    if (id && L.Stories.get(id)) L.StoryUI.read(main, storyDeps(st), id);
    else if (roll) L.StoryUI.oldShelf(main, storyDeps(st), Number(roll[1] || 0));
    else L.StoryUI.shelf(main, storyDeps(st));
  }
  // ---------- 出門任務和觀察本（js/field.js、js/field-ui.js） ----------
  function fieldPage(id) {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const deps = {
      ...storyDeps(st),
      download,
      stamp: () => {
        const got = mutate((s) => (L.Profiles.markActive(s, st.id), L.Stamps ? L.Stamps.award(s, st.id, "field", new Date()) : null));
        return got ? `<span class="sm-stamp ds-field">${icon(STAMP_ICON.field)}<b>${E(got.label)}</b></span>` : "";
      },
    };
    if (id === "book") L.FieldUI.book(main, deps).catch((e) => notice(e.message, true));
    else if (id && L.Field.get(id)) L.FieldUI.mission(main, deps, id);
    else L.FieldUI.page(main, deps);
  }
  // 「今天」頁的捷徑長什麼樣：圖和顏色照要去的那一頁
  const TICKETS = [
    ["#listen", "headphone", "#a9d0e4"],
    ["#brain", "puzzle-piece", "#cfb9dc"],
    ["#say", "studio-microphone", "#f4b196"],
    ["#exam", "alarm-clock", "#f4b196"],
    ["#unit/daily", "magnifying-glass-tilted-left", "#cfe3b4"],
    ["#unit", "school", "#cfe3b4"],
    ["#write", "pencil", "#efb9c4"],
    ["#bag", "backpack", "#a9d0e4"],
  ];
  // 計畫裡每一站的圖（單字是一疊字卡，國小教室是小鎮上等著蓋的那樣東西）
  const STEP_PIC = { "t-exam": "alarm-clock", "t-daily": "pencil", "t-continue": "open-book", "t-start": "closed-book", "t-tomorrow": "open-book", "t-bag": "backpack" };
  const ticketLook = (href) => (TICKETS.find(([h]) => href.startsWith(h)) || ["", "speech-balloon", "#a9d3b4"]).slice(1);
  // 「今天」頁的兩張卡：一本還沒讀完的故事、一個放下平板的任務（孩子才有）
  function pairCards(st) {
    if (!L.StoryUI || !L.StoryUI.card || !L.FieldUI || L.Profiles.isAdult(st)) return [];
    const deps = storyDeps(st),
      { next, seen } = L.StoryUI.card(deps, true),
      x = L.Field.today(state, st.id, deps.grade, new Date())[0];
    return [
      `<a class="td-story" href="#story/${next.id}" style="--bg:${L.StoryUI.tint(next)}"><span class="td-text"><small>${next.w ? "世說新語" : seen ? "還有一個結局沒看過" : "立體故事書"}</small><b>${E(next.t)}</b><span>${E(next.by)}</span></span>${L.StoryUI.mini(next)}</a>`,
      x ? `<a class="td-field is-${x.at}" href="#field/${x.id}"><span class="td-text"><small>放下平板的任務，${L.Field.AT[x.at]}</small><b>${E(x.t)}</b><span>${E(x.go[0])}</span></span>${L.KidPics.svg(x.pic, { ink: 1.5 })}</a>` : "",
    ].filter(Boolean);
  }
  // ---------- 大圖版（js/tots.js、js/tots-ui.js）：還不識字的孩子 ----------
  function totPage(path) {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const talk = (lang) => (text, o = {}) => (L.Read && L.Read.talk ? L.Read.talk(text, lang === "en" ? { lang: "en", rate: o.slow ? 0.55 : 0.8 } : { rate: 0.95 }) : Promise.resolve(false));
    const films = L.Film
      ? Object.entries(L.TotsData.FILMS)
          .filter(([id]) => L.Film.films[id])
          .map(([id, pic]) => ({ href: `film/${id}`, title: L.Film.films[id].title, pic }))
      : [];
    L.TotsUI.page(
      main,
      {
        icon,
        E,
        sid: st.id,
        name: st.name,
        state: () => state,
        mutate,
        notice,
        go: (h) => L.Router.go(h),
        zh: talk("zh"),
        en: talk("en"),
        quiet: () => L.Read && L.Read.stop && L.Read.stop(),
        art: (id) => L.Brain.art(id),
        films: () => films,
        // 出去找一找：拍好一張，蓋今天的章
        outing: () => {
          const got = mutate((s) => (L.Profiles.markActive(s, st.id), L.Stamps ? L.Stamps.award(s, st.id, "field", new Date()) : null));
          return got ? `<span class="sm-stamp ds-field">${icon(STAMP_ICON.field)}<b>${E(got.label)}</b></span>` : "";
        },
        town: (from) => L.TotsUI.open(from, "town"),
        pal: () => (L.PalUI && L.PalUI.door ? L.PalUI.door(palDeps(st)) : ""),
        brain: (root, type, lv, tot) => brainStart(root, st, type, lv, { back: "#tot/think", auto: true, tot }),
        // 聽完一輪、寫完一個：今天還沒有這種章就蓋一個。印章直接蓋在「做完了」的畫面上（不跳出一張都是字的卡片）
        stamp: (area) => {
          const type = { hear: "hear", write: "write" }[area];
          const got = mutate((s) => (L.Profiles.markActive(s, st.id), type && L.Stamps ? L.Stamps.award(s, st.id, type, new Date()) : null));
          if (!got) return null;
          // 集到新衣服：直接幫說說穿上
          const wear = newWear(got);
          if (wear.length) {
            mutate((s) => wear.forEach((x) => L.Stamps.setWear(s, st.id, x.id, true)));
            Art.setWear(currentWear());
          }
          return {
            html: `<span class="sm-stamp ds-${type}">${icon(STAMP_ICON[type])}<b>${E(got.label)}</b></span>`,
            say: got.reached ? `集滿 ${got.goal.n} 個章了！快去告訴爸爸媽媽。` : `今天的${L.Stamps.NAME[type]}，蓋一個章！${wear.length ? `說說有${wear[wear.length - 1].name}了。` : ""}`,
          };
        },
      },
      path,
    );
  }
  // ---------- 寫字練習（js/write.js、js/write-ui.js） ----------
  function writePage(id) {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const deps = {
      icon,
      E,
      sid: st.id,
      state: () => state,
      mutate,
      notice,
      go: (h) => L.Router.go(h),
      talk: (text) => (L.Read ? L.Read.talk(text) : speakPromise(text, "zh", 0.9)),
      grade: kidGrade(st.id, "write") || 1,
      tab: id === "mine" ? "mine" : "",
      // 寫完一輪，今天還沒有「寫字」的章就蓋一個
      stamp: () => {
        const got = mutate((s) => (L.Profiles.markActive(s, st.id), L.Stamps ? L.Stamps.award(s, st.id, "write", new Date()) : null));
        if (got) setTimeout(() => stampMoment(got), 350);
      },
    };
    if (!id || id === "mine") L.WriteUI.hub(main, deps);
    else L.WriteUI.play(main, deps, id);
  }
  // 數學實驗室的平面、立體（2026-12-27）：每個人自己選，記在這台裝置，跟學習紀錄沒有關係。
  // 沒選過就是立體（和名字選單裡的「平面、立體」分開記：那個管的是按鈕和說說）。畫不出來的裝置一律平面
  const MATH_LOOK = L.Storage.KEY + ":look-math:";
  let mathFlat = false; // 這台裝置畫不出來
  const mathCan = () => !mathFlat && Boolean(L.MathRoomUI && L.MathRoomUI.can());
  function mathLook(st = currentStudent()) {
    if (!st || !mathCan()) return "flat";
    const v = deviceGet(MATH_LOOK + st.id);
    return v === "flat" ? "flat" : "3d";
  }
  L.MathLook = () => mathLook(); // 實驗桌（js/lab-bench.js）在框框裡問的
  const mathLookHTML = (v) => (mathCan() ? `<div class="ml-look" role="group" aria-label="數學實驗室的畫面">${[["flat", "平面"], ["3d", "立體"]].map(([k, name]) => `<button type="button" data-math-look="${k}" aria-pressed="${v === k}">${name}</button>`).join("")}</div>` : "");
  function bindMathLook(box, done) {
    box.querySelectorAll("[data-math-look]").forEach((b) => {
      b.onclick = () => {
        const st = currentStudent(), v = b.dataset.mathLook;
        if (!st || v === mathLook(st)) return;
        deviceSet(MATH_LOOK + st.id, v);
        box.querySelectorAll("[data-math-look]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.mathLook === v)));
        if (L.Sfx) L.Sfx.play("pick");
        done(v);
      };
    });
  }
  let mathRoom = null; // 現在開著的教室
  // 實驗的照片：和裡面的實驗桌同一套畫法拍的。一個年級拼成一大張（js/lab3d/pics/g1–g6.webp），這裡只露出其中一格
  const mathPhoto = (u) => {
    const P = L.MathRoomData.pics,
      list = (P && P["g" + u.grade]) || [],
      i = list.indexOf(u.id);
    if (i < 0) return `<span class="ml-shot"></span>`;
    const rows = Math.ceil(list.length / P.cols),
      at = (n, all) => (all > 1 ? (n / (all - 1)) * 100 : 0).toFixed(3) + "%";
    return `<span class="ml-shot" style="background-image:url(js/lab3d/pics/g${Number(u.grade)}.webp);background-size:${P.cols * 100}% ${rows * 100}%;background-position:${at(i % P.cols, P.cols)} ${at(Math.floor(i / P.cols), rows)}"></span>`;
  };
  function mathHub() {
    closeMath();
    updateStudentChip();
    if (mathRoom) mathRoom.stop();
    mathRoom = null;
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const d = mathData();
    const grades = [...new Set(d.units.map((u) => u.grade))].sort((a, b) => a - b);
    const prefs = mathPrefs(st.id);
    const last = typeof prefs.unit === "string" ? mathUnit(prefs.unit) : null;
    const solid = mathLook(st) === "3d";
    // 直接打開 index.html（file://）時，瀏覽器不讓網頁載入模組，大部分的實驗動不了
    const warn =
      L.PWA && L.PWA.installState() === "file"
        ? `<p class="ml-warn">${icon("warning")}<span>現在是直接打開 index.html，大部分的實驗動不了。請雙擊 start.command 打開，或用安裝好的 App。</span></p>`
        : "";
    const again = last
      ? `<a class="ml-last" href="#math/${E(last.id)}"><span class="ml-last-art f-${L.MathArt.field(last.id)}" aria-hidden="true">${solid ? mathPhoto(last) : L.MathArt.art(last)}</span><span><small>接著上次的</small><b>${E(last.title)}</b></span></a>`
      : "";
    const tools = mathLookHTML(solid ? "3d" : "flat");
    const start = grades.includes(prefs.grade) ? prefs.grade : kidGrade(st.id, "math");
    const pick = (g, first) => {
      if (!first) mathRemember(st.id, { grade: g });
      main.querySelector("#ml-units").innerHTML = mathUnitsHTML(g, last, st.id, solid);
    };
    const units = `${warn}<section class="ml-units" id="ml-units" aria-live="off"></section>`;
    // 還沒選年級：手機和直的平板先給看六張，一個年級一張
    const six = grades.map((g, i) => {
      const list = d.units.filter((u) => u.grade === g);
      return (solid && list.find((u) => u.id === ["g1-money", "clock", "g3-weight", "g4-cube", "g5-capacity", "g6-pie"][i])) || list[[1, 2, 4, 3, 5, 6][i % 6] % list.length];
    });
    if (solid) {
      const first = `<section class="ml-units ml-first" aria-label="先看看裡面有什麼"><ul class="ml-grid">${six.map((u) => `<li class="ml-plate f-${L.MathArt.field(u.id)}"><a class="ml-open-link" href="#math/${E(u.id)}"><span class="ml-art" aria-hidden="true">${mathPhoto(u)}</span><h3>${E(u.title)}</h3></a><p class="ml-tag">${GRADE_NAME[u.grade]}</p></li>`).join("")}</ul></section>`;
      main.innerHTML = `<div class="ml-hub is-solid">${L.MathRoomUI.html({ E, icon, last: again, tools })}${units}${first}</div>`;
      mathRoom = L.MathRoomUI.open(main.querySelector(".ml-hero"), {
        E,
        start,
        pick,
        unit: mathUnit,
        href: (u) => `#math/${u.id}`,
        open: (href, from) => {
          mathFrom = from;
          L.Router.go(href.slice(1));
        },
        // 畫不出來（顯示卡不行、圖下載不到）：換回平面的，不留一塊黑的
        lost: () => {
          mathFlat = true;
          if (L.Router.current() === "math") mathHub();
        },
      });
    } else {
      // 量角器上面放那六張實驗的圖
      const peek = `<ul class="ml-peek" aria-label="先看看裡面有什麼">${six.map((u, i) => { return `<li style="--r:${[-2, 1.4, -1, 2, -1.6, 1.2][i % 6]}deg"><a href="#math/${E(u.id)}"><span class="ml-peek-art f-${L.MathArt.field(u.id)}" aria-hidden="true">${L.MathArt.art(u)}</span><b>${E(u.title)}</b></a></li>`; }).join("")}</ul>`;
      main.innerHTML = `<div class="ml-hub"><header class="ml-hero">${tools}<div class="ml-hero-in"><div class="ml-hero-text"><h1><span>數學</span><span>實驗室</span></h1><p class="ml-lead">轉一轉、倒一倒、剪一剪，自己找出答案。</p>${again}</div>${peek}${mathDialHTML(grades)}</div></header>${units}</div>`;
      mathDial(main.querySelector(".ml-dial"), grades, start, pick);
    }
    bindMathLook(main.querySelector(".ml-hero"), () => mathHub());
  }
  // 選年級的量角器：年級平均排在半圓上，拖指針、點年級、或用左右鍵都可以。中間唸出角度，和它是銳角、直角還是鈍角。
  function mathDialHTML(grades) {
    const step = 180 / grades.length;
    const at = (deg, r) => [320 - r * Math.cos((deg * Math.PI) / 180), 316 - r * Math.sin((deg * Math.PI) / 180)];
    const f = (p) => p.map((v) => v.toFixed(1)).join(" ");
    let ticks = "";
    for (let a = 0; a <= 180; a += 2) ticks += `M${f(at(a, 296))}L${f(at(a, a % 10 ? 286 : a % 30 ? 278 : 268))}`;
    const nums = [30, 60, 90, 120, 150].map((a) => { const [x, y] = at(a, 252); return `<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}">${a}</text>`; }).join("");
    const btns = grades.map((g, i) => { const [x, y] = at(step * (i + 0.5), 192); return `<button type="button" role="radio" class="ml-grade" data-grade="${g}" aria-checked="false" tabindex="-1" aria-label="${GRADE_NAME[g]}" style="left:${(x / 6.4).toFixed(2)}%;top:${(y / 3.4).toFixed(2)}%">${GRADE_NAME[g][0]}</button>`; }).join("");
    return `<div class="ml-dial" role="radiogroup" aria-label="選年級"><svg viewBox="0 0 640 340" aria-hidden="true"><path class="ml-dial-body" d="M18 316A302 302 0 0 1 622 316V328A8 8 0 0 1 614 336H26A8 8 0 0 1 18 328Z"/><path class="ml-dial-sweep"/><path class="ml-dial-ticks" d="${ticks}M24 316H616"/><g class="ml-dial-nums">${nums}</g><g class="ml-arm"><path d="M320 316H34"/><circle class="ml-hit" cx="50" cy="316" r="44"/><circle class="ml-knob" cx="34" cy="316" r="17"/></g><circle class="ml-pin" cx="320" cy="316" r="9"/></svg>${btns}<p class="ml-read" aria-live="polite"></p></div>`;
  }
  function mathDial(el, grades, start, pick) {
    const step = 180 / grades.length;
    const arm = el.querySelector(".ml-arm"), sweep = el.querySelector(".ml-dial-sweep"), read = el.querySelector(".ml-read"), svg = el.querySelector("svg");
    const btns = Array.from(el.querySelectorAll(".ml-grade"));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let deg = 0, grade = 0, raf = 0;
    const near = (a) => grades[Math.max(0, Math.min(grades.length - 1, Math.floor(a / step)))];
    const draw = (a) => {
      deg = a;
      arm.setAttribute("transform", `rotate(${a.toFixed(2)} 320 316)`);
      const t = (a * Math.PI) / 180;
      sweep.setAttribute("d", `M320 316H60A260 260 0 0 1 ${(320 - 260 * Math.cos(t)).toFixed(1)} ${(316 - 260 * Math.sin(t)).toFixed(1)}Z`);
    };
    const say = (a, g) => {
      const n = Math.round(a);
      read.innerHTML = g ? `<b>${n}°</b><span>${n === 0 ? "" : n < 90 ? "銳角" : n === 90 ? "直角" : n < 180 ? "鈍角" : "平角"}</span>` : `<span>把指針轉到你的年級</span>`;
    };
    const mark = (g) => btns.forEach((b, i) => { const on = Number(b.dataset.grade) === g; b.setAttribute("aria-checked", String(on)); b.tabIndex = on || (!g && i === 0) ? 0 : -1; });
    // 指針轉過去：稍微超過一點再停住
    const turn = (to) => {
      cancelAnimationFrame(raf);
      if (still) return draw(to);
      const from = deg, t0 = performance.now();
      const run = (now) => {
        if (!el.isConnected) return;
        const t = Math.max(0, Math.min(1, (now - t0) / 620)), u = t - 1;
        draw(Math.max(0, Math.min(180, from + (to - from) * (1 + 2.1 * u * u * u + 1.1 * u * u))));
        if (t < 1) raf = requestAnimationFrame(run);
      };
      raf = requestAnimationFrame(run);
    };
    const set = (g, first) => {
      const to = step * (grades.indexOf(g) + 0.5);
      turn(to);
      say(to, g);
      mark(g);
      if (g !== grade) pick(g, first);
      grade = g;
    };
    btns.forEach((b) => (b.onclick = () => set(Number(b.dataset.grade))));
    el.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const i = grade ? (grades.indexOf(grade) + d + grades.length) % grades.length : 0;
      set(grades[i]);
      btns[i].focus();
    });
    const angle = (e) => {
      const r = svg.getBoundingClientRect(), k = 640 / r.width;
      const x = (e.clientX - r.left) * k - 320, y = 316 - (e.clientY - r.top) * k;
      return y <= 0 ? (x < 0 ? 0 : 180) : 180 - (Math.atan2(y, x) * 180) / Math.PI;
    };
    arm.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      arm.setPointerCapture(e.pointerId);
      el.classList.add("is-drag");
    });
    arm.addEventListener("pointermove", (e) => {
      if (!el.classList.contains("is-drag")) return;
      const a = angle(e);
      draw(a);
      say(a, near(a));
      mark(near(a));
    });
    const drop = () => {
      if (!el.classList.contains("is-drag")) return;
      el.classList.remove("is-drag");
      set(near(deg));
    };
    arm.addEventListener("pointerup", drop);
    arm.addEventListener("pointercancel", drop);
    draw(0);
    say(0, 0);
    mark(0);
    if (start) set(start, true);
  }
  // 小挑戰最好的一次：一題一個圓點，答對的塗滿
  const mathBest = (sid, u) => (sid && u.quiz && L.MathLab ? L.MathLab.bestOf(state, sid, u.id) : null);
  const mathDots = (b, label = "最好") =>
    `<span class="ml-dots" role="img" aria-label="${label} ${b.r} / ${b.n} 題">${Array.from({ length: b.n }, (_, i) => `<i${i < b.r ? ' class="on"' : ""} style="--i:${i}"></i>`).join("")}</span>`;
  function mathUnitsHTML(g, last, sid, solid) {
    const d = mathData(), A = L.MathArt;
    const units = d.units.filter((u) => u.grade === g);
    const terms = [...new Set(units.map((u) => u.term))].sort();
    const plates = (list) => {
      const size = A.rows(list.length).flatMap((n) => Array(n).fill(n));
      return `<ul class="ml-grid">${list
        .map((u, i) => {
          const href = `#math/${E(u.id)}`;
          const best = mathBest(sid, u);
          return `<li class="ml-plate per-${size[i]} f-${A.field(u.id)}"><a class="ml-open-link" href="${href}"><span class="ml-art" aria-hidden="true">${solid ? mathPhoto(u) : A.art(u)}</span><h3>${E(u.title)}</h3></a><p class="ml-desc">${E(u.desc).replace(/\n/g, "")}</p>${u.quiz ? `<a class="ml-quiz" href="${href}/quiz"><span>${E(u.quizLabel)}</span>${best ? mathDots(best) : ""}</a>` : ""}${u.tag ? `<p class="ml-tag">${E(u.tag.replace(/\s*·\s*/, "　"))}</p>` : ""}</li>`;
        })
        .join("")}</ul>`;
    };
    // 上下學期都有單元時才分開放
    const body =
      terms.length > 1
        ? terms.map((t) => `<h3 class="ml-term">${t === 1 ? "上學期" : "下學期"}</h3>${plates(units.filter((u) => u.term === t))}`).join("")
        : plates(units);
    const fields = Object.keys(A.FIELDS).filter((f) => units.some((u) => A.field(u.id) === f));
    const shop = L.ShopWorkUI && sid ? L.ShopWorkUI.door(g, L.MathLab ? L.MathLab.bestOf(state, sid, L.ShopWork.unit(g)) : null) : "";
    return `${shop}<header class="ml-units-head"><h2>${GRADE_NAME[g]}，${units.length} 個實驗</h2><ul class="ml-key" aria-label="顏色代表的領域">${fields.map((f) => `<li class="f-${f}">${A.FIELDS[f]}</li>`).join("")}</ul></header>${body}`;
  }
  // ---------- 今天你當店長（js/shop-work.js、js/shop-work-ui.js）：便利店裡的數學和看標示，一到六年級各一套 ----------
  // 成績記在數學實驗室的紀錄裡（單元代號 shop-g1…shop-g6：五件事裡第一次就做對幾件），家長週報、小鎮的火車都看得到
  function shopWorkPage(rest) {
    closeMath();
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    const W = L.ShopWork,
      grade = Number(rest.split("/")[1]);
    if (!W || !L.ShopWorkUI) return void L.Router.go("math");
    if (!(Number.isInteger(grade) && grade >= 1 && grade <= 6)) {
      history.replaceState(history.state, "", `#math/shop/${kidGrade(st.id, "math") || 1}`);
      return shopWorkPage(L.Router.current().slice(5));
    }
    mathRemember(st.id, { grade });
    const unit = W.unit(grade);
    L.ShopWorkUI.open(main, {
      grade,
      icon,
      name: st.name,
      best: L.MathLab.bestOf(state, st.id, unit),
      turn: L.MathLab.tries(state, st.id, unit),
      auto: () => grade <= 2 || Boolean(L.Read && L.Read.pref && L.Read.pref().auto),
      say: (t) => (L.Read ? L.Read.talk(t, { rate: 0.95 }) : Promise.resolve()),
      quiet: () => L.Read && L.Read.stop && L.Read.stop(),
      save: (right, total) => {
        try {
          return mutate((s) => {
            const x = L.MathLab.record(s, st.id, unit, right, total, new Date());
            L.Profiles.markActive(s, st.id);
            return { best: x.best, first: x.first, now: L.MathLab.bestOf(s, st.id, unit) };
          });
        } catch (e) {
          notice(`這次的成績沒有記下來：${e.message}`, true);
          return null;
        }
      },
    });
  }
  function mathUnitPage(rest) {
    if (mathRoom) mathRoom.stop(); // 進到一個實驗：門口那間教室收起來，記憶體還給裝置
    mathRoom = null;
    if (rest === "shop" || rest.startsWith("shop/")) return shopWorkPage(rest);
    const [rawId = "", mode = ""] = rest.split("/");
    let id = "";
    try {
      id = decodeURIComponent(rawId);
    } catch (_) {
      id = "";
    }
    const u = mathUnit(id);
    if (!u) {
      closeMath();
      L.Router.go("math");
      return;
    }
    const quiz = mode === "quiz" && Boolean(u.quiz);
    // 沒有小挑戰的單元、或網址後面多了別的字：改成這個單元的探索頁
    if (mode && !quiz) history.replaceState(history.state, "", "#math/" + u.id);
    const st = currentStudent();
    if (st) mathRemember(st.id, { grade: u.grade, unit: u.id });
    main.innerHTML = `<div class="ml-page"><h1 class="visually-hidden">數學實驗室：${E(u.title)}（${quiz ? E(u.quizLabel) : "動手探索"}）</h1></div>`;
    mathOpen(u, quiz);
  }
  function mathOpen(u, quiz) {
    const file = quiz ? u.quiz : u.explore;
    if (!mathLayer || !document.body.contains(mathLayer.el)) {
      const el = document.createElement("div");
      el.className = "ml-layer";
      el.innerHTML = `<header class="ml-bar"></header><iframe class="ml-frame"></iframe>`;
      document.body.append(el);
      document.body.classList.add("ml-open");
      // 從點到的那張圖展開成整個畫面
      const from = mathFrom;
      mathFrom = null;
      if (from && el.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        el.animate([{ clipPath: `inset(${from.top}px ${from.right}px ${from.bottom}px ${from.left}px round 6px)` }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" });
      const frame = el.querySelector(".ml-frame");
      mathLayer = { el, frame, file };
      frame.addEventListener("load", mathLoaded);
      mathCheck(mathLayer);
    } else if (mathLayer.file !== file) {
      mathLayer.file = file;
      const fail = mathLayer.el.querySelector(".ml-fail");
      if (fail) {
        fail.querySelector("button").click(); // 上一頁打不開：換頁時重新確認
        mathBar(u, quiz);
        return;
      }
      const url = new URL("mathlab/" + file, location.href).href;
      try {
        mathLayer.frame.contentWindow.location.replace(url); // 換頁不多一筆「上一頁」
      } catch (_) {
        mathLayer.frame.src = url;
      }
    }
    mathBar(u, quiz);
  }
  // 先確認網頁拿得到才放進框框。電腦上還開著更新前的 start.command、或網站少了檔案時，
  // 伺服器回的是「找不到」，瀏覽器會把它當成檔案下載；這裡改成告訴家長怎麼做。
  async function mathCheck(m) {
    const url = new URL("mathlab/" + m.file, location.href).href;
    if (location.protocol !== "file:") {
      let ok = false;
      try {
        const res = await fetch(url);
        ok = res.ok && /html/.test(res.headers.get("content-type") || "");
      } catch (_) {
        ok = false;
      }
      if (m !== mathLayer) return; // 等的時候已經離開了
      if (!ok) {
        const local = ["127.0.0.1", "localhost"].includes(location.hostname);
        const box = document.createElement("div");
        box.className = "ml-fail";
        box.innerHTML = `<h2>這個單元還打不開</h2><p>${local ? "App 更新過了，但電腦上還開著更新前的版本。請雙擊一次 start.command，再按「再試一次」。" : "現在拿不到這個單元的網頁。請確認有連上網路；如果 App 放在自己的網站，請重新上傳最新的 dist 資料夾。"}</p><button type="button">再試一次</button>`;
        box.querySelector("button").onclick = () => {
          box.remove();
          m.frame.hidden = false;
          mathCheck(m);
        };
        m.frame.hidden = true;
        m.frame.after(box);
        return;
      }
    }
    m.frame.src = new URL("mathlab/" + m.file, location.href).href;
  }
  function mathBar(u, quiz) {
    const bar = mathLayer.el.querySelector(".ml-bar");
    const st = currentStudent();
    const best = mathBest(st && st.id, u);
    if (L.Read && L.Read.leaveMath) L.Read.leaveMath(true); // 這一條要重畫：先把「念給我聽」拿出來
    bar.innerHTML = `<a class="ml-back" href="${TRIAL ? "#try" : "#math"}" aria-label="回到${TRIAL ? "試用清單" : "數學實驗室"}">${icon("back")}<span>${TRIAL ? "試用清單" : "數學實驗室"}</span></a><p class="ml-now"><b>${E(u.title)}</b><small><span>${E(mathWhere(u))}</span>${best ? `<span class="ml-best">${mathDots(best)}</span>` : ""}</small></p>${L.MathHelp && L.MathHelp.get(u.id) ? `<button type="button" class="ml-ask" aria-expanded="${Boolean(mathLayer.help)}">看不懂？</button>` : ""}<span class="ml-tools"></span>${mathLookHTML(mathLook())}<nav class="ml-switch" aria-label="這個單元"><a href="#math/${E(u.id)}"${quiz ? "" : ' aria-current="page"'}>動手探索</a>${u.quiz ? `<a href="#math/${E(u.id)}/quiz"${quiz ? ' aria-current="page"' : ""}>${E(u.quizLabel)}</a>` : ""}</nav>`;
    const ask = bar.querySelector(".ml-ask");
    if (ask) ask.onclick = () => mathHelp(u, !mathLayer.help);
    if (mathLayer.help && mathLayer.help !== u.id) mathHelp(u, true);
    mathLayer.el.className = `ml-layer f-${L.MathArt.field(u.id)}${mathLook() === "3d" ? " is-solid" : ""}`;
    // 換平面、立體：框框裡的題目、擺好的東西都不動，只換畫法
    bindMathLook(bar, (v) => {
      mathLayer.el.classList.toggle("is-solid", v === "3d");
      try {
        const B = mathLayer.frame.contentWindow.Bench;
        if (B) B.set(v);
      } catch (_) {
        /* 讀不到框框裡面：下次打開就是新的 */
      }
    });
    mathLayer.frame.title = `${u.title}：${quiz ? u.quizLabel : "動手探索"}`;
    if (L.Read && L.Read.place) L.Read.place(L.Router.current(), document.body.dataset.mode);
  }
  // 換個方式懂：看圖還是不懂時，用生活裡的例子、一步一步的做法和常見的錯再說一次，也可以唸出來
  function mathHelp(u, open) {
    const m = mathLayer;
    if (!m) return;
    const old = m.el.querySelector(".ml-help");
    if (old) old.remove();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    const h = open && L.MathHelp ? L.MathHelp.get(u.id) : null;
    m.help = h ? u.id : "";
    m.el.style.setProperty("--ml-top", m.el.querySelector(".ml-bar").offsetHeight + "px");
    const ask = m.el.querySelector(".ml-ask");
    if (ask) ask.setAttribute("aria-expanded", String(Boolean(h)));
    if (!h) return;
    const box = document.createElement("aside");
    box.className = "ml-help";
    box.setAttribute("aria-label", "換個方式懂");
    const voice = "speechSynthesis" in window;
    box.innerHTML = `<header><h2 tabindex="-1">換個方式懂</h2><button type="button" class="ml-help-x" aria-label="關閉">${icon("x")}</button></header><h3>生活裡的例子</h3><p>${E(h.life)}</p><h3>一步一步做</h3><ol>${h.steps.map((x) => `<li>${E(x)}</li>`).join("")}</ol><h3>小心這裡</h3><p>${E(h.care)}</p>${voice ? `<button type="button" class="ml-help-say">${icon("speaker")}<span>唸給我聽</span></button>` : ""}`;
    m.el.append(box);
    box.querySelector(".ml-help-x").onclick = () => {
      mathHelp(u, false);
      if (ask) ask.focus();
    };
    box.onkeydown = (e) => {
      if (e.key === "Escape") box.querySelector(".ml-help-x").click();
    };
    if (voice)
      box.querySelector(".ml-help-say").onclick = () => {
        const s = window.speechSynthesis;
        if (s.speaking) return s.cancel();
        const say = new SpeechSynthesisUtterance(`${h.life} 一步一步做。${h.steps.map((x, i) => `第${"一二三四五"[i]}步，${x}。`).join("")} 小心這裡。${h.care}`);
        say.lang = "zh-TW";
        say.rate = 0.9;
        const v = s.getVoices().find((x) => /^zh[-_]TW/i.test(x.lang));
        if (v) say.voice = v;
        s.speak(say);
      };
    box.querySelector("h2").focus({ preventScroll: true });
  }
  // 框框裡的網頁載入好了：藏起原網站的頁首和意見回饋。孩子在裡面點到別的單元或小挑戰，上方那一條和網址跟著換；
  // 點到不是單元的網頁（例如原網站的首頁），回到 App 的數學實驗室。
  function mathLoaded() {
    const m = mathLayer;
    if (!m) return;
    let doc = null,
      where = null;
    try {
      doc = m.frame.contentDocument;
      where = m.frame.contentWindow.location;
    } catch (_) {
      return; // 直接打開 index.html（file://）時讀不到框框裡面
    }
    if (!doc || !where || where.protocol === "about:") return;
    const fresh = Boolean(doc.head) && !doc.getElementById("ls-mathlab");
    if (fresh) {
      const style = doc.createElement("style");
      style.id = "ls-mathlab";
      style.textContent = MATH_FRAME_CSS;
      doc.head.append(style);
    }
    let file = "";
    try {
      file = mathFileOf(where);
    } catch (_) {
      file = "";
    }
    const hit = mathByFile(file);
    if (!hit) {
      L.Router.go("math");
      return;
    }
    if (fresh) m.el.querySelectorAll(":scope > :is(.ml-done, .jy-peek)").forEach((x) => x.remove()); // 換了一頁：上一組的成績收起來
    if (fresh && L.Read && L.Read.frame) L.Read.frame(doc);
    if (fresh && hit.quiz) mathWatch(doc, hit.unit);
    m.file = file;
    const want = "math/" + hit.unit.id + (hit.quiz ? "/quiz" : "");
    if (L.Router.current() === want) return;
    history.replaceState(history.state, "", "#" + want);
    const h1 = main.querySelector(".ml-page h1");
    if (h1) h1.textContent = `數學實驗室：${hit.unit.title}（${hit.quiz ? hit.unit.quizLabel : "動手探索"}）`;
    const st = currentStudent();
    if (st) mathRemember(st.id, { grade: hit.unit.grade, unit: hit.unit.id });
    mathBar(hit.unit, hit.quiz);
  }
  // 小挑戰的成績（2026-12-22）：題目卡片（#questions 底下）檢查後答對加上 correct、答錯加上 incorrect，
  // 改答案會拿掉；「再出 N 題」會換一組新的卡片。App 在外面記下每一題第一次檢查的結果，
  // 整組都有結果就記一次（之後改對的不算進去）；換一組題目是新的一次。網頁本身不改。
  function mathWatch(doc, unit) {
    const box = doc.getElementById("questions");
    const win = doc.defaultView;
    if (!box || !win || !win.MutationObserver) return;
    let set = null;
    let run = cheerRun(); // 連對幾題
    let round = 0; // 第幾組題目
    const last = new WeakMap(); // 每張卡片最後一次檢查：1 對、-1 錯
    const walked = new WeakSet(); // 用過「先想一小步」的卡片
    // 答錯、再試、用一小步想：記給家長看。存不下也沒關係，題目照做
    const jot = (list) => {
      if (!list.length || !currentStudent()) return;
      try {
        mutate((s) => list.forEach(([what, c]) => (what === "s" ? L.Pal && L.Pal.note(s, s.currentStudent, { s: 1 }) : tried(s, `math|${unit.id}|${round}|${set.cards.indexOf(c)}`, what === "ok"))));
      } catch (_) {
        /* 下一題再說 */
      }
    };
    const scan = () => {
      const cards = Array.from(box.children);
      if (!cards.length) return;
      if (!set || set.cards.length !== cards.length || set.cards.some((c, i) => c !== cards[i])) {
        set = { cards, first: new Map(), done: false };
        round++;
        run = cheerRun();
        const done = mathLayer && mathLayer.el.querySelector(":scope > .ml-done"); // 再出一組：上一組的成績收起來
        if (done) done.remove();
      }
      const hits = [],
        notes = [];
      for (const c of cards) {
        if (c.dataset.steps > 0 && !walked.has(c)) (walked.add(c), notes.push(["s", c]));
        const now = c.classList.contains("correct") ? 1 : c.classList.contains("incorrect") ? -1 : 0;
        if (now !== 1) L.Joy.wipe(c); // 改了答案：圈先擦掉
        if (!now || now === last.get(c)) continue;
        if (now === 1) hits.push({ card: c, retry: last.get(c) === -1 });
        else Object.assign(run, { n: 0, miss: true });
        if (now === -1 || last.get(c) === -1) notes.push([now === 1 ? "ok" : "no", c]);
        last.set(c, now);
      }
      jot(notes);
      if (hits.length) mathCheer(hits, run);
      for (const c of cards) {
        if (set.first.has(c)) continue;
        if (c.classList.contains("correct")) set.first.set(c, true);
        else if (c.classList.contains("incorrect")) set.first.set(c, false);
      }
      if (set.done || set.first.size < cards.length) return;
      set.done = true;
      mathSave(unit, Array.from(set.first.values()).filter(Boolean).length, cards.length, run.best);
    };
    new win.MutationObserver(scan).observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "data-steps"] });
    scan();
  }
  // 題目裡要圈起來的地方：選的那一個；填空的是那幾格合起來；用手做的題目圈「第幾題」
  function mathSpot(card) {
    const on = card.querySelector("input[type=radio]:checked");
    if (on) {
      const el = on.closest("label") || on.parentElement,
        up = el.parentElement;
      return [up && up !== card && up.children.length === 1 ? up : el]; // 有的網頁，一列的底色畫在外面那一層
    }
    const box = Array.from(card.querySelectorAll("form input:not([type=radio]), form select")).filter((x) => x.offsetWidth);
    if (box.length) return [box[0].closest("form"), { box }];
    const h = card.querySelector("h2");
    if (!h) return [card];
    const text = h.ownerDocument.createRange(); // 只圈字，不圈整排
    text.selectNodeContents(h);
    return [h, { box: text }];
  }
  // 小挑戰答對了：說說從左下角探頭出來，紅筆把答案圈起來。一次檢查好幾題，就說一次答對幾題
  function mathCheer(hits, run) {
    const back = run.miss;
    run.n += hits.length;
    run.best = Math.max(run.best, run.n);
    run.miss = false;
    const many = hits.length > 1;
    const c = cheerSay(many ? { streak: 1, text: `一次答對 ${hits.length} 題！` } : { streak: run.n, retry: hits[0].retry, back });
    if (c.mood === "five") c.mood = "pom"; // 探頭出來的沒辦法擊掌
    for (const { card } of hits) L.Joy.mark(...mathSpot(card));
    if (!mathLayer) return;
    L.Joy.peek(c, mathLayer.el);
    if (L.Sfx) {
      L.Sfx.play("right", run.n);
      L.Sfx.act(c.mood);
    }
    if (L.Voices) L.Voices.cue(hits.some((x) => x.retry) ? "fixed" : c.level >= 2 ? "streak" : "right");
  }
  // 一組題目都檢查過了：成績、值得高興的事、跟家人擊掌，從下面升上來。題目還在後面，關掉就可以看解題說明
  function mathDone(unit, right, total, best, res) {
    if (!mathLayer) return;
    // 現在還錯著的題目（已經改對的不算）
    const page = mathLayer.el.querySelector(".ml-frame"),
      left = page && page.contentDocument ? page.contentDocument.querySelectorAll("#questions > .incorrect").length : 0;
    const list = [];
    const add = (id, text) => list.push({ id, word: "", text, tell: `「${unit.title}」${text}` });
    if (right === total) add("perfect", `${total} 題，第一次就全部答對`);
    else add(right >= total / 2 ? "streak" : "finish", `${total} 題都做完了，第一次就答對 ${right} 題`);
    if (res.best && !res.first) add("mastered", "是到現在最好的一次");
    else if (best >= 3 && right < total) add("streak", `連續答對 ${best} 題`);
    const old = mathLayer.el.querySelector(".ml-done");
    if (old) old.remove();
    const box = document.createElement("div");
    box.className = "ml-done";
    box.innerHTML = `${L.Joy.glad(list, { ask: `「${unit.title}」要怎麼做？教我一題` })}${left ? `<p>還有 ${left} 題沒答對。先想一小步，再檢查一次</p>` : ""}<button type="button" class="ml-done-x" aria-label="關掉">${icon("x")}</button>`;
    mathLayer.el.append(box);
    box.querySelector(".ml-done-x").onclick = () => box.remove();
    if (L.Sfx) L.Sfx.play("done");
    if (L.Voices) L.Voices.cue("done", box.querySelector(".jy-glad-in"), 1200);
  }
  function mathSave(unit, right, total, best = 0) {
    const st = currentStudent();
    if (!st || !L.MathLab) return;
    let res;
    try {
      res = mutate((s) => {
        const r = L.MathLab.record(s, st.id, unit.id, right, total, new Date());
        L.Profiles.markActive(s, st.id);
        return r;
      });
    } catch (e) {
      notice(`這次的成績沒有記下來：${e.message}`, true);
      return;
    }
    // 還在這個單元：上方那一條換上新的最好成績
    if (mathLayer && mathByFile(mathLayer.file) && mathByFile(mathLayer.file).unit.id === unit.id) {
      mathBar(unit, true);
      const bar = mathLayer.el.querySelector(".ml-bar"); // 圓點一顆一顆塗滿
      bar.classList.remove("is-new");
      void bar.offsetWidth;
      bar.classList.add("is-new");
    }
    setTimeout(() => mathDone(unit, right, total, best, res), reduceMotion() ? 300 : 2600); // 最後一題的稱讚先說完
  }
  // 看懂 AI：和小 AI 比填空、單字地圖、AI 小旅行（和自學頁的玩一玩一樣）
  function aiPlayHTML(st, ln) {
    const conts = ln ? L.WordMap.atlas(state, st.id, new Set()) : [];
    const learned = conts.reduce((n, x) => n + x.learned, 0);
    const total = conts.reduce((n, x) => n + x.total, 0);
    const count = Tour.count(state, st.id);
    return `<section class="card gm-more" aria-labelledby="gm-more-title"><h2 id="gm-more-title">${icon("robot")}看懂 AI</h2><ul class="d-play-list">${playRow("#daily/guess", "guess", "和小 AI 比填空", "用今天的字和小 AI 比賽")}${playRow("#daily/map", "map", "單字地圖", learned ? `收集了 ${learned} / ${total} 個字` : "學過的字會亮起來")}${playRow("#ai-tour", "tour", "AI 小旅行", count === Tour.MAX ? "五站都走完了" : count ? `走完 ${count} / ${Tour.MAX} 站` : "五站看懂 AI 怎麼寫字")}</ul></section>`;
  }
  const playRow = (href, pic, title, line) => `<li><a href="${href}" style="--c:${L.PlayArt.tint(pic)}">${L.PlayArt.pic(pic)}<span class="d-play-text"><b>${title}</b><small>${line}</small></span></a></li>`;

  // 遊戲頁的頂端：回到玩一玩、遊戲名稱、第幾題、分數
  function gameTop(id, meta = "") {
    const g = GAME(id);
    return `<div class="gm-top"><a class="gm-back" href="#play">${icon("back")}<span>玩一玩</span></a><h1 class="gm-title" tabindex="-1">${L.PlayArt.pic(id)}${E(g.name)}</h1>${meta ? `<div class="gm-meta">${meta}</div>` : ""}</div>`;
  }
  const countChip = (i, n, unit = "題") => `<span class="gm-count">第 ${i + 1} / ${n} ${unit}</span>`;
  const scoreChip = (n, label = "答對", bump = false) => `<span class="gm-score${bump ? " is-bump" : ""}">${icon("star")}${label} ${n}</span>`;
  // 學過的字才記：答對記成一次練習，答錯回到要複習的字裡。回傳稱讚可以說的真的紀錄（wordFacts）；沒記就是 null
  function gamePractice(sid, k, correct) {
    const ln = Daily.learner(state, sid);
    if (!ln || !ln.review || !Object.prototype.hasOwnProperty.call(ln.review, k)) return null;
    const before = { ...ln.review[k] },
      gap = gapOf(sid, k);
    mutate((s) => {
      Daily.recordPractice(s, sid, k, correct, new Date());
      L.Profiles.markActive(s, sid);
    });
    const facts = wordFacts(before, wordRec(sid, k, true), gap);
    // 這一局記下來的字：結束的時候挑值得高興的事
    const x = gv && Daily.index(state).get(k);
    if (x) (gv.log = gv.log || []).push({ word: x.entry.word, ok: correct, facts });
    return facts;
  }
  // 玩完一局：記下今天玩了這種遊戲、最好成績，再看看每週任務（只做一次）
  function gameDone(id, score = null, bestKey = id) {
    if (gv.ended) return gv.ended;
    const sid = gv.sid;
    try {
      gv.ended = mutate((s) => Games.finish(s, sid, id, score, bestKey, new Date()));
    } catch (e) {
      gv.ended = { best: null, newBest: false };
      notice(e.message, true);
    }
    const st = currentStudent();
    if (st && st.id === sid) settleQuests(st);
    return gv.ended;
  }
  // 結束的畫面：分數、最好成績、這一局的字（答錯的字回到複習）、這週的小遊戲任務
  function gameEndHTML(id, o) {
    const words = o.words
      .map(
        (w) =>
          `<li class="${w.ok ? "is-ok" : "is-miss"}"><span class="gm-end-mark" aria-hidden="true">${icon(w.ok ? "check" : "refresh")}</span><span class="gm-end-w" lang="en">${E(w.word)}</span>${speakButton(w.word)}<span class="gm-end-zh">${E(w.zh || "")}</span><span class="gm-end-note">${w.fresh ? "新字" : w.ok ? "記成一次練習" : "回到要複習的字"}</span></li>`,
      )
      .join("");
    const st = currentStudent();
    const q = st ? Games.quests(state, st.id) : null;
    const gq = q ? q.list.find((x) => x.id === "games") : null;
    const questLine = gq ? `<p class="gm-end-quest">${icon("flag")}本週任務：${E(gq.title)} <b>${gq.n} / ${gq.goal}</b>${gq.done ? " ✓" : ""}</p>` : "";
    const best = o.best !== null && o.best !== undefined ? `<p class="gm-end-best">最好成績：${E(o.bestText)}</p>` : "";
    // 獎牌（照成績）、新紀錄的緞帶、最多連對；第一次畫的時候才有動畫和彩帶（bindGameEnd）
    const first = !gv.endShown;
    gv.endTier = o.tier || null;
    const medal = o.tier ? medalHTML(o.tier, first) : "";
    const streak = (o.streak || 0) >= 3 ? `<p class="best-streak">${icon("flame")}${o.streakLabel ? o.streakLabel(o.streak) : `最多連續答對 <b>${o.streak}</b> 題`}</p>` : "";
    return `<section class="card gm-end${o.tier ? " tier-" + o.tier.id : ""}" aria-labelledby="gm-end-title"><div class="gm-end-hero"><div class="gm-end-pics">${gv.id !== "battle" && /^<svg class="mascot/.test(o.art) ? "" : o.art}${medal}</div><h2 id="gm-end-title" tabindex="-1">${E(o.title)}</h2><p class="gm-end-score">${o.score}</p>${o.newBest ? recordHTML() : ""}${best}${streak}${questLine}</div>${gv.id === "battle" ? "" : gladHTML(gv.log || [], { best: o.streakLabel ? 0 : o.streak, part: true }, { fresh: first })}${o.extra || ""}${words ? `<h3 class="gm-end-h">這一局的字</h3><ul class="gm-end-words">${words}</ul>` : ""}<div class="actions center"><button type="button" class="big" data-gm-again>${icon("refresh")}再玩一次</button><a class="button secondary" href="#play">玩別的遊戲</a></div></section>`;
  }
  function bindGameEnd(root) {
    bindSpeak(root);
    if (gv && !gv.endShown) {
      gv.endShown = true;
      const t = gv.endTier;
      const extra = gv.ended && gv.ended.newBest ? 12 : 0;
      if (t || extra) party(root.querySelector(".gm-end-hero"), t ? t.party : "confetti", (t ? t.confetti : 0) + extra);
    }
    root.querySelectorAll("[data-gm-again]").forEach((b) => (b.onclick = safe(() => {
      const st = currentStudent();
      dropGameUrls(gv);
      gv = newGame(gv.id, st, gv);
      playGame(gv.id);
    })));
    // 從頁面最上面開始看結果（標題不要被上方的選單蓋住），焦點放在結果的標題
    window.scrollTo(0, 0);
    const h = root.querySelector("#gm-end-title");
    if (h) h.focus({ preventScroll: true });
  }
  function newGame(id, st, prev = null) {
    const now = new Date();
    const g = { id, sid: st.id, i: 0, results: [], cur: {}, ended: null };
    if (id === "battle") return { ...g, stage: "setup", pick: prev && prev.pick ? new Set(prev.pick) : new Set([st.id]) };
    const P = Games.pool(state, st.id, now, id === "picture" ? 80 : id === "family" || id === "chunks" ? 40 : id === "letters" ? 25 : 15) || [];
    const wide = Games.scope(state, st.id, P);
    if (id === "riddle") g.rounds = Games.riddle(P, Games.N.riddle, Math.random, wide);
    else if (id === "family") g.rounds = Games.familyGame(P, Games.N.family, Math.random);
    else if (id === "spot") g.rounds = Games.spot(P, wide, Games.N.spot, Math.random);
    else if (id === "listen") {
      g.rounds = Games.listen(P, wide, Games.N.listen, Math.random);
      g.stage = "intro";
    } else if (id === "letters") g.rounds = Games.letters(P, Games.N.letters, Math.random);
    else if (id === "chunks") {
      g.board = Games.chunks(P, Games.N.chunks, Math.random);
      Object.assign(g, { solved: new Set(), built: [], spent: [], hint: null, hints: 0, misses: 0, say: null, over: false, gaveUp: false });
    } else if (id === "flash") g.rounds = Games.flash(P, Games.N.flash, Math.random);
    else if (id === "survival") g.rounds = Games.survival(state, st.id, Games.N.survival, now, Math.random, canSay());
    else if (id === "picture") {
      Object.assign(g, { pool: P, rounds: null, loading: true });
      pictureLoad(g);
    } else if (id === "memory") {
      const chunk = Games.memory(P, "chunk", Math.random);
      const word = Games.memory(P, "word", Math.random);
      g.canChunk = chunk.pairs.length >= 4;
      g.mode = prev && prev.mode && (prev.mode === "word" || g.canChunk) ? prev.mode : g.canChunk ? "chunk" : "word";
      g.board = g.mode === "chunk" ? chunk : word;
      g.open = [];
      g.matched = new Set();
      g.moves = 0;
    }
    return g;
  }
  function playGame(id) {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    if (!GAME(id)) {
      L.Router.go("play");
      return;
    }
    if (GAME(id).kids && L.Profiles.isAdult(st)) {
      main.innerHTML = `${gameTop(id)}<div class="empty">${Art.mascot("hello")}<h2>這個遊戲是給小朋友玩的</h2><p class="muted">看圖猜字用的是孩子學的字的圖。大人可以玩其他的小遊戲。</p><div class="actions center"><a class="button" href="#play">玩別的遊戲</a></div></div>`;
      return;
    }
    if (id !== "battle" && !Daily.learner(state, st.id)) {
      main.innerHTML = gameTop(id) + needSetupHTML();
      return;
    }
    if (!gv || gv.id !== id || gv.sid !== st.id) {
      dropGameUrls(gv);
      gv = newGame(id, st);
    }
    ({ battle: battleView, riddle: riddleView, family: familyView, memory: memoryView, spot: spotView, listen: hearView, letters: lettersView, chunks: chunksView, flash: flashView, survival: survivalView, picture: pictureView })[id]();
  }
  // 1～4 選答案、Enter 下一題（輸入框裡不算）
  function gameKeys(root, pick, next) {
    keysWhile(root, (e) => {
      if (/^[1-4]$/.test(e.key) && pick) {
        if (pick(Number(e.key) - 1) !== false) e.preventDefault();
      } else if (e.key === "Enter" && next) {
        const t = e.target;
        if (t && /^(BUTTON|A)$/.test(t.tagName)) return;
        if (next() !== false) e.preventDefault();
      }
    });
  }
  const choiceHTML = (opts, chosen, answer, attr, lang = "en") =>
    `<div class="choices">${opts
      .map((o, i) => {
        const done = chosen !== null && chosen !== undefined;
        const cls = !done ? "" : i === answer ? " correct" : i === chosen ? " wrong" : "";
        return `<button type="button" class="choice${cls}" ${attr}="${i}"${done ? " disabled" : ""}><span class="choice-key">${i + 1}</span><span${lang ? ` lang="${lang}"` : ""}>${E(o)}</span></button>`;
      })
      .join("")}</div>`;
  const nextBtn = (last, label = "下一題") => `<div class="actions gm-next"><button type="button" class="big" data-gm-next>${last ? "看結果" : label} ${icon("arrow")}</button></div>`;
  // 答完一題：結果和「下一題」捲到看得到的地方（手機下方有分頁列）
  function showNext() {
    const btn = main.querySelector("[data-gm-next]");
    if (!btn) return;
    const bar = document.querySelector(".tabs");
    const covered = bar && getComputedStyle(bar).position === "fixed" ? bar.offsetHeight : 0;
    const limit = window.innerHeight - covered - 12;
    const r = btn.getBoundingClientRect();
    if (r.bottom > limit) window.scrollBy({ top: r.bottom - limit, behavior: reduceMotion() ? "auto" : "smooth" });
  }
  const starRow = (n, max = 3) => `<span class="gm-stars" aria-label="${n} 顆星">${"★".repeat(n)}<span class="off">${"★".repeat(max - n)}</span></span>`;

  // ---------- 解釋猜謎 ----------
  function letterCount(word) {
    const parts = String(word).split(/\s+/).map((p) => p.replace(/[^A-Za-z0-9]/g, "").length);
    return parts.length > 1 ? `${parts.length} 個字，各有 ${parts.join("、")} 個字母` : `${parts[0]} 個字母`;
  }
  function riddleView() {
    const R = gv.rounds;
    if (R.length < 3) {
      main.innerHTML = notEnoughHTML("riddle");
      return;
    }
    const total = gv.results.reduce((n, x) => n + x.stars, 0);
    if (gv.i >= R.length) return riddleEnd(total);
    const r = R[gv.i];
    const cur = gv.cur.k === r.k ? gv.cur : (gv.cur = { k: r.k, c: 1, tries: [], opts: false, done: false, stars: 0, chosen: null, msg: "" });
    const max = r.cloze ? 4 : 3;
    const shape = Games.shape(r.word)
      .map((x) => (x.sep ? `<span class="rd-sep">${x.ch === " " ? "" : E(x.ch)}</span>` : `<span class="rd-box${x.show ? " is-show" : ""}">${x.show ? E(x.ch) : ""}</span>`))
      .join("");
    const clues = [`<li class="rd-clue"><span class="rd-tag">提示 1・英文解釋</span><p lang="en">${E(r.clue)}</p></li>`];
    if (cur.c >= 2 || cur.done)
      clues.push(`<li class="rd-clue"><span class="rd-tag">提示 2・長這樣</span><p class="rd-shape" lang="en" aria-label="第一個字母是 ${E(r.word.charAt(0))}，${letterCount(r.word)}">${shape}</p><p class="rd-count">${letterCount(r.word)}</p></li>`);
    if (cur.c >= 3 || cur.done) clues.push(`<li class="rd-clue"><span class="rd-tag">提示 3・中文</span><p>${E(r.zh)}${r.pos ? `<span class="pos">${E(r.pos)}</span>` : ""}</p></li>`);
    if ((cur.c >= 4 || cur.done) && r.cloze)
      clues.push(`<li class="rd-clue"><span class="rd-tag">提示 4・例句</span><p lang="en">${E(r.cloze.before)}<span class="blank"><span class="visually-hidden">（空格）</span></span>${E(r.cloze.after)}</p></li>`);
    let act = "";
    if (!cur.done && !cur.opts)
      act = `<form class="rd-form spell-form" id="rd-form"><label for="rd-input">你猜是哪個字？</label><div class="inline-row"><input id="rd-input" lang="en" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="60"><button type="submit" class="big">猜</button></div></form><div class="actions rd-actions">${cur.c < max ? `<button type="button" class="secondary" data-rd-more>${icon("bulb")}再給一個提示</button>` : `<button type="button" class="secondary" data-rd-opts>${icon("list")}給我選項</button>`}<button type="button" class="quiet" data-rd-give>看答案</button></div>`;
    else if (!cur.done && cur.opts) act = `<p class="gm-ask">從這 ${r.options.length} 個字裡選：</p>${choiceHTML(r.options, null, r.answer, "data-rd-opt")}<div class="actions rd-actions"><button type="button" class="quiet" data-rd-give>看答案</button></div>`;
    else if (cur.opts) act = choiceHTML(r.options, cur.chosen, r.answer, "data-rd-opt");
    const ok = cur.stars > 0;
    const result = cur.done
      ? `<div class="rd-result ${ok ? "is-right" : "is-miss"}" role="status">${ok ? `${cheerHTML(cur.cheer, { fresh: cur.cheerNew })}<p class="rd-verdict">${starRow(cur.stars)}</p>` : `<p class="rd-verdict">${starRow(0)}<b>答案是這個字</b></p>`}<p class="gm-word"><span lang="en">${E(r.word)}</span>${speakButton(r.word)}<span class="gm-word-zh">${E(r.zh)}</span></p>${cur.loose ? `<p class="rd-note">拼的時候要寫成 <b lang="en">${E(r.word)}</b>。</p>` : ""}<p class="gm-ex" lang="en">${E(r.example)}</p>${r.example_zh ? `<p class="gm-ex-zh">${E(r.example_zh)}</p>` : ""}${!ok && !r.fresh ? '<p class="rd-note">這個字會回到要複習的字裡。</p>' : ""}</div>${nextBtn(gv.i === R.length - 1)}`
      : "";
    main.innerHTML = `<div class="gm-page">${gameTop("riddle", countChip(gv.i, R.length) + `<span class="gm-score${cur.cheerNew ? " is-bump" : ""}">${icon("star")}${total} 顆星</span>`)}<section class="card gm-stage gm-riddle"><p class="gm-ask">${icon("bulb")}猜猜是哪個字？提示越少，星星越多。${gameNew(r)}</p><ol class="rd-clues">${clues.join("")}</ol>${cur.msg && !cur.done ? `<p class="rd-msg" role="status">${cur.msg}</p>` : ""}${act}${result}</section></div>`;
    bindSpeak(main);
    const settle = (starsGot, extra = {}) => {
      Object.assign(cur, { done: true, stars: starsGot }, extra);
      gv.results.push({ k: r.k, word: r.word, zh: r.zh, ok: starsGot > 0, stars: starsGot, fresh: r.fresh });
      const facts = gamePractice(gv.sid, r.k, starsGot > 0);
      // 三顆星（第一個提示就猜到，沒猜錯過）有自己的說法；其他照真的發生的事說（猜錯過再猜到、上次錯的字……）
      gv.run = gv.run || cheerRun();
      cur.cheer = cheerNext(
        gv.run,
        starsGot > 0,
        starsGot === 3
          ? { only: true, pool: cheerTone() === "adult" ? ["一個提示就猜到了！", "只看一個提示就猜中。"] : ["一個提示就猜到了！", "只看一個提示就猜中！", "一個提示就夠了！"] }
          : { retry: cur.tries.length > 0, first: cur.tries.length === 0, facts, at: { i: gv.i, n: R.length } },
      );
      cur.cheerNew = Boolean(cur.cheer);
      riddleView();
      showNext();
      if (starsGot === 3 || (cur.cheer && cur.cheer.level >= 2)) confetti(main.querySelector(".rd-result"), cur.cheer.level >= 3 ? 30 : 22);
      if (cur.cheer) penMark();
      cur.cheerNew = false;
    };
    const form = $("#rd-form");
    if (form) {
      form.onsubmit = safe((e) => {
        e.preventDefault();
        const v = $("#rd-input").value;
        if (!v.trim()) throw Error("先寫下你猜的字。");
        const c = Games.riddleCheck(v, r.word);
        if (c.ok) return settle(cur.c === 1 ? 3 : cur.c === 2 ? 2 : 1, { loose: !c.exact });
        cur.tries.push(v.trim());
        if (cur.c < max) {
          cur.c += 1;
          cur.msg = `不是 <b lang="en">${E(v.trim())}</b>。再給你一個提示。`;
        } else cur.msg = `不是 <b lang="en">${E(v.trim())}</b>。再猜猜看，或按「給我選項」。`;
        riddleView();
        const input = $("#rd-input");
        if (input) input.focus();
      });
      setTimeout(() => {
        const input = $("#rd-input");
        // 電腦上直接打字；手機上不自動跳出鍵盤（會蓋住提示）
        const fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
        if (input && fine && document.activeElement !== input) input.focus({ preventScroll: true });
      }, 0);
    }
    const on = (sel, fn) => main.querySelectorAll(sel).forEach((b) => (b.onclick = safe(fn.bind(null, b))));
    on("[data-rd-more]", () => {
      cur.c = Math.min(max, cur.c + 1);
      cur.msg = "";
      riddleView();
    });
    on("[data-rd-opts]", () => {
      cur.opts = true;
      riddleView();
    });
    on("[data-rd-give]", () => settle(0, { gaveUp: true }));
    const pickOpt = (i) => {
      if (cur.done || !cur.opts || i >= r.options.length) return false;
      settle(i === r.answer ? 1 : 0, { chosen: i });
    };
    on("[data-rd-opt]", (b) => pickOpt(Number(b.dataset.rdOpt)));
    on("[data-gm-next]", () => {
      gv.i += 1;
      window.scrollTo(0, 0);
      riddleView();
    });
    const stage = main.querySelector(".gm-riddle");
    gameKeys(stage, pickOpt, () => {
      if (!cur.done) return false;
      gv.i += 1;
      window.scrollTo(0, 0);
      riddleView();
    });
  }
  function riddleEnd(total) {
    const R = gv.rounds;
    const res = gameDone("riddle", total, "riddle");
    const max = R.length * 3;
    main.innerHTML = `<div class="gm-page">${gameTop("riddle")}${gameEndHTML("riddle", {
      art: Art.mascot(total >= max * 0.6 ? "cheer" : "hello"),
      tier: Cheer.tier(total, max, cheerTone()),
      streak: gv.run ? gv.run.best : 0,
      streakLabel: (n) => `最多連續猜到 <b>${n}</b> 題`,
      title: onceFrom(gv, "title", total >= max * 0.8 ? ["一題一題猜出來了！", "猜到好多個！"] : total >= max * 0.5 ? ["猜得很好！", "猜到好幾個！"] : ["玩完了！", "猜完了，辛苦了！"]),
      score: `${starRow(Math.round((total / max) * 3))}<b>${total}</b> / ${max} 顆星`,
      best: res.best,
      newBest: res.newBest,
      bestText: `${res.best} 顆星`,
      words: gv.results,
    })}</div>`;
    bindGameEnd(main);
  }

  // ---------- 字的家族 ----------
  function familyView() {
    const R = gv.rounds;
    if (R.length < 3) {
      main.innerHTML = notEnoughHTML("family");
      return;
    }
    const right = gv.results.filter((x) => x.ok).length;
    if (gv.i >= R.length) return familyEnd(right);
    const r = R[gv.i];
    const cur = gv.cur.k === r.k ? gv.cur : (gv.cur = { k: r.k, chosen: null });
    const done = cur.chosen !== null;
    const ok = done && cur.chosen === r.answer;
    const filled = done ? `<span class="fm-fill ${ok ? "is-right" : "is-miss"}">${E(r.cloze.answer)}</span>` : `<span class="blank"><span class="visually-hidden">（空格）</span></span>`;
    const rows = [{ word: r.word, pos: r.pos, zh: r.zh, kindName: r.kindName, base: true }, ...r.members]
      .map((m) => `<tr${m.base ? ' class="is-base"' : ""}><th scope="row" lang="en">${E(m.word)}</th><td>${E(m.kindName || m.pos || "")}</td><td>${E(m.zh || "")}</td></tr>`)
      .join("");
    const why = done
      ? `<div class="fm-why ${ok ? "is-right" : "is-miss"}" role="status">${ok ? cheerHTML(cur.cheer, { fresh: cur.cheerNew }) : ""}<p class="fm-verdict">${ok ? "" : "<b>不是這個字。</b>"}例句要的是 <b lang="en">${E(r.word)}</b>（${E(r.kindName)}，${E(r.zh)}）。${r.picked.map((f) => `<span lang="en">${E(f.word)}</span>（${E(f.kindName)}）`).join("、")}放進去，句子就說不通。</p>${r.example_zh ? `<p class="gm-ex-zh">${E(r.example_zh)}</p>` : ""}<table class="fm-table"><caption>${E(r.word)} 的家族</caption><thead><tr><th scope="col">英文</th><th scope="col">詞性</th><th scope="col">中文</th></tr></thead><tbody>${rows}</tbody></table>${!ok && !r.fresh ? '<p class="rd-note">這個字會回到要複習的字裡。</p>' : ""}</div>${nextBtn(gv.i === R.length - 1)}`
      : "";
    main.innerHTML = `<div class="gm-page">${gameTop("family", countChip(gv.i, R.length) + scoreChip(right, "答對", cur.cheerNew))}<section class="card gm-stage gm-family"><p class="gm-ask">${icon("leaf")}同一家族的字，哪一個放得進句子？${gameNew(r)}</p><p class="fm-line" lang="en">${E(r.cloze.before)}${filled}${E(r.cloze.after)}${speakButton(r.cloze.before + r.cloze.answer + r.cloze.after, "聽")}</p>${choiceHTML(r.options, cur.chosen, r.answer, "data-fm-opt")}${why}</section></div>`;
    bindSpeak(main);
    const pick = (i) => {
      if (done || i >= r.options.length) return false;
      cur.chosen = i;
      const good = i === r.answer;
      gv.results.push({ k: r.k, word: r.word, zh: r.zh, ok: good, fresh: r.fresh });
      const facts = gamePractice(gv.sid, r.k, good);
      gv.run = gv.run || cheerRun();
      cur.cheer = cheerNext(gv.run, good, { facts, at: { i: gv.i, n: gv.rounds.length } });
      cur.cheerNew = Boolean(cur.cheer);
      familyView();
      showNext();
      cheerBurst(main.querySelector(".fm-why"), cur.cheer);
      if (cur.cheer) penMark();
      cur.cheerNew = false;
    };
    main.querySelectorAll("[data-fm-opt]").forEach((b) => (b.onclick = safe(() => pick(Number(b.dataset.fmOpt)))));
    const next = () => {
      if (!done) return false;
      gv.i += 1;
      window.scrollTo(0, 0);
      familyView();
    };
    main.querySelectorAll("[data-gm-next]").forEach((b) => (b.onclick = safe(next)));
    gameKeys(main.querySelector(".gm-family"), pick, next);
  }
  function familyEnd(right) {
    const n = gv.rounds.length;
    const res = gameDone("family", right, "family");
    main.innerHTML = `<div class="gm-page">${gameTop("family")}${gameEndHTML("family", {
      art: Art.mascot(right >= n * 0.6 ? "cheer" : "hello"),
      tier: Cheer.tier(right, n, cheerTone()),
      streak: gv.run ? gv.run.best : 0,
      title: onceFrom(gv, "title", right === n ? ["全部答對！", "每個字都放對位置了！", "詞性全都分對了！"] : right >= n * 0.6 ? ["很會分詞性！", "詞性分得很好！", "大部分都放對了！"] : ["玩完了！", "完成了，再玩一次會更熟！"]),
      score: `答對 <b>${right}</b> / ${n} 題`,
      best: res.best,
      newBest: res.newBest,
      bestText: `答對 ${res.best} 題`,
      words: gv.results,
      extra: '<p class="gm-end-tip">同一家族的字長得很像，詞性不一樣：predict（動詞）、prediction（名詞）、predictable（形容詞）。造句的時候，先想想這個位置要放哪一種字。</p>',
    })}</div>`;
    bindGameEnd(main);
  }

  // ---------- 語塊翻翻牌 ----------
  function memoryView() {
    const b = gv.board;
    if (b.pairs.length < 4) {
      main.innerHTML = notEnoughHTML("memory");
      return;
    }
    const st = currentStudent();
    const bestKey = "memory-" + gv.mode;
    const best = Games.best(state, st.id, bestKey);
    const done = gv.matched.size === b.pairs.length;
    const cards = b.cards
      .map((c, i) => {
        const open = gv.open.includes(i) || gv.matched.has(c.id);
        const label = gv.matched.has(c.id) ? `配好了：${c.text}` : open ? c.text : `第 ${i + 1} 張，蓋著`;
        return `<li><button type="button" class="mm-card${open ? " is-open" : ""}${gv.matched.has(c.id) ? " is-matched" : ""} side-${c.side}" data-mm="${i}" aria-label="${E(label)}"${gv.matched.has(c.id) ? " disabled" : ""}><span class="mm-face mm-front" aria-hidden="true">${icon("cards")}</span><span class="mm-face mm-back" aria-hidden="true"${c.side === "en" ? ' lang="en"' : ""}>${E(c.text)}</span></button></li>`;
      })
      .join("");
    const modes = `<div class="mm-modes" role="group" aria-label="要配對什麼">${gv.canChunk ? `<button type="button" data-mm-mode="chunk" aria-pressed="${gv.mode === "chunk"}">語塊</button>` : ""}<button type="button" data-mm-mode="word" aria-pressed="${gv.mode === "word"}">單字</button></div>`;
    const end = done
      ? (() => {
          const res = gameDone("memory", gv.moves, bestKey);
          return gameEndHTML("memory", {
            art: Art.mascot("cheer"),
            tier: Cheer.tierMoves(gv.moves, b.pairs.length, cheerTone()),
            streak: gv.run ? gv.run.best : 0,
            streakLabel: (n) => `最多連續配對 <b>${n}</b> 次`,
            title: onceFrom(gv, "title", gv.moves <= b.pairs.length ? ["一步都沒翻錯！", "每一對都一次就配到！"] : gv.moves <= b.pairs.length + 3 ? ["幾乎沒翻錯！", "只多翻了幾次！"] : ["全部配好了！", "全部配對完成！"]),
            score: `用了 <b>${gv.moves}</b> 步`,
            best: res.best,
            newBest: res.newBest,
            bestText: `${res.best} 步`,
            words: [],
            extra: `<ul class="mm-pairs">${b.pairs.map((p) => `<li><span lang="en">${E(p.en)}</span>${speakButton(p.en)}<span>${E(p.zh)}</span></li>`).join("")}</ul>`,
          });
        })()
      : "";
    main.innerHTML = `<div class="gm-page">${gameTop("memory", `<span class="gm-count">配好 ${gv.matched.size} / ${b.pairs.length} 對</span><span class="gm-score">${icon("refresh")}${gv.moves} 步</span>`)}<section class="card gm-stage gm-memory"><div class="mm-head"><p class="gm-ask">${icon("cards")}翻兩張牌，英文和中文配成一對就留著。${best !== null ? `<span class="mm-best">最少 ${best} 步</span>` : ""}</p>${modes}</div><div class="mm-cheer" aria-hidden="true"></div><ul class="mm-grid${gv.mode === "chunk" ? " is-chunk" : ""}">${cards}</ul><p class="visually-hidden" role="status" id="mm-status"></p></section>${end}</div>`;
    if (done) {
      bindGameEnd(main);
      return;
    }
    const status = (t) => {
      const el = $("#mm-status");
      if (el) el.textContent = t;
    };
    main.querySelectorAll("[data-mm-mode]").forEach(
      (btn) =>
        (btn.onclick = safe(() => {
          if (btn.dataset.mmMode === gv.mode) return;
          gv.mode = btn.dataset.mmMode;
          gv = newGame("memory", st, gv);
          memoryView();
        })),
    );
    main.querySelectorAll("[data-mm]").forEach(
      (btn) =>
        (btn.onclick = safe(() => {
          const i = Number(btn.dataset.mm);
          const c = b.cards[i];
          if (gv.lock || gv.open.includes(i) || gv.matched.has(c.id)) return;
          gv.open.push(i);
          btn.classList.add("is-open");
          btn.setAttribute("aria-label", c.text);
          status(c.text);
          if (gv.open.length < 2) return;
          gv.moves += 1;
          const [a, z] = gv.open.map((x) => b.cards[x]);
          const count = main.querySelector(".gm-score");
          if (count) count.innerHTML = `${icon("refresh")}${gv.moves} 步`;
          if (a.id === z.id) {
            gv.matched.add(a.id);
            gv.open = [];
            const p = b.pairs.find((x) => x.id === a.id);
            gamePractice(gv.sid, p.k, true);
            // 鼓勵：配到一對換著說；連續配對（中間沒翻錯）3 次起特別慶祝
            gv.run = gv.run || cheerRun();
            const adult = cheerTone() === "adult";
            const mc = cheerNext(gv.run, true, {
              only: true,
              back: false,
              pool: adult ? ["配到了！", "記得很清楚！", "又一對。"] : ["配到了！", "你記得它在哪裡！", "被你找到了！", "又一對！", "配對成功！"],
              streaks: adult
                ? { streak3: ["連續配對 {n} 次！"], streak5: ["連續配對 {n} 次！"], streak10: ["連續配對 {n} 次！"] }
                : { streak3: ["連續配對 {n} 次！", "{n} 對連續配到！"], streak5: ["連續配對 {n} 次！", "{n} 對連續配到！"], streak10: ["連續配對 {n} 次！"] },
            });
            const box = main.querySelector(".mm-cheer");
            if (box) {
              box.innerHTML = cheerHTML(mc);
              cheerBurst(box, mc);
            }
            status(`配好了：${p.en}，${p.zh}`);
            speak(p.en);
            const game = gv;
            if (gv.matched.size === b.pairs.length) setTimeout(() => gv === game && L.Router.current() === "play/memory" && memoryView(), reduceMotion() ? 0 : 500);
            else {
              main.querySelectorAll(`[data-mm]`).forEach((el) => {
                if (b.cards[Number(el.dataset.mm)].id === a.id) {
                  el.classList.add("is-matched", "is-pop");
                  el.disabled = true;
                  el.setAttribute("aria-label", `配好了：${b.cards[Number(el.dataset.mm)].text}`);
                }
              });
              const n = main.querySelector(".gm-count");
              if (n) n.textContent = `配好 ${gv.matched.size} / ${b.pairs.length} 對`;
            }
          } else {
            gv.lock = true;
            if (gv.run) gv.run.n = 0;
            status(`不是一對：${a.text}，${z.text}`);
            const game = gv;
            setTimeout(() => {
              // 換頁或重新開始了：不用翻回去
              if (gv !== game) return;
              gv.lock = false;
              const shut = gv.open.slice();
              gv.open = [];
              shut.forEach((x) => {
                const el = main.querySelector(`[data-mm="${x}"]`);
                if (el) {
                  el.classList.remove("is-open");
                  el.setAttribute("aria-label", `第 ${x + 1} 張，蓋著`);
                }
              });
            }, 1100);
          }
        })),
    );
  }

  // ---------- 抓出 AI 說錯的 ----------
  // 2026-12-09 改版：只說兩句（中文意思、英文解釋），例句放在下面對照，翻譯答完才出現。
  // 以前三句都看得到時，比對「中文意思」和「例句翻譯」兩行中文就猜得到（見 docs/shortcut-2026-12-09.md）。
  const SPOT_KIND = { zh: "中文意思", def: "英文解釋" };
  function spotView() {
    const R = gv.rounds;
    if (R.length < 3) {
      main.innerHTML = notEnoughHTML("spot");
      return;
    }
    const right = gv.results.filter((x) => x.ok).length;
    if (gv.i >= R.length) return spotEnd(right);
    const r = R[gv.i];
    const cur = gv.cur.k === r.k ? gv.cur : (gv.cur = { k: r.k, chosen: null });
    const done = cur.chosen !== null;
    const ok = done && cur.chosen === r.wrong;
    const lineText = (l) =>
      l.kind === "zh"
        ? `「<span lang="en">${E(r.word)}</span>」的意思是「${E(l.zh)}」。`
        : `英文解釋：<span lang="en">${E(l.def)}</span>`;
    // 例句：真的例句，給你對照；翻譯答完才出現（看得到翻譯時，只比對兩行中文就猜得到）
    const ref = `<div class="sp-ref"><span class="sp-ref-label">例句，可以拿來對照</span><p lang="en">${E(r.example)}</p>${done && r.example_zh ? `<p class="sp-ref-zh">意思是「${E(r.example_zh)}」</p>` : ""}</div>`;
    const lines = r.lines
      .map((l, i) => {
        const cls = !done ? "" : l.fake ? " is-fake" : " is-true";
        const tag = !done ? "" : l.fake ? '<span class="sp-tag">說錯了</span>' : '<span class="sp-tag">對</span>';
        return `<li><button type="button" class="sp-line${cls}${done && i === cur.chosen ? " is-chosen" : ""}" data-sp="${i}"${done ? " disabled" : ""}><span class="sp-n">${i + 1}</span><span class="sp-text">${lineText(l)}</span>${tag}</button></li>`;
      })
      .join("");
    const truth =
      r.from.kind === "zh"
        ? `<span lang="en">${E(r.word)}</span> 的意思是「${E(r.zh)}」。`
        : `<span lang="en">${E(r.word)}</span> 的英文解釋是：<span lang="en">${E(r.definition)}</span>`;
    const why = done
      ? `<div class="sp-why ${ok ? "is-right" : "is-miss"}" role="status">${ok ? cheerHTML(cur.cheer, { fresh: cur.cheerNew }) : ""}<p>${ok ? "" : `<b>第 ${cur.chosen + 1} 句是對的。</b>`}說錯的是第 ${r.wrong + 1} 句：那是「<span lang="en">${E(r.from.word)}</span>」（${E(r.from.zh)}）的${SPOT_KIND[r.from.kind]}。${truth}</p>${!ok && !r.fresh ? '<p class="rd-note">這個字會回到要複習的字裡。</p>' : ""}</div>${nextBtn(gv.i === R.length - 1)}`
      : "";
    const pose = !done ? "think" : ok ? "cheer" : "oops";
    main.innerHTML = `<div class="gm-page">${gameTop("spot", countChip(gv.i, R.length) + scoreChip(right, "抓到", cur.cheerNew))}<section class="card gm-stage gm-spot"><div class="sp-head"><span class="sp-bot">${Art.robot(pose)}</span><p class="sp-bubble">我來介紹 <b lang="en">${E(r.word)}</b>${speakButton(r.word)}！我說的兩句話裡，有一句是錯的，你抓得到嗎？下面的例句可以拿來對照。${gameNew(r)}</p></div><ol class="sp-lines">${lines}</ol>${ref}${why}</section></div>`;
    bindSpeak(main);
    const pick = (i) => {
      if (done || i >= r.lines.length) return false;
      cur.chosen = i;
      const good = i === r.wrong;
      gv.results.push({ k: r.k, word: r.word, zh: r.zh, ok: good, fresh: r.fresh });
      gamePractice(gv.sid, r.k, good);
      // 抓錯的遊戲：說「抓到了」這一類（「上次錯的字」不太對：這一題是找說錯的話）
      gv.run = gv.run || cheerRun();
      cur.cheer = cheerNext(gv.run, good, {
        pool: cheerTone() === "adult" ? ["抓到了！", "沒錯，就是這一句。", "這句確實說錯了。"] : ["抓到了！", "眼力真好！", "被你發現了！", "你沒被騙！", "說錯的就是這句！", "AI 騙不了你！"],
        at: { i: gv.i, n: gv.rounds.length },
        streaks: cheerTone() === "adult" ? { streak3: ["連續抓到 {n} 次！"], streak5: ["連續抓到 {n} 次，很敏銳！"], streak10: ["連續抓到 {n} 次！"] } : { streak3: ["連續抓到 {n} 次！", "{n} 次都抓到了！"], streak5: ["連續抓到 {n} 次，好敏銳！", "{n} 次連續抓到，AI 都怕你了！"], streak10: ["連續抓到 {n} 次！神探！"] },
      });
      cur.cheerNew = Boolean(cur.cheer);
      spotView();
      showNext();
      cheerBurst(main.querySelector(".sp-why"), cur.cheer);
      if (cur.cheer) penMark();
      cur.cheerNew = false;
    };
    main.querySelectorAll("[data-sp]").forEach((b) => (b.onclick = safe(() => pick(Number(b.dataset.sp)))));
    const next = () => {
      if (!done) return false;
      gv.i += 1;
      window.scrollTo(0, 0);
      spotView();
    };
    main.querySelectorAll("[data-gm-next]").forEach((b) => (b.onclick = safe(next)));
    gameKeys(main.querySelector(".gm-spot"), pick, next);
  }
  function spotEnd(right) {
    const n = gv.rounds.length;
    const res = gameDone("spot", right, "spot");
    main.innerHTML = `<div class="gm-page">${gameTop("spot")}${gameEndHTML("spot", {
      art: `<span class="sp-bot is-end">${Art.robot(right >= n * 0.6 ? "cheer" : "wave")}</span>`,
      tier: Cheer.tier(right, n, cheerTone()),
      streak: gv.run ? gv.run.best : 0,
      streakLabel: (k) => `最多連續抓到 <b>${k}</b> 次`,
      title: onceFrom(gv, "title", right === n ? ["每一句都抓到了！", "全部抓到了！", "AI 一次都沒騙到你！"] : right >= n * 0.6 ? ["很會抓錯！", "眼力很好！", "大部分都抓到了！"] : ["玩完了！", "完成了！多玩幾次會更會抓。"]),
      score: `抓到 <b>${right}</b> / ${n} 次`,
      best: res.best,
      newBest: res.newBest,
      bestText: `抓到 ${res.best} 次`,
      words: gv.results,
      extra: `<div class="gm-lesson">${icon("bulb")}<p>AI 有時候會很有自信地說錯。拿可靠的資料對一對，像字卡上的中文、英文解釋和例句，就抓得到。<small>這裡說錯的話，是 App 故意把另一個字的資料換過來的，不是真的 AI 說的。</small></p></div>`,
    })}</div>`;
    bindGameEnd(main);
  }

  // ---------- 聽聽看 ----------
  const canSay = () => "speechSynthesis" in window || Boolean(L.Voice && L.Voice.count && L.Voice.count() > 0);
  function hearView() {
    const R = gv.rounds;
    if (R.length < 4) {
      main.innerHTML = notEnoughHTML("listen");
      return;
    }
    const right = gv.results.filter((x) => x.ok).length;
    if (gv.stage === "intro") {
      const half = R.filter((x) => x.mode === "en").length;
      main.innerHTML = `<div class="gm-page">${gameTop("listen")}<section class="card gm-stage gm-listen ls-intro">${icon("ear")}<h2>聽一句英文，選出答案</h2><p>一共 ${R.length} 句。前 ${half} 句選「聽到的是哪一句」，後面選「這句是什麼意思」。可以再聽、慢慢念。</p>${canSay() ? `<div class="actions center"><button type="button" class="big" data-ls-start>${icon("play")}開始</button></div>` : '<p class="warn">這個瀏覽器不能念英文。換成 Chrome、Safari 或 Edge 再玩。</p>'}</section></div>`;
      main.querySelectorAll("[data-ls-start]").forEach(
        (b) =>
          (b.onclick = safe(() => {
            gv.stage = "play";
            hearView();
            speak(R[0].say);
          })),
      );
      return;
    }
    if (gv.i >= R.length) return hearEnd(right);
    const r = R[gv.i];
    const cur = gv.cur.k === r.k + gv.i ? gv.cur : (gv.cur = { k: r.k + gv.i, chosen: null });
    const done = cur.chosen !== null;
    const ok = done && cur.chosen === r.answer;
    const result = done
      ? `<div class="ls-result ${ok ? "is-right" : "is-miss"}" role="status">${ok ? cheerHTML(cur.cheer, { fresh: cur.cheerNew }) : ""}<p>${ok ? "" : "<b>不是這一句。</b>"}念的是：</p><p class="gm-ex" lang="en">${E(r.say)}</p>${r.example_zh ? `<p class="gm-ex-zh">${E(r.example_zh)}</p>` : ""}<p class="gm-word"><span lang="en">${E(r.word)}</span>${speakButton(r.word)}<span class="gm-word-zh">${E(r.zh || "")}</span></p>${!ok && !r.fresh ? '<p class="rd-note">這個字會回到要複習的字裡。</p>' : ""}</div>${nextBtn(gv.i === R.length - 1, "下一句")}`
      : "";
    main.innerHTML = `<div class="gm-page">${gameTop("listen", countChip(gv.i, R.length, "句") + scoreChip(right, "答對", cur.cheerNew))}<section class="card gm-stage gm-listen"><p class="gm-ask">${icon("ear")}${r.mode === "en" ? "你聽到的是哪一句？" : "這句是什麼意思？"}${gameNew(r)}</p><div class="ls-play"><button type="button" class="big" data-ls-say>${icon("speaker")}再聽一次</button><button type="button" class="secondary" data-ls-slow>${icon("hourglass")}慢慢念</button></div>${choiceHTML(r.options, cur.chosen, r.answer, "data-ls-opt", r.mode === "en" ? "en" : "")}${result}</section></div>`;
    bindSpeak(main);
    main.querySelectorAll("[data-ls-say]").forEach((b) => (b.onclick = () => speak(r.say)));
    main.querySelectorAll("[data-ls-slow]").forEach((b) => (b.onclick = () => speak(r.say, { slow: true })));
    const pick = (i) => {
      if (done || i >= r.options.length) return false;
      cur.chosen = i;
      const good = i === r.answer;
      gv.results.push({ k: r.k, word: r.word, zh: r.zh, ok: good, fresh: r.fresh });
      const facts = gamePractice(gv.sid, r.k, good);
      gv.run = gv.run || cheerRun();
      cur.cheer = cheerNext(gv.run, good, {
        facts,
        at: { i: gv.i, n: gv.rounds.length },
        pool: cheerTone() === "adult" ? ["聽得很清楚！", "聽出來了。"] : ["耳朵好靈！", "聽得好清楚！", "一聽就聽出來了！", "聽力很好喔！"],
      });
      cur.cheerNew = Boolean(cur.cheer);
      hearView();
      showNext();
      cheerBurst(main.querySelector(".ls-result"), cur.cheer);
      if (cur.cheer) penMark();
      cur.cheerNew = false;
    };
    main.querySelectorAll("[data-ls-opt]").forEach((b) => (b.onclick = safe(() => pick(Number(b.dataset.lsOpt)))));
    const next = () => {
      if (!done) return false;
      gv.i += 1;
      window.scrollTo(0, 0);
      hearView();
      if (gv.i < R.length) speak(R[gv.i].say);
    };
    main.querySelectorAll("[data-gm-next]").forEach((b) => (b.onclick = safe(next)));
    gameKeys(main.querySelector(".gm-listen"), pick, next);
  }
  function hearEnd(right) {
    const n = gv.rounds.length;
    const res = gameDone("listen", right, "listen");
    main.innerHTML = `<div class="gm-page">${gameTop("listen")}${gameEndHTML("listen", {
      art: Art.mascot(right >= n * 0.6 ? "cheer" : "hello"),
      tier: Cheer.tier(right, n, cheerTone()),
      streak: gv.run ? gv.run.best : 0,
      title: onceFrom(gv, "title", right === n ? ["耳朵超靈！", "每一句都聽對了！", "全部聽出來了！"] : right >= n * 0.6 ? ["聽得很清楚！", "耳朵很靈喔！", "大部分都聽對了！"] : ["玩完了！", "聽完了，多聽幾次會更熟！"]),
      score: `答對 <b>${right}</b> / ${n} 句`,
      best: res.best,
      newBest: res.newBest,
      bestText: `答對 ${res.best} 句`,
      words: gv.results,
    })}</div>`;
    bindGameEnd(main);
  }

  // ---------- 全家對戰 ----------
  function battleView() {
    if (gv.stage === "setup") return battleSetup();
    const P = gv.players;
    const total = P.length * Games.N.battle;
    if (gv.t >= total) return battleEnd();
    const p = P[gv.t % P.length];
    const qi = Math.floor(gv.t / P.length);
    const q = p.qs[qi];
    const who = state.students.find((x) => x.id === p.sid);
    const board = `<ul class="bt-board" aria-label="比分">${P.map((x, i) => {
      const s = state.students.find((y) => y.id === x.sid);
      const bumped = q && q.cheerNew && i === gv.t % P.length;
      return `<li class="${i === gv.t % P.length ? "is-turn" : ""}">${avatar(s)}<span class="bt-name">${E(s.name)}</span><b${bumped ? ' class="is-bump"' : ""}>${x.score}</b>${x.run && x.run.n >= 2 ? `<span class="bt-streak" title="連續答對 ${x.run.n} 題">${icon("flame")}${x.run.n}</span>` : ""}</li>`;
    }).join("")}</ul>`;
    const top = gameTop("battle", `<span class="gm-count">第 ${qi + 1} / ${Games.N.battle} 輪</span>`);
    if (gv.stage === "turn") {
      main.innerHTML = `<div class="gm-page">${top}${board}<section class="card gm-stage bt-turn">${avatar(who, "lg")}<h2>輪到${E(who.name)}！</h2><p class="muted">把手機交給${E(who.name)}，準備好就按開始。題目是${E(who.name)}自己學過的字。</p><div class="actions center"><button type="button" class="big" data-bt-go>${icon("play")}開始作答</button></div></section></div>`;
      main.querySelectorAll("[data-bt-go]").forEach(
        (b) =>
          (b.onclick = safe(() => {
            gv.stage = "q";
            battleView();
            if (q.type === "listen") speak(q.word);
          })),
      );
      const go = main.querySelector("[data-bt-go]");
      if (go) setTimeout(() => go.focus({ preventScroll: true }), 0);
      return;
    }
    const last = gv.t === total - 1;
    const nextP = state.students.find((x) => x.id === P[(gv.t + 1) % P.length].sid);
    const fb = q.result
      ? `<div class="${q.result.correct ? "success has-cheer" : "warn"} bt-feedback" role="status">${q.result.correct ? cheerHTML(q.cheer, { fresh: q.cheerNew }) : "<strong>答錯了。</strong>"}<p class="gm-word"><span lang="en">${E(q.word)}</span>${speakButton(q.word)}<span class="gm-word-zh">${E(q.zh)}</span></p>${q.example ? `<p class="gm-ex" lang="en">${E(q.example)}</p>` : ""}${!q.result.correct && !q.fresh ? '<p class="rd-note">這個字會回到要複習的字裡。</p>' : ""}</div><div class="actions gm-next"><button type="button" class="big" data-gm-next>${last ? "看結果" : `換${E(nextP.name)}`} ${icon("arrow")}</button></div>`
      : "";
    main.innerHTML = `<div class="gm-page">${top}${board}<article class="card gm-stage vocab-question bt-q" data-type="${q.type}" data-key="${E(q.key)}"><p class="q-label">${avatar(who)}<span>${E(who.name)}：${E(q.title)}</span>${gameNew(q)}</p><div>${questionHTML(q)}</div>${answersHTML(q)}${fb}</article></div>`;
    bindSpeak(main);
    const answer = (choice, typed) => {
      if (q.result) return false;
      if (q.type === "spell" && !String(typed || "").trim()) throw Error("請先拼出這個字。");
      const correct = q.type === "spell" ? L.Vocab.checkSpelling(typed, q.word) : choice === q.answer;
      q.result = { correct, chosen: choice, typed: typed || "" };
      if (correct) p.score += 1;
      p.answers.push({ k: q.key, word: q.word, zh: q.zh, ok: correct, fresh: q.fresh });
      const facts = gamePractice(p.sid, q.key, correct);
      p.run = p.run || cheerRun();
      q.cheer = cheerNext(p.run, correct, { who, kind: q.type === "spell" ? "spell" : "right", facts });
      q.cheerNew = Boolean(q.cheer);
      battleView();
      showNext();
      cheerBurst(main.querySelector(".bt-feedback"), q.cheer);
      if (q.cheer) penMark();
      q.cheerNew = false;
    };
    main.querySelectorAll("[data-choice]").forEach((b) => (b.onclick = safe(() => answer(Number(b.dataset.choice)))));
    const form = $("#spell-form");
    if (form) {
      form.onsubmit = safe((e) => {
        e.preventDefault();
        answer(null, $("#spell-input").value);
      });
      if (!q.result) setTimeout(() => $("#spell-input") && $("#spell-input").focus({ preventScroll: true }), 0);
    }
    const next = () => {
      if (!q.result) return false;
      gv.t += 1;
      gv.stage = gv.t >= total ? "end" : "turn";
      window.scrollTo(0, 0);
      battleView();
    };
    main.querySelectorAll("[data-gm-next]").forEach((b) => (b.onclick = safe(next)));
    gameKeys(main.querySelector(".bt-q"), q.options ? (i) => (i < q.options.length ? answer(i) : false) : null, next);
  }
  function battleSetup() {
    const people = state.students.map((s) => ({ s, ln: Daily.learner(state, s.id) }));
    const ready = people.filter((x) => x.ln);
    for (const id of Array.from(gv.pick)) if (!ready.some((x) => x.s.id === id)) gv.pick.delete(id);
    const rows = people
      .map(({ s, ln }) => {
        const on = gv.pick.has(s.id);
        const n = ln ? Object.keys(ln.review || {}).length : 0;
        return `<li><label class="bt-person${ln ? "" : " is-off"}${on ? " is-on" : ""}"><input type="checkbox" data-bt-pick="${E(s.id)}"${on ? " checked" : ""}${ln && (on || gv.pick.size < 4) ? "" : " disabled"}>${avatar(s)}<span class="bt-person-text"><span class="bt-person-name"><b>${E(s.name)}</b>${roleTag(s)}</span><small>${ln ? (n ? `學過 ${n} 個字` : "還沒學完第一組字，先考今天和接下來的字") : "還沒選每日新字的程度和領域"}</small></span></label></li>`;
      })
      .join("");
    const can = gv.pick.size >= 2 && gv.pick.size <= 4;
    main.innerHTML = `<div class="gm-page">${gameTop("battle")}<section class="card gm-stage bt-setup"><h2>誰要一起玩？</h2><p class="muted">選 2 到 4 個人，一台手機輪流答。每個人 ${Games.N.battle} 題，題目從自己學過的字出（和複習一樣的題目），所以大人小孩都公平。</p><ul class="bt-people">${rows}</ul>${ready.length < 2 ? `<p class="warn">要有兩個人都選好每日新字的程度和領域，才能對戰。到「家長」新增家人，或請家人先學幾個字。</p>` : ""}<div class="actions"><button type="button" class="big" data-bt-start${can ? "" : " disabled"}>${icon("play")}開始對戰</button></div></section></div>`;
    main.querySelectorAll("[data-bt-pick]").forEach(
      (box) =>
        (box.onchange = () => {
          if (box.checked) gv.pick.add(box.dataset.btPick);
          else gv.pick.delete(box.dataset.btPick);
          battleSetup();
          const again = main.querySelector(`[data-bt-pick="${box.dataset.btPick}"]`);
          if (again) again.focus();
        }),
    );
    main.querySelectorAll("[data-bt-start]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const ids = state.students.map((s) => s.id).filter((id) => gv.pick.has(id));
          if (ids.length < 2) throw Error("至少要兩個人才能對戰。");
          const now = new Date();
          const speech = speechReady();
          gv.players = ids.map((sid) => ({ sid, qs: Games.battleSet(state, sid, Games.N.battle, now, Math.random, speech) || [], score: 0, answers: [] }));
          const short = gv.players.find((x) => x.qs.length < Games.N.battle);
          if (short) throw Error(`${state.students.find((s) => s.id === short.sid).name}的字還不夠出 ${Games.N.battle} 題。`);
          gv.t = 0;
          gv.stage = "turn";
          battleView();
        })),
    );
  }
  function battleEnd() {
    const P = gv.players;
    if (!gv.ended) {
      gv.ended = true;
      try {
        mutate((s) => {
          for (const p of P) Games.finish(s, p.sid, "battle", null, "battle", new Date());
        });
      } catch (e) {
        notice(e.message, true);
      }
      const st = currentStudent();
      if (st) settleQuests(st);
    }
    const top = Math.max(...P.map((p) => p.score));
    const winners = P.filter((p) => p.score === top);
    const name = (sid) => state.students.find((s) => s.id === sid).name;
    const title = winners.length === P.length ? "平手！大家一樣多分" : winners.length > 1 ? `${winners.map((w) => name(w.sid)).join("、")}平手！` : `${name(winners[0].sid)}贏了！`;
    const sortedP = P.slice().sort((a, b) => b.score - a.score);
    const places = Cheer.ranks(sortedP.map((p) => p.score));
    const firstEnd = !gv.endShown;
    const rank = sortedP
      .map((p, idx) => {
        const s = state.students.find((x) => x.id === p.sid);
        const miss = p.answers.filter((a) => !a.ok);
        const pl = places[idx];
        const best = p.run ? p.run.best : 0;
        return `<li class="${p.score === top ? "is-win" : ""}">${avatar(s, "lg")}<span class="bt-rank-name"><b>${E(s.name)}${p.score === top ? `<span class="bt-crown" aria-label="第一名">${icon("trophy")}</span>` : ""}</b>${best >= 3 ? `<span class="bt-best">${icon("flame")}最多連續答對 ${best} 題</span>` : ""}<small>${miss.length ? `答錯的字：${miss.map((a) => `<span lang="en">${E(a.word)}</span>`).join("、")}${miss.some((a) => !a.fresh) ? "（回到要複習的字）" : ""}` : "全部答對！"}</small></span><span class="bt-rank-score">${pl.medal ? `<span class="bt-medal">${Art.medal(pl.medal, `第 ${pl.place} 名，${pl.medalName}`, firstEnd && motion())}</span>` : ""}<span><b>${p.score}</b> / ${Games.N.battle}</span></span></li>`;
      })
      .join("");
    main.innerHTML = `<div class="gm-page">${gameTop("battle")}<section class="card gm-end bt-end" aria-labelledby="gm-end-title"><div class="gm-end-hero">${Art.mascot("cheer")}<h2 id="gm-end-title" tabindex="-1">${E(title)}</h2></div><ol class="bt-rank">${rank}</ol><div class="actions center"><button type="button" class="big" data-gm-again>${icon("refresh")}同樣的人再玩一次</button><button type="button" class="secondary" data-bt-setup>${icon("family")}換人玩</button><a class="button quiet" href="#play">玩別的遊戲</a></div></section></div>`;
    gv.endShown = true;
    if (firstEnd) party(main.querySelector(".gm-end-hero"), onceFrom(gv, "party", Cheer.PARTY), 30);
    bindGameEnd(main);
    main.querySelectorAll("[data-gm-again]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const pick = gv.pick;
          const st = currentStudent();
          gv = newGame("battle", st, { pick });
          gv.stage = "setup";
          battleView();
          const start = main.querySelector("[data-bt-start]");
          if (start && !start.disabled) start.click();
        })),
    );
    main.querySelectorAll("[data-bt-setup]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const st = currentStudent();
          gv = newGame("battle", st, { pick: gv.pick });
          battleView();
        })),
    );
  }

  // ---------- 字母方塊（字母拼拼看、看圖猜字共用，2026-11-28） ----------
  // r.tiles：打亂的字母（只有這個字自己的字母）。點下面的字母放進第一個空格；點上面的格子把字母拿回去（提示給的不能拿）。
  // 格子填滿就檢查：對了給星星（沒用提示、沒排錯 3 顆；每用一個提示或排錯一次少一顆，最少 1 顆）；錯了格子晃一下、字母退回去，
  // 錯 3 次就看答案（0 顆星，這個字回到要複習的字裡）。也可以用鍵盤打字母、Backspace 拿回去。
  const TILE_TRIES = 3;
  const tileCur = (r) => ({ k: r.k, slots: Array(r.word.length).fill(null), lock: Array(r.word.length).fill(false), tries: 0, hints: 0, done: false, stars: 0, gaveUp: false, shake: false, zh: false });
  function tileBoardHTML(r, cur) {
    const word = r.word.toLowerCase();
    const used = new Set(cur.slots.filter((t) => t !== null));
    const slots = cur.slots
      .map((t, i) => {
        const ch = cur.done ? word[i] : t === null ? "" : r.tiles[t];
        const cls = `lt-slot${ch ? " is-full" : ""}${cur.lock[i] ? " is-lock" : ""}${cur.done ? (cur.gaveUp ? " is-shown" : " is-right") : ""}`;
        return `<button type="button" class="${cls}" data-lt-slot="${i}" aria-label="第 ${i + 1} 格${ch ? "：" + ch : "，空的"}${cur.lock[i] ? "（提示）" : ""}"${cur.done || cur.lock[i] || t === null ? " disabled" : ""}>${E(ch)}</button>`;
      })
      .join("");
    const bank = r.tiles
      .map((ch, i) => `<button type="button" class="lt-tile" data-lt-tile="${i}" aria-label="字母 ${ch}"${used.has(i) || cur.done ? " disabled" : ""}>${used.has(i) ? "" : E(ch)}</button>`)
      .join("");
    return `<div class="lt-board${cur.shake ? " is-shake" : ""}" lang="en"><div class="lt-slots" role="group" aria-label="${word.length} 個字母的格子">${slots}</div>${cur.done ? "" : `<div class="lt-bank" role="group" aria-label="可以用的字母">${bank}</div>`}</div><p class="lt-msg" role="status" lang="zh-Hant">${E(cur.msg || "")}</p>`;
  }
  // 給一個字母：放在第一個還沒對的格子，鎖住
  function tileHint(r, cur) {
    const word = r.word.toLowerCase();
    const at = cur.slots.findIndex((t, i) => !cur.lock[i] && (t === null || r.tiles[t] !== word[i]));
    if (at < 0) return false;
    cur.slots[at] = null;
    const used = new Set(cur.slots.filter((t) => t !== null));
    let ti = r.tiles.findIndex((c, i) => c === word[at] && !used.has(i));
    if (ti < 0) {
      const j = cur.slots.findIndex((t, i) => t !== null && !cur.lock[i] && r.tiles[t] === word[at]);
      if (j < 0) return false;
      ti = cur.slots[j];
      cur.slots[j] = null;
    }
    cur.slots[at] = ti;
    cur.lock[at] = true;
    cur.hints += 1;
    return true;
  }
  // 方塊的操作；填滿時呼叫 check。redraw：重畫這一題；solved(ok)：答對或看答案
  function bindTiles(root, r, cur, redraw, solved) {
    const check = () => {
      const typed = cur.slots.map((t) => r.tiles[t]).join("");
      if (Games.tilesCheck(typed, r.word)) {
        cur.done = true;
        cur.stars = Math.max(1, 3 - cur.hints - cur.tries);
        solved(true);
        return;
      }
      cur.tries += 1;
      if (cur.tries >= TILE_TRIES) {
        cur.done = true;
        cur.gaveUp = true;
        cur.stars = 0;
        solved(false);
        return;
      }
      cur.slots = cur.slots.map((t, i) => (cur.lock[i] ? t : null));
      cur.shake = true;
      cur.msg = `不是這個字，再試一次（還可以試 ${TILE_TRIES - cur.tries} 次）。`;
      redraw();
    };
    const place = (ti) => {
      if (cur.done || cur.slots.includes(ti)) return false;
      const at = cur.slots.indexOf(null);
      if (at < 0) return false;
      cur.slots[at] = ti;
      cur.shake = false;
      cur.msg = "";
      if (!cur.slots.includes(null)) check();
      else redraw(`[data-lt-tile]:not(:disabled)`);
    };
    const back = (si) => {
      if (cur.done || cur.lock[si] || cur.slots[si] === null) return false;
      cur.slots[si] = null;
      cur.shake = false;
      redraw(`[data-lt-tile]:not(:disabled)`);
    };
    root.querySelectorAll("[data-lt-tile]").forEach((b) => (b.onclick = safe(() => place(Number(b.dataset.ltTile)))));
    root.querySelectorAll("[data-lt-slot]").forEach((b) => (b.onclick = safe(() => back(Number(b.dataset.ltSlot)))));
    root.querySelectorAll("[data-lt-hint]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          if (cur.done || !tileHint(r, cur)) return;
          cur.shake = false;
          if (!cur.slots.includes(null)) check();
          else redraw();
        })),
    );
    root.querySelectorAll("[data-lt-clear]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          if (cur.done) return;
          cur.slots = cur.slots.map((t, i) => (cur.lock[i] ? t : null));
          cur.shake = false;
          redraw();
        })),
    );
    root.querySelectorAll("[data-lt-give]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          if (cur.done) return;
          cur.done = true;
          cur.gaveUp = true;
          cur.stars = 0;
          solved(false);
        })),
    );
    keysWhile(root, (e) => {
      if (cur.done) return;
      if (/^[a-zA-Z]$/.test(e.key)) {
        const ch = e.key.toLowerCase();
        const used = new Set(cur.slots.filter((t) => t !== null));
        const ti = r.tiles.findIndex((c, i) => c === ch && !used.has(i));
        if (ti >= 0) {
          e.preventDefault();
          place(ti);
        }
      } else if (e.key === "Backspace") {
        for (let i = cur.slots.length - 1; i >= 0; i--)
          if (cur.slots[i] !== null && !cur.lock[i]) {
            e.preventDefault();
            back(i);
            break;
          }
      }
    });
  }
  const tileTools = (cur, extra = "") =>
    cur.done ? "" : `<div class="actions lt-tools">${extra}<button type="button" class="secondary" data-lt-hint>${icon("bulb")}給一個字母</button><button type="button" class="quiet" data-lt-clear>${icon("refresh")}清除</button><button type="button" class="quiet" data-lt-give>看答案</button></div>`;
  // 答完一題的結果（兩個遊戲共用）
  function tileResultHTML(r, cur) {
    if (!cur.done) return "";
    const ok = !cur.gaveUp;
    return `<div class="lt-result ${ok ? "is-right" : "is-miss"}" role="status">${ok ? `${cheerHTML(cur.cheer, { fresh: cur.cheerNew })}${starRow(cur.stars)}` : "<p><b>答案是這個字。</b></p>"}<p class="gm-word"><span lang="en">${E(r.word)}</span>${speakButton(r.word)}<span class="gm-word-zh">${E(r.zh)}</span>${r.pos ? `<span class="pos">${E(r.pos)}</span>` : ""}</p>${r.example ? `<p class="gm-ex" lang="en">${E(r.example)}</p>${r.example_zh ? `<p class="gm-ex-zh">${E(r.example_zh)}</p>` : ""}` : ""}${ok || r.fresh ? "" : '<p class="muted">這個字會回到要複習的字裡。</p>'}</div>`;
  }
  // 答對或看答案以後：記下來、稱讚、星星
  function tileSettle(r, cur, ok, view) {
    gv.results.push({ k: r.k, word: r.word, zh: r.zh, ok, stars: cur.stars, fresh: r.fresh });
    const facts = gamePractice(gv.sid, r.k, ok);
    gv.run = gv.run || cheerRun();
    // 三顆星（沒用提示、沒排錯）有自己的說法；其他照真的發生的事說（排錯過再排對、上次錯的字……）
    const perfect = ok && cur.hints === 0 && cur.tries === 0;
    cur.cheer = cheerNext(
      gv.run,
      ok,
      perfect
        ? { only: true, pool: cheerTone() === "adult" ? ["一次就拼對了！", "沒用提示就拼對了。"] : ["沒用提示就拼對了！", "一個字母都沒放錯！", "全部自己拼出來了！"] }
        : { retry: cur.tries > 0, kind: cur.tries ? "right" : "spell", facts, at: { i: gv.i, n: gv.rounds.length } },
    );
    cur.cheerNew = Boolean(cur.cheer);
    view();
    showNext();
    if (cur.cheer && (cur.stars === 3 || cur.cheer.level >= 2)) confetti(main.querySelector(".lt-result"), cur.cheer.level >= 3 ? 30 : 20);
    if (cur.cheer) penMark();
    cur.cheerNew = false;
    if (ok) speak(r.word);
  }

  // ---------- 字母拼拼看 ----------
  function lettersView() {
    const R = gv.rounds;
    if (R.length < 3) {
      main.innerHTML = notEnoughHTML("letters");
      return;
    }
    const total = gv.results.reduce((n, x) => n + x.stars, 0);
    if (gv.i >= R.length) return tileEnd("letters", total);
    const r = R[gv.i];
    const cur = gv.cur.k === r.k ? gv.cur : (gv.cur = tileCur(r));
    const draw = (focus) => {
      const stars = gv.results.reduce((n, x) => n + x.stars, 0);
      main.innerHTML = `<div class="gm-page">${gameTop("letters", countChip(gv.i, R.length) + `<span class="gm-score${cur.cheerNew ? " is-bump" : ""}">${icon("star")}${stars} 顆星</span>`)}<section class="card gm-stage gm-letters" data-key="${E(r.k)}"><p class="gm-ask">${icon("tiles")}把字母排成這個意思的英文字${gameNew(r)}</p><p class="lt-zh">${E(r.zh)}${r.pos ? `<span class="pos">${E(r.pos)}</span>` : ""}</p><p class="lt-listen">${speakButton(r.word, "聽發音")}<small class="muted">（聽發音不扣星星）</small></p>${tileBoardHTML(r, cur)}${tileTools(cur)}${tileResultHTML(r, cur)}${cur.done ? nextBtn(gv.i === R.length - 1) : ""}</section></div>`;
      bindSpeak(main);
      bindTiles(main.querySelector(".gm-letters"), r, cur, draw, (ok) => tileSettle(r, cur, ok, draw));
      main.querySelectorAll("[data-gm-next]").forEach((b) => (b.onclick = safe(next)));
      gameKeys(main.querySelector(".gm-letters"), null, () => (cur.done ? next() : false));
      if (focus) {
        const f = main.querySelector(focus);
        if (f) f.focus({ preventScroll: true });
      }
    };
    const next = () => {
      if (!cur.done) return false;
      gv.i += 1;
      window.scrollTo(0, 0);
      lettersView();
    };
    draw();
  }
  // 字母拼拼看、看圖猜字的結束畫面
  function tileEnd(id, total) {
    const n = gv.rounds.length;
    const max = n * 3;
    const res = gameDone(id, total, id);
    const right = gv.results.filter((x) => x.ok).length;
    main.innerHTML = `<div class="gm-page">${gameTop(id)}${gameEndHTML(id, {
      art: Art.mascot(total >= max * 0.7 ? "cheer" : "hello"),
      tier: Cheer.tier(total, max, cheerTone()),
      streak: gv.run ? gv.run.best : 0,
      title: onceFrom(gv, "title", total === max ? ["每一題都三顆星！", "全部自己拼出來了！"] : total >= max * 0.7 ? ["一個字母一個字母，拼出來了！", "拼出好多個字！"] : right >= n * 0.5 ? ["拼得很好！", "拼出好幾個字了！"] : ["玩完了！", "拼完了，再玩一次會更熟！"]),
      score: `<b>${total}</b> / ${max} 顆星・拼對 ${right} / ${n} 個字`,
      best: res.best,
      newBest: res.newBest,
      bestText: `${res.best} 顆星`,
      words: gv.results,
      extra: id === "letters" ? '<p class="gm-end-tip">拼不出來的時候，先找開頭的字母，或按「聽發音」，邊念邊拼。</p>' : '<p class="gm-end-tip">圖是家長用 ChatGPT 畫、看過才放進來的。想要更多題目，請家長在「準備圖片」多加幾個字。</p>',
    })}</div>`;
    bindGameEnd(main);
  }

  // ---------- 字塊組字 ----------
  // gv.board：{ words, tiles }；gv.solved：Set(第幾個字)；gv.built：點了哪幾塊（id）；gv.hint：提示亮的那一塊
  function chunksView() {
    const B = gv.board;
    if (B.words.length < 3) {
      main.innerHTML = notEnoughHTML("chunks");
      return;
    }
    if (gv.over) return chunksEnd();
    const W = B.words;
    const used = new Set([...gv.built, ...gv.spent]);
    const text = gv.built.map((id) => B.tiles.find((t) => t.id === id).text).join("");
    const clues = W.map((w, i) => {
      const done = gv.solved.has(i);
      const shown = done || gv.gaveUp;
      return `<li class="ck-clue${done ? " is-done" : gv.gaveUp ? " is-miss" : ""}" data-k="${E(w.k)}"><span class="ck-zh">${E(w.zh)}${w.pos ? `<span class="pos">${E(w.pos)}</span>` : ""}${gameNew(w)}</span><span class="ck-ans" lang="en">${shown ? `${E(w.word)}${speakButton(w.word)}` : `${w.word.length} 個字母`}</span>${done ? `<span class="ck-mark">${icon("check")}</span>` : ""}</li>`;
    }).join("");
    const tiles = B.tiles
      .map((t) => `<button type="button" class="ck-tile${gv.hint === t.id ? " is-hint" : ""}" data-ck="${t.id}" lang="en"${used.has(t.id) ? " disabled" : ""}>${used.has(t.id) ? "" : E(t.text)}</button>`)
      .join("");
    const say = gv.say ? `<div class="ck-say" role="status">${gv.say.cheer ? cheerHTML(gv.say.cheer, { fresh: gv.say.fresh }) : `<p>${E(gv.say.text)}</p>`}</div>` : '<div class="ck-say" role="status"></div>';
    main.innerHTML = `<div class="gm-page">${gameTop("chunks", `<span class="gm-count">組出 ${gv.solved.size} / ${W.length} 個字</span>`)}<section class="card gm-stage gm-chunks"><p class="gm-ask">${icon("puzzle")}點字塊組成下面的字（每一塊只能用一次）</p><ol class="ck-clues">${clues}</ol><div class="ck-built${gv.shake ? " is-shake" : ""}" aria-live="polite"><span class="ck-built-text" lang="en">${text ? E(text) : '<span class="muted">點下面的字塊</span>'}</span>${gv.built.length ? `<button type="button" class="quiet small" data-ck-undo>${icon("backspace")}退一塊</button>` : ""}</div><div class="ck-tiles" role="group" aria-label="字塊">${tiles}</div>${say}<div class="actions ck-tools"><button type="button" class="secondary" data-ck-hint>${icon("bulb")}給一個提示</button><button type="button" class="quiet" data-ck-give>看答案</button></div></section></div>`;
    bindSpeak(main);
    const sayNow = (o) => {
      gv.say = o;
    };
    main.querySelectorAll("[data-ck]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const id = b.dataset.ck;
          if (used.has(id)) return;
          gv.built.push(id);
          gv.shake = false;
          gv.hint = null;
          const now = gv.built.map((x) => B.tiles.find((t) => t.id === x).text).join("");
          const hit = W.findIndex((w, i) => !gv.solved.has(i) && w.word.toLowerCase() === now);
          if (hit >= 0) {
            const w = W[hit];
            gv.solved.add(hit);
            gv.spent.push(...gv.built);
            gv.built = [];
            gv.results.push({ k: w.k, word: w.word, zh: w.zh, ok: true, fresh: w.fresh });
            const facts = gamePractice(gv.sid, w.k, true);
            gv.run = gv.run || cheerRun();
            const c = cheerNext(gv.run, true, { facts, pool: cheerTone() === "adult" ? ["組出來了！", "拼對了。"] : ["組出來了！", "拼好了！", "對了，就是這個字！"] });
            sayNow({ cheer: c, fresh: true });
            speak(w.word);
            if (gv.solved.size === W.length) gv.over = true;
            chunksView();
            if (gv.say) gv.say.fresh = false;
            cheerBurst(main.querySelector(".ck-say"), c);
            return;
          }
          if (!W.some((w, i) => !gv.solved.has(i) && w.word.toLowerCase().startsWith(now))) {
            gv.built = [];
            gv.shake = true;
            gv.misses += 1;
            sayNow({ text: `沒有字是 ${now} 開頭的，重新組組看。` });
            if (gv.run) gv.run.miss = true;
          } else sayNow(null);
          chunksView();
        })),
    );
    main.querySelectorAll("[data-ck-undo]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          gv.built.pop();
          gv.shake = false;
          sayNow(null);
          chunksView();
        })),
    );
    main.querySelectorAll("[data-ck-hint]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          // 提示：第一個還沒組出來的字，它的第一塊亮起來（點過的字塊先放回去）
          const i = W.findIndex((w, j) => !gv.solved.has(j));
          if (i < 0) return;
          gv.built = [];
          const spent = new Set(gv.spent);
          const t = B.tiles.find((x) => !spent.has(x.id) && x.text === W[i].parts[0]);
          gv.hint = t ? t.id : null;
          gv.hints += 1;
          sayNow({ text: `提示：「${W[i].zh}」的第一塊亮起來了。` });
          chunksView();
        })),
    );
    main.querySelectorAll("[data-ck-give]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          if (!confirm("看答案以後這一局就結束了，還沒組出來的字會回到要複習的字裡。要看答案嗎？")) return;
          gv.gaveUp = true;
          W.forEach((w, i) => {
            if (gv.solved.has(i)) return;
            gv.results.push({ k: w.k, word: w.word, zh: w.zh, ok: false, fresh: w.fresh });
            gamePractice(gv.sid, w.k, false);
          });
          gv.over = true;
          chunksView();
        })),
    );
  }
  function chunksEnd() {
    const n = gv.board.words.length;
    const right = gv.solved.size;
    const res = gameDone("chunks", right, "chunks");
    main.innerHTML = `<div class="gm-page">${gameTop("chunks")}${gameEndHTML("chunks", {
      art: Art.mascot(right === n ? "cheer" : "hello"),
      tier: Cheer.tier(right, n, cheerTone()),
      streak: gv.run ? gv.run.best : 0,
      streakLabel: (k) => `最多連續組出 <b>${k}</b> 個字`,
      title: onceFrom(gv, "title", right === n ? (gv.hints ? ["全部組出來了！", "每個字都組好了！"] : ["沒用提示就全部組出來了！", "全部自己組出來了！"]) : right >= n * 0.6 ? ["組得很好！", "組出好幾個字了！"] : ["玩完了！", "完成了，再玩一次會更熟！"]),
      score: `組出 <b>${right}</b> / ${n} 個字${gv.hints ? `・用了 ${gv.hints} 個提示` : ""}`,
      best: res.best,
      newBest: res.newBest,
      bestText: `組出 ${res.best} 個字`,
      words: gv.results,
      extra: '<p class="gm-end-tip">很多英文字是一塊一塊組起來的：pro + cure + ment、in + voice。記住常見的字塊，看到新的字也比較好猜。</p>',
    })}</div>`;
    bindGameEnd(main);
  }

  // ---------- 翻卡快速複習 ----------
  // 自己說記不記得：「不記得」回到要複習的字裡（和答錯一樣）；「記得」是自己說的，不算答對、不升級，也沒有獎牌。
  function flashView() {
    const R = gv.rounds;
    if (R.length < 3) {
      main.innerHTML = notEnoughHTML("flash");
      return;
    }
    if (gv.i >= R.length) return flashEnd();
    const r = R[gv.i];
    const cur = gv.cur.k === r.k ? gv.cur : (gv.cur = { k: r.k, flipped: false });
    const yes = gv.results.filter((x) => x.ok).length;
    const no = gv.results.length - yes;
    const back = cur.flipped
      ? `<div class="fc-back"><p class="fc-zh">${E(r.zh)}${r.pos ? `<span class="pos">${E(r.pos)}</span>` : ""}</p>${r.definition ? `<p class="fc-def" lang="en">${E(r.definition)}</p>` : ""}${r.example ? `<p class="gm-ex" lang="en">${E(r.example)}${speakButton(r.example, "聽例句")}</p>${r.example_zh ? `<p class="gm-ex-zh">${E(r.example_zh)}</p>` : ""}` : ""}</div><p class="gm-ask fc-ask">你剛剛想到的意思對嗎？</p><div class="actions fc-acts"><button type="button" class="big" data-fc="yes">${icon("check")}記得</button><button type="button" class="big secondary" data-fc="no">${icon("refresh")}不記得</button></div>`
      : `<div class="actions fc-acts"><button type="button" class="big" data-fc-flip>${icon("flip")}想好了，翻面</button></div>`;
    main.innerHTML = `<div class="gm-page">${gameTop("flash", countChip(gv.i, R.length, "張") + `<span class="gm-count">記得 ${yes}・不記得 ${no}</span>`)}<section class="card gm-stage gm-flash" data-key="${E(r.k)}"><p class="gm-ask">${icon("flip")}先在心裡想這個字的意思，再翻面看${gameNew(r)}</p><div class="fc-card${cur.flipped ? " is-flipped" : ""}"><p class="fc-word" lang="en">${E(r.word)}</p><p class="fc-say">${speakButton(r.word)}</p>${back}</div></section></div>`;
    bindSpeak(main);
    const flip = () => {
      if (cur.flipped) return false;
      cur.flipped = true;
      flashView();
      const b = main.querySelector('[data-fc="yes"]');
      if (b) b.focus({ preventScroll: true });
    };
    const mark = (ok) => {
      if (!cur.flipped) return false;
      gv.results.push({ k: r.k, word: r.word, zh: r.zh, ok, fresh: r.fresh, self: true });
      if (!ok) gamePractice(gv.sid, r.k, false);
      gv.i += 1;
      flashView();
      const f = main.querySelector("[data-fc-flip]");
      if (f) f.focus({ preventScroll: true });
    };
    main.querySelectorAll("[data-fc-flip]").forEach((b) => (b.onclick = safe(flip)));
    main.querySelectorAll("[data-fc]").forEach((b) => (b.onclick = safe(() => mark(b.dataset.fc === "yes"))));
    keysWhile(main.querySelector(".gm-flash"), (e) => {
      if (e.key === " " || e.key === "Enter") {
        const t = e.target;
        if (t && /^(BUTTON|A)$/.test(t.tagName)) return;
        if (flip() !== false) e.preventDefault();
      } else if (e.key === "1" || e.key === "ArrowRight") {
        if (mark(true) !== false) e.preventDefault();
      } else if (e.key === "2" || e.key === "ArrowLeft") {
        if (mark(false) !== false) e.preventDefault();
      }
    });
  }
  function flashEnd() {
    const n = gv.rounds.length;
    const yes = gv.results.filter((x) => x.ok).length;
    gameDone("flash");
    const words = gv.results
      .map(
        (w) =>
          `<li class="${w.ok ? "is-ok" : "is-miss"}"><span class="gm-end-mark" aria-hidden="true">${icon(w.ok ? "check" : "refresh")}</span><span class="gm-end-w" lang="en">${E(w.word)}</span>${speakButton(w.word)}<span class="gm-end-zh">${E(w.zh || "")}</span><span class="gm-end-note">${w.ok ? "記得" : w.fresh ? "新字，還沒開始學" : "回到要複習的字裡"}</span></li>`,
      )
      .join("");
    main.innerHTML = `<div class="gm-page">${gameTop("flash")}<section class="card gm-end fc-end" aria-labelledby="gm-end-title"><div class="gm-end-hero"><div class="gm-end-pics">${Art.mascot("proud")}</div><h2 id="gm-end-title" tabindex="-1">${E(onceFrom(gv, "title", [`${n} 張都翻完了！`, "全部翻完了！", "翻完了，辛苦了！"]))}</h2><p class="gm-end-score">記得 <b>${yes}</b> 個・不記得 <b>${n - yes}</b> 個</p><p class="gm-end-best">「記得」是你自己說的，不算答對；想確定有沒有記住，可以玩別的遊戲考考自己。</p></div><h3 class="gm-end-h">這一次的卡</h3><ul class="gm-end-words">${words}</ul><div class="actions center"><button type="button" class="big" data-gm-again>${icon("refresh")}再翻一次</button><a class="button secondary" href="#play">玩別的遊戲</a></div></section></div>`;
    bindGameEnd(main);
  }

  // ---------- 闖關挑戰 ----------
  // 三顆愛心，答錯一題少一顆，沒有愛心就結束；每答對 5 題過一關。題目和複習一樣。
  const LIVES = 3;
  const LEVEL = 5;
  function survivalView() {
    const Q = gv.rounds;
    if (!Q.length) {
      main.innerHTML = notEnoughHTML("survival");
      return;
    }
    const right = gv.results.filter((x) => x.ok).length;
    const lost = gv.results.length - right;
    const lives = LIVES - lost;
    if (gv.over) return survivalEnd();
    const q = Q[gv.i];
    const hearts = `<span class="sv-hearts" role="img" aria-label="還有 ${lives} 顆愛心">${Array.from({ length: LIVES }, (_, i) => `<span class="sv-heart${i < lives ? "" : " is-off"}${q && q.result && !q.result.correct && i === lives ? " is-lost" : ""}">${icon("heart")}</span>`).join("")}</span>`;
    const level = Math.floor(right / LEVEL) + 1;
    const last = lives <= 0 || gv.i === Q.length - 1;
    const levelUp = q.result && q.result.correct && right % LEVEL === 0;
    const fb = q.result
      ? `<div class="${q.result.correct ? "success has-cheer" : "warn"} bt-feedback sv-feedback" role="status">${q.result.correct ? cheerHTML(q.cheer, { fresh: q.cheerNew }) : `<strong>答錯了，少一顆愛心。</strong>`}${levelUp ? `<p class="sv-level-up">${icon("flag")}過了第 ${level - 1} 關！</p>` : ""}<p class="gm-word"><span lang="en">${E(q.word)}</span>${speakButton(q.word)}<span class="gm-word-zh">${E(q.zh)}</span></p>${lives <= 0 ? "<p><b>愛心用完了，看看闖到哪裡。</b></p>" : ""}</div>${nextBtn(last)}`
      : "";
    main.innerHTML = `<div class="gm-page">${gameTop("survival", `${hearts}<span class="gm-count">第 ${level} 關</span>${scoreChip(right, "答對", Boolean(q.cheerNew))}`)}<article class="card gm-stage vocab-question sv-q" data-type="${q.type}" data-key="${E(q.key)}"><p class="q-label">${E(q.title)}${gameNew(q)}</p><div>${questionHTML(q)}</div>${answersHTML(q)}${fb}</article></div>`;
    bindSpeak(main);
    const answer = (choice, typed) => {
      if (q.result) return false;
      if (q.type === "spell" && !String(typed || "").trim()) throw Error("請先拼出這個字。");
      const correct = q.type === "spell" ? L.Vocab.checkSpelling(typed, q.word) : choice === q.answer;
      q.result = { correct, chosen: choice, typed: typed || "" };
      gv.results.push({ k: q.key, word: q.word, zh: q.zh, ok: correct, fresh: q.fresh });
      const facts = gamePractice(gv.sid, q.key, correct);
      gv.run = gv.run || cheerRun();
      q.cheer = cheerNext(gv.run, correct, { kind: q.type === "spell" ? "spell" : "right", facts });
      q.cheerNew = Boolean(q.cheer);
      survivalView();
      showNext();
      const r2 = gv.results.filter((x) => x.ok).length;
      if (correct && r2 % LEVEL === 0) confetti(main.querySelector(".sv-feedback"), 24);
      else cheerBurst(main.querySelector(".sv-feedback"), q.cheer);
      if (q.cheer) penMark();
      q.cheerNew = false;
    };
    main.querySelectorAll("[data-choice]").forEach((b) => (b.onclick = safe(() => answer(Number(b.dataset.choice)))));
    const form = $("#spell-form");
    if (form) {
      form.onsubmit = safe((e) => {
        e.preventDefault();
        answer(null, $("#spell-input").value);
      });
      if (!q.result) setTimeout(() => $("#spell-input") && $("#spell-input").focus({ preventScroll: true }), 0);
    }
    const next = () => {
      if (!q.result) return false;
      if (lives <= 0 || gv.i >= Q.length - 1) gv.over = true;
      else gv.i += 1;
      window.scrollTo(0, 0);
      survivalView();
      const nq = gv.rounds[gv.i];
      if (!gv.over && nq && nq.type === "listen" && !nq.result) speak(nq.word);
    };
    main.querySelectorAll("[data-gm-next]").forEach((b) => (b.onclick = safe(next)));
    gameKeys(main.querySelector(".sv-q"), q.options ? (i) => (i < q.options.length ? answer(i) : false) : null, next);
  }
  function survivalEnd() {
    const right = gv.results.filter((x) => x.ok).length;
    const all = gv.results.length >= gv.rounds.length && gv.results.length - right < LIVES;
    const res = gameDone("survival", right, "survival");
    const t = Cheer.steps(right, [6, 12, 20]);
    main.innerHTML = `<div class="gm-page">${gameTop("survival")}${gameEndHTML("survival", {
      art: Art.mascot(right >= 12 ? "cheer" : right >= 6 ? "proud" : "hello"),
      tier: t,
      streak: gv.run ? gv.run.best : 0,
      title: onceFrom(gv, "title", all ? ["全部闖完了！", `${gv.rounds.length} 題都闖完了！`] : right >= 20 ? ["闖了好遠好遠！", `闖過 ${right} 題！`] : right >= 12 ? ["闖得好遠！", `闖過 ${right} 題！`] : right >= 6 ? ["闖得不錯！", "過了好幾關！"] : ["挑戰完成！", "再挑戰一次，會闖得更遠！"]),
      score: `答對 <b>${right}</b> 題・闖到第 ${Math.floor(right / LEVEL) + 1} 關`,
      best: res.best,
      newBest: res.newBest,
      bestText: `答對 ${res.best} 題`,
      words: gv.results,
      extra: `<p class="gm-end-tip">獎牌：答對 6 題銅牌、12 題銀牌、20 題金牌。每答對 ${LEVEL} 題過一關。</p>`,
    })}</div>`;
    bindGameEnd(main);
  }

  // ---------- 看圖猜字（只給小孩） ----------
  // 圖：孩子學的字（入門、常用程度）的內建圖（用 ChatGPT 一次畫好、人工看過，js/pics-manifest.js），不用家長準備；
  // 家長也可以自己加圖（選用，確認過才出題），同一個字兩種都有時用自己加的。只出有圖的字；不夠 3 個字時說明怎麼辦。
  function pictureLoad(g) {
    const built = L.Pics ? L.Pics.builtins() : {};
    const mine = L.Pics && L.Pics.available() ? L.Pics.list().catch(() => []) : Promise.resolve([]);
    g.urls = [];
    mine
      .then(async (all) => {
        const ok = new Set(all.filter((x) => x.ok).map((x) => x.k));
        const has = (k) => ok.has(k) || Object.prototype.hasOwnProperty.call(built, k);
        g.picCount = Games.pictureCount(g.pool, has);
        const rounds = Games.picture(g.pool, has, Games.N.picture, Math.random);
        let failed = 0;
        for (const r of rounds) {
          let tiles = null;
          try {
            if (ok.has(r.k)) {
              const rec = await L.Pics.get(r.k);
              tiles = rec ? rec.tiles : null;
            } else tiles = await L.Pics.builtinTiles(built[r.k]);
          } catch (_) {
            tiles = null;
          }
          r.urls = tiles && tiles.length === 4 ? tiles.map((b) => URL.createObjectURL(b)) : [];
          if (!r.urls.length) failed += 1;
          g.urls.push(...r.urls);
        }
        g.rounds = rounds.filter((r) => r.urls.length === 4);
        if (failed && g.rounds.length < 3) g.picError = "圖片載入不了。請確認網路連線，再試一次。";
      })
      .catch((e) => {
        g.picError = e.message;
        g.rounds = [];
      })
      .finally(() => {
        g.loading = false;
        if (gv === g && L.Router.current() === "play/picture") pictureView();
      });
  }
  function pictureView() {
    if (gv.loading) {
      main.innerHTML = `<div class="gm-page">${gameTop("picture")}<section class="card gm-stage"><p class="muted">${icon("image")}正在拿圖片……</p></section></div>`;
      return;
    }
    const R = gv.rounds || [];
    if (gv.picError || R.length < 3) {
      const locked = Lock.required();
      const again = gv.picError ? `<button type="button" data-pc-again>${icon("refresh")}再試一次</button>` : "";
      main.innerHTML = `${gameTop("picture")}<div class="empty">${Art.mascot("think")}<h2>${gv.picError ? "沒辦法拿到圖片" : "還不夠圖片玩這個遊戲"}</h2><p class="muted">${gv.picError ? E(gv.picError) : `要有 3 個以上有圖的字（你的字裡現在有 ${gv.picCount || 0} 個）。內建的圖是每個領域入門和常用程度的字；選內建的領域、多學幾個字就能玩。`}</p><div class="actions center">${again}<a class="button${again ? " secondary" : ""}" href="#play">玩別的遊戲</a><a class="button quiet" href="${locked ? unlockHref("pics") : "#pics"}">${locked ? icon("lock") : icon("image")}看看有哪些圖（家長）</a></div></div>`;
      main.querySelectorAll("[data-pc-again]").forEach(
        (b) =>
          (b.onclick = safe(() => {
            const st = currentStudent();
            if (!st) return;
            dropGameUrls(gv);
            gv = newGame("picture", st);
            pictureView();
          })),
      );
      return;
    }
    const total = gv.results.reduce((n, x) => n + x.stars, 0);
    if (gv.i >= R.length) return tileEnd("picture", total);
    const r = R[gv.i];
    const cur = gv.cur.k === r.k ? gv.cur : (gv.cur = tileCur(r));
    const draw = (focus) => {
      const pics = r.urls.map((u, i) => `<img src="${u}" alt="提示圖 ${i + 1}" width="320" height="320" decoding="async">`).join("");
      const zh = cur.zh || cur.done ? `<p class="lt-zh is-hint">${E(r.zh)}${r.pos ? `<span class="pos">${E(r.pos)}</span>` : ""}</p>` : "";
      const stars = gv.results.reduce((n, x) => n + x.stars, 0);
      main.innerHTML = `<div class="gm-page">${gameTop("picture", countChip(gv.i, R.length) + `<span class="gm-score${cur.cheerNew ? " is-bump" : ""}">${icon("star")}${stars} 顆星</span>`)}<section class="card gm-stage gm-picture" data-key="${E(r.k)}"><p class="gm-ask">${icon("image")}四張圖都和同一個英文字有關，是哪一個字？${gameNew(r)}</p><div class="pc-grid">${pics}</div>${zh}${tileBoardHTML(r, cur)}${tileTools(cur, cur.zh ? "" : `<button type="button" class="secondary" data-pc-zh>${icon("chat")}看中文</button>`)}${tileResultHTML(r, cur)}${cur.done ? nextBtn(gv.i === R.length - 1) : ""}</section></div>`;
      bindSpeak(main);
      const box = main.querySelector(".gm-picture");
      bindTiles(box, r, cur, draw, (ok) => tileSettle(r, cur, ok, draw));
      box.querySelectorAll("[data-pc-zh]").forEach(
        (b) =>
          (b.onclick = safe(() => {
            if (cur.done || cur.zh) return;
            cur.zh = true;
            cur.hints += 1;
            draw();
          })),
      );
      main.querySelectorAll("[data-gm-next]").forEach((b) => (b.onclick = safe(next)));
      gameKeys(box, null, () => (cur.done ? next() : false));
      if (focus) {
        const f = main.querySelector(focus);
        if (f) f.focus({ preventScroll: true });
      }
    };
    const next = () => {
      if (!cur.done) return false;
      gv.i += 1;
      window.scrollTo(0, 0);
      pictureView();
    };
    draw();
  }
  // 離開遊戲時，把圖片的網址收回來
  function dropGameUrls(g) {
    if (g && Array.isArray(g.urls)) for (const u of g.urls) URL.revokeObjectURL(u);
  }

  // ---------- 看圖猜字的圖片（家長，#pics） ----------
  // 內建的圖：孩子學的字（入門、常用程度），用 ChatGPT 一次畫好、每張都看過，看圖猜字自動出題；覺得哪張不對，可以在這台裝置不出這一題。
  // 自己加圖（選用，收起來）：現在學習的孩子的字裡沒有內建圖的字，複製請求 → 貼到 ChatGPT → 匯入 → 看過四張圖都對得上才出題。
  let picsUrls = [];
  let picsActive = null; // 剛按了「複製請求」或「匯入」的字：貼上（⌘V）的圖給這個字
  let picsOwnOpen = false; // 「自己加圖」有沒有打開
  let bankByKey = null;
  function builtinWord(k) {
    if (!bankByKey) {
      bankByKey = new Map();
      for (const d of Daily.builtins()) for (const w of d.words) if (!bankByKey.has(L.Vocab.key(w.word))) bankByKey.set(L.Vocab.key(w.word), w);
    }
    return bankByKey.get(k) || null;
  }
  function picsBuiltinHTML() {
    const list = L.Pics ? L.Pics.builtinList() : [];
    if (!list.length) return `<section class="card pb-card"><h2>${icon("image")}內建的圖</h2><p class="muted">這個版本還沒有內建的圖。</p></section>`;
    const items = list
      .map((x) => {
        const e = builtinWord(x.k);
        const word = e ? e.word : x.k.slice(2);
        return `<li class="pb-item${x.off ? " is-off" : ""}" data-pb-item="${E(x.k)}"><img src="${E(x.src)}" alt="${E(word)} 的四張圖" width="160" height="160" loading="lazy" decoding="async"><div class="pb-word"><b lang="en">${E(word)}</b><span class="pb-zh">${E(e ? e.zh : "")}</span>${x.off ? `<span class="pb-chip">不出題</span>` : ""}</div><button type="button" class="quiet small" data-pb-off="${E(x.k)}" aria-pressed="${x.off ? "true" : "false"}" aria-label="${E(word)}：${x.off ? "恢復出題" : "不要出這題"}">${x.off ? `${icon("refresh")}恢復出題` : `${icon("x")}不要出這題`}</button></li>`;
      })
      .join("");
    return `<section class="card pb-card" aria-labelledby="pb-title"><h2 id="pb-title">${icon("image")}內建的圖（${list.length} 個字）</h2><p class="pb-note">孩子學的字（入門和常用程度）有圖，是用 ChatGPT 一次畫好的，每張都有人看過：四張圖都對得上這個字，圖裡沒有英文字；太抽象、畫不出來的字沒有放。孩子學到這些字（或今天要學），看圖猜字就會出題，不用另外準備。</p><p class="pb-note">覺得哪張不對，按「不要出這題」，這台裝置就不會出這個字。</p><ul class="pb-grid">${items}</ul></section>`;
  }
  function bindPicsBuiltin() {
    main.querySelectorAll("[data-pb-off]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          parentOnly();
          const k = b.dataset.pbOff;
          const off = L.Pics.setOff(k, b.getAttribute("aria-pressed") !== "true");
          notice(off ? "好了，看圖猜字不會出這個字。" : "好了，看圖猜字會再出這個字。");
          picsPage();
          const again = main.querySelector(`[data-pb-off="${CSS.escape(k)}"]`);
          if (again) again.focus({ preventScroll: true });
        })),
    );
    const own = main.querySelector(".pc-own");
    if (own) own.ontoggle = () => (picsOwnOpen = own.open);
  }
  function picsPage() {
    updateStudentChip();
    const head = pageHead("看圖猜字的圖片", "孩子學的字有內建的圖，看圖猜字會自動出題，不用另外準備。", `${icon("image")}看圖猜字`);
    const top = crumbTo("#play/picture", "看圖猜字") + head + `<div class="stack pics-page">${picsBuiltinHTML()}`;
    const own = (body) => `<details class="card pc-own"${picsOwnOpen ? " open" : ""}><summary>${icon("upload")}自己加圖（選用）</summary><div class="pc-own-body">${body}</div></details></div>`;
    const st = currentStudent();
    const ln = st ? Daily.learner(state, st.id) : null;
    const reason = !st
      ? "先選學習的人，才能幫他的字加圖。"
      : L.Profiles.isAdult(st)
        ? "看圖猜字是給小朋友玩的。切換到孩子，才能幫孩子的字加圖。"
        : !ln
          ? `${st.name}還沒選程度和領域。先到每日新字選好，再來加圖。`
          : !L.Pics || !L.Pics.available()
            ? "這個瀏覽器不能存圖片（可能是無痕模式），沒辦法自己加圖；內建的圖還是可以用。"
            : "";
    if (reason) {
      main.innerHTML = top + own(`<p class="muted">${E(reason)}</p>`);
      bindPicsBuiltin();
      return;
    }
    main.innerHTML = top + own(`<p class="muted">${icon("image")}正在讀取圖片……</p>`);
    bindPicsBuiltin();
    const built = L.Pics.builtins();
    const adult = false;
    L.Pics.list()
      .then(async (all) => {
        const have = new Map(all.map((x) => [x.k, x]));
        // 沒有內建圖的字（內建圖關掉的也算），加上已經自己加過圖的字
        const words = (Games.pool(state, st.id, new Date(), 40) || []).filter((w) => Games.spellable(w.entry.word) && (!Object.prototype.hasOwnProperty.call(built, w.k) || have.has(w.k))).slice(0, 40);
        for (const u of picsUrls) URL.revokeObjectURL(u);
        picsUrls = [];
        const tiles = new Map();
        for (const w of words)
          if (have.has(w.k)) {
            const rec = await L.Pics.get(w.k);
            if (rec) {
              const urls = rec.tiles.map((b) => URL.createObjectURL(b));
              picsUrls.push(...urls);
              tiles.set(w.k, urls);
            }
          }
        const box = main.querySelector(".pc-own-body");
        if (L.Router.current() !== "pics" || !box) return;
        const okN = words.filter((w) => have.has(w.k) && have.get(w.k).ok).length;
        const rows = words
          .map((w) => {
            const e = w.entry;
            const rec = have.get(w.k);
            const urls = tiles.get(w.k);
            const stateName = !rec ? "none" : rec.ok ? "ok" : "wait";
            const chip = { none: "還沒有圖", wait: "等你確認", ok: "可以出題" }[stateName];
            const pics = urls ? `<div class="pc-tiles">${urls.map((u, i) => `<img src="${u}" alt="${E(e.word)} 的第 ${i + 1} 張圖" width="160" height="160" decoding="async">`).join("")}</div>` : "";
            const acts =
              stateName === "none"
                ? `<button type="button" class="secondary small" data-pc-copy="${E(w.k)}">${icon("copy")}複製給 ChatGPT 的請求</button><button type="button" class="small" data-pc-pick="${E(w.k)}">${icon("upload")}匯入圖片</button>`
                : stateName === "wait"
                  ? `<p class="pc-ask">四張圖都和「<b lang="en">${E(e.word)}</b>（${E(e.zh)}）」對得上嗎？圖裡沒有英文字母（不然會直接看到答案）？</p><button type="button" class="small" data-pc-ok="${E(w.k)}">${icon("check")}對得上，可以出題</button><button type="button" class="secondary small" data-pc-pick="${E(w.k)}">${icon("upload")}重新匯入</button><button type="button" class="quiet small" data-pc-del="${E(w.k)}">${icon("trash")}刪除</button>`
                  : `<button type="button" class="secondary small" data-pc-pick="${E(w.k)}">${icon("upload")}換圖</button><button type="button" class="quiet small" data-pc-del="${E(w.k)}">${icon("trash")}刪除</button>`;
            return `<li class="pc-row is-${stateName}${picsActive === w.k ? " is-active" : ""}" data-pc-row="${E(w.k)}"><div class="pc-word"><b lang="en">${E(e.word)}</b><span class="pc-zh">${E(e.zh)}</span><span class="pc-chip">${stateName === "ok" ? icon("check") : ""}${chip}</span>${w.fresh ? '<span class="gm-new">新字</span>' : ""}</div>${pics}<div class="pc-acts">${acts}</div><details class="pc-prompt"><summary>看請求的文字</summary><textarea readonly rows="5" aria-label="${E(e.word)} 的請求">${E(L.Pics.prompt(e.word, e.zh, adult))}</textarea></details><input type="file" accept="image/*" multiple hidden data-pc-file="${E(w.k)}"></li>`;
          })
          .join("");
        box.innerHTML = `<p class="pc-intro">${E(st.name)}的字裡，沒有內建圖的字（例如自己建的領域、比較難的字）也可以自己加圖：</p><ol class="pc-steps"><li><b>複製請求</b>：按字旁邊的「複製給 ChatGPT 的請求」。</li><li><b>請 ChatGPT 畫</b>：貼到 ChatGPT，它會畫一張四格圖。</li><li><b>匯入</b>：下載那張圖，按「匯入圖片」選它（也可以直接貼上）。App 會切成四張；四張分開的圖也可以一次選四張。</li><li><b>看一看</b>：四張圖都對得上這個字、圖裡沒有英文字母，就按「對得上，可以出題」。</li></ol><p class="pc-note">${icon("shield")}自己加的圖只存在這台裝置，不會上傳，也不在資料備份裡；換裝置要重新匯入。清除資料時會一起刪掉。</p><p class="pc-count">自己加的圖：<b>${okN}</b> 個字可以出題。</p>${words.length ? `<ul class="pc-list">${rows}</ul>` : `<p class="muted">${E(st.name)}現在的字都有內建的圖，不用自己加。</p>`}`;
        bindPics(words, adult);
      })
      .catch((e) => {
        const box = main.querySelector(".pc-own-body");
        if (L.Router.current() !== "pics" || !box) return;
        box.innerHTML = `<div class="error">${E(e.message)}</div>`;
      });
  }
  function bindPics(words, adult) {
    const find = (k) => words.find((w) => w.k === k);
    const importFor = async (k, files) => {
      const w = find(k);
      if (!w) return;
      notice("正在處理圖片……");
      const tiles = await L.Pics.tilesFrom(files);
      await L.Pics.put({ k, word: w.entry.word, zh: w.entry.zh, tiles, ok: false, at: new Date().toISOString() });
      picsActive = k;
      picsOwnOpen = true;
      notice("匯入好了。看一看四張圖，對得上就按「對得上，可以出題」。");
      picsPage();
    };
    const run = (fn) => (...args) =>
      Promise.resolve()
        .then(() => fn(...args))
        .catch((e) => notice(e.message, true));
    main.querySelectorAll("[data-pc-copy]").forEach(
      (b) =>
        (b.onclick = run(async () => {
          const w = find(b.dataset.pcCopy);
          if (!w) return;
          picsActive = w.k;
          const text = L.Pics.prompt(w.entry.word, w.entry.zh, adult);
          try {
            await navigator.clipboard.writeText(text);
            notice("已複製，貼到 ChatGPT，請它畫圖。畫好以後回來按「匯入圖片」。");
          } catch (_) {
            const row = b.closest(".pc-row");
            const d = row && row.querySelector(".pc-prompt");
            if (d) {
              d.open = true;
              const ta = d.querySelector("textarea");
              ta.focus();
              ta.select();
            }
            notice("沒辦法自動複製：請按 ⌘C（或 Ctrl+C）複製選好的文字。", true);
          }
          main.querySelectorAll(".pc-row").forEach((r) => r.classList.toggle("is-active", r.dataset.pcRow === w.k));
        })),
    );
    main.querySelectorAll("[data-pc-pick]").forEach(
      (b) =>
        (b.onclick = () => {
          picsActive = b.dataset.pcPick;
          const input = main.querySelector(`[data-pc-file="${CSS.escape(b.dataset.pcPick)}"]`);
          if (input) input.click();
        }),
    );
    main.querySelectorAll("[data-pc-file]").forEach(
      (input) =>
        (input.onchange = run(async () => {
          const files = Array.from(input.files || []);
          input.value = "";
          if (files.length) await importFor(input.dataset.pcFile, files);
        })),
    );
    main.querySelectorAll("[data-pc-ok]").forEach(
      (b) =>
        (b.onclick = run(async () => {
          parentOnly();
          await L.Pics.confirm(b.dataset.pcOk);
          notice("好了，看圖猜字會出這個字。");
          picsPage();
        })),
    );
    main.querySelectorAll("[data-pc-del]").forEach(
      (b) =>
        (b.onclick = run(async () => {
          parentOnly();
          const w = find(b.dataset.pcDel);
          if (!confirm(`刪掉「${w ? w.entry.word : ""}」的圖？`)) return;
          await L.Pics.remove(b.dataset.pcDel);
          notice("刪掉了。");
          picsPage();
        })),
    );
    // 直接貼上圖片（⌘V）：給剛剛按了「複製請求」或「匯入」的字
    document.onpaste = (e) => {
      if (L.Router.current() !== "pics" || !picsActive) return;
      const files = Array.from((e.clipboardData && e.clipboardData.files) || []).filter((f) => /^image\//.test(f.type));
      if (!files.length) return;
      e.preventDefault();
      run(importFor)(picsActive, files);
    };
  }

  // ---------- 自選領域：學習者自己新增想學的領域，請 AI 準備字 ----------
  // 三步：1 輸入領域（名稱、想用在哪裡、幾個字、程度）→ 2 請 AI（或 ChatGPT）準備字 → 3 挑要學的字，建立領域。
  // customView 只在畫面的記憶體裡：{ sid, stage: "form" | "ask" | "pick", name, note, count, level,
  //   ran（這一次已經自動請 AI 了）, words, skipped, off（不要的字，第幾個）, only, setup, focus }
  // setup：從「程度和領域」點進來時，畫面上的程度和勾選的領域（還沒儲存也算）。
  let customView = null;
  const newCustomView = (sid, setup = null) => ({
    sid,
    stage: "form",
    name: "",
    note: "",
    count: 20,
    level: "mix",
    ran: false,
    words: [],
    skipped: [],
    off: new Set(),
    only: false,
    setup,
    focus: null,
  });
  const CUSTOM_IDEAS = {
    adult: ["供應鏈", "財務", "行銷", "出國旅行", "醫療"],
    kid: ["恐龍", "太空", "動物", "運動", "做點心"],
  };
  const CUSTOM_LEVELS = { mix: "入門、常用、專業都有", 1: "入門（小孩也懂）", 2: "常用（職場常見）", 3: "專業用語" };
  const customRequest = (v) =>
    L.PromptEngine.dailyWords({ name: v.name, note: v.note, words: [] }, { count: v.count, level: v.level, interests: L.Profiles.interestsOf(currentStudent()) });
  // 「試試看」的領域：先放自己喜歡的事，再放一般的例子
  function customIdeas(st, adult) {
    const taken = new Set(Daily.domains(state).map((d) => d.name.toLowerCase()));
    const list = [...L.Profiles.interestsOf(st), ...(adult ? CUSTOM_IDEAS.adult : CUSTOM_IDEAS.kid)];
    return Array.from(new Set(list)).filter((x) => !taken.has(x.toLowerCase())).slice(0, 6);
  }
  // 「AI、Business、Procurement」；太多時只列前三個
  const listNames = (names) =>
    names.length > 3 ? `${names.slice(0, 3).join("、")} 等 ${names.length} 個領域` : names.join("、");
  // 中文和英文之間留一個空格：「和 AI、Business 輪流挑字」「和半導體輪流挑字」
  const latin = (ch) => /[A-Za-z0-9]/.test(ch || "");
  const between = (before, text, after) =>
    `${before}${latin(text[0]) ? " " : ""}${text}${latin(text[text.length - 1]) ? " " : ""}${after}`;
  function dailyCustom() {
    updateStudentChip();
    const st = currentStudent();
    if (!st) {
      main.innerHTML = whoHTML(true);
      bindWho(main);
      return;
    }
    if (!customView || customView.sid !== st.id) customView = newCustomView(st.id);
    const v = customView;
    const adult = L.Profiles.isAdult(st);
    const head =
      crumbTo("#daily", "每日新字") +
      pageHead(
        "自選一個想學的領域",
        "工作、興趣、出國旅行都可以。輸入領域，AI 會準備這個領域常用的字，每個字都有例句、語塊和造句情境。",
      );
    if (Lock.required()) {
      main.innerHTML = `<div class="daily-custom">${head}<section class="card dc-lock"><h2>${icon("lock")}新增領域要先輸入家長密碼</h2><p>家長輸入密碼以後，就可以新增想學的領域，請 AI 準備字。</p><div class="actions"><a class="button" href="${unlockHref("daily/custom")}">${icon("lock")}輸入家長密碼</a><a class="button quiet" href="#daily">回到每日新字</a></div></section></div>`;
      return;
    }
    const aiOn = AI.enabledFor("dailyWords");
    const tone = Art.tone(v.name);
    const opt = (list, cur) =>
      list.map(([val, label]) => `<option value="${val}"${String(cur) === String(val) ? " selected" : ""}>${label}</option>`).join("");
    const num = (n, done) =>
      `<span class="dc-num${done ? " is-done" : ""}" aria-hidden="true">${done ? icon("check") : n}</span>`;
    // 第 1 步：輸入領域；之後收成一行，可以修改
    const step1 =
      v.stage === "form"
        ? `<section class="card dc-step" aria-labelledby="dc-1"><h2 id="dc-1" class="dc-h" tabindex="-1">${num(1)}想學什麼領域？</h2><form id="dc-form" novalidate><input id="dc-name" class="dc-name" aria-labelledby="dc-1" maxlength="30" autocomplete="off" enterkeyhint="next" placeholder="${adult ? "例如：半導體、醫療、行銷" : "例如：恐龍、太空、做點心"}" value="${E(v.name)}"><div class="dc-ideas" role="group" aria-label="試試看這些領域"><span aria-hidden="true">試試看</span>${customIdeas(currentStudent(), adult).map((x) => `<button type="button" class="dc-idea" data-dc-idea="${E(x)}">${E(x)}</button>`).join("")}</div><div class="fields one"><div><label for="dc-note">想用在哪裡？（選填）</label><input id="dc-note" maxlength="80" autocomplete="off" placeholder="${adult ? "例如：在半導體廠做採購，常和日本供應商開會" : "例如：想看懂恐龍圖鑑"}" value="${E(v.note)}" aria-describedby="dc-note-tip"><p class="field-note" id="dc-note-tip">寫得越具體，AI 挑的字越貼近你要用的地方。</p></div></div><div class="fields dc-opts"><div><label for="dc-count">要幾個字</label><select id="dc-count">${opt([[10, "10 個"], [20, "20 個"], [30, "30 個"]], v.count)}</select></div><div><label for="dc-level">程度</label><select id="dc-level">${opt(Object.entries(CUSTOM_LEVELS), v.level)}</select></div></div><div class="actions"><button type="submit" class="big">${icon("sparkle")}${aiOn ? "請 AI 準備字" : "下一步：交給 ChatGPT"}</button></div></form></section>`
        : `<section class="card dc-step dc-done"><div class="dc-sum">${num(1, true)}<div class="dc-sum-body"><p class="dc-sum-title"><span class="d-domain tone-${tone}">${E(v.name)}</span></p><p class="muted">${v.note ? E(v.note) + "。" : ""}準備 ${v.count} 個字，${CUSTOM_LEVELS[v.level]}。</p></div><button type="button" class="quiet small" id="dc-edit">${icon("edit")}修改</button></div></section>`;
    // 第 2 步：請 AI（或 ChatGPT）準備字；準備好以後收成一行，可以重新準備
    let step2 = "";
    if (v.stage === "ask") {
      request = customRequest(v);
      step2 = `<section class="card dc-step dc-ask tone-${tone}" aria-labelledby="dc-2"><h2 id="dc-2" class="dc-h" tabindex="-1">${num(2)}${aiOn ? "請 AI 準備字" : "交給 ChatGPT 準備字"}</h2>${bridgeHTML("", true, "")}</section>`;
    } else if (v.stage === "pick")
      step2 = `<section class="card dc-step dc-done"><div class="dc-sum">${num(2, true)}<div class="dc-sum-body"><p class="dc-sum-title">準備好 ${v.words.length} 個字</p>${v.skipped.length ? `<p class="muted">重複的字略過了：<span lang="en">${E(v.skipped.join(", "))}</span></p>` : ""}</div><button type="button" class="quiet small" id="dc-redo">${icon("refresh")}重新準備</button></div></section>`;
    // 第 3 步：挑要學的字，選建好以後怎麼挑字，建立領域
    let step3 = "";
    if (v.stage === "pick") {
      const groups = [1, 2, 3]
        .map((n) => {
          const items = v.words.map((w, i) => [w, i]).filter(([w]) => w.level === n);
          if (!items.length) return "";
          return `<section class="dc-level" aria-label="${Daily.WORD_LEVELS[n]}"><h3>${Daily.WORD_LEVELS[n]}<span>${items.length} 個字</span></h3><ul class="dc-words">${items
            .map(
              ([w, i]) =>
                `<li><label class="dc-word"><input type="checkbox" data-dc-word="${i}"${v.off.has(i) ? "" : " checked"}><span class="dc-word-body"><span class="dc-word-head"><strong lang="en">${E(w.word)}</strong>${w.pos ? `<span class="pos">${E(w.pos)}</span>` : ""}<span class="dc-zh">${E(w.zh)}</span></span><span class="dc-ex" lang="en">${E(w.example)}</span>${w.chunks && w.chunks.length ? `<span class="dc-chunks">語塊：<span lang="en">${E(w.chunks.map((c) => c.en).join("、"))}</span></span>` : ""}</span></label></li>`,
            )
            .join("")}</ul></section>`;
        })
        .join("");
      const all = Daily.domains(state);
      const ln = Daily.learner(state, st.id);
      const baseIds = v.setup ? v.setup.domains : ln ? Daily.chosen(state, ln).map((d) => d.id) : all.map((d) => d.id);
      const names = baseIds.map((id) => all.find((d) => d.id === id)).filter(Boolean).map((d) => d.name);
      const mode = names.length
        ? `<fieldset class="dc-mode"><legend>建好以後，每天的字怎麼挑</legend><div class="d-choices dc-mode-choices"><label class="d-choice"><input type="radio" name="dc-only" value="mix"${v.only ? "" : " checked"}><span class="d-choice-body"><b>一起輪流</b><small>${E(between("和", listNames(names), "輪流挑字"))}</small></span></label><label class="d-choice"><input type="radio" name="dc-only" value="only"${v.only ? " checked" : ""}><span class="d-choice-body"><b>只學「${E(v.name)}」</b><small>每天的新字都從這個領域挑</small></span></label></div></fieldset>`
        : "";
      const n = v.words.length - v.off.size;
      step3 = `<section class="card dc-step dc-pick tone-${tone}" aria-labelledby="dc-3"><h2 id="dc-3" class="dc-h" tabindex="-1">${num(3)}挑要學的字</h2><p class="muted dc-lead">不想學的取消勾選。建好以後，在自學頁的「程度和領域」按「修改」，可以改名、管理單字或再加字。</p>${groups}${mode}<div class="actions dc-create"><button type="button" id="dc-create" class="big">${icon("plus")}<span class="dc-create-text"><span>建立「${E(v.name)}」，</span><span id="dc-create-n">加入 ${n} 個字</span></span></button></div></section>`;
    }
    main.innerHTML = `<div class="daily-custom">${head}<div class="stack dc-steps">${step1}${step2}${step3}</div></div>`;
    // 第 1 步
    const form = $("#dc-form");
    if (form) {
      const field = $("#dc-name");
      const clearWarn = () => {
        field.removeAttribute("aria-invalid");
        field.removeAttribute("aria-describedby");
        const w = $("#dc-name-warn");
        if (w) w.remove();
      };
      field.addEventListener("input", clearWarn);
      main.querySelectorAll("[data-dc-idea]").forEach(
        (b) =>
          (b.onclick = () => {
            field.value = b.dataset.dcIdea;
            clearWarn();
            field.focus();
          }),
      );
      form.onsubmit = safe((e) => {
        e.preventDefault();
        parentOnly();
        let name;
        try {
          name = Daily.checkNewDomain(state, field.value);
        } catch (err) {
          let w = $("#dc-name-warn");
          if (!w) {
            w = document.createElement("p");
            w.id = "dc-name-warn";
            w.className = "warn dc-warn";
            w.setAttribute("role", "alert");
            field.insertAdjacentElement("afterend", w);
          }
          w.textContent = /已經有叫/.test(err.message)
            ? `${err.message}。可以回到每日新字，在「程度和領域」勾選它，或換一個名稱。`
            : err.message + "。";
          field.setAttribute("aria-invalid", "true");
          field.setAttribute("aria-describedby", "dc-name-warn");
          field.focus();
          return;
        }
        Object.assign(v, {
          name,
          note: $("#dc-note").value.replace(/\s+/g, " ").trim(),
          count: Number($("#dc-count").value) || 20,
          level: $("#dc-level").value in CUSTOM_LEVELS ? $("#dc-level").value : "mix",
          stage: "ask",
          ran: false,
          words: [],
          skipped: [],
          off: new Set(),
          focus: "dc-2",
        });
        render();
      });
    }
    button("dc-edit", () => {
      v.stage = "form";
      v.focus = "dc-name";
      render();
    });
    // 第 2 步：開啟 AI 自動整理時直接開始（同一次只自動送一次，換頁回來不會再送）
    if (v.stage === "ask") {
      const auto = !v.ran;
      v.ran = true;
      bindBridge((value) => {
        Object.assign(v, { stage: "pick", words: value.words, skipped: value.skipped, off: new Set(), focus: "dc-3" });
        render();
      }, auto);
    }
    button("dc-redo", () => {
      Object.assign(v, { stage: "ask", ran: false, focus: "dc-2" });
      render();
    });
    // 第 3 步
    if (v.stage === "pick") {
      const text = $("#dc-create-n");
      main.querySelectorAll("[data-dc-word]").forEach(
        (b) =>
          (b.onchange = () => {
            const i = Number(b.dataset.dcWord);
            if (b.checked) v.off.delete(i);
            else v.off.add(i);
            text.textContent = `加入 ${v.words.length - v.off.size} 個字`;
          }),
      );
      main.querySelectorAll('input[name="dc-only"]').forEach((r) => (r.onchange = () => (v.only = r.value === "only")));
      button("dc-create", () => {
        parentOnly();
        const words = v.words.filter((_, i) => !v.off.has(i));
        if (!words.length) throw Error("請至少勾選一個字。");
        const ln = Daily.learner(state, st.id);
        const started = Boolean(ln) && !Daily.today(state, st.id).planned;
        const only = Boolean(main.querySelector('input[name="dc-only"][value="only"]:checked'));
        const r = mutate((s) =>
          Daily.addCustomDomain(
            s,
            st.id,
            { name: v.name, note: v.note, words, only, level: v.setup ? v.setup.level : undefined, domains: v.setup ? v.setup.domains : undefined },
            new Date(),
          ),
        );
        customView = null;
        notice(
          `「${r.domain.name}」建好了，加入 ${r.added} 個字。` +
            (started
              ? `今天這一組不變，「再學 ${Daily.SIZE} 個新字」和明天開始${only ? "都從這個領域挑字" : "會輪到這個領域"}。`
              : "今天的新字已經照新的設定排好。"),
        );
        L.Router.go("daily");
      });
    }
    // 換到下一步時，把焦點移到那一步（鍵盤和螢幕閱讀器的使用者知道畫面換了）
    if (v.focus) {
      const el = document.getElementById(v.focus);
      v.focus = null;
      if (el) {
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
      }
    }
  }
  // ---------- 每日新字的領域（家長） ----------
  function dailyDomains() {
    domainReturn = null;
    const list = Daily.domains(state);
    const counts = (d) =>
      [1, 2, 3].map((n) => `${Daily.WORD_LEVELS[n]} ${d.words.filter((w) => w.level === n).length}`).join("、");
    const cards = list
      .map(
        (d) =>
          `<article class="card dd-card tone-${domainTone(d)}"><div class="dd-head"><span class="dd-tab" aria-hidden="true"></span><div class="dd-title"><h2>${E(d.name)}</h2>${d.note ? `<p class="muted">${E(d.note)}</p>` : ""}</div></div><p class="dd-count"><b>${d.words.length}</b> 個字${d.words.length ? `<span class="muted">（${counts(d)}）</span>` : ""}</p><div class="actions"><a class="button" href="#daily/domain/${encodeURIComponent(d.id)}">${icon("list")}單字表</a><button type="button" class="secondary" data-dd-rename="${E(d.id)}" aria-expanded="false">${icon("edit")}改名</button><button type="button" class="quiet" data-dd-delete="${E(d.id)}">${icon("trash")}刪除</button></div><form class="dd-rename" data-dd-form="${E(d.id)}" hidden><div class="fields"><div><label for="dd-name-${E(d.id)}">領域名稱</label><input id="dd-name-${E(d.id)}" maxlength="30" autocomplete="off" value="${E(d.name)}"></div><div><label for="dd-note-${E(d.id)}">說明（選填）</label><input id="dd-note-${E(d.id)}" maxlength="80" autocomplete="off" value="${E(d.note || "")}"></div></div><div class="actions"><button type="submit">${icon("save")}儲存</button><button type="button" class="quiet" data-dd-cancel>取消</button></div></form></article>`,
      )
      .join("");
    const restore = Daily.builtinStatus(state)
      .filter((b) => b.absent || b.missing)
      .map(
        (b) =>
          `<li><span>${b.absent ? `內建的「${E(b.name)}」已經刪除了。` : `「${E(b.name)}」有 ${b.missing} 個內建的字不在單字表裡。`}</span><button type="button" class="secondary small" data-dd-restore="${E(b.id)}">${b.absent ? "加回來" : "補上這些字"}</button></li>`,
      )
      .join("");
    main.innerHTML =
      crumb() +
      pageHead(
        "每日新字的領域",
        "孩子和大人每天從選好的領域學 3 個新字。可以新增領域、改名、刪除，也可以自己加字，或請 AI 幫忙加字。",
        `${icon("pencil")}每日新字`,
      ) +
      `<div class="stack daily-domains"><div class="dd-grid">${cards}</div><form id="dd-add" class="card flat dd-add"><h2>${icon("plus")}新增領域</h2><div class="fields"><div><label for="dd-new-name">領域名稱</label><input id="dd-new-name" maxlength="30" autocomplete="off" placeholder="例如：Travel、Science、Finance"></div><div><label for="dd-new-note">說明（選填）</label><input id="dd-new-note" maxlength="80" autocomplete="off" placeholder="例如：出國旅行會用到的英文"></div></div><div class="actions"><button type="submit">${icon("plus")}新增領域</button></div></form>${restore ? `<section class="card flat dd-restore"><h2>${icon("refresh")}內建的字庫</h2><ul>${restore}</ul></section>` : ""}</div>`;
    main.querySelectorAll("[data-dd-rename]").forEach(
      (b) =>
        (b.onclick = () => {
          const form = main.querySelector(`[data-dd-form="${CSS.escape(b.dataset.ddRename)}"]`);
          form.hidden = !form.hidden;
          b.setAttribute("aria-expanded", String(!form.hidden));
          if (!form.hidden) form.querySelector("input").focus();
          form.querySelector("[data-dd-cancel]").onclick = () => {
            form.hidden = true;
            b.setAttribute("aria-expanded", "false");
            b.focus();
          };
          form.onsubmit = safe((ev) => {
            ev.preventDefault();
            parentOnly();
            const id = b.dataset.ddRename;
            const d = mutate((s) =>
              Daily.editDomain(s, id, { name: $("#dd-name-" + CSS.escape(id)).value, note: $("#dd-note-" + CSS.escape(id)).value }),
            );
            notice(`已改成「${d.name}」。`);
            dailyDomains();
          });
        }),
    );
    main.querySelectorAll("[data-dd-delete]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          parentOnly();
          const d = Daily.getDomain(state, b.dataset.ddDelete);
          if (!confirm(`要刪除「${d.name}」嗎？這個領域的 ${d.words.length} 個字會一起刪除；學過的字、寫過的句子和複習紀錄都會保留。`))
            return;
          mutate((s) => Daily.removeDomain(s, d.id));
          notice(`已刪除「${d.name}」。`);
          dailyDomains();
        })),
    );
    main.querySelectorAll("[data-dd-restore]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          parentOnly();
          const r = mutate((s) => Daily.restoreBuiltin(s, b.dataset.ddRestore));
          notice(`已加回 ${r.added} 個字。`);
          dailyDomains();
        })),
    );
    $("#dd-add").onsubmit = safe((ev) => {
      ev.preventDefault();
      parentOnly();
      const d = mutate((s) => Daily.addDomain(s, { name: $("#dd-new-name").value, note: $("#dd-new-note").value }));
      notice(`已新增「${d.name}」。可以自己加字，或請 AI 幫忙加字。`);
      L.Router.go("daily/domain/" + encodeURIComponent(d.id));
    });
  }
  // 單字的表單（自己加字、修改）
  // 同一家族的字：一行一個「prediction n. 預測」
  const familyLines = (list) => (list || []).map((f) => [f.word, f.pos, f.zh].filter(Boolean).join(" ")).join("\n");
  function parseFamily(text) {
    return String(text || "")
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const m = line.match(/^([A-Za-z][A-Za-z .'’-]*?)\s*[（(]?\s*\b(n|v|vt|vi|adj|adv|phr|prep|conj)\.?\s*[)）]?\s*(.*)$/i);
        if (m) return { word: m[1].trim(), pos: m[2].toLowerCase() + ".", zh: m[3].trim() };
        const n = line.match(/^([A-Za-z][A-Za-z .'’-]*[A-Za-z])\s*(.*)$/);
        if (n) return { word: n[1].trim(), pos: "", zh: n[2].trim() };
        throw Error(`看不懂「${line.slice(0, 30)}」：請寫成「英文 詞性 中文」，例如 prediction n. 預測。`);
      });
  }
  function dailyWordFormHTML(w, id) {
    const v = w || { word: "", pos: "", zh: "", definition: "", example: "", example_zh: "", level: 2, hint: "", phrases: [] };
    const f = (name, label, value, extra = "") =>
      `<div><label for="${id}-${name}">${label}</label><input id="${id}-${name}" value="${E(value)}" autocomplete="off"${extra}></div>`;
    return `<form class="dd-word-form" data-word-form="${id}"><div class="fields">${f("word", "英文單字或片語", v.word, ' lang="en" maxlength="60" autocapitalize="none" spellcheck="false"')}${f("pos", "詞性（選填，例如 n.、v.）", v.pos, ' lang="en" maxlength="20" autocapitalize="none"')}${f("zh", "中文意思", v.zh, ' maxlength="100"')}<div><label for="${id}-level">程度</label><select id="${id}-level">${[1, 2, 3].map((n) => `<option value="${n}"${v.level === n ? " selected" : ""}>${Daily.WORD_LEVELS[n]}</option>`).join("")}</select></div></div><div class="fields one">${f("definition", "英文解釋", v.definition, ' lang="en" maxlength="400"')}${f("example", "英文例句（要用到這個字）", v.example, ' lang="en" maxlength="400"')}${f("example_zh", "例句翻譯（選填）", v.example_zh, ' maxlength="400"')}${f("hint", "造句情境（選填，例如：請供應商在週五前報價）", v.hint, ' maxlength="120"')}<div><label for="${id}-phrases">常見搭配（選填，一行一個，最多 3 個）</label><textarea id="${id}-phrases" lang="en" rows="3" spellcheck="false">${E(v.phrases.join("\n"))}</textarea></div><div><label for="${id}-family">同一家族的字（選填，一行一個，最多 ${Daily.MAX_FAMILY} 個，例如 prediction n. 預測）</label><textarea id="${id}-family" rows="3" spellcheck="false">${E(familyLines(w ? Daily.familyOf(w) : []))}</textarea></div><div><label for="${id}-chunks">常用語塊（選填，進階用，一行一個「英文 = 中文」，最多 ${Daily.MAX_CHUNKS} 個；要換成自己內容的地方寫 someone、something）</label><textarea id="${id}-chunks" rows="4" spellcheck="false">${E((w && Array.isArray(w.chunks) ? w.chunks : w ? Daily.chunksOf(w).filter((c) => c.zh) : []).map((c) => (c.zh ? `${c.en} = ${c.zh}` : c.en)).join("\n"))}</textarea></div></div><div class="actions"><button type="submit">${icon("save")}${w ? "儲存修改" : "加入這個字"}</button>${w ? '<button type="button" class="quiet" data-word-cancel>取消</button>' : ""}</div></form>`;
  }
  function readDailyWordForm(form, id) {
    const val = (name) => form.querySelector(`#${id}-${name}`).value;
    return {
      word: val("word"),
      pos: val("pos"),
      zh: val("zh"),
      definition: val("definition"),
      example: val("example"),
      example_zh: val("example_zh"),
      level: Number(val("level")),
      hint: val("hint"),
      phrases: val("phrases")
        .split(/\n+/)
        .map((x) => x.trim())
        .filter(Boolean),
      family: parseFamily(val("family")),
      chunks: val("chunks")
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [en, ...zh] = line.split(/\s*[=＝｜|]\s*/);
          return { en: en.trim(), zh: zh.join(" ").trim() };
        }),
    };
  }
  function dailyDomain(id) {
    const d = Daily.getDomain(state, id);
    const readOpts = () => ({
      count: Number(($("#dd-count") || {}).value || 20),
      level: ($("#dd-level") || {}).value || "mix",
      interests: L.Profiles.familyInterests(state),
    });
    const prepare = () => {
      const r = L.PromptEngine.dailyWords(Daily.getDomain(state, id), readOpts());
      r.refresh = prepare;
      return r;
    };
    request = L.PromptEngine.dailyWords(d, { count: 20, level: "mix", interests: L.Profiles.familyInterests(state) });
    request.refresh = prepare;
    const groups = [1, 2, 3]
      .map((n) => {
        const words = d.words.filter((w) => w.level === n);
        if (!words.length) return "";
        return `<section class="dd-level" aria-label="${Daily.WORD_LEVELS[n]}"><h3>${Daily.WORD_LEVELS[n]}<span>${words.length} 個字</span></h3><ul class="dd-words">${words
          .map((w) => {
            const k = L.Vocab.key(w.word);
            const fam = Daily.familyOf(w);
            return `<li class="dd-word"><div class="dd-word-head"><strong lang="en">${E(w.word)}</strong>${w.pos ? `<span class="pos">${E(w.pos)}</span>` : ""}<span class="dd-zh">${E(w.zh)}</span>${speakButton(w.word)}</div><p class="dd-ex" lang="en">${exampleHTML(w)}</p>${fam.length ? `<p class="dd-fam">同一家族：<span lang="en">${E(fam.map((f) => f.word + (f.pos ? " " + f.pos : "")).join("、"))}</span></p>` : ""}${(() => {
              const ch = Daily.chunksOf(w).filter((c) => c.zh);
              return ch.length ? `<p class="dd-fam">語塊：<span lang="en">${E(ch.map((c) => c.en).join("、"))}</span></p>` : "";
            })()}<div class="dd-tools"><button type="button" class="quiet small" data-dw-edit="${E(k)}" aria-expanded="false">${icon("edit")}修改</button><button type="button" class="quiet small" data-dw-del="${E(k)}" aria-label="刪除 ${E(w.word)}">${icon("trash")}刪除</button></div><div class="dd-editor" data-dw-editor="${E(k)}" hidden></div></li>`;
          })
          .join("")}</ul></section>`;
      })
      .join("");
    main.innerHTML =
      (domainReturn === "daily" ? crumbTo("#daily", "每日新字") : crumbTo("#daily/domains", "每日新字的領域")) +
      pageHead(E(d.name), `${d.note ? E(d.note) + "。" : ""}共 ${d.words.length} 個字。`, `${icon("pencil")}每日新字`) +
      `<div class="stack daily-domain"><section class="card dd-ai tone-${domainTone(d)}" aria-labelledby="dd-ai-title"><h2 id="dd-ai-title">${icon("sparkle")}請 AI 幫忙加字</h2><p class="muted">AI 會照這個領域列出新的字，附上中文、英文解釋、例句和造句情境。已經有的字會自動略過，加入前可以先看過、取消勾選。</p><div class="fields dd-ai-opts"><div><label for="dd-count">要幾個字</label><select id="dd-count"><option value="10">10 個</option><option value="20" selected>20 個</option><option value="30">30 個</option></select></div><div><label for="dd-level">程度</label><select id="dd-level"><option value="mix" selected>入門、常用、專業都有</option><option value="1">入門（小孩也懂）</option><option value="2">常用（職場常見）</option><option value="3">專業用語</option></select></div></div>${bridgeHTML("交給 ChatGPT 整理", true, "請 AI 整理")}<div id="dd-preview" aria-live="polite"></div></section><details class="card flat dd-manual"${d.words.length ? "" : " open"}><summary>${icon("plus")}自己加一個字</summary>${dailyWordFormHTML(null, "dw-new")}</details><section aria-labelledby="dd-list-title"><div class="section-title"><h2 id="dd-list-title">${icon("list")}單字表</h2></div>${groups || '<p class="muted">還沒有字。可以請 AI 幫忙加字，或自己加一個字。</p>'}</section></div>`;
    bindSpeak();
    const optsChanged = () => {
      request = prepare();
      const box = $("#bridge-prompt");
      if (box) box.value = request.prompt;
    };
    $("#dd-count").onchange = optsChanged;
    $("#dd-level").onchange = optsChanged;
    const showPreview = () => {
      const holder = $("#dd-preview");
      if (!holder) return;
      if (!wordsPreview || wordsPreview.id !== id) {
        holder.innerHTML = "";
        return;
      }
      const { words, skipped } = wordsPreview;
      holder.innerHTML = `<div class="dd-preview"><h3>AI 整理了 ${words.length} 個新字</h3>${skipped.length ? `<p class="muted">已經有的字略過了：<span lang="en">${E(skipped.join(", "))}</span></p>` : ""}<ul class="dd-pick">${words
        .map(
          (w, i) =>
            `<li><label class="check"><input type="checkbox" data-pick-word="${i}" checked><span><strong lang="en">${E(w.word)}</strong>${w.pos ? ` <span class="pos">${E(w.pos)}</span>` : ""} ${E(w.zh)} <span class="badge soft">${Daily.WORD_LEVELS[w.level]}</span><small lang="en">${E(w.example)}</small>${w.family && w.family.length ? `<small class="dd-fam">同一家族：<span lang="en">${E(w.family.map((f) => f.word + (f.pos ? " " + f.pos : "")).join("、"))}</span></small>` : ""}${w.chunks && w.chunks.length ? `<small class="dd-fam">語塊：<span lang="en">${E(w.chunks.map((c) => c.en).join("、"))}</span></small>` : ""}</span></label></li>`,
        )
        .join("")}</ul><div class="actions"><button id="dp-add">${icon("plus")}加入勾選的字</button><button id="dp-cancel" class="quiet">不要了</button></div></div>`;
      button("dp-add", () => {
        parentOnly();
        const picked = Array.from(holder.querySelectorAll("[data-pick-word]:checked"), (x) => words[Number(x.dataset.pickWord)]);
        if (!picked.length) throw Error("請至少勾選一個字。");
        const r = mutate((s) => Daily.addWords(s, id, picked));
        wordsPreview = null;
        dailyDomain(id);
        notice(`已加入 ${r.added.length} 個字${r.skipped.length ? `（${r.skipped.length} 個已經有了）` : ""}。`);
      });
      button("dp-cancel", () => {
        wordsPreview = null;
        showPreview();
      });
    };
    showPreview();
    bindBridge((value) => {
      wordsPreview = { id, words: value.words, skipped: value.skipped };
      showPreview();
      const box = $("#dd-preview");
      if (box) box.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
    });
    const addForm = main.querySelector('[data-word-form="dw-new"]');
    addForm.onsubmit = safe((ev) => {
      ev.preventDefault();
      parentOnly();
      const w = readDailyWordForm(addForm, "dw-new");
      const r = mutate((s) => Daily.addWords(s, id, [w]));
      if (!r.added.length) throw Error(`這個領域已經有 ${w.word.trim()} 了。`);
      dailyDomain(id);
      notice(`已加入 ${r.added[0].word}。`);
    });
    main.querySelectorAll("[data-dw-edit]").forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.dwEdit;
          const holder = main.querySelector(`[data-dw-editor="${CSS.escape(k)}"]`);
          const w = Daily.getDomain(state, id).words.find((x) => L.Vocab.key(x.word) === k);
          if (!holder || !w) return;
          const opening = holder.hidden;
          holder.hidden = !opening;
          b.setAttribute("aria-expanded", String(opening));
          if (!opening) return;
          const fid = "dw-" + Math.random().toString(36).slice(2, 8);
          holder.innerHTML = dailyWordFormHTML(w, fid);
          const form = holder.querySelector("form");
          form.querySelector("input").focus();
          form.querySelector("[data-word-cancel]").onclick = () => {
            holder.hidden = true;
            b.setAttribute("aria-expanded", "false");
            b.focus();
          };
          form.onsubmit = safe((ev) => {
            ev.preventDefault();
            parentOnly();
            const saved = mutate((s) => Daily.editWord(s, id, k, readDailyWordForm(form, fid)));
            dailyDomain(id);
            notice(`已儲存 ${saved.word}。`);
          });
        }),
    );
    main.querySelectorAll("[data-dw-del]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          parentOnly();
          const w = Daily.getDomain(state, id).words.find((x) => L.Vocab.key(x.word) === b.dataset.dwDel);
          if (!w || !confirm(`要從「${d.name}」刪除 ${w.word} 嗎？學過這個字的紀錄和句子都會保留。`)) return;
          mutate((s) => Daily.removeWord(s, id, b.dataset.dwDel));
          dailyDomain(id);
          notice(`已刪除 ${w.word}。`);
        })),
    );
  }
  // 「今天」頁的每日新字：設定好以後放進今天的計畫；還沒設定時放一張介紹卡
  function dailyTodayStep(st, now, late) {
    const ln = Daily.learner(state, st.id);
    if (!ln)
      return {
        side: `<article class="t-card t-side-words t-daily-intro"><p class="t-label">${icon("pencil")}每日新字</p><h3>每天 ${Daily.SIZE} 個新字，用它們造句</h3><p class="t-sub">大人和小孩都可以自學：AI、Business、Procurement，也可以自己加領域。</p><div class="actions"><a class="button secondary small" href="#daily">開始設定 ${icon("arrow")}</a></div></article>`,
      };
    const t = Daily.today(state, st.id, now);
    const set0 = t.sets[0];
    if (!set0.words.length) return {};
    if (t.goal)
      return {
        done: true,
        step: {
          state: "done",
          html: (mark) =>
            `<a class="t-card t-daily is-done" href="#daily"><div class="t-body"><p class="t-label">${mark}${icon("pencil")}每日新字</p><h3>今天的 ${set0.words.length} 個字<span class="one-go">完成了</span></h3><p class="t-sub" lang="en">${set0.words.map((w) => E(w.word)).join(", ")}</p></div>${Art.stamp("完成")}</a>`,
        },
      };
    const written = set0.words.filter((w) => w.sentences.length).length;
    const night = late;
    return {
      pending: !night,
      step: {
        state: night ? "later" : "now",
        html: (mark, cls) =>
          `<article class="t-card t-daily is-${cls}"><div class="t-body"><p class="t-label">${mark}${icon(night ? "moon" : "pencil")}${night ? "明天再練每日新字" : "每日新字"}</p><h3>${written ? `已經寫了 ${written} / ${set0.words.length} 句` : `今天的 ${set0.words.length} 個字等你造句`}</h3><ul class="t-daily-words">${set0.words.map((w) => `<li class="tone-${domainTone(w.domain)}${w.sentences.length ? " is-written" : ""}" lang="en">${E(w.word)}</li>`).join("")}</ul>${night ? `<p class="t-later"><a href="#daily">還是想現在練</a></p>` : `<div class="actions"><button type="button" id="today-daily" class="${cls === "now" ? "big" : "secondary"}">${written ? "繼續造句" : "開始造句"} ${icon("arrow")}</button></div>`}</div></article>`,
      },
    };
  }
  function startDailyToday() {
    const st = currentStudent();
    if (!st) throw Error("請先點選是誰在學習。");
    if (Daily.today(state, st.id).planned) mutate((s) => Daily.start(s, st.id, new Date()));
    dailyView = { sid: st.id, day: Daily.dayKey(new Date()), set: null, step: null, shown: null };
    L.Router.go("daily/today");
  }
  function dailyKidLine(k) {
    const sum = Daily.stats(state, k.id);
    if (!sum) return "";
    return `<p class="kid-daily">${icon("pencil")}每日新字：學過 ${sum.learned} 個字，寫了 ${sum.sentences} 句${sum.streak >= 2 ? `，連續 ${sum.streak} 天` : ""}${sum.goalToday ? "（今天完成了）" : ""}</p>`;
  }
  function studentsManageHTML() {
    const rows = state.students
      .map((st) => {
        const sum = L.Profiles.summary(state, st.id);
        const adult = L.Profiles.isAdult(st);
        return `<div class="manage-row"><div class="manage-main">${avatar(st, "lg")}<div><strong>${E(st.name)}</strong>${roleTag(st)}${state.currentStudent === st.id ? ' <span class="badge soft">目前學生</span>' : ""}<br><small>開始 ${sum.courses} 門課 · 完成 ${sum.concepts} 個概念 · 熟練 ${sum.words} 個單字</small>${L.Profiles.interestsOf(st).length ? `<br><small class="likes-line">${icon("star")}喜歡：${E(L.Profiles.interestsOf(st).join("、"))}</small>` : ""}</div></div><div class="actions"><button class="secondary small" data-rename-student="${E(st.id)}" aria-expanded="false">${icon("edit")}改名</button><button class="secondary small" data-likes-student="${E(st.id)}" aria-expanded="false">${icon("star")}喜歡的事</button><button class="secondary small" data-role-student="${E(st.id)}" data-role="${adult ? "kid" : "adult"}">${icon("family")}${adult ? "改成小孩" : "改成大人"}</button><button class="danger small" data-delete-student="${E(st.id)}">${icon("trash")}刪除</button></div><form class="rename-form" data-rename-form="${E(st.id)}" hidden><label for="rename-${E(st.id)}">新的名字</label><div class="inline-row"><input id="rename-${E(st.id)}" maxlength="20" value="${E(st.name)}" autocomplete="off"><button type="submit">儲存</button><button type="button" class="quiet" data-rename-cancel="${E(st.id)}">取消</button></div></form><form class="rename-form likes-form" data-likes-form="${E(st.id)}" hidden>${likesPickHTML(st, `likes-${st.id}`, `${E(st.name)}喜歡的事`)}<div class="actions"><button type="submit" class="small">${icon("save")}儲存</button><button type="button" class="quiet small" data-likes-cancel="${E(st.id)}">取消</button></div><p class="field-note">寫句子時會提醒${adult ? "" : "孩子"}可以寫這些事；請 AI 整理課程、單字本、準備字或批改句子時，例子會用這些主題（只送出主題，不含名字）。</p></form></div>`;
      })
      .join("");
    return `<section class="card"><h2>${icon("family")}學生管理</h2><p class="muted">課程全家共用，學習進度每個人分開。改名和改身份都不影響進度；刪除學生會一併刪除這位學生所有課程的進度。大人的每日新字從職場常用的字開始，AI 批改也用大人的說法。</p>${rows ? `<div class="manage-list">${rows}</div>` : '<p class="muted">還沒有學生。到「<a href="#student">我的學習</a>」新增名字。</p>'}</section>`;
  }
  function coursesManageHTML() {
    const rows = state.courses
      .map((c) => {
        const d = c.document,
          learners = L.CourseEngine.learners(state, c.id);
        return `<div class="manage-row"><div class="manage-main"><span class="avatar avatar-lg tone-${Art.tone(d.course.title + d.course.subject)}" aria-hidden="true">${icon("book")}</span><div><strong>${E(d.course.title)}</strong><br><small>${E(d.course.subject)} · ${E(d.course.grade)} · ${d.chunks.length} 個概念${learners.length ? " · 學習中：" + E(learners.map((st) => st.name).join("、")) : ""}</small></div></div><div class="actions"><a class="button secondary small" href="#edit/${encodeURIComponent(c.id)}">${icon("pencil")}備課與修改</a><button class="secondary small" data-export="${E(c.id)}">${icon("download")}匯出上課投影片</button><button class="danger small" data-delete-course="${E(c.id)}">${icon("trash")}刪除課程</button></div></div>`;
      })
      .join("");
    return `<section class="card"><h2>${icon("book")}課程管理</h2><p class="muted">「匯出上課投影片」會下載一個 HTML 檔：上課時一張一張播放（可以全螢幕，平板可以左右滑），也可以換成講義列印；沒有安裝 App 的電腦也能開啟。刪除課程會一併刪除所有學生在這門課的進度。</p>${rows ? `<div class="manage-list">${rows}</div>` : '<p class="muted">書架上還沒有課程。</p>'}</section>`;
  }
  function setsManageHTML() {
    const rows = vocabSets()
      .map((set) => {
        const d = set.document;
        return `<div class="manage-row"><div class="manage-main"><span class="avatar avatar-lg tone-${Art.tone(d.set.title)}" aria-hidden="true">${icon("cards")}</span><div><strong>${E(d.set.title)}</strong><br><small>${E(d.set.grade)} · ${d.words.length} 個字</small></div></div><div class="actions"><a class="button secondary small" href="#vocab/edit/${encodeURIComponent(set.id)}">${icon("edit")}修改單字、印練習卷</a></div></div>`;
      })
      .join("");
    return `<section class="card"><h2>${icon("cards")}單字本管理</h2><p class="muted">修改單字、匯出可列印的練習卷，或刪除單字本。刪除單字本不會刪除孩子的練習紀錄。</p>${rows ? `<div class="manage-list">${rows}</div>` : `<p class="muted">還沒有單字本。<a href="#vocab/new">新增單字本</a></p>`}</section>`;
  }
  function bindManagement() {
    main.querySelectorAll("[data-rename-student]").forEach(
      (b) =>
        (b.onclick = () => {
          const form = main.querySelector(
            `[data-rename-form="${CSS.escape(b.dataset.renameStudent)}"]`,
          );
          form.hidden = false;
          b.setAttribute("aria-expanded", "true");
          form.querySelector("input").focus();
        }),
    );
    main.querySelectorAll("[data-rename-cancel]").forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.renameCancel;
          main.querySelector(`[data-rename-form="${CSS.escape(id)}"]`).hidden =
            true;
          main
            .querySelector(`[data-rename-student="${CSS.escape(id)}"]`)
            .setAttribute("aria-expanded", "false");
        }),
    );
    main.querySelectorAll("[data-rename-form]").forEach(
      (form) =>
        (form.onsubmit = safe((e) => {
          e.preventDefault();
          parentOnly();
          const id = form.dataset.renameForm;
          const before = L.Profiles.get(state, id).name;
          const after = mutate(
            (s) => L.Profiles.rename(s, id, form.querySelector("input").value).name,
          );
          dataPage();
          notice(
            before === after ? "名字沒有變更。" : `已把「${before}」改名為「${after}」。`,
          );
        })),
    );
    // 喜歡的事
    main.querySelectorAll("[data-likes-student]").forEach(
      (b) =>
        (b.onclick = () => {
          const form = main.querySelector(`[data-likes-form="${CSS.escape(b.dataset.likesStudent)}"]`);
          form.hidden = false;
          b.setAttribute("aria-expanded", "true");
          form.querySelector(".like-chip input:not(:disabled), [data-likes-other]").focus();
        }),
    );
    main.querySelectorAll("[data-likes-cancel]").forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.likesCancel;
          main.querySelector(`[data-likes-form="${CSS.escape(id)}"]`).hidden = true;
          main.querySelector(`[data-likes-student="${CSS.escape(id)}"]`).setAttribute("aria-expanded", "false");
        }),
    );
    main.querySelectorAll("[data-likes-form]").forEach((form) => bindLikesPick(form));
    main.querySelectorAll("[data-likes-form]").forEach(
      (form) =>
        (form.onsubmit = safe((e) => {
          e.preventDefault();
          parentOnly();
          const id = form.dataset.likesForm;
          const st = mutate((s) => L.Profiles.setInterests(s, id, likesPickValue(form)));
          dataPage();
          const likes = L.Profiles.interestsOf(st);
          notice(likes.length ? `已儲存「${st.name}」喜歡的事：${likes.join("、")}。` : `已清除「${st.name}」喜歡的事。`);
        })),
    );
    main.querySelectorAll("[data-role-student]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          parentOnly();
          const st = mutate((s) => L.Profiles.setRole(s, b.dataset.roleStudent, b.dataset.role));
          dataPage();
          notice(`已把「${st.name}」改成${L.Profiles.ROLES[L.Profiles.roleOf(st)]}。`);
          const again = main.querySelector(`[data-role-student="${CSS.escape(st.id)}"]`);
          if (again) again.focus();
        })),
    );
    main.querySelectorAll("[data-delete-student]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          parentOnly();
          const st = L.Profiles.get(state, b.dataset.deleteStudent);
          const sum = L.Profiles.summary(state, st.id);
          if (
            !confirm(
              `確定刪除「${st.name}」？${sum.courses ? `這位學生在 ${sum.courses} 門課的學習進度（共完成 ${sum.concepts} 個概念）會一起刪除，` : ""}此操作無法復原，建議先下載備份。${L.Storage.preUpgradeCopy() !== null ? "\n\n（下方「升級前的原始資料」是舊版時的紀錄，不會跟著刪除；不需要時可以在那裡刪除。）" : ""}`,
            )
          )
            return;
          const pics = L.Field ? L.Field.list(state, st.id).filter((x) => x.p).map((x) => x.k) : [];
          mutate((s) => L.Profiles.remove(s, st.id));
          draftsDropStudent(st.id);
          if (pics.length) L.Field.photo.del(pics).catch(() => {}); // 觀察本的照片馬上一起刪
          if (L.Voices && !TRIAL) L.Voices.drop(st.id).catch(() => {}); // 家人錄給他聽的那幾句也是
          dataPage();
          notice(`已刪除「${st.name}」。`);
        })),
    );
    main.querySelectorAll("[data-delete-course]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          parentOnly();
          const c = L.CourseEngine.get(state, b.dataset.deleteCourse);
          const learners = L.CourseEngine.learners(state, c.id);
          if (
            !confirm(
              `確定刪除「${c.document.course.title}」？${learners.length ? names(learners) + "在這門課的進度也會一起刪除，" : ""}此操作無法復原，建議先下載備份。`,
            )
          )
            return;
          mutate((s) => L.CourseEngine.remove(s, c.id));
          if (editingCourseId === c.id) editingCourseId = null;
          dataPage();
          notice(`已刪除「${c.document.course.title}」。`);
        })),
    );
  }
  function legacyHTML(preUpgrade) {
    if (!preUpgrade) return "";
    // 升級後的資料還沒寫進瀏覽器（空間不足）：刪除舊資料要改成「用新資料取代」
    const pending = !storageBlocked && L.Storage.readRaw() === null;
    const changed = L.Storage.legacyChangedSinceUpgrade();
    const text = pending
      ? "升級後的資料還沒寫進瀏覽器（空間不足），目前只在這個畫面裡。請先下載原始資料保存，再按「用升級後的資料取代它」。"
      : "這是改成「每個小孩分開記錄」之前的原始資料，保留在瀏覽器裡，只有要退回舊版時才用得到。" +
        (storageBlocked ? "" : "確認新版一切正常後，可以刪除它以節省瀏覽器空間。");
    const warn = changed
      ? '<p class="choice-warning"><strong>注意：</strong>升級之後，舊版程式又改過這份資料（可能有人開了舊版的 Learning Studio）。那些進度不在目前的版本裡，刪除前請先下載保存。</p>'
      : "";
    const drop = storageBlocked
      ? ""
      : `<button id="drop-pre-upgrade" class="${pending ? "" : "quiet"}">${pending ? "用升級後的資料取代它" : "刪除這份舊資料"}</button>`;
    return `<section class="card"><h2>升級前的原始資料</h2><p class="muted">${text}</p>${warn}<div class="actions"><button id="download-pre-upgrade" class="secondary">${icon("download")}下載原始資料</button>${drop}</div></section>`;
  }
  // ---------- 資料管理：瀏覽器空間（2026-12-09） ----------
  // 存不進去（瀏覽器空間滿了）時，看看是什麼佔了空間、量還剩多少；別的網頁存的資料可以先下載、再從瀏覽器移除。
  let spaceSaved = null; // 剛下載的其他資料：[[key, 內容], …]；移除時只移除和下載時一樣的
  let spaceFree = null; // 上次量到的剩餘空間 { bytes, capped }
  const sizeText = (b) =>
    b >= 1024 * 1024
      ? `${(b / 1024 / 1024).toFixed(1)} MB`
      : `${Math.max(1, Math.round(b / 1024))} KB`;
  function spaceGroups() {
    const items = L.Storage.usage();
    if (!items) return null;
    const out = { main: 0, legacy: 0, drafts: 0, device: 0, others: [], otherBytes: 0, total: 0 };
    for (const it of items) {
      out.total += it.bytes;
      if (it.key === L.Storage.KEY) out.main += it.bytes;
      else if (it.key === L.Storage.LEGACY_KEY) out.legacy += it.bytes;
      else if (it.key === DRAFTS_KEY) out.drafts += it.bytes;
      else if (L.Storage.ownKey(it.key)) out.device += it.bytes;
      else {
        out.others.push(it);
        out.otherBytes += it.bytes;
      }
    }
    return out;
  }
  // 這裡的單字本一本大約佔多少（主要資料裡有中文，每個字算 2 個位元組）
  function bookBytes() {
    const sets = vocabSets();
    if (!sets.length) return 0;
    return Math.round(
      (sets.reduce((n, set) => n + JSON.stringify(set).length, 0) / sets.length) * 2,
    );
  }
  function spaceHTML() {
    const sp = spaceGroups();
    if (!sp) return "";
    const row = (name, note, bytes, cls = "") =>
      `<div class="space-row${cls}"><div><strong>${name}</strong><small>${note}</small></div><span class="space-size">${sizeText(bytes)}</span></div>`;
    const rows = [
      row(
        "課程、學生和進度",
        `主要資料：${state.courses.length} 門課程、${vocabSets().length} 本單字本、${state.students.length} 位學生`,
        sp.main,
      ),
      sp.legacy ? row("升級前的原始資料", "在下面「升級前的原始資料」可以下載、刪除", sp.legacy) : "",
      sp.drafts ? row("孩子寫到一半的說明", "自動存的草稿", sp.drafts) : "",
      sp.device ? row("這台裝置的設定", "家長密碼、AI 設定、錯誤紀錄等", sp.device) : "",
      sp.others.length
        ? row(
            "其他資料",
            `${sp.others.length} 筆，不是 Learning Studio 在用的：可能是同一個網址開過的其他網頁，或很舊的版本留下的`,
            sp.otherBytes,
            " space-other",
          )
        : "",
    ].join("");
    const keys = sp.others.length
      ? `<ul class="space-keys">${sp.others
          .slice(0, 8)
          .map(
            (it) =>
              `<li><code>${E(it.key.length > 60 ? it.key.slice(0, 57) + "…" : it.key)}</code><span>${sizeText(it.bytes)}</span></li>`,
          )
          .join("")}${sp.others.length > 8 ? `<li>還有 ${sp.others.length - 8} 筆</li>` : ""}</ul>`
      : "";
    const book = bookBytes();
    let free = "";
    if (spaceFree) {
      const f = spaceFree;
      const tight = !f.capped && f.bytes < Math.max(book * 2, 100 * 1024);
      free =
        `<p class="space-free">${f.capped ? `還可以再存 ${sizeText(f.bytes)} 以上` : f.bytes ? `還可以再存大約 ${sizeText(f.bytes)}` : "幾乎沒有空間了"}${book ? `；這裡的單字本一本大約 ${sizeText(book)}` : ""}。${f.capped ? "" : `這個瀏覽器給這個網址的空間大約 ${sizeText(sp.total + f.bytes)}。`}</p>` +
        (tight
          ? `<p class="choice-warning"><strong>空間快用完了：</strong>${sp.others.length ? "先下載「其他資料」，再從瀏覽器移除，就能騰出空間。" : "請先下載全部資料備份，再到家長專區的「關於與支援」聯絡我們。"}</p>`
          : "");
    }
    const actions = `<div class="actions"><button id="space-check" class="secondary">${icon("search")}量量看還剩多少空間</button>${
      sp.others.length
        ? `<button id="space-save" class="secondary">${icon("download")}下載其他資料</button><button id="space-drop" class="quiet"${spaceSaved ? "" : " disabled"}>從瀏覽器移除其他資料</button>`
        : ""
    }</div>${sp.others.length && !spaceSaved ? `<p class="field-note">先按「下載其他資料」存一份，才能移除。Learning Studio 的課程和進度不會動到。</p>` : ""}`;
    return `<section class="card space-card" id="space"><h2>${icon("folder")}瀏覽器空間</h2><p class="muted">課程和進度都存在這個瀏覽器裡。瀏覽器替每個網址留的空間有限（Safari 大約 5 MB），同一個網址開過的其他網頁也會用到這份空間。存不進去的時候，看看是什麼佔了空間。</p><div class="space-list">${rows}</div>${keys}<p class="space-total">合計大約 ${sizeText(sp.total)}。</p>${free}${actions}</section>`;
  }
  function bindSpace() {
    button("space-check", () => {
      const b = $("#space-check");
      b.disabled = true;
      b.textContent = "量量看…";
      // 先讓按鈕的字畫出來再量（量的時候畫面會停一下）
      setTimeout(
        safe(() => {
          try {
            spaceFree = L.Storage.probeFree();
          } finally {
            if (L.Router.current() === "data") dataPage();
          }
        }),
        50,
      );
    });
    button("space-save", () => {
      const pairs = [];
      for (const it of L.Storage.usage() || []) {
        if (L.Storage.ownKey(it.key)) continue;
        const value = deviceGet(it.key);
        if (value !== null) pairs.push([it.key, value]);
      }
      if (!pairs.length) {
        dataPage();
        throw Error("瀏覽器裡已經沒有其他資料了。");
      }
      download(
        `browser-other-data-${todayStamp()}.json`,
        JSON.stringify({
          format: "learning-studio-browser-other-data",
          version: 1,
          savedAt: new Date().toISOString(),
          origin: location.origin,
          items: pairs.map(([key, value]) => ({ key, value })),
        }),
      );
      spaceSaved = pairs;
      dataPage();
      notice("已下載其他資料。確認檔案存好以後，可以按「從瀏覽器移除其他資料」。");
    });
    button("space-drop", () => {
      parentOnly();
      if (!spaceSaved) return;
      const bytes = spaceSaved.reduce(
        (n, [k, v]) => n + L.Storage.bytesOf(k) + L.Storage.bytesOf(v),
        0,
      );
      if (
        !confirm(
          `確定從瀏覽器移除這 ${spaceSaved.length} 筆其他資料（大約 ${sizeText(bytes)}）？剛剛下載的檔案裡有完整的內容；Learning Studio 的課程和進度不會動到。`,
        )
      )
        return;
      const r = L.Storage.removeOthers(spaceSaved);
      spaceSaved = null;
      spaceFree = null;
      dataPage();
      notice(
        r.changed.length
          ? `已移除 ${r.removed.length} 筆。有 ${r.changed.length} 筆在下載之後又變了，沒有移除；要移除的話請再下載一次。`
          : `已移除 ${r.removed.length} 筆其他資料，騰出大約 ${sizeText(bytes)}。`,
      );
    });
  }
  // ---------- 自動同步（js/cloud.js、js/cloud-ui.js） ----------
  const cloudOn = () => Boolean(L.Cloud && !TRIAL && L.Cloud.linked());
  function cloudPage() {
    if (TRIAL || !L.CloudUI) {
      main.innerHTML = crumb() + pageHead("自動同步", "現在是試用，示範的內容不會同步。結束試用以後，再到這裡打開。") + `<div class="actions"><a class="button" href="#parent">回到家長專區</a></div>`;
      return;
    }
    L.CloudUI.page(main, {
      E,
      icon,
      notice,
      safe,
      crumb,
      pageHead,
      parentOnly,
      avatar,
      download,
      mascot: (pose) => Art.mascot(pose),
      state: () => state,
      // 全新的裝置登入以後就不用再設定一次
      onDone: () => {
        if (deviceGet(ONBOARD_KEY)) return false;
        finishOnboarding();
        L.Router.go("home");
        return true;
      },
    });
  }
  // 你的聲音：錄幾句話，孩子答對的時候放（js/voices.js、js/voices-ui.js）
  function voicesPage() {
    if (TRIAL || !L.VoicesUI) {
      main.innerHTML = crumb() + pageHead("你的聲音", "現在是試用，錄的聲音不會留下來。結束試用以後，再到這裡錄。") + `<div class="actions"><a class="button" href="#parent">回到家長專區</a></div>`;
      return;
    }
    L.VoicesUI.page(main, { E, icon, notice, safe, crumb, pageHead, parentOnly, state: () => state }).catch((e) => notice(e.message, true));
  }
  // 同步的樣子變了：頁尾、名字選單、家長首頁跟著換字
  function cloudChanged() {
    footer();
    const text = cloudOn() ? L.CloudUI.line() : "";
    document.querySelectorAll("[data-cloud-line]").forEach((el) => {
      if (text) el.textContent = text;
    });
    document.querySelectorAll("[data-cloud-kid]").forEach((el) => {
      const line = L.CloudUI.kidLine(el.dataset.cloudKid);
      if (line) el.textContent = line;
    });
  }
  function dataPage() {
    updateStudentChip();
    const preUpgrade = L.Storage.preUpgradeCopy();
    main.innerHTML =
      crumb() +
      pageHead(
        "保管好你的學習足跡。",
        cloudOn() ? "自動同步開著：這台有一份，雲端也有一份，每天還會留底。" : "課程和進度只保存在這台裝置的瀏覽器。定期下載備份，方便換裝置或還原。",
        `${icon("folder")}資料管理`,
      ) +
      `<div class="stack data-page"><section class="card"><h2>${icon("download")}備份與還原</h2><p class="muted">目前有 ${state.courses.length} 門課程、${state.students.length} 位學生、${vocabSets().length} 本單字本。清除瀏覽器資料可能會移除學習紀錄。上次下載備份：${lastBackupText()}。</p><div class="actions"><button id="export-data" class="big">${icon("download")}下載全部資料備份</button></div><div class="filepick" style="margin-top:20px"><label for="data-import" class="button secondary">${icon("upload")}從備份檔還原</label><input type="file" id="data-import" class="visually-hidden" accept=".json,application/json"><small>選擇之前下載的備份檔（.json）。</small></div><p class="field-note">檔案通過檢查以後，可以選「合進來」（兩邊的紀錄都留著）或「整份取代」。舊版備份也可以，原本的進度會放在「學生 1」。${L.CloudUI && !TRIAL ? (cloudOn() ? "" : "常常在兩台之間換備份？打開<a href=\"#cloud\">自動同步</a>就不用換了。") : ""}</p><div id="import-preview"></div></section>${spaceHTML()}${studentsManageHTML()}${coursesManageHTML()}${setsManageHTML()}${localFilesHTML("student")}<section class="card"><h2>${icon("sparkle")}先試試一堂課</h2><p>使用內附 8 個概念的「用生活學會資料判讀」示範課程，體驗練習與「概念連連看」（整合檢核）。按下方按鈕，就會直接放上書架。</p><button id="demo" class="secondary">載入示範課程</button></section>${legacyHTML(preUpgrade)}<section class="card danger-zone"><h2>${icon("trash")}清除本機資料</h2><p>此動作會刪除目前瀏覽器中的所有課程、單字本、學生與學習進度${preUpgrade ? "，也包含升級前的原始資料" : ""}，請先下載備份。家長密碼和 AI 設定會保留。</p><button id="clear-data" class="danger">清除所有本機資料</button></section></div>`;
    bindManagement();
    bindSpace();
    bindLocalFiles("student");
    bindStudentSave();
    main.querySelectorAll("[data-export]").forEach(
      (b) =>
        (b.onclick = safe(() =>
          exportClassroom(L.CourseEngine.get(state, b.dataset.export).document),
        )),
    );
    button("export-data", () => {
      downloadBackup();
      dataPage();
      notice("已下載資料備份，請存到安全的地方（例如雲端硬碟）。");
    });
    button("download-pre-upgrade", () => {
      const raw = L.Storage.preUpgradeCopy();
      if (raw === null) {
        dataPage();
        throw Error("升級前的原始資料已經不在瀏覽器裡了（可能在另一個分頁刪除了）。");
      }
      download("learning-studio-before-students.json", raw);
    });
    button("drop-pre-upgrade", () => {
      parentOnly();
      if (L.Storage.readRaw() === null) {
        // 升級後的資料還沒寫進瀏覽器：先騰出空間寫入新資料，失敗會放回舊資料。
        if (
          !confirm(
            "要用升級後的資料取代升級前的原始資料嗎？會先寫入升級後的資料；寫入失敗時會自動放回原始資料。建議先按「下載原始資料」保存一份。",
          )
        )
          return;
        loadedRaw = L.Storage.moveFromLegacy(state);
        dataPage();
        notice("升級後的資料已寫入瀏覽器，原始資料已移除。");
        return;
      }
      const changed = L.Storage.legacyChangedSinceUpgrade();
      if (
        !confirm(
          changed
            ? "這份舊資料在升級後被舊版程式改過，裡面可能有目前版本沒有的進度。確定刪除？（建議先下載）"
            : "確定刪除升級前的原始資料？目前的課程與進度不受影響。",
        )
      )
        return;
      L.Storage.dropPreUpgradeCopy();
      dataPage();
      notice("已刪除升級前的原始資料。");
    });
    $("#data-import").onchange = safe(async (e) => {
      try {
        const f = e.target.files[0];
        if (!f) return;
        if (TRIAL) return notice("現在是試用，還原的資料不會留下來。請先按「結束試用」，再從備份還原。", true);
        if (f.size > L.Storage.BACKUP_MAX_FILE_BYTES)
          throw Error("備份檔過大，請使用 30 MB 以下的檔案。");
        const inspected = L.Storage.inspect(await f.text());
        const imported = inspected.state;
        $("#import-preview").innerHTML =
          `<div class="warn" style="margin-top:16px">已檢查備份，包含 ${imported.courses.length} 門課程、${imported.students.length} 位學生${inspected.from === 1 && imported.students.length ? "（舊版備份，原本的進度會放在「學生 1」）" : ""}。<div class="actions"><button id="import-merge">合進來，兩邊都留著</button>${cloudOn() ? "" : '<button id="confirm-import" class="secondary">整份取代</button>'}</div><small>${cloudOn() ? "自動同步開著，所以只能合進來。要整個家回到以前，請到「自動同步 › 回到以前」。" : "整份取代：這台現在的紀錄會全部換成備份檔裡的。"}</small></div>`;
        // 合進來：同一個孩子的紀錄合在一起，什麼都不刪（js/merge.js）
        button("import-merge", () => {
          parentOnly();
          if (storageBlocked) throw Error("這台的資料讀不出來，不能合。請先下載原始備份，再用「整份取代」。");
          // 設定（年級、程度……）以這台現在的為準
          const r = L.Merge.merge(null, imported, state);
          r.state.currentStudent = state.currentStudent;
          commit(r.state);
          deviceSet(BACKUP_KEY, new Date().toISOString());
          editingCourseId = null;
          dataPage();
          notice("合進來了，兩邊的紀錄都在。");
        });
        button("confirm-import", () => {
          parentOnly();
          if (!confirm("這台現在的紀錄會全部換成備份檔裡的，確定嗎？")) return;
          commit(imported, true);
          deviceSet(BACKUP_KEY, new Date().toISOString());
          storageBlocked = false;
          editingCourseId = null;
          dataPage();
          notice("備份已還原。");
        });
      } catch (err) {
        notice("無法還原：檔案未通過完整性檢查，原資料已保留。", true);
        $("#import-preview").innerHTML = advanced(err.message);
      }
    });
    button("clear-data", () => {
      parentOnly();
      notInTrial("現在是試用。按「結束試用」，示範內容就會全部清掉。");
      if (
        !confirm(
          `確定清除全部課程、學生與進度${preUpgrade ? "（包含升級前的原始資料）" : ""}？此操作無法復原，請先備份。${cloudOn() ? "\n\n這台會先停止同步：雲端和其他裝置上的紀錄都不會動。" : ""}`,
        )
      )
        return;
      // 先停止同步：清掉的是這台，不能把「全部刪掉」傳到別台去
      if (L.Cloud) L.Cloud.clean().catch(() => {});
      state = L.Storage.clear();
      if (L.Pics) L.Pics.clear();
      if (L.Field) L.Field.photo.clear().catch(() => {}); // 觀察本的照片
      if (L.Voices) L.Voices.clear().catch(() => {}); // 家人錄的聲音
      if (L.Bag) L.Bag.clear(); // 學校教材的教材包
      deviceSet(DRAFTS_KEY, null);
      loadedRaw = null;
      rememberTabStudent(null);
      storageBlocked = false;
      editingCourseId = null;
      dataPage();
      notice("本機課程與進度已清除。");
    });
    button("demo", () => {
      parentOnly();
      const doc = L.demoCourse;
      if (!doc) throw Error("找不到示範課程。");
      if (
        state.courses.some((c) => c.document.course.title === doc.course.title)
      ) {
        notice(`書架上已經有「${doc.course.title}」了。`);
        L.Router.go("student");
        return;
      }
      mutate((s) => L.CourseEngine.add(s, doc));
      notice("示範課程已加入。");
      L.Router.go("student");
    });
  }
  // ---------- 家庭版：品牌、家長專區、家長密碼、新手引導 ----------
  const Brand = L.Brand;
  const Lock = L.ParentLock;
  // 這些設定只屬於這台裝置，不放進資料備份。
  const ONBOARD_KEY = "learning-studio-lite-v2:onboarded";
  const BACKUP_KEY = "learning-studio-lite-v2:last-backup";
  const ERRORS_KEY = "learning-studio-lite-v2:errors";
  const UPDATE_KEY = "learning-studio-lite-v2:update-ready"; // 新版本下載好了，等下次打開換上
  const INTRO_KEY = "learning-studio-lite-v2:family-intro";
  const BACKUP_REMIND_DAYS = 14;
  // 孩子寫到一半的說明：自動存在這台裝置（不放進資料備份），換頁、重新整理都還在
  const DRAFTS_KEY = "learning-studio-lite-v2:drafts";
  const DRAFT_MAX = 80;
  function draftsAll() {
    try {
      const v = JSON.parse(deviceGet(DRAFTS_KEY) || "{}");
      return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    } catch (_) {
      return {};
    }
  }
  function draftGet(key) {
    const all = draftsAll();
    const d = Object.prototype.hasOwnProperty.call(all, key) ? all[key] : null;
    return d && typeof d.t === "string" ? d.t : null;
  }
  function draftSet(key, text) {
    const all = draftsAll();
    if (typeof text === "string" && text.trim())
      all[key] = { t: text.slice(0, 20000), at: new Date().toISOString() };
    else delete all[key];
    const keys = Object.keys(all);
    if (keys.length > DRAFT_MAX)
      keys
        .sort((a, b) => String(all[a].at).localeCompare(String(all[b].at)))
        .slice(0, keys.length - DRAFT_MAX)
        .forEach((k) => delete all[k]);
    return deviceSet(DRAFTS_KEY, Object.keys(all).length ? JSON.stringify(all) : null);
  }
  // 刪除學生時，一併刪除他的草稿
  function draftsDropStudent(studentId) {
    const all = draftsAll();
    let changed = false;
    for (const k of Object.keys(all))
      if (k.split("|")[1] === studentId) {
        delete all[k];
        changed = true;
      }
    if (changed) deviceSet(DRAFTS_KEY, Object.keys(all).length ? JSON.stringify(all) : null);
  }
  let draftTimer = 0,
    draftFlush = null;
  // 說明已經存進進度（蓋章、通過）：等著自動儲存的草稿不要再寫回去
  function dropDraft() {
    clearTimeout(draftTimer);
    draftFlush = null;
  }
  function flushDraft() {
    if (draftFlush) draftFlush();
  }
  // 輸入停下來一會兒就存；離開這一頁或切到別的 App 時馬上存
  function bindDraft(field, key, status) {
    const save = () => {
      clearTimeout(draftTimer);
      draftFlush = null;
      if (!document.body.contains(field) || field.readOnly) return;
      const ok = draftSet(key, field.value);
      if (status)
        status.textContent = !ok ? "這台裝置無法自動儲存" : field.value.trim() ? "已自動儲存" : "";
    };
    field.addEventListener("input", () => {
      clearTimeout(draftTimer);
      draftFlush = save;
      draftTimer = setTimeout(save, 700);
    });
  }
  function deviceGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }
  function deviceSet(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
      return true;
    } catch (_) {
      return false;
    }
  }
  const PARENT_ROUTES = ["parent", "teacher", "data", "cloud", "voices", "vocab/new", "ai", "daily/domains", "pics"];
  const isParentRoute = (path) =>
    PARENT_ROUTES.includes(path) ||
    path.startsWith("change/") ||
    path.startsWith("edit/") ||
    path.startsWith("vocab/edit/") ||
    path.startsWith("daily/domain/") ||
    /^bag\/(?:add$|[^/]+\/(?:sum$|print\/))/.test(path); // 放教材、考試重點和解答：家長看的
  // 畫面上正顯示「家長解鎖後才有」的內容：上鎖時要換掉。
  let renderedUnlocked = false;
  let pendingCode = null; // 剛產生、還沒確認抄下的復原碼
  let onboard = null; // 新手引導進行到哪一步
  const unlockHref = (next) =>
    "#unlock/" + encodeURIComponent(next || L.Router.current());
  // 家長才能做的操作：上鎖時先換成上鎖畫面，不執行。
  function parentOnly() {
    if (Lock.required()) {
      render();
      throw Error("家長專區已經上鎖，請先輸入家長密碼。");
    }
    Lock.touch();
  }
  const cooldownText = (wait) => `輸入錯太多次，請等 ${wait} 秒再試。`;
  function applyBrand() {
    document.title = `${Brand.name}｜${Brand.tagline}`;
    const logo = $(".brand-logo");
    if (logo) logo.innerHTML = Art.logo();
    const name = $(".brand-name");
    if (name) name.innerHTML = `${E(Brand.name)}<small>${E(Brand.edition)}</small>`;
    document
      .querySelectorAll("[data-icon]")
      .forEach((el) => (el.innerHTML = Art.icon(el.dataset.icon)));
    footer();
  }
  let footText = "";
  function footer() {
    const foot = $(".footer"),
      text = cloudOn() ? "學習紀錄在你家的裝置和你自己的雲端 · 沒有廣告與追蹤" : "學習紀錄留在這台裝置 · 不用帳號 · 沒有廣告與追蹤";
    if (foot && text !== footText)
      foot.innerHTML = `<span class="footer-line">慢一點理解，走遠一點。<small>${(footText = text)}</small></span><small class="foot-links"><a href="#privacy">隱私權政策</a> · <a href="#terms">使用條款</a> · <a href="#about">關於</a><br>${E(Brand.name)} ${E(Brand.edition)} v${E(Brand.version)}</small>`;
  }
  // 家長專區的分頁：上鎖時換成鎖頭圖示（螢幕閱讀器念「需要家長密碼」）
  function updateParentLink() {
    const link = $("#parent-link");
    if (!link) return;
    const locked = Lock.required();
    link.toggleAttribute("data-locked", locked);
    const ic = link.querySelector(".tab-icon");
    if (ic) ic.innerHTML = Art.icon(locked ? "lock" : "family");
    link.setAttribute(
      "aria-label",
      locked ? "家長專區（需要家長密碼）" : "家長專區",
    );
  }
  function localDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }
  function dayText(iso) {
    const d = new Date(iso);
    const days = Math.round((localDay(new Date()) - localDay(d)) / 86400000);
    if (days <= 0) return "今天";
    if (days === 1) return "昨天";
    if (days < 7) return `${days} 天前`;
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  }
  function backupAgeDays() {
    const at = Date.parse(deviceGet(BACKUP_KEY) || "");
    if (!Number.isFinite(at)) return null;
    return Math.max(
      0,
      Math.round((localDay(new Date()) - localDay(new Date(at))) / 86400000),
    );
  }
  const hasData = () =>
    Boolean(
      state &&
        (state.students.length || state.courses.length || vocabSets().length),
    );
  // 最早的資料是哪一天建立的（孩子、課程、單字本），用來判斷要不要提醒第一次備份。
  function dataSinceDays() {
    const times = [
      ...state.students.map((x) => x.createdAt),
      ...state.courses.map((x) => x.createdAt),
      ...vocabSets().map((x) => x.createdAt),
    ]
      .map((t) => Date.parse(t))
      .filter(Number.isFinite);
    if (!times.length) return 0;
    return Math.round(
      (localDay(new Date()) - localDay(new Date(Math.min(...times)))) / 86400000,
    );
  }
  function backupReminderHTML() {
    if (!hasData()) return "";
    // 自動同步開著，雲端每天都留一份：不用再提醒下載備份
    if (cloudOn() && !L.Cloud.status().stop) return "";
    const age = backupAgeDays();
    if (age !== null && age < BACKUP_REMIND_DAYS) return "";
    // 還沒備份過：開始使用一週後才提醒，剛設定好時不打擾。
    if (age === null && dataSinceDays() < 7) return "";
    return `<div class="warn backup-reminder"><p><strong>${age === null ? "還沒有下載過資料備份。" : `距離上次備份已經 ${age} 天。`}</strong>資料只存在這台裝置，清除瀏覽器資料或換裝置都會讓資料消失。建議每兩週下載一次備份。</p><button class="secondary" data-backup-now>${icon("download")}立即下載備份</button></div>`;
  }
  function lastBackupText() {
    const at = deviceGet(BACKUP_KEY);
    return at && Number.isFinite(Date.parse(at)) ? dayText(at) : "還沒有下載過";
  }
  function todayStamp() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  // record：下載後記下時間（上鎖畫面的緊急下載不記，避免蓋掉備份提醒）
  function downloadBackup(record = true) {
    notInTrial("試用的內容是示範，不用備份。");
    if (storageBlocked) {
      let raw = null;
      try {
        raw = localStorage.getItem(L.Storage.KEY);
      } catch (_) {
        raw = null;
      }
      if (raw === null) raw = L.Storage.preUpgradeCopy();
      if (raw === null) throw Error("瀏覽器裡沒有可下載的原始資料。");
      download("learning-studio-recovery.json", raw);
    } else
      download(
        `learning-studio-backup-${todayStamp()}.json`,
        L.Storage.exportData(state),
      );
    if (record) deviceSet(BACKUP_KEY, new Date().toISOString());
  }
  function bindBackupButtons(after, record = true) {
    main.querySelectorAll("[data-backup-now]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          downloadBackup(record);
          notice("已下載資料備份，請存到安全的地方（例如雲端硬碟）。");
          if (after) after();
        })),
    );
  }
  // ---------- 錯誤紀錄（只存在這台裝置，由家長自行下載給客服） ----------
  function cleanStack(text) {
    // 只留下程式檔名，不帶出電腦上的資料夾名稱
    return String(text || "")
      .replace(/(?:file|https?):\/\/[^\s)]*?\/((?:js\/)?[\w.-]+\.js)/g, "$1")
      .slice(0, 2000);
  }
  // 不是錯誤的「錯誤」：瀏覽器說「大小這一格沒量完，下一格再量」（Windows 的捲軸會佔寬度，比較常遇到），畫面和資料都沒事；
  // 還有瀏覽器自己裝的外掛出的錯。這兩種不記、也不跳訊息
  const notOurs = (message, file) => /ResizeObserver loop/i.test(String(message || "")) || /^[a-z-]+-extension:/i.test(String(file || ""));
  function errorLog() {
    try {
      const list = JSON.parse(deviceGet(ERRORS_KEY) || "[]");
      return Array.isArray(list) ? list.filter((x) => x && !notOurs(x.message)) : [];
    } catch (_) {
      return [];
    }
  }
  function logError(message, stack) {
    try {
      const list = errorLog();
      list.push({
        at: new Date().toISOString(),
        version: Brand.version,
        route: L.Router.current().split("/")[0],
        message: String(message || "未知的錯誤").slice(0, 500),
        stack: cleanStack(stack),
        userAgent: navigator.userAgent,
      });
      deviceSet(ERRORS_KEY, JSON.stringify(list.slice(-20)));
    } catch (_) {}
    notice(
      "程式發生預期外的錯誤，已經存下的資料不受影響。請重新整理頁面再試；如果一直發生，可以到家長專區的「關於與支援」下載錯誤報告給客服。",
      true,
    );
  }
  // ---------- 復原碼 ----------
  function codeHTML(code, lead) {
    return `<div class="code-box" role="group" aria-label="家長密碼復原碼"><p>${lead}</p><p class="recovery-code">${E(code)}</p><p class="muted"><small>請抄在紙上或拍照保存，不要讓孩子看到。忘記家長密碼時，要用這組復原碼重設。</small></p><button type="button" class="secondary small" data-save-code>${icon("download")}存成文字檔</button></div>`;
  }
  function bindCodeSave(code) {
    main.querySelectorAll("[data-save-code]").forEach(
      (b) =>
        (b.onclick = safe(() =>
          download(
            `learning-studio-recovery-code.txt`,
            `${Brand.name} ${Brand.edition}\n家長密碼復原碼：${code}\n產生時間：${new Date().toLocaleString("zh-TW")}\n\n忘記家長密碼時，在「家長專區」的上鎖畫面按「忘記密碼？」，輸入這組復原碼即可設定新密碼。\n`,
            "text/plain;charset=utf-8",
          ),
        )),
    );
  }
  function readNewPin(a, b) {
    const pin = $(a).value.trim();
    if (!Lock.validPin(pin)) throw Error("家長密碼要是 4 到 8 位數字。");
    if (pin !== $(b).value.trim()) throw Error("兩次輸入的密碼不一樣。");
    return pin;
  }
  // ---------- 上鎖畫面 ----------
  function lockScreen(next) {
    renderedUnlocked = false;
    const st = Lock.status();
    main.innerHTML = `<div class="lock-wrap"><section class="card lock-card" aria-labelledby="lock-title"><div class="lock-icon" aria-hidden="true">${icon("lock")}</div><h1 id="lock-title">家長專區</h1><p class="muted">備課、修改單字本、管理孩子和備份資料，都要先輸入家長密碼。</p><form id="unlock-form" class="pin-form pin-pad"><label for="unlock-pin" class="visually-hidden">家長密碼</label><div class="pin-field"><input id="unlock-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off" aria-describedby="unlock-message"><span class="pin-dots" aria-hidden="true"></span></div><div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button type="button" data-key="${d}" aria-label="${d}">${d}</button>`).join("")}<button type="button" class="key-soft" data-key="back" aria-label="刪除一個數字">${icon("backspace")}</button><button type="button" data-key="0" aria-label="0">0</button><button type="submit" class="key-go" aria-label="解鎖">${icon("unlock")}</button></div></form><p id="unlock-message" class="lock-message" role="alert">${st.wait ? cooldownText(st.wait) : ""}</p><details class="forgot"><summary>忘記密碼？</summary><form id="recover-form" class="pin-form"><p class="muted">輸入設定密碼時拿到的復原碼（8 個英文字母和數字），再設定新的密碼。</p><label for="recover-code">復原碼</label><input id="recover-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="例如：ABCD-2345"><label for="recover-pin">新的家長密碼（4 到 8 位數字）</label><input id="recover-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off"><label for="recover-pin2">再輸入一次</label><input id="recover-pin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off"><div class="actions"><button type="submit">重設密碼</button></div></form><div id="recover-result"></div><p class="muted forgot-last"><small>也找不到復原碼？家長密碼只記在這台裝置上。可以先下載資料備份，再到瀏覽器設定清除這個網站的資料；重新開啟後，在第一次使用的畫面選「從備份還原」，資料就會回來，再重新設定家長密碼。</small></p><button type="button" class="secondary" data-backup-now>${icon("download")}下載資料備份</button></details><p class="lock-back"><a href="#home">${icon("back")}回到孩子的畫面</a></p></section></div>`;
    const done = () => {
      updateParentLink();
      notice(`已解鎖。${Lock.UNLOCK_MINUTES} 分鐘沒有操作會自動上鎖。`);
      if (L.Router.current().startsWith("unlock/")) L.Router.go(next);
      else render();
    };
    const say = (text) => ($("#unlock-message").textContent = text);
    // 數字鍵盤：點按鍵或直接打字都可以；上面的圓點顯示輸入了幾個數字
    const pin = $("#unlock-pin"),
      dots = main.querySelector(".pin-dots"),
      field = main.querySelector(".pin-field");
    const paint = () => {
      const n = pin.value.length;
      dots.innerHTML = Array.from({ length: Math.max(4, n) }, (_, i) => `<i${i < n ? ' class="on"' : ""}></i>`).join("");
    };
    const type = (key) => {
      if (key === "back") pin.value = pin.value.slice(0, -1);
      else if (pin.value.length < 8) pin.value += key;
      paint();
    };
    pin.addEventListener("input", () => {
      const clean = pin.value.replace(/\D/g, "").slice(0, 8);
      if (clean !== pin.value) pin.value = clean;
      paint();
    });
    main.querySelectorAll(".keypad [data-key]").forEach((b) => (b.onclick = () => type(b.dataset.key)));
    // 焦點在按鍵上時也能直接用鍵盤打數字
    $("#unlock-form").addEventListener("keydown", (e) => {
      if (e.target === pin || e.altKey || e.ctrlKey || e.metaKey) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        type(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        type("back");
      }
    });
    field.onclick = () => pin.focus();
    paint();
    $("#unlock-form").onsubmit = safe((e) => {
      e.preventDefault();
      const r = Lock.unlock(pin.value.trim());
      if (r.ok) return done();
      pin.value = "";
      paint();
      // 密碼不對：圓點左右搖一搖
      field.classList.remove("shake");
      void field.offsetWidth;
      field.classList.add("shake");
      try {
        if (navigator.vibrate) navigator.vibrate(60);
      } catch (_) {}
      say(
        r.reason === "cooldown"
          ? cooldownText(r.wait)
          : `密碼不對，還可以再試 ${r.left} 次。`,
      );
      if (!coarsePointer()) pin.focus();
    });
    $("#recover-form").onsubmit = safe((e) => {
      e.preventDefault();
      const pin = readNewPin("#recover-pin", "#recover-pin2");
      const r = Lock.recover($("#recover-code").value, pin);
      if (!r.ok) {
        say(
          r.reason === "cooldown"
            ? cooldownText(r.wait)
            : `復原碼不對，還可以再試 ${r.left} 次。`,
        );
        return;
      }
      say("");
      $("#recover-form").hidden = true;
      $("#recover-result").innerHTML =
        codeHTML(r.code, "密碼已重設。這是新的復原碼，舊的已經不能再用：") +
        '<div class="actions"><button type="button" id="recover-done">我已經保存，繼續 →</button></div>';
      bindCodeSave(r.code);
      button("recover-done", done);
    });
    bindBackupButtons(null, false);
    // 觸控裝置用畫面上的數字鍵，不自動叫出系統鍵盤
    if (!coarsePointer()) $("#unlock-pin").focus();
  }
  function coarsePointer() {
    try {
      return window.matchMedia("(pointer: coarse)").matches;
    } catch (_) {
      return false;
    }
  }
  // ---------- 家長專區 ----------
  // 孩子最近寫的說明（給家長讀讀孩子怎麼說）
  function latestVoice(k) {
    const map = state.progress[k.id] || {};
    const order = [k.currentCourse, ...Object.keys(map)].filter(
      (v, i, a) => v && a.indexOf(v) === i,
    );
    for (const cid of order) {
      const p = map[cid],
        c = state.courses.find((x) => x.id === cid);
      if (!p || !c) continue;
      const ex = p.explanations || {},
        notes = p.checkpointNotes || {};
      const title = (id) => {
        const ch = c.document.chunks.find((x) => x.id === id);
        return ch ? ch.title : c.document.course.title;
      };
      const cur = ex[p.currentChunk];
      if (cur && cur.trim()) return { title: title(p.currentChunk), text: cur.trim(), cid };
      // 由近到遠：第 j 個概念之後的連連看，比第 j 個概念的說明晚寫
      for (let j = p.completed.length; j >= 1; j--) {
        const note = notes[String(j)];
        if (note && note.trim()) return { title: "概念連連看", text: note.trim(), cid };
        const t = ex[p.completed[j - 1]];
        if (t && t.trim()) return { title: title(p.completed[j - 1]), text: t.trim(), cid };
      }
    }
    return null;
  }
  // ---------- 這週的學習報告（js/week-report.js） ----------
  // 每張卡片下面一個可以打開的報告：最近 7 天的數字、AI 批改的結果、常錯的字，以及「複製這週摘要」。
  // 這七天做了什麼：一天一欄、一種事一列，做過的蓋一個章。打開報告的時候，從第一天蓋到今天
  function weekPictureHTML(k, now) {
    const { keys, rows } = L.WeekReport.days(state, k.id, now);
    if (!rows.length) return "";
    const day = (key) => "日一二三四五六"[new Date(...key.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0))).getDay()];
    const ICON = { ...STAMP_ICON, math: "math", brain: "brain", music: "note", bag: "book" };
    return `<div class="kw" role="img" aria-label="${E(rows.map((x) => `${x.name}：${x.on.map((on, i) => (on ? (i === 6 ? "今天" : `星期${day(keys[i])}`) : "")).filter(Boolean).join("、")}`).join("；"))}"><div class="kw-row is-head"><span></span>${keys.map((key, i) => `<b${i === 6 ? ' class="is-today"' : ""}>${i === 6 ? "今" : day(key)}</b>`).join("")}</div>${rows
      .map((x, r) => `<div class="kw-row"><span>${x.name}</span>${x.on.map((on, i) => `<i${i === 6 ? ' class="is-today"' : ""}>${on ? `<span class="day-stamp ds-${x.type}" style="--d:${i};--r:${r}">${icon(ICON[x.type])}</span>` : ""}</i>`).join("")}</div>`)
      .join("")}</div>`;
  }
  function weekReportHTML(k, now) {
    const R = L.WeekReport;
    const rep = R.build(state, k.id, now);
    const tile = (label, value, unit) => `<div><dt>${label}</dt><dd>${value}<small> ${unit}</small></dd></div>`;
    let body;
    if (rep.empty) body = `<p class="muted kr-empty">這週還沒有學習紀錄。</p>`;
    else {
      const d = rep.daily,
        w = rep.vocab;
      const tiles = [tile("有學習的日子", rep.activeDays, "/ 7 天")];
      if (d) tiles.push(tile("每日新字新學", d.learned, "個字"), tile("寫的句子", d.sentences, "句"));
      if (w || d) tiles.push(tile("練習的單字", (w ? w.practiced : 0) + (d ? d.reviewed : 0), "個"));
      if (rep.quiz) tiles.push(tile("測驗答對", rep.quiz.right, `/ ${rep.quiz.answered} 題`));
      if (rep.speak) tiles.push(tile("我念念看", rep.speak.n, rep.speak.avg !== null ? `次・平均 ${rep.speak.avg} 顆星` : "次"));
      if (rep.stamps) tiles.push(tile("蓋的章", rep.stamps, "個"));
      const m = rep.math;
      if (m) tiles.push(tile("數學小挑戰答對", m.right, `/ ${m.total} 題`));
      const wr = rep.write;
      const un = rep.units;
      if (un) tiles.push(tile("國小教室答對", un.right, `/ ${un.total} 題・${un.n} 個單元`));
      if (wr) tiles.push(tile("練習寫字", wr.chars, `個字・會寫的一共 ${wr.know} 個`));
      const tt = rep.tots;
      if (tt) tiles.push(tile("大圖版", tt.n, `次${tt.minutes ? `・約 ${tt.minutes} 分鐘` : ""}`));
      if (tt && tt.met) tiles.push(tile("聽得懂的英文字", tt.met, `個・這週新的 ${tt.fresh} 個`));
      const sb = rep.stories,
        fd = rep.field;
      if (sb) tiles.push(tile("讀故事書", sb.n, `次・${sb.books.length} 本`));
      if (fd) tiles.push(tile("出門任務", fd.n, "個"));
      const mu = rep.music;
      if (mu) tiles.push(tile("音樂教室", mu.mins, `分鐘${mu.can ? `・會彈 ${mu.can} 首` : ""}`));
      const ba = rep.bag;
      if (ba) tiles.push(tile("學校教材", ba.mins, `分鐘・答對 ${ba.right}／${ba.total} 題`));
      const tr = rep.tries;
      if (tr && tr.w) tiles.push(tile("答錯以後，當天改對", Math.min(tr.r, tr.w), `/ ${tr.w} 題`));
      const v = d && d.verdicts;
      const fb =
        v && v.great + v.fix + v.retry
          ? `<p class="kr-fb"><span>AI 批改這週的句子：</span>${["great", "fix", "retry"].map((x) => `<span class="nowrap"><span class="d-verdict v-${x}">${Daily.VERDICTS[x]}</span> ${v[x]} 句</span>`).join("")}</p>`
          : "";
      const tricky = rep.tricky.length
        ? `<div class="kr-tricky"><h4>常錯的字</h4><ul>${rep.tricky.map((t) => `<li><span class="kr-word" lang="en">${E(t.word)}</span>${t.zh ? `<span class="kr-zh">${E(t.zh)}</span>` : ""}${speakButton(t.word)}<span class="kr-n">錯 ${t.wrong} 次${t.still ? "" : "，最近答對了"}</span></li>`).join("")}</ul><p class="kr-tip">陪${E(k.name)}念一念，再用這些字說一句話，比多寫幾遍更有用。</p></div>`
        : "";
      const say =
        rep.speak && rep.speak.tricky.length
          ? `<div class="kr-tricky kr-say"><h4>還沒念清楚的字</h4><ul>${rep.speak.tricky.map((t) => `<li><span class="kr-word" lang="en">${E(t.word)}</span>${speakButton(t.word)}<span class="kr-n">沒聽清楚 ${t.m} 次</span></li>`).join("")}</ul><p class="kr-tip">這些字在${E(k.name)}的「再念念看」裡，連續念清楚 2 次就會離開。</p></div>`
          : "";
      // 數學實驗室：每個單元這週做了幾次、最好和最近一次（2026-12-22 起）
      const math = m
        ? `<div class="kr-math"><h4>數學實驗室的小挑戰</h4><ul>${m.units.map((u) => `<li><span class="kr-unit"><b>${E(u.title)}</b><small>${u.grade ? GRADE_NAME[u.grade] + "，" : ""}做了 ${u.tries} 次${u.tries > 1 ? `，最近一次 ${u.last.r} / ${u.last.n}` : ""}</small></span>${mathDots(u.best, "這週最好")}<span class="kr-n">${u.best.r} / ${u.best.n}</span></li>`).join("")}</ul><p class="kr-tip">圓點是這週最好的一次，塗滿的是第一次檢查就答對的題目；之後改對的不算進去。</p></div>`
        : "";
      // 寫字練習：上次沒寫好的字（2026-12-23 起）
      const hand = wr && wr.again.length ? `<div class="kr-tricky kr-hand"><h4>還要再練寫的字</h4><p class="kr-chars">${wr.again.map((c) => `<span>${E(c)}</span>`).join("")}</p><p class="kr-tip">明天打開「寫字」，這幾個字會排在最前面。</p></div>` : "";
      // 國小教室：讀了哪些單元、孩子自己怎麼說（2026-12-23 起）
      const units = un
        ? `<div class="kr-math kr-units"><h4>國小教室</h4><ul>${un.units.map((x) => `<li><span class="kr-unit"><b>${E(x.title)}</b><small>${x.grade ? `${GRADE_NAME[x.grade]}${E(x.subject)}` : ""}</small></span>${mathDots({ r: x.r, n: x.n }, "這週最好")}<span class="kr-n">${x.r} / ${x.n}</span></li>`).join("")}</ul>${un.teach ? `<p class="kr-tip">教說說：${un.teach.n} 個單元，第一次就教對 ${un.teach.full} 個。${un.teach.again.length ? `教錯過、後來教對的：${un.teach.again.map((x) => `「${E(x)}」`).join("、")}。` : ""}</p>` : ""}${un.said ? `<p class="kr-tip">${E(k.name)}怎麼說「${E(un.said.title)}」：${E(un.said.text)}</p>` : ""}</div>`
        : "";
      // 大圖版：還常聽錯的英文字（2026-12-23 起）
      const ear =
        tt && tt.hard.length
          ? `<div class="kr-tricky kr-ear"><h4>還常聽錯的英文字</h4><ul>${tt.hard.map((x) => `<li><span class="kr-word" lang="en">${E(x.word)}</span><span class="kr-zh">${E(x.zh)}</span>${speakButton(x.word)}</li>`).join("")}</ul><p class="kr-tip">找找看家裡有沒有這些東西，指著東西說一次英文，比再考一次更有用。</p></div>`
          : "";
      // 英文路：走到第幾站，在家可以說的一句話（2026-12-24 起）
      const way = tt && L.TotsWeeks ? L.TotsWeeks.now(state, k.id) : null;
      const road = way
        ? `<div class="kr-tricky kr-road"><h4>英文路走到第 ${way.week.n} 站：${E(way.week.zh)}</h4><p class="kr-tip">一共 26 站。這一站有 ${way.stops.length} 件事，做完 ${way.stops.filter((x) => x.done).length} 件。</p><ul><li><span class="kr-word" lang="en">${E(way.week.home[0])}</span><span class="kr-zh">${E(way.week.home[1])}</span>${speakButton(way.week.home[0])}</li></ul><p class="kr-tip">在家裡用得到的時候，對${E(k.name)}說這一句就好，不用考他。</p></div>`
        : "";
      // 立體故事書：讀了哪幾本（2026-12-23 起）
      const books = sb
        ? `<div class="kr-math kr-books"><h4>故事書</h4><ul>${sb.books.map((x) => `<li><span class="kr-unit"><b>${E(x.title)}</b><small>${x.w ? "世說新語" : `${GRADE_NAME[x.grade]}，看過 ${x.ends} 個結局`}</small></span>${x.r ? `${mathDots({ r: x.r, n: x.n }, "最好")}<span class="kr-n">${x.r} / ${x.n}</span>` : ""}</li>`).join("")}</ul><p class="kr-tip">可以問${E(k.name)}：「如果是你，你會怎麼選？為什麼？」比問他書裡寫了什麼更有意思。</p>${sb.books.filter((x) => x.talk).slice(-1).map((x) => `<p class="kr-tip">《${E(x.title)}》最後留了一題給全家聊，沒有標準答案：「${E(x.talk)}」</p>`).join("")}</div>`
        : "";
      // 出門任務：這週的觀察本（照片只在這台裝置上）
      const walk = fd
        ? `<div class="kr-math kr-field"><h4>出門任務的觀察本</h4><ul class="fd-shots">${fd.items.map((x, i) => `<li class="fd-shot" style="--r:${i % 2 ? 1.2 : -1.2}deg"><figure>${x.photo ? `<img data-photo="${E(x.k)}" alt="${E(x.title)}" />` : ""}<figcaption><b>${E(x.title)}</b>${x.text ? `<p>${E(x.text)}</p>` : ""}</figcaption></figure></li>`).join("")}</ul></div>`
        : "";
      // 音樂教室：練了哪幾首、會了幾句（2026-12-31 起）
      const tunes = mu && mu.songs.length
        ? `<div class="kr-math kr-music"><h4>音樂教室</h4><ul>${mu.songs.slice(0, 8).map((x) => `<li><span class="kr-unit"><b>${E(x.n)}</b><small>${[["鋼琴", x.p], ["空靈鼓", x.d]].filter(([, n]) => n).map(([t, n]) => (x.k && n >= x.k ? `${t}整首會了` : `${t}會 ${n} 句`)).concat(x.best ? [`跟著拍子 ${x.best} 分`] : []).join("，") || "開始練了"}</small></span>${x.k ? `${mathDots({ r: Math.min(x.k, Math.max(x.p, x.d)), n: x.k }, "會了")}<span class="kr-n">${Math.min(x.k, Math.max(x.p, x.d))} / ${x.k}</span>` : ""}</li>`).join("")}</ul><p class="kr-tip">請${E(k.name)}彈給你聽。彈錯了不用提醒，聽完說一句你喜歡哪一段</p></div>`
        : "";
      // 學校教材：模擬考幾分、還有幾題要再練（2027-01-01 起）
      const bags = ba && ba.packs.length
        ? `<div class="kr-math kr-bag"><h4>學校教材</h4><ul>${ba.packs.map((p) => `<li><span class="kr-unit"><b>${E(p.n)}</b><small>${[p.left > 0 ? `還有 ${p.left} 天考試` : p.left === 0 ? "今天考試" : "", p.wrong ? `還有 ${p.wrong} 題錯題要練` : p.fixed ? "錯題都練會了" : ""].filter(Boolean).join("，")}</small></span><span class="kr-n">${p.exams.length ? `模擬考 ${p.exams.map((x) => `${x.score} 分${x.short ? "（半張）" : ""}`).join("、")}` : "還沒寫模擬考"}</span></li>`).join("")}</ul></div>`
        : "";
      body = `${weekPictureHTML(k, now)}<dl class="kr-grid">${tiles.join("")}</dl>${fb}${bags}${tricky}${say}${road}${ear}${units}${books}${walk}${math}${tunes}${hand}`;
    }
    return `<details class="kid-report"><summary>${icon("chart")}<span class="kr-title">這週的學習報告</span><small>${E(R.md(rep.from))}～${E(R.md(rep.to))}</small></summary><div class="kr-body">${body}<div class="actions"><button type="button" class="secondary small" data-copy-report="${E(k.id)}">${icon("copy")}複製這週摘要</button></div><div class="kr-copy-area"></div></div></details>`;
  }
  function bindReports() {
    // 觀察本的照片：打開這一週的報告才讀進來
    main.querySelectorAll(".kid-report").forEach((x) => x.addEventListener("toggle", () => x.open && L.FieldUI && L.FieldUI.fill && L.FieldUI.fill(x), { once: true }));
    main.querySelectorAll("[data-copy-report]").forEach(
      (b) =>
        (b.onclick = safe(async () => {
          const k = state.students.find((x) => x.id === b.dataset.copyReport);
          if (!k) return;
          const one = L.Growth ? L.Growth.build(state, k.id, new Date()).one : null;
          const text = L.WeekReport.text(L.WeekReport.build(state, k.id, new Date()), k.name) + (one ? `\n・這週可以陪${k.name}做的一件事：${one.title}。${one.how}` : "");
          try {
            await navigator.clipboard.writeText(text);
            notice("已複製這週摘要，可以貼到 LINE 或訊息給家人。");
          } catch (_) {
            // 不能自動複製（例如直接開檔案）：把文字放出來，選好讓家長自己複製
            const area = b.closest(".kr-body").querySelector(".kr-copy-area");
            area.innerHTML = `<label class="visually-hidden" for="kr-copy-${E(k.id)}">這週摘要</label><textarea class="kr-copy" id="kr-copy-${E(k.id)}" readonly rows="7">${E(text)}</textarea>`;
            const field = area.querySelector("textarea");
            field.focus();
            field.select();
            notice("請按 Ctrl+C 或 ⌘C 複製已選取的摘要。");
          }
        })),
    );
  }
  // ---------- 這三個月（js/growth.js、js/growth-ui.js） ----------
  // 每張卡片上的一行：這週可以陪他做什麼、進去看跨週的圖
  function changeLine(k, now) {
    if (!L.Growth || !L.GrowthUI) return "";
    let one = null;
    try {
      one = L.Growth.build(state, k.id, now).one;
    } catch (_) {
      /* 算不出來就只放連結 */
    }
    return `<a class="kid-change" href="#change/${encodeURIComponent(k.id)}">${one ? `<small>這週可以陪${E(k.name)}</small><b>${E(one.title)}</b>` : ""}<span>看這三個月的變化${icon("next")}</span></a>`;
  }
  function changePage(id) {
    const k = state.students.find((x) => x.id === id);
    if (!k) return L.Router.go("parent");
    const q = L.Growth.build(state, k.id, new Date());
    main.innerHTML = crumbTo("#parent", "家長專區") + pageHead(`${E(k.name)}，這三個月`, E(L.Growth.lead(q))) + L.GrowthUI.html(q, k.name, { E, icon });
    L.GrowthUI.bind(main, {
      go: (href) => {
        // 孩子的頁面：先換成這個孩子
        if (state.currentStudent !== k.id) mutate((s) => L.Profiles.select(s, k.id));
        L.Router.go(href.slice(1));
      },
    });
  }
  function kidOverviewHTML() {
    const now = new Date();
    if (!state.students.length)
      return `<div class="empty">${Art.mascot("curious")}<h2>還沒有孩子的名字</h2><p class="muted">在下方新增後，孩子就能選自己的名字開始練習。</p></div>`;
    return `<div class="kids-grid">${state.students
      .map((k) => {
        const sum = L.Profiles.summary(state, k.id);
        const o = L.Vocab.overview(state, k.id, now);
        const last = L.Profiles.lastActive(state, k.id);
        const days = L.Profiles.week(state, k.id, now);
        const on = days.filter((d) => d.on).length;
        const voice = latestVoice(k);
        return `<article class="card kid-card${L.Profiles.isAdult(k) ? " is-adult" : ""}"><div class="kid-head">${avatar(k, "lg")}<div><h3>${E(k.name)}${roleTag(k)}</h3><span class="kid-last" data-cloud-kid="${E(k.id)}">${(cloudOn() && E(L.CloudUI.kidLine(k.id))) || (last ? "最近學習：" + dayText(last) : sum.concepts ? `已完成 ${sum.concepts} 個概念` : "還沒開始練習")}</span></div>${state.currentStudent === k.id ? '<span class="badge soft">目前學生</span>' : ""}</div><div class="kid-week">${weekHTML(days)}<small>${on} / 7 天</small></div><dl class="kid-stats"><div><dt>完成概念</dt><dd>${sum.concepts}<small> 個</small></dd></div><div><dt>熟練單字</dt><dd>${o.mastered}<small> 個</small></dd></div><div><dt>今天要複習</dt><dd>${o.due}<small> 個</small></dd></div></dl>${changeLine(k, now)}${dailyKidLine(k)}${examKidLine(k)}${totKidLine(k)}${o.wrong ? `<p class="kid-due">錯題本裡有 ${o.wrong} 個字，可以陪${E(k.name)}再練一次。</p>` : ""}${voice ? `<details class="kid-voice"><summary>${icon("chat")}讀讀${E(k.name)}怎麼說「${E(voice.title)}」</summary><blockquote>${E(voice.text)}</blockquote></details>` : `<p class="kid-voice empty-voice">${icon("chat")}還沒有寫下自己的說明</p>`}${weekReportHTML(k, now)}</article>`;
      })
      .join("")}</div>`;
  }
  // 家長專區：這個孩子用不用大圖版
  function totKidLine(k) {
    if (!L.Tots || !L.TotsUI || !L.TotsUI.page || L.Profiles.isAdult(k)) return "";
    const on = L.Tots.isOn(state, k.id),
      w = L.Tots.week(state, k.id, new Date());
    const times = w.areas.reduce((n, x) => n + x, 0);
    const did = times ? `最近 7 天玩了 ${times} 次${w.met ? `，認識 ${w.met} 個英文字` : ""}` : "還不識字也能自己玩，全部用講的";
    return `<div class="kid-tot"><button type="button" class="who-switch" role="switch" aria-checked="${on}" data-kid-tot="${E(k.id)}"><span><b>大圖版</b><small>${did}</small></span><i aria-hidden="true"></i></button></div>`;
  }
  function pinCardHTML() {
    const st = Lock.status();
    if (pendingCode)
      return `${codeHTML(pendingCode, "家長密碼已設定。這是復原碼（只會顯示這一次）：")}<div class="actions"><button id="code-saved">我已經保存復原碼</button></div>`;
    if (!st.set)
      return `<p class="muted">還沒有設定。設定後，孩子只能練習；備課、修改單字本、管理孩子和備份資料都要先輸入密碼。</p><form id="pin-set-form" class="pin-form"><div class="fields"><div><label for="pin-new">家長密碼（4 到 8 位數字）</label><input id="pin-new" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off"></div><div><label for="pin-new2">再輸入一次</label><input id="pin-new2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off"></div></div><p class="muted"><small>請不要使用提款卡或其他帳號的密碼。</small></p><div class="actions"><button type="submit">${icon("lock")}設定家長密碼</button></div></form>`;
    return `<p class="muted">已設定。${st.unlocked ? `目前已解鎖，${Lock.UNLOCK_MINUTES} 分鐘沒有操作會自動上鎖。` : ""}</p><div class="actions"><button id="pin-change" class="secondary" aria-expanded="false">修改密碼</button><button id="pin-new-code" class="secondary">產生新的復原碼</button><button id="pin-remove" class="quiet">移除家長密碼</button></div><form id="pin-change-form" class="pin-form" hidden><div class="fields"><div><label for="pin-change-1">新的家長密碼（4 到 8 位數字）</label><input id="pin-change-1" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off"></div><div><label for="pin-change-2">再輸入一次</label><input id="pin-change-2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off"></div></div><div class="actions"><button type="submit">儲存新密碼</button></div></form>`;
  }
  function installHTML() {
    const name = E(Brand.shortName);
    switch (L.PWA.installState()) {
      case "installed":
        return `<p>✓ 已安裝在這台裝置，可以從主畫面開啟，也能離線使用。</p>`;
      case "prompt":
        return `<p>可以把 ${name} 安裝到這台裝置，像一般 App 一樣從主畫面開啟、離線使用。</p><button id="install-app">安裝到這台裝置</button>`;
      case "ios":
        return `<p>iPhone／iPad：在 Safari 按下方的「分享」按鈕，再選「加入主畫面」。</p><p class="muted"><small>在 Safari 裡，如果有 7 天的使用期間都沒開啟這個網站，Safari 可能清除它的資料；加入主畫面後使用就不受這個限制。</small></p>`;
      case "file":
        return `<p class="muted">目前是直接開啟檔案。發佈到網站後，才能安裝到主畫面和離線使用。</p>`;
      default:
        return L.PWA.supported()
          ? `<p>可以用瀏覽器選單裡的「安裝應用程式」或「加到主畫面」安裝，之後就能離線使用。</p>`
          : `<p class="muted">這個瀏覽器不支援離線使用；連上網路時可以照常使用。</p>`;
    }
  }
  function parentHub() {
    const st = Lock.status();
    renderedUnlocked = st.set;
    const errors = errorLog();
    const ai = AI.status();
    const age = backupAgeDays();
    const strip = `<ul class="status-strip">${st.set ? `<li>${icon("shield")}家長密碼已設定</li>` : ""}${cloudOn() ? `<li>${icon("refresh")}<span data-cloud-line>${E(L.CloudUI.line())}</span></li>` : `<li${age === null || age >= BACKUP_REMIND_DAYS ? ' class="attention"' : ""}>${icon("download")}上次備份：${lastBackupText()}</li>`}<li>${icon("sparkle")}AI：${ai.active ? `${E(ai.provider.short)} 自動整理` : "複製貼上"}</li></ul>`;
    main.innerHTML =
      `<header class="page-head desk-head glass-head"><div><p class="kicker">${icon("calendar")}${E(new Date().toLocaleDateString("zh-TW", { month: "long", day: "numeric", weekday: "long" }))}</p><h1>家長專區</h1><p class="lead">${st.set ? "管理孩子的學習內容和資料。孩子只能練習，這裡的功能都要家長密碼。" : "管理孩子的學習內容和資料。建議設定家長密碼，孩子就不會誤觸這裡的功能。"}</p>${strip}</div>${st.set ? `<button id="lock-now" class="secondary">${icon("lock")}立即上鎖</button>` : ""}</header>` +
      `<div class="stack">${st.set ? "" : `<div class="pin-banner">${icon("shield")}<div><strong>設定家長密碼，讓孩子只能練習</strong><p>設定後，備課、修改單字本、管理孩子和備份資料都要先輸入密碼。</p></div><button type="button" class="button" data-scroll="pin-card">設定密碼</button></div>`}${backupReminderHTML()}<section aria-labelledby="kids-title"><div class="section-title"><h2 id="kids-title">${icon("family")}${anyAdult() ? "家人的學習狀況" : "孩子的學習狀況"}</h2></div>${kidOverviewHTML()}<form id="hub-add-kid" class="add-student card flat"><label for="hub-kid-name">新增一個人（名字或暱稱）</label><div class="inline-row"><input id="hub-kid-name" maxlength="20" autocomplete="off" placeholder="例如：小明、爸爸"><button type="submit">${icon("plus")}新增</button></div>${rolePickHTML("hub-kid-role")}<p class="muted role-note">大人也可以有自己的身份，一起用每日新字自學：從職場常用的字開始，AI 批改用大人的說法。</p></form></section>${L.VoicesUI && !TRIAL && state.students.some((x) => !L.Profiles.isAdult(x)) ? L.VoicesUI.banner(icon) : ""}<section aria-labelledby="tools-title"><div class="section-title"><h2 id="tools-title">${icon("pencil")}教材與工具</h2></div><div class="parent-tools">${L.CloudUI && !TRIAL ? L.CloudUI.cardHTML(icon, E) : ""}<article class="card tool-card"><span class="tool-icon">${icon("pencil")}</span><h3>備課工作室</h3><p>把課本或講義交給 AI 整理成課程，或修改書架上的課程。</p><div class="actions"><a class="button" href="#teacher">開始備課 ${icon("arrow")}</a></div></article><article class="card tool-card"><span class="tool-icon">${icon("cards")}</span><h3>單字本</h3><p>拍下課本的單字表交給 AI 整理。修改單字、印練習卷在「資料管理」。</p><div class="actions"><a class="button" href="#vocab/new">新增單字本 ${icon("arrow")}</a></div></article><article class="card tool-card"><span class="tool-icon">${icon("star")}</span><h3>每日新字</h3><p>大人和小孩自學的領域和單字：AI、Business、Procurement 等。可以新增領域、自己加字，或請 AI 幫忙加字。</p><div class="actions"><a class="button secondary" href="#daily/domains">管理領域 ${icon("arrow")}</a></div></article><article class="card tool-card"><span class="tool-icon">${icon("image")}</span><h3>看圖猜字的圖片</h3><p>孩子學的字有內建的圖（用 ChatGPT 畫好、每張都看過），看圖猜字自動出題。哪張不對可以不出。</p><div class="actions"><a class="button secondary" href="#pics">看看有哪些圖 ${icon("arrow")}</a></div></article>${aiCardHTML()}<article class="card tool-card"><span class="tool-icon">${icon("folder")}</span><h3>資料管理</h3><p>孩子、課程和單字本的管理，備份與還原。</p><div class="actions"><a class="button secondary" href="#data">開啟資料管理 ${icon("arrow")}</a></div></article>${L.Trial && !TRIAL ? `<article class="card tool-card"><span class="tool-icon">${icon("play")}</span><h3>試用每個功能</h3><p>用示範內容把每個功能玩一遍。不會動到孩子的資料，結束後回到這裡。</p><div class="actions"><button type="button" class="secondary" id="hub-try">開始試用 ${icon("arrow")}</button></div></article>` : ""}</div></section><section aria-labelledby="settings-title"><div class="section-title"><h2 id="settings-title">${icon("gear")}設定與支援</h2></div><div class="settings-grid"><section class="card" id="pin-card"><h2>${icon("lock")}家長密碼</h2>${pinCardHTML()}</section><section class="card"><h2>${icon("phone")}安裝與資料保存</h2>${installHTML()}<p id="persist-status" class="muted">正在確認瀏覽器是否會長期保留資料……</p><p>上次下載備份：<strong>${lastBackupText()}</strong></p><button class="secondary" data-backup-now>${icon("download")}下載資料備份</button></section>${L.Remind ? remindCardHTML() : ""}${L.Hear ? `<section class="card hear-set" id="hear-card" aria-labelledby="hear-set-title"><h2 id="hear-set-title">${icon("mic")}我念念看：系統聽</h2>${hearSettingsHTML()}</section>` : ""}<section class="card about-row"><h2>${icon("info")}關於與支援</h2><p>${E(Brand.name)} ${E(Brand.edition)} · 版本 ${E(Brand.version)}<span id="build-code"></span></p><p><a href="#about">關於與聯絡方式</a> · <a href="#privacy">隱私權政策</a> · <a href="#terms">使用條款</a></p>${L.PWA.supported() ? `<div class="actions"><button type="button" id="look-update" class="secondary">${icon("refresh")}看看有沒有新版本</button><p id="look-update-says" role="status"></p></div>` : ""}${errors.length ? `<p class="muted">這台裝置記錄了 ${errors.length} 筆程式錯誤。聯絡客服時可以附上錯誤報告（不含孩子的名字或學習內容）。</p><div class="actions"><button id="errors-download" class="secondary">下載錯誤報告</button><button id="errors-clear" class="quiet">清除錯誤紀錄</button></div>` : ""}</section></div></section></div>`;
    main.querySelectorAll("[data-scroll]").forEach(
      (b) =>
        (b.onclick = () => {
          const target = document.getElementById(b.dataset.scroll);
          if (!target) return;
          target.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
          const field = target.querySelector("input");
          if (field) field.focus({ preventScroll: true });
        }),
    );
    button("hub-try", () => L.Trial.start());
    bindBackupButtons(() => parentHub());
    bindReports();
    main.querySelectorAll("[data-kid-tot]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          const k = state.students.find((x) => x.id === b.dataset.kidTot);
          const on = !L.Tots.isOn(state, k.id);
          mutate((s) => L.Tots.setOn(s, k.id, on));
          b.setAttribute("aria-checked", String(on));
          notice(on ? `${k.name}的首頁換成大圖版了。` : `${k.name}的首頁換回一般版了。`);
        })),
    );
    main.querySelectorAll("[data-kid-exam]").forEach(
      (b) =>
        (b.onclick = safe(() => {
          if (state.currentStudent !== b.dataset.kidExam) mutate((s) => L.Profiles.select(s, b.dataset.kidExam));
          L.Router.go("exam");
        })),
    );
    bindSpeak();
    bindHearSettings();
    bindRemind();
    $("#hub-add-kid").onsubmit = safe((e) => {
      e.preventDefault();
      parentOnly();
      const role = readRole($("#hub-add-kid"), "hub-kid-role");
      const added = mutate((s) => {
        const kid = L.Profiles.add(s, $("#hub-kid-name").value, role);
        if (!s.currentStudent) L.Profiles.select(s, kid.id);
        return kid;
      });
      parentHub();
      notice(`已新增「${added.name}」${role === "adult" ? "（大人）" : ""}。`);
    });
    button("code-saved", () => {
      pendingCode = null;
      parentHub();
    });
    bindCodeSave(pendingCode);
    const setForm = $("#pin-set-form");
    if (setForm)
      setForm.onsubmit = safe((e) => {
        e.preventDefault();
        pendingCode = Lock.setPin(readNewPin("#pin-new", "#pin-new2"));
        updateParentLink();
        parentHub();
        notice("家長密碼已設定。請保存復原碼。");
      });
    button("lock-now", () => {
      Lock.lock();
      updateParentLink();
      render();
      notice("家長專區已上鎖。");
    });
    button("pin-change", () => {
      const form = $("#pin-change-form");
      form.hidden = !form.hidden;
      $("#pin-change").setAttribute("aria-expanded", String(!form.hidden));
      if (!form.hidden) $("#pin-change-1").focus();
    });
    const changeForm = $("#pin-change-form");
    if (changeForm)
      changeForm.onsubmit = safe((e) => {
        e.preventDefault();
        parentOnly();
        Lock.changePin(readNewPin("#pin-change-1", "#pin-change-2"));
        parentHub();
        notice("家長密碼已更新。復原碼不變。");
      });
    button("pin-new-code", () => {
      parentOnly();
      if (!confirm("產生新的復原碼後，舊的復原碼就不能再用。要繼續嗎？")) return;
      pendingCode = Lock.newRecoveryCode();
      parentHub();
      notice("已產生新的復原碼，請保存。");
    });
    button("pin-remove", () => {
      parentOnly();
      if (
        !confirm(
          "移除家長密碼後，孩子也能進入家長專區，修改課程、單字本和孩子名單；孩子練習時的 AI 批改也會一起關閉。要移除嗎？",
        )
      )
        return;
      Lock.remove();
      // 孩子練習時的 AI 批改要有家長密碼：移除密碼時一起關閉
      let kidsOff = false;
      try {
        const ai = AI.settings();
        if (ai.kids) {
          ai.kids = false;
          AI.save(ai);
          kidsOff = true;
        }
      } catch (_) {}
      renderedUnlocked = false;
      updateParentLink();
      parentHub();
      notice(
        kidsOff
          ? "已移除家長密碼。孩子練習時的 AI 批改也一起關閉了（要有家長密碼才能開啟）。"
          : "已移除家長密碼。",
      );
    });
    button("install-app", async () => {
      const ok = await L.PWA.promptInstall();
      parentHub();
      if (ok) notice("已安裝到這台裝置。");
    });
    // 每次更新，版本代碼都不一樣：拿來對照每一台裝置是不是同一版
    const codeText = (v) => (v ? `（代碼 ${L.PWA.code(v)}）` : "");
    L.PWA.running().then((v) => {
      const el = $("#build-code");
      if (el) el.textContent = codeText(v);
    });
    button("look-update", async () => {
      const b = $("#look-update"),
        says = (t) => $("#look-update-says") && ($("#look-update-says").textContent = t);
      b.disabled = true;
      says("正在看網站上的版本……");
      const r = await L.PWA.lookForUpdate(() => says("網站上有新版本，正在下載，大概要一分鐘……"));
      b.disabled = false;
      says(
        {
          same: `✓ 已經是最新的版本，和網站上一樣${codeText(r.site)}。`,
          ready: `新版本${codeText(r.site)}下載好了，按最上面的「立即更新」就會換上。`,
          broken: `網站上有新版本${codeText(r.site)}，可是檔案沒有齊，裝不起來。過幾分鐘再按一次；如果是您自己上傳的，看看是不是有一批沒有傳到。`,
          slow: `網站上有新版本${codeText(r.site)}，還在下載。好了以後，最上面會出現「立即更新」。`,
          none: `這個瀏覽器沒有存離線版，每次打開的都是網站上的版本${codeText(r.site)}。`,
        }[r.state] || "現在連不上網站，等有網路的時候再看一次。",
      );
    });
    button("errors-download", async () => {
      const build = await L.PWA.running();
      download(
        `learning-studio-error-report-${todayStamp()}.json`,
        JSON.stringify(
          { product: Brand.name, version: Brand.version, build: build || undefined, errors: errorLog() },
          null,
          2,
        ),
      );
    });
    button("errors-clear", () => {
      parentOnly();
      deviceSet(ERRORS_KEY, null);
      parentHub();
      notice("已清除錯誤紀錄。");
    });
    L.PWA.persisted().then((ok) => {
      const el = $("#persist-status");
      if (!el) return;
      if (ok === true)
        el.textContent = "✓ 瀏覽器已經答應長期保留這裡的資料。仍建議定期下載備份。";
      else if (ok === false) {
        el.className = "persist-line muted";
        el.innerHTML =
          '<span>瀏覽器還沒答應長期保留資料（空間不足時可能被清除），請定期下載備份。</span><button type="button" class="secondary small" id="persist-ask">請瀏覽器保留資料</button>';
        button("persist-ask", async () => {
          const granted = await L.PWA.persist();
          notice(
            granted
              ? "瀏覽器已經答應長期保留資料。"
              : "瀏覽器沒有答應。安裝到主畫面或常常使用後，瀏覽器通常會答應；在那之前請定期下載備份。",
            !granted,
          );
          parentHub();
        });
      } else el.textContent = "這個瀏覽器無法確認資料保存狀態，請定期下載備份。";
    });
  }
  // ---------- 每日提醒（js/remind.js）：做一個行事曆檔，時間到由行事曆提醒 ----------
  const REMIND_KEY = L.Storage.KEY + ":remind"; // 上次選的時間和日子，只記在這台裝置
  function remindSaved() {
    try {
      const v = JSON.parse(deviceGet(REMIND_KEY) || "null");
      if (v && /^([01]\d|2[0-3]):[0-5]\d$/.test(v.time) && Array.isArray(v.days) && v.days.every((d) => Number.isInteger(d) && d >= 0 && d < 7)) return v;
    } catch (_) {
      // 讀不到就用預設
    }
    return { time: "19:00", days: [1, 2, 3, 4, 5] };
  }
  function remindCardHTML() {
    const v = remindSaved();
    return `<section class="card remind" id="remind-card"><h2>${icon("calendar")}每日提醒</h2><p>時間到，行事曆會提醒孩子做今天的一小份。App 沒開也會響。</p><form id="remind-form"><label for="remind-time">幾點提醒</label><input type="time" id="remind-time" value="${E(v.time)}" required><fieldset><legend>哪幾天</legend><div class="rm-days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<label><input type="checkbox" value="${d}"${v.days.includes(d) ? " checked" : ""}><span>${"日一二三四五六"[d]}</span></label>`).join("")}</div></fieldset><button type="submit">${icon("download")}加到行事曆</button></form><p class="muted" id="remind-note">會下載一個行事曆檔。打開它，按「加入」就好。要改時間，先在行事曆刪掉舊的，再加一次新的。</p></section>`;
  }
  function bindRemind() {
    const form = $("#remind-form");
    if (!form) return;
    form.onsubmit = safe((e) => {
      e.preventDefault();
      parentOnly();
      const time = $("#remind-time").value;
      const days = Array.from(form.querySelectorAll("input[type=checkbox]:checked"), (x) => Number(x.value));
      const text = L.Remind.ics({
        time,
        days,
        title: "Learning Studio：今天的一小份",
        note: "打開 Learning Studio，做今天的一小份。大約十分鐘。",
        url: /^https:/.test(location.protocol) ? location.origin + location.pathname : "",
      });
      deviceSet(REMIND_KEY, JSON.stringify({ time, days }));
      download("每日學習提醒.ics", text, "text/calendar;charset=utf-8");
      $("#remind-note").textContent = `已下載「每日學習提醒.ics」：${L.Remind.dayText(days)} ${time}。打開它，按「加入」就會提醒。`;
    });
  }
  // ---------- 我念念看：系統聽（家長專區，設定只存在這台裝置） ----------
  const HEAR_SAVED = {
    local: "已設定：只在這台裝置上辨識。",
    cloud: "已設定：裝置上不能辨識時，用瀏覽器的雲端辨識。",
    off: "已設定：只檢查聲音，不比對每個字。",
  };
  function hearSettingsHTML() {
    const m = L.Hear.mode();
    const opt = (v, title, desc) =>
      `<label class="hear-opt"><input type="radio" name="hear-mode" value="${v}"${m === v ? " checked" : ""}><span class="hear-opt-text"><strong>${title}</strong><small>${desc}</small></span></label>`;
    return `<p>孩子按「我念念看」念完，App 會在這台裝置上檢查聲音大小、快慢和停頓。用語音辨識，還會一個字一個字比對系統有沒有聽懂，給一到三顆星。錄音都不會存下來。「用說的」回答問題（把聲音變成文字）也照這裡的設定。</p><fieldset class="hear-modes"><legend>每個字的比對（語音辨識）</legend>${opt("local", "只在這台裝置上辨識（建議）", "聲音不會離開這台裝置。要瀏覽器支援，例如新版 Chrome。")}${opt("cloud", "也可以用瀏覽器的雲端辨識", "裝置上不能辨識時，把聲音交給瀏覽器的語音服務轉成文字（Chrome 是 Google，Safari 是 Apple，Edge 是 Microsoft）。")}${opt("off", "不比對", "只檢查聲音大小、快慢和停頓。")}</fieldset><p id="hear-status" class="hear-status" role="status">正在確認這個瀏覽器能不能辨識英文……</p><div id="hear-actions" class="actions"></div><p class="muted" id="say-status" role="status"></p><div class="actions" id="say-actions"></div><p class="mic-check-link">${icon("mic")}<span>念完聽不到自己的聲音？<a href="#mic-check">檢查錄音</a>，把結果傳給我們。</span></p>`;
  }
  // 這個瀏覽器能不能辨識、在哪裡辨識；可以下載裝置上的英文辨識時，給一個下載按鈕
  function hearStatus() {
    const el = $("#hear-status");
    if (!el || !L.Hear) return;
    sayStatus();
    L.Hear.status().then((st) => {
      if (!el.isConnected) return;
      const m = L.Hear.mode();
      const who = st.vendor ? `${st.vendor} 的語音服務` : "瀏覽器的語音服務";
      let text = "";
      let install = false;
      let recheck = false;
      let retry = false;
      if (m === "off") text = "目前不比對：孩子念完只檢查聲音大小、快慢和停頓。";
      else if (!st.api)
        text = "這個瀏覽器不能辨識語音：孩子念完只會檢查聲音大小、快慢和停頓。要比對每個字，可以改用 Chrome、Edge 或 Safari。";
      else if (st.local === "available") text = "✓ 這個瀏覽器可以在裝置上辨識英文，聲音不會離開這台裝置。";
      else if (st.local === "downloadable") {
        text = "這個瀏覽器可以在裝置上辨識英文，要先下載英文語音辨識（由瀏覽器下載，下載一次就好）。";
        install = true;
      } else if (st.local === "downloading") {
        text = "正在下載英文語音辨識，下載好就能在裝置上辨識。";
        recheck = true;
      }
      else if (m === "cloud" && L.Hear.busy()) {
        text = `這個瀏覽器一邊辨識、一邊錄音時，孩子的錄音會沒有聲音，所以現在「我念念看」只錄孩子的聲音、檢查聲音，不比對每個字。想比對每個字，可以改用 Chrome。`;
        retry = true;
      } else if (m === "cloud")
        text = `這個瀏覽器不能在裝置上辨識，孩子念完會交給 ${who}辨識。${L.Hear.shares() ? "" : "如果一邊辨識就錄不到孩子的聲音，App 會自動改成只錄音。"}`;
      else text = `這個瀏覽器不能在裝置上辨識英文。要比對每個字，請選「也可以用瀏覽器的雲端辨識」（會交給 ${who}）。`;
      el.textContent = text;
      const actions = $("#hear-actions");
      actions.innerHTML = install
        ? `<button type="button" class="secondary" id="hear-install">${icon("download")}下載英文語音辨識</button>`
        : recheck
          ? `<button type="button" class="secondary small" id="hear-recheck">${icon("refresh")}重新確認</button>`
          : retry
            ? `<button type="button" class="secondary small" id="hear-retry">${icon("refresh")}再試一次一起辨識</button>`
            : "";
      button("hear-recheck", () => hearStatus());
      button("hear-retry", () => {
        parentOnly();
        L.Hear.setBusy(false);
        notice("下次「我念念看」會再試一次一邊錄音一邊辨識。");
        hearStatus();
      });
      button("hear-install", async () => {
        parentOnly();
        const b = $("#hear-install");
        b.disabled = true;
        b.innerHTML = `${icon("download")}<span>下載中……</span>`;
        await L.Hear.install();
        const now = await L.Hear.status();
        if (now.local === "available") notice("已經可以在這台裝置上辨識英文。");
        else if (now.local === "downloading") notice("瀏覽器還在下載英文語音辨識，下載好就能在裝置上辨識。");
        else notice("沒有下載成功，請稍後再試，或選擇用雲端辨識。", true);
        hearStatus();
      });
    });
  }
  // 「用說的」回答問題：這台裝置能不能把中文變成文字，要不要先下載
  function sayStatus() {
    const el = $("#say-status");
    if (!el || !L.Dictate) return;
    L.Dictate.can().then((c) => {
      if (!el.isConnected) return;
      const actions = $("#say-actions");
      const why = c.how === "none" ? c.why : c.how;
      const tail = {
        local: "✓ 可以在這台裝置上辨識中文，聲音不會離開這台裝置。",
        cloud: "會交給瀏覽器的雲端服務辨識中文。",
        off: "關閉。孩子可以打字，或按鍵盤上的麥克風。",
        api: "這個瀏覽器不能辨識語音。孩子可以打字，或按鍵盤上的麥克風。",
        download: "要先下載中文語音辨識（由瀏覽器下載，下載一次就好）。",
        downloading: "正在下載中文語音辨識，下載好就能用。",
        setting: "這個瀏覽器不能在裝置上辨識中文。要用的話，請選「也可以用瀏覽器的雲端辨識」；不選也可以按鍵盤上的麥克風。",
      };
      el.textContent = `「用說的」回答問題：${tail[why]}`;
      actions.innerHTML =
        why === "download"
          ? `<button type="button" class="secondary" id="say-install">${icon("download")}下載中文語音辨識</button>`
          : why === "downloading"
            ? `<button type="button" class="secondary small" id="say-recheck">${icon("refresh")}重新確認</button>`
            : "";
      button("say-recheck", () => sayStatus());
      button("say-install", async () => {
        parentOnly();
        const b = $("#say-install");
        b.disabled = true;
        b.innerHTML = `${icon("download")}<span>下載中……</span>`;
        await L.Dictate.install();
        const now = await L.Dictate.can();
        if (now.how === "local") notice("已經可以在這台裝置上辨識中文。");
        else if (now.why === "downloading") notice("瀏覽器還在下載中文語音辨識，下載好就能用。");
        else notice("沒有下載成功，請稍後再試。孩子可以先按鍵盤上的麥克風。", true);
        sayStatus();
      });
    });
  }
  function bindHearSettings() {
    if (!L.Hear || !$("#hear-card")) return;
    main.querySelectorAll('input[name="hear-mode"]').forEach((r) =>
      r.addEventListener(
        "change",
        safe(() => {
          if (!r.checked) return;
          parentOnly();
          if (!L.Hear.setMode(r.value)) throw Error("這台裝置無法儲存設定。");
          notice(HEAR_SAVED[r.value]);
          hearStatus();
        }),
      ),
    );
    hearStatus();
  }
  // ---------- AI 自動整理設定（家長專區） ----------
  function aiCardHTML() {
    const st = AI.status();
    const text = st.active
      ? `目前：用 ${E(st.provider.name)} 自動整理（金鑰結尾 ${E(st.keyHint.slice(1))}）。孩子練習時的 AI 批改：${st.kids ? "開啟" : "關閉"}。`
      : "目前：複製貼上到你自己的 ChatGPT。也可以填入 API 金鑰，讓 App 直接交給 AI 整理（Google Gemini 有免費方案）。";
    return `<article class="card tool-card"><span class="tool-icon">${icon("sparkle")}</span><h3>AI 自動整理</h3><p>${text}</p><div class="actions"><a class="button secondary" href="#ai">AI 設定 ${icon("arrow")}</a></div></article>`;
  }
  const extLink = (url, text) =>
    `<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ↗</a>`;
  function aiProviderInfo(p) {
    const steps = {
      gemini: [
        `用家長自己的 Google 帳號（須年滿 18 歲）開啟 ${extLink(p.keyUrl, "Google AI Studio 的 API 金鑰頁面")}。`,
        "按「Create API key」（建立 API 金鑰），複製產生的金鑰。",
      ],
      openai: [
        `用家長的帳號登入 OpenAI 開發者平台，開啟 ${extLink(p.keyUrl, "API 金鑰頁面")}。`,
        "按「Create new secret key」建立金鑰並複製。",
      ],
      anthropic: [
        `用家長的帳號登入 Claude 開發者平台，開啟 ${extLink(p.keyUrl, "API 金鑰頁面")}。`,
        "按「Create Key」建立金鑰並複製。",
      ],
    }[p.id];
    const cost = {
      gemini:
        "免費方案不用綁信用卡，但每分鐘、每天的使用次數有上限。如果你在 Google 的專案開啟了付費（Billing），就會改用付費方案、依用量計費（歐洲經濟區、英國、瑞士只能使用付費方案）。建議在金鑰設定裡把金鑰限制成只能用在 Gemini API。",
      openai:
        "OpenAI 的 API 要先在帳戶設定付款方式，依用量計費；可以在帳戶裡設定每月的使用上限。",
      anthropic:
        "Anthropic 的 API 要先購買額度或設定付款方式，依用量計費；可以在帳戶裡設定使用上限。",
    }[p.id];
    const terms =
      p.id === "gemini"
        ? [
            `Google 的 ${extLink(p.termsUrl, "Gemini API 附加條款")}規定：使用者須年滿 18 歲，也不能用在「以未滿 18 歲的人為對象，或可能被他們使用」的網站或 App。本產品是給孩子使用的學習工具，所以使用 Gemini API 很可能不符合 Google 的條款，Google 可能因此限制或停用你的金鑰。`,
            "免費方案送出的內容（教材文字、照片和 AI 的回答），Google 會用來改善它的產品，也可能由人工審查人員閱讀。",
          ]
        : [
            `內容會送到 ${E(p.company)}，依 ${extLink(p.termsUrl, `${E(p.company)} 的條款與政策`)}處理。${E(p.company)} 對提供給未滿 18 歲使用者的服務另有規定，請先閱讀。`,
          ];
    terms.push("請只送出課本和講義的內容，不要放入孩子的全名、照片、學校或其他個人資料。");
    return `<ol class="ai-steps">${steps.map((x) => `<li>${x}</li>`).join("")}<li>貼到下面的「API 金鑰」，勾選同意後按「儲存」。</li></ol><p class="field-note">${cost}</p><div class="warn ai-terms" style="margin-top:16px"><strong>開啟前請先了解</strong><ul>${terms.map((x) => `<li>${x}</li>`).join("")}</ul></div>`;
  }
  const aiAgreeText = (p) =>
    p.id === "gemini"
      ? "我已閱讀上面的說明：了解內容會送到 Google，免費方案的內容會被 Google 用來改善產品、也可能由人工審查，也了解 Google 條款的年齡規定。是否使用由我自行決定。"
      : `我已閱讀上面的說明，了解內容會送到 ${p.company}，並會遵守 ${p.company} 的條款。`;
  const aiKidsNote = (p) =>
    (p.id === "gemini"
      ? "預設關閉。開啟後，孩子寫的說明和回答會直接送到 Google，不需要家長協助；這等於讓孩子使用 Gemini API，但 Google 的條款不允許未滿 18 歲的人使用，免費方案的內容也可能由人工審查。關閉時，孩子仍可以自評，或由家長用複製貼上請 ChatGPT 批改。"
      : `預設關閉。開啟後，孩子寫的說明和回答會直接送到 ${p.company}，不需要家長協助。請先確認 ${p.company} 對未成年使用者的規定。關閉時，孩子仍可以自評，或由家長用複製貼上請 ChatGPT 批改。`) +
    (Lock.isSet() ? "" : "要開啟這個選項，請先在家長專區設定家長密碼，避免孩子自己開啟。");
  const aiKidsConfirm = (p) =>
    p.id === "gemini"
      ? "開啟後，孩子寫的內容會直接送到 Google Gemini。Google 的條款不允許未滿 18 歲的人使用 Gemini API，免費方案的內容也可能由人工審查。確定要開啟嗎？"
      : `開啟後，孩子寫的內容會直接送到 ${p.company}。確定要開啟嗎？`;
  const aiDetailHTML = (err) =>
    err.detail
      ? `<details class="ai-detail"><summary>技術細節</summary><code>${E(err.detail)}</code></details>`
      : "";
  // 寫不進瀏覽器（例如空間不足或私密瀏覽）時，說明原因
  function saveAI(change) {
    try {
      return change();
    } catch (_) {
      throw Error("無法儲存設定：這個瀏覽器目前不能保存資料（可能是空間不足或私密瀏覽模式）。");
    }
  }
  function aiSettings() {
    const s = AI.settings();
    const api = s.mode === "api";
    main.innerHTML =
      crumb() +
      pageHead(
        "AI 自動整理",
        "整理教材時，可以用複製貼上交給你自己的 ChatGPT（預設），也可以填入 AI 服務的 API 金鑰，讓 App 直接交給 AI、自動帶回結果。",
        `${icon("sparkle")}AI 設定`,
      ) +
      `<div class="stack ai-page"><section class="card"><h2>${icon("gear")}整理方式</h2><div class="mode-options" role="radiogroup" aria-label="整理方式"><label class="option"><input type="radio" name="ai-mode" value="manual"${api ? "" : " checked"}><span><strong>複製貼上（預設）</strong><small>把 App 準備好的內容貼到你自己的 ChatGPT，再把回答貼回來。不需要金鑰，App 不會自動送出任何內容。</small></span></label><label class="option"><input type="radio" name="ai-mode" value="api"${api ? " checked" : ""}><span><strong>用 API 自動整理</strong><small>填入你自己申請的 API 金鑰，按一下就由 AI 整理好、自動帶回來。預設使用 Google Gemini 的免費方案。</small></span></label></div></section><section class="card" id="ai-api"${api ? "" : " hidden"}><h2>${icon("key")}AI 服務與金鑰</h2><label for="ai-provider">使用的 AI 服務</label><select id="ai-provider">${AI.providers()
        .map(
          (p) =>
            `<option value="${p.id}"${p.id === s.provider ? " selected" : ""}>${E(p.label)}</option>`,
        )
        .join("")}</select><div id="ai-provider-info" class="ai-info"></div><label for="ai-key">API 金鑰</label><div class="inline-row"><input id="ai-key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="300"><button type="button" id="ai-key-toggle" class="secondary" aria-pressed="false">${icon("eye")}顯示</button></div><div id="ai-key-saved" class="ai-key-saved"></div><details class="ai-advanced"><summary>進階：模型名稱</summary><label for="ai-model">模型名稱</label><input id="ai-model" list="ai-models" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100"><datalist id="ai-models"></datalist><p class="field-note"><span id="ai-model-hint"></span></p></details><label class="check"><input type="checkbox" id="ai-agree"><span id="ai-agree-text"></span></label></section><section class="card" id="ai-kids-card"${api ? "" : " hidden"}><h2>${icon("family")}孩子練習時</h2><label class="check"><input type="checkbox" id="ai-kids"${s.kids ? " checked" : ""}><span>孩子練習時，也可以直接請 AI 批改（用自己的話說明、簡答題、概念連連看、每日新字的造句）</span></label><p id="ai-kids-note" class="muted"></p></section><div class="actions"><button id="ai-save" class="big">${icon("save")}儲存</button></div><div id="ai-result" aria-live="polite"></div></div>`;
    // 依選的服務，換上申請方式、條款說明、已儲存的金鑰與模型
    const fill = () => {
      const p = AI.provider($("#ai-provider").value);
      const cur = AI.settings();
      const saved = cur.keys[p.id];
      $("#ai-provider-info").innerHTML = aiProviderInfo(p);
      $("#ai-key").value = "";
      $("#ai-key").placeholder = saved ? "已儲存；要換一組金鑰時才需要貼上" : "貼上 API 金鑰";
      $("#ai-key-saved").innerHTML = saved
        ? `<p class="muted">已儲存 ${E(p.name)} 的金鑰（結尾 ${E(saved.slice(-4))}）。金鑰只存在這台裝置，不會放進資料備份，也不會傳給我們。</p><button type="button" id="ai-key-remove" class="quiet">${icon("trash")}刪除這組金鑰</button>`
        : '<p class="muted">金鑰只存在這台裝置，不會放進資料備份，也不會傳給我們。</p>';
      $("#ai-model").value = cur.models[p.id] || "";
      $("#ai-model").placeholder = p.model;
      $("#ai-models").innerHTML = p.models
        .map((m) => `<option value="${E(m)}"></option>`)
        .join("");
      $("#ai-model-hint").textContent = `留空就是用預設模型（${p.model}）。服務推出新模型、或停用舊模型時，可以在這裡改成新的名稱。`;
      $("#ai-agree").checked = Boolean(cur.agreed[p.id]);
      $("#ai-agree-text").textContent = aiAgreeText(p);
      $("#ai-kids-note").textContent = aiKidsNote(p);
      button("ai-key-remove", () => {
        parentOnly();
        if (!confirm(`要刪除 ${p.name} 的 API 金鑰嗎？`)) return;
        const wasActive = AI.status().active && AI.settings().provider === p.id;
        saveAI(() => AI.removeKey(p.id));
        aiSettings();
        notice(wasActive ? "已刪除金鑰，改回複製貼上。" : "已刪除金鑰。");
      });
    };
    fill();
    $("#ai-provider").onchange = fill;
    main.querySelectorAll('input[name="ai-mode"]').forEach(
      (radio) =>
        (radio.onchange = () => {
          const on = main.querySelector('input[name="ai-mode"]:checked').value === "api";
          $("#ai-api").hidden = !on;
          $("#ai-kids-card").hidden = !on;
        }),
    );
    button("ai-key-toggle", () => {
      const input = $("#ai-key"),
        show = input.type === "password";
      input.type = show ? "text" : "password";
      $("#ai-key-toggle").innerHTML = icon("eye") + (show ? "隱藏" : "顯示");
      $("#ai-key-toggle").setAttribute("aria-pressed", String(show));
    });
    button("ai-save", async () => {
      parentOnly();
      const next = AI.settings();
      if (main.querySelector('input[name="ai-mode"]:checked').value !== "api") {
        next.mode = "manual";
        saveAI(() => AI.save(next));
        aiSettings();
        notice(
          Object.keys(next.keys).length
            ? "已改成複製貼上。金鑰仍保留在這台裝置，隨時可以切換回來。"
            : "已改成複製貼上。",
        );
        return;
      }
      const p = AI.provider($("#ai-provider").value);
      const typed = $("#ai-key").value.trim();
      if (typed && !AI.validKey(typed))
        throw Error("金鑰的格式不對：請確認有完整複製，中間沒有空白。");
      const key = typed || next.keys[p.id];
      if (!key) throw Error(`請先貼上 ${p.name} 的 API 金鑰。`);
      if (!$("#ai-agree").checked) throw Error("請先閱讀說明，並勾選同意。");
      const model = $("#ai-model").value.trim().replace(/^models\//, "");
      if (model && !AI.validModel(model))
        throw Error("模型名稱只能有英文字母、數字、點、冒號、連字號和底線。");
      const kids = $("#ai-kids").checked;
      // 孩子練習時的 AI 批改：要有家長密碼（孩子不能自己開啟），換了服務也要再確認一次
      if (kids && !Lock.isSet())
        throw Error("要讓孩子練習時使用 AI 批改，請先在家長專區設定家長密碼，避免孩子自己開啟。");
      if (kids && (!next.kids || next.provider !== p.id) && !confirm(aiKidsConfirm(p))) {
        $("#ai-kids").checked = false;
        notice("沒有開啟孩子練習時的 AI 批改，其他設定也還沒儲存；需要時請再按一次「儲存」。");
        return;
      }
      next.mode = "api";
      next.provider = p.id;
      next.keys[p.id] = key;
      if (model) next.models[p.id] = model;
      else delete next.models[p.id];
      if (!next.agreed[p.id]) AI.agree(next, p.id);
      next.kids = kids;
      saveAI(() => AI.save(next));
      aiSettings();
      const box = $("#ai-result");
      box.innerHTML = `<p class="muted" role="status">已儲存，正在測試能不能連上 ${E(p.name)}……</p>`;
      try {
        const r = await AI.test({ timeout: 30000 });
        if (!document.body.contains(box)) return;
        box.innerHTML = `<div class="success">✓ 已儲存，也成功連上 ${E(p.name)}（模型：${E(r.model)}）。${r.fallback ? "原本的預設模型已經停用，這次改用最新的版本。" : ""}之後在備課工作室和新增單字本，按一下就能自動整理。</div>`;
        notice("AI 自動整理已開啟。");
      } catch (err) {
        if (!err || !err.ai) throw err;
        if (!document.body.contains(box)) return;
        box.innerHTML = `<div class="error">已儲存，但連線測試沒有成功：${E(err.message)}${aiDetailHTML(err)}</div>`;
      }
    });
  }
  // ---------- 隱私權政策、使用條款、關於 ----------
  function legalPage(kind) {
    main.innerHTML = L.Legal[kind]();
  }
  // ---------- 試用（js/trial.js） ----------
  const TRIAL = Boolean(L.Trial && L.Trial.on);
  const TRIAL_SEEN = "learning-studio-lite-v2:trial-seen";
  function notInTrial(why) {
    if (TRIAL) throw Error(why);
  }
  const trialSeen = () => {
    try {
      const v = JSON.parse(deviceGet(TRIAL_SEEN) || "[]");
      return new Set(Array.isArray(v) ? v : []);
    } catch (_) {
      return new Set();
    }
  };
  const TRIAL_AT = "learning-studio-lite-v2:trial-at"; // 看到一天裡的哪一段、剛剛打開的示範
  const trialAt = () => {
    try {
      const v = JSON.parse(deviceGet(TRIAL_AT) || "{}");
      return v && typeof v === "object" ? v : {};
    } catch (_) {
      return {};
    }
  };
  const trialKeep = (patch) => deviceSet(TRIAL_AT, JSON.stringify({ ...trialAt(), ...patch }));
  const trialDemos = () => (TRIAL ? L.Trial.LIST.flatMap((g, part) => g.items.flatMap((x) => x.demos.map((d, i) => ({ id: `${x.name}:${i}`, name: x.name, d, part })))) : []);
  function trialPage() {
    if (!TRIAL) {
      L.Router.go("home");
      return;
    }
    const st = currentStudent();
    const at = trialAt();
    L.TrialPlay.render(main, {
      seen: trialSeen(),
      part: Number.isInteger(at.part) && L.TrialPlay.PARTS[at.part] ? at.part : 0,
      icon,
      still: reduceMotion(),
      speak: (w) => speak(w),
      split: (w) => (L.TinyLM && st ? L.TinyLM.split(L.TinyLM.bpeFor(state, st.id), w).map((x) => x.text) : [w]),
      open: safe((id) => openTrial(id)),
      onPart: (part) => trialKeep({ part }),
      bindStop: bindTrialStop,
    });
    // 從示範回來：停在剛剛那個功能的地方，不用從頭找
    if (at.last && lastPath && lastPath !== "try") {
      const name = at.last.split(":")[0];
      const plate = [...main.querySelectorAll(".ty-plate")].find((x) => x.dataset.name === name);
      if (plate) requestAnimationFrame(() => plate.scrollIntoView({ block: "center" }));
    }
  }
  function openTrial(id) {
    const x = trialDemos().find((y) => y.id === id);
    if (!x) throw Error("找不到這個示範。");
    const who = x.d.who || L.Trial.KID;
    if (state.currentStudent !== who) mutate((s) => L.Profiles.select(s, who));
    deviceSet(TRIAL_SEEN, JSON.stringify([...trialSeen().add(id)]));
    trialKeep({ part: x.part, last: id });
    L.Router.go(x.d.go);
  }
  // 橫條：現在試的是哪一個、還沒試過的下一個
  function updateTrialBar(path) {
    if (!TRIAL) return;
    const bar = $("#trial-bar");
    const list = trialDemos();
    const at = path === "try" ? -1 : list.findIndex((x) => x.id === trialAt().last);
    const seen = trialSeen();
    const next = at < 0 ? null : [...list.slice(at + 1), ...list.slice(0, at)].find((x) => !seen.has(x.id));
    bar.querySelector("b").textContent = at < 0 ? "試用中" : `試用：${list[at].name}`;
    const b = $("#trial-next");
    b.hidden = !next;
    if (next) {
      b.innerHTML = `<span>下一個：${E(next.d.t)}</span>${icon("arrow")}`;
      b.onclick = safe(() => openTrial(next.id));
    }
  }
  function bindTrialStop(root) {
    root.querySelectorAll("[data-trial-stop]").forEach(
      (b) =>
        (b.onclick = () => {
          if (confirm("結束試用？試用時做的練習會清掉，不會影響這台裝置原本的資料。")) L.Trial.stop();
        }),
    );
  }

  // ---------- 新手引導（第一次開啟時） ----------
  function firstRun() {
    return (
      !storageBlocked &&
      !deviceGet(ONBOARD_KEY) &&
      !Lock.isSet() &&
      !hasData()
    );
  }
  function finishOnboarding() {
    deviceSet(ONBOARD_KEY, new Date().toISOString());
    onboard = null;
  }
  // 新手引導只在「全新的裝置」，或「這個分頁正在設定、而且沒有上鎖」時出現；
  // 中途離開後上了鎖、或別的分頁已經放進資料，就結束引導，孩子無法從首頁回到引導裡。
  // 回傳 true：顯示引導；"locked"：設定到一半上了鎖，先輸入家長密碼，解鎖後接著設定；false：一般首頁。
  function showOnboarding() {
    if (firstRun()) return true;
    if (onboard && onboard.step !== "welcome")
      return Lock.required() ? "locked" : true;
    if (onboard) finishOnboarding();
    return false;
  }
  // 引導裡會改資料的步驟：上鎖時先到上鎖畫面，解鎖後回到引導。
  function guideOnly() {
    if (Lock.required()) {
      L.Router.go("unlock/home");
      throw Error("家長專區已經上鎖，請先輸入家長密碼，再繼續設定。");
    }
    Lock.touch();
  }
  function onboardShell(step, body) {
    const n = { welcome: 1, pin: 2, code: 2, kids: 3, start: 4 }[step];
    document.body.dataset.mode = "onboard";
    return `<div class="onboard"><section class="card onboard-card${step === "welcome" ? " wide" : ""}"><div class="onboard-steps" role="img" aria-label="第 ${n} 步，共 4 步">${[1, 2, 3, 4].map((i) => `<span class="${i <= n ? "on" : ""}"></span>`).join("")}</div>${body}</section></div>`;
  }
  // 引導步驟的標題：說說＋大標題
  const onboardHead = (pose, title) =>
    `<div class="onboard-head">${Art.mascot(pose)}<h1>${title}</h1></div>`;
  function onboardingPage() {
    if (!onboard) onboard = { step: "welcome" };
    const step = onboard.step;
    // 設了家長密碼之後的步驟：在這裡操作也會延長解鎖時效
    renderedUnlocked = step !== "welcome" && Lock.isSet() && !Lock.required();
    if (step === "welcome") {
      main.innerHTML = onboardShell(
        step,
        `<div class="onboard-hero"><div><p class="kicker">歡迎使用 ${E(Brand.name)} ${E(Brand.edition)}</p><h1 class="display"><span class="ph">陪孩子把理解，</span><span class="ph">變成<em>自己的話。</em></span></h1><p class="lead">${E(Brand.description)}</p><div class="actions"><button id="onboard-go" class="big">開始設定（約 1 分鐘）${icon("arrow")}</button>${L.CloudUI && !TRIAL && L.Cloud.config() ? `<a class="button secondary" id="onboard-cloud" href="#cloud">別台用過了，登入家庭帳號</a>` : ""}<button id="onboard-skip" class="quiet">直接進入，稍後再設定</button></div></div>${L.TownUI && L.TownUI.demo ? `<div class="onboard-town">${L.TownUI.demo()}</div>` : `<div class="onboard-art" aria-hidden="true">${Art.doodle("stars")}<div class="sheet"><small>今天的思考筆記</small><p>我懂了，<br>所以我能解釋。</p><span class="scribble"></span><span class="scribble"></span></div>${Art.stamp("懂了")}${Art.mascot("hello")}</div>`}</div>${L.Trial && !TRIAL ? `<button type="button" id="onboard-try" class="onboard-try"><svg viewBox="0 0 1000 150" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><path class="a" d="M560 132A160 108 0 0 1 880 132"/><circle class="s1" cx="607" cy="56" r="13"/><circle class="s2" cx="720" cy="24" r="13"/><circle class="s3" cx="833" cy="56" r="13"/><path class="h" d="M0 150v-14c190 12 380 0 560-8s300-2 440 8v14z"/></svg><span><b>先試用每個功能</b><small>16 個功能都放好示範，現在就能玩。</small></span>${icon("arrow")}</button>` : ""}<ol class="onboard-flow"><li>${icon("pencil")}<strong>家長備課</strong><span>把課本、講義和單字表交給 AI，整理成課程和單字本。</span></li><li>${icon("book")}<strong>孩子理解</strong><span>一次一個概念：讀懂、試試看；單字每天複習一點。</span></li><li>${icon("chat")}<strong>用自己的話說</strong><span>說給別人聽，才是真的懂了。每個孩子有自己的進度。</span></li></ol><div class="privacy-promise">${icon("shield")}<div><strong>${L.CloudUI && !TRIAL && L.Cloud.config() ? "你的資料由你自己保管" : "你的資料只在這台裝置"}</strong><p>${L.CloudUI && !TRIAL && L.Cloud.config() ? "孩子的名字和學習紀錄存在這台裝置。登入家庭帳號以後，也會放一份在你自己的雲端，讓家裡的裝置互相同步；我們看不到。" : "不用註冊帳號。孩子的名字和學習紀錄只存在這台裝置，我們看不到。"}整理教材時，用的是你自己的 ChatGPT 或 AI 帳號，我們不另外收費。</p></div></div><details class="onboard-restore"><summary>已經有備份檔？從備份還原</summary><div class="filepick"><label for="onboard-restore" class="button secondary">${icon("upload")}選擇備份檔（.json）</label><input type="file" id="onboard-restore" class="visually-hidden" accept=".json,application/json"></div><div id="onboard-restore-preview"></div></details><p class="onboard-legal">開始使用即表示你同意<a href="#terms">使用條款</a>與<a href="#privacy">隱私權政策</a>。</p>`,
      );
      button("onboard-go", () => {
        onboard.step = "pin";
        onboardingPage();
      });
      button("onboard-try", () => L.Trial.start());
      button("onboard-skip", () => {
        finishOnboarding();
        render();
        notice("隨時可以到「家長專區」設定家長密碼、新增孩子。");
      });
      $("#onboard-restore").onchange = safe(async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        try {
          if (f.size > L.Storage.BACKUP_MAX_FILE_BYTES)
            throw Error("備份檔過大，請使用 30 MB 以下的檔案。");
          const inspected = L.Storage.inspect(await f.text());
          const imported = inspected.state;
          $("#onboard-restore-preview").innerHTML =
            `<div class="success">備份檔通過檢查：${imported.students.length} 位孩子、${imported.courses.length} 門課程、${imported.vocab ? imported.vocab.sets.length : 0} 本單字本。<div class="actions"><button id="onboard-restore-confirm">從這個備份還原</button></div></div>`;
          button("onboard-restore-confirm", () => {
            parentOnly();
            if (
              hasData() &&
              !confirm("還原會取代這台裝置上目前的全部資料，確定嗎？")
            )
              return;
            commit(imported, true);
            deviceSet(BACKUP_KEY, new Date().toISOString());
            finishOnboarding();
            L.Router.go("parent");
            notice(
              "資料已還原。家長密碼不會跟著備份，請在家長專區重新設定。",
            );
          });
        } catch (err) {
          $("#onboard-restore-preview").innerHTML =
            '<div class="error">這個檔案無法還原：不是完整的資料備份，或檔案已損壞。</div>' +
            advanced(err.message);
        }
      });
      return;
    }
    if (step === "pin") {
      main.innerHTML = onboardShell(
        step,
        `${onboardHead("curious", "設定家長密碼")}<p class="lead">設定後，孩子只能練習；備課、修改單字本、管理孩子和備份資料，都要先輸入家長密碼。</p><form id="onboard-pin-form" class="pin-form"><div class="fields"><div><label for="onboard-pin">家長密碼（4 到 8 位數字）</label><input id="onboard-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off"></div><div><label for="onboard-pin2">再輸入一次</label><input id="onboard-pin2" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="8" autocomplete="off"></div></div><p class="muted"><small>請不要使用提款卡或其他帳號的密碼。</small></p><div class="actions"><button type="submit" class="big">${icon("lock")}設定密碼</button><button type="button" id="onboard-no-pin" class="quiet">先不要，之後再設定</button></div></form>`,
      );
      $("#onboard-pin-form").onsubmit = safe((e) => {
        e.preventDefault();
        onboard.code = Lock.setPin(readNewPin("#onboard-pin", "#onboard-pin2"));
        onboard.step = "code";
        updateParentLink();
        onboardingPage();
      });
      button("onboard-no-pin", () => {
        onboard.step = "kids";
        onboardingPage();
      });
      $("#onboard-pin").focus();
      return;
    }
    if (step === "code") {
      main.innerHTML = onboardShell(
        step,
        `${onboardHead("think", "保存復原碼")}${codeHTML(onboard.code, "忘記家長密碼時，要用這組復原碼重設（只會顯示這一次）：")}<label class="check"><input type="checkbox" id="onboard-code-ok"><span>我已經把復原碼抄下來或存好了</span></label><div class="actions"><button id="onboard-code-next" class="big" disabled>下一步 ${icon("arrow")}</button></div>`,
      );
      bindCodeSave(onboard.code);
      $("#onboard-code-ok").onchange = () =>
        ($("#onboard-code-next").disabled = !$("#onboard-code-ok").checked);
      button("onboard-code-next", () => {
        onboard.code = null;
        onboard.step = "kids";
        onboardingPage();
      });
      return;
    }
    if (step === "kids") {
      const kids = state.students
        .map((k) => `<span class="kid-chip">${avatar(k)}${E(k.name)}${roleTag(k)}</span>`)
        .join("");
      main.innerHTML = onboardShell(
        step,
        `${onboardHead("hello", "誰會使用？")}<p class="lead">寫下每個會使用的人：孩子，或也想一起自學英文的大人（建議用暱稱）。之後可以在家長專區修改。</p><div class="kid-chips" aria-live="polite">${kids || '<span class="muted">還沒有加入任何人。</span>'}</div><form id="onboard-kid-form" class="add-student"><label for="onboard-kid">名字或暱稱</label><div class="inline-row"><input id="onboard-kid" maxlength="20" autocomplete="off" placeholder="例如：小明、媽媽"><button type="submit" class="secondary">${icon("plus")}加入</button></div>${rolePickHTML("onboard-role")}</form><div class="actions"><button id="onboard-kids-next" class="big"${state.students.length ? "" : " disabled"}>下一步 ${icon("arrow")}</button></div>`,
      );
      $("#onboard-kid-form").onsubmit = safe((e) => {
        e.preventDefault();
        guideOnly();
        const role = readRole($("#onboard-kid-form"), "onboard-role");
        mutate((s) => {
          const kid = L.Profiles.add(s, $("#onboard-kid").value, role);
          if (!s.currentStudent) L.Profiles.select(s, kid.id);
        });
        onboardingPage();
        $("#onboard-kid").focus();
      });
      button("onboard-kids-next", () => {
        onboard.step = "start";
        onboardingPage();
      });
      $("#onboard-kid").focus();
      return;
    }
    // step === "start"
    main.innerHTML = onboardShell(
      "start",
      `${onboardHead("cheer", "準備好了！")}<p class="lead">先放一些示範內容，馬上就能試試看；之後再把課本整理成自己的課程和單字本。</p><div class="demo-picks"><label class="check"><input type="checkbox" id="onboard-demo-vocab" checked><span><strong>示範單字本</strong><small>8 個動物單字，6 種題型輪流考</small></span></label><label class="check"><input type="checkbox" id="onboard-demo-course" checked><span><strong>示範課程「用生活學會資料判讀」</strong><small>8 個概念，含練習題和「概念連連看」</small></span></label></div><div class="install-hint">${installHTML()}</div><div class="actions"><button id="onboard-finish" class="big">開始使用 ${icon("arrow")}</button></div>`,
    );
    button("install-app", async () => {
      await L.PWA.promptInstall();
      onboardingPage();
    });
    button("onboard-finish", () => {
      guideOnly();
      const wantVocab = $("#onboard-demo-vocab").checked;
      const wantCourse = $("#onboard-demo-course").checked;
      mutate((s) => {
        const titles = (s.vocab ? s.vocab.sets : []).map(
          (x) => x.document.set.title,
        );
        if (wantVocab && !titles.includes(L.demoVocab.set.title))
          L.Vocab.addSet(s, L.demoVocab);
        if (
          wantCourse &&
          L.demoCourse &&
          !s.courses.some(
            (c) => c.document.course.title === L.demoCourse.course.title,
          )
        )
          L.CourseEngine.add(s, L.demoCourse);
      });
      finishOnboarding();
      L.PWA.persist();
      L.Router.go(wantVocab ? "vocab" : wantCourse ? "student" : "parent");
      notice("設定完成！點自己的名字就可以開始練習。家長的功能都在「家長專區」。");
    });
  }
  // 外框：孩子（筆記本）、家長（書桌）、專心練習、新手引導；底部分頁標出目前的位置
  const TAB_OF = {
    home: "home",
    try: "home",
    say: "home",
    stamps: "home",
    exam: "home",
    listen: "home",
    student: "student",
    learn: "student",
    vocab: "vocab",
    daily: "daily",
    "ai-tour": "daily",
    brain: "brain",
    math: "math",
    write: "student",
    unit: "student",
    music: "student",
    bag: "student",
    tot: "home",
    town: "home",
    change: "parent",
    pal: "home",
    story: "student",
    field: "student",
    parent: "parent",
    teacher: "parent",
    edit: "parent",
    data: "parent",
    voices: "parent",
    ai: "parent",
    unlock: "parent",
  };
  // 安裝成 App 時，狀態列的顏色跟著畫面：孩子的紙色、家長的深色書桌、睡前的夜色
  function setThemeColor() {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    const b = document.body.dataset;
    meta.setAttribute(
      "content",
      b.theme === "night" ? "#0f2a33" : b.mode === "parent" ? "#0e322e" : "#f6f2e8",
    );
  }
  function setShell(path) {
    const top = path.split("/")[0];
    document.body.dataset.theme = "day";
    document.body.dataset.mode =
      path === "vocab/practice" || path === "daily/today" || /^exam\/[^/]+\/quiz$/.test(path) || path.startsWith("film/") || path.startsWith("math/") || path.startsWith("write/") || path.startsWith("music/") || /^bag\/[^/]+\/(?!sum$|print\/)/.test(path) || (path.startsWith("story/") && !/^story\/shishuo(?:\/|$)/.test(path)) || path === "field/book"
        ? "focus"
        : isParentRoute(path) && !Lock.required()
          ? "parent"
          : top === "tot" || ((path === "home" || top === "town" || top === "pal") && totOn(currentStudent()))
            ? "tot"
            : "kid";
    document.body.dataset.view = top || "home";
    // 遊戲的畫面：整間房間就是那一個遊戲的顏色
    const game = path.split("/")[1],
      kind = top === "brain" && L.Brain && L.Brain.TYPE[game];
    const tour = ["#f4b196", "#a9d0e4", "#bfe0b0", "#f7d674", "#cfb9dc"][top === "ai-tour" && game ? (Number(game) || 1) - 1 : -1];
    document.body.style.setProperty(
      "--hall",
      top === "play" && game && L.PlayArt
        ? L.PlayArt.tint(game)
        : kind
          ? { pattern: "#a9d0e4", space: "#bfe0b0", memory: "#f4b196", reason: "#f7d674" }[kind.cat] || "#cfb9dc"
          : path === "daily/guess" && L.PlayArt
            ? L.PlayArt.tint("guess")
            : tour || "",
    );
    const tab =
      path === "vocab/new" || path.startsWith("vocab/edit/") || path.startsWith("daily/domain")
        ? "parent"
        : path === "vocab/practice" && vocabSession && vocabSession.source === "daily"
          ? "daily"
          : TAB_OF[top] || "";
    document.querySelectorAll(".tabs a[data-tab]").forEach((a) => {
      if (a.dataset.tab === tab) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    setThemeColor();
    const back = $("#back-kid");
    if (back) {
      const parentMode = document.body.dataset.mode === "parent";
      back.hidden = !parentMode;
      if (parentMode) {
        const lockIt = Lock.isSet();
        back.innerHTML = `${icon(lockIt ? "lock" : "back")}<span>回到孩子畫面</span>`;
        back.title = lockIt ? "上鎖，回到孩子畫面" : "回到孩子畫面";
        back.setAttribute("aria-label", back.title);
      }
    }
  }
  let lastPath = null,
    enterTimer = 0;
  // 換頁時內容輕輕浮上來；播完就拿掉，之後同一頁重畫（例如答完一題）不會再播一次
  function playEnter() {
    clearTimeout(enterTimer);
    main.classList.remove("enter");
    void main.offsetWidth;
    main.classList.add("enter");
    enterTimer = setTimeout(settleEnter, 900);
  }
  function settleEnter() {
    clearTimeout(enterTimer);
    main.classList.remove("enter");
  }
  // 同一個網址裡換成「新的一頁」（下一個概念、概念連連看）：從頁首開始看、內容輕輕浮上來，
  // 焦點放在新的標題上，鍵盤和螢幕閱讀器從這裡開始讀
  function landOn(selector) {
    window.scrollTo(0, 0);
    playEnter();
    const h = main.querySelector(selector) || main.querySelector(PAGE_HEAD);
    if (!h) return;
    if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
  }
  const PAGE_HEAD = ".course-done h1, .lesson-head h1, .checkpoint h1, .mode-page h1";
  function render() {
    flushDraft();
    // 跟讀的錄音只屬於上一個畫面：換頁就丟掉（系統也不聽了）
    if (L.Shadow) L.Shadow.reset();
    if (L.Hear) L.Hear.abort();
    abortAI();
    request = null;
    closeWho();
    updateStudentChip();
    updateParentLink();
    Art.setWear(currentWear());
    if (L.Look) L.Look.use((currentStudent() || {}).id); // 平面或立體：每個人自己選的
    renderedUnlocked = false;
    const routePath = L.Router.current();
    if (routePath !== "pics") document.onpaste = null;
    // 離開遊戲：下次進來重新開始（看圖猜字會重新拿圖片），圖片的網址收回來
    if (gv && !routePath.startsWith("play/")) {
      dropGameUrls(gv);
      gv = null;
    }
    if (!routePath.startsWith("exam")) examEditing = null;
    // 離開電影課：停掉動畫和聲音，把播放器拿掉
    if (filmPlayer && filmPlayer.path !== routePath) closeFilm();
    // 離開動腦遊樂場的那一局：停掉方塊的動畫和念題目
    if (L.Brain && !routePath.startsWith("brain/")) L.Brain.stop();
    // 換頁：寫字練習停下來（動畫、還沒寫完的字）
    if (L.WriteUI) L.WriteUI.stop();
    // 離開立體故事書：停掉 3D 和雨聲
    if (L.StoryUI && L.StoryUI.leave) L.StoryUI.leave();
    if (L.FieldUI && L.FieldUI.stop) L.FieldUI.stop();
    if (L.TotsUI && L.TotsUI.stop) L.TotsUI.stop();
    if (L.TownUI && L.TownUI.stop) L.TownUI.stop();
    if (L.TownSky && L.TownSky.leave) L.TownSky.leave();
    if (L.PalUI && L.PalUI.leave) (L.PalUI.leave(), L.PalUI.reset());
    if (L.MusicUI) L.MusicUI.leave(); // 離開音樂教室：停掉聲音、麥克風
    if (L.BagUI) L.BagUI.leave(); // 離開學校教材：停掉念課文，沒寫完的考卷先存好
    // 離開數學實驗室的單元：拿掉蓋在上面的框框
    if (mathLayer && !routePath.startsWith("math/")) closeMath();
    // 換頁：蓋章的動畫不留到下一頁
    const moment = document.querySelector(".stamp-moment");
    if (moment) moment.remove();
    // 換頁：放著聽停下來，螢幕不用再保持亮著
    if (listenPlayer) listenStop();
    setShell(routePath);
    updateTrialBar(routePath);
    // 頁首換了樣子（第一次打開、換成家長的畫面）：先量好再畫，和畫面一樣高的頁（小鎮）才不會先長了兩點、捲軸閃一下又收回去
    const shell = document.body.dataset.mode + (currentStudent() ? "+" : "");
    if (shell !== fitted) (fitted = shell), fitTops();
    try {
      renderRoute();
    } finally {
      if (routePath !== lastPath) {
        lastPath = routePath;
        playEnter();
      } else settleEnter();
      // 念給我聽、注音（js/read.js）
      if (L.Read && L.Read.onRoute) L.Read.onRoute(routePath, document.body.dataset.mode);
      if (L.Dictate && L.Dictate.stop) L.Dictate.stop();
      if (L.Scratch && L.Scratch.onRoute) L.Scratch.onRoute(routePath);
    }
  }
  function renderRoute() {
    try {
      const path = L.Router.current();
      if (path.startsWith("unlock/")) {
        let next = "parent";
        try {
          next = decodeURIComponent(path.slice(7)) || "parent";
        } catch (_) {
          next = "parent";
        }
        if (next.startsWith("unlock/")) next = "parent";
        if (!Lock.required()) L.Router.go(next);
        else lockScreen(next);
        return;
      }
      if (isParentRoute(path)) {
        if (Lock.required()) {
          lockScreen(path);
          return;
        }
        Lock.touch();
        renderedUnlocked = Lock.isSet();
      }
      if (path === "parent") parentHub();
      else if (path.startsWith("change/")) changePage(decodeURIComponent(path.slice(7)));
      else if (path === "teacher") teacher();
      else if (path.startsWith("edit/")) {
        const id = decodeURIComponent(path.slice(5));
        const course = L.CourseEngine.get(state, id);
        teacher();
        previewStudent = false;
        startPreview(clone(course.document), id);
        notice("改完按「儲存修改」會直接更新這門課，學生進度會保留。");
      } else if (path === "student") library();
      else if (path === "vocab") vocabHome();
      else if (path === "vocab/new") vocabNew();
      else if (path === "vocab/practice") vocabPractice();
      else if (path.startsWith("vocab/test/")) vocabTest(decodeURIComponent(path.slice(11)));
      else if (path.startsWith("vocab/set/"))
        vocabSet(decodeURIComponent(path.slice(10)));
      else if (path.startsWith("vocab/edit/"))
        vocabSet(decodeURIComponent(path.slice(11)), true);
      else if (path === "try") trialPage();
      else if (path === "say") sayPage();
      else if (path === "mic-check") micCheckPage();
      else if (path === "stamps") stampsPage();
      else if (path === "pal") palPage();
      else if (path === "music" || path.startsWith("music/")) musicPage(path.slice(6));
      else if (path === "bag" || path.startsWith("bag/")) bagPage(path.slice(4));
      else if (path === "listen") listenPage(null);
      else if (path.startsWith("listen/")) listenPage(decodeURIComponent(path.slice(7)));
      else if (path === "exam") examListPage();
      else if (path.startsWith("exam/")) {
        const [id, tail, extra, more] = path.slice(5).split("/");
        if (tail === "quiz") examQuizPage(decodeURIComponent(id));
        else if (tail === "paper") paperPage(decodeURIComponent(id), extra, more ? decodeURIComponent(more) : "");
        else examPage(decodeURIComponent(id));
      }
      else if (path === "daily") dailyHome();
      else if (path === "daily/today") dailySession();
      else if (path === "daily/book") dailyBook();
      else if (path === "daily/guess") guessPage();
      else if (path === "daily/map") wordMapPage();
      else if (path === "play") playHub();
      else if (path === "brain") brainHub();
      else if (path.startsWith("brain/")) brainGame(path.slice(6));
      else if (path === "write" || path.startsWith("write/")) writePage(path.slice(6));
      else if (path === "unit" || path.startsWith("unit/")) unitPage(path.slice(5));
      else if (path === "tot" || path.startsWith("tot/")) totPage(path.slice(4));
      else if (path === "town" || path.startsWith("town/")) townPage(path.slice(5));
      else if (path === "story" || path.startsWith("story/")) storyPage(path.slice(6));
      else if (path === "field" || path.startsWith("field/")) fieldPage(path.slice(6));
      else if (path === "math") mathHub();
      else if (path.startsWith("math/")) mathUnitPage(path.slice(5));
      else if (path.startsWith("play/")) playGame(path.slice(5));
      else if (path === "pics") picsPage();
      else if (path === "ai-tour") aiTourHome();
      else if (path.startsWith("ai-tour/")) aiTourStation(Number(path.slice(8)));
      else if (path === "daily/custom") dailyCustom();
      else if (path === "daily/domains") dailyDomains();
      else if (path.startsWith("daily/domain/"))
        dailyDomain(decodeURIComponent(path.slice(13)));
      else if (path === "data") dataPage();
      else if (path === "cloud") cloudPage();
      else if (path === "voices") voicesPage();
      else if (path === "ai") aiSettings();
      else if (path.startsWith("learn/"))
        learn(decodeURIComponent(path.slice(6)));
      else if (path.startsWith("film/")) filmPage(path);
      else if (path === "privacy" || path === "terms" || path === "about")
        legalPage(path);
      else if (path === "home") {
        const guide = showOnboarding();
        if (guide === "locked") lockScreen("home");
        else if (guide) onboardingPage();
        else home();
      }
      else home();
    } catch (err) {
      main.innerHTML = `<div class="empty">${Art.mascot("curious")}<h2>這一頁打不開</h2><div class="error" style="text-align:left">${E(err.message)}</div><div class="actions center"><a class="button" href="#home">回到今天</a><a class="button secondary" href="#student">我的書架</a></div></div>`;
      notice("無法開啟此頁，已保留原資料。", true);
    }
  }
  // 筆記本的格線輸入框：寫多少就長多高
  function growNote(el) {
    if (!el || !el.matches || !el.matches("textarea.ruled") || !el.offsetParent) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + 2 + "px";
  }
  const growNotes = () => main.querySelectorAll("textarea.ruled").forEach(growNote);
  // 貼在最上面的東西：頁首、有新版本的提示、試用列。量出實際高度（隨裝置和瀏海不同），一條接一條往下排；
  // 其他會跟著捲動貼住的內容（單元的步驟、勾選單字的工具列）接在它們下面（--stuck-h），才不會疊在一起
  let stuck = -1,
    fitted = "";
  const topBars = () => [$(".topbar"), $("#update-banner"), $("#trial-bar")].filter(Boolean);
  function fitTops() {
    let y = 0;
    topBars().forEach((x, i) => {
      if (!x.offsetHeight) return;
      if (i) x.style.top = y + "px";
      y += Math.floor(x.getBoundingClientRect().height);
    });
    if (y === stuck) return;
    stuck = y;
    document.documentElement.style.setProperty("--stuck-h", y + "px");
  }
  function start() {
    applyBrand();
    if (TRIAL) {
      const bar = $("#trial-bar");
      bar.hidden = false;
      document.body.dataset.trial = "on";
      bindTrialStop(bar);
    }
    fitTops();
    if (window.ResizeObserver) {
      // 等下一格再排：量的當下就改高度，捲軸跟著出現或不見，頁首又變寬變窄，瀏覽器會說「量不完」
      let soon = 0;
      const watch = new ResizeObserver(() => {
        if (!soon) soon = requestAnimationFrame(() => ((soon = 0), fitTops()));
      });
      topBars().forEach((x) => watch.observe(x));
    } else window.addEventListener("resize", fitTops);
    window.addEventListener("pagehide", () => {
      flushDraft();
      if (L.Shadow) L.Shadow.reset();
      if (L.Hear) L.Hear.abort();
      if (listenPlayer) listenStop();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) return;
      flushDraft();
      // 離開分頁時關掉麥克風（錄到一半的不留），系統也不聽了
      if (L.Shadow) L.Shadow.cancel();
      if (L.Hear) L.Hear.abort();
    });
    main.addEventListener("input", (e) => growNote(e.target));
    // 念給我聽、注音（js/read.js）：開關記在這台裝置，每個孩子各記各的
    if (L.Read && L.Read.init)
      L.Read.init({ main, icon, notice, get: deviceGet, set: deviceSet, KEY: L.Storage.KEY + ":read", student: () => (state ? currentStudent() : null), young: youngPage });
    // 計算紙（js/scratch.js）、用說的回答（js/dictate.js）
    // 平面或立體（js/look.js）：記在這台裝置，每個人各記各的
    if (L.Look) L.Look.setup({ get: deviceGet, set: deviceSet, key: L.Storage.KEY + ":look:" });
    if (L.Weather) L.Weather.setup({ get: deviceGet, set: deviceSet, key: L.Storage.KEY + ":weather", quiet: () => TRIAL }); // 試用的時候不連出去查
    if (L.Scratch && L.Read && L.Read.padButton) L.Scratch.init({ icon, button: L.Read.padButton(), path: () => L.Router.current() });
    if (L.Dictate && L.Dictate.init) L.Dictate.init({ main, icon });
    // 中文詞不拆成兩行（js/typeset.js）
    if (L.Typeset) L.Typeset.watch(main);
    window.addEventListener("error", (e) => {
      if (!notOurs(e.message, e.filename)) logError(e.message, e.error && e.error.stack);
    });
    window.addEventListener("unhandledrejection", (e) => {
      const r = e.reason;
      logError(r && r.message ? r.message : String(r), r && r.stack);
    });
    try {
      if (TRIAL) L.Trial.prepare({ onboard: ONBOARD_KEY, backup: BACKUP_KEY, intro: INTRO_KEY });
      // 「量量看還剩多少空間」量到一半關掉頁面時，留下的測試資料
      L.Storage.cleanupProbe();
      const info = L.Storage.loadWithInfo();
      state = info.state;
      loadedRaw = info.raw;
      let saved = null;
      try {
        saved = sessionStorage.getItem(TAB_STUDENT_KEY);
      } catch (_) {
        saved = null;
      }
      // 這個分頁之前選過學生就沿用；新分頁以上次選的學生為預設。
      if (saved) {
        tabStudent = saved;
        applyTabStudent();
      } else rememberTabStudent(state.currentStudent);
      if (info.from === 1) {
        // 舊版資料原封不動留在原位置；升級後的資料寫到新位置。
        try {
          commit(state);
          L.Storage.rememberLegacy(info.legacy);
          notice(
            state.students.length
              ? "已更新成「每個小孩分開記錄進度」的版本。原本的進度放在「學生 1」，可以到資料管理改成孩子的名字；升級前的原始資料也保留著。"
              : "已更新成「每個小孩分開記錄進度」的版本。到「我的學習」寫下名字就能開始。",
          );
        } catch (err) {
          if (err.code === "STALE") {
            const again = L.Storage.loadWithInfo();
            state = again.state;
            loadedRaw = again.raw;
            applyTabStudent();
          } else
            notice(
              "資料已升級，但暫時無法寫入瀏覽器：" +
                err.message +
                "。舊資料沒有被改動；請到資料管理先下載原始資料，再按「用升級後的資料取代它」。",
              true,
            );
        }
      }
    } catch (err) {
      storageBlocked = true;
      state = L.Storage.defaultState();
      notice(
        "讀取本機資料失敗：" +
          err.message +
          "。請先備份原始瀏覽器資料，避免覆寫。",
        true,
      );
    }
    // 集章本：以前做完的每日新字和單字練習補蓋章（每位學生只補一次，見 js/stamps.js 的 backfill）
    let backfilled = 0;
    if (!storageBlocked && L.Stamps && state.students.some((st) => L.Stamps.needsBackfill(state, st.id))) {
      try {
        backfilled = mutate((s) => s.students.reduce((sum, st) => sum + L.Stamps.backfill(s, st.id, new Date()), 0));
      } catch (_) {
        // 寫不進去就下次打開再補
      }
    }
    // 頁首「誰在學習？」選單、卡片上的「⋯」選單：點外面或按 Esc 關閉
    const chip = $("#student-chip");
    if (chip)
      chip.addEventListener("click", (e) => {
        e.stopPropagation();
        if ($("#who-menu").hidden) openWho();
        else closeWho(true);
      });
    document.addEventListener("click", (e) => {
      const opener = e.target.closest && e.target.closest("[data-open-who]");
      const menu = $("#who-menu");
      if (menu && !menu.hidden && !e.target.closest(".who")) closeWho();
      if (opener) {
        e.preventDefault();
        openWho();
      }
      document.querySelectorAll("details.menu[open]").forEach((d) => {
        if (!d.contains(e.target)) d.open = false;
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!$("#who-menu").hidden) closeWho(true);
      document.querySelectorAll("details.menu[open]").forEach((d) => {
        d.open = false;
        d.querySelector("summary").focus();
      });
    });
    // 點一下提示訊息就關閉
    $("#notice").addEventListener("click", () => notice(""));
    // 圖解的「平均分一分」和「猜猜看」
    if (L.Visual) L.Visual.wire(main);
    // 「誰在學習？」選單：焦點離開選單（例如按 Tab 走出去）就關上
    $("#who-menu").addEventListener("focusout", (e) => {
      if (e.relatedTarget && !e.relatedTarget.closest(".who")) closeWho();
    });
    // 家長模式頁首的「回到孩子畫面」：有家長密碼時一併上鎖
    $("#back-kid").addEventListener(
      "click",
      safe(() => {
        const locked = Lock.isSet();
        if (locked) {
          Lock.lock();
          updateParentLink();
        }
        if (L.Router.current() === "home") render();
        else L.Router.go("home");
        if (locked) notice("家長專區已上鎖。");
      }),
    );
    // 單字練習的鍵盤操作：1–4 選答案，Enter 下一題。
    document.addEventListener("keydown", (event) => {
      if (L.Router.current() !== "vocab/practice" || !vocabSession) return;
      const q = vocabSession.items[vocabSession.position];
      if (!q) return;
      const tag = event.target && event.target.tagName;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      if (!q.result && q.options && /^[1-4]$/.test(event.key)) {
        const i = Number(event.key) - 1;
        if (i >= q.options.length) return;
        event.preventDefault();
        safe(() => answerVocab(i))();
      } else if (q.result && event.key === "Enter" && !["BUTTON", "A"].includes(tag)) {
        event.preventDefault();
        nextVocab();
      }
    });
    try {
      // 先載入語音清單，第一次按「聽發音」才不會沒有聲音。
      if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
    } catch (_) {}
    // 別的分頁上鎖、移除或設定家長密碼：這裡立刻跟著更新
    const lockChanged = () => {
      updateParentLink();
      if (renderedUnlocked && Lock.required()) {
        render();
        notice("家長專區已經上鎖。");
      } else if (main.querySelector("#unlock-form") && !Lock.required()) render();
      else if (L.Router.current() === "home" && main.querySelector(".onboard"))
        render();
    };
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") lockChanged();
    });
    window.addEventListener("storage", (event) => {
      if (event.key === Lock.LOCKED_KEY || event.key === Lock.KEY) lockChanged();
      // 另一個分頁改了 AI 設定：設定頁沒有正在輸入的金鑰時，換成最新的設定
      if (event.key === AI.KEY && $("#ai-save") && !$("#ai-key").value) render();
      if (event.key === L.Storage.KEY || event.key === null)
        syncFromStorage("另一個分頁更新了資料，這裡已換成最新內容。");
      else if (event.key === L.Storage.LEGACY_KEY) {
        // 舊版程式改寫既有的舊資料才提醒；新版自己放回或刪除舊資料時不提醒，只更新資料管理畫面。
        if (event.oldValue !== null && event.newValue !== null)
          notice(
            "偵測到另一個分頁正在使用舊版的 Learning Studio。那裡的進度不會出現在這個版本，請關掉舊版的分頁。",
            true,
          );
        if (L.Router.current() === "data") dataPage();
      }
    });
    // 已經在用的家庭第一次開到家庭版：說明功能搬到哪裡（只說一次，之後的版本不再出現）
    if (!deviceGet(INTRO_KEY)) {
      if (
        hasData() &&
        !Lock.isSet() &&
        !storageBlocked &&
        !$("#notice").textContent
      )
        notice(
          `已更新到${Brand.edition}：備課工作室和資料管理移到「家長專區」，可以在那裡設定家長密碼，讓孩子只能練習。`,
        );
      deviceSet(INTRO_KEY, "1");
    }
    if (backfilled && !$("#notice").textContent) notice(`集章本補上了以前做完的 ${backfilled} 個章（每日新字和單字練習）。`);
    // 網頁 App：離線快取、新版本提示、安裝按鈕
    const registered = L.PWA.register();
    const banner = $("#update-banner");
    const showBanner = (text, label) => {
      if (!banner) return;
      banner.querySelector("span").textContent = text;
      $("#update-now").textContent = label;
      banner.hidden = false;
    };
    // 新版本下載好了，什麼時候可以自己換（2026-12-29）：剛打開、還沒碰過畫面；或是離開十分鐘以上再回來，停在選單那幾頁。
    // 做到一半的時候不動，只在上面說一聲，下次打開再換
    const MENUS = ["home", "town", "pal", "vocab", "play", "brain", "write", "unit", "story", "math", "stamps"];
    let fresh = true, // 打開以後還沒碰過
      rested = false, // 離開一陣子剛回來，還沒碰過
      touched = Date.now(),
      left = 0,
      stale = false; // 別的分頁已經換好了，這裡重新整理就是新的
    const typed = () => Array.from(main.querySelectorAll("input,textarea")).some((x) => x.value !== x.defaultValue || x.checked !== x.defaultChecked); // 有打到一半、勾到一半的
    const onMenu = () => MENUS.includes(L.Router.current()) && !typed();
    const calm = () => !TRIAL && !document.hidden && (fresh || (rested && onMenu()));
    for (const type of ["pointerdown", "keydown", "wheel", "input"])
      document.addEventListener(type, () => ((fresh = rested = false), (touched = Date.now())), { capture: true, passive: true });
    L.PWA.answer(() => !fresh && !onMenu() && Date.now() - touched < 30 * 60000);
    const renew = async () => {
      if (!stale) return L.PWA.autoUpdate(calm);
      if (calm()) location.reload();
      return calm();
    };
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return void (left = Date.now());
      if (left && Date.now() - left > L.PWA.REST) rested = true;
      renew();
      L.PWA.checkForUpdate(3600000);
    });
    let decided;
    const swapped = new Promise((done) => (decided = done)); // 上次就下載好的新版，這次有沒有換上
    const later = () => {
      deviceSet(UPDATE_KEY, "1");
      showBanner("有新版本，下次打開會換上。", "立即更新");
    };
    L.PWA.on("update", async () => {
      const going = await renew();
      decided(going);
      if (!going) return later();
      setTimeout(() => L.PWA.hasUpdate() && later(), 6000); // 照理這時已經重新載入了；沒有換成，就照以前的樣子說一聲
    });
    L.PWA.on("activated", () => {
      stale = true;
      showBanner(
        "新版本已經換好了。把手上的事做完後，重新整理這個頁面就會使用新版本。",
        "重新整理",
      );
    });
    if (L.PWA.justUpdated() && !$("#notice").textContent) notice("已經換成最新的版本。");
    const updateNow = $("#update-now");
    if (updateNow)
      updateNow.onclick = () => {
        if (!L.PWA.applyUpdate()) location.reload();
      };
    L.PWA.on("install", () => {
      const path = L.Router.current();
      if (path === "parent" && !Lock.required()) parentHub();
      else if (path === "home" && onboard && onboard.step === "start")
        onboardingPage();
    });
    L.PWA.on("installed", () =>
      notice("已安裝到這台裝置，可以從主畫面開啟。"),
    );
    // 家長解鎖後 10 分鐘沒有操作就自動上鎖；在家長的畫面上操作會延長。
    let lastTouch = 0;
    const activity = () => {
      if (!renderedUnlocked || Date.now() - lastTouch < 20000) return;
      lastTouch = Date.now();
      Lock.touch();
    };
    for (const type of ["pointerdown", "keydown", "input"])
      document.addEventListener(type, activity, true);
    setInterval(() => {
      if (renderedUnlocked && Lock.required()) {
        render();
        notice("家長專區已經自動上鎖。");
      }
    }, 15000);
    const begin = () => {
      if (!document.body.classList.contains("is-boot")) return;
      L.Router.start(render);
      document.body.classList.remove("is-boot"); // 第一頁畫好了
    };
    // 選了立體的人：圖先載好再畫第一頁（最多等 0.8 秒），才不會先閃一下平面的
    const me = currentStudent();
    const open = () => {
      if (L.Look && me && L.Look.get(me.id) === "3d") {
        L.Look.load().then(begin, begin);
        setTimeout(begin, 800);
      } else begin();
    };
    // 上次就下載好新版了：先換上再畫第一頁，才不會畫了又重來。平常打開不用等
    if (deviceGet(UPDATE_KEY)) {
      deviceSet(UPDATE_KEY, null);
      const late = setTimeout(open, 1200);
      registered.then(() => (L.PWA.hasUpdate() ? swapped : false)).then((going) => {
        clearTimeout(late);
        if (going) setTimeout(open, 4000);
        else open();
      });
    } else open();
    // 自動同步：以前登入過就接著同步。沒有打開的家庭，什麼都不會載入、也不會連出去
    if (L.Cloud && !TRIAL) {
      L.Cloud.on(cloudChanged);
      setTimeout(() => L.Cloud.init({ get: () => state, set: adoptRemote, blocked: () => storageBlocked }), 400);
      setInterval(cloudChanged, 30000); // 「3 分鐘前」要跟著走
      document.addEventListener("visibilitychange", () => (document.hidden ? L.Cloud.flush() : L.Cloud.resume()));
      window.addEventListener("pagehide", () => L.Cloud.flush());
    }
    // 學校教材：Mac 的「教材/教材包」、家裡的自動同步有新的教材包就放進來
    if (L.Bag && !TRIAL && !storageBlocked) {
      L.Bag.init();
      // 新的教材包放好了：今天、課程、聯絡簿換成新的；網址指著的那一包剛剛才到，也重新打開
      L.Bag.on(() => (/^(?:home|student|bag|bag\/add)$/.test(L.Router.current()) || main.querySelector(".bg-empty")) && rerender(true));
    }
    // 觀察本裡已經沒有人用的照片：過了三十天才清（試用、資料讀不出來的時候都不動）
    if (L.Field && !TRIAL && !storageBlocked && state.students.length) setTimeout(() => L.Field.sweep(state, deviceGet, deviceSet).catch(() => {}), 5000);
  }
  start();
})();
