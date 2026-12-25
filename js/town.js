(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 說說的小鎮（2026-12-23）：每讀完國小教室的一個單元，鎮上就多一樣那一課的東西；點一下，說說會考一題那個單元的舊題目。
  // 蓋了什麼不另外記：讀完單元（state.units）就算蓋好，所以以前的紀錄一打開就都在。這裡只記「看過它蓋起來沒有」和「什麼時候再考」。
  // state.town[學生 id] = {
  //   i: 1,                                         聽過說說的故事了
  //   b: { "n4-circuit": "2026-12-23" },             哪一天看著它蓋好
  //   w: { "n4-circuit": [級, 下次再考的日子, 開了幾朵花, 最後答對的日子] },
  //   f: 12                                          大圖版的字，看過幾個搬進來
  // }
  // 到了「再考的日子」，那樣東西看起來想睡覺（不會消失、不會壞掉）；答對一題就醒來，下次隔更久：3、7、14、30、60、120 天。
  const T = L.TownData;
  const GAP = [3, 7, 14, 30, 60, 120];
  const FLOWERS = 8;
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const plus = (d, n) => dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
  const isDay = (k) => {
    if (typeof k !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(k)) return false;
    const [y, m, d] = k.split("-").map(Number);
    const t = new Date(y, m - 1, d);
    return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
  };
  const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;

  const of = (s, sid) => {
    const r = s && obj(s.town) && own(s.town, sid) && obj(s.town[sid]) ? s.town[sid] : {};
    return { i: r.i === 1, b: obj(r.b) ? r.b : {}, w: obj(r.w) ? r.w : {}, f: int(r.f, 0, 3000) ? r.f : 0 };
  };
  function store(s, sid) {
    if (!s || !Array.isArray(s.students) || !s.students.some((x) => x.id === sid)) throw Error("找不到這位學生");
    if (!obj(s.town)) s.town = {};
    if (!own(s.town, sid) || !obj(s.town[sid])) s.town[sid] = {};
    return s.town[sid];
  }

  // ---------- 蓋了什麼 ----------
  const built = (s, sid) => Object.keys(L.Units.of(s, sid).u).filter((id) => T.WHERE.has(id));
  // 讀完了、可是還沒看著它蓋起來的（照讀完的先後）
  function fresh(s, sid) {
    const u = L.Units.of(s, sid).u,
      b = of(s, sid).b;
    return built(s, sid)
      .filter((id) => !own(b, id))
      .sort((a, c) => (u[a].d < u[c].d ? -1 : u[a].d > u[c].d ? 1 : 0));
  }
  function settle(s, sid, ids, now = new Date()) {
    const r = store(s, sid);
    if (!obj(r.b)) r.b = {};
    if (!obj(r.w)) r.w = {};
    for (const id of ids) {
      if (!T.WHERE.has(id)) continue;
      r.b[id] = dayKey(now);
      if (!own(r.w, id)) r.w[id] = [0, plus(now, GAP[0]), 0, ""];
    }
  }
  const told = (s, sid) => void (store(s, sid).i = 1);
  const met = (s, sid, n) => void (store(s, sid).f = Math.max(0, Math.min(3000, n)));
  // 想睡覺的：到了再考的日子
  function sleepy(s, sid, now = new Date()) {
    const r = of(s, sid),
      today = dayKey(now),
      have = new Set(built(s, sid));
    return Object.keys(r.w).filter((id) => have.has(id) && r.w[id][1] <= today);
  }
  const flowers = (s, sid, id) => {
    const w = of(s, sid).w[id];
    return w ? w[2] : 0;
  };
  // 每一區蓋了幾樣
  const progress = (s, sid) => {
    const have = new Set(built(s, sid));
    return T.PLACES.filter((p) => p.g).map((p) => ({ id: p.id, g: p.g, n: Object.keys(p.items).length, done: Object.keys(p.items).filter((id) => have.has(id)).length }));
  };
  // 說說接著想蓋的：這個年級的功課表今天那一格，或這個年級還沒讀的第一個
  function wish(s, sid, grade, now = new Date()) {
    const n = int(grade, 1, 6) ? grade : 1;
    const u = L.Units.next(s, sid, n, now);
    return u && T.WHERE.has(u.id) ? u.id : null;
  }

  // ---------- 考一題舊的 ----------
  // 先考以前答錯過、今天該再考的；沒有就照答對過幾次輪流（只考他在教室裡看過的題目）。選項打散
  function ask(s, sid, id, now = new Date(), rnd = Math.random) {
    const u = L.Units.get(id);
    if (!u) return null;
    const q = L.Units.of(s, sid).q,
      due = new Set(L.Units.due(s, sid, now));
    const bank = L.Units.bank(u),
      met = Math.min(bank.length, Math.max(1, L.Units.roundsOf(s, sid, id)) * L.Units.ROUND);
    const mine = bank.map((_, k) => k).filter((k) => own(q, `${id}#${k}`));
    const now1 = mine.find((k) => due.has(`${id}#${k}`));
    const w = of(s, sid).w[id];
    const k = now1 !== undefined ? now1 : ((w ? w[2] + w[0] : 0) + new Date(now).getDate()) % met;
    const [text, options, why] = bank[k];
    const opts = options.map((x, i) => ({ text: x, ok: i === 0 }));
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return { id, k, key: `${id}#${k}`, text, opts, why };
  }
  // first：第一次就答對。答錯的題目放回國小教室的「再考一次」；答對了就醒來
  function answer(s, sid, id, k, first, now = new Date()) {
    const r = store(s, sid);
    if (!obj(r.w)) r.w = {};
    const today = dayKey(now);
    let [lv, due, n, last] = own(r.w, id) ? r.w[id] : [0, today, 0, ""];
    const slept = due <= today;
    const key = `${id}#${k}`;
    if (first) {
      if (slept) {
        due = plus(now, GAP[Math.min(GAP.length - 1, lv + 1)]);
        lv = Math.min(GAP.length - 1, lv + 1);
      }
      if (L.Units.due(s, sid, now).includes(key)) L.Units.review(s, sid, key, true, now);
    } else {
      lv = Math.max(0, lv - 1);
      due = plus(now, 1);
      const un = L.Units.of(s, sid);
      if (un.q) {
        if (!obj(s.units)) s.units = {};
        if (obj(s.units[sid])) {
          if (!obj(s.units[sid].q)) s.units[sid].q = {};
          s.units[sid].q[key] = [0, today];
        }
      }
    }
    // 一天一樣東西最多開一朵花
    const bloom = first && last !== today && n < FLOWERS;
    if (bloom) n++;
    r.w[id] = [lv, due, n, first ? today : last];
    return { woke: slept && first, bloom, flowers: n, next: due };
  }

  // ---------- 廣場：國小教室以外的紀錄也都算 ----------
  function extras(s, sid) {
    const out = { books: [], words: [], days: 0, flowers: 0, chars: [], cars: [], kites: [], friends: [] };
    if (!s || !sid) return out;
    const map = (s.progress && s.progress[sid]) || {};
    for (const c of s.courses || []) {
      const p = map[c.id];
      if (!p || !Array.isArray(p.completed)) continue;
      for (const k of p.completed) {
        const ch = c.document.chunks.find((x) => x.id === k);
        if (ch) out.books.push({ title: ch.title, course: c.document.course.title, cid: c.id });
      }
    }
    // 讀完的立體故事書也放進書塔
    if (L.Stories) for (const id of L.Stories.done(s, sid)) out.books.push({ title: L.Stories.get(id).t, story: id });
    // 單字：答對過的字一個一片葉子，熟練的字會結果子
    const seen = new Map();
    const put = (k, r, e) => {
      if (!r || !(r.right > 0 || r.box > 0) || !e) return;
      const old = seen.get(k);
      if (old) old.ripe = old.ripe || r.box >= L.Vocab.MASTERED;
      else seen.set(k, { word: e.word, zh: e.zh || "", ripe: r.box >= L.Vocab.MASTERED });
    };
    if (L.Vocab && s.vocab) {
      const idx = L.Vocab.bankIndex(s),
        rec = L.Vocab.records(s, sid);
      for (const k of Object.keys(rec)) if (idx.has(k)) put(k, rec[k], idx.get(k).entry);
    }
    if (L.Daily && L.Daily.learner(s, sid)) {
      const ln = L.Daily.learner(s, sid),
        idx = L.Daily.index(s),
        days = Object.values(ln.days || {}).filter((d) => d && Array.isArray(d.sets));
      out.flowers = days.filter((d) => d.sets.some((x) => x.done)).length;
      // 每日新字：做完那一組，那幾個字就算學過
      for (const d of days) for (const set of d.sets) if (set.done) for (const w of set.words) if (idx.has(w.k)) put(w.k, { right: 1, box: (ln.review[w.k] || {}).box || 0 }, idx.get(w.k).entry);
    }
    out.words = [...seen.values()];
    out.days = s.activity && Array.isArray(s.activity[sid]) ? s.activity[sid].length : 0;
    if (L.Write) {
      const c = L.Write.of(s, sid).c;
      out.chars = Object.keys(c).filter((x) => c[x][0] >= 1);
    }
    const m = s.mathlab && s.mathlab[sid] && s.mathlab[sid].best;
    if (m && L.MathLab) out.cars = Object.keys(m).map((id) => L.MathLab.unitInfo(id));
    const b = s.brain && s.brain[sid] && s.brain[sid].stars;
    if (b && L.Brain) out.kites = [...new Set(Object.keys(b).filter((k) => b[k] > 0).map((k) => k.replace(/-\d+$/, "")))].filter((x) => L.Brain.TYPE[x]).map((x) => ({ id: x, name: L.Brain.TYPE[x].name }));
    if (L.Tots) {
      const w = L.Tots.of(s, sid).w;
      out.friends = Object.keys(w).filter((id) => w[id][0] >= 1 && L.Tots.word(id)).map((id) => L.Tots.word(id));
    }
    return out;
  }

  // ---------- 天空 ----------
  // 月相：以 2000-01-06 18:14 UTC 的朔起算，朔望月 29.530589 天。0 朔、0.25 上弦、0.5 望、0.75 下弦
  const moon = (now) => {
    const k = ((now.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530589) % 1;
    return k < 0 ? k + 1 : k;
  };
  // 天亮、天黑照孩子住的縣市今天的日出日落（js/weather.js）；沒有載入的時候照時鐘
  const sky = (now) => {
    if (L.Weather) return L.Weather.phase(now);
    const h = now.getHours() + now.getMinutes() / 60;
    return h < 5.5 || h >= 18.25 ? "night" : h < 7 ? "dawn" : h < 16.75 ? "day" : "dusk";
  };

  // ---------- 檢查（讀回備份時） ----------
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：小鎮" + m);
    };
    const isId = (x) => /^[a-z0-9][a-z0-9-]{0,39}$/.test(x);
    if (!obj(v)) bad("格式");
    for (const [sid, r] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!obj(r)) bad("格式");
      for (const k of Object.keys(r)) if (!["i", "b", "w", "f"].includes(k)) bad("格式");
      if (r.i !== undefined && r.i !== 1) bad("格式");
      if (r.f !== undefined && !int(r.f, 0, 3000)) bad("搬進來的字");
      if (r.b !== undefined) {
        if (!obj(r.b) || Object.keys(r.b).length > 400) bad("蓋好的東西");
        for (const [id, d] of Object.entries(r.b)) if (!isId(id) || !isDay(d)) bad("蓋好的東西");
      }
      if (r.w !== undefined) {
        if (!obj(r.w) || Object.keys(r.w).length > 400) bad("再考的日子");
        for (const [id, x] of Object.entries(r.w))
          if (!isId(id) || !Array.isArray(x) || x.length !== 4 || !int(x[0], 0, GAP.length - 1) || !isDay(x[1]) || !int(x[2], 0, FLOWERS) || !(x[3] === "" || isDay(x[3]))) bad("再考的日子");
      }
    }
    return v;
  }
  L.Town = { GAP, FLOWERS, of, built, fresh, settle, told, met, sleepy, flowers, progress, wish, ask, answer, extras, moon, sky, validateStore, dayKey };
})(typeof window !== "undefined" ? window : globalThis);
