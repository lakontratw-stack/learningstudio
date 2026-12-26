(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 說說的小鎮：立體的畫面（2026-12-25）。模型和鏡頭在 tools/world3d/src/town/（打包成 js/world3d.js）。
  // js/town-ui.js 畫的 SVG 還在：它是真的按鈕（鍵盤、報讀軟體都用它），這裡只是在它後面放一張立體的畫。
  // 「今天」的頭圖和小鎮頁輪流用同一個畫布，換頁不用重做。這台裝置畫不出來、檔案載不到，就是原來的平面。
  const CAM = { H: 930, Y0: 806 }; // 和 town.js 的鏡頭一樣
  // 平面小鎮的一點（x、腳底高度 y、離地 up）→ 立體畫面上的像素
  function spot(v, x, y, up = 0) {
    const s = (y - CAM.Y0 + CAM.H) / CAM.H;
    return { x: v.w / 2 + (x - v.cx) * v.k * s, y: v.h - (900 - y) * v.k - (v.up || 0) - up * v.k * s, s };
  }
  // 一條街的資料：引擎照這個蓋。st：js/town-ui.js 的 look()；places：每一區在哪裡
  function plan(st, places, tot) {
    const x = st.extras,
      on = (id) => st.built.has(id) && !st.hold.has(id),
      WHERE = L.TownData.WHERE;
    const list = x.friends.filter((w) => L.TownPark.seats.has(w.id)),
      pals = list.length || tot ? L.TownPark.solid(x.friends, tot) : null;
    if (pals) for (const q of pals.list) if (st.soon && st.soon.has(q.id)) q.soon = 1;
    return {
      lit: Boolean(st.lit),
      plaza: { books: x.books.length, words: x.words.slice(0, 260).map((w) => ({ ripe: Boolean(w.ripe) })), days: x.days, chars: x.chars.slice(-24), kites: x.kites.length, cars: x.cars.length, flowers: x.flowers },
      friends: pals,
      places: places.map((q) => {
        if (q.id === "plaza") return { id: "plaza", x0: q.x0, width: q.width, lamps: [492, 772, 1540], trees: [[404, 596, 128], [1300, 594, 118], [40, 598, 120], [1860, 596, 130], [880, 592, 104], ...(q.width > 2000 ? [[1780, 588, 96], [3268, 594, 126], [3340, 600, 108], [3880, 590, 112], [4430, 594, 120]] : [])], items: [], share: 0.3 };
        const ids = Object.keys(q.items),
          done = ids.filter(on).length;
        return {
          id: q.id,
          g: q.g,
          x0: q.x0,
          width: q.width,
          lamps: q.lamps,
          river: q.river || 0,
          sea: q.sea || 0,
          share: done / ids.length,
          items: ids.map((id) => ({ id, x: WHERE.get(id).x, y: WHERE.get(id).y, on: on(id), sleepy: on(id) && st.sleepy.has(id), flowers: on(id) ? st.flowers(id) : 0 })),
          trees: q.trees.map((t, i) => [...t, done >= Math.ceil(((i + 1) * ids.length) / (q.trees.length + 1))]),
        };
      }),
    };
  }
  if (typeof document === "undefined") {
    L.Town3D = { spot, plan };
    return;
  }

  // ---------- 載入 ----------
  const SHADE = "js/town-ao.js"; // 每個模型哪裡比較暗，先算好的
  let T = null,
    loading = null,
    broken = false,
    lost = 0,
    rest = 0; // 沒有人用以後，過一陣子把記憶體還回去
  const still = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const can = () => !broken && Boolean(g.WebGL2RenderingContext && L.Look && L.Look.on() && L.StoryUI && L.StoryUI.load3d);
  const script = (src) =>
    new Promise((ok) => {
      if (L.TownAO) return ok(true);
      const s = document.createElement("script");
      s.src = src;
      s.onload = () => ok(true);
      s.onerror = () => (s.remove(), ok(false)); // 沒有也能畫，只是角落的暗處用現場估的
      document.head.append(s);
    });
  function make(lib) {
    const canvas = document.createElement("canvas");
    canvas.className = "tn-gl";
    canvas.setAttribute("aria-hidden", "true");
    const font = getComputedStyle(document.documentElement).getPropertyValue("--font-sans") || "sans-serif";
    T = new lib.Town(canvas, { font, calm: still(), keep: Boolean(L.Town3D.manual) });
    T.lib = lib;
    base = performance.now() / 1000 - 3;
    canvas.addEventListener("webglcontextlost", (e) => {
      // 平板把畫面收回去了：先用平面的，等一下再做一個新的
      e.preventDefault();
      const h = host;
      T = null;
      canvas.remove();
      if (++lost > 3) broken = true;
      if (h) {
        h.fade(false);
        if (!broken) setTimeout(() => host === h && h.start(), 900);
      }
    });
    return T;
  }
  function engine() {
    if (T) return Promise.resolve(T);
    if (!loading)
      loading = Promise.all([L.StoryUI.load3d(), script(SHADE)])
        .then(([lib]) => {
          if (!lib || !lib.Town || !lib.supported()) {
            broken = Boolean(lib); // 檔案沒載到的話，下次再試
            return null;
          }
          return T || make(lib);
        })
        .catch((e) => {
          broken = true;
          g.console && g.console.error(e);
          return null;
        })
        .finally(() => (loading = null));
    return loading;
  }

  // ---------- 一直畫 ----------
  let host = null, // 現在是誰在用這個畫布
    raf = 0,
    base = 0; // 畫布做好的時候開始算時間
  const pace = { q: 0, last: 0, sum: 0, n: 0, drawn: 0, slow: false };
  const QUAL = [1, 0.82, 0.66, 0.52];
  const clock = () => performance.now() / 1000 - base;
  // 畫多細：螢幕的點數有上限，畫不過來就少一點
  function dpr(w, h) {
    const f = L.Town3D.dpr;
    if (f) return f;
    const top = Math.min(g.devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / Math.max(1, w * h)));
    return Math.max(0.6, Math.round(top * QUAL[pace.q] * 100) / 100);
  }
  function measure(ts, full) {
    const d = ts - pace.last;
    pace.last = ts;
    if (d > 400 || L.Town3D.dpr) return void (pace.sum = pace.n = 0);
    pace.sum += d - (full ? 0 : 17);
    if (++pace.n < 45) return;
    const avg = pace.sum / pace.n;
    pace.sum = pace.n = 0;
    if (avg < 25) return;
    if (pace.q < QUAL.length - 1) {
      pace.q++;
      if (pace.q > 1 && T) T.shadowSize(1024);
    } else if (avg > 70) pace.slow = true; // 真的太慢：不動的時候就不畫
  }
  function loop(ts) {
    raf = 0;
    if (!host || !T || !host.on) return;
    if (!L.Town3D.manual) raf = requestAnimationFrame(loop);
    if (host.away || !host.v) return;
    const h = host,
      calm = T.o.calm || pace.slow,
      full = h.dirty || h.busy || ts < h.until || T.queue.length > 0;
    if (!full && calm) return;
    if (!full && ts - pace.drawn < 30) return; // 平常一秒三十格就好
    draw(h, ts);
    measure(ts, full);
  }
  function draw(h, ts = performance.now()) {
    const v = h.v;
    pace.drawn = ts;
    h.dirty = false;
    T.view(v.cx, v.k, v.w, v.h, dpr(v.w, v.h), v.up || 0, v.eye);
    T.ensure();
    T.work(9);
    h.busy = T.tick(T.o.calm ? 3 : clock());
    if (h.after) h.after();
    if (T.opening && !T.queue.length && !T.moving.size) T.opening = false;
  }
  const kick = () => {
    if (!raf && host && T && host.on && !L.Town3D.manual) raf = requestAnimationFrame(loop);
  };

  // ---------- 天氣和時間 ----------
  // 現在的天空：太陽多高、雲、雨……月亮照今天的月相，學過月亮才看得到真的樣子
  function air(st, now = new Date()) {
    const W = L.Weather,
      s = W ? W.sky(now) : { alt: 34, side: -0.2, cloud: 0.2, rain: 0, wind: 0.2, dir: 1 };
    return { ...s, moon: L.Town.moon(now), know: Boolean(st && (st.built.has("n4-moon") || st.extras.friends.some((w) => w.id === "sky/moon"))) };
  }

  // ---------- 一個用畫布的地方 ----------
  // box：畫布放在哪個框裡；before：放在哪個元素前面。o：{ st(), places, tot, wear, orb, after }
  function stage(box, before, o) {
    if (host) host.stop();
    clearTimeout(rest);
    let done;
    const S = {
      box,
      on: false, // 立體的畫面出來了沒有
      away: false, // 捲到看不見的地方
      v: null,
      dirty: true,
      busy: false,
      until: 0,
      ready: new Promise((ok) => (done = ok)),
      after: o.after || null,
      // 鏡頭：cx 畫面中間是街上哪裡、k 一單位幾個像素、w h 畫面大小、up 往上推多少、eye 鏡頭多高（靠近看的時候低一點）
      look(cx, k, w, h, up = 0, eye = CAM.H) {
        S.v = { cx, k, w, h, up, eye };
        S.wake(120);
      },
      wake(ms = 400) {
        S.dirty = true;
        S.until = Math.max(S.until, performance.now() + ms);
        kick();
      },
      fade(v) {
        S.on = v;
        box.classList.toggle("is-live", v);
        if (v) box.classList.add("is-solid");
        else box.classList.remove("is-solid");
      },
      // 街上的東西換成最新的樣子
      sync(first) {
        if (!T) return;
        T.now = nowOf(new Date());
        T.setPlan(plan(o.st(), o.places, o.tot));
        T.wish(o.st().wish || null);
        if (!first) T.ensure(true);
        S.wake();
      },
      held: null, // 「看一整天」正在看的那個時候；空的就是現在
      wx: null,
      weather(ms = 0) {
        if (!T) return;
        const now = S.held || new Date();
        T.now = nowOf(now);
        S.wx = S.fake ? { ...air(o.st(), now), ...S.fake } : air(o.st(), now);
        T.weather(S.wx, T.o.calm ? 0 : ms);
        if (o.sky) o.sky(S.wx, now);
        S.wake(ms + 100);
      },
      fake: null, // 在窗戶上寫字變出來的天氣（js/town-glass.js）；空的就是真的
      pretend(w, ms = 2400) {
        S.fake = w || null;
        S.weather(ms);
      },
      hold(date) {
        const back = S.held && !date;
        S.held = date || null;
        S.weather(back ? 1600 : 0);
      },
      async start() {
        const slow = setTimeout(() => !S.on && box.classList.remove("is-solid"), 1100); // 太久了：先看平面的
        const t = await engine();
        clearTimeout(slow);
        if (host !== S) return;
        if (!t || !S.v) {
          S.fade(false);
          return done(false);
        }
        try {
          const first = !T.plan;
          T.o.calm = still();
          T.orbSpan = o.orb ? o.orb.span : undefined;
          T.orbSize = o.orb ? o.orb.size : undefined;
          T.onThunder = o.thunder || null;
          T.opening = first && !T.o.calm;
          T.veil(null);
          S.sync(true);
          S.weather();
          const B = T.guide();
          B.wear(o.wear || []);
          before ? before.before(T.canvas) : box.append(T.canvas);
          T.view(S.v.cx, S.v.k, S.v.w, S.v.h, dpr(S.v.w, S.v.h), S.v.up || 0, S.v.eye);
          if (o.enter) o.enter(T, B);
          T.ensure(!T.opening);
          for (const c of T.clouds) c.k = c.want;
          draw(S);
        } catch (e) {
          broken = true;
          g.console && g.console.error(e);
          S.fade(false);
          return done(false);
        }
        S.fade(true);
        done(true);
        S.wake(1500);
      },
      stop() {
        if (host !== S) return;
        host = null;
        cancelAnimationFrame(raf);
        raf = 0;
        seen.disconnect();
        clearInterval(tick);
        off();
        S.on = false;
        if (T) {
          T.canvas.remove();
          T.pickOn(null);
          T.veil(null);
          T.leave(); // 敲到一半離開：石膏、木槌、光都收掉
          T.onThunder = null;
        }
        done(false);
        rest = setTimeout(() => {
          if (host || !T) return;
          const t = T;
          T = null;
          t.dispose();
        }, 150e3);
      },
      get T() {
        return S.on ? T : null;
      },
    };
    host = S;
    const seen = new IntersectionObserver((l) => {
      S.away = !l[l.length - 1].isIntersecting;
      if (!S.away) S.wake();
    });
    seen.observe(box);
    // 太陽一直在走：半分鐘看一次；天氣查到新的，慢慢變過去
    const tick = setInterval(() => !document.hidden && S.on && !S.away && !S.held && S.weather(6000), 30e3);
    const off = L.Weather ? L.Weather.on(() => S.on && !S.held && S.weather(2600)) : () => {};
    box.classList.add("is-solid");
    if (T) box.classList.add("is-warm"); // 已經有了：不用等
    return S;
  }
  const nowOf = (d) => ({ h: d.getHours(), m: d.getMinutes(), day: d.getDay(), moon: L.Town.moon(d) });
  const wear = () => (L.Art && L.Art.wearing ? Object.values(L.Art.wearing() || {}) : []);

  // ---------- 一張小照片：同一批模型拍出來的（「今天」的計畫、課程的入口） ----------
  // 回傳 Promise：圖的網址；做不出來是空的
  const shots = new Map();
  async function photo(key, list, o) {
    if (!can()) return "";
    if (shots.has(key)) return shots.get(key);
    const job = engine().then(
      (t) =>
        t &&
        new Promise((ok) => {
          const c = t.photo(list, o);
          c.toBlob((b) => ok(b ? URL.createObjectURL(b) : ""), "image/png");
        }),
    );
    shots.set(key, job.catch(() => ""));
    if (shots.size > 60) {
      const [k, v] = shots.entries().next().value;
      shots.delete(k);
      v.then((u) => u && URL.revokeObjectURL(u));
    }
    return shots.get(key);
  }

  L.Town3D = {
    FILES: [SHADE],
    manual: false, // 測試用：一格一格自己畫
    dpr: 0, // 測試用：固定畫多細
    spot,
    plan,
    air,
    can,
    stage,
    wear,
    photo,
    engine,
    draw: () => host && T && draw(host),
    get T() {
      return T;
    },
    get host() {
      return host;
    },
    get pace() {
      return { ...pace };
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
