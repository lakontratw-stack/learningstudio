(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 單字地圖最上面的海（2026-12-23）：一個領域一座島，學過的字在島上亮起來；
  // 說說的船停在今天的字最多的那座島旁邊。點一座島，往下捲到那一塊大陸
  const INK = "#10302c";
  const SHAPES = [
    "M14 34C10 18 26 7 46 8c16 1 22-4 34 0 13 4 18 16 14 27-3 10 2 17-8 22-12 6-24 1-38 2-15 1-28-2-32-11-3-6-1-9-2-14Z",
    "M10 30c0-14 13-22 30-22 12 0 18 4 30 2 15-2 24 8 22 20-1 9 4 15-2 21-8 8-20 5-34 7-16 2-30 3-38-5-6-6-8-12-8-23Z",
    "M16 22c6-11 20-15 34-12 10 2 16-3 28 1 12 5 16 17 12 28-3 9-1 16-11 19-13 4-24-1-38 0-14 1-25-3-28-12-3-8-3-15 3-24Z",
    "M12 28c2-13 16-21 32-20 11 1 19-5 32-1 13 4 17 15 14 26-2 8 3 16-6 20-11 5-23 1-37 2-16 1-28 0-33-9-4-7-3-11-2-18Z",
  ];
  // 島上的地標和顏色：內建的四個領域固定，自己加的看名字挑，看不出來就放一棵椰子樹
  const BUILT = { ai: ["robot", "#cfb9dc"], business: ["bar-chart", "#fbe08a"], procurement: ["package", "#bfe0b0"], indirect: ["delivery-truck", "#f4b196"] };
  const GUESS = [
    [/點心|甜|蛋糕|snack|dessert/i, "shortcake"],
    [/水果|食|吃|料理|food|fruit|cook/i, "red-apple"],
    [/動物|寵物|animal|pet/i, "lion"],
    [/運動|球|sport/i, "soccer-ball"],
    [/音樂|樂器|music/i, "guitar"],
    [/旅|交通|travel|transport/i, "airplane"],
    [/學校|教室|school/i, "school"],
    [/天氣|weather/i, "sun"],
    [/太空|星|space/i, "rocket"],
    [/海|魚|sea|ocean/i, "whale"],
    [/植物|花|plant|flower/i, "sunflower"],
    [/衣|clothes/i, "t-shirt"],
    [/顏色|美術|color|colour|art/i, "artist-palette"],
    [/家|房|home|house/i, "house"],
    [/身體|健康|body|health/i, "raised-hand"],
  ];
  const LANDS = ["#f2b8c6", "#dcecc4", "#f6cdbd", "#fbe6a2", "#e0d2ee", "#a9d3b4"];
  function look(ct, k) {
    const d = ct.dom || {};
    const b = BUILT[d.builtin || d.id];
    if (b) return { pic: b[0], land: b[1] };
    const name = `${ct.zh || ""} ${ct.name || ""}`;
    const hit = GUESS.find(([re]) => re.test(name));
    return { pic: hit ? hit[1] : "palm-tree", land: LANDS[k % LANDS.length] };
  }
  const colour = (ct, k) => look(ct, k).land;

  // 點排成蜂巢狀，放進島的橢圓裡；字多的時候點小一點、密一點
  function seats(n) {
    const pts = [];
    let r = 2.3;
    for (let gap = 9; gap > 2.5 && pts.length < n; gap *= 0.97) {
      pts.length = 0;
      for (let y = 16, row = 0; y <= 56; y += gap * 0.87, row++)
        for (let x = 16 + (row % 2 ? gap / 2 : 0); x <= 88; x += gap) if (((x - 52) / 37) ** 2 + ((y - 35) / 20) ** 2 < 1) pts.push([x, y]);
      r = Math.min(2.7, Math.max(1.1, gap * 0.35));
    }
    // 用到的那幾排放在島的正中間
    const used = pts.slice(0, n);
    if (used.length) {
      const ys = used.map((p) => p[1]),
        off = 35.5 - (Math.min(...ys) + Math.max(...ys)) / 2;
      for (const p of used) p[1] += off;
    }
    return { pts, r };
  }
  function island(ct, k) {
    const words = ct.areas.flatMap((a) => a.words);
    const { pts, r } = seats(words.length);
    const d = SHAPES[k % SHAPES.length];
    const { pic, land } = look(ct, k);
    const dots = words
      .map((w, i) => {
        const at = pts[i];
        if (!at) return "";
        const cls = w.today ? "is-today" : w.learned ? "is-learned" : "is-locked";
        return `<circle class="${cls}" cx="${at[0].toFixed(1)}" cy="${at[1].toFixed(1)}" r="${(w.today ? r * 1.25 : r).toFixed(2)}"/>`;
      })
      .join("");
    const mark = L.KidPics && L.KidPics.has(pic) ? L.KidPics.svg(pic, { ink: 1.7 }).replace("<svg ", '<svg x="36" y="-21" width="32" height="32" ') : "";
    return `<svg class="ws-land" viewBox="2 -24 100 98" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="#fffdf5" stroke-opacity=".55" stroke-width="15" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="9.4" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#f6e3b4" stroke-width="7" stroke-linejoin="round"/><path d="${d}" fill="${land}" stroke="${INK}" stroke-width=".9" stroke-opacity=".35"/>${mark}${dots}</svg>`;
  }
  const BOAT = `<svg class="ws-hull" viewBox="0 0 120 112" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M10 72H110Q104 100 80 102H40Q16 100 10 72Z" fill="#e4483b"/><path d="M13.5 82H106.5" stroke="#fffdf5" stroke-width="5"/></g></svg>`;
  const FLAG = `<svg class="ws-flag" viewBox="0 0 120 112" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M98 74V12"/><path d="M98 14L118 22 98 32Z" fill="#f7c93c"/></g></svg>`;

  // conts：L.WordMap.atlas 的結果。o：{ E, mascot, learned, total }
  function html(conts, o) {
    const { E } = o;
    const n = conts.length;
    const wide = n <= 4 ? n : n <= 6 ? 3 : 4,
      mid = n <= 3 ? n : n === 4 ? 2 : 3;
    let boat = -1;
    conts.forEach((ct, k) => {
      if (ct.today && (boat < 0 || ct.today > conts[boat].today)) boat = k;
    });
    const li = conts
      .map((ct, k) => {
        const en = ct.zh !== ct.name ? `<small lang="en">${E(ct.name)}</small>` : "";
        return `<li style="--land:${colour(ct, k)};--r:${[-2, 1.6, -1, 2.2, -1.8, 1][k % 6]}deg"><button type="button" class="ws-isle" data-wm-go="${E(ct.id)}">${island(ct, k)}<span class="ws-name"><b>${E(ct.zh)}</b>${en}<span class="ws-count"><span><i>${ct.learned}</i> / ${ct.total}</span>${ct.today ? `<span class="ws-today">今天 ${ct.today}</span>` : ""}</span></span></button>${k === boat ? `<span class="ws-boat" aria-hidden="true">${FLAG}${o.mascot}${BOAT}</span>` : ""}</li>`;
      })
      .join("");
    return `<section class="ws" style="--wide:${wide};--mid:${mid}" aria-label="每個領域一座島"><svg class="ws-route" aria-hidden="true" focusable="false"><path/></svg><ul class="ws-isles">${li}</ul><div class="ws-plate"><p class="ws-sum"><b>${o.learned}</b> / ${o.total} 個字亮起來了</p><p class="ws-key"><span class="is-today">今天的字</span><span class="is-learned">學過的字</span><span class="is-locked">還沒學到</span></p></div></section>`;
  }

  // 航線：照畫面上島的位置，一排往右、下一排往左，像真的航海圖
  function live(root) {
    const sea = root.querySelector(".ws");
    if (!sea) return;
    const svg = sea.querySelector(".ws-route"),
      path = svg.querySelector("path");
    const draw = () => {
      if (!sea.isConnected) {
        if (watch) watch.disconnect();
        return;
      }
      const box = sea.getBoundingClientRect();
      const pts = Array.from(sea.querySelectorAll(".ws-land"), (e) => {
        const b = e.getBoundingClientRect();
        return { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height * 0.58, top: e.closest("li").offsetTop, h: b.height };
      });
      const rows = [];
      for (const p of pts) {
        const row = rows.find((r) => Math.abs(r[0].top - p.top) < p.h * 0.5);
        if (row) row.push(p);
        else rows.push([p]);
      }
      const line = rows.flatMap((r, i) => (i % 2 ? r.slice().reverse() : r));
      let d = "";
      if (line.length) {
        // 從海的左邊開進來
        const from = { x: -20, y: line[0].y + 60 };
        d = `M${from.x} ${from.y}`;
        [from, ...line].slice(0, -1).forEach((a, i) => {
          const b = line[i],
            dx = b.x - a.x,
            dy = b.y - a.y,
            len = Math.hypot(dx, dy) || 1,
            bend = (i % 2 ? -1 : 1) * Math.min(56, len * 0.2),
            nx = (-dy / len) * bend,
            ny = (dx / len) * bend;
          d += `C${(a.x + dx * 0.33 + nx).toFixed(1)} ${(a.y + dy * 0.33 + ny).toFixed(1)} ${(a.x + dx * 0.67 + nx).toFixed(1)} ${(a.y + dy * 0.67 + ny).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        });
      }
      svg.setAttribute("viewBox", `0 0 ${Math.round(box.width)} ${Math.round(box.height)}`);
      path.setAttribute("d", d);
    };
    const watch = g.ResizeObserver ? new ResizeObserver(draw) : null;
    if (watch) watch.observe(sea);
    draw();
  }
  L.WordSea = { html, live, colour, look, seats };
})(typeof window !== "undefined" ? window : globalThis);
