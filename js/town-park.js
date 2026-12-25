(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 小鎮廣場的右半邊（2026-12-23）：大圖版裡聽得懂的英文字，都搬來這裡住。
  // 每一組字有一個家：大樓（一層一組）、氣球、動物園、農場、水果攤、水池、沙坑、跑道、馬路、天空。
  // 還沒有人住的地方是鉛筆線。
  const { C, PAPER, r, p, c, e, post, awning, range, pic } = L.TownArt;
  const WIDTH = 4460; // 廣場連右半邊一共多寬
  const FLOORS = ["home", "school", "clothes", "body", "numbers", "colours"]; // 由下往上
  const FLOOR_ZH = { home: "家裡", school: "書包", clothes: "衣服", body: "身體", numbers: "數字", colours: "顏色" };
  const TOWER = { x: 2196, y: 652, w: 584, h: 66 };
  const BALLOON = { x: 2664, y: 646, at: [[-92, -262], [0, -304], [92, -262], [-136, -176], [-46, -204], [46, -204], [136, -176], [0, -122]] };

  // 一般的組：第 i 個住在哪裡 [x, 腳底 y, 大小]
  const HOMES = {
    ...Object.fromEntries(FLOORS.map((k, f) => [k, (i) => [TOWER.x - 255 + i * 56.6, TOWER.y - 15 - f * TOWER.h, 47]])),
    feelings: (i) => [BALLOON.x + BALLOON.at[i % 8][0], BALLOON.y + BALLOON.at[i % 8][1] + 32, 66],
    zoo: (i) => (i < 5 ? [2872 + i * 104, 584, 92] : [2826 + (i - 5) * 104, 656, 92]),
    animals: (i) => [2790 + i * 60, i % 2 ? 744 : 720, 66],
    bugs: (i) => [2792 + i * 58, i % 2 ? 826 : 806, 40],
    fruit: (i) => [3370 + i * 47, 526, 43],
    veg: (i) => [3394 + i * 53, 581, 43],
    food: (i) => [3370 + i * 47, 636, 43],
    sea: (i) => [3436 + (i % 4) * 92 + (i > 3 ? 30 : 0), i < 4 ? 770 : 806, 64],
    actions: (i) => [3962 + (i % 5) * 90, i < 5 ? 684 : 758, 82],
    toys: (i) => [1938 + (i % 4) * 60, i < 4 ? 776 : 810, 54],
    people: (i) => [2212 + i * 66, 808, 70],
    jobs: (i) => [2244 + i * 66, 752, 66],
  };
  // 自己有特別地方的：會飛的在天上、船在水裡、火車在鐵軌上、樹和山在地上
  const SPOT = {
    "vehicles/plane": [2640, 178, 104],
    "vehicles/helicopter": [2960, 226, 96],
    "vehicles/rocket": [3252, 206, 96],
    "vehicles/train": [4110, 504, 96],
    "vehicles/boat": [3714, 748, 84],
    "vehicles/car": [1960, 896, 90],
    "vehicles/bus": [2130, 896, 90],
    "vehicles/bike": [2300, 896, 84],
    "vehicles/truck": [2470, 896, 90],
    "vehicles/fire truck": [2640, 896, 90],
    "sky/star": [3060, 128, 62],
    "sky/cloud": [3478, 168, 112],
    "sky/rain": [3700, 214, 112],
    "sky/rainbow": [3980, 262, 124],
    "sky/mountain": [3930, 512, 150],
    "sky/tree": [4372, 630, 150],
    "sky/flower": [3872, 832, 72],
    "sky/snowman": [4350, 832, 108],
  };
  // 太陽和月亮就是天上那一個，不另外畫（點天上的太陽，說說會念）
  const SKY = new Set(["sky/sun", "sky/moon"]);

  function at(w, i) {
    if (SKY.has(w.id)) return null;
    return SPOT[w.id] || (HOMES[w.set] ? HOMES[w.set](i) : null);
  }
  // 每一個字住哪裡（照整組的順序排，所以每個字的家不會換）
  const seats = new Map();
  {
    const n = {};
    for (const w of L.Tots ? L.Tots.words() : []) {
      const i = SPOT[w.id] || SKY.has(w.id) ? -1 : (n[w.set] = (n[w.set] || 0) + 1) - 1;
      const q = at(w, i);
      if (q) seats.set(w.id, q);
    }
  }

  // ---------- 房子和場地 ----------
  const put = (key, on, x, y, inner) => `<g class="tn-item${on ? "" : " is-empty"}" data-home="${key}" transform="translate(${x} ${y})">${inner}</g>`;
  function towerHTML(has) {
    const { w, h } = TOWER,
      top = -8 - FLOORS.length * h;
    let s = p(`M${-w / 2 - 22} ${top}L0 ${top - 78}L${w / 2 + 22} ${top}Z`, C.red) + c(0, top - 30, 17, PAPER);
    s += r(-w / 2, top, w, -top, C.oak, 4);
    const tint = [C.peach, C.pale, C.mint, C.lilac, "#fbe6a2", "#fdfaf0"];
    FLOORS.forEach((k, f) => {
      const y = -8 - (f + 1) * h;
      s += `<g${has(k) ? "" : ' class="is-blank"'} data-home="${k}">${r(-w / 2 + 12, y + 7, w - 24, h - 10, has(k) ? tint[f] : PAPER, 3)}</g>`;
    });
    return s;
  }
  function balloonHTML() {
    let s = BALLOON.at.map(([x, y]) => p(`M0 -20Q${x * 0.35} ${y * 0.45} ${x} ${y + 34}`, "", 'stroke-width="3"')).join("");
    s += BALLOON.at.map(([x, y]) => c(x, y, 36, PAPER)).join("");
    return s + r(-32, -40, 64, 40, C.wood, 6) + p("M-32 -24H32");
  }
  const fence = () => range(11).map((i) => p(`M${i * 52} 0V-44l12 -13l12 13V0Z`, PAPER)).join("") + p("M-10 -30H558M-10 -12H558", "", 'stroke-width="7"');
  const stall = () => post(-236, 226, 14) + post(236, 226, 14) + r(-236, -178, 472, 178, "#f0d9a8", 4) + p("M-236 -122H236M-236 -67H236M-236 -12H236", "", 'stroke-width="7"') + awning(-252, -248, 504, C.leaf, PAPER);
  const pond = () => e(0, -14, 232, 60, C.water) + p("M-168 -40q12 -8 24 0t24 0M88 26q12 -8 24 0t24 0", "", `stroke="${PAPER}"`);
  const sand = () => p("M-150 20L-120 -62H150L128 20Z", C.peach) + p("M-138 -8H136M-128 -36H144M-64 -62L-80 20M4 -62L-6 20M74 -62L66 20", "", 'stroke="#e4a68f" stroke-width="4"');
  const track = () => e(0, 0, 252, 104, "#e9a88d") + e(0, 0, 206, 74, "#dbe8c4") + p("M-229 0a229 89 0 0 1 458 0a229 89 0 0 1 -458 0Z", "", `stroke="${PAPER}" stroke-width="4"`);

  // 每一個家在哪裡、住的是哪幾組：[名字, x, 腳底 y, 哪幾組]
  const PLACE = [
    ["tower", TOWER.x, TOWER.y, FLOORS],
    ["feelings", BALLOON.x, BALLOON.y, ["feelings"]],
    ["stall", 3582, 648, ["fruit", "veg", "food"]],
    ["actions", 4142, 712, ["actions"]],
    ["toys", 2030, 800, ["toys"]],
    ["sea", 3596, 780, ["sea"]],
    ["zoo", 2790, 672, ["zoo"]],
  ];
  const hasIn = (list) => (...ks) => list.some((w) => ks.includes(w.set) && !SPOT[w.id] && !SKY.has(w.id));
  // 現在看得到哪幾個家。list：聽得懂的字；all：大圖版一開始就看得到空的家
  function homes(list, all) {
    const has = hasIn(list);
    return PLACE.map(([key, x, y, sets]) => ({ key, x, y, on: has(...sets) || (key === "sea" && list.some((w) => w.id === "vehicles/boat")), show: all || has(...sets) })).filter((q) => q.show);
  }
  const DRAW = { tower: towerHTML, feelings: balloonHTML, stall, actions: track, toys: sand, sea: pond, zoo: fence };
  const homeHTML = (q, has) => put(q.key, q.on, q.x, q.y, DRAW[q.key](has));
  const groundHTML = (list, all) => homes(list, all).filter((q) => q.key !== "zoo").map((q) => homeHTML(q, hasIn(list))).join("");
  const fenceHTML = (list, all) => homes(list, all).filter((q) => q.key === "zoo").map((q) => homeHTML(q)).join("");
  // 草地：有人住的地方才是綠的
  const PATCH = { tower: [2196, 660, 350], feelings: [2664, 652, 110], zoo: [3060, 660, 330], animals: [3060, 734, 330], stall: [3582, 656, 300], actions: [4142, 716, 288], sea: [3596, 786, 280], people: [2470, 800, 300], bugs: [3050, 818, 310] };
  function patches(list) {
    const k = new Set(list.map((w) => (FLOORS.includes(w.set) ? "tower" : ["fruit", "veg", "food"].includes(w.set) ? "stall" : w.set === "jobs" ? "people" : w.set)));
    return Object.keys(PATCH).filter((x) => k.has(x)).map((x) => [...PATCH[x], "x-" + x]);
  }
  function friendsHTML(list, all, esc, fresh = new Set()) {
    const rows = list.filter((w) => seats.has(w.id)).map((w) => ({ w, at: seats.get(w.id) }));
    const one = ({ w, at: [x, y, z] }) => `<g class="tn-item tn-friend${fresh.has(w.id) ? " is-soon" : ""}" data-f="${esc(w.id)}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="${esc(w.en)}">${pic(w.pic, 0, 0, z)}</g>`;
    rows.sort((a, b) => a.at[1] - b.at[1]);
    const back = rows.filter((x) => x.at[1] <= 520),
      mid = rows.filter((x) => x.at[1] > 520 && x.at[1] <= 668),
      near = rows.filter((x) => x.at[1] > 668);
    // 樓上的東西 y 比 520 小，可是要畫在大樓前面
    const wall = back.filter((x) => x.w.set !== "sky" && x.w.set !== "vehicles"),
      sky = back.filter((x) => x.w.set === "sky" || x.w.set === "vehicles");
    return sky.map(one).join("") + groundHTML(list, all) + wall.map(one).join("") + mid.map(one).join("") + fenceHTML(list, all) + near.map(one).join("");
  }
  // 立體的小鎮用的：每個朋友站在哪個家的多高、多前面；會飛的在多遠的天上（負的是後面）
  const AIR = { "vehicles/plane": -760, "vehicles/helicopter": -700, "vehicles/rocket": -820, "sky/star": -1500, "sky/cloud": -1300, "sky/rain": -1200, "sky/rainbow": -1400 };
  function solid(list, all) {
    const has = hasIn(list);
    return {
      homes: homes(list, all).map((q) => [q.key, q.x, q.y, q.on, q.key === "tower" ? FLOORS.map((k) => has(k)) : q.key === "feelings" ? BALLOON.at : 0]),
      list: list
        .filter((w) => seats.has(w.id))
        .map((w) => {
          const [x, y, z] = seats.get(w.id),
            q = { id: w.id, set: w.set, x, y, z, body: () => L.KidPics.body(w.pic) };
          if (SPOT[w.id]) return AIR[w.id] ? { ...q, fly: AIR[w.id] } : q;
          if (FLOORS.includes(w.set)) return { ...q, base: TOWER.y, up: TOWER.y - y, dz: 47 };
          if (w.set === "feelings") return { ...q, base: BALLOON.y, up: BALLOON.y - y, dz: 12 + (x % 3) * 9 };
          const shelf = { fruit: 2, veg: 1, food: 0 }[w.set];
          if (shelf !== undefined) return { ...q, base: 648, up: 11 + shelf * 55, dz: 22 - shelf * 9 };
          return q;
        }),
    };
  }
  L.TownPark = { WIDTH, seats, SKY, FLOORS, FLOOR_ZH, patches, friendsHTML, homes, solid };
})(typeof window !== "undefined" ? window : globalThis);
