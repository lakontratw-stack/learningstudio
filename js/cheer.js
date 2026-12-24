(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 鼓勵（2026-11-27；2026-12-24 大改）：答對了、表現好的時候多給一點，而且每次不一樣。畫面在 js/joy.js。
  // 說什麼：
  // - 具體的事說在前面，照這一題真的發生的事挑：以前錯過幾次這次答對、隔了幾天還記得、想了一下才選、再想一次才答對、
  //   上一題錯這題答對、幾個字母全部拼對、沒有看提示、第一次就答對、最後一題、連對 3／5／10 題。
  // - 沒有特別的事，說說就陪他高興：拍手、跳舞、搖旗子……說的話和動作是同一件事（MOODS）。
  // - 不說「好聰明」「太神了」「你是高手」：稱讚聰明，下次遇到難的反而比較容易放棄（Mueller & Dweck 1998）；
  //   太誇張的稱讚，對沒自信的孩子反而是壓力（Brummelman 等人 2014）。說他做了什麼、陪他高興，就沒有這個問題。
  // 稱讚只說真的發生的事：
  // - 連續答對的題數是真的數的（答錯就從 0 開始）；3、5、10、15……題的時候特別慶祝，5 題起跟說說擊掌。
  // - 每一種說法只在那件事真的發生時用：錯過幾次、隔幾天、答對幾次、升級成熟練，都照複習紀錄；
  //   「想了一下」「一看就認出來」是量出來的時間；「沒有看提示」要那一題真的有提示、而且沒打開。
  // - 「全部答對」只在每一題都答對時說；獎牌照答對的比例給。
  // - 最近說過的話、做過的動作不會馬上再出現。
  // 小孩和大人說法不一樣：大人（role: "adult"）的話短一點、不叫名字、動作少一點。

  // 說說的動作（畫在 js/joy.js），和他做這個動作的時候說的話
  const MOODS = {
    jump: ["耶！答對了！", "我高興到跳起來了！", "跳起來慶祝一下！"],
    clap: ["給你拍拍手！", "啪啪啪啪！答對了！", "我拍手拍得好大聲！"],
    dance: ["高興到想跳舞！", "我們一起扭一下！", "答對了，來跳個舞！"],
    wow: ["哇！就是這個！", "哇，答對了！", "哇！跟我想的一樣！"],
    heart: ["我好喜歡看你想答案的樣子！", "陪你一起學，我好開心！", "這顆心給你！"],
    flag: ["我幫你搖旗子！", "搖旗子！答對了！"],
    horn: ["嗶——！答對了！", "我吹喇叭幫你慶祝！"],
    thumb: ["讚！就是這個！", "對，就是它！", "這一題，讚！"],
    hat: ["戴上帽子，慶祝一下！", "答對了，我把派對帽戴上了！"],
    pom: ["加油隊來了！答對了！", "我當你的加油隊！"],
    gift: ["這一題，貼一張貼紙！", "答對了，貼貼紙！"],
    seal: ["蓋章！答對了！", "這一題，蓋一個章！"],
  };
  const PHRASES = {
    kid: {
      right: [
        "答對了！", "就是這個！", "完全正確！", "沒錯，就是這個！", "一點都沒錯！", "答對啦！",
        "對了！我跟你一樣高興！", "答對了，我好開心！", "我也在等這個答案！", "對對對，就是這個！",
      ],
      name: ["{name}，答對了！", "{name}，就是這個！", "給{name}拍拍手！", "{name}，我看到了，答對了！"],
      spell: ["拼對了！每個字母都對！", "一個字母都沒錯！", "拼對了，順序也都對！"],
      letters: ["{letters} 個字母，全部拼對！", "這個字有 {letters} 個字母，一個都沒漏！"],
      nohint: ["沒有看提示，自己想出來的！", "提示沒打開，你自己想到了！"],
      first: ["第一次就選對了！", "一次就答對！"],
      retry: ["再想一次，就想到了！", "你沒有放棄，答對了！", "換個想法，就對了！", "多想一下，真的有用！"],
      back: ["上一題錯了沒關係，這題答對了！", "剛剛錯了一題，這題馬上答對！", "錯一題不怕，這題對了！"],
      quick: ["一看就認出來了！", "馬上就想到了！"],
      think: ["慢慢想，想出來了！", "停下來想一下，答對了！", "不急著選，選對了！"],
      last: ["最後一題，答對了！", "最後一題也答對了！", "做到最後一題，答對了！"],
      fixed: ["上次錯的字，這次答對了！", "這個字，被你追回來了！", "上次的錯，這次改過來了！"],
      again: ["上次錯的這一題，今天答對了！", "這一題，被你追回來了！", "上次的錯，這次改過來了！"],
      gap: ["隔了 {gap} 天，你還記得！", "{gap} 天沒練這個字，還是答對了！"],
      fresh: ["第一次考這個字，就答對了！", "第一次答這個字就答對了！"],
      streak3: ["連續答對 {n} 題！", "{n} 題連對！", "連對 {n} 題，一題接一題！"],
      streak5: ["連對 {n} 題！來，擊掌！", "連續答對 {n} 題，跟我擊掌！"],
      streak10: ["連對 {n} 題！再擊一次掌！", "連續答對 {n} 題，手舉高，擊掌！"],
    },
    adult: {
      right: ["答對了！", "正確！", "很好！", "沒錯！", "就是這個！", "答得好！"],
      name: [],
      spell: ["拼對了！", "拼字完全正確！", "一個字母都沒錯。"],
      letters: ["{letters} 個字母，全部拼對。"],
      nohint: ["沒有看提示就想到了。"],
      first: ["一次就答對！", "第一次就答對。"],
      retry: ["再想一次就答對了。", "第二次就答對了。"],
      back: ["剛剛錯了一題，這題就答對了。", "馬上扳回來了。"],
      quick: ["一看就認出來了。", "很快就答對了。"],
      think: ["想了一下，答對了。"],
      last: ["最後一題，答對了。", "漂亮收尾。"],
      fixed: ["上次錯的字，這次答對了。", "這個字上次答錯，這次記住了。"],
      again: ["上次錯的這一題，這次答對了。"],
      gap: ["隔了 {gap} 天，還記得。"],
      fresh: ["第一次答這個字就答對了。"],
      streak3: ["連續答對 {n} 題！", "{n} 題連對。"],
      streak5: ["連續答對 {n} 題，狀態很好！", "{n} 題連對，擊個掌。"],
      streak10: ["連續答對 {n} 題！", "{n} 題連對，非常穩。"],
    },
  };
  // 真的紀錄（小字），照複習紀錄和題號
  const FACTS = {
    kid: { wrong: "這個字之前錯過 {k} 次，今天{did}了。", mastered: "這個字升級成「熟練」了！", left: "這個字從錯題本畢業了！", times: "這個字你已經答對 {k} 次了。", half: "已經做完一半了！" },
    adult: { wrong: "之前錯過 {k} 次，今天{did}了。", mastered: "這個字升級成「熟練」了。", left: "這個字離開錯題本了。", times: "這個字已經答對 {k} 次了。", half: "已經做完一半了。" },
  };
  // 哪一件事，配哪幾種動作。hug（抱一個）只在以前錯過、沒有放棄的時候；five（擊掌）只在連對 5 題以上
  const ALL = Object.keys(MOODS);
  const ACT = {
    kid: {
      right: ALL, pool: ALL, given: ALL,
      name: ["clap", "jump", "thumb", "heart"],
      spell: ["clap", "seal", "jump", "thumb"], letters: ["seal", "wow", "clap", "flag"], nohint: ["flag", "wow", "jump"],
      first: ["thumb", "clap", "seal"], retry: ["hug", "heart", "clap"], back: ["thumb", "flag", "clap"], quick: ["wow", "thumb", "jump"], think: ["heart", "thumb", "clap"],
      last: ["horn", "hat", "dance"], fixed: ["hug", "jump", "flag"], again: ["hug", "jump", "flag"], gap: ["wow", "clap", "hat"], fresh: ["wow", "jump", "thumb"],
      mastered: ["hat", "horn", "flag"], left: ["hat", "flag", "clap"], streak3: ["pom", "flag", "dance"], streak5: ["five"], streak10: ["five"],
    },
    adult: { any: ["thumb", "clap", "seal"], streak3: ["flag"], streak5: ["five"], streak10: ["five"] },
  };
  // 動作旁邊飛出來的東西（.ch-fx）：和動作同一件事
  const FX = {
    jump: ["sparks", "rise"], clap: ["rings", "sparks"], dance: ["rise", "wave"], wow: ["rings", "sparks"], heart: ["hearts"], flag: ["sparks", "rainbow"], horn: ["sparks", "rise"],
    thumb: ["rings", "wave"], hat: ["sparks", "rainbow"], pom: ["sparks", "rise"], gift: ["sparks", "wave"], seal: ["rings"], hug: ["hearts"], five: ["sparks", "rings"],
  };
  const EFFECTS = ["sparks", "hearts", "rings", "rise", "rainbow", "wave"];
  const STICKERS = ["rocket", "dino", "cupcake", "star", "sun", "ball", "paw", "note", "plane", "trophy", "palette", "leaf", "basketball", "gamepad", "blocks"];
  const SEALS = { kid: ["讚", "棒", "好", "優", "妙"], adult: ["好", "讚", "優"] };
  const POSES = { robot: ["happy", "cheer", "wave"] };
  // 結果的等級：答對的比例。每一級有好幾種說法，說做到了什麼，不說人怎麼樣
  const TIERS = {
    kid: {
      perfect: [["全部答對！", "{total} 題，一題都沒錯！"], ["{total} 題全對！", "每一題都答對了！"], ["一題都沒錯！", "{total} 題全部答對！"]],
      great: [["幾乎全部答對！", "{total} 題答對 {right} 題！"], ["只差一點點！", "{total} 題答對 {right} 題！"], ["做得很好！", "只錯了一點點！"]],
      good: [["答對一大半！", "{total} 題答對 {right} 題！"], ["做得很好！", "答對的比答錯的多！"], ["很不錯喔！", "一大半都答對了！"]],
      ok: [["一題一題做完了！", "答對了 {right} 題，錯的多練幾次就會。"], ["{total} 題都做完了！", "答對了 {right} 題，再練一次會更熟。"], ["做完了！", "答對了 {right} 題，錯的會再回來複習。"]],
      keep: [["做到最後一題了！", "這些比較難，多練幾次就會熟。"], ["完成了，辛苦了！", "錯的地方，就是等一下要學的地方。"], ["一題一題做完了！", "下次再來，會越來越熟。"]],
    },
    adult: {
      perfect: [["全部答對！", "每一題都答對了。"], ["滿分！", "一題都沒錯。"]],
      great: [["表現很好！", "幾乎都答對了。"], ["很好的成績！", "只錯了一點點。"]],
      good: [["不錯！", "答對了大部分的題目。"], ["答得很好！", "大部分都答對了。"]],
      ok: [["完成了！", "答對了 {right} 題，再複習一下會更穩。"]],
      keep: [["完成了！", "多練幾次就會更熟。"]],
    },
  };
  const MEDAL = { perfect: "gold", great: "gold", good: "silver", ok: "bronze", keep: null };
  const MEDAL_NAME = { gold: "金牌", silver: "銀牌", bronze: "銅牌" };
  const CONFETTI = { perfect: 40, great: 28, good: 16, ok: 0, keep: 0 };
  const POSE = { perfect: "cheer", great: "cheer", good: "proud", ok: "hello", keep: "hello" };
  const PARTY = ["confetti", "fireworks", "balloons"]; // 結果頁的慶祝也換著來

  const tone = (st) => (st && st.role === "adult" ? "adult" : "kid");
  const fill = (text, vars) => String(text).replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] !== undefined ? String(vars[k]) : ""));
  // 3、5、10、15、20……
  const isMilestone = (n) => n === 3 || n === 5 || (n >= 10 && n % 5 === 0);
  // 連續答對：答對加一，答錯從 0 開始。回傳 { n, best, milestone }
  function streak(prev, correct, best = 0) {
    const n = correct ? (Number(prev) || 0) + 1 : 0;
    return { n, best: Math.max(Number(best) || 0, n), milestone: correct && isMilestone(n) };
  }
  const at = (list, rand) => list[Math.floor(rand() * list.length) % list.length];
  // 從清單挑一個，避開最近用過的（avoid：最近用過的）
  function pick(list, rand, avoid = []) {
    if (!list || !list.length) return "";
    const fresh = list.filter((x) => !avoid.includes(x));
    return at(fresh.length ? fresh : list, rand);
  }
  const remember = (arr, x, keep) => {
    if (x === "" || x === undefined || x === null) return;
    arr.push(x);
    while (arr.length > keep) arr.shift();
  };
  // 最近說過的話、做過的動作（整個 App 共用一份，換頁也不會馬上重複）
  const history = () => ({ texts: [], kinds: [], moods: [], styles: [], stickers: [], poses: [], seals: [], facts: [] });

  // ---------- 時間：想了一下、一看就認出來 ----------
  // 毫秒。聽的題目要先聽完，兩種都不算；想太久（兩分鐘以上）多半是離開了，也不算
  const QUICK = { zh2en: 3000, en2zh: 3000, en2def: 5000, def2en: 5000, cloze: 6000, spell: 7000, recall: 9000 };
  const THINK = { zh2en: 9000, en2zh: 9000, en2def: 14000, def2en: 14000, cloze: 16000, spell: 20000, recall: 24000, quiz: 12000 };
  const AWAY = 120000;
  const isQuick = (type, ms) => Boolean(QUICK[type]) && ms > 0 && ms <= QUICK[type];
  const isThink = (type, ms) => Boolean(THINK[type]) && ms >= THINK[type] && ms <= AWAY;
  const GAP = 5; // 隔幾天以上，說「隔了幾天還記得」
  const LONG = 7; // 幾個字母以上，說「幾個字母全部拼對」

  // 這一題真的發生了哪些事：{ id, list, w（權重：越特別的事越常說） }
  function situations(ctx, P, t) {
    const out = [];
    const add = (id, list, w) => {
      if (list && list.length) out.push({ id, list, w });
    };
    // only：只用遊戲自己的說法（例如翻翻牌的「配到了！」，「答對了」不太對）
    if (ctx.only && Array.isArray(ctx.pool) && ctx.pool.length) return [{ id: "pool", list: ctx.pool, w: 1 }];
    const f = ctx.facts || {};
    const pos = ctx.at || null;
    // 以前錯過、這次答對：最值得高興的事，一定說
    if (f.fixed) return [{ id: "fixed", list: P.fixed, w: 1 }];
    if (ctx.again) return [{ id: "again", list: P.again, w: 1 }]; // 整題（不是單字）：國小教室的「再考一次」
    if (Number(f.gap) >= GAP) add("gap", P.gap, 6);
    if (ctx.retry) add("retry", P.retry, 6);
    if (ctx.think && !ctx.retry) add("think", ctx.kind === "spell" ? P.think.filter((x) => !/選/.test(x)) : P.think, 4); // 拼字不是用選的
    if (ctx.nohint) add("nohint", P.nohint, 3);
    if (ctx.back) add("back", P.back, 4);
    if (ctx.kind === "spell") Number(ctx.letters) >= LONG ? add("letters", P.letters, 4) : add("spell", P.spell, 2);
    if (Array.isArray(ctx.pool)) add("pool", ctx.pool, 3);
    if (ctx.last === true || (pos && pos.n >= 2 && pos.i === pos.n - 1)) add("last", P.last, 4);
    if (f.firstSeen) add("fresh", P.fresh, 2);
    if (ctx.quick && !ctx.retry) add("quick", P.quick, 1);
    if (ctx.first) add("first", P.first, 1);
    add("right", P.right, 3);
    if (t === "kid" && ctx.name) add("name", P.name, 0.8);
    return out;
  }
  // 照權重挑一種；最近兩次說過的那一種權重減半（還是可能說，只是少一點）。一般的稱讚本來就常常說，不減
  function choose(options, rand, recentKinds) {
    const ws = options.map((o) => (o.id !== "right" && recentKinds.includes(o.id) ? o.w / 2 : o.w));
    let x = rand() * ws.reduce((a, b) => a + b, 0);
    for (let i = 0; i < options.length; i++) {
      x -= ws[i];
      if (x < 0) return options[i];
    }
    return options[options.length - 1];
  }

  // 答對時說什麼、怎麼出現：
  // { text, sub（真的紀錄，小字）, note（text 是指定的話時，連對的慶祝另外放）, level（1 一般、2 連對 3 題、3 連對 5 題以上）,
  //   streak, milestone, kind（挑了哪一種說法）, mood（說說的動作）, style（旁邊飛出來的東西）, art（mascot、robot、none）, pose（小機器人的動作）,
  //   sticker（gift：哪一張貼紙）, seal（seal：章上的字） }
  // ctx：{ streak（含這一題，連續答對幾題）, kind（"right" | "spell"）, letters（這個字幾個字母）, first（第一次作答就答對）, retry（試了不只一次才答對）,
  //        again（以前錯過的這一題，今天再考一次）, back（上一題答錯）, quick（真的答得很快）, think（真的想了一下）, nohint（有提示，沒打開）,
  //        at（{ i 第幾題（從 0 起）, n 一共幾題 }）, last（最後一題）, name（叫名字，只有小孩）,
  //        facts（{ fixed 上次答錯, wrong 以前錯過幾次, gap 隔了幾天, firstSeen 第一次答, times 一共答對幾次（含這次）, mastered 這次升級成熟練, left 這次離開錯題本 }）,
  //        art（"mascot" 預設、"robot"、"none"）, likes（喜歡的事的圖示，貼紙常常用這些）, tone, rand, recent（history()）,
  //        text（指定的話，例如聽寫的「每個字都寫對了！」，帶著資訊，不換掉）, pool（遊戲自己的稱讚）, only（只用 pool）,
  //        streaks（連對的說法換成遊戲自己的：{ streak3, streak5, streak10 }，例如「連續配對 {n} 次！」） }
  function praise(ctx = {}) {
    const t = ctx.tone === "adult" ? "adult" : "kid";
    const P = PHRASES[t];
    const rand = ctx.rand || Math.random;
    const recent = ctx.recent || history();
    const f = ctx.facts || {};
    const n = Number(ctx.streak) || 0;
    const milestone = isMilestone(n);
    const level = milestone ? (n >= 5 ? 3 : 2) : 1;
    const art = ctx.art === "robot" || ctx.art === "none" ? ctx.art : "mascot";
    const say = (list) => pick(list.map((x) => fill(x, { n, name: ctx.name || "", gap: f.gap, letters: ctx.letters })), rand, recent.texts);
    const S = { ...P, ...(ctx.streaks || {}) };
    const rung = n >= 10 ? "streak10" : n >= 5 ? "streak5" : "streak3";
    const cheer = milestone ? say(S[rung]) : "";
    let text = "",
      note = "",
      kind = "streak",
      lines = null; // 挑到的那一種說法
    if (ctx.text) {
      text = ctx.text;
      note = cheer;
      kind = "given";
    } else if (milestone) text = cheer;
    else ({ id: kind, list: lines } = choose(situations(ctx, P, t), rand, recent.kinds.slice(-2)));
    // 動作：先看是哪一件事，再從那幾個動作裡挑一個最近沒做過的
    let mood = "";
    if (art === "mascot") {
      const A = ACT[t];
      const key = milestone ? rung : f.mastered && A.mastered ? "mastered" : f.left && A.left && kind !== "fixed" ? "left" : kind;
      mood = pick(A[key] || A.any || A.right, rand, recent.moods.slice(-5));
    }
    // 沒有特別的事：說的話就是他正在做的動作（大人、小機器人只說一般的）
    if (!text) {
      const own = kind === "right" && t === "kid" && MOODS[mood];
      text = say(own && rand() < 0.62 ? own : lines);
    }
    // 真的紀錄：以前錯過不只一次、剛升級成熟練、離開錯題本，一定說；答對幾次（2 次以上）、做完一半，有的時候說（同一種不連著說）
    const F = FACTS[t];
    const pos = ctx.at || null;
    let sub = "",
      fact = "";
    if (f.fixed && Number(f.wrong) >= 2) {
      sub = fill(F.wrong, { k: f.wrong, did: ctx.kind === "spell" ? "拼對" : "答對" });
      fact = "wrong";
    } else if (f.mastered || f.left) {
      fact = f.mastered ? "mastered" : "left";
      sub = F[fact];
    } else {
      const facts = [];
      if (Number(f.times) >= 2 && kind !== "fresh") facts.push(["times", fill(F.times, { k: f.times })]);
      if (pos && pos.n >= 6 && pos.i + 1 === Math.ceil(pos.n / 2)) facts.push(["half", F.half]);
      const usable = facts.filter(([id]) => recent.facts[recent.facts.length - 1] !== id);
      if (usable.length && rand() < 0.6) [fact, sub] = at(usable, rand);
    }
    const style = pick(mood ? FX[mood] : EFFECTS, rand, recent.styles.slice(-1));
    const pose = art === "robot" ? (level >= 2 ? "cheer" : pick(POSES.robot, rand, recent.poses.slice(-1))) : "";
    const likes = (Array.isArray(ctx.likes) ? ctx.likes : []).filter((x) => STICKERS.includes(x));
    const sticker = mood === "gift" ? pick(likes.length && rand() < 0.6 ? likes : STICKERS, rand, recent.stickers.slice(-4)) : "";
    const seal = mood === "seal" ? pick(SEALS[t], rand, recent.seals.slice(-2)) : "";
    remember(recent.texts, text, 8);
    remember(recent.kinds, kind, 3);
    remember(recent.moods, mood, 6);
    remember(recent.styles, style, 3);
    remember(recent.stickers, sticker, 5);
    remember(recent.seals, seal, 3);
    remember(recent.poses, pose, 2);
    remember(recent.facts, fact, 2);
    return { text, sub, note, level, streak: n, milestone, kind, mood, style, art, pose, sticker, seal };
  }

  // ---------- 做完以後：值得高興的事 ----------
  // items：這一次的每一題 { word, ok, kind（"spell"）, letters, think, facts（同上） }；
  // run：{ best 最多連對幾題, part：true 是 items 只有一部分的題目（小遊戲只記學過的字），不說「全部」「錯了幾題」}
  // 回傳最多 max 件，最值得高興的在前面：{ id, word, text（給孩子看）, tell（大人可以跟孩子說）, ask（大人可以問孩子） }
  // 只挑真的發生的：同一個字只說一件；一件都沒有（例如全錯）就說他做完了幾題
  function highlights(items, run = {}, max = 3) {
    const list = (Array.isArray(items) ? items : []).filter((x) => x && x.word !== undefined);
    const good = list.filter((x) => x.ok);
    const out = [];
    const used = new Set();
    const add = (id, x, text, tell, ask) => {
      if (x && used.has(x.word)) return;
      if (x) used.add(x.word);
      out.push({ id, word: x ? x.word : "", text, tell, ask });
    };
    const F = (x) => x.facts || {};
    const did = (x) => (x.kind === "spell" ? "拼對" : "答對");
    const how = (x) => `你是怎麼把 ${x.word} 記起來的？`;
    for (const x of good.filter((y) => F(y).fixed).sort((a, b) => (F(b).wrong || 0) - (F(a).wrong || 0)).slice(0, 2)) {
      const k = Number(F(x).wrong) || 1;
      add("fixed", x, k >= 2 ? `之前錯過 ${k} 次，今天${did(x)}了` : `上次錯了，今天${did(x)}了`, k >= 2 ? `${x.word} 之前錯過 ${k} 次，今天${did(x)}了` : `${x.word} 上次錯了，今天${did(x)}了`, how(x));
    }
    for (const x of good.filter((y) => F(y).mastered).slice(0, 2)) add("mastered", x, "升級成「熟練」了", `${x.word} 升級成「熟練」了`, how(x));
    for (const x of good.filter((y) => F(y).left).sort((a, b) => (F(b).wrong || 0) - (F(a).wrong || 0)).slice(0, out.length ? 1 : 2)) {
      const k = Number(F(x).wrong) || 1;
      add("left", x, k >= 2 ? `錯過 ${k} 次，從錯題本畢業了` : "從錯題本畢業了", k >= 2 ? `${x.word} 之前錯過 ${k} 次，今天從錯題本畢業了` : `${x.word} 從錯題本畢業了`, how(x));
    }
    const far = good.filter((y) => Number(F(y).gap) >= GAP).sort((a, b) => F(b).gap - F(a).gap)[0];
    if (far) add("gap", far, `隔了 ${F(far).gap} 天，還記得`, `隔了 ${F(far).gap} 天，還記得 ${far.word}`, how(far));
    const long = good.filter((y) => y.kind === "spell" && Number(y.letters) >= LONG).sort((a, b) => b.letters - a.letters)[0];
    if (long) add("letters", long, `${long.letters} 個字母，全部拼對`, `${long.word} 有 ${long.letters} 個字母，全部拼對`, `${long.word} 那麼長，你是怎麼拼出來的？`);
    const slow = good.find((y) => y.think);
    if (slow) add("think", slow, "慢慢想，想出來了", `${slow.word} 沒有急著回答，想了一下才答對`, `想 ${slow.word} 的時候，你在想什麼？`);
    if (!run.part && list.length >= 3 && good.length === list.length) add("perfect", null, `${list.length} 題全部答對`, `${list.length} 題全部答對`, "哪一題想最久？最後是怎麼想到的？");
    else if (Number(run.best) >= 5) add("streak", null, `連續答對 ${run.best} 題`, `連續答對 ${run.best} 題`, "哪一題想最久？最後是怎麼想到的？");
    if (!run.part && (!out.length || (out.length < 2 && list.length - good.length >= 3))) {
      const miss = list.length - good.length;
      if (list.length) add("finish", null, miss >= 2 ? `錯了 ${miss} 題，還是一路做到最後` : `${list.length} 題都做完了`, miss >= 2 ? `錯了 ${miss} 題，還是一路做到最後` : `${list.length} 題都做完了`, "哪一個字最難記？我們一起想一個記住它的方法");
    }
    return out.slice(0, max);
  }
  // 結果的等級：{ id, medal, medalName, title, line, pose, confetti, party, right, total }
  function tier(right, total, t = "kid", rand = Math.random) {
    const r = Math.max(0, Number(right) || 0);
    const all = Math.max(0, Number(total) || 0);
    const rate = all ? r / all : 0;
    const id = all && r >= all ? "perfect" : rate >= 0.8 ? "great" : rate >= 0.6 ? "good" : rate >= 0.4 ? "ok" : "keep";
    const [title, line] = at(TIERS[t === "adult" ? "adult" : "kid"][id], rand);
    const medal = MEDAL[id];
    return {
      id,
      medal,
      medalName: medal ? MEDAL_NAME[medal] : "",
      title: fill(title, { right: r, total: all }),
      line: fill(line, { right: r, total: all }),
      pose: POSE[id],
      confetti: CONFETTI[id],
      party: at(PARTY, rand),
      right: r,
      total: all,
    };
  }
  // 翻翻牌：步數越少越好。一步都沒翻錯（步數 = 對數）是全對；多翻 3 步以內金牌、兩倍以內銀牌，其他銅牌
  const MOVES = {
    kid: {
      perfect: ["一步都沒翻錯！", "每一對都一次就配到！"],
      great: ["翻得很準！", "只多翻了幾次就全部配好了。"],
      good: ["全部配好了！", "多玩幾次，步數會越來越少。"],
      ok: ["全部配好了！", "多玩幾次，步數會越來越少。"],
    },
    adult: {
      perfect: ["一步都沒翻錯！", "每一對都一次就配到。"],
      great: ["翻得很準！", "只多翻了幾次。"],
      good: ["全部配好了！", "再玩一次，步數會更少。"],
      ok: ["全部配好了！", "再玩一次，步數會更少。"],
    },
  };
  function tierMoves(moves, pairs, t = "kid", rand = Math.random) {
    const m = Number(moves) || 0,
      p = Number(pairs) || 0;
    const id = m <= p ? "perfect" : m <= p + 3 ? "great" : m <= p * 2 ? "good" : "ok";
    const [title, line] = MOVES[t === "adult" ? "adult" : "kid"][id];
    const medal = MEDAL[id];
    return {
      id,
      medal,
      medalName: medal ? MEDAL_NAME[medal] : "",
      title,
      line,
      pose: POSE[id],
      confetti: id === "ok" ? 0 : CONFETTI[id],
      party: at(PARTY, rand),
      right: p,
      total: p,
    };
  }
  // 沒有總題數的遊戲（闖關挑戰）：照答對幾題給獎牌。marks：銅牌、銀牌、金牌各要答對幾題
  function steps(n, marks = [6, 12, 20], rand = Math.random) {
    const v = Math.max(0, Math.floor(Number(n) || 0));
    const id = v >= marks[2] ? "great" : v >= marks[1] ? "good" : v >= marks[0] ? "ok" : "keep";
    const medal = MEDAL[id];
    return { id, medal, medalName: medal ? MEDAL_NAME[medal] : "", pose: POSE[id], confetti: CONFETTI[id], party: at(PARTY, rand), right: v, total: null, marks: marks.slice() };
  }
  // 全家對戰的名次：分數一樣名次一樣；第一名金牌、第二名銀牌、第三名銅牌
  function ranks(scores) {
    const sorted = Array.from(new Set(scores)).sort((a, b) => b - a);
    return scores.map((s) => {
      const place = sorted.indexOf(s) + 1;
      const medal = place === 1 ? "gold" : place === 2 ? "silver" : place === 3 ? "bronze" : null;
      return { place, medal, medalName: medal ? MEDAL_NAME[medal] : "" };
    });
  }

  L.Cheer = { PHRASES, FACTS, MOODS, ACT, FX, EFFECTS, STICKERS, SEALS, POSES, TIERS, PARTY, MEDAL_NAME, GAP, LONG, tone, isMilestone, isQuick, isThink, streak, history, praise, highlights, tier, tierMoves, steps, ranks };
})(typeof window !== "undefined" ? window : globalThis);
