(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 數學教室的門口：手指碰得到的部分（畫面在 js/math-room.js）。
  // 轉量角器選年級；選好以後，那個年級用得到的教具會亮起來，點下去就進那個實驗。桌燈可以關、可以開。
  const R = L.MathRoom,
    doc = g.document || null;
  const { min, max, abs, round, floor, sin, cos, atan2, PI, hypot } = Math;
  const clamp = (v, a = 0, b = 1) => max(a, min(b, v)),
    mix = (a, b, t) => a + (b - a) * t;
  const GRADES = [1, 2, 3, 4, 5, 6],
    HAN = "一二三四五六";
  // 房間裡的東西，每個年級拿它來學什麼（單元的代號）
  const THINGS = {
    clock: { 1: "g1-clock", 2: "clock", 3: "g3-time", 4: "g4-time", 5: "g5-time" },
    calendar: { 1: "g1-calendar", 2: "g2-calendar" },
    chart: { 1: "g1-sort", 3: "g3-table", 4: "g4-charts", 6: "g6-pie" },
    balance: { 2: "weight", 3: "g3-weight" },
    vessels: { 2: "capacity", 3: "g3-volume", 5: "g5-capacity", 6: "g6-ratio" },
    cubes: { 1: "g1-number", 2: "g2-number", 4: "g4-cube", 5: "g5-volume" },
    abacus: { 1: "g1-order", 2: "g2-addsub", 3: "g3-number", 4: "g4-number", 5: "g5-decimal", 6: "g6-calc" },
    cake: { 2: "g2-fraction", 3: "g3-fractions", 4: "g4-equal", 5: "fractions", 6: "g6-fraction" },
    piggy: { 1: "g1-money", 2: "g2-twostep", 3: "g3-twostep", 5: "g5-percent", 6: "g6-base" },
    tangram: { 1: "g1-shape", 2: "g2-area", 3: "g3-area", 4: "g4-area", 5: "area" },
    car: { 6: "g6-speed" },
    solids: { 2: "g2-shape", 5: "solids", 6: "g6-prism" },
    globe: { 4: "g4-km", 5: "g5-bigunit", 6: "g6-scale" },
    jar: { 1: "g1-split", 2: "g2-share", 3: "g3-divide", 5: "factors", 6: "g6-gcd" },
    cup: { 1: "g1-length", 2: "g2-length", 3: "g3-millimeter" },
    compass: { 3: "g3-circle", 5: "circle", 6: "g6-circle-area" },
    sheet: { 4: "g4-quad", 5: "symmetry", 6: "g6-solve" },
  };
  const IDS = { clock: 1, calendar: 2, chart: 3, balance: 4, vessels: 5, cubes: 6, abacus: 7, cake: 8, piggy: 9, tangram: 10, car: 11, solids: 12, globe: 13, jar: 14, cup: 15, lamp: 16, pro: 17, compass: 18, books: 19, sheet: 20 };
  const kind = (deg) => (deg < 90 ? "銳角" : deg === 90 ? "直角" : deg < 180 ? "鈍角" : "平角");
  const pct = (v) => (v * 100).toFixed(3) + "%";
  const area = (b) => (b[2] - b[0]) * (b[3] - b[1]);
  let lit = false; // 這次打開，開燈的那一下演過了沒有

  // 門口的外框。o：{ E, icon, last（接著上次的那一塊）, tools（平面／立體的切換） }
  function html(o) {
    const btns = GRADES.map((n) => `<button type="button" role="radio" class="mr-grade" data-grade="${n}" aria-checked="false" tabindex="-1" aria-label="${HAN[n - 1]}年級"></button>`).join("");
    return `<header class="ml-hero is-room"><canvas class="mr-canvas" aria-hidden="true"></canvas><h1 class="visually-hidden">數學實驗室</h1><p class="visually-hidden">轉一轉、倒一倒、剪一剪，自己找出答案。</p><div class="mr-scene"><div class="mr-grab" aria-hidden="true"></div><span class="mr-knob" aria-hidden="true"></span><div class="mr-dial" role="radiogroup" aria-label="選年級">${btns}</div><ul class="mr-things" aria-label="教室裡的教具"></ul><div class="mr-drawers" aria-hidden="true">${GRADES.map((n) => `<button type="button" tabindex="-1" data-drawer="${n}"></button>`).join("")}</div><button type="button" class="mr-lamp" aria-pressed="true" aria-label="桌燈"></button></div><p class="visually-hidden ml-read" aria-live="polite"></p>${o.last || ""}<p class="mr-hint" aria-hidden="true">亮起來的教具，點了就進去</p>${o.tools || ""}</header>`;
  }

  // el：html() 的那一塊。o：{ start, pick(g, first), unit(id), href(u), open(u, 起點的框), E }
  function open(el, o) {
    const c = el.querySelector(".mr-canvas"),
      box = el.querySelector(".mr-scene"),
      grab = el.querySelector(".mr-grab"),
      knob = el.querySelector(".mr-knob"), // 指針頭上那顆紅球：手指按在這裡就是要轉，不會變成捲動
      list = el.querySelector(".mr-things"),
      lamp = el.querySelector(".mr-lamp"),
      read = el.querySelector(".ml-read"),
      hint = el.querySelector(".mr-hint"),
      btns = [...el.querySelectorAll(".mr-grade")],
      pulls = [...el.querySelectorAll("[data-drawer]")];
    const calm = g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const S = { deg: 0, grade: 0, dead: false, lay: "", q: R.nowLight(), lamp: 1, own: null, look: [0, 0], aim: [0, 0], zoom: null, seen: true, last: 0, hover: "", touch: performance.now(), nap: 0, flash: 0, avg: 16, slow: 0, vel: [0, 0, 0, 0, 0, 0] };
    let room = null,
      raf = 0,
      ui = null,
      out = null,
      told = "",
      minute = -1;
    const D = R.data || L.MathRoomData;

    // ---------- 光 ----------
    const lampWant = () => (S.own === null ? R.lampOn(S.q) : S.own);
    function relight() {
      const now = R.nowLight();
      S.q = now;
      const want = lampWant();
      S.eff = { ...now, L: want ? now.L.map((v, i) => max(v, R.LIGHT.night.L[i] * (now.alt > 3 ? 0.62 : 0.9))) : now.L, S: want || now.alt > 0 ? now.S : now.S.map((v) => v * 1.9), ev: want || now.alt > 0 ? now.ev : now.ev * 1.25 };
      lamp.setAttribute("aria-pressed", String(want));
      lamp.setAttribute("aria-label", want ? "桌燈：開著，按一下關燈" : "桌燈：關著，按一下開燈");
      el.dataset.light = now.alt < -4 ? "night" : now.alt < 8 ? "dusk" : "day";
      const tiny = D[S.lay || "wide"].tiny;
      if (tiny && !S.ready) el.style.backgroundImage = `url(${tiny[el.dataset.light]})`;
      if (room && out) {
        R.paintOut(out, S.eff);
        room.put("tOut", out);
      }
      wake();
    }
    function sheet() {
      if (!room) return;
      const d = new Date(),
        n = round(S.deg),
        key = [d.getMonth(), d.getDate(), S.grade ? n : "", S.font].join();
      if (key === told) return;
      told = key;
      ui = ui || doc.createElement("canvas");
      R.paintUi(ui, d, S.grade || S.drag ? [`${n}°`, n === 0 ? "" : kind(n)] : null, S.grade || S.drag ? null : ["把指針轉到", "你的年級"]);
      room.put("tUi", ui);
    }

    // ---------- 大小：整張圖蓋滿，重要的地方留著 ----------
    async function fit() {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      const lay = w < 620 && h / w > 1.02 ? "tall" : "wide",
        M = D[lay];
      if (lay !== S.lay) {
        S.lay = lay;
        const old = room;
        try {
          if (old) old.drop();
          let cv = c;
          if (old) {
            cv = c.cloneNode();
            el.querySelector(".mr-canvas").replaceWith(cv);
          }
          room = new R.Room(cv, M, { deep: wake, keep: o.keep });
          cv.addEventListener("webglcontextlost", (e) => (e.preventDefault(), o.lost && !S.dead && room.c === cv && !room.dead && o.lost()));
        } catch (_) {
          if (o.lost) o.lost();
          return;
        }
        told = "";
        S.ready = 0;
        const mine = room;
        mine.load(() => !S.dead && mine === room).then((ok) => {
          if (!ok || S.dead) return;
          S.ready = performance.now();
          out = out || doc.createElement("canvas");
          relight();
          el.classList.add("is-on");
          intro();
          wake();
        }).catch(() => !S.dead && mine === room && o.lost && o.lost());
      }
      const [iw, ih] = M.size,
        k = max(w / iw, h / ih),
        fw = w / (iw * k),
        fh = h / (ih * k),
        fx = clamp((M.focus ? M.focus[0] : 0.5) - fw / 2, 0, 1 - fw),
        fy = (1 - fh) * (M.focus ? M.focus[1] : 0.4);
      S.fit = [fx, fy, fw, fh];
      Object.assign(box.style, { left: `${-fx * iw * k}px`, top: `${-fy * ih * k}px`, width: `${iw * k}px`, height: `${ih * k}px` });
      S.dpr = min(g.devicePixelRatio || 1, [2, 1.5, 1.15, 0.9][S.slow], (2600 / w) * 1);
      room.size(w, h, S.dpr);
      place(M);
      wake();
    }
    function place(M) {
      const T = room.tokens,
        [w, h] = M.size,
        r = M.token / (M.cam[3] * room.at(0, -0.076, 0)[3]); // 圓牌的半徑：佔整張圖寬的多少
      btns.forEach((b, i) => Object.assign(b.style, { left: pct(T[i * 4]), top: pct(T[i * 4 + 1]), width: pct(r * 2) }));
      const q = room.at(M.pro[0], -0.088, M.pro[1]),
        R0 = (M.pro[2] * 1.2) / (M.cam[3] * q[3]);
      S.piv = q;
      S.ball = [(M.pro[2] * 1.075) / (M.cam[3] * q[3]), w / h];
      follow();
      Object.assign(grab.style, { left: pct(q[0] - R0), top: pct(q[1] - (R0 * w) / h), width: pct(R0 * 2), height: pct(((R0 + 0.022) * w) / h) });
      // 抽屜櫃：碰哪一個抽屜就是選那個年級
      pulls.forEach((x, i) => {
        const d = M.cabinet && M.cabinet[i];
        x.hidden = !d;
        if (d) Object.assign(x.style, { left: pct(d[0]), top: pct(d[1]), width: pct(d[2]), height: pct(d[3]) });
      });
      const b = M.box.lamp;
      if (b) Object.assign(lamp.style, { left: pct(b[0]), top: pct(b[1]), width: pct(b[2] - b[0]), height: pct(b[3] - b[1]) });
      things();
    }

    // ---------- 亮起來的教具 ----------
    function things() {
      const M = D[S.lay],
        W = parseFloat(box.style.width) || 1,
        H = parseFloat(box.style.height) || 1;
      list.innerHTML = Object.entries(THINGS)
        .filter(([k, v]) => S.grade && v[S.grade] && M.box[k] && o.unit(v[S.grade]))
        .sort((a, b) => area(M.box[b[0]]) - area(M.box[a[0]])) // 小的東西疊在大的上面，才點得到
        .map(([k, v]) => {
          const u = o.unit(v[S.grade]),
            b = M.box[k],
            cx = (b[0] + b[2]) / 2,
            cy = (b[1] + b[3]) / 2,
            bw = max(b[2] - b[0], 46 / W),
            bh = max(b[3] - b[1], 46 / H);
          return `<li><a class="mr-thing" data-k="${k}" href="${o.href(u)}" style="left:${pct(cx - bw / 2)};top:${pct(cy - bh / 2)};width:${pct(bw)};height:${pct(bh)}"${cy < 0.3 ? ' data-low=""' : ""}${cx > (S.fit[0] + S.fit[2] * 0.86) ? ' data-side="r"' : cx < S.fit[0] + S.fit[2] * 0.14 ? ' data-side="l"' : ""}><span class="mr-tag">${o.E(u.title)}</span></a></li>`;
        })
        .join("");
      list.querySelectorAll(".mr-thing").forEach((a) => {
        const k = a.dataset.k,
          on = () => ((S.hover = k), wake()),
          off = () => (S.hover === k && (S.hover = ""), wake());
        a.addEventListener("pointerenter", on);
        a.addEventListener("pointerdown", on);
        a.addEventListener("focus", on);
        a.addEventListener("pointerleave", off);
        a.addEventListener("blur", off);
        a.addEventListener("click", (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || calm) return;
          e.preventDefault();
          into(k, a);
        });
      });
    }
    // 走近那一樣東西，再進去
    function into(k, a) {
      const b = D[S.lay].box[k],
        f = S.fit;
      sound("pick");
      S.zoom = { t0: performance.now(), ms: 460, to: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], done: () => { const r = a.getBoundingClientRect(), h = el.getBoundingClientRect(); o.open(a.getAttribute("href"), { top: max(0, h.top + h.height * 0.2), left: max(0, h.left + h.width * 0.24), right: h.width * 0.24, bottom: max(0, g.innerHeight - h.bottom + h.height * 0.2), r }); } };
      el.classList.add("is-into");
      wake();
    }

    // ---------- 量角器 ----------
    const step = 180 / GRADES.length,
      near = (a) => GRADES[clamp(floor(a / step), 0, GRADES.length - 1)];
    const sound = (n, k) => L.Sfx && L.Sfx.play(n, k);
    const say = (a, n) => { const t = n ? `${HAN[n - 1]}年級，${round(a)} 度，${kind(round(a))}` : ""; if (read.textContent !== t) read.textContent = t; };
    const mark = (n) => btns.forEach((b, i) => { const on = i + 1 === n; b.setAttribute("aria-checked", String(on)); b.tabIndex = on || (!n && i === 0) ? 0 : -1; });
    function follow() {
      const a = (S.deg * PI) / 180;
      if (S.ball) Object.assign(knob.style, { left: pct(S.piv[0] - cos(a) * S.ball[0]), top: pct(S.piv[1] - sin(a) * S.ball[0] * S.ball[1]) });
    }
    function draw(a) {
      const was = near(S.deg);
      S.deg = clamp(a, 0, 180);
      follow();
      if (S.drag && near(S.deg) !== was) sound("tap");
      wake();
    }
    function turn(to) {
      if (calm) return draw(to);
      S.spin = { from: S.deg, to, t0: performance.now() };
      wake();
    }
    function set(n, first) {
      const to = step * (n - 0.5);
      turn(to);
      say(to, n);
      mark(n);
      if (n !== S.grade) {
        const was = S.grade;
        S.grade = n;
        things();
        S.flash = performance.now() + (first ? 500 : 260);
        if (!was && !first && hint) hint.classList.add("is-on"), setTimeout(() => hint.classList.remove("is-on"), 5200);
        o.pick(n, first);
      }
      if (!first) sound("clack"), room && room.pull && sound("drawer");
      told = "";
      wake();
    }
    btns.forEach((b) => (b.onclick = () => set(Number(b.dataset.grade))));
    pulls.forEach((b) => (b.onclick = () => set(Number(b.dataset.drawer))));
    el.querySelector(".mr-dial").addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const i = S.grade ? (S.grade - 1 + d + 6) % 6 : 0;
      set(i + 1);
      btns[i].focus();
    });
    const angle = (e) => {
      const r = box.getBoundingClientRect(),
        x = e.clientX - (r.left + S.piv[0] * r.width),
        y = r.top + S.piv[1] * r.height - e.clientY;
      return y <= 0 ? (x < 0 ? 0 : 180) : 180 - (atan2(y, x) * 180) / PI;
    };
    const hold = (e) => {
      const me = e.currentTarget,
        r = box.getBoundingClientRect(),
        d = hypot(e.clientX - (r.left + S.piv[0] * r.width), e.clientY - (r.top + S.piv[1] * r.height)),
        full = (r.width * D[S.lay].pro[2]) / (D[S.lay].cam[3] * S.piv[3]);
      if (e.button || (me === grab && (d < full * 0.42 || (e.pointerType === "touch" && abs(angle(e) - S.deg) > 24 && d < full * 0.8)))) return; // 手指往下滑是要捲動，不是要轉
      e.preventDefault();
      S.drag = true;
      S.spin = null;
      me.setPointerCapture(e.pointerId);
      el.classList.add("is-drag");
      sound("pick");
      draw(angle(e));
      say(S.deg, near(S.deg));
      mark(near(S.deg));
    };
    const swing = (e) => {
      if (!S.drag) return;
      const a = angle(e);
      draw(a);
      say(a, near(a));
      mark(near(a));
    };
    const drop = () => {
      if (!S.drag) return;
      S.drag = false;
      el.classList.remove("is-drag");
      set(near(S.deg));
    };
    for (const x of [grab, knob]) {
      x.addEventListener("pointerdown", hold);
      x.addEventListener("pointermove", swing);
      x.addEventListener("pointerup", drop);
      x.addEventListener("pointercancel", drop);
    }

    // ---------- 桌燈 ----------
    lamp.onclick = () => {
      S.own = !lampWant();
      sound("switch", S.own ? 2 : 1);
      S.blink = S.own ? performance.now() : 0;
      relight();
    };
    // 第一次進來：先是窗外的光，然後「啪」一聲開燈
    function intro() {
      if (calm || lit || o.still) return;
      lit = true;
      S.look = [-1.15, 0.5];
      if (!lampWant()) return;
      S.blink = performance.now() + 620;
      S.lamp = 0;
    }

    // ---------- 一格一格畫 ----------
    function wake(e) {
      if (e !== 0) S.touch = performance.now();
      if (!raf && !S.dead && S.seen && !doc.hidden) raf = requestAnimationFrame(tick);
    }
    function tick(now) {
      raf = 0;
      if (S.dead || !el.isConnected) return stop();
      if (!room || !S.ready) return;
      const dt = min(60, now - (S.last || now - 16)),
        A = room.S;
      let busy = Boolean(S.drag);
      // 沒有人在動的時候一秒畫十幾格就好：灰塵慢慢飄、秒針走
      if (!S.spin && !S.zoom && !S.drag && !S.blink && !S.flash && abs(S.look[0] - S.aim[0]) + abs(S.look[1] - S.aim[1]) < 0.004 && !S.hot && now - S.last < 64) {
        raf = requestAnimationFrame(tick);
        return;
      }
      if (S.last && dt < 60 && now - S.last < 400 && (S.spin || S.zoom || S.drag)) {
        S.avg = S.avg * 0.9 + (now - S.last) * 0.1;
        if (S.avg > 34 && S.slow < 3 && !o.keep) (S.slow++, (S.avg = 16), fit());
      }
      S.last = now;
      if (S.spin) {
        const t = clamp((now - S.spin.t0) / 640), u = t - 1;
        S.deg = clamp(mix(S.spin.from, S.spin.to, 1 + 2.1 * u * u * u + 1.1 * u * u), 0, 180);
        if (t >= 1) S.spin = null;
        busy = true;
      }
      // 眼睛：慢慢跟過去；沒有滑鼠的時候自己輕輕地飄
      const k = 1 - Math.exp(-dt / 210),
        float = calm ? [0, 0] : [sin(now / 5200) * 0.26, sin(now / 7300 + 1) * 0.18];
      for (const i of [0, 1]) S.look[i] += (S.aim[i] + float[i] - S.look[i]) * k;
      const M = D[S.lay], d0 = -M.cam[1], vw = M.cam[3], vh = (vw * M.size[1]) / M.size[0], z = d0 * M.disp;
      A.sway[0] = (S.look[0] * 0.15 * z) / vw;
      A.sway[1] = (-S.look[1] * 0.075 * z) / vh;
      // 燈：開的那一下閃兩下
      const want = lampWant() ? 1 : 0;
      if (S.blink) {
        const t = now - S.blink;
        S.lamp = t < 0 ? 0 : t < 60 ? 0.85 : t < 130 ? 0.12 : t < 190 ? 0.6 : t < 240 ? 0.35 : min(1, 0.55 + (t - 240) / 420);
        if (t > 0 && !S.clicked && !o.still) (S.clicked = true), sound("switch", 2);
        if (t > 700) (S.blink = 0), (S.lamp = 1);
        busy = true;
      } else S.lamp += (want - S.lamp) * (1 - Math.exp(-dt / 40));
      A.lamp = S.lamp;
      A.arm = (S.deg * PI) / 180;
      A.hold += ((S.drag ? 1 : 0) - A.hold) * 0.3;
      A.say = 1;
      A.slot = S.grade || S.drag ? 0 : 1;
      const on = S.drag ? near(S.deg) : S.grade;
      for (let i = 0; i < 6; i++) A.sel[i] += ((i + 1 === on ? 1 : 0) - A.sel[i]) * (1 - Math.exp(-dt / 70));
      // 那個年級的抽屜拉開，其他的關上
      let slide = false;
      for (let i = 0; i < 6; i++) {
        const w = room.pull && S.grade === i + 1 && !(S.flash && now < S.flash - 120) ? 1 : 0, v = (S.vel[i] += ((w - A.open[i]) * 150 - S.vel[i] * 19) * (dt / 1000));
        A.open[i] = clamp(A.open[i] + v * (dt / 1000), 0, 1.02);
        if (calm) A.open[i] = w;
        if (abs(w - A.open[i]) > 0.003) slide = true;
      }
      // 教具的光：選到年級的那一刻，從左到右一樣一樣亮
      let hot = slide;
      A.glow.fill(0);
      list.querySelectorAll(".mr-thing").forEach((a) => {
        const key = a.dataset.k, id = IDS[key], x = D[S.lay].box[key][0], t = S.flash ? (now - S.flash - x * 620) / 700 : 2, base = 0.17 + 0.09 * sin(now / 620 + x * 9), f = t < 0 ? 0 : t < 1 ? mix(1, base, t * t * (3 - 2 * t)) : base;
        A.glow[id] = max(f, S.hover === key ? 0.85 : 0);
      });
      if (S.flash && now - S.flash > 1500) S.flash = 0;
      S.hot = hot;
      // 走近
      let f = S.fit;
      if (S.zoom) {
        const t = clamp((now - S.zoom.t0) / S.zoom.ms), e = t * t * (3 - 2 * t), s = 1 / (1 + 0.85 * e), [x, y] = S.zoom.to;
        f = [mix(f[0], x - (f[2] * s) / 2, e), mix(f[1], y - (f[3] * s) / 2, e), f[2] * s, f[3] * s];
        f[0] = clamp(f[0], 0, 1 - f[2]);
        f[1] = clamp(f[1], 0, 1 - f[3]);
        if (t >= 1) { const q = S.zoom.done; S.zoom = null; S.held = f; q(); }
      } else if (S.held) f = S.held;
      A.fit = f;
      const d = new Date();
      if (d.getMinutes() !== minute) { minute = d.getMinutes(); told = ""; relight(); }
      sheet(); // 字沒變就不會重畫
      room.draw(S.eff, now / 1000, d);
      // 一分鐘沒有人動：灰塵先停，只留時鐘一秒走一下，省電
      if ((!calm && now - S.touch < 60000) || busy || abs(S.lamp - want) > 0.01) raf = requestAnimationFrame(tick);
      else S.nap = setTimeout(() => wake(0), 1000);
    }
    function stop() {
      if (S.dead) return;
      S.dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(S.nap);
      watch.forEach((f) => f());
      if (room) room.drop();
    }

    // ---------- 看著誰、什麼時候不用畫 ----------
    const watch = [];
    const hear = (t, n, f, p) => (t.addEventListener(n, f, p), watch.push(() => t.removeEventListener(n, f, p)));
    hear(el, "pointermove", (e) => {
      if (calm || e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      S.aim = [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
      wake();
    });
    hear(el, "pointerleave", () => ((S.aim = [0, 0]), wake()));
    // 手指捲動的時候，眼睛的高度跟著變一點
    hear(g, "scroll", () => {
      if (calm) return;
      S.aim[1] = clamp(-g.scrollY / max(1, el.clientHeight), -1, 0) * 1.4;
      wake();
    }, { passive: true });
    hear(doc, "visibilitychange", wake);
    const ro = new g.ResizeObserver(() => fit());
    ro.observe(el);
    watch.push(() => ro.disconnect());
    if (g.IntersectionObserver) {
      const io = new g.IntersectionObserver((v) => ((S.seen = v[v.length - 1].isIntersecting), (S.last = 0), wake()));
      io.observe(el);
      watch.push(() => io.disconnect());
    }
    if (L.Weather && L.Weather.on) watch.push(L.Weather.on(relight));
    if (g.FontFace && doc.fonts) {
      const F = new g.FontFace("Studio Chalk", 'url("fonts/studio-chalk.woff2")', { weight: "700" });
      F.load().then((v) => (doc.fonts.add(v), (S.font = 1), (told = ""), wake())).catch(() => {});
    }
    fit();
    relight();
    mark(0);
    if (o.start) set(o.start, true);
    const back = () => { S.held = null; el.classList.remove("is-into"); wake(); };
    return { stop, S, set, relight, back, room: () => room, wake };
  }
  L.MathRoomUI = { html, open, THINGS, IDS, can: () => Boolean(R && R.can() && L.MathRoomData && g.ResizeObserver) };
})(typeof window === "undefined" ? globalThis : window);
