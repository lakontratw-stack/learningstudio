(function (g) {
  "use strict";
  g.LS.FeynmanEngine = {
    selfCheck(chunk, explanation, checked) {
      if (typeof explanation !== "string" || explanation.trim().length < 10)
        throw Error("請至少用 10 個字寫下自己的說明");
      if (
        !Array.isArray(checked) ||
        checked.length !== chunk.feynman.pass_criteria.length ||
        checked.some((x) => typeof x !== "boolean")
      )
        throw Error("自評項目不完整");
      const n = checked.filter(Boolean).length;
      return {
        result: n === checked.length ? "PASS" : "RETRY",
        mastery: Math.round((n / checked.length) * 100),
        retry_chunk: n === checked.length ? null : chunk.id,
        feedback:
          n === checked.length
            ? "你檢查過的每一項都做到了。"
            : "還有幾項沒做到：補充說明以後，再檢查一次。",
      };
    },
  };
})(window);
