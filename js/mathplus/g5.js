// 五年級：多位小數、最小公倍數、體積、容積、表面積、分數乘法、小數乘法、除以整數、百分率、時間乘除、大單位
(function () {
  "use strict";
  const { add, ri, pick, shuf, seq, rep, sum, com, gcd, INK, G, Y, B, C, P, W, GL, GY, r, c, l, p, t, tf, key, tap, grab, as, svg, F, mix, eq, fx, N, NS, FR, CH, near, step, range, sel, btn, glide, S3, pic3 } = MP;
  const lcm = (a, b) => (a * b) / gcd(a, b);

  // ---------- 多位小數和十進位 ----------
  const PLC = ["千", "百", "十", "個", "十分", "百分", "千分"];
  add("g5-decimal", {
    init: () => ({ d: "253", e: 0 }), h: 300,
    tools: (s) => [btn("× 10", (q) => q.e++, s.e >= 1), btn("÷ 10", (q) => q.e--, s.e <= -3), btn("× 100", (q) => (q.e += 2), s.e >= 0), btn("÷ 100", (q) => (q.e -= 2), s.e <= -2), btn("換一個數", (q) => { q.d = String(ri(101, 989)); q.e = ri(-3, 0); })],
    draw: (s) => { const w = 88, x = (i) => 12 + i * w, first = 3 - (s.d.length - 1) - s.e; return as("tray:12,20,616,220,#fbf4e4,7,1", "") + PLC.map((n, i) => r(x(i), 20, w, 220, i % 2 ? W : GL, 'stroke-width="1.6" data-h="0"') + t(x(i) + w / 2, 48, `${n}位`, 21) + (i > 3 && i < first ? t(x(i) + w / 2, 150, 0, 54, 'class="mp-num" opacity=".35"') : i === 3 && first > 3 ? t(x(i) + w / 2, 150, 0, 54, 'class="mp-num" opacity=".35"') : i > first + s.d.length - 1 && i <= 3 ? t(x(i) + w / 2, 150, 0, 54, 'class="mp-num" opacity=".35"') : "")).join("") + s.d.split("").map((v, i) => key("d" + i, as(`tile:${x(first + i) + 9},108,70,84,,8`, "") + t(x(first + i) + w / 2, 150, v, 62, 'class="mp-num"'))).join("") + as(`knob:${x(4)},180,8,#d2522e`, c(x(4), 176, 7, "#d2522e")) + t(320, 274, "數字一起往左移一位，就是 10 倍", 23); },
    read: (s) => { const v = Number(s.d) * 10 ** s.e, dd = s.d.split(""), first = 3 - (s.d.length - 1) - s.e; return `<h2>這個數是</h2>${eq(fx(v, 3))}<p>${dd.map((x, i) => (x === "0" ? "" : `${x} 在${PLC[first + i]}位，是 ${x} 個 ${fx(10 ** (3 - first - i), 3)}`)).filter(Boolean).join("；")}。</p><p>每往左一位大 10 倍，每往右一位變成 ${F(1, 10)}。小數點後面依序是十分位、百分位、千分位。</p>`; },
    task: () => { const e = ri(-3, 1); return { t: `把數字移到${e === 1 ? "千" : e === 0 ? "百" : e === -1 ? "十" : e === -2 ? "個" : "十分"}位開頭。`, ok: (s) => s.e === e }; },
    quiz: [
      () => { const v = ri(1001, 9998), i = ri(1, 3), d = String(v); return { k: "在哪一位", q: `${fx(v / 1000, 3).padEnd(5, "0")} 裡面，從左邊數第 ${i + 1} 個數字「${d[i]}」在哪一位？`, a: CH(["", "十分位", "百分位", "千分位"][i], ["十分位", "百分位", "千分位", "個位"]), w: `小數點後第 1、2、3 位是十分位、百分位、千分位。`, d: { v, i, d } }; },
      () => { const a = ri(1, 9), b = ri(0, 9), d = ri(1, 9); return { k: "合起來是多少", q: `${a} 個 0.1、${b} 個 0.01 和 ${d} 個 0.001 合起來是多少？`, a: N((a * 100 + b * 10 + d) / 1000), w: `就是 0.${a}${b}${d}。`, d: { a, b, d } }; },
      () => { const v = ri(12, 985), k = pick([10, 100]), up = Math.random() < 0.5, base = v / 100; return { k: "十倍和十分之一", q: `${fx(base)} ${up ? "×" : "÷"} ${k} ＝？`, a: N(+(up ? base * k : base / k).toFixed(4)), w: `${up ? "乘" : "除以"} ${k}，每個數字往${up ? "左" : "右"}移 ${k === 10 ? 1 : 2} 位，是 ${fx(up ? base * k : base / k)}。`, d: { v, k, up, base } }; },
      () => { const a = ri(1105, 8950), b = pick([ri(15, 98) * 10, ri(105, 990)]), op = Math.random() < 0.5; const v = op ? a + b : a - b; return { k: "加減", q: `${fx(a / 1000)} ${op ? "＋" : "−"} ${fx(b / 1000)} ＝？`, a: N(v / 1000), w: `小數點對齊再算：${(a / 1000).toFixed(3)} ${op ? "＋" : "−"} ${(b / 1000).toFixed(3)} ＝ ${(v / 1000).toFixed(3)}。`, d: { a, b, op, v } }; },
      () => { const v = ri(11, 98) / 100, L = [v, v + 0.005, v - 0.004, +(v + 0.05).toFixed(3)].map((x) => +x.toFixed(3)), m = Math.min(...L); return { k: "比大小", q: "哪一個數最小？", a: CH(fx(m), L.filter((x) => x !== m).map((x) => fx(x))), w: `從最高位開始比，最小的是 ${fx(m)}。`, d: { v, L, m } }; },
    ],
  });

  // ---------- 最小公倍數 ----------
  add("g5-lcm", {
    init: () => ({ a: 4, b: 6, n: 0, m: "jump" }), h: 340,
    fix: (s) => { if (s.a === s.b) s.b = s.b === 9 ? 8 : s.b + 1; },
    tools: (s) => { const z = (x) => Object.assign(x, { after: (q) => (q.n = 0) }); return [sel("m", "", [["jump", "兩個人一起跳"], ["list", "列出倍數"], ["tile", "拼成正方形"]]), z(step("a", "甲", 2, 9)), z(step("b", "乙", 2, 9)), ...(s.m === "tile" ? [btn("再多一排", (q) => (q.n = Math.min(lcm(q.a, q.b) / Math.min(q.a, q.b), q.n + 1)))] : [btn("再往前", (q) => (q.n = Math.min(lcm(q.a, q.b) * (lcm(q.a, q.b) > 36 ? 1 : 2), q.n + 1))), btn("走到相遇", (q) => (q.n = lcm(q.a, q.b)))]), btn("重來", (q) => (q.n = 0))]; },
    draw: (s) => {
      const L = lcm(s.a, s.b);
      if (s.m === "jump") { const max = L > 36 ? L : L * 2, x = (v) => 24 + (v / max) * 592, arcs = (k, y, f, up) => rep(Math.floor(s.n / k), (i) => { const a = x(i * k), b = x((i + 1) * k); return p(`M${a} ${y}Q${(a + b) / 2} ${y + (up ? -1 : 1) * Math.min(90, (b - a) * 0.9 + 20)} ${b} ${y}`, "none", `stroke="${f}" stroke-width="4"`); }) + rep(Math.floor(s.n / k) + 1, (i) => as(`counter:${x(i * k)},${y + (up ? -5 : 5)},7,${f}`, c(x(i * k), y, 7, f))); return as("strip:12,170,628,170,30,#d9c39a,3", l(20, 170, 620, 170)) + arcs(s.a, 170, "#d2522e", true) + arcs(s.b, 170, "#287765", false) + rep(Math.floor(s.n / L), (i) => as(`counter:${x((i + 1) * L)},170,14,#f0bf45`, c(x((i + 1) * L), 170, 15, Y)) + t(x((i + 1) * L), 310, (i + 1) * L, 28)) + t(320, 26, `甲每次 ${s.a} 格，乙每次 ${s.b} 格，走了 ${s.n} 格`, 23) + as("none", key("ptr", p(`M${x(s.n)} 215l-10 20h20Z`, INK))) + key("ka", as(`figure:kidA,${x(s.n - (s.n % s.a))},126,17`, "")) + key("kb", as(`figure:kidB,${x(s.n - (s.n % s.b))},187,17`, "")); }
      if (s.m === "list") { const row = (k, y, f) => { const n = Math.min(9, Math.max(0, Math.floor(s.n / k))); return t(60, y, `${k} 的倍數`, 21) + rep(n, (i) => { const v = (i + 1) * k; return c(155 + i * 55, y, 25, v % L === 0 ? Y : f, 'data-mat="paint" data-h="9"') + t(155 + i * 55, y + 1, v, 22); }); }; return row(s.a, 90, "#f5c9ba") + row(s.b, 190, "#c4e0d2") + t(320, 290, "黃色是兩邊都有的，叫做公倍數", 24); }
      const big = Math.max(s.a, s.b), sm = Math.min(s.a, s.b), n = s.n + 1, u = Math.min(300 / L, 300 / (n * sm)), rows = n, across = L / big; return rep(rows, (j) => rep(across, (i) => r(170 + i * big * u, 14 + j * sm * u, big * u, sm * u, n * sm === L ? Y : (i + j) % 2 ? G : B, 'stroke-width="1.6" data-mat="plastic" data-h="6"'))) + r(170, 14, L * u, L * u, "none", 'stroke-dasharray="7 6"') + t(85, 160, n * sm === L ? "正方形！" : "還不是", 25) + t(85, 196, `高 ${n * sm}`, 22) + t(85, 226, `寬 ${L}`, 22);
    },
    read: (s) => { const L = lcm(s.a, s.b); return `<h2>${s.a} 和 ${s.b} 的最小公倍數</h2>${(s.m === "tile" ? (s.n + 1) * Math.min(s.a, s.b) >= L : s.n >= L) ? eq(`最小公倍數是 ${L}`) : "<p>往前走，看看第一次在哪裡碰到。</p>"}<p>${{ jump: "兩個人同時從 0 出發，第一次踩到同一格，就是最小公倍數。以後每走這麼多格，又會再碰到一次。", list: `先寫 ${s.a} 的倍數，再寫 ${s.b} 的倍數，兩邊都有的就是公倍數，其中最小的就是最小公倍數。`, tile: `用長 ${Math.max(s.a, s.b)}、寬 ${Math.min(s.a, s.b)} 的磁磚拼正方形，最小的正方形邊長就是最小公倍數。` }[s.m]}</p><p>「公倍數」可以有很多個：${L}、${L * 2}、${L * 3}……，最小的只有一個。</p>`; },
    task: () => { let a, b; do { a = ri(2, 9); b = ri(2, 9); } while (a === b); const L = lcm(a, b); return { t: `甲每次跳 ${a} 格、乙每次跳 ${b} 格，找出第一次相遇的地方。`, ok: (s) => s.m !== "tile" && ((s.a === a && s.b === b) || (s.a === b && s.b === a)) && s.n >= L }; },
    quiz: [
      () => { let a, b; do { a = ri(3, 12); b = ri(3, 12); } while (a === b || lcm(a, b) > 90); const L = lcm(a, b); return { k: "找最小公倍數", q: `${a} 和 ${b} 的最小公倍數是多少？`, a: N(L), w: `${Math.max(a, b)} 的倍數：${seq(L / Math.max(a, b), (i) => Math.max(a, b) * (i + 1)).join("、")}。其中第一個也是 ${Math.min(a, b)} 的倍數的是 ${L}。`, d: { a, b, L } }; },
      () => { let a, b; do { a = ri(2, 8); b = ri(2, 8); } while (a === b || lcm(a, b) > 24); const L = lcm(a, b), k = ri(2, 4); return { k: "公倍數", q: `下面哪一個數是 ${a} 和 ${b} 的公倍數？`, a: CH(L * k, [L * k + a, L * k + b, L * k - 1, L * k + 1].filter((x) => x % L)), w: `最小公倍數是 ${L}，公倍數是 ${L} 的倍數，${L} × ${k} ＝ ${L * k}。`, d: { a, b, L, k } }; },
      () => { let a, b; do { a = pick([6, 8, 9, 10, 12, 15]); b = pick([6, 8, 9, 10, 12, 15, 20]); } while (a === b); const L = lcm(a, b), s0 = pick([6, 7, 8]); return { k: "下一次同時", q: `紅線公車每 ${a} 分鐘開一班，藍線每 ${b} 分鐘開一班，兩班車在 ${s0} 點整同時開。再過幾分鐘會再同時開？`, a: N(L, "分鐘"), w: `找 ${a} 和 ${b} 的最小公倍數，是 ${L}。`, d: { a, b, L, s0 } }; },
      () => { let a, b; do { a = ri(4, 12); b = ri(3, 10); } while (a <= b || lcm(a, b) > 72); const L = lcm(a, b); return { k: "拼正方形", q: `用長 ${a} 公分、寬 ${b} 公分的長方形紙，方向都一樣，拼成最小的正方形，邊長是幾公分？`, a: N(L, "公分"), w: `邊長要是 ${a} 的倍數，也要是 ${b} 的倍數，最小是 ${L}。`, d: { a, b, L } }; },
      () => { let a, b; do { a = ri(3, 8); b = ri(3, 8); } while (a === b || lcm(a, b) > 40 || lcm(a, b) < 12); const L = lcm(a, b), m = ri(1, Math.min(a, b) - 1), k = 1; return { k: "都剩一樣多", q: `一盒糖，每 ${a} 顆一數剩 ${m} 顆，每 ${b} 顆一數也剩 ${m} 顆。這盒糖最少有幾顆？（比 ${Math.max(a, b)} 顆多）`, a: N(L * k + m, "顆"), w: `拿掉 ${m} 顆就剛好是 ${a} 和 ${b} 的公倍數。最小公倍數 ${L}，${L} ＋ ${m} ＝ ${L + m}。`, d: { a, b, L, m, k } }; },
    ],
  });

  // ---------- 長方體的體積 ----------
  const LAY = [Y, G, B, C, P, GL];
  const dims = (o, a, b, h) => [S3.label([a / 2, -0.35, 0], `長 ${a}`), S3.label([a + 0.35, b / 2, 0], `寬 ${b}`), S3.label([-0.35, 0, h / 2], `高 ${h}`)];
  add("g5-volume", {
    init: () => ({ a: 5, b: 3, h: 4, z: 1, gap: 0 }), view: { ratio: 0.62 },
    fix: (s) => { s.z = Math.min(s.z, s.h); },
    tools: (s) => [step("a", "長", 1, 6), step("b", "寬", 1, 5), step("h", "高", 1, 6), btn("再疊一層", (q) => q.z++, s.z >= s.h), btn("疊滿", (q) => (q.z = q.h), s.z >= s.h), btn(s.gap ? "合起來" : "一層一層分開", (q, d) => glide(q, "gap", q.gap ? 0 : 1, d, 600)), btn("只留一層", (q) => (q.z = 1))],
    scene: (s) => { const L = MP.box3(s.a, s.b, s.z); return [...L.map((q) => ({ k: "box", id: "c" + q.join("_"), p: [q[0] + 0.5, q[1] + 0.5, q[2] * (1 + s.gap * 0.8) + 0.5], s: [0.97, 0.97, 0.97], c: LAY[q[2] % 6], e: 0.07, drop: 2 })), ...(s.gap ? [] : [...S3.prism("w", S3.rect(0, 0, s.a, s.b), s.h).filter((o) => o.k === "line"), ...dims(s, s.a, s.b, s.h)])]; },
    read: (s) => { const v = s.a * s.b * s.h; return `<h2>可以裝幾塊？</h2>${s.z >= s.h ? eq(`${s.a} × ${s.b} × ${s.h} ＝ ${v} 立方公分`) : eq(`${s.z} 層有 ${s.a * s.b * s.z} 塊`)}<p>一層有 ${s.a} × ${s.b} ＝ ${s.a * s.b} 塊，${s.h} 層是 ${s.a * s.b} × ${s.h} ＝ ${v} 塊。</p><p>長方體體積 ＝ 長 × 寬 × 高。長、寬、高一樣的是正方體，體積 ＝ 邊長 × 邊長 × 邊長。</p>`; },
    task: () => { const a = ri(2, 6), b = ri(2, 5), h = ri(2, 6), v = a * b * h; return { t: `疊出體積剛好 ${v} 立方公分的長方體，要疊滿。`, ok: (s) => s.a * s.b * s.h === v && s.z === s.h }; },
    quiz: [
      () => { const a = ri(4, 15), b = ri(3, 10), h = ri(3, 12); return { k: "長方體", q: `長方體長 ${a} 公分、寬 ${b} 公分、高 ${h} 公分，體積是多少？`, v: pic3([...S3.block("a", 0, 0, 0, a / 3, b / 3, h / 3), S3.label([a / 6, -0.4, 0], `${a}`), S3.label([a / 3 + 0.4, b / 6, 0], `${b}`), S3.label([-0.4, 0, h / 6], `${h}`)]), a: N(a * b * h, "立方公分"), w: `${a} × ${b} × ${h} ＝ ${a * b * h}。`, d: { a, b, h } }; },
      () => { const a = ri(3, 12); return { k: "正方體", q: `正方體的邊長是 ${a} 公分，體積是多少？`, a: N(a ** 3, "立方公分"), w: `${a} × ${a} × ${a} ＝ ${a ** 3}。`, d: { a } }; },
      () => { const a = ri(4, 12), b = ri(3, 8), h = ri(2, 9); return { k: "倒回去算高", q: `長方體的體積是 ${a * b * h} 立方公分，長 ${a} 公分、寬 ${b} 公分，高是幾公分？`, a: N(h, "公分"), w: `一層是 ${a} × ${b} ＝ ${a * b}，${a * b * h} ÷ ${a * b} ＝ ${h}。`, d: { a, b, h } }; },
      () => { const a = ri(5, 8), b = ri(2, 4), h = ri(4, 6), x = ri(2, a - 2), z = ri(1, h - 2); return { k: "切掉一塊", q: `這個形體是大長方體切掉一塊，長 ${a}、寬 ${b}、高 ${h}，右上方切掉長 ${a - x}、高 ${h - z}（單位都是公分）。體積是多少？`, v: pic3([...S3.block("a", 0, 0, 0, x, b, h, { base: G }), ...S3.block("b", x, 0, 0, a - x, b, z, { base: G })]), a: N(a * b * h - (a - x) * b * (h - z), "立方公分"), w: `大長方體 ${a * b * h}，切掉 ${(a - x) * b * (h - z)}，剩 ${a * b * h - (a - x) * b * (h - z)}。`, d: { a, b, h, x, z } }; },
      () => { const v = pick([1, 2, 3, 5, 8]); return Math.random() < 0.5 ? { k: "立方公尺", q: `${v} 立方公尺是幾立方公分？`, a: N(v * 1e6, "立方公分"), w: `1 立方公尺是 100 × 100 × 100 ＝ 1000000 立方公分。`, d: { v } } : { k: "變成幾倍", q: `正方體的邊長變成 ${v === 1 ? 2 : Math.min(v, 5)} 倍，體積變成幾倍？`, a: N((v === 1 ? 2 : Math.min(v, 5)) ** 3, "倍"), w: `長、寬、高都變成 ${v === 1 ? 2 : Math.min(v, 5)} 倍，要乘三次。`, d: { v } }; },
    ],
  });

  // ---------- 容積 ----------
  const tank = (a, b, h, w, stone) => [...S3.block("t", 0, 0, 0, a, b, h, { op: 0.16, side: "#bfe0ea", base: "#bfe0ea", w: 0.03 }), ...(w > 0.01 ? [{ k: "box", id: "wa", p: [a / 2, b / 2, w / 2], s: [a - 0.05, b - 0.05, w], c: "#4fb0d4", o: 0.62, e: 0.01, order: 2 }] : []), ...(stone || [])];
  add("g5-capacity", {
    init: () => ({ a: 5, b: 4, h: 5, w: 3, s: 0 }), view: { ratio: 0.62, el: 0.36 },
    fix: (s) => { s.w = Math.min(s.w, s.h); },
    tools: (s) => [range("w", "水深", 0, s.h, 0.5, (v) => `${v} 公分`), step("a", "內部長", 3, 7), step("b", "內部寬", 3, 6), btn(s.s ? "拿出石頭" : "放進石頭", (q) => (q.s = q.s ? 0 : 1))],
    scene: (s) => { const up = s.s ? 8 / (s.a * s.b) : 0; return [...tank(s.a, s.b, s.h, Math.min(s.h, s.w + (s.w >= 2 ? up : 0)), s.s ? [{ k: "box", id: "st", p: [s.a / 2, s.b / 2, 1], s: [2, 2, 2], c: "#8d8577", e: 0.35, drop: 5 }] : []), S3.label([s.a / 2, -0.4, 0], `長 ${s.a}`), S3.label([s.a + 0.4, s.b / 2, 0], `寬 ${s.b}`), S3.label([-0.45, 0, s.h / 2], `高 ${s.h}`)]; },
    read: (s) => { const v = s.a * s.b * s.w, up = s.s && s.w >= 2 ? 8 / (s.a * s.b) : 0; return `<h2>水有多少？</h2>${eq(`${s.a} × ${s.b} × ${fx(s.w)} ＝ ${fx(v)} 立方公分<br>＝ ${fx(v)} 毫升`)}<p>裝滿可以裝 ${s.a * s.b * s.h} 毫升，這就是容積。容積要用容器「裡面」的長、寬、高來算。</p><p>1 立方公分的水剛好是 1 毫升，1000 立方公分是 1 公升。</p>${s.s ? `<p>${s.w >= 2 ? `石頭完全沉進水裡，水面上升 ${fx(up, 2)} 公分。上升的水的體積 ${s.a} × ${s.b} × ${fx(up, 2)} ＝ 8，就是石頭的體積。` : "水太淺，石頭沒有完全泡進水裡，水深調到 2 公分以上再看。"}</p>` : ""}`; },
    task: () => { const a = ri(3, 7), b = ri(3, 6), w = ri(2, 5); return Math.random() < 0.6 ? { t: `讓水箱裡的水剛好是 ${a * b * w} 毫升。`, ok: (s) => s.a * s.b * s.w === a * b * w } : { t: "水深 2 公分以上，放進石頭，看看水面上升多少。", ok: (s) => s.s && s.w >= 2 }; },
    quiz: [
      () => { const a = ri(10, 40), b = ri(10, 30), h = ri(10, 30); return { k: "容積", q: `水箱內部長 ${a} 公分、寬 ${b} 公分、高 ${h} 公分，容積是幾立方公分？`, a: N(a * b * h, "立方公分"), w: `${a} × ${b} × ${h} ＝ ${a * b * h}。`, d: { a, b, h } }; },
      () => { const a = ri(12, 30), b = ri(10, 20), h = ri(8, 20), d = pick([1, 2]); return { k: "扣掉厚度", q: `木盒外面長 ${a + 2 * d} 公分、寬 ${b + 2 * d} 公分、高 ${h + d} 公分，木板厚 ${d} 公分，沒有蓋子。容積是幾立方公分？`, a: N(a * b * h, "立方公分"), w: `左右都有木板，長和寬各減 ${2 * d}；沒有蓋子，高只減 ${d}：${a} × ${b} × ${h} ＝ ${a * b * h}。`, d: { a, b, h, d } }; },
      () => { const v = ri(2, 25), b = pick([0, 250, 500]); return { k: "換成公升", q: `${v * 1000 + b} 立方公分的水是幾公升？`, a: N(v + b / 1000, "公升"), w: `1000 立方公分是 1 公升，${v * 1000 + b} ÷ 1000 ＝ ${fx(v + b / 1000)}。`, d: { v, b } }; },
      () => { const a = ri(10, 25), b = ri(8, 20), u = ri(2, 6); return { k: "沉下去的石頭", q: `水箱內部長 ${a} 公分、寬 ${b} 公分。石頭完全沉入水中，水面上升 ${u} 公分，水沒有滿出來。石頭的體積是幾立方公分？`, v: pic3(tank(4, 3, 3.4, 2.4, [{ k: "box", id: "s", p: [2, 1.5, 0.7], s: [1.4, 1.4, 1.4], c: "#8d8577", e: 0.3 }]), { el: 0.3 }), a: N(a * b * u, "立方公分"), w: `上升的水的體積就是石頭的體積：${a} × ${b} × ${u} ＝ ${a * b * u}。`, d: { a, b, u } }; },
      () => { const a = ri(10, 30), b = ri(10, 20), w = ri(5, 15); return { k: "水有多深", q: `水箱內部長 ${a} 公分、寬 ${b} 公分，倒進 ${a * b * w} 毫升的水，水深幾公分？`, a: N(w, "公分"), w: `${a * b * w} 毫升是 ${a * b * w} 立方公分，${a * b * w} ÷ (${a} × ${b}) ＝ ${w}。`, d: { a, b, w } }; },
    ],
  });

  // ---------- 表面積 ----------
  const FC = { 上: Y, 下: Y, 前: G, 後: G, 左: B, 右: B };
  add("g5-surface", {
    init: () => ({ a: 4, b: 2, h: 3, f: 1, on: "" }), view: { ratio: 0.62, el: 0.72 },
    tools: (s) => [btn(s.f > 0.5 ? "攤開" : "摺起來", (q, d) => glide(q, "f", q.f > 0.5 ? 0 : 1, d, 1300)), range("f", "慢慢摺", 0, 1, 0.01, (v) => (v > 0.99 ? "盒子" : v < 0.01 ? "攤平" : "")), step("a", "長", 1, 6), step("b", "寬", 1, 5), step("h", "高", 1, 5)],
    act: { tap: (s, n) => (s.on = s.on === n ? "" : n) },
    scene: (s) => S3.net(s.a, s.b, s.h, s.f, ["上", "下", "前", "後", "左", "右"].map((n) => (s.on && FC[n] === FC[s.on] ? "#e8967a" : FC[n]))),
    read: (s) => { const x = s.a * s.b, y = s.a * s.h, z = s.b * s.h, one = { 上: ["上面、下面", "長 × 寬", s.a, s.b], 前: ["前面、後面", "長 × 高", s.a, s.h], 左: ["左面、右面", "寬 × 高", s.b, s.h] }[{ 下: "上", 後: "前", 右: "左" }[s.on] || s.on]; return `<h2>包起來要多大的紙？</h2>${eq(`(${x} ＋ ${y} ＋ ${z}) × 2 ＝ ${2 * (x + y + z)} 平方公分`)}<p>6 個面分成 3 組，對面的兩個一樣大：<br>上下 ${s.a} × ${s.b} ＝ ${x}<br>前後 ${s.a} × ${s.h} ＝ ${y}<br>左右 ${s.b} × ${s.h} ＝ ${z}</p><p>${one ? `你點的是${one[0]}：${one[1]} ＝ ${one[2]} × ${one[3]} ＝ ${one[2] * one[3]}，兩個是 ${one[2] * one[3] * 2}。` : "點一個面，看看哪一面和它一樣大。"}</p>`; },
    task: () => { if (Math.random() < 0.4) return { t: "把盒子完全攤開，數一數有幾個面。", ok: (s) => s.f < 0.01 }; const a = ri(2, 5), b = ri(1, 4), h = ri(2, 5), v = 2 * (a * b + a * h + b * h); return { t: `做出表面積 ${v} 平方公分的盒子。`, ok: (s) => 2 * (s.a * s.b + s.a * s.h + s.b * s.h) === v }; },
    quiz: [
      () => { const a = ri(5, 12), b = ri(3, 9), h = ri(3, 10); return { k: "長方體", q: `長方體長 ${a} 公分、寬 ${b} 公分、高 ${h} 公分，表面積是多少？`, v: pic3([...S3.block("a", 0, 0, 0, a / 3, b / 3, h / 3), S3.label([a / 6, -0.4, 0], `${a}`), S3.label([a / 3 + 0.4, b / 6, 0], `${b}`), S3.label([-0.4, 0, h / 6], `${h}`)]), a: N(2 * (a * b + a * h + b * h), "平方公分"), w: `(${a * b} ＋ ${a * h} ＋ ${b * h}) × 2 ＝ ${2 * (a * b + a * h + b * h)}。`, d: { a, b, h } }; },
      () => { const a = ri(3, 12); return { k: "正方體", q: `正方體的邊長是 ${a} 公分，表面積是多少？`, a: N(6 * a * a, "平方公分"), w: `一面 ${a} × ${a} ＝ ${a * a}，6 面是 ${6 * a * a}。`, d: { a } }; },
      () => { const a = ri(6, 15), b = ri(5, 12), h = ri(4, 10); return { k: "沒有蓋子", q: `做一個沒有蓋子的紙盒，長 ${a} 公分、寬 ${b} 公分、高 ${h} 公分，要用幾平方公分的紙？（不算黏貼的地方）`, a: N(a * b + 2 * (a * h + b * h), "平方公分"), w: `只有 5 個面：底面 ${a * b}，四周 ${2 * (a * h + b * h)}，一共 ${a * b + 2 * (a * h + b * h)}。`, d: { a, b, h } }; },
      () => {
        const a = pick([3, 4]), b = 2, h = pick([1, 1.5]), u = 17, base = { 下: [0, 0, a, b], 前: [0, b, a, h], 後: [0, -h, a, h], 左: [-h, 0, h, b], 右: [a, 0, h, b], 上: [0, -h - b, a, b] };
        const draw = (o) => { const L = Object.values(o), x0 = Math.min(...L.map((q) => q[0])), y0 = Math.min(...L.map((q) => q[1])), w = Math.max(...L.map((q) => q[0] + q[2])) - x0, k = Math.max(...L.map((q) => q[1] + q[3])) - y0; return svg(L.map((q) => r(80 - (w * u) / 2 + (q[0] - x0) * u, 72 - (k * u) / 2 + (q[1] - y0) * u, q[2] * u, q[3] * u, q[2] * q[3] === a * b ? Y : q[2] === a ? G : B)).join(""), 144, 160); };
        const { 右: _r, ...five } = base;
        const good = pick([base, { ...base, 右: [a, -h - b, h, b] }, { ...base, 左: [-h, -h - b, h, b] }]);
        return { k: "展開圖", q: "哪一張圖可以摺成一個長方體盒子？", a: CH(draw(good), shuf([draw(five), draw({ ...base, 右: [-h, -h - b, h, b] }), draw({ ...base, 上: [0, -2 * h, a, h] })]), { pics: true }), w: "要剛好 6 個面，對面的兩個一樣大；摺起來不能有兩片疊在一起，也不能有一面空著。", d: { a, b, h, u, base, _r, five, good } };
      },
      () => { const a = ri(3, 8); return { k: "黏在一起", q: `兩個邊長 ${a} 公分的正方體黏成一個長方體，表面積是多少？`, v: pic3([...S3.block("a", 0, 0, 0, 1.6, 1.6, 1.6), ...S3.block("b", 1.6, 0, 0, 1.6, 1.6, 1.6, { side: B })]), a: N(10 * a * a, "平方公分"), w: `原來一共 12 個面，黏起來少了 2 個，剩 10 個面：${a * a} × 10 ＝ ${10 * a * a}。`, d: { a } }; },
    ],
  });

  // ---------- 分數乘法 ----------
  add("g5-fraction-times", {
    init: () => ({ a: 2, b: 3, n: 3, d: 4, m: 2 }), h: 350,
    fix: (s) => { s.a = Math.min(s.a, s.b); s.n = Math.min(s.n, s.d); },
    tools: (s) => [step("b", "直的切成", 2, 6), step("a", "取", 1, s.b), step("d", "橫的切成", 2, 6), step("n", "取", 1, s.d), sel("m", "", [[1, "先看第一個"], [2, "再取一部分"]])],
    draw: (s) => { const X = 170, w = 300, y = 20; const kk = s.m > 1 ? s.d : 1; return as(`tray:${X},${y},${w},${w},#fbf4e4`, "") + rep(s.b * kk, (q) => { const i = q % s.b, j = Math.floor(q / s.b), on = i < s.a, two = on && s.m > 1 && j < s.n; return r(X + (w * i) / s.b, y + (w * j) / kk, w / s.b, w / kk, two ? C : on ? Y : W, `data-mat="maple" data-h="${two ? 15 : 9}"`); }) + tf(X + (w * s.a) / s.b / 2, y + w + 0.1, "", "", 1) + t(80, 150, "整塊是 1", 22) + t(560, 150, s.m > 1 ? `${s.a * s.n} 格` : "", 30) + t(560, 190, s.m > 1 ? `共 ${s.b * s.d} 格` : "", 22); },
    read: (s) => { const n = s.a * s.n, d = s.b * s.d, k = gcd(n, d); return `<h2>${F(s.a, s.b)} 的 ${F(s.n, s.d)}</h2>${eq(`${F(s.a, s.b)} × ${F(s.n, s.d)} ＝ ${F(n, d)}${k > 1 ? ` ＝ ${mix(n / k, d / k)}` : ""}`)}<p>黃色是 ${F(s.a, s.b)}。再把它橫的切成 ${s.d} 份，取 ${s.n} 份，就是橘色。</p><p>整塊變成 ${s.b} × ${s.d} ＝ ${d} 格，橘色有 ${s.a} × ${s.n} ＝ ${n} 格。所以分子乘分子、分母乘分母。</p>`; },
    task: () => { const b = ri(2, 6), a = ri(1, b - 1), d = ri(2, 6), n = ri(1, d - 1); return { t: `做出 ${F(a, b)} × ${F(n, d)}。`, ok: (s) => s.a === a && s.b === b && s.n === n && s.d === d && s.m > 1 }; },
    quiz: [
      () => { const b = ri(3, 9), a = ri(1, b - 1), d = ri(3, 9), n = ri(1, d - 1); return { k: "分數乘分數", q: `${F(a, b)} × ${F(n, d)} ＝？`, a: FR(a * n, b * d), w: `分子 ${a} × ${n} ＝ ${a * n}，分母 ${b} × ${d} ＝ ${b * d}，是 ${F(a * n, b * d)}（約分也可以）。`, d: { b, a, d, n } }; },
      () => { const d = ri(3, 8), n = ri(1, d - 1), k = ri(2, 6); return { k: "整數乘分數", q: `${d * k} 顆糖的 ${F(n, d)} 是幾顆？`, a: N(k * n, "顆"), w: `平分成 ${d} 份，每份 ${k} 顆，${n} 份是 ${k * n} 顆。`, d: { d, n, k } }; },
      () => { const b = ri(2, 6), w = ri(1, 3), m = ri(1, b - 1), n = ri(1, 4), d = ri(n + 1, 6); return { k: "帶分數", q: `${w}${F(m, b)} × ${F(n, d)} ＝？（用分數寫）`, a: FR((w * b + m) * n, b * d), w: `先換成假分數 ${F(w * b + m, b)}，再乘：${F((w * b + m) * n, b * d)}。`, d: { b, w, m, n, d } }; },
      () => { const b = ri(3, 8), a = ri(1, b - 1), n = ri(2, 6), e = pick([["一條緞帶長", "公尺", "用掉了它的"], ["一瓶果汁有", "公升", "喝掉了它的"]]); const d = n + ri(1, 3); return { k: "應用問題", q: `${e[0]} ${F(a, b)} ${e[1]}，${e[2]} ${F(n, d)}，是多少${e[1]}？`, a: FR(a * n, b * d, { unit: e[1] }), w: `${F(a, b)} 的 ${F(n, d)}：${F(a, b)} × ${F(n, d)} ＝ ${F(a * n, b * d)}。`, d: { b, a, n, e, d } }; },
      () => { const v = ri(12, 60), q = pick([[F(ri(1, 4), 5), "小", "比 1 小"], [F(ri(6, 9), 5), "大", "比 1 大"], [F(7, 7), "一樣", "等於 1"]]); return { k: "變大還是變小", q: `不用計算，${v} × ${q[0]} 的答案和 ${v} 比起來怎麼樣？`, a: CH(q[1] === "一樣" ? "一樣大" : `比 ${v} ${q[1]}`, [`比 ${v} 大`, `比 ${v} 小`, "一樣大"]), w: `乘的數${q[2]}，所以答案${q[1] === "一樣" ? "一樣大" : `比較${q[1]}`}。乘法不一定會變大。`, d: { v, q } }; },
    ],
  });

  // ---------- 小數乘小數 ----------
  add("g5-decimal-times", {
    init: () => ({ a: 6, b: 4 }), h: 360,
    tools: () => [step("a", "橫的", 1, 15, 1, (v) => (v / 10).toFixed(1)), step("b", "直的", 1, 10, 1, (v) => (v / 10).toFixed(1))],
    drag: { q: (s, x, y) => { s.a = Math.max(1, Math.min(15, Math.round((x - 70) / 30))); s.b = Math.max(1, Math.min(10, Math.round((y - 20) / 30))); } },
    draw: (s) => rep(150, (i) => { const x = i % 15, y = Math.floor(i / 15); return r(70 + x * 30, 20 + y * 30, 30, 30, x < s.a && y < s.b ? C : W, `stroke-width=".8" data-h="${x < s.a && y < s.b ? 7 : 0}"`); }) + as("frame:70,20,300,300", r(70, 20, 300, 300, "none", 'stroke-width="4"')) + t(220, 345, "粗框是 1 × 1", 20) + grab("q", as(`knob:${70 + s.a * 30},${20 + s.b * 30},14,#f0bf45`, c(70 + s.a * 30, 20 + s.b * 30, 14, Y)) + `<circle cx="${70 + s.a * 30}" cy="${20 + s.b * 30}" r="34" fill="transparent" stroke="none"/>`),
    read: (s) => `<h2>${(s.a / 10).toFixed(1)} × ${(s.b / 10).toFixed(1)}</h2>${eq(`${(s.a / 10).toFixed(1)} × ${(s.b / 10).toFixed(1)} ＝ ${((s.a * s.b) / 100).toFixed(2)}`)}<p>粗框裡面有 100 格，1 格是 0.01。塗色的有 ${s.a} × ${s.b} ＝ ${s.a * s.b} 格，是 ${((s.a * s.b) / 100).toFixed(2)}。</p><p>先當成整數 ${s.a} × ${s.b}，兩個數一共有 2 位小數，答案就有 2 位小數。</p>`,
    task: () => { const a = ri(2, 15), b = ri(2, 10); return { t: `圍出 ${(a / 10).toFixed(1)} × ${(b / 10).toFixed(1)}，看看是多少。`, ok: (s) => s.a === a && s.b === b }; },
    quiz: [
      () => { const a = ri(3, 98), b = ri(2, 9); return { k: "小數乘小數", q: `${fx(a / 10)} × ${fx(b / 10)} ＝？`, a: N(+((a * b) / 100).toFixed(2)), w: `${a} × ${b} ＝ ${a * b}，一共 2 位小數，是 ${fx((a * b) / 100)}。`, d: { a, b } }; },
      () => { const a = ri(105, 480), b = ri(12, 48); return { k: "位數比較多", q: `${fx(a / 100)} × ${fx(b / 10)} ＝？`, a: N(+((a * b) / 1000).toFixed(3)), w: `${a} × ${b} ＝ ${a * b}，一共 ${String(fx(a / 100)).split(".")[1]?.length + String(fx(b / 10)).split(".").length - 1 || 2} 位小數，是 ${fx((a * b) / 1000)}。`, d: { a, b } }; },
      () => { const a = ri(12, 48), b = ri(13, 38), v = a * b; return { k: "小數點放哪裡", q: `已經知道 ${a} × ${b} ＝ ${v}，那 ${fx(a / 10)} × ${fx(b / 100)} 是多少？`, a: CH(fx(v / 1000), [v / 10, v / 100, v / 10000].map((x) => fx(x))), w: `一位小數乘二位小數，答案有 3 位小數：${fx(v / 1000)}。`, d: { a, b, v } }; },
      () => { const a = ri(25, 95), b = ri(15, 48); return { k: "應用問題", q: `一公斤蘋果 ${a} 元，買 ${fx(b / 10)} 公斤要多少元？`, a: N(+((a * b) / 10).toFixed(1), "元"), w: `${a} × ${fx(b / 10)} ＝ ${fx((a * b) / 10)}。`, d: { a, b } }; },
      () => { const a = ri(12, 90), b = pick([0.8, 0.95, 1.2, 1.05, 0.5]); return { k: "變大還是變小", q: `不用計算，${a} × ${b} 的答案和 ${a} 比起來怎麼樣？`, a: CH(b < 1 ? `比 ${a} 小` : `比 ${a} 大`, [`比 ${a} 大`, `比 ${a} 小`, "一樣大"]), w: `${b} 比 1 ${b < 1 ? "小，答案會變小" : "大，答案會變大"}。`, d: { a, b } }; },
    ],
  });

  // ---------- 小數除以整數 ----------
  add("g5-divide", {
    ...MP.divide({ places: ["個", "十分", "百分"], dec: 2, gen: () => { const d = ri(2, 6), q = ri(35, 190); return d * q < 1000 ? [d * q, d] : [d * 124, d]; } }),
    quiz: [
      () => { const d = ri(3, 9), q = ri(12, 96); return { k: "一位小數", q: `${fx((d * q) / 10)} ÷ ${d} ＝？`, a: N(q / 10), w: `${d * q} 個 0.1 平分成 ${d} 份，每份 ${q} 個，是 ${fx(q / 10)}。`, d: { d, q } }; },
      () => { const d = ri(3, 9), q = ri(112, 489); return { k: "二位小數", q: `${fx((d * q) / 100)} ÷ ${d} ＝？`, a: N(q / 100), w: `商的小數點要和被除數的小數點對齊，是 ${fx(q / 100)}。`, d: { d, q } }; },
      () => { const d = pick([2, 4, 5, 8]), n = ri(1, 40), v = (n * 2 + 1) / d; return { k: "整數除不盡，繼續除", q: `${n * 2 + 1} ÷ ${d} ＝？（用小數寫）`, a: N(v), w: `除到個位還有剩，後面補 0 繼續除：${v}。`, d: { d, n, v } }; },
      () => { const n = ri(1, 9), d = pick([3, 6, 7, 9, 11]); const q = n % d ? n : n + 1; return { k: "用分數表示", q: `${q} 公升的果汁平分給 ${d} 個人，每人幾公升？用分數寫。`, a: FR(q, d, { unit: "公升" }), w: `${q} ÷ ${d} ＝ ${F(q, d)}。除不盡的時候，用分數最清楚。`, d: { n, d, q } }; },
      () => { const d = ri(3, 8), q = ri(12, 85), e = pick([["一包", "公斤的米", "包", "公斤"], ["一條", "公尺的繩子", "段", "公尺"]]); return { k: "應用問題", q: `${e[0]} ${fx((d * q) / 10)} ${e[1]}，平分成 ${d} ${e[2]}，每${e[2]}是幾${e[3]}？`, a: N(q / 10, e[3]), w: `${fx((d * q) / 10)} ÷ ${d} ＝ ${fx(q / 10)}。`, d: { d, q, e } }; },
    ],
  });

  // ---------- 百分率 ----------
  add("g5-percent", {
    init: () => ({ v: 35, all: 200 }), h: 330,
    tools: () => [btn("少 10", (s) => (s.v = Math.max(0, s.v - 10))), btn("少 1", (s) => (s.v = Math.max(0, s.v - 1))), btn("多 1", (s) => (s.v = Math.min(100, s.v + 1))), btn("多 10", (s) => (s.v = Math.min(100, s.v + 10))), sel("all", "全部是", [[100, "100 人"], [200, "200 人"], [500, "500 人"]])],
    act: { set: (s, i) => (s.v = i) },
    draw: (s) => as("tray:20,14,300,300,#fbf4e4", "") + as("tray:380,14,74,300,#fbf4e4", "") + rep(100, (i) => tap("set", i + 1, r(20 + Math.floor(i / 10) * 30, 14 + (i % 10) * 30, 30, 30, i < s.v ? C : W, `stroke-width="1" data-h="${i < s.v ? 8 : 0}"`), `${i + 1}%`).replace('tabindex="0" ', "")) + r(20, 14, 300, 300, "none", 'stroke-width="3.5"') + r(380, 14, 74, 300, W, 'data-h="0"') + (s.v ? r(380, 14 + 300 - s.v * 3, 74, s.v * 3, C, 'data-h="9"') : "") + rep(5, (i) => t(496, 314 - i * 75, `${i * 25}%`, 20) + t(576, 314 - i * 75, (s.all * i) / 4, 20)) + t(576, 332, "", 10),
    read: (s) => { const g = gcd(s.v, 100) || 1; return `<h2>100 格塗了 ${s.v} 格</h2>${eq(`${s.v}% ＝ ${F(s.v, 100)} ＝ ${fx(s.v / 100)}`)}<p>「%」讀作百分之，把全部當成 100 份，占了幾份。</p><p>${s.all} 人的 ${s.v}% 是 ${s.all} × ${fx(s.v / 100)} ＝ ${fx((s.all * s.v) / 100)} 人。</p><p>打折也一樣：${s.v === 0 || s.v === 100 ? "8 折是 80%，付原價的 80%。" : `付原價的 ${s.v}%，就是打 ${s.v % 10 ? s.v : s.v / 10} 折。`}</p>`; },
    task: () => { const q = pick([[1, 4], [1, 2], [3, 4], [1, 5], [2, 5], [3, 5], [7, 10], [3, 20]]); return { t: `塗出和 ${F(q[0], q[1])} 一樣多的百分率。`, ok: (s) => s.v === (q[0] * 100) / q[1] }; },
    quiz: [
      () => { const v = ri(3, 98); return { k: "小數和百分率", q: `${fx(v / 100)} 是百分之多少？`, a: N(v, "%"), w: `${fx(v / 100)} ＝ ${F(v, 100)} ＝ ${v}%。`, d: { v } }; },
      () => { const d = pick([2, 4, 5, 10, 20, 25, 50]), n = ri(1, d - 1); return { k: "分數和百分率", q: `${F(n, d)} 是百分之多少？`, a: N((n * 100) / d, "%"), w: `分母換成 100：${F((n * 100) / d, 100)} ＝ ${(n * 100) / d}%。`, d: { d, n } }; },
      () => { const all = pick([20, 25, 40, 50]), k = all * ri(1, 9) / pick([10, 10]); const m = Math.round(k); return { k: "求比率", q: `全班 ${all} 人，有 ${m} 人戴眼鏡，戴眼鏡的占百分之多少？`, a: N(+((m * 100) / all).toFixed(2), "%"), w: `${m} ÷ ${all} ＝ ${fx(m / all)} ＝ ${fx((m * 100) / all)}%。`, d: { all, k, m } }; },
      () => { const all = ri(2, 12) * 50, v = ri(2, 19) * 5 === 100 ? 95 : ri(1, 19) * 5; return { k: "求部分", q: `${all} 人的 ${v}% 是幾人？`, a: N(+((all * v) / 100).toFixed(2), "人"), w: `${all} × ${fx(v / 100)} ＝ ${fx((all * v) / 100)}。${(all * v) % 100 ? "" : ""}`, d: { all, v } }; },
      () => { const pr = ri(3, 30) * 100, z = pick([[9, 90], [8, 80], [7, 70], [75, 75], [85, 85], [6, 60]]), off = Math.random() < 0.4; return { k: "打折", q: `一件衣服原價 ${pr} 元，打 ${z[0]} 折，${off ? "便宜了多少元" : "要付多少元"}？`, a: N(off ? pr - (pr * z[1]) / 100 : (pr * z[1]) / 100, "元"), w: `${z[0]} 折是付 ${z[1]}%：${pr} × ${fx(z[1] / 100)} ＝ ${(pr * z[1]) / 100}${off ? `，便宜 ${pr} − ${(pr * z[1]) / 100} ＝ ${pr - (pr * z[1]) / 100}` : ""}。`, d: { pr, z, off } }; },
    ],
  });

  // ---------- 時間的乘除 ----------
  const T2 = (v) => `${Math.floor(v / 60)} 時 ${v % 60} 分`;
  add("g5-time", {
    init: () => ({ op: "x", a: 85, n: 3, m: 0 }), h: 340,
    tools: (s) => { const z = (x) => Object.assign(x, { after: (q) => { q.m = 0; if (q.op === "d") q.a = Math.max(60, Math.round(q.a / 5) * 5); } }); return [z(sel("op", "", [["x", "乘"], ["d", "除"]])), z(step("a", s.op === "x" ? "每次" : "一共", 65, 355, 5, T2)), z(step("n", s.op === "x" ? "幾次" : "平分成", 2, 5)), btn(s.m ? "重來" : s.op === "x" ? "滿 60 分換 1 時" : "剩下的時換成分", (q) => (q.m = q.m ? 0 : 1))]; },
    draw: (s) => { const h = Math.floor(s.a / 60), m = s.a % 60, box = (x, y, w, v, f, u) => r(x, y, w, 64, f, 'rx="6" data-mat="maple" data-h="11"') + t(x + w / 2, y + 34, `${v} ${u}`, 28, 'class="mp-num"'); if (s.op === "x") { const H = h * s.n, M = m * s.n; return rep(s.n, (i) => key("h" + i, r(60, 20 + i * 40, 160, 32, Y, 'rx="4"') + t(140, 37 + i * 40, `${h} 時`, 21)) + key("m" + i, r(240, 20 + i * 40, 160, 32, B, 'rx="4"') + t(320, 37 + i * 40, `${m} 分`, 21))) + l(50, 238, 590, 238, 'stroke-width="3"') + (s.m ? box(60, 256, 160, H + Math.floor(M / 60), G, "時") + box(240, 256, 160, M % 60, G, "分") + t(500, 288, `${Math.floor(M / 60)} 個 60 分`, 22) : box(60, 256, 160, H, W, "時") + box(240, 256, 160, M, M >= 60 ? C : W, "分")); } const q = Math.floor(h / s.n), rem = h % s.n, tot = rem * 60 + m; return box(60, 20, 200, h, Y, "時") + box(300, 20, 200, m, B, "分") + (s.m ? t(320, 122, `每份先分到 ${q} 時，剩下 ${rem} 時 ＝ ${rem * 60} 分`, 22) + t(320, 156, `${rem * 60} ＋ ${m} ＝ ${tot} 分，再平分成 ${s.n} 份`, 22) + rep(s.n, (i) => { const w = 600 / s.n; return r(20 + i * w, 190, w - 10, 100, G, 'rx="6"') + t(20 + i * w + w / 2 - 5, 226, `${q} 時`, Math.min(26, w / 5)) + t(20 + i * w + w / 2 - 5, 262, `${fx(tot / s.n, 2)} 分`, Math.min(24, w / 6)); }) : t(320, 160, `平分成 ${s.n} 份`, 26)); },
    read: (s) => { const v = s.op === "x" ? s.a * s.n : s.a / s.n; return `<h2>${T2(s.a)} ${s.op === "x" ? "×" : "÷"} ${s.n}</h2>${s.m ? eq(`${Math.floor(v / 60)} 時 ${fx(v - Math.floor(v / 60) * 60, 2)} 分`) : ""}<p>${s.op === "x" ? "時和分分開乘。分滿 60，就換成 1 時。" : "從時開始分。分不完的時換成 60 分，和原來的分合起來再分。"}</p><p>也可以全部換成分：${s.a} 分 ${s.op === "x" ? "×" : "÷"} ${s.n} ＝ ${fx(v, 2)} 分。</p>`; },
    task: () => { const a = ri(14, 32) * 5, n = ri(3, 5); return { t: `每次 ${T2(a)}，${n} 次一共要多久？`, ok: (s) => s.op === "x" && s.a === a && s.n === n && s.m === 1 }; },
    quiz: [
      () => { const a = ri(65, 170), n = ri(3, 7), v = a * n; return { k: "乘法", q: `${T2(a)} × ${n} ＝？`, a: NS([["", Math.floor(v / 60), "時"], ["", v % 60, "分"]]), w: `${a % 60} × ${n} ＝ ${(a % 60) * n} 分，滿 60 換成時。答案是 ${T2(v)}。`, d: { a, n, v } }; },
      () => { const n = ri(3, 6), q = ri(35, 130), v = q * n; return { k: "除法", q: `${T2(v)} ÷ ${n} ＝？`, a: NS([["", Math.floor(q / 60), "時"], ["", q % 60, "分"]]), w: `${v} 分 ÷ ${n} ＝ ${q} 分 ＝ ${T2(q)}。`, d: { n, q, v } }; },
      () => { const n = ri(4, 12), q = ri(8, 25); return { k: "做一個要多久", q: `機器做 ${n} 個零件要 ${Math.floor((n * q) / 60)} 時 ${(n * q) % 60} 分，做 1 個要幾分？`, a: N(q, "分"), w: `一共 ${n * q} 分，${n * q} ÷ ${n} ＝ ${q}。`, d: { n, q } }; },
      () => { const h = pick([1.5, 2.5, 0.5, 1.2, 2.25, 0.75, 1.8, 3.4]); return { k: "小數的時間", q: `${h} 小時是幾分鐘？`, a: N(h * 60, "分鐘"), w: `${h} × 60 ＝ ${fx(h * 60)}。小心，${h} 小時不是 ${String(h).replace(".", " 時 ")} 分。`, d: { h } }; },
      () => { const a = ri(12, 45), n = ri(5, 12), v = a * n; return { k: "分和秒", q: `跑一圈操場要 1 分 ${a} 秒，跑 ${n} 圈要幾分幾秒？`, a: NS([["", Math.floor((60 + a) * n / 60), "分"], ["", ((60 + a) * n) % 60, "秒"]]), w: `(60 ＋ ${a}) × ${n} ＝ ${(60 + a) * n} 秒 ＝ ${Math.floor((60 + a) * n / 60)} 分 ${((60 + a) * n) % 60} 秒。`, d: { a, n, v } }; },
    ],
  });

  // ---------- 大單位 ----------
  const UN = [["1 平方公尺", 1, "一張小桌子的桌面", "1 公尺 × 1 公尺"], ["1 公畝", 100, "大約一間大教室", "10 公尺 × 10 公尺"], ["1 公頃", 10000, "比一座足球場再大一些", "100 公尺 × 100 公尺"], ["1 平方公里", 1e6, "大約一個小社區", "1000 公尺 × 1000 公尺"]];
  add("g5-bigunit", {
    init: () => ({ i: 1 }), h: 372,
    tools: (s) => [btn("縮小看", (q) => q.i--, s.i <= 0), btn("放大看", (q) => q.i++, s.i >= 3)],
    draw: (s) => { const f = [Y, G, B, P]; return as("tray:170,20,300,300,#fbf4e4", "") + r(170, 20, 300, 300, f[s.i], s.i ? 'data-h="0"' : 'data-h="9"') + (s.i ? rep(100, (k) => r(170 + (k % 10) * 30, 20 + Math.floor(k / 10) * 30, 30, 30, k === 0 ? f[s.i - 1] : f[s.i], `stroke-width=".7" data-h="${k === 0 ? 13 : 8}"`)) + t(90, 36, UN[s.i - 1][0], 20) + l(140, 36, 170, 36) : "") + t(320, 352, UN[s.i][3], 25) + t(550, 170, s.i ? "100 個小格" : "", 21); },
    read: (s) => `<h2>${UN[s.i][0]}</h2>${eq(s.i ? `＝ 100 個 ${UN[s.i - 1][0]}` : "邊長 1 公尺的正方形")}<p>${UN[s.i][2]}。${s.i ? `一共是 ${com(UN[s.i][1])} 平方公尺。` : ""}</p><p>邊長變 10 倍，面積變 100 倍，所以每一級都差 100 倍：<br>1 公畝 ＝ 100 平方公尺<br>1 公頃 ＝ 100 公畝<br>1 平方公里 ＝ 100 公頃</p><p>重的東西用公噸：1 公噸 ＝ 1000 公斤，大約一輛小汽車那麼重。</p>`,
    task: () => { const i = ri(0, 3); return { t: `找到邊長是 ${[1, 10, 100, 1000][i]} 公尺的正方形，看看叫什麼。`, ok: (s) => s.i === i }; },
    quiz: [
      () => { const a = pick([ri(2, 9), ri(12, 85) / 10]); return { k: "公噸和公斤", q: `${a} 公噸是幾公斤？`, a: N(Math.round(a * 1000), "公斤"), w: `1 公噸是 1000 公斤，${a} × 1000 ＝ ${Math.round(a * 1000)}。`, d: { a } }; },
      () => { const v = ri(2, 95), q = pick([["公頃", "公畝", 100], ["公畝", "平方公尺", 100], ["平方公里", "公頃", 100], ["公頃", "平方公尺", 10000]]); return { k: "換成小單位", q: `${v} ${q[0]}是幾${q[1]}？`, a: N(v * q[2], q[1]), w: `1 ${q[0]}是 ${q[2]} ${q[1]}，${v} × ${q[2]} ＝ ${v * q[2]}。`, d: { v, q } }; },
      () => { const v = ri(2, 60) * 50, q = pick([["平方公尺", "公畝", 100], ["公畝", "公頃", 100], ["公頃", "平方公里", 100], ["公斤", "公噸", 1000]]); return { k: "換成大單位", q: `${v} ${q[0]}是幾${q[1]}？`, a: N(v / q[2], q[1]), w: `${v} ÷ ${q[2]} ＝ ${fx(v / q[2])}。`, d: { v, q } }; },
      () => { const q = pick([["臺灣的面積", "平方公里", ["公畝", "平方公尺"]], ["一間教室的面積", "平方公尺", ["平方公里", "公頃"]], ["一座大公園的面積", "公頃", ["平方公分", "公斤"]], ["一頭大象的重量", "公噸", ["公克", "公頃"]], ["一個小朋友的體重", "公斤", ["公噸", "公克"]]]); return { k: "用哪個單位", q: `${q[0]}，用哪一個單位最適合？`, a: CH(q[1], q[2]), w: `用${q[1]}，數字不會太大也不會太小。`, d: { q } }; },
      () => { const a = ri(2, 9) * 100, b = ri(1, 9) * 100; return { k: "算農地", q: `長方形農地長 ${a} 公尺、寬 ${b} 公尺，面積是幾公頃？`, a: N((a * b) / 10000, "公頃"), w: `${a} × ${b} ＝ ${a * b} 平方公尺，÷ 10000 ＝ ${(a * b) / 10000} 公頃。`, d: { a, b } }; },
    ],
  });

  // ---------- 立體形體（重做：可以轉的 3D） ----------
  const NM = ["", "", "", "三", "四", "五", "六", "七", "八"];
  const body = (k, n, o = {}) => { const base = S3.ring(n, 1.25); return k === "prism" ? S3.prism("p", base, 2.2, o) : k === "pyr" ? S3.pyramid("p", base, 2.3, o) : k === "can" ? S3.can("p", 0, 0, 0, 1.1, 2.2, o) : S3.cone("p", 0, 0, 0, 1.2, 2.4, o); };
  const nameOf = (k, n) => (k === "prism" ? `${NM[n]}角柱` : k === "pyr" ? `${NM[n]}角錐` : k === "can" ? "圓柱" : "圓錐");
  const cnt = (k, n) => (k === "prism" ? [n + 2, 3 * n, 2 * n] : k === "pyr" ? [n + 1, 2 * n, n + 1] : null);
  add("solids", {
    init: () => ({ k: "prism", n: 4, m: "face" }), view: { ratio: 0.6, el: 0.38 },
    tools: (s) => [sel("k", "", [["prism", "角柱"], ["pyr", "角錐"], ["can", "圓柱"], ["cone", "圓錐"]]), ...(s.k === "prism" || s.k === "pyr" ? [step("n", "底面", 3, 8, 1, (v) => `${NM[v]}邊形`), sel("m", "看", [["face", "面"], ["edge", "邊"], ["dot", "頂點"]])] : [])],
    scene: (s) => { const flat = s.k === "prism" || s.k === "pyr"; return body(s.k, s.n, flat ? { dots: s.m === "dot", w: s.m === "edge" ? 0.05 : 0.024, ec: s.m === "edge" ? "#d2522e" : undefined } : {}); },
    read: (s) => { const q = cnt(s.k, s.n); return `<h2>${nameOf(s.k, s.n)}</h2>${q ? eq({ face: `${q[0]} 個面`, edge: `${q[1]} 條邊`, dot: `${q[2]} 個頂點` }[s.m]) : eq(s.k === "can" ? "2 個圓形底面，1 個彎曲的側面" : "1 個圓形底面，1 個頂點")}<p>${{ prism: `黃色是底面，上下兩個${NM[s.n]}邊形全等又平行；綠色的側面都是長方形，有 ${s.n} 個。`, pyr: `黃色是底面，只有 1 個；綠色的側面都是三角形，有 ${s.n} 個，全部碰到同一個頂點。`, can: "上下兩個底面是一樣大的圓，互相平行。側面攤開是長方形。", cone: "底面是圓，上面尖尖的是頂點。側面攤開是扇形。" }[s.k]}</p>${q ? `<p>底面是 ${s.n} 邊形的${s.k === "prism" ? `角柱：面 ${s.n} ＋ 2、邊 ${s.n} × 3、頂點 ${s.n} × 2。` : `角錐：面 ${s.n} ＋ 1、邊 ${s.n} × 2、頂點 ${s.n} ＋ 1。`}</p>` : "<p>拖著轉一轉，看看底下長什麼樣子。</p>"}`; },
    task: () => { const k = pick(["prism", "pyr"]), n = ri(3, 8), q = cnt(k, n), i = ri(0, 2); return { t: `找出一個${k === "prism" ? "角柱" : "角錐"}，剛好有 ${q[i]} ${["個面", "條邊", "個頂點"][i]}。`, ok: (s) => s.k === k && s.n === n }; },
    quiz: [
      () => { const k = pick(["prism", "pyr", "can", "cone"]), n = ri(3, 6), nm = nameOf(k, n); return { k: "認識形體", q: "這是什麼立體形體？", v: pic3(body(k, n), { az: ri(-12, 12) / 10, el: 0.35 }), a: CH(nm, [nameOf(k === "prism" ? "pyr" : "prism", n), k === "can" ? "圓錐" : "圓柱", nameOf("prism", n + 1), nameOf("pyr", n + 1)]), w: `${k === "prism" || k === "can" ? "上下有兩個一樣的底面，是柱體" : "只有一個底面，上面是尖的，是錐體"}。這是${nm}。`, d: { k, n, nm } }; },
      () => { const k = pick(["prism", "pyr"]), n = ri(3, 10), q = cnt(k, n), i = ri(0, 2), nn = ["", "", "", "三", "四", "五", "六", "七", "八", "九", "十"][n]; return { k: "數面、邊、頂點", q: `${nn}角${k === "prism" ? "柱" : "錐"}有幾${["個面", "條邊", "個頂點"][i]}？`, a: N(q[i], ["個", "條", "個"][i]), w: k === "prism" ? `角柱：面 ${n} ＋ 2 ＝ ${n + 2}、邊 ${n} × 3 ＝ ${3 * n}、頂點 ${n} × 2 ＝ ${2 * n}。` : `角錐：面 ${n} ＋ 1 ＝ ${n + 1}、邊 ${n} × 2 ＝ ${2 * n}、頂點 ${n} ＋ 1 ＝ ${n + 1}。`, d: { k, n, q, i, nn } }; },
      () => { const n = ri(3, 6), k = pick(["prism", "pyr"]); return { k: "側面的形狀", q: `${nameOf(k, n)}的側面是什麼形狀？`, v: pic3(body(k, n)), a: CH(k === "prism" ? "長方形" : "三角形", ["長方形", "三角形", "圓形", "扇形"]), w: k === "prism" ? "角柱的側面都是長方形（正方形也算）。" : "角錐的側面都是三角形，碰到同一個頂點。", d: { n, k } }; },
      () => { const k = pick(["prism", "pyr"]), n = ri(5, 12), e = k === "prism" ? 3 * n : 2 * n; return { k: "倒回去想", q: `一個角${k === "prism" ? "柱" : "錐"}有 ${e} 條邊，它的底面是幾邊形？`, a: N(n, "邊形"), w: `角${k === "prism" ? `柱的邊是底面邊數的 3 倍，${e} ÷ 3` : `錐的邊是底面邊數的 2 倍，${e} ÷ 2`} ＝ ${n}。`, d: { k, n, e } }; },
      () => { const q = pick([["兩個底面互相平行", "角柱和圓柱", ["角錐和圓錐", "只有圓錐", "只有角錐"]], ["只有一個底面", "角錐和圓錐", ["角柱和圓柱", "只有角柱", "只有圓柱"]], ["有彎曲的面", "圓柱和圓錐", ["角柱和角錐", "只有角柱", "只有角錐"]], ["每一個面都是平的", "角柱和角錐", ["圓柱和圓錐", "只有圓柱", "只有圓錐"]]]); return { k: "共同的地方", q: `角柱、角錐、圓柱、圓錐裡面，哪些${q[0]}？`, a: CH(q[1], q[2]), w: `答案是${q[1]}。轉一轉模型，看看底面和側面。`, d: { q } }; },
    ],
  });

  // ---------- 球（重做） ----------
  const cutR = (d) => Math.sqrt(Math.max(0, 25 - d * d));
  add("sphere", {
    init: () => ({ d: 0, open: 1 }), view: { ratio: 0.6, el: 0.42, az: -0.5 },
    tools: (s) => [range("d", "切的位置離球心", 0, 4.5, 0.5, (v) => `${v} 公分`), btn(s.open ? "合起來" : "切開", (q, dr) => glide(q, "open", q.open > 0.5 ? 0 : 1, dr, 700))],
    scene: (s) => { const R = 5, k = 0.4, z = s.d, rr = cutR(z), up = s.open * 2.6; return [{ k: "cap", id: "lo", R: R * k, z0: -R * k, z1: z * k, dz: 0, c: B }, { k: "cap", id: "hi", R: R * k, z0: z * k, z1: R * k, dz: up * k * 1.4, c: G }, { k: "cyl", id: "face", p: [0, 0, z * k + 0.002], R: rr * k, h: 0.012, c: Y }, ...(s.open > 0.05 ? [{ k: "dot", id: "o", p: [0, 0, z ? 0 : z * k + 0.02], R: z ? 0.001 : 0.07, c: "#d2522e" }, S3.line("rad", [0, 0, z * k + 0.03], [rr * k, 0, z * k + 0.03], 0.03, "#d2522e"), S3.label([(rr * k) / 2, -0.15, z * k + 0.12], z ? `切面半徑約 ${fx(rr, 1)}` : "半徑 5")] : [])]; },
    read: (s) => { const rr = cutR(s.d); return `<h2>切面是什麼形狀？</h2>${eq(`圓形，半徑${s.d ? "約" : ""} ${fx(rr, 1)} 公分`)}<p>球不管怎麼切，切面都是圓形。</p><p>${s.d ? `切的地方離球心 ${s.d} 公分，切面比較小。` : "剛好切過球心，切面最大，半徑就是球的半徑 5 公分，直徑是 10 公分。"}</p><p>球心到球面上每一點都一樣長，這個長度就是球的半徑。</p>`; },
    task: () => (Math.random() < 0.5 ? { t: "找出最大的切面。", ok: (s) => s.d === 0 && s.open > 0.9 } : { t: "讓切面的半徑剛好是 3 公分。", ok: (s) => s.d === 4 && s.open > 0.9 }),
    quiz: [
      () => { const v = ri(3, 25); return { k: "半徑和直徑", q: `一顆球的半徑是 ${v} 公分，直徑是幾公分？`, a: N(v * 2, "公分"), w: `直徑是半徑的 2 倍：${v * 2}。`, d: { v } }; },
      () => { const v = ri(3, 20) * 2, n = ri(2, 5); return { k: "球排在盒子裡", q: `${n} 顆半徑 ${v / 2} 公分的球排成一排，剛好放進盒子，盒子內部的長是幾公分？`, v: pic3(seq(n, (i) => ({ k: "ball", id: "b" + i, p: [i * 1.2, 0, 0.6], R: 0.6, c: [C, Y, G, B, P][i] })), { h: 220, az: -0.2, el: 0.3 }), a: N(n * v, "公分"), w: `一顆的直徑 ${v} 公分，${n} 顆是 ${n * v} 公分。`, d: { v, n } }; },
      () => ({ k: "切面", q: pick(["把一顆球用刀子斜斜地切開，切面是什麼形狀？", "把球從旁邊切掉一小塊，切面是什麼形狀？"]), a: CH("圓形", ["橢圓形", "半圓形", "扇形"]), w: "球不管從哪裡切，切面都是圓形。" }),
      () => { const a = shuf([0, 1, 2, 3, 4]).slice(0, 3), m = Math.min(...a), n = ["甲", "乙", "丙"]; return { k: "哪一刀最大", q: `三刀切的位置離球心分別是：${a.map((x, i) => `${n[i]} ${x} 公分`).join("、")}。哪一刀的切面最大？`, a: CH(n[a.indexOf(m)], n), w: `離球心越近，切面越大。${n[a.indexOf(m)]}最近。`, d: { a, m, n } }; },
      () => { const v = ri(4, 15); return { k: "最大的切面", q: `一顆球的直徑是 ${v * 2} 公分，最大的切面半徑是幾公分？`, a: N(v, "公分"), w: `最大的切面通過球心，半徑和球的半徑一樣：${v * 2} ÷ 2 ＝ ${v}。`, d: { v } }; },
    ],
  });
})();
