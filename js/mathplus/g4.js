// 四年級：一億以內的數、多位數乘除、公里、小數、小數乘整數、假分數帶分數、等值分數、四邊形、規律、時間計算、立方公分、四則與簡算
(function () {
  "use strict";
  const { add, ri, pick, shuf, seq, rep, sum, com, INK, G, Y, B, C, P, W, GL, GY, r, c, l, p, t, tf, pol, poly, key, tap, grab, as, svg, F, mix, eq, readNum, hm, at, fx, N, NS, FR, CH, OP, near, step, range, sel, btn, S3, pic3 } = MP;

  const pn = MP.placeNum({ places: ["千萬", "百萬", "十萬", "萬", "千", "百", "十", "個"], start: [0, 2, 5, 0, 3, 0, 0, 0] });
  add("g4-number", {
    ...pn,
    task: () => { const v = pick([ri(2, 99) * 1e6 + ri(0, 9) * 1e5, ri(11, 99) * 1e4 + ri(1, 9) * 1e3, ri(1, 9) * 1e7 + ri(1, 9) * 1e4]); return { t: `排出「${readNum(v)}」。`, ok: (s) => pn.val(s) === v && s.cnt.every((x) => x < 10) }; },
    quiz: [
      () => { const v = pick([ri(1, 9) * 1e7 + ri(1, 9) * 1e4 + ri(1, 999), ri(12, 98) * 1e5 + ri(1, 9) * 100, ri(101, 989) * 1e4 + ri(1001, 9999)]); return { k: "讀數寫數", q: `「${readNum(v)}」寫成數字是多少？`, a: N(v), w: `從個位往左每四位一段，「萬」前面和後面分開寫：${Math.floor(v / 1e4)} 個萬和 ${v % 1e4}，寫成 ${v}。`, d: { v } }; },
      () => { const a = ri(1, 8), b = ri(11, 19); return { k: "滿十進一位", q: `${a} 個千萬、${b} 個百萬，合起來是多少萬？`, a: N(a * 1000 + b * 100, "萬"), w: `${b} 個百萬是 1 個千萬和 ${b - 10} 個百萬。${a * 1000} 萬 ＋ ${b * 100} 萬 ＝ ${a * 1000 + b * 100} 萬。`, d: { a, b } }; },
      () => { const d = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 7), v = Number(d.join("")), i = ri(0, 3), u = ["百萬", "十萬", "萬", "千"]; return { k: "在哪一位", q: `${v} 裡面的「${d[i]}」在哪一位？`, a: CH(u[i] + "位", u.map((x) => x + "位")), w: `從右邊數來是個、十、百、千、萬、十萬、百萬，「${d[i]}」在${u[i]}位。`, d: { d, v, i, u } }; },
      () => { const v = ri(210, 890) * 1e4, list = [v, v + 9e5, v - 9e4, v + 99999], m = Math.max(...list); return { k: "比大小", q: "哪一個數最大？", a: CH(m, list.filter((x) => x !== m)), w: `位數一樣，從最高位開始比。最大的是 ${com(m)}。`, d: { v, list, m } }; },
      () => { const a = ri(120, 480), b = ri(110, 390), op = Math.random() < 0.5 || a <= b; return { k: "用萬做單位", q: `${a} 萬 ${op ? "＋" : "−"} ${b} 萬 ＝ 多少萬？`, a: N(op ? a + b : a - b, "萬"), w: `單位都是萬，直接算 ${a} ${op ? "＋" : "−"} ${b} ＝ ${op ? a + b : a - b}。`, d: { a, b, op } }; },
    ],
  });

  add("g4-times", {
    ...MP.area({ a: [11, 99, 34], b: [11, 49, 26] }),
    quiz: [
      () => { const a = ri(13, 89), b = ri(12, 68); return { k: "二位數乘二位數", q: `${a} × ${b} ＝？`, a: N(a * b), w: `${a} × ${b % 10} ＝ ${a * (b % 10)}，${a} × ${b - (b % 10)} ＝ ${a * (b - (b % 10))}，合起來 ${a * b}。`, d: { a, b } }; },
      () => { const a = ri(112, 489), b = ri(12, 39); return { k: "三位數乘二位數", q: `${a} × ${b} ＝？`, a: N(a * b), w: `${a} × ${b % 10} ＝ ${a * (b % 10)}，${a} × ${b - (b % 10)} ＝ ${a * (b - (b % 10))}，合起來 ${a * b}。`, d: { a, b } }; },
      () => { const a = ri(12, 48), b = ri(3, 9), z = pick([100, 1000]); return { k: "末尾有 0", q: `${a}0 × ${b * z} ＝？`, a: N(a * 10 * b * z), w: `先算 ${a} × ${b} ＝ ${a * b}，再補上 ${String(z).length} 個 0。`, d: { a, b, z } }; },
      () => { const x = ri(2, 5) * 10, y = ri(2, 9), u = ri(2, 4) * 10, v = ri(2, 9); return { k: "四塊合起來", q: `${x + y} × ${u + v} 切成四塊，「？」那一塊是多少？`, v: svg([[x, u, 90, 40, 300, 130, G], [y, u, 390, 40, 120, 130, Y], [x, v, 90, 170, 300, 70, B], [y, v, 390, 170, 120, 70, C]].map(([m, n, X, YY, w, h, f], i) => r(X, YY, w, h, f) + t(X + w / 2, YY + h / 2, i === 2 ? "？" : m * n, 26)).join("") + t(240, 22, x, 24) + t(450, 22, y, 24) + t(56, 105, u, 24) + t(56, 205, v, 24), 250), a: N(x * v), w: `那一塊是 ${x} × ${v} ＝ ${x * v}。四塊合起來 ${(x + y) * (u + v)}。`, d: { x, y, u, v } }; },
      () => { const a = ri(25, 85), b = ri(12, 36), n = pick([["一箱水果", "元", "箱"], ["一包紙", "張", "包"], ["一輛遊覽車載", "人", "輛"]]); return { k: "應用問題", q: `${n[0]} ${a * 5} ${n[1]}，${b} ${n[2]}一共是多少${n[1]}？`, a: N(a * 5 * b, n[1]), w: `${a * 5} × ${b} ＝ ${a * 5 * b}。`, d: { a, b, n } }; },
    ],
  });

  add("g4-divide", {
    ...MP.divide({ places: ["千", "百", "十", "個"], dec: 0, gen: () => { const d = pick([ri(3, 6), ri(3, 6), 12, 15, 21, 24]); return [d * ri(d > 9 ? 12 : 220, d > 9 ? 98 : 990) + ri(0, d - 1), d]; } }),
    quiz: [
      () => { const d = ri(12, 48), q = ri(4, 9), m = ri(0, d - 1); return { k: "除以二位數", q: `${d * q + m} ÷ ${d}，商和餘數是多少？（沒有餘數寫 0）`, a: NS([["商", q, ""], ["餘數", m, ""]]), w: `先估：${d} 大約 ${Math.round(d / 10) * 10}。${d} × ${q} ＝ ${d * q}，餘 ${m}。`, d: { d, q, m } }; },
      () => { const d = ri(12, 35), q = ri(13, 48); return { k: "商是二位數", q: `${d * q} ÷ ${d} ＝？`, a: N(q), w: `先分到十位，再分到個位。${d} × ${q} ＝ ${d * q}，檢查沒錯。`, d: { d, q } }; },
      () => { const d = ri(3, 8), q = ri(1, 9) * 100 + ri(1, 9); return { k: "商中間有 0", q: `${d * q} ÷ ${d} ＝？`, a: N(q), w: `十位不夠分，商的十位要寫 0：${q}。`, d: { d, q } }; },
      () => { const a = ri(2, 9), b = ri(12, 48); return { k: "末尾有 0", q: `${a * b}000 ÷ ${a}00 ＝？`, a: N(b * 10), w: `被除數和除數同時去掉兩個 0：${a * b}0 ÷ ${a} ＝ ${b * 10}。`, d: { a, b } }; },
      () => { const d = ri(24, 45), q = ri(6, 15), m = ri(1, d - 1); return { k: "最多可以裝幾箱", q: `${d * q + m} 顆蛋，每箱裝 ${d} 顆，最多可以裝滿幾箱？`, a: N(q, "箱"), w: `${d * q + m} ÷ ${d} ＝ ${q}…${m}。剩下的 ${m} 顆裝不滿一箱，所以是 ${q} 箱。`, d: { d, q, m } }; },
    ],
  });

  // ---------- 公里 ----------
  const km = (m) => (m >= 1000 ? `${Math.floor(m / 1000)} 公里${m % 1000 ? ` ${m % 1000} 公尺` : ""}` : `${m} 公尺`);
  const PL = [["家", 0, "🏠"], ["學校", 800, "🏫"], ["公園", 1500, "🌳"], ["圖書館", 2300, "📚"], ["車站", 3400, "🚉"], ["動物園", 5000, "🐘"]];
  const X5 = (m) => 34 + (m / 5000) * 572;
  const TOY = { 家: ["house", 25], 學校: ["school", 38], 公園: ["tree", 25], 圖書館: ["library", 26], 車站: ["station", 36], 動物園: ["elephant", 36] };
  const road = (list) => as("road:34,606,170,17", l(34, 170, 606, 170, 'stroke-width="12" stroke="#b9b3a0"')) + rep(6, (i) => l(X5(i * 1000), 188, X5(i * 1000), 204) + t(X5(i * 1000), 224, `${i}km`, 19)) + list.map(([n, m, e], i) => (TOY[n] ? as(`figure:${TOY[n][0]},${X5(m)},${i % 2 ? 84 : 98},${TOY[n][1]}`, t(X5(m), 118 - (i % 2) * 44, e, 34)) : t(X5(m), 118 - (i % 2) * 44, e, 34)) + t(X5(m), i % 2 ? 36 : 148, n, 20) + as(`pin:${X5(m)},170,7.5,8,#f3e6cd`, c(X5(m), 170, 6, W))).join("");
  add("g4-km", {
    init: () => ({ a: 0, b: 3, x: 0 }), h: 330,
    tools: () => [sel("a", "從", PL.map((q, i) => [i, q[0]])), sel("b", "到", PL.map((q, i) => [i, q[0]]))],
    draw: (s) => { const [a, b] = [PL[s.a][1], PL[s.b][1]].sort((x, y) => x - y); return road(PL) + (a === b ? "" : as(`strip:${X5(a)},170,${X5(b)},170,7,#d2522e,5`, l(X5(a), 170, X5(b), 170, 'stroke="#d2522e" stroke-width="8"'))) + r(X5(a), 250, Math.max(4, X5(b) - X5(a)), 34, Y) + t(320, 308, km(b - a), 27); },
    read: (s) => { const d = Math.abs(PL[s.a][1] - PL[s.b][1]); return `<h2>從${PL[s.a][0]}到${PL[s.b][0]}</h2>${eq(`${km(d)}${d >= 1000 ? `<br>＝ ${d} 公尺` : ""}`)}<p>1 公里 ＝ 1000 公尺，記作 1 km。</p><p>走 1 公里大約要 15 分鐘；操場一圈 200 公尺，跑 5 圈就是 1 公里。</p>`; },
    task: () => { const [a, b] = shuf([0, 1, 2, 3, 4, 5]); const d = Math.abs(PL[a][1] - PL[b][1]); return { t: `找出兩個地方，距離剛好是 ${km(d)}。`, ok: (s) => Math.abs(PL[s.a][1] - PL[s.b][1]) === d }; },
    quiz: [
      () => { const a = ri(1, 9), b = pick([ri(1, 9) * 100, ri(5, 95), ri(105, 980)]); return { k: "公里換公尺", q: `${a} 公里 ${b} 公尺是幾公尺？`, a: N(a * 1000 + b, "公尺"), w: `${a} 公里是 ${a * 1000} 公尺，再加 ${b}，是 ${a * 1000 + b} 公尺。`, d: { a, b } }; },
      () => { const v = ri(1, 9) * 1000 + pick([ri(1, 9) * 100, ri(10, 90), ri(101, 990)]); return { k: "公尺換公里", q: `${v} 公尺是幾公里幾公尺？`, a: NS([["", Math.floor(v / 1000), "公里"], ["", v % 1000, "公尺"]]), w: `${v} ÷ 1000 ＝ ${Math.floor(v / 1000)}…${v % 1000}。`, d: { v } }; },
      () => { const a = ri(2, 5), b = ri(1, 4) * 100, d = ri(b / 100 + 1, 9) * 100, k = ri(1, a - 1); return { k: "相差多少", q: `從家到車站 ${a} 公里 ${b} 公尺，已經走了 ${k} 公里 ${d} 公尺，還要走幾公尺？`, a: N(a * 1000 + b - k * 1000 - d, "公尺"), w: `都換成公尺：${a * 1000 + b} − ${k * 1000 + d} ＝ ${a * 1000 + b - k * 1000 - d}。`, d: { a, b, d, k } }; },
      () => { const q = pick([["臺北到高雄的距離", "350 公里", ["350 公尺", "3 公里"]], ["走 15 分鐘的距離", "1 公里", ["1 公尺", "100 公里"]], ["一座籃球場的長", "28 公尺", ["28 公里", "28 公分"]], ["馬拉松賽跑的全程", "42 公里", ["42 公尺", "420 公里"]]]); return { k: "大約多遠", q: `${q[0]}，大約是多少？`, a: CH(q[1], q[2]), w: `${q[0]}大約是 ${q[1]}。`, d: { q } }; },
      () => { const n = ri(3, 9), a = pick([200, 300, 400]); return { k: "跑操場", q: `操場一圈 ${a} 公尺，跑了 ${n} 圈，一共是幾公尺？`, a: N(a * n, "公尺"), w: `${a} × ${n} ＝ ${a * n}，也就是 ${km(a * n)}。`, d: { n, a } }; },
    ],
  });

  // ---------- 二位小數 ----------
  const d2 = (v) => (v / 100).toFixed(2);
  const hund = (v, x, y, w, f = C) => as(`tray:${x},${y},${w},${w},#fbf4e4`, "") + rep(100, (i) => r(x + Math.floor(i / 10) * (w / 10), y + (i % 10) * (w / 10), w / 10, w / 10, i < v ? f : W, `stroke-width="1" data-h="${i < v ? 8 : 0}"`)) + r(x, y, w, w, "none");
  add("g4-decimal", {
    init: () => ({ v: 36 }), h: 330,
    tools: () => [btn("少 0.1", (s) => (s.v = Math.max(0, s.v - 10))), btn("少 0.01", (s) => (s.v = Math.max(0, s.v - 1))), btn("多 0.01", (s) => (s.v = Math.min(200, s.v + 1))), btn("多 0.1", (s) => (s.v = Math.min(200, s.v + 10)))],
    act: { set: (s, i) => (s.v = i) },
    draw: (s) => hund(Math.min(100, s.v), 10, 10, 300) + hund(Math.max(0, s.v - 100), 330, 10, 300) + rep(200, (i) => { const b = Math.floor(i / 100), j = i % 100; return `<g data-act="set" data-arg="${i + 1}"><rect x="${10 + b * 320 + Math.floor(j / 10) * 30}" y="${10 + (j % 10) * 30}" width="30" height="30" fill="transparent" stroke="none"/></g>`; }),
    read: (s) => { const v = s.v; return `<h2>塗了多少？</h2>${eq(`${d2(v)}　讀作${readNum(Math.floor(v / 100))}點${MP.D[Math.floor(v / 10) % 10]}${MP.D[v % 10]}`)}<p>一大片是 1，平分成 100 格，1 格是 0.01，也就是 ${F(1, 100)}。一直排 10 格是 0.1。</p><p>${Math.floor(v / 100)} 個 1、${Math.floor(v / 10) % 10} 個 0.1、${v % 10} 個 0.01。一共是 ${v} 個 0.01。</p>${v && v % 10 === 0 ? `<p>${d2(v)} 和 ${fx(v / 100)} 一樣大，最後的 0 可以不寫。</p>` : ""}`; },
    task: () => { const v = ri(5, 195); return { t: pick([`塗出 ${d2(v)}。`, `塗出 ${Math.floor(v / 10)} 個 0.1 和 ${v % 10} 個 0.01。`]), ok: (s) => s.v === v }; },
    quiz: [
      () => { const v = ri(11, 98); return { k: "看圖寫小數", q: "一整片是 1，塗色的部分是多少？", v: svg(hund(v, 210, 10, 220), 240), a: N(v / 100), w: `塗了 ${Math.floor(v / 10)} 排又 ${v % 10} 格，是 ${v} 個 0.01，就是 ${fx(v / 100)}。`, d: { v } }; },
      () => { const a = ri(1, 9), b = ri(0, 9), d = ri(1, 9); return { k: "合起來是多少", q: `${a} 個 1、${b} 個 0.1 和 ${d} 個 0.01 合起來是多少？`, a: N((a * 100 + b * 10 + d) / 100), w: `個位 ${a}、十分位 ${b}、百分位 ${d}，是 ${d2(a * 100 + b * 10 + d)}。`, d: { a, b, d } }; },
      () => { const a = ri(125, 890), b = pick([ri(1, 9) * 10, ri(15, 120)]), op = Math.random() < 0.5; return { k: "加減", q: `${fx(a / 100)} ${op ? "＋" : "−"} ${fx(b / 100)} ＝？`, a: N((op ? a + b : a - b) / 100), w: `小數點要對齊，位數不夠可以補 0：${d2(a)} ${op ? "＋" : "−"} ${d2(b)} ＝ ${d2(op ? a + b : a - b)}。`, d: { a, b, op } }; },
      () => { const a = ri(1, 8), L = [a / 10, a / 10 + 0.05, (a * 10 - ri(1, 9)) / 100, a / 100].map((x) => +x.toFixed(2)), m = Math.max(...L); return { k: "比大小", q: "哪一個數最大？位數多不一定比較大喔。", a: CH(fx(m), L.filter((x) => x !== m).map((x) => fx(x))), w: `從十分位開始比，最大的是 ${fx(m)}。`, d: { a, L, m } }; },
      () => { const v = ri(105, 890); return Math.random() < 0.5 ? { k: "公分換公尺", q: `${v} 公分是幾公尺？`, a: N(v / 100, "公尺"), w: `1 公分是 0.01 公尺，${v} 公分是 ${d2(v)} 公尺。`, d: { v } } : { k: "幾個 0.01", q: `${d2(v)} 是幾個 0.01？`, a: N(v, "個"), w: `1 是 100 個 0.01，${d2(v)} 是 ${v} 個 0.01。`, d: { v } }; },
    ],
  });

  // ---------- 小數乘整數 ----------
  add("g4-decimal-times", {
    init: () => ({ a: 4, n: 3, m: false }), h: 330,
    tools: (s) => [step("a", "每份", 1, 15, 1, (v) => (v / 10).toFixed(1)), step("n", "幾份", 2, 6), btn(s.m ? "分開" : "合起來", (x) => (x.m = !x.m))],
    draw: (s) => { const u = 20, one = (v, x, y, f, id) => rep(v, (i) => key(id + i, r(x + i * u, y, u, 34, f, 'stroke-width="1.4" data-h="9" data-mat="paint"'))); const cols = [C, Y, G, B, P, GL]; if (!s.m) return rep(s.n, (k) => t(40, 30 + k * 50, `第 ${k + 1} 份`, 19) + one(s.a, 90, 12 + k * 50, cols[k], `p${k}-`)); let j = 0; return rep(s.n, (k) => rep(s.a, (i) => { const x = j++; return key(`p${k}-${i}`, r(20 + (x % 10) * 19.4 + Math.floor(x / 10) % 3 * 210, 30 + Math.floor(x / 30) * 70, 19.4, 44, cols[k], 'stroke-width="1.4" data-h="8" data-mat="paint"')); })) + rep(Math.ceil(s.a * s.n / 10), (b) => as(`tray:${20 + (b % 3) * 210},${30 + Math.floor(b / 3) * 70},194,44,#fbf4e4,10,1,6`, r(20 + (b % 3) * 210, 30 + Math.floor(b / 3) * 70, 194, 44, "none", 'stroke-width="3.5"'))) + t(320, 312, "一個框是 1，每一小格是 0.1", 22); },
    read: (s) => { const v = s.a * s.n; return `<h2>${(s.a / 10).toFixed(1)} × ${s.n}</h2>${eq(`${(s.a / 10).toFixed(1)} × ${s.n} ＝ ${(v / 10).toFixed(1)}`)}<p>${(s.a / 10).toFixed(1)} 是 ${s.a} 個 0.1。${s.a} × ${s.n} ＝ ${v}，一共 ${v} 個 0.1，就是 ${(v / 10).toFixed(1)}。</p><p>先當整數乘，再把小數點放回去。${v % 10 ? "" : `${(v / 10).toFixed(1)} 就是 ${v / 10}。`}</p>`; },
    task: () => { const a = ri(3, 15), n = ri(2, 6); return { t: `算出 ${(a / 10).toFixed(1)} × ${n}，把它們合起來。`, ok: (s) => s.a === a && s.n === n && s.m }; },
    quiz: [
      () => { const a = ri(3, 98), n = ri(3, 9); return { k: "一位小數", q: `${fx(a / 10)} × ${n} ＝？`, a: N(+(a * n / 10).toFixed(1)), w: `${a} × ${n} ＝ ${a * n}，是 ${a * n} 個 0.1，等於 ${fx(a * n / 10)}。`, d: { a, n } }; },
      () => { const a = ri(105, 489), n = ri(2, 8); return { k: "二位小數", q: `${fx(a / 100)} × ${n} ＝？`, a: N(+(a * n / 100).toFixed(2)), w: `${a} × ${n} ＝ ${a * n}，是 ${a * n} 個 0.01，等於 ${fx(a * n / 100)}。`, d: { a, n } }; },
      () => { const a = ri(12, 48), n = ri(4, 9) * 10; return { k: "乘以整十", q: `${fx(a / 10)} × ${n} ＝？`, a: N(a * n / 10), w: `${fx(a / 10)} × 10 ＝ ${a}，再乘 ${n / 10}，是 ${a * n / 10}。`, d: { a, n } }; },
      () => { const a = ri(11, 35) * 5, n = ri(3, 8), q = pick([["一瓶果汁", "公升", "瓶"], ["一條緞帶", "公尺", "條"], ["一包糖", "公斤", "包"]]); return { k: "應用問題", q: `${q[0]} ${fx(a / 100)} ${q[1]}，${n} ${q[2]}一共是多少${q[1]}？`, a: N(+(a * n / 100).toFixed(2), q[1]), w: `${fx(a / 100)} × ${n} ＝ ${fx(a * n / 100)}。`, d: { a, n, q } }; },
      () => { const a = ri(12, 89), n = ri(3, 8), v = a * n; return { k: "小數點放哪裡", q: `已經知道 ${a} × ${n} ＝ ${v}，那 ${fx(a / 100)} × ${n} 是多少？`, a: CH(fx(v / 100), [v, v / 10, v / 1000].map((x) => fx(x))), w: `${fx(a / 100)} 是 ${a} 個 0.01，所以答案是 ${v} 個 0.01，就是 ${fx(v / 100)}。`, d: { a, n, v } }; },
    ],
  });

  // ---------- 假分數和帶分數 ----------
  const wheels = (n, d, y = 110, R = 78) => { const k = Math.max(1, Math.ceil(n / d)), w = Math.min(640 / k, R * 2 + 24), x0 = 320 - (k * w) / 2 + w / 2, R2 = Math.min(R, w / 2 - 10); return rep(k, (i) => as(`dish:${x0 + i * w},${y},${R2}`, "") + rep(d, (j) => MP.pie(x0 + i * w, y, R2, (j * 360) / d, ((j + 1) * 360) / d, i * d + j < n ? C : W, 'data-mat="maple" data-h="9"'))); };
  add("g4-mixed", {
    init: () => ({ d: 4, n: 7 }), h: 330,
    fix: (s) => { s.n = Math.min(s.n, s.d * 4); },
    tools: () => [step("d", "平分成", 2, 8), btn(`少一份`, (s) => (s.n = Math.max(1, s.n - 1))), btn(`多一份`, (s) => (s.n = Math.min(s.d * 4, s.n + 1)))],
    draw: (s) => wheels(s.n, s.d) + (() => { const w = 560, W4 = 4 * s.d, x = (v) => 40 + (v / W4) * w; return as("ruler:14,236,612,86", "") + l(40, 260, 600, 260) + rep(W4 + 1, (i) => l(x(i), i % s.d ? 253 : 244, x(i), i % s.d ? 267 : 276)) + rep(5, (i) => t(x(i * s.d), 300, i, 25)) + key("ptr", p(`M${x(s.n)} 251l-11 -22h22Z`, "#d2522e")); })(),
    read: (s) => { const w = Math.floor(s.n / s.d), m = s.n % s.d; return `<h2>${s.n} 個 ${F(1, s.d)}</h2>${eq(s.n < s.d ? `${F(s.n, s.d)}（真分數）` : m ? `${F(s.n, s.d)} ＝ ${w}${F(m, s.d)}` : `${F(s.n, s.d)} ＝ ${w}`)}<p>${s.n < s.d ? "分子比分母小，比 1 小，叫做真分數。" : `分子${m || s.n > s.d ? "大於" : "等於"}分母，叫做假分數。每 ${s.d} 份湊成 1 個：${s.n} ÷ ${s.d} ＝ ${w}${m ? `…${m}，寫成帶分數 ${w}${F(m, s.d)}` : ""}。`}</p>`; },
    task: () => { const d = ri(3, 8), w = ri(1, 3), m = ri(1, d - 1); return { t: `做出帶分數 ${w}${F(m, d)}，看看是幾個 ${F(1, d)}。`, ok: (s) => s.d === d && s.n === w * d + m }; },
    quiz: [
      () => { const d = ri(3, 9), w = ri(1, 5), m = ri(1, d - 1); return { k: "帶分數換假分數", q: `${w}${F(m, d)} 換成假分數是多少？`, a: FR(w * d + m, d), w: `${w} 是 ${w * d} 個 ${F(1, d)}，再加 ${m} 個，是 ${F(w * d + m, d)}。`, d: { d, w, m } }; },
      () => { const d = ri(3, 9), w = ri(1, 5), m = ri(1, d - 1); return { k: "假分數換帶分數", q: `${F(w * d + m, d)} 換成帶分數，整數部分是多少？剩下的分子是多少？`, a: NS([["整數", w, ""], ["分子", m, `（分母 ${d}）`]]), w: `${w * d + m} ÷ ${d} ＝ ${w}…${m}，是 ${w}${F(m, d)}。`, d: { d, w, m } }; },
      () => { const d = ri(3, 6), n = ri(d + 1, d * 3 - 1); return { k: "看圖寫分數", q: "一個圓是 1，塗色的部分用假分數怎麼寫？", v: svg(wheels(n, d, 90, 78), 180), a: FR(n, d), w: `每個圓平分成 ${d} 份，一共塗 ${n} 份，是 ${F(n, d)}。`, d: { d, n } }; },
      () => { const d = ri(4, 9), a = ri(1, 3) * d + ri(1, d - 1), b = ri(1, 2) * d + ri(1, d - 1); return { k: "加法", q: `${mix(a, d)} ＋ ${mix(b, d)} ＝ 多少？（用假分數寫）`, a: FR(a + b, d), w: `整數和整數加，分數和分數加，滿 ${d} 份就進 1：${mix(a + b, d)}，也就是 ${F(a + b, d)}。`, d: { d, a, b } }; },
      () => { const d = ri(4, 9), a = ri(2, d - 1), n = ri(3, 7); return { k: "分數的整數倍", q: `一瓶水 ${F(a, d)} 公升，${n} 瓶一共是多少公升？（用假分數寫）`, a: FR(a * n, d, { unit: "公升" }), w: `${a} 個 ${F(1, d)} 的 ${n} 倍，是 ${a * n} 個：${F(a * n, d)}${a * n > d ? ` ＝ ${mix(a * n, d)}` : ""}。`, d: { d, a, n } }; },
    ],
  });

  // ---------- 等值分數 ----------
  add("g4-equal", {
    init: () => ({ n: 2, d: 3, k: 1 }), h: 330,
    fix: (s) => { s.n = Math.min(s.n, s.d - 1); },
    tools: (s) => [step("d", "平分成", 2, 6), step("n", "塗", 1, s.d - 1), step("k", "每份再切成", 1, 5)],
    draw: (s) => { const w = 560, x = 40, bar = (d, n, y, f) => as(`tray:${x},${y},${w},78,#fbf4e4`, "") + rep(d, (i) => r(x + (i * w) / d, y, w / d, 78, i < n ? f : W, 'data-mat="maple" data-h="10"' + (d > 15 ? ' stroke-width="1.5"' : ""))); return bar(s.d, s.n, 26, C) + bar(s.d * s.k, s.n * s.k, 176, Y) + l(x + (w * s.n) / s.d, 12, x + (w * s.n) / s.d, 270, 'stroke="#d2522e" stroke-dasharray="7 6"') + t(320, 140, "長度一樣，切法不一樣", 23) + t(320, 300, `${s.n * s.k} / ${s.d * s.k}`, 30, 'class="mp-num"'); },
    read: (s) => `<h2>一樣大的分數</h2>${eq(`${F(s.n, s.d)} ＝ ${F(s.n * s.k, s.d * s.k)}`)}<p>每一份再切成 ${s.k} 小份，全部變成 ${s.d} × ${s.k} ＝ ${s.d * s.k} 份，塗的變成 ${s.n} × ${s.k} ＝ ${s.n * s.k} 份。</p><p>塗的長度沒有變，所以一樣大，叫做等值分數。分子和分母同乘一個數，大小不變。</p>`,
    task: () => { const d = ri(2, 6), n = ri(1, d - 1), k = ri(2, 5); return { t: `找出和 ${F(n, d)} 一樣大、分母是 ${d * k} 的分數。`, ok: (s) => s.n * d === n * s.d && s.d * s.k === d * k }; },
    quiz: [
      () => { const d = ri(2, 9), n = ri(1, d - 1), k = ri(2, 6); return { k: "找分子", q: `${F(n, d)} ＝ ${F("□", d * k)}，□ 是多少？`, a: N(n * k), w: `分母 ${d} × ${k} ＝ ${d * k}，分子也要 × ${k}：${n * k}。`, d: { d, n, k } }; },
      () => { const d = ri(3, 8), n = ri(1, d - 1), k = ri(2, 5); return { k: "找分母", q: `${F(n, d)} ＝ ${F(n * k, "□")}，□ 是多少？`, a: N(d * k), w: `分子 ${n} × ${k} ＝ ${n * k}，分母也要 × ${k}：${d * k}。`, d: { d, n, k } }; },
      () => { const d = ri(3, 7), n = ri(1, d - 1), k = ri(2, 4), f = (a, b) => F(a, b); const bad = [f(n + k, d + k), f(n * k, d * k + 1), f(n * k + 1, d * k), f(d, n * k + d)]; return { k: "哪一個一樣大", q: `哪一個分數和 ${F(n, d)} 一樣大？`, a: CH(f(n * k, d * k), bad.filter((_, i) => [[n + k, d + k], [n * k, d * k + 1], [n * k + 1, d * k], [d, n * k + d]][i][0] * d !== n * [[n + k, d + k], [n * k, d * k + 1], [n * k + 1, d * k], [d, n * k + d]][i][1])), w: `分子和分母都乘 ${k}，是 ${f(n * k, d * k)}。都加一樣的數不行。`, d: { d, n, k, bad } }; },
      () => { const q = pick([[1, 2, 0.5], [1, 5, 0.2], [2, 5, 0.4], [3, 5, 0.6], [4, 5, 0.8], [1, 4, 0.25], [3, 4, 0.75], [7, 20, 0.35], [9, 25, 0.36], [3, 20, 0.15]]); return { k: "分數和小數", q: `${F(q[0], q[1])} 用小數怎麼寫？`, a: N(q[2]), w: `換成分母是 ${q[2] * 10 % 1 ? 100 : 10} 的分數：${F(q[2] * 10 % 1 ? Math.round(q[2] * 100) : Math.round(q[2] * 10), q[2] * 10 % 1 ? 100 : 10)} ＝ ${q[2]}。`, d: { q } }; },
      () => { let a, b, d, e; do { d = ri(2, 6); e = d * ri(2, 3); a = ri(1, d - 1); b = ri(1, e - 1); } while (a * e === b * d); const x = a / d > b / e; return { k: "比大小", q: `${F(a, d)} 和 ${F(b, e)}，哪一個比較大？`, a: CH(x ? F(a, d) : F(b, e), [x ? F(b, e) : F(a, d), "一樣大"]), w: `${F(a, d)} ＝ ${F((a * e) / d, e)}，和 ${F(b, e)} 比，${x ? F(a, d) : F(b, e)} 比較大。`, d: { a, b, d, e, x } }; },
    ],
  });

  // ---------- 四邊形 ----------
  const QD = { 正方形: [[200, 70], [420, 70], [420, 290], [200, 290]], 長方形: [[130, 95], [490, 95], [490, 275], [130, 275]], 菱形: [[320, 40], [450, 180], [320, 320], [190, 180]], 平行四邊形: [[230, 80], [530, 80], [410, 280], [110, 280]], 梯形: [[230, 80], [400, 80], [520, 280], [110, 280]], 一般四邊形: [[200, 70], [460, 110], [500, 290], [120, 240]] };
  const QN = Object.keys(QD), par = (a, b, d, e) => Math.abs((b[0] - a[0]) * (e[1] - d[1]) - (b[1] - a[1]) * (e[0] - d[0])) < 1;
  const QI = { 正方形: "4 個直角，4 條邊都一樣長，兩組對邊都平行。", 長方形: "4 個直角，對邊一樣長，兩組對邊都平行。", 菱形: "4 條邊都一樣長，兩組對邊都平行，對角一樣大。", 平行四邊形: "兩組對邊都平行，對邊一樣長，對角一樣大。", 梯形: "只有一組對邊平行。", 一般四邊形: "沒有平行的對邊。" };
  add("g4-quad", {
    init: () => ({ n: "平行四邊形", m: "par", y: 60 }), h: 350,
    tools: () => [sel("n", "", QN.map((x) => [x, x])), sel("m", "看", [["par", "平行"], ["right", "直角"], ["len", "一樣長"], ["cut", "對角線"]])],
    draw: (s) => {
      const q = QD[s.n], col = ["#d2522e", "#287765"], e = seq(4, (i) => [q[i], q[(i + 1) % 4]]), len = e.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
      const P2 = [par(...e[0], ...e[2]), par(...e[1], ...e[3])];
      let o = poly(q, GL, 'data-mat="paint" data-h="9"');
      if (s.m === "par") e.forEach(([a, b], i) => { if (P2[i % 2]) { const dx = b[0] - a[0], dy = b[1] - a[1], k = 60 / Math.hypot(dx, dy); o += l(a[0] - dx * k, a[1] - dy * k, b[0] + dx * k, b[1] + dy * k, `stroke="${col[i % 2]}" stroke-dasharray="9 7"`) + as(`strip:${a[0]},${a[1]},${b[0]},${b[1]},9,${col[i % 2]},12`, l(a[0], a[1], b[0], b[1], `stroke="${col[i % 2]}" stroke-width="7"`)); } });
      if (s.m === "len") e.forEach(([a, b], i) => { const same = len.findIndex((v) => Math.abs(v - len[i]) < 1.5), n = len.filter((v) => Math.abs(v - len[i]) < 1.5).length; if (n > 1) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = (b[1] - a[1]) / len[i], dy = -(b[0] - a[0]) / len[i]; o += rep(same + 1, (j) => { const tx = ((b[0] - a[0]) / len[i]) * (j - same / 2) * 9, ty = ((b[1] - a[1]) / len[i]) * (j - same / 2) * 9; const T4 = [mx + tx - dx * 14, my + ty - dy * 14, mx + tx + dx * 14, my + ty + dy * 14]; return as(`strip:${T4},5.5,#d2522e,13`, l(...T4, 'stroke="#d2522e" stroke-width="5"')); }); } });
      if (s.m === "right") q.forEach((v, i) => { const a = q[(i + 3) % 4], b = q[(i + 1) % 4], u1 = [(a[0] - v[0]) / Math.hypot(a[0] - v[0], a[1] - v[1]), (a[1] - v[1]) / Math.hypot(a[0] - v[0], a[1] - v[1])], u2 = [(b[0] - v[0]) / Math.hypot(b[0] - v[0], b[1] - v[1]), (b[1] - v[1]) / Math.hypot(b[0] - v[0], b[1] - v[1])]; if (Math.abs(u1[0] * u2[0] + u1[1] * u2[1]) < 0.01) o += p(`M${v[0] + u1[0] * 26} ${v[1] + u1[1] * 26}l${u2[0] * 26} ${u2[1] * 26}l${-u1[0] * 26} ${-u1[1] * 26}`, "none", 'stroke="#d2522e" stroke-width="5"'); });
      if (s.m === "cut") o += l(...q[0], ...q[2], 'stroke="#d2522e" stroke-width="4"') + l(...q[1], ...q[3], 'stroke="#287765" stroke-width="4"');
      return o;
    },
    read: (s) => { const q = QD[s.n], k = (par(q[0], q[1], q[3], q[2]) ? 1 : 0) + (par(q[1], q[2], q[0], q[3]) ? 1 : 0); return `<h2>${s.n}</h2>${eq(s.m === "par" ? `${k} 組對邊平行` : s.m === "right" ? `${s.n === "正方形" || s.n === "長方形" ? 4 : 0} 個直角` : s.m === "len" ? (s.n === "正方形" || s.n === "菱形" ? "4 條邊都一樣長" : s.n === "長方形" || s.n === "平行四邊形" ? "兩組對邊各自一樣長" : "沒有一定一樣長的邊") : "對角線切成 4 塊")}<p>${QI[s.n]}</p><p>${{ par: "兩條直線怎麼延長都不會碰到，就是互相平行，中間的距離處處一樣寬。", right: "兩條直線相交成直角，就是互相垂直。", len: "畫一樣記號的邊一樣長。", cut: s.n === "正方形" || s.n === "菱形" ? "兩條對角線互相垂直。" : s.n === "長方形" ? "兩條對角線一樣長。" : "看看兩條對角線有沒有垂直、有沒有一樣長。" }[s.m]}</p>`; },
    task: () => { const q = pick([["只有一組對邊平行", ["梯形"]], ["有 4 個直角，而且 4 條邊一樣長", ["正方形"]], ["4 條邊一樣長，可是沒有直角", ["菱形"]], ["兩組對邊都平行，沒有直角，4 條邊沒有都一樣長", ["平行四邊形"]]]); return { t: `找出「${q[0]}」的四邊形。`, ok: (s) => q[1].includes(s.n) }; },
    quiz: [
      () => { const n = pick(QN.slice(0, 5)); const d = { 正方形: "4 個直角，4 條邊一樣長", 長方形: "4 個直角，4 條邊沒有都一樣長", 菱形: "4 條邊一樣長，沒有直角", 平行四邊形: "兩組對邊平行，沒有直角，4 條邊沒有都一樣長", 梯形: "只有一組對邊平行" }[n]; return { k: "猜猜我是誰", q: `${d}的四邊形叫做什麼？`, a: CH(n, shuf(QN.slice(0, 5).filter((x) => x !== n))), w: `${n}：${QI[n]}`, d: { n, d } }; },
      () => { const n = pick(["正方形", "長方形", "菱形", "平行四邊形", "梯形"]), k = n === "梯形" ? 1 : 2; return { k: "幾組平行", q: `這個四邊形有幾組對邊互相平行？`, v: svg(poly(QD[n].map(([x, y]) => [x * 0.6 + 130, y * 0.6]), G), 215), a: N(k, "組"), w: `這是${n}，${QI[n]}`, d: { n, k } }; },
      () => { const a = ri(5, 20), b = ri(a + 1, 30), n = pick(["長方形", "平行四邊形"]); return { k: "對邊一樣長", q: `一個${n}相鄰的兩條邊是 ${a} 公分和 ${b} 公分，四條邊一共長幾公分？`, a: N(2 * (a + b), "公分"), w: `對邊一樣長：(${a} ＋ ${b}) × 2 ＝ ${2 * (a + b)}。`, d: { a, b, n } }; },
      () => { const a = ri(45, 80); return { k: "對角一樣大", q: `平行四邊形的一個角是 ${a} 度，它對面的角是幾度？`, v: svg(poly([[240, 30], [480, 30], [400, 170], [160, 170]], B) + t(205, 150, `${a}°`, 24) + t(440, 52, "？", 26), 195), a: N(a, "度"), w: `平行四邊形的對角一樣大，是 ${a} 度。`, d: { a } }; },
      () => { const s0 = pick([["正方形的 4 條邊一樣長，所以正方形也是菱形", true], ["長方形有兩組平行的對邊，所以長方形也是平行四邊形", true], ["菱形一定有 4 個直角", false], ["梯形有兩組平行的對邊", false], ["兩條直線不會相交，中間一樣寬，就是互相平行", true], ["平行四邊形的 4 條邊一定都一樣長", false]]); return { k: "對還是不對", q: `「${s0[0]}。」這句話對嗎？`, a: CH(s0[1] ? "對" : "不對", ["對", "不對"]), w: s0[1] ? "對，符合它的條件就可以算。" : `不對。${s0[0].startsWith("菱形") ? QI.菱形 : s0[0].startsWith("梯形") ? QI.梯形 : QI.平行四邊形}`, d: { s0 } }; },
    ],
  });

  // ---------- 圖形的規律 ----------
  const MATCH = { sq: ["正方形", (n) => 3 * n + 1, 3, 4, "每多一個正方形，多 3 根"], tri: ["三角形", (n) => 2 * n + 1, 2, 3, "每多一個三角形，多 2 根"], house: ["小屋", (n) => 5 * n + 1, 5, 6, "每多一間小屋，多 5 根"] };
  const sticksOf = (k, n, w0 = 600) => { const u = Math.min(74, w0 / (k === "tri" ? n / 2 + 1 : n)), x0 = 320 - (k === "tri" ? ((n + 1) * u) / 4 : (n * u) / 2), y = 210, a = 'stroke-width="6" stroke="#b8793a"', L = (q, z) => as(`match:${q[0]},${q[1]},${z[0]},${z[1]}`, l(q[0], q[1], z[0], z[1], a)); if (k === "tri") { const h = u * 0.866, P2 = (i) => [x0 + (i * u) / 2, i % 2 ? y - h : y]; return rep(n + 1, (i) => L(P2(i), P2(i + 1))) + rep(n, (i) => L(P2(i), P2(i + 2))); } return L([x0, y], [x0, y - u]) + rep(n, (i) => { const x = x0 + i * u; return L([x + 2, y], [x + u - 2, y]) + L([x + 2, y - u], [x + u - 2, y - u]) + L([x + u, y], [x + u, y - u]) + (k === "house" ? L([x + 2, y - u - 3], [x + u / 2, y - u * 1.6]) + L([x + u / 2, y - u * 1.6], [x + u - 2, y - u - 3]) : ""); }); };
  add("g4-pattern", {
    init: () => ({ k: "sq", n: 3 }), h: 330,
    tools: () => [sel("k", "排", Object.keys(MATCH).map((x) => [x, MATCH[x][0]])), step("n", "幾個", 1, 10)],
    draw: (s) => sticksOf(s.k, s.n) + rep(5, (i) => { const n = i + 1; return r(70 + i * 100, 240, 100, 40, n === s.n ? Y : W) + t(120 + i * 100, 261, `${n} 個`, 21) + r(70 + i * 100, 280, 100, 40, n === s.n ? Y : W) + t(120 + i * 100, 301, `${MATCH[s.k][1](n)} 根`, 21); }),
    read: (s) => { const m = MATCH[s.k]; return `<h2>${s.n} 個${m[0]}要幾根？</h2>${eq(`${m[1](s.n)} 根`)}<p>第 1 個要 ${m[3]} 根。${m[4]}。</p><p>${m[3]} ＋ ${m[2]} × ${s.n - 1} ＝ ${m[1](s.n)}，或是 ${m[2]} × ${s.n} ＋ 1 ＝ ${m[1](s.n)}。</p><p>找到規律，不用排出來也能算第 100 個：${m[1](100)} 根。</p>`; },
    task: () => { const k = pick(Object.keys(MATCH)), n = ri(5, 10); return { t: `用 ${MATCH[k][1](n)} 根，剛好可以排幾個${MATCH[k][0]}？排出來看看。`, ok: (s) => s.k === k && s.n === n }; },
    quiz: [
      () => { const k = pick(Object.keys(MATCH)), n = ri(8, 20), m = MATCH[k]; return { k: "火柴棒", q: `照這樣排，${n} 個${m[0]}要用幾根？`, v: svg(sticksOf(k, 3), 240), a: N(m[1](n), "根"), w: `${m[4]}：${m[3]} ＋ ${m[2]} × ${n - 1} ＝ ${m[1](n)}。`, d: { k, n, m } }; },
      () => { const a = ri(3, 12), d = ri(3, 8), n = ri(8, 15); return { k: "第幾個數", q: `${seq(4, (i) => a + i * d).join("、")}、……，第 ${n} 個數是多少？`, a: N(a + d * (n - 1)), w: `每次多 ${d}，第 ${n} 個多了 ${n - 1} 次：${a} ＋ ${d} × ${n - 1} ＝ ${a + d * (n - 1)}。`, d: { a, d, n } }; },
      () => { const n = ri(6, 12); return { k: "正方形排列", q: `第 1 個圖 1 顆，第 2 個圖 4 顆，第 3 個圖 9 顆，第 ${n} 個圖有幾顆？`, v: svg(rep(3, (k) => rep((k + 1) ** 2, (i) => c(100 + k * 180 + (i % (k + 1)) * 40, 30 + Math.floor(i / (k + 1)) * 40, 15, B))), 140), a: N(n * n, "顆"), w: `每邊 ${n} 顆，${n} × ${n} ＝ ${n * n}。`, d: { n } }; },
      () => { const a = ri(11, 99), b = ri(11, 99), op = pick(["＋", "×"]), v = op === "＋" ? a + b : a * b; return { k: "奇數和偶數", q: `${a} ${op} ${b} 的答案是奇數還是偶數？不用真的算出來。`, a: CH(v % 2 ? "奇數" : "偶數", ["奇數", "偶數"]), w: `${a % 2 ? "奇數" : "偶數"} ${op} ${b % 2 ? "奇數" : "偶數"} ＝ ${v % 2 ? "奇數" : "偶數"}。看個位就知道。`, d: { a, b, op, v } }; },
      () => { const L = [ri(1, 4)], k = ri(2, 3); for (let i = 1; i < 5; i++) L.push(L[i - 1] * k); return { k: "每次變幾倍", q: `${L.slice(0, 4).join("、")}、（　），空格是多少？`, a: N(L[4]), w: `每次是前一個的 ${k} 倍，${L[3]} × ${k} ＝ ${L[4]}。`, d: { L, k } }; },
    ],
  });

  // ---------- 時間的計算 ----------
  const TU = { hm: ["時", "分", 60], ms: ["分", "秒", 60], dh: ["日", "時", 24] };
  const tw = (v, u) => `${Math.floor(v / u[2])} ${u[0]} ${v % u[2]} ${u[1]}`;
  const tdeal = (s, o = s.op, u = s.u) => { const k = TU[u][2]; let a = ri(2, 5) * k + ri(1, k - 1), b = ri(1, 2) * k + ri(1, k - 1); if (o === "+") { b = Math.floor(b / k) * k + ri(k - (a % k), k - 1); } else if (a % k >= b % k) { a = Math.floor(a / k) * k + ri(0, (b % k) - 1); } if (o === "-" && a <= b) a += k * 2; return Object.assign(s, { op: o, u, a, b, m: 0 }); };
  add("g4-time", {
    init: () => tdeal({}, "+", "hm"), h: 330,
    tools: (s) => { const z = (x) => Object.assign(x, { after: (q) => tdeal(q) }); return [z(sel("op", "", [["+", "加"], ["-", "減"]])), z(sel("u", "", [["hm", "時分"], ["ms", "分秒"], ["dh", "日時"]])), btn(s.m === 0 ? (s.op === "+" ? "合起來" : `借 1 ${TU[s.u][0]}`) : s.m === 1 ? (s.op === "+" ? `滿 ${TU[s.u][2]} ${TU[s.u][1]}進位` : "減掉") : "算完了", (q) => q.m++, s.m > 1), btn("換一題", (q) => tdeal(q))]; },
    draw: (s) => { const u = TU[s.u], k = u[2], cell = (x, y, v, f = W) => r(x, y, 150, 60, f, 'rx="6" data-mat="maple" data-h="10"') + t(x + 75, y + 32, v, 34, 'class="mp-num"'), row = (v, y, f) => cell(170, y, Math.floor(v / k), f) + cell(360, y, v % k, f); const raw = [Math.floor(s.a / k) + Math.floor(s.b / k), (s.a % k) + (s.b % k)], lent = [Math.floor(s.a / k) - 1, (s.a % k) + k], v = s.op === "+" ? s.a + s.b : s.a - s.b; return t(245, 26, u[0], 26) + t(435, 26, u[1], 26) + (s.op === "-" && s.m > 0 ? cell(170, 48, lent[0], Y) + cell(360, 48, lent[1], Y) : row(s.a, 48)) + row(s.b, 122) + t(120, 154, s.op === "+" ? "＋" : "−", 36) + l(100, 200, 540, 200, 'stroke-width="3.5"') + (s.op === "+" ? (s.m === 1 ? cell(170, 218, raw[0]) + cell(360, 218, raw[1], C) : s.m > 1 ? row(v, 218, G) : "") : s.m > 1 ? row(v, 218, G) : "") + (s.op === "+" && s.m === 1 ? t(320, 308, `${raw[1]} ${u[1]}滿 ${k} 了，換成 1 ${u[0]}`, 24) : ""); },
    read: (s) => { const u = TU[s.u], v = s.op === "+" ? s.a + s.b : s.a - s.b; return `<h2>${tw(s.a, u)} ${s.op === "+" ? "＋" : "−"} ${tw(s.b, u)}</h2>${s.m > 1 ? eq(tw(v, u)) : ""}<p>同單位的才能相加減。${s.op === "+" ? `${u[1]}滿 ${u[2]} 就換成 1 ${u[0]}。` : `${u[1]}不夠減，從${u[0]}借 1，變成 ${u[2]} ${u[1]}。`}</p><p>注意：這裡不是滿十進位，是滿 ${u[2]} 進位。</p>`; },
    task: () => { const o = pick(["+", "-"]), u = pick(["hm", "ms", "dh"]); return { t: `選「${o === "+" ? "加" : "減"}」和「${{ hm: "時分", ms: "分秒", dh: "日時" }[u]}」，一步一步算完。`, ok: (s) => s.op === o && s.u === u && s.m > 1 }; },
    quiz: [
      () => { const s = tdeal({}, "+", pick(["hm", "ms"])), u = TU[s.u], v = s.a + s.b; return { k: "加法", q: `${tw(s.a, u)} ＋ ${tw(s.b, u)} ＝？`, a: NS([["", Math.floor(v / 60), u[0]], ["", v % 60, u[1]]]), w: `${u[1]}：${s.a % 60} ＋ ${s.b % 60} ＝ ${(s.a % 60) + (s.b % 60)}，滿 60 換成 1 ${u[0]}。答案是 ${tw(v, u)}。`, d: { s, u, v } }; },
      () => { const s = tdeal({}, "-", pick(["hm", "ms"])), u = TU[s.u], v = s.a - s.b; return { k: "減法", q: `${tw(s.a, u)} − ${tw(s.b, u)} ＝？`, a: NS([["", Math.floor(v / 60), u[0]], ["", v % 60, u[1]]]), w: `${u[1]}不夠減，借 1 ${u[0]}變成 ${(s.a % 60) + 60} ${u[1]}。答案是 ${tw(v, u)}。`, d: { s, u, v } }; },
      () => { const a = ri(1, 4), b = ri(2, 20); return { k: "日和時", q: `${a * 24 + b} 小時是幾日幾小時？`, a: NS([["", a, "日"], ["", b, "小時"]]), w: `${a * 24 + b} ÷ 24 ＝ ${a}…${b}。`, d: { a, b } }; },
      () => { const s0 = ri(19, 22) * 60 + ri(0, 5) * 10, d = ri(16, 60) * 10, e = s0 + d - 1440; const dd = e < 0 ? 1440 - s0 + ri(30, 60) * 10 : d, ee = s0 + dd - 1440; return { k: "跨過半夜", q: `晚上 ${at(s0)} 睡覺，睡了 ${Math.floor(dd / 60)} 小時 ${dd % 60} 分，第二天幾時幾分起床？`, a: NS([["", Math.floor(ee / 60), "時"], ["", ee % 60, "分"]]), w: `到半夜 24:00 是 ${hm(1440 - s0)}，剩下 ${hm(ee)}，所以是 ${at(ee)}。`, d: { s0, d, e, dd, ee } }; },
      () => { const a = ri(61, 200); return { k: "換單位", q: `${a} 分是幾時幾分？`, a: NS([["", Math.floor(a / 60), "時"], ["", a % 60, "分"]]), w: `${a} ÷ 60 ＝ ${Math.floor(a / 60)}…${a % 60}。`, d: { a } }; },
    ],
  });

  // ---------- 立方公分 ----------
  const heap = (w = 3) => { const L = []; for (let x = 0; x < w; x++) for (let y = 0; y < 2 + (w > 3 ? 1 : 0); y++) for (let z = 0; z < ri(1, 3); z++) L.push([x, y, z]); return L; };
  // 小挑戰不能轉，所以越靠近看的人越矮，每一柱的頂端都看得到，不會有猜不到的積木
  const stairs = () => { const h = {}, L = []; for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) { const low = Math.max(1, h[[x - 1, y]] || 1, h[[x, y - 1]] || 1); h[[x, y]] = Math.min(4, low + ri(0, 1)); for (let z = 0; z < h[[x, y]]; z++) L.push([x, y, z]); } return L; };
  const LAY = [Y, G, B, C];
  add("g4-cube", {
    init: () => ({ L: heap(), lay: false }), view: { ratio: 0.62, az: -0.7, el: 0.55 },
    tools: (s) => [btn("換一堆", (q) => (q.L = heap(ri(3, 4)))), sel("lay", "", [[false, "同一個顏色"], [true, "一層一層上色"]]), btn("變成一排", (q) => { q.L = q.L.map((_, i) => [i % 6, Math.floor(i / 6), 0]); }), btn("全部清掉", (q) => (q.L = [[0, 0, 0]]))],
    act: { tap: (s, id) => { const [x, y] = id.split("_").map(Number), h = s.L.filter((q) => q[0] === x && q[1] === y).length; if (s.L.length < 40 && h < 5) s.L.push([x, y, h]); } },
    scene: (s) => S3.cubes(s.L, (q) => (s.lay ? LAY[q[2] % 4] : G), { tap: true, drop: 2.4 }),
    read: (s) => { const top = Math.max(...s.L.map((q) => q[2])) + 1, k = seq(top, (z) => s.L.filter((q) => q[2] === z).length); return `<h2>一共幾塊？</h2>${eq(`${s.L.length} 立方公分`)}<p>邊長 1 公分的正方體，體積是 1 立方公分，記作 1 cm³。</p><p>一層一層數：${k.map((x, i) => `第 ${i + 1} 層 ${x} 塊`).join("、")}。被擋住的也要算，轉一轉就看得到。</p><p>點一塊積木，會在上面再放一塊。換成別的樣子，塊數一樣，體積就一樣。</p>`; },
    task: () => { const n = ri(12, 24); return { t: `堆出體積 ${n} 立方公分的形狀。點積木可以往上加。`, ok: (s) => s.L.length === n }; },
    quiz: [
      () => { const L = stairs(); return { k: "數積木", q: "每塊積木是 1 立方公分，沒有懸空的積木。體積是多少立方公分？", v: pic3(S3.cubes(L), { az: -0.7, el: 0.62 }), a: N(L.length, "立方公分"), w: `一柱一柱數，被擋住的下面也有，一共 ${L.length} 塊。`, d: { L } }; },
      () => { const a = ri(3, 6), b = ri(2, 4); return { k: "一層有幾塊", q: `一層排 ${a} 塊長、${b} 塊寬，這一層的體積是多少立方公分？`, v: pic3(S3.cubes(MP.box3(a, b, 1)), { el: 0.75 }), a: N(a * b, "立方公分"), w: `${a} × ${b} ＝ ${a * b}。`, d: { a, b } }; },
      () => { const a = ri(2, 4), b = 2, h = ri(2, 4); return { k: "疊好幾層", q: `每層 ${a * b} 塊，疊了 ${h} 層，體積是多少立方公分？`, v: pic3(S3.cubes(MP.box3(a, b, h), (q) => LAY[q[2] % 4])), a: N(a * b * h, "立方公分"), w: `${a * b} × ${h} ＝ ${a * b * h}。`, d: { a, b, h } }; },
      () => { const n = ri(8, 20); return { k: "換個樣子", q: `${n} 塊 1 立方公分的積木，先排成一長條，再疊成一座塔。塔的體積是多少立方公分？`, a: N(n, "立方公分"), w: `樣子變了，塊數沒有變，體積還是 ${n} 立方公分。`, d: { n } }; },
      () => { const q = pick([["一顆骰子", "4 立方公分", ["4 公分", "4000 立方公分"]], ["一塊橡皮擦", "15 立方公分", ["15 平方公分", "15000 立方公分"]], ["一盒 250 毫升的牛奶", "250 立方公分", ["25 公分", "2 立方公分"]]]); return { k: "大約多大", q: `${q[0]}的體積大約是多少？`, a: CH(q[1], q[2]), w: `體積用立方公分表示，${q[0]}大約 ${q[1]}。`, d: { q } }; },
    ],
  });

  // ---------- 四則與簡算 ----------
  const K4 = [
    ["先乘除後加減", () => { const a = ri(3, 9), b = ri(3, 9), d = ri(10, 60); return pick([`${d} ＋ ${a} × ${b}`, `${a * b + d} − ${a} × ${b}`, `${d} ＋ ${a * b} ÷ ${a}`]); }],
    ["有括號", () => { const a = ri(3, 9), b = ri(2, 9), d = ri(3, 9); return pick([`( ${a} ＋ ${b} ) × ${d}`, `${d * (a + b)} ÷ ( ${a} ＋ ${b} )`, `${a * d + 40} − ( ${b} ＋ ${d} )`]); }],
    ["從左算到右", () => { const a = ri(3, 9), b = ri(2, 6), d = ri(2, 8); return pick([`${a * b * d} ÷ ${b} × ${d}`, `${a * 10} − ${b} ＋ ${d}`, `${a * b * d} ÷ ${b} ÷ ${d}`]); }],
  ];
  add("g4-expr", {
    ...MP.expr(K4),
    quiz: [
      () => { const e = K4[0][1](), v = MP.value(MP.parse(e))[0]; return { k: "先乘除後加減", q: `${MP.line(MP.parse(e))} ＝？`, a: N(v), w: `先算乘除，再算加減，答案是 ${v}。`, d: { e, v } }; },
      () => { const e = K4[1][1](), v = MP.value(MP.parse(e))[0]; return { k: "有括號", q: `${MP.line(MP.parse(e))} ＝？`, a: N(v), w: `先算括號裡面，答案是 ${v}。`, d: { e, v } }; },
      () => { const a = ri(12, 48), k = pick([[99, 100, -1], [101, 100, 1], [98, 100, -2], [102, 100, 2]]); return { k: "簡單的算法", q: `${a} × ${k[0]} ＝？（想想看怎麼算比較快）`, a: N(a * k[0]), w: `${k[0]} 看成 100 ${k[2] > 0 ? "＋" : "−"} ${Math.abs(k[2])}：${a * 100} ${k[2] > 0 ? "＋" : "−"} ${a * Math.abs(k[2])} ＝ ${a * k[0]}。`, d: { a, k } }; },
      () => { const a = ri(3, 9), q = pick([[25, 4], [125, 8], [5, 20]]); return { k: "湊成整數", q: `${q[0]} × ${a} × ${q[1]} ＝？`, a: N(q[0] * a * q[1]), w: `先算 ${q[0]} × ${q[1]} ＝ ${q[0] * q[1]}，再乘 ${a}，是 ${q[0] * a * q[1]}。`, d: { a, q } }; },
      () => { const a = ri(15, 45), n = ri(3, 6), pay = Math.ceil((a * n + 5) / 100) * 100; return { k: "把兩步寫成一個算式", q: `一枝筆 ${a} 元，買 ${n} 枝，付 ${pay} 元，找回多少？哪一個算式是對的？`, a: CH(`${pay} − ${a} × ${n}`, [`(${pay} − ${a}) × ${n}`, `${pay} ＋ ${a} × ${n}`, `${pay} − ${a} − ${n}`]), w: `付的錢減掉 ${n} 枝筆的錢：${pay} − ${a} × ${n} ＝ ${pay - a * n}。先乘後減，不用加括號。`, d: { a, n, pay } }; },
    ],
  });
})();
