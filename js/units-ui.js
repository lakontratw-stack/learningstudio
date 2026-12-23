(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 國小教室的畫面（2026-12-23）：首頁是一張功課表；一個單元分四步：看 → 玩 → 練 → 說。
  const U = L.Units;
  const DAY = ["星期一", "星期二", "星期三", "星期四", "星期五"];
  const NUM = "零一二三四五六";
  let d = null; // { icon, E, sid, state, mutate, go, notice, talk, stamp, grade, math, onEnter }
  const drafts = new Map(); // 還沒寫完的「說」
  const shuffle = (a) => {
    const x = a.slice();
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [x[i], x[j]] = [x[j], x[i]];
    }
    return x;
  };
  const el = (html) => {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  const isEn = U.isEnglish;
  const lang = (t) => (isEn(t) ? ' lang="en"' : "");
  const plainZ = (t) => U.zyPlain(t, d.E);
  const zt = (t, u) => U.zyText(t, u, d.E);

  // ---------- 功課表 ----------
  function hub(root, deps) {
    d = deps;
    const rec = U.of(d.state(), d.sid);
    const n = rec.g || d.grade || 1;
    const now = new Date();
    const today = now.getDay();
    const due = U.due(d.state(), d.sid, now).length;
    const next = U.next(d.state(), d.sid, n, now);
    const list = U.byGrade(n);
    const read = list.filter((u) => rec.u[u.id]).length;
    root.innerHTML =
      `<div class="un-hub"><header class="un-hero"><div class="un-hero-in"><div class="un-hero-text"><h1>國小教室</h1><p class="un-lead">${read ? `${U.GRADE[n]}的 ${list.length} 個單元，讀過 ${read} 個。` : `${U.GRADE[n]}有 ${list.length} 個單元，一個大約十分鐘。`}</p><div class="un-hero-go">${next ? `<a class="button" href="#unit/${next.id}">讀「${d.E(next.t)}」</a>` : ""}${due ? `<a class="button${next ? " secondary" : ""}" href="#unit/daily">複習 ${due} 題</a>` : ""}</div></div>` +
      `<div class="un-grades" role="radiogroup" aria-label="選年級">${[1, 2, 3, 4, 5, 6].map((x) => `<button type="button" role="radio" aria-checked="${x === n}" tabindex="${x === n ? 0 : -1}" data-g="${x}" aria-label="${U.GRADE[x]}">${NUM[x]}</button>`).join("")}<span aria-hidden="true">年級</span></div></div></header>` +
      `<div class="un-week">${tableHTML(n, rec, today)}</div>` +
      `<details class="un-about"><summary>這些內容是怎麼來的？</summary><div><p>範圍照教育部的 108 課綱，每個單元下面都寫了是課綱的哪一條，可以點開原文。解說、例子和題目是自己寫的，不是哪一本課本的內容，順序也可能和學校教的不同。</p><p>重要的名詞、讀音和歷史年代，查過教育部的辭典和政府的資料。英語在課綱裡從三年級開始，一、二年級的兩個英語單元是先玩玩看。</p><p>不是每一句話都附了來源，也可能還有錯。發現哪裡怪怪的，先問老師或查課本，以學校教的為準。</p></div></details></div>`;
    const bs = Array.from(root.querySelectorAll(".un-grades button"));
    const pick = (x) => {
      d.mutate((s) => U.setGrade(s, d.sid, x));
      hub(root, deps);
      if (d.onEnter) d.onEnter();
      const b = root.querySelector(`.un-grades [data-g="${x}"]`);
      if (b) b.focus({ preventScroll: true });
    };
    bs.forEach((b, i) => {
      b.onclick = () => pick(i + 1);
      b.onkeydown = (e) => {
        const k = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (k) e.preventDefault(), pick(((i + k + 6) % 6) + 1);
      };
    });
  }
  function tableHTML(n, rec, today) {
    const math = d.math ? d.math(n) : [];
    const fresh = math.filter((x) => !x.best);
    const pool = fresh.length >= 5 ? fresh : [...fresh, ...math.filter((x) => x.best)];
    let mi = 0;
    return U.timetable(n)
      .map((day, i) => {
        const cells = day.map((x) => {
          if (x.kind === "unit") {
            const u = U.get(x.id),
              r = rec.u[u.id];
            return `<li><a class="un-cell is-${u.s}${r ? " is-done" : ""}" href="#unit/${u.id}"><small>${U.SUBJECTS[u.s].name}</small><b class="zy-on">${d.E(u.t)}</b>${r ? `<span class="un-tick" aria-label="讀過了，最好答對 ${r.r} 題，一共 ${r.t} 題">${d.icon("check")}${r.r} / ${r.t}</span>` : ""}</a></li>`;
          }
          if (x.kind === "math") {
            const m = pool[mi++];
            return `<li><a class="un-cell is-math${m && m.best ? " is-done" : ""}" href="#math${m ? "/" + m.id : ""}"><small>數學</small><b class="zy-on">${d.E(m ? m.title : "數學實驗室")}</b>${m && m.best ? `<span class="un-tick">${d.icon("check")}${m.best.r} / ${m.best.n}</span>` : ""}</a></li>`;
          }
          return `<li><a class="un-cell is-write" href="#write"><small>國語</small><b class="zy-on">寫字</b></a></li>`;
        });
        const on = today === i + 1;
        return `<section class="un-day${on ? " is-today" : ""}" aria-labelledby="un-d${i}"><h2 id="un-d${i}">${DAY[i]}${on ? "<em>今天</em>" : ""}</h2><ol>${cells.join("")}</ol></section>`;
      })
      .join("");
  }

  // ---------- 一個單元 ----------
  const STEP = [["look", "看"], ["play", "玩"], ["quiz", "練"], ["teach", "教"]];
  function unit(root, deps, id) {
    d = deps;
    const u = U.get(id);
    if (!u) return d.go("unit");
    const s = U.SUBJECTS[u.s];
    const run = { u, done: new Set(), wrong: [], right: 0, answered: 0 };
    root.innerHTML =
      `<article class="un is-${u.s}"><header class="un-top"><div class="un-top-in"><a class="un-back" href="#unit">${d.icon("back")}<span>功課表</span></a><p class="un-kick">${U.GRADE[u.g]}　${s.name}　${d.E(u.t)}</p><h1 class="zy-on"${lang(u.q)}>${d.E(u.q)}</h1></div></header>` +
      `<nav class="un-steps" aria-label="學習的步驟">${STEP.map(([k, name], i) => `<button type="button" data-step="${k}"${i ? ' aria-disabled="true"' : ""}><i>${i + 1}</i>${name}</button>`).join("")}</nav><div class="un-body zy-on zy-btn"></div>` +
      `<footer class="un-src"><p>${u.k.length ? `範圍：108 課綱${s.full}${u.s === "life" ? "" : "領域"}，${u.k.join("、")}（<a href="${s.src}" target="_blank" rel="noopener">看原文</a>）。` : "課綱的英語從三年級開始，這個單元是先玩玩看。"}名詞和讀音核對：<a href="https://dict.revised.moe.edu.tw/" target="_blank" rel="noopener">教育部《重編國語辭典修訂本》</a>。${u.v[0] === "timeline" ? `年代核對：<a href="https://www.taiwan.gov.tw/content_3.php" target="_blank" rel="noopener">政府英文入口網的歷史年表</a>。` : ""}${u.r ? `另外參考：${u.r.map(([n, h]) => `<a href="${h}" target="_blank" rel="noopener">${d.E(n)}</a>`).join("、")}。` : ""}${u.v[0] === "twmap" ? "地圖：內政部國土測繪中心縣市界（政府資料開放授權條款第 1 版），經 g0v twgeojson 合併、簡化。" : ""}解說和題目是自己寫的。</p></footer></article>`;
    const body = root.querySelector(".un-body");
    const nav = Array.from(root.querySelectorAll(".un-steps button"));
    const open = new Set(["look"]);
    const go = (k, focus = true) => {
      open.add(k);
      nav.forEach((b) => {
        const on = b.dataset.step === k;
        b.setAttribute("aria-current", on ? "step" : "false");
        b.classList.toggle("is-done", run.done.has(b.dataset.step));
        if (open.has(b.dataset.step)) b.removeAttribute("aria-disabled");
      });
      body.className = "un-body zy-on zy-btn at-" + k;
      ({ look, play, quiz, teach })[k](body, run, go);
      if (d.onEnter) d.onEnter();
      if (focus) {
        const h = body.querySelector("h2");
        if (h) {
          h.tabIndex = -1;
          h.focus({ preventScroll: true });
        }
        run.top();
      }
    };
    // 回到這一步的開頭：步驟那一條剛好貼在頁首（和其他貼在上面的東西）下面
    run.top = () => {
      const steps = root.querySelector(".un-steps");
      const head = (parseFloat(getComputedStyle(steps).top) || 0) + steps.getBoundingClientRect().height;
      g.scrollTo(0, Math.max(0, g.scrollY + body.getBoundingClientRect().top - head));
    };
    nav.forEach((b) => (b.onclick = () => (open.has(b.dataset.step) ? go(b.dataset.step) : d.notice("先做完前面的，再到這一步。"))));
    go("look", false);
  }
  const sfx = (name, k) => L.Sfx && L.Sfx.play(name, k);
  const nextBtn = (at, name, fn) => {
    const b = el(`<p class="un-next"><button type="button">${name}${d.icon("arrow")}</button></p>`);
    b.firstElementChild.onclick = fn;
    at.append(b);
    return b;
  };
  // 看：重點、可以動手的圖、容易弄錯的地方
  function look(at, run, go) {
    const u = run.u;
    at.innerHTML =
      `<div class="un-look"><div class="un-left"><div class="un-scene"><h2 class="visually-hidden">動手試試看</h2><figure></figure></div></div><ol class="un-c">${u.c.map(([t, x]) => `<li><h3 class="zy-on">${d.E(t)}</h3><p class="zy-on">${plainZ(x)}</p></li>`).join("")}</ol></div>` +
      `<aside class="un-no"><p class="un-no-a"><b>很多人以為</b><span class="zy-on">${plainZ(u.no[0])}</span></p><p class="un-no-b"><b>其實</b><span class="zy-on">${plainZ(u.no[1])}</span></p></aside>`;
    try {
      L.UnitScenes.draw(at.querySelector("figure"), u.v, { E: d.E, icon: d.icon, talk: d.talk });
    } catch (e) {
      at.querySelector(".un-left").remove();
      if (g.console) g.console.error(e);
    }
    nextBtn(at, "玩一玩", () => (run.done.add("look"), go("play")));
  }
  // 玩：分類、排順序、配對
  function play(at, run, go) {
    const p = run.u.p;
    const done = (text) => {
      run.done.add("play");
      const box = at.querySelector(".un-game");
      sfx("done");
      box.append(el(`<p class="un-good" role="status">${d.icon("check")}${text}</p>`));
      const n = nextBtn(at, "練幾題", () => go("quiz"));
      n.querySelector("button").focus({ preventScroll: true });
      n.scrollIntoView({ block: "nearest" });
    };
    const shake = (b) => {
      sfx("wrong");
      b.classList.remove("is-no");
      void b.offsetWidth;
      b.classList.add("is-no");
    };
    if (p.sort) {
      const items = shuffle(p.i);
      let i = 0,
        miss = 0,
        first = true;
      at.innerHTML = `<div class="un-game un-sort"><h2 class="zy-on">${d.E(p.q || "放到對的地方")}</h2><p class="un-item zy-on" aria-live="polite"></p><div class="un-bins" style="--n:${p.sort.length}">${p.sort.map((x) => `<div><button type="button" class="zy-on" data-read>${zt(x, run.u)}</button><ul></ul></div>`).join("")}</div><p class="un-tell" role="status"></p></div>`;
      const item = at.querySelector(".un-item"),
        tell = at.querySelector(".un-tell"),
        bins = Array.from(at.querySelectorAll(".un-bins > div"));
      const show = () => ((item.innerHTML = zt(items[i][0], run.u)), item.classList.toggle("is-short", Array.from(items[i][0]).length <= 2));
      bins.forEach((b, k) => (b.firstElementChild.onclick = () => {
        if (i >= items.length) return;
        if (items[i][1] !== k) {
          if (first) miss++;
          first = false;
          tell.textContent = `「${items[i][0]}」不放這裡，再想一想`;
          return shake(item);
        }
        b.lastElementChild.append(el(`<li>${zt(items[i][0], run.u)}</li>`));
        if (i < items.length - 1) sfx("right", i + 1);
        tell.textContent = "";
        first = true;
        if (++i < items.length) return show();
        item.remove();
        done(miss ? `全部放好了，${items.length} 樣裡有 ${items.length - miss} 樣一次就放對` : `${items.length} 樣，一次就全部放對`);
      }));
      show();
    } else if (p.order) {
      const list = shuffle(p.order);
      if (list.every((x, k) => x === p.order[k])) list.reverse();
      let i = 0,
        miss = 0;
      at.innerHTML = `<div class="un-game un-order"><h2 class="zy-on">${d.E(p.q || "照順序排好")}</h2><p class="un-how">從第一個開始，一個一個點</p><div class="un-two"><ul class="un-pool">${list.map((x) => `<li><button type="button" class="zy-on" data-read${lang(x)}>${zt(x, run.u)}</button></li>`).join("")}</ul><ol class="un-slots">${p.order.map(() => "<li></li>").join("")}</ol></div><p class="un-tell" role="status"></p></div>`;
      const slots = at.querySelectorAll(".un-slots li"),
        tell = at.querySelector(".un-tell");
      at.querySelectorAll(".un-pool button").forEach((b, k) => (b.onclick = () => {
        if (list[k] !== p.order[i]) {
          miss++;
          tell.textContent = i ? `「${p.order[i - 1]}」的下一個不是這個` : "第一個不是這個，再看看";
          return shake(b);
        }
        slots[i].textContent = list[k];
        if (i < list.length - 1) sfx("right", i + 1);
        slots[i].className = "is-in zy-on";
        if (isEn(list[k])) slots[i].lang = "en";
        b.disabled = true;
        tell.textContent = "";
        if (++i === list.length) done(miss ? "排好了。從頭再念一遍，記得更牢" : "一次就排對了");
      }));
    } else {
      const right = shuffle(p.pair.map((x) => x[1]));
      let a = null,
        n = 0,
        miss = 0;
      at.innerHTML = `<div class="un-game un-pair"><h2 class="zy-on">${d.E(p.q || "配成一對")}</h2><p class="un-how">先點左邊，再點右邊</p><div class="un-two"><ul>${p.pair.map(([x]) => `<li><button type="button" class="zy-on" data-read data-a aria-pressed="false"${lang(x)}>${zt(x, run.u)}</button></li>`).join("")}</ul><ul>${right.map((x) => `<li><button type="button" class="zy-on" data-read data-b${lang(x)}>${zt(x, run.u)}</button></li>`).join("")}</ul></div><p class="un-tell" role="status"></p></div>`;
      const A = Array.from(at.querySelectorAll("[data-a]")),
        B = Array.from(at.querySelectorAll("[data-b]")),
        tell = at.querySelector(".un-tell");
      const mark = () => A.forEach((x, k) => x.setAttribute("aria-pressed", String(k === a)));
      A.forEach((b, k) => (b.onclick = () => ((a = k), mark(), isEn(p.pair[k][0]) && d.talk(p.pair[k][0]))));
      B.forEach((b, k) => (b.onclick = () => {
        if (a === null) return void (tell.textContent = "先點左邊的一個");
        if (p.pair[a][1] !== right[k]) {
          miss++;
          tell.textContent = `「${p.pair[a][0]}」不是配這個，再試試`;
          return shake(b);
        }
        n++;
        if (n < p.pair.length) sfx("right", n);
        [A[a], b].forEach((x) => ((x.disabled = true), (x.dataset.n = n)));
        tell.textContent = `${p.pair[a][0]}，${p.pair[a][1]}`;
        a = null;
        mark();
        if (n === p.pair.length) done(miss ? "全部配好了" : "一次就全部配對");
      }));
    }
  }
  // 一題：回傳答對了嗎（只算第一次）
  function ask(at, z, head, next, u) {
    const opts = shuffle(z[1].map((x, i) => ({ x, ok: i === 0 })));
    at.innerHTML = `<div class="un-ask"><p class="un-count">${head}</p><h2 class="zy-on">${zt(z[0], u)}</h2><ul class="un-opts">${opts.map((o) => `<li><button type="button" class="un-opt zy-on${/^[\u3105-\u312fˊˇˋ˙]+$/.test(o.x) ? " is-zy" : ""}" data-read${lang(o.x)}>${zt(o.x, u)}</button></li>`).join("")}</ul><div class="un-why" role="status"></div></div>`;
    const bs = Array.from(at.querySelectorAll(".un-opt")),
      why = at.querySelector(".un-why");
    bs.forEach((b, i) => (b.onclick = () => {
      if (b.closest(".is-shown")) return;
      const ok = opts[i].ok;
      if (L.Sfx && L.Sfx.result) L.Sfx.result(ok);
      at.querySelector(".un-opts").classList.add("is-shown");
      bs.forEach((x, k) => {
        if (opts[k].ok) x.classList.add("is-yes");
        else if (k === i) x.classList.add("is-wrong");
        else x.classList.add("is-off");
      });
      why.innerHTML = `<p class="${ok ? "is-ok" : "is-bad"}"><b>${ok ? "答對了" : `答案是「${d.E(z[1][0])}」`}</b><span class="zy-on">${plainZ(z[2])}</span></p>`;
      next(ok, why);
    }));
  }
  function quiz(at, run, go) {
    const z = run.u.z;
    let i = 0;
    run.right = 0;
    run.wrong = [];
    const show = () =>
      ask(at, z[i], `第 ${i + 1} 題，一共 ${z.length} 題`, (ok, why) => {
        if (ok) run.right++;
        else run.wrong.push(i);
        const last = i === z.length - 1;
        const b = nextBtn(why, last ? "換你教說說" : "下一題", () => {
          if (last) return run.done.add("quiz"), go("teach");
          i++;
          show();
          if (d.onEnter) d.onEnter();
          at.querySelector("h2").tabIndex = -1;
          at.querySelector("h2").focus({ preventScroll: true });
        });
        b.querySelector("button").focus({ preventScroll: true });
        b.scrollIntoView({ block: "nearest" });
      }, run.u);
    show();
  }
  // 教：說說搞不懂，換孩子教他；考過了才算讀完（js/teach-ui.js）
  function teach(at, run) {
    const u = run.u;
    if (!L.TeachUI || !L.TeachUI.mount || !L.Teach.get(u.id)) return say(at, run);
    const old = U.of(d.state(), d.sid).u[u.id];
    L.TeachUI.mount(at, {
      unit: u,
      E: d.E,
      icon: d.icon,
      talk: d.talk,
      top: run.top,
      old: old ? old.s : "",
      draft: { get: () => drafts.get(u.id) || "", set: (t) => drafts.set(u.id, t) },
      done: ({ first, say: text }) => finish(run, text, first),
    });
  }
  // 說：用自己的話說給別人聽，再對照檢查重點（沒有教說說的題目時才用）
  function say(at, run) {
    const u = run.u,
      [q, points, sample] = u.y;
    const old = U.of(d.state(), d.sid).u[u.id];
    at.innerHTML =
      `<div class="un-say"><h2 class="zy-on">${zt(q, u)}</h2><p class="un-how">說給家人聽，或把你說的寫下來</p><label class="visually-hidden" for="un-t">我的說法</label><textarea id="un-t" rows="4" maxlength="${U.SAY_MAX}" placeholder="我會這樣說……">${d.E(drafts.get(u.id) || (old ? old.s : ""))}</textarea>` +
      `<fieldset class="un-check"><legend>有說到這些嗎？</legend>${points.map((x) => `<label><input type="checkbox"><span>${plainZ(x)}</span></label>`).join("")}</fieldset>` +
      `<details class="un-sample"><summary>說完了，看看別人怎麼說</summary><p class="zy-on"${lang(sample)}>${plainZ(sample)}</p><button type="button" class="secondary">${d.icon("speaker")}念給我聽</button></details><p class="un-next"><button type="button" id="un-end">完成${d.icon("check")}</button></p></div>`;
    const t = at.querySelector("textarea");
    t.oninput = () => drafts.set(u.id, t.value);
    at.querySelector(".un-sample button").onclick = () => d.talk(sample.replace(/[{}]/g, ""));
    at.querySelector("#un-end").onclick = () => {
      const boxes = Array.from(at.querySelectorAll(".un-check input"));
      const left = boxes.filter((x) => !x.checked).length;
      if (left === boxes.length && !t.value.trim() && !at.dataset.sure) {
        at.dataset.sure = "1";
        d.notice("先試著說一次，再勾勾看說到了哪些。真的不想說，再按一次完成。");
        return;
      }
      delete at.dataset.sure;
      finish(run, t.value);
    };
  }
  function finish(run, text, exam) {
    const u = run.u,
      total = u.z.length;
    const res = d.mutate((s) => U.finish(s, d.sid, u.id, { right: run.right, total, wrong: run.wrong, say: text, exam }));
    drafts.delete(u.id);
    const next = U.next(d.state(), d.sid, u.g);
    const root = document.querySelector(".un").parentNode;
    // 第一次讀完：小鎮上那塊地可以蓋東西了
    const plot = res.first && d.plot ? d.plot(u.id) : "";
    root.innerHTML =
      `<div class="un-end is-${u.s}${plot ? " has-plot" : ""}">${plot}<div class="un-end-in"><p class="un-score"><b>${run.right}</b><span>/ ${total}</span></p><h1>${run.right === total ? `「${d.E(u.t)}」都懂了` : `「${d.E(u.t)}」讀完了`}</h1><p class="un-lead">${run.wrong.length ? `答錯的 ${run.wrong.length} 題，明天會再出來一次。` : res.first ? "第一次就全部答對。" : "這次全部答對。"}${exam === undefined ? "" : exam === 100 ? "說說也考了一百分，是你教會他的。" : "說說訂正以後也全對了，是你教會他的。"}</p>` +
      `${run.wrong.length ? `<ul class="un-miss">${run.wrong.map((k) => `<li><p>${d.E(u.z[k][0])}</p><p><b>${d.E(u.z[k][1][0])}</b>　${plainZ(u.z[k][2])}</p></li>`).join("")}</ul>` : ""}` +
      `<div class="actions">${plot ? `<a class="button" href="#town">去小鎮看「${d.E(L.TownData.WHERE.get(u.id).name)}」蓋起來</a>` : ""}${next ? `<a class="button${plot ? " secondary" : ""}" href="#unit/${next.id}">下一個：${d.E(next.t)}</a>` : ""}<a class="button secondary" href="#unit">回功課表</a>${plot ? "" : `<a class="button secondary" href="#home">回到今天</a>`}</div></div></div>`;
    const h = root.querySelector("h1");
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
    g.scrollTo(0, 0);
    if (d.stamp) d.stamp();
    if (d.onEnter) d.onEnter();
  }

  // ---------- 複習：答錯過的題目，隔幾天再考一次 ----------
  function daily(root, deps) {
    d = deps;
    const keys = U.due(d.state(), d.sid).slice(0, 10);
    if (!keys.length) {
      root.innerHTML = `<div class="un-end"><h1>今天沒有要複習的題目</h1><p class="un-lead">在國小教室答錯的題目，隔天會放到這裡，再考一次。</p><div class="actions center"><a class="button" href="#unit">到功課表選一個單元</a></div></div>`;
      return;
    }
    root.innerHTML = `<div class="un un-daily"><header class="un-top"><div class="un-top-in"><a class="un-back" href="#unit">${d.icon("back")}<span>功課表</span></a><h1>再考一次</h1></div></header><div class="un-body zy-on zy-btn at-quiz"></div></div>`;
    const at = root.querySelector(".un-body");
    let i = 0,
      right = 0,
      gone = 0;
    const show = () => {
      const x = U.question(keys[i]);
      ask(at, x.z, `第 ${i + 1} 題，一共 ${keys.length} 題　${U.GRADE[x.unit.g]}${U.SUBJECTS[x.unit.s].name}「${d.E(x.unit.t)}」`, (ok, why) => {
        const r = d.mutate((s) => U.review(s, d.sid, keys[i], ok));
        if (ok) right++;
        if (r && r.done) gone++;
        why.append(el(`<p class="un-when">${r && r.done ? "連續答對三次，這一題學會了，不再出現。" : r ? `${r.days === 1 ? "明天" : r.days + " 天後"}再考一次。` : ""}</p>`));
        const last = i === keys.length - 1;
        const b = nextBtn(why, last ? "看結果" : "下一題", () => {
          if (!last) return i++, show(), d.onEnter && d.onEnter();
          root.innerHTML = `<div class="un-end"><p class="un-score"><b>${right}</b><span>/ ${keys.length}</span></p><h1>複習完了</h1><p class="un-lead">${gone ? `有 ${gone} 題學會了，不會再出現。` : "隔幾天再考一次，記得更久。"}</p><div class="actions center"><a class="button" href="#unit">回功課表</a><a class="button secondary" href="#home">回到今天</a></div></div>`;
          g.scrollTo(0, 0);
          if (d.stamp) d.stamp();
        });
        b.querySelector("button").focus({ preventScroll: true });
      }, x.unit);
    };
    show();
    if (d.onEnter) d.onEnter();
  }
  L.UnitsUI = { hub, unit, daily };
})(typeof window !== "undefined" ? window : globalThis);
