// 二年級：1000 以內的數、三位數加減、公分公尺、平面與立體圖形、年月日、分裝平分、認識分數、面的大小、兩步驟
(function () {
  "use strict";
  const { add, ri, pick, shuf, seq, rep, sum, INK, G, Y, B, C, P, W, GL, GY, r, c, l, p, t, pie, poly, pol, key, tap, grab, as, svg, F, eq, readNum, N, NS, FR, CH, OP, near, step, sel, btn } = MP;

  const pn = MP.placeNum({ places: ["百", "十", "個"], start: [2, 3, 5] });
  const chips = (cnt) => svg(pn.board({ cnt }, false).replace(/<text[^>]*class="mp-num"[^>]*>[^<]*<\/text>/g, ""), 200);
  add("g2-number", {
    ...pn,
    task: () => { if (Math.random() < 0.3) { const h = ri(1, 8); return { t: `一直加「十」，讓十位滿十個，再換成一個百，做出 ${h + 1}00。`, ok: (s) => pn.val(s) === (h + 1) * 100 && s.cnt.every((x) => x < 10) }; } const v = ri(101, 989); return { t: `排出「${readNum(v)}」。`, ok: (s) => pn.val(s) === v && s.cnt.every((x) => x < 10) }; },
    quiz: [
      () => { const v = pick([ri(101, 109), ri(11, 99) * 10, ri(111, 999), ri(1, 8) * 100 + ri(1, 9)]); return { k: "讀數寫數", q: `「${readNum(v)}」寫成數字是多少？`, a: N(v), w: `${Math.floor(v / 100)} 個百、${Math.floor(v / 10) % 10} 個十、${v % 10} 個一，寫成 ${v}。`, d: { v } }; },
      () => { const cnt = [ri(1, 6), ri(10, 14), ri(1, 9)], v = cnt[0] * 100 + cnt[1] * 10 + cnt[2]; return { k: "滿十進一位", q: "圖上的圓片合起來是多少？", v: chips(cnt), a: N(v), w: `${cnt[1]} 個十是 1 個百和 ${cnt[1] - 10} 個十，所以是 ${v}。`, d: { cnt, v } }; },
      () => { const d = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3), v = d[0] * 100 + d[1] * 10 + d[2], i = ri(0, 1); return { k: "數字代表多少", q: `${v} 裡面的「${d[i]}」代表多少？`, a: CH(d[i] * 10 ** (2 - i), [d[i], d[i] * 10, d[i] * 100, d[i] * 1000]), w: `它在${["百", "十"][i]}位，代表 ${d[i]} 個${["百", "十"][i]}，就是 ${d[i] * 10 ** (2 - i)}。`, d: { d, v, i } }; },
      () => { const v = ri(110, 880), k = pick([10, 100]), up = Math.random() < 0.5; return { k: "多十、多百", q: `比 ${v} ${up ? "多" : "少"} ${k} 的數是多少？`, a: N(up ? v + k : v - k), w: `${k === 10 ? "十" : "百"}位${up ? "多" : "少"} 1，是 ${up ? v + k : v - k}。`, d: { v, k, up } }; },
      () => { const h = ri(3, 8) * 100, list = [h + ri(1, 9), h + ri(1, 9) * 10, h - ri(1, 9), h + 100 - ri(1, 9)], m = Math.max(...list); return { k: "比大小", q: "哪一個數最大？", a: CH(m, list.filter((x) => x !== m)), w: `先比百位，再比十位，再比個位。最大的是 ${m}。`, d: { h, list, m } }; },
    ],
  });

  const g3 = (op) => { if (op === "+") { const a = ri(125, 578), b = ri(126, 389); return [a, b]; } const b = ri(118, 456); return [b + ri(105, 480), b]; };
  add("g2-addsub", {
    ...MP.regroup({ places: ["百", "十", "個"], dec: 0, gen: g3 }),
    quiz: [
      () => { const a = ri(26, 78), b = ri(100 - a > 15 ? 15 : 12, 59); return { k: "加法", q: `${a} ＋ ${b} ＝？`, a: N(a + b), w: `個位 ${a % 10} ＋ ${b % 10} ＝ ${(a % 10) + (b % 10)}${(a % 10) + (b % 10) > 9 ? "，滿十進位" : ""}。答案是 ${a + b}。`, d: { a, b } }; },
      () => { const [a, b] = g3("-"); return { k: "減法", q: `${a} − ${b} ＝？`, a: N(a - b), w: `不夠減的時候從上一位拆一個。${a} − ${b} ＝ ${a - b}，加回去 ${a - b} ＋ ${b} ＝ ${a}，檢查沒錯。`, d: { a, b } }; },
      () => { const a = ri(2, 6) * 100, b = ri(12, 98); return { k: "從整百減", q: `${a} − ${b} ＝？`, a: N(a - b), w: `先把 1 個百拆成 9 個十和 10 個一，再減。${a} − ${b} ＝ ${a - b}。`, d: { a, b } }; },
      () => { const a = ri(120, 460), b = ri(115, 380), n = pick(["紙鶴", "貼紙", "彈珠"]); return { k: "應用問題", q: `姐姐有 ${a} 個${n}，比妹妹多 ${b > a - 20 ? 45 : b} 個。妹妹有幾個？`, a: N(a - (b > a - 20 ? 45 : b), "個"), w: `姐姐比較多，所以妹妹比較少，用減法：${a} − ${b > a - 20 ? 45 : b} ＝ ${a - (b > a - 20 ? 45 : b)}。看到「多」不一定是加法。`, d: { a, b, n } }; },
      () => { const a = ri(123, 456), b = ri(123, 456), wrong = Number(String(Math.floor(a / 100) + Math.floor(b / 100)) + String(((Math.floor(a / 10) % 10) + (Math.floor(b / 10) % 10)) % 10) + String((a + b) % 10)); return { k: "估估看", q: `${a} ＋ ${b} 最接近下面哪一個數？`, a: CH(Math.round((a + b) / 100) * 100, near(Math.round((a + b) / 100) * 100, [], 100)), w: `${a} 大約 ${Math.round(a / 10) * 10}，${b} 大約 ${Math.round(b / 10) * 10}。正確的和是 ${a + b}，最接近 ${Math.round((a + b) / 100) * 100}。`, d: { a, b, wrong } }; },
    ],
  });

  // ---------- 公分和公尺 ----------
  const U = 42, ruler = (from = 0, n = 14, y = 150) => as(`ruler:17,${y},621,64`, r(20, y, 600, 64, Y, 'rx="4"')) + rep(n + 1, (i) => { const x = 34 + i * U; return l(x, y, x, y + 24) + t(x, y + 44, from + i, 21) + (i < n ? l(x + U / 2, y, x + U / 2, y + 15, 'stroke-width="1.4"') : ""); });
  const pencil = (x, len, y = 98) => { const w = len * U; return as(`pencil:${x},${y + 19},${w},13,#e0593a`, p(`M${x} ${y}H${x + w - 28}L${x + w} ${y + 19}L${x + w - 28} ${y + 38}H${x}Z`, C) + p(`M${x + w - 28} ${y}L${x + w} ${y + 19}L${x + w - 28} ${y + 38}Z`, W) + r(x, y, 20, 38, P)); };
  add("g2-length", {
    init: () => ({ off: 3, len: 6 }), h: 240,
    fix: (s) => { s.off = Math.max(0, Math.min(14 - s.len, s.off)); },
    tools: () => [btn("← 往左", (s) => s.off--), btn("往右 →", (s) => s.off++), btn("對齊 0", (s) => (s.off = 0)), btn("換一枝", (s) => { s.len = ri(3, 11); s.off = ri(1, 14 - s.len); })],
    start: (s, k, x) => (s.gx = x - s.off * U),
    drag: { pen: (s, x) => (s.off = Math.round((x - s.gx) / U)) },
    draw: (s) => ruler() + l(34 + s.off * U, 60, 34 + s.off * U, 150, 'stroke-dasharray="4 5"') + l(34 + (s.off + s.len) * U, 60, 34 + (s.off + s.len) * U, 150, 'stroke-dasharray="4 5"') + grab("pen", key("pen", pencil(34 + s.off * U, s.len))) + t(320, 30, "拖動鉛筆，換個地方量", 22),
    read: (s) => `<h2>鉛筆有多長？</h2>${eq(`${s.len} 公分`)}<p>${s.off ? `左邊在 ${s.off}，右邊在 ${s.off + s.len}：${s.off + s.len} − ${s.off} ＝ ${s.len}。不是從 0 開始，要用減的。` : `左邊對齊 0，右邊的數就是長度：${s.len} 公分。`}</p><p>1 公尺是 100 公分，大約是你張開雙手的長度再短一點。</p>`,
    task: () => { const o = ri(1, 5); return { t: `把鉛筆的左邊放在 ${o}，讀出兩邊的數，算出長度。`, ok: (s) => s.off === o }; },
    quiz: [
      () => { const len = ri(4, 12); return { k: "讀尺", q: "鉛筆長幾公分？", v: svg(ruler() + pencil(34, len), 225), a: N(len, "公分"), w: `左邊對齊 0，右邊指著 ${len}。`, d: { len } }; },
      () => { const from = ri(3, 20), len = ri(4, 9), o = ri(1, 4); return { k: "斷掉的尺", q: "尺的前面斷掉了，鉛筆長幾公分？", v: svg(ruler(from) + pencil(34 + o * U, len), 225), a: N(len, "公分"), w: `從 ${from + o} 到 ${from + o + len}：${from + o + len} − ${from + o} ＝ ${len}。`, d: { from, len, o } }; },
      () => { const a = ri(1, 5), b = pick([ri(3, 9), ri(11, 95)]); return { k: "公尺換公分", q: `${a} 公尺 ${b} 公分是幾公分？`, a: N(a * 100 + b, "公分"), w: `${a} 公尺是 ${a * 100} 公分，再加 ${b} 公分，是 ${a * 100 + b} 公分。`, d: { a, b } }; },
      () => { const q = pick([["一張床的長", "2 公尺", ["2 公分", "20 公尺"]], ["一枝新鉛筆的長", "18 公分", ["18 公尺", "2 公分"]], ["教室門的高", "2 公尺", ["2 公分", "20 公尺"]], ["一塊橡皮擦的長", "5 公分", ["5 公尺", "50 公分"]], ["一台公車的長", "12 公尺", ["12 公分", "120 公尺"]], ["小朋友的身高", "125 公分", ["125 公尺", "12 公分"]]]); return { k: "大約多長", q: `${q[0]}大約是多少？`, a: CH(q[1], q[2]), w: `想一想 1 公尺有多長，1 公分大約是一根手指頭的寬。答案是 ${q[1]}。`, d: { q } }; },
      () => { const a = ri(1, 3) * 100 + ri(10, 80), b = ri(30, 95); return { k: "加減", q: `一條繩子長 ${Math.floor(a / 100)} 公尺 ${a % 100} 公分，用掉 ${b} 公分，還剩幾公分？`, a: N(a - b, "公分"), w: `先都換成公分：${a} − ${b} ＝ ${a - b}。`, d: { a, b } }; },
    ],
  });

  // ---------- 平面圖形與立體形體 ----------
  const ngon = (n, R = 130, cx = 210, cy = 180) => { if (n === 4) return [[cx - 120, cy - 90], [cx + 120, cy - 90], [cx + 120, cy + 90], [cx - 120, cy + 90]]; return seq(n, (i) => pol(cx, cy, R, (i * 360) / n)); };
  const SQ = [[100, 70], [320, 70], [320, 290], [100, 290]];
  const SHP = { 三角形: () => [[210, 50], [370, 300], [50, 300]], 正方形: () => SQ, 長方形: () => [[60, 90], [380, 90], [380, 270], [60, 270]], 五邊形: () => ngon(5, 150), 六邊形: () => ngon(6, 150) };
  const NAMES = Object.keys(SHP);
  const small = (n, w = 160) => svg(poly(SHP[n]().map(([x, y]) => [x * 0.36 + 4, y * 0.36 + 12]), pick([G, Y, C, B])), 140, w);
  add("g2-shape", {
    init: () => ({ n: "三角形", e: {}, v: {} }), h: 350,
    tools: () => [Object.assign(sel("n", "", NAMES.map((x) => [x, x])), { after: (s) => { s.e = {}; s.v = {}; } }), btn("重新數", (s) => { s.e = {}; s.v = {}; })],
    act: { e: (s, i) => (s.e[i] = 1), v: (s, i) => (s.v[i] = 1) },
    draw: (s) => { const ps = SHP[s.n](), k = ps.length; return poly(ps, GL, 'stroke="none"') + ps.map((a, i) => { const b = ps[(i + 1) % k], on = s.e[i]; return tap("e", i, l(a[0], a[1], b[0], b[1], `stroke="transparent" stroke-width="34"`) + as(`strip:${a[0]},${a[1]},${b[0]},${b[1]},${on ? 15 : 11},${on ? "#d2522e" : "#8fc3a0"},${on ? 9 : 7}`, l(a[0], a[1], b[0], b[1], `stroke-width="${on ? 9 : 4}" ${on ? 'stroke="#d2522e"' : ""}`)), `第 ${i + 1} 條邊`); }).join("") + ps.map((a, i) => tap("v", i, as(`knob:${a[0]},${a[1]},17,${s.v[i] ? "#f0bf45" : "#f3e6cd"}`, c(a[0], a[1], 17, s.v[i] ? Y : W)), `第 ${i + 1} 個頂點`)).join("") + t(520, 130, `邊 ${Object.keys(s.e).length}`, 34) + t(520, 200, `頂點 ${Object.keys(s.v).length}`, 34); },
    read: (s) => { const k = SHP[s.n]().length, a = Object.keys(s.e).length, b = Object.keys(s.v).length; return `<h2>${s.n}</h2>${a === k && b === k ? eq(`${k} 條邊、${k} 個頂點、${k} 個角`) : "<p>點一點每一條邊、每一個頂點，數數看各有幾個。</p>"}<p>${{ 正方形: "4 條邊都一樣長，4 個角都是直角。", 長方形: "兩組對面的邊一樣長，4 個角都是直角。", 三角形: "邊最少的圖形。少一條邊就圍不起來了。" }[s.n] || "有幾條邊，就叫做幾邊形。"}</p>`; },
    task: () => { const n = pick(NAMES); return { t: `數出${n}全部的邊和頂點。`, ok: (s) => s.n === n && Object.keys(s.e).length === SHP[n]().length && Object.keys(s.v).length === SHP[n]().length }; },
    quiz: [
      () => { const n = pick(NAMES), k = SHP[n]().length, q = pick([["條邊", "條"], ["個頂點", "個"], ["個角", "個"]]); return { k: "數邊和角", q: `這個圖形有幾${q[0]}？`, v: svg(poly(SHP[n]().map(([x, y]) => [x * 0.55 + 200, y * 0.55]), G), 190), a: N(k, q[1]), w: `${n}有 ${k} ${q[0]}。`, d: { n, k, q } }; },
      () => { const n = pick(NAMES), k = SHP[n]().length; return { k: "找圖形", q: `哪一個圖形剛好有 ${k} 條邊${k === 4 ? (n === "正方形" ? "，而且 4 條邊一樣長" : "，但是 4 條邊沒有都一樣長") : ""}？`, a: CH(small(n), NAMES.filter((x) => x !== n).slice(0, 5).sort(() => Math.random() - 0.5).map((x) => small(x)), { pics: true }), w: `答案是${n}。`, d: { n, k } }; },
      () => { const a = ri(3, 15); return { k: "正方形", q: `正方形的一條邊長 ${a} 公分，4 條邊一共長幾公分？`, a: N(a * 4, "公分"), w: `4 條邊一樣長：${a} × 4 ＝ ${a * 4}。`, d: { a } }; },
      () => { const q = pick([["正方體", "面", 6], ["長方體", "面", 6], ["正方體", "邊", 12], ["長方體", "邊", 12], ["正方體", "頂點", 8], ["長方體", "頂點", 8]]); return { k: "立體的面、邊、頂點", q: `${q[0]}有幾個${q[1]}？`.replace("幾個邊", "幾條邊"), v: MP.pic3(q[0] === "正方體" ? MP.S3.block("a", 0, 0, 0, 1.6, 1.6, 1.6, { dots: q[1] === "頂點", base: G }) : MP.S3.block("a", 0, 0, 0, 2.6, 1.5, 1.2, { dots: q[1] === "頂點", base: G }), { h: 280 }), a: N(q[2]), w: `看不到的地方也要算。${q[0]}有 6 個面、12 條邊、8 個頂點。`, d: { q } }; },
      () => { const a = pick([["用 6 根一樣長的吸管", "六邊形", 6], ["用 3 根吸管", "三角形", 3], ["用 4 根一樣長的吸管，4 個角都是直角", "正方形", 4], ["用 5 根吸管", "五邊形", 5]]); return { k: "做圖形", q: `${a[0]}圍成一圈，會圍出什麼圖形？`, a: CH(a[1], ["三角形", "正方形", "五邊形", "六邊形"]), w: `${a[2]} 根吸管就是 ${a[2]} 條邊，圍出${a[1]}。`, d: { a } }; },
    ],
  });

  // ---------- 年月日 ----------
  const DM = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], big = (m) => DM[m - 1] === 31;
  add("g2-calendar", {
    init: () => ({ leap: false, on: 1, up: {} }), h: 350,
    tools: () => [sel("leap", "2 月", [[false, "平年 28 天"], [true, "閏年 29 天"]]), btn("全部翻開", (s) => seq(12, (i) => (s.up[i + 1] = 1))), btn("全部蓋起來", (s) => (s.up = {}))],
    act: { m: (s, m) => { s.up[m] = 1; s.on = m; } },
    draw: (s) => rep(12, (i) => { const m = i + 1, x = 8 + (i % 4) * 158, y = 8 + Math.floor(i / 4) * 114, d = m === 2 && s.leap ? 29 : DM[i], on = s.up[m]; return tap("m", m, r(x, y, 150, 104, on ? (d === 31 ? Y : m === 2 ? P : B) : W, 'rx="6" data-h="10"') + t(x + 75, y + 32, `${m} 月`, 28) + t(x + 75, y + 74, on ? `${d} 天` : "？", 28), `${m} 月`); }),
    read: (s) => `<h2>${s.up[s.on] ? `${s.on} 月有 ${s.on === 2 && s.leap ? 29 : DM[s.on - 1]} 天` : "點月份翻開來"}</h2>${eq(`一年 12 個月，${s.leap ? 366 : 365} 天`)}<p>黃色是大月，31 天：1、3、5、7、8、10、12 月。藍色是小月，30 天：4、6、9、11 月。2 月最特別。</p><p>握起拳頭數：凸起來的骨頭是大月，凹下去的是小月。</p>`,
    task: () => { const b2 = Math.random() < 0.5; return { t: b2 ? "只翻開四個小月（30 天的月份），不要翻到別的。" : "把有 31 天的七個大月都找出來，不要翻到別的。", ok: (s) => { const k = Object.keys(s.up).map(Number); return b2 ? k.length === 4 && k.every((m) => DM[m - 1] === 30) : k.length === 7 && k.every(big); } }; },
    quiz: [
      () => { const m = pick([1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); return { k: "大月和小月", q: `${m} 月有幾天？`, a: N(DM[m - 1], "天"), w: `${m} 月是${big(m) ? "大月，31" : "小月，30"} 天。`, d: { m } }; },
      () => { const a = ri(1, 5), b = ri(1, 11); return { k: "年和月", q: `${a} 年 ${b} 個月，一共是幾個月？`, a: N(a * 12 + b, "個月"), w: `1 年是 12 個月，${a} 年是 ${a * 12} 個月，再加 ${b}，是 ${a * 12 + b} 個月。`, d: { a, b } }; },
      () => { const m = pick([4, 6, 9, 11, 1, 3, 5, 7, 8, 10]), a = DM[m - 1] - ri(1, 5), k = ri(6, 9), d = a + k - DM[m - 1]; return { k: "跨過月底", q: `今天是 ${m} 月 ${a} 日，${k} 天以後是 ${m + 1} 月幾日？`, a: N(d, "日"), w: `${m} 月有 ${DM[m - 1]} 天，到月底還有 ${DM[m - 1] - a} 天，剩下 ${d} 天，就是 ${m + 1} 月 ${d} 日。`, d: { m, a, k, d } }; },
      () => { const a = ri(1, 9), b = a + ri(1, 3), n = sum(DM.slice(a - 1, b).map((x) => (x === 31 ? 1 : 0))); return { k: "找大月", q: `從 ${a} 月到 ${b} 月（兩個月都算），有幾個月是 31 天？`, a: N(n, "個"), w: `${seq(b - a + 1, (i) => `${a + i} 月 ${DM[a + i - 1]} 天`).join("、")}。${n} 個月是 31 天。`, d: { a, b, n } }; },
      () => { const w = ri(2, 6), d = ri(1, 6); return { k: "星期和天", q: `${w} 個星期又 ${d} 天，一共是幾天？`, a: N(w * 7 + d, "天"), w: `1 個星期 7 天，${w} × 7 ＝ ${w * 7}，再加 ${d}，是 ${w * 7 + d} 天。`, d: { w, d } }; },
    ],
  });

  // ---------- 分裝與平分 ----------
  const cookie = (x, y, R = 13) => as(`food:cookie,${x},${y},${R * 1.12},${Math.round(x * 7 + y * 13) % 360}`, c(x, y, R, Y) + c(x - R * 0.35, y - R * 0.2, 2.2, "#8a5a33", 'stroke="none"') + c(x + R * 0.3, y + R * 0.3, 2.2, "#8a5a33", 'stroke="none"'));
  add("g2-share", {
    init: () => ({ mode: "each", n: 12, k: 3, i: 0 }), h: 360,
    fix: (s) => { s.i = Math.min(s.i, s.mode === "each" ? Math.floor(s.n / s.k) : s.n - (s.n % s.k)); },
    tools: (s) => { const z = (x) => Object.assign(x, { after: (q) => (q.i = 0) }); const end = s.mode === "each" ? Math.floor(s.n / s.k) : s.n - (s.n % s.k); return [z(sel("mode", "", [["each", "每盤放幾個"], ["plates", "分給幾盤"]])), z(step("n", "餅乾", 6, 24)), z(step("k", s.mode === "each" ? "每盤" : "盤子", 2, 6)), btn(s.mode === "each" ? "裝一盤" : "每盤輪流放", (q) => (q.i += q.mode === "each" ? 1 : q.k), s.i >= end), btn("收回來", (q) => (q.i = 0))]; },
    draw: (s) => {
      const plates = s.mode === "each" ? s.i : s.k, used = s.mode === "each" ? s.i * s.k : s.i, w = 640 / Math.max(plates, 4), cw = Math.min(w, 128);
      const at = (i) => { if (i >= used) { const j = i - used; return [34 + (j % 12) * 52, 36 + Math.floor(j / 12) * 44]; } const pl = s.mode === "each" ? Math.floor(i / s.k) : i % s.k, m = s.mode === "each" ? i % s.k : Math.floor(i / s.k); const col = Math.floor(pl % 6), row = Math.floor(pl / 6), pw = 640 / Math.min(6, Math.max(plates, 1)); const lines = Math.ceil((s.mode === "each" ? s.k : Math.ceil(s.n / s.k)) / 3); return [pw * col + pw / 2 + ((m % 3) - 1) * 28, 182 + row * 105 + (Math.floor(m / 3) - (lines - 1) / 2) * 28]; };
      const pw = 640 / Math.min(6, Math.max(plates, 1));
      return rep(plates, (i) => as(`plate:${pw * (i % 6) + pw / 2},${182 + Math.floor(i / 6) * 105},52`, `<ellipse cx="${pw * (i % 6) + pw / 2}" cy="${182 + Math.floor(i / 6) * 105}" rx="${Math.min(62, pw / 2 - 4)}" ry="46" fill="${W}"/>`)) + rep(s.n, (i) => key("k" + i, cookie(...at(i)))) + (plates ? "" : t(320, 190, "還沒有裝盤", 24));
    },
    read: (s) => { const q = Math.floor(s.n / s.k), m = s.n % s.k, end = s.mode === "each" ? s.i >= q : s.i >= s.n - m; return s.mode === "each" ? `<h2>${s.n} 個餅乾，每盤放 ${s.k} 個</h2>${end ? eq(`可以裝 ${q} 盤${m ? `，剩 ${m} 個` : ""}`) : `<p>現在裝了 ${s.i} 盤，用掉 ${s.i * s.k} 個。</p>`}<p>知道每盤幾個，問可以裝幾盤，叫做「分裝」。${q} 個 ${s.k} 是 ${q * s.k}。</p>` : `<h2>${s.n} 個餅乾，平分給 ${s.k} 盤</h2>${end ? eq(`每盤 ${q} 個${m ? `，剩 ${m} 個` : ""}`) : `<p>每盤已經有 ${s.i / s.k} 個。</p>`}<p>知道有幾盤，問每盤幾個，叫做「平分」。每盤要一樣多才公平。</p>`; },
    task: () => { const k = ri(2, 5), q = ri(2, 4), n = k * q, m = pick(["each", "plates"]); return { t: m === "each" ? `${n} 個餅乾，每盤放 ${k} 個，全部裝完。` : `${n} 個餅乾，平分給 ${k} 盤，全部分完。`, ok: (s) => s.mode === m && s.n === n && s.k === k && s.i === (m === "each" ? q : n) }; },
    quiz: [
      () => { const k = ri(2, 6), q = ri(2, 6), n = pick([["顆蛋", "每盒裝", "顆", "盒"], ["朵花", "每束綁", "朵", "束"], ["顆糖", "每包裝", "顆", "包"]]); return { k: "分裝", q: `${k * q} ${n[0]}，${n[1]} ${k} ${n[2]}，可以分成幾${n[3]}？`, a: N(q, n[3]), w: `一次拿 ${k} ${n[2]}，拿 ${q} 次剛好拿完：${q} 個 ${k} 是 ${k * q}。`, d: { k, q, n } }; },
      () => { const k = ri(2, 6), q = ri(2, 6), n = pick(["張貼紙", "枝鉛筆", "顆彈珠"]); return { k: "平分", q: `${k * q} ${n}平分給 ${k} 個人，每個人有幾${n[0]}？`, a: N(q, n[0]), w: `每人一樣多：${k} 個 ${q} 是 ${k * q}，所以每人 ${q} ${n[0]}。`, d: { k, q, n } }; },
      () => { const k = ri(3, 5), q = ri(2, 4); return { k: "看圖", q: `每 ${k} 個圈成一組，可以圈成幾組？`, v: svg(rep(k * q, (i) => cookie(50 + (i % 10) * 60, 40 + Math.floor(i / 10) * 60, 20)), k * q > 10 ? 130 : 80), a: N(q, "組"), w: `一共 ${k * q} 個，每 ${k} 個一組，是 ${q} 組。`, d: { k, q } }; },
      () => { const k = ri(3, 6), q = ri(2, 5), m = ri(1, k - 1); return { k: "有剩下的", q: `${k * q + m} 個布丁，每盒裝 ${k} 個，裝滿以後剩下幾個？`, a: N(m, "個"), w: `裝 ${q} 盒用掉 ${k * q} 個，剩 ${m} 個不夠再裝一盒。`, d: { k, q, m } }; },
      () => { const k = ri(2, 6), q = ri(2, 6); const a = Math.random() < 0.5; return { k: "分裝還是平分", q: a ? `「${k * q} 本書，每個人拿 ${k} 本，可以分給幾個人？」這是哪一種問題？` : `「${k * q} 本書，平均分給 ${k} 個人，每個人有幾本？」這是哪一種問題？`, a: CH(a ? "分裝：知道每一份有多少，問有幾份" : "平分：知道有幾份，問每一份有多少", [a ? "平分：知道有幾份，問每一份有多少" : "分裝：知道每一份有多少，問有幾份"]), w: a ? `已經知道每個人拿 ${k} 本，問有幾個人，是分裝。` : `已經知道有 ${k} 個人，問每個人幾本，是平分。`, d: { k, q, a } }; },
    ],
  });

  // ---------- 認識分數 ----------
  const PC = 'data-mat="maple" data-h="10"', dish = (x, y, R) => as(`dish:${x},${y},${R}`, "");
  const cake = (n, on, uneven) => { const cut = uneven ? [0, 70, 150, 230, 300, 360].slice(0, n).concat(360) : seq(n + 1, (i) => (i * 360) / n); return (x, y, R, live) => dish(x, y, R) + seq(n, (i) => { const s = pie(x, y, R, cut[i], cut[i + 1], on[i] ? C : W, PC); return live ? tap("p", i, s, `第 ${i + 1} 份`) : s; }).join(""); };
  const bar = (n, on, x, y, w, h, live) => as(`tray:${x},${y},${w},${h},#fbf4e4`, "") + rep(n, (i) => { const s = r(x + (i * w) / n, y, w / n, h, on[i] ? C : W, PC); return live ? tap("p", i, s, `第 ${i + 1} 份`) : s; });
  const colour = (n, k) => ({ init: () => ({ on: {} }), h: 170, act: { p: (s, i) => (s.on[i] = !s.on[i]) }, draw: (s) => bar(n, s.on, 40, 30, 560, 110, true), ok: (s) => Object.values(s.on).filter(Boolean).length === k });
  add("g2-fraction", {
    init: () => ({ n: 4, on: { 0: true }, kind: "cake", even: true }), h: 340,
    fix: (s) => { for (const k of Object.keys(s.on)) if (k >= s.n) delete s.on[k]; },
    tools: () => [step("n", "切成", 2, 8), sel("kind", "", [["cake", "圓蛋糕"], ["bar", "長蛋糕"]]), sel("even", "", [[true, "切一樣大"], [false, "亂切"]])],
    act: { p: (s, i) => (s.on[i] = !s.on[i]) },
    draw: (s) => { if (s.kind === "cake") { const w = [0, 75, 130, 220, 260, 300, 318, 340]; const cut = s.even ? seq(s.n + 1, (i) => (i * 360) / s.n) : [...w.slice(0, s.n), 360]; return dish(320, 170, 155) + seq(s.n, (i) => tap("p", i, pie(320, 170, 155, cut[i], cut[i + 1], s.on[i] ? C : W, PC), `第 ${i + 1} 份`)).join(""); } if (s.even) return bar(s.n, s.on, 40, 90, 560, 150, true); const w = seq(s.n, (i) => 1 + ((i * 3) % 4) * 0.7), k = 560 / sum(w); let x = 40; return as("tray:40,90,560,150,#fbf4e4", "") + w.map((v, i) => { const o = tap("p", i, r(x, 90, v * k, 150, s.on[i] ? C : W, PC), `第 ${i + 1} 份`); x += v * k; return o; }).join(""); },
    read: (s) => { const k = Object.values(s.on).filter(Boolean).length; return s.even ? `<h2>一個蛋糕平分成 ${s.n} 份</h2>${eq(`塗了 ${k} 份，是 ${F(k, s.n)} 個`)}<p>其中 1 份是 ${F(1, s.n)} 個蛋糕，讀作「${readNum(s.n)}分之一」。</p><p>切得越多份，每一份越小：${F(1, 2)} 比 ${F(1, 8)} 大。</p>` : "<h2>每一份不一樣大</h2><p>沒有切成一樣大，就不能說一份是幾分之一。分數一定要「平分」。</p>"; },
    task: () => { const n = ri(2, 8), k = ri(1, n - 1); return { t: `平分成 ${n} 份，塗出 ${F(k, n)}。`, ok: (s) => s.even && s.n === n && Object.values(s.on).filter(Boolean).length === k }; },
    quiz: [
      () => { const n = ri(3, 8), k = ri(1, n - 1), round = Math.random() < 0.5; return { k: "看圖寫分數", q: "塗色的部分是幾分之幾個？", v: svg(round ? cake(n, seq(n, (i) => i < k))(320, 105, 95) : bar(n, seq(n, (i) => i < k), 40, 25, 560, 100), round ? 210 : 150), a: FR(k, n, { unit: "個" }), w: `平分成 ${n} 份，塗了 ${k} 份，是 ${F(k, n)}。`, d: { n, k, round } }; },
      () => { const n = ri(3, 5), pic = (u) => svg(cake(n, { 0: true }, u)(80, 80, 72), 160, 160), other = svg(cake(n + 1, { 0: true })(80, 80, 72), 160, 160); return { k: "有沒有平分", q: `哪一張圖塗的是 ${F(1, n)}？`, a: CH(pic(false), [pic(true), other], { pics: true }), w: `要平分成 ${n} 份，塗其中 1 份。每一份大小不一樣的不算。`, d: { n, other } }; },
      () => { const [a, b] = shuf([2, 3, 4, 5, 6, 8]).slice(0, 2); return { k: "比大小", q: `一樣大的披薩，${F(1, a)} 個和 ${F(1, b)} 個，哪一個比較大？`, a: CH(F(1, Math.min(a, b)), [F(1, Math.max(a, b)), "一樣大"]), w: `分成越多份，每一份越小。分成 ${Math.min(a, b)} 份的那一份比較大。`, d: { a, b } }; },
      () => { const n = ri(3, 8); return { k: "合成一個", q: `幾個 ${F(1, n)} 合起來是 1 個？`, a: N(n, "個"), w: `平分成 ${n} 份，${n} 份合起來就是 1 個。`, d: { n } }; },
      () => { const n = ri(4, 8), k = ri(2, n - 1); return { k: "塗塗看", q: `點格子，塗出 ${F(k, n)}。`, a: OP(colour(n, k)), w: `一共 ${n} 格，塗 ${k} 格就是 ${F(k, n)}。塗哪幾格都可以。`, d: { n, k } }; },
    ],
  });

  // ---------- 面的大小 ----------
  const FIG = () => { const w = ri(3, 5), h = ri(2, 4), cells = seq(w * h, (i) => [i % w, Math.floor(i / w)]); const cut = ri(0, 2); return cells.slice(0, cells.length - cut); };
  const fig = (cells, ox, oy, u, f, grid) => { const has = new Set(cells.map((x) => x.join())), out = cells.map(([x, y]) => r(ox + x * u, oy + y * u, u, u, f, grid ? "" : 'stroke="none"') + (grid ? "" : [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]].filter((q) => !has.has([x + q[0], y + q[1]].join())).map((q) => l(ox + (x + q[2]) * u, oy + (y + q[3]) * u, ox + (x + q[4]) * u, oy + (y + q[5]) * u)).join(""))).join(""); return grid ? out : as(`sheet:${ox},${oy},${u},${f},${cells.map((q) => q.join(".")).join("|")}`, out); };
  const two = () => { let a, b; do { a = FIG(); b = FIG(); } while (Math.abs(a.length - b.length) > 4 || String(a) === String(b)); return { a, b }; };
  add("g2-area", {
    init: () => ({ ...two(), grid: false, over: false, on: "" }), h: 320,
    tools: () => [sel("over", "", [[false, "分開放"], [true, "疊在一起"]]), sel("grid", "", [[false, "不鋪方塊"], [true, "鋪方塊數數看"]]), btn("換兩張紙", (s) => Object.assign(s, two(), { grid: false, over: false, on: "" }))],
    act: { on: (s, k) => (s.on = k) },
    draw: (s) => tap("on", "a", key("fa", fig(s.a, s.over ? 180 : 30, 50, 54, s.on === "a" ? Y : C, s.grid)), "橘色的紙") + tap("on", "b", key("fb", `<g opacity="${s.over ? 0.75 : 1}">${fig(s.b, s.over ? 180 : 350, 50, 54, s.on === "b" ? Y : B, s.grid)}</g>`), "藍色的紙"),
    read: (s) => { const a = s.a.length, b = s.b.length; return `<h2>${s.on ? ((s.on === "a") === a > b && a !== b ? "對了，這張比較大！" : a === b ? "其實兩張一樣大" : "再比比看") : "哪一張紙比較大？點點看"}</h2>${s.grid ? eq(`橘色 ${a} 塊，藍色 ${b} 塊`) : ""}<p>${s.over ? "疊在一起，凸出來的多，就比較大。" : "可以疊在一起比，也可以鋪上一樣大的方塊來數。"}</p><p>長一點不一定比較大，要看整個面。</p>`; },
    task: () => ({ t: "換兩張紙，鋪方塊數一數，再點出比較大的那一張（一樣大就點哪一張都可以）。", ok: (s) => s.grid && s.on && (s.on === "a" ? s.a.length >= s.b.length : s.b.length >= s.a.length) }),
    quiz: [
      () => { const a = FIG(); return { k: "數方塊", q: "這張紙和幾個方塊一樣大？", v: svg(fig(a, 200, 15, 48, C, true), 225), a: N(a.length, "個"), w: `一排一排數，一共 ${a.length} 個。`, d: { a } }; },
      () => { const { a, b } = two(); return { k: "哪一張大", q: "哪一張紙比較大？", v: svg(fig(a, 40, 15, 48, C, true) + fig(b, 360, 15, 48, B, true), 225), a: CH(a.length === b.length ? "一樣大" : a.length > b.length ? "橘色" : "藍色", ["橘色", "藍色", "一樣大"]), w: `橘色 ${a.length} 塊，藍色 ${b.length} 塊。`, d: { a, b } }; },
      () => { const a = ri(12, 30), b = ri(5, a - 2); return { k: "大多少", q: `桌子鋪了 ${a} 張色紙，椅子鋪了 ${b} 張一樣的色紙。桌子比椅子大幾張色紙？`, a: N(a - b, "張"), w: `${a} − ${b} ＝ ${a - b}。`, d: { a, b } }; },
      () => { const n = shuf(["手帕", "毛巾", "桌布", "書本", "明信片"]).slice(0, 3); return { k: "推推看", q: `${n[0]}比${n[1]}大，${n[1]}比${n[2]}大。哪一個最小？`, a: CH(n[2], n), w: `從大到小是${n.join("、")}。`, d: { n } }; },
      () => { const a = ri(6, 10); const s1 = seq(a, (i) => [i % 5, Math.floor(i / 5)]), s2 = seq(a, (i) => [i % 3, Math.floor(i / 3)]); return { k: "換個形狀", q: "把左邊的方塊搬一搬，變成右邊的樣子，大小會變嗎？", v: svg(fig(s1, 30, 30, 48, G, true) + t(330, 80, "→", 36) + fig(s2, 400, 20, 48, G, true), 225), a: CH("一樣大，都是 " + a + " 塊", ["左邊比較大", "右邊比較大"]), w: `方塊沒有多也沒有少，都是 ${a} 塊，所以一樣大。`, d: { a, s1, s2 } }; },
    ],
  });

  // ---------- 兩步驟 ----------
  const S2 = [
    ["先加再減", () => { const a = ri(25, 48), b = ri(12, 30), d = ri(11, a + b - 20); return { q: `車上有 ${a} 人，上來 ${b} 人，又下去 ${d} 人，現在有幾人？`, bars: [["全部", [[a, a, G], [b, b, Y]]], ["後來", [[d, `下車 ${d}`, C], [a + b - d, a + b - d, B, 2]]]], steps: [["上車以後有幾人", `${a} ＋ ${b} ＝ ${a + b}`], ["下車以後剩幾人", `${a + b} − ${d} ＝ ${a + b - d}`]], a: a + b - d, unit: "人" }; }],
    ["先減再減", () => { const a = ri(60, 95), b = ri(12, 28), d = ri(10, 25); return { q: `有 ${a} 顆糖，早上吃了 ${b} 顆，下午吃了 ${d} 顆，還剩幾顆？`, bars: [["全部", [[b, b, C], [d, d, Y], [a - b - d, a - b - d, G, 2]]]], steps: [["早上吃完剩幾顆", `${a} − ${b} ＝ ${a - b}`], ["下午吃完剩幾顆", `${a - b} − ${d} ＝ ${a - b - d}`]], a: a - b - d, unit: "顆" }; }],
    ["先比再合", () => { const a = ri(18, 45), b = ri(8, 25); return { q: `哥哥有 ${a} 張卡片，弟弟比哥哥多 ${b} 張，兩個人一共有幾張？`, bars: [["哥哥", [[a, a, G]]], ["弟弟", [[a, a, G], [b, `多 ${b}`, Y]]]], steps: [["弟弟有幾張", `${a} ＋ ${b} ＝ ${a + b}`], ["兩個人一共有幾張", `${a} ＋ ${a + b} ＝ ${2 * a + b}`]], a: 2 * a + b, unit: "張" }; }],
    ["先乘再加", () => { const a = ri(3, 9), k = ri(3, 6), b = ri(5, 18); return { q: `一盒有 ${a} 個布丁，買了 ${k} 盒，又送 ${b} 個，一共有幾個？`, bars: [["全部", [...seq(k, () => [a, a, G]), [b, `送 ${b}`, Y]]]], steps: [[`${k} 盒有幾個`, `${a} × ${k} ＝ ${a * k}`], ["加上送的一共有幾個", `${a * k} ＋ ${b} ＝ ${a * k + b}`]], a: a * k + b, unit: "個" }; }],
    ["先乘再減", () => { const a = ri(4, 9), k = ri(4, 7), b = ri(5, 15); return { q: `一排種 ${a} 棵菜，種了 ${k} 排，拔走 ${b} 棵，還剩幾棵？`, bars: [["種了", seq(k, () => [a, a, G])], ["後來", [[b, `拔走 ${b}`, C], [a * k - b, a * k - b, B, 2]]]], steps: [["一共種了幾棵", `${a} × ${k} ＝ ${a * k}`], ["拔走以後剩幾棵", `${a * k} − ${b} ＝ ${a * k - b}`]], a: a * k - b, unit: "棵" }; }],
  ];
  add("g2-twostep", MP.story(S2));
})();
