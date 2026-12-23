(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 寫字練習（2026-12-23）：看筆順 → 描一描 → 自己寫。注音符號 37 個，國字 4,620 個。
  // 字形和筆順在 strokes/（一包大約 230 個字，用到才讀）；這個檔案管：解開資料、看孩子寫的那一筆對不對、
  // 什麼時候再練一次、存進學習紀錄，還有兩個畫面（寫字的首頁、練習）。判斷都在這台裝置上算，不連網、不用 AI。
  // 紀錄：state.write[學生 id] = {
  //   g: 0,                                  上次選的年級（0 是注音）
  //   c: { "學": [2, "2026-12-23", 5, 1] },   每個字：第幾級（0–5）、上次寫的日子、一共寫了幾次、上次錯幾筆
  //   mine: [{ id, t: "第五課", w: "蝴蝶" }],   我的生字（自己打進來的）
  //   log: [{ d, n, w }]                      每天寫了幾次、其中幾次要再練（最近 120 天）
  // }

  // ---------- 注音符號：自己畫的線條（100×100），筆畫的順序照教育部 ---------
  const ZY = {
    "ㄅ": "M35 14L20 39L73 34Q82 33 80 42Q77 66 67 79Q59 88 45 79",
    "ㄆ": "M40 14L26 36L74 30Q60 66 21 86|M30 52Q56 65 80 84",
    "ㄇ": "M18 21L19 84|M18 21L74 18Q82 18 82 26L80 84",
    "ㄈ": "M15 20L84 16|M19 20L19 72Q20 84 32 84L85 82",
    "ㄉ": "M34 14L20 37L74 32Q83 32 81 41Q78 65 68 78Q60 88 47 79|M50 35Q44 64 21 85",
    "ㄊ": "M14 44L86 37|M54 14L29 82L73 76|M66 63L82 85",
    "ㄋ": "M25 21L68 14L45 43Q80 34 77 51Q73 72 61 82Q53 88 40 79",
    "ㄌ": "M30 16L21 38L73 33Q82 32 80 41Q77 65 67 78Q60 87 47 79|M57 14Q53 60 21 84",
    "ㄍ": "M42 14L20 51L42 86|M80 14L58 51L80 86",
    "ㄎ": "M15 19L85 14|M44 18L33 43L65 39Q75 38 72 48Q68 68 61 79Q54 87 42 80",
    "ㄏ": "M32 21L86 16|M33 21Q36 62 15 85",
    "ㄐ": "M30 18L30 64L70 53|M70 14L70 86",
    "ㄑ": "M67 14L30 51L70 86",
    "ㄒ": "M14 18L86 15|M51 17L51 86",
    "ㄓ": "M23 28L23 58L76 55|M76 27L76 55|M49 14L49 82|M16 85L84 81",
    "ㄔ": "M61 14Q51 30 34 41|M69 33Q55 52 31 64|M56 50L56 86",
    "ㄕ": "M32 19L80 15L77 38|M37 43L78 38|M37 43Q35 70 18 86",
    "ㄖ": "M22 18L22 84|M22 18L78 15L77 85|M42 41L57 56|M22 83L77 80",
    "ㄗ": "M20 18L74 14Q83 14 80 24Q76 46 69 56Q63 63 52 55|M43 17L43 86",
    "ㄘ": "M18 37L82 31|M49 14L40 56L67 52Q77 51 73 61Q67 77 50 86",
    "ㄙ": "M50 14L16 82L78 74|M67 55Q78 69 85 86",
    "ㄚ": "M23 16L51 47|M79 14L51 47|M51 47L51 86",
    "ㄛ": "M15 20L85 15|M55 18L54 42Q25 47 25 66Q28 86 52 86Q70 85 81 73",
    "ㄜ": "M18 35L82 28|M53 14L53 47Q26 52 26 69Q29 86 51 86Q68 85 78 76",
    "ㄝ": "M14 48L86 40|M67 15L65 64|M31 19L32 69Q34 85 50 85L80 82",
    "ㄞ": "M18 19L82 14|M28 28L19 50L70 43Q80 42 78 52Q74 75 62 87|M51 17Q49 60 21 85",
    "ㄟ": "M14 24L33 18Q45 62 86 82",
    "ㄠ": "M51 14L23 43L45 55|M72 31L22 84L73 76|M66 63Q74 73 80 86",
    "ㄡ": "M20 20L76 14Q62 62 15 86|M26 37Q52 64 86 85",
    "ㄢ": "M23 19L70 14L58 36|M31 27L22 52L71 45Q81 44 77 54Q71 75 56 87",
    "ㄣ": "M19 14L17 48L77 40Q86 39 82 49Q73 72 54 86",
    "ㄤ": "M23 44L80 37|M51 14Q50 64 17 86|M56 43L54 75Q54 86 65 86L85 84",
    "ㄥ": "M51 15L15 83L86 79",
    "ㄦ": "M35 16Q38 62 14 84|M60 16L58 73Q58 85 70 84L86 81",
    "ㄧ": "M14 51L86 48",
    "ㄨ": "M78 15Q60 62 14 85|M21 24Q50 56 86 83",
    "ㄩ": "M16 21L15 82L84 77|M84 17L84 85",
  };

  // ---------- 筆順資料 ----------
  const A64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const N64 = Object.fromEntries(Array.from(A64, (c, i) => [c, i]));
  const raw = new Map(); // 字 → 還沒解開的資料
  const glyphs = new Map();
  const packs = new Map(); // 第幾包 → Promise
  const done = new Map(); // 第幾包 → 讀好了要做的事
  let whereMap = null;
  // 這個字在第幾包（1 起算；沒有這個字是 0）
  function where(c) {
    if (!whereMap) {
      whereMap = new Map();
      (L.WriteIndex || []).forEach((s, i) => Array.from(s).forEach((x) => whereMap.set(x, i + 1)));
    }
    return whereMap.get(c) || 0;
  }
  const isZy = (c) => Object.prototype.hasOwnProperty.call(ZY, c);
  const has = (c) => isZy(c) || where(c) > 0;
  function add(n, body) {
    for (const x of body.split(" ")) {
      const c = String.fromCodePoint(x.codePointAt(0));
      raw.set(c, x.slice(c.length));
    }
    const fn = done.get(n);
    if (fn) fn();
  }
  function loadPack(n) {
    if (packs.has(n)) return packs.get(n);
    const p = new Promise((ok, no) => {
      const el = document.createElement("script");
      done.set(n, () => ok());
      el.src = `strokes/s${String(n).padStart(2, "0")}.js?v=${L.WriteIndexV || ""}`;
      el.onerror = () => {
        packs.delete(n);
        el.remove();
        no(Error("讀不到筆順資料。請連上網路再試一次。"));
      };
      document.head.append(el);
    });
    packs.set(n, p);
    return p;
  }
  // 要用到的字先讀好
  const load = (list) => Promise.all(Array.from(new Set(Array.from(list, where).filter(Boolean)), loadPack));

  const len = (m) => m.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - m[i][0], p[1] - m[i][1]), 0);
  function points(s) {
    const out = [];
    for (let i = 0; i < s.length; i += 3) {
      const v = (N64[s[i]] << 12) | (N64[s[i + 1]] << 6) | N64[s[i + 2]];
      out.push([(v >> 9) * 2, (v & 511) * 2]);
    }
    return out;
  }
  function flat(d) {
    const out = [];
    let cur = null;
    d.replace(/([MLQ])([^MLQ]+)/g, (_, c, a) => {
      const n = a.trim().split(/\s+/).map(Number);
      if (c === "Q") {
        for (let i = 1; i <= 10; i++) {
          const u = i / 10, v = 1 - u;
          out.push([v * v * cur[0] + 2 * v * u * n[0] + u * u * n[2], v * v * cur[1] + 2 * v * u * n[1] + u * u * n[3]]);
        }
        cur = [n[2], n[3]];
      } else out.push((cur = n));
      return "";
    });
    return out;
  }
  const f1 = (v) => Math.round(v * 10) / 10;
  // 一個字：{ c, zy, strokes: [{ d（畫出來的路徑）, m（筆畫中間的線：寫的時候照這條比）, len }] }，座標 0–1024
  function glyph(c) {
    if (glyphs.has(c)) return glyphs.get(c);
    let out = null;
    if (isZy(c)) {
      const k = 8.8, o = 72;
      out = {
        c,
        zy: true,
        strokes: ZY[c].split("|").map((d) => {
          const m = flat(d).map(([x, y]) => [f1(x * k + o), f1(y * k + o)]);
          return { d: "M" + m.map((p) => p.join(" ")).join("L"), m, len: len(m) };
        }),
      };
    } else if (raw.has(c)) {
      const [o, m] = raw.get(c).split("~").map((x) => x.split("|"));
      out = {
        c,
        zy: false,
        strokes: o.map((s, i) => {
          const p = points(s);
          let d = "M" + p[0].join(" ");
          for (let j = 1; j + 2 < p.length; j += 3) d += "C" + p.slice(j, j + 3).map((q) => q.join(" ")).join(" ");
          const mid = points(m[i]);
          return { d: d + "Z", m: mid, len: len(mid) };
        }),
      };
      raw.delete(c);
    }
    if (out) glyphs.set(c, out);
    return out;
  }

  // ---------- 這一筆寫得對不對 ----------
  function resample(p, n) {
    const L0 = len(p);
    if (!L0) return Array.from({ length: n }, () => p[0]);
    const out = [];
    let i = 0,
      from = 0;
    for (let k = 0; k < n; k++) {
      const t = (L0 * k) / (n - 1);
      let d = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
      while (from + d < t && i < p.length - 2) {
        from += d;
        i++;
        d = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
      }
      const u = d ? Math.min(1, (t - from) / d) : 0;
      out.push([p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u]);
    }
    return out;
  }
  const mid = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const NP = 20;
  // 比一筆：free 是自己寫（格子裡沒有字可以描，位置可以差多一點）。回傳 { ok, why, off（位置差多少）, shape（形狀差多少）, mean }
  function compare(user, m, free) {
    const lu = len(user),
      lm = len(m);
    const a = resample(user, NP),
      b = resample(m, NP);
    const ca = mid(a),
      cb = mid(b);
    const off = gap(ca, cb);
    let shape = 0,
      mean = 0;
    for (let i = 0; i < NP; i++) {
      shape += Math.hypot(a[i][0] - ca[0] - b[i][0] + cb[0], a[i][1] - ca[1] - b[i][1] + cb[1]) / NP;
      mean += gap(a[i], b[i]) / NP;
    }
    // 走的方向：一小段一小段比（長的那一段比較重要）
    let turn = 0,
      all = 0;
    for (let i = 2; i < NP; i += 2) {
      const u = [a[i][0] - a[i - 2][0], a[i][1] - a[i - 2][1]],
        v = [b[i][0] - b[i - 2][0], b[i][1] - b[i - 2][1]];
      const lv = Math.hypot(...v),
        luv = Math.hypot(...u);
      if (luv > 0.01) turn += (lv * (u[0] * v[0] + u[1] * v[1])) / (lv * luv || 1);
      all += lv;
    }
    const dir = all ? turn / all : 1;
    const r = { ok: false, why: "", off, shape, mean, dir };
    const small = lm < 230;
    if (lu < Math.max(26, lm * 0.4)) r.why = "short";
    else if (lu > lm * 1.9 + 170) r.why = "long";
    else if (dir < (small ? 0.35 : 0.55)) r.why = "shape";
    else if (shape > (free ? 74 : 66) + lm * (free ? 0.13 : 0.11)) r.why = "shape";
    else if (off > (free ? 225 : 165)) r.why = "place";
    else r.ok = true;
    return r;
  }
  // 照順序看：第 i 筆該寫的時候，孩子寫了 user。shift 是前面幾筆整體偏了多少（自己寫的時候字可能整個歪一邊）
  function judge(gl, i, user, opt = {}) {
    const free = Boolean(opt.free);
    const s = opt.shift || [0, 0];
    const u = s[0] || s[1] ? user.map((p) => [p[0] - s[0], p[1] - s[1]]) : user;
    const now = compare(u, gl.strokes[i].m, free);
    let best = null;
    for (let j = i + 1; j < gl.strokes.length; j++) {
      const r = compare(u, gl.strokes[j].m, free);
      if (r.ok && (!best || r.mean < best.r.mean)) best = { j, r };
    }
    if (now.ok) {
      // 比較像後面的某一筆：先寫了別筆
      if (best && now.mean > 105 && best.r.mean < now.mean * 0.42) return { ...now, ok: false, why: "order", at: best.j };
      return now;
    }
    const back = compare(u.slice().reverse(), gl.strokes[i].m, free);
    if (back.ok) return { ...now, why: "back" };
    if (best && best.r.mean < 120) return { ...now, why: "order", at: best.j };
    return now;
  }

  // ---------- 這一筆怎麼走 ----------
  const WAY = ["往右", "往右下", "往下", "往左下", "往左", "往左上", "往上", "往右上"];
  // 一筆分成幾段方向：[{ way: 0–7, len }]
  function runs(m) {
    const total = len(m);
    const p = resample(m, 33);
    const out = [];
    for (let i = 2; i < 33; i += 2) {
      const a = (Math.atan2(p[i][1] - p[i - 2][1], p[i][0] - p[i - 2][0]) * 180) / Math.PI;
      const w = Math.round((a + 360) / 45) % 8;
      const last = out[out.length - 1];
      // 差半格（22 度內）就當作同一個方向
      if (last && (last.way === w || Math.abs(((a - last.a + 540) % 360) - 180) < 34)) {
        last.n++;
        last.a = a;
      } else out.push({ way: w, n: 1, a });
    }
    return out.map((r) => ({ way: r.way, len: (total * r.n) / 16 }));
  }
  function wayText(m) {
    const total = len(m);
    const a = m[0],
      b = m[m.length - 1];
    const deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    const w = Math.round((deg + 360) / 45) % 8;
    const simple = ["從左往右", "從左上往右下", "從上往下", "從右上往左下", "從右往左", "從右下往左上", "從下往上", "從左下往右上"][w];
    const all = runs(m);
    const turn = (x, y) => Math.min((x - y + 8) % 8, (y - x + 8) % 8);
    // 起筆、收筆的小頓點不算；最後短短的一段往回走是鉤
    const end = all[all.length - 1];
    const body = all.filter((x) => x.len > Math.max(80, total * 0.17));
    const turns = [];
    for (const x of body) {
      const last = turns[turns.length - 1];
      if (last && turn(x.way, last.from) < 2) {
        if (x.len > last.len) last.way = x.way;
        last.len += x.len;
      } else turns.push({ from: x.way, way: x.way, len: x.len });
    }
    const hook = end && turns.length && !body.includes(end) && turn(end.way, turns[turns.length - 1].way) >= 3 && end.len > 36;
    if (turns.length < 2) return simple.length && !hook ? simple : `${turns.length ? WAY[turns[0].way].replace("往", "一路往") : simple}，最後勾起來`;
    return turns.slice(0, 4).map((x, i) => (i ? "再" : "先") + WAY[x.way]).join("，") + (hook ? "，最後勾起來" : "");
  }

  // ---------- 紀錄 ----------
  const GAP = [0, 1, 3, 7, 14, 30]; // 第幾級，過幾天再寫一次
  const LOG_DAYS = 120;
  const MINE_MAX = 60; // 最多幾組生字
  const MINE_CHARS = 40; // 一組最多幾個字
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
  const dayNo = (k) => {
    const [y, m, d] = k.split("-").map(Number);
    return Math.round(Date.UTC(y, m - 1, d) / 864e5);
  };
  const EMPTY = Object.freeze({ g: null, c: Object.freeze({}), mine: Object.freeze([]), log: Object.freeze([]) });
  const of = (s, sid) => {
    const w = s && obj(s.write) && own(s.write, sid) && obj(s.write[sid]) ? s.write[sid] : null;
    return w ? { g: Number.isInteger(w.g) ? w.g : null, c: obj(w.c) ? w.c : {}, mine: Array.isArray(w.mine) ? w.mine : [], log: Array.isArray(w.log) ? w.log : [] } : EMPTY;
  };
  function store(s, sid) {
    if (!s || !Array.isArray(s.students) || !s.students.some((x) => x.id === sid)) throw Error("找不到這個學生");
    if (!obj(s.write)) s.write = {};
    if (!own(s.write, sid) || !obj(s.write[sid])) s.write[sid] = {};
    const w = s.write[sid];
    if (!obj(w.c)) w.c = {};
    if (!Array.isArray(w.log)) w.log = [];
    return w;
  }
  // 自己寫完一個字：miss 是有幾筆重寫過，total 是這個字幾筆。筆畫越多，可以錯的越多；會寫的字過幾天再寫一次，一次比一次隔得久
  const allow = (total) => (total <= 3 ? 0 : total <= 8 ? 1 : total <= 15 ? 2 : 3);
  function record(s, sid, c, miss, total, now = new Date()) {
    if (typeof c !== "string" || Array.from(c).length !== 1) throw Error("一次記一個字");
    if (!Number.isInteger(total) || total < 1 || !Number.isInteger(miss) || miss < 0 || miss > total) throw Error("錯的筆數不對");
    const w = store(s, sid);
    const today = dayKey(now);
    const old = own(w.c, c) ? w.c[c] : [0, today, 0, 0];
    const ok = miss <= allow(total);
    let lv = old[0];
    if (!ok) lv = 0;
    else if (!old[2] || !old[0] || dayNo(today) - dayNo(old[1]) >= GAP[old[0]]) lv = Math.min(5, old[0] + 1);
    w.c[c] = [lv, today, Math.min(9999, old[2] + 1), Math.min(99, miss)];
    // 今天的那一筆不一定在最後：別台的日期可能比較晚（跨過半夜、日期被調過）
    const row = w.log.find((x) => x.d === today);
    if (row) {
      row.n++;
      if (!ok) row.w++;
    } else {
      w.log.push({ d: today, n: 1, w: ok ? 0 : 1 });
      w.log.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
      const oldest = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - LOG_DAYS + 1));
      w.log = w.log.filter((x) => x.d >= oldest).slice(-LOG_DAYS);
    }
    return { level: lv, ok, first: !old[2] };
  }
  // 一個字現在的樣子：new 沒寫過、again 上次沒寫好、due 該再寫一次、know 會寫了
  function stateOf(w, c, now = new Date()) {
    const r = own(w.c, c) ? w.c[c] : null;
    if (!r) return "new";
    if (r[0] === 0) return "again";
    return dayNo(dayKey(now)) - dayNo(r[1]) >= GAP[r[0]] ? "due" : "know";
  }
  const listOf = (s, sid, id) => {
    const set = L.WriteSets && L.WriteSets.get(id);
    if (set) return { id, title: set.title, grade: set.grade, chars: set.items.map((x) => x.c) };
    const m = of(s, sid).mine.find((x) => x.id === id);
    return m ? { id, title: m.t, grade: -1, chars: Array.from(m.w), mine: true } : null;
  };
  // 今天寫的字：先寫該複習的（最多 5 個），再從現在的年級、我的生字拿新的，一共 6 個
  function today(s, sid, now = new Date(), size = 6, grade = 1) {
    const w = of(s, sid);
    const key = dayKey(now);
    const wrote = Object.keys(w.c).filter((c) => w.c[c][1] === key);
    const due = Object.keys(w.c)
      .filter((c) => has(c) && w.c[c][1] !== key && ["due", "again"].includes(stateOf(w, c, now)))
      .sort((a, b) => w.c[a][0] - w.c[b][0] || (w.c[a][1] < w.c[b][1] ? -1 : 1));
    const pick = due.slice(0, size - 1);
    const seen = new Set(pick);
    const sets = [...w.mine.slice().reverse().map((m) => Array.from(m.w)), ...(L.WriteSets ? L.WriteSets.sets.filter((x) => x.grade === (w.g === null ? grade || 1 : w.g)).map((x) => x.items.map((y) => y.c)) : [])];
    for (const list of sets)
      for (const c of list) if (pick.length < size && !own(w.c, c) && !seen.has(c)) (seen.add(c), pick.push(c));
    return { chars: pick, due: due.length, wrote: wrote.length, done: wrote.length >= size };
  }
  const LIST_BREAK = /[\s,，、。；;：:．.・·\/|()（）「」『』]+/;
  // 打進來的生字：拿掉重複、不是國字的；分成有筆順的和還沒有筆順的
  function parseMine(text) {
    const all = Array.from(new Set(Array.from(String(text || "").normalize("NFC").replace(new RegExp(LIST_BREAK, "g"), ""))));
    const han = all.filter((c) => /[\u3400-\u9fff\uf900-\ufaff]/.test(c) || isZy(c));
    return { chars: han.filter(has), missing: han.filter((c) => !has(c)), other: all.filter((c) => !han.includes(c)) };
  }
  function saveMine(s, sid, id, title, chars) {
    const w = store(s, sid);
    const t = String(title || "").normalize("NFC").replace(/\s+/g, " ").trim();
    if (!t || Array.from(t).length > 20) throw Error("名稱要 1 到 20 個字。");
    const list = Array.from(chars).filter(has);
    if (!list.length) throw Error("還沒有可以練習的字。");
    if (list.length > MINE_CHARS) throw Error(`一組最多 ${MINE_CHARS} 個字，請分成兩組。`);
    if (!Array.isArray(w.mine)) w.mine = [];
    const old = w.mine.find((x) => x.id === id);
    if (old) Object.assign(old, { t, w: list.join("") });
    else {
      if (w.mine.length >= MINE_MAX) throw Error(`最多 ${MINE_MAX} 組，請先刪掉舊的。`);
      let n = 1;
      while (w.mine.some((x) => x.id === "m" + n)) n++;
      id = "m" + n;
      w.mine.push({ id, t, w: list.join("") });
    }
    return id;
  }
  function removeMine(s, sid, id) {
    const w = store(s, sid);
    if (Array.isArray(w.mine)) w.mine = w.mine.filter((x) => x.id !== id);
  }
  function setGrade(s, sid, n) {
    if (!Number.isInteger(n) || n < 0 || n > 6) throw Error("年級不對");
    store(s, sid).g = n;
  }
  // 家長週報：這幾天寫了幾次、會寫的字一共幾個、上次沒寫好的字
  function week(s, sid, keys) {
    const w = of(s, sid);
    const days = new Set(keys);
    const list = w.log.filter((x) => obj(x) && days.has(x.d));
    const cs = Object.keys(w.c);
    return {
      n: list.reduce((a, x) => a + x.n, 0),
      chars: cs.filter((c) => days.has(w.c[c][1])).length,
      know: cs.filter((c) => w.c[c][0] > 0).length,
      again: cs.filter((c) => w.c[c][0] === 0 && days.has(w.c[c][1])).slice(0, 12),
    };
  }
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：寫字紀錄" + m);
    };
    const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
    if (!obj(v)) bad("格式");
    for (const [sid, w] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!obj(w)) bad("格式");
      for (const k of Object.keys(w)) if (!["g", "c", "mine", "log"].includes(k)) bad("格式");
      if (w.g !== undefined && !int(w.g, 0, 6)) bad("年級");
      if (w.c !== undefined) {
        if (!obj(w.c) || Object.keys(w.c).length > 8000) bad("字");
        for (const [c, r] of Object.entries(w.c))
          if (Array.from(c).length !== 1 || !Array.isArray(r) || r.length !== 4 || !int(r[0], 0, 5) || !isDay(r[1]) || !int(r[2], 1, 9999) || !int(r[3], 0, 99)) bad("字");
      }
      if (w.mine !== undefined) {
        if (!Array.isArray(w.mine) || w.mine.length > MINE_MAX) bad("生字");
        const ids = new Set();
        for (const m of w.mine) {
          if (!obj(m) || Object.keys(m).length !== 3 || !/^m\d{1,4}$/.test(m.id) || ids.has(m.id)) bad("生字");
          if (typeof m.t !== "string" || !m.t.trim() || Array.from(m.t).length > 20) bad("生字");
          if (typeof m.w !== "string" || !int(Array.from(m.w).length, 1, MINE_CHARS)) bad("生字");
          ids.add(m.id);
        }
      }
      if (w.log !== undefined) {
        if (!Array.isArray(w.log) || w.log.length > LOG_DAYS) bad("每天的次數");
        for (const x of w.log) if (!obj(x) || Object.keys(x).length !== 3 || !isDay(x.d) || !int(x.n, 1, 99999) || !int(x.w, 0, x.n)) bad("每天的次數");
      }
    }
    return v;
  }

  L.Write = {
    ZY: Object.keys(ZY), GAP, allow, add, load, has, glyph, compare, judge, resample, wayText,
    of, record, stateOf, listOf, today, parseMine, saveMine, removeMine, setGrade, week, validateStore, dayKey,
  };
})(typeof window !== "undefined" ? window : globalThis);
