(function (g) {
  "use strict";
  // 數學實驗室：App 自己做的單元（補齊課綱，2026-12-22）的共用程式。
  // 每個單元在 g1.js～g6.js 用 MP.add(代號, 定義) 登記：
  //   init() 一開始的狀態　tools(s) 控制　draw(s) 圖（640 寬的 SVG）　read(s) 右邊的發現
  //   act 點圖上的東西　drag 拖曳　task() 任務 { t: 說明, ok(s) }　quiz: [出題函式 × 5]
  // 出題函式回傳 { k: 題型, q: 題目, v: 圖, a: 答案, w: 解題說明 }；答案用 N、NS、FR、CH、OP 做。
  const units = {};
  const MP = (g.MP = { units, add: (id, u) => (units[id] = u) });

  // ---------- 亂數 ----------
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[ri(0, a.length - 1)];
  const shuf = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const rep = (n, f) => seq(n, f).join("");
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const fx = (v, d = 6) => String(+(+v).toFixed(d));
  const com = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  // ---------- 圖 ----------
  const K = "#24523f", INK = "#10302c", G = "#8fc3a0", Y = "#f0cf7e", B = "#9cc7e0", C = "#e8967a", P = "#c3aed6", W = "#fffdf6", GL = "#e3f0e7", GY = "#e4dfd0";
  const r = (x, y, w, h, f = W, o = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
  const c = (x, y, R, f = W, o = "") => `<circle cx="${x}" cy="${y}" r="${R}" fill="${f}" ${o}/>`;
  const l = (a, b, d, e, o = "") => `<line x1="${a}" y1="${b}" x2="${d}" y2="${e}" ${o}/>`;
  const p = (d, f = "none", o = "") => `<path d="${d}" fill="${f}" ${o}/>`;
  const t = (x, y, s, z = 24, o = "") => `<text x="${x}" y="${y}" font-size="${z}" ${o}>${s}</text>`;
  const tf = (x, y, n, d, z = 24) => t(x, y - z * 0.62, n, z) + l(x - z * 0.6, y, x + z * 0.6, y) + t(x, y + z * 0.66, d, z);
  const pol = (cx, cy, R, deg) => [cx + R * Math.sin((deg * Math.PI) / 180), cy - R * Math.cos((deg * Math.PI) / 180)]; // 12 點鐘方向是 0 度，順時針
  const pt = (a) => a.map((v) => v.toFixed(1)).join(" ");
  const pie = (cx, cy, R, a, b, f, o = "") => (b - a >= 359.99 ? c(cx, cy, R, f, o) : p(`M${cx} ${cy}L${pt(pol(cx, cy, R, a))}A${R} ${R} 0 ${b - a > 180 ? 1 : 0} 1 ${pt(pol(cx, cy, R, b))}Z`, f, o));
  const poly = (ps, f, o = "") => p("M" + ps.map(pt).join("L") + "Z", f, o);
  const chip = (x, y, R, f, s = "") => c(x, y, R, f) + (s !== "" ? t(x, y + 1, s, R * (String(s).length > 2 ? 0.72 : 0.95)) : "");
  const key = (k, s) => `<g data-k="${k}">${s}</g>`; // 狀態改變時，同一個 key 的東西會滑過去
  const tap = (name, arg, s, label) => `<g class="mp-tap" data-act="${name}" data-arg="${arg}" tabindex="0" role="button" aria-label="${label}">${s}</g>`;
  const grab = (name, s) => `<g class="mp-grab" data-drag="${name}">${s}</g>`;
  // 立體的畫法（js/lab3d.js）看這個記號，把裡面的圖換成真的教具；平面的畫法不受影響。keep="ink"：裡面的線和字照樣印
  const as = (m, s, keep) => `<g data-m="${m}"${keep ? ` data-keep="${keep}"` : ""}>${s}</g>`;
  const svg = (s, h = 380, w = 640) => `<svg class="mp-svg" viewBox="0 0 ${w} ${h}" aria-hidden="true">${s}</svg>`;
  function clock(cx, cy, R, m, o = {}) {
    const h = ((m / 60) % 12) * 30, mm = (m % 60) * 6;
    const hand = (a, len, w, f, k) => { const q = pol(cx, cy, len, a); return as(`hand:${cx},${cy},${len},${w},${a},${f},${k}`, l(cx, cy, q[0], q[1], `stroke="${f}" stroke-width="${w}"`)); };
    return as(`case:${cx},${cy},${R}`, c(cx, cy, R, W) + rep(60, (i) => { const a = pol(cx, cy, R * 0.95, i * 6), b = pol(cx, cy, R * (i % 5 ? 0.91 : 0.86), i * 6); return l(a[0], a[1], b[0], b[1], `stroke-width="${i % 5 ? 1 : 2.5}"`); }) + rep(12, (i) => { const q = pol(cx, cy, R * 0.72, (i + 1) * 30); return t(q[0].toFixed(1), q[1].toFixed(1), i + 1, R * 0.17); }), "ink") + hand(h, R * 0.48, R * 0.07, "#b65e2d", 0) + hand(mm, R * 0.78, R * 0.045, "#287765", 1) + as(`pin:${cx},${cy},${R * 0.055}`, c(cx, cy, R * 0.05, INK)) + (o.extra || "");
  }
  // 等角投影的積木：cells 是 [x, y, z]，z 往上
  function cubes(cells, ox, oy, u, col = () => G) {
    const pr = (x, y, z) => [ox + (x - y) * u * 0.866, oy + (x + y) * u * 0.5 - z * u];
    const has = new Set(cells.map((a) => a.join()));
    return cells.slice().sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]) || a[2] - b[2]).map((a) => {
      const [x, y, z] = a, f = col(a);
      return (has.has([x, y, z + 1].join()) ? "" : poly([pr(x, y, z + 1), pr(x + 1, y, z + 1), pr(x + 1, y + 1, z + 1), pr(x, y + 1, z + 1)], f)) + (has.has([x, y + 1, z].join()) ? "" : poly([pr(x, y + 1, z + 1), pr(x + 1, y + 1, z + 1), pr(x + 1, y + 1, z), pr(x, y + 1, z)], f, 'style="filter:brightness(.92)"')) + (has.has([x + 1, y, z].join()) ? "" : poly([pr(x + 1, y, z + 1), pr(x + 1, y + 1, z + 1), pr(x + 1, y + 1, z), pr(x + 1, y, z)], f, 'style="filter:brightness(.82)"'));
    }).join("");
  }
  const box3 = (a, b, h) => seq(a * b * h, (i) => [i % a, Math.floor(i / a) % b, Math.floor(i / a / b)]);
  // 立體的盒子（不畫每一塊）：長 a、寬 b、高 h
  function solid(ox, oy, u, a, b, h, f = G) {
    const q = (x, y, z) => [ox + (x - y) * u * 0.866, oy + (x + y) * u * 0.5 - z * u];
    return poly([q(0, 0, h), q(a, 0, h), q(a, b, h), q(0, b, h)], f) + poly([q(0, b, h), q(a, b, h), q(a, b, 0), q(0, b, 0)], f, 'style="filter:brightness(.92)"') + poly([q(a, 0, h), q(a, b, h), q(a, b, 0), q(a, 0, 0)], f, 'style="filter:brightness(.82)"');
  }

  // ---------- 文字 ----------
  const F = (n, d) => `<span class="mp-f"><span>${n}</span><span>${d}</span></span>`;
  const mix = (n, d) => { const w = Math.floor(n / d), k = n % d; return k ? (w ? w : "") + F(k, d) : String(w); };
  const eq = (s) => `<p class="lab-equation">${s}</p>`;
  const D = "零一二三四五六七八九";
  function read4(n) {
    let s = "", zero = false;
    ["千", "百", "十", ""].forEach((u, i) => { const d = Math.floor(n / 10 ** (3 - i)) % 10; if (d) { s += (zero && s ? "零" : "") + D[d] + u; zero = false; } else zero = true; });
    return s;
  }
  function readNum(n) {
    if (n === 0) return "零";
    const hi = Math.floor(n / 1e8), mid = Math.floor(n / 1e4) % 1e4, lo = n % 1e4;
    let s = hi ? read4(hi) + "億" : "";
    if (mid) s += (s && mid < 1000 ? "零" : "") + read4(mid) + "萬";
    if (lo) s += (s && (lo < 1000 || (!mid && hi)) ? "零" : "") + read4(lo);
    return s.replace(/^一十/, "十");
  }
  const hm = (m) => `${Math.floor(m / 60)} 時${m % 60 ? ` ${m % 60} 分` : ""}`;
  const at = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  // 直式
  const vert = (rows, res) => `<table class="mp-vert">${rows.map((x) => `<tr>${x}</tr>`).join("")}${res === undefined ? "" : `<tr class="is-sum">${res}</tr>`}</table>`;

  // ---------- 答案 ----------
  const num = (v) => { const s = String(v).replace(/[０-９．]/g, (x) => String.fromCharCode(x.charCodeAt(0) - 65248)).replace(/[,，\s]/g, ""); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; };
  const NS = (list) => ({ type: "num", list });
  const N = (v, unit = "", label = "答案") => NS([[label, v, unit]]);
  const FR = (n, d, o = {}) => ({ type: "frac", n, d, ...o }); // 等值的分數都算對；simple 要最簡分數
  // 選擇題：好的答案和其他選項（重複的自動拿掉）
  function CH(good, bad, o = {}) {
    const opts = [];
    for (const x of [good, ...bad]) if (!opts.some((y) => String(y) === String(x))) opts.push(x);
    const list = o.keep ? o.keep : shuf(opts.slice(0, o.max || 4));
    return { type: "pick", list, a: list.findIndex((x) => String(x) === String(good)), pics: Boolean(o.pics) };
  }
  const OP = (u) => ({ type: "op", u }); // 動手操作：u = { init, draw, act, tools?, ok }
  // 數字的干擾選項：先用常見的錯法，不夠再補附近的數
  function near(v, list, step = 1, n = 3) {
    const out = [];
    const put = (x) => { x = +(+x).toFixed(6); if (x > 0 && x !== v && !out.includes(x)) out.push(x); };
    list.forEach(put);
    for (let i = 1; out.length < n; i++) { put(v + step * i); if (out.length < n) put(v - step * i); }
    return out.slice(0, n);
  }

  Object.assign(MP, { ri, pick, shuf, seq, rep, sum, gcd, fx, com, K, INK, G, Y, B, C, P, W, GL, GY, r, c, l, p, t, tf, pol, pt, pie, poly, chip, key, tap, grab, as, svg, clock, cubes, box3, solid, F, mix, eq, D, readNum, hm, at, vert, num, N, NS, FR, CH, OP, near });

  // ---------- 控制 ----------
  MP.step = (k, label, min, max, by = 1, show) => ({ type: "step", k, label, min, max, by, show });
  MP.range = (k, label, min, max, by = 1, show) => ({ type: "range", k, label, min, max, by, show });
  MP.sel = (k, label, list) => ({ type: "sel", k, label, list });
  MP.btn = (label, fn, off = false) => ({ type: "btn", label, fn, off });

  // ---------- 一塊可以操作的板子 ----------
  // el：{ board, tools, read }。回傳 { s, render }
  function mount(u, el, onChange) {
    const s = u.init();
    let list = [];
    const val = (x) => (x.show ? x.show(s[x.k], s) : fx(s[x.k]));
    const toolHTML = (x, i) => {
      if (x.type === "btn") return `<button type="button" data-t="${i}" ${x.off ? "disabled" : ""}>${x.label}</button>`;
      if (x.type === "sel") return `<span class="mp-seg" role="group" aria-label="${x.label || "選擇"}">${x.label ? `<span class="mp-lab">${x.label}</span>` : ""}${x.list.map(([v, n], j) => `<button type="button" data-t="${i}" data-v="${j}" aria-pressed="${s[x.k] === v}">${n}</button>`).join("")}</span>`;
      if (x.type === "range") return `<label class="mp-range"><span class="mp-lab">${x.label}</span><input type="range" data-t="${i}" min="${x.min}" max="${x.max}" step="${x.by}" value="${s[x.k]}"><output>${val(x)}</output></label>`;
      return `<span class="mp-step"><span class="mp-lab">${x.label}</span><button type="button" data-t="${i}" data-v="-1" aria-label="${x.label}減少" ${s[x.k] <= x.min ? "disabled" : ""}>−</button><output>${val(x)}</output><button type="button" data-t="${i}" data-v="1" aria-label="${x.label}增加" ${s[x.k] >= x.max ? "disabled" : ""}>＋</button></span>`;
    };
    const still = g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function render(part) {
      const host = el.board, old = new Map(), had = host.innerHTML !== "";
      if (!still) host.querySelectorAll("[data-k]").forEach((e) => old.set(e.dataset.k, e.getBoundingClientRect()));
      const f = document.activeElement, focus = f && host.contains(f) ? [f.dataset.act, f.dataset.arg] : null;
      const tf0 = f && el.tools && el.tools.contains(f) ? [f.dataset.t, f.dataset.v] : null;
      if (u.scene) { scene(part); after(part); return; }
      host.innerHTML = svg(u.draw(s), u.h || 380);
      const box = host.firstChild.getBoundingClientRect(), k = box.width ? 640 / box.width : 1;
      if (!still && had && part !== "live")
        host.querySelectorAll("[data-k]").forEach((e) => {
          const a = old.get(e.dataset.k);
          if (!a) return void (e.animate && e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }));
          const b = e.getBoundingClientRect(), dx = (a.left - b.left) * k, dy = (a.top - b.top) * k;
          if (e.animate && Math.abs(dx) + Math.abs(dy) > 1) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
        });
      if (focus && focus[0]) { const e = Array.from(host.querySelectorAll("[data-act]")).find((x) => x.dataset.act === focus[0] && x.dataset.arg === focus[1]); if (e) e.focus({ preventScroll: true }); }
      after(part, tf0);
    }
    // 立體的單元：畫面是可以轉的 3D
    let view = null;
    function scene(part) {
      if (!view) {
        if (!g.MP3 || !g.MP3.supported()) { el.board.innerHTML = `<p class="mp-no3d">這台裝置不能顯示立體畫面，請換一個瀏覽器看看。</p>`; return; }
        view = g.MP3.viewer(el.board, u.view || {});
        view.onTap((id) => { if (u.act && u.act.tap) { u.act.tap(s, id); done(); } });
        MP.view = view;
      }
      view.set(u.scene(s), part === "live");
    }
    function after(part, tf0 = null) {
      if (!tf0 && el.tools) { const f = document.activeElement; tf0 = f && el.tools.contains(f) ? [f.dataset.t, f.dataset.v] : null; }
      if (el.tools) {
        list = u.tools ? u.tools(s) : [];
        if (part === "live") el.tools.querySelectorAll(".mp-range").forEach((e) => { const i = Number(e.querySelector("input").dataset.t); if (list[i]) e.querySelector("output").innerHTML = val(list[i]); });
        else {
          el.tools.innerHTML = list.map(toolHTML).join("");
          if (tf0) { const e = Array.from(el.tools.querySelectorAll("[data-t]")).find((x) => x.dataset.t === tf0[0] && x.dataset.v === tf0[1]); if (e && !e.disabled) e.focus({ preventScroll: true }); }
        }
      }
      if (el.read && u.read) el.read.innerHTML = u.read(s);
      if (onChange) onChange(s);
    }
    const done = (part) => { if (u.fix) u.fix(s); render(part); };
    if (el.tools) {
      el.tools.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-t]");
        if (!b) return;
        const x = list[Number(b.dataset.t)];
        if (x.type === "btn") x.fn(s, done);
        else if (x.type === "sel") s[x.k] = x.list[Number(b.dataset.v)][0];
        else s[x.k] = +Math.max(x.min, Math.min(x.max, s[x.k] + x.by * Number(b.dataset.v))).toFixed(6);
        if (x.after) x.after(s);
        done();
      });
      el.tools.addEventListener("input", (e) => { const x = list[Number(e.target.dataset.t)]; if (x && x.type === "range") { s[x.k] = Number(e.target.value); done("live"); } });
      el.tools.addEventListener("change", () => done());
    }
    const act = (e) => { const a = e.target.closest && e.target.closest("[data-act]"); if (a && u.act && u.act[a.dataset.act]) { const v = a.dataset.arg; u.act[a.dataset.act](s, v !== "" && !isNaN(v) ? Number(v) : v); done(); return true; } };
    el.board.addEventListener("click", act);
    el.board.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest("[data-act]")) { e.preventDefault(); act(e); } });
    let drag = null;
    const xy = (e) => { const b = el.board.firstChild.getBoundingClientRect(), k = 640 / b.width; return [(e.clientX - b.left) * k, (e.clientY - b.top) * k]; };
    el.board.addEventListener("pointerdown", (e) => { const a = e.target.closest && e.target.closest("[data-drag]"); if (!a) return; e.preventDefault(); drag = a.dataset.drag; const q = xy(e); if (u.start) u.start(s, drag, ...q); el.board.setPointerCapture(e.pointerId); });
    el.board.addEventListener("pointermove", (e) => { if (drag) { u.drag[drag](s, ...xy(e)); done("live"); } });
    const up = () => { if (drag) { drag = null; done(); } };
    el.board.addEventListener("pointerup", up);
    el.board.addEventListener("pointercancel", up);
    render();
    boards.add({ again: () => { if (view) { if (view.dispose) view.dispose(); view = null; el.board.innerHTML = ""; } if (el.board.isConnected) render(); } });
    return { s, render };
  }

  // 把 s[k] 慢慢變成 to（例如盒子攤開）
  MP.glide = (s, k, to, draw, ms = 900) => {
    const from = s[k], t0 = performance.now(), id = (s.gl = (s.gl || 0) + 1);
    if (g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches) { s[k] = to; return; }
    const run = (now) => { if (s.gl !== id) return; const q = Math.max(0, Math.min(1, (now - t0) / ms)), e = q < 0.5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2; s[k] = from + (to - from) * e; if (q >= 1) s[k] = to; draw(q < 1 ? "live" : undefined); if (q < 1) requestAnimationFrame(run); };
    requestAnimationFrame(run);
  };
  // 小挑戰裡的立體圖
  // 記得每一張拍了什麼：換成平面或立體的時候重拍，題目不變
  const shots = new Map();
  const snap = (q) => (g.MP3 && g.MP3.supported() ? g.MP3.shot(q[0], q[1]) : "");
  MP.pic3 = (list, o) => {
    if (!g.MP3 || !g.MP3.supported()) return "";
    const key = JSON.stringify([list, o]);
    let q = shots.get(key);
    if (!q) {
      if (shots.size > 60) shots.clear();
      shots.set(key, (q = [list, o, shots.size]));
    }
    return `<span class="mp-pic3" data-pic="${q[2]}">${q[3] || (q[3] = snap(q))}</span>`;
  };
  // 換成平面或立體（js/lab-bench.js）：畫面重畫一次，擺好的東西、做到一半的題目都不變
  const boards = new Set();
  MP.again = () => {
    for (const q of shots.values()) q[3] = "";
    g.document.querySelectorAll("[data-pic]").forEach((e) => { const q = Array.from(shots.values()).find((x) => String(x[2]) === e.dataset.pic); if (q) e.innerHTML = q[3] || (q[3] = snap(q)); });
    for (const b of boards) b.again();
  };

  // ---------- 動手探索的頁面 ----------
  function lab(id, root) {
    const u = units[id];
    const $ = (q) => root.querySelector(q);
    let task = null, won = false;
    const box = $("#mp-task");
    const showTask = () => { box.innerHTML = task ? `<i class="${won ? "on" : ""}" aria-hidden="true"></i><p role="status"><span>${won ? "做到了！" : "任務"}</span>${task.t}</p><button type="button">${won ? "下一個任務" : "換一個"}</button>` : ""; };
    const look = (s) => { if (task && !won && task.ok(s)) { won = true; showTask(); } };
    const b = mount(u, { board: $("#mp-board"), tools: $("#mp-tools"), read: $("#lab-result") }, look);
    const next = () => { const was = task && task.t; for (let i = 0; i < 30; i++) { task = u.task(b.s); if (task.t !== was && !task.ok(b.s)) break; } won = false; showTask(); };
    if (u.task) { next(); box.addEventListener("click", (e) => { if (e.target.closest("button")) next(); }); } else box.remove();
    return b;
  }

  // ---------- 小挑戰的頁面 ----------
  function answerHTML(a, i) {
    const box = (label, unit, j, max = 12) => `<label class="mp-in"><span>${label}</span><input inputmode="decimal" autocomplete="off" maxlength="${max}" data-j="${j}" aria-label="第 ${i + 1} 題 ${label}">${unit ? `<span>${unit}</span>` : ""}</label>`;
    if (a.type === "num") return `<div class="input-fields">${a.list.map((x, j) => box(x[0], x[2], j)).join("")}</div>`;
    if (a.type === "frac") return `<div class="input-fields mp-frac"><span>答案</span><span class="mp-fin"><input inputmode="numeric" autocomplete="off" maxlength="5" data-j="0" aria-label="第 ${i + 1} 題 分子"><input inputmode="numeric" autocomplete="off" maxlength="5" data-j="1" aria-label="第 ${i + 1} 題 分母"></span><span>${a.unit || ""}</span></div>`;
    if (a.type === "pick") return `<div class="options${a.pics ? " mp-pics" : ""}" role="radiogroup" aria-label="第 ${i + 1} 題的選項">${a.list.map((x, j) => `<label class="option"><input type="radio" name="q${i}" value="${j}"><span>${x}</span></label>`).join("")}</div>`;
    return `<div class="mp-op"><div class="mp-board"></div><div class="lab-controls mp-tools"></div></div>`;
  }
  // null：還沒作答
  function mark(a, card, st) {
    if (a.type === "pick") { const x = card.querySelector("input:checked"); return x ? Number(x.value) === a.a : null; }
    if (a.type === "op") return st && st.touched ? a.u.ok(st.s) : null;
    const v = Array.from(card.querySelectorAll("input[data-j]"), (x) => x.value.trim());
    if (v.some((x) => x === "")) return null;
    const n = v.map(num);
    if (n.some(isNaN)) return false;
    if (a.type === "num") return a.list.every((x, j) => Math.abs(n[j] - x[1]) < 1e-9);
    return n[1] > 0 && n[0] * a.d === a.n * n[1] && (!a.simple || gcd(n[0], n[1]) === 1);
  }
  const make = (id) => units[id].quiz.map((f) => f());
  function quiz(id, root) {
    const box = root.querySelector("#questions"), score = root.querySelector("#score");
    let qs = [], ops = [];
    const tell = () => {
      const cards = Array.from(box.children), done = cards.filter((x) => x.matches(".correct,.incorrect")).length, right = cards.filter((x) => x.matches(".correct")).length;
      score.textContent = !done ? "準備好了嗎？從第 1 題開始吧！" : done < qs.length ? `已經檢查 ${done} 題，答對 ${right} 題。` : right === qs.length ? "全部答對，太棒了！" : `答對 ${right} / ${qs.length} 題。還沒對的，先想一小步，再改一改。`;
    };
    const clear = (card) => { if (!card.matches(".correct,.incorrect")) return; card.classList.remove("correct", "incorrect"); card.querySelector(".feedback").textContent = ""; tell(); };
    const check = (i) => {
      const card = box.children[i], ok = mark(qs[i].a, card, ops[i]), f = card.querySelector(".feedback");
      if (ok === null) { f.textContent = qs[i].a.type === "op" ? "先動手操作，再檢查。" : "還沒有作答喔。"; return false; }
      card.classList.toggle("correct", ok);
      card.classList.toggle("incorrect", !ok);
      f.textContent = ok ? "✓ 答對了！" : "再想一想，先走一小步。";
      const d = card.querySelector("details");
      d.hidden = false;
      d.open = !ok;
      tell();
      return true;
    };
    const fresh = () => {
      qs = make(id);
      box.innerHTML = qs.map((q, i) => `<article class="question"><div class="question-top"><span class="question-kind">${q.k}</span></div><h2>第 ${i + 1} 題</h2><p class="question-prompt">${q.q}</p>${q.v ? `<div class="question-visual">${q.v}</div>` : ""}<form>${answerHTML(q.a, i)}<button class="check-answer" type="submit">檢查</button></form><p class="feedback" role="status"></p><details class="solution" hidden><summary>解題說明</summary><div>${q.w}</div></details></article>`).join("");
      ops = qs.map((q, i) => {
        if (q.a.type !== "op") return null;
        const card = box.children[i], st = { touched: false };
        const m = mount(q.a.u, { board: card.querySelector(".mp-board"), tools: card.querySelector(".mp-tools") }, () => { if (st.s) { st.touched = true; clear(card); } });
        st.s = m.s;
        return st;
      });
      Array.from(box.children).forEach((card, i) => { card.querySelector("form").onsubmit = (e) => { e.preventDefault(); check(i); }; card.addEventListener("input", () => clear(card)); });
      tell();
    };
    root.querySelector("#new-set").onclick = () => { fresh(); g.scrollTo({ top: 0 }); };
    root.querySelector("#check-all").onclick = () => { const miss = qs.map((_, i) => check(i)).indexOf(false); if (miss >= 0) box.children[miss].scrollIntoView({ block: "center", behavior: "smooth" }); };
    fresh();
    // 測試用：看得到這一組的答案
    MP.now = () => qs;
  }
  Object.assign(MP, { mount, make, mark });

  // ---------- 開始 ----------
  MP.start = (mode) => {
    const id = new URLSearchParams(g.location.search).get("u") || "";
    const meta = g.LS && g.LS.MathPlus && g.LS.MathPlus.get(id);
    if (!meta || !units[id]) { document.querySelector("h1").textContent = "找不到這個單元"; return; }
    document.documentElement.dataset.f = meta.field;
    document.body.dataset.unit = id;
    document.title = `${meta.title}${mode === "quiz" ? "五題小挑戰" : ""}｜數學實驗室`;
    document.querySelector("h1").innerHTML = mode === "quiz" ? `${meta.title}<span>五題小挑戰</span>` : meta.title;
    document.querySelector(".subtitle").textContent = mode === "quiz" ? "五種題型，每次的題目都不一樣" : meta.desc;
    if (mode === "quiz") quiz(id, document);
    else { document.querySelector("#mp-think").textContent = meta.think; lab(id, document); }
  };

  // ---------- 幾個年級共用的玩法 ----------
  const COL = [C, P, B, G, Y, C, P, B];
  const dot = (x, y, R, f) => as(`counter:${x},${y},${R},${f}`, c(x, y, R, f));
  const worth = (k, dec) => (k < dec ? (10 ** (k - dec)).toFixed(dec - k) : k - dec > 3 ? ["萬", "十萬", "百萬", "千萬", "億"][k - dec - 4] || "" : String(10 ** (k - dec))); // 這一位的一個是多少
  // 位值表：每一位有幾個圓片，十個換上一位的一個。places 由大到小，dec 是小數位數
  MP.placeNum = (o) => {
    const n = o.places.length, w = 640 / n, val = (s) => sum(s.cnt.map((x, i) => x * 10 ** (n - 1 - i)));
    const show = (v) => (o.dec ? (v / 10 ** o.dec).toFixed(o.dec) : com(v));
    const per = n > 5 ? 3 : 5, R = Math.min(17, w / (per * 2.3 + 0.5));
    const board = (s, live) => o.places.map((name, i) => {
      const x = i * w, k = s.cnt[i];
      const chips = rep(k, (j) => { const cx = x + w / 2 + ((j % per) - (per - 1) / 2) * R * 2.3, cy = 72 + Math.floor(j / per) * R * 2.3 + R, f = COL[(i + 8 - n) % 8]; return key(`c${i}-${j}`, as(`counter:${cx},${cy},${R},${f},${worth(n - 1 - i, o.dec || 0)}`, chip(cx, cy, R, f))); });
      const b = (name2, y, f, txt, lab) => tap(name2, i, r(x + w * 0.12, y, w * 0.76, 44, f, 'rx="6"') + t(x + w / 2, y + 23, txt, 24), lab);
      return (i % 2 ? "" : r(x, 0, w, 380, GL, 'stroke="none"')) + t(x + w / 2, 28, name, n > 5 ? 22 : 26) + chips + (o.dec && i === n - o.dec - 1 ? c(x + w, 262, 5, INK) : "") + t(x + w / 2, 254, k > 9 ? "" : k, 46, 'class="mp-num"') + (live ? (k >= 10 ? b("up", 288, Y, n > 5 ? "換" : "十個換一個", `${name}位十個換一個`) : b("inc", 288, W, "＋", `${name}位加一個`)) + b("dec", 335, W, "−", `${name}位拿走一個`) : "");
    }).join("");
    return {
      init: () => ({ cnt: o.start.slice() }), h: 384, val, show, board,
      act: {
        inc: (s, i) => { if (s.cnt[i] < 10) s.cnt[i]++; },
        dec: (s, i) => { if (s.cnt[i] > 0) s.cnt[i]--; },
        up: (s, i) => { if (i === 0) { s.cnt[0] = 9; return; } if (s.cnt[i - 1] < 10) { s.cnt[i] -= 10; s.cnt[i - 1]++; } },
      },
      draw: (s) => board(s, true),
      tools: () => [MP.btn("全部清掉", (s) => (s.cnt = o.places.map(() => 0)))],
      read: (s) => {
        const v = val(s), parts = s.cnt.map((k, i) => (k ? `${k} 個${o.dec ? fx(10 ** (n - 1 - i) / 10 ** o.dec) : com(10 ** (n - 1 - i))}` : "")).filter(Boolean);
        return `<h2>這個數是</h2>${eq(show(v))}${o.dec ? "" : `<p>讀作「${readNum(v)}」。</p>`}<p>${parts.length ? parts.join("、") + "，合起來就是這個數。" : "還沒有放圓片。"}</p>${s.cnt.some((x) => x > 9) ? "<p><b>有一位滿十個了，換成上一位的一個。</b></p>" : ""}`;
      },
    };
  };
  // 加減法：一位一位合起來，滿十就換；不夠拿就拆上一位。gen(op) 回傳最小單位的整數 [a, b]
  MP.regroup = (o) => {
    const n = o.places.length, w = 460 / n;
    const dig = (v) => seq(n, (i) => Math.floor(v / 10 ** (n - 1 - i)) % 10);
    const show = (v) => (o.dec ? (v / 10 ** o.dec).toFixed(o.dec) : String(v));
    const deal = (s, op = s.op) => { const [a, b] = o.gen(op); Object.assign(s, { op, a, b, cnt: op === "+" ? dig(a).map((x, i) => x + dig(b)[i]) : dig(a), took: seq(n, () => false), msg: "" }); return s; };
    const done = (s) => (s.op === "+" ? s.cnt.every((x) => x < 10) : s.took.every((x, i) => x || !dig(s.b)[i]));
    const cell = (v) => dig(v).map((x, i) => (i < n - o.dec - 1 && v < 10 ** (n - 1 - i) ? "" : x)); // 前面的 0 不寫
    const u = {
      init: () => deal({}, "+"), h: 384, done, show,
      tools: (s) => [...(o.ops === "+" ? [] : [Object.assign(MP.sel("op", "", [["+", "加法"], ["-", "減法"]]), { after: (q) => deal(q) })]), MP.btn("換一題", (q) => deal(q)), MP.btn("重來", (q) => { const [a, b] = [q.a, q.b]; Object.assign(q, { cnt: q.op === "+" ? dig(a).map((x, i) => x + dig(b)[i]) : dig(a), took: seq(n, () => false), msg: "" }); })],
      act: {
        col: (s, i) => {
          s.msg = "";
          if (s.op === "+") { if (s.cnt[i] >= 10 && i) { s.cnt[i] -= 10; s.cnt[i - 1]++; } return; }
          const need = dig(s.b)[i];
          if (s.took[i] || !need) return;
          if (s.cnt[i] >= need) { s.cnt[i] -= need; s.took[i] = true; } else if (s.cnt[i - 1] > 0) { s.cnt[i - 1]--; s.cnt[i] += 10; } else s.msg = `${o.places[i - 1]}位也沒有，先從再上一位拆。`;
        },
      },
      draw: (s) => {
        const need = dig(s.b);
        return o.places.map((name, i) => {
          const x = i * w, k = s.cnt[i], per = 4, R = Math.min(15, w / 9.6);
          const chips = rep(k, (j) => { const cx = x + w / 2 + ((j % per) - 1.5) * R * 2.3, cy = 66 + Math.floor(j / per) * R * 2.3 + R, f = COL[(i + 8 - n) % 8]; return key(`c${i}-${j}`, as(`counter:${cx},${cy},${R},${f},${worth(n - 1 - i, o.dec || 0)}`, c(cx, cy, R, f))); });
          const say = s.op === "+" ? (k >= 10 ? "換一個" : "") : s.took[i] || !need[i] ? "" : k >= need[i] ? `拿走 ${need[i]}` : "拆一個";
          const ok = say && !(s.op === "+" && !i);
          return (i % 2 ? "" : r(x, 0, w, 384, GL, 'stroke="none"')) + t(x + w / 2, 28, name, 25) + chips + (ok ? tap("col", i, r(x + 5, 292, w - 10, 48, say === "拆一個" ? C : Y, 'rx="6"') + t(x + w / 2, 317, say, Math.min(22, w / 4.2)), `${name}位${say}`) : "") + t(x + w / 2, 362, `${k} 個`, 20);
        }).join("") + r(470, 0, 170, 384, W, 'stroke="none"') + column(s);
      },
      read: (s) => `<h2>${show(s.a)} ${s.op === "+" ? "＋" : "−"} ${show(s.b)}</h2>${done(s) ? eq(`${show(s.a)} ${s.op === "+" ? "＋" : "−"} ${show(s.b)} ＝ ${show(s.op === "+" ? s.a + s.b : s.a - s.b)}`) : ""}<p>${s.msg || (s.op === "+" ? (done(s) ? "每一位都不到十個，算完了。" : "有一位滿十個了。十個換成上一位的一個，就是直式的「進位」。") : done(s) ? "剩下的就是答案。" : "每一位拿走要減的個數。不夠的時候，從上一位拆一個，變成這一位的十個，就是直式的「退位」。")}</p>`,
      task: (s0) => { const op = o.ops === "+" ? "+" : pick(["+", "-"]); return { t: op === "+" ? "選加法，把滿十的位都換好，算出答案。" : "選減法，每一位都拿走，算出剩下多少。", ok: (s) => s.op === op && done(s) }; },
    };
    // 右邊的直式
    function column(s) {
      const cw = 150 / Math.max(3, n), x = (i) => 632 - (n - 1 - i) * cw - cw / 2;
      const row = (v, y) => cell(v).map((d, i) => t(x(i), y, d, 34, 'class="mp-num"')).join("") + (o.dec ? c(x(n - o.dec - 1) + cw / 2, y + 12, 3, INK) : "");
      return row(s.a, 120) + row(s.b, 176) + t(x(0) - cw * 0.72, 176, s.op === "+" ? "＋" : "−", 28) + l(482, 206, 634, 206) + (done(s) ? row(s.op === "+" ? s.a + s.b : s.a - s.b, 240) : "");
    }
    return u;
  };
  // 除法：從最大的位開始平分，分不完的換成下一位的十個
  MP.divide = (o) => {
    const n = o.places.length, show = (v) => (o.dec ? fx(v / 10 ** o.dec, o.dec) : String(v));
    const deal = (s) => { const [a, d] = o.gen(); return Object.assign(s, { a, d, cnt: seq(n, (i) => Math.floor(a / 10 ** (n - 1 - i)) % 10), q: seq(n, () => null), i: 0 }); };
    const w = 640 / n;
    const next = (s) => {
      if (s.i >= n) return;
      if (s.q[s.i] === null) { s.q[s.i] = Math.floor(s.cnt[s.i] / s.d); s.cnt[s.i] -= s.q[s.i] * s.d; if (!s.cnt[s.i] || s.i === n - 1) s.i++; } else { s.cnt[s.i + 1] += s.cnt[s.i] * 10; s.cnt[s.i] = 0; s.i++; }
    };
    const Q = (s) => sum(s.q.map((x, i) => (x || 0) * 10 ** (n - 1 - i)));
    return {
      init: () => deal({}), h: 384, Q,
      tools: (s) => [MP.btn(s.i >= n ? "分完了" : s.q[s.i] === null ? `平分「${o.places[s.i]}」` : `剩下的換成「${o.places[s.i + 1]}」`, next, s.i >= n), MP.btn("重來", (x) => { const [a, d] = [x.a, x.d]; Object.assign(x, { cnt: seq(n, (i) => Math.floor(a / 10 ** (n - 1 - i)) % 10), q: seq(n, () => null), i: 0 }); }), MP.btn("換一題", (x) => deal(x))],
      draw: (s) => {
        const many = s.d > 6, g2 = many ? 1 : s.d, gw = 640 / g2;
        return o.places.map((name, i) => { const k = s.cnt[i], per = Math.min(10, Math.floor((w - 12) / 19)); return (i === s.i ? r(i * w + 2, 2, w - 4, 196, "#fdf3d6", 'stroke-width="2"') : i % 2 ? "" : r(i * w, 0, w, 200, GL, 'stroke="none"')) + t(i * w + w / 2, 24, `${name}　${k} 個`, 21) + rep(Math.min(k, per * 7), (j) => key(`c${i}-${j}`, dot(i * w + w / 2 + ((j % per) - (Math.min(per, k) - 1) / 2) * 19, 54 + Math.floor(j / per) * 19, 8.5, COL[(i + 8 - n) % 8]))); }).join("") + rep(g2, (m) => as(`tray:${m * gw + 10},218,${gw - 20},152,#fbf4e4`, r(m * gw + 4, 212, gw - 8, 164, W, 'rx="6"')) + t(m * gw + gw / 2, 232, many ? `${s.d} 份，每一份都是` : `第 ${m + 1} 份`, 20) + s.q.map((q, i) => (q ? rep(q, (j) => { const per = Math.max(3, Math.floor((gw - 28) / 17)); const before = sum(s.q.slice(0, i).map((x) => x || 0)) + j; return key(`q${m}-${i}-${j}`, dot(m * gw + 23 + (before % per) * 17, 258 + Math.floor(before / per) * 17, 7.5, COL[(i + 8 - n) % 8])); }) : "")).join("") + t(m * gw + gw / 2, 356, show(Q(s)), 28, 'class="mp-num"'));
      },
      read: (s) => { const rem = s.i >= n ? s.cnt[n - 1] : 0; return `<h2>${show(s.a)} ÷ ${s.d}</h2>${s.i >= n ? eq(`${show(s.a)} ÷ ${s.d} ＝ ${show(Q(s))}${rem ? `…${show(rem)}` : ""}`) : ""}<p>${s.i >= n ? `每一份 ${show(Q(s))}${rem ? `，還剩下 ${show(rem)}，不夠再分` : "，剛好分完"}。` : s.q[s.i] === null ? `現在分「${o.places[s.i]}」：有 ${s.cnt[s.i]} 個，分成 ${s.d} 份。` : `每一份分到 ${s.q[s.i]} 個，還剩 ${s.cnt[s.i]} 個。一個可以換成下一位的十個。`}</p><p>從最大的位開始分，直式的除法也是這樣算。</p>`; },
      task: () => ({ t: "一位一位分下去，把這一題分完。", ok: (s) => s.i >= n }),
    };
  };
  // 乘法拆開算：長方形的面積
  MP.area = (o) => ({
    init: () => ({ a: o.a[2], b: o.b[2], cut: true }), h: 384,
    tools: () => [MP.step("a", "寬", o.a[0], o.a[1]), MP.step("b", "高", o.b[0], o.b[1]), MP.sel("cut", "", [[true, "拆開"], [false, "合起來"]]), MP.btn("換一組", (s) => { s.a = ri(o.a[0], o.a[1]); s.b = ri(o.b[0], o.b[1]); })],
    parts(s) { const f = (v) => { const out = []; for (let k = 10 ** (String(v).length - 1); k >= 1; k /= 10) { const d = Math.floor(v / k) % 10; if (d) out.push(d * k); } return out; }; return [f(s.a), f(s.b)]; },
    draw(s) {
      // 比例太懸殊時，小的那一塊放寬一點，才看得到裡面的字
      const [A, Bq] = this.parts(s), len = (list, total) => { const min = total * 0.2, raw = list.map((v) => (v / sum(list)) * total); const small = raw.map((v) => v < min); const spare = total - sum(raw.map((v, i) => (small[i] ? min : 0))), big = sum(raw.filter((v, i) => !small[i])); return raw.map((v, i) => (small[i] ? min : (v / big) * spare)); };
      const W0 = 500, H0 = o.b[1] > 9 ? 280 : 200, ws = len(A, W0), hs = len(Bq, H0), cols = [G, Y, B, C, P, GL];
      let out = "", y = 60;
      Bq.forEach((bv, j) => { let x = 100; A.forEach((av, i) => { const f = cols[(j * A.length + i) % 6]; out += s.cut ? key(`p${i}-${j}`, r(x + i * 6, y + j * 6, ws[i], hs[j], f) + t(x + i * 6 + ws[i] / 2, y + j * 6 + hs[j] / 2, av * bv, Math.min(30, ws[i] / 3.2))) : r(x, y, ws[i] + 0.5, hs[j] + 0.5, G, 'stroke="none"'); if (!j) out += t(x + (s.cut ? i * 6 : 0) + ws[i] / 2, 34, s.cut ? av : "", 24); x += ws[i]; }); if (s.cut) out += t(60, y + j * 6 + hs[j] / 2, bv, 24); y += hs[j]; });
      return out + (s.cut ? "" : r(100, 60, W0, H0, "none") + t(350, 34, s.a, 26) + t(60, 60 + H0 / 2, s.b, 26) + t(350, 60 + H0 / 2, `${s.a} × ${s.b}`, 38));
    },
    read(s) { const [A, Bq] = this.parts(s), list = Bq.flatMap((b) => A.map((a) => [a, b])); return `<h2>${s.a} × ${s.b}</h2>${eq(`${s.a} × ${s.b} ＝ ${com(s.a * s.b)}`)}<p>${list.map(([a, b]) => `${a} × ${b} ＝ ${com(a * b)}`).join("<br>")}</p>${list.length > 1 ? `<p>${list.map(([a, b]) => com(a * b)).join(" ＋ ")} ＝ ${com(s.a * s.b)}</p>` : ""}<p>長方形切成幾塊，每一塊都好算，加起來就是全部。</p>`; },
    task: () => { const a = ri(o.a[0], o.a[1]), b = ri(o.b[0], o.b[1]); return { t: `排出 ${a} × ${b}，看看拆成哪幾塊。`, ok: (s) => s.a === a && s.b === b && s.cut }; },
  });
  // 應用題畫成線段圖：gens 的每一個回傳 { q, bars, steps, a, unit, w }
  //   bars: [[名稱, [[長度, 標示, 顏色], …]], …]　steps: [[要算什麼, 算式], …]
  const em = (s) => [...String(s)].reduce((n, c) => n + (/[\u2e80-\uffef]/.test(c) ? 1 : c === " " ? 0.3 : 0.62), 0); // 這幾個字有幾個字寬：窄窄的一段，字要跟著變小
  const bars = (list, upto = 99) => {
    const max = Math.max(...list.map((b) => sum(b[1].map((x) => x[0])))), k = 500 / max, h = Math.min(74, 300 / list.length);
    return list.map(([name, segs], i) => { let x = 120; const y = 30 + i * (h + 26); return t(58, y + h / 2, name, 22) + segs.map(([v, s, f, from]) => { const w2 = Math.max(26, v * k), out = r(x, y, w2, h, f || G, 'data-mat="maple" data-h="12"') + t(x + w2 / 2, y + h / 2, from !== undefined && upto < from ? "？" : s, Math.min(24, (w2 - 8) / Math.max(1, em(s)))); x += w2; return out; }).join(""); }).join("");
  };
  MP.bars = (list) => svg(bars(list), 60 + list.length * (Math.min(74, 300 / list.length) + 26));
  MP.story = (gens) => {
    const deal = (s, i = s.i) => Object.assign(s, { i, g: gens[i][1](), n: 0 });
    return {
      init: () => deal({}, 0), h: 340,
      tools: (s) => [Object.assign(MP.sel("i", "題目", gens.map((x, i) => [i, x[0]])), { after: (q) => deal(q) }), MP.btn(s.n < s.g.steps.length ? (s.n ? "再算下一步" : "先算第一步") : "算完了", (q) => q.n++, s.n >= s.g.steps.length), MP.btn("換數字", (q) => deal(q))],
      draw: (s) => bars(s.g.bars, s.n),
      read: (s) => `<h2 class="mp-story">${s.g.q}</h2><ol class="mp-steps">${s.g.steps.slice(0, s.n).map(([a, b]) => `<li>${a}<b>${b}</b></li>`).join("")}</ol>${s.n < s.g.steps.length ? `<p>先看圖想一想：${s.n ? "接下來" : "第一步"}要算什麼？想好再按按鈕。</p>` : eq(`答案是 ${s.g.a} ${s.g.unit}`)}`,
      task: (s) => { const i = ri(0, gens.length - 1); return { t: `選「${gens[i][0]}」，先自己想，再一步一步算完。`, ok: (x) => x.i === i && x.n >= x.g.steps.length }; },
      quiz: gens.map(([name, f]) => () => { const x = f(); return { k: name, q: x.q, v: MP.bars(x.bars.map(([n, segs]) => [n, segs.map(([v, s, c0, from]) => [v, from !== undefined ? "？" : s, c0])])), a: N(x.a, x.unit), w: x.steps.map(([a, b]) => `${a}：${b}`).join("<br>"), d: { x } }; }),
    };
  };
  // 四則運算：點要先算的運算符號。數用分數 [分子, 分母] 存，算起來不會有誤差
  const fr = (n, d = 1) => { const k = gcd(n, d) || 1; return [n / k, d / k]; };
  const calc = ([a, b], o2, [x, y]) => (o2 === "＋" ? fr(a * y + x * b, b * y) : o2 === "−" ? fr(a * y - x * b, b * y) : o2 === "×" ? fr(a * x, b * y) : fr(a * y, b * x));
  const isOp = (x) => typeof x === "string" && "＋−×÷".includes(x), hi = (x) => x === "×" || x === "÷";
  // 這個運算可以先算嗎？可以回傳 ""，不行回傳原因
  function why(tk, i) {
    const depth = (j) => tk.slice(0, j).filter((x) => x === "(").length - tk.slice(0, j).filter((x) => x === ")").length;
    if (!Array.isArray(tk[i - 1]) || !Array.isArray(tk[i + 1])) return "旁邊的括號還沒算完，先算括號裡面。";
    if (tk.some((x, j) => isOp(x) && depth(j) > depth(i))) return "有括號，要先算括號裡面的。";
    if (hi(tk[i])) return hi(tk[i - 2]) ? "乘法和除法連在一起，要從左邊算起。" : "";
    if (hi(tk[i - 2]) || hi(tk[i + 2])) return "旁邊有乘法或除法，要先算乘除，再算加減。";
    return isOp(tk[i - 2]) ? "加法和減法連在一起，要從左邊算起。" : "";
  }
  function reduce(tk, i) {
    const out = [...tk.slice(0, i - 1), calc(tk[i - 1], tk[i], tk[i + 1]), ...tk.slice(i + 2)];
    for (let j = 0; j < out.length; j++) if (out[j] === "(" && Array.isArray(out[j + 1]) && out[j + 2] === ")") out.splice(j, 3, out[j + 1]);
    return out;
  }
  function value(tk) { tk = tk.slice(); while (tk.length > 1) { const i = tk.findIndex((x, j) => isOp(x) && !why(tk, j)); tk = reduce(tk, i); } return tk[0]; }
  const flat = (v, frac) => (v[1] === 1 ? String(v[0]) : frac ? mix(v[0], v[1]) : fx(v[0] / v[1]));
  const line = (tk, frac) => tk.map((x) => (Array.isArray(x) ? flat(x, frac) : isOp(x) ? ` ${x} ` : x === "(" ? "（" : "）")).join("");
  // 打開寫成一行的算式："6 ＋ 3 × ( 4 − 1 )"，數可以是整數、小數或 a/b
  const parse = (s) => s.trim().split(/\s+/).map((x) => (/^\d+\/\d+$/.test(x) ? fr(...x.split("/").map(Number)) : /^[\d.]+$/.test(x) ? fr(Math.round(Number(x) * 1000), 1000) : x));
  Object.assign(MP, { parse, value, line, flat, why, reduce, fr, calc });
  MP.expr = (kinds, frac = false) => {
    const deal = (s, i = s.i) => { const tk = parse(kinds[i][1]()); return Object.assign(s, { i, tk, log: [line(tk, frac)], msg: "" }); };
    return {
      init: () => deal({}, 0), h: 230,
      tools: () => [Object.assign(MP.sel("i", "", kinds.map((x, i) => [i, x[0]])), { after: (q) => deal(q) }), MP.btn("換一題", (q) => deal(q))],
      act: { op: (s, i) => { const m = why(s.tk, i); s.msg = m; if (!m) { s.tk = reduce(s.tk, i); s.log.push(line(s.tk, frac)); } } },
      draw: (s) => {
        const wid = (x) => (Array.isArray(x) ? (x[1] !== 1 && frac ? (x[0] > x[1] ? 74 : 44) : Math.max(1, flat(x).length) * 25 + 12) : isOp(x) ? 62 : 22);
        const total = sum(s.tk.map(wid)), k = Math.min(1.25, 610 / total);
        let x = -total / 2;
        return `<g transform="translate(320 118) scale(${k.toFixed(3)})">${s.tk.map((a, i) => { const w2 = wid(a), m = x + w2 / 2; x += w2; if (Array.isArray(a)) { if (a[1] !== 1 && frac) { const w3 = Math.floor(a[0] / a[1]); return as(`tile:${m - w2 / 2 + 1},-37,${w2 - 2},74`, "") + (w3 ? t(m - 20, 0, w3, 40, 'class="mp-num"') : "") + tf(m + (w3 ? 16 : 0), 0, a[0] % a[1], a[1], 30); } return as(`tile:${m - w2 / 2 + 4},-31,${w2 - 8},62`, "") + t(m, 0, flat(a), 42, 'class="mp-num"'); } return isOp(a) ? tap("op", i, c(m, 0, 25, Y) + t(m, 1, a, 30), `先算這個${{ "＋": "加", "−": "減", "×": "乘", "÷": "除" }[a]}`) : t(m, 0, a === "(" ? "(" : ")", 46); }).join("")}</g>`;
      },
      read: (s) => `<h2>點一下要先算的符號</h2><p class="mp-log">${s.log.map((x, i) => (i ? "＝ " : "") + x).join("<br>")}</p><p role="status"><b>${s.msg || (s.tk.length === 1 ? "算完了！" : "")}</b></p><p>先算括號裡面，再算乘除，最後算加減；同一級從左邊算起。</p>`,
      task: () => { const i = ri(0, kinds.length - 1); return { t: `選「${kinds[i][0]}」，照順序把它算完。`, ok: (s) => s.i === i && s.tk.length === 1 }; },
    };
  };
})(typeof window !== "undefined" ? window : globalThis);
