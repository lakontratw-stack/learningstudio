(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 走進說說便利店（2026-12-24）：說說用英語說要買什麼，孩子走過去拿，數一數，拿到櫃台。
  // 畫面是立體的（js/world3d.js 的 LS3D.Shop，貼圖在 shop/，用到才下載）；不能畫立體的裝置換成平面的貨架，玩法一樣。
  // 紀錄放在原本的地方（英文路的那一站：hear/w03-do…），沒有新的格式。

  // ---------- 東西：立體的代號 → 英文、中文、平面的圖、在哪一區、價錢（五年級用） ----------
  const T = {
    apple: ["apple", "蘋果", "red-apple", "fruit", 15], banana: ["banana", "香蕉", "banana", "fruit", 10], orange: ["orange", "橘子", "tangerine", "fruit", 15], lemon: ["lemon", "檸檬", "lemon", "fruit", 10],
    strawberry: ["strawberry", "草莓", "strawberry", "fruit", 5], grapes: ["grapes", "葡萄", "grapes", "fruit", 80], watermelon: ["watermelon", "西瓜", "watermelon", "fruit", 120], pineapple: ["pineapple", "鳳梨", "pineapple", "fruit", 70],
    carrot: ["carrot", "紅蘿蔔", "carrot", "veg", 15], tomato: ["tomato", "番茄", "tomato", "veg", 10], potato: ["potato", "馬鈴薯", "potato", "veg", 15], corn: ["corn", "玉米", "ear-of-corn", "veg", 25], broccoli: ["broccoli", "花椰菜", "broccoli", "veg", 40], onion: ["onion", "洋蔥", "onion", "veg", 15],
    bread: ["bread", "麵包", "bread", "bread", 45], cake: ["cake", "蛋糕", "shortcake", "bread", 60], cookie: ["cookie", "餅乾", "cookie", "bread", 15], candy: ["candy", "糖果", "candy", "bread", 5],
    milk: ["milk", "牛奶", "glass-of-milk", "milk", 35], juice: ["juice", "果汁", "beverage-box", "milk", 30], cheese: ["cheese", "起司", "cheese-wedge", "milk", 50], egg: ["egg", "蛋", "egg", "milk", 10], riceball: ["rice ball", "飯糰", "rice-ball", "milk", 30],
    icecream: ["ice cream", "冰淇淋", "ice-cream", "ice", 40],
    ball: ["ball", "球", "soccer-ball", "toys", 90], robot: ["robot", "機器人", "robot", "toys", 200], hat: ["hat", "帽子", "womans-hat", "toys", 150], socks: ["socks", "襪子", "socks", "toys", 60], pencil: ["pencil", "鉛筆", "pencil", "toys", 15], book: ["book", "書", "closed-book", "toys", 120], cup: ["cup", "杯子", "hot-beverage", "toys", 85], umbrella: ["umbrella", "雨傘", "umbrella", "toys", 180],
  };
  const THINGS = Object.fromEntries(Object.entries(T).map(([k, [en, zh, pic, area, price]]) => [k, { id: k, en, zh, pic, area, price }]));
  const AREAS = { fruit: ["red-apple", "水果", "fruit"], veg: ["carrot", "蔬菜", "vegetables"], bread: ["bread", "麵包", "bread"], milk: ["glass-of-milk", "牛奶和蛋", "milk"], ice: ["ice-cream", "冰淇淋", "ice cream"], toys: ["robot", "玩具和用品", "toys"] };
  const inArea = (a) => Object.values(THINGS).filter((x) => x.area === a).map((x) => x.id);

  // ---------- 英文 ----------
  const NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
  const LOOSE = new Set(["milk", "juice", "cheese", "bread", "candy", "corn", "broccoli", "grapes", "socks"]); // 不說「幾個」的
  const PL = { strawberry: "strawberries", tomato: "tomatoes", potato: "potatoes" };
  const pl = (en) => PL[en] || en + "s";
  const a = (en) => (LOOSE.has(en) ? en : (/^[aeiou]/.test(en) ? "an " : "a ") + en);
  const some = (id, n, count) => {
    const en = THINGS[id].en;
    if (LOOSE.has(en)) return en;
    return n === 1 ? (count ? "one " + en : a(en)) : `${NUM[n] || n} ${pl(en)}`;
  };
  const and = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);
  const Cap = (s) => s[0].toUpperCase() + s.slice(1);
  // list：[[代號, 幾個], …]
  const phrase = (list, count) => and(list.map(([id, n]) => some(id, n, count)));
  const please = (list) => `${Cap(phrase(list))}, please.`;
  // 0–999 的英文
  const TEEN = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"],
    TEN = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  const say = (n) => (n < 10 ? NUM[n] : n < 20 ? TEEN[n - 10] : n < 100 ? TEN[Math.floor(n / 10)] + (n % 10 ? "-" + NUM[n % 10] : "") : `${NUM[Math.floor(n / 100)]} hundred${n % 100 ? " and " + say(n % 100) : ""}`);

  // ---------- 八關要買什麼 ----------
  // pool：會出現的東西（都是那一週以前學過的字）；each：每一張單子要幾種、每種最多幾個；areas：畫面上有哪幾區
  const FOOD = ["bread", "cake", "cookie", "candy", "milk", "juice", "cheese", "egg", "icecream"];
  const COUNTABLE = (id) => !LOOSE.has(THINGS[id].en);
  const LEVELS = [
    null,
    { pool: [inArea("fruit")], kinds: 1, most: 1, n: 5 },
    { pool: [inArea("fruit").filter(COUNTABLE)], kinds: 1, most: 4, least: 2, n: 5 },
    { pool: [FOOD, FOOD], kinds: 2, most: 1, n: 4 },
    { pool: [inArea("fruit"), FOOD], kinds: 2, most: 3, n: 4 },
    { pool: [["ball", "robot", "hat", "socks", "cup"], ["ball", "robot", "hat", "socks", "cup"]], kinds: 2, most: 3, n: 4 },
    { pool: [["ball", "robot", "hat", "cup"], inArea("fruit"), FOOD], kinds: 3, most: 2, n: 4 },
    { pool: [inArea("veg"), inArea("veg")], kinds: 2, most: 4, n: 4 },
    { pool: [inArea("veg").concat(inArea("fruit")), ["book", "pencil", "hat", "robot", "ball", "cup"], FOOD], kinds: 3, most: 3, n: 4 },
  ];
  // 一輪的單子。同一輪不會兩張一樣；第一張比較簡單（數量少）
  function orders(level, rnd = Math.random) {
    const S = LEVELS[Math.min(8, Math.max(1, level))],
      out = [],
      used = new Set();
    const pick = (l) => l[Math.floor(rnd() * l.length)];
    for (let i = 0, guard = 0; out.length < S.n && guard < 400; guard++) {
      const list = [];
      for (let k = 0; k < S.kinds; k++) {
        const left = S.pool[k].filter((x) => !list.some((y) => y[0] === x) && !(guard < 200 && used.has(x)));
        if (!left.length) break;
        const id = pick(left);
        // 後面的單子才會要很多個；一張單子最多六樣（籃子放得下）
        const top = !COUNTABLE(id) ? 1 : Math.min(S.most, 1 + i, 6 - list.reduce((t, x) => t + x[1], 0) - (S.kinds - 1 - k));
        const low = Math.min(top, COUNTABLE(id) ? S.least || 1 : 1);
        list.push([id, S.least && i === 0 ? S.least : low + Math.floor(rnd() * (top - low + 1))]);
      }
      if (list.length < S.kinds) {
        used.clear();
        continue;
      }
      const key = list.map((x) => x.join("")).sort().join();
      if (out.some((o) => o.key === key)) continue;
      list.forEach((x) => used.add(x[0]));
      out.push({ list, key, areas: [...new Set(list.map((x) => THINGS[x[0]].area))] });
      i++;
    }
    return out;
  }
  const areasOf = (level) => [...new Set(LEVELS[level].pool.flat().map((id) => THINGS[id].area))];
  // 對答案：多的、少的、拿錯的
  function check(list, got) {
    const have = {};
    for (const id of got) have[id] = (have[id] || 0) + 1;
    const miss = list.filter(([id, n]) => (have[id] || 0) < n),
      over = list.filter(([id, n]) => (have[id] || 0) > n),
      wrong = Object.keys(have).filter((id) => !list.some((x) => x[0] === id));
    // 該留下來的：每一種最多留要的數量
    const left = Object.fromEntries(list.map(([id, n]) => [id, n]));
    const keep = got.map((id) => (left[id] > 0 ? (left[id]--, true) : false));
    return { ok: !miss.length && !over.length && !wrong.length, miss, over, wrong, keep, have: Object.entries(have) };
  }
  // ---------- 五年級的購物清單：先買一種一個，再買一種三個，最後兩種 ----------
  function lists(rnd = Math.random) {
    const all = Object.keys(THINGS).filter(COUNTABLE),
      used = new Set(),
      pick = () => {
        for (;;) {
          const id = all[Math.floor(rnd() * all.length)];
          if (!used.has(id)) return used.add(id), id;
        }
      };
    return [[1], [3], [2, 1]].map((ns) => {
      const list = ns.map((n) => [pick(), n]);
      return { list, sum: list.reduce((t, [id, n]) => t + THINGS[id].price * n, 0) };
    });
  }
  // 付多少錢的三個選項：容易聽錯的（十幾和幾十）、差十元的
  function sums(n, rnd = Math.random) {
    const out = [n],
      low = n % 100,
      more = [
        low >= 30 && low % 10 === 0 ? n - low + 10 + low / 10 : 0, // seventy 和 seventeen
        low > 9 && low % 10 && low % 10 !== Math.floor(low / 10) ? n - low + (low % 10) * 10 + Math.floor(low / 10) : 0, // 45 和 54
        n >= 100 && !low ? n / 10 : 0, // two hundred 和 twenty
        n + 10, n - 10, n + 100,
      ].filter((x) => x > 4 && x !== n);
    for (const x of more) if (out.length < 3 && !out.includes(x)) out.push(x);
    return out.map((x) => [rnd(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  }
  L.Shop = { lists, sums, THINGS, AREAS, LEVELS, NUM, orders, areasOf, check, phrase, please, some, say, inArea, LOOSE };
  if (typeof document === "undefined") return;

  // ---------- 小工具 ----------
  const K = L.KidPics,
    el = (html) => {
      const x = document.createElement("template");
      x.innerHTML = html.trim();
      return x.content.firstElementChild;
    },
    wait = (ms) => new Promise((r) => setTimeout(r, ms)),
    sfx = (n, k) => L.Sfx && L.Sfx.play(n, k),
    calm = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const X_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    OK_ICON = '<svg class="mart-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
  // 還在準備的時候：傍晚的街角，招牌的字和窗戶一盞一盞亮起來（--k 是準備到哪裡，0 到 1）
  const FRONT = (small) => {
    const roof = [[-60, 300, 190], [130, 250, 150], [280, 330, 96], [860, 316, 120], [980, 262, 170], [1150, 300, 170]];
    const lights = [[-20, 340], [40, 340], [-20, 400], [170, 300], [230, 360], [1010, 312], [1070, 312], [1070, 372], [1190, 350], [890, 366]];
    const shop = `<rect x="386" y="236" width="428" height="330" fill="#4b3f42"/>${[[430, 270], [560, 270], [690, 270]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="80" height="58" fill="${i === 1 ? "#2c3444" : "#ffdf9c"}" opacity="${i === 1 ? 1 : 0.9}"/>`).join("")}<rect x="372" y="360" width="456" height="64" rx="4" fill="#16807a"/><rect x="372" y="412" width="456" height="12" fill="#f7c62f"/>` +
      `<g class="mart-name" font-family="var(--font-sans)" font-weight="900" font-size="42" text-anchor="middle" fill="#fffaf0">${[..."說說便利店"].map((c, i) => `<text x="${500 + i * 50}" y="402" style="--i:${i}">${c}</text>`).join("")}</g>` +
      `<g class="mart-glass">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${394 + i * 70}" y="432" width="62" height="${i === 3 ? 134 : 106}" style="--i:${i}"/>`).join("")}</g><path d="M386 552h210M668 552h146" stroke="#2e2628" stroke-width="28"/>`;
    return `<svg class="mart-front" viewBox="${small ? "300 200 600 420" : "0 0 1200 800"}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="mart-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25304c"/><stop offset=".62" stop-color="#7a5f7c"/><stop offset="1" stop-color="#e0a07f"/></linearGradient><linearGradient id="mart-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3642"/><stop offset="1" stop-color="#151d25"/></linearGradient></defs>` +
      `<path d="M-900 -900H2100V566H-900Z" fill="url(#mart-sky)"/><path d="M-900 470Q-300 380 200 452T900 420T2100 470V566H-900Z" fill="#5a4a66"/>${roof.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${566 - y}" fill="#39364a"/>`).join("")}${lights.map(([x, y]) => `<rect x="${x}" y="${y}" width="26" height="34" fill="#f3c98a" opacity=".8"/>`).join("")}` +
      `<path d="M-900 566H2100V1700H-900Z" fill="url(#mart-road)"/>${shop}<g class="mart-wet" transform="matrix(1 0 0 -.62 0 917)">${shop}</g><path d="M-900 566H2100V590H-900Z" fill="#3b3f49"/></svg>`;
  };

  // ---------- 平面的貨架：不能畫立體的時候用（和立體的有一樣的動作） ----------
  function flat(box, o) {
    const pic = (id, cls = "") => K.svg(THINGS[id].pic, { cls });
    box.innerHTML = `<div class="mart-flat"><div class="mf-shop"><div class="mf-man">${L.Art.mascot("happy")}</div><div class="mf-table"></div></div><div class="mf-shelf"></div><div class="mf-basket" aria-hidden="true"></div></div>`;
    const $ = (q) => box.querySelector(q),
      basket = [],
      table = [];
    let where = "counter";
    const draw = () => {
      $(".mf-basket").innerHTML = basket.map((e) => `<button type="button" class="mf-got">${pic(e.name)}</button>`).join("");
      $(".mf-basket").querySelectorAll("button").forEach((b, i) => (b.onclick = () => o.back(basket[i])));
      $(".mf-table").innerHTML = table.map((e) => `<span class="mf-got">${pic(e.name)}</span>`).join("");
    };
    const shelf = () => {
      box.firstElementChild.dataset.at = where;
      const l = where === "counter" ? [] : inArea(where);
      $(".mf-shelf").innerHTML = l.map((id) => `<button type="button" class="mf-item" data-id="${id}" aria-label="${THINGS[id].en}">${[0, 1, 2].map(() => pic(id)).join("")}</button>`).join("");
      $(".mf-shelf").querySelectorAll("[data-id]").forEach((b) => (b.onclick = () => o.tap({ name: b.dataset.id })));
    };
    shelf();
    const jump = (x) => x && x.animate && !calm() && x.animate([{ transform: "none" }, { transform: "translateY(-14px)" }, { transform: "none" }], { duration: 340 });
    return {
      flat: true, basket, table,
      open: () => Promise.resolve(),
      go: async (n) => ((where = n), shelf(), await wait(120), true),
      take: (t) => {
        const e = { name: t.name };
        basket.push(e);
        draw();
        jump($(".mf-basket").lastElementChild);
        return e;
      },
      drop: async (e) => (basket.splice(basket.indexOf(e), 1), draw()),
      show: () => Promise.resolve(),
      lay: async () => (table.push(...basket.splice(0)), draw(), await wait(300)),
      count: async (e) => (jump($(".mf-table").children[table.indexOf(e)]), await wait(260)),
      bag: async () => {
        const l = table.splice(0);
        draw();
        await wait(300);
        return l;
      },
      next: () => Promise.resolve(),
      back: async (keep) => {
        basket.push(...table.splice(0).filter((e) => keep.includes(e)));
        draw();
        await wait(200);
      },
      hint: (id) => jump($(`[data-id="${id}"]`)),
      talk: (on) => $(".mf-man").classList.toggle("is-on", on),
      hop: () => jump($(".mf-man")),
      shake: () => {},
      at: () => where,
      dispose() {},
    };
  }

  // ---------- 立體的店 ----------
  let kept = null, // 再玩一次的時候不用重新準備
    seen = false; // 從街上走進來，一次就好；之後直接從門口進來
  const FILES = () => (L.ShopFiles ? `?v=${L.ShopFiles}` : "");
  async function solid(box, o) {
    if (!g.WebGL2RenderingContext || !L.StoryUI || !L.StoryUI.load3d || solid.no || (navigator.deviceMemory && navigator.deviceMemory < 2)) return null;
    const lib = await L.StoryUI.load3d();
    if (!lib || !lib.Shop) return null;
    let S = kept && !kept.dead ? kept : null;
    const fresh = !S;
    if (S) {
      box.append(S.canvas);
      S.empty();
      S.bag.visible = false;
      S.dead = false;
    } else {
      const c = el('<canvas class="mart-gl" aria-hidden="true"></canvas>');
      box.append(c);
      try {
        const small = (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 3);
        S = new lib.Shop(c, { calm: calm(), ext: ".webp", tail: FILES(), level: L.ShopUI.level || (small ? "mid" : "high"), manual: L.ShopUI.manual, pin: Boolean(L.ShopUI.level) });
        const fit0 = box.getBoundingClientRect();
        S.size(fit0.width, fit0.height, g.devicePixelRatio || 1);
        await S.load("shop/", o.step);
        if (!box.isConnected) {
          S.dispose();
          return null;
        }
        S.bench();
      } catch (err) {
        if (g.console) console.warn("便利商店的立體畫面打不開，改用平面的", err);
        solid.no = true;
        c.remove();
        if (S) S.dispose();
        return null;
      }
      kept = S;
    }
    S.on = { door: () => sfx("chime"), land: () => sfx("pick"), cut: () => { const f = box.querySelector(".mart-cut"); if (f && f.animate) f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420 }); } };
    const fit = () => {
      const r = box.getBoundingClientRect();
      S.lift = r.width < r.height ? 92 : 0; // 直的畫面，下面有一排按鈕
      if (r.width > 20 && r.height > 20) S.size(r.width, r.height, g.devicePixelRatio || 1), S.apply(), S.wake();
    };
    const ro = g.ResizeObserver ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(box);
    else fit();
    // 手指：點一下拿東西，拖著轉頭
    const c = S.canvas;
    let down = null;
    c.onpointerdown = (e) => {
      down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, id: e.pointerId, moved: false };
      if (c.setPointerCapture) c.setPointerCapture(e.pointerId);
    };
    c.onpointermove = (e) => {
      if (!down || down.id !== e.pointerId) {
        if (e.pointerType === "mouse") {
          const r = c.getBoundingClientRect(),
            t = S.tap(e.clientX - r.left, e.clientY - r.top);
          c.style.cursor = t.item || t.clerk || t.basket || t.cat ? "pointer" : "grab";
        }
        return;
      }
      if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > (e.pointerType === "mouse" ? 6 : 12)) down.moved = true;
      if (down.moved) S.drag(e.clientX - down.lx, e.clientY - down.ly);
      down.lx = e.clientX;
      down.ly = e.clientY;
    };
    c.onpointerup = (e) => {
      const was = down;
      down = null;
      if (!was || was.moved) return;
      const r = c.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top,
        t = S.tap(x, y);
      if (t.basket) return o.back(t.basket);
      if (t.item) return o.tap(t.item, x, y);
      if (t.clerk) return o.clerk();
      if (t.cat) return o.cat(...t.cat);
      if (t.area) return o.area(t.area);
      if (t.floor && o.floor(t.floor)) S.go({ x: t.floor[0], z: t.floor[1] });
    };
    c.onpointercancel = () => (down = null);
    // 鍵盤：方向鍵或 WASD
    const KEY = { ArrowUp: "f", KeyW: "f", ArrowDown: "b", KeyS: "b", KeyA: "l", KeyD: "r", ArrowLeft: "tl", ArrowRight: "tr", KeyQ: "tl", KeyE: "tr" };
    const key = (e) => {
      const k = KEY[e.code];
      if (!k || e.metaKey || e.ctrlKey || e.altKey || !c.isConnected || !o.floor()) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "")) return;
      S.keys[k] = e.type === "keydown";
      S.wake();
      e.preventDefault();
    };
    addEventListener("keydown", key);
    addEventListener("keyup", key);
    const nearest = (id) => S.picks.filter((p) => p.name === id && !p.taken).sort((p, q) => p.at.distanceToSquared(S.cam.position) - q.at.distanceToSquared(S.cam.position))[0];
    const v = {
      S,
      get basket() {
        return S.basket;
      },
      get table() {
        return S.table;
      },
      // 第一次：從街上走進來；之後直接在店裡
      open: async () => {
        if (fresh && !seen) {
          seen = true;
          S.place("hero");
          S.apply();
          S.wake();
          await wait(calm() ? 700 : 1500);
          await S.go("gate");
        } else S.place("gate");
        S.wake();
        await S.go("counter");
      },
      go: (n) => S.go(n),
      take: (t) => S.take(t.g ? t : nearest(t.name)),
      drop: (e) => S.putBack(e),
      show: (on) => S.showBasket(on),
      lay: () => S.lay(),
      count: (e) => S.bounce(e),
      bag: () => S.bagIt(),
      next: (l) => S.nextOne(l),
      back: (keep) => S.takeBack(keep),
      hint: (id) => S.hint(id),
      talk: (on) => S.talk(on),
      hop: (n) => S.hop(n),
      shake: () => S.shake(),
      blink: () => S.blink(),
      at: () => S.area,
      where: (e) => S.where(e.at),
      dispose: () => {
        if (ro) ro.disconnect();
        removeEventListener("keydown", key);
        removeEventListener("keyup", key);
        S.keys = {};
        // 過一下還沒有人要用，就把顯示卡的東西還回去
        setTimeout(() => {
          if (kept === S && !S.canvas.isConnected) {
            kept = null;
            S.dispose();
          }
        }, 8000);
      },
    };
    return v;
  }

  // ---------- 店裡的畫面（大圖版和五年級共用） ----------
  // o：{ areas 有哪幾區、deps、on() 還在這一頁嗎、cls }
  async function room(box, o) {
    const deps = o.deps,
      E = deps.E || ((x) => x);
    box.innerHTML = `<div class="mart ${o.cls || ""}"><div class="mart-view"></div><span class="mart-cut" aria-hidden="true"></span><div class="mart-load">${FRONT()}<p class="visually-hidden" role="status">正在開店</p></div>
      <div class="mart-ask" hidden><button type="button" class="tt-lis" aria-label="再聽一次">${L.Art.mascot("happy")}<span>${deps.icon("speaker")}</span></button><button type="button" class="tt-slow" aria-label="慢慢說">${K.svg("snail")}</button><div class="mart-note" hidden></div></div>
      <nav class="mart-ways" aria-label="店裡的每一區" hidden>${o.areas.map((k) => `<button type="button" data-way="${k}" aria-label="${E(AREAS[k][1])}">${K.svg(AREAS[k][0])}<b lang="en">${AREAS[k][2]}</b></button>`).join("")}</nav>
      <button type="button" class="mart-pay" aria-label="拿去櫃台" hidden>${L.Art.mascot("happy")}${OK_ICON}</button><span class="mart-num" aria-hidden="true" hidden></span><div class="mart-list" role="group" aria-label="架上的東西"></div></div>`;
    const m = box.firstElementChild,
      $ = (q) => m.querySelector(q),
      view = $(".mart-view");
    const R = { el: m, busy: true, line: "", $ };
    const need = (fn) => (...x) => (R.busy ? undefined : fn(...x));
    const hooks = {
      step: (k) => m.style.setProperty("--k", k.toFixed(3)),
      tap: need((t, x, y) => R.tap && R.tap(t, x, y)),
      clerk: need(() => R.pay && R.pay()),
      area: need((n) => o.areas.includes(n) && R.walk(n)),
      back: need((e) => R.undo(e)),
      // 門口的貓：摸一下會叫
      cat: (x, y) => {
        sfx("meow");
        const b = el('<span class="mart-meow" lang="en" aria-hidden="true">Meow!</span>');
        b.style.left = `${Math.round(x)}px`;
        b.style.top = `${Math.round(y)}px`;
        m.append(b);
        setTimeout(() => b.remove(), 1500);
      },
      floor: (p) => !R.busy && (p ? (touch(), true) : true),
    };
    const t0 = Date.now();
    let v = await solid(view, hooks);
    if (!o.on()) {
      if (v) v.dispose();
      return null;
    }
    if (!v) v = flat(view, hooks);
    R.v = v;
    m.classList.toggle("is-flat", Boolean(v.flat));
    // 燈至少亮完一輪
    await wait(Math.max(0, (v.flat ? 250 : 900) - (Date.now() - t0)));
    m.style.setProperty("--k", 1);
    $(".mart-load").classList.add("is-off");
    setTimeout(() => $(".mart-load") && $(".mart-load").remove(), 700);
    // 走開就收拾
    const watch = setInterval(() => {
      if (o.on() && m.isConnected) return;
      clearInterval(watch);
      clearInterval(R.tick);
      v.dispose();
    }, 400);
    let last = Date.now();
    const touch = () => (last = Date.now());
    R.touch = touch;
    R.quiet = () => Date.now() - last;
    // 說英語：店長的嘴巴會動
    R.en = async (text, slow) => {
      const lis = $(".mart-ask .tt-lis");
      if (lis) lis.classList.add("is-on");
      v.talk(true);
      await deps.en(text, { slow });
      v.talk(false);
      if (lis) lis.classList.remove("is-on");
      touch();
    };
    $(".mart-ask .tt-lis").onclick = () => (sfx("pop"), touch(), R.line && R.en(R.line));
    $(".mart-ask .tt-slow").onclick = () => (sfx("pop"), touch(), R.line && R.en(R.line, true));
    // 數字：剛剛拿到第幾個
    R.num = (n) => {
      const b = $(".mart-num");
      b.hidden = !n;
      b.textContent = n || "";
      if (n && v.S) {
        const p = v.S.basketAt();
        b.style.top = `${Math.round(p.y - 8)}px`;
        b.style.left = `${Math.round(p.x - p.w * 0.56)}px`;
      }
      if (n && b.animate && !calm()) b.animate([{ transform: "translate(-50%, 0) scale(.4)" }, { transform: "translate(-50%, 0) scale(1.18)", offset: 0.55 }, { transform: "translate(-50%, 0) scale(1)" }], { duration: 320, easing: "ease-out" });
    };
    // 現在在哪一區：那一顆按鈕亮著；給鍵盤和報讀軟體用的清單也換掉
    R.mark = (n) => {
      m.dataset.at = n;
      m.querySelectorAll("[data-way]").forEach((b) => b.setAttribute("aria-current", String(b.dataset.way === n)));
      const list = $(".mart-list");
      list.innerHTML = v.flat || !AREAS[n] ? "" : inArea(n).map((id) => `<button type="button" data-pick="${id}" lang="en">${THINGS[id].en}</button>`).join("");
      list.querySelectorAll("[data-pick]").forEach((b) => (b.onclick = need(() => R.tap && R.tap({ name: b.dataset.pick }))));
    };
    R.walk = async (n) => {
      if (v.at() === n) return;
      touch();
      sfx("tap");
      R.mark(n);
      await v.go(n);
      touch();
    };
    m.querySelectorAll("[data-way]").forEach((b) => (b.onclick = need(() => R.walk(b.dataset.way))));
    // 拿一個／放回去
    R.grab = (t) => {
      if (v.basket.length >= 9) return sfx("wrong"), null;
      const e = v.take(t);
      if (!e) return null;
      touch();
      sfx("pop");
      const n = v.basket.filter((x) => x.name === e.name).length;
      R.num(n);
      $(".mart-pay").hidden = false;
      return { e, n };
    };
    R.undo = async (e) => {
      touch();
      sfx("flip");
      await v.drop(e);
      R.num(0);
      if (!v.basket.length) $(".mart-pay").hidden = true;
      if (R.after) R.after();
    };
    $(".mart-pay").onclick = need(() => R.pay && R.pay());
    return R;
  }

  // ---------- 大圖版：說說說要什麼，拿到櫃台 ----------
  async function tot(root, deps, level, step) {
    const X = L.TotsUI.kit,
      lv = Math.min(8, Math.max(1, level || 1)),
      list = orders(lv),
      t0 = Date.now();
    const f = X.frame(root, "hear", { back: "tot/hear", cls: "is-play is-mart", mid: X.bar(list.length) });
    const marks = Array.from(root.querySelectorAll(".tt-bar i"));
    const R = await room(f.body, { areas: areasOf(lv), deps, on: f.on });
    if (!R) return;
    const { v, $ } = R;
    f.setSay(() => R.line && R.en(R.line));
    let done = null;
    const first = !L.Tots.of(deps.state(), deps.sid).t[step];
    R.tap = (t) => {
      const r = R.grab(t);
      if (r) deps.en(some(t.name, r.n, true)); // 拿一個數一個：one banana、two bananas
    };
    R.pay = () => {
      if (!v.basket.length) return R.en(R.line), v.hop();
      if (done) done();
    };
    const ways = $(".mart-ways"),
      glow = (names) => m.querySelectorAll("[data-way]").forEach((b) => b.classList.toggle("is-next", names.includes(b.dataset.way))),
      m = R.el;
    await v.open();
    if (!f.on()) return;
    R.mark("counter");
    v.hop();
    await R.en("Hello! Welcome to my shop.");
    if (!f.on()) return;
    $(".mart-ask").hidden = false;
    let right = 0;
    const got = [];
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      let miss = 0;
      R.line = please(o.list);
      R.num(0);
      $(".mart-note").hidden = true;
      if (v.at() !== "counter") {
        R.mark("counter");
        await v.go("counter");
      }
      await v.show(true);
      if (i === 0 && first) await deps.zh("聽聽看，說說要買什麼。走過去拿，再拿回來給說說。");
      if (!f.on()) return;
      await R.en(R.line);
      if (!f.on()) return;
      ways.hidden = false;
      R.busy = false;
      R.touch();
      // 太久沒動：再說一次，再久一點告訴他在哪一區
      let told = 0;
      clearInterval(R.tick);
      R.tick = setInterval(() => {
        if (R.busy || !f.on()) return;
        const q = R.quiet();
        if (q > 14000 && told === 0) (told = 1), R.en(R.line);
        else if (q > 11000 && told === 1) {
          told = 2;
          const left = check(o.list, v.basket.map((e) => e.name)).miss;
          if (left.length) glow([THINGS[left[0][0]].area]), v.at() === THINGS[left[0][0]].area && v.hint(left[0][0]);
        }
      }, 1000);
      if (i === 0 && first) glow([o.areas[0]]);
      for (;;) {
        await new Promise((ok) => (done = ok));
        done = null;
        if (!f.on()) return;
        R.busy = true;
        glow([]);
        R.num(0);
        $(".mart-pay").hidden = true;
        ways.hidden = true;
        R.mark("counter");
        await v.go("counter");
        if (!f.on()) return;
        await v.lay();
        const names = v.table.map((e) => e.name),
          c = check(o.list, names);
        // 一個一個數給他看
        const seen = {};
        for (const e of v.table.slice()) {
          seen[e.name] = (seen[e.name] || 0) + 1;
          const all = names.filter((n) => n === e.name).length;
          v.count(e);
          await deps.en(all > 1 && !LOOSE.has(THINGS[e.name].en) ? NUM[seen[e.name]] : some(e.name, 1));
          if (!f.on()) return;
        }
        if (c.ok) break;
        miss++;
        sfx("wrong");
        v.shake();
        // 先說他拿了什麼，再說一次要什麼；第二次還不對，把圖拿出來
        await R.en(`${Cap(phrase(c.have, true))}.`);
        if (!f.on()) return;
        const keep = v.table.filter((_, k) => c.keep[k]);
        v.back(keep);
        await R.en(R.line);
        if (!f.on()) return;
        if (miss > 1) {
          const n = $(".mart-note");
          n.innerHTML = o.list.map(([id, k]) => `<span>${Array.from({ length: k }, () => K.svg(THINGS[id].pic)).join("")}</span>`).join("");
          n.hidden = false;
        }
        const left = c.miss.length ? c.miss[0][0] : null;
        if (left) glow([THINGS[left].area]);
        $(".mart-pay").hidden = !v.basket.length;
        ways.hidden = false;
        R.busy = false;
        R.touch();
      }
      if (!miss) right++;
      o.list.forEach(([id]) => got.push(THINGS[id].pic));
      marks[i].className = miss ? "is-on" : "is-ok";
      sfx("right", i + 1);
      v.hop(2);
      const bag = v.bag();
      await R.en(`${Cap(phrase(o.list, o.list.some((x) => x[1] > 1)))}. Thank you!`);
      await bag;
      if (!f.on()) return;
      await v.next(await bag);
      if (!f.on()) return;
    }
    clearInterval(R.tick);
    R.busy = true;
    await R.en("Thank you! Bye-bye!");
    if (!f.on()) return;
    root.querySelector(".tt").classList.remove("is-mart");
    X.step(step);
    X.ending(f, "hear", `hear/shop-${lv}`, { right, total: list.length }, {
      t0, again: () => tot(root, deps, lv, step), back: "tot/hear", got: [...new Set(got)].slice(0, 8),
      say: (r) => (r.stars === 3 ? "每一樣都買對了，謝謝你幫忙！" : "都買好了！下次再來幫忙。"),
    });
  }

  // ---------- 五年級：拿著購物清單走進店裡，用英語問多少錢 ----------
  // 對話照單元教的順序：說想要什麼 → 問多少錢 → 聽價錢、付錢。o：{ icon, E, say(英文, {slow}), quiet }
  async function visit(o) {
    const E = o.E || ((x) => x),
      say1 = (t, q = {}) => o.say(t, q);
    const full = el(`<div class="mart-full is-mart" role="dialog" aria-modal="true" aria-label="走進說說便利店"><button type="button" class="tt-home mart-x" aria-label="離開便利店">${X_ICON}</button><section class="mart-paper" aria-live="polite"><h2 lang="en">Shopping list</h2><ul></ul><p class="mart-how">按有圖的按鈕走過去，拖著畫面可以轉頭看</p></section><div class="mart-room"></div><section class="mart-talk" hidden><p class="mart-said" lang="en"></p><div class="mart-picks"></div></section></div>`);
    const back = document.activeElement,
      $ = (q) => full.querySelector(q);
    let open = true,
      pull = null;
    const alive = () => open && full.isConnected;
    const leave = () => {
      if (!open) return;
      open = false;
      full.remove();
      document.documentElement.classList.remove("has-mart");
      removeEventListener("keydown", esc, true);
      removeEventListener("hashchange", leave);
      if (o.quiet) o.quiet();
      if (pull) pull(null);
      if (back && back.focus) back.focus();
    };
    const esc = (e) => {
      if (e.key === "Escape") e.preventDefault(), e.stopPropagation(), leave();
      if (e.key === "Tab") {
        const f = Array.from(full.querySelectorAll("button:not([hidden]):not(:disabled)")).filter((b) => b.offsetParent);
        if (!f.length) return;
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey ? i <= 0 : i === f.length - 1) e.preventDefault(), f[e.shiftKey ? f.length - 1 : 0].focus();
      }
    };
    document.body.append(full);
    document.documentElement.classList.add("has-mart");
    addEventListener("keydown", esc, true);
    addEventListener("hashchange", leave);
    $(".mart-x").onclick = leave;
    $(".mart-x").focus();
    const R = await room($(".mart-room"), { areas: Object.keys(AREAS), deps: { icon: o.icon, E, en: say1 }, on: alive, cls: "is-words" });
    if (!R || !alive()) return;
    const { v } = R,
      ways = R.$(".mart-ways"),
      payB = R.$(".mart-pay");
    // 點到一樣東西：跳出英文和價錢
    const tag = (id, x, y) => {
      const t = el(`<span class="mart-tag" lang="en"><b>${E(THINGS[id].en)}</b>$${THINGS[id].price}</span>`);
      if (x === undefined) (x = full.clientWidth / 2), (y = full.clientHeight * 0.45);
      t.style.left = `${Math.min(full.clientWidth - 90, Math.max(90, x))}px`;
      t.style.top = `${Math.max(90, y - 30)}px`;
      full.append(t);
      setTimeout(() => t.remove(), 1500);
    };
    // 說一句，等孩子選一句（選錯可以再選，選過的變淡）
    const ask = (said, picks, hide) =>
      new Promise((ok) => {
        pull = ok;
        const box = $(".mart-talk"),
          p = $(".mart-said"),
          q = $(".mart-picks");
        box.hidden = false;
        p.classList.toggle("is-ear", Boolean(hide));
        p.innerHTML = `${hide ? "<span>聽聽看，要付多少錢？</span>" : `<span>${E(said)}</span>`}<button type="button" class="mart-ear" aria-label="再聽一次">${o.icon("speaker")}</button>`;
        p.querySelector(".mart-ear").onclick = () => R.en(said);
        let miss = 0;
        q.innerHTML = picks.map(([t, , lang], i) => `<button type="button" data-i="${i}"${lang === 0 ? "" : ' lang="en"'}>${E(t)}</button>`).join("");
        q.querySelectorAll("button").forEach((b) => (b.onclick = () => {
          const [t, good] = picks[Number(b.dataset.i)];
          if (!good) {
            miss++;
            sfx("wrong");
            b.disabled = true;
            v.shake();
            return;
          }
          sfx("right", 1);
          box.hidden = true;
          pull = null;
          ok({ text: t, miss });
        }));
        R.en(said);
      });
    const mix = (l) => l.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    const jobs = lists();
    let clean = 0;
    const used = [];
    await v.open();
    for (let i = 0; i < jobs.length && alive(); i++) {
      const { list, sum } = jobs[i];
      const paper = () => {
        const have = v.basket.map((e) => e.name);
        $(".mart-paper ul").innerHTML = list.map(([id, n]) => {
          const k = have.filter((x) => x === id).length;
          return `<li class="${k === n ? "is-ok" : k > n ? "is-over" : ""}"><b lang="en">${E(some(id, n, true))}</b><span>${k}／${n}</span></li>`;
        }).join("") + have.filter((x, j) => !list.some(([id]) => id === x) && have.indexOf(x) === j).map((id) => `<li class="is-over"><b lang="en">${E(THINGS[id].en)}</b><span>清單上沒有</span></li>`).join("");
      };
      paper();
      R.mark("counter");
      if (v.at() !== "counter") await v.go("counter");
      if (!alive()) return;
      v.hop();
      await R.en(i ? "Welcome back!" : "Hello! Welcome!");
      if (!alive()) return;
      await v.show(true);
      ways.hidden = false;
      R.busy = false;
      R.tap = (t, x, y) => {
        const r = R.grab(t);
        if (!r) return;
        if ($(".mart-how")) $(".mart-how").remove();
        tag(t.name, x, y);
        say1(some(t.name, r.n, true));
        paper();
      };
      const undo = R.undo;
      let go = null;
      R.pay = () => {
        const c = check(list, v.basket.map((e) => e.name));
        if (c.ok) return full.querySelectorAll(".mart-tag").forEach((x) => x.remove()), go && go();
        sfx("wrong");
        const p = $(".mart-paper");
        if (p.animate && !calm()) p.animate([{ transform: "none" }, { transform: "translateX(-9px)" }, { transform: "translateX(8px)" }, { transform: "none" }], { duration: 300 });
      };
      R.after = paper;
      await new Promise((ok) => {
        go = ok;
        pull = ok;
      });
      pull = null;
      if (!alive()) return;
      void undo;
      R.busy = true;
      R.num(0);
      payB.hidden = true;
      ways.hidden = true;
      R.mark("counter");
      await v.go("counter");
      if (!alive()) return;
      const what = phrase(list),
        many = list.length > 1 || list[0][1] > 1;
      const a1 = await ask("Hello! Can I help you?", mix([[`Can I have ${what}, please?`, 1], [`Can I has ${what}?`, 0], [`I am ${what}.`, 0]]));
      if (!alive() || !a1) return;
      await say1(a1.text);
      if (!alive()) return;
      const laid = v.lay();
      R.en("Sure.");
      await laid;
      if (!alive()) return;
      for (const e of v.table.slice()) await v.count(e);
      const q2 = many ? "How much are they?" : "How much is it?";
      const a2 = await ask("Here you are.", mix([[q2, 1], [many ? "How much is it?" : "How much are they?", 0], [many ? "How many are they?" : "How many is it?", 0]]));
      if (!alive() || !a2) return;
      await say1(a2.text);
      if (!alive()) return;
      const a3 = await ask(`${many ? "They're" : "It's"} ${say(sum)} dollars.`, sums(sum).map((n) => [`${n} 元`, n === sum ? 1 : 0, 0]), true);
      if (!alive() || !a3) return;
      sfx("coin");
      await say1("Here you are.");
      if (!alive()) return;
      if (!(a1.miss + a2.miss + a3.miss)) clean++;
      used.push([a1.text, a2.text, `${many ? "They're" : "It's"} ${say(sum)} dollars.`]);
      v.hop(2);
      const bag = v.bag();
      await R.en("Thank you. Goodbye!");
      const got = await bag;
      if (!alive()) return;
      await v.next(got);
    }
    if (!alive()) return;
    sfx("done");
    $(".mart-paper").hidden = true;
    const end = el(`<section class="mart-end"><div>${L.Art.mascot("cheer")}<h2 tabindex="-1">三張清單都買好了</h2><p>${clean === 3 ? "每一句都一次說對。" : `有 ${clean} 次從頭到尾都說對。`}你剛剛說的和聽到的：</p><ul>${used.map(([x, y, z]) => `<li lang="en">${E(x)}<br>${E(y)}<br>${E(z)}</li>`).join("")}</ul><p class="mart-end-go"><button type="button" class="primary" data-again>再逛一次</button><button type="button" data-out>回到單元</button></p></div></section>`);
    full.append(end);
    end.querySelector("h2").focus();
    end.querySelector("[data-out]").onclick = leave;
    end.querySelector("[data-again]").onclick = () => (leave(), visit(o));
  }

  // 不照英文路走、自己進來逛的時候：從走到第幾個星期決定買什麼
  const WEEK = [0, 3, 5, 7, 10, 15, 20, 21, 25];
  function fit(state, sid) {
    const n = L.TotsWeeks ? L.TotsWeeks.now(state, sid).n || 1 : 1;
    return Math.max(1, WEEK.filter((w, i) => i && w <= n).length);
  }
  // 入口：立體的店拍的照片；還沒下載好（或沒有網路）的時候是畫的
  const photo = () => "shop/cover.webp" + FILES();
  const tile = () => `<a class="mart-door" href="#tot/hear/store" data-go="tot/hear/store" aria-label="走進說說便利店">${FRONT(true)}<img src="${photo()}" alt=""><i aria-hidden="true">${L.Art.mascot("happy")}<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></i></a>`;
  L.ShopUI = { tot, visit, room, flat, fit, tile, photo, level: "", manual: false, kept: () => kept };
})(typeof window !== "undefined" ? window : globalThis);
