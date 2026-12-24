(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 每日新字：大人和小孩都可以自學。每天從選好的領域挑 3 個新字，每個字先認識、再用它造一個句子；
  // 寫好可以請 AI 批改（或自己檢查）。學過的字之後依 Leitner 分級回來複習（和單字練習同一套規則）。
  //
  // 根資料的 daily（可有可無：還沒用過每日新字的資料沒有這一欄）：
  // - domains（可有可無）：領域和單字。沒有這一欄時用內建的領域（js/daily-bank.js），App 更新內建字庫時跟著更新；
  //   第一次修改領域（新增、改名、刪除、改字）時，才把內建的領域複製進資料，之後以資料裡的為準。
  // - learners[學生 id]：
  //   - level：kid（小孩：從入門的字開始）、adult（大人：從常用的字開始）、pro（專業：從專業用語開始）。
  //   - domains：選的領域 id（找不到的略過；都找不到時用全部的領域）。
  //   - days["YYYY-MM-DD"]：{ sets: [{ words: [{ k, d }], done }], note? }。第一組完成就算達成這一天的目標；
  //     「再練三個字」會再加一組。k 是單字的鍵（w:小寫拼字），d 是領域 id。
  //   - seen["w:字"]：完成那一組的字，或按了「這個字我會了」的字 { d, day, known? }，之後不再挑。
  //   - review["w:字"]：複習紀錄（同 Vocab.grade 的格式）；完成那一組時建立，隔天開始複習。
  //   - sentences：造的句子 [{ id, day, k: [鍵], kind: word｜mix, text, at, fb?, was? }]，最新的在後面。
  //     kind 是 mix 的是挑戰句（用到同一天的兩個字以上）。fb 是 AI 的批改 { v, c, n, b?, at, ok? }；
  //     按了「改成這一句」時 text 換成改好的句子、原本寫的留在 was，fb.ok 是 true。
  // 每個字可以有 family（同一家族、詞性不同的字 [{ word, pos, zh }]）和 forms（不規則的變化，例如 { pl: "" }）；
  // 動詞時態、名詞單複數、比較級和文法檢查在 js/english.js。
  // 進階（一塊一塊學）：每個字可以有 chunks（常用語塊 [{ en, zh }]）和 blocks（例句拆成的語塊）。
  // 每天的字按了「進階」時記在那個字上（{ k, d, adv: true }）；用語塊造的句子記下語塊（chunk）。
  // 一天學幾個新字。2026-12-24 從 5 個改成 3 個：複習跟不上，學再多也留不住（見 docs/word-test-2026-12-24.md）。
  // 以前一天 5 個字的紀錄都還在、照樣算數，所以檢查資料的時候一組最多還是 5 個（舊版本的裝置也會送 5 個過來）
  const SIZE = 3;
  const MAX_SET = 5;
  const MAX_DOMAINS = 30;
  const MAX_DOMAIN_WORDS = 500;
  const MAX_SENTENCES = 1500;
  const MAX_TEXT = 300;
  const MAX_DAYS = 400;
  const MAX_SETS = 10;
  const MAX_SEEN = 5000;
  const NAME_MAX = 30;
  const NOTE_MAX = 80;
  const MAX_FAMILY = 4;
  const MAX_CHUNKS = 6;
  const CHUNK_MAX = 120;
  const FORM_KEYS = ["s", "past", "pp", "ing", "pl", "er", "est"];
  const FEEDBACK_SCHEMA = "sentences-1.0";
  const WORDS_SCHEMA = "daily-words-1.0";
  // 程度：決定先挑哪一種字（order），以及句子至少要幾個英文字才算完整（minWords）。
  const LEVELS = {
    kid: { label: "小孩", note: "從入門的字開始，情境和說明都用簡單的話", order: [1, 2, 3], minWords: 4 },
    adult: { label: "大人", note: "從職場上常用的字開始", order: [2, 3, 1], minWords: 6 },
    pro: { label: "專業", note: "直接從這個領域的專業用語開始", order: [3, 2, 1], minWords: 6 },
  };
  const WORD_LEVELS = { 1: "入門", 2: "常用", 3: "專業" };
  // 第一次設定時預先選好的程度：大人從常用的字開始，小孩從入門的字開始
  const defaultLevel = (role) => (role === "adult" ? "adult" : "kid");
  const VERDICTS = { great: "很好", fix: "小修改", retry: "再想想" };
  const NO_MORE =
    "選的領域裡已經沒有新的字了。可以在設定裡多選幾個領域，或請家長到「管理領域」加字。";

  const obj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const date = (x) => typeof x === "string" && Number.isFinite(Date.parse(x));
  const clean = (x) => String(x).normalize("NFC").replace(/\s+/g, " ").trim();
  const cleanWord = (x) =>
    String(x)
      .normalize("NFKC")
      .replace(/[’‘`]/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  const chars = (x) => Array.from(String(x)).length;
  const WORD_RE = /^[A-Za-z](?:[A-Za-z .'-]*[A-Za-z.])?$/;
  const KEY_RE = /^w:.{1,80}$/;
  const CJK = /[㐀-鿿豈-﫿]/;
  const key = (word) => L.Vocab.key(word);
  const fail = (errors) => ({ ok: false, value: null, errors });

  // ---------- 日期 ----------
  const pad = (n) => String(n).padStart(2, "0");
  function dayKey(d = new Date()) {
    const x = new Date(d);
    return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
  }
  const isDay = (k) =>
    typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(Date.parse(k + "T00:00:00"));
  function addDays(k, n) {
    const [y, m, d] = k.split("-").map(Number);
    return dayKey(new Date(y, m - 1, d + n));
  }
  function dayNumber(k) {
    const [y, m, d] = k.split("-").map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  }
  function tomorrowStart(now) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() + 1);
    return d;
  }

  // ---------- 句子裡有沒有用到這個字 ----------
  // 規則變化（quotations、negotiated、purchase orders）交給 Vocab.hideWord；
  // 常見的不規則變化另外列出來（bought、made a decision、analyses）。
  const IRREGULAR = {
    be: ["is", "are", "was", "were", "been", "being", "am"],
    begin: ["began", "begun"],
    bid: ["bid"],
    break: ["broke", "broken"],
    bring: ["brought"],
    build: ["built"],
    buy: ["bought"],
    choose: ["chose", "chosen"],
    come: ["came"],
    cost: ["cost"],
    cut: ["cut"],
    deal: ["dealt"],
    do: ["did", "done", "does"],
    draw: ["drew", "drawn"],
    drive: ["drove", "driven"],
    fall: ["fell", "fallen"],
    feel: ["felt"],
    find: ["found"],
    fly: ["flew", "flown"],
    forecast: ["forecast"],
    foresee: ["foresaw", "foreseen"],
    get: ["got", "gotten"],
    give: ["gave", "given"],
    go: ["went", "gone", "goes"],
    grow: ["grew", "grown"],
    have: ["has", "had"],
    hold: ["held"],
    keep: ["kept"],
    know: ["knew", "known"],
    lead: ["led"],
    learn: ["learnt"],
    leave: ["left"],
    let: ["let"],
    lose: ["lost"],
    make: ["made"],
    mean: ["meant"],
    meet: ["met"],
    mislead: ["misled"],
    oversee: ["oversaw", "overseen"],
    overspend: ["overspent"],
    pay: ["paid"],
    put: ["put"],
    rebuild: ["rebuilt"],
    resell: ["resold"],
    rise: ["rose", "risen"],
    run: ["ran"],
    say: ["said"],
    see: ["saw", "seen"],
    sell: ["sold"],
    send: ["sent"],
    set: ["set"],
    show: ["shown"],
    speak: ["spoke", "spoken"],
    spend: ["spent"],
    take: ["took", "taken"],
    teach: ["taught"],
    tell: ["told"],
    think: ["thought"],
    understand: ["understood"],
    undertake: ["undertook", "undertaken"],
    win: ["won"],
    withdraw: ["withdrew", "withdrawn"],
    write: ["wrote", "written"],
  };
  const IRREGULAR_NOUNS = {
    analysis: ["analyses"],
    basis: ["bases"],
    child: ["children"],
    crisis: ["crises"],
    criterion: ["criteria"],
    half: ["halves"],
    life: ["lives"],
    person: ["people"],
    phenomenon: ["phenomena"],
  };
  // 內建字庫的家族和變化（資料裡複製過的舊字沒有這兩欄時，用內建的補上）
  let bankExtras = null;
  function extrasOf(k) {
    if (!bankExtras) {
      bankExtras = new Map();
      for (const d of Array.isArray(L.DailyBank) ? L.DailyBank : [])
        for (const w of d.words) if (!bankExtras.has(key(w.word))) bankExtras.set(key(w.word), w);
    }
    return bankExtras.get(k) || null;
  }
  function familyOf(entry) {
    if (!entry || typeof entry.word !== "string") return [];
    if (Array.isArray(entry.family)) return entry.family;
    const b = extrasOf(key(entry.word));
    return b && Array.isArray(b.family) && (b.pos || "") === (entry.pos || "") ? b.family : [];
  }
  function formsOf(entry) {
    if (!entry || typeof entry.word !== "string") return undefined;
    if (obj(entry.forms)) return entry.forms;
    const b = extrasOf(key(entry.word));
    return b && obj(b.forms) && (b.pos || "") === (entry.pos || "") ? b.forms : undefined;
  }
  // 常用語塊：資料裡的、內建字庫的，都沒有時用「常見搭配」
  function chunksOf(entry) {
    if (!entry || typeof entry.word !== "string") return [];
    if (Array.isArray(entry.chunks) && entry.chunks.length) return entry.chunks;
    const b = extrasOf(key(entry.word));
    if (b && Array.isArray(b.chunks) && (b.pos || "") === (entry.pos || "")) return b.chunks;
    return (Array.isArray(entry.phrases) ? entry.phrases : []).map((p) => ({ en: p, zh: "" }));
  }
  // 例句拆成的語塊：資料裡的、內建字庫的（例句一樣時），都沒有時自動拆
  const joinBlocks = (list) => clean(list.join(" "));
  function blocksOf(entry) {
    if (!entry || typeof entry.example !== "string") return [];
    const ex = clean(entry.example);
    if (Array.isArray(entry.blocks) && entry.blocks.length > 1 && joinBlocks(entry.blocks) === ex) return entry.blocks;
    const b = extrasOf(key(entry.word));
    if (b && Array.isArray(b.blocks) && joinBlocks(b.blocks) === ex) return b.blocks;
    return L.English ? L.English.splitBlocks(ex, full(entry)) : [ex];
  }
  // 語塊排排看：把例句的語塊打散（不會剛好是原本的順序），再一塊一塊照順序排回去。
  // 相同文字的語塊可以互換；只是畫面上的練習，不寫入資料。
  function orderStart(blocks, rand = Math.random) {
    const list = Array.isArray(blocks) ? blocks.map((text, i) => ({ text: String(text), i })) : [];
    const same = (a) => a.every((x, k) => x.text === list[k].text);
    if (new Set(list.map((x) => x.text)).size < 2) return list;
    const a = list.slice();
    for (let round = 0; round < 12; round++) {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      if (!same(a)) return a;
    }
    // 一直洗回原本的順序（隨機數很不巧）：轉一格，直到和原本不一樣
    for (let k = 0; k < a.length && same(a); k++) a.push(a.shift());
    return a;
  }
  // 已經排好 placed 塊，這一塊是不是下一塊；done：排完了
  function orderTry(blocks, placed, text) {
    const next = Array.isArray(blocks) ? blocks[placed] : undefined;
    const ok = next !== undefined && String(text) === next;
    return { ok, done: ok && placed + 1 === blocks.length, next: next === undefined ? null : next };
  }
  // 句子裡有沒有用到這個語塊
  const usesChunk = (text, chunk) => Boolean(chunk && L.English && L.English.findChunk(text, chunk));
  // 句子用到的語塊：先看 prefer（選的那一塊、原本記下的），再看這個字其他的語塊
  function chunkUsed(text, entry, ...prefer) {
    const list = [...prefer, ...chunksOf(entry).map((c) => c.en)];
    return list.find((c) => typeof c === "string" && c && usesChunk(text, c)) || "";
  }
  // 給 English 用的字：加上家族和變化
  const full = (entry) => ({ word: entry.word, pos: entry.pos || "", family: familyOf(entry), forms: formsOf(entry) });
  // 句子裡用了這個字的哪一種形式（時態、單複數、比較級，或同一家族的字）；沒用到時是 null
  function usedForm(text, entry) {
    if (!entry || typeof entry.word !== "string" || !L.English) return null;
    return L.English.findUse(text, full(entry));
  }
  function uses(text, entry) {
    const t = String(text || "");
    if (!t.trim() || !entry || typeof entry.word !== "string") return false;
    if (usedForm(t, entry)) return true;
    const V = L.Vocab;
    const word = cleanWord(entry.word);
    if (!word) return false;
    if (V.hideWord(t, word, entry.pos || "") !== t) return true;
    const parts = word.split(" ");
    const first = parts[0].toLowerCase(),
      last = parts[parts.length - 1].toLowerCase();
    const variants = [];
    if (own(IRREGULAR, first))
      for (const f of IRREGULAR[first]) variants.push([f, ...parts.slice(1)].join(" "));
    if (own(IRREGULAR_NOUNS, last))
      for (const f of IRREGULAR_NOUNS[last]) variants.push([...parts.slice(0, -1), f].join(" "));
    // 詞性給 adv.：只比對寫出來的這個形式，不再加變化
    return variants.some((v) => V.hideWord(t, v, "adv.") !== t);
  }
  // 造句時的小提醒（只在畫面上提醒，不擋住存檔）
  const letters = (x) => String(x).toLowerCase().replace(/[^a-z]/g, "");
  function check(text, entry, level = "kid") {
    const t = clean(text || "");
    const tokens = t.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || [];
    const lv = own(LEVELS, level) ? LEVELS[level] : LEVELS.kid;
    const example = entry && entry.example ? letters(entry.example) : "";
    return {
      empty: !t,
      words: tokens.length,
      long: tokens.length >= lv.minWords,
      minWords: lv.minWords,
      uses: Boolean(t && entry && uses(t, entry)),
      cjk: CJK.test(t) || /[　-〿！-～]/.test(t),
      capital: /^["'“‘(]*[A-Z0-9]/.test(t),
      end: /[.!?]["'”’)]*$/.test(t),
      copied: Boolean(t && example && letters(t) === example),
      form: t && entry ? usedForm(t, entry) : null,
    };
  }

  // ---------- 單字與領域的格式 ----------
  function text(value, max, required) {
    if (value === undefined || value === null) return required ? null : "";
    if (typeof value !== "string") return null;
    const v = clean(value);
    if (required && !v) return null;
    return chars(v) > max ? null : v;
  }
  function checkWord(w, label) {
    const e = [];
    if (!obj(w)) return { value: null, errors: [label + "必須是物件"] };
    const word = typeof w.word === "string" ? cleanWord(w.word) : "";
    if (!word || word.length > 60 || !WORD_RE.test(word))
      e.push(label + "：英文只能有英文字母、空格、連字號、撇號或句點，最多 60 字");
    const pos = text(w.pos, 20, false);
    if (pos === null) e.push(label + "：詞性最多 20 字");
    const zh = text(w.zh, 100, true);
    if (zh === null) e.push(label + "：中文意思必須是 1 至 100 字");
    const definition = text(w.definition, 400, true);
    if (definition === null) e.push(label + "：英文解釋必須是 1 至 400 字");
    const example = text(w.example, 400, true);
    if (example === null) e.push(label + "：例句必須是 1 至 400 字");
    const exampleZh = text(w.example_zh, 400, false);
    if (exampleZh === null) e.push(label + "：例句翻譯最多 400 字");
    const level =
      Number.isInteger(w.level) && w.level >= 1 && w.level <= 3
        ? w.level
        : typeof w.level === "string" && /^\s*[123]\s*$/.test(w.level)
          ? Number(w.level)
          : null;
    if (level === null) e.push(label + "：程度（level）必須是 1、2 或 3");
    const hint = text(w.hint, 120, false);
    if (hint === null) e.push(label + "：造句情境最多 120 字");
    const list = w.phrases === undefined || w.phrases === null ? [] : w.phrases;
    const phrases = [];
    if (!Array.isArray(list) || list.length > 3) e.push(label + "：常見搭配最多 3 個");
    else
      list.forEach((p) => {
        const v = text(p, 80, true);
        if (v === null) e.push(label + "：每個常見搭配都要是 1 至 80 字");
        else if (!phrases.includes(v)) phrases.push(v);
      });
    // 同一家族、詞性不同的字（選填，最多 4 個）
    const famList = w.family === undefined || w.family === null ? [] : w.family;
    const family = [];
    if (!Array.isArray(famList) || famList.length > MAX_FAMILY) e.push(label + `：同一家族的字最多 ${MAX_FAMILY} 個`);
    else
      famList.forEach((f, i) => {
        const fw = obj(f) && typeof f.word === "string" ? cleanWord(f.word) : "";
        const fp = obj(f) ? text(f.pos, 20, false) : null;
        const fz = obj(f) ? text(f.zh, 40, false) : null;
        if (!fw || fw.length > 60 || !WORD_RE.test(fw) || fp === null || fz === null)
          e.push(label + `：同一家族的第 ${i + 1} 個字格式不對（英文最多 60 字、詞性最多 20 字、中文最多 40 字）`);
        else if (!family.some((x) => key(x.word) === key(fw) && x.pos === fp) && !(key(fw) === key(word) && fp === (pos || "")))
          family.push({ word: fw, pos: fp, zh: fz });
      });
    // 不規則的變化（選填）：s、past、pp、ing、pl、er、est；空字串表示沒有（例如不可數名詞的 pl）
    const forms = {};
    if (w.forms !== undefined && w.forms !== null) {
      if (!obj(w.forms)) e.push(label + "：forms（字的變化）必須是物件");
      else
        for (const [k, v] of Object.entries(w.forms)) {
          if (!FORM_KEYS.includes(k)) {
            e.push(label + `：forms 只能有 ${FORM_KEYS.join("、")}`);
            continue;
          }
          const fv = typeof v === "string" ? cleanWord(v) : null;
          if (fv === null || (fv && (fv.length > 60 || !WORD_RE.test(fv)))) e.push(label + `：forms.${k} 格式不對`);
          else forms[k] = fv;
        }
    }
    // 常用語塊（選填，最多 6 個）：英文 1 至 120 字（不可以有中文），中文最多 40 字
    const chunkList = w.chunks === undefined || w.chunks === null ? [] : w.chunks;
    const chunks = [];
    if (!Array.isArray(chunkList) || chunkList.length > MAX_CHUNKS) e.push(label + `：語塊最多 ${MAX_CHUNKS} 個`);
    else
      chunkList.forEach((c, i) => {
        const en = obj(c) ? text(c.en, CHUNK_MAX, true) : null;
        const cz = obj(c) ? text(c.zh, 40, false) : null;
        if (en === null || cz === null || !/[A-Za-z]/.test(en) || CJK.test(en))
          e.push(label + `：第 ${i + 1} 個語塊格式不對（英文 1 至 ${CHUNK_MAX} 字、不可以有中文，中文最多 40 字）`);
        else if (!chunks.some((x) => x.en.toLowerCase() === en.toLowerCase())) chunks.push({ en, zh: cz });
      });
    // 例句拆成的語塊（選填）：2 至 8 塊，接起來要和例句一樣
    let blocks = null;
    if (w.blocks !== undefined && w.blocks !== null) {
      const list = Array.isArray(w.blocks) ? w.blocks.map((b) => (typeof b === "string" ? clean(b) : "")) : null;
      if (!list || list.length < 2 || list.length > 8 || list.some((b) => !b || chars(b) > 200))
        e.push(label + "：例句的語塊要有 2 至 8 塊");
      else if (example && joinBlocks(list) !== example) e.push(label + "：例句的語塊接起來要和例句一樣");
      else blocks = list;
    }
    if (word && WORD_RE.test(word) && example && !uses(example, { word, pos: pos || "", family, forms }))
      e.push(label + "：例句裡要用到這個字");
    return {
      value: {
        word,
        pos: pos || "",
        zh: zh || "",
        definition: definition || "",
        example: example || "",
        example_zh: exampleZh || "",
        level: level || 2,
        hint: hint || "",
        phrases,
        ...(family.length ? { family } : {}),
        ...(Object.keys(forms).length ? { forms } : {}),
        ...(chunks.length ? { chunks } : {}),
        ...(blocks ? { blocks } : {}),
      },
      errors: e,
    };
  }
  function domainName(x) {
    const name = typeof x === "string" ? clean(x) : "";
    if (!name) throw Error("請輸入領域名稱");
    if (chars(name) > NAME_MAX) throw Error(`領域名稱最多 ${NAME_MAX} 個字`);
    if (/[\u0000-\u001f\u007f]/.test(name)) throw Error("領域名稱不能包含控制字元");
    return name;
  }
  function domainNote(x) {
    const note = x === undefined || x === null ? "" : clean(x);
    if (chars(note) > NOTE_MAX) throw Error(`領域說明最多 ${NOTE_MAX} 個字`);
    return note;
  }
  const nameKey = (x) => String(x).normalize("NFKC").toLocaleLowerCase("zh-Hant");

  // ---------- 領域 ----------
  let builtinCache = null;
  function builtins() {
    if (!builtinCache)
      builtinCache = (Array.isArray(L.DailyBank) ? L.DailyBank : []).map((d) => ({
        id: d.id,
        name: d.name,
        note: d.note || "",
        builtin: d.id,
        words: d.words.map((w) => ({
          word: w.word,
          pos: w.pos || "",
          zh: w.zh,
          definition: w.definition,
          example: w.example,
          example_zh: w.example_zh || "",
          level: w.level,
          hint: w.hint || "",
          phrases: Array.isArray(w.phrases) ? w.phrases.slice() : [],
          ...(Array.isArray(w.family) && w.family.length ? { family: w.family.map((f) => ({ ...f })) } : {}),
          ...(obj(w.forms) ? { forms: { ...w.forms } } : {}),
          ...(Array.isArray(w.chunks) && w.chunks.length ? { chunks: w.chunks.map((c) => ({ ...c })) } : {}),
          ...(Array.isArray(w.blocks) && w.blocks.length ? { blocks: w.blocks.slice() } : {}),
        })),
      }));
    return builtinCache;
  }
  // 畫面用（不要修改回傳的內容）；要修改時先 materialize。
  function domains(s) {
    return s && obj(s.daily) && Array.isArray(s.daily.domains) ? s.daily.domains : builtins();
  }
  const customized = (s) => Boolean(s && obj(s.daily) && Array.isArray(s.daily.domains));
  function getDomain(s, id) {
    const d = domains(s).find((x) => x.id === id);
    if (!d) throw Error("找不到這個領域");
    return d;
  }
  function ensure(s) {
    if (!obj(s.daily)) s.daily = { learners: {} };
    if (!obj(s.daily.learners)) s.daily.learners = {};
    return s.daily;
  }
  // 第一次修改領域時，把內建的領域複製進資料
  function materialize(s) {
    const v = ensure(s);
    if (!Array.isArray(v.domains)) v.domains = JSON.parse(JSON.stringify(builtins()));
    return v.domains;
  }
  // 每個字（依拼字）對應到第一個有這個字的領域
  function index(s) {
    const map = new Map();
    for (const d of domains(s))
      for (const w of d.words) {
        const k = key(w.word);
        if (!map.has(k)) map.set(k, { entry: w, domain: d });
      }
    return map;
  }
  function newId(prefix, taken) {
    let id;
    do id = prefix + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
    while (taken(id));
    return id;
  }
  // 新領域的名稱：格式、有沒有同名的領域、領域的數量上限（自選領域在請 AI 準備字以前先檢查）
  function checkNewDomain(s, name) {
    const n = domainName(name);
    const list = domains(s);
    if (list.length >= MAX_DOMAINS) throw Error(`最多可以有 ${MAX_DOMAINS} 個領域，請先刪除用不到的領域`);
    const same = list.find((d) => nameKey(d.name) === nameKey(n));
    if (same) throw Error(`已經有叫「${same.name}」的領域了`);
    return n;
  }
  function addDomain(s, { name, note } = {}, now = new Date()) {
    const n = checkNewDomain(s, name);
    const list = materialize(s);
    const d = {
      id: newId("dom-", (id) => list.some((x) => x.id === id)),
      name: n,
      note: domainNote(note),
      words: [],
      createdAt: now.toISOString(),
    };
    list.push(d);
    return d;
  }
  function editDomain(s, id, { name, note } = {}, now = new Date()) {
    materialize(s);
    const d = getDomain(s, id);
    const n = domainName(name);
    if (domains(s).some((x) => x.id !== id && nameKey(x.name) === nameKey(n)))
      throw Error(`已經有叫「${n}」的領域了`);
    d.name = n;
    d.note = domainNote(note);
    d.updatedAt = now.toISOString();
    return d;
  }
  // 刪除領域：學過的字、句子和複習紀錄都留著（同一個字之後再加回來會接著算）
  function removeDomain(s, id) {
    const list = materialize(s);
    if (!list.some((d) => d.id === id)) throw Error("找不到這個領域");
    if (list.length <= 1) throw Error("至少要留一個領域");
    s.daily.domains = list.filter((d) => d.id !== id);
    for (const ln of Object.values(s.daily.learners))
      if (obj(ln) && Array.isArray(ln.domains)) ln.domains = ln.domains.filter((x) => x !== id);
  }
  // 加字：已經有的字略過（回傳 skipped），格式不對就整批不加
  function addWords(s, id, words, now = new Date()) {
    materialize(s);
    const d = getDomain(s, id);
    const added = [],
      skipped = [],
      errors = [];
    const have = new Set(d.words.map((w) => key(w.word)));
    (Array.isArray(words) ? words : []).forEach((w, i) => {
      const r = checkWord(w, `第 ${i + 1} 個字`);
      if (r.errors.length) return errors.push(...r.errors);
      const k = key(r.value.word);
      if (have.has(k)) return skipped.push(r.value.word);
      have.add(k);
      added.push(r.value);
    });
    if (errors.length) throw Error(errors.slice(0, 5).join("\n"));
    if (d.words.length + added.length > MAX_DOMAIN_WORDS)
      throw Error(`一個領域最多 ${MAX_DOMAIN_WORDS} 個字，這個領域還可以加 ${Math.max(0, MAX_DOMAIN_WORDS - d.words.length)} 個字`);
    d.words.push(...added);
    if (added.length) d.updatedAt = now.toISOString();
    return { added, skipped };
  }
  function editWord(s, id, k, w, now = new Date()) {
    materialize(s);
    const d = getDomain(s, id);
    const i = d.words.findIndex((x) => key(x.word) === k);
    if (i < 0) throw Error("找不到這個字");
    const r = checkWord(w, "這個字");
    if (r.errors.length) throw Error(r.errors.join("\n"));
    const nk = key(r.value.word);
    if (nk !== k && d.words.some((x) => key(x.word) === nk))
      throw Error(`這個領域已經有 ${r.value.word} 了`);
    // 表單沒有的欄位：例句沒改時留著拆好的語塊；拼字和詞性沒改時留著不規則的變化
    const old = d.words[i];
    if (!w.blocks && Array.isArray(old.blocks) && old.example === r.value.example) r.value.blocks = old.blocks.slice();
    if (!w.forms && obj(old.forms) && old.word === r.value.word && old.pos === r.value.pos) r.value.forms = { ...old.forms };
    d.words[i] = r.value;
    d.updatedAt = now.toISOString();
    return r.value;
  }
  function removeWord(s, id, k, now = new Date()) {
    materialize(s);
    const d = getDomain(s, id);
    if (!d.words.some((x) => key(x.word) === k)) throw Error("找不到這個字");
    d.words = d.words.filter((x) => key(x.word) !== k);
    d.updatedAt = now.toISOString();
  }
  // 內建的領域：被刪掉的可以加回來；還在的，可以把內建字庫裡缺少的字補進來（不改動已經修改過的字）
  function builtinStatus(s) {
    const list = domains(s);
    return builtins().map((b) => {
      const d = list.find((x) => x.builtin === b.id) || null;
      if (!d) return { id: b.id, name: b.name, absent: true, missing: b.words.length };
      const have = new Set(d.words.map((w) => key(w.word)));
      return {
        id: b.id,
        name: d.name,
        domainId: d.id,
        absent: false,
        missing: b.words.filter((w) => !have.has(key(w.word))).length,
      };
    });
  }
  function restoreBuiltin(s, builtinId, now = new Date()) {
    const b = builtins().find((x) => x.id === builtinId);
    if (!b) throw Error("找不到這個內建領域");
    const list = materialize(s);
    const d = list.find((x) => x.builtin === b.id);
    if (!d) {
      if (list.length >= MAX_DOMAINS) throw Error(`最多可以有 ${MAX_DOMAINS} 個領域`);
      const copy = JSON.parse(JSON.stringify(b));
      if (list.some((x) => x.id === copy.id)) copy.id = newId("dom-", (id) => list.some((x) => x.id === id));
      let name = copy.name;
      for (let n = 2; list.some((x) => nameKey(x.name) === nameKey(name)); n++) name = `${copy.name}（${n}）`;
      copy.name = name;
      list.push(copy);
      return { domain: copy, added: copy.words.length };
    }
    const have = new Set(d.words.map((w) => key(w.word)));
    const more = b.words.filter((w) => !have.has(key(w.word))).map((w) => JSON.parse(JSON.stringify(w)));
    if (d.words.length + more.length > MAX_DOMAIN_WORDS) throw Error(`一個領域最多 ${MAX_DOMAIN_WORDS} 個字`);
    d.words.push(...more);
    if (more.length) d.updatedAt = now.toISOString();
    return { domain: d, added: more.length };
  }

  // ---------- 學習的人 ----------
  // 自選領域：學習者自己新增想學的領域。先檢查名稱和勾選的字，再建立領域、加入字，
  // 並加進這個人要學的領域：only 時只學這個領域，不然和原本選好的領域一起輪流。
  // 選了哪些領域、什麼程度：opts.domains、opts.level（畫面上還沒儲存的選擇），沒有時照原本的設定；
  // 第一次使用時，程度照身份（大人從常用的字開始），領域是全部的領域。
  function addCustomDomain(s, sid, opts = {}, now = new Date()) {
    student(s, sid);
    const name = checkNewDomain(s, opts.name);
    const note = domainNote(opts.note);
    const words = Array.isArray(opts.words) ? opts.words : [];
    if (!words.length) throw Error("請至少勾選一個字");
    if (words.length > MAX_DOMAIN_WORDS) throw Error(`一個領域最多 ${MAX_DOMAIN_WORDS} 個字`);
    const errors = [];
    words.forEach((w, i) => errors.push(...checkWord(w, `第 ${i + 1} 個字`).errors));
    if (errors.length) throw Error(errors.slice(0, 5).join("\n"));
    const ln = learner(s, sid);
    const ids = new Set(domains(s).map((d) => d.id));
    const base = Array.isArray(opts.domains)
      ? opts.domains.filter((id) => ids.has(id))
      : (ln ? chosen(s, ln) : domains(s)).map((d) => d.id);
    const role = (s.students.find((x) => x.id === sid) || {}).role;
    const level = own(LEVELS, opts.level) ? opts.level : ln && own(LEVELS, ln.level) ? ln.level : defaultLevel(role);
    const d = addDomain(s, { name, note }, now);
    const r = addWords(s, d.id, words, now);
    setup(s, sid, { level, domains: opts.only ? [d.id] : base.concat(d.id) }, now);
    return { domain: d, added: r.added.length, skipped: r.skipped };
  }
  function learner(s, sid) {
    const v = s && obj(s.daily) && obj(s.daily.learners) ? s.daily.learners : null;
    return v && sid && own(v, sid) && obj(v[sid]) ? v[sid] : null;
  }
  function student(s, sid) {
    if (!sid || !s.students.some((st) => st.id === sid)) throw Error("請先選擇是誰在學習");
  }
  function need(s, sid) {
    student(s, sid);
    const ln = learner(s, sid);
    if (!ln) throw Error("請先選程度和領域");
    return ln;
  }
  // 設定（第一次使用或之後修改）：程度和領域
  function setup(s, sid, opts = {}, now = new Date()) {
    student(s, sid);
    if (!own(LEVELS, opts.level)) throw Error("請選擇程度");
    const ids = new Set(domains(s).map((d) => d.id));
    const picked = Array.from(new Set((opts.domains || []).filter((id) => ids.has(id))));
    if (!picked.length) throw Error("請至少選一個領域");
    const v = ensure(s);
    if (!own(v.learners, sid) || !obj(v.learners[sid]))
      v.learners[sid] = { createdAt: now.toISOString(), days: {}, seen: {}, review: {}, sentences: [] };
    const ln = v.learners[sid];
    ln.level = opts.level;
    ln.domains = picked;
    return ln;
  }
  function chosen(s, ln) {
    const all = domains(s);
    const list = (ln && Array.isArray(ln.domains) ? ln.domains : [])
      .map((id) => all.find((d) => d.id === id))
      .filter(Boolean);
    return list.length ? list : all;
  }

  // ---------- 挑字 ----------
  // 依程度一層一層挑（小孩先挑入門的字），同一層裡輪流從每個領域挑一個；
  // 每天從不同的領域開始輪，同一個領域的字照字庫的順序（由淺到深）。
  function pickWords(s, ln, n, day, exclude = new Set()) {
    const doms = chosen(s, ln);
    if (!doms.length || n < 1) return [];
    const order = (own(LEVELS, ln.level) ? LEVELS[ln.level] : LEVELS.kid).order;
    const seen = obj(ln.seen) ? ln.seen : {};
    const taken = new Set(exclude);
    const out = [];
    const start = dayNumber(day) % doms.length;
    // 今天才加的領域排第一個：一天只有 3 個字，照順序輪的話可能過兩天才輪到，加的人會以為沒有加進去
    const isNew = (d) => (typeof d.createdAt === "string" && dayKey(new Date(d.createdAt)) === day ? 1 : 0);
    const ring = doms.slice(start).concat(doms.slice(0, start)).sort((a, b) => isNew(b) - isNew(a));
    for (const lvl of order) {
      const queues = ring.map((d) => d.words.filter((w) => (w.level || 2) === lvl));
      const at = queues.map(() => 0);
      let moved = true;
      while (out.length < n && moved) {
        moved = false;
        for (let i = 0; i < queues.length && out.length < n; i++) {
          while (at[i] < queues[i].length) {
            const k = key(queues[i][at[i]++].word);
            if (own(seen, k) || taken.has(k)) continue;
            taken.add(k);
            out.push({ k, d: ring[i].id });
            moved = true;
            break;
          }
        }
      }
      if (out.length >= n) break;
    }
    return out;
  }
  // 找到這個字的內容：先找記下的領域，找不到再找其他領域（被刪掉時 entry 是 null）
  function resolve(s, w, idx) {
    const d = domains(s).find((x) => x.id === w.d) || null;
    let entry = d ? d.words.find((x) => key(x.word) === w.k) || null : null;
    let domain = entry ? d : null;
    if (!entry) {
      const hit = (idx || index(s)).get(w.k);
      if (hit) {
        entry = hit.entry;
        domain = hit.domain;
      }
    }
    return { k: w.k, d: w.d, adv: w.adv === true, entry, domain, word: entry ? entry.word : w.k.slice(2) };
  }
  function sentencesOf(ln, day, k) {
    return ln ? ln.sentences.filter((x) => x.day === day && x.kind === "word" && x.k[0] === k) : [];
  }
  function mixOf(ln, day) {
    return ln ? ln.sentences.filter((x) => x.day === day && x.kind === "mix") : [];
  }
  // 某一天的字（今天還沒開始時，先排好要學的字，但不寫入）
  function dayView(s, sid, day, plan = true) {
    const ln = learner(s, sid);
    if (!ln) return null;
    const rec = own(ln.days, day) ? ln.days[day] : null;
    if (!rec && !plan) return null;
    const idx = index(s);
    const raw = rec ? rec.sets : [{ words: pickWords(s, ln, SIZE, day), done: null }];
    const sets = raw.map((set) => ({
      done: set.done,
      words: set.words.map((w) => {
        const r = resolve(s, w, idx);
        r.sentences = sentencesOf(ln, day, w.k);
        return r;
      }),
    }));
    return {
      day,
      planned: !rec,
      goal: Boolean(rec && rec.sets[0] && rec.sets[0].done),
      sets,
      current: sets.length - 1,
      mix: mixOf(ln, day),
      note: rec && typeof rec.note === "string" ? rec.note : "",
    };
  }
  const today = (s, sid, now = new Date()) => dayView(s, sid, dayKey(now), true);
  function prune(ln) {
    const keys = Object.keys(ln.days).sort();
    if (keys.length > MAX_DAYS) keys.slice(0, keys.length - MAX_DAYS).forEach((k) => delete ln.days[k]);
  }
  // 開始今天的字（寫入）：和畫面上排好的一樣
  function start(s, sid, now = new Date()) {
    const ln = need(s, sid);
    const day = dayKey(now);
    if (!own(ln.days, day)) {
      const words = pickWords(s, ln, SIZE, day);
      if (!words.length) throw Error(NO_MORE);
      ln.days[day] = { sets: [{ words, done: null }] };
      prune(ln);
    }
    return day;
  }
  function openSet(ln, day) {
    const rec = own(ln.days, day) ? ln.days[day] : null;
    if (!rec) throw Error("找不到這一天的字");
    return { rec, set: rec.sets[rec.sets.length - 1] };
  }
  // 這個字我會了：之後不再出現，換一個新的字
  function markKnown(s, sid, day, k) {
    const ln = need(s, sid);
    const { rec, set } = openSet(ln, day);
    if (set.done) throw Error("這一組已經完成了");
    const i = set.words.findIndex((w) => w.k === k);
    if (i < 0) throw Error("這個字不在這一組裡");
    if (sentencesOf(ln, day, k).length) throw Error("這個字已經造過句了，就留著練習吧。");
    if (Object.keys(ln.seen).length >= MAX_SEEN) throw Error("學過的字已達上限");
    ln.seen[k] = { d: set.words[i].d, day, known: true };
    const taken = new Set(rec.sets.flatMap((x) => x.words.map((w) => w.k)));
    const [next] = pickWords(s, ln, 1, day, taken);
    if (next) set.words.splice(i, 1, next);
    else set.words.splice(i, 1);
    return next || null;
  }
  // 「我會了」按錯了：放回去，之後還會挑到
  function unknow(s, sid, k) {
    const ln = need(s, sid);
    if (!own(ln.seen, k) || !ln.seen[k].known) throw Error("這個字不在「我會了」的清單裡");
    delete ln.seen[k];
  }
  // 進階（一塊一塊學）：每一天的每個字自己決定要不要用語塊學
  function setAdvanced(s, sid, day, k, on) {
    const ln = need(s, sid);
    const rec = own(ln.days, day) ? ln.days[day] : null;
    if (!rec) throw Error("找不到這一天的字");
    let found = false;
    for (const set of rec.sets)
      for (const w of set.words)
        if (w.k === k) {
          found = true;
          if (on) w.adv = true;
          else delete w.adv;
        }
    if (!found) throw Error("這個字不在今天的字裡。");
    return Boolean(on);
  }
  function finishSet(s, sid, day, now = new Date()) {
    const ln = need(s, sid);
    const { set } = openSet(ln, day);
    if (set.done) return set;
    if (!set.words.length) throw Error(NO_MORE);
    const missing = set.words.filter((w) => !sentencesOf(ln, day, w.k).length);
    if (missing.length) throw Error(`還有 ${missing.length} 個字沒有造句。`);
    set.done = now.toISOString();
    for (const w of set.words) {
      if (!own(ln.seen, w.k) || ln.seen[w.k].known) ln.seen[w.k] = { d: w.d, day };
      if (!own(ln.review, w.k))
        ln.review[w.k] = {
          box: 0,
          seen: 0,
          right: 0,
          wrong: 0,
          due: tomorrowStart(now).toISOString(),
          last: now.toISOString(),
          lastResult: true,
        };
    }
    return set;
  }
  // 再練三個字（今天的目標完成以後）
  function addSet(s, sid, day) {
    const ln = need(s, sid);
    const { rec, set } = openSet(ln, day);
    if (!set.done) throw Error("先完成這一組的字，再練新的字。");
    if (rec.sets.length >= MAX_SETS) throw Error(`一天最多練 ${MAX_SETS} 組。明天再來吧！`);
    const taken = new Set(rec.sets.flatMap((x) => x.words.map((w) => w.k)));
    const words = pickWords(s, ln, SIZE, day, taken);
    if (!words.length) throw Error(NO_MORE);
    rec.sets.push({ words, done: null });
    return rec.sets.length - 1;
  }

  // ---------- 句子 ----------
  function sentenceText(value) {
    const t = typeof value === "string" ? clean(value) : "";
    if (!t) throw Error("請先寫一個句子。");
    if (chars(t) > MAX_TEXT) throw Error(`句子最多 ${MAX_TEXT} 個字。`);
    if (!/[A-Za-z]/.test(t)) throw Error("請用英文寫句子。");
    return t;
  }
  function inDay(ln, day, k) {
    const rec = own(ln.days, day) ? ln.days[day] : null;
    return Boolean(rec && rec.sets.some((set) => set.words.some((w) => w.k === k)));
  }
  function push(ln, item) {
    ln.sentences.push(item);
    if (ln.sentences.length > MAX_SENTENCES) ln.sentences.splice(0, ln.sentences.length - MAX_SENTENCES);
    return item;
  }
  const sentenceId = (ln) => newId("s", (id) => ln.sentences.some((x) => x.id === id));
  // 新的句子：{ day, k } 是一個字的句子；{ day, mix: true } 是挑戰句（要用到這一天的兩個字以上）
  function addSentence(s, sid, opts = {}, now = new Date()) {
    const ln = need(s, sid);
    const t = sentenceText(opts.text);
    const at = now.toISOString();
    if (opts.mix) {
      const rec = own(ln.days, opts.day) ? ln.days[opts.day] : null;
      if (!rec) throw Error("找不到這一天的字");
      const idx = index(s);
      const keys = [];
      for (const set of rec.sets)
        for (const w of set.words) {
          const r = resolve(s, w, idx);
          if (r.entry && !keys.includes(w.k) && uses(t, r.entry)) keys.push(w.k);
        }
      if (keys.length < 2) throw Error("挑戰句要用到今天的兩個字以上。");
      return push(ln, { id: sentenceId(ln), day: opts.day, k: keys.slice(0, 10), kind: "mix", text: t, at });
    }
    if (!inDay(ln, opts.day, opts.k)) throw Error("這個字不在今天的字裡。");
    const item = { id: sentenceId(ln), day: opts.day, k: [opts.k], kind: "word", text: t, at };
    const chunk = chunkText(opts.chunk);
    if (chunk && usesChunk(t, chunk)) item.chunk = chunk;
    return push(ln, item);
  }
  // 語塊的文字（選填）：1 至 120 字
  function chunkText(value) {
    if (value === undefined || value === null || value === "") return "";
    const c = typeof value === "string" ? clean(value) : "";
    if (!c || chars(c) > CHUNK_MAX) throw Error("語塊的格式不對。");
    return c;
  }
  // 改寫：內容變了就拿掉舊的批改。chunk：用語塊造句時的語塊（undefined 表示不變；句子沒用到時不記）
  function editSentence(s, sid, id, value, now = new Date(), chunk) {
    const ln = need(s, sid);
    const item = ln.sentences.find((x) => x.id === id);
    if (!item) throw Error("找不到這個句子");
    const t = sentenceText(value);
    const want = chunk === undefined ? item.chunk || "" : chunkText(chunk);
    const before = item.chunk || "";
    // 先看這次選的語塊，沒用到時看原本記下的那一塊還在不在
    const keepChunk = () => {
      const c = [want, before].find((x) => x && usesChunk(item.text, x));
      if (c) item.chunk = c;
      else delete item.chunk;
    };
    if (t === item.text) {
      keepChunk();
      return item;
    }
    if (item.kind === "mix") {
      const idx = index(s);
      const used = item.k.filter((k) => {
        const hit = idx.get(k);
        return !hit || uses(t, hit.entry);
      });
      if (used.length < 2) throw Error("挑戰句要用到今天的兩個字以上。");
    }
    item.text = t;
    item.at = now.toISOString();
    delete item.fb;
    keepChunk();
    return item;
  }
  // 造句的那一步：改第一句，還沒有句子就新增（chunk：用語塊造句時選的語塊）
  function saveSentence(s, sid, day, k, value, now = new Date(), chunk) {
    const ln = need(s, sid);
    const first = sentencesOf(ln, day, k)[0];
    return first ? editSentence(s, sid, first.id, value, now, chunk) : addSentence(s, sid, { day, k, text: value, chunk }, now);
  }
  function removeSentence(s, sid, id) {
    const ln = need(s, sid);
    if (!ln.sentences.some((x) => x.id === id)) throw Error("找不到這個句子");
    ln.sentences = ln.sentences.filter((x) => x.id !== id);
  }
  // 要交給 AI 批改的句子：這一天還沒批改過的
  function itemOf(x, idx) {
    return {
      id: x.id,
      text: x.text,
      kind: x.kind,
      ...(x.chunk ? { chunk: x.chunk } : {}),
      words: x.k.map((k) => {
        const hit = idx.get(k);
        if (!hit) return { word: k.slice(2), pos: "", zh: "", domain: "" };
        const fam = familyOf(hit.entry);
        const forms = formsOf(hit.entry);
        return {
          word: hit.entry.word,
          pos: hit.entry.pos,
          zh: hit.entry.zh,
          domain: hit.domain.name,
          ...(fam.length && !/\s/.test(hit.entry.word) ? { family: fam.map((f) => ({ word: f.word, pos: f.pos || "" })) } : {}),
          ...(forms ? { forms: { ...forms } } : {}),
        };
      }),
    };
  }
  function pending(s, sid, day) {
    const ln = learner(s, sid);
    if (!ln) return [];
    const idx = index(s);
    return ln.sentences.filter((x) => x.day === day && !x.fb).map((x) => itemOf(x, idx));
  }
  // 一句要交給 AI 批改的句子（造句那一步的「檢查這一句」）
  function item(s, sid, id) {
    const ln = learner(s, sid);
    const x = ln ? ln.sentences.find((y) => y.id === id) : null;
    return x ? itemOf(x, index(s)) : null;
  }
  // 改成 AI 改好的句子（which 是 b 時用「也可以這樣說」的句子）：原本寫的留在 was，批改留著
  function adopt(s, sid, id, which = "c", now = new Date()) {
    const ln = need(s, sid);
    const item = ln.sentences.find((x) => x.id === id);
    if (!item || !item.fb) throw Error("這一句還沒有批改");
    const target = which === "b" ? item.fb.b : item.fb.c;
    if (!target || clean(target) === item.text) throw Error("已經是這一句了");
    const t = sentenceText(target);
    if (item.kind === "mix") {
      const idx = index(s);
      const used = item.k.filter((k) => {
        const hit = idx.get(k);
        return !hit || uses(t, hit.entry);
      });
      if (used.length < 2) throw Error("挑戰句要用到今天的兩個字以上，請自己改寫。");
    }
    if (!item.was) item.was = item.text;
    item.text = t;
    item.at = now.toISOString();
    item.fb.ok = true;
    if (item.chunk && !usesChunk(t, item.chunk)) delete item.chunk;
    return item;
  }
  // 套用 AI 的批改：只套用送出後沒有被改過的句子
  function applyFeedback(s, sid, day, value, sent, now = new Date()) {
    const ln = need(s, sid);
    const at = now.toISOString();
    const texts = new Map((sent || []).map((x) => [x.id, x.text]));
    let applied = 0;
    for (const it of value.items) {
      const item = ln.sentences.find((x) => x.id === it.id);
      if (!item || !texts.has(it.id) || item.text !== texts.get(it.id)) continue;
      item.fb = { v: it.verdict, c: it.corrected, n: it.note, ...(it.better ? { b: it.better } : {}), at };
      applied++;
    }
    const rec = own(ln.days, day) ? ln.days[day] : null;
    if (rec && applied && value.summary) rec.note = value.summary;
    return applied;
  }

  // ---------- 複習 ----------
  function shuffle(list, random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function reviewRecords(s, sid) {
    const ln = learner(s, sid);
    return ln ? ln.review : {};
  }
  function dueKeys(s, sid, now = new Date(), idx = null) {
    const ln = learner(s, sid);
    if (!ln) return [];
    const map = idx || index(s);
    return Object.keys(ln.review).filter((k) => map.has(k) && Date.parse(ln.review[k].due) <= now.getTime());
  }
  // 下一次要複習的日子（現在沒有要複習的字時，告訴學習的人哪一天再來）
  function nextDue(s, sid, now = new Date()) {
    const ln = learner(s, sid);
    if (!ln) return null;
    const map = index(s);
    let next = null;
    for (const [k, r] of Object.entries(ln.review)) {
      const t = Date.parse(r.due);
      if (!map.has(k) || t <= now.getTime()) continue;
      if (next === null || t < next) next = t;
    }
    return next === null ? null : new Date(next).toISOString();
  }
  // 一次複習：題目和單字練習一樣在本機產生，每個字一題；等級低的字先出。
  function buildReview(s, sid, opts = {}, now = new Date(), random = Math.random, speech = false) {
    const ln = need(s, sid);
    const V = L.Vocab;
    const idx = index(s);
    let keys = Array.isArray(opts.keys)
      ? Array.from(new Set(opts.keys)).filter((k) => idx.has(k))
      : dueKeys(s, sid, now, idx);
    const boxOf = (k) => (own(ln.review, k) ? ln.review[k].box : 0);
    keys = shuffle(keys, random).sort((a, b) => boxOf(a) - boxOf(b));
    const size = opts.size === "all" || !opts.size ? keys.length : Math.min(opts.size, keys.length);
    const all = Array.from(idx.values(), (x) => x.entry);
    const items = keys.slice(0, size).map((k) => {
      const hit = idx.get(k);
      const entry = { ...hit.entry, distractors: [] };
      // 解釋裡提到這個字的字不當干擾選項（例如考 order 時，lead time 的解釋有 placing an order）
      const fits = (w) => key(w.word) !== k && V.hideWord(w.definition, entry.word, entry.pos) === w.definition;
      const siblings = hit.domain.words.filter(fits);
      let pool = siblings.length >= 3 ? siblings : all.filter(fits);
      const type = opts.types ? opts.types[k] : V.pickType(own(ln.review, k) ? ln.review[k] : null, entry, pool, speech, random);
      // 看得出詞性的題型（題目旁邊寫著詞性，或解釋是 to…開頭），選項的詞性要一樣；
      // 同一個領域裡不夠（飲料領域的形容詞只有幾個），就從別的領域找
      if (["en2zh", "def2en", "en2def"].includes(type)) {
        const same = (w) => V.posKind(w.pos) === V.posKind(entry.pos);
        if (pool.filter(same).length < 6) pool = pool.concat(all.filter((w) => same(w) && !pool.includes(w) && fits(w)));
      }
      if (type === "dictate") return V.makeDictation(entry, "word", { domainId: hit.domain.id });
      return V.makeQuestion(entry, type, pool, random, { domainId: hit.domain.id });
    });
    return { studentId: sid, source: "daily", mode: "daily", items, position: 0, startedAt: now.toISOString() };
  }
  function recordReview(s, sid, k, correct, now = new Date(), climb = true) {
    const ln = need(s, sid);
    if (!KEY_RE.test(k)) throw Error("單字格式不正確");
    if (!own(ln.review, k) && Object.keys(ln.review).length >= MAX_SEEN) throw Error("複習紀錄已達上限");
    ln.review[k] = L.Vocab.grade(own(ln.review, k) ? ln.review[k] : null, correct, now, climb);
    return ln.review[k];
  }

  // 小遊戲（2026-11-26，js/games.js）：答對記成一次練習，不升級、不改複習日（遊戲的題目比複習簡單，不能讓字提早熟練）；
  // 答錯和複習答錯一樣，回到第 0 級、回到要複習的字裡。還沒學過的字（沒有複習紀錄）不記，回傳 null。
  function recordPractice(s, sid, k, correct, now = new Date()) {
    const ln = learner(s, sid);
    if (!ln || typeof k !== "string" || !KEY_RE.test(k) || !own(ln.review, k)) return null;
    const r = ln.review[k];
    ln.review[k] = correct
      ? { ...r, seen: r.seen + 1, right: r.right + 1, last: now.toISOString(), lastResult: true }
      : L.Vocab.grade(r, false, now);
    return ln.review[k];
  }

  // ---------- 統計 ----------
  function goalOn(ln, day) {
    const r = ln && own(ln.days, day) ? ln.days[day] : null;
    return Boolean(r && r.sets[0] && r.sets[0].done);
  }
  // 連續幾天達成目標（今天還沒完成時，算到昨天為止）
  function streak(ln, now = new Date()) {
    let day = dayKey(now),
      n = 0;
    if (!goalOn(ln, day)) day = addDays(day, -1);
    while (goalOn(ln, day)) {
      n++;
      day = addDays(day, -1);
    }
    return n;
  }
  // 最近 7 天（含今天）有沒有達成目標：[{ key, date, on, today }]
  function week(ln, now = new Date()) {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const k = dayKey(d);
      out.push({ key: k, date: d, on: goalOn(ln, k), today: i === 0 });
    }
    return out;
  }
  function stats(s, sid, now = new Date()) {
    const ln = learner(s, sid);
    if (!ln) return null;
    const recs = Object.values(ln.review);
    let goalDays = 0;
    for (const k of Object.keys(ln.days)) if (goalOn(ln, k)) goalDays++;
    return {
      learned: recs.length,
      mastered: recs.filter((r) => r.box >= L.Vocab.MASTERED).length,
      known: Object.values(ln.seen).filter((x) => x.known).length,
      sentences: ln.sentences.length,
      great: ln.sentences.filter((x) => x.fb && x.fb.v === "great").length,
      due: dueKeys(s, sid, now).length,
      streak: streak(ln, now),
      goalDays,
      goalToday: goalOn(ln, dayKey(now)),
    };
  }

  // ---------- AI 的回答 ----------
  // 批改：每一句都要有回饋（id 對得上、不多不少）；改好的句子要用到目標單字，要修改時不能和原句一樣。
  function validateFeedback(v, context) {
    if (!obj(v)) return fail(["回答必須是一個 JSON 物件"]);
    if (!Array.isArray(v.items)) return fail(["缺少 items（每一句的回饋）"]);
    const expected = context && Array.isArray(context.items) ? context.items : [];
    const e = [];
    const byId = new Map();
    v.items.forEach((it, i) => {
      if (!obj(it) || typeof it.id !== "string" || !it.id.trim()) {
        e.push(`第 ${i + 1} 筆回饋缺少 id`);
        return;
      }
      const id = it.id.trim();
      if (byId.has(id)) e.push(`id「${id.slice(0, 24)}」的回饋重複了`);
      else byId.set(id, it);
    });
    for (const id of byId.keys())
      if (!expected.some((x) => x.id === id)) e.push(`多了一筆回饋：id「${id.slice(0, 24)}」不是這次的句子`);
    const items = [];
    expected.forEach((x, i) => {
      const label = `第 ${i + 1} 句（${x.words.map((w) => w.word).join("、")}）`;
      const it = byId.get(x.id);
      if (!it) return e.push(label + "沒有回饋");
      const verdict = typeof it.verdict === "string" ? it.verdict.trim().toLowerCase() : "";
      if (!own(VERDICTS, verdict)) e.push(label + "：verdict 必須是 great、fix 或 retry");
      const corrected = text(it.corrected, 400, true);
      if (corrected === null) e.push(label + "：corrected（改好的句子）必須是 1 至 400 字");
      else {
        if (CJK.test(corrected)) e.push(label + "：corrected（改好的句子）要用英文寫");
        if ((verdict === "fix" || verdict === "retry") && corrected === clean(x.text))
          e.push(label + "：標成要修改，但改好的句子和原句一樣");
        if (!x.words.some((w) => uses(corrected, w)))
          e.push(label + `：改好的句子要用到 ${x.words.map((w) => w.word).join(" 或 ")}`);
      }
      const note = text(it.note, 300, true);
      if (note === null) e.push(label + "：note（說明）必須是 1 至 300 字");
      const better = text(it.better, 400, false);
      if (better === null) e.push(label + "：better（更自然的寫法）最多 400 字");
      items.push({ id: x.id, verdict, corrected, note, ...(better ? { better } : {}) });
    });
    const summary = text(v.summary, 300, false);
    if (summary === null) e.push("summary（整體建議）最多 300 字");
    if (!expected.length) e.push("這次沒有要批改的句子");
    if (e.length) return fail(e);
    return { ok: true, value: { items, summary: summary || "" }, errors: [] };
  }
  // AI 幫忙加字：每個字的格式都要對；這個領域已經有的字略過（skipped）
  function validateWordList(v, context) {
    if (!obj(v) || !Array.isArray(v.words)) return fail(["缺少 words（單字清單）"]);
    if (!v.words.length || v.words.length > 60) return fail(["words 必須有 1 至 60 個字"]);
    const existing = new Set(context && Array.isArray(context.existing) ? context.existing : []);
    const e = [],
      words = [],
      skipped = [],
      seen = new Map();
    v.words.forEach((w, i) => {
      const shown = obj(w) && typeof w.word === "string" && w.word.trim() ? `（${cleanWord(w.word).slice(0, 40)}）` : "";
      const label = `第 ${i + 1} 個字${shown}`;
      const r = checkWord(w, label);
      if (r.errors.length) return e.push(...r.errors);
      const k = key(r.value.word);
      if (seen.has(k)) return e.push(`${label}：和第 ${seen.get(k) + 1} 個字重複`);
      seen.set(k, i);
      if (existing.has(k)) skipped.push(r.value.word);
      else words.push(r.value);
    });
    if (e.length) return fail(e);
    if (!words.length) return fail(["每個字都已經在這個領域裡了，請換一些新的字。"]);
    return { ok: true, value: { words, skipped }, errors: [] };
  }
  // ChatGPT 的回答：前後文字、程式碼框都略過；用第一個通過檢查的內容，都不通過時回報錯誤最少的那一份。
  function parseWith(validate, wanted, text, context) {
    try {
      const { values, error } = L.Validator.parseCandidates(text);
      if (!values.length) throw error || Error("找不到可讀取的資料");
      let best = null,
        rank = null;
      for (const value of values) {
        const r = validate(value, context);
        if (r.ok) return r;
        const score = [obj(value) && wanted in value ? 0 : 1, r.errors.length];
        if (!best || score[0] < rank[0] || (score[0] === rank[0] && score[1] < rank[1])) {
          best = r;
          rank = score;
        }
      }
      return best;
    } catch (err) {
      return fail(["無法讀取回答：" + err.message]);
    }
  }
  const parseFeedback = (text, context) => parseWith(validateFeedback, "items", text, context);
  const parseWords = (text, context) => parseWith(validateWordList, "words", text, context);

  // ---------- 儲存檢查（備份還原、每次寫入） ----------
  function validateStore(v, studentIds) {
    const bad = (m) => {
      throw Error("資料備份無效：每日新字" + m);
    };
    if (!obj(v) || !obj(v.learners)) bad("的結構");
    const domainIds = new Set();
    if (v.domains !== undefined) {
      if (!Array.isArray(v.domains) || !v.domains.length || v.domains.length > MAX_DOMAINS) bad("的領域數量");
      const names = new Set();
      v.domains.forEach((d) => {
        if (
          !obj(d) ||
          !L.Validator.isId(d.id) ||
          domainIds.has(d.id) ||
          (d.createdAt !== undefined && !date(d.createdAt)) ||
          (d.updatedAt !== undefined && !date(d.updatedAt)) ||
          (d.builtin !== undefined && !(typeof d.builtin === "string" && L.Validator.isId(d.builtin)))
        )
          bad("的領域識別碼或日期");
        let name, note;
        try {
          name = domainName(d.name);
          note = domainNote(d.note);
        } catch (err) {
          bad("的領域名稱：" + err.message);
        }
        if (name !== d.name || note !== (d.note || "")) bad("的領域名稱格式");
        if (names.has(nameKey(name))) bad("的領域名稱重複");
        names.add(nameKey(name));
        domainIds.add(d.id);
        if (!Array.isArray(d.words) || d.words.length > MAX_DOMAIN_WORDS) bad("的單字數量");
        const keys = new Set();
        d.words.forEach((w) => {
          const r = checkWord(w, "");
          if (r.errors.length) bad("的單字：" + r.errors[0].replace(/^：/, ""));
          const k = key(r.value.word);
          if (keys.has(k)) bad("的單字重複");
          keys.add(k);
        });
      });
    }
    const keyOk = (k) => typeof k === "string" && KEY_RE.test(k);
    const idOk = (x) => typeof x === "string" && x.length > 0 && x.length <= 80;
    for (const [sid, ln] of Object.entries(v.learners)) {
      if (!studentIds.has(sid) || !obj(ln)) bad("的學習紀錄參照學生不存在");
      if (!own(LEVELS, ln.level)) bad("的程度");
      if (
        !Array.isArray(ln.domains) ||
        ln.domains.length > MAX_DOMAINS ||
        !ln.domains.every((id) => L.Validator.isId(id)) ||
        new Set(ln.domains).size !== ln.domains.length
      )
        bad("的領域設定");
      if (!date(ln.createdAt)) bad("的建立日期");
      if (!obj(ln.days) || Object.keys(ln.days).length > MAX_DAYS) bad("的每日紀錄");
      for (const [day, rec] of Object.entries(ln.days)) {
        if (!isDay(day) || !obj(rec) || !Array.isArray(rec.sets) || !rec.sets.length || rec.sets.length > MAX_SETS)
          bad("的每日紀錄格式");
        if (rec.note !== undefined && (typeof rec.note !== "string" || chars(rec.note) > 300)) bad("的每日建議");
        rec.sets.forEach((set) => {
          if (
            !obj(set) ||
            !Array.isArray(set.words) ||
            set.words.length > MAX_SET ||
            !(set.done === null || date(set.done)) ||
            !set.words.every((w) => obj(w) && keyOk(w.k) && idOk(w.d) && (w.adv === undefined || w.adv === true))
          )
            bad("的每日單字格式");
        });
      }
      if (!obj(ln.seen) || Object.keys(ln.seen).length > MAX_SEEN) bad("的學過的字");
      for (const [k, x] of Object.entries(ln.seen))
        if (!keyOk(k) || !obj(x) || !idOk(x.d) || !isDay(x.day) || (x.known !== undefined && x.known !== true))
          bad("的學過的字格式");
      if (!obj(ln.review) || Object.keys(ln.review).length > MAX_SEEN) bad("的複習紀錄");
      for (const [k, r] of Object.entries(ln.review))
        if (
          !keyOk(k) ||
          !obj(r) ||
          !Number.isInteger(r.box) ||
          r.box < 0 ||
          r.box >= L.Vocab.BOXES.length ||
          ![r.seen, r.right, r.wrong].every((n) => Number.isInteger(n) && n >= 0) ||
          r.right + r.wrong !== r.seen ||
          !date(r.due) ||
          !date(r.last) ||
          typeof r.lastResult !== "boolean" ||
          (r.lastWrong !== undefined && !date(r.lastWrong))
        )
          bad("的複習紀錄格式");
      if (!Array.isArray(ln.sentences) || ln.sentences.length > MAX_SENTENCES) bad("的句子數量");
      const ids = new Set();
      ln.sentences.forEach((x) => {
        if (
          !obj(x) ||
          typeof x.id !== "string" ||
          !/^s[a-z0-9-]{1,40}$/.test(x.id) ||
          ids.has(x.id) ||
          !isDay(x.day) ||
          !["word", "mix"].includes(x.kind) ||
          !Array.isArray(x.k) ||
          !x.k.length ||
          x.k.length > 10 ||
          (x.kind === "word" && x.k.length !== 1) ||
          !x.k.every(keyOk) ||
          typeof x.text !== "string" ||
          !x.text.trim() ||
          chars(x.text) > MAX_TEXT ||
          !date(x.at) ||
          (x.was !== undefined && (typeof x.was !== "string" || !x.was.trim() || chars(x.was) > MAX_TEXT)) ||
          (x.chunk !== undefined && (typeof x.chunk !== "string" || !x.chunk.trim() || chars(x.chunk) > CHUNK_MAX))
        )
          bad("的句子格式");
        ids.add(x.id);
        if (x.fb !== undefined) {
          const f = x.fb;
          if (
            !obj(f) ||
            !own(VERDICTS, f.v) ||
            typeof f.c !== "string" ||
            !f.c.trim() ||
            chars(f.c) > 400 ||
            typeof f.n !== "string" ||
            !f.n.trim() ||
            chars(f.n) > 300 ||
            (f.b !== undefined && (typeof f.b !== "string" || chars(f.b) > 400)) ||
            (f.ok !== undefined && f.ok !== true) ||
            !date(f.at)
          )
            bad("的批改格式");
        }
      });
    }
    return v;
  }

  L.Daily = {
    SIZE,
    MAX_SET,
    LEVELS,
    WORD_LEVELS,
    VERDICTS,
    MAX_FAMILY,
    MAX_CHUNKS,
    FORM_KEYS,
    defaultLevel,
    MAX_TEXT,
    MAX_DOMAINS,
    MAX_DOMAIN_WORDS,
    MAX_SENTENCES,
    FEEDBACK_SCHEMA,
    WORDS_SCHEMA,
    NO_MORE,
    dayKey,
    addDays,
    uses,
    usedForm,
    familyOf,
    formsOf,
    chunksOf,
    blocksOf,
    orderStart,
    orderTry,
    usesChunk,
    chunkUsed,
    full,
    check,
    checkWord,
    builtins,
    domains,
    customized,
    getDomain,
    index,
    materialize,
    addDomain,
    checkNewDomain,
    addCustomDomain,
    editDomain,
    removeDomain,
    addWords,
    editWord,
    removeWord,
    builtinStatus,
    restoreBuiltin,
    learner,
    setup,
    chosen,
    pickWords,
    resolve,
    dayView,
    today,
    start,
    markKnown,
    unknow,
    setAdvanced,
    finishSet,
    addSet,
    sentencesOf,
    addSentence,
    editSentence,
    saveSentence,
    removeSentence,
    pending,
    item,
    adopt,
    applyFeedback,
    reviewRecords,
    dueKeys,
    nextDue,
    buildReview,
    recordReview,
    recordPractice,
    streak,
    week,
    stats,
    validateFeedback,
    validateWordList,
    parseFeedback,
    parseWords,
    validateStore,
  };
})(typeof window !== "undefined" ? window : globalThis);
