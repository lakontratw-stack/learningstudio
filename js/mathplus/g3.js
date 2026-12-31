// 三年級：10000 以內的數、四位數加減、乘法、除法、公斤公克、圓、一位小數、分數加減、時間、規律、統計表、兩步驟
(function () {
  "use strict";
  const { add, ri, pick, shuf, seq, rep, sum, com, INK, G, Y, B, C, P, W, GL, GY, r, c, l, p, t, tf, pol, pie, key, tap, grab, as, svg, clock, F, eq, readNum, hm, at, fx, N, NS, FR, CH, OP, near, step, range, sel, btn } = MP;

  const pn = MP.placeNum({ places: ["千", "百", "十", "個"], start: [2, 0, 4, 5] });
  const axis = (a, b, n, marks, y = 70) => as(`ruler:12,${y - 16},616,72`, "") + l(40, y, 600, y) + rep(n + 1, (i) => l(40 + (i * 560) / n, y - 12, 40 + (i * 560) / n, y + 12)) + t(40, y + 34, a, 22) + t(600, y + 34, b, 22) + marks.map(([v, s]) => { const x = 40 + ((v - a) / (b - a)) * 560; return p(`M${x} ${y - 6}l-9 -18h18Z`, C) + t(x, y - 40, s, 26); }).join("");
  MP.axis = axis;
  add("g3-number", {
    ...pn,
    task: () => { const v = pick([ri(1001, 9899), ri(1, 9) * 1000 + ri(1, 99)]); return Math.random() < 0.6 ? { t: `排出「${readNum(v)}」。`, ok: (s) => pn.val(s) === v && s.cnt.every((x) => x < 10) } : { t: `用 ${Math.floor(v / 100) > 10 ? 10 : 10} 個百換成 1 個千，做出整千的數。`, ok: (s) => pn.val(s) > 0 && pn.val(s) % 1000 === 0 && s.cnt.every((x) => x < 10) }; },
    quiz: [
      () => { const v = pick([ri(1, 9) * 1000 + ri(1, 9), ri(1, 9) * 1000 + ri(1, 9) * 10, ri(1111, 9999), ri(1, 9) * 1000 + ri(1, 9) * 100 + ri(1, 9)]); return { k: "有 0 的數", q: `「${readNum(v)}」寫成數字是多少？`, a: N(v), w: `沒有的位要寫 0 佔住位置：${v}。`, d: { v } }; },
      () => { const a = ri(1, 8), b = ri(11, 19), d = ri(1, 9); return { k: "滿十進一位", q: `${a} 個千、${b} 個百和 ${d} 個十，合起來是多少？`, a: N(a * 1000 + b * 100 + d * 10), w: `${b} 個百是 1 個千和 ${b - 10} 個百，合起來是 ${a * 1000 + b * 100 + d * 10}。`, d: { a, b, d } }; },
      () => { const k = pick([100, 1000]), a = ri(1, 80) * 100, v = a + (k / 10) * ri(1, 9), s0 = k === 1000 ? Math.floor(a / 1000) * 1000 : a; const vv = s0 + (k / 10) * ri(1, 9); return { k: "數線", q: "箭頭指的數是多少？", v: svg(axis(s0, s0 + k, 10, [[vv, "？"]]), 125), a: N(vv), w: `從 ${s0} 到 ${s0 + k} 分成 10 格，每格是 ${k / 10}，所以是 ${vv}。`, d: { k, a, v, s0, vv } }; },
      () => { const v = ri(1200, 8800), list = [v, v + 90, v - 9, v + 9].map((x, i) => x), m = Math.min(...list); return { k: "比大小", q: "哪一個數最小？", a: CH(m, list.filter((x) => x !== m)), w: `從千位開始比，一樣就比下一位。最小的是 ${m}。`, d: { v, list, m } }; },
      () => { const a = ri(1, 7) * 1000 + ri(1, 9) * 100, k = pick([100, 200, 500]), list = seq(5, (i) => a + i * k), h = ri(2, 4); return { k: "跳著數", q: `${list.map((x, i) => (i === h ? "（　）" : x)).join("、")}，空格是多少？`, a: N(list[h]), w: `每次多 ${k}，所以是 ${list[h]}。`, d: { a, k, list, h } }; },
    ],
  });

  const g4 = (op) => { if (op === "+") return [ri(1250, 5890), ri(1150, 3980)]; const b = ri(1125, 4890); return [b + ri(1080, 4600), b]; };
  add("g3-addsub", {
    ...MP.regroup({ places: ["千", "百", "十", "個"], dec: 0, gen: g4 }),
    quiz: [
      () => { const [a, b] = g4("+"); return { k: "加法", q: `${a} ＋ ${b} ＝？`, a: N(a + b), w: `從個位加起，滿十就進位。答案是 ${a + b}。`, d: { a, b } }; },
      () => { const a = pick([3000, 4000, 5000, 6000, 8000]), b = ri(1234, a - 1100); return { k: "有很多 0 的減法", q: `${a} − ${b} ＝？`, a: N(a - b), w: `個位、十位、百位都是 0，要從千位一路拆過來。${a} − ${b} ＝ ${a - b}。`, d: { a, b } }; },
      () => { const [a, b] = g4("-"), n = pick([["農場", "顆蘋果"], ["圖書館", "本書"], ["郵局", "封信"]]); return { k: "應用問題", q: `${n[0]}原來有 ${a} ${n[1]}，送走一些以後剩下 ${b} ${n[1]}，送走了多少？`, a: N(a - b, n[1][0]), w: `原來的減掉剩下的：${a} − ${b} ＝ ${a - b}。`, d: { a, b, n } }; },
      () => { const a = ri(1200, 4800), b = ri(1200, 4800), e = Math.round(a / 1000) * 1000 + Math.round(b / 1000) * 1000; return { k: "先估再算", q: `${a} ＋ ${b}，先估估看：${Math.round(a / 1000) * 1000} ＋ ${Math.round(b / 1000) * 1000} 大約是 ${e}。正確的答案是多少？`, a: N(a + b), w: `${a} ＋ ${b} ＝ ${a + b}，和估的 ${e} 差不多，檢查合理。`, d: { a, b, e } }; },
      () => { const a = ri(1300, 4500), b = ri(1300, 4500), v = a + b, d = String(b), i = ri(1, 2); return { k: "蓋住的數字", q: `${a} ＋ ${d.slice(0, i)}□${d.slice(i + 1)} ＝ ${v}，□ 是多少？`, a: N(Number(d[i])), w: `${v} − ${a} ＝ ${b}，所以 □ 是 ${d[i]}。`, d: { a, b, v, d, i } }; },
    ],
  });

  const T3 = { a: [11, 99, 34], b: [2, 9, 6] };
  add("g3-times", {
    ...MP.area(T3),
    quiz: [
      () => { const a = ri(13, 89), b = ri(3, 9); return { k: "二位數乘", q: `${a} × ${b} ＝？`, a: N(a * b), w: `${Math.floor(a / 10) * 10} × ${b} ＝ ${Math.floor(a / 10) * 10 * b}，${a % 10} × ${b} ＝ ${(a % 10) * b}，合起來 ${a * b}。`, d: { a, b } }; },
      () => { const a = pick([ri(112, 389), ri(1, 7) * 100 + ri(2, 9)]), b = ri(3, 8); return { k: "三位數乘", q: `${a} × ${b} ＝？`, a: N(a * b), w: `百、十、個分別乘再加起來，是 ${a * b}。`, d: { a, b } }; },
      () => { const x = ri(2, 8) * 10, y = ri(2, 9), b = ri(3, 8); return { k: "看圖算", q: "長方形切成兩塊，兩塊合起來是多少？", v: svg(r(90, 40, 330, 120, G) + r(420, 40, 130, 120, Y) + t(255, 22, x, 26) + t(485, 22, y, 26) + t(55, 100, b, 26), 175), a: N((x + y) * b), w: `${x} × ${b} ＝ ${x * b}，${y} × ${b} ＝ ${y * b}，合起來 ${(x + y) * b}，就是 ${x + y} × ${b}。`, d: { x, y, b } }; },
      () => { const a = ri(15, 85), b = ri(3, 8), n = pick([["一箱有", "瓶牛奶", "箱", "瓶"], ["一張票", "元", "張", "元"], ["一排有", "個座位", "排", "個"]]); return { k: "應用問題", q: `${n[0]} ${a} ${n[1]}，${b} ${n[2]}一共是多少${n[3]}？`, a: N(a * b, n[3]), w: `${a} × ${b} ＝ ${a * b}。`, d: { a, b, n } }; },
      () => { const a = ri(16, 79), b = ri(4, 8), good = a * b, bad = Math.floor(a / 10) * b * 10 + ((a % 10) * b) % 10; return { k: "找找看哪裡錯", q: `小安算 ${a} × ${b}，寫了 ${bad === good ? good - 10 : bad}。正確的答案是多少？`, a: N(good), w: `${a % 10} × ${b} ＝ ${(a % 10) * b}，進位的 ${Math.floor(((a % 10) * b) / 10)} 不能忘記加。答案是 ${good}。`, d: { a, b, good, bad } }; },
    ],
  });

  add("g3-divide", {
    ...MP.divide({ places: ["百", "十", "個"], dec: 0, gen: () => { const d = ri(2, 6); return [ri(24, 96) + pick([0, 0, 100, 200]), d]; } }),
    quiz: [
      () => { const d = ri(3, 9), q = ri(3, 9), m = ri(1, d - 1); return { k: "有餘數", q: `${d * q + m} ÷ ${d} ＝ 多少，餘多少？`, a: NS([["商", q, ""], ["餘數", m, ""]]), w: `${d} × ${q} ＝ ${d * q}，還剩 ${m}。餘數一定比 ${d} 小。`, d: { d, q, m } }; },
      () => { const d = ri(2, 6), q = ri(12, 32); return { k: "二位數除", q: `${d * q} ÷ ${d} ＝？`, a: N(q), w: `先分十位，再分個位。${q} × ${d} ＝ ${d * q}，檢查沒錯。`, d: { d, q } }; },
      () => { const d = ri(3, 8), q = pick([ri(21, 98), ri(10, 12) * 10 + ri(1, 8)]); return { k: "三位數除", q: `${d * q} ÷ ${d} ＝？`, a: N(q), w: `從百位開始分，不夠分就和十位一起分。答案是 ${q}。`, d: { d, q } }; },
      () => { const d = ri(4, 8), q = ri(5, 12), m = ri(1, d - 1); return { k: "最少要幾個", q: `${d * q + m} 個人坐船，每艘船坐 ${d} 個人，最少要幾艘船才能全部坐完？`, a: N(q + 1, "艘"), w: `${d * q + m} ÷ ${d} ＝ ${q}…${m}，剩下的 ${m} 個人也要一艘，所以要 ${q + 1} 艘。`, d: { d, q, m } }; },
      () => { const d = ri(3, 9), q = ri(6, 15), m = ri(1, d - 1); return { k: "倒回去想", q: `一個數除以 ${d}，商是 ${q}，餘數是 ${m}。這個數是多少？`, a: N(d * q + m), w: `除數 × 商 ＋ 餘數：${d} × ${q} ＋ ${m} ＝ ${d * q + m}。`, d: { d, q, m } }; },
    ],
  });

  // ---------- 公斤和公克 ----------
  const kg = (g) => (g >= 1000 ? `${Math.floor(g / 1000)} 公斤${g % 1000 ? ` ${g % 1000} 公克` : ""}` : `${g} 公克`);
  const scale = (g, y = 0) => { const cx = 320, cy = 205 + y, R = 118; let o = c(cx, cy, R, W); for (let i = 0; i < 30; i++) { const a = (i / 30) * 360, u = i % 10 === 0 ? 24 : i % 5 === 0 ? 17 : 10, q = pol(cx, cy, R - 3, a), z = pol(cx, cy, R - 3 - u, a); o += l(q[0], q[1], z[0], z[1], `stroke-width="${i % 5 ? 1.4 : 2.6}"`); } [0, 1, 2].forEach((k) => { const q = pol(cx, cy, R - 49, k * 120); o += t(q[0], q[1], k ? `${k}kg` : "0", 22); }); const h = pol(cx, cy, R - 30, (g / 3000) * 360); return as("shelf:-18," + (338 + y) + ",676", "") + as("none", r(180, 55 + y, 280, 285, GL, 'rx="22"')) + as(`kscale:${cx},${cy},${R},${34 + y},${334 + y}`, o, "ink") + as(`hand:${cx},${cy},${R - 26},9,${(g / 3000) * 360},#d2522e,0,82`, l(cx, cy, h[0], h[1], 'stroke="#d2522e" stroke-width="6"')) + as(`pin:${cx},${cy},9,97`, c(cx, cy, 8, INK)) + as("none", r(150, 34 + y, 340, 18, Y, 'rx="8"')); };
  const EN = ["apple", "banana", "pineapple", "potato", "milk", "bread"], SZ = [42, 52, 88, 44, 84, 56]; // 立體的時候：真的水果
  const FOOD = [["🍎", "蘋果", 200], ["🍌", "香蕉", 100], ["🍍", "鳳梨", 1200], ["🥔", "馬鈴薯", 300], ["🥛", "牛奶", 900], ["🍞", "麵包", 400]];
  add("g3-weight", {
    init: () => ({ on: [0, 3] }), h: 464,
    tools: () => [btn("全部拿下來", (s) => (s.on = []))],
    act: { put: (s, i) => { if (s.on.length < 6 && sum(s.on.map((k) => FOOD[k][2])) + FOOD[i][2] < 3000) s.on.push(i); }, off: (s, i) => s.on.splice(i, 1) },
    draw: (s) => `<g transform="translate(0,44)">${scale(sum(s.on.map((k) => FOOD[k][2])), 5) + s.on.map((k, i) => tap("off", i, as(`stand:${EN[k]},${185 + i * 54},38,${SZ[k]},${22 + (i % 2) * 14},${(i * 47) % 60 - 30}`, t(185 + i * 54, 24, FOOD[k][0], 40)), `拿下${FOOD[k][1]}`)).join("") + FOOD.map((f, i) => tap("put", i, r(6 + i * 106, 352, 98, 66, W, 'rx="6" data-h="2" data-mat="matte"') + as(`stand:${EN[i]},${30 + i * 106},415,${[36, 44, 58, 38, 58, 46][i]},20,${i === 1 ? 24 : -18}`, t(30 + i * 106, 385, f[0], 32)) + t(79 + i * 106, 385, f[2], f[2] > 999 ? 18 : 21), `放上${f[1]} ${f[2]} 公克`)).join("")}</g>`,
    read: (s) => { const g = sum(s.on.map((k) => FOOD[k][2])); return `<h2>指針指著</h2>${eq(kg(g))}<p>${g >= 1000 ? `就是 ${g} 公克。` : ""}從 0 到 1 公斤有 10 小格，每一小格是 100 公克。</p><p>1 公斤 ＝ 1000 公克。一瓶大瓶的礦泉水大約 1 公斤，一顆蛋大約 60 公克。</p>`; },
    task: () => { const g = pick([500, 700, 1000, 1300, 1500, 1600, 2100, 2400]); return { t: `讓指針剛好指到 ${kg(g)}。`, ok: (s) => sum(s.on.map((k) => FOOD[k][2])) === g }; },
    quiz: [
      () => { const g = ri(3, 28) * 100; return { k: "讀秤面", q: "指針指著多少公克？", v: svg(scale(g, -20), 330), a: N(g, "公克"), w: `每小格 100 公克，是 ${kg(g)}，也就是 ${g} 公克。`, d: { g } }; },
      () => { const a = ri(1, 8), b = pick([ri(1, 9) * 100, ri(1, 9) * 10, ri(105, 980)]); return { k: "換單位", q: `${a} 公斤 ${b} 公克是幾公克？`, a: N(a * 1000 + b, "公克"), w: `${a} 公斤是 ${a * 1000} 公克，再加 ${b}，是 ${a * 1000 + b} 公克。`, d: { a, b } }; },
      () => { const a = ri(1, 4), b = ri(3, 9) * 100, d = ri(11 - b / 100, 9) * 100; return { k: "合起來", q: `西瓜重 ${a} 公斤 ${b} 公克，鳳梨重 1 公斤 ${d} 公克，一共重幾公斤幾公克？`, a: NS([["", a + 1 + Math.floor((b + d) / 1000), "公斤"], ["", (b + d) % 1000, "公克"]]), w: `${b} ＋ ${d} ＝ ${b + d} 公克，滿 1000 公克換成 1 公斤，一共 ${kg((a + 1) * 1000 + b + d)}。`, d: { a, b, d } }; },
      () => { const q = pick([["一枝鉛筆", "5 公克", ["5 公斤", "500 公克"]], ["一個三年級小朋友", "28 公斤", ["28 公克", "280 公斤"]], ["一顆蘋果", "200 公克", ["200 公斤", "2 公克"]], ["一包米", "3 公斤", ["3 公克", "300 公斤"]], ["一顆蛋", "60 公克", ["60 公斤", "6 公斤"]]]); return { k: "大約多重", q: `${q[0]}大約多重？`, a: CH(q[1], q[2]), w: `${q[0]}大約是 ${q[1]}。`, d: { q } }; },
      () => { const box = ri(2, 6) * 100, all = ri(15, 38) * 100; return { k: "扣掉盒子", q: `一盒水果連盒子重 ${kg(all)}，空盒子重 ${box} 公克，水果重幾公克？`, a: N(all - box, "公克"), w: `${all} − ${box} ＝ ${all - box}。`, d: { box, all } }; },
    ],
  });

  // ---------- 圓 ----------
  add("g3-circle", {
    init: () => ({ R: 4, a: 60, m: "r", dots: [] }), h: 360,
    tools: () => [step("R", "圓規打開", 2, 6, 1, (v) => `${v} 公分`), sel("m", "", [["r", "看半徑"], ["d", "看直徑"]]), btn("點一個點", (s) => s.dots.push(ri(0, 35) * 10)), btn("擦掉", (s) => (s.dots = []))],
    drag: { pen: (s, x, y) => { let a = (Math.atan2(x - 320, 180 - y) * 180) / Math.PI; s.a = (a + 360) % 360; } },
    draw: (s) => { const u = 28, R = s.R * u, q = pol(320, 180, R, s.a), z = pol(320, 180, R, s.a + 180); return rep(23, (i) => l(12 + i * u, 0, 12 + i * u, 360, 'stroke-width="1" opacity=".18"')) + rep(13, (i) => l(0, 12 + i * u, 640, 12 + i * u, 'stroke-width="1" opacity=".18"')) + c(320, 180, R, GL, 'fill-opacity=".8"') + s.dots.map((a) => { const e = pol(320, 180, R, a); return l(320, 180, e[0], e[1], 'stroke-dasharray="4 5"') + c(e[0], e[1], 7, B); }).join("") + (s.m === "d" ? l(z[0], z[1], q[0], q[1], 'stroke="#287765" stroke-width="6"') : l(320, 180, q[0], q[1], 'stroke="#d2522e" stroke-width="6"')) + c(320, 180, 7, INK) + t(304, 204, "圓心", 22) + grab("pen", as(`compass:320,180,${q[0]},${q[1]}`, c(q[0], q[1], 17, Y)) + `<circle cx="${q[0]}" cy="${q[1]}" r="32" fill="transparent" stroke="none"/>`); },
    read: (s) => `<h2>${s.m === "r" ? "半徑" : "直徑"}</h2>${eq(`半徑 ${s.R} 公分，直徑 ${s.R * 2} 公分`)}<p>${s.m === "r" ? "從圓心到圓周的直線就是半徑。拖著黃色的筆繞一圈，半徑一直都一樣長。" : "通過圓心、兩頭都在圓周上的直線就是直徑，是圓裡面最長的直線。"}</p><p>直徑是半徑的 2 倍。圓規打開多大，半徑就多長。</p>${s.dots.length ? `<p>圓周上的 ${s.dots.length} 個點，到圓心都是 ${s.R} 公分。</p>` : ""}`,
    task: () => { const d = ri(2, 6) * 2; return { t: `畫一個直徑 ${d} 公分的圓，再看直徑。`, ok: (s) => s.R * 2 === d && s.m === "d" }; },
    quiz: [
      () => { const R = ri(3, 25); return { k: "半徑和直徑", q: `一個圓的半徑是 ${R} 公分，直徑是幾公分？`, a: N(R * 2, "公分"), w: `直徑是半徑的 2 倍：${R} × 2 ＝ ${R * 2}。`, d: { R } }; },
      () => { const d = ri(3, 25) * 2; return { k: "圓規要打開多大", q: `要畫一個直徑 ${d} 公分的圓，圓規要打開幾公分？`, a: N(d / 2, "公分"), w: `圓規打開的長度是半徑：${d} ÷ 2 ＝ ${d / 2}。`, d: { d } }; },
      () => { const R = ri(2, 6), n = ri(2, 4); return { k: "圓排在長方形裡", q: `${n} 個一樣大的圓剛好排滿長方形，圓的半徑是 ${R} 公分。長方形的長是幾公分？`, v: svg(r(320 - n * 60, 20, n * 120, 120, W) + rep(n, (i) => c(320 - n * 60 + 60 + i * 120, 80, 60, G) + c(320 - n * 60 + 60 + i * 120, 80, 4, INK)), 160), a: N(n * R * 2, "公分"), w: `一個圓的直徑 ${R * 2} 公分，${n} 個是 ${R * 2} × ${n} ＝ ${n * R * 2}。`, d: { R, n } }; },
      () => { const lines = shuf([["甲", 200, 200, 90, 0], ["乙", 200, 0, 0, 0]]); const names = shuf(["甲", "乙", "丙"]), segs = [[pol(320, 110, 95, 60), pol(320, 110, 95, 240)], [pol(320, 110, 95, 20), pol(320, 110, 95, 150)], [[320, 110], pol(320, 110, 95, 300)]]; return { k: "找直徑", q: "哪一條線是直徑？", v: svg(c(320, 110, 95, GL) + c(320, 110, 5, INK) + segs.map((q, i) => l(q[0][0], q[0][1], q[1][0], q[1][1], `stroke="${["#d2522e", "#287765", "#7a4fa0"][i]}" stroke-width="5"`) + t(...(() => { const e = q[1], dx = e[0] - 320, dy = e[1] - 110, k = 118 / Math.hypot(dx, dy); return [320 + dx * k, 110 + dy * k]; })(), names[i], 26)).join(""), 230), a: CH(names[0], names), w: `直徑要通過圓心，兩頭都在圓周上。${names[1]}沒有通過圓心，${names[2]}是半徑。`, d: { lines, names, segs } }; },
      () => { const R = ri(5, 12), dd = pick([-2, 0, 3]); return { k: "在裡面還是外面", q: `一個圓的半徑是 ${R} 公分。有一個點離圓心 ${R + dd} 公分，它在哪裡？`, a: CH(dd < 0 ? "在圓的裡面" : dd ? "在圓的外面" : "剛好在圓周上", ["在圓的裡面", "在圓的外面", "剛好在圓周上"]), w: `圓周上的點離圓心都是 ${R} 公分，${R + dd} ${dd < 0 ? "比較短，在裡面" : dd ? "比較長，在外面" : "剛好一樣，在圓周上"}。`, d: { R, dd } }; },
    ],
  });

  // ---------- 一位小數 ----------
  const tenth = (v, x, y, w, live) => rep(Math.max(1, Math.ceil(v / 10)), (b) => { const X = x + (b % 3) * (w + 14), YY = y + Math.floor(b / 3) * 90; return as(`tray:${X},${YY},${w},66,#fbf4e4`, "") + rep(10, (i) => r(X + (i * w) / 10, YY, w / 10, 66, b * 10 + i < v ? C : W, 'stroke-width="1.6" data-mat="maple" data-h="8"')); });
  const d1 = (v) => (v / 10).toFixed(1);
  add("g3-decimal", {
    init: () => ({ v: 13 }), h: 330,
    tools: () => [btn("少 1", (s) => (s.v = Math.max(0, s.v - 10))), btn("少 0.1", (s) => (s.v = Math.max(0, s.v - 1))), btn("多 0.1", (s) => (s.v = Math.min(30, s.v + 1))), btn("多 1", (s) => (s.v = Math.min(30, s.v + 10)))],
    drag: { p: (s, x) => (s.v = Math.max(0, Math.min(30, Math.round((x - 30) / 19.33)))) },
    draw: (s) => rep(3, (b) => as(`tray:${13 + b * 210},30,194,110,#fbf4e4`, "") + rep(10, (i) => r(13 + b * 210 + i * 19.4, 30, 19.4, 110, b * 10 + i < s.v ? C : W, 'stroke-width="1.6" data-mat="maple" data-h="9"')) + t(110 + b * 210, 168, `第 ${b + 1} 個 1`, 21)) + as("ruler:6,226,628,88", "") + l(30, 250, 610, 250) + rep(31, (i) => l(30 + i * 19.33, i % 10 ? 242 : 232, 30 + i * 19.33, i % 10 ? 258 : 268)) + rep(4, (i) => t(30 + i * 193.3, 292, i, 26)) + grab("p", key("ptr", p(`M${30 + s.v * 19.33} 243l-13 -26h26Z`, "#d2522e") + `<rect x="${s.v * 19.33 - 5}" y="195" width="70" height="80" fill="transparent" stroke="none"/>`)),
    read: (s) => `<h2>塗了多少？</h2>${eq(`${d1(s.v)}　讀作${MP.D[Math.floor(s.v / 10)]}點${MP.D[s.v % 10]}`)}<p>1 平分成 10 份，1 份是 0.1，也就是 ${F(1, 10)}。</p><p>${s.v} 個 0.1 是 ${d1(s.v)}。${s.v >= 10 ? `滿 10 個 0.1 就是 1。` : ""}</p><p>1 毫米是 0.1 公分，所以 ${s.v} 毫米是 ${d1(s.v)} 公分。</p>`,
    task: () => { const v = ri(2, 29); return Math.random() < 0.5 ? { t: `塗出 ${d1(v)}。`, ok: (s) => s.v === v } : { t: `塗出 ${v} 個 0.1，看看是多少。`, ok: (s) => s.v === v }; },
    quiz: [
      () => { const v = ri(3, 27); return { k: "看圖寫小數", q: "一整條是 1，塗色的部分是多少？", v: svg(rep(3, (b) => rep(10, (i) => r(10 + b * 210 + i * 20, 15, 20, 70, b * 10 + i < v ? C : W, 'stroke-width="1.6"'))), 100), a: N(v / 10), w: `一共 ${v} 小格，每格 0.1，是 ${d1(v)}。`, d: { v } }; },
      () => { const v = ri(11, 95); return Math.random() < 0.5 ? { k: "幾個 0.1", q: `${v} 個 0.1 合起來是多少？`, a: N(v / 10), w: `10 個 0.1 是 1，${v} 個是 ${d1(v)}。`, d: { v } } : { k: "幾個 0.1", q: `${d1(v)} 是幾個 0.1 合起來的？`, a: N(v, "個"), w: `${Math.floor(v / 10)} 是 ${Math.floor(v / 10) * 10} 個 0.1，再加 ${v % 10} 個，一共 ${v} 個。`, d: { v } }; },
      () => { const a = ri(5, 48), b = ri(5, 48), op = Math.random() < 0.5 || a <= b; return { k: "加減", q: `${d1(a)} ${op ? "＋" : "−"} ${d1(b)} ＝？`, a: N((op ? a + b : a - b) / 10), w: `小數點對齊，${a} 個 0.1 ${op ? "加" : "減"} ${b} 個 0.1，是 ${op ? a + b : a - b} 個 0.1，就是 ${d1(op ? a + b : a - b)}。`, d: { a, b, op } }; },
      () => { const v = ri(12, 88), a = [v / 10, Math.floor(v / 10), (v + 7) / 10, Math.floor(v / 10) + 1], m = Math.max(...a); return { k: "比大小", q: "哪一個數最大？", a: CH(fx(m), a.filter((x) => x !== m).map((x) => fx(x))), w: `先比整數，再比小數點後面。最大的是 ${fx(m)}。`, d: { v, a, m } }; },
      () => { const v = ri(11, 98); return { k: "毫米和公分", q: `${v} 毫米是幾公分？`, a: N(v / 10, "公分"), w: `10 毫米是 1 公分，${v} 毫米是 ${d1(v)} 公分。`, d: { v } }; },
    ],
  });

  // ---------- 同分母的加減 ----------
  const strip = (n, k, x, y, w, h, f, from = 0, f2) => as(`tray:${x},${y},${w},${h},#fbf4e4`, "") + rep(n, (i) => r(x + (i * w) / n, y, w / n, h, i < from ? f2 : i < from + k ? f : W, i < from + k ? 'data-h="11"' : 'data-h="0"'));
  add("g3-fraction-add", {
    init: () => ({ op: "+", d: 8, a: 3, b: 2, m: false }), h: 330,
    fix: (s) => { s.a = Math.min(s.a, s.op === "+" ? s.d - 1 : s.d); s.b = Math.max(1, Math.min(s.b, s.op === "+" ? s.d - s.a : s.a)); if (s.op === "+" && s.a < 1) s.a = 1; },
    tools: (s) => [sel("op", "", [["+", "加"], ["-", "減"]]), step("d", "平分成", 3, 10), step("a", "第一段", 1, s.d), step("b", "第二段", 1, s.d), btn(s.m ? "分開" : s.op === "+" ? "接起來" : "拿走", (x) => (x.m = !x.m))],
    draw: (s) => { const w = 560, x = 40, u = w / s.d, seg = (k, x0, y, f, id, o = "") => rep(k, (i) => key(id + i, r(x0 + i * u, y, u, 62, f, o + (f === W ? ' data-h="0"' : ' data-h="11"')))); return strip(s.d, 0, x, 30, w, 62) + seg(s.a, x, 30, C, "a") + (s.op === "+" ? (s.m ? seg(s.b, x + s.a * u, 30, B, "b") : strip(s.d, 0, x, 130, w, 62) + seg(s.b, x, 130, B, "b")) : s.m ? seg(s.b, x + (s.a - s.b) * u, 30, W, "g", 'stroke-dasharray="5 5"') + seg(s.b, x + (s.a - s.b) * u, 130, GY, "b") : "") + t(320, 260, s.op === "+" ? "一格一樣大，直接數有幾格" : "從塗好的格子拿走", 24); },
    read: (s) => { const v = s.op === "+" ? s.a + s.b : s.a - s.b; return `<h2>${F(s.a, s.d)} ${s.op === "+" ? "＋" : "−"} ${F(s.b, s.d)}</h2>${s.m ? eq(`＝ ${F(v, s.d)}${v === s.d ? " ＝ 1" : ""}`) : ""}<p>每一格都是 ${F(1, s.d)}。${s.a} 個 ${F(1, s.d)} ${s.op === "+" ? "加" : "減"} ${s.b} 個 ${F(1, s.d)}，是 ${v} 個 ${F(1, s.d)}。</p><p>格子的大小沒有變，所以分母不變，只有分子加減。</p>`; },
    task: () => { const d = ri(4, 9), a = ri(1, d - 2), b = ri(1, d - a); return { t: `做出 ${F(a, d)} ＋ ${F(b, d)}，再接起來。`, ok: (s) => s.op === "+" && s.d === d && s.a === a && s.b === b && s.m }; },
    quiz: [
      () => { const d = ri(5, 12), a = ri(1, d - 2), b = ri(1, d - a - 1); return { k: "加法", q: `${F(a, d)} ＋ ${F(b, d)} ＝？`, a: FR(a + b, d), w: `${a} 個加 ${b} 個 ${F(1, d)}，是 ${F(a + b, d)}。分母不要加。`, d: { d, a, b } }; },
      () => { const d = ri(5, 12), a = ri(3, d - 1), b = ri(1, a - 1); return { k: "減法", q: `${F(a, d)} − ${F(b, d)} ＝？`, a: FR(a - b, d), w: `${a} 個減 ${b} 個 ${F(1, d)}，是 ${F(a - b, d)}。`, d: { d, a, b } }; },
      () => { const d = ri(4, 10), b = ri(1, d - 1); return { k: "從 1 減", q: `一條緞帶長 1 公尺，用掉 ${F(b, d)} 公尺，還剩幾公尺？`, v: svg(strip(d, b, 40, 20, 560, 60, C), 100), a: FR(d - b, d, { unit: "公尺" }), w: `1 公尺是 ${F(d, d)} 公尺，${F(d, d)} − ${F(b, d)} ＝ ${F(d - b, d)}。`, d: { d, b } }; },
      () => { const d = ri(5, 10), [a, b] = shuf(seq(d - 1, (i) => i + 1)).slice(0, 2); return { k: "比大小", q: `${F(a, d)} 和 ${F(b, d)}，哪一個比較大？`, a: CH(F(Math.max(a, b), d), [F(Math.min(a, b), d), "一樣大"]), w: `每一格一樣大，${Math.max(a, b)} 格比 ${Math.min(a, b)} 格多。`, d: { d, a, b } }; },
      () => { const d = ri(5, 10), a = ri(1, d - 2), v = ri(a + 1, d); return { k: "空格是多少", q: `${F(a, d)} ＋ ${F("□", d)} ＝ ${v === d ? 1 : F(v, d)}，□ 是多少？`, a: N(v - a), w: `${v === d ? `1 就是 ${F(d, d)}，` : ""}${v} − ${a} ＝ ${v - a}。`, d: { d, a, v } }; },
    ],
  });

  // ---------- 經過多久 ----------
  const lineT = (a, b, lo, hi, show) => { const X = (m) => 40 + ((m - lo) / (hi - lo)) * 560; return as("ruler:14,58,612,88", "") + l(40, 90, 600, 90, 'stroke-width="4"') + rep((hi - lo) / 60 + 1, (i) => l(X(lo + i * 60), 76, X(lo + i * 60), 104) + t(X(lo + i * 60), 128, `${(lo / 60 + i) % 24}時`, hi - lo > 480 ? 17 : 21)) + r(X(a), 60, Math.max(3, X(b) - X(a)), 30, C, 'fill-opacity=".85"') + (show ? t((X(a) + X(b)) / 2, 38, hm(b - a), 24) : ""); };
  add("g3-time", {
    init: () => ({ a: 530, b: 690 }), h: 375,
    fix: (s) => { s.a = Math.max(420, Math.min(1080, s.a)); s.b = Math.max(s.a, Math.min(1200, s.b)); },
    tools: () => [step("a", "開始", 420, 1080, 10, at), step("b", "結束", 420, 1200, 10, at)],
    draw: (s) => { const lo = Math.floor(s.a / 60) * 60, hi = Math.max(lo + 240, Math.ceil(s.b / 60) * 60); const h1 = Math.ceil(s.a / 60) * 60, X = (m) => 40 + ((m - lo) / (hi - lo)) * 560; return lineT(s.a, s.b, lo, hi, true) + (h1 < s.b && h1 > s.a ? l(X(h1), 60, X(h1), 90, 'stroke-dasharray="3 3"') : "") + clock(170, 262, 96, s.a) + clock(470, 262, 96, s.b) + t(320, 262, "→", 44); },
    read: (s) => { const h1 = Math.ceil(s.a / 60) * 60, d = s.b - s.a; return `<h2>從 ${at(s.a)} 到 ${at(s.b)}</h2>${eq(`經過 ${hm(d)}`)}<p>${h1 > s.a && h1 < s.b ? `先到整點：${at(s.a)} 到 ${at(h1)} 是 ${h1 - s.a} 分，再到 ${at(s.b)} 是 ${hm(s.b - h1)}，合起來 ${hm(d)}。` : "直接看差了幾時幾分。"}</p><p>1 日有 24 小時，1 小時有 60 分，1 分有 60 秒。${s.a >= 780 ? `${Math.floor(s.a / 60)} 時就是下午 ${Math.floor(s.a / 60) - 12} 時。` : ""}</p>`; },
    task: () => { const a = ri(43, 70) * 10, d = ri(4, 18) * 10; return { t: `從 ${at(a)} 開始，做 ${hm(d).replace("0 時 ", "")}，什麼時候結束？`, ok: (s) => s.a === a && s.b === a + d }; },
    quiz: [
      () => { const a = ri(85, 150) * 5, d = ri(9, 30) * 5; return { k: "經過多久", q: `電影從 ${at(a)} 演到 ${at(a + d)}，演了幾時幾分？`, a: NS([["", Math.floor(d / 60), "時"], ["", d % 60, "分"]]), w: `先到整點再往後算，一共 ${hm(d)}，也就是 ${d} 分。不滿 1 小時的話，時填 0。`, d: { a, d } }; },
      () => { const h = ri(13, 22); return { k: "24 時制", q: `${h} 時是下午（或晚上）幾時？`, a: N(h - 12, "時"), w: `${h} − 12 ＝ ${h - 12}。`, d: { h } }; },
      () => { const a = ri(1, 5), b = ri(5, 55); return Math.random() < 0.5 ? { k: "換單位", q: `${a} 小時 ${b} 分是幾分？`, a: N(a * 60 + b, "分"), w: `${a} × 60 ＝ ${a * 60}，再加 ${b}，是 ${a * 60 + b}。`, d: { a, b } } : { k: "換單位", q: `${a} 分 ${b} 秒是幾秒？`, a: N(a * 60 + b, "秒"), w: `${a} × 60 ＝ ${a * 60}，再加 ${b}，是 ${a * 60 + b}。`, d: { a, b } }; },
      () => { const a = ri(1, 3), b = ri(2, 20); return { k: "日和小時", q: `${a} 日 ${b} 小時是幾小時？`, a: N(a * 24 + b, "小時"), w: `${a} × 24 ＝ ${a * 24}，再加 ${b}，是 ${a * 24 + b}。`, d: { a, b } }; },
      () => { const e = ri(110, 190) * 5, d = ri(5, 18) * 5, a = e - d; return { k: "什麼時候出發", q: `要在 ${at(e)} 到學校，路上要走 ${d} 分鐘，最晚幾時幾分要出發？`, a: NS([["", Math.floor(a / 60), "時"], ["", a % 60, "分"]]), w: `${at(e)} 往回算 ${d} 分鐘，是 ${at(a)}。`, d: { e, d, a } }; },
    ],
  });

  // ---------- 規律 ----------
  const mark = (k, x, y, R = 24) => [c(x, y, R, C), r(x - R, y - R, R * 2, R * 2, B), p(`M${x} ${y - R}L${x + R} ${y + R}H${x - R}Z`, Y), p(`M${x} ${y - R}L${x + R} ${y}L${x} ${y + R}L${x - R} ${y}Z`, G)][k];
  const NM = ["圓形", "正方形", "三角形", "菱形"];
  const ring3 = () => pick([[0, 1], [0, 0, 1], [0, 1, 2], [0, 1, 1], [0, 1, 0, 2], [2, 3, 3], [1, 2, 0, 0]]).map((x, _, a) => x);
  add("g3-pattern", {
    init: () => ({ p: [0, 1, 2], n: 8, cut: false }), h: 270,
    tools: () => [step("n", "看第幾個", 1, 40), sel("cut", "", [[false, "排成一排"], [true, "照規律斷開"]]), btn("換一種規律", (s) => { s.p = shuf([0, 1, 2, 3]).length && ring3(); })],
    draw: (s) => { const k = s.p.length, n = 40, per = s.cut ? k * Math.floor(12 / k) : 10, w = 640 / (s.cut ? per + Math.floor(12 / k) : 10), rows = Math.min(4, Math.ceil(n / per)); return rep(rows * per, (i) => { const col = i % per, x = (s.cut ? col + Math.floor(col / k) : col) * w + w / 2, y = 34 + Math.floor(i / per) * 64; return i < n ? key("m" + i, `<g opacity="${i < s.n ? 1 : 0.18}">${mark(s.p[i % k], x, y, 19)}</g>` + (i === s.n - 1 ? c(x, y, 29, "none", 'stroke="#d2522e" stroke-width="4"') : "")) : ""; }); },
    read: (s) => { const k = s.p.length, q = Math.floor(s.n / k), m = s.n % k; return `<h2>第 ${s.n} 個是什麼？</h2>${eq(NM[s.p[(s.n - 1) % k]])}<p>每 ${k} 個重複一次：${s.p.map((x) => NM[x]).join("、")}。</p><p>${s.n} ÷ ${k} ＝ ${q}…${m}，${m ? `餘 ${m}，就是一組裡的第 ${m} 個。` : "剛好整除，就是一組裡的最後一個。"}</p>`; },
    task: () => { const n = ri(12, 38); return { t: `先猜第 ${n} 個是什麼，再把數字調到 ${n} 看看。`, ok: (s) => s.n === n }; },
    quiz: [
      () => { const q = ring3(), n = ri(14, 50); return { k: "重複的規律", q: `照這個規律排下去，第 ${n} 個是什麼？`, v: svg(rep(q.length * 3 > 10 ? 10 : q.length * 3, (i) => mark(q[i % q.length], 40 + i * 62, 40, 22)), 80), a: CH(NM[q[(n - 1) % q.length]], NM.filter((x, i) => q.includes(i))), w: `每 ${q.length} 個重複，${n} ÷ ${q.length} 餘 ${n % q.length}，${n % q.length ? `是一組裡的第 ${n % q.length} 個` : "是一組裡的最後一個"}，${NM[q[(n - 1) % q.length]]}。`, d: { q, n } }; },
      () => { const a = ri(2, 20), d = ri(3, 9), dn = Math.random() < 0.4, s0 = dn ? a + d * 6 : a, L = seq(5, (i) => s0 + (dn ? -1 : 1) * i * d), h = ri(3, 4); return { k: "數的規律", q: `${L.map((x, i) => (i === h ? "（　）" : x)).join("、")}，空格是多少？`, a: N(L[h]), w: `每次${dn ? "少" : "多"} ${d}，是 ${L[h]}。`, d: { a, d, dn, s0, L, h } }; },
      () => { const n = ri(5, 12); return { k: "長大的圖形", q: `第 1 排 1 個，第 2 排 3 個，第 3 排 5 個，照這個規律，第 ${n} 排有幾個？`, v: svg(rep(3, (i) => rep(i * 2 + 1, (j) => c(320 + (j - i) * 50, 30 + i * 50, 19, G))), 160), a: N(n * 2 - 1, "個"), w: `每一排多 2 個：第 ${n} 排是 ${n} × 2 − 1 ＝ ${n * 2 - 1}。`, d: { n } }; },
      () => { const q = pick([2, 3, 4]), n = ri(15, 40), pos = 1, cnt = Math.ceil(n / (q + 1)); return { k: "一共有幾個", q: `1 顆紅珠子、${q} 顆白珠子，一直重複串下去，一共串了 ${n} 顆，紅珠子有幾顆？`, a: N(cnt, "顆"), w: `每 ${q + 1} 顆一組，每組的第 1 顆是紅的。${n} ÷ ${q + 1} ＝ ${Math.floor(n / (q + 1))}…${n % (q + 1)}，所以有 ${cnt} 顆。`, d: { q, n, pos, cnt } }; },
      () => { const w = "日一二三四五六", k = ri(0, 6), n = ri(10, 40); return { k: "星期的規律", q: `今天是星期${w[k]}，再過 ${n} 天是星期幾？`, a: CH(`星期${w[(k + n) % 7]}`, [1, 2, 5].map((x) => `星期${w[(k + n + x) % 7]}`)), w: `7 天重複一次，${n} ÷ 7 餘 ${n % 7}，從星期${w[k]}往後數 ${n % 7} 天。`, d: { w, k, n } }; },
    ],
  });

  // ---------- 統計表 ----------
  const TB = () => { const q = pick([[["三年一班", "三年二班", "三年三班"], ["游泳", "跳繩", "籃球", "跑步"], "人"], [["星期一", "星期二", "星期三"], ["牛奶", "豆漿", "果汁", "紅茶"], "瓶"], [["上午", "中午", "下午"], ["大人", "小孩", "學生", "老人"], "人"]]); return { r: q[0], c: q[1], u: q[2], v: q[0].map(() => q[1].map(() => ri(3, 25))) }; };
  const table = (d, hide = [], hot = [], live) => { const cw = 640 / (d.c.length + 2), h = 56, val = (i, j) => (i === d.r.length ? (j === d.c.length ? sum(d.v.flat()) : sum(d.v.map((x) => x[j]))) : j === d.c.length ? sum(d.v[i]) : d.v[i][j]); const cells = []; const put = (x, y, s, f, k) => cells.push(r(x * cw, y * h, cw, h, f, 'stroke-width="1.6"') + t(x * cw + cw / 2, y * h + h / 2 + 1, s, String(s).length > 3 ? 19 : 23)); put(0, 0, "", GL); [...d.c, "合計"].forEach((x, j) => put(j + 1, 0, x, GL)); [...d.r, "合計"].forEach((n, i) => { put(0, i + 1, n, GL); seq(d.c.length + 1, (j) => { const id = `${i}-${j}`, s = hide.includes(id) ? "？" : val(i, j), f = hot.includes(id) ? Y : i === d.r.length || j === d.c.length ? "#f3efe2" : W; const g = r((j + 1) * cw, (i + 1) * h, cw, h, f, 'stroke-width="1.6"') + t((j + 1) * cw + cw / 2, (i + 1) * h + h / 2 + 1, s, 23); cells.push(live ? tap("cell", id, g, `${n} ${d.c[j] || "合計"}`) : g); }); }); return cells.join(""); };
  add("g3-table", {
    init: () => ({ d: TB(), at: "0-1" }), h: 284,
    tools: () => [btn("換一張表", (s) => { s.d = TB(); s.at = "0-0"; })],
    act: { cell: (s, id) => (s.at = String(id)) },
    draw: (s) => { const [i, j] = s.at.split("-").map(Number); return table(s.d, [], [...seq(s.d.c.length + 1, (k) => `${i}-${k}`), ...seq(s.d.r.length + 1, (k) => `${k}-${j}`)].filter((x) => x === s.at), true); },
    read: (s) => { const [i, j] = s.at.split("-").map(Number), d = s.d, R = d.r.length, K2 = d.c.length; if (i === R && j === K2) return `<h2>全部的合計</h2>${eq(`${sum(d.v.flat())} ${d.u}`)}<p>橫的合計加起來，和直的合計加起來，都是這個數。不一樣就表示有地方算錯了。</p>`; if (j === K2) return `<h2>${d.r[i]}一共</h2>${eq(`${d.v[i].join(" ＋ ")} ＝ ${sum(d.v[i])} ${d.u}`)}<p>把這一橫排加起來。</p>`; if (i === R) return `<h2>${d.c[j]}一共</h2>${eq(`${d.v.map((x) => x[j]).join(" ＋ ")} ＝ ${sum(d.v.map((x) => x[j]))} ${d.u}`)}<p>把這一直排加起來。</p>`; return `<h2>${d.r[i]}、${d.c[j]}</h2>${eq(`${d.v[i][j]} ${d.u}`)}<p>橫的看「${d.r[i]}」，直的看「${d.c[j]}」，交叉的那一格就是答案。點「合計」看看怎麼來的。</p>`; },
    task: (s) => { const i = ri(0, 2), j = ri(0, 3); return { t: `點出「${s.d.r[i]}」的「${s.d.c[j]}」那一格。`, ok: (x) => x.at === `${i}-${j}` }; },
    quiz: [
      () => { const d = TB(), i = ri(0, 2), j = ri(0, 3); return { k: "查表", q: `${d.r[i]}的${d.c[j]}有多少${d.u}？`, v: svg(table(d), 284), a: N(d.v[i][j], d.u), w: `橫的找${d.r[i]}，直的找${d.c[j]}，是 ${d.v[i][j]}。`, d: { d, i, j } }; },
      () => { const d = TB(), i = ri(0, 2); return { k: "算合計", q: "「？」是多少？", v: svg(table(d, [`${i}-4`]), 284), a: N(sum(d.v[i]), d.u), w: `${d.v[i].join(" ＋ ")} ＝ ${sum(d.v[i])}。`, d: { d, i } }; },
      () => { const d = TB(), i = ri(0, 2), j = ri(0, 3); return { k: "找不見的數", q: "「？」是多少？", v: svg(table(d, [`${i}-${j}`]), 284), a: N(d.v[i][j], d.u), w: `用合計減掉其他的：${sum(d.v[i])} − ${sum(d.v[i]) - d.v[i][j]} ＝ ${d.v[i][j]}。`, d: { d, i, j } }; },
      () => { let d, tot; do { d = TB(); tot = d.c.map((_, j) => sum(d.v.map((x) => x[j]))); } while (tot.filter((x) => x === Math.max(...tot)).length > 1); const m = Math.max(...tot); return { k: "最多的是哪一種", q: "合起來看，哪一種最多？", v: svg(table(d), 284), a: CH(d.c[tot.indexOf(m)], d.c), w: `看最下面的合計，${d.c[tot.indexOf(m)]} ${m} ${d.u}最多。`, d: { d, tot, m } }; },
      () => { let d, a, b, j; do { d = TB(); j = ri(0, 3); [a, b] = shuf([0, 1, 2]); } while (d.v[a][j] <= d.v[b][j]); return { k: "相差多少", q: `${d.c[j]}：${d.r[a]}比${d.r[b]}多多少${d.u}？`, v: svg(table(d), 284), a: N(d.v[a][j] - d.v[b][j], d.u), w: `${d.v[a][j]} − ${d.v[b][j]} ＝ ${d.v[a][j] - d.v[b][j]}。`, d: { d, a, b, j } }; },
    ],
  });

  const S3 = [
    ["先乘再除", () => { const a = ri(3, 8), k = ri(3, 6), b = pick([2, 3, 4, 6].filter((x) => (a * k) % x === 0).concat((a * k) % 2 ? [a] : [])); return { q: `一盒有 ${a} 枝筆，${k} 盒的筆平分給 ${b} 個人，每個人有幾枝？`, bars: [["全部", seq(k, () => [a, a, G])], ["平分", seq(b, (i) => [(a * k) / b, i ? "" : (a * k) / b, Y, 2])]], steps: [["一共有幾枝", `${a} × ${k} ＝ ${a * k}`], ["每個人有幾枝", `${a * k} ÷ ${b} ＝ ${(a * k) / b}`]], a: (a * k) / b, unit: "枝" }; }],
    ["先除再乘", () => { const a = ri(3, 9), k = ri(3, 5), m = ri(k + 1, 9); return { q: `${k} 本筆記本要 ${a * k * 5} 元，買 ${m} 本要幾元？`, bars: [[`${k} 本`, seq(k, () => [a * 5, "", G])], [`${m} 本`, seq(m, () => [a * 5, "", Y])]], steps: [["一本要幾元", `${a * k * 5} ÷ ${k} ＝ ${a * 5}`], [`${m} 本要幾元`, `${a * 5} × ${m} ＝ ${a * 5 * m}`]], a: a * 5 * m, unit: "元" }; }],
    ["先加再除", () => { const n = ri(3, 8), q = ri(5, 12), a = ri(8, n * q - 8); return { q: `紅球 ${a} 顆、白球 ${n * q - a} 顆，混在一起，每 ${n} 顆裝一袋，可以裝幾袋？`, bars: [["全部", [[a, `紅 ${a}`, C], [n * q - a, `白 ${n * q - a}`, W]]], ["裝袋", seq(q, () => [n, "", Y])]], steps: [["一共有幾顆", `${a} ＋ ${n * q - a} ＝ ${n * q}`], ["可以裝幾袋", `${n * q} ÷ ${n} ＝ ${q}`]], a: q, unit: "袋" }; }],
    ["幾倍再合起來", () => { const a = ri(6, 25), k = ri(2, 5); return { q: `弟弟有 ${a} 顆彈珠，哥哥的彈珠是弟弟的 ${k} 倍，兩個人一共有幾顆？`, bars: [["弟弟", [[a, a, G]]], ["哥哥", seq(k, () => [a, a, Y])]], steps: [["哥哥有幾顆", `${a} × ${k} ＝ ${a * k}`], ["一共有幾顆", `${a} ＋ ${a * k} ＝ ${a * (k + 1)}`]], a: a * (k + 1), unit: "顆" }; }],
    ["付錢找錢", () => { const a = ri(12, 45), k = ri(3, 8), pay = Math.ceil((a * k + 1) / 100) * 100; return { q: `一個麵包 ${a} 元，買 ${k} 個，付了 ${pay} 元，要找回幾元？`, bars: [["付的錢", [[a * k, `${k} 個麵包`, G], [pay - a * k, `找 ${pay - a * k}`, Y, 2]]]], steps: [[`${k} 個麵包幾元`, `${a} × ${k} ＝ ${a * k}`], ["找回幾元", `${pay} − ${a * k} ＝ ${pay - a * k}`]], a: pay - a * k, unit: "元" }; }],
  ];
  add("g3-twostep", MP.story(S3));
})();
