(function (g) {
  "use strict";
  const LS = (g.LS = g.LS || {});
  const COURSE_MAX_CHARS = 2000000;
  const COURSE_MAX_FILE_BYTES = COURSE_MAX_CHARS * 3;
  const obj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  const str = (x) =>
    typeof x === "string" && x.trim().length > 0 && x.length <= 60000;
  // 識別碼不可與 JavaScript 物件內建名稱相同（例如 toString、valueOf），
  // 否則以識別碼查資料時會拿到內建函式。
  const id = (x) =>
    typeof x === "string" &&
    /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(x) &&
    !["__proto__", "prototype", "constructor"].includes(x) &&
    !(x in Object.prototype);
  const STUDENT_NAME_MAX = 20;
  function result(value, errors) {
    return errors.length
      ? { ok: false, errors }
      : { ok: true, value, errors: [] };
  }
  function studentName(x) {
    if (typeof x !== "string") throw Error("學生名字必須是文字");
    const name = x.normalize("NFC").trim().replace(/\s+/g, " ");
    if (!name) throw Error("請輸入學生名字");
    if (Array.from(name).length > STUDENT_NAME_MAX)
      throw Error("學生名字最多 " + STUDENT_NAME_MAX + " 個字");
    if (/[\u0000-\u001f\u007f]/.test(name))
      throw Error("學生名字不能包含控制字元");
    return name;
  }
  const nameKey = (name) =>
    String(name).normalize("NFKC").toLocaleLowerCase("zh-Hant");
  function parseJson(text) {
    return JSON.parse(text, (key, value) => {
      if (["__proto__", "prototype", "constructor"].includes(key)) {
        const error = Error("不允許的資料欄位：" + key);
        error.blocked = true;
        throw error;
      }
      return value;
    });
  }
  // ChatGPT 常在 JSON 前後加一句說明，或把整段包進程式碼區塊。
  // 依序嘗試：整段文字、整段外層程式碼區塊、其中每個程式碼區塊、第一個 { 到最後一個 }。
  // 前後多出的文字只會被略過，不會被執行。
  function jsonCandidates(text) {
    const t = text.trim();
    const list = [t];
    const whole = t.match(/^```[^\n]*\n([\s\S]*?)\n?```$/);
    if (whole) list.push(whole[1].trim());
    for (const m of t.matchAll(/```[^\n`]*\n([\s\S]*?)```/g))
      list.push(m[1].trim());
    const a = t.indexOf("{"),
      b = t.lastIndexOf("}");
    if (a >= 0 && b > a) list.push(t.slice(a, b + 1));
    return Array.from(new Set(list)).filter(Boolean);
  }
  // 在 ChatGPT 用回答下方的「複製」按鈕時，沒有放在程式碼框裡的 JSON 會被轉成 Markdown：
  // 每行結尾多一個「\」（換行記號）、行首的空白變成「&#x20;」、底線等符號前面多一個「\」。
  // 這些在 JSON 裡都不合法，所以只有原文讀不懂時才還原再讀；合法 JSON 的跳脫（\" \\ \n \u…）不動，
  // 還原後會變成引號或反斜線的實體也不動，避免改到 JSON 的結構。
  const NAMED_ENTITIES = { nbsp: " ", amp: "&", lt: "<", gt: ">" };
  function unescapeCopied(text) {
    return text
      .replace(/ /g, " ")
      .replace(/\\(\r?\n)/g, "$1")
      .replace(/&#x([0-9a-f]{1,6});|&#(\d{1,7});|&(nbsp|amp|lt|gt);/gi, (m, hex, dec, name) => {
        if (name) return NAMED_ENTITIES[name.toLowerCase()];
        const code = hex ? parseInt(hex, 16) : parseInt(dec, 10);
        if (code > 0x10ffff || code === 0x22 || code === 0x5c || (code < 0x20 && code !== 9 && code !== 10))
          return m;
        return String.fromCodePoint(code);
      })
      .replace(/\\(\\|[!#*+\-.<>[\]_`{}|~()=])/g, (m, c) => (c === "\\" ? m : c));
  }
  function parseCandidates(text) {
    if (typeof text !== "string" || text.length > COURSE_MAX_CHARS)
      throw Error("內容過長或不是文字");
    const values = [];
    let error = null;
    const tryAll = (source) => {
      for (const candidate of jsonCandidates(source)) {
        try {
          values.push(parseJson(candidate));
        } catch (e) {
          if (e.blocked) throw e;
          if (!error) error = e;
        }
      }
    };
    tryAll(text);
    if (!values.length) {
      const restored = unescapeCopied(text);
      if (restored !== text) tryAll(restored);
    }
    return { values, error };
  }
  function parse(text) {
    const { values, error } = parseCandidates(text);
    if (values.length) return values[0];
    throw error || Error("找不到可讀取的資料");
  }
  // 圖解（選填）：formula 算式、bars 比一比、parts 部分和整體、steps 先後順序、fork 共同原因。
  // 畫法在 js/visual.js。
  function validateVisual(v, path = "visual") {
    const e = [];
    const text = (x, n) => typeof x === "string" && x.trim().length > 0 && x.length <= n;
    const num = (x) => typeof x === "number" && Number.isFinite(x);
    if (!obj(v)) return [path + " 必須是物件"];
    const types = ["formula", "bars", "parts", "steps", "fork", "solid"];
    if (!types.includes(v.type)) e.push(path + ".type 必須是 " + types.join("、") + " 其中一種");
    if (v.title !== undefined && !text(v.title, 80)) e.push(path + ".title 必須是 1 至 80 字");
    if (v.caption !== undefined && !text(v.caption, 300))
      e.push(path + ".caption 必須是 1 至 300 字");
    if (v.unit !== undefined && !(typeof v.unit === "string" && v.unit.length <= 8))
      e.push(path + ".unit 最多 8 字");
    const items = (min, max, each) => {
      if (!Array.isArray(v.items) || v.items.length < min || v.items.length > max) {
        e.push(path + `.items 必須有 ${min} 至 ${max} 項`);
        return;
      }
      v.items.forEach((it, k) => {
        const p = path + ".items[" + k + "]";
        if (!obj(it)) {
          e.push(p + " 必須是物件");
          return;
        }
        if (!text(it.label, 24)) e.push(p + ".label 必須是 1 至 24 字");
        if (it.note !== undefined && !text(it.note, 60)) e.push(p + ".note 必須是 1 至 60 字");
        if (each) each(it, p);
      });
    };
    if (v.type === "formula") {
      if (!text(v.formula, 120)) e.push(path + ".formula 必須是 1 至 120 字");
    } else if (v.type === "bars") {
      items(1, 6, (it, p) => {
        if (!num(it.value) || it.value < 0 || it.value > 1e9) e.push(p + ".value 必須是 0 以上的數字");
      });
      if (v.max !== undefined && !(num(v.max) && v.max > 0)) e.push(path + ".max 必須是大於 0 的數字");
      if (v.marks !== undefined) {
        if (!Array.isArray(v.marks) || v.marks.length < 1 || v.marks.length > 2)
          e.push(path + ".marks 必須有 1 至 2 條參考線");
        else
          v.marks.forEach((m, k) => {
            if (!obj(m) || !num(m.value) || m.value < 0 || !text(m.label, 20))
              e.push(path + ".marks[" + k + "] 必須有 value（0 以上的數字）和 label（1 至 20 字）");
          });
      }
      if (v.average !== undefined && typeof v.average !== "boolean")
        e.push(path + ".average 必須是 true 或 false");
      if (v.cut !== undefined) {
        const values = Array.isArray(v.items) ? v.items.map((it) => (obj(it) ? it.value : NaN)) : [];
        if (!num(v.cut) || v.cut < 0 || !values.length || values.some((x) => !num(x) || x <= v.cut))
          e.push(path + ".cut 必須是比每個數值都小的數字");
      }
    } else if (v.type === "parts") {
      items(1, 6, (it, p) => {
        if (
          !num(it.part) ||
          !num(it.whole) ||
          it.whole <= 0 ||
          it.whole > 1e9 ||
          it.part < 0 ||
          it.part > it.whole
        )
          e.push(p + ".part、whole 必須是數字，而且 0 ≤ part ≤ whole");
      });
    } else if (v.type === "steps") items(2, 5);
    else if (v.type === "fork") {
      if (!text(v.from, 24)) e.push(path + ".from 必須是 1 至 24 字");
      if (!Array.isArray(v.to) || v.to.length < 2 || v.to.length > 3 || v.to.some((t) => !text(t, 24)))
        e.push(path + ".to 必須有 2 至 3 項，每項 1 至 24 字");
      if (v.between !== undefined && !text(v.between, 24)) e.push(path + ".between 必須是 1 至 24 字");
    } else if (v.type === "solid") {
      // 立體圖形：每種形狀有自己的尺寸；尺寸要寫就全部寫，不寫就用預設的比例
      const dims = {
        cube: ["edge"],
        cuboid: ["length", "width", "height"],
        prism: ["edge", "height"],
        pyramid: ["edge", "height"],
        cylinder: ["radius", "height"],
        cone: ["radius", "height"],
      };
      if (!Object.prototype.hasOwnProperty.call(dims, v.shape))
        e.push(path + ".shape 必須是 " + Object.keys(dims).join("、") + " 其中一種");
      else if (v.dims !== undefined) {
        const want = dims[v.shape];
        if (!obj(v.dims)) e.push(path + ".dims 必須是物件");
        else {
          const keys = Object.keys(v.dims);
          if (keys.some((k) => !want.includes(k)) || want.some((k) => !keys.includes(k)))
            e.push(path + ".dims 要剛好有 " + want.join("、"));
          want.forEach((k) => {
            if (keys.includes(k) && (!num(v.dims[k]) || v.dims[k] <= 0 || v.dims[k] > 10000))
              e.push(path + ".dims." + k + " 必須是大於 0、最多 10000 的數字");
          });
        }
      }
      if (v.net !== undefined && typeof v.net !== "boolean") e.push(path + ".net 必須是 true 或 false");
    }
    return e;
  }
  function validateCourse(d) {
    const e = [];
    const check = (v, p) => {
      if (!str(v)) e.push(p + " 必須是非空文字（最多 60000 字）");
    };
    if (!obj(d)) return result(null, ["課程必須是物件"]);
    try {
      if (JSON.stringify(d).length > COURSE_MAX_CHARS)
        return result(null, ["課程內容超過 200 萬字元限制"]);
    } catch (_) {
      return result(null, ["課程包含無法儲存的資料"]);
    }
    if (d.schema_version !== "1.0") e.push("schema_version 必須是 1.0");
    if (!obj(d.course)) e.push("缺少 course");
    else {
      ["title", "subject", "grade", "summary"].forEach((k) =>
        check(d.course[k], "course." + k),
      );
      if (!["A", "B", "C"].includes(d.course.learning_mode))
        e.push("course.learning_mode 必須是 A、B 或 C");
    }
    if (!Array.isArray(d.chunks) || !d.chunks.length || d.chunks.length > 100)
      e.push("chunks 必須包含 1 至 100 個區塊");
    const ids = new Set();
    (Array.isArray(d.chunks) ? d.chunks : []).slice(0, 101).forEach((c, i) => {
      const p = "chunks[" + i + "]";
      if (!obj(c)) {
        e.push(p + " 必須是物件");
        return;
      }
      if (!id(c.id) || ids.has(c.id)) e.push(p + ".id 無效或重複");
      ids.add(c.id);
      ["title", "core_concept", "lesson", "example", "interaction"].forEach(
        (k) => check(c[k], p + "." + k),
      );
      if (typeof c.analogy !== "string" || c.analogy.length > 60000)
        e.push(p + ".analogy 必須是文字，可留空");
      if (c.visual !== undefined) e.push(...validateVisual(c.visual, p + ".visual"));
      for (const [arr, path] of [
        [c.misconceptions, p + ".misconceptions"],
        [c.feynman && c.feynman.pass_criteria, p + ".feynman.pass_criteria"],
      ]) {
        if (
          !Array.isArray(arr) ||
          !arr.length ||
          arr.length > 30 ||
          arr.some((x) => !str(x))
        )
          e.push(path + " 必須包含 1 至 30 項非空文字");
      }
      check(c.feynman && c.feynman.question, p + ".feynman.question");
      if (!Array.isArray(c.quiz) || !c.quiz.length || c.quiz.length > 50)
        e.push(p + ".quiz 必須包含 1 至 50 題");
      const qids = new Set();
      (Array.isArray(c.quiz) ? c.quiz : []).slice(0, 51).forEach((q, j) => {
        const qp = p + ".quiz[" + j + "]";
        if (!obj(q)) {
          e.push(qp + " 必須是物件");
          return;
        }
        if (!id(q.id) || qids.has(q.id)) e.push(qp + ".id 無效或重複");
        qids.add(q.id);
        check(q.question, qp + ".question");
        check(q.explanation, qp + ".explanation");
        if (q.hint !== undefined && !(typeof q.hint === "string" && q.hint.trim() && q.hint.length <= 300))
          e.push(qp + ".hint 必須是 1 至 300 字");
        if (q.type === "multiple_choice") {
          if (
            !Array.isArray(q.options) ||
            q.options.length < 2 ||
            q.options.length > 10 ||
            q.options.some((x) => !str(x))
          )
            e.push(qp + ".options 必須有 2 至 10 個文字選項");
          if (
            !Number.isInteger(q.answer) ||
            !Array.isArray(q.options) ||
            q.answer < 0 ||
            q.answer >= q.options.length
          )
            e.push(qp + ".answer 必須是有效的零起算選項索引");
        } else if (q.type === "true_false") {
          if (typeof q.answer !== "boolean")
            e.push(qp + ".answer 必須為布林值");
        } else if (q.type === "short_answer") check(q.answer, qp + ".answer");
        else e.push(qp + ".type 不支援");
      });
    });
    if (!Array.isArray(d.learning_map) || d.learning_map.length !== ids.size)
      e.push("learning_map 必須完整對應所有區塊");
    else
      d.learning_map.forEach((m, i) => {
        if (
          !obj(m) ||
          !id(m.chunk_id) ||
          !d.chunks ||
          !d.chunks[i] ||
          m.chunk_id !== d.chunks[i].id
        )
          e.push("learning_map[" + i + "].chunk_id 必須依 chunks 順序且不重複");
        if (!m || !str(m.title))
          e.push("learning_map[" + i + "].title 缺少文字");
      });
    return result(d, e);
  }
  // 回答裡可能先有一小段格式範例，再有真正的課程：採用第一個能通過完整檢查的內容；
  // 都不通過時，回報「最像課程」（有 course 或 chunks 欄位）且錯誤最少的那一份，方便修正。
  function parseCourse(t) {
    try {
      const { values, error } = parseCandidates(t);
      if (!values.length) throw error || Error("找不到可讀取的資料");
      let best = null,
        bestScore = null;
      for (const value of values) {
        const r = validateCourse(value);
        if (r.ok) return r;
        const looksLikeCourse = obj(value) && ("course" in value || "chunks" in value);
        const score = [looksLikeCourse ? 0 : obj(value) ? 1 : 2, r.errors.length];
        if (
          !best ||
          score[0] < bestScore[0] ||
          (score[0] === bestScore[0] && score[1] < bestScore[1])
        ) {
          best = r;
          bestScore = score;
        }
      }
      return best;
    } catch (e) {
      return result(null, ["無法讀取課程：" + e.message]);
    }
  }
  // 把 **[FEEDBACK]**、`[FEEDBACK]`、\[FEEDBACK\]、【FEEDBACK】、[learning state] 等寫法統一。
  // 空白數量設上限，避免「[」後面接一大段空白時比對變得很慢。
  function normalizeTags(text) {
    return text.replace(
      /(?:\*\*|__|`)?\\?[[［【][ \t]{0,3}(\/?)[ \t]{0,3}(feedback|learning[ _]state)[ \t]{0,3}\\?[\]］】](?:\*\*|__|`)?/gi,
      (_, slash, name) =>
        "[" + slash + name.toUpperCase().replace(" ", "_") + "]",
    );
  }
  function block(text, name, stopTag) {
    const open = "[" + name + "]",
      close = "[/" + name + "]";
    const start = text.indexOf(open);
    if (start < 0) return null;
    const from = start + open.length;
    const endTag = text.indexOf(close, from);
    if (endTag >= 0)
      return {
        start,
        end: endTag + close.length,
        body: text.slice(from, endTag),
      };
    // 少了結尾標記時，讀到下一個區塊開頭或全文結尾。
    const next = text.indexOf(stopTag, from);
    const end = next >= 0 ? next : text.length;
    return { start, end, body: text.slice(from, end) };
  }
  const withoutFenceLines = (text) =>
    text
      .split(/\r?\n/)
      .filter((line) => !/^\s*```[^`]*$/.test(line))
      .join("\n")
      .trim();
  function parseFeedback(t, context = {}) {
    try {
      if (typeof t !== "string" || t.length > 200000) throw Error("回饋太長");
      const text = normalizeTags(t.trim());
      const tags = [
        "[FEEDBACK]",
        "[/FEEDBACK]",
        "[LEARNING_STATE]",
        "[/LEARNING_STATE]",
      ];
      if (tags.some((tag) => text.split(tag).length > 2))
        throw Error("回答裡有多組回饋，請只貼上最後一次的完整回答");
      const fb = block(text, "FEEDBACK", "[LEARNING_STATE]"),
        st = block(text, "LEARNING_STATE", "[FEEDBACK]");
      if (!fb || !st) throw Error("需要各一組完整 FEEDBACK 與 LEARNING_STATE");
      if (!(fb.end <= st.start || st.end <= fb.start))
        throw Error("FEEDBACK 與 LEARNING_STATE 不能互相包含");
      const feedback = withoutFenceLines(fb.body);
      if (!feedback) throw Error("FEEDBACK 沒有內容");
      const found = parseCandidates(st.body);
      if (!found.values.length)
        throw found.error || Error("LEARNING_STATE 沒有內容");
      if (new Set(found.values.map((v) => JSON.stringify(v))).size > 1)
        throw Error("LEARNING_STATE 裡有多組結果，請只保留一組");
      const s = found.values[0];
      if (obj(s) && typeof s.result === "string")
        s.result = s.result.trim().toUpperCase();
      if (
        !obj(s) ||
        !["PASS", "RETRY"].includes(s.result) ||
        !Number.isFinite(s.mastery) ||
        s.mastery < 0 ||
        s.mastery > 100
      )
        throw Error("result 或 mastery 無效");
      if (
        s.retry_chunk !== null &&
        !(
          s.result === "RETRY" &&
          (context.allowedChunks || []).includes(s.retry_chunk)
        )
      )
        throw Error("retry_chunk 不在本次允許範圍");
      return result({ ...s, feedback }, []);
    } catch (e) {
      return result(null, ["無法讀取回饋：" + e.message]);
    }
  }
  LS.Validator = {
    COURSE_MAX_CHARS,
    COURSE_MAX_FILE_BYTES,
    STUDENT_NAME_MAX,
    parseCourse,
    validateCourse,
    validateVisual,
    parseFeedback,
    parse,
    parseCandidates,
    studentName,
    nameKey,
    isId: id,
  };
})(window);
