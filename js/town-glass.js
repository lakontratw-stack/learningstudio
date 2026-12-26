(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 起霧的窗戶（2026-12-26）：隔著一片玻璃看小鎮。說說呵一口氣，窗戶就起霧，手指擦過去變清楚。
  // 在霧上寫「日」，太陽出來；寫「雪」就下雪。筆畫用寫字練習的那一套看（js/write.js），寫錯了，霧會把它蓋回去。
  // 真的下雨、起霧的日子，走進小鎮的第一次，窗戶已經起霧了。
  // 只是玩：不寫進學習紀錄，也不改「今天的天氣」。畫面在 tools/world3d/src/town/glass.js。
  const DAY = { alt: 38, side: -0.25, rain: 0, snow: 0, storm: 0, fog: 0 };
  // 寫了哪個字，天氣變成什麼樣子；say：發生了什麼；more：順便認識這個字
  const WORDS = {
    日: { to: { ...DAY, cloud: 0.06, wind: 0.2, wet: 0 }, say: "太陽出來了！" },
    月: { to: { ...DAY, alt: -22, side: 0.1, cloud: 0.05, wind: 0.2, wet: 0 }, say: "天黑了，月亮出來了！" },
    雨: { to: { ...DAY, alt: 24, cloud: 1, rain: 0.72, wind: 0.3, wet: 1 }, say: "下雨了！" },
    雲: { to: { ...DAY, cloud: 0.66, wind: 0.3, wet: 0 }, say: "雲飄過來了！", more: "「雲」的上面，有一個「雨」。" },
    風: { to: { ...DAY, cloud: 0.3, wind: 1, dir: 1, wet: 0 }, say: "起風了！" },
    雪: { to: { ...DAY, alt: 22, cloud: 1, snow: 0.8, wind: 0.25, cold: true, wet: 0 }, say: "下雪了！", more: "「雪」的上面，也有一個「雨」。" },
    雷: { to: { ...DAY, alt: 20, cloud: 1, rain: 0.95, storm: 1, wind: 0.6, wet: 1 }, say: "打雷了！", more: "先看到光，過一下才聽到聲音。" },
  };
  const LIST = Object.keys(WORDS);
  // 六個字的筆順在第一包，裝好 App 就有了；「雪」在第六包，沒有網路的時候讀不到，所以先帶著（和 strokes/s06.js 裡的一樣）
  const SNOW = "雪gBdihalRWoRSqBQrBNrRMrxIrxFrxCrY-qg6pQ4oA1lQ6hBCcRKZBLXBMVROVBSWRYYBibJjdRgfJefJegBd|QCcPqVPKQOyON6INSKNaUNihMS0JTOITWIbkJz4KUBLMCMD4M7wNjkOTWPa8QKuQStQyoQaiQCc|hSaoiStSIviOwSPwiTwiWvyivCuuS7tDMuTIvTCxy20Cu2Cq3in4ai4ag4Sc2yS0B_zB4wx5tR9oiCkiGhaKfiMfiMeiNZiSUyYQCcPaePyrQStRSxSiyT6uYKkbigeicgSagSahSa|eicei6eTadj-dMMdcZe0lfEofkof8lg0bhUGhTlhTMhCyhSahSPhSPhaKhpqiJogBdfRZcxadRgeJseh_eiNeiYeiYeic|UTUWThXzmYzkZTkZjgZjaZjVZTQYjMXbEV7EUDITrITjJTrOTzQTzSUTU|VcTWUOXsJZEBbT0aDwYb1Xj4VD_SUCRUDRUKRULR0RS0WTUYT8cUcZVcT|mrOozIpzGrjAsC_r64rCuqanpSkpCqoaynK8lTIkDPj7WmrO|lDwnb-pMEqUEq0CrEArD6rD1qzvqLqpDinTglDikjikbkkjokjqkrtlDw|rGkrmQsGCs11tVst1juldu1YvVUv1SwtLwtCwE9vU2tkwrMmqUjpckoUmi01cM-UVCTlCTFDTVITVKT1MUtQV1UXNUY9SdlKiFImlCpk-p1SpdjpFypFyo15omHoGUnugnmqq2srGk|M-AL2CLmEMmKN2SPOXQWVT2Qf2Co15rl2rl2s11vlyyl0z1z1ly1lmz1gy1cwtauldrFhrFhpdjk1odFyRF-P1-Od_M-A|nuglekY2zS22R23Re6SHCS_LT3MVHKZ_Ehm-sG6sm6s24s-0tGxsWsrGkqGeo2fnug~WBScRVrZB|OCQOqoLDeKj9|QCiwyEyyN06juDE|dxgf5yfUl|UDMZDg|R0IUUMZz4|pyqpy6lDO|k7mqz8|T1Hps0tFMpWo|MmG01r|SG8o-tsmz";
  // 今天的天氣會不會讓窗戶起霧
  const misty = (w) => Boolean(w && (w.rain > 0.28 || w.fog > 0.4));
  L.TownGlass = { WORDS, LIST, SNOW, misty };
  if (typeof document === "undefined") return;

  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const still = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const PANE = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.600" y="3.600" width="16.800" height="16.800" rx="3"/><path d="M8.200 8.200v7.600M8.200 8.600h6.600v7.200M8.200 12h6.400M8.200 15.600h6.600"/></svg>';
  const PUFF = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h9.500a2.800 2.800 0 1 0 -2.700 -3.600M3 13h14.500a2.900 2.900 0 1 1 -2.800 3.700M3 17h7.500a2.100 2.100 0 1 1 -2 2.700"/></svg>';
  const button = (tot) => `<button type="button" class="sk-btn tg-open" data-glass aria-label="${tot ? "擦窗戶" : "在窗戶上寫字"}">${PANE}<span>${tot ? "擦窗戶" : "窗上寫字"}</span></button>`;

  // 一筆中間的線：平均地取點、修圓，手指寫起來才不會有稜有角
  function soft(m, n = 22) {
    const p = L.Write.resample(m, n + 1);
    return p.map((q, i) => [0, 1].map((k) => ((p[Math.max(0, i - 1)][k] + q[k] * 2 + p[Math.min(n, i + 1)][k]) / 4)));
  }

  // 今天第一次遇到下雨、起霧
  const KEY = "learning-studio-lite-v2:glass";
  const today = () => new Date().toDateString();
  const due = (wx) => {
    if (still() || !misty(wx)) return false;
    try {
      return g.localStorage.getItem(KEY) !== today();
    } catch (_) {
      return false;
    }
  };

  // o：{ box 整頁的框, T() 立體的小鎮, wake(ms), on() 還在這一頁嗎, sfx, zh, E, icon, tot, auto 是不是自己起霧的, wx 今天的天氣,
  //      weather(w|null) 小鎮先變成這種天氣（空的：回到今天的） }
  // 回傳 Promise：窗戶打開（關掉這個遊戲）的時候。字串是他寫出來的天氣（沒有寫是空的）
  L.TownGlass.run = (o) =>
    new Promise((done) => {
      const T0 = o.T();
      const el = document.createElement("div");
      el.className = "tg";
      el.setAttribute("role", "group");
      el.setAttribute("aria-label", "起霧的窗戶");
      el.innerHTML =
        `<div class="tg-pad"></div><svg class="tg-tip" viewBox="0 0 1024 1024" aria-hidden="true"></svg><p class="tg-say zy-on" role="status"></p>` +
        `<div class="tg-sill">${o.tot ? "" : `<div class="tg-keys" role="group" aria-label="選一個字">${LIST.map((c, i) => `<button type="button" class="tn-b is-soft tg-k" data-c="${c}" aria-label="寫「${c}」" style="--i:${i}">${c}</button>`).join("")}</div>`}</div>` +
        `<button type="button" class="tn-b is-soft tg-puff" aria-label="呵一口氣">${PUFF}<span>呵氣</span></button><button type="button" class="tn-b is-soft tg-x">${o.icon("x")}<span>開窗</span></button>`;
      o.box.append(el);
      const $ = (s) => el.querySelector(s),
        pad = $(".tg-pad"),
        tip = $(".tg-tip"),
        say = $(".tg-say"),
        keys = Array.from(el.querySelectorAll(".tg-k"));
      const P = T0.pane(true, o.auto ? 1 : 0);
      let W = 0,
        H = 0,
        B = { x: 0, y: 0, s: 1 }, // 寫字的那一塊
        cur = null, // 正在寫的字：{ c, gl, i 第幾筆, tries, off }
        pts = null, // 這一筆
        wrote = "",
        over = false,
        busy = false, // 說說正在寫給他看
        n = 0, // 換字、離開：舊的就不要再做了
        clear = false, // 霧散掉了（剛寫好一個字）
        rubbed = 0;
      const cells = new Uint8Array(24 * 14); // 擦了多少
      // ---------- 大小：窗框、窗臺、寫字的地方 ----------
      const frame = { k: 0 };
      function size() {
        W = el.clientWidth;
        H = el.clientHeight;
        const low = H < 420, // 手機橫著拿：很矮，窗臺薄一點、字寫滿整片玻璃
          sill = low ? 62 : W < 700 ? clamp(H * 0.17, 92, 124) : clamp(H * 0.175, 84, 148),
          side = low ? 10 : clamp(W * 0.026, 12, 34);
        el.classList.toggle("is-low", low);
        Object.assign(frame, { side, top: side, sill });
        el.style.setProperty("--sill", sill + "px");
        el.style.setProperty("--side", side + "px");
        const gh = H - sill - side,
          s = Math.min(gh * (low ? 0.97 : H > W ? 0.62 : 0.8), (W - side * 2) * 0.86, 640);
        B = { s, x: (W - s) / 2, y: side + (gh - s) * (low ? 0.5 : H > W ? 0.46 : 0.62) };
        tip.style.cssText = `left:${B.x}px;top:${B.y}px;width:${s}px;height:${s}px`;
        lay();
        if (cur) ghost();
      }
      const lay = () => (P.frame = { side: frame.side * frame.k, top: frame.top * frame.k, sill: frame.sill * frame.k, k: Math.min(1, frame.k * 3) });
      const seen = new ResizeObserver(() => el.isConnected && (el.clientWidth !== W || el.clientHeight !== H) && size());
      // 窗框從四邊推進來、推出去
      const push = (to, ms) =>
        new Promise((ok) => {
          const a = frame.k,
            t0 = performance.now();
          const step = (t) => {
            if (!o.T()) return ok();
            const u = still() ? 1 : clamp((t - t0) / ms, 0, 1),
              z = 1 - Math.pow(1 - u, 3);
            frame.k = a + (to - a) * z;
            lay();
            o.wake(200);
            if (u < 1) requestAnimationFrame(step);
            else ok();
          };
          step(t0);
        });
      const tell = (t, bad) => {
        say.textContent = t;
        say.classList.toggle("is-bad", Boolean(bad));
        say.classList.remove("is-in");
        void say.offsetWidth;
        say.classList.add("is-in");
      };
      // 天黑了，字用白的（天空是慢慢變暗的，所以一直看著）
      const shade = () => {
        const T = o.T();
        if (T && T.wx) el.classList.toggle("is-dark", T.wx.alt < 3);
      };

      // ---------- 手指 ----------
      const thin = () => (cur.gl.strokes.length > 10 ? 0.032 : cur.gl.strokes.length > 7 ? 0.037 : 0.043); // 筆畫多的字，手指要細一點
      const R = () => (cur ? clamp(B.s * thin(), 8, 27) : clamp(Math.min(W, H) * 0.036, 18, 30));
      let squeak = 0;
      function rub(a, b, keep, r = R()) {
        const T = o.T();
        if (!T) return;
        P.wipe(a[0], a[1], b[0], b[1], r, keep);
        o.wake(2500);
        const x = Math.floor((b[0] / W) * 24),
          y = Math.floor((b[1] / (H - frame.sill)) * 14);
        for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (x + i >= 0 && x + i < 24 && y + j >= 0 && y + j < 14 && !cells[(y + j) * 24 + x + i]) ((cells[(y + j) * 24 + x + i] = 1), rubbed++);
      }
      const at = (q) => {
        const r = el.getBoundingClientRect();
        return [q.clientX - r.left, q.clientY - r.top];
      };
      const toBox = (p) => [((p[0] - B.x) / B.s) * 1024, ((p[1] - B.y) / B.s) * 1024],
        toPx = (p) => [B.x + (p[0] / 1024) * B.s, B.y + (p[1] / 1024) * B.s];
      // 自己起霧的：一直沒有人碰，窗戶就自己打開，不要擋著
      let idle = 0;
      const rest = () => {
        clearTimeout(idle);
        if (o.auto && !cur && !wrote && !over) idle = setTimeout(() => (document.hidden ? rest() : close(true)), 24e3);
      };
      el.addEventListener("pointerdown", rest, true);
      el.addEventListener("keydown", rest, true);
      pad.addEventListener("pointerdown", (q) => {
        if (q.button || busy || pts) return;
        q.preventDefault();
        try {
          pad.setPointerCapture(q.pointerId);
        } catch (_) {
          // 有的瀏覽器抓不住，照樣可以擦
        }
        pts = [at(q)];
        pts.id = q.pointerId;
        rub(pts[0], pts[0]);
      });
      pad.addEventListener("pointermove", (q) => {
        if (!pts || q.pointerId !== pts.id) return;
        const list = q.getCoalescedEvents ? q.getCoalescedEvents() : [];
        for (const e of list.length ? list : [q]) {
          const p = at(e),
            l = pts[pts.length - 1],
            far = Math.hypot(p[0] - l[0], p[1] - l[1]);
          if (far < 2) continue;
          rub(l, p);
          pts.push(p);
          squeak += far;
          if (squeak > 150) ((squeak = 0), o.sfx("wipe", 1 + (pts.length % 3)));
        }
      });
      const up = (q) => {
        if (!pts || q.pointerId !== pts.id) return;
        const p = pts;
        pts = null;
        if (cur) judge(p);
        else if (o.auto && !wrote && rubbed > 24 * 14 * 0.42) close(true);
      };
      pad.addEventListener("pointerup", up);
      pad.addEventListener("pointercancel", up);

      // ---------- 寫字 ----------
      // 以前寫過的痕跡：淡淡的，照著寫
      function ghost() {
        const c = document.createElement("canvas"),
          k = Math.min(1, 1400 / Math.max(W, H));
        c.width = Math.max(2, Math.round(W * k));
        c.height = Math.max(2, Math.round(H * k));
        const x = c.getContext("2d");
        x.scale(k, k);
        x.lineCap = x.lineJoin = "round";
        x.strokeStyle = "#fff";
        x.lineWidth = R() * 1.86;
        for (const s of cur.gl.strokes) {
          x.beginPath();
          soft(s.m).forEach((p, i) => x[i ? "lineTo" : "moveTo"](...toPx(p)));
          x.stroke();
        }
        P.ghost(c);
      }
      // 這一筆從哪裡開始、往哪裡走
      function point() {
        tip.innerHTML = "";
        if (!cur || cur.i >= cur.gl.strokes.length) return;
        const m = soft(cur.gl.strokes[cur.i].m, 20),
          q = m[Math.min(20, Math.max(2, Math.round((130 / Math.max(cur.gl.strokes[cur.i].len, 1)) * 20)))],
          a = (Math.atan2(q[1] - m[0][1], q[0] - m[0][0]) * 180) / Math.PI;
        const line = m.map((p) => p.map(Math.round).join(",")).join(" ");
        tip.innerHTML = `<polyline class="tg-way" points="${line}"/><g transform="translate(${m[0].map(Math.round).join(" ")})"><path class="tg-arrow" transform="rotate(${Math.round(a)})" d="M46 -21 82 0 46 21Z"/><circle r="37"/><text y="15" text-anchor="middle">${cur.i + 1}</text></g>`;
      }
      const way = () => L.Write.wayText(cur.gl.strokes[cur.i].m);
      const ask = () => tell(`第 ${cur.i + 1} 筆，${way()}`);
      const shift = () => (cur.off.length ? [0, 1].map((k) => clamp(cur.off.reduce((s, x) => s + x[k], 0) / cur.off.length, -140, 140)) : [0, 0]);
      const WHY = { short: "太短了", long: "太長了", back: "方向反了", place: "位置差太多了", shape: "還不太像" };
      // 寫好的這一筆：留在玻璃上
      function hold(p) {
        for (let i = 1; i < p.length; i++) rub(p[i - 1], p[i], true);
      }
      function good(p) {
        const m = cur.gl.strokes[cur.i].m,
          a = L.Write.resample(p.map(toBox), 20),
          b = L.Write.resample(m, 20);
        cur.off.push([0, 1].map((k) => a.reduce((s, q, i) => s + q[k] - b[i][k], 0) / 20));
        cur.tries = 0;
        cur.i++;
        if (cur.i < cur.gl.strokes.length) {
          o.sfx("stroke", cur.i - 1);
          point();
          return ask();
        }
        win();
      }
      function judge(p) {
        const u = p.map(toBox);
        if (p.length < 2 && cur.gl.strokes[cur.i].len > 60) return void P.close(300);
        const r = L.Write.judge(cur.gl, cur.i, u, { free: true, shift: shift() });
        if (r.ok) {
          hold(p);
          return good(p);
        }
        // 寫錯了：霧把它蓋回去
        P.close(520);
        o.wake(900);
        o.sfx("wrong");
        cur.tries++;
        tell(r.why === "order" ? `那是第 ${r.at + 1} 筆。先寫第 ${cur.i + 1} 筆，${way()}` : `${WHY[r.why] || "再寫一次"}。這一筆${way()}`, true);
        if (cur.tries >= 2) show(cur.i);
      }
      // 寫給他看：一顆亮亮的點走一次
      function show(i, keep) {
        const me = n,
          m = soft(cur.gl.strokes[i].m, 40);
        busy = true;
        const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        dot.setAttribute("class", "tg-dot");
        dot.setAttribute("r", "40");
        tip.append(dot);
        const T = clamp(cur.gl.strokes[i].len * 0.95, 300, 1100) * (keep ? 0.62 : 1),
          t0 = performance.now();
        return new Promise((ok) => {
          let last = 0;
          const step = (t) => {
            if (me !== n || over) return (busy = false), dot.remove(), ok(false);
            const v = clamp((t - t0) / T, 0, 1),
              j = Math.round(v * 40);
            dot.setAttribute("cx", m[j][0]);
            dot.setAttribute("cy", m[j][1]);
            if (keep) for (let k = last + 1; k <= j; k++) rub(toPx(m[k - 1]), toPx(m[k]), true);
            last = j;
            if (v < 1) return void requestAnimationFrame(step);
            dot.remove();
            busy = false;
            ok(true);
          };
          requestAnimationFrame(step);
        });
      }
      // 選了一個字。self：用鍵盤選的，手指寫不了，一筆一筆寫給他看
      async function choose(c, self) {
        const me = ++n;
        cur = null;
        busy = false;
        tip.innerHTML = "";
        keys.forEach((k) => k.setAttribute("aria-pressed", String(k.dataset.c === c)));
        if (clear || rubbed > 70) {
          o.sfx("breath");
          P.breathe(W / 2, B.y + B.s / 2, still() ? 0 : 1100);
        } else {
          // 本來就起霧了：只把剛剛擦的蓋回去
          o.sfx("pop");
          P.ghost(null);
          P.close(380);
          P.forget(380);
        }
        clear = false;
        cells.fill(0);
        rubbed = 0;
        o.wake(1800);
        try {
          if (c === "雪" && !L.Write.glyph(c)) L.Write.add(0, SNOW);
          if (!L.Write.glyph(c)) await L.Write.load([c]);
        } catch (_) {
          if (me === n && !over) tell("這個字要連上網路才寫得出來，先寫別的字。", true);
          return;
        }
        if (me !== n || over) return;
        cur = { c, gl: L.Write.glyph(c), i: 0, tries: 0, off: [] };
        ghost();
        point();
        ask();
        o.zh(`${c}。第一筆，${way()}`);
        if (!self) return;
        await wait(900);
        while (me === n && cur && cur.i < cur.gl.strokes.length) {
          if (!(await show(cur.i, true)) || me !== n) return;
          good(soft(cur.gl.strokes[cur.i].m, 20).map(toPx));
          await wait(160);
        }
      }
      // 寫好了：字亮起來，霧從字的中間往外散開，外面的天氣跟著變
      async function win() {
        const me = n,
          { c } = cur,
          w = WORDS[c];
        cur = null;
        busy = true;
        wrote = c;
        tip.innerHTML = "";
        P.glow = 1;
        o.sfx("done");
        o.wake(6000);
        tell(`${c}——`);
        await wait(still() ? 200 : 760);
        if (me !== n || over) return;
        o.weather(w.to);
        P.ghost(null);
        P.spread(W / 2, B.y + B.s / 2, still() ? 1 : 1700);
        clear = true;
        tell(w.say);
        keys.forEach((k) => (k.removeAttribute("aria-pressed"), k.dataset.c === c && k.classList.add("is-done")));
        busy = false;
        await Promise.all([o.zh(`${c}，${w.say}`), wait(3400)]);
        if (me !== n || over) return;
        if (w.more) {
          tell(w.more);
          await Promise.all([o.zh(w.more), wait(3000)]);
          if (me !== n || over) return;
        }
        tell(keys.every((k) => k.classList.contains("is-done")) ? "七個字都寫過了！還想看哪一個？" : "再寫一個字，看看會怎麼樣？");
      }
      // ---------- 開窗：窗框推出去，霧散掉 ----------
      async function close(cleared) {
        if (over) return;
        over = true;
        n++;
        clearTimeout(idle);
        tip.innerHTML = "";
        say.textContent = "";
        el.classList.add("is-out");
        P.ghost(null);
        P.fogTo = 0;
        if (cleared) P.spread(W / 2, H / 2, 900);
        P.speed = 1.6;
        o.wake(1600);
        o.sfx("window");
        seen.disconnect();
        document.removeEventListener("keydown", key, true);
        clearInterval(watch);
        await push(0, 700);
        const T = o.T();
        if (T) T.pane(false);
        o.wake(200);
        el.remove();
        done(wrote);
      }
      const key = (q) => q.key === "Escape" && (q.stopPropagation(), close());
      document.addEventListener("keydown", key, true);
      const watch = setInterval(() => {
        shade();
        if (over || (o.on() && o.T())) return;
        // 離開這一頁、畫面被系統收走
        over = true;
        n++;
        clearTimeout(idle);
        clearInterval(watch);
        seen.disconnect();
        document.removeEventListener("keydown", key, true);
        el.remove();
        done(wrote);
      }, 250);
      keys.forEach((k) => (k.onclick = (q) => choose(k.dataset.c, q.detail === 0)));
      $(".tg-x").onclick = () => close();
      $(".tg-puff").onclick = () => {
        // 再起一次霧；寫到一半的字重來
        if (cur) return void choose(cur.c);
        n++;
        clear = false;
        o.sfx("breath");
        P.breathe(W / 2, H * 0.42, still() ? 0 : 1100);
        cells.fill(0);
        rubbed = 0;
        o.wake(1800);
        tell("用手指擦擦看，畫什麼都可以。");
      };

      // ---------- 開場 ----------
      size();
      seen.observe(el);
      try {
        if (o.auto) g.localStorage.setItem(KEY, today());
      } catch (_) {
        // 記不住：下次再起一次霧也沒關係
      }
      (async () => {
        if (o.auto) {
          frame.k = 1;
          lay();
          o.wake(3000);
        } else push(1, 620);
        el.classList.add("is-in");
        const first = o.auto ? `${o.wx && o.wx.fog > 0.4 ? "外面起霧了" : "外面在下雨"}，窗戶霧霧的。用手指擦擦看！` : o.tot ? "用手指擦擦看！" : "選一個字，用手指寫在窗戶上，天氣會跟著變。";
        if (!o.auto) {
          await wait(still() ? 0 : 260);
          if (over) return;
          o.sfx("breath");
          P.breathe(W / 2, H * 0.42, still() ? 0 : 1300);
          o.wake(2200);
          await wait(still() ? 0 : 700);
        } else await wait(500);
        if (over) return;
        tell(first);
        o.zh(first);
        rest();
        (keys[0] || $(".tg-x")).focus({ preventScroll: true });
      })();
    });
  Object.assign(L.TownGlass, { button, due });
})(typeof window !== "undefined" ? window : globalThis);
