(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 世說新語的書架（2026-12-25，#story/shishuo、#story/shishuo/卷）：上面一個架子，放十卷；拿一卷下來，手卷攤開，下面是那一卷的十二本線裝書。
  // 手卷要從右邊往左邊看。十二則的人都畫在上面：還沒讀過的是線稿，讀過的會上色，旁邊蓋一個「閱」字章。
  const S = L.Stories,
    U = L.StoryUI,
    D = L.Lands;
  if (typeof document === "undefined" || !U || !U.cover || !D) return;
  const A = L.StoryArt,
    { INK } = L.TownArt;
  const { H, STEP, HEAD, W, FAR, at, LAND, n1, rnd } = D;
  const still = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const NUM = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
  const N = S.vols.length;

  // ---------- 手卷 ----------
  // 第一卷每一則畫哪些東西，是一則一則排的：[圖, 離中間多遠, 腳底的高度, 多高]
  const SCENE = {
    "g1-plum": [["梅林", 26, 262, 158], ["who:曹操:happy:out,up", 66, 440, 178], ["who:兵甲:shock:down,down", -50, 444, 144], ["who:兵乙:happy:up,down", -122, 440, 146]],
    "g1-egg": [["屏風", 20, 404, 150], ["who:藍田:angry:up,fwd", 30, 442, 172], ["滾蛋:face", -72, 446, 58]],
    "g2-bitter": [["李樹", -34, 420, 232], ["who:王戎:think:down,chin", 92, 446, 118], ["who:童甲:happy:up,up,run", -112, 448, 108], ["who:童乙:happy:wave,out,run", -26, 452, 108]],
    "g2-guest": [["人家", 44, 412, 176], ["who:元方:angry:hip,out", 52, 446, 122], ["who:友人:shock:down,cheek", -78, 444, 172]],
    "g3-clever": [["大門", -14, 412, 226], ["who:門吏:smile:down,out", -124, 440, 152], ["who:孔融:calm:bow,bow", 40, 446, 130]],
    "g3-snow": [["柳絮", 10, 232, 118], ["雪松", -118, 414, 200], ["who:道韞:calm:down,up", -20, 446, 146], ["who:謝安:happy:down,out,sit", 92, 444, 132]],
    "g4-gate": [["活門", -34, 412, 230], ["who:楊修:smile:down,up", 110, 444, 176]],
    "g4-mat": [["軒車", -44, 356, 132], ["who:管寧:look:front,front,sit", 92, 440, 124], ["who:華歆:sad:front,front", -88, 440, 160]],
    "g5-fish": [["織機", 92, 408, 128], ["who:陶母:calm:front,front", 26, 444, 158], ["魚罈:seal", -76, 446, 94]],
    "g5-three": [["蛟", -34, 446, 214], ["浪", -34, 458, 40], ["who:周處:angry:hip,up", 104, 446, 176]],
    "g6-visit": [["雪松", 126, 402, 196], ["who:子猷:happy:wave,down", 20, 424, 146], ["小船:snow-lamp", -12, 456, 112]],
    "g6-crane": [["鶴:fly", -58, 196, 116], ["鶴:fly", 62, 134, 84], ["who:支公:happy:up,up", 36, 444, 188], ["岩", -96, 444, 86]],
  };
  // 摺子的背景是那一則第一頁的地方；畫了月亮的要是晚上，畫了太陽的背景不要再有一個太陽
  const BACK = { "g2-ox": "gunight", "g4-boat": "gunightriver", "g6-dusk": "gustreet" };
  // 其他九卷：封面上有什麼，畫裡就有什麼
  const scene = (s) => SCENE[s.id] || s.c.items.map(([k, x, y, h]) => [k, (x - 205) * 0.88 - 18, 448 - (502 - y) * 0.88, h * 0.83]);
  // 卷名太長的時候分成兩行，在標點的地方斷開：讀書寫字／想事情
  const halves = (t) => {
    const at = Math.max(t.lastIndexOf("，"), t.lastIndexOf("、"));
    return at < 0 ? [t] : [t.slice(0, at), t.slice(at + 1)];
  };
  // fresh：剛讀完的幾則。線稿和上了色的疊在一起，.is-ink 一加上去，顏色就一筆一筆長出來，最後蓋章
  function painting(n, rec, fresh = []) {
    const list = S.vols[n - 1].list,
      land = LAND[n];
    const one = (s, i) => {
      const v = rec[s.id],
        x = at(i),
        m = s.t.length,
        lh = Math.min(33, 224 / m),
        h = m * lh + 26,
        lx = x + STEP * 0.5 - 34; // 榜題：畫旁邊直直的一塊，寫著是哪一則
      const now = fresh.includes(s.id),
        dark = (land.dark || []).includes(i),
        art = (line) => scene(s).map(([k, dx, y, q], j) => `<g class="tn-item${line ? " is-empty" : ""}" style="--j:${j}">${A.put(k, x + dx, y, q)}</g>`).join("");
      // 晚上的那幾則：讀過的旁邊亮一盞燈
      const lamp = dark && v ? `<ellipse class="hs-lamp" cx="${n1(x - 20)}" cy="352" rx="176" ry="150" fill="url(#hs-lamp)"/>` : "";
      return `<a class="hs-one${v ? " is-read" : ""}${now ? " is-fresh" : ""}${dark ? " is-dark" : ""}" href="#story/${s.id}" data-id="${s.id}" aria-label="${esc(s.t)}${v ? "，讀過了" : ""}"><rect class="hs-hit" x="${n1(x - STEP / 2)}" y="0" width="${STEP}" height="${H}" fill="transparent"/>${lamp}${now ? `<g class="tn-it" aria-hidden="true">${art(true)}</g>` : ""}<g class="tn-it${now ? " hs-now" : ""}">${art(!v)}</g><g class="hs-tag"><rect x="${n1(lx - 24)}" y="28" width="48" height="${n1(h)}" fill="#fff8e6" stroke="${INK}" stroke-width="3"/><rect x="${n1(lx - 18.5)}" y="33.5" width="37" height="${n1(h - 11)}" fill="none" stroke="#cf4a34" stroke-width="1.6"/>${[...s.t].map((ch, k) => `<text x="${n1(lx)}" y="${n1(40 + lh * (k + 0.86))}" font-size="${n1(lh * 0.9)}">${ch}</text>`).join("")}${v ? `<g class="hs-seal" transform="translate(${n1(lx)} ${n1(h + 58)}) rotate(-6)"><g><rect x="-20" y="-20" width="40" height="40" rx="5" fill="#cf4a34"/><text y="11" font-size="29" fill="#fff8e6">閱</text></g></g>` : ""}</g></a>`;
    };
    // 右邊的題字：這一卷叫什麼
    const t = halves(S.vols[n - 1].t),
      per = Math.max(...t.map((x) => x.length)),
      z = Math.min(t.length > 1 ? 58 : 74, 356 / per);
    const name = t.map((part, c) => [...part].map((ch, i) => `<text x="${n1(W - 187 + (t.length > 1 ? 34 - c * 68 : 0))}" y="${n1(236 - (per * z * 1.06) / 2 + z * 0.86 + i * z * 1.06)}" font-size="${n1(z)}">${ch}</text>`).join("")).join("");
    const title = `<g class="hs-title"><rect x="${W - 262}" y="34" width="150" height="402" fill="#fff8e6" stroke="${INK}" stroke-width="3.5"/><rect x="${W - 252}" y="44" width="130" height="382" fill="none" stroke="#cf4a34" stroke-width="2"/>${name}<g transform="translate(${W - 78} 372)"><rect x="-24" y="-24" width="48" height="66" rx="6" fill="#cf4a34"/><text y="4" font-size="26" fill="#fff8e6">卷</text><text y="33" font-size="26" fill="#fff8e6">${NUM[n]}</text></g></g>`;
    const tail = `<g class="hs-title" fill="${land.tail || land.line}">${[..."翻開紙本再讀一則"].map((ch, i) => `<text x="${i < 4 ? 96 : 46}" y="${150 + (i % 4) * 48}" font-size="40">${ch}</text>`).join("")}</g>`;
    return `<svg class="hs-art" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="卷${NUM[n]}「${esc(S.vols[n - 1].t)}」的手卷，十二則，從右邊往左邊看"><defs><radialGradient id="hs-lamp"><stop offset="0" stop-color="#ffe9ae" stop-opacity=".95"/><stop offset=".5" stop-color="#f7d583" stop-opacity=".6"/><stop offset="1" stop-color="#f7d583" stop-opacity="0"/></radialGradient></defs>${D.near(n)}${tail}${list.map(one).join("")}${title}</svg>`;
  }

  // ---------- 架子上的十卷：看到的是捲起來的一頭，掛著一塊牙籤（古時候的書架真的是這樣掛的） ----------
  function rollEnd(n) {
    const c = LAND[n].cloth,
      turns = Array.from({ length: 70 }, (_, i) => { const a = i * 0.42, r = 15 + i * 0.36; return `${i ? "L" : "M"}${n1(60 + Math.cos(a) * r)} ${n1(60 + Math.sin(a) * r)}`; }).join("");
    return `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="55" fill="${c}" stroke="${INK}" stroke-width="5"/><circle cx="60" cy="60" r="48.500" fill="none" stroke="#fff8e6" stroke-width="2.500" stroke-dasharray="5 7" opacity=".7"/><circle cx="60" cy="60" r="42" fill="#fbf0d4" stroke="${INK}" stroke-width="3.500"/><path d="${turns}" fill="none" stroke="#c2a468" stroke-width="2.200"/><path class="hs-shine" d="M22 46A42 42 0 0 1 50 19" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".6"/><circle cx="60" cy="60" r="15.500" fill="#a5402e" stroke="${INK}" stroke-width="4"/><circle cx="60" cy="60" r="7" fill="#f0c24b" stroke="${INK}" stroke-width="3"/></svg>`;
  }
  // 立體外觀：架子上放的是十本合起來的摺子。正面是織錦的封面和題簽，右邊看得到一摺一摺的紙
  // 立體外觀：十本摺子是拍好的照片（tools/world3d/shots/）
  const album = (n) => `<i class="hs-alb" style="background-position:${(((n - 1) * 100) / 9).toFixed(3)}% 0"></i>`;
  const count = (v, rec) => v.list.filter((s) => rec[s.id]).length;
  function rack(rec, now, solid) {
    return `<nav class="hs-rack${solid ? " is-album" : ""}" aria-label="十卷"><div class="hs-shelf">${S.vols
      .map((v) => {
        const k = count(v, rec);
        return `<a class="hs-vol${k === v.list.length ? " is-all" : ""}" href="#story/shishuo/${v.n}" data-n="${v.n}" style="--c:${LAND[v.n].cloth}"${v.n === now ? ' aria-current="page"' : ""} aria-label="卷${NUM[v.n]}，${esc(v.t)}，十二則讀了 ${k} 則"><span class="hs-end">${solid ? album(v.n) : rollEnd(v.n)}</span><span class="hs-card" aria-hidden="true"><i>卷${NUM[v.n]}${k === v.list.length ? "<em>讀畢</em>" : `<small>${k}／12</small>`}</i><b>${esc(v.t).replace(/[，、]/g, "$&<wbr>")}</b></span></a>`;
      })
      .join("")}</div></nav>`;
  }

  // ---------- 十二本書 ----------
  const stars = (v) => `<span class="hs-stars" role="img" aria-label="${v ? `三題最好答對 ${v[1]} 題` : "還沒讀過"}">${[0, 1, 2].map((i) => `<i class="${v && i < v[1] ? "is-got" : ""}"></i>`).join("")}</span>`;
  const cap = (s, v) => `<span class="sy-cap"><b>${esc(s.t)}</b><small>${esc(s.by)}</small><span class="sy-meta">${stars(v)}<em>大約 ${S.minutes(s)} 分鐘</em></span></span>`;
  const book = (s, v, i, real) =>
    real
      ? `<a class="sy-book hs-book is-photo${v ? " is-read" : ""}" href="#story/${s.id}" style="--i:${i}"><span class="sy-nook">${U.photo(s)}</span>${cap(s, v)}</a>`
      : `<a class="sy-book hs-book${v ? " is-read" : ""}" href="#story/${s.id}" style="--bg:${s.c.bg};--fg:#fff8e6;--i:${i}"><span class="sy-nook"><span class="sy-vol"><span class="sy-pages" aria-hidden="true"></span><span class="sy-back" aria-hidden="true"></span><span class="sy-spine" aria-hidden="true"></span><span class="sy-cover">${U.cover(s)}<i aria-hidden="true"></i></span><span class="sy-light" aria-hidden="true"></span></span></span>${cap(s, v)}</a>`;
  const ROWS = [["先讀這幾則", "字少，故事好笑"], ["再讀這幾則", "話裡面還有話"], ["有一點深", "讀完會想很久"]];
  const books = (n, rec, real) => {
    const v = S.vols[n - 1];
    return `<header class="hs-about"><h2>卷${NUM[n]}　${esc(v.t)}</h2><p>${esc(v.by)}</p></header>${ROWS.map(([h, t], r) => `<section class="hs-row"><h3>${h}<small>${t}</small></h3><div class="hs-books">${v.list.slice(r * 4, r * 4 + 4).map((s, i) => book(s, rec[s.id], i, real)).join("")}</div></section>`).join("")}`;
  };
  // 照原書的三十六篇找：家裡有紙本的，翻到那一篇就找得到
  const PARTS = "德行 言語 政事 文學 方正 雅量 識鑒 賞譽 品藻 規箴 捷悟 夙惠 豪爽 容止 自新 企羨 傷逝 棲逸 賢媛 術解 巧藝 寵禮 任誕 簡傲 排調 輕詆 假譎 黜免 儉嗇 汰侈 忿狷 讒險 尤悔 紕漏 惑溺 仇隙".split(" ");
  const find = (rec) => {
    const has = PARTS.map((p) => [p, S.old.filter((s) => s.ch === p)]).filter(([, l]) => l.length);
    return `<details class="hs-find"><summary><b>照原書的篇名找</b><small>家裡有紙本的，翻到那一篇，就找得到同一則</small></summary><dl>${has.map(([p, l]) => `<div><dt>${p}</dt><dd>${l.map((s) => `<a href="#story/${s.id}"${rec[s.id] ? ' class="is-read"' : ""}><span>${esc(s.t)}</span></a>`).join("")}</dd></div>`).join("")}</dl></details>`;
  };

  // 兩個書架之間的切換（立體故事書、世說新語）
  const racks = (here) => `<nav class="sy-racks" aria-label="選一個書架"><a href="#story"${here ? "" : ' aria-current="page"'}><b>立體故事書</b><small>${S.all.length} 本</small></a><a href="#story/shishuo"${here ? ' aria-current="page"' : ""}><b>世說新語</b><small>${S.old.length} 則</small></a></nav>`;

  // ---------- 一攤開，飄幾秒：花瓣、竹葉、浪花、楓葉……飄完就停 ----------
  const AIR = {
    petal: [["#f3a9b6", "#fbd3d8", "#e98a9c"], (q, z) => (q.ellipse(0, 0, z, z * 0.56, 0, 0, 7), 0), 0.5],
    bamboo: [["#7f9f5a", "#a9bf7a", "#5f8346"], (q, z) => (q.moveTo(-z * 1.7, 0), q.quadraticCurveTo(0, -z * 0.6, z * 1.7, 0), q.quadraticCurveTo(0, z * 0.6, -z * 1.7, 0)), 0.6],
    willow: [["#fffdf4", "#f1f5e2", "#ffffff"], (q, z) => q.arc(0, 0, z * 0.62, 0, 7), 0.26],
    gold: [["#fff1b8", "#f0c24b", "#d99a2c"], (q, z) => q.rect(-z * 0.6, -z * 0.6, z * 1.2, z * 1.2), 0.42],
    star: [["#fff3c9", "#ffe08a", "#ffffff"], (q, z) => (q.moveTo(0, -z), q.quadraticCurveTo(0, 0, z, 0), q.quadraticCurveTo(0, 0, 0, z), q.quadraticCurveTo(0, 0, -z, 0), q.quadraticCurveTo(0, 0, 0, -z)), 0.12],
    spray: [["#ffffff", "#dff1f6", "#bfe3ee"], (q, z) => q.arc(0, 0, z * 0.66, 0, 7), -0.7],
    mist: [["#ffffff"], null, 0.03],
    firefly: [["#ffe58a", "#fff3b8", "#f7cf5a"], (q, z) => q.arc(0, 0, z * 0.5, 0, 7), -0.1],
    maple: [["#dd6a3a", "#e79a3c", "#c9482f"], (q, z) => (q.moveTo(0, -z), q.lineTo(z * 0.36, -z * 0.3), q.lineTo(z, -z * 0.24), q.lineTo(z * 0.5, z * 0.2), q.lineTo(z * 0.6, z * 0.9), q.lineTo(0, z * 0.5), q.lineTo(-z * 0.6, z * 0.9), q.lineTo(-z * 0.5, z * 0.2), q.lineTo(-z, -z * 0.24), q.lineTo(-z * 0.36, -z * 0.3), q.closePath()), 0.56],
  };
  function blow(roll, kind) {
    const old = roll.querySelector(".hs-air");
    if (old) old.remove();
    if (still() || !AIR[kind]) return;
    const c = document.createElement("canvas"),
      k = Math.min(1.5, g.devicePixelRatio || 1),
      w = roll.clientWidth,
      h = roll.clientHeight,
      q = c.getContext("2d");
    if (!q || !w) return;
    c.className = "hs-air";
    c.setAttribute("aria-hidden", "true");
    c.width = w * k;
    c.height = h * k;
    roll.append(c);
    const [tint, shape, fall] = AIR[kind],
      n = Math.round(Math.min(64, 22 + w / 26));
    const bits = Array.from({ length: n }, (_, i) => ({ x: rnd(i) * w * 1.2, y: fall < 0 ? h * (0.6 + 0.5 * rnd(i + 40)) : -h * 0.7 * rnd(i + 40) + h * (fall < 0.2 ? 0.75 : 0.25), z: 4 + 7 * rnd(i + 80), a: rnd(i + 120) * 6.3, s: (rnd(i + 160) - 0.5) * 2.6, v: 0.6 + 0.8 * rnd(i + 200), f: tint[i % tint.length], d: rnd(i + 240) * 1.1 }));
    // 霧是一團軟軟的白，先畫好一張小圖再貼
    const puff = shape ? null : document.createElement("canvas");
    if (puff) {
      puff.width = puff.height = 64;
      const u = puff.getContext("2d"),
        r = u.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, "rgba(255,255,255,.8)");
      r.addColorStop(0.5, "rgba(255,255,255,.36)");
      r.addColorStop(1, "rgba(255,255,255,0)");
      u.fillStyle = r;
      u.fillRect(0, 0, 64, 64);
    }
    const t0 = performance.now(),
      LONG = 5.2;
    let last = t0;
    const tick = (now) => {
      const t = (now - t0) / 1000,
        dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!c.isConnected || t > LONG) return void c.remove();
      q.setTransform(k, 0, 0, k, 0, 0);
      q.clearRect(0, 0, w, h);
      for (const b of bits) {
        if (t < b.d) continue;
        const age = (t - b.d) / (LONG - 1.1);
        b.x -= (34 + 30 * Math.sin(t * 1.3 + b.a)) * b.v * dt;
        b.y += fall * h * 0.5 * b.v * dt * (fall < 0 ? 1 - age * 1.6 : 1);
        b.a += b.s * dt;
        q.save();
        q.globalAlpha = Math.max(0, Math.min(1, age * 7)) * Math.max(0, Math.min(1, (1 - age) * 3)) * 0.95;
        q.translate(b.x, b.y);
        if (puff) {
          q.drawImage(puff, -b.z * 12, -b.z * 3.4, b.z * 24, b.z * 6.8);
          q.restore();
          continue;
        }
        q.rotate(kind === "star" ? 0 : b.a);
        if (kind === "petal" || kind === "maple" || kind === "gold") q.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 2.2 * b.v + b.a)));
        q.beginPath();
        shape(q, b.z * (kind === "star" ? 0.7 + 0.5 * Math.sin(t * 5 + b.d * 9) : 1));
        q.fillStyle = b.f;
        q.fill();
        q.restore();
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---------- 立體外觀：一卷是一本經摺裝，拉開來站在桌上（tools/world3d/src/pop/fan.js 畫，這裡管捲動、連結和按鈕） ----------
  let fan = null;
  U.closeFold = () => {
    if (fan) (fan.dispose(), U.free("fold"));
    fan = null;
  };
  const SIDE = 0.95; // 兩頭各留多少（一摺寬 2.24）
  const fold = {
    // 一卷有多長、第 i 則在哪裡（點）。右邊的那一頭是 0
    wide: () => (14 * g.LS3D.Fan.PITCH + SIDE * 2) * fan.k,
    left: (i) => fold.wide() - (SIDE + (i + 2) * g.LS3D.Fan.PITCH) * fan.k,
    // 捲到 left 的時候，鏡頭看哪裡
    look: (view) => (view.scrollLeft + view.clientWidth / 2 - fold.wide()) / fan.k + SIDE,
    strip: (n, rec) =>
      `<div class="hf-strip" role="group" style="width:${Math.round(fold.wide())}px" aria-label="卷${NUM[n]}「${esc(S.vols[n - 1].t)}」的摺子，十二則，從右邊往左邊看">${S.vols[n - 1].list.map((s, i) => `<a class="hs-one hf-one${rec[s.id] ? " is-read" : ""}" href="#story/${s.id}" data-id="${s.id}" data-i="${i}" aria-label="${esc(s.t)}${rec[s.id] ? "，讀過了" : ""}"><i class="hs-hit"></i></a>`).join("")}</div>`,
    place(view) {
      const strip = view.querySelector(".hf-strip");
      if (!strip) return;
      strip.style.width = `${Math.round(fold.wide())}px`;
      strip.querySelectorAll(".hf-one").forEach((a, i) => ((a.style.left = `${Math.round(fold.left(i))}px`), (a.style.width = `${Math.round(g.LS3D.Fan.PITCH * fan.k)}px`)));
    },
    book(n, rec, fresh, x) {
      const v = S.vols[n - 1];
      return { n, no: NUM[n], title: halves(v.t), cloth: LAND[n].cloth, silk: LAND[n].silk, x, list: v.list.map((s) => ({ id: s.id, t: s.t, at: BACK[s.id] || (s.a && s.a[0] && s.a[0][0]) || "guroad", items: scene(s), read: Boolean(rec[s.id]), fresh: fresh.includes(s.id) })) };
    },
  };

  let last = 0; // 剛剛看的是哪一卷
  function shelf(main, deps, pick) {
    U.leave();
    const rec = S.record(deps.state(), deps.sid).b,
      got = S.old.filter((s) => rec[s.id]).length,
      grade = deps.grade || 0;
    const fresh = still() ? [] : (U.fresh || []).filter((id) => rec[id]); // 剛剛讀完、還沒看過它上色的
    U.fresh = [];
    // 接著讀哪一則：照順序，先挑這個年級讀得懂的
    const next = [0, 1, 6].map((up) => S.old.find((s) => (!grade || s.g <= grade + up) && !rec[s.id])).find(Boolean) || S.old[0];
    const from = fresh.length ? S.get(fresh[fresh.length - 1]).vol : 0;
    let n = Math.min(N, pick || from || last || next.vol);
    main.innerHTML = `<section class="hs-page${U.solid(deps) && !U.weak() ? " is-photo" : ""}"><header class="hs-hero">${racks(true)}<div class="hs-head"><h1 class="display">世說新語</h1><p class="lead">一千五百多年前的書，寫那時候的人說過的話、做過的怪事。先讀故事，再看古人怎麼寫</p>
        <div class="hs-bar"><div class="lk-two" role="group" aria-labelledby="lk-two-t"></div><p class="hs-sum">${got === S.old.length ? "一百二十則，全部讀完了" : got ? `讀過 <b>${got}</b> 則，還有 ${S.old.length - got} 則` : `十卷，一共 ${S.old.length} 則`}</p>${got === S.old.length ? "" : `<a class="hs-next" href="#story/${next.id}">${got ? "接著讀" : "先讀"}「${esc(next.t)}」</a>`}</div></div>
      ${rack(rec, n, U.solid(deps) && !U.weak())}
      <div class="hs-roll"><i class="hs-rod is-l" aria-hidden="true"></i><i class="hs-rod is-r" aria-hidden="true"></i><div class="hs-paper"></div><div class="hs-view" tabindex="-1"></div><button type="button" class="hs-go is-r" aria-label="往右邊看回去"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><button type="button" class="hs-go is-l" aria-label="往左邊看下去"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button></div></header>
      <div class="hs-open"></div>
      ${find(rec)}
      <p class="hs-src">白話故事、解釋和問題是 Learning Studio 自己寫的；人物的表情、動作和原文沒寫的小細節，是為了畫圖想像的。原文是南朝宋劉義慶編的《世說新語》，照四部叢刊的本子校對過，想知道古人到底怎麼寫，每一則後面都看得到</p></section>`;
    const $ = (q) => main.querySelector(q),
      roll = $(".hs-roll"),
      paper = $(".hs-paper"),
      view = $(".hs-view"),
      open = $(".hs-open"),
      strip = $(".hs-shelf"),
      [gl, gr] = [$(".hs-go.is-l"), $(".hs-go.is-r")];
    const here = () => view.isConnected;
    const most = () => view.scrollWidth - view.clientWidth;
    let farSvg = null;
    // 遠山走得比較慢
    const drift = () => {
      if (!farSvg) return;
      const m = most(),
        w = farSvg.getBoundingClientRect().width;
      farSvg.style.transform = `translate3d(${n1(-(m > 0 ? view.scrollLeft / m : 0) * Math.max(0, w - paper.clientWidth))}px,0,0)`;
    };
    const edge = () => {
      gl.disabled = view.scrollLeft <= 4;
      gr.disabled = view.scrollLeft >= most() - 4;
      if (fan) return fan.scroll(fold.look(view), true);
      drift();
    };
    const focus = (id, how) => {
      const x = view.querySelector(`[data-id="${id}"] .hs-hit`).getBoundingClientRect(),
        w = view.getBoundingClientRect();
      view.scrollTo({ left: view.scrollLeft + (x.left + x.width / 2 - w.left - w.width / 2), behavior: how || "auto" });
    };
    // 立體的那一種：同一個捲動的地方，畫換成畫布
    async function unfold(first) {
      const mine = first ? fresh.filter((id) => S.get(id).vol === n) : [],
        list = S.vols[n - 1].list,
        todo = list.find((s) => !rec[s.id]),
        now = n;
      last = n;
      roll.dataset.n = n;
      roll.style.setProperty("--cloth", LAND[n].cloth);
      roll.style.setProperty("--silk", LAND[n].silk);
      open.innerHTML = books(n, rec, U.solid(deps) && !U.weak());
      view.innerHTML = fold.strip(n, rec);
      fold.place(view);
      if (mine.length) focus(mine[mine.length - 1]);
      else if (todo && todo !== list[0]) focus(todo.id);
      else view.scrollLeft = most();
      edge();
      await S.need(list[0]);
      if (!here() || !fan || n !== now) return;
      if (L.Sfx && !first) L.Sfx.play("leaf");
      fan.show(fold.book(n, rec, mine, fold.look(view)));
      for (const id of mine) {
        await new Promise((q) => setTimeout(q, still() ? 0 : 1500));
        if (!here() || !fan || n !== now) return;
        if (L.Sfx) L.Sfx.play("stroke");
        await fan.bloom(id);
        if (L.Sfx) L.Sfx.play("stamp");
      }
    }
    // 把畫布準備好。做不到（太慢、不能畫立體）就回傳 false，照原來的手卷
    async function solidRoll() {
      if (!U.solid(deps) || U.weak() || !L.Look) return false;
      U.warm(deps);
      const lib = await U.load3d();
      if (!here() || !lib || !lib.Fan || !lib.supported()) return false;
      try {
        U.closeFold();
        paper.innerHTML = '<canvas class="hf-gl" aria-hidden="true"></canvas>';
        roll.classList.add("is-fold");
        const cv = paper.firstElementChild;
        if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('900 40px "Studio Serif"', "世說新語閱卷一"), new Promise((q) => setTimeout(q, 900))]).catch(() => {});
        if (!here()) return true;
        let heard = 0; // 一摺一摺站好的聲音，最多聽三下
        fan = new lib.Fan(cv, { art: A.get, calm: still(), onSlow: () => U.lag(), onPop: () => L.Sfx && heard++ < 3 && L.Sfx.play("fold") });
        U.hold("fold");
        const mine = fan;
        cv.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          if (fan !== mine || mine.dead) return;
          U.closeFold();
          flatRoll();
          unroll();
        });
        new g.IntersectionObserver(([x]) => (mine.off = !x.isIntersecting)).observe(roll);
        // 大小變了：重新排，停在同一則
        new g.ResizeObserver(() => {
          if (mine.dead || !cv.isConnected || !cv.clientWidth || (mine.w === cv.clientWidth && mine.h === cv.clientHeight)) return;
          const at = fold.look(view);
          mine.size(cv.clientWidth, cv.clientHeight);
          fold.place(view);
          view.scrollLeft = (at - SIDE) * mine.k + fold.wide() - view.clientWidth / 2;
          mine.scroll(fold.look(view), true);
          mine.now();
        }).observe(cv);
        view.addEventListener("pointermove", (e) => {
          if (e.pointerType !== "mouse" || mine.dead) return;
          const a = e.target.closest(".hf-one"),
            i = a ? Number(a.dataset.i) : -1;
          if (i !== mine.over && i >= 0) mine.poke(i);
          mine.over = i;
        });
        // 點一則：鏡頭走過去，再翻開那一本
        view.addEventListener("click", (e) => {
          const a = e.target.closest(".hf-one");
          if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || mine.dead) return;
          e.preventDefault();
          if (L.Sfx) L.Sfx.play("lift");
          mine.enter(Number(a.dataset.i)).then(() => here() && (location.hash = a.getAttribute("href")));
        });
        mine.start();
        return true;
      } catch (err) {
        console.warn("經摺裝開不起來，換成手卷", err);
        U.closeFold();
        flatRoll();
        return false;
      }
    }
    const flatRoll = () => {
      roll.classList.remove("is-fold");
      paper.innerHTML = "";
    };
    // 把一卷攤開
    function unroll(first) {
      if (fan) return void unfold(first);
      const list = S.vols[n - 1].list,
        mine = fresh.filter((id) => S.get(id).vol === n),
        todo = list.find((s) => !rec[s.id]);
      const land = LAND[n];
      roll.style.setProperty("--cloth", land.cloth);
      roll.style.setProperty("--silk", land.silk);
      roll.style.setProperty("--line", land.line);
      roll.style.setProperty("--wash", land.wash);
      roll.dataset.n = n;
      paper.innerHTML = D.far(n);
      farSvg = paper.firstElementChild;
      view.innerHTML = painting(n, rec, first ? mine : []);
      open.innerHTML = books(n, rec, U.solid(deps) && !U.weak());
      last = n;
      // 第一次看右邊的題字；讀過幾則以後，停在還沒讀的那一則
      if (first && mine.length) focus(mine[mine.length - 1]);
      else if (todo && todo !== list[0]) focus(todo.id);
      else view.scrollLeft = most();
      edge();
      roll.classList.remove("is-out", "is-new");
      if (!still()) {
        void roll.offsetWidth;
        roll.classList.add("is-new");
        setTimeout(() => here() && blow(roll, land.air), 620);
      }
      // 畫攤開以後，剛讀完的那一則上色、蓋章
      if (first && mine.length) {
        const long = Math.max(...mine.map((id) => scene(S.get(id)).length));
        setTimeout(() => here() && (view.querySelectorAll(".is-fresh").forEach((x) => x.classList.add("is-ink")), L.Sfx && L.Sfx.play("stroke")), 1350);
        setTimeout(() => here() && L.Sfx && L.Sfx.play("stamp"), 1350 + long * 260 + 620);
      }
    }
    if (U.solid(deps) && !U.weak()) {
      // 立體的要先載入：先空出一樣高的地方，載好了再拉開
      roll.classList.add("is-fold");
      solidRoll().then((ok) => {
        if (!here()) return;
        if (!ok) flatRoll();
        unroll(true);
      });
      open.innerHTML = books(n, rec, U.solid(deps) && !U.weak());
    } else unroll(true);
    U.lookSwitch(main, deps, () => shelf(main, deps, n));
    // 架子放不下的時候可以左右滑：選到的那一卷要看得到
    const show = (how) => {
      const a = strip.querySelector("[aria-current]");
      if (a && strip.scrollWidth > strip.clientWidth + 2) strip.scrollTo({ left: a.offsetLeft - (strip.clientWidth - a.offsetWidth) / 2, behavior: how || "auto" });
    };
    show();
    let busy = 0;
    strip.addEventListener("click", (e) => {
      const a = e.target.closest(".hs-vol");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      const to = Number(a.dataset.n);
      if (to === n) return;
      n = to;
      strip.querySelectorAll(".hs-vol").forEach((x) => (x === a ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current")));
      g.history.replaceState(null, "", `#story/shishuo/${n}`);
      show(still() ? "auto" : "smooth");
      if (L.Sfx) L.Sfx.play("page");
      clearTimeout(busy);
      if (still() || fan) return unroll();
      roll.classList.remove("is-new");
      roll.classList.add("is-out");
      busy = setTimeout(() => here() && unroll(), 430);
    });
    view.addEventListener("scroll", edge, { passive: true });
    const by = (k) => view.scrollBy({ left: k * view.clientWidth * 0.72, behavior: still() ? "auto" : "smooth" });
    gl.onclick = () => by(-1);
    gr.onclick = () => by(1);
    // 用鍵盤走到哪一則，就看得到那一則
    view.addEventListener("focusin", (e) => {
      const a = e.target.closest(".hs-one");
      if (a) focus(a.dataset.id);
    });
    // 滑鼠抓著拉
    let hold = null;
    view.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && !e.button) hold = { x: e.clientX, l: view.scrollLeft, far: 0 };
    });
    view.addEventListener("pointermove", (e) => {
      if (!hold) return;
      hold.far = Math.max(hold.far, Math.abs(e.clientX - hold.x));
      if (hold.far > 5) {
        view.classList.add("is-held");
        view.scrollLeft = hold.l - (e.clientX - hold.x);
      }
    });
    const drop = () => {
      if (hold && hold.far > 5) view.addEventListener("click", (e) => e.preventDefault(), { once: true, capture: true });
      hold = null;
      view.classList.remove("is-held");
    };
    view.addEventListener("pointerup", drop);
    view.addEventListener("pointerleave", () => ((hold = null), view.classList.remove("is-held")));
    view.addEventListener("dragstart", (e) => e.preventDefault());
    if (g.ResizeObserver) new g.ResizeObserver(() => here() && !fan && edge()).observe(view);
  }
  Object.assign(U, { oldShelf: shelf, racks, painting, scene, back: (s) => BACK[s.id] || s.a[0][0] });
})(typeof window !== "undefined" ? window : globalThis);
