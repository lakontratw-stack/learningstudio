(function (g) {
  "use strict";
  const L = g.LS;
  function check(q, response) {
    if (
      q.type === "multiple_choice" &&
      (!Number.isInteger(response) ||
        response < 0 ||
        response >= q.options.length)
    )
      throw Error("請先選擇答案");
    if (q.type === "true_false" && typeof response !== "boolean")
      throw Error("請先選擇是或否");
    if (
      q.type === "short_answer" &&
      (typeof response !== "string" || !response.trim())
    )
      throw Error("請先寫下答案");
    return {
      correct: q.type === "short_answer" ? null : response === q.answer,
      answer: q.answer,
      explanation: q.explanation,
    };
  }
  function record(s, id, cid, qid, response) {
    const d = L.CourseEngine.get(s, id).document,
      p = L.CourseEngine.progress(s, id),
      c = d.chunks.find((x) => x.id === cid);
    if (!p || !c || p.currentChunk !== cid) throw Error("作答區塊無效");
    const q = c.quiz.find((x) => x.id === qid);
    if (!q) throw Error("找不到題目");
    const r = check(q, response);
    const key = cid + ":" + qid;
    const arr = p.quizAttempts[key] || (p.quizAttempts[key] = []);
    arr.push({ response, ...r, at: new Date().toISOString() });
    if (arr.length > 50) arr.shift();
    return r;
  }
  L.QuizEngine = { check, record };
})(window);
