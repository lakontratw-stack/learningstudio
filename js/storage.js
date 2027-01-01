(function (g) {
  "use strict";
  // v2 存在新的位置；舊版（v1）資料留在原位置不動，當作升級前的原始資料，
  // 舊版程式的分頁也只會寫到舊位置，不會蓋掉新資料。
  const L = g.LS,
    KEY = "learning-studio-lite-v2",
    LEGACY_KEY = "learning-studio-lite-v1",
    LEGACY_FP_KEY = KEY + ":legacy-fingerprint",
    VERSION = 2;
  const BACKUP_MAX_CHARS = 10000000;
  const BACKUP_MAX_FILE_BYTES = BACKUP_MAX_CHARS * 3;
  const MAX_COURSES = 100;
  const MAX_STUDENTS = 50;
  const DEFAULT_STUDENT = { id: "student-1", name: "學生 1" };
  const obj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  const date = (x) => typeof x === "string" && Number.isFinite(Date.parse(x));
  const bad = (m) => {
    throw Error("資料備份無效：" + m);
  };
  // 資料結構 v2：課程由全家共用，進度依學生分開。
  // progress[學生 id][課程 id] = 單一課程進度（欄位與 v1 相同）。
  function defaultState() {
    return {
      version: VERSION,
      courses: [],
      students: [],
      currentStudent: null,
      progress: {},
    };
  }
  function validateProgress(d, p) {
    const cs = d.chunks,
      total = cs.length,
      C = L.CheckpointEngine;
    if (!obj(p)) bad("進度格式");
    if (
      !["A", "B", "C"].includes(p.mode) ||
      !Array.isArray(p.completed) ||
      p.completed.length > total ||
      p.completed.some((c, i) => c !== cs[i].id)
    )
      bad("完成區塊必須為連續前綴");
    if (
      !obj(p.checkpoints) ||
      !obj(p.mastery) ||
      !obj(p.quizAttempts) ||
      !obj(p.explanations)
    )
      bad("進度欄位缺少");
    const n = p.completed.length;
    for (const k of C.positions(total))
      if (k < n && p.checkpoints[String(k)] !== "PASS") bad("略過整合檢核");
    for (const [k, v] of Object.entries(p.checkpoints)) {
      const num = Number(k);
      if (
        String(num) !== k ||
        !C.isPosition(num, total) ||
        num > n ||
        v !== "PASS"
      )
        bad("整合檢核無效");
    }
    const i = cs.findIndex((c) => c.id === p.currentChunk);
    const blocked =
      n > 0 && C.isPosition(n, total) && p.checkpoints[String(n)] !== "PASS";
    if (i < 0 || i > n || (blocked && i >= n)) bad("目前區塊越過進度");
    for (const [cid, m] of Object.entries(p.mastery))
      if (
        !cs.some((c) => c.id === cid) ||
        !Number.isFinite(m) ||
        m < 0 ||
        m > 100
      )
        bad("熟練度無效");
    for (const [cid, t] of Object.entries(p.explanations))
      if (
        !cs.some((c) => c.id === cid) ||
        typeof t !== "string" ||
        t.length > 60000
      )
        bad("說明內容無效");
    // 概念連連看的說明（可有可無）：只會出現在已通過的連連看
    if (p.checkpointNotes !== undefined) {
      if (!obj(p.checkpointNotes)) bad("連連看說明格式");
      for (const [k, t] of Object.entries(p.checkpointNotes))
        if (p.checkpoints[k] !== "PASS" || typeof t !== "string" || t.length > 60000)
          bad("連連看說明無效");
    }
    for (const [key, arr] of Object.entries(p.quizAttempts)) {
      const parts = key.split(":"),
        c = cs.find((c) => c.id === parts[0]),
        q = c && c.quiz.find((q) => q.id === parts[1]);
      if (parts.length !== 2 || !q || !Array.isArray(arr) || arr.length > 50)
        bad("作答紀錄參照無效");
      arr.forEach((a) => {
        if (!obj(a) || !date(a.at)) bad("作答日期無效");
        let computed;
        try {
          computed = L.QuizEngine.check(q, a.response);
        } catch (e) {
          bad("作答值無效");
        }
        if (
          a.correct !== computed.correct ||
          JSON.stringify(a.answer) !== JSON.stringify(computed.answer) ||
          a.explanation !== computed.explanation
        )
          bad("作答結果不一致");
      });
    }
    return p;
  }
  function validate(s) {
    if (
      !obj(s) ||
      s.version !== VERSION ||
      !Array.isArray(s.courses) ||
      s.courses.length > MAX_COURSES ||
      !Array.isArray(s.students) ||
      s.students.length > MAX_STUDENTS ||
      !obj(s.progress)
    )
      bad("版本或根結構");
    const docs = new Map();
    s.courses.forEach((c) => {
      if (
        !obj(c) ||
        !L.Validator.isId(c.id) ||
        docs.has(c.id) ||
        !date(c.createdAt) ||
        (c.updatedAt !== undefined && !date(c.updatedAt))
      )
        bad("課程識別碼或日期");
      const r = L.Validator.validateCourse(c.document);
      if (!r.ok) bad(r.errors.join("\n"));
      docs.set(c.id, c.document);
    });
    const students = new Set(),
      names = new Set();
    s.students.forEach((st) => {
      if (
        !obj(st) ||
        !L.Validator.isId(st.id) ||
        students.has(st.id) ||
        !date(st.createdAt)
      )
        bad("學生資料");
      let name;
      try {
        name = L.Validator.studentName(st.name);
      } catch (e) {
        bad("學生名字：" + e.message);
      }
      if (name !== st.name) bad("學生名字格式");
      const key = L.Validator.nameKey(name);
      if (names.has(key)) bad("學生名字重複");
      if (st.currentCourse !== null && !docs.has(st.currentCourse))
        bad("學生目前課程不存在");
      // 身份（可有可無）：沒有這一欄是小孩
      if (st.role !== undefined && st.role !== "kid" && st.role !== "adult") bad("學生身份");
      // 喜歡的事（可有可無，2026-11-17 起）
      if (st.interests !== undefined && !(L.Profiles && L.Profiles.validInterests(st.interests))) bad("學生喜歡的事");
      students.add(st.id);
      names.add(key);
    });
    if (s.currentStudent !== null && !students.has(s.currentStudent))
      bad("目前學生不存在");
    // 學習的日子（可有可無）：activity[學生 id] = ["2026-10-01", …]，由小到大、不重複
    if (s.activity !== undefined) {
      if (!obj(s.activity)) bad("學習日");
      for (const [sid, days] of Object.entries(s.activity)) {
        if (!students.has(sid) || !Array.isArray(days) || days.length > 400)
          bad("學習日參照學生不存在");
        days.forEach((k, i) => {
          if (
            typeof k !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(k) ||
            !Number.isFinite(Date.parse(k + "T00:00:00")) ||
            (i > 0 && !(days[i - 1] < k))
          )
            bad("學習日格式");
        });
      }
    }
    // 單字庫（可有可無：還沒用過單字練習的資料沒有這一欄）
    if (s.vocab !== undefined) {
      if (!L.Vocab) bad("缺少單字庫模組");
      L.Vocab.validateStore(s.vocab, students);
    }
    // 我念念看的紀錄（可有可無，2026-11-17 起）
    if (s.speak !== undefined) {
      if (!L.SpeakLog) bad("缺少我念念看紀錄模組");
      L.SpeakLog.validateStore(s.speak, students);
    }
    // 段考複習（可有可無，2026-11-17 起）
    if (s.exams !== undefined) {
      if (!L.Exam) bad("缺少段考複習模組");
      L.Exam.validateStore(s.exams, students);
    }
    // 集章本（可有可無，2026-11-17 起）
    if (s.stamps !== undefined) {
      if (!L.Stamps) bad("缺少集章本模組");
      L.Stamps.validateStore(s.stamps, students);
    }
    // AI 小旅行（可有可無，2026-11-24 起）
    if (s.aiTour !== undefined) {
      if (!L.AiTour) bad("缺少 AI 小旅行模組");
      L.AiTour.validateStore(s.aiTour, students);
    }
    // 小遊戲（可有可無，2026-11-26 起）
    if (s.play !== undefined) {
      if (!L.Games) bad("缺少小遊戲模組");
      L.Games.validateStore(s.play, students);
    }
    // 動腦遊樂場（可有可無，2026-12-10 起）
    if (s.brain !== undefined) {
      if (!L.Brain) bad("缺少動腦遊樂場模組");
      L.Brain.validateStore(s.brain, students);
    }
    // 數學實驗室的小挑戰成績（可有可無，2026-12-22 起）
    if (s.mathlab !== undefined) {
      if (!L.MathLab) bad("缺少數學實驗室模組");
      L.MathLab.validateStore(s.mathlab, students);
    }
    // 寫字練習（可有可無，2026-12-23 起）
    if (s.write !== undefined) {
      if (!L.Write) bad("缺少寫字練習模組");
      L.Write.validateStore(s.write, students);
    }
    // 國小教室（可有可無，2026-12-23 起）
    if (s.units !== undefined) {
      if (!L.Units) bad("缺少國小教室模組");
      L.Units.validateStore(s.units, students);
    }
    // 大圖版（可有可無，2026-12-23 起）
    if (s.tots !== undefined) {
      if (!L.Tots) bad("缺少大圖版模組");
      L.Tots.validateStore(s.tots, students);
    }
    // 說說的小鎮（可有可無，2026-12-23 起）
    if (s.town !== undefined) {
      if (!L.Town) bad("缺少小鎮模組");
      L.Town.validateStore(s.town, students);
    }
    // 立體故事書讀過的書（可有可無，2026-12-23 起）
    if (s.reading !== undefined) {
      if (!L.Stories) bad("缺少故事書模組");
      L.Stories.validateStore(s.reading, students);
    }
    // 出門任務的觀察本（可有可無，2026-12-23 起；照片不在這裡，在 js/field.js 的 IndexedDB）
    if (s.field !== undefined) {
      if (!L.Field) bad("缺少出門任務模組");
      L.Field.validateStore(s.field, students);
    }
    // 紙夥伴和每天的努力（可有可無，2026-12-30 起）
    if (s.grow !== undefined) {
      if (!L.Pal) bad("缺少夥伴模組");
      L.Pal.validateStore(s.grow, students);
    }
    // 音樂課（可有可無，2026-12-31 起；自己拍的譜不在這裡，在 js/music/shelf.js 的 IndexedDB）
    if (s.music !== undefined) {
      if (!L.Music) bad("缺少音樂課模組");
      L.Music.validateStore(s.music, students);
    }
    // 學校教材（可有可無，2027-01-01 起；教材包不在這裡，在 js/bag/store.js 的 IndexedDB）
    if (s.bag !== undefined) {
      if (!L.Bag) bad("缺少學校教材模組");
      L.Bag.validateStore(s.bag, students);
    }
    // 每日新字（可有可無：還沒用過的資料沒有這一欄）
    if (s.daily !== undefined) {
      if (!L.Daily || !L.Vocab) bad("缺少每日新字模組");
      L.Daily.validateStore(s.daily, students);
    }
    for (const [sid, map] of Object.entries(s.progress)) {
      if (!students.has(sid) || !obj(map)) bad("進度參照學生不存在");
      for (const [cid, p] of Object.entries(map)) {
        if (!docs.has(cid)) bad("進度參照課程不存在");
        validateProgress(docs.get(cid), p);
      }
    }
    return s;
  }
  // 舊版（v1）只有一份進度：升級時放到「學生 1」底下。
  // 舊規則下已經全部完成的課程，不因新增的「最後檢核」變回未完成。
  function upgrade(s) {
    if (!obj(s)) bad("版本或根結構");
    if (s.version === VERSION) {
      // 動腦遊樂場的關數改過（2026-12-11）：舊版的關卡和星星照比例換到現在的關數
      if (s.brain !== undefined && L.Brain) L.Brain.upgrade(s);
      return { state: s, from: VERSION };
    }
    if (s.version !== 1 || !Array.isArray(s.courses) || !obj(s.progress))
      bad("版本或根結構");
    const next = defaultState();
    next.courses = s.courses;
    if (Object.keys(s.progress).length) {
      const progress = JSON.parse(JSON.stringify(s.progress));
      for (const [cid, p] of Object.entries(progress)) {
        const c = s.courses.find((x) => obj(x) && x.id === cid);
        const total =
          c && obj(c.document) && Array.isArray(c.document.chunks)
            ? c.document.chunks.length
            : 0;
        if (
          total &&
          obj(p) &&
          Array.isArray(p.completed) &&
          obj(p.checkpoints) &&
          p.completed.length === total &&
          total % L.CheckpointEngine.GROUP !== 0 &&
          L.CheckpointEngine.isPosition(total, total)
        )
          p.checkpoints[String(total)] = "PASS";
      }
      next.students.push({
        id: DEFAULT_STUDENT.id,
        name: DEFAULT_STUDENT.name,
        createdAt: new Date().toISOString(),
        currentCourse: s.currentCourse == null ? null : s.currentCourse,
      });
      next.currentStudent = DEFAULT_STUDENT.id;
      next.progress[DEFAULT_STUDENT.id] = progress;
    }
    return { state: next, from: 1 };
  }
  function normalize(value) {
    const r = upgrade(value);
    validate(r.state);
    return r;
  }
  function safeParse(text) {
    if (typeof text !== "string" || text.length > BACKUP_MAX_CHARS)
      throw Error("備份內容過長");
    return JSON.parse(text, (k, v) => {
      if (["__proto__", "prototype", "constructor"].includes(k))
        throw Error("不允許的資料欄位");
      return v;
    });
  }
  function readRaw() {
    try {
      return g.localStorage.getItem(KEY);
    } catch (e) {
      throw Error("無法讀取本機儲存：" + e.message);
    }
  }
  function preUpgradeCopy() {
    try {
      return g.localStorage.getItem(LEGACY_KEY);
    } catch (_) {
      return null;
    }
  }
  // from：null 代表瀏覽器裡沒有資料；1 代表讀到舊版資料、已在記憶體升級但尚未寫入；2 代表新版資料。
  // raw 是新位置目前的內容（寫入前比對用）。
  function loadWithInfo() {
    const raw = readRaw();
    if (raw !== null) {
      const r = normalize(safeParse(raw));
      return { state: r.state, from: r.from, raw };
    }
    const legacy = preUpgradeCopy();
    if (legacy === null) return { state: defaultState(), from: null, raw };
    const r = normalize(safeParse(legacy));
    return { state: r.state, from: r.from, raw, legacy };
  }
  // 升級時記下舊資料的指紋；之後若舊版程式又寫入舊位置，資料管理可以提醒。
  function fingerprint(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return text.length + ":" + h.toString(16);
  }
  function rememberLegacy(text) {
    try {
      g.localStorage.setItem(LEGACY_FP_KEY, fingerprint(text));
    } catch (_) {
      // 空間不足時略過；只影響之後的提醒。
    }
  }
  function legacyChangedSinceUpgrade() {
    const legacy = preUpgradeCopy();
    let stored = null;
    try {
      stored = g.localStorage.getItem(LEGACY_FP_KEY);
    } catch (_) {
      return false;
    }
    return legacy !== null && stored !== null && stored !== fingerprint(legacy);
  }
  // ---------- 瀏覽器空間（2026-12-09） ----------
  // 瀏覽器替每個網址留給 localStorage 的空間有限（Safari、Firefox 大約 5 MB），同一個網址開過的其他網頁也共用這份空間。
  // 資料管理的「瀏覽器空間」用這些找出是什麼佔了空間、量還剩多少、移除別的網頁存的資料。
  const PROBE_KEY = KEY + ":space-check";
  // Learning Studio 自己的資料：新版、升級前的原始資料、這台裝置的設定（都用 KEY 開頭）
  const ownKey = (key) =>
    key === KEY || key === LEGACY_KEY || String(key).startsWith(KEY + ":");
  // 估算佔用的位元組：有中文等字元的字串每個字 2 個位元組，全是英文數字時 1 個（和 Safari 的算法一樣）
  function bytesOf(text) {
    const s = String(text);
    for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) > 255) return s.length * 2;
    return s.length;
  }
  function isQuotaError(e) {
    return (
      Boolean(e) &&
      (e.name === "QuotaExceededError" ||
        e.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
        e.code === 22 ||
        e.code === 1014)
    );
  }
  // 這個網址在瀏覽器裡存的每一筆：[{ key, bytes }]，大的在前；讀不到時回傳 null
  function usage() {
    try {
      const ls = g.localStorage;
      const items = [];
      for (let i = 0; i < ls.length; i++) {
        const key = ls.key(i);
        if (typeof key !== "string" || key === PROBE_KEY) continue;
        const value = ls.getItem(key);
        items.push({ key, bytes: bytesOf(key) + bytesOf(value === null ? "" : value) });
      }
      return items.sort((a, b) => b.bytes - a.bytes || (a.key < b.key ? -1 : 1));
    } catch (_) {
      return null;
    }
  }
  function cleanupProbe() {
    try {
      if (g.localStorage.getItem(PROBE_KEY) !== null) g.localStorage.removeItem(PROBE_KEY);
    } catch (_) {
      // 讀不到就算了；下次開啟再試
    }
  }
  // 試著多存一份測試資料，量出還能再存多少位元組。量完一定刪掉（萬一中途關掉頁面，下次開啟時 cleanupProbe 會刪）。
  // 回傳 { bytes, capped }：capped 代表量到 limit 還沒滿。
  function probeFree(limit = 12 * 1024 * 1024) {
    const ls = g.localStorage;
    const fits = (chars) => {
      try {
        ls.setItem(PROBE_KEY, "空".repeat(chars));
        return true;
      } catch (e) {
        if (isQuotaError(e)) return false;
        throw e;
      }
    };
    const head = bytesOf(PROBE_KEY);
    const cap = Math.max(0, Math.floor((limit - head) / 2));
    let lo = 0,
      hi = -1;
    try {
      let n = Math.min(4096, cap);
      for (;;) {
        if (!fits(n)) {
          hi = n;
          break;
        }
        lo = n;
        if (n >= cap) return { bytes: head + lo * 2, capped: true };
        n = Math.min(n * 2, cap);
      }
      while (hi - lo > 1024) {
        const mid = Math.floor((lo + hi) / 2);
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
      return { bytes: lo ? head + lo * 2 : 0, capped: false };
    } finally {
      cleanupProbe();
    }
  }
  // 從瀏覽器移除別的網頁存的資料（pairs：下載時的 [[key, 內容], …]）。
  // 只移除內容和下載時一樣的；Learning Studio 自己的資料一律不動。回傳 { removed, changed }。
  function removeOthers(pairs) {
    const removed = [],
      changed = [];
    for (const [key, value] of pairs) {
      if (typeof key !== "string" || ownKey(key)) continue;
      let now;
      try {
        now = g.localStorage.getItem(key);
      } catch (e) {
        throw Error("無法讀取瀏覽器資料：" + e.message);
      }
      if (now === null) continue;
      if (now !== value) {
        changed.push(key);
        continue;
      }
      try {
        g.localStorage.removeItem(key);
      } catch (e) {
        throw Error("無法移除資料：" + e.message);
      }
      removed.push(key);
    }
    return { removed, changed };
  }
  function load() {
    return loadWithInfo().state;
  }
  // expected：呼叫端上次讀到或寫入的內容。若瀏覽器裡的資料已被另一個分頁改過，
  // 拒絕寫入（code = "STALE"），避免後存的一方把別人的變更整個蓋掉。
  function save(s, expected) {
    validate(s);
    const text = JSON.stringify(s);
    if (text.length > BACKUP_MAX_CHARS) throw Error("儲存資料超出大小限制");
    if (expected !== undefined && readRaw() !== expected) {
      const error = Error("資料已在另一個分頁更新，這次沒有寫入。");
      error.code = "STALE";
      throw error;
    }
    try {
      g.localStorage.setItem(KEY, text);
    } catch (e) {
      const full = isQuotaError(e);
      const hint =
        preUpgradeCopy() !== null
          ? "（瀏覽器空間可能不夠：可到資料管理下載「升級前的原始資料」，再用那裡的按鈕騰出空間）"
          : full
            ? "（這個瀏覽器的空間滿了：到「家長專區 › 資料管理 › 瀏覽器空間」看看是什麼佔了空間）"
            : "";
      const error = Error(
        "儲存失敗，資料尚未保存。請先匯出備份：" + e.message + hint,
      );
      if (full) error.code = "FULL";
      throw error;
    }
    return text;
  }
  function inspect(text) {
    return normalize(safeParse(text));
  }
  function importData(text) {
    return inspect(text).state;
  }
  function dropPreUpgradeCopy() {
    try {
      g.localStorage.removeItem(LEGACY_KEY);
      g.localStorage.removeItem(LEGACY_FP_KEY);
    } catch (e) {
      throw Error("無法刪除舊資料：" + e.message);
    }
  }
  // 升級後的資料還沒寫進瀏覽器（例如空間不足）時，用它取代舊資料：
  // 先移走舊資料騰出空間、寫入新資料；寫入失敗就把舊資料放回去，不會兩份都不見。
  function moveFromLegacy(s) {
    const legacy = preUpgradeCopy();
    if (legacy === null) return save(s, null);
    try {
      g.localStorage.removeItem(LEGACY_KEY);
    } catch (e) {
      throw Error("無法移動舊資料：" + e.message);
    }
    try {
      const text = save(s, null);
      try {
        g.localStorage.removeItem(LEGACY_FP_KEY);
      } catch (_) {}
      return text;
    } catch (error) {
      try {
        g.localStorage.setItem(LEGACY_KEY, legacy);
      } catch (_) {}
      throw error;
    }
  }
  function clear() {
    try {
      g.localStorage.removeItem(KEY);
      g.localStorage.removeItem(LEGACY_KEY);
      g.localStorage.removeItem(LEGACY_FP_KEY);
    } catch (e) {
      throw Error("無法清除資料：" + e.message);
    }
    return defaultState();
  }
  L.Storage = {
    BACKUP_MAX_CHARS,
    BACKUP_MAX_FILE_BYTES,
    KEY,
    LEGACY_KEY,
    VERSION,
    DEFAULT_STUDENT,
    defaultState,
    load,
    loadWithInfo,
    readRaw,
    save,
    clear,
    exportData: (s) => {
      const text = JSON.stringify(validate(s));
      if (text.length > BACKUP_MAX_CHARS) throw Error("備份資料超出大小限制");
      return text;
    },
    importData,
    inspect,
    validate,
    validateProgress,
    upgrade,
    preUpgradeCopy,
    dropPreUpgradeCopy,
    moveFromLegacy,
    rememberLegacy,
    legacyChangedSinceUpgrade,
    fingerprint,
    PROBE_KEY,
    ownKey,
    bytesOf,
    isQuotaError,
    usage,
    probeFree,
    cleanupProbe,
    removeOthers,
  };
})(window);
