(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 我念念看的紀錄：每次念完，記下念了幾次、得到幾顆星，和系統沒聽清楚的字。
  // 不存錄音，也不存系統聽成的句子。資料跟著學習紀錄一起備份。
  // s.speak[學生 id] = {
  //   days: { "2026-11-17": { n, rated, stars } },   n：念了幾次；rated：其中幾次有語音辨識給星星；stars：星星加起來
  //   words: { apple: { m, ok, at } },               m：沒聽清楚幾次；ok：之後連續念清楚幾次；at：最後一次念到的時間
  // }
  // 沒聽清楚的字連續念清楚 2 次，就離開「再念念看」。
  const MAX_DAYS = 400;
  const MAX_WORDS = 120;
  const CLEAR = 2;
  const MAX_COUNT = 100000;
  // 太常見的小字不放進「再念念看」（除非就是這次要練的字）
  const STOP = new Set(
    "a an the to of in on at for and or but is are was were be been am it its i im you he she we they me him us them my your his her our their this that these those with as by from up do does did not no so if than then too very can will would could should has have had there here what who how when where which".split(" "),
  );
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  // 記錄用的字：小寫英文，可以有撇號、連字號和空格（例如 fine-tune、ice cream）
  function wordKey(w) {
    const k = String(w || "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[‘’ʼ]/g, "'")
      .replace(/[^a-z'\- ]/g, "")
      .replace(/\s+/g, " ")
      .replace(/^['\- ]+|['\- ]+$/g, "");
    return k.length > 40 ? "" : k;
  }
  function ensure(s, sid) {
    if (!obj(s.speak)) s.speak = {};
    if (!obj(s.speak[sid])) s.speak[sid] = { days: {}, words: {} };
    const r = s.speak[sid];
    if (!obj(r.days)) r.days = {};
    if (!obj(r.words)) r.words = {};
    return r;
  }
  const mine = (s, sid) => (s && obj(s.speak) && own(s.speak, sid) && obj(s.speak[sid]) ? s.speak[sid] : null);
  // 記下一次念念看。ev：js/hear.js 的評價；focus：這次要練的字（單字本的字、每日新字的字）
  function record(s, sid, ev, focus = [], now = new Date()) {
    if (!s || !Array.isArray(s.students) || !sid || !s.students.some((x) => x.id === sid)) return false;
    if (!ev || ev.empty) return false;
    const r = ensure(s, sid);
    const k = dayKey(now);
    const d = own(r.days, k) ? r.days[k] : (r.days[k] = { n: 0, rated: 0, stars: 0 });
    d.n = Math.min(MAX_COUNT, d.n + 1);
    // 有語音辨識一個字一個字比對過，才有星星和沒聽清楚的字
    const rated = Array.isArray(ev.words) && Number.isInteger(ev.stars);
    if (rated) {
      d.rated = Math.min(d.n, d.rated + 1);
      d.stars = Math.min(d.rated * 3, d.stars + Math.max(0, Math.min(3, ev.stars)));
    }
    const days = Object.keys(r.days).sort();
    while (days.length > MAX_DAYS) delete r.days[days.shift()];
    if (!rated) return true;
    const focusKeys = new Set((focus || []).map(wordKey).filter(Boolean));
    const at = now.toISOString();
    const seen = new Set();
    for (const w of ev.words) {
      if (!w || !w.status) continue;
      const key = wordKey(w.say || w.text);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      if (!focusKeys.has(key) && (key.length < 3 || STOP.has(key))) continue;
      const prev = own(r.words, key) ? r.words[key] : null;
      if (w.status !== "ok") r.words[key] = { m: Math.min(MAX_COUNT, (prev ? prev.m : 0) + 1), ok: 0, at };
      else if (prev) r.words[key] = { m: prev.m, ok: Math.min(MAX_COUNT, prev.ok + 1), at };
    }
    // 太多時：先丟掉已經會的字，再丟最久沒念到的
    const keys = Object.keys(r.words);
    if (keys.length > MAX_WORDS) {
      keys
        .sort((a, b) => Number(r.words[b].ok < CLEAR) - Number(r.words[a].ok < CLEAR) || Date.parse(r.words[b].at) - Date.parse(r.words[a].at))
        .slice(MAX_WORDS)
        .forEach((x) => delete r.words[x]);
    }
    return true;
  }
  // 還要再念念看的字：沒聽清楚過、還沒連續念清楚 2 次；沒聽清楚越多次、越近的排越前面
  function tricky(s, sid, limit = 8) {
    const r = mine(s, sid);
    if (!r || !obj(r.words)) return [];
    return Object.entries(r.words)
      .filter(([, x]) => obj(x) && x.m > 0 && x.ok < CLEAR)
      .sort(([, a], [, b]) => b.m - a.m || Date.parse(b.at) - Date.parse(a.at))
      .slice(0, limit)
      .map(([word, x]) => ({ word, m: x.m, ok: x.ok, at: x.at }));
  }
  // 這幾天（keys：日期）念了幾次、平均幾顆星，和這幾天還沒念清楚的字
  function week(s, sid, keys, limit = 5) {
    const r = mine(s, sid);
    const out = { n: 0, rated: 0, stars: 0, avg: null, tricky: [] };
    if (!r) return out;
    for (const k of keys || [])
      if (own(r.days, k) && obj(r.days[k])) {
        out.n += r.days[k].n || 0;
        out.rated += r.days[k].rated || 0;
        out.stars += r.days[k].stars || 0;
      }
    if (out.rated) out.avg = Math.round((out.stars / out.rated) * 10) / 10;
    const inRange = new Set(keys || []);
    out.tricky = tricky(s, sid, MAX_WORDS)
      .filter((x) => inRange.has(dayKey(new Date(x.at))))
      .slice(0, limit);
    return out;
  }
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：我念念看紀錄" + m);
    };
    if (!obj(v)) bad("格式");
    for (const [sid, r] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!obj(r) || !obj(r.days) || !obj(r.words)) bad("格式");
      const days = Object.entries(r.days);
      if (days.length > MAX_DAYS) bad("天數太多");
      for (const [k, d] of days) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !Number.isFinite(Date.parse(k + "T00:00:00"))) bad("日期");
        if (!obj(d) || !int(d.n, MAX_COUNT) || d.n < 1 || !int(d.rated, d.n) || !int(d.stars, d.rated * 3)) bad("次數");
      }
      const words = Object.entries(r.words);
      if (words.length > MAX_WORDS) bad("字太多");
      for (const [w, x] of words) {
        if (!w || wordKey(w) !== w) bad("字");
        if (!obj(x) || !int(x.m, MAX_COUNT) || !int(x.ok, MAX_COUNT) || typeof x.at !== "string" || !Number.isFinite(Date.parse(x.at))) bad("字的紀錄");
      }
    }
    return v;
  }
  L.SpeakLog = { MAX_DAYS, MAX_WORDS, CLEAR, wordKey, record, tricky, week, validateStore };
})(typeof window !== "undefined" ? window : globalThis);
