(function (g) {
  "use strict";
  g.LS = g.LS || {};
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
  const list = (items) =>
    "<ul>" +
    (items || []).map((s) => "<li>" + lines(s) + "</li>").join("") +
    "</ul>";
  function runtime() {
    "use strict";
    const pages = Array.from(document.querySelectorAll(".lesson"));
    const picker = document.getElementById("lesson-picker");
    let current = 0;
    function show(index) {
      current = Math.max(0, Math.min(pages.length - 1, index));
      pages.forEach((page, i) => {
        page.hidden = i !== current;
      });
      picker.value = String(current);
      document.getElementById("previous").disabled = current === 0;
      document.getElementById("next").disabled = current === pages.length - 1;
      document.getElementById("position").textContent =
        current + 1 + " / " + pages.length;
    }
    picker.addEventListener("change", () => show(Number(picker.value)));
    document
      .getElementById("previous")
      .addEventListener("click", () => show(current - 1));
    document
      .getElementById("next")
      .addEventListener("click", () => show(current + 1));
    document
      .getElementById("print")
      .addEventListener("click", () => window.print());
    document
      .getElementById("fullscreen")
      .addEventListener("click", async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else if (document.documentElement.requestFullscreen)
            await document.documentElement.requestFullscreen();
          else
            document.getElementById("notice").textContent =
              "此瀏覽器未支援全螢幕，請使用瀏覽器的全螢幕功能。";
        } catch (_) {
          document.getElementById("notice").textContent =
            "無法切換全螢幕，請使用瀏覽器的全螢幕功能。";
        }
      });
    document.addEventListener("keydown", (event) => {
      // 投影片模式時，方向鍵交給投影片；在立體圖上，方向鍵是轉動立體圖
      const html = document.documentElement;
      if (html && html.classList && html.classList.contains("deck-on")) return;
      if (event.target.closest && event.target.closest("[data-lsv-solid]")) return;
      // 按鈕上也可以用方向鍵換節（例如剛按完「下一節」）；輸入框和下拉選單保留原本的方向鍵
      if (/INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        show(current + 1);
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        show(current - 1);
      }
    });
    show(0);
  }
  function quiz(q, ci, qi) {
    const name = "answer-" + ci + "-" + qi;
    let input;
    let answer;
    if (q.type === "multiple_choice") {
      input = (q.options || [])
        .map(
          (option, i) =>
            '<label class="option"><input type="radio" name="' +
            name +
            '" value="' +
            i +
            '"> ' +
            (i + 1) +
            ". " +
            esc(option) +
            "</label>",
        )
        .join("");
      answer = Number(q.answer) + 1 + ". " + (q.options || [])[q.answer];
    } else if (q.type === "true_false") {
      input =
        '<label class="option"><input type="radio" name="' +
        name +
        '" value="true"> 是</label><label class="option"><input type="radio" name="' +
        name +
        '" value="false"> 否</label>';
      answer = q.answer ? "是" : "否";
    } else {
      input =
        '<label>我的回答<textarea rows="3" placeholder="先想一想，再與參考答案比較"></textarea></label>';
      answer = q.answer;
    }
    return (
      "<fieldset><legend>" +
      (qi + 1) +
      ". " +
      esc(q.question) +
      "</legend>" +
      input +
      '<details class="answer"><summary>查看參考答案與解析</summary><p><strong>參考答案：</strong>' +
      lines(answer) +
      "</p><p>" +
      lines(q.explanation) +
      "</p></details></fieldset>"
    );
  }

  // ---------- 上課投影片（2026-11-16） ----------
  // 同一個檔案有兩種看法：投影片（預設；16:9 一張一張，適合投影或全螢幕上課）和講義（一節一頁，可以列印）。
  // 每一節拆成：概念、圖解、一起理解（太長分成幾張）、例子、常見迷思、課堂互動、用自己的話教一次、每一題隨堂練習。
  const PER_SLIDE = 170; // 一張投影片大約放幾個字，超過就分成兩張
  const len = (s) => Array.from(s).length;
  // 句子：在。！？；之後切開（後面接著的引號、括號跟著前一句）
  function sentencesOf(p) {
    const out = [];
    const chars = Array.from(p);
    const END = /[。！？；!?;]/,
      TAIL = /[。！？；!?;」』）)"'”’]/;
    let cur = "",
      pending = false;
    chars.forEach((c, i) => {
      cur += c;
      if (END.test(c)) pending = true;
      const next = chars[i + 1];
      if (pending && (next === undefined || !TAIL.test(next))) {
        out.push(cur);
        cur = "";
        pending = false;
      }
    });
    if (cur) out.push(cur);
    return out;
  }
  // 一段長文字分成幾張投影片的份量：先照段落，太長的段落再照句子
  function pieces(text, max = PER_SLIDE) {
    const blocks = [];
    String(text == null ? "" : text)
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((p) => {
        if (len(p) <= max) {
          blocks.push(p);
          return;
        }
        let cur = "";
        sentencesOf(p).forEach((s) => {
          if (cur && len(cur) + len(s) > max) {
            blocks.push(cur);
            cur = "";
          }
          cur += s;
        });
        if (cur) blocks.push(cur);
      });
    const out = [];
    let cur = "";
    blocks.forEach((b) => {
      if (cur && len(cur) + len(b) > max) {
        out.push(cur);
        cur = "";
      }
      cur = cur ? cur + "\n" + b : b;
    });
    if (cur) out.push(cur);
    return out;
  }
  const paras = (text) =>
    String(text == null ? "" : text)
      .split("\n")
      .filter((s) => s.trim())
      .map((s) => "<p>" + esc(s) + "</p>")
      .join("");
  const slide = (kind, label, inner) =>
    '<section class="slide k-' + kind + '" aria-roledescription="投影片" aria-label="' + esc(label) + '"><div class="slide-body">' + inner + "</div></section>";
  function quizSlide(q, n, title, j, count) {
    const head = '<p class="s-eyebrow"><span>第 ' + n + " 節</span>隨堂練習 " + (j + 1) + " / " + count + '</p><h2 class="s-q">' + lines(q.question) + "</h2>";
    let body = "",
      answer = "";
    if (q.type === "multiple_choice") {
      body =
        '<ol class="s-options">' +
        (q.options || [])
          .map(
            (o, i) =>
              '<li><button type="button" class="s-opt" aria-pressed="false"' + (i === Number(q.answer) ? " data-right" : "") + "><b>" + "ABCDEFGH".charAt(i) + "</b><span>" + esc(o) + "</span></button></li>",
          )
          .join("") +
        "</ol>";
      answer = "ABCDEFGH".charAt(Number(q.answer)) + ". " + esc((q.options || [])[q.answer]);
    } else if (q.type === "true_false") {
      body =
        '<ol class="s-options s-tf">' +
        [true, false]
          .map(
            (v) =>
              '<li><button type="button" class="s-opt" aria-pressed="false"' + (v === q.answer ? " data-right" : "") + "><b>" + (v ? "O" : "X") + "</b><span>" + (v ? "是" : "否") + "</span></button></li>",
          )
          .join("") +
        "</ol>";
      answer = q.answer ? "是" : "否";
    } else {
      body = '<p class="s-think">先想一想，再說給旁邊的人聽。</p>';
      answer = lines(q.answer);
    }
    return slide(
      "quiz",
      "第 " + n + " 節：" + title + "，隨堂練習 " + (j + 1),
      head +
        body +
        '<button type="button" class="s-answer-btn" aria-expanded="false">看答案</button><div class="s-answer" hidden><p><strong>答案：</strong>' +
        answer +
        "</p>" +
        paras(q.explanation) +
        "</div>",
    );
  }
  function deckHTML(doc) {
    const c = doc.course;
    const out = [
      slide(
        "cover",
        "封面：" + c.title,
        '<p class="s-eyebrow">' + esc(c.subject) + " · " + esc(c.grade) + '</p><h1 class="s-cover-title">' + esc(c.title) + '</h1><div class="s-summary">' + paras(c.summary) + '</div><p class="s-hint">共 ' + doc.chunks.length + " 節 · 按 → 或往左滑開始</p>",
      ),
    ];
    doc.chunks.forEach((chunk, i) => {
      const n = i + 1,
        t = chunk.title;
      const eyebrow = (tag) => '<p class="s-eyebrow"><span>第 ' + n + " 節</span>" + esc(t) + "</p>" + (tag ? '<h2 class="s-h">' + tag + "</h2>" : "");
      out.push(slide("concept", "第 " + n + " 節：" + t, '<p class="s-eyebrow"><span>第 ' + n + ' 節</span>概念</p><h2 class="s-title">' + esc(t) + '</h2><div class="s-concept">' + paras(chunk.core_concept) + "</div>"));
      if (g.LS.Visual && chunk.visual) out.push(slide("visual", "第 " + n + " 節：看圖想一想", eyebrow("看圖想一想") + '<div class="s-visual">' + g.LS.Visual.html(chunk.visual) + "</div>"));
      const parts = pieces(chunk.lesson);
      parts.forEach((p, j) =>
        out.push(slide("lesson", "第 " + n + " 節：一起理解", eyebrow("一起理解" + (parts.length > 1 ? "<small>（" + (j + 1) + " / " + parts.length + "）</small>" : "")) + '<div class="s-text">' + paras(p) + "</div>")),
      );
      const ex = String(chunk.example || "").trim(),
        an = String(chunk.analogy || "").trim();
      if (ex || an)
        out.push(
          slide(
            "examples",
            "第 " + n + " 節：例子",
            eyebrow("") +
              '<div class="s-two' + (ex && an ? "" : " one") + '">' +
              (ex ? "<div><h3>生活例子</h3>" + paras(ex) + "</div>" : "") +
              (an ? "<div><h3>換個角度想</h3>" + paras(an) + "</div>" : "") +
              "</div>",
          ),
        );
      if ((chunk.misconceptions || []).length)
        out.push(slide("myths", "第 " + n + " 節：常見迷思", eyebrow("常見迷思") + '<ul class="s-myths">' + chunk.misconceptions.map((m) => '<li><span class="s-x" aria-hidden="true">!</span><span>' + lines(m) + "</span></li>").join("") + "</ul>"));
      if (String(chunk.interaction || "").trim()) out.push(slide("talk", "第 " + n + " 節：課堂互動", eyebrow("課堂互動") + '<div class="s-big">' + paras(chunk.interaction) + "</div>"));
      if (chunk.feynman && chunk.feynman.question)
        out.push(
          slide(
            "feynman",
            "第 " + n + " 節：用自己的話教一次",
            eyebrow("用自己的話教一次") +
              '<div class="s-question">' +
              paras(chunk.feynman.question) +
              '</div><details class="s-reveal"><summary>說完再看：自評重點</summary>' +
              list(chunk.feynman.pass_criteria) +
              "</details>",
          ),
        );
      const qs = chunk.quiz || [];
      qs.forEach((q, j) => out.push(quizSlide(q, n, t, j, qs.length)));
    });
    out.push(
      slide(
        "end",
        "今天學到的概念",
        '<p class="s-eyebrow">下課前</p><h2 class="s-title">今天學到的 ' + doc.chunks.length + ' 個概念</h2><ol class="s-recap">' + doc.chunks.map((ch) => "<li>" + esc(ch.title) + "</li>").join("") + '</ol><p class="s-end">每個人用一句話說說：今天最有感覺的是哪一個？</p>',
      ),
    );
    return (
      '<div id="deck" class="deck" role="region" aria-label="上課投影片" tabindex="-1" hidden><div class="deck-progress" aria-hidden="true"><i id="deck-bar"></i></div><div class="deck-viewport" id="deck-viewport"><div class="stage" id="deck-stage">' +
      out.join("") +
      '</div><p class="deck-tip" aria-hidden="true">把手機橫過來，投影片會比較大</p></div><nav class="deck-nav" aria-label="投影片控制"><button type="button" id="deck-prev" aria-label="上一張">‹</button><span id="deck-pos" aria-live="polite"></span><button type="button" id="deck-next" aria-label="下一張">›</button><span class="deck-gap"></span><button type="button" id="deck-full">全螢幕</button><button type="button" id="deck-doc">講義模式</button></nav></div>'
    );
  }
  function deckRuntime() {
    "use strict";
    const deck = document.getElementById("deck");
    if (!deck || !deck.querySelectorAll) return;
    const root = document.documentElement;
    const view = document.getElementById("deck-viewport");
    const stage = document.getElementById("deck-stage");
    const slides = Array.prototype.slice.call(stage.querySelectorAll(".slide"));
    const pos = document.getElementById("deck-pos");
    const bar = document.getElementById("deck-bar");
    const prev = document.getElementById("deck-prev");
    const next = document.getElementById("deck-next");
    const fullBtn = document.getElementById("deck-full");
    const W = 1600,
      H = 900;
    let current = 0;
    const setHash = (h) => {
      try {
        history.replaceState(null, "", h);
      } catch (_) {
        // 有些瀏覽器直接開檔案時不能改網址，不影響使用
      }
    };
    // 投影片固定 1600×900，整張等比例縮放到畫面裡
    function layout() {
      const vw = view.clientWidth,
        vh = view.clientHeight;
      if (!vw || !vh) return;
      const s = Math.min(vw / W, vh / H) * 0.96;
      stage.style.transform =
        "translate(" + Math.round((vw - W * s) / 2) + "px," + Math.round((vh - H * s) / 2) + "px) scale(" + s + ")";
    }
    // 字太多放不下時，整張的字一起縮小（最小約 6 成），還是放不下才可以捲動
    function fit(el) {
      const body = el && el.querySelector(".slide-body");
      if (!body) return;
      let f = 1;
      body.classList.remove("is-scroll");
      body.style.setProperty("--fit", "1");
      const vis = body.querySelector(".s-visual");
      if (vis) vis.style.zoom = "";
      while (body.scrollHeight > body.clientHeight + 2 && f > 0.62) {
        f = Math.round((f - 0.06) * 100) / 100;
        body.style.setProperty("--fit", String(f));
      }
      // 圖解（例如立體圖形）的大小是固定的：字縮了還放不下時，把圖解縮小一點
      if (vis && window.getComputedStyle) {
        let z = parseFloat(window.getComputedStyle(vis).zoom) || 1;
        while (body.scrollHeight > body.clientHeight + 2 && z > 0.8) {
          z = Math.round((z - 0.1) * 100) / 100;
          vis.style.zoom = String(z);
        }
      }
      if (body.scrollHeight > body.clientHeight + 2) body.classList.add("is-scroll");
    }
    function go(i) {
      current = Math.max(0, Math.min(slides.length - 1, i));
      slides.forEach((el, k) => el.classList.toggle("on", k === current));
      fit(slides[current]);
      pos.textContent = current + 1 + " / " + slides.length;
      bar.style.width = ((current + 1) / slides.length) * 100 + "%";
      prev.disabled = current === 0;
      next.disabled = current === slides.length - 1;
      if (root.classList.contains("deck-on")) setHash("#s" + (current + 1));
    }
    function open(on) {
      root.classList.toggle("deck-on", on);
      deck.hidden = !on;
      if (on) {
        layout();
        go(current);
        deck.focus();
      } else {
        setHash("#doc");
        const p = document.getElementById("present");
        if (p) p.focus();
      }
    }
    function full() {
      try {
        if (document.fullscreenElement || document.webkitFullscreenElement)
          (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
      } catch (_) {
        // 不能全螢幕時，用瀏覽器自己的全螢幕
      }
    }
    if (!root.requestFullscreen && !root.webkitRequestFullscreen) fullBtn.hidden = true;
    prev.addEventListener("click", () => go(current - 1));
    next.addEventListener("click", () => go(current + 1));
    fullBtn.addEventListener("click", full);
    document.getElementById("deck-doc").addEventListener("click", () => open(false));
    const present = document.getElementById("present");
    if (present) present.addEventListener("click", () => open(true));
    // 隨堂練習：點選項（再點別的可以換），按「看答案」顯示正確答案和解析
    stage.addEventListener("click", (ev) => {
      const t = ev.target;
      const el = t && t.closest ? t.closest(".slide") : null;
      if (!el) return;
      const opt = t.closest(".s-opt");
      if (opt) {
        if (!el.classList.contains("revealed"))
          el.querySelectorAll(".s-opt").forEach((b) => b.setAttribute("aria-pressed", String(b === opt)));
        return;
      }
      const btn = t.closest(".s-answer-btn");
      if (btn) {
        const on = !el.classList.contains("revealed");
        el.classList.toggle("revealed", on);
        const box = el.querySelector(".s-answer");
        if (box) box.hidden = !on;
        btn.textContent = on ? "收起答案" : "看答案";
        btn.setAttribute("aria-expanded", String(on));
        fit(el);
      }
    });
    stage.addEventListener("toggle", (ev) => fit(ev.target.closest(".slide")), true);
    document.addEventListener("keydown", (ev) => {
      if (!root.classList.contains("deck-on")) return;
      const tag = (ev.target && ev.target.tagName) || "";
      if (/INPUT|TEXTAREA|SELECT/.test(tag) || (ev.target && ev.target.isContentEditable)) return;
      if (ev.target && ev.target.closest && ev.target.closest("[data-lsv-solid]")) return;
      const k = ev.key;
      if (k === "ArrowRight" || k === "PageDown" || (k === " " && !/BUTTON|SUMMARY/.test(tag))) {
        ev.preventDefault();
        go(current + 1);
      } else if (k === "ArrowLeft" || k === "PageUp") {
        ev.preventDefault();
        go(current - 1);
      } else if (k === "Home") {
        ev.preventDefault();
        go(0);
      } else if (k === "End") {
        ev.preventDefault();
        go(slides.length - 1);
      } else if ((k === "f" || k === "F") && !ev.metaKey && !ev.ctrlKey) full();
    });
    // 觸控：往左滑下一張，往右滑上一張
    let sx = null,
      sy = 0;
    view.addEventListener("pointerdown", (ev) => {
      // 在立體圖上拖曳是轉動立體圖，不是換頁
      if (ev.pointerType === "mouse" || (ev.target && ev.target.closest && ev.target.closest("[data-lsv-solid]"))) return;
      sx = ev.clientX;
      sy = ev.clientY;
    });
    view.addEventListener("pointerup", (ev) => {
      if (sx === null) return;
      const dx = ev.clientX - sx,
        dy = ev.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(current + (dx < 0 ? 1 : -1));
    });
    view.addEventListener("pointercancel", () => (sx = null));
    window.addEventListener("resize", layout);
    document.addEventListener("fullscreenchange", layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => go(current));
    const m = /^#s(\d+)$/.exec(location.hash);
    if (m) current = Math.max(0, Math.min(slides.length - 1, Number(m[1]) - 1));
    open(location.hash !== "#doc");
  }
  const DECK_CSS =
    "html.deck-on,html.deck-on body{height:100%;overflow:hidden}html.deck-on .doc-view{display:none}" +
    ".deck{position:fixed;inset:0;z-index:10;display:flex;flex-direction:column;background:#0f2a26;outline:none}.deck[hidden]{display:none}" +
    ".deck-progress{flex:none;height:5px;background:rgba(255,255,255,.12)}#deck-bar{display:block;height:100%;width:0;background:#f5c84c;transition:width .3s ease}" +
    ".deck-viewport{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:pan-y}.stage{position:absolute;left:0;top:0;width:1600px;height:900px;transform-origin:0 0}" +
    ".slide{position:absolute;inset:0;display:none;flex-direction:column;padding:70px 112px 70px;border-radius:28px;background:#fffdf8;color:#10302c;box-shadow:0 40px 90px -40px rgba(0,0,0,.7);overflow:hidden}" +
    ".slide.on{display:flex;animation:s-in .35s ease both}@keyframes s-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}" +
    ".slide::before{content:'';position:absolute;left:0;top:0;bottom:0;width:14px;background:#174d47}.k-cover::before,.k-end::before{width:100%;height:14px;bottom:auto;background:#d2522e}" +
    ".slide-body{--fit:1;flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;overflow:hidden;font-size:calc(38px * var(--fit));line-height:1.6}.slide-body.is-scroll{overflow:auto;justify-content:flex-start}.slide-body p{margin:0 0 .55em}" +
    ".s-eyebrow{margin:0 0 .7em;color:#ad3b1a;font-size:.6em;font-weight:800;letter-spacing:.1em}.s-eyebrow span{display:inline-block;margin-right:.9em;padding:.2em .7em;border-radius:.4em;background:#174d47;color:#fffdf8;letter-spacing:.04em}" +
    ".s-cover-title{margin:0 0 .45em;font-size:2.3em;line-height:1.25}.s-summary{max-width:30em;color:#34504b}.s-hint{margin-top:1.2em;color:#5b6e69;font-size:.6em}" +
    ".s-title{margin:0 0 .55em;font-size:1.85em;line-height:1.3}.s-concept{padding:.75em 1em;border-left:.22em solid #174d47;border-radius:0 .6em .6em 0;background:#edf5f0;font-size:1.08em;font-weight:600}.s-concept p:last-child,.s-two p:last-child,.s-big p:last-child,.s-question p:last-child{margin-bottom:0}" +
    ".s-h{margin:0 0 .65em;font-size:1.2em;color:#174d47}.s-h small{margin-left:.4em;color:#5b6e69;font-size:.6em;font-weight:600}" +
    ".s-two{display:grid;grid-template-columns:1fr 1fr;gap:1em}.s-two.one{grid-template-columns:1fr}.s-two>div{padding:.8em 1em;border-radius:.6em;background:#f6f2e8}.s-two h3{margin:0 0 .4em;font-size:.72em;color:#174d47;letter-spacing:.06em}" +
    ".s-myths{margin:0;padding:0;list-style:none;display:grid;gap:.5em}.s-myths li{display:flex;gap:.6em;align-items:flex-start;padding:.55em .8em;border-radius:.55em;background:#fdf1eb}.s-x{flex:none;display:inline-grid;place-items:center;width:1.35em;height:1.35em;margin-top:.15em;border-radius:50%;background:#d2522e;color:#fff;font-size:.75em;font-weight:800}" +
    ".s-big{font-size:1.06em}.s-question{font-size:1.12em;font-weight:700}.s-reveal{margin-top:1em;padding:.6em .9em;border-radius:.5em;background:#f0f5f2;font-size:.66em}.s-reveal summary{cursor:pointer;font-weight:700;color:#174d47}.s-reveal ul{margin:.5em 0 0}" +
    ".s-q{margin:0 0 .8em;font-size:1.1em;line-height:1.45}.s-options{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:.45em}.s-tf{max-width:16em}" +
    ".slide .s-opt{display:flex;align-items:center;gap:.6em;width:100%;max-width:none;height:100%;padding:.45em .7em;border:3px solid #ddd7c7;border-radius:.55em;background:#fff;color:inherit;font:inherit;font-size:.8em;line-height:1.4;text-align:left;cursor:pointer}" +
    ".s-opt b{flex:none;display:inline-grid;place-items:center;width:1.7em;height:1.7em;border-radius:50%;background:#edf5f0;color:#174d47;font-size:.85em}.s-opt[aria-pressed=true]{border-color:#174d47;background:#edf5f0}" +
    ".slide.revealed .s-opt[data-right]{border-color:#4f7d46;background:#eaf3de}.slide.revealed .s-opt[data-right] b{background:#4f7d46;color:#fff}.slide.revealed .s-opt[aria-pressed=true]:not([data-right]){border-color:#d2522e;background:#fdf1eb}" +
    ".slide .s-answer-btn{align-self:flex-start;margin-top:.9em;padding:.35em 1em;border:2px solid #174d47;border-radius:999px;background:#174d47;color:#fffdf8;font-size:.55em;font-weight:700}.s-answer{margin-top:.6em;padding:.6em .9em;border-radius:.55em;background:#fbefd2;font-size:.68em}.s-answer p{margin:0 0 .3em}.s-think{color:#5b6e69}" +
    ".s-recap{margin:0;padding-left:1.4em;font-size:.92em}.s-recap li{margin:.1em 0}.s-end{margin-top:1em;color:#ad3b1a;font-weight:700}.s-visual{zoom:1.4}.s-visual .lsv{margin:0}" +
    ".deck-nav{flex:none;display:flex;align-items:center;gap:10px;padding:10px 16px max(10px,env(safe-area-inset-bottom));color:#e7efec;font-size:16px}.deck-nav button{border-color:rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;font-size:16px;padding:8px 14px}.deck-nav button:disabled{opacity:.35;cursor:default}" +
    "#deck-prev,#deck-next{width:56px;padding:4px 0;font-size:28px;line-height:1.2}#deck-pos{min-width:5.5em;text-align:center;font-variant-numeric:tabular-nums}.deck-gap{flex:1}" +
    // 投影片固定 1600 寬：圖解在窄螢幕的排法（App 和講義用）在投影片裡改回寬的排法
    "@media(max-width:650px){.slide .lsv-guess{padding:6px 16px}.slide .lsv-rows{grid-template-columns:fit-content(8em) minmax(0,1fr) auto;column-gap:14px}.slide .lsv-parts .lsv-rows{grid-template-columns:fit-content(8em) auto auto}.slide .lsv-parts .lsv-label,.slide .lsv-parts .lsv-value,.slide .lsv-parts .lsv-note{grid-row:auto;grid-column:auto}.slide .lsv-parts .lsv-track{grid-row:auto;grid-column:auto;width:220px}.slide .lsv-parts .lsv-cells{grid-row:auto;grid-column:auto;width:auto}.slide .lsv-panels{grid-template-columns:1fr 1fr}.slide .lsv-cols{--plot-h:150px}}" +
    "@media(max-width:600px){.deck-nav{gap:6px;padding:8px}.deck-nav button{padding:8px 10px;font-size:14px}#deck-prev,#deck-next{width:46px}}" +
    // 手機直著拿時，提醒橫過來看
    ".deck-tip{display:none}@media(orientation:portrait) and (max-width:700px){.deck-tip{display:block;position:absolute;left:0;right:0;bottom:12px;color:rgba(231,239,236,.75);font-size:14px;text-align:center;pointer-events:none}}" +
    "@media print{html.deck-on,html.deck-on body{height:auto;overflow:visible}html.deck-on .doc-view{display:block}.deck{display:none!important}}" +
    "@media(prefers-reduced-motion:reduce){.slide.on{animation:none}#deck-bar{transition:none}}";
  function create(doc) {
    if (!doc || !doc.course || !Array.isArray(doc.chunks) || !doc.chunks.length)
      throw Error("沒有可匯出的課程內容");
    const c = doc.course;
    const sections = doc.chunks
      .map(
        (chunk, i) =>
          '<article class="lesson" aria-label="第 ' +
          (i + 1) +
          ' 節"><header><p class="eyebrow">第 ' +
          (i + 1) +
          " 節</p><h2>" +
          esc(chunk.title) +
          '</h2><p class="concept">' +
          lines(chunk.core_concept) +
          "</p>" +
          (g.LS.Visual && chunk.visual ? g.LS.Visual.html(chunk.visual) : "") +
          "</header><section><h3>一起理解</h3><p>" +
          lines(chunk.lesson) +
          '</p></section><section class="two"><div><h3>生活例子</h3><p>' +
          lines(chunk.example) +
          "</p></div><div><h3>換個角度想</h3><p>" +
          lines(chunk.analogy) +
          "</p></div></section><section><h3>常見迷思</h3>" +
          list(chunk.misconceptions) +
          "</section><section><h3>課堂互動</h3><p>" +
          lines(chunk.interaction) +
          "</p></section><section><h3>費曼練習：用自己的話教一次</h3><p>" +
          lines(chunk.feynman && chunk.feynman.question) +
          '</p><label>我的說明<textarea rows="4" placeholder="試著向同學說明，也可以直接口頭討論"></textarea></label><details><summary>展開自評重點</summary>' +
          list(chunk.feynman && chunk.feynman.pass_criteria) +
          "</details></section><section><h3>隨堂練習</h3>" +
          (chunk.quiz || []).map((q, j) => quiz(q, i, j)).join("") +
          "</section></article>",
      )
      .join("");
    return (
      '<!doctype html>\n<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      esc(c.title) +
      "｜課堂教材</title><style>" +
      '*{box-sizing:border-box}body{margin:0;background:#f1f4f3;color:#182e2b;font-family:system-ui,-apple-system,"Noto Sans TC",sans-serif;line-height:1.8;font-size:19px}main,.course-head{max-width:1040px;margin:auto;padding:28px}h1{font-size:clamp(28px,4vw,44px);line-height:1.3}h2{font-size:34px;line-height:1.4}h3{font-size:23px;margin-top:0}p{overflow-wrap:anywhere}.eyebrow{color:#41645c;font-weight:700;letter-spacing:.08em}.toolbar{background:#fff;border-block:1px solid #b7cbc5;padding:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;position:sticky;top:0;z-index:1}button,select{font:inherit;padding:9px 15px;border:1px solid #698f84;border-radius:8px;background:white;color:#173f33;max-width:100%}button{cursor:pointer}button:disabled{opacity:.4;cursor:default}button:focus-visible,summary:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:3px solid #ba6600;outline-offset:3px}.lesson{background:#fff;padding:clamp(20px,4vw,45px);border-radius:16px;border:1px solid #d0ded9}.lesson[hidden]{display:none}.lesson section{margin-top:32px;border-top:1px solid #dce5e0;padding-top:24px}.concept{background:#e8f3ef;padding:20px;border-left:5px solid #36715b;font-size:23px}.two{display:grid;grid-template-columns:1fr 1fr;gap:25px}textarea{display:block;width:100%;font:inherit;padding:12px;border:1px solid #698f84;border-radius:8px;resize:vertical}fieldset{margin:24px 0;padding:20px;border:1px solid #b8cbc3;border-radius:8px;min-width:0}legend{font-weight:700;padding:0 8px;overflow-wrap:anywhere}.option{display:block;padding:7px;overflow-wrap:anywhere}input[type=radio]{width:20px;height:20px;vertical-align:middle}details{margin-top:18px;padding:12px;background:#f0f5f2;border-radius:8px}summary{cursor:pointer;font-weight:650}footer{max-width:1040px;margin:auto;padding:28px;color:#53645f;font-size:14px}#notice{padding:0 20px;color:#75541b}@media(max-width:650px){.two{grid-template-columns:1fr}.course-head,main{padding:16px}.toolbar{position:static}body{font-size:17px}}@media print{body{background:#fff;font-size:12pt}.toolbar,#notice,textarea,.answer{display:none}main{padding:0}.lesson,.lesson[hidden]{display:block;border:0;border-radius:0;break-before:page}section,fieldset{break-inside:avoid}.course-head{padding:0}footer{font-size:10pt}}' +
      (g.LS.Visual ? g.LS.Visual.CSS : "") +
      DECK_CSS +
      '</style></head><body><div class="doc-view" id="doc-view"><header class="course-head"><p class="eyebrow">Learning Studio · 課堂教材</p><h1>' +
      esc(c.title) +
      "</h1><p>" +
      esc(c.subject) +
      " · " +
      esc(c.grade) +
      "</p><p>" +
      lines(c.summary) +
      '</p></header><nav class="toolbar" aria-label="課程導覽"><button id="present" type="button">投影片模式</button><button id="previous" type="button">上一節</button><label>跳至 <select id="lesson-picker">' +
      doc.chunks
        .map(
          (chunk, i) =>
            '<option value="' +
            i +
            '">' +
            (i + 1) +
            ". " +
            esc(chunk.title) +
            "</option>",
        )
        .join("") +
      '</select></label><button id="next" type="button">下一節</button><span id="position" aria-live="polite"></span><button id="fullscreen" type="button">全螢幕</button><button id="print" type="button">列印全部教材</button></nav><p id="notice" role="status"></p><noscript><p>JavaScript 未啟用，以下會顯示全部教材，仍可閱讀及展開答案。</p></noscript><main>' +
      sections +
      "</main><footer>此檔可離線開啟，無須登入或連線。開啟時是投影片（左右方向鍵或左右滑換頁），按「講義模式」換成一節一頁，可以列印。填寫內容僅供當次課堂練習，關閉或重新整理後不保留。列印包含全部課程題目，參考答案不列印。<br>Learning Studio Lite · 本機課堂教材。</footer></div>" +
      deckHTML(doc) +
      "<script>(" +
      runtime.toString() +
      ")();(" +
      deckRuntime.toString() +
      ")();" +
      // 圖解的「平均分一分」和「猜猜看」：和 App 用同一段程式
      (g.LS.Visual ? "(" + g.LS.Visual.wire.toString() + ")(document);" : "") +
      "</script></body></html>"
    );
  }
  function filename(doc) {
    const title =
      String((doc && doc.course && doc.course.title) || "課程")
        .replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g, "_")
        .replace(/[. ]+$/g, "")
        .slice(0, 80) || "課程";
    return title + "-課堂教材.html";
  }
  g.LS.HtmlExport = { create, filename };
})(window);
