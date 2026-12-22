(function (g) {
  "use strict";
  // 試用（2026-12-22）：第一次打開時，可以先用示範內容把每個功能玩過一遍，再決定要不要設定。
  // 要在其他程式之前載入：試用中，App 讀寫的 localStorage 全部改放在這個分頁的 sessionStorage（名字前面加 trial:），
  // IndexedDB 也換一個名字。所以試用時做的任何事都碰不到真正的紀錄；按「結束試用」或關掉 App 就消失。
  // 示範內容在 js/trial-data.js（只有教材）；兩位示範的人和他們的紀錄，是開始試用時照當天的日期現做的。
  const L = (g.LS = g.LS || {});
  const FLAG = "learning-studio-trial";
  const LOCAL = "trial:";
  const SESSION = "trial-tab:";
  const PICS_DB = "learning-studio-pics";
  const KID = "student-trial-kid";
  const ADULT = "student-trial-adult";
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
      g.indexedDB.deleteDatabase(on ? PICS_DB : "trial-" + PICS_DB);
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
    s.students.push({ id: KID, name: "示範小朋友", createdAt: born, currentCourse: null }, { id: ADULT, name: "示範大人", createdAt: born, currentCourse: null, role: "adult" });
    s.currentStudent = KID;
    for (const c of T.courses) s.courses.push({ ...c, createdAt: born });
    for (const x of T.sets) {
      const made = L.Vocab.addSet(s, x.document);
      made.id = x.id;
      made.createdAt = born;
    }
    // 每日五字：小朋友用 Food 和點心，大人用內建的 AI 和 Business
    L.Daily.materialize(s); // 內建的領域先放進來，才能再加示範的兩個
    L.Daily.setup(s, ADULT, { level: "adult", domains: ["ai", "business"] }, new Date(born));
    s.daily.domains.push(...T.domains.map((d) => ({ ...d, createdAt: born })));
    L.Daily.setup(s, KID, { level: "kid", domains: T.domains.map((d) => d.id) }, new Date(born));
    for (const n of [4, 3, 1]) dailyDay(s, KID, ago(now, n));
    for (const n of [3, 1]) dailyDay(s, ADULT, ago(now, n));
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
    L.MathLab.record(s, KID, "clock", 4, 5, ago(now, 3));
    L.MathLab.record(s, KID, "g5-volume", 5, 5, ago(now, 1));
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
  // go：網址；set：從這本單字本開始練習；who：先換成哪一位
  const LIST = [
    {
      title: "學新的東西",
      items: [
        { icon: "book", tone: "teal", name: "課程", line: "一次讀懂一個概念，再用自己的話說。", demos: [{ t: "神秘的天空", d: "已經讀完第一個概念，接著讀", go: "learn/course-trial-sky" }, { t: "土地的利用與變遷", d: "還沒開始，先選學習方式", go: "learn/course-trial-land" }] },
        { icon: "play", tone: "coral", name: "電影課", line: "用動畫看懂一門課，遇到問題會停下來等你。", demos: [{ t: "神秘的天空", d: "太陽、行星和北極星", go: "film/sky" }, { t: "土地的利用與變遷", d: "臺灣的地形和開墾", go: "film/land" }] },
        { icon: "pencil", tone: "sun", name: "每日五字", line: "每天學五個字，每個字寫一句話。", demos: [{ t: "今天的五個字", d: "從 Food 和點心兩個領域挑", go: "daily/today", who: KID }, { t: "大人的五個字", d: "從 AI 和 Business 挑", go: "daily/today", who: ADULT }] },
        { icon: "math", tone: "sky", name: "數學實驗室", line: "轉一轉、拖一拖，自己找出答案，再做五題小挑戰。", demos: [{ t: "長方體的體積", d: "五年級，立體積木", go: "math/g5-volume" }, { t: "時鐘的小挑戰", d: "五題，成績會進週報", go: "math/clock/quiz" }] },
        { icon: "bulb", tone: "plum", name: "AI 小旅行", line: "用玩的認識 AI 怎麼讀字、怎麼猜字。", demos: [{ t: "切成小塊", d: "第 1 站", go: "ai-tour/1" }, { t: "字的地圖", d: "第 2 站", go: "ai-tour/2" }] },
      ],
    },
    {
      title: "練習和複習",
      items: [
        { icon: "cards", tone: "teal", name: "單字本", line: "六種題型輪流考，答錯的會再出現。", demos: [{ t: "職業單字", d: "練過幾個，有兩個答錯", set: "vset-trial-jobs" }, { t: "科學單字", d: "全部都是新字", set: "vset-trial-science" }] },
        { icon: "calendar", tone: "coral", name: "段考複習", line: "選好範圍，App 排好每天讀什麼。", demos: [{ t: "自然段考", d: "6 天後，可以看重點、練題目", go: "exam/exam-trial-science" }, { t: "社會段考", d: "20 天後，可以印考卷", go: "exam/exam-trial-social" }] },
        { icon: "mic", tone: "sun", name: "念念看", line: "錄下自己念的，和標準發音比一比。", demos: [{ t: "再念念看", d: "兩個還沒念清楚的字", go: "say" }, { t: "麥克風檢查", d: "看看這台裝置能不能錄音", go: "mic-check" }] },
        { icon: "headphones", tone: "sky", name: "放著聽", line: "坐車或睡前，用聽的複習。", demos: [{ t: "最近學的字", d: "每日五字學過的", go: "listen/daily-recent" }, { t: "科學單字", d: "整本單字本", go: "listen/" + encodeURIComponent("set:vset-trial-science") }] },
      ],
    },
    {
      title: "放鬆一下",
      items: [
        { icon: "gamepad", tone: "plum", name: "小遊戲", line: "用學過的字玩，一共 11 種。", demos: [{ t: "解釋猜謎", d: "看英文解釋猜字", go: "play/riddle" }, { t: "語塊翻翻牌", d: "翻牌配對英文和中文", go: "play/memory" }] },
        { icon: "brain", tone: "coral", name: "動腦", line: "不考學校的東西，一共 10 種邏輯遊戲。", demos: [{ t: "找規律", d: "下一個圖形是哪一個", go: "brain/sequence" }, { t: "小數獨", d: "每一列、每一行都不重複", go: "brain/sudoku" }] },
        { icon: "trophy", tone: "sun", name: "集章本", line: "做完就蓋章，集滿換家長準備的獎勵。", demos: [{ t: "看集章本", d: "幫說說換上新衣服", go: "stamps" }, { t: "每週任務", d: "三個任務都完成，多一個章", go: "play" }] },
      ],
    },
    {
      title: "家長看的",
      items: [
        { icon: "chart", tone: "teal", name: "學習狀況", line: "這週學了什麼、哪裡還不熟。", demos: [{ t: "家長專區", d: "兩位的學習狀況和週報", go: "parent" }, { t: "我的句子本", d: "每日五字寫過的句子", go: "daily/book" }] },
        { icon: "edit", tone: "sky", name: "準備教材", line: "把課本或單字表交給 AI 整理。", demos: [{ t: "備課工作室", d: "把課文變成課程", go: "teacher" }, { t: "新增單字本", d: "把單字表變成練習", go: "vocab/new" }] },
      ],
    },
  ];
  L.Trial = { on, start, stop, prepare, build, LIST, KID, ADULT, FLAG };
})(typeof window !== "undefined" ? window : globalThis);
