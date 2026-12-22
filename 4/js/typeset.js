// 中文換行：瀏覽器預設可以在任何兩個中文字之間換行，「比例」「平均數」這種詞會被拆到兩行。
// 這裡用 Intl.Segmenter 找出詞的界線，在詞與詞之間加上 <wbr>（不改變文字內容），
// 再配合樣式表的 word-break: keep-all，只在詞與詞之間、標點後面換行。
// 不支援 Intl.Segmenter 的瀏覽器維持原本的換行方式。
(function (root) {
  "use strict";
  const L = (root.LS = root.LS || {});
  let segmenter = null;
  try {
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function")
      segmenter = new Intl.Segmenter("zh-Hant", { granularity: "word" });
  } catch (_) {
    segmenter = null;
  }
  const HAN = /[㐀-䶿一-鿿豈-﫿]/;
  const HAN_START = /^[㐀-䶿一-鿿豈-﫿]/;
  const HAN_END = /[㐀-䶿一-鿿豈-﫿]$/;
  // 不放在行首的標點、不放在行尾的標點
  const CLOSE = /^[，。、；：？！」』）》〉】〕…—．・·,.;:?!)\]}%％℃°]/;
  const OPEN = /[「『（《〈【〔(\[{]$/;
  // 常接在詞後面的字（「平均｜數」「極端｜值」）：不和前面的詞分開
  const SUFFIX = /^[數值率性化度量者們式法圖表線點角形邊積]$/;
  // 常放在詞前面的字（「每｜一份」「第｜三」）：不和後面的詞分開
  const PREFIX = /^[每第各這那哪某該此約共不沒未別上下]$/;
  // 動詞後面的趨向補語（「連｜起來」「串｜起來」「連｜在一起」）：和前面的單字黏在一起
  const COMPLEMENT = /^(起來|下來|出來|進來|回來|過來|上來|下去|出去|進去|回去|過去|在一起|起)/;
  // 字典沒收、但不該拆開的詞
  const TERMS = [
    "小老師",
    "平均數",
    "中位數",
    "眾數",
    "百分比",
    "長條圖",
    "折線圖",
    "圓形圖",
    "極端值",
    "判讀",
    "錯題本",
    "單字本",
    "單字表",
    "復原碼",
    "連連看",
    "說說",
  ];
  // 把文字切成片段，片段之間可以換行；不需要切的時候回傳 null
  function pieces(text) {
    // 很短的字（名字、按鈕上的兩三個字）不必切
    if (!segmenter || typeof text !== "string" || text.length < 6 || !HAN.test(text))
      return null;
    // 專有名詞內部不換行
    const glued = new Set();
    for (const t of TERMS) {
      let at = text.indexOf(t);
      while (at >= 0) {
        for (let k = at + 1; k < at + t.length; k++) glued.add(k);
        at = text.indexOf(t, at + t.length);
      }
    }
    const segs = Array.from(segmenter.segment(text));
    if (segs.length < 2) return null;
    const out = [];
    let buf = segs[0].segment;
    for (let i = 1; i < segs.length; i++) {
      const prev = segs[i - 1].segment,
        cur = segs[i].segment,
        at = segs[i].index;
      const breakable =
        !glued.has(at) &&
        // 空白本來就可以換行
        !/\s$/.test(prev) &&
        !/^\s/.test(cur) &&
        !CLOSE.test(cur) &&
        !OPEN.test(prev) &&
        // 數字和前後的字黏在一起（「3 個」「40%」「10月」）
        !(/[0-9０-９]$/.test(prev) && !/^\s/.test(cur)) &&
        !(/^[0-9０-９]/.test(cur) && HAN_END.test(prev)) &&
        // 兩個單字詞連在一起多半是一個詞（「判｜讀」）
        !(prev.length === 1 && cur.length === 1 && HAN.test(prev) && HAN.test(cur)) &&
        !(SUFFIX.test(cur) && HAN_END.test(prev)) &&
        !(PREFIX.test(prev) && HAN_START.test(cur)) &&
        // 否定詞和後面的字黏在一起（「還不｜夠」「尚未｜解決」「還｜不懂」）
        !(/[不沒未]$/.test(prev) && HAN_START.test(cur)) &&
        !(prev.length === 1 && HAN.test(prev) && /^[不沒未別]/.test(cur)) &&
        !(prev.length === 1 && HAN.test(prev) && COMPLEMENT.test(cur)) &&
        // 單獨一個字、後面緊接著標點（「比較｜高｜。」「不同｜時｜，」）：跟著前面的詞
        !(cur.length === 1 && HAN.test(cur) && i + 1 < segs.length && CLOSE.test(segs[i + 1].segment)) &&
        // 至少一邊是中文（英文單字之間本來就以空白換行）
        (HAN_END.test(prev) || HAN_START.test(cur) || /[，。、；：？！」』）》]$/.test(prev));
      if (breakable) {
        out.push(buf);
        buf = cur;
      } else buf += cur;
    }
    out.push(buf);
    return out.length > 1 ? out : null;
  }

  // ---------- 套用到畫面（只在瀏覽器裡） ----------
  const SKIP = new Set([
    "SCRIPT",
    "STYLE",
    "TEXTAREA",
    "INPUT",
    "SELECT",
    "OPTION",
    "CODE",
    "PRE",
    "KBD",
    "SVG",
    "MATH",
    "NOSCRIPT",
    "TITLE",
  ]);
  const done = typeof WeakSet === "function" ? new WeakSet() : null;
  function skipped(el, stop) {
    for (let n = el; n && n !== stop; n = n.parentNode) {
      if (n.nodeType !== 1) continue;
      if (SKIP.has(n.nodeName.toUpperCase())) return true;
      if (n.isContentEditable) return true;
      const lang = n.getAttribute("lang");
      if (lang && !/^zh/i.test(lang)) return true;
      if (n.classList && n.classList.contains("no-seg")) return true;
    }
    return false;
  }
  // 算式：數字和運算符號之間的空白不換行
  const MATH = /[0-9０-９][0-9０-９.%％]*(?:[ \u00a0]*[＝=÷×＋+－−\-／/＜＞<>≦≧≤≥][ \u00a0]*[0-9０-９][0-9０-９.%％]*)+/g;
  function addText(frag, doc, text) {
    const parts = pieces(text) || [text];
    parts.forEach((p, i) => {
      if (i) frag.appendChild(doc.createElement("wbr"));
      const t = doc.createTextNode(p);
      if (done) done.add(t);
      frag.appendChild(t);
    });
  }
  function splitNode(node) {
    if (done && done.has(node)) return;
    const text = node.nodeValue;
    const maths = Array.from(text.matchAll(MATH)).filter((m) => /\s/.test(m[0]) && m[0].length <= 28);
    const parts = pieces(text);
    if (!parts && !maths.length) {
      if (done) done.add(node);
      return;
    }
    const doc = node.ownerDocument;
    const frag = doc.createDocumentFragment();
    let at = 0;
    for (const m of maths) {
      if (m.index > at) addText(frag, doc, text.slice(at, m.index));
      const span = doc.createElement("span");
      span.className = "nw";
      const t = doc.createTextNode(m[0]);
      if (done) done.add(t);
      span.appendChild(t);
      frag.appendChild(span);
      at = m.index + m[0].length;
    }
    if (at < text.length) addText(frag, doc, text.slice(at));
    node.parentNode.replaceChild(frag, node);
  }
  function apply(rootEl) {
    if (!segmenter || !rootEl) return;
    if (rootEl.nodeType === 3) {
      if (rootEl.parentNode && !skipped(rootEl.parentNode, null)) splitNode(rootEl);
      return;
    }
    if (rootEl.nodeType !== 1 || skipped(rootEl, null)) return;
    const doc = rootEl.ownerDocument;
    const walker = doc.createTreeWalker(rootEl, 4 /* NodeFilter.SHOW_TEXT */);
    const list = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode())
      if (n.nodeValue.length > 1 && !(done && done.has(n)) && (HAN.test(n.nodeValue) || /\d\s*[＝=÷×]/.test(n.nodeValue))) list.push(n);
    for (const n of list) if (!skipped(n.parentNode, rootEl)) splitNode(n);
  }
  // 監看一個區塊：內容換掉時自動處理新的文字
  function watch(rootEl) {
    if (!segmenter || !rootEl || typeof MutationObserver !== "function") return null;
    const doc = rootEl.ownerDocument;
    doc.documentElement.classList.add("zh-seg");
    apply(rootEl);
    const observer = new MutationObserver((records) => {
      for (const r of records)
        for (const n of r.addedNodes) if (n.parentNode && rootEl.contains(n)) apply(n);
      // 這裡自己加上的 <wbr> 不必再處理一次
      observer.takeRecords();
    });
    observer.observe(rootEl, { childList: true, subtree: true });
    return observer;
  }
  L.Typeset = { supported: Boolean(segmenter), pieces, apply, watch, MATH };
})(typeof window !== "undefined" ? window : globalThis);
