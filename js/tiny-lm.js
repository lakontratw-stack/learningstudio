(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 小小 AI（2026-11-24）：在這台裝置上，用 App 裡的英文句子（內建的例句、語塊、單字本的例句、自己寫的句子）
  // 算出「下一個字是什麼」的機率。和真的大型語言模型一樣是「看前面的字，猜下一個字」，只是小很多：
  // 它只記得讀過的句子裡，哪兩個字、三個字常常連在一起（n-gram）。所有數字都是真的算出來的，不連網。
  // 也有一個小切字器（BPE）：用同樣的句子練出「常見的字整塊、少見的字切成小塊」，給 AI 小旅行的第 1 站用。
  const BOS = "<s>";
  const EOS = "</s>";
  const TOP_K = 12; // 讓小 AI 寫字時，只從最有可能的 12 個字裡挑
  const T_MIN = 0.25;
  const T_MAX = 2;
  // 太常見、猜了也不好玩的字（不當作要猜的位置，也不當選項）
  // 小字（不是「有意思的字」）：不拿來當空格和選項；句子切在小字前面也比較通順（猜字的 safeCut）。
  // 2026-11-25 加上介系詞、連接詞、常見的副詞和縮寫（across、before、because、often、don't…），不然會出現「The storm caused delays ___」答案是 across 的題目。
  const STOP = new Set(
    (
      "a an the and or but if so to of in on at by for with from into onto about as than then that this these those there here is are was were be been being am do does did have has had can could will would shall should may might must i you he she it we they me him her us them my your his its our their mine yours not no yes very too also just only all any some each every more most much many own one two three which what who whom whose when where why how up down out off over under again once " +
      "across after before during without within between because while until since among against behind beyond toward towards through throughout upon via per around along inside outside above below near like unless whether though although yet even still often always never usually sometimes really quite almost ever already soon later together away back maybe perhaps please instead itself myself yourself himself herself ourselves themselves " +
      "don't doesn't didn't can't couldn't won't wouldn't shouldn't isn't aren't wasn't weren't haven't hasn't hadn't i'm i've i'll i'd you're you've you'll we're we've we'll they're they've they'll it's that's there's let's he's she's"
    ).split(" "),
  );
  const PUNCT = new Set([".", ",", "!", "?", ";", ":"]);
  const END = new Set([".", "!", "?"]);
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const norm = (t) =>
    String(t == null ? "" : t)
      .normalize("NFKC")
      .replace(/[‘’]/g, "'")
      .replace(/\s+/g, " ")
      .trim();

  // ---------- 切成字 ----------
  // 英文字（可以有 ' 和 -）、數字和標點；回傳 { text, w（小寫）, start, end, word }
  const TOKEN = /[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*|[.,!?;:]/g;
  function pieces(text) {
    const t = norm(text);
    const out = [];
    TOKEN.lastIndex = 0;
    let m;
    while ((m = TOKEN.exec(t))) out.push({ text: m[0], w: m[0].toLowerCase(), start: m.index, end: m.index + m[0].length, word: !PUNCT.has(m[0]) });
    return out;
  }
  const isWord = (w) => typeof w === "string" && /^[a-z0-9]/.test(w);
  const isContent = (w) => isWord(w) && /[a-z]/.test(w) && w.length >= 3 && !STOP.has(w);
  // 把字接回句子：標點黏在前一個字後面，句首和 i 大寫
  function detok(list) {
    let s = "";
    for (const w of list) {
      if (w === EOS || w === BOS) continue;
      if (PUNCT.has(w)) s += w;
      else s += (s ? " " : "") + (w === "i" ? "I" : w);
    }
    return s.replace(/^[a-z]/, (c) => c.toUpperCase()).replace(/([.!?] )([a-z])/g, (_, a, c) => a + c.toUpperCase());
  }

  // ---------- 讀句子（數一數哪些字連在一起） ----------
  const inc = (map, k, n = 1) => map.set(k, (map.get(k) || 0) + n);
  function inc2(map, k, w) {
    let m = map.get(k);
    if (!m) map.set(k, (m = new Map()));
    inc(m, w);
  }
  // items：字串（完整的句子）或 { text, whole: false }（語塊這種片段：只數裡面連在一起的字，不算句子的開頭和結尾）
  function build(items) {
    const uni = new Map();
    const bi = new Map();
    const tri = new Map();
    const seen = new Set();
    let total = 0;
    let sentences = 0;
    let phrases = 0;
    let words = 0;
    for (const it of Array.isArray(items) ? items : []) {
      const text = typeof it === "string" ? it : it && typeof it.text === "string" ? it.text : "";
      const whole = !(it && typeof it === "object" && it.whole === false);
      const toks = pieces(text).map((x) => x.w);
      if (toks.length < (whole ? 2 : 2)) continue;
      const k = (whole ? "s|" : "p|") + toks.join(" ");
      if (seen.has(k)) continue;
      seen.add(k);
      if (whole) sentences++;
      else phrases++;
      words += toks.filter(isWord).length;
      const seq = whole ? [BOS, BOS, ...toks, EOS] : toks;
      for (let i = whole ? 2 : 0; i < seq.length; i++) {
        const w = seq[i];
        inc(uni, w);
        total++;
        if (i >= 1) inc2(bi, seq[i - 1], w);
        if (i >= 2) inc2(tri, seq[i - 2] + " " + seq[i - 1], w);
      }
    }
    // 最常見的字（沒讀過前面的字時，用它們來猜）
    const common = Array.from(uni.entries())
      .filter(([w]) => isWord(w))
      .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
      .slice(0, 40)
      .map(([w]) => w);
    return { uni, bi, tri, total, sentences, phrases, words, vocab: Array.from(uni.keys()).filter(isWord).length, common };
  }
  const sum = (m) => {
    let n = 0;
    if (m) for (const v of m.values()) n += v;
    return n;
  };
  // 讀過越多次越有把握（2026-11-24 第二版）：前面兩個字連在一起只讀過 1 次時，只信它 38%（以前固定信 60%，
  // 只讀過一句就太有把握）；讀過 3 次信 56%，讀過 9 次信 68%。剩下的再看前一個字（一樣是讀過越多次越相信），
  // 最後才看這個字本身有多常見。trust(n, top) = top × n ÷ (n + 1)
  const trust = (n, top) => (n > 0 ? (top * n) / (n + 1) : 0);
  function mix(model, list) {
    const b = list.length ? list[list.length - 1] : BOS;
    const a = list.length > 1 ? list[list.length - 2] : BOS;
    const t3 = model.tri.get(a + " " + b) || null;
    const t2 = model.bi.get(b) || null;
    const n3 = sum(t3);
    const n2 = sum(t2);
    const l3 = trust(n3, 0.75);
    const l2 = (1 - l3) * trust(n2, 0.9);
    return { a, b, t3, t2, n3, n2, l3, l2, l1: 1 - l3 - l2 };
  }
  const lower = (ctx) => (Array.isArray(ctx) ? ctx.map((x) => String(x).toLowerCase()) : []);
  // 前面的字（小寫）→ 下一個字的機率，由大到小：[{ w, p, tri, bi }]
  // out.context：前面兩個字（a、b）、各讀過幾次（triTotal、biTotal）、各信幾成（trust3、trust2）
  function next(model, ctx = []) {
    const m = mix(model, lower(ctx));
    const cands = new Set();
    if (m.t3) for (const w of m.t3.keys()) cands.add(w);
    if (m.t2) for (const w of m.t2.keys()) cands.add(w);
    for (const w of model.common) cands.add(w);
    const total = model.total || 1;
    const out = [];
    for (const w of cands) {
      const c3 = m.t3 ? m.t3.get(w) || 0 : 0;
      const c2 = m.t2 ? m.t2.get(w) || 0 : 0;
      const c1 = model.uni.get(w) || 0;
      const p = (m.n3 ? (m.l3 * c3) / m.n3 : 0) + (m.n2 ? (m.l2 * c2) / m.n2 : 0) + (m.l1 * c1) / total;
      if (p > 0) out.push({ w, p, tri: c3, bi: c2 });
    }
    const z = out.reduce((s, x) => s + x.p, 0) || 1;
    for (const x of out) x.p /= z;
    out.sort((x, y) => y.p - x.p || (x.w < y.w ? -1 : 1));
    out.context = { a: m.a === BOS ? "" : m.a, b: m.b === BOS ? "" : m.b, triTotal: m.n3, biTotal: m.n2, trust3: m.l3, trust2: m.l2 };
    return out;
  }
  // 小 AI 對這幾個字的看法（例如一題的 4 個選項）：照同樣的算法給分，再在這幾個字之間換算成百分比
  function score(model, ctx = [], words = []) {
    const m = mix(model, lower(ctx));
    const total = model.total || 1;
    const out = words.map((x) => {
      const w = String(x).toLowerCase();
      const c3 = m.t3 ? m.t3.get(w) || 0 : 0;
      const c2 = m.t2 ? m.t2.get(w) || 0 : 0;
      const c1 = model.uni.get(w) || 0;
      // 一次都沒讀過的字也給一點點機會（不然大膽也挑不到它）
      const p = (m.n3 ? (m.l3 * c3) / m.n3 : 0) + (m.n2 ? (m.l2 * c2) / m.n2 : 0) + (m.l1 * (c1 + 0.5)) / (total + 0.5);
      return { w, p, tri: c3, bi: c2, uni: c1 };
    });
    const z = out.reduce((s2, x) => s2 + x.p, 0) || 1;
    for (const x of out) x.p /= z;
    return out;
  }
  // 大膽程度（temperature）：小於 1 時最有可能的字更突出，大於 1 時比較平均（意外的字也有機會）
  const clampT = (t) => Math.min(T_MAX, Math.max(T_MIN, Number.isFinite(+t) ? +t : 1));
  function temper(list, t = 1) {
    const T = clampT(t);
    const out = list.map((x) => ({ ...x, q: Math.pow(Math.max(x.p, 1e-12), 1 / T) }));
    const z = out.reduce((s, x) => s + x.q, 0) || 1;
    for (const x of out) x.p = x.q / z;
    out.forEach((x) => delete x.q);
    return out;
  }
  // 小 AI 下一個字的候選：前 k 個字，照大膽程度換算過的機率（加起來是 1）。
  // noEnd：還不讓它結束（拿掉句子結尾和句點）
  function candidates(model, ctx = [], t = 1, k = TOP_K, noEnd = false) {
    let list = next(model, ctx);
    if (noEnd) {
      const keep = list.filter((x) => x.w !== EOS && !END.has(x.w));
      if (keep.length) list = keep;
    }
    return temper(list.slice(0, Math.max(1, k)), t);
  }
  // 照機率挑一個（list 的機率已經換算好、加起來是 1）
  function sample(list, rand = Math.random) {
    if (!list.length) return EOS;
    let r = rand();
    for (const x of list) {
      r -= x.p;
      if (r < 0) return x.w;
    }
    return list[list.length - 1].w;
  }
  // 照機率挑一個（只從前 k 個裡挑）
  const pick = (list, t = 1, rand = Math.random, k = TOP_K) => sample(temper(list.slice(0, Math.max(1, k)), t), rand);
  // 讓小 AI 接著寫：從 prefix（小寫的字）開始，一個字一個字挑，挑到句子結束（或最多 max 個字）。
  // 前 min 個字不讓它結束（不然常常一個字就說完了）。回傳寫的字；out.end 是怎麼停的："eos"（它猜說完了）、"punct"（寫到句點）、"max"（寫太長）
  // 畫面上一步一步寫時，每一步也是用 candidates() 和 sample()，和這裡一樣。
  function write(model, prefix = [], t = 1, rand = Math.random, max = 18, min = 4) {
    const ctx = prefix.map((x) => String(x).toLowerCase());
    const added = [];
    added.end = "max";
    for (let i = 0; i < max; i++) {
      const w = sample(candidates(model, ctx, t, TOP_K, added.length < min), rand);
      if (w === EOS) {
        added.end = "eos";
        break;
      }
      ctx.push(w);
      added.push(w);
      if (END.has(w)) {
        added.end = "punct";
        break;
      }
    }
    return added;
  }
  const isEnd = (w) => w === EOS || END.has(w);
  // 可以重現的亂數（測試和「同一題」用）
  function rng(seed = 1) {
    let a = seed >>> 0 || 1;
    // 先把種子攪散（murmur3 的 fmix32）：不然相鄰的種子（1、2、3…）第一個亂數都差不多
    a ^= a >>> 16;
    a = Math.imul(a, 0x85ebca6b);
    a ^= a >>> 13;
    a = Math.imul(a, 0xc2b2ae35);
    a = (a ^ (a >>> 16)) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- 小 AI 讀過的句子 ----------
  // 內建和自己加的領域：例句（整句）、常用語塊（片段，有 someone、something 這種空格的不算）；
  // 單字本的例句；sid 有給時，加上這個人自己寫的句子（只在這台裝置上用，不送出）。
  const SLOT = /\b(?:someone|something|somewhere|somebody|sb|sth)\b/i;
  function corpus(s, sid) {
    const items = [];
    const counts = { examples: 0, chunks: 0, books: 0, mine: 0 };
    const D = L.Daily;
    const doms = D ? D.domains(s) : Array.isArray(L.DailyBank) ? L.DailyBank : [];
    for (const d of doms)
      for (const w of d.words || []) {
        if (typeof w.example === "string" && w.example.trim()) {
          items.push(w.example);
          counts.examples++;
        }
        const chunks = D ? D.chunksOf(w) : [];
        for (const c of chunks)
          if (c && typeof c.en === "string" && !SLOT.test(c.en) && pieces(c.en).length >= 2) {
            items.push({ text: c.en, whole: false });
            counts.chunks++;
          }
      }
    const sets = s && obj(s.vocab) && Array.isArray(s.vocab.sets) ? s.vocab.sets : [];
    for (const set of sets)
      for (const w of Array.isArray(set.words) ? set.words : [])
        if (w && typeof w.example === "string" && /[A-Za-z]/.test(w.example)) {
          items.push(w.example);
          counts.books++;
        }
    const ln = D && sid ? D.learner(s, sid) : null;
    if (ln && Array.isArray(ln.sentences))
      for (const x of ln.sentences)
        if (x && typeof x.text === "string" && /[A-Za-z]/.test(x.text)) {
          items.push(x.text);
          counts.mine++;
        }
    return { items, counts };
  }
  // 同一份資料只算一次（畫面重畫時不必重讀）
  let cache = null;
  function forState(s, sid) {
    const c = corpus(s, sid);
    const sig = c.items.length + "|" + c.items.map((x) => (typeof x === "string" ? x : x.text).length).join(",");
    if (!cache || cache.sig !== sig) cache = { sig, corpus: c, model: build(c.items), bpe: null };
    return cache;
  }
  // 沒讀過這一句的小 AI（要猜這一句時用，免得它只是背出答案）
  function without(items, text) {
    const k = pieces(text)
      .map((x) => x.w)
      .join(" ");
    return build(items.filter((x) => typeof x !== "string" || pieces(x).map((y) => y.w).join(" ") !== k));
  }

  // ---------- 猜下一個字 ----------
  // 一句話裡挑 1～2 個要猜的位置：今天學的字一定要猜，另外挑一個有意思的字（不是 the、is 這種）。
  // 每個位置 4 個選項：答案、今天別的字、小 AI 常讀到的字；選項打散。你和小 AI 都從這 4 個字裡選。
  // 選項不放小 AI 自己最想填的字（不然它幾乎每次都選錯，比賽就不好玩了）；它最想填什麼，畫面上另外說（ideas）。
  // sentence：{ text, word（今天的字）, hit（findUse 的位置，可有可無）, pos（今天的字的詞性，可有可無） }；others：今天別的字（選項用）
  //
  // 句子切在哪裡（2026-11-25）：猜的時候句子只顯示到空格，看答案時顯示到答案，所以切的地方要看起來還是對的英文。
  // 切在第 i 個字後面：後面是標點、句子結束，或 the、in、to、can 這種小字才可以（safeCut）。
  // 名詞當形容詞用的地方不能切：We save all project files 切成「We save all project ⋯」，看起來像文法錯了（其實是 project files）。
  const safeCut = (toks, i) => i >= toks.length - 1 || !toks[i + 1].word || STOP.has(toks[i + 1].w);
  const nounish = (pos) => /^n/i.test(String(pos || "").trim());
  // 今天的字一定要猜，但它後面常常緊接著同一個詞的字：好幾個字的詞（The bank uses machine ⋯ learning），
  // 或名詞後面緊接著它修飾的字（project files、supply chain problems）。這時候猜的時候先把後面的字露出來，
  // 看答案時也顯示到那裡（小 AI 還是只看空格前面的字）。回傳要多露出幾個字。
  function peekOf(toks, at, hit, pos) {
    let end = at;
    if (hit && Number.isFinite(hit.end)) while (end + 1 < toks.length && toks[end + 1].start < hit.end) end++;
    if (!safeCut(toks, end) && nounish(pos)) end++;
    return Math.min(end, toks.length - 1) - at;
  }
  const same = (a, b) => a.slice(0, 4) === b.slice(0, 4);
  function shuffle(list, rand) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // 另一個位置：小 AI 讀過前一個字、也有想法的字，而且切在那裡句子還是通順（safeCut），也不在今天的字露出來的那幾個字裡。
  // 抽中的機會：小 AI 最想填的剛好是答案（3）、答案小 AI 讀過（2）、其他小 AI 有好幾個想法的位置（1）。
  // 這樣它有時候猜得到、有時候猜不到，比賽才有輸有贏。focus：{ at, peek }（今天的字）或 null
  function stopsOf(model, toks, focus, rand, max = 2) {
    const ctx = (i) => toks.slice(0, i).map((x) => x.w);
    const picks = [];
    const used = new Set();
    if (focus && focus.at >= 1 && focus.at < toks.length) {
      picks.push(focus.at);
      for (let k = focus.at; k <= focus.at + focus.peek; k++) used.add(k);
    }
    if (picks.length < max) {
      const pool = [];
      for (let i = 2; i < toks.length; i++) {
        if (used.has(i) || !toks[i].word || !isContent(toks[i].w) || !safeCut(toks, i)) continue;
        const d = next(model, ctx(i));
        if (!d.context.biTotal) continue;
        const ideas = d.filter((x) => isContent(x.w));
        const ans = d.find((x) => x.w === toks[i].w);
        const weight = ideas.length && ideas[0].w === toks[i].w ? 3 : ans && (ans.tri || ans.bi) ? 2 : ideas.length >= 3 ? 1 : 0;
        for (let r = 0; r < weight; r++) pool.push(i);
      }
      if (pool.length) picks.push(pool[Math.floor(rand() * pool.length)]);
    }
    return picks.sort((x, y) => x - y);
  }
  function stopAt(model, toks, i, others, rand, focus) {
    const ans = toks[i].w;
    const dist = next(model, toks.slice(0, i).map((x) => x.w));
    const taken = [ans];
    const ok = (w) => isContent(w) && !taken.some((t) => t === w || same(t, w));
    const opts = [];
    const add = (w) => {
      if (opts.length < 3 && ok(w)) {
        opts.push(w);
        taken.push(w);
      }
    };
    shuffle(others.map((x) => String(x).toLowerCase()).filter((x) => !/\s/.test(x)), rand).forEach(add);
    for (const w of shuffle(model.common, rand)) add(w);
    const options = shuffle([ans, ...opts], rand);
    return {
      at: i,
      answer: toks[i].text,
      key: ans,
      focus: Boolean(focus),
      options,
      dist: dist.slice(0, 30),
      // 不看選項的話，小 AI 最想填的字（不算 the、a 這種小字）
      ideas: dist.filter((x) => isContent(x.w)).slice(0, 3),
      context: dist.context,
    };
  }
  // 一題（一句話）：{ text, tokens, stops: [...] }；model 是「沒讀過這一句」的小 AI
  function puzzle(items, sentence, others = [], rand = Math.random) {
    const text = norm(sentence && sentence.text);
    const toks = pieces(text);
    if (toks.length < 4) return null;
    const model = without(items, text);
    let focusAt = -1;
    const hit = sentence.hit;
    if (hit && Number.isFinite(hit.start)) focusAt = toks.findIndex((x) => x.end > hit.start && x.word);
    if (focusAt < 0 && sentence.word) {
      const first = String(sentence.word).toLowerCase().split(/\s+/)[0];
      focusAt = toks.findIndex((x) => x.w === first || (first.length > 3 && x.w.startsWith(first.slice(0, -1))));
    }
    if (focusAt === 0) focusAt = -1; // 第一個字沒有前文可以猜
    const focus = focusAt >= 1 ? { at: focusAt, peek: peekOf(toks, focusAt, hit, sentence.pos) } : null;
    const at = stopsOf(model, toks, focus, rand);
    if (!at.length) return null;
    // 每個位置的 peek：空格後面先露出來的字數（只有今天的字可能不是 0）
    return { text, tokens: toks, model, stops: at.map((i) => Object.assign(stopAt(model, toks, i, others, rand, i === focusAt), { peek: i === focusAt ? focus.peek : 0 })) };
  }

  // ---------- 填空（2026-11-26） ----------
  // 猜下一個字只看得到前面；有些句子只看前面根本猜不出來（Volunteers helped ___）。填空時整句都看得到，
  // 小 AI 也看空格前後：把每個選項放進空格，算「前面兩個字＋這個選項＋後面兩個字」連起來有多像它讀過的句子
  // （每一步都用上面 next() 同樣的機率相乘）。選項有好幾個字時（machine learning）當成一整塊：
  // 只算它和前後接得好不好（接進去的第一個字、後面的兩個字），不算詞裡面的字（machine 後面接 learning 本來就很常見，
  // 算進去的話，字多的選項不管放在哪裡都佔便宜）。回傳 [{ w（小寫）, p（在這幾個選項之間的機率）, before, after, uni }]：
  // before：讀過「空格前一個字＋選項的第一個字」幾次；after：讀過「選項的最後一個字＋空格後一個字」幾次（給「為什麼」用）
  function chance(model, a, b, w) {
    const m = mix(model, [a, b]);
    const c3 = m.t3 ? m.t3.get(w) || 0 : 0;
    const c2 = m.t2 ? m.t2.get(w) || 0 : 0;
    const c1 = model.uni.get(w) || 0;
    return (m.n3 ? (m.l3 * c3) / m.n3 : 0) + (m.n2 ? (m.l2 * c2) / m.n2 : 0) + (m.l1 * (c1 + 0.5)) / ((model.total || 0) + 0.5);
  }
  const sides = (left, right) => ({
    lc: [BOS, BOS, ...lower(left)].slice(-2),
    rc: lower(right)
      .filter((w) => w !== EOS)
      .slice(0, 2),
  });
  function fill(model, left = [], right = [], options = []) {
    const { lc, rc } = sides(left, right);
    const out = options.map((opt) => {
      const o = pieces(String(opt)).map((x) => x.w);
      const seq = [...lc, ...o, ...rc];
      let lp = 0;
      // 第一個字（接在空格前面的字後面），和後面的字（接在選項後面）；詞裡面的字不算
      for (let i = 2; i < seq.length; i++) if (i === 2 || i >= 2 + o.length) lp += Math.log(chance(model, seq[i - 2], seq[i - 1], seq[i]));
      const before = model.bi.get(lc[1]);
      const after = o.length && rc.length ? model.bi.get(o[o.length - 1]) : null;
      return {
        w: String(opt).toLowerCase(),
        s: Math.exp(lp),
        before: before && o.length ? before.get(o[0]) || 0 : 0,
        after: after ? after.get(rc[0]) || 0 : 0,
        uni: o.length ? model.uni.get(o[0]) || 0 : 0,
      };
    });
    const z = out.reduce((a, x) => a + x.s, 0) || 1;
    for (const x of out) {
      x.p = x.s / z;
      delete x.s;
    }
    return out;
  }
  // 不看選項的話，小 AI 最想填的字：空格前一個字後面讀過的字，和空格後一個字前面讀過的字，一樣放進空格比（不算 the、a 這種小字）
  function fillIdeas(model, left = [], right = [], k = 3) {
    const { lc, rc } = sides(left, right);
    const cands = new Set();
    const after = model.bi.get(lc[1]);
    if (after) for (const w of after.keys()) if (isContent(w)) cands.add(w);
    if (rc.length) for (const [w, m] of model.bi) if (isContent(w) && m.has(rc[0])) cands.add(w);
    if (!cands.size) return [];
    return fill(model, left, right, Array.from(cands))
      .sort((x, y) => y.p - x.p || (x.w < y.w ? -1 : 1))
      .slice(0, k);
  }
  // 一題填空：空格是今天的字（好幾個字的詞整個挖掉）。整句都看得到，所以句子不會切在奇怪的地方。
  // sentence：{ text, word, hit（findUse 的位置，可有可無） }；others：今天別的字（選項用，照原本的大小寫）；
  // shape(word)：把別的字換成和答案一樣的形式（答案是 suppliers，別的名詞也用複數；可有可無）。
  // 回傳 { text, tokens, model, stops: [{ at, end, answer（句子裡的樣子）, key（小寫）, focus, options（顯示用）, left, right, ideas, peek }] }
  function cloze(items, sentence, others = [], rand = Math.random, shape = null) {
    const text = norm(sentence && sentence.text);
    const toks = pieces(text);
    if (toks.length < 3) return null;
    const model = without(items, text);
    const hit = sentence.hit;
    let at = -1;
    if (hit && Number.isFinite(hit.start)) at = toks.findIndex((x) => x.end > hit.start && x.word);
    if (at < 0 && sentence.word) {
      const first = String(sentence.word).toLowerCase().split(/\s+/)[0];
      at = toks.findIndex((x) => x.w === first || (first.length > 3 && x.w.startsWith(first.slice(0, -1))));
    }
    if (at < 0) return null;
    let end = at;
    if (hit && Number.isFinite(hit.end)) while (end + 1 < toks.length && toks[end + 1].start < hit.end) end++;
    const answer = text.slice(toks[at].start, toks[end].end);
    const key = answer.toLowerCase();
    // 選項照原本的大小寫（KPI、AI 不能變成 kpi）；答案在句首時只有第一個字母大寫的，改回小寫
    const look = (w) => (at === 0 && /^[A-Z][a-z]/.test(w) && !/[A-Z]/.test(w.slice(1)) ? w.charAt(0).toLowerCase() + w.slice(1) : w);
    const taken = [key];
    const ok = (v) => v && !taken.some((t) => t === v || same(t, v)) && !STOP.has(v);
    const opts = [];
    const add = (w) => {
      const show = String(w || "").trim();
      const v = show.toLowerCase();
      if (opts.length < 3 && ok(v)) {
        opts.push(show);
        taken.push(v);
      }
    };
    shuffle(others, rand).forEach((o) => add(shape ? shape(o) : o));
    for (const w of shuffle(model.common.filter(isContent), rand)) add(w);
    const left = toks.slice(0, at).map((x) => x.w);
    const right = toks.slice(end + 1).map((x) => x.w);
    return {
      text,
      tokens: toks,
      model,
      stops: [{ at, end, answer, key, focus: true, options: shuffle([look(answer), ...opts], rand), left, right, ideas: fillIdeas(model, left, right), peek: 0 }],
    };
  }

  // ---------- 小切字器（BPE） ----------
  // 從每個字的字母開始，一直把最常一起出現的兩塊合成一塊（記下合併的順序）。
  // 切新的字時照同樣的順序合併：常見的字會變成一整塊，少見的字留下好幾塊。
  // merges：最多合併幾次（App 的句子不多，通常不到 2000 次就沒有「出現兩次以上」的兩塊可以合了）
  function trainBpe(items, merges = 2000) {
    const freq = new Map();
    for (const it of Array.isArray(items) ? items : []) {
      const text = typeof it === "string" ? it : it && it.text;
      for (const t of pieces(text)) if (t.word && /^[a-z]+$/.test(t.w)) inc(freq, t.w);
    }
    let words = Array.from(freq.entries()).map(([w, n]) => ({ sym: Array.from(w), n }));
    const rank = new Map();
    for (let r = 0; r < merges; r++) {
      const pairs = new Map();
      for (const x of words) for (let i = 0; i < x.sym.length - 1; i++) inc(pairs, x.sym[i] + "\u0000" + x.sym[i + 1], x.n);
      let best = null;
      let bestN = 1;
      for (const [k, n] of pairs) if (n > bestN || (n === bestN && best !== null && k < best)) (best = k), (bestN = n);
      if (!best || bestN < 2) break;
      rank.set(best, r);
      const [x1, x2] = best.split("\u0000");
      for (const x of words) {
        if (x.sym.length < 2) continue;
        const out = [];
        for (let i = 0; i < x.sym.length; i++) {
          if (i < x.sym.length - 1 && x.sym[i] === x1 && x.sym[i + 1] === x2) {
            out.push(x1 + x2);
            i++;
          } else out.push(x.sym[i]);
        }
        x.sym = out;
      }
      words = words.filter((x) => x.sym.length > 1);
    }
    return { rank, merges: rank.size, words: freq.size };
  }
  // 切一個字：回傳每一塊（保留原本的大小寫）
  function bpeWord(bpe, word) {
    const lower = String(word).toLowerCase();
    if (!/^[a-z]+$/.test(lower)) return Array.from(String(word));
    let sym = Array.from(lower);
    for (;;) {
      let best = -1;
      let bestR = Infinity;
      for (let i = 0; i < sym.length - 1; i++) {
        const r = bpe.rank.get(sym[i] + "\u0000" + sym[i + 1]);
        if (r !== undefined && r < bestR) (bestR = r), (best = i);
      }
      if (best < 0) break;
      sym = sym.slice(0, best).concat(sym[best] + sym[best + 1], sym.slice(best + 2));
    }
    const out = [];
    let at = 0;
    for (const p of sym) {
      out.push(String(word).slice(at, at + p.length));
      at += p.length;
    }
    return out;
  }
  // 切一段文字：[{ text, gap（前面有空白）, kind: "word" | "punct" | "other" }]
  function split(bpe, text) {
    const t = String(text == null ? "" : text).normalize("NFC");
    const out = [];
    const re = /([A-Za-z]+)|(\s+)|([^\sA-Za-z])/g;
    let m;
    let gap = false;
    while ((m = re.exec(t))) {
      if (m[2]) {
        gap = true;
        continue;
      }
      if (m[1]) {
        bpeWord(bpe, m[1]).forEach((p, i) => out.push({ text: p, gap: i === 0 && gap, kind: "word", first: i === 0 }));
      } else out.push({ text: m[3], gap, kind: /[.,!?;:'"()-]/.test(m[3]) ? "punct" : "other", first: true });
      gap = false;
    }
    return out;
  }
  function bpeFor(s, sid) {
    const c = forState(s, sid);
    if (!c.bpe) c.bpe = trainBpe(c.corpus.items);
    return c.bpe;
  }

  L.TinyLM = {
    BOS,
    EOS,
    TOP_K,
    T_MIN,
    T_MAX,
    STOP,
    pieces,
    isWord,
    isContent,
    detok,
    build,
    next,
    score,
    temper,
    pick,
    candidates,
    sample,
    isEnd,
    trust,
    safeCut,
    peekOf,
    fill,
    fillIdeas,
    cloze,
    write,
    rng,
    corpus,
    forState,
    without,
    puzzle,
    trainBpe,
    bpeWord,
    split,
    bpeFor,
    clampT,
  };
})(typeof window !== "undefined" ? window : globalThis);
