(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 英文小幫手（每日新字用，全部在這台裝置上計算，不連網）：
  // - inflect：一個字的變化（動詞的時態、名詞的單複數、形容詞的比較級）
  // - table、suggest：字卡上的「字的變化」，以及「換個形式再造一句」的建議
  // - findUse：句子裡用了這個字（或同一家族的字）的哪一種形式、是什麼時態
  // - grammar：常見文法錯誤的即時提醒。只抓有把握的錯誤，每一項都附上改好的寫法；
  //   沒把握的（例如要看上下文才知道對不對）一律不提醒，交給 AI 批改。
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const lower = (x) => String(x).toLowerCase();
  const set = (text) => new Set(text.trim().split(/\s+/));
  const capFirst = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  // 照原本的大小寫：原本開頭大寫，改好的也開頭大寫
  const likeCase = (orig, x) => (/^[A-Z]/.test(orig) && /^[a-z]/.test(x) ? capFirst(x) : x);

  // ---------- 動詞 ----------
  // 不規則動詞：原形 → [過去式, 過去分詞]
  const IRREGULAR_VERBS = {
    arise: ["arose", "arisen"], awake: ["awoke", "awoken"], be: ["was", "been"], bear: ["bore", "borne"],
    beat: ["beat", "beaten"], become: ["became", "become"], befall: ["befell", "befallen"], begin: ["began", "begun"],
    behold: ["beheld", "beheld"], bend: ["bent", "bent"], beset: ["beset", "beset"], bet: ["bet", "bet"],
    bid: ["bid", "bid"], bind: ["bound", "bound"], bite: ["bit", "bitten"], bleed: ["bled", "bled"],
    blow: ["blew", "blown"], break: ["broke", "broken"], breed: ["bred", "bred"], bring: ["brought", "brought"],
    broadcast: ["broadcast", "broadcast"], build: ["built", "built"], burst: ["burst", "burst"], buy: ["bought", "bought"],
    cast: ["cast", "cast"], catch: ["caught", "caught"], choose: ["chose", "chosen"], cling: ["clung", "clung"],
    come: ["came", "come"], cost: ["cost", "cost"], creep: ["crept", "crept"], cut: ["cut", "cut"],
    deal: ["dealt", "dealt"], dig: ["dug", "dug"], do: ["did", "done"], draw: ["drew", "drawn"],
    drink: ["drank", "drunk"], drive: ["drove", "driven"], eat: ["ate", "eaten"], fall: ["fell", "fallen"],
    feed: ["fed", "fed"], feel: ["felt", "felt"], fight: ["fought", "fought"], find: ["found", "found"],
    flee: ["fled", "fled"], fling: ["flung", "flung"], fly: ["flew", "flown"], forbid: ["forbade", "forbidden"],
    forecast: ["forecast", "forecast"], foresee: ["foresaw", "foreseen"], foretell: ["foretold", "foretold"],
    forget: ["forgot", "forgotten"], forgive: ["forgave", "forgiven"], forgo: ["forwent", "forgone"],
    freeze: ["froze", "frozen"], get: ["got", "gotten"], give: ["gave", "given"], go: ["went", "gone"],
    grind: ["ground", "ground"], grow: ["grew", "grown"], hang: ["hung", "hung"], have: ["had", "had"],
    hear: ["heard", "heard"], hide: ["hid", "hidden"], hit: ["hit", "hit"], hold: ["held", "held"],
    hurt: ["hurt", "hurt"], keep: ["kept", "kept"], kneel: ["knelt", "knelt"], know: ["knew", "known"],
    lay: ["laid", "laid"], lead: ["led", "led"], leave: ["left", "left"], lend: ["lent", "lent"],
    let: ["let", "let"], light: ["lit", "lit"], lose: ["lost", "lost"], make: ["made", "made"],
    mean: ["meant", "meant"], meet: ["met", "met"], offset: ["offset", "offset"], pay: ["paid", "paid"],
    put: ["put", "put"], quit: ["quit", "quit"], read: ["read", "read"], rid: ["rid", "rid"],
    ride: ["rode", "ridden"], ring: ["rang", "rung"], rise: ["rose", "risen"], run: ["ran", "run"],
    say: ["said", "said"], see: ["saw", "seen"], seek: ["sought", "sought"], sell: ["sold", "sold"],
    send: ["sent", "sent"], set: ["set", "set"], shake: ["shook", "shaken"], shed: ["shed", "shed"],
    shine: ["shone", "shone"], shoot: ["shot", "shot"], show: ["showed", "shown"], shrink: ["shrank", "shrunk"],
    shut: ["shut", "shut"], sing: ["sang", "sung"], sink: ["sank", "sunk"], sit: ["sat", "sat"],
    sleep: ["slept", "slept"], slide: ["slid", "slid"], speak: ["spoke", "spoken"], speed: ["sped", "sped"],
    spend: ["spent", "spent"], spin: ["spun", "spun"], split: ["split", "split"], spread: ["spread", "spread"],
    stand: ["stood", "stood"], steal: ["stole", "stolen"], stick: ["stuck", "stuck"], sting: ["stung", "stung"],
    strike: ["struck", "struck"], swear: ["swore", "sworn"], sweep: ["swept", "swept"], swim: ["swam", "swum"],
    swing: ["swung", "swung"], take: ["took", "taken"], teach: ["taught", "taught"], tear: ["tore", "torn"],
    tell: ["told", "told"], think: ["thought", "thought"], throw: ["threw", "thrown"], thrust: ["thrust", "thrust"],
    understand: ["understood", "understood"], upset: ["upset", "upset"], wake: ["woke", "woken"],
    wear: ["wore", "worn"], weave: ["wove", "woven"], weep: ["wept", "wept"], win: ["won", "won"],
    wind: ["wound", "wound"], withdraw: ["withdrew", "withdrawn"], write: ["wrote", "written"],
  };
  // 另一種也常見的寫法（只用來認出句子裡用了這個字，字卡上不顯示）
  const ALT_FORMS = {
    learn: ["learnt"], burn: ["burnt"], dream: ["dreamt"], spell: ["spelt"], spill: ["spilt"], smell: ["smelt"],
    leap: ["leapt"], prove: ["proven"], show: ["showed"], get: ["got"], dive: ["dove"], fit: ["fit"],
    shine: ["shined"], hang: ["hanged"], speed: ["speeded"], light: ["lighted"],
  };
  // 字首加上不規則動詞：rebuild → rebuilt、oversee → overseen、mislead → misled
  const PREFIXES = ["counter", "inter", "under", "over", "fore", "with", "mis", "out", "pre", "sub", "re", "un", "up"];
  const NOT_PREFIXED = new Set(["relay", "inter"]);
  function irregular(base) {
    const b = lower(base);
    if (own(IRREGULAR_VERBS, b)) return IRREGULAR_VERBS[b];
    if (NOT_PREFIXED.has(b)) return null;
    for (const p of PREFIXES)
      if (b.startsWith(p) && b.length - p.length >= 2) {
        const rest = b.slice(p.length);
        if (own(IRREGULAR_VERBS, rest)) return IRREGULAR_VERBS[rest].map((f) => p + f);
      }
    return null;
  }
  // 重音在最後的多音節動詞：加 ed、ing 時重複最後一個子音（admitted、preferred、controlling）
  const DOUBLE_FINAL = set(`admit commit submit permit omit emit remit transmit acquit allot refer prefer defer confer
    infer transfer deter occur recur incur concur control patrol compel expel propel repel dispel excel rebel regret
    abet equip embed debug unplug kidnap format program overlap unwrap outwit befit annul extol handicap zigzag
    begin forget upset offset output input outbid outrun rerun reset preset sublet undercut overrun underpin outfit`);
  const DOUBLE_PREFIXES = ["over", "under", "out", "mis", "pre", "sub", "re", "un", "up"];
  const C_TO_CK = set("panic picnic mimic traffic frolic");
  const isVowel = (c) => c !== "" && "aeiou".includes(c);
  function syllables(w) {
    const x = lower(w).replace(/[^a-z]/g, "");
    if (!x) return 0;
    let n = (x.match(/[aeiouy]+/g) || []).length;
    if (n > 1 && x.endsWith("e") && !/[^aeiou]le$/.test(x) && !/[aeiouy]e$/.test(x)) n--;
    return Math.max(1, n);
  }
  // 子音＋單一母音＋子音結尾（stop、plan、ship），最後一個字母不是 w、x、y
  function cvc(w) {
    const x = lower(w).replace(/qu/g, "q");
    const a = x.slice(-3, -2),
      b = x.slice(-2, -1),
      c = x.slice(-1);
    return /^[a-z]$/.test(c) && !isVowel(c) && !"wxy".includes(c) && isVowel(b) && (x.length === 2 || !isVowel(a));
  }
  function doubles(w) {
    const x = lower(w);
    if (DOUBLE_FINAL.has(x)) return true;
    if (syllables(x) === 1) return cvc(x);
    for (const p of DOUBLE_PREFIXES)
      if (x.startsWith(p) && x.length - p.length >= 3) {
        const rest = x.slice(p.length);
        if (syllables(rest) === 1 && cvc(rest) && !/^[aeiou]/.test(rest)) return true;
      }
    return false;
  }
  // 一個字（不含空格）的規則變化
  function verbWord(w) {
    const x = lower(w);
    if (x === "be") return { base: w, s: "is", past: "was", pp: "been", ing: "being" };
    const irr = irregular(x);
    const consonantY = /[^aeiou]y$/.test(x);
    const dbl = doubles(x);
    const last = w.slice(-1);
    let s;
    if (x === "have") s = "has";
    else if (consonantY) s = w.slice(0, -1) + "ies";
    else if (/(s|x|z|ch|sh|o)$/.test(x)) s = w + "es";
    else s = w + "s";
    let ed;
    if (C_TO_CK.has(x)) ed = w + "ked";
    else if (x.endsWith("e")) ed = w + "d";
    else if (consonantY) ed = w.slice(0, -1) + "ied";
    else if (dbl) ed = w + last + "ed";
    else ed = w + "ed";
    let ing;
    if (C_TO_CK.has(x)) ing = w + "king";
    else if (x.endsWith("ie")) ing = w.slice(0, -2) + "ying";
    else if (/(ee|ye|oe)$/.test(x) || x === "be") ing = w + "ing";
    else if (x.endsWith("e") && x.length > 2) ing = w.slice(0, -1) + "ing";
    else if (dbl) ing = w + last + "ing";
    else ing = w + "ing";
    const past = irr ? irr[0] : ed,
      pp = irr ? irr[1] : ed;
    return { base: w, s, past, pp, ing };
  }
  // 片語動詞（look after）變第一個字；有連字號的（fine-tune）變最後一段
  function verbForms(word) {
    const w = String(word).trim();
    if (/\s/.test(w)) {
      const [head, ...rest] = w.split(/\s+/);
      const f = verbWord(head);
      const tail = " " + rest.join(" ");
      return { base: w, s: f.s + tail, past: f.past + tail, pp: f.pp + tail, ing: f.ing + tail, alt: [] };
    }
    if (w.includes("-")) {
      const i = w.lastIndexOf("-");
      const head = w.slice(0, i + 1);
      const f = verbWord(w.slice(i + 1));
      return { base: w, s: head + f.s, past: head + f.past, pp: head + f.pp, ing: head + f.ing, alt: [] };
    }
    const f = verbWord(w);
    return { ...f, alt: own(ALT_FORMS, lower(w)) ? ALT_FORMS[lower(w)] : [] };
  }

  // ---------- 名詞 ----------
  const IRREGULAR_PLURALS = {
    person: "people", salesperson: "salespeople", child: "children", man: "men", woman: "women", foot: "feet",
    tooth: "teeth", mouse: "mice", goose: "geese", ox: "oxen", analysis: "analyses", basis: "bases",
    crisis: "crises", criterion: "criteria", phenomenon: "phenomena", thesis: "theses", hypothesis: "hypotheses",
    diagnosis: "diagnoses", axis: "axes", matrix: "matrices", curriculum: "curricula", datum: "data",
    cactus: "cacti", stimulus: "stimuli", fungus: "fungi", nucleus: "nuclei", radius: "radii", alumnus: "alumni",
    half: "halves", knife: "knives", leaf: "leaves", life: "lives", loaf: "loaves", self: "selves",
    shelf: "shelves", thief: "thieves", wife: "wives", wolf: "wolves", calf: "calves", potato: "potatoes",
    tomato: "tomatoes", hero: "heroes", echo: "echoes", veto: "vetoes", quiz: "quizzes", sheep: "sheep",
    fish: "fish", deer: "deer", species: "species", series: "series", aircraft: "aircraft", means: "means",
    offspring: "offspring",
  };
  const MAN_WORDS = set(`chairman salesman businessman businesswoman spokesman spokeswoman foreman workman craftsman
    middleman fisherman policeman policewoman fireman postman freshman gentleman cameraman layman`);
  // 不可數名詞（沒有複數）
  const UNCOUNTABLE = new Set(
    `information advice furniture equipment feedback homework software hardware knowledge luggage baggage data money
    privacy automation procurement electricity maintenance compliance cleaning transparency growth accuracy research
    traffic news machinery jewelry scenery garbage rubbish weather music teamwork shopping marketing advertising
    branding pricing planning training coding programming computing packaging billing consulting sampling scheduling
    labeling outsourcing mro`
      .trim()
      .split(/\s+/)
      .concat([
        "artificial intelligence", "machine learning", "generative ai", "image recognition", "speech recognition",
        "natural language processing", "computer vision", "responsible ai", "synthetic data", "training data",
        "due diligence", "strategic sourcing", "dual sourcing", "guided buying", "demand management",
        "supplier relationship management", "total cost of ownership", "return on investment", "maverick spend",
        "tail spend", "scope creep", "travel and expense", "indirect procurement", "direct procurement",
        "human in the loop", "time and materials",
      ]),
  );
  // 本來就是複數形的名詞
  const PLURAL_ONLY = new Set([
    "office supplies", "payment terms", "terms and conditions", "incoterms", "cost savings", "facilities",
    "professional services", "liquidated damages", "goods", "savings", "earnings", "proceeds",
  ]);
  const PREPS = set("of for on in to with at by from under over");
  const matchCase = (orig, x) => (/^[A-Z]/.test(orig) ? capFirst(x) : x);
  function pluralWord(w) {
    if (w.includes("-")) {
      const i = w.lastIndexOf("-");
      return w.slice(0, i + 1) + pluralWord(w.slice(i + 1));
    }
    const x = lower(w);
    if (/^[A-Z0-9]{2,}$/.test(w)) return w + "s";
    if (own(IRREGULAR_PLURALS, x)) return matchCase(w, IRREGULAR_PLURALS[x]);
    if (MAN_WORDS.has(x)) return w.slice(0, -2) + "en";
    if (/[^aeiou]y$/.test(x)) return w.slice(0, -1) + "ies";
    if (/(s|x|z|ch|sh)$/.test(x)) return w + "es";
    return w + "s";
  }
  // 片語的複數：變中心的那個字（purchase orders、requests for proposal、conflicts of interest）
  function plural(word) {
    const w = String(word).trim();
    if (!/\s/.test(w)) return pluralWord(w);
    const parts = w.split(/\s+/);
    const p = parts.findIndex((x, i) => i > 0 && PREPS.has(lower(x)));
    const head = p > 0 ? p - 1 : parts.length - 1;
    parts[head] = pluralWord(parts[head]);
    return parts.join(" ");
  }
  function nounCount(word, forms) {
    const x = lower(String(word).trim());
    if (forms && own(forms, "pl")) return forms.pl ? "count" : "uncount";
    if (PLURAL_ONLY.has(x)) return "plural";
    if (UNCOUNTABLE.has(x) || /\s(?:and|&)\s/.test(x)) return "uncount";
    return "count";
  }

  // ---------- 形容詞 ----------
  const IRREGULAR_ADJ = {
    good: ["better", "best"], bad: ["worse", "worst"], far: ["farther", "farthest"], little: ["less", "least"],
    many: ["more", "most"], much: ["more", "most"], well: ["better", "best"], ill: ["worse", "worst"],
  };
  const NON_GRADABLE = set(`quarterly annual monthly weekly daily yearly digital electric electrical artificial
    generative synthetic neural automatic manual financial final total main chief principal wooden plastic`);
  const ER_TWO = set("simple gentle narrow quiet clever shallow humble noble subtle");
  function compare(word) {
    const w = String(word).trim(),
      x = lower(w);
    if (NON_GRADABLE.has(x)) return null;
    if (/[\s-]/.test(x) || !/^[a-z]+$/.test(x)) return { er: "more " + w, est: "most " + w, more: true };
    if (own(IRREGULAR_ADJ, x)) return { er: IRREGULAR_ADJ[x][0], est: IRREGULAR_ADJ[x][1], more: false };
    const n = syllables(x);
    const consonantY = /[^aeiou]y$/.test(x);
    if (n === 1 || ER_TWO.has(x) || (n === 2 && consonantY)) {
      if (x.endsWith("e")) return { er: w + "r", est: w + "st", more: false };
      if (consonantY) return { er: w.slice(0, -1) + "ier", est: w.slice(0, -1) + "iest", more: false };
      if (n === 1 && cvc(x)) return { er: w + w.slice(-1) + "er", est: w + w.slice(-1) + "est", more: false };
      return { er: w + "er", est: w + "est", more: false };
    }
    return { er: "more " + w, est: "most " + w, more: true };
  }

  // ---------- 一個字的變化 ----------
  const FORM_KEYS = ["s", "past", "pp", "ing", "pl", "er", "est"];
  // 詞性：可能有好幾個（n./v.）；第一個是字卡上顯示的那一個
  function kindsOf(pos) {
    const p = lower(pos || "");
    const found = [];
    const at = (re) => {
      const m = p.match(re);
      return m ? m.index : -1;
    };
    const marks = [
      ["verb", at(/\bv\b|\bv[it]\b|\bverb|(?<!助)動詞/)],
      ["noun", at(/\bn\b|\bnoun|名詞/)],
      ["adj", at(/\badj\b|形容/)],
      ["adv", at(/\badv\b|副詞/)],
      ["phrase", at(/\bphr|片語/)],
    ];
    for (const [k, i] of marks.sort((a, b) => a[1] - b[1])) if (i >= 0) found.push(k);
    return found;
  }
  const kindOf = (pos) => kindsOf(pos)[0] || "";
  const POS_NAMES = { verb: "動詞", noun: "名詞", adj: "形容詞", adv: "副詞", phrase: "片語" };
  const posName = (pos) => POS_NAMES[kindOf(pos)] || "";
  // forms：資料裡另外寫的變化（不規則的字），例如 { past: "bought" }、{ pl: "" }（不可數）
  function inflect(word, pos, forms) {
    const w = String(word || "").trim();
    const kinds = kindsOf(pos);
    const kind = kinds[0] || "";
    const open = !kinds.length || kinds.includes("phrase");
    const f = forms && typeof forms === "object" ? forms : {};
    const pick = (k, v) => (own(f, k) && typeof f[k] === "string" ? f[k] : v);
    const out = { word: w, kind, kinds, base: w };
    if (!w) return out;
    if (kinds.includes("verb") || open) {
      const v = verbForms(w);
      out.verb = {
        base: w,
        s: pick("s", v.s),
        past: pick("past", v.past),
        pp: pick("pp", own(f, "past") && !own(f, "pp") ? f.past : v.pp),
        ing: pick("ing", v.ing),
        alt: v.alt,
      };
    }
    if (kinds.includes("noun") || open) {
      const count = nounCount(w, f);
      out.noun = { count, pl: count === "count" ? pick("pl", plural(w)) : "" };
    }
    if (kinds.includes("adj")) {
      const c = compare(w);
      out.adj = c ? { er: pick("er", c.er), est: pick("est", c.est), more: c.more && !own(f, "er") } : null;
    }
    return out;
  }
  // a 還是 an（看下一個字的發音）；看不出來時回傳 null
  const CONSONANT_SOUND = /^(?:uni[cfloqtvs]|unani|use|usa|usu|usur|uten|uter|util|utop|ura|uri|uro|eu|ewe|one(?![a-z])|once|ouija|u-)/;
  const VOWEL_H = /^(?:hour|honest|honou?r|heir)/;
  const SKIP_H = /^h(?:istor|otel|erb|eroic|abitu|ysteri|ypoth|orrif)/;
  const WORD_ACRONYMS = set(`NASA NATO FIFA SIM RAM ROM LAN SARS MOOC SKU SWOT SMART LIDAR NAFTA OPEC UNESCO UNICEF
    ASAP GIF JPEG PIN CAPTCHA SCRUM RAG SOW`);
  function article(next) {
    const w = String(next || "").replace(/^["'“‘(]+/, "");
    if (!/^[A-Za-z]/.test(w)) return null;
    const core = w.replace(/[^A-Za-z-]+$/, "");
    if (/^[A-Z]{2,6}s?$/.test(core)) {
      if (WORD_ACRONYMS.has(core.replace(/s$/, ""))) return null;
      return "AEFHILMNORSX".includes(core[0]) ? "an" : "a";
    }
    if (/^[A-Za-z]$/.test(core)) return core === core.toUpperCase() ? ("AEFHILMNORSX".includes(core) ? "an" : "a") : null;
    const x = lower(core);
    if (/^x-/.test(x)) return "an";
    if (x.startsWith("h")) return VOWEL_H.test(x) ? "an" : SKIP_H.test(x) ? null : "a";
    if (/^[aeiou]/.test(x)) return CONSONANT_SOUND.test(x) ? "a" : "an";
    return "a";
  }
  // 字卡上的「字的變化」：[{ key, label, text }]
  function table(entry) {
    const t = inflect(entry.word, entry.pos, entry.forms);
    const rows = [];
    if (t.kind === "verb" && t.verb) {
      const v = t.verb;
      rows.push({ key: "present", label: "現在式", text: `${v.base} / ${v.s}` });
      rows.push({ key: "past", label: "過去式", text: v.past });
      rows.push({ key: "perfect", label: "完成式", text: `have / has ${v.pp}` });
      rows.push({ key: "prog", label: "進行式", text: `am / is / are ${v.ing}` });
      rows.push({ key: "future", label: "未來式", text: `will ${v.base}` });
    } else if (t.kind === "noun" && t.noun) {
      if (t.noun.count === "count") {
        rows.push({ key: "one", label: "單數", text: `${article(t.base) || "a"} ${t.base}` });
        rows.push({ key: "pl", label: "複數", text: t.noun.pl });
      } else if (t.noun.count === "uncount") rows.push({ key: "one", label: "不可數", text: `${t.base}（沒有複數）` });
      else rows.push({ key: "one", label: "複數名詞", text: t.base });
    } else if (t.kind === "adj" && t.adj) {
      rows.push({ key: "er", label: "比較級", text: t.adj.er });
      rows.push({ key: "est", label: "最高級", text: t.adj.est });
    }
    return rows;
  }

  // ---------- 句子裡用了哪一種形式 ----------
  const WORD_RE = /[A-Za-z]+(?:['’‘][A-Za-z]+)*/g;
  function tokenize(text) {
    const out = [];
    const t = String(text);
    let m;
    WORD_RE.lastIndex = 0;
    while ((m = WORD_RE.exec(t))) out.push({ w: m[0], lw: lower(m[0]).replace(/[’‘]/g, "'"), start: m.index, end: m.index + m[0].length });
    return out;
  }
  // 縮寫拆開來看：didn't → did not、I've → I have、won't → will not
  function expand(lw) {
    if (lw.endsWith("n't")) {
      const b = lw.slice(0, -3);
      return [{ wo: "will", ca: "can", sha: "shall", ai: "is" }[b] || b, "not"];
    }
    const m = lw.match(/^(.+)'(ve|ll|re|m|d|s)$/);
    if (m) return [m[1], { ve: "have", ll: "will", re: "are", m: "am", d: "'d", s: "'s" }[m[2]]];
    return [lw];
  }
  const SKIP_ADVERBS = set(`not never already just also always often usually really still finally recently even ever
    probably quickly carefully successfully soon now sometimes rarely seldom actually certainly definitely simply easily
    only again completely slowly clearly accurately automatically frequently regularly quietly suddenly almost nearly
    hardly barely mostly partly fully all both`);
  // 這個位置前面的字（拆開縮寫、略過副詞），最近的在前面，最多 3 個
  function before(text, start) {
    const toks = tokenize(String(text).slice(0, start));
    const out = [];
    for (let i = toks.length - 1; i >= 0 && out.length < 3; i--) {
      const parts = expand(toks[i].lw);
      for (let j = parts.length - 1; j >= 0 && out.length < 3; j--) if (!SKIP_ADVERBS.has(parts[j])) out.push(parts[j]);
    }
    return out;
  }
  const BE_PRESENT = set("am is are 's"),
    BE_PAST = set("was were"),
    BE_ANY = set("am is are was were be been being 's get gets got getting"),
    MODALS = set("can could may might must should would shall 'd"),
    PAST_TIME = /\b(?:yesterday|last (?:night|week|month|year|time|quarter|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|ago|in (?:19|20)\d\d)\b/i;
  const SUBJECTS = set("i you he she it we they");
  const AUX_ANY = set("am is are was were be been being have has had do does did will would shall should can could may might must");
  function verbLabel(key, v, prev, text) {
    // 問句的主詞在助動詞後面（Did you…?、Will they…?）：看主詞前面的助動詞
    const shifted = SUBJECTS.has(prev[0]) && AUX_ANY.has(prev[1]) ? prev.slice(1) : prev;
    const [p1, p2, p3] = shifted;
    if (key === "ing") {
      if (BE_PRESENT.has(p1)) return { key: "prog", label: "現在進行式" };
      if (BE_PAST.has(p1)) return { key: "prog", label: "過去進行式" };
      if (p1 === "be" && p2 === "will") return { key: "prog", label: "未來進行式" };
      if (p1 === "been") return { key: "prog", label: "完成進行式" };
      return { key: "ing", label: "-ing 形式" };
    }
    if (key === "pp" || key === "pastpp") {
      if (p1 === "have" || p1 === "has") return { key: "perfect", label: p2 === "will" ? "未來完成式" : "現在完成式" };
      if (p1 === "had" || p1 === "'d") return { key: "perfect", label: "過去完成式" };
      if (BE_ANY.has(p1) && p1 !== "'s") return { key: "passive", label: "被動語態" };
      return key === "pastpp" ? { key: "past", label: "過去式" } : { key: "pp", label: "過去分詞" };
    }
    if (key === "past") return { key: "past", label: "過去式" };
    if (key === "s") return { key: "present", label: "現在式（第三人稱單數）" };
    // 原形
    if (p1 === "will" || p1 === "shall") return { key: "future", label: "未來式" };
    if (p1 === "to")
      return p2 === "going" && (BE_ANY.has(p3) || p3 === undefined)
        ? { key: "future", label: "未來式（be going to）" }
        : { key: "inf", label: "不定詞（to＋原形）" };
    if (MODALS.has(p1)) return { key: "modal", label: "助動詞＋原形" };
    if (p1 === "did") return { key: "past", label: "過去式（did＋原形）" };
    if (v && v.past === v.base && PAST_TIME.test(text)) return { key: "past", label: "過去式" };
    return { key: "present", label: "現在式" };
  }
  // 同一個拼法也可能是動詞（price、plan、budget）：前面是 to、助動詞或 I、we、they 時當動詞
  const VERB_BEFORE = set("to will would can could should may might must shall do does did not i you we they he she it 'd");
  function candidates(entry, family) {
    const out = [];
    const push = (surface, kind, key, fam, t) => {
      if (surface && /[A-Za-z]/.test(surface) && !out.some((c) => c.surface === lower(surface) && c.kind === kind && c.fam === fam))
        out.push({ surface: lower(surface), kind, key, fam, t });
    };
    const addAll = (w, pos, forms, fam) => {
      const t = inflect(w, pos, forms);
      if (!t.base) return;
      if (t.kinds.includes("adj")) {
        push(t.base, "adj", "adj", fam, t);
        if (t.adj && !t.adj.more) {
          push(t.adj.er, "adj", "er", fam, t);
          push(t.adj.est, "adj", "est", fam, t);
        }
      }
      if (t.kinds.includes("adv")) push(t.base, "adv", "base", fam, t);
      if (t.noun) {
        push(t.base, "noun", "one", fam, t);
        if (t.noun.pl && lower(t.noun.pl) !== lower(t.base)) push(t.noun.pl, "noun", "pl", fam, t);
      }
      if (t.verb) {
        const v = t.verb;
        push(v.base, "verb", "base", fam, t);
        push(v.s, "verb", "s", fam, t);
        if (lower(v.past) === lower(v.pp)) push(v.past, "verb", "pastpp", fam, t);
        else {
          push(v.past, "verb", "past", fam, t);
          push(v.pp, "verb", "pp", fam, t);
        }
        push(v.ing, "verb", "ing", fam, t);
        for (const a of v.alt || []) push(a, "verb", "pastpp", fam, t);
      }
    };
    addAll(entry.word, entry.pos, entry.forms, null);
    // 同一家族的字只算單一個字的目標（片語的家族只是相關的字，不算用到）
    if (!/\s/.test(String(entry.word).trim()))
      for (const f of family || []) if (f && typeof f.word === "string") addAll(f.word, f.pos, f.forms, f);
    return out;
  }
  const escapeWord = (w) =>
    w
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/-/g, "[-‐–]")
      .replace(/ /g, "[\\s‐–-]+")
      .replace(/'/g, "['’‘`]");
  // 回傳 { start, end, text, key, label, kind, fam }；沒用到時回傳 null
  function findUse(text, entry) {
    const t = String(text || "");
    if (!t.trim() || !entry || typeof entry.word !== "string" || !entry.word.trim()) return null;
    const family = Array.isArray(entry.family) ? entry.family : [];
    const list = candidates(entry, family);
    const hits = [];
    for (const c of list) {
      const re = new RegExp("(^|[^A-Za-z])(" + escapeWord(c.surface) + ")(?![A-Za-z])", "gi");
      let m;
      while ((m = re.exec(t))) {
        const start = m.index + m[1].length;
        hits.push({ c, start, end: start + m[2].length });
        if (m[0].length === 0) re.lastIndex++;
      }
    }
    if (!hits.length) return null;
    // 同一個位置有好幾種讀法（price 是名詞也是動詞）：前面是 to、助動詞、I、we… 時當動詞，否則當名詞；
    // 都一樣時先選目標字本身，再選同一家族的字
    const spots = new Map();
    for (const x of hits) {
      const k = x.start + ":" + x.end;
      if (!spots.has(k)) spots.set(k, []);
      spots.get(k).push(x);
    }
    const chosen = [];
    for (const group of spots.values()) {
      const verbish = VERB_BEFORE.has(before(t, group[0].start)[0]);
      const score = (x) => (x.c.fam ? 1 : 0) + ((x.c.kind === "verb") !== verbish ? 3 : 0);
      group.sort((a, b) => score(a) - score(b));
      chosen.push(group[0]);
    }
    chosen.sort((a, b) => (a.c.fam ? 1 : 0) - (b.c.fam ? 1 : 0) || (b.end - b.start) - (a.end - a.start) || a.start - b.start);
    const h = chosen[0];
    const c = h.c;
    const prev = before(t, h.start);
    let lab;
    if (c.kind === "verb") lab = verbLabel(c.key, c.t.verb, prev, t);
    else if (c.kind === "noun") {
      const count = c.t.noun.count;
      lab =
        c.key === "pl"
          ? { key: "pl", label: "複數" }
          : count === "uncount"
            ? { key: "one", label: "不可數名詞" }
            : count === "plural"
              ? { key: "one", label: "複數名詞" }
              : { key: "one", label: "單數" };
    } else if (c.kind === "adj") {
      if (c.key === "er" || prev[0] === "more") lab = { key: "er", label: "比較級" };
      else if (c.key === "est" || prev[0] === "most") lab = { key: "est", label: "最高級" };
      else lab = { key: "adj", label: "形容詞" };
    } else lab = { key: "base", label: POS_NAMES[c.kind] || "" };
    const fam = c.fam ? { word: c.fam.word, pos: c.fam.pos || "", zh: c.fam.zh || "" } : null;
    return {
      start: h.start,
      end: h.end,
      text: t.slice(h.start, h.end),
      key: fam ? `fam:${lower(fam.word)}|${kindOf(fam.pos) || ""}` : lab.key,
      label: lab.label,
      kind: c.kind,
      fam,
    };
  }
  // 「換個形式再造一句」：還沒用過的形式（時態、單複數、比較級和同一家族的字）
  function suggest(entry, used = new Set()) {
    const t = inflect(entry.word, entry.pos, entry.forms);
    const forms = [];
    if (t.kind === "verb" && t.verb) {
      const v = t.verb;
      forms.push({ key: "past", label: "過去式", text: v.past });
      forms.push({ key: "perfect", label: "完成式", text: `have ${v.pp}` });
      forms.push({ key: "future", label: "未來式", text: `will ${v.base}` });
      forms.push({ key: "prog", label: "進行式", text: `is ${v.ing}` });
    } else if (t.kind === "noun" && t.noun && t.noun.count === "count")
      forms.push({ key: "pl", label: "複數", text: t.noun.pl });
    else if (t.kind === "adj" && t.adj) {
      forms.push({ key: "er", label: "比較級", text: t.adj.er });
      forms.push({ key: "est", label: "最高級", text: t.adj.est });
    }
    const fam = /\s/.test(String(entry.word).trim())
      ? []
      : (Array.isArray(entry.family) ? entry.family : []).map((f) => ({
          key: `fam:${lower(f.word)}|${kindOf(f.pos) || ""}`,
          label: posName(f.pos) || "同一家族",
          text: f.word,
          zh: f.zh || "",
        }));
    const out = [];
    for (let i = 0; i < Math.max(forms.length, fam.length); i++) {
      if (forms[i]) out.push(forms[i]);
      if (fam[i]) out.push(fam[i]);
    }
    // 只差在大小寫或和原形一樣的（例如 forecast 的過去式）不列
    return out.filter((x) => !used.has(x.key) && (x.key.startsWith("fam:") || lower(x.text) !== lower(entry.word)));
  }

  // ---------- 即時文法檢查 ----------
  // 常用動詞（原形），給「主詞和動詞一致」「助動詞後面接原形」這類規則用；目標單字和家族裡的動詞也會加進來。
  const COMMON_VERBS = `accept add agree allow answer appear apply arrive ask attend avoid become begin believe belong borrow
    break bring build buy call care carry catch change check choose clean close collect come compare complain complete
    contain continue cook copy count create cry dance decide deliver depend describe design develop die discuss do draw
    dream drink drive eat enjoy enter explain fall feel fill find finish fix fly follow forget get give go grow happen hate
    have hear help hold hope improve include increase invite join jump keep know laugh learn leave lend like listen live
    look lose love make manage mean meet miss move need offer open order own paint pass pay plan play prefer prepare
    produce promise protect provide pull push reach receive remember repair reply report request return ride ring run save
    say see sell send share show sing sit sleep solve speak spend stand start stay stop study suggest support swim take
    talk teach tell thank think throw touch train travel try turn understand use visit wait walk want wash watch wear win
    wish work worry write analyze approve audit award automate book compete consolidate deploy evaluate generate hire
    invest invoice label launch lead measure negotiate predict process procure purchase quote recognize recommend reduce
    review schedule ship sign source store supply test track translate update upload advertise classify personalize
    deliver choose explain`;
  const SAME_PAST = set("cost cut put set let hit hurt shut spread bid forecast broadcast read quit split upset bet burst cast offset rid thrust");
  // 過去式和過去分詞不一樣、而且不容易跟別的字搞混的不規則動詞（have went → have gone）
  const PAST_ONLY = {};
  for (const [base, [past, pp]] of Object.entries(IRREGULAR_VERBS))
    if (past !== pp && past !== base && !["got", "rose", "bit", "lay", "bore", "showed", "saw", "was", "broke", "fell"].includes(past)) PAST_ONLY[past] = { base, pp };
  PAST_ONLY.saw = { base: "see", pp: "seen" };
  PAST_ONLY.fell = { base: "fall", pp: "fallen" };
  PAST_ONLY.broke = { base: "break", pp: "broken" };
  // 拼錯的常見字 → 正確的拼法
  const SPELLING = {
    becuase: "because", beacuse: "because", becasue: "because", recieve: "receive", recieved: "received",
    beleive: "believe", definately: "definitely", seperate: "separate", untill: "until", tommorow: "tomorrow",
    tomorow: "tomorrow", tommorrow: "tomorrow", alot: "a lot", wich: "which", thier: "their", freind: "friend",
    freinds: "friends", goverment: "government", occured: "occurred", occurence: "occurrence", begining: "beginning",
    buisness: "business", bussiness: "business", busines: "business", managment: "management", enviroment: "environment",
    neccessary: "necessary", necesary: "necessary", acommodate: "accommodate", accomodate: "accommodate", adress: "address",
    calender: "calendar", comittee: "committee", commitee: "committee", embarass: "embarrass", existance: "existence",
    grammer: "grammar", happend: "happened", immediatly: "immediately", independant: "independent", knowlege: "knowledge",
    libary: "library", noticable: "noticeable", occassion: "occasion", persue: "pursue", posession: "possession",
    prefered: "preferred", realy: "really", recomend: "recommend", reccomend: "recommend", recommand: "recommend",
    sucess: "success", succesful: "successful", successfull: "successful", suprise: "surprise", truely: "truly",
    wierd: "weird", writting: "writing", dont: "don't", doesnt: "doesn't", didnt: "didn't", isnt: "isn't",
    arent: "aren't", wasnt: "wasn't", werent: "weren't", havent: "haven't", hasnt: "hasn't", couldnt: "couldn't",
    shouldnt: "shouldn't", wouldnt: "wouldn't", im: "I'm", ive: "I've", thats: "that's", whats: "what's",
    teh: "the", adn: "and", taht: "that", waht: "what", accross: "across", agressive: "aggressive",
    apparantly: "apparently", basicly: "basically", comming: "coming", completly: "completely", concious: "conscious",
    decison: "decision", diffrent: "different", diferent: "different", easly: "easily", finaly: "finally",
    foward: "forward", fourty: "forty", gaurd: "guard", intresting: "interesting", intrested: "interested",
    lenght: "length", maintainance: "maintenance", maintainence: "maintenance", maintanance: "maintenance",
    oppurtunity: "opportunity", oportunity: "opportunity", peice: "piece", probaly: "probably", publically: "publicly",
    quater: "quarter", refered: "referred", relevent: "relevant", resturant: "restaurant", sentance: "sentence",
    shedule: "schedule", schedual: "schedule", speach: "speech", stratergy: "strategy", stragety: "strategy",
    togehter: "together", tounge: "tongue", yesturday: "yesterday", yestarday: "yesterday", everytime: "every time",
    infomation: "information", imformation: "information", procurment: "procurement", invoce: "invoice",
    quatation: "quotation", qoutation: "quotation", negociate: "negotiate", algorythm: "algorithm",
    algoritm: "algorithm", artifical: "artificial", inteligence: "intelligence", intelligance: "intelligence",
    buget: "budget", competiter: "competitor", custmer: "customer", costumer: "customer", costumers: "customers",
    reciept: "receipt", discout: "discount", suplier: "supplier", supplyer: "supplier", supliers: "suppliers",
    inventary: "inventory", warrenty: "warranty", waranty: "warranty", specifcation: "specification",
    contarct: "contract", deliever: "deliver", delievery: "delivery", subcription: "subscription",
    subsciption: "subscription", pakage: "package", purchse: "purchase", benifit: "benefit", benefitial: "beneficial",
    efficency: "efficiency", effecient: "efficient", experiance: "experience", explaination: "explanation",
    langauge: "language", lisence: "license", millenium: "millennium", mispell: "misspell", paralel: "parallel",
    responsability: "responsibility", tecnology: "technology", techology: "technology", wether: "whether",
    whith: "with", wiht: "with", thsi: "this", becuz: "because", cuz: "because", u: "you", pls: "please",
    plz: "please", thx: "thanks",
  };
  // 星期、月份、語言、地名和縮寫要大寫（may、march、august 也是一般的字，不提醒）
  const CAPS = {};
  for (const w of `monday tuesday wednesday thursday friday saturday sunday january february april june july
    september october november december english chinese japanese korean french german spanish taiwanese american
    taiwan taipei japan china korea america europe canada australia england`.trim().split(/\s+/))
    CAPS[w] = capFirst(w);
  for (const w of "ai kpi kpis mro rfp rfps rfq rfqs sla slas roi ceo cfo cto api apis llm llms nlp faq faqs".split(" "))
    CAPS[w] = w.endsWith("s") && w.length > 3 ? w.slice(0, -1).toUpperCase() + "s" : w.toUpperCase();
  CAPS.chatgpt = "ChatGPT";
  const UNCOUNT_PLURALS = {
    informations: "information", advices: "advice", furnitures: "furniture", equipments: "equipment",
    feedbacks: "feedback", homeworks: "homework", softwares: "software", knowledges: "knowledge",
    luggages: "luggage", baggages: "baggage", datas: "data", electricities: "electricity", machineries: "machinery",
    jewelries: "jewelry", sceneries: "scenery", garbages: "garbage", traffics: "traffic",
  };
  const MASS = set("money information advice furniture equipment feedback homework software knowledge luggage baggage data electricity traffic research news");
  const SINGULAR_OF = {
    days: "day", weeks: "week", months: "month", years: "year", times: "time", mornings: "morning", nights: "night",
    weekends: "weekend", people: "person", children: "child", students: "student", customers: "customer",
    suppliers: "supplier", employees: "employee", teams: "team", orders: "order", products: "product",
  };
  const PLURAL_COMMON = set("people things customers suppliers products students children times employees questions problems ideas");
  const COMPARATIVES = set(`better worse bigger smaller faster slower easier harder cheaper smarter higher lower larger
    longer shorter stronger weaker newer older younger happier busier greater richer safer simpler clearer
    quicker nicer closer wider deeper heavier lighter warmer colder hotter cooler louder quieter brighter darker`);
  const SUPERLATIVES = set(`best worst biggest smallest fastest slowest easiest hardest cheapest smartest highest lowest
    largest longest shortest strongest weakest newest oldest youngest happiest busiest earliest latest greatest richest
    safest simplest clearest quickest nicest closest`);
  const ONE_SYLLABLE_ADJ = set("cheap fast big small smart high low long short strong new old young quick nice safe large slow easy");
  const CLAUSE_WORDS = set("and but or so because when while if although though since after before until then once whenever unless where");
  const SUBJ_3 = set("he she it"),
    SUBJ_PL = set("i you we they");
  const DETERMINERS = set("the a an my your his her its our their this that free good own last");
  const WH = set("what why how when where who which");
  const MODAL_WORDS = set("can could will would should must may might shall cannot can't couldn't won't wouldn't shouldn't mustn't mightn't");
  const IT_S_NEXT = set("a an the not been going also my your our their his her ok okay");
  const ISSUE_TEXT = {
    i: "「我」要寫成大寫的 I。",
    spell: "拼字要改一下。",
    repeat: "同一個字重複了。",
    an: "下一個字是母音開頭的音，要用 an。",
    a: "下一個字是子音開頭的音，要用 a。",
    s3: "主詞是 he、she、it 時，現在式的動詞要加 s。",
    sPl: "主詞是 I、you、we、they 時，動詞不加 s。",
    be: "I 用 am；he、she、it 用 is；we、you、they 用 are。",
    bePast: "we、you、they 的過去式用 were。",
    doAgree: "he、she、it 用 does（doesn't）；I、you、we、they 用 do（don't）。",
    modalTo: "can、will、should 這類助動詞後面直接接原形動詞，不加 to。",
    modal: "can、will、should 這類助動詞後面要接原形動詞。",
    doBase: "do、does、did（和 don't、didn't）後面要接原形動詞。",
    perfect: "have、has、had 後面要用過去分詞。",
    pp: "這裡的 's 是 is 或 has，後面要用過去分詞。",
    passive: "被動語態是 be 動詞＋過去分詞。",
    near: "拼字差一點點，是不是想寫這個字？",
    spaceBefore: "標點符號前面不用空格。",
    spaceAfter: "標點符號後面要空一格。",
    moreEr: "已經是比較級（或最高級）了，前面不用 more、most。",
    moreOne: "短的形容詞直接加 er 變成比較級。",
    than: "比較的時候用 than，不是 then。",
    of: "could、should、would 後面是 have，不是 of。",
    itsIs: "it's 是 it is（或 it has）的縮寫。",
    itsOwn: "表示「它的」用 its，沒有撇號。",
    youre: "you're 是 you are 的縮寫。",
    uncount: "這是不可數名詞，不加 s。",
    many: "不可數名詞前面用 much 或 a lot of，不用 many。",
    much: "複數名詞前面用 many，不用 much。",
    every: "every、each 後面接單數名詞。",
    caps: "星期、月份、語言、地名和縮寫要大寫。",
    beAgree: "agree 本身就是動詞，前面不用 am、is、are。",
    interested: "表示「對…有興趣」要用 interested in。",
    veryLike: "very 不能直接放在動詞前面，可以用 really。",
    about: "discuss 後面直接接要討論的事，不用 about。",
    despite: "despite 後面不加 of（或改用 in spite of）。",
    forward: "look forward to 後面接 -ing：look forward to seeing。",
  };
  function grammar(text, entry, opts = {}) {
    const t = String(text || "");
    const toks = tokenize(t);
    const out = [];
    if (!toks.length) return out;
    const add = (id, start, end, to, extra = {}) => {
      if (start < 0 || end > t.length || start > end) return;
      if (out.some((x) => x.start < end && start < x.end)) return;
      out.push({
        id,
        start,
        end,
        from: t.slice(start, end),
        to,
        msg: extra.msg || ISSUE_TEXT[id] || "",
        before: extra.before === undefined ? t.slice(start, end) : extra.before,
        after: extra.after === undefined ? to : extra.after,
        reach: Math.max(end, extra.reach || 0),
      });
    };
    const sentenceStart = (i) => i === 0 || /[.!?]["'”’)]*\s*$/.test(t.slice(0, toks[i].start));
    // 兩個字之間只有空白（沒有標點）
    const tight = (i) => i > 0 && /^\s+$/.test(t.slice(toks[i - 1].end, toks[i].start));
    const clauseStart = (i) =>
      i === 0 || /[,.;:!?()"“”]/.test(t.slice(toks[i - 1].end, toks[i].start)) || CLAUSE_WORDS.has(toks[i - 1].lw);
    // 往後找下一個不是副詞的字（中間只能有空白）
    const nextWord = (i) => {
      let j = i + 1;
      while (j < toks.length && tight(j) && SKIP_ADVERBS.has(toks[j].lw)) j++;
      return j < toks.length && tight(j) ? j : -1;
    };
    // 動詞的各種形式（常用動詞、目標單字和家族裡的動詞）
    const verbs = new Set(COMMON_VERBS.trim().split(/\s+/));
    const extraVerbs = [];
    if (entry && typeof entry.word === "string") {
      if (kindOf(entry.pos) === "verb" && !/\s/.test(entry.word.trim())) extraVerbs.push(lower(entry.word.trim()));
      for (const f of Array.isArray(entry.family) ? entry.family : [])
        if (f && kindOf(f.pos) === "verb" && !/\s/.test(String(f.word).trim())) extraVerbs.push(lower(String(f.word).trim()));
    }
    extraVerbs.forEach((v) => verbs.add(v));
    const sForm = new Map(),
      pastForm = new Map(),
      ingForm = new Map();
    for (const b of verbs) {
      const f = verbWord(b);
      if (lower(f.s) !== b) sForm.set(lower(f.s), b);
      if (lower(f.past) !== b && !["found", "ground", "wound", "lay", "fell", "saw", "bore", "left"].includes(lower(f.past))) pastForm.set(lower(f.past), b);
      ingForm.set(lower(f.ing), b);
    }
    for (const p of ["is", "are", "am", "was", "were"]) sForm.delete(p);
    const pastOnly = { ...PAST_ONLY };
    for (const b of extraVerbs) {
      const irr = irregular(b);
      if (irr && irr[0] !== irr[1] && irr[0] !== b) pastOnly[irr[0]] = { base: b, pp: irr[1] };
    }
    const baseOf = (lw) => sForm.get(lw) || pastForm.get(lw) || ingForm.get(lw) || (["is", "are", "am", "was", "were"].includes(lw) ? "be" : null);

    toks.forEach((tok, i) => {
      const { w, lw, start, end } = tok;
      const prev = i > 0 ? toks[i - 1] : null;
      const next = i + 1 < toks.length && tight(i + 1) ? toks[i + 1] : null;
      // 小寫的 i
      if (lw === "i" && w === "i" && t.slice(end, end + 3) !== ".e.") add("i", start, end, "I");
      else if (/^i['’](m|ve|ll|d)$/.test(w)) add("i", start, start + 1, "I");
      // 拼字
      if (own(SPELLING, lw) && !(lw === "u" && w === "U") && !(lw === "im" && w === "IM")) {
        const fix = SPELLING[lw];
        add("spell", start, end, likeCase(w, fix), { msg: `拼字：${fix}` });
      }
      // 重複的字（the the）
      if (prev && tight(i) && prev.lw === lw && !set("had that very really so much many far bye ha no yes more well now ok okay again on out over by one little blah la").has(lw))
        add("repeat", prev.end, end, "", { before: `${prev.w} ${w}`, after: prev.w });
      // a／an
      if ((lw === "a" || lw === "an") && next && (w === lw || sentenceStart(i))) {
        const want = article(next.w);
        if (want && want !== lw)
          add(want, start, end, likeCase(w, want), { before: `${w} ${next.w}`, after: `${likeCase(w, want)} ${next.w}`, reach: next.end });
      }
      // 大寫：星期、月份、語言、縮寫
      if (own(CAPS, lw) && w === lw) add("caps", start, end, CAPS[lw]);
      // 不可數名詞加了 s
      if (own(UNCOUNT_PLURALS, lw)) add("uncount", start, end, likeCase(w, UNCOUNT_PLURALS[lw]));
      // 主詞和動詞一致（只看子句開頭的 he、she、it、I、you、we、they）
      if (next && clauseStart(i) && (SUBJ_3.has(lw) || SUBJ_PL.has(lw))) {
        let j = i + 1;
        while (j < toks.length && tight(j) && SKIP_ADVERBS.has(toks[j].lw) && toks[j].lw !== "not") j++;
        const x = j < toks.length && tight(j) ? toks[j] : null;
        const v = x ? x.lw : "";
        const after = x && j + 1 < toks.length && tight(j + 1) ? toks[j + 1].lw : "";
        const lead = x ? t.slice(start, x.start) : "";
        if (x && SUBJ_3.has(lw) && verbs.has(v) && !SAME_PAST.has(v) && v !== "need" && v !== "dare" && after !== "not") {
          const fixed = v === "have" ? "has" : verbWord(x.w).s;
          add("s3", x.start, x.end, fixed, { before: lead + x.w, after: lead + fixed });
        } else if (x && SUBJ_PL.has(lw) && (sForm.has(v) || v === "has" || v === "does")) {
          const b = v === "has" ? "have" : v === "does" ? "do" : sForm.get(v);
          add("sPl", x.start, x.end, b, { before: lead + x.w, after: lead + b });
        }
      }
      // be 動詞和主詞一致
      if (next && (SUBJ_3.has(lw) || SUBJ_PL.has(lw))) {
        const v = next.lw;
        let want = null,
          id = "be";
        if (lw === "i" && (v === "is" || v === "are")) want = "am";
        else if (SUBJ_3.has(lw) && (v === "are" || v === "am")) want = "is";
        else if ((lw === "we" || lw === "you" || lw === "they") && (v === "is" || v === "am")) want = "are";
        else if ((lw === "we" || lw === "you" || lw === "they") && v === "was") {
          want = "were";
          id = "bePast";
        }
        if (want) add(id, next.start, next.end, likeCase(next.w, want), { before: `${w} ${next.w}`, after: `${w} ${want}` });
        // don't／doesn't、do not／does not
        let dw = null;
        if (SUBJ_3.has(lw) && (v === "don't" || v === "do")) dw = v === "don't" ? "doesn't" : "does";
        else if (SUBJ_PL.has(lw) && (v === "doesn't" || v === "does")) dw = v === "doesn't" ? "don't" : "do";
        const nn = i + 2 < toks.length && tight(i + 2) ? toks[i + 2].lw : "";
        if (dw && (v.endsWith("n't") || nn === "not")) add("doAgree", next.start, next.end, dw, { before: `${w} ${next.w}`, after: `${w} ${dw}` });
      }
      // 助動詞後面：不加 to、要用原形
      if (MODAL_WORDS.has(lw) && (w === lw || sentenceStart(i)) && !(prev && DETERMINERS.has(prev.lw))) {
        const j = nextWord(i);
        if (j > 0) {
          const x = toks[j];
          if (x.lw === "to" && j + 1 < toks.length && tight(j + 1) && verbs.has(toks[j + 1].lw))
            add("modalTo", toks[j - 1].end, x.end, "", { before: `${w} to ${toks[j + 1].w}`, after: `${w} ${toks[j + 1].w}` });
          else {
            const b = baseOf(x.lw);
            if (b && b !== x.lw && x.lw !== "being") add("modal", x.start, x.end, b, { before: `${w} ${x.w}`, after: `${w} ${b}` });
          }
        }
      }
      // do、does、did 後面要用原形：否定（didn't went）和問句（Did you went?）
      const neg = /^(?:do|does|did)n't$/.test(lw) ? 1 : set("do does did").has(lw) && next && next.lw === "not" ? 2 : 0;
      const question = set("do does did").has(lw) && (i === 0 || (prev && WH.has(prev.lw)) || clauseStart(i)) && next && set("i you he she it we they").has(next.lw);
      if (neg || question) {
        let j = neg === 2 ? i + 1 : question ? i + 1 : i;
        j = nextWord(j);
        if (j > 0) {
          const x = toks[j];
          const b = sForm.get(x.lw) || pastForm.get(x.lw) || null;
          if (b) add("doBase", x.start, x.end, b, { before: `${t.slice(start, toks[j - 1].end)} ${x.w}`, after: `${t.slice(start, toks[j - 1].end)} ${b}` });
        }
      }
      // have went → have gone；was took → was taken
      const parts = expand(lw);
      const aux = parts[parts.length - 1];
      const perfectAux = set("have has had having 've 'd").has(aux);
      const beAux = set("am is are was were be been being").has(aux);
      const eitherAux = aux === "'s" && lw !== "let's";
      if (perfectAux || beAux || eitherAux) {
        const j = nextWord(i);
        if (j > 0 && own(pastOnly, toks[j].lw) && !(!perfectAux && toks[j].lw === "broke")) {
          const x = toks[j];
          const pp = pastOnly[x.lw].pp;
          const lead = t.slice(start, x.start);
          add(perfectAux ? "perfect" : beAux ? "passive" : "pp", x.start, x.end, pp, { before: lead + x.w, after: lead + pp });
        }
      }
      // more／most＋比較級（more better）、more＋短的形容詞＋than（more cheap than）
      if ((lw === "more" || lw === "most") && next) {
        if (COMPARATIVES.has(next.lw) || SUPERLATIVES.has(next.lw))
          add("moreEr", start, next.start, "", { before: `${w} ${next.w}`, after: next.w });
        else if (lw === "more" && ONE_SYLLABLE_ADJ.has(next.lw)) {
          const k = i + 2;
          const followed = k < toks.length && tight(k) ? toks[k].lw : "";
          const endsHere = /^\s*[.!?,]/.test(t.slice(next.end)) || next.end === t.trimEnd().length;
          if (followed === "than" || endsHere) {
            const c = compare(next.w);
            if (c && !c.more) add("moreOne", start, next.end, c.er, { before: `${w} ${next.w}`, after: c.er });
          }
        }
      }
      // then → than
      if (lw === "then" && prev && tight(i) && !/\b(?:if|when|once|after|before|until)\b/i.test(t.slice(0, prev.start))) {
        const p2 = i >= 2 && tight(i - 1) ? toks[i - 2].lw : "";
        const comparing =
          (prev.lw === "rather" && !set("would 'd had").has(p2) && !/'d$/.test(p2)) ||
          (set("more less fewer").has(prev.lw) && p2 !== "any" && p2 !== "no") ||
          (COMPARATIVES.has(prev.lw) && set("is are was were be been am much even far way a lot 's 're").has(p2));
        if (comparing) add("than", start, end, likeCase(w, "than"), { before: `${prev.w} ${w}`, after: `${prev.w} than` });
      }
      // could of → could have
      if (lw === "of" && prev && tight(i) && set("could should would must might").has(prev.lw))
        add("of", start, end, "have", { before: `${prev.w} of`, after: `${prev.w} have` });
      // its a → it's a；it's own → its own
      if (lw === "its" && next && IT_S_NEXT.has(next.lw)) add("itsIs", start, end, likeCase(w, "it's"), { before: `${w} ${next.w}`, after: `${likeCase(w, "it's")} ${next.w}` });
      if (lw === "it's" && next && next.lw === "own") add("itsOwn", start, end, likeCase(w, "its"), { before: `${w} own`, after: `${likeCase(w, "its")} own` });
      if (lw === "your" && next && next.lw === "welcome" && /^\s*(?:[.!,]|$)/.test(t.slice(next.end)))
        add("youre", start, end, likeCase(w, "you're"), { before: `${w} welcome`, after: `${likeCase(w, "you're")} welcome` });
      // many money → much money；much people → many people
      if (lw === "many" && next && MASS.has(next.lw)) add("many", start, end, likeCase(w, "much"), { before: `${w} ${next.w}`, after: `${likeCase(w, "much")} ${next.w}` });
      // how much people buy（多少）是對的，不提醒
      if (lw === "much" && next && PLURAL_COMMON.has(next.lw) && !(prev && tight(i) && prev.lw === "how")) add("much", start, end, likeCase(w, "many"), { before: `${w} ${next.w}`, after: `${likeCase(w, "many")} ${next.w}` });
      // every days → every day
      if ((lw === "every" || lw === "each") && next && own(SINGULAR_OF, next.lw) && !(lw === "each" && /^\s+of\b/i.test(t.slice(next.end))))
        add("every", next.start, next.end, SINGULAR_OF[next.lw], { before: `${w} ${next.w}`, after: `${w} ${SINGULAR_OF[next.lw]}` });
      // I am agree → I agree
      if (set("am is are was were").has(lw) && next && next.lw === "agree" && prev && (SUBJ_3.has(prev.lw) || SUBJ_PL.has(prev.lw))) {
        const v = lw === "was" || lw === "were" ? "agreed" : SUBJ_3.has(prev.lw) ? "agrees" : "agree";
        add("beAgree", start, next.end, v, { before: `${prev.w} ${w} agree`, after: `${prev.w} ${v}` });
      }
      if (set("i'm am are is we're they're you're he's she's").has(lw) && next && next.lw === "interesting") {
        const k = i + 2;
        if (k < toks.length && tight(k) && toks[k].lw === "in" && (lw.includes("'") || (prev && set("i you we they he she").has(prev.lw))))
          add("interested", next.start, next.end, "interested", { before: `${w} interesting in`, after: `${w} interested in` });
      }
      if (lw === "very" && next && set("like love want enjoy hope agree appreciate need").has(next.lw) && prev && (SUBJ_3.has(prev.lw) || SUBJ_PL.has(prev.lw)))
        add("veryLike", start, end, likeCase(w, "really"), { before: `${w} ${next.w}`, after: `${likeCase(w, "really")} ${next.w}` });
      if (/^discuss(?:es|ed|ing)?$/.test(lw) && next && next.lw === "about") add("about", end, next.end, "", { before: `${w} about`, after: w });
      if (lw === "despite" && next && next.lw === "of") add("despite", end, next.end, "", { before: `${w} of`, after: w });
      // look forward to see → look forward to seeing
      if (lw === "to" && prev && prev.lw === "forward" && i >= 2 && /^look/.test(toks[i - 2].lw) && next && verbs.has(next.lw)) {
        const ing = verbWord(next.w).ing;
        add("forward", next.start, next.end, ing, { before: `to ${next.w}`, after: `to ${ing}` });
      }
    });
    // 標點前面的空格、標點後面沒空格
    let m;
    const spaceBefore = /([A-Za-z0-9])(\s+)([,.!?;:])/g;
    while ((m = spaceBefore.exec(t))) {
      const s0 = m.index + 1;
      add("spaceBefore", s0, s0 + m[2].length, "", { before: `${m[1]}${m[2]}${m[3]}`, after: `${m[1]}${m[3]}` });
    }
    const commaNoSpace = /([A-Za-z]),([A-Za-z])/g;
    while ((m = commaNoSpace.exec(t))) {
      const s0 = m.index + 2;
      add("spaceAfter", s0, s0, " ", { before: `${m[1]},${m[2]}`, after: `${m[1]}, ${m[2]}` });
    }
    const periodNoSpace = /([a-z]{2,})([.!?])([A-Z][a-z]+)/g;
    while ((m = periodNoSpace.exec(t))) {
      const s0 = m.index + m[1].length + 1;
      add("spaceAfter", s0, s0, " ", { before: `${m[1]}${m[2]}${m[3]}`, after: `${m[1]}${m[2]} ${m[3]}` });
    }
    // 目標單字拼錯了一點點（predcit → predict）
    if (entry && typeof entry.word === "string" && !findUse(t, entry)) {
      const near = nearMiss(t, toks, entry);
      if (near) add("near", near.start, near.end, near.to, { msg: `拼字差一點點，是不是想寫 ${near.to}？` });
    }
    out.sort((a, b) => a.start - b.start || a.end - b.end);
    // 正在打最後一個字時，跟這個字有關的提醒先不出現（等打完再說）
    if (opts.typing && /[A-Za-z'’]$/.test(t)) {
      const lastStart = toks[toks.length - 1].start;
      return out.filter((x) => x.reach < lastStart);
    }
    return out;
  }
  // Damerau–Levenshtein 距離（最多算到 limit，超過就停）
  function distance(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return limit + 1;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i].concat(new Array(b.length).fill(0)));
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      let best = Infinity;
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        best = Math.min(best, d[i][j]);
      }
      if (best > limit) return limit + 1;
    }
    return d[a.length][b.length];
  }
  function nearMiss(t, toks, entry) {
    const family = Array.isArray(entry.family) ? entry.family : [];
    const list = candidates(entry, family);
    let best = null;
    for (const c of list) {
      const n = c.surface.split(/\s+/).length;
      const limit = c.surface.length >= 8 ? 2 : c.surface.length >= 5 ? 1 : 0;
      if (!limit) continue;
      for (let i = 0; i + n <= toks.length; i++) {
        const span = toks.slice(i, i + n);
        const said = span.map((x) => x.lw).join(" ");
        if (said === c.surface || said.length < 4) continue;
        const dist = distance(said, c.surface, limit);
        if (dist <= limit && (!best || dist < best.dist)) {
          const start = span[0].start,
            end = span[span.length - 1].end;
          best = { dist, start, end, to: likeCase(t.slice(start, end), c.surface) };
        }
      }
    }
    return best;
  }
  // ---------- 語塊（進階）----------
  // 語塊是常常一起出現的一串字：negotiate a better price、the price of something、Is something negotiable?
  // 語塊裡的空格：someone、something、somewhere、do something、doing something、someone's、one's，
  // 造句時換成自己的內容（1 到 6 個字）。動詞和名詞可以變化（negotiated、prices），
  // a、an、the、my、our… 可以互換或省略，中間可以多一兩個字（negotiate a much better price）。
  const SLOT_RE = /\b(doing something|do something|someone's|one's|someone|something|somewhere)(?![A-Za-z])/gi;
  function chunkParts(chunk) {
    const t = String(chunk || "");
    const out = [];
    let last = 0,
      m;
    SLOT_RE.lastIndex = 0;
    while ((m = SLOT_RE.exec(t))) {
      if (m.index > last) out.push({ text: t.slice(last, m.index), slot: false });
      out.push({ text: m[0], slot: true });
      last = m.index + m[0].length;
    }
    if (last < t.length) out.push({ text: t.slice(last), slot: false });
    return out;
  }
  const CONTRACTED = { "'s": "is", "'re": "are", "'m": "am", "'ve": "have", "'ll": "will", "'d": "would" };
  const unpack = (lw) => expand(lw).map((x) => CONTRACTED[x] || x);
  // 一段文字的字（縮寫拆開），記住在原文的位置
  function words(text) {
    const out = [];
    for (const tok of tokenize(text)) for (const w of unpack(tok.lw)) out.push({ w, start: tok.start, end: tok.end });
    return out;
  }
  function chunkTokens(chunk) {
    const out = [];
    for (const p of chunkParts(chunk))
      if (p.slot) out.push({ slot: lower(p.text) });
      else for (const x of words(p.text)) out.push({ w: x.w });
    return out;
  }
  // 可能的原形：negotiated → negotiate、prices → price、bought → buy、analyses → analysis
  const PAST_TO_BASE = {};
  for (const [base, [past, pp]] of Object.entries(IRREGULAR_VERBS)) {
    PAST_TO_BASE[past] = base;
    PAST_TO_BASE[pp] = base;
  }
  const PLURAL_TO_ONE = {};
  for (const [one, many] of Object.entries(IRREGULAR_PLURALS)) PLURAL_TO_ONE[many] = one;
  function lemmas(w) {
    const out = new Set([w]);
    if (own(PAST_TO_BASE, w)) out.add(PAST_TO_BASE[w]);
    if (own(PLURAL_TO_ONE, w)) out.add(PLURAL_TO_ONE[w]);
    if (w.length >= 4) {
      if (w.endsWith("ies")) out.add(w.slice(0, -3) + "y");
      if (w.endsWith("es")) out.add(w.slice(0, -2));
      if (w.endsWith("s") && !w.endsWith("ss")) out.add(w.slice(0, -1));
      if (w.endsWith("ied")) out.add(w.slice(0, -3) + "y");
      if (w.endsWith("ed")) {
        out.add(w.slice(0, -2));
        out.add(w.slice(0, -1));
        if (/([b-df-hj-np-tv-z])\1ed$/.test(w)) out.add(w.slice(0, -3));
      }
      if (w.endsWith("ing")) {
        out.add(w.slice(0, -3));
        out.add(w.slice(0, -3) + "e");
        if (/([b-df-hj-np-tv-z])\1ing$/.test(w)) out.add(w.slice(0, -4));
        if (w.endsWith("ying")) out.add(w.slice(0, -4) + "ie");
      }
    }
    return out;
  }
  const DETS = set("a an the this that these those my your his her its our their some");
  const BE_FORMS = set("be am is are was were been being");
  const FUNCTION_WORDS = set("to of in on at for with by from about into as and or but not no it is are");
  function sameWord(c, t) {
    if (c === t) return true;
    if (c === "be") return BE_FORMS.has(t);
    if (FUNCTION_WORDS.has(c) || FUNCTION_WORDS.has(t) || c.length < 3 || t.length < 3) return false;
    const a = lemmas(c);
    for (const x of lemmas(t)) if (a.has(x)) return true;
    return false;
  }
  // 句子裡有沒有用到這個語塊：回傳 { start, end, text }，沒有時是 null
  function findChunk(text, chunk) {
    const t = String(text || "");
    const C = chunkTokens(chunk);
    if (!C.some((x) => x.w && !DETS.has(x.w))) return null;
    const T = words(t);
    const SLOT_MAX = 6,
      INSERT_MAX = 2;
    let steps = 0;
    // started：已經對上語塊裡的一個字（之前不能跳過句子裡的字，語塊才不會從別的字開始）
    function go(ci, ti, ins, started) {
      if (++steps > 20000) return -1;
      if (ci === C.length) return ti;
      const c = C[ci];
      if (c.slot) {
        for (let k = 1; k <= SLOT_MAX && ti + k <= T.length; k++) {
          const r = go(ci + 1, ti + k, ins, true);
          if (r >= 0) return r;
        }
        return -1;
      }
      if (DETS.has(c.w)) {
        // 冠詞、所有格：可以換成別的，也可以省略
        if (ti < T.length && DETS.has(T[ti].w)) {
          const r = go(ci + 1, ti + 1, ins, true);
          if (r >= 0) return r;
        }
        const r = go(ci + 1, ti, ins, started);
        if (r >= 0) return r;
      } else if (ti < T.length && sameWord(c.w, T[ti].w)) {
        const r = go(ci + 1, ti + 1, ins, true);
        if (r >= 0) return r;
      }
      // 語塊中間多了一兩個字
      if (started && ins < INSERT_MAX && ti < T.length && !(C[ci - 1] && C[ci - 1].slot)) return go(ci, ti + 1, ins + 1, true);
      return -1;
    }
    for (let s0 = 0; s0 < T.length; s0++) {
      const end = go(0, s0, 0, false);
      if (end > s0) {
        const start = T[s0].start,
          stop = T[end - 1].end;
        return { start, end: stop, text: t.slice(start, stop) };
      }
    }
    return null;
  }
  // 沒有拆好的例句：在逗號、連接詞和介系詞前面切開，目標字所在的那一段不切，最多 5 塊
  const BREAK_BEFORE = set("and but so because when while if after before until with for at in on from by about into during without that which who");
  function splitBlocks(example, entry) {
    const t = String(example || "").trim();
    const toks = tokenize(t);
    if (toks.length < 4) return [t];
    const hit = entry ? findUse(t, entry) : null;
    const inHit = (tok) => hit && tok.start >= hit.start && tok.end <= hit.end;
    const cuts = [];
    for (let i = 2; i < toks.length - 1; i++) {
      const gap = t.slice(toks[i - 1].end, toks[i].start);
      if (inHit(toks[i]) && inHit(toks[i - 1])) continue;
      if (/[,;:]/.test(gap) || BREAK_BEFORE.has(toks[i].lw)) cuts.push(i);
    }
    // 每一塊至少兩個字
    const keep = [];
    let prev = 0;
    for (const c of cuts) if (c - prev >= 2 && toks.length - c >= 2) (keep.push(c), (prev = c));
    const picked = keep.slice(0, 4);
    const out = [];
    let from = 0;
    for (const c of picked) {
      out.push(t.slice(from, toks[c].start).trim());
      from = toks[c].start;
    }
    out.push(t.slice(from).trim());
    return out.filter(Boolean);
  }
  // 套用一個改法
  const fix = (text, issue) => String(text).slice(0, issue.start) + issue.to + String(text).slice(issue.end);
  // 套用全部的改法（從後面改回來，位置才不會跑掉）
  function fixAll(text, issues) {
    let out = String(text);
    for (const x of issues.slice().sort((a, b) => b.start - a.start)) out = fix(out, x);
    return out;
  }
  // 句子開頭大寫、句尾加上標點
  function capitalize(text) {
    const t = String(text);
    const m = t.match(/^(\s*["'“‘(]*)([a-z])/);
    return m ? m[1] + m[2].toUpperCase() + t.slice(m[0].length) : t;
  }
  function endPunct(text) {
    const t = String(text).replace(/\s+$/, "");
    if (!t || /[.!?]["'”’)]*$/.test(t)) return t;
    const first = (tokenize(t)[0] || { lw: "" }).lw;
    const question = WH.has(first) || set("do does did can could will would should is are was were have has may might shall").has(first);
    return t + (question ? "?" : ".");
  }

  L.English = {
    IRREGULAR_VERBS,
    UNCOUNTABLE,
    POS_NAMES,
    kindOf,
    kindsOf,
    posName,
    syllables,
    verbForms,
    plural,
    compare,
    inflect,
    article,
    table,
    tokenize,
    findUse,
    suggest,
    grammar,
    fix,
    fixAll,
    capitalize,
    endPunct,
    chunkParts,
    findChunk,
    splitBlocks,
  };
})(typeof window !== "undefined" ? window : globalThis);
