(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 今天你當店長（2026-12-27）：不能畫立體的裝置用的平面的店。動作和立體的一樣（js/shop-work-ui.js 的 solid），一樣照孩子的答案做給他看。
  if (typeof document === "undefined") return;
  const W = L.ShopWork,
    A = L.ShopWorkArt,
    K = L.KidPics;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    sfx = (n, k) => L.Sfx && L.Sfx.play(n, k),
    calm = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches),
    esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const FACE = { rabbit: "rabbit-face", bear: "bear", cat: "cat-face", frog: "frog", dog: "dog-face", panda: "panda" };
  const BOTTLE = { pet0: ["#cfe9f7", "#2f7fc6", "#2f7fc6"], pet1: ["#a85a22", "#b8332a", "#26282c"], pet2: ["#a9b845", "#2f7d43", "#f3f3ee"], pet3: ["#f3a72e", "#f5e3c0", "#ee7a22"], pet4: ["#d9a53a", "#b8332a", "#6fae3c"], pet5: ["#5b2f7d", "#dccdee", "#4a2168"] };
  const PACK = { chip0: "#e3a51f", chip1: "#2f7d55", chip2: "#c23a2c", chip3: "#ec8a1f", box0: "#2b4f8f", box1: "#d9b06a", box2: "#e37a90", box3: "#7fae3f", candy0: "#e3bd3a", candy1: "#6fb3dc", candy2: "#3fae98", cup0: "#b8332a", cup1: "#e3a51f", cup2: "#2f7fc6", tin0: "#e3b93a", tin1: "#2b5fa3", tin2: "#c23a2c", tissue: "#a9c6dc", wash0: "#8cc07a", wash1: "#dc7a98", milk0: "#5f9fd8", milk1: "#b08a4f", milk2: "#7a4f35", milk3: "#ec8aa6", pud0: "#8a4a1f", pud1: "#5f8fd0", bento0: "#3a2f2a", bento1: "#3a2f2a", sand0: "#ecb04a", sand1: "#3f8fb8", book0: "#dc9a3f", book1: "#4f9a5a", book2: "#2b2f5f", book3: "#dc9a9a" };
  const bottle = (k, cls = "") => {
    const [body, lab, cap] = BOTTLE[k] || BOTTLE.pet0;
    return `<svg class="sf-b ${cls}" viewBox="0 0 24 72" aria-hidden="true"><rect x="8" y="1" width="8" height="7" rx="1.5" fill="${cap}"/><path d="M8.500 8h7l.6 7q5.400 4.500 5.400 11v41q0 4-4 4H6.500q-4 0-4-4V26q0-6.500 5.400-11Z" fill="${body}" stroke="#10302c" stroke-width="1.6"/><path d="M2.500 33h19v19h-19Z" fill="${lab}"/></svg>`;
  };
  // 一樣東西的圖
  function thing(k) {
    if (BOTTLE[k]) return bottle(k, "is-one");
    if (k.startsWith("block")) return `<i class="sf-block" style="background:${["#d2553f", "#e9b83a", "#3f7fb5", "#5f9a56"][Number(k.slice(5)) % 4]}"></i>`;
    const t = L.Shop.THINGS[k];
    if (t) return K.svg(t.pic);
    const [name] = W.N[k];
    return `<span class="sf-pack" style="--c:${PACK[k] || "#8a9a98"}"><b>${esc(name)}</b></span>`;
  }

  function stage(view, dev, hooks) {
    view.innerHTML = '<div class="sf"><div class="sf-in"></div></div>';
    const box = view.querySelector(".sf-in"),
      $ = (q) => box.querySelector(q),
      $$ = (q) => Array.from(box.querySelectorAll(q));
    const T = { solid: false, hold: -1, near() {}, fit() {}, hint() {}, mark() {} };
    // 還沒開始：放一張店裡的照片
    T.enter = async () => {
      box.innerHTML = `<img class="sf-photo" src="${L.ShopUI.photo("work" + (view.parentNode.dataset.grade || 1))}" alt="">`;
    };
    let job = null,
      tray = [];
    const pop = (e) => e && e.animate && !calm() && e.animate([{ transform: "translateY(-16px) scale(.8)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 220, easing: "ease-out" });
    const shake = (e) => e && e.animate && !calm() && e.animate([{ transform: "none" }, { transform: "translateX(-8px)" }, { transform: "translateX(7px)" }, { transform: "none" }], { duration: 300 });
    const X = {},
      where = (j) => L.ShopWorkUI.where(j);
    // ---------- 補貨 ----------
    const crate = (list) => ($(".sf-crate").innerHTML = list.map((k) => bottle(job.rack.kinds[k])).join(""));
    const paint = (have) =>
      $$(".sf-cell").forEach((c, i) => {
        const k = have[i];
        c.className = `sf-cell${k === -2 ? " is-off" : ""}`;
        c.innerHTML = k >= 0 ? bottle(job.rack.kinds[k]) : "";
      });
    X.stock = {
      setup(j) {
        if (j.packs) return X.stock.packs(j, 0);
        const { rows, cols } = j.rack;
        box.innerHTML = `<div class="sf-fridge" style="--c:${cols};--r:${rows}">${Array.from({ length: rows }, () => `<div class="sf-row">${'<i class="sf-cell"></i>'.repeat(cols)}</div>`).join("")}</div><div class="sf-crate"></div>`;
        paint(j.rack.have);
      },
      packs(j, v) {
        const [a, b] = j.packs.n,
          [x, y] = j.packs.kinds,
          p = v ? [Math.floor(a / v), Math.floor(b / v)] : [0, 0];
        const one = (n, m, cls = "") => `<div class="sf-crate ${cls}">${bottle(x).repeat(n)}${bottle(y).repeat(m)}</div>`;
        box.innerHTML = `<div class="sf-packs"><div class="sf-src">${one(a - p[0] * v, 0)}${one(0, b - p[1] * v)}</div><div class="sf-outs">${Array.from({ length: v }, () => one(p[0], p[1], "is-out")).join("")}</div></div>`;
      },
      ready: (j) => j.basket && crate(Array(j.basket).fill(0)),
      async act(j, a, r, on) {
        if (j.packs) {
          X.stock.packs(j, a[0]);
          for (const e of $$(".is-out")) pop(e), sfx("tap"), await wait(140);
          return;
        }
        const q = r.r;
        if (q.cartons) $(".sf-crate").innerHTML = Array.from({ length: q.cartons }, () => `<span class="sf-box">${q.per} 瓶</span>`).join("");
        else crate(q.list);
        await wait(calm() ? 60 : 420);
        const cells = $$(".sf-cell"),
          gap = calm() ? 4 : Math.min(150, 2600 / Math.max(1, q.order.length));
        for (const [n, at] of q.order.entries()) {
          cells[at].innerHTML = bottle(j.rack.kinds[q.list[n]]);
          pop(cells[at].firstElementChild);
          if (!q.cartons && $(".sf-crate").firstElementChild) $(".sf-crate").firstElementChild.remove();
          if (on) on(n + 1, q.order.length);
          await wait(gap);
        }
        if (q.empty && !j.quiet) cells.forEach((c, i) => j.rack.have[i] === -1 && !c.innerHTML && c.classList.add("is-empty"));
        await wait(300);
      },
      reset(j) {
        if (j.packs) return X.stock.packs(j, 0);
        paint(j.rack.have);
        crate(j.basket ? Array(j.basket).fill(0) : []);
      },
      hint: (j) => !j.packs && !j.quiet && j.act !== false && $$(".sf-cell").forEach((c, i) => j.rack.have[i] === -1 && c.classList.add("is-empty")),
    };
    // ---------- 看標示 ----------
    X.label = {
      async setup(j) {
        const fronts = await Promise.all(j.cart.map((x) => A.front(x)));
        box.innerHTML = `<div class="sf-cart n-${j.cart.length}">${j.cart.map((x, i) => `<button type="button" class="sf-item f-${x.form}" data-i="${i}" aria-label="拿起 ${W.LETTER[i]} ${esc(x.name)}"><span class="sf-flip"></span>${j.cart.length > 1 ? '<span class="sf-letter"></span>' : ""}</button>`).join("")}</div>`;
        $$(".sf-item").forEach((b, i) => {
          b.querySelector(".sf-flip").append(fronts[i], A.back(j.cart[i]));
          b.onclick = () => hooks.free() && (T.hold === i ? T.flip() : T.look(i));
        });
        X.label.mark(j, []);
      },
      mark: (j, sel) =>
        $$(".sf-letter").forEach((e, i) => {
          e.replaceChildren(A.letter(W.LETTER[i], { on: sel.includes(i), n: j.input.type === "order" && sel.includes(i) ? sel.indexOf(i) + 1 : 0 }));
        }),
      async act(j, a) {
        if (j.cart.length === 1) return T.look(0, 1);
        T.putDown();
        const l = $$(".sf-item");
        if (j.input.type === "order") a.forEach((i, n) => (l[i].style.order = n));
        else if (j.input.type === "many" && j.act) a.forEach((i) => l[i].classList.add("is-down"));
        await wait(500);
      },
      reset: (j) => j.cart.length > 1 && (T.putDown(), $$(".sf-item").forEach((e) => ((e.style.order = ""), e.classList.remove("is-down")))),
    };
    let face = 0;
    T.look = (i, f = 0) => {
      T.hold = i;
      face = f;
      $$(".sf-item").forEach((e, k) => (e.classList.toggle("is-up", k === i), e.classList.toggle("is-back", k === i && Boolean(f))));
      sfx("pick", 2);
      hooks.see(i, f);
    };
    T.flip = () => T.hold >= 0 && T.look(T.hold, face ? 0 : 1);
    T.putDown = () => {
      T.hold = -1;
      $$(".sf-item").forEach((e) => e.classList.remove("is-up", "is-back"));
      hooks.see(-1, 0);
    };
    // ---------- 標價 ----------
    const cards = (j) => j.shelf.map((x, i) => ({ ...x, letter: j.input.type === "num" ? "" : W.LETTER[i] }));
    X.price = {
      setup(j) {
        box.innerHTML = `<div class="sf-shelf n-${j.shelf.length}">${j.shelf.map((x, i) => `<button type="button" class="sf-group" data-i="${i}" ${j.input.type === "num" ? "tabindex='-1'" : ""} aria-label="${esc(x.name)}"><span class="sf-things">${x.goods.map(([k, n]) => thing(k).repeat(n)).join("")}</span><span class="sf-card"></span></button>`).join("")}</div>`;
        X.price.mark(j, []);
        if (j.input.type !== "num") $$(".sf-group").forEach((b, i) => (b.onclick = () => hooks.free() && hooks.toggle(i)));
      },
      mark: (j, sel) => $$(".sf-card").forEach((e, i) => e.replaceChildren(A.card({ ...cards(j)[i], on: sel.includes(i), n: j.input.type === "order" && sel.includes(i) ? sel.indexOf(i) + 1 : 0 }))),
      async act(j, a) {
        if (j.rewrite) {
          const e = $(".sf-card");
          e.replaceChildren(A.card({ ...j.shelf[0], price: a[0], sub: "", deal: "", fresh: true }));
          pop(e);
          sfx("paper");
          return wait(700);
        }
        if (j.input.type === "order") a.forEach((i, n) => ($$(".sf-group")[i].style.order = n));
        await wait(500);
      },
      reset(j) {
        $$(".sf-group").forEach((e) => (e.style.order = ""));
        X.price.mark(j, []);
      },
    };
    // ---------- 秤重 ----------
    const lcd = (l) => $(".sf-lcd").replaceChildren(A.screen(l));
    const tilt = (v) => {
      const e = $(".sf-bal");
      if (e) e.style.setProperty("--tilt", `${Math.max(-1, Math.min(1, v)) * 11}deg`);
    };
    const kg = (s) => [s.basket ? "全部" : s.times ? "一份" : "重量", s.value.toFixed(s.digits), "公斤"];
    X.weigh = {
      setup(j) {
        const s = j.scale,
          all = (l) => l.map(([k, n]) => thing(k).repeat(n)).join("");
        if (s.kind === "balance") {
          box.innerHTML = `<div class="sf-bal"><div class="sf-beam"><div class="sf-pan">${s.tags ? `<b>${esc(s.tags[0])}</b>` : ""}<span>${all(s.left)}</span></div><div class="sf-pan is-r">${s.tags ? `<b>${esc(s.tags[1])}</b>` : ""}<span>${s.right ? all(s.right) : ""}</span></div></div><i class="sf-pole"></i></div>`;
          tilt(s.right ? -0.55 : -1);
        } else if (s.kind === "dial") {
          box.innerHTML = `<div class="sf-dial"><div class="sf-things">${all(s.left)}</div><i class="sf-dish"></i><div class="sf-face"><i class="sf-needle" style="rotate:${(s.value / s.max) * 360}deg"></i></div></div>`;
          $(".sf-face").prepend(A.dial(s));
        } else {
          box.innerHTML = `<div class="sf-digi"><div class="sf-things${s.basket ? " is-basket" : ""}">${all(s.left)}</div><i class="sf-dish"></i><div class="sf-lcd"></div></div>`;
          lcd([kg(s), ...(s.per ? [["每公斤", String(s.per), "元"]] : s.sum ? [["售價", String(s.sum), "元"]] : [])]);
        }
      },
      step(j, d, n) {
        const p = $(".is-r span"),
          need = j.scale.need;
        if (d > 0) p.insertAdjacentHTML("beforeend", thing(`block${n % 4}`)), pop(p.lastElementChild), sfx("tap");
        else if (p.lastElementChild) p.lastElementChild.remove();
        tilt(n === need ? 0 : ((n - need) / need) * 1.15 + (n > need ? 0.12 : -0.12));
      },
      async act(j, a, r) {
        const s = j.scale;
        if (!r.ok) return;
        if (j.proof) return $(".is-r span").insertAdjacentHTML("beforeend", Array.from({ length: j.proof }, (_, i) => thing(`block${i % 4}`)).join("")), tilt(0), wait(700);
        if (s.more) ($(".sf-needle").style.rotate = "360deg"), await wait(700);
        if (s.kind === "digital") lcd(s.basket ? [[W.N[s.left[0][0]][0], a[0].toFixed(2), "公斤"]] : s.times ? [kg(s), [`${s.times} 份`, a[0].toFixed(2), "公斤"]] : s.sum ? [kg(s), ["每公斤", String(a[0]), "元"]] : [kg(s), ["總價", String(a[0]), "元"]]), sfx("bell"), await wait(500);
      },
      reset(j) {
        if (j.input.type === "add") ($(".is-r span").innerHTML = ""), tilt(-1);
      },
    };
    // ---------- 收銀 ----------
    const drawTray = () => ($(".sf-tray").innerHTML = tray.map((v, i) => `<button type="button" class="${v >= 100 ? "is-bill" : ""}" data-i="${i}" tabindex="-1" aria-hidden="true"><img src="${A.moneyURL(v)}" alt=""></button>`).join(""));
    X.till = {
      async setup(j) {
        const guest = j.goods.length || j.pay;
        box.innerHTML = `<div class="sf-till">${guest ? `<div class="sf-guest">${K.svg(FACE[j.who])}</div>` : ""}<div class="sf-goods">${j.goods.map(([k, n], i) => `<span class="sf-good">${j.tags && j.tags[i] ? `<b>${n > 1 ? `一${W.N[k][1]} ` : ""}${j.tags[i]} 元</b>` : ""}<span>${thing(k).repeat(Math.min(n, 6))}</span></span>`).join("")}</div><div class="sf-tray"></div></div>`;
        tray = (j.pay || []).slice();
        drawTray();
        $$(".sf-tray button").forEach((b, i) => setTimeout(() => (pop(b), sfx("coin")), i * 90));
        await wait(j.pay ? 700 : 200);
        if (j.input.type === "coins") (tray = []), drawTray();
      },
      async act(j, a, r) {
        if (j.input.type === "coins") (tray = []), drawTray(), sfx("coin");
        if (!r.ok) {
          shake($(".sf-guest"));
          if (/^客人說：/.test(r.note)) hooks.bubble(r.note.slice(4), at);
          return wait(1100);
        }
        if ($(".sf-guest")) hooks.bubble("謝謝你！", at);
        await wait(600);
      },
      reset() {
        hooks.bubble("");
      },
    };
    const at = () => {
      const e = $(".sf-guest");
      if (!e) return null;
      const r = e.getBoundingClientRect(),
        v = view.getBoundingClientRect();
      return { x: r.left - v.left + r.width / 2, y: Math.max(60, r.top - v.top + 6) };
    };
    // ---------- 看報表 ----------
    const paper = (j, n) => A.report(j.chart, { date: W.dayAt(new Date()).md, n });
    X.report = {
      setup(j) {
        box.innerHTML = '<div class="sf-report"></div>';
        $(".sf-report").append(paper(j, null));
      },
      act(j, a, r) {
        if (r.ok) $(".sf-report").replaceChildren(paper(j, a[0])), sfx("paper");
        return wait(300);
      },
    };
    // ---------- 歸位 ----------
    X.tidy = {
      setup(j) {
        const l = L.Shop.inArea(j.odd.area),
          list = Array.from({ length: 11 }, (_, i) => l[i % l.length]);
        list.splice(Math.floor(Math.random() * 12), 0, j.odd.item);
        box.innerHTML = `<div class="sf-grid">${list.map((k) => `<button type="button" data-k="${k}" aria-label="${esc(W.N[k][0])}">${thing(k)}</button>`).join("")}</div>`;
        $$("[data-k]").forEach((b) => (b.onclick = () => hooks.free() && (b.dataset.k === j.odd.item ? b.classList.add("is-it") : shake(b), hooks.found(b.dataset.k === j.odd.item))));
      },
      hint: (j) => pop($(`[data-k="${j.odd.item}"]`)),
      act: async (j, a, r) => {
        if (!r.ok) return;
        box.innerHTML = `<div class="sf-grid">${[...L.Shop.inArea(a[0]).slice(0, 5), j.odd.item].map((k) => `<span${k === j.odd.item ? ' class="is-it"' : ""}>${thing(k)}</span>`).join("")}</div>`;
        await wait(700);
      },
    };
    const run = (fn, ...a) => Promise.resolve(fn ? fn(...a) : null);
    T.setup = (j) => ((job = j), (T.hold = -1), run(X[where(j)].setup, j));
    T.ready = (j) => run(X[where(j)].ready, j);
    T.act = (j, a, r, on) => run(X[where(j)].act, j, a, r, on);
    T.reset = (j) => run(X[where(j)].reset, j);
    T.hint = (j) => run(X[where(j)].hint, j);
    T.mark = (j, sel) => X[where(j)].mark && X[where(j)].mark(j, sel);
    T.prove = (j, a) => {
      if (j.job !== "label") return;
      const i = L.ShopWorkUI.wrongOne(j, a);
      if (i >= 0) T.look(i, 1);
    };
    T.step = (j, d, n) => run(X.weigh.step, j, d, n);
    T.give = async (v) => (tray.push(v), drawTray(), pop($(".sf-tray").lastElementChild), sfx(v >= 100 ? "paper" : "coin"));
    T.takeCoin = async (i) => (tray.splice(i, 1), drawTray(), sfx("flip"));
    T.takeLost = async () => {
      sfx("pick", 3);
      await wait(400);
    };
    T.end = () => (box.innerHTML = "");
    T.dispose = () => {};
    return T;
  }
  L.ShopWorkFlat = { stage, thing };
})(typeof window !== "undefined" ? window : globalThis);
