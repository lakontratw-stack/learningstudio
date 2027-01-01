(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學生名單：每位學生有自己的學習進度；課程由全家共用。
  // 身份（role）：小孩（預設，資料裡沒有這一欄）或大人（role: "adult"）。
  // 大人的每日新字從常用的字開始、AI 批改用大人的說法，晚上也不會提醒「明天再讀」。
  // 身份只是學習的方式，不是權限：家長的工作一樣要先輸入家長密碼。
  const ROLES = { kid: "小孩", adult: "大人" };
  const roleOf = (st) => (st && st.role === "adult" ? "adult" : "kid");
  const isAdult = (st) => roleOf(st) === "adult";
  function cleanRole(role) {
    if (role === undefined || role === null || role === "") return "kid";
    if (!Object.prototype.hasOwnProperty.call(ROLES, role)) throw Error("請選擇小孩或大人");
    return role;
  }
  function get(s, id) {
    const st = s.students.find((x) => x.id === id);
    if (!st) throw Error("找不到這位學生");
    return st;
  }
  function current(s) {
    return s.students.find((x) => x.id === s.currentStudent) || null;
  }
  function findByName(s, name) {
    const key = L.Validator.nameKey(L.Validator.studentName(name));
    return s.students.find((x) => L.Validator.nameKey(x.name) === key) || null;
  }
  function newId(s) {
    let id;
    do
      id =
        "student-" +
        Date.now().toString(36) +
        "-" +
        Math.random().toString(36).slice(2, 8);
    while (s.students.some((x) => x.id === id));
    return id;
  }
  function add(s, name, role) {
    const clean = L.Validator.studentName(name);
    const r = cleanRole(role);
    if (s.students.length >= 50) throw Error("最多可以建立 50 位學生");
    if (findByName(s, clean)) throw Error("已經有叫「" + clean + "」的學生了");
    const st = {
      id: newId(s),
      name: clean,
      createdAt: new Date().toISOString(),
      currentCourse: null,
    };
    if (r === "adult") st.role = "adult";
    s.students.push(st);
    return st;
  }
  function setRole(s, id, role) {
    const st = get(s, id);
    if (cleanRole(role) === "adult") st.role = "adult";
    else delete st.role;
    return st;
  }
  // 喜歡的事（可有可無，2026-11-17 起）：student.interests = ["恐龍", "足球"]，最多 5 項、每項 12 個字以內。
  // 寫句子時提醒可以寫這些事；請 AI 批改、準備字或整理課程時一起送出（不含名字），讓例句用孩子喜歡的主題。
  const MAX_INTERESTS = 5;
  const INTEREST_MAX = 12;
  // 常見的主題：點一下就選好（畫面上有圖示，icon 是 js/art.js 的名字）；其他的自己寫
  const INTEREST_IDEAS = {
    kid: [
      { name: "恐龍", icon: "dino" },
      { name: "足球", icon: "ball" },
      { name: "籃球", icon: "basketball" },
      { name: "畫畫", icon: "palette" },
      { name: "音樂", icon: "note" },
      { name: "太空", icon: "rocket" },
      { name: "動物", icon: "paw" },
      { name: "做點心", icon: "cupcake" },
      { name: "積木", icon: "blocks" },
      { name: "遊戲", icon: "gamepad" },
    ],
    adult: [
      { name: "咖啡", icon: "cup" },
      { name: "旅行", icon: "plane" },
      { name: "運動", icon: "dumbbell" },
      { name: "電影", icon: "film" },
      { name: "攝影", icon: "camera" },
      { name: "料理", icon: "chef" },
      { name: "音樂", icon: "note" },
      { name: "閱讀", icon: "book" },
    ],
  };
  const tidy = (v) => String(v == null ? "" : v).normalize("NFC").replace(/\s+/g, " ").trim();
  // 拆開、整理、去掉重複（還不檢查數量和長度：畫面上數「選了幾個」用）
  function splitInterests(input) {
    const raw = Array.isArray(input) ? input : String(input == null ? "" : input).split(/[、,，;；/／\n]+/);
    const out = [];
    const seen = new Set();
    for (const x of raw) {
      const t = tidy(x);
      const k = t.toLowerCase();
      if (!t || seen.has(k)) continue;
      seen.add(k);
      out.push(t);
    }
    return out;
  }
  function parseInterests(input) {
    const out = splitInterests(input);
    const long = out.find((t) => Array.from(t).length > INTEREST_MAX);
    if (long) throw Error(`喜歡的事每一項最多 ${INTEREST_MAX} 個字：「${long}」`);
    if (out.length > MAX_INTERESTS) throw Error(`喜歡的事最多寫 ${MAX_INTERESTS} 項`);
    return out;
  }
  function setInterests(s, id, input) {
    const st = get(s, id);
    const list = parseInterests(input);
    if (list.length) st.interests = list;
    else delete st.interests;
    return st;
  }
  const interestsOf = (st) => (st && Array.isArray(st.interests) ? st.interests.slice() : []);
  // 全家共用的內容（課程、單字本、領域）：小孩喜歡的事排前面，最多 8 項
  function familyInterests(s, max = 8) {
    const out = [];
    const seen = new Set();
    const order = (s.students || []).slice().sort((a, b) => Number(isAdult(a)) - Number(isAdult(b)));
    for (const st of order)
      for (const x of interestsOf(st)) {
        const k = x.toLowerCase();
        if (!seen.has(k) && out.length < max) {
          seen.add(k);
          out.push(x);
        }
      }
    return out;
  }
  function validInterests(v) {
    if (v === undefined) return true;
    if (!Array.isArray(v) || !v.length || v.length > MAX_INTERESTS) return false;
    try {
      const list = parseInterests(v);
      return list.length === v.length && list.every((x, i) => x === v[i]);
    } catch (_) {
      return false;
    }
  }
  function rename(s, id, name) {
    const st = get(s, id),
      clean = L.Validator.studentName(name),
      other = findByName(s, clean);
    if (other && other.id !== id)
      throw Error("已經有叫「" + clean + "」的學生了");
    st.name = clean;
    return st;
  }
  function remove(s, id) {
    get(s, id);
    s.students = s.students.filter((x) => x.id !== id);
    delete s.progress[id];
    if (s.vocab && s.vocab.progress) delete s.vocab.progress[id];
    if (s.daily && s.daily.learners) delete s.daily.learners[id];
    if (s.activity) delete s.activity[id];
    if (s.speak) delete s.speak[id];
    if (s.stamps) delete s.stamps[id];
    if (s.exams) delete s.exams[id];
    if (s.aiTour) delete s.aiTour[id];
    if (s.play) delete s.play[id];
    if (s.brain) delete s.brain[id];
    if (s.mathlab) delete s.mathlab[id];
    if (s.write) delete s.write[id];
    if (s.units) delete s.units[id];
    if (s.tots) delete s.tots[id];
    if (s.town) delete s.town[id];
    if (s.reading) delete s.reading[id];
    if (s.field) delete s.field[id];
    if (s.grow) delete s.grow[id];
    if (s.music) delete s.music[id];
    if (s.bag) delete s.bag[id];
    if (s.currentStudent === id) s.currentStudent = null;
  }
  function select(s, id) {
    s.currentStudent = get(s, id).id;
    return s.currentStudent;
  }
  // 給畫面用的摘要：開始了幾門課、完成了幾個概念。
  function summary(s, id) {
    const map = s.progress[id] || {};
    const entries = Object.entries(map).filter(([cid]) =>
      s.courses.some((c) => c.id === cid),
    );
    // 熟練的單字只算目前還在單字庫裡的字（和單字練習首頁的數字一致）。
    const words =
      L.Vocab && s.vocab ? L.Vocab.overview(s, id).mastered : 0;
    return {
      courses: entries.length,
      concepts: entries.reduce((n, [, p]) => n + p.completed.length, 0),
      words,
    };
  }
  // 學習的日子：每位孩子有學習（作答、完成概念、寫說明、練單字）的日期，
  // 用本地日期 YYYY-MM-DD 記錄，給「這週的學習」和家長專區使用。最多保留 400 天。
  const MAX_DAYS = 400;
  const pad = (n) => String(n).padStart(2, "0");
  function dayKey(d = new Date()) {
    const x = new Date(d);
    return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
  }
  function markActive(s, id, now = new Date()) {
    if (!id || !s.students.some((x) => x.id === id)) return false;
    if (!s.activity || typeof s.activity !== "object" || Array.isArray(s.activity))
      s.activity = {};
    const list = Array.isArray(s.activity[id]) ? s.activity[id] : (s.activity[id] = []);
    const k = dayKey(now);
    if (list.includes(k)) return false;
    list.push(k);
    list.sort();
    if (list.length > MAX_DAYS) list.splice(0, list.length - MAX_DAYS);
    return true;
  }
  function activeDays(s, id) {
    const list = s.activity && Array.isArray(s.activity[id]) ? s.activity[id] : [];
    return new Set(list);
  }
  // 最近 7 天（含今天）每天有沒有學習：[{ key, date, on, today }]
  function week(s, id, now = new Date()) {
    const days = activeDays(s, id);
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = dayKey(d);
      out.push({ key, date: d, on: days.has(key), today: i === 0 });
    }
    return out;
  }
  // 最近一次練習的時間：課程測驗作答、單字練習或學習的日子，取最新的一次（沒有練習過時是 null）。
  function lastActive(s, id) {
    let latest = 0;
    const seen = (at) => {
      const t = Date.parse(at);
      if (Number.isFinite(t) && t > latest) latest = t;
    };
    for (const p of Object.values(s.progress[id] || {}))
      for (const list of Object.values(p.quizAttempts || {}))
        for (const a of list) seen(a.at);
    const words = (s.vocab && s.vocab.progress && s.vocab.progress[id]) || {};
    for (const r of Object.values(words)) seen(r.last);
    // 只記日期的學習日（例如完成概念、寫說明）：比上面的紀錄晚一天以上時，算那天中午
    let lastDay = "";
    for (const k of activeDays(s, id)) if (k > lastDay) lastDay = k;
    if (lastDay && (!latest || lastDay > dayKey(new Date(latest)))) {
      const [y, m, d] = lastDay.split("-").map(Number);
      latest = new Date(y, m - 1, d, 12).getTime();
    }
    return latest ? new Date(latest).toISOString() : null;
  }
  L.Profiles = {
    ROLES,
    roleOf,
    isAdult,
    setRole,
    MAX_INTERESTS,
    INTEREST_MAX,
    INTEREST_IDEAS,
    splitInterests,
    parseInterests,
    setInterests,
    interestsOf,
    familyInterests,
    validInterests,
    get,
    current,
    findByName,
    add,
    rename,
    remove,
    select,
    summary,
    lastActive,
    markActive,
    activeDays,
    week,
    dayKey,
  };
})(typeof window !== "undefined" ? window : globalThis);
