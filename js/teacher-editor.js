(function (g) {
  "use strict";
  const LS = (g.LS = g.LS || {});
  let sequence = 0;
  function humanError(text) {
    const labels = {
      course: "課程",
      title: "標題",
      subject: "科目",
      grade: "年級",
      summary: "摘要",
      learning_mode: "學習模式",
      core_concept: "核心概念",
      lesson: "教材內容",
      example: "範例",
      analogy: "比喻",
      interaction: "互動活動",
      misconceptions: "常見迷思",
      feynman: "費曼練習",
      pass_criteria: "通過標準",
      question: "題目",
      options: "選項",
      answer: "正確答案",
      explanation: "解說",
      learning_map: "學習地圖",
      chunk_id: "單元識別",
      id: "識別碼",
      type: "題型",
      schema_version: "資料版本",
      visual: "圖解",
      hint: "提示",
      items: "項目",
      formula: "算式",
      caption: "說明文字",
      unit: "單位",
      label: "名稱",
      value: "數值",
      part: "部分",
      whole: "整體",
      note: "備註",
      max: "最大值",
    };
    return text
      .replace(/chunks\[(\d+)\]/g, (_, i) => "第 " + (+i + 1) + " 節")
      .replace(/quiz\[(\d+)\]/g, (_, i) => "第 " + (+i + 1) + " 題")
      .replace(/[A-Za-z_]+/g, (word) => labels[word] || word)
      .replace(/\./g, "・")
      .replace("有效的零起算選項索引", "目前選項中的一個答案");
  }
  function render(container, doc, onApply, onCancel = () => {}) {
    const draft = JSON.parse(JSON.stringify(doc));
    const form = document.createElement("form");
    form.className = "card teacher-editor";
    form.noValidate = true;
    const readers = [];
    function node(tag, text, parent = form) {
      const el = document.createElement(tag);
      if (text !== undefined) el.textContent = text;
      parent.appendChild(el);
      return el;
    }
    node("h2", "調整備課教材");
    node(
      "p",
      "修改後按「套用修改並預覽」。未套用前，原本的教材不會改變；取消會放棄本次修改。",
    );
    function field(parent, label, target, key, kind = "text", choices) {
      const id = "teacher-field-" + ++sequence;
      node("label", label, parent).htmlFor = id;
      const input = node(
        kind === "select" ? "select" : kind === "text" ? "input" : "textarea",
        undefined,
        parent,
      );
      input.id = id;
      input.name = id;
      if (kind === "select")
        choices.forEach(([value, title]) => {
          const option = node("option", title, input);
          option.value = String(value);
        });
      if (input.tagName === "TEXTAREA") input.rows = kind === "list" ? 4 : 5;
      input.value =
        kind === "list" ? target[key].join("\n") : String(target[key]);
      readers.push(() => {
        target[key] =
          kind === "list"
            ? input.value
                .split(/\r?\n/)
                .map((s) => s.trim())
                .filter(Boolean)
            : input.value.trim();
      });
      return input;
    }
    field(form, "課程名稱", draft.course, "title");
    field(form, "科目", draft.course, "subject");
    field(form, "年級", draft.course, "grade");
    field(form, "學習模式", draft.course, "learning_mode", "select", [
      ["A", "故事模式"],
      ["B", "引導模式"],
      ["C", "概念模式"],
    ]);
    field(form, "課程摘要", draft.course, "summary", "area");
    draft.chunks.forEach((chunk, index) => {
      const section = node("details");
      section.open = index === 0;
      node("summary", "第 " + (index + 1) + " 節：" + chunk.title, section);
      [
        ["單元名稱", "title"],
        ["核心概念", "core_concept"],
        ["教材內容", "lesson"],
        ["範例", "example"],
        ["比喻（可留空）", "analogy"],
        ["互動活動", "interaction"],
      ].forEach(([label, key]) =>
        field(section, label, chunk, key, key === "title" ? "text" : "area"),
      );
      field(
        section,
        "常見迷思（每行一項，空白行會忽略）",
        chunk,
        "misconceptions",
        "list",
      );
      field(section, "費曼練習題目", chunk.feynman, "question", "area");
      field(
        section,
        "費曼通過標準（每行一項，空白行會忽略）",
        chunk.feynman,
        "pass_criteria",
        "list",
      );
      chunk.quiz.forEach((q, qi) => {
        const group = node("fieldset", undefined, section);
        node(
          "legend",
          "第 " +
            (qi + 1) +
            " 題・" +
            {
              multiple_choice: "選擇題",
              true_false: "是非題",
              short_answer: "簡答題",
            }[q.type],
          group,
        );
        field(group, "題目", q, "question", "area");
        if (q.type === "multiple_choice") {
          const options = field(
            group,
            "選項（每行一項；調整順序後請重新確認正確答案）",
            q,
            "options",
            "list",
          );
          const answer = field(
            group,
            "正確答案",
            q,
            "answer",
            "select",
            q.options.map((t, i) => [i, i + 1 + ". " + t]),
          );
          options.addEventListener("input", () => {
            const previous = answer.value;
            answer.replaceChildren();
            options.value
              .split(/\r?\n/)
              .map((s) => s.trim())
              .filter(Boolean)
              .forEach((t, i) => {
                const opt = node("option", i + 1 + ". " + t, answer);
                opt.value = i;
              });
            answer.value = previous;
          });
          readers.push(() => {
            q.answer = answer.value === "" ? -1 : Number(answer.value);
          });
        } else if (q.type === "true_false") {
          const answer = field(group, "正確答案", q, "answer", "select", [
            [true, "正確"],
            [false, "錯誤"],
          ]);
          readers.push(() => {
            q.answer = answer.value === "true";
          });
        } else field(group, "參考答案", q, "answer", "area");
        field(group, "答案解說", q, "explanation", "area");
      });
    });
    const errors = node("div");
    errors.setAttribute("role", "alert");
    errors.tabIndex = -1;
    const actions = node("div");
    actions.className = "actions";
    const apply = node("button", "套用修改並預覽", actions);
    apply.type = "submit";
    const cancel = node("button", "取消修改", actions);
    cancel.type = "button";
    cancel.className = "secondary";
    cancel.addEventListener("click", () => {
      form.remove();
      onCancel();
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      readers.forEach((read) => read());
      draft.learning_map.forEach((entry, i) => {
        entry.title = draft.chunks[i].title;
      });
      const result = LS.Validator.validateCourse(draft);
      errors.replaceChildren();
      if (!result.ok) {
        errors.className = "error";
        node(
          "p",
          "尚未套用修改，請修正以下內容。你輸入的文字仍保留在表單中。",
          errors,
        );
        const list = node("ul", undefined, errors);
        result.errors.forEach((error) => node("li", humanError(error), list));
        errors.focus();
        return;
      }
      try {
        onApply(JSON.parse(JSON.stringify(result.value)));
        form.remove();
      } catch (error) {
        errors.className = "error";
        errors.textContent =
          "無法套用修改：" + error.message + "。本次輸入仍保留，請再試一次。";
        errors.focus();
      }
    });
    container.appendChild(form);
    form.querySelector("input").focus();
    return form;
  }
  LS.TeacherEditor = { render };
})(typeof window !== "undefined" ? window : globalThis);
