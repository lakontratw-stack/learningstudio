(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 動腦遊樂場最上面：不知道玩什麼，就轉轉盤（2026-12-23）
  // 用手撥、用滑鼠拖，或按「轉一轉」；慢慢停下來，停在哪一格就玩哪一個。每一格都一樣大，機會一樣多
  const INK = "#10302c";
  const n1 = (v) => Math.round(v * 10) / 10;
  // 同一類的不要排在一起，顏色才會跳開
  const ORDER = ["sequence", "pieces", "code", "sudoku", "matrix", "rotate", "recall", "numbers", "tangram", "logic"];
  const TINT = { pattern: "#a9d0e4", space: "#bfe0b0", memory: "#f4b196", reason: "#f7d674" };
  const R = 306,
    CX = 340,
    CY = 356;
  const at = (r, a) => [n1(r * Math.sin((a * Math.PI) / 180)), n1(-r * Math.cos((a * Math.PI) / 180))];
  const listOf = (types) => {
    const rank = (id) => (ORDER.includes(id) ? ORDER.indexOf(id) : 99);
    return types.slice().sort((a, b) => rank(a.id) - rank(b.id));
  };
  function html(types, art) {
    const list = listOf(types),
      w = 360 / list.length;
    const cells = list
      .map((t, i) => {
        const [x0, y0] = at(R, i * w - w / 2),
          [x1, y1] = at(R, i * w + w / 2);
        return `<g class="bw-cell" data-id="${t.id}"><path d="M0 0L${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}Z" fill="${TINT[t.cat] || "#cfb9dc"}"/><g transform="rotate(${n1(i * w)})" stroke="none"><text y="${-R + 46}">${t.name}</text>${art(t.id).replace("<svg ", `<svg x="-66" y="${-R + 62}" width="132" height="88" `)}</g></g>`;
      })
      .join("");
    const pegs = list.map((_, i) => { const [x, y] = at(R, i * w - w / 2); return `<circle cx="${x}" cy="${y}" r="8" fill="#fffdf6"/>`; }).join("");
    return `<div class="bw"><svg class="bw-svg" viewBox="0 0 680 356" aria-hidden="true"><g transform="translate(${CX} ${CY})"><circle r="${R + 15}" fill="#8d62b8" stroke="${INK}" stroke-width="5"/><g class="bw-face" stroke="${INK}" stroke-width="4" stroke-linejoin="round">${cells}${pegs}</g><circle r="72" fill="#fffdf6" stroke="${INK}" stroke-width="5"/></g>${L.Art.mascot("curious").replace("<svg ", '<svg class="bw-me mascot" x="283" y="254" width="114" height="100" ').replace(/class="bw-me mascot"([^>]*?) class="[^"]*"/, 'class="bw-me mascot"$1')}<g class="bw-pin" transform="translate(${CX} 22)"><path d="M0 46L-19 6A19 19 0 1 1 19 6Z" fill="#e4483b" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle r="6" fill="#fffdf6" stroke="none"/></g></svg></div>`;
  }
  // o：{ types, stop(id)：停下來了, go(id)：直接點一格, sound(name, k) }
  function live(root, o) {
    const box = root.querySelector(".bw"),
      btn = root.querySelector("[data-spin]");
    if (!box || !btn) return () => {};
    const svg = box.querySelector(".bw-svg"),
      face = box.querySelector(".bw-face"),
      pin = box.querySelector(".bw-pin"),
      list = listOf(o.types),
      w = 360 / list.length,
      calm = Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
    let ang = -w * 0.32,
      vel = 0,
      goal = null, // 快停的時候：對準這一格的正中間
      kick = 0,
      raf = 0,
      last = 0,
      drag = null,
      mode = "idle";
    const cell = () => (((Math.round(-ang / w) % list.length) + list.length) % list.length);
    let was = cell();
    const draw = () => {
      face.setAttribute("transform", `rotate(${ang.toFixed(2)})`);
      pin.setAttribute("transform", `translate(${CX} 22) rotate(${kick.toFixed(1)} 0 -4)`);
    };
    // 每過一格，指針就被釘子撥一下
    const tick = (dir) => {
      const now = cell();
      if (now === was) return;
      was = now;
      kick = -22 * dir;
      if (mode === "spin") o.sound("tap");
    };
    const settle = () => {
      mode = "idle";
      const id = list[cell()].id;
      face.querySelectorAll(".bw-cell").forEach((x) => x.classList.toggle("is-hit", x.dataset.id === id));
      o.sound("star", 2);
      o.stop(id);
    };
    const loop = (t) => {
      raf = 0;
      if (!box.isConnected) return;
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
      last = t;
      if (mode === "spin") {
        ang += vel * dt;
        vel *= Math.exp(-0.78 * dt);
        if (Math.abs(vel) < 34) {
          goal = Math.round((ang + vel * 0.4) / w) * w;
          mode = "snap";
        }
      } else if (mode === "snap") {
        // 慢慢滑進那一格的正中間
        vel += ((goal - ang) * 46 - vel * 9.5) * dt;
        ang += vel * dt;
        if (Math.abs(goal - ang) < 0.15 && Math.abs(vel) < 1.2) {
          ang = goal;
          draw();
          settle();
        }
      }
      tick(vel < 0 ? -1 : 1);
      kick += (0 - kick) * Math.min(1, dt * 14);
      draw();
      if (mode !== "idle" || Math.abs(kick) > 0.3 || drag) raf = requestAnimationFrame(loop);
    };
    const run = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const spin = (v) => {
      if (mode === "spin" || mode === "snap") return;
      face.querySelectorAll(".is-hit").forEach((x) => x.classList.remove("is-hit"));
      if (calm) {
        ang = Math.round(Math.random() * list.length) * w;
        draw();
        settle();
        return;
      }
      vel = v;
      mode = "spin";
      run();
    };
    btn.addEventListener("click", () => spin(620 + Math.random() * 520));
    // 用手撥
    const angleOf = (e) => {
      const q = svg.getBoundingClientRect(),
        k = Math.min(q.width / 680, q.height / 356) || 1,
        x = e.clientX - (q.left + q.width / 2),
        y = e.clientY - (q.bottom - 0 * k);
      return (Math.atan2(x, -y) * 180) / Math.PI;
    };
    svg.addEventListener("pointerdown", (e) => {
      if (mode !== "idle") return;
      drag = { a: angleOf(e), a0: angleOf(e), from: ang, t: e.timeStamp, v: 0, moved: 0, id: e.target.closest(".bw-cell") && e.target.closest(".bw-cell").dataset.id };
      svg.setPointerCapture(e.pointerId);
      box.classList.add("is-held");
    });
    svg.addEventListener("pointermove", (e) => {
      if (!drag) return;
      let d = angleOf(e) - drag.a;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      const dt = Math.max(1, e.timeStamp - drag.t) / 1000;
      drag.a += d;
      drag.t = e.timeStamp;
      drag.moved += Math.abs(d);
      drag.v = drag.v * 0.6 + (d / dt) * 0.4;
      if (!calm || drag.moved > 2) ang += d;
      vel = drag.v;
      tick(d < 0 ? -1 : 1);
      run();
      draw();
    });
    const drop = (e) => {
      if (!drag) return;
      const q = drag;
      drag = null;
      box.classList.remove("is-held");
      if (q.moved < 3) {
        if (q.id && e.type === "pointerup") o.go(q.id);
        return;
      }
      const v = e.timeStamp - q.t > 90 ? 0 : q.v;
      if (Math.abs(v) > 90) spin(Math.sign(v) * Math.min(1300, Math.max(380, Math.abs(v))));
      else {
        goal = Math.round(ang / w) * w;
        mode = "snap";
        run();
      }
    };
    svg.addEventListener("pointerup", drop);
    svg.addEventListener("pointercancel", drop);
    draw();
    return () => raf && cancelAnimationFrame(raf);
  }
  L.BrainWheel = { html, live };
})(typeof window !== "undefined" ? window : globalThis);
