(function (g) {
  "use strict";
  const L = g.LS;
  const GROUP = 4;
  // 每完成 4 個概念做一次整合檢核；課程最後不滿 4 個的部分也要檢核
  // （至少 2 個概念才談得上「整合」，所以 1 節的課程不設檢核）。
  function isPosition(k, total) {
    return (
      Number.isInteger(k) &&
      Number.isInteger(total) &&
      k >= 1 &&
      k <= total &&
      (k % GROUP === 0 || (k === total && total >= 2))
    );
  }
  function positions(total) {
    const out = [];
    for (let k = 1; k <= total; k++) if (isPosition(k, total)) out.push(k);
    return out;
  }
  // 回傳檢核涵蓋的區塊範圍 [start, end)。最後一組若只剩 1 個新概念，
  // 就往前多帶 1 個，讓學生有兩個概念可以連結。
  function range(k) {
    if (k % GROUP === 0) return [k - GROUP, k];
    let start = Math.floor(k / GROUP) * GROUP;
    if (k - start < 2) start = Math.max(0, k - 2);
    return [start, k];
  }
  function pending(d, p) {
    if (!p) return null;
    const n = p.completed.length,
      total = d.chunks.length;
    if (n > 0 && isPosition(n, total) && p.checkpoints[String(n)] !== "PASS") {
      const [start, end] = range(n);
      return {
        key: String(n),
        chunks: d.chunks.slice(start, end),
        final: n === total,
      };
    }
    return null;
  }
  function submit(s, id, f) {
    const d = L.CourseEngine.get(s, id).document,
      p = L.CourseEngine.progress(s, id),
      gate = pending(d, p);
    if (!gate) throw Error("目前沒有待完成整合檢核");
    if (
      !f ||
      !["PASS", "RETRY"].includes(f.result) ||
      !Number.isFinite(f.mastery) ||
      f.mastery < 0 ||
      f.mastery > 100
    )
      throw Error("檢核回饋無效");
    if (f.result === "PASS") {
      p.checkpoints[gate.key] = "PASS";
      // 孩子寫的連連看說明也存進進度：家長看得到，整門課完成時會引用
      if (typeof f.note === "string" && f.note.trim()) {
        if (!p.checkpointNotes || typeof p.checkpointNotes !== "object") p.checkpointNotes = {};
        p.checkpointNotes[gate.key] = f.note.trim().slice(0, 60000);
      }
      if (p.completed.length < d.chunks.length)
        p.currentChunk = d.chunks[p.completed.length].id;
    }
    return p;
  }
  L.CheckpointEngine = { GROUP, isPosition, positions, pending, submit };
})(window);
