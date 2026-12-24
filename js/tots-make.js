(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 英文路的「動手做」（2026-12-24）：做怪獸、幫牠穿、跟著動。聽英文、自己動手；做錯了說出他做了什麼，再說一次。
  if (typeof document === "undefined" || !L.TotsUI || !L.TotsUI.kit || !L.TotsCards) {
    L.TotsMake = null;
    return;
  }
  const X = L.TotsUI.kit,
    C = L.TotsCards,
    T = L.Tots,
    W = L.TotsWeeks ? L.TotsWeeks.say : null,
    K = L.KidPics,
    { el, wait, sfx, jelly, burst } = X;
  const NUM = ["no", "one", "two", "three", "four", "five"];
  const PART = { eyes: "eye", ears: "ear", hands: "hand", legs: "leg", teeth: "tooth" };
  const and = (list) => (list.length < 2 ? list.join("") : list.slice(0, -1).join(", ") + " and " + list[list.length - 1]);
  const some = (n, k) => `${NUM[n]} ${n === 1 ? PART[k] : k}`;
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];
  // 每一種共同的框：左邊說說和慢慢說，中間是舞臺
  function table(f, deps, cls, stage, tray) {
    f.body.innerHTML = `<div class="tm ${cls}"><div class="tt-line"><button type="button" class="tt-lis" aria-label="再聽一次">${L.Art.mascot("curious")}<span>${deps.icon("speaker")}</span></button><button type="button" class="tt-slow" aria-label="慢慢說">${X.pic("snail")}</button></div><div class="tm-stage">${stage}</div>${tray}</div>`;
    const lis = f.body.querySelector(".tt-lis");
    let line = "";
    const say = async (slow) => {
      lis.classList.add("is-on");
      await deps.en(line, { slow });
      lis.classList.remove("is-on");
    };
    f.setSay(() => say(false));
    lis.onclick = () => (jelly(lis, 0.7), say(false));
    f.body.querySelector(".tt-slow").onclick = (e) => (jelly(e.currentTarget, 0.8), say(true));
    return { stage: f.body.querySelector(".tm-stage"), say, order: (t) => (line = t) };
  }
  const start = (root, n) => {
    const f = X.frame(root, "hear", { back: "tot/hear", cls: "is-play is-make", mid: X.bar(n) });
    return [f, Array.from(root.querySelectorAll(".tt-bar i"))];
  };

  // ---------- 做怪獸：要幾個眼睛，就按幾下 ----------
  function monsterOrders(lv) {
    const keys = T.shuffle(Object.keys(PART)),
      hues = T.shuffle(["green", "blue", "purple", "orange", "pink", "yellow"]);
    return [1, 1, 2, 2, lv > 1 ? 3 : 2].map((n, i) => {
      const parts = T.shuffle(keys).slice(0, n + (lv > 1 && i < 2 ? 1 : 0));
      return { hue: hues[i], want: Object.fromEntries(parts.map((k) => [k, 1 + Math.floor(Math.random() * (n > 1 ? 4 : 5))])) };
    });
  }
  async function monster(root, deps, lv, step) {
    const t0 = Date.now(),
      orders = monsterOrders(lv),
      [f, marks] = start(root, orders.length);
    const icon = {
      eyes: '<circle cx="16" cy="16" r="11" fill="#fff"/><circle cx="16" cy="17" r="5" fill="#10302c"/>',
      ears: '<path d="M6 27 16 4l10 23Z" fill="#58a657"/><path d="M12.500 23 16 13l3.500 10Z" fill="#ffd9cf" stroke="none"/>',
      hands: '<path d="M6 26Q8 14 18 12" fill="none" stroke-width="7"/><path d="M6 26Q8 14 18 12" fill="none" stroke="#58a657" stroke-width="3.500"/><circle cx="21" cy="10" r="6" fill="#ffd9cf"/>',
      legs: '<path d="M12 3h8v18h-8Z" fill="#58a657"/><path d="M7 28q0-8 8-8h6v8Z" fill="#f7c93c"/>',
      teeth: '<path d="M4 7h24q-1 14-12 14T4 7Z" fill="#7c2430"/><path d="M9 7h6l-3 7ZM17 7h6l-3 7Z" fill="#fff"/>',
    };
    const t = table(f, deps, "is-monster", "", `<ul class="tm-parts">${Object.keys(PART).map((k, i) => `<li><button type="button" class="tt-opt c-${X.TINTS[i % 5]}" data-part="${k}" aria-label="加一個 ${PART[k]}"><svg viewBox="0 0 32 32" class="tm-ic" aria-hidden="true">${icon[k]}</svg></button></li>`).join("")}</ul><div class="tm-ok"><button type="button" class="tt-round" data-less aria-label="拿掉，重新來">${deps.icon("refresh")}</button><button type="button" class="tt-round is-big" data-ok aria-label="做好了">${deps.icon("check")}</button></div>`);
    const now = {};
    let hue = "green",
      shut = true;
    const draw = (pop) => {
      t.stage.innerHTML = C.draw("monster", { hue, all: { eyes: 0, ears: 0, hands: 0, legs: 0, teeth: 0, ...now } }).replace("xMidYMid slice", "xMidYMid meet");
      if (pop) jelly(t.stage.firstElementChild, 0.6);
    };
    let done = null;
    f.body.querySelectorAll("[data-part]").forEach((b) => {
      b.onclick = async () => {
        if (shut) return;
        const k = b.dataset.part;
        if ((now[k] || 0) >= 5) return sfx("wrong");
        now[k] = (now[k] || 0) + 1;
        jelly(b, 0.8);
        sfx("pop");
        draw(true);
        deps.en(some(now[k], k)); // 按一下數一下：one eye、two eyes…
      };
    });
    f.body.querySelector("[data-less]").onclick = () => {
      if (shut) return;
      for (const k of Object.keys(now)) delete now[k];
      sfx("flip");
      draw(true);
    };
    f.body.querySelector("[data-ok]").onclick = () => !shut && done && done();
    let right = 0;
    for (let i = 0; i < orders.length; i++) {
      const o = orders[i],
        list = Object.entries(o.want).map(([k, n]) => some(n, k));
      hue = o.hue;
      for (const k of Object.keys(now)) delete now[k];
      draw();
      t.order(`Make a ${lv > 1 ? o.hue + " " : ""}monster with ${and(list)}.`);
      shut = false;
      if (i === 0 && !T.of(deps.state(), deps.sid).t["hear/monster"]) await deps.zh("聽聽看，怪獸要有什麼。要幾個，就按幾下。做好了按打勾。");
      if (!f.on()) return;
      t.say(false);
      let first = true;
      for (;;) {
        await new Promise((r) => (done = r));
        if (!f.on()) return;
        const same = Object.keys(PART).every((k) => (now[k] || 0) === (o.want[k] || 0));
        if (same) break;
        first = false;
        shut = true;
        sfx("wrong");
        const have = Object.keys(PART).filter((k) => now[k]).map((k) => some(now[k], k));
        await deps.en(have.length ? `This monster has ${and(have)}.` : "This monster has no eyes!");
        if (!f.on()) return;
        shut = false;
        t.say(true);
      }
      shut = true;
      if (first) right++;
      marks[i].className = first ? "is-ok" : "is-on";
      if (L.Sfx) L.Sfx.play("right", i + 1);
      t.stage.classList.add("is-dance");
      burst(t.stage, 16);
      await deps.en(`Yes! The monster has ${and(list)}!`);
      await wait(400);
      if (!f.on()) return;
      t.stage.classList.remove("is-dance");
    }
    X.step(step);
    X.ending(f, "hear", "hear/monster" + (lv > 1 ? "-2" : ""), { right, total: orders.length }, {
      t0, again: () => monster(root, deps, lv, step), back: "tot/hear", next: "", got: ["eye", "ear", "hand-with-fingers-splayed", "leg", "tooth"],
      say: (r) => (r.stars === 3 ? "每一隻怪獸都做對了！" : "怪獸做好了！再聽一次，會更清楚。"),
    });
  }

  // ---------- 幫牠穿：帽子、圍巾、眼鏡 ----------
  const HUES = ["red", "blue", "yellow", "green", "orange", "purple", "pink"];
  async function dress(root, deps, lv, step) {
    const t0 = Date.now(),
      who = T.shuffle(["pig", "cat", "dog", "cow", "rabbit", "bear", "panda", "tiger", "monkey"]).slice(0, 5);
    const [f, marks] = start(root, who.length);
    const face = (a) => (K.has(a + "-face") ? a + "-face" : a);
    const t = table(f, deps, "is-dress", "", '<ul class="tm-rack"></ul>');
    const rack = f.body.querySelector(".tm-rack");
    const scarf = (h) => `<svg viewBox="0 0 64 64" class="tm-ic" aria-hidden="true"><path d="M8 20Q32 34 56 20L60 34Q32 50 4 34Z" fill="${K.HUE[h]}"/><path d="M40 34L52 58L36 60L30 40Z" fill="${K.HUE[h]}"/></svg>`;
    let right = 0;
    for (let i = 0; i < who.length; i++) {
      const a = who[i],
        hats = T.shuffle(HUES).slice(0, 3),
        scarves = T.shuffle(HUES).slice(0, 3);
      const goods = T.shuffle([...hats.map((h) => ["hat", h]), ...scarves.map((h) => ["scarf", h]), ["glasses", ""]]);
      const name = ([k, h]) => (k === "glasses" ? "glasses" : `${W ? W.a(h) : "a " + h} ${k}`),
        the = ([k, h]) => (k === "glasses" ? "the glasses" : `the ${h} ${k}`);
      // 第二關一次穿兩樣
      const one = pickOne(goods),
        want = lv > 1 ? [one, pickOne(goods.filter((x) => x[0] !== one[0]))] : [one];
      const on = {};
      const draw = () => {
        t.stage.innerHTML = `<svg class="tc tn-it" viewBox="20 24 280 280" aria-hidden="true">${L.TownArt.pic(face(a), 160, 276, 176)}${on.scarf ? `<path d="M88 246Q160 276 232 246L238 268Q160 300 82 268Z" fill="${K.HUE[on.scarf]}"/><path d="M196 260L222 294L190 296L178 268Z" fill="${K.HUE[on.scarf]}"/>` : ""}${on.glasses ? L.TownArt.pic("glasses", 160, 230, 132) : ""}${on.hat ? L.TownArt.pic("#hat-" + on.hat, 160, 156, 128) : ""}</svg>`;
      };
      draw();
      jelly(t.stage.firstElementChild, 0.6);
      rack.innerHTML = goods.map(([k, h], n) => `<li><button type="button" class="tt-thing c-${X.TINTS[n % 5]}" data-n="${n}" aria-label="${k === "glasses" ? "glasses" : h + " " + k}">${k === "scarf" ? scarf(h) : K.svg(k === "hat" ? "#hat-" + h : "glasses")}</button></li>`).join("");
      t.order(lv > 1 ? `The ${a} wants ${name(want[0])} and ${name(want[1])}.` : `Put ${the(want[0])} on the ${a}.`);
      if (i === 0 && !T.of(deps.state(), deps.sid).t["hear/dress"]) await deps.zh("聽聽看，要幫牠穿什麼。");
      if (!f.on()) return;
      t.say(false);
      let first = true,
        left = want.length;
      await new Promise((ok) => {
        rack.querySelectorAll("[data-n]").forEach((b) => {
          b.onclick = async () => {
            if (b.disabled || !left) return;
            const x = goods[Number(b.dataset.n)];
            if (want.includes(x)) {
              b.disabled = true;
              b.closest("li").classList.add("is-gone");
              on[x[0]] = x[1] || "on";
              draw();
              jelly(t.stage.firstElementChild, 0.8);
              sfx("pop");
              left--;
              if (!left) ok();
              return;
            }
            first = false;
            sfx("wrong");
            b.classList.remove("is-no");
            void b.offsetWidth;
            b.classList.add("is-no");
            await deps.en(x[0] === "glasses" ? "Those are glasses." : `That's ${name(x)}.`);
            if (f.on() && left) t.say(true);
          };
        });
      });
      if (!f.on()) return;
      if (first) right++;
      marks[i].className = first ? "is-ok" : "is-on";
      if (L.Sfx) L.Sfx.play("right", i + 1);
      burst(t.stage, 14);
      await deps.en(`Yes! The ${a} has ${and(want.map(name))}!`);
      await wait(420);
      if (!f.on()) return;
    }
    X.step(step);
    X.ending(f, "hear", "hear/dress" + (lv > 1 ? "-2" : ""), { right, total: who.length }, {
      t0, again: () => dress(root, deps, lv, step), back: "tot/hear", next: "", got: ["#hat-blue", "glasses", "#hat-red"],
      say: (r) => (r.stars === 3 ? "全部都穿對了，好漂亮！" : "穿好了！再聽一次，會更清楚。"),
    });
  }

  // ---------- 跟著動：站起來，跟動物一起做 ----------
  // [英文, 圖, 怎麼動, 一邊做一邊念的]
  const MOVES = [
    ["Hop like a rabbit!", "rabbit", "hop", "Hop, hop, hop!"], ["Fly like a bird!", "bird", "fly", "Up, up, up!"], ["Swim like a fish!", "tropical-fish", "swim", "Swim, swim, swim!"], ["Walk like an elephant!", "elephant", "stomp", "Boom, boom, boom!"],
    ["Walk like a penguin!", "penguin", "waddle", "Left, right, left, right!"], ["Jump like a frog!", "frog", "hop", "Jump, jump, jump!"], ["Go slow like a turtle!", "turtle", "slow", "Slow, slow, slow."], ["Run like a dog!", "dog", "run", "Run, run, run!"],
    ["Turn around!", "teddy-bear", "turn", "Round and round!"], ["Clap your hands!", "raised-hand", "clap", "Clap, clap, clap!"], ["Touch your nose!", "nose", "poke", "Touch your nose!"], ["Climb like a monkey!", "monkey-face", "climb", "Up, up, up!"],
  ];
  const FACES = [
    ["Make a happy face!", "bear", "happy", "Ha, ha, ha!"], ["Make a sad face!", "rabbit", "sad", "Oh, no."], ["Make an angry face!", "cat", "angry", "Grrr!"], ["Make a sleepy face!", "dog", "sleepy", "Zzz..."], ["Make a scared face!", "pig", "scared", "Oh! Oh!"],
    ["You are cold!", "panda", "cold", "Brrr!"], ["You are hot!", "monkey", "hot", "It's so hot!"], ["You are happy. Jump!", "frog", "happy", "Yay! Jump, jump!"],
  ];
  async function move(root, deps, lv, step) {
    const t0 = Date.now(),
      list = lv > 1 ? [...T.shuffle(FACES).slice(0, 4), ...T.shuffle(MOVES).slice(0, 2)] : T.shuffle(MOVES).slice(0, 6);
    const [f, marks] = start(root, list.length);
    const t = table(f, deps, "is-move", "", `<div class="tm-ok"><button type="button" class="tt-round is-big" data-ok aria-label="我做到了">${X.pic("star")}</button></div>`);
    const go = f.body.querySelector("[data-ok]");
    if (!T.of(deps.state(), deps.sid).t["hear/move"]) await deps.zh("站起來！跟著一起動。做到了，就按星星。");
    for (let i = 0; i < list.length; i++) {
      if (!f.on()) return;
      const [say, who, how, beat] = list[i],
        isFace = FACES.includes(list[i]);
      t.order(say);
      t.stage.innerHTML = `<div class="tm-who mo-${isFace ? "face" : how}">${isFace ? `<svg viewBox="-110 -200 220 216" class="tn-it" aria-hidden="true">${C.head(who, how)}</svg>` : X.pic(who)}</div><span class="tm-ring" aria-hidden="true"></span>`;
      go.disabled = true;
      await t.say(false);
      if (!f.on()) return;
      go.disabled = false;
      const pressed = new Promise((r) => (go.onclick = () => (jelly(go), r(true))));
      let out = false;
      (async () => {
        for (let k = 0; k < 4 && f.on() && !out; k++) {
          await wait(500);
          if (f.on() && !out) await deps.en(beat);
        }
      })();
      await pressed;
      out = true;
      if (!f.on()) return;
      deps.quiet();
      if (L.Sfx) L.Sfx.play("right", i + 1);
      burst(t.stage, 16);
      marks[i].className = "is-ok";
      await deps.en(pickOne(["Great!", "Good job!", "Wow!", "Yes!"]));
      await wait(240);
    }
    X.step(step);
    X.ending(f, "hear", "hear/move" + (lv > 1 ? "-2" : ""), { right: 0, total: 0, star: 3 }, {
      t0, again: () => move(root, deps, lv, step), back: "tot/hear", next: "", got: list.map((x) => (FACES.includes(x) ? "star" : x[1])),
      say: () => "動一動，好舒服！喝口水吧。",
    });
  }
  const open = (root, deps, act, step) => {
    X.use(deps);
    const [k, lv] = act.split("-");
    return { monster, dress, move }[k](root, deps, Number(lv || 1), step);
  };
  L.TotsMake = { open, MOVES, FACES, monsterOrders };
})(typeof window !== "undefined" ? window : globalThis);
