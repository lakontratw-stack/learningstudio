(function (g) {
  "use strict";
  // 數學小挑戰「先想一小步」（2026-12-30）：卡住了，先問一個更小的問題，用點的就能答；想通了再下一步，最後回到原來的題目自己算。
  // - 小問題都用這一題自己的數字算出來（js/steps/g1.js～g6.js），不用 AI、不用網路，數字不會錯。
  // - 選錯了不直接說答案：給一個換個方式看的提示，再選一次。
  // - 原來題目的答案一定留給孩子自己算；小步驟走完，或又答錯一次，才看得到完整的解題說明。
  // 放在每一頁小挑戰裡（js/mathplus/quiz.html 和 mathlab/ 的小挑戰），不改出題、計算和批改。
  //   Steps.add(單元, { cards: [觀念卡], k: [第 1 題的小步驟函式, …] })
  //   函式收到那一題的數（出題函式裡的變數，q.d），回傳一串 n(…) 或 c(…)
  const doc = g.document;
  const units = {},
    cards = {};
  const Steps = (g.Steps = { units, cards, add: (id, u) => (units[id] = u), card: (id, x) => (cards[id] = x) });

  // ---------- 寫小步驟用的工具 ----------
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const shuf = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const lcm = (a, b) => (a * b) / gcd(a, b);
  const fx = (v, d = 6) => String(+(+v).toFixed(d));
  const com = (v) => (v < 10000 ? fx(v) : fx(v).replace(/^\d+/, (x) => x.replace(/\B(?=(\d{3})+(?!\d))/g, ","))); // 一萬以上才加逗號，和題目一樣
  const F = (a, b) => `<span class="st-f"><span>${a}</span><span>${b}</span></span>`;
  const divs = (v) => { const out = []; for (let i = 1; i <= v; i++) if (v % i === 0) out.push(i); return out; };
  // 數字的干擾選項：先用常見的錯法，不夠再從旁邊的數補（往上、往下隨機，對的答案才不會老是在中間）
  function near(v, list, by = 1, count = 2, low = 0) {
    const out = [];
    const put = (x) => { x = +(+x).toFixed(6); if (Number.isFinite(x) && x >= low && x !== v && !out.includes(x) && out.length < count) out.push(x); };
    list.forEach(put);
    const up = Math.random() < 0.5 ? 1 : -1;
    for (let i = 1; out.length < count && i < 60; i++) { put(v + by * i * up); put(v - by * Math.ceil(i / 2) * up); }
    return out;
  }
  // 數字題：問什麼、對的數、[常見的錯], 選錯時的提示, 想通後的一句話, { u 單位, by 旁邊的數差多少, low 最小, v 圖, nv 提示的圖, say 念法 }
  const n = (ask, good, bad = [], no = "", ok = "", o = {}) => ({ num: true, ask, good, bad: near(good, Array.isArray(bad) ? bad : [bad], o.by || 1, o.count || 2, o.low === undefined ? 0 : o.low), no, ok, ...o });
  // 選擇題：問什麼、對的、[錯的…], 提示, 一句話
  const c = (ask, good, bad, no = "", ok = "", o = {}) => ({ ask, good, bad: [...new Set(bad.map(String))].filter((x) => x !== String(good)), no, ok, ...o });
  // 兩步驟、三步驟的應用題（engine.js 的 MP.story）：steps 是 [[要算什麼, "算式 ＝ 得數"], …]。
  // 先想第一步要算什麼 → 把前面的步驟算出來 → 最後一步只選算式，答案留給孩子算
  const OPS = { "＋": ["−", "×"], "−": ["＋", "×"], "×": ["＋", "÷"], "÷": ["×", "−"] };
  // 換一個運算符號當別的選項；換成減法、除法的時候，大的放前面
  function swap(left, op, q) {
    const p = left.split(op).map((v) => v.trim());
    if (p.length === 2 && (q === "−" || q === "÷") && Number(p[0].replace(/,/g, "")) < Number(p[1].replace(/,/g, ""))) p.reverse();
    return p.join(` ${q} `);
  }
  function story(x, o = {}) {
    const st = x.steps.map(([what, eq]) => { const [left, right] = eq.split("＝").map((v) => v.trim()); return { what, left, right }; });
    const last = st[st.length - 1],
      op = (last.left.match(/[＋−×÷]/) || ["＋"])[0],
      out = [];
    if (st.length > 1) out.push(c("這一題要分幾步算。第一步先算哪一個？", st[0].what, st.slice(1).map((s) => s.what), o.first || "找一找：哪一個用題目給的數，就可以直接算出來？", `先算：${st[0].what}`));
    st.slice(0, -1).forEach((s) => {
      const v = Number(s.right.replace(/,/g, ""));
      if (Number.isFinite(v)) out.push(n(`${s.what}？　${s.left} ＝？`, v, (o.miss && o.miss(s)) || [], o.how || "把算式寫在計算紙上，一位一位算。", `${s.what}：${s.left} ＝ ${s.right}`, { by: v >= 40 && Number.isInteger(v) ? 10 : Number.isInteger(v) ? 1 : 0.1 }));
      else out.push(c(`${s.what}？　${s.left}`, s.right, (o.bad && o.bad(s)) || [], o.how || "把算式寫在計算紙上，一步一步算。", `${s.what}：${s.left} ＝ ${s.right}`));
    });
    out.push(c(`最後算「${last.what}」。用哪一個算式？`, last.left, OPS[op].map((q) => swap(last.left, op, q)), o.last || "想一想：東西變多了還是變少了？是一份一份的，還是合在一起？", `用 ${last.left}`));
    return out;
  }
  // 四則混合（engine.js 的 MP.parse、why、reduce）：先算哪一個 → 算出來 → 剩下的樣子。最後一步留給孩子
  function expr(e, o = {}) {
    const M = g.MP,
      out = [],
      isOp = (x) => typeof x === "string" && "＋−×÷".includes(x),
      num = (tk, i, d) => { for (let j = i + d; j >= 0 && j < tk.length; j += d) if (Array.isArray(tk[j])) return tk[j]; return null; },
      show = (tk, i) => `${M.flat(num(tk, i, -1), o.frac)} ${tk[i]} ${M.flat(num(tk, i, 1), o.frac)}`;
    let tk = M.parse(e);
    for (let k = 0; k < (o.max || 2); k++) {
      const ops = tk.map((x, i) => (isOp(x) ? i : -1)).filter((i) => i >= 0);
      if (ops.length < 2) break;
      const at = ops.find((i) => !M.why(tk, i)),
        rest = ops.filter((i) => M.why(tk, i)),
        v = M.calc(tk[at - 1], tk[at], tk[at + 1]),
        next = M.reduce(tk, at);
      if (rest.length) out.push(c(k ? `剩下 ${M.line(tk, o.frac)}。再來先算哪一個？` : "先算哪一個？", show(tk, at), [...new Set(rest.map((i) => show(tk, i)))].filter((x) => x !== show(tk, at)).slice(0, 2), M.why(tk, rest[0]) || "先算括號裡面，再算乘除，最後算加減。", `先算 ${show(tk, at)}`));
      if (v[1] === 1) out.push(n(`${show(tk, at)} 是多少？`, v[0], [], "把算式寫在計算紙上算。", `算式變成 ${M.line(next, o.frac)}`, { by: v[0] >= 40 ? 10 : 1 }));
      else if (o.frac) out.push(o.fr ? o.fr(tk, at, v, show(tk, at), next) : c(`${show(tk, at)} 是多少？`, M.flat(v, true), [F(v[0] + 1, v[1]), F(v[0], v[1] + 1)], "先約分再乘，或先通分再加減。", `算式變成 ${M.line(next, true)}`));
      else out.push(n(`${show(tk, at)} 是多少？`, +(v[0] / v[1]).toFixed(6), [], "把算式寫在計算紙上，小數點要放對。", `算式變成 ${M.line(next)}`, { by: Number.isInteger((v[0] / v[1]) * 10) ? 0.1 : 0.01 }));
      tk = next;
    }
    return out;
  }
  Object.assign(Steps, { ri, shuf, gcd, lcm, fx, com, F, divs, near, n, c, story, expr });

  // ---------- 小步驟的圖：簡單的線條，平面和立體都一樣（寫在紙上） ----------
  const K = "#24523f", INK = "#10302c", G = "#9fcbad", Y = "#f0cf7e", B = "#9cc7e0", C = "#ec9f87", P = "#c3aed6", W = "#fffdf6";
  const svg = (w, h, s) => `<svg class="st-svg" viewBox="0 0 ${w} ${h}" style="max-width:${w}px" aria-hidden="true">${s}</svg>`;
  const T = (x, y, s, z = 18, o = "") => `<text x="${x}" y="${y}" font-size="${z}" ${o}>${s}</text>`;
  const R = (x, y, w, h, f = W, o = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
  const O = (x, y, r, f = W, o = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
  const Lx = (a, b, d, e, o = "") => `<line x1="${a}" y1="${b}" x2="${d}" y2="${e}" ${o}/>`;
  const Pa = (d, f = "none", o = "") => `<path d="${d}" fill="${f}" ${o}/>`;
  const pic = {
    svg, T, R, O, L: Lx, P: Pa, col: { K, INK, G, Y, B, C, P, W },
    // 十格板：a 個一種顏色、b 個另一種，x 個打叉
    ten(a, b = 0, x = 0) {
      const all = a + b, boards = Math.max(1, Math.ceil(all / 10));
      let s = "";
      for (let k = 0; k < boards; k++) for (let i = 0; i < 10; i++) {
        const px = 10 + k * 190 + (i % 5) * 34, py = 8 + Math.floor(i / 5) * 34, j = k * 10 + i;
        s += R(px, py, 34, 34) + (j < all ? O(px + 17, py + 17, 12, j < a ? C : B) : "");
        if (j >= all - x && j < all) s += Pa(`M${px + 7} ${py + 7}l20 20M${px + 27} ${py + 7}l-20 20`, "none", 'stroke="#b3361a" stroke-width="3"');
      }
      return svg(boards * 190, 86, s);
    },
    // 一捆一捆和零散的
    sticks(a, b) {
      let s = "", x = 8;
      for (let i = 0; i < a; i++, x += 34) s += R(x, 8, 24, 66, Y, 'rx="3"') + Lx(x + 6, 8, x + 6, 74, 'stroke-width="1"') + Lx(x + 12, 8, x + 12, 74, 'stroke-width="1"') + Lx(x + 18, 8, x + 18, 74, 'stroke-width="1"') + R(x - 2, 34, 28, 9, C);
      x += 8;
      for (let i = 0; i < b; i++, x += 13) s += R(x, 8, 7, 66, Y, 'rx="2"');
      return svg(Math.max(120, x + 6), 82, s);
    },
    // 數線：從 a 到 b，每格 by；hops：[[從, 到, 字]…]；mark：圈起來的數
    line(a, b, by = 1, hops = [], mark = []) {
      const cnt = Math.round((b - a) / by), w = 460, u = (w - 50) / cnt, X = (v) => 25 + ((v - a) / by) * u, every = u < 26 ? (cnt > 24 ? 5 : 2) : 1;
      let s = Lx(12, 62, w - 12, 62, 'stroke-width="2.5"');
      for (let i = 0; i <= cnt; i++) { const v = +(a + i * by).toFixed(6), on = mark.includes(v); s += Lx(X(v), 55, X(v), 69) + (i % every === 0 || on ? (on ? O(X(v), 86, 14, Y) : "") + T(X(v), 87, fx(v), 16) : ""); }
      for (const [p, q, t] of hops) { const m = (X(p) + X(q)) / 2, h = Math.min(34, 14 + Math.abs(X(q) - X(p)) * 0.22), d = q > p ? 1 : -1; s += Pa(`M${X(p)} 54Q${m} ${54 - h * 1.7} ${X(q)} 54`, "none", 'stroke="#b3361a" stroke-width="2.5"') + Pa(`M${X(q) - 7 * d} 46L${X(q)} 54L${X(q) - 9 * d} 55`, "none", 'stroke="#b3361a" stroke-width="2.5"') + (t ? T(m, 48 - h, t, 15) : ""); }
      return svg(w, 104, s);
    },
    // 長條（線段圖）：[[名稱, [[長度, 字, 顏色]…]]…]
    bars(list) {
      const max = Math.max(...list.map((x) => x[1].reduce((q, y) => q + y[0], 0))), k = 380 / max;
      return svg(470, list.length * 46 + 8, list.map(([name, segs], i) => { let x = 78; const y = 6 + i * 46; return T(38, y + 18, name, 16) + segs.map(([v, t, f]) => { const w = Math.max(18, v * k), out = R(x, y, w, 36, f || G) + T(x + w / 2, y + 19, t, Math.min(17, (w - 4) / Math.max(1, String(t).length * 0.62))); x += w; return out; }).join(""); }).join(""));
    },
    // 分數條：分成 b 份，塗 a 份；可以好幾條
    fbar(list) {
      return svg(360, list.length * 40 + 6, list.map(([a, b, f = G], i) => { const w = 330 / b; let s = ""; for (let j = 0; j < b; j++) s += R(14 + j * w, 4 + i * 40, w, 30, j < a ? f : W); return s; }).join(""));
    },
    // 圓：分成 b 份，塗 a 份
    pie(list) {
      return svg(list.length * 116, 112, list.map(([a, b, f = Y], i) => {
        const cx = 58 + i * 116, cy = 56, r = 48, p = (t) => [cx + r * Math.sin(t * 2 * Math.PI), cy - r * Math.cos(t * 2 * Math.PI)].map((v) => v.toFixed(1)).join(" ");
        let s = O(cx, cy, r, a >= b ? f : W);
        if (b > 1) for (let j = 0; j < b; j++) s += Pa(`M${cx} ${cy}L${p(j / b)}A${r} ${r} 0 ${1 / b > 0.5 ? 1 : 0} 1 ${p((j + 1) / b)}Z`, j < a ? f : W);
        return s;
      }).join(""));
    },
    // 一排一排的東西：rows 排，每排 cols 個
    grid(rows, cols, f = G) {
      const u = Math.min(30, 420 / cols, 170 / rows);
      let s = "";
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) s += O(14 + u * (j + 0.5), 6 + u * (i + 0.5), u * 0.36, f);
      return svg(28 + u * cols, 12 + u * rows, s);
    },
    // 格子長方形：寬 a、高 b
    cells(a, b, f = G, note = true) {
      const u = Math.min(34, 380 / a, 180 / b);
      let s = "";
      for (let i = 0; i < b; i++) for (let j = 0; j < a; j++) s += R(34 + j * u, 6 + i * u, u, u, f);
      return svg(44 + a * u, (note ? 32 : 12) + b * u, s + (note ? T(34 + (a * u) / 2, 20 + b * u, a, 16) + T(18, 8 + (b * u) / 2, b, 16) : ""));
    },
    // 位值表：[[位, 個數]…]
    place(list) {
      const w = Math.min(92, 440 / list.length);
      return svg(list.length * w + 8, 92, list.map(([name, v], i) => R(4 + i * w, 4, w, 30, i % 2 ? "#e3f0e7" : "#f3ead2") + T(4 + (i + 0.5) * w, 20, name, 15) + R(4 + i * w, 34, w, 52) + T(4 + (i + 0.5) * w, 61, v, 26)).join(""));
    },
  };
  Steps.pic = pic;

  // 第 i 題的小步驟（這一題沒有寫的話是空的）
  function of(id, i, q) {
    const u = units[id],
      k = u && u.k, // 一題一個；或照題目的種類分（mathlab/ 的三角形、圓）
      f = k && (Array.isArray(k) ? k[typeof q.i === "number" ? q.i : i] : k[q.type]);
    if (!f) return [];
    return (f(q.d || {}, q) || []).filter(Boolean);
  }
  Steps.of = of;

  if (!doc) return;

  // ---------- 畫面 ----------
  const app = () => {
    try {
      return g.parent !== g && g.parent.LS ? g.parent.LS : null; // 放在 App 的框框裡
    } catch (_) {
      return null;
    }
  };
  const BASE = doc.currentScript ? doc.currentScript.src.replace(/[^/]*$/, "") : "js/";
  const calm = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const el = (html) => { const t = doc.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const ICON = {
    say: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    yes: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 12.800l5 5L19.500 6.500" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>',
  };
  // 念的時候：分數念成「幾分之幾」，圖不念
  const plain = (html) => {
    const t = doc.createElement("div");
    t.innerHTML = String(html);
    t.querySelectorAll("svg").forEach((x) => x.remove());
    t.querySelectorAll(".st-f,.mp-f,.fraction").forEach((x) => x.replaceWith(`${x.children[1].textContent}分之${x.children[0].textContent}`));
    return t.textContent.replace(/\s+/g, " ").trim();
  };

  // 這一頁是哪個單元：App 自己做的單元寫在網址，別的看檔名（quiz.html 是圓形圖的角度）
  function unitId() {
    const u = new URLSearchParams(g.location.search).get("u");
    if (u) return u;
    const f = decodeURIComponent(g.location.pathname.split("/").pop() || "");
    return f === "quiz.html" ? "circle" : f.replace(/-quiz\.html$/, "");
  }
  const now = () => (g.MP && g.MP.now ? g.MP.now() : g.QUIZ ? g.QUIZ() : []);
  // 墊腳石：走到哪一顆。說說站在現在這一顆，最後一顆插著旗子
  function stones(count) {
    const all = count + 1;
    return `<div class="st-path" aria-hidden="true" style="--n:${all}"><span class="st-water"></span>${Array.from({ length: all }, (_, i) => `<i class="st-stone${i === count ? " is-goal" : ""} v${(i % 3) + 1}">${i === count ? '<svg viewBox="0 0 30 44"><path d="M7 42V4" fill="none" stroke="#10302c" stroke-width="2.600" stroke-linecap="round"/><path class="st-flag" d="M8 5q9-4 18 1-4 5-1 11-8-4-17 0z" fill="#d2522e" stroke="#10302c" stroke-width="2.200" stroke-linejoin="round"/></svg>' : `<b>${i + 1}</b>`}</i>`).join("")}<span class="st-me"><svg viewBox="0 0 64 60"><path d="M12 8Q32 2 52 8Q61 12 60 26Q59 40 48 43Q36 45 26 44L15 54L17 43Q5 40 4 26Q3 12 12 8Z" fill="#fffdf8" stroke="#10302c" stroke-width="3" stroke-linejoin="round"/><circle cx="24" cy="22" r="3.200" fill="#10302c"/><circle cx="41" cy="22" r="3.200" fill="#10302c"/><path d="M28 30q4.500 4.500 9 0" fill="none" stroke="#10302c" stroke-width="2.600" stroke-linecap="round"/><ellipse cx="17" cy="30" rx="4.200" ry="2.600" fill="#f2b5a0"/><ellipse cx="48" cy="30" rx="4.200" ry="2.600" fill="#f2b5a0"/></svg></span></div>`;
  }

  class Panel {
    constructor(card, i) {
      this.card = card;
      this.i = i;
      this.id = unitId();
      this.at = -1; // 還沒開始
      this.over = false; // 走完了
      this.used = 0;
      this.miss = 0; // 走完以後又答錯幾次
      this.q = now()[i];
      this.list = this.q ? of(this.id, i, this.q) : [];
      card.querySelectorAll(".st, .st-ask").forEach((x) => x.remove()); // 「重做」「換一題」會複製整張卡片：上一次的小步驟不要留著
      card.classList.remove("st-hush", "st-turn");
      delete card.dataset.steps;
      delete card.dataset.stepsDone;
      card.classList.add("has-steps");
      const row = card.querySelector(".grade4-quiz-actions"),
        check = card.querySelector(".check-answer");
      this.btn = el('<button type="button" class="st-ask"></button>');
      this.btn.onclick = () => this.toggle();
      if (row) row.append(this.btn);
      else if (check) {
        const box = el('<div class="st-row"></div>');
        check.replaceWith(box);
        box.append(this.btn, check);
      } else card.append(this.btn);
      this.label();
      if (!this.list.length) this.btn.hidden = true;
      this.solution = card.querySelector("details.solution");
      this.hush();
    }
    label() {
      this.btn.textContent = this.over ? "再看一次這幾步" : this.at >= 0 ? (this.box && !this.box.hidden ? "先收起來" : "接著想") : "卡住了？先想一小步";
      this.btn.setAttribute("aria-expanded", String(Boolean(this.box && !this.box.hidden)));
    }
    // 解題說明：答對了、小步驟走完了、或走完以後才看得到
    hush() {
      if (!this.list.length) return;
      const s = this.solution;
      this.card.classList.toggle("st-hush", !(this.over || this.miss > 1 || this.card.classList.contains("correct")));
      if (s && this.card.classList.contains("st-hush")) s.open = false;
    }
    toggle() {
      if (this.box) {
        this.box.hidden = !this.box.hidden;
        this.label();
        if (!this.box.hidden) this.focus();
        return;
      }
      this.open(true);
    }
    open(focus) {
      if (!this.list.length) return;
      if (this.box) {
        this.box.hidden = false;
        this.label();
        return;
      }
      this.at = 0;
      this.box = el(`<section class="st" aria-label="先想一小步">${stones(this.list.length)}<ol class="st-done"></ol><div class="st-now" aria-live="polite"></div>${this.words()}</section>`);
      const where = this.card.querySelector(".feedback") || this.card.querySelector("form") || this.card.lastElementChild;
      const out = this.solution && this.solution.parentElement === this.card ? this.solution : null;
      if (out) out.before(this.box);
      else where.after(this.box);
      this.bindWords();
      this.ask(focus);
      this.label();
      this.mark();
    }
    focus() {
      const h = this.box.querySelector(".st-q");
      if (h) h.focus({ preventScroll: true });
      const r = this.box.getBoundingClientRect();
      if (r.bottom > g.innerHeight || r.top < 0) this.box.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
    }
    move() {
      const p = this.box.querySelector(".st-path");
      p.style.setProperty("--at", String(Math.min(this.at, this.list.length)));
      p.querySelectorAll(".st-stone").forEach((x, k) => { x.classList.toggle("is-past", k < this.at); x.classList.toggle("is-here", k === this.at); });
      const me = p.querySelector(".st-me");
      if (this.at > 0 && !calm()) {
        me.classList.remove("is-hop");
        void me.offsetWidth;
        me.classList.add("is-hop");
      }
    }
    ask(focus) {
      const s = this.list[this.at],
        box = this.box.querySelector(".st-now");
      this.move();
      const opts = [s.good, ...s.bad].map((x, k) => ({ x, ok: k === 0 }));
      const list = s.num ? opts.sort((a, b) => a.x - b.x) : s.keep ? opts.sort((a, b) => s.keep.indexOf(String(a.x)) - s.keep.indexOf(String(b.x))) : shuf(opts);
      const text = (x) => (s.num ? (s.show ? s.show(x) : com(x)) + (s.u ? `<small>${s.u}</small>` : "") : x);
      const long = Math.max(...list.map((o) => plain(text(o.x)).length));
      box.innerHTML = `<div class="st-one"><div class="st-top"><h3 class="st-q" tabindex="-1">${s.ask}</h3>${app() && app().Read && "speechSynthesis" in g ? `<button type="button" class="st-say" aria-label="念給我聽">${ICON.say}</button>` : ""}</div>${s.v ? `<div class="st-pic">${s.v}</div>` : ""}<div class="st-opts zy-btn${long > 13 ? " is-long" : long > 7 ? " is-mid" : ""}${s.pics ? " is-pics" : ""}" role="group" aria-label="選一個">${list.map((o, k) => `<button type="button" class="st-opt" data-read data-k="${k}">${text(o.x)}</button>`).join("")}</div><div class="st-hint"></div></div>`;
      const say = box.querySelector(".st-say");
      if (say) say.onclick = () => app().Read.talk([plain(s.ask), ...list.map((o) => plain(text(o.x)))].join("，"));
      const hint = box.querySelector(".st-hint");
      let tries = 0;
      box.querySelectorAll(".st-opt").forEach((b, k) => (b.onclick = () => {
        if (b.disabled) return;
        const S = app() && app().Sfx;
        if (list[k].ok) {
          b.classList.add("is-yes");
          box.querySelectorAll(".st-opt").forEach((x) => (x.disabled = true));
          if (S && S.play) S.play("right", this.at + 1);
          return void g.setTimeout(() => this.pass(s, text(s.good)), calm() ? 60 : 420);
        }
        tries++;
        b.classList.add("is-no");
        b.disabled = true;
        if (S && S.play) S.play("wrong");
        hint.innerHTML = `<p>${s.no}</p>${s.nv ? `<div class="st-pic">${s.nv}</div>` : ""}`;
        hint.classList.remove("is-in");
        void hint.offsetWidth;
        hint.classList.add("is-in");
        const left = box.querySelector(".st-opt:not(:disabled)");
        if (left && doc.activeElement === doc.body) left.focus({ preventScroll: true });
      }));
      if (focus) this.focus();
    }
    pass(s, good) {
      const done = this.box.querySelector(".st-done");
      done.append(el(`<li><i>${ICON.yes}</i><p>${s.ok || `${s.ask}<b>${good}</b>`}</p></li>`));
      this.used++;
      this.at++;
      this.mark();
      if (this.at < this.list.length) return this.ask(true);
      this.over = true;
      this.move();
      this.hush();
      this.label();
      const last = this.list[this.list.length - 1],
        op = this.card.querySelector(".mp-op, .st-op"),
        pick = this.card.querySelector("form input[type=radio], .options input[type=radio], .choice-list input");
      const now2 = this.box.querySelector(".st-now");
      now2.innerHTML = `<p class="st-back">${last.back || (op ? "想通了！回到上面，動手做做看。" : pick ? "想通了！回到上面，自己選答案。" : "想通了！回到上面，自己算出答案。")}</p>`;
      this.home();
    }
    // 回到原來的題目：第一格答案準備好，可以直接寫
    home() {
      const form = this.card.querySelector("form") || this.card,
        x = Array.from(form.querySelectorAll("input:not([type=radio]):not([type=range]):not([hidden]), input[type=radio]")).find((e) => e.offsetWidth || e.type === "radio");
      if (x && this.card.classList.contains("incorrect") && x.type === "text") x.select && x.select();
      const top = this.card.querySelector(".question-prompt") || this.card;
      const r = top.getBoundingClientRect();
      if (r.top < 60 || r.top > g.innerHeight - 120) top.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
      if (x) x.focus({ preventScroll: true });
      this.card.classList.remove("st-turn");
      void this.card.offsetWidth;
      this.card.classList.add("st-turn");
    }
    // App 在外面看得到：這一題走了幾步、走完了沒有（記在家長看的「卡住的時候」）
    mark() {
      this.card.dataset.steps = String(this.used);
      if (this.over) this.card.dataset.stepsDone = "1";
    }
    wrong() {
      if (this.over) {
        this.miss++;
        this.hush();
        return "看看下面的解題說明，哪一步不一樣？";
      }
      return this.at >= 0 ? "再想一想，把下面的小步驟走完。" : "再想一想，先走一小步。";
    }
    right() {
      if (this.solution) this.solution.hidden = false;
      if (this.box && !this.over) this.box.hidden = true;
      this.hush();
      this.label();
      this.btn.hidden = !this.over && !this.box;
    }

    // ---------- 「公因數是什麼？」：不懂的詞，點一下看意思、例子，也可以打開那個單元的實驗玩一玩 ----------
    words() {
      const u = units[this.id],
        ids = [...new Set([...this.list.flatMap((s) => s.cards || []), ...((u && u.cards) || [])])].filter((k) => cards[k]).slice(0, 3);
      return ids.length ? `<div class="st-words zy-btn"><p>看不懂的詞</p>${ids.map((k) => `<button type="button" class="st-word" data-w="${k}" aria-expanded="false" data-read>${cards[k].t}</button>`).join("")}<div class="st-card" hidden></div></div>` : "";
    }
    bindWords() {
      const box = this.box.querySelector(".st-card");
      this.box.querySelectorAll(".st-word").forEach((b) => (b.onclick = () => {
        const on = b.getAttribute("aria-expanded") === "true";
        this.box.querySelectorAll(".st-word").forEach((x) => x.setAttribute("aria-expanded", "false"));
        box.hidden = on;
        if (on) return;
        b.setAttribute("aria-expanded", "true");
        const w = cards[b.dataset.w],
          go = w.go && w.go !== this.id ? w.go : "";
        box.innerHTML = `<h4 tabindex="-1">${w.t}</h4><p>${w.p}</p>${w.v ? `<div class="st-pic">${typeof w.v === "function" ? w.v(pic) : w.v}</div>` : ""}${w.ex ? `<ul>${w.ex.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}${go ? `<button type="button" class="st-play">玩一玩「${w.name || w.t}」的實驗</button>` : ""}`;
        const p = box.querySelector(".st-play");
        if (p) p.onclick = () => peek(go, w.name || w.t, p);
        box.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
      }));
    }
  }

  // 打開另一個單元的實驗：蓋在上面，關掉就回到原來的題目，寫到一半的答案都還在
  function peek(id, name, from) {
    const A = app(),
      list = A && A.MathLabData ? A.MathLabData.units : [],
      u = list.find((x) => x.id === id);
    const file = u ? u.explore : Steps.where ? Steps.where(id) : null;
    if (!file) return;
    const box = el(`<div class="st-peek" role="dialog" aria-modal="true" aria-label="${name}的實驗"><div class="st-peek-in"><header><p><b>${name}</b>玩一玩，再回來想題目</p><button type="button">${ICON.x}<span>回到題目</span></button></header><iframe title="${name}的實驗"></iframe></div></div>`);
    const url = new URL("../mathlab/" + file, BASE);
    url.searchParams.set("look", doc.documentElement.classList.contains("l3") ? "3d" : "flat"); // 題目是平面的，實驗也是平面的
    box.querySelector("iframe").src = url.href;
    const shut = () => {
      box.remove();
      doc.documentElement.classList.remove("st-lock");
      from.focus({ preventScroll: true });
    };
    box.querySelector("button").onclick = shut;
    box.onclick = (e) => { if (e.target === box) shut(); };
    box.onkeydown = (e) => { if (e.key === "Escape") shut(); };
    doc.documentElement.classList.add("st-lock");
    doc.body.append(box);
    box.querySelector("button").focus();
  }
  Steps.peek = peek;

  // ---------- 接到題目上 ----------
  const panels = new WeakMap();
  Steps.panel = (card) => panels.get(card);
  function scan() {
    const root = doc.getElementById("questions");
    if (!root) return;
    const list = Array.from(root.children),
      wrong = [];
    list.forEach((card, i) => {
      let p = panels.get(card);
      if (!p) {
        if (!now()[i]) return;
        panels.set(card, (p = new Panel(card, i)));
      }
      const st = card.classList.contains("correct") ? 1 : card.classList.contains("incorrect") ? -1 : 0;
      if (st === p.was) return;
      p.was = st;
      if (st === 1) p.right();
      if (st === -1 && p.list.length) wrong.push(p);
      if (!st) p.hush();
    });
    wrong.forEach((p, k) => {
      const f = p.card.querySelector(".feedback");
      if (f) f.textContent = p.wrong();
      p.hush();
      if (p.over && p.miss && p.solution) {
        p.solution.hidden = false;
        p.solution.open = true;
      } else if (!k) p.open(false); // 一次檢查好幾題：先打開第一個，其他的按「先想一小步」
    });
  }
  function start() {
    const root = doc.getElementById("questions");
    if (!root || !g.MutationObserver) return;
    doc.documentElement.classList.add("st-on");
    new g.MutationObserver(scan).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    scan();
  }
  // 小步驟和觀念卡在 js/steps/ 照年級分開寫，打包的時候接成一個 all.js，載好再接上去。載不到就跟以前一樣，看解題說明
  Steps.load = (name) =>
    new Promise((ok) => {
      const s = doc.createElement("script");
      s.src = `${BASE}steps/${name}.js`;
      s.onload = () => ok(true);
      s.onerror = () => ok(false);
      doc.head.append(s);
    });
  // 這支程式寫在 <head> 裡：換過一頁以後 all.js 已經在快取，會比網頁的內容還早到，要等網頁讀完才知道是哪一個單元
  const parsed = () => new Promise((ok) => (doc.readyState === "loading" ? doc.addEventListener("DOMContentLoaded", () => ok(), { once: true }) : ok()));
  Steps.begin = () => Steps.load("all").then((ok) => parsed().then(() => ok && units[unitId()] && start()));
  const grade = doc.currentScript && doc.currentScript.dataset.grade;
  if (grade) Steps.begin(grade);
})(typeof window !== "undefined" ? window : globalThis);
