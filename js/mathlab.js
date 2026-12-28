(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 數學實驗室的紀錄（2026-12-22）：小挑戰的成績。單元的網頁在 mathlab/ 和 js/mathplus/，
  // App 在外面看每一題第一次檢查的結果（答對、答錯），整組題目都檢查過就記一次。之後改答案再檢查，不改這一次的成績。
  //   s.mathlab[學生 id] = {
  //     best: { 單元: { r, n, d } },   每個單元最好的一次（答對比例最高；一樣高時留先做到的那一次）
  //     log:  [{ d, u, r, n }]         每一次的成績，最近 120 天（最多 600 筆），照日期排
  //   }
  //   d：這台裝置的日期（YYYY-MM-DD）　u：單元代號（mathlab/ 的檔名，例如 weight、g6-scale）
  //   r：第一次檢查就答對的題數　n：這一組的題數
  const LOG_DAYS = 120;
  const LOG_MAX = 600;
  const MAX_Q = 20;
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isDay = (k) => {
    if (typeof k !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(k)) return false;
    const [y, m, d] = k.split("-").map(Number);
    const t = new Date(y, m - 1, d);
    return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
  };
  // 12/22
  const dayLabel = (k) => (isDay(k) ? k.slice(5).split("-").map(Number).join("/") : "");
  const isUnit = (u) => typeof u === "string" && /^[a-z0-9][a-z0-9-]{0,39}$/.test(u);
  const isScore = (r, n) => Number.isInteger(n) && n >= 1 && n <= MAX_Q && Number.isInteger(r) && r >= 0 && r <= n;
  const better = (a, b) => a.r * b.n > b.r * a.n; // a 的答對比例比 b 高

  function store(s, sid) {
    if (!obj(s.mathlab)) s.mathlab = {};
    if (!obj(s.mathlab[sid])) s.mathlab[sid] = {};
    const m = s.mathlab[sid];
    if (!obj(m.best)) m.best = {};
    if (!Array.isArray(m.log)) m.log = [];
    return m;
  }
  // 記一次小挑戰：回傳 { entry, best（這次是不是這個單元最好的一次）, first（第一次做這個單元的小挑戰）, tries（這個單元最近做了幾次） }
  function record(s, sid, unit, r, n, now = new Date()) {
    if (!s || !Array.isArray(s.students) || !s.students.some((x) => x.id === sid)) throw Error("找不到這個學生");
    if (!isUnit(unit)) throw Error("單元代號不對");
    if (!isScore(r, n)) throw Error("成績不對");
    const m = store(s, sid);
    const entry = { d: dayKey(now), u: unit, r, n };
    const prev = own(m.best, unit) ? m.best[unit] : null;
    const isBest = !prev || better(entry, prev);
    if (isBest) m.best[unit] = { r, n, d: entry.d };
    m.log.push(entry);
    // 照日期排（同一天照做的先後）：裝置的時間被調回去時也不會亂
    m.log.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
    // 只留最近 120 天、最多 600 筆
    const oldest = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - LOG_DAYS + 1));
    m.log = m.log.filter((x) => x.d >= oldest).slice(-LOG_MAX);
    return { entry, best: isBest, first: !prev, tries: m.log.filter((x) => x.u === unit).length };
  }
  function bestOf(s, sid, unit) {
    const m = s && obj(s.mathlab) && obj(s.mathlab[sid]) ? s.mathlab[sid] : null;
    return m && obj(m.best) && own(m.best, unit) ? m.best[unit] : null;
  }
  function logOf(s, sid) {
    const m = s && obj(s.mathlab) && obj(s.mathlab[sid]) ? s.mathlab[sid] : null;
    return m && Array.isArray(m.log) ? m.log : [];
  }
  // 這個單元最近做了幾次（紀錄裡的，最近 120 天）
  const tries = (s, sid, unit) => logOf(s, sid).filter((x) => x.u === unit).length;
  // 一段日子（日期清單，例如家長週報的最近 7 天）裡做過的小挑戰：每個單元幾次、最好、最近一次，加起來答對幾題
  function week(s, sid, keys) {
    const days = new Set(keys);
    const list = logOf(s, sid).filter((x) => obj(x) && days.has(x.d));
    const units = new Map();
    for (const x of list) {
      const u = units.get(x.u) || { id: x.u, tries: 0, best: null, last: null };
      u.tries++;
      if (!u.best || better(x, u.best)) u.best = { r: x.r, n: x.n };
      u.last = { r: x.r, n: x.n, d: x.d };
      units.set(x.u, u);
    }
    return {
      tries: list.length,
      right: list.reduce((a, x) => a + x.r, 0),
      total: list.reduce((a, x) => a + x.n, 0),
      units: Array.from(units.values()),
    };
  }
  // 單元的名稱和年級（js/mathlab-data.js）；拿掉的單元只剩代號。shop-g1…shop-g6 是便利店的「今天你當店長」（js/shop-work.js）
  function unitInfo(id) {
    const shop = /^shop-g([1-6])$/.exec(id);
    if (shop) return { id, title: `今天你當店長（${"一二三四五六"[shop[1] - 1]}年級）`, short: "當店長", grade: Number(shop[1]) }; // short：小鎮火車的車廂上寫的
    const d = L.MathLabData;
    const u = d && Array.isArray(d.units) ? d.units.find((x) => x.id === id) : null;
    return u ? { id, title: u.title, grade: u.grade } : { id, title: id, grade: 0 };
  }

  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：數學實驗室紀錄" + m);
    };
    if (!obj(v)) bad("格式");
    for (const [sid, m] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!obj(m)) bad("格式");
      for (const k of Object.keys(m)) if (k !== "best" && k !== "log") bad("格式");
      if (m.best !== undefined) {
        if (!obj(m.best)) bad("最好成績");
        for (const [u, b] of Object.entries(m.best))
          if (!isUnit(u) || !obj(b) || !isScore(b.r, b.n) || !isDay(b.d) || Object.keys(b).length !== 3) bad("最好成績");
      }
      if (m.log !== undefined) {
        if (!Array.isArray(m.log) || m.log.length > LOG_MAX) bad("成績");
        for (const x of m.log)
          if (!obj(x) || Object.keys(x).length !== 4 || !isDay(x.d) || !isUnit(x.u) || !isScore(x.r, x.n)) bad("成績");
      }
    }
    return v;
  }

  L.MathLab = { LOG_DAYS, LOG_MAX, MAX_Q, record, bestOf, logOf, tries, week, unitInfo, validateStore, dayKey, isDay, dayLabel };
})(typeof window !== "undefined" ? window : globalThis);
