(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 換你教說說：畫面（2026-12-23）。說說坐在書桌前，孩子教一句，他就抄進筆記；教完去考試，照筆記寫。
  // 教錯了他也會相信，考卷上才看得出來。題目和規則在 js/teach.js。
  if (typeof document === "undefined") {
    L.TeachUI = {};
    return;
  }
  const T = L.Teach;
  const wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const frame = () => new Promise((q) => requestAnimationFrame(q));
  const still = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const sfx = (n, k) => L.Sfx && L.Sfx.play(n, k);
  const el = (html) => {
    const x = document.createElement("template");
    x.innerHTML = html.trim();
    return x.content.firstElementChild;
  };
  const shuffle = (list) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const OH = ["喔，原來是這樣！我抄下來。", "我懂了！也抄下來。"];
  const PEN = '<svg class="tc-pen" viewBox="0 0 60 60" aria-hidden="true"><path d="M4 56l6-18L44 4l12 12-34 34Z" fill="#f7c93c" stroke="#10302c" stroke-width="4" stroke-linejoin="round"/><path d="M36 12l12 12" fill="none" stroke="#10302c" stroke-width="4"/><path d="M4 56l6-18 12 12Z" fill="#fdfaf0" stroke="#10302c" stroke-width="4" stroke-linejoin="round"/><path d="M4 56l3-8 5 5Z" fill="#10302c"/></svg>';
  const YES = '<svg class="tc-tick is-yes" viewBox="0 0 70 60" role="img" aria-label="對"><path d="M6 32Q16 40 24 54Q36 20 64 6"/></svg>';
  const NO = '<svg class="tc-tick is-no" viewBox="0 0 70 60" role="img" aria-label="錯"><path d="M12 8Q34 28 56 52"/><path d="M56 8Q32 30 14 54"/></svg>';
  const LINE = '<svg class="tc-under" viewBox="0 0 150 20" preserveAspectRatio="none" aria-hidden="true"><path d="M4 6Q70 2 146 7M12 15Q76 10 138 15"/></svg>';

  // 一筆一筆寫出來：照字真正排成的每一行，從左往右露出來，鉛筆跟著走
  async function writeOn(node, on) {
    node.classList.add("is-writing");
    if (still()) return node.classList.remove("is-writing");
    node.style.clipPath = "inset(0 100% 0 0)";
    await frame();
    await frame(); // 等注音標好、字排好
    const box = node.getBoundingClientRect(),
      R = document.createRange(),
      lines = [];
    R.selectNodeContents(node);
    for (const r of R.getClientRects()) {
      if (r.width < 1) continue;
      const a = r.top - box.top,
        b = r.bottom - box.top,
        x = r.right - box.left,
        last = lines[lines.length - 1];
      if (last && a < last.b - 6) ((last.x = Math.max(last.x, x)), (last.a = Math.min(last.a, a)), (last.b = Math.max(last.b, b)));
      else lines.push({ a, b, x });
    }
    const pen = el(PEN);
    node.after(pen);
    const base = { x: node.offsetLeft, y: node.offsetTop };
    for (const [i, q] of lines.entries()) {
      if (!on()) break;
      sfx("pencil");
      const top = i ? (lines[i - 1].b + q.a) / 2 : -20,
        low = i < lines.length - 1 ? (q.b + lines[i + 1].a) / 2 : q.b + 20,
        T0 = performance.now(),
        ms = Math.max(260, q.x * 2.3);
      await new Promise((done) => {
        const step = (now) => {
          const u = Math.min(1, (now - T0) / ms),
            x = q.x * u;
          node.style.clipPath = `polygon(-10px -20px, 110% -20px, 110% ${top}px, ${x}px ${top}px, ${x}px ${low}px, -10px ${low}px)`;
          pen.style.transform = `translate(${base.x + x}px, ${base.y + q.b - 6 + Math.sin(now / 34) * 3}px) translateY(-100%)`;
          if (u < 1 && on()) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });
    }
    pen.remove();
    node.style.clipPath = "";
    node.classList.remove("is-writing");
  }
  // 選的那一句飛到筆記本上
  function fly(from, to, a) {
    if (still()) return Promise.resolve();
    const b = to.getBoundingClientRect();
    const c = from.cloneNode(true);
    c.classList.add("tc-fly");
    c.removeAttribute("id");
    Object.assign(c.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" });
    document.body.append(c);
    const x = b.left + b.width / 2 - (a.left + a.width / 2),
      y = b.top + b.height / 2 - (a.top + a.height / 2);
    const run = c.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x * 0.55}px, ${y * 0.7 - 40}px) scale(0.82) rotate(-3deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${x}px, ${y}px) scale(0.42) rotate(2deg)`, opacity: 0 }], { duration: 560, easing: "cubic-bezier(0.4, 0, 0.3, 1)" });
    return run.finished.catch(() => {}).then(() => c.remove());
  }

  // o：{ unit, E, icon, talk(text), top(): 捲回這一步的開頭, old: 上次自己寫的話, draft: { get, set }, done({ first, say }) }
  function mount(at, o) {
    const u = o.unit,
      run = T.open(u.id),
      key = Math.random().toString(36).slice(2);
    at.dataset.tc = key;
    const on = () => at.isConnected && at.dataset.tc === key;
    const zt = (t) => L.Units.zyText(t, u, o.E);
    const lang = (t) => (L.Units.isEnglish(t) ? ' lang="en"' : "");
    const talk = (t) => (L.Sfx && L.Sfx.on() ? o.talk(t.replace(/□/g, "什麼")) : null);
    const face = (how) => at.querySelectorAll(".tc-face").forEach((x) => (x.innerHTML = L.Art.mascot(how)));
    const name = L.TownData && L.TownData.WHERE.has(u.id) ? L.TownData.WHERE.get(u.id).name : "";
    // 牆上的畫：小鎮上想蓋的那樣東西，還是鉛筆線；考過了才有顏色
    const picture = (done) =>
      !name || !L.TownArt ? "" : `<figure class="tc-frame${done ? " is-done" : ""}"><svg viewBox="-150 -290 300 310" aria-hidden="true"><g class="tn-item${done ? "" : " is-empty"}">${L.TownArt.ART[u.id]({ now: new Date(), moon: 0.5, built: () => true })}</g></svg><figcaption class="no-zy">${o.E(name)}</figcaption></figure>`;

    // ---------- 教 ----------
    at.innerHTML =
      `<div class="tc"><div class="tc-desk"><div class="tc-wall">${picture(false)}</div><span class="tc-face" aria-hidden="true"></span>` +
      `<div class="tc-bubble"><p class="zy-on" role="status"></p><button type="button" class="tc-hear" aria-label="再聽一次">${o.icon("speaker")}</button></div>` +
      `<div class="tc-book" aria-label="說說的筆記"><b>說說的筆記</b><ol>${run.turns.map(() => "<li><p></p></li>").join("")}</ol></div></div><div class="tc-ask"></div></div>`;
    const bubble = at.querySelector(".tc-bubble"),
      words = bubble.querySelector("p"),
      askBox = at.querySelector(".tc-ask");
    // 筆記本上，每一題現在要寫的那一行
    const lines = () => Array.from(at.querySelectorAll(".tc-book li"), (li) => li.lastElementChild);
    let notes = lines(),
      line = "",
      timer = 0;
    const say = (t) => {
      line = t;
      words.innerHTML = zt(t);
      if (!still()) {
        bubble.classList.remove("is-new");
        void bubble.offsetWidth;
        bubble.classList.add("is-new");
      }
      clearTimeout(timer);
      timer = setTimeout(() => on() && talk(t), 140); // 換步驟的時候會先把聲音停掉，等它停好再說
    };
    bubble.querySelector(".tc-hear").onclick = () => o.talk(line);

    function ask(i) {
      const x = run.turns[i],
        bad = run.tried[i];
      face("curious");
      say(x.s);
      const list = shuffle([0, 1, 2]);
      at.querySelector(".tc").classList.add("is-asking");
      askBox.innerHTML =
        `<h2 class="zy-on" tabindex="-1">${bad.length ? "換一種教法，再教他一次。" : i ? "這個呢？你會怎麼教？" : "你會怎麼教他？"}</h2>` +
        `<ul class="tc-opts">${list.map((k) => `<li><button type="button" class="tc-opt zy-on" data-k="${k}"${bad.includes(k) ? " disabled" : ""}${lang(x.a[k])}>${zt(x.a[k])}${bad.includes(k) ? '<span class="tc-was">這樣教，他考錯了</span>' : ""}</button></li>`).join("")}</ul>` +
        (bad.length ? peek() : "");
      // 一、二年級：先選（念給他聽），再確定（js/sure.js）
      const bs = Array.from(askBox.querySelectorAll(".tc-opt:not(:disabled)")),
        go = (_, b) => pick(i, Number(b.dataset.k), b);
      if (L.Sure) L.Sure.wire(bs, { list: askBox.querySelector(".tc-opts"), cls: "is-teach", label: "就這樣教他", commit: go, speak: (n) => o.talk(x.a[Number(bs[n].dataset.k)].replace(/\{[^}]*\}/g, "")) });
      else bs.forEach((b) => (b.onclick = () => go(0, b)));
      const h = askBox.querySelector("h2");
      h.focus({ preventScroll: true });
    }
    // 教錯了：可以先翻一下這個單元的重點
    const peek = () => `<details class="tc-peek"><summary>先翻一下重點</summary><ul>${u.c.map(([t, x]) => `<li><b class="zy-on">${o.E(t)}</b><span class="zy-on">${L.Units.zyPlain(x, o.E)}</span></li>`).join("")}</ul></details>`;

    async function pick(i, k, b) {
      T.teach(run, i, k);
      const li = b.parentElement;
      askBox.querySelectorAll(".tc-opt").forEach((x) => (x.disabled = true));
      li.parentElement.classList.add("is-chosen");
      li.classList.add("is-pick");
      sfx("pop");
      const p = notes[i];
      p.className = "zy-on";
      const from = b.getBoundingClientRect();
      at.querySelector(".tc").classList.remove("is-asking"); // 畫面小的時候，筆記本這時候才打開
      const y = p.parentElement.getBoundingClientRect();
      if (y.top < 130 || y.bottom > g.innerHeight - 90) o.top();
      await fly(b, p.parentElement, from);
      if (!on()) return;
      face("aha");
      say(OH[i % OH.length]);
      p.innerHTML = zt(run.turns[i].a[k]);
      if (L.Units.isEnglish(run.turns[i].a[k])) p.lang = "en";
      await writeOn(p, on);
      if (!on()) return;
      const left = run.said.findIndex((x) => x === null);
      const n = el(`<p class="un-next"><button type="button">${left >= 0 ? "他還有一個問題" : "讓他去考試"}${o.icon("arrow")}</button></p>`);
      n.firstElementChild.onclick = () => {
        if (left >= 0) {
          ask(left);
          o.top();
        } else exam();
      };
      askBox.append(n);
      n.firstElementChild.focus({ preventScroll: true });
      n.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
    }

    // ---------- 考 ----------
    let wrote = []; // 考卷上每一題寫過的答案：[{ k, ok }]
    async function exam() {
      const before = wrote.map((x) => x.slice()),
        res = T.exam(run),
        retake = before.length > 0;
      if (!retake) wrote = run.turns.map(() => []);
      const item = (x, i) =>
        `<li><p class="tc-q zy-on">${zt(x.q)}</p><div class="tc-w">${(before[i] || []).map((z) => `<div class="tc-ans${z.ok ? "" : " is-old"}"><p class="zy-on"${lang(x.w[z.k])}>${zt(x.w[z.k])}</p>${z.ok ? YES : NO}</div>`).join("")}</div></li>`;
      at.innerHTML =
        `<div class="tc"><div class="tc-exam"><section class="tc-paper" aria-label="說說的考卷"><header><b>小考</b><span>姓名<i>說說</i></span><strong class="tc-mark"></strong></header><ol>${run.turns.map(item).join("")}</ol></section>` +
        `<div class="tc-side"><div class="tc-wall">${picture(false)}</div><span class="tc-face" aria-hidden="true"></span><div class="tc-bubble is-up"><p class="zy-on" role="status"></p></div><div class="tc-acts"></div></div></div></div>`;
      clearTimeout(timer);
      o.top();
      const paper = at.querySelector(".tc-paper"),
        mark = at.querySelector(".tc-mark"),
        text = at.querySelector(".tc-bubble p"),
        acts = at.querySelector(".tc-acts"),
        rows = Array.from(at.querySelectorAll(".tc-w"));
      const speak = (t) => ((text.innerHTML = o.E(t)), talk(t));
      face("think");
      sfx("flip");
      speak(retake ? "我照新的筆記，再寫一次。" : "考試了！我照你教的寫。");
      if (retake) mark.innerHTML = `${run.first}${LINE}`;
      await wait(still() ? 0 : 900);
      const todo = run.turns.map((_, i) => i).filter((i) => !(before[i] || []).some((z) => z.ok));
      const nodes = new Map();
      for (const i of todo) {
        if (!on()) return;
        const k = run.said[i],
          t = run.turns[i].w[k];
        const a = el(`<div class="tc-ans is-new"><p class="zy-on"${lang(t)}>${zt(t)}</p></div>`);
        rows[i].append(a);
        a.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
        await writeOn(a.firstElementChild, on);
        nodes.set(i, a);
        await wait(still() ? 0 : 200);
      }
      // 老師改考卷
      face("curious");
      speak("寫完了！老師在改……");
      await wait(still() ? 0 : 900);
      for (const [n, i] of todo.entries()) {
        if (!on()) return;
        const ok = res.right[i];
        wrote[i].push({ k: run.said[i], ok });
        nodes.get(i).insertAdjacentHTML("beforeend", ok ? YES : NO);
        sfx(ok ? "right" : "wrong", n + 1);
        await wait(still() ? 0 : 620);
      }
      if (!on()) return;
      if (!retake) mark.innerHTML = `${res.score}${LINE}`;
      else if (res.score === 100) paper.append(el('<span class="tc-stamp no-zy">訂正<br>全對</span>'));
      mark.classList.add("is-in");
      await wait(still() ? 0 : 420);
      if (!on()) return;
      if (res.score === 100) passed(retake, acts, speak);
      else failed(res, acts, speak);
    }
    function failed(res, acts, speak) {
      const n = res.right.map((ok, i) => (ok ? 0 : i + 1)).filter(Boolean);
      face("think");
      sfx("sleep");
      speak(n.length === 1 ? `第 ${n[0]} 題，我照你教的寫，可是錯了。再教我一次好不好？` : "兩題都錯了……我們再試一次，好不好？");
      acts.innerHTML = `<button type="button" class="tc-go">再教他一次${o.icon("arrow")}</button>`;
      acts.firstElementChild.onclick = () => {
        const list = T.again(run);
        lesson(list);
      };
      acts.firstElementChild.focus({ preventScroll: true });
      acts.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
    }
    // 回到書桌：筆記上教錯的劃掉，重新教
    function lesson(list) {
      const kept = run.said.slice();
      at.innerHTML =
        `<div class="tc"><div class="tc-desk"><div class="tc-wall">${picture(false)}</div><span class="tc-face" aria-hidden="true"></span>` +
        `<div class="tc-bubble"></div><div class="tc-book" aria-label="說說的筆記"><b>說說的筆記</b><ol>${run.turns.map((x, i) => `<li>${run.tried[i].map((k) => `<p class="is-old zy-on"${lang(x.a[k])}>${zt(x.a[k])}</p>`).join("")}<p class="zy-on">${kept[i] === null ? "" : zt(x.a[kept[i]])}</p></li>`).join("")}</ol></div></div><div class="tc-ask"></div></div>`;
      at.querySelector(".tc-bubble").replaceWith(bubble);
      at.querySelector(".tc-ask").replaceWith(askBox);
      notes = lines();
      ask(list[0]);
      o.top();
    }

    // ---------- 考過了 ----------
    function passed(retake, acts, speak) {
      face("cheer");
      sfx("done");
      const f = at.querySelector(".tc-frame");
      if (f) {
        f.outerHTML = picture(true);
        const now = at.querySelector(".tc-frame");
        if (L.TotsUI && L.TotsUI.jelly && !still()) L.TotsUI.jelly(now, 0.8);
      }
      if (L.TotsUI && L.TotsUI.burst) L.TotsUI.burst(at.querySelector(".tc-face"), 22);
      speak(retake ? "訂正好了！這次我真的懂了，謝謝你。" : "一百分！都是你教得好。");
      const [q, points, sample] = u.y;
      const old = o.old || "";
      acts.innerHTML = `<button type="button" class="tc-go" id="un-end">完成${o.icon("check")}</button>`;
      const more = el(
        `<details class="tc-own un-say"><summary>用自己的話，再說一次給他聽</summary><p class="tc-own-q zy-on">${zt(q)}</p><label class="visually-hidden" for="un-t">我的說法</label><textarea id="un-t" rows="3" maxlength="${L.Units.SAY_MAX}" placeholder="我會這樣說……">${o.E(o.draft.get() || old)}</textarea>` +
          `<fieldset class="un-check"><legend>有說到這些嗎？</legend>${points.map((x) => `<label><input type="checkbox"><span class="zy-on">${L.Units.zyPlain(x, o.E)}</span></label>`).join("")}</fieldset>` +
          `<details class="un-sample"><summary>看看別人怎麼說</summary><p class="zy-on"${lang(sample)}>${L.Units.zyPlain(sample, o.E)}</p><button type="button" class="secondary">${o.icon("speaker")}念給我聽</button></details></details>`,
      );
      at.querySelector(".tc").append(more);
      const t = more.querySelector("textarea");
      t.oninput = () => o.draft.set(t.value);
      if (o.draft.get()) more.open = true;
      more.querySelector(".un-sample button").onclick = () => o.talk(sample.replace(/[{}]/g, ""));
      acts.firstElementChild.onclick = () => o.done({ first: run.first, say: t.value });
      acts.firstElementChild.focus({ preventScroll: true });
      acts.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
    }
    ask(0);
  }
  L.TeachUI = { mount };
})(typeof window !== "undefined" ? window : globalThis);
