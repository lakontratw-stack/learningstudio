(function (g) {
  "use strict";
  // 把兩台裝置的紀錄合起來（2026-12-23）。同步（js/sync.js）和「把備份合進來」都用這裡。
  // 只有計算，不碰畫面、網路、瀏覽器儲存。
  //
  // 三份資料：b 是上次同步完的樣子（底），m 是這台現在的樣子，t 是雲端的樣子（另一台改過的）。
  // - 只有一邊改過：用改過的那一邊（刪掉也算改過）。
  // - 兩邊都改過：一項一項合。次數相加、日子和章兩邊都留、最好成績留最好的、同一個字用比較晚練的那一次。
  // - 沒有底（第一次同步、把備份合進來）：什麼都不刪；次數取大的那一邊（同一份備份分出去的，加起來會重複算）。
  // 一邊刪掉、另一邊又有新的紀錄：留著（寧可多留，不要弄丟）。
  //
  // 新增一種紀錄的時候：在 K 加一個同名的合併方法，STORES 會跟著有；tests/merge.test.cjs 會檢查有沒有漏掉。
  const L = (g.LS = g.LS || {});
  const U = undefined;
  const obj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  const own = (o, k) => obj(o) && Object.prototype.hasOwnProperty.call(o, k);
  const at = (o, k) => (own(o, k) ? o[k] : U);
  const arr = (x) => (Array.isArray(x) ? x : []);
  const num = (x) => (Number.isFinite(x) ? x : 0);
  const clone = (x) => (x === U ? U : JSON.parse(JSON.stringify(x)));
  // 固定寫法的 JSON（欄位照字母排）：兩台裝置存的內容一樣，算出來就一樣
  function canon(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v === U ? null : v);
    if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
    return (
      "{" +
      Object.keys(v)
        .filter((k) => v[k] !== U)
        .sort()
        .map((k) => JSON.stringify(k) + ":" + canon(v[k]))
        .join(",") +
      "}"
    );
  }
  const same = (a, b) => a === b || (a !== U && b !== U && canon(a) === canon(b));

  // ---------- 三方合併的基本動作（cx.has：有沒有底） ----------
  function pick(cx, b, m, t, leaf) {
    if (m === U && t === U) return U;
    if (m === U) return cx.has && b !== U && same(b, t) ? U : clone(t);
    if (t === U) return cx.has && b !== U && same(b, m) ? U : clone(m);
    // 兩邊改成一模一樣：還是兩次（例如兩台各練對一次），次數要各算各的，所以也交給 leaf
    if (same(m, t) && (!cx.has || same(b, m))) return clone(m);
    if (cx.has && b !== U) {
      if (same(b, m)) return clone(t);
      if (same(b, t)) return clone(m);
    }
    return leaf(cx, b, m, t);
  }
  function map3(cx, b, m, t, leaf) {
    const out = {};
    for (const k of new Set([...Object.keys(obj(t) ? t : {}), ...Object.keys(obj(m) ? m : {})])) {
      const v = pick(cx, at(b, k), at(m, k), at(t, k), leaf);
      if (v !== U) out[k] = v;
    }
    return out;
  }
  // 只會變多、變好的東西（星星、蓋好的房子）：不看底，兩邊取好的
  const keep3 = (m, t, best) => map3({ has: false }, U, m, t, (_, __, x, y) => clone(best(x, y)));
  // 有編號的清單：照編號對。先照東西比較多的那一邊的順序（一樣多就照雲端），另一邊多出來的接在後面
  function list3(cx, b, m, t, id, leaf) {
    const B = new Map(arr(b).map((x) => [id(x), x])),
      M = new Map(arr(m).map((x) => [id(x), x])),
      T = new Map(arr(t).map((x) => [id(x), x]));
    const out = [];
    for (const k of new Set(M.size > T.size ? [...M.keys(), ...T.keys()] : [...T.keys(), ...M.keys()])) {
      const v = pick(cx, B.get(k), M.get(k), T.get(k), leaf);
      if (v !== U) out.push(v);
    }
    return out;
  }
  // 沒有編號的清單（日子、章、遊戲種類）：兩邊都留；有一邊拿掉過的就拿掉
  function set3(cx, b, m, t) {
    const B = new Set(arr(b)),
      M = new Set(arr(m)),
      T = new Set(arr(t));
    return [...new Set([...T, ...M])].filter((x) => (M.has(x) && T.has(x)) || !(cx.has && B.has(x)));
  }
  // 次數：兩邊各多了幾次都算進去
  const count3 = (cx, b, m, t, cap = 1e9) => Math.min(cap, cx.has ? Math.max(0, num(m) + num(t) - num(b)) : Math.max(num(m), num(t)));
  // 設定（年級、程度、名字）：誰改過用誰的；兩邊都改了，用手上這一台的。沒有底的時候用 t 的（雲端是大家已經在用的）
  function field(cx, b, m, t, both) {
    if (same(m, t)) return clone(m);
    if (cx.has && same(b, m)) return clone(t);
    if (cx.has && same(b, t)) return clone(m);
    if (m === U) return clone(t);
    if (t === U) return clone(m);
    return both ? both(m, t) : clone(cx.has ? m : t);
  }
  const put = (o, k, v) => {
    if (v !== U) o[k] = v;
    return o;
  };
  const sorted = (o, max = 0) => {
    const list = Object.entries(o).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    return Object.fromEntries(max && list.length > max ? list.slice(-max) : list);
  };
  const byDay = (a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  const later = (a, b) => (a === U || a === "" ? b : b === U || b === "" ? a : a > b ? a : b);
  const earlier = (a, b) => (a === U || a === "" ? b : b === U || b === "" ? a : a < b ? a : b);
  const time = (x) => {
    const n = Date.parse(x);
    return Number.isFinite(n) ? n : 0;
  };
  // 兩段字都改過：一段包含另一段就留長的，不然兩段都留
  const texts = (max) => (m, t) => {
    const a = String(m || ""),
      b = String(t || "");
    if (a.includes(b)) return a;
    if (b.includes(a)) return b;
    const both = `${b}\n\n${a}`;
    return Array.from(both).length <= max ? both : a.length >= b.length ? a : b;
  };
  // 一天一筆、沒有編號的成績（例如小挑戰）：同樣的成績出現幾次就算幾次
  function bag3(cx, b, m, t, max) {
    const tally = (list) => {
      const map = new Map();
      for (const x of arr(list)) {
        const k = canon(x);
        map.set(k, (map.get(k) || 0) + 1);
      }
      return map;
    };
    const B = tally(b),
      M = tally(m),
      T = tally(t);
    const want = new Map([...new Set([...T.keys(), ...M.keys()])].map((x) => [x, count3(cx, B.get(x), M.get(x), T.get(x))]));
    // 合起來和其中一邊一樣：照那一邊的順序
    for (const [map, list] of [[M, m], [T, t]]) if ([...want].every(([x, n]) => n === (map.get(x) || 0))) return clone(arr(list));
    const out = [];
    for (const x of [...arr(t), ...arr(m)]) {
      const k = canon(x);
      if (want.get(k) > 0) {
        out.push(clone(x));
        want.set(k, want.get(k) - 1);
      }
    }
    for (const [x, n] of want) for (let i = 0; i < n; i++) out.push(JSON.parse(x));
    return out.sort(byDay).slice(-max);
  }

  // ---------- 每個孩子的每一種紀錄 ----------
  const K = {};
  // 學習的日子
  K.activity = (cx, b, m, t) => set3(cx, b, m, t).sort().slice(-400);

  // 一個字的練習（單字本、每日新字的複習）：熟練度和下次複習的日子用比較晚練的那一次，答對答錯的次數加起來
  function word(cx, b, m, t) {
    const [last, first] = time(m.last) > time(t.last) ? [m, t] : [t, m]; // 同一刻的用雲端的：再合一次也不會變
    const right = count3(cx, at(b, "right"), m.right, t.right),
      wrong = count3(cx, at(b, "wrong"), m.wrong, t.wrong);
    const out = { ...clone(last), right, wrong, seen: right + wrong };
    // 第一次合起來：晚的那一台可能才剛開始用，不要讓它把練熟的字變回生字
    if (!cx.has && last.lastResult && first.box > last.box) {
      out.box = first.box;
      out.due = first.due;
    }
    const miss = later(at(m, "lastWrong"), at(t, "lastWrong"));
    if (miss !== U) out.lastWrong = miss;
    return out;
  }
  K.vocab = (cx, b, m, t) => map3(cx, b, m, t, word);

  // 每日新字
  const SET_SIZE = 5;
  function sentence(cx, b, m, t) {
    if (m.text === t.text) {
      const fb = time(at(m.fb, "at")) > time(at(t.fb, "at")) ? m : t;
      return { ...clone(m.fb ? t : m), ...clone(fb) };
    }
    return clone(time(m.at) > time(t.at) ? m : t);
  }
  // 同一天、兩台都有：一樣的那一組合成一組；不一樣的，做完的都留著，還沒做完的併成一組（造過句的字優先）
  function daySets(cx, b, m, t, said) {
    const base = new Map(arr(at(b, "sets")).flatMap((x) => x.words).map((w) => [w.k, w]));
    const mark = (set) => set.words.map((w) => w.k).sort().join("\n");
    const rest = m.sets.slice();
    const all = [];
    for (const x of t.sets) {
      const i = rest.findIndex((y) => mark(y) === mark(x));
      if (i < 0) {
        all.push(clone(x));
        continue;
      }
      const [y] = rest.splice(i, 1);
      all.push({
        words: x.words.map((w) => {
          const mine = y.words.find((v) => v.k === w.k);
          const adv = field(cx, at(base.get(w.k), "adv"), mine.adv, w.adv);
          const out = { k: w.k, d: w.d };
          if (adv) out.adv = true;
          return out;
        }),
        done: x.done && y.done ? earlier(x.done, y.done) : x.done || y.done || null,
      });
    }
    all.push(...rest.map(clone));
    const taken = new Set();
    const fresh = (words) => words.filter((w) => !taken.has(w.k) && taken.add(w.k));
    const sets = [];
    for (const x of all.filter((s) => s.done).sort((p, q) => time(p.done) - time(q.done))) {
      const words = fresh(x.words);
      if (words.length) sets.push({ words, done: x.done });
    }
    // 還沒做完的（已經在做完的組裡的字不算）：造過句的字多的那一組在前面，一樣多就用雲端的
    const wrote = (x) => x.words.filter((w) => said.has(w.k)).length;
    const opens = all
      .filter((x) => !x.done)
      .map((x) => ({ words: x.words.filter((w) => !taken.has(w.k)) }))
      .filter((x) => x.words.length)
      .sort((x, y) => wrote(y) - wrote(x));
    // 第一組整組留著；其他組只留造過句的字（只是排好、還沒寫的不用留）
    const lead = opens.length ? fresh(opens[0].words) : [];
    const open = lead.concat(fresh(opens.slice(1).flatMap((x) => x.words)).filter((w) => said.has(w.k)));
    if (open.length) {
      const used = open.filter((w) => said.has(w.k));
      // 放得下就照原來的順序；放不下的時候，造過句的字先留
      const words = open.length <= SET_SIZE ? open : used.concat(open.filter((w) => !said.has(w.k))).slice(0, Math.max(SET_SIZE, used.length));
      for (let i = 0; i < words.length; i += SET_SIZE) {
        const part = words.slice(i, i + SET_SIZE);
        // 後面還有一組的時候，這一組的字都造過句了，就算做完
        const full = i + SET_SIZE < words.length;
        sets.push({ words: part, done: full ? part.map((w) => said.get(w.k)).sort().pop() : null });
      }
    }
    // 照做完的時間排，還沒做完的在最後
    const at0 = (x) => (x.done ? time(x.done) : Infinity);
    sets.sort((x, y) => (at0(x) === at0(y) ? 0 : at0(x) - at0(y)));
    return (sets.length ? sets : clone(t.sets)).slice(0, 10);
  }
  K.daily = (cx, b, m, t) => {
    const out = {
      createdAt: earlier(m.createdAt, t.createdAt),
      level: field(cx, at(b, "level"), m.level, t.level),
      domains: field(cx, at(b, "domains"), m.domains, t.domains, (x, y) => [...new Set([...y, ...x])].slice(0, 30)),
    };
    out.sentences = list3(cx, at(b, "sentences"), m.sentences, t.sentences, (x) => x.id, sentence)
      .sort((x, y) => time(x.at) - time(y.at) || (x.id < y.id ? -1 : 1))
      .slice(-1500);
    const said = new Map(); // 哪一天的哪個字造過句、什麼時候
    for (const x of out.sentences) if (x.kind === "word") said.set(x.day + "|" + x.k[0], x.at);
    out.seen = map3(cx, at(b, "seen"), m.seen, t.seen, (_, __, x, y) => clone(x.known && !y.known ? y : !x.known && y.known ? x : x.day <= y.day ? x : y));
    out.review = map3(cx, at(b, "review"), m.review, t.review, word);
    const days = {};
    for (const day of new Set([...Object.keys(t.days), ...Object.keys(m.days)])) {
      const v = pick(cx, at(at(b, "days"), day), at(m.days, day), at(t.days, day), (c, x, y, z) => {
        const mine = new Map(Array.from(said).filter(([k]) => k.startsWith(day + "|")).map(([k, when]) => [k.slice(day.length + 1), when]));
        const rec = { sets: daySets(c, x, y, z, mine) };
        put(rec, "note", field(c, at(x, "note"), y.note, z.note, (p, q) => (p.length >= q.length ? p : q)));
        // 併起來才算做完的那一組：和自己按完成一樣，字要進「學過的字」和複習
        for (const set of rec.sets)
          if (set.done)
            for (const w of set.words) {
              if (!own(out.seen, w.k)) out.seen[w.k] = { d: w.d, day };
              if (!own(out.review, w.k)) out.review[w.k] = { box: 0, seen: 0, right: 0, wrong: 0, due: set.done, last: set.done, lastResult: true };
            }
        return rec;
      });
      if (v !== U) days[day] = v;
    }
    out.days = sorted(days, 400);
    return out;
  };

  // 我念念看
  K.speak = (cx, b, m, t) => ({
    days: sorted(
      map3(cx, at(b, "days"), at(m, "days"), at(t, "days"), (c, x, y, z) => ({
        n: count3(c, at(x, "n"), y.n, z.n, 1e5),
        rated: count3(c, at(x, "rated"), y.rated, z.rated, 1e5),
        stars: count3(c, at(x, "stars"), y.stars, z.stars),
      })),
      400,
    ),
    words: Object.fromEntries(
      Object.entries(
        map3(cx, at(b, "words"), at(m, "words"), at(t, "words"), (c, x, y, z) => ({
          ...clone(time(y.at) > time(z.at) ? y : z),
          m: count3(c, at(x, "m"), y.m, z.m, 1e5),
        })),
      )
        .sort((p, q) => Number(q[1].ok < 2) - Number(p[1].ok < 2) || time(q[1].at) - time(p[1].at))
        .slice(0, 120),
    ),
  });

  // 段考範圍
  K.exams = (cx, b, m, t) => {
    const list = list3(cx, b, m, t, (x) => x.id, (c, x, y, z) => {
      const out = clone(time(y.updatedAt || y.createdAt) >= time(z.updatedAt || z.createdAt) ? y : z);
      const read = map3(c, at(x, "read"), y.read, z.read, (d, p, q, r) => map3(d, p, q, r, (_, __, i, j) => earlier(i, j)));
      for (const k of Object.keys(read)) if (!Object.keys(read[k]).length) delete read[k];
      if (Object.keys(read).length) out.read = read;
      else delete out.read;
      return out;
    }).slice(0, 10);
    return list.length ? list : U;
  };

  // 集章本：章兩邊都留；獎勵的進度照合起來以後多了幾個章算（同一天同一種章，兩台都蓋也只算一個）
  const TYPES = () => (L.Stamps ? L.Stamps.TYPES : []);
  const stampCount = (days) => Object.values(obj(days) ? days : {}).reduce((n, x) => n + arr(x).length, 0);
  K.stamps = (cx, b, m, t) => {
    const out = {};
    const order = TYPES();
    const days = map3(cx, at(b, "days"), at(m, "days"), at(t, "days"), (c, x, y, z) => set3(c, x, y, z).sort((p, q) => order.indexOf(p) - order.indexOf(q)));
    for (const k of Object.keys(days)) if (!days[k].length) delete days[k];
    out.days = sorted(days, 800);
    put(out, "from", earlier(m.from, t.from));
    const done = list3(cx, at(b, "done"), m.done, t.done, (x) => x.at + "|" + x.prize, (_, __, x) => clone(x)).sort((x, y) => time(y.at) - time(x.at));
    if (done.length) out.done = done.slice(0, 30);
    const plan = (x) => (obj(x) ? { n: x.n, prize: x.prize } : U);
    const goal = field(cx, plan(at(b, "goal")), plan(m.goal), plan(t.goal));
    if (goal) {
      const mine = same(plan(m.goal), goal) ? m : null,
        theirs = same(plan(t.goal), goal) ? t : null;
      let got = Math.max(mine ? mine.goal.got : 0, theirs ? theirs.goal.got : 0);
      if (cx.has && mine && theirs && b && same(plan(b.goal), goal)) {
        const before = new Set(arr(b.done).map((x) => x.at));
        const paid = arr(out.done).filter((x) => !before.has(x.at)).reduce((n, x) => n + x.n, 0);
        got = b.goal.got + Math.max(0, stampCount(out.days) - stampCount(b.days)) - paid;
      }
      out.goal = { ...goal, got: Math.max(0, Math.min(2000, got)) };
    }
    const wear = map3(cx, at(b, "wear"), m.wear, t.wear, (_, __, x) => x);
    if (Object.keys(wear).length) out.wear = wear;
    return out;
  };

  // AI 小旅行：走過的站，日子用早的
  K.aiTour = (cx, b, m, t) => ({ done: map3(cx, at(b, "done"), at(m, "done"), at(t, "done"), (_, __, x, y) => earlier(x, y)) });

  // 小遊戲：玩過的日子、最好成績、每週任務（同一週兩台各抽了三個：用雲端的，兩台才會一樣）
  K.play = (cx, b, m, t) => {
    const out = {};
    const ids = L.Games ? L.Games.IDS : [];
    const lower = L.Games && L.Games.LOWER_BETTER ? L.Games.LOWER_BETTER : new Set();
    if (m.days || t.days) {
      const days = map3(cx, at(b, "days"), m.days, t.days, (c, x, y, z) => set3(c, x, y, z).sort((p, q) => ids.indexOf(p) - ids.indexOf(q)));
      for (const k of Object.keys(days)) if (!days[k].length) delete days[k];
      out.days = sorted(days, 120);
    }
    if (m.best || t.best) {
      out.best = {};
      for (const k of new Set([...Object.keys(t.best || {}), ...Object.keys(m.best || {})])) {
        const x = at(m.best, k),
          y = at(t.best, k);
        out.best[k] = x === U ? y : y === U ? x : lower.has(k) ? Math.min(x, y) : Math.max(x, y);
      }
    }
    if (m.quests || t.quests) {
      const [x, y] = [m.quests, t.quests];
      out.quests = clone(!x ? y : !y ? x : x.week !== y.week ? (x.week > y.week ? x : y) : x.stamped && !y.stamped ? x : y);
    }
    return out;
  };

  // 動腦：打開到第幾關、星星留最好的；玩的時間加起來
  K.brain = (cx, b, m, t) => {
    const out = { v: 3 };
    if (m.open || t.open) out.open = keep3(m.open, t.open, Math.max);
    if (m.stars || t.stars) out.stars = keep3(m.stars, t.stars, Math.max);
    if (m.time || t.time) out.time = sorted(map3(cx, at(b, "time"), m.time, t.time, (c, x, y, z) => count3(c, x, y, z, 86400)), 60);
    put(out, "rest", later(m.rest, t.rest));
    return out;
  };

  // 數學小挑戰
  K.mathlab = (cx, b, m, t) => {
    const out = {};
    if (m.best || t.best)
      out.best = keep3(m.best, t.best, (x, y) => {
        const d = x.r * y.n - y.r * x.n;
        return d > 0 || (d === 0 && x.d <= y.d) ? x : y;
      });
    if (m.log || t.log) out.log = bag3(cx, at(b, "log"), m.log, t.log, 600);
    return out;
  };

  // 寫字
  // 一天一筆：同一天有兩筆的（以前的版本會這樣），先加在一起
  const perDay = (list) => {
    const days = new Map();
    for (const x of arr(list)) {
      const one = days.get(x.d);
      if (one) Object.assign(one, { n: one.n + x.n, w: one.w + x.w });
      else days.set(x.d, clone(x));
    }
    return [...days.values()];
  };
  K.write = (cx, b, m, t) => {
    const out = {};
    put(out, "g", field(cx, at(b, "g"), m.g, t.g));
    if (m.c || t.c)
      out.c = map3(cx, at(b, "c"), m.c, t.c, (c, x, y, z) => {
        const [last, first] = y[1] > z[1] || (y[1] === z[1] && y[0] >= z[0]) ? [y, z] : [z, y];
        const lv = !c.has && last[0] > 0 ? Math.max(last[0], first[0]) : last[0];
        return [lv, last[1], Math.max(1, count3(c, x && x[2], y[2], z[2], 9999)), last[3]];
      });
    if (m.mine || t.mine) {
      // 自己打的生字：兩台各自新增的第一組都叫 m1。內容一樣就是同一組；不一樣就換一個編號，兩組都留著。
      // 換編號的一定是這台新增的那一組：雲端已經有的編號不能換，不然別台會認錯
      const old = new Set(arr(at(b, "mine")).map((x) => x.id)),
        theirs = arr(t.mine),
        text = (x) => x.t + "\n" + x.w;
      const ids = new Set([...theirs, ...arr(m.mine)].map((x) => x.id).concat([...old])),
        used = new Set(theirs.map((x) => x.id)),
        twins = new Map(theirs.filter((x) => !old.has(x.id)).map((x) => [text(x), x.id]));
      const mine = arr(m.mine).map((x) => {
        if (old.has(x.id)) return x;
        const twin = twins.get(text(x));
        if (twin) return { ...x, id: twin };
        if (!used.has(x.id)) return x;
        let n = 1;
        while (ids.has("m" + n)) n++;
        ids.add("m" + n);
        return { ...x, id: "m" + n };
      });
      out.mine = list3(cx, at(b, "mine"), mine, theirs, (x) => x.id, (_, __, x) => clone(x)).slice(0, 60);
      if (!out.mine.length) delete out.mine;
    }
    if (m.log || t.log)
      out.log = list3(cx, perDay(at(b, "log")), perDay(m.log), perDay(t.log), (x) => x.d, (c, x, y, z) => ({ d: y.d, n: count3(c, at(x, "n"), y.n, z.n, 99999), w: count3(c, at(x, "w"), y.w, z.w, 99999) }))
        .sort(byDay)
        .slice(-120);
    return out;
  };

  // 國小教室
  K.units = (cx, b, m, t) => {
    const out = {};
    put(out, "g", field(cx, at(b, "g"), m.g, t.g));
    if (m.u || t.u)
      out.u = map3(cx, at(b, "u"), m.u, t.u, (c, x, y, z) => {
        const last = y.d >= z.d ? y : z;
        const r = Math.min(last.t, Math.max(y.r, z.r));
        const u = { d: last.d, n: Math.max(1, count3(c, at(x, "n"), y.n, z.n, 999)), r, t: last.t, s: field(c, at(x, "s"), y.s, z.s, texts(400)) };
        const e = Math.max(num(y.e), num(z.e));
        if (own(y, "e") || own(z, "e")) u.e = e;
        return u;
      });
    if (m.q || t.q) out.q = map3(cx, at(b, "q"), m.q, t.q, (_, __, y, z) => clone(y[1] > z[1] || (y[1] === z[1] && y[0] <= z[0]) ? y : z));
    if (m.log || t.log) out.log = bag3(cx, at(b, "log"), m.log, t.log, 600);
    return out;
  };

  // 大圖版
  // [第幾級, 下次的日子, …]：有一邊往下掉（答錯了）就用低的，不然用高的；一樣高就用下次比較晚的
  const levelOf = (cx, b, y, z) => {
    if (y[0] === z[0]) return y[1] >= z[1] ? y : z;
    const down = cx.has && b && (y[0] < b[0] || z[0] < b[0]);
    return y[0] < z[0] === Boolean(down) ? y : z;
  };
  K.tots = (cx, b, m, t) => {
    const out = {};
    if (field(cx, at(b, "on"), m.on, t.on)) out.on = true;
    if (m.w || t.w)
      out.w = map3(cx, at(b, "w"), m.w, t.w, (c, x, y, z) => {
        const lv = levelOf(c, x, y, z);
        return [lv[0], lv[1], count3(c, x && x[2], y[2], z[2], 9999), count3(c, x && x[3], y[3], z[3], 9999), earlier(y[4], z[4])];
      });
    if (m.t || t.t) out.t = map3(cx, at(b, "t"), m.t, t.t, (c, x, y, z) => [Math.max(1, count3(c, x && x[0], y[0], z[0], 9999)), Math.max(y[1], z[1]), later(y[2], z[2])]);
    if (m.log || t.log)
      out.log = list3(cx, at(b, "log"), m.log, t.log, (x) => x.d, (c, x, y, z) => ({
        d: y.d,
        a: y.a.map((_, i) => count3(c, x && x.a[i], y.a[i], z.a[i], 999)),
        r: count3(c, at(x, "r"), y.r, z.r, 9999),
        t: count3(c, at(x, "t"), y.t, z.t, 9999),
        s: count3(c, at(x, "s"), y.s, z.s, 86400),
      }))
        .sort(byDay)
        .slice(-120);
    return out;
  };

  // 小鎮
  K.town = (cx, b, m, t) => {
    const out = {};
    if (m.i === 1 || t.i === 1) out.i = 1;
    if (m.b || t.b) out.b = keep3(m.b, t.b, earlier);
    if (m.w || t.w)
      out.w = map3(cx, at(b, "w"), m.w, t.w, (c, x, y, z) => {
        const lv = levelOf(c, x, y, z);
        // 一天最多開一朵：兩台同一天都答對，還是一朵
        const twice = c.has && y[2] > num(x && x[2]) && z[2] > num(x && x[2]) && y[3] === z[3] ? 1 : 0;
        return [lv[0], lv[1], Math.min(L.Town ? L.Town.FLOWERS : 8, Math.max(y[2], z[2], count3(c, x && x[2], y[2], z[2]) - twice)), later(y[3], z[3]) || ""];
      });
    if (m.f !== U || t.f !== U) out.f = Math.max(num(m.f), num(t.f));
    return out;
  };

  // 故事書
  K.reading = (cx, b, m, t) => ({
    b: map3(cx, at(b, "b"), at(m, "b"), at(t, "b"), (c, x, y, z) => [Math.max(1, count3(c, x && x[0], y[0], z[0], 9999)), Math.max(y[1], z[1]), y[2] | z[2], later(y[3], z[3])]),
    d: sorted(map3(cx, at(b, "d"), at(m, "d"), at(t, "d"), (c, x, y, z) => Math.max(1, count3(c, x, y, z, 99))), 400),
  });

  // 觀察本（照片留在拍的那一台，這裡只有文字）
  K.field = (cx, b, m, t) => ({
    r: list3(cx, at(b, "r"), at(m, "r"), at(t, "r"), (x) => x.k, (c, x, y, z) => ({ ...clone(y), t: field(c, at(x, "t"), y.t, z.t, texts(300)), p: y.p || z.p ? 1 : 0 }))
      .sort((x, y) => byDay(x, y) || (x.k < y.k ? -1 : 1))
      .slice(-400),
  });

  // 紙夥伴和每天的努力：摺數、看過第幾階取多的；選了哪一隻，用比較晚選的；每天答錯幾題、再試幾題加起來
  K.grow = (cx, b, m, t) => {
    const out = {};
    if (m.pal || t.pal) {
      const last = !m.pal ? t.pal : !t.pal || time(m.pal.at) > time(t.pal.at) ? m.pal : t.pal;
      out.pal = { ...clone(last), b: m.pal && t.pal ? Math.min(m.pal.b, t.pal.b) : last.b };
    }
    for (const k of ["n", "s"]) if (m[k] !== U || t[k] !== U) out[k] = Math.max(num(m[k]), num(t[k]));
    if (m.old !== U || t.old !== U) out.old = count3(cx, at(b, "old"), m.old, t.old, 99999);
    if (m.days || t.days)
      out.days = sorted(
        map3(cx, at(b, "days"), m.days, t.days, (c, x, y, z) => {
          const d = {};
          for (const k of ["w", "r", "s", "f"]) if (y[k] !== U || z[k] !== U) d[k] = count3(c, at(x, k), y[k], z[k], 999);
          if (y.n !== U || z.n !== U) d.n = Math.max(num(y.n), num(z.n));
          return d;
        }),
        400,
      );
    return out;
  };

  // 音樂課：會了哪幾句兩邊都留、彈完幾次加起來、分數留最好的；認音的次數加起來；自己作的曲、設定用比較晚改的
  K.music = (cx, b, m, t) => {
    const out = {}, late = (y, z) => clone(time(y.at) >= time(z.at) ? y : z);
    if (m.s || t.s) out.s = map3(cx, at(b, "s"), m.s, t.s, (c, x, y, z) => [y[0] | z[0], y[1] | z[1], count3(c, x && x[2], y[2], z[2], 9999), Math.max(y[3], z[3]), y[4] > z[4] ? y[4] : z[4]]);
    if (m.r || t.r) out.r = map3(cx, at(b, "r"), m.r, t.r, (c, x, y, z) => [0, 1].map((i) => count3(c, x && x[i], y[i], z[i], 9999)));
    if (m.my || t.my) out.my = list3(cx, at(b, "my"), arr(m.my), arr(t.my), (x) => x.id, (_, __, y, z) => late(y, z)).slice(-400);
    if (m.o || t.o) out.o = !m.o ? clone(t.o) : !t.o ? clone(m.o) : late(m.o, t.o);
    if (m.days || t.days) out.days = sorted(map3(cx, at(b, "days"), m.days, t.days, (c, x, y, z) => [count3(c, x && x[0], y[0], z[0], 86400), count3(c, x && x[1], y[1], z[1], 999)]), 400);
    return out;
  };

  // 學校教材：做過的兩邊都留、分數留最好的、次數加起來；考試日期用比較晚改的；模擬考照時間對；
  // 錯題用比較晚練的那一次，同一天兩邊都練過就用「還要再練」的那一邊
  K.bag = (cx, b, m, t) => {
    const out = {};
    if (m.p || t.p)
      out.p = map3(cx, at(b, "p"), m.p, t.p, (c, x, y, z) => {
        const p = {}, n = later(y.n, z.n);
        if (n) p.n = n;
        if (y.x || z.x) p.x = clone(!y.x ? z.x : !z.x ? y.x : time(y.x[1]) >= time(z.x[1]) ? y.x : z.x);
        if (y.l || z.l) p.l = map3(c, at(x, "l"), y.l, z.l, (d, o, u, v) => [count3(d, o && o[0], u[0], v[0], 999), Math.max(u[1], v[1]), u[2] | v[2], Math.max(u[3], v[3]), count3(d, o && o[4], u[4], v[4], 999), later(u[5], v[5])]);
        if (y.e || z.e)
          p.e = list3(c, at(x, "e"), arr(y.e), arr(z.e), (e) => e[0], (d, o, u, v) => [u[0], u[1], u[2], o && o[3] === u[3] ? v[3] : o && o[3] === v[3] ? u[3] : Math.max(u[3], v[3]), Math.max(u[4], v[4]), Math.max(u[5], v[5])])
            .sort((u, v) => time(u[0]) - time(v[0]))
            .slice(-60);
        if (y.q || z.q) p.q = map3(c, at(x, "q"), y.q, z.q, (d, o, u, v) => (u[2] === v[2] ? [Math.max(u[0], v[0]), Math.min(u[1], v[1]), u[2]] : clone(u[2] > v[2] ? u : v)));
        return p;
      });
    if (m.days || t.days) out.days = sorted(map3(cx, at(b, "days"), m.days, t.days, (c, x, y, z) => [count3(c, x && x[0], y[0], z[0], 86400), count3(c, x && x[1], y[1], z[1], 9999), count3(c, x && x[2], y[2], z[2], 9999), set3({ has: false }, U, y[3], z[3]).slice(0, 80)]), 400);
    return out;
  };

  // ---------- 課程的進度 ----------
  // 讀完的概念是照順序的一段：用讀得比較遠的那一邊；連連看、作答、說明兩邊都留
  function progress(doc) {
    return (cx, b, m, t) => {
      const C = L.CheckpointEngine,
        ids = doc.chunks.map((c) => c.id),
        total = ids.length;
      const far = m.completed.length >= t.completed.length ? m : t;
      const n = far.completed.length;
      const out = {
        mode: field(cx, at(b, "mode"), m.mode, t.mode),
        currentChunk: far.currentChunk,
        completed: clone(far.completed),
        checkpoints: { ...clone(t.checkpoints), ...clone(m.checkpoints) },
        mastery: map3(cx, at(b, "mastery"), m.mastery, t.mastery, (_, __, x, y) => Math.max(x, y)),
        quizAttempts: map3(cx, at(b, "quizAttempts"), m.quizAttempts, t.quizAttempts, (c, x, y, z) =>
          list3({ has: false }, U, y, z, (a) => a.at + "|" + canon(a.response), (_, __, a) => clone(a))
            .sort((p, q) => time(p.at) - time(q.at))
            .slice(-50),
        ),
        explanations: map3(cx, at(b, "explanations"), m.explanations, t.explanations, (_, __, x, y) => texts(60000)(x, y)),
      };
      for (const k of Object.keys(out.checkpoints)) if (Number(k) > n) delete out.checkpoints[k];
      const notes = map3(cx, at(b, "checkpointNotes"), m.checkpointNotes, t.checkpointNotes, (_, __, x, y) => texts(60000)(x, y));
      for (const k of Object.keys(notes)) if (out.checkpoints[k] !== "PASS") delete notes[k];
      if (Object.keys(notes).length) out.checkpointNotes = notes;
      // 正在讀的那一個：不能超過讀到的地方
      const stop = n > 0 && C.isPosition(n, total) && out.checkpoints[String(n)] !== "PASS";
      const i = ids.indexOf(out.currentChunk);
      if (i < 0 || i > n || (stop && i >= n)) out.currentChunk = ids[stop ? n - 1 : Math.min(n, total - 1)];
      return out;
    };
  }

  // ---------- 每一種紀錄放在資料的哪裡 ----------
  const STORES = ["progress", ...Object.keys(K)];
  const home = (s, store) => (store === "vocab" ? at(s.vocab, "progress") : store === "daily" ? at(s.daily, "learners") : s[store]);
  const readStore = (s, store, sid) => at(home(s, store), sid);
  function writeStore(s, store, sid, v) {
    if (store === "vocab" && !obj(s.vocab)) s.vocab = { sets: [], progress: {} };
    if (store === "daily" && !obj(s.daily)) s.daily = { learners: {} };
    if (store !== "vocab" && store !== "daily" && !obj(s[store])) s[store] = {};
    home(s, store)[sid] = v;
  }
  // 一種紀錄自己的檢查（和讀備份時一樣嚴）
  const CHECK = {
    vocab: (v, ids) => L.Vocab.validateStore({ sets: [], progress: v }, ids),
    daily: (v, ids) => L.Daily.validateStore({ learners: v }, ids),
    speak: (v, ids) => L.SpeakLog.validateStore(v, ids),
    exams: (v, ids) => L.Exam.validateStore(v, ids),
    stamps: (v, ids) => L.Stamps.validateStore(v, ids),
    aiTour: (v, ids) => L.AiTour.validateStore(v, ids),
    play: (v, ids) => L.Games.validateStore(v, ids),
    brain: (v, ids) => L.Brain.validateStore(v, ids),
    mathlab: (v, ids) => L.MathLab.validateStore(v, ids),
    write: (v, ids) => L.Write.validateStore(v, ids),
    units: (v, ids) => L.Units.validateStore(v, ids),
    tots: (v, ids) => L.Tots.validateStore(v, ids),
    town: (v, ids) => L.Town.validateStore(v, ids),
    reading: (v, ids) => L.Stories.validateStore(v, ids),
    field: (v, ids) => L.Field.validateStore(v, ids),
    grow: (v, ids) => L.Pal.validateStore(v, ids),
    music: (v, ids) => L.Music.validateStore(v, ids),
    bag: (v, ids) => L.Bag.validateStore(v, ids),
  };
  function fits(store, sid, v) {
    if (!CHECK[store]) return true;
    try {
      CHECK[store]({ [sid]: v }, new Set([sid]));
      return true;
    } catch (_) {
      return false;
    }
  }

  // ---------- 同一個孩子、同一門課，在兩台有不同的編號 ----------
  const nameKey = (x) => L.Validator.nameKey(x);
  // 編號換成另一個（mapping：{ students, courses, sets, domains }，舊編號 → 新編號）
  function remap(state, mapping) {
    const s = clone(state);
    const M = { students: {}, courses: {}, sets: {}, domains: {}, ...(mapping || {}) };
    const to = (kind, id) => (own(M[kind], id) ? M[kind][id] : id);
    const keys = (kind, o) => (obj(o) ? Object.fromEntries(Object.entries(o).map(([k, v]) => [to(kind, k), v])) : o);
    s.students.forEach((x) => {
      x.id = to("students", x.id);
      if (x.currentCourse) x.currentCourse = to("courses", x.currentCourse);
    });
    if (s.currentStudent) s.currentStudent = to("students", s.currentStudent);
    s.courses.forEach((c) => (c.id = to("courses", c.id)));
    s.progress = keys("students", s.progress);
    for (const sid of Object.keys(s.progress)) s.progress[sid] = keys("courses", s.progress[sid]);
    if (obj(s.vocab)) {
      s.vocab.sets.forEach((x) => (x.id = to("sets", x.id)));
      s.vocab.progress = keys("students", s.vocab.progress);
    }
    if (obj(s.daily)) {
      arr(s.daily.domains).forEach((d) => (d.id = to("domains", d.id)));
      s.daily.learners = keys("students", s.daily.learners);
      for (const ln of Object.values(s.daily.learners || {})) {
        ln.domains = [...new Set(arr(ln.domains).map((id) => to("domains", id)))];
        for (const rec of Object.values(ln.days || {})) for (const set of rec.sets) for (const w of set.words) w.d = to("domains", w.d);
        for (const x of Object.values(ln.seen || {})) x.d = to("domains", x.d);
      }
    }
    for (const store of STORES) if (!["progress", "vocab", "daily"].includes(store) && obj(s[store])) s[store] = keys("students", s[store]);
    for (const list of Object.values(obj(s.exams) ? s.exams : {}))
      for (const e of list) {
        e.courses = [...new Set(e.courses.map((id) => to("courses", id)))];
        e.sets = [...new Set(e.sets.map((id) => to("sets", id)))];
        if (e.read) e.read = keys("courses", e.read);
      }
    return s;
  }
  // 找出「其實是同一個」的：名字一樣的孩子、內容一樣的課程和單字本、名字一樣的領域。
  // 只看兩邊各自才有的（底裡面有的已經對好了）
  function matchUp(base, mine, theirs) {
    const only = (list, others) => {
      const known = new Set([...others, ...arr(list(base || EMPTY()))].map((x) => x.id));
      return (s) => arr(list(s)).filter((x) => !known.has(x.id));
    };
    const pair = (list, key) => {
      const M = only(list, arr(list(theirs)))(mine),
        T = only(list, arr(list(mine)))(theirs);
      const out = {};
      const byKey = new Map(T.map((x) => [key(x), x.id]));
      for (const x of M) {
        const id = byKey.get(key(x));
        if (id !== U) {
          out[x.id] = id;
          byKey.delete(key(x));
        }
      }
      return out;
    };
    const words = (d) => d.words.map((w) => L.Vocab.key(w.word)).join("\n");
    return {
      students: pair((s) => s.students, (x) => nameKey(x.name)),
      courses: pair((s) => s.courses, (c) => c.document.course.title + "\n" + c.document.chunks.map((x) => x.id).join("\n")),
      sets: pair((s) => at(s.vocab, "sets"), (x) => x.document.set.title + "\n" + words(x.document)),
      domains: pair((s) => at(s.daily, "domains"), (d) => nameKey(d.name)),
    };
  }
  // 名字不能重複：後面的加上數字
  function uniqueNames(list, max) {
    const seen = new Set();
    for (const x of list) {
      let name = x.name;
      for (let n = 2; seen.has(nameKey(name)); n++) name = Array.from(x.name).slice(0, max - String(n).length).join("").trim() + n;
      x.name = name;
      seen.add(nameKey(name));
    }
    return list;
  }

  const EMPTY = () => ({ version: 2, courses: [], students: [], currentStudent: null, progress: {} });
  const KNOWN = new Set(["version", "courses", "students", "currentStudent", "progress", ...Object.keys(K)]);

  // ---------- 全部合起來 ----------
  // 回傳 { state, issues }。issues：合起來以後檢查沒過、改用其中一邊的項目（正常是空的）
  function merge(base, mine, theirs) {
    const cx = { has: Boolean(base) };
    const issues = [];
    const maps = matchUp(base, mine, theirs);
    if (Object.values(maps).some((x) => Object.keys(x).length)) mine = remap(mine, maps);
    const B = base || EMPTY(),
      out = EMPTY();
    out.currentStudent = mine.currentStudent || null;
    // 還不認得的欄位（新版才有的紀錄）：這台有的先留著
    for (const k of Object.keys(mine)) if (!KNOWN.has(k)) out[k] = clone(mine[k]);
    const none = { has: false };
    const find = (s, id) => s.courses.find((x) => x.id === id);
    const kid = (s, id) => s.students.find((x) => x.id === id);

    // 孩子：一邊刪掉了，另一邊從那以後又有新的紀錄，就整個留著
    const lone = new Set(); // 只剩一邊有的孩子：照那一邊，不看底
    const kids = [];
    const both = (list) => new Set((list(mine).length > list(theirs).length ? [...list(mine), ...list(theirs)] : [...list(theirs), ...list(mine)]).map((x) => x.id));
    for (const id of both((s) => s.students)) {
      const [b, m, t] = [kid(B, id), kid(mine, id), kid(theirs, id)];
      if (m && t) {
        kids.push({
          ...clone(t),
          ...clone(m),
          name: field(cx, at(b, "name"), m.name, t.name),
          createdAt: earlier(m.createdAt, t.createdAt),
          currentCourse: field(cx, at(b, "currentCourse"), m.currentCourse, t.currentCourse),
          role: field(cx, at(b, "role"), m.role, t.role),
          interests: field(cx, at(b, "interests"), m.interests, t.interests),
        });
        continue;
      }
      const [x, s] = m ? [m, mine] : [t, theirs];
      const quiet = cx.has && b && same({ ...b, currentCourse: 0 }, { ...x, currentCourse: 0 }) && STORES.every((k) => same(readStore(B, k, id), readStore(s, k, id)));
      if (quiet) continue;
      lone.add(id);
      kids.push(clone(x));
    }
    for (const x of kids) for (const k of ["role", "interests"]) if (x[k] === U) delete x[k];
    out.students = uniqueNames(kids.slice(0, 50), 20);
    const sids = out.students.map((x) => x.id);

    // 課程：內容用比較晚改的；刪掉的規則和孩子一樣（有人從那以後又讀過就留著）
    const loneCourse = new Set();
    for (const id of both((s) => s.courses)) {
      const [b, m, t] = [find(B, id), find(mine, id), find(theirs, id)];
      if (m && t) {
        out.courses.push(pick(cx, b, m, t, (_, __, x, y) => clone(time(x.updatedAt || x.createdAt) >= time(y.updatedAt || y.createdAt) ? x : y)));
        continue;
      }
      const [x, s] = m ? [m, mine] : [t, theirs];
      const read = (state) => sids.map((sid) => at(readStore(state, "progress", sid), id));
      if (cx.has && b && same(b, x) && same(read(B), read(s))) continue;
      loneCourse.add(id);
      out.courses.push(clone(x));
    }
    out.courses = out.courses.slice(0, 100);
    const docs = new Map(out.courses.map((c) => [c.id, c.document]));
    for (const st of out.students) if (st.currentCourse && !docs.has(st.currentCourse)) st.currentCourse = null;

    // 單字本、每日新字的領域
    if (obj(mine.vocab) || obj(theirs.vocab)) {
      const newest = (_, __, x, y) => clone(time(x.updatedAt || x.createdAt) >= time(y.updatedAt || y.createdAt) ? x : y);
      out.vocab = { sets: list3(cx, at(B.vocab, "sets"), at(mine.vocab, "sets"), at(theirs.vocab, "sets"), (x) => x.id, newest).slice(0, 200), progress: {} };
    }
    if (obj(mine.daily) || obj(theirs.daily)) {
      out.daily = { learners: {} };
      const [b, m, t] = [at(B.daily, "domains"), at(mine.daily, "domains"), at(theirs.daily, "domains")];
      if (m || t)
        out.daily.domains = !m
          ? clone(t)
          : !t
            ? clone(m)
            : uniqueNames(
                list3(cx, b, m, t, (d) => d.id, (c, x, y, z) => {
                  const last = time(y.updatedAt || y.createdAt) >= time(z.updatedAt || z.createdAt) ? y : z;
                  return {
                    ...clone(last),
                    name: field(c, at(x, "name"), y.name, z.name),
                    note: field(c, at(x, "note"), y.note, z.note),
                    words: list3(c, at(x, "words"), y.words, z.words, (w) => L.Vocab.key(w.word), (_, __, p, q) => clone(last === y ? p : q)).slice(0, 500),
                  };
                }).slice(0, 30),
                30,
              );
    }

    // 每個孩子的紀錄
    for (const sid of sids) {
      const c0 = lone.has(sid) ? none : cx;
      for (const store of Object.keys(K)) {
        const [b, m, t] = [c0.has ? readStore(B, store, sid) : U, readStore(mine, store, sid), readStore(theirs, store, sid)];
        if (m === U && t === U) continue;
        let v = pick(c0, b, m, t, K[store]);
        if (v !== U && m !== U && t !== U && !fits(store, sid, v)) {
          issues.push(`${store}:${sid}`);
          // 合出來的不合規定：改成「什麼都不刪、次數取大的」再合一次，還是不行才只留一邊
          const soft = K[store](none, U, m, t);
          v = fits(store, sid, soft) ? soft : clone(fits(store, sid, t) ? t : m);
        }
        if (v !== U) writeStore(out, store, sid, v);
      }
      // 課程進度：三份都先換到同一個版本的課程，再合
      const map = {};
      for (const [cid, doc] of docs) {
        const c1 = loneCourse.has(cid) ? none : c0;
        const of = (s) => {
          const p = at(readStore(s, "progress", sid), cid),
            c = find(s, cid);
          if (!p || !c) return U;
          return same(c.document, doc) ? p : L.CourseEngine.migrateProgress(c.document, doc, p);
        };
        const [b, m, t] = [c1.has ? of(B) : U, of(mine), of(theirs)];
        if (m === U && t === U) continue;
        let v = pick(c1, b, m, t, progress(doc));
        if (v !== U && L.Storage)
          try {
            L.Storage.validateProgress(doc, v);
          } catch (_) {
            issues.push(`progress:${sid}:${cid}`);
            v = clone(m === U ? t : t === U ? m : t.completed.length > m.completed.length ? t : m);
            if (m !== U && t !== U)
              try {
                const soft = progress(doc)(none, U, m, t);
                L.Storage.validateProgress(doc, soft);
                v = soft;
              } catch (_) {}
          }
        if (v !== U) map[cid] = v;
      }
      if (Object.keys(map).length || readStore(mine, "progress", sid) || readStore(theirs, "progress", sid)) out.progress[sid] = map;
    }
    if (out.currentStudent && !sids.includes(out.currentStudent)) out.currentStudent = null;
    return { state: out, issues };
  }

  // ---------- 切成一份一份（同步時只傳有改過的那幾份） ----------
  // students、lists（清單的順序）、course:編號、set:編號、domain:編號、kid:孩子:種類
  function split(s) {
    const parts = new Map();
    parts.set("students", s.students);
    parts.set("lists", { courses: s.courses.map((x) => x.id), sets: arr(at(s.vocab, "sets")).map((x) => x.id), domains: at(s.daily, "domains") ? s.daily.domains.map((x) => x.id) : null });
    for (const c of s.courses) parts.set("course:" + c.id, c);
    for (const x of arr(at(s.vocab, "sets"))) parts.set("set:" + x.id, x);
    for (const x of arr(at(s.daily, "domains"))) parts.set("domain:" + x.id, x);
    for (const st of s.students)
      for (const store of STORES) {
        const v = readStore(s, store, st.id);
        if (v !== U && !(obj(v) && !Object.keys(v).length)) parts.set(`kid:${st.id}:${store}`, v);
      }
    return parts;
  }
  const knownPart = (key) => key === "students" || key === "lists" || /^(?:course|set|domain):/.test(key) || (key.startsWith("kid:") && STORES.includes(key.slice(key.lastIndexOf(":") + 1)));
  function join(parts) {
    const s = EMPTY();
    s.students = clone(parts.get("students") || []);
    const lists = parts.get("lists") || {};
    const all = (prefix, order) => {
      const map = new Map([...parts].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), v]));
      return [...new Set([...arr(order).filter((id) => map.has(id)), ...map.keys()])].map((id) => clone(map.get(id)));
    };
    s.courses = all("course:", lists.courses);
    const sets = all("set:", lists.sets);
    if (sets.length) s.vocab = { sets, progress: {} };
    const domains = all("domain:", lists.domains);
    if (domains.length) s.daily = { learners: {}, domains };
    const sids = new Set(s.students.map((x) => x.id));
    for (const [k, v] of parts) {
      if (!k.startsWith("kid:")) continue;
      const cut = k.lastIndexOf(":"),
        sid = k.slice(4, cut),
        store = k.slice(cut + 1);
      if (sids.has(sid) && STORES.includes(store)) writeStore(s, store, sid, clone(v));
    }
    const ids = new Set(s.courses.map((c) => c.id));
    for (const map of Object.values(s.progress)) for (const cid of Object.keys(map)) if (!ids.has(cid)) delete map[cid];
    for (const st of s.students) if (st.currentCourse && !ids.has(st.currentCourse)) st.currentCourse = null;
    return s;
  }

  L.Merge = { STORES, KNOWN, EMPTY, canon, same, merge, matchUp, remap, uniqueNames, split, join, knownPart, readStore, writeStore };
})(window);
