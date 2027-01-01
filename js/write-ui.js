(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 寫字練習的畫面（2026-12-23）：描紅本。還沒寫過的字是紅的，寫會了變成黑的。
  // 練習分三步：看筆順 → 描一描 → 自己寫（看注音寫國字，寫完再和標準字疊起來比）。
  const W = L.Write;
  const NS = "http://www.w3.org/2000/svg";
  const GRADE = ["注音", "一年級", "二年級", "三年級", "四年級", "五年級", "六年級"];
  const STATE = { new: "還沒寫過", again: "要再練", due: "該複習了", know: "會寫了" };
  let d = null; // { icon, E, state, sid, mutate, go, notice, talk, stamp, grade }
  const el = (html) => {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  const svgEl = (name, attrs) => {
    const x = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs || {})) x.setAttribute(k, v);
    return x;
  };
  const still = () => g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- 字 ----------
  // 一個字畫成一條路徑（小格子用）；還沒讀到筆順時先用字型
  function inkHTML(c, upto) {
    const gl = W.glyph(c);
    if (!gl) return `<text x="512" y="800" text-anchor="middle" font-size="800">${d.E(c)}</text>`;
    const list = upto === undefined ? gl.strokes : gl.strokes.slice(0, upto);
    return `<path class="${gl.zy ? "hw-line-ink" : "hw-ink"}" d="${list.map((s) => s.d).join("")}"/>`;
  }
  const cell = (c, cls) => `<span class="hw-cell ${cls || ""}"><svg viewBox="0 0 1024 1024" aria-hidden="true">${inkHTML(c)}</svg></span>`;
  const zySyl = (c) => (W.ZY.includes(c) || !L.Zhuyin || !L.Zhuyin.ready() ? "" : L.Zhuyin.reading(c));
  // 一個詞，要寫的那個字標注音：hole 是把那個字挖空（看注音寫國字）
  function wordHTML(word, c, hole) {
    if (W.ZY.includes(c)) return `<span class="hw-w">${d.E(word)}</span>`;
    let hit = false;
    const list = L.Zhuyin && L.Zhuyin.ready() ? L.Zhuyin.annotate(word) : Array.from(word, (x) => ({ c: x, z: "" }));
    return `<span class="hw-w">${list
      .map((x) => {
        if (x.c !== c || hit) return d.E(x.c);
        hit = true;
        const body = hole ? `<i class="hw-hole"></i>` : d.E(c);
        return x.z ? `<zy-c class="zy" data-z="${d.E(L.Zhuyin.glyph(x.z))}">${body}</zy-c>` : body;
      })
      .join("")}</span>`;
  }
  // 帶了自己的詞來的（學校教材）先用
  const wordsOf = (c) => (d && d.list && d.list.words && d.list.words[c]) || (L.WriteSets ? L.WriteSets.words(c) : []);
  // 念出來：「學，學校的學」
  const sayText = (c) => {
    const w = wordsOf(c)[0];
    return W.ZY.includes(c) ? w || c : w ? `${w}的${c}` : c;
  };

  // ---------- 首頁 ----------
  function hub(root, deps) {
    d = deps;
    const sid = d.sid;
    const rec = W.of(d.state(), sid);
    const tab = rec.g === null ? d.grade : rec.g;
    const t = W.today(d.state(), sid, new Date(), 6, d.grade);
    const n = t.chars.length;
    const back = t.chars.filter((c) => rec.c[c]).length;
    const note = t.done && !n ? "" : [back ? `${back} 個該複習的` : "", n - back ? `${n - back} 個新的字` : ""].filter(Boolean).join("，");
    root.innerHTML =
      `<div class="hw-hub"><header class="hw-hero"><div class="hw-hero-in"><div class="hw-hero-text"><h1>寫字</h1><p class="hw-lead">紅色的字還沒寫過。寫會了，就變成黑色的。</p>` +
      (n ? `<a class="button hw-go" href="#write/today">${t.wrote ? "再寫" : "寫今天的"} ${n} 個字</a><p class="hw-note">${note}${t.wrote ? `。今天已經寫了 ${t.wrote} 個` : ""}</p>` : `<p class="hw-note">這個年級的字都寫過了。換一個年級，或把課本的生字打進來。</p>`) +
      `</div><div class="hw-sheet" aria-hidden="true">${t.chars.map((c) => `<span class="hw-cell is-${W.stateOf(rec, c)}" data-c="${d.E(c)}"><svg viewBox="0 0 1024 1024"></svg></span>`).join("")}</div></div></header>` +
      `<div class="hw-body"><div class="hw-tabs" role="tablist" aria-label="選要寫的字">${[...GRADE, "我的生字"].map((name, i) => `<button type="button" role="tab" id="hw-t${i}" aria-controls="hw-list" aria-selected="false" tabindex="-1" data-g="${i}">${name}</button>`).join("")}</div>` +
      `<section id="hw-list" role="tabpanel" aria-live="off"></section><p class="hw-src">國字是照筆畫多少、常不常用、還有共同的部件編的，不是課本的生字表。筆順和教育部的標準逐字核對過。<a href="#about">字形的授權</a></p></div></div>`;
    const tabs = Array.from(root.querySelectorAll(".hw-tabs button"));
    const show = (i, save) => {
      tabs.forEach((b, k) => {
        b.setAttribute("aria-selected", String(k === i));
        b.tabIndex = k === i ? 0 : -1;
      });
      if (save && i < 7 && i !== W.of(d.state(), sid).g) d.mutate((s) => W.setGrade(s, sid, i));
      const bar = tabs[i].parentNode;
      if (bar.scrollWidth > bar.clientWidth) bar.scrollLeft = tabs[i].offsetLeft - bar.offsetLeft - (bar.clientWidth - tabs[i].offsetWidth) / 2;
      const box = root.querySelector("#hw-list");
      box.setAttribute("aria-labelledby", "hw-t" + i);
      if (i === 7) mine(box);
      else sets(box, L.WriteSets.sets.filter((x) => x.grade === i).map((x) => ({ id: x.id, title: x.title, chars: x.items.map((y) => y.c) })));
    };
    tabs.forEach((b, i) => {
      b.onclick = () => show(i, true);
      b.onkeydown = (e) => {
        const k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!k) return;
        e.preventDefault();
        const j = (i + k + tabs.length) % tabs.length;
        tabs[j].focus();
        show(j, true);
      };
    });
    const first = d.tab === "mine" ? 7 : tab;
    show(first, false);
    // 今天的字：讀好筆順後，第一個字自己寫一遍
    W.load(t.chars)
      .then(async () => {
        const cells = Array.from(root.querySelectorAll(".hw-sheet .hw-cell"));
        cells.forEach((x) => (x.firstElementChild.innerHTML = inkHTML(x.dataset.c)));
        if (still()) return;
        for (const x of cells) {
          if (!x.isConnected) return;
          if (!x.classList.contains("is-new")) continue;
          const layer = svgEl("g", {});
          x.firstElementChild.append(layer);
          await writeAll(layer, x.dataset.c, 0.5, () => x.isConnected);
          await wait(500);
          layer.remove();
          break;
        }
      })
      .catch(() => {});
  }
  function sets(box, list) {
    const rec = W.of(d.state(), d.sid);
    const draw = () => {
      box.innerHTML = `<ul class="hw-sets">${list
        .map((x) => {
          const know = x.chars.filter((c) => rec.c[c] && rec.c[c][0] > 0).length;
          return `<li><a class="hw-set" href="#write/${x.id}"><span class="hw-set-name"><b>${d.E(x.title)}</b><small>${know === x.chars.length ? "都會寫了" : know ? `會寫 ${know} / ${x.chars.length}` : `${x.chars.length} 個字`}</small></span><span class="hw-cells">${x.chars
            .map((c) => {
              const st = W.stateOf(rec, c);
              return `<span class="hw-cell is-${st}" title="${STATE[st]}"><svg viewBox="0 0 1024 1024" aria-hidden="true">${inkHTML(c)}</svg><span class="visually-hidden">${d.E(c)}（${STATE[st]}）</span></span>`;
            })
            .join("")}</span></a></li>`;
        })
        .join("")}</ul>`;
    };
    draw();
    const need = list.flatMap((x) => x.chars).filter((c) => !W.glyph(c));
    if (need.length)
      W.load(need)
        .then(() => box.isConnected && box.querySelector(".hw-sets") && draw())
        .catch((e) => d.notice(e.message, true));
  }
  function mine(box, edit) {
    const rec = W.of(d.state(), d.sid);
    const cur = edit ? rec.mine.find((x) => x.id === edit) : null;
    box.innerHTML =
      `<form class="hw-mine"><div class="hw-mine-t"><label for="hw-t">哪一課</label><input id="hw-t" maxlength="20" placeholder="國語第五課" value="${cur ? d.E(cur.t) : ""}" required></div><div class="hw-mine-w"><label for="hw-w">這一課的生字</label><input id="hw-w" class="hw-type" lang="zh-Hant" autocomplete="off" placeholder="蝴蝶飛舞" value="${cur ? d.E(cur.w) : ""}" required></div><button type="submit">${cur ? "存起來" : "加進來"}</button>${cur ? `<button type="button" class="secondary" data-x>不改了</button>` : ""}<p class="hw-mine-note" role="status">直接連著打就好，一組最多 40 個字。</p></form>` +
      `<div class="hw-mine-list"></div>`;
    const form = box.querySelector("form"),
      note = box.querySelector(".hw-mine-note"),
      w = box.querySelector("#hw-w");
    const check = () => {
      const p = W.parseMine(w.value);
      if (!w.value.trim()) note.textContent = "直接連著打就好，一組最多 40 個字。";
      else note.textContent = `${p.chars.length} 個字可以練習${p.missing.length ? `。這幾個字還沒有筆順資料，先不放：${p.missing.join("")}` : ""}${p.chars.length > 40 ? "。一組最多 40 個，請分成兩組" : ""}`;
      return p;
    };
    w.oninput = check;
    if (cur) check();
    const x = box.querySelector("[data-x]");
    if (x) x.onclick = () => mine(box);
    form.onsubmit = (e) => {
      e.preventDefault();
      const p = check();
      try {
        d.mutate((s) => W.saveMine(s, d.sid, cur ? cur.id : "", box.querySelector("#hw-t").value, p.chars));
        d.notice(cur ? "生字改好了。" : `加進來了，${p.chars.length} 個字。`);
        mine(box);
      } catch (err) {
        note.textContent = err.message;
      }
    };
    const list = box.querySelector(".hw-mine-list");
    if (!rec.mine.length) return;
    sets(list, rec.mine.slice().reverse().map((m) => ({ id: m.id, title: m.t, chars: Array.from(m.w) })));
    const tools = () =>
      list.querySelectorAll(".hw-sets > li").forEach((li) => {
        if (li.querySelector(".hw-edit")) return;
        const id = li.querySelector("a").getAttribute("href").split("/")[1];
        const p = el(`<p class="hw-edit"><button type="button" class="text-btn" data-e>改這一組</button><button type="button" class="text-btn" data-r>刪掉</button></p>`);
        p.querySelector("[data-e]").onclick = () => mine(box, id);
        p.querySelector("[data-r]").onclick = (e) => {
          // 按第二次才真的刪
          if (e.currentTarget.dataset.sure) {
            d.mutate((s) => W.removeMine(s, d.sid, id));
            mine(box);
          } else {
            e.currentTarget.dataset.sure = "1";
            e.currentTarget.textContent = "再按一次就刪掉（寫過的紀錄會留著）";
          }
        };
        li.append(p);
      });
    tools();
    new MutationObserver(tools).observe(list, { childList: true });
  }

  // ---------- 一筆一筆寫出來（動畫） ----------
  let clip = 0;
  function writeOne(layer, gl, i, speed = 1) {
    const s = gl.strokes[i];
    const ms = still() ? 1 : (300 + s.len * 1.05) * speed;
    let path;
    if (gl.zy) {
      path = svgEl("path", { d: s.d, class: "hw-line-ink" });
      layer.append(path);
    } else {
      const id = `hw-c${++clip}`;
      const c = svgEl("clipPath", { id });
      c.append(svgEl("path", { d: s.d }));
      path = svgEl("path", { d: "M" + s.m.map((p) => p.join(" ")).join("L"), class: "hw-brush", "clip-path": `url(#${id})` });
      layer.append(c, path);
    }
    const n = s.len + 200;
    path.style.strokeDasharray = `${n} ${n}`;
    if (!path.animate || ms < 2) return Promise.resolve();
    const a = path.animate([{ strokeDashoffset: s.len + 100 }, { strokeDashoffset: 0 }], { duration: ms, easing: "cubic-bezier(.45,.05,.4,1)" });
    return a.finished.catch(() => {});
  }
  async function writeAll(layer, c, speed, alive, onStroke) {
    const gl = W.glyph(c);
    for (let i = 0; i < gl.strokes.length; i++) {
      if (!alive()) return false;
      if (onStroke) onStroke(i);
      await writeOne(layer, gl, i, speed);
      await wait(still() ? 420 : 200 * speed);
    }
    return alive();
  }

  // ---------- 練習 ----------
  const STEPS = [
    ["watch", "看筆順"],
    ["trace", "描一描"],
    ["free", "自己寫"],
  ];
  const TELL = {
    short: (w) => `太短了，再寫一次。這一筆${w}`,
    long: (w) => `太長了，再寫一次。這一筆${w}`,
    back: (w) => `方向反了。這一筆${w}`,
    place: () => "位置差太多了。看看格子的中線，再寫一次",
    shape: (w) => `還不太像，再寫一次。這一筆${w}`,
  };
  let run = null;
  async function play(root, deps, id) {
    d = deps;
    const sid = d.sid;
    const rec = W.of(d.state(), sid);
    // deps.list：別的地方帶來的字（學校教材的生字），{ title, chars, words: { 字: [詞] } }；deps.back：寫完、按返回去哪裡
    const src = deps.list ? { id, ...deps.list } : id === "today" ? { id, title: "今天的字", chars: W.today(d.state(), sid, new Date(), 6, d.grade).chars } : W.listOf(d.state(), sid, id);
    const back = deps.back || { href: "#write", t: "寫字", end: "回到寫字" };
    if (!src || !src.chars.length) {
      d.go("write");
      return;
    }
    const chars = Array.isArray(deps.only) && deps.only.length ? deps.only : src.chars;
    const me = (run = { id, title: src.title, chars, at: 0, results: [], token: 0 });
    root.innerHTML = `<div class="hw-play"><p class="hw-wait" role="status">拿紙筆中…</p></div>`;
    try {
      await W.load(chars);
    } catch (e) {
      if (run === me) root.innerHTML = `<div class="empty"><h2>筆順還沒讀到</h2><p>${d.E(e.message)}</p><div class="actions center"><a class="button" href="${back.href}">${d.E(back.end)}</a></div></div>`;
      return;
    }
    if (run !== me || !root.querySelector(".hw-play")) return;
    root.innerHTML =
      `<div class="hw-play"><header class="hw-bar"><a class="hw-back" href="${back.href}">${d.icon("back")}<span>${d.E(back.t)}</span></a><h1>${d.E(src.title)}</h1><ol class="hw-line" aria-label="這次要寫的字">${chars.map(() => `<li><svg viewBox="0 0 1024 1024" aria-hidden="true"></svg></li>`).join("")}</ol></header>` +
      `<div class="hw-main"><div class="hw-board"><svg viewBox="0 0 1024 1024" role="img" aria-label="寫字的格子"><g class="hw-grid"><path d="M512 0V1024M0 512H1024"/></g><g class="hw-ghost"></g><g class="hw-done"></g><g class="hw-hint"></g><g class="hw-tip"></g><polyline class="hw-now"/></svg></div>` +
      `<div class="hw-side"><div class="hw-word"></div><p class="hw-tell" role="status"></p><div class="hw-steps" role="group" aria-label="練習的步驟">${STEPS.map(([k, name]) => `<button type="button" data-step="${k}" aria-pressed="false">${name}</button>`).join("")}</div><ol class="hw-order" aria-label="筆順"></ol><div class="hw-acts"></div></div></div></div>`;
    const $ = (s) => root.querySelector(s);
    const board = $(".hw-board svg"),
      ghost = $(".hw-ghost"),
      done = $(".hw-done"),
      hint = $(".hw-hint"),
      tip = $(".hw-tip"),
      now = $(".hw-now"),
      tell = $(".hw-tell"),
      acts = $(".hw-acts"),
      order = $(".hw-order"),
      word = $(".hw-word");
    const line = Array.from(root.querySelectorAll(".hw-line li"));
    let gl = null,
      step = "",
      i = 0,
      wrong = new Set(),
      tries = 0,
      off = [],
      own = [],
      open = false; // 現在可以寫嗎
    const alive = (t) => () => run === me && me.token === t && root.contains(board);
    const c = () => chars[me.at];
    const way = (k) => W.wayText(gl.strokes[k].m);
    const button = (html, fn, cls) => {
      const b = el(`<button type="button" class="${cls || "secondary"}">${html}</button>`);
      b.onclick = fn;
      acts.append(b);
      return b;
    };
    const paintLine = () =>
      line.forEach((li, k) => {
        const r = me.results[k];
        li.className = r ? (r.ok ? "is-ok" : "is-again") : k === me.at ? "is-on" : "";
        li.firstElementChild.innerHTML = r ? inkHTML(chars[k]) : "";
        if (k === me.at) li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
      });
    function paintWord() {
      const hole = step === "free" && i < gl.strokes.length;
      const ws = wordsOf(c());
      const z = zySyl(c());
      const one = gl.zy
        ? `<b class="hw-big">${hole ? `<i class="hw-hole"></i>` : d.E(c())}</b>`
        : `<b class="hw-big">${z ? `<zy-c class="zy" data-z="${d.E(L.Zhuyin.glyph(z))}">${hole ? `<i class="hw-hole"></i>` : d.E(c())}</zy-c>` : hole ? `<i class="hw-hole"></i>` : d.E(c())}</b>`;
      word.innerHTML =
        (ws.length && !gl.zy ? `<b class="hw-big">${wordHTML(ws[0], c(), hole)}</b>${ws[1] ? `<span class="hw-more">${wordHTML(ws[1], c(), hole)}</span>` : ""}` : one + (ws[0] ? `<span class="hw-more">${d.E(ws[0])}</span>` : "")) +
        `<button type="button" class="hw-say" aria-label="念出來">${d.icon("speaker")}</button>`;
      word.querySelector(".hw-say").onclick = () => d.talk(sayText(c()));
    }
    function paintOrder(k) {
      order.hidden = step === "free" && i < gl.strokes.length;
      if (order.dataset.c !== c()) {
        order.dataset.c = c();
        order.innerHTML = gl.strokes.map((s, n) => `<li><svg viewBox="0 0 1024 1024" aria-hidden="true"><path class="${gl.zy ? "hw-line-ink" : "hw-ink"} was" d="${gl.strokes.slice(0, n).map((x) => x.d).join("")}"/><path class="${gl.zy ? "hw-line-ink" : "hw-ink"} on" d="${s.d}"/></svg><span>${n + 1}</span></li>`).join("");
      }
      Array.from(order.children).forEach((li, n) => li.classList.toggle("is-on", n === k));
    }
    // 起筆的地方：一個有號碼的點，加一小段要走的方向
    function paintTip() {
      tip.innerHTML = "";
      if (step !== "trace" || i >= gl.strokes.length) return;
      const m = W.resample(gl.strokes[i].m, 21);
      const p = m[0],
        q = m[Math.min(20, Math.max(2, Math.round((120 / Math.max(gl.strokes[i].len, 1)) * 20)))];
      const a = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
      tip.innerHTML = `<polyline class="hw-path" points="${m.map((x) => x.map(Math.round).join(",")).join(" ")}"/><g transform="translate(${p[0]} ${p[1]})"><path class="hw-arrow" transform="rotate(${a})" d="M44 -20 78 0 44 20Z"/><circle r="36"/><text y="15" text-anchor="middle">${i + 1}</text></g>`;
    }
    const say = (t, bad) => {
      tell.textContent = t;
      tell.classList.toggle("is-bad", Boolean(bad));
    };
    const clear = () => {
      ghost.innerHTML = done.innerHTML = hint.innerHTML = tip.innerHTML = "";
      now.setAttribute("points", "");
    };
    async function begin(s) {
      const t = ++me.token;
      step = s;
      i = 0;
      wrong = new Set();
      tries = 0;
      off = [];
      own = [];
      open = false;
      gl = W.glyph(c());
      clear();
      root.querySelectorAll(".hw-steps button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.step === s)));
      $(".hw-play").dataset.step = s;
      paintLine();
      paintWord();
      paintOrder(-1);
      acts.innerHTML = "";
      if (s === "watch") {
        ghost.innerHTML = inkHTML(c());
        say(`${gl.strokes.length} 筆，看清楚每一筆從哪裡開始`);
        button("描一描", () => begin("trace"), "primary");
        await wait(350);
        const ok = await writeAll(done, c(), L.Read && L.Read.pref && L.Read.pref().slow ? 1.7 : 1, alive(t), (k) => paintOrder(k));
        if (!ok) return;
        paintOrder(-1);
        button(`${d.icon("refresh")}再看一次`, () => begin("watch"));
        say("看完了，換你描一描");
        return;
      }
      if (s === "trace") {
        ghost.innerHTML = inkHTML(c());
        say(`第 1 筆，${way(0)}`);
        paintOrder(0);
        paintTip();
      } else say(gl.zy ? "這個音怎麼寫？寫在格子裡" : "看注音，把字寫在格子裡");
      open = true;
      button(`${d.icon("refresh")}重寫`, () => begin(step));
      if (s === "free") button("想不起來", () => peek());
    }
    // 想不起來：這一筆寫給他看，算這一筆要再練
    async function peek() {
      if (!open || i >= gl.strokes.length) return;
      const t = me.token;
      wrong.add(i);
      say(`第 ${i + 1} 筆，${way(i)}`);
      hint.innerHTML = "";
      await writeOne(hint, gl, i, 1);
      await wait(700);
      if (alive(t)()) hint.innerHTML = "";
    }
    const shift = () => {
      if (step !== "free" || !off.length) return [0, 0];
      return [0, 1].map((k) => Math.max(-140, Math.min(140, off.reduce((s, x) => s + x[k], 0) / off.length)));
    };
    function stroke(pts) {
      const free = step === "free";
      const r = W.judge(gl, i, pts, { free, shift: shift() });
      if (!r.ok) {
        wrong.add(i);
        tries++;
        if (L.Sfx) L.Sfx.play("wrong");
        say(r.why === "order" ? `那是第 ${r.at + 1} 筆。先寫第 ${i + 1} 筆，${way(i)}` : TELL[r.why](way(i)), true);
        const bad = svgEl("polyline", { points: pts.map((p) => p.map(Math.round).join(",")).join(" "), class: "hw-bad" });
        board.append(bad);
        setTimeout(() => bad.remove(), 650);
        if (tries >= 2) {
          const t = me.token;
          hint.innerHTML = "";
          writeOne(hint, gl, i, 1).then(() => wait(600)).then(() => alive(t)() && (hint.innerHTML = ""));
        }
        return;
      }
      tries = 0;
      hint.innerHTML = "";
      if (L.Sfx) L.Sfx.play(i === gl.strokes.length - 1 ? "right" : "stroke", i === gl.strokes.length - 1 ? 3 : i);
      const a = W.resample(pts, 20),
        b = W.resample(gl.strokes[i].m, 20);
      off.push([0, 1].map((k) => a.reduce((s, p, n) => s + p[k] - b[n][k], 0) / 20));
      own.push(pts);
      if (free) done.append(svgEl("polyline", { points: pts.map((p) => p.map(Math.round).join(",")).join(" "), class: "hw-own" }));
      else done.append(svgEl("path", { d: gl.strokes[i].d, class: gl.zy ? "hw-line-ink" : "hw-ink" }));
      i++;
      if (i < gl.strokes.length) {
        if (!free) {
          say(`第 ${i + 1} 筆，${way(i)}`);
          paintOrder(i);
          paintTip();
        } else say(i === gl.strokes.length - 1 ? "最後一筆" : `很好，還有 ${gl.strokes.length - i} 筆`);
        return;
      }
      open = false;
      tip.innerHTML = "";
      acts.innerHTML = "";
      if (!free) {
        paintOrder(-1);
        say(wrong.size ? "描完了。再描一次，或自己寫寫看" : "每一筆都描對了，自己寫寫看");
        button("自己寫", () => begin("free"), "primary");
        button(`${d.icon("refresh")}再描一次`, () => begin("trace"));
        return;
      }
      finish();
    }
    function finish() {
      const miss = wrong.size,
        total = gl.strokes.length;
      const res = d.mutate((s) => W.record(s, sid, c(), miss, total));
      const before = me.results[me.at];
      // 同一輪裡再寫一次：留比較好的那一次
      if (!before || miss <= before.miss) me.results[me.at] = { c: c(), miss, ok: res.ok, own, zy: gl.zy };
      ghost.innerHTML = inkHTML(c());
      $(".hw-play").dataset.step = "compare";
      paintLine();
      paintWord();
      paintOrder(-1);
      say(miss ? (res.ok ? `寫好了，有 ${miss} 筆重寫過。紅色是標準的字，比比看` : `有 ${miss} 筆要再練。紅色是標準的字，比比看`) : "每一筆都對。紅色是標準的字，比比看");
      const last = me.results.filter(Boolean).length === chars.length;
      const next = () => {
        if (last) return page();
        do me.at = (me.at + 1) % chars.length;
        while (me.results[me.at]);
        begin(start());
      };
      if (res.ok) button(last ? "寫完了" : "下一個字", next, "primary");
      else {
        button("描一描再寫", () => begin("trace"), "primary");
        button(last ? "先這樣" : "下一個字", next);
      }
      if (res.ok) button(`${d.icon("refresh")}再寫一次`, () => begin("free"));
    }
    // 這個字從哪一步開始：沒寫過的先看，上次沒寫好的先描，會寫的直接寫
    const start = () => {
      const st = W.stateOf(W.of(d.state(), sid), c());
      return st === "new" ? "watch" : st === "again" ? "trace" : "free";
    };
    // 寫完：自己寫的字排成一頁
    function page() {
      me.token++;
      const list = me.results;
      const bad = list.filter((x) => !x.ok);
      const clean = list.filter((x) => !x.miss).length;
      if (d.stamp) d.stamp();
      root.innerHTML =
        `<div class="hw-end"><h1>${bad.length ? `寫了 ${list.length} 個字` : `${list.length} 個字都會寫了`}</h1><p class="hw-lead">${clean ? `${clean} 個字一次就寫對。` : ""}${bad.length ? `${bad.map((x) => `「${d.E(x.c)}」`).join("")}再練一次會更熟。` : "過幾天會再請你寫一次，看看還記不記得。"}</p>` +
        `<ul class="hw-page">${list.map((x) => `<li class="${x.ok ? "" : "is-again"}"><svg viewBox="0 0 1024 1024" role="img" aria-label="${d.E(x.c)}"><path class="hw-grid-l" d="M512 0V1024M0 512H1024"/>${x.own.map((p) => `<polyline class="hw-own" points="${p.map((q) => q.map(Math.round).join(",")).join(" ")}"/>`).join("")}</svg><span>${wordHTML(wordsOf(x.c)[0] || x.c, x.c, false)}</span></li>`).join("")}</ul>` +
        `<div class="actions center">${bad.length ? `<button type="button" id="hw-again">練要再練的 ${bad.length} 個字</button>` : ""}${back.more && !bad.length ? `<button type="button" id="hw-more">${d.E(back.more.t)}</button>` : ""}<a class="button${bad.length || back.more ? " secondary" : ""}" href="${back.href}"${back.f ? ' id="hw-out"' : ""}>${d.E(back.end)}</a>${deps.back ? "" : `<a class="button secondary" href="#home">回到今天</a>`}</div></div>`;
      const m2 = root.querySelector("#hw-more"), out = root.querySelector("#hw-out");
      if (m2) m2.onclick = back.more.f;
      if (out) out.onclick = (e) => { e.preventDefault(); back.f(); };
      const b = root.querySelector("#hw-again");
      if (b) b.onclick = () => play(root, { ...deps, only: bad.map((x) => x.c) }, id);
      const h = root.querySelector("h1");
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
      g.scrollTo(0, 0);
    }
    root.querySelectorAll(".hw-steps button").forEach((b) => (b.onclick = () => begin(b.dataset.step)));

    // 筆、手指、滑鼠
    let pid = null,
      pts = [],
      pen = false;
    const at = (e) => {
      const r = board.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 1024, ((e.clientY - r.top) / r.height) * 1024];
    };
    board.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      if (e.pointerType === "pen") pen = true;
      if (!open || pid !== null || (pen && e.pointerType === "touch")) return;
      e.preventDefault();
      pid = e.pointerId;
      try {
        board.setPointerCapture(pid);
      } catch (_) {
        // 抓不住這支筆也照樣可以寫
      }
      pts = [at(e)];
    });
    board.addEventListener("pointermove", (e) => {
      if (e.pointerId !== pid) return;
      const more = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const x of more.length ? more : [e]) {
        const p = at(x),
          q = pts[pts.length - 1];
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 4) pts.push(p);
      }
      now.setAttribute("points", pts.map((p) => p.map(Math.round).join(",")).join(" "));
    });
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      now.setAttribute("points", "");
      if (e.type === "pointercancel") return;
      if (pts.length < 2) pts.push([pts[0][0] + 1, pts[0][1] + 1]);
      if (open) stroke(pts);
    };
    board.addEventListener("pointerup", up);
    board.addEventListener("pointercancel", up);
    // 平板：在格子裡寫的時候，畫面不要捲動、不要跳出放大鏡
    board.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
    begin(start());
  }
  function stop() {
    if (run) run.token++;
    run = null;
  }
  L.WriteUI = { hub, play, stop, GRADE };
})(typeof window !== "undefined" ? window : globalThis);
