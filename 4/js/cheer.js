(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 鼓勵（2026-11-27）：答對了、表現好的時候多給一點，而且每次不一樣（畫面在 app.js 的 cheerHTML、party 等）。
  // 不一樣的地方：
  // - 說的話照這一題真的發生的事挑：一般的稱讚、叫名字、拼字、第一次就答對、想一想才答對、上一題錯這題扳回來、
  //   一看就認出來（真的答得很快）、上次錯的字這次答對、第一次答這個字就答對、最後一題、連對 3／5／10 題。
  // - 真的紀錄（小字）：這個字升級成「熟練」了、這個字已經答對幾次了、做完一半了。
  // - 誰出來：說說（不同動作）、小機器人、貼紙（有選喜歡的事，常常貼那些圖）、印章（讚、棒、優……）。
  // - 動畫：星星噴出來、愛心飄上去、一圈一圈的煙火、泡泡、彩虹、字一個一個跳。結果頁的慶祝：彩帶、煙火、氣球。
  // - 最近說過的話、用過的樣子不會馬上再出現。
  // 稱讚只說真的發生的事：
  // - 連續答對的題數是真的數的（答錯就從 0 開始）；3、5、10、15……題的時候特別慶祝。
  // - 每一種說法只在那件事真的發生時用：「一次就答對」要真的第一次作答就答對；「上一題錯了」要上一題真的答錯；
  //   「一看就認出來」要真的答得很快（量出來的時間）；「上次錯的字」「第一次答這個字」「答對幾次了」「升級成熟練」照複習紀錄。
  // - 「全部答對」只在每一題都答對時說；獎牌照答對的比例給。
  // 小孩和大人說法不一樣：大人（role: "adult"）的話短一點、不叫名字、不貼貼紙。
  const PHRASES = {
    kid: {
      right: [
        "答對了！", "好厲害！", "完全正確！", "沒錯，就是這個！", "答得好！", "你記得好清楚！", "太棒了！", "一點都沒錯！",
        "真聰明！", "漂亮！", "就是這個答案！", "好樣的！", "讚喔！", "厲害喔！", "正確答案！", "給你拍拍手！",
        "超棒的！", "答對啦！", "被你答對了！", "這題難不倒你！",
      ],
      name: ["{name}，答對了！", "{name}好厲害！", "{name}，就是這個！", "{name}真聰明！", "給{name}拍拍手！", "{name}答得真好！"],
      spell: ["拼對了！每個字母都對！", "一個字母都沒錯！", "拼得好漂亮！", "拼字高手！", "字母一個都不差！"],
      first: ["一次就答對！", "第一次就答對，好厲害！", "一試就中！"],
      retry: ["想一想就答對了！", "再試一次就答對了！", "沒有放棄，答對了！", "換個想法就對了！"],
      back: ["剛剛錯了一題，這題馬上答對！", "沒被上一題影響，這題答對了！", "馬上就扳回來了！", "錯了也不怕，這題答對了！"],
      quick: ["一看就認出來了！", "馬上就想到了！", "好快就答對了！"],
      last: ["最後一題，答對了！", "漂亮收尾！", "最後一題拿下！"],
      fixed: ["上次錯的字，這次答對了！", "這個字上次答錯，這次記住了！", "上次的錯，這次改過來了！"],
      fresh: ["第一次答這個字就答對了！", "第一次考這個字就答對！"],
      streak3: ["連續答對 {n} 題！", "{n} 題連對！", "連對 {n} 題，好順！"],
      streak5: ["連續答對 {n} 題，手感超好！", "{n} 題連對，好強！", "連對 {n} 題，停不下來了！"],
      streak10: ["連續答對 {n} 題！你是高手！", "{n} 題連對，太神了！", "連對 {n} 題，沒有一題難倒你！"],
    },
    adult: {
      right: ["答對了！", "正確！", "很好！", "沒錯！", "記得很清楚！", "漂亮！", "就是這個！", "答得好！"],
      name: [],
      spell: ["拼對了！", "拼字完全正確！", "一個字母都沒錯。"],
      first: ["一次就答對！", "第一次就答對。"],
      retry: ["再想一次就答對了。", "第二次就答對了。"],
      back: ["剛剛錯了一題，這題就答對了。", "馬上扳回來了。"],
      quick: ["一看就認出來了。", "很快就答對了。"],
      last: ["最後一題，答對了。", "漂亮收尾。"],
      fixed: ["上次錯的字，這次答對了。", "這個字上次答錯，這次記住了。"],
      fresh: ["第一次答這個字就答對了。"],
      streak3: ["連續答對 {n} 題！", "{n} 題連對。"],
      streak5: ["連續答對 {n} 題，狀態很好！", "{n} 題連對，很穩。"],
      streak10: ["連續答對 {n} 題，厲害！", "{n} 題連對，非常穩。"],
    },
  };
  // 真的紀錄（小字），照複習紀錄和題號
  const FACTS = {
    kid: { mastered: "這個字升級成「熟練」了！", times: "這個字你已經答對 {k} 次了。", half: "已經做完一半了，加油！" },
    adult: { mastered: "這個字升級成「熟練」了。", times: "這個字已經答對 {k} 次了。", half: "已經做完一半了。" },
  };
  // 畫面上的樣子
  const EFFECTS = ["sparks", "hearts", "rings", "rise", "rainbow", "wave"]; // 動畫
  const PICS = ["sticker", "seal"]; // 換說說以外的圖出來：貼紙、印章（只在說說出來的地方）
  const BIG = ["sparks", "rings", "rainbow", "rise"]; // 連對 3 題起用比較熱鬧的
  const STICKERS = ["rocket", "dino", "cupcake", "star", "sun", "ball", "paw", "note", "plane", "trophy", "palette", "leaf", "basketball", "gamepad", "blocks"];
  const SEALS = { kid: ["讚", "棒", "好", "優", "妙", "強"], adult: ["好", "讚", "優"] };
  const POSES = { mascot: ["cheer", "proud", "hello"], robot: ["happy", "cheer", "wave"] };
  // 結果的等級：答對的比例。每一級有好幾種說法
  const TIERS = {
    kid: {
      perfect: [["全部答對！", "每一題都答對了，太厲害了！"], ["滿分！一題都沒錯！", "每一題都答對了！"], ["完美過關！", "一題都沒有答錯！"]],
      great: [["表現超棒！", "幾乎每一題都答對了！"], ["好厲害的成績！", "只錯了一點點！"], ["只差一點點！", "大部分的題目都答對了！"]],
      good: [["表現很好！", "答對的比答錯的多，繼續加油！"], ["很不錯喔！", "一大半都答對了！"], ["答得很好！", "答對的比答錯的多！"]],
      ok: [["做得不錯！", "答對了 {right} 題，多練幾次會更好。"], ["有答對好幾題！", "答對了 {right} 題，再練一次會更熟。"], ["繼續加油！", "答對了 {right} 題，錯的字會再回來複習。"]],
      keep: [["練習完成！", "每練一次都會更熟，下次再來！"], ["完成了，辛苦了！", "多練幾次就會記住。"], ["有練習就會進步！", "下次再來，會越來越熟。"]],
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
  // 最近說過的話、用過的樣子（整個 App 共用一份，換頁也不會馬上重複）
  const history = () => ({ texts: [], kinds: [], styles: [], stickers: [], poses: [], seals: [], facts: [] });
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
    if (f.fixed) add("fixed", P.fixed, 4);
    if (ctx.retry) add("retry", P.retry, 4);
    if (ctx.back) add("back", P.back, 3);
    if (ctx.kind === "spell") add("spell", P.spell, 3);
    if (Array.isArray(ctx.pool)) add("pool", ctx.pool, 3);
    if (ctx.last === true || (pos && pos.n >= 2 && pos.i === pos.n - 1)) add("last", P.last, 3);
    if (f.firstSeen) add("fresh", P.fresh, 2);
    if (ctx.quick && !ctx.retry) add("quick", P.quick, 2);
    if (ctx.first) add("first", P.first, 2);
    add("right", P.right, 2);
    if (t === "kid" && ctx.name) add("name", P.name, 1);
    return out;
  }
  // 照權重挑一種；最近兩次說過的那一種權重減半（還是可能說，只是少一點）
  function choose(options, rand, recentKinds) {
    const ws = options.map((o) => (recentKinds.includes(o.id) ? o.w / 2 : o.w));
    let x = rand() * ws.reduce((a, b) => a + b, 0);
    for (let i = 0; i < options.length; i++) {
      x -= ws[i];
      if (x < 0) return options[i];
    }
    return options[options.length - 1];
  }

  // 答對時說什麼、怎麼出現：
  // { text, sub（真的紀錄，小字）, note（text 是指定的話時，連對的慶祝另外放）, level（1 一般、2 連對 3 題、3 連對 5 題以上）,
  //   streak, milestone, kind（挑了哪一種說法）, style（動畫）, art（mascot、robot、sticker、seal、none）, pose, sticker, seal }
  // ctx：{ streak（含這一題，連續答對幾題）, kind（"right" | "spell"）, first（第一次作答就答對）, retry（試了不只一次才答對）,
  //        back（上一題答錯）, quick（真的答得很快）, at（{ i 第幾題（從 0 起）, n 一共幾題 }）, last（最後一題）, name（叫名字，只有小孩）,
  //        facts（{ fixed 上次答錯, firstSeen 第一次答, times 一共答對幾次（含這次）, mastered 這次升級成熟練 }）,
  //        art（"mascot" 預設、"robot"、"none"）, likes（喜歡的事的圖示，貼紙常常用這些）, tone, rand, recent（history()）,
  //        text（指定的話，例如聽寫的「每個字都寫對了！」，帶著資訊，不換掉）, pool（遊戲自己的稱讚）, only（只用 pool）,
  //        streaks（連對的說法換成遊戲自己的：{ streak3, streak5, streak10 }，例如「連續配對 {n} 次！」） }
  function praise(ctx = {}) {
    const t = ctx.tone === "adult" ? "adult" : "kid";
    const P = PHRASES[t];
    const rand = ctx.rand || Math.random;
    const recent = ctx.recent || history();
    const n = Number(ctx.streak) || 0;
    const milestone = isMilestone(n);
    const level = milestone ? (n >= 5 ? 3 : 2) : 1;
    const say = (list) => pick(list.map((x) => fill(x, { n, name: ctx.name || "" })), rand, recent.texts);
    const S = { ...P, ...(ctx.streaks || {}) };
    const cheer = milestone ? say(n >= 10 ? S.streak10 : n >= 5 ? S.streak5 : S.streak3) : "";
    let text,
      note = "",
      kind = "streak";
    if (ctx.text) {
      text = ctx.text;
      note = cheer;
      kind = "given";
    } else if (milestone) text = cheer;
    else {
      const c = choose(situations(ctx, P, t), rand, recent.kinds.slice(-2));
      kind = c.id;
      text = say(c.list);
    }
    // 真的紀錄：剛升級成熟練一定說；答對幾次（2 次以上）、做完一半，有的時候說（同一種不連著說）
    const f = ctx.facts || {};
    const F = FACTS[t];
    const pos = ctx.at || null;
    let sub = "",
      fact = "";
    if (f.mastered) {
      sub = F.mastered;
      fact = "mastered";
    } else {
      const facts = [];
      if (Number(f.times) >= 2 && kind !== "fresh") facts.push(["times", fill(F.times, { k: f.times })]);
      if (pos && pos.n >= 6 && pos.i + 1 === Math.ceil(pos.n / 2)) facts.push(["half", F.half]);
      const usable = facts.filter(([id]) => recent.facts[recent.facts.length - 1] !== id);
      if (usable.length && rand() < 0.6) [fact, sub] = at(usable, rand);
    }
    // 樣子：連對 3 題起用熱鬧的動畫、角色歡呼；不然輪流換動畫和出來的圖（大人不貼貼紙）
    const base = ctx.art === "robot" || ctx.art === "none" ? ctx.art : "mascot";
    const styles = level >= 2 ? BIG : base === "mascot" ? EFFECTS.concat(t === "adult" ? ["seal"] : PICS) : EFFECTS;
    const style = pick(styles, rand, recent.styles.slice(-3));
    const art = style === "sticker" || style === "seal" ? style : base;
    const pose = base === "none" ? "" : level >= 2 ? "cheer" : pick(POSES[base], rand, recent.poses.slice(-1));
    const likes = (Array.isArray(ctx.likes) ? ctx.likes : []).filter((x) => STICKERS.includes(x));
    const sticker = art === "sticker" ? pick(likes.length && rand() < 0.6 ? likes : STICKERS, rand, recent.stickers.slice(-4)) : "";
    const seal = art === "seal" ? pick(SEALS[t], rand, recent.seals.slice(-2)) : "";
    remember(recent.texts, text, 8);
    remember(recent.kinds, kind, 3);
    remember(recent.styles, style, 4);
    remember(recent.stickers, sticker, 5);
    remember(recent.seals, seal, 3);
    remember(recent.poses, pose, 2);
    remember(recent.facts, fact, 2);
    return { text, sub, note, level, streak: n, milestone, kind, style, art, pose, sticker, seal };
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
      title,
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
      perfect: ["一步都沒翻錯！", "每一對都一次就配到，記性超好！"],
      great: ["記性超好！", "只多翻了幾次就全部配好了。"],
      good: ["全部配好了！", "多玩幾次，步數會越來越少。"],
      ok: ["全部配好了！", "多玩幾次，步數會越來越少。"],
    },
    adult: {
      perfect: ["一步都沒翻錯！", "每一對都一次就配到。"],
      great: ["記性很好！", "只多翻了幾次。"],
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

  L.Cheer = { PHRASES, FACTS, EFFECTS, PICS, BIG, STICKERS, SEALS, POSES, TIERS, PARTY, MEDAL_NAME, tone, isMilestone, streak, history, praise, tier, tierMoves, steps, ranks };
})(typeof window !== "undefined" ? window : globalThis);
