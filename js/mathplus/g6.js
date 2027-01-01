// 六年級：小數除法、分數小數四則、數量關係、基準量與比較量、柱體、解題、圓形圖、速率的應用
(function () {
  "use strict";
  const { add, ri, pick, shuf, seq, rep, sum, com, gcd, INK, G, Y, B, C, P, W, GL, GY, r, c, l, p, t, pie, pol, key, tap, as, svg, F, mix, eq, fx, N, NS, FR, CH, near, step, range, sel, btn, glide, S3, pic3 } = MP;

  // ---------- 小數除法 ----------
  add("g6-decimal-divide", {
    init: () => ({ a: 24, b: 6, n: 0, big: false }), h: 330,
    fix: (s) => { s.n = Math.min(s.n, Math.floor(s.a / s.b)); },
    tools: (s) => { const z = (x) => Object.assign(x, { after: (q) => (q.n = 0) }), v = (x) => (s.big ? x : (x / 10).toFixed(1)); return [z(step("a", "全部", 5, 48, 1, v)), z(step("b", "每份", 2, 15, 1, v)), btn("裝一份", (q) => q.n++, s.n >= Math.floor(s.a / s.b)), btn("裝到不能裝", (q) => (q.n = Math.floor(q.a / q.b)), s.n >= Math.floor(s.a / s.b)), btn(s.big ? "變回小數" : "兩個數都乘 10", (q) => (q.big = !q.big))]; },
    draw: (s) => { const u = 580 / Math.max(s.a, 10), cols = [C, Y, G, B, P]; return as(`tray:30,60,${s.a * u},90,#fbf4e4`, "") + rep(s.a, (i) => { const g = Math.floor(i / s.b); return key("c" + i, r(30 + i * u, 60, u, 90, i < s.n * s.b ? cols[g % 5] : W, 'stroke-width="1" data-mat="maple" data-h="9"')); }) + rep(s.n, (g) => r(30 + g * s.b * u, 60, s.b * u, 90, "none", 'stroke-width="3.5"') + t(30 + (g + 0.5) * s.b * u, 184, g + 1, Math.min(26, s.b * u))) + t(320, 28, `每一小格是 ${s.big ? 1 : 0.1}`, 23) + t(320, 250, `${s.big ? s.a : (s.a / 10).toFixed(1)} ÷ ${s.big ? s.b : (s.b / 10).toFixed(1)}`, 40, 'class="mp-num"') + t(320, 300, s.big ? "格子沒有變，份數也沒有變" : "", 23); },
    read: (s) => { const q = Math.floor(s.a / s.b), m = s.a % s.b; return `<h2>${fx(s.a / 10)} 裡面有幾個 ${fx(s.b / 10)}？</h2>${s.n >= q ? eq(m ? `可以裝 ${q} 份，剩 ${fx(m / 10)}` : `${fx(s.a / 10)} ÷ ${fx(s.b / 10)} ＝ ${q}`) : `<p>裝了 ${s.n} 份。</p>`}<p>${s.a} 個 0.1，每 ${s.b} 個一份，就是 ${s.a} ÷ ${s.b}。被除數和除數同時乘 10，商不變。</p>${m ? `<p>小心：餘數是 ${m} 個 0.1，要寫 ${fx(m / 10)}，不是 ${m}。</p>` : ""}<p>除數比 1 小的時候，商會比被除數大。</p>`; },
    task: () => { const b = ri(3, 12), q = ri(3, Math.floor(48 / b)); return { t: `${fx((b * q) / 10)} 公升的水，每瓶裝 ${fx(b / 10)} 公升，可以裝幾瓶？`, ok: (s) => s.a === b * q && s.b === b && s.n === q }; },
    quiz: [
      () => { const b = ri(3, 28), q = ri(4, 25); return { k: "小數除以小數", q: `${fx((b * q) / 10)} ÷ ${fx(b / 10)} ＝？`, a: N(q), w: `同時乘 10：${b * q} ÷ ${b} ＝ ${q}。`, d: { b, q } }; },
      () => { const b = pick([ri(11, 48), ri(105, 160)]), q = ri(12, 48); return { k: "二位小數", q: `${fx((b * q) / 1000)} ÷ ${fx(b / 100)} ＝？`, a: N(q / 10), w: `同時乘 100：${fx((b * q) / 10)} ÷ ${b} ＝ ${fx(q / 10)}。`, d: { b, q } }; },
      () => { const b = pick([2, 4, 5, 8]), a = ri(1, 9); const v = (a * 10) / b; return { k: "整數除以小數", q: `${a} ÷ ${b / 10} ＝？`, a: N(v), w: `同時乘 10：${a * 10} ÷ ${b} ＝ ${fx(v)}。除以比 1 小的數，答案會變大。`, d: { b, a, v } }; },
      () => { const b = ri(3, 9), q = ri(4, 15), m = ri(1, b - 1); return { k: "餘數", q: `${fx((b * q + m) / 10)} 公尺的繩子，每 ${fx(b / 10)} 公尺剪一段，可以剪幾段？剩下幾公尺？`, a: NS([["", q, "段"], ["剩下", m / 10, "公尺"]]), w: `${b * q + m} ÷ ${b} ＝ ${q}…${m}，剩下的是 ${m} 個 0.1，就是 ${fx(m / 10)} 公尺。`, d: { b, q, m } }; },
      () => { const d = pick([3, 6, 7, 9, 11]), n = ri(2, 20) * d + ri(1, d - 1), v = n / d, a = Math.round(v * 10) / 10; return { k: "用概數表示商", q: `${n} ÷ ${d} 的商，四捨五入到小數第一位是多少？`, a: N(a), w: `除到小數第二位：${(Math.floor(v * 100) / 100).toFixed(2)}…，四捨五入是 ${a.toFixed(1)}。`, d: { d, n, v, a } }; },
    ],
  });

  // ---------- 分數與小數的四則 ----------
  const K6 = [
    ["分數", () => { const q = pick([[2, 3], [3, 4], [2, 5], [4, 5], [5, 6]]), a = pick([[1, 2], [1, 3], [3, 4], [2, 5]]), n = ri(2, 6); return pick([`${q[0]}/${q[1]} × ${n} ＋ ${a[0]}/${a[1]}`, `( ${a[0]}/${a[1]} ＋ ${q[0]}/${q[1]} ) × ${n}`, `${n} − ${q[0]}/${q[1]} × ${a[0]}/${a[1]}`]); }],
    ["小數", () => { const a = ri(12, 48) / 10, b = pick([0.2, 0.4, 0.5, 2.5]), d = ri(11, 60) / 10; return pick([`${fx(d + 12)} − ${a} × ${b}`, `( ${a} ＋ ${d} ) × ${b}`, `${a} ÷ ${b} ＋ ${d}`]); }],
    ["混在一起", () => { const q = pick([[1, 2], [1, 4], [3, 4], [2, 5], [3, 5]]), a = pick([0.5, 1.5, 0.25, 2.4, 1.2]), n = ri(2, 8); return pick([`${a} × ${q[0]}/${q[1]} ＋ ${n}`, `${n} ÷ ${a} × ${q[0]}/${q[1]}`, `( ${n} − ${a} ) × ${q[0]}/${q[1]}`]); }],
  ];
  const val6 = (e) => MP.value(MP.parse(e)), show6 = (e) => MP.line(MP.parse(e), true);
  const lineQ = (e, dec) => MP.parse(e).map((x, i) => { const raw = e.trim().split(/\s+/)[i]; return Array.isArray(x) ? (raw.includes("/") ? F(...raw.split("/")) : raw) : x === "(" ? "（" : x === ")" ? "）" : ` ${x} `; }).join("");
  add("g6-calc", {
    ...MP.expr(K6, true),
    quiz: [
      () => { const e = K6[0][1](), v = val6(e); return { k: "分數的四則", q: `${lineQ(e)} ＝？（用分數寫，整數的分母寫 1）`, a: FR(v[0], v[1]), w: `先算括號，再算乘除，最後加減。答案是 ${mix(v[0], v[1])}${v[0] > v[1] && v[1] > 1 ? ` ＝ ${F(v[0], v[1])}` : ""}。`, d: { e, v } }; },
      () => { const e = K6[1][1](), v = val6(e); return { k: "小數的四則", q: `${lineQ(e)} ＝？`, a: N(+(v[0] / v[1]).toFixed(6)), w: `先算括號，再算乘除，最後加減。答案是 ${fx(v[0] / v[1])}。`, d: { e, v } }; },
      () => { const q = pick([[1, 2, 0.5], [1, 4, 0.25], [3, 4, 0.75], [2, 5, 0.4], [4, 5, 0.8]]), a = pick([0.4, 1.2, 2.4, 3.6, 0.8]); const v = MP.calc(MP.fr(Math.round(a * 10), 10), "×", [q[0], q[1]]); return { k: "分數乘小數", q: `${a} × ${F(q[0], q[1])} ＝？（用小數寫）`, a: N(+(v[0] / v[1]).toFixed(6)), w: `${F(q[0], q[1])} ＝ ${q[2]}，${a} × ${q[2]} ＝ ${fx(v[0] / v[1])}。`, d: { q, a, v } }; },
      () => { const a = ri(2, 9), n = pick([[2.5, 4], [12.5, 8], [0.25, 4]]); return { k: "簡單的算法", q: `${n[0]} × ${a} × ${n[1]} ＝？`, a: N(n[0] * n[1] * a), w: `先算 ${n[0]} × ${n[1]} ＝ ${n[0] * n[1]}，再乘 ${a}，是 ${n[0] * n[1] * a}。`, d: { a, n } }; },
      () => { const v = ri(13, 97) / 10; let a; do a = ri(11, 79) / 10; while (a === v || +(10 - a).toFixed(1) === v || a === 5); return { k: "分配律", q: `${v} × ${a} ＋ ${v} × ${fx(10 - a)} ＝？`, a: N(+(v * 10).toFixed(4)), w: `都有 ${v}，合起來是 ${v} × (${a} ＋ ${fx(10 - a)}) ＝ ${v} × 10 ＝ ${fx(v * 10)}。`, d: { v, a } }; },
    ],
  });

  // ---------- 數量關係 ----------
  const REL = { sum: ["和不變", (x) => 12 - x, "哥哥和弟弟一共有 12 顆糖", "哥哥", "弟弟", "兩個數加起來都是 12"], dif: ["差不變", (x) => x + 4, "姐姐比妹妹大 4 歲", "妹妹", "姐姐", "兩個數相減都是 4"], mul: ["積不變", (x) => 24 / x, "面積 24 的長方形", "長", "寬", "兩個數相乘都是 24"], rat: ["商不變", (x) => x * 3, "一個 3 元的貼紙", "張數", "價錢", "後面的數除以前面的數都是 3"] };
  const XS = { sum: seq(11, (i) => i + 1), dif: seq(12, (i) => i + 1), mul: [1, 2, 3, 4, 6, 8, 12, 24], rat: seq(8, (i) => i + 1) };
  add("g6-relation", {
    init: () => ({ k: "sum", i: 2 }), h: 370,
    fix: (s) => { s.i = Math.min(s.i, XS[s.k].length - 1); },
    tools: (s) => [sel("k", "", Object.keys(REL).map((x) => [x, REL[x][0]])), btn(`${REL[s.k][3]}少一些`, (q) => q.i--, s.i <= 0), btn(`${REL[s.k][3]}多一些`, (q) => q.i++, s.i >= XS[s.k].length - 1)],
    act: { at: (s, i) => (s.i = i) },
    draw: (s) => { const [, f] = REL[s.k], X = (v) => 70 + v * 21.5, YY = (v) => 330 - v * 12, xs = XS[s.k]; return rep(6, (i) => l(70, YY(i * 5), 600, YY(i * 5), 'stroke-width="1" opacity=".25"') + t(44, YY(i * 5), i * 5, 19)) + rep(5, (i) => t(X(i * 6), 352, i * 6, 19)) + l(70, 330, 610, 330) + l(70, 330, 70, 16) + t(600, 306, REL[s.k][3], 21) + t(120, 20, REL[s.k][4], 21) + p("M" + xs.map((x) => `${X(x)} ${YY(f(x))}`).join("L"), "none", 'stroke-dasharray="6 6" stroke-width="2"') + as(`strip:${X(xs[s.i])},330,${X(xs[s.i])},${YY(f(xs[s.i]))},5,#d2522e,4`, l(X(xs[s.i]), 330, X(xs[s.i]), YY(f(xs[s.i])), 'stroke="#d2522e"')) + as(`strip:70,${YY(f(xs[s.i]))},${X(xs[s.i])},${YY(f(xs[s.i]))},5,#287765,4`, l(70, YY(f(xs[s.i])), X(xs[s.i]), YY(f(xs[s.i])), 'stroke="#287765"')) + xs.map((x, i) => tap("at", i, as(`knob:${X(x)},${YY(f(x))},${i === s.i ? 12 : 8},${i === s.i ? "#f0bf45" : B}`, c(X(x), YY(f(x)), i === s.i ? 12 : 8, i === s.i ? Y : B)), `${x} 和 ${f(x)}`)).join(""); },
    read: (s) => { const [n, f, story, a, b, rule] = REL[s.k], x = XS[s.k][s.i], y = f(x); return `<h2>${story}</h2>${eq({ sum: `${x} ＋ ${y} ＝ 12`, dif: `${y} − ${x} ＝ 4`, mul: `${x} × ${y} ＝ 24`, rat: `${y} ÷ ${x} ＝ 3` }[s.k])}<p>${a}是 ${x}，${b}是 ${y}。${rule}，這就是「${n}」。</p><p>${{ sum: "一個變多，另一個就變少，點連成往下的直線。", dif: "一個多 1，另一個也多 1，點連成往上的直線。", mul: "一個變 2 倍，另一個變一半，點連成彎彎的線。", rat: "一個變 2 倍，另一個也變 2 倍，這就是成正比，線會通過 0。" }[s.k]}</p><p>可以用 x、y 記下來：${{ sum: "x ＋ y ＝ 12", dif: "y ＝ x ＋ 4", mul: "x × y ＝ 24", rat: "y ＝ x × 3" }[s.k]}</p>`; },
    task: () => { const k = pick(Object.keys(REL)), i = ri(1, XS[k].length - 2), x = XS[k][i]; return { t: `「${REL[k][2]}」，${REL[k][4]}是 ${REL[k][1](x)} 的時候，${REL[k][3]}是多少？`, ok: (s) => s.k === k && s.i === i }; },
    quiz: [
      () => { const k = pick(Object.keys(REL)), n = ri(2, 5), mk = { sum: (x) => 20 + n - x, dif: (x) => x + n + 3, mul: (x) => 120 / x, rat: (x) => x * (n + 1) }[k], xs = k === "mul" ? [2, 3, 4, 5, 6] : seq(5, (i) => i * 2 + n); return { k: "看表找關係", q: `甲：${xs.join("、")}<br>乙：${xs.map(mk).join("、")}<br>甲和乙是什麼關係？`, a: CH(REL[k][0], Object.values(REL).map((x) => x[0])), w: `一組一組檢查，${REL[k][0]}：${k === "sum" ? "相加" : k === "dif" ? "相減" : k === "mul" ? "相乘" : "相除"}的答案都一樣。`, d: { k, n, mk, xs } }; },
      () => { const d = ri(3, 28), x = ri(5, 15); return { k: "差不變", q: `爸爸比小傑大 ${d + 20} 歲。小傑 ${x} 歲的時候，爸爸幾歲？`, a: N(x + d + 20, "歲"), w: `年齡差永遠不變：${x} ＋ ${d + 20} ＝ ${x + d + 20}。`, d: { d, x } }; },
      () => { const a = ri(3, 9), b = ri(4, 12), z = pick([2, 3].filter((k) => b % k === 0).concat([1])); const k = z === 1 ? a : z; const area = a * b; const list = seq(area, (i) => i + 1).filter((v) => area % v === 0 && v !== a && v !== b && v > 1); const v = list.length ? pick(list) : area; return { k: "積不變", q: `長方形的面積固定是 ${area} 平方公分。長是 ${v} 公分的時候，寬是幾公分？`, a: N(area / v, "公分"), w: `長 × 寬都是 ${area}：${area} ÷ ${v} ＝ ${area / v}。`, d: { a, b, z, k, area, list, v } }; },
      () => { const k = ri(3, 25), a = ri(2, 6), b = ri(7, 15); return { k: "商不變", q: `${a} 本練習本 ${a * k} 元，一樣的練習本 ${b} 本要幾元？`, a: N(b * k, "元"), w: `每本都是 ${a * k} ÷ ${a} ＝ ${k} 元，${b} 本是 ${b * k} 元。`, d: { k, a, b } }; },
      () => { const n = ri(3, 9), m = pick([["一枝筆 x 元，", `買 ${n} 枝的價錢`, `x × ${n}`, [`x ＋ ${n}`, `x ÷ ${n}`, `${n} − x`]], ["弟弟 x 歲，", `比弟弟大 ${n} 歲的哥哥的年齡`, `x ＋ ${n}`, [`x × ${n}`, `x − ${n}`, `${n} − x`]], [`一條繩子 x 公尺，`, `平分成 ${n} 段，每段的長`, `x ÷ ${n}`, [`x × ${n}`, `x − ${n}`, `${n} ÷ x`]]]); return { k: "用 x 表示", q: `${m[0]}怎麼用式子表示「${m[1]}」？`, a: CH(m[2], m[3]), w: `答案是 ${m[2]}。把 x 換成一個數試試看就知道。`, d: { n, m } }; },
    ],
  });

  // ---------- 基準量與比較量 ----------
  add("g6-base", {
    init: () => ({ b: 80, k: 15, m: "times" }), h: 330,
    tools: () => [step("b", "基準量", 20, 100, 10), step("k", "比值", 2, 25, 1, (v) => (v / 10).toFixed(1)), sel("m", "看", [["times", "幾倍"], ["sum", "合起來"], ["dif", "相差"]])],
    draw: (s) => { const q = (s.b * s.k) / 10, u = 480 / Math.max(s.b, q, 100), w1 = s.b * u, w2 = q * u; return t(64, 70, "基準量", 22) + r(120, 40, w1, 62, Y, 'data-h="12"') + t(120 + w1 / 2, 72, s.b, 27) + t(64, 170, "比較量", 22) + r(120, 140, w2, 62, C, 'data-h="12"') + rep(Math.floor(s.k / 10), (i) => l(120 + (i + 1) * w1, 132, 120 + (i + 1) * w1, 210, 'stroke-dasharray="5 5"')) + t(120 + w2 / 2, 172, fx(q), Math.min(27, w2 / 2.2)) + (s.m === "dif" ? r(120 + Math.min(w1, w2), s.k < 10 ? 140 : 40, Math.abs(w1 - w2), 62, "none", 'stroke-dasharray="6 5"') + t(120 + (w1 + w2) / 2, 240, `差 ${fx(Math.abs(q - s.b))}`, 25) : s.m === "sum" ? t(360, 262, `${s.b} ＋ ${fx(q)} ＝ ${fx(s.b + q)}`, 30) : t(360, 262, `${s.b} 的 ${fx(s.k / 10)} 倍`, 30)); },
    read: (s) => { const k = s.k / 10, q = s.b * k; return `<h2>${{ times: "比較量是多少？", sum: "合起來是多少？", dif: "相差多少？" }[s.m]}</h2>${eq({ times: `${s.b} × ${fx(k)} ＝ ${fx(q)}`, sum: `${s.b} × (1 ＋ ${fx(k)}) ＝ ${fx(s.b + q)}`, dif: k >= 1 ? `${s.b} × (${fx(k)} − 1) ＝ ${fx(q - s.b)}` : `${s.b} × (1 − ${fx(k)}) ＝ ${fx(s.b - q)}` }[s.m])}<p>拿來當標準、看成「1」的那個量叫基準量，和它比的叫比較量。比值 ＝ 比較量 ÷ 基準量。</p><p>找基準量的方法：句子裡「是<b>誰</b>的幾倍」「比<b>誰</b>多」，那個「誰」就是基準量。</p>`; },
    task: () => { const b = ri(2, 10) * 10, k = ri(3, 24), m = pick(["times", "sum", "dif"]); return { t: `基準量 ${b}、比較量是它的 ${fx(k / 10)} 倍，看看${{ times: "比較量", sum: "兩個合起來", dif: "兩個相差" }[m]}是多少。`, ok: (s) => s.b === b && s.k === k && s.m === m }; },
    quiz: [
      () => { const q = pick([["哥哥的身高是弟弟的 1.2 倍", "弟弟的身高", ["哥哥的身高", "兩人身高的和"]], ["女生人數是男生的 0.8 倍", "男生人數", ["女生人數", "全班人數"]], ["今年的產量比去年多 15%", "去年的產量", ["今年的產量", "多出來的產量"]], ["鉛筆的價錢是原子筆的一半", "原子筆的價錢", ["鉛筆的價錢", "兩枝筆的價錢"]]]); return { k: "誰是基準量", q: `「${q[0]}」，這句話裡的基準量是哪一個？`, a: CH(q[1], q[2]), w: `和誰比，誰就是基準量，看成 1。答案是${q[1]}。`, d: { q } }; },
      () => { const b = ri(2, 12) * 10, k = pick([1.2, 1.5, 0.8, 0.6, 2.5, 1.1]); return { k: "求比較量", q: `弟弟有 ${b} 元，哥哥的錢是弟弟的 ${k} 倍，哥哥有幾元？`, a: N(+(b * k).toFixed(2), "元"), w: `${b} × ${k} ＝ ${fx(b * k)}。`, d: { b, k } }; },
      () => { const b = ri(3, 15) * 10, k = pick([1.2, 1.5, 0.8, 0.6, 2.5]); return { k: "求基準量", q: `合唱團有 ${fx(b * k)} 人，是管樂團的 ${k} 倍，管樂團有幾人？`, a: N(b, "人"), w: `基準量 ＝ 比較量 ÷ 比值：${fx(b * k)} ÷ ${k} ＝ ${b}。`, d: { b, k } }; },
      () => { const b = ri(2, 12) * 10, k = pick([1.5, 0.8, 0.6, 1.2, 2.5]); return { k: "兩個量的和", q: `紅繩長 ${b} 公分，藍繩長是紅繩的 ${k} 倍，兩條一共長幾公分？`, a: N(+(b * (1 + k)).toFixed(2), "公分"), w: `${b} × (1 ＋ ${k}) ＝ ${fx(b * (1 + k))}。`, d: { b, k } }; },
      () => { const b = ri(2, 9) * 100, v = pick([10, 20, 25, 30, 5]), up = Math.random() < 0.5; return { k: "增加和減少", q: `學校去年有 ${b} 人，今年${up ? "增加" : "減少"}了 ${v}%，今年有幾人？`, a: N((b * (100 + (up ? v : -v))) / 100, "人"), w: `${b} × (1 ${up ? "＋" : "−"} ${v / 100}) ＝ ${(b * (100 + (up ? v : -v))) / 100}。`, d: { b, v, up } }; },
    ],
  });

  // ---------- 柱體的體積和表面積 ----------
  const BASE = { sq: ["四角柱", (a) => a * a, (a) => 4 * a, (a) => S3.rect(-a / 2, -a / 2, a, a), "正方形"], tri: ["三角柱", (a) => (a * a) / 2, null, (a) => [[-a / 2, -a / 2, 0], [a / 2, -a / 2, 0], [-a / 2, a / 2, 0]], "直角三角形"], cir: ["圓柱", (a) => 3.14 * a * a / 4, (a) => 3.14 * a, null, "圓形"] };
  add("g6-prism", {
    init: () => ({ k: "cir", a: 4, h: 5, n: 1, f: 1 }), view: { ratio: 0.66, el: 0.45 },
    fix: (s) => { s.n = Math.min(s.n, s.h); if (s.k !== "cir") s.f = 1; },
    tools: (s) => [sel("k", "底面", [["cir", "圓形"], ["sq", "正方形"], ["tri", "三角形"]]), step("a", s.k === "cir" ? "直徑" : "邊長", 2, 6, 2), step("h", "高", 2, 7), btn("疊上一層", (q) => q.n++, s.n >= s.h || s.f < 1), btn("疊滿", (q) => (q.n = q.h), s.n >= s.h || s.f < 1), ...(s.k === "cir" ? [btn(s.f > 0.5 ? "把側面攤開" : "捲回去", (q, d) => { q.n = q.h; glide(q, "f", q.f > 0.5 ? 0 : 1, d, 1200); })] : [])],
    scene: (s) => { if (s.f < 0.999) return S3.roll(s.a / 2, s.h, s.f); const cols = [Y, G, B, C, "#c3aed6", "#e3d3a1", "#bcd8c4"]; const lab = [S3.label([s.a / 2 + 0.5, 0, s.h / 2], `高 ${s.h}`), S3.label([0, -s.a / 2 - 0.5, 0], `${s.k === "cir" ? "直徑" : "邊長"} ${s.a}`)]; const lays = seq(s.n, (i) => s.k === "cir" ? S3.can("L" + i, 0, 0, i, s.a / 2, 0.98, { side: cols[i % 7], base: cols[i % 7] }) : S3.prism("L" + i, BASE[s.k][3](s.a).map((q) => [q[0], q[1], i]), 0.98, { side: cols[i % 7], base: cols[i % 7], w: 0.018 })).flat(); const ghost = s.k === "cir" ? [{ k: "ring", id: "g", p: [0, 0, s.h], R: s.a / 2, w: 0.02, c: "#24523f" }] : S3.prism("g", BASE[s.k][3](s.a), s.h).filter((o) => o.k === "line"); return [...lays, ...(s.n < s.h ? ghost : []), ...lab]; },
    read: (s) => { const [n, A, L] = BASE[s.k], a = A(s.a), v = a * s.h, side = s.k === "tri" ? 0 : L(s.a) * s.h; return `<h2>${n}</h2>${eq(`底面積 × 高<br>${fx(a, 2)} × ${s.h} ＝ ${fx(v, 2)}`)}<p>底面是${BASE[s.k][4]}，面積 ${fx(a, 2)} 平方公分。高 1 公分的一層，體積就是 ${fx(a, 2)} 立方公分，疊 ${s.h} 層就乘 ${s.h}。</p>${s.k === "tri" ? "<p>不管底面是什麼形狀，只要從下到上都一樣大，都可以用底面積 × 高。</p>" : `<p>側面攤開是長方形：底面的${s.k === "cir" ? "圓周" : "周長"} ${fx(L(s.a), 2)} × 高 ${s.h} ＝ ${fx(side, 2)}。<br>表面積 ＝ 側面 ＋ 2 個底面 ＝ ${fx(side, 2)} ＋ ${fx(a * 2, 2)} ＝ ${fx(side + a * 2, 2)}。</p>`}${s.k === "cir" ? "<p>這裡的圓周率用 3.14。</p>" : ""}`; },
    task: () => { if (Math.random() < 0.35) return { t: "選圓形，把圓柱的側面完全攤開。", ok: (s) => s.k === "cir" && s.f < 0.01 }; const k = pick(["sq", "tri"]), a = pick([2, 4, 6]), h = ri(3, 7), v = BASE[k][1](a) * h; return { t: `疊出體積 ${v} 立方公分的${BASE[k][0]}，要疊滿。`, ok: (s) => s.k === k && s.n === s.h && BASE[k][1](s.a) * s.h === v }; },
    quiz: [
      () => { const A = ri(12, 60), h = ri(4, 15), n = pick(["五角柱", "六角柱", "三角柱", "梯形柱體"]); return { k: "底面積 × 高", q: `一個${n}的底面積是 ${A} 平方公分，高 ${h} 公分，體積是多少？`, a: N(A * h, "立方公分"), w: `${A} × ${h} ＝ ${A * h}。`, d: { A, h, n } }; },
      () => { const R = ri(2, 10), h = ri(3, 12); return { k: "圓柱的體積", q: `圓柱的底面半徑 ${R} 公分，高 ${h} 公分，體積是多少？（圓周率用 3.14）`, v: pic3(S3.can("c", 0, 0, 0, 1.1, 2)), a: N(+(3.14 * R * R * h).toFixed(2), "立方公分"), w: `底面積 ${R} × ${R} × 3.14 ＝ ${fx(3.14 * R * R, 2)}，再乘 ${h}，是 ${fx(3.14 * R * R * h, 2)}。`, d: { R, h } }; },
      () => { const R = ri(2, 10), h = ri(4, 15); return { k: "側面攤開", q: `圓柱的底面半徑 ${R} 公分，高 ${h} 公分。側面攤開是長方形，它的面積是多少？（圓周率用 3.14）`, v: pic3(S3.roll(1, 2, 0.35), { el: 0.7 }), a: N(+(2 * 3.14 * R * h).toFixed(2), "平方公分"), w: `長是圓周 ${R * 2} × 3.14 ＝ ${fx(6.28 * R, 2)}，寬是高 ${h}，面積 ${fx(6.28 * R * h, 2)}。`, d: { R, h } }; },
      () => { const q = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13]]), h = ri(4, 12); return { k: "三角柱的表面積", q: `三角柱的底面是直角三角形，三邊是 ${q.join("、")} 公分，高 ${h} 公分。表面積是多少？`, v: pic3(S3.prism("p", [[0, 0, 0], [2.4, 0, 0], [0, 1.8, 0]], 1.8)), a: N(q[0] * q[1] + sum(q) * h, "平方公分"), w: `兩個底面 ${q[0]} × ${q[1]} ÷ 2 × 2 ＝ ${q[0] * q[1]}，側面 (${q.join(" ＋ ")}) × ${h} ＝ ${sum(q) * h}，一共 ${q[0] * q[1] + sum(q) * h}。`, d: { q, h } }; },
      () => { const a = ri(4, 9), b = ri(3, 8), k = ri(2, 6), h = ri(5, 12), up = a, dn = a + 2 * k; return { k: "梯形底面", q: `柱體的底面是梯形：上底 ${up} 公分、下底 ${dn} 公分、梯形的高 ${b} 公分。柱體的高是 ${h} 公分，體積是多少？`, v: pic3(S3.prism("p", [[0, 0, 0], [3, 0, 0], [2.3, 1.3, 0], [0.7, 1.3, 0]], 1.8), { az: 0.35, el: 0.85 }), a: N(((up + dn) * b * h) / 2, "立方公分"), w: `底面積 (${up} ＋ ${dn}) × ${b} ÷ 2 ＝ ${((up + dn) * b) / 2}，再乘 ${h}，是 ${((up + dn) * b * h) / 2}。`, d: { a, b, k, h, up, dn } }; },
    ],
  });

  // ---------- 怎樣解題 ----------
  // 腳要看得到、數得到
  const leg = (x, y, h) => as(`strip:${x},${y},${x},${y + h},5.6,#e8b77a,6`, l(x, y, x, y + h)), eyes = (x, y) => [-7, 7].map((d) => c(x + d, y - 3, 2.1, INK, 'stroke="none"')).join("");
  const chick = (x, y) => leg(x - 8, y + 14, 26) + leg(x + 8, y + 14, 26) + c(x, y, 21, Y, 'data-h="13"') + eyes(x, y) + p(`M${x - 4.6} ${y + 3}h9.2l-4.6 7Z`, "#d2522e", 'stroke="none" data-h="0"');
  const rabbit = (x, y) => rep(4, (i) => leg(x - 15 + i * 10, y + 12, 28)) + [-1, 1].map((d) => as(`strip:${x + d * 8},${y - 13},${x + d * 11},${y - 33},10,${C},9`, l(x + d * 8, y - 13, x + d * 11, y - 33, `stroke="${C}" stroke-width="9"`))).join("") + c(x, y, 21, C, 'data-h="13"') + eyes(x, y) + c(x, y + 5, 2.6, "#8a3f2f", 'stroke="none"');
  add("g6-solve", {
    init: () => ({ m: "cage", n: 10, x: 0, goal: 28, len: 60, gap: 10, kind: "both" }), h: 330,
    tools: (s) => (s.m === "cage" ? [sel("m", "", [["cage", "雞兔同籠"], ["tree", "種樹"]]), btn("一隻雞換成兔子", (q) => q.x++, s.x >= s.n), btn("換回來", (q) => q.x--, !s.x), btn("換一題", (q) => { q.n = ri(6, 14); q.goal = 2 * q.n + 2 * ri(1, q.n - 1); q.x = 0; })] : [sel("m", "", [["cage", "雞兔同籠"], ["tree", "種樹"]]), step("len", "路長", 20, 100, 10, (v) => `${v} 公尺`), Object.assign(step("gap", "每隔", 5, 20, 5, (v) => `${v} 公尺`), {}), sel("kind", "", [["both", "兩頭都種"], ["one", "一頭種"], ["none", "兩頭不種"], ["ring", "繞一圈"]])]),
    fix: (s) => { if (s.m === "tree" && s.len % s.gap) s.len = Math.ceil(s.len / s.gap) * s.gap > 100 ? 100 - (100 % s.gap) : Math.ceil(s.len / s.gap) * s.gap; },
    draw: (s) => {
      if (s.m === "cage") return rep(s.n, (i) => key("a" + i, (i < s.x ? rabbit : chick)(56 + (i % 7) * 88, 50 + Math.floor(i / 7) * 102))) + t(320, 268, `現在 ${2 * s.n + 2 * s.x} 隻腳，要 ${s.goal} 隻腳`, 30);
      const k = s.len / s.gap, tree = (x, y) => as(`figure:tree,${x},${y - 26},${Math.min(20, 230 / k)}`, l(x, y, x, y - 22, 'stroke-width="5" stroke="#8a6a3f"') + c(x, y - 36, 17, G));
      if (s.kind === "ring") return as("track:320,180,120,15", c(320, 180, 120, "none", 'stroke-width="7" stroke="#b9b3a0"')) + rep(k, (i) => { const q = pol(320, 180, 120, (i * 360) / k); return tree(q[0], q[1] + 8); }) + t(320, 185, `${k} 段`, 28);
      return as("road:40,600,204,15", l(40, 200, 600, 200, 'stroke-width="7" stroke="#b9b3a0"')) + rep(k + 1, (i) => { const x = 40 + (i * 560) / k, on = s.kind === "both" || (s.kind === "one" && i) || (s.kind === "none" && i && i < k); return (on ? tree(x, 198) : as(`pin:${x},202,4,6,#f3e6cd`, l(x, 192, x, 208))) + (i < k ? t(x + 280 / k, 234, i + 1, Math.min(22, 400 / k)) : ""); }) + t(320, 290, `${s.len} ÷ ${s.gap} ＝ ${k} 段`, 27);
    },
    read: (s) => { if (s.m === "cage") { const x = (s.goal - 2 * s.n) / 2; return `<h2>雞和兔子一共 ${s.n} 隻，${s.goal} 隻腳</h2>${s.x === x ? eq(`雞 ${s.n - x} 隻，兔子 ${x} 隻`) : "<p>先假設全部都是雞，再一隻一隻換成兔子。</p>"}<p>全部是雞有 ${2 * s.n} 隻腳，少了 ${s.goal - 2 * s.n} 隻。每換一隻多 2 隻腳，${s.goal - 2 * s.n} ÷ 2 ＝ ${s.x === x ? x : "？"}，就是兔子的數量。</p>`; } const k = s.len / s.gap, n = { both: k + 1, one: k, none: k - 1, ring: k }[s.kind]; return `<h2>要種幾棵樹？</h2>${eq(`${n} 棵`)}<p>先算有幾段：${s.len} ÷ ${s.gap} ＝ ${k} 段。</p><p>${{ both: `兩頭都種，比段數多 1：${k} ＋ 1。`, one: "只種一頭，和段數一樣多。", none: `兩頭都不種，比段數少 1：${k} − 1。`, ring: "繞一圈，頭尾是同一棵，和段數一樣多。" }[s.kind]}</p><p>鋸木頭、爬樓梯、排隊的距離，都是一樣的想法。</p>`; },
    task: () => { if (Math.random() < 0.5) return { t: "雞兔同籠：把雞換成兔子，換到腳的數量剛剛好。", ok: (s) => s.m === "cage" && 2 * s.n + 2 * s.x === s.goal }; const k = pick(["both", "none", "ring"]), g2 = pick([5, 10]), n = ri(4, 8), len = { both: n - 1, none: n + 1, ring: n }[k] * g2; return { t: `種樹：每隔 ${g2} 公尺種一棵，${{ both: "兩頭都種", none: "兩頭不種", ring: "繞一圈" }[k]}，剛好種 ${n} 棵。`, ok: (s) => s.m === "tree" && s.kind === k && s.gap === g2 && { both: s.len / s.gap + 1, none: s.len / s.gap - 1, ring: s.len / s.gap }[k] === n }; },
    quiz: [
      () => { const a = ri(3, 15), b = ri(3, 15); return { k: "雞兔問題", q: `雞和兔子一共 ${a + b} 隻，腳一共 ${2 * a + 4 * b} 隻。兔子有幾隻？`, a: N(b, "隻"), w: `假設全是雞：${2 * (a + b)} 隻腳，少 ${2 * b} 隻，${2 * b} ÷ 2 ＝ ${b} 隻兔子。`, d: { a, b } }; },
      () => { const g2 = ri(3, 12), k = ri(6, 20), m = pick(["both", "none", "ring"]); return { k: "間隔問題", q: { both: `一條 ${g2 * k} 公尺的路，每隔 ${g2} 公尺種一棵樹，頭尾都種，要種幾棵？`, none: `兩棟大樓相距 ${g2 * k} 公尺，中間每隔 ${g2} 公尺放一盆花（靠大樓的地方不放），要放幾盆？`, ring: `圓形水池一圈 ${g2 * k} 公尺，每隔 ${g2} 公尺放一盞燈，要放幾盞？` }[m], a: N({ both: k + 1, none: k - 1, ring: k }[m]), w: `${g2 * k} ÷ ${g2} ＝ ${k} 段，${{ both: "頭尾都種要加 1", none: "頭尾都不放要減 1", ring: "繞一圈和段數一樣" }[m]}。`, d: { g2, k, m } }; },
      () => { const a = ri(20, 60), d = ri(4, 18); return { k: "和差問題", q: `兩個數的和是 ${2 * a + d}，差是 ${d}，比較大的數是多少？`, v: MP.bars([["大數", [[a, "", G], [d, `多 ${d}`, Y]]], ["小數", [[a, "", G]]]]), a: N(a + d), w: `(${2 * a + d} ＋ ${d}) ÷ 2 ＝ ${a + d}。`, d: { a, d } }; },
      () => { let c0, k, y, f; do { c0 = ri(6, 12); k = pick([2, 3, 4]); y = ri(2, 9); f = k * (c0 + y) - y; } while (f - c0 < 22 || f - c0 > 38); return { k: "年齡問題", q: `小美今年 ${c0} 歲，媽媽 ${f} 歲。幾年後媽媽的年齡是小美的 ${k} 倍？`, a: N(y, "年"), w: `年齡差 ${f - c0} 歲不會變。變成 ${k} 倍時，差是小美的 ${k - 1} 倍：${f - c0} ÷ ${k - 1} ＝ ${c0 + y} 歲，${c0 + y} − ${c0} ＝ ${y} 年後。`, d: { c0, k, y, f } }; },
      () => { const a = ri(3, 6), b = ri(2, 5), d = pick([["上衣", "褲子", "件", "條", "穿法"], ["主餐", "飲料", "種", "種", "搭配"]]); return { k: "搭配問題", q: `有 ${a} ${d[2]}${d[0]}、${b} ${d[3]}${d[1]}，各選一${d[2]}，一共有幾種${d[4]}？`, a: N(a * b, "種"), w: `每一${d[2]}${d[0]}都可以配 ${b} ${d[3]}${d[1]}，${a} × ${b} ＝ ${a * b}。`, d: { a, b, d } }; },
    ],
  });

  // ---------- 圓形圖 ----------
  const CO = [C, Y, G, B, P];
  const wheel = (v, cx, cy, R, names, o = {}) => { let a = 0; return v.map((x, i) => { const s0 = (i ? "" : as(`dish:${cx},${cy},${R}`, "")) + pie(cx, cy, R, a, a + x * 3.6, CO[i], 'data-h="11"'), m = pol(cx, cy, R * 0.63, a + x * 1.8); a += x * 3.6; return s0 + (x >= 6 && names[i] !== "" ? t(m[0], m[1] - (o.pct ? 12 : 0), names[i], 21) + (o.pct ? t(m[0], m[1] + 13, `${o.hide === i ? "？" : x}%`, 21) : "") : ""); }).join(""); };
  const split = (n = 4) => { let v; do { v = seq(n - 1, () => ri(2, 9) * 5); v.push(100 - sum(v)); } while (v[n - 1] < 10 || new Set(v).size < n); return v; };
  const TOP = [[["籃球", "游泳", "跳繩", "跑步"], "人", "最喜歡的運動"], [["吃飯", "交通", "娛樂", "存錢"], "元", "這個月的零用錢"], [["國語", "數學", "自然", "其他"], "本", "書架上的書"]];
  add("g6-pie", {
    init: () => ({ v: [40, 30, 20, 10], q: 0, all: 200, on: 0 }), h: 340,
    tools: (s) => [btn(`${TOP[s.q][0][s.on]} 少 5%`, (x) => { const j = (x.on + 1) % 4; x.v[x.on] -= 5; x.v[j] += 5; }, s.v[s.on] <= 5), btn(`${TOP[s.q][0][s.on]} 多 5%`, (x) => { const j = x.v.indexOf(Math.max(...x.v.map((y, i) => (i === x.on ? -1 : y)))); x.v[x.on] += 5; x.v[j] -= 5; }, s.v[s.on] >= 80), sel("all", "全部", [[100, "100"], [200, "200"], [400, "400"]]), btn("換一張圖", (x) => { x.q = (x.q + 1) % 3; x.v = split(); x.on = 0; })],
    act: { on: (s, i) => (s.on = i) },
    draw: (s) => { let a = 0; return wheel(s.v, 190, 170, 155, TOP[s.q][0], { pct: true }) + s.v.map((x) => x).map((x, i) => { const o = tap("on", i, r(392, 24 + i * 74, 236, 62, i === s.on ? CO[i] : W, 'rx="6"') + t(456, 56 + i * 74, TOP[s.q][0][i], 23) + t(560, 56 + i * 74, `${fx((s.all * x) / 100)} ${TOP[s.q][1]}`, 23), TOP[s.q][0][i]); a += x; return o; }).join(""); },
    read: (s) => { const x = s.v[s.on], n = TOP[s.q][0][s.on]; return `<h2>${TOP[s.q][2]}：${n}</h2>${eq(`${x}%，圓心角 ${fx(x * 3.6)}°`)}<p>整個圓是 100%，也是 360°。${n}占 ${x}%：360 × ${fx(x / 100)} ＝ ${fx(x * 3.6)} 度。</p><p>全部 ${s.all} ${TOP[s.q][1]}，${n}有 ${s.all} × ${fx(x / 100)} ＝ ${fx((s.all * x) / 100)} ${TOP[s.q][1]}。</p><p>圓形圖適合看「每一部分占全部的多少」，合起來一定是 100%。</p>`; },
    task: (s) => { const v = pick([25, 50, 35, 45, 15]); return { t: `讓其中一項剛好占 ${v}%，看看圓心角是幾度。`, ok: (x) => x.v[x.on] === v }; },
    quiz: [
      () => { const v = split(), q = pick(TOP), i = ri(0, 3); return { k: "找缺少的百分率", q: `${q[2]}的圓形圖，「？」是百分之多少？`, v: svg(wheel(v, 320, 130, 122, q[0], { pct: true, hide: i }), 260), a: N(v[i], "%"), w: `合起來是 100%：100 − ${v.filter((_, j) => j !== i).join(" − ")} ＝ ${v[i]}。`, d: { v, q, i } }; },
      () => { const v = split(), q = pick(TOP), i = ri(0, 3), all = pick([200, 300, 400, 500, 600]); return { k: "算數量", q: `${q[2]}一共 ${all} ${q[1]}，${q[0][i]}有多少${q[1]}？`, v: svg(wheel(v, 320, 130, 122, q[0], { pct: true }), 260), a: N((all * v[i]) / 100, q[1]), w: `${all} × ${v[i] / 100} ＝ ${(all * v[i]) / 100}。`, d: { v, q, i, all } }; },
      () => { const v = ri(2, 18) * 5; return { k: "圓心角", q: `在圓形圖裡，占 ${v}% 的扇形，圓心角是幾度？`, a: N(+(v * 3.6).toFixed(1), "度"), w: `360 × ${v / 100} ＝ ${fx(v * 3.6)}。`, d: { v } }; },
      () => { const all = pick([40, 50, 200, 25]), v = ri(2, 15) * (all === 25 ? 1 : all / 20), pc = (v / all) * 100; return { k: "算百分率", q: `調查 ${all} 個人，其中 ${v} 個人走路上學，在圓形圖上占百分之多少？`, a: N(+pc.toFixed(2), "%"), w: `${v} ÷ ${all} ＝ ${fx(v / all)} ＝ ${fx(pc)}%。`, d: { all, v, pc } }; },
      () => { const q = pick([["一天的氣溫變化", "折線圖", ["圓形圖", "長條圖"]], ["每一種早餐占全班的百分率", "圓形圖", ["折線圖", "長條圖"]], ["各班回收瓶子的數量，要比哪一班多", "長條圖", ["圓形圖", "折線圖"]], ["一個月的零用錢，各種花費占多少", "圓形圖", ["折線圖", "長條圖"]]]); return { k: "用哪一種圖", q: `要表示「${q[0]}」，用哪一種圖最適合？`, a: CH(q[1], q[2]), w: `${{ 折線圖: "看變化用折線圖", 圓形圖: "看占全部的多少用圓形圖", 長條圖: "比多少用長條圖" }[q[1]]}。`, d: { q } }; },
    ],
  });

  // ---------- 相遇和追趕 ----------
  const walker = (x, y, f, n, toy, turn) => as(`figure:${toy},${x},${y - 14},19,${turn}`, c(x, y - 34, 11, f) + p(`M${x} ${y - 23}v22M${x - 10} ${y - 12}h20M${x} ${y - 1}l-8 14M${x} ${y - 1}l8 14`)) + t(x, y - 62, n, 20);
  const meetT = (s) => (s.m === "meet" ? s.d / (s.a + s.b) : s.a > s.b ? s.d / (s.a - s.b) : Infinity);
  add("g6-meet", {
    init: () => ({ m: "meet", d: 600, a: 60, b: 40, t: 0 }), h: 330,
    tools: (s) => { const z = (x) => Object.assign(x, { after: (q) => { q.t = 0; q.gl = (q.gl || 0) + 1; } }), T = meetT(s), max = Math.min(20, T); return [z(sel("m", "", [["meet", "面對面走"], ["chase", "在後面追"]])), z(step("a", "甲每分鐘", 50, 100, 10, (v) => `${v} 公尺`)), z(step("b", "乙每分鐘", 20, 90, 10, (v) => `${v} 公尺`)), z(step("d", "相距", 200, 1000, 100, (v) => `${v} 公尺`)), range("t", "時間", 0, +Math.max(1, max).toFixed(2), 0.1, (v) => `${fx(v, 1)} 分`), btn("出發", (q, dr) => { q.t = 0; glide(q, "t", max, dr, 2600); })]; },
    draw: (s) => { const T = Math.min(20, meetT(s)), total = s.m === "meet" ? s.d : Math.max(s.a * T, s.d + s.b * T), k = 560 / total, pa = s.a * s.t, pb = s.m === "meet" ? s.d - s.b * s.t : s.d + s.b * s.t; return as("road:40,600,160,18", l(40, 160, 600, 160, 'stroke-width="6" stroke="#b9b3a0"')) + key("wa", walker(40 + pa * k, 146, C, "甲", "kidA", 48)) + key("wb", walker(40 + pb * k, 146, B, "乙", "kidB", s.m === "meet" ? -48 : 48)) + r(40, 190, Math.max(1, pa * k), 26, C) + (s.m === "meet" ? r(40 + pb * k, 190, Math.max(1, s.b * s.t * k), 26, B) : r(40 + s.d * k, 224, Math.max(1, s.b * s.t * k), 26, B)) + t(320, 300, s.m === "chase" && s.a <= s.b ? "甲沒有比較快，追不上" : `還相距 ${fx(Math.max(0, pb - pa), 0)} 公尺`, 28); },
    read: (s) => { const T = meetT(s); return s.m === "meet" ? `<h2>面對面走，多久相遇？</h2>${eq(`${s.d} ÷ (${s.a} ＋ ${s.b}) ＝ ${fx(T, 2)} 分`)}<p>每 1 分鐘，兩個人一共走 ${s.a} ＋ ${s.b} ＝ ${s.a + s.b} 公尺，距離就少這麼多。</p><p>相遇的時候，甲走了 ${fx(s.a * T, 1)} 公尺，乙走了 ${fx(s.b * T, 1)} 公尺，合起來 ${s.d} 公尺。</p>` : `<h2>在後面追，多久追上？</h2>${s.a > s.b ? eq(`${s.d} ÷ (${s.a} − ${s.b}) ＝ ${fx(T, 2)} 分`) : ""}<p>${s.a > s.b ? `每 1 分鐘，甲比乙多走 ${s.a} − ${s.b} ＝ ${s.a - s.b} 公尺，距離就少這麼多。` : "後面的人要走得比較快，才追得上。把甲調快一點看看。"}</p><p>方向相反用速率的和，方向相同用速率的差。</p>`; },
    task: () => { const m = pick(["meet", "chase"]), T = m === "meet" ? pick([4, 5]) : pick([10, 5]); return { t: m === "meet" ? `讓兩個人面對面走，剛好 ${T} 分鐘相遇。` : `讓甲剛好 ${T} 分鐘追上乙。`, ok: (s) => s.m === m && meetT(s) === T }; },
    quiz: [
      () => { const a = ri(5, 9) * 10, b = ri(4, 8) * 10, T = ri(4, 12); return { k: "相遇", q: `甲、乙相距 ${(a + b) * T} 公尺，同時面對面走，甲每分鐘走 ${a} 公尺，乙每分鐘走 ${b} 公尺，幾分鐘後相遇？`, a: N(T, "分鐘"), w: `${(a + b) * T} ÷ (${a} ＋ ${b}) ＝ ${T}。`, d: { a, b, T } }; },
      () => { const b = ri(4, 6) * 10, a = b + ri(1, 4) * 10, T = ri(4, 12); return { k: "追趕", q: `妹妹在前面 ${(a - b) * T} 公尺，每分鐘走 ${b} 公尺；哥哥在後面追，每分鐘走 ${a} 公尺。幾分鐘追上？`, a: N(T, "分鐘"), w: `每分鐘追近 ${a - b} 公尺，${(a - b) * T} ÷ ${a - b} ＝ ${T}。`, d: { b, a, T } }; },
      () => { const v = ri(15, 30), t1 = ri(20, 60), L = ri(8, 20) * 10, br = v * t1 - L; return { k: "火車過橋", q: `火車長 ${L} 公尺，每秒跑 ${v} 公尺，完全通過 ${br} 公尺的橋要幾秒？`, a: N(t1, "秒"), w: `要跑橋長加車長：${br} ＋ ${L} ＝ ${v * t1}，${v * t1} ÷ ${v} ＝ ${t1}。`, d: { v, t1, L, br } }; },
      () => { const s0 = ri(8, 15), w = ri(2, 5), T = ri(2, 5), dn = Math.random() < 0.5, v = dn ? s0 + w : s0 - w; return { k: "順流和逆流", q: `船在靜水中時速 ${s0} 公里，水流時速 ${w} 公里。${dn ? "順" : "逆"}流走 ${v * T} 公里要幾小時？`, a: N(T, "小時"), w: `${dn ? "順流要加" : "逆流要減"}水流：時速 ${v} 公里，${v * T} ÷ ${v} ＝ ${T}。`, d: { s0, w, T, dn, v } }; },
      () => { const q = pick([[60, 40, 48], [30, 60, 40], [40, 120, 60], [90, 45, 60], [20, 30, 24], [60, 30, 40]]); const D = (q[0] * q[1] * 10) / gcd(q[0], q[1]); return { k: "平均速率", q: `上學 ${D} 公尺每分鐘走 ${q[0]} 公尺，放學走同一條路每分鐘走 ${q[1]} 公尺。來回的平均速率是每分鐘幾公尺？`, a: N(q[2], "公尺"), w: `一共走 ${D * 2} 公尺，花 ${D / q[0]} ＋ ${D / q[1]} ＝ ${D / q[0] + D / q[1]} 分，${D * 2} ÷ ${D / q[0] + D / q[1]} ＝ ${q[2]}。不能直接把兩個速率平均。`, d: { q, D } }; },
    ],
  });
})();
