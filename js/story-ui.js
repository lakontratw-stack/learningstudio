(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 立體故事書：書架和看書的畫面（2026-12-23）。
  // 書是真的立體的（js/world3d.js，用 WebGL 畫，要看書才載入）；不能畫立體的裝置換成平面的圖，故事一樣能讀。
  // d：{ icon, E, sid, name, grade, tot, state(), mutate, go(hash), zh(字), quiet(), finish(書, 路), score(書, 分) }
  if (typeof document === "undefined") {
    L.StoryUI = {};
    return;
  }
  const S = L.Stories,
    A = L.StoryArt,
    T = L.TownArt;
  const { C, INK, PAPER } = T;
  // 點到什麼，出什麼聲音
  const TAP = { 小熊心: "heart", 小熊: "wood", "long-drum": "drum", 公車: "horn", 老電話: "bell", 收音機: "chalk", 彈珠罐: "coin", 彈珠: "coin", 等攤: "coin", 餅乾盒: "wood", 石牆: "wood", 石頭: "wood", 菜宅: "wood", 阿羅: "motor", 新機: "motor", 漁船: "horn", 小七: "star", 天線: "star", 控制臺: "star", camera: "camera", "alarm-clock": "chime", 紙袋: "chime", scissors: "chalk", droplet: "bubble", whale: "bubble", 青蛙: "bubble", 大雨雲: "rain", 噴嚏: "steam", 象: "horn", 象圍巾: "horn", 火車圍: "train", 腳踏車: "coin", 騎車: "coin", 棒子: "wood", door: "wood", window: "wood", 日曆: "flip", 信: "flip", 藏寶圖: "flip", 筆記本: "flip", 校史: "flip", 謝卡: "flip" };
  const wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const n0 = (v) => Math.round(v * 10) / 10;
  const still = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const sfx = (n, k) => L.Sfx && L.Sfx.play(n, k);
  const el = (html) => {
    const x = document.createElement("template");
    x.innerHTML = html.trim();
    return x.content.firstElementChild;
  };
  const rnd = (a) => {
    const x = Math.sin(a * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const NUM = S.NUM;
  let d = null,
    live = null; // 正在看的那一本

  // ---------- 封面（500 × 540） ----------
  const DECO = {
    rain: (f) => Array.from({ length: 34 }, (_, i) => `<path d="M${(rnd(i) * 500).toFixed(0)} ${(rnd(i + 40) * 520).toFixed(0)}l-7 26" stroke="${f}" stroke-width="4" opacity=".34"/>`).join(""),
    storm: (f) => Array.from({ length: 40 }, (_, i) => `<path d="M${(rnd(i) * 540).toFixed(0)} ${(rnd(i + 40) * 520).toFixed(0)}l-26 40" stroke="${f}" stroke-width="4" opacity=".26"/>`).join(""),
    star: (f) => Array.from({ length: 30 }, (_, i) => { const x = rnd(i) * 480 + 10, y = rnd(i + 40) * 420 + 10, q = 3 + rnd(i + 9) * 7; return `<path d="M${x.toFixed(0)} ${(y - q).toFixed(0)}q1 ${q} ${q} ${q}q-${q} 1 -${q} ${q}q-1 -${q} -${q} -${q}q${q} -1 ${q} -${q}Z" fill="${f}" opacity="${(0.35 + rnd(i + 3) * 0.5).toFixed(2)}"/>`; }).join(""),
    snow: () => Array.from({ length: 44 }, (_, i) => `<circle cx="${(rnd(i) * 500).toFixed(0)}" cy="${(rnd(i + 40) * 520).toFixed(0)}" r="${(3 + rnd(i + 9) * 6).toFixed(1)}" fill="#fff" opacity=".9"/>`).join("") + '<path d="M0 470Q120 436 250 462T500 452V540H0Z" fill="#fff"/>',
    beam: () => '<path d="M402 410L30 20V-20H520V60Z" fill="#ffe9a3" opacity=".2"/><path d="M402 410L130 -10H470Z" fill="#fff1c4" opacity=".22"/>',
    road: () => '<path d="M0 452H500V540H0Z" fill="#6f7a7f"/><path d="M20 496H70M120 496H170M220 496H270M320 496H370M420 496H470" stroke="#fffdf6" stroke-width="8"/><circle cx="420" cy="250" r="40" fill="#fff" opacity=".28"/><circle cx="70" cy="280" r="54" fill="#fff" opacity=".2"/>',
    grid: () => `<path d="M0 90H500M0 180H500M0 270H500M0 360H500M0 450H500M100 0V540M200 0V540M300 0V540M400 0V540" stroke="#fff" stroke-width="3" opacity=".2"/>`,
    dot: (f) => Array.from({ length: 56 }, (_, i) => `<circle cx="${(i % 8) * 66 + (Math.floor(i / 8) % 2 ? 33 : 0) + 4}" cy="${Math.floor(i / 8) * 80 + 26}" r="9" fill="${f}" opacity=".2"/>`).join(""),
    wave: () => [430, 462, 494].map((y, k) => `<path d="M-20 ${y}${"q25 -26 50 0t50 0".repeat(6)}V560H-20Z" fill="#fff" opacity="${0.24 + k * 0.16}"/>`).join(""),
    firefly: (f) => Array.from({ length: 18 }, (_, i) => { const x = (rnd(i) * 480 + 10).toFixed(0), y = (rnd(i + 40) * 460 + 20).toFixed(0); return `<circle cx="${x}" cy="${y}" r="13" fill="${f}" opacity=".18"/><circle cx="${x}" cy="${y}" r="4.5" fill="${f}"/>`; }).join("") + '<path d="M0 470Q140 440 300 468T500 456V540H0Z" fill="#24534e"/>',
    lamp: () => `<path d="M-10 190Q120 250 250 200T510 196" fill="none" stroke="${INK}" stroke-width="5"/>` + [60, 150, 330, 430].map((x, i) => `<g transform="translate(${x} ${222 - (i % 2) * 8})"><ellipse cx="0" cy="22" rx="24" ry="19" fill="${i % 2 ? "#ffb14a" : "#e4483b"}" stroke="${INK}" stroke-width="5"/><path d="M0 -6V4M0 41V52M-9 5V39M9 5V39" stroke="${INK}" stroke-width="4"/></g>`).join(""),
    paw: (f) => [[60, 260], [120, 210], [390, 236], [446, 284], [420, 60], [470, 120]].map(([x, y]) => `<g fill="${f}" opacity=".28"><ellipse cx="${x}" cy="${y}" rx="15" ry="12"/><circle cx="${x - 16}" cy="${y - 17}" r="6.5"/><circle cx="${x - 5}" cy="${y - 23}" r="6.5"/><circle cx="${x + 7}" cy="${y - 23}" r="6.5"/><circle cx="${x + 18}" cy="${y - 16}" r="6.5"/></g>`).join(""),
    lane: () => '<path d="M-20 560L170 210M100 560L226 210M250 560V210M400 560L274 210M520 560L330 210" stroke="#fff" stroke-width="6" opacity=".55"/>',
    wood: () => Array.from({ length: 9 }, (_, i) => `<path d="M-10 ${40 + i * 60}Q130 ${20 + i * 60 + rnd(i) * 30} 260 ${44 + i * 60}T520 ${34 + i * 60}" fill="none" stroke="#2b1410" stroke-width="5" opacity=".22"/>`).join(""),
    stamp: (f) => `<g transform="translate(8 128)"><path d="M340 40h110v130H340Z" fill="none" stroke="${f}" stroke-width="5" stroke-dasharray="10 9" opacity=".5"/><path d="M280 60q40 24 80 0t80 0M280 90q40 24 80 0t80 0M280 120q40 24 80 0t80 0" fill="none" stroke="${INK}" stroke-width="5" opacity=".18"/></g>`,
    space: () => DECO.star("#fff6d8") + '<path d="M0 480Q250 420 500 480V540H0Z" fill="#a9a79f"/><ellipse cx="90" cy="506" rx="34" ry="9" fill="#8d8b83"/><ellipse cx="420" cy="512" rx="44" ry="10" fill="#8d8b83"/>',
  };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const TT = { "g2-bus": 4, "g2-wednesday": 4, "g4-market": 3, "g5-radio": 4, "g5-robot": 4, "g6-plaque": 4, "g6-moon": 6 };
  const memo = new Map();
  // 英文書名：照單字換行，一行歪一點點
  function enTitle(s) {
    const rows = [];
    for (const w of s.t.split(" ")) {
      const last = rows[rows.length - 1];
      if (last !== undefined && (last + " " + w).length <= (s.t.length > 20 ? 12 : 11)) rows[rows.length - 1] = last + " " + w;
      else rows.push(w);
    }
    const z = Math.min(rows.length > 2 ? 62 : 78, 455 / (Math.max(...rows.map((x) => x.length)) * 0.6));
    return rows.map((row, r) => `<text class="en" x="250" y="${(rows.length > 2 ? 72 : rows.length > 1 ? 92 : 122) + r * z * 1.06}" font-size="${z.toFixed(0)}" transform="rotate(${r % 2 ? 2.4 : -2.4} 250 100)">${esc(row)}</text>`).join("");
  }
  // 世說新語的封面：一本線裝書。左邊是線，右上角是一條書籤紙，直直的寫著書名
  function faceOld(s) {
    const c = s.c,
      n = s.t.length,
      z = Math.min(56, 312 / n),
      h = n * z * 1.1 + 34,
      x = 418;
    const cloth = Array.from({ length: 23 }, (_, i) => `<path d="M${-540 + i * 50} 540L${i * 50} 0M${i * 50} 540L${-540 + i * 50} 0" stroke="#fff" stroke-width="2" opacity=".07"/>`).join("");
    const sew = [42, 194, 346, 498].map((y) => `<path d="M0 ${y}H40" stroke="#f6ecd2" stroke-width="5"/>`).join("") + '<path d="M40 -4V544" stroke="#f6ecd2" stroke-width="5"/><path d="M0 30L40 42M0 510L40 498" stroke="#f6ecd2" stroke-width="5"/>';
    const title = [...s.t].map((ch, i) => `<text x="${x}" y="${(44 + z * 0.84 + i * z * 1.1).toFixed(1)}" font-size="${z.toFixed(0)}">${esc(ch)}</text>`).join("");
    return `<rect width="500" height="540" fill="${c.bg}"/>${cloth}<path d="M40 0H500V540H40Z" fill="none"/><ellipse cx="200" cy="300" rx="148" ry="196" fill="#fff6dc" opacity=".16"/>${sew}<g class="tn-it">${c.items.map(([k, a, b, q]) => A.put(k, a + 8, b, q)).join("")}</g><rect x="${x - 43}" y="26" width="86" height="${h.toFixed(0)}" fill="#fff8e6" stroke="${INK}" stroke-width="4"/><rect x="${x - 35}" y="34" width="70" height="${(h - 16).toFixed(0)}" fill="none" stroke="#cf4a34" stroke-width="2.500"/><g class="ct" fill="${INK}">${title}</g><g transform="translate(${x} ${(h + 60).toFixed(0)})"><rect x="-25" y="-21" width="50" height="50" rx="6" fill="#cf4a34" stroke="${INK}" stroke-width="3"/><g class="ct" fill="#fff8e6">${[...s.ch].map((ch, i) => `<text x="0" y="${(1 + i * 21).toFixed(0)}" font-size="20">${ch}</text>`).join("")}</g></g>`;
  }
  function face(s) {
    if (memo.has(s.id)) return memo.get(s.id);
    if (s.w) {
      memo.set(s.id, faceOld(s));
      return memo.get(s.id);
    }
    const c = s.c,
      cut = TT[s.id] || s.cut || 0,
      lines = cut ? [s.t.slice(0, cut), s.t.slice(cut)] : [s.t],
      z = Math.min(cut ? 70 : 92, 440 / Math.max(...lines.map((x) => x.length))),
      play = s.g <= 3 ? 1 : 0;
    const title = s.en ? enTitle(s) : lines
      .map((row, r) =>
        [...row]
          .map((ch, i) => {
            const x = 250 + (i - (row.length - 1) / 2) * z * 1.02,
              y = (cut ? 92 : z < 74 ? 96 : 118) + r * z * 1.12 + (play ? Math.sin(i * 2.3 + s.g + r) * 7 : 0);
            return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${z.toFixed(0)}"${play ? ` transform="rotate(${(Math.sin(i * 1.7 + s.t.length + r) * 5).toFixed(1)} ${x.toFixed(1)} ${(y - z * 0.36).toFixed(1)})"` : ""}>${esc(ch)}</text>`;
          })
          .join(""),
      )
      .join("");
    const out = `<rect width="500" height="540" fill="${c.bg}"/>${(DECO[c.deco] || (() => ""))(c.fg)}<g class="tn-it">${c.items.map(([n, x, y, h]) => A.put(n, x, y, h)).join("")}</g><g class="ct" fill="${c.fg}"${c.ink ? "" : ` stroke="rgba(8,24,30,.34)" stroke-width="5" paint-order="stroke"`}>${title}</g><g transform="translate(46 512)"><rect x="-26" y="-25" width="118" height="36" rx="18" fill="${PAPER}" stroke="${INK}" stroke-width="4"/><text x="33" y="1" font-size="21" fill="${INK}" class="cg">${s.badge || `${NUM[s.g]}年級`}</text></g>`;
    memo.set(s.id, out);
    return out;
  }
  const FACE_CSS =
    `.tn-it,.tn-it .tn{fill:none;stroke:${INK};stroke-width:5;stroke-linejoin:round;stroke-linecap:round}.tn-it text{stroke:none;font-family:"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;font-weight:700;text-anchor:middle}.kp-ink *:not([fill="none"]){fill:${INK}}.kp-ink *{stroke:${INK};stroke-width:var(--kp);stroke-linejoin:round;stroke-linecap:round}` +
    `.ct text{font-family:"Studio Serif","Songti TC","Noto Serif TC","Noto Serif CJK TC","PMingLiU",serif;font-weight:900;text-anchor:middle}.ct text.en{font-family:"Arial Rounded MT Bold","Avenir Next","Trebuchet MS",Verdana,sans-serif}.cg{font-family:"PingFang TC","Noto Sans TC",sans-serif;font-weight:700;text-anchor:middle}`;
  const cover = (s, cls = "") => `<svg class="sy-face${cls ? " " + cls : ""}" viewBox="0 0 500 540" role="img" aria-label="${esc(s.t)}的封面">${face(s)}</svg>`;
  // 封面畫成一張圖，貼到立體的書上
  function coverCanvas(s) {
    return new Promise((ok) => {
      const img = new Image(),
        c = document.createElement("canvas");
      c.width = 1000;
      c.height = 1080;
      img.onload = () => (c.getContext("2d").drawImage(img, 0, 0, 1000, 1080), ok(c));
      img.onerror = () => {
        const q = c.getContext("2d");
        q.fillStyle = s.c.bg;
        q.fillRect(0, 0, 1000, 1080);
        ok(c);
      };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1080" viewBox="0 0 500 540"><style>${FACE_CSS}${A.BUDDY}</style>${face(s)}</svg>`);
    });
  }

  // ---------- 書架 ----------
  const ends = (v) => `<span class="sy-ends" role="img" aria-label="兩個結局看過 ${v ? (v[2] & 1) + (v[2] >> 1) : 0} 個">${[1, 2].map((b) => `<i class="${v && v[2] & b ? "is-got" : ""}"></i>`).join("")}</span>`;
  function book3d(s, v, i) {
    return `<a class="sy-book" href="#story/${s.id}" style="--bg:${s.c.bg};--fg:${s.c.fg};--i:${i}"><span class="sy-nook"><span class="sy-vol"><span class="sy-pages" aria-hidden="true"></span><span class="sy-back" aria-hidden="true"></span><span class="sy-spine" aria-hidden="true"></span><span class="sy-cover">${cover(s)}<i aria-hidden="true"></i></span><span class="sy-light" aria-hidden="true"></span></span></span><span class="sy-cap"><b class="zy-on">${s.t}</b><small class="zy-on">${s.by}</small><span class="sy-meta">${ends(v)}<em>${v ? `讀過 ${v[0]} 次` : `大約 ${S.minutes(s)} 分鐘`}</em></span></span></a>`;
  }
  let shown = 0;
  function shelf(main, deps, pick) {
    leave();
    d = deps;
    const rec = S.record(d.state(), d.sid).b;
    const g0 = pick || shown || d.grade || 1;
    shown = g0;
    const got = S.done(d.state(), d.sid).filter((id) => !S.get(id).w).length,
      n = S.endings(d.state(), d.sid);
    main.innerHTML = `<section class="sy-shelf" style="--n:${g0}"><header class="sy-head"><div>${L.StoryUI.racks ? L.StoryUI.racks(false) : ""}<h1 class="display">立體故事書</h1><p class="lead">打開來，紙片會自己站起來。故事走到一半，換你決定接下來怎麼做，所以每一本都有兩個結局</p><p class="sy-sum"><b>${got}</b><span>本讀過了</span><b>${n}</b><span>個結局</span></p></div>${(({ next, seen }) => `<a class="sy-today" href="#story/${next.id}">${mini(next)}<span class="sy-today-t"><small>${seen ? "還有一個結局沒看過" : "接著讀這一本"}</small><b>${d.E(next.t)}</b></span></a>`)(card(deps))}</header>
      <div class="sy-tabs" role="tablist" aria-label="哪一個年級的故事">${[1, 2, 3, 4, 5, 6].map((k) => `<button type="button" role="tab" id="sy-t${k}" aria-controls="sy-row" aria-selected="${k === g0}" tabindex="${k === g0 ? 0 : -1}" data-g="${k}">${NUM[k]}年級</button>`).join("")}</div>
      <div class="sy-row" id="sy-row" role="tabpanel" aria-labelledby="sy-t${g0}"></div>
      <div class="sy-case" aria-label="全部的書"><h2>整個書櫃</h2><div class="sy-spines">${S.all.map((s) => `<a href="#story/${s.id}" class="${rec[s.id] ? "is-read" : ""}" style="--bg:${s.c.bg};--fg:${s.c.ink ? INK : s.c.fg};--h:${(0.82 + rnd(s.t.length + s.g * 3 + s.id.length) * 0.18).toFixed(2)}" title="${s.t}"><span>${s.t}</span></a>`).join("")}</div></div></section>`;
    const row = main.querySelector(".sy-row");
    const fill = (k) => {
      row.innerHTML = S.by(k).map((s, i) => book3d(s, rec[s.id], i)).join("");
      row.setAttribute("aria-labelledby", `sy-t${k}`);
    };
    fill(g0);
    const tabs = [...main.querySelectorAll('[role="tab"]')];
    const choose = (b, focus) => {
      tabs.forEach((x) => (x.setAttribute("aria-selected", String(x === b)), (x.tabIndex = x === b ? 0 : -1)));
      shown = Number(b.dataset.g);
      fill(shown);
      if (focus) b.focus();
      sfx("flip");
    };
    tabs.forEach((b, i) => {
      b.onclick = () => choose(b);
      b.onkeydown = (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (step) (e.preventDefault(), choose(tabs[(i + step + 6) % 6], true));
      };
    });
  }
  // 課程頁、今天頁的小卡：一本攤開一點點的書。both：世說新語也算，一天輪一種
  function card(deps, both) {
    d = deps;
    const rec = S.record(d.state(), d.sid).b,
      day = new Date().getDate(),
      mine = S.by(d.grade || 1),
      book = mine.find((s) => !rec[s.id]) || mine.find((s) => rec[s.id][2] !== 3),
      // 世說新語：一卷一卷往下讀，先挑這個年級讀得懂的
      lore = both && [0, 1, 6].map((up) => S.old.find((s) => s.g <= (d.grade || 1) + up && !rec[s.id])).find(Boolean),
      next = (day % 2 ? lore || book : book || lore) || mine[day % mine.length];
    return { next, seen: Boolean(rec[next.id]) };
  }

  const tint = (s) => `color-mix(in srgb, ${s.c.bg} 36%, #fffdf6)`;
  // 小小一本攤開的立體書（課程頁、今天頁的卡片）
  function mini(s) {
    const items = s.c.items.map(([n, x, y, h], i) => `<g class="sy-up" style="transition-delay:${i * 60}ms">${A.put(n, 150 + (x - 250) * 0.42, 164 - (488 - Math.min(488, y)) * 0.4, h * 0.42)}</g>`).join("");
    return `<svg class="sy-mini" viewBox="0 0 300 204" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round"><path d="M8 186L52 140H248L292 186V194H8Z" fill="${s.c.bg}"/><path d="M18 180L58 142Q104 134 150 146V186Q92 172 18 180Z" fill="${PAPER}"/><path d="M282 180L242 142Q196 134 150 146V186Q208 172 282 180Z" fill="${PAPER}"/><path d="M58 142V76Q58 46 90 46Q98 18 134 24Q160 4 188 24Q222 20 226 48Q244 54 242 78V142Q196 134 150 146Q104 134 58 142Z" fill="${s.c.bg}" stroke="${PAPER}" stroke-width="13"/><path d="M58 142V76Q58 46 90 46Q98 18 134 24Q160 4 188 24Q222 20 226 48Q244 54 242 78V142Q196 134 150 146Q104 134 58 142Z" fill="${s.c.bg}"/></g><path d="M150 30V186" stroke="${INK}" stroke-width="2" opacity=".22"/><g class="tn-it">${items}</g></svg>`;
  }

  // ---------- 平面的場景（不能畫立體的時候） ----------
  const GROUND = { grass: ["#cfe8f2", "#cfe3a8", "#9fcb85"], meadow: ["#cfe8f2", "#cfe3a8", "#9fcb85"], rain: ["#b9cad2", "#a9c397", "#84a889"], night: ["#1f4159", "#53826d", "#2f5f5c"], starry: ["#1f4159", "#53826d", "#2f5f5c"], storm: ["#26384a", "#3f5f58", "#2f4f4c"], sea: ["#cfe8f2", "#8fcbe6", "#4a97c6"], seaside: ["#cbdadd", "#ecdcb2", "#6d9db8"], dock: ["#cfe8f2", "#c98a4b", "#4a97c6"], dockdusk: ["#f3b98c", "#b56a35", "#7d5a7c"], sky: ["#b9dff0", "#eef7fa", "#ffffff"], space: ["#161c3d", "#b9b7af", "#8d8b83"], snow: ["#c6d8e4", "#f6fafb", "#e2ecf2"], farm: ["#cfe8f2", "#d9b27a", "#9fcb85"], farmrain: ["#b9cad2", "#a68a66", "#84a889"], farmdusk: ["#f3b98c", "#cf9a5e", "#94708a"], track: ["#cfe8f2", "#d8705a", "#b9d98f"], dusktrack: ["#f3b98c", "#c4563c", "#94708a"], market: ["#1d2f45", "#565b6b", "#3f4a68"], room: ["#f6dcc0", "#e0b47c", "#c98a4b"], room2: ["#d5e6dc", "#e0b47c", "#a96f38"], roomnight: ["#77769c", "#a9805c", "#6b5a6e"], roomtorch: ["#d9cfd0", "#7a6255", "#6b5a6e"], class: ["#e8efdc", "#e6c79a", "#a96f38"], shop: ["#c99a68", "#b98a58", "#7a4a24"], hall: ["#f3e6cc", "#c97a5a", "#b2664a"], control: ["#33505f", "#6f8794", "#22343f"], yard: ["#cfe8f2", "#d9b27a", "#b9d98f"], street: ["#cfe8f2", "#8f9594", "#f3d9b0"], oldstreet: ["#cfe8f2", "#c97a5a", "#e3a27e"], guroad: ["#e6ecd4", "#cfe3a8", "#7fae72"], gumount: ["#e6ecd4", "#cfe3a8", "#6ea596"], gudry: ["#fbe3ac", "#e8c98f", "#d3965a"], guhall: ["#efe0bb", "#dcbf7d", "#a5482f"], guhallsnow: ["#e9dfc6", "#d9c08a", "#a5482f"], guhut: ["#e2cfa4", "#cfae7a", "#8a5f42"], guhutmat: ["#e2cfa4", "#efe3ae", "#8a5f42"], guhutcut: ["#e2cfa4", "#efe3ae", "#8a5f42"], guyard: ["#e6ecd4", "#ddd2b6", "#f3ead3"], gustreet: ["#cfe8f2", "#ddd2b6", "#f3ead3"], guyardsnow: ["#cddbe4", "#f6fafb", "#dbe7ee"], gufield: ["#e6ecd4", "#d9b98b", "#9cc184"], guriver: ["#e6ecd4", "#7fbfd6", "#9cc184"], gushore: ["#e6ecd4", "#c0d78c", "#7fbfd6", 42], gushoredusk: ["#f3b98c", "#cfae73", "#c98f8a", 42], gustorm: ["#b9cad2", "#68b0d6", "#4a97c6"], gusnownight: ["#34587c", "#dbe8f3", "#a9c3d6"], gusnowriver: ["#34587c", "#2f5578", "#e4eef6"], gusnowdawn: ["#d3e0e7", "#ffffff", "#e9f1f6"], gusnowsteps: ["#d3e0e7", "#ffffff", "#e9f1f6"], guhallb: ["#e3e8d3", "#b8926a", "#b9c48f"], guhallc: ["#eadfe6", "#b8926a", "#cbb59a"], guhalld: ["#f3e6cb", "#b8926a", "#d6c48e"], guhallnight: ["#5a5140", "#6b5334", "#8a7648"], gupalace: ["#f3d98f", "#b8926a", "#c04a38"], guhutnight: ["#574c3a", "#6b5334", "#8a7046"], guyardb: ["#dcebe0", "#cfe0a8", "#b4cd88"], guyardrain: ["#b9c6cc", "#b6bdb6", "#9ca6a2"], gustreetb: ["#e6efe2", "#e2cda4", "#cfb88c"], gunight: ["#22405f", "#8fa3b0", "#768b9b"], gunightriver: ["#22405f", "#5d7f6a", "#2c5377", 42], gugarden: ["#dcebe0", "#cfe3a8", "#86c6d4", 30], gugardennight: ["#22405f", "#5d7f6a", "#2c5377", 30], gudusk: ["#f3b98c", "#dcbf86", "#cfae73"], gusea: ["#dcebe0", "#8fcbe6", "#5aa7cf"] };
  const MOOD = { rain: "rain", farmrain: "rain", snow: "rain", night: "night", starry: "night", storm: "night", roomnight: "night", roomtorch: "night", market: "night", space: "night", control: "night", dockdusk: "dusk", farmdusk: "dusk", dusktrack: "dusk", dusk: "dusk", guyardsnow: "rain", gusnowdawn: "rain", gusnowsteps: "rain", gustorm: "rain", gusnownight: "night", gusnowriver: "night", guhallnight: "night", guhutnight: "night", gunight: "night", gunightriver: "night", gugardennight: "night", gudusk: "dusk", gushoredusk: "dusk", guyardrain: "rain" };
  // 平面的時候，照片也是一張拍立得
  const shot = (url, cx, by, h) => `<g transform="translate(${cx - h * 0.55} ${by - h})"><rect width="${h * 1.1}" height="${h}" fill="${PAPER}" stroke="${INK}" stroke-width="5"/><image href="${url}" x="${h * 0.06}" y="${h * 0.06}" width="${h * 0.98}" height="${h * 0.76}" preserveAspectRatio="xMidYMid slice"/></g>`;
  const moodOf = (p) => ({ dark: "night", lamp: "night", duskback: "dusk" })[(p[3] || {}).light] || MOOD[p[0]] || "day";
  function flat(p, pic) {
    const [a, b, c, dn = 0] = GROUND[p[0]] || GROUND.grass; // dn：岸邊的水要露出來多一點
    const items = p[2]
      .slice()
      .sort((x, y) => x[2] - y[2])
      .map(([n, x, z, h, o = {}]) => (pic && pic(n) ? shot(pic(n), 500 + x * 150, 440 + z * 62, h * 150) : A.put(n, 500 + x * 150 * (0.94 + z * 0.07), 432 + z * 62 - (o.y || 0) * 142, h * 150 * (1 + z * 0.05))))
      .join("");
    return `<svg class="sy-flat" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="8" y="8" width="984" height="544" rx="18" fill="${a}"/><path d="M8 372Q250 330 500 356T992 348V534Q992 552 974 552H26Q8 552 8 534Z" fill="${c}"/><path d="M8 ${398 + dn}Q260 ${372 + dn} 500 ${392 + dn}T992 ${386 + dn}V534Q992 552 974 552H26Q8 552 8 534Z" fill="${b}"/><g class="tn-it">${items}</g><rect x="8" y="8" width="984" height="544" rx="18" fill="none" stroke="${PAPER}" stroke-width="14"/><path d="M500 8V552" stroke="${INK}" stroke-width="3" opacity=".14"/></svg>`;
  }

  // ---------- 立體的部分：要看書才載入 ----------
  let lib = null;
  function load3d() {
    if (!lib)
      lib = new Promise((ok) => {
        if (g.LS3D) return ok(g.LS3D);
        const s = document.createElement("script");
        s.src = "js/world3d.js";
        s.onload = () => ok(g.LS3D || null);
        s.onerror = () => ((lib = null), ok(null));
        document.head.append(s);
      });
    return lib;
  }
  const weak = () => (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 3);
  const AMB = { rain: "rain", farmrain: "rain", storm: "storm", night: "night", starry: "night", sea: "sea", dock: "sea", dockdusk: "sea", seaside: "wind", snow: "wind", gudry: "wind", guyardsnow: "wind", gusnownight: "wind", gusnowriver: "wind", gusnowdawn: "wind", gusnowsteps: "wind", gustorm: "storm", guyardrain: "rain", gunight: "night", gunightriver: "night", gugardennight: "night", gudusk: "wind", gusea: "sea" };

  // ---------- 看書 ----------
  function leave() {
    if (!live) return;
    const v = live;
    live = null;
    v.dead = true;
    if (v.book) v.book.dispose();
    if (v.off) v.off();
    if (L.Sfx && L.Sfx.loop) L.Sfx.loop("");
    if (d) d.quiet();
    delete document.body.dataset.story;
  }
  const I = {
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    say: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10H4ZM16 9q2 3 0 6M18.6 6.6q4 5.4 0 10.8"/></svg>',
    zy: '<b aria-hidden="true">ㄅ</b>',
  };
  const readPref = () => {
    const p = L.Read && L.Read.pref ? L.Read.pref() : {};
    return typeof p.story === "boolean" ? p.story : Boolean(d.tot);
  };
  const zyNow = () => document.documentElement.classList.contains("has-zy");

  function read(main, deps, id) {
    const s = S.get(id);
    if (!s) return void (location.hash = "#story");
    if (S.ready(s) || !s.w) return void open(main, deps, s);
    // 世說新語：這一卷的故事還沒到，等一下（存在這台裝置上，通常一眨眼就到）
    leave();
    d = deps;
    const back = deps.tot ? "#tot/see/books" : `#story/shishuo/${s.vol}`;
    main.innerHTML = `<section class="sy-wait"><header class="sy-top"><div class="sy-name"><a class="sy-btn sy-x" href="${back}" aria-label="回書架">${I.x}</a></div></header><div class="sy-wait-in">${cover(s)}<p role="status"></p></div></section>`;
    const box = main.querySelector(".sy-wait"),
      say = (t) => box.isConnected && (box.querySelector("p").textContent = t);
    const slow = setTimeout(() => say("正在翻開……"), 500);
    S.need(s).then((ok) => {
      clearTimeout(slow);
      if (!box.isConnected) return;
      if (ok) return void open(main, deps, s);
      say("");
      box.querySelector("p").innerHTML = `這一卷還沒有存到這台裝置，現在又連不上網路。<span><button type="button" class="button">再試一次</button><a class="button secondary" href="${back}">回書架</a></span>`;
      box.querySelector("button").onclick = () => read(main, deps, id);
    });
  }
  // s 沒有 o（兩條路）的時候是「自己做的書」：一頁一頁看完就好（觀察本）
  function open(main, deps, s) {
    leave();
    d = deps;
    const home = s.home || (d.tot ? "#tot/see/books" : s.w ? `#story/shishuo/${s.vol}` : "#story"),
      art = d.art || A.get;
    const E = d.E;
    const v = (live = { t0: Date.now(), s, i: -1, way: null, dead: false, book: null, flat: false, max: 0, score: 0, tries: 0, turn: 0, auto: readPref(), busy: false });
    main.innerHTML = `<section class="sy${s.w ? " is-old" : ""}" data-mood="day" data-g="${s.g}" data-at="cover"><div class="sy-stage"><canvas class="sy-gl"></canvas><div class="sy-pic"></div><p class="sy-pop" hidden></p></div>
      <header class="sy-top"><div class="sy-name"><a class="sy-btn sy-x" href="${home}" aria-label="${s.o ? "回書架" : "回觀察本"}">${I.x}</a><h1 class="sy-title" tabindex="-1">${E(s.t)}</h1></div><div class="sy-tools"><button type="button" class="sy-btn sy-auto" aria-pressed="${v.auto}">${I.say}<span>念給我聽</span></button><button type="button" class="sy-btn sy-zy" aria-label="注音" aria-pressed="${zyNow()}">${I.zy}</button></div></header>
      <button type="button" class="sy-turn sy-prev" aria-label="上一頁" hidden>${I.prev}</button><button type="button" class="sy-turn sy-next" aria-label="下一頁" hidden>${I.next}</button>
      <div class="sy-desk"><div class="sy-words" aria-live="polite"></div><div class="sy-map" aria-hidden="true"></div></div></section>`;
    const root = (v.root = main.querySelector(".sy")),
      $ = (q) => root.querySelector(q);
    // 英文小書：全部用英文念，慢慢說的按鈕在右上角，點紙片也是聽英文
    const en = Boolean(s.en),
      zh = (t, o) => d.zh(s.w ? S.sound(t) : t, o),
      tell = (t, o) => (en ? d.en(t, o) : zh(t, o));
    if (en) {
      v.auto = true;
      root.classList.add("is-abc");
      $(".sy-title").lang = "en";
      $(".sy-x").setAttribute("aria-label", "回去");
      $(".sy-auto").hidden = true;
      $(".sy-zy").hidden = true;
      const slow = el(`<button type="button" class="sy-btn sy-slow" aria-label="慢慢念">${L.KidPics.svg("snail")}</button>`);
      $(".sy-tools").prepend(slow);
      slow.onclick = () => (sfx("pop"), speak(0, true));
      const again = el(`<button type="button" class="sy-btn sy-ear" aria-label="再聽一次">${I.say}</button>`);
      $(".sy-tools").prepend(again);
      again.onclick = () => (sfx("pop"), speak(0));
    }
    v.words = $(".sy-words");
    document.body.dataset.story = "on";
    const list = () => {
      const w = v.way;
      if (!s.o) return [...s.a.map((p) => ({ k: "page", p })), { k: "last", p: s.a[s.a.length - 1] }];
      return [...s.a.map((p) => ({ k: "page", p })), { k: "ask", p: s.a[s.a.length - 1] }, ...(w === null ? [] : [...s.o[w][2].map((p) => ({ k: "page", p })), ...s.z.map((p) => ({ k: "page", p })), ...(s.w && !d.tot ? [{ k: "old", p: s.z[s.z.length - 1] }] : []), ...(d.tot ? [] : s.quiz.map((q, n) => ({ k: "quiz", n, p: s.z[s.z.length - 1] }))), { k: "end", p: s.z[s.z.length - 1] }])];
    };
    v.list = list;

    // ---------- 字 ----------
    const hard = (s.hard || []).map((h) => h[0]);
    const mark = (text) => {
      // 難字下面畫虛線，點了會解釋；一頁只標第一次出現的
      let out = E(text);
      for (const w of hard)
        if (!v.marked.has(w) && out.includes(w)) {
          v.marked.add(w);
          out = out.replace(w, `<span class="sy-hard" role="button" tabindex="0" data-w="${w}">${w}</span>`);
        }
      return out;
    };
    const setMood = (m) => {
      root.dataset.mood = m;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", { day: "#f3ecdc", rain: "#dbe4e2", dusk: "#f3d3ba", night: "#132838" }[m]);
    };
    // 念：一句一句，念到哪一句，那一句就亮起來
    async function speak(from = 0, slow = false, most = 99) {
      const my = ++v.turn,
        lines = [...v.words.querySelectorAll("[data-say]")].slice(0, from + most);
      const clear = () => lines.forEach((x) => x.classList.remove("is-on"));
      root.classList.add("is-saying");
      for (let i = from; i < lines.length; i++) {
        if (my !== v.turn || v.dead) return;
        clear();
        lines[i].classList.add("is-on");
        if (v.online) v.online(lines[i]);
        if (lines[i].scrollIntoView && lines[i].parentNode.scrollHeight > lines[i].parentNode.clientHeight + 4) lines[i].scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
        const ok = await tell(lines[i].dataset.say, en ? { slow } : { rate: s.g <= 2 ? 0.86 : 0.96 });
        if (my !== v.turn || v.dead) return;
        if (!ok) break;
        await wait(en ? 420 : s.g <= 2 ? 320 : 180);
      }
      if (my !== v.turn || v.dead) return;
      clear();
      root.classList.remove("is-saying");
      root.classList.add("is-said");
    }
    function hush() {
      v.turn++;
      d.quiet();
      root.classList.remove("is-saying");
      v.words.querySelectorAll(".is-on").forEach((x) => x.classList.remove("is-on"));
    }

    // ---------- 走到哪了：中間分成兩條路，沒走過的那一條是空心的 ----------
    function map() {
      if (!s.o) {
        const n = s.a.length,
          i = Math.min(v.i, n - 1);
        $(".sy-map").innerHTML = n > 26 ? `<p class="sy-num">${i + 1} / ${n}</p>` : `<svg viewBox="0 0 ${n * 17 + 12} 34" width="${Math.round((n * 17 + 12) * 1.35)}" height="46">${s.a.map((_, k) => `<circle cx="${14 + k * 17}" cy="17" r="${k === i ? 6.4 : 4.2}" class="${k === i ? "is-now" : k <= v.max ? "is-done" : ""}" data-i="${k}"/>`).join("")}</svg>`;
        return;
      }
      const X = 17,
        n1 = s.a.length,
        nb = Math.max(s.o[0][2].length, s.o[1][2].length),
        n3 = s.z.length;
      const cur = v.list()[v.i];
      const dot = (x, y, on, now, k) => `<circle cx="${x}" cy="${y}" r="${now ? 6.4 : 4.2}" class="${now ? "is-now" : on ? "is-done" : ""}"${k === undefined ? "" : ` data-i="${k}"`}/>`;
      let o = "";
      const fork = 14 + n1 * X,
        merge = fork + nb * X + X;
      const row = (w) => (w ? 26 : 8);
      for (const w of [0, 1]) o += `<path d="M${fork - X + 6} 17Q${fork - 6} 17 ${fork - 2} ${row(w)}M${fork + (s.o[w][2].length - 1) * X + 8} ${row(w)}H${merge - X}Q${merge - 8} ${row(w)} ${merge - 6} 17" class="${v.way === w ? "is-way" : ""}"/>`;
      for (let i = 0; i < n1; i++) o += dot(14 + i * X, 17, i <= v.max, cur && v.i === i, i);
      for (const w of [0, 1])
        s.o[w][2].forEach((_, i) => {
          const k = n1 + 1 + i,
            mine = v.way === w;
          o += dot(fork + 4 + i * X, row(w), mine && k <= v.max, mine && v.i === k, mine ? k : undefined);
        });
      for (let i = 0; i < n3; i++) {
        const k = v.way === null ? undefined : n1 + 1 + s.o[v.way][2].length + i;
        o += dot(merge + 2 + i * X, 17, k !== undefined && k <= v.max, k !== undefined && v.i === k, k);
      }
      const w = merge + n3 * X + 4;
      $(".sy-map").innerHTML = `<svg viewBox="0 0 ${w} 34" width="${Math.round(w * 1.35)}" height="46">${o}</svg>`;
    }

    // 小圖照自己的大小放進框框
    const fit = (x) => {
      const b = x.getBBox(),
        k = Math.max(b.width, b.height) + 12;
      if (b.width) x.setAttribute("viewBox", `${n0(b.x + b.width / 2 - k / 2)} ${n0(b.y + b.height / 2 - k / 2)} ${n0(k)} ${n0(k)}`);
    };
    // ---------- 一步一步 ----------
    const scene = (p) => p._sc || (p._sc = { at: p[0], items: p[2], ...(p[3] || {}) });
    async function show(p, dir) {
      setMood(moodOf(p));
      const amb = (p[3] || {}).amb || AMB[p[0]] || "";
      if (L.Sfx && L.Sfx.loop) L.Sfx.loop(amb);
      if (v.flat) {
        $(".sy-pic").innerHTML = flat(p, d.pic);
        return;
      }
      if (v.book && v.shown !== p) {
        v.shown = p;
        await v.book.show(scene(p), v.now3d ? dir : 0);
        v.now3d = true;
      }
    }
    async function go(i, dir = 1) {
      const all = list();
      if (v.dead || i < 0 || i >= all.length) return;
      hush();
      v.i = i;
      v.max = Math.max(v.max, i);
      const x = all[i];
      if (x.k === "last" && s.then) return s.then(Math.round((Date.now() - v.t0) / 1000));
      root.dataset.at = x.k;
      root.classList.remove("is-said");
      $(".sy-pop").hidden = true;
      $(".sy-prev").hidden = i === 0 || x.k === "quiz" || x.k === "end";
      root.classList.toggle("is-mine", !s.o && !en);
      $(".sy-next").hidden = x.k !== "page" && x.k !== "old";
      v.online = null;
      v.words.scrollTop = 0;
      if (x.k === "page") pageView(x);
      else if (x.k === "ask") askView();
      else if (x.k === "quiz") quizView(x.n);
      else if (x.k === "last") lastView();
      else if (x.k === "old") oldView();
      else if (s.w && !d.tot) endOld();
      else endView();
      map();
      Promise.resolve().then(snug); // 注音標好以後才量
      if (v.book) v.book.push.to = x.k === "page" ? 0 : x.k === "ask" ? 0.7 : 0;
      const at = i;
      await show(x.p, dir);
      if (v.dead || v.i !== at) return;
      // 先把下一頁的紙片準備好，翻的時候才不會等
      const nx = all[i + 1];
      if (v.book && nx && nx.p !== x.p) v.book.prepare(scene(nx.p));
      if (x.k === "ask" && v.book) for (const o of s.o) v.book.prepare(scene(o[2][0]));
    }
    v.go = go;
    const syncZy = () => $(".sy-zy").setAttribute("aria-pressed", String(zyNow()));
    setTimeout(syncZy, 0); // 換頁以後才知道這一本要不要標注音
    const talkSoon = () => {
      if (v.auto) setTimeout(() => !v.dead && v.auto && speak(), v.flat ? 260 : 620);
    };
    // 下面還有字（要往下滑）：最下面一行淡一點，看得出來還沒完
    const rest = () => !v.dead && v.words.classList.toggle("is-more", v.words.scrollHeight - v.words.clientHeight - v.words.scrollTop > 6);
    // 四行字、又標了注音的時候，矮一點的平板放不下：把行距和字縮小一點點，最後一行才不會切掉一半
    function snug() {
      const t = !v.dead && v.words.querySelector(".sy-text");
      if (!t) return rest();
      const natural = () => ((t.style.fontSize = t.style.lineHeight = ""), t.style.removeProperty("--lh"));
      natural();
      const c = getComputedStyle(t),
        size = parseFloat(c.fontSize),
        line = parseFloat(c.lineHeight) / size;
      const over = () => v.words.scrollHeight > v.words.clientHeight + 1;
      // 低年級的字本來就大，矮的視窗可以再小一點（還是比高年級的大）
      const steps = [[1, 0.92], [0.95, 0.9], [0.9, 0.88], [0.86, 0.86], [0.8, 0.86], [0.8, 0.8], [0.76, 0.78], [0.72, 0.78], [0.69, 0.78], [0.66, 0.76], [0.62, 0.74]].filter(([f]) => f >= 0.8 || size * f >= 20);
      for (const [f, l] of steps) {
        if (!over()) return rest();
        t.style.fontSize = `${(size * f).toFixed(1)}px`;
        t.style.lineHeight = (line * l).toFixed(3);
        t.style.setProperty("--lh", (2 * l).toFixed(3)); // 標了注音的那幾行：字最小 20px（再小注音就看不清楚），只能把行距收一點
      }
      if (over()) natural(); // 手機上字真的很多：維持原來的大小，往下滑就好
      rest();
    }
    function pageView(x) {
      v.marked = new Set();
      v.words.innerHTML = `<div class="sy-text${en ? "" : " zy-on"}"${en ? ' lang="en"' : ""}>${x.p[1].map((t) => `<p class="sy-line" data-say="${E(t)}">${mark(t)}</p>`).join("")}</div>`;
      talkSoon();
    }
    function askView() {
      v.words.innerHTML = `<div class="sy-ask">${s.w ? `<p class="sy-guess">${s.q.includes("喜歡") ? "你選選看" : "猜猜看，猜錯也沒關係"}</p>` : ""}<h2 class="zy-on" data-say="${E(s.q)}">${E(s.q)}</h2><div class="sy-ways">${s.o.map((o, i) => `<button type="button" class="sy-way zy-on" data-way="${i}" data-say="${E(o[0])}"><svg viewBox="-60 -118 120 124" aria-hidden="true" class="tn-it">${A.put(o[1], 0, 0, 108)}</svg><span>${E(o[0])}</span></button>`).join("")}</div></div>`;
      if (s.w) v.words.querySelectorAll(".sy-way svg").forEach((x) => fit(x));
      v.words.querySelectorAll(".sy-way").forEach(
        (b) =>
          (b.onclick = () => {
            const w = Number(b.dataset.way);
            if (v.way !== w) v.max = s.a.length;
            v.way = w;
            sfx("pick");
            setTimeout(() => !v.dead && sfx(v.book ? "page" : "flip"), 300);
            b.classList.add("is-picked");
            setTimeout(() => !v.dead && go(s.a.length + 1), still() ? 0 : 320);
          }),
      );
      talkSoon();
    }
    const mix = (k) => {
      // 選項的順序：同一本、同一題、同一天都一樣
      const a = [0, 1, 2];
      let q = s.id.length * 7 + k * 13 + s.t.length + new Date().getDate();
      for (let i = 2; i > 0; i--) {
        q = (q * 31 + 17) % 997;
        const j = q % (i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    function quizView(n) {
      const [q, opts, why] = s.quiz[n];
      if (n === 0 && !v.finished) {
        v.finished = true;
        v.result = d.finish(s.id, v.way, Math.round((Date.now() - v.t0) / 1000)) || {};
        if (s.w && v.result.first) (L.StoryUI.fresh = L.StoryUI.fresh || []).push(s.id); // 回到書架，手卷上的這一則會上色（js/shishuo-ui.js）
      }
      v.tries = 0;
      v.words.innerHTML = `<div class="sy-quiz"><p class="sy-count" role="img" aria-label="第 ${n + 1} 題，共 3 題">${[0, 1, 2].map((i) => `<i class="${i < n ? "is-done" : i === n ? "is-now" : ""}"></i>`).join("")}</p><h2 class="zy-on" data-say="${E(q)}">${E(q)}</h2><div class="sy-opts">${mix(n).map((k) => `<button type="button" class="sy-opt zy-on" data-k="${k}" data-say="${E(opts[k])}"><span>${E(opts[k])}</span></button>`).join("")}</div><div class="sy-why" role="status"></div></div>`;
      const btns = [...v.words.querySelectorAll(".sy-opt")];
      // 一、二年級：先選（念給他聽），再確定（js/sure.js）；答錯可以再選一次
      const answer = (_, b) => {
        if (b.disabled) return;
        hush();
        const ok = b.dataset.k === "0";
        if (ok) {
          if (sure) sure.off();
          if (!v.tries) v.score++;
          btns.forEach((x) => (x.disabled = true));
          b.classList.add("is-right");
          sfx("right", n + 1);
          if (v.book && !still()) v.book.cheer();
          v.words.querySelector(".sy-why").innerHTML = `<p class="zy-on">${E(why)}</p><button type="button" class="button sy-on">${n < 2 ? "下一題" : "看結果"}</button>`;
          const go2 = v.words.querySelector(".sy-on");
          go2.onclick = () => go(v.i + 1);
          go2.focus({ preventScroll: true });
          go2.scrollIntoView({ block: "nearest" });
          if (v.auto) zh(why);
        } else {
          v.tries++;
          b.disabled = true;
          b.classList.add("is-wrong");
          sfx("wrong");
          v.words.querySelector(".sy-why").innerHTML = `<p class="zy-on">再想一想。想不起來，可以<button type="button" class="sy-look">翻回去看故事</button></p>`;
          v.words.querySelector(".sy-look").onclick = () => ((v.back = v.i), go(0, -1));
        }
      };
      const sure = L.Sure ? L.Sure.wire(btns, { list: v.words.querySelector(".sy-opts"), cls: "is-story", keep: true, commit: answer, speak: (i) => (hush(), zh(btns[i].dataset.say)) }) : null;
      if (!sure) btns.forEach((b, i) => (b.onclick = () => answer(i, b)));
      talkSoon();
    }
    function endView() {
      // 大圖版沒有問題：看到這裡就算讀完
      if (d.tot && !v.finished) {
        v.finished = true;
        v.result = d.finish(s.id, v.way, Math.round((Date.now() - v.t0) / 1000)) || {};
      }
      if (!d.tot) d.score(s.id, v.score);
      const rec = S.record(d.state(), d.sid).b[s.id] || [1, v.score, 1 << v.way, ""],
        both = rec[2] === 3,
        r = v.result || {};
      // 大圖版也聽世說新語（一年級的兩則）：只有一個結局，讀完就是讀完了
      const say = s.w ? "讀完了！這是一千多年前的故事喔。" : both ? (r.both ? "兩個結局，你都看過了！" : "這本書，你已經很熟了！") : d.tot ? "讀完了！還有一個結局喔，按那張圖看看。" : "讀完了！還有一個結局，在等你喔。";
      v.words.innerHTML = `<div class="sy-end"><h2 class="zy-on" data-say="${E(say)}">${E(say)}</h2><div class="sy-got">${d.tot ? "" : `<span class="sy-stars" role="img" aria-label="三題答對 ${v.score} 題">${[0, 1, 2].map((i) => `<svg viewBox="0 0 40 40" class="${i < v.score ? "is-got" : ""}" style="--i:${i}"><path d="M20 3l5.2 11 12 1.500-8.800 8.300 2.300 11.900L20 29.900 9.300 35.700l2.300-11.900-8.800-8.300 12-1.500Z"/></svg>`).join("")}</span>`}${(s.w ? [] : s.o).map((o, i) => `<span class="sy-token${rec[2] & (1 << i) ? " is-got" : ""}"><svg viewBox="-60 -118 120 124" aria-hidden="true" class="tn-it">${A.put(o[1], 0, 0, 104)}</svg><small>${rec[2] & (1 << i) ? E(o[0]) : "還沒看過"}</small></span>`).join("")}${r.stamp ? `<span class="sy-stamp">${r.stamp}</span>` : ""}</div>${d.tot ? pictureActs(s.w ? "" : `<button type="button" class="sy-big sy-other" aria-label="看另一個結局"><svg viewBox="-60 -118 120 124" aria-hidden="true" class="tn-it">${A.put(s.o[1 - v.way][1], 0, 0, 104)}</svg></button>`) : `<div class="sy-acts"><button type="button" class="button sy-other">${both ? "再選一次" : "看另一個結局"}</button><button type="button" class="button secondary sy-again">從頭再讀</button><a class="button secondary" href="${home}">回書架</a></div>`}</div>`;
      const other = v.words.querySelector(".sy-other");
      if (other) other.onclick = () => restart(1 - v.way);
      v.words.querySelector(".sy-again").onclick = () => restart(null);
      sfx("done");
      if (v.book && !still()) v.book.confetti();
      v.words.querySelectorAll(".sy-stars .is-got").forEach((_, i) => setTimeout(() => !v.dead && sfx("star", i), 380 + i * 240));
      talkSoon();
    }
    // ---------- 世說新語：原文 ----------
    // 一幅攤開的紙，從右邊往左邊一行一行讀。點一句，下面就說那一句是什麼意思
    function oldView() {
      const Z = L.Zhuyin,
        ready = Boolean(Z && Z.ready());
      const col = (t) => {
        const text = S.plain(t),
          z = ready ? Z.annotate(text) : [...text].map((c) => ({ c, z: "" }));
        // 字{ㄈㄡˇ}：一定標這個音；字{}：一定標，讀音照平常；字{~ㄒㄧㄥˊ}：開了注音才標，讀音照寫的
        const own = [...t.matchAll(/([^{}])(?:\{([^}]*)\})?/g)].map((m) => m[2]),
          read = (i) => (own[i] || "").replace("~", "") || z[i].z;
        // 標點跟著前面的字，前引號跟著後面的字：一行的開頭才不會是逗號
        const cell = z.map((x, i) => (read(i) ? `<zy-c class="zy${own[i] === undefined || own[i][0] === "~" ? " is-soft" : ""}" data-z="${ready ? E(Z.glyph(read(i))) : ""}">${E(x.c)}</zy-c>` : `<i>${E(x.c)}</i>`));
        return cell.map((h, i) => `${i && (/[，。、；：？！」』）》〉…—]/.test(z[i].c) || /[「『（《〈]/.test(z[i - 1].c)) ? "" : `${i ? "</u>" : ""}<u>`}${h}`).join("") + "</u>";
      };
      v.words.innerHTML = `<div class="sy-olden"><div class="sy-scroll"><div class="sy-sheet" role="group" aria-label="原文${s.part ? "，節錄" : ""}，從右邊往左邊讀"><p class="sy-label"><b>原文</b>《世說新語》〈${s.ch}〉${s.part ? "節錄" : ""}</p>${s.old.map(([t], i) => `<p class="sy-col" role="button" tabindex="0" data-i="${i}" data-say="${E(t)}" aria-label="${E(S.plain(t))}">${col(t)}</p>`).join("")}</div><button type="button" class="sy-more" aria-label="往左邊，還有" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>還有</span></button></div><div class="sy-now" role="status"><p class="zy-on"></p></div></div>`;
      const cols = [...v.words.querySelectorAll(".sy-col")],
        now = v.words.querySelector(".sy-now"),
        sheet = v.words.querySelector(".sy-sheet"),
        more = v.words.querySelector(".sy-more"),
        slide = (left) => sheet.scrollBy({ left, behavior: still() ? "auto" : "smooth" });
      const mean = (b) => {
        cols.forEach((x) => x.classList.toggle("is-picked", x === b));
        // 念到的、點到的這一句要整句看得到
        const at = b.getBoundingClientRect(),
          box = sheet.getBoundingClientRect();
        if (at.left < box.left + 14 || at.right > box.right - 8) slide(at.right - box.right + 13);
        now.innerHTML = `<p class="zy-on">${E(s.old[Number(b.dataset.i)][1])}</p>`;
      };
      v.online = mean;
      cols.forEach((b, i) => {
        const pick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          sfx("pop");
          mean(b);
          speak(i, false, 1);
        };
        b.onclick = pick;
        b.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && pick(e);
      });
      sheet.scrollLeft = 0; // 直排從右邊開始：0 就是最右邊，往左是負的
      mean(cols[0]);
      const edge = () => (more.hidden = sheet.scrollWidth - sheet.clientWidth + sheet.scrollLeft < 16);
      edge();
      sheet.addEventListener("scroll", edge, { passive: true });
      more.onclick = (e) => (e.stopPropagation(), sfx("pop"), slide(-sheet.clientWidth * 0.72));
      talkSoon();
    }
    // 帶走的詞：解釋裡寫了「這裡念作ㄒㄧㄢˋ」的，那個字就標這個音
    // （一個字的詞直接寫「念作…」；兩個字以上的寫「聽」念作…）
    const own = (w, m) => {
      const Z = L.Zhuyin,
        one = [...w].length === 1 && /念作([\u3105-\u3129ˊˇˋ˙]+)/.exec(m);
      const told = new Map(one ? [[w, one[1]]] : [...m.matchAll(/「([\u3400-\u9fff])」念作([\u3105-\u3129ˊˇˋ˙]+)/g)].map((x) => [x[1], x[2]]));
      if (!told.size || !Z || !Z.ready() || ![...w].some((c) => told.has(c))) return E(w);
      return Z.annotate(w).map((x) => (x.z ? `<zy-c class="zy" data-z="${E(Z.glyph(told.get(x.c) || x.z))}">${E(x.c)}</zy-c>` : E(x.c))).join("");
    };
    // ---------- 世說新語：讀完了 ----------
    function endOld() {
      d.score(s.id, v.score);
      const r = v.result || {},
        times = (S.record(d.state(), d.sid).b[s.id] || [1])[0],
        say = times > 1 ? `讀完了！這一則，你讀過 ${times} 次了。` : "讀完了！";
      const seen = S.record(d.state(), d.sid).b,
        i0 = S.old.indexOf(s),
        next = [...S.old.slice(i0 + 1), ...S.old.slice(0, i0)].find((x) => !seen[x.id]);
      v.words.innerHTML = `<div class="sy-end sy-finis"><h2 class="zy-on" data-say="${E(say)}">${E(say)}</h2><div class="sy-got"><span class="sy-stars" role="img" aria-label="三題答對 ${v.score} 題">${[0, 1, 2].map((i) => `<svg viewBox="0 0 40 40" class="${i < v.score ? "is-got" : ""}" style="--i:${i}"><path d="M20 3l5.2 11 12 1.500-8.800 8.300 2.300 11.900L20 29.900 9.300 35.700l2.300-11.900-8.800-8.300 12-1.500Z"/></svg>`).join("")}</span>${r.stamp ? `<span class="sy-stamp">${r.stamp}</span>` : ""}</div>
        <section class="sy-talk"><h3>全家聊一聊</h3><p class="zy-on" data-say="${E(s.talk)}">${E(s.talk)}</p><small>沒有標準答案，每個人都說說看</small></section>
        <section class="sy-take"><h3>帶走兩個詞</h3><div class="sy-pair">${s.take.map(([w, m]) => `<button type="button" class="sy-word zy-on" data-say="${E(`${w}。${m}`)}"><b>${own(w, m)}</b><span>${E(m)}</span></button>`).join("")}</div></section>
        ${s.more ? `<section class="sy-lore"><h3><small>多知道一點</small>${E(s.more[0])}</h3><p class="zy-on" data-say="${E(s.more[1])}">${E(s.more[1])}</p></section>` : ""}
        ${s.fact ? `<section class="sy-fact"><h3>真的嗎？</h3><p class="zy-on">${E(s.fact)}</p></section>` : ""}
        <p class="sy-paper zy-on"><svg viewBox="-60 -70 120 74" aria-hidden="true"><path d="M0 -8Q-26 -24 -54 -12V-58Q-26 -70 0 -52Q26 -70 54 -58V-12Q26 -24 0 -8ZM0 -52V-8M-42 -46Q-26 -50 -12 -42M-42 -34Q-26 -38 -12 -30M42 -46Q26 -50 12 -42M42 -34Q26 -38 12 -30"/></svg><span>家裡有紙本的《世說新語》嗎？把它翻開，找一找這一則，念給家人聽</span></p>
        <div class="sy-acts">${next ? `<a class="button" href="#story/${next.id}">下一則：${E(next.t)}</a>` : ""}<button type="button" class="button secondary sy-again">再讀一次</button><a class="button secondary" href="${home}">回書架</a></div></div>`;
      v.words.querySelector(".sy-again").onclick = () => restart(null);
      v.words.querySelectorAll(".sy-word").forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          hush();
          sfx("pop");
          zh(b.dataset.say);
        };
      });
      sfx("done");
      if (v.book && !still()) v.book.confetti();
      v.words.querySelectorAll(".sy-stars .is-got").forEach((_, i) => setTimeout(() => !v.dead && sfx("star", i), 380 + i * 240));
      if (v.auto) setTimeout(() => !v.dead && v.auto && speak(0, false, 2), v.flat ? 260 : 620);
    }
    // 大圖版：按鈕都是圖
    const pictureActs = (first = "") => `<div class="sy-acts is-big">${first}<button type="button" class="sy-big sy-again" aria-label="從頭再看一次">${d.icon("refresh")}</button><a class="sy-big" href="${home}" aria-label="回去選別本">${d.icon("back")}</a></div>`;
    // 自己做的書：最後一頁
    function lastView() {
      v.words.innerHTML = `<div class="sy-end"><h2 class="zy-on" data-say="${E(s.done || "看完了！")}">${E(s.done || "看完了！")}</h2>${d.tot ? pictureActs() : `<div class="sy-acts"><button type="button" class="button sy-again">從頭再看</button><a class="button secondary" href="${home}">回去</a></div>`}</div>`;
      v.words.querySelector(".sy-again").onclick = () => ((v.max = 0), go(0, -1));
      sfx("done");
      if (v.book && !still()) v.book.confetti();
    }
    // 再走一次：w 是另一條路（直接從選的地方接下去），null 是從頭
    function restart(w) {
      Object.assign(v, { finished: false, score: 0, result: null, back: null });
      if (w === null) {
        v.way = null;
        v.max = 0;
        return go(0, -1);
      }
      v.way = w;
      v.max = s.a.length;
      go(s.a.length + 1, -1);
    }
    const next = () => {
      const x = list()[v.i];
      if (!x || (x.k !== "page" && x.k !== "old")) return;
      sfx(v.book ? "page" : "flip");
      // 從問題翻回去看故事的：看完回到那一題
      go(v.i + 1);
    };
    const prev = () => {
      if (v.i > 0 && ["page", "ask", "last", "old"].includes(list()[v.i].k)) (sfx(v.book ? "page" : "flip"), go(v.i - 1, -1));
    };

    // ---------- 按鈕、鍵盤、手指 ----------
    $(".sy-next").onclick = next;
    $(".sy-prev").onclick = prev;
    $(".sy-auto").onclick = (e) => {
      v.auto = !v.auto;
      e.currentTarget.setAttribute("aria-pressed", String(v.auto));
      if (L.Read && L.Read.setPref) L.Read.setPref({ story: v.auto });
      if (v.auto) speak();
      else hush();
    };
    v.words.addEventListener("scroll", rest, { passive: true });
    $(".sy-zy").onclick = () => {
      if (!L.Zhuyin || !L.Zhuyin.ready() || !L.Read.setPref) return;
      L.Read.setPref({ zy: !zyNow() });
      L.Read.applyZy();
      syncZy();
      Promise.resolve().then(snug);
    };
    $(".sy-map").onclick = (e) => {
      const c = e.target.closest("circle[data-i]");
      if (c && Number(c.dataset.i) <= v.max && ["page", "ask", "last", "old"].includes(list()[v.i].k)) go(Number(c.dataset.i), Number(c.dataset.i) > v.i ? 1 : -1);
    };
    const explain = (w) => {
      const h = (s.hard || []).find((x) => x[0] === w);
      if (!h) return;
      hush();
      const old = v.words.querySelector(".sy-mean");
      if (old) old.remove();
      const t = v.words.querySelector(`[data-w="${w}"]`);
      const box = el(`<p class="sy-mean zy-on" role="status"><b>${w}</b>${E(h[1])}</p>`);
      t.closest(".sy-line").after(box);
      box.scrollIntoView({ block: "nearest" });
      zh(`${w}。${h[1]}`);
      sfx("pop");
    };
    v.words.addEventListener("click", (e) => {
      const w = e.target.closest(".sy-hard");
      if (w) return (e.stopPropagation(), explain(w.dataset.w));
      const line = e.target.closest(".sy-line");
      if (line) {
        e.stopPropagation();
        const all = [...v.words.querySelectorAll("[data-say]")];
        speak(all.indexOf(line));
      }
    });
    const keys = (e) => {
      if (v.dead || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
      const w = e.target.closest && e.target.closest(".sy-hard");
      if (w && (e.key === "Enter" || e.key === " ")) return (e.preventDefault(), explain(w.dataset.w));
      if (e.key === "ArrowRight" || (e.key === " " && !e.target.closest("button,a,[role=button]"))) (e.preventDefault(), next());
      else if (e.key === "ArrowLeft") (e.preventDefault(), prev());
      else if (e.key === "Escape") location.hash = home;
    };
    document.addEventListener("keydown", keys);
    const cv = $(".sy-gl"),
      stage = $(".sy-stage");
    const at = (e) => {
      const b = cv.getBoundingClientRect();
      return [((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2];
    };
    let hand = null;
    stage.addEventListener("pointerdown", (e) => {
      if (!v.book || e.button) return;
      const [x, y] = at(e);
      hand = { x: e.clientX, y: e.clientY, t: performance.now(), x0: v.book.yaw.to, grab: v.book.grab(x, y), id: e.pointerId };
      if (hand.grab) sfx("tap");
      try {
        stage.setPointerCapture(e.pointerId);
      } catch (_) {
        // 有的瀏覽器不給抓住手指：放開手指的時候照樣收得到
      }
    });
    stage.addEventListener("pointermove", (e) => {
      if (!v.book) return;
      const [x, y] = at(e);
      if (hand && hand.grab) return v.book.drag(x, y);
      if (hand) return v.book.look(-hand.x0 / 0.2 + ((e.clientX - hand.x) / stage.clientWidth) * 3, y * 0.6, 1.7);
      if (e.pointerType === "mouse") {
        v.book.look(x, y);
        stage.style.cursor = v.i >= 0 && v.book.pick(x, y) ? "pointer" : "";
      }
    });
    const up = (e) => {
      if (!hand || !v.book) return;
      const h = hand,
        dx = e.clientX - h.x,
        dy = e.clientY - h.y,
        ms = performance.now() - h.t;
      hand = null;
      v.book.drop();
      if (h.grab) return;
      if (e.type !== "pointerup") return;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && ms < 420) return dx < 0 ? next() : prev(); // 快快撥一下：翻頁
      if (Math.hypot(dx, dy) < 10) poke(...at(e));
      if (e.pointerType !== "mouse") v.book.look(0, 0);
    };
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
    stage.addEventListener("pointerleave", () => v.book && !hand && v.book.look(0, 0));
    // 點到紙片：晃一晃，說一句話
    let popT = 0;
    function poke(x, y) {
      const q = v.book.tap(x, y);
      if (!q) return;
      const k = q.name.split(":")[0];
      sfx(TAP[k] || (k === "who" ? "pop" : "pick"));
      const p = $(".sy-pop");
      if (!q.say) return;
      p.textContent = q.say;
      p.lang = en ? "en" : "zh-Hant";
      p.hidden = false;
      const b = stage.getBoundingClientRect();
      p.style.left = `${Math.min(b.width - 70, Math.max(70, ((q.at[0] + 1) / 2) * b.width))}px`;
      p.style.top = `${Math.max(64, ((1 - q.at[1]) / 2) * b.height)}px`;
      p.classList.remove("is-in");
      void p.offsetWidth;
      p.classList.add("is-in");
      clearTimeout(popT);
      popT = setTimeout(() => (p.hidden = true), 2600);
      // 開著「念給我聽」、又沒有在念的時候，也把那句話念出來
      if (v.auto && !root.classList.contains("is-saying")) tell(q.say);
    }
    v.poke = poke;
    v.off = () => {
      document.removeEventListener("keydown", keys);
      if (v.watch) v.watch.disconnect();
      clearTimeout(popT);
    };
    const toFlat = () => {
      if (v.dead || v.flat) return;
      if (v.book) v.book.dispose();
      v.book = null;
      v.flat = true;
      root.classList.add("is-flat");
      if (v.i >= 0) $(".sy-pic").innerHTML = flat(list()[v.i].p, d.pic);
    };
    v.toFlat = toFlat;

    // ---------- 開始：書合著躺在桌上，封面打開，紙片站起來 ----------
    v.ready = (async () => {
      // 立體的準備好以前，先看得到封面和書名
      if (d.tot) {
        // 大圖版：念書名，大大的箭頭就是翻開
        v.words.innerHTML = `<div class="sy-hello"><button type="button" class="sy-big is-go sy-open" aria-label="翻開">${d.icon("arrow")}</button></div>`;
        if (en) d.en(s.t);
        else zh(`${s.t}。${s.by}`);
      } else v.words.innerHTML = `<div class="sy-hello"><p class="zy-on">${E(s.by)}</p><p class="sy-info">${s.w ? `《世說新語》〈${s.ch}〉　大約 ${S.minutes(s)} 分鐘` : s.o ? `${NUM[s.g]}年級　大約 ${S.minutes(s)} 分鐘　兩個結局` : E(s.info || "")}</p><button type="button" class="button big sy-open">翻開</button></div>`;
      let start = null;
      const pressed = new Promise((q) => (start = q));
      v.words.querySelector(".sy-open").onclick = () => start();
      const lib3 = await load3d();
      if (v.dead) return;
      if (!lib3 || !lib3.supported()) toFlat();
      else {
        try {
          const book = (v.book = new lib3.Book(cv, { art, calm: still(), quality: weak() ? "low" : "", onMood: setMood, onFlip: () => {} }));
          cv.addEventListener("webglcontextlost", (e) => (e.preventDefault(), toFlat()));
          book.size(stage.clientWidth, stage.clientHeight);
          book.cover(s.c.bg, await coverCanvas(s));
          if (v.dead) return;
          v.watch = new ResizeObserver(() => (v.book && v.book.size(stage.clientWidth, stage.clientHeight), snug()));
          v.watch.observe(stage);
          root.classList.add("is-3d");
          book.prepare(scene(s.a[0]));
          if (!L.StoryUI.manual) book.start();
        } catch (err) {
          console.warn("立體書開不起來，換成平面的", err);
          toFlat();
        }
      }
      if (v.flat) $(".sy-pic").innerHTML = `<div class="sy-still">${cover(s)}</div>`;
      if (v.auto && !en) zh(`${s.t}。${s.by}`);
      await pressed;
      if (v.dead) return;
      hush();
      sfx("flip");
      v.words.innerHTML = "";
      if (v.book) await v.book.open();
      if (v.dead) return;
      await go(0, 0);
    })();
    v.start = () => v.words.querySelector(".sy-open") && v.words.querySelector(".sy-open").click();
  }

  L.StoryUI = { shelf, read, open, leave, card, mini, tint, cover, face, flat, load3d, live: () => live, manual: false, FACE_CSS };
})(typeof window !== "undefined" ? window : globalThis);
