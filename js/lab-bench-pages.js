(function (g) {
  "use strict";
  // 數學實驗室的立體畫面：mathlab/ 那 31 頁各自怎麼變成實驗桌上的東西（2026-12-27）。
  // 那些網頁的程式沒有動；這裡只看它畫出來的圖，認出「這個圓是時鐘、這條線是尺」，告訴 js/lab-bench.js 換成哪一個模型，
  // 再把網頁裡的東西換個位置（左邊是桌上的實驗，右邊是筆記本），選「平面」的時候全部放回原位。
  // 規則：rule(e, s, b) 看到一個元素，回傳
  //   "名字:參數"（換成教具，裡面的不畫）、{ m: 教具, keep: "ink"（裡面的線和字照印）或 "all"（裡面照常） }、
  //   { h: 多高（0 是印在紙上）, mat: "maple" 原木或 "paint", fill, stroke }、"none" 不要畫、什麼都不回傳就照一般的方式
  const Bench = g.Bench;
  if (!Bench) return;
  const doc = g.document,
    root = doc.documentElement,
    file = decodeURIComponent(g.location.pathname.split("/").pop() || ""),
    quiz = /(^|-)quiz\.html$/.test(file),
    name = file.replace(/(-quiz)?\.html$/, "").replace(/^quiz$/, "circle");
  const n = (e, k) => parseFloat(e.getAttribute(k)) || 0,
    a = (e, k) => (e.getAttribute(k) || "").toLowerCase(),
    is = (e, q) => e.matches(q),
    $ = (q) => doc.querySelector(q),
    $$ = (q) => [...doc.querySelectorAll(q)];
  // 顏色：網頁的說明會提到「綠點」「金色邊」「藍色鏡子」「橘色外框」，模型的顏色要和字一樣
  const ORANGE = "#dc8233", DOT = "#2f9a74", TAN = "#d9c39a", RED = "#d8573f", GOLD = "#f0bf45", GREEN = "#3f9a7a", BLUE = "#4f94c6";
  const PAPER = "#fffdf6"; // 紙。照上光以後和卡片的顏色（--sheetc）一樣
  // 圖案文字 → 真的東西
  const TOY = { "🧸": "bear", "🍎": "apple", "📘": "bluebook", "⚽": "soccer", "🎁": "gift", "🚗": "carA", "🥕": "carrot", "🍐": "pear", "🧱": "bricks", "🍊": "orange", "🍪": "cookie", "🍬": "candy", "🐇": "rabbit", "🐰": "rabbit", "🐸": "frog", "🍌": "banana", "🍞": "bread" },
    FOOD = new Set(["apple", "carrot", "orange", "cookie", "candy", "banana", "bread"]),
    SIZE = { bear: 1, bluebook: 0.94, gift: 0.84, bricks: 0.86, soccer: 0.78, pear: 0.94, apple: 0.76, orange: 0.72, carA: 1, carrot: 1 };
  const toy = (e) => TOY[(e.textContent || "").trim()];
  const lay = (t, x, y, r, deg = 0, fit = 0) => (FOOD.has(t) ? `food:${t},${x},${y},${r},${deg}` : `figure:${t},${x},${y},${r},${deg},${fit}`); // 放在桌上
  const line = (e) => [n(e, "x1"), n(e, "y1"), n(e, "x2"), n(e, "y2")];
  const pale = (e) => /^(white|#(fff|ffffff|fffdf6|fffefa))$/.test(a(e, "fill")); // 還沒塗的格子
  const knob = (e, r, col, up = 0) => `knob:${n(e, "cx")},${n(e, "cy")},${r},${col},,${up}`;

  // 一般的規則：所有網頁都先看這些
  function common(e, s) {
    if (e.tagName !== "text") return null;
    const t = toy(e), z = s.fs || 24;
    return t ? lay(t, n(e, "x"), n(e, "y") - z * 0.35, z * 0.52) : null;
  }

  const P = {
    // ---------- 一、二年級 ----------
    clock: {
      svg: "#clock", lay: ".workspace", side: 400, notes: ".time-card",
      rule(e) {
        if (e.tagName === "circle" && !e.closest(".hand")) return n(e, "r") > 200 ? "none" : n(e, "r") > 100 ? "case:220,220,217,11,9" /* 木框在「分鐘小提示」的外面 */ : n(e, "r") > 9 ? `pin:${n(e, "cx")},${n(e, "cy")},11,17` : "none";
        if (e.id === "hour-hand") return "hand:220,220,122,14,0,#c56a37,0";
        if (e.id === "minute-hand") return "hand:220,220,170,10,0,#287765,1";
      },
      // 小挑戰的小時鐘
      still(e) {
        if (e.tagName === "circle") return n(e, "r") > 60 ? `case:${n(e, "cx")},${n(e, "cy")},${n(e, "r") - 5}` : `pin:${n(e, "cx")},${n(e, "cy")},${n(e, "r")}`;
        if (e.tagName === "line") { const [x, y, u, v] = line(e), L = Math.hypot(u - x, v - y), h = n(e, "stroke-width") > 5; if (L > 20 && x === 100) return `hand:${x},${y},${L + 4},${h ? 7 : 5},${(Math.atan2(u - x, y - v) * 180) / Math.PI},${h ? "#c56a37" : "#287765"},${h ? 0 : 1}`; }
      },
    },
    capacity: {
      still: cups, bare: true, front: true,
      stage(on) {
        const lab = div("l3-two"), rack = div("l3-rack"), side = div("l3-side"), note = div("l3-note l3-steps"), top = div("l3-keys"),
          [one, two, three] = $$("main > section");
        one.before(lab);
        lab.append(rack, side);
        rack.append(put($("#containers")), put($("#records")));
        for (const s of [one, two, three]) note.append(put(s));
        top.append(put($("main > .toolbar")), put($("main > .check-row")));
        side.append(note, top, put($("main > aside")));
        lab.dataset.l3Lay = "page";
        on(rack, { box: true, only: "svg", front: true, edge: [30, 36, 40, 36], area: shelf });
      },
      rule: (e, s) => cups(e, s, true),
    },
    weight: {
      stage(on) {
        const sec = $("section.lab"), lab = div("l3-two"), left = div("l3-left"), side = div("l3-side");
        $("#objects").before(lab);
        lab.append(left, side);
        left.append(put($("#balance")));
        const note = div("l3-note");
        note.append(put($("#result")), put(sec.querySelector("details")));
        left.append(put($(".side-controls")));
        side.append(put($("#objects")), note);
        lab.dataset.l3Lay = "page";
        on($("#balance"), { scale: 1, front: true, side: 360, max: 760 });
      },
      toys: ".object .emoji, .choices .emoji, .slot .emoji",
      drop: 13,
      rule(e, s) {
        if (e.tagName === "path" && a(e, "stroke") === "#6d8664") return "scales:360,100,316";
        if (e.tagName === "circle") return "none";
        if (e.tagName === "line") return `yoke:${line(e)}`;
        if (e.id === "left-pan" || e.id === "right-pan") return null;
        if (e.tagName === "path") return a(e, "fill") === "none" ? `pan:${/^M(\d+) (\d+)/.exec(e.getAttribute("d")).slice(1)},238,84` : "none";
        if (/-icon$/.test(e.id)) { const t = toy(e); return t ? `stand:${t},${n(e, "x")},232,${84 * (SIZE[t] || 0.8)},24,${t === "carA" ? 24 : t === "carrot" ? 20 : -14}` : "none"; }
        if (/-name$/.test(e.id)) return { h: 0 };
      },
      still(e) {
        if (e.tagName === "path" && a(e, "stroke-width") === "9") return "scales:150,80,172";
        if (e.tagName === "path" && a(e, "stroke-width") === "7") return `yoke:${e.getAttribute("d").match(/-?[\d.]+/g).join(",")}`;
        if (e.tagName === "circle") return "none";
        if (e.tagName === "path" && a(e, "stroke-width") === "2") { const q = e.getAttribute("d").match(/-?[\d.]+/g).map(Number); return `pan:${q[0]},${q[1]},${q[3]},46`; }
        if (e.tagName === "path") return "none";
        if (e.tagName === "text") { const t = toy(e); if (t) return `stand:${t},${n(e, "x")},${n(e, "y") + 5},${44 * (SIZE[t] || 0.8)},26,-14`; }
      },
      bare: true, front: true,
    },
    multiplication: {
      light: ".bag", // 紙袋是淺色的：字用深的
      stage(on) {
        on($("#bags"), { box: true, plain: true, sheet: false });
        on($("#board"), { box: true, sheet: false, base: (w, h) => `tray:0,0,${w},${h},#f4e4c6,1,1,13,oak`, edge: [18, 18, 26, 18] });
      },
      still: (e, s, b) => (b && is(e, ".mini-bag") ? { h: 5, mat: "matte", stroke: "none", fill: "rgb(238,214,168)" } : null), // 小挑戰的餅乾袋
      rule(e, s, b) {
        if (!b) return e.tagName === "path" && !e.hasAttribute("fill") ? { h: 5, mat: "matte" } : { h: 0 }; // 袋子照原本的形狀和顏色，變成厚厚的紙袋
        if (is(e, ".endpoint > .cell-number")) return { h: 11, mat: "paint" }; // 每袋最後一塊的號碼：一塊小木牌
        if (is(e, ".cookie")) return `food:cookie,${b.x + b.w / 2},${b.y + b.h / 2},${Math.min(b.w, b.h) * 0.56},${Math.round(b.x * 7 + b.y * 3) % 360}`;
        if (is(e, ".board-cell")) return { h: 0, stroke: "#c2a877", sw: 0.8 }; // 盤子是米色的，原本給白紙用的淺格線看不到
      },
    },
    // ---------- 三年級 ----------
    "g3-millimeter": {
      board: "#g3-board", one: true, fine: 1.8, wood: ".grade3-detail p", roof: true, // roof：手機上也留一點上面的地方，放大鏡才不會被切掉
      rule(e) {
        if (e.tagName === "rect" && n(e, "width") === 266) return `ruler:${n(e, "x")},${n(e, "y")},266,49,#f3e6c9`; // 一公分放大
        if (e.tagName === "rect" && n(e, "width") > 300) return e.hasAttribute("data-ruler-scale") ? "none" : `ruler:${n(e, "x")},${n(e, "y")},${n(e, "width")},${n(e, "height")},#f3e6c9`;
        if (a(e, "fill") === "#80c9df" && e.hasAttribute("fill-opacity")) return `loupe:${n(e.nextElementSibling, "x1")},36,50,1.9,#f3e6c9`; // 真的放大鏡，跟著手指走：看得到前後 13 毫米，一定有一個數字在裡面
        if (e.hasAttribute("data-ruler-object")) {
          const t = ($("#g3-board") || e.ownerSVGElement).textContent + (e.ownerSVGElement.getAttribute("aria-label") || "");
          return /迴紋針/.test(t) ? "clip:0,4,100,21" : /橡皮擦/.test(t) ? "eraser:0,3,100,24" : /鉛筆/.test(t) ? "pencil:0,14,100,7.5,#e8b23c" : null;
        }
      },
    },
    "g3-angle": { board: "#g3-board", rule: angle },
    "g3-area": { box: "#g3-board", rule: tiles, still: grid },
    "g3-volume": { box: "#g3-board", front: true, rule: cups, still: cups, bare: true },
    "g3-fractions": { box: "#g3-board", rule: tiles, still: bars },
    // ---------- 四年級 ----------
    "g4-angle": {
      board: "#g4-board", under: "#g4-result",
      rule(e, s) {
        // 真的量角器，0° 那條線下面還有一段：線上的 0、180 和中心的十字才印得完整
        if (e.hasAttribute("data-tool")) return { m: "acryl:#7fbad6,4,.3", keep: "none", d: "M-110 0A110 110 0 0 1 110 0V8Q110 13 105 13H-105Q-110 13 -110 8Z" };
        if ((e.tagName === "line" || e.tagName === "text") && e.closest("g[pointer-events='none']")) return { up: true }; // 刻度印在量角器上
        if (e.tagName === "circle") return a(e, "fill") === "transparent" ? "none" : e.closest("[data-rotation]") ? knob(e, n(e, "r") + 1.5, "#5b9a80", 4) : knob(e, n(e, "r") + 1.5, DOT, 4);
        if (e.tagName === "line" && n(e, "stroke-width") === 3) return `strip:${line(e)},4,${a(e, "stroke") === "#99662c" ? "#c98b3c" : "#2f6b57"},4`;
        if (e.tagName === "path" && a(e, "fill") === "#f1d486") return { h: 2 };
        if (e.tagName === "path" && a(e, "stroke") === "transparent") return "none";
        return null;
      },
    },
    "g4-triangle": {
      board: "#g4-board",
      rule(e, s) {
        if (e.tagName === "polygon") return { h: 6, mat: "paint", fill: "#cfe3cd" };
        const deg = e.tagName === "text" && /°$|^[甲乙丙]/.test(e.textContent) && e.ownerSVGElement.querySelector("polygon");
        if (deg) {
          // 角度、邊的名字：寫在三角形外面，不要被頂點的木球和邊的木條擋住
          const q = a(deg, "points").match(/-?[\d.]+/g).map(Number), V = [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]]], c = [(q[0] + q[2] + q[4]) / 3, (q[1] + q[3] + q[5]) / 3], x = n(e, "x"), y = n(e, "y");
          if (!/°$/.test(e.textContent)) {
            const i = "甲乙丙".indexOf(e.textContent[0]), A = V[i], B = V[(i + 1) % 3], M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
            let N = [(B[1] - A[1]) / L, (A[0] - B[0]) / L];
            if (N[0] * (M[0] - c[0]) + N[1] * (M[1] - c[1]) < 0) N = [-N[0], -N[1]];
            const f = s.fs || 14, w = [...e.textContent].reduce((t, ch) => t + (/[\u4e00-\u9fff]/.test(ch) ? 1 : 0.56), 0) * f * 0.5, o = Math.abs(N[0]) * w + Math.abs(N[1]) * f * 0.62 + 8;
            return { at: [M[0] + N[0] * o, M[1] + N[1] * o + f * 0.36] };
          }
          const near = (v) => Math.min(Math.hypot(v[0] * 0.8 + c[0] * 0.2 - x, v[1] * 0.8 + c[1] * 0.2 - y), Math.hypot(v[0] * 0.74 + 46.8 - x, v[1] * 0.74 + 28.6 - y)),
            p = V.reduce((m, v) => (near(v) < near(m) ? v : m)), u = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1;
          return { at: [p[0] + ((p[0] - c[0]) / u) * 27, p[1] + ((p[1] - c[1]) / u) * 18 + 4], fs: 12 }; // 寫在頂點外面
        }
        if (e.tagName === "line" && n(e, "stroke-width") === 3) return `strip:${line(e)},5,${a(e, "stroke")},8`;
        if (e.hasAttribute("data-vertex")) return knob(e, 7.5, GOLD, 10);
      },
    },
    "g4-rounding": {
      board: "#g4-board",
      rule(e) {
        if (e.tagName === "line" && n(e, "stroke-width") === 2) return { m: `ruler:${n(e, "x1") - 19},44,${n(e, "x2") - n(e, "x1") + 38},46`, keep: "ink" };
        if (e.tagName === "circle") return knob(e, 7, RED);
      },
    },
    "g4-area": {
      board: "#g4-board",
      rule(e) {
        if (e.tagName === "rect") return { h: 6 };
        if (e.tagName === "line" && n(e, "stroke-width") >= 3) return `strip:${line(e)},3.6,${ORANGE},11`;
      },
      still: grid,
    },
    "g4-charts": {
      board: "#g4-board",
      rule(e) {
        if (e.tagName === "rect" && n(e, "width") > 8) return n(e, "height") < 1 ? "none" : { h: 9 };
        if (e.tagName === "circle") return a(e, "fill") === "transparent" ? "none" : knob(e, Math.max(5, n(e, "r")), n(e, "r") > 6 ? GOLD : "#5b9a80", 9);
      },
    },
    // ---------- 五年級 ----------
    factors: {
      box: "#number-board", zoom: 1.4,
      still: (e) => (e.tagName === "rect" ? `tray:${n(e, "x") + 2},${n(e, "y") + 2},${n(e, "width") - 4},${n(e, "height") - 4},${a(e, "fill") === "#f8dfab" ? "#f6dccb,1,1,2.6,cherry" : "#fbf1e2,1,1,2.6"}` : e.tagName === "circle" ? `counter:${n(e, "cx")},${n(e, "cy")},3.9,${GREEN}` : null),
      rule(e, s, b) {
        if (is(e, ".dot")) return `counter:${b.x + b.w / 2},${b.y + b.h / 2},${Math.min(b.w, b.h) / 2 + 2.4},${GREEN}`;
        if (is(e, ".group-frame")) return `tray:${b.x + 7},${b.y + 5},${b.w - 14},${b.h - 10},#fbf1e2,1,1,5`;
        if (is(e, ".remainder-box")) return `tray:${b.x + 7},${b.y + 5},${b.w - 14},${b.h - 10},#f6dccb,1,1,5,cherry`;
      },
    },
    "common-factors": {
      light: ".snack-plate, .snack-remainder", // 木頭盤子裡面鋪了淺色的底：字用深的
      through: "#distribution", emoji: true,
      rule(e, s, b) {
        if (is(e, ".snack-plate")) return { m: `tray:${b.x + 6},${b.y + 6},${b.w - 12},${b.h - 12},#fbf1e2,1,1,6`, keep: "all" };
        if (is(e, ".snack-remainder")) return { m: `tray:${b.x + 6},${b.y + 6},${b.w - 12},${b.h - 12},#f6dccb,1,1,6,cherry`, keep: "all" };
        if (e.tagName === "H3") return "skip";
      },
    },
    "common-multiples": {
      board: "#number-board", scroll: ".jump-scroll",
      rule(e, s) {
        const d = e.getAttribute("d") || "", q = /^M(\d+) (\d+)H(\d+)$/.exec(d);
        if (q) return { m: `ruler:${q[1] - 16},${q[2] - (quiz ? 8 : 13)},${q[3] - q[1] + 32},${quiz ? 34 : 50}`, keep: "ink", stroke: "#4a583c" };
        if (/^M\d+ \d+v\d+$/.test(d)) return { stroke: "#4a583c" }; // 尺是黃的：刻度和數字印深一點
        if (e.tagName === "text" && toy(e)) return { m: `figure:${toy(e)},${n(e, "x")},${n(e, "y") - 11},18`, key: toy(e) };
        if (e.tagName === "text" && !quiz) return { fill: "#26352a", fs: e.textContent.length > 2 ? 12.5 : 14 };
        if (e.tagName === "circle") return `counter:${n(e, "cx")},${n(e, "cy")},${n(e, "r") + 1},${a(e, "fill")}`;
        return null;
      },
    },
    circle: {
      svg: "#diagram", lay: ".workspace", side: 380, most: 90,
      rule(e) {
        if (e.tagName === "path" && a(e, "fill") !== "none" && e.closest(".piece")) return { h: 12 };
        if (e.tagName === "circle" && n(e, "r") < 5) return "none";
      },
    },
    triangle: {
      svg: "#angle-board", side: 380, notes: "#panel-angles aside.readout-card, #side-result",
      stage(on) {
        on($("#strips"), { box: true, sheet: false, edge: [10, 14, 20, 14] });
        on($("#side-board"), { scale: 1, free: true });
      },
      rule(e, s, b) {
        if (b) {
          // 五條邊條：一張一張的卡片，上面放真的木條
          if (is(e, ".strip, .strip-option")) return { h: 3, mat: "matte", stroke: "none", fill: e.getAttribute("aria-pressed") === "true" ? "rgb(196,224,204)" : e.disabled ? "rgb(228,218,198)" : "rgb(255,253,246)" };
          if (is(e, ".strip-wood")) return { h: 11, mat: "wood", stroke: "none", fill: "rgb(220,170,102)" };
          return null;
        }
        const d = e.tagName === "path" && n(e, "stroke-width") === 7 && a(e, "d").match(/-?[\d.]+/g);
        if (d && d.length === 4) return `strip:${d},9,${a(e, "stroke")},10`;
        if (e.tagName === "path" && a(e, "fill") === "#e5efdd") return { h: 8, mat: "paint", fill: "#cfe3cd" };
        if (is(e, "circle.handle")) return knob(e, 13, a(e, "fill"), 6);
        if (e.tagName === "circle" && a(e, "fill") === "transparent") return "none";
        if (e.tagName === "line" && n(e, "stroke-width") >= 6) return `strip:${line(e)},${n(e, "stroke-width")},${a(e, "stroke")},8`;
      },
    },
    polygon: {
      svg: "#polygon-board",
      rule(e) {
        if (is(e, "polygon.outline")) return { h: 8, mat: "paint", fill: "#cfe4d5", stroke: "none" };
        if (e.tagName === "polygon") return { h: 9 };
        if (is(e, "circle.marker")) return `counter:0,0,16,${{ start: "#1f4a42", cut: "#f0bf45" }[e.parentNode.dataset.state] || "#f3e2c4"},,9`;
        if (e.tagName === "circle") return "none";
        if (is(e, "line, .cut")) return `strip:${line(e)},5,#d2522e,13`;
      },
    },
    fractions: { svg: "#lab-drawing", rule: bars },
    symmetry: {
      svg: "#lab-drawing",
      rule(e) {
        if (/^(polygon|path)$/.test(e.tagName) && a(e, "fill") && a(e, "fill") !== "none") return { h: a(e, "fill-opacity") ? 3.4 : 2.2, mat: "matte" };
        // 藍色的鏡子：一片立在紙上的玻璃，上面有一個可以拉的把手
        const q = e.closest(".mirror-handle") && /^M(-?[\d.]+) 0V350$/.exec(e.getAttribute("d") || "");
        if (q) return `strip:${q[1]},4,${q[1]},346,5,#5aa0d6,30`;
        if (e.closest(".mirror-handle") && e.tagName === "rect") return a(e, "fill") === "transparent" ? "none" : `counter:${n(e, "x") + 15},25.5,16,#dff0f8,,31`;
        if (e.tagName === "circle") return quiz ? `counter:${n(e, "cx")},${n(e, "cy")},${n(e, "r") + 1.6},${a(e, "fill")}` : knob(e, n(e, "r") + 2, a(e, "fill"));
      },
    },
    "arithmetic-lab": {
      svg: "#lab-drawing",
      rule(e) {
        if (e.tagName === "rect" && e.getAttribute("rx") === "8" && n(e, "height") > 200) return `tray:${n(e, "x") + 3},${n(e, "y") + 3},${n(e, "width") - 6},${n(e, "height") - 6},#fbf1e2,1,1,6`; // 平均：三個木槽
        if (e.tagName === "rect") return a(e, "fill") === "none" ? { h: 0 } : { h: pale(e) ? 0 : 9 };
        if (e.tagName === "line" && a(e, "stroke-width") === "2" && !e.getAttribute("stroke-dasharray")) return `strip:${line(e)},4,#d2522e,14`;
      },
    },
    area: {
      svg: "#lab-drawing",
      rule(e) {
        if (/^(polygon|path)$/.test(e.tagName) && a(e, "fill") && a(e, "fill") !== "none") return { h: 5, mat: "paint" };
        if (e.tagName === "circle") return n(e, "r") > 14 ? "none" : knob(e, n(e, "r") + 2, GOLD, 4);
        // 小挑戰：橘色的是指定的底，另外幾條是候選的高
        const c = e.tagName === "line" && a(e, "stroke");
        if (c === "#a46d2a") return `strip:${line(e)},5,${ORANGE},8`;
        if (c === "#2a677c" || c === "#8a522d") return `strip:${line(e)},3,${c === "#2a677c" ? BLUE : c},8`;
      },
    },
    // ---------- 六年級 ----------
    "g6-gcd": { box: "#g4-board", rule: blocks, still: angle },
    "g6-fraction": { board: "#g4-board", rule: bars },
    "g6-ratio": { board: "#g4-board", rule: (e) => (e.tagName === "rect" ? { h: 9, ...(pale(e) ? { mat: "maple", fill: "#fff" } : {}) } : e.tagName === "circle" ? knob(e, 6, RED) : null) },
    "g6-perimeter": {
      board: "#g4-board",
      rule(e) {
        const d = e.getAttribute("d") || "", w0 = e.tagName === "text" && e.textContent;
        if (/^(弧線|半徑 [AB])$/.test(w0)) {
          // 三段的名字寫在外面，小小的扇形才不會擠在一起
          const box = e.closest("g[transform]"), r = n(box.querySelector("circle"), "r"), B = [...box.querySelectorAll("path")].map((p) => /^M0 0L(-?[\d.e-]+) (-?[\d.e-]+)$/.exec(p.getAttribute("d") || "")).find(Boolean), t = B ? (Math.atan2(+B[2], +B[1]) + 2 * Math.PI) % (2 * Math.PI) : 0, q = w0 === "弧線" ? t / 2 : w0 === "半徑 A" ? 0 : t;
          if (w0 === "弧線") return { at: [Math.cos(q) * (r + 24), Math.sin(q) * (r + 17) + 4], h: 0 };
          const s = w0 === "半徑 A" ? -1 : 1, k = Math.max(20, r * 0.6);
          return { at: [Math.cos(q) * k - s * Math.sin(q) * 27, Math.sin(q) * k + s * Math.cos(q) * 13 + 4], h: 0 };
        }
        if (e.tagName === "circle" && !e.closest("g")) return { h: 10, mat: "maple", fill: "#fff" };
        if (e.tagName === "circle") return n(e, "r") > 12 ? { h: 0 } : `counter:${n(e, "cx")},${n(e, "cy")},5,#c8442f,,10`;
        const q = /^M([\d.]+) 143H([\d.]+)$/.exec(d);
        if (q) return a(e, "stroke") === "#a66920" ? (Math.abs(q[2] - q[1]) < 2 ? "none" : `strip:${q[1]},147,${q[2]},147,6,${RED},3`) : `strip:${q[1]},148.5,${q[2]},148.5,10,${TAN},2.4`;
        const w = n(e, "stroke-width");
        if (e.tagName === "path" && a(e, "fill") === "#f8ebc5") return { h: 2.6, mat: "paint", fill: "#f3d995" };
        if (e.tagName === "path" && a(e, "stroke") === "transparent") return "none";
        const h = /^M([\d.]+) 32H([\d.]+)$/.exec(d);
        if (h) return `strip:${h[1]},32,${h[2]},32,6,${a(e, "stroke")},6`;
        if (e.tagName === "path" && w === 6) return { h: 0 };
      },
    },
    "g6-circle-area": {
      board: "#g4-board",
      rule(e) {
        if (e.tagName === "circle") return a(e, "fill") === "#e3efe0" ? { h: 6, mat: "maple", fill: "#fff" } : { h: 9 };
        if (e.tagName === "path" && a(e, "fill") && a(e, "fill") !== "none") return { h: 9 };
      },
    },
    "g6-speed": {
      board: "#g4-board",
      rule(e) {
        const q = /^M([\d.]+) ([\d.]+)H([\d.]+)$/.exec(e.getAttribute("d") || "");
        if (q) return `road:${q[1]},${q[3]},${+q[2] - 1},15`;
        if (e.tagName === "rect" && n(e, "width") === 24) return { m: `figure:${a(e, "fill") === "#286b91" ? "carB" : "carA"},${n(e, "x") + 12},${n(e, "y") + 9},19`, keep: "", key: a(e, "fill") };
        if (e.tagName === "rect") return { h: 8 };
      },
    },
    "g6-scale": {
      board: "#g4-board",
      rule(e) {
        if (e.tagName === "path" && a(e, "fill") === "#e3efe0") return { h: 7, mat: "paint", fill: "#cfe0ee" };
        if (e.tagName === "circle") return `pin:${n(e, "cx")},${n(e, "cy")},6,13,${a(e, "fill") === "#286b91" ? BLUE : RED}`;
        if (e.tagName === "text" && /^(學校|圖書館)$/.test(e.textContent)) return { m: `figure:${e.textContent === "學校" ? "school" : "library"},${n(e, "x")},${n(e, "y") - 31},15`, keep: "ink", key: e.textContent };
        if (e.tagName === "rect") return { h: 0 };
      },
    },
  };
  function angle(e) {
    if (e.tagName === "circle") return a(e, "fill") === "transparent" ? "none" : n(e, "r") > 6 ? knob(e, 8.5, GOLD, 4) : `pin:${n(e, "cx")},${n(e, "cy")},4.6,9`;
    if (e.tagName === "line" && n(e, "stroke-width") >= 3) return `strip:${line(e)},5,#3f8f78,5`;
    if (e.tagName === "path" && a(e, "fill") === "#f1d486") return { h: 2.4 };
  }
  // 玻璃杯：第一個方塊是杯子，後面藍色的是水。rack：上面一排有水龍頭，水直直流到下面那一排
  function cups(e, s, rack) {
    if (e.tagName === "rect" && a(e, "fill") === "#eef5ef") {
      const w = e.nextElementSibling, box = [n(e, "x"), n(e, "y"), n(e, "width"), n(e, "height")];
      let on = w && a(w, "fill") === "#80c9df" && n(w, "height") > 1 ? n(w, "y") : -1, more = "";
      const card = rack === true && e.closest(".vessel-card");
      if (card) {
        const up = Boolean(card.closest("#containers"));
        if (up && is(card, ".pouring, .empty")) on = -1;
        more = up ? ",#1f88c8,,1" : ",#1f88c8,-60";
      } else if (rack !== true && box[3] > 100) more = ",#1f88c8," + (box[1] - 30);
      return `beaker:${box},${on}${more}`;
    }
    if (e.tagName === "rect" && (a(e, "fill") === "#80c9df" || a(e, "fill") === "none")) return "none";
    if (e.classList.contains("grade3-stream")) return "none";
    // 小挑戰的兩個杯子：水是一塊藍色，杯子是一條線。有刻度的：刻度和數字移到杯子左邊，才不會泡在水裡看不清楚
    const d = e.tagName === "path" ? e.getAttribute("d") || "" : "",
      q = e.tagName === "path" && a(e, "fill") === "none" && /^M([\d.]+) 30 V160 H([\d.]+)/.exec(d),
      ruled = e.ownerSVGElement && e.ownerSVGElement.querySelector('path[d$="h10"]');
    if (q) {
      const up = ruled ? 0 : 5; // 沒有刻度的，兩杯一起往上一點：底下的 A、B 才不會被杯底碰到
      return `beaker:${q[1]},${30 - up},${q[2] - q[1]},130,${n(e.previousElementSibling, "y") - up},#1f88c8,,2`;
    }
    const tick = /^M([\d.]+) ([\d.]+) h10$/.exec(d);
    if (tick) return { d: `M${tick[1] - 13} ${tick[2]} h11`, h: 0 };
    if (ruled && e.tagName === "text" && a(e, "font-size") === "10") return { at: [n(e, "x") - 38, n(e, "y")], h: 0 };
    if (e.tagName === "rect" && a(e, "fill") === "#82c9dc") return "none";
    if (e.tagName === "path" && /V.*H?.*V/.test(e.getAttribute("d") || "") && a(e, "fill") === "none") return "none";
  }
  // 兩排杯子合起來的範圍：左右到木框
  function shelf(host, H) {
    const q = [...host.querySelectorAll("svg")].map((s) => s.getBoundingClientRect());
    return [0, Math.min(...q.map((r) => r.top)) - H.top - 32, H.width, Math.max(...q.map((r) => r.bottom)) - H.top + 56];
  }
  // 一格一格的長條：白的是原木，外框是木盤
  function bars(e) {
    if (e.tagName !== "rect") return null;
    if (a(e, "fill") === "none") return n(e, "stroke-width") === 2 ? `tray:${n(e, "x")},${n(e, "y")},${n(e, "width")},${n(e, "height")},#fbf4e4` : { h: 0 };
    return { h: 9, mat: "maple" };
  }
  // 小挑戰的方格圖
  function grid(e) {
    if (e.tagName === "rect") return pale(e) || a(e, "fill") === "none" ? { h: 0 } : { h: 6 };
    if (e.tagName === "line" && n(e, "stroke-width") >= 3) return `strip:${line(e)},3.6,${ORANGE},11`;
  }
  // 用按鈕排成的格子
  function tiles(e, s, b) {
    if (e.tagName === "rect") return name === "g3-fractions" ? { h: 9, mat: "maple", ...(pale(e) ? { fill: "#fff" } : {}) } : grid(e);
    if (!b) return null;
    if (is(e, ".grade3-tiles, .grade3-grid, .grade3-strip-bar")) return { m: `tray:${b.x + 1},${b.y + 1},${b.w - 2},${b.h - 2},#fbf4e4`, keep: "all" };
    if (is(e, "[data-tile]")) return e.getAttribute("aria-pressed") === "true" ? { h: 9, mat: "paint", fill: "rgb(127,184,148)", stroke: "none" } : { h: name === "g3-area" ? 0 : 7, mat: name === "g3-area" ? "" : "maple", fill: "rgb(255,253,246)" };
    if (is(e, ".grade3-fraction, .grade3-fraction *")) return { h: 0 };
  }
  // 六年級的紅、藍方塊；分好的一組放一個木盤
  function blocks(e, s, b) {
    if (!b) return e.tagName === "circle" ? `counter:${n(e, "cx")},${n(e, "cy")},${n(e, "r") + 2},${a(e, "fill")}` : null;
    if (is(e, ".g6-block-empty")) return { h: 0 };
    if (is(e, ".g6-block")) return { h: b.w * 0.62, mat: "paint" };
    if (is(e, ".g6-block-group")) return { m: `tray:${b.x + 5},${b.y + 5},${b.w - 10},${b.h - 10},${is(e, ".g6-block-group-short") ? "#f6dccb,1,1,5,cherry" : "#fbf1e2,1,1,5"}`, keep: "all" };
    if (is(e, ".g6-factor-warning")) return { h: 0 };
  }

  // ---------- 換位置：記得原來在哪裡，切回平面時放回去 ----------
  const moved = [], made = [];
  const div = (c) => { const d = doc.createElement("div"); d.className = c; made.push(d); return d; };
  function put(el) {
    const mark = doc.createComment("l3");
    el.before(mark);
    moved.push([el, mark]);
    return el;
  }

  // ---------- 卡片上的玩具：畫一次，之後重複用 ----------
  const photos = new Map();
  function photo(e, picture) {
    const t = toy({ textContent: e.dataset.l3t || e.textContent });
    if (!t || e.querySelector(".l3-pic")) return;
    e.dataset.l3t = e.dataset.l3t || e.textContent;
    e.textContent = "";
    e.classList.add("l3-toy");
    const w = Math.round(e.getBoundingClientRect().width) || 80,
      key = t + w,
      old = photos.get(key),
      svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg"),
      q = doc.createElementNS("http://www.w3.org/2000/svg", "g");
    // 框框比較寬的時候，兩邊多看一點桌面：影子才不會被切掉
    const r = e.getBoundingClientRect(),
      vw = Math.max(100, Math.min(190, Math.round((r.width / (r.height || r.width || 1)) * 100) || 100));
    svg.setAttribute("viewBox", `${50 - vw / 2} 0 ${vw} 100`);
    q.dataset.m = lay(t, 48, 50, FOOD.has(t) ? 34 : 37, 0, 1);
    svg.append(q);
    e.append(svg);
    if (old) {
      const c = doc.createElement("canvas"), k = doc.createElement("span");
      k.className = "l3-pic is-on";
      c.width = old.width;
      c.height = old.height;
      c.getContext("2d").drawImage(old, 0, 0);
      svg.replaceWith(k);
      k.append(svg, c);
      return;
    }
    picture(svg, { rules: () => null, paper: "#ffffff", white: true, done: (c) => photos.set(key, c) });
  }

  // 一串圖案裡的每一個，換成真的餅乾、糖果
  const emoji = (ch) => TOY[ch] && ((x, y, w, i) => lay(TOY[ch], x, y, w * (ch === "🍬" ? 0.43 : 0.5), ch === "🍬" ? 24 + ((i * 7) % 5) * 9 : (i * 77) % 360));
  const cfg = P[name] || {},
    pick = (f) => (e, s, b) => { const q = f && f(e, s, b); return q === undefined || q === null ? common(e, s) : q; };
  Bench.page = {
    name, cfg,
    scan({ Stage, picture }) {
      root.dataset.l3p = name;
      const used = (e) => e.closest(".l3-stage, .l3-pic"),
        rules = pick(cfg.rule);
      if (quiz) {
        const still = pick(cfg.still || cfg.rule),
          o = { rules: still, bare: cfg.bare, front: cfg.front };
        // 要動手的題目（拖、拉桿、按鈕、點格子）：一塊會動的小板子
        $$("form .lab-quiz-visual, .question-visual[id^='clock-']").forEach((v) => {
          if (used(v) || !v.getClientRects().length) return;
          if (v.querySelector(".grade3-tiles")) new Stage(v, { ...o, box: true, plain: true, paper: PAPER });
          else if (v.querySelector("svg") && !v.closest("label")) new Stage(v, { ...o, svg: "svg", plain: true, paper: PAPER, max: /^clock-/.test(v.id) ? 250 : 0 });
        });
        $$(".strip-picker").forEach((v) => !used(v) && new Stage(v, { ...o, box: true, plain: true, paper: PAPER }));
        // 其他的圖：畫一次
        $$(".question svg[viewBox]").forEach((s) => !used(s) && s.getBoundingClientRect().width > 60 && picture(s, { ...o, drop: cfg.drop, paper: "#ffffff", white: true }));
        $$(".cookie-bags").forEach((s) => !used(s) && picture(s, { ...o, box: true, emoji, paper: "#ffffff", white: true }));
        return;
      }
      const on = (host, o) => {
        if (!host || used(host) || !host.getClientRects().length) return;
        const w = host.closest(cfg.lay || ".triangle-layout, .workspace");
        if (w) w.dataset.l3Lay = "page";
        new Stage(host, { rules, front: cfg.front, side: cfg.side, max: cfg.max, most: cfg.most, under: cfg.under, ...o });
      };
      $$(cfg.notes || "#g3-result, #g4-result, aside.readout-card").forEach((e) => e.classList.add("l3-note"));
      if (cfg.stage && !made.length) cfg.stage(on);
      if (cfg.svg) on($(cfg.svg), { scale: 1 });
      if (cfg.also) $$(cfg.also).forEach((s) => on(s, { plain: false }));
      if (cfg.board) on($(cfg.board), { svg: "svg", scale: 0, scroll: cfg.scroll, many: !cfg.scroll && !cfg.one, fine: cfg.fine, roof: cfg.roof });
      if (cfg.box) on($(cfg.box), { box: true, zoom: cfg.zoom });
      if (cfg.through) on($(cfg.through), { box: true, only: "html", sheet: false, edge: [16, 16, 24, 16], emoji });
      if (cfg.toys) $$(cfg.toys).forEach((e) => photo(e, picture));
    },
    undo() {
      for (const e of $$(".l3-toy")) (e.textContent = e.dataset.l3t), delete e.dataset.l3t, e.classList.remove("l3-toy");
      for (const [el, mark] of moved.splice(0).reverse()) mark.replaceWith(el);
      for (const d of made.splice(0)) d.remove();
      $$(".l3-note").forEach((e) => e.classList.remove("l3-note"));
      delete root.dataset.l3p;
    },
  };
  if (doc.readyState === "complete") Bench.ready.then(() => Bench.go());
  else g.addEventListener("load", () => Bench.ready.then(() => Bench.go()));
})(window);
