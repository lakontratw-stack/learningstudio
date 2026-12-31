(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 集章本：完成每日新字的一組、一次單字練習（或聽寫、複習）、一個課程概念，就蓋一個章；
  // 一週的三個每週任務都完成，蓋一個「任務」章（2026-11-26，一週一個）。同一天同一種只蓋一個。家長可以設「集滿幾個章換什麼獎勵」，兌換以後重新開始集。
  // 寫字練習寫完一輪、國小教室讀完一個單元、大圖版聽完一輪英文、讀完一本立體故事書、交回一個出門任務，也各蓋一個（2026-12-23）。
  // s.stamps[學生 id] = {
  //   days: { "2026-11-17": ["daily", "vocab"] },          那天蓋了哪幾種章（照固定的順序）
  //   goal: { n: 20, prize: "去吃冰", got: 7 },             （可有可無）目標、獎勵、設定以後集了幾個
  //   done: [{ at, n, prize }]                             兌換過的獎勵（最近 30 次）
  //   from: "2026-11-17"                                   （可有可無）以前的紀錄補蓋到這一天（見 backfill）
  //   wear: { head: "crown", face: "glasses", neck: "bowtie" }   （可有可無）說說現在穿戴的東西（2026-11-28）
  // }
  // 說說的衣櫃（2026-11-28）：集到的章越多，說說能穿戴的東西越多。照真的集章數（全部的章，含補蓋的）；
  // 頭上、臉上、脖子各穿一樣。只有小孩有（大人自己學沒有）。
  const TYPES = ["daily", "vocab", "course", "quest", "write", "unit", "hear", "story", "field"]; // 新的種類加在後面：順序是資料格式的一部分
  const LABEL = { daily: "新字", vocab: "單字", course: "課程", quest: "任務", write: "寫字", unit: "國小", hear: "英聽", story: "故事", field: "觀察" };
  const NAME = { daily: "每日新字", vocab: "單字練習", course: "課程、音樂", quest: "每週任務", write: "寫字練習", unit: "國小教室", hear: "聽英文", story: "立體故事書", field: "出門任務" };
  const MAX_DAYS = 800;
  const MAX_DONE = 30;
  const GOAL_MIN = 3;
  const GOAL_MAX = 200;
  const PRIZE_MAX = 30;
  const WEAR = [
    { id: "bow", name: "蝴蝶結", slot: "head", need: 1 },
    { id: "glasses", name: "圓眼鏡", slot: "face", need: 3 },
    { id: "cap", name: "派對帽", slot: "head", need: 5 },
    { id: "bowtie", name: "領結", slot: "neck", need: 8 },
    { id: "flower", name: "小花", slot: "head", need: 12 },
    { id: "phones", name: "耳機", slot: "head", need: 16 },
    { id: "shades", name: "太陽眼鏡", slot: "face", need: 20 },
    { id: "crown", name: "皇冠", slot: "head", need: 30 },
  ];
  const SLOTS = ["head", "face", "neck"];
  const SLOT_NAME = { head: "頭上", face: "臉上", neck: "脖子" };
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const clean = (v) => String(v == null ? "" : v).normalize("NFC").replace(/\s+/g, " ").trim();
  const chars = (v) => Array.from(v).length;
  const has = (s, sid) => Boolean(s && Array.isArray(s.students) && sid && s.students.some((x) => x.id === sid));
  const mine = (s, sid) => (s && obj(s.stamps) && own(s.stamps, sid) && obj(s.stamps[sid]) ? s.stamps[sid] : null);
  function ensure(s, sid) {
    if (!obj(s.stamps)) s.stamps = {};
    if (!obj(s.stamps[sid])) s.stamps[sid] = { days: {} };
    if (!obj(s.stamps[sid].days)) s.stamps[sid].days = {};
    return s.stamps[sid];
  }
  // 蓋章：這一天還沒有這種章才蓋。回傳 { type, label, total（全部的章）, month（這個月的章）, goal（有設目標時）, reached（剛好集滿） }，已經蓋過時給 null
  function award(s, sid, type, now = new Date()) {
    if (!has(s, sid) || !TYPES.includes(type)) return null;
    const r = ensure(s, sid);
    const k = dayKey(now);
    const list = own(r.days, k) && Array.isArray(r.days[k]) ? r.days[k] : [];
    if (list.includes(type)) return null;
    r.days[k] = TYPES.filter((t) => t === type || list.includes(t));
    const keys = Object.keys(r.days).sort();
    while (keys.length > MAX_DAYS) delete r.days[keys.shift()];
    let reached = false;
    if (obj(r.goal)) {
      const before = r.goal.got;
      r.goal.got = Math.min(GOAL_MAX * 10, r.goal.got + 1);
      reached = before < r.goal.n && r.goal.got >= r.goal.n;
    }
    return { type, label: LABEL[type], total: total(s, sid), month: monthCount(s, sid, now), goal: r.goal ? { ...r.goal } : null, reached };
  }
  // 以前的紀錄補蓋章：集章本是 2026-11-17 才加上的，原本只在做完的那一刻蓋章，以前做完的事沒有章。
  // 每位學生第一次打開新版時補一次（補完記下 from，之後不再補）：
  // - 每日新字：完成一組的那一天（每一天的紀錄都在）
  // - 單字練習（單字本、每日新字的複習）：每個字最後一次練習的那一天（以前的練習只留最後一次的日子）
  // 課程概念以前沒有記下完成的日子，補不回來。補的章不算進獎勵的進度。回傳補了幾個章。
  const needsBackfill = (s, sid) => has(s, sid) && !(mine(s, sid) && typeof mine(s, sid).from === "string");
  function backfill(s, sid, now = new Date()) {
    if (!needsBackfill(s, sid)) return 0;
    const today = dayKey(now);
    const want = new Map();
    const put = (k, type) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || k > today) return;
      if (!want.has(k)) want.set(k, new Set());
      want.get(k).add(type);
    };
    const dayOf = (iso) => {
      const t = typeof iso === "string" ? Date.parse(iso) : NaN;
      return Number.isFinite(t) ? dayKey(new Date(t)) : "";
    };
    const practiced = (map) => {
      if (obj(map)) for (const x of Object.values(map)) if (obj(x) && x.seen > 0) put(dayOf(x.last), "vocab");
    };
    const ln = s.daily && obj(s.daily.learners) && own(s.daily.learners, sid) && obj(s.daily.learners[sid]) ? s.daily.learners[sid] : null;
    if (ln && obj(ln.days))
      for (const [k, rec] of Object.entries(ln.days)) if (obj(rec) && Array.isArray(rec.sets) && rec.sets.some((x) => obj(x) && x.done)) put(k, "daily");
    if (ln) practiced(ln.review);
    if (s.vocab && obj(s.vocab.progress) && own(s.vocab.progress, sid)) practiced(s.vocab.progress[sid]);
    const r = ensure(s, sid);
    let n = 0;
    for (const [k, types] of want) {
      const list = own(r.days, k) && Array.isArray(r.days[k]) ? r.days[k] : [];
      const next = TYPES.filter((t) => types.has(t) || list.includes(t));
      if (next.length > list.length) {
        n += next.length - list.length;
        r.days[k] = next;
      }
    }
    // 照日期排好（補的日子可能在中間），太舊的先拿掉
    r.days = Object.fromEntries(Object.entries(r.days).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-MAX_DAYS));
    r.from = today;
    return n;
  }
  function total(s, sid) {
    const r = mine(s, sid);
    if (!r || !obj(r.days)) return 0;
    return Object.values(r.days).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);
  }
  function monthCount(s, sid, d = new Date()) {
    const r = mine(s, sid);
    if (!r || !obj(r.days)) return 0;
    const prefix = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-`;
    return Object.entries(r.days).reduce((n, [k, list]) => n + (k.startsWith(prefix) && Array.isArray(list) ? list.length : 0), 0);
  }
  // 一個月的格子：前面補上星期幾的空格。[{ key, day, types, today, future } | null]
  function month(s, sid, year, mon, now = new Date()) {
    const r = mine(s, sid);
    const first = new Date(year, mon, 1);
    const days = new Date(year, mon + 1, 0).getDate();
    const todayKey = dayKey(now);
    const cells = Array.from({ length: first.getDay() }, () => null);
    for (let d = 1; d <= days; d++) {
      const key = dayKey(new Date(year, mon, d));
      const types = r && own(r.days, key) && Array.isArray(r.days[key]) ? r.days[key].slice() : [];
      cells.push({ key, day: d, types, today: key === todayKey, future: key > todayKey });
    }
    return cells;
  }
  // 最早蓋章的那個月（沒有章時是 null）：集章本往前翻到這裡為止
  function firstMonth(s, sid) {
    const r = mine(s, sid);
    const keys = r && obj(r.days) ? Object.keys(r.days).filter((k) => r.days[k].length).sort() : [];
    if (!keys.length) return null;
    const [y, m] = keys[0].split("-").map(Number);
    return { year: y, month: m - 1 };
  }
  // 家長設定獎勵：集滿 n 個章（3–200）換 prize（1–30 個字）；重新設定時從 0 開始集
  function setGoal(s, sid, n, prize) {
    if (!has(s, sid)) throw Error("找不到這位學生");
    const count = Number(n);
    if (!Number.isInteger(count) || count < GOAL_MIN || count > GOAL_MAX) throw Error(`要集幾個章，請填 ${GOAL_MIN} 到 ${GOAL_MAX}`);
    const p = clean(prize);
    if (!p) throw Error("請寫上獎勵，例如：去吃冰淇淋");
    if (chars(p) > PRIZE_MAX) throw Error(`獎勵最多 ${PRIZE_MAX} 個字`);
    const r = ensure(s, sid);
    const keep = obj(r.goal) && r.goal.n === count && r.goal.prize === p ? r.goal.got : 0;
    r.goal = { n: count, prize: p, got: keep };
    return r.goal;
  }
  function clearGoal(s, sid) {
    const r = mine(s, sid);
    if (r) delete r.goal;
  }
  // 兌換：集滿了才能兌換；記下來，同一個目標重新開始集（多集的章留到下一次）
  function redeem(s, sid, now = new Date()) {
    const r = mine(s, sid);
    if (!r || !obj(r.goal)) throw Error("還沒有設定獎勵");
    if (r.goal.got < r.goal.n) throw Error(`還差 ${r.goal.n - r.goal.got} 個章才集滿`);
    const rec = { at: now.toISOString(), n: r.goal.n, prize: r.goal.prize };
    r.done = [rec, ...(Array.isArray(r.done) ? r.done : [])].slice(0, MAX_DONE);
    r.goal.got -= r.goal.n;
    return rec;
  }
  // ---------- 說說的衣櫃 ----------
  const wearItem = (id) => WEAR.find((x) => x.id === id) || null;
  // 每一樣東西拿到了沒、穿著沒；下一樣還差幾個章
  function wardrobe(s, sid) {
    const n = total(s, sid);
    const on = wearing(s, sid);
    const items = WEAR.map((x) => ({ ...x, got: n >= x.need, on: on[x.slot] === x.id }));
    const next = items.find((x) => !x.got) || null;
    return { total: n, items, next: next ? { ...next, left: next.need - n } : null };
  }
  // 現在穿著的（只算真的拿到的）：{ head, face, neck }
  function wearing(s, sid) {
    const r = mine(s, sid);
    if (!r || !obj(r.wear)) return {};
    const n = total(s, sid);
    const out = {};
    for (const slot of SLOTS) {
      const it = wearItem(r.wear[slot]);
      if (it && it.slot === slot && n >= it.need) out[slot] = it.id;
    }
    return out;
  }
  // 穿上（同一個部位換成這一樣）或脫下
  function setWear(s, sid, id, on = true) {
    if (!has(s, sid)) throw Error("請先點選是誰在學習");
    const it = wearItem(id);
    if (!it) throw Error("沒有這樣東西");
    if (on && total(s, sid) < it.need) throw Error(`集滿 ${it.need} 個章才能穿戴「${it.name}」`);
    const r = ensure(s, sid);
    const w = obj(r.wear) ? { ...r.wear } : {};
    if (on) w[it.slot] = it.id;
    else if (w[it.slot] === it.id) delete w[it.slot];
    if (Object.keys(w).length) r.wear = w;
    else delete r.wear;
    return wearing(s, sid);
  }
  // 集到第 n 個章時拿到的新東西（蓋章時說「說說有新衣服了」）
  const unlockedAt = (n) => WEAR.filter((x) => x.need === n);
  // 這幾天（keys：日期）蓋了幾個章
  function count(s, sid, keys) {
    const r = mine(s, sid);
    if (!r || !obj(r.days)) return 0;
    return (keys || []).reduce((n, k) => n + (own(r.days, k) && Array.isArray(r.days[k]) ? r.days[k].length : 0), 0);
  }
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：集章本" + m);
    };
    if (!obj(v)) bad("格式");
    for (const [sid, r] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!obj(r) || !obj(r.days)) bad("格式");
      const days = Object.entries(r.days);
      if (days.length > MAX_DAYS) bad("天數太多");
      for (const [k, list] of days) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !Number.isFinite(Date.parse(k + "T00:00:00"))) bad("日期");
        if (!Array.isArray(list) || !list.length || list.some((t, i) => !TYPES.includes(t) || (i > 0 && TYPES.indexOf(list[i - 1]) >= TYPES.indexOf(t))))
          bad("章的種類");
      }
      if (r.goal !== undefined) {
        const x = r.goal;
        if (!obj(x) || !Number.isInteger(x.n) || x.n < GOAL_MIN || x.n > GOAL_MAX) bad("目標");
        if (typeof x.prize !== "string" || !clean(x.prize) || chars(x.prize) > PRIZE_MAX) bad("獎勵");
        if (!Number.isInteger(x.got) || x.got < 0 || x.got > GOAL_MAX * 10) bad("目標的進度");
      }
      if (r.from !== undefined && (typeof r.from !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(r.from) || !Number.isFinite(Date.parse(r.from + "T00:00:00"))))
        bad("補蓋的日子");
      if (r.wear !== undefined) {
        if (!obj(r.wear) || !Object.keys(r.wear).length) bad("說說的衣櫃");
        for (const [slot, id] of Object.entries(r.wear)) {
          const it = wearItem(id);
          if (!SLOTS.includes(slot) || !it || it.slot !== slot) bad("說說的衣櫃");
        }
      }
      if (r.done !== undefined) {
        if (!Array.isArray(r.done) || r.done.length > MAX_DONE) bad("兌換紀錄");
        for (const x of r.done)
          if (!obj(x) || typeof x.at !== "string" || !Number.isFinite(Date.parse(x.at)) || !Number.isInteger(x.n) || typeof x.prize !== "string" || chars(x.prize) > PRIZE_MAX)
            bad("兌換紀錄");
      }
    }
    return v;
  }
  L.Stamps = { TYPES, LABEL, NAME, GOAL_MIN, GOAL_MAX, PRIZE_MAX, WEAR, SLOTS, SLOT_NAME, award, needsBackfill, backfill, total, monthCount, month, firstMonth, setGoal, clearGoal, redeem, count, wardrobe, wearing, setWear, unlockedAt, validateStore };
})(typeof window !== "undefined" ? window : globalThis);
