(function (g) {
  "use strict";
  const L = g.LS;
  const clone = (x) => JSON.parse(JSON.stringify(x));
  function get(s, id) {
    const c = s.courses.find((x) => x.id === id);
    if (!c) throw Error("找不到課程");
    return c;
  }
  // 所有學習動作都作用在「目前學生」身上。
  function student(s) {
    const st = s.currentStudent
      ? s.students.find((x) => x.id === s.currentStudent)
      : null;
    if (!st) throw Error("請先選擇是誰在學習");
    return st;
  }
  function progress(s, id) {
    get(s, id);
    const sid = s.currentStudent;
    return (sid && s.progress[sid] && s.progress[sid][id]) || null;
  }
  function add(s, document) {
    const r = L.Validator.validateCourse(document);
    if (!r.ok) throw Error(r.errors.join("\n"));
    const c = {
      id:
        "course-" +
        Date.now().toString(36) +
        "-" +
        Math.random().toString(36).slice(2, 10),
      document: clone(document),
      createdAt: new Date().toISOString(),
    };
    s.courses.push(c);
    return c;
  }
  // 避免書架出現兩個同名課程：自動加上（2）、（3）……（exceptId：正在修改的那門課本身不算）
  function uniqueTitle(s, title, exceptId) {
    const taken = (t) =>
      s.courses.some((c) => c.id !== exceptId && c.document.course.title === t);
    if (!taken(title)) return title;
    for (let n = 2; ; n++) {
      const next = title + "（" + n + "）";
      if (!taken(next)) return next;
    }
  }
  function start(s, id, mode) {
    const c = get(s, id),
      st = student(s);
    if (!["A", "B", "C"].includes(mode)) throw Error("請選擇學習方式");
    const map = s.progress[st.id] || (s.progress[st.id] = {});
    if (!map[id])
      map[id] = {
        mode,
        currentChunk: c.document.chunks[0].id,
        completed: [],
        checkpoints: {},
        mastery: {},
        quizAttempts: {},
        explanations: {},
      };
    st.currentCourse = id;
    return map[id];
  }
  function open(s, id) {
    get(s, id);
    student(s).currentCourse = id;
  }
  function navigate(s, id, cid) {
    const d = get(s, id).document,
      p = progress(s, id);
    if (!p) throw Error("請先選擇學習方式");
    const i = d.chunks.findIndex((c) => c.id === cid),
      pending = L.CheckpointEngine.pending(d, p);
    if (i < 0 || i > p.completed.length || (pending && i >= p.completed.length))
      throw Error("請先完成目前的概念和概念連連看");
    p.currentChunk = cid;
    return p;
  }
  function complete(s, id, feedback) {
    const d = get(s, id).document,
      p = progress(s, id);
    if (
      !p ||
      !feedback ||
      !["PASS", "RETRY"].includes(feedback.result) ||
      !Number.isFinite(feedback.mastery) ||
      feedback.mastery < 0 ||
      feedback.mastery > 100
    )
      throw Error("學習回饋無效");
    const cid = p.currentChunk,
      i = d.chunks.findIndex((c) => c.id === cid);
    if (i > p.completed.length || i < 0) throw Error("區塊順序無效");
    p.mastery[cid] = feedback.mastery;
    if (feedback.result === "PASS" && i === p.completed.length) {
      if (L.CheckpointEngine.pending(d, p)) throw Error("請先完成概念連連看");
      p.completed.push(cid);
    }
    return p;
  }
  // 課程內容改版時，把一位學生的進度搬到新版本：
  // 依序相同的概念保留完成紀錄；刪掉或換掉的概念、題目一併移除；
  // 練習紀錄依新版答案重新核對，已不適用的作答（例如選項變少）就捨棄。
  // 「相同的概念」＝識別碼相同，且標題或核心概念至少一項沒變（改錯字仍算同一個概念；
  // 識別碼剛好相同、但標題和核心概念都換掉的，視為不同概念，不沿用完成紀錄）。
  function migrateProgress(oldDoc, newDoc, p) {
    const C = L.CheckpointEngine,
      ids = newDoc.chunks.map((c) => c.id),
      total = ids.length,
      oldChunks = new Map(oldDoc.chunks.map((c) => [c.id, c])),
      same = (chunk) => {
        const before = oldChunks.get(chunk.id);
        return Boolean(
          before &&
            (before.title === chunk.title ||
              before.core_concept === chunk.core_concept),
        );
      },
      has = new Set(newDoc.chunks.filter(same).map((c) => c.id));
    let n = 0;
    while (
      n < p.completed.length &&
      n < total &&
      p.completed[n] === ids[n] &&
      has.has(ids[n])
    )
      n++;
    for (const k of C.positions(total))
      if (k < n && (p.checkpoints || {})[String(k)] !== "PASS") {
        n = k;
        break;
      }
    const next = {
      mode: p.mode,
      currentChunk: ids[0],
      completed: ids.slice(0, n),
      checkpoints: {},
      mastery: {},
      quizAttempts: {},
      explanations: {},
    };
    for (const [k, v] of Object.entries(p.checkpoints || {})) {
      const num = Number(k);
      if (v === "PASS" && String(num) === k && num <= n && C.isPosition(num, total))
        next.checkpoints[k] = "PASS";
    }
    // 還保留的連連看，孩子寫的說明也一起留著
    for (const [k, t] of Object.entries(p.checkpointNotes || {}))
      if (next.checkpoints[k] === "PASS" && typeof t === "string") {
        next.checkpointNotes = next.checkpointNotes || {};
        next.checkpointNotes[k] = t;
      }
    for (const [cid, m] of Object.entries(p.mastery || {}))
      if (has.has(cid)) next.mastery[cid] = m;
    for (const [cid, t] of Object.entries(p.explanations || {}))
      if (has.has(cid)) next.explanations[cid] = t;
    for (const [key, arr] of Object.entries(p.quizAttempts || {})) {
      const parts = key.split(":");
      const chunk =
        parts.length === 2 &&
        has.has(parts[0]) &&
        newDoc.chunks.find((c) => c.id === parts[0]);
      const q = chunk && chunk.quiz.find((x) => x.id === parts[1]);
      if (!q || !Array.isArray(arr)) continue;
      const kept = [];
      for (const a of arr) {
        try {
          kept.push({
            response: a.response,
            ...L.QuizEngine.check(q, a.response),
            at: a.at,
          });
        } catch (_) {
          // 這次作答不適用新版題目，捨棄。
        }
      }
      if (kept.length) next.quizAttempts[key] = kept.slice(-50);
    }
    const pending = C.pending(newDoc, next);
    let i = ids.indexOf(p.currentChunk);
    if (i < 0 || i > n || (pending && i >= n))
      i = pending ? n - 1 : Math.min(n, total - 1);
    next.currentChunk = ids[i];
    return next;
  }
  // 更新前的試算：每位學生目前完成幾節、更新後剩幾節（不改動任何資料）。
  function previewUpdate(s, id, document) {
    const c = get(s, id);
    return learners(s, id).map((st) => {
      const p = s.progress[st.id][id];
      return {
        student: st,
        before: p.completed.length,
        after: migrateProgress(c.document, document, p).completed.length,
      };
    });
  }
  // 在原課程上更新內容（保留課程 id），並替每位學生搬移進度。
  function update(s, id, document) {
    const r = L.Validator.validateCourse(document);
    if (!r.ok) throw Error(r.errors.join("\n"));
    const c = get(s, id),
      next = clone(document);
    for (const map of Object.values(s.progress))
      if (map[id]) map[id] = migrateProgress(c.document, next, map[id]);
    c.document = next;
    c.updatedAt = new Date().toISOString();
    return c;
  }
  function remove(s, id) {
    get(s, id);
    s.courses = s.courses.filter((c) => c.id !== id);
    for (const map of Object.values(s.progress)) delete map[id];
    s.students.forEach((st) => {
      if (st.currentCourse === id) st.currentCourse = null;
    });
  }
  function learners(s, id) {
    return s.students.filter((st) => s.progress[st.id] && s.progress[st.id][id]);
  }
  function exportData(document) {
    const r = L.Validator.validateCourse(document);
    if (!r.ok) throw Error(r.errors.join("\n"));
    return JSON.stringify(document);
  }
  L.CourseEngine = {
    get,
    student,
    progress,
    add,
    uniqueTitle,
    previewUpdate,
    update,
    remove,
    learners,
    start,
    open,
    navigate,
    complete,
    migrateProgress,
    exportData,
  };
})(window);
