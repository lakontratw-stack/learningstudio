(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 自己選考法（2026-12-24）：單字測驗，和練習單字本的時候，都可以自己決定要怎麼考。
  // 四種考法：看英選中（認得）、看中選英（找得到）、看英文解釋（用英文想，選出單字或拼出單字）、聽英拼字（寫得出來），
  // 加上一種混著出；不想選的按「幫我選」，照每個字的熟練度出題（js/vocab-engine.js 的 pickType）。
  // 考完可以拿同一批字換一種考法，才知道是「看過」還是「真的會」。
  // 字從哪裡來：單字本的字和每日新字的字都可以考，各自記在原來的地方（q.from），沒有新的紀錄格式。
  // 記多少：答錯和平常一樣，回到要複習的字裡。答對的話，用選的比較簡單，幫一個字升級有上限（EASY），
  // 再熟的字用這幾種答對只記一次、不升級（不然一直選最簡單的，也會變成「熟練」）。拼出來的照常升級。
  // short 是卡片上的按鈕，tag 是結果頁上說的名字；pass、then 是全部答對以後的那一句（這一種的 pass 接下一種的 then）
  const MODES = [
    { id: "en2zh", name: "看英選中", line: "看到英文，想起意思", kinds: ["en2zh"], pass: "看得懂了。" },
    { id: "zh2en", name: "看中選英", line: "看到中文，找出英文", kinds: ["zh2en"], pass: "想得到了。", then: "換成看中文，看看是不是也想得到。" },
    { id: "defpick", name: "看英文解釋選單字", short: "選單字", tag: "看解釋選單字", kinds: ["def2en"], pass: "讀得通了。", then: "換成讀英文解釋，看看是不是也讀得通。" },
    { id: "defspell", name: "看英文解釋拼單字", short: "拼單字", tag: "看解釋拼單字", kinds: ["recall"], pass: "看解釋就拼得出來了。", then: "這次不給選項，看看拼不拼得出來。" },
    { id: "spell", name: "聽英拼字", line: "聽到聲音，自己拼出來", kinds: ["dictate"], voice: true, pass: "聽到就寫得出來了。", then: "換成用聽的，看看是不是也寫得出來。" },
    { id: "mix", name: "綜合練習", line: "四種混著出，猜不到下一題考什麼", kinds: ["en2zh", "zh2en", "def", "dictate"] },
    { id: "auto", name: "幫我選", line: "新的字先考認得，熟了再考拼字", kinds: null },
  ];
  const BY = new Map(MODES.map((m) => [m.id, m]));
  // 階梯上的四格：看英文解釋那一格裡有兩種（選、拼）
  const GROUPS = [
    { id: "en2zh", name: "看英選中", able: "看得懂", modes: ["en2zh"] },
    { id: "zh2en", name: "看中選英", able: "想得到", modes: ["zh2en"] },
    { id: "def", name: "看英文解釋", able: "讀得通", modes: ["defpick", "defspell"] },
    { id: "spell", name: "聽英拼字", able: "寫得出", modes: ["spell"] },
  ];
  const ABLE = "看得懂、想得到、讀得通、寫得出";
  const LADDER = GROUPS.flatMap((x) => x.modes);
  const OF_KIND = { en2zh: "en2zh", zh2en: "zh2en", def2en: "defpick", recall: "defspell", dictate: "spell" }; // 題型是哪一種考法
  const NEEDS_VOICE = new Set(["listen", "dictate"]);
  const EASY = { en2zh: 2, zh2en: 2, def2en: 3 }; // 用選的，最多幫一個字升到第幾級
  const SIZES = [5, 10, 20, "all"];
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);

  function shuffle(list, random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // 可以考的字：{ k, from, r }。單字本每個字都可以（r 是 null 就是還沒練過），每日新字只考學過的；兩邊都有的字算單字本的
  function words(s, sid) {
    const out = new Map();
    const recs = L.Vocab.records(s, sid);
    L.Vocab.bankIndex(s).forEach((hit, k) => out.set(k, { k, from: "vocab", r: own(recs, k) ? recs[k] : null }));
    if (L.Daily && L.Daily.learner(s, sid)) {
      const idx = L.Daily.index(s);
      for (const [k, r] of Object.entries(L.Daily.reviewRecords(s, sid))) if (idx.has(k) && !(out.has(k) && out.get(k).r)) out.set(k, { k, from: "daily", r });
    }
    return out;
  }
  const PICK = {
    known: (x) => Boolean(x.r),
    due: (x, now) => Boolean(x.r) && L.Vocab.isDue(x.r, now),
    wrong: (x) => x.from === "vocab" && Boolean(x.r) && L.Vocab.isWrong(x.r), // 錯題本只有單字本的字（數字要和單字頁上寫的一樣）；每日新字答錯的，在「該複習的字」裡
  };
  // 一個來源裡的字。source：known 學過的、due 要複習的、wrong 錯題本裡的、daily 每日新字學過的、set:<id> 一本單字本
  function pool(s, sid, source, now = new Date()) {
    const all = words(s, sid);
    if (own(PICK, source)) return Array.from(all.values()).filter((x) => PICK[source](x, now));
    if (source === "daily") {
      if (!L.Daily || !L.Daily.learner(s, sid)) return [];
      const idx = L.Daily.index(s);
      return Object.entries(L.Daily.reviewRecords(s, sid)).filter(([k]) => idx.has(k)).map(([k, r]) => ({ k, from: "daily", r }));
    }
    const m = /^set:(.+)$/.exec(String(source || ""));
    if (!m) throw Error("找不到要考的字");
    const set = L.Vocab.getSet(s, m[1]);
    const recs = L.Vocab.records(s, sid);
    return Array.from(new Set(set.document.words.map((w) => L.Vocab.key(w.word)))).map((k) => ({ k, from: "vocab", r: own(recs, k) ? recs[k] : null }));
  }
  // 可以選的來源和各有幾個字（沒有字的不列）
  function sources(s, sid, now = new Date()) {
    const all = Array.from(words(s, sid).values());
    const out = [["known", "學過的字"], ["due", "該複習的字"], ["wrong", "錯題本的字"]].map(([id, name]) => ({ id, name, n: all.filter((x) => PICK[id](x, now)).length }));
    out.push({ id: "daily", name: "每日新字學過的", n: pool(s, sid, "daily", now).length });
    const sets = (s.vocab && Array.isArray(s.vocab.sets) ? s.vocab.sets : []).map((x) => ({ id: "set:" + x.id, name: x.document.set.title, n: new Set(x.document.words.map((w) => L.Vocab.key(w.word))).size, book: true }));
    return [...out, ...sets].filter((x) => x.n);
  }
  // 一開始幫他選好哪一種：學過的字夠多就考學過的，不然從第一本單字本開始
  function first(list) {
    const known = list.find((x) => x.id === "known");
    return known && known.n >= 4 ? "known" : (list.find((x) => x.book) || list[0] || { id: "" }).id;
  }
  // 這台裝置現在可以考哪些題型（沒有英文語音就不能考聽的）
  const kindsOf = (mode, speech) => (BY.has(mode) && BY.get(mode).kinds ? BY.get(mode).kinds.filter((k) => speech || !NEEDS_VOICE.has(k)) : []);
  // 混著出：每四題把四種考法各發一張，順序打亂；前後兩題盡量不一樣。看英文解釋的，選和拼輪流
  function deal(kinds, n, random) {
    const out = [];
    while (out.length < n) {
      const hand = shuffle(kinds, random);
      if (hand.length > 1 && out.length && hand[0] === out[out.length - 1]) hand.push(hand.shift());
      out.push(...hand);
    }
    let pick = random() < 0.5;
    return out.slice(0, n).map((k) => (k === "def" ? ((pick = !pick) ? "def2en" : "recall") : k));
  }
  // 出一次測驗。keys：指定要考的字 [{ k, from }]（拿同一批字換一種考法、再考一次錯的）；不然照 source 挑。
  // skip：剛剛考過的字（[鍵]），「換一批字」的時候排到最後面，別的字不夠才用
  function build(s, sid, { mode, source = "known", size = 10, keys = null, skip = [] } = {}, now = new Date(), random = Math.random, speech = false) {
    if (!BY.has(mode)) throw Error("沒有這種考法");
    const auto = mode === "auto";
    const kinds = kindsOf(mode, speech);
    if (!auto && !kinds.length) throw Error("這台裝置沒有英文語音，暫時不能考聽的。");
    // 先出該複習的字，再出還沒練過的（只有整本單字本才會有），最後是其他學過的
    const just = new Set(skip);
    const rank = (x) => (just.has(x.k) ? 3 : !x.r ? 1 : L.Vocab.isDue(x.r, now) ? 0 : 2);
    // 「幫我選」挑字的順序和原本的練習一樣（js/vocab-engine.js 的 buildSession）：同一組裡，級數低的先
    const box = (x) => (auto && x.r ? x.r.box : 0);
    const list = keys ? shuffle(keys, random) : shuffle(pool(s, sid, source, now), random).sort((a, b) => rank(a) - rank(b) || box(a) - box(b));
    const take = keys || size === "all" ? list : list.slice(0, Number(size) || 10);
    const hand = auto ? [] : deal(kinds, take.length, random);
    const types = auto ? undefined : Object.fromEntries(take.map((x, i) => [x.k, hand[i]])); // 沒有指定，就照每個字的熟練度決定
    const of = (from) => take.filter((x) => x.from === from).map((x) => x.k);
    const items = new Map();
    const a = of("vocab"),
      b = of("daily");
    if (a.length) for (const q of L.Vocab.buildSession(s, sid, { mode: "keys", keys: a, size: "all", types }, now, random, speech).items) items.set(q.key, { ...q, from: "vocab" });
    if (b.length) for (const q of L.Daily.buildReview(s, sid, { keys: b, size: "all", types }, now, random, speech).items) items.set(q.key, { ...q, from: "daily" });
    return {
      studentId: sid,
      source: "test",
      mode: "test",
      test: { mode, source, size },
      items: take.map((x) => items.get(x.k)).filter(Boolean),
      position: 0,
      startedAt: now.toISOString(),
    };
  }
  // 這一題答對，能不能幫這個字升級（r 是答這一題以前的紀錄）。照熟練度出的題目，本來就在這個範圍裡
  const climbs = (type, r) => !own(EASY, type) || !r || r.box < EASY[type];
  // 同一批字，下一種比較難的考法；已經是最難的，或沒有語音不能考聽的，就是 null
  function harder(mode, speech = true) {
    const i = LADDER.indexOf(mode);
    if (i < 0) return null;
    return LADDER.slice(i + 1).find((m) => kindsOf(m, speech).length) || null;
  }
  // 考完以後：每一種考法考了幾題、對幾題（items 的 result 是作答的結果）
  function tally(items) {
    const out = {};
    for (const q of items) {
      if (!q.result) continue;
      const m = OF_KIND[q.type];
      if (!m) continue;
      out[m] = out[m] || { n: 0, right: 0 };
      out[m].n += 1;
      if (q.result.correct) out[m].right += 1;
    }
    return out;
  }
  // 綜合練習裡錯最多的是哪一種（全對就沒有）；一樣的話，選比較後面、比較難的那一種
  function weakest(marks) {
    let hit = null;
    for (const m of LADDER) {
      const x = marks[m];
      if (!x || x.right === x.n) continue;
      const rate = x.right / x.n;
      if (!hit || rate <= hit.rate) hit = { id: m, rate };
    }
    return hit ? hit.id : null;
  }
  // 卡片上的示範：從他自己的字裡挑一個短的，用真的題目當例子。keys：只從這些字裡挑（單字表上勾選的）
  function example(s, sid, source, random = Math.random, keys = null) {
    const bank = L.Vocab.bankIndex(s),
      daily = L.Daily && L.Daily.learner(s, sid) ? L.Daily.index(s) : new Map();
    const entry = (x) => (x.from === "daily" ? daily : bank).get(x.k).entry;
    const fits = (w) => /^[a-z]{4,7}$/.test(w.word) && Array.from(L.Vocab.clueZh(w.zh, w.word)).length <= 4;
    const besides = (w) => /^[a-z]{3,9}$/.test(w.word) && Array.from(L.Vocab.clueZh(w.zh, w.word)).length <= 5; // 旁邊的錯選項，長一點也放得下
    const list = keys ? keys.filter((x) => (x.from === "daily" ? daily : bank).has(x.k)) : pool(s, sid, source);
    // 解釋短的才放得進卡片（太長的先不挑；真的沒有短的再用）
    const short = (n) => list.filter((x) => fits(entry(x)) && String(entry(x).definition || "").length <= n);
    const good = short(52).length ? short(52) : short(80);
    for (const x of shuffle(good, random).slice(0, 12)) {
      const w = entry(x);
      const near = (x.from === "daily" ? Array.from(daily.values()) : Array.from(bank.values())).map((h) => h.entry).filter((e) => e.word !== w.word && besides(e));
      const q = (type) => L.Vocab.makeQuestion({ ...w, distractors: (w.distractors || []).filter((d) => d.zh && besides(d)) }, type, near, random);
      const zh = q("en2zh"),
        en = q("zh2en");
      if (zh.type !== "en2zh" || en.type !== "zh2en" || zh.options.length < 3 || en.options.length < 3) continue;
      const three = (o) => {
        const wrong = o.options.filter((_, i) => i !== o.answer).slice(0, 2);
        const at = Math.floor(random() * 3);
        wrong.splice(at, 0, o.options[o.answer]);
        return { list: wrong, answer: at };
      };
      return { word: w.word, zh: zh.options[zh.answer], def: L.Vocab.hideWord(w.definition, w.word, w.pos), inZh: three(zh), inEn: three(en) };
    }
    return { word: "apple", zh: "蘋果", def: "a round red or green fruit that grows on trees", inZh: { list: ["香蕉", "蘋果", "檸檬"], answer: 1 }, inEn: { list: ["banana", "lemon", "apple"], answer: 2 } };
  }
  L.WordTest = { MODES, GROUPS, LADDER, ABLE, SIZES, EASY, OF_KIND, mode: (id) => BY.get(id) || null, words, pool, sources, first, kindsOf, deal, build, climbs, harder, tally, weakest, example };
})(typeof window !== "undefined" ? window : globalThis);
