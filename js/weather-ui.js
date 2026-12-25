(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 小鎮的天氣：小牌子、「今天的天氣」那一塊、平面小鎮的雨和雪（2026-12-25）。資料在 js/weather.js；立體的雨在 tools/world3d/src/town/wx.js。
  const W = L.Weather;
  const { sin, cos, PI, max, min, abs, round, floor } = Math;
  const n1 = (v) => round(v * 10) / 10;

  // ---------- 小圖（平面的；選了立體，會換成黏土拍的照片） ----------
  const INK = "#10302c";
  const cloud = (x, y, s, c) => `<path d="M8 34a9.500 9.500 0 0 1 1.500 -18.900a14 14 0 0 1 26.500 -4a11 11 0 0 1 15.500 9.400a7.600 7.600 0 0 1 -1.500 13.500Z" transform="translate(${x} ${y}) scale(${s})" fill="${c}"/>`;
  const drop = (x, y) => `<path d="M${x} ${y}c3.400 4.600 4.600 6.400 4.600 8.600a4.600 4.600 0 0 1 -9.200 0c0 -2.200 1.200 -4 4.600 -8.600Z" fill="#6cb8e6"/>`;
  const sunny = (x, y, r) => `<g transform="translate(${x} ${y})">${Array.from({ length: 8 }, (_, i) => `<path d="M0 ${-r - 4}v${-r * 0.42}" transform="rotate(${i * 45})"/>`).join("")}<circle r="${r}" fill="#f7c93c"/></g>`;
  const moony = (x, y, s) => `<path d="M10 -17A18 18 0 1 0 17 10A14.500 14.500 0 0 1 10 -17Z" transform="translate(${x} ${y}) scale(${s})" fill="#fbe6a2"/>`;
  const FLAT = {
    sun: sunny(32, 32, 13),
    night: moony(31, 32, 1.15) + `<path d="M50 12l1.800 4.400l4.400 1.800l-4.400 1.800l-1.800 4.400l-1.800 -4.400l-4.400 -1.800l4.400 -1.800Z" fill="#fbe6a2"/>`,
    cloudy: sunny(41, 24, 9.500) + cloud(3, 20, 0.95, "#fffdf6"),
    nightcloudy: moony(42, 23, 0.72) + cloud(3, 20, 0.95, "#fffdf6"),
    grey: cloud(17, 6, 0.76, "#b9c5cb") + cloud(3, 20, 0.95, "#eef2f3"),
    drizzle: cloud(4, 5, 1, "#eef2f3") + drop(22, 44) + drop(42, 44),
    rain: cloud(4, 3, 1, "#c3cfd6") + drop(17, 41) + drop(33, 47) + drop(49, 41),
    storm: cloud(4, 3, 1, "#93a1ae") + `<path d="M36 37l-10 13h7l-4 11l13 -15h-7l5 -9Z" fill="#f7c93c"/>` + drop(16, 42) + drop(50, 42),
    fog: cloud(6, 1, 0.92, "#eef2f3") + `<path d="M12 42h42M6 50h40M16 58h40"/>`,
    snow: cloud(4, 3, 1, "#dfe8ee") + [[17, 46], [33, 53], [49, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.200" fill="#fff"/>`).join(""),
  };
  const keyOf = (kind, night) => (night && kind === "sun" ? "night" : night && kind === "cloudy" ? "nightcloudy" : kind);
  function icon(kind, night) {
    const k = keyOf(kind, night);
    return `<span class="wx-ic" data-w="${k}" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${FLAT[k]}</svg></span>`;
  }
  // 立體：把小圖換成照片
  function dress(root) {
    if (!root || !L.Town3D || !L.Town3D.can()) return;
    root.querySelectorAll(".wx-ic:not(.is-3d)").forEach((x) => {
      const k = x.dataset.w;
      L.Town3D.photo("w:" + k, [{ key: "w:" + k, x: 0, y: 806, keep: 0 }], { vb: [-64, 806 - 108, 128, 118], px: 192, shadow: false }).then((u) => {
        if (!u || !x.isConnected || x.dataset.w !== k) return;
        x.innerHTML = `<img src="${u}" alt="">`;
        x.classList.add("is-3d");
      });
    });
  }

  // ---------- 說出來的話 ----------
  function clock(d) {
    const h = d.getHours(),
      m = d.getMinutes(),
      part = h < 5 ? "半夜" : h < 8 ? "清晨" : h < 11 ? "早上" : h < 13 ? "中午" : h < 17 ? "下午" : h < 19 ? "傍晚" : "晚上",
      h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${part} ${h12} 點${m ? ` ${m} 分` : ""}`;
  }
  // 出門要帶什麼：照今天查到的數字說，沒有資料就不亂說
  function advice(now = new Date()) {
    const w = W.now(now),
      q = W.day(now),
      s = W.sky(now);
    if (w.from === "hand") return `你說窗外是「${w.name}」，小鎮也跟著變了。`;
    if (w.from === "none") return W.prefs().off ? "現在沒有查天氣，小鎮先當作好天氣。" : "還沒查到天氣，小鎮先當作好天氣。";
    const later = q.hours.filter((v) => v.h > now.getHours() && v.h <= 21),
      wet = later.reduce((a, v) => (v.pop !== null && (!a || v.pop > a.pop) ? v : a), null),
      hot = q.hi !== null && q.hi >= 33;
    if (w.kind === "storm") return "外面在打雷。先待在室內，不要站在大樹下。";
    if (/rain|drizzle/.test(w.kind)) return "外面在下雨，出門記得帶傘。";
    if (w.kind === "snow") return "外面在下雪！穿暖一點再出去看。";
    if (w.kind === "fog") return "外面起霧了，看不清楚，過馬路要更小心。";
    if (later.some((v) => v.kind === "storm")) return `${clock(new Date(now.getFullYear(), now.getMonth(), now.getDate(), later.find((v) => v.kind === "storm").h))}左右可能會打雷，記得早點回家。`;
    if (wet && wet.pop >= 50) return `${clock(new Date(now.getFullYear(), now.getMonth(), now.getDate(), wet.h))}左右最可能下雨，機會是 ${round(wet.pop)}%。帶把傘吧。`;
    if (w.feels !== null && w.feels <= 14) return "有點冷，多穿一件外套。";
    if (hot) return "今天很熱，多喝水，出門戴帽子。";
    if (s.phase !== "night" && q.hi !== null && q.hi - q.lo >= 9) return `今天早晚差 ${round(q.hi - q.lo)} 度，帶一件外套。`;
    if (s.phase === "night") return w.kind === "sun" ? "天空很乾淨，抬頭找找看星星。" : "晚上了，看看窗外的雲。";
    return w.kind === "grey" ? "雲把太陽蓋住了，可是不太會下雨。" : "天氣不錯，出去走一走吧。";
  }
  const deg = (t) => (t === null || t === undefined ? "" : `${round(t)}°`);
  // 念給還不識字的孩子聽
  const spoken = (now = new Date()) => {
    const w = W.now(now);
    return `${w.from === "none" ? "" : `現在外面是${w.name}${w.t === null ? "" : `，${round(w.t)}度`}。`}${advice(now)}`;
  };

  // ---------- 小牌子 ----------
  function chipInner(now = new Date(), tot) {
    const w = W.now(now),
      night = W.phase(now) === "night";
    const words = w.from === "none" ? "看天氣" : `${tot ? "" : W.KINDS[w.kind].name + " "}${w.from === "hand" ? "" : deg(w.t)}`.trim() || w.name;
    return `${icon(w.kind, night)}<span>${words}</span>`;
  }
  const chipLabel = (now = new Date()) => {
    const w = W.now(now);
    return `今天的天氣：${W.city().name}${w.from === "none" ? "，還沒查到" : `，${w.name}${w.from !== "hand" && w.t !== null ? `，${round(w.t)} 度` : ""}`}`;
  };
  const chip = (o = {}) => {
    const now = o.now || new Date();
    return o.href
      ? `<a class="wx-chip" href="${o.href}" data-wx-chip aria-label="${chipLabel(now)}">${chipInner(now)}</a>`
      : `<button type="button" class="wx-chip" data-wx-chip${o.tot ? ' data-tot="1"' : ""} aria-label="${chipLabel(now)}">${chipInner(now, o.tot)}</button>`;
  };
  // 牌子跟著查到的天氣換。回傳「不用了」
  function chipOn(root) {
    const list = Array.from(root.querySelectorAll("[data-wx-chip]"));
    if (!list.length) return () => {};
    const draw = () =>
      list.forEach((x) => {
        const html = chipInner(new Date(), x.dataset.tot);
        if (x._html === html) return;
        x._html = html;
        x.innerHTML = html;
        x.setAttribute("aria-label", chipLabel());
        dress(x);
      });
    draw();
    const off = W.on(draw),
      t = setInterval(draw, 60e3);
    W.refresh();
    const again = setInterval(() => !document.hidden && W.refresh(), 10 * 60e3);
    const back = () => !document.hidden && W.refresh();
    document.addEventListener("visibilitychange", back);
    g.addEventListener("online", back);
    return () => {
      off();
      clearInterval(t);
      clearInterval(again);
      document.removeEventListener("visibilitychange", back);
      g.removeEventListener("online", back);
    };
  }

  // ---------- 今天一整天：上面是氣溫的線，下面是下雨機會的長條，兩張圖用同一條時間 ----------
  const PAD = 18; // 左右留白：把手拉到頭也拿得到
  // 沒有氣溫的時候（沒有網路、不查天氣）：畫太陽今天走的路。這是自己算的，不用網路
  const SKYLINE = 122; // 地平線在圖上的高度
  function sunWay(now) {
    const c = W.city(),
      alt = (h) => W.sun(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, round(h * 60)), c).alt,
      top = max(...Array.from({ length: 25 }, (_, i) => alt(9 + i / 4))),
      up = 82 / max(62, top); // 夏天的太陽走得比冬天高，圖上也要看得出來
    return { alt, top, y: (a) => SKYLINE - a * (a > 0 ? up : 0.14) };
  }
  function chartHTML(w, now) {
    const q = W.day(now),
      X = (h) => PAD + (h / 24) * (w - PAD * 2),
      hour = (d) => d.getHours() + d.getMinutes() / 60;
    const rise = hour(q.rise),
      set = hour(q.set),
      has = q.hours.length === 24;
    const T0 = 40, // 氣溫的上緣、下緣
      T1 = 84,
      R0 = 130, // 下雨機會的上緣、下緣
      R1 = 166,
      BASE = 170,
      H = 194;
    const lo = has ? q.lo - 1 : 0,
      hi = has ? q.hi + 1 : 1,
      Yt = (t) => T1 - ((t - lo) / max(4, hi - lo)) * (T1 - T0),
      Yr = (p) => R1 - ((p || 0) / 100) * (R1 - R0);
    let s = `<rect class="wx-night" x="${n1(X(0))}" y="6" width="${n1(X(rise) - X(0))}" height="${BASE - 6}"/><rect class="wx-night" x="${n1(X(set))}" y="6" width="${n1(X(24) - X(set))}" height="${BASE - 6}"/>`;
    if (has) {
      const p = q.hours.map((v) => [X(v.h + 0.5), Yt(v.t)]),
        d = p.map(([x, y], i) => {
          if (!i) return `M${n1(x)} ${n1(y)}`;
          const [a, b] = p[i - 1],
            m = (a + x) / 2;
          return `C${n1(m)} ${n1(b)} ${n1(m)} ${n1(y)} ${n1(x)} ${n1(y)}`;
        }).join("");
      const bw = (w - PAD * 2) / 24 - 2;
      s += q.hours.map((v) => (v.pop ? `<path class="wx-bar" d="M${n1(X(v.h) + 1)} ${R1}V${n1(min(R1 - 1, Yr(v.pop) + 3))}q0 -3 3 -3h${n1(max(0, bw - 6))}q3 0 3 3V${R1}Z"/>` : "")).join("");
      s += `<path class="wx-temp" d="${d}"/>`;
      const top = q.hours.reduce((a, v) => (v.t > a.t ? v : a)),
        low = q.hours.reduce((a, v) => (v.t < a.t ? v : a)),
        wet = q.hours.reduce((a, v) => ((v.pop || 0) > (a.pop || 0) ? v : a));
      // 數字：剛好在「現在」那條線上的話，往旁邊讓一點
      const at0 = X(hour(now)),
        label = (v, y, text) => {
          let x = max(X(0) + 12, min(X(24) - 12, X(v.h + 0.5)));
          const half = text.length * 4.8 + 5;
          if (abs(x - at0) < half + 2) x = at0 + (x >= at0 && at0 + half * 2 < X(24) ? half + 3 : -half - 3);
          return `<text class="wx-num" x="${n1(x)}" y="${n1(y)}">${text}</text>`;
        };
      s += `<circle class="wx-dot" cx="${n1(X(top.h + 0.5))}" cy="${n1(Yt(top.t))}" r="4.5"/><circle class="wx-dot" cx="${n1(X(low.h + 0.5))}" cy="${n1(Yt(low.t))}" r="4.5"/>${label(top, Yt(top.t) - 10, deg(top.t))}${label(low, Yt(low.t) + 19, deg(low.t))}`;
      if (wet.pop >= 10) s += label(wet, Yr(wet.pop) - 5, `${round(wet.pop)}%`);
    }
    let late = ""; // 寫在「現在」那條線的上面
    if (!has) {
      const v = sunWay(now),
        line = (a, b) => Array.from({ length: 41 }, (_, i) => a + ((b - a) * i) / 40).map((h, i) => `${i ? "L" : "M"}${n1(X(h))} ${n1(v.y(v.alt(h)))}`).join(""),
        // 日出寫在左邊、日落寫在右邊，太陽和月亮走過去的時候不會蓋到
        tag = (h, name, d, end) => `<text class="wx-num ${end ? "is-end" : "is-start"}" x="${n1(X(h) + (end ? -6 : 6))}" y="${SKYLINE - 26}">${name} ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}</text>`;
      s += `<path class="wx-under" d="${line(0, rise)}${line(set, 24)}"/><path class="wx-sunlit" d="${line(rise, set)}Z"/><path class="wx-sunway" d="${line(rise, set)}"/><path class="wx-ground" d="M${n1(X(0))} ${SKYLINE}H${n1(X(24))}"/><text class="wx-cap" x="${n1(X(0) + 4)}" y="22">太陽今天走的路</text>`;
      late = tag(rise, "日出", q.rise, true) + tag(set, "日落", q.set);
      s += `<g class="wx-orb"><g class="is-sun">${Array.from({ length: 8 }, (_, i) => `<path d="M0 -14v-5" transform="rotate(${i * 45})"/>`).join("")}<circle r="10"/></g><path class="is-moon" d="M4 -10A10 10 0 1 0 10 4A8 8 0 0 1 4 -10Z"/></g>`;
    }
    s += `<path class="wx-axis" d="M${n1(X(0))} ${BASE}H${n1(X(24))}"/>`;
    for (const h of [0, 6, 12, 18, 24]) s += `<path class="wx-axis" d="M${n1(X(h))} ${BASE}v5"/><text class="wx-tick${h === 0 ? " is-start" : h === 24 ? " is-end" : ""}" x="${n1(X(h) + (h === 0 ? -8 : h === 24 ? 8 : 0))}" y="${H - 4}">${h === 12 ? "中午" : h === 0 ? "半夜" : h === 24 ? "半夜" : h === 6 ? "早上 6 點" : "傍晚 6 點"}</text>`;
    const at = X(hour(now));
    s += `<path class="wx-nowline" d="M${n1(at)} 6V${BASE}"/>${late}`;
    if (has) s += `<text class="wx-cap" x="${n1(X(0) + 4)}" y="22">氣溫</text><text class="wx-cap" x="${n1(X(0) + 4)}" y="${R0 - 8}">下雨的機會</text>`;
    return { html: `<svg class="wx-svg" viewBox="0 0 ${w} ${H}" width="${w}" height="${H}" aria-hidden="true">${s}</svg>`, has, X };
  }
  // 報讀軟體用的表
  const tableHTML = (now) => {
    const q = W.day(now);
    return q.hours.length ? `<table class="wx-table"><caption>今天每個小時的氣溫和下雨的機會</caption><tr><th scope="col">時間</th><th scope="col">氣溫</th><th scope="col">下雨的機會</th></tr>${q.hours.map((v) => `<tr><th scope="row">${v.h} 點</th><td>${round(v.t)} 度</td><td>${v.pop === null ? "不知道" : round(v.pop) + "%"}</td></tr>`).join("")}</table>` : "";
  };

  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 4.800v14.400L19.500 12Z"/></svg>',
    STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
  // 打開「今天的天氣」。o：{ icon, zh(text), hold(date|null)：小鎮先變成那個時候的樣子, close() }。回傳關掉的函式
  function open(box, o) {
    const sfx = (n) => L.Sfx && L.Sfx.play(n);
    const x = document.createElement("section");
    x.className = "wx";
    x.setAttribute("role", "dialog");
    x.setAttribute("aria-label", "今天的天氣");
    box.append(x);
    let held = null, // 拉到幾分（0–1440），空的是現在
      raf = 0,
      last = "";
    const calm = Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const real = () => new Date();
    const at = () => {
      const d = real();
      return held === null ? d : new Date(d.getFullYear(), d.getMonth(), d.getDate(), floor(held / 60), floor(held % 60));
    };
    const mins = (d) => d.getHours() * 60 + d.getMinutes();
    function draw() {
      const now = real(),
        p = W.prefs(),
        w = W.now(now),
        night = W.phase(now) === "night",
        hand = W.hand(now),
        city = W.city();
      const time = p.got ? new Date(p.got.at) : null;
      x.innerHTML = `<div class="wx-in zy-on">
        <button type="button" class="tn-x" aria-label="關起來">${o.icon("x")}</button>
        <div class="wx-now">${icon(w.kind, night)}<div><h2>${w.from === "none" ? "今天的天氣" : `${w.name}${w.from !== "hand" && w.t !== null ? `　${deg(w.t)}` : ""}`}</h2><p class="wx-tip">${advice(now)}</p></div></div>
        <div class="wx-day"><p class="wx-read"><output for="wx-range"></output>${calm ? "" : `<button type="button" class="wx-play" aria-pressed="false">${PLAY}<span>看一整天</span></button>`}</p><div class="wx-plot"><div class="wx-draw"></div><input type="range" id="wx-range" min="0" max="1435" step="5" value="${mins(now)}" aria-label="看今天的哪個時候"></div>${tableHTML(now)}</div>
        <div class="wx-hand" role="group" aria-labelledby="wx-hand-t"><p id="wx-hand-t">窗外不一樣嗎？自己改：</p><div class="wx-kinds">${Object.keys(W.KINDS).map((k) => `<button type="button" data-k="${k}" aria-pressed="${hand === k}">${icon(k, false)}<span>${W.KINDS[k].name}</span></button>`).join("")}</div></div>
        <div class="wx-foot"><label>住在 <select aria-label="住在哪個縣市">${W.CITIES.map((c) => `<option value="${c.id}"${c.id === city.id ? " selected" : ""}>${c.name}</option>`).join("")}</select></label>${hand && w.real ? `<button type="button" class="wx-back">照查到的</button>` : ""}<button type="button" class="wx-off">${p.off ? "開始查天氣" : "不要查天氣"}</button><p>${p.off ? "沒有連上網路查天氣。" : `${time ? `${time.getMonth() + 1}/${time.getDate()} ${String(time.getHours()).padStart(2, "0")}:${String(time.getMinutes()).padStart(2, "0")} 查到的。` : navigator.onLine === false ? "現在沒有網路，連上以後會再查。" : W.failed() ? "這次沒有查到，過幾分鐘會再查。" : "正在查……"}只送出縣市的位置，不會送出名字和學習紀錄。`} <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Weather data by Open-Meteo.com</a></p></div></div>`;
      dress(x);
      bind();
      plot();
      read();
    }
    function plot() {
      const box2 = x.querySelector(".wx-draw"),
        w = floor(x.querySelector(".wx-plot").clientWidth);
      if (w < 60) return;
      const c = chartHTML(w, real());
      box2.innerHTML = c.html + '<i class="wx-line"></i>';
      x.querySelector(".wx-day").classList.toggle("is-empty", !c.has);
      place();
    }
    // 把手的直線
    function place() {
      const line = x.querySelector(".wx-line"),
        w = x.querySelector(".wx-plot").clientWidth;
      const m = held === null ? mins(real()) : held,
        px = PAD + (m / 1440) * (w - PAD * 2);
      if (line) line.style.left = n1(px) + "px";
      const orb = x.querySelector(".wx-orb");
      if (!orb) return;
      const v = sunWay(real()),
        a = v.alt(m / 60);
      orb.setAttribute("transform", `translate(${n1(px)} ${n1(v.y(a))})`);
      orb.classList.toggle("is-down", a < -0.8);
    }
    function read() {
      const d = at(),
        w = W.now(d),
        out = x.querySelector("output"),
        r = x.querySelector("input");
      const text = `${held === null ? "現在" : clock(d)}`,
        more = w.from === "none" ? "" : w.from === "hand" ? w.name : `${w.name}　${deg(w.t)}${w.pop === null || w.pop === undefined ? "" : `　下雨的機會 ${round(w.pop)}%`}`;
      out.innerHTML = `<b>${text}</b>${more}`;
      r.setAttribute("aria-valuetext", `${text}${more ? `，${more.replace(/　/g, "，").replace("°", " 度")}` : ""}`);
      place();
    }
    const show = () => {
      read();
      o.hold(held === null ? null : at());
    };
    function halt() {
      cancelAnimationFrame(raf);
      raf = 0;
      const b = x.querySelector(".wx-play");
      if (b) {
        b.setAttribute("aria-pressed", "false");
        b.innerHTML = `${PLAY}<span>看一整天</span>`;
      }
    }
    // 十六秒走完一天：從現在開始，繞一圈回到現在
    function run() {
      const r = x.querySelector("input"),
        b = x.querySelector(".wx-play"),
        from = held === null ? mins(real()) : held,
        t0 = performance.now();
      b.setAttribute("aria-pressed", "true");
      b.innerHTML = `${STOP}<span>停</span>`;
      const step = (t) => {
        const u = (t - t0) / 16000;
        if (u >= 1 || !x.isConnected) {
          halt();
          held = null;
          r.value = String(mins(real()));
          return show();
        }
        held = (from + u * 1440) % 1440;
        r.value = String(round(held / 5) * 5);
        show();
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }
    function bind() {
      x.querySelector(".tn-x").onclick = () => (sfx("tap"), shut());
      const r = x.querySelector("input"),
        b = x.querySelector(".wx-play");
      r.oninput = () => {
        halt();
        held = Number(r.value);
        show();
      };
      if (b) b.onclick = () => (sfx("pop"), raf ? (halt(), show()) : run());
      x.querySelectorAll("[data-k]").forEach((q) => (q.onclick = () => (sfx("pop"), halt(), (held = null), o.hold(null), W.setHand(W.hand() === q.dataset.k ? null : q.dataset.k), o.zh && o.zh(advice()))));
      x.querySelector("select").onchange = (e) => (halt(), (held = null), o.hold(null), W.setCity(e.target.value));
      const back = x.querySelector(".wx-back");
      if (back) back.onclick = () => (sfx("tap"), W.setHand(null));
      x.querySelector(".wx-off").onclick = () => (sfx("tap"), W.setOff(!W.prefs().off));
    }
    // 查到新的、改了設定：重畫，焦點留在原來的地方
    const redraw = () => {
      const f = document.activeElement,
        k = f && x.contains(f) ? (f.dataset.k ? `[data-k="${f.dataset.k}"]` : f.matches("select") ? "select" : f.matches(".wx-off") ? ".wx-off" : f.matches(".wx-back") ? `[data-k]` : f.matches("input") ? "input" : "") : "";
      const top = x.scrollTop;
      if (raf) return; // 正在演一整天：演完再說
      draw();
      x.scrollTop = top;
      if (k && x.querySelector(k)) x.querySelector(k).focus({ preventScroll: true });
    };
    const off = W.on(redraw);
    const seen = new ResizeObserver(() => {
      const w = String(x.clientWidth);
      if (w !== last) ((last = w), x.querySelector(".wx-plot") && plot());
    });
    draw();
    last = String(x.clientWidth);
    seen.observe(x);
    W.refresh();
    let done = false;
    function shut() {
      if (done) return;
      done = true;
      halt();
      off();
      seen.disconnect();
      x.remove();
      o.hold(null);
      o.close();
    }
    return { shut, el: x };
  }

  // ---------- 平面的小鎮：天空的顏色、雲、雨、雪、霧、閃電 ----------
  // box：.tn 那一塊；o：{ light(date, night)：換太陽或月亮, page：小鎮頁（太陽會照時間走） }
  const UMB = `<g class="tn-umb" aria-hidden="true" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"><path d="M142 -16V92q0 9 -8 9t-8 -8"/><path d="M80 -14Q88 -72 142 -76Q196 -72 204 -14Q194 -26 183 -14Q172 -26 162 -14Q152 -26 142 -14Q132 -26 122 -14Q112 -26 101 -14Q90 -26 80 -14Z" fill="#e4483b"/><path d="M101 -14Q106 -58 142 -76Q128 -48 122 -14Q112 -26 101 -14Z" fill="#fffdf6"/><path d="M162 -14Q156 -48 142 -76Q178 -58 183 -14Q172 -26 162 -14Z" fill="#fffdf6"/><path d="M142 -76v-9"/></g>`;
  function flat(box, o = {}) {
    const calm = Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const c = document.createElement("canvas");
    c.className = "tn-fall";
    c.setAttribute("aria-hidden", "true");
    const lid = document.createElement("i");
    lid.className = "tn-lid"; // 一整片雲
    lid.setAttribute("aria-hidden", "true");
    box.append(lid, c);
    const G = c.getContext("2d");
    let wx = null,
      raf = 0,
      held = null,
      away = false,
      flash = 0,
      next = 0,
      t0 = performance.now(),
      sig = "";
    const R = (i, k) => {
      const v = sin(i * 127.1 + k * 311.7) * 43758.5453;
      return v - floor(v);
    };
    function set(date) {
      const now = date || new Date(),
        phase = W.phase(now),
        night = phase === "night";
      wx = W.sky(now);
      if (o.page) {
        for (const p of ["dawn", "day", "dusk", "night"]) box.classList.toggle("sky-" + p, p === phase);
        box.classList.toggle("is-night", night);
      }
      box.dataset.wx = wx.kind;
      box.classList.toggle("is-cold", wx.cold);
      const k = `${night}|${o.page ? round(wx.side * 40) : 0}|${wx.kind}`;
      if (k !== sig) {
        sig = k;
        if (o.light) o.light(now, night, wx);
      }
      if (o.sky) o.sky(wx);
      go();
    }
    const falling = () => wx && (wx.rain > 0.05 || wx.snow > 0.05);
    function go() {
      if (!raf && !away && falling()) ((t0 = performance.now()), (raf = requestAnimationFrame(frame)));
      if (!falling()) (cancelAnimationFrame(raf), (raf = 0), G.clearRect(0, 0, c.width, c.height));
    }
    function frame(ts) {
      raf = 0;
      if (away || !falling()) return;
      const w = c.clientWidth,
        h = c.clientHeight,
        k = min(1.5, g.devicePixelRatio || 1);
      if (!w || !h) return void (raf = calm ? 0 : requestAnimationFrame(frame));
      if (c.width !== round(w * k) || c.height !== round(h * k)) ((c.width = round(w * k)), (c.height = round(h * k)));
      G.setTransform(k, 0, 0, k, 0, 0);
      G.clearRect(0, 0, w, h);
      const t = (calm ? 1.7 : (ts - t0) / 1000) + 3,
        night = box.classList.contains("is-night"),
        road = h - (h > 300 ? 34 : 20);
      G.lineCap = "round";
      if (wx.snow > wx.rain) {
        const n = round(40 + 130 * wx.snow);
        G.fillStyle = "#ffffff";
        G.strokeStyle = night ? "rgba(160,190,205,.7)" : "rgba(90,125,140,.55)";
        G.lineWidth = 1.4;
        for (let i = 0; i < n; i++) {
          const v = 34 + R(i, 1) * 42,
            y = (R(i, 2) * h + t * v) % (h + 20) - 10,
            x = (R(i, 3) * w + sin(t * (0.6 + R(i, 4)) + i) * 16 + (y / h) * wx.dir * wx.wind * 120 + w) % w,
            r = 2.4 + R(i, 5) * 3;
          G.beginPath();
          G.arc(x, y, r, 0, PI * 2);
          G.fill();
          G.stroke();
        }
      } else {
        const n = round(30 + 190 * wx.rain),
          lean = wx.dir * (0.1 + wx.wind * 0.42);
        G.strokeStyle = night ? "rgba(190,222,240,.62)" : "rgba(38,92,124,.62)";
        for (let i = 0; i < n; i++) {
          const v = 620 + R(i, 1) * 360,
            H2 = h + 60,
            y = (R(i, 2) * H2 + t * v) % H2 - 40,
            x = (((R(i, 3) * (w + 200) + y * lean) % (w + 60)) + w + 60) % (w + 60) - 30,
            l = 13 + R(i, 4) * 15;
          G.lineWidth = 1.6 + R(i, 5) * 1.4;
          G.beginPath();
          G.moveTo(x, y);
          G.lineTo(x + lean * l, y + l);
          G.stroke();
        }
        // 路上的小水花
        G.lineWidth = 2;
        for (let i = 0; i < 6 + 22 * wx.rain; i++) {
          const q = t * (1.5 + R(i, 6)) + R(i, 7) * 9,
            u = q % 1,
            m = floor(q),
            x = R(i + m * 13, 8) * w,
            y = road + (R(i + m, 9) - 0.4) * (h > 300 ? 40 : 22),
            a = 1 - u;
          G.globalAlpha = a;
          G.beginPath();
          G.ellipse(x, y, 3 + u * 9, 1 + u * 3, 0, PI, PI * 2);
          G.stroke();
          G.globalAlpha = 1;
        }
      }
      // 閃電：六秒以上才一次，亮一下就好
      if (wx.storm > 0.3 && !calm) {
        if (!next) next = t + 2.2;
        if (t > next) ((flash = t), (next = t + 7 + R(floor(t), 3) * 9), o.thunder && o.thunder());
        const u = t - flash;
        if (flash && u < 0.42) {
          G.fillStyle = `rgba(255,252,230,${n1(0.34 * (1 - u / 0.42) * 10) / 10})`;
          G.fillRect(0, 0, w, h);
          const x = (0.18 + R(floor(flash), 5) * 0.64) * w,
            s = max(0.6, h / 620);
          G.beginPath();
          [[8, 0], [-20, 74], [2, 74], [-16, 150], [40, 52], [14, 52], [34, 0]].forEach(([a, b], i) => G[i ? "lineTo" : "moveTo"](x + a * s, 20 + b * s));
          G.closePath();
          G.fillStyle = "#f7c93c";
          G.strokeStyle = INK;
          G.lineWidth = 4;
          G.lineJoin = "round";
          G.globalAlpha = 1 - max(0, u - 0.25) / 0.17;
          G.fill();
          G.stroke();
          G.globalAlpha = 1;
        }
      }
      if (!calm) raf = requestAnimationFrame(frame);
    }
    const eye = new IntersectionObserver((l) => {
      away = !l[l.length - 1].isIntersecting;
      go();
    });
    eye.observe(box);
    const size = new ResizeObserver(() => calm && falling() && !raf && (raf = requestAnimationFrame(frame)));
    size.observe(c);
    const off = W.on(() => held === null && set());
    const tick = setInterval(() => !document.hidden && held === null && set(), 60e3);
    set();
    return {
      set,
      hold(d) {
        held = d;
        set(d || undefined);
      },
      get wx() {
        return wx;
      },
      stop() {
        cancelAnimationFrame(raf);
        raf = 0;
        away = true;
        eye.disconnect();
        size.disconnect();
        off();
        clearInterval(tick);
        c.remove();
        lid.remove();
        delete box.dataset.wx;
      },
    };
  }

  L.WeatherUI = { icon, dress, chip, chipOn, chipInner, chipLabel, advice, spoken, clock, chartHTML, open, flat, UMB };
  void cos;
})(typeof window !== "undefined" ? window : globalThis);
