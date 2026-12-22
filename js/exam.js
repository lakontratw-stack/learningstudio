(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 段考複習：家長選好這次段考考哪幾門課、哪幾本單字本（可以填考試日期）。
  // 孩子在 App 裡看重點、練錯過的題目和還沒熟的字；也可以下載可列印的複習包（js/exam-pack.js）。
  // s.exams[學生 id] = [{ id, title, date: "2026-11-26" 或 "", courses: [課程 id], sets: [單字本 id], createdAt, updatedAt?,
  //   read?: { 課程 id: { 概念 id: "2026-11-17" } } }]
  // read 是孩子在重點整理按「我讀懂了」的概念和日期（2026-11-17 起，可有可無）；每天複習計畫照它排。
  // 課程或單字本刪掉以後，留著的 id 在範圍裡略過（下次儲存時清掉）。
  const MAX_EXAMS = 10;
  const MAX_ITEMS = 60;
  const TITLE_MAX = 30;
  const QUIZ_MAX = 20; // 一次練幾題
  const WORDS_MAX = 20; // 一次練幾個字
  const READ_MAX = 600; // 一次段考最多記幾個讀懂的概念
  const PLAN_ROWS = 14; // 列印的每天複習計畫最多幾天
  const FREE_PER_DAY = 2; // 沒填考試日期：每天讀幾個概念
  const FREE_WORDS_PER_DAY = 5; // 沒填考試日期：每天練幾個字（列印的計畫表）
  const WORDS_MIN_PER_DAY = 3; // 有考試日期時，每天至少練幾個字
  const GLANCE_MAX = 3; // 考試當天：看一眼幾個概念
  const DAY = 864e5;
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const clean = (v) => String(v == null ? "" : v).normalize("NFC").replace(/\s+/g, " ").trim();
  const chars = (v) => Array.from(v).length;
  const has = (s, sid) => Boolean(s && Array.isArray(s.students) && sid && s.students.some((x) => x.id === sid));
  const vocabSets = (s) => (s && obj(s.vocab) && Array.isArray(s.vocab.sets) ? s.vocab.sets : []);
  const iso = (v) => typeof v === "string" && Number.isFinite(Date.parse(v));
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  // 課程和概念的識別碼（和 js/validator.js 一樣，不可以是物件內建的名稱）
  const isId = (x) =>
    L.Validator && L.Validator.isId
      ? L.Validator.isId(x)
      : typeof x === "string" && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(x) && !(x in Object.prototype);
  function validDate(v) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    const [y, m, d] = v.split("-").map(Number);
    const t = new Date(y, m - 1, d);
    return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d;
  }
  function newId(list) {
    let id;
    do id = "exam-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    while (list.some((x) => x.id === id));
    return id;
  }
  function all(s, sid) {
    return s && obj(s.exams) && own(s.exams, sid) && Array.isArray(s.exams[sid]) ? s.exams[sid] : [];
  }
  function get(s, sid, id) {
    const e = all(s, sid).find((x) => x.id === id);
    if (!e) throw Error("找不到這次段考，可能已經刪掉了。");
    return e;
  }
  // 整理家長填的內容：名稱、日期、只留還在的課程和單字本
  function normalize(s, input) {
    const title = clean(input && input.title);
    if (!title) throw Error("請寫上這次段考的名稱，例如：第一次段考");
    if (chars(title) > TITLE_MAX) throw Error(`名稱最多 ${TITLE_MAX} 個字`);
    const date = clean(input && input.date);
    if (date && !validDate(date)) throw Error("考試日期看不懂，請重新選一次");
    const courseIds = new Set((s.courses || []).map((c) => c.id));
    const setIds = new Set(vocabSets(s).map((x) => x.id));
    const pick = (list, ok) => Array.from(new Set(Array.isArray(list) ? list : [])).filter((id) => typeof id === "string" && ok.has(id));
    const courses = pick(input && input.courses, courseIds);
    const sets = pick(input && input.sets, setIds);
    if (!courses.length && !sets.length) throw Error("請至少選一門課或一本單字本");
    if (courses.length > MAX_ITEMS || sets.length > MAX_ITEMS) throw Error(`課程和單字本各最多選 ${MAX_ITEMS} 個`);
    return { title, date, courses, sets };
  }
  function create(s, sid, input, now = new Date()) {
    if (!has(s, sid)) throw Error("找不到這位學生");
    const v = normalize(s, input);
    if (!obj(s.exams)) s.exams = {};
    const list = own(s.exams, sid) && Array.isArray(s.exams[sid]) ? s.exams[sid] : (s.exams[sid] = []);
    if (list.length >= MAX_EXAMS) throw Error(`最多存 ${MAX_EXAMS} 次段考，請先刪掉考完的`);
    const exam = { id: newId(list), ...v, createdAt: now.toISOString() };
    list.push(exam);
    return exam;
  }
  function update(s, sid, id, input, now = new Date()) {
    const exam = get(s, sid, id);
    Object.assign(exam, normalize(s, input), { updatedAt: now.toISOString() });
    // 拿掉的課程，讀懂的紀錄也一起清掉
    if (obj(exam.read)) {
      for (const cid of Object.keys(exam.read)) if (!exam.courses.includes(cid)) delete exam.read[cid];
      if (!Object.keys(exam.read).length) delete exam.read;
    }
    return exam;
  }
  // 讀懂了：孩子在重點整理按「我讀懂了」，記下是哪一天
  const readOn = (exam, courseId, chunkId) =>
    obj(exam.read) && own(exam.read, courseId) && obj(exam.read[courseId]) && own(exam.read[courseId], chunkId)
      ? exam.read[courseId][chunkId]
      : null;
  const readCount = (exam) => (obj(exam.read) ? Object.values(exam.read).reduce((n, m) => n + (obj(m) ? Object.keys(m).length : 0), 0) : 0);
  function markRead(s, sid, id, courseId, chunkId, now = new Date()) {
    const exam = get(s, sid, id);
    if (!exam.courses.includes(courseId)) throw Error("這個概念不在這次段考的範圍裡。");
    const c = (s.courses || []).find((x) => x.id === courseId);
    if (!c || !isId(chunkId) || !c.document.chunks.some((x) => x.id === chunkId)) throw Error("找不到這個概念，課程可能改過了。");
    const was = readOn(exam, courseId, chunkId);
    if (was) return was;
    if (readCount(exam) >= READ_MAX) throw Error("讀懂的概念記太多了，請家長整理段考範圍。");
    if (!obj(exam.read)) exam.read = {};
    if (!own(exam.read, courseId) || !obj(exam.read[courseId])) exam.read[courseId] = {};
    return (exam.read[courseId][chunkId] = dayKey(now));
  }
  function unmarkRead(s, sid, id, courseId, chunkId) {
    const exam = get(s, sid, id);
    if (!readOn(exam, courseId, chunkId)) return false;
    delete exam.read[courseId][chunkId];
    if (!Object.keys(exam.read[courseId]).length) delete exam.read[courseId];
    if (!Object.keys(exam.read).length) delete exam.read;
    return true;
  }
  function remove(s, sid, id) {
    const list = all(s, sid);
    const i = list.findIndex((x) => x.id === id);
    if (i < 0) return false;
    list.splice(i, 1);
    if (!list.length) delete s.exams[sid];
    return true;
  }
  // 還有幾天：今天 0、明天 1、考完了是負的；沒填日期是 null
  function daysLeft(exam, now = new Date()) {
    if (!exam || !exam.date) return null;
    const [y, m, d] = exam.date.split("-").map(Number);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((new Date(y, m - 1, d) - today) / DAY);
  }
  function countdown(exam, now = new Date()) {
    const n = daysLeft(exam, now);
    if (n === null) return "還沒填考試日期";
    if (n > 1) return `還有 ${n} 天`;
    if (n === 1) return "明天就考了";
    if (n === 0) return "今天考試，加油！";
    return "已經考完了";
  }
  // 排序：快考的在前面，沒填日期的接著，考完的最後
  function list(s, sid, now = new Date()) {
    const rank = (e) => {
      const n = daysLeft(e, now);
      return n === null ? 1 : n >= 0 ? 0 : 2;
    };
    return all(s, sid)
      .slice()
      .sort((a, b) => {
        const ra = rank(a),
          rb = rank(b);
        if (ra !== rb) return ra - rb;
        if (ra === 0) return daysLeft(a, now) - daysLeft(b, now);
        if (ra === 2) return daysLeft(b, now) - daysLeft(a, now);
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      });
  }
  // 首頁要放的那一次：最快要考的；都沒填日期時放最新的；考完的不放
  function next(s, sid, now = new Date()) {
    const first = list(s, sid, now)[0];
    return first && (daysLeft(first, now) === null || daysLeft(first, now) >= 0) ? first : null;
  }
  // 範圍裡的內容和孩子的狀態
  function scope(s, sid, exam) {
    const courses = [];
    for (const cid of exam.courses) {
      const c = (s.courses || []).find((x) => x.id === cid);
      if (!c) continue;
      const d = c.document;
      const p = s.progress && own(s.progress, sid) && own(s.progress[sid], cid) ? s.progress[sid][cid] : null;
      const chunks = d.chunks.map((ch) => {
        const questions = ch.quiz.map((q) => {
          const key = ch.id + ":" + q.id;
          const tries = p && obj(p.quizAttempts) && Array.isArray(p.quizAttempts[key]) ? p.quizAttempts[key] : [];
          const last = tries.length ? tries[tries.length - 1] : null;
          const state = !last ? "new" : q.type === "short_answer" ? "open" : last.correct ? "right" : "wrong";
          return { q, state, tries: tries.length };
        });
        const mine = p && obj(p.explanations) && typeof p.explanations[ch.id] === "string" ? p.explanations[ch.id].trim() : "";
        return {
          id: ch.id,
          title: ch.title,
          core: ch.core_concept,
          example: ch.example || "",
          misconceptions: Array.isArray(ch.misconceptions) ? ch.misconceptions : [],
          explanation: mine,
          done: Boolean(p && Array.isArray(p.completed) && p.completed.includes(ch.id)),
          readOn: readOn(exam, c.id, ch.id),
          questions,
        };
      });
      courses.push({ id: c.id, title: d.course.title, subject: d.course.subject, grade: d.course.grade, started: Boolean(p), chunks });
    }
    const sets = [];
    const seen = new Set();
    const recs = L.Vocab ? L.Vocab.records(s, sid) : {};
    for (const id of exam.sets) {
      const set = vocabSets(s).find((x) => x.id === id);
      if (!set || !L.Vocab) continue;
      const words = [];
      for (const w of set.document.words) {
        const k = L.Vocab.key(w.word);
        if (seen.has(k)) continue;
        seen.add(k);
        words.push({ key: k, entry: w, status: L.Vocab.status(own(recs, k) ? recs[k] : null) });
      }
      sets.push({ id: set.id, title: set.document.set.title, grade: set.document.set.grade, words });
    }
    const chunks = courses.flatMap((c) => c.chunks);
    const questions = chunks.flatMap((c) => c.questions);
    const words = sets.flatMap((x) => x.words);
    return {
      courses,
      sets,
      totals: {
        concepts: chunks.length,
        done: chunks.filter((c) => c.done).length,
        read: chunks.filter((c) => c.readOn).length,
        questions: questions.length,
        wrong: questions.filter((q) => q.state === "wrong").length,
        fresh: questions.filter((q) => q.state === "new").length,
        words: words.length,
        weak: words.filter((w) => w.status !== "mastered").length,
        wrongWords: words.filter((w) => w.status === "wrong").length,
        mastered: words.filter((w) => w.status === "mastered").length,
      },
    };
  }
  // 要練的題目：wrong 只練答錯過的；all 先練錯過的、再練沒做過的，一次最多 QUIZ_MAX 題
  const ORDER = { wrong: 0, new: 1, open: 2, right: 3 };
  function quizItems(sc, mode = "all") {
    const items = [];
    for (const c of sc.courses)
      for (const ch of c.chunks)
        for (const x of ch.questions)
          items.push({ courseId: c.id, course: c.title, subject: c.subject, chunkId: ch.id, chunk: ch.title, q: x.q, state: x.state });
    if (mode === "wrong") return items.filter((x) => x.state === "wrong").slice(0, QUIZ_MAX);
    return items
      .map((x, i) => ({ x, i }))
      .sort((a, b) => ORDER[a.x.state] - ORDER[b.x.state] || a.i - b.i)
      .slice(0, QUIZ_MAX)
      .map((y) => y.x);
  }
  // 要練的字：weak 是還沒熟的字（錯題本的字排前面），all 是全部
  const WORD_ORDER = { wrong: 0, new: 1, learning: 2, mastered: 3 };
  function wordKeys(sc, mode = "weak") {
    const words = sc.sets.flatMap((x) => x.words);
    const pick = mode === "weak" ? words.filter((w) => w.status !== "mastered") : words;
    return pick
      .map((w, i) => ({ w, i }))
      .sort((a, b) => WORD_ORDER[a.w.status] - WORD_ORDER[b.w.status] || a.i - b.i)
      .map((y) => y.w.key);
  }
  // 每天複習計畫：照剩下的天數，把還沒讀懂的概念分到每一天（錯過題目的概念排前面）；
  // 還有 3 天以上時，考前一天留給總複習。今天的份量用「今天一開始」還沒讀懂的數目算，
  // 今天讀了幾個也不會變。App 的「今天複習」用 today／todo，列印的複習包用 rows（最多 PLAN_ROWS 天，也排單字）。
  // 沒填考試日期：每天 2 個概念、5 個字。考試當天：glance 是錯過題目的概念，看一眼就好。考完了是 null。
  function plan(sc, exam, now = new Date()) {
    const n = daysLeft(exam, now);
    if (n !== null && n < 0) return null;
    const today = dayKey(now);
    const concepts = [];
    let no = 0;
    for (const c of sc.courses)
      for (const ch of c.chunks) {
        no++;
        concepts.push({
          no,
          courseId: c.id,
          chunkId: ch.id,
          title: ch.title,
          subject: c.subject,
          wrong: ch.questions.filter((x) => x.state === "wrong").length,
          readOn: ch.readOn || null,
        });
      }
    const unread = concepts
      .filter((x) => !x.readOn)
      .sort((a, b) => Number(b.wrong > 0) - Number(a.wrong > 0) || a.no - b.no);
    const readToday = concepts.filter((x) => x.readOn === today);
    const words = sc.sets
      .flatMap((x) => x.words)
      .filter((w) => w.status !== "mastered")
      .map((w, i) => ({ w, i }))
      .sort((a, b) => WORD_ORDER[a.w.status] - WORD_ORDER[b.w.status] || a.i - b.i)
      .map((y) => y.w);
    const review = n !== null && n >= 3;
    const days = n === null ? null : n === 0 ? 0 : review ? n - 1 : n; // 可以讀書的天數（今天算一天）
    const start = unread.length + readToday.length;
    const per = days === null ? FREE_PER_DAY : days ? Math.ceil(start / days) : 0;
    const wordsPer = days === null ? FREE_WORDS_PER_DAY : days ? Math.max(WORDS_MIN_PER_DAY, Math.ceil(words.length / days)) : 0;
    const todo = unread.slice(0, Math.max(0, per - readToday.length));
    const todayList = [...readToday, ...todo];
    const glance =
      n === 0
        ? concepts
            .filter((x) => x.wrong > 0)
            .sort((a, b) => b.wrong - a.wrong || a.no - b.no)
            .slice(0, GLANCE_MAX)
        : [];
    // 列印用：一天一列，只列有事的日子
    const rows = [];
    let ci = todo.length,
      wi = 0;
    for (let d = 0; days === null || d < days; d++) {
      const cs = d === 0 ? todayList : unread.slice(ci, (ci += per));
      const ws = words.slice(wi, (wi += wordsPer));
      if (!cs.length && !ws.length) {
        if (d === 0 && (ci < unread.length || wi < words.length)) continue;
        break;
      }
      if (rows.length === PLAN_ROWS) {
        ci -= per;
        wi -= wordsPer;
        break;
      }
      rows.push({ offset: d, key: dayKey(addDays(now, d)), concepts: cs, words: ws });
    }
    const more = { concepts: Math.max(0, unread.length - ci), words: Math.max(0, words.length - wi) };
    if (review) rows.push({ offset: n - 1, key: dayKey(addDays(now, n - 1)), concepts: [], words: [], review: true });
    return {
      days: n,
      per,
      wordsPer,
      review,
      total: concepts.length,
      read: concepts.length - unread.length,
      today: todayList,
      todo,
      glance,
      words: words.length,
      rows,
      more,
    };
  }
  // 作答：照課程的答案批改；孩子學過這門課時，記在這門課的作答紀錄（和課程裡的「試試看」一樣）
  function answer(s, sid, courseId, chunkId, qid, response, now = new Date()) {
    if (!has(s, sid)) throw Error("找不到這位學生");
    const c = (s.courses || []).find((x) => x.id === courseId);
    const ch = c && c.document.chunks.find((x) => x.id === chunkId);
    const q = ch && ch.quiz.find((x) => x.id === qid);
    if (!q) throw Error("找不到這一題，課程可能改過了。");
    const r = L.QuizEngine.check(q, response);
    const p = s.progress && own(s.progress, sid) && own(s.progress[sid], courseId) ? s.progress[sid][courseId] : null;
    if (p) {
      const key = chunkId + ":" + qid;
      const arr = Array.isArray(p.quizAttempts[key]) ? p.quizAttempts[key] : (p.quizAttempts[key] = []);
      arr.push({ response, ...r, at: now.toISOString() });
      if (arr.length > 50) arr.shift();
    }
    return { ...r, recorded: Boolean(p) };
  }
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：段考複習" + m);
    };
    if (!obj(v)) bad("格式");
    for (const [sid, list] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!Array.isArray(list) || !list.length || list.length > MAX_EXAMS) bad("數量");
      const ids = new Set();
      for (const e of list) {
        if (!obj(e) || typeof e.id !== "string" || !/^exam-[a-z0-9-]{2,40}$/.test(e.id) || ids.has(e.id)) bad("識別碼");
        ids.add(e.id);
        if (typeof e.title !== "string" || !clean(e.title) || chars(e.title) > TITLE_MAX) bad("名稱");
        if (typeof e.date !== "string" || (e.date && !validDate(e.date))) bad("日期");
        for (const k of ["courses", "sets"]) {
          const a = e[k];
          if (!Array.isArray(a) || a.length > MAX_ITEMS || a.some((x) => typeof x !== "string" || !x || x.length > 100) || new Set(a).size !== a.length)
            bad("範圍");
        }
        if (!iso(e.createdAt) || (e.updatedAt !== undefined && !iso(e.updatedAt))) bad("時間");
        if (e.read !== undefined) {
          if (!obj(e.read) || !Object.keys(e.read).length) bad("讀懂的概念");
          let count = 0;
          for (const [cid, m] of Object.entries(e.read)) {
            if (!isId(cid) || !obj(m) || !Object.keys(m).length) bad("讀懂的概念");
            for (const [chid, day] of Object.entries(m)) {
              if (!isId(chid) || typeof day !== "string" || !validDate(day)) bad("讀懂的概念");
              count++;
            }
          }
          if (count > READ_MAX) bad("讀懂的概念數量");
        }
      }
    }
    return v;
  }
  L.Exam = {
    MAX_EXAMS,
    TITLE_MAX,
    QUIZ_MAX,
    WORDS_MAX,
    PLAN_ROWS,
    get,
    list,
    next,
    create,
    update,
    remove,
    daysLeft,
    countdown,
    scope,
    plan,
    isRead: (exam, courseId, chunkId) => Boolean(readOn(exam, courseId, chunkId)),
    markRead,
    unmarkRead,
    quizItems,
    wordKeys,
    answer,
    validateStore,
  };
})(typeof window !== "undefined" ? window : globalThis);
