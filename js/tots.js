(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 大圖版（2026-12-23）：還不識字的孩子自己打得開、玩得下去的版本。四張大圖：聽、寫、想、看，全部用聲音和圖帶著走。
  // 家長替每個孩子打開或關掉（頁首的名字選單、家長專區）。內容在 js/tots-data.js，畫面在 js/tots-ui.js。
  // 紀錄：state.tots[孩子] = {
  //   on: true,                                    （可有可無）這個孩子用大圖版
  //   w: { "animals/cat": [級, 下次, 對, 錯, 第一次] }   聽過的英文字。級 0–5；隔 1、3、7、14、30 天再聽一次
  //   t: { "hear/animals": [玩過幾次, 最好幾顆星, 最近一次] }
  //   log: [{ d: 日期, a: [聽, 寫, 想, 看 各做完幾次], r: 答對, t: 題數, s: 秒 }]   最近 120 天
  // }
  const GAP = [1, 1, 3, 7, 14, 30];
  const LOG_DAYS = 120;
  const FRESH = 4; // 一次最多認識幾個新字
  const REST_SEC = 15 * 60; // 一天玩到這麼久，說說會想睡覺（提醒休息）
  const AREAS = ["hear", "write", "think", "see"];
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const plus = (now, n) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
  const isDay = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v + "T00:00:00"));
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  const shuffle = (list, rnd = Math.random) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const k = Math.floor(rnd() * (i + 1));
      [a[i], a[k]] = [a[k], a[i]];
    }
    return a;
  };
  const pickOne = (list, rnd = Math.random) => list[Math.floor(rnd() * list.length)];

  // ---------- 單字 ----------
  const D = L.TotsData;
  const SETS = new Map(
    D.WORDS.map(([id, en, zh, pic, words]) => [id, { id, en, zh, pic, words: words.map(([w, z, p, ask]) => ({ id: `${id}/${w}`, set: id, en: w, zh: z, pic: p, ask: ask || "" })) }]),
  );
  const BY_ID = new Map([...SETS.values()].flatMap((s) => s.words.map((w) => [w.id, w])));
  const an = (w) => (/^[aeiou]/i.test(w) ? "an " : "a ") + w;
  const thing = (w) => (w.ask === "u" || w.ask === "n" ? w.en : w.ask === "the" ? "the " + w.en : an(w.en));
  // 問法：換著問，孩子才不會只記一種說法
  function question(w, n = 0) {
    if (w.ask === "n") return [`Where is ${w.en}?`, `Can you find ${w.en}?`][n % 2];
    if (w.ask === "s") return [`Where are the ${w.en}?`, `Can you find the ${w.en}?`, `Show me the ${w.en}.`][n % 3];
    if (w.ask.startsWith("ing:")) return `Who is ${w.ask.slice(4)}?`;
    if (w.ask === "adj") return `Who is ${w.en}?`;
    if (w.ask === "bare") return [`Touch ${w.en}.`, `Where is ${w.en}?`, `Show me ${w.en}.`][n % 3];
    return [`Where is the ${w.en}?`, `Touch the ${w.en}.`, `Can you find the ${w.en}?`, `Show me the ${w.en}.`][n % 4];
  }
  // 點錯的時候，說出他點的是什麼
  function named(w) {
    if (w.ask === "s") return `Those are ${w.en}.`;
    if (w.ask.startsWith("ing:")) return `This one is ${w.ask.slice(4)}.`;
    if (w.ask === "adj" || w.ask === "bare") return `This one is ${w.en}.`;
    return `That's ${thing(w)}.`;
  }
  // 認識新字時念的：一個字，再放進一句話
  function meet(w) {
    if (w.ask === "s") return [w.en, `These are ${w.en}.`];
    if (w.ask.startsWith("ing:")) return [w.en, `I can ${w.ask === "ing:riding a bike" ? "ride a bike" : w.en}.`];
    if (w.ask === "adj") return [w.en, `I am ${w.en}.`];
    if (w.ask === "bare") return [w.en, w.en];
    return [w.en, `It's ${thing(w)}.`];
  }

  // ---------- 紀錄 ----------
  const EMPTY = Object.freeze({ on: false, w: {}, t: {}, log: [] });
  const of = (s, sid) => {
    const r = s && obj(s.tots) && obj(s.tots[sid]) ? s.tots[sid] : null;
    return r ? { on: r.on === true, w: r.w || {}, t: r.t || {}, log: r.log || [] } : EMPTY;
  };
  const isOn = (s, sid) => of(s, sid).on;
  function ensure(s, sid) {
    if (!s.students.some((x) => x.id === sid)) throw Error("找不到這位學生");
    if (!obj(s.tots)) s.tots = {};
    if (!obj(s.tots[sid])) s.tots[sid] = {};
    return s.tots[sid];
  }
  function setOn(s, sid, v) {
    const r = ensure(s, sid);
    if (v) r.on = true;
    else delete r.on;
    return isOn(s, sid);
  }
  function addLog(r, area, right, total, sec, now) {
    const d = dayKey(now);
    if (!Array.isArray(r.log)) r.log = [];
    let e = r.log.find((x) => x.d === d);
    if (!e) {
      e = { d, a: [0, 0, 0, 0], r: 0, t: 0, s: 0 };
      r.log.push(e);
      r.log.sort((a, b) => (a.d < b.d ? -1 : 1));
      if (r.log.length > LOG_DAYS) r.log.splice(0, r.log.length - LOG_DAYS);
    }
    e.a[AREAS.indexOf(area)] = Math.min(999, e.a[AREAS.indexOf(area)] + 1);
    e.r = Math.min(9999, e.r + right);
    e.t = Math.min(9999, e.t + total);
    e.s = Math.min(86400, e.s + Math.max(0, Math.round(sec)));
  }
  const starsOf = (right, total) => (total < 1 ? 3 : right / total >= 0.85 ? 3 : right / total >= 0.5 ? 2 : 1);
  // 做完一次：id 是 "hear/animals"、"write/line-bee"、"think/pairs"、"see/l1-seed"
  // star：動腦遊戲自己算的星星（沒給就照答對幾題算）
  function finish(s, sid, id, { right = 0, total = 0, sec = 0, star = 0 } = {}, now = new Date()) {
    const area = id.split("/")[0];
    if (!AREAS.includes(area)) throw Error("沒有這一區");
    const r = ensure(s, sid);
    if (!obj(r.t)) r.t = {};
    const old = r.t[id] || [0, 0, ""];
    const stars = star ? Math.max(1, Math.min(3, star)) : starsOf(right, total);
    r.t[id] = [Math.min(9999, old[0] + 1), Math.max(old[1], stars), dayKey(now)];
    addLog(r, area, right, total, Math.min(sec, 1800), now);
    return { stars, first: old[0] === 0, times: r.t[id][0] };
  }
  // 同一次練習也算走完英文路上的一站（js/tots-weeks.js）：只記玩過，不再算一次題數和時間
  function mark(s, sid, id, stars = 3, now = new Date()) {
    const r = ensure(s, sid);
    if (!obj(r.t)) r.t = {};
    const old = r.t[id] || [0, 0, ""];
    r.t[id] = [Math.min(9999, old[0] + 1), Math.max(old[1], Math.max(1, Math.min(3, stars))), dayKey(now)];
    return r.t[id];
  }
  // 聽完一輪：每個字算一次。ok 是最後一次問的時候，第一下就點對
  function heard(s, sid, list, now = new Date()) {
    const r = ensure(s, sid);
    if (!obj(r.w)) r.w = {};
    const today = dayKey(now);
    let fresh = 0;
    for (const { id, ok } of list) {
      if (!BY_ID.has(id)) continue;
      const old = r.w[id];
      if (!old) {
        fresh++;
        r.w[id] = [ok ? 1 : 0, plus(now, 1), ok ? 1 : 0, ok ? 0 : 1, today];
        continue;
      }
      let [lv, due] = old;
      if (ok) {
        // 還沒到再聽的日子就先不升級，不然一天之內就「很熟」了
        if (due <= today || lv === 0) {
          lv = Math.min(5, lv + 1);
          due = plus(now, GAP[lv]);
        }
      } else {
        lv = Math.max(0, lv - 1);
        due = plus(now, 1);
      }
      r.w[id] = [lv, due, Math.min(9999, old[2] + (ok ? 1 : 0)), Math.min(9999, old[3] + (ok ? 0 : 1)), old[4]];
    }
    return fresh;
  }
  const dueWords = (s, sid, now = new Date()) => {
    const w = of(s, sid).w,
      today = dayKey(now);
    return Object.keys(w)
      .filter((id) => BY_ID.has(id) && w[id][1] <= today)
      .sort((a, b) => w[a][0] - w[b][0] || (w[a][1] < w[b][1] ? -1 : 1))
      .map((id) => BY_ID.get(id));
  };
  function setInfo(s, sid, id) {
    const set = SETS.get(id),
      w = of(s, sid).w;
    return { n: set.words.length, met: set.words.filter((x) => w[x.id]).length, known: set.words.filter((x) => w[x.id] && w[x.id][0] >= 2).length };
  }

  // ---------- 出題：單字 ----------
  // 新字先認識，再問兩次（先兩張圖選一張，再三張）；聽過的字圖越來越多張。id 是一組的代號，或 "again"（到了該再聽的日子的字）
  function round(s, sid, id, now = new Date(), rnd = Math.random) {
    const w = of(s, sid).w;
    let fresh = [],
      old = [],
      pool;
    if (id === "again") {
      old = dueWords(s, sid, now).slice(0, 8);
      pool = [...BY_ID.values()].filter((x) => w[x.id]);
    } else {
      const set = SETS.get(id);
      fresh = set.words.filter((x) => !w[x.id]).slice(0, FRESH);
      const met = set.words.filter((x) => w[x.id]);
      old = shuffle(met, rnd).sort((a, b) => w[a.id][0] - w[b.id][0]);
      old = fresh.length ? old.slice(0, Math.max(0, 10 - fresh.length * 2)).slice(0, 4) : old.slice(0, 8);
      pool = set.words;
    }
    const near = (x, n) => {
      // 選項先用已經認識的字；同一組不夠，再從別組拿
      const known = new Set([...fresh, ...old].map((y) => y.id));
      const same = pool.filter((y) => y.id !== x.id && y.set === x.set && y.pic !== x.pic && y.en !== x.en);
      const a = shuffle(same.filter((y) => known.has(y.id) || w[y.id]), rnd),
        b = shuffle(same.filter((y) => !known.has(y.id) && !w[y.id]), rnd),
        c = shuffle(SETS.get(x.set).words.filter((y) => y.id !== x.id && !same.includes(y)), rnd);
      return shuffle([x, ...[...a, ...b, ...c].slice(0, n - 1)], rnd);
    };
    const many = (x) => (w[x.id] ? [3, 3, 4, 6, 6, 6][w[x.id][0]] : 2);
    const one = shuffle(fresh, rnd).map((x) => ({ w: x, opts: near(x, 2) }));
    let two = shuffle(fresh, rnd);
    if (two.length > 1 && one.length && !old.length && two[0] === one[one.length - 1].w) two = [...two.slice(1), two[0]];
    const mid = shuffle(old, rnd).map((x) => ({ w: x, opts: near(x, many(x)) }));
    const qs = [...one, ...mid, ...two.map((x) => ({ w: x, opts: near(x, 3) }))];
    qs.forEach((q, i) => (q.say = question(q.w, i)));
    return { fresh, qs };
  }

  // ---------- 出題：兩個字、三個字 ----------
  // 四張圖只差一個地方：兩個字都聽懂才點得對。回傳 [{ say, key, opts: [{ ok, name, pic, n?, small? }] }]
  function combos(kind, n = 6, rnd = Math.random) {
    const out = [],
      used = new Set();
    let guard = 0;
    while (out.length < n && guard++ < 400) {
      let q;
      if (kind === "colour") {
        const [a, b] = shuffle(D.TINT, rnd),
          [c, e] = shuffle(D.HUES, rnd);
        const make = (h, t) => ({ name: `the ${h} ${t}`, pic: `#${t}-${h}` });
        q = { say: `Where is the ${c} ${a}?`, key: c + a, opts: [make(c, a), make(e, a), make(c, b), make(e, b)] };
      } else if (kind === "many") {
        const [a, b] = shuffle(D.COUNT, rnd),
          [x, y] = shuffle([1, 2, 3, 4, 5, 6], rnd);
        const text = (k, t) => `${D.NUM[k]} ${k === 1 ? t[0] : t[1]}`;
        const make = (k, t) => ({ name: text(k, t), pic: t[2], n: k });
        q = { say: `Show me ${text(x, a)}.`, key: x + a[0], opts: [make(x, a), make(y, a), make(x, b), make(y, b)] };
      } else if (kind === "size") {
        const [a, b] = shuffle(D.COUNT.filter((t) => t[0] !== "star"), rnd),
          big = rnd() < 0.5;
        const make = (v, t) => ({ name: `the ${v ? "big" : "small"} ${t[0]}`, pic: t[2], small: !v });
        q = { say: `Where is the ${big ? "big" : "small"} ${a[0]}?`, key: big + a[0], opts: [make(big, a), make(!big, a), make(big, b), make(!big, b)] };
      } else {
        const [a, b] = shuffle(D.TINT, rnd),
          [c, e] = shuffle(D.HUES, rnd),
          big = rnd() < 0.5;
        const make = (v, h, t) => ({ name: `the ${v ? "big" : "small"} ${h} ${t}`, pic: `#${t}-${h}`, small: !v });
        q = { say: `Where is the ${big ? "big" : "small"} ${c} ${a}?`, key: big + c + a, opts: [make(big, c, a), make(!big, c, a), make(big, e, a), make(big, c, b)] };
      }
      if (used.has(q.key)) continue;
      used.add(q.key);
      q.opts[0].ok = true;
      q.opts = shuffle(q.opts, rnd);
      out.push(q);
    }
    return out;
  }

  // ---------- 出題：一句話，動手做 ----------
  // 六樣東西、四個地方；每一句換一樣東西，地方輪流
  function doRound(id, n = 6, rnd = Math.random) {
    const sc = D.DO.find((x) => x.id === id);
    const things = shuffle(sc.things, rnd).slice(0, n);
    const places = [...shuffle(sc.places, rnd), ...shuffle(sc.places, rnd)];
    return { scene: sc, things, orders: things.map((t, i) => ({ thing: t[0], place: places[i][0], say: `Put the ${t[0]} ${places[i][0]}.` })) };
  }

  // ---------- 想：哪個不一樣 ----------
  // 三張同一類、一張別類。類別挑過：不會有「也算」的（例如水果和吃的不放在一起）
  const KINDS = {
    animals: ["動物", ["animals", "zoo", "bugs", "sea"]],
    fruit: ["水果", ["fruit"]],
    veg: ["蔬菜", ["veg"]],
    vehicles: ["交通工具", ["vehicles"]],
    clothes: ["穿戴的東西", ["clothes"]],
    school: ["上學用的東西", ["school"]],
  };
  const NOT_CLEAR = new Set(["vehicles/rocket", "school/bag", "school/bell", "school/computer", "bugs/mouse", "sea/shell"]);
  function odd(n = 6, rnd = Math.random) {
    const out = [],
      used = new Set();
    let guard = 0;
    while (out.length < n && guard++ < 300) {
      const [a, b] = shuffle(Object.keys(KINDS), rnd);
      if ([a, b].sort().join() === "fruit,veg") continue; // 番茄、小黃瓜算水果還是蔬菜，大人也會吵架
      const pool = (k) => KINDS[k][1].flatMap((x) => SETS.get(x).words).filter((x) => !NOT_CLEAR.has(x.id));
      const three = shuffle(pool(a), rnd).slice(0, 3),
        one = pickOne(pool(b), rnd);
      const key = one.id;
      if (used.has(key) || (out.length && out[out.length - 1].kind === a)) continue;
      used.add(key);
      out.push({ kind: a, opts: shuffle([...three.map((w) => ({ w })), { w: one, ok: true }], rnd), say: `${three.map((w) => w.zh).join("、")}，都是${KINDS[a][0]}。${one.zh}不是。` });
    }
    return out;
  }
  // 翻牌：玩過越多次，牌越多
  const PAIRS = [3, 4, 5, 6, 6, 8, 8, 10];
  function pairs(times = 0, rnd = Math.random) {
    const n = PAIRS[Math.min(PAIRS.length - 1, times)];
    const seen = new Set();
    const words = shuffle([...BY_ID.values()].filter((w) => !/^[@#]/.test(w.pic)), rnd).filter((w) => !seen.has(w.pic) && seen.add(w.pic)).slice(0, n);
    return shuffle(words.flatMap((w) => [w, w]), rnd);
  }

  // ---------- 摘要（家長看的、小鎮用的） ----------
  const todaySec = (s, sid, now = new Date()) => (of(s, sid).log.find((x) => x.d === dayKey(now)) || { s: 0 }).s;
  function week(s, sid, now = new Date()) {
    const r = of(s, sid),
      from = plus(now, -6),
      to = dayKey(now);
    const days = r.log.filter((x) => x.d >= from && x.d <= to);
    const words = Object.entries(r.w).filter(([id]) => BY_ID.has(id));
    return {
      days: days.length,
      areas: AREAS.map((_, i) => days.reduce((n, x) => n + x.a[i], 0)),
      right: days.reduce((n, x) => n + x.r, 0),
      total: days.reduce((n, x) => n + x.t, 0),
      minutes: Math.round(days.reduce((n, x) => n + x.s, 0) / 60),
      fresh: words.filter(([, v]) => v[4] >= from && v[4] <= to).length,
      met: words.length,
      known: words.filter(([, v]) => v[0] >= 2).length,
      hard: words.filter(([, v]) => v[3] >= 2 && v[0] <= 1).sort((a, b) => b[1][3] - a[1][3]).slice(0, 6).map(([id]) => BY_ID.get(id)),
    };
  }

  // ---------- 檢查（讀回備份時） ----------
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：大圖版" + m);
    };
    if (!obj(v)) bad("格式");
    for (const [sid, r] of Object.entries(v)) {
      if (!students.has(sid) || !obj(r)) bad("參照學生不存在");
      for (const k of Object.keys(r)) if (!["on", "w", "t", "log"].includes(k)) bad("欄位");
      if (r.on !== undefined && r.on !== true) bad("開關");
      if (r.w !== undefined) {
        if (!obj(r.w) || Object.keys(r.w).length > 3000) bad("單字");
        for (const [id, x] of Object.entries(r.w))
          if (!/^[a-z]{2,12}\/[A-Za-z -]{1,24}$/.test(id) || !Array.isArray(x) || x.length !== 5 || !int(x[0], 0, 5) || !isDay(x[1]) || !int(x[2], 0, 9999) || !int(x[3], 0, 9999) || !isDay(x[4])) bad("單字");
      }
      if (r.t !== undefined) {
        if (!obj(r.t) || Object.keys(r.t).length > 1000) bad("玩過的");
        for (const [id, x] of Object.entries(r.t))
          if (!/^(?:hear|write|think|see)\/.{1,40}$/.test(id) || !Array.isArray(x) || x.length !== 3 || !int(x[0], 1, 9999) || !int(x[1], 1, 3) || !isDay(x[2])) bad("玩過的");
      }
      if (r.log !== undefined) {
        if (!Array.isArray(r.log) || r.log.length > LOG_DAYS) bad("每天的紀錄");
        for (const x of r.log)
          if (!obj(x) || Object.keys(x).length !== 5 || !isDay(x.d) || !Array.isArray(x.a) || x.a.length !== 4 || !x.a.every((n) => int(n, 0, 999)) || !int(x.r, 0, 9999) || !int(x.t, 0, 9999) || !int(x.s, 0, 86400)) bad("每天的紀錄");
      }
    }
    return v;
  }

  L.Tots = {
    AREAS, SETS, GAP, REST_SEC, KINDS, word: (id) => BY_ID.get(id) || null, words: () => [...BY_ID.values()],
    of, isOn, setOn, finish, mark, heard, dueWords, setInfo, starsOf, round, question, named, meet, combos, doRound, odd, pairs, todaySec, week, validateStore, dayKey, shuffle,
  };
})(typeof window !== "undefined" ? window : globalThis);
