(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 選考法的畫面（規則在 js/word-test.js，樣子在 css/word-test.css）：
  // 四張卡站在階梯上，每一張都用同一個字（孩子自己學過的字）示範這一種怎麼考；底下的平台是「綜合練習」。
  // 看英文解釋那一張有兩顆按鈕：選單字、拼單字。
  // 考完以後，同一座階梯縮小放在結果頁：這批字哪一種考過了、對幾題，點一格就拿同一批字換那一種考法。
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  // 紅筆圈起來的答案
  const ring = '<svg class="wq-ring" viewBox="0 0 100 40" preserveAspectRatio="none"><path pathLength="1" d="M63 4.5C38 -.5 5 5 3.5 19.5C2 34 31 38.5 55 37C80 35.4 98 29 96.8 17.5C95.6 6.5 70 2.5 44 5.5"/></svg>';
  const waves = '<svg class="wq-waves" viewBox="0 0 40 60"><path d="M6 21q6 9 0 18"/><path d="M15 13q12 17 0 34"/><path d="M25 5q18 25 0 50"/></svg>';
  const pen = '<svg class="wq-pen" viewBox="0 0 60 60"><path class="b" d="M9 51 13 37 41 9q3-3 6 0l4 4q3 3 0 6L23 47Z"/><path d="M13 37 23 47M36 14 46 24"/><path class="t" d="M9 51l2.4-8 5.6 5.6Z"/></svg>';
  const options = (o, lang) => `<span class="wq-a" lang="${lang}">${o.list.map((x, i) => (i === o.answer ? `<i class="is-it">${esc(x)}${ring}</i>` : `<i>${esc(x)}</i>`)).join("")}</span>`;
  const voice = () => `<span class="wq-voice">${L.Art.mascot("hello")}${waves}</span>`;
  // 英文字的長度不一樣，字級跟著調，放得進卡片
  const fit = (w, n = 7.6) => Math.max(0.6, Math.min(1, n / Array.from(String(w)).length)).toFixed(2);
  const letters = (word, done) => Array.from(word).map((c, i) => `<b class="${i < done ? "is-in" : "is-on"}" style="--k:${Math.max(0, i - done)}">${esc(c)}</b>`).join("");
  const ART = {
    en2zh: (x) => `<b class="wq-word" lang="en" style="--fit:${fit(x.word)}">${esc(x.word)}</b>${options(x.inZh, "zh-Hant")}`,
    zh2en: (x) => `<b class="wq-word is-zh" lang="zh-Hant">${esc(x.zh)}</b>${options(x.inEn, "en")}`,
    // 英英字典撕下來的一角：解釋寫在上面，字一格一格填
    def: (x) => `<span class="wq-def${x.def.length > 56 ? " is-long" : ""}" lang="en">${esc(x.def)}</span><span class="wq-cells" lang="en" style="--n:${Array.from(x.word).length}">${letters(x.word, 1)}</span>`,
    spell: (x) => `${voice()}<span class="wq-paper" lang="en" style="--fit:${fit(x.word, 5.4)}"><span class="wq-ink">${letters(x.word, Math.max(2, Math.ceil(Array.from(x.word).length * 0.55)))}${pen}</span></span>`,
  };
  // 一句話從逗號後面換行，不會把一個詞拆成兩行
  const lines = (t) => String(t).split(/(?<=，)/).map((x) => `<span>${esc(x)}</span>`).join("");
  const go = () => `<span class="wq-go">${L.Art.icon("arrow")}</span>`;
  const stop = '<i class="wq-stop">。</i>'; // 看不到的句點：念出來的時候，名字和說明中間才會停一下
  // 階梯（data-read：按「念給我聽」會念到，不認得字的孩子也知道每一張是什麼）：x 是示範的字（L.WordTest.example），voice 是這台裝置有沒有英文語音，auto 是平台上要不要放「幫我選」
  function stage(x, { voice: hasVoice = true, auto = false } = {}) {
    const T = L.WordTest;
    const cards = T.GROUPS.map((q, i) => {
      const art = `<span class="wq-art" aria-hidden="true">${ART[q.id](x)}</span>`;
      // 一張卡兩種考法：卡片本身不是按鈕，裡面兩顆才是（按到圖就當作選單字）
      if (q.modes.length > 1)
        return `<div class="wq-card is-${q.id}" style="--i:${i}" data-two="${q.modes[0]}">${art}<span class="wq-text"><b data-read>${q.name}</b><span class="wq-two">${q.modes.map((id) => `<button type="button" data-read data-test="${id}" aria-label="${T.mode(id).name}">${T.mode(id).short}</button>`).join("")}</span></span></div>`;
      const m = T.mode(q.modes[0]);
      const off = m.voice && !hasVoice;
      return `<button type="button" data-read class="wq-card is-${q.id}${off ? " is-off" : ""}" style="--i:${i}" data-test="${m.id}"${off ? ' aria-disabled="true"' : ""}>${art}<span class="wq-text"><b>${m.name}${stop}</b><small>${lines(off ? "這台裝置沒有英文語音" : m.line)}</small>${off ? "" : go()}</span></button>`;
    }).join("");
    const mix = T.mode("mix");
    const deck = [["en2zh", '<b lang="en">Aa</b>'], ["zh2en", '<b lang="zh-Hant">中</b>'], ["def", L.Art.icon("book")], ["spell", L.Art.icon("ear")]];
    const help = auto ? `<button type="button" data-read class="wq-auto" data-test="auto">${L.Art.mascot("hello")}<span class="wq-text"><b>${T.mode("auto").name}${stop}</b><small>${lines(T.mode("auto").line)}</small></span>${go()}</button>` : "";
    return `<div class="wq-stage${auto ? " has-auto" : ""}">${cards}<button type="button" data-read class="wq-mix" data-test="mix"><span class="wq-text"><b>${mix.name}${stop}</b><small>${lines(hasVoice ? mix.line : "沒有英文語音，先不考聽英拼字")}</small></span><span class="wq-deck" aria-hidden="true">${deck.map(([id, inner], i) => `<i class="is-${id}${id === "spell" && !hasVoice ? " is-off" : ""}" style="--d:${i}">${inner}</i>`).join("")}</span>${go()}</button>${help}</div>`;
  }
  // 選哪些字、一次幾個。勾選的字（pick）全部都考，不問幾個
  function picker(list, source, size, ids = { source: "wq-source", size: "wq-size" }) {
    const opt = (x) => `<option value="${esc(x.id)}"${x.id === source ? " selected" : ""}>${esc(x.name)}（${x.n}）</option>`;
    const picked = list.filter((x) => x.id === "pick"),
      mine = list.filter((x) => !x.book && x.id !== "pick"),
      books = list.filter((x) => x.book);
    const group = (name, rows) => (rows.length ? `<optgroup label="${name}">${rows.map(opt).join("")}</optgroup>` : "");
    const sizes = L.WordTest.SIZES.map((v) => `<option value="${v}"${String(v) === String(size) ? " selected" : ""}>${v === "all" ? "一次全部" : `每次 ${v} 個字`}</option>`).join("");
    return `<div class="wq-pick"><select id="${ids.source}" aria-label="哪些字">${picked.map(opt).join("")}${group("學過的", mine)}${group("單字本", books)}</select><select id="${ids.size}" aria-label="一次幾個字"${source === "pick" ? " hidden" : ""}>${sizes}</select></div>`;
  }
  // 結果頁的小階梯。marks：{ 考法: { n, right } }；at 是剛剛考的那一種（綜合練習、幫我選沒有）；next 是建議的下一種
  function steps(marks, { at = null, next = null, voice: hasVoice = true, n = 0, fresh = false } = {}) {
    const T = L.WordTest;
    const spot = T.GROUPS.findIndex((q) => q.modes.includes(at));
    const row = T.GROUPS.map((q, i) => {
      const two = q.modes.length > 1;
      const mark = (id) => (marks[id] ? `<span class="num">${marks[id].right}</span> / ${marks[id].n}` : "");
      const label = (id) => {
        const x = marks[id],
          off = T.mode(id).voice && !hasVoice;
        return `${T.mode(id).name}：${x ? `答對 ${x.right} 題，一共 ${x.n} 題` : off ? "沒有英文語音" : "還沒考"}。${off ? "" : `拿這 ${n} 個字考${T.mode(id).name}`}`;
      };
      const done = q.modes.some((id) => marks[id]);
      const inner = two
        ? `<span class="wq-duo">${q.modes.map((id) => `<button type="button" class="${id === next ? "is-next" : ""}${marks[id] ? " is-done" : ""}" data-again="${id}" aria-label="${esc(label(id))}"><span>${T.mode(id).short}</span><span class="wq-mark">${mark(id) || (id === next ? "換這種" : "還沒考")}</span></button>`).join("")}</span>`
        : `<span class="wq-mark">${mark(q.modes[0]) || (T.mode(q.modes[0]).voice && !hasVoice ? "不能考" : q.modes[0] === next ? "換這種" : "還沒考")}</span>`;
      const head = `<span class="wq-able">${q.able}</span><b>${q.name.replace("英文解釋", '<span class="wq-wide">英文</span>解釋')}</b>`; // 手機很窄，只寫「看解釋」
      return `<li style="--i:${i}" class="${done ? "is-done" : ""}${i === spot ? " is-at" : ""}${q.modes.includes(next) ? " is-next" : ""}">${i === spot ? `<span class="wq-me" aria-hidden="true">${L.Art.mascot("cheer")}</span>` : ""}${two ? `<div class="wq-step is-${q.id}">${head}${inner}</div>` : `<button type="button" class="wq-step is-${q.id}" data-again="${q.modes[0]}"${T.mode(q.modes[0]).voice && !hasVoice ? " disabled" : ""} aria-label="${esc(label(q.modes[0]))}">${head}${inner}</button>`}</li>`;
    }).join("");
    // 說說站在剛剛考的那一格上面，要留多高的空位看他站在第幾格
    const room = spot >= 0 ? 112 - (T.GROUPS.length - 1 - spot) * 24 : 30;
    return `<ol class="wq-steps${fresh ? " fresh" : ""}" style="--room:${room}px">${row}</ol>`;
  }
  // 看英文解釋拼單字：一格一個字母，每個字的第一個字母先寫好。真的輸入框疊在格子上（看不到，但是點得到、念得出來）。
  // 答完以後格子裡換成正確的字，他沒寫到的那幾個字母是紅筆寫的
  function cells(word, typed = "", done = false) {
    const f = L.Vocab.fill(word, typed);
    const hit = done && !f.ok ? L.Vocab.lettersHit(f.text, word) : null;
    let at = 0;
    const cell = (c) => {
      if (c.fixed) return `<i class="is-fixed">${esc(c.c)}</i>`;
      const n = at++;
      if (done) return `<i class="${hit && !hit[n] && !c.give ? "is-miss" : "is-in"}" style="--k:${n}">${esc(c.want)}</i>`;
      return `<i class="${c.give ? "is-give" : c.c ? "is-in" : ""}${c.now ? " is-now" : ""}">${esc(c.give ? c.want : c.c)}</i>`;
    };
    const most = Math.max(...f.groups.map((x) => x.length));
    return `<span class="df-cells${done ? (f.ok ? " is-ok" : " is-no") : ""}" lang="en" aria-hidden="true" style="--n:${most}">${f.groups.map((w) => `<span class="df-word">${w.map(cell).join("")}</span>`).join("")}</span>`;
  }
  // 輸入框的說明：開頭是什麼、一共幾個字母
  function cellsLabel(word) {
    const f = L.Vocab.fill(word);
    const first = f.groups.map((w) => (w.find((c) => c.give) || {}).want).filter(Boolean);
    return f.groups.length > 1 ? `拼出單字：${f.groups.length} 個字，開頭是 ${first.join("、")}` : `拼出單字：${first[0]} 開頭，${f.letters} 個字母`;
  }
  // 整個作答區。q.result 有值就是答完了（raw 是他打的字）
  function spellForm(q) {
    const done = Boolean(q.result),
      raw = done ? q.result.raw || "" : "",
      f = L.Vocab.fill(q.word),
      n = f.groups.reduce((a, w) => a + w.length, 0);
    return `<form id="spell-form" class="spell-form df-form"><label for="spell-input">${esc(cellsLabel(q.word))}</label><div class="df-row"><span class="df-box" style="--all:${n};--more:${f.groups.length - 1}">${cells(q.word, raw, done)}<input id="spell-input" class="df-input" lang="en" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="80"${done ? ` value="${esc(raw)}" disabled` : ""}></span>${done ? "" : '<button type="submit" class="big">確認</button>'}</div><p class="df-tip" aria-live="polite"></p></form>`;
  }
  // 打一個字母填一格。鍵盤還在注音、打太多的時候，底下說一句
  function bindCells(form, word) {
    const input = form.querySelector(".df-input"),
      box = form.querySelector(".df-box"),
      tip = form.querySelector(".df-tip");
    if (!input || input.disabled) return;
    const draw = () => {
      box.querySelector(".df-cells").outerHTML = cells(word, input.value);
      const f = L.Vocab.fill(word, input.value);
      const zh = /[\u3100-\u312f\u31a0-\u31bf\u02c7\u02ca\u02cb\u02d9\u3400-\u9fff]/.test(input.value);
      const say = zh ? "現在是中文輸入，先換成英文鍵盤" : f.over ? `多了 ${f.over} 個字母` : "";
      if (tip.textContent !== say) tip.textContent = say;
    };
    input.addEventListener("input", draw);
    input.addEventListener("compositionend", () => {
      // 注音打出來的字留在看不到的輸入框裡會一直卡著：清掉，只留英文
      const only = input.value.replace(/[^A-Za-z .'-]/g, "");
      if (only !== input.value) input.value = only;
      setTimeout(draw, 0);
    });
    // 點格子的時候，游標都放在最後面（從最後一個字母開始改）
    const end = () => input.setSelectionRange(input.value.length, input.value.length);
    input.addEventListener("focus", end);
    input.addEventListener("click", end);
  }
  L.WordTestUI = { stage, picker, steps, spellForm, bindCells };
})(typeof window !== "undefined" ? window : globalThis);
