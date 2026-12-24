(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  const esc = (v) =>
    String(v == null ? "" : v).replace(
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
  const LETTERS = ["A", "B", "C", "D"];
  // 可列印的單字練習卷：第一部分選擇題（題型輪流），第二部分拼字，最後一頁是答案。
  // 純 HTML＋CSS，不含程式，雙擊即可開啟列印。seed 相同時題目與答案相同。
  function create(set, { seed = Date.now(), date = new Date() } = {}) {
    if (!set || !set.document || !Array.isArray(set.document.words) || !set.document.words.length)
      throw Error("沒有可匯出的單字");
    const V = L.Vocab;
    const doc = set.document;
    const random = V.rng(seed);
    const words = doc.words;
    const rotation = ["en2def", "zh2en", "cloze", "def2en"];
    const choices = words.map((w, i) => {
      let type = rotation[i % rotation.length];
      if (!V.usable(type, w, words, false)) type = V.usable("zh2en", w, words, false) ? "zh2en" : "spell";
      return type === "spell" ? null : V.makeQuestion(w, type, words, random);
    }).filter(Boolean);
    const spelling = V.rng(seed + 1);
    const spell = words
      .map((w) => ({ w, r: spelling() }))
      .sort((a, b) => a.r - b.r)
      .map((x) => x.w);
    const prompt = (q) => {
      if (q.type === "en2def")
        return `<strong class="en">${esc(q.word)}</strong>${q.pos ? ` <span class="pos">${esc(q.pos)}</span>` : ""}`;
      if (q.type === "zh2en")
        return `${esc(q.ask || q.zh)}${q.pos ? ` <span class="pos">${esc(q.pos)}</span>` : ""}`;
      if (q.type === "cloze")
        return `<span class="en">${esc(q.cloze.before)}<span class="blank"></span>${esc(q.cloze.after)}</span>`;
      return `<span class="en">${esc(q.clue || q.definition)}</span>`;
    };
    const heading = {
      en2def: "看單字，選出正確的解釋",
      zh2en: "看中文，選出正確的英文",
      cloze: "選出適合填入空格的單字",
      def2en: "看解釋，選出正確的單字",
    };
    const items = choices
      .map(
        (q, i) =>
          `<li class="q"><p><span class="kind">${heading[q.type]}</span><br>${prompt(q)}</p><ol class="opts">${q.options
            .map((o, j) => `<li><span class="letter">(${LETTERS[j]})</span> <span class="en">${esc(o)}</span></li>`)
            .join("")}</ol></li>`,
      )
      .join("");
    const spellItems = spell
      .map(
        (w) =>
          `<li class="s"><span>${esc(w.zh)}${w.pos ? ` <span class="pos">${esc(w.pos)}</span>` : ""}</span><span class="line"></span></li>`,
      )
      .join("");
    const key = choices
      .map((q, i) => `<li>${i + 1}. (${LETTERS[q.answer]}) <span class="en">${esc(q.options[q.answer])}</span></li>`)
      .join("");
    const spellKey = spell
      .map((w, i) => `<li>${i + 1}. <span class="en">${esc(w.word)}</span>（${esc(w.zh)}）</li>`)
      .join("");
    const today = `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
    return (
      '<!doctype html>\n<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      esc(doc.set.title) +
      "｜單字練習卷</title><style>" +
      '*{box-sizing:border-box}body{margin:0;background:#f1f4f3;color:#182e2b;font-family:system-ui,-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;line-height:1.7;font-size:17px}main{max-width:900px;margin:auto;padding:28px}.sheet{background:#fff;border:1px solid #d0ded9;border-radius:12px;padding:clamp(18px,4vw,40px);margin-bottom:24px}h1{font-size:28px;margin:0 0 6px}h2{font-size:21px;border-bottom:2px solid #36715b;padding-bottom:6px;margin-top:28px}.meta{color:#53645f}.fill{display:flex;flex-wrap:wrap;gap:24px;margin-top:14px}.fill span{min-width:170px;border-bottom:1px solid #8aa39b;padding-bottom:2px}.en{font-family:Georgia,"Times New Roman",serif}.pos{color:#6b7c77;font-size:.85em}.kind{color:#41645c;font-size:.8em;font-weight:700}ol.qs{padding-left:26px}.q{margin:14px 0;break-inside:avoid}.q p{margin:0 0 6px}ol.opts{list-style:none;padding-left:4px;margin:0}ol.opts li{margin:3px 0}.letter{font-weight:700}.blank{display:inline-block;min-width:100px;height:1em;border-bottom:1px solid #182e2b;margin:0 4px;vertical-align:baseline}ol.spell{padding-left:26px}.s{display:flex;gap:14px;align-items:flex-end;margin:12px 0;break-inside:avoid}.s .line{flex:1;border-bottom:1px solid #8aa39b;min-height:1.5em;max-width:320px}.answers ol{columns:2;padding-left:22px}.note{color:#53645f;font-size:14px}@media(max-width:650px){main{padding:14px}.answers ol{columns:1}}@media print{body{background:#fff;font-size:12pt}main{padding:0;max-width:none}.sheet{border:0;border-radius:0;padding:0}.answers{break-before:page}.note{display:none}}' +
      '</style></head><body><main><section class="sheet"><h1>' +
      esc(doc.set.title) +
      '｜單字練習卷</h1><p class="meta">' +
      esc(doc.set.grade) +
      " · " +
      words.length +
      " 個單字 · " +
      today +
      '</p><div class="fill"><span>姓名：</span><span>日期：</span><span>得分：</span></div><p class="note">列印時答案會在另一頁。</p><h2>一、選擇題</h2><ol class="qs">' +
      items +
      '</ol><h2>二、拼字：寫出英文單字</h2><ol class="spell">' +
      spellItems +
      '</ol></section><section class="sheet answers"><h1>答案</h1><h2>一、選擇題</h2><ol>' +
      key +
      "</ol><h2>二、拼字</h2><ol>" +
      spellKey +
      "</ol></section></main></body></html>"
    );
  }
  function filename(set) {
    const title =
      String((set && set.document && set.document.set.title) || "單字")
        .replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g, "_")
        .replace(/[. ]+$/g, "")
        .slice(0, 80) || "單字";
    return title + "-單字練習卷.html";
  }
  L.VocabExport = { create, filename };
})(typeof window !== "undefined" ? window : globalThis);
