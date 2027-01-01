/* 由 tools/build.cjs 接起來的，請改原本的檔，不要改這個。授權見各檔和 LICENSE.txt */
/* ---- js/bag/check.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：檢查教材包（2027-01-01）
  // 教材包是一個 JSON 檔（家長放進來的、家裡的雲端傳來的、Mac 上教材資料夾裡的），不是程式的一部分，所以每一格都看過才用：
  // 型別、長度、數量不對就不收；不認得的欄位丟掉。內容全部當成文字，畫面上一律先轉義。
  // 格式說明在 docs/bag-2027-01-01.md；做教材包的工具是 tools/bag/build.cjs（也用這個檔檢查）。
  const FMT = 1,
    BIG = 40e6; // 一包最多 40 MB
  const SUBJECT = { chi: "國語", math: "數學", eng: "英語", life: "生活", sci: "自然", soc: "社會", all: "綜合" };
  const EXAM = ["", "期中考", "期末考", "小考", "平常"];
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const one = (s) => Array.from(s).length;
  const ZY = /^˙?[ㄅ-ㄩ]{1,3}[ˊˇˋ]?$/;
  // 填數字的答案寫成同一個樣子：全形的數字換半形，前面多的 0 不算（07 和 7 一樣）
  const numOf = (s) => String(s).trim().replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/[．]/g, ".").replace(/[：]/g, ":").replace(/[／]/g, "/").replace(/>/g, "＞").replace(/</g, "＜").replace(/=/g, "＝").replace(/\+/g, "＋").replace(/-/g, "－").replace(/^0+(?=\d)/, "");
  function check(raw) {
    let at = "";
    const bad = (m) => { throw Error(`教材包的內容不對：${at ? at + "，" : ""}${m}`); };
    const str = (v, max, name, min = 1) => { if (typeof v !== "string") bad(`${name}要是文字`); const s = v.normalize("NFC").replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ""); if (one(s) > max) bad(`${name}太長`); if (one(s.trim()) < min) bad(`缺少${name}`); return s; };
    const opt = (v, max, name) => (v === undefined || v === "" ? "" : str(v, max, name));
    const int = (v, a, b, name) => { if (!Number.isInteger(v) || v < a || v > b) bad(`${name}要是 ${a} 到 ${b} 的整數`); return v; };
    const list = (v, a, b, name) => { if (!Array.isArray(v)) bad(`${name}要是一串`); if (v.length < a || v.length > b) bad(`${name}要有 ${a} 到 ${b} 個`); return v; };
    const maybe = (v, b, name) => (v === undefined ? [] : list(v, 0, b, name));
    const zy = (v, name) => { if (typeof v !== "string" || !ZY.test(v)) bad(`${name}的注音不對`); return v; };
    if (!obj(raw)) bad("不是教材包");
    if (raw.kind !== "ls-bag") bad("不是教材包");
    if (!Number.isInteger(raw.fmt)) bad("沒有寫格式");
    if (raw.fmt > FMT) throw Error("這個教材包是新的格式，請先更新 Learning Studio");

    // 圖的名字（pics 裡有 f 的那幾張：從課本剪下來的鐘面、圖形、統計表……）
    const figName = (v) => (typeof v === "string" && /^[0-9a-z\u3400-\u9fff_-]{1,24}$/i.test(v) ? v : bad("圖的名字不對"));

    // ---------- 題目 ----------
    // 選一選 ["題目", ["對的", "錯的", …], "為什麼", "圖的名字"]；其他的看下面每一種，也都可以有 fig: "圖的名字"
    function ask(q) {
      if (Array.isArray(q)) {
        const o = list(q[1], 2, 4, "選項").map((x) => str(x, 60, "選項"));
        if (new Set(o).size !== o.length) bad("有兩個選項一樣");
        return [str(q[0], 160, "題目"), o, opt(q[2], 160, "為什麼"), ...(q[3] ? [figName(q[3])] : [])];
      }
      if (!obj(q)) bad("題目的寫法不對");
      const r = kind(q);
      return q.fig ? { ...r, fig: figName(q.fig) } : r;
    }
    function kind(q) {
      // 填數字：□ 是要填的格子。答案可以是數字，也可以是 ＞ ＜ ＝ ＋ － × ÷
      if (q.n) { const n = str(q.n, 160, "填數字的題目"), a = list(q.a, 1, 8, "答案").map((y) => { const t = numOf(str(y, 8, "答案")); return /^(?:[0-9]+(?:[.:/][0-9]+)?|[＋－×÷＞＜＝])$/.test(t) ? t : bad(`答案「${t}」要是數字或 ＋－×÷＞＜＝`); }); if (n.split("□").length - 1 !== a.length) bad("要填的格子和答案數量不一樣"); return { n, a, q: opt(q.q, 80, "題目"), why: opt(q.why, 160, "為什麼"), ...(q.al ? { al: list(q.al, 1, 6, "別的答案").map((x) => list(x, a.length, a.length, "別的答案").map((y) => numOf(str(y, 8, "別的答案")))) } : {}) }; }
      if (q.s) { const s = list(q.s, 2, 4, "分類").map((x) => [str(x[0], 24, "類別"), list(x[1], 1, 8, "分類的東西").map((y) => str(y, 24, "分類的東西"))]); if (new Set(s.flatMap((x) => x[1])).size !== s.reduce((a, x) => a + x[1].length, 0)) bad("同一樣東西放在兩類"); return { s, q: str(q.q, 80, "題目"), ...(q.nz ? { nz: 1 } : {}) }; }
      if (q.p) { const p = list(q.p, 2, 7, "配對").map((x) => [str(x[0], 60, "配對的左邊"), str(x[1], 60, "配對的右邊")]); if (new Set(p.map((x) => x[1])).size !== p.length) bad("配對的右邊有兩個一樣"); return { p, q: str(q.q, 80, "題目"), ...(q.nz ? { nz: 1 } : {}) }; }
      if (q.o) { const o = list(q.o, 2, 8, "要排的").map((x) => str(x, 60, "要排的")); return { o, q: str(q.q, 80, "題目"), ...(q.ev ? { ev: 1 } : {}), ...(q.or ? { or: list(q.or, 1, 6, "別的排法").map((x) => { if (list(x, o.length, o.length, "別的排法").slice().sort().join("|") !== o.slice().sort().join("|")) bad("別的排法和原來的不一樣"); return x.map(String); }) } : {}) }; }
      if (q.b) { const b = list(q.b, 2, 8, "詞庫").map((x) => str(x, 12, "詞庫")); return { b, i: list(q.i, 1, 10, "填空").map((x) => { const t = str(x[0], 80, "填空"); if (!t.includes("（）")) bad("填空的句子要有（）"); if (!b.includes(x[1])) bad("填空的答案不在詞庫裡"); return [t, x[1]]; }), q: str(q.q, 80, "題目") }; }
      if (q.x) { const x = str(q.x, 40, "找錯字的句子"), w = list(q.w, 2, 4, "選項").map((y) => str(y, 1, "選項")); int(q.at, 0, one(x) - 1, "第幾個字"); if (!w.includes(q.to)) bad("找錯字的答案不在選項裡"); if (Array.from(x)[q.at] === q.to) bad("找錯字的那個字沒有寫錯"); return { x, at: q.at, to: q.to, w, q: str(q.q, 80, "題目"), why: opt(q.why, 160, "為什麼") }; }
      if (q.m) { const m = str(q.m, 80, "標點的句子"), a = list(q.a, 1, 5, "標點").map((y) => str(y, 2, "標點")); if (m.split("□").length - 1 !== a.length) bad("標點的格子和答案數量不一樣"); return { m, a, q: str(q.q, 80, "題目"), why: opt(q.why, 160, "為什麼"), ...(q.al ? { al: list(q.al, a.length, a.length, "也可以的標點").map((y) => opt(y, 6, "也可以的標點")) } : {}) }; }
      if (q.y) return { y: str(q.y, 120, "造句的題目"), k: list(q.k, 1, 5, "檢查點").map((x) => str(x, 40, "檢查點")), e: list(q.e, 1, 4, "參考").map((x) => str(x, 160, "參考")) };
      if (q.slot) { if (!["letter", "envV", "envH"].includes(q.slot)) bad("沒有這種格子"); return { slot: q.slot, q: str(q.q, 80, "題目") }; }
      return bad("沒有這種題目");
    }
    const asks = (v, max, name) => maybe(v, max, name).map((q, i) => { const was = at; at = `${was}${name}第 ${i + 1} 個`; const r = ask(q); at = was; return r; });

    // ---------- 一課 ----------
    function lesson(l, i) {
      at = `第 ${i + 1} 課`;
      if (!obj(l)) bad("寫法不對");
      const id = str(l.id, 6, "編號");
      if (!/^[0-9a-z]{1,6}$/.test(id)) bad("編號只能用數字和小寫英文");
      const out = { id, n: str(l.n, 12, "第幾課"), t: str(l.t, 40, "課名"), by: opt(l.by, 30, "作者"), form: opt(l.form, 12, "文體"), gist: opt(l.gist, 200, "大意"), say: opt(l.say, 200, "想說的事") };
      if (l.p !== undefined) out.p = list(l.p, 2, 2, "頁碼").map((x) => int(x, 1, 999, "頁碼"));
      if (l.art !== undefined) out.art = str(l.art, 24, "小圖");
      out.text = maybe(l.text, 60, "課文").map((p) => ({ pg: p.pg === undefined ? 0 : int(p.pg, 0, 999, "頁碼"), l: list(p.l, 1, 40, "課文的一段").map((x) => str(x, 300, "課文")), m: opt(p.m, 80, "段落大意"), ...(p.nop ? { nop: 1 } : {}) }));
      out.chars = maybe(l.chars, 40, "生字").map((c) => { const was = at; at += `生字「${c && c[0]}」`; if (!Array.isArray(c) || c.length < 6) bad("寫法不對"); const r = [str(c[0], 1, "字"), zy(c[1], "字"), str(c[2], 1, "部首"), int(c[3], 0, 40, "部首以外的筆畫"), int(c[4], 1, 48, "筆畫"), list(c[5], 1, 6, "詞").map((x) => str(x, 10, "詞")), maybe(c[6], 6, "容易弄錯的部首").map((x) => str(x, 1, "部首")), maybe(c[7], 6, "像的字").map((x) => str(x, 1, "像的字")), opt(c[8], 80, "提醒")]; if (r[7].includes(r[0]) || r[6].includes(r[2])) bad("選錯的裡面有對的"); at = was; return r; });
      if (new Set(out.chars.map((c) => c[0])).size !== out.chars.length) bad("有兩個一樣的生字");
      out.seen = maybe(l.seen, 20, "認讀字").map((c) => [str(c[0], 1, "字"), zy(c[1], "字"), list(c[2], 1, 6, "詞").map((x) => str(x, 10, "詞"))]);
      out.words = maybe(l.words, 60, "詞語").map((x) => [str(x[0], 16, "詞語"), str(x[1], 80, "解釋"), opt(x[2], 80, "例句")]);
      if (new Set(out.words.map((x) => x[0])).size !== out.words.length) bad("有兩個一樣的詞語");
      out.focus = maybe(l.focus, 10, "重點").map((f, k) => { const was = at; at += `重點第 ${k + 1} 個`; const r = { t: str(f.t, 40, "重點"), k: opt(f.k, 4, "種類"), say: list(f.say, 1, 8, "重點的說明").map((x) => str(x, 120, "重點的說明")), mind: opt(f.mind, 120, "小心"), ex: maybe(f.ex, 6, "例子").map((x) => list(x, 1, 3, "例子").map((y) => str(y, 80, "例子"))), do: asks(f.do, 8, "練習") }; for (const q of ["hand", "boat", "letter", "env"]) if (f[q]) r[q] = 1; if (f.pic !== undefined) r.pic = list(f.pic, 1, 3, "重點的圖").map((x) => str(x, 60, "重點的圖")); if (f.fig !== undefined) r.fig = list(f.fig, 1, 3, "重點的圖").map(figName); if (f.zi !== undefined) r.zi = list(f.zi, 1, 8, "重點的大字").map((x) => { if (!/^(?:[\u3400-\u9fff]\d{1,2}-\d{1,2}(?: (?=.)|$)){0,5}$/.test(x)) bad(`重點的大字「${x}」要寫成 裙1-5 襪1-5`); return x; }); at = was; return r; });
      out.q = asks(l.q, 40, "題目");
      out.hz = maybe(l.hz, 40, "看注音寫國字").map((x) => { const s = str(x, 60, "句子"), m = [...s.matchAll(/（(.)）/gu)]; if (!m.length || /（[^）]?[^）][^）]+）/u.test(s)) bad(`「${s}」的格子不對`); return s; });
      out.zy = maybe(l.zy, 40, "寫注音").map((x) => { const s = str(x, 60, "句子"); if ((s.match(/【.】/gu) || []).length !== 1) bad(`「${s}」要有一個【】`); return s; });
      // 出選擇題用的：意思差不多的詞不放在一起；放進句子也說得通的字不當選項
      if (l.near !== undefined) out.near = list(l.near, 0, 20, "意思差不多的詞").map((x) => list(x, 2, 8, "意思差不多的詞").map((y) => str(y, 16, "意思差不多的詞")));
      if (l.no !== undefined) { if (!obj(l.no) || Object.keys(l.no).length > 40) bad("不能當選項的字不對"); out.no = Object.fromEntries(Object.entries(l.no).map(([k, v]) => [str(k, 1, "字"), str(v, 12, "不能當選項的字")])); }
      if (l.book !== undefined) out.book = book(l.book);
      return out;
    }
    // 立體書：[{ s: 佈景, x: [句子], i: [[圖, 左右, 前後, 多高, {…}]], o: { fx, light, amb } }]，圖的名字在 js/bag/art.js 和 js/story-art.js
    function book(b) {
      if (!obj(b)) bad("立體書的寫法不對");
      const num = (v, a, c, name) => { if (typeof v !== "number" || !(v >= a && v <= c)) bad(`${name}不對`); return v; };
      const deep = (o, keys) => { const r = {}; if (o === undefined) return r; if (!obj(o)) bad("立體書的寫法不對"); for (const k of keys) if (o[k] !== undefined) { const v = o[k]; if (typeof v === "number") r[k] = num(v, -20, 20, k); else if (typeof v === "string") r[k] = str(v, 60, k); else if (v === true) r[k] = true; else if (k === "fx") r[k] = list(v, 1, 3, k).map((x) => str(x, 12, k)); else bad(`${k}不對`); } return r; };
      const c = obj(b.c) ? b.c : bad("立體書沒有封面");
      return {
        c: { bg: /^#[0-9a-f]{6}$/i.test(c.bg) ? c.bg : bad("封面的顏色不對"), fg: /^#[0-9a-f]{6}$/i.test(c.fg) ? c.fg : bad("封面的顏色不對"), deco: opt(c.deco, 12, "封面的花樣"), ...(c.ink ? { ink: 1 } : {}), items: list(c.items, 1, 8, "封面的圖").map((x) => [str(x[0], 60, "圖"), num(x[1], -100, 700, "位置"), num(x[2], -100, 700, "位置"), num(x[3], 10, 700, "大小")]) },
        a: list(b.a, 1, 30, "立體書的頁").map((p) => ({ s: str(p.s, 24, "佈景"), x: list(p.x, 1, 6, "立體書的句子").map((y) => str(y, 200, "立體書的句子")), i: list(p.i, 0, 24, "立體書的圖").map((x) => [str(x[0], 80, "圖"), num(x[1], -6, 6, "位置"), num(x[2], -6, 6, "位置"), num(x[3], 0.05, 6, "大小"), deep(x[4], ["say", "y", "sway", "bob", "glow", "flip", "drag", "on"])]), o: deep(p.o, ["fx", "light", "amb"]) })),
      };
    }

    // ---------- 整包 ----------
    const id = str(raw.id, 40, "編號");
    if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(id)) bad("編號只能用小寫英文、數字和 -");
    const out = {
      fmt: FMT, kind: "ls-bag", id, v: int(raw.v, 1, 99999, "第幾版"), made: opt(raw.made, 10, "日期"),
      title: str(raw.title, 20, "名稱"), subject: Object.prototype.hasOwnProperty.call(SUBJECT, raw.subject) ? raw.subject : bad("沒有這個科目"),
      grade: int(raw.grade, 1, 6, "年級"), term: int(raw.term, 1, 2, "學期"), exam: EXAM.includes(raw.exam || "") ? raw.exam || "" : bad("沒有這種考試"),
      from: opt(raw.from, 12, "哪一家"), range: opt(raw.range, 60, "範圍"), note: opt(raw.note, 300, "說明"), tone: /^#[0-9a-f]{6}$/i.test(raw.tone || "") ? raw.tone : "#2f6f8f",
    };
    if (raw.font !== undefined && raw.font !== "") { if (typeof raw.font !== "string" || raw.font.length > 4e6 || !/^[A-Za-z0-9+/]+=*$/.test(raw.font)) bad("字型不對"); out.font = raw.font; }
    out.say = maybe(raw.say, 400, "念法").map((x) => { const w = str(x[0], 16, "念法"), z = str(x[1], 120, "念法").split(" "); if (z.length !== one(w)) bad(`「${w}」的注音數量不對`); z.forEach((y) => zy(y, `「${w}」`)); return [w, z.join(" ")]; });
    out.lessons = list(raw.lessons, 1, 40, "課").map(lesson);
    at = "";
    if (new Set(out.lessons.map((l) => l.id)).size !== out.lessons.length) bad("有兩課的編號一樣");
    out.reads = maybe(raw.reads, 40, "課外閱讀").map((r, i) => { at = `課外閱讀第 ${i + 1} 篇`; const id2 = str(r.id, 6, "編號"); if (!/^r[0-9a-z]{1,5}$/.test(id2)) bad("編號不對"); const x = { id: id2, t: str(r.t, 40, "題目"), k: opt(r.k, 12, "文體"), x: list(r.x, 1, 20, "短文").map((y) => str(y, 400, "短文")), q: asks(r.q, 10, "題目"), ...(r.letter ? { letter: 1 } : {}), ...(r.table ? { table: 1 } : {}) }; at = ""; return x; });
    // 照片：課本的一整頁（p 頁碼）、題目用的圖（f 名字、t 圖裡有什麼：念給看不到圖的人聽）
    out.pics = maybe(raw.pics, 300, "照片").map((p) => { const d = p && p.d; if (typeof d !== "string" || d.length > 6e6 || !/^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(d)) bad("照片不對"); return { ...(p.f ? { f: figName(p.f), t: opt(p.t, 160, "圖的說明") } : { p: list(p.p, 1, 2, "頁碼").map((x) => int(x, 1, 999, "頁碼")) }), w: int(p.w, 20, 8000, "照片的寬"), h: int(p.h, 20, 8000, "照片的高"), d }; });
    if (new Set(out.pics.filter((p) => p.f).map((p) => p.f)).size !== out.pics.filter((p) => p.f).length) bad("有兩張圖的名字一樣");
    return out;
  }
  // 一段文字（檔案的內容）→ 檢查過的教材包
  function parse(text) {
    if (typeof text !== "string" || text.length > BIG) throw Error("這個檔案太大了，不是教材包");
    let v;
    try { v = JSON.parse(text); } catch (_) { throw Error("這個檔案打不開，不是教材包"); }
    return check(v);
  }
  L.BagCheck = { FMT, SUBJECT, EXAM, check, parse, numOf };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/make.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：出題（2027-01-01）
  // 教材包裡的字、詞、重點、題目 → 一題一題、一張一張考卷。同一題的編號永遠一樣（紀錄才對得起來）；
  // 同一回的考卷每次打開都一樣（印出來的、平板上的是同一張），每一回考不一樣的字，五回把生字考完一輪。
  const fnv = (s) => { let h = 0x811c9dc5; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
  const code = (s) => (fnv(s).toString(36) + fnv("." + s).toString(36)).slice(0, 7);
  // 有種子的亂數（mulberry32）
  function rng(seed) {
    let a = typeof seed === "number" ? seed >>> 0 : fnv(seed);
    return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const shuffle = (list, r) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 第 n 回拿第 n 份：每一輪都先重新洗牌，拿完一輪才會重複
  function deal(list, n, each, seed) {
    if (!list.length) return [];
    const out = [];
    let at = (n - 1) * each;
    while (out.length < Math.min(each, list.length)) {
      const lap = Math.floor(at / list.length), x = shuffle(list, rng(`${seed}/${lap}`))[at % list.length];
      if (!out.includes(x)) out.push(x);
      at++;
    }
    return out;
  }
  const plain = (s) => s.replace(/[（）【】]/g, "");
  // 一句話裡每個字的注音（教材包教過的念法已經放進 L.Zhuyin）
  const reads = (s) => (L.Zhuyin && L.Zhuyin.ready() ? L.Zhuyin.annotate(s).map((x) => x.z) : Array.from(s, () => ""));

  // ---------- 看注音寫國字：（字）是要寫的 ----------
  // 一句 → { l 哪一課, s 整句, at: [第幾個字要寫] }
  function hzLine(lesson, s) {
    const at = [], out = [];
    for (const m of s.matchAll(/（(.)）|(.)/gu)) { if (m[1]) at.push(out.length); out.push(m[1] || m[2]); }
    return { l: lesson.id, s: out.join(""), at };
  }
  const charOf = (pack, c) => { for (const l of pack.lessons) { const x = l.chars.find((y) => y[0] === c); if (x) return { l, x }; } return null; };

  // ---------- 一課的每一題 ----------
  // 每一題：{ id, l 哪一課, k 哪一種, fig 圖, … }。k：hz 寫國字、zy 寫注音、rad 部首和筆畫、pick 選一個、num 填數字、sort 分類、pair 配對、order 排順序、bank 選填、fix 找錯字、mark 標點、make 造句、slot 格子
  function fromAsk(l, q, tag) {
    const fig = Array.isArray(q) ? q[3] : q.fig, base = { id: `${l}${tag}${code(JSON.stringify(q))}`, l, ...(fig ? { fig } : {}) };
    if (Array.isArray(q)) return { ...base, k: "pick", ask: q[0], opts: q[1], why: q[2] };
    if (q.n) return { ...base, k: "num", ask: q.q, n: q.n, a: q.a, why: q.why, al: q.al || [] };
    if (q.s) return { ...base, k: "sort", ask: q.q, groups: q.s, nz: q.nz };
    if (q.p) return { ...base, k: "pair", ask: q.q, pairs: q.p, nz: q.nz };
    if (q.o) return { ...base, k: "order", ask: q.q, parts: q.o, or: q.or || [], ev: q.ev };
    if (q.b) return { ...base, k: "bank", ask: q.q, bank: q.b, items: q.i };
    if (q.x) return { ...base, k: "fix", ask: q.q, x: q.x, at: q.at, to: q.to, w: q.w, why: q.why };
    if (q.m) return { ...base, k: "mark", ask: q.q, m: q.m, a: q.a, why: q.why, ...(q.al ? { al: q.al } : {}) };
    if (q.y) return { ...base, k: "make", ask: q.y, keys: q.k, e: q.e };
    return { ...base, k: "slot", ask: q.q, slot: q.slot };
  }
  function hzItems(lesson) {
    const out = new Map();
    for (const s of lesson.hz) {
      const x = hzLine(lesson, s), z = reads(x.s), cs = Array.from(x.s);
      for (const i of x.at) {
        const c = cs[i], id = `${lesson.id}h${c}`;
        if (!out.has(id)) out.set(id, { id, l: lesson.id, k: "hz", c, s: x.s, at: i, z: z[i], like: (lesson.chars.find((y) => y[0] === c) || [])[7] || [] });
      }
    }
    return [...out.values()];
  }
  const zyItems = (lesson) => lesson.zy.map((s) => { const cs = Array.from(s), i = cs.indexOf("【"), c = cs[i + 1], t = plain(s); return { id: `${lesson.id}z${code(s)}`, l: lesson.id, k: "zy", c, s: t, at: i, z: reads(t)[i] }; });
  const radItems = (lesson) => lesson.chars.filter((c) => c[6].length >= 2).map((c) => ({ id: `${lesson.id}r${c[0]}`, l: lesson.id, k: "rad", c: c[0], r: c[2], rs: c[6].slice(0, 2), a: c[3], b: c[4], z: c[1] }));
  // 選出對的字：句子用寫國字的那一句，選項是長得像的字。放進去也變成一個詞的不能當選項（教材包的 no）
  function likeItems(lesson) {
    const hz = new Map(hzItems(lesson).map((x) => [x.c, x])), out = [];
    for (const c of lesson.chars) {
      const x = hz.get(c[0]), w = c[7].filter((y) => !(lesson.no && lesson.no[c[0]] || "").includes(y));
      if (!x || w.length < 2) continue;
      const cs = Array.from(x.s);
      out.push({ id: `${lesson.id}s${c[0]}`, l: lesson.id, k: "pick", ask: cs.map((y, i) => (i === x.at || (y === c[0] && i !== x.at) ? "□" : y)).join(""), opts: [c[0], ...w.slice(0, 2)], why: `${c[5][0]}的「${c[0]}」${c[8] ? "。" + c[8] : ""}`, big: 1 });
    }
    return out;
  }
  // 詞語：看意思選詞。意思差不多的（教材包的 near）不會放在一起
  function wordItems(lesson) {
    const near = (a, b) => (lesson.near || []).some((x) => x.includes(a) && x.includes(b));
    return lesson.words.map(([w, m]) => {
      const r = rng(lesson.id + w), others = shuffle(lesson.words.filter((x) => x[0] !== w && !near(w, x[0])).map((x) => x[0]), r).slice(0, 3);
      return others.length < 2 ? null : { id: `${lesson.id}w${code(w)}`, l: lesson.id, k: "pick", ask: m.replace(/（[ㄅ-ㄩ˙ˊˇˋ ]+）/g, ""), opts: [w, ...others], why: "", say: `「${w}」的意思`, word: w };
    }).filter(Boolean);
  }
  // 選填的一格一格拆開（考卷、錯題用）
  const bankPicks = (x) => x.items.map(([t, a]) => ({ id: `${x.l}b${code(t)}`, l: x.l, k: "pick", ask: t.replace("（）", "（　）"), opts: [a, ...x.bank.filter((y) => y !== a).slice(0, 3)], why: "" }));
  function parts(lesson) {
    const focus = lesson.focus.map((f) => f.do.map((q) => fromAsk(lesson.id, q, "f")));
    return { hz: hzItems(lesson), zy: zyItems(lesson), rad: radItems(lesson), like: likeItems(lesson), word: wordItems(lesson), focus, q: lesson.q.map((q) => fromAsk(lesson.id, q, "q")) };
  }
  const memo = new WeakMap();
  // 整包：{ 編號: 題目 }，和每一課的 parts
  function all(pack) {
    if (memo.has(pack)) return memo.get(pack);
    const by = new Map(), map = new Map(), put = (x) => (map.has(x.id) || map.set(x.id, x), x);
    for (const l of pack.lessons) {
      const p = parts(l);
      by.set(l.id, p);
      [p.hz, p.zy, p.rad, p.like, p.word, p.q, ...p.focus].forEach((a) => a.forEach((x) => { put(x); if (x.k === "bank") bankPicks(x).forEach(put); }));
    }
    const read = pack.reads.map((r) => ({ ...r, items: r.q.map((q) => put({ ...fromAsk(r.id, q, "q"), read: r.id })) }));
    const out = { by, map, read };
    memo.set(pack, out);
    return out;
  }
  const find = (pack, id) => all(pack).map.get(id) || null;

  // ---------- 測一測（一課，做完一題馬上知道對不對） ----------
  // wrong：這一課以前錯的（先出）
  function quiz(pack, lid, seed, wrong = []) {
    const p = all(pack).by.get(lid), r = rng(`${pack.id}/${lid}/${seed}`);
    if (!p) return [];
    const got = [], add = (list, n) => { for (const x of shuffle(list, r)) { if (n <= 0) break; if (got.some((y) => y.id === x.id || (y.c && y.c === x.c))) continue; got.push(x); n--; } };
    add(wrong.map((id) => all(pack).map.get(id)).filter((x) => x && x.l === lid && x.k !== "make"), 4);
    const main = (x) => x.k === "pick" || x.k === "num", picks = p.q.filter(main), odd = p.q.filter((x) => !main(x)), more = p.focus.flat().filter((x) => ["pick", "num", "order", "sort", "pair", "bank"].includes(x.k));
    if (p.hz.length) { add(p.hz, 3); add(p.zy, 2); add(p.like, 1); add(p.rad, 1); add(picks, 3); add(odd, 1); add(more, 1); }
    else { add(p.word, 2); add(picks, 6); add(odd, 1); add(more, 2); }
    // 先寫字，再選，最後想一想
    const rank = { hz: 0, zy: 1, rad: 2, num: 2, pick: 3, fix: 3, mark: 4, bank: 5, order: 5, sort: 5, pair: 5, slot: 5 };
    return got.sort((a, b) => rank[a.k] - rank[b.k]);
  }

  // 看注音寫國字：第 1 回拿前面幾句、第 2 回接著拿，每一句都考過了才重來。每回剛好 count 格；放不下的句子留給下一回
  function hzDeal(lines, n, count, seed) {
    const queue = [];
    let lap = 0, got = [];
    const more = () => queue.push(...shuffle(lines, rng(`${seed}/${lap++}`)));
    for (let k = 0; k < n; k++) {
      let left = count;
      got = [];
      while (left > 0) {
        if (queue.length < 12) more();
        let i = queue.findIndex((x, j) => j < 12 && x.at.length <= left && !got.some(([y]) => y === x));
        if (i < 0) i = 0;
        const [x] = queue.splice(i, 1), at = x.at.slice(0, left);
        got.push([x, at]);
        left -= at.length;
      }
    }
    return got;
  }

  // ---------- 考卷 ----------
  const SPEC = {
    full: [["hz", 20, 1], ["zy", 10, 1], ["rad", 5, 2], ["like", 5, 2], ["pair", 4, 2], ["order", 2, 3], ["mark", 2, 2], ["pick", 8, 2], ["read", 4, 3], ["make", 1, 4]],
    short: [["hz", 10, 3], ["zy", 5, 2], ["like", 5, 4], ["pick", 5, 4], ["read", 4, 5]],
  };
  const NAME = { hz: "看注音，寫國字", zy: "看國字，寫注音", rad: "圈出部首，再寫出一共有幾畫", like: "選出對的字", pair: "把句子接起來", order: "排成一句話", mark: "填上標點符號", pick: "選出對的答案", read: "讀一讀，再回答", make: "造句", other: "想一想，做做看" };
  // 第 n 回（1 起算）。回傳 { n, size, total, min, sections: [{ k, t 標題, n 幾題, each 一題幾分, items, lines（寫國字的句子）, read（短文） }] }
  function paper(pack, n, size = "full") {
    const A = all(pack), seed = `${pack.id}/${size}`, L2 = pack.lessons, flat = (k) => L2.flatMap((l) => A.by.get(l.id)[k]);
    const out = [], used = new Set();
    const picks = (list, count, tag) => deal(list, n, count, `${seed}/${tag}`);
    if (!flat("hz").length) return plainPaper(pack, n, size);
    for (const [k, count, each] of SPEC[size]) {
      const s = { k, t: NAME[k], each, items: [] };
      if (k === "hz") {
        s.lines = [];
        for (const [x, at] of hzDeal(L2.flatMap((l) => l.hz.map((y) => hzLine(l, y))), n, count, `${seed}/hz`)) {
          const z = reads(x.s), cs = Array.from(x.s);
          s.lines.push({ l: x.l, s: x.s, at, z: at.map((i) => z[i]) });
          for (const i of at) { const it = A.map.get(`${x.l}h${cs[i]}`); used.add(cs[i]); s.items.push({ ...it, s: x.s, at: i, z: z[i], line: s.lines.length - 1 }); }
        }
      } else if (k === "zy") s.items = picks(flat("zy"), count, k);
      else if (k === "rad") s.items = picks(flat("rad"), count, k);
      else if (k === "like") s.items = picks(flat("like").filter((x) => !used.has(x.opts[0])), count, k);
      else if (k === "pair") {
        // 四組、每一組都是半句話的
        const list = flat("focus").flat().filter((x) => x.k === "pair" && x.pairs.length >= count && x.pairs.every((p) => p[0].length >= 4 && p[1].length >= 4));
        s.items = picks(list, 1, k).map((x) => ({ ...x, pairs: shuffle(x.pairs, rng(`${seed}/${n}/p`)).slice(0, count) }));
      } else if (k === "order") s.items = picks(flat("q").filter((x) => x.k === "order"), count, k);
      else if (k === "mark") s.items = picks(flat("q").filter((x) => x.k === "mark"), count, k);
      else if (k === "pick") {
        // 每一課都考到：一課一課輪流拿
        const per = L2.map((l) => A.by.get(l.id).q.filter((x) => x.k === "pick")).filter((x) => x.length);
        for (let i = 0; s.items.length < count && i < count * 3; i++) { const list = per[(i + n) % per.length], x = deal(list, n + Math.floor(i / per.length), 1, `${seed}/pick${(i + n) % per.length}`)[0]; if (x && !s.items.includes(x)) s.items.push(x); }
      } else if (k === "read") { s.read = deal(A.read, n, 1, `${seed}/read`)[0]; s.items = s.read ? s.read.items.slice(0, count) : []; }
      else if (k === "make") s.items = picks(flat("focus").flat().filter((x) => x.k === "make"), count, k);
      if (s.items.length) out.push(s);
    }
    return finish(out, n, size, size === "full" ? 40 : 15);
  }
  // 沒有生字的科目（數學、生活……）：照題目的樣子分成幾大題。每一題一樣重（連連看一條線算一題），湊不滿一百分就少出一題
  function plainPaper(pack, n, size) {
    const A = all(pack), seed = `${pack.id}/${size}`, list = pack.lessons.flatMap((l) => { const p = A.by.get(l.id); return [...p.q, ...p.focus.flat(), ...p.word]; });
    const out = [], want = size === "full" ? { num: 12, pick: 12, bank: 2, mark: 2, order: 2, pair: 1, sort: 2, fix: 2, make: 1 } : { num: 6, pick: 6, order: 1, pair: 1 };
    const name = { num: "算一算，填填看", pick: NAME.pick, bank: "選一選，填進去", mark: "填一填", order: "照順序排好", pair: "連連看", sort: "分一分", fix: "找出錯的地方", make: "寫寫看" };
    for (const [k, c] of Object.entries(want)) { const items = deal(list.filter((x) => x.k === k), n, c, `${seed}/${k}`); if (items.length) out.push({ k, t: name[k], items, each: 0 }); }
    const share = () => { const u = out.reduce((a, s) => a + unit(s), 0) || 1; out.forEach((s) => (s.each = Math.floor(100 / u))); top(out); return out.reduce((a, s) => a + s.each * unit(s), 0); };
    while (share() < 100) { const s = out.slice().sort((a, b) => b.items.length - a.items.length)[0]; if (!s || s.items.length < 2) break; s.items.pop(); }
    const count = out.reduce((a, s) => a + s.items.length, 0);
    return finish(out, n, size, Math.max(10, Math.min(40, Math.round((count * 1.4) / 5) * 5)));
  }
  // 每一題幾分：配對、標點是一格一格給分
  const worth = (s, x) => (x.k === "pair" && s.k === "pair" ? s.each * x.pairs.length : s.each);
  // 考卷上對的選項放在第幾個：同一大題裡平均分配（不會一整排都是①）
  const spread = (s, seed) => {
    const r = rng(seed), bag = {};
    s.items = s.items.map((x) => { if (x.k !== "pick") return x; const n = x.opts.length, b = bag[n] || (bag[n] = []); if (!b.length) { const lap = shuffle(Array.from({ length: n }, (_, i) => i), r); if (lap.length > 2 && lap[lap.length - 1] === bag[`${n}/`]) lap.reverse(); b.push(...lap); bag[`${n}/`] = lap[0]; } return { ...x, pos: b.pop() }; });
  };
  // 題目不夠多的教材（只有一兩課）：把剩下的分數分給每一大題，一張還是一百分
  const unit = (s) => s.items.reduce((a, x) => a + (x.k === "pair" && s.k === "pair" ? x.pairs.length : 1), 0);
  const top = (sections) => {
    let rest = 100 - sections.reduce((a, s) => a + s.each * unit(s), 0);
    for (let go = true; go && rest > 0; ) { go = false; for (const s of sections) if (unit(s) && unit(s) <= rest) { s.each++; rest -= unit(s); go = true; } }
    const one = sections.find((s) => s.k === "make" && s.items.length === 1);
    if (rest > 0 && one) one.each += rest;
  };
  const finish = (sections, n, size, min) => (top(sections), sections.forEach((s, i) => spread(s, `${n}/${size}/${i}/${s.items.map((x) => x.id).join()}`)), { n, size, min, sections, total: sections.reduce((a, s) => a + s.items.reduce((b, x) => b + worth(s, x), 0), 0) });

  // ---------- 改 ----------
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // 一題對了多少（0–1）。a：回答。hz 要先由 js/bag/hand.js 看過，這裡拿到的是 { ok }；make 是勾了幾項
  // 標點有時候不只一個對（「我有一個好方法。」「我有一個好方法！」）：al 是第幾格也可以用的
  const okMark = (x, i, v) => Boolean(v) && (v === x.a[i] || Boolean(x.al && x.al[i] && x.al[i].includes(v)));
  // 填數字：07 和 7 一樣；al 是另外幾組也對的答案（一組一組比，取對最多的）
  const okNum = (x, a) => { const v = x.a.map((_, i) => L.BagCheck.numOf((a || [])[i] || "")), hit = (r) => r.map((t, i) => t !== "" && t === v[i]); return [x.a, ...x.al].map(hit).sort((p, q) => q.filter(Boolean).length - p.filter(Boolean).length)[0]; };
  function grade(x, a) {
    if (a === undefined || a === null || a === "") return 0;
    if (x.k === "num") return okNum(x, a).filter(Boolean).length / x.a.length;
    if (x.k === "hz") return a.ok ? 1 : 0;
    if (x.k === "zy") return a === x.z ? 1 : 0;
    if (x.k === "rad") return ((a.r === x.r ? 1 : 0) + (Number(a.b) === x.b ? 1 : 0)) / 2;
    if (x.k === "pick") return a === x.opts[0] ? 1 : 0;
    if (x.k === "fix") return a.at === x.at && a.to === x.to ? 1 : 0;
    if (x.k === "order") return Array.isArray(a) && (same(a, x.parts) || x.or.some((y) => same(a, y))) ? 1 : 0;
    if (x.k === "mark") return x.a.filter((_, i) => okMark(x, i, (a || [])[i])).length / x.a.length;
    if (x.k === "pair") return x.pairs.filter(([l, r]) => a[l] === r).length / x.pairs.length;
    if (x.k === "bank") return x.items.filter(([t, r]) => a[t] === r).length / x.items.length;
    if (x.k === "sort") { const n = x.groups.reduce((s, y) => s + y[1].length, 0); return x.groups.reduce((s, [name, list]) => s + list.filter((y) => a[y] === name).length, 0) / n; }
    if (x.k === "make") return x.keys.length ? Math.min(1, (a.on || []).length / x.keys.length) : 0;
    if (x.k === "slot") return a.ok ? 1 : 0;
    return 0;
  }
  // 選項的順序：同一題、同一個種子永遠一樣
  const mix = (x, seed) => { const r = rng(`${seed}/${x.id}`); if (x.pos === undefined) return shuffle(x.opts, r); const a = shuffle(x.opts.slice(1), r); a.splice(x.pos, 0, x.opts[0]); return a; };

  L.BagMake = { rng, shuffle, deal, code, hzLine, reads, plain, charOf, all, find, parts, quiz, paper, grade, okMark, okNum, worth, mix, bankPicks, SPEC, NAME };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/hand.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：看得懂孩子手寫的字（2027-01-01）
  // 考卷上寫字和寫字練習（js/write.js）不一樣：不提示、寫完整個字才看，筆順寫錯也算對（老師改考卷看的是字形）。
  // 做法：把寫的每一筆，和標準字的每一筆配成對，算差多少；再和長得像的字比一次。比較像別的字，就是寫成別的字了。
  // 全部在這台裝置上算，不連網。字形來自 strokes/（L.Write.glyph）。
  const NP = 18, // 一筆取幾個點
    LOST = 330, // 多一筆、少一筆，算差這麼多（格子是 1024）
    FAR = 235; // 差這麼多就不算同一筆
  const len = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
  function box(list) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const s of list) for (const [x, y] of s) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { x0, y0, w: x1 - x0, h: y1 - y0 };
  }
  // 寫得大一點、小一點、偏一邊都沒關係：先放到和標準字一樣大、一樣的位置。扁的字（一）不拉高
  function fit(list, to) {
    const a = box(list), b = to;
    let kx = b.w / Math.max(a.w, 1), ky = b.h / Math.max(a.h, 1);
    if (Math.min(b.w, b.h) < Math.max(b.w, b.h) * 0.3 || Math.min(a.w, a.h) < Math.max(a.w, a.h) * 0.12) kx = ky = Math.max(b.w, b.h) / Math.max(a.w, a.h, 1);
    else {
      const m = Math.sqrt(kx * ky); // 太扁、太瘦的不完全拉回來
      kx = Math.min(m * 1.3, Math.max(m / 1.3, kx));
      ky = Math.min(m * 1.3, Math.max(m / 1.3, ky));
    }
    const cx = a.x0 + a.w / 2, cy = a.y0 + a.h / 2, dx = b.x0 + b.w / 2, dy = b.y0 + b.h / 2;
    return list.map((s) => s.map(([x, y]) => [(x - cx) * kx + dx, (y - cy) * ky + dy]));
  }
  const memo = new Map();
  function target(c) {
    if (memo.has(c)) return memo.get(c);
    const gl = L.Write.glyph(c);
    if (!gl) return null;
    const raw = gl.strokes.map((s) => s.m), one = raw.map((m) => L.Write.resample(m, NP)), two = [];
    for (let j = 0; j + 1 < raw.length; j++) two.push(L.Write.resample([...raw[j], ...raw[j + 1]], NP));
    const t = { c, n: raw.length, box: box(raw), one, two, l1: raw.map(len), l2: raw.map((m, j) => (j + 1 < raw.length ? len(m) + len(raw[j + 1]) : 0)) };
    memo.set(c, t);
    return t;
  }
  // 兩筆差多少：每一點的距離，加上長短差多少
  function apart(a, la, b, lb) {
    let s = 0, r = 0, ax = 0, ay = 0, bx = 0, by = 0;
    for (let i = 0; i < NP; i++) { ax += a[i][0]; ay += a[i][1]; bx += b[i][0]; by += b[i][1]; }
    const mx = ((ax - bx) / NP) * 0.45, my = ((ay - by) / NP) * 0.45; // 整筆偏了一點，不用全部算進去
    for (let i = 0; i < NP; i++) {
      s += Math.hypot(a[i][0] - b[i][0] - mx, a[i][1] - b[i][1] - my);
      r += Math.hypot(a[i][0] - b[NP - 1 - i][0] - mx, a[i][1] - b[NP - 1 - i][1] - my);
    }
    const size = Math.abs(la - lb) * (lb < 160 ? 0.12 : 0.2);
    return Math.min(s, r + NP * 26) / NP + size; // 倒著寫的也認得出來
  }
  // 照順序比：可以兩筆連在一起寫，也可以一筆分兩次寫
  function inOrder(U, lu, T) {
    const n = U.length, m = T.n, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(1e9)), B = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
    D[0][0] = 0;
    const put = (i, j, v, from) => { if (v < D[i][j]) { D[i][j] = v; B[i][j] = from; } };
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const at = D[i][j];
        if (at >= 1e9) continue;
        if (i < n) put(i + 1, j, at + LOST, [i, j, "more"]);
        if (j < m) put(i, j + 1, at + LOST, [i, j, "less"]);
        if (i < n && j < m) { const d = apart(U[i], lu[i], T.one[j], T.l1[j]); if (d < FAR) put(i + 1, j + 1, at + d, [i, j, "one"]); }
        if (i < n && j + 1 < m && lu[i] > T.l2[j] * 0.72) { const d = apart(U[i], lu[i], T.two[j], T.l2[j]); if (d < FAR * 0.62) put(i + 1, j + 2, at + d * 2 + 24, [i, j, "join"]); }
      }
    let i = n, j = m, less = 0, more = 0, join = 0;
    while (i || j) { const [a, b, k] = B[i][j]; if (k === "less") less++; else if (k === "more") more++; else if (k === "join") join++; i = a; j = b; }
    return { sum: D[n][m], less, more, join };
  }
  // 不管順序：每一筆找最像的那一筆，一對一（匈牙利演算法）
  function anyOrder(U, lu, T) {
    const n = Math.max(U.length, T.n), a = Array.from({ length: n + 1 }, () => new Float64Array(n + 1));
    for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) a[i][j] = i > U.length || j > T.n ? LOST : Math.min(LOST * 2, (() => { const d = apart(U[i - 1], lu[i - 1], T.one[j - 1], T.l1[j - 1]); return d < FAR ? d : LOST * 2; })());
    const u = new Float64Array(n + 1), v = new Float64Array(n + 1), p = new Int32Array(n + 1), way = new Int32Array(n + 1);
    for (let i = 1; i <= n; i++) {
      p[0] = i;
      let j0 = 0;
      const min = new Float64Array(n + 1).fill(1e12), used = new Uint8Array(n + 1);
      do {
        used[j0] = 1;
        const i0 = p[j0];
        let d = 1e12, j1 = 0;
        for (let j = 1; j <= n; j++) if (!used[j]) { const c = a[i0][j] - u[i0] - v[j]; if (c < min[j]) { min[j] = c; way[j] = j0; } if (min[j] < d) { d = min[j]; j1 = j; } }
        for (let j = 0; j <= n; j++) if (used[j]) { u[p[j]] += d; v[j] -= d; } else min[j] -= d;
        j0 = j1;
      } while (p[j0]);
      do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
    }
    let sum = 0, less = 0, more = 0;
    for (let j = 1; j <= n; j++) { const c = a[p[j]][j]; sum += c; if (p[j] > U.length) less++; else if (j > T.n) more++; else if (c >= LOST * 2) { less++; more++; } }
    return { sum, less, more, join: 0 };
  }
  // 寫的字和 c 差多少：{ cost 平均每一筆差多少, less 少幾筆, more 多幾筆, join 連在一起的 }
  function compare(strokes, c) {
    const T = target(c);
    if (!T) return null;
    const list = fit(strokes, T.box), U = list.map((s) => L.Write.resample(s.length > 1 ? s : [s[0], [s[0][0] + 1, s[0][1] + 1]], NP)), lu = list.map(len);
    const A = inOrder(U, lu, T), n = Math.max(U.length, T.n), B = A.less + A.more === 0 && A.sum / n < 70 ? A : anyOrder(U, lu, T);
    const best = A.sum <= B.sum ? A : B;
    return { cost: best.sum / n, less: best.less, more: best.more, join: best.join };
  }
  // 太短的不小心碰到的點不算一筆
  const clean = (strokes) => { const b = box(strokes), big = Math.max(b.w, b.h, 1); return strokes.filter((s) => s.length && (strokes.length < 2 || len(s) > big * 0.018 || s.length > 6)); };
  // 看一個字寫對了沒。like：長得像的字（會先和它們比）；pool：這次會考的字，筆畫差不多的也比一比。
  // 回傳 { ok, why: "" | "blank" 沒寫 | "other" 寫成別的字 | "less" 少了筆畫 | "more" 多了筆畫 | "shape" 不太像, as: 比較像哪個字, cost }
  function look(strokes, c, like = [], pool = []) {
    const S = clean(strokes || []);
    if (!S.length) return { ok: false, why: "blank", as: "", cost: 999 };
    const me = compare(S, c);
    if (!me) return { ok: null, why: "", as: "", cost: 0 }; // 沒有這個字的筆順：看不出來，請大人看
    const n = L.Write.glyph(c).strokes.length;
    let other = null;
    const near = me.cost < 48 ? [] : pool.filter((x) => { const q = L.Write.glyph(x); return q && Math.abs(q.strokes.length - n) < 2; });
    for (const x of new Set([...like, ...near])) {
      if (x === c || !L.Write.glyph(x)) continue;
      const r = compare(S, x);
      if (!other || r.cost < other.cost) other = { ...r, as: x };
    }
    const limit = n <= 2 ? 92 : n <= 4 ? 104 : 112;
    // 一筆都沒少、也沒多才算對；筆畫多的字，放過一筆（小小的一點常常黏在一起）
    const spare = 0;
    if (other && other.cost < me.cost * 0.94 && other.cost < limit) return { ok: false, why: "other", as: other.as, cost: me.cost };
    if (me.less + me.more <= spare && me.cost < limit + spare * 12) return { ok: true, why: "", as: c, cost: me.cost };
    if (me.cost < 190 && me.less > me.more) return { ok: false, why: "less", as: "", cost: me.cost };
    if (me.cost < 190 && me.more > me.less) return { ok: false, why: "more", as: "", cost: me.cost };
    return { ok: false, why: "shape", as: "", cost: me.cost };
  }
  L.BagHand = { look, compare, clean };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/store.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：教材包存在哪裡、從哪裡來（2027-01-01）
  // 存在這台裝置的 IndexedDB（learning-studio-bag）：packs 放文字的部分，pics 放照片（照內容編號，同一張只存一次），
  // papers 放改好的考卷（家長晚一點也看得到；只在這台裝置，不同步，分數才同步）。
  // 來的地方有三個：家長選檔案；Mac 上「教材/教材包」資料夾（本機伺服器給的，server.cjs）；家裡的自動同步（Firebase，homes/…/bag/）。
  // 雲端：bag/idx/{教材包} = { v, h, n 幾段, pics: "編號,編號", at }；bag/body/{教材包}/{h}/{第幾段}；bag/pic/{編號}/{第幾段}。
  // 每一包自己帶著第幾版：新的蓋掉舊的。家長拿掉的，雲端留一個 gone 的記號，別台才不會又放回去。
  const DB = "learning-studio-bag",
    CUT = 700000; // 一段幾個字（資料庫一次不要放太大的）
  const B = L.Bag;
  let mem = null; // 不能存 IndexedDB 的時候（私密瀏覽）先放在這裡
  const open = () => new Promise((ok, no) => {
    if (!g.indexedDB) return no(Error("這個瀏覽器不能存教材"));
    const q = g.indexedDB.open(DB, 1);
    q.onupgradeneeded = () => { for (const n of ["packs", "pics", "papers"]) q.result.createObjectStore(n); };
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
  async function run(names, mode, fn) {
    const db = await open();
    try {
      return await new Promise((ok, no) => {
        const t = db.transaction(names, mode), q = fn(...names.map((n) => t.objectStore(n)));
        t.oncomplete = () => ok(q && q.result);
        t.onerror = t.onabort = () => no(t.error || Error("沒有存好"));
      });
    } finally { db.close(); }
  }
  const box = () => mem || (mem = { packs: new Map(), pics: new Map(), papers: new Map() });
  const get = (store, id) => run([store], "readonly", (s) => s.get(id)).catch(() => box()[store].get(id));
  const keys = (store) => run([store], "readonly", (s) => s.getAllKeys()).catch(() => [...box()[store].keys()]);

  const hash = (t) => L.Sync.hash(t);
  // 整包 → { body 文字的部分, h 內容編號, pics: { 編號: 照片 } }
  const bare = ({ d, i, ...p }) => p; // 照片的說明（第幾頁、叫什麼名字、多大），不含照片本身
  function split(pack) {
    const pics = {}, list = pack.pics.map((p) => { const id = hash(p.d); pics[id] = p.d; return { ...bare(p), i: id }; });
    const body = JSON.stringify({ ...pack, pics: list });
    return { body, h: hash(body), pics };
  }
  const opened = new Map(); // 打開過的（記在記憶體裡，換一課不用再讀一次）

  // ---------- 放進來、拿掉 ----------
  // pack 是 js/bag/check.js 檢查過的。回傳 { same 一模一樣, old 換掉的是第幾版 }
  // at：什麼時候放的。資料夾自己放的記成很久以前：雲端說「拿掉了」的時候，聽雲端的；家長親手放的，就會蓋過那個記號
  async function put(pack, { quiet = false, at = Date.now() } = {}) {
    const x = split(pack), had = B.packs().find((m) => m.id === pack.id);
    if (had && had.v > pack.v) throw Error(`這台已經有比較新的（第 ${had.v} 版）`);
    try {
      await run(["packs", "pics"], "readwrite", (a, b) => { for (const [k, d] of Object.entries(x.pics)) b.put(d, k); return a.put({ id: pack.id, v: pack.v, h: x.h, body: x.body, at }, pack.id); });
    } catch (e) {
      if (g.indexedDB && !mem) { const full = /quota/i.test(String(e && e.name) + String(e && e.message)); if (full) throw Error("這台裝置的空間不夠，放不下這包教材"); }
      box().packs.set(pack.id, { id: pack.id, v: pack.v, h: x.h, body: x.body, at });
      for (const [k, d] of Object.entries(x.pics)) box().pics.set(k, d);
    }
    opened.delete(pack.id);
    B.setGone(pack.id, 0);
    B.setPacks([...B.packs().filter((m) => m.id !== pack.id), B.note(pack, x.h)].sort((a, b) => (a.grade - b.grade) || (a.term - b.term) || (a.id < b.id ? -1 : 1)));
    // 放了自己的教材，示範就收起來（看示範做的紀錄還在）
    if (!demo(pack.id)) for (const m of B.packs().filter((y) => demo(y.id))) await remove(m.id, { quiet: true });
    if (!quiet) push().catch(() => {});
    sweep().catch(() => {});
    return { same: Boolean(had && had.h === x.h), old: had ? had.v : 0 };
  }
  async function remove(id, { quiet = false } = {}) {
    const had = B.packs().find((m) => m.id === id), mine = await photos(id);
    await run(["packs"], "readwrite", (a) => a.delete(id)).catch(() => box().packs.delete(id));
    opened.delete(id);
    if (had) B.setGone(id, had.v);
    B.setPacks(B.packs().filter((m) => m.id !== id));
    await sweep().catch(() => {});
    const c = cloud();
    if (quiet || !had || !c || demo(id)) return;
    await c.update({ [`bag/idx/${id}`]: { v: had.v, gone: 1, at: Date.now() }, [`bag/body/${id}`]: null });
    // 別包沒有用到的照片，雲端也不留
    const used = new Set();
    for (const m of B.packs()) for (const i of await photos(m.id)) used.add(i);
    for (const i of mine) if (!used.has(i)) await c.update({ [`bag/pic/${i}`]: null });
  }
  const photos = async (id) => { const r = await get("packs", id); return r ? JSON.parse(r.body).pics.map((p) => p.i) : []; };
  // 示範的教材包：只在這台，不放上雲端
  const demo = (id) => /^demo-/.test(id);
  // 沒有哪一包用到的照片：丟掉。看有哪些包、丟照片要在同一筆裡做：分開做的話，中間剛放進來的一包，照片會被當成沒有用到的丟掉
  const sweep = () => run(["packs", "pics"], "readwrite", (a, b) => {
    const all = a.getAll();
    all.onsuccess = () => {
      const used = new Set(all.result.flatMap((r) => JSON.parse(r.body).pics.map((p) => p.i))), ks = b.getAllKeys();
      ks.onsuccess = () => ks.result.forEach((k) => used.has(k) || b.delete(k));
    };
  });
  const pic = (i) => get("pics", i);
  // 題目裡的圖：先放好大小和說明，照片讀出來再填上（畫面不會跳）
  const figOf = (name) => { for (const p of opened.values()) { const x = p.pics.find((y) => y.f === name); if (x) return x; } return null; };
  const figHTML = (name, cls = "") => { const x = name && figOf(name), t = x && String(x.t || "題目的圖").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); return x ? `<span class="fg${cls ? " " + cls : ""}"><img data-f="${name}" width="${x.w}" height="${x.h}" alt="${t}"></span>` : ""; };
  const figs = (root) => Promise.all([...root.querySelectorAll("img[data-f]:not([src])")].map(async (im) => { const x = figOf(im.dataset.f), d = x && (await pic(x.i)); if (d) { im.src = d; if (im.decode) await im.decode().catch(() => {}); } else im.replaceWith(Object.assign(document.createElement("span"), { className: "fg-lost", textContent: `圖沒有載到（${im.alt}）` })); }));

  // ---------- 打開一包 ----------
  // 讀出來、教注音怎麼念、裝上楷書
  let face = null;
  async function use(id) {
    if (opened.has(id)) return opened.get(id);
    const r = await get("packs", id);
    if (!r) { B.setPacks(B.packs().filter((m) => m.id !== id)); throw Error("這包教材不在這台裝置上"); }
    const pack = JSON.parse(r.body);
    if (L.Zhuyin && L.Zhuyin.ready()) L.Zhuyin.learn(pack.say);
    if (pack.font && g.FontFace) {
      try {
        const bin = atob(pack.font), a = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
        const f = new FontFace("LS Kai", a.buffer);
        await f.load();
        if (face) document.fonts.delete(face);
        document.fonts.add((face = f));
      } catch (_) {} // 裝不上就用裝置自己的字
    }
    pack.font = "";
    pack.name = B.nameOf(pack);
    opened.clear();
    opened.set(id, pack);
    return pack;
  }

  // ---------- 改好的考卷 ----------
  const PAPERS = 24; // 一個孩子、一包教材最多留幾張
  const paperKey = (r) => `${r.sid}|${r.pid}|${r.at}`;
  async function savePaper(r) {
    const k = paperKey(r);
    await run(["papers"], "readwrite", (s) => s.put(r, k)).catch(() => box().papers.set(k, r));
    const old = (await keys("papers")).filter((x) => x.startsWith(`${r.sid}|${r.pid}|`)).sort();
    if (old.length > PAPERS) await run(["papers"], "readwrite", (s) => { old.slice(0, old.length - PAPERS).forEach((x) => s.delete(x)); }).catch(() => {});
  }
  const paper = (sid, pid, at) => get("papers", paperKey({ sid, pid, at })).then((r) => r || null);

  // ---------- 家長選檔案 ----------
  async function fromFile(file) {
    if (file.size > 45e6) throw Error("這個檔案太大了，不是教材包");
    const pack = L.BagCheck.parse(await file.text());
    return { pack, ...(await put(pack)) };
  }
  // ---------- Mac 上的「教材/教材包」 ----------
  async function fromFolder(list, { back = false } = {}) {
    let n = 0;
    for (const x of list.slice(0, 40)) {
      try {
        const r = await fetch(`bag/${encodeURIComponent(x.id)}.json`);
        if (r.ok) { await put(L.BagCheck.parse(await r.text()), back ? {} : { at: 1 }); n++; }
      } catch (e) { console.warn("教材包沒有放進來", x.id, e); }
    }
    return n;
  }

  // ---------- 雲端 ----------
  const cloud = () => (L.Cloud && L.Cloud.box ? L.Cloud.box() : null);
  const pieces = (t) => { const out = []; for (let i = 0; i < t.length; i += CUT) out.push(t.slice(i, i + CUT)); return out; };
  const seg = (list) => Object.fromEntries(list.map((x, i) => ["s" + i, x]));
  const joined = async (c, path, n) => { let t = ""; for (let i = 0; i < n; i++) { const x = await c.get(`${path}/s${i}`); if (typeof x !== "string") return null; t += x; } return t; };
  let busy = null, far = null;
  // 這台有、雲端沒有（或比較舊）的，放上去：先放內容，最後才改目錄，別台讀到目錄的時候內容一定在
  async function push() {
    const c = cloud();
    if (!c) return;
    if (far === null) far = (await c.get("bag/idx")) || {};
    for (const m of B.packs()) {
      if (demo(m.id)) continue;
      const x = far[m.id];
      if (x && (x.v > m.v || (x.v === m.v && !x.gone && x.h === m.h))) continue;
      const r = await get("packs", m.id);
      if (!r || (x && x.gone && x.v === m.v && !(r.at > x.at))) continue;
      const body = JSON.parse(r.body), ids = [...new Set(body.pics.map((p) => p.i))], sizes = [];
      for (const i of ids) {
        const d = await pic(i);
        if (!d) { sizes.push(0); continue; }
        const list = pieces(d);
        sizes.push(list.length);
        if (!(await c.get(`bag/pic/${i}/n`))) { for (let k = 0; k < list.length; k++) await c.update({ [`bag/pic/${i}/s${k}`]: list[k] }); await c.update({ [`bag/pic/${i}/n`]: list.length }); }
      }
      const list = pieces(r.body);
      for (let k = 0; k < list.length; k++) await c.update({ [`bag/body/${m.id}/${r.h}/s${k}`]: list[k] });
      const row = { v: m.v, h: r.h, n: list.length, at: Date.now() };
      await c.update({ [`bag/idx/${m.id}`]: row, ...(x && x.h && x.h !== r.h ? { [`bag/body/${m.id}/${x.h}`]: null } : {}) });
      far[m.id] = row;
    }
  }
  // 雲端有、這台沒有（或比較舊）的，拿下來。有一包壞了，其他的照樣拿
  async function pull(idx) {
    const c = cloud();
    if (!c) return 0;
    let got = 0;
    for (const [id, x] of Object.entries(idx || {})) {
      if (!x || typeof x !== "object") continue;
      try { got += await one(c, id, x); } catch (e) { console.warn("教材包沒有拿下來", id, e); }
    }
    return got;
  }
  async function one(c, id, x) {
      const m = B.packs().find((y) => y.id === id);
      if (x.gone) { const r = m && m.v <= x.v ? await get("packs", id) : null; if (r && !(r.at > x.at)) await remove(id, { quiet: true }); return 0; }
      if (m && (m.v > x.v || (m.v === x.v && m.h === x.h))) return 0;
      if (!Number.isInteger(x.n) || x.n < 1 || x.n > 80) return 0;
      const text = await joined(c, `bag/body/${id}/${x.h}`, x.n);
      if (text === null) return 0;
      const raw = JSON.parse(text), list = [];
      for (const p of raw.pics || []) {
        let d = await pic(p.i);
        if (!d) { const n = await c.get(`bag/pic/${p.i}/n`); d = Number.isInteger(n) && n > 0 && n < 40 ? await joined(c, `bag/pic/${p.i}`, n) : null; }
        if (d) list.push({ ...bare(p), d }); // 少一張照片，課文照樣能讀
      }
      const pack = L.BagCheck.check({ ...raw, pics: list });
      if (pack.id !== id) return 0;
      // 同一版、內容不一樣：以雲端的為準（檢查的時候丟掉的欄位不同也算，所以編號記雲端的）
      await put(pack, { quiet: true });
      B.setPacks(B.packs().map((y) => (y.id === id ? { ...y, v: x.v, h: x.h } : y)));
      return 1;
  }
  // 聽到雲端的目錄（剛連上、別台放了新的）：先拿、再放
  function meet(idx) {
    far = idx && typeof idx === "object" ? { ...idx } : {};
    const next = () => pull(far).then((n) => push().then(() => n)).catch((e) => (console.warn("教材同步", e), 0));
    busy = (busy || Promise.resolve()).then(next);
    return busy;
  }
  async function clean() { mem = null; opened.clear(); B.setPacks([]); if (g.indexedDB) await new Promise((ok) => { const q = g.indexedDB.deleteDatabase(DB); q.onsuccess = q.onerror = q.onblocked = ok; }); }

  L.BagStore = { DB, put, remove, use, pic, figHTML, figs, savePaper, paper, fromFile, fromFolder, push, pull, meet, clean, split, open: opened };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/text.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：共用的小工具，和「像課本一樣」的字（2027-01-01）
  // 國字用教材包自己帶的楷書（LS Kai），右邊標注音（LS Zhuyin），直的、橫的都可以。
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const HAN = /[\u3400-\u9fff]/;
  const CLOSE = /[，。、；：？！」』）》〉…—]/,
    OPEN = /[「『（《〈]/;
  const el = (html) => { const x = document.createElement("template"); x.innerHTML = html.trim(); return x.content.firstElementChild; };
  const still = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const sfx = (n, k) => L.Sfx && L.Sfx.play(n, k);
  const NUM = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
  const num = (n) => (n <= 10 ? NUM[n] : n < 20 ? "十" + NUM[n - 10] : n < 100 ? NUM[Math.floor(n / 10)] + "十" + (n % 10 ? NUM[n % 10] : "") : String(n));

  // 每個字：[字, 注音, 這個字屬於哪一個詞（課文裡的藍字）]
  // zy：1 標注音；0 不標。words：要標成藍字、點了會說明的詞
  function cells(text, { zy = 1, words = [], hide = null } = {}) {
    const z = L.Zhuyin && L.Zhuyin.ready() ? L.Zhuyin.annotate(text) : Array.from(text, (c) => ({ c, z: "" }));
    const tag = new Array(z.length).fill("");
    // 長的詞先標
    for (const w of words.slice().sort((a, b) => b.length - a.length)) {
      const n = Array.from(w).length;
      for (let i = 0; i + n <= z.length; i++) if (!tag[i] && z.slice(i, i + n).map((x) => x.c).join("") === w && !tag.slice(i, i + n).some(Boolean)) { for (let k = 0; k < n; k++) tag[i + k] = `${w}|${i}`; }
    }
    return z.map((x, i) => ({ c: x.c, z: zy ? x.z : "", w: tag[i], on: hide ? !hide(i, x.c) : true }));
  }
  const glyph = (z) => (z && L.Zhuyin ? L.Zhuyin.glyph(z) : "");
  // 注音字型裡沒有的音節：一個一個疊起來
  const zyAttr = (z) => { const gl = glyph(z); return gl ? ` data-z="${esc(gl)}"` : ""; };
  const one = (x) => (HAN.test(x.c) ? `<b class="zi${x.z ? " z" : ""}"${x.z ? zyAttr(x.z) : ""}>${esc(x.c)}</b>` : `<i>${x.c === "　" ? "&emsp;" : esc(x.c)}</i>`);
  // 一句 → HTML。標點跟著前面的字（或前面那個詞）、前引號跟著後面的，不會單獨掉到下一行；藍字的詞整個包起來。
  // o.box(第幾個字, 那個字)：回傳 HTML 就用它換掉這個字（要寫的格子）
  function run(text, o = {}) {
    const cs = cells(text, o), units = [];
    // 一個單位：一個字、一個標點，或一整個藍字的詞
    for (let i = 0; i < cs.length; ) {
      let j = i + 1;
      if (cs[i].w) while (j < cs.length && cs[j].w === cs[i].w) j++;
      const html = cs.slice(i, j).map((x, k) => { const b = o.box ? o.box(i + k, x) : null; return b === null ? one(x) : b; }).join("");
      units.push({ html: cs[i].w ? `<span class="bt-w" role="button" tabindex="0" data-w="${esc(cs[i].w.split("|")[0])}">${html}</span>` : html, close: !cs[i].w && CLOSE.test(cs[i].c), open: !cs[i].w && OPEN.test(cs[i].c), n: j - i });
      i = j;
    }
    let out = "";
    for (let i = 0; i < units.length; ) {
      let j = i + 1;
      while (j < units.length && (units[j].close || units[j - 1].open) && units.slice(i, j + 1).reduce((a, u) => a + u.n, 0) < 9) j++;
      const html = units.slice(i, j).map((u) => u.html).join("");
      out += j - i > 1 ? `<u>${html}</u>` : html;
      i = j;
    }
    return out;
  }
  // 一小段字（橫的）：題目、選項用
  const line = (text, o = {}) => `<span class="bk">${run(text, o)}</span>`;
  // 一個字、一個注音
  const char = (c, z = "", cls = "") => `<b class="zi${z ? " z" : ""}${cls ? " " + cls : ""}"${z ? zyAttr(z) : ""}>${esc(c)}</b>`;
  // 考卷上手寫的注音：完整的音節用字型，還沒打完的疊起來
  const zyBox = (z) => { const gl = glyph(z); return gl ? `<span class="zb">${gl}</span>` : z ? `<span class="zb is-raw">${Array.from(z, (c) => `<i>${c}</i>`).join("")}</span>` : ""; };

  const I = {
    say: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>',
    stop: '<path d="M7 7h10v10H7z"/>',
    hide: '<path d="M3.500 12s3.200-5.500 8.500-5.500S20.500 12 20.500 12s-3.200 5.500-8.500 5.500S3.500 12 3.500 12zM4.500 19.500l15-15"/>',
    eye: '<path d="M3.500 12s3.200-5.500 8.500-5.500S20.500 12 20.500 12s-3.200 5.500-8.500 5.500S3.500 12 3.500 12z"/><circle cx="12" cy="12" r="2.600"/>',
    book: '<path d="M12 6.500C9.500 4.800 6.500 4.600 3.500 5.200v13c3-.6 6-.4 8.500 1.300 2.500-1.700 5.500-1.900 8.500-1.300v-13c-3-.6-6-.4-8.500 1.300zM12 6.500v13"/>',
    pop: '<path d="M3 18.500l9 2.500 9-2.500M12 21V9M12 9L6 4.500 3.500 12M12 9l6-4.500 2.500 7.500M8.500 16.500l3.500-4 3.500 4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    ok: '<path d="M4.500 12.800l5 5L19.500 6.500"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    prev: '<path d="M15 5l-7 7 7 7"/>',
    undo: '<path d="M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3"/>',
    wipe: '<path d="M4 17.500L13.500 8l5 5L12 19.500H6zM9 12.500l5 5M4 21h16"/>',
    pen: '<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500"/>',
    print: '<path d="M7 9V4h10v5M7 17H4.500V9h15v8H17M7 14h10v6H7z"/>',
    ear: '<path d="M8.500 20c2.500 0 2.500-3.500 4.500-5.500s4-3.300 4-6.500a5 5 0 0 0-10 0M10 9.500a2 2 0 0 1 4 0c0 1.600-2 2-2 4"/>',
    again: '<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300M19.500 3.500v4.200h-4.200"/>',
    list: '<path d="M5 6.500h14M5 12h14M5 17.500h9"/>',
    drop: '<path d="M12 4v11M7.500 10.500L12 15l4.500-4.500M5 20h14"/>',
  };
  const icon = (k) => `<svg class="bi" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round">${I[k] || ""}</g></svg>`;
  // 紅筆：圈、叉、勾、三角（自己畫出來的樣子，路徑長度 1）
  const RED = {
    o: "M46 8C22 10 6 26 8 48s22 36 44 34 38-20 36-42S66 4 42 9",
    x: "M14 14Q44 42 84 82M82 12Q50 46 12 84",
    v: "M10 50Q24 62 34 82Q52 34 90 10",
    half: "M10 50Q24 62 34 82Q52 34 90 10M52 62L78 80",
  };
  const red = (k, cls = "") => `<svg class="red${cls ? " " + cls : ""}" viewBox="0 0 96 92" preserveAspectRatio="none" aria-hidden="true">${RED[k].split("M").filter(Boolean).map((d, i) => `<path pathLength="1" style="--i:${i}" d="M${d}"/>`).join("")}</svg>`;

  // 念：一句一句，念到哪一句，那一句亮起來。回傳 { stop, done }
  function reader(lines, { say, on = () => {}, gap = 260 } = {}) {
    let live = true;
    const done = (async () => {
      for (let i = 0; i < lines.length && live; i++) {
        on(i);
        const ok = await say(lines[i].dataset ? lines[i].dataset.say : lines[i]);
        if (!live) break;
        if (!ok) break;
        await wait(gap);
      }
      on(-1);
      return live;
    })();
    return { stop() { live = false; if (L.Read && L.Read.stop) L.Read.stop(); on(-1); }, done };
  }
  L.BagKit = { esc, el, still, wait, sfx, num, HAN, cells, run, line, char, zyBox, glyph, icon, red, reader, zyAttr };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/pad.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：寫字的格子、注音鍵盤、數字鍵盤（2027-01-01）
  const K = L.BagKit;
  const NS = "http://www.w3.org/2000/svg";
  const n0 = (v) => Math.round(v);
  // 一筆畫成有粗有細的線：點的中間連成曲線
  function pathOf(p) {
    if (!p.length) return "";
    if (p.length === 1) return `M${n0(p[0][0])} ${n0(p[0][1])}l.1 0`;
    let d = `M${n0(p[0][0])} ${n0(p[0][1])}`;
    for (let i = 1; i < p.length - 1; i++) d += `Q${n0(p[i][0])} ${n0(p[i][1])} ${n0((p[i][0] + p[i + 1][0]) / 2)} ${n0((p[i][1] + p[i + 1][1]) / 2)}`;
    return d + `L${n0(p[p.length - 1][0])} ${n0(p[p.length - 1][1])}`;
  }
  // 寫好的字 → 小圖（考卷的格子裡、改考卷的時候）
  const inkSVG = (strokes, cls = "") => `<svg class="bink${cls ? " " + cls : ""}" viewBox="0 0 1024 1024" aria-hidden="true">${(strokes || []).map((s) => `<path d="${pathOf(s)}"/>`).join("")}</svg>`;
  // 標準字（從筆順畫出來的）
  const stdSVG = (c, cls = "") => { const gl = L.Write.glyph(c); return gl ? `<svg class="std${cls ? " " + cls : ""}" viewBox="0 0 1024 1024" aria-hidden="true"><path d="${gl.strokes.map((s) => s.d).join("")}"/></svg>` : `<b class="zi">${K.esc(c)}</b>`; };

  // 寫字的格子。o：{ on(strokes) 每寫一筆、拿起筆就叫一次, label }。回傳 { el, get, set, undo, clear, lock, show(標準字), hide }
  function write(host, o = {}) {
    const box = K.el(`<div class="wp"><svg class="wp-in" viewBox="0 0 1024 1024" role="img" aria-label="${K.esc(o.label || "寫字的格子")}"><path class="wp-grid" d="M512 0V1024M0 512H1024"/><path class="wp-diag" d="M0 0L1024 1024M1024 0L0 1024"/><g class="wp-std"></g><g class="wp-ink"></g><path class="wp-now"/></svg></div>`);
    host.append(box);
    const svg = box.firstElementChild, ink = box.querySelector(".wp-ink"), now = box.querySelector(".wp-now"), std = box.querySelector(".wp-std");
    let list = [], pid = null, pts = [], pen = false, off = false;
    const at = (e) => { const r = svg.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 1024, ((e.clientY - r.top) / r.height) * 1024]; };
    const paint = () => { ink.innerHTML = ""; for (const s of list) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", pathOf(s)); ink.append(p); } box.classList.toggle("has-ink", list.length > 0); };
    const tell = () => o.on && o.on(list.map((s) => s.slice()));
    svg.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      if (e.pointerType === "pen") pen = true; // 用過筆以後，手掌碰到的不算
      if (off || pid !== null || (pen && e.pointerType === "touch")) return;
      e.preventDefault();
      pid = e.pointerId;
      try { svg.setPointerCapture(pid); } catch (_) {}
      pts = [at(e)];
      now.setAttribute("d", pathOf(pts));
    });
    svg.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid) return;
      const more = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const x of more.length ? more : [e]) { const p = at(x), q = pts[pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 5) pts.push(p); }
      now.setAttribute("d", pathOf(pts));
    });
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      now.setAttribute("d", "");
      if (e.type === "pointercancel" || off) return;
      list.push(pts);
      paint();
      K.sfx("stroke", list.length - 1);
      tell();
    };
    svg.addEventListener("pointerup", up);
    svg.addEventListener("pointercancel", up);
    svg.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false }); // 寫字的時候畫面不要捲動、不要跳出放大鏡
    return {
      el: box,
      get: () => list,
      set(v) { list = (v || []).map((s) => s.slice()); paint(); },
      undo() { if (off || !list.length) return; list.pop(); paint(); tell(); },
      clear() { if (off) return; list = []; paint(); tell(); },
      lock(v = true) { off = v; box.classList.toggle("is-locked", v); },
      // 標準的字，淡淡的紅色疊在後面
      show(c) { const gl = L.Write.glyph(c); std.innerHTML = gl ? `<path d="${gl.strokes.map((s) => s.d).join("")}"/>` : ""; },
      hide() { std.innerHTML = ""; },
      // 一筆一筆寫一次給他看
      async demo(c, alive = () => box.isConnected) {
        const gl = L.Write.glyph(c);
        if (!gl) return;
        std.innerHTML = "";
        for (let i = 0; i < gl.strokes.length; i++) {
          if (!alive()) return;
          const s = gl.strokes[i], id = `wp-c${++uid}`, G = document.createElementNS(NS, "g");
          G.innerHTML = `<clipPath id="${id}"><path d="${s.d}"/></clipPath><path class="wp-brush" clip-path="url(#${id})" d="M${s.m.map((p) => p.join(" ")).join("L")}"/>`;
          std.append(G);
          const b = G.lastElementChild, n = s.len + 200;
          if (!K.still() && b.animate) { b.style.strokeDasharray = `${n} ${n}`; await b.animate([{ strokeDashoffset: s.len + 100 }, { strokeDashoffset: 0 }], { duration: 240 + s.len * 0.8, easing: "cubic-bezier(.45,.05,.4,1)" }).finished.catch(() => {}); b.style.strokeDasharray = ""; await K.wait(110); }
        }
      },
    };
  }
  let uid = 0;

  // ---------- 注音鍵盤 ----------
  const ROWS = ["ㄅㄆㄇㄈ", "ㄉㄊㄋㄌ", "ㄍㄎㄏ", "ㄐㄑㄒ", "ㄓㄔㄕㄖ", "ㄗㄘㄙ", "ㄧㄨㄩ", "ㄚㄛㄜㄝ", "ㄞㄟㄠㄡ", "ㄢㄣㄤㄥㄦ"];
  const HEAD = "ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ", MID = "ㄧㄨㄩ", TONE = "ˊˇˋ˙";
  const slot = (c) => (HEAD.includes(c) ? 0 : MID.includes(c) ? 1 : TONE.includes(c) ? 3 : 2);
  // 按一個鍵：同一種位置的換掉（按錯聲母不用先刪）。值的寫法和辭典一樣：輕聲的點在最前面
  function press(v, key) {
    const s = ["", "", "", ""];
    for (const c of v) s[slot(c)] = c;
    if (key === "back") { for (const i of [3, 2, 1, 0]) if (s[i]) { s[i] = ""; break; } }
    else if (key === "ˉ") s[3] = "";
    else s[slot(key)] = s[slot(key)] === key && slot(key) === 3 ? "" : key;
    return (s[3] === "˙" ? "˙" : "") + s[0] + s[1] + s[2] + (s[3] === "˙" ? "" : s[3]);
  }
  // o：{ value, on(新的值, 鍵) }
  function zhuyin(host, o = {}) {
    let v = o.value || "";
    const box = K.el(`<div class="zk" role="group" aria-label="注音鍵盤"><div class="zk-keys">${ROWS.map((r) => `<div class="zk-col">${Array.from(r, (c) => `<button type="button" class="zk-k is-${slot(c)}" data-k="${c}">${c}</button>`).join("")}</div>`).join("")}</div><div class="zk-tone">${[["ˉ", "一聲"], ["ˊ", "二聲"], ["ˇ", "三聲"], ["ˋ", "四聲"], ["˙", "輕聲"]].map(([c, n]) => `<button type="button" class="zk-k is-3" data-k="${c}" aria-label="${n}"><span>${c === "ˉ" ? "" : c}</span><small>${n}</small></button>`).join("")}<button type="button" class="zk-k is-back" data-k="back" aria-label="刪掉一個">${K.icon("undo")}</button></div></div>`);
    host.append(box);
    const paint = () => box.querySelectorAll(".zk-k").forEach((b) => b.classList.toggle("is-on", v.includes(b.dataset.k)));
    box.addEventListener("click", (e) => { const b = e.target.closest(".zk-k"); if (!b) return; K.sfx("tap"); v = press(v, b.dataset.k); paint(); o.on && o.on(v, b.dataset.k); });
    paint();
    return { el: box, get: () => v, set(x) { v = x || ""; paint(); } };
  }

  // ---------- 數字鍵盤 ----------
  // o：{ value, max 最多幾個字, more 多幾個鍵（小數點、冒號、＞＜＝……）, digits 0 就只放 more 的鍵, on(新的值), done() }
  // 符號（＞＜＝＋－×÷）一格只放一個，按別的就換掉
  const SIGN = /[＋－×÷＞＜＝]/;
  const KEYNAME = { x: "刪掉一個", ok: "好了", ".": "小數點", ":": "比", "/": "分數的線", "＞": "大於", "＜": "小於", "＝": "等於", "＋": "加", "－": "減", "×": "乘", "÷": "除" };
  function number(host, o = {}) {
    let v = String(o.value || "");
    const max = o.max || 2, ks = [...(o.digits === 0 ? [] : [1, 2, 3, 4, 5, 6, 7, 8, 9]), ...(o.digits === 0 ? o.more || [] : ["x"]), ...(o.digits === 0 ? [] : [0]), "ok"];
    const key = (c) => `<button type="button" class="nk-k${c === "ok" ? " is-ok" : c === "x" ? " is-back" : ""}" data-k="${c}"${KEYNAME[c] ? ` aria-label="${KEYNAME[c]}"` : ""}>${c === "x" ? K.icon("undo") : c === "ok" ? K.icon("ok") : c}</button>`;
    const box = K.el(`<div class="nk${o.digits === 0 ? " is-sign" : ""}" style="--c:${ks.length}" role="group" aria-label="數字鍵盤">${ks.map(key).join("")}${o.digits !== 0 && o.more && o.more.length ? `<div class="nk-more">${o.more.map(key).join("")}</div>` : ""}</div>`);
    host.append(box);
    const put = (k) => { if (k === "x") return v.slice(0, -1); if (SIGN.test(k)) return k; const w = SIGN.test(v) ? "" : v; return (w.length >= max ? k : w + k).replace(/^0+(?=\d)/, ""); };
    box.addEventListener("click", (e) => { const b = e.target.closest(".nk-k"); if (!b) return; K.sfx("tap"); const k = b.dataset.k; if (k === "ok") return o.done && o.done(v); v = put(k); o.on && o.on(v); });
    return { el: box, get: () => v, set(x) { v = String(x || ""); } };
  }
  // 這一題要哪些鍵：答案裡有 ＞，就三個比較的符號都放（不會只放一個，等於說了答案）
  function keysFor(a) {
    const t = a.join(""), more = [...(/[＞＜＝]/.test(t) ? ["＞", "＜", "＝"] : []), ...(/[＋－×÷]/.test(t) ? ["＋", "－", "×", "÷"] : []), ...[".", ":", "/"].filter((c) => t.includes(c))];
    return { more, digits: /[0-9]/.test(t) ? 1 : 0, max: Math.max(4, ...a.map((x) => x.length)) };
  }

  // ---------- 標點 ----------
  const MARKS = [["，", "逗號"], ["。", "句號"], ["、", "頓號"], ["：", "冒號"], ["？", "問號"], ["！", "驚嘆號"], ["；", "分號"], ["……", "刪節號"], ["「", "上引號"], ["」", "下引號"]];
  function marks(host, o = {}) {
    const box = K.el(`<div class="mkb" role="group" aria-label="標點符號">${MARKS.map(([c, n]) => `<button type="button" class="mkb-k" data-k="${c}"><b class="zi">${c}</b><small>${n}</small></button>`).join("")}</div>`);
    host.append(box);
    box.addEventListener("click", (e) => { const b = e.target.closest(".mkb-k"); if (!b) return; K.sfx("pick"); o.on && o.on(b.dataset.k); });
    return { el: box };
  }
  L.BagPad = { write, zhuyin, number, keysFor, marks, press, pathOf, inkSVG, stdSVG, MARKS };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/ask.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：每一種題目怎麼作答（2027-01-01）
  // mount(host, 題目, o) 只管作答，回傳 { get() 現在的回答, full() 寫完了嗎, lock(), show(回答) 把對的標出來 }；
  // learn(host, 題目, o) 再加上「看看對不對」、紅筆、為什麼、訂正（測一測、重點、錯題用）。考卷（paper-ui.js）只用 mount。
  const K = L.BagKit, P = L.BagPad, M = L.BagMake;
  const { esc, el, line, char } = K;
  const cs = (s) => Array.from(s);
  // 一句話，第幾個字挖空：寫國字的格子（標注音）、寫注音的【】
  const holed = (x, hole) => `<span class="bk is-big">${K.run(x.s, { zy: x.k === "zy" ? 0 : 1, box: (i, y) => (i === x.at ? hole : null) })}</span>`;
  const btn = (t, cls = "") => `<button type="button" class="${cls}">${t}</button>`;
  const SIGN = { "×": "乘以", "÷": "除以", "＋": "加", "－": "減", "＝": "等於", "＞": "大於", "＜": "小於" };
  const speakable = (t) => String(t).replace(/□+/g, "什麼").replace(/（　?）/g, "什麼").replace(/_+/g, "什麼").replace(/[×÷＋－＝＞＜]/g, (c) => SIGN[c]);

  // ---------- 每一種 ----------
  const T = {
    hz(host, x, o) {
      const box = el(`<div class="aq is-hz${x.ear ? " is-ear" : ""}"><p class="aq-line">${holed(x, `<span class="hole${x.z ? " z" : ""}"${K.zyAttr(x.z)}></span>`)}</p><div class="aq-write"><div class="aq-pad"></div><div class="aq-tools">${btn(K.icon("undo") + "<span>少一筆</span>", "bt-s")}${btn(K.icon("wipe") + "<span>擦掉</span>", "bt-s")}</div></div></div>`);
      host.append(box);
      const hole = box.querySelector(".hole"), pad = P.write(box.querySelector(".aq-pad"), { label: `寫「${x.z}」這個字`, on: (s) => { hole.innerHTML = P.inkSVG(s); o.on(); } });
      const [a, b] = box.querySelectorAll(".aq-tools button");
      a.onclick = () => pad.undo();
      b.onclick = () => pad.clear();
      L.Write.load([x.c, ...x.like, ...(o.pool || [])]).catch(() => {});
      return { pad, get: () => ({ ink: pad.get() }), full: () => pad.get().length > 0, lock: () => { pad.lock(); box.querySelector(".aq-tools").hidden = true; }, set: (v) => { pad.set(v && v.ink); hole.innerHTML = P.inkSVG(v && v.ink); }, show: () => { hole.innerHTML = char(x.c); hole.classList.add("is-shown"); } };
    },
    zy(host, x, o) {
      const box = el(`<div class="aq is-zy"><p class="aq-line">${holed(x, `<span class="ask-zy"><b class="zi">${esc(x.c)}</b><span class="hole-z"></span></span>`)}</p></div>`);
      host.append(box);
      const hole = box.querySelector(".hole-z"), kb = P.zhuyin(box, { on: (v) => { hole.innerHTML = K.zyBox(v); o.on(); } });
      return { get: () => kb.get(), full: () => /[ㄅ-ㄩ]/.test(kb.get()), lock: () => { kb.el.inert = true; kb.el.classList.add("is-locked"); }, set: (v) => { kb.set(v); hole.innerHTML = K.zyBox(v || ""); }, show: () => { hole.innerHTML = K.zyBox(x.z); hole.classList.add("is-shown"); } };
    },
    rad(host, x, o) {
      const rs = M.shuffle([x.r, ...x.rs], M.rng(`${o.seed}/${x.id}`)), v = { r: "", b: "" };
      const box = el(`<div class="aq is-rad"><div class="aq-char">${char(x.c, x.z)}</div><div class="aq-two"><p class="aq-lab">部首是哪一個？</p><div class="aq-rs" role="group" aria-label="部首">${rs.map((r) => `<button type="button" class="aq-r" data-r="${esc(r)}" aria-pressed="false">${char(r)}</button>`).join("")}</div><p class="aq-lab">一共有幾畫？<output class="aq-n" aria-live="polite"></output></p><div class="aq-num"></div></div></div>`);
      host.append(box);
      const out = box.querySelector(".aq-n"), kb = P.number(box.querySelector(".aq-num"), { on: (n) => { v.b = n; out.textContent = n; o.on(); }, done: () => o.enter && o.enter() });
      const paint = () => box.querySelectorAll(".aq-r").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.r === v.r)));
      box.querySelectorAll(".aq-r").forEach((b) => (b.onclick = () => { K.sfx("pick"); v.r = b.dataset.r; paint(); o.on(); }));
      return { get: () => ({ ...v }), full: () => Boolean(v.r && v.b), lock: () => { box.querySelector(".aq-two").inert = true; }, set: (a) => { Object.assign(v, a || {}); paint(); out.textContent = v.b; kb.set(v.b); }, show: () => { box.querySelectorAll(".aq-r").forEach((b) => b.classList.add(b.dataset.r === x.r ? "is-yes" : b.dataset.r === v.r ? "is-wrong" : "is-off")); out.innerHTML = Number(v.b) === x.b ? `${v.b}` : `<s>${esc(v.b)}</s> ${x.b}`; } };
    },
    pick(host, x, o) {
      const opts = M.mix(x, o.seed), box = el(`<div class="aq is-pick${x.big ? " is-word" : ""}">${o.bare ? "" : `<p class="aq-q" data-say="${esc(speakable(x.ask))}">${line(x.ask)}</p>`}<div class="aq-opts">${opts.map((t) => `<button type="button" class="aq-o" data-v="${esc(t)}" aria-pressed="false">${line(t)}</button>`).join("")}</div></div>`);
      host.append(box);
      let v = "";
      const bs = [...box.querySelectorAll(".aq-o")], paint = () => bs.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
      bs.forEach((b) => (b.onclick = () => { if (b.disabled) return; if (v === b.dataset.v && o.enter) return o.enter(); K.sfx("tap"); v = b.dataset.v; paint(); if (o.say) o.say(v); o.on(); }));
      return { get: () => v, full: () => Boolean(v), lock: () => bs.forEach((b) => (b.disabled = true)), set: (a) => { v = a || ""; paint(); }, show: () => bs.forEach((b) => b.classList.add(b.dataset.v === x.opts[0] ? "is-yes" : b.dataset.v === v ? "is-wrong" : "is-off")) };
    },
    // 算一算，填進格子裡。一格填好按「好了」，跳到下一個空的
    num(host, x, o) {
      const v = x.a.map(() => ""), ks = P.keysFor(x.a);
      const box = el(`<div class="aq is-num">${x.ask && !o.bare ? `<p class="aq-lab">${esc(x.ask)}</p>` : ""}<p class="aq-line" data-say="${esc(speakable(x.n))}"><span class="bk is-big">${(() => { let k = 0; return K.run(x.n, { box: (_, y) => (y.c === "□" ? `<button type="button" class="nm-h" data-i="${k++}" aria-label="第 ${k} 格"></button>` : null) }); })()}</span></p><div class="aq-num"></div></div>`);
      host.append(box);
      const hs = [...box.querySelectorAll(".nm-h")];
      let at = 0;
      const paint = () => hs.forEach((b, i) => { b.textContent = v[i]; b.classList.toggle("is-on", i === at); });
      const kb = P.number(box.querySelector(".aq-num"), { ...ks, on: (t) => { if (at < 0) return; v[at] = t; paint(); o.on(); }, done: () => { const j = v.findIndex((y) => !y); if (j >= 0) { at = j; kb.set(v[at]); paint(); } else if (o.enter) o.enter(); } });
      hs.forEach((b, i) => (b.onclick = () => { K.sfx("tap"); at = i; kb.set(v[i]); paint(); }));
      paint();
      return { get: () => v.slice(), full: () => v.every(Boolean), lock: () => { box.querySelector(".aq-num").hidden = true; hs.forEach((b) => (b.disabled = true)); at = -1; paint(); }, set: (a) => { x.a.forEach((_, i) => (v[i] = (a || [])[i] || "")); kb.set(v[Math.max(0, at)]); paint(); }, show: () => { const ok = M.okNum(x, v); hs.forEach((b, i) => { b.classList.add(ok[i] ? "is-yes" : "is-wrong"); if (!ok[i]) b.innerHTML = `<s>${esc(v[i])}</s><b>${esc(x.a[i])}</b>`; }); } };
    },
    fix(host, x, o) {
      const v = { at: -1, to: "" }, word = K.HAN.test(cs(x.x)[x.at]), box = el(`<div class="aq is-fix"><p class="aq-lab">${word ? "先點寫錯的字" : "先點錯的地方"}</p><p class="aq-line">${cs(x.x).map((c, i) => (K.HAN.test(c) || (!word && /[0-9a-z＋－×÷＞＜＝]/i.test(c)) ? `<button type="button" class="fx" data-i="${i}">${char(c)}</button>` : `<i>${esc(c)}</i>`)).join("")}</p><p class="aq-lab" hidden>改成哪一個？</p><div class="aq-rs" hidden>${M.shuffle(x.w, M.rng(`${o.seed}/${x.id}`)).map((c) => `<button type="button" class="aq-r" data-r="${esc(c)}" aria-pressed="false">${char(c)}</button>`).join("")}</div></div>`);
      host.append(box);
      const fx = [...box.querySelectorAll(".fx")], rs = [...box.querySelectorAll(".aq-r")], lab = box.querySelectorAll(".aq-lab")[1], row = box.querySelector(".aq-rs");
      const paint = () => { fx.forEach((b) => b.classList.toggle("is-on", Number(b.dataset.i) === v.at)); rs.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.r === v.to))); lab.hidden = row.hidden = v.at < 0; };
      fx.forEach((b) => (b.onclick = () => { K.sfx("tap"); v.at = Number(b.dataset.i); paint(); o.on(); }));
      rs.forEach((b) => (b.onclick = () => { K.sfx("pick"); v.to = b.dataset.r; paint(); o.on(); }));
      return { get: () => ({ ...v }), full: () => v.at >= 0 && Boolean(v.to), lock: () => (box.inert = true), set: (a) => { Object.assign(v, a || {}); paint(); }, show: () => { fx.forEach((b) => { const i = Number(b.dataset.i); b.classList.remove("is-on"); if (i === x.at) { b.classList.add("is-bad"); b.insertAdjacentHTML("beforeend", `<span class="fx-to">${char(x.to)}</span>`); } else if (i === v.at) b.classList.add("is-miss"); }); rs.forEach((b) => b.classList.add(b.dataset.r === x.to ? "is-yes" : b.dataset.r === v.to ? "is-wrong" : "is-off")); } };
    },
    mark(host, x, o) {
      const v = x.a.map(() => ""), box = el(`<div class="aq is-mark"><p class="aq-line"><span class="bk is-big">${(() => { let k = 0; return K.run(x.m, { box: (_, y) => (y.c === "□" ? `<button type="button" class="mk-h" data-i="${k++}" aria-label="第 ${k} 格"></button>` : null) }); })()}</span></p></div>`);
      host.append(box);
      const hs = [...box.querySelectorAll(".mk-h")];
      let at = 0;
      const paint = () => hs.forEach((b, i) => { b.innerHTML = v[i] ? `<b class="zi">${v[i]}</b>` : ""; b.classList.toggle("is-on", i === at); });
      hs.forEach((b, i) => (b.onclick = () => { K.sfx("tap"); at = i; paint(); }));
      const kb = P.marks(box, { on: (c) => { v[at] = c; const j = v.findIndex((y) => !y); if (j >= 0) at = j; paint(); o.on(); } });
      paint();
      return { get: () => v.slice(), full: () => v.every(Boolean), lock: () => { box.inert = true; kb.el.hidden = true; at = -1; paint(); }, set: (a) => { x.a.forEach((_, i) => (v[i] = (a || [])[i] || "")); paint(); }, show: () => hs.forEach((b, i) => { const ok = M.okMark(x, i, v[i]); b.classList.add(ok ? "is-yes" : "is-wrong"); if (!ok) b.innerHTML = `<s class="zi">${esc(v[i])}</s><b class="zi">${esc(x.a[i])}</b>`; }) };
    },
    order(host, x, o) {
      const pool = (() => { for (let i = 0; i < 9; i++) { const a = M.shuffle(x.parts, M.rng(`${o.seed}/${x.id}/${i}`)); if (a.some((y, k) => y !== x.parts[k])) return a; } return x.parts.slice().reverse(); })();
      let v = [];
      const box = el(`<div class="aq is-order${x.ev ? " is-ev" : ""}">${o.bare ? "" : `<p class="aq-lab">${esc(x.ask)}</p>`}<ol class="od-to" aria-label="排好的"></ol><div class="od-from" role="group" aria-label="還沒排的">${pool.map((t, i) => `<button type="button" class="od" data-i="${i}">${line(t)}</button>`).join("")}</div></div>`);
      host.append(box);
      const to = box.querySelector(".od-to"), from = [...box.querySelectorAll(".od")];
      const paint = () => { to.innerHTML = x.parts.map((_, k) => `<li class="${v[k] === undefined ? "" : "is-in"}">${x.ev ? `<em>${k + 1}</em>` : ""}${v[k] === undefined ? "" : `<button type="button" class="od is-put" data-k="${k}">${line(pool[v[k]])}</button>`}</li>`).join(""); from.forEach((b, i) => b.classList.toggle("is-gone", v.includes(i))); from.forEach((b, i) => (b.disabled = v.includes(i))); to.querySelectorAll(".od").forEach((b) => (b.onclick = () => { K.sfx("flip"); v = v.filter((_, j) => j !== Number(b.dataset.k)); paint(); o.on(); })); };
      from.forEach((b, i) => (b.onclick = () => { if (v.includes(i)) return; K.sfx("flip"); v.push(i); paint(); o.on(); }));
      paint();
      const val = () => v.map((i) => pool[i]);
      return { get: val, full: () => v.length === pool.length, lock: () => (box.inert = true), set: (a) => { const used = new Set(); v = (a || []).map((t) => { const i = pool.findIndex((y, j) => y === t && !used.has(j)); used.add(i); return i; }).filter((i) => i >= 0); paint(); }, show: () => { const ok = M.grade(x, val()) === 1; box.querySelector(".od-from").hidden = true; to.innerHTML = x.parts.map((t, k) => `<li class="is-in ${ok || val()[k] === t ? "is-yes" : "is-fix"}">${x.ev ? `<em>${k + 1}</em>` : ""}<span class="od is-put">${line(ok ? val()[k] : t)}</span></li>`).join(""); } };
    },
    // 左邊點一個、右邊點一個，中間畫一條線
    pair(host, x, o) {
      const right = M.shuffle(x.pairs.map((p) => p[1]), M.rng(`${o.seed}/${x.id}`)), v = {};
      const box = el(`<div class="aq is-pair${x.nz ? " no-zy" : ""}">${o.bare ? "" : `<p class="aq-lab">${esc(x.ask)}</p>`}<div class="pr"><svg class="pr-lines" aria-hidden="true"></svg><ul class="pr-l">${x.pairs.map((p, i) => `<li><button type="button" class="pr-b" data-l="${i}">${line(p[0], { zy: x.nz ? 0 : 1 })}<i class="pr-dot"></i></button></li>`).join("")}</ul><ul class="pr-r">${right.map((t, i) => `<li><button type="button" class="pr-b" data-r="${i}"><i class="pr-dot"></i>${line(t, { zy: x.nz ? 0 : 1 })}</button></li>`).join("")}</ul></div></div>`);
      host.append(box);
      const Ls = [...box.querySelectorAll("[data-l]")], Rs = [...box.querySelectorAll("[data-r]")], svg = box.querySelector("svg");
      let a = -1, b = -1, shown = false;
      const draw = () => {
        const r = svg.getBoundingClientRect();
        if (!r.width) return;
        svg.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
        const dot = (q) => { const c = q.querySelector(".pr-dot").getBoundingClientRect(); return [c.left + c.width / 2 - r.left, c.top + c.height / 2 - r.top]; };
        svg.innerHTML = x.pairs.map(([l, right0], i) => {
          const out = [];
          const put = (t, cls) => { const j = right.indexOf(t); if (j < 0) return; const [x0, y0] = dot(Ls[i]), [x1, y1] = dot(Rs[j]), m = (x1 - x0) * 0.42; out.push(`<path class="${cls}" pathLength="1" d="M${x0.toFixed(1)} ${y0.toFixed(1)}C${(x0 + m).toFixed(1)} ${y0.toFixed(1)} ${(x1 - m).toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}"/>`); };
          if (v[l]) put(v[l], shown ? (v[l] === right0 ? "is-yes" : "is-wrong") : "is-mine");
          if (shown && v[l] !== right0) put(right0, "is-fix");
          return out.join("");
        }).join("");
      };
      const paint = () => { Ls.forEach((q, i) => { q.classList.toggle("is-on", i === a); q.classList.toggle("is-set", Boolean(v[x.pairs[i][0]])); }); Rs.forEach((q, i) => { q.classList.toggle("is-on", i === b); q.classList.toggle("is-set", Object.values(v).includes(right[i])); }); draw(); };
      const join = () => { if (a < 0 || b < 0) return paint(); const l = x.pairs[a][0], r = right[b]; for (const k of Object.keys(v)) if (v[k] === r) delete v[k]; v[l] = r; a = b = -1; K.sfx("right", Object.keys(v).length); paint(); o.on(); };
      Ls.forEach((q, i) => (q.onclick = () => { K.sfx("tap"); a = a === i ? -1 : i; join(); }));
      Rs.forEach((q, i) => (q.onclick = () => { K.sfx("tap"); b = b === i ? -1 : i; join(); }));
      const ro = g.ResizeObserver ? new ResizeObserver(draw) : null;
      if (ro) ro.observe(box);
      requestAnimationFrame(draw);
      return { get: () => ({ ...v }), full: () => Object.keys(v).length === x.pairs.length, lock: () => (box.inert = true), set: (q) => { Object.assign(v, q || {}); paint(); }, show: () => { shown = true; a = b = -1; paint(); } };
    },
    sort(host, x, o) {
      const items = M.shuffle(x.groups.flatMap((p) => p[1]), M.rng(`${o.seed}/${x.id}`)), v = {};
      const box = el(`<div class="aq is-sort">${o.bare ? "" : `<p class="aq-lab">${esc(x.ask)}</p>`}<div class="so-from" role="group" aria-label="還沒分的">${items.map((t) => `<button type="button" class="sob" data-t="${esc(t)}">${line(t, { zy: x.nz ? 0 : 1 })}</button>`).join("")}</div><div class="so-to" style="--n:${x.groups.length}">${x.groups.map(([n], i) => `<section class="so-box" data-g="${i}"><button type="button" class="so-name">${line(n, { zy: 0 })}</button><div class="so-in"></div></section>`).join("")}</div></div>`);
      host.append(box);
      const from = box.querySelector(".so-from"), boxes = [...box.querySelectorAll(".so-box")], cards = new Map([...box.querySelectorAll(".sob")].map((b) => [b.dataset.t, b]));
      let now = "";
      const paint = () => { cards.forEach((b, t) => { b.classList.toggle("is-on", t === now); const i = x.groups.findIndex((p) => p[0] === v[t]), home = i < 0 ? from : boxes[i].querySelector(".so-in"); if (b.parentNode !== home) home.append(b); }); box.classList.toggle("has-pick", Boolean(now)); };
      cards.forEach((b, t) => (b.onclick = (e) => { e.stopPropagation(); K.sfx("tap"); now = now === t ? "" : t; paint(); }));
      boxes.forEach((q, i) => (q.onclick = () => { const t = now || items.find((y) => !v[y]); if (!t) return; if (!now) { now = t; return paint(); } K.sfx("pick"); v[t] = x.groups[i][0]; now = items.find((y) => !v[y]) || ""; paint(); o.on(); }));
      now = items[0];
      paint();
      return { get: () => ({ ...v }), full: () => items.every((t) => v[t]), lock: () => { box.inert = true; now = ""; paint(); }, set: (a) => { Object.assign(v, a || {}); paint(); }, show: () => { now = ""; cards.forEach((b, t) => { const right = x.groups.find((p) => p[1].includes(t))[0]; b.classList.add(v[t] === right ? "is-yes" : "is-fix"); v[t] = right; }); paint(); } };
    },
    bank(host, x, o) {
      const v = {}, box = el(`<div class="aq is-bank">${o.bare ? "" : `<p class="aq-lab">${esc(x.ask)}</p>`}<div class="bn-w" role="group" aria-label="詞庫">${x.bank.map((w) => `<button type="button" class="bn" data-w="${esc(w)}">${line(w)}</button>`).join("")}</div><ol class="bn-l">${x.items.map(([t], i) => `<li><button type="button" class="bn-t" data-i="${i}">${line(t.split("（）")[0])}<span class="bn-h"></span>${line(t.split("（）")[1])}</button></li>`).join("")}</ol></div>`);
      host.append(box);
      const ls = [...box.querySelectorAll(".bn-t")];
      let at = 0;
      const paint = () => ls.forEach((b, i) => { const w = v[x.items[i][0]]; b.classList.toggle("is-on", i === at); b.querySelector(".bn-h").innerHTML = w ? line(w) : ""; });
      ls.forEach((b, i) => (b.onclick = () => { K.sfx("tap"); at = i; paint(); }));
      box.querySelectorAll(".bn").forEach((b) => (b.onclick = () => { if (at < 0) return; K.sfx("pick"); v[x.items[at][0]] = b.dataset.w; const j = x.items.findIndex(([t]) => !v[t]); at = j >= 0 ? j : at; paint(); o.on(); }));
      paint();
      return { get: () => ({ ...v }), full: () => x.items.every(([t]) => v[t]), lock: () => { box.inert = true; at = -1; paint(); }, set: (a) => { Object.assign(v, a || {}); paint(); }, show: () => ls.forEach((b, i) => { const [t, a] = x.items[i]; b.classList.add(v[t] === a ? "is-yes" : "is-wrong"); if (v[t] !== a) b.querySelector(".bn-h").innerHTML = `<s>${line(v[t] || "　")}</s>${line(a)}`; }) };
    },
    make(host, x, o) {
      const box = el(`<div class="aq is-make">${o.bare ? "" : `<p class="aq-q">${line(x.ask)}</p>`}<label class="visually-hidden" for="mk-${esc(x.id)}">你的句子</label><textarea id="mk-${esc(x.id)}" class="ruled" rows="2" maxlength="200" placeholder="打字、用說的，或寫在紙上都可以"></textarea><ul class="mk-l">${x.keys.map((k, i) => `<li><label><input type="checkbox" data-i="${i}"><span>${line(k)}</span></label></li>`).join("")}</ul></div>`);
      host.append(box);
      const t = box.querySelector("textarea"), on = () => [...box.querySelectorAll("input")].filter((b) => b.checked).map((b) => Number(b.dataset.i));
      box.querySelector(".mk-l").hidden = Boolean(o.exam);
      t.oninput = () => o.on();
      box.addEventListener("change", () => o.on());
      return { get: () => ({ t: t.value.trim(), on: on() }), full: () => (o.exam ? Boolean(t.value.trim()) : on().length > 0), lock: () => (t.readOnly = true), set: (a) => { t.value = (a && a.t) || ""; box.querySelectorAll("input").forEach((b) => (b.checked = Boolean(a && (a.on || []).includes(Number(b.dataset.i))))); }, show: () => { box.querySelector(".mk-l").hidden = false; if (!box.querySelector(".mk-e")) box.append(el(`<div class="mk-e"><p>可以這樣說</p>${x.e.map((e) => `<p class="aq-q">${line(e)}</p>`).join("")}</div>`)); } };
    },
    slot(host, x, o) { return L.BagSlot(host, x, o); },
  };

  // 信、信封：把每一格的名稱放回去（康軒二上「認識書信」「信封的寫法」這一類）
  const SLOTS = {
    letter: { q: ["對收信人的稱呼", "問候的話", "想說的事", "祝福的話", "寫信的人", "寫信的日期"], t: ["親愛的小安：", "你最近好嗎？", "下個星期日是我的生日，請你來我家玩。", "祝　天天開心", "小美上", "一月五日"] },
    envV: { q: ["貼郵票", "收信人的地址", "收信人的姓名", "寄信人的地址和姓名"], t: ["郵票", "臺北市中正區花園路一號", "林小安先生啟", "新竹市東區光明路二號　王緘"] },
    envH: { q: ["貼郵票", "寄信人的地址和姓名", "收信人的地址和姓名"], t: ["郵票", "新竹市東區光明路二號　王小美", "臺北市中正區花園路一號　林小安先生收"] },
  };
  // 信封上的地址和姓名分兩行寫
  const slotText = (t) => (t[0] === "祝" ? line(t, { zy: 0 }) : t.split("　").map((x) => line(x, { zy: 0 })).join("<br>"));
  L.BagSlot = function slot(host, x, o) {
    const S = SLOTS[x.slot], v = {}, names = M.shuffle(S.q, M.rng(`${o.seed}/${x.id}`));
    const box = el(`<div class="aq is-slot is-${x.slot}">${o.bare ? "" : `<p class="aq-lab">${esc(x.ask)}</p>`}<div class="sl-names" role="group" aria-label="名稱">${names.map((n) => `<button type="button" class="sl-n" data-n="${esc(n)}">${line(n)}</button>`).join("")}</div><div class="sl-paper">${S.t.map((t, i) => `<span role="button" tabindex="0" class="sl sl-${i}" data-i="${i}"><span class="sl-t">${slotText(t)}</span><span class="sl-tag"></span></span>`).join("")}</div></div>`);
    host.append(box);
    const ns = [...box.querySelectorAll(".sl-n")], ss = [...box.querySelectorAll(".sl")];
    let now = names[0];
    const paint = () => { ns.forEach((b) => { const used = Object.values(v).includes(b.dataset.n); b.classList.toggle("is-on", b.dataset.n === now); b.classList.toggle("is-gone", used); }); ss.forEach((b, i) => { b.querySelector(".sl-tag").textContent = v[i] || ""; b.classList.toggle("is-set", Boolean(v[i])); }); };
    ns.forEach((b) => (b.onclick = () => { K.sfx("tap"); now = b.dataset.n; paint(); }));
    ss.forEach((b, i) => (b.onclick = () => { if (!now) return; K.sfx("pick"); for (const k of Object.keys(v)) if (v[k] === now) delete v[k]; v[i] = now; now = names.find((n) => !Object.values(v).includes(n)) || ""; paint(); o.on(); }));
    paint();
    const right = () => S.q.filter((n, i) => v[i] === n).length;
    return { get: () => ({ v: { ...v }, ok: right() === S.q.length, part: right() / S.q.length }), full: () => Object.keys(v).length === S.q.length, lock: () => (box.inert = true), set: (a) => { Object.assign(v, (a && a.v) || {}); paint(); }, show: () => ss.forEach((b, i) => { b.classList.add(v[i] === S.q[i] ? "is-yes" : "is-wrong"); b.querySelector(".sl-tag").textContent = S.q[i]; }) };
  };
  // 黑板上的樣子：名稱都標好了
  const sheet = (k) => `<div class="aq is-slot is-${k} is-shown"><div class="sl-paper">${SLOTS[k].t.map((t, i) => `<span class="sl sl-${i} is-set"><span class="sl-t">${slotText(t)}</span><span class="sl-tag">${esc(SLOTS[k].q[i])}</span></span>`).join("")}</div></div>`;
  // 有圖的題目：圖放在題目上面
  const mount = (host, x, o = {}) => {
    const w = T[x.k](host, x, { seed: 1, on() {}, ...o });
    if (x.fig && !o.bare) { const box = [...host.children].pop(), f = L.BagStore.figHTML(x.fig, "is-ask"); if (f) { box.classList.add("has-fg"); box.insertAdjacentHTML("afterbegin", f); L.BagStore.figs(box); } }
    return w;
  };

  // 一篇短文（課外閱讀）。直的：考卷；橫的：一題一題做的時候。詩一行一行；信的開頭和結尾自己一行；通知單是表格
  function passage(r, { head = true } = {}) {
    const para = (t, cls = "") => `<p class="${cls}">${line(t)}</p>`;
    let html = "";
    if (r.table) { const rows = r.x.filter((t) => t.includes("｜")), rest = (f) => r.x.filter((t, i) => !t.includes("｜") && f(i)); const first = r.x.findIndex((t) => t.includes("｜")); html = rest((i) => i < first).map((t) => para(t, "is-para")).join("") + `<div class="ps-table">${rows.map((t) => { const [a, ...z] = t.split("｜"); return `<div><b>${line(a)}</b><span>${line(z.join("｜"))}</span></div>`; }).join("")}</div>` + rest((i) => i > first).map((t) => para(t, "is-para")).join(""); }
    else if (r.letter) { const n = r.x.findIndex((t) => t === "祝"); html = r.x.map((t, i) => para(t, i === 0 ? "is-top" : i === n ? "is-in" : i === n + 1 ? "is-top" : i > n + 1 && n >= 0 ? "is-end" : "is-para")).join(""); }
    else if (r.x.some((t) => t.includes("|"))) html = r.x.map((t) => `<div class="ps-v">${t.split("|").map((q) => para(q)).join("")}</div>`).join("");
    else html = r.x.map((t) => para(t, "is-para")).join("");
    return `<article class="ps${r.table ? " is-table" : r.letter ? " is-letter" : ""}">${head ? `<h3>${line(r.t)}</h3>` : ""}${html}</article>`;
  }
  // 一題寫成一行（錯題、考卷的解答）：題目裡把要考的字標起來
  function brief(x) {
    if (x.k === "hz" || x.k === "zy") return `<span class="bk">${K.run(x.s, { zy: 0, box: (i, y) => (i === x.at ? char(y.c, x.z, "is-key") : null) })}</span>`;
    if (x.k === "rad") return `${char(x.c, x.z)}<span class="br-t">${esc(x.r)}部，一共 ${x.b} 畫</span>`;
    if (x.k === "num") { let n = 0; return line(x.n.replace(/□/g, () => ` ${x.a[n++]} `), { zy: 0 }); }
    if (x.k === "pick") return `${line(x.ask, { zy: 0 })}<span class="br-a">${line(x.opts[0], { zy: 0 })}</span>`;
    if (x.k === "fix") return `${line(x.x, { zy: 0 })}<span class="br-a">${esc(answerText(x))}</span>`;
    if (x.k === "mark") { let n = 0; return line(x.m.replace(/□/g, () => x.a[n++]), { zy: 0 }); }
    return `${esc(x.ask)}<span class="br-a">${esc(answerText(x))}</span>`;
  }

  // ---------- 改 ----------
  // 寫的國字要先等筆順讀好。回傳 { score 0–1, ok, hand 手寫看出什麼 }
  async function judge(x, a, pool = []) {
    if (x.k === "hz") {
      await L.Write.load([x.c, ...x.like, ...pool]).catch(() => {});
      const r = L.BagHand.look((a && a.ink) || [], x.c, x.like, pool);
      return { score: r.ok ? 1 : 0, ok: Boolean(r.ok), hand: r };
    }
    const score = x.k === "slot" ? (a && a.part) || 0 : M.grade(x, a);
    return { score, ok: score > 0.999 };
  }
  // 手寫錯在哪裡
  const handText = (x, r) => (r.why === "blank" ? "還沒寫" : r.why === "other" ? `寫成「${r.as}」了` : r.why === "less" ? "好像少了筆畫" : r.why === "more" ? "好像多了筆畫" : "和標準的字不太一樣");
  // 紅筆改錯了：孩子寫的、標準的放在一起，請大人看。回傳 true 就算寫對
  const second = (x, ink, r) => new Promise((ok) => {
    const b = L.BagHome.dialog(`<form method="dialog"><h2>請大人看這個字</h2><div class="sec"><figure>${P.inkSVG(ink)}<figcaption>寫的</figcaption></figure><figure>${P.stdSVG(x.c)}<figcaption>課本的</figcaption></figure></div><p>電腦看起來${r && r.why === "other" ? `像「${esc(r.as)}」` : r && r.why === "less" ? "少了筆畫" : r && r.why === "more" ? "多了筆畫" : "和標準的字不太一樣"}。電腦會看錯，以大人看的為準</p><div class="actions"><button type="submit" class="button" value="ok">寫對了</button><button type="submit" class="button secondary" value="">沒有寫對</button></div></form>`, "is-sec");
    b.addEventListener("close", () => ok(b.returnValue === "ok"));
  });
  // 答案是什麼（家長的解答、列印用）
  function answerText(x) {
    if (x.k === "hz") return x.c;
    if (x.k === "zy") return x.z;
    if (x.k === "rad") return `${x.r}部，${x.b} 畫`;
    if (x.k === "pick") return x.opts[0];
    if (x.k === "fix") return `「${cs(x.x)[x.at]}」要改成「${x.to}」`;
    if (x.k === "mark" || x.k === "num") return x.a.join("　");
    if (x.k === "order") return x.ev ? x.parts.map((t, i) => `${i + 1} ${t}`).join("；") : x.parts.join("");
    if (x.k === "pair") return x.pairs.map((p) => p.join("")).join("；");
    if (x.k === "sort") return x.groups.map(([n, l]) => `${n}：${l.join("、")}`).join("；");
    if (x.k === "bank") return x.items.map(([t, a]) => t.replace("（）", `（${a}）`)).join("；");
    if (x.k === "make") return `例：${x.e[0]}`;
    return "";
  }

  // ---------- 一題做完馬上知道（測一測、重點、錯題） ----------
  // o：{ seed, pool, deps, head 題號那一行, last 是不是最後一題, run 連對, onDone({ score, ok }) 改好了, next() 下一題 }
  function learn(host, x, o) {
    const d = o.deps, wrap = el(`<div class="lq is-${x.k}"><div class="lq-mark" aria-hidden="true"></div><div class="lq-ask"></div><div class="lq-why" role="status"></div><div class="lq-acts"><button type="button" class="button lq-go" disabled>看看對不對</button></div></div>`);
    host.append(wrap);
    const go = wrap.querySelector(".lq-go"), why = wrap.querySelector(".lq-why"), acts = wrap.querySelector(".lq-acts"), t0 = performance.now();
    let state = "ask";
    if (o.read) wrap.querySelector(".lq-ask").append(el(`<details class="lq-read" open><summary>讀一讀</summary>${passage(o.read)}</details>`));
    if (x.k === "zy") wrap.querySelector(".lq-ask").append(el(`<p class="aq-lab">寫出這個字的注音</p>`));
    if (x.k === "hz" && !x.ear) wrap.querySelector(".lq-ask").append(el(`<p class="aq-lab">看注音，寫國字</p>`));
    if (x.ear) {
      const t = `${x.s}，${x.s}的${x.c}`, p = el(`<p class="aq-lab is-ear"><button type="button" class="bt-s">${K.icon("say")}<span>再聽一次</span></button><button type="button" class="bt-s">${K.icon("eye")}<span>看注音</span></button></p>`), [a, b] = p.querySelectorAll("button");
      wrap.querySelector(".lq-ask").append(p);
      a.onclick = () => d.talk(t);
      b.onclick = () => { b.disabled = true; wrap.querySelector(".aq").classList.remove("is-ear"); };
      setTimeout(() => wrap.isConnected && d.talk(t), 260);
    }
    if (x.k === "fix" || x.k === "mark") wrap.querySelector(".lq-ask").append(el(`<p class="aq-lab is-q">${esc(x.ask)}</p>`));
    const w = mount(wrap.querySelector(".lq-ask"), x, { seed: o.seed, pool: o.pool, on: () => { if (state === "ask") go.disabled = !w.full(); else if (state === "redo") go.disabled = !w.full(); }, enter: () => !go.disabled && go.click(), say: d.talk && L.Sure && L.Sure.on() ? (t) => d.talk(t) : null });
    const q = wrap.querySelector("[data-say]");
    if (q && d.talk) { const b = el(`<button type="button" class="aq-say" aria-label="念題目">${K.icon("say")}</button>`); q.append(b); b.onclick = () => d.talk(q.dataset.say); }
    const nextBtn = (t) => { acts.innerHTML = ""; const b = el(`<button type="button" class="button lq-next">${t || (o.last ? "看結果" : "下一題")}</button>`); acts.append(b); b.onclick = () => o.next(); setTimeout(() => b.isConnected && b.focus({ preventScroll: true }), 60); return b; };
    go.onclick = async () => {
      if (go.disabled) return;
      go.disabled = true;
      if (state === "redo") return again();
      state = "wait";
      if (L.Read && L.Read.stop) L.Read.stop();
      const a = w.get(), r = await judge(x, a, o.pool);
      if (!wrap.isConnected) return;
      const part = !r.ok && r.score > 0;
      wrap.dataset.r = r.ok ? "ok" : part ? "part" : "no";
      wrap.querySelector(".lq-mark").innerHTML = K.red(r.ok ? "o" : part ? "half" : "x");
      if (x.k !== "hz" || r.ok) w.lock();
      if (x.k !== "hz") w.show();
      const cheer = r.ok && L.Joy ? L.Joy.say({ streak: ((o.run && o.run.n) || 0) + 1, back: Boolean(o.run && o.run.miss), think: L.Cheer && L.Cheer.isThink("quiz", performance.now() - t0), fixed: Boolean(o.fixed) }) : null;
      if (o.run) { o.run.n = r.ok ? (o.run.n || 0) + 1 : 0; o.run.miss = !r.ok; }
      if (!r.ok && L.Sfx && L.Sfx.result) L.Sfx.result(false);
      const reason = x.why ? `<p class="lq-t">${line(x.why)}</p>` : "";
      if (r.ok) why.innerHTML = cheer ? `<div class="success has-cheer">${L.Joy.card(cheer)}${reason}</div>` : `<p class="lq-ok">答對了</p>${reason}`;
      else if (x.k === "hz") why.innerHTML = `<p class="lq-bad">${esc(handText(x, r.hand))}。看一次怎麼寫，再寫一遍</p>`;
      else if (x.k === "zy") why.innerHTML = `<p class="lq-bad">「${esc(x.c)}」在這裡念 <b class="zb-in">${K.zyBox(x.z)}</b></p>`;
      else if (x.k === "rad") why.innerHTML = `<p class="lq-bad">「${esc(x.c)}」是${esc(x.r)}部，部首以外 ${x.a} 畫，一共 ${x.b} 畫</p>`;
      else if (x.k === "make") why.innerHTML = `<p class="lq-ok">寫好了。唸給家人聽聽看</p>`;
      else why.innerHTML = (x.k === "pick" ? `<p class="lq-bad">答案是${line(x.opts[0])}</p>` : `<p class="lq-bad">${part ? "對了一部分，紅筆改的再看一次" : "紅筆改的才是對的，再看一次"}</p>`) + reason;
      o.onDone({ score: x.k === "make" ? 1 : r.score, ok: x.k === "make" ? true : r.ok });
      if (x.k === "hz" && !r.ok) { why.scrollIntoView({ block: "nearest", behavior: K.still() ? "auto" : "smooth" }); return redo(r); }
      nextBtn();
      why.scrollIntoView({ block: "nearest", behavior: K.still() ? "auto" : "smooth" });
    };
    // 國字寫錯：先看筆順，再寫一次才能往下（訂正）
    async function redo(r) {
      const mine = ((w.get() || {}).ink || []).map((s) => s.slice());
      state = "demo";
      w.pad.lock();
      acts.innerHTML = "";
      if (r.hand.why !== "blank") { w.pad.show(x.c); await K.wait(K.still() ? 900 : 1500); }
      w.pad.lock(false);
      w.pad.clear();
      w.pad.lock();
      await w.pad.demo(x.c);
      if (!wrap.isConnected) return;
      await K.wait(700);
      w.pad.hide();
      w.pad.lock(false);
      state = "redo";
      why.innerHTML = `<p class="lq-bad">換你寫一次「${esc(x.c)}」</p>`;
      acts.append(go);
      go.textContent = "訂正好了";
      go.disabled = true;
      if (!o.onPass || r.hand.why === "blank") return;
      const ask = el(`<button type="button" class="lq-adult">寫對了卻說錯？請大人看</button>`);
      acts.append(ask);
      ask.onclick = async () => {
        if (!(await second(x, mine, r.hand)) || !wrap.isConnected) return;
        o.onPass();
        w.set({ ink: mine });
        w.lock();
        wrap.dataset.r = "ok";
        wrap.querySelector(".lq-mark").innerHTML = K.red("o");
        why.innerHTML = `<p class="lq-ok">大人說寫對了</p>`;
        if (L.Sfx) L.Sfx.play("right", 3);
        nextBtn();
      };
    }
    async function again() {
      const r = await judge(x, w.get(), o.pool);
      if (r.ok) { w.lock(); w.show(); why.innerHTML = `<p class="lq-ok">這次寫對了</p>`; wrap.querySelector(".lq-mark").innerHTML = K.red("v"); if (L.Sfx) L.Sfx.play("right", 3); return void nextBtn(); }
      why.innerHTML = `<p class="lq-bad">${esc(handText(x, r.hand))}，照著紅色的字再寫一次</p>`;
      w.pad.clear();
      w.pad.show(x.c);
      go.disabled = true;
      const skip = el(`<button type="button" class="button secondary">先往下</button>`);
      if (!acts.querySelector(".secondary")) { acts.append(skip); skip.onclick = () => o.next(); }
    }
    return { w, wrap };
  }
  L.BagAsk = { mount, learn, judge, second, answerText, handText, sheet, passage, brief, SLOTS };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/art.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材用的圖（2027-01-01）：課文旁邊的小圖、立體書裡的人和東西。全部自己畫（圖庫的小圖來自 Fluent Emoji，見 js/kid-pics.js），
  // 沒有照著課本的插圖。畫法和 js/story-art.js 一樣：原點在腳底中間，墨線 5。教材包用名字指定要哪一張（art、立體書的圖）
  const A = L.TownArt, S = L.StoryArt;
  const { C, INK, PAPER, p, r, c, e, t, pic, range } = A;
  const { FACE, HAIR, CAST, PROP, figure, line, tube, G } = S;
  const NONE = 'stroke="none"';
  const n1 = (v) => Math.round(v * 10) / 10;
  const face = (x, y, k, f) => `<g transform="translate(${x} ${y}) scale(${k})">${(FACE[f] || FACE.smile)()}</g>`;
  const crown = (y, k = 1) => G(0, y, k, p("M-30 0L-37 -37L-17 -20L0 -46L17 -20L37 -37L30 0Z", C.sun) + c(-37, -40, 5.5, C.red, 'stroke-width="4"') + c(0, -50, 6.500, C.red, 'stroke-width="4"') + c(37, -40, 5.500, C.red, 'stroke-width="4"') + line("M-27 -8H27", 3.6, "#c98a2a"));
  const curl = line("M-20 13q9 9 20 0q11 9 20 0", 9) + line("M-20 13q9 9 20 0q11 9 20 0", 4.500, "#8a5a3a"); // 兩撇翹鬍子
  const dots = (list, k, f) => list.map(([x, y]) => c(x, y, k, f, NONE)).join("");
  const steam = (x, y, k = 1) => G(x, y, k, line("M-16 0q-9 -11 0 -22t0 -22M4 -4q-9 -11 0 -22t0 -22M24 0q-9 -11 0 -22t0 -22", 5, "#c3d3d6"));
  const shine = (x, y, k = 1) => G(x, y, k, p("M0 -15Q3 -3 15 0Q3 3 0 15Q-3 3 -15 0Q-3 -3 0 -15Z", C.sun, 'stroke-width="3"'));

  Object.assign(CAST, {
    大臣: { age: "old", top: "#54687a", coat: "#54687a", bot: "#33343a", hair: ["thin", "#c9c6bd"], tie: C.sun, face: "worry", l: "front", r: "chin" },
    大個子: { age: "adult", top: "#7f5877", bot: "#33343a", hair: ["side", "#2b1c12"], hat: ["top"], face: "calm" },
    小個子: { age: "small", top: "#4f9150", bot: "#8a5a3a", hair: ["curl", "#7a3f1f"], face: "grin" },
    說真話的孩子: { age: "small", top: C.sun, bot: C.navy, hair: ["spike", "#2b1c12"], face: "shock" },
    大嬸: { age: "adult", top: "#d98a9c", bot: "#7a5a6b", skirt: 1, hair: ["bun", "#5a3a26"], apron: "#fff3cf", face: "happy" },
    曹沖: { robe: 1, age: "small", top: "#cf4a34", trim: "#fffaf0", sash: "#f0c24b", hair: ["zong", "#2b1c12"], face: "happy" },
    真真: { top: "#e8705a", bot: C.navy, skirt: 1, hair: ["pony", "#2b1c12"], face: "happy" },
    靜如: { top: "#8fb8b0", bot: "#54687a", skirt: 1, hair: ["bob", "#2b1c12"], face: "smile" },
  });
  // 圓鼓鼓的外套：冬天的孩子
  const puffy = (o) => {
    const f = o.f, d = o.d;
    return tube("M-13 -34V-8M13 -34V-8", o.bot || C.navy, 15) + e(-17, -4, 16, 7.500, o.shoe || C.brick) + e(17, -4, 16, 7.500, o.shoe || C.brick) +
      tube(o.l || "M-38 -92Q-62 -78 -60 -50", f, 22) + tube(o.r || "M38 -92Q62 -78 60 -50", f, 22) +
      p("M-40 -108Q-58 -70 -46 -32Q0 -18 46 -32Q58 -70 40 -108Z", f) + line("M-49 -84Q0 -70 49 -84M-52 -58Q0 -44 52 -58", 4, d) + line("M0 -106V-26", 4, d) +
      G(0, -146, 1.080, (HAIR[o.hair || "short"](o.hc || "#2b1c12").b || "") + c(0, 0, 31, C.skin) + (FACE[o.face || "happy"])() + (HAIR[o.hair || "short"](o.hc || "#2b1c12").f || "")) + p("M-31 -122Q0 -102 31 -122L34 -104Q0 -84 -34 -104Z", o.scarf || C.red) + p("M12 -104L34 -70L20 -64L4 -98Z", o.scarf || C.red) +
      (o.hat ? p("M-34 -152Q-36 -196 0 -196T34 -152Z", o.hat) + r(-38, -160, 76, 15, PAPER, 7) + c(0, -200, 10, PAPER) : "");
  };
  // 穿著動物衣服的孩子。kind：croc 鱷魚雨衣 | lion 獅子 | dino 恐龍 | shark 背鯊魚書包 | toucan 戴大嘴鳥帽子
  const dress = (kind) => {
    const suit = { croc: "#58a657", lion: "#e9a83e", dino: "#7f9fd0", shark: "#f7c93c", toucan: "#e8705a" }[kind], own = kind === "croc" || kind === "lion" || kind === "dino";
    const back = kind === "croc" ? p("M30 -30Q86 -26 96 -58Q74 -48 40 -58Z", suit) : kind === "dino" ? p("M28 -30Q92 -22 104 -66Q76 -48 40 -62Z", suit) + p("M60 -40l8 -18l8 14ZM78 -44l8 -18l6 14Z", C.sun, 'stroke-width="3.6"') : kind === "lion" ? tube("M34 -44Q84 -40 82 -84", suit, 7) + e(82, -92, 12, 15, "#a9622a") : "";
    const pack = kind === "shark" ? p("M-52 -104Q-92 -96 -88 -56Q-76 -36 -36 -44V-104Z", "#7c98ac") + p("M-86 -78L-112 -96L-92 -58Z", "#7c98ac") + p("M-78 -52Q-60 -44 -40 -50L-44 -66Q-60 -60 -80 -66Z", PAPER, 'stroke-width="3.6"') + c(-66, -84, 4, INK, NONE) : "";
    const body = p("M-26 -108Q-40 -70 -36 -34H36Q40 -70 26 -108Z", suit) + (own ? p("M-15 -98Q-20 -66 -16 -38H16Q20 -66 15 -98Z", kind === "lion" ? "#f7d9a8" : "#dff0c4", 'stroke-width="3.6"') : line("M0 -106V-36", 4));
    const head = G(0, -140, 1.080, (kind === "lion" ? range(12).map((i) => { const a = (i / 12) * Math.PI * 2; return c(Math.cos(a) * 37, Math.sin(a) * 37, 13, "#a9622a", 'stroke-width="4"'); }).join("") : "") + (own ? c(0, 0, 38, suit) : "") + c(0, 2, 29, C.skin) + FACE.happy() + (own ? "" : HAIR.short("#2b1c12").f));
    const top = kind === "croc" ? G(0, -176, 1, p("M-34 8Q-40 -26 -18 -28Q0 -40 18 -28Q40 -26 34 8Q0 -8 -34 8Z", suit) + c(-17, -28, 9, PAPER) + c(17, -28, 9, PAPER) + c(-16, -27, 3.600, INK, NONE) + c(18, -27, 3.600, INK, NONE) + p("M-26 6l7 11l7 -13l7 13l6 -13l7 13l7 -13l7 11l4 -9", PAPER, 'stroke-width="3.4"')) : kind === "lion" ? c(-30, -174, 11, suit) + c(30, -174, 11, suit) : kind === "dino" ? p("M-20 -176l8 -22l12 18l12 -20l10 24Z", C.sun, 'stroke-width="4"') : kind === "toucan" ? p("M-34 -148Q-36 -190 0 -190T34 -148Q0 -160 -34 -148Z", INK) + p("M20 -176Q84 -186 92 -146Q60 -154 26 -152Z", C.orange) + p("M66 -174Q90 -168 92 -146L70 -152Z", C.red, 'stroke-width="4"') + c(8, -172, 7, PAPER) + c(10, -172, 3.400, INK, NONE) : "";
    return back + tube("M-13 -36V-8M13 -36V-8", own ? suit : C.navy, 15) + e(-17, -4, 16, 7.500, C.brick) + e(17, -4, 16, 7.500, C.brick) + pack + tube("M-26 -96Q-52 -84 -50 -56", suit, 14) + tube("M26 -96Q54 -106 58 -134", suit, 14) + c(-50, -50, 8, C.skin, 'stroke-width="4"') + c(59, -140, 8, C.skin, 'stroke-width="4"') + body + head + top;
  };
  // 黑面琵鷺：臉和嘴是黑的，嘴像湯匙，白色的羽毛
  const spoon = (how) => {
    const W = "#fbfaf4", K = "#26292c";
    const bill = (x, y, a, k = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${p("M0 -8Q-46 -10 -68 -14Q-92 -18 -94 -2Q-94 14 -70 10Q-46 6 0 9Z", K) + line("M-14 0Q-50 -2 -78 -2", 3, "#6b7075")}</g>`;
    if (how === "fly") return p("M-26 -92Q-92 -196 -168 -190Q-128 -160 -138 -146Q-104 -138 -108 -122Q-60 -100 -26 -84Z", W) + p("M20 -92Q78 -206 158 -206Q120 -172 132 -158Q98 -148 100 -130Q62 -100 24 -82Z", W) + p("M-70 -80Q-20 -118 46 -92Q92 -82 118 -62Q70 -44 20 -56Q-30 -48 -70 -80Z", W) + line("M100 -62L158 -46M96 -56L150 -36", 7, K) + p("M-62 -78Q-104 -92 -122 -80", "none", 'stroke-width="24"') + line("M-62 -78Q-104 -92 -122 -80", 15, W) + c(-124, -82, 17, K) + c(-126, -86, 3.500, C.red, NONE) + bill(-134, -80, -8, 0.86);
    const legs = line("M-8 -62V-6M14 -62V-6", 9) + line("M-8 -62V-6M14 -62V-6", 3.500, "#4b4f53") + line("M-22 -3H4M2 -3H28", 6);
    const body = p("M-46 -92Q-30 -138 34 -128Q92 -118 104 -74Q66 -52 14 -54Q-38 -54 -46 -92Z", W) + line("M30 -112Q66 -106 92 -78M18 -96Q50 -92 78 -70", 3.600, "#c9c6ba");
    if (how === "fish") return legs + body + p("M-30 -102Q-74 -108 -80 -66", "none", 'stroke-width="26"') + line("M-30 -102Q-74 -108 -80 -66", 17, W) + c(-82, -60, 17, K) + c(-86, -64, 3.500, C.red, NONE) + bill(-86, -50, -72, 0.9);
    if (how === "wash") return legs + p("M10 -110Q60 -196 122 -188Q96 -160 104 -146Q70 -120 40 -92Z", W) + body + p("M-34 -104Q-66 -128 -52 -166", "none", 'stroke-width="26"') + line("M-34 -104Q-66 -128 -52 -166", 17, W) + p("M-44 -186Q-22 -200 -10 -186Q-20 -178 -34 -172Z", W) + c(-54, -176, 18, K) + c(-58, -180, 3.600, C.red, NONE) + bill(-66, -174, 6, 0.86) + [[-26, -40], [40, -34], [96, -46], [120, -96], [-70, -84]].map(([x, y]) => p(`M${x} ${y - 13}q8 11 0 17q-8 -6 0 -17Z`, C.water, 'stroke-width="3"')).join("");
    return legs + body + p("M-34 -104Q-70 -128 -54 -168", "none", 'stroke-width="26"') + line("M-34 -104Q-70 -128 -54 -168", 17, W) + p("M-46 -188Q-20 -206 -6 -188Q-18 -178 -36 -174Z", W) + p("M-62 -138Q-50 -128 -38 -132", "none", `stroke="#f0c24b" stroke-width="7"`) + c(-56, -178, 18, K) + c(-60, -182, 3.600, C.red, NONE) + bill(-68, -174, 8, 0.92);
  };
  const boatHull = (f = "#a9622a") => p("M-236 -74H236L206 -14Q198 0 176 0H-176Q-198 0 -206 -14Z", f) + line("M-224 -50H224M-214 -28H214", 4, "#8a4a1e") + r(-246, -88, 492, 20, "#c98a4b", 6);
  // 煙火：一朵。k：大小，f：顏色
  const burst = (x, y, k, f, f2) => G(x, y, k, range(12).map((i) => { const a = (i / 12) * Math.PI * 2, u = i % 2 ? 34 : 50; return line(`M${n1(Math.cos(a) * 14)} ${n1(Math.sin(a) * 14)}L${n1(Math.cos(a) * u)} ${n1(Math.sin(a) * u)}`, 6, i % 2 ? f2 : f) + c(Math.cos(a) * (u + 9), Math.sin(a) * (u + 9), 4.500, i % 2 ? f : f2, NONE); }).join("") + c(0, 0, 7, PAPER, NONE));

  Object.assign(PROP, {
    // ---------- 國王、衣裳 ----------
    國王: (x = "", f = "smile") => {
      const bare = x === "bare", arm = bare ? C.skin : "#3f5f86";
      return (bare ? "" : p("M-42 -152Q-98 -70 -86 -12Q0 10 86 -12Q98 -70 42 -152Z", C.red) + p("M-88 -20Q0 2 88 -20L86 -4Q0 16 -86 -4Z", PAPER) + dots([[-62, -4], [-32, 1], [0, 3], [32, 1], [62, -4]], 3.500, INK)) +
        tube("M-22 -46V-12", bare ? C.skin : PAPER, 19) + tube("M22 -46V-12", bare ? C.skin : PAPER, 19) + e(-27, -6, 20, 9, C.dark) + e(27, -6, 20, 9, C.dark) +
        tube(bare ? "M-48 -122Q-84 -128 -92 -164" : "M-48 -122Q-82 -100 -66 -76", arm, 17) + tube(bare ? "M48 -122Q84 -100 74 -68" : "M48 -122Q86 -126 94 -160", arm, 17) + c(bare ? -93 : -62, bare ? -170 : -72, 10, C.skin) + c(bare ? 72 : 95, bare ? -62 : -166, 10, C.skin) +
        e(0, -94, 58, 60, bare ? PAPER : "#3f5f86") + (bare ? line("M-18 -148V-126Q0 -112 18 -126V-148", 4) + p("M-55 -74Q0 -58 55 -74Q52 -36 30 -36H4L0 -46L-4 -36H-30Q-52 -36 -55 -74Z", C.pink) + dots([[-32, -56], [28, -54], [-12, -62], [44, -62]], 4.500, C.red) : line("M0 -150V-38", 4, C.sun) + dots([[-13, -118], [-13, -94], [-13, -70]], 4.500, C.sun) + dots([[13, -118], [13, -94], [13, -70]], 4.500, C.sun)) +
        c(0, -180, 38, C.skin) + face(0, -180, 1.120, f) + G(0, -180, 1.120, curl) + (bare ? "" : p("M-34 -152Q0 -132 34 -152L42 -136Q0 -114 -42 -136Z", PAPER) + dots([[-22, -138], [0, -132], [22, -138]], 3.200, INK)) + crown(-212);
    },
    空織布架: () => r(-120, -176, 14, 176, C.oak, 4) + r(106, -176, 14, 176, C.oak, 4) + r(-132, -184, 264, 16, C.wood, 6) + r(-132, -34, 264, 16, C.wood, 6) + `<g opacity=".55">${range(9).map((i) => line(`M${-92 + i * 23} -166V-36`, 2.400, "#b9b3a2")).join("")}</g>` + line("M-86 -128q20 -18 40 0t40 0t40 0t40 0", 3, "#d8b9d8") + shine(-52, -104) + shine(28, -80, 0.8) + shine(66, -132, 0.7),
    剪刀布尺: () => pic("scissors", -34, 0, 88) + p("M8 -6Q70 -20 88 -52Q96 -78 66 -76Q40 -70 56 -48Q72 -30 104 -40", "none", 'stroke-width="17"') + line("M8 -6Q70 -20 88 -52Q96 -78 66 -76Q40 -70 56 -48Q72 -30 104 -40", 9, C.sun),
    全身鏡: () => line("M-46 -8L-64 0M46 -8L64 0", 9) + r(-62, -214, 124, 208, C.sun, 60) + r(-48, -200, 96, 180, "#d6ecf2", 46) + line("M-26 -150L6 -182M-26 -118L26 -170", 5, PAPER),
    拍手的人: (n = "4") => range(Number(n)).map((i) => G(-128 + i * (256 / Math.max(1, Number(n) - 1)), i % 2 ? -4 : 0, 0.920, figure({ age: ["adult", "kid", "old", "kid"][i % 4], top: [C.leaf, C.orange, "#8fb0c9", C.pink][i % 4], bot: ["#54606a", C.navy, "#6b6f72", "#7a5a6b"][i % 4], skirt: i % 4 === 3, hair: [["side", "#5a3a26"], ["bob", "#2b1c12"], ["thin", "#c9c6bd"], ["pony", "#7a3f1f"]][i % 4], face: ["happy", "smile", "happy", "happy"][i % 4], l: "front", r: "front" }))).join(""),
    // ---------- 口渴的小熊 ----------
    烏鴉: (x = "") => line("M-6 -30V-4M12 -30V-4", 6) + p("M-60 -60Q-44 -118 4 -112Q50 -106 60 -66L104 -40Q60 -28 20 -28Q-46 -24 -60 -60Z", "#33343a") + line("M2 -82Q36 -78 58 -52", 4, "#6b6f78") + c(-44, -106, 28, "#33343a") + p("M-66 -112L-108 -96L-64 -92Z", C.sun) + c(-50, -112, 7, PAPER, 'stroke-width="3"') + c(-51, -112, 3, INK, NONE) + (x === "stone" ? p("M-120 -104q-4 -16 12 -16q16 2 12 16Z", "#b9b3a2") : ""),
    水瓶: (x = "half") => {
      const y = { low: -44, half: -72, high: -132, full: -132 }[x] || -72;
      return p("M-46 0Q-58 0 -58 -14V-100Q-58 -122 -30 -132V-160H30V-132Q58 -122 58 -100V-14Q58 0 46 0Z", "#e6f3f5") + p(`M-54 ${y}Q-26 ${y - 7} 0 ${y}T54 ${y}V-14Q54 -4 46 -4H-46Q-54 -4 -54 -14Z`, C.water, 'stroke-width="3.6"') + (x === "high" || x === "low" ? [[-34, -14], [-6, -12], [24, -14], [-20, -34], [10, -33], [36, -32], [-38, -48], [-6, -54], [24, -52]].slice(0, x === "low" ? 3 : 9).map(([a, b], i) => e(a, b, 16, 12, ["#b9b3a2", "#cfc9b8", "#a59f90"][i % 3], 'stroke-width="3.6"')).join("") : "") + r(-36, -170, 72, 14, "#dff0f2", 5) + line("M-42 -98V-40", 5, PAPER);
    },
    小石頭: () => [[-52, 0, 26], [-10, 0, 30], [38, 0, 27], [-30, -24, 24], [14, -26, 25]].map(([x, y, q], i) => p(`M${x - q} ${y}Q${x - q * 1.100} ${y - q * 0.8} ${x - q * 0.3} ${y - q}Q${x + q * 0.8} ${y - q * 1.100} ${x + q} ${y - q * 0.2}Q${x + q * 0.9} ${y} ${x + q * 0.6} ${y}Z`, ["#b9b3a2", "#cfc9b8", "#a59f90"][i % 3])).join(""),
    小馬: (f = "happy") => line("M-34 -64V-6M-10 -60V-6M38 -60V-6M60 -66V-6", 19) + line("M-34 -64V-10M-10 -60V-10M38 -60V-10M60 -66V-10", 10, "#d99a5a") + p("M74 -96Q112 -96 104 -40Q88 -52 82 -76Z", "#7a4a2a") + p("M-50 -84Q-40 -116 14 -112Q78 -114 80 -80Q74 -50 14 -52Q-46 -52 -50 -84Z", "#d99a5a") + p("M-30 -78Q-62 -120 -58 -156L-24 -168Q-6 -132 4 -104Z", "#d99a5a") + p("M-20 -176Q12 -156 14 -108Q-6 -120 -14 -140Q-26 -154 -30 -168Z", "#7a4a2a") + p("M-36 -178L-32 -208L-14 -186Z", "#d99a5a") + p("M-86 -148Q-94 -176 -58 -184Q-18 -188 -18 -160Q-20 -136 -56 -130Q-82 -126 -86 -148Z", "#d99a5a") + p("M-86 -148Q-88 -164 -72 -166Q-62 -148 -70 -131Q-84 -132 -86 -148Z", "#f3d3a4") + c(-46, -164, 4.200, INK, NONE) + c(-78, -154, 2.600, INK, NONE) + (f === "happy" ? line("M-78 -140q10 6 18 -3", 3.600) : line("M-78 -139h12", 3.600)),
    // ---------- 秤大象 ----------
    大象上船: (x = "") => pic("elephant", 6, -78, 250) + boatHull() + (x === "line" ? line("M-210 -34H210", 7, C.red) : ""),
    石頭上船: () => [[-150, 0], [-96, 0], [-42, 0], [14, 0], [70, 0], [126, 0], [-122, -40], [-66, -42], [-12, -42], [44, -42], [98, -40], [-40, -82], [18, -84]].map(([x, y], i) => p(`M${x - 28} ${y - 82}Q${x - 32} ${y - 112} ${x - 6} ${y - 122}Q${x + 26} ${y - 124} ${x + 30} ${y - 82}Z`, ["#b9b3a2", "#cfc9b8", "#a59f90"][i % 3])).join("") + boatHull() + line("M-210 -34H210", 7, C.red),
    空大船: () => boatHull() + line("M-210 -34H210", 7, C.red) + line("M0 -88V-240", 12) + line("M0 -88V-240", 5, C.oak) + p("M10 -232Q96 -198 92 -108H10Z", "#f2e4c4"),
    大樹秤: () => PROP.榕樹 ? G(0, 0, 0.8, PROP.榕樹()) : pic("deciduous-tree", 0, 0, 200),
    牽象: () => pic("elephant", 34, 0, 250) + line("M-66 -118Q-110 -88 -140 -92", 6, C.oak),
    // ---------- 新年 ----------
    煙火: (x = "") => burst(-96, -150, 1.100, C.red, C.sun) + burst(16, -232, 1.350, C.sun, C.pink) + burst(118, -140, 1, "#6fc1e8", C.lilac) + (x === "big" ? burst(-150, -270, 0.8, C.leaf, C.sun) + burst(150, -272, 0.9, C.orange, C.pink) : ""),
    港口: () => p("M-250 0V-34H250V0Z", "#3b6d8f") + p("M-190 -34Q0 -190 190 -34", "none", 'stroke-width="17"') + line("M-190 -34Q0 -190 190 -34", 8, "#8b9aa3") + line("M-190 -58H190", 8, "#8b9aa3") + range(11).map((i) => { const x = -150 + i * 30, y = -34 - (1 - (x / 190) ** 2) * 78; return line(`M${x} ${n1(y)}V-58`, 3.600, "#8b9aa3"); }).join("") + r(-224, -112, 34, 78, "#d8d3c4", 3) + r(190, -112, 34, 78, "#d8d3c4", 3) + [[-206, -84], [-206, -62], [207, -84], [207, -62]].map(([x, y]) => r(x - 5, y, 10, 12, C.sun, 1, 'stroke-width="2.6"')).join("") + line("M-230 -14q18 -8 36 0t36 0t36 0t36 0t36 0t36 0t36 0t36 0t36 0t36 0t36 0t36 0", 4, "#a9d6ea"),
    // 上聯在右邊（最後一個字是第三、四聲），下聯在左邊
    春聯: () => r(-116, -214, 48, 196, C.red, 3) + r(68, -214, 48, 196, C.red, 3) + p("M0 -270L42 -228L0 -186L-42 -228Z", C.red) + ["福", "滿", "人", "間"].map((s, i) => t(-92, -174 + i * 46, s, 36, "#2b2012", 'text-anchor="middle"')).join("") + ["春", "回", "大", "地"].map((s, i) => t(92, -174 + i * 46, s, 36, "#2b2012", 'text-anchor="middle"')).join("") + t(0, -213, "春", 44, "#2b2012", 'text-anchor="middle"'),
    賀年信: () => r(-108, -132, 216, 132, PAPER, 5) + p("M-108 -132L0 -56L108 -132", "none") + c(0, -58, 20, C.red) + t(0, -48, "春", 26, C.sun, 'text-anchor="middle"') + r(66, -40, 30, 30, C.leaf, 2, 'stroke-width="3.6"'),
    鞭炮: () => line("M0 -230V-20", 6) + range(6).map((i) => [-1, 1].map((s) => `<g transform="translate(0 ${-206 + i * 32}) rotate(${s * 34})">${r(-9, 0, 18, 36, C.red, 5) + line("M-7 8H7M-7 28H7", 3.600, C.sun)}</g>`).join("")).join("") + shine(0, -8, 1.300),
    紅包: () => r(-48, -96, 96, 96, C.red, 6) + p("M-48 -96L0 -52L48 -96", "none") + c(0, -40, 19, C.sun) + t(0, -30, "福", 24, C.red, 'text-anchor="middle"'),
    大掃除: () => pic("broom", -62, 0, 150) + p("M24 -70H96L86 0H34Z", C.sky) + line("M26 -70Q60 -124 94 -70", 6) + e(60, -70, 36, 8, C.pale) + pic("bubbles", 60, -78, 52),
    年夜飯: () => e(0, -76, 190, 30, C.red) + p("M-190 -76Q-186 -54 -170 -20H170Q186 -54 190 -76Q100 -44 0 -46T-190 -76Z", "#c23f34") + pic("fish", -92, -78, 88) + e(-92, -82, 58, 12, "none") + pic("steaming-bowl", 6, -80, 84) + pic("rice-ball", 78, -80, 52) + pic("tangerine", 128, -76, 46),
    全家: (x = "") => [["阿公", -164, "happy"], ["花花阿嬤", -92, "happy"], ["爸爸", 92, "happy"], ["媽媽", 164, "smile"]].map(([n, a, f]) => G(a, -8, 0.86, S.who(n, f))).join("") + [["真真", -26, "happy"], ["小光", 34, "happy"]].map(([n, a, f]) => G(a, 0, 0.92, S.who(n, f, x === "eat" ? "front,front" : "up,wave"))).join(""),
    // ---------- 冬天 ----------
    黑面琵鷺: (x = "") => spoon(x),
    飛高山: () => p("M-250 0L-150 -156L-96 -86L-10 -220L84 -92L140 -150L250 0Z", "#7f9fb8") + p("M-46 -164L-10 -220L30 -166L10 -150L-10 -166L-28 -148ZM-174 -118L-150 -156L-122 -120L-148 -106ZM118 -127L140 -150L168 -115L142 -104Z", PAPER, 'stroke-width="3.6"'),
    河口草: () => [-90, -62, -34, 40, 70, 96].map((x, i) => line(`M${x} 0Q${x - 6} -50 ${x + (i % 2 ? 14 : -12)} ${-96 - (i % 3) * 16}`, 6, "#7f9a55") + e(x + (i % 2 ? 15 : -13), -104 - (i % 3) * 16, 5.500, 17, "#a9713a", 'stroke-width="3.4"')).join("") + e(0, -2, 120, 9, "#cdb98a"),
    冒煙孩子: (n = "a") => puffy(n === "b" ? { f: "#e8705a", d: "#b34a38", hair: "pony", scarf: C.sun, hat: "#3f86c4", l: "M-38 -92Q-68 -98 -72 -128" } : n === "c" ? { f: "#8d62b8", d: "#6b4591", hair: "bob", scarf: C.pink, bot: "#54606a", face: "shock" } : { f: "#3f86c4", d: "#2a5f90", hair: "short", scarf: C.red, hat: "#58a657", r: "M38 -92Q68 -98 72 -128" }) + G(52, -146, 0.8, p("M0 0Q-8 -20 14 -22Q22 -40 42 -28Q62 -28 54 -10Q50 4 28 0Q12 8 0 0Z", "#eef4f5", 'stroke-width="4"')),
    火鍋: (x = "") => p("M-96 -58H96Q92 -4 40 0H-40Q-92 -4 -96 -58Z", "#8b9aa3") + e(0, -58, 96, 24, "#e8b06a") + tube("M-104 -50Q-128 -52 -124 -72", C.slate, 7) + tube("M104 -50Q128 -52 124 -72", C.slate, 7) + p("M-48 -62q16 -18 34 0ZM10 -66q20 -20 40 2Z", "#8fbf6a") + c(-60, -58, 11, PAPER) + c(66, -60, 11, PAPER) + e(4, -50, 18, 7, C.red) + c(-20, -48, 8, "#f6cdbd") + (x === "calm" ? "" : steam(-46, -92, 1.100) + steam(14, -96, 1.200) + steam(66, -90)),
    // ---------- 上學去 ----------
    煙火相片: () => r(-104, -152, 208, 152, PAPER, 6) + r(-90, -138, 180, 124, "#1d3f63", 3, 'stroke-width="4"') + burst(-34, -98, 0.52, "#f7c93c", "#e8705a") + burst(34, -90, 0.6, "#8fd0ea", "#fffdf6") + burst(0, -66, 0.34, "#f29cb7", "#f7c93c") + p("M-90 -34Q0 -48 90 -34V-16H-90Z", "#3f7fa6", NONE) + line("M-62 -36Q0 -74 62 -36M-62 -36H62", 4, "#dfe6e6"),
    驚嘆號: () => c(0, -60, 54, C.sun) + p("M-10 -96h20l-5 46h-10Z", INK, NONE) + c(0, -32, 8, INK, NONE),
    亮晶晶: () => shine(-52, -46, 1.7) + shine(20, -92, 2.4) + shine(60, -30, 1.4) + shine(-4, -18, 1),
    大嘴鳥: () => p("M-34 -22Q-62 10 -88 26L-50 26Q-24 10 -14 -8Z", "#2b2f33") + line("M-8 -14V-2M18 -14V-2M-20 -2H2M8 -2H30", 7, "#d9772e") + p("M-46 -34Q-58 -118 4 -146Q58 -154 62 -98Q66 -22 10 -10Q-32 -8 -46 -34Z", "#2f3438") + p("M8 -132Q56 -142 54 -94Q40 -66 16 -78Q-4 -96 8 -132Z", "#fff6e0", 'stroke-width="4"') + p("M46 -134Q118 -156 140 -108Q144 -86 128 -82Q106 -102 52 -98Z", "#f2a03a") + p("M118 -136Q136 -126 140 -108Q144 -86 128 -82Q114 -94 114 -112Z", "#2b2f33", 'stroke-width="4"') + c(28, -118, 11, "#7fc4e0", 'stroke-width="4"') + c(29, -118, 4.400, INK, NONE) + line("M-32 -78Q-24 -34 14 -28", 5, "#5b666e"),
    長頸龍: () => p("M-164 -6Q-120 -22 -98 -66Q-64 -112 6 -104Q38 -100 52 -132L74 -238Q82 -272 118 -266Q154 -262 154 -242Q152 -226 124 -226Q112 -226 108 -208L98 -98Q94 -44 64 -38L62 0H26L24 -32Q-8 -24 -36 -32L-38 0H-74L-76 -38Q-114 -14 -164 -6Z", "#8fbf6a") + dots([[-52, -84], [-16, -92], [22, -84], [-34, -62], [6, -62], [70, -160], [80, -204]], 7, "#5f9c4c") + c(118, -248, 4.600, INK, NONE) + line("M128 -236q8 5 16 0", 3.600) + line("M-60 -8v6M44 -8v6", 3.600, "#5f9c4c"),
    鱷魚雨衣: () => dress("croc"),
    鯊魚背包: () => dress("shark"),
    獅子衣: () => dress("lion"),
    大嘴鳥帽: () => dress("toucan"),
    恐龍衣: () => dress("dino"),
    刀疤魚: () => p("M58 -56L112 -96L104 -52L114 -10Z", "#5b7f94") + p("M-86 -44Q-50 -106 22 -92Q70 -80 74 -52Q66 -18 6 -10Q-60 -6 -86 -44Z", "#7ba3b8") + p("M-84 -42Q-58 -20 -24 -22L-32 -40Z", "#b9322a", 'stroke-width="3.6"') + p("M-80 -42l8 10l7 -11l8 12l7 -11l8 11l6 -9", PAPER, 'stroke-width="3"') + c(-38, -66, 11, PAPER, 'stroke-width="4"') + c(-41, -65, 4.600, INK, NONE) + line("M-56 -84L-28 -76", 5) + line("M-14 -84L4 -44M-16 -70L4 -76M-10 -54L10 -60", 4, "#b9322a") + p("M8 -92Q22 -118 44 -112L36 -86Z", "#5b7f94"),
    鯨魚公車: () => p("M-170 -70Q-170 -150 -60 -150H60Q150 -150 160 -80Q168 -96 196 -108Q202 -74 176 -52Q150 -14 60 -14H-80Q-170 -14 -170 -70Z", "#3f86c4") + p("M-164 -52Q-100 -34 60 -36Q130 -38 158 -60Q134 -14 60 -14H-80Q-150 -14 -164 -52Z", PAPER, 'stroke-width="4"') + range(4).map((i) => r(-104 + i * 54, -124, 42, 38, "#d6ecf2", 8)).join("") + face(-83, -104, 0.46, "happy") + face(25, -104, 0.46, "smile") + c(-140, -88, 6, INK, NONE) + line("M-158 -64q12 8 24 -2", 4) + line("M-10 -152Q-14 -178 -34 -186M-10 -152Q-4 -180 18 -186", 6, C.water) + c(-90, -10, 17, C.dark) + c(-90, -10, 6, C.slate) + c(80, -10, 17, C.dark) + c(80, -10, 6, C.slate),
    河馬老師: () => p("M-60 0V-24H-26V0ZM26 0V-24H60V0Z", "#8f7f94") + p("M-84 -60Q-84 -128 0 -128T84 -60Q84 -14 0 -14T-84 -60Z", "#a896ad") + p("M-34 -120Q0 -96 34 -120L28 -58Q0 -44 -28 -58Z", C.red) + c(-52, -196, 13, "#a896ad") + c(52, -196, 13, "#a896ad") + p("M-50 -150Q-56 -204 0 -204T50 -150Q74 -138 66 -110Q50 -84 0 -84T-66 -110Q-74 -138 -50 -150Z", "#a896ad") + c(-20, -174, 5, INK, NONE) + c(20, -174, 5, INK, NONE) + p("M-44 -122Q0 -140 44 -122Q36 -90 0 -90T-44 -122Z", "#7a2f38") + r(-24, -120, 12, 13, PAPER, 2, 'stroke-width="3"') + r(12, -120, 12, 13, PAPER, 2, 'stroke-width="3"') + c(-22, -146, 4, INK, NONE) + c(22, -146, 4, INK, NONE) + pic("musical-note", 104, -140, 54) + pic("musical-note", -108, -170, 42),
    海底: () => line("M-110 0Q-120 -44 -100 -70T-104 -140M-80 0Q-70 -36 -86 -64T-74 -112", 13) + line("M-110 0Q-120 -44 -100 -70T-104 -140M-80 0Q-70 -36 -86 -64T-74 -112", 6, C.leaf) + pic("spiral-shell", 82, 0, 60) + p("M24 0Q8 -46 24 -62Q30 -40 36 -60Q50 -84 46 -40Q60 -60 62 -34Q60 -12 52 0Z", C.pink),
  });

  // 每一張有多高（量出來的）：放進立體書、黑板、封面的時候照這個縮放
  Object.assign(S.TALL, {
    國王: 269, 空織布架: 184, 剪刀布尺: 78, 全身鏡: 214, 拍手的人: 215, 烏鴉: 134, 水瓶: 170, 小石頭: 51, 小馬: 208, 大象上船: 269, 石頭上船: 206, 空大船: 240, 大樹秤: 256, 牽象: 191,
    煙火: { "": 307, big: 322 }, 港口: 112, 春聯: 270, 賀年信: 132, 鞭炮: 230, 紅包: 96, 大掃除: 133, 年夜飯: 155, 全家: 209, 黑面琵鷺: { "": 200, fly: 206, fish: 130, wash: 195 }, 飛高山: 220, 河口草: 153, 冒煙孩子: { "": 210, c: 185 }, 火鍋: 154,
    鱷魚雨衣: 213, 鯊魚背包: 178, 獅子衣: 194, 大嘴鳥帽: 190, 恐龍衣: 200, 刀疤魚: 113, 鯨魚公車: 186, 河馬老師: 209, 海底: 140, 煙火相片: 152, 驚嘆號: 114, 亮晶晶: 128, 大嘴鳥: 147, 長頸龍: 267,
  });

  // ---------- 課文旁邊、封面的小圖（400×260） ----------
  const put = (n, x, y, h) => S.put(n, x, y, h);
  const sky = (a, b = "", y = 200) => `<path d="M0 0H400V260H0Z" fill="${a}" ${NONE}/>` + (b ? `<path d="M0 ${y}H400V260H0Z" fill="${b}" ${NONE}/>` : "");
  const ART = {
    king: () => sky("#f6cdbd", "#d98a6a", 214) + G(306, 236, 0.86, PROP.全身鏡()) + G(164, 244, 0.82, PROP.國王("", "happy")) + G(52, 240, 0.5, PROP.剪刀布尺()),
    bear: () => sky("#d9ecd2", "#8fbf6a", 206) + put("evergreen-tree", 350, 214, 150) + put("小熊:think", 140, 240, 176) + G(256, 240, 0.86, PROP.水瓶("low")) + G(330, 242, 0.5, PROP.小石頭()) + G(300, 96, 0.5, PROP.烏鴉("stone")),
    boat: () => sky("#d4e8ee") + `<path d="M0 118Q90 70 180 120Q270 60 400 116V200H0Z" fill="#a9cba0" ${NONE}/>` + G(200, 214, 0.72, PROP.大象上船("line")) + `<path d="M0 206q20 -9 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V260H0Z" fill="${C.water}"/>`,
    newyear: () => sky("#1d3f57") + G(150, 262, 0.82, PROP.煙火("big")) + G(112, 246, 0.62, PROP.賀年信()) + G(318, 252, 0.92, PROP.鞭炮()),
    spoonbill: () => sky("#fbe0c4", "#9fc9d8", 196) + c(316, 82, 34, "#f7a86a") + G(176, 246, 0.86, PROP.黑面琵鷺()) + G(312, 150, 0.42, PROP.黑面琵鷺("fly")) + G(346, 248, 0.66, PROP.河口草()),
    winter: () => sky("#dfe6ea", "#f5f8f8", 212) + range(16).map((i) => c(20 + ((i * 73) % 370), 16 + ((i * 47) % 150), 4 + (i % 3), PAPER, NONE)).join("") + G(104, 244, 0.86, PROP.冒煙孩子()) + G(276, 244, 0.92, PROP.火鍋()),
    croc: () => sky("#cfe4ee", "#a9d6a0", 200) + range(9).map((i) => line(`M${30 + i * 44} ${10 + (i % 3) * 26}l-10 30`, 5, "#7fb2cc")).join("") + G(116, 246, 0.98, PROP.鱷魚雨衣()) + G(288, 232, 0.8, PROP.刀疤魚()),
    // 其他教材用得到的
    book: () => sky("#f3e6c8", "#d9b98a", 212) + put("open-book", 200, 238, 176) + put("pencil", 322, 232, 84),
    leaf: () => sky("#dcefd6", "#8fbf6a", 206) + put("deciduous-tree", 120, 238, 190) + put("butterfly", 286, 130, 74) + put("tulip", 300, 240, 84),
    num: () => sky("#fbe6a2", "#e0b85a", 214) + put("puzzle-piece", 110, 238, 124) + put("straight-ruler", 220, 236, 124) + put("balance-scale", 318, 240, 130),
    abc: () => sky("#d5e4f3", "#a9c6e2", 212) + put("speech-balloon", 136, 208, 150) + put("globe-showing-asia-australia", 290, 238, 132),
    lab: () => sky("#d8e9ea", "#a9cbd0", 212) + put("magnifying-glass-tilted-left", 130, 232, 144) + put("magnet", 288, 236, 116),
    town: () => sky("#dcebf2", "#c9d6b4", 210) + put("house", 116, 236, 148) + put("postbox", 238, 238, 96) + put("bus", 326, 240, 108),
    life: () => sky("#fde6d2", "#e9b98f", 212) + put("sunflower", 104, 238, 156) + put("rabbit", 218, 240, 116) + put("kite", 318, 156, 96),
  };
  // ---------- 課文旁邊的大圖（直的，400×500） ----------
  const wash = (a, b, y) => `<path d="M0 0H400V500H0Z" fill="${a}" ${NONE}/><path d="M0 ${y}H400V500H0Z" fill="${b}" ${NONE}/>`;
  const SCENE = {
    king: () => wash("#f6cdbd", "#d98a6a", 408) + `<path d="M0 0H76Q96 130 40 300L0 330Z" fill="#b9472c"/><path d="M400 0H330Q306 120 364 270L400 300Z" fill="#b9472c"/>` + G(292, 420, 1.06, PROP.全身鏡()) + G(158, 456, 1.2, PROP.國王("", "happy")) + G(340, 470, 0.86, S.who("小個子", "grin", "up,out")) + G(66, 476, 0.62, PROP.剪刀布尺()),
    bear: () => wash("#d9ecd2", "#8fbf6a", 372) + put("deciduous-tree", 70, 392, 250) + put("evergreen-tree", 352, 384, 170) + G(300, 150, 0.74, PROP.烏鴉("stone")) + put("小熊:think", 124, 474, 232) + G(284, 474, 1.12, PROP.水瓶("low")) + G(356, 486, 0.6, PROP.小石頭()),
    boat: () => wash("#d4e8ee", "#d4e8ee", 400) + `<path d="M0 236Q90 170 180 236Q270 160 400 230V500H0Z" fill="#a9cba0" ${NONE}/>` + put("cloud", 84, 120, 84) + put("cloud", 312, 86, 64) + G(200, 398, 0.78, PROP.大象上船("line")) + `<path d="M0 392q20 -10 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V510H0Z" fill="${C.water}"/>` + `<path d="M-10 510V442Q70 420 150 510Z" fill="#b98a58"/>` + G(64, 462, 0.98, S.who("曹沖", "happy", "down,out")),
    newyear: () => wash("#1d3f57", "#16324a", 372) + G(200, 330, 1.12, PROP.煙火("big")) + G(200, 402, 0.94, PROP.港口()) + G(128, 488, 0.96, S.who("真真", "happy", "down,up")) + G(284, 480, 0.6, PROP.賀年信()),
    spoonbill: () => wash("#fbe0c4", "#9fc9d8", 356) + c(300, 116, 46, "#f7a86a") + G(200, 366, 0.9, PROP.飛高山()) + `<path d="M0 356H400V500H0Z" fill="#9fc9d8" ${NONE}/>` + G(128, 214, 0.56, PROP.黑面琵鷺("fly")) + G(306, 236, 0.36, PROP.黑面琵鷺("fly")) + G(300, 432, 0.62, PROP.黑面琵鷺("fish")) + G(166, 484, 1.02, PROP.黑面琵鷺()) + G(346, 494, 0.74, PROP.河口草()),
    winter: () => wash("#dfe6ea", "#f5f8f8", 330) + range(26).map((i) => c(14 + ((i * 73) % 376), 14 + ((i * 47) % 270), 4 + (i % 3), PAPER, NONE)).join("") + put("house", 312, 344, 150) + G(94, 352, 0.76, PROP.冒煙孩子("b")) + G(196, 360, 0.76, PROP.冒煙孩子()) + G(200, 484, 1.2, PROP.火鍋()),
    croc: () => wash("#cfe4ee", "#a9d6a0", 330) + range(20).map((i) => line(`M${16 + ((i * 61) % 380)} ${10 + ((i * 43) % 250)}l-10 30`, 5, "#7fb2cc")).join("") + put("school", 318, 346, 130) + put("palm-tree", 50, 366, 180) + `<path d="M0 404q20 -10 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0V510H0Z" fill="${C.water}"/>` + G(176, 408, 1.1, PROP.鱷魚雨衣()) + G(262, 488, 0.86, PROP.刀疤魚()),
  };
  const pickOf = (a, id) => (ART[a] ? a : ["book", "leaf", "life", "town", "lab", "num", "abc"][Array.from(String(id)).reduce((s, x) => s + x.codePointAt(0), 0) % 7]);
  const svg = (a, id, cls) => `<svg class="tn ${cls}" viewBox="0 0 400 260" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><g class="tn-item">${ART[pickOf(a, id)]()}</g></svg>`;
  // 貼在黑板上的圖：一到三樣東西並排（名字寫在教材包裡；沒有這張圖就不畫）
  const pics = (names) => {
    const list = names.filter((n) => S.get(n)), w = 300;
    return list.length ? `<svg class="tn" viewBox="0 0 ${list.length * w} 270" aria-hidden="true"><g class="tn-item">${list.map((n, i) => `<g data-fit="${i}">${S.put(n, 0, 0, S.tall(n))}</g>`).join("")}</g></svg>` : "";
  };
  // 每一樣大小不同：放上畫面以後量一下，縮放到剛好放得下、腳站在同一條線上
  const fit = (box) => box.querySelectorAll("[data-fit]").forEach((x) => { const b = x.getBBox(), k = b.width ? Math.min(268 / b.width, 236 / b.height, 1.5) : 1; x.setAttribute("transform", `translate(${(Number(x.dataset.fit) * 300 + 150 - (b.x + b.width / 2) * k).toFixed(1)} ${(254 - (b.y + b.height) * k).toFixed(1)}) scale(${k.toFixed(3)})`); });
  // 小紅花：六片花瓣
  const flower = () => `<svg class="fl" viewBox="0 0 64 64" aria-hidden="true"><g>${range(6).map((i) => `<ellipse cx="32" cy="15" rx="9.500" ry="12" transform="rotate(${i * 60} 32 32)"/>`).join("")}</g><circle cx="32" cy="32" r="8.500"/></svg>`;
  // 書包
  const bag = () => `<svg class="tn" viewBox="0 -14 300 314" aria-hidden="true"><g class="tn-item">${G(150, 272, 1.050, line("M-40 -218Q-40 -252 0 -252T40 -218", 26) + line("M-40 -218Q-40 -252 0 -252T40 -218", 16, C.brick) + p("M-104 -186Q-104 -224 -66 -224H66Q104 -224 104 -186V-24Q104 0 80 0H-80Q-104 0 -104 -24Z", C.red) + p("M-104 -150H104V-186Q104 -224 66 -224H-66Q-104 -224 -104 -186Z", C.brick) + r(-74, -100, 148, 82, "#f08a6a", 14) + line("M-74 -72H74", 5) + r(-16, -160, 32, 30, C.sun, 5) + r(-58, -162, 14, 42, PAPER, 4) + r(44, -162, 14, 42, PAPER, 4) + r(-118, -120, 20, 84, C.brick, 9) + r(98, -120, 20, 84, C.brick, 9))}${G(62, 92, 0.8, pic("pencil", 0, 0, 96))}${G(238, 84, 0.8, pic("straight-ruler", 0, 0, 90))}</g></svg>`;
  L.BagArt = { ART, small: (a, id) => svg(a, id, "ba-s"), scene: (a, id) => (SCENE[a] ? `<svg class="tn ba-l" viewBox="0 0 400 500" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><g class="tn-item">${SCENE[a]()}</g></svg>` : svg(a, id, "ba-l")), flower, bag, pics, fit };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/home-ui.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材的首頁：書桌上攤開一本聯絡簿（今天的功課、還有幾天考試、家長簽名），下面是課文、模擬考、錯題（2027-01-01）
  const K = L.BagKit, B = L.Bag;
  const { esc, el, icon, num, line } = K;
  const WEEK = "日一二三四五六";
  const TASK = { r: "讀課文", c: "寫生字", w: "詞語", f: "看重點", q: "測一測" };
  const partHref = (m, lid, k) => `#bag/${m.id}/${lid}/${k}`;
  const hrefOf = (m, t) => (t === "w" ? `#bag/${m.id}/redo` : t === "e" ? `#bag/${m.id}/exam` : partHref(m, t.slice(0, -1), t.slice(-1)));
  // 聯絡簿上的一行字
  function taskText(m, t, p) {
    if (t === "w") return { a: "訂正", b: p.redo ? `以前錯的 ${Math.min(10, p.redo)} 題` : "以前錯的題目" };
    if (t === "e") return { a: "模擬考", b: "寫一張考卷" };
    const l = m.lessons.find((x) => x.id === t.slice(0, -1));
    return { a: TASK[t.slice(-1)], b: l ? `${l.n}　${l.t}` : "" };
  }

  // ---------- 家長簽名 ----------
  const signKey = (sid) => `${B.KEY}:sign:${sid}`;
  const signOf = (sid, day) => { try { const v = JSON.parse(localStorage.getItem(signKey(sid)) || "null"); return v && v.d === day ? v.s : null; } catch (_) { return null; } };
  const signSVG = (s) => `<svg viewBox="0 0 300 600" aria-hidden="true">${s.map((p) => `<path pathLength="1" d="${L.BagPad.pathOf(p)}"/>`).join("")}</svg>`;

  function home(main, d, m) {
    const s = d.state(), now = new Date(), key = B.dayKey(now), p = B.plan(s, d.sid, m, now), all = B.packs();
    const tasks = [...p.done.map((t) => ({ t, on: true })), ...p.rest.map((t) => ({ t, on: false }))], next = p.rest[0], finished = tasks.length > 0 && !p.rest.length;
    const signed = signOf(d.sid, key);
    const exams = B.of(s, d.sid, m.id).e, last = exams[exams.length - 1], wrong = B.wrong(s, d.sid, m.id, { today: false }).length;
    const parts = m.lessons.map((l) => ({ l, ps: B.partsOf(s, d.sid, m, l) })), done = parts.filter((x) => x.ps.length && x.ps.every((y) => y.on)).length, same = parts.every((x) => x.ps.length === parts[0].ps.length) ? parts[0].ps.length : 0;
    main.innerHTML = `<section class="bg bg-home" style="--tone:${esc(m.tone)}">
      <header class="bh-top"><div class="bh-in">
        <div class="bh-side">
          ${all.length > 1 ? `<nav class="bh-packs" aria-label="選教材">${all.map((x) => `<a href="#bag/${x.id}" class="bh-pack"${x.id === m.id ? ' aria-current="page"' : ""} style="--tone:${esc(x.tone)}">${esc(x.title)}<small>${esc(x.exam || L.BagCheck.SUBJECT[x.subject])}</small></a>`).join("")}</nav>` : ""}
          <h1>${esc(m.title)}</h1>
          <p class="bh-range">${esc([m.from, m.exam].filter(Boolean).join(" "))}<span>${esc(m.range)}</span></p>
          <button type="button" class="cal" aria-label="${p.date ? `考試日期 ${p.date}，按這裡可以改` : "寫上考試日期"}"><span class="cal-ring" aria-hidden="true"></span><span class="cal-top">${p.date ? esc(m.exam || "考試") : "哪一天考試？"}</span>${p.left === null ? `<span class="cal-ask">${icon("pen")}</span><span class="cal-foot">寫上日期</span>` : p.left > 0 ? `<b class="cal-n">${p.left}</b><span class="cal-foot">天後</span>` : p.left === 0 ? `<b class="cal-n is-word">今天</b><span class="cal-foot">慢慢寫，看清楚</span>` : `<b class="cal-n is-word">考完了</b><span class="cal-foot">辛苦了</span>`}</button>
        </div>
        <article class="cb" aria-labelledby="cb-h"><span class="cb-clip" aria-hidden="true"></span>
          <div class="cb-page"><h2 id="cb-h" class="cb-date"><span>${num(now.getMonth() + 1)}月${num(now.getDate())}日</span><span>星期${WEEK[now.getDay()]}</span></h2>
            <ol class="cb-list" aria-label="今天的功課">${Array.from({ length: Math.max(4, tasks.length) }, (_, i) => { const x = tasks[i]; if (!x) return `<li class="is-blank" aria-hidden="true"></li>`; const t = taskText(m, x.t, p); return `<li class="${x.on ? "is-done" : x.t === next ? "is-next" : ""}"><a href="${hrefOf(m, x.t)}"><em>${num(i + 1)}</em><span class="cb-a">${esc(t.a)}</span><span class="cb-b">${esc(t.b)}</span>${x.on ? K.red("v", "cb-v") : ""}</a></li>`; }).join("")}</ol>
            <div class="cb-sign"><span>家長簽名</span><button type="button" class="cb-pen${signed ? " is-signed" : ""}" aria-label="${signed ? "今天簽好了" : "家長在這裡簽名"}">${signed ? signSVG(signed) : finished ? icon("pen") : ""}</button></div></div></article>
        <div class="bh-go">${next ? `<a class="button big" href="${hrefOf(m, next)}">${tasks.some((x) => x.on) ? "接著" : "開始"}：${esc(taskText(m, next, p).a)}<small>${esc(taskText(m, next, p).b)}</small></a>` : `<p class="bh-all">${icon("ok")}今天的功課都做完了${signed ? "" : "，請爸爸媽媽簽名"}</p>${p.more.length ? `<a class="button secondary" href="${hrefOf(m, p.more[0])}">還想多做一樣</a>` : ""}`}</div>
        <span class="bh-pen" aria-hidden="true"></span><span class="bh-eraser" aria-hidden="true"></span>
      </div></header>
      <section class="blx" aria-labelledby="bl-h"><div class="bl-head"><h2 id="bl-h">${B.LINGO(m).many}</h2><p>${done ? `${num(done)}${B.LINGO(m).one}都做完了` : `${same ? `一${B.LINGO(m).one}有${num(same)}樣，` : ""}做完一樣就用紅筆圈起來`}</p></div>
        <ul class="bl-row">${parts.map(({ l, ps }) => { const full = ps.length && ps.every((y) => y.on), to = ps.find((y) => !y.on) || ps[0]; return `<li><a class="ls${full ? " is-full" : ""}" href="#bag/${m.id}/${l.id}${to ? "/" + to.k : ""}"><span class="ls-art">${L.BagArt.small(l.a, l.id)}</span><span class="ls-no">${esc(l.n)}</span><span class="ls-t">${esc(l.t)}</span><span class="ls-marks" role="img" aria-label="${ps.map((y) => B.PART[y.k] + (y.on ? "做完了" : "還沒")).join("、")}">${ps.map((y) => `<i class="${y.on ? "is-on" : ""}">${{ r: "讀", c: "字", w: "詞", f: "重", q: "測" }[y.k]}${y.on ? K.red("o") : ""}</i>`).join("")}</span>${full ? `<b class="ls-top" aria-label="甲上">甲上</b>` : ""}</a></li>`; }).join("")}</ul></section>
      <section class="bx" aria-labelledby="bx-h"><h2 id="bx-h">考考看</h2><div class="bx-row">
        <a class="xc is-exam" href="#bag/${m.id}/exam"><span class="xc-paper" aria-hidden="true"><i></i><i></i><b class="xc-score">${last ? last[3] : ""}</b></span><span class="xc-t"><b>模擬考</b><small>${last ? `寫過 ${exams.length} 張，最好 ${Math.max(...exams.map((x) => x[3]))} 分` : "照學校考卷的樣子，寫完用紅筆改"}</small></span></a>
        <a class="xc is-redo" href="#bag/${m.id}/redo"><span class="xc-book" aria-hidden="true"><i></i></span><span class="xc-t"><b>錯題</b><small>${wrong ? `還有 ${wrong} 題要再練` : "現在沒有錯題"}</small></span></a>
        <a class="xc is-print" href="#bag/${m.id}/sum"><span class="xc-sheet" aria-hidden="true"><i></i></span><span class="xc-t"><b>家長看的</b><small>考試重點、印考卷和解答</small></span></a>
      </div><p class="bx-add"><a href="#bag/add">放新的教材</a></p></section>
    </section>`;
    main.querySelector(".cal").onclick = () => askDate(d, m, () => home(main, d, m));
    const pen = main.querySelector(".cb-pen");
    pen.onclick = () => { if (signed) return; if (!finished) return d.notice("今天的功課做完，再請爸爸媽媽簽名。"); sign(d, key, () => home(main, d, m)); };
    // 楷書在教材包裡：先打開，聯絡簿的字會換成楷書，點進課文也不用等
    L.BagStore.use(m.id).catch(() => {});
  }

  // ---------- 考試日期 ----------
  function dialog(html, cls = "") {
    const x = el(`<dialog class="bd ${cls}">${html}</dialog>`);
    document.body.append(x);
    x.addEventListener("close", () => x.remove());
    x.addEventListener("click", (e) => { if (e.target === x) x.close(); });
    x.showModal();
    return x;
  }
  function askDate(d, m, done) {
    const now = B.of(d.state(), d.sid, m.id).x[0];
    const x = dialog(`<form method="dialog"><h2>${esc(m.exam || "考試")}是哪一天？</h2><p><label for="bd-date">日期</label><input type="date" id="bd-date" value="${esc(now)}"></p><p class="bd-tip">寫上日期，聯絡簿會照剩下的天數，把功課分到每一天</p><div class="actions"><button type="submit" class="button" value="ok">寫上去</button>${now ? '<button type="submit" class="button secondary" value="none">擦掉</button>' : '<button type="submit" class="button secondary" value="">先不寫</button>'}</div></form>`);
    x.addEventListener("close", () => { const v = x.returnValue, day = x.querySelector("input").value; if (v !== "ok" && v !== "none") return; if (v === "ok" && !day) return; try { d.mutate((s) => B.setDate(s, d.sid, m0(m), v === "none" ? "" : day)); K.sfx("stamp"); done(); } catch (e) { d.notice(e.message, true); } });
  }
  const m0 = (m) => ({ id: m.id, name: B.nameOf(m), focus: 1 });
  function sign(d, key, done) {
    const x = dialog(`<div class="bd-sign"><h2>請家長簽名</h2><p>今天做的都看過了，在格子裡簽名</p><div class="bd-pad"></div><div class="actions"><button type="button" class="button" disabled>簽好了</button><button type="button" class="button secondary">擦掉</button></div></div>`, "is-sign");
    const [ok, wipe] = x.querySelectorAll(".actions button"), host = x.querySelector(".bd-pad"), svg = el('<svg viewBox="0 0 600 300" role="img" aria-label="簽名的地方"><g></g><path class="now"/></svg>');
    host.append(svg);
    const list = [];
    let pts = null, pid = null;
    const at = (e) => { const r = svg.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 600, ((e.clientY - r.top) / r.height) * 300]; }, paint = () => { svg.firstElementChild.innerHTML = list.map((p) => `<path d="${L.BagPad.pathOf(p)}"/>`).join(""); ok.disabled = !list.length; };
    svg.onpointerdown = (e) => { if (pid !== null || e.button > 0) return; e.preventDefault(); pid = e.pointerId; try { svg.setPointerCapture(pid); } catch (_) {} pts = [at(e)]; };
    svg.onpointermove = (e) => { if (e.pointerId !== pid) return; const p = at(e), q = pts[pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 4) pts.push(p.map(Math.round)); svg.lastElementChild.setAttribute("d", L.BagPad.pathOf(pts)); };
    svg.onpointerup = svg.onpointercancel = (e) => { if (e.pointerId !== pid) return; pid = null; svg.lastElementChild.setAttribute("d", ""); list.push(pts); paint(); };
    svg.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
    wipe.onclick = () => { list.length = 0; paint(); };
    // 直的格子：簽名轉成直的（一筆一筆縮小，中間對齊）
    ok.onclick = () => {
      const xs = list.flat().map((p) => p[0]), ys = list.flat().map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, k = Math.min(270 / Math.max(w, 1), 560 / Math.max(h, 1), 1.4);
      const s = list.slice(0, 40).map((p) => p.map(([a, b]) => [Math.round((a - x0) * k + (300 - w * k) / 2), Math.round((b - y0) * k + (600 - h * k) / 2)]));
      try { localStorage.setItem(signKey(d.sid), JSON.stringify({ d: key, s })); } catch (_) {}
      K.sfx("stamp");
      x.close();
      done();
    };
  }

  // ---------- 還沒有教材 ----------
  function empty(main, d) {
    main.innerHTML = `<section class="bg bg-empty"><div class="be"><span class="be-bag" aria-hidden="true">${L.BagArt.bag()}</span><div><h1>書包還是空的</h1><p>把學校的課本、考試範圍做成教材包放進來，這裡就會有課文、生字、重點和模擬考</p><p class="actions"><a class="button" href="#bag/add">請家長放教材</a><button type="button" class="button secondary be-demo">先看示範</button></p><p class="be-err" role="status"></p></div></div></section>`;
    // 示範：兩課自己寫的課文，和真的教材一樣可以讀、寫、考，家長隨時可以拿掉
    main.querySelector(".be-demo").onclick = async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      try {
        const r = await fetch("js/bag/demo.json");
        if (!r.ok) throw Error("示範讀不到，請連上網路再試一次");
        await L.BagStore.put(L.BagCheck.parse(await r.text()), { quiet: true });
        d.go("bag/demo-chi");
      } catch (err) { b.disabled = false; main.querySelector(".be-err").textContent = err.message; }
    };
  }
  L.BagHome = { home, empty, dialog, askDate, taskText, hrefOf, m0 };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/read-ui.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：讀課文（2027-01-01）。直的、像課本一樣：楷書、右邊標注音、藍色的是這一課的詞（點了會說明）。國語以外的課本是橫的，就橫著排。
  // 可以念給他聽、一句一句跟著念、遮起來背、看課本的照片、打開立體書。
  const K = L.BagKit, B = L.Bag;
  const { esc, el, icon, num, line } = K;
  const PREF = `${B.KEY}:read`;
  const pref = () => { try { return { zy: 1, big: 0, ...JSON.parse(localStorage.getItem(PREF) || "{}") }; } catch (_) { return { zy: 1, big: 0 }; } };
  const setPref = (p) => { try { localStorage.setItem(PREF, JSON.stringify({ ...pref(), ...p })); } catch (_) {} };

  // 課文 → 一段一段。詩、信的開頭和結尾：一句自己一行
  function body(lesson, zy, eng = false) {
    const words = lesson.words.map((w) => w[0]), verse = eng || /詩/.test(lesson.form);
    let n = 0, i = -1;
    const last = lesson.text.length - 1;
    return lesson.text.map((p, k) => {
      const no = p.nop ? "" : `<button type="button" class="bt-no" data-p="${k}" aria-label="第 ${++n} 段在說什麼">${num(n)}</button>`;
      const say = (t) => `<span class="bt-s" data-i="${++i}" data-say="${esc(t)}">${K.run(t, { zy, words })}</span>`;
      if (verse || p.nop) return `<div class="bt-p is-lines${p.nop ? " is-frame" : ""}" data-k="${k}">${no}${p.l.map((t, j) => `<p class="${p.nop && k === last && j > 1 ? "is-end" : p.nop && k === last && !j ? "is-in" : ""}">${say(t)}</p>`).join("")}</div>`;
      return `<div class="bt-p" data-k="${k}">${no}<p class="is-para">${p.l.map((t) => say(t) + (/[a-z0-9.!?]$/i.test(t) ? " " : "")).join("")}</p></div>`;
    }).join("");
  }

  function page(main, d, m, pack, lesson) {
    const P = pref(), shell = L.BagUI.shell(main, d, m, lesson, "r"), side = m.subject !== "chi";
    const has = pack.pics.some((x) => lesson.p && x.p.some((n) => n >= lesson.p[0] && n <= lesson.p[1]));
    shell.innerHTML = `<div class="btx${P.zy ? "" : " no-z"}${P.big ? " is-big" : ""}${side ? " is-side" : ""}"><div class="bt-roll" tabindex="0" role="group" aria-label="${side ? "課文" : "課文，從右邊往左邊讀"}"><header class="bt-h"><span class="bt-num">${esc(lesson.n.replace(/^第|(?:課|單元)$/g, ""))}</span><h2>${line(lesson.t)}</h2>${lesson.by ? `<p>${line(lesson.by)}</p>` : ""}</header><div class="bt-art" aria-hidden="true">${L.BagArt.scene(lesson.art, lesson.id)}</div>${body(lesson, 1, m.subject === "eng")}<section class="btx-end"><h3>這一課在說什麼</h3><p>${line(lesson.gist)}</p>${lesson.say ? `<h3>想一想</h3><p>${line(lesson.say)}</p>` : ""}<button type="button" class="button bt-ok">讀完了</button></section></div>
      <button type="button" class="bt-more" aria-label="往下讀">${icon("prev")}</button></div>
      <div class="bt-tools" role="toolbar" aria-label="讀課文的工具">
        <button type="button" data-t="say">${icon("say")}<span>念給我聽</span></button><button type="button" data-t="echo">${icon("ear")}<span>跟著念</span></button><button type="button" data-t="hide" aria-pressed="false">${icon("hide")}<span>遮起來背</span></button>${lesson.text.some((p) => p.l.some((t) => K.HAN.test(t))) ? `<button type="button" data-t="zy" aria-pressed="${Boolean(P.zy)}"><b class="zi" aria-hidden="true">ㄅ</b><span>注音</span></button>` : ""}${has ? `<button type="button" data-t="pic">${icon("book")}<span>看課本</span></button>` : ""}${lesson.book ? `<button type="button" data-t="pop">${icon("pop")}<span>立體書</span></button>` : ""}</div>`;
    const bt = shell.querySelector(".btx"), roll = shell.querySelector(".bt-roll"), more = shell.querySelector(".bt-more"), lines = [...shell.querySelectorAll(".bt-s")], tool = (t) => shell.querySelector(`[data-t="${t}"]`);
    let live = null, how = "";
    const hush = () => { if (live) live.stop(); live = null; how = ""; shell.querySelectorAll(".bt-tools .is-on").forEach((b) => b.classList.remove("is-on")); lines.forEach((x) => x.classList.remove("is-on", "is-you")); ["say", "echo"].forEach((t) => { const b = tool(t); if (b) b.firstElementChild.outerHTML = icon(t === "say" ? "say" : "ear"); }); };
    const at = (i) => { lines.forEach((x, k) => x.classList.toggle("is-on", k === i)); if (i >= 0) { const r = lines[i].getClientRects(), box = roll.getBoundingClientRect(); if (r.length && side && (r[r.length - 1].bottom > box.bottom - 50 || r[0].top < box.top + 10)) roll.scrollBy({ top: r[0].top - box.top - 60, behavior: K.still() ? "auto" : "smooth" }); if (r.length && !side && (r[r.length - 1].left < box.left + 60 || r[0].right > box.right - 20)) roll.scrollBy({ left: r[0].right - box.right + 70, behavior: K.still() ? "auto" : "smooth" }); } };
    // 念：一句一句。echo：念完一句，停一下讓他念
    async function start(mode, from = 0, most = 999) {
      hush();
      how = mode;
      const b = tool(mode);
      if (b && most > 1) { b.classList.add("is-on"); b.firstElementChild.outerHTML = icon("stop"); }
      const list = lines.slice(from, from + most);
      live = K.reader(list, { say: d.talk, on: (i) => at(i < 0 ? -1 : from + i), gap: mode === "echo" ? 0 : 240 });
      const me = live;
      if (mode === "echo") {
        me.stop();
        let on = true;
        live = { stop() { on = false; if (L.Read && L.Read.stop) L.Read.stop(); at(-1); } };
        const mine = live;
        for (let i = 0; i < list.length && on; i++) {
          at(from + i);
          if (!(await d.talk(list[i].dataset.say)) || !on) break;
          list[i].classList.add("is-you");
          await K.wait(900 + Array.from(list[i].dataset.say).length * 290);
          list[i].classList.remove("is-you");
        }
        if (live === mine) hush();
        return;
      }
      const all = await me.done;
      if (live === me) hush();
      if (all && most > 1 && from === 0) finish();
    }
    let ended = false;
    function finish() { if (ended) return; ended = true; d.mutate((s) => B.did(s, d.sid, L.BagHome.m0(m), lesson.id, "r")); L.BagUI.mark(main, d, m, lesson, "r"); if (d.stamp) d.stamp(); }
    const pop = (host, html) => { roll.querySelectorAll(".bt-pop").forEach((x) => x.remove()); const x = el(`<div class="bt-pop" role="status">${html}</div>`); bt.append(x); const r = host.getBoundingClientRect(), box = bt.getBoundingClientRect(); x.style.left = `${Math.max(12, Math.min(box.width - x.offsetWidth - 12, r.left - box.left - x.offsetWidth - 14))}px`; x.style.top = `${Math.max(12, Math.min(box.height - x.offsetHeight - 12, r.top - box.top))}px`; const off = (e) => { if (x.contains(e.target)) return; x.remove(); document.removeEventListener("pointerdown", off, true); }; setTimeout(() => document.addEventListener("pointerdown", off, true)); };
    roll.addEventListener("click", (e) => {
      const no = e.target.closest(".bt-no"), w = e.target.closest(".bt-w"), s = e.target.closest(".bt-s");
      if (no) { const p = lesson.text[Number(no.dataset.p)]; K.sfx("pop"); pop(no, `<b>這一段在說</b><p>${line(p.m || p.l[0])}</p>`); d.talk(p.m || ""); return; }
      if (bt.classList.contains("is-hide") && s) { s.classList.toggle("is-open"); K.sfx("flip"); if (s.classList.contains("is-open")) d.talk(s.dataset.say); return; }
      if (w) { const x = lesson.words.find((y) => y[0] === w.dataset.w); hush(); K.sfx("pop"); pop(w, `<b class="bk is-big">${K.run(x[0])}</b><p>${line(x[1])}</p>${x[2] ? `<p class="is-ex">${line(x[2])}</p>` : ""}`); d.talk(`${x[0]}。${x[1].replace(/（.*?）/g, "")}`); return; }
      if (s) { K.sfx("tap"); start("say", Number(s.dataset.i), 1); }
    });
    shell.querySelector(".bt-tools").addEventListener("click", (e) => {
      const b = e.target.closest("button"), t = b && b.dataset.t;
      if (!t) return;
      if (t === "say" || t === "echo") return how === t && live ? hush() : void start(t);
      if (t === "zy") { const on = bt.classList.toggle("no-z"); b.setAttribute("aria-pressed", String(!on)); setPref({ zy: on ? 0 : 1 }); K.sfx("tap"); return; }
      if (t === "hide") { hush(); const on = bt.classList.toggle("is-hide"); b.setAttribute("aria-pressed", String(on)); b.classList.toggle("is-on", on); lines.forEach((x) => x.classList.remove("is-open")); K.sfx("page"); if (on) d.notice("先自己背背看，忘記了就點一下那一句。"); return; }
      if (t === "pic") { hush(); return void pics(d, pack, lesson); }
      if (t === "pop") { hush(); d.go(`bag/${m.id}/${lesson.id}/book`); }
    });
    shell.querySelector(".bt-ok").onclick = () => { finish(); L.BagUI.next(d, m, lesson, "r"); };
    more.onclick = () => roll.scrollBy({ ...(side ? { top: roll.clientHeight * 0.8 } : { left: -roll.clientWidth * 0.8 }), behavior: K.still() ? "auto" : "smooth" });
    const edge = () => { more.hidden = side ? roll.scrollHeight - roll.clientHeight - roll.scrollTop < 24 : roll.scrollWidth - roll.clientWidth + roll.scrollLeft < 24; };
    roll.addEventListener("scroll", edge, { passive: true });
    // 滑鼠滾輪上下捲：變成左右
    if (!side) roll.addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { roll.scrollLeft -= e.deltaY; e.preventDefault(); } }, { passive: false });
    roll.scrollLeft = 0;
    edge();
    const ro = g.ResizeObserver ? new ResizeObserver(edge) : null;
    if (ro) ro.observe(roll);
    return () => { hush(); if (ro) ro.disconnect(); };
  }

  // ---------- 課本的照片 ----------
  async function pics(d, pack, lesson) {
    const list = pack.pics.filter((x) => x.p.some((n) => n >= lesson.p[0] && n <= lesson.p[1]));
    if (!list.length) return;
    let i = 0;
    const x = L.BagHome.dialog(`<div class="bp"><div class="bp-in"><img alt=""></div><div class="bp-bar"><button type="button" class="bp-b" data-d="-1" aria-label="前一頁">${icon("next")}</button><p class="bp-n"></p><button type="button" class="bp-b" data-d="1" aria-label="後一頁">${icon("prev")}</button><button type="button" class="bp-b is-x" aria-label="關掉">${icon("x")}</button></div></div>`, "is-pic");
    const img = x.querySelector("img"), box = x.querySelector(".bp-in"), n = x.querySelector(".bp-n");
    const show = async () => { const p = list[i], src = await L.BagStore.pic(p.i); if (!x.open) return; if (src) img.src = src; img.alt = `課本第 ${p.p.join("、")} 頁`; n.textContent = `第 ${p.p.join("、")} 頁`; box.classList.remove("is-near"); img.onload = () => { box.scrollLeft = box.scrollWidth; }; x.querySelector('[data-d="-1"]').disabled = i === 0; x.querySelector('[data-d="1"]').disabled = i === list.length - 1; };
    x.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && b.classList.contains("is-x")) return x.close(); if (b && b.dataset.d) { i = Math.max(0, Math.min(list.length - 1, i + Number(b.dataset.d))); K.sfx("page"); return void show(); } if (e.target === img) box.classList.toggle("is-near"); });
    x.addEventListener("keydown", (e) => { const k = e.key === "ArrowLeft" ? 1 : e.key === "ArrowRight" ? -1 : 0; if (k) { i = Math.max(0, Math.min(list.length - 1, i + k)); show(); } });
    show();
  }
  // ---------- 立體書：這一課的故事站起來（js/story-ui.js 的「自己做的書」，圖是自己畫的） ----------
  function pop(main, d, m, pack, lesson) {
    const b = lesson.book, verse = /詩/.test(lesson.form);
    L.StoryUI.open(main, { ...d, E: esc }, {
      id: `bag-${m.id}-${lesson.id}`, tale: 1, g: Math.max(1, pack.grade), t: lesson.t, badge: lesson.n, cut: /「/.test(lesson.t) ? 4 : 0,
      by: lesson.by ? `作者　${lesson.by}` : pack.title, info: `一共 ${b.a.length} 頁`, home: `#bag/${m.id}/${lesson.id}/r`,
      done: verse ? "整首詩都讀完了！" : "整個故事都讀完了！", hard: lesson.words.map((w) => [w[0], w[1]]),
      c: b.c, a: b.a.map((p) => [p.s, p.x, p.i, p.o || {}]),
    });
    return () => L.StoryUI.leave();
  }
  L.BagRead = { page, pics, body, pop };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/chars-ui.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：生字（2027-01-01）。一本生字簿：還沒寫的是紅色，寫會了變成黑色；點一個字，看注音、部首、筆畫、詞、容易寫錯的地方。
  // 寫字用寫字練習那一套（js/write-ui.js：看筆順、描一描、自己寫），紀錄也記在同一個地方；聽寫不給注音，念給他聽。
  const K = L.BagKit, B = L.Bag;
  const { esc, el, icon, line, char } = K;
  const stateOf = (d, c) => L.Write.stateOf(L.Write.of(d.state(), d.sid), c);
  const ROUND = 6;

  function page(main, d, m, pack, lesson) {
    const host = L.BagUI.shell(main, d, m, lesson, "c"), cs = lesson.chars;
    const words = Object.fromEntries(cs.map((c) => [c[0], c[5]]));
    let now = Math.max(0, cs.findIndex((c) => !["know", "due"].includes(stateOf(d, c[0])))), live = true;
    const todo = () => cs.map((c) => c[0]).filter((c) => { const s = stateOf(d, c); return s === "new" || s === "again"; });
    const home = () => {
      const left = todo(), n = cs.length - left.length;
      host.innerHTML = `<div class="cn"><div class="cn-desk"><div class="cn-book"><div class="cn-cover"><b>生字簿</b><span>${esc(lesson.n)}</span></div><div class="cn-grid" role="group" aria-label="${esc(lesson.n)}的生字">${cs.map((c, i) => `<button type="button" class="cc is-${stateOf(d, c[0])}" data-i="${i}" aria-pressed="false" aria-label="${esc(c[0])}，${{ new: "還沒寫過", again: "要再練", know: "會寫了", due: "會寫了，該複習" }[stateOf(d, c[0])]}">${char(c[0], c[1])}</button>`).join("")}</div></div>
        <div class="cn-one"></div></div>
        <div class="cn-go"><p class="cn-n" role="status">${n === cs.length ? "這一課的字都會寫了" : n ? `會寫 ${n} 個，還有 ${left.length} 個` : `這一課有 ${cs.length} 個生字`}</p><div class="actions"><button type="button" class="button cn-write">${left.length ? `${n ? "接著" : "開始"}寫 ${Math.min(ROUND, left.length)} 個字` : "再寫一輪"}</button><button type="button" class="button secondary cn-ear">${icon("ear")}聽寫</button></div></div>
        ${lesson.seen.length ? `<section class="cn-seen"><h2>會認就好的字</h2><ul>${lesson.seen.map((c) => `<li><button type="button" data-say="${esc(c[2][0])}，${esc(c[2][0])}的${esc(c[0])}">${char(c[0], c[1])}<span>${c[2].map((w) => line(w)).join("")}</span></button></li>`).join("")}</ul></section>` : ""}</div>`;
      const cells = [...host.querySelectorAll(".cc")];
      const pick = (i, quiet) => { now = i; cells.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i))); one(host.querySelector(".cn-one"), cs[i], quiet); };
      cells.forEach((b, i) => (b.onclick = () => { K.sfx("tap"); pick(i); }));
      host.querySelector(".cn-write").onclick = () => write((todo().length ? todo() : cs.map((c) => c[0])).slice(0, ROUND));
      host.querySelector(".cn-ear").onclick = () => ear();
      host.querySelectorAll(".cn-seen button").forEach((b) => (b.onclick = () => d.talk(b.dataset.say)));
      pick(now, true);
      L.Write.load(cs.map((c) => c[0])).then(() => live && host.querySelector(".cn-one") && pick(now, true)).catch(() => {});
    };
    // 一個字：大大的格子（按一下，一筆一筆寫給他看）、注音、部首、筆畫、詞、像的字、提醒
    function one(box, c, quiet) {
      const gl = L.Write.glyph(c[0]), like = c[7].map((x) => [x, L.Zhuyin && L.Zhuyin.ready() ? L.Zhuyin.annotate(x)[0].z : ""]);
      box.innerHTML = `<div class="co"><div class="co-top"><button type="button" class="co-cell" aria-label="看「${esc(c[0])}」怎麼寫"><svg viewBox="0 0 1024 1024" aria-hidden="true"><path class="wp-grid" d="M512 0V1024M0 512H1024"/><path class="wp-diag" d="M0 0L1024 1024M1024 0L0 1024"/>${gl ? `<path class="co-was" d="${gl.strokes.map((s) => s.d).join("")}"/><g class="co-now"></g>` : ""}</svg>${gl ? "" : `<b class="zi">${esc(c[0])}</b>`}</button><div class="co-zy">${K.zyBox(c[1])}</div><dl class="co-facts"><div><dt>部首</dt><dd>${char(c[2])}</dd></div><div><dt>部首外</dt><dd>${c[3]} 畫</dd></div><div><dt>一共</dt><dd>${c[4]} 畫</dd></div></dl></div>
        <ul class="co-words">${c[5].map((w) => `<li><button type="button" data-say="${esc(w)}">${line(w)}</button></li>`).join("")}</ul>
        ${c[8] || like.length ? `<div class="co-mind">${c[8] ? `<p class="co-note">${line(c[8])}</p>` : ""}${like.length ? `<p class="co-like"><span>長得像，不要寫錯</span>${like.map(([x, z]) => char(x, z)).join("")}</p>` : ""}</div>` : ""}
        <div class="co-acts"><button type="button" class="bt-s" data-a="show">${icon("eye")}<span>寫給我看</span></button><button type="button" class="bt-s" data-a="say">${icon("say")}<span>念</span></button><button type="button" class="bt-s is-main" data-a="write">${icon("pen")}<span>寫這個字</span></button></div></div>`;
      const say = () => d.talk(`${c[0]}，${c[5][0]}的${c[0]}`), show = () => demo(box, gl);
      box.querySelector(".co-cell").onclick = show;
      box.querySelector('[data-a="show"]').onclick = show;
      box.querySelector('[data-a="say"]').onclick = say;
      box.querySelector('[data-a="write"]').onclick = () => write([c[0]]);
      box.querySelectorAll(".co-words button").forEach((b) => (b.onclick = () => d.talk(b.dataset.say)));
      if (!quiet) say();
    }
    let turn = 0;
    async function demo(box, gl) {
      const G = box.querySelector(".co-now"), svg = box.querySelector(".co-cell"), me = ++turn;
      if (!gl || !G) return;
      G.innerHTML = "";
      svg.classList.add("is-demo");
      for (let i = 0; i < gl.strokes.length; i++) {
        const s = gl.strokes[i], id = `co-c${me}-${i}`, x = document.createElementNS("http://www.w3.org/2000/svg", "g");
        x.innerHTML = `<clipPath id="${id}"><path d="${s.d}"/></clipPath><path class="wp-brush" clip-path="url(#${id})" d="M${s.m.map((p) => p.join(" ")).join("L")}"/>`;
        G.append(x);
        const b = x.lastElementChild, n = s.len + 200;
        if (!K.still() && b.animate) { b.style.strokeDasharray = `${n} ${n}`; await b.animate([{ strokeDashoffset: s.len + 100 }, { strokeDashoffset: 0 }], { duration: 260 + s.len * 0.9, easing: "cubic-bezier(.45,.05,.4,1)" }).finished.catch(() => {}); }
        await K.wait(K.still() ? 380 : 150);
        if (me !== turn || !box.isConnected) return;
      }
      await K.wait(500);
      if (me === turn) svg.classList.remove("is-demo"), (G.innerHTML = "");
    }
    // ---------- 寫 ----------
    const back = () => { L.WriteUI.stop(); if (!live) return; const l = todo(); if (l.length <= cs.length * 0.2 && !ticked) finish(); else home(); g.scrollTo(0, 0); };
    let ticked = todo().length <= cs.length * 0.2;
    function finish() {
      ticked = true;
      d.mutate((s) => B.did(s, d.sid, L.BagHome.m0(m), lesson.id, "c"));
      if (d.stamp) d.stamp();
      L.BagUI.done(host, d, m, lesson, "c", { title: "生字寫會了", html: `<ul class="ld-chars">${cs.map((c) => `<li>${char(c[0], c[1])}</li>`).join("")}</ul>`, again: { t: "再看生字簿", f: home } });
    }
    function write(list) {
      const left = () => todo().filter((c) => !list.includes(c)).length;
      host.innerHTML = `<div class="cn-play"></div>`;
      L.WriteUI.play(host.firstElementChild, { ...d, list: { title: lesson.t, chars: list, words }, back: { href: `#bag/${m.id}/${lesson.id}/c`, t: "生字簿", end: "回生字簿", f: back, more: left() ? { t: "再寫幾個字", f: () => write(todo().slice(0, ROUND)) } : null } }, "bag");
      host.firstElementChild.addEventListener("click", (e) => { if (e.target.closest(".hw-back")) { e.preventDefault(); back(); } });
      g.scrollTo(0, 0);
    }
    // ---------- 聽寫 ----------
    // 老師念一個詞，寫出要考的那個字。寫對的記成會寫；寫錯的記進錯題
    function ear() {
      const list = L.BagMake.shuffle(cs, L.BagMake.rng(Date.now())).slice(0, ROUND), items = list.map((c) => { const w = c[5].find((x) => Array.from(x).length > 1 && x.split(c[0]).length === 2) || c[5][0], s = Array.from(w); return { id: `${lesson.id}h${c[0]}`, l: lesson.id, k: "hz", c: c[0], s: w, at: s.indexOf(c[0]), z: c[1], like: c[7], ear: 1 }; });
      L.BagQuiz.run(host, d, m, pack, lesson, { items, kind: "ear", title: "聽寫", back: home, onRight: (x) => { const n = (L.Write.glyph(x.c) || { strokes: [] }).strokes.length; if (n) d.mutate((s) => L.Write.record(s, d.sid, x.c, 0, n)); } });
    }
    home();
    return () => { live = false; turn++; };
  }
  L.BagChars = { page };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/words-ui.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：詞語（2027-01-01）。桌上一疊字卡：先一張一張翻過來看意思；再玩拍字卡：念意思，拍對的那一張，拍到的收進卡環
  const K = L.BagKit, B = L.Bag, M = L.BagMake;
  const { esc, icon, line } = K;
  const lean = (s, i, k = 3) => (((M.rng(s + i)() * 2 - 1) * k)).toFixed(1);

  function page(main, d, m, pack, lesson) {
    const host = L.BagUI.shell(main, d, m, lesson, "w"), ws = lesson.words, items = M.all(pack).by.get(lesson.id).word;
    let live = true;
    const best = () => B.lessonOf(d.state(), d.sid, m.id, lesson.id).word;
    function cards() {
      host.innerHTML = `<div class="wc"><div class="wc-top"><p>${best() ? `拍字卡最好 ${best()} 分` : "點字卡，翻過來看意思"}</p><button type="button" class="button wc-go">玩拍字卡</button></div><ul class="wc-table">${ws.map(([w, t, e], i) => `<li style="--r:${lean(w, i)}deg;--l:${Math.max(3, Array.from(w).length)}"><button type="button" class="wc-card" data-i="${i}" aria-expanded="false"><span class="wc-in"><span class="wc-f"><i class="wc-hole" aria-hidden="true"></i>${line(w)}</span><span class="wc-b"><i class="wc-hole" aria-hidden="true"></i><span class="wc-m">${line(t)}</span>${e ? `<span class="wc-e">${line(e)}</span>` : ""}</span></span></button></li>`).join("")}</ul></div>`;
      host.querySelectorAll(".wc-card").forEach((b) => (b.onclick = () => { const on = b.getAttribute("aria-expanded") !== "true", [w, t, e] = ws[Number(b.dataset.i)]; b.setAttribute("aria-expanded", String(on)); K.sfx("flip"); d.talk(on ? `${t.replace(/（.*?）/g, "")}。${e || ""}` : w); }));
      host.querySelector(".wc-go").onclick = () => slap();
    }
    // ---------- 拍字卡 ----------
    function slap() {
      const seed = Date.now(), queue = M.shuffle(items, M.rng(seed)), first = {}, got = [];
      let lock = false;
      host.innerHTML = `<div class="sl-game"><div class="sg-say"><button type="button" class="aq-say" aria-label="再念一次">${icon("say")}</button><p class="sg-ask" role="status"></p></div><div class="sg-table"></div><div class="sg-ring"><span class="sg-loop" aria-hidden="true"></span><ol aria-label="拍到的字卡"></ol><output class="sg-n"></output></div></div>`;
      const ask = host.querySelector(".sg-ask"), table = host.querySelector(".sg-table"), ring = host.querySelector(".sg-ring ol"), count = host.querySelector(".sg-n");
      const tally = () => (count.textContent = `${got.length} ／ ${items.length} 張`);
      const say = (x) => d.talk(x.ask.replace(/（.*?）/g, ""));
      function round() {
        const x = queue[0];
        if (!x) return end();
        lock = false;
        ask.innerHTML = line(x.ask);
        host.querySelector(".aq-say").onclick = () => say(x);
        const opts = M.mix(x, seed + queue.length);
        table.innerHTML = opts.map((w, i) => `<button type="button" class="sg-card" data-w="${esc(w)}" style="--r:${lean(w, i + queue.length, 7)}deg;--i:${i}">${line(w)}</button>`).join("");
        table.querySelectorAll("button").forEach((b) => (b.onclick = () => hit(b, x)));
        tally();
        say(x);
      }
      async function hit(b, x) {
        if (lock) return;
        lock = true;
        const ok = b.dataset.w === x.opts[0], cards2 = [...table.children];
        if (L.Read && L.Read.stop) L.Read.stop();
        if (!(x.id in first)) { first[x.id] = ok; d.mutate((s) => B.answer(s, d.sid, L.BagHome.m0(m), x.id, ok)); }
        b.classList.add("is-slap");
        if (L.Sfx) L.Sfx.play("slap", ok ? 2 : 1);
        await K.wait(K.still() ? 60 : 260);
        if (!live || !b.isConnected) return;
        if (ok) {
          b.classList.add("is-yes");
          queue.shift();
          got.push(x);
          if (L.Sfx) L.Sfx.play("right", Math.min(8, got.length));
          await K.wait(K.still() ? 300 : 460);
          if (!live || !b.isConnected) return;
          // 飛進卡環
          const from = b.getBoundingClientRect(), li = document.createElement("li");
          li.innerHTML = line(x.opts[0], { zy: 0 });
          li.style.setProperty("--r", `${lean(x.word, 1, 5)}deg`);
          ring.append(li);
          ring.scrollLeft = ring.scrollWidth;
          const to = li.getBoundingClientRect();
          if (!K.still() && li.animate) li.animate([{ transform: `translate(${from.left + from.width / 2 - to.left - to.width / 2}px,${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${(from.width / Math.max(1, to.width)).toFixed(2)})` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,.7,.3,1)" });
          b.style.visibility = "hidden";
          await K.wait(360);
          if (live && b.isConnected) round();
          return;
        }
        // 拍錯：對的那一張用紅筆圈起來，這張等一下再出來一次
        b.classList.add("is-no");
        if (L.Sfx) L.Sfx.result(false);
        const right = cards2.find((y) => y.dataset.w === x.opts[0]), w = ws.find((y) => y[0] === b.dataset.w);
        right.insertAdjacentHTML("beforeend", K.red("o"));
        right.classList.add("is-right");
        ask.insertAdjacentHTML("beforeend", `<span class="sg-why">${line(`「${b.dataset.w}」是${w ? w[1] : ""}`)}</span>`);
        queue.push(queue.shift());
        const go = document.createElement("button");
        go.type = "button";
        go.className = "button sg-next";
        go.textContent = "知道了";
        go.onclick = () => (go.remove(), round());
        host.querySelector(".sg-say").append(go);
        go.focus({ preventScroll: true });
      }
      function end() {
        const n = items.filter((x) => first[x.id]).length, score = Math.round((n / items.length) * 100), miss = items.filter((x) => !first[x.id]);
        d.mutate((s) => B.did(s, d.sid, L.BagHome.m0(m), lesson.id, "w", score));
        if (score >= B.PASS && d.stamp) d.stamp();
        if (score >= B.PASS && d.cheer) d.cheer();
        L.BagUI.done(host, d, m, lesson, "w", { title: miss.length ? `${items.length} 張拍到 ${n} 張` : `${items.length} 張一次全部拍到`, mark: score >= B.PASS, html: miss.length ? `<p>這幾張再看一次</p><ul class="ld-words">${miss.map((x) => `<li><b>${line(x.word)}</b><span>${line(x.ask)}</span></li>`).join("")}</ul>` : "", again: { t: "再玩一次", f: slap } });
      }
      round();
      g.scrollTo(0, 0);
    }
    cards();
    return () => { live = false; };
  }
  L.BagWords = { page };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/focus-ui.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：重點（2027-01-01）。老師在黑板上寫重點（一行一行寫出來、可以念），例句是黑板上的長條紙；再換孩子做幾題，做完黑板上的磁鐵換成小紅花
  const K = L.BagKit, B = L.Bag, M = L.BagMake;
  const { esc, el, icon, line } = K;
  const KIND = { 字: "認字", 詞: "詞語", 句: "句子", 讀: "讀懂", 標: "標點", 寫: "寫作", 玩: "動手做", 知: "知識", 算: "算算看", 想: "想一想" };
  // 粉筆字：「」裡面、：前面的用黃粉筆
  const chalk = (t) => {
    const i = t.indexOf("："), head = i > 0 && i <= 8 && !/[，。「]/.test(t.slice(0, i)) ? t.slice(0, i) : "", rest = head ? t.slice(i) : t;
    return `${head ? `<em>${line(head)}</em>` : ""}${rest.split(/(「[^」]*」)/).filter(Boolean).map((x) => (x[0] === "「" ? `<em>${line(x)}</em>` : line(x))).join("")}`;
  };
  // 例句：把要學的詞（標題裡……隔開的）用紅筆圈起來
  const strip = (list, keys) => `<div class="bs">${list.map((t, i) => `<span class="bs-p${i ? " is-b" : ""}"><i class="bs-pin" aria-hidden="true"></i>${(() => { const k = keys.find((x) => t.includes(x)); if (!k) return line(t); const [a, b] = [t.slice(0, t.indexOf(k)), t.slice(t.indexOf(k) + k.length)]; return `${a ? line(a) : ""}<mark>${line(k)}</mark>${b ? line(b) : ""}`; })()}</span>`).join("")}</div>`;

  // 大字：部首用黃粉筆寫。zi 的一行對一句說明，例如「裙1-5」是「裙」的第 1 到 5 筆塗黃色
  const bigs = (f) => { const rows = f.zi.map((x) => x.split(" ").filter(Boolean)); return `<div class="bb-zi" style="--n:${Math.max(...rows.map((r) => r.length))}">${rows.map((r, i) => (r.length ? `<p data-i="${i}">${r.map((x) => { const c = Array.from(x)[0]; return `<span role="img" aria-label="${c}" data-g="${x}"></span>`; }).join("")}</p>` : "")).join("")}</div>`; };
  const ink = (host) => { const list = [...host.querySelectorAll("[data-g]")]; if (list.length) L.Write.load(list.map((x) => x.dataset.g[0])).then(() => list.forEach((x, n) => { const [, c, a, b] = x.dataset.g.match(/^(.)(\d+)-(\d+)$/u), gl = L.Write.glyph(c); if (gl) x.innerHTML = `<svg viewBox="-40 -40 1104 1104" aria-hidden="true" style="--i:${n}"><path d="${gl.strokes.filter((_, i) => i + 1 < a || i + 1 > b).map((s) => s.d).join("")}"/><path class="is-y" d="${gl.strokes.slice(a - 1, b).map((s) => s.d).join("")}"/></svg>`; })).catch(() => {}); };

  function page(main, d, m, pack, lesson) {
    const host = L.BagUI.shell(main, d, m, lesson, "f"), fs = lesson.focus, made = M.all(pack).by.get(lesson.id).focus;
    const bitsNow = () => B.lessonOf(d.state(), d.sid, m.id, lesson.id).focus;
    // 記的是「有練習的重點」裡的第幾個
    const nth = fs.map((f, i) => (f.do.length ? fs.slice(0, i).filter((x) => x.do.length).length : -1)), isDone = (i) => nth[i] >= 0 && Boolean(bitsNow() & (1 << nth[i]));
    let at = Math.max(0, fs.findIndex((f, i) => nth[i] >= 0 && !isDone(i))), live = null, boat = null;
    const hush = () => { if (live) live.stop(); live = null; if (boat) boat(); boat = null; };
    const pins = () => fs.map((f, i) => `<li><button type="button" class="bb-pin${isDone(i) ? " is-done" : ""}" data-i="${i}"${i === at ? ' aria-current="true"' : ""}><i aria-hidden="true">${isDone(i) ? L.BagArt.flower() : ""}</i><span>${esc(f.t)}</span></button></li>`).join("");
    // 換一個重點、換成題目：黑板和木框留著，只換上面的字（整塊重畫，畫面會閃一下）
    const LEDGE = '<div class="bb-ledge" aria-hidden="true"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="er"></i></div>';
    function paint(cls, inner, acts, tries) {
      let bb = host.querySelector(":scope > .bb");
      if (!bb) { host.innerHTML = `<div class="bb"><nav class="bb-nav" aria-label="這一課的重點"><ol></ol></nav><div class="bb-frame"><div class="bb-board"></div>${LEDGE}</div><div class="bb-acts"></div></div>`; bb = host.firstElementChild; }
      bb.querySelector(".bb-nav ol").innerHTML = pins();
      bb.querySelector(".bb-frame").classList.toggle("is-try", Boolean(tries));
      const b = bb.querySelector(".bb-board"), a = bb.querySelector(".bb-acts");
      b.className = `bb-board${cls}`;
      b.innerHTML = inner;
      a.innerHTML = acts;
      a.hidden = !acts;
      const now = bb.querySelector('.bb-pin[aria-current="true"]'), row = bb.querySelector(".bb-nav");
      if (now && row.scrollWidth > row.clientWidth) row.scrollLeft = now.offsetLeft - (row.clientWidth - now.offsetWidth) / 2;
    }
    function board(i) {
      hush();
      at = i;
      const f = fs[i], keys = f.t.split(/……|、/).map((x) => x.trim()).filter((x) => x && x.length < 6);
      const fig = f.hand ? hand(f) : f.boat ? `<div class="bb-boat"></div>` : f.letter ? L.BagAsk.sheet("letter") : f.env ? `<div class="bb-envs">${L.BagAsk.sheet("envV")}${L.BagAsk.sheet("envH")}</div>` : f.zi ? bigs(f) : f.fig ? `<div class="bb-photo" style="--n:${f.fig.length}">${f.fig.map((n) => L.BagStore.figHTML(n, "is-bb").replace(/<\/span>$/, '<i class="bs-pin" aria-hidden="true"></i></span>')).join("")}</div>` : f.pic && L.BagArt.pics(f.pic) ? `<div class="bb-pic" style="--n:${f.pic.length}"><i class="bs-pin" aria-hidden="true"></i>${L.BagArt.pics(f.pic)}</div>` : "";
      paint(fig ? (f.zi ? " has-zi" : f.pic || f.fig ? " has-pic" : " has-fig") : "", `<div class="bb-text"><p class="bb-kind">${esc(KIND[f.k] || f.k || "重點")}</p><h2 tabindex="-1">${line(f.t)}</h2>${f.hand ? `<p class="bh-say" role="status">${line("點一根手指頭，聽一聽")}</p>` : `<ul class="bb-say">${f.say.map((t, k) => `<li style="--i:${k}" data-say="${esc(t.replace(/→/g, "，").replace(/↔/g, "，相反是").replace(/＋/g, "加"))}">${chalk(t)}</li>`).join("")}</ul>`}${f.mind ? `<p class="bb-mind"><b>小心</b>${line(f.mind)}</p>` : ""}${f.ex.length ? `<div class="bb-ex">${f.ex.map((x) => strip(x, keys)).join("")}</div>` : ""}</div>${fig ? `<div class="bb-fig">${fig}</div>` : ""}`,
        `<button type="button" class="button secondary bb-talk">${icon("say")}<span>聽老師說</span></button>${f.do.length ? `<button type="button" class="button bb-try">${isDone(i) ? "再練一次" : "換我試試看"}</button>` : `<button type="button" class="button bb-skip">下一個重點</button>`}`);
      host.querySelectorAll(".bb-pin").forEach((b) => (b.onclick = () => { K.sfx("click"); board(Number(b.dataset.i)); }));
      const talk = host.querySelector(".bb-talk"), says = [...host.querySelectorAll(".bb-say li, .bh-f")];
      talk.onclick = () => {
        if (live) { hush(); return board(i); }
        talk.firstElementChild.outerHTML = icon("stop");
        live = K.reader(says, { say: d.talk, on: (k) => { says.forEach((x, j) => x.classList.toggle("is-on", j === k)); host.querySelectorAll(".bb-zi p").forEach((x) => x.classList.toggle("is-on", Number(x.dataset.i) === k)); if (f.hand && says[k]) tellHand(says[k]); } });
        const me = live;
        me.done.then(() => { if (live === me) { live = null; if (talk.isConnected) talk.firstElementChild.outerHTML = icon("say"); } });
      };
      const go = host.querySelector(".bb-try"), skip = host.querySelector(".bb-skip");
      if (go) go.onclick = () => tryIt(i);
      if (skip) skip.onclick = () => (i + 1 < fs.length ? board(i + 1) : finish());
      const fgs = [...host.querySelectorAll(".bh-f")], tellHand = (x) => { host.querySelector(".bh-say").innerHTML = chalk(x.dataset.say); };
      fgs.forEach((x) => (x.onclick = () => { fgs.forEach((y) => y.classList.toggle("is-on", y === x)); tellHand(x); K.sfx("pop"); d.talk(x.dataset.say); }));
      if (f.zi) ink(host);
      if (f.fig) L.BagStore.figs(host).catch(() => {});
      if (f.pic) L.BagArt.fit(host);
      if (f.boat) boat = L.BagBoat(host.querySelector(".bb-boat"), d);
      if (!K.still()) K.sfx("chalk");
    }
    // 五根手指：每根手指一件事
    function hand(f) {
      const tip = [[86, 236, 150, 330], [168, 88, 190, 300], [236, 62, 236, 300], [304, 84, 282, 300], [366, 150, 322, 312]];
      const tubes = (w, col) => tip.map(([x, y, a, b]) => `<path d="M${x} ${y}Q${(x + a) / 2 + (x < 200 ? -6 : 6)} ${(y + b) / 2} ${a} ${b}" stroke="${col}" stroke-width="${w}"/>`).join("") + `<path d="M190 330Q236 300 292 330Q300 400 270 440H206Q160 396 190 330Z" stroke="${col}" stroke-width="${w * 0.9}" fill="${col}"/>`;
      return `<div class="bh-hand"><svg viewBox="0 0 470 500" aria-hidden="true"><mask id="bh-m" maskUnits="userSpaceOnUse" x="0" y="0" width="470" height="500"><path d="M0 0H470V500H0Z" fill="#fff"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${tubes(49, "#000")}</g></mask><g mask="url(#bh-m)" fill="none" stroke-linecap="round" stroke-linejoin="round">${tubes(58, "#f4f1e4")}</g></svg>${f.say.map((t, i) => { const [a, b = ""] = t.split("："), [x, y] = tip[i] || [0, 0]; return `<button type="button" class="bh-f f${i}" style="left:${((x / 470) * 100).toFixed(1)}%;top:${((y / 500) * 100).toFixed(1)}%" data-say="${esc(t)}"><b>${esc(b.split("，")[0])}</b><small>${esc(a)}</small><span>${line(b.split("，").slice(1).join("，"), { zy: 0 })}</span></button>`; }).join("")}</div>`;
    }
    // ---------- 換我試試看 ----------
    function tryIt(i) {
      hush();
      const list = made[i], run = { n: 0, miss: false };
      let k = 0, right = 0;
      const step = () => {
        const x = list[k];
        paint("", `<div class="bb-paper"><i class="bs-pin" aria-hidden="true"></i><header class="bb-ph"><span>${esc(fs[i].t)}</span><ol class="dots" aria-label="第 ${k + 1} 題，一共 ${list.length} 題">${list.map((_, j) => `<li class="${j < k ? "is-done" : j === k ? "is-on" : ""}"></li>`).join("")}</ol><button type="button" class="bt-s bb-back">${icon("prev")}<span>看黑板</span></button></header><div class="bb-q"></div></div>`, "", true);
        host.querySelectorAll(".bb-pin").forEach((b) => (b.onclick = () => board(Number(b.dataset.i))));
        host.querySelector(".bb-back").onclick = () => board(i);
        L.BagAsk.learn(host.querySelector(".bb-q"), x, { seed: `${d.sid}/${B.dayKey(new Date())}`, deps: d, run, last: false, onDone: ({ ok, score }) => { if (ok) right++; if (x.k !== "make") d.mutate((s) => B.answer(s, d.sid, L.BagHome.m0(m), x.id, ok)); }, next: () => { k++; if (k < list.length) step(); else over(i, right, list.length); } });
        g.scrollTo(0, 0);
      };
      step();
    }
    function over(i, right, n) {
      const f = fs.filter((x) => x.do.length).length;
      d.mutate((s) => B.did(s, d.sid, { ...L.BagHome.m0(m), focus: f }, lesson.id, "f", nth[i]));
      L.BagUI.mark(main, d, m, lesson, "f");
      const rest = fs.findIndex((x, j) => nth[j] >= 0 && !isDone(j));
      if (d.stamp) d.stamp();
      if (rest < 0) return finish();
      K.sfx("star", 3);
      board(rest);
      const b = host.querySelector(`.bb-pin[data-i="${i}"]`);
      if (b) b.classList.add("is-fresh");
      d.notice(right === n ? `「${fs[i].t}」全部答對，送你一朵小紅花。` : `「${fs[i].t}」做完了，送你一朵小紅花。`);
    }
    function finish() {
      if (d.cheer) d.cheer();
      L.BagUI.done(host, d, m, lesson, "f", { title: "重點都學會了", html: `<ul class="ld-flowers">${fs.map((f) => `<li>${L.BagArt.flower()}<span>${esc(f.t)}</span></li>`).join("")}</ul>`, again: { t: "再看黑板", f: () => board(0) } });
    }
    board(at);
    return hush;
  }

  // ---------- 秤大象：船沉多少，看上面有多重 ----------
  // 船像一個方盒子，沉下去的深度和重量成正比；大象 3600 公斤，石頭有大（800）有小（400）
  L.BagBoat = function boat(host, d) {
    const BIG = 3600, DEEP = 0.0205, STONES = [800, 400, 800, 400, 800, 400, 400, 800, 400];
    host.innerHTML = `<div class="bwt"><svg viewBox="0 0 640 400" role="img" aria-label="河上有一條船"><defs><clipPath id="bw-sky"><path d="M0 0H640V400H0Z"/></clipPath></defs><path class="bw-sky" d="M0 0H640V400H0Z"/><path class="bw-hill" d="M0 214Q90 120 190 196Q280 90 390 190Q500 118 640 206V260H0Z"/><path class="bw-bank" d="M0 232H112Q136 232 142 262L160 400H0Z"/><g class="bw-shore"></g><g class="bw-boat"><path class="bw-hull" d="M212 216H588L556 306Q552 314 540 314H260Q248 314 244 306Z"/><path class="bw-plank" d="M224 246H577M234 276H566"/><path class="bw-mark" d="M0 0"/><g class="bw-load"></g><path class="bw-rim" d="M202 206H598V222H202Z"/></g><g class="bw-water"><path class="bw-deep" d=""/><path class="bw-top" d=""/></g></svg><p class="bw-say" role="status"></p><div class="bw-acts"></div></div>`;
    const $ = (s) => host.querySelector(s), boatG = $(".bw-boat"), load = $(".bw-load"), shore = $(".bw-shore"), mark = $(".bw-mark"), tell = $(".bw-say"), acts = $(".bw-acts");
    const WATER = 286;
    let on = [], ele = false, line0 = null, y = 0, v = 0, raf = 0, alive = true, t0 = performance.now(), stage = 0;
    const mass = () => (ele ? BIG : 0) + on.reduce((a, i) => a + STONES[i], 0), goal = () => -8 + mass() * DEEP;
    // 水面有一點點波；船的上下是彈簧，會晃幾下停住
    const wave = (t) => { let p = `M0 ${WATER}`; for (let x = 0; x <= 640; x += 40) p += `Q${x + 10} ${(WATER - 3 + Math.sin(t / 900 + x / 70) * 2.2).toFixed(1)} ${x + 20} ${WATER}T${x + 40} ${WATER}`; return p; };
    const paint = (t) => { boatG.setAttribute("transform", `translate(0 ${y.toFixed(2)}) rotate(${(v * 0.012).toFixed(3)} 400 260)`); const w = wave(t); $(".bw-top").setAttribute("d", w); $(".bw-deep").setAttribute("d", w + "V400H0Z"); };
    const tick = (t) => { if (!alive || !host.isConnected) return; const dt = Math.min(0.032, (t - t0) / 1000); t0 = t; v += ((goal() - y) * 60 - v * 5.2) * dt; y += v * dt; paint(t); raf = requestAnimationFrame(tick); };
    const stone = (i, x, yy, k) => `<g class="bw-st" data-i="${i}" role="button" tabindex="0" aria-label="${k ? "拿下這塊石頭" : "放上這塊石頭"}">${(() => { const s = STONES[i] > 500 ? 1 : 0.74; return `<path transform="translate(${x} ${yy}) scale(${s})" d="M-30 0Q-36 -20 -20 -32Q0 -44 20 -32Q36 -18 30 0Z"/><path class="hl" transform="translate(${x} ${yy}) scale(${s})" d="M-18 -22Q-6 -34 10 -30"/>`; })()}</g>`;
    function draw() {
      const S = L.StoryArt;
      load.innerHTML = (ele ? S.put("象", 400, 212, 158) : "") + on.map((i, k) => stone(i, 268 + (k % 6) * 52 + (k > 5 ? 26 : 0), k > 5 ? 180 : 212, true)).join("");
      const left = STONES.map((_, i) => i).filter((i) => !on.includes(i));
      shore.innerHTML = (stage < 1 ? S.put("象", 66, 236, 130) : stage === 3 ? "" : "") + (stage >= 3 ? left.map((i, k) => stone(i, 30 + (k % 3) * 44, 250 - Math.floor(k / 3) * 30, false)).join("") : "");
      host.querySelectorAll(".bw-st").forEach((x) => { const f = () => { if (stage !== 3) return; const i = Number(x.dataset.i); K.sfx("wood"); if (on.includes(i)) on = on.filter((z) => z !== i); else on.push(i); draw(); check(); }; x.onclick = f; x.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } }; });
    }
    const say = (t) => { tell.innerHTML = line(t); }, btn = (t, f) => { acts.innerHTML = `<button type="button" class="button">${t}</button>`; acts.firstElementChild.onclick = f; };
    function check() {
      const dlt = mass() - BIG;
      if (on.length && dlt === 0) { stage = 4; say(`水又到紅線了！石頭和大象一樣重。把石頭一塊一塊秤好，加起來是 ${BIG} 公斤`); if (L.Sfx) L.Sfx.play("right", 8); btn("再玩一次", reset); host.firstElementChild.classList.add("is-done"); }
      else say(dlt > 0 ? "水超過紅線了，拿一塊石頭下來" : on.length ? "水還沒到紅線，再放石頭" : "點石頭，一塊一塊放上船");
    }
    function reset() {
      stage = 0; on = []; ele = false; line0 = null;
      mark.setAttribute("d", "M0 0");
      host.firstElementChild.classList.remove("is-done");
      draw();
      say("大象太重了，沒有秤可以秤。先請大象上船");
      btn("大象上船", () => { stage = 1; ele = true; draw(); K.sfx("motor"); say("船往下沉了。在水到的地方，畫一條線"); btn("畫線", () => { stage = 2; line0 = goal(); const yy = WATER - line0; mark.setAttribute("d", `M${(212 + (yy - 216) * 0.356).toFixed(0)} ${yy.toFixed(0)}H${(588 - (yy - 216) * 0.356).toFixed(0)}`); K.sfx("pencil"); say("畫好了。請大象下船，換石頭上船"); btn("大象下船", () => { stage = 3; ele = false; draw(); acts.innerHTML = ""; check(); }); }); });
    }
    reset();
    y = goal();
    if (K.still()) { const slow = setInterval(() => { if (!alive || !host.isConnected) return clearInterval(slow); y = goal(); v = 0; paint(0); }, 120); } else raf = requestAnimationFrame((t) => { t0 = t; tick(t); });
    return () => { alive = false; cancelAnimationFrame(raf); };
  };
  L.BagFocus = { page };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/quiz-ui.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：測一測、聽寫、錯題（2027-01-01）。一張小考卷，一次一題，寫完馬上用紅筆改；寫錯的先訂正再往下，也記進錯題
  const K = L.BagKit, B = L.Bag, M = L.BagMake;
  const { esc, icon, line } = K;

  // 紅筆寫的分數：一個數字幾筆，下面畫兩條線
  const DIGIT = {
    0: "M34 12C16 14 10 40 12 62s14 34 26 30 20-30 18-52S50 10 34 12",
    1: "M22 26Q34 20 38 10Q36 50 34 94",
    2: "M14 28Q22 8 40 12T46 42Q34 66 12 90Q36 84 60 88",
    3: "M14 18Q36 4 46 20T28 46Q54 44 52 68T14 86",
    4: "M40 10Q26 40 10 62Q34 60 62 58M44 36Q42 66 42 96",
    5: "M52 12Q36 14 22 12Q20 28 17 44Q46 34 52 60T12 88",
    6: "M46 10Q18 28 14 62T34 92T54 64T18 58",
    7: "M12 16Q36 12 58 14Q40 50 32 96",
    8: "M48 22Q32 4 18 22T36 48T50 78T18 84T28 50T48 22",
    9: "M52 30Q38 6 20 24T32 52T52 28Q52 66 34 96",
  };
  function score(n, cls = "") {
    const ds = String(n).split(""), w = ds.length * 62 + 16;
    let i = 0;
    return `<svg class="score${cls ? " " + cls : ""}" viewBox="0 0 ${w} 138" role="img" aria-label="${n} 分">${ds.map((d, k) => DIGIT[d].split("M").filter(Boolean).map((p) => `<path pathLength="1" style="--i:${i++}" transform="translate(${8 + k * 62} 0)" d="M${p}"/>`).join("")).join("")}<path pathLength="1" style="--i:${i++}" d="M10 112Q${w / 2} 104 ${w - 10} 108"/><path pathLength="1" style="--i:${i}" d="M14 126Q${w / 2} 118 ${w - 14} 122"/></svg>`;
  }
  const word = (n) => (n >= 95 ? "甲上" : n >= 80 ? "甲" : n >= 60 ? "乙" : "再試一次");

  // 一題一題做。o：{ items, kind: quiz|ear|redo, title, back(), onRight(題目), onEnd({ list, score }) }
  function run(host, d, m, pack, lesson, o) {
    const items = o.items, res = [], streak = { n: 0, miss: false }, pool = lesson ? lesson.chars.map((c) => c[0]) : [];
    let k = 0;
    const seed = `${d.sid}/${Date.now()}`;
    const row = () => items.map((_, i) => `<li class="${i === k ? "is-on" : ""}">${res[i] === undefined ? "" : K.red(res[i] > 0.999 ? "o" : res[i] > 0 ? "half" : "x")}</li>`).join("");
    function step() {
      const x = items[k], read = x.read ? pack.reads.find((r) => r.id === x.read) : null, l = pack.lessons.find((y) => y.id === x.l);
      host.innerHTML = `<div class="tp"><header class="tp-h"><button type="button" class="tp-back" aria-label="先不做了">${icon("x")}</button><h2>${esc(o.title)}${o.kind === "redo" && l ? `<small>${esc(l.n)}</small>` : ""}</h2><ol class="tp-row" aria-label="第 ${k + 1} 題，一共 ${items.length} 題">${row()}</ol></header><div class="tp-q"></div></div>`;
      host.querySelector(".tp-back").onclick = () => o.back();
      L.BagAsk.learn(host.querySelector(".tp-q"), x, {
        seed, pool: pool.length ? pool : (l ? l.chars.map((c) => c[0]) : []), deps: d, run: streak, read, last: k === items.length - 1, fixed: o.kind === "redo",
        onDone: ({ ok, score: s }) => {
          res[k] = s;
          const r = d.mutate((st) => B.answer(st, d.sid, L.BagHome.m0(m), x.id, ok));
          if (r && r.fixed) d.notice("這一題以前寫錯，現在兩天都答對了，從錯題拿掉。");
          if (ok && o.onRight) o.onRight(x);
          const li = host.querySelector(".tp-row li.is-on");
          if (li) { li.innerHTML = K.red(s > 0.999 ? "o" : s > 0 ? "half" : "x"); li.classList.add("is-fresh"); }
        },
        // 電腦看錯了，大人說寫對
        onPass: () => {
          res[k] = 1;
          d.mutate((st) => B.pardon(st, d.sid, L.BagHome.m0(m), x.id));
          const li = host.querySelector(".tp-row li.is-on");
          if (li) li.innerHTML = K.red("o");
        },
        next: () => { k++; if (k < items.length) step(); else end(); },
      });
      g.scrollTo(0, 0);
    }
    function end() {
      const n = Math.round((res.reduce((a, b) => a + b, 0) / items.length) * 100), miss = items.filter((_, i) => res[i] < 0.999);
      if (o.onEnd) o.onEnd(n);
      const list = miss.length ? `<h3>寫錯的，再看一次</h3><ul class="tp-miss">${miss.map((x) => `<li>${L.BagAsk.brief(x)}</li>`).join("")}</ul>` : `<p class="tp-all">每一題都對</p>`;
      host.innerHTML = `<div class="tp is-end"><header class="tp-h"><h2 tabindex="-1">${esc(o.title)}</h2><ol class="tp-row" aria-hidden="true">${(k = -1, row())}</ol></header><div class="tp-res"><div class="tp-score">${score(n)}<b class="tp-word">${word(n)}</b></div><div class="tp-list">${list}</div></div><div class="actions center tp-acts"></div></div>`;
      const acts = host.querySelector(".tp-acts");
      o.acts(acts, n, miss);
      host.querySelector("h2").focus({ preventScroll: true });
      if (L.Sfx) L.Sfx.play(n >= 80 ? "cheer" : "done");
      if (n >= 90 && d.cheer) d.cheer();
      g.scrollTo(0, 0);
    }
    const act = (acts, t, f, second) => { const b = document.createElement(typeof f === "string" ? "a" : "button"); b.className = `button${second ? " secondary" : ""}`; b.textContent = t; if (typeof f === "string") b.href = f; else { b.type = "button"; b.onclick = f; } acts.append(b); return b; };
    o.acts = o.acts || ((acts, n) => { act(acts, "再來一次", o.again || (() => run(host, d, m, pack, lesson, { ...o, acts: null })), n >= 80); act(acts, "回生字簿", o.back, n < 80); });
    if (!items.length) return o.back();
    L.Write.load(items.filter((x) => x.k === "hz").flatMap((x) => [x.c, ...x.like])).catch(() => {});
    step();
    return { act };
  }

  // ---------- 一課的小考 ----------
  function page(main, d, m, pack, lesson) {
    const host = L.BagUI.shell(main, d, m, lesson, "q");
    const start = () => {
      const r = B.lessonOf(d.state(), d.sid, m.id, lesson.id), items = M.quiz(pack, lesson.id, `${d.sid}/${r.times}`, B.wrong(d.state(), d.sid, m.id, { today: false, lid: lesson.id }));
      const tool = run(host, d, m, pack, lesson, {
        items, kind: "quiz", title: `${lesson.n}小考`, back: () => d.go(`bag/${m.id}`),
        onEnd: (n) => { const x = d.mutate((s) => B.did(s, d.sid, L.BagHome.m0(m), lesson.id, "q", n)); L.BagUI.mark(main, d, m, lesson, "q"); if (x && x.first && d.stamp) d.stamp(); },
        acts: (acts, n) => { const nx = L.BagUI.after(d, m, lesson, "q"); if (n < B.PASS) tool.act(acts, "再考一次", start); if (n >= B.PASS && nx) tool.act(acts, `接著${B.PART[nx.k]}`, `#bag/${m.id}/${lesson.id}/${nx.k}`); tool.act(acts, "回聯絡簿", `#bag/${m.id}`, n < B.PASS || Boolean(nx)); if (n >= B.PASS) tool.act(acts, "再考一次", start, true); },
      });
    };
    start();
  }

  // ---------- 錯題 ----------
  function redo(main, d, m, pack) {
    const A = M.all(pack), all = B.wrong(d.state(), d.sid, m.id, { today: false }).map((id) => A.map.get(id)).filter(Boolean), ready = B.wrong(d.state(), d.sid, m.id).map((id) => A.map.get(id)).filter((x) => x && x.k !== "make"), rec = B.of(d.state(), d.sid, m.id).q;
    main.innerHTML = `<section class="bg bg-les is-redo" style="--tone:${esc(m.tone)}"><header class="lh"><a class="lh-back" href="#bag/${m.id}">${icon("prev")}<span>聯絡簿</span></a><h1 class="lh-t" tabindex="-1">錯題</h1></header><div class="lb"></div></section>`;
    const host = main.querySelector(".lb");
    const groups = pack.lessons.map((l) => [l, all.filter((x) => x.l === l.id)]).concat([[{ id: "r", n: "課外閱讀", t: "" }, all.filter((x) => x.read)]]).filter(([, a]) => a.length);
    const go = () => run(host, d, m, pack, null, {
      items: ready.slice(0, 10), kind: "redo", title: "訂正", back: () => redo(main, d, m, pack),
      onEnd: () => { d.mutate((s) => B.tick(s, d.sid, "w")); if (d.stamp) d.stamp(); },
      acts: (acts) => { const b = document.createElement("a"); b.className = "button"; b.href = `#bag/${m.id}`; b.textContent = "回聯絡簿"; acts.append(b); const c = document.createElement("button"); c.type = "button"; c.className = "button secondary"; c.textContent = "看錯題"; c.onclick = () => redo(main, d, m, pack); acts.append(c); },
    });
    host.innerHTML = !all.length
      ? `<div class="ld"><div class="ld-note"><span class="ld-tape" aria-hidden="true"></span><h2>現在沒有錯題</h2><p>測一測、模擬考寫錯的，會自己跑到這裡。隔一天再答對、連續兩天都對，就會拿掉</p><div class="actions"><a class="button" href="#bag/${m.id}">回聯絡簿</a></div></div></div>`
      : `<div class="rd"><div class="rd-top"><p><b>${all.length}</b> 題還沒練熟${ready.length < all.length ? `，今天練過 ${all.length - ready.length} 題，明天再練` : ""}</p>${ready.length ? `<button type="button" class="button rd-go">練 ${Math.min(10, ready.length)} 題</button>` : `<a class="button secondary" href="#bag/${m.id}">今天的練完了，回聯絡簿</a>`}</div>${groups.map(([l, a]) => `<section class="rd-g"><h2>${esc(l.n)}<span>${esc(l.t)}</span></h2><ul>${a.map((x) => `<li><span class="rd-n" title="錯過幾次">${"×".repeat(Math.min(3, rec[x.id][0]))}</span>${L.BagAsk.brief(x)}${rec[x.id][1] ? `<span class="rd-half">對過一次</span>` : ""}</li>`).join("")}</ul></section>`).join("")}</div>`;
    const b = host.querySelector(".rd-go");
    if (b) b.onclick = go;
  }
  L.BagQuiz = { page, run, redo, score, word };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/paper-ui.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：模擬考（2027-01-01）。照學校考卷的樣子：國語是直的、從右邊寫到左邊；其他科目是橫的。
  // 寫的時候不說對錯；交卷以後用紅筆一題一題改、算分數，錯的訂正；也可以印出來用鉛筆寫（考卷和解答）。
  // 沒寫完的先存著（這台裝置）；改好的考卷存在 IndexedDB，家長晚一點也看得到。
  const K = L.BagKit, B = L.Bag, M = L.BagMake, P = L.BagPad, S = L.BagStore;
  const { esc, el, icon, line, num, char } = K;
  const CIR = ["①", "②", "③", "④"];
  const SIZE = { full: "整張", short: "半張" };
  const draftKey = (sid, pid) => `${B.KEY}:draft:${sid}:${pid}`;
  const draftOf = (sid, pid) => { try { const v = JSON.parse(localStorage.getItem(draftKey(sid, pid)) || "null"); return v && v.ans ? v : null; } catch (_) { return null; } };
  const dropDraft = (sid, pid) => { try { localStorage.removeItem(draftKey(sid, pid)); } catch (_) {} };
  const roundInk = (s) => s.map((p) => p.map(([x, y]) => [Math.round(x), Math.round(y)]));
  // 題目的說明：「一、看注音，寫國字（一格一分，共二十分）」
  const headText = (s, i) => { const sum = s.items.reduce((a, x) => a + M.worth(s, x), 0), unit = { hz: "一格", zy: "一格", pair: "一條線" }[s.k] || "一題"; return `${num(i + 1)}、${s.t}（${s.items.length > 1 || s.k === "pair" ? `${unit}${num(s.each)}分，` : ""}共${num(sum)}分）`; };

  // ---------- 考卷上的每一題 ----------
  // c：{ v 直的嗎, seed }
  // 直排的字放在 <button> 裡，舊一點的 Safari 會變成橫的，所以用 span（鍵盤一樣可以按）
  const BT = 'span role="button" tabindex="0"';
  // 直排的選項和半句話，寫明有幾個字（--n）：Safari 自己量直的字會少一點點，最後一個字就掉到下一行去了
  const len = (t) => Array.from(t).length;
  const wrapBox = (x, cls, attr, inner) => `<${BT} class="${cls}" data-id="${esc(x.id)}" ${attr}>${inner}</span>`;
  const nth = (n, c) => `<span class="xno">${c.v ? num(n) : `${n}.`}</span>`;
  const R = {
    hzLine: (ln, items) => `<div class="xi is-hz"><p class="xt">${K.run(ln.s, { box: (i, y) => { const x = items.find((t) => t.at === i); return x ? wrapBox(x, `xb${y.z ? " z" : ""}`, `${K.zyAttr(y.z)} aria-label="${esc(y.z)}，寫國字"`, "") : null; } })}</p></div>`,
    zy: (x) => `<div class="xi is-zy"><p class="xt">${K.run(x.s, { zy: 0, box: (i, y) => (i === x.at ? `<span class="xzw"><b class="zi">${esc(y.c)}</b>${wrapBox(x, "xz", `aria-label="寫「${esc(y.c)}」的注音"`, "")}</span>` : null) })}</p></div>`,
    rad: (x, c) => `<div class="xi is-rad" data-x="${esc(x.id)}"><p class="xt">${char(x.c, x.z)}<i>（</i>${M.shuffle([x.r, ...x.rs], M.rng(`${c.seed}/${x.id}`)).map((r) => wrapBox(x, "xo is-r", `data-v="${esc(r)}" aria-pressed="false"`, char(r))).join("")}<i>）</i>${char("共")}${wrapBox(x, "xn", 'aria-label="一共幾畫"', "")}${char("畫")}</p></div>`,
    pick: (x, c, n) => `<div class="xi is-pick${x.big ? " is-like" : ""}" data-x="${esc(x.id)}"><p class="xt"><span class="xa" aria-hidden="true"><i>（</i><em></em><i>）</i></span>${n ? nth(n, c) : ""}${K.run(x.ask, { box: (i, y) => (y.c === "□" ? '<span class="xsq"></span>' : null) })}</p><div class="xos" role="group" aria-label="選項">${M.mix(x, c.seed).map((t, i) => wrapBox(x, "xo", `data-v="${esc(t)}" aria-pressed="false" style="--n:${len(t)}"`, `<span class="xcir">${CIR[i]}</span>${line(t)}`)).join("")}</div></div>`,
    pair: (x, c) => { const right = M.shuffle(x.pairs.map((p) => p[1]), M.rng(`${c.seed}/${x.id}`)); return `<div class="xi is-pair" data-x="${esc(x.id)}"><div class="xl" style="--a:${Math.max(...x.pairs.map((p) => len(p[0])))};--b:${Math.max(...x.pairs.map((p) => len(p[1])))}"><svg class="xl-s" aria-hidden="true"></svg><div class="xl-r" role="group" aria-label="上半句">${x.pairs.map((p) => `<${BT} class="xl-b" data-l="${esc(p[0])}" style="--n:${len(p[0])}"><span>${line(p[0])}</span><i></i></span>`).join("")}</div><div class="xl-r is-b" role="group" aria-label="下半句">${right.map((t) => `<${BT} class="xl-b" data-r="${esc(t)}" style="--n:${len(t)}"><i></i><span>${line(t)}</span></span>`).join("")}</div></div></div>`; },
    order: (x, c, n) => `<div class="xi is-order" data-x="${esc(x.id)}"><p class="xt">${n ? nth(n, c) : ""}${(() => { let a = x.parts; for (let i = 0; i < 9; i++) { a = M.shuffle(x.parts, M.rng(`${c.seed}/${x.id}/${i}`)); if (a.some((y, k) => y !== x.parts[k])) break; } return a; })().map((t, i) => `<${BT} class="xk" data-id="${esc(x.id)}" data-v="${esc(t)}" data-i="${i}"><span class="xa"><i>（</i><em></em><i>）</i></span>${line(t)}</span>`).join("")}</p></div>`,
    mark: (x, c, n) => { let k = 0; return `<div class="xi is-mark" data-x="${esc(x.id)}"><p class="xt">${n ? nth(n, c) : ""}${K.run(x.m, { box: (_, y) => (y.c === "□" ? wrapBox(x, "xq", `data-i="${k++}" aria-label="第 ${k} 個標點"`, "") : null) })}</p></div>`; },
    num: (x, c, n) => { let k = 0; return `<div class="xi is-num" data-x="${esc(x.id)}">${x.ask ? `<p class="xt is-top">${n ? nth(n, c) : ""}${K.run(x.ask)}</p>` : ""}<p class="xt${x.ask && n ? " is-sub" : ""}">${n && !x.ask ? nth(n, c) : ""}${K.run(x.n, { box: (_, y) => (y.c === "□" ? wrapBox(x, "xu", `data-i="${k}" style="--w:${Math.max(2, x.a[k].length)}" aria-label="第 ${++k} 格"`, "") : null) })}</p></div>`; },
    make: (x) => `<div class="xi is-make" data-x="${esc(x.id)}"><p class="xt">${K.run(x.ask)}</p>${wrapBox(x, "xm", 'aria-label="在這裡寫句子"', "")}</div>`,
    any: (x) => `<div class="xi is-any" data-x="${esc(x.id)}"><p class="xt">${line(x.ask)}</p><div class="xw"></div></div>`,
  };
  // 一大題 → 一塊一塊的（印的時候一塊不會被切成兩半）
  function blocks(s, i, c) {
    const out = [`<h2 class="xs-h">${line(headText(s, i), { zy: 0 })}</h2>`];
    // 有圖的題目：先題目，再圖，再選項
    const one = (x, k) => { const h = (R[x.k] || R.any)(x, c, k), f = x.fig ? S.figHTML(x.fig, "is-x") : "", i = f ? h.indexOf('<div class="xos"') : -1; return !f ? h : i > 0 ? h.slice(0, i) + f + h.slice(i) : h.replace(/<\/div>$/, `${f}</div>`); };
    if (s.k === "hz") s.lines.forEach((ln, k) => out.push(R.hzLine(ln, s.items.filter((x) => x.line === k))));
    else if (s.k === "read") { if (s.read) out.push(`<div class="xi is-read">${L.BagAsk.passage(s.read)}</div>`); s.items.forEach((x, k) => out.push(one(x, k + 1))); }
    else s.items.forEach((x, k) => out.push(one(x, s.items.length > 1 ? k + 1 : 0)));
    return out;
  }
  // 印在紙上：直的考卷上下兩排（學校的考卷也是這樣），省一半的紙。短文、連連看、造句要整張高
  const TWO = ["hz", "zy", "rad", "like", "mark", "pick", "read"];
  function rows(s, i, c) {
    const [head, ...bs] = blocks(s, i, c);
    if (!c.v || !TWO.includes(s.k)) return [head, ...bs];
    const top = s.k === "read" && s.read ? [bs.shift()] : [], out = [];
    for (let k = 0; k < bs.length; k += 2) out.push(`<div class="two">${bs[k]}${bs[k + 1] || ""}</div>`);
    return [head, ...top, ...out];
  }
  const headHTML = (d, m, pp, name) => `<header class="xp-h"><p class="xp-t">${line(`${m.title}${m.exam ? "　" + m.exam : ""}`, { zy: 0 })}<b>${line(`模擬考第${num(pp.n)}回${pp.size === "short" ? "（半張）" : ""}`, { zy: 0 })}</b></p><p class="xp-r">${line(`範圍：${m.range}`, { zy: 0 })}</p><div class="xp-w"><p class="xp-n"><span class="bk">${K.run("姓名", { zy: 0 })}</span><u class="xp-name">${name ? line(name, { zy: 0 }) : ""}</u></p><div class="xp-s"><span class="bk">${K.run("分數", { zy: 0 })}</span><div class="xp-score"></div></div></div></header>`;
  const vertical = (m) => m.subject === "chi";

  // 把回答畫在考卷上。x：題目；a：回答；mode："mine" 自己寫的 | "key" 解答
  function fill(paper, x, a, mode = "mine") {
    const key = mode === "key", one = (q) => paper.querySelector(q), id = CSS.escape(x.id);
    if (x.k === "hz") { const b = one(`.xb[data-id="${id}"]`); if (b) b.innerHTML = key ? `<b class="zi">${esc(x.c)}</b>` : a && a.ink && a.ink.length ? P.inkSVG(a.ink) : ""; }
    else if (x.k === "zy") { const b = one(`.xz[data-id="${id}"]`); if (b) b.innerHTML = K.zyBox(key ? x.z : a || ""); }
    else if (x.k === "rad") { const v = key ? { r: x.r, b: x.b } : a || {}, h = one(`[data-x="${id}"]`); h.querySelectorAll(".xo").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v.r))); h.querySelector(".xn").innerHTML = v.b ? `<em>${esc(String(v.b))}</em>` : ""; }
    else if (x.k === "pick") { const v = key ? x.opts[0] : a, h = one(`[data-x="${id}"]`), bs = [...h.querySelectorAll(".xo")]; bs.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v))); const i = bs.findIndex((b) => b.dataset.v === v); h.querySelector(".xa em").textContent = i < 0 ? "" : CIR[i]; }
    else if (x.k === "order") { const v = key ? x.parts : a || [], h = one(`[data-x="${id}"]`), used = []; h.querySelectorAll(".xk").forEach((b) => { let i = v.findIndex((t, j) => t === b.dataset.v && !used.includes(j)); if (i >= 0) used.push(i); b.querySelector("em").textContent = i < 0 ? "" : String(i + 1); b.classList.toggle("is-set", i >= 0); }); }
    else if (x.k === "mark") { const v = key ? x.a : a || []; one(`[data-x="${id}"]`).querySelectorAll(".xq").forEach((b, i) => (b.innerHTML = v[i] ? `<b class="zi">${esc(v[i])}</b>` : "")); }
    else if (x.k === "num") { const v = key ? x.a : a || []; one(`[data-x="${id}"]`).querySelectorAll(".xu").forEach((b, i) => (b.innerHTML = v[i] ? `<em>${esc(v[i])}</em>` : "")); }
    else if (x.k === "pair") { const h = one(`[data-x="${id}"]`); h._v = key ? Object.fromEntries(x.pairs) : a || {}; wires(h, x, key ? "is-key" : ""); }
    else if (x.k === "make") { const b = one(`.xm[data-id="${id}"]`); b.innerHTML = key ? `<span class="xm-t">${line(`例：${x.e[0]}`)}</span>` : a && a.ink && a.ink.length ? `<svg class="bink is-line" viewBox="0 0 ${paper.closest(".is-h") ? "1200 900" : "1000 1200"}" aria-hidden="true">${a.ink.map((s) => `<path d="${P.pathOf(s)}"/>`).join("")}</svg>` : a && a.t ? `<span class="xm-t">${line(a.t, { zy: 0 })}</span>` : ""; }
  }
  // 連連看的線
  function wires(h, x, cls = "", wrong = null) {
    const svg = h.querySelector(".xl-s"), r = svg.getBoundingClientRect(), v = h._v || {};
    if (!r.width) return;
    svg.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
    const dot = (b) => { const c = b.querySelector(":scope > i").getBoundingClientRect(); return [c.left + c.width / 2 - r.left, c.top + c.height / 2 - r.top]; };
    const a = new Map([...h.querySelectorAll("[data-l]")].map((b) => [b.dataset.l, b])), z = new Map([...h.querySelectorAll("[data-r]")].map((b) => [b.dataset.r, b]));
    const path = (l, t, c) => { if (!a.has(l) || !z.has(t)) return ""; const [x0, y0] = dot(a.get(l)), [x1, y1] = dot(z.get(t)); return `<path class="${c}" pathLength="1" d="M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}"/>`; };
    svg.innerHTML = x.pairs.map(([l, t]) => (v[l] ? path(l, v[l], wrong && v[l] !== t ? "is-bad" : cls) : "") + (wrong && v[l] !== t ? path(l, t, "is-fix") : "")).join("");
  }
  const itemsOf = (pp) => pp.sections.flatMap((s) => s.items.map((x) => ({ s, x })));
  const blankOf = (x, a) => (x.k === "hz" ? !(a && a.ink && a.ink.length) : x.k === "rad" ? !(a && a.r && a.b) : x.k === "mark" || x.k === "num" ? !(a && x.a.every((_, i) => a[i])) : x.k === "pair" ? !(a && Object.keys(a).length === x.pairs.length) : x.k === "order" ? !(a && a.length === x.parts.length) : x.k === "make" ? !(a && (a.t || (a.ink && a.ink.length))) : a === undefined || a === null || a === "" || (typeof a === "object" && !Object.keys(a).length));

  // ---------- 選一張考卷 ----------
  function desk(main, d, m, pack) {
    const e = B.of(d.state(), d.sid, m.id).e, count = (z) => e.filter((x) => x[2] === z).reduce((a, x) => Math.max(a, x[1]), 0) + 1, dr = draftOf(d.sid, m.id), v = vertical(m);
    const list = (z) => M.paper(pack, count(z === "short" ? 1 : 0), z);
    // 題目不多的教材：下一回有一大半一樣，就不說會換題目
    const ids = (n) => M.paper(pack, n, "short").sections.flatMap((s) => s.items.map((x) => x.id)), one = new Set(ids(1)), two = ids(2), few = two.filter((x) => one.has(x)).length > two.length / 2;
    const card = (z) => { const pp = list(z); return `<li><a class="xd-p is-${z}${v ? " is-v" : ""}" href="#bag/${m.id}/exam/${z}/${pp.n}"><span class="xd-sheet" aria-hidden="true">${pp.sections.map((s) => `<i class="s-${s.k}" style="--w:${Math.max(2, s.items.length)}"></i>`).join("")}</span><b>${SIZE[z]}</b><span>第${num(pp.n)}回</span><small>${pp.sections.reduce((a, s) => a + s.items.length, 0)} 題，大約 ${pp.min} 分鐘</small></a><a class="xd-pr" href="#bag/${m.id}/print/${z}/${pp.n}">${icon("print")}印出來寫</a></li>`; };
    main.innerHTML = `<section class="bg bg-les is-exam" style="--tone:${esc(m.tone)}"><header class="lh"><a class="lh-back" href="#bag/${m.id}">${icon("prev")}<span>聯絡簿</span></a><h1 class="lh-t" tabindex="-1">模擬考</h1></header><div class="lb"><div class="xd-desk">${dr ? `<p class="xd-draft">第${num(dr.n)}回（${SIZE[dr.size]}）寫到一半，寫了 ${Object.keys(dr.ans).length} 題<a class="button" href="#bag/${m.id}/exam/${dr.size}/${dr.n}">接著寫</a></p>` : ""}<ul class="xd-two">${card("full")}${card("short")}</ul><p class="xd-tip">${few ? "" : "每一回會換題目。"}寫的時候不會說對不對，交卷以後才用紅筆改</p>${e.length ? `<section class="xd-old"><h2>寫過的考卷</h2><ul>${e.slice().reverse().map((x) => `<li><span class="xd-s">${L.BagQuiz.score(x[3], "is-still")}</span><span><b>第${num(x[1])}回${x[2] ? "（半張）" : ""}</b><small>${esc(when(x[0]))}，寫了 ${x[4]} 分鐘${x[5] ? "，訂正好了" : ""}</small></span><button type="button" class="bt-s" data-at="${esc(x[0])}" hidden>${icon("eye")}<span>看考卷</span></button></li>`).join("")}</ul></section>` : ""}</div></div></section>`;
    // 這台裝置留著的考卷才看得到
    main.querySelectorAll("[data-at]").forEach((b) => S.paper(d.sid, m.id, b.dataset.at).then((r) => { if (!r) return; b.hidden = false; b.onclick = () => L.BagUI.swap(() => exam(main, d, m, pack, r.size, r.n, r)); }));
  }
  const when = (iso) => { const t = new Date(iso); return `${t.getMonth() + 1} 月 ${t.getDate()} 日`; };

  // ---------- 考試 ----------
  // old：改好的考卷（只看）
  function exam(main, d, m, pack, size, n0, old) {
    const n = n0 || B.of(d.state(), d.sid, m.id).e.filter((x) => x[2] === (size === "short" ? 1 : 0)).reduce((a, x) => Math.max(a, x[1]), 0) + 1;
    const pp = M.paper(pack, n, size), v = vertical(m), c = { v, seed: `paper/${n}` }, all = itemsOf(pp), dr = old ? null : draftOf(d.sid, m.id);
    const ans = old ? old.ans : dr && dr.n === n && dr.size === size ? dr.ans : {};
    let ms = old ? 0 : dr && dr.ans === ans ? dr.ms : 0, tick = performance.now(), live = true, sel = null, res = old ? old.res : null, at = old ? old.at : "";
    const pool = [...new Set(pack.lessons.flatMap((l) => l.chars.map((x) => x[0])))];
    L.Write.load([...new Set(all.filter(({ x }) => x.k === "hz").flatMap(({ x }) => [x.c, ...x.like]))]).catch(() => {});
    main.innerHTML = `<section class="bg bg-exam${v ? " is-v" : " is-h"}" style="--tone:${esc(m.tone)}"><header class="xh"><button type="button" class="lh-back xh-back">${icon("prev")}<span>${old ? "考卷" : "先存著"}</span></button><h1 tabindex="-1">模擬考第${num(n)}回</h1><p class="xh-n" role="status"></p><p class="xh-t" aria-label="寫了多久"></p><button type="button" class="button xh-ok">交卷</button></header><div class="xr-w"><div class="xr" tabindex="0" role="group" aria-label="考卷${v ? "，從右邊寫到左邊" : ""}"><div class="xp">${headHTML(d, m, pp, d.name)}${pp.sections.map((s, i) => `<section class="xs is-${s.k}">${blocks(s, i, c).join("")}</section>`).join("")}<p class="xp-end">${line("寫完了，從第一題再檢查一次", { zy: 0 })}</p></div></div></div><aside class="xd" aria-label="寫的地方" hidden></aside></section>`;
    const $ = (q) => main.querySelector(q), paper = $(".xp"), roll = $(".xr"), dock = $(".xd"), root = $(".bg-exam");
    const get = (id) => all.find(({ x }) => x.id === id).x;
    const asks = new Map(); // 分類、找錯字、選填：直接用一題一題做的那個樣子（js/bag/ask.js）
    all.forEach(({ x }) => { if (!R[x.k] && x.k !== "hz") { const h = paper.querySelector(`[data-x="${CSS.escape(x.id)}"] .xw`), w = L.BagAsk.mount(h, x, { seed: c.seed, exam: true, bare: true, on: () => put(x.id, w.get()) }); if (ans[x.id]) w.set(ans[x.id]); if (old) w.lock(); asks.set(x.id, w); } else if (ans[x.id] !== undefined) fill(paper, x, ans[x.id]); });
    const ro = g.ResizeObserver ? new ResizeObserver(() => all.forEach(({ x }) => x.k === "pair" && wires(paper.querySelector(`[data-x="${CSS.escape(x.id)}"]`), x, "", res))) : null;
    if (ro) ro.observe(paper);
    S.figs(paper).catch(() => {});

    // ---------- 存著 ----------
    let saving = 0;
    const save = () => { clearTimeout(saving); saving = 0; if (old || res) return; try { localStorage.setItem(draftKey(d.sid, m.id), JSON.stringify({ n, size, ms: Math.round(ms), ans })); } catch (_) { /* 放不下就只留在畫面上 */ } };
    const count = () => { const k = all.filter(({ x }) => !blankOf(x, ans[x.id])).length; $(".xh-n").textContent = old || res ? "" : `寫了 ${k} ／ ${all.length} 題`; return k; };
    function put(id, a) { ans[id] = a; const x = get(id); if (R[x.k] || x.k === "hz") fill(paper, x, a); count(); if (!saving) saving = setTimeout(save, 700); }
    const clock = () => { const t = performance.now(); if (!document.hidden) ms += Math.min(t - tick, 2000); tick = t; const el2 = $(".xh-t"); if (el2 && !res) el2.textContent = `${Math.floor(ms / 60000)} 分`; };
    const timer = old ? 0 : setInterval(clock, 1000);

    // ---------- 要寫的格子，一格接一格 ----------
    const stops = [...paper.querySelectorAll(".xb, .xz, .xn, .xq, .xu, .xm")];
    // 捲到看得見。直的考卷捲左右、橫的捲上下（scrollIntoView 遇到直的，每一家瀏覽器做的不一樣，自己算）
    const see = (b) => {
      const r = b.getBoundingClientRect(), x = roll.getBoundingClientRect(), how = K.still() ? "auto" : "smooth";
      if (v && (r.left < x.left + 60 || r.right > x.right - 30)) roll.scrollBy({ left: (r.left + r.right - x.left - x.right) / 2, behavior: how });
      if (!v && (r.top < x.top + 24 || r.bottom > x.bottom - 24)) roll.scrollBy({ top: (r.top + r.bottom - x.top - x.bottom) / 2, behavior: how });
    };
    const empty = (b) => { const x = get(b.dataset.id), a = ans[x.id]; return x.k === "mark" || x.k === "num" ? !(a && a[Number(b.dataset.i)]) : x.k === "rad" ? !(a && a.b) : blankOf(x, a); };
    function next() { const i = stops.indexOf(sel), after = [...stops.slice(i + 1), ...stops.slice(0, i)], b = after.find(empty); if (b) select(b); else shut(); }
    function shut() { if (sel) sel.classList.remove("is-on"); sel = null; dock.hidden = true; dock.innerHTML = ""; root.classList.remove("has-dock"); }
    function select(b) {
      if (res) return;
      if (sel) sel.classList.remove("is-on");
      sel = b;
      b.classList.add("is-on");
      const x = get(b.dataset.id), k = x.k;
      root.classList.add("has-dock");
      dock.hidden = false;
      dock.dataset.k = k;
      dock.innerHTML = `<div class="xd-in"></div><div class="xd-t"></div>`;
      const host = dock.firstElementChild, tools = dock.lastElementChild;
      const tool = (t, ic, f, cls = "") => { const q = el(`<button type="button" class="bt-s ${cls}">${icon(ic)}<span>${t}</span></button>`); q.onclick = f; tools.append(q); return q; };
      if (k === "hz") { const w = P.write(host, { label: "寫國字的格子", on: (s) => put(x.id, { ink: roundInk(s) }) }); w.set(ans[x.id] && ans[x.id].ink); tool("少一筆", "undo", () => w.undo()); tool("擦掉", "wipe", () => w.clear()); }
      else if (k === "zy") P.zhuyin(host, { value: ans[x.id] || "", on: (z) => put(x.id, z) });
      else if (k === "rad") P.number(host, { value: (ans[x.id] || {}).b || "", on: (z) => put(x.id, { ...(ans[x.id] || {}), b: z }), done: next });
      else if (k === "mark") P.marks(host, { on: (z) => { const a = (ans[x.id] || x.a.map(() => "")).slice(); a[Number(b.dataset.i)] = z; put(x.id, a); setTimeout(() => sel === b && next(), 180); } });
      else if (k === "num") { const i = Number(b.dataset.i); P.number(host, { ...P.keysFor(x.a), value: (ans[x.id] || [])[i] || "", on: (z) => { const a = (ans[x.id] || x.a.map(() => "")).slice(); a[i] = z; put(x.id, a); }, done: next }); }
      else if (k === "make") makeDock(host, x, tool);
      tool("下一格", "next", next, "is-main");
      tool("收起來", "drop", shut);
      requestAnimationFrame(() => see(b));
    }
    // 造句：用手寫、用打字、用說的
    function makeDock(host, x, tool) {
      const a = ans[x.id] || {}, W = sentence(host, v, a.ink, (ink) => put(x.id, { ...(ans[x.id] || {}), ink, t: "" }));
      const box = el(`<div class="xt-w" hidden><textarea class="ruled" rows="3" maxlength="200" aria-label="打字寫句子" placeholder="在這裡打字"></textarea></div>`), T = box.firstElementChild;
      host.append(box);
      T.value = a.t || "";
      T.oninput = () => put(x.id, { t: T.value.trim(), ink: [] });
      const show = (t) => { box.hidden = !t; W.el.hidden = t; if (t) T.focus(); };
      if (a.t) show(true);
      tool("少一筆", "undo", () => W.undo());
      tool("擦掉", "wipe", () => { W.clear(); T.value = ""; put(x.id, { t: "", ink: [] }); });
      // 打字的格子上面有「用說的」（js/dictate.js）
      const k = tool(a.t ? "手寫" : "打字", "list", () => { const t = box.hidden; show(t); k.lastElementChild.textContent = t ? "手寫" : "打字"; });
    }
    // 改好以後點寫錯的國字：電腦可能看錯，請大人看
    async function again(b) {
      const x = get(b.dataset.id);
      if (!(await L.BagAsk.second(x, (ans[x.id] || {}).ink || [], res[x.id].h)) || !live) return;
      res[x.id] = { s: 1, p: 1 };
      const n2 = sum();
      d.mutate((s) => { B.pardon(s, d.sid, L.BagHome.m0(m), x.id); B.fixExam(s, d.sid, m.id, at, { score: n2 }); });
      S.savePaper({ sid: d.sid, pid: m.id, at, n, size, ans, res, score: n2 }).catch(() => {});
      b.classList.remove("is-no");
      b.querySelectorAll(".red, .xf").forEach((q) => q.remove());
      markOne(null, x);
      $(".xp-score").innerHTML = L.BagQuiz.score(n2, "is-still");
      result(false);
    }
    paper.addEventListener("click", (e) => {
      if (res) { const b = e.target.closest(".xb.is-no"); if (b && dock.dataset.k === "result" && !blankOf(get(b.dataset.id), ans[b.dataset.id])) again(b); return; }
      const b = e.target.closest('[role="button"], button');
      if (!b || !paper.contains(b)) return shut();
      if (b.matches(".xb, .xz, .xn, .xq, .xu, .xm")) { K.sfx("tap"); return select(b); }
      if (b.matches(".xo")) { const x = get(b.dataset.id); K.sfx("pencil"); put(x.id, x.k === "rad" ? { ...(ans[x.id] || {}), r: b.dataset.v } : ans[x.id] === b.dataset.v ? "" : b.dataset.v); if (x.k === "rad" && !(ans[x.id] || {}).b) select(b.closest(".xi").querySelector(".xn")); else shut(); return; }
      if (b.matches(".xk")) {
        // 排句子：照順序點，寫上 1、2、3；再點一次擦掉
        const x = get(b.dataset.id), h = b.closest(".xi"), row = h._o || (h._o = (ans[x.id] || []).map((t) => [...h.querySelectorAll(".xk")].find((q) => q.dataset.v === t))), i = row.indexOf(b);
        if (i >= 0) row.splice(i, 1); else row.push(b);
        K.sfx("pencil");
        shut();
        return put(x.id, row.map((q) => q.dataset.v));
      }
      if (b.matches(".xl-b")) {
        const h = b.closest(".xi"), x = get(h.dataset.x), a = { ...(ans[x.id] || {}) };
        shut();
        const was = h.querySelector(".xl-b.is-on");
        if (was === b) return b.classList.remove("is-on");
        if (!was || was.dataset.l !== undefined === (b.dataset.l !== undefined)) { if (was) was.classList.remove("is-on"); b.classList.add("is-on"); K.sfx("tap"); return; }
        was.classList.remove("is-on");
        const l = was.dataset.l !== undefined ? was.dataset.l : b.dataset.l, r = was.dataset.r !== undefined ? was.dataset.r : b.dataset.r;
        for (const q of Object.keys(a)) if (a[q] === r) delete a[q];
        a[l] = r;
        K.sfx("pencil");
        put(x.id, a);
      }
    });
    if (v) roll.addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { roll.scrollLeft -= e.deltaY; e.preventDefault(); } }, { passive: false });

    // ---------- 交卷 ----------
    $(".xh-ok").onclick = () => {
      const left = all.length - count(), x = L.BagHome.dialog(`<form method="dialog"><h2>${left ? `還有 ${left} 題沒寫` : "要交卷了嗎？"}</h2><p>${left ? "沒寫的那幾題沒有分數。先回去看看會不會寫" : "交卷以後就不能改了。從第一題再檢查一次更好"}</p><div class="actions"><button type="submit" class="button${left ? " secondary" : ""}" value="ok">交卷</button><button type="submit" class="button${left ? "" : " secondary"}" value="">回去寫</button></div></form>`);
      x.addEventListener("close", () => { if (x.returnValue === "ok") hand(); else if (left) { const b = all.find(({ x: y }) => blankOf(y, ans[y.id])).x, h = paper.querySelector(`[data-id="${CSS.escape(b.id)}"], [data-x="${CSS.escape(b.id)}"]`); if (h) see(h); } });
    };
    async function hand() {
      clock();
      shut();
      clearInterval(timer);
      root.classList.add("is-marking");
      $(".xh-ok").disabled = true;
      const got = {};
      for (const { x } of all) got[x.id] = await L.BagAsk.judge(x, x.k === "make" ? { ...(ans[x.id] || {}), on: [] } : ans[x.id], []).then((r) => ({ s: r.score, h: r.hand ? { why: r.hand.why, as: r.hand.as } : undefined }));
      if (!live) return;
      res = got;
      const total = sum(), min = Math.max(1, Math.round(ms / 60000)), sh = L.BagHome.m0(m);
      at = d.mutate((s) => { for (const { x } of all) if (x.k !== "make") B.answer(s, d.sid, sh, x.id, got[x.id].s > 0.999); return B.exam(s, d.sid, sh, { n, size: size === "short" ? 1 : 0, score: total, min }); });
      dropDraft(d.sid, m.id);
      S.savePaper({ sid: d.sid, pid: m.id, at, n, size, ans, res, score: total }).catch(() => {});
      if (d.stamp) d.stamp();
      await red(true);
      if (live) result(true);
    }
    const sum = () => Math.round(pp.sections.reduce((a, s) => a + s.items.reduce((b, x) => b + M.worth(s, x) * res[x.id].s, 0), 0));

    // ---------- 紅筆 ----------
    // 一題一題改：對的打勾，錯的打叉、把對的寫在旁邊。slow：考卷自己往左邊走，一筆一筆畫
    function markOne(s, x) {
      const r = res[x.id], ok = r.s > 0.999, id = CSS.escape(x.id), add = (h, html, pos = "beforeend") => h.insertAdjacentHTML(pos, html);
      if (x.k === "hz" || x.k === "zy") { const b = paper.querySelector(`:is(.xb, .xz)[data-id="${id}"]`); b.classList.add(ok ? "is-ok" : "is-no"); add(b, ok ? K.red("o") : K.red("x") + `<span class="xf">${x.k === "hz" ? char(x.c) : K.zyBox(x.z)}</span>`); return b; }
      const h = paper.querySelector(`[data-x="${id}"]`);
      h.classList.add(ok ? "is-ok" : "is-no");
      add(h, K.red(ok ? "v" : r.s > 0 ? "half" : "x", "xi-m"));
      if (asks.has(x.id)) { const w = asks.get(x.id); w.lock(); w.show(); }
      if (x.k === "pick" && !ok) { const b = [...h.querySelectorAll(".xo")].find((q) => q.dataset.v === x.opts[0]); b.classList.add("is-key"); add(b, K.red("o")); }
      if (x.k === "rad" && !ok) { const b = [...h.querySelectorAll(".xo")].find((q) => q.dataset.v === x.r); if ((ans[x.id] || {}).r !== x.r) add(b, K.red("o")); if (Number((ans[x.id] || {}).b) !== x.b) add(h.querySelector(".xn"), `<span class="xf">${x.b}</span>`); }
      if (x.k === "mark") h.querySelectorAll(".xq").forEach((b, i) => { if (!M.okMark(x, i, (ans[x.id] || [])[i])) add(b, `<span class="xf">${char(x.a[i])}</span>`); });
      if (x.k === "num") { const hit = M.okNum(x, ans[x.id]); h.querySelectorAll(".xu").forEach((b, i) => { if (!hit[i]) add(b, `<span class="xf">${esc(x.a[i])}</span>`); }); }
      if (x.k === "order" && !ok) { const used = []; h.querySelectorAll(".xk").forEach((b) => { const i = x.parts.findIndex((t, j) => t === b.dataset.v && !used.includes(j)); used.push(i); add(b, `<span class="xf">${i + 1}</span>`); }); }
      if (x.k === "pair") wires(h, x, "", res);
      if (x.k === "make") { h.classList.remove("is-no"); h.querySelector(".xi-m").remove(); parentCheck(h, s, x); }
      return h;
    }
    // 造句：請家長看，做到的打勾，分數跟著加
    function parentCheck(h, s, x) {
      const box = el(`<div class="xpk"><p>請家長看，做到的打勾（一共 ${s.each} 分）</p>${x.keys.map((k, i) => `<label><input type="checkbox" data-i="${i}"><span>${esc(k)}</span></label>`).join("")}<p class="xpk-e">可以這樣說：${esc(x.e[0])}</p></div>`), on = (ans[x.id] || {}).on || [];
      h.append(box);
      box.querySelectorAll("input").forEach((q) => { q.checked = on.includes(Number(q.dataset.i)); });
      box.addEventListener("change", () => { const a = { ...(ans[x.id] || {}), on: [...box.querySelectorAll("input")].filter((q) => q.checked).map((q) => Number(q.dataset.i)) }; ans[x.id] = a; res[x.id] = { s: M.grade(x, a) }; const n2 = sum(); d.mutate((st) => B.fixExam(st, d.sid, m.id, at, { score: n2 })); S.savePaper({ sid: d.sid, pid: m.id, at, n, size, ans, res, score: n2 }).catch(() => {}); $(".xp-score").innerHTML = L.BagQuiz.score(n2, "is-still"); const big = $(".xo-s"); if (big) big.innerHTML = L.BagQuiz.score(n2, "is-still"); K.sfx("tap"); });
    }
    async function red(slow) {
      root.classList.add("is-red");
      stops.forEach((b) => (b.tabIndex = -1));
      const quick = !slow || K.still();
      let skip = false, to = null, gliding = true;
      const f = () => (skip = true); // 點一下考卷：不等了，直接改完
      // 紅筆改到哪裡，考卷就慢慢滑到哪裡（一直滑，不是一段一段跳）
      const glide = () => { if (!gliding || !live) return; if (to !== null) { const k = v ? "scrollLeft" : "scrollTop", d2 = to - roll[k]; if (Math.abs(d2) > 1) roll[k] += Math.sign(d2) * Math.max(1, Math.abs(d2) * 0.12); } requestAnimationFrame(glide); };
      if (!quick) { roll.addEventListener("pointerdown", f, { once: true }); roll.scrollTo({ left: 0, top: 0 }); await K.wait(450); glide(); }
      for (const [i, { s, x }] of all.entries()) {
        if (!live) return;
        const h = markOne(s, x);
        if (quick || skip) continue;
        const r = h.getBoundingClientRect(), b = roll.getBoundingClientRect(), off = v ? (r.left + r.right) / 2 - (b.left + b.width * 0.42) : (r.top + r.bottom) / 2 - (b.top + b.height * 0.55);
        if (v ? off < 0 : off > 0) to = (v ? roll.scrollLeft : roll.scrollTop) + off;
        if (L.Sfx && i % 2 === 0) L.Sfx.play("pencil");
        await K.wait(x.k === "hz" || x.k === "zy" ? 70 : 150);
      }
      if (!quick) { to = 0; if (skip) roll.scrollTo({ left: 0, top: 0 }); await K.wait(skip ? 60 : 900); }
      gliding = false;
      if (!quick) roll.scrollTo({ left: 0, top: 0, behavior: "smooth" }); // 慢的裝置還沒滑到開頭：分數寫在那裡
      $(".xp-score").innerHTML = L.BagQuiz.score(sum(), quick ? "is-still" : "");
      if (!quick) await K.wait(900);
    }
    // 平板橫放：分數在旁邊；直放、手機：在下面，先收起來，考卷才看得到
    const wide = () => Boolean(g.matchMedia && g.matchMedia("(min-width: 1024px) and (min-aspect-ratio: 11/10)").matches);
    // ---------- 分數、訂正 ----------
    function result(fresh) {
      const total = sum(), miss = all.filter(({ x }) => x.k !== "make" && res[x.id].s < 0.999).map(({ x }) => x), make = all.some(({ x }) => x.k === "make");
      $(".xh-ok").hidden = true;
      $(".xh-t").textContent = $(".xh-n").textContent = "";
      $(".xh-back span").textContent = "模擬考";
      const bar = (s) => { const got = Math.round(s.items.reduce((a, x) => a + M.worth(s, x) * res[x.id].s, 0) * 10) / 10, max = s.items.reduce((a, x) => a + M.worth(s, x), 0); return `<li><span>${esc(s.t)}</span><i style="--p:${got / max}"></i><b>${got}<small>／${max}</small></b></li>`; };
      dock.hidden = false;
      dock.dataset.k = "result";
      root.classList.add("has-dock");
      dock.innerHTML = `<div class="xo-r"><div class="xo-s">${L.BagQuiz.score(total, fresh ? "" : "is-still")}</div><details class="xo-d"${wide() ? " open" : ""}><summary>每一大題幾分</summary><ul class="xo-b">${pp.sections.map(bar).join("")}</ul></details>${make ? `<p class="xo-m">造句還沒有算分。請家長看過、打勾，分數會加上去</p>` : ""}${miss.some((x) => x.k === "hz" && !blankOf(x, ans[x.id])) ? `<p class="xo-m is-soft">國字寫對了卻打叉？點那一格，請大人看</p>` : ""}<div class="actions">${miss.length ? `<button type="button" class="button xo-fix">訂正 ${miss.length} 題</button>` : `<p class="xo-all">全部都對</p>`}<a class="button secondary" href="#bag/${m.id}/print/${size}/${n}">印考卷</a><a class="button secondary" href="#bag/${m.id}">聯絡簿</a></div></div>`;
      const b = dock.querySelector(".xo-fix");
      if (b) b.onclick = () => fix(miss);
      if (fresh) { if (L.Sfx) L.Sfx.play(total >= 80 ? "cheer" : "done"); if (total >= 90 && d.cheer) d.cheer(); $(".xh h1").focus({ preventScroll: true }); }
    }
    function fix(miss) {
      main.innerHTML = `<section class="bg bg-les is-fix" style="--tone:${esc(m.tone)}"><div class="lb"></div></section>`;
      const again = () => L.BagUI.swap(() => exam(main, d, m, pack, size, n, { sid: d.sid, pid: m.id, at, n, size, ans, res }));
      const tool = L.BagQuiz.run(main.querySelector(".lb"), d, m, pack, null, { items: miss, kind: "redo", title: `第${num(n)}回訂正`, back: again, onEnd: () => d.mutate((s) => B.fixExam(s, d.sid, m.id, at, { done: true })), acts: (acts) => { tool.act(acts, "回聯絡簿", `#bag/${m.id}`); tool.act(acts, "看考卷", again, true); } });
    }

    // 改好的考卷是在「模擬考」那一頁直接打開的（網址沒有變），返回要自己畫
    $(".xh-back").onclick = () => { save(); if (L.Router && L.Router.current() === `bag/${m.id}/exam`) L.BagUI.swap(() => desk(main, d, m, pack)); else d.go(`bag/${m.id}/exam`); };
    count();
    if (!old) clock();
    if (old) red(false).then(() => live && result(false));
    const hide = () => document.hidden && save();
    document.addEventListener("visibilitychange", hide);
    g.addEventListener("pagehide", save);
    return () => { live = false; clearInterval(timer); if (saving || (!old && !res && Object.keys(ans).length)) save(); if (ro) ro.disconnect(); document.removeEventListener("visibilitychange", hide); g.removeEventListener("pagehide", save); };
  }
  // 造句的大格子：可以寫一整句
  function sentence(host, v, ink, on) {
    const [VW, VH] = v ? [1000, 1200] : [1200, 900], box = el(`<div class="wp is-wide${v ? " is-tall" : ""}"><svg class="wp-in" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="寫句子的地方${v ? "，從右邊寫到左邊" : ""}"><path class="wp-grid" d="${v ? "M250 0V1200M500 0V1200M750 0V1200" : "M0 225H1200M0 450H1200M0 675H1200"}"/><g class="wp-ink"></g><path class="wp-now"/></svg></div>`), svg = box.firstElementChild, G = box.querySelector(".wp-ink"), now = box.querySelector(".wp-now");
    host.append(box);
    let list = (ink || []).slice(), pid = null, pts = [], pen = false;
    const at = (e) => { const r = svg.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) / r.width) * VW), Math.round(((e.clientY - r.top) / r.height) * VH)]; };
    const paint = () => (G.innerHTML = list.map((p) => `<path d="${P.pathOf(p)}"/>`).join(""));
    svg.onpointerdown = (e) => { if (e.button > 0) return; if (e.pointerType === "pen") pen = true; if (pid !== null || (pen && e.pointerType === "touch")) return; e.preventDefault(); pid = e.pointerId; try { svg.setPointerCapture(pid); } catch (_) {} pts = [at(e)]; };
    svg.onpointermove = (e) => { if (e.pointerId !== pid) return; const p = at(e), q = pts[pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 5) pts.push(p); now.setAttribute("d", P.pathOf(pts)); };
    svg.onpointerup = svg.onpointercancel = (e) => { if (e.pointerId !== pid) return; pid = null; now.setAttribute("d", ""); if (e.type === "pointercancel") return; list.push(pts); paint(); on(list); };
    svg.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
    paint();
    return { el: box, undo() { list.pop(); paint(); on(list); }, clear() { list = []; paint(); } };
  }

  // ---------- 印出來 ----------
  // 一張一張 A4 橫的（國語）或直的（其他科目）。一塊一塊放進去，放不下就換一張
  function print(main, d, m, pack, size, n) {
    const v = vertical(m), c = { v, seed: `paper/${n}` }, pp = M.paper(pack, n, size);
    main.innerHTML = `<section class="bg bg-print${v ? " is-v" : " is-h"}" style="--tone:${esc(m.tone)}"><header class="lh"><a class="lh-back" href="#bag/${m.id}/exam">${icon("prev")}<span>模擬考</span></a><h1 class="lh-t" tabindex="-1">第${num(n)}回（${SIZE[size]}）</h1><div class="pr-tabs" role="group" aria-label="要印哪一份"><button type="button" data-k="q" aria-pressed="true">考卷</button><button type="button" data-k="key" aria-pressed="false">解答</button></div><button type="button" class="button pr-go">${icon("print")}印出來</button></header><p class="pr-tip"></p><div class="pr-pages"></div></section>`;
    const pages = main.querySelector(".pr-pages"), tip = main.querySelector(".pr-tip");
    let mode = "q";
    function lay() {
      pages.innerHTML = "";
      let sheet = null, body = null;
      const fresh = () => { sheet = el(`<div class="psheet${v ? " is-v" : " is-h"}"><div class="xp"></div><footer></footer></div>`); pages.append(sheet); body = sheet.firstElementChild; };
      const over = () => { const z = body.lastElementChild.getBoundingClientRect(), b = body.getBoundingClientRect(); return v ? z.left < b.left - 1 : z.bottom > b.bottom + 1; };
      fresh();
      body.insertAdjacentHTML("beforeend", headHTML(d, m, pp, ""));
      pp.sections.forEach((s, i) => {
        const bs = rows(s, i, c);
        let k = 0;
        while (k < bs.length) {
          // 標題和第一題要在同一張
          const chunk = k === 0 ? bs.slice(0, 2) : [bs[k]], nodes = chunk.map((h) => el(h));
          nodes.forEach((q) => body.append(q));
          if (over() && body.childElementCount > nodes.length) { nodes.forEach((q) => q.remove()); fresh(); nodes.forEach((q) => body.append(q)); }
          k += chunk.length;
        }
      });
      const paperEl = pages;
      S.figs(pages).catch(() => {});
      itemsOf(pp).forEach(({ x }) => { if (!R[x.k] && x.k !== "hz") { const w = L.BagAsk.mount(paperEl.querySelector(`[data-x="${CSS.escape(x.id)}"] .xw`), x, { seed: c.seed, exam: true, bare: true }); w.lock(); if (mode === "key") w.show(); } else if (mode === "key") fill(paperEl, x, null, "key"); });
      const all = [...pages.children];
      all.forEach((q, i) => (q.lastElementChild.textContent = `${m.title} 模擬考第 ${n} 回${mode === "key" ? "　解答" : ""}　第 ${i + 1} 張，共 ${all.length} 張`));
      pages.classList.toggle("is-key", mode === "key");
      pages.querySelectorAll('button, [role="button"]').forEach((b) => (b.tabIndex = -1));
      tip.textContent = `${all.length} 張 A4，${v ? "橫的印" : "直的印"}。${mode === "key" ? "紅色的是答案" : "和平板上的是同一張，寫完可以用解答對"}`;
    }
    main.querySelectorAll(".pr-tabs button").forEach((b) => (b.onclick = () => { mode = b.dataset.k; main.querySelectorAll(".pr-tabs button").forEach((q) => q.setAttribute("aria-pressed", String(q === b))); lay(); }));
    const style = el(`<style>@media print{@page{size:A4 ${v ? "landscape" : "portrait"};margin:0}}</style>`);
    document.head.append(style);
    main.querySelector(".pr-go").onclick = () => g.print();
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => main.contains(pages) && lay());
    return () => style.remove();
  }
  L.BagPaper = { desk, exam, print, blocks, fill, draftOf, headText };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/parent-ui.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：家長看的（2027-01-01）。考試重點整理（可以印）、孩子每一課做到哪裡、放教材、拿掉教材
  const K = L.BagKit, B = L.Bag, M = L.BagMake;
  const { esc, el, icon, line, num, char } = K;
  const when = (iso) => { const t = new Date(iso); return `${t.getMonth() + 1} 月 ${t.getDate()} 日`; };

  // ---------- 重點整理 ----------
  function sum(main, d, m, pack) {
    const s = d.state(), e = B.of(s, d.sid, m.id).e, w = L.Write ? L.Write.of(s, d.sid).c : {}, wrong = B.wrong(s, d.sid, m.id, { today: false }), A = M.all(pack);
    const parts = m.lessons.map((l) => ({ l, ps: B.partsOf(s, d.sid, m, l) }));
    // 這包教材沒有的（數學沒有課文、生字）：那一欄不畫
    const cols = [["r", "讀課文"], ["c", "生字會寫"], ["w", "詞語"], ["f", "重點"], ["q", "小考"]].filter(([k]) => parts.some(({ ps }) => ps.some((y) => y.k === k)));
    const sums = [[pack.lessons.length, B.LINGO(m).one.replace(/^個/, " 個")], [pack.lessons.reduce((a, l) => a + l.chars.length, 0), " 個生字"], [pack.lessons.reduce((a, l) => a + l.words.length, 0), " 個詞語"], [A.map.size, " 題"], [pack.pics.filter((p) => p.p).length, " 張課本照片"]].filter(([n]) => n).map(([n, t]) => `${n}${t[0] === " " ? "" : " "}${t}`).join("，");
    const cell = (y) => `<td class="${y ? (y.on ? "is-on" : y.n ? "is-half" : "") : "is-na"}">${!y ? "" : y.k === "c" ? `${y.n}／${y.of}` : y.k === "f" ? `${y.n}／${y.of}` : y.k === "r" ? (y.on ? "讀過" : "還沒") : y.n ? y.n : "還沒"}</td>`;
    main.innerHTML = `<section class="bg bg-les is-sum" style="--tone:${esc(m.tone)}"><header class="lh"><a class="lh-back" href="#bag/${m.id}">${icon("prev")}<span>聯絡簿</span></a><h1 class="lh-t" tabindex="-1"><small>${esc(B.nameOf(m))}</small>家長看的</h1><button type="button" class="button pr-go">${icon("print")}印重點整理</button></header><div class="lb"><div class="su">
      <section class="su-now"><h2>${esc(d.name)}做到哪裡</h2><div class="su-tw"><table class="su-t"><thead><tr><th scope="col">${B.LINGO(m).one.replace(/^個/, "")}</th>${cols.map(([, x]) => `<th scope="col">${x}</th>`).join("")}</tr></thead><tbody>${parts.map(({ l, ps }) => `<tr><th scope="row">${esc(l.n)}<small>${esc(l.t)}</small></th>${cols.map(([k]) => cell(ps.find((y) => y.k === k))).join("")}</tr>`).join("")}</tbody></table></div>
        <p class="su-l">${e.length ? `模擬考寫過 ${e.length} 張：${e.slice(-6).map((x) => `${when(x[0])} ${x[3]} 分${x[2] ? "（半張）" : ""}`).join("、")}` : "還沒寫過模擬考"}。${wrong.length ? `還有 ${wrong.length} 題錯題要練` : "現在沒有錯題"}</p>
        <div class="su-links"><a class="button secondary" href="#bag/${m.id}/print/full/1">${icon("print")}印模擬考和解答</a><a class="button secondary" href="#bag/${m.id}/redo">看錯題</a><button type="button" class="button secondary su-date">${B.of(s, d.sid, m.id).x[0] ? `考試日期 ${esc(B.of(s, d.sid, m.id).x[0])}` : "寫上考試日期"}</button></div></section>
      <section class="su-book"><header class="su-h"><h2>${esc(B.nameOf(m))}重點整理</h2><p>${esc([m.from, m.range].filter(Boolean).join("　"))}</p></header>${pack.lessons.map((l) => lesson(l, w)).join("")}</section>
      <section class="su-src"><h2>這包教材</h2><p>${sums}。第 ${pack.v} 版${pack.made ? `，${esc(pack.made)} 做的` : ""}</p>${pack.note ? `<p>${esc(pack.note)}</p>` : ""}${/^demo-/.test(m.id) ? "" : "<p>課文和照片只存在你們家的裝置和你們家的自動同步，沒有放到網站上</p>"}<p><a href="#bag/add">放新的教材、拿掉這一包</a></p></section></div></div></section>`;
    main.querySelector(".pr-go").onclick = () => g.print();
    main.querySelector(".su-date").onclick = () => L.BagHome.askDate(d, m, () => sum(main, d, m, pack));
  }
  function lesson(l, w) {
    const like = l.chars.filter((c) => c[7].length);
    return `<article class="su-les"><h3><small>${esc(l.n)}</small>${esc(l.t)}${l.form ? `<span>${esc(l.form)}</span>` : ""}</h3>${l.gist ? `<p class="su-gist">${line(l.gist, { zy: 0 })}</p>` : ""}
      ${l.chars.length ? `<h4>生字</h4><ul class="su-chars">${l.chars.map((c) => `<li class="${w[c[0]] && w[c[0]][0] > 0 ? "is-ok" : ""}">${char(c[0], c[1])}<span>${esc(c[2])}部 ${c[4]} 畫</span><span>${esc(c[5].slice(0, 2).join("、"))}</span></li>`).join("")}</ul>` : ""}
      ${like.some((c) => c[8]) ? `<h4>容易寫錯</h4><ul class="su-mind">${l.chars.filter((c) => c[8]).map((c) => `<li>${char(c[0])}<span>${esc(c[8])}</span></li>`).join("")}</ul>` : ""}
      ${l.words.length ? `<h4>詞語</h4><dl class="su-words">${l.words.map((x) => `<div><dt>${line(x[0], { zy: 0 })}</dt><dd>${esc(x[1])}</dd></div>`).join("")}</dl>` : ""}
      ${l.focus.length ? `<h4>重點</h4>${l.focus.map((f) => `<div class="su-focus"><b>${esc(f.t)}</b><ul>${f.say.map((t) => `<li>${esc(t)}</li>`).join("")}${f.mind ? `<li class="is-mind">小心：${esc(f.mind)}</li>` : ""}${f.ex.map((x) => `<li class="is-ex">例：${esc(x.reduce((a, t) => a + (a && !/[，。！？；：、]$/.test(a) ? "　" : "") + t, ""))}</li>`).join("")}</ul></div>`).join("")}` : ""}</article>`;
  }

  // ---------- 放教材、拿掉教材 ----------
  function add(main, d) {
    const list = B.packs(), sync = L.Cloud && L.Cloud.box && L.Cloud.box();
    main.innerHTML = `<section class="bg bg-les is-add"><header class="lh"><a class="lh-back" href="#bag">${icon("prev")}<span>聯絡簿</span></a><h1 class="lh-t" tabindex="-1">放教材</h1></header><div class="lb"><div class="ad">
      <label class="ad-drop"><input type="file" accept=".json,application/json" class="visually-hidden"><span class="ad-bag" aria-hidden="true">${L.BagArt.bag()}</span><b>選教材包的檔案</b><span>檔名像 chi-2a-3-kh.json，也可以拖到這裡</span></label><p class="ad-msg" role="status"></p>
      <section class="ad-how"><h2>教材包怎麼來</h2><ol><li>把課本、習作、考試範圍拍照，放進 Mac 的「學習／教材」資料夾，照年級和科目分好</li><li>請 Claude「把新的教材做成教材包」，做好會放在「教材／教材包」</li><li>在 Mac 上打開 Learning Studio，會自己放進來${sync ? "，再同步到平板" : ""}</li></ol><p>${sync ? "這台已經開了自動同步，放一次，家裡每一台都會有" : "沒有開自動同步的裝置，就在這裡選檔案放進來"}。教材包有課文和課本照片，只給自己家用，不要放到網站或 GitHub 上</p></section>
      ${list.length ? `<section class="ad-list"><h2>這台裝置上的教材</h2><ul>${list.map((m) => `<li style="--tone:${esc(m.tone)}"><span class="ad-spine" aria-hidden="true"></span><span><b>${esc(B.nameOf(m))}</b><small>${esc([m.from, m.range].filter(Boolean).join("，"))}，第 ${m.v} 版</small></span><button type="button" class="bt-s" data-r="${m.id}">${icon("x")}<span>拿掉</span></button></li>`).join("")}</ul></section>` : ""}<section class="ad-list ad-mac" hidden><h2>Mac 的教材資料夾裡還有</h2><ul></ul></section></div></div></section>`;
    // 拿掉過的：在 Mac 上可以從資料夾放回來
    if (/^(?:localhost|127\.0\.0\.1)$/.test(g.location.hostname)) fetch("bag/index.json").then((r) => (r.ok ? r.json() : [])).then((v) => {
      const box = main.querySelector(".ad-mac"), rest = (Array.isArray(v) ? v : []).filter((x) => x && typeof x.id === "string" && !B.packs().some((m) => m.id === x.id));
      if (!box || !rest.length) return;
      box.hidden = false;
      box.querySelector("ul").innerHTML = rest.map((x) => `<li style="--tone:#8a8368"><span class="ad-spine" aria-hidden="true"></span><span><b>${esc(x.t || x.id)}</b><small>第 ${Number(x.v) || 1} 版</small></span><button type="button" class="bt-s" data-b="${esc(x.id)}">${icon("undo")}<span>放回來</span></button></li>`).join("");
      box.querySelectorAll("[data-b]").forEach((b) => (b.onclick = async () => { b.disabled = true; const n = await L.BagStore.fromFolder([{ id: b.dataset.b }], { back: true }); d.notice(n ? "放回來了，做過的紀錄接著算。" : "沒有放進來，再試一次。", !n); add(main, d); }));
    }).catch(() => {});
    const input = main.querySelector("input"), drop = main.querySelector(".ad-drop"), msg = main.querySelector(".ad-msg");
    async function take(file) {
      if (!file) return;
      msg.className = "ad-msg";
      msg.textContent = "正在檢查";
      drop.classList.add("is-busy");
      try {
        const r = await L.BagStore.fromFile(file);
        d.notice(r.same ? `「${B.nameOf(r.pack)}」已經在這裡了。` : `「${B.nameOf(r.pack)}」放好了，${r.pack.lessons.length} 課。`);
        d.go(`bag/${r.pack.id}`);
      } catch (e) { msg.className = "ad-msg is-bad"; msg.textContent = e.message; drop.classList.remove("is-busy"); }
    }
    input.onchange = () => take(input.files[0]);
    for (const e of ["dragover", "dragleave", "drop"]) drop.addEventListener(e, (x) => { x.preventDefault(); drop.classList.toggle("is-over", e === "dragover"); if (e === "drop") take(x.dataTransfer.files[0]); });
    main.querySelectorAll("[data-r]").forEach((b) => (b.onclick = async () => {
      if (!b.dataset.sure) { b.dataset.sure = "1"; b.lastElementChild.textContent = sync ? "再按一次，每一台都拿掉" : "再按一次就拿掉"; return; }
      b.disabled = true;
      try { await L.BagStore.remove(b.dataset.r); d.notice("拿掉了。做過的紀錄還留著，再放回來會接著算。"); add(main, d); } catch (e) { d.notice(e.message, true); b.disabled = false; }
    }));
  }
  L.BagParent = { sum, add, el, num };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag/ui.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材：走到哪一頁（2027-01-01）
  // #bag 聯絡簿；#bag/<教材>；#bag/<教材>/<課>/<r c w f q book>；#bag/<教材>/exam、/exam/<full|short>/<第幾回>、/print/…；/redo 錯題；/sum 家長看的；#bag/add 放教材
  const K = L.BagKit, B = L.Bag;
  const { esc, el, icon, line } = K;
  const NAME = { r: "讀", c: "字", w: "詞", f: "重點", q: "測" };
  let off = null, clock = null, token = 0;

  // ---------- 在這裡多久 ----------
  // 有在動才算：一分半鐘沒有碰螢幕、也沒有在念，就先停
  const start = (d) => { note(); clock = { d, at: performance.now(), last: performance.now(), secs: 0 }; };
  const beat = () => { if (!clock) return; const t = performance.now(), gap = (t - clock.last) / 1000; clock.secs += Math.min(gap, 90); clock.last = t; };
  function note() { if (!clock) return; const { d, secs } = clock; clock.secs = 0; if (secs >= 3) try { d.mutate((s) => B.time(s, d.sid, secs)); } catch (_) { /* 另一個分頁剛寫過，這一段就算了 */ } }
  if (g.document) { for (const e of ["pointerdown", "keydown", "input"]) document.addEventListener(e, beat, { passive: true, capture: true }); document.addEventListener("visibilitychange", () => { if (document.hidden) (beat(), note()); else if (clock) clock.last = performance.now(); }); }

  // 直排的字裡面，按鈕是 span（舊的 Safari 會把 <button> 裡的字變成橫的）：Enter、空白鍵也要能按
  if (g.document) document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches('.bg span[role="button"]')) { e.preventDefault(); e.target.click(); } });

  // ---------- 一課的外框：上面五張索引標籤，做完的用紅筆圈起來 ----------
  const tabs = (d, m, lesson, part) => B.partsOf(d.state(), d.sid, m, m.lessons.find((l) => l.id === lesson.id)).map((y) => `<a class="lh-tab is-${y.k}${y.on ? " is-done" : ""}" href="#bag/${m.id}/${lesson.id}/${y.k}" data-k="${y.k}"${y.k === part ? ' aria-current="page"' : ""} aria-label="${B.PART[y.k]}${y.on ? "，做完了" : ""}"><span>${NAME[y.k]}</span>${y.on ? K.red("o") : ""}</a>`).join("");
  function shell(main, d, m, lesson, part) {
    main.innerHTML = `<section class="bg bg-les is-${part}" style="--tone:${esc(m.tone)}"><header class="lh"><a class="lh-back" href="#bag/${m.id}">${icon("prev")}<span>聯絡簿</span></a><h1 class="lh-t" tabindex="-1"><small>${esc(lesson.n)}</small>${esc(lesson.t)}</h1><nav class="lh-tabs" aria-label="這一課的功課">${tabs(d, m, lesson, part)}</nav></header><div class="lb"></div></section>`;
    return main.querySelector(".lb");
  }
  // 剛做完：那張標籤補上紅圈
  function mark(main, d, m, lesson, part) {
    const nav = main.querySelector(".lh-tabs");
    if (!nav) return;
    const was = nav.querySelector(`[data-k="${part}"]`), had = was && was.classList.contains("is-done");
    nav.innerHTML = tabs(d, m, lesson, part);
    const now = nav.querySelector(`[data-k="${part}"]`);
    if (now && !had && now.classList.contains("is-done")) now.classList.add("is-fresh");
  }
  // 做完一樣：接著做哪一樣
  function after(d, m, lesson, part) {
    const ps = B.partsOf(d.state(), d.sid, m, m.lessons.find((l) => l.id === lesson.id)), i = ps.findIndex((y) => y.k === part);
    return [...ps.slice(i + 1), ...ps.slice(0, Math.max(0, i))].find((y) => !y.on) || null;
  }
  // 做完的畫面：紅筆打勾，接著做哪一樣。o：{ title, html 中間放什麼, again 再做一次, main }
  function done(host, d, m, lesson, part, o = {}) {
    const n = after(d, m, lesson, part), plan = B.plan(d.state(), d.sid, m), all = !plan.rest.length;
    host.innerHTML = `<div class="ld"><div class="ld-note"><span class="ld-tape" aria-hidden="true"></span>${o.mark === false ? "" : K.red("v", "ld-v")}<h2 tabindex="-1">${o.title || `${B.PART[part]}做完了`}</h2>${o.html || ""}<div class="actions">${n ? `<a class="button" href="#bag/${m.id}/${lesson.id}/${n.k}">接著${B.PART[n.k]}</a>` : ""}<a class="button${n ? " secondary" : ""}" href="#bag/${m.id}">${all ? "回聯絡簿簽名" : "回聯絡簿"}</a>${o.again ? `<button type="button" class="button secondary ld-again">${esc(o.again.t)}</button>` : ""}</div></div></div>`;
    const b = host.querySelector(".ld-again");
    if (b) b.onclick = o.again.f;
    const main = host.closest(".bg-les") && host.closest(".bg-les").parentNode;
    if (main) mark(main, d, m, lesson, part);
    const h = host.querySelector("h2");
    h.focus({ preventScroll: true });
    g.scrollTo(0, 0);
    if (L.Sfx) L.Sfx.play("done");
  }
  const next = (d, m, lesson, part) => { const host = document.querySelector(".bg-les .lb"); if (host) done(host, d, m, lesson, part); };

  // ---------- 哪一頁 ----------
  const lastKey = (sid) => `${B.KEY}:last:${sid}`;
  // 沒有說哪一包：上次打開的；不然是自己年級的、最快要考試的
  function pick(d) {
    const all = B.packs();
    let last = "";
    try { last = localStorage.getItem(lastKey(d.sid)) || ""; } catch (_) {}
    const hit = all.find((m) => m.id === last);
    if (hit) return hit;
    const s = d.state(), rank = (m) => { const n = B.daysLeft(s, d.sid, m.id); return (d.grade && m.grade !== d.grade ? 1000 : 0) + (n === null ? 400 : n < 0 ? 500 : n); };
    return all.slice().sort((a, b) => rank(a) - rank(b))[0] || null;
  }
  const wait = (main, t) => { main.innerHTML = `<section class="bg bg-wait" aria-busy="true"><p role="status">${t}</p></section>`; };
  async function page(main, d0, sub) {
    stop();
    const me = ++token, d = { ...d0, talk: (t) => d0.talk(t, !K.HAN.test(t) && /[a-z]{2}/i.test(t) ? { lang: "en" } : {}) }, [a, b, c, e] = String(sub || "").split("/").map((x) => { try { return decodeURIComponent(x); } catch (_) { return x; } });
    if (a === "add") { off = L.BagParent.add(main, d) || null; return; }
    const m = a ? B.packs().find((x) => x.id === a) : pick(d);
    if (!m) return void L.BagHome.empty(main, d);
    start(d);
    try { localStorage.setItem(lastKey(d.sid), m.id); } catch (_) {}
    if (!b) { off = L.BagHome.home(main, d, m) || null; return; }
    // 要打開整包：課文、題目、照片
    if (!L.BagStore.open.has(m.id)) wait(main, "正在翻開課本");
    let pack;
    try { pack = await L.BagStore.use(m.id); } catch (err) {
      if (me !== token) return;
      main.innerHTML = `<section class="bg bg-wait"><h1>課本沒有打開</h1><p>${esc(err.message)}</p><p class="actions center"><a class="button" href="#bag">回聯絡簿</a><a class="button secondary" href="#bag/add">再放一次教材</a></p></section>`;
      return;
    }
    if (me !== token) return;
    const S = L.BagPaper, lesson = pack.lessons.find((l) => l.id === b);
    if (b === "exam") off = c ? S.exam(main, d, m, pack, c === "short" ? "short" : "full", Number(e) || 0) : S.desk(main, d, m, pack);
    else if (b === "print") off = S.print(main, d, m, pack, c === "short" ? "short" : "full", Number(e) || 1);
    else if (b === "redo") off = L.BagQuiz.redo(main, d, m, pack);
    else if (b === "sum") off = L.BagParent.sum(main, d, m, pack);
    else if (!lesson) return d.go(`bag/${m.id}`);
    else {
      const mini = m.lessons.find((l) => l.id === lesson.id), ps = B.partsOf(d.state(), d.sid, m, mini), part = c || (ps[0] || {}).k;
      if (part === "book" && lesson.book) off = L.BagRead.pop(main, d, m, pack, lesson);
      else if (!ps.some((y) => y.k === part)) return d.go(`bag/${m.id}`);
      else off = { r: L.BagRead, c: L.BagChars, w: L.BagWords, f: L.BagFocus, q: L.BagQuiz }[part].page(main, d, m, pack, lesson);
    }
    off = off || null;
  }
  function stop() {
    token++;
    if (off) try { off(); } catch (_) {}
    off = null;
    beat();
    note();
    clock = null;
    if (L.WriteUI && L.WriteUI.stop) L.WriteUI.stop();
    document.querySelectorAll("dialog.bd").forEach((x) => x.open && x.close());
  }
  // 同一個網址裡換一個畫面（看改好的考卷）：原來的先收好
  const swap = (f) => { if (off) try { off(); } catch (_) {} off = null; off = f() || null; g.scrollTo(0, 0); };
  L.BagUI = { page, swap, shell, mark, done, next, after, stop, leave: stop, pick, esc, el, line };
})(typeof window !== "undefined" ? window : globalThis);
;
