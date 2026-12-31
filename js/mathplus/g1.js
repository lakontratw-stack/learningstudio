// 一年級：100 以內的數、順序、分與合、20 以內加減、長短、形狀、幾點鐘、錢幣、日曆、兩位數加減、分類
(function () {
  "use strict";
  const { add, ri, pick, shuf, seq, rep, sum, INK, G, Y, B, C, P, W, GL, GY, r, c, l, p, t, chip, key, tap, as, svg, clock, eq, readNum, N, NS, CH, OP, near, step, sel, btn, polyShape } = Object.assign({}, MP);
  const COLS = [C, Y, G, B, P];

  // ---------- 十個一捆 ----------
  const stick = (x, y, h = 90) => as(`stick:${x},${y},9,${h}`, r(x, y, 9, h, Y, 'rx="4" stroke-width="1.6"'));
  const bundle = (x, y, h = 90) => as(`bundle:${x},${y},37,${h}`, rep(5, (i) => stick(x + i * 7, y, h)) + r(x - 3, y + h / 2 - 7, 44, 14, C, 'rx="4"'));
  const sticks = (a, b) => rep(a, (i) => key("b" + i, bundle(20 + (i % 6) * 58, 40 + Math.floor(i / 6) * 120))) + rep(b, (i) => key("s" + i, stick(400 + (i % 10) * 22, 40 + Math.floor(i / 10) * 120)));
  add("g1-number", {
    init: () => ({ a: 2, b: 4 }), h: 290,
    tools: (s) => [btn("加一根", (x) => x.b++, s.b >= 20), btn("拿走一根", (x) => x.b--, !s.b), btn("加一捆", (x) => x.a++, s.a >= 9), btn("拿走一捆", (x) => x.a--, !s.a), btn("十根綁一捆", (x) => { x.b -= 10; x.a++; }, s.b < 10 || s.a >= 9), btn("拆開一捆", (x) => { x.a--; x.b += 10; }, !s.a || s.b > 10)],
    draw: (s) => l(380, 20, 380, 270, 'stroke-dasharray="5 7" stroke-width="1.5"') + sticks(s.a, s.b),
    read: (s) => { const v = s.a * 10 + s.b; return `<h2>一共有幾根？</h2>${eq(`${v}　${readNum(v)}`)}<p>${s.a} 捆是 ${s.a * 10} 根，零散的有 ${s.b} 根。</p>${s.b >= 10 ? "<p><b>零散的滿十根了，可以綁成一捆。</b></p>" : "<p>前面的數字是幾捆，後面的數字是零散幾根。</p>"}`; },
    task: () => { const v = ri(13, 89), k = Math.random() < 0.4; return k ? { t: `排出 ${v}，零散的要剛好 ${(v % 10) + 10} 根。`, ok: (s) => s.a * 10 + s.b === v && s.b === (v % 10) + 10 } : { t: `排出 ${v}。`, ok: (s) => s.a * 10 + s.b === v && s.b < 10 }; },
    quiz: [
      () => { const a = ri(2, 9), b = ri(1, 9); return { k: "數一數", q: "一捆有 10 根，一共有幾根？", v: svg(sticks(a, b), 290), a: N(a * 10 + b, "根"), w: `${a} 捆是 ${a * 10} 根，再加 ${b} 根，一共 ${a * 10 + b} 根。`, d: { a, b } }; },
      () => { const a = ri(1, 7), b = ri(11, 19); return { k: "滿十換一", q: `${a} 個十和 ${b} 個一，合起來是多少？`, a: N(a * 10 + b), w: `${b} 個一是 1 個十和 ${b - 10} 個一，所以是 ${a + 1} 個十和 ${b - 10} 個一，就是 ${a * 10 + b}。`, d: { a, b } }; },
      () => { const a = ri(2, 8), b = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== a))[0], list = shuf([a * 10 + b, b * 10 + a, a * 10, a * 10 + 9 === a * 10 + b ? a * 10 + 1 : a * 10 + 9]), m = Math.max(...list); return { k: "比大小", q: "哪一個數最大？", a: CH(m, list.filter((x) => x !== m)), w: `先比有幾個十，一樣多再比幾個一。最大的是 ${m}。`, d: { a, b, list, m } }; },
      () => { const v = ri(21, 98), up = Math.random() < 0.5; return { k: "前一個和後一個", q: up ? `比 ${v} 多 1 的數是多少？` : `比 ${v} 少 1 的數是多少？`, a: N(up ? v + 1 : v - 1), w: `${up ? "往後" : "往前"}數一個，就是 ${up ? v + 1 : v - 1}。`, d: { v, up } }; },
      () => { const k = pick([2, 5, 10]), a = k * ri(1, 6), list = seq(5, (i) => a + i * k), h = ri(2, 4); return { k: "跳著數", q: `${list.map((x, i) => (i === h ? "（　）" : x)).join("、")}，空格是多少？`, a: N(list[h]), w: `每次多 ${k}，所以是 ${list[h]}。`, d: { k, a, list, h } }; },
    ],
  });

  // ---------- 排隊 ----------
  const ANI = ["🐶", "🐱", "🐰", "🐻", "🐼", "🐷", "🐸", "🐵", "🐔", "🦁"], ANAME = ["小狗", "小貓", "兔子", "棕熊", "熊貓", "小豬", "青蛙", "猴子", "小雞", "獅子"];
  const row = (list, on = -1, y = 120) => list.map((a, i) => { const w = 640 / list.length; return key("a" + a, r(i * w + 4, y - 45, w - 8, 96, i === on ? Y : W, 'rx="6" data-mat="maple" data-h="11"') + t(i * w + w / 2, y, ANI[a], Math.min(52, w * 0.7))); }).join("");
  add("g1-order", {
    init: () => ({ list: shuf(seq(10, (i) => i)).slice(0, 8), on: 2 }), h: 230,
    tools: () => [btn("重新排隊", (s) => { s.list = shuf(seq(10, (i) => i)).slice(0, ri(6, 9)); s.on = ri(0, 4); })],
    act: { on: (s, i) => (s.on = i) },
    draw: (s) => { const w = 640 / s.list.length; return t(40, 30, "左", 24) + t(600, 30, "右", 24) + row(s.list, s.on, 110) + s.list.map((a, i) => tap("on", i, `<rect x="${i * w + 4}" y="65" width="${w - 8}" height="96" fill="transparent" stroke="none"/>`, ANAME[a])).join("") + s.list.map((a, i) => t(i * w + w / 2, 196, i + 1, 24)).join(""); },
    read: (s) => { const n = s.list.length, a = ANAME[s.list[s.on]]; return `<h2>${a}排在哪裡？</h2>${eq(`從左邊數是第 ${s.on + 1} 個`)}<p>從右邊數是第 ${n - s.on} 個。</p><p>左邊有 ${s.on} 個，右邊有 ${n - s.on - 1} 個，一共 ${n} 個。</p><p>「第 ${s.on + 1} 個」只有一個；「${s.on + 1} 個」是全部數起來有這麼多。</p>`; },
    task: (s) => { const n = s.list.length, k = ri(2, n - 1), left = Math.random() < 0.5; return { t: `點從${left ? "左" : "右"}邊數來第 ${k} 個。`, ok: (x) => (left ? x.on + 1 : x.list.length - x.on) === k }; },
    quiz: [
      () => { const list = shuf(seq(10, (i) => i)).slice(0, 7), k = ri(2, 6), left = Math.random() < 0.5, i = left ? k - 1 : 7 - k; return { k: "第幾個", q: `從${left ? "左" : "右"}邊數來第 ${k} 個是誰？`, v: svg(row(list, -1, 60), 125), a: CH(ANAME[list[i]], [list[7 - 1 - i], list[(i + 1) % 7], list[(i + 6) % 7], list[(i + 3) % 7]].map((x) => ANAME[x])), w: `從${left ? "左" : "右"}邊開始數 1、2、3……第 ${k} 個是${ANAME[list[i]]}。`, d: { list, k, left, i } }; },
      () => { const a = ri(2, 6), b = ri(2, 6), me = pick(["小明", "小華", "安安", "樂樂"]); return { k: "前面和後面", q: `大家排成一排。${me}的前面有 ${a} 個人，後面有 ${b} 個人，一共有幾個人？`, a: N(a + b + 1, "人"), w: `前面 ${a} 人、後面 ${b} 人，不要忘了${me}自己：${a} ＋ ${b} ＋ 1 ＝ ${a + b + 1}。`, d: { a, b, me } }; },
      () => { const n = ri(7, 10), k = ri(2, n - 2); return { k: "換個方向數", q: `${n} 個小朋友排成一排。從前面數，樂樂是第 ${k} 個；從後面數，樂樂是第幾個？`, a: N(n - k + 1, "", "第"), w: `樂樂後面有 ${n - k} 個人，所以從後面數是第 ${n - k + 1} 個。`, d: { n, k } }; },
      () => { const a = ri(5, 9), b = ri(2, a - 1), sw = Math.random() < 0.5; const line = (n, y, f) => rep(n, (i) => c(50 + i * 62, y, 22, f)); return { k: "比多少", q: "一個對一個，黃色比藍色多幾個，或少幾個？", v: svg(line(sw ? b : a, 45, Y) + line(sw ? a : b, 115, B), 160), a: CH(`${sw ? "少" : "多"} ${a - b} 個`, [`${sw ? "多" : "少"} ${a - b} 個`, `${sw ? "少" : "多"} ${a - b + 1} 個`, `${sw ? "少" : "多"} ${Math.max(a, b)} 個`]), w: `一個對一個以後，沒有對到的有 ${a - b} 個，所以黃色${sw ? "少" : "多"} ${a - b} 個。`, d: { a, b, sw } }; },
      () => { const n = ri(5, 8), k = ri(2, n - 1), first = Math.random() < 0.5, pic = (f) => svg(rep(n, (i) => c(40 + i * 70, 40, 24, f(i) ? C : W)), 80); return { k: "幾個和第幾個", q: first ? `哪一張圖塗的是「從左邊數來第 ${k} 個」？` : `哪一張圖塗的是「從左邊數來 ${k} 個」？`, a: CH(pic(first ? (i) => i === k - 1 : (i) => i < k), [pic(first ? (i) => i < k : (i) => i === k - 1), pic((i) => i === n - k), pic((i) => i >= n - k)], { pics: true }), w: first ? `「第 ${k} 個」只有一個。` : `「${k} 個」是把前面 ${k} 個都塗起來。`, d: { n, k, first } }; },
    ],
  });

  // ---------- 分與合 ----------
  const beads = (n, k, y = 90) => as(`wire:4,${y},636,${y},3,24`, l(20, y, 620, y, 'stroke-width="4"')) + as(`post:8,${y},17,52,46`, "") + as(`post:632,${y},17,52,46`, "") + rep(n, (i) => { const x = i < k ? 48 + i * 50 : 594 - (n - 1 - i) * 50, f = i < k ? C : B; return key("d" + i, as(`bead:${x},${y},22,${f}`, c(x, y, 22, f))); });
  const bond = (a, b, d, cx = 320, y = 60) => l(cx, y, cx - 90, y + 110) + l(cx, y, cx + 90, y + 110) + [[cx, y, a, Y], [cx - 90, y + 110, b, C], [cx + 90, y + 110, d, B]].map(([x, y2, v, f]) => c(x, y2, 36, f) + t(x, y2 + 1, v, 36, 'class="mp-num"')).join("");
  add("g1-split", {
    init: () => ({ n: 8, k: 3, seen: {} }), h: 380,
    fix: (s) => { s.k = Math.min(s.k, s.n); s.seen[s.n] = s.seen[s.n] || {}; s.seen[s.n][s.k] = 1; },
    tools: () => [step("n", "一共", 2, 10), step("k", "左邊", 0, 10)],
    drag: { cut: (s, x) => (s.k = Math.max(0, Math.min(s.n, Math.round((x - 48) / 50 + 0.4)))) },
    draw: (s) => beads(s.n, s.k, 70) + MP.grab("cut", `<rect x="0" y="20" width="640" height="100" fill="transparent" stroke="none"/>`) + bond(s.n, s.k, s.n - s.k, 320, 175),
    read: (s) => { const done = Object.keys(s.seen[s.n] || {}).map(Number).sort((a, b) => a - b); return `<h2>${s.n} 可以分成</h2>${eq(`${s.k} 和 ${s.n - s.k}`)}<p>合起來還是 ${s.n}。</p><p>試過的分法：${done.map((k) => `${k} 和 ${s.n - k}`).join("、") || "還沒有"}</p><p>${s.n} 一共有 ${s.n + 1} 種分法（把 0 也算進去）。</p>`; },
    task: () => { const n = ri(5, 10), k = ri(1, n - 1); return { t: `把 ${n} 分成兩邊，左邊是 ${k}。右邊是多少？`, ok: (s) => s.n === n && s.k === k }; },
    quiz: [
      () => { const n = ri(5, 10), k = ri(1, n - 1); return { k: "分一分", q: "問號是多少？", v: svg(bond(n, k, "？"), 215), a: N(n - k), w: `${n} 分成 ${k} 和 ${n - k}。`, d: { n, k } }; },
      () => { const a = ri(2, 6), b = ri(1, 10 - a); return { k: "合起來", q: "問號是多少？", v: svg(bond("？", a, b), 215), a: N(a + b), w: `${a} 和 ${b} 合起來是 ${a + b}。`, d: { a, b } }; },
      () => { const k = ri(1, 9), bad = shuf([1, 2, 3, 4, 5, 6, 7, 8, 9]).filter((x) => x !== k).slice(0, 3); return { k: "湊成 10", q: "哪一組合起來是 10？", a: CH(`${k} 和 ${10 - k}`, bad.map((x) => `${x} 和 ${10 - x + pick(x > 1 ? [1, -1].filter((e) => 10 - x + e > 0) : [-1])}`)), w: `${k} 和 ${10 - k} 合起來是 10。`, d: { k, bad } }; },
      () => { const n = ri(6, 10), h = ri(2, n - 2); return { k: "藏起來幾個", q: `一共有 ${n} 顆球，有幾顆藏在盒子裡？`, v: svg(rep(n - h, (i) => c(40 + (i % 4) * 58, 45 + Math.floor(i / 4) * 60, 22, G)) + r(330, 20, 260, 130, P, 'rx="6"') + t(460, 86, "？", 50), 170), a: N(h, "顆"), w: `看得到 ${n - h} 顆，${n} 分成 ${n - h} 和 ${h}，所以藏了 ${h} 顆。`, d: { n, h } }; },
      () => { const a = ri(1, 4), b = ri(1, 3), n = ri(a + b + 1, 10); return { k: "分成三份", q: `${n} 顆糖分給三個人，一個人 ${a} 顆、一個人 ${b} 顆，最後一個人有幾顆？`, a: N(n - a - b, "顆"), w: `${a} 和 ${b} 合起來是 ${a + b}，${n} 分成 ${a + b} 和 ${n - a - b}。`, d: { a, b, n } }; },
    ],
  });

  // ---------- 湊十 ----------
  const frame = (x, y) => as(`tray:${x},${y},280,112,#fbf4e4,5,2`, rep(10, (i) => r(x + (i % 5) * 56, y + Math.floor(i / 5) * 56, 56, 56, W, 'stroke-width="1.8"')));
  const cc = (x, y, R, f, o = "", f3 = f) => as(`counter:${x},${y},${R},${f3}`, c(x, y, R, f, o)); // 籌碼
  const spot = (x, y, i) => [x + (i % 5) * 56 + 28, y + Math.floor(i / 5) * 56 + 28];
  add("g1-add", {
    init: () => ({ op: "+", a: 8, b: 5, m: 0 }), h: 280,
    fix: (s) => { if (s.op === "-") { s.a = Math.max(11, Math.min(18, s.a)); s.b = Math.max(s.a - 9, Math.min(9, s.b)); } else { s.a = Math.max(1, Math.min(9, s.a)); } },
    tools: (s) => [Object.assign(sel("op", "", [["+", "加法"], ["-", "減法"]]), { after: (x) => { x.m = 0; if (x.op === "-") { x.a = ri(11, 16); x.b = ri(x.a - 9, 9); } else { x.a = ri(6, 9); x.b = ri(11 - x.a, 9); } } }), ...(s.op === "+" ? [Object.assign(step("a", "左邊", 1, 9), { after: (x) => (x.m = 0) }), Object.assign(step("b", "右邊", 1, 9), { after: (x) => (x.m = 0) }), btn(s.m ? "搬回去" : "搬過去湊十", (x) => (x.m = x.m ? 0 : Math.min(10 - x.a, x.b)))] : [Object.assign(step("a", "全部", 11, 18), { after: (x) => (x.m = 0) }), Object.assign(step("b", "拿走", Math.max(2, s.a - 9), 9), { after: (x) => (x.m = 0) }), btn(s.m ? "放回去" : "從十個那邊拿", (x) => (x.m = x.m ? 0 : 1))])],
    draw: (s) => {
      let out = frame(20, 40) + frame(340, 40);
      if (s.op === "+") {
        for (let i = 0; i < s.a; i++) out += key("a" + i, cc(...spot(20, 40, i), 21, C));
        for (let i = 0; i < s.b; i++) out += key("b" + i, cc(...(i < s.m ? spot(20, 40, s.a + i) : spot(340, 40, i - s.m)), 21, B));
      } else {
        for (let i = 0; i < 10; i++) { const gone = s.m && i >= 10 - s.b; out += key("a" + i, cc(...(gone ? [30 + (i - 10 + s.b) * 46, 230] : spot(20, 40, i)), 21, gone ? GY : C, gone ? 'stroke-dasharray="4 5"' : "", C)); }
        for (let i = 0; i < s.a - 10; i++) out += key("b" + i, cc(...spot(340, 40, i), 21, B));
        if (s.m) out += t(560, 230, "拿走的", 22);
      }
      return out;
    },
    read: (s) => { if (s.op === "+") { const k = Math.min(10 - s.a, s.b); return `<h2>${s.a} ＋ ${s.b}</h2>${s.m ? eq(`${s.a} ＋ ${s.b} ＝ ${s.a + s.b}`) : ""}<p>${s.m ? `從 ${s.b} 搬 ${k} 個過去，左邊變成 ${s.a + k}，右邊剩 ${s.b - k}。${s.a + k} 和 ${s.b - k} 是 ${s.a + s.b}。` : `左邊還差 ${10 - s.a} 個就是 10。搬過去看看。`}</p>`; } return `<h2>${s.a} − ${s.b}</h2>${s.m ? eq(`${s.a} − ${s.b} ＝ ${s.a - s.b}`) : ""}<p>${s.m ? `從 10 拿走 ${s.b}，剩 ${10 - s.b}，再和右邊的 ${s.a - 10} 合起來，是 ${s.a - s.b}。` : `${s.a} 是 10 和 ${s.a - 10}。右邊的 ${s.a - 10} 個不夠拿，從 10 那邊拿。`}</p>`; },
    task: () => { if (Math.random() < 0.6) { const a = ri(6, 9), b = ri(11 - a, 9); return { t: `排出 ${a} ＋ ${b}，再湊十算出來。`, ok: (s) => s.op === "+" && s.a === a && s.b === b && s.m > 0 }; } const a = ri(11, 16), b = ri(a - 9, 9); return { t: `排出 ${a} − ${b}，從十個那邊拿。`, ok: (s) => s.op === "-" && s.a === a && s.b === b && s.m > 0 }; },
    quiz: [
      () => { const a = ri(6, 9), b = ri(11 - a, 9); return { k: "湊十", q: `${a} ＋ ${b} ＝？`, v: svg(frame(20, 10) + frame(340, 10) + rep(a, (i) => cc(...spot(20, 10, i), 21, C)) + rep(b, (i) => cc(...spot(340, 10, i), 21, B)), 135), a: N(a + b), w: `${a} 還差 ${10 - a} 個是 10。${b} 分成 ${10 - a} 和 ${b - 10 + a}，10 ＋ ${b - 10 + a} ＝ ${a + b}。`, d: { a, b } }; },
      () => { const a = ri(11, 17), b = ri(a - 9, 9); return { k: "減法", q: `${a} − ${b} ＝？`, a: N(a - b), w: `從 10 拿走 ${b} 剩 ${10 - b}，再加 ${a - 10}，是 ${a - b}。`, d: { a, b } }; },
      () => { const a = ri(5, 9), b = ri(11 - a, 9), [x, y] = pick([["紅色的花", "黃色的花", "朵"], ["大鳥", "小鳥", "隻"], ["蘋果", "橘子", "個"]].map((q) => [q, 0]))[0].length ? pick([["紅花", "黃花"], ["大鳥", "小鳥"], ["蘋果", "橘子"]]) : ["紅花", "黃花"]; return { k: "合起來的問題", q: `${x}有 ${a} 個，${y}有 ${b} 個，一共有幾個？`.replace(/個/g, x === "紅花" ? "朵" : x === "大鳥" ? "隻" : "個"), a: N(a + b), w: `合起來用加法：${a} ＋ ${b} ＝ ${a + b}。`, d: { a, b, x, y } }; },
      () => { const a = ri(11, 17), b = ri(a - 9, 9), n = pick([["姐姐", "弟弟", "張貼紙", "張"], ["哥哥", "妹妹", "顆彈珠", "顆"], ["爸爸", "媽媽", "本書", "本"]]); return { k: "比多少的問題", q: `${n[0]}有 ${a} ${n[2]}，${n[1]}有 ${b} ${n[2]}，${n[0]}比${n[1]}多幾${n[3]}？`, a: N(a - b, n[3]), w: `比多少用減法：${a} − ${b} ＝ ${a - b}。`, d: { a, b, n } }; },
      () => { const a = ri(4, 9), b = ri(11 - a, 9); return { k: "空格是多少", q: `${a} ＋（　）＝ ${a + b}，空格是多少？`, a: N(b), w: `${a + b} 分成 ${a} 和 ${b}，所以空格是 ${b}。`, d: { a, b } }; },
    ],
  });

  // ---------- 比長短 ----------
  const rope = (len, off, y, f) => as(`rope:${40 + off * 40},${y},${len * 40},26,${{ [C]: "#de7350", [G]: "#6fae86", [B]: "#74aed3", [Y]: "#ecc24f" }[f] || f}`, r(40 + off * 40, y, len * 40, 26, f, 'rx="5"'));
  const cube = (x, y) => r(x, y, 40, 22, W, 'stroke-width="1.6" data-mat="maple" data-h="16"');
  const three = () => { const L = shuf([4, 5, 6, 7, 8, 9]).slice(0, 3); return { len: L, off: L.map((x) => ri(0, 13 - x)), ali: false, cu: false }; };
  add("g1-length", {
    init: () => ({ len: [7, 5, 8], off: [0, 4, 3], ali: false, cu: false, on: -1 }), h: 330,
    tools: (s) => [btn(s.ali ? "放回原來的地方" : "左邊對齊", (x) => (x.ali = !x.ali)), btn(s.cu ? "收起積木" : "用積木量", (x) => (x.cu = !x.cu)), btn("換一組", (x) => Object.assign(x, three(), { on: -1 }))],
    act: { on: (s, i) => (s.on = i) },
    draw: (s) => (s.ali ? l(40, 10, 40, 320, 'stroke-dasharray="6 6"') : "") + s.len.map((n, i) => { const o = s.ali ? 0 : s.off[i], y = 40 + i * 100; return tap("on", i, key("r" + i, rope(n, o, y, s.on === i ? Y : [C, G, B][i]) + (s.cu ? rep(n, (j) => cube(40 + (o + j) * 40, y + 30)) + t(40 + (o + n) * 40 + 24, y + 42, n, 24) : "")), `第 ${i + 1} 條`); }).join(""),
    read: (s) => { const m = Math.max(...s.len), k = ["橘色", "綠色", "藍色"], order = s.len.map((x, i) => [x, k[i]]).sort((a, b) => b[0] - a[0]); return `<h2>${s.on < 0 ? "哪一條最長？點點看" : s.len[s.on] === m ? "對了，這條最長！" : "這條不是最長的"}</h2>${s.cu ? eq(order.map((x) => `${x[1]} ${x[0]} 個積木`).join("<br>")) : ""}<p>${s.ali ? `左邊對齊以後，看右邊：${order.map((x) => x[1]).join(" ＞ ")}。` : "沒有對齊的時候，不容易看出誰長。"}</p><p>用一樣大的積木接著排，數一數就知道長多少。</p>`; },
    task: () => ({ t: "按「換一組」，再點出最長的那一條。", ok: (s) => s.on >= 0 && s.len[s.on] === Math.max(...s.len) }),
    quiz: [
      () => { const n = ri(4, 11); return { k: "用積木量", q: "這枝鉛筆和幾個積木一樣長？", v: svg(p(`M40 30H${40 + n * 40 - 30}L${40 + n * 40} 45L${40 + n * 40 - 30} 60H40Z`, Y) + rep(n, (j) => cube(40 + j * 40, 72)), 105), a: N(n, "個"), w: `一個接一個排，一共 ${n} 個積木。`, d: { n } }; },
      () => { const s = three(), m = Math.max(...s.len), k = ["橘色", "綠色", "藍色"]; return { k: "找最長的", q: "左邊沒有對齊，用格子看一看，哪一條最長？", v: svg(rep(14, (i) => l(40 + i * 40, 10, 40 + i * 40, 190, 'stroke-width="1" opacity=".4"')) + s.len.map((n, i) => rope(n, s.off[i], 25 + i * 58, [C, G, B][i])).join(""), 200), a: CH(k[s.len.indexOf(m)], k), w: `數格子：${s.len.map((n, i) => `${k[i]} ${n} 格`).join("、")}。`, d: { s, m, k } }; },
      () => { const a = ri(6, 12), b = ri(2, a - 1); return { k: "長多少", q: `繩子和 ${a} 個積木一樣長，緞帶和 ${b} 個一樣的積木一樣長。繩子比緞帶長幾個積木？`, a: N(a - b, "個"), w: `${a} − ${b} ＝ ${a - b}。`, d: { a, b } }; },
      () => { const n = shuf(["鉛筆", "尺", "彩色筆", "剪刀", "膠水"]).slice(0, 3), long = Math.random() < 0.5; return { k: "推推看", q: `${n[0]}比${n[1]}長，${n[1]}比${n[2]}長。哪一個最${long ? "長" : "短"}？`, a: CH(long ? n[0] : n[2], n), w: `從長到短是${n[0]}、${n[1]}、${n[2]}。`, d: { n, long } }; },
      () => { const a = ri(3, 7), b = a + pick([1, 2]), x = Math.random() < 0.5; const big = 52, small = 34; return { k: "積木要一樣大", q: "甲和乙一樣長嗎？量的時候，兩邊用的積木不一樣大。", v: svg(t(24, 40, "甲", 24) + r(50, 22, a * big, 34, C) + rep(a, (i) => r(50 + i * big, 60, big, 20, W)) + t(24, 130, "乙", 24) + r(50, 112, a * small, 34, G) + rep(a, (i) => r(50 + i * small, 150, small, 20, W)), 180), a: CH("不一樣長，甲比較長", ["一樣長，都是 " + a + " 個積木", "不一樣長，乙比較長"]), w: `都是 ${a} 個積木，但是甲用的積木比較大，所以甲比較長。要用一樣大的積木量，才能比數量。`, d: { a, b, x, big, small } }; },
    ],
  });

  // ---------- 形狀和形體 ----------
  const { S3, pic3 } = MP;
  const SOL = {
    ball: { n: "球", roll: true, flat: false, print: "印不出平平的形狀", h: 1.5, d: (id, x, y, z) => [{ k: "ball", id, p: [x, y, z + 0.75], R: 0.75, c: B }] },
    can: { n: "圓罐", roll: true, flat: true, print: "圓形", h: 1.7, d: (id, x, y, z) => S3.can(id, x, y, z, 0.68, 1.7, { side: Y, base: "#f7e3ae" }) },
    cube: { n: "正方體盒子", roll: false, flat: true, print: "正方形", h: 1.4, d: (id, x, y, z) => [{ k: "box", id, p: [x, y, z + 0.7], s: [1.4, 1.4, 1.4], c: G }] },
    box: { n: "長方體盒子", roll: false, flat: true, print: "長方形", h: 0.9, d: (id, x, y, z) => [{ k: "box", id, p: [x, y, z + 0.45], s: [2.2, 1.3, 0.9], c: C }] },
  };
  const solidPic = (k, w = 300) => pic3(SOL[k].d("o", 0, 0, 0), { w, h: 230 }) + (w === 300 ? `<span class="mp-name">${SOL[k].n}</span>` : "");
  const FLAT = { 圓形: (x, y, R, f) => c(x, y, R, f), 正方形: (x, y, R, f) => r(x - R * 0.85, y - R * 0.85, R * 1.7, R * 1.7, f), 長方形: (x, y, R, f) => r(x - R * 1.1, y - R * 0.6, R * 2.2, R * 1.2, f), 三角形: (x, y, R, f) => p(`M${x} ${y - R}L${x + R} ${y + R * 0.75}H${x - R}Z`, f) };
  const KEYS = Object.keys(SOL);
  add("g1-shape", {
    init: () => ({ k: "can", m: "look", t: 0 }), view: { ratio: 0.6, el: 0.34, az: -0.35 },
    tools: (s) => { const go = (x) => Object.assign(x, { after: (q) => { q.gl = (q.gl || 0) + 1; q.t = 0; } }); return [go(sel("k", "", KEYS.map((k) => [k, SOL[k].n]))), go(sel("m", "", [["look", "看一看"], ["roll", "滾滾看"], ["pile", "疊疊看"], ["print", "印印看"]])), ...(s.m === "roll" ? [btn("放手", (q, d) => { q.t = 0; MP.glide(q, "t", 1, d, 1500); })] : [])]; },
    scene: (s) => {
      const o = SOL[s.k];
      if (s.m === "pile") return o.flat ? [0, 1, 2].flatMap((i) => o.d("o" + i, 0, 0, i * o.h)) : [-1.7, 0, 1.7].flatMap((x, i) => o.d("o" + i, x, i % 2 ? 0.5 : 0, 0));
      if (s.m === "print") return [...o.d("o", -1.6, 0, 0), ...(s.k === "can" ? [{ k: "cyl", id: "pr", p: [1.4, 0, 0], R: 0.68, h: 0.02, c: "#d2522e" }] : s.k === "ball" ? [{ k: "cyl", id: "pr", p: [1.4, 0, 0], R: 0.06, h: 0.02, c: "#d2522e" }] : [{ k: "box", id: "pr", p: [1.4, 0, 0.01], s: [s.k === "cube" ? 1.4 : 2.2, s.k === "cube" ? 1.4 : 1.3, 0.02], c: "#d2522e", e: 0.001 }])];
      if (s.m === "roll") {
        const a = Math.atan(2 / 5), ramp = [S3.face("r1", [[-3, -1.1, 2], [2, -1.1, 0], [2, 1.1, 0], [-3, 1.1, 2]], "#e3d3a1"), S3.face("r2", [[-3, -1.1, 0], [2, -1.1, 0], [-3, -1.1, 2]], "#cdbb84"), S3.face("r3", [[-3, 1.1, 0], [2, 1.1, 0], [-3, 1.1, 2]], "#cdbb84"), S3.face("r4", [[-3, -1.1, 0], [-3, 1.1, 0], [-3, 1.1, 2], [-3, -1.1, 2]], "#cdbb84")];
        const R = 0.72, x0 = -2.1 + (o.roll ? s.t * s.t * 6.2 : 0), on = (x) => (x < 2 ? (2 - x) * 0.4 : 0), nx = x0 < 2 ? Math.sin(a) : 0, nz = x0 < 2 ? Math.cos(a) : 1;
        const th = o.roll ? R : o.h / 2, cx = x0 + nx * th, cz = on(x0) + nz * th;
        return [...ramp, s.k === "ball" ? { k: "ball", id: "o", p: [cx, 0, cz], R, c: B } : s.k === "can" ? { k: "cyl", id: "o", p: [cx, 0, cz - R], R, h: 1.6, c: Y, lie: true } : { k: "box", id: "o", p: [cx, 0, cz], s: s.k === "cube" ? [1.4, 1.4, 1.4] : [2.2, 1.3, 0.9], c: s.k === "cube" ? G : C, tilt: a }];
      }
      return o.d("o", 0, 0, 0);
    },
    read: (s) => { const o = SOL[s.k]; return `<h2>${o.n}</h2>${eq(`${o.roll ? "會滾" : "不會滾"}，${o.flat ? "可以疊" : "不能疊"}`)}<p>${o.flat ? `有平平的面，可以站好，印出來是${o.print}。` : "整個都是彎彎的面，沒有平平的地方。"}${o.roll && o.flat ? "旁邊是彎彎的，躺下來就會滾。" : ""}</p><p>試試別的東西，看看哪些會滾、哪些可以疊。</p>`; },
    task: () => { const k = pick(KEYS), m = pick([["roll", "滾滾看"], ["pile", "疊疊看"], ["print", "印印看"]]); return { t: `拿${SOL[k].n}來「${m[1]}」。先猜會怎麼樣${m[0] === "roll" ? "，再按「放手」" : ""}。`, ok: (s) => s.k === k && s.m === m[0] && (s.m !== "roll" || s.t === 1) }; },
    quiz: [
      () => { const q = pick([["會滾，也可以疊起來", "can"], ["會滾，可是疊不起來", "ball"]]); return { k: "會滾還是可以疊", q: `哪一個${q[0]}？`, a: CH(solidPic(q[1]), KEYS.filter((k) => k !== q[1]).map((k) => solidPic(k)), { pics: true }), w: `答案是${SOL[q[1]].n}。${q[1] === "can" ? "它有彎彎的面會滾，也有平平的面可以疊。" : "它整個都是彎彎的面。"}`, d: { q } }; },
      () => { const k = pick(["can", "cube", "box"]); return { k: "印出來的形狀", q: `把${SOL[k].n}的底面印在紙上，會印出什麼形狀？`, v: solidPic(k, 480), a: CH(SOL[k].print, ["圓形", "正方形", "長方形", "三角形"]), w: `底面是${SOL[k].print}，印出來就是${SOL[k].print}。`, d: { k } }; },
      () => { const names = shuf(Object.keys(FLAT)), n = ri(3, 6), list = shuf([...seq(n, () => names[0]), ...seq(ri(2, 3), () => names[1]), ...seq(2, () => names[2])]); return { k: "數一數", q: `圖裡有幾個${names[0]}？`, v: svg(list.map((x, i) => FLAT[x](60 + (i % 6) * 104, 55 + Math.floor(i / 6) * 105, ri(24, 38), pick(COLS))).join(""), list.length > 6 ? 215 : 110), a: N(n, "個"), w: `一個一個圈起來數，${names[0]}有 ${n} 個。大小、顏色不一樣，形狀還是一樣。`, d: { names, n, list } }; },
      () => { const q = pick([["一顆籃球", "球"], ["一罐可樂", "圓罐"], ["一個骰子", "正方體盒子"], ["一盒面紙", "長方體盒子"], ["一顆彈珠", "球"], ["一捲衛生紙", "圓罐"]]); return { k: "生活裡的形體", q: `${q[0]}和哪一個形體最像？`, a: CH(q[1], KEYS.map((k) => SOL[k].n)), w: `${q[0]}的樣子像${q[1]}。`, d: { q } }; },
      () => { const q = pick([["三角形", "有 3 個角、3 條直直的邊"], ["圓形", "沒有角，整條邊都是彎彎的"], ["正方形", "有 4 個角，4 條邊一樣長"]]); return { k: "猜猜我是誰", q: `我${q[1]}。我是什麼形狀？`, a: CH(q[0], ["三角形", "圓形", "正方形", "長方形"]), w: `這是${q[0]}：${q[1]}。`, d: { q } }; },
    ],
  });

  // ---------- 幾點鐘 ----------
  const say = (m) => { const h = Math.floor(m / 60) % 12 || 12; return `${h} 點${m % 60 ? "半" : ""}`; };
  add("g1-clock", {
    init: () => ({ m: 180 }), h: 380,
    fix: (s) => { s.m = ((s.m % 720) + 720) % 720; },
    tools: () => [btn("往前半小時", (s) => (s.m += 30)), btn("往回半小時", (s) => (s.m -= 30)), btn("往前一小時", (s) => (s.m += 60))],
    drag: { hand: (s, x, y) => { let a = (Math.atan2(x - 320, 190 - y) * 180) / Math.PI; if (a < 0) a += 360; s.m = Math.round(a / 15) * 30; } },
    draw: (s) => clock(320, 190, 172, s.m) + MP.grab("hand", `<circle cx="320" cy="190" r="172" fill="transparent" stroke="none"/>`),
    read: (s) => `<h2>現在是</h2>${eq(say(s.m))}<p>${s.m % 60 ? `長針指著 6，短針走到 ${Math.floor(s.m / 60) || 12} 和 ${(Math.floor(s.m / 60) + 1) % 12 || 12} 的中間。` : `長針指著 12，短針指著 ${Math.floor(s.m / 60) || 12}。`}</p><p>拖短針轉一轉：長針走一圈，短針走一大格。</p>`,
    task: () => { const m = ri(0, 23) * 30; return { t: `把時鐘轉到 ${say(m)}。`, ok: (s) => s.m === m }; },
    quiz: [
      () => { const m = ri(2, 23) * 30; return { k: "看時鐘", q: "現在幾點？", v: svg(clock(320, 120, 110, m), 240), a: CH(say(m), [say(m + 30), say(m + 60), say(m - 30), say(((m % 60) / 5 || 12) * 60)]), w: `先看短針在哪裡，再看長針。長針指 ${m % 60 ? "6 是半" : "12 是整"}，所以是 ${say(m)}。`, d: { m } }; },
      () => { const m = ri(1, 23) * 30, pic = (x) => svg(clock(80, 80, 74, x), 160, 160); return { k: "找時鐘", q: `哪一個時鐘是 ${say(m)}？`, a: CH(pic(m), [pic(m + 30), pic(m + 60), pic(m + 180)], { pics: true }), w: `${say(m)}的時候，長針指 ${m % 60 ? "6" : "12"}。`, d: { m } }; },
      () => { const h = ri(1, 9), k = ri(1, 3); return { k: "過了幾小時", q: `現在 ${h} 點，再過 ${k} 小時是幾點？`, a: N(h + k, "點"), w: `短針走 ${k} 大格，從 ${h} 走到 ${h + k}。`, d: { h, k } }; },
      () => { const h = ri(1, 11); return { k: "半小時", q: `現在 ${h} 點半，再過半小時是幾點？`, a: N(h + 1, "點"), w: `長針從 6 走到 12，就是 ${h + 1} 點。`, d: { h } }; },
      () => { const q = pick([["吃早餐", "早上 7 點"], ["吃午餐", "中午 12 點"], ["放學以後寫功課", "下午 5 點"], ["準備睡覺", "晚上 9 點"]]); return { k: "一天的時間", q: `${q[0]}的時間，最可能是哪一個？`, a: CH(q[1], ["早上 7 點", "中午 12 點", "下午 5 點", "晚上 9 點"].filter((x) => x !== q[1])), w: `${q[0]}大多在${q[1]}左右。`, d: { q } }; },
    ],
  });

  // ---------- 錢幣 ----------
  const COIN = { 1: ["#d9a066", 23], 5: ["#d5d8d6", 26], 10: ["#d5d8d6", 30], 50: ["#ecc65a", 34] };
  const coin = (x, y, v) => as(`coin:${x},${y},${v},${COIN[v][1]}`, c(x, y, COIN[v][1], COIN[v][0]) + c(x, y, COIN[v][1] - 5, "none", 'stroke-width="1"') + t(x, y + 1, v, COIN[v][1] * 0.85));
  const pay = (ok, start = []) => ({
    init: () => ({ tray: start.slice() }), h: 300, ok,
    tools: () => [btn("全部拿走", (s) => (s.tray = []))],
    act: { put: (s, v) => { if (s.tray.length < 18) { s.tray.push(v); s.tray.sort((a, b) => b - a); } }, back: (s, i) => s.tray.splice(i, 1) },
    draw: (s) => [1, 5, 10, 50].map((v, i) => tap("put", v, r(20 + i * 154, 8, 138, 82, W, 'rx="6"') + coin(88 + i * 154, 49, v), `放一個 ${v} 元`)).join("") + as(`tray:20,106,600,186,#bfdccb`, r(20, 106, 600, 186, GL, 'rx="6"')) + s.tray.map((v, i) => tap("back", i, key(`k${v}-${s.tray.slice(0, i).filter((x) => x === v).length}`, coin(62 + (i % 9) * 65, 152 + Math.floor(i / 9) * 78, v)), `拿回一個 ${v} 元`)).join(""),
  });
  const coinPic = (list) => svg(list.map((v, i) => coin(50 + (i % 8) * 76, 45 + Math.floor(i / 8) * 80, v)).join(""), list.length > 8 ? 170 : 90);
  const least = (n) => { let k = 0; for (const v of [50, 10, 5, 1]) { k += Math.floor(n / v); n %= v; } return k; };
  add("g1-money", {
    ...pay(() => false, [10, 10, 5]),
    read: (s) => { const v = sum(s.tray), k = least(v); return `<h2>盤子裡有</h2>${eq(`${v} 元`)}<p>${[50, 10, 5, 1].map((x) => [x, s.tray.filter((y) => y === x).length]).filter((x) => x[1]).map(([x, m]) => `${m} 個 ${x} 元是 ${x * m} 元`).join("，") || "點上面的錢幣放進來"}。</p>${v && s.tray.length > k ? `<p>一樣是 ${v} 元，最少只要 ${k} 個錢幣。</p>` : v ? "<p>這是用最少錢幣的付法。</p>" : ""}`; },
    task: () => { const v = ri(8, 78), k = Math.random() < 0.5; return k ? { t: `付 ${v} 元，用最少的錢幣。`, ok: (s) => sum(s.tray) === v && s.tray.length === least(v) } : { t: `付出剛好 ${v} 元。`, ok: (s) => sum(s.tray) === v }; },
    quiz: [
      () => { const list = [...seq(ri(0, 1), () => 50), ...seq(ri(1, 4), () => 10), ...seq(ri(0, 2), () => 5), ...seq(ri(1, 4), () => 1)]; return { k: "數錢", q: "一共有多少元？", v: coinPic(list), a: N(sum(list), "元"), w: `從大的錢幣開始數，一共 ${sum(list)} 元。`, d: { list } }; },
      () => { const v = ri(12, 68); return { k: "付錢", q: `付出剛好 ${v} 元。點上面的錢幣放進盤子，點盤子裡的可以拿回來。`, a: OP(pay((s) => sum(s.tray) === v)), w: `例如 ${[50, 10, 5, 1].reduce((o, x) => { const k = Math.floor(o.n / x); o.n %= x; if (k) o.s.push(`${k} 個 ${x} 元`); return o; }, { n: v, s: [] }).s.join("、")}。別的付法只要是 ${v} 元都對。`, d: { v } }; },
      () => { const q = pick([[1, 50, 10, 5], [2, 50, 10, 10], [1, 10, 5, 2], [3, 10, 5, 6], [2, 10, 1, 20], [2, 5, 1, 10]]); return { k: "換錢", q: `${q[0]} 個 ${q[1]} 元，可以換成幾個 ${q[2]} 元？`, a: N(q[3], "個"), w: `${q[0]} 個 ${q[1]} 元是 ${q[0] * q[1]} 元，${q[3]} 個 ${q[2]} 元也是 ${q[0] * q[1]} 元。`, d: { q } }; },
      () => { const v = ri(16, 48), have = v + pick([-3, -1, 0, 2, 5]), ok = have >= v; return { k: "夠不夠", q: `一枝筆 ${v} 元，你有 ${have} 元，夠買嗎？`, a: CH(ok ? (have === v ? "剛剛好" : `夠，還剩 ${have - v} 元`) : `不夠，還差 ${v - have} 元`, [`不夠，還差 ${Math.abs(have - v) || 2} 元`, `夠，還剩 ${Math.abs(have - v) || 1} 元`, "剛剛好"]), w: `比一比 ${have} 和 ${v}，${ok ? (have === v ? "一樣多" : `多 ${have - v} 元`) : `少 ${v - have} 元`}。`, d: { v, have, ok } }; },
      () => { const v = ri(21, 79); return { k: "最少的錢幣", q: `要付 ${v} 元，最少要用幾個錢幣？（有 50 元、10 元、5 元、1 元）`, a: N(least(v), "個"), w: `先用大的錢幣：${[50, 10, 5, 1].reduce((o, x) => { const k = Math.floor(o.n / x); o.n %= x; if (k) o.s.push(`${x} 元 ${k} 個`); return o; }, { n: v, s: [] }).s.join("、")}，一共 ${least(v)} 個。`, d: { v } }; },
    ],
  });

  // ---------- 日曆 ----------
  const WD = "日一二三四五六", days = (y, m) => new Date(y, m, 0).getDate(), wd = (y, m, d) => new Date(y, m - 1, d).getDay();
  const cal = (y, m, on = [], f) => { const s0 = wd(y, m, 1), w = 640 / 7; return rep(7, (i) => t(i * w + w / 2, 20, WD[i], 22, i % 6 ? "" : 'fill="#ad3b1a"')) + rep(days(y, m), (i) => { const d = i + 1, k = s0 + i, x = (k % 7) * w, yy = 40 + Math.floor(k / 7) * 50, s = r(x + 2, yy, w - 4, 46, on.includes(d) ? Y : W, 'stroke-width="1.4" rx="4"') + t(x + w / 2, yy + 24, d, 24); return f ? tap("day", d, s, `${m} 月 ${d} 日`) : s; }); };
  const month = () => [pick([2026, 2027]), ri(1, 12)];
  const place = (y, m) => { const list = []; for (let i = 1; i <= days(y, m); i++) list.push(wd(y, m, i)); return list; };
  add("g1-calendar", {
    init: () => ({ y: 2027, m: 1, d: 6 }), h: 345,
    fix: (s) => { if (s.m > 12) { s.m = 1; s.y++; } if (s.m < 1) { s.m = 12; s.y--; } s.d = Math.min(s.d, days(s.y, s.m)); },
    tools: (s) => [btn("上個月", (x) => x.m--), btn("下個月", (x) => x.m++), btn("前一天", (x) => { x.d--; if (!x.d) { x.m--; const [y, m] = x.m ? [x.y, x.m] : [x.y - 1, 12]; x.d = days(y, m); } }), btn("後一天", (x) => { x.d++; if (x.d > days(x.y, x.m)) { x.d = 1; x.m++; } }), btn("下個星期的同一天", (x) => { x.d += 7; const n = days(x.y, x.m); if (x.d > n) { x.d -= n; x.m++; } })],
    act: { day: (s, d) => (s.d = d) },
    draw: (s) => cal(s.y, s.m, [s.d], true),
    read: (s) => `<h2>${s.m} 月 ${s.d} 日</h2>${eq(`星期${WD[wd(s.y, s.m, s.d)]}`)}<p>${s.m} 月有 ${days(s.y, s.m)} 天。從星期日到星期六是一個星期，有 7 天。</p><p>同一直排的星期都一樣，往下一格就是 7 天以後。</p>`,
    task: (s) => { const m = ri(1, 12), d = ri(1, 28); return { t: `在日曆上找到 ${m} 月 ${d} 日，看看是星期幾。`, ok: (x) => x.m === m && x.d === d }; },
    quiz: [
      () => { const [y, m] = month(), d = ri(1, 28); return { k: "看日曆", q: `這是 ${m} 月的日曆。${m} 月 ${d} 日是星期幾？`, v: svg(cal(y, m), 345), a: CH(`星期${WD[wd(y, m, d)]}`, [1, 6, 2].map((k) => `星期${WD[(wd(y, m, d) + k) % 7]}`)), w: `找到 ${d}，往上看是星期${WD[wd(y, m, d)]}。`, d: { y, m, d } }; },
      () => { const k = ri(0, 6), n = ri(1, 3), up = Math.random() < 0.5; return { k: "昨天和明天", q: `今天是星期${WD[k]}，${up ? (n === 1 ? "明天" : `再過 ${n} 天`) : n === 1 ? "昨天" : `${n} 天前`}是星期幾？`, a: CH(`星期${WD[(k + (up ? n : 7 - n)) % 7]}`, [1, 2, 3, 4, 5, 6].map((x) => `星期${WD[(k + x) % 7]}`).filter((x) => x !== `星期${WD[k]}`)), w: `從星期${WD[k]}往${up ? "後" : "前"}數 ${n} 天。`, d: { k, n, up } }; },
      () => { const d = ri(1, 20), m = ri(1, 12); return { k: "一個星期後", q: `今天是 ${m} 月 ${d} 日，一個星期以後是 ${m} 月幾日？`, a: N(d + 7, "日"), w: `一個星期是 7 天，${d} ＋ 7 ＝ ${d + 7}。`, d: { d, m } }; },
      () => { const [y, m] = month(), k = ri(0, 6), n = place(y, m).filter((x) => x === k).length; return { k: "數一數", q: `${m} 月有幾個星期${WD[k]}？`, v: svg(cal(y, m), 345), a: N(n, "個"), w: `看星期${WD[k]}那一排，一共有 ${n} 個。`, d: { y, m, k, n } }; },
      () => { const a = ri(2, 15), b = a + ri(3, 9), m = ri(1, 12); return { k: "還有幾天", q: `今天是 ${m} 月 ${a} 日，${m} 月 ${b} 日要去動物園，還要等幾天？`, a: N(b - a, "天"), w: `從 ${a} 往後數到 ${b}，要 ${b - a} 天：${b} − ${a} ＝ ${b - a}。`, d: { a, b, m } }; },
    ],
  });

  // ---------- 兩位數的加減（一年級只做不進位、不退位和加減整十） ----------
  const easy = (op) => { const a1 = ri(1, 5), a0 = ri(1, 5), b1 = ri(0, op === "+" ? 9 - a1 - 1 : a1), b0 = ri(0, op === "+" ? 9 - a0 : a0); return op === "+" ? [a1 * 10 + a0, b1 * 10 + b0 || 10] : [a1 * 10 + a0 + 30, b1 * 10 + b0 || 10]; };
  const tens = MP.regroup({ places: ["十", "個"], dec: 0, gen: (op) => { if (op === "-") return easy("-"); const a = ri(12, 58), b = ri(5, 9); return [a, b]; } });
  add("g1-tens", {
    ...tens,
    quiz: [
      () => { const [a, b] = easy("+"); return { k: "加法", q: `${a} ＋ ${b} ＝？`, a: N(a + b), w: `十和十加、一和一加：${a} ＋ ${b} ＝ ${a + b}。`, d: { a, b } }; },
      () => { const [a, b] = easy("-"); return { k: "減法", q: `${a} − ${b} ＝？`, a: N(a - b), w: `十減十、一減一：${a} − ${b} ＝ ${a - b}。`, d: { a, b } }; },
      () => { const a = ri(12, 48), b = ri(2, 4) * 10; return { k: "加整十", q: `${a} ＋ ${b} ＝？`, v: svg(sticks(Math.floor(a / 10), a % 10), 170), a: N(a + b), w: `多 ${b / 10} 捆，零散的不變，是 ${a + b}。`, d: { a, b } }; },
      () => { const a = ri(20, 50), b = ri(11, 39), n = pick([["車上有", "人", "又上來", "人", "現在有幾人"], ["盒子裡有", "顆糖", "再放進", "顆", "一共有幾顆"]]); return { k: "應用問題", q: `${n[0]} ${a} ${n[1]}，${n[2]} ${b} ${n[3]}，${n[4]}？`, a: N(a + b), w: `變多了用加法：${a} ＋ ${b} ＝ ${a + b}。`, d: { a, b, n } }; },
      () => { const a = ri(31, 79), k = pick([10, 20]); return { k: "少十、少二十", q: `比 ${a} 少 ${k} 的數是多少？`, a: N(a - k), w: `少 ${k / 10} 個十，後面的數字不變，是 ${a - k}。`, d: { a, k } }; },
    ],
  });

  // ---------- 分類 ----------
  const SH = ["圓形", "正方形", "三角形"], CN = ["橘色", "黃色", "綠色"], CF = [C, Y, G];
  const things = () => seq(14, (i) => ({ i, a: ri(0, 2), b: ri(0, 2), z: ri(0, 1) }));
  const thing = (o, x, y) => key("t" + o.i, FLAT[SH[o.a]](x, y, o.z ? 24 : 14, CF[o.b]));
  const by = { a: [SH, (o) => o.a], b: [CN, (o) => o.b], z: [["小的", "大的"], (o) => o.z] };
  const pile = (list, k) => { const [names, f] = by[k], w = 640 / names.length; return names.map((n, j) => { const q = list.filter((o) => f(o) === j); return as(`tray:${j * w + 10},10,${w - 20},288,${j % 2 ? "#fbf4e4" : "#d6e8dc"}`, r(j * w + 4, 4, w - 8, 300, j % 2 ? W : GL, 'rx="6"')) + q.map((o, m) => thing(o, j * w + w / 2 + ((m % 3) - 1) * 56, 46 + Math.floor(m / 3) * 54)).join("") + t(j * w + w / 2, 330, `${n} ${q.length} 個`, 24); }).join(""); };
  const mess = (list) => list.map((o, i) => thing(o, 48 + (i % 7) * 91 + ((i * 37) % 23) - 11, 85 + Math.floor(i / 7) * 130 + ((i * 53) % 31) - 15)).join("");
  add("g1-sort", {
    init: () => ({ list: things(), k: "" }), h: 350,
    tools: () => [sel("k", "照", [["a", "形狀分"], ["b", "顏色分"], ["z", "大小分"], ["", "混在一起"]]), btn("換一堆", (s) => { s.list = things(); s.k = ""; })],
    draw: (s) => (s.k ? pile(s.list, s.k) : mess(s.list)),
    read: (s) => { if (!s.k) return "<h2>這裡有幾個東西？</h2><p>混在一起不好數。選一個分法，把一樣的放在一起。</p>"; const [n, f] = by[s.k], k = n.map((_, j) => s.list.filter((o) => f(o) === j).length); return `<h2>分好了</h2>${eq(n.map((x, j) => `${x} ${k[j]} 個`).join("<br>"))}<p>合起來 ${k.join(" ＋ ")} ＝ ${sum(k)} 個。換一種分法，每一堆的個數不一樣，合起來還是 ${sum(k)} 個。</p>`; },
    task: () => { const k = pick(["a", "b", "z"]); return { t: `把東西照${{ a: "形狀", b: "顏色", z: "大小" }[k]}分開，數一數哪一堆最多。`, ok: (s) => s.k === k }; },
    quiz: [
      () => { const L = things(), k = pick(["a", "b"]), [n, f] = by[k], j = ri(0, 2), v = L.filter((o) => f(o) === j).length; return { k: "數一種", q: `${n[j]}的有幾個？`, v: svg(mess(L), 300), a: N(v, "個"), w: `只看${k === "a" ? "形狀" : "顏色"}，一個一個數，有 ${v} 個。`, d: { L, k, n, f, j, v } }; },
      () => { const L = things(), k = pick(["a", "b", "z"]); return { k: "怎麼分的", q: "這些東西是照什麼分成一堆一堆的？", v: svg(pile(L, k).replace(/<text[^>]*>[^<]*<\/text>/g, ""), 310), a: CH({ a: "形狀", b: "顏色", z: "大小" }[k], ["形狀", "顏色", "大小"]), w: `同一堆的${{ a: "形狀", b: "顏色", z: "大小" }[k]}都一樣。`, d: { L, k } }; },
      () => { let k; do k = [ri(2, 9), ri(2, 9), ri(2, 9)]; while (new Set(k).size < 3); const n = shuf(["蘋果", "香蕉", "橘子", "西瓜"]).slice(0, 3), most = Math.random() < 0.5, v = most ? Math.max(...k) : Math.min(...k); return { k: "最多和最少", q: `整理好了：${n.map((x, i) => `${x} ${k[i]} 個`).join("、")}。哪一種最${most ? "多" : "少"}？`, a: CH(n[k.indexOf(v)], n), w: `${v} 是最${most ? "大" : "小"}的數。`, d: { k, n, most, v } }; },
      () => { const a = ri(5, 9), b = ri(1, a - 1); return { k: "多幾個", q: `分類以後，紅球有 ${a} 個，藍球有 ${b} 個，紅球比藍球多幾個？`, a: N(a - b, "個"), w: `${a} − ${b} ＝ ${a - b}。`, d: { a, b } }; },
      () => { const L = things(), a = ri(0, 2), b = ri(0, 2), v = L.filter((o) => o.a === a && o.b === b).length; return { k: "兩個條件", q: `又是${CN[b]}、又是${SH[a]}的有幾個？（沒有就寫 0）`, v: svg(mess(L), 300), a: N(v, "個"), w: `先找${CN[b]}的，再從裡面找${SH[a]}，有 ${v} 個。`, d: { L, a, b, v } }; },
    ],
  });
})();
