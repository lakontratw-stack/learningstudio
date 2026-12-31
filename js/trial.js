(function (g) {
  "use strict";
  // 試用（2026-12-22）：第一次打開時，可以先用示範內容把每個功能玩過一遍，再決定要不要設定。
  // 要在其他程式之前載入：試用中，App 讀寫的 localStorage 全部改放在這個分頁的 sessionStorage（名字前面加 trial:），
  // IndexedDB 也換一個名字。所以試用時做的任何事都碰不到真正的紀錄；按「結束試用」或關掉 App 就消失。
  // 示範內容在 js/trial-data.js（只有教材）；三位示範的人和他們的紀錄，是開始試用時照當天的日期現做的。
  const L = (g.LS = g.LS || {});
  const FLAG = "learning-studio-trial";
  const LOCAL = "trial:";
  const SESSION = "trial-tab:";
  const PICS_DB = "learning-studio-pics";
  const KID = "student-trial-kid";
  const ADULT = "student-trial-adult";
  const TOT = "student-trial-tot"; // 還不識字的小小孩：大圖版
  let ss = null,
    ls = null;
  try {
    ss = g.sessionStorage || null;
    ls = g.localStorage || null;
  } catch (_) {
    ss = null;
  }
  const P = g.Storage && g.Storage.prototype;
  const raw = P && { get: P.getItem, set: P.setItem, del: P.removeItem };
  let on = false;
  try {
    on = Boolean(ss && ls && raw && raw.get.call(ss, FLAG) === "1");
  } catch (_) {
    on = false;
  }
  if (on) {
    const name = (store, k) => (store === ls ? LOCAL : SESSION) + k;
    P.getItem = function (k) {
      return raw.get.call(ss, name(this, k));
    };
    P.setItem = function (k, v) {
      raw.set.call(ss, name(this, k), v);
    };
    P.removeItem = function (k) {
      raw.del.call(ss, name(this, k));
    };
    const I = g.IDBFactory && g.IDBFactory.prototype;
    if (I) {
      const open = I.open,
        drop = I.deleteDatabase;
      I.open = function (n, ...rest) {
        return open.call(this, "trial-" + n, ...rest);
      };
      I.deleteDatabase = function (n) {
        return drop.call(this, "trial-" + n);
      };
    }
  }
  function wipe() {
    const keys = [];
    for (let i = 0; i < ss.length; i++) keys.push(ss.key(i));
    for (const k of keys) if (k === FLAG || k.startsWith(LOCAL) || k.startsWith(SESSION)) raw.del.call(ss, k);
    try {
      for (const n of [PICS_DB, "learning-studio-field"]) g.indexedDB.deleteDatabase(on ? n : "trial-" + n); // 看圖猜字的圖、觀察本的照片
    } catch (_) {
      // 沒有 IndexedDB 就沒有東西要刪
    }
  }
  function reload(hash) {
    g.history.replaceState(null, "", hash);
    g.location.reload();
  }
  function start() {
    if (on) return;
    if (!ss || !ls || !raw) throw Error("這個瀏覽器不能暫存資料（可能開了無痕模式），沒辦法試用。");
    wipe();
    try {
      raw.set.call(ss, FLAG, "1");
    } catch (_) {
      throw Error("這個瀏覽器不能暫存資料（可能開了無痕模式），沒辦法試用。");
    }
    reload("#try");
  }
  function stop() {
    if (!on) return;
    wipe();
    reload("#home");
  }

  // ---------- 示範的人和紀錄 ----------
  const dayKey = (d) => L.Profiles.dayKey(d);
  function ago(now, n, h = 19) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, h, 0, 0);
    return d > now ? new Date(now) : d;
  }
  function dailyDay(s, sid, at) {
    const D = L.Daily;
    const day = D.start(s, sid, at);
    for (const w of D.dayView(s, sid, day).sets[0].words) D.saveSentence(s, sid, day, w.k, w.entry.example, at);
    D.finishSet(s, sid, day, at);
    L.Stamps.award(s, sid, "daily", at);
    L.Profiles.markActive(s, sid, at);
  }
  function build(now = new Date()) {
    const T = JSON.parse(JSON.stringify(L.TrialData));
    const s = L.Storage.defaultState();
    const born = ago(now, 8).toISOString();
    s.students.push({ id: KID, name: "示範小朋友", createdAt: ago(now, 40).toISOString(), currentCourse: null }, { id: ADULT, name: "示範大人", createdAt: born, currentCourse: null, role: "adult" }, { id: TOT, name: "小小孩", createdAt: born, currentCourse: null });
    s.currentStudent = KID;
    for (const c of T.courses) s.courses.push({ ...c, createdAt: born });
    for (const x of T.sets) {
      const made = L.Vocab.addSet(s, x.document);
      made.id = x.id;
      made.createdAt = born;
    }
    // 每日新字：小朋友用 Food 和點心，大人用內建的 AI 和 Business
    L.Daily.materialize(s); // 內建的領域先放進來，才能再加示範的兩個
    L.Daily.setup(s, ADULT, { level: "adult", domains: ["ai", "business"] }, new Date(born));
    s.daily.domains.push(...T.domains.map((d) => ({ ...d, createdAt: born })));
    L.Daily.setup(s, KID, { level: "kid", domains: T.domains.map((d) => d.id) }, new Date(born));
    for (const n of [4, 3, 1]) dailyDay(s, KID, ago(now, n));
    for (const n of [3, 1]) dailyDay(s, ADULT, ago(now, n));
    // 紙夥伴：八天前選的，學一點、多摺幾摺（後面每學一樣，照那一天記下來）
    L.Pal.choose(s, KID, { k: "fox", c: 0, n: "小橘" }, new Date(born));
    s.grow[KID].pal.b = 0;
    L.Pal.choose(s, TOT, { k: "elephant", c: 3 }, new Date(born));
    // 單字本：練過幾個字，有對有錯
    T.sets[0].document.words.slice(0, 7).forEach((w, i) => L.Vocab.record(s, KID, L.Vocab.key(w.word), i !== 2 && i !== 5, ago(now, 3)));
    L.Stamps.award(s, KID, "vocab", ago(now, 3));
    // 課程：第一門課讀完第一個概念，第二門課還沒開始（可以自己選學習方式）
    const [sky] = T.courses;
    L.CourseEngine.start(s, sky.id, sky.document.course.learning_mode);
    L.CourseEngine.complete(s, sky.id, { result: "PASS", mastery: 90 });
    L.CourseEngine.navigate(s, sky.id, sky.document.chunks[1].id);
    L.Stamps.award(s, KID, "course", ago(now, 1));
    // 我念念看：兩個沒聽清楚的字
    const heard = (word, status) => ({ words: [{ text: word, say: word, status }], stars: status === "ok" ? 3 : 1 });
    for (const w of ["recipe", "dessert"]) L.SpeakLog.record(s, KID, heard(w, "miss"), [w], ago(now, 1));
    for (const w of ["apple", "bread", "milk"]) L.SpeakLog.record(s, KID, heard(w, "ok"), [w], ago(now, 1));
    // 段考複習：兩次
    const plus = (n) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
    const exams = [
      { id: "exam-trial-science", title: "自然段考（示範）", date: plus(6), courses: [T.courses[0].id], sets: [T.sets[1].id] },
      { id: "exam-trial-social", title: "社會段考（示範）", date: plus(20), courses: [T.courses[1].id], sets: [T.sets[0].id] },
    ];
    for (const { id, ...x } of exams) L.Exam.create(s, KID, x, new Date(born)).id = id;
    // 小遊戲、動腦、數學小挑戰：家長週報看得到
    L.Games.finish(s, KID, "riddle", 12, "riddle", ago(now, 1));
    L.Games.finish(s, KID, "memory", 14, "memory-word", ago(now, 1));
    L.Brain.finish(s, KID, "sequence", 1, 3, 95, ago(now, 1));
    L.Brain.finish(s, KID, "sudoku", 1, 2, 120, ago(now, 1));
    // 前幾週也做過：家長看得到同一個單元從不熟到熟（js/growth.js）
    for (const [id, right, n] of [["multiplication", 2, 38], ["clock", 3, 31], ["g3-area", 3, 30], ["multiplication", 4, 24], ["g3-area", 5, 23], ["clock", 4, 17], ["g3-divide", 2, 16], ["g3-divide", 3, 9]]) {
      L.MathLab.record(s, KID, id, right, 5, ago(now, n));
      L.Profiles.markActive(s, KID, ago(now, n));
      if (n < 26) L.Pal.note(s, KID, { w: 5 - right || 1, r: n < 10 ? 2 : 1, s: 1 }, ago(now, n));
    }
    L.MathLab.record(s, KID, "multiplication", 5, 5, ago(now, 4));
    L.MathLab.record(s, KID, "clock", 4, 5, ago(now, 3));
    L.MathLab.record(s, KID, "g3-divide", 4, 5, ago(now, 2));
    L.MathLab.record(s, KID, "g5-volume", 5, 5, ago(now, 1));
    // 國小教室和寫字：讀過四個單元，寫過一組字
    L.Units.setGrade(s, KID, 3);
    L.Units.finish(s, KID, "n3-plant", { right: 2, total: 4, wrong: [0, 1] }, ago(now, 24));
    L.Units.finish(s, KID, "s3-class", { right: 4, total: 4 }, ago(now, 4));
    L.Units.finish(s, KID, "s3-role", { right: 4, total: 4 }, ago(now, 3));
    L.Units.finish(s, KID, "n3-animal", { right: 3, total: 4, wrong: [2] }, ago(now, 2));
    L.Units.finish(s, KID, "n3-plant", { right: 3, total: 4, wrong: [1], say: "根會抓住泥土，也會吸水。莖把水送到葉子。" }, ago(now, 1));
    L.Stamps.award(s, KID, "unit", ago(now, 1));
    L.Write.setGrade(s, KID, 3);
    L.WriteSets.sets.find((x) => x.grade === 3).items.slice(0, 5).forEach((x, i) => L.Write.record(s, KID, x.c, i === 3 ? 6 : 0, 9, ago(now, 1)));
    L.Stamps.award(s, KID, "write", ago(now, 1));
    // 立體故事書：讀過一本的一個結局；出門任務：交回來一個
    L.Stories.finish(s, KID, "g3-cloud", 0, ago(now, 1));
    L.Stories.grade(s, KID, "g3-cloud", 3);
    L.Stamps.award(s, KID, "story", ago(now, 1));
    L.Field.add(s, KID, "shadow", "中午的影子最短，只有我的一半。", false, ago(now, 3, 12));
    L.Stamps.award(s, KID, "field", ago(now, 3));
    // 音樂教室：鋼琴會一首、另一首會第一句；空靈鼓會了半首
    L.Music.learn(s, KID, { id: "bell", got: [0, 1, 2, 3], total: 4, whole: true, pct: 88 }, ago(now, 3));
    L.Music.learn(s, KID, { id: "rain", inst: "drum", got: [0, 1], total: 4 }, ago(now, 2));
    L.Music.learn(s, KID, { id: "star", got: [0], total: 3 }, ago(now, 1));
    for (const [n, sec] of [[3, 640], [2, 380], [1, 510]]) L.Music.time(s, KID, sec, ago(now, n));
    // 大圖版：聽懂了十二個英文字，一個一個搬進他的小鎮
    L.Tots.setOn(s, TOT, true);
    const words = L.Tots.words().filter((w) => ["animals", "fruit"].includes(w.set)).slice(0, 12);
    L.Tots.heard(s, TOT, words.map((w) => ({ id: w.id, ok: true })), ago(now, 2));
    L.Tots.finish(s, TOT, "hear/animals", { right: 6, total: 6, sec: 90 }, ago(now, 2));
    L.Profiles.markActive(s, TOT, ago(now, 2));
    L.Stamps.award(s, TOT, "hear", ago(now, 2));
    L.Stamps.backfill(s, TOT, now);
    // 紙夥伴：現在幾摺；上次看他的時候還小一點，打開就長大給他看
    L.Pal.note(s, KID, { w: 3, r: 2, s: 2 }, ago(now, 3));
    L.Pal.note(s, KID, { w: 1, r: 1, s: 1, f: 2 }, ago(now, 1));
    for (const id of [KID, TOT]) {
      L.Pal.touch(s, id, ago(now, 1));
      const step = L.Pal.look(s, id, now).step;
      if (step > 1) L.Pal.seen(s, id, step - 1);
    }
    // 集章本：集滿 20 個章換獎勵
    L.Stamps.backfill(s, KID, now);
    L.Stamps.backfill(s, ADULT, now);
    L.Stamps.setGoal(s, KID, 20, "去吃冰淇淋").got = L.Stamps.total(s, KID);
    return s;
  }
  // App 開始時：試用的資料還沒做好就現做一份
  function prepare(keys) {
    if (!on || g.localStorage.getItem(L.Storage.KEY) !== null) return;
    L.Storage.save(build());
    const now = new Date().toISOString();
    g.localStorage.setItem(keys.onboard, now);
    g.localStorage.setItem(keys.backup, now);
    g.localStorage.setItem(keys.intro, "1");
  }

  // ---------- 試用清單：每個功能兩個示範 ----------
  // sample：清單上可以當場動手的小樣本（js/trial-play.js）；go：網址；set：從這本單字本開始練習；who：先換成哪一位
  const LIST = [
    {
      title: "學新的東西",
      items: [
        { sample: "course", name: "課程", line: "一次讀懂一個概念，再用自己的話說。", demos: [{ t: "神秘的天空", d: "已經讀完第一個概念，接著讀", go: "learn/course-trial-sky" }, { t: "土地的利用與變遷", d: "還沒開始，先選學習方式", go: "learn/course-trial-land" }] },
        { sample: "film", name: "電影課", line: "用動畫看懂一門課，遇到問題會停下來等你。", demos: [{ t: "神秘的天空", d: "太陽、行星和北極星", go: "film/sky" }, { t: "土地的利用與變遷", d: "臺灣的地形和開墾", go: "film/land" }] },
        { sample: "story", name: "立體故事書", line: "打開來，紙片自己站起來。走到一半，換你決定接下來怎麼做。旁邊還有一個書架，放《世說新語》。", demos: [{ t: "小蝸牛的傘", d: "一年級，兩個結局", go: "story/g1-umbrella" }, { t: "望梅止渴", d: "《世說新語》的故事，讀完看原文", go: "story/g1-plum" }] },
        { sample: "school", name: "國小教室", line: "一到六年級的國語、英語、生活、自然、社會。讀完，換你教說說。", demos: [{ t: "磁鐵的力量", d: "三年級自然", go: "unit/n3-magnet" }, { t: "種子長大了", d: "一年級生活，標上注音", go: "unit/l1-seed" }] },
        { sample: "daily", name: "每日新字", line: "每天學 3 個新字，每個字寫一句話。", demos: [{ t: "今天的新字", d: "從 Food 和點心兩個領域挑", go: "daily/today", who: KID }, { t: "大人的新字", d: "從 AI 和 Business 挑", go: "daily/today", who: ADULT }] },
        { sample: "music", name: "音樂教室", line: "彈鋼琴、敲空靈鼓。聽一遍、一個一個來，學會一句，紙捲就打一排洞。", demos: [{ t: "小星星", d: "會了第一句，接著練第二句", go: "music/star", who: KID }, { t: "雨滴", d: "空靈鼓的小曲子，11 音就敲得完", go: "music/rain", who: KID }] },
        { sample: "clock", name: "數學實驗室", line: "轉一轉、拖一拖，自己找出答案，再做五題小挑戰。卡住了，先想一小步。", demos: [{ t: "長方體的體積", d: "五年級，立體積木", go: "math/g5-volume" }, { t: "時鐘的小挑戰", d: "五題，成績會進週報", go: "math/clock/quiz" }] },
        { sample: "token", name: "AI 小旅行", line: "用玩的認識 AI 怎麼讀字、怎麼猜字。", demos: [{ t: "切成小塊", d: "第 1 站", go: "ai-tour/1" }, { t: "字的地圖", d: "第 2 站", go: "ai-tour/2" }] },
        { sample: "tots", name: "大圖版", line: "還不識字也能自己玩，全部用圖和聲音帶著走。", demos: [{ t: "大圖首頁", d: "聽、寫、想、看，四張大圖", go: "home", who: TOT }, { t: "聽英文找圖片", d: "動物的英文", go: "tot/hear/animals", who: TOT }] },
        { sample: "road", name: "英文路", line: "26 個星期，一個星期一列小火車：認字、聽句子、看小書、動手做。", demos: [{ t: "第一站：動物", d: "五節車廂，一節一件事", go: "tot/hear/w01", who: TOT }, { t: "Where Is Cat?", d: "英文立體小書，看完找圖片", go: "tot/hear/w01-book", who: TOT }] },
        { sample: "shop", name: "說說便利店", line: "走進一間立體的店，聽英文拿東西，拿到櫃台。", demos: [{ t: "幫忙買東西", d: "給小小孩，全部用聽的", go: "tot/hear/store", who: TOT }, { t: "How much is it?", d: "五年級英語，按圖下面的「走進店裡」", go: "unit/e5-shop" }] },
        { sample: "work", name: "今天你當店長", line: "說說便利店換你顧。算幾瓶，架上就真的來幾瓶；找錯錢，客人會跟你說。", demos: [{ t: "二年級的一天", d: "九九、有效日期、用積木秤重", go: "math/shop/2" }, { t: "五年級的一天", d: "平均、打折、原汁含有率", go: "math/shop/5" }] },
      ],
    },
    {
      title: "練習和複習",
      items: [
        { sample: "vocab", name: "單字本", line: "自己選要怎麼考，答錯的會再出現。", demos: [{ t: "職業單字", d: "練過幾個，有兩個答錯", go: "vocab/test/" + encodeURIComponent("set:vset-trial-jobs") }, { t: "科學單字", d: "全部都是新字", go: "vocab/test/" + encodeURIComponent("set:vset-trial-science") }] },
        { sample: "quiz", name: "單字測驗", line: "同一個字，四種考法：看得懂、想得到、讀得通、寫得出。", demos: [{ t: "學過的字", d: "單字本和每日新字一起考", go: "vocab/test/known" }, { t: "該複習的字", d: "學過幾天，看看還記不記得", go: "vocab/test/due" }] },
        { sample: "exam", name: "段考複習", line: "選好範圍，App 排好每天讀什麼。", demos: [{ t: "自然段考", d: "6 天後，可以看重點、練題目", go: "exam/exam-trial-science" }, { t: "社會段考", d: "20 天後，可以印考卷", go: "exam/exam-trial-social" }] },
        { sample: "hand", name: "寫字", line: "照著筆順寫，哪一筆寫錯，馬上看得到。", demos: [{ t: "今天的字", d: "照年級挑六個字", go: "write/today" }, { t: "注音符號", d: "ㄅㄆㄇㄈ，從第一組開始", go: "write/z1" }] },
        { sample: "say", name: "念念看", line: "錄下自己念的，和標準發音比一比。", demos: [{ t: "再念念看", d: "兩個還沒念清楚的字", go: "say" }, { t: "麥克風檢查", d: "看看這台裝置能不能錄音", go: "mic-check" }] },
        { sample: "listen", name: "放著聽", line: "坐車或睡前，用聽的複習。", demos: [{ t: "最近學的字", d: "每日新字學過的", go: "listen/daily-recent" }, { t: "科學單字", d: "整本單字本", go: "listen/" + encodeURIComponent("set:vset-trial-science") }] },
      ],
    },
    {
      title: "放鬆一下",
      items: [
        { sample: "town", name: "說說的小鎮", line: "每讀完一個單元，鎮上就多一樣那一課的東西。", demos: [{ t: "走進小鎮", d: "學過的先蓋給你看", go: "town" }, { t: "從天空看", d: "整個鎮變成一顆轉得動的星球", go: "town/sky" }] },
        { sample: "pal", name: "紙夥伴", line: "一張色紙，學會越多就多摺幾摺，慢慢變成一隻動物。", demos: [{ t: "小橘長大了", d: "再學幾樣，又會多一個地方", go: "pal", who: KID }, { t: "小小孩的小象", d: "沒有字，全部用聽的", go: "pal", who: TOT }] },
        { sample: "field", name: "出門任務", line: "放下平板，去看、去摸、去問。回來貼進自己的立體書。", demos: [{ t: "今天的三個任務", d: "選一個就好", go: "field" }, { t: "打開觀察本", d: "自己做的一本立體書", go: "field/book" }] },
        { sample: "memory", name: "小遊戲", line: "用學過的字玩，一共 11 種。", demos: [{ t: "解釋猜謎", d: "看英文解釋猜字", go: "play/riddle" }, { t: "語塊翻翻牌", d: "翻牌配對英文和中文", go: "play/memory" }] },
        { sample: "brain", name: "動腦", line: "不考學校的東西，一共 10 種邏輯遊戲。", demos: [{ t: "找規律", d: "下一個圖形是哪一個", go: "brain/sequence" }, { t: "小數獨", d: "每一列、每一行都不重複", go: "brain/sudoku" }] },
        { sample: "joy", name: "跟家人擊掌", line: "答對的時候，說說替他高興。做完了，和家人一人一隻手，同時拍下去。", demos: [{ t: "轉一轉", d: "動腦五題，做完就可以擊掌", go: "brain/rotate" }, { t: "看不見的空氣", d: "三年級自然，讀完再擊掌", go: "unit/n3-air" }] },
        { sample: "stamps", name: "集章本", line: "做完就蓋章，集滿換家長準備的獎勵。", demos: [{ t: "看集章本", d: "幫說說換上新衣服", go: "stamps" }, { t: "每週任務", d: "三個任務都完成，多一個章", go: "play" }] },
      ],
    },
    {
      title: "家長看的",
      items: [
        { sample: "report", name: "學習狀況", line: "這週學了什麼、哪裡還不熟。", demos: [{ t: "家長專區", d: "每一位的學習狀況和週報", go: "parent" }, { t: "我的句子本", d: "每日新字寫過的句子", go: "daily/book" }] },
        { sample: "teach", name: "準備教材", line: "把課本或單字表交給 AI 整理。", demos: [{ t: "備課工作室", d: "把課文變成課程", go: "teacher" }, { t: "新增單字本", d: "把單字表變成練習", go: "vocab/new" }] },
      ],
    },
  ];
  L.Trial = { on, start, stop, prepare, build, LIST, KID, ADULT, TOT, FLAG };
})(typeof window !== "undefined" ? window : globalThis);
