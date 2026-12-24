(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 單字庫＋題庫：
  // - 單字本（set）由 ChatGPT 讀課本照片整理，每個字有中文、英文解釋、例句與干擾選項。
  // - 題目在本機依單字即時產生（6 種題型），每次選項順序都重新打亂。
  // - 每位學生對每個字有自己的熟練度（Leitner 分級），錯的字會回到錯題本，要再答對兩次（第二次在隔天以後）才離開。
  const SCHEMA = "vocab-1.0";
  const MAX_WORDS = 300;
  const MAX_SETS = 200;
  const MAX_RECORDS = 5000;
  const BOXES = [0, 1, 2, 4, 7, 14]; // 各級答對後隔幾天再考
  const MASTERED = 4; // 第 4 級以上算熟練（至少隔一週還記得）
  const TYPES = ["en2def", "def2en", "zh2en", "cloze", "listen", "spell"];
  const TITLES = {
    en2def: "看單字，選出正確的解釋",
    def2en: "看英文解釋，選出單字",
    zh2en: "看中文，選出正確的英文",
    cloze: "選出適合填入空格的單字",
    listen: "聽發音，選出你聽到的單字",
    spell: "看中文，拼出英文單字",
    // 這兩種是自己選考法的時候才有（js/word-test.js）；照熟練度出題只出 TYPES 裡的題型
    en2zh: "看英文，選出中文意思",
    recall: "看英文解釋，拼出單字",
  };
  const LEVELS = {
    A: "簡單英文（適合國小）",
    B: "英英字典程度（適合國中以上）",
  };
  const WORD_RE = /^[A-Za-z](?:[A-Za-z .'-]*[A-Za-z.])?$/;
  const obj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  const date = (x) => typeof x === "string" && Number.isFinite(Date.parse(x));
  const clean = (x) => String(x).normalize("NFC").replace(/\s+/g, " ").trim();
  const cleanWord = (x) =>
    String(x)
      .normalize("NFKC")
      .replace(/[’‘`]/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  const norm = (word) => cleanWord(word).toLowerCase();
  // 紀錄用的鍵加上前綴，避免 constructor、prototype 這類英文字和 JavaScript 內建名稱衝突。
  const key = (word) => "w:" + norm(word);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const fail = (errors) => ({ ok: false, value: null, errors, unclear: [] });

  // ---------- 核對單字清單 ----------
  // 比對用的寬鬆寫法：不分大小寫、去掉重音符號（café）、各種連字號和撇號視為相同、去掉句點（Mr.／a.m.）；
  // AI 抄下的單子或家長打的字多了編號、詞性、音標、中文說明或括號時（(be) good at），也略過這些部分。
  const POS_WORDS = "n|v|vt|vi|adj|adv|prep|pron|conj|int|interj|phr|num|aux|det";
  const POS_GROUP = "(?:" + POS_WORDS + ")\\.?(?:\\s*/\\s*(?:" + POS_WORDS + ")\\.?)*";
  const POS_IN_PARENS = new RegExp("\\(\\s*" + POS_GROUP + "\\s*\\)", "gi");
  const POS_AT_START = new RegExp("^(?:" + POS_WORDS + ")\\.(?:\\s*/\\s*(?:" + POS_WORDS + ")\\.)*\\s+", "i");
  const POS_AT_END = new RegExp("\\s+" + POS_GROUP + "$", "i");
  const NUMBERING = /^\s*(?:\(?\d{1,3}[.)、]|\d{1,3}(?=\s)|[-*•·‧●▪]+)\s*/;
  function looseKey(text) {
    let x = String(text)
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[‐-―−]/g, "-")
      .replace(/[’‘`´]/g, "'")
      .replace(/\[[^\]]*\]|\/[^/\s][^/]*\//g, " ")
      .replace(NUMBERING, "")
      .replace(POS_IN_PARENS, " ")
      .replace(/[^\x00-\x7f][\s\S]*$/, "")
      .replace(/[()]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    x = x.replace(POS_AT_START, "").replace(POS_AT_END, "");
    return x
      .toLowerCase()
      .replace(/\./g, "")
      .replace(/[^a-z' -]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  // 同一個字的不同寫法：去掉常見字尾後相同（insisted／insist、ceremonies／ceremony、
  // lamenting／lament、stopped／stop、horribly／horrible）。
  function stems(word) {
    const x = String(word).toLowerCase();
    const out = new Set([x]);
    const add = (s) => {
      if (s.length >= 2) out.add(s);
    };
    if (/ie[sd]$/.test(x)) add(x.slice(0, -3) + "y");
    if (x.endsWith("es")) add(x.slice(0, -2));
    if (x.endsWith("s")) add(x.slice(0, -1));
    if (x.endsWith("ed")) {
      add(x.slice(0, -2));
      add(x.slice(0, -1));
    }
    if (x.endsWith("ing")) {
      add(x.slice(0, -3));
      add(x.slice(0, -3) + "e");
    }
    if (x.endsWith("ly")) {
      add(x.slice(0, -2));
      add(x.slice(0, -2) + "le");
    }
    if (x.endsWith("ily")) add(x.slice(0, -3) + "y");
    for (const s of Array.from(out)) if (/([b-df-hj-np-tv-z])\1$/.test(s)) add(s.slice(0, -1));
    return out;
  }
  // 拼法只差 max 個字母以內（逐列計算，超過就提早停）。
  function near(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return false;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return false;
      prev = cur;
    }
    return prev[b.length] <= max;
  }
  // 比對兩份單字清單：少了哪些字、多了哪些字，以及哪些字被改了寫法。
  // changed 的每一項是 [原本的寫法, 單字本的寫法, "form"（同一個字的不同形式）或 "spelling"（拼法只差一兩個字母）]。
  function diffWords(expected, got) {
    const pack = (list) => {
      const seen = new Set(),
        out = [];
      for (const w of list) {
        const k = looseKey(w);
        if (!k || seen.has(k)) continue;
        seen.add(k);
        out.push({ w: String(w).trim(), k });
      }
      return out;
    };
    const want = pack(expected),
      have = pack(got);
    const inHave = new Set(have.map((x) => x.k)),
      inWant = new Set(want.map((x) => x.k));
    let missing = want.filter((x) => !inHave.has(x.k));
    let extra = have.filter((x) => !inWant.has(x.k));
    // 一行打了好幾個字（dentist artist chef）：每個字都在單字本裡，就不算少了
    missing = missing.filter((x) => {
      const parts = x.k.split(" ");
      if (parts.length < 2 || !parts.every((p) => inHave.has(p))) return true;
      extra = extra.filter((e) => !parts.includes(e.k));
      return false;
    });
    const changed = [];
    // 兩份清單差很多時不逐一配對（只列出少了、多了），避免大量比對讓畫面卡住
    if (missing.length * extra.length <= 20000) {
      const cache = new Map();
      const stemsOf = (k) => {
        if (!cache.has(k)) cache.set(k, stems(k));
        return cache.get(k);
      };
      const sameWord = (a, b) => {
        const sa = stemsOf(a);
        for (const s of stemsOf(b)) if (sa.has(s)) return true;
        return false;
      };
      for (const m of missing.slice()) {
        let how = "form";
        let i = extra.findIndex((e) => sameWord(m.k, e.k));
        if (i < 0) {
          how = "spelling";
          i = extra.findIndex((e) => Math.min(m.k.length, e.k.length) >= 5 && near(m.k, e.k, 2));
        }
        if (i < 0) continue;
        changed.push([m.w, extra[i].w, how]);
        missing.splice(missing.indexOf(m), 1);
        extra.splice(i, 1);
      }
    }
    return { missing: missing.map((x) => x.w), extra: extra.map((x) => x.w), changed };
  }
  // AI 抄下的單子（listed）和整理好的單字（words）。只有「同一個字被改成別的形式」
  // （insisted → insist）才算錯誤、請 AI 修正；其他對不上的地方（少了、多了、拼法差一點）
  // 只提醒家長，不擋住存檔。修正時不會再附上照片，所以說明不假設哪一邊才對。
  function listedCheck(listed, words, unclear) {
    const skip = new Set(unclear.map(looseKey));
    const diff = diffWords(listed.filter((w) => !skip.has(looseKey(w))), words);
    const at = (w) => words.findIndex((x) => looseKey(x) === looseKey(w)) + 1;
    const errors = [],
      notes = [];
    for (const [a, b, how] of diff.changed) {
      const printed = WORD_RE.test(cleanWord(a)) ? cleanWord(a) : looseKey(a);
      if (how === "form" && WORD_RE.test(printed))
        errors.push(
          `第 ${at(b)} 個字：AI 抄下的單子（listed）是 ${printed}，單字本（words）卻寫成 ${b}。兩邊要一致，而且要和單子上印的拼法一樣（不要改成原形、單複數或時態），例句和干擾選項也要跟著這個寫法。`,
        );
      else notes.push(`AI 抄下的是 ${printed}，單字本寫成 ${b}，請對照單子確認拼法。`);
    }
    if (diff.missing.length)
      notes.push(`AI 從單子抄下了 ${diff.missing.join("、")}，單字本裡卻沒有。要學的話，存檔後可以在單字表新增。`);
    if (diff.extra.length)
      notes.push(`單字本裡的 ${diff.extra.join("、")} 不在 AI 抄下的單子上，請對照單子確認。`);
    return { errors, notes };
  }
  // 家長自己打的單字（一行一個，或用逗號、頓號分開；前後可以有編號、詞性、音標或中文）。
  // 取出每一項的英文，整理好之後拿來核對 AI 有沒有少字、多字或改了寫法。
  // 「Testing Words」「Spelling List:」這類標題和看不懂的行會略過；大部分都看不懂時回傳 null，不核對。
  const HEADING = /^(?:[a-z]+ )?(?:words?|vocabulary|vocab|list|spelling|word bank|word list)(?: list)?$/i;
  const POS_ONLY = new RegExp("^(?:" + POS_WORDS + ")$", "i");
  function typedWords(text) {
    const items = String(text || "")
      .normalize("NFKC")
      .split(/[\n\r,;、|\t]+/)
      .map((s) => s.replace(NUMBERING, "").replace(POS_AT_START, "").trim())
      .filter(Boolean);
    if (!items.length || items.length > MAX_WORDS * 2) return null;
    const words = [];
    let skipped = 0;
    for (const item of items) {
      // 「T-shirt - T恤」「dentist: 牙醫」：前後有空格的連字號、冒號、等號是分隔，後面是說明
      const sep = item.search(/\s+[-–—=]\s+|[:：=]/);
      const left = sep >= 0 ? item.slice(0, sep) : item;
      const head = (left.match(/^[A-Za-z][A-Za-z '’.-]*/) || [""])[0];
      const rest = (left.slice(head.length) + (sep >= 0 ? item.slice(sep) : "")).trim();
      const word = cleanWord(head.trim().replace(POS_AT_END, "").replace(/[\s.'’-]+$/, ""));
      // 標題（Testing Words）和單獨的詞性欄（從表格貼上時的 v、adj）略過
      if (word && (HEADING.test(word) || POS_ONLY.test(word))) continue;
      const ok =
        word &&
        word.length <= 60 &&
        word.split(" ").length <= 4 &&
        WORD_RE.test(word) &&
        (!rest || /^(?:[(\[/\-–—:：=]|[^\x00-\x7F])/.test(rest));
      if (ok) words.push(word);
      else skipped++;
    }
    if (!words.length || skipped > words.length) return null;
    const seen = new Set();
    return words.filter((w) => {
      const k = looseKey(w);
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  function validateSet(d) {
    const e = [];
    if (!obj(d)) return fail(["單字本必須是物件"]);
    if (d.schema_version !== SCHEMA)
      e.push("schema_version 必須是 " + SCHEMA);
    const set = obj(d.set) ? d.set : null;
    if (!set) e.push("缺少 set（單字本名稱與年級）");
    const title = set && typeof set.title === "string" ? clean(set.title) : "";
    const grade = set && typeof set.grade === "string" ? clean(set.grade) : "";
    if (!title || title.length > 100) e.push("單字本名稱必須是 1 至 100 字");
    if (!grade || grade.length > 50) e.push("年級必須是 1 至 50 字");
    const level = set && set.level !== undefined ? set.level : "A";
    if (!own(LEVELS, level)) e.push("解釋難度必須是 A 或 B");
    if (!Array.isArray(d.words) || !d.words.length || d.words.length > MAX_WORDS) {
      e.push(`單字表必須有 1 至 ${MAX_WORDS} 個單字`);
      return fail(e);
    }
    const seen = new Map();
    const words = d.words.map((w, i) => {
      const shown =
        obj(w) && typeof w.word === "string" && w.word.trim()
          ? `（${cleanWord(w.word).slice(0, 40)}）`
          : "";
      const label = `第 ${i + 1} 個單字${shown}`;
      if (!obj(w)) {
        e.push(label + "必須是物件");
        return null;
      }
      const word = typeof w.word === "string" ? cleanWord(w.word) : "";
      if (!word || word.length > 60 || !WORD_RE.test(word))
        e.push(
          label +
            "：英文單字只能有英文字母、空格、連字號、撇號或句點，最多 60 字",
        );
      else if (seen.has(norm(word)))
        e.push(label + `：和第 ${seen.get(norm(word)) + 1} 個單字重複`);
      else seen.set(norm(word), i);
      const pos =
        w.pos === undefined || w.pos === null
          ? ""
          : typeof w.pos === "string"
            ? clean(w.pos)
            : null;
      if (pos === null || pos.length > 20) e.push(label + "：詞性最多 20 字");
      const zh = typeof w.zh === "string" ? clean(w.zh) : "";
      if (!zh || zh.length > 100) e.push(label + "：中文意思必須是 1 至 100 字");
      const definition =
        typeof w.definition === "string" ? clean(w.definition) : "";
      if (!definition || definition.length > 400)
        e.push(label + "：英文解釋必須是 1 至 400 字");
      const example = typeof w.example === "string" ? clean(w.example) : "";
      if (!example || example.length > 400)
        e.push(label + "：例句必須是 1 至 400 字");
      const exampleZh =
        w.example_zh === undefined || w.example_zh === null
          ? ""
          : typeof w.example_zh === "string"
            ? clean(w.example_zh)
            : null;
      if (exampleZh === null || exampleZh.length > 400)
        e.push(label + "：例句翻譯最多 400 字");
      const list =
        w.distractors === undefined || w.distractors === null ? [] : w.distractors;
      const distractors = [];
      if (!Array.isArray(list) || list.length > 4)
        e.push(label + "：干擾選項最多 4 個");
      else
        list.forEach((x, j) => {
          const dl = `${label}的第 ${j + 1} 個干擾選項`;
          if (!obj(x)) {
            e.push(dl + "必須是物件");
            return;
          }
          const dw = typeof x.word === "string" ? cleanWord(x.word) : "";
          const dd = typeof x.definition === "string" ? clean(x.definition) : "";
          const dz =
            x.zh === undefined || x.zh === null
              ? ""
              : typeof x.zh === "string"
                ? clean(x.zh)
                : null;
          if (!dw || dw.length > 60 || !WORD_RE.test(dw))
            e.push(dl + "：英文單字格式不正確");
          else if (word && norm(dw) === norm(word))
            e.push(dl + "：不能和答案是同一個字");
          else if (distractors.some((o) => norm(o.word) === norm(dw)))
            e.push(dl + "：和其他干擾選項重複");
          if (!dd || dd.length > 400) e.push(dl + "：英文解釋必須是 1 至 400 字");
          else if (dd.toLowerCase() === definition.toLowerCase())
            e.push(dl + "：解釋不能和答案一樣");
          if (dz === null || dz.length > 100) e.push(dl + "：中文最多 100 字");
          distractors.push({ word: dw, zh: dz || "", definition: dd });
        });
      return {
        id: "w" + (i + 1),
        word,
        pos: pos || "",
        zh,
        definition,
        example,
        example_zh: exampleZh || "",
        distractors,
      };
    });
    const unclear = Array.isArray(d.unclear)
      ? d.unclear
          .filter((x) => typeof x === "string" && x.trim())
          .map(clean)
          .slice(0, 100)
      : [];
    // listed（選填）：AI 照單子抄下的清單，用來發現 AI 改了字（insisted 被改成原形 insist）。
    // 格式不對時略過，不擋住存檔；存下來的單字本不保留 listed。
    const listed = Array.isArray(d.listed)
      ? d.listed.filter((x) => typeof x === "string" && x.trim()).slice(0, MAX_WORDS * 2)
      : [];
    let notes = [];
    if (listed.length) {
      const check = listedCheck(
        listed,
        words.map((w) => (w ? w.word : "")).filter(Boolean),
        unclear,
      );
      e.push(...check.errors);
      notes = check.notes;
    }
    if (e.length) return fail(e);
    // 照 listed（單子上的順序）排列；listed 裡找不到的字，照原本的順序放在後面
    let ordered = words;
    if (listed.length) {
      const place = new Map();
      listed.forEach((w, i) => {
        const k = looseKey(w);
        if (k && !place.has(k)) place.set(k, i);
      });
      const rank = (w) => (place.has(looseKey(w.word)) ? place.get(looseKey(w.word)) : Infinity);
      ordered = words
        .map((w, i) => ({ w, i }))
        .sort((a, b) => rank(a.w) - rank(b.w) || a.i - b.i)
        .map(({ w }, i) => ({ ...w, id: "w" + (i + 1) }));
    }
    return {
      ok: true,
      value: { schema_version: SCHEMA, set: { title, grade, level }, words: ordered },
      unclear,
      notes,
      errors: [],
    };
  }
  // 解析 ChatGPT 的回答：前後文字、程式碼框都略過；採用第一個能通過檢查的內容，
  // 都不通過時回報「最像單字本」且錯誤最少的那一份。
  function parseSet(text) {
    try {
      const { values, error } = L.Validator.parseCandidates(text);
      if (!values.length) throw error || Error("找不到可讀取的資料");
      let best = null,
        rank = null;
      for (const value of values) {
        const r = validateSet(value);
        if (r.ok)
          return {
            ok: true,
            // balance：干擾選項的長短有沒有偏差（預覽時提醒家長，見 lengthBias）
            value: {
              document: r.value,
              unclear: r.unclear,
              notes: r.notes,
              balance: { word: lengthBias(r.value.words, "word"), definition: lengthBias(r.value.words, "definition") },
            },
            errors: [],
          };
        const score = [obj(value) && "words" in value ? 0 : 1, r.errors.length];
        if (!best || score[0] < rank[0] || (score[0] === rank[0] && score[1] < rank[1])) {
          best = r;
          rank = score;
        }
      }
      return { ok: false, value: null, errors: best.errors };
    } catch (e) {
      return { ok: false, value: null, errors: ["無法讀取單字本：" + e.message] };
    }
  }

  // ---------- 題目 ----------
  function rng(seed = Date.now()) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function sample(list, n, random) {
    if (list.length <= n * 3) return shuffle(list, random);
    const picked = new Set();
    for (let tries = 0; picked.size < n * 3 && tries < n * 30; tries++)
      picked.add(Math.floor(random() * list.length));
    return Array.from(picked, (i) => list[i]);
  }
  // 比對用：特殊符號跳脫、空格可多可少、直撇號也對得到彎撇號（o'clock／o’clock）。
  const escapeWord = (word) =>
    word
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/ /g, "\\s+")
      .replace(/'/g, "['’‘`]");
  // 依詞性決定要比對哪些變化：名詞加 s，動詞加 s／ed／ing，形容詞加 er／est，
  // 副詞、介系詞、代名詞等不變化。沒有詞性或看不懂時，比對名詞和動詞的變化。
  function kindsOf(pos) {
    // 代名詞、助動詞裡的「名」「動」不算名詞、動詞
    const p = String(pos || "")
      .toLowerCase()
      .replace(/代名詞?/g, "代")
      .replace(/助動詞?/g, "助");
    const kinds = new Set();
    if (/\bn\b|名/.test(p)) kinds.add("n");
    if (/\bv[it]?\b|動/.test(p)) kinds.add("v");
    if (/adj|\ba\b|形容/.test(p)) kinds.add("adj");
    if (kinds.size) return kinds;
    return /\bad\b|adv|prep|pron|conj|det|int|art|num|aux|modal|abbr|副|介|代|連|冠|感|數|助|縮/.test(p)
      ? kinds
      : null;
  }
  // 一個英文字和它常見的規則變化：kangaroos、boxes、butterflies、jumped、baked、studied、
  // stopped、jumping、baking、running、bigger、happiest。少於 3 個字母或含符號的字只比對原形，
  // 避免把 his（hi）、used（us）這類別的字當成變化。不規則變化（went、mice）不處理。
  function wordForms(w, kinds) {
    const forms = new Set([w]);
    if (!/^[A-Za-z]{3,}$/.test(w) || (kinds && !kinds.size)) return Array.from(forms);
    const noun = !kinds || kinds.has("n");
    const verb = !kinds || kinds.has("v");
    const adj = Boolean(kinds && kinds.has("adj"));
    const x = w.toLowerCase();
    const stem = w.slice(0, -1);
    const last = x.slice(-1);
    const vowel = (c) => c !== "" && "aeiou".includes(c);
    const consonantY = /[^aeiou]y$/.test(x);
    // 單音節、子音＋單一母音＋子音結尾（stop、run、big）：加 ed、ing、er、est 時重複最後一個字母
    const double =
      !vowel(last) &&
      !"wxy".includes(last) &&
      vowel(x.slice(-2, -1)) &&
      !vowel(x.slice(-3, -2)) &&
      (x.match(/[aeiou]+/g) || []).length === 1;
    const plus = (end) =>
      consonantY ? stem + "i" + end : double ? w + w.slice(-1) + end : w + end;
    if (noun || verb) {
      if (/(s|x|z|ch|sh|o)$/.test(x)) forms.add(w + "es");
      forms.add(consonantY ? stem + "ies" : w + "s");
    }
    if (verb) {
      // e 結尾加 d（baked、agreed）；三個字母的 ee 字不加，避免 see → seed、fee → feed
      if (x.endsWith("e")) {
        if (!/^[a-z]ee$/.test(x)) forms.add(w + "d");
      } else forms.add(plus("ed"));
      if (x.endsWith("ie")) forms.add(w.slice(0, -2) + "ying");
      else if (/[^e]e$/.test(x)) forms.add(stem + "ing");
      else forms.add(double ? w + w.slice(-1) + "ing" : w + "ing");
    }
    if (adj) {
      if (x.endsWith("e")) {
        forms.add(w + "r");
        forms.add(w + "st");
      } else {
        forms.add(plus("er"));
        forms.add(plus("est"));
      }
    }
    return Array.from(forms);
  }
  // 片語：第一個字或最後一個字變化（looked after、ice creams）。
  // 單子上的寫法不是原形時（insisted、lamenting、ceremonies），推回原形（insist、lament、ceremony），
  // 出題時一樣遮住。只處理不容易認錯的變化：動詞的 s／ed／ing，名詞的 ies、es 複數；
  // 副詞的 ly（hardly ≠ hard）、名詞一般的 s（goods ≠ good）、形容詞（willing ≠ will）都不推。
  // 4 個字母以上才算，避免 news → new 這種巧合。
  function baseForms(word, kinds) {
    const x = norm(word);
    const out = new Set();
    const add = (s) => {
      if (s.length >= 4 && s !== x) out.add(s);
    };
    const noun = !kinds || kinds.has("n"),
      verb = !kinds || kinds.has("v");
    if (noun || verb) {
      if (x.endsWith("ies")) {
        add(x.slice(0, -3) + "y");
        add(x.slice(0, -1));
      } else if (/(?:s|x|z|ch|sh)es$/.test(x)) {
        add(x.slice(0, -2));
        add(x.slice(0, -1));
      } else if (verb && /[^s]s$/.test(x)) add(x.slice(0, -1));
    }
    if (verb) {
      if (x.endsWith("ied")) add(x.slice(0, -3) + "y");
      else if (x.endsWith("ed")) {
        add(x.slice(0, -2));
        add(x.slice(0, -1));
      }
      if (x.endsWith("ing")) {
        add(x.slice(0, -3));
        add(x.slice(0, -3) + "e");
      }
      for (const s of Array.from(out)) if (/([b-df-hj-np-tv-z])\1$/.test(s)) add(s.slice(0, -1));
    }
    return Array.from(out);
  }
  // 單一個字時，原形和它的變化也算（insisted 的解釋裡出現 insist 一樣遮住）。
  function formsPattern(word, pos) {
    const kinds = kindsOf(pos);
    const any = (w) => "(?:" + wordForms(w, kinds).map(escapeWord).join("|") + ")";
    const parts = word.split(" ");
    if (parts.length === 1) {
      const list = new Set(wordForms(word, kinds));
      for (const s of baseForms(word, kinds)) wordForms(s, kinds).forEach((f) => list.add(f));
      return "(?:" + Array.from(list).map(escapeWord).join("|") + ")";
    }
    const fixed = (list) => list.map(escapeWord).join("\\s+");
    return (
      "(?:" +
      any(parts[0]) + "\\s+" + fixed(parts.slice(1)) +
      "|" +
      fixed(parts.slice(0, -1)) + "\\s+" + any(parts[parts.length - 1]) +
      ")"
    );
  }
  const hasForm = (text, word, pos) =>
    new RegExp("(^|[^A-Za-z])" + formsPattern(word, pos) + "(?![A-Za-z])", "i").test(text);
  // 解釋裡如果提到這個字，出題時遮住，避免一看就知道答案（作答後仍顯示完整解釋）。
  function hideWord(text, word, pos) {
    const re = new RegExp("(^|[^A-Za-z])" + formsPattern(word, pos) + "(?![A-Za-z])", "gi");
    return String(text).replace(re, (m, pre) => pre + "____");
  }
  // 例句中找出這個單字（大小寫不拘、整個字相同），回傳挖空前後的文字。
  // 出填空題時（unique）若句子裡還有這個字（或它的變化，例如 kangaroos），就不挖空（否則等於送出答案）。
  function clozeParts(example, word, unique = true, pos = "") {
    const re = new RegExp("(^|[^A-Za-z])(" + escapeWord(word) + ")(?![A-Za-z])", "gi");
    const m = re.exec(example);
    if (!m) return null;
    const start = m.index + m[1].length,
      end = start + m[2].length;
    const parts = {
      before: example.slice(0, start),
      answer: example.slice(start, end),
      after: example.slice(end),
    };
    if (unique && (hasForm(parts.before, word, pos) || hasForm(parts.after, word, pos))) return null;
    return parts;
  }
  const sameText = (v) => clean(v).toLowerCase();
  // ---------- 選項的長短（2026-12-09） ----------
  // AI 出的干擾選項常常比答案短（kangaroo 配 emu、frog），孩子挑最長的就猜得到。一本單字本裡，
  // 答案是四個選項中「唯一最長」或「唯一最短」的字，平均只該占四分之一；占到一半以上就算長短有偏差（skew：long／short）。
  // 沒有一面倒也可能洩漏（同一天第二版）：四成的答案最長，挑最長的還是多答對十幾個百分點；
  // 每個字的干擾選項都「有長有短」時，答案總是在中間（middle），挑中間的就猜得到。所以再照三個機器人
  // （挑最長、挑最短、挑中間；一樣長的隨機排）平均能比亂猜多答對多少來判斷，超過 LEAK 也算偏差。
  // field：word（看中文選英文、看解釋選單字、填空、聽力的選項）或 definition（看單字選解釋的選項）。
  // 見 docs/shortcut-2026-12-09.md。
  const SKEW = 0.5;
  const LEAK = 0.05;
  const text = (x) => (typeof x === "string" ? clean(x) : "");
  // 一題裡三個機器人各自挑中答案的機會：[挑最長, 挑最短, 挑中間]。一樣長的字排在一起時，誰在前面是隨機的。
  function botOdds(mine, others) {
    const all = [mine, ...others],
      n = all.length;
    const top = Math.max(...all),
      low = Math.min(...all);
    const long = mine === top ? 1 / all.filter((x) => x === top).length : 0;
    const short = mine === low ? 1 / all.filter((x) => x === low).length : 0;
    const below = others.filter((x) => x < mine).length,
      same = others.filter((x) => x === mine).length;
    let inMid = 0;
    for (let pos = below; pos <= below + same; pos++) if (pos >= 1 && pos <= n - 2) inMid += 1;
    const mid = n > 2 ? inMid / (same + 1) / (n - 2) : 0;
    return [long, short, mid];
  }
  function lengthBias(words, field = "word") {
    let n = 0,
      chance = 0;
    const long = [],
      short = [],
      odds = [0, 0, 0];
    for (const w of words || []) {
      if (!obj(w) || !Array.isArray(w.distractors)) continue;
      const mine = text(w[field]).length;
      const others = w.distractors.map((d) => (obj(d) ? text(d[field]).length : 0)).filter((x) => x > 0);
      if (!mine || others.length < 2) continue;
      n += 1;
      if (mine > Math.max(...others)) long.push(w.word);
      else if (mine < Math.min(...others)) short.push(w.word);
      botOdds(mine, others).forEach((p, i) => (odds[i] += p));
      chance += 1 / (others.length + 1);
    }
    const most = Math.max(long.length, short.length);
    let skew = n >= 4 && most >= n * SKEW ? (long.length >= short.length ? "long" : "short") : "";
    if (!skew && n >= 8) {
      const gain = odds.map((x) => (x - chance) / n);
      const lead = gain.indexOf(Math.max(...gain));
      if (gain[lead] > LEAK) skew = ["long", "short", "middle"][lead];
    }
    return { n, longest: long.length, shortest: short.length, skew, words: skew === "long" ? long : skew === "short" ? short : [] };
  }
  // 同一本裡的其他字當干擾選項時：字數要一樣（答案是片語，換上去的也要是片語，不然挑片語就猜得到），
  // 中文意思不能重疊（大的／巨大的），才不會變成第二個答案。詞性、字尾不一樣沒關係：要懂文法才排除得掉，
  // 不是不懂也猜得到的線索；一本單字本裡詞性、字尾一樣的字常常不夠，硬要一樣就找不到更長（更短）的字。
  const zhCore = (z) => text(z).replace(/[（(][^（）()]*[）)]/g, "");
  // 字不一樣、意思差不多的中文（2026-12-24）：同一行的任何兩個，都可能是同一個英文字的翻譯
  // （client／customer 是客戶／顧客、vendor／supplier 是廠商／供應商），放在同一題就有兩個答案。
  // 只列「放在一起真的會吵起來」的；紅茶和綠茶、合約和發票這種該分得出來的，不列。
  const KIN = new Map();
  [
    "客戶 顧客 客人", "供應商 廠商 賣方 賣家", "買方 買家", "合約 契約", "協議 協定", "價格 價錢 價位 售價", "支出 費用 開支 花費", "利潤 獲利 淨利", "營收 收入 營業額", "折扣 優惠",
    "預估 預測 估計", "交期 交貨日期 前置時間", "資料 數據 資訊", "軟體 程式 應用程式", "生意 商業 商務", "公司 企業", "主管 經理 上司 老闆", "員工 職員", "商人 企業家",
    "點心 甜點 甜食 零食 糕點", "杯子 玻璃杯 馬克杯 茶杯", "食材 成分 原料 材料", "美食 美食料理 料理 菜餚", "起司 乳酪", "番茄 西紅柿", "馬鈴薯 洋芋", "飲料 飲品", "米飯 飯", "麵 麵條", "餐廳 餐館 飯館",
    "飯店 旅館 酒店", "房子 房屋 住宅 住家 家", "商店 店家 店鋪", "百貨公司 購物中心 商場", "體育館 健身房", "廁所 洗手間 浴室", "大學 學院", "公寓 大樓 大廈",
    "老師 教師", "醫生 醫師", "警察 員警", "小孩 孩子 兒童", "嬰兒 寶寶", "媽媽 母親", "爸爸 父親", "腳踏車 自行車 單車", "汽車 車子 轎車 車", "公車 巴士", "機車 摩托車", "捷運 地鐵",
    "衣服 服裝 衣物", "褲子 長褲", "快樂 高興 開心 愉快", "難過 傷心 悲傷", "生氣 憤怒 暴怒", "害怕 恐懼", "擔心 憂慮 焦慮", "漂亮 美麗 好看", "聰明 機靈", "大 巨大 龐大", "小 微小", "快 快速 迅速", "慢 緩慢",
    "貴 昂貴", "難 困難 艱難", "容易 簡單", "累 疲倦 疲累 疲勞", "安靜 寧靜", "有名 著名 知名", "重要 關鍵", "奇怪 古怪", "立刻 馬上 立即", "經常 常常 時常", "有時 有時候 偶爾", "也許 可能 或許 大概",
    "突然 忽然", "最後 終於 最終", "說 講 說話 講話", "看 觀看", "買 購買 採購", "賣 販賣 銷售 出售", "幫助 協助 幫忙", "修理 維修", "選擇 挑選 選", "結束 終止 完成", "使用 運用 利用", "改善 改進",
    "增加 提高 提升", "減少 降低", "嘗試 試圖 試", "問題 難題", "想法 主意 點子 看法 意見", "工作 職業", "假期 假日 休假", "旅行 旅遊 旅程", "照片 相片", "比賽 競賽", "答案 解答", "字典 辭典 詞典", "單字 字彙 詞彙 生字",
    "垃圾 廢棄物", "森林 樹林", "海 海洋 大海", "山 高山 山脈", "石頭 岩石", "天氣 氣候", "晚上 夜晚", "早上 上午 早晨", "現在 目前", "錯誤 失誤",
  ].forEach((line, i) => line.split(" ").forEach((w) => KIN.set(w, (KIN.get(w) || []).concat(i))));
  const kin = (t) => KIN.get(t) || KIN.get(t.replace(/[的地]$/, "")) || [];
  // 同一個意思：有一段完全一樣、一個包在另一個裡面（襯衫／女用襯衫），或是上面同一行的
  function zhSame(a, b) {
    const parts = (z) => zhCore(z).split(/[；;、，,／/]/).map((t) => t.trim()).filter(Boolean);
    return parts(a).some((t) => parts(b).some((u) => t.includes(u) || u.includes(t) || kin(t).some((i) => kin(u).includes(i))));
  }
  // 可能太近：再加上「有連續兩個字一樣」。同一本裡隨便補進來的字用這個；AI 給的干擾選項是挑過的，用 zhSame 就好
  // （棒球選手配籃球選手、足球選手，都有「選手」，但是很好的干擾選項）
  function zhNear(a, b) {
    const x = zhCore(a),
      y = zhCore(b);
    if (!x || !y) return false;
    if (zhSame(a, b)) return true;
    const grams = (z) => {
      const ch = Array.from(z.replace(/[^㐀-鿿]/g, ""));
      const out = new Set();
      for (let i = 0; i + 1 < ch.length; i++) out.add(ch[i] + ch[i + 1]);
      return out;
    };
    const gx = grams(x);
    for (const g of grams(y)) if (gx.has(g)) return true;
    return false;
  }
  const tokens = (w) => text(w).split(" ").length;
  function alike(entry, c, field) {
    if (field === "word" && tokens(entry.word) !== tokens(c.word)) return false;
    return !zhNear(entry.zh, c.zh);
  }
  // k：干擾選項裡「不比答案短」的有幾個（0～3）。k = 0 答案最長，k = 3 答案最短，1、2 在中間。
  // 整本書裡 k 是 0、1、2、3 的機會要差不多（各四分之一），挑最長、最短或中間的都猜不到。
  // 書裡最長的幾個字找不到更長的字可以搭配，只能是 k = 0（最短的幾個字也一樣）；所以其他「怎麼排都可以」
  // 的字，就照這些固定的字調整機會，讓整本加起來還是平均。候選和 evened 一樣：自己的 AI 干擾選項，
  // 加上同一本裡字數一樣的字（這裡不比對中文意思，只是估算）。
  function chances(entry, pool, field) {
    const words = [entry, ...pool];
    const lens = words.map((w) => text(w[field]).length);
    const size = words.map((w) => tokens(w.word));
    const like = (i, j) => field !== "word" || size[i] === size[j];
    const fixed = [0, 0, 0, 0];
    let used = 0,
      free = 0;
    words.forEach((w, i) => {
      const ds = Array.isArray(w.distractors) ? w.distractors.map((d) => (obj(d) ? text(d[field]).length : 0)).filter((x) => x > 0) : [];
      const all = ds.concat(lens.filter((_, j) => j !== i && like(i, j)));
      const up = all.filter((l) => l > lens[i]).length;
      const down = all.filter((l) => l < lens[i]).length;
      const lo = Math.max(0, 3 - down),
        hi = Math.min(3, all.length - down);
      if (lo > hi) return;
      used += 1;
      if (lo === 0 && hi === 3 && up >= 3) free += 1;
      else for (let k = lo; k <= hi; k++) fixed[k] += 1 / (hi - lo + 1);
    });
    const even = [0.25, 0.25, 0.25, 0.25];
    if (!free) return even;
    const want = fixed.map((c) => Math.max(0, used / 4 - c) / free);
    const sum = want.reduce((x, y) => x + y, 0);
    return sum > 0 ? want.map((x) => x / sum) : even;
  }
  // 長短有偏差時：先決定 k，再照這個數字挑干擾選項；AI 給的優先，不夠時才用同一本裡「看起來像」答案的字。
  // line：同一本的字誰先拿來補（看解釋選單字，先拿和答案有關係的）
  function evened(entry, field, keyOf, clash, pool, random, line = (list) => list) {
    const size = text(entry[field]).length;
    const seen = new Set([keyOf(entry[field])]);
    const cands = [];
    const add = (c, ai) => {
      const value = obj(c) ? text(c[field]) : "";
      if (!value || clash(c) || (!ai && !alike(entry, c, field))) return;
      const k = keyOf(value);
      if (seen.has(k)) return;
      seen.add(k);
      cands.push(value);
    };
    entry.distractors.forEach((c) => add(c, true));
    // AI 給的有三個和答案一樣長：四個選項一樣長，看長短本來就猜不到，直接用（意思最接近，比換成別的字好）
    const level = cands.filter((v) => v.length === size);
    if (level.length >= 3) return level.slice(0, 3);
    line(shuffle(pool.filter((p) => norm(p.word) !== norm(entry.word)), random)).forEach((c) => add(c, false));
    // 不比答案短的：比較長的優先，一樣長的最後才用（一樣長時，挑最長的人還能用猜的）
    const up = cands.filter((v) => v.length > size);
    const longer = up.concat(cands.filter((v) => v.length === size));
    const rest = cands.filter((v) => v.length < size);
    const lo = Math.max(0, 3 - rest.length),
      hi = Math.min(3, longer.length);
    if (lo > hi) return cands.slice(0, 3);
    let k = lo + Math.floor(random() * (hi - lo + 1));
    if (lo === 0 && hi === 3 && up.length >= 3) {
      const share = chances(entry, pool, field);
      let x = random();
      k = 0;
      while (k < 3 && x >= share[k]) x -= share[k++];
    }
    return [...longer.slice(0, k), ...rest.slice(0, 3 - k)];
  }
  // 出題用的中文：裡面寫了這個英文字本身（例如「應用程式；App」「關鍵績效指標（KPI）」），就拿掉那一段，不然直接看到答案
  function clueZh(zh, word) {
    const z = clean(zh == null ? "" : zh);
    const w = clean(word == null ? "" : word).toLowerCase();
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
  // 看英文選中文的選項：括號裡的說明不寫、只寫第一個意思（單字本的字常常寫兩個意思，AI 給的干擾選項只寫一個，
  // 挑「有分號的那一個」就猜得到）。作答以後才看得到完整的中文
  const zhOption = (zh, word) => {
    const z = clueZh(zh, word);
    return clean((zhCore(z) || z).split(/[；;]/)[0]) || z;
  };
  // 詞性的大類：v.、vt.、vi. 都是動詞
  const posKind = (pos) => {
    const x = String(pos || "").toLowerCase().replace(/[^a-z/]/g, "").split("/")[0];
    return /^v[ti]?$/.test(x) ? "v" : x;
  };
  // 看英文選中文時，意思太近的字不能當干擾選項：中文有重疊，或英文解釋裡就寫著另外那個字（glad：happy about something）
  const sayWord = (text, w, pos) => Boolean(text) && Boolean(w) && hasForm(String(text), w, pos);
  const tooClose = (entry, c, picked) => !c.zh || (picked ? zhSame : zhNear)(entry.zh, c.zh) || sayWord(entry.definition, c.word, c.pos) || sayWord(c.definition, entry.word, entry.pos);
  // 意思差不多的字放在同一題，就有兩個答案：看中文、看解釋、選解釋都一樣（client／customer 的解釋也幾乎一樣）
  const NEAR_TYPES = new Set(["zh2en", "def2en", "en2def"]);
  // 看解釋選單字：這個解釋拿來說另外那個字也通，就不能放在一起。
  // 一種是解釋的開頭就寫著對方（jeans 是 strong cotton pants，pants 的題目就不能有 jeans）；另一種寫不出規則，一組一組列。
  // 冒號前面是題目的字，後面是它的解釋也說得通的字（只寫單方向：snack 的解釋套在 cookie 上也通，反過來不一定）
  const FITS = new Map(
    `temple: church, mosque, shrine
shirt: jacket, sweater, blouse, t-shirt, coat, vest
pants: jeans, trousers, pajamas, leggings
shoe: boot, sneaker, sandal, slipper
jellyfish: octopus, squid
store: shop, mall, bakery, bookstore, supermarket, market, pharmacy
shop: store, mall, market, bakery
at the store: at the supermarket, at the market, at the mall
by car: by taxi, by bus
gym: gymnasium, stadium, sports center
gymnasium: gym, stadium, arena
scientist: chemist, chemists, biologist, physicist, astronomer, researcher
artist: painter, sculptor
horribly: terribly, badly, awfully
terribly: horribly, awfully
rainy: stormy, showery
breezy: windy
chilly: cool, cold
expect: predict, anticipate
anticipate: predict, expect
trophy: medal, prize, ribbon
office: classroom
building: house, school, library
school: classroom, college, kindergarten
snack: cookie, chip, popcorn, nut, candy, cracker, chocolate, biscuit, donut, fruit, sweet
dessert: fruit, cookie, pie, tart, puff, muffin, pancake, waffle, yogurt, cake, pudding, ice cream, jelly, candy, chocolate, sweet, pastry, donut
sweet: candy, chocolate, cookie, donut, cake, jelly, dessert, pudding
pastry: cookie, pie, tart, puff, muffin, cake, donut, biscuit
cake: muffin, cookie, puff, tart, pie, pancake, waffle, pastry, donut
cookie: biscuit, cracker, pastry
pie: tart, pastry
tart: pie, puff, pastry
puff: tart, pastry, pie
bread: toast, biscuit, muffin
toast: bread
beverage: milk, tea, coffee, juice, water, soda, lemonade, smoothie, cocoa
juice: lemonade, smoothie
drink: sip
meal: lunch, dinner, breakfast
money: cash
cash: money
price: cost, fee, payment, expense
cost: price, fee, payment, expense, opex
fee: price, cost, payment, bill
expense: cost, payment, opex, fee
payment: fee, cost, expense
opex: cost, expense
pay: spend
spend: pay
bill: invoice
invoice: bill
quotation: invoice, bill, price, bid, proposal
bid: quotation, tender, proposal
tender: bid
package: shipment
shipment: package
company: store, shop, factory, startup
customer: buyer, client
client: customer, buyer
buyer: customer, client
plan: strategy, proposal, schedule
idea: plan
service: maintenance, cleaning
algorithm: program, code
program: algorithm, code, app, chatbot
code: program, algorithm
app: program, chatbot
model: neural network, large language model, artificial intelligence, ai agent, chatbot
neural network: model, large language model
artificial intelligence: large language model, ai agent, neural network, machine learning, chatbot, model, generative ai, natural language processing, computer vision
machine learning: neural network, artificial intelligence
chatbot: voice assistant, large language model, ai agent
voice assistant: chatbot, ai agent
ai agent: chatbot, voice assistant, robot
robot: self-driving car, ai agent
computer vision: image recognition
image recognition: computer vision
natural language processing: speech recognition, large language model
generative ai: large language model, model
training data: dataset, data, synthetic data
dataset: data, training data, synthetic data
data: dataset, training data`
      .split("\n")
      .map((x) => {
        const [k, v] = x.split(": ");
        return [k, new Set(v.split(", "))];
      }),
  );
  // creature（a living animal or other living thing）配任何動物都通：看對方的解釋是不是在說動物
  const LIVING = /\b(animals?|birds?|insects?|fish)\b/i;
  const opening = (d) => String(d || "").split(/\s+/).slice(0, 5).join(" ");
  const fits = (a, b) => (FITS.get(norm(a.word)) || new Set()).has(norm(b.word)) || (/^(creature|animal)$/.test(norm(a.word)) && LIVING.test(String(b.definition || "")));
  // 說的範圍很大的字：反過來也不能放。題目是水母，選項有「生物」，選生物也不能算錯
  const WIDE = new Set(["creature", "animal", "snack", "dessert", "sweet", "pastry", "beverage", "meal", "store", "shop", "building", "artist", "scientist", "company", "service", "program", "model", "artificial intelligence"]);
  const alsoFits = (entry, c) =>
    fits(entry, c) ||
    (WIDE.has(norm(c.word)) && fits(c, entry)) ||
    sayWord(opening(entry.definition), c.word, c.pos) ||
    sayWord(opening(c.definition), entry.word, entry.pos);
  // 看解釋選單字，同一本的字誰先拿來補：詞性一樣、解釋裡有一樣的字（a soft sea animal… 和 a large desert animal…）排最前面，
  // 再來是詞性一樣的，最後才是別的。題目上就寫著 animal，選項裡只有一個動物就不用想了
  const PLAIN = new Set("that this these those with without your have when where which what who about after before from into onto than then they them their there other another thing things something someone people very more most much many made make makes making used uses using often usually always sometimes like such each every some only also even over under between during through because while being been does done doing take takes give gives goes come comes want wants need needs help helps part parts kind long short large small good great different several same time times first last little high well work works look looks right hard".split(" "));
  const gist = (w) => new Set((String(w.definition || "").toLowerCase().match(/[a-z]{4,}/g) || []).map((x) => x.replace(/s$/, "")).filter((x) => !PLAIN.has(x)));
  function kinFirst(entry) {
    const mine = gist(entry);
    const rank = (w) => (posKind(w.pos) !== posKind(entry.pos) ? 2 : [...gist(w)].some((x) => mine.has(x)) ? 0 : 1);
    return (list) =>
      list
        .map((w, i) => ({ w, i, r: rank(w) }))
        .sort((a, b) => a.r - b.r || a.i - b.i)
        .map((x) => x.w);
  }
  // 選項：正確答案＋干擾選項；不足時從同一本（或整個單字庫）的其他字補，最多 4 個。
  // 會讓題目出現第二個正確答案的候選一律排除：
  // 看中文選英文排除中文意思相同或差不多的字（big／large 都是「大的」；shirt／blouse 是襯衫／女用襯衫），
  // 看解釋選單字排除解釋相同的字，看單字選解釋排除相同的解釋。
  // 填空與聽力優先使用 ChatGPT 給的干擾選項（提示要求換上去不通順、不同音）。
  // 長短有偏差的單字本（見下面的 lengthBias），看中文選英文、看解釋選單字、看單字選解釋改用 evened 挑選項。
  function options(entry, type, pool, random) {
    let others = []; // 看英選中：同一批字全部（換成選項的寫法），詞性一樣的不夠才用
    if (type === "en2zh") {
      // 選項是中文：先換成要顯示的寫法。從同一本補的字，詞性要一樣（動詞配名詞，不懂也刪得掉）；AI 給的已經夠了，就不用別的詞性來湊
      const show = (w) => ({ ...w, zh: zhOption(w.zh, w.word), distractors: Array.isArray(w.distractors) ? w.distractors.map((d) => ({ ...d, zh: zhOption(d.zh, d.word || "") })) : [] });
      const mine = posKind(entry.pos);
      const same = pool.filter((w) => posKind(w.pos) === mine);
      const plenty = entry.distractors.filter((d) => d.zh).length >= 3;
      entry = show(entry);
      others = pool.map(show);
      pool = (plenty || same.length >= 6 ? same : pool).map(show);
    }
    // 沒有 AI 給的干擾選項（每日新字）：解釋的開頭看得出詞性（to…是動詞、a person who…是名詞），選項的詞性要一樣
    if ((type === "def2en" || type === "en2def") && !entry.distractors.length) {
      const same = pool.filter((w) => posKind(w.pos) === posKind(entry.pos));
      if (same.length >= 6) pool = same;
    }
    const field = type === "en2def" ? "definition" : type === "en2zh" ? "zh" : "word";
    const keyOf = (v) => (field === "word" ? norm(v) : sameText(v));
    const ai = new Set(entry.distractors); // AI 挑過的
    const clash = (c) =>
      (type === "en2zh" && tooClose(entry, c, ai.has(c))) ||
      (NEAR_TYPES.has(type) && c.zh && (sameText(c.zh) === sameText(entry.zh) || (ai.has(c) ? zhSame : zhNear)(entry.zh, c.zh))) ||
      (type === "def2en" && (sameText(c.definition) === sameText(entry.definition) || alsoFits(entry, c))) ||
      norm(c.word) === norm(entry.word);
    const strict = type === "cloze" || type === "listen";
    const line = type === "def2en" ? kinFirst(entry) : (list) => list;
    let picks = [];
    if (!strict && entry.distractors.length && lengthBias([entry, ...pool], field).skew)
      picks = evened(entry, field, keyOf, clash, pool, random, line);
    else {
      const used = new Set([keyOf(entry[field])]);
      const take = (c) => {
        const value = c[field];
        if (picks.length >= 3 || !value || clash(c)) return;
        const k = keyOf(value);
        if (used.has(k)) return;
        used.add(k);
        picks.push(value);
      };
      entry.distractors.forEach(take);
      if (!strict || picks.length < 2)
        (type === "def2en" ? line(shuffle(pool, random)) : sample(pool.filter((p) => norm(p.word) !== norm(entry.word)), 3, random)).forEach(take);
    }
    // 看英文選中文：詞性一樣的不夠三個，才用其他的補（A.M. 的解釋裡寫著 noon、midnight，這兩個不能用，就只剩下午）
    if (type === "en2zh" && picks.length < 3) {
      const used = new Set([entry.zh, ...picks].map(sameText));
      for (const c of shuffle(others, random)) {
        if (picks.length >= 3) break;
        if (norm(c.word) === norm(entry.word) || clash(c) || used.has(sameText(c.zh))) continue;
        used.add(sameText(c.zh));
        picks.push(c.zh);
      }
    }
    // 中文選項的「的」：只有答案有「的」（美味可口的／蘋果／前菜），不懂也挑得到，就都不寫
    if (type === "en2zh" && picks.length) {
      const de = (z) => /.的$/.test(z);
      const n = picks.filter(de).length;
      if (de(entry.zh) && !n && posKind(entry.pos) !== "pron") entry = { ...entry, zh: entry.zh.slice(0, -1) };
      else if (!de(entry.zh) && n === picks.length) picks = picks.map((z) => z.slice(0, -1));
    }
    const list = shuffle([entry[field], ...picks], random);
    const answer = list.indexOf(entry[field]);
    // 單子上的字開頭大寫（Insisted）時，選項也都開頭大寫，不會因為大小寫猜到答案
    if (field === "word" && /^[A-Z][a-z]/.test(entry.word))
      return { options: list.map((w) => w.charAt(0).toUpperCase() + w.slice(1)), answer };
    return { options: list, answer };
  }
  function usable(type, entry, pool, speech) {
    if (type === "spell") return true;
    if (type === "recall") return fill(entry.word).need > 0; // 只有一個字母的字（I、a），第一個字母寫好就沒得寫了
    if (type === "listen" && !speech) return false;
    if (type === "cloze" && !clozeParts(entry.example, entry.word, true, entry.pos)) return false;
    return options(entry, type, pool, rng(1)).options.length >= 2;
  }
  function makeQuestion(entry, type, pool, random, extra = {}) {
    if (!usable(type, entry, pool, true)) type = "spell";
    const q = {
      type,
      title: TITLES[type],
      key: key(entry.word),
      word: entry.word,
      pos: entry.pos,
      zh: entry.zh,
      ask: clueZh(entry.zh, entry.word), // 作答前給人看的中文
      definition: entry.definition,
      example: entry.example,
      example_zh: entry.example_zh,
      ...extra,
    };
    // 題目上的解釋遮住這個字；作答後的說明仍用完整的 definition。
    if (type === "def2en" || type === "spell" || type === "recall")
      q.clue = hideWord(entry.definition, entry.word, entry.pos);
    if (type === "spell" || type === "recall") return q;
    Object.assign(q, options(entry, type, pool, random));
    if (type === "en2def") {
      const shown = q.options.map((o) => hideWord(o, entry.word, entry.pos));
      if (new Set(shown.map(sameText)).size === shown.length) q.options = shown;
    }
    if (type === "cloze") q.cloze = clozeParts(entry.example, entry.word, true, entry.pos);
    return q;
  }
  // 聽寫（2026-11-17）：念出這個字（或它的例句），孩子把聽到的寫下來。
  // mode：word（寫單字）或 sentence（寫整句；沒有例句的字改成寫單字）。form 是這個字在例句裡的樣子（例如 kangaroos）。
  function makeDictation(entry, mode, extra = {}) {
    const example = clean(entry.example || "");
    const sentence = mode === "sentence" && example !== "";
    // 例句裡這個字的樣子（可能是變化過的，例如 kangaroos、jumped）
    const found = sentence ? new RegExp("(^|[^A-Za-z])(" + formsPattern(entry.word, entry.pos) + ")(?![A-Za-z])", "i").exec(example) : null;
    return {
      type: "dictate",
      mode: sentence ? "sentence" : "word",
      title: sentence ? "聽寫句子：把聽到的整句寫下來" : "聽寫單字：聽到什麼字就寫什麼字",
      key: key(entry.word),
      word: entry.word,
      pos: entry.pos,
      zh: entry.zh,
      ask: clueZh(entry.zh, entry.word),
      definition: entry.definition,
      example: entry.example,
      example_zh: entry.example_zh,
      say: sentence ? example : entry.word,
      form: found ? found[2] : entry.word,
      ...extra,
    };
  }
  // 依熟練度決定題型：新字先認得，熟了再考拼字。
  function pickType(record, entry, pool, speech, random) {
    const box = record ? record.box : 0;
    const plan =
      box === 0
        ? ["en2def", "zh2en"]
        : box === 1
          ? ["def2en", "zh2en", "listen"]
          : box === 2
            ? ["cloze", "def2en", "listen"]
            : ["spell", "spell", "cloze", "listen"];
    const ok = plan.filter((t) => usable(t, entry, pool, speech));
    if (ok.length) return ok[Math.floor(random() * ok.length)];
    return TYPES.find((t) => usable(t, entry, pool, speech)) || "spell";
  }
  function checkSpelling(input, word) {
    return typeof input === "string" && norm(input) === norm(word);
  }
  // 看英文解釋拼單字：畫面上一格一個字母，每個字的第一個字母先寫好（有字數、有第一個字母，才不會有兩個字都說得通）。
  // 空格、連字號、點也都畫好了，只比字母（T-shirt 寫 tshirt、A.M. 寫 am 都對）。
  const lettersOf = (text) => String(text == null ? "" : text).toLowerCase().replace(/[^a-z]/g, "");
  // 把打的字照順序填進格子。已經寫好的第一個字母，孩子可以跳過，也可以自己再寫一次（從頭寫整個字），兩種都對。
  // 按空格就跳到下一個字（at the moment）；大小寫跟著原來的字（ASAP）。
  // groups：一個字一組的格子；now：下一個字母要填的那一格；over：多打了幾個字母；
  // blank：還沒開始寫；ok：全部寫對；text：他寫的字（給「你寫的是」用）
  function fill(word, typed = "") {
    const put = Array.from(String(typed == null ? "" : typed).toLowerCase().replace(/[^a-z ]/g, ""));
    const all = [];
    cleanWord(word)
      .split(" ")
      .forEach((w, at) => {
        let first = true;
        for (const c of Array.from(w)) {
          if (!/[a-z]/i.test(c)) all.push({ at, c, fixed: true });
          else {
            all.push({ at, c: "", want: c, give: first });
            first = false;
          }
        }
      });
    const run = (double) => {
      const cells = all.filter((x) => !x.fixed).map((x) => ({ ...x, from: x }));
      const low = (i) => (cells[i] ? cells[i].want.toLowerCase() : "");
      let i = 0,
        k = 0;
      for (;;) {
        for (; i < cells.length && cells[i].give; i++) {
          while (put[k] === " ") k++;
          if (k < put.length && put[k] === low(i) && (double || low(i + 1) !== low(i))) k++; // 又寫了一次第一個字母
        }
        if (k >= put.length || i >= cells.length) break;
        if (put[k] === " ") {
          // 這個字寫了一半就按空格：跳到下一個字（剛開始寫、或是只有一個字，就當作沒按）
          k++;
          const next = cells.findIndex((x, j) => j > i && x.at > cells[i].at);
          if (next > 0 && !cells[i - 1].give) i = next;
          continue;
        }
        cells[i].c = cells[i].want === low(i) ? put[k] : put[k].toUpperCase();
        i++;
        k++;
      }
      return { cells, now: i, over: put.slice(k).filter((c) => c !== " ").length };
    };
    // 字本來就是兩個一樣的字母開頭（llama、eel）：先當作他從第二個字母開始寫，寫超過了才知道他是從頭寫
    let r = run(false);
    if (r.over) {
      const again = run(true);
      if (!again.over) r = again;
    }
    const by = new Map(r.cells.map((x, i) => [x.from, { c: x.c, want: x.want, give: x.give, now: i === r.now && !r.over }]));
    const groups = [];
    let last = -1;
    all.forEach((x, i) => {
      const cell = x.fixed ? { c: x.c, fixed: true } : by.get(x);
      (groups[x.at] = groups[x.at] || []).push(cell);
      if (!x.fixed && cell.c) last = i;
    });
    let text = "";
    for (let i = 0; i <= last; i++) {
      const x = all[i];
      if (i && all[i - 1].at !== x.at) text += " ";
      text += x.fixed ? x.c : x.give ? x.want : by.get(x).c;
    }
    const open = r.cells.filter((x) => !x.give);
    return {
      groups,
      letters: r.cells.length,
      need: open.length,
      over: r.over,
      blank: last < 0 && !r.over,
      ok: open.length > 0 && !r.over && open.every((x) => x.c === x.want),
      text: text + (r.over ? put.filter((c) => c !== " ").slice(-r.over).join("") : ""),
    };
  }
  // 拼錯的時候：正確的字裡，哪幾個字母他有寫到（照順序比，少寫一個字母，後面的不會跟著全錯）
  function lettersHit(typed, word) {
    const a = lettersOf(typed),
      b = lettersOf(word);
    const T = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    const hit = new Array(b.length).fill(false);
    let i = 0,
      j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        hit[j++] = true;
        i++;
      } else if (T[i + 1][j] >= T[i][j + 1]) i++;
      else j++;
    }
    return hit;
  }
  // ---------- 熟練度 ----------
  function startOfDay(d) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  // 答對只在「該複習的時候」升級；還沒到複習日就先練，只記下答對，不提早升級，
  // 所以同一天多練幾次不會直接變成熟練。答錯則隨時回到第 0 級。
  // climb = false：這一題比這個字現在該考的簡單（單字測驗自己選考法的時候），答對只記一次，不升級、不改複習日。
  function grade(record, correct, now = new Date(), climb = true) {
    const at = now.toISOString();
    const r = record
      ? { ...record }
      : { box: 0, seen: 0, right: 0, wrong: 0, due: at, last: at, lastResult: false };
    const due = Date.parse(r.due) <= now.getTime();
    r.seen += 1;
    r.last = at;
    r.lastResult = Boolean(correct);
    if (correct) {
      r.right += 1;
      if (!due || !climb) return r;
      r.box = Math.min(BOXES.length - 1, r.box + 1);
      const d = startOfDay(now);
      d.setDate(d.getDate() + BOXES[r.box]);
      r.due = d.toISOString();
    } else {
      r.wrong += 1;
      r.box = 0;
      r.due = at;
      r.lastWrong = at;
    }
    return r;
  }
  const isDue = (r, now = new Date()) => Date.parse(r.due) <= now.getTime();
  // 錯題本：最近一次答錯，或答錯過、還沒連續答對兩次的字。
  const isWrong = (r) => r.wrong > 0 && (r.lastResult === false || r.box < 2);
  function status(r) {
    if (!r) return "new";
    if (r.box >= MASTERED) return "mastered";
    if (isWrong(r)) return "wrong";
    return "learning";
  }

  // ---------- 單字庫 ----------
  function ensure(s) {
    if (!obj(s.vocab)) s.vocab = { sets: [], progress: {} };
    return s.vocab;
  }
  const sets = (s) => (s && obj(s.vocab) ? s.vocab.sets : []);
  function getSet(s, id) {
    const set = sets(s).find((x) => x.id === id);
    if (!set) throw Error("找不到這本單字本");
    return set;
  }
  // 同名時加上（2）、（3）……；太長就先截短，維持 100 字以內。
  function uniqueTitle(s, title, exceptId) {
    const taken = (t) =>
      sets(s).some((x) => x.id !== exceptId && x.document.set.title === t);
    if (!taken(title)) return title;
    for (let n = 2; ; n++) {
      const suffix = "（" + n + "）";
      // 名稱上限 100 字（和 validateSet 一樣用 length 計算）；切的時候不拆開 emoji
      const head = Array.from(title);
      while (head.length && head.join("").trim().length + suffix.length > 100) head.pop();
      const next = head.join("").trim() + suffix;
      if (!taken(next)) return next;
    }
  }
  function addSet(s, document) {
    const r = validateSet(document);
    if (!r.ok) throw Error(r.errors.join("\n"));
    const v = ensure(s);
    if (v.sets.length >= MAX_SETS) throw Error(`最多可以存 ${MAX_SETS} 本單字本`);
    r.value.set.title = uniqueTitle(s, r.value.set.title);
    const set = {
      id:
        "vset-" +
        Date.now().toString(36) +
        "-" +
        Math.random().toString(36).slice(2, 8),
      createdAt: new Date().toISOString(),
      document: r.value,
    };
    v.sets.push(set);
    return set;
  }
  function updateSet(s, id, document) {
    const set = getSet(s, id);
    const r = validateSet(document);
    if (!r.ok) throw Error(r.errors.join("\n"));
    if (r.value.set.title !== set.document.set.title)
      r.value.set.title = uniqueTitle(s, r.value.set.title, id);
    set.document = r.value;
    set.updatedAt = new Date().toISOString();
    return set;
  }
  // 刪除單字本不刪練習紀錄：同一個字之後再加回來，熟練度會接著算。
  function removeSet(s, id) {
    getSet(s, id);
    s.vocab.sets = s.vocab.sets.filter((x) => x.id !== id);
  }
  // 每個字（依拼字）對應到最新一本單字本裡的內容。
  function bankIndex(s) {
    const index = new Map();
    sets(s)
      .slice()
      .sort(
        (a, b) =>
          String(a.updatedAt || a.createdAt).localeCompare(
            String(b.updatedAt || b.createdAt),
          ) || (a.updatedAt ? 1 : 0) - (b.updatedAt ? 1 : 0),
      )
      .forEach((set) =>
        set.document.words.forEach((w) =>
          index.set(key(w.word), { setId: set.id, entry: w }),
        ),
      );
    return index;
  }
  function records(s, studentId) {
    const v = s && obj(s.vocab) ? s.vocab.progress : null;
    return (v && studentId && own(v, studentId) && v[studentId]) || {};
  }
  function recordOf(map, k) {
    return own(map, k) ? map[k] : null;
  }
  function record(s, studentId, k, correct, now = new Date(), climb = true) {
    if (!studentId || !s.students.some((st) => st.id === studentId))
      throw Error("請先選擇是誰在學習");
    const v = ensure(s);
    const map = own(v.progress, studentId)
      ? v.progress[studentId]
      : (v.progress[studentId] = {});
    if (!own(map, k) && Object.keys(map).length >= MAX_RECORDS)
      throw Error("練習紀錄已達上限");
    map[k] = grade(recordOf(map, k), correct, now, climb);
    return map[k];
  }
  function setStats(s, studentId, set, now = new Date()) {
    const map = records(s, studentId);
    const out = { total: 0, new: 0, learning: 0, wrong: 0, mastered: 0, due: 0 };
    const counted = new Set();
    set.document.words.forEach((w) => {
      const k = key(w.word);
      if (counted.has(k)) return;
      counted.add(k);
      out.total += 1;
      const r = recordOf(map, k);
      out[status(r)] += 1;
      if (r && isDue(r, now)) out.due += 1;
    });
    return out;
  }
  function overview(s, studentId, now = new Date()) {
    const map = records(s, studentId);
    const index = bankIndex(s);
    const out = { words: index.size, due: 0, wrong: 0, mastered: 0, practiced: 0 };
    index.forEach((_, k) => {
      const r = recordOf(map, k);
      if (!r) return;
      out.practiced += 1;
      if (isDue(r, now)) out.due += 1;
      if (isWrong(r)) out.wrong += 1;
      if (r.box >= MASTERED) out.mastered += 1;
    });
    return out;
  }
  // 一次練習：依模式挑字（這一本、今天要複習、錯題本、指定的字），
  // 同一本裡先出該複習的字、再出新字、最後是其他字；每個字出一題。
  // opts.types：{ 單字的鍵: 題型 }，自己選考法的時候用（js/word-test.js）；沒有就照熟練度決定。
  function buildSession(s, studentId, opts = {}, now = new Date(), random = Math.random, speech = false) {
    if (opts.dictation && !["word", "sentence"].includes(opts.dictation)) throw Error("不支援的聽寫方式");
    if (opts.dictation && !speech) throw Error("這台裝置沒有英文語音，暫時不能聽寫。");
    const index = bankIndex(s);
    const map = records(s, studentId);
    let keys = [];
    let setId = null;
    if (opts.mode === "set") {
      const set = getSet(s, opts.setId);
      setId = set.id;
      keys = Array.from(new Set(set.document.words.map((w) => key(w.word))));
    } else if (opts.mode === "due")
      keys = Array.from(index.keys()).filter((k) => {
        const r = recordOf(map, k);
        return r && isDue(r, now);
      });
    else if (opts.mode === "wrong")
      keys = Array.from(index.keys()).filter((k) => {
        const r = recordOf(map, k);
        return r && isWrong(r);
      });
    else if (opts.mode === "keys")
      keys = Array.from(new Set(opts.keys || [])).filter((k) => index.has(k));
    else throw Error("不支援的練習方式");
    const group = (k) => {
      const r = recordOf(map, k);
      return !r ? 1 : isDue(r, now) ? 0 : 2;
    };
    const boxOf = (k) => (recordOf(map, k) ? map[k].box : 0);
    keys = shuffle(keys, random).sort(
      (a, b) => group(a) - group(b) || boxOf(a) - boxOf(b),
    );
    const size =
      opts.size === "all" || !opts.size ? keys.length : Math.min(opts.size, keys.length);
    const all = Array.from(index.values(), (x) => x.entry);
    const items = keys.slice(0, size).map((k) => {
      const hit = index.get(k);
      const siblings = sets(s)
        .find((x) => x.id === hit.setId)
        .document.words.filter((w) => key(w.word) !== k);
      const pool = siblings.length >= 3 ? siblings : all.filter((w) => key(w.word) !== k);
      const want = opts.dictation ? "" : opts.types ? opts.types[k] : pickType(recordOf(map, k), hit.entry, pool, speech, random);
      if (opts.dictation || want === "dictate") return makeDictation(hit.entry, opts.dictation || "word", { setId: hit.setId });
      return makeQuestion(hit.entry, want, pool, random, { setId: hit.setId });
    });
    return {
      studentId,
      mode: opts.mode,
      setId,
      ...(opts.dictation ? { dictation: opts.dictation } : {}),
      items,
      position: 0,
      startedAt: now.toISOString(),
    };
  }

  // ---------- 儲存檢查 ----------
  function validateStore(v, studentIds) {
    const bad = (m) => {
      throw Error("資料備份無效：單字庫" + m);
    };
    if (!obj(v) || !Array.isArray(v.sets) || v.sets.length > MAX_SETS || !obj(v.progress))
      bad("結構");
    const ids = new Set();
    v.sets.forEach((set) => {
      if (
        !obj(set) ||
        !L.Validator.isId(set.id) ||
        ids.has(set.id) ||
        !date(set.createdAt) ||
        (set.updatedAt !== undefined && !date(set.updatedAt))
      )
        bad("的識別碼或日期");
      ids.add(set.id);
      const r = validateSet(set.document);
      if (!r.ok) bad("內容：" + r.errors[0]);
    });
    for (const [sid, map] of Object.entries(v.progress)) {
      if (!studentIds.has(sid) || !obj(map)) bad("紀錄參照學生不存在");
      const entries = Object.entries(map);
      if (entries.length > MAX_RECORDS) bad("紀錄太多");
      for (const [k, r] of entries)
        if (
          !/^w:.{1,80}$/.test(k) ||
          !obj(r) ||
          !Number.isInteger(r.box) ||
          r.box < 0 ||
          r.box >= BOXES.length ||
          ![r.seen, r.right, r.wrong].every((n) => Number.isInteger(n) && n >= 0) ||
          r.seen < 1 ||
          r.right + r.wrong !== r.seen ||
          !date(r.due) ||
          !date(r.last) ||
          typeof r.lastResult !== "boolean" ||
          (r.lastWrong !== undefined && !date(r.lastWrong))
        )
          bad("紀錄格式");
    }
    return v;
  }

  L.Vocab = {
    SCHEMA,
    TYPES,
    TITLES,
    LEVELS,
    BOXES,
    MASTERED,
    MAX_WORDS,
    norm,
    key,
    validateSet,
    parseSet,
    typedWords,
    diffWords,
    rng,
    clozeParts,
    hideWord,
    clueZh,
    posKind,
    makeQuestion,
    lengthBias,
    makeDictation,
    pickType,
    usable,
    checkSpelling,
    fill,
    lettersHit,
    hasForm,
    grade,
    isDue,
    isWrong,
    status,
    ensure,
    getSet,
    addSet,
    updateSet,
    removeSet,
    uniqueTitle,
    bankIndex,
    records,
    record,
    setStats,
    overview,
    buildSession,
    validateStore,
  };
})(typeof window !== "undefined" ? window : globalThis);
