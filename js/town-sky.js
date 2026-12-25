(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 從天空看說說的小鎮（2026-12-23）：把那條長長的街捲起來，變成一顆轉得動的星球。
  // 立體的畫面在 tools/world3d/src/planet.js（打包成 js/world3d.js）；這裡決定每一樣東西站在哪裡，和按了會怎麼樣。
  // 學會的有顏色，還沒學的是鉛筆線；白天晚上照現在的時間，晚上的月亮照今天的月相。
  const TAU = Math.PI * 2,
    RAD = Math.PI / 180,
    R = 3; // 和 planet.js 的一樣
  const ROAD = 65 * RAD,
    RAIL = 71.5 * RAD,
    SEA = 77 * RAD;
  // 五排房子：腳底離邊緣幾度
  const ROW = [3, 18, 32, 45, 57].map((q) => q * RAD);
  const GAP = -0.03; // 東西和東西之間（負的：可以稍微疊到一點）
  // 照先後一樣一樣排進現在最短的那一排，回傳每一排要多寬（弧度）、哪一排有哪些。list：[{ s: { w, left } }…]，k：一單位的圖有多大
  function fill(list, k) {
    const end = ROW.map(() => 0),
      rows = ROW.map(() => []);
    for (const q of list) {
      const w = q.s.w * k + GAP;
      let j = 0;
      ROW.forEach((f, i) => {
        if (end[i] + w / (R * Math.cos(f)) < end[j] + w / (R * Math.cos(ROW[j])) - 1e-6) j = i;
      });
      end[j] += w / (R * Math.cos(ROW[j]));
      rows[j].push(q);
    }
    return { end, rows };
  }
  // 一段路要多寬，和把東西放好的函式（放完每一樣都有 t：繞到哪裡、f：離邊緣幾度、k：多大）
  const lay = (list) => ({
    width: (k) => Math.max(...fill(list, k).end),
    put(t0, t1, k) {
      const { end, rows } = fill(list, k);
      rows.forEach((v, j) => {
        const rad = R * Math.cos(ROW[j]),
          free = (t1 - t0 - end[j]) / Math.max(1, v.length);
        let t = t0;
        for (const q of v) {
          const w = (q.s.w * k + GAP) / rad + free;
          q.t = t + w / 2 - ((q.s.left + q.s.w / 2) * k) / rad;
          q.f = ROW[j];
          q.k = k;
          t += w;
        }
      });
    },
  });
  if (typeof document === "undefined") {
    L.TownSky = { lay, ROW, R };
    return;
  }
  const A = L.TownArt,
    D = L.TownData,
    W = L.Town;
  const { C, PAPER, p, r, c, pic, range } = A;
  const LAND = {
    plaza: ["#d3e8b2", "#a3c97f", "grass"],
    friends: ["#f6d7c0", "#e2ac8a", "sand"],
    g1: ["#bfe0a4", "#8cbf72", "grass"],
    g2: ["#a9dcc0", "#74ba96", "grass"],
    g3: ["#ece29a", "#c9b75c", "field"],
    g4: ["#f3cfae", "#d79f72", "sand"],
    g5: ["#f4e3b6", "#d8bd7c", "sand"],
    g6: ["#dccbe0", "#b59bbd", "brick"],
  };
  const NUM = "一二三四五六";
  const n1 = (v) => Math.round(v * 10) / 10;
  const rnd = (a) => {
    const x = Math.sin(a * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const PLANE = [-190, -160, 380, 190];
  const CLOUD = "M0 60a30 30 0 0 1 6 -59a44 44 0 0 1 82 -14a34 34 0 0 1 52 28a24 24 0 0 1 -4 45Z";

  // ---------- 每一樣東西站在哪裡 ----------
  // 先量每一張圖真正多寬，再一排一排排好：每一區的寬度照裡面的東西決定，所以整顆星球疏密都一樣
  async function plan(deps, lib, now = new Date()) {
    const T = L.TownUI.parts(deps),
      st = T.look(now),
      x = st.extras,
      phase = W.sky(now),
      night = phase === "night",
      o = { now, moon: W.moon(now), built: (id) => st.built.has(id) };
    // 選了立體：用街上那些黏土模型拍的照片（js/town-3d.js）；沒有模型的、拍不出來的照舊用畫的
    const T3 = L.Town3D && L.Town3D.can() ? await L.Town3D.engine() : null;
    if (T3) {
      T3.now = { h: now.getHours(), m: now.getMinutes(), day: now.getDay(), moon: W.moon(now) };
      T3.setPlan(L.Town3D.plan(st, D.PLACES.map((q) => ({ ...q, x0: 0, width: q.w })), false));
      T3.stale.add("plaza"); // 下次回到街上再照街上的排法重做
      T3.sig = null;
    }
    const clay = (id, on, extra) => {
      if (!T3) return undefined;
      return (vb, px) => {
        try {
          return T3.portrait(id, { vb, px, on, ...extra }); // 都用白天拍：晚上星球自己會暗下來
        } catch (_) {
          return null;
        }
      };
    };
    const art = async (id, src, px = 240) => {
      const key = src.clay ? "3d:" + id : id;
      return { key, src, px, s: await lib.sticker(key, src, px) };
    };
    const units = async (list) =>
      Promise.all(
        list.map(async (id) => {
          const on = st.built.has(id),
            w = D.WHERE.get(id),
            tn = A.ART[id](o),
            q = await art(`u:${id}:${on ? 1 : 0}`, { ...(on ? { tn } : { tn, pencil: 1 }), clay: clay(id, on) });
          return { ...q, id, on, x: w.x, y: w.y, glow: on && /class="ni"/.test(tn) };
        }),
      );
    const things = [],
      places = [],
      water = { on: st.built.has("s5-sea") || st.built.has("c4-complex") };
    // 一到六年級
    const parts = [];
    for (const pl of D.PLACES) {
      if (!pl.g) continue;
      const all = await units(Object.keys(pl.items));
      const sky = all.filter((q) => q.y < 506),
        ground = all.filter((q) => q.y >= 506).sort((a, b) => a.x - b.x);
      const wet = ground.find((q) => q.id === "c4-complex" || q.id === "s5-sea");
      const land = ground.filter((q) => q !== wet);
      const seg = [];
      if (wet) seg.push({ list: land.filter((q) => q.x < wet.x) }, { wet, width: (k) => k * (wet.id === "s5-sea" ? 118 : 74) }, { list: land.filter((q) => q.x >= wet.x) });
      else seg.push({ list: land });
      const run = seg.filter((q) => q.wet || q.list.length).map((q) => (q.wet ? q : { ...q, ...lay(q.list) }));
      parts.push({ pl, all, sky, run, width: (k) => run.reduce((n, q) => n + q.width(k), 0) + 0.05 });
    }

    // 廣場
    const plaza = [];
    const HOME = {
      tree: { u: 0.2, f: 2, z: 0.8, vb: [-260, -620, 520, 660] },
      flags: { u: 0.56, f: -6, z: 0.86, vb: [-300, -460, 600, 480] },
      house: { u: 0.56, f: 23, z: 1.05, vb: [-230, -380, 460, 420] },
      tower: { u: 0.86, f: 6, z: 0.95, vb: [-330, -420, 660, 440] },
      kites: { u: 0.8, f: -14, z: 0.72, vb: [-330, -640, 660, 680] },
      train: { u: 0.2, f: 56, z: 0.7, vb: [-150, -240, 300, 260] },
    };
    for (const q of T.plazaThings(x)) {
      const h = HOME[q.key];
      if (!h) continue;
      const tn = q.art();
      plaza.push({ ...(await art(`x:${q.key}`, { ...(q.on ? { tn, vb: h.vb } : { tn, vb: h.vb, pencil: 1 }), clay: clay("x-" + q.key, q.on) }, 380)), id: "x-" + q.key, on: q.on, u: h.u, f: h.f * RAD, z: h.z, glow: q.on && /class="ni"/.test(tn) });
    }
    const plazaWidth = (k) => 0.2 + k * 130;

    // 大圖版聽得懂的字：一群朋友，住在廣場旁邊
    const friends = x.friends.filter((w) => !L.TownPark.SKY.has(w.id));
    const pals = await Promise.all(friends.map(async (w, i) => ({ ...(await art(`f:${w.id}`, { tn: pic(w.pic, 0, 0, 150), clay: clay("f:" + w.id, true, { size: 150 }) }, 170)), id: "f-" + w.id, w, on: true, x: i, y: 0 })));
    // 大圖版：朋友大一點、還沒學的街區小一點
    const F = deps.tot ? 1.75 : 0.75,
      U = deps.tot ? 0.72 : 1;
    const mates = lay(pals);
    const palWidth = (k) => (pals.length ? Math.max(0.3, mates.width(k * F) + 0.08) : 0);

    // 一整圈分好
    // 東西盡量大：找出剛好排滿一圈的大小
    const all360 = (k) => plazaWidth(k) + palWidth(k) + parts.reduce((n, q) => n + q.width(k * U), 0);
    let K = 0.0056;
    for (let lo = 0.0012, hi = K, i = 0; i < 24; i++) {
      K = (lo + hi) / 2;
      if (all360(K) > TAU) hi = K;
      else lo = K;
    }
    const z = TAU / all360(K);
    let t = (-plazaWidth(K) * z) / 2; // 廣場的正中間在最上面
    const room = (id, width, mark, list) => {
      const [color, deep, kind] = LAND[id];
      const q = { id, t0: t, t1: t + width * z, mark, color, deep, kind, items: list };
      q.t = (q.t0 + q.t1) / 2;
      places.push(q);
      return q;
    };
    const add = (q, extra = {}) => things.push({ id: q.id, key: q.key, src: q.src, px: q.px, k: q.k, t: q.t, f: q.f, glow: q.glow, tap: true, on: q.on, w: q.w, ...extra });
    {
      const q = room("plaza", plazaWidth(K), "", []);
      q.all = q.any = true;
      for (const v of plaza) {
        v.t = q.t0 + (q.t1 - q.t0) * v.u;
        v.k = K * v.z;
        add(v);
      }
      // 每日新字開的花
      const n = Math.min(16, x.flowers);
      for (let i = 0; i < n; i++) {
        const hue = T.HUES[i % T.HUES.length];
        things.push({ key: `${T3 ? "3d:" : ""}fl:${hue}`, src: { tn: pic(`#flower-${hue}`, 0, 0, 90), clay: clay(`fl:${i % T.HUES.length}`, true) }, px: 100, k: K * 0.8, t: q.t0 + (q.t1 - q.t0) * (0.42 + 0.54 * rnd(i + 2)), f: (31 + (i % 4) * 7 + rnd(i) * 4) * RAD });
      }
      t = q.t1;
    }
    if (pals.length) {
      const q = room("friends", palWidth(K), "", []);
      q.all = q.any = true;
      mates.put(q.t0 + 0.04 * z, q.t1 - 0.04 * z, K * F);
      pals.forEach((v) => add(v));
      t = q.t1;
    }
    for (const part of parts) {
      const { pl, all, sky, run } = part;
      const K1 = K * U;
      const q = room(pl.id, part.width(K1), NUM[pl.g - 1], []);
      let u = q.t0 + 0.025 * z;
      for (const s of run) {
        const end = u + s.width(K1) * z;
        if (s.wet) {
          const v = s.wet;
          v.t = (u + end) / 2;
          v.f = (v.id === "s5-sea" ? 30 : 40) * RAD;
          v.k = K1 * (v.id === "s5-sea" ? 1.25 : 1.05);
          if (v.id === "s5-sea") water.sea = { t0: u, t1: end, on: v.on };
          else water.river = { t: v.t, on: v.on };
        } else s.put(u, end, K1);
        u = end;
      }
      for (const v of sky) {
        const rainbow = v.id === "e1-color";
        v.t = rainbow ? q.t0 + (q.t1 - q.t0) * 0.5 : q.t0 + (q.t1 - q.t0) * 0.52;
        v.f = (rainbow ? -13 : 10) * RAD;
        v.k = K1 * (rainbow ? 1.25 : 0.95);
      }
      for (const v of all) {
        const hot = v.id === "n6-heat",
          boat = v.id === "s5-sea";
        add(v, hot ? { lift: 1.15, bob: 0.06 } : boat ? { bob: 0.02 } : {});
      }
      q.items = all.filter((v) => v.y >= 506).map((v) => ({ id: v.id, t: v.t, f: v.f, built: v.on, r: 150 }));
      const done = all.filter((v) => v.on).length;
      q.sum = [done, all.length];
      q.all = done === all.length;
      q.any = done > 0;
      // 樹：蓋得越多，後面的樹長得越多
      const trees = 5;
      for (let i = 0; i < trees; i++) {
        const on = done >= Math.ceil(((i + 1) * all.length) / (trees + 1)),
          name = i % 3 === 1 ? "evergreen-tree" : "deciduous-tree",
          tn = pic(name, 0, 0, 150);
        things.push({ key: `${T3 ? "3d:" : ""}tr:${name}:${on ? 1 : 0}`, src: { ...(on ? { tn } : { tn, pencil: 1 }), clay: clay(i % 3 === 1 ? "pine0" : "round0", on) }, px: 150, k: K1 * (1.05 + rnd(i + pl.g * 7) * 0.25), t: q.t0 + ((q.t1 - q.t0) * (i + 0.5 + (rnd(i + pl.g * 13) - 0.5) * 0.4)) / trees, f: (-9 - rnd(i + pl.g) * 5) * RAD });
      }
      t = q.t1;
    }
    // 路邊的燈：學過「讓燈泡亮起來」以後，晚上會亮
    const lamp = r(-5, -176, 10, 176, "#4a5a5a", 3) + p("M-24 -170H24L15 -212H-15Z", st.lit ? C.cream : PAPER) + p("M-28 -170H28M0 -212v-12", "", 'stroke-width="7"') + (st.lit ? A.glow(0, -186, 120) : "");
    const lamps = st.lit ? 8 : 0;
    for (let i = 0; i < lamps; i++) things.push({ key: `${T3 ? "3d:" : ""}lamp:${st.lit ? 1 : 0}`, src: { ...(st.lit ? { tn: lamp } : { tn: lamp, pencil: 1 }), clay: clay("lamp", st.lit) }, px: 150, k: 0.0019, t: ((i + 0.5) / lamps) * TAU, f: ROAD - 4.4 * RAD, glow: st.lit });
    // 每一區上面的牌子：幾年級，外面那一圈是蓋了多少
    const marks = places
      .filter((q) => q.mark)
      .map((q) => {
        const n = q.sum[0],
          m = q.sum[1],
          a = (Math.min(0.9999, n / m) || 0) * TAU,
          arc = n ? `<path d="M0 -58A58 58 0 ${a > Math.PI ? 1 : 0} 1 ${n1(Math.sin(a) * 58)} ${n1(-Math.cos(a) * 58)}" fill="none" stroke="${n === m ? "#e9b93a" : "#3f9d6b"}" stroke-width="15"/>` : "";
        return { id: q.id, t: q.t, f: 0, key: `mark:${q.id}:${n}`, src: { tn: c(0, 0, 70, PAPER) + `<circle r="58" fill="none" stroke="#e6dfca" stroke-width="15"/>` + arc + c(0, 0, 49, n ? q.color : PAPER) + `<text y="21" font-size="58" fill="#10302c">${q.mark}</text>`, vb: [-90, -90, 180, 180] } };
      });

    // 太陽或月亮（月亮學過以後，才看得到今天真正的樣子）
    const real = st.built.has("n4-moon") || x.friends.some((w) => w.id === "sky/moon");
    const orb = night
      ? c(0, 0, 42, real ? "#33566d" : PAPER) + (real ? p(A.moonShape(0, 0, 42, W.moon(now)), "#fdf0c0") : "")
      : range(12).map((i) => `<path d="M0 -40v-12" transform="rotate(${i * 30})"/>`).join("") + c(0, 0, 32, C.sun);
    const cars = x.cars.length;
    return {
      K,
      st,
      phase,
      night,
      places,
      things,
      water,
      road: ROAD,
      rail: RAIL,
      marks,
      sea: SEA,
      tiles: x.days ? { t: things.find((q) => q.id === "x-house").t, f: 26 * RAD, n: Math.min(120, x.days) } : null,
      cars,
      engine: { key: T3 ? "3d:engine" : "engine", src: { clay: clay("loco", true), tn: pic("locomotive", 0, 0, 150, 'transform="scale(-1 1)"'), vb: [-100, -170, 200, 190] } },
      car: (i) => ({ key: `${T3 ? "3d:" : ""}car:${i % 8}`, src: { clay: clay(`car:${i % 8}`, true), tn: r(-67, -92, 134, 74, T.BOOKS[i % 8], 12) + r(-53, -78, 106, 32, PAPER, 6) + c(-36, -14, 15, C.dark) + c(36, -14, 15, C.dark), vb: [-90, -110, 180, 130] } }),
      buddy: T3 ? { key: "3d:buddy:" + L.Town3D.wear(), src: { vb: [-86, -152, 200, 164], clay: clay("buddy", true, { wear: L.Town3D.wear(), night }) } } : L.StoryArt.get("說說:hello"),
      // 紙飛機：後面的翅膀在說說後面，前面的在說說前面
      wing: { key: "plane-back", src: { tn: p("M168 -58L-128 -132L-76 -66Z", PAPER), vb: PLANE } },
      plane: { key: "plane", src: { tn: p("M168 -58L-76 -66L-58 6Z", "#dfd8c4") + p("M168 -58L-168 -26L-66 -60Z", PAPER) + p("M168 -58L-66 -60", "", 'stroke-width="4"'), vb: PLANE } },
      orb: { key: `${T3 ? "3d:" : ""}orb:${phase}${T3 && night ? W.moon(now).toFixed(2) : ""}`, src: { clay: night ? (real ? (vb, px) => T3 && T3.portrait("moon", { vb, px, moon: W.moon(now) }) : undefined) : clay("w:sun", true) && ((vb, px) => T3.portrait("w:sun", { vb: [-62, -112, 124, 124], px })), tn: orb, vb: [-62, -62, 124, 124], pencil: night && !real ? 1 : 0 } },
      cloud: { clay: T3 ? (vb, px) => T3.portrait("cloud:1", { vb: [-150, -120, 300, 150], px, night }) : undefined, tn: `<path d="${CLOUD}" fill="${night ? "#9fb9cc" : "#fffefa"}"/>`, vb: [-40, -50, 230, 130] },
    };
  }

  // ---------- 雲：起飛和降落的時候，畫面從雲裡穿過去 ----------
  // 一片雲：[左右 %, 上下 %, 多寬 vmax, 從哪一邊進來]
  const PUFF = [[-14, -16, 62, -1], [56, -20, 66, 1], [-22, 22, 70, -1], [50, 18, 72, 1], [16, -6, 58, -1], [-16, 58, 68, -1], [48, 56, 70, 1], [20, 44, 60, 1]];
  const wipeHTML = (shut) => `<div class="sk-wipe${shut ? " is-shut" : ""}" aria-hidden="true"><i></i>${PUFF.map(([x, y, w, s], i) => `<svg viewBox="-34 -48 214 112" style="left:${x}%;top:${y}%;width:${w}vmax;--s:${s};--i:${i % 4}"><path d="${CLOUD}"/></svg>`).join("")}</div>`;
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const still = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const WIPE = 760;
  async function shutClouds(box) {
    let w = box.querySelector(".sk-wipe");
    if (!w) {
      box.insertAdjacentHTML("beforeend", wipeHTML(false));
      w = box.querySelector(".sk-wipe");
      void w.offsetWidth;
    }
    w.classList.add("is-shut");
    await wait(still() ? 160 : WIPE);
  }
  async function openClouds(box) {
    const w = box.querySelector(".sk-wipe");
    if (!w) return;
    void w.offsetWidth;
    w.classList.remove("is-shut");
    await wait(still() ? 160 : WIPE);
    w.remove();
  }

  // ---------- 整頁 ----------
  let d = null,
    token = 0,
    live = null,
    came = ""; // 剛從天空下來、還沒到街上（給街上那一頁看的）
  const sfx = (n, k) => L.Sfx && L.Sfx.play(n, k);
  const can = () => Boolean(g.WebGL2RenderingContext && L.StoryUI && L.StoryUI.load3d) && !can.no;
  const ICON = {
    fly: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 3 2.5 10.6l6.3 2.7M21.5 3l-4.2 16.4-8.5-6.1M21.5 3 8.8 13.3v6.6l3.5-4"/></svg>',
    land: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8v10.4M7.6 9l4.4 4.4L16.400 9M3 20.6h18M6 20.6v-3.400h3.200v3.400M14.800 20.6v-5h3.400v5"/></svg>',
    globe: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.600"/><path d="M3.600 12h16.800M12 3.400c-5.200 5-5.200 12.200 0 17.200M12 3.400c5.200 5 5.200 12.200 0 17.200"/></svg>',
  };
  const flyButton = () => (can() ? `<button type="button" class="sk-btn" data-sky>${ICON.fly}<span>從天空看</span></button>` : "");
  function leave() {
    token++;
    if (!live) return;
    const v = live;
    live = null;
    v.off.forEach((f) => f());
    if (v.planet) v.planet.dispose();
  }
  const weak = () => (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 3);

  async function page(root, deps, from) {
    leave();
    d = deps;
    const n = token,
      on = () => n === token,
      now = new Date(),
      phase = W.sky(now),
      calm = still(),
      pr = W.progress(d.state(), d.sid),
      sum = pr.reduce((a, q) => a + q.done, 0),
      all = pr.reduce((a, q) => a + q.n, 0);
    d.quiet();
    root.innerHTML =
      `<section class="tn sk sky-${phase}${phase === "night" ? " is-night" : ""}" aria-label="從天空看${d.E(d.name)}的小鎮">` +
      `<canvas class="sk-gl" tabindex="0" role="application" aria-label="小鎮的星球，蓋好 ${sum} 樣，一共 ${all} 樣。左右鍵：一樣一樣看；上下鍵：拉近、拉遠"></canvas>` +
      `<header class="tn-head">${d.tot ? `<a class="tt-home" href="#home" aria-label="回到大圖首頁">${d.icon("back")}</a>` : ""}<div><h1 tabindex="-1">${d.E(d.name)}的星球</h1><p class="tn-count">${d.tot ? "" : sum ? `蓋好 ${sum} 樣${all > sum ? `<span>，還有 ${all - sum} 樣還沒上色</span>` : ""}` : ""}</p></div><button type="button" class="sk-btn" data-land>${ICON.land}<span>走進小鎮</span></button><button type="button" class="sk-btn" data-far hidden>${ICON.globe}<span>看整顆</span></button></header>` +
      `<p class="sk-say zy-on" aria-live="polite" hidden></p>` +
      `<button type="button" class="tn-go is-left" aria-label="往左轉">${d.icon("back")}</button><button type="button" class="tn-go is-right" aria-label="往右轉">${d.icon("arrow")}</button>` +
      `<nav class="tn-map" aria-label="轉到哪一區">${D.PLACES.map((q) => `<button type="button" data-to="${q.id}"><b>${q.g ? NUM[q.g - 1] : d.icon("home")}</b><small>${q.g ? `<i style="--p:${Math.round((pr[q.g - 1].done / pr[q.g - 1].n) * 100)}%"></i>` : "廣場"}</small></button>`).join("")}</nav>` +
      `<div class="tn-panel" role="dialog" aria-live="polite" hidden></div>${wipeHTML(true)}</section>`;
    const $ = (q) => root.querySelector(q),
      box = $(".sk"),
      canvas = $(".sk-gl"),
      panel = $(".tn-panel"),
      bubble = $(".sk-say"),
      farBtn = $("[data-far]"),
      map = Array.from(root.querySelectorAll(".tn-map button"));
    const v = (live = { off: [], planet: null, box, now });
    let focus = null, // 正在看的那一樣
      P = null, // 星球
      data = null,
      lastHere = "",
      busyFar = null;
    const listen = (x, k, f, o) => (x.addEventListener(k, f, o), v.off.push(() => x.removeEventListener(k, f, o)));
    const walk = async (to) => {
      if (v.gone) return;
      v.gone = true;
      sfx("page");
      d.quiet();
      shut();
      if (v.planet && !calm) {
        // 降落：先往那裡拉近，再穿過雲
        v.planet.aim(null);
        v.planet.zoom.to = 1;
        v.planet.idle = -1e9;
        await wait(260);
      }
      await shutClouds(box);
      if (!on()) return;
      came = to;
      d.go(to ? `town/${to}` : "town");
    };
    let here = "plaza";
    $("[data-land]").onclick = () => walk(focus && focus.id && D.WHERE.has(focus.id) ? focus.id : here);

    // ---------- 說說說的話 ----------
    let hush = 0;
    function say(text, read = true) {
      bubble.textContent = text;
      bubble.hidden = false;
      bubble.classList.remove("is-in");
      void bubble.offsetWidth;
      bubble.classList.add("is-in");
      clearTimeout(hush);
      hush = setTimeout(() => (bubble.hidden = true), 5200 + text.length * 130);
      if (read) d.zh(text);
    }
    v.off.push(() => clearTimeout(hush));

    // ---------- 載入、排好、起飛 ----------
    const [lib] = await Promise.all([L.StoryUI.load3d(), wait(calm ? 0 : 420)]);
    if (!on()) return;
    const flat = (why) => {
      can.no = true;
      d.notice(why);
      came = "plaza";
      d.go("town");
    };
    if (!lib || !lib.Planet || !lib.supported()) return flat("這臺裝置畫不出立體的星球，先在街上逛逛。");
    try {
      data = await plan(d, lib, now);
      if (!on()) return;
      const start = data.places.find((q) => q.id === from) || data.places.find((q) => q.items.some((x) => x.id === from)) || data.places[0];
      P = v.planet = new lib.Planet(canvas, {
        sky: phase,
        calm,
        quality: weak() ? "low" : "high",
        from: start.t,
        onFrame: frame,
        onPop: () => {
          // 一樣一樣長出來：聲音不要疊在一起
          const t = performance.now();
          if (t - (v.pop || 0) > 95 && (v.pops = (v.pops || 0) + 1) < 14) {
            v.pop = t;
            sfx("pop", v.pops);
          }
        },
      });
      here = start.id === "friends" ? "plaza" : start.id;
      await P.build(data);
    } catch (e) {
      if (!on()) return;
      console.error(e);
      return flat("星球畫到一半卡住了，先在街上逛逛。");
    }
    if (!on()) return;
    const top = () => root.querySelector(".tn-head").getBoundingClientRect().bottom - canvas.getBoundingClientRect().top;
    const size = () => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      P.size(w, h, top());
      // 橫的畫面：說的話不要蓋到星球
      bubble.style.maxWidth = w > h ? `${Math.round(Math.max(170, Math.min(300, w / 2 - h * 0.43 - 20)))}px` : "";
      room();
    };
    size();
    P.post(calm);
    const seen = new ResizeObserver(size);
    seen.observe(canvas);
    v.off.push(() => seen.disconnect());
    listen(canvas, "webglcontextlost", (e) => (e.preventDefault(), flat("這臺裝置的立體畫面停住了，先在街上逛逛。")));
    if (!L.TownSky.manual) P.start();
    openClouds(box);
    await wait(calm ? 0 : 240);
    if (!on()) return;
    P.launch();
    setTimeout(() => {
      if (!on() || focus) return;
      say(d.tot ? "這是我們的小鎮！用手指轉轉看。" : sum === all ? "整顆星球都有顏色了！這些都是你教會我的。" : sum ? "這是整個小鎮！有顏色的地方，都是你教會我的。轉轉看！" : "這是整個小鎮，現在都還沒上色。你教我一課，就多一塊顏色。");
    }, calm ? 0 : 1500);

    // ---------- 每一格：框框跟著說說、現在轉到哪一區 ----------
    function frame(p) {
      if (!v.top) v.top = top();
      const b = p.buddyAt();
      if (b && !bubble.hidden) {
        const w = canvas.clientWidth,
          h = canvas.clientHeight,
          x = (b[0] * 0.5 + 0.5) * w,
          y = (0.5 - b[1] * 0.5) * h,
          tall = w < h,
          wing = (tall ? 0.085 : 0.075) * Math.min(w, h * 1.4), // 紙飛機的一半
          bw = bubble.offsetWidth,
          bh = bubble.offsetHeight;
        // 直的畫面放在紙飛機右邊，橫的放在下面
        const [bx, by] = tall ? [Math.min(w - bw - 12, x + wing + 10), Math.max(v.top + 10, y + 34 - bh / 2)] : [Math.max(14, Math.min(w / 2 - h * 0.43 - bw - 8, x - bw / 2)), Math.min(h - bh - 12, y + wing * 1.7)];
        bubble.style.transform = `translate(${n1(bx)}px,${n1(by)}px)`;
      }
      const t = ((p.spin.x % TAU) + TAU) % TAU,
        q = data.places.find((x) => (t >= x.t0 && t < x.t1) || (t - TAU >= x.t0 && t - TAU < x.t1)) || data.places[0],
        id = q.id === "friends" ? "plaza" : q.id;
      if (id !== lastHere) {
        lastHere = here = id;
        map.forEach((x) => x.setAttribute("aria-current", String(x.dataset.to === id)));
      }
      const z = p.zoom.to > 0.3 && !p.held;
      if (z !== busyFar) {
        busyFar = z;
        farBtn.hidden = !z;
      }
    }
    // 說明的框開著：東西讓到看得見的那一邊
    function room() {
      if (panel.hidden) return P.room(null);
      const c = canvas.getBoundingClientRect(),
        q = panel.getBoundingClientRect(),
        y = Math.min(top(), c.height * 0.2);
      if (q.left - c.left > c.width * 0.36) P.room({ x: 0, y, w: q.left - c.left, h: c.height - y });
      else P.room({ x: 0, y: top(), w: c.width, h: Math.max(120, q.top - c.top - top()) });
    }

    // ---------- 看一樣東西 ----------
    function shut(keep) {
      if (!panel.hidden) {
        panel.hidden = true;
        box.classList.remove("has-panel");
      }
      if (focus && P) {
        focus = null;
        P.back(!keep);
        P.room(null);
      }
      d.quiet();
    }
    const speak = (text) => (/^[\x00-\x7F’“”…]+$/.test(text) ? d.en(text) : d.zh(text));
    function open(html) {
      bubble.hidden = true;
      panel.innerHTML = `<button type="button" class="tn-x" aria-label="關起來">${d.icon("x")}</button><div class="tn-say zy-on zy-btn">${html}</div>`;
      panel.hidden = false;
      box.classList.add("has-panel");
      panel.classList.remove("is-in");
      void panel.offsetWidth;
      panel.classList.add("is-in");
      panel.querySelector(".tn-x").onclick = () => (sfx("tap"), shut());
      panel.querySelectorAll("[data-href]").forEach((b) => (b.onclick = () => (sfx("pop"), d.go(b.dataset.href))));
      panel.querySelectorAll("[data-walk]").forEach((b) => (b.onclick = () => walk(b.dataset.walk)));
      room();
      requestAnimationFrame(() => !panel.hidden && on() && room()); // 標上注音以後會高一點
    }
    function look(it) {
      focus = it;
      bubble.hidden = true;
      P.face(it.id);
      if (it.id.startsWith("f-")) return friend(it);
      if (it.id.startsWith("x-")) return thing(it);
      const id = it.id,
        u = L.Units.get(id),
        w = D.WHERE.get(id);
      if (it.on) {
        sfx(w.sound || "pop");
        const line = typeof w.line === "function" ? w.line({ now }) : w.line;
        speak(line);
        if (d.tot) return;
        const zz = data.st.sleepy.has(id);
        open(`<h2>${d.E(w.name)}</h2><p class="tn-line"${L.Units.isEnglish(line) ? ' lang="en"' : ""}>${L.Units.zyText(line, u, d.E)}</p>${zz ? `<p class="tn-kick sk-zz">它想睡覺了，走過去答對一題就會醒。</p>` : ""}<div class="tn-acts"><button type="button" class="tn-b is-main" data-walk="${id}">走過去看</button></div>`);
      } else {
        sfx("tap");
        if (d.tot) return void d.zh("這裡還沒有顏色。等你長大一點，學會了再來教我。");
        open(`<p class="tn-kick">${L.Units.GRADE[u.g]}${L.Units.SUBJECTS[u.s].name}，還沒蓋</p><h2>${d.E(u.q)}</h2><p class="tn-line">這裡還沒上色。你學會了、教會我，它就有顏色了。</p><div class="tn-acts"><button type="button" class="tn-b is-main" data-href="unit/${id}">去學「${d.E(u.t)}」</button></div>`);
        d.zh(`${u.q}這裡還沒上色。你學會了、教會我，它就有顏色了。`);
      }
    }
    function thing(it) {
      const key = it.id.slice(2),
        [text, link] = L.TownUI.parts(d).SAY[key](data.st.extras);
      sfx({ house: "wood", tower: "flip", tree: "pop", flags: "flip", kites: "flip", train: "train" }[key] || "tap");
      d.zh(text);
      if (!d.tot) open(`<p class="tn-line is-big">${d.E(text)}</p>${link ? `<div class="tn-acts"><button type="button" class="tn-b is-soft" data-href="${link[1]}">${link[0]}</button></div>` : ""}`);
    }
    async function friend(it) {
      sfx("pop");
      if (!d.tot) open(`<h2 class="tn-word" lang="en">${d.E(it.w.en)}</h2><p class="tn-line">${d.E(it.w.zh)}</p>`);
      const [, line] = L.Tots.meet(it.w);
      await d.en(it.w.en);
      if (on() && line !== it.w.en) d.en(line);
    }
    // 轉到一區
    function visit(id) {
      const q = data.places.find((x) => x.id === id);
      if (!q) return;
      if (focus) shut(true);
      P.go(q.t);
      sfx("page");
      const m = (P.marks || []).find((x) => x.id === id);
      if (m) m.pop.v += 7;
      if (id === "plaza") return say(d.tot ? "這是我的家！" : "這是廣場，我的家在這裡。");
      const pl = D.PLACES.find((x) => x.id === id),
        [done, of] = q.sum;
      say(`${pl.name}，${pl.sub}。${done === of ? "全部蓋好了！" : done ? `蓋好 ${done} 樣，還有 ${of - done} 樣還沒上色。` : "這裡都還沒上色。"}`);
    }
    map.forEach((b) => (b.onclick = () => visit(b.dataset.to)));
    farBtn.onclick = () => {
      sfx("page");
      shut();
      P.back();
    };
    // 照著轉的順序，下一樣是什麼
    const order = () => P.items.filter((x) => x.tap).sort((a, b) => a.t - b.t || a.f - b.f);
    function next(step) {
      const list = order();
      let i = focus ? list.findIndex((x) => x.id === focus.id) + step : list.reduce((best, x, k) => (Math.abs(P.near0(x.t)) < Math.abs(P.near0(list[best].t)) ? k : best), 0);
      i = (i + list.length) % list.length;
      look(list[i]);
    }
    const turn = (s) => (focus ? next(s) : (sfx("page"), P.go(P.spin.to + s * 0.62)));
    $(".is-left").onclick = () => turn(-1);
    $(".is-right").onclick = () => turn(1);

    // ---------- 手指、滑鼠、鍵盤 ----------
    const hands = new Map();
    let moved = 0,
      pinch = 0;
    const at = (e) => {
      const c = canvas.getBoundingClientRect();
      return [((e.clientX - c.left) / c.width) * 2 - 1, 1 - ((e.clientY - c.top) / c.height) * 2];
    };
    const gap = () => {
      const [a, b] = [...hands.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const zoomTo = (z) => {
      if (focus) shut(true);
      P.aim(null);
      P.zoom.to = Math.max(0, Math.min(0.92, z));
      P.idle = -4;
    };
    listen(canvas, "pointerdown", (e) => {
      if (v.gone || (e.pointerType === "mouse" && e.button !== 0)) return;
      canvas.setPointerCapture(e.pointerId);
      hands.set(e.pointerId, { x: e.clientX, y: e.clientY, n: at(e), t: e.timeStamp });
      if (hands.size === 1) moved = 0;
      if (hands.size === 2) pinch = gap();
      P.hand = true;
      P.speed = 0;
    });
    listen(canvas, "pointermove", (e) => {
      const h = hands.get(e.pointerId);
      if (!h) return;
      const n1 = at(e);
      moved += Math.hypot(e.clientX - h.x, e.clientY - h.y);
      if (hands.size === 1 && moved > 8) {
        if (focus) shut(true);
        P.drag(h.n[0], h.n[1], n1[0], n1[1], (e.timeStamp - h.t) / 1000);
        box.classList.add("is-drag");
      }
      Object.assign(h, { x: e.clientX, y: e.clientY, n: n1, t: e.timeStamp });
      if (hands.size === 2) {
        const q = gap();
        zoomTo(P.zoom.to + (q - pinch) / 260);
        pinch = q;
        moved = 99;
      }
    });
    const up = (e) => {
      const h = hands.get(e.pointerId);
      if (!h) return;
      hands.delete(e.pointerId);
      if (hands.size) return;
      P.hand = false;
      if (e.timeStamp - h.t > 90) P.speed = 0; // 停住了才放手，就不要再滑
      box.classList.remove("is-drag");
      if (e.type === "pointerup" && moved <= 8) tap(...at(e));
    };
    listen(canvas, "pointerup", up);
    listen(canvas, "pointercancel", up);
    function tap(x, y) {
      const q = P.pick(x, y);
      if (!q) return focus ? (sfx("tap"), shut()) : P.star();
      if (q.item) return focus && focus.id === q.item.id ? (P.nudge(q.item), sfx("pop")) : look(q.item);
      if (q.mark) return visit(q.mark.id);
      if (q.buddy) {
        P.loop();
        sfx("flip");
        if (!focus) say(["坐紙飛機好好玩！", "點一樣東西，我飛過去看。", "你教我越多，這裡的顏色就越多。"][(v.n = (v.n || 0) + 1) % 3]);
        return;
      }
      if (q.sky) {
        P.star();
        sfx("star");
        if (d.tot) return void d.en(phase === "night" ? "moon" : "sun");
        say(phase !== "night" ? "現在太陽還在天上。晚上再來看，這裡不一樣喔。" : data.st.lit ? "晚上了，路燈都亮了。" : "晚上了。教會我「讓燈泡亮起來」，路燈才會亮。");
      }
    }
    listen(canvas, "wheel", (e) => {
      e.preventDefault();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        if (focus) shut(true);
        P.spin.to += e.deltaX * 0.0016;
        P.idle = -4;
      } else zoomTo(P.zoom.to - e.deltaY * 0.0014);
    }, { passive: false });
    listen(document, "keydown", (e) => {
      if (v.gone || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") return void (focus ? shut() : P.back());
      if (e.target !== canvas) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") next(e.key === "ArrowLeft" ? -1 : 1);
      else if (e.key === "ArrowUp") zoomTo(0.8);
      else if (e.key === "ArrowDown") (shut(), P.back());
      else return;
      e.preventDefault();
    });
    Object.assign(v, { look, visit, tap, next, data, say });
  }
  L.TownSky = {
    lay,
    ROW,
    R,
    plan,
    page,
    leave,
    can,
    flyButton,
    shutClouds,
    openClouds,
    wipeHTML,
    // 街上那一頁問：剛從天空降落嗎？（問一次就忘記）
    landed: () => {
      const x = came;
      came = "";
      return x;
    },
    live: () => live,
    manual: false,
  };
})(typeof window !== "undefined" ? window : globalThis);
