(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 今天你當店長（2026-12-27）的畫面：店在後面，右邊（直的畫面在下面）是店長拿的手持機，題目、鍵盤、錢都在上面。
  // 孩子按「送出」，店裡就真的照他的答案做一次：搬幾瓶就來幾瓶，找幾元客人就拿到幾元。每做完一件，手持機印一行；交班的時候整張撕下來。
  // 內容和對答案在 js/shop-work.js；標示、錢、秤面在 js/shop-work-art.js；不能畫立體的裝置用 js/shop-work-flat.js，玩法一樣。
  if (typeof document === "undefined") return;
  const W = L.ShopWork,
    A = L.ShopWorkArt,
    K = L.KidPics;
  const el = (html) => {
      const x = document.createElement("template");
      x.innerHTML = html.trim();
      return x.content.firstElementChild;
    },
    esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]),
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    sfx = (n, k) => L.Sfx && L.Sfx.play(n, k),
    calm = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches),
    GONE = Symbol("走開了");
  // {2/5} 變成直的分數
  // 分數畫成上下兩層；數字和後面的量詞不拆到兩行（「5 支」）
  const rich = (t) => esc(t).replace(/(\d) (?=\p{Script=Han})/gu, "$1\u00a0").replace(/\{(\d+)\/(\d+)\}/g, (_, a, b) => `<span class="sw-fr" role="img" aria-label="${b}分之${a}"><i>${a}</i><i>${b}</i></span>`);
  const X_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>',
    BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h12v14H8L2.500 12 8 5Zm3 4 6 6m0-6-6 6"/></svg>',
    FLIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.300M20 12a8 8 0 0 1-14 5.300M18.500 3v4h-4M5.500 21v-4h4"/></svg>',
    DOWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v13m-6-6 6 6 6-6M4 21h16"/></svg>';
  const pic = (n) => K.svg(n);
  const WEEK = ["日", "一", "二", "三", "四", "五", "六"];

  // ==================== 手持機 ====================
  function device(root, o) {
    const m = root.querySelector(".sw-dev"),
      $ = (q) => m.querySelector(q),
      keys = $(".sw-keys"),
      screen = $(".sw-screen");
    const D = { el: m, lines: [], held: null };
    let say = "",
      onKey = null;
    D.speak = (t, force) => {
      say = t;
      if (force || o.auto()) return o.say(W.speak(t));
      return Promise.resolve();
    };
    $(".sw-ear").onclick = () => (sfx("tap"), say && o.say(W.speak(say)));
    D.led = (k) => (m.dataset.led = k || "");
    D.busy = (on) => {
      m.classList.toggle("is-busy", on);
      keys.querySelectorAll("button").forEach((b) => (b.disabled = on || b.dataset.off === "1"));
    };
    D.job = (j, i, n) => {
      $(".sw-job").innerHTML = `${pic(j.pic)}<span>${j.title}</span>`;
      $(".sw-dots").innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < i ? (D.lines[k] && D.lines[k].ok ? "is-ok" : "is-late") : k === i ? "is-now" : ""}"></i>`).join("");
      $(".sw-dots").setAttribute("aria-label", `第 ${i + 1} 件，一共 ${n} 件`);
    };
    // 題目太長（標了注音、畫面小）：一次小一點，不要讓答案那一行蓋住題目
    let small = 0;
    const shrink = () => {
      if (small >= 3 || m.classList.contains("is-wide") || !screen.querySelector(".sw-out:not([hidden])") || screen.scrollHeight <= screen.clientHeight + 2) return;
      screen.style.setProperty("--t", `${parseFloat(getComputedStyle(m).getPropertyValue("--t")) - ++small}px`);
    };
    const later = () => requestAnimationFrame(shrink),
      watch = g.ResizeObserver ? new ResizeObserver(later) : null; // 注音是後來才標上去的，也要再量一次
    // 螢幕上的字：lines 是一段一段，最後一段是問題
    D.text = (lines, more = "") => {
      small = 0;
      screen.style.removeProperty("--t");
      m.classList.remove("is-wide");
      screen.innerHTML = `<div class="sw-q zy-on" tabindex="-1">${lines.map((t, i) => `<p class="${i === lines.length - 1 && lines.length > 1 ? "is-ask" : ""}">${rich(t)}</p>`).join("")}</div>${more}`;
      screen.scrollTop = 0;
      if (watch) watch.disconnect(), watch.observe(screen.firstElementChild);
      screen.classList.remove("is-in");
      void screen.offsetWidth;
      screen.classList.add("is-in");
    };
    // 說一句：is-bad 答錯、is-hint 提示、is-good 對了、is-why 說明
    D.note = (t, kind, sub = "") => {
      let n = screen.querySelector(".sw-note");
      if (!n) screen.append((n = el('<div class="sw-note" role="status"></div>')));
      m.classList.add("is-wide"); // 直的平板：字和說明左右並排
      n.className = `sw-note is-${kind}`;
      // 三種比一比的說明，一種一行
      n.innerHTML = `<p class="zy-on">${kind === "why" ? t.split("；").map(rich).join("<br>") : rich(t)}</p>${sub}`;
      // 捲到看得到整段說明的地方；說明比螢幕長，就從第一行開始看
      screen.scrollTop = Math.max(0, Math.min(n.offsetTop - 8, n.offsetTop + n.offsetHeight + 12 - screen.clientHeight));
    };
    D.clearNote = () => {
      m.classList.remove("is-wide");
      const n = screen.querySelector(".sw-note");
      if (n) n.remove();
    };
    // 一個大按鈕，等他按
    D.next = (label, cls = "") =>
      new Promise((ok) => {
        onKey = null;
        m.classList.remove("is-busy");
        keys.className = "sw-keys k-one";
        keys.innerHTML = `<button type="button" class="sw-ok ${cls}">${esc(label)}</button>`;
        const b = keys.firstElementChild;
        b.onclick = () => (sfx("tap"), ok());
        onKey = (e) => e.key === "Enter" && document.activeElement !== b && !(document.activeElement && document.activeElement.matches && document.activeElement.matches("button")) && b.click();
        b.focus({ preventScroll: true });
      });
    // 印一行
    D.print = (line) => {
      D.lines.push(line);
      const p = $(".sw-strip"),
        q = el(`<p class="${line.ok ? "is-ok" : ""}"><b>${esc(line.title)}</b><span>${rich(line.sum)}</span></p>`);
      p.append(q);
      const h = q.offsetHeight || 34;
      if (p.animate && !calm()) {
        p.animate([{ transform: `translateY(${h}px)` }, { transform: `translateY(${h * 0.62}px)`, offset: 0.3 }, { transform: `translateY(${h * 0.4}px)`, offset: 0.55 }, { transform: "none" }], { duration: 900, easing: "steps(16, end)" });
        sfx("paper");
      }
    };

    // ---------- 回答 ----------
    // 回傳 { done: 送出的答案（一直等）, stop() }；cb.change(答案) 每動一下就叫一次
    D.answer = (j, cb) => {
      const I = j.input,
        out = el('<div class="sw-out"></div>');
      const old = screen.querySelector(".sw-out");
      if (old) old.remove();
      const note = screen.querySelector(".sw-note");
      if (note) screen.insertBefore(out, note);
      else screen.append(out);
      let ok;
      const done = new Promise((r) => (ok = r));
      const send = (v) => {
        sfx("stamp");
        onKey = null;
        ok(v);
      };
      const okKey = (label) => `<button type="button" class="sw-ok" data-ok>${esc(label)}</button>`;
      const lock = (b, off) => ((b.disabled = off), (b.dataset.off = off ? "1" : ""));

      if (I.type === "num") {
        const f = I.fields.map(() => ""),
          dec = I.dec || 0;
        let at = 0;
        out.className = `sw-out o-num n-${I.fields.length}`;
        out.innerHTML = I.fields.map((x, i) => `<label class="sw-field">${x.pre ? `<span>${esc(x.pre)}</span>` : ""}<output class="sw-cell" data-f="${i}" tabindex="0" role="textbox" aria-label="${esc((x.pre || "") + (x.unit || "答案"))}"></output><span>${esc(x.unit || "")}</span></label>`).join("");
        keys.className = `sw-keys k-num${dec ? " has-dot" : ""}`;
        keys.innerHTML = `${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-k="${n}">${n}</button>`).join("")}${dec ? '<button type="button" data-k="." aria-label="小數點">.</button>' : '<i class="sw-gap"></i>'}<button type="button" data-k="0">0</button><button type="button" class="sw-del" data-k="del" aria-label="刪掉一個字">${BACK}</button>${okKey("送出")}`;
        const cells = Array.from(out.querySelectorAll(".sw-cell")),
          b = keys.querySelector("[data-ok]");
        const draw = () => {
          cells.forEach((c, i) => {
            c.textContent = f[i];
            c.classList.toggle("is-at", i === at);
          });
          lock(b, f.some((x) => !x || x === "." || x.endsWith(".")));
          if (cb.change) cb.change(f.map(Number));
        };
        const press = (k) => {
          const v = f[at];
          if (k === "del") {
            if (!v && at > 0) at--;
            else f[at] = v.slice(0, -1);
            sfx("flip");
          } else if (k === ".") {
            if (!dec || v.includes(".")) return;
            f[at] = (v || "0") + ".";
            sfx("tap");
          } else {
            const [a, z] = v.split(".");
            if (z !== undefined ? z.length >= dec : a.length >= 5) return sfx("wrong");
            f[at] = v === "0" ? k : v + k;
            sfx("tap");
          }
          if (cb.touch) cb.touch();
          draw();
        };
        cells.forEach((c, i) => (c.onclick = c.onfocus = () => ((at = i), draw())));
        keys.querySelectorAll("[data-k]").forEach((x) => (x.onclick = () => press(x.dataset.k)));
        b.onclick = () => send(f.map(Number));
        onKey = (e) => {
          if (/^[0-9.]$/.test(e.key)) press(e.key);
          else if (e.key === "Backspace") press("del");
          else if (e.key === "Enter" && !b.disabled) b.click();
          else if (e.key === "Enter" && f[at] && at < f.length - 1) at++, draw();
          else return false;
          return true;
        };
        draw();
      } else if (I.type === "pick" || I.type === "many" || I.type === "order") {
        // A、B、C、D：看標示的時候只有字母，貨架上的有名字
        const list = (j.cart || j.shelf).map((x, i) => ({ l: W.LETTER[i], name: j.cart ? (new Set(j.cart.map((y) => y.name)).size > 1 ? x.name : "") : new Set(j.shelf.map((y) => y.name)).size > 1 ? x.name : x.deal || x.key || x.sub || "" })),
          n = list.length;
        let sel = [];
        out.className = "sw-out o-sel";
        keys.className = `sw-keys k-abc n-${n}${list.some((x) => x.name) ? " has-name" : ""}`;
        keys.innerHTML = `${list.map((x, i) => `<button type="button" class="sw-abc" data-i="${i}" aria-pressed="false"><b>${x.l}</b>${x.name ? `<span>${esc(x.name)}</span>` : ""}<em aria-hidden="true"></em></button>`).join("")}${I.type === "order" ? '<button type="button" class="sw-re" data-re>重新排</button>' : ""}${okKey(I.type === "many" ? "就是這些" : I.type === "order" ? "排好了" : "就是這個")}`;
        const b = keys.querySelector("[data-ok]"),
          abc = Array.from(keys.querySelectorAll(".sw-abc"));
        const draw = () => {
          abc.forEach((x, i) => {
            const at = sel.indexOf(i);
            x.setAttribute("aria-pressed", String(at >= 0));
            x.querySelector("em").innerHTML = at < 0 ? "" : I.type === "order" ? at + 1 : TICK;
          });
          lock(b, I.type === "order" ? sel.length < n : !sel.length);
          out.innerHTML =
            I.type === "order"
              ? `<ol class="sw-line">${Array.from({ length: n }, (_, i) => `<li class="${sel[i] === undefined ? "" : "is-on"}">${sel[i] === undefined ? "" : W.LETTER[sel[i]]}</li>`).join("")}</ol><p class="sw-lead"><span>${esc(I.lead[0])}</span><span>${esc(I.lead[1])}</span></p>`
              : "";
          out.hidden = I.type !== "order";
          if (cb.change) cb.change(sel.slice());
        };
        const flip = (i) => {
          const at = sel.indexOf(i);
          if (I.type === "pick") sel = at >= 0 ? [] : [i];
          else if (at >= 0) sel.splice(at, 1);
          else sel.push(i);
          sfx(at >= 0 ? "flip" : "pick", sel.length);
          if (cb.touch) cb.touch();
          draw();
        };
        D.toggle = flip;
        abc.forEach((x, i) => (x.onclick = () => (flip(i), cb.look && cb.look(i))));
        const re = keys.querySelector("[data-re]");
        if (re) re.onclick = () => ((sel = []), sfx("flip"), draw());
        b.onclick = () => send(sel.slice());
        onKey = (e) => {
          const i = W.LETTER.toLowerCase().indexOf(e.key.toLowerCase());
          if (e.key.length === 1 && i >= 0 && i < n) return flip(i), cb.look && cb.look(i), true;
          if (e.key === "Enter" && !b.disabled && !(document.activeElement && document.activeElement.matches("button"))) return b.click(), true;
          return false;
        };
        draw();
      } else if (I.type === "choice") {
        let at = -1;
        keys.className = `sw-keys k-week`;
        keys.innerHTML = `${I.opts.map((t, i) => `<button type="button" class="sw-abc" data-i="${i}" aria-pressed="false" aria-label="${esc(t)}"><b>${esc(t.slice(-1))}</b></button>`).join("")}${okKey("送出")}`;
        out.hidden = true; // 按下去的那一個鍵就是答案，不用再寫一次
        const b = keys.querySelector("[data-ok]"),
          list = Array.from(keys.querySelectorAll("[data-i]"));
        const draw = () => {
          list.forEach((x, i) => x.setAttribute("aria-pressed", String(i === at)));
          lock(b, at < 0);
        };
        list.forEach((x, i) => (x.onclick = () => ((at = i), sfx("pick", 2), cb.touch && cb.touch(), draw())));
        b.onclick = () => send([at]);
        draw();
      } else if (I.type === "coins") {
        let got = [];
        keys.className = `sw-keys k-coin n-${I.have.length}`;
        keys.innerHTML = `${I.have.map((v) => `<button type="button" class="sw-coin${v >= 100 ? " is-bill" : ""}" data-v="${v}" aria-label="拿 ${v} 元"><img src="${A.moneyURL(v)}" alt=""></button>`).join("")}<button type="button" class="sw-re" data-re>拿回去</button>${okKey("給客人")}`;
        out.className = "sw-out o-coin";
        const b = keys.querySelector("[data-ok]"),
          re = keys.querySelector("[data-re]");
        const draw = () => {
          const t = got.reduce((x, y) => x + y, 0);
          out.innerHTML = I.total ? `<span class="sw-field"><span>拿了</span><output class="sw-cell is-at">${t}</output><span>元</span></span>` : I.count ? `<span class="sw-field"><span>拿了</span><output class="sw-cell is-at">${got.length}</output><span>個</span></span>` : `<span class="sw-field"><span>盤子上有 ${got.length} 個錢幣</span></span>`;
          lock(b, !got.length);
          lock(re, !got.length);
        };
        keys.querySelectorAll("[data-v]").forEach(
          (x) =>
            (x.onclick = () => {
              if (got.length >= 18) return sfx("wrong");
              const v = Number(x.dataset.v);
              got.push(v);
              if (cb.touch) cb.touch();
              cb.give(v);
              draw();
            }),
        );
        re.onclick = () => {
          if (!got.length) return;
          got.pop();
          cb.take(got.length);
          draw();
        };
        D.takeCoin = (i) => {
          if (i < 0 || i >= got.length) return;
          got.splice(i, 1);
          cb.take(i);
          draw();
        };
        b.onclick = () => send([got.reduce((x, y) => x + y, 0)]);
        onKey = (e) => (e.key === "Backspace" ? (re.click(), true) : false);
        draw();
      } else if (I.type === "add") {
        let n = 0,
          work = Promise.resolve();
        keys.className = "sw-keys k-add";
        keys.innerHTML = `<button type="button" data-d="-1" aria-label="拿走一個">−</button><button type="button" data-d="1" aria-label="放一個">＋</button>${okKey("一樣重了")}`;
        out.className = "sw-out o-num n-1";
        const b = keys.querySelector("[data-ok]"),
          less = keys.querySelector("[data-d='-1']");
        const draw = () => {
          out.innerHTML = `<span class="sw-field"><output class="sw-cell is-at">${n}</output><span>${esc(I.unit)}</span></span>`;
          lock(b, !n);
          lock(less, !n);
        };
        keys.querySelectorAll("[data-d]").forEach(
          (x) =>
            (x.onclick = () => {
              const d = Number(x.dataset.d);
              if (n + d < 0 || n + d > I.max) return sfx("wrong");
              n += d;
              if (cb.touch) cb.touch();
              const k = n;
              work = work.then(() => cb.step(d, k));
              draw();
            }),
        );
        b.onclick = () => work.then(() => send([n]));
        onKey = (e) => (e.key === "+" || e.key === "ArrowUp" ? (keys.querySelector("[data-d='1']").click(), true) : e.key === "-" || e.key === "ArrowDown" ? (less.click(), true) : false);
        draw();
      } else if (I.type === "area") {
        let at = "";
        keys.className = "sw-keys k-area";
        keys.innerHTML = `${Object.entries(W.AREAS).map(([k, [t, p]]) => `<button type="button" class="sw-abc" data-a="${k}" aria-pressed="false">${pic(p)}<span class="zy-on">${esc(t)}</span></button>`).join("")}${okKey("放這裡")}`;
        out.hidden = true;
        const b = keys.querySelector("[data-ok]"),
          list = Array.from(keys.querySelectorAll("[data-a]"));
        const draw = () => {
          list.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.a === at)));
          lock(b, !at);
        };
        list.forEach((x) => (x.onclick = () => ((at = x.dataset.a), sfx("pick", 2), cb.touch && cb.touch(), draw())));
        b.onclick = () => send([at]);
        draw();
      }
      later();
      return done;
    };
    D.key = (e) => (onKey ? onKey(e) : false);
    D.idle = () => {
      onKey = null;
      keys.className = "sw-keys k-none";
      keys.innerHTML = "";
    };
    return D;
  }

  // 一星期的表格（長條圖、圓形圖是夾在板子上的報表，見 js/shop-work-art.js 的 report）
  const chart = (c) => (c && c.kind === "table" ? `<table class="sw-table"><thead><tr>${c.rows.map(([k]) => `<th scope="col">${esc(k)}</th>`).join("")}</tr></thead><tbody><tr>${c.rows.map(([, v]) => `<td>${v}</td>`).join("")}</tr></tbody></table>` : "");
  // 這一件事在店裡的哪裡做：有報表的，在櫃台看報表
  const where = (j) => (j.chart && j.chart.kind !== "table" ? "report" : j.job);
  // 這個月的月曆
  function month({ y, m }) {
    const first = new Date(y, m - 1, 1).getDay(),
      n = new Date(y, m, 0).getDate(),
      cells = [...Array(first).fill(""), ...Array.from({ length: n }, (_, i) => i + 1)];
    while (cells.length % 7) cells.push("");
    return `<table class="sw-month"><caption>${y} 年 ${m} 月</caption><thead><tr>${WEEK.map((w) => `<th scope="col">${w}</th>`).join("")}</tr></thead><tbody>${Array.from({ length: cells.length / 7 }, (_, r) => `<tr>${cells.slice(r * 7, r * 7 + 7).map((d) => `<td data-d="${d}">${d}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }
  // 手上拿著的那一樣：標示的字（放大、可以念）
  const clockSVG = ([h, mm]) => {
    const p = (a, r) => `${(50 + Math.sin(a) * r).toFixed(1)} ${(50 - Math.cos(a) * r).toFixed(1)}`,
      a = (((h % 12) + mm / 60) * Math.PI) / 6,
      b = (mm / 60) * 2 * Math.PI;
    return `<svg class="sw-clock" viewBox="0 0 100 100" role="img" aria-label="時鐘，短針指到 ${mm ? `${h} 和 ${h === 12 ? 1 : h + 1} 的中間` : h}，長針指到 ${mm ? 6 : 12}"><circle cx="50" cy="50" r="46"/>${Array.from({ length: 12 }, (_, i) => `<text x="${(50 + Math.sin(((i + 1) * Math.PI) / 6) * 36).toFixed(1)}" y="${(54.4 - Math.cos(((i + 1) * Math.PI) / 6) * 36).toFixed(1)}">${i + 1}</text>`).join("")}<path class="h" d="M50 50L${p(a, 21)}"/><path class="m" d="M50 50L${p(b, 30)}"/></svg>`;
  };
  function tagHTML(x, face) {
    if (!face) return `<div class="sw-tag is-front">${pic(x.pic)}<p><b>${esc(x.name)}</b>${x.front ? `<span>${esc(x.front)}</span>` : ""}</p></div>`;
    return `<dl class="sw-tag">${x.back.map(([k, v]) => (Array.isArray(v) ? `<div class="is-long"><dt>${esc(k)}</dt><dd>${clockSVG(v)}</dd></div>` : v === "" ? `<div class="is-head"><dt>${esc(k)}</dt><dd class="visually-hidden">的量</dd></div>` : `<div${String(v).length > 9 ? ' class="is-long"' : ""}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)).join("")}</dl>`;
  }

  // 答錯了：看錯（或漏掉）的是哪一個
  const wrongOne = (j, a) => (j.cart.length === 1 ? 0 : j.input.type === "pick" ? a[0] : j.input.type === "many" ? [a.find((x) => !j.ans.includes(x)), j.ans.find((x) => !a.includes(x)), -1].find((x) => x !== undefined) : -1);

  // ==================== 立體的店 ====================
  async function solid(view, dev, hooks) {
    const v = await L.ShopUI.solid(view, hooks);
    if (!v) return null;
    const S = v.S,
      B = S.work;
    if (!B) return v.dispose(), null;
    const c = S.canvas;
    // 畫面被手持機、上面的按鈕蓋住多少
    const inset = () => {
      const a = view.getBoundingClientRect(),
        d = dev.getBoundingClientRect(),
        side = d.left > a.left + a.width * 0.3 && d.height > a.height * 0.6,
        p = document.querySelector(".pad"),
        low = p ? p.getBoundingClientRect() : null,
        hold = view.parentNode.querySelector(".sw-hold"),
        base = side ? 14 : Math.max(0, a.bottom - d.top + 46);
      // 計算紙打開的時候，店縮到紙的上面（手上有東西，再留「翻面、放回去」的位置）
      const half = low && low.top > a.top + a.height * 0.2;
      return [half ? 16 : Math.min(72, a.height * 0.16), side ? a.right - d.left + 10 : 10, half ? Math.max(base, a.bottom - low.top + (hold && !hold.hidden ? 78 : 10)) : base, 10];
    };
    const fit = () => (B.refit(inset()), T.moved && T.moved());
    const ro = g.ResizeObserver ? new ResizeObserver(fit) : null; // 店的大小先由 shop-ui.js 改好，這裡再對一次鏡頭（轉平板、手持機變高）
    if (ro) (ro.observe(view), ro.observe(dev));
    S.on = { ...S.on, door: () => sfx("chime"), land: () => sfx("tap"), thud: () => sfx("thud"), slide: () => sfx("roll"), lift: () => sfx("pick", 2), coin: (x) => sfx(x >= 100 ? "paper" : "coin") };

    // ---------- 手指：點、拖 ----------
    let down = null;
    const T = { S, solid: true, hold: -1, fit };
    const spot = (e) => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    c.style.cursor = "default";
    c.onpointerdown = (e) => {
      const [x, y] = spot(e);
      down = { id: e.pointerId, x, y, lx: x, ly: y, moved: false };
      if (c.setPointerCapture) c.setPointerCapture(e.pointerId);
      if (T.rub) T.rub(x, y, x, y);
    };
    c.onpointermove = (e) => {
      const [x, y] = spot(e);
      if (!down || down.id !== e.pointerId) {
        if (e.pointerType === "mouse") c.style.cursor = T.rub ? "grab" : T.over && T.over(x, y) ? "pointer" : B.held ? "grab" : "default";
        return;
      }
      if (T.rub) T.rub(down.lx, down.ly, x, y);
      else {
        if (!down.moved && Math.hypot(x - down.x, y - down.y) > 7) down.moved = true;
        if (down.moved && B.held) B.turn(x - down.lx, y - down.ly);
      }
      down.lx = x;
      down.ly = y;
    };
    c.onpointerup = (e) => {
      const was = down;
      down = null;
      if (!was || T.rub) return;
      if (was.moved) return B.held && B.settle().then(() => T.turned && T.turned(B.held ? B.held.face || 0 : 0));
      const [x, y] = spot(e);
      if (T.tap) T.tap(x, y);
    };
    c.onpointercancel = () => (down = null);

    // 進來：從門口看進去
    T.enter = async () => {
      B.inset = inset();
      S.place("gate");
      B.start();
      B.area("gate");
      S.apply();
      S.wake();
    };
    T.near = () => S.go({ x: 1.2, y: 1.5, z: -0.4, yaw: -0.12, pitch: -0.05 });
    // 擦玻璃：回傳還剩多少的函式
    T.wipe = (tick) => {
      const w = S.cooler.wipe(B.rk.door),
        ray = (x, y) => S.cooler.hit(B.rk.door, B.ray(x, y));
      T.rub = (a, b, x, y) => {
        const p = ray(a, b),
          q = ray(x, y);
        if (!p || !q) return;
        w.rub(p[0], p[1], q[0], q[1]);
        if (Math.random() < 0.16) sfx("rub");
        tick(1 - w.left());
      };
      return () => ((T.rub = null), w.all());
    };
    T.dirty = () => S.cooler.smear();

    // ---------- 每一件事 ----------
    const X = {};
    T.setup = (j) => X[where(j)].setup(j);
    T.ready = (j) => (X[where(j)].ready ? X[where(j)].ready(j) : null);
    T.act = (j, a, r, on) => X[where(j)].act(j, a, r, on);
    T.reset = (j) => (X[where(j)].reset ? X[where(j)].reset(j) : null);
    T.hint = (j) => X[where(j)].hint && X[where(j)].hint(j);
    T.over = null;
    const clean = () => {
      T.tap = T.over = T.turned = T.moved = T.rub = null;
      T.hold = -1;
    };

    // 補貨
    const quiet = (j) => Boolean(j.quiet || j.act === false);
    X.stock = {
      async setup(j) {
        clean();
        if (j.packs) return B.packs(j.packs.kinds, j.packs.n);
        await B.rack({ door: 6, ...j.rack });
      },
      async ready(j) {
        if (j.packs) return;
        await B.openRack(false);
        if (j.basket) await B.bring(Array(j.basket).fill(0));
      },
      async act(j, a, r, on) {
        if (j.packs) return B.split(a[0]);
        const q = r.r;
        if (!j.basket) await B.bring(q.list, q.cartons ? { n: q.cartons, per: q.per, art: A.carton(W.N[j.rack.kinds[0]][0], q.per) } : null);
        if (!quiet(j)) B.marks(true);
        await B.fill(q.order, (n, all) => on && on(n, all));
        if (q.left && !q.cartons) await B.extra();
        if (r.ok) await wait(300), await B.shut();
      },
      async reset(j) {
        if (j.packs) return;
        B.unfill(j.rack.have);
        if (j.basket) await B.bring(Array(j.basket).fill(0));
      },
      hint: (j) => !j.packs && !quiet(j) && (B.marks(true), B.blinkMarks()),
    };
    // 看標示
    X.label = {
      async setup(j) {
        clean();
        const list = await Promise.all(j.cart.map(async (x, i) => ({ form: x.form, tone: x.tone, liquid: x.liquid, cap: x.cap, as: x.as, front: await A.front(x), back: A.back(x), letter: j.cart.length > 1 ? A.letter(W.LETTER[i]) : null })));
        await B.cart(list);
        T.over = (x, y) => B.at(x, y) >= 0;
        const see = (i, face) => ((T.hold = i), hooks.see(i, face));
        T.look = async (i, face = 0) => {
          if (B.held && B.held.i === i) return face !== undefined && B.held.ready && (B.held.face || 0) !== face ? T.flip() : undefined;
          see(i, face);
          B.inset = inset();
          await B.pick(i);
          if (face && T.hold === i) await B.flip();
        };
        T.flip = async () => {
          if (!B.held) return;
          await B.flip();
          if (B.held) see(B.held.i, B.held.face || 0);
        };
        T.turned = (face) => B.held && see(B.held.i, face);
        T.putDown = () => {
          see(-1, 0);
          return B.drop();
        };
        T.tap = (x, y) => {
          if (!hooks.free()) return;
          const i = B.at(x, y);
          if (B.held) {
            // 手上有東西：點它就翻面，點別的就換一個，點旁邊就放下
            const p = B.px(B.held.mesh.getWorldPosition(B.held.mesh.position.clone()));
            if (Math.abs(p.x - x) < S.w * 0.16) return T.flip();
            return i >= 0 && i !== B.held.i ? T.look(i) : T.putDown();
          }
          if (i >= 0) T.look(i);
        };
      },
      mark: (j, sel) => j.cart.length > 1 && j.cart.forEach((_, i) => B.retag(i, A.letter(W.LETTER[i], { on: sel.includes(i), n: j.input.type === "order" && sel.includes(i) ? sel.indexOf(i) + 1 : 0 }))),
      async act(j, a, r) {
        if (j.cart.length === 1) return T.look(0, 1);
        if (B.held) await T.putDown();
        if (j.input.type === "order") {
          // 照他排的順序站好，背面朝前，日期和容量看得到；牌子也跟著換
          for (const [n, i] of a.entries()) B.step(i, n, true), B.retag(n, A.letter(W.LETTER[i], { on: true, n: n + 1 })), sfx("pick", n + 1), await wait(calm() ? 60 : 260);
        }
        else if (j.input.type === "many" && j.act) for (const i of a) await B.step(i, -1);
        else if (j.input.type === "pick" && r.ok && j.cart.length > 1) await T.look(a[0], 1), await wait(500);
        await wait(260);
      },
      // 答錯了：把看錯（或漏掉）的那一個拿起來，翻到背面給他看
      async prove(j, a) {
        const i = wrongOne(j, a);
        if (i >= 0) await T.look(i, 1);
      },
      async reset(j) {
        if (j.cart.length === 1) return;
        if (B.held) await T.putDown();
        if (j.act) j.cart.forEach((_, i) => B.step(i, i));
        await wait(300);
      },
    };
    // 標價
    const cards = (j) => j.shelf.map((x, i) => ({ ...x, letter: j.input.type === "num" ? "" : W.LETTER[i] }));
    X.price = {
      async setup(j) {
        clean();
        const l = cards(j);
        await B.shelf(l.map((x) => ({ goods: x.goods, band: x.band, card: A.card(x), size: x.size })));
        if (j.input.type !== "num") {
          T.over = (x, y) => B.at(x, y) >= 0;
          T.tap = (x, y) => {
            const i = B.at(x, y);
            if (i >= 0 && hooks.free()) hooks.toggle(i), B.nudge(i);
          };
        }
      },
      mark: (j, sel) => j.input.type !== "num" && cards(j).forEach((x, i) => B.markCard(i, A.card({ ...x, on: sel.includes(i), n: j.input.type === "order" && sel.includes(i) ? sel.indexOf(i) + 1 : 0 }))),
      async act(j, a, r) {
        if (j.rewrite) {
          const x = j.shelf[0];
          sfx("paper");
          await B.reCard(0, A.card({ ...x, price: a[0], sub: "", deal: "", fresh: true }));
          return r.ok ? B.nudge(0) : wait(900);
        }
        if (j.input.type === "order") {
          sfx("roll");
          await B.reorder(a);
          return wait(r.ok ? 200 : 900);
        }
        if (j.input.type === "num") return wait(150);
        for (const i of a) await B.nudge(i);
      },
      async reset(j) {
        if (j.rewrite) await B.reCard(0, A.card(j.shelf[0]));
        if (j.input.type === "order") await B.reorder(j.shelf.map((_, i) => i));
        X.price.mark(j, []);
      },
    };
    // 秤重
    const lcd = (j, more) => {
      const s = j.scale,
        l = [[s.basket ? "全部" : s.times ? "一份" : "重量", s.value.toFixed(s.digits), "公斤"]];
      if (more) l.push(more);
      else if (s.per) l.push(["每公斤", String(s.per), "元"]);
      else if (s.sum) l.push(["售價", String(s.sum), "元"]);
      return A.screen(l);
    };
    X.weigh = {
      async setup(j) {
        clean();
        const s = j.scale,
          bal = s.kind === "balance";
        await B.till({ tray: false, h: bal ? 0.56 : s.kind === "dial" ? 0.5 : 0.5, w: bal ? 0.86 : 0.62, dy: bal ? -0.05 : s.kind === "dial" ? -0.04 : -0.05, pitch: s.kind === "digital" ? -0.3 : bal ? -0.14 : -0.2 });
        B.scale(s.kind, { face: s.kind === "dial" ? A.dial(s) : null, screen: s.kind === "digital" ? A.screen([["重量", "0", "公斤"]]) : null });
        if (s.basket) B.tare();
        for (const [k, n] of s.left) for (let i = 0; i < n; i++) i < n - 1 && n > 3 ? (B.load(k, 0), await wait(calm() ? 10 : 90)) : await B.load(k, 0);
        if (s.right) for (const [k] of s.right) await B.load(k, 1);
        if (s.kind === "digital") sfx("bell"), B.show(lcd(j));
        await B.swing(s.kind === "dial" ? s.value / s.max : bal ? (s.right ? -0.55 : -1) : 0);
        if (s.tags) (T.moved = hooks.place), hooks.tags(s.tags.map((t, i) => ({ t, at: () => B.panAt(i) })));
      },
      // 一次放一個積木
      async step(j, d, n) {
        const need = j.scale.need;
        if (d > 0) await B.load(`block${n % 4}`, 1);
        else await B.unload(1);
        await B.swing(n === need ? 0 : Math.max(-1, Math.min(1, ((n - need) / need) * 1.15 + (n > need ? 0.12 : -0.12))));
      },
      async act(j, a, r) {
        const s = j.scale;
        if (!r.ok) return;
        if (j.proof) {
          hooks.tags([]);
          for (let i = 0; i < j.proof; i++) await B.load(`block${i % 4}`, 1);
          return B.swing(0);
        }
        if (s.more) {
          sfx("tap");
          await B.load(s.left[0][0], 0);
          return B.swing(1);
        }
        if (s.kind === "digital") {
          sfx("bell");
          if (s.basket) B.show(A.screen([[W.N[s.left[0][0]][0], a[0].toFixed(2), "公斤"]]));
          else if (s.times) B.show(lcd(j, [`${s.times} 份`, a[0].toFixed(2), "公斤"]));
          else if (s.sum) B.show(lcd(j, ["每公斤", String(a[0]), "元"]));
          else B.show(lcd(j, ["總價", String(a[0]), "元"]));
        }
        await wait(300);
      },
      async reset(j) {
        // 積木拿下來重放
        if (j.input.type === "add") {
          while (B.sc && B.sc.right.length) await B.unload(1);
          await B.swing(-1);
        }
      },
    };
    // 收銀
    const priceTags = (j) => hooks.tags((j.tags || []).map((v, i) => ({ t: j.goods[i][1] > 1 ? `一${W.N[j.goods[i][0]][1]} ${v} 元` : `${v} 元`, at: () => B.tagAt(i) })));
    X.till = {
      async setup(j) {
        clean();
        await B.till({});
        if (j.goods.length || j.pay) {
          await B.come(j.who);
          if (j.goods.length) await B.lay(j.goods);
          priceTags(j);
          T.moved = hooks.place;
          if (j.pay) {
            B.chat(true);
            await B.pay(j.pay, A.money);
            B.chat(false);
          }
          await wait(200);
          if (j.input.type === "coins") await B.sweep();
          if (j.input.type === "coins" || j.id === "g1-count") (hooks.tags([]), await B.lookTray());
        }
      },
      give: (v) => B.give(v, A.money),
      take: (i) => (sfx("flip"), B.takeBack(i)),
      async act(j, a, r) {
        const coins = j.input.type === "coins";
        hooks.tags([]);
        await B.face();
        if (coins) await B.handOver();
        if (!r.ok) {
          if (/^客人說：/.test(r.note)) hooks.bubble(r.note.slice(4), () => B.headAt());
          await B.huh();
          return wait(900);
        }
        if (j.id === "g1-count") await B.sweep();
        hooks.bubble(["謝謝你！", "謝謝，再見！", "謝謝店長！"][Math.floor(Math.random() * 3)], () => B.headAt());
        B.glad(2);
        await wait(calm() ? 300 : 700);
        T.leaving = B.bye().catch(() => {});
      },
      async reset(j) {
        hooks.bubble("");
        if (j.input.type === "coins" || j.id === "g1-count") await B.lookTray();
        else priceTags(j);
      },
    };
    // 看報表：夾在板子上，立在櫃台
    const day = () => W.dayAt(new Date()).md;
    X.report = {
      async setup(j) {
        clean();
        await B.till({ tray: false, h: 0.6, w: 0.72, dy: -0.035, pitch: -0.14 });
        sfx("paper");
        await B.report(A.report(j.chart, { date: day() }));
      },
      async act(j, a, r) {
        if (r.ok) sfx("paper"), B.reprint(A.report(j.chart, { date: day(), n: a[0] }));
        await wait(300);
      },
    };
    // 歸位
    X.tidy = {
      async setup(j) {
        clean();
        const names = L.Shop.inArea(j.odd.area);
        const it = await B.odd(j.odd.area, j.odd.item, names);
        T.tap = (x, y) => {
          if (!it || !hooks.free()) return;
          const p = B.px(it.at),
            q = B.px(it.at.clone().add({ x: 0, y: it.r, z: 0 }));
          hooks.found(Math.hypot(p.x - x, p.y - y) < Math.max(34, Math.abs(p.y - q.y) * 1.35));
        };
      },
      hint: () => B.hopLost(),
      take: () => (sfx("pick", 3), B.carry()),
      async act(j, a, r) {
        if (!r.ok) return wait(200);
        await B.goArea(a[0]);
        await B.putAway(true);
      },
    };
    T.mark = (j, sel) => X[where(j)].mark && X[where(j)].mark(j, sel);
    T.prove = (j, a) => X[where(j)].prove && X[where(j)].prove(j, a);
    T.step = (j, d, n) => X.weigh.step(j, d, n);
    T.give = X.till.give;
    T.takeCoin = X.till.take;
    T.takeLost = X.tidy.take;
    T.end = async () => {
      if (T.leaving) await Promise.race([T.leaving, wait(6000)]);
      B.clear();
      hooks.tags([]);
      B.area("counter");
      await S.go("counter");
    };
    T.dispose = () => {
      if (ro) ro.disconnect();
      try {
        B.stop();
      } catch (_) {
        // 已經收掉了
      }
      S.cooler.smear();
      v.dispose();
    };
    return T;
  }

  // ==================== 值一次班 ====================
  // o：{ grade, say(字), quiet(), auto() 要不要自動念, name, best, turn, save(答對幾件, 幾件), back() }
  async function open(root, o) {
    const grade = o.grade,
      now = new Date();
    root.innerHTML = `<div class="sw" data-grade="${grade}"><h1 class="visually-hidden">今天你當店長：${["", "一", "二", "三", "四", "五", "六"][grade]}年級</h1>
      <div class="sw-view"></div><span class="mart-cut" aria-hidden="true"></span><div class="mart-load">${L.ShopUI.front()}</div>
      <div class="sw-tags" aria-hidden="true"></div><div class="sw-hold" hidden><button type="button" data-h="flip">${FLIP}<span>翻面</span></button><button type="button" data-h="down">${DOWN}<span>放回去</span></button></div>
      <a class="sw-x" href="#math" aria-label="離開便利店">${X_ICON}</a>
      <section class="sw-dev" aria-label="店長的手持機"><div class="sw-slot" aria-hidden="true"><div class="sw-strip"></div></div><div class="sw-body"><header class="sw-top"><i class="sw-led" aria-hidden="true"></i><p class="sw-job"></p><p class="sw-dots" role="img" aria-label="還沒開始"></p><button type="button" class="sw-ear" aria-label="再念一次">${o.icon("speaker")}</button>${grade > 1 && L.Scratch ? `<button type="button" class="sw-pad" aria-pressed="false" aria-label="計算紙" title="計算紙">${o.icon("pencil")}</button>` : ""}</header><div class="sw-screen" aria-live="polite"></div><div class="sw-keys k-none"></div></div></section></div>`;
    const box = root.firstElementChild,
      $ = (q) => box.querySelector(q),
      view = $(".sw-view");
    let open_ = true;
    const alive = () => open_ && box.isConnected;
    const on = async (p) => {
      const v = await p;
      if (!alive()) throw GONE;
      return v;
    };
    document.documentElement.classList.add("has-sw");
    const D = device(box, o);
    let stage = null,
      free = false; // 現在可不可以點店裡的東西
    // ---------- 貼在店裡的字：價錢、客人說的話 ----------
    const tagBox = $(".sw-tags");
    let tags = [];
    const place = () => {
      const W_ = view.clientWidth,
        put = [];
      const list = tags.map((t) => ({ t, p: t.at() })).filter((x) => x.p);
      list.sort((a, b) => a.p.x - b.p.x);
      for (const { t, p } of list) {
        const w = t.el.offsetWidth / 2,
          h = t.el.offsetHeight + 8;
        let x = Math.max(w + 6, Math.min(W_ - w - 6, p.x)),
          y = Math.max(h + 4, p.y);
        if (y - h < 74 && x - w < 78) x = 78 + w; // 左上角是離開的按鈕
        // 兩張碰在一起：右邊那一張往上移
        for (const q of put) if (Math.abs(q.x - x) < q.w + w + 2 && Math.abs(q.y - y) < h) y = q.y - h - 2;
        put.push({ x, y, w });
        t.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
      }
    };
    const setTags = (list) => {
      tagBox.querySelectorAll(".sw-price").forEach((x) => x.remove());
      tags = tags.filter((t) => t.bubble);
      for (const x of list) {
        const e = el(`<span class="sw-price">${esc(x.t)}</span>`);
        tagBox.append(e);
        tags.push({ ...x, el: e });
      }
      place();
    };
    const bubble = (t, at) => {
      tagBox.querySelectorAll(".sw-bubble").forEach((x) => x.remove());
      tags = tags.filter((x) => !x.bubble);
      if (!t) return;
      const e = el(`<span class="sw-bubble">${esc(t)}</span>`);
      tagBox.append(e);
      tags.push({ el: e, at, bubble: true });
      place();
      setTimeout(() => {
        e.remove();
        tags = tags.filter((x) => x.el !== e);
      }, 3400);
    };
    // 手上拿著一樣東西：螢幕上放它的標示
    let job = null;
    const hold = $(".sw-hold");
    const see = (i, face) => {
      hold.hidden = i < 0 || !job;
      const s = $(".sw-screen");
      let t = s.querySelector(".sw-held");
      if (i < 0 || !job || !job.cart) return t && t.remove();
      if (!t) s.insertBefore((t = el('<div class="sw-held"></div>')), s.querySelector(".sw-out, .sw-note"));
      t.innerHTML = `${job.cart.length > 1 ? `<b class="sw-let">${W.LETTER[i]}</b>` : ""}${tagHTML(job.cart[i], face)}`;
    };
    hold.querySelector("[data-h='flip']").onclick = () => (sfx("flip"), stage && stage.flip && stage.flip());
    hold.querySelector("[data-h='down']").onclick = () => (sfx("tap"), stage && stage.putDown && stage.putDown());
    let foundIt = null;
    const hooks = {
      step: (k) => L.ShopUI.lamps(box, k),
      tap() {}, back() {}, clerk() {}, area() {}, cat() {}, floor: () => false,
      free: () => free,
      see, tags: setTags, bubble, place,
      toggle: (i) => D.toggle && D.toggle(i),
      found: (ok) => foundIt && foundIt(ok),
    };
    const key = (e) => {
      if (!alive()) return;
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "")) return;
      if (D.key(e)) e.preventDefault(), e.stopPropagation();
    };
    addEventListener("keydown", key, true);
    const watch = setInterval(() => {
      if (alive()) return;
      clearInterval(watch);
      open_ = false;
      removeEventListener("keydown", key, true);
      document.documentElement.classList.remove("has-sw");
      if (o.quiet) o.quiet();
      leave();
      if (stage) stage.dispose();
    }, 300);
    function leave() {
      if (roomy) roomy.disconnect();
      if (!L.Scratch) return;
      L.Scratch.changed = null;
      L.Scratch.close();
    }

    // ---------- 計算紙 ----------
    const padBtn = $(".sw-pad"),
      root_ = document.documentElement;
    // 手持機占掉多少：計算紙和「翻面」按鈕要讓開
    const room = () => {
      const a = box.getBoundingClientRect(),
        d = $(".sw-dev").getBoundingClientRect();
      root_.style.setProperty("--sw-r", `${Math.round(a.right - d.left)}px`);
      root_.style.setProperty("--sw-b", `${Math.round(a.bottom - d.top)}px`);
      box.style.setProperty("--dev-h", `${Math.round(a.bottom - d.top)}px`);
    };
    const roomy = g.ResizeObserver ? new ResizeObserver(room) : null;
    if (roomy) roomy.observe($(".sw-dev")), roomy.observe(box);
    room();
    if (padBtn) {
      padBtn.onclick = () => (sfx("paper"), L.Scratch.isOpen() ? L.Scratch.close() : L.Scratch.open(`math/shop/${grade}`));
      L.Scratch.changed = (is) => {
        padBtn.setAttribute("aria-pressed", String(is));
        if (stage && stage.fit) stage.fit();
      };
    }

    // ---------- 開店 ----------
    const today = W.dayAt(now),
      plan = W.shift(grade, { turn: o.turn || 0, now });
    $(".sw-job").innerHTML = `<span>說說便利店</span>`;
    D.text([o.name ? `${o.name}店長，你好！` : "今天換你當店長", `今天是 ${today.md}，星期${WEEK[today.w]}。有五件事要做：`], `<ol class="sw-jobs">${plan.jobs.map((j) => `<li>${pic(j.pic)}<span class="zy-on">${esc(j.title)}</span></li>`).join("")}</ol>${o.best ? `<p class="sw-best">最好的一次：第一次就做對 ${o.best.r} 件</p>` : ""}`);
    $(".sw-screen").classList.add("is-hello");
    D.el.classList.add("is-wide");
    try {
      stage = await on(solid(view, $(".sw-dev"), hooks));
      if (!stage) stage = L.ShopWorkFlat.stage(view, $(".sw-dev"), hooks);
      box.classList.toggle("is-flat", !stage.solid);
      await on(stage.enter());
      await on(L.ShopUI.opened(box, true));
      D.speak(`${o.name ? `${o.name}店長，你好！` : "今天換你當店長。"}今天有五件事要做。`);
      await on(D.next("打卡上班"));
      $(".sw-screen").classList.remove("is-hello");
      sfx("bell");
      D.led("ok");
      stage.near && stage.near();

      // ---------- 五件事 ----------
      let right = 0;
      for (let i = 0; i < plan.jobs.length; i++) {
        const ok = await on(doJob(plan.jobs[i], i, plan.jobs.length));
        if (ok) right++;
      }
      // ---------- 交班 ----------
      const rec = o.save(right, plan.jobs.length);
      job = null;
      D.idle();
      stage.end();
      await on(ending(right, plan, rec));
    } catch (err) {
      if (err === GONE) return;
      throw err;
    }

    async function doJob(j, i, n) {
      job = j;
      D.led("");
      D.idle();
      if (L.Scratch) L.Scratch.close(); // 每一件事一張新的紙
      setTags([]);
      see(-1, 0);
      D.job(j, i, n);
      const more = `${j.alt ? `<p class="visually-hidden">${esc(j.alt)}</p>` : ""}${chart(j.chart)}${j.month ? month(j.month) : ""}${j.clock ? `<p class="sw-now">現在 <b>${j.clock}</b></p>` : ""}`;
      D.text(j.ask, more);
      await on(stage.setup(j));
      // 第一件事：先把冰箱門上的手印擦掉（可以跳過，不算分）
      if (i === 0 && stage.wipe && !j.packs) {
        D.text(["先把冰箱門擦乾淨。", "用手指在玻璃上擦一擦。"], '<div class="sw-meter"><i></i></div>');
        D.speak("先把冰箱門擦乾淨。用手指在玻璃上擦一擦。");
        let wiped;
        const clean = new Promise((r) => (wiped = r));
        const finish = stage.wipe((k) => {
          const b = $(".sw-meter i");
          if (b) b.style.width = `${Math.min(100, (k / 0.86) * 100).toFixed(0)}%`;
          if (k > 0.86) wiped(true);
        });
        const how = await on(Promise.race([clean, D.next("先不擦", "is-soft").then(() => false)]));
        finish();
        if (how) sfx("sparkle" in (L.Sfx || {}) ? "sparkle" : "done"), D.idle(), D.note("亮晶晶的！", "good"), await on(wait(900));
        D.text(j.ask, more);
      }
      if (stage.ready) await on(stage.ready(j));
      // 歸位：先找到放錯的那一樣
      if (j.job === "tidy") {
        D.speak(j.ask.join(""));
        free = true;
        await on(
          new Promise((r) => {
            let bad = 0;
            foundIt = (ok) => {
              if (ok) return r();
              sfx("wrong");
              D.note(++bad > 2 ? "看仔細，有一樣東西動了一下。" : "這一樣沒有放錯，再找找看。", "bad");
              if (bad > 2) stage.hint(j);
            };
            const ks = D.el.querySelector(".sw-keys");
            ks.className = "sw-keys k-one";
            ks.innerHTML = '<button type="button" class="sw-ok is-soft">找不到，動一下給我看</button>';
            ks.firstElementChild.onclick = () => (sfx("tap"), stage.hint(j));
            // 用鍵盤和報讀軟體的人：從清單選
            const list = [...L.Shop.inArea(j.odd.area).slice(0, 4), j.odd.item].map((k) => [Math.random(), k]).sort((x, y) => x[0] - y[0]);
            const alt = el(`<div class="sw-alt" role="group" aria-label="哪一樣放錯了">${list.map(([, k]) => `<button type="button" data-k="${k}">${esc(W.N[k][0])}</button>`).join("")}</div>`);
            ks.append(alt);
            alt.querySelectorAll("button").forEach((b) => (b.onclick = () => foundIt(b.dataset.k === j.odd.item)));
          }),
        );
        foundIt = null;
        await on(stage.takeLost());
        D.text(j.ask2);
        D.speak(j.ask2.join(""));
      } else D.speak(j.ask.join(""));

      let miss = 0;
      for (;;) {
        free = true;
        D.busy(false);
        // 只有一樣東西要看：直接拿起來
        if (j.job === "label" && j.cart.length === 1 && stage.look && stage.hold < 0) stage.look(0);
        const a = await on(
          D.answer(j, {
            change: (v) => stage.mark && stage.mark(j, v),
            touch: () => D.clearNote(),
            look: (k) => j.cart && stage.look && stage.hold !== k && stage.look(k, stage.hold >= 0 ? 1 : 0),
            give: (v) => stage.give(v),
            take: (k) => stage.takeCoin(k),
            step: (d, k) => stage.step(j, d, k),
          }),
        );
        free = false;
        const r = W.judge(j, a);
        D.busy(true);
        D.clearNote();
        if (r.ok) {
          await on(stage.act(j, a, r, count));
          return good(j, miss);
        }
        miss++;
        D.led("no");
        if (doable(j, a, r)) await on(stage.act(j, a, r, count));
        else if (stage.prove) stage.prove(j, a);
        sfx("wrong");
        if (miss < 2) {
          D.note(r.note, "bad", `<p class="sw-hint zy-on">${rich(j.hint)}</p>`);
          D.speak(r.note + j.hint);
          await on(D.next("再試一次"));
          D.led("");
          D.clearNote();
          setTags(tags.filter((t) => !t.bubble && t.t));
          await on(stage.reset(j));
          stage.hint(j);
          continue;
        }
        // 第二次還不對：看說說怎麼做
        D.note(r.note, "bad");
        D.speak(r.note + "一起看看怎麼做。");
        await on(D.next("一起看看怎麼做"));
        D.led("");
        D.idle();
        await on(stage.reset(j));
        if ($(".sw-out")) $(".sw-out").remove(); // 他寫的先收起來，看怎麼做
        markDay();
        D.note(j.why, "why", `<p class="sw-sum">${rich(j.sum)}</p>`);
        D.speak(j.why);
        await on(stage.act(j, j.input.type === "coins" ? (await payOut(j.ans[0], j), j.ans) : j.input.type === "add" ? (await pile(j), j.ans) : j.ans, W.judge(j, j.ans), count));
        D.print({ title: j.title, sum: j.sum, ok: false, id: j.id });
        await on(D.next(i < n - 1 ? "知道了，下一件事" : "知道了，交班"));
        return false;
      }

      // 店裡做不出來的（打 9999 瓶）只說明
      function doable(x, a, r) {
        if (!x.act) return false;
        if (x.packs) return a[0] >= 1 && a[0] <= 9;
        if (x.job === "stock") return r.r.list.length > 0 && r.r.list.length <= 72 && r.r.cartons <= 9;
        return true;
      }
      function count() {
        sfx("pop");
      }
      // 月曆上圈出那一天，和最上面的星期
      function markDay() {
        const c = j.month && $(`.sw-month [data-d="${j.month.d}"]`);
        if (!c) return;
        c.classList.add("is-it");
        box.querySelectorAll(".sw-month th")[c.cellIndex].classList.add("is-it");
      }
      async function payOut(v) {
        for (const x of W.coins(v).filter(() => true)) {
          const have = j.input.have.includes(x) ? [x] : [];
          for (const y of have.length ? have : Array(Math.round(x / Math.max(...j.input.have.filter((q) => q <= x)))).fill(Math.max(...j.input.have.filter((q) => q <= x)))) await on(stage.give(y));
        }
        await on(wait(600));
      }
      async function pile(x) {
        for (let k = 1; k <= x.scale.need; k++) await on(stage.step(x, 1, k));
      }
      async function good(x, missed) {
        D.led("ok");
        streak = missed ? 0 : streak + 1;
        sfx("right", i + 1);
        const c = L.Joy ? L.Joy.say({ streak, retry: Boolean(missed), last: i === n - 1, back: !missed && lastMissed }) : null;
        lastMissed = Boolean(missed);
        D.idle();
        $(".sw-out") && $(".sw-out").remove();
        see(-1, 0);
        markDay();
        const cubes = x.cubes ? `<p class="sw-cubes" role="img" aria-label="${x.cubes} 顆方糖">${"<i></i>".repeat(Math.min(24, x.cubes))}</p>` : "";
        D.note("", "good", `${c ? L.Joy.card(c) : "<p>對了！</p>"}<p class="sw-sum">${rich(x.sum)}</p>${cubes}${x.cubes ? `<p class="sw-fact zy-on">${rich(x.why)}</p>` : ""}${x.more ? `<p class="sw-fact zy-on">${rich(x.more)}</p>` : ""}`);
        if (o.auto() && c) o.say(c.text);
        D.print({ title: x.title, sum: x.sum, ok: !missed, id: x.id });
        await on(D.next(i < n - 1 ? "下一件事" : "交班"));
        return !missed;
      }
    }

    async function ending(right, pl, rec) {
      const n = pl.jobs.length,
        t = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      sfx("done");
      const say = right === n ? "五件事，每一件都是第一次就做對。" : right ? `五件事都做完了，有 ${right} 件第一次就做對。` : "五件事都做完了。看過說明的，下一次再試試看。";
      const end = el(`<section class="sw-end" aria-label="交班"><div class="sw-bill"><header><b>說說便利店</b><span>交班單</span></header><p class="sw-meta"><span>${today.ymd.replace(/ /g, "")}　${t} 上班</span><span>店長　${esc(o.name || "")}</span></p><ol>${D.lines.map((x) => `<li class="${x.ok ? "is-ok" : ""}"><b>${esc(x.title)}</b><span>${rich(x.sum)}</span><i>${x.ok ? "第一次就對" : "練習過"}</i></li>`).join("")}</ol><p class="sw-total"><span>第一次就做對</span><b>${right}<small>／${n}</small></b></p><h2 class="zy-on" tabindex="-1">${esc(say)}</h2>${rec && rec.best && !rec.first ? '<p class="sw-new">比以前都好，新紀錄</p>' : ""}<div class="sw-bar" aria-hidden="true">${Array.from({ length: 46 }, (_, i) => `<i style="width:${1 + ((i * 7 + right * 3 + now.getDate()) % 4)}px"></i>`).join("")}</div></div><div class="sw-go"><button type="button" class="sw-ok" data-again>再值一次班</button>${right === n && grade < 6 ? `<a class="sw-ok is-soft" href="#math/shop/${grade + 1}">試試${"一二三四五六"[grade]}年級的</a>` : ""}<a class="sw-ok is-soft" href="#math">回數學實驗室</a></div></section>`); // 全部第一次就對：可以試試高一個年級
      box.append(end);
      box.classList.add("is-over");
      end.querySelector("h2").focus({ preventScroll: true });
      D.speak(say);
      if (right === n && L.Joy && L.Joy.confetti) setTimeout(() => alive() && L.Joy.confetti(end.querySelector(".sw-bill"), 40), 900);
      await on(new Promise((r) => (end.querySelector("[data-again]").onclick = r)));
      sfx("tap");
      leave();
      stage.dispose();
      open_ = false;
      clearInterval(watch);
      removeEventListener("keydown", key, true);
      open(root, { ...o, turn: (o.turn || 0) + 1, best: rec && rec.now ? rec.now : o.best });
    }
  }
  let streak = 0,
    lastMissed = false;

  // ---------- 入口：數學實驗室每個年級最上面的那一張 ----------
  function door(grade, best) {
    const t = ["", "湊十、找錢、昨天今天明天", "九九、有效日期、用積木秤重", "平分、讀秤、過敏標示", "搬幾箱、跨日、小數公斤", "平均、打折、原汁含有率", "比、基準量、糖有多少"][grade];
    return `<a class="sw-door" href="#math/shop/${grade}"><img src="${L.ShopUI.photo("work" + grade)}" alt="" loading="lazy" decoding="async"><span class="sw-door-in"><b>今天你當店長</b><span>${esc(t)}</span><em>${W.kinds(grade).map((k) => pic(k[1])).join("")}</em></span>${best ? `<span class="sw-door-best">最好 ${best.r}／${best.n}</span>` : ""}</a>`;
  }
  L.ShopWorkUI = { open, door, chart, where, month, tagHTML, rich, clockSVG, wrongOne };
})(typeof window !== "undefined" ? window : globalThis);
