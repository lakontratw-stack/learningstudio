(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 玩一玩：每種遊戲一張圖、一個顏色（2026-12-23）。圖庫裡有的用圖庫的，沒有的在這裡畫（32 × 32，和圖庫一樣大）
  const INK = "#10302c";
  const box = (inner) => `<svg class="kp" viewBox="-2 -2 36 36" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" fill="none">${inner}</g></svg>`;
  const card = (x, y, a, f, inner) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-6.5" y="-9" width="13" height="18" rx="2.4" fill="${f}"/>${inner}</g>`;
  const letter = (s, y = 3.4, z = 10, f = INK) => `<text y="${y}" font-size="${z}" font-weight="700" text-anchor="middle" fill="${f}" stroke="none" font-family="Studio Serif,Georgia,serif">${s}</text>`;
  const cube = (x, y, f, s) => `<g transform="translate(${x} ${y})"><rect x="-6.5" y="-6.5" width="13" height="13" rx="2.4" fill="${f}"/>${letter(s, 3.6, 10.5, "#fffdf6")}</g>`;
  const OWN = {
    cards: box(card(9, 17, -10, "#3f86c4", '<path d="M0 -4l1.3 2.8 3 .3-2.3 2 .7 3L0 2.6-2.7 4.1l.7-3-2.3-2 3-.3Z" fill="#f7c93c"/>') + card(22, 15, 9, "#fffdf6", letter("A"))),
    flip: box(card(13, 18, -6, "#fffdf6", letter("a", 3, 11)) + '<path d="M20 5.5Q29 6 28.6 16" stroke-width="2.6"/><path d="M24.6 13.6l4 3.4 3-4.2" stroke-width="2.6"/>'),
    cubes: box(cube(9, 24, "#e4483b", "A") + cube(23, 24, "#3f86c4", "C") + cube(16, 10.4, "#58a657", "B")),
    die: box(`<g transform="rotate(-11 16 16)"><rect x="4" y="4" width="24" height="24" rx="5.5" fill="#fffdf6"/>${[[10, 10], [22, 10], [16, 16], [10, 22], [22, 22]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.5" fill="${i === 2 ? "#e4483b" : INK}" stroke="none"/>`).join("")}</g>`),
  };
  // 遊戲：圖、顏色
  const LOOK = {
    battle: ["trophy", "#f4b196"],
    riddle: ["light-bulb", "#fbe6a2"],
    family: ["potted-plant", "#cfe3b4"],
    memory: ["@cards", "#a9d0e4"],
    spot: ["robot", "#cfb9dc"],
    listen: ["ear", "#a9d3b4"],
    letters: ["@cubes", "#f6cdbd"],
    chunks: ["puzzle-piece", "#e0d2ee"],
    flash: ["@flip", "#cfe4ee"],
    survival: ["red-heart", "#efb9c4"],
    picture: ["camera", "#dcecc4"],
    random: ["@die", "#f7c93c"],
    guess: ["robot", "#cfb9dc"],
    map: ["world-map", "#a9d0e4"],
    tour: ["rocket", "#f4b196"],
  };
  // 集章本的九種章：圖、顏色、去哪裡蓋
  const STAMP = {
    daily: ["pencil", "#efb9c4", "#daily"],
    vocab: ["@cards", "#a9d0e4", "#vocab"],
    course: ["closed-book", "#a9d3b4", "#student"],
    quest: ["trophy", "#f7c93c", "#play"],
    write: ["crayon", "#f6cdbd", "#write"],
    unit: ["school", "#cfe3b4", "#unit"],
    hear: ["headphone", "#cfe4ee", "#tot/hear"],
    story: ["open-book", "#fbe6a2", "#story"],
    field: ["magnifying-glass-tilted-left", "#cfb9dc", "#field"],
  };
  const draw = (p) => (p[0] === "@" ? OWN[p.slice(1)] : L.KidPics && L.KidPics.has(p) ? L.KidPics.svg(p, { ink: 1.5 }) : OWN.die);
  const pic = (id) => draw((LOOK[id] || LOOK.random)[0]);
  const tint = (id) => (LOOK[id] || LOOK.random)[1];
  // 今天蓋了哪幾種章：蓋了的有顏色，還沒的是虛線，點了就去那裡
  const stampsHTML = (types, today, name) =>
    `<ul class="st-now${types.length < 9 ? " is-8" : ""}" aria-label="今天的章">${types.map((k, i) => { const [p, c, href] = STAMP[k] || STAMP.daily, on = today.includes(k); return `<li style="--c:${c};--r:${[-7, 4, -3, 6, -5, 3, -4, 5, -6][i % 9]}deg"><a href="${href}" class="${on ? "is-on" : ""}"><i>${draw(p)}</i><b>${name[k]}</b><span class="visually-hidden">${on ? "，今天蓋了" : "，今天還沒蓋"}</span></a></li>`; }).join("")}</ul>`;
  // 標題右邊的一景（520 × 250，底邊就是色塊下面那條墨線）：玩具箱、戴耳機的說說、火箭、書堆、麥克風
  const n1 = (v) => Math.round(v * 10) / 10;
  // [圖, 中心 x, 中心 y, 大小, 斜幾度]
  const put = (list) => list.map(([p, x, y, z, a = 0], i) => `<g class="pa-toy" style="--i:${i}"><g transform="translate(${x} ${y}) rotate(${a})">${draw(p).replace("<svg ", `<svg x="${n1(-z / 2)}" y="${n1(-z / 2)}" width="${z}" height="${z}" `)}</g></g>`).join("");
  const who = (pose, wear, x, y, w) => (L.Art ? `<g class="pa-who">${L.Art.mascot(pose, "", wear).replace("<svg ", `<svg x="${x}" y="${y}" width="${w}" height="${n1((w * 118) / 140)}" `)}</g>` : "");
  const line = (d, w = 4, f = "none") => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const SCENES = {
    // 玩具只在箱子口上面看得到：從箱子裡跳出來的時候，不會露在箱子底下
    play: () =>
      '<clipPath id="pa-rim"><path d="M-40 -80H560V170H-40Z"/></clipPath><g clip-path="url(#pa-rim)">' +
      put([["trophy", 262, 62, 104, -4], ["red-heart", 116, 108, 74, -16], ["@cubes", 402, 104, 92, 8], ["light-bulb", 186, 82, 92, -10], ["robot", 338, 74, 100, 6], ["camera", 146, 148, 80, -6], ["puzzle-piece", 384, 148, 78, 14], ["@cards", 226, 130, 92, -8], ["@die", 306, 138, 76, 10]]) +
      `</g><g class="pa-box">${line("M96 156H424L408 250H112Z", 5, "#e4483b")}${line("M84 150H436V176H84Z", 5, "#f7c93c")}<path d="M260 188l8.6 17.4 19.2 2.8-13.9 13.5 3.3 19.1L260 231.8l-17.2 9 3.3-19.1-13.9-13.5 19.2-2.8Z" fill="#fffdf6" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></g>`,
    listen: () =>
      put([["radio", 392, 178, 138, 0], ["musical-note", 96, 76, 62, -12], ["musical-note", 330, 58, 52, 10], ["musical-note", 446, 72, 66, 14]]) + who("hello", { head: "phones" }, 128, 72, 206),
    tour: () => `${line("M10 244C90 244 120 172 210 178S330 120 366 104", 5).replace('stroke-linecap="round"', 'stroke-linecap="round" stroke-dasharray="1 16"')}${put([["rocket", 412, 78, 150, 0], ["star", 300, 48, 44, -10], ["glowing-star", 100, 96, 56, 8], ["milky-way", 206, 70, 78, 0], ["robot", 158, 192, 108, -4]])}`,
    say: () => `${put([["studio-microphone", 372, 146, 186, 12]])}${who("hello", null, 116, 84, 196)}${line("M314 104q10 14 0 30M330 92q18 26 0 54", 6)}`,
    exam: () => put([["closed-book", 208, 160, 168, -6], ["alarm-clock", 372, 176, 138, 6], ["pencil", 300, 92, 116, 14], ["straight-ruler", 98, 178, 126, -12]]),
    book: () => put([["open-book", 262, 156, 214, -3], ["pencil", 402, 116, 134, 10], ["speech-balloon", 116, 88, 92, -8]]),
  };
  const sceneHTML = (id) => (SCENES[id] ? `<svg class="pa-scene is-${id}" viewBox="0 0 520 250" aria-hidden="true" focusable="false">${SCENES[id]()}</svg>` : "");
  L.PlayArt = { pic, tint, LOOK, stampsHTML, sceneHTML, SCENES };
})(typeof window !== "undefined" ? window : globalThis);
