(function (g) {
  "use strict";
  const L = g.LS;
  const escape = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  function issue(message) {
    let s = String(message);
    if (/JSON|Unexpected|Expected|position|程式碼區塊/.test(s))
      return "讀不懂這份回答的格式（可能沒有貼完整，或複製時多了符號）。";
    s = s
      .replace(/chunks\[(\d+)\]/g, (_, n) => `第 ${Number(n) + 1} 個概念`)
      .replace(/quiz\[(\d+)\]/g, (_, n) => `第 ${Number(n) + 1} 題練習`)
      .replace(
        /learning_map\[(\d+)\]/g,
        (_, n) => `學習順序第 ${Number(n) + 1} 項`,
      );
    const words = {
      schema_version: "教材格式版本",
      learning_map: "學習順序",
      learning_mode: "學習方式",
      core_concept: "核心概念",
      pass_criteria: "通過條件",
      misconceptions: "常見誤解",
      multiple_choice: "選擇題",
      true_false: "是非題",
      short_answer: "簡答題",
      retry_chunk: "重練概念",
      LEARNING_STATE: "學習結果",
      FEEDBACK: "學習回饋",
      chunk_id: "概念識別",
      chunks: "概念清單",
      feynman: "費曼練習",
      interaction: "活動建議",
      explanation: "答案解析",
      options: "選項",
      answer: "答案",
      question: "問題",
      summary: "課程摘要",
      subject: "科目",
      grade: "年級",
      title: "標題",
      lesson: "教材說明",
      example: "例子",
      analogy: "比喻",
      course: "課程",
      quiz: "練習題",
      mastery: "理解評估",
      result: "評量結果",
      id: "識別名稱",
    };
    s = s
      .replace(/[A-Za-z_]+/g, (w) => words[w] || w)
      .replace(/\./g, "／")
      .replace(/零起算選項索引/g, "選項位置")
      .replace(/布林值/g, "是或否");
    return s;
  }
  function render(value) {
    let body;
    const passed = Boolean(value && value.course && Array.isArray(value.chunks));
    if (passed) {
      const d = value;
      body = `<p>教材檢查已通過。共有 ${d.chunks.length} 個概念、${d.chunks.reduce((n, c) => n + c.quiz.length, 0)} 道練習；每個概念皆有費曼練習與通過條件。</p><dl><dt>課程</dt><dd>${escape(d.course.title)}</dd><dt>適用對象</dt><dd>${escape(d.course.grade)} · ${escape(d.course.subject)}</dd><dt>摘要</dt><dd>${escape(d.course.summary)}</dd></dl><ol>${d.chunks.map((c) => `<li><strong>${escape(c.title)}</strong><p>${escape(c.core_concept)}</p><p>費曼問題：${escape(c.feynman.question)}</p><ul>${c.feynman.pass_criteria.map((x) => `<li>${escape(x)}</li>`).join("")}</ul><p>${c.quiz.length} 道練習 · 教材、例子、常見誤解均已備妥</p></li>`).join("")}</ol>`;
    } else
      body =
        "<ul>" +
        [...new Set((Array.isArray(value) ? value : [value]).map(issue))]
          .map((x) => `<li>${escape(x)}</li>`)
          .join("") +
        "</ul>";
    // 有問題時直接打開，家長不用再點一次才看得到要修正什麼
    return `<details${passed ? "" : " open"}><summary>教材內容與檢查結果</summary>${body}</details>`;
  }
  L.CourseReport = { render, issue };
})(window);
