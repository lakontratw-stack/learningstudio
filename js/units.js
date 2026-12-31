(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 國小教室（2026-12-23）：一到六年級的國語、英語、生活、自然、社會。數學在數學實驗室。
  // 內容在 js/units-12.js、units-34.js、units-56.js；畫面在 js/units-ui.js；會動的圖在 js/units-scenes.js。這個檔案管內容的格式、功課表和紀錄。
  // 一個單元：{
  //   id, s: 科目（chi 國語、eng 英語、life 生活、sci 自然、soc 社會）, g: 年級, t: 名稱, q: 開頭的問題, k: [108 課綱的條目],
  //   c: [[小標, 內文]…]          看：三到四個重點
  //   no: [很多人以為, 其實是]     看：容易弄錯的地方
  //   v: [圖的名字, 參數]          看：可以動手的圖
  //   p: { sort: [類別…], i: [[東西, 第幾類]…] } 或 { order: [照順序…], q } 或 { pair: [[左, 右]…], q }   玩
  //   z: [[題目, [對的, 錯的, 錯的], 為什麼]…]   練：第一次考的 4 題。第一個選項是對的，畫面上會打散
  //   m: 同 z 的格式，8 題（可以沒有）             再來一次時換的題目：第 2 次考前 4 題，第 3 次考後 4 題，之後從 12 題裡換著考
  //   y: [問題, [檢查重點…], 參考的說法]          說
  // }
  // 紀錄：state.units[學生 id] = {
  //   g: 3,                                          上次看的年級
  //   u: { 單元: { d: 上次的日子, n: 讀完幾次, r: 最好一次答對幾題, t: 一共幾題, s: 自己說的話 } },
  //   q: { "n3-magnet#2": [級, 日子] },               答錯過的題目（編號：z 是 0–3，m 接著 4–11）：隔 1、3、7 天再考，連續答對三次就拿掉
  //   log: [{ d, u, r, n }]                          每一次的成績（最近 120 天）
  // }
  const DOC = "https://stv.naer.edu.tw/data/course_outline/";
  const SUBJECTS = {
    chi: { name: "國語", full: "國語文", src: DOC + "pta_18510_4703638_59125.pdf" },
    eng: { name: "英語", full: "英語文", src: DOC + "pta_18518_3555074_59836.pdf" },
    life: { name: "生活", full: "生活課程", src: DOC + "pta_18517_3170275_59692.pdf" },
    sci: { name: "自然", full: "自然科學", src: "https://www.naer.edu.tw/upload/1/16/doc/820/" + encodeURIComponent("十二年國民基本教育課程綱要國民中小學暨普通型高級中等校-自然科學領域.pdf") },
    soc: { name: "社會", full: "社會", src: "https://www.naer.edu.tw/upload/1/16/doc/819/" + encodeURIComponent("十二年國民基本教育課程綱要國民中小學暨普通型高級中等校-社會領域.pdf") },
  };
  const GRADE = ["", "一年級", "二年級", "三年級", "四年級", "五年級", "六年級"];
  const all = [];
  const byId = new Map();
  function add(list) {
    for (const u of list) {
      if (byId.has(u.id)) throw Error("單元代號重複：" + u.id);
      byId.set(u.id, u);
      all.push(u);
    }
  }
  const get = (id) => byId.get(id) || null;
  // 原本就有的單元，另外補上換的題目（js/units-2.js、js/units-5.js）
  function more(map) {
    for (const [id, m] of Object.entries(map)) {
      const u = get(id);
      if (!u || u.m) throw Error("沒有這個單元，或已經有換的題目：" + id);
      u.m = m;
    }
  }
  const byGrade = (n) => all.filter((u) => u.g === n);

  // ---------- 題目庫：同一個單元再來一次，考的題目不一樣（2026-12-24） ----------
  const ROUND = 4;
  const bank = (u) => (u.m ? u.z.concat(u.m) : u.z);
  // 固定的打散：同一個單元、同一輪，每次打開都一樣；換一輪就不一樣
  function mixed(n, seed) {
    const list = Array.from({ length: n }, (_, i) => i);
    let a = seed >>> 0;
    for (let i = n - 1; i > 0; i--) {
      a = (Math.imul(a ^ (a >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0;
      const j = a % (i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  // 第 n 次來（0 是第一次）考哪 4 題，回傳題目庫裡的編號。整個題目庫考過一遍以後，每一輪重新分組
  function round(u, n) {
    const size = bank(u).length,
      sets = Math.floor(size / ROUND),
      lap = Math.floor(n / sets),
      at = (n % sets) * ROUND;
    const order = lap ? mixed(size, Array.from(u.id).reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0), lap * 7919)) : Array.from({ length: size }, (_, i) => i);
    return order.slice(at, at + ROUND);
  }
  const roundsOf = (s, sid, id) => {
    const r = of(s, sid).u[id];
    return r && Number.isInteger(r.n) ? r.n : 0;
  };

  // ---------- 功課表：星期一到五，每天幾節。數學每天一節（到數學實驗室），排不滿的節數寫字 ----------
  // 一個星期最多 15 個單元；多的排成兩個星期，每一科各分一半
  const weeks = (n) => Math.max(1, Math.ceil(byGrade(n).length / 15));
  function weekUnits(n, week) {
    const w = weeks(n);
    if (w === 1) return byGrade(n);
    const bySubject = {};
    for (const u of byGrade(n)) (bySubject[u.s] = bySubject[u.s] || []).push(u);
    return Object.values(bySubject).flatMap((list) => {
      const cut = (k) => Math.round((list.length * k) / w);
      return list.slice(cut(week), cut(week + 1));
    });
  }
  function timetable(n, week = 0) {
    const left = {};
    const list = weekUnits(n, week);
    for (const u of list) (left[u.s] = left[u.s] || []).push(u.id);
    const count = list.length;
    const rows = Math.ceil(count / 5);
    const days = Array.from({ length: 5 }, () => []);
    const hand = count % 5 !== 0; // 單元沒有剛好排滿：空的那一節寫字
    for (let r = 0; r < rows; r++)
      for (let d = 0; d < 5; d++) {
        const day = days[d];
        const used = new Set(day.map((x) => (x.id ? get(x.id).s : "")));
        const free = Object.keys(left).filter((s) => left[s].length);
        const pick = free.filter((s) => !used.has(s)).sort((a, b) => left[b].length - left[a].length)[0] || free.sort((a, b) => left[b].length - left[a].length)[0];
        if (pick) day.push({ kind: "unit", id: left[pick].shift() });
        else day.push({ kind: "write" });
      }
    days.forEach((day, d) => day.unshift(!hand && d === 4 ? { kind: "write" } : { kind: "math" }));
    return days;
  }

  // ---------- 紀錄 ----------
  const GAP = [1, 3, 7];
  const LOG_DAYS = 120;
  const LOG_MAX = 600;
  const SAY_MAX = 400;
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
  const isId = (u) => typeof u === "string" && /^[a-z0-9][a-z0-9-]{0,39}$/.test(u);
  const of = (s, sid) => {
    const w = s && obj(s.units) && own(s.units, sid) && obj(s.units[sid]) ? s.units[sid] : null;
    return { g: w && Number.isInteger(w.g) ? w.g : null, u: w && obj(w.u) ? w.u : {}, q: w && obj(w.q) ? w.q : {}, log: w && Array.isArray(w.log) ? w.log : [] };
  };
  function store(s, sid) {
    if (!s || !Array.isArray(s.students) || !s.students.some((x) => x.id === sid)) throw Error("找不到這個學生");
    if (!obj(s.units)) s.units = {};
    if (!own(s.units, sid) || !obj(s.units[sid])) s.units[sid] = {};
    const w = s.units[sid];
    if (!obj(w.u)) w.u = {};
    if (!obj(w.q)) w.q = {};
    if (!Array.isArray(w.log)) w.log = [];
    return w;
  }
  const clip = (t) => Array.from(String(t || "").normalize("NFC").trim()).slice(0, SAY_MAX).join("");
  function setGrade(s, sid, n) {
    if (!Number.isInteger(n) || n < 1 || n > 6) throw Error("年級不對");
    store(s, sid).g = n;
  }
  // 讀完一個單元：right 答對幾題（第一次就答對的），wrong 是答錯的題目編號，say 是孩子自己說的話，
  // exam 是第一次教說說，他考幾分（0、50、100；沒有教就不記）
  function finish(s, sid, id, { right, total, wrong = [], say = "", exam }, now = new Date()) {
    const u = get(id);
    if (!u) throw Error("找不到這個單元");
    if (!Number.isInteger(right) || !Number.isInteger(total) || total !== ROUND || right < 0 || right > total) throw Error("成績不對");
    if (exam !== undefined && !(Number.isInteger(exam) && exam >= 0 && exam <= 100)) throw Error("說說的分數不對");
    const w = store(s, sid);
    const today = dayKey(now);
    const old = own(w.u, id) ? w.u[id] : null;
    const best = old && old.r > right ? old.r : right;
    const text = clip(say) || (old ? old.s : "") || "";
    w.u[id] = { d: today, n: Math.min(999, (old ? old.n : 0) + 1), r: best, t: total, s: text };
    // 說說的分數：留最好的一次
    const taught = Math.max(exam === undefined ? -1 : exam, old && Number.isInteger(old.e) ? old.e : -1);
    if (taught >= 0) w.u[id].e = taught;
    for (const k of wrong) if (Number.isInteger(k) && k >= 0 && k < bank(u).length) w.q[`${id}#${k}`] = [0, today];
    w.log.push({ d: today, u: id, r: right, n: total });
    w.log.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
    const oldest = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - LOG_DAYS + 1));
    w.log = w.log.filter((x) => x.d >= oldest).slice(-LOG_MAX);
    if (L.Pal && right < total) L.Pal.note(s, sid, { w: total - right }, now); // 第一次答錯幾題（家長看得到後來有沒有再試）
    return { first: !old, best: !old || right > old.r };
  }
  // 自己說的話：寫到一半先存著（讀完以後才算紀錄）
  const question = (key) => {
    const [id, k] = String(key).split("#");
    const u = get(id);
    const z = u ? bank(u)[Number(k)] : null;
    return z ? { key, unit: u, k: Number(k), z } : null;
  };
  // 今天要再考一次的題目
  function due(s, sid, now = new Date()) {
    const w = of(s, sid);
    const t = dayNo(dayKey(now));
    return Object.keys(w.q)
      .filter((k) => question(k) && t - dayNo(w.q[k][1]) >= GAP[w.q[k][0]])
      .sort((a, b) => dayNo(w.q[a][1]) - dayNo(w.q[b][1]) || (a < b ? -1 : 1));
  }
  function review(s, sid, key, ok, now = new Date()) {
    const w = store(s, sid);
    if (!own(w.q, key)) return null;
    const lv = ok ? w.q[key][0] + 1 : 0;
    if (lv === 1 && L.Pal) L.Pal.note(s, sid, { f: 1 }, now); // 以前答錯，今天答對了
    if (lv >= GAP.length) {
      delete w.q[key];
      return { done: true };
    }
    w.q[key] = [lv, dayKey(now)];
    return { done: false, days: GAP[lv] };
  }
  // 現在讀到第幾個星期：還有單元沒讀的第一個星期
  function weekAt(s, sid, n) {
    const w = of(s, sid);
    for (let k = 0; k < weeks(n); k++) if (weekUnits(n, k).some((u) => !own(w.u, u.id))) return k;
    return 0;
  }
  // 今天建議讀哪一個：先看今天的功課表，都讀過了就找這個年級還沒讀的
  function next(s, sid, n, now = new Date()) {
    const w = of(s, sid);
    const fresh = (id) => !own(w.u, id);
    const day = now.getDay();
    const table = timetable(n, weekAt(s, sid, n));
    const today = day >= 1 && day <= 5 ? table[day - 1].filter((x) => x.kind === "unit").map((x) => x.id) : [];
    const rest = table.flat().filter((x) => x.kind === "unit").map((x) => x.id);
    const id = today.find(fresh) || rest.find(fresh) || null;
    return id ? get(id) : null;
  }
  // 全部讀過了：挑次數最少、最久沒看的一個再來一次（只挑有換題目的）
  function again(s, sid, n, now = new Date()) {
    const w = of(s, sid),
      today = dayKey(now);
    const list = byGrade(n).filter((u) => u.m && own(w.u, u.id) && w.u[u.id].d !== today);
    list.sort((a, b) => w.u[a.id].n - w.u[b.id].n || (w.u[a.id].d < w.u[b.id].d ? -1 : w.u[a.id].d > w.u[b.id].d ? 1 : 0));
    return list[0] || null;
  }
  // 這幾天讀了哪些單元（家長週報）
  function week(s, sid, keys) {
    const w = of(s, sid);
    const days = new Set(keys);
    const list = w.log.filter((x) => obj(x) && days.has(x.d));
    const seen = new Map();
    for (const x of list) {
      const u = get(x.u);
      const e = seen.get(x.u) || { id: x.u, title: u ? u.t : x.u, subject: u ? SUBJECTS[u.s].name : "", grade: u ? u.g : 0, tries: 0, r: 0, n: x.n };
      e.tries++;
      if (x.r >= e.r) (e.r = x.r), (e.n = x.n);
      seen.set(x.u, e);
    }
    const units = Array.from(seen.values());
    const said = units.map((x) => ({ title: x.title, text: own(w.u, x.id) ? w.u[x.id].s : "" })).filter((x) => x.text);
    // 教說說：這週讀的單元裡教過幾個、第一次就教對的有幾個、還可以再教一次的是哪幾個
    const taught = units.filter((x) => own(w.u, x.id) && Number.isInteger(w.u[x.id].e)).map((x) => ({ title: x.title, e: w.u[x.id].e }));
    const teach = taught.length ? { n: taught.length, full: taught.filter((x) => x.e === 100).length, again: taught.filter((x) => x.e < 100).map((x) => x.title) } : null;
    return { n: units.length, right: units.reduce((a, x) => a + x.r, 0), total: units.reduce((a, x) => a + x.n, 0), units, said: said[said.length - 1] || null, teach };
  }
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：國小教室紀錄" + m);
    };
    const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
    const keys = (o, list) => Object.keys(o).length === list.length && list.every((k) => own(o, k));
    if (!obj(v)) bad("格式");
    for (const [sid, w] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!obj(w)) bad("格式");
      for (const k of Object.keys(w)) if (!["g", "u", "q", "log"].includes(k)) bad("格式");
      if (w.g !== undefined && !int(w.g, 1, 6)) bad("年級");
      if (w.u !== undefined) {
        if (!obj(w.u)) bad("單元");
        for (const [id, x] of Object.entries(w.u))
          if (!isId(id) || !obj(x) || !keys(x, own(x, "e") ? ["d", "n", "r", "t", "s", "e"] : ["d", "n", "r", "t", "s"]) || (own(x, "e") && !int(x.e, 0, 100)) || !isDay(x.d) || !int(x.n, 1, 999) || !int(x.t, 1, 20) || !int(x.r, 0, x.t) || typeof x.s !== "string" || Array.from(x.s).length > SAY_MAX) bad("單元");
      }
      if (w.q !== undefined) {
        if (!obj(w.q)) bad("題目");
        for (const [k, x] of Object.entries(w.q)) {
          const [id, n, more] = k.split("#");
          if (more !== undefined || !isId(id) || !/^\d{1,2}$/.test(n || "") || !Array.isArray(x) || x.length !== 2 || !int(x[0], 0, GAP.length - 1) || !isDay(x[1])) bad("題目");
        }
      }
      if (w.log !== undefined) {
        if (!Array.isArray(w.log) || w.log.length > LOG_MAX) bad("成績");
        for (const x of w.log) if (!obj(x) || !keys(x, ["d", "u", "r", "n"]) || !isDay(x.d) || !isId(x.u) || !int(x.n, 1, 20) || !int(x.r, 0, x.n)) bad("成績");
      }
    }
    return v;
  }

  // ---------- 內容檢查（測試用）：格式、重複、題目出得好不好 ----------
  function check(u) {
    const out = [];
    const bad = (m) => out.push(`${u.id}：${m}`);
    const len = (t) => Array.from(String(t)).length;
    if (!SUBJECTS[u.s]) bad("科目");
    if (!(u.g >= 1 && u.g <= 6)) bad("年級");
    if (!u.t || len(u.t) > 26) bad("名稱太長");
    if (!u.q) bad("沒有開頭的問題");
    if (!Array.isArray(u.k)) bad("課綱條目");
    if (u.s !== "eng" && !u.k.length) bad("沒有課綱條目");
    const roman = u.s === "life" ? /^[A-F]-I-\d$/ : /^[A-I]N?[a-g]?-[ⅠⅡⅢ]-\d{1,2}$/i;
    for (const k of u.k) if (!roman.test(k)) bad("條目格式 " + k);
    if (u.c.length < 3 || u.c.length > 4) bad("重點要 3–4 個");
    if (u.no.length !== 2) bad("容易弄錯的地方");
    if (!Array.isArray(u.v) || !u.v[0]) bad("沒有圖");
    const p = u.p;
    if (p.sort) {
      if (p.i.length < 5) bad("分類太少");
      p.i.forEach(([, c]) => c >= 0 && c < p.sort.length || bad("分類編號"));
      p.sort.forEach((_, c) => p.i.some((x) => x[1] === c) || bad("有一類是空的"));
      if (new Set(p.i.map((x) => x[0])).size !== p.i.length) bad("分類有重複");
    } else if (p.order) {
      if (p.order.length < 4 || new Set(p.order).size !== p.order.length) bad("順序");
    } else if (p.pair) {
      if (p.pair.length < 4) bad("配對太少");
      if (new Set(p.pair.map((x) => x[1])).size !== p.pair.length) bad("配對的右邊重複");
    } else bad("沒有遊戲");
    if (u.z.length !== ROUND) bad("要 4 題");
    if (u.m && u.m.length !== ROUND * 2) bad("換的題目要 8 題");
    if (new Set(bank(u).map((x) => x[0])).size !== bank(u).length) bad("題目重複");
    bank(u).forEach(([t, o, why], i) => {
      if (!t || !why) bad(`第 ${i + 1} 題缺題目或說明`);
      if (o.length !== 3 || new Set(o).size !== 3) bad(`第 ${i + 1} 題選項`);
    });
    if (u.y.length !== 3 || u.y[1].length < 2 || !u.y[2]) bad("說");
    return out;
  }
  // ---------- 標注音的時候（畫面共用）：E 是跳脫字元的函式 ----------
  // 解說裡用 {重} 包起來的字不標注音：正在講它有兩種念法，標其中一種會和文字打架
  const zyPlain = (t, E) => E(t).replace(/\{([^{}]+)\}/g, '<span class="no-zy">$1</span>');
  // 考注音的單元（u.nz）：引號裡的字、一兩個字的選項不標注音，不然答案就寫在旁邊了
  const zyText = (t, u, E) =>
    !u || !u.nz ? E(t) : Array.from(t).length <= 2 ? `<span class="no-zy">${E(t)}</span>` : E(t).replace(/「([^」]*)」/g, '「<span class="no-zy">$1</span>」');
  const isEnglish = (t) => !/[\u3400-\u9fff\u3105-\u312f]/.test(t) && /[A-Za-z]{2}/.test(t);

  L.Units = {
    zyPlain, zyText, isEnglish, SUBJECTS, GRADE, GAP, SAY_MAX, all, add, more, get, byGrade, ROUND, bank, round, roundsOf, weeks, weekUnits, weekAt, timetable, of, setGrade, finish, question, due, review, next, again, week, validateStore, check, dayKey };
})(typeof window !== "undefined" ? window : globalThis);
