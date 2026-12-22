(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  const FORMAT = "learning-studio-local-file";
  const VERSION = 1;
  const MAX_CHARS = 10000000;
  const MAX_FILE_BYTES = MAX_CHARS * 3;
  const obj = (value) =>
    value !== null && typeof value === "object" && !Array.isArray(value);
  const clone = (value) => JSON.parse(JSON.stringify(value));

  function parseJson(text) {
    if (typeof text !== "string" || text.length > MAX_CHARS)
      throw Error("檔案過大或不是文字檔。");
    try {
      return JSON.parse(text, (key, value) => {
        if (["__proto__", "prototype", "constructor"].includes(key))
          throw Error("檔案含有不允許的資料欄位。");
        return value;
      });
    } catch (error) {
      if (/不允許/.test(error.message)) throw error;
      throw Error("檔案不是有效的 JSON，可能已損壞。");
    }
  }

  function validateDescription(description) {
    if (typeof description !== "string" || !description.trim())
      throw Error("請輸入存檔描述，空白描述不會存檔。");
    if (description.trim().length > 300) throw Error("存檔描述最多 300 個字。");
    return description.trim();
  }

  function validateCategory(value, fallback, label) {
    const category = value === undefined ? fallback : value;
    if (
      typeof category !== "string" ||
      !category.trim() ||
      category.length > 60000
    )
      throw Error(`存檔${label}無效。`);
    if (category !== fallback) throw Error(`存檔${label}與課程內容不一致。`);
    return category;
  }

  function categories(value) {
    const course = value?.payload?.course?.course || {};
    return {
      subject: value?.subject || course.subject || "",
      grade: value?.grade || course.grade || "",
    };
  }

  function checkProgress(course, progress) {
    try {
      L.Storage.validateProgress(course, progress);
    } catch (error) {
      throw Error("學習進度無效：" + error.message.replace(/^資料備份無效：/, ""));
    }
  }

  function create(role, description, course, progress, student) {
    if (!["teacher", "student"].includes(role)) throw Error("存檔角色無效。");
    const checked = L.Validator.validateCourse(course);
    if (!checked.ok) throw Error("課程資料無效：" + checked.errors.join("\n"));
    const envelope = {
      format: FORMAT,
      format_version: VERSION,
      role,
      description: validateDescription(description),
      title: checked.value.course.title,
      subject: checked.value.course.subject,
      grade: checked.value.course.grade,
      saved_at: new Date().toISOString(),
      payload: { course: clone(checked.value) },
    };
    if (role === "student") {
      if (!obj(progress)) throw Error("尚無可存檔的學生學習進度。");
      checkProgress(checked.value, progress);
      if (student !== undefined)
        envelope.student = L.Validator.studentName(student);
      envelope.payload.progress = clone(progress);
    }
    return envelope;
  }

  function validate(value, expectedRole) {
    if (
      !obj(value) ||
      value.format !== FORMAT ||
      value.format_version !== VERSION
    )
      throw Error("不是支援的 Learning Studio 本機存檔格式。");
    if (!["teacher", "student"].includes(value.role))
      throw Error("存檔角色無效。");
    if (expectedRole && value.role !== expectedRole)
      throw Error(
        value.role === "teacher"
          ? "這是教師存檔（課程檔），請到家長專區的備課工作室讀取。"
          : "這是學生存檔，請到我的學習讀取。",
      );
    validateDescription(value.description);
    if (
      typeof value.saved_at !== "string" ||
      !Number.isFinite(Date.parse(value.saved_at))
    )
      throw Error("存檔日期無效。");
    if (!obj(value.payload)) throw Error("存檔缺少資料內容。");
    const checked = L.Validator.validateCourse(value.payload.course);
    if (!checked.ok)
      throw Error("存檔課程已損壞：" + checked.errors.join("\n"));
    if (value.title !== checked.value.course.title)
      throw Error("存檔標題與課程內容不一致。");
    const subject = validateCategory(
        value.subject,
        checked.value.course.subject,
        "科目",
      ),
      grade = validateCategory(value.grade, checked.value.course.grade, "年級");
    if (value.role === "student") {
      if (!obj(value.payload.progress)) throw Error("學生存檔缺少學習進度。");
      checkProgress(checked.value, value.payload.progress);
      if (value.student !== undefined) {
        let name;
        try {
          name = L.Validator.studentName(value.student);
        } catch (_) {
          throw Error("存檔的學生名字無效。");
        }
        if (name !== value.student) throw Error("存檔的學生名字無效。");
      }
    } else if ("progress" in value.payload) {
      throw Error("教師存檔不可包含學生進度。");
    } else if ("student" in value) {
      throw Error("教師存檔不可包含學生名字。");
    }
    const normalized = clone(value);
    normalized.subject = subject;
    normalized.grade = grade;
    return normalized;
  }

  function parse(text, expectedRole) {
    return validate(parseJson(text), expectedRole);
  }

  function serialize(value) {
    const text = JSON.stringify(validate(value));
    if (text.length > MAX_CHARS) throw Error("存檔內容超出大小限制。");
    return text;
  }

  function matches(value, query, filters = {}) {
    const category = categories(value);
    if (filters.subject && category.subject !== filters.subject) return false;
    if (filters.grade && category.grade !== filters.grade) return false;
    const terms = String(query || "")
      .trim()
      .toLocaleLowerCase("zh-Hant")
      .split(/\s+/)
      .filter(Boolean);
    if (!terms.length) return true;
    const haystack = [
      value.description,
      value.title,
      category.subject,
      category.grade,
      value.student || "",
      value.role === "teacher" ? "教師 老師 teacher" : "學生 student",
    ]
      .join(" ")
      .toLocaleLowerCase("zh-Hant");
    return terms.every((term) => haystack.includes(term));
  }

  function filename(value) {
    const safePart = (part, fallback) =>
      String(part || fallback)
        .normalize("NFKC")
        .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
        .replace(/\s+/g, "-")
        .slice(0, 36);
    const category = categories(value);
    const who =
      value.role === "student" && value.student
        ? `-${safePart(value.student, "學生")}`
        : "";
    return `${value.role === "teacher" ? "教師課程" : "學生進度"}${who}-${safePart(category.subject, "未分類科目")}-${safePart(category.grade, "未分類年級")}-${safePart(value.title, "未命名")}-${value.saved_at.slice(0, 10)}.learning-studio.json`;
  }

  // 把學生存檔讀進某位學生（options.studentId），或先新增一位學生（options.newStudentName）。
  // 書架上有完全相同的課程就直接使用；只有同名但內容不同（例如老師改過）時，
  // 會丟出 code = "TITLE_CONFLICT"，由畫面詢問後以 resolveConflict: "migrate" 再呼叫，
  // 把進度套用到書架上的版本。
  function importStudent(state, value, options = {}) {
    const record = validate(value, "student");
    const next = clone(state);
    let studentId = options.studentId;
    if (options.newStudentName)
      studentId = L.Profiles.add(next, options.newStudentName).id;
    if (!studentId || !next.students.some((st) => st.id === studentId))
      throw Error("請先選擇要讀入進度的學生。");
    const document = record.payload.course;
    const text = JSON.stringify(document);
    const same = next.courses.find(
      (course) => JSON.stringify(course.document) === text,
    );
    let course = same,
      progress = clone(record.payload.progress),
      migrated = false;
    // 舊版程式存的學生檔（沒有學生名字）：當時已全部完成的課程不因新增的「最後檢核」變回未完成。
    const total = document.chunks.length;
    if (
      !record.student &&
      progress.completed.length === total &&
      total % L.CheckpointEngine.GROUP !== 0 &&
      L.CheckpointEngine.isPosition(total, total)
    )
      progress.checkpoints[String(total)] = "PASS";
    if (!course) {
      const titled = next.courses
        .filter((c) => c.document.course.title === document.course.title)
        .sort((a, b) =>
          String(b.updatedAt || b.createdAt).localeCompare(
            String(a.updatedAt || a.createdAt),
          ),
        );
      if (titled.length) {
        if (options.resolveConflict !== "migrate") {
          const when = new Date(
            titled[0].updatedAt || titled[0].createdAt,
          ).toLocaleDateString("zh-TW");
          const error = Error(
            titled.length > 1
              ? `書架上有 ${titled.length} 門「${document.course.title}」，都和存檔裡的版本內容不同；會套用到最近修改的那一門（${when}）。`
              : `書架上的「${document.course.title}」和存檔裡的版本內容不同（可能老師修改過）。`,
          );
          error.code = "TITLE_CONFLICT";
          error.courseId = titled[0].id;
          throw error;
        }
        course = titled[0];
        progress = L.CourseEngine.migrateProgress(
          document,
          course.document,
          progress,
        );
        migrated = true;
      } else course = L.CourseEngine.add(next, document);
    }
    const map = next.progress[studentId] || (next.progress[studentId] = {});
    const previous = map[course.id] || null;
    map[course.id] = progress;
    next.currentStudent = studentId;
    next.students.find((st) => st.id === studentId).currentCourse = course.id;
    L.Storage.validate(next);
    return {
      state: next,
      courseId: course.id,
      studentId,
      updated: Boolean(same),
      migrated,
      replaced: previous ? { completed: previous.completed.length } : null,
    };
  }

  L.LocalFiles = {
    FORMAT,
    VERSION,
    MAX_CHARS,
    MAX_FILE_BYTES,
    create,
    validate,
    parse,
    serialize,
    matches,
    categories,
    filename,
    importStudent,
  };
})(typeof window !== "undefined" ? window : globalThis);
