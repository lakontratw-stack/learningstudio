(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 動腦遊樂場（2026-12-10）：讀書之餘放鬆的邏輯遊戲，自己成一個單元（分頁「動腦」）。
  // 四類十種：圖形規律（找規律、九宮格）、拼圖與空間（拼拼看、轉一轉、七巧板）、
  // 符號與記憶（密碼對照、記住順序）、數字與推理（小數獨、數字規律、誰是誰）。
  // 題目都由程式照關卡產生（同一個種子一定出同一題），不請 AI 出題，也不照抄任何測驗的原題。
  // 每一題都用另一種方法再算一次，確定只有一個答案（見 tests/brain.test.cjs）。
  // 每種題型 10 關：一局拿到一顆星就打開下一關，三顆星直接多開一關；打開過的關都可以回去玩。
  // s.brain[學生 id] = {
  //   open: { sequence: 3, … },    每種題型打開到第幾關（沒有就是 1）
  //   stars: { "sequence-2": 3 },   每一關最好拿到幾顆星（0～3）
  //   time: { "2026-12-10": 340 },  每天玩了幾秒（最近 60 天）
  //   rest: "2026-12-10",           那天已經提醒過休息（一天玩到 15 分鐘提醒一次）
  // }
  const obj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const range = (n) => Array.from({ length: n }, (_, i) => i);
  const f2 = (n) => Math.round(n * 100) / 100;
  const mod = (a, n) => ((a % n) + n) % n;

  // ---------- 亂數：同一個種子一定得到同一串 ----------
  function rng(seed) {
    const s = String(seed);
    let h = 1779033703 ^ s.length;
    for (let i = 0; i < s.length; i++) {
      h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    let a = (h ^= h >>> 16) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const int = (r, n) => Math.floor(r() * n);
  const pick = (r, a) => a[int(r, a.length)];
  function shuffle(r, a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = int(r, i + 1);
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }
  function combos(list, k) {
    if (k === 0) return [[]];
    if (list.length < k) return [];
    const [h, ...t] = list;
    return combos(t, k - 1)
      .map((c) => [h, ...c])
      .concat(combos(t, k));
  }
  function perms(n) {
    if (n === 1) return [[0]];
    const out = [];
    for (const p of perms(n - 1)) for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]);
    return out;
  }

  // ---------- 題型 ----------
  const CATS = [
    { id: "pattern", name: "圖形規律", line: "找出圖形怎麼變" },
    { id: "space", name: "拼圖與空間", line: "在腦中轉一轉、拼一拼" },
    { id: "memory", name: "符號與記憶", line: "看清楚、記起來" },
    { id: "reason", name: "數字與推理", line: "一步一步想出答案" },
  ];
  // n：一局幾題；kind：choice（選一個）、pieces（選幾塊）、board（一大題）
  const TYPES = [
    { id: "sequence", cat: "pattern", name: "找規律", line: "一排圖形照規律排，下一個是哪一個？", n: 5, ask: "這些圖形照規律排。下一個是哪一個？" },
    { id: "matrix", cat: "pattern", name: "九宮格", line: "每一列、每一行都有規律，缺的是哪一個？", n: 5, ask: "每一列、每一行都有規律。問號那一格應該放哪一個？" },
    { id: "pieces", cat: "space", name: "拼拼看", line: "選出剛好拼成圖形的幾塊", n: 4, ask: "哪幾塊放在一起，剛好拼成上面的圖形？" },
    { id: "rotate", cat: "space", name: "轉一轉", line: "哪一個是原來的圖形轉過去的？", n: 5, ask: "哪一個是上面的圖形轉過去的樣子？翻面的不算喔。" },
    { id: "tangram", cat: "space", name: "七巧板", line: "拖拖看、轉一轉，拼出剪影", n: 1, ask: "把下面的板子拖進剪影裡。點一下板子可以轉 90 度。" },
    { id: "code", cat: "memory", name: "密碼對照", line: "照對照表，把圖形換成密碼", n: 1, ask: "看上面的對照表，在每個圖形下面填上它的密碼。" },
    { id: "recall", cat: "memory", name: "記住順序", line: "方塊會亮，照順序點回來", n: 5, ask: "看好方塊亮起來的順序，再照同樣的順序點一遍。" },
    { id: "sudoku", cat: "reason", name: "小數獨", line: "每一列、每一行、每一格都不重複", n: 1, ask: "每一列、每一行、每一個粗框裡，每種都只出現一次。點空格，再點下面要放的。" },
    { id: "numbers", cat: "reason", name: "數字規律", line: "數字照規律變，下一個是多少？", n: 5, ask: "這些數字照規律排。問號是多少？" },
    { id: "logic", cat: "reason", name: "誰是誰", line: "看線索，推出每個人的答案", n: 1, ask: "看線索，推出每個人的答案。" },
  ];
  const TYPE = Object.fromEntries(TYPES.map((t) => [t.id, t]));
  const IDS = TYPES.map((t) => t.id);
  // 每種遊戲幾關（2026-12-11 第二版）：每一關都要和前一關看得出不一樣，而且同一關有夠多長得不一樣的題目；
  // 變不出花樣的就不硬湊關數，所以每種不一樣多（見 docs/brain-2026-12-10.md 的「關卡」）。
  const LEVELS = { sequence: 25, matrix: 25, pieces: 15, rotate: 12, tangram: 13, code: 16, recall: 18, sudoku: 17, numbers: 14, logic: 15 };
  for (const t of TYPES) t.levels = LEVELS[t.id];
  const levelsOf = (type) => (own(TYPE, type) ? TYPE[type].levels : 0);
  const MAX_LEVEL = Math.max(...TYPES.map((t) => t.levels));
  const MAX_DAYS = 60;
  const REST_SEC = 15 * 60;

  // ---------- 圖形 ----------
  const COLOR = { blue: "#2f6fb3", orange: "#df7a22", purple: "#7b4fb3", green: "#2e8b62" };
  const COLORS = Object.keys(COLOR);
  const COLOR_NAME = { blue: "藍色", orange: "橘色", purple: "紫色", green: "綠色" };
  const SHAPES = ["circle", "square", "triangle", "diamond", "star", "hexagon"];
  const SHAPE_NAME = { circle: "圓形", square: "正方形", triangle: "三角形", diamond: "菱形", star: "星星", hexagon: "六邊形", cross: "十字", heart: "愛心", arrow: "箭頭" };
  const FILLS = ["solid", "outline", "dot"];
  const FILL_NAME = { solid: "塗滿", outline: "空心", dot: "中間一個點" };
  const ATTR_NAME = { shape: "形狀", color: "顏色", fill: "塗法", count: "數量", rot: "方向", pos: "小黑點的位置" };
  const CORNER = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const CORNER_NAME = ["左上", "右上", "右下", "左下"];
  function poly(pts) {
    return pts.map(([x, y], i) => `${i ? "L" : "M"}${f2(x)} ${f2(y)}`).join("") + "Z";
  }
  function unitPts(shape) {
    if (shape === "square")
      return [
        [-0.8, -0.8],
        [0.8, -0.8],
        [0.8, 0.8],
        [-0.8, 0.8],
      ];
    if (shape === "triangle")
      return [
        [0, -0.95],
        [0.95, 0.75],
        [-0.95, 0.75],
      ];
    if (shape === "diamond")
      return [
        [0, -1],
        [0.82, 0],
        [0, 1],
        [-0.82, 0],
      ];
    if (shape === "star") return range(10).map((i) => [Math.cos(-Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? 0.42 : 1), Math.sin(-Math.PI / 2 + (i * Math.PI) / 5) * (i % 2 ? 0.42 : 1)]);
    if (shape === "hexagon") return range(6).map((i) => [Math.cos((i * Math.PI) / 3) * 0.95, Math.sin((i * Math.PI) / 3) * 0.95]);
    if (shape === "cross")
      return [
        [-0.3, -0.9],
        [0.3, -0.9],
        [0.3, -0.3],
        [0.9, -0.3],
        [0.9, 0.3],
        [0.3, 0.3],
        [0.3, 0.9],
        [-0.3, 0.9],
        [-0.3, 0.3],
        [-0.9, 0.3],
        [-0.9, -0.3],
        [-0.3, -0.3],
      ];
    if (shape === "heart")
      return range(24).map((i) => {
        const t = (i / 24) * 2 * Math.PI;
        return [0.056 * 16 * Math.pow(Math.sin(t), 3), -0.056 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 0.05];
      });
    if (shape === "arrow")
      return [
        [-0.85, -0.28],
        [0.15, -0.28],
        [0.15, -0.68],
        [0.92, 0],
        [0.15, 0.68],
        [0.15, 0.28],
        [-0.85, 0.28],
      ];
    return null;
  }
  function shapeEl(shape, cx, cy, r, deg, color, fill) {
    const col = COLOR[color] || color;
    const sw = Math.max(2.2, r * 0.16);
    const paint = fill === "solid" ? `fill="${col}" stroke="${col}" stroke-width="${f2(sw * 0.5)}"` : `fill="#fffdf8" stroke="${col}" stroke-width="${f2(sw)}"`;
    let body;
    if (shape === "circle") body = `<circle cx="${f2(cx)}" cy="${f2(cy)}" r="${f2(r * 0.9)}" ${paint}/>`;
    else {
      const a = (deg * Math.PI) / 180,
        c = Math.cos(a),
        s = Math.sin(a);
      const pts = unitPts(shape).map(([x, y]) => [cx + (x * c - y * s) * r, cy + (x * s + y * c) * r]);
      body = `<path d="${poly(pts)}" ${paint} stroke-linejoin="round"/>`;
    }
    const dot = fill === "dot" ? `<circle cx="${f2(cx)}" cy="${f2(cy + (shape === "triangle" ? r * 0.18 : 0))}" r="${f2(r * 0.24)}" fill="${col}"/>` : "";
    return body + dot;
  }
  const BASE = { shape: "circle", color: "blue", fill: "solid", rot: 0, count: 1, pos: -1 };
  const ITEM_KEYS = ["shape", "color", "fill", "rot", "count", "pos"];
  const sameItem = (a, b) => ITEM_KEYS.every((k) => a[k] === b[k]);
  const itemKey = (it) => ITEM_KEYS.map((k) => it[k]).join("|");
  function itemG(it, cx, cy, s) {
    const n = it.count || 1;
    const P =
      n === 1
        ? [[0, 0]]
        : n === 2
          ? [
              [-0.42, 0],
              [0.42, 0],
            ]
          : n === 3
            ? [
                [0, -0.4],
                [-0.42, 0.36],
                [0.42, 0.36],
              ]
            : [
                [-0.4, -0.4],
                [0.4, -0.4],
                [-0.4, 0.4],
                [0.4, 0.4],
              ];
    const base = n === 1 ? 0.82 : n === 2 ? 0.37 : 0.34;
    const k = it.pos >= 0 ? 0.78 : 1;
    let out = "";
    for (const [px, py] of P) out += shapeEl(it.shape, cx + px * s * k, cy + py * s * k, base * s * k, (it.rot || 0) * 45, it.color, it.fill);
    if (it.pos >= 0) {
      const [ux, uy] = CORNER[it.pos];
      out += `<circle cx="${f2(cx + ux * s * 0.8)}" cy="${f2(cy + uy * s * 0.8)}" r="${f2(s * 0.14)}" fill="#10302c"/>`;
    }
    return out;
  }
  function describe(it) {
    const n = it.count > 1 ? ` ${it.count} 個` : "";
    const rot = it.shape === "arrow" ? `，朝${["右", "右下", "下", "左下", "左", "左上", "上", "右上"][mod(it.rot, 8)]}` : "";
    const pos = it.pos >= 0 ? `，小黑點在${CORNER_NAME[it.pos]}` : "";
    return `${COLOR_NAME[it.color] || ""}${FILL_NAME[it.fill] || ""}的${SHAPE_NAME[it.shape] || ""}${n}${rot}${pos}`;
  }
  const itemSVG = (it) => `<svg class="br-it" viewBox="0 0 100 100" role="img" aria-label="${esc(describe(it))}">${itemG(it, 50, 50, 44)}</svg>`;

  // ---------- 關卡 ----------
  // 第幾關在這種遊戲裡走了多遠：第 1 關 0，最後一關 1（找規律、九宮格用它算難度預算）
  const share = (type, level) => (levelsOf(type) > 1 ? (level - 1) / (levelsOf(type) - 1) : 0);
  // 每一關的設定是一張表（LADDER），第 j 關用第 j 個；[a, b] 是這一關的範圍（例如 5～6 格）
  const span = (r, x) => (Array.isArray(x) ? x[0] + int(r, x[1] - x[0] + 1) : x);
  // 照「難度預算」挑規律：每條規律有成本，同一個地方只放一條，加起來盡量接近預算
  function pickRules(r, catalog, budget, maxRules, conflict) {
    let best = null;
    for (let t = 0; t < 80; t++) {
      const chosen = [],
        used = new Set();
      let total = 0;
      for (const ru of shuffle(r, catalog)) {
        if (chosen.length >= maxRules || used.has(ru.attr) || total + ru.cost > budget + 1e-9) continue;
        if (conflict && conflict(ru, chosen)) continue;
        chosen.push(ru);
        used.add(ru.attr);
        total += ru.cost;
      }
      if (chosen.length && (!best || total > best.total)) best = { chosen, total };
      if (best && best.total >= budget - 0.75) break;
    }
    return best.chosen;
  }

  // ---------- 1. 找規律 ----------
  // 規律和它的難度成本（越後面的關，預算越多，可以好幾條規律一起）
  const SEQ_RULES = [
    { id: "shapeAB", attr: "shape", cost: 1 },
    { id: "colorAB", attr: "color", cost: 1 },
    { id: "fillAB", attr: "fill", cost: 1.2 },
    { id: "shapeAAB", attr: "shape", cost: 1.5 },
    { id: "colorAAB", attr: "color", cost: 1.5 },
    { id: "count123", attr: "count", cost: 1.5 },
    { id: "shapeABC", attr: "shape", cost: 2 },
    { id: "colorABC", attr: "color", cost: 2 },
    { id: "turn90", attr: "rot", cost: 2 },
    { id: "fillABC", attr: "fill", cost: 2.2 },
    { id: "orbit", attr: "pos", cost: 2.5 },
    { id: "count1234", attr: "count", cost: 2.5 },
    { id: "turn45", attr: "rot", cost: 3 },
    { id: "orbitBack", attr: "pos", cost: 3 },
    { id: "shapeABCD", attr: "shape", cost: 3 },
    { id: "countBounce", attr: "count", cost: 3.5 },
    { id: "turn135", attr: "rot", cost: 4 },
  ];
  const nm = (attr, v) => (attr === "shape" ? SHAPE_NAME[v] : attr === "color" ? COLOR_NAME[v] : attr === "fill" ? FILL_NAME[v] : String(v));
  function seqRule(id, r) {
    const ph = int(r, 12); // 從週期的哪裡開始
    const cyc = (attr, pool, vals, text) => ({
      attr,
      alts: pool,
      period: vals.length,
      at: (i) => vals[(i + ph) % vals.length],
      text: text || `${ATTR_NAME[attr]}照「${vals.map((v) => nm(attr, v)).join("、")}」一直重複`,
    });
    if (id === "shapeAB") return cyc("shape", SHAPES, shuffle(r, SHAPES).slice(0, 2));
    if (id === "shapeABC") return cyc("shape", SHAPES, shuffle(r, SHAPES).slice(0, 3));
    if (id === "shapeABCD") return cyc("shape", SHAPES, shuffle(r, SHAPES).slice(0, 4));
    if (id === "shapeAAB" || id === "colorAAB") {
      const attr = id === "shapeAAB" ? "shape" : "color",
        pool = attr === "shape" ? SHAPES : COLORS;
      const [a, b] = shuffle(r, pool);
      return cyc(attr, pool, r() < 0.5 ? [a, a, b] : [a, b, b]);
    }
    if (id === "colorAB") return cyc("color", COLORS, shuffle(r, COLORS).slice(0, 2));
    if (id === "colorABC") return cyc("color", COLORS, shuffle(r, COLORS).slice(0, 3));
    if (id === "fillAB") return cyc("fill", FILLS, shuffle(r, FILLS).slice(0, 2));
    if (id === "fillABC") return cyc("fill", FILLS, shuffle(r, FILLS));
    if (id === "count123") return cyc("count", [1, 2, 3, 4], [1, 2, 3]);
    if (id === "count1234") return cyc("count", [1, 2, 3, 4], [1, 2, 3, 4]);
    if (id === "countBounce") return cyc("count", [1, 2, 3, 4], [1, 2, 3, 2], "數量照「1、2、3、2」來回");
    if (id.startsWith("turn")) {
      const step = { turn90: 2, turn45: 1, turn135: 3 }[id];
      const dir = r() < 0.5 ? 1 : -1;
      const r0 = step === 2 ? int(r, 4) * 2 : int(r, 8);
      return { attr: "rot", alts: range(8), period: 0, at: (i) => mod(r0 + dir * step * i, 8), text: `箭頭每次${dir > 0 ? "順時針" : "逆時針"}轉 ${step * 45} 度`, arrow: true };
    }
    // orbit：小黑點每次順時針（orbitBack 逆時針）移到下一個角
    const p0 = int(r, 4),
      back = id === "orbitBack";
    return { attr: "pos", alts: [0, 1, 2, 3], period: 0, at: (i) => mod(p0 + (back ? -i : i), 4), text: `小黑點每次${back ? "逆時針" : "順時針"}移到下一個角` };
  }
  function genSequence(level, r) {
    // 第 1 關預算 1.5（AB、AAB、塗法、數量 123 其中一條），最後一關 10（四、五條一起）
    const t = share("sequence", level);
    const budget = 1.5 + 8.5 * Math.pow(t, 1.15);
    const maxRules = Math.min(5, 1 + Math.floor(t * 4.5));
    // 箭頭會轉的時候，形狀一定是箭頭（不能再換形狀）
    const clash = (ru, chosen) => (ru.attr === "rot" && chosen.some((x) => x.attr === "shape")) || (ru.attr === "shape" && chosen.some((x) => x.attr === "rot"));
    const picked = pickRules(r, SEQ_RULES, budget, maxRules, clash);
    const rules = picked.map((x) => seqRule(x.id, r));
    const base = { ...BASE, shape: pick(r, SHAPES), color: pick(r, COLORS) };
    if (rules.some((x) => x.arrow)) base.shape = "arrow";
    // 每一條週期規律至少看得到兩輪（週期 4 的要看 8 個）
    const len = Math.min(9, Math.max(6, ...rules.map((x) => 2 * x.period)));
    const at = (i) => {
      const it = { ...base };
      for (const ru of rules) it[ru.attr] = ru.at(i);
      return it;
    };
    const shown = range(len).map(at);
    const answer = at(len);
    // 選項：照規律變的地方（X）和另一個地方（Y，另一條規律；只有一條規律時是一直不變的顏色、塗法或形狀）
    const ruled = rules.map((ru) => ru.attr);
    const free = ["color", "fill", "shape"].filter((a) => !ruled.includes(a) && !(a === "shape" && base.shape === "arrow"));
    const [X, Y] = ruled.length > 1 ? shuffle(r, ruled).slice(0, 2) : [ruled[0], pick(r, free)];
    const FREE_POOL = { color: COLORS, fill: FILLS, shape: SHAPES };
    const alts = (a, k) => {
      const ru = rules.find((x) => x.attr === a);
      const seen = shuffle(
        r,
        [...new Set(shown.map((x) => x[a]))].filter((v) => v !== answer[a]),
      );
      const rest = shuffle(
        r,
        (ru ? ru.alts : FREE_POOL[a]).filter((v) => v !== answer[a] && !seen.includes(v)),
      );
      return seen.concat(rest).slice(0, k);
    };
    // 後半的關六個選項（X 三種值）
    const six = level > Math.floor(levelsOf("sequence") / 2);
    const g = gridOptions(r, answer, X, [answer[X], ...alts(X, six ? 2 : 1)], Y, [answer[Y], ...alts(Y, 1)]);
    return { type: "sequence", level, options: g.options, answer: g.answer, shown, rules: rules.map((x) => x.attr), ruleIds: picked.map((x) => x.id).sort(), explain: rules.map((x) => x.text).join("；") + "。" };
  }
  // 選項是「兩個地方（X、Y）各幾種值」的全部組合：每個值出現的次數一樣多，
  // 所以挑「和其他選項最像的」或「最不一樣的」都猜不到答案（見 tests/shortcut.test.cjs）。
  // 錯的選項至少有一個地方不對；能用題目裡出現過的值就先用（看起來最像）。
  function gridOptions(r, answer, X, xs, Y, ys) {
    const all = [];
    for (const x of xs) for (const y of ys) all.push({ ...answer, [X]: x, [Y]: y });
    const options = shuffle(r, all);
    return { options, answer: options.findIndex((o) => o[X] === answer[X] && o[Y] === answer[Y]) };
  }

  // ---------- 2. 九宮格 ----------
  // 每個地方一條規律：同一列一樣（row）、同一行一樣（col）、每列每行三種各一次（latin）、
  // 數量從左到右 1、2、3（prog）、每一列第三格的數量是前兩格加起來（sum）
  const MAT_RULES = [
    { attr: "shape", kind: "row", cost: 1 },
    { attr: "shape", kind: "col", cost: 1 },
    { attr: "shape", kind: "latin", cost: 2 },
    { attr: "color", kind: "row", cost: 1 },
    { attr: "color", kind: "col", cost: 1 },
    { attr: "color", kind: "latin", cost: 2 },
    { attr: "fill", kind: "row", cost: 1.2 },
    { attr: "fill", kind: "col", cost: 1.2 },
    { attr: "fill", kind: "latin", cost: 2.2 },
    { attr: "count", kind: "prog", cost: 1.5 },
    { attr: "count", kind: "latin", cost: 2.2 },
    { attr: "count", kind: "sum", cost: 3.5 },
    { attr: "pos", kind: "row", cost: 1.5 },
    { attr: "pos", kind: "latin", cost: 2.5 },
  ];
  const LAT = [
    [1, 1],
    [1, 2],
    [2, 1],
  ];
  const SUM_PAIRS = [
    [1, 1],
    [1, 2],
    [2, 1],
    [1, 3],
    [3, 1],
    [2, 2],
  ];
  const POOL = { shape: SHAPES, color: COLORS, fill: FILLS, count: [1, 2, 3, 4], pos: [0, 1, 2, 3] };
  // 九宮格某一個地方說得通嗎：全部一樣、同一列一樣、同一行一樣、每列每行三種各一次、第三格是前兩格加起來
  function matrixFits(grid, key) {
    const n = grid.length;
    const v = (r, c) => grid[r][c][key];
    const all = grid.every((row) => row.every((x) => x[key] === v(0, 0)));
    const row = grid.every((rw) => rw.every((x) => x[key] === rw[0][key]));
    const col = range(n).every((c) => grid.every((rw) => rw[c][key] === v(0, c)));
    const distinct = (xs) => new Set(xs).size === xs.length;
    const latin =
      n === 3 &&
      grid.every((rw) => distinct(rw.map((x) => x[key]))) &&
      range(3).every((c) => distinct(grid.map((rw) => rw[c][key]))) &&
      new Set(grid.flat().map((x) => x[key])).size === 3;
    const sum = n === 3 && key === "count" && grid.every((rw) => rw[2].count === rw[0].count + rw[1].count);
    return all || row || col || latin || sum;
  }
  function genMatrix(level, r) {
    // 第 1、2 關 2×2（一條規律），之後 3×3；最後一關預算 11（四條規律）
    const t = share("matrix", level);
    const budget = 1.5 + 9.5 * Math.pow(t, 1.15);
    const n = budget < 2 ? 2 : 3;
    const catalog = MAT_RULES.filter((x) => n === 3 || x.kind === "row" || x.kind === "col");
    const maxRules = Math.min(4, 1 + Math.floor(t * 5));
    // 選項：2×2 時四個；3×3 時六個，最後四分之一的關八個
    const nOpts = n === 2 ? 4 : t >= 0.75 ? 8 : 6;
    const need = nOpts / 2;
    for (let tries = 0; tries < 40; tries++) {
      const rules = pickRules(r, catalog, budget, maxRules);
      const base = { ...BASE, shape: pick(r, SHAPES), color: pick(r, COLORS) };
      const fns = {},
        vals = {},
        texts = [];
      let li = int(r, 3);
      for (const { attr, kind } of rules) {
        if (kind === "prog") {
          fns[attr] = (rr, cc) => cc + 1;
          vals[attr] = [1, 2, 3];
          texts.push("從左到右，數量是 1、2、3");
          continue;
        }
        if (kind === "sum") {
          const pairs = shuffle(r, SUM_PAIRS).slice(0, 3);
          fns[attr] = (rr, cc) => (cc < 2 ? pairs[rr][cc] : pairs[rr][0] + pairs[rr][1]);
          vals[attr] = [...new Set(pairs.flatMap(([a, b]) => [a, b, a + b]))];
          texts.push("每一列第三格的數量，是前兩格加起來");
          continue;
        }
        const v = shuffle(r, POOL[attr]).slice(0, n);
        vals[attr] = v;
        if (kind === "row") {
          fns[attr] = (rr) => v[rr];
          texts.push(`同一列（橫的）${ATTR_NAME[attr]}都一樣`);
        } else if (kind === "col") {
          fns[attr] = (rr, cc) => v[cc];
          texts.push(`同一行（直的）${ATTR_NAME[attr]}都一樣`);
        } else {
          const [a, b] = LAT[li++ % 3];
          fns[attr] = (rr, cc) => v[(a * rr + b * cc) % 3];
          texts.push(`每一列、每一行裡，三種${ATTR_NAME[attr]}都各出現一次`);
        }
      }
      const cell = (rr, cc) => {
        const it = { ...base };
        for (const [a, f] of Object.entries(fns)) it[a] = f(rr, cc);
        return it;
      };
      const grid = range(n).map((rr) => range(n).map((cc) => cell(rr, cc)));
      const answer = grid[n - 1][n - 1];
      // 選項：X 是照規律變的地方，Y 是另一條規律（只有一條規律時，是一直不變的顏色、塗法或形狀）
      const ruled = Object.keys(fns);
      const xs = ruled.filter((a) => POOL[a].length >= need);
      if (!xs.length) continue;
      const X = pick(r, xs);
      const others = ruled.filter((a) => a !== X);
      const free = ["color", "fill", "shape"].filter((a) => !ruled.includes(a));
      const Y = others.length ? pick(r, others) : pick(r, free);
      const alts = (a, k) => {
        const inGrid = shuffle(
          r,
          (vals[a] || []).filter((v) => v !== answer[a]),
        );
        const rest = shuffle(
          r,
          POOL[a].filter((v) => v !== answer[a] && !inGrid.includes(v)),
        );
        return inGrid.concat(rest).slice(0, k);
      };
      const g = gridOptions(r, answer, X, [answer[X], ...alts(X, need - 1)], Y, [answer[Y], ...alts(Y, 1)]);
      // 再檢查一次：剛好一個選項放進問號以後，每個地方都說得通
      const fits = g.options.filter((o) => {
        const done = grid.map((rw) => rw.slice());
        done[n - 1][n - 1] = o;
        return ITEM_KEYS.every((k) => matrixFits(done, k));
      });
      if (fits.length !== 1 || g.options.length !== nOpts) continue;
      return { type: "matrix", level, options: g.options, answer: g.answer, n, grid, rules: rules.map((x) => `${x.attr}:${x.kind}`), explain: texts.join("；") + "。" };
    }
    throw Error("九宮格出題失敗");
  }

  // ---------- 方塊拼成的形狀（拼拼看、轉一轉） ----------
  const ck = (x, y) => x + "," + y;
  function norm(cells) {
    const mx = Math.min(...cells.map((c) => c[0])),
      my = Math.min(...cells.map((c) => c[1]));
    return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  }
  const sig = (cells) => norm(cells).map((c) => c.join(",")).join(";");
  const rot90 = (cells) => cells.map(([x, y]) => [-y, x]);
  function rotN(cells, t) {
    let c = cells;
    for (let i = 0; i < mod(t, 4); i++) c = rot90(c);
    return c;
  }
  const flipX = (cells) => cells.map(([x, y]) => [-x, y]);
  function rotations(cells) {
    const seen = new Map();
    for (let t = 0; t < 4; t++) {
      const c = norm(rotN(cells, t));
      seen.set(c.map((p) => p.join(",")).join(";"), c);
    }
    return [...seen.values()];
  }
  const sameShape = (a, b, rot) => (rot ? rotations(a).some((x) => sig(x) === sig(b)) : sig(a) === sig(b));
  function connected(cells) {
    const set = new Set(cells.map(([x, y]) => ck(x, y)));
    const seen = new Set([ck(...cells[0])]);
    const stack = [cells[0]];
    while (stack.length) {
      const [x, y] = stack.pop();
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const k = ck(x + dx, y + dy);
        if (set.has(k) && !seen.has(k)) {
          seen.add(k);
          stack.push([x + dx, y + dy]);
        }
      }
    }
    return seen.size === cells.length;
  }
  // 從一格開始長：越緊密的位置越容易長出去
  function polyomino(r, size, maxW, maxH) {
    for (let tries = 0; tries < 50; tries++) {
      const cells = [[0, 0]];
      const set = new Set(["0,0"]);
      let ok = true;
      while (cells.length < size) {
        const front = [];
        for (const [x, y] of cells)
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const k = ck(x + dx, y + dy);
            if (set.has(k) || front.some((f) => f.k === k)) continue;
            const next = norm([...cells, [x + dx, y + dy]]);
            const w = Math.max(...next.map((c) => c[0])) + 1,
              h = Math.max(...next.map((c) => c[1])) + 1;
            if (w > maxW || h > maxH) continue;
            const nb = [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ].filter(([ex, ey]) => set.has(ck(x + dx + ex, y + dy + ey))).length;
            front.push({ k, c: [x + dx, y + dy], w: nb * nb });
          }
        if (!front.length) {
          ok = false;
          break;
        }
        const total = front.reduce((s, f) => s + f.w, 0);
        let t = r() * total;
        let f = front[0];
        for (const x of front) {
          t -= x.w;
          if (t <= 0) {
            f = x;
            break;
          }
        }
        cells.push(f.c);
        set.add(f.k);
      }
      if (ok) return norm(cells);
    }
    return null;
  }
  // 把一個形狀切成 k 塊（每塊連在一起、至少 minSize 格）
  function split(r, cells, k, minSize) {
    for (let tries = 0; tries < 60; tries++) {
      const owner = new Map();
      const seeds = shuffle(r, cells).slice(0, k);
      seeds.forEach((c, i) => owner.set(ck(...c), i));
      const sizes = new Array(k).fill(1);
      let stuck = false;
      while (owner.size < cells.length) {
        const order = range(k).sort((a, b) => sizes[a] - sizes[b] || r() - 0.5);
        let grown = false;
        for (const i of order) {
          const opts = [];
          for (const [x, y] of cells) {
            if (owner.has(ck(x, y))) continue;
            if (
              [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ].some(([dx, dy]) => owner.get(ck(x + dx, y + dy)) === i)
            )
              opts.push([x, y]);
          }
          if (opts.length) {
            const c = pick(r, opts);
            owner.set(ck(...c), i);
            sizes[i]++;
            grown = true;
            break;
          }
        }
        if (!grown) {
          stuck = true;
          break;
        }
      }
      if (stuck || sizes.some((s) => s < minSize)) continue;
      return range(k).map((i) => cells.filter((c) => owner.get(ck(...c)) === i));
    }
    return null;
  }
  // 一塊放進目標的所有放法：每個放法是「蓋到哪幾格」的位元遮罩（目標最多 13 格，一般整數就放得下）
  function placements(target, piece, rot) {
    const idx = new Map(target.map((c, i) => [ck(...c), i]));
    const out = new Map();
    for (const o of rot ? rotations(piece) : [norm(piece)])
      for (const [tx, ty] of target) {
        let m = 0;
        const cells = [];
        for (const [x, y] of o) {
          const at = [x - o[0][0] + tx, y - o[0][1] + ty];
          const i = idx.get(ck(...at));
          if (i === undefined) {
            m = -1;
            break;
          }
          m |= 1 << i;
          cells.push(at);
        }
        if (m > 0 && !out.has(m)) out.set(m, cells);
      }
    return [...out.entries()];
  }
  // 這幾塊（每塊的放法）能不能剛好蓋滿：可以就回傳每塊放的位置
  function cover(n, lists) {
    const full = (1 << n) - 1;
    const order = range(lists.length).sort((a, b) => lists[a].length - lists[b].length);
    const pickd = new Array(lists.length);
    const go = (k, used) => {
      if (k === order.length) return used === full;
      const i = order[k];
      for (const [m, cells] of lists[i])
        if (!(m & used)) {
          pickd[i] = cells;
          if (go(k + 1, used | m)) return true;
        }
      return false;
    };
    return go(0, 0) ? pickd.map((cells, i) => ({ i, cells: cells.map((c) => c.slice()) })) : null;
  }
  // 這幾塊能不能剛好拼成目標（rot：可以轉）；可以就回傳每塊放的位置
  function tile(target, pieces, rot) {
    if (pieces.reduce((t, p) => t + p.length, 0) !== target.length) return null;
    return cover(
      target.length,
      pieces.map((p) => placements(target, p, rot)),
    );
  }

  // ---------- 3. 拼拼看 ----------
  // 每一關：目標幾格（範圍）、選幾塊、幾個選項、可不可以在腦中轉。第 1 關就是 5～6 格（4 格的只有 3 種，一直重複）
  const PIECES = [
    { size: [5, 6], k: 2, opts: 3, rot: 0 },
    { size: [6, 7], k: 2, opts: 4, rot: 0 },
    { size: [7, 8], k: 2, opts: 4, rot: 0 },
    { size: [6, 7], k: 2, opts: 4, rot: 1 },
    { size: [7, 8], k: 2, opts: 4, rot: 1 },
    { size: [8, 9], k: 3, opts: 5, rot: 0 },
    { size: [9, 10], k: 3, opts: 5, rot: 0 },
    { size: [8, 9], k: 3, opts: 5, rot: 1 },
    { size: [9, 10], k: 3, opts: 6, rot: 1 },
    { size: [10, 11], k: 3, opts: 6, rot: 1 },
    { size: [11, 12], k: 3, opts: 6, rot: 1 },
    { size: [12, 13], k: 4, opts: 7, rot: 1 },
    { size: [13, 14], k: 4, opts: 7, rot: 1 },
    { size: [14, 15], k: 4, opts: 8, rot: 1 },
    { size: [15, 16], k: 4, opts: 8, rot: 1 },
  ];
  // 目標圖形放在多大的框裡長（越大的越寬）
  const boxFor = (size) => (size <= 6 ? [3, 3] : size <= 8 ? [4, 3] : size <= 10 ? [4, 4] : size <= 13 ? [5, 4] : [6, 5]);
  const piecesCfg = (level, r) => {
    const L = PIECES[level - 1];
    const size = span(r, L.size);
    const [w, h] = boxFor(size);
    return { size, k: L.k, opts: L.opts, rot: Boolean(L.rot), w, h };
  };
  function genPieces(level, r) {
    for (let tries = 0; tries < 300; tries++) {
      const C = piecesCfg(level, r);
      const size = Math.max(C.size, 2 * C.k);
      const target = polyomino(r, size, C.w, C.h);
      if (!target) continue;
      // 塊數多的時候每塊至少 3 格（2 格的只有一種形狀，找不到長得不一樣、一樣大的錯的塊）
      const parts = split(r, target, C.k, size >= 3 * C.k ? 3 : 2);
      if (!parts) continue;
      const sizes = parts.map((p) => p.length);
      const decoys = [];
      for (let guard = 0; decoys.length < C.opts - C.k && guard < 80; guard++) {
        // 錯的塊和對的其中一塊一樣大；一樣大的形狀都用掉了，才換大一格或小一格的
        const sz = Math.max(2, pick(r, sizes) + (guard < 40 ? 0 : pick(r, [-1, 1])));
        const d = polyomino(r, sz, Math.min(4, C.w), Math.min(4, C.h));
        if (!d || [...parts, ...decoys].some((p) => sameShape(p, d, C.rot))) continue;
        decoys.push(d);
      }
      if (decoys.length < C.opts - C.k) continue;
      const shown = [...parts, ...decoys].map((p) => norm(C.rot ? rotN(p, 1 + int(r, 3)) : p));
      const order = shuffle(r, range(shown.length));
      const options = order.map((i) => shown[i]);
      const answer = order
        .map((i, j) => (i < C.k ? j : -1))
        .filter((j) => j >= 0)
        .sort((a, b) => a - b);
      const sized = combos(range(options.length), C.k).filter((c) => c.reduce((t, j) => t + options[j].length, 0) === target.length);
      if (sized.length < 2) continue;
      // 每一塊的放法先算好，再看哪幾組蓋得滿（剛好一組，而且就是答案）
      const ways = options.map((o) => placements(target, o, C.rot));
      const ok = [];
      for (const c of sized) {
        if (c.some((j) => !ways[j].length)) continue;
        if (cover(
          target.length,
          c.map((j) => ways[j]),
        ))
          ok.push(c);
        if (ok.length > 1) break;
      }
      if (ok.length !== 1 || ok[0].join() !== answer.join()) continue;
      const place = cover(
        target.length,
        answer.map((j) => ways[j]),
      ).map((p) => ({ opt: answer[p.i], cells: p.cells }));
      return { type: "pieces", level, target, options, k: C.k, rot: C.rot, answer, place, explain: `把第 ${answer.map((j) => j + 1).join("、")} 塊${C.rot ? "轉一轉再" : ""}放在一起，剛好拼成上面的圖形。` };
    }
    throw Error("拼拼看出題失敗");
  }

  // ---------- 4. 轉一轉 ----------
  // 每一關：圖形幾格、錯的選項裡有幾個是翻面的、有沒有小圓點、會不會轉 180 度、幾個選項。
  // 從 5～6 格開始（4 格會轉、又能分辨翻面的只有兩種形狀，一直重複）
  const ROT = [
    { size: [5, 6], mirrors: 0, mark: 0, half: 0, opts: 4 },
    { size: [5, 6], mirrors: 0, mark: 0, half: 1, opts: 4 },
    { size: [6, 6], mirrors: 1, mark: 0, half: 1, opts: 4 },
    { size: [6, 6], mirrors: 2, mark: 0, half: 1, opts: 4 },
    { size: [6, 7], mirrors: 3, mark: 0, half: 1, opts: 4 },
    { size: [6, 7], mirrors: 2, mark: 1, half: 1, opts: 4 },
    { size: [7, 7], mirrors: 3, mark: 1, half: 1, opts: 4 },
    { size: [7, 8], mirrors: 3, mark: 0, half: 1, opts: 4 },
    { size: [8, 8], mirrors: 3, mark: 1, half: 1, opts: 4 },
    { size: [8, 9], mirrors: 3, mark: 1, half: 1, opts: 6 },
    { size: [9, 10], mirrors: 3, mark: 1, half: 1, opts: 6 },
    { size: [10, 10], mirrors: 3, mark: 1, half: 1, opts: 6 },
  ];
  // 圖形：{ cells, mark }（mark 是哪一格有小圓點，-1 是沒有）；轉、翻都照格子的順序，所以 mark 一起跟著走
  const figRot = (f, t) => ({ cells: rotN(f.cells, t), mark: f.mark });
  const figFlip = (f) => ({ cells: flipX(f.cells), mark: f.mark });
  function figSig(f) {
    const mx = Math.min(...f.cells.map((c) => c[0])),
      my = Math.min(...f.cells.map((c) => c[1]));
    const cells = f.cells.map(([x, y]) => [x - mx, y - my]);
    const m = f.mark >= 0 ? cells[f.mark].join(",") : "-";
    return (
      cells
        .slice()
        .sort((a, b) => a[1] - b[1] || a[0] - b[0])
        .map((c) => c.join(","))
        .join(";") +
      "|" +
      m
    );
  }
  const figClass = (f) => new Set(range(4).map((t) => figSig(figRot(f, t))));
  function figNorm(f) {
    const mx = Math.min(...f.cells.map((c) => c[0])),
      my = Math.min(...f.cells.map((c) => c[1]));
    return { cells: f.cells.map(([x, y]) => [x - mx, y - my]), mark: f.mark };
  }
  // 換一格的位置，形狀就不一樣了（還是連在一起）
  function moveOne(r, f) {
    for (let tries = 0; tries < 40; tries++) {
      const i = int(r, f.cells.length);
      if (i === f.mark) continue;
      const rest = f.cells.filter((_, j) => j !== i);
      if (!connected(rest)) continue;
      const set = new Set(rest.map((c) => ck(...c)));
      const spots = [];
      for (const [x, y] of rest)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          if (!set.has(ck(x + dx, y + dy)) && ck(x + dx, y + dy) !== ck(...f.cells[i])) spots.push([x + dx, y + dy]);
      if (!spots.length) continue;
      const cells = f.cells.slice();
      cells[i] = pick(r, spots);
      return { cells, mark: f.mark };
    }
    return null;
  }
  function genRotate(level, r) {
    const R = ROT[level - 1];
    const C = { size: span(r, R.size), mark: R.mark, turns: R.half ? [1, 2, 3] : [1, 3], opts: R.opts };
    const nMirror = R.mirrors;
    const nDecoys = C.opts - 1;
    for (let tries = 0; tries < 300; tries++) {
      const cells = polyomino(r, C.size, 4, 4);
      if (!cells) continue;
      const f = { cells: shuffle(r, cells), mark: C.mark ? 0 : -1 };
      const cls = figClass(f);
      if (cls.size < 4 || cls.has(figSig(figFlip(f)))) continue; // 要能分辨轉和翻
      const mirCls = figClass(figFlip(f));
      const correct = figRot(f, pick(r, C.turns));
      const seen = new Set([figSig(correct)]);
      const decoys = [];
      for (const t of shuffle(r, range(4))) {
        if (decoys.length >= nMirror) break;
        const d = figRot(figFlip(f), t);
        if (!seen.has(figSig(d))) {
          seen.add(figSig(d));
          decoys.push(d);
        }
      }
      const dims = (g) => {
        const xs = g.cells.map((c) => c[0]),
          ys = g.cells.map((c) => c[1]);
        return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)].sort().join("x");
      };
      for (let guard = 0; decoys.length < nDecoys && guard < 120; guard++) {
        const m = moveOne(r, f);
        if (!m || dims(m) !== dims(f)) continue;
        const mc = figClass(m);
        if ([...mc].some((s) => cls.has(s) || mirCls.has(s))) continue;
        if ([...decoys].some((d) => mc.has(figSig(d)))) continue;
        const d = figRot(m, int(r, 4));
        if (seen.has(figSig(d))) continue;
        seen.add(figSig(d));
        decoys.push(d);
      }
      if (decoys.length < nDecoys) continue;
      const options = shuffle(r, [correct, ...decoys]).map(figNorm);
      const answer = options.findIndex((o) => cls.has(figSig(o)));
      return { type: "rotate", level, target: figNorm(f), options, answer, explain: "答案是把原來的圖形轉一轉；其他的是翻面（像照鏡子），或是有一格不一樣。" };
    }
    throw Error("轉一轉出題失敗");
  }

  // ---------- 5. 七巧板 ----------
  // 板子的頂點都在整數格點上，轉 90 度還是在格點上。每個單位正方形用兩條對角線切成四個小三角形，
  // 每塊板子剛好是幾個小三角形拼成的，所以「有沒有重疊、剪影是什麼樣子」可以用小三角形精確比對。
  const TAN = {
    L: [
      [0, 0],
      [4, 0],
      [2, 2],
    ],
    M: [
      [0, 0],
      [2, 0],
      [0, 2],
    ],
    S: [
      [0, 0],
      [2, 0],
      [1, 1],
    ],
    Q: [
      [1, 0],
      [2, 1],
      [1, 2],
      [0, 1],
    ],
    P: [
      [0, 0],
      [2, 0],
      [3, 1],
      [1, 1],
    ],
  };
  const TAN_NAME = { L: "大三角形", M: "中三角形", S: "小三角形", Q: "正方形", P: "平行四邊形" };
  const TAN_COLOR = { L: "#3a8174", M: "#df7a22", S: "#7b4fb3", Q: "#d2a52c", P: "#2f6fb3" };
  const FULL = ["L", "L", "M", "S", "S", "Q", "P"];
  // 每一關：用哪幾塊、剪影裡有沒有虛線提示、板子一開始的方向打不打亂、剪影多不規則。
  // 兩塊、三塊能拼的剪影本來就只有十幾種，所以合成第 1 關（練習關），不另外湊關
  const TAN_LEVELS = [
    { kinds: [["L", "L"], ["L", "L", "M"]], lines: 1, turn: 0, wild: 1.2 },
    { kinds: ["L", "M", "S", "S"], lines: 1, turn: 0, wild: 0.8 },
    { kinds: ["L", "L", "M", "Q"], lines: 1, turn: 0, wild: 0.6 },
    { kinds: ["L", "M", "S", "Q", "P"], lines: 1, turn: 0, wild: 0.6 },
    { kinds: ["L", "L", "M", "Q"], lines: 0, turn: 1, wild: 0.5 },
    { kinds: ["L", "M", "S", "Q", "P"], lines: 0, turn: 1, wild: 0.6 },
    { kinds: ["L", "L", "M", "S", "S", "Q"], lines: 0, turn: 1, wild: 0.6 },
    { kinds: FULL, lines: 1, turn: 1, wild: 0.4 },
    { kinds: FULL, lines: 0, turn: 1, wild: 0.4 },
    { kinds: FULL, lines: 0, turn: 1, wild: 0.9 },
    { kinds: FULL, lines: 0, turn: 1, wild: 1.4 },
    { kinds: FULL, lines: 0, turn: 1, wild: 2 },
    { kinds: FULL, lines: 0, turn: 1, wild: 2.6 },
  ];
  function tanPts(kind, rot, flip, tx, ty) {
    let p = TAN[kind].map(([x, y]) => [flip ? -x : x, y]);
    for (let i = 0; i < mod(rot, 4); i++) p = p.map(([x, y]) => [-y, x]);
    return p.map(([x, y]) => [x + tx, y + ty]);
  }
  function inPoly(x, y, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i],
        [xj, yj] = pts[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  const QC = [
    [0.5, 1 / 6],
    [5 / 6, 0.5],
    [0.5, 5 / 6],
    [1 / 6, 0.5],
  ];
  function quarters(pts) {
    const xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    const out = [];
    for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y++)
      for (let x = Math.floor(Math.min(...xs)); x < Math.ceil(Math.max(...xs)); x++)
        for (let q = 0; q < 4; q++) if (inPoly(x + QC[q][0], y + QC[q][1], pts)) out.push(`${x},${y},${q}`);
    return out;
  }
  // 小三角形的鄰居：[鄰居, 共用邊的長度]
  function qNeighbors(key) {
    const [x, y, q] = key.split(",").map(Number);
    const outer = [`${x},${y - 1},2`, `${x + 1},${y},3`, `${x},${y + 1},0`, `${x - 1},${y},1`][q];
    const d = Math.SQRT1_2;
    return [[outer, 1], [`${x},${y},${(q + 1) % 4}`, d], [`${x},${y},${(q + 3) % 4}`, d]];
  }
  function perimeter(set) {
    let p = 0;
    for (const k of set) for (const [nb, len] of qNeighbors(k)) if (!set.has(nb)) p += len;
    return p;
  }
  function tanKey(kind, rot, flip) {
    const p = tanPts(kind, rot, flip, 0, 0);
    const mx = Math.min(...p.map((v) => v[0])),
      my = Math.min(...p.map((v) => v[1]));
    return (
      kind +
      ":" +
      p
        .map(([x, y]) => [x - mx, y - my].join(","))
        .sort()
        .join(";")
    );
  }
  function genTangram(level, r) {
    const T = TAN_LEVELS[level - 1];
    const C = { kinds: Array.isArray(T.kinds[0]) ? pick(r, T.kinds) : T.kinds, lines: Boolean(T.lines), turn: Boolean(T.turn), wild: T.wild };
    for (let tries = 0; tries < 80; tries++) {
      const kinds = shuffle(r, C.kinds).sort((a, b) => (a === "L" ? -1 : 0) - (b === "L" ? -1 : 0));
      const placed = [];
      const cover = new Set();
      let fail = false;
      for (const kind of kinds) {
        let best = null;
        const flips = kind === "P" ? [0, 1] : [0];
        for (let rot = 0; rot < 4; rot++)
          for (const flip of flips) {
            const local = tanPts(kind, rot, flip, 0, 0);
            const moves = [];
            if (!placed.length) moves.push([0, 0]);
            else {
              const verts = new Set();
              for (const p of placed) for (const v of p.pts) verts.add(v.join(","));
              for (const vs of verts) {
                const [vx, vy] = vs.split(",").map(Number);
                for (const [lx, ly] of local) moves.push([vx - lx, vy - ly]);
              }
            }
            for (const [tx, ty] of moves) {
              const pts = tanPts(kind, rot, flip, tx, ty);
              const qs = quarters(pts);
              if (qs.some((q) => cover.has(q))) continue;
              let touch = 0;
              if (placed.length) for (const q of qs) for (const [nb, len] of qNeighbors(q)) if (cover.has(nb)) touch += len;
              if (placed.length && touch < 0.99) continue;
              const all = new Set([...cover, ...qs]);
              const xs = [...all].map((k) => Number(k.split(",")[0])),
                ys = [...all].map((k) => Number(k.split(",")[1]));
              const w = Math.max(...xs) - Math.min(...xs) + 1,
                h = Math.max(...ys) - Math.min(...ys) + 1;
              if (w > 8 || h > 8) continue;
              const score = perimeter(all) + Math.max(w, h) * 0.6 + r() * 2.4 * C.wild;
              if (!best || score < best.score) best = { score, kind, rot, flip, tx, ty, pts, qs };
            }
          }
        if (!best) {
          fail = true;
          break;
        }
        placed.push(best);
        best.qs.forEach((q) => cover.add(q));
      }
      if (fail) continue;
      // 放到左上角從 (0,0) 開始
      const mx = Math.min(...placed.flatMap((p) => p.pts.map((v) => v[0]))),
        my = Math.min(...placed.flatMap((p) => p.pts.map((v) => v[1])));
      const slots = placed.map((p) => ({ kind: p.kind, rot: p.rot, flip: p.flip, tx: p.tx - mx, ty: p.ty - my }));
      const w = Math.max(...placed.flatMap((p) => p.pts.map((v) => v[0]))) - mx,
        h = Math.max(...placed.flatMap((p) => p.pts.map((v) => v[1]))) - my;
      // 板子一開始的方向：前幾關和答案一樣，之後隨便轉
      const start = slots.map((s) => {
        if (!C.turn) return { kind: s.kind, rot: s.rot, flip: s.flip };
        const rot = s.kind === "M" ? int(r, 4) : s.kind === "Q" ? 0 : pick(r, [0, 2]);
        return { kind: s.kind, rot, flip: s.kind === "P" ? int(r, 2) : 0 };
      });
      return { type: "tangram", level, slots, w, h, lines: C.lines, start, area: cover.size / 4, explain: "每一塊都放進剪影裡，而且沒有重疊，就拼好了。" };
    }
    throw Error("七巧板出題失敗");
  }

  // ---------- 6. 密碼對照 ----------
  // 每一關：對照表有幾組（k）、要填幾格（n）、密碼是不是長得很像的線條（look，方向不一樣，要看仔細）
  const CODE = [
    { k: 3, n: 6 },
    { k: 3, n: 8 },
    { k: 4, n: 8 },
    { k: 4, n: 10 },
    { k: 5, n: 10 },
    { k: 5, n: 12 },
    { k: 6, n: 12 },
    { k: 6, n: 14 },
    { k: 7, n: 14 },
    { k: 7, n: 16 },
    { k: 5, n: 12, look: 1 },
    { k: 6, n: 14, look: 1 },
    { k: 7, n: 16, look: 1 },
    { k: 8, n: 18, look: 1 },
    { k: 9, n: 20, look: 1 },
    { k: 9, n: 24, look: 1 },
  ];
  const CODE_SHAPES = ["circle", "square", "triangle", "diamond", "star", "hexagon", "cross", "heart", "arrow"];
  const MARKS = ["eq", "vee", "bar", "dash", "x", "ring", "caret", "dot", "slash", "back", "plus", "lt", "gt"];
  const LOOKALIKE = ["bar", "dash", "slash", "back", "plus", "x", "lt", "gt", "vee", "caret"];
  const MARK_NAME = { eq: "等號", vee: "打勾的尖角", bar: "直線", dash: "橫線", x: "叉叉", ring: "小圓圈", caret: "屋頂", dot: "黑點", slash: "往右上的斜線", back: "往左上的斜線", plus: "十字", lt: "往左的尖角", gt: "往右的尖角" };
  function markSVG(id) {
    const st = 'fill="none" stroke="#10302c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
    const d = {
      eq: "M9 15H31M9 25H31",
      vee: "M10 12 20 29 30 12",
      bar: "M20 8V32",
      dash: "M8 20H32",
      x: "M11 11 29 29M29 11 11 29",
      caret: "M10 28 20 11 30 28",
      slash: "M12 30 28 10",
      back: "M12 10 28 30",
      plus: "M20 9V31M9 20H31",
      lt: "M27 10 13 20 27 30",
      gt: "M13 10 27 20 13 30",
    }[id];
    const body = d ? `<path d="${d}" ${st}/>` : id === "ring" ? `<circle cx="20" cy="20" r="8.5" ${st}/>` : `<circle cx="20" cy="20" r="6.5" fill="#10302c"/>`;
    return `<svg class="br-mark" viewBox="0 0 40 40" role="img" aria-label="${MARK_NAME[id]}">${body}</svg>`;
  }
  function genCode(level, r) {
    const { k, n, look } = CODE[level - 1];
    const shapes = shuffle(r, CODE_SHAPES).slice(0, k);
    const marks = shuffle(r, look ? LOOKALIKE : MARKS).slice(0, k);
    const color = pick(r, COLORS);
    // 每一種都至少出現一次，不會連續三個一樣
    const pool = range(k);
    while (pool.length < n) pool.push(int(r, k));
    const triple = (b) => b.some((x, i) => i >= 2 && x === b[i - 1] && x === b[i - 2]);
    let board = shuffle(r, pool);
    for (let tries = 0; tries < 60 && triple(board); tries++) board = shuffle(r, pool);
    for (let i = 2; i < n; i++)
      if (board[i] === board[i - 1] && board[i] === board[i - 2]) {
        const j = board.findIndex((x, m) => m > i && x !== board[i]);
        if (j > 0) [board[i], board[j]] = [board[j], board[i]];
      }
    return { type: "code", level, shapes, marks, color, board, buttons: shuffle(r, range(k)), explain: "每個圖形都有固定的密碼，照上面的對照表填。" };
  }

  // ---------- 7. 記住順序 ----------
  // 每一關：亮幾個（len）、一個亮多久（毫秒）、方塊 3×3 或 4×4、要不要倒著點（1 全部、0.5 一半的題目）
  const RECALL = [
    { len: 3, speed: 850, size: 3 },
    { len: 3, speed: 700, size: 3 },
    { len: 4, speed: 800, size: 3 },
    { len: 4, speed: 650, size: 3 },
    { len: 5, speed: 750, size: 3 },
    { len: 5, speed: 620, size: 3 },
    { len: 6, speed: 700, size: 3 },
    { len: 6, speed: 580, size: 3 },
    { len: 5, speed: 700, size: 4 },
    { len: 6, speed: 650, size: 4 },
    { len: 7, speed: 640, size: 4 },
    { len: 7, speed: 560, size: 4 },
    { len: 4, speed: 750, size: 3, reverse: 1 },
    { len: 5, speed: 700, size: 3, reverse: 1 },
    { len: 6, speed: 650, size: 4, reverse: 0.5 },
    { len: 7, speed: 600, size: 4, reverse: 0.5 },
    { len: 8, speed: 560, size: 4, reverse: 0.5 },
    { len: 9, speed: 500, size: 4, reverse: 0.5 },
  ];
  function genRecall(level, r) {
    const { len, speed, size, reverse: rev = 0 } = RECALL[level - 1];
    const reverse = rev >= 1 || (rev > 0 && r() < rev);
    const seq = [];
    while (seq.length < len) {
      const t = int(r, size * size);
      if (seq.length && seq[seq.length - 1] === t) continue;
      seq.push(t);
    }
    return { type: "recall", level, seq, speed, size, reverse, explain: reverse ? "倒過來：從最後亮的那一個，一個一個點回第一個。" : "照亮起來的順序，一個一個點。" };
  }

  // ---------- 8. 小數獨 ----------
  // 每一關：幾乘幾、是不是圖案、挖幾格。4×4 圖案 → 4×4 數字 → 6×6 → 9×9
  const SUDOKU = [
    { n: 4, pics: 1, holes: 4 },
    { n: 4, pics: 1, holes: 6 },
    { n: 4, pics: 1, holes: 8 },
    { n: 4, holes: 8 },
    { n: 4, holes: 10 },
    { n: 4, holes: 11 },
    { n: 6, holes: 12 },
    { n: 6, holes: 15 },
    { n: 6, holes: 18 },
    { n: 6, holes: 21 },
    { n: 6, holes: 24 },
    { n: 9, holes: 30 },
    { n: 9, holes: 36 },
    { n: 9, holes: 42 },
    { n: 9, holes: 47 },
    { n: 9, holes: 51 },
    { n: 9, holes: 54 },
  ];
  const boxOf = (n) => (n === 4 ? [2, 2] : n === 6 ? [2, 3] : [3, 3]);
  function canPut(grid, n, i, v) {
    const row = Math.floor(i / n),
      col = i % n;
    const [bh, bw] = boxOf(n);
    for (let k = 0; k < n; k++) if (grid[row * n + k] === v || grid[k * n + col] === v) return false;
    const r0 = row - (row % bh),
      c0 = col - (col % bw);
    for (let a = 0; a < bh; a++) for (let b = 0; b < bw; b++) if (grid[(r0 + a) * n + c0 + b] === v) return false;
    return true;
  }
  const bitCount = (x) => {
    let c = 0;
    for (; x; c++) x &= x - 1;
    return c;
  };
  // 解數獨：每一列、每一行、每個粗框用過的數記成位元；每次先填可以放的最少的空格。
  // mode "count"：算有幾種解（算到 limit 就停）；mode "fill"：照亂數的順序填出一個完整的盤面
  function sudokuSolve(grid, n, mode, limit, r) {
    const [bh, bw] = boxOf(n);
    const g = grid.slice();
    const per = n / bw;
    const boxAt = (i) => Math.floor(Math.floor(i / n) / bh) * per + Math.floor((i % n) / bw);
    const row = new Array(n).fill(0),
      col = new Array(n).fill(0),
      box = new Array(n).fill(0);
    const empties = [];
    for (let i = 0; i < n * n; i++) {
      if (!g[i]) {
        empties.push(i);
        continue;
      }
      const m = 1 << g[i],
        rr = Math.floor(i / n),
        cc = i % n,
        b = boxAt(i);
      if ((row[rr] | col[cc] | box[b]) & m) return mode === "count" ? 0 : null;
      row[rr] |= m;
      col[cc] |= m;
      box[b] |= m;
    }
    const full = ((1 << (n + 1)) - 1) & ~1;
    let count = 0;
    const go = (k) => {
      if (k === empties.length) {
        count++;
        return mode === "fill";
      }
      let bj = -1,
        bo = 0,
        bn = 99;
      for (let j = k; j < empties.length; j++) {
        const i = empties[j];
        const o = full & ~(row[Math.floor(i / n)] | col[i % n] | box[boxAt(i)]);
        const c = bitCount(o);
        if (c < bn) {
          bn = c;
          bj = j;
          bo = o;
          if (c <= 1) break;
        }
      }
      if (!bn) return false;
      [empties[k], empties[bj]] = [empties[bj], empties[k]];
      const i = empties[k],
        rr = Math.floor(i / n),
        cc = i % n,
        b = boxAt(i);
      const vals = [];
      for (let v = 1; v <= n; v++) if (bo & (1 << v)) vals.push(v);
      let done = false;
      for (const v of mode === "fill" ? shuffle(r, vals) : vals) {
        const m = 1 << v;
        row[rr] |= m;
        col[cc] |= m;
        box[b] |= m;
        g[i] = v;
        if (go(k + 1)) done = true;
        row[rr] ^= m;
        col[cc] ^= m;
        box[b] ^= m;
        if (done || count >= limit) break;
        g[i] = 0;
      }
      [empties[k], empties[bj]] = [empties[bj], empties[k]];
      return done;
    };
    go(0);
    return mode === "count" ? count : g;
  }
  const countSolutions = (grid, n, limit = 2) => sudokuSolve(grid, n, "count", limit);
  const fullGrid = (r, n) => sudokuSolve(new Array(n * n).fill(0), n, "fill", 1, r);
  function genSudoku(level, r) {
    const { n, holes: target } = SUDOKU[level - 1];
    const pics = Boolean(SUDOKU[level - 1].pics);
    let best = null;
    for (let tries = 0; tries < 10; tries++) {
      const solution = fullGrid(r, n);
      const grid = solution.slice();
      let holes = 0;
      for (const i of shuffle(r, range(n * n))) {
        if (holes >= target) break;
        const keep = grid[i];
        grid[i] = 0;
        if (countSolutions(grid, n) === 1) holes++;
        else grid[i] = keep;
      }
      if (!best || holes > best.holes) best = { grid, solution, holes };
      if (holes >= target) break;
    }
    return { type: "sudoku", level, n, grid: best.grid, solution: best.solution, pics, explain: "同一列、同一行、同一個粗框裡，每一種只能出現一次。" };
  }
  const SUDOKU_PICS = ["circle", "triangle", "square", "star"];
  const SUDOKU_PIC_COLOR = ["blue", "orange", "purple", "green"];

  // ---------- 9. 數字規律 ----------
  // 每一種規律回傳整串（最後一個是答案）和說明。數字的範圍放寬一點，同一關才有夠多不一樣的數列。
  const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71];
  const NUM_RULES = {
    add: (a) => { const d = a(1, 3), s = a(1, 20); return { seq: range(6).map((i) => s + d * i), explain: `每次加 ${d}` }; },
    sub: (a) => { const d = a(2, 4), s = a(20, 50); return { seq: range(6).map((i) => s - d * i), explain: `每次減 ${d}` }; },
    addBig: (a) => { const d = a(4, 10), s = a(2, 30); return { seq: range(6).map((i) => s + d * i), explain: `每次加 ${d}` }; },
    subBig: (a) => { const d = a(3, 10), s = a(60, 99); return { seq: range(6).map((i) => s - d * i), explain: `每次減 ${d}` }; },
    alt: (a) => { const d1 = a(1, 8); let d2 = a(1, 8); if (d2 === d1) d2 = (d1 % 8) + 1; const s = a(1, 15); const seq = [s]; for (let i = 1; i < 7; i++) seq.push(seq[i - 1] + (i % 2 ? d1 : d2)); return { seq, explain: `加 ${d1}、加 ${d2} 輪流` }; },
    grow: (a) => { const g = a(1, 4), s = a(1, 25); const seq = [s]; for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + g + i - 1); return { seq, explain: `加的數一次比一次多 1（加 ${g}、加 ${g + 1}、加 ${g + 2}……）` }; },
    double: (a) => { const s = a(1, 25); return { seq: range(5).map((i) => s * 2 ** i), explain: "每次乘以 2（變成兩倍）" }; },
    triple: (a) => { const s = a(1, 5); return { seq: range(5).map((i) => s * 3 ** i), explain: "每次乘以 3" }; },
    half: (a) => { const c = a(1, 12); return { seq: range(6).map((i) => c * 2 ** (5 - i)), explain: "每次除以 2（變成一半）" }; },
    upDown: (a) => { const up = a(3, 9), down = a(1, up - 1), s = a(5, 20); const seq = [s]; for (let i = 1; i < 7; i++) seq.push(seq[i - 1] + (i % 2 ? up : -down)); return { seq, explain: `加 ${up}、減 ${down} 輪流` }; },
    interleave: (a) => { const s1 = a(1, 9), s2 = a(10, 40), d1 = a(2, 4); let d2 = a(3, 8); if (d2 === d1) d2 += 1; return { seq: range(7).map((i) => (i % 2 ? s2 + d2 * ((i - 1) / 2) : s1 + d1 * (i / 2))), explain: `兩串數字交錯：第 1、3、5……個每次加 ${d1}，第 2、4、6……個每次加 ${d2}` }; },
    oddGrow: (a) => { const g = a(1, 6), s = a(1, 20); const seq = [s]; for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + g + 2 * (i - 1)); return { seq, explain: `加的數一次比一次多 2（加 ${g}、加 ${g + 2}、加 ${g + 4}……）` }; },
    fib: (a) => { const x = a(1, 8), y = a(x, 12); const seq = [x, y]; for (let i = 2; i < 7; i++) seq.push(seq[i - 1] + seq[i - 2]); return { seq, explain: "每個數都是前面兩個數加起來" }; },
    mulAdd: (a, r) => { const m = pick(r, [2, 3]), c = pick(r, [1, -1]); const s = c < 0 ? a(2, 6) : a(1, 6); const seq = [s]; for (let i = 1; i < 5; i++) seq.push(seq[i - 1] * m + c); return { seq, explain: `每次乘以 ${m} 再${c > 0 ? "加" : "減"} 1` }; },
    x2plus: (a) => { const k = a(1, 8), s = a(1, 6); const seq = [s]; for (let i = 1; i < 7; i++) seq.push(i % 2 ? seq[i - 1] * 2 : seq[i - 1] + k); return { seq, explain: `乘以 2、加 ${k} 輪流` }; },
    diffDouble: (a) => { const d = a(1, 6), s = a(1, 20); const seq = [s]; for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + d * 2 ** (i - 1)); return { seq, explain: `加的數一次變兩倍（加 ${d}、加 ${2 * d}、加 ${4 * d}……）` }; },
    square: (a) => { const k = a(1, 12); return { seq: range(5).map((i) => (k + i) ** 2), explain: `都是「一個數乘以自己」：${k}×${k}、${k + 1}×${k + 1}……` }; },
    cube: (a) => { const k = a(1, 5); return { seq: range(5).map((i) => (k + i) ** 3), explain: `都是「一個數乘三次」：${k}×${k}×${k}、${k + 1}×${k + 1}×${k + 1}……` }; },
    prime: (a) => { const i0 = a(0, 14); return { seq: PRIMES.slice(i0, i0 + 6), explain: "都是質數（只能被 1 和自己整除的數），照大小排、一個都沒跳過" }; },
    trib: (a) => { const x = a(1, 4), y = a(1, 4), z = a(1, 7); const seq = [x, y, z]; for (let i = 3; i < 8; i++) seq.push(seq[i - 1] + seq[i - 2] + seq[i - 3]); return { seq, explain: "每個數都是前面三個數加起來" }; },
  };
  // 每一關用哪幾種規律（大約照難度排）。只有幾種數列的規律放在同一關（例如乘以 2、乘以 3、除以 2），
  // 不然同一關一直出一樣的數列。每一題有四分之一的機會複習前面的關。
  const NUM_LEVELS = [["add"], ["sub"], ["addBig", "subBig"], ["alt"], ["grow"], ["double", "triple", "half"], ["upDown"], ["interleave"], ["oddGrow"], ["fib"], ["mulAdd", "x2plus"], ["diffDouble"], ["square", "cube", "prime"], ["trib"]];
  function genNumbers(level, r) {
    const a = (lo, hi) => lo + int(r, Math.max(1, hi - lo + 1));
    const review = level > 1 && r() < 0.25;
    const rule = pick(r, NUM_LEVELS[review ? int(r, level - 1) : level - 1]);
    const made = NUM_RULES[rule](a, r);
    const seq = made.seq.slice();
    const explain = made.explain;
    let answer;
    answer = seq.pop();
    // 四個選項排成等差的一串（間隔 1、2，或剛好讓「以為每次加一樣多」算出來的數也在裡面），
    // 答案在第幾個（最小、第二、第三、最大）每種機會一樣：挑最大、最小、中間、最接近平均的都猜不到。
    // 錯的選項盡量不和題目裡的數一樣（不能用「沒出現過的那個」猜）。
    const last = seq[seq.length - 1],
      diff = last - seq[seq.length - 2];
    const k = int(r, 4);
    const w = last + diff; // 以為每次加一樣多
    const fits = [];
    if (w !== answer && w >= 0)
      for (const t of [1, 2, 3]) {
        const d = w - answer;
        const pos = k + Math.sign(d) * t;
        if (Math.abs(d) % t === 0 && pos >= 0 && pos <= 3) fits.push(Math.abs(d) / t);
      }
    const tries = shuffle(r, [1, 2, 3]);
    if (fits.length && r() < 0.75) tries.unshift(pick(r, fits));
    const make = (st) => range(4).map((j) => answer + (j - k) * st);
    const clash = (o) => o.filter((v) => v !== answer && seq.includes(v)).length;
    let options = null;
    for (const st of tries) {
      const o = make(st);
      if (o[0] < 0) continue;
      if (!options || clash(o) < clash(options)) options = o;
      if (!clash(options)) break;
    }
    if (!options) options = range(4).map((j) => answer + j); // 答案很小（比 k 還小）時只好從答案開始
    return { type: "numbers", level, rule, seq, options, answer: options.indexOf(answer), value: answer, explain: explain + `，所以是 ${answer}。` };
  }

  // ---------- 10. 誰是誰 ----------
  const NAMES = ["小安", "小晴", "阿哲", "小樂", "小宇", "小芸"];
  const LOGIC_CATS = {
    pet: { items: ["貓", "狗", "兔子", "金魚", "烏龜"], intro: (xs, also) => `每個人${also ? "也" : ""}各養一種寵物：${xs.join("、")}，都不一樣。`, is: (p, x) => `${p}養的是${x}`, not: (p, x) => `${p}養的不是${x}`, who: (x) => `養${x}的人`, col: "寵物" },
    color: { items: ["紅色", "藍色", "黃色", "綠色", "紫色"], intro: (xs, also) => `每個人最喜歡的顏色${also ? "也" : ""}都不一樣：${xs.join("、")}。`, is: (p, x) => `${p}最喜歡${x}`, not: (p, x) => `${p}最喜歡的不是${x}`, who: (x) => `最喜歡${x}的人`, col: "顏色" },
    fruit: { items: ["蘋果", "香蕉", "葡萄", "西瓜", "草莓"], intro: (xs, also) => `每個人最愛吃的水果${also ? "也" : ""}都不一樣：${xs.join("、")}。`, is: (p, x) => `${p}最愛吃${x}`, not: (p, x) => `${p}最愛吃的不是${x}`, who: (x) => `最愛吃${x}的人`, col: "水果" },
    // 排隊（最後三關）：位置從前面數過來
    line: { items: ["第 1 個", "第 2 個", "第 3 個", "第 4 個", "第 5 個"], intro: (xs) => `大家排成一排，從前面數過來是${xs[0]}到${xs[xs.length - 1]}，每個人的位置都不一樣。`, is: (p, x) => `${p}排${x}`, not: (p, x) => `${p}不是排${x}`, who: (x) => `排${x}的人`, col: "排第幾" },
  };
  const LOGIC_KINDS = ["pet", "color", "fruit"];
  // 每一關一個設定：幾個人、幾類、要不要排隊。
  // noIs：不直接說出誰是什麼（只有「不是」、兩件事的關係、排隊的前後），要多想一步
  const LOGIC = [
    { n: 3, cats: 1 },
    { n: 3, cats: 1, noIs: true },
    { n: 3, cats: 2 },
    { n: 3, cats: 2, noIs: true },
    { n: 4, cats: 1 },
    { n: 4, cats: 1, noIs: true },
    { n: 4, cats: 2 },
    { n: 4, cats: 2, noIs: true },
    { n: 4, cats: 3 },
    { n: 4, cats: 3, noIs: true },
    { n: 5, cats: 2 },
    { n: 5, cats: 2, noIs: true },
    { n: 4, cats: 1, line: true, noIs: true },
    { n: 5, cats: 1, line: true, noIs: true },
    { n: 4, cats: 2, line: true, noIs: true },
  ];
  // 線索成立嗎。cand[類別][第幾個人] = 那個人的答案（第幾個選項）
  function clueHolds(c, cand) {
    if (c.t === "is") return cand[c.c][c.p] === c.x;
    if (c.t === "not") return cand[c.c][c.p] !== c.x;
    if (c.t === "xis" || c.t === "xnot") {
      const q = cand[c.a].indexOf(c.x);
      return c.t === "xis" ? cand[c.b][q] === c.y : cand[c.b][q] !== c.y;
    }
    // 排隊：p、q 是兩個人
    const d = cand.line[c.q] - cand.line[c.p];
    if (c.t === "before") return d > 0; // p 排在 q 前面
    if (c.t === "just") return d === 1; // p 就排在 q 的前一個
    if (c.t === "next") return Math.abs(d) === 1; // p 和 q 中間沒有別人
    return Math.abs(d) > 1; // apart：p 和 q 中間隔著別人
  }
  function logicWorlds(n, cats) {
    const P = perms(n);
    let out = [{}];
    for (const c of cats) out = out.flatMap((w) => P.map((p) => ({ ...w, [c]: p })));
    return out;
  }
  function genLogic(level, r) {
    const C = LOGIC[level - 1];
    const crossBias = C.noIs ? 0.7 : 0.3; // 不直接說的關，多用「兩件事的關係」這種要多想一步的線索
    for (let tries = 0; tries < 60; tries++) {
      const people = shuffle(r, NAMES).slice(0, C.n);
      const cats = (C.line ? ["line"] : []).concat(shuffle(r, LOGIC_KINDS).slice(0, C.cats));
      const items = Object.fromEntries(cats.map((c) => [c, c === "line" ? LOGIC_CATS.line.items.slice(0, C.n) : shuffle(r, LOGIC_CATS[c].items).slice(0, C.n)]));
      const sol = Object.fromEntries(cats.map((c) => [c, shuffle(r, range(C.n))]));
      const cands = [];
      for (const c of cats)
        for (let p = 0; p < C.n; p++)
          for (let x = 0; x < C.n; x++) {
            if (sol[c][p] === x) {
              if (!C.noIs) cands.push({ t: "is", c, p, x });
            } else cands.push({ t: "not", c, p, x });
          }
      // 兩件事的關係（養貓的人最喜歡紅色）：每兩類之間都可以
      for (let i = 0; i < cats.length; i++)
        for (let j = i + 1; j < cats.length; j++) {
          const [a, b] = r() < 0.5 ? [cats[i], cats[j]] : [cats[j], cats[i]];
          for (let x = 0; x < C.n; x++)
            for (let y = 0; y < C.n; y++) cands.push({ t: sol[b][sol[a].indexOf(x)] === y ? "xis" : "xnot", a, x, b, y, cross: true });
        }
      // 排隊的前後（一定是真的）
      if (C.line)
        for (let p = 0; p < C.n; p++)
          for (let q = 0; q < C.n; q++) {
            if (p === q) continue;
            const d = sol.line[q] - sol.line[p];
            if (d > 0) cands.push({ t: "before", p, q, cross: true });
            if (d === 1) cands.push({ t: "just", p, q, cross: true });
            if (p < q) cands.push({ t: Math.abs(d) === 1 ? "next" : "apart", p, q, cross: true });
          }
      const all = logicWorlds(C.n, cats);
      let alive = all;
      const chosen = [];
      // 越後面的關，「兩件事的關係」和排隊的線索越常排在前面
      const order = cands
        .map((c) => [r() - (c.cross ? crossBias * 0.5 : 0), c])
        .sort((x, y) => x[0] - y[0])
        .map((x) => x[1]);
      for (const c of order) {
        const next = alive.filter((w) => clueHolds(c, w));
        if (next.length < alive.length) {
          chosen.push(c);
          alive = next;
        }
        if (alive.length === 1) break;
      }
      if (alive.length !== 1) continue;
      // 拿掉多的線索（拿掉以後答案還是唯一的，就不需要它）
      for (let i = chosen.length - 1; i >= 0; i--) {
        const rest = chosen.filter((_, j) => j !== i);
        let count = 0;
        for (const w of all)
          if (rest.every((c) => clueHolds(c, w)) && ++count > 1) break;
        if (count === 1) chosen.splice(i, 1);
      }
      if (chosen.length > (C.n === 5 || cats.length === 3 ? 14 : C.n === 4 ? 10 : 7)) continue;
      const say = (c) => {
        if (c.t === "is") return LOGIC_CATS[c.c].is(people[c.p], items[c.c][c.x]) + "。";
        if (c.t === "not") return LOGIC_CATS[c.c].not(people[c.p], items[c.c][c.x]) + "。";
        if (c.t === "before") return `${people[c.p]}排在${people[c.q]}前面。`;
        if (c.t === "just") return `${people[c.p]}就排在${people[c.q]}的前一個。`;
        if (c.t === "next") return `${people[c.p]}和${people[c.q]}排在一起，中間沒有別人。`;
        if (c.t === "apart") return `${people[c.p]}和${people[c.q]}中間隔著別人。`;
        const subject = LOGIC_CATS[c.a].who(items[c.a][c.x]);
        return (c.t === "xis" ? LOGIC_CATS[c.b].is(subject, items[c.b][c.y]) : LOGIC_CATS[c.b].not(subject, items[c.b][c.y])) + "。";
      };
      const facts = shuffle(r, chosen).map((c) => {
        const out = { ...c };
        delete out.cross;
        return out;
      });
      const clues = facts.map(say);
      const intro = [`${people.length} 個小朋友：${people.join("、")}。`, ...cats.map((c, i) => LOGIC_CATS[c].intro(items[c], i > (C.line ? 1 : 0)))];
      return { type: "logic", level, people, cats, items, solution: sol, clues, facts, intro, explain: "每一條線索都對得上，而且每個人的答案都不一樣，就推出來了。" };
    }
    throw Error("誰是誰出題失敗");
  }

  const GEN = { sequence: genSequence, matrix: genMatrix, pieces: genPieces, rotate: genRotate, tangram: genTangram, code: genCode, recall: genRecall, sudoku: genSudoku, numbers: genNumbers, logic: genLogic };
  function gen(type, level, seed) {
    if (!own(GEN, type)) throw Error("沒有這種題型");
    const lv = Math.max(1, Math.min(levelsOf(type), Math.round(level) || 1));
    return GEN[type](lv, rng(`${type}:${lv}:${seed}`));
  }
  // 兩種「一樣」：look 是玩的人一看就覺得「又是這題」（同一個形狀、同一串數字、同樣的規律），
  // exact 是完全一樣的題（不管選項的順序）。同一局不出 exact 一樣的；look 一樣的、最近玩過的，能避開就避開。
  const hash = (text) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
    return h.toString(36);
  };
  const canonCells = (cells) => rotations(cells).map((c) => c.map((x) => x.join(",")).join(";")).sort()[0];
  function looks(p) {
    const J = JSON.stringify;
    let look, exact;
    if (p.type === "sequence") (look = p.ruleIds.join("+") + "|" + p.shown[0].shape + p.shown[0].color), (exact = J(p.shown));
    else if (p.type === "matrix") (look = p.rules.slice().sort().join("+") + "|" + p.grid[0][0].shape), (exact = J(p.grid));
    else if (p.type === "pieces") (look = canonCells(p.target)), (exact = look + J(p.options.map(canonCells).sort()));
    else if (p.type === "rotate") (look = canonCells(p.target.cells) + (p.target.mark >= 0 ? "m" : "")), (exact = J(p.target) + J(p.options.map((o) => J(o)).sort()));
    else if (p.type === "tangram") (look = J(p.slots.map((x) => [x.kind, x.rot, x.flip, x.tx, x.ty]).sort())), (exact = look);
    else if (p.type === "code") (look = J([p.shapes, p.marks])), (exact = look + J(p.board));
    else if (p.type === "recall") (look = J([p.seq, p.reverse])), (exact = look);
    else if (p.type === "sudoku") (look = p.grid.join("")), (exact = look);
    else if (p.type === "numbers") (look = p.seq.join(",")), (exact = look);
    else (look = J(p.facts)), (exact = J(p.clues));
    return { look: hash(look), exact: hash(exact) };
  }
  // 出下一題：最多試 16 個種子，挑「這一局沒出過、看起來也不一樣、最近沒玩過」的；真的找不到才退一步。
  // recent：{ has(look), add(look) }（App 存在這台裝置）；ctx 記著這一局出過的題
  function pickNext(type, level, seed, ctx, recent) {
    let best = null;
    for (let a = 0; a < 16; a++) {
      const p = gen(type, level, `${seed}:${ctx.made++}`);
      const k = looks(p);
      const score = (ctx.exact.has(k.exact) ? 0 : 4) + (ctx.look.has(k.look) ? 0 : 2) + (recent && recent.has(k.look) ? 0 : 1);
      if (!best || score > best.score) best = { p, k, score };
      if (score === 7) break;
    }
    ctx.exact.add(best.k.exact);
    ctx.look.add(best.k.look);
    if (recent) recent.add(best.k.look);
    return best.p;
  }
  const newRound = () => ({ made: 0, exact: new Set(), look: new Set() });
  // 一局的題目（測試用；玩的時候一題一題出，規則一樣）
  function round(type, level, seed, recent) {
    const ctx = newRound();
    return range(TYPE[type].n).map(() => pickNext(type, level, seed, ctx, recent));
  }
  // 星星：答錯（或錯幾次、用了幾次提示）越少越多
  function starsFor(type, res) {
    if (TYPE[type].n > 1) {
      const miss = res.total - res.right;
      return miss <= 0 ? 3 : miss === 1 ? 2 : miss === 2 ? 1 : 0;
    }
    if (res.giveUp) return 0;
    const m = res.mistakes || 0;
    if (type === "logic" || type === "tangram") return m === 0 ? 3 : m === 1 ? 2 : 1;
    return m === 0 ? 3 : m <= 2 ? 2 : 1;
  }

  // ---------- 紀錄 ----------
  const isDay = (k) => typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(Date.parse(k + "T00:00:00"));
  const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const mine = (s, sid) => (s && obj(s.brain) && obj(s.brain[sid]) ? s.brain[sid] : null);
  function opened(s, sid, type) {
    const r = mine(s, sid);
    const n = r && r.open && r.open[type];
    return Number.isInteger(n) ? n : 1;
  }
  function starsAt(s, sid, type, level) {
    const r = mine(s, sid);
    const n = r && r.stars && r.stars[`${type}-${level}`];
    return Number.isInteger(n) ? n : null;
  }
  const starTotal = (s, sid, type) => range(levelsOf(type)).reduce((t, i) => t + (starsAt(s, sid, type, i + 1) || 0), 0);
  function todaySec(s, sid, now) {
    const r = mine(s, sid);
    const n = r && r.time && r.time[dayKey(now)];
    return Number.isInteger(n) ? n : 0;
  }
  // 紀錄的版本：沒有 v 是 2026-12-10 那一版（每種 10 關），v: 2 是 2026-12-11 早上那一版（每種 100 關），
  // v: 3 是現在（每種自己的關數，LEVELS）。舊的照比例換過來：以前走到第幾成，現在也走到第幾成
  // （以前的第 L 關（共 M 關）→ 現在的第 ⌊(L − 1) × 關數 ÷ M⌋ + 1 關），打開到第幾關和星星一起換（同一關取最多的星星），
  // 時間和休息提醒不變。讀資料（storage.js 的 upgrade：打開 App、從備份還原）時會先換好，finish 記錄前也會先換。
  const OLD_MAX = { 1: 10, 2: 100 };
  const toLadder = (type, level, oldMax) => Math.max(1, Math.min(levelsOf(type), Math.floor(((level - 1) * levelsOf(type)) / oldMax) + 1));
  function upgrade(s) {
    if (!s || !obj(s.brain)) return 0;
    let changed = 0;
    for (const r of Object.values(s.brain)) {
      if (!obj(r) || r.v === 3) continue;
      const oldMax = OLD_MAX[r.v === 2 ? 2 : 1];
      if (obj(r.open))
        for (const k of Object.keys(r.open)) if (own(TYPE, k) && Number.isInteger(r.open[k]) && r.open[k] >= 1 && r.open[k] <= oldMax) r.open[k] = toLadder(k, r.open[k], oldMax);
      if (obj(r.stars)) {
        const next = {};
        for (const [k, n] of Object.entries(r.stars)) {
          const m = /^([a-z]+)-(\d+)$/.exec(k);
          if (!m || !own(TYPE, m[1]) || Number(m[2]) < 1 || Number(m[2]) > oldMax) {
            next[k] = n;
            continue;
          }
          const key = `${m[1]}-${toLadder(m[1], Number(m[2]), oldMax)}`;
          next[key] = Math.max(Number.isInteger(next[key]) ? next[key] : -1, n);
        }
        r.stars = next;
      }
      r.v = 3;
      changed++;
    }
    return changed;
  }
  function finish(s, sid, type, level, stars, seconds, now) {
    if (!own(TYPE, type) || !Number.isInteger(level) || level < 1 || level > levelsOf(type) || !Number.isInteger(stars) || stars < 0 || stars > 3) throw Error("動腦遊樂場的紀錄格式不對");
    if (!obj(s.brain)) s.brain = {};
    upgrade(s);
    if (!obj(s.brain[sid])) s.brain[sid] = { v: 3 };
    const r = s.brain[sid];
    if (!obj(r.open)) r.open = {};
    if (!obj(r.stars)) r.stars = {};
    if (!obj(r.time)) r.time = {};
    const key = `${type}-${level}`;
    const before = Number.isInteger(r.stars[key]) ? r.stars[key] : null;
    if (before === null || stars > before) r.stars[key] = stars;
    const was = opened(s, sid, type);
    const open = stars >= 1 ? Math.max(was, Math.min(levelsOf(type), level + (stars === 3 ? 2 : 1))) : was;
    r.open[type] = open;
    const day = dayKey(now);
    r.time[day] = Math.min(86400, (Number.isInteger(r.time[day]) ? r.time[day] : 0) + Math.max(0, Math.min(3600, Math.round(seconds))));
    const days = Object.keys(r.time).sort();
    while (days.length > MAX_DAYS) delete r.time[days.shift()];
    const rest = r.time[day] >= REST_SEC && r.rest !== day;
    if (rest) r.rest = day;
    return { newBest: before === null || stars > before, before, opened: open > was ? open : null, open, rest, today: r.time[day] };
  }
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：動腦遊樂場紀錄" + m);
    };
    if (!obj(v)) bad("格式");
    for (const [sid, r] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!obj(r)) bad("格式");
      if (r.v !== undefined && r.v !== 2 && r.v !== 3) bad("版本");
      // 舊版的紀錄（沒有 v：10 關；v: 2：100 關）讀進來時會換成現在的關數
      const top = (type) => (r.v === 3 ? levelsOf(type) : OLD_MAX[r.v === 2 ? 2 : 1]);
      if (r.open !== undefined) {
        if (!obj(r.open)) bad("關卡");
        for (const [k, n] of Object.entries(r.open)) if (!IDS.includes(k) || !Number.isInteger(n) || n < 1 || n > top(k)) bad("關卡");
      }
      if (r.stars !== undefined) {
        if (!obj(r.stars)) bad("星星");
        for (const [k, n] of Object.entries(r.stars)) {
          const m = /^([a-z]+)-(\d+)$/.exec(k);
          if (!m || !IDS.includes(m[1]) || Number(m[2]) < 1 || Number(m[2]) > top(m[1]) || !Number.isInteger(n) || n < 0 || n > 3) bad("星星");
        }
      }
      if (r.time !== undefined) {
        if (!obj(r.time) || Object.keys(r.time).length > MAX_DAYS) bad("時間");
        for (const [k, n] of Object.entries(r.time)) if (!isDay(k) || !Number.isInteger(n) || n < 0 || n > 86400) bad("時間");
      }
      if (r.rest !== undefined && !isDay(r.rest)) bad("休息提醒");
    }
    return v;
  }

  // ---------- 畫圖 ----------
  const ic = (name) => (L.Art ? L.Art.icon(name) : "");
  function cellsSVG(cells, o = {}) {
    const unit = o.unit || 24,
      gap = o.gap === undefined ? 2 : o.gap;
    const w = Math.max(...cells.map((c) => c[0])) + 1,
      h = Math.max(...cells.map((c) => c[1])) + 1;
    const W = o.W || w,
      H = o.H || h;
    const ox = ((W - w) * unit) / 2,
      oy = ((H - h) * unit) / 2;
    const fill = (i) => (o.colors ? o.colors[i] : o.fill || "#3a8174");
    const rects = cells
      .map(([x, y], i) => `<rect x="${f2(ox + x * unit + gap / 2)}" y="${f2(oy + y * unit + gap / 2)}" width="${unit - gap}" height="${unit - gap}" rx="${f2(unit * 0.18)}" fill="${fill(i)}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="1.5"` : ""}/>`)
      .join("");
    const mark =
      o.mark >= 0 && cells[o.mark] ? `<circle cx="${f2(ox + cells[o.mark][0] * unit + unit / 2)}" cy="${f2(oy + cells[o.mark][1] * unit + unit / 2)}" r="${f2(unit * 0.2)}" fill="#fffdf8"/>` : "";
    return `<svg class="br-cells" viewBox="0 0 ${W * unit} ${H * unit}"${o.label ? ` role="img" aria-label="${esc(o.label)}"` : ' aria-hidden="true"'}>${rects}${mark}</svg>`;
  }
  const PIECE_COLORS = ["#3a8174", "#df7a22", "#7b4fb3", "#2f6fb3", "#d2a52c", "#c2185b", "#4f7d46"];
  // 首頁卡片上的小圖
  function art(type) {
    const box = (inner, vb = "0 0 120 80") => `<svg class="br-art" data-art="${type}" viewBox="${vb}" aria-hidden="true">${inner}</svg>`;
    const it = (shape, color, x, y, s = 14, fill = "solid", rot = 0) => shapeEl(shape, x, y, s, rot, color, fill);
    if (type === "sequence") return box(it("circle", "blue", 18, 40) + it("triangle", "orange", 46, 42) + it("circle", "blue", 74, 40) + `<text x="102" y="50" font-size="30" font-weight="700" text-anchor="middle" fill="#10302c">?</text>`);
    if (type === "matrix") {
      let g = "";
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) g += x === 2 && y === 2 ? `<rect x="${32 + x * 20}" y="${12 + y * 20}" width="17" height="17" rx="3" fill="none" stroke="#10302c" stroke-dasharray="3 2"/>` : shapeEl(["circle", "square", "triangle"][(x + y) % 3], 40.5 + x * 20, 20.5 + y * 20, 7.5, 0, ["blue", "orange", "purple"][y], "solid");
      return box(g);
    }
    if (type === "pieces")
      return box(
        `<g transform="translate(14 14)">${cellsSVG(
          [
            [0, 0],
            [1, 0],
            [0, 1],
          ],
          { unit: 17, fill: "#3a8174" },
        ).replace(/<svg[^>]*>|<\/svg>/g, "")}</g><g transform="translate(58 31)">${cellsSVG(
          [
            [0, 0],
            [1, 0],
            [2, 0],
            [1, 1],
          ],
          { unit: 17, fill: "#df7a22" },
        ).replace(/<svg[^>]*>|<\/svg>/g, "")}</g>`,
      );
    if (type === "rotate")
      return box(
        `<g transform="translate(18 16)">${cellsSVG(
          [
            [0, 0],
            [0, 1],
            [0, 2],
            [1, 2],
          ],
          { unit: 16, fill: "#7b4fb3" },
        ).replace(/<svg[^>]*>|<\/svg>/g, "")}</g><path d="M58 30q14-12 26 2" fill="none" stroke="#10302c" stroke-width="3" stroke-linecap="round"/><path d="m80 25 5 8-9 1" fill="none" stroke="#10302c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(66 44)">${cellsSVG(
          [
            [0, 0],
            [1, 0],
            [2, 0],
            [0, 1],
          ],
          { unit: 13, fill: "#7b4fb3" },
        ).replace(/<svg[^>]*>|<\/svg>/g, "")}</g>`,
      );
    if (type === "tangram") {
      const s = 15,
        ox = 30,
        oy = 10;
      const P = (pts) => pts.map(([x, y]) => `${ox + x * s},${oy + y * s}`).join(" ");
      const pieces = [
        [
          [
            [0, 0],
            [4, 0],
            [2, 2],
          ],
          "#3a8174",
        ],
        [
          [
            [0, 0],
            [2, 2],
            [0, 4],
          ],
          "#2f6fb3",
        ],
        [
          [
            [4, 4],
            [4, 2],
            [2, 4],
          ],
          "#df7a22",
        ],
        [
          [
            [4, 0],
            [4, 2],
            [3, 1],
          ],
          "#7b4fb3",
        ],
        [
          [
            [2, 2],
            [3, 1],
            [4, 2],
            [3, 3],
          ],
          "#d2a52c",
        ],
        [
          [
            [2, 2],
            [3, 3],
            [1, 3],
          ],
          "#c2185b",
        ],
        [
          [
            [0, 4],
            [1, 3],
            [3, 3],
            [2, 4],
          ],
          "#4f7d46",
        ],
      ];
      return box(pieces.map(([pts, c]) => `<polygon points="${P(pts)}" fill="${c}" stroke="#fffdf8" stroke-width="1.5" stroke-linejoin="round"/>`).join(""));
    }
    if (type === "code")
      return box(
        `${it("star", "orange", 30, 26, 11)}${it("circle", "blue", 60, 26, 11)}${it("triangle", "purple", 90, 27, 11)}<g transform="translate(20 42) scale(.5)">${markSVG("eq").replace(/<svg[^>]*>|<\/svg>/g, "")}</g><g transform="translate(50 42) scale(.5)">${markSVG("x").replace(/<svg[^>]*>|<\/svg>/g, "")}</g><g transform="translate(80 42) scale(.5)">${markSVG("ring").replace(/<svg[^>]*>|<\/svg>/g, "")}</g>`,
      );
    if (type === "recall") {
      let g = "";
      const lit = { 1: "1", 5: "2", 6: "3" };
      for (let i = 0; i < 9; i++) {
        const x = 34 + (i % 3) * 18,
          y = 10 + Math.floor(i / 3) * 21;
        g += `<rect x="${x}" y="${y}" width="15" height="18" rx="4" fill="${lit[i] ? "#f5c84c" : "#dcebe4"}"/>${lit[i] ? `<text x="${x + 7.5}" y="${y + 13}" font-size="11" font-weight="700" text-anchor="middle" fill="#10302c">${lit[i]}</text>` : ""}`;
      }
      return box(g);
    }
    if (type === "sudoku") {
      const vals = [1, 0, 0, 4, 0, 4, 1, 0, 0, 1, 4, 0, 4, 0, 0, 1];
      let g = "";
      for (let i = 0; i < 16; i++) {
        const x = 36 + (i % 4) * 12,
          y = 8 + Math.floor(i / 4) * 16;
        g += `<rect x="${x}" y="${y}" width="12" height="16" fill="#fffdf8" stroke="#c9c4b2" stroke-width=".8"/>${vals[i] ? `<text x="${x + 6}" y="${y + 12}" font-size="10" font-weight="700" text-anchor="middle" fill="#174d47">${vals[i]}</text>` : ""}`;
      }
      return box(g + `<rect x="36" y="8" width="48" height="64" fill="none" stroke="#10302c" stroke-width="1.6"/><path d="M60 8V72M36 40H84" stroke="#10302c" stroke-width="1.6"/>`);
    }
    if (type === "numbers") return box(`<text x="60" y="50" font-size="22" font-weight="700" text-anchor="middle" fill="#10302c" letter-spacing="1">2 · 4 · 8 · ?</text>`);
    return box(
      [0, 1, 2]
        .map((i) => {
          const x = 26 + i * 34;
          return `<circle cx="${x}" cy="34" r="12" fill="#f6d8b8" stroke="#10302c" stroke-width="1.5"/><path d="M${x - 12} 34a12 12 0 0 1 24 0q-12-9-24 0Z" fill="${["#3b2a20", "#6a4a34", "#2a1d15"][i]}"/><circle cx="${x - 4}" cy="35" r="1.6" fill="#10302c"/><circle cx="${x + 4}" cy="35" r="1.6" fill="#10302c"/><path d="M${x - 9} 62q9-14 18 0" fill="${["#9fb8e8", "#f0a482", "#7fc4a8"][i]}"/>`;
        })
        .join("") + `<text x="94" y="22" font-size="20" font-weight="700" fill="#d2522e">?</text>`,
    );
  }

  // ---------- 玩一局 ----------
  let active = null;
  function stop() {
    if (active) active.destroy();
    active = null;
  }
  const CHEER = ["答對了！", "耶，就是這個！", "看出來了！", "沒錯！", "對，就是它！"]; // 大圖版念出來的
  const TRY = ["差一點！", "再看一次！", "沒關係，看看答案。"];
  // 玩完以後，大人可以問的問題：問他怎麼想的，不問對幾題
  const HOW = {
    sequence: "你是怎麼看出規律的？", matrix: "你先看橫的，還是先看直的？", numbers: "這些數字是怎麼變的？你怎麼發現的？",
    pieces: "你先選哪一塊？為什麼？", tangram: "你先放哪一塊？為什麼？", rotate: "轉過去的和翻面的，你怎麼分？",
    code: "你有沒有什麼方法，不用一直回頭看對照表？", recall: "你用什麼方法記順序？", sudoku: "你先填哪一格？為什麼？", logic: "哪一條線索最有用？",
  };
  // 答對的時候，這一種題目可以說的話（答對了才成立的事）
  const GOOD = {
    sequence: ["規則被你找到了！", "照規律，下一個就是它！"],
    matrix: ["規則被你找到了！", "橫的看、直的看，都對！"],
    pieces: ["拼起來剛剛好！", "這幾塊，一塊不多、一塊不少！"],
    rotate: ["轉過去了，還是被你認出來！", "轉過去的樣子，被你找到了！"],
    tangram: ["剪影拼滿了！", "一塊一塊，拼好了！"],
    code: ["密碼全部填好了！", "一格一格，全部填好！"],
    recall: ["順序全部記對了！", "照著順序，一個都沒亂！"],
    sudoku: ["每一格都填好了！", "一格都沒重複！"],
    numbers: ["數字的規律找到了！", "照規律算，就是它！"],
    logic: ["每一條線索都對得上！", "照著線索，推出來了！"],
  };
  // o.tot：大圖版（還不識字的孩子，js/tots-ui.js）用自己的外框、進度和「做完了」：{ ask(題目的話), step(第幾題, 共幾題), end(結果) }
  // o：{ type, level, seed, open()：現在打開到第幾關, starsAt(l), speak(text), quiet(), party(el), onDone(結果) → { opened, rest, newBest }, back }
  function play(host, o) {
    stop();
    const T = TYPE[o.type];
    const max = levelsOf(o.type);
    const level = Math.max(1, Math.min(max, o.level));
    // 題目用到才出（和 round() 一樣：同一局不出一樣的題，看起來一樣的、最近玩過的能避就避，見 pickNext）
    const list = [],
      total = T.n,
      ctx = newRound();
    const puzzleAt = (i) => {
      while (list.length <= i) list.push(pickNext(o.type, level, o.seed, ctx, o.recent));
      return list[i];
    };
    const st = { i: 0, right: 0, run: 0, best: 0, miss: false, mistakes: 0, hints: 0, giveUp: false, t0: Date.now(), timers: new Set(), clean: [], over: false };
    const later = (fn, ms) => {
      const id = setTimeout(() => {
        st.timers.delete(id);
        fn();
      }, ms);
      st.timers.add(id);
      return id;
    };
    const api = {
      destroy() {
        st.over = true;
        st.timers.forEach(clearTimeout);
        st.timers.clear();
        st.clean.forEach((f) => f());
        st.clean = [];
        if (o.quiet) o.quiet();
      },
      get puzzle() {
        return puzzleAt(Math.min(st.i, total - 1));
      },
      get state() {
        return { i: st.i, right: st.right, mistakes: st.mistakes, hints: st.hints, n: total };
      },
    };
    active = api;
    const tot = o.tot || null;
    const meta = () => (total > 1 ? `<span class="gm-count">第 ${Math.min(st.i + 1, total)} / ${total} 題</span>` : "");
    if (tot) host.innerHTML = `<div class="br-page br-page-${o.type} is-tot"><section class="br-stage" id="br-stage" aria-live="off"></section></div>`;
    else
      host.innerHTML = `<div class="gm-page br-page br-page-${o.type}"><div class="gm-top"><a class="gm-back" href="${o.back || "#brain"}">${ic("back")}<span>動腦遊樂場</span></a><h1 class="gm-title" tabindex="-1"><span class="br-title-art">${art(o.type)}</span>${esc(T.name)}</h1><div class="gm-meta"><button type="button" class="br-level" aria-expanded="false" aria-controls="br-levels">第 ${level} 關 ${ic("chevron")}</button><span id="br-meta">${meta()}</span></div></div><nav class="br-levels" id="br-levels" aria-label="選關卡" hidden></nav><section class="card gm-stage br-stage" id="br-stage" aria-live="off"></section></div>`;
    const stage = host.querySelector("#br-stage");
    const levelBtn = host.querySelector(".br-level");
    const levels = host.querySelector("#br-levels");
    // 選關卡：超過 10 關時，上面一排是階段（1–10、11–20……），下面是這個階段的關
    const showLevels = (stage) => {
      const open = o.open ? o.open() : level;
      const nStages = Math.ceil(max / 10);
      const stages = range(nStages)
        .map((i) => {
          const first = 10 * i + 1,
            last = Math.min(max, first + 9),
            locked = first > open;
          return `<button type="button" class="br-stagebtn" data-stage="${i + 1}" aria-pressed="${i + 1 === stage}"${locked ? ' disabled aria-label="第 ' + first + "～" + last + ' 關還沒打開"' : ""}>${locked ? ic("lock") : ""}${first}–${last}</button>`;
        })
        .join("");
      const chips = range(Math.min(10, max - 10 * (stage - 1)))
        .map((i) => {
          const l = 10 * (stage - 1) + i + 1,
            s = o.starsAt ? o.starsAt(l) : null;
          const stars = s === null ? "" : `<small>${"★".repeat(s)}${"☆".repeat(3 - s)}</small>`;
          return l <= open ? `<a href="${o.back || "#brain"}/${o.type}/${l}"${l === level ? ' aria-current="page"' : ""}><b>${l}</b>${stars}</a>` : `<span class="br-lock" aria-label="第 ${l} 關還沒打開">${ic("lock")}<b>${l}</b></span>`;
        })
        .join("");
      levels.innerHTML = (nStages > 1 ? `<div class="br-stages" role="group" aria-label="階段">${stages}</div>` : "") + `<div class="br-level-grid">${chips}</div>`;
      levels.querySelectorAll("[data-stage]").forEach((b) => (b.onclick = () => showLevels(Number(b.dataset.stage))));
    };
    if (levelBtn)
      levelBtn.onclick = () => {
        const on = levels.hidden;
        levels.hidden = !on;
        levelBtn.setAttribute("aria-expanded", String(on));
        if (on) showLevels(Math.ceil(level / 10));
      };
    const setMeta = () => {
      if (tot) tot.step(st.i, total);
      const m = host.querySelector("#br-meta");
      if (m) m.innerHTML = meta();
    };
    const askHTML = (text) => (tot ? "" : `<p class="gm-ask br-ask"><span>${esc(text)}</span><button type="button" class="br-say quiet small" aria-label="念題目">${ic("speaker")}</button></p>`);
    const bindSay = (text) => {
      if (tot) tot.ask(text);
      tellAsk(text);
      const b = stage.querySelector(".br-say");
      if (b && o.speak) b.onclick = () => o.speak(text);
      else if (b) b.hidden = true;
      // 大圖版的按鈕只有圖：字留給螢幕閱讀器
      if (tot) stage.querySelectorAll(".br-check, .br-go, .br-flip, .br-hint").forEach((x) => x.setAttribute("aria-label", x.textContent.trim()));
    };
    const feedback = (ok, text) => {
      const f = stage.querySelector(".br-feedback");
      if (!f) return;
      // 答對：說說跳出來替他高興（js/joy.js；聲音跟著稱讚一起響）。大圖版自己有自己的樣子，照原來的
      if (ok && !tot && L.Joy) {
        const c = L.Joy.say({ streak: total > 1 ? st.run + 1 : 1, back: st.miss, pool: GOOD[o.type], at: total > 1 ? { i: st.i, n: total } : null });
        st.run++;
        st.best = Math.max(st.best, st.run);
        st.miss = false;
        f.className = "br-feedback is-ok has-joy";
        f.innerHTML = `<div class="success has-cheer">${L.Joy.card(c)}${text ? `<p>${esc(text)}</p>` : ""}</div>`;
        return;
      }
      st.run = ok ? st.run + 1 : 0;
      st.miss = !ok;
      if (L.Sfx && L.Sfx.result) L.Sfx.result(ok);
      f.className = `br-feedback ${ok ? "is-ok" : "is-no"}`;
      const word = ok ? pickWord(CHEER) : pickWord(TRY);
      f.innerHTML = `${ic(ok ? "check" : "info")}<span><b>${esc(word)}</b>${text ? " " + esc(text) : ""}</span>`;
      if (o.auto && o.speak) later(() => o.speak(word + (text || "")), 260);
    };
    let wordIdx = 0;
    const pickWord = (arr) => arr[wordIdx++ % arr.length];
    const nextBtn = () => {
      const b = stage.querySelector(".br-next");
      if (!b) return;
      b.hidden = false;
      const word = st.i + 1 < total ? "下一題" : "看結果";
      b.innerHTML = tot ? ic("arrow") : `${word} ${ic("arrow")}`;
      if (tot) {
        b.setAttribute("aria-label", word);
        stage.dataset.next = "1";
      }
      b.onclick = () => {
        st.i++;
        if (st.i < total) show();
        else end();
      };
      b.focus({ preventScroll: true });
      // 說說的卡片比一行字高：「下一題」不能掉到畫面外面
      if (!tot && b.getBoundingClientRect().bottom > g.innerHeight - 12) b.scrollIntoView({ block: "end", behavior: L.Joy && L.Joy.still() ? "auto" : "smooth" });
    };
    // 還不識字的孩子（o.auto）：玩法、對錯都自己念出來。玩法一樣的題目只念第一次
    let told = "";
    const tellAsk = (text) => {
      if (!o.auto || !o.speak || told === text) return;
      told = text;
      later(() => o.speak(text), 350);
    };
    const tail = `<div class="br-feedback" role="status"></div><div class="actions center"><button type="button" class="br-next big" hidden></button></div>`;

    function show() {
      if (st.over) return;
      delete stage.dataset.next;
      setMeta();
      const p = puzzleAt(st.i);
      const ask = p.type === "recall" && p.reverse ? "這一題要倒著點：看好亮起來的順序，再從最後亮的那一個，一個一個點回第一個。" : T.ask;
      if (p.type === "sequence") {
        stage.innerHTML = askHTML(ask) + `<div class="br-seq">${p.shown.map(itemSVG).join("")}<span class="br-q" aria-label="問號">?</span></div>` + optionsHTML(p.options.map(itemSVG)) + tail;
        bindChoice(p);
      } else if (p.type === "matrix") {
        const cells = p.grid.flatMap((row, rr) => row.map((it, cc) => (rr === p.n - 1 && cc === p.n - 1 ? `<span class="br-mx-q" aria-label="問號">?</span>` : `<span class="br-mx-cell">${itemSVG(it)}</span>`)));
        stage.innerHTML = askHTML(ask) + `<div class="br-mx" style="--n:${p.n}">${cells.join("")}</div>` + optionsHTML(p.options.map(itemSVG)) + tail;
        bindChoice(p);
      } else if (p.type === "rotate") {
        const W = Math.max(...[p.target, ...p.options].flatMap((f) => f.cells.map((c) => Math.max(c[0], c[1])))) + 1;
        const fig = (f, fill) => cellsSVG(f.cells, { unit: 22, W, H: W, fill, mark: f.mark, label: "圖形" });
        stage.innerHTML = askHTML(ask) + `<div class="br-rot-target"><small>原來的圖形</small>${fig(p.target, "#7b4fb3")}</div>` + optionsHTML(p.options.map((f) => fig(f, "#3a8174"))) + tail;
        bindChoice(p);
      } else if (p.type === "numbers") {
        stage.innerHTML = askHTML(ask) + `<div class="br-nums">${p.seq.map((n) => `<span>${n}</span>`).join("")}<span class="br-q">?</span></div>` + optionsHTML(p.options.map((n) => `<b class="br-num">${n}</b>`)) + tail;
        bindChoice(p);
      } else if (p.type === "pieces") showPieces(p);
      else if (p.type === "recall") showRecall(p, ask);
      else if (p.type === "code") showCode(p);
      else if (p.type === "sudoku") showSudoku(p);
      else if (p.type === "logic") showLogic(p);
      else if (p.type === "tangram") showTangram(p);
      bindSay(p.type === "logic" ? [...p.intro, "線索：", ...p.clues].join("") : ask);
      const h = host.querySelector(".gm-title");
      if (h && st.i === 0) h.focus({ preventScroll: true });
    }
    // 選項排幾欄：大螢幕一排放得下就一排；手機最多四欄（六個就排成 3＋3）
    const cols = (n) => `--cols:${n};--cols-sm:${n <= 4 ? n : n === 5 || n === 6 ? 3 : 4}`;
    const optionsHTML = (inner) => `<div class="br-opts" role="group" aria-label="選項" style="${cols(inner.length)}">${inner.map((x, i) => `<button type="button" class="br-opt" data-opt="${i}" aria-label="第 ${i + 1} 個">${x}</button>`).join("")}</div>`;
    function bindChoice(p) {
      stage.querySelectorAll("[data-opt]").forEach(
        (b) =>
          (b.onclick = () => {
            if (stage.dataset.done) return;
            stage.dataset.done = "1";
            const k = Number(b.dataset.opt);
            const ok = k === p.answer;
            if (ok) st.right++;
            stage.querySelectorAll("[data-opt]").forEach((x) => {
              x.disabled = true;
              if (Number(x.dataset.opt) === p.answer) x.classList.add("is-right");
            });
            if (!ok) b.classList.add("is-wrong");
            else if (L.Joy) L.Joy.mark(b);
            feedback(ok, ok ? "" : p.explain);
            nextBtn();
          }),
      );
      delete stage.dataset.done;
    }

    // 拼拼看：選幾塊，再按「確定」
    function showPieces(p) {
      const W = Math.max(...p.options.flatMap((c) => c.map((x) => Math.max(x[0], x[1])))) + 1;
      const tw = Math.max(...p.target.map((c) => c[0])) + 1,
        th = Math.max(...p.target.map((c) => c[1])) + 1;
      const target = () => cellsSVG(p.target, { unit: 30, fill: "#cfe3dc", stroke: "#174d47", label: "要拼的圖形" });
      stage.innerHTML =
        askHTML(`選 ${p.k} 塊：${TYPE.pieces.ask}${p.rot ? "（可以在腦中轉一轉）" : "（不用轉）"}`) +
        `<div class="br-target" style="--tw:${tw};--th:${th}">${target()}</div>` +
        `<div class="br-opts br-pick" role="group" aria-label="選幾塊" style="${cols(p.options.length)}">${p.options.map((c, i) => `<button type="button" class="br-opt" data-pick="${i}" aria-pressed="false" aria-label="第 ${i + 1} 塊">${cellsSVG(c, { unit: 18, W, H: W, fill: "#df7a22" })}</button>`).join("")}</div>` +
        `<div class="actions center"><button type="button" class="br-check" disabled>${ic("check")}確定</button></div>` +
        tail;
      const chosen = new Set();
      const check = stage.querySelector(".br-check");
      stage.querySelectorAll("[data-pick]").forEach(
        (b) =>
          (b.onclick = () => {
            if (stage.dataset.done) return;
            const i = Number(b.dataset.pick);
            if (chosen.has(i)) chosen.delete(i);
            else if (chosen.size < p.k) chosen.add(i);
            b.setAttribute("aria-pressed", String(chosen.has(i)));
            check.disabled = chosen.size !== p.k;
          }),
      );
      check.onclick = () => {
        if (stage.dataset.done || chosen.size !== p.k) return;
        stage.dataset.done = "1";
        const pickd = [...chosen].sort((a, b) => a - b);
        const ok = pickd.join() === p.answer.join();
        if (ok) st.right++;
        check.disabled = true;
        // 把答案的幾塊畫進目標裡
        const colors = {};
        p.place.forEach((pl, j) => (colors[pl.opt] = PIECE_COLORS[j]));
        const cellColor = new Map();
        p.place.forEach((pl, j) => pl.cells.forEach((c) => cellColor.set(ck(...c), PIECE_COLORS[j])));
        stage.querySelector(".br-target").innerHTML = cellsSVG(p.target, { unit: 30, colors: p.target.map((c) => cellColor.get(ck(...c))), label: "答案" });
        stage.querySelectorAll("[data-pick]").forEach((b) => {
          const i = Number(b.dataset.pick);
          b.disabled = true;
          if (p.answer.includes(i)) {
            b.classList.add("is-right");
            b.querySelectorAll("rect").forEach((x) => x.setAttribute("fill", colors[i]));
          } else if (chosen.has(i)) b.classList.add("is-wrong");
        });
        feedback(ok, ok ? "" : p.explain);
        nextBtn();
      };
      delete stage.dataset.done;
    }

    // 記住順序：先看，再點
    function showRecall(p, ask) {
      const size = p.size || 3;
      // 要點的順序：倒著點的題目從最後亮的那一個開始
      const order = p.reverse ? p.seq.slice().reverse() : p.seq;
      stage.innerHTML =
        askHTML(ask) +
        (p.reverse ? `<p class="br-reverse">${ic("refresh")}倒著點</p>` : "") +
        `<div class="br-recall" style="--g:${size}" role="group" aria-label="${size * size} 個方塊">${range(size * size)
          .map((i) => `<button type="button" class="br-tile" data-tile="${i}" disabled aria-label="第 ${i + 1} 格"></button>`)
          .join("")}</div><p class="br-recall-dots" aria-hidden="true">${p.seq.map(() => "<i></i>").join("")}</p><div class="actions center"><button type="button" class="br-go big">${ic("play")}開始看</button></div>` +
        tail;
      const tiles = [...stage.querySelectorAll("[data-tile]")];
      const dots = [...stage.querySelectorAll(".br-recall-dots i")];
      const go = stage.querySelector(".br-go");
      let k = 0;
      const flash = (i, cls, ms) => {
        tiles[i].classList.add(cls);
        later(() => tiles[i].classList.remove(cls), ms);
      };
      go.onclick = () => {
        go.hidden = true;
        k = 0;
        p.seq.forEach((t, j) => later(() => flash(t, "is-lit", p.speed * 0.72), 500 + j * p.speed));
        later(
          () => {
            tiles.forEach((b) => (b.disabled = false));
            stage.querySelector(".br-feedback").innerHTML = `<span>換你點了！</span>`;
            if (o.auto && o.speak) o.speak("換你點了！");
            tiles[0].focus({ preventScroll: true });
          },
          500 + p.seq.length * p.speed,
        );
      };
      tiles.forEach(
        (b) =>
          (b.onclick = () => {
            if (stage.dataset.done) return;
            const i = Number(b.dataset.tile);
            if (i === order[k]) {
              flash(i, "is-tap", 260);
              dots[k].classList.add("on");
              k++;
              if (k === order.length) {
                stage.dataset.done = "1";
                st.right++;
                tiles.forEach((x) => (x.disabled = true));
                feedback(true, "");
                nextBtn();
              }
            } else {
              stage.dataset.done = "1";
              flash(i, "is-miss", 600);
              tiles.forEach((x) => (x.disabled = true));
              p.seq.forEach((t, j) => {
                tiles[t].dataset.n = tiles[t].dataset.n ? tiles[t].dataset.n + "、" + (j + 1) : String(j + 1);
                tiles[t].classList.add("is-show");
              });
              feedback(false, p.reverse ? `數字是亮起來的順序；這一題要從 ${p.seq.length} 點回 1。` : "數字是正確的順序。");
              nextBtn();
            }
          }),
      );
      delete stage.dataset.done;
    }

    // 密碼對照：照順序一格一格填
    function showCode(p) {
      const shape = (s) => `<svg class="br-it" viewBox="0 0 100 100" aria-hidden="true">${shapeEl(p.shapes[s], 50, 50, 34, 0, p.color, "solid")}</svg>`;
      stage.innerHTML =
        askHTML(TYPE.code.ask) +
        `<div class="br-key" aria-label="對照表">${p.shapes.map((s, i) => `<span class="br-key-pair">${shape(i)}${markSVG(p.marks[i])}</span>`).join("")}</div>` +
        `<ol class="br-code" aria-label="要填的圖形">${p.board.map((s, i) => `<li class="br-code-cell${i === 0 ? " is-now" : ""}" data-cell="${i}">${shape(s)}<span class="br-code-slot"></span></li>`).join("")}</ol>` +
        `<div class="br-marks" role="group" aria-label="密碼">${p.buttons.map((m) => `<button type="button" class="br-opt br-markbtn" data-mark="${m}">${markSVG(p.marks[m])}</button>`).join("")}</div>` +
        tail;
      let k = 0;
      const cells = [...stage.querySelectorAll("[data-cell]")];
      stage.querySelectorAll("[data-mark]").forEach(
        (b) =>
          (b.onclick = () => {
            if (k >= p.board.length) return;
            const m = Number(b.dataset.mark);
            if (m === p.board[k]) {
              cells[k].querySelector(".br-code-slot").innerHTML = markSVG(p.marks[m]);
              cells[k].classList.remove("is-now");
              cells[k].classList.add("is-done");
              k++;
              if (k < cells.length) cells[k].classList.add("is-now");
              else {
                stage.querySelectorAll("[data-mark]").forEach((x) => (x.disabled = true));
                feedback(true, st.mistakes ? `全部填好了，錯了 ${st.mistakes} 次。` : "全部填對，一次都沒錯！");
                nextBtn();
              }
            } else {
              st.mistakes++;
              cells[k].classList.remove("is-shake");
              void cells[k].offsetWidth;
              cells[k].classList.add("is-shake");
              const f = stage.querySelector(".br-feedback");
              f.className = "br-feedback is-no";
              f.innerHTML = `${ic("info")}<span>不是這個，再看一次對照表。</span>`;
            }
          }),
      );
    }

    // 小數獨：點空格，再點要放的
    function showSudoku(p) {
      const n = p.n,
        [bh, bw] = boxOf(n);
      const val = (v) => (p.pics ? `<svg class="br-it" viewBox="0 0 100 100" aria-hidden="true">${shapeEl(SUDOKU_PICS[v - 1], 50, 50, 32, 0, SUDOKU_PIC_COLOR[v - 1], "solid")}</svg>` : `<b>${v}</b>`);
      const name = (v) => (p.pics ? `${COLOR_NAME[SUDOKU_PIC_COLOR[v - 1]]}${SHAPE_NAME[SUDOKU_PICS[v - 1]]}` : String(v));
      const grid = p.grid.slice();
      stage.innerHTML =
        askHTML(TYPE.sudoku.ask) +
        `<div class="br-sudoku" style="--n:${n}" role="group" aria-label="${n} 乘 ${n} 的數獨">${grid
          .map((v, i) => {
            const rr = Math.floor(i / n),
              cc = i % n;
            const edge = `${cc % bw === 0 && cc ? " bl" : ""}${rr % bh === 0 && rr ? " bt" : ""}`;
            return v ? `<span class="br-cell given${edge}" role="img" aria-label="第 ${rr + 1} 列第 ${cc + 1} 行：${name(v)}">${val(v)}</span>` : `<button type="button" class="br-cell${edge}" data-cell="${i}" aria-label="第 ${rr + 1} 列第 ${cc + 1} 行：空格"></button>`;
          })
          .join("")}</div>` +
        `<div class="br-pad" data-n="${n}" role="group" aria-label="要放的">${range(n)
          .map((i) => `<button type="button" class="br-opt" data-val="${i + 1}" aria-label="${name(i + 1)}">${val(i + 1)}</button>`)
          .join("")}</div>` +
        tail;
      let sel = null;
      const select = (b) => {
        stage.querySelectorAll(".br-cell.is-sel").forEach((x) => x.classList.remove("is-sel"));
        sel = b;
        if (b) b.classList.add("is-sel");
      };
      const empties = () => stage.querySelectorAll("button.br-cell[data-cell]");
      empties().forEach((b) => (b.onclick = () => select(b)));
      select(empties()[0] || null);
      stage.querySelectorAll("[data-val]").forEach(
        (b) =>
          (b.onclick = () => {
            if (!sel) return;
            const i = Number(sel.dataset.cell),
              v = Number(b.dataset.val);
            if (v === p.solution[i]) {
              grid[i] = v;
              const span = document.createElement("span");
              span.className = sel.className.replace("is-sel", "").trim() + " is-filled";
              span.setAttribute("role", "img");
              span.setAttribute("aria-label", `第 ${Math.floor(i / n) + 1} 列第 ${(i % n) + 1} 行：${name(v)}`);
              span.innerHTML = val(v);
              sel.replaceWith(span);
              const left = empties();
              if (!left.length) {
                stage.querySelectorAll("[data-val]").forEach((x) => (x.disabled = true));
                feedback(true, st.mistakes ? `完成了，錯了 ${st.mistakes} 次。` : "完成了，一次都沒錯！");
                nextBtn();
              } else select(left[0]);
            } else {
              st.mistakes++;
              sel.classList.remove("is-shake");
              void sel.offsetWidth;
              sel.classList.add("is-shake");
              const f = stage.querySelector(".br-feedback");
              f.className = "br-feedback is-no";
              f.innerHTML = `${ic("info")}<span>這一格不能放${esc(name(v))}，看看同一列、同一行和粗框裡已經有什麼。</span>`;
              if (L.Sfx) L.Sfx.play("wrong");
              if (o.auto && o.speak) o.speak(`${name(v)}已經有了，換一個試試看。`);
            }
          }),
      );
    }

    // 誰是誰：每個人點一個答案，再按「檢查」
    function showLogic(p) {
      const pick = Object.fromEntries(p.cats.map((c) => [c, new Array(p.people.length).fill(-1)]));
      let tries = 0;
      stage.innerHTML =
        askHTML(TYPE.logic.ask) +
        `<div class="br-logic-text"><p>${p.intro.map(esc).join("")}</p><ol class="br-clues">${p.clues.map((c) => `<li>${esc(c)}</li>`).join("")}</ol></div>` +
        `<div class="br-logic-table">${p.people
          .map(
            (name, pi) =>
              `<div class="br-logic-row"><b>${esc(name)}</b>${p.cats
                .map((c) => `<span class="br-logic-group" role="group" aria-label="${esc(name)}的${esc(LOGIC_CATS[c].col)}">${p.items[c].map((x, xi) => `<button type="button" class="br-chip" data-p="${pi}" data-c="${c}" data-x="${xi}" aria-pressed="false">${esc(x)}</button>`).join("")}</span>`)
                .join("")}</div>`,
          )
          .join("")}</div>` +
        `<div class="actions center"><button type="button" class="br-check" disabled>${ic("check")}檢查</button><button type="button" class="br-giveup quiet" hidden>看答案</button></div>` +
        tail;
      const check = stage.querySelector(".br-check"),
        give = stage.querySelector(".br-giveup");
      const paint = () => {
        stage.querySelectorAll(".br-chip").forEach((b) => b.setAttribute("aria-pressed", String(pick[b.dataset.c][Number(b.dataset.p)] === Number(b.dataset.x))));
        check.disabled = p.cats.some((c) => pick[c].includes(-1));
      };
      stage.querySelectorAll(".br-chip").forEach(
        (b) =>
          (b.onclick = () => {
            if (stage.dataset.done) return;
            const c = b.dataset.c,
              pi = Number(b.dataset.p),
              x = Number(b.dataset.x);
            // 同一個答案只能給一個人：給了別人就從那個人拿走
            pick[c] = pick[c].map((v, j) => (j !== pi && v === x ? -1 : v));
            pick[c][pi] = pick[c][pi] === x ? -1 : x;
            paint();
          }),
      );
      const reveal = () => {
        stage.dataset.done = "1";
        p.cats.forEach((c) => (pick[c] = p.solution[c].slice()));
        paint();
        stage.querySelectorAll(".br-chip").forEach((b) => (b.disabled = true));
        check.disabled = true;
        give.hidden = true;
      };
      check.onclick = () => {
        if (stage.dataset.done) return;
        tries++;
        const ok = p.cats.every((c) => pick[c].every((v, pi) => v === p.solution[c][pi]));
        if (ok) {
          reveal();
          feedback(true, tries === 1 ? "一次就推出來了！" : "推出來了！");
          nextBtn();
        } else {
          st.mistakes++;
          const f = stage.querySelector(".br-feedback");
          f.className = "br-feedback is-no";
          f.innerHTML = `${ic("info")}<span>還有地方不對。一條一條對對看線索。</span>`;
          if (tries >= 3) give.hidden = false;
        }
      };
      give.onclick = () => {
        st.giveUp = true;
        reveal();
        feedback(false, p.explain);
        nextBtn();
      };
    }

    // 七巧板：拖進剪影；點一下轉 90 度；平行四邊形可以翻面。
    // 放開時找最近、放得進去的格點位置（板子要整塊在剪影裡、不能和放好的板子重疊）。
    // 不一定要照出題時的拼法：全部的板子都放進剪影，就是拼好了（面積剛好相等，所以一定填滿）。
    function showTangram(p) {
      const U = 40,
        pad = 1;
      const wide = tot ? g.innerWidth > g.innerHeight : stage.clientWidth >= 640;
      // 托盤：照高矮排成幾層（寬 9 格）
      const TW = 9,
        GAP = 0.5;
      const boxes = p.start.map((s, i) => {
        const pts = tanPts(s.kind, s.rot, s.flip, 0, 0);
        const mx = Math.min(...pts.map((v) => v[0])),
          my = Math.min(...pts.map((v) => v[1]));
        return { i, s, mx, my, w: Math.max(...pts.map((v) => v[0])) - mx, h: Math.max(...pts.map((v) => v[1])) - my };
      });
      const order = boxes.slice().sort((a, b) => b.h - a.h || b.w - a.w || a.i - b.i);
      let x = 0,
        y = 0,
        rowH = 0;
      for (const b of order) {
        if (x && x + b.w > TW) {
          x = 0;
          y += rowH + GAP;
          rowH = 0;
        }
        b.x = x;
        b.y = y;
        x += b.w + GAP;
        rowH = Math.max(rowH, b.h);
      }
      const trayH = y + rowH;
      let ox, oy, tx0, ty0, VW, VH;
      if (wide) {
        const H = Math.max(p.h, trayH);
        ox = pad;
        oy = pad + Math.floor((H - p.h) / 2);
        tx0 = pad + p.w + 1.5;
        ty0 = pad + (H - trayH) / 2;
        VW = tx0 + TW + pad;
        VH = H + pad * 2;
      } else {
        const inner = Math.max(p.w, TW);
        ox = pad + Math.floor((inner - p.w) / 2);
        oy = pad;
        tx0 = pad + (inner - TW) / 2;
        ty0 = oy + p.h + 1;
        VW = inner + pad * 2;
        VH = ty0 + trayH + pad;
      }
      const slotPts = p.slots.map((s) => tanPts(s.kind, s.rot, s.flip, s.tx + ox, s.ty + oy));
      const slotQ = slotPts.map((pts) => new Set(quarters(pts)));
      const S = new Set();
      slotQ.forEach((q) => q.forEach((k) => S.add(k)));
      const tray = boxes.map((b) => {
        const home = { rot: b.s.rot, flip: b.s.flip, tx: tx0 + b.x - b.mx, ty: ty0 + b.y - b.my };
        return { i: b.i, kind: b.s.kind, ...home, home, in: false };
      });
      const P2 = (pts) => pts.map((v) => v.map((n) => f2(n * U)).join(",")).join(" ");
      const silhouette = slotPts.map((pts) => `<polygon points="${P2(pts)}" class="br-tan-shadow"/>`).join("");
      const lines = p.lines ? slotPts.map((pts) => `<polygon points="${P2(pts)}" class="br-tan-line"/>`).join("") : "";
      stage.innerHTML =
        askHTML(TYPE.tangram.ask) +
        `<div class="br-tan-wrap"><svg class="br-tan" viewBox="0 0 ${f2(VW * U)} ${f2(VH * U)}" aria-label="七巧板：把 ${p.slots.length} 塊板子放進剪影"><g class="br-tan-board">${silhouette}${lines}</g><g class="br-tan-pieces"></g></svg></div>` +
        `<div class="actions center"><button type="button" class="br-flip secondary" disabled>${ic("flip")}翻面</button><button type="button" class="br-hint quiet">${ic("bulb")}提示</button></div>` +
        tail;
      const svg = stage.querySelector(".br-tan");
      const layer = svg.querySelector(".br-tan-pieces");
      let selected = null;
      const byId = (i) => tray.find((t) => t.i === i);
      const pts = (t) => tanPts(t.kind, t.rot, t.flip, t.tx, t.ty);
      const qOf = (t) => quarters(pts(t));
      const center = (ps) => [ps.reduce((a, v) => a + v[0], 0) / ps.length, ps.reduce((a, v) => a + v[1], 0) / ps.length];
      const inCount = () => tray.filter((t) => t.in).length;
      function draw() {
        layer.innerHTML = tray
          .map((t) => `<polygon data-piece="${t.i}" class="br-tan-piece${t.in ? " is-in" : ""}${selected === t.i ? " is-sel" : ""}" fill="${TAN_COLOR[t.kind]}" points="${P2(pts(t))}" tabindex="0" role="button" aria-label="${TAN_NAME[t.kind]}${t.in ? "，放好了" : ""}"/>`)
          .join("");
        const sp = byId(selected);
        const flip = stage.querySelector(".br-flip");
        if (flip) flip.disabled = Boolean(stage.dataset.done) || !sp || sp.kind !== "P";
        svg.setAttribute("aria-label", `七巧板：${tray.length} 塊放好 ${inCount()} 塊`);
      }
      // 放開：附近（1.3 格內）找放得進去的格點位置
      function settle(t) {
        t.in = false;
        const others = new Set();
        for (const o of tray) if (o !== t && o.in) qOf(o).forEach((k) => others.add(k));
        let best = null;
        const bx = Math.round(t.tx),
          by = Math.round(t.ty);
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) {
            const nx = bx + dx,
              ny = by + dy;
            const d = Math.hypot(nx - t.tx, ny - t.ty);
            if (d > 1.3 || (best && d >= best.d)) continue;
            const q = quarters(tanPts(t.kind, t.rot, t.flip, nx, ny));
            if (q.every((k) => S.has(k) && !others.has(k))) best = { d, nx, ny };
          }
        if (best) {
          t.tx = best.nx;
          t.ty = best.ny;
          t.in = true;
        }
      }
      function solvedCheck() {
        if (stage.dataset.done || !tray.every((t) => t.in)) return;
        stage.dataset.done = "1";
        selected = null;
        draw();
        svg.classList.add("is-solved");
        stage.querySelectorAll(".br-flip, .br-hint").forEach((b) => (b.disabled = true));
        feedback(true, st.hints ? `拼好了！用了 ${st.hints} 次提示。` : "拼好了，一次提示都沒用！");
        nextBtn();
      }
      // 轉、翻：繞著板子的中心
      function turn(t, fn) {
        const c0 = center(pts(t));
        fn(t);
        const c1 = center(pts(t));
        t.tx += c0[0] - c1[0];
        t.ty += c0[1] - c1[1];
      }
      const rotate = (t) => turn(t, (x) => (x.rot = mod(x.rot + 1, 4)));
      const toSvg = (e) => {
        const m = svg.getScreenCTM();
        if (!m) return [0, 0];
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const q = pt.matrixTransform(m.inverse());
        return [q.x / U, q.y / U];
      };
      let drag = null;
      const down = (e) => {
        const el = e.target.closest && e.target.closest("[data-piece]");
        if (!el || stage.dataset.done || drag) return;
        e.preventDefault();
        const t = byId(Number(el.dataset.piece));
        const [px, py] = toSvg(e);
        drag = { t, px, py, tx: t.tx, ty: t.ty, moved: 0, id: e.pointerId };
        selected = t.i;
        tray.push(tray.splice(tray.indexOf(t), 1)[0]); // 拖的那塊放到最上面
        draw();
        try {
          svg.setPointerCapture(e.pointerId);
        } catch (_) {
          // 有的瀏覽器不支援
        }
      };
      const move = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const [px, py] = toSvg(e);
        drag.moved = Math.max(drag.moved, Math.hypot(px - drag.px, py - drag.py));
        drag.t.tx = Math.max(-1, Math.min(VW - 1, drag.tx + px - drag.px));
        drag.t.ty = Math.max(-1, Math.min(VH - 1, drag.ty + py - drag.py));
        const el = layer.querySelector(`[data-piece="${drag.t.i}"]`);
        if (el) el.setAttribute("points", P2(pts(drag.t)));
      };
      const up = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const t = drag.t;
        // 幾乎沒動：當成點一下，轉 90 度
        if (drag.moved < 0.2) {
          t.tx = drag.tx;
          t.ty = drag.ty;
          rotate(t);
        }
        drag = null;
        settle(t);
        draw();
        solvedCheck();
      };
      svg.addEventListener("pointerdown", down);
      svg.addEventListener("pointermove", move);
      svg.addEventListener("pointerup", up);
      svg.addEventListener("pointercancel", up);
      // 鍵盤：Tab 選板子，Enter 轉，方向鍵移一格，F 翻面
      svg.addEventListener("keydown", (e) => {
        const el = e.target.closest && e.target.closest("[data-piece]");
        if (!el || stage.dataset.done) return;
        const t = byId(Number(el.dataset.piece));
        const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (e.key === "Enter" || e.key === " ") rotate(t);
        else if ((e.key === "f" || e.key === "F") && t.kind === "P") turn(t, (x) => (x.flip = x.flip ? 0 : 1));
        else if (mv) {
          t.tx = Math.round(t.tx) + mv[0];
          t.ty = Math.round(t.ty) + mv[1];
        } else return;
        e.preventDefault();
        selected = t.i;
        settle(t);
        draw();
        solvedCheck();
        const again = layer.querySelector(`[data-piece="${t.i}"]`);
        if (again && !stage.dataset.done) again.focus();
      });
      stage.querySelector(".br-flip").onclick = () => {
        const t = byId(selected);
        if (!t || t.kind !== "P" || stage.dataset.done) return;
        turn(t, (x) => (x.flip = x.flip ? 0 : 1));
        settle(t);
        draw();
        solvedCheck();
      };
      // 提示：把一塊放到出題時的位置（擋住那個位置的板子先拿回托盤）
      stage.querySelector(".br-hint").onclick = () => {
        if (stage.dataset.done) return;
        const keyOf = (q) => [...q].sort().join(" ");
        const exact = new Set(tray.filter((t) => t.in).map((t) => keyOf(new Set(qOf(t)))));
        const j = slotQ.findIndex((q) => !exact.has(keyOf(q)));
        if (j < 0) return;
        const s = p.slots[j];
        for (const t of tray) if (t.in && qOf(t).some((k) => slotQ[j].has(k))) Object.assign(t, t.home, { in: false });
        const onSlot = (t) => t.in && exact.has(keyOf(new Set(qOf(t))));
        const t = tray.find((x) => !x.in && x.kind === s.kind) || tray.find((x) => x.kind === s.kind && !onSlot(x));
        if (!t) return;
        st.hints++;
        st.mistakes++;
        Object.assign(t, { rot: s.rot, flip: s.flip, tx: s.tx + ox, ty: s.ty + oy, in: true });
        selected = t.i;
        draw();
        solvedCheck();
      };
      draw();
    }

    // 值得高興的事：都照這一局真的發生的說（js/joy.js）
    function glad(stars, res) {
      if (!L.Joy) return "";
      const list = [];
      const add = (id, text) => list.push({ id, word: "", text, tell: `「${T.name}」${text}` });
      if (total > 1) {
        if (st.right === total) add("perfect", `${total} 題全部答對`);
        else if (st.best >= 3) add("streak", `連續答對 ${st.best} 題`);
        else if (total - st.right >= 2) add("finish", `錯了 ${total - st.right} 題，還是一路做到最後`);
      } else if (stars && !st.mistakes && !st.hints) add("perfect", "一次都沒錯");
      else if (stars && st.mistakes) add("finish", `錯了 ${st.mistakes} 次，還是完成了`);
      if (res && res.opened) add("mastered", `第 ${res.opened} 關打開了`);
      return L.Joy.glad(list, { ask: HOW[o.type] });
    }
    function end() {
      if (st.over) return;
      const seconds = Math.round((Date.now() - st.t0) / 1000);
      const stars = starsFor(o.type, { right: st.right, total, mistakes: st.mistakes, giveUp: st.giveUp });
      let res = null;
      try {
        res = o.onDone ? o.onDone({ stars, seconds, right: st.right, total, mistakes: st.mistakes }) : null;
      } catch (e) {
        res = { error: e.message };
      }
      const starRow = `<p class="br-stars" aria-label="${stars} 顆星">${range(3)
        .map((i) => `<span class="${i < stars ? "on" : ""}">${ic("star")}</span>`)
        .join("")}</p>`;
      const score =
        total > 1
          ? `答對 <b>${st.right}</b> / ${total} 題`
          : o.type === "tangram"
            ? st.hints
              ? `用了 ${st.hints} 次提示`
              : "沒有用提示"
            : st.giveUp
              ? "看了答案"
              : st.mistakes
                ? `錯了 ${st.mistakes} 次`
                : "一次都沒錯";
      if (tot) return void tot.end({ stars, seconds, right: st.right, total, mistakes: st.mistakes, level, opened: res && res.opened });
      const title = stars === 3 ? (total > 1 && st.right === total ? "全部答對！" : "三顆星！") : stars ? "過關了！" : "再試一次吧";
      if (L.Sfx && stars) L.Sfx.play("done");
      const opened = res && res.opened ? `<p class="br-open">${ic("unlock")}第 ${res.opened} 關打開了！</p>` : "";
      const restNote = res && res.rest ? `<div class="tip br-rest"><p><b>今天動腦 15 分鐘了。</b>起來喝口水、伸伸懶腰，眼睛看看遠的地方，再回去讀書吧！</p></div>` : "";
      const err = res && res.error ? `<p class="error">${esc(res.error)}</p>` : "";
      const open = o.open ? o.open() : level;
      const nextLevel = level < max && level + 1 <= open ? `<a class="button" href="${o.back || "#brain"}/${o.type}/${level + 1}">下一關 ${ic("arrow")}</a>` : "";
      stage.innerHTML = `<div class="gm-end br-end"><div class="gm-end-hero">${L.Joy || !L.Art ? "" : L.Art.mascot(stars === 3 ? "cheer" : stars ? "proud" : "think")}<h2 id="br-end-title" tabindex="-1">${title}</h2>${starRow}<p class="gm-end-score">${score}</p>${opened}</div>${glad(stars, res)}${restNote}${err}<div class="actions center"><button type="button" class="big br-again">${ic("refresh")}再玩一次</button>${nextLevel}<a class="button secondary" href="${o.back || "#brain"}">玩別的</a></div></div>`;
      const metaBox = host.querySelector("#br-meta");
      if (metaBox) metaBox.innerHTML = "";
      stage.querySelector(".br-again").onclick = () => play(host, { ...o, seed: o.seed + "+" });
      const h = stage.querySelector("#br-end-title");
      if (h) h.focus({ preventScroll: true });
      if (stars === 3 && o.party) o.party(stage.querySelector(".gm-end-hero"));
    }

    show();
    return api;
  }

  L.Brain = {
    CATS,
    TYPES,
    TYPE,
    IDS,
    MAX_LEVEL,
    LEVELS,
    levelsOf,
    REST_SEC,
    gen,
    round,
    starsFor,
    opened,
    starsAt,
    starTotal,
    todaySec,
    finish,
    upgrade,
    validateStore,
    art,
    play,
    stop,
    current: () => active,
    // 給測試用
    _: { rng, tile, rotations, figClass, figSig, figFlip, figRot, countSolutions, clueHolds, logicWorlds, tanPts, quarters, tanKey, sameItem, itemKey, SEQ_RULES, MAT_RULES, NUM_RULES, NUM_LEVELS, matrixFits, boxOf, canPut, looks, pickNext, newRound, PIECES, ROT, TAN_LEVELS, CODE, RECALL, SUDOKU, LOGIC },
  };
})(typeof window !== "undefined" ? window : globalThis);
