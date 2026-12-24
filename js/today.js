(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 「開始今天」（2026-12-24）：每天一條短短的路——先複習 15 個舊字，再學 3 個新的，走到旗子就完成。
  // 為什麼不把到期的字全部拿出來：以前首頁寫「97 個字等你複習」，看了就不想點，結果一個都沒有複習到。
  // 到期的字排成一隊，每天拿 15 個出來，5 個一疊：每一疊有四個是已經記到一半的（再看幾次就會牢，也比較答得出來），
  // 一個是等最久的。做完一疊會停一下，想休息就休息，做到哪裡看單字的紀錄就知道。
  // 顧不了全部，所以顧到底比每個都碰一下好（怎麼挑的比較寫在 docs/today-2026-12-24.md）。單字本和每日新字輪流拿。
  // 同一天稍晚從 5 個舊字＋5 個新字改成 15 個舊字＋3 個新字：花的時間差不多，記住的字多很多（同一份文件）。
  // 這裡只算、不另外記：今天複習過哪些，看單字的紀錄就知道。從別的地方複習、換一台裝置，都算數。
  const SIZE = 15;
  const GROUP = 5;
  // 大約要幾分鐘：複習一個字半分鐘不到，學一個新字（認識、造句）兩分半左右
  const minutes = (old, fresh = 0) => Math.max(1, Math.round(old * 0.4 + fresh * 2.4));
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const day = (t) => L.Profiles.dayKey(t);

  // 兩邊學過的字。今天才學的不算舊字
  function known(s, sid, now) {
    const out = [];
    const today = day(now);
    const recs = L.Vocab.records(s, sid);
    L.Vocab.bankIndex(s).forEach((hit, k) => {
      const r = own(recs, k) ? recs[k] : null;
      if (!r) return;
      if (r.seen <= 1 && typeof r.last === "string" && day(new Date(r.last)) === today) return;
      out.push({ k, from: "vocab", word: hit.entry.word, r });
    });
    const ln = L.Daily.learner(s, sid);
    if (ln) {
      const idx = L.Daily.index(s);
      const rec = own(ln.days, today) ? ln.days[today] : null;
      const fresh = new Set(rec ? rec.sets.flatMap((x) => x.words.map((w) => w.k)) : []);
      const taken = new Set(out.map((x) => x.k));
      for (const [k, r] of Object.entries(L.Daily.reviewRecords(s, sid))) if (idx.has(k) && !fresh.has(k) && !taken.has(k)) out.push({ k, from: "daily", word: idx.get(k).entry.word, r });
    }
    return out;
  }
  // 今天複習過了：答對的，下次複習的日子往後排了；答錯的，記著今天答錯。（小遊戲答對不改日子，不算）
  const touched = (r, now) => {
    const today = day(now);
    if (typeof r.last !== "string" || day(new Date(r.last)) !== today) return false;
    return Date.parse(r.due) > now.getTime() || (typeof r.lastWrong === "string" && day(new Date(r.lastWrong)) === today);
  };
  // 從排隊的字裡挑 n 個
  function pick(list, n) {
    const time = (x) => Date.parse(x.r.due) || 0;
    const lines = {};
    for (const from of ["vocab", "daily"]) lines[from] = list.filter((x) => x.from === from).sort((a, b) => b.r.box - a.r.box || time(b) - time(a) || (a.k < b.k ? -1 : 1)); // 記得比較牢的、剛到期的在前面
    const out = [];
    for (let i = 0; out.length < n && (lines.vocab.length || lines.daily.length); i++) {
      const line = lines[!lines.daily.length ? "vocab" : !lines.vocab.length ? "daily" : i % 2 ? "daily" : "vocab"];
      const at = i % GROUP === GROUP - 1 ? line.reduce((m, x, j) => (time(x) < time(line[m]) ? j : m), 0) : 0; // 每一疊的第五個：等最久的
      out.push(line.splice(at, 1)[0]);
    }
    return out;
  }
  // 第一站：複習。did 今天複習過幾個、words 還要複習的、queue 後面還在排隊的
  function review(s, sid, now = new Date()) {
    const all = known(s, sid, now);
    const seen = all.filter((x) => touched(x.r, now)).sort((a, b) => (a.r.last < b.r.last ? -1 : 1));
    const due = all.filter((x) => !touched(x.r, now) && L.Vocab.isDue(x.r, now));
    const words = pick(due, Math.max(0, SIZE - seen.length));
    return {
      id: "review",
      n: Math.min(SIZE, seen.length + words.length),
      did: seen.length,
      seen: seen.map((x) => ({ k: x.k, from: x.from, word: x.word, ok: x.r.lastResult !== false })),
      words: words.map((x) => ({ k: x.k, from: x.from, word: x.word })),
      queue: due.length - words.length,
      done: !words.length,
    };
  }
  // 第二站：學新的。設定好每日新字的學 3 個新字；沒有的，讀國小教室的一個單元；都沒有就讀正在學的課
  function lesson(s, sid, now = new Date(), { unit = null, unitDone = false, concept = null, conceptDone = false } = {}) {
    if (L.Daily.learner(s, sid)) {
      const t = L.Daily.today(s, sid, now);
      const set = t.sets[0];
      if (set.words.length) return { id: "daily", n: set.words.length, did: set.words.filter((w) => w.sentences.length).length, done: Boolean(t.goal) };
    }
    if (unit || unitDone) return { id: "unit", unit, n: 1, did: unitDone ? 1 : 0, done: unitDone };
    if (concept || conceptDone) return { id: "concept", concept, n: 1, did: conceptDone ? 1 : 0, done: conceptDone };
    return null;
  }
  // 今天的路：一站到兩站，最後是旗子。at 是說說現在站的地方（全部走完時＝站數，也就是旗子）
  function plan(s, sid, now = new Date(), opts = {}) {
    const first = review(s, sid, now);
    const stops = [];
    if (first.words.length || first.did) stops.push(first);
    const second = lesson(s, sid, now, opts);
    if (second) stops.push(second);
    const at = stops.findIndex((x) => !x.done);
    const left = stops.filter((x) => !x.done).reduce((m, x) => m + (x.id === "review" ? minutes(x.words.length) : x.id === "daily" ? minutes(0, x.n - x.did) : 10), 0);
    return { stops, at: at < 0 ? stops.length : at, done: stops.length > 0 && at < 0, minutes: left, more: first.queue };
  }
  // 混在一起的一次複習：單字本的字和每日新字的字，各自照原本的方式出題、各自記在原來的地方（q.from）
  function build(s, sid, list, now = new Date(), random = Math.random, speech = false) {
    const keys = (from) => list.filter((x) => x.from === from).map((x) => x.k);
    const items = new Map();
    const a = keys("vocab"),
      b = keys("daily");
    if (a.length) for (const q of L.Vocab.buildSession(s, sid, { mode: "keys", keys: a, size: "all" }, now, random, speech).items) items.set(q.key, { ...q, from: "vocab" });
    if (b.length) for (const q of L.Daily.buildReview(s, sid, { keys: b, size: "all" }, now, random, speech).items) items.set(q.key, { ...q, from: "daily" });
    return { studentId: sid, source: "mix", mode: "today", items: list.map((x) => items.get(x.k)).filter(Boolean), position: 0, startedAt: now.toISOString() };
  }
  L.Today = { SIZE, GROUP, minutes, known, touched, pick, review, lesson, plan, build };
})(typeof window !== "undefined" ? window : globalThis);
