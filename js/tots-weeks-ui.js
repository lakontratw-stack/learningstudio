(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 英文路的畫面（2026-12-24）：一個星期是一列小火車，五節車廂就是五件事；亮著的那一節是下一件。
  // 車頭按下去看得到全部 26 站。內容在 js/tots-weeks.js，圖卡在 js/tots-cards.js，小書在 js/tots-books*.js。
  if (typeof document === "undefined" || !L.TotsUI || !L.TotsUI.kit || !L.TotsWeeks) {
    L.TotsWeeksUI = null;
    return;
  }
  const W = L.TotsWeeks,
    T = L.Tots,
    C = L.TotsCards,
    X = L.TotsUI.kit,
    { el, wait, sfx, jelly, bindOpen } = X;
  const ZH = "零一二三四五六七八九十";
  const num = (n) => (n <= 10 ? ZH[n] : n < 20 ? "十" + (n % 10 ? ZH[n % 10] : "") : ZH[Math.floor(n / 10)] + "十" + (n % 10 ? ZH[n % 10] : ""));
  const CALL = { words: "先認識幾個新的字", more: "再認識幾個新的字", old: "先聽聽以前學過的字", say: "聽一句話，找出那張圖", book: "聽一本英文小書", do: "動動手" };
  const card = (d) => (d[0] === "art" ? artCard(d[1]) : C.draw(...d));
  // 小書裡的人物當成圖卡
  const SKYS = { out: ["#d3eaf3", "#bcdc97"], room: ["#fbeecb", "#e8c793"], snow: ["#c9dbe6", "#ffffff"], road: ["#d3eaf3", "#8b9599"], night: ["#1f4159", "#3d7a64"] };
  function artCard({ name, bg }) {
    const [a, b] = SKYS[bg] || SKYS.out;
    const wide = /^(彩虹|園門|雨雲|船身|司機|彩虹臉)/.test(name);
    return `<svg class="tc tn-it" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-6-6H326V246H-6Z" fill="${a}" stroke="none"/><path d="M-6 180Q80 166 170 176T326 170V246H-6Z" fill="${b}" stroke="none"/><path d="M-6 180Q80 166 170 176T326 170" fill="none" stroke-width="4"/>${L.StoryArt.put(name, 160, wide ? 210 : 226, wide ? 160 : 200)}</svg>`;
  }

  // ---------- 小火車 ----------
  const BODY = ["#e4483b", "#f08a35", "#58a657", "#3f86c4", "#8d62b8"];
  const INK = "#10302c";
  const wheel = (x) => `<circle cx="${x}" cy="196" r="20" fill="#2b2f33"/><circle cx="${x}" cy="196" r="7" fill="#e8e4d8" stroke="none"/>`;
  // 鐵軌留在地上，車廂跳的時候不會跟著動
  const RAIL = `<svg class="ew-rail" viewBox="0 0 200 232" aria-hidden="true"><path d="M-6 219H206M14 219v10M54 219v10M94 219v10M134 219v10M174 219v10" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/></svg>`;
  function wagon(i) {
    return `<svg class="ew-car" viewBox="0 0 200 232" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M-6 180H206" stroke-width="9"/><rect x="8" y="14" width="184" height="164" rx="20" fill="${BODY[i % 5]}"/><path d="M4 14H196" stroke-width="12"/>${wheel(48)}${wheel(152)}</g></svg>`;
  }
  const engine = (n) =>
    `<svg class="ew-car" viewBox="0 0 200 232" aria-hidden="true"><g fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M150 180H206" stroke-width="9"/><path class="ew-puff" d="M34 40q-16 -2 -14 -16t18 -12q6 -12 20 -8t12 16q12 4 8 14t-18 8Z" fill="#fffdf6"/><path d="M40 92V54h26v38" fill="#2b2f33"/><path d="M30 54h46" stroke-width="10"/><path d="M20 92h84v88H20Z" fill="#2f7f86"/><path d="M20 92q-12 44 0 88" fill="#2f7f86"/><path d="M100 26h92v154h-92Z" fill="#2f7f86"/><path d="M92 26h108" stroke-width="12"/><path d="M8 180l-12 26h28" fill="#e4483b"/>${wheel(44)}${wheel(98)}<circle cx="160" cy="190" r="26" fill="#2b2f33"/><circle cx="160" cy="190" r="9" fill="#e8e4d8" stroke="none"/><rect x="112" y="46" width="68" height="70" rx="12" fill="#fff3c4"/></g><text x="146" y="101" text-anchor="middle" font-size="${n > 9 ? 46 : 56}" font-weight="900" fill="${INK}" class="ew-n">${n}</text></svg>`;
  const doPic = (w) => {
    const a = w.act;
    if (a.startsWith("shop")) return `<span class="ew-shop">${L.ShopUI ? `<img src="${L.ShopUI.photo()}" alt="">` : X.pic("shopping-bags")}</span>`;
    if (a.startsWith("monster")) return C.draw("monster", { part: "eyes", n: 3, hue: a === "monster" ? "green" : "purple" });
    if (a.startsWith("dress")) return a === "dress" ? C.draw("wear", { who: "pig", item: "hat", hue: "blue" }) : C.draw("wear", { who: "dog", item: "scarf", hue: "red" });
    if (a.startsWith("move")) return C.draw("act", { who: "rabbit", doing: a === "move" ? "dancing" : "running" });
    const scene = L.TotsData.DO.find((x) => x.id === a);
    if (scene) return `<svg class="tc" viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${L.TotsUI.SCENE[scene.scene].back}${L.TotsUI.SCENE[scene.scene].front}</svg>`;
    return { "two-size": C.draw("size", { w: "dog", big: 1 }), "two-colour": C.draw("tint", { w: "ball", hue: "red" }), "two-many": C.draw("many", { w: "duck", n: 3 }), "three-mix": C.draw("tint", { w: "car", hue: "red", big: 1 }) }[a] || X.pic(w.pic);
  };
  function windowPic(w, x) {
    if (x.k === "words" || x.k === "more") {
      const ws = T.SETS.get(w.set).words;
      return X.pic(x.k === "words" ? ws[0].pic : ws[ws.length - 2].pic);
    }
    if (x.k === "old") return `<span class="ew-old">${["cat-face", "red-apple", "t-shirt"].map((p) => X.pic(p)).join("")}</span>`;
    if (x.k === "say") {
      // 每個星期固定的一張圖。用真的會變的亂數（固定同一個數字的話，有的句型永遠挑不到第二樣東西，會出不了題）
      let n = (w.n * 900000011) % 2147483647;
      const q = W.samples(w.id, () => (n = (n * 16807) % 2147483647) / 2147483647)[0];
      return q ? card(q.draw) : X.pic(w.pic);
    }
    if (x.k === "book") return L.TotsBooks.B[w.id] ? L.StoryUI.cover(book(w)) : X.pic("open-book");
    return doPic(w);
  }
  // 車窗外：山坡上站著這個星期的東西
  // [左右, 在火車後面探頭的高度, 多大, 站在山坡上的高度]
  const HILL = [[9, 47, 44, 54], [21, 46, 54, 52.3], [31, 47, 44, 58.9], [70, 47, 46, 48.1], [82, 46, 56, 46.7], [93, 47, 46, 52]];
  function land(w) {
    const list = w.set ? T.SETS.get(w.set).words.filter((x) => !/^[@#]/.test(x.pic)).map((x) => x.pic) : ["sun", "cat-face", "red-apple", "bus", "balloon", "duck"].slice(0, 6);
    const pics = list.length >= 6 ? list : w.set === "colours" ? ["#balloon-red", "#balloon-yellow", "#flower-pink", "#flower-orange", "#balloon-blue", "#balloon-green"] : ["red-apple", "duck", "star", "balloon", "tulip", "bird"];
    return `<div class="ew-land" aria-hidden="true"><svg viewBox="0 0 1000 300" preserveAspectRatio="none"><path d="M0 170Q140 96 300 150T620 138T1000 150V300H0Z" fill="#a9cfae"/><path d="M0 206Q180 150 380 190T760 182T1000 196V300H0Z" fill="#9ccb7f"/></svg>${HILL.map(([x, y, s, h], i) => `<span style="left:${x}%;--y:${y}%;--h:${h}%;--z:${s}px">${X.pic(pics[(i * 2 + 1) % pics.length])}</span>`).join("")}</div>`;
  }
  // 站牌：這一站的名字，左右是前一站和下一站
  function sign(w, E) {
    const p = W.WEEKS[w.n - 2],
      n = W.WEEKS[w.n];
    return `<button type="button" class="ew-sign" data-word="${E(w.en)}" aria-label="${E(w.zh)}，聽英文怎麼說"><b>${E(w.zh)}</b><span lang="en">${E(w.en)}</span><i aria-hidden="true"><em>${p ? E(p.zh) : ""}</em><em>${n ? E(n.zh) : ""}</em></i></button>`;
  }
  // 一列火車：現在這個星期（或指定的那個星期）
  function train(s, d, id) {
    const now = W.now(s, d.sid),
      w = id ? W.week(id) : now.week,
      stops = id ? W.stops(s, d.sid, w) : now.stops,
      at = stops.findIndex((x) => !x.done);
    const E = d.E;
    const cars = stops
      .map(
        (x, i) =>
          `<li>${RAIL}<a class="ew-stop is-${x.k}${x.done ? " is-done" : ""}${i === at ? " is-next" : ""}" href="#tot/hear/${x.go}" data-go="tot/hear/${x.go}" aria-label="${CALL[x.k]}${x.done ? "，做過了" : ""}">${wagon(i)}<span class="ew-win">${windowPic(w, x)}</span>${x.k === "say" ? `<i class="ew-tag">${d.icon("speaker")}</i>` : ""}${x.done ? `<i class="ew-ok">${X.pic("star")}</i>` : ""}</a></li>`,
      )
      .join("");
    const html = `<section class="ew" aria-label="第 ${w.n} 個星期，${E(w.zh)}">${land(w)}${sign(w, E)}<ol class="ew-train n-${stops.length}"><li>${RAIL}<a class="ew-stop is-engine" href="#tot/hear/weeks" data-go="tot/hear/weeks" aria-label="第 ${w.n} 個星期，${E(w.zh)}。看全部 26 站">${engine(w.n)}</a></li>${cars}</ol></section>`;
    // 說這一站是什麼、接下來做什麼
    const tell = async (deps) => {
      await deps.zh(`第${num(w.n)}站，${w.zh}。`);
      await deps.en(w.en + "!");
      await deps.zh(at < 0 ? "這一站都做完了！想再玩哪一節都可以。" : `按亮亮的車廂，${CALL[stops[at].k]}。`);
    };
    const bind = (root, deps) => {
      const b = root.querySelector(".ew-sign");
      if (b) b.onclick = () => (sfx("pop"), jelly(b, 0.4), deps.en(b.dataset.word));
    };
    return { html, tell, bind, week: w };
  }

  // ---------- 26 站的地圖 ----------
  function map(root, deps) {
    X.use(deps);
    const s = deps.state(),
      now = W.now(s, deps.sid);
    const f = X.frame(root, "hear", { back: "tot/hear", cls: "is-map", say: () => tell() });
    const tell = () => deps.zh(`一共有二十六站。你現在在第${num(now.week.n)}站，${now.week.zh}。`);
    f.body.innerHTML = `<ol class="ew-map">${W.WEEKS.map((w, i) => {
      const done = W.stops(s, deps.sid, w).filter((x) => x.done).length,
        all = w.set ? 5 : 4,
        here = w.id === now.week.id;
      return `<li class="${here ? "is-here" : done >= all ? "is-done" : done ? "is-part" : w.n > now.week.n ? "is-far" : ""}"><a href="#tot/hear/${w.id}" data-go="tot/hear/${w.id}" aria-label="第 ${w.n} 站，${deps.E(w.zh)}，${all} 件事做了 ${done} 件"><b>${w.n}</b>${X.pic(w.pic)}<span class="ew-dots" aria-hidden="true">${Array.from({ length: all }, (_, k) => `<i class="${k < done ? "is-on" : ""}"></i>`).join("")}</span></a>${here ? `<span class="ew-me">${L.Art.mascot("hello")}</span>` : ""}</li>`;
    }).join("")}</ol>`;
    bindOpen(f.body);
    // 鐵軌彎來彎去：一排往右、下一排往左。螢幕多寬，一排就放幾站
    const box = f.body.querySelector(".ew-map"),
      lis = Array.from(box.querySelectorAll("li"));
    const line = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    line.setAttribute("class", "ew-line");
    line.setAttribute("aria-hidden", "true");
    box.before(line);
    const place = () => {
      const wide = box.clientWidth,
        n = wide > 1000 ? 7 : wide > 720 ? 6 : wide > 520 ? 4 : 3,
        cw = wide / n,
        ch = Math.max(118, cw * 0.92),
        rows = Math.ceil(lis.length / n);
      box.style.height = rows * ch + "px";
      const at = (i) => {
        const r = Math.floor(i / n),
          k = i % n;
        return [(r % 2 ? n - 1 - k : k) * cw + cw / 2, r * ch + ch / 2];
      };
      lis.forEach((x, i) => {
        const [a, b] = at(i);
        x.style.cssText = `left:${a}px;top:${b}px;width:${Math.min(cw * 0.78, 150)}px`;
      });
      let p = `M${at(0)[0]} ${at(0)[1]}`;
      for (let r = 0; r < rows; r++) {
        const last = Math.min(lis.length, (r + 1) * n) - 1;
        p += `L${at(last)[0]} ${at(last)[1]}`;
        if (r < rows - 1) {
          const [x, y] = at(last),
            out = r % 2 ? -cw * 0.42 : cw * 0.42;
          p += `C${x + out} ${y} ${x + out} ${y + ch} ${x} ${y + ch}`;
        }
      }
      line.setAttribute("viewBox", `0 0 ${wide} ${rows * ch}`);
      line.style.height = rows * ch + "px";
      line.innerHTML = `<path d="${p}" class="a"/><path d="${p}" class="b"/><path d="${p}" class="c"/>`;
    };
    place();
    const eye = new ResizeObserver(() => (f.on() ? place() : eye.disconnect()));
    eye.observe(box);
    const here = f.body.querySelector(".is-here");
    if (here) here.scrollIntoView({ block: "center" });
    tell();
  }
  // 一站自己的頁
  function station(root, deps, id) {
    X.use(deps);
    const t = train(deps.state(), deps, id);
    const f = X.frame(root, "hear", { back: "tot/hear/weeks", cls: "is-play is-station", say: () => t.tell(deps) });
    f.body.innerHTML = t.html;
    bindOpen(f.body);
    t.bind(f.body, deps);
    t.tell(deps);
  }

  // 做完一站，下一站是哪一頁
  function after(step) {
    const id = /w\d\d/.exec(step)[0],
      k = step.split("-").pop();
    return { old: `tot/hear/${id}-say`, say: `tot/hear/${id}-book`, book: `tot/hear/${id}-do` }[k] || "tot/hear";
  }

  // ---------- 聽句子 ----------
  const option = (o) => ({ ok: o.ok, name: o.name, html: card(o.draw) });
  async function sayRound(root, deps, w) {
    const t0 = Date.now(),
      qs = W.sentences(w.id).map((q, no) => ({ no, cls: "is-card", say: q.say, yes: q.yes, opts: q.opts.map(option) }));
    const f = X.frame(root, "hear", { back: "tot/hear", cls: "is-play", mid: X.bar(qs.length) });
    const marks = Array.from(root.querySelectorAll(".tt-bar i"));
    await listenFirst(f, deps, W.samples(w.id));
    if (!f.on()) return;
    const right = await run(f, qs, marks);
    if (right === null) return;
    X.ending(f, "hear", `hear/${w.id}-say`, { right, total: qs.length }, {
      t0, again: () => sayRound(root, deps, w), back: "tot/hear", next: `tot/hear/${w.id}-book`, got: [w.pic],
      say: (r) => (r.stars === 3 ? "一整句英文都聽懂了！" : "聽完了！再聽一次會更清楚。"),
    });
  }
  async function run(f, qs, marks) {
    let right = 0,
      streak = 0;
    for (let i = 0; i < qs.length; i++) {
      qs[i].no = i;
      const ok = await X.ask(f, qs[i], streak);
      if (!f.on()) return null;
      streak = ok ? streak + 1 : 0;
      if (ok) right++;
      if (marks[i]) marks[i].className = ok ? "is-ok" : "is-on";
    }
    return right;
  }
  // 先聽三個例子：圖和句子一起，聽完再開始
  async function listenFirst(f, deps, list) {
    const box = el(`<div class="tt-meet is-card"><ul style="--n:${list.length}">${list.map((x) => `<li><button type="button" class="tt-opt" aria-label="${deps.E(x.say)}">${card(x.draw)}</button></li>`).join("")}</ul><div class="tt-teller"><button type="button" class="tt-lis" aria-label="從頭再聽一次">${L.Art.mascot("curious")}<span>${deps.icon("speaker")}</span></button><button type="button" class="tt-round is-big" data-start aria-label="開始" hidden>${deps.icon("arrow")}</button></div></div>`);
    f.body.replaceChildren(box);
    const bs = Array.from(box.querySelectorAll(".tt-opt")),
      go = box.querySelector("[data-start]"),
      lis = box.querySelector(".tt-lis");
    let hand = false;
    const tell = async (i) => {
      bs.forEach((x, k) => x.classList.toggle("is-on", k === i));
      jelly(bs[i], 0.6);
      lis.classList.add("is-on");
      await deps.en(list[i].say);
      lis.classList.remove("is-on");
    };
    bs.forEach((b, i) => (b.onclick = () => ((hand = true), sfx("flip"), (go.hidden = false), tell(i))));
    const all = async () => {
      hand = true;
      for (let i = 0; i < list.length && f.on(); i++) (await tell(i), await wait(220));
    };
    f.setSay(all);
    lis.onclick = () => (jelly(lis, 0.7), all());
    const ready = new Promise((r) => (go.onclick = () => (sfx("pop"), r())));
    await wait(450);
    for (let i = 0; i < list.length && f.on() && !hand; i++) {
      await tell(i);
      await wait(320);
    }
    if (!f.on()) return;
    go.hidden = false;
    if (!hand) {
      bs.forEach((x) => x.classList.remove("is-on"));
      deps.zh("換你聽聽看，點對的圖。準備好了，就按箭頭。");
    }
    await ready;
  }

  // ---------- 英文小書：看完有三題 ----------
  // 封面左下角寫第幾站（畫過的封面會記住，所以每個地方都要一樣）
  const book = (w) => ({ ...L.TotsBooks.B[w.id], badge: `第 ${w.n} 站` });
  function read(root, deps, w) {
    const b = L.TotsBooks.B[w.id],
      t0 = Date.now();
    if (!b) return deps.go("tot/hear");
    L.TotsUI.stop();
    L.StoryUI.open(root, { ...deps, tot: true, art: null, pic: null }, {
      ...book(w), home: "#tot/hear",
      then: () => {
        L.StoryUI.leave();
        quiz(root, deps, w, b, t0);
      },
    });
  }
  async function quiz(root, deps, w, b, t0) {
    X.use(deps);
    const qs = b.quiz.map(([say, opts], no) => ({ no, cls: "is-card", say, yes: opts[0][0], opts: T.shuffle(opts.map(([name, draw], i) => ({ ok: i === 0, name, html: card(draw) }))) }));
    const f = X.frame(root, "hear", { back: "tot/hear", cls: "is-play", mid: X.bar(qs.length) });
    const marks = Array.from(root.querySelectorAll(".tt-bar i"));
    await deps.zh("聽完了！我來問你三個問題。");
    if (!f.on()) return;
    const right = await run(f, qs, marks);
    if (right === null) return;
    X.ending(f, "hear", `hear/${w.id}-book`, { right, total: qs.length }, {
      t0, again: () => read(root, deps, w), back: "tot/hear", next: `tot/hear/${w.id}-do`, got: ["open-book"],
      say: (r) => (r.stars === 3 ? "整本英文書都聽懂了！" : "聽完一本英文書了！"),
    });
  }

  // ---------- 老朋友：以前學過的字 ----------
  async function old(root, deps, w) {
    X.use(deps);
    const t0 = Date.now(),
      words = W.oldWords(deps.state(), deps.sid, w);
    if (words.length < 3) return X.play(root, deps, "animals"); // 還沒認識幾個字：先去認識
    const qs = words.map((x, no) => {
      const same = T.shuffle(T.SETS.get(x.set).words.filter((y) => y.id !== x.id && y.pic !== x.pic)).slice(0, 3);
      return { no, w: x, say: T.question(x, no), yes: T.named(x), opts: T.shuffle([x, ...same]).map((y) => ({ ok: y.id === x.id, name: T.named(y), word: y.en, html: X.picOf({ pic: y.pic }) })) };
    });
    const f = X.frame(root, "hear", { back: "tot/hear", cls: "is-play", mid: X.bar(qs.length) });
    const marks = Array.from(root.querySelectorAll(".tt-bar i"));
    const got = [];
    const right = await (async () => {
      let n = 0,
        streak = 0;
      for (let i = 0; i < qs.length; i++) {
        const ok = await X.ask(f, qs[i], streak);
        if (!f.on()) return null;
        streak = ok ? streak + 1 : 0;
        if (ok) n++;
        got.push({ id: qs[i].w.id, ok });
        marks[i].className = ok ? "is-ok" : "is-on";
      }
      return n;
    })();
    if (right === null) return;
    X.ending(f, "hear", `hear/${w.id}-old`, { right, total: qs.length }, {
      t0, again: () => old(root, deps, w), back: "tot/hear", next: `tot/hear/${w.id}-say`, got: words.map((x) => x.pic),
      save: (s) => T.heard(s, deps.sid, got, new Date()), say: (r) => (r.stars === 3 ? "以前學的字，都還記得！" : "聽完了！有幾個字，之後會再聽一次。"),
    });
  }

  // ---------- 動手做 ----------
  function act(root, deps, w) {
    const step = `hear/${w.id}-do`,
      a = w.act;
    if (a.startsWith("shop")) {
      if (L.ShopUI) return L.ShopUI.tot(root, deps, Number(a.split("-")[1]), step);
      return X.play(root, deps, "three-mix", step);
    }
    if (/^(monster|dress|move)/.test(a) && L.TotsMake) return L.TotsMake.open(root, deps, a, step);
    return X.play(root, deps, L.TotsData.DO.some((x) => x.id === a) || L.TotsData.COMBOS.some((x) => x.id === a) ? a : "do-park", step);
  }

  const owns = (id) => id === "weeks" || /^w\d\d(-(say|book|do|old))?$/.test(id);
  function open(root, deps, id) {
    if (id === "weeks") return map(root, deps);
    const [wid, k] = id.split("-"),
      w = W.week(wid);
    if (!w) return deps.go("tot/hear");
    X.use(deps);
    return !k ? station(root, deps, wid) : k === "say" ? sayRound(root, deps, w) : k === "book" ? read(root, deps, w) : k === "old" ? old(root, deps, w) : act(root, deps, w);
  }
  L.TotsWeeksUI = { train, map, owns, open, after, card, num, cover: (id) => L.StoryUI.cover(book(W.week(id))) };
})(typeof window !== "undefined" ? window : globalThis);
