(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 單字頁最上面：一個字一片葉子的樹（2026-12-23）
  // 還沒學是小芽、學習中是綠葉、錯題本裡的是黃葉、熟練的結成蘋果。點一下，念給你聽。
  // 葉子的位置照字的多少算：字越多，葉子越小、排得越滿；學過的從中間往外長
  const INK = "#10302c";
  const n1 = (v) => Math.round(v * 10) / 10;
  const rnd = (a) => {
    const x = Math.sin(a * 91.7 + 47.3) * 24634.6345;
    return x - Math.floor(x);
  };
  // 樹冠：幾個圓疊在一起（600 × 460，腳底在 460）
  const LOBES = [[178, 212, 118], [262, 138, 122], [372, 128, 118], [448, 214, 112], [318, 232, 128]];
  const inside = (x, y, pad = 0) => LOBES.some(([a, b, q]) => (x - a) ** 2 + (y - b) ** 2 < (q - pad) ** 2);

  // n 個位置：六角形排，稍微錯開；差一點點就把間距調小
  function seats(n) {
    let lo = 6,
      hi = 120,
      best = [];
    const lay = (s) => {
      const out = [];
      for (let j = 0, y = 20; y < 356; y += s * 0.866, j++)
        for (let x = 40 + (j % 2 ? s / 2 : 0); x < 580; x += s) {
          const a = x + (rnd(j * 57 + x) - 0.5) * s * 0.36,
            b = y + (rnd(j * 31 + x * 1.7) - 0.5) * s * 0.36;
          if (inside(a, b, Math.min(22, s * 0.6 + 6))) out.push([a, b]);
        }
      return out;
    };
    for (let i = 0; i < 18; i++) {
      const s = (lo + hi) / 2,
        list = lay(s);
      if (list.length >= n) (best = list), (lo = s);
      else hi = s;
    }
    const s = lo;
    return { s, list: best.sort((a, b) => (a[0] - 312) ** 2 + (a[1] - 206) ** 2 * 1.4 - (b[0] - 312) ** 2 - (b[1] - 206) ** 2 * 1.4).slice(0, n) };
  }
  // words：[{ word, zh, st }]
  function html(words, E) {
    // 學過的在中間：蘋果和黃葉散在綠葉裡面，外圈是還沒學的
    const of = (k) => words.filter((w) => w.st === k),
      seen = words.length - of("new").length,
      mid = Array(seen).fill(null);
    for (const k of ["mastered", "wrong", "learning"]) {
      const some = of(k),
        free = mid.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
      some.forEach((w, i) => (mid[free[Math.floor(((i + 0.5) * free.length) / some.length)]] = w));
    }
    const list = [...mid, ...of("new")];
    const { s, list: at } = seats(Math.max(1, list.length));
    const z = Math.max(8, Math.min(34, s * 0.98));
    const leaf = (x, y, w, i) => {
      const a = (Math.atan2(y - 206, x - 312) * 180) / Math.PI + (rnd(i + 3) - 0.5) * 50;
      const k = z / 20;
      if (w.st === "mastered") return `<g class="wt-l is-mastered" data-i="${i}" transform="translate(${n1(x)} ${n1(y)}) scale(${n1(k * 1.25 * 10) / 10})"><path d="M0 -6q1 -5 5 -7" fill="none"/><path d="M0 -6C4 -10 11 -7 9 1C8 7 4 10 0 8C-4 10 -8 7 -9 1C-11 -7 -4 -10 0 -6Z"/></g>`;
      return `<g class="wt-l is-${w.st}" data-i="${i}" transform="translate(${n1(x)} ${n1(y)}) rotate(${Math.round(a)}) scale(${n1((w.st === "new" ? k * 0.72 : k) * 10) / 10})"><path d="M-10 0C-6 -8 5 -8 11 0C5 8 -6 8 -10 0Z"/></g>`;
    };
    const leaves = at.map(([x, y], i) => leaf(x, y, list[i] || { st: "new" }, i)).join("");
    const crown = (dq, f) => LOBES.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q + dq}" fill="${f}"/>`).join("");
    const count = (k) => words.filter((w) => w.st === k).length;
    const key = [
      ["mastered", "熟練"],
      ["learning", "學習中"],
      ["wrong", "錯題本"],
      ["new", "還沒學"],
    ]
      .map(([k, name]) => `<li><svg viewBox="-13 -13 26 26" aria-hidden="true"><g class="wt-l is-${k}">${k === "mastered" ? '<path d="M0 -6q1 -5 5 -7" fill="none"/><path d="M0 -6C4 -10 11 -7 9 1C8 7 4 10 0 8C-4 10 -8 7 -9 1C-11 -7 -4 -10 0 -6Z"/>' : '<path d="M-10 0C-6 -8 5 -8 11 0C5 8 -6 8 -10 0Z"/>'}</g></svg>${name} <b>${count(k)}</b></li>`)
      .join("");
    return `<div class="wt" data-n="${list.length}"><div class="wt-pic"><svg class="wt-svg" viewBox="20 0 580 462" role="img" aria-label="單字樹：一個字一片葉子，點一下會念出來">
      <path d="M250 462C290 436 296 396 291 330H340C336 396 342 436 384 462Z" fill="#a96f38" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <g class="wt-crown">${crown(2.5, INK)}${crown(-2.5, "#dcecc4")}</g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${[[INK, 0], ["#a96f38", 1]].map(([f, k]) => `<path d="M316 356Q318 280 314 196M312 330Q280 290 214 262M320 318Q366 280 430 262M314 262Q290 220 262 176M316 250Q346 204 372 164" stroke="${f}" stroke-width="${k ? 11 : 20}"/>`).join("")}<path d="M294 366Q296 350 291 334M338 366Q336 350 340 334" stroke="${INK}" stroke-width="5"/><path d="M297 330H336V372H297Z" fill="#a96f38" stroke="none"/></g>
      <g class="wt-leaves" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${leaves}</g>
      ${L.Art.mascot("curious").replace("<svg ", '<svg x="436" y="352" width="126" height="110" ')}
    </svg><div class="wt-tag" hidden><b lang="en"></b><span></span></div></div><ul class="wt-key">${key}</ul><script type="application/json">${JSON.stringify(list.map((w) => [w.word, w.zh])).replace(/</g, "\\u003c")}</script></div>`;
  }
  // o：{ say(word), pop() }
  function live(root, o) {
    const box = root.querySelector(".wt");
    if (!box) return;
    const svg = box.querySelector(".wt-svg"),
      tag = box.querySelector(".wt-tag"),
      list = JSON.parse(box.querySelector("script").textContent),
      leaves = Array.from(box.querySelectorAll(".wt-leaves .wt-l"));
    let cur = -1;
    const near = (e) => {
      const q = svg.getBoundingClientRect(),
        k = 580 / q.width,
        x = 20 + (e.clientX - q.left) * k,
        y = (e.clientY - q.top) * (462 / q.height);
      if (!inside(x, y, -14)) return -1;
      let best = -1,
        d0 = Infinity;
      leaves.forEach((l, i) => {
        const m = l.transform.baseVal.getItem(0).matrix,
          d = (m.e - x) ** 2 + (m.f - y) ** 2;
        if (d < d0) (d0 = d), (best = i);
      });
      return best;
    };
    const show = (i) => {
      if (i === cur) return;
      if (cur >= 0) leaves[cur].classList.remove("is-cur");
      cur = i;
      tag.hidden = i < 0 || !list[i];
      if (tag.hidden) return;
      leaves[i].classList.add("is-cur");
      leaves[i].parentNode.append(leaves[i]); // 畫在最上面
      const m = leaves[i].transform.baseVal.getItem(0).matrix;
      tag.children[0].textContent = list[i][0];
      tag.children[1].textContent = list[i][1] || "";
      tag.style.left = n1(((m.e - 20) / 580) * 100) + "%";
      tag.style.top = n1((m.f / 462) * 100) + "%";
    };
    svg.addEventListener("pointermove", (e) => e.pointerType !== "touch" && show(near(e)));
    svg.addEventListener("pointerleave", (e) => e.pointerType !== "touch" && show(-1));
    svg.addEventListener("click", (e) => {
      const i = near(e);
      show(-1);
      show(i);
      if (i < 0 || !list[i]) return;
      const l = leaves[i].firstElementChild.parentNode;
      l.classList.remove("is-pop");
      void l.getBoundingClientRect();
      l.classList.add("is-pop");
      if (o.pop) o.pop();
      o.say(list[i][0]);
    });
  }
  L.WordTree = { html, live, seats };
})(typeof window !== "undefined" ? window : globalThis);
