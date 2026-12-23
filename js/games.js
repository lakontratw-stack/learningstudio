(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 小遊戲（2026-11-26）：全家對戰、解釋猜謎、字的家族、語塊翻翻牌、抓出 AI 說錯的、聽聽看，加上每週任務。
  // 2026-11-28 再加五種：字母拼拼看、字塊組字、翻卡快速複習、闖關挑戰、看圖猜字。
  // 看圖猜字只給小孩（kids: true）：圖是孩子入門的字的內建圖（用 ChatGPT 一次畫好、人工看過），或家長自己加、確認過的圖（見 js/pics.js）。
  // 題目都從學習的人自己選的領域裡的字來（內建或自己建的領域都一樣），只用那些字本身的資料：
  // 中文、英文解釋、例句和翻譯、語塊、同一家族的字。某個字沒有某種資料（例如沒有同一家族的字），那個遊戲就不拿它出題。
  // 不請 AI 出題。每種題目都要剛好只有一個正確答案（見 tests/games.test.cjs）。
  // 用哪些字（pool）：學過的字（該複習的、錯過的先出）、今天的字；不夠時補選的領域裡接下來要學的字（標「新字」）。
  // 玩的結果：答對記成一次練習（不升級、不改複習日）；答錯和複習答錯一樣，回到要複習的字裡（Daily.recordPractice）。
  // s.play[學生 id] = {
  //   days: { "2026-11-26": ["riddle", "memory"] },   那天玩完了哪幾種遊戲（最近 120 天）
  //   best: { riddle: 12, "memory-chunk": 14, … },     最好的成績（翻翻牌是最少幾步）
  //   quests: { week: "2026-11-23", list: ["daily", "speak", "games"], stamped: false }   這一週的任務（星期一開始）
  // }
  const GAMES = [
    { id: "battle", name: "全家對戰", icon: "family", line: "一台手機輪流答，每個人考自己學過的字" },
    { id: "riddle", name: "解釋猜謎", icon: "bulb", line: "看英文解釋猜字，提示越少，星星越多" },
    { id: "family", name: "字的家族", icon: "leaf", line: "同一家族的字，哪一個放得進例句" },
    { id: "memory", name: "語塊翻翻牌", icon: "cards", line: "翻牌配對英文和中文" },
    { id: "spot", name: "抓出 AI 說錯的", icon: "eye", line: "小機器人說三句話，有一句是錯的" },
    { id: "listen", name: "聽聽看", icon: "ear", line: "聽一句英文，選出是哪一句、什麼意思" },
    { id: "letters", name: "字母拼拼看", icon: "tiles", line: "看中文，點字母方塊把字拼出來" },
    { id: "chunks", name: "字塊組字", icon: "puzzle", line: "把切開的字塊組回正確的字" },
    { id: "flash", name: "翻卡快速複習", icon: "flip", line: "先想意思再翻面，自己說記不記得" },
    { id: "survival", name: "闖關挑戰", icon: "heart", line: "一直答到錯三題，看能答對幾題" },
    { id: "picture", name: "看圖猜字", icon: "image", line: "看四張圖，猜是哪一個字", kids: true },
  ];
  const IDS = GAMES.map((x) => x.id);
  // 這個人可以玩的遊戲：大人不顯示只給小孩的遊戲
  const gamesFor = (adult) => GAMES.filter((x) => !(adult && x.kids));
  // 每一局幾題
  const N = { battle: 5, riddle: 5, family: 5, spot: 5, listen: 6, memory: 6, letters: 6, chunks: 5, flash: 15, survival: 50, picture: 5 };
  // 最好的成績：分數越高越好；翻翻牌是步數，越少越好
  const BEST = { riddle: 15, family: 5, spot: 5, listen: 6, "memory-chunk": 999, "memory-word": 999, letters: 18, chunks: 5, survival: 50, picture: 15 };
  const LOWER_BETTER = new Set(["memory-chunk", "memory-word"]);
  const MAX_DAYS = 120;
  // 每週任務：一個習慣（每日五字）、一個還沒常用的功能、一個小遊戲。進度都照真的紀錄算。
  const QUESTS = {
    daily: { title: "完成 3 天的每日五字", goal: 3, unit: "天", icon: "pencil", href: "#daily/today" },
    chunk: { title: "用語塊造 1 個句子", goal: 1, unit: "句", icon: "blocks", href: "#daily/today" },
    speak: { title: "用「我念念看」念 5 次", goal: 5, unit: "次", icon: "mic", href: "#daily/today" },
    practice: { title: "練習 15 個學過的字", goal: 15, unit: "個字", icon: "refresh", href: "#play" },
    tour: { title: "走完 AI 小旅行的 1 站", goal: 1, unit: "站", icon: "rocket", href: "#ai-tour" },
    games: { title: "玩 3 種小遊戲", goal: 3, unit: "種", icon: "gamepad", href: "#play" },
  };
  const QUEST_IDS = Object.keys(QUESTS);
  const FEATURE = ["chunk", "speak", "tour", "practice"];

  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const clean = (x) => String(x == null ? "" : x).normalize("NFC").replace(/\s+/g, " ").trim();
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isDay = (k) => typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(Date.parse(k + "T00:00:00"));
  const keyOf = (w) => L.Vocab.key(w);
  const kindOf = (pos) => (L.English ? L.English.kindOf(pos) : "");
  const kindsOf = (pos) => (L.English ? L.English.kindsOf(pos) : []);
  // 出題用的中文提示：中文裡寫了這個英文字本身（例如「應用程式；App」「關鍵績效指標（KPI）」），就拿掉那一段，不然直接看到答案
  function clueZh(zh, word) {
    const z = clean(zh);
    const w = clean(word).toLowerCase();
    const has = (t) => t.toLowerCase().includes(w);
    if (!w || !has(z)) return z;
    let out = z.replace(/[（(]([^（）()]*)[）)]/g, (m, inner) => (has(inner) ? "" : m));
    out = clean(
      out
        .split(/[；;]/)
        .map((x) => x.trim())
        .filter((x) => x && !has(x))
        .join("；"),
    );
    if (out && !has(out)) return out;
    return clean(z.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "＿"));
  }
  function shuffle(list, rand) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // 這一週的星期一（00:00）
  function weekStart(now) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }
  function weekDays(now) {
    const start = weekStart(now);
    return Array.from({ length: 7 }, (_, i) => dayKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
  }

  // ---------- 中文意思有沒有重疊 ----------
  // 分成幾個部分（；、，/ 分開，去掉括號裡的說明）
  function zhParts(zh) {
    return clean(zh)
      .replace(/（[^）]*）|\([^)]*\)/g, "")
      .split(/[；;、，,/]/)
      .map((x) => x.trim())
      .filter(Boolean);
  }
  // 兩個字一組的中文詞（不算「某事」「的」這種常見的字）
  const FILLER = new Set(Array.from("的了是在和與及或某事人做一個這那把被對用到"));
  function bigrams(text) {
    const chars = Array.from(clean(text).replace(/[^㐀-鿿]/g, ""));
    const out = new Set();
    for (let i = 0; i + 1 < chars.length; i++) if (!(FILLER.has(chars[i]) && FILLER.has(chars[i + 1]))) out.add(chars[i] + chars[i + 1]);
    return out;
  }
  // 重疊：同一個部分、一個部分包含另一個、或有兩個字一樣的詞（資料／資料集）。寧可多排除，也不要出現兩個答案。
  function zhOverlap(a, b) {
    const pa = zhParts(a),
      pb = zhParts(b);
    if (pa.some((x) => pb.some((y) => x === y || x.includes(y) || y.includes(x)))) return true;
    const ba = bigrams(a);
    for (const x of bigrams(b)) if (ba.has(x)) return true;
    return false;
  }
  // 英文的字有沒有出現在一段文字裡（含它的變化）
  const mentions = (text, word, pos = "") => L.Vocab.hideWord(text, word, pos) !== String(text);

  // ---------- 用哪些字 ----------
  // 順序（tier）：0 該複習而且錯過、1 該複習、2 錯過、3 今天的字、4 其他學過的字、5 還沒學的新字
  function pool(s, sid, now = new Date(), want = 15) {
    const D = L.Daily;
    const ln = D ? D.learner(s, sid) : null;
    if (!ln) return null;
    const idx = D.index(s);
    const t = D.today(s, sid, now);
    const todayKeys = new Set();
    if (t) for (const set of t.sets) for (const w of set.words) todayKeys.add(w.k);
    const out = [];
    const has = new Set();
    const add = (k, entry, domain, rec, kind) => {
      if (!entry || has.has(k)) return;
      has.add(k);
      const due = rec ? Date.parse(rec.due) <= now.getTime() : false;
      const weak = rec ? rec.wrong > 0 && (rec.lastResult === false || rec.box < 2) : false;
      const tier = rec ? (due && weak ? 0 : due ? 1 : weak ? 2 : todayKeys.has(k) ? 3 : 4) : kind === "today" ? 3 : 5;
      out.push({ k, entry, domain, rec: rec || null, learned: Boolean(rec), today: todayKeys.has(k), fresh: !rec, due, weak, tier });
    };
    for (const [k, r] of Object.entries(ln.review || {})) {
      const hit = idx.get(k);
      if (hit) add(k, hit.entry, hit.domain, r, "learned");
    }
    if (t) for (const set of t.sets) for (const w of set.words) if (w.entry) add(w.k, w.entry, w.domain, null, "today");
    if (out.length < want)
      for (const w of D.pickWords(s, ln, want - out.length, D.dayKey(now), new Set(has))) {
        const r = D.resolve(s, w, idx);
        add(w.k, r.entry, r.domain, null, "new");
      }
    return out.sort((a, b) => a.tier - b.tier);
  }
  // 干擾選項和「另一個字」可以用的字：選的領域裡的全部字，加上學過的字（可能在之前選的領域）
  function scope(s, sid, list) {
    const D = L.Daily;
    const ln = D.learner(s, sid);
    const out = new Map();
    for (const x of list || []) out.set(x.k, { k: x.k, entry: x.entry, domain: x.domain });
    for (const d of D.chosen(s, ln)) for (const e of d.words) if (!out.has(keyOf(e.word))) out.set(keyOf(e.word), { k: keyOf(e.word), entry: e, domain: d });
    return Array.from(out.values());
  }
  // 照順序挑 n 個（同一個順序裡打亂）
  function pickFrom(list, n, rand, ok = () => true) {
    const tiers = new Map();
    for (const x of list)
      if (ok(x)) {
        if (!tiers.has(x.tier)) tiers.set(x.tier, []);
        tiers.get(x.tier).push(x);
      }
    const out = [];
    for (const t of Array.from(tiers.keys()).sort((a, b) => a - b)) for (const x of shuffle(tiers.get(t), rand)) if (out.length < n) out.push(x);
    return out;
  }
  const themeOf = (word) => (L.WordMap ? L.WordMap.themeOf(word) : null);
  // 句首的字：選項也都開頭大寫，不會因為大小寫猜到答案
  const atStart = (before) => !/[A-Za-z0-9]/.test(before);
  const capital = (w) => w.charAt(0).toUpperCase() + w.slice(1);

  // ---------- 全家對戰：每個人自己的字，題目和複習一樣（js/vocab-engine.js 出題） ----------
  function battleSet(s, sid, n = N.battle, now = new Date(), rand = Math.random, speech = false) {
    const V = L.Vocab;
    const list = pool(s, sid, now, Math.max(15, n * 3));
    if (!list) return null;
    const all = scope(s, sid, list).map((x) => x.entry);
    return pickFrom(list, n, rand).map((w) => {
      const entry = { ...w.entry, distractors: [] };
      // 解釋裡提到這個字的字不當干擾選項（和複習一樣）
      const fits = (x) => keyOf(x.word) !== w.k && V.hideWord(x.definition, entry.word, entry.pos) === x.definition;
      const siblings = w.domain.words.filter(fits);
      const dpool = siblings.length >= 3 ? siblings : all.filter(fits);
      const type = V.pickType(w.rec, entry, dpool, speech, rand);
      return { ...V.makeQuestion(entry, type, dpool, rand, { domainId: w.domain.id }), fresh: w.fresh };
    });
  }

  // ---------- 解釋猜謎：英文解釋 → 長什麼樣子（第一個字母）→ 中文 → 例句挖空 ----------
  function riddle(list, n = N.riddle, rand = Math.random, wide = list) {
    const V = L.Vocab;
    const words = pickFrom(list, n, rand, (w) => clean(w.entry.definition) && clean(w.entry.word));
    return words.map((w) => {
      const e = w.entry;
      const clue = V.hideWord(e.definition, e.word, e.pos);
      const kind = kindOf(e.pos);
      // 選項（最後才給）：意思、解釋都和答案不重疊，不出現在提示裡，也不是答案的一部分
      const ok = (x) => {
        const o = x.entry;
        if (x.k === w.k || !clean(o.word)) return false;
        if (zhOverlap(o.zh, e.zh)) return false;
        if (clean(o.definition).toLowerCase() === clean(e.definition).toLowerCase()) return false;
        if (mentions(e.definition, o.word, o.pos) || mentions(e.example, o.word, o.pos)) return false;
        if (mentions(o.word, e.word) || mentions(e.word, o.word)) return false;
        return true;
      };
      const cands = [...list, ...wide].filter(ok);
      const same = cands.filter((x) => kindOf(x.entry.pos) === kind);
      const picks = [];
      const used = new Set([keyOf(e.word)]);
      for (const x of [...shuffle(same, rand), ...shuffle(cands, rand)]) {
        if (picks.length >= 3) break;
        const k = keyOf(x.entry.word);
        if (used.has(k) || picks.some((p) => zhOverlap(p.zh, x.entry.zh))) continue;
        used.add(k);
        picks.push(x.entry);
      }
      const options = shuffle([e.word, ...picks.map((p) => p.word)], rand);
      return {
        k: w.k,
        word: e.word,
        pos: e.pos || "",
        zh: clueZh(e.zh, e.word),
        clue,
        cloze: V.clozeParts(e.example, e.word, true, e.pos),
        example: e.example,
        example_zh: e.example_zh || "",
        options,
        answer: options.indexOf(e.word),
        fresh: w.fresh,
      };
    });
  }
  // 猜的字對不對：大小寫、空格和連字號不算（self driving car 也算對，但會提醒正確的寫法）
  const letters = (x) => clean(x).toLowerCase().replace(/[^a-z0-9]/g, "");
  function riddleCheck(input, word) {
    if (!clean(input)) return { ok: false, exact: false };
    const exact = L.Vocab.checkSpelling(input, word);
    return { ok: exact || letters(input) === letters(word), exact };
  }
  // 第二個提示：長什麼樣子。字母是空格、第一個字母露出來，空白和連字號照原樣
  function shape(word) {
    const w = clean(word);
    let first = true;
    return Array.from(w).map((ch) => {
      if (/[A-Za-z0-9]/.test(ch)) {
        const show = first;
        first = false;
        return { ch, show };
      }
      if (ch === " ") first = true;
      return { ch, sep: true };
    });
  }

  // ---------- 字的家族：例句挖空，選項是這個字和同一家族、詞性不一樣的字 ----------
  // 只有一個放得進去才出題：
  // - 這個字只有一個詞性（n./v. 這種兩個詞性的不出），例句裡用的是原本的樣子（不是 predicted 這種變化）
  // - 選項的詞性和這個字不一樣；副詞不當選項（副詞放在很多地方都通，例如 can predictably rain）
  // - 名詞後面緊接著別的字時，不放形容詞（the data team → the data-driven team 也通）；前面是 to 時，不放動詞
  // - 形容詞後面緊接著別的字時，不放名詞（a smart speaker → a robot speaker 也通）
  // - 同一家族的字已經在句子裡出現，就不放
  // - 前面是 is、are、become 這種連綴動詞時，名詞的位置不放形容詞（The problem is biased. 也通）
  // - 內建的字（家長沒改過例句和家族）每一題都人工看過；看過以後覺得也說得通的組合寫在 NOT_OPTION
  //   （例如 a quote for five hundred chairs、the first ship 也是對的英文；pay for electric 是美國的口語）。
  //   其他的字（自己建的領域、改過的字）沒有人工看過，只出文法上一定不通的：動詞的位置放名詞、形容詞；
  //   名詞的位置放形容詞（後面接標點或 the、in 這種小字）。
  // 後面接這些字時，前面的名詞沒有在修飾別的字（介系詞、冠詞、代名詞、連接詞、時間的字）
  const SMALL = new Set(
    (
      "a an the to of in on at for and or but with about from by as into than that this these those is are was were be been am " +
      "it its their our your my his her we they you i he she me him us them so because when while if then " +
      "every each all some any no not today tonight yesterday tomorrow again too also here there now very really just only even still yet ever never always often sometimes usually soon later " +
      "after before during without within through over under between since until across around near like per via up down out off away back"
    ).split(" "),
  );
  const LINKING = new Set("is are was were be been being am become becomes became seem seems seemed look looks looked feel feels felt sound sounds stay stays remain remains get gets got".split(" "));
  const NOT_OPTION = { quotation: ["quote"], shipment: ["ship"], package: ["pack"], supplier: ["supply"], merger: ["merge"], sensor: ["sense"], electricity: ["electric"] };
  const KIND_NAME = { verb: "動詞", noun: "名詞", adj: "形容詞", adv: "副詞", phrase: "片語" };
  // 和內建的資料一樣（家長沒改過這個字的例句和家族）
  let bankMap = null;
  function checked(e) {
    if (!bankMap) {
      bankMap = new Map();
      for (const d of L.DailyBank || []) for (const x of d.words) bankMap.set(keyOf(x.word), x);
    }
    const b = bankMap.get(keyOf(e.word));
    if (!b || clean(b.example) !== clean(e.example) || clean(b.pos) !== clean(e.pos)) return false;
    const fam = (x) => JSON.stringify((x.family || []).map((f) => [keyOf(f.word), clean(f.pos)]));
    return fam(b) === fam(e);
  }
  function familyRound(w, rand = Math.random) {
    const V = L.Vocab;
    const e = w.entry;
    const kind = kindOf(e.pos);
    if (!["noun", "verb", "adj"].includes(kind) || kindsOf(e.pos).length !== 1) return null;
    const fam = Array.isArray(e.family) ? e.family : [];
    if (!fam.length) return null;
    const cz = V.clozeParts(e.example, e.word, true, e.pos);
    if (!cz) return null;
    const next = (cz.after.match(/^\s*([A-Za-z][A-Za-z'-]*)/) || [])[1] || "";
    const prev = ((cz.before.match(/([A-Za-z][A-Za-z'-]*)[^A-Za-z]*$/) || [])[1] || "").toLowerCase();
    const wordNext = Boolean(next) && !SMALL.has(next.toLowerCase());
    const sure = checked(e);
    const skip = sure ? NOT_OPTION[clean(e.word).toLowerCase()] || [] : [];
    const usable = fam.filter((f) => {
      const fk = kindOf(f.pos);
      if (!fk || fk === kind || fk === "adv" || fk === "phrase" || kindsOf(f.pos).length !== 1) return false;
      if (keyOf(f.word) === keyOf(e.word) || skip.includes(clean(f.word).toLowerCase())) return false;
      if (kind === "noun" && fk === "adj" && (wordNext || LINKING.has(prev))) return false;
      if (kind === "noun" && fk === "verb" && prev === "to") return false;
      if (kind === "adj" && fk === "noun" && wordNext) return false;
      if (!sure && !(kind === "verb" || (kind === "noun" && fk === "adj"))) return false;
      if (mentions(e.example, f.word, f.pos)) return false;
      return true;
    });
    if (!usable.length) return null;
    const start = atStart(cz.before);
    const show = (x) => (start ? capital(x) : x);
    const picks = shuffle(usable, rand).slice(0, 3);
    const options = shuffle([show(cz.answer), ...picks.map((f) => show(f.word))], rand);
    if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) return null;
    return {
      k: w.k,
      word: e.word,
      pos: e.pos || "",
      zh: e.zh,
      kind,
      kindName: KIND_NAME[kind],
      cloze: cz,
      options,
      answer: options.indexOf(show(cz.answer)),
      picked: picks.map((f) => ({ word: f.word, pos: f.pos, zh: f.zh, kindName: KIND_NAME[kindOf(f.pos)] || "" })),
      members: fam.map((f) => ({ word: f.word, pos: f.pos, zh: f.zh, kindName: KIND_NAME[kindOf(f.pos)] || "" })),
      example_zh: e.example_zh || "",
      fresh: w.fresh,
    };
  }
  function familyGame(list, n = N.family, rand = Math.random) {
    const out = [];
    const tiers = pickFrom(list, list.length, rand, (w) => Array.isArray(w.entry.family) && w.entry.family.length > 0);
    for (const w of tiers) {
      if (out.length >= n) break;
      const r = familyRound(w, rand);
      if (r) out.push(r);
    }
    return out;
  }

  // ---------- 語塊翻翻牌：英文和中文配對 ----------
  // 每一對的中文和英文都不重複，中文意思也不重疊（不會有一張牌配得上兩張）；一個字最多一個語塊。
  function memory(list, mode = "chunk", rand = Math.random, pairs = N.memory) {
    const picked = [];
    const fits = (en, zh) => {
      const e = clean(en),
        z = clean(zh);
      if (!e || !z || !/[A-Za-z]/.test(e) || e.length > 48 || Array.from(z).length > 16) return false;
      return !picked.some((p) => p.en.toLowerCase() === e.toLowerCase() || zhOverlap(p.zh, z) || mentions(p.en, e) || mentions(e, p.en));
    };
    for (const w of pickFrom(list, list.length, rand)) {
      if (picked.length >= pairs) break;
      const e = w.entry;
      if (mode === "chunk") {
        for (const c of shuffle(Array.isArray(e.chunks) ? e.chunks : [], rand))
          if (fits(c.en, c.zh)) {
            picked.push({ id: "p" + picked.length, k: w.k, en: clean(c.en), zh: clean(c.zh), word: e.word });
            break;
          }
      } else if (fits(e.word, e.zh)) picked.push({ id: "p" + picked.length, k: w.k, en: clean(e.word), zh: clueZh(e.zh, e.word), word: e.word });
    }
    const cards = shuffle(
      picked.flatMap((p) => [
        { id: p.id, side: "en", text: p.en },
        { id: p.id, side: "zh", text: p.zh },
      ]),
      rand,
    );
    return { mode, pairs: picked, cards };
  }

  // ---------- 抓出 AI 說錯的：兩句話裡有一句是另一個字的資料（2026-12-09 改版） ----------
  // 小機器人說兩句話：中文意思、英文解釋。說錯的那一句是把另一個字（X）的中文意思或英文解釋放過來。
  // 英文例句放在下面給玩的人對照（永遠是真的例句），例句翻譯答完才出現。
  // 以前三句話（中文意思、英文解釋、例句和翻譯）都看得到，只比對「中文意思」和「例句翻譯」兩行中文，
  // 不用看懂英文就能猜對六成以上；現在題目裡只有一行中文，要看懂英文才抓得到。見 docs/shortcut-2026-12-09.md。
  // X 要確定和這個字不一樣：不是同一家族、中文意思不重疊；換解釋時兩個字的解釋都沒有提到對方。
  // 內建的字另外要在單字地圖的不同區。
  const SPOT_RUN = 4;
  // 給玩的人看的中文意思：拿掉這個字本身（「應用程式；App」只留「應用程式」）和括號裡的英文
  // （「人工智慧（AI）」只留「人工智慧」）。還有英文字母就不用：看英文字母就對得上例句或這個字。
  function spotZh(zh, word) {
    const z = clean(clueZh(zh, word).replace(/[（(][^（）()]*[A-Za-z][^（）()]*[）)]/g, ""));
    return z && !/[A-Za-z＿]/.test(z) ? z : "";
  }
  // 兩段英文有沒有一段一樣的拼法（連續 n 個字母）：computer vision 的解釋寫著 computers，
  // 不用看懂，比對拼法就知道這句解釋是真的
  function sharedRun(a, b, n = SPOT_RUN) {
    const y = clean(b).toLowerCase();
    for (const t of clean(a).toLowerCase().split(/[^a-z]+/))
      for (let i = 0; i + n <= t.length; i++) if (y.includes(t.slice(i, i + n))) return true;
    return false;
  }
  // 解釋和例句有沒有共同的英文字（4 個字母以上、不是常見的小字、不是這個字本身；前 5 個字母一樣也算，
  // 例如 computer／computers）。真的解釋常常和例句有共同的字，換過來的解釋比較少，只比對有沒有共同的字
  // 就猜得到；所以換過來的解釋，要和真的解釋一樣「有」或一樣「沒有」共同的字。
  const COMMON = new Set("that this with from they them their there what which when your have will into used uses using about also more most some such than then very many make made does each other only over just like".split(" "));
  const wordsOf = (t) => (clean(t).toLowerCase().match(/[a-z]{4,}/g) || []).filter((x) => !COMMON.has(x));
  function sharesWord(text, example, word) {
    const self = new Set(wordsOf(word));
    const ex = wordsOf(example);
    return wordsOf(text).some((x) => !self.has(x) && ex.some((y) => y === x || (x.length >= 5 && y.length >= 5 && x.slice(0, 5) === y.slice(0, 5))));
  }
  function spotRound(w, wide, rand = Math.random) {
    const e = w.entry;
    const zh = spotZh(e.zh, e.word);
    if (!zh || !clean(e.definition) || !clean(e.example)) return null;
    // 這個字自己的解釋就露出拼法：不出（比對拼法就猜得到哪句是真的）
    if (mentions(e.definition, e.word, e.pos) || sharedRun(e.word, e.definition)) return null;
    const famKeys = new Set((e.family || []).map((f) => keyOf(f.word)));
    const th = themeOf(e.word);
    const near = sharesWord(e.definition, e.example, e.word);
    const cands = wide.filter((x) => {
      const o = x.entry;
      if (x.k === w.k || famKeys.has(x.k) || !clean(o.zh) || !clean(o.definition)) return false;
      if ((o.family || []).some((f) => keyOf(f.word) === w.k)) return false;
      const ot = themeOf(o.word);
      if (th && ot && th.id === ot.id) return false;
      if (zhOverlap(o.zh, e.zh)) return false;
      if (mentions(o.word, e.word) || mentions(e.word, o.word)) return false;
      return true;
    });
    const by = {
      zh: cands.filter((x) => spotZh(x.entry.zh, x.entry.word)),
      def: cands.filter((x) => {
        const o = x.entry;
        if (clean(o.definition).toLowerCase() === clean(e.definition).toLowerCase()) return false;
        if (mentions(o.definition, e.word, e.pos) || mentions(e.definition, o.word, o.pos)) return false;
        return !sharedRun(e.word, o.definition) && sharesWord(o.definition, e.example, e.word) === near;
      }),
    };
    // 兩種都換得到才出：說錯的那句一半在第 1 句、一半在第 2 句，固定選某一句猜不到
    if (!by.zh.length || !by.def.length) return null;
    const kind = rand() < 0.5 ? "zh" : "def";
    // 不同領域的字優先（更確定是錯的）
    const far = by[kind].filter((x) => x.domain && w.domain && x.domain.id !== w.domain.id);
    const x = shuffle(far.length ? far : by[kind], rand)[0].entry;
    const lines = [
      { kind: "zh", zh: kind === "zh" ? spotZh(x.zh, x.word) : zh, fake: kind === "zh" },
      { kind: "def", def: kind === "def" ? x.definition : e.definition, fake: kind === "def" },
    ];
    return {
      k: w.k,
      word: e.word,
      pos: e.pos || "",
      zh: e.zh,
      definition: e.definition,
      example: e.example,
      example_zh: e.example_zh || "",
      lines,
      wrong: kind === "zh" ? 0 : 1,
      from: { word: x.word, zh: x.zh, kind },
      fresh: w.fresh,
    };
  }
  function spot(list, wide, n = N.spot, rand = Math.random) {
    const out = [];
    for (const w of pickFrom(list, list.length, rand)) {
      if (out.length >= n) break;
      const r = spotRound(w, wide, rand);
      if (r) out.push(r);
    }
    return out;
  }

  // ---------- 聽聽看：前半選聽到的英文句子，後半選意思（中文） ----------
  // 選項都是真的例句（或它的翻譯），只有一個是念出來的那一句。不把句子換字造新的句子。
  const wordCount = (t) => clean(t).split(" ").length;
  function listen(list, wide, n = N.listen, rand = Math.random) {
    const half = Math.ceil(n / 2);
    const out = [];
    const usedSay = new Set();
    const words = pickFrom(list, list.length, rand, (w) => clean(w.entry.example));
    const others = [...list, ...wide].filter((x) => clean(x.entry.example));
    for (const w of words) {
      if (out.length >= n) break;
      const e = w.entry;
      const mode = out.length < half ? "en" : "zh";
      if (mode === "zh" && !clean(e.example_zh)) continue;
      const say = clean(e.example);
      if (usedSay.has(say.toLowerCase())) continue;
      const field = mode === "en" ? (o) => clean(o.example) : (o) => clean(o.example_zh);
      const right = field(e);
      const seen = new Set([right.toLowerCase(), say.toLowerCase()]);
      const cands = [];
      for (const x of shuffle(others, rand)) {
        const v = field(x.entry);
        if (!v || x.k === w.k || seen.has(v.toLowerCase()) || seen.has(clean(x.entry.example).toLowerCase())) continue;
        seen.add(v.toLowerCase());
        cands.push({ v, d: Math.abs(wordCount(x.entry.example) - wordCount(say)) });
      }
      // 長度差不多的句子優先（不能只看長短猜）
      cands.sort((a, b) => a.d - b.d);
      const picks = cands.slice(0, 2).map((c) => c.v);
      if (picks.length < 2) continue;
      const options = shuffle([right, ...picks], rand);
      usedSay.add(say.toLowerCase());
      out.push({ k: w.k, word: e.word, zh: e.zh, mode, say, options, answer: options.indexOf(right), example_zh: clean(e.example_zh), fresh: w.fresh });
    }
    return out;
  }

  // ---------- 字母拼拼看、看圖猜字：把打亂的字母排回這個字 ----------
  // 只用一個字、全部是英文字母、3 到 12 個字母的字（片語、有連字號或數字的字不出）。
  // 字母只有這個字自己的字母（沒有多的），打亂到和原本的順序不一樣。同一局的字中文意思不重疊。
  const SPELLABLE = /^[A-Za-z]{3,12}$/;
  const spellable = (w) => SPELLABLE.test(clean(w));
  function scramble(word, rand = Math.random) {
    const a = Array.from(clean(word).toLowerCase());
    if (new Set(a).size < 2) return a;
    for (let t = 0; t < 30; t++) {
      const x = shuffle(a, rand);
      if (x.join("") !== a.join("")) return x;
    }
    return a.slice(1).concat(a[0]);
  }
  // 拼對了沒：大小寫不算
  const tilesCheck = (input, word) => clean(input).toLowerCase() === clean(word).toLowerCase();
  function spellRound(w, rand) {
    const e = w.entry;
    return {
      k: w.k,
      word: clean(e.word),
      pos: e.pos || "",
      zh: clueZh(e.zh, e.word),
      definition: clean(e.definition),
      example: clean(e.example),
      example_zh: clean(e.example_zh),
      tiles: scramble(e.word, rand),
      fresh: w.fresh,
    };
  }
  function spellSet(list, n, rand, ok = () => true) {
    const out = [];
    for (const w of pickFrom(list, list.length, rand, (x) => spellable(x.entry.word) && clean(x.entry.zh) && ok(x))) {
      if (out.length >= n) break;
      if (out.some((p) => p.k === w.k || p.word.toLowerCase() === clean(w.entry.word).toLowerCase() || zhOverlap(p.zh, w.entry.zh))) continue;
      out.push(spellRound(w, rand));
    }
    return out;
  }
  const lettersGame = (list, n = N.letters, rand = Math.random) => spellSet(list, n, rand);
  // 看圖猜字：只出有圖的字（內建的圖，或家長確認過的圖；hasPic：這個字有沒有圖）
  const picture = (list, hasPic, n = N.picture, rand = Math.random) => spellSet(list, n, rand, (x) => hasPic(x.k));
  // 這些字裡有幾個可以出看圖猜字（一個英文字、有中文、有圖）
  const pictureCount = (list, hasPic) => list.filter((x) => spellable(x.entry.word) && clean(x.entry.zh) && hasPic(x.k)).length;

  // ---------- 字塊組字：每個字切成 2～3 塊，全部混在一起，照提示（中文）組回來 ----------
  // 切法：在音節開頭切（子音後面接母音、tr 這種一起念的子音前面、兩個一樣的子音中間），常見的字尾（-tion、-ment、-ing……）前面切；
  // 不切開 ch、sh、th 這種字母組和 br、st 這種一起念的子音。每塊至少 2 個字母；8 個字母以上可以切 3 塊（每塊都夠長才切 3 塊）。
  // 只用一個字、全部是英文字母、5 到 14 個字母的字。
  // 唯一：同一局裡，每個字都只能用一種方式組出來（用到的字塊就是它自己的那幾塊），不會組了一個字以後，別的字組不出來。
  const VOWEL = /[aeiouy]/;
  const ONSET = new Set("bl br ch cl cr dr fl fr gl gr ph pl pr sc sh sk sl sm sn sp st sw th tr wh wr".split(" "));
  const DIGRAPH = new Set("ch sh th ph wh ck gh qu".split(" "));
  const SUFFIX = ["tion", "sion", "ment", "ness", "less", "ship", "able", "ible", "ance", "ence", "ture", "ful", "ing", "ity", "ous", "ive"];
  function cutPoints(w) {
    const out = new Map();
    const add = (i, wt) => out.set(i, Math.max(out.get(i) || 0, wt));
    for (let i = 2; i <= w.length - 2; i++) {
      const c = w[i],
        prev = w[i - 1];
      if (VOWEL.test(c) || DIGRAPH.has(prev + c)) continue;
      if (prev === c) {
        add(i, 2);
        continue;
      }
      if (ONSET.has(prev + c) && !VOWEL.test(prev)) continue;
      if (VOWEL.test(w[i + 1] || "")) add(i, 1);
      if (ONSET.has(c + (w[i + 1] || "")) && VOWEL.test(w[i + 2] || "")) add(i, 2);
    }
    for (const x of SUFFIX) if (w.endsWith(x) && w.length - x.length >= 2) add(w.length - x.length, 3);
    return out;
  }
  function splitWord(word) {
    const w = clean(word).toLowerCase();
    if (!/^[a-z]{5,14}$/.test(w)) return null;
    const cuts = cutPoints(w);
    const pts = Array.from(cuts.keys()).sort((a, b) => a - b);
    const parts = (cs) => cs.map((c, i) => w.slice(i ? cs[i - 1] : 0, c)).concat(w.slice(cs[cs.length - 1]));
    // 比較：最短的一塊越長越好（3 個字母以上都一樣）→ 切在越像音節的地方越好 → 長短越平均越好
    const score = (cs) => {
      const ps = parts(cs);
      const lens = ps.map((x) => x.length);
      const tail = ps[ps.length - 1];
      // 最後一塊不要只剩不發音的 e（pri|ce、choo|se 這種）
      if (Math.min(...lens) < 2 || /^[^aeiouy]e$/.test(tail)) return null;
      return [Math.min(3, Math.min(...lens)), cs.reduce((n, c) => n + cuts.get(c), 0), -(Math.max(...lens) - Math.min(...lens))];
    };
    const better = (a, b) => {
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
      return false;
    };
    let best = null,
      bestScore = null;
    const consider = (cs) => {
      const sc = score(cs);
      if (sc && (!bestScore || better(sc, bestScore))) {
        best = cs;
        bestScore = sc;
      }
    };
    pts.forEach((a) => consider([a]));
    if (w.length >= 8) pts.forEach((a, i) => pts.slice(i + 1).forEach((b) => consider([a, b])));
    return best ? parts(best) : null;
  }
  // 用字塊（可以重複的一堆字串）組出 target 的所有方式（每一種是一串字塊）
  function ways(target, counts, limit = 3) {
    const out = [];
    const walk = (rest, path) => {
      if (out.length >= limit) return;
      if (!rest) {
        out.push(path.join("|"));
        return;
      }
      for (const [piece, n] of counts)
        if (n > 0 && rest.startsWith(piece)) {
          counts.set(piece, n - 1);
          walk(rest.slice(piece.length), path.concat(piece));
          counts.set(piece, n);
        }
    };
    walk(target, []);
    return out;
  }
  // 這一局能不能玩：每個字都只有自己那一種組法
  function chunksUnique(words) {
    const counts = new Map();
    for (const w of words) for (const p of w.parts) counts.set(p, (counts.get(p) || 0) + 1);
    return words.every((w) => {
      const all = ways(w.word.toLowerCase(), counts);
      return all.length === 1 && all[0] === w.parts.join("|");
    });
  }
  function chunks(list, n = N.chunks, rand = Math.random) {
    const out = [];
    for (const w of pickFrom(list, list.length, rand, (x) => clean(x.entry.zh) && splitWord(x.entry.word))) {
      if (out.length >= n) break;
      const e = w.entry;
      if (out.some((p) => p.k === w.k || p.word.toLowerCase() === clean(e.word).toLowerCase() || zhOverlap(p.zh, e.zh))) continue;
      const item = { k: w.k, word: clean(e.word), pos: e.pos || "", zh: clueZh(e.zh, e.word), parts: splitWord(e.word), fresh: w.fresh };
      if (chunksUnique([...out, item])) out.push(item);
    }
    const tiles = shuffle(
      out.flatMap((x, i) => x.parts.map((t, j) => ({ id: `t${i}-${j}`, text: t }))),
      rand,
    );
    return { words: out, tiles };
  }

  // ---------- 翻卡快速複習：先想意思，再翻面看；自己按記得或不記得 ----------
  // 「不記得」的字回到要複習的字裡（和答錯一樣）；「記得」是自己說的，不算答對、不升級。
  function flash(list, n = N.flash, rand = Math.random) {
    return pickFrom(list, n, rand, (w) => clean(w.entry.word) && clean(w.entry.zh)).map((w) => {
      const e = w.entry;
      return { k: w.k, word: clean(e.word), pos: e.pos || "", zh: clean(e.zh), definition: clean(e.definition), example: clean(e.example), example_zh: clean(e.example_zh), fresh: w.fresh };
    });
  }

  // ---------- 闖關挑戰：一直答到錯三題。題目和複習一樣（js/vocab-engine.js 出題），同一個字不會連著出 ----------
  function survival(s, sid, n = N.survival, now = new Date(), rand = Math.random, speech = false) {
    const V = L.Vocab;
    const list = pool(s, sid, now, 30);
    if (!list || !list.length) return [];
    const all = scope(s, sid, list).map((x) => x.entry);
    const out = [];
    let last = "";
    while (out.length < n) {
      let order = pickFrom(list, list.length, rand);
      if (order.length > 1 && order[0].k === last) order = order.slice(1).concat(order[0]);
      for (const w of order) {
        if (out.length >= n) break;
        const entry = { ...w.entry, distractors: [] };
        const fits = (x) => keyOf(x.word) !== w.k && V.hideWord(x.definition, entry.word, entry.pos) === x.definition;
        const siblings = w.domain.words.filter(fits);
        const dpool = siblings.length >= 3 ? siblings : all.filter(fits);
        const type = V.pickType(w.rec, entry, dpool, speech, rand);
        out.push({ ...V.makeQuestion(entry, type, dpool, rand, { domainId: w.domain.id }), fresh: w.fresh });
        last = w.k;
      }
    }
    return out;
  }

  // ---------- 紀錄：玩完一局、最好成績 ----------
  function ensure(s, sid) {
    if (!obj(s.play)) s.play = {};
    if (!obj(s.play[sid])) s.play[sid] = {};
    const r = s.play[sid];
    if (!obj(r.days)) r.days = {};
    if (!obj(r.best)) r.best = {};
    return r;
  }
  const mine = (s, sid) => (s && obj(s.play) && obj(s.play[sid]) ? s.play[sid] : null);
  // 玩完一局：記下今天玩了這種遊戲；bestKey 有給時比一比最好成績。回傳 { best, newBest }
  function finish(s, sid, game, score = null, bestKey = game, now = new Date()) {
    if (!IDS.includes(game)) throw Error("沒有這種遊戲");
    if (!s.students.some((x) => x.id === sid)) throw Error("請先點選是誰在學習");
    const r = ensure(s, sid);
    const k = dayKey(now);
    const list = Array.isArray(r.days[k]) ? r.days[k] : [];
    if (!list.includes(game)) r.days[k] = IDS.filter((x) => x === game || list.includes(x));
    const keys = Object.keys(r.days).sort();
    while (keys.length > MAX_DAYS) delete r.days[keys.shift()];
    let newBest = false;
    if (score !== null && own(BEST, bestKey) && Number.isInteger(score)) {
      const v = Math.max(0, Math.min(BEST[bestKey], score));
      const old = own(r.best, bestKey) ? r.best[bestKey] : null;
      if (old === null || (LOWER_BETTER.has(bestKey) ? v < old : v > old)) {
        r.best[bestKey] = v;
        newBest = old !== null;
      }
    }
    return { best: own(r.best, bestKey) ? r.best[bestKey] : null, newBest };
  }
  const best = (s, sid, key) => {
    const r = mine(s, sid);
    return r && obj(r.best) && own(r.best, key) ? r.best[key] : null;
  };
  // 這一週玩過哪幾種遊戲
  function playedThisWeek(s, sid, now = new Date()) {
    const r = mine(s, sid);
    const got = new Set();
    if (r && obj(r.days)) for (const k of weekDays(now)) if (Array.isArray(r.days[k])) r.days[k].forEach((x) => got.add(x));
    return got;
  }

  // ---------- 每週任務 ----------
  // 進度：照真的紀錄算（每日五字完成的日子、造的句子、我念念看的次數、複習紀錄、AI 小旅行、玩過的遊戲）
  function progress(s, sid, id, now = new Date()) {
    const D = L.Daily;
    const ln = D ? D.learner(s, sid) : null;
    const days = weekDays(now);
    const inWeek = new Set(days);
    const start = weekStart(now).getTime();
    if (id === "daily") return ln ? days.filter((k) => own(ln.days, k) && ln.days[k].sets && ln.days[k].sets[0] && ln.days[k].sets[0].done).length : 0;
    if (id === "chunk") return ln ? ln.sentences.filter((x) => x.chunk && Date.parse(x.at) >= start).length : 0;
    if (id === "speak") {
      const r = s.speak && obj(s.speak[sid]) && obj(s.speak[sid].days) ? s.speak[sid].days : {};
      return days.reduce((n, k) => n + (own(r, k) && obj(r[k]) ? r[k].n || 0 : 0), 0);
    }
    if (id === "practice") return ln ? Object.values(ln.review || {}).filter((r) => Date.parse(r.last) >= start).length : 0;
    if (id === "tour") {
      const d = s.aiTour && obj(s.aiTour[sid]) && obj(s.aiTour[sid].done) ? s.aiTour[sid].done : {};
      return Object.values(d).filter((k) => inWeek.has(k)).length;
    }
    if (id === "games") return playedThisWeek(s, sid, now).size;
    return 0;
  }
  // 最近兩週有沒有用過（沒用過的功能優先當任務）
  function usedLately(s, sid, id, now) {
    const D = L.Daily;
    const ln = D.learner(s, sid);
    const since = now.getTime() - 14 * 86400000;
    if (id === "chunk") return Boolean(ln && ln.sentences.some((x) => x.chunk && Date.parse(x.at) >= since));
    if (id === "speak") {
      const r = s.speak && obj(s.speak[sid]) && obj(s.speak[sid].days) ? s.speak[sid].days : {};
      return Object.keys(r).some((k) => Date.parse(k + "T00:00:00") >= since);
    }
    if (id === "tour") return false;
    return true;
  }
  // 這一週該有哪三個任務（還沒記下時才挑）。fresh 有值時不管記下的，重新挑
  function plan(s, sid, now = new Date()) {
    const D = L.Daily;
    const ln = D.learner(s, sid);
    const tourLeft = L.AiTour ? L.AiTour.count(s, sid) < L.AiTour.MAX : false;
    const hasChunks = Boolean(
      ln &&
        (pool(s, sid, now, 10) || []).some((w) => Array.isArray(w.entry.chunks) && w.entry.chunks.length),
    );
    const ok = FEATURE.filter((id) => (id !== "tour" || tourLeft) && (id !== "chunk" || hasChunks));
    const fresh = ok.filter((id) => !usedLately(s, sid, id, now));
    const pickFromList = fresh.length ? fresh : ok;
    // 同一週、同一個人挑到的一樣（不會重新整理就換）
    const seed = Array.from(sid + dayKey(weekStart(now))).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    const feature = pickFromList[seed % pickFromList.length] || "practice";
    return ["daily", feature, "games"];
  }
  // 這一週的任務和進度：{ week, list: [{ id, title, goal, n, done, icon, href, unit }], done（三個都完成）, stamped }
  function quests(s, sid, now = new Date()) {
    const r = mine(s, sid);
    const week = dayKey(weekStart(now));
    const q = r && obj(r.quests) && r.quests.week === week && Array.isArray(r.quests.list) ? r.quests : null;
    const ids = q ? q.list : plan(s, sid, now);
    const list = ids.map((id) => {
      const def = QUESTS[id];
      const n = progress(s, sid, id, now);
      return { id, title: def.title, goal: def.goal, unit: def.unit, icon: def.icon, href: def.href, n: Math.min(n, def.goal), done: n >= def.goal };
    });
    return { week, list, done: list.every((x) => x.done), stamped: Boolean(q && q.stamped), saved: Boolean(q) };
  }
  // 記下這一週的任務；三個都完成時蓋一個「任務」章（一週一次）。回傳蓋章的結果（沒有蓋時是 null）
  function settle(s, sid, now = new Date()) {
    if (!L.Daily || !L.Daily.learner(s, sid)) return null;
    const cur = quests(s, sid, now);
    const r = ensure(s, sid);
    if (!cur.saved) r.quests = { week: cur.week, list: cur.list.map((x) => x.id), stamped: false };
    if (cur.done && !r.quests.stamped) {
      r.quests.stamped = true;
      return L.Stamps ? L.Stamps.award(s, sid, "quest", now) : null;
    }
    return null;
  }

  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：小遊戲紀錄" + m);
    };
    if (!obj(v)) bad("格式");
    for (const [sid, r] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!obj(r)) bad("格式");
      if (r.days !== undefined) {
        if (!obj(r.days) || Object.keys(r.days).length > MAX_DAYS) bad("日子");
        for (const [k, list] of Object.entries(r.days)) {
          if (!isDay(k) || !Array.isArray(list) || !list.length || list.length > IDS.length) bad("日子");
          if (new Set(list).size !== list.length || list.some((x) => !IDS.includes(x))) bad("遊戲種類");
        }
      }
      if (r.best !== undefined) {
        if (!obj(r.best)) bad("最好成績");
        for (const [k, n] of Object.entries(r.best)) if (!own(BEST, k) || !Number.isInteger(n) || n < 0 || n > BEST[k]) bad("最好成績");
      }
      if (r.quests !== undefined) {
        const q = r.quests;
        if (!obj(q) || !isDay(q.week) || !Array.isArray(q.list) || q.list.length !== 3 || typeof q.stamped !== "boolean") bad("每週任務");
        if (new Set(q.list).size !== 3 || q.list.some((x) => !QUEST_IDS.includes(x))) bad("每週任務");
      }
    }
    return v;
  }

  L.Games = {
    GAMES,
    IDS,
    gamesFor,
    N,
    BEST,
    LOWER_BETTER,
    QUESTS,
    KIND_NAME,
    pool,
    scope,
    pickFrom,
    zhParts,
    zhOverlap,
    clueZh,
    battleSet,
    riddle,
    riddleCheck,
    shape,
    familyRound,
    familyGame,
    memory,
    spotRound,
    spotZh,
    sharedRun,
    sharesWord,
    spot,
    listen,
    spellable,
    scramble,
    tilesCheck,
    letters: lettersGame,
    picture,
    pictureCount,
    splitWord,
    chunksUnique,
    chunks,
    flash,
    survival,
    finish,
    best,
    playedThisWeek,
    weekStart,
    progress,
    plan,
    quests,
    settle,
    validateStore,
  };
})(typeof window !== "undefined" ? window : globalThis);
