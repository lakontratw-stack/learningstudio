(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 可列印的段考複習包：重點整理、練習題、單字表和單字練習，最後是答案（列印時從新的一頁開始）。
  // 純 HTML＋CSS，不含程式；★ 是孩子在 App 裡答錯過的題目、錯題本裡的字。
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
  const lines = (v) => esc(v).replace(/\n/g, "<br>");
  const LETTERS = "ABCDEFGHIJ";
  const NUMS = ["一", "二", "三", "四"];
  const WEEK = "日一二三四五六";
  const CHOICE_MAX = 20;
  const SPELL_MAX = 20;
  const star = '<span class="star" title="之前答錯過">★</span>';
  function dateText(d) {
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}（${WEEK[d.getDay()]}）`;
  }
  const shortDate = (d) => `${d.getMonth() + 1}/${d.getDate()}（${WEEK[d.getDay()]}）`;
  const fromKey = (k) => {
    const [y, m, d] = k.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  function examDate(exam) {
    if (!exam.date) return "";
    const [y, m, d] = exam.date.split("-").map(Number);
    return dateText(new Date(y, m - 1, d));
  }
  // 課程的題目
  function questionHTML(q, wrong) {
    const head = `<p class="qt">${wrong ? star : ""}${q.type === "true_false" ? '<span class="tf">（　　）</span>' : ""}${lines(q.question)}</p>`;
    if (q.type === "multiple_choice")
      return head + `<ol class="opts">${q.options.map((o, j) => `<li><span class="letter">(${LETTERS[j]})</span> ${esc(o)}</li>`).join("")}</ol>`;
    if (q.type === "short_answer") return head + '<div class="write"><span></span><span></span><span></span></div>';
    return head;
  }
  function answerText(q) {
    if (q.type === "multiple_choice") return `(${LETTERS[q.answer]}) ${esc(q.options[q.answer])}`;
    if (q.type === "true_false") return q.answer ? "○（對）" : "✕（錯）";
    return `參考答案：${lines(q.answer)}`;
  }
  // 單字選擇題：題型輪流（和單字練習卷一樣），用範圍裡全部的字當選項
  function vocabQuestions(words, random) {
    const V = L.Vocab;
    if (!V || words.length < 4) return [];
    const pool = words.map((w) => w.entry);
    const rotation = ["zh2en", "en2def", "cloze", "def2en"];
    const out = [];
    for (const w of words) {
      if (out.length >= CHOICE_MAX) break;
      let type = rotation[out.length % rotation.length];
      if (!V.usable(type, w.entry, pool, false)) type = V.usable("zh2en", w.entry, pool, false) ? "zh2en" : null;
      if (!type) continue;
      out.push({ w, q: V.makeQuestion(w.entry, type, pool, random) });
    }
    return out;
  }
  const HEADING = {
    en2def: "看單字，選出正確的解釋",
    zh2en: "看中文，選出正確的英文",
    cloze: "選出適合填入空格的單字",
    def2en: "看解釋，選出正確的單字",
  };
  function vocabPrompt(q) {
    if (q.type === "en2def") return `<strong class="en">${esc(q.word)}</strong>${q.pos ? ` <span class="pos">${esc(q.pos)}</span>` : ""}`;
    if (q.type === "zh2en") return `${esc(q.ask || q.zh)}${q.pos ? ` <span class="pos">${esc(q.pos)}</span>` : ""}`;
    if (q.type === "cloze") return `<span class="en">${esc(q.cloze.before)}<span class="blank"></span>${esc(q.cloze.after)}</span>`;
    return `<span class="en">${esc(q.clue || q.definition)}</span>`;
  }
  const RANK = { wrong: 0, new: 1, learning: 2, mastered: 3 };
  // 每天複習計畫（封面）：照剩下的天數，一天讀幾個重點、練幾個字，做完打勾。和 App 的「今天複習」用同一個排法（js/exam.js 的 plan）。
  function planHTML(sc, exam, date) {
    const p = L.Exam.plan(sc, exam, date);
    if (!p) return "";
    if (p.days === 0)
      return `<h2>今天考試</h2><p class="status">考前看一眼重點就好${p.glance.length ? `，特別是錯過題目的：${p.glance.map((x) => `${x.no}. ${esc(x.title)}`).join("、")}` : ""}。加油！</p>`;
    const rows = p.rows.filter((r) => !r.review);
    if (!rows.length) return `<h2>每天複習計畫</h2><p class="status">每個重點都讀懂了${sc.sets.length ? "，每個字也都熟了" : ""}！考前把錯過的題目再練一次。</p>`;
    const cDays = rows.filter((r) => r.concepts.length).length,
      wDays = rows.filter((r) => r.words.length).length;
    const hasC = cDays > 0,
      hasW = wDays > 0;
    const read = `讀 ${p.per} 個重點`,
      practice = `練 ${p.wordsPer} 個字`;
    // 每天讀幾個重點、練幾個字；其中一種比較早做完時說「前幾天」
    const each =
      hasC && hasW
        ? wDays < cDays
          ? `每天${read}，單字前 ${wDays} 天練完`
          : cDays < wDays
            ? `每天${practice}，重點前 ${cDays} 天讀完`
            : `每天${read}、${practice}`
        : `每天${hasC ? read : practice}`;
    const lead =
      p.days === null
        ? `還沒填考試日期，先${each}。`
        : p.days === 1
          ? `明天就考了：今天${[hasC ? `讀完剩下的 ${p.today.length} 個重點` : "", hasW ? `練 ${rows[0].words.length} 個字` : ""].filter(Boolean).join("、")}。`
          : `還有 ${p.days} 天：${each}${p.review ? "，考前一天總複習" : ""}。`;
    const cols = 1 + Number(hasC) + Number(hasW);
    const review = hasC ? `重點整理再看一遍，錯過的題目${hasW ? "和字" : ""}再練一次` : "單字表再看一遍，還沒熟的字再練一次";
    const body = p.rows
      .map((r) => {
        const day = `<td class="d">${shortDate(fromKey(r.key))}${r.offset === 0 ? "<small>今天</small>" : ""}</td>`;
        if (r.review) return `<tr class="review">${day}<td colspan="${cols - 1}"><b>總複習</b>：${review}</td><td class="ok"><span class="box"></span></td></tr>`;
        const cs = r.concepts
          .map((x) => `<span class="pc${x.readOn ? " is-read" : ""}"><span class="no">${x.no}</span>${esc(x.title)}${x.readOn ? "（讀懂了）" : ""}</span>`)
          .join("");
        const ws = r.words.map((w) => esc(w.entry.word)).join(", ");
        return `<tr>${day}${hasC ? `<td>${cs}</td>` : ""}${hasW ? `<td class="en">${ws}</td>` : ""}<td class="ok"><span class="box"></span></td></tr>`;
      })
      .join("");
    const more = [p.more.concepts ? `${p.more.concepts} 個重點` : "", p.more.words ? `${p.more.words} 個字` : ""].filter(Boolean).join("、");
    return `<h2>每天複習計畫</h2><p class="tip">${lead}做完就在「完成」打勾${hasC ? "；數字是「重點整理」的編號" : ""}。</p><table class="plan"><thead><tr><th class="d">日期</th>${hasC ? "<th>讀重點</th>" : ""}${hasW ? "<th>練單字</th>" : ""}<th class="ok">完成</th></tr></thead><tbody>${body}</tbody></table>${more ? `<p class="tip">還有 ${more}沒排進表格：讀完上面的，照這樣每天讀一點。</p>` : ""}`;
  }
  // 「怎麼用」：照有哪些部分寫
  function how(sc, plan) {
    const c = sc.courses.length > 0,
      w = sc.sets.length > 0;
    return [
      plan ? "照「每天複習計畫」一天讀一點，做完在「完成」打勾。" : "",
      c ? "讀「重點整理」：先看標題自己說說看，再讀重點和「小心這些錯誤想法」。" : "",
      c && w ? "做練習題和單字練習，★ 是之前答錯過的，多看一眼。" : c ? "做練習題，★ 是之前答錯過的題目，多看一眼。" : "看單字表、做單字練習，★ 是錯題本裡的字，多看一眼。",
      `翻到最後對答案；錯的${c ? "題目" : "字"}回到 App 的「段考複習」再練一次。`,
    ]
      .filter(Boolean)
      .map((x) => `<li>${x}</li>`)
      .join("");
  }
  function create(s, sid, exam, { date = new Date(), seed = Date.now() } = {}) {
    const E = L.Exam;
    const st = (s.students || []).find((x) => x.id === sid);
    if (!st) throw Error("找不到這位學生");
    const sc = E.scope(s, sid, exam);
    if (!sc.courses.length && !sc.sets.length) throw Error("這次段考的範圍是空的：課程或單字本可能已經刪掉了，請重新選範圍。");
    const parts = [];
    const num = () => NUMS[parts.length];
    const keyParts = [];
    // 一、重點整理
    if (sc.courses.length) {
      let no = 0;
      const body = sc.courses
        .map(
          (c) =>
            `<h3 class="course">${esc(c.subject)}｜${esc(c.title)}</h3>` +
            c.chunks
              .map((ch) => {
                no++;
                return `<article class="concept"><h4><span class="no">${no}</span>${esc(ch.title)}${ch.done ? "" : '<span class="tag">還沒在 App 裡學過</span>'}</h4><p class="core">${lines(ch.core)}</p>${ch.example ? `<p class="ex"><b>例子</b>${lines(ch.example)}</p>` : ""}${
                  ch.misconceptions.length ? `<div class="myth"><b>小心這些錯誤想法</b><ul>${ch.misconceptions.map((m) => `<li>${lines(m)}</li>`).join("")}</ul></div>` : ""
                }${ch.explanation ? `<div class="mine"><b>我寫過的說明</b><p>${lines(ch.explanation)}</p></div>` : ""}</article>`;
              })
              .join(""),
        )
        .join("");
      parts.push(`<section class="sheet"><h2 class="part">${num()}、重點整理</h2><p class="tip">先看標題，自己說說看是什麼意思，再讀下面的重點。</p>${body}</section>`);
      // 練習題
      let n = 0;
      const keys = [];
      const qs = sc.courses
        .map((c) => {
          const items = c.chunks.flatMap((ch) => ch.questions.map((x) => ({ ...x, chunk: ch.title })));
          if (!items.length) return "";
          const start = n + 1;
          const html = items
            .map((x) => {
              n++;
              keys.push(`<li value="${n}">${x.state === "wrong" ? star : ""}${answerText(x.q)}<small>${lines(x.q.explanation)}</small></li>`);
              return `<li class="q">${questionHTML(x.q, x.state === "wrong")}</li>`;
            })
            .join("");
          return `<h3 class="course">${esc(c.subject)}｜${esc(c.title)}</h3><ol class="qs" start="${start}">${html}</ol>`;
        })
        .join("");
      if (n) {
        const title = `${num()}、練習題`;
        parts.push(`<section class="sheet"><h2 class="part">${title}</h2><p class="tip">選擇題圈出答案；是非題對的畫 ○、錯的畫 ✕；★ 是之前在 App 裡答錯過的題目。</p>${qs}</section>`);
        keyParts.push(`<h2>${title}</h2><ol class="key">${keys.join("")}</ol>`);
      }
    }
    // 單字
    if (sc.sets.length) {
      const words = sc.sets.flatMap((x) => x.words);
      const sorted = words
        .map((w, i) => ({ w, i }))
        .sort((a, b) => RANK[a.w.status] - RANK[b.w.status] || a.i - b.i)
        .map((x) => x.w);
      const table = sc.sets
        .map(
          (set) =>
            `<h3 class="course">單字本｜${esc(set.title)}</h3><table class="words"><thead><tr><th>單字</th><th>中文</th><th>例句</th></tr></thead><tbody>${set.words
              .map(
                (w) =>
                  `<tr><td>${w.status === "wrong" ? star : ""}<strong class="en">${esc(w.entry.word)}</strong>${w.entry.pos ? ` <span class="pos">${esc(w.entry.pos)}</span>` : ""}</td><td>${esc(w.entry.zh)}</td><td>${w.entry.example ? `<span class="en">${esc(w.entry.example)}</span>${w.entry.example_zh ? `<br><small>${esc(w.entry.example_zh)}</small>` : ""}` : ""}</td></tr>`,
              )
              .join("")}</tbody></table>`,
        )
        .join("");
      const choices = vocabQuestions(sorted, L.Vocab.rng(seed));
      const spell = sorted.slice(0, SPELL_MAX);
      const title = `${num()}、單字`;
      parts.push(
        `<section class="sheet"><h2 class="part">${title}</h2><p class="tip">★ 是錯題本裡的字。先把表格的英文遮起來，看中文說說看。</p>${table}${
          choices.length
            ? `<h3 class="course">單字練習：選擇題</h3><ol class="qs">${choices
                .map((x) => `<li class="q"><p class="qt"><span class="kind">${HEADING[x.q.type]}</span><br>${vocabPrompt(x.q)}</p><ol class="opts">${x.q.options.map((o, j) => `<li><span class="letter">(${LETTERS[j]})</span> <span class="en">${esc(o)}</span></li>`).join("")}</ol></li>`)
                .join("")}</ol>`
            : ""
        }<h3 class="course">單字練習：寫出英文</h3><ol class="spell">${spell
          .map((w) => `<li class="s"><span>${esc(w.entry.zh)}${w.entry.pos ? ` <span class="pos">${esc(w.entry.pos)}</span>` : ""}</span><span class="line"></span></li>`)
          .join("")}</ol></section>`,
      );
      keyParts.push(
        `<h2>${title}</h2>${choices.length ? `<h3>選擇題</h3><ol class="key cols">${choices.map((x) => `<li>(${LETTERS[x.q.answer]}) <span class="en">${esc(x.q.options[x.q.answer])}</span></li>`).join("")}</ol>` : ""}<h3>寫出英文</h3><ol class="key cols">${spell
          .map((w) => `<li><span class="en">${esc(w.entry.word)}</span>（${esc(w.entry.zh)}）</li>`)
          .join("")}</ol>`,
      );
    }
    const t = sc.totals;
    const scopeList = [
      ...sc.courses.map((c) => `<li><b>${esc(c.subject)}</b>　${esc(c.title)}（${c.chunks.length} 個概念）</li>`),
      ...sc.sets.map((x) => `<li><b>單字本</b>　${esc(x.title)}（${x.words.length} 個字）</li>`),
    ].join("");
    const status = [
      t.concepts ? `概念學完 ${t.done} / ${t.concepts} 個` : "",
      t.read ? `複習了 ${t.read} / ${t.concepts} 個概念` : "",
      t.questions ? `之前答錯 ${t.wrong} 題` : "",
      t.words ? `熟練的字 ${t.mastered} / ${t.words} 個` : "",
    ]
      .filter(Boolean)
      .join("・");
    const when = examDate(exam);
    const plan = planHTML(sc, exam, date);
    return (
      '<!doctype html>\n<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      esc(exam.title) +
      "｜" +
      esc(st.name) +
      "的複習包</title><style>" +
      '@page{margin:14mm 12mm}*{box-sizing:border-box}body{margin:0;background:#f1f4f3;color:#182e2b;font-family:system-ui,-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;line-height:1.7;font-size:17px}main{max-width:900px;margin:auto;padding:28px}.sheet{background:#fff;border:1px solid #d0ded9;border-radius:12px;padding:clamp(18px,4vw,40px);margin-bottom:24px}h1{font-size:30px;margin:0 0 6px}h2{font-size:22px;border-bottom:2px solid #36715b;padding-bottom:6px;margin:0 0 12px}h3{font-size:18px;margin:22px 0 8px}h4{font-size:17px;margin:0 0 6px;display:flex;flex-wrap:wrap;align-items:baseline;gap:8px}.kicker{margin:0;color:#36715b;font-weight:700;letter-spacing:.08em}.meta{color:#53645f;margin:4px 0 0}.fill{display:flex;flex-wrap:wrap;gap:24px;margin-top:14px}.fill span{min-width:200px;border-bottom:1px solid #8aa39b;padding-bottom:2px}.cover h2{margin-top:26px}.scope{padding-left:22px}.status{background:#eef5f2;border-radius:8px;padding:8px 12px}.how{padding-left:22px}.tip{color:#41645c;font-size:15px;margin:0 0 10px}.course{color:#24564a;border-left:4px solid #36715b;padding-left:10px}.concept{border:1px solid #dbe6e2;border-radius:10px;padding:12px 16px;margin:10px 0;break-inside:avoid}.no{display:inline-grid;place-items:center;min-width:26px;height:26px;border-radius:50%;background:#36715b;color:#fff;font-size:14px}.tag{font-size:12px;font-weight:400;color:#8a5a0e;background:#fbefd2;border-radius:99px;padding:1px 8px}.core{margin:0 0 6px;font-weight:600}.ex,.myth,.mine{margin:6px 0 0;font-size:15px}.ex b,.myth b,.mine b{display:block;color:#53645f;font-size:13px}.myth ul{margin:2px 0 0;padding-left:20px}.mine{background:#f6f2e8;border-radius:8px;padding:6px 10px}.mine p{margin:0}.en{font-family:Georgia,"Times New Roman",serif}.pos{color:#6b7c77;font-size:.85em}.kind{color:#41645c;font-size:.8em;font-weight:700}.star{color:#d2522e;margin-right:4px}ol.qs{padding-left:28px}.q{margin:12px 0;break-inside:avoid}.qt{margin:0 0 6px}.tf{margin-right:4px}ol.opts{list-style:none;padding-left:4px;margin:0}ol.opts li{margin:3px 0}.letter{font-weight:700}.write span{display:block;border-bottom:1px solid #8aa39b;height:1.9em}.blank{display:inline-block;min-width:100px;height:1em;border-bottom:1px solid #182e2b;margin:0 4px;vertical-align:baseline}table.words{width:100%;border-collapse:collapse;font-size:15px}.words th,.words td{border-bottom:1px solid #dbe6e2;padding:6px 8px;text-align:left;vertical-align:top}.words th{color:#53645f;font-size:13px}.words tr{break-inside:avoid}ol.spell{padding-left:28px}.s{display:flex;gap:14px;align-items:flex-end;margin:12px 0;break-inside:avoid}.s .line{flex:1;border-bottom:1px solid #8aa39b;min-height:1.5em;max-width:320px}.answers h2{margin-top:24px}.key{padding-left:28px}.key li{margin:6px 0;break-inside:avoid}.key small{display:block;color:#53645f}.cols{columns:2}.note{color:#53645f;font-size:14px}table.plan{width:100%;border-collapse:collapse;font-size:15px;margin-top:4px}.plan th,.plan td{border:1px solid #c9d8d2;padding:6px 8px;text-align:left;vertical-align:top}.plan th{background:#eef5f2;color:#41645c;font-size:13px}.plan .d{width:84px;white-space:nowrap}.plan .d small{display:block;color:#36715b;font-weight:700}.plan .ok{width:52px;text-align:center}.plan .box{display:inline-block;width:18px;height:18px;border:1.5px solid #53645f;border-radius:4px;vertical-align:middle}.plan .pc{display:inline-flex;align-items:baseline;gap:4px;margin:0 12px 2px 0}.plan .pc .no{min-width:20px;height:20px;font-size:12px;align-self:center}.plan .pc.is-read{color:#6b7c77}.plan .review td{background:#f6f2e8}.plan tr{break-inside:avoid}@media(max-width:650px){main{padding:14px}.cols{columns:1}}@media print{body{background:#fff;font-size:12pt}main{padding:0;max-width:none}.sheet{border:0;border-radius:0;padding:0;margin:0 0 18pt}.part{break-before:page}.cover .part{break-before:auto}.answers{break-before:page}.note{display:none}.status{background:none;border:1px solid #c9d8d2}}' +
      '</style></head><body><main><section class="sheet cover"><p class="kicker">段考複習包</p><h1>' +
      esc(exam.title) +
      '</h1><p class="meta">' +
      esc(st.name) +
      (when ? ` · 考試日期：${esc(when)}` : "") +
      ` · 製作日期：${esc(dateText(date))}</p>` +
      '<div class="fill"><span>姓名：</span><span>複習日期：</span></div><h2>範圍</h2><ul class="scope">' +
      scopeList +
      "</ul>" +
      (status ? `<p class="status">在 App 裡的進度：${esc(status)}</p>` : "") +
      plan +
      `<h2>怎麼用</h2><ol class="how">${how(sc, plan.includes('class="plan"'))}</ol><p class="note">列印時，每個部分和答案都會從新的一頁開始。</p></section>` +
      parts.join("") +
      (keyParts.length ? `<section class="sheet answers"><h1>答案</h1>${keyParts.join("")}</section>` : "") +
      "</main></body></html>"
    );
  }
  function filename(exam, name) {
    const safe = (v) =>
      String(v || "")
        .replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g, "_")
        .replace(/[. ]+$/g, "")
        .slice(0, 60);
    return [safe(exam && exam.title) || "段考", safe(name)].filter(Boolean).join("-") + "-複習包.html";
  }
  L.ExamPack = { create, filename };
})(typeof window !== "undefined" ? window : globalThis);
