(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 立體故事書（2026-12-23）：18 個原創短篇，一個年級三本。故事都是自己寫的，沒有用課本或別人的書。
  // 一本：{ id, g（年級）, t（書名）, by（一句話）, c（封面）, hard（難字）, a（選之前）, q（要選什麼）, o（兩條路）, z（一樣的結尾）, quiz（三題） }
  // 一頁：[場景, [一句一句], [紙片], 其他]；紙片：[圖, 左右 x, 前後 z, 多高, { say（點了說什麼）, y, sway, bob, glow, flip, drag }]
  const all = [];
  const byId = new Map();
  const S = (s) => {
    all.push(s);
    byId.set(s.id, s);
  };
  const NUM = ["", "一", "二", "三", "四", "五", "六"];
  // 走一遍：選了哪一條路 → 全部的頁（選的那一頁自己是一頁）
  function walk(s, pick) {
    const list = s.a.map((p) => ({ p }));
    list.push({ ask: true, p: s.a[s.a.length - 1] });
    if (pick === 0 || pick === 1) {
      for (const p of s.o[pick][2]) list.push({ p, way: pick });
      for (const p of s.z) list.push({ p });
    }
    return list;
  }
  const lines = (s, pick) => walk(s, pick).filter((x) => !x.ask).flatMap((x) => x.p[1]);
  // 大約幾個字、讀幾分鐘（照一條路算）。低年級一分鐘 90 字，中年級 160，高年級 230
  const words = (s) => lines(s, 0).join("").replace(/[^\u4e00-\u9fff]/g, "").length;
  const minutes = (s) => Math.max(2, Math.round(words(s) / [0, 80, 100, 150, 170, 210, 230][s.g]));

  // ---------- 紀錄：state.reading[學生] = { b: { 書: [讀完幾次, 最好答對幾題, 看過哪些結局（1、2、3）, 最後一天] }, d: { 日期: 讀完幾本 } } ----------
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const get = (state, sid) => ((state.reading || {})[sid] || { b: {}, d: {} });
  // 讀完一次：way 走哪一條路（0、1）
  function finish(state, sid, id, way, now = new Date()) {
    if (!sid || !byId.has(id)) return null;
    state.reading = state.reading || {};
    const r = (state.reading[sid] = state.reading[sid] || { b: {}, d: {} });
    const old = r.b[id] || [0, 0, 0, ""],
      first = !old[0],
      both = old[2] !== 3 && (old[2] | (way === 1 ? 2 : 1)) === 3;
    r.b[id] = [Math.min(9999, old[0] + 1), old[1], old[2] | (way === 1 ? 2 : 1), day(now)];
    r.d[day(now)] = Math.min(99, (r.d[day(now)] || 0) + 1);
    const days = Object.keys(r.d).sort();
    while (days.length > 400) delete r.d[days.shift()];
    return { first, both, times: r.b[id][0] };
  }
  const done = (state, sid) => Object.keys(get(state, sid).b).filter((id) => byId.has(id) && get(state, sid).b[id][0] > 0);
  const endings = (state, sid) => Object.values(get(state, sid).b).reduce((n, v) => n + (v[2] & 1) + (v[2] >> 1), 0);
  const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
  const isDay = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
  const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：故事書" + m);
    };
    if (!isObj(v)) bad("格式");
    for (const [sid, r] of Object.entries(v)) {
      if (students && !students.has(sid)) bad("參照學生不存在");
      if (!isObj(r) || !isObj(r.b) || !isObj(r.d) || Object.keys(r).some((k) => k !== "b" && k !== "d")) bad("格式");
      if (Object.keys(r.b).length > 400 || Object.keys(r.d).length > 400) bad("太多筆");
      for (const [id, x] of Object.entries(r.b)) if (!/^g[1-6]-[a-z]{2,20}$/.test(id) || !Array.isArray(x) || x.length !== 4 || !int(x[0], 1, 9999) || !int(x[1], 0, 3) || !int(x[2], 1, 3) || !isDay(x[3])) bad("讀過的書");
      for (const [k, n] of Object.entries(r.d)) if (!isDay(k) || !int(n, 1, 99)) bad("讀書的日子");
    }
    return v;
  }
  // 三個問題做完：只留最好的一次
  function grade(state, sid, id, score) {
    const x = get(state, sid).b[id];
    if (x) x[1] = Math.max(x[1], Math.min(3, Math.max(0, score | 0)));
    return x ? x[1] : 0;
  }
  // 這七天讀了什麼（家長週報用）
  function week(state, sid, now = new Date()) {
    const from = day(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)),
      r = get(state, sid);
    const books = Object.entries(r.b).filter(([id, v]) => v[3] >= from && byId.has(id)).map(([id]) => byId.get(id));
    return { n: Object.entries(r.d).reduce((n, [d, k]) => n + (d >= from ? k : 0), 0), books };
  }
  L.Stories = { S, all, get: (id) => byId.get(id), by: (n) => all.filter((s) => s.g === n), NUM, walk, lines, words, minutes, record: get, finish, grade, done, endings, validateStore, week, day };
})(typeof window !== "undefined" ? window : globalThis);
