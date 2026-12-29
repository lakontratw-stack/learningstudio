(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 國小教室：二年級加的單元的圖（2026-12-24）。寫法和 js/units-scenes.js 一樣：一張圖是一個函式，零件從 kit 拿。
  if (!L.UnitScenes || !L.UnitScenes.kit) return;
  const kit = L.UnitScenes.kit;
  const { S, frame, plain, seg, range, btn, toggle, T, f, rad, el, still, tween, loop, ease, INK, RED, SUN, LEAF, SKY, WATER, PAPER } = kit;
  const E = (x) => kit.c.E(x);
  const talk = (...a) => kit.c.talk(...a);
  const ic = (n) => kit.c.icon(n);
  const SAY_EN = (t) => talk(t, "en");
  const LINE = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  // 圖庫的一張圖：左上角 (x, y)，大小 s
  const K = (name, x, y, s, more = "") => (L.KidPics && L.KidPics.has(name) ? `<g transform="translate(${f(x)} ${f(y)}) scale(${f((s / 32) * 100) / 100})" ${more}>${L.KidPics.group(name, 1.5)}</g>` : "");
  const box = (x, y, w, h, fill, r = 0, more = "") => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${fill}" ${more}/>`;

  // ---------- 誰吃了蛋糕：問一個字，圖就亮出一塊 ----------
  S.detective = (root) => {
    const p = frame(root, 640, 340, "桌上的蛋糕不見了，用問題找出答案");
    const Q = [
      ["誰", "誰吃了蛋糕？", "小花貓！牠的鬍子上還有奶油"],
      ["哪裡", "蛋糕在哪裡被吃掉的？", "在餐桌上，盤子裡只剩下屑屑"],
      ["什麼時候", "什麼時候吃掉的？", "早上八點，大家都出門了"],
      ["為什麼", "牠為什麼要吃？", "因為牠的碗是空的，肚子好餓"],
    ];
    const got = new Set();
    const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-58 22a26 26 0 0 1 4-52a40 40 0 0 1 74-10a30 30 0 0 1 40 34a22 22 0 0 1-8 28z" fill="${PAPER}" ${LINE}/>${T(2, 12, "?", 52, `font-weight="900" fill="${RED}"`)}</g>`;
    const show = (last = -1) => {
      const on = (i) => got.has(i);
      p.draw(
        `${box(0, 0, 640, 250, "#cfe0e6")}<path d="M0 250H640V340H0z" fill="#e3c08c"/><path d="M0 250H640" ${LINE}/>` +
          `<g>${box(40, 40, 120, 110, "#eaf4f7", 6, LINE)}<path d="M100 40v110M40 95h120" ${LINE}/></g>` +
          // 時鐘
          (on(2) ? `<g><circle cx="560" cy="80" r="46" fill="${PAPER}" ${LINE}/>${[0, 3, 6, 9].map((h) => `<path d="M560 44v8" ${LINE} transform="rotate(${h * 30} 560 80)"/>`).join("")}<path d="M560 80V50" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M560 80l0-24" stroke="${RED}" stroke-width="8" stroke-linecap="round" transform="rotate(240 560 80)"/></g>` : cloud(560, 84, 0.9)) +
          // 餐桌
          `<path d="M206 196h250v18H206zM226 214v78M436 214v78" fill="#b98354" ${LINE}/>` +
          (on(1) ? `<ellipse cx="330" cy="192" rx="62" ry="12" fill="${PAPER}" ${LINE}/>${[[-30, -4], [-8, 1], [14, -5], [30, 0], [2, -8]].map(([x, y]) => `<circle cx="${330 + x}" cy="${190 + y}" r="4" fill="#d99a5b" stroke="${INK}" stroke-width="2"/>`).join("")}${K("strawberry", 340, 158, 30)}` : cloud(330, 150, 1)) +
          // 貓
          (on(0) ? `${K("cat", 60, 176, 128)}<g fill="${PAPER}" stroke="${INK}" stroke-width="2.5"><circle cx="88" cy="226" r="7"/><circle cx="101" cy="229" r="6"/></g>` : `<g style="filter:brightness(0)" opacity="0.28">${K("cat", 60, 176, 128)}</g>${cloud(128, 176, 0.86)}`) +
          // 空碗
          (on(3) ? `<path d="M482 288h112l-14 34h-84z" fill="${RED}" ${LINE}/><ellipse cx="538" cy="288" rx="56" ry="11" fill="#8c2b1c" ${LINE}/>${T(538, 312, "空空的", 19, `fill="${PAPER}"`)}` : cloud(540, 286, 0.86)),
      );
      p.cap(got.size === 4 ? "破案了！早上八點，小花貓在餐桌上吃了蛋糕，因為牠的碗是空的" : last >= 0 ? `「${Q[last][1]}」${Q[last][2]}` : "蛋糕不見了！用下面的字問問題，把雲撥開");
    };
    Q.forEach((q, i) => {
      const b = toggle(p.ctl, q[0], false, () => {
        b.setAttribute("aria-pressed", "true");
        got.add(i);
        show(i);
        talk(`${q[1]}${q[2]}`);
      });
    });
    btn(p.ctl, "再來一次", () => {
      got.clear();
      p.ctl.querySelectorAll(".sc-tog").forEach((b) => b.setAttribute("aria-pressed", "false"));
      show();
    });
    show();
  };

  // ---------- 先穿襪子還是先穿鞋子：照你按的順序穿上去 ----------
  S.dressing = (root) => {
    const p = frame(root, 640, 340, "一隻腳，照你選的順序穿襪子和鞋子");
    const A = ["穿襪子", "穿鞋子", "綁鞋帶", "踩水坑"];
    let done = [];
    const foot = "M252 -10V178Q252 250 312 254L466 260Q512 260 508 228Q500 202 456 196L384 186Q336 176 336 140V-10Z";
    const sock = (big) => `<g transform="${big ? "translate(-64 -30) scale(1.2)" : ""}"><path d="M246 52V180Q246 260 312 264L470 270Q522 270 518 228Q508 196 460 188L388 178Q344 168 344 138V52Z" fill="${RED}" ${LINE}/><path d="M246 52h98v26h-98z" fill="${PAPER}" ${LINE}/><path d="M248 104h96M248 126h97M247 148h98" stroke="${SUN}" stroke-width="9"/></g>`;
    const shoe = () => `<path d="M238 156Q234 236 242 264Q246 288 284 288H498Q548 288 544 246Q538 206 470 192L424 180Q398 204 372 182Q350 164 350 142Q330 158 298 158Q264 160 238 156Z" fill="${SKY}" ${LINE}/><path d="M240 270H545v16q0 14-14 14H256q-15 0-16-14z" fill="${PAPER}" ${LINE}/><path d="M492 200Q472 226 486 268" fill="none" ${LINE}/>`;
    const lace = (bare) => (bare ? `<g fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"><path d="M250 206q46 22 96-6M252 224q50 20 104-8"/><path d="M300 214q-30-34-4-32t4 32q26-36 34-24t-34 24l-20 24M300 214l24 22"/></g>` : `<g fill="none" stroke="${PAPER}" stroke-width="7" stroke-linecap="round"><path d="M388 196l44-6M396 212l48-8M408 228l48-10"/><path d="M412 190q-34-30-10-30t10 30q24-32 34-20t-34 20l-16 24M412 190l26 18"/></g>`);
    const wet = () => `<ellipse cx="380" cy="314" rx="240" ry="20" fill="${WATER}" stroke="${SKY}" stroke-width="4"/>${[[170, 276, -24], [208, 252, -10], [560, 262, 12], [604, 286, 30]].map(([x, y, a]) => `<path d="M${x} ${y}q-9 14 0 20q9-6 0-20z" fill="${WATER}" stroke="${SKY}" stroke-width="3" transform="rotate(${a} ${x} ${y})"/>`).join("")}`;
    const say = () => {
      const [a, b, c] = [done.indexOf(0), done.indexOf(1), done.indexOf(2)];
      const step = done[done.length - 1];
      if (!done.length) return "先做哪一件？照你想的順序按按看";
      if (step === 0 && b >= 0) return "咦，襪子套在鞋子外面了！";
      if (step === 2 && b < 0) return "鞋帶綁在腳上了，鞋子等一下怎麼穿？";
      if (step === 1 && c >= 0) return "鞋帶已經綁在腳上，穿進去好不舒服";
      if (step === 3 && b < 0) return "沒有穿鞋子就踩水坑，腳全濕了！";
      if (step === 3 && done.length < 4) return "踩完水坑才想到，還有事情沒做";
      if (done.length === 4) return `先${A[done[0]]}，再${A[done[1]]}，然後${A[done[2]]}，最後${A[done[3]]}。${done.join("") === "0123" ? "順序剛剛好！" : "好像怪怪的，換個順序試試看"}`;
      return `${["先", "再", "然後", "最後"][done.length - 1]}${A[step]}`.replace("先穿鞋子", "先穿鞋子？襪子還在旁邊呢").replace(/^再穿襪子$/, "再穿襪子");
    };
    const bs = [];
    const show = () => {
      const shoeAt = done.indexOf(1);
      const layer = done.map((x) => (x === 0 ? sock(shoeAt >= 0 && done.indexOf(0) > shoeAt) : x === 1 ? shoe() : x === 2 ? lace(!(shoeAt >= 0 && shoeAt < done.indexOf(2))) : ""));
      p.draw(`<path d="M0 0H640V270H0z" fill="#e9f1e0"/><path d="M0 270H640V340H0z" fill="#d8cba8"/>${done.includes(3) ? wet() : ""}<path d="${foot}" fill="#f2c9a5" ${LINE}/><path d="M478 210q8 8 2 18M494 218q6 6 1 14" fill="none" ${LINE}/>${layer.join("")}<path d="M236 -10H352V30H236z" fill="#7b9cc4" ${LINE}/>` +
        // 還沒穿的放在旁邊
        `<g opacity="${done.includes(0) ? 0 : 1}" transform="translate(44 40) scale(0.34)">${sock()}</g><g opacity="${done.includes(1) ? 0 : 1}" transform="translate(24 96) scale(0.36)">${shoe()}</g>`);
      p.cap(say());
      bs.forEach((b, i) => (b.disabled = done.includes(i)));
    };
    A.forEach((n, i) => bs.push(btn(p.ctl, n, () => (done.push(i), show()))));
    btn(p.ctl, "脫掉重來", () => ((done = []), show()));
    show();
  };

  // ---------- 疊字：說兩次，畫面就更清楚 ----------
  S.double = (root) => {
    const p = frame(root, 640, 330, "疊字讓畫面更清楚");
    const M = [
      ["山很高", "高高的山", (k) => { const h = 90 + 170 * k; return `<path d="M0 0H640V330H0z" fill="#dcebf2"/><path d="M${320 - h * 1.15} 280L320 ${280 - h}L${320 + h * 1.15} 280z" fill="#7f9a6a" ${LINE}/><path d="M${320 - h * 0.3} ${280 - h * 0.74}L320 ${280 - h}L${320 + h * 0.3} ${280 - h * 0.74}l${-h * 0.13} ${h * 0.09}l${-h * 0.17} ${-h * 0.08}l${-h * 0.15} ${h * 0.09}z" fill="${PAPER}" ${LINE}/><path d="M0 280H640V330H0z" fill="#cde3b3"/><path d="M0 280H640" ${LINE}/>${k > 0.6 ? `<g opacity="${f((k - 0.6) * 2.5)}"><path d="M150 120a18 18 0 0 1 4-36a28 28 0 0 1 52-6a20 20 0 0 1 28 24a14 14 0 0 1-6 18z" fill="${PAPER}" ${LINE}/><path d="M420 104a14 14 0 0 1 4-28a22 22 0 0 1 42-5a16 16 0 0 1 22 20a11 11 0 0 1-5 13z" fill="${PAPER}" ${LINE}/></g>` : ""}${K("house", 90, 236, 52)}`; }],
      ["月亮很圓", "圓圓的月亮", (k) => { const r = 40 + 62 * k; return `<path d="M0 0H640V330H0z" fill="#16314f"/>${[[60, 50], [130, 110], [210, 40], [470, 60], [560, 120], [600, 40], [90, 190], [540, 200]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff6d8"/>`).join("")}<circle cx="320" cy="142" r="${f(r + 34 * k)}" fill="${SUN}" opacity="0.18"/><circle cx="320" cy="142" r="${f(r)}" fill="#fbe7a1" ${LINE}/>${[[-0.3, -0.25, 0.16], [0.28, 0.1, 0.2], [-0.1, 0.42, 0.12]].map(([a, b, c]) => `<circle cx="${f(320 + a * r)}" cy="${f(142 + b * r)}" r="${f(c * r)}" fill="#ecd07a"/>`).join("")}<path d="M0 286q160-34 320-10t320-6V330H0z" fill="#22483d" ${LINE}/>`; }],
      ["草地很綠", "綠油油的草地", (k) => { const n = Math.round(14 + 60 * k); return `<path d="M0 0H640V330H0z" fill="#e6f2ec"/><path d="M0 200Q320 160 640 200V330H0z" fill="rgb(${Math.round(188 - 86 * k)} ${Math.round(206 - 30 * k)} ${Math.round(150 - 70 * k)})" ${LINE}/>${Array.from({ length: n }, (_, i) => { const x = (i * 97) % 640, y = 214 + ((i * 53) % 108); return `<path d="M${x} ${y}q-3-${f(12 + 10 * k)}-9-${f(16 + 14 * k)}M${x} ${y}q2-${f(14 + 12 * k)} 8-${f(18 + 14 * k)}" stroke="#3d7a3f" stroke-width="4" fill="none" stroke-linecap="round"/>`; }).join("")}${K("sun", 520, 24, 74)}${K("ewe", 120, 196, 78)}`; }],
      ["星星很亮", "亮晶晶的星星", (k) => { const n = Math.round(4 + 22 * k); return `<path d="M0 0H640V330H0z" fill="#12263f"/>${Array.from({ length: n }, (_, i) => { const x = 40 + ((i * 173) % 570), y = 28 + ((i * 89) % 210), r = (i % 3 ? 8 : 15) * (0.7 + 0.6 * k); return `<path d="M${x} ${f(y - r)}L${f(x + r * 0.26)} ${f(y - r * 0.26)} ${f(x + r)} ${y} ${f(x + r * 0.26)} ${f(y + r * 0.26)} ${x} ${f(y + r)} ${f(x - r * 0.26)} ${f(y + r * 0.26)} ${f(x - r)} ${y} ${f(x - r * 0.26)} ${f(y - r * 0.26)}z" fill="${i % 4 ? "#fff2c4" : SUN}"/>`; }).join("")}<path d="M0 290L90 250 170 286 300 236 420 288 520 252 640 290V330H0z" fill="#0b1a2c"/>`; }],
    ];
    let i = 0, k = 0, stop = () => {}, t = null;
    const go = (to) => {
      stop();
      const from = k;
      stop = tween(p.svg, 620, (t) => {
        k = from + (to - from) * ease(t);
        p.draw(M[i][2](k));
      });
      p.cap(to ? `「${M[i][1]}」：說兩次，樣子更清楚` : `「${M[i][0]}」`);
    };
    seg(p.ctl, ["高", "圓", "綠", "亮"], (n) => {
      i = n;
      k = 0;
      if (t) t.setAttribute("aria-pressed", "false");
      go(0);
    }, 0, "選一個字");
    t = toggle(p.ctl, "變成疊字", false, (v) => {
      go(v ? 1 : 0);
      talk(v ? M[i][1] : M[i][0]);
    });
  };

  // ---------- 同音字：一個聲音，好幾個字 ----------
  S.samesound = (root, sets) => {
    const p = plain(root);
    const PIC = { 圓: "full-moon", 園: "playground-slide", 員: "person-running", 原: "horse-face", 坐: "chair", 做: "pencil", 座: "couch-and-lamp", 作: "open-book", 生: "student", 聲: "ear", 升: "up-arrow" };
    let set = 0;
    const show = (i) => {
      const [z, list] = sets[set];
      const x = list[i];
      p.body.innerHTML = `<div class="sc-same"><button type="button" class="sc-same-z" aria-label="聽聽看">${ic("speaker")}<b>${E(z)}</b></button><div class="sc-same-list">${list.map((w, k) => `<button type="button" aria-pressed="${k === i}">${E(w[0])}</button>`).join("")}</div><div class="sc-same-card">${L.KidPics && PIC[x[0]] ? L.KidPics.svg(PIC[x[0]], { ink: 1.5 }) : ""}<span><b>${E(x[1]).replace(E(x[0]), `<mark>${E(x[0])}</mark>`)}</b><small>${E(x[2])}</small></span></div></div>`;
      p.body.querySelector(".sc-same-z").onclick = () => talk(list.map((w) => w[1]).join("，"));
      p.body.querySelectorAll(".sc-same-list button").forEach((b, k) => (b.onclick = () => (show(k), p.body.querySelectorAll(".sc-same-list button")[k].focus({ preventScroll: true }), talk(list[k][1]))));
      p.cap(`念起來都是「${z}」，寫起來不一樣：${x[1]}的「${x[0]}」，${x[2]}`);
    };
    seg(p.ctl, sets.map((x) => x[0]), (i) => ((set = i), show(0)), 0, "換一個聲音");
  };

  // ---------- 日記：全部都寫，還是只寫一件事 ----------
  S.diary = (root) => {
    const p = plain(root);
    const now = new Date();
    const W = [["sun", "晴天"], ["cloud", "陰天"], ["cloud-with-rain", "雨天"]];
    const ONE = [["下課的時候，一隻小貓跑進教室。", "看到的"], ["「喵——」牠叫得好小聲。", "聽到的"], ["大家都坐著不動，怕嚇到牠。", "做的事"], ["牠走了以後，我有一點捨不得。", "感覺"]];
    const ALL = ["我起床。", "我刷牙。", "我吃早餐。", "我上學。", "我上國語課。", "有一隻貓。", "我吃午餐。", "我放學。", "我寫功課。", "我睡覺。"];
    let one = true, w = 0;
    const show = (tag = -1) => {
      p.body.innerHTML = `<div class="sc-diary"><p class="sc-diary-top"><b>${now.getMonth() + 1} 月 ${now.getDate()} 日　星期${"日一二三四五六"[now.getDay()]}</b><span>${W.map(([k, n], i) => `<button type="button" aria-pressed="${i === w}" aria-label="${n}">${L.KidPics ? L.KidPics.svg(k) : n}</button>`).join("")}</span></p><p class="sc-diary-in${one ? "" : " is-all"}">${(one ? ONE.map(([t, n], i) => `<button type="button" aria-pressed="${i === tag}">${E(t)}${i === tag ? `<i>${E(n)}</i>` : ""}</button>`) : ALL.map((t) => `<span>${E(t)}</span>`)).join("")}</p></div>`;
      p.body.querySelectorAll(".sc-diary-top button").forEach((b, i) => (b.onclick = () => ((w = i), show(tag))));
      if (one) p.body.querySelectorAll(".sc-diary-in button").forEach((b, i) => (b.onclick = () => show(i)));
      p.cap(one ? (tag >= 0 ? `這一句寫的是${ONE[tag][1]}${tag < 3 ? "" : "，日記就更像你的了"}` : `今天是${W[w][1]}。點一句看看，它寫的是看到的、聽到的，還是感覺？`) : "十件事，每件只有一句。看完以後，你記得哪一件？");
    };
    seg(p.ctl, ["只寫一件事", "全部都寫"], (i) => ((one = i === 0), show()), 0, "兩種寫法");
  };

  // ---------- 吹泡泡：框是什麼形狀，泡泡都是圓的 ----------
  S.bubble = (root) => {
    root.innerHTML = `<div class="sc-stage sc-canvas"><canvas width="1280" height="720" role="img" aria-label="用不同形狀的框吹泡泡"></canvas></div><p class="sc-cap" role="status"></p><div class="sc-ctl"></div>`;
    const cv = root.querySelector("canvas"), x = cv.getContext("2d"), cap = (t) => (root.querySelector(".sc-cap").textContent = t), ctl = root.querySelector(".sc-ctl");
    const W = 640, H = 360, at = [150, 196];
    let shape = 0, blow = 0, hard = false, list = [], bits = [], run = null, made = 0;
    const path = (k, r) => {
      x.beginPath();
      if (k === 0) x.arc(0, 0, r, 0, 7);
      else {
        const n = k === 1 ? 4 : 10;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + (k === 1 ? Math.PI / 4 : -Math.PI / 2), q = k === 1 ? r * 1.18 : i % 2 ? r * 0.5 : r * 1.15;
          x[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q);
        }
        x.closePath();
      }
    };
    // 泡泡膜的顏色：薄薄的一層，角度不同就看到不同的顏色
    const film = (r, t, a = 1) => {
      const g0 = x.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r);
      g0.addColorStop(0, `rgba(255,255,255,${0.05 * a})`);
      g0.addColorStop(0.72, `rgba(210,236,246,${0.14 * a})`);
      g0.addColorStop(1, `rgba(255,255,255,${0.5 * a})`);
      x.fillStyle = g0;
      x.fill();
      x.save();
      x.clip();
      for (let i = 0; i < 26; i++) {
        const b = (i / 26) * Math.PI * 2;
        x.strokeStyle = `hsla(${(b * 57.3 * 2 + t * 46) % 360},85%,66%,${0.55 * a})`;
        x.lineWidth = r * 0.17;
        x.beginPath();
        x.arc(0, 0, r * (0.94 + 0.03 * Math.sin(b * 3 + t)), b, b + 0.27);
        x.stroke();
      }
      x.fillStyle = `rgba(255,255,255,${0.85 * a})`;
      x.beginPath();
      x.ellipse(-r * 0.42, -r * 0.48, r * 0.19, r * 0.1, -0.7, 0, 7);
      x.fill();
      x.beginPath();
      x.ellipse(r * 0.46, r * 0.5, r * 0.08, r * 0.045, -0.7, 0, 7);
      x.fill();
      x.restore();
    };
    const free = (r, v, dy = 0) => list.push({ x: at[0] + 40 + r, y: at[1] + dy, r, vx: 26 + v * 34 * Math.random() + 14, vy: -9 - Math.random() * 14 + dy * 0.2, t: Math.random() * 9, life: 5 + Math.random() * 5 });
    const pop = (b) => {
      for (let i = 0; i < 12; i++) bits.push({ x: b.x + Math.cos(i * 0.524) * b.r, y: b.y + Math.sin(i * 0.524) * b.r, vx: Math.cos(i * 0.524) * 40, vy: Math.sin(i * 0.524) * 40, a: 1 });
    };
    const paint = (t) => {
      x.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
      const sky = x.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#9ccbe3");
      sky.addColorStop(1, "#dff0ee");
      x.fillStyle = sky;
      x.fillRect(0, 0, W, H);
      x.fillStyle = "#b9d79a";
      x.strokeStyle = INK;
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(-5, 318);
      x.quadraticCurveTo(320, 286, 645, 318);
      x.lineTo(645, 365);
      x.lineTo(-5, 365);
      x.closePath();
      x.fill();
      x.stroke();
      // 框和手柄
      x.save();
      x.translate(at[0], at[1]);
      x.lineCap = "round";
      x.lineJoin = "round";
      x.lineWidth = 17;
      x.strokeStyle = INK;
      x.beginPath();
      x.moveTo(0, 44);
      x.lineTo(-24, 178);
      x.stroke();
      x.lineWidth = 9;
      x.strokeStyle = SUN;
      x.stroke();
      path(shape, 40);
      film(46, t, 0.8);
      path(shape, 40);
      x.lineWidth = 15;
      x.strokeStyle = INK;
      x.stroke();
      x.lineWidth = 8;
      x.strokeStyle = SUN;
      x.stroke();
      // 正在吹：膜往前鼓出去，越來越圓
      if (blow > 0 && !hard) {
        const r = 14 + 46 * Math.min(1, blow / 1.9);
        x.save();
        x.translate(r * 0.86, 0);
        x.beginPath();
        x.ellipse(0, 0, r, r * (0.92 + 0.05 * Math.sin(t * 9)), 0, 0, 7);
        film(r, t);
        x.restore();
      }
      if (blow > 0) {
        x.strokeStyle = "rgba(255,255,255,.9)";
        x.lineWidth = 5;
        for (const d of [-16, 0, 16]) {
          const s = ((t * (hard ? 3 : 1.2) + d) % 1) * 26;
          x.beginPath();
          x.moveTo(-118 + s, d);
          x.lineTo(-88 + s, d * 0.8);
          x.stroke();
        }
      }
      x.restore();
      for (const b of list) {
        x.save();
        x.translate(b.x, b.y);
        x.beginPath();
        x.ellipse(0, 0, b.r * (1 + 0.03 * Math.sin(b.t * 5)), b.r * (1 - 0.03 * Math.sin(b.t * 5)), 0, 0, 7);
        film(b.r, b.t);
        x.restore();
      }
      for (const d of bits) {
        x.fillStyle = `rgba(255,255,255,${d.a})`;
        x.beginPath();
        x.arc(d.x, d.y, 3, 0, 7);
        x.fill();
      }
    };
    const tick = (dt, t) => {
      if (blow > 0) {
        blow += dt;
        if (hard && blow > 0.05 && Math.random() < dt * 26) free(5 + Math.random() * 9, 3, (Math.random() - 0.5) * 40), made++;
        if (!hard && blow > 2.7) {
          pop({ x: at[0] + 52, y: at[1], r: 56 });
          blow = 0;
          cap("吹太久，膜破掉了。慢慢吹，看到大大的泡泡就放手");
        }
      }
      for (const b of list) {
        b.t += dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt + Math.sin(b.t * 2) * 0.12;
        b.vx *= 1 - 0.25 * dt;
        b.vx = Math.max(b.vx, 12);
      }
      const gone = list.filter((b) => b.t > b.life + 4 || b.x - b.r > W || b.y + b.r < 0);
      for (const b of gone) if (b.x - b.r <= W && b.y + b.r >= 0) pop(b);
      list = list.filter((b) => !gone.includes(b));
      for (const d of bits) (d.x += d.vx * dt), (d.y += d.vy * dt + 20 * dt), (d.a -= dt * 2.4);
      bits = bits.filter((d) => d.a > 0);
      paint(t);
      if (!blow && !list.length && !bits.length) return false;
    };
    const start = () => (run && run.on ? run : (run = loop(cv, tick)));
    const NAME = ["圓形", "方形", "星星形"];
    seg(ctl, NAME, (i) => ((shape = i), paint(0), cap(`${NAME[i]}的框。猜猜看，吹出來的泡泡是什麼形狀？`)), 0, "框的形狀");
    const hold = (name, h) => {
      const b = btn(ctl, name, () => {}, "primary");
      const on = (e) => {
        if (e.type === "keydown" && (e.repeat || !/^(Enter| )$/.test(e.key))) return;
        e.preventDefault();
        if (blow) return;
        if (list.length > 40) list = list.slice(-20);
        hard = h;
        blow = 0.01;
        made = 0;
        start();
      };
      const off = () => {
        if (!blow || hard !== h) return;
        if (!h) {
          const r = 14 + 46 * Math.min(1, blow / 1.9);
          if (blow > 0.18) free(r, 0.4), cap(`${NAME[shape]}的框，飛出去的泡泡還是圓的${r > 40 ? "。慢慢吹，泡泡好大！" : ""}`);
        } else cap("太用力了，變成好多小泡泡。也都是圓的！");
        blow = 0;
        start();
      };
      b.addEventListener("pointerdown", on);
      b.addEventListener("keydown", on);
      for (const k of ["pointerup", "pointerleave", "pointercancel", "keyup", "blur"]) b.addEventListener(k, off);
      b.style.touchAction = "none";
    };
    hold("按住，慢慢吹", false);
    hold("按住，用力吹", true);
    cv.addEventListener("pointerdown", (e) => {
      const q = cv.getBoundingClientRect(), px = ((e.clientX - q.left) / q.width) * W, py = ((e.clientY - q.top) / q.height) * H;
      const b = list.find((o) => Math.hypot(o.x - px, o.y - py) < o.r + 6);
      if (b) (list = list.filter((o) => o !== b)), pop(b), start();
    });
    paint(0);
    root.live = () => ({ list, bits, shape, blow, hard, puff: (r) => (free(r, 0.5), start()) }); // 立體畫面（js/unit-shows.js）看的
  };

  // ---------- 浮還是沉：先猜，再放下去 ----------
  S.float = (root) => {
    const p = frame(root, 640, 380, "水缸：把東西放進去，看它會浮還是沉");
    // [名字, 畫法(中心 0,0), 會不會浮, 高度的一半, 說明]
    const pic = (n, s) => () => K(n, -s / 2, -s / 2, s);
    const X = [
      ["石頭", pic("rock", 56), 0, 20, "石頭沉到水底"],
      ["木頭", pic("wood", 64), 1, 16, "木頭很重，還是浮起來"],
      ["鐵釘", () => `<path d="M-4-26h8l-1 44-3 10-3-10z" fill="#9aa5a8" ${LINE}/><path d="M-13-32h26v8h-26z" fill="#b8c2c4" ${LINE}/>`, 0, 28, "鐵釘很輕，卻沉下去"],
      ["空瓶子", () => `<path d="M-11-38h22v12q16 8 16 24v32q0 8-8 8h-38q-8 0-8-8V-2q0-16 16-24z" fill="#d7eef5" fill-opacity="0.85" ${LINE}/><path d="M-13-46h26v10h-26z" fill="${RED}" ${LINE}/>`, 1, 30, "瓶子裡都是空氣，浮在水上"],
      ["橘子", pic("tangerine", 52), 1, 18, "橘子皮裡有空氣，像穿著救生衣"],
      ["剝皮的橘子", () => `<circle r="20" fill="#f4a03c" ${LINE}/><path d="M0-20V20M-18-9Q0 0-18 11M18-9Q0 0 18 11" fill="none" stroke="#c9731f" stroke-width="3"/>`, 0, 20, "脫掉有空氣的皮，就沉下去了"],
      ["黏土球", () => `<circle r="22" fill="#c66a4e" ${LINE}/><path d="M-10-8q6-6 12-4" fill="none" stroke="#e79a80" stroke-width="5" stroke-linecap="round"/>`, 0, 22, "搓成球，沉到水底"],
      ["黏土船", () => `<path d="M-40-14H40L28 14Q24 20 14 20H-14Q-24 20-28 14z" fill="#c66a4e" ${LINE}/><ellipse cy="-14" rx="40" ry="9" fill="#8e412c" ${LINE}/>`, 1, 12, "一樣的黏土，捏成船就浮起來了"],
    ];
    const TOP = 126, FLOOR = 340;
    let held = 0, into = [], busy = false;
    const still0 = () =>
      `<path d="M0 0H640V380H0z" fill="#efe6cf"/><path d="M40 60V346Q40 362 56 362H584Q600 362 600 346V60" fill="#e4f1f4" ${LINE}/><path d="M42 ${TOP}H598V346Q598 360 584 360H56Q42 360 42 346z" fill="${WATER}" fill-opacity="0.72"/><path d="M42 ${TOP}q35-10 70 0t70 0 70 0 70 0 70 0 70 0 66 0 70 0" fill="none" stroke="${SKY}" stroke-width="4"/>`;
    const place = (i, n, k = 1) => {
      const it = X[i], x = 96 + n * 64;
      const end = it[2] ? TOP + it[3] * 0.25 : FLOOR - it[3] + 12;
      return { x, end, y: 20 + (end - 20) * k, svg: (y, a = 0) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})">${it[1]()}</g>` };
    };
    const draw = (mov = "") => p.draw(still0() + into.map(({ i, n }) => { const q = place(i, n); return q.svg(q.end); }).join("") + mov + `<path d="M56 74V336" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity="0.7"/>`);
    const drop = (guess) => {
      if (busy) return;
      if (into.length >= 8) into = [];
      const i = held, it = X[i], n = into.length, q = place(i, n);
      busy = true;
      p.cap(`你猜${guess ? "會浮" : "會沉"}……`);
      const T1 = 0.32;
      tween(p.svg, it[2] ? 1700 : 1900, (k) => {
        let y, a = 0, extra = "";
        if (k < T1) y = 20 + (TOP - 20) * Math.pow(k / T1, 2);
        else {
          const u = (k - T1) / (1 - T1);
          if (it[2]) y = q.end + Math.exp(-3.4 * u) * 74 * Math.sin(u * 13) , (a = Math.exp(-3 * u) * 14 * Math.sin(u * 15));
          else (y = TOP + (q.end - TOP) * (1 - Math.pow(1 - u, 1.35))), (a = Math.sin(u * 8) * 7 * (1 - u));
          const s = Math.max(0, 1 - u * 1.9);
          if (s > 0) extra = `<g stroke="${SKY}" stroke-width="4" fill="none" opacity="${f(s)}"><path d="M${q.x - 20 - 26 * (1 - s)} ${TOP - 6}q-4-${f(30 * s)} -14-${f(34 * s)}M${q.x + 20 + 26 * (1 - s)} ${TOP - 6}q4-${f(30 * s)} 14-${f(34 * s)}M${q.x} ${TOP - 6}v-${f(40 * s)}"/></g>`;
          if (!it[2]) extra += [0, 1, 2].map((b) => `<circle cx="${q.x + (b - 1) * 11}" cy="${f(Math.max(TOP + 8, y - 26 - b * 20 - u * 40))}" r="${4 + b}" fill="#fff" opacity="${f(0.8 * (1 - u))}"/>`).join("");
        }
        draw(q.svg(y, a) + extra);
      }, () => {
        into.push({ i, n });
        busy = false;
        draw();
        p.cap(`${Boolean(it[2]) === guess ? "猜對了！" : "和你猜的不一樣！"}${it[4]}`);
        pickOne((X.findIndex((_, k) => k > i && !into.some((o) => o.i === k)) + X.length + 1) % (X.length + 1) || 0);
      });
    };
    let bs = [];
    const chips = el('<div class="sc-seg" role="group" aria-label="選一樣東西"></div>');
    const pickOne = (i) => {
      held = Math.max(0, Math.min(X.length - 1, i));
      bs.forEach((b, k) => b.setAttribute("aria-pressed", String(k === held)));
      ask.textContent = `${X[held][0]}放進水裡，會怎麼樣？`;
    };
    X.forEach((it, i) => {
      const b = el(`<button type="button" aria-pressed="false">${E(it[0])}</button>`);
      b.onclick = () => pickOne(i);
      chips.append(b);
      bs.push(b);
    });
    p.ctl.append(chips);
    const row = el('<div class="sc-guess"><b></b></div>'), ask = row.firstElementChild;
    p.ctl.append(row);
    btn(row, "我猜會浮", () => drop(true));
    btn(row, "我猜會沉", () => drop(false));
    pickOne(0);
    draw();
    p.cap("選一樣東西，先猜猜看，再放下去");
  };

  // ---------- 垃圾的旅行：丟了以後去哪裡 ----------
  S.journey = (root) => {
    const p = frame(root, 640, 300, "東西丟掉以後的旅行");
    const bottle = (x, y, s, flat = 1) => `<g transform="translate(${x} ${y}) scale(${s} ${s * flat})"><path d="M-11-38h22v12q16 8 16 24v32q0 8-8 8h-38q-8 0-8-8V-2q0-16 16-24z" fill="#cfeaf3" ${LINE}/><path d="M-27 2h54v18h-54z" fill="#6bb0d6"/><path d="M-13-46h26v10h-26z" fill="${RED}" ${LINE}/></g>`;
    const at = (n) => 82 + n * 159;
    const J = [
      ["寶特瓶", "資源回收", [["倒乾淨、壓扁", (x) => bottle(x, 142, 1, 0.66)], ["回收車載走", (x) => K("delivery-truck", x - 46, 86, 92)], ["洗乾淨、切碎，抽成絲", (x) => `<circle cx="${x}" cy="132" r="40" fill="#dfeef2" ${LINE}/><path d="M${x - 40} 132q20-26 40 0t40 0M${x - 38} 118q19-22 38 0t38 0M${x - 38} 146q19-22 38 0t38 0" fill="none" stroke="#6bb0d6" stroke-width="5"/>`], ["織成新衣服", (x) => K("t-shirt", x - 46, 86, 92)]]],
      ["舊報紙", "資源回收", [["綁成一疊", (x) => K("newspaper", x - 42, 90, 84)], ["回收車載走", (x) => K("delivery-truck", x - 46, 86, 92)], ["泡在水裡，打成紙漿", (x) => `<path d="M${x - 44} 100H${x + 44}L${x + 34} 172H${x - 34}z" fill="#9aa5a8" ${LINE}/><ellipse cx="${x}" cy="100" rx="44" ry="13" fill="#efe9da" ${LINE}/><path d="M${x + 6} 98L${x + 34} 60" stroke="#b98354" stroke-width="10" stroke-linecap="round"/>`], ["變成新的紙", (x) => K("notebook", x - 42, 88, 84)]]],
      ["香蕉皮", "廚餘", [["把水瀝乾", (x) => `<path d="M${x - 40} 122q18-40 40-40t40 40q-14-10-24 2-8-10-16 0-8-10-16 0-10-12-24-2z" fill="${SUN}" ${LINE}/>${[-20, 0, 20].map((d) => `<path d="M${x + d} 140q-6 10 0 14q6-4 0-14z" fill="${WATER}" stroke="${SKY}" stroke-width="3"/>`).join("")}`], ["倒進廚餘桶", (x) => `<path d="M${x - 36} 96H${x + 36}L${x + 28} 174H${x - 28}z" fill="${LEAF}" ${LINE}/><path d="M${x - 42} 84H${x + 42}v14H${x - 42}z" fill="#79ad6c" ${LINE}/>${T(x, 146, "廚餘", 24, 'fill="#fff"')}`], ["變成肥料", (x) => `<path d="M${x - 50} 172q50-96 100 0z" fill="#7d5632" ${LINE}/>${[[-16, -14], [10, -30], [22, -8], [-4, -44]].map(([a, b]) => `<circle cx="${x + a}" cy="${164 + b}" r="5" fill="#a9784a"/>`).join("")}`], ["幫花長大", (x) => K("potted-plant", x - 42, 86, 84)]]],
      ["用過的衛生紙", "一般垃圾", [["丟進垃圾桶", (x) => K("wastebasket", x - 42, 90, 84)], ["垃圾車載走", (x) => `${K("delivery-truck", x - 46, 86, 92)}`], ["送到焚化爐燒掉", (x) => `${K("factory", x - 46, 82, 92)}`], ["只剩下灰，不能再用了", (x) => `<path d="M${x - 44} 172q14-34 40-32 34-4 48 32z" fill="#a7a59d" ${LINE}/><path d="M${x - 8} 132q-12-18 2-34t2-34" fill="none" stroke="#a7a59d" stroke-width="6" stroke-linecap="round"/>`]]],
    ];
    let i = 0, n = 0, go = null;
    const show = () => {
      const [name, kind, st] = J[i];
      p.draw(`<path d="M0 0H640V300H0z" fill="#e6f0dc"/><path d="M0 196H640V250H0z" fill="#efe4c8" ${LINE}/><path d="M0 223H640" stroke="${RED}" stroke-width="4" stroke-dasharray="17 17" opacity="0.6"/>${st.map(([t, art], k) => `<g opacity="${k <= n ? 1 : 0.13}">${art(at(k))}</g><circle cx="${at(k)}" cy="223" r="19" fill="${k < n ? "#2f7a78" : k === n ? SUN : PAPER}" ${LINE}/>${T(at(k), 231, String(k + 1), 22, k < n ? 'fill="#fff"' : "")}`).join("")}${T(320, 38, `${name}：${kind}`, 27)}`);
      p.cap(`${n + 1}. ${st[n][0]}${n === 3 ? (i === 3 ? "。所以垃圾越少越好" : "，又可以用了！") : ""}`);
      go.disabled = n === 3;
    };
    seg(p.ctl, J.map((x) => x[0]), (k) => {
      i = k;
      n = 0;
      if (go) show();
    }, 0, "選一樣東西");
    go = btn(p.ctl, "下一站", () => (n++, show()), "primary");
    show();
  };

  // ---------- 心情：身體有什麼感覺，慢慢呼吸 ----------
  S.mood = (root) => {
    const p = frame(root, 640, 360, "說說的心情");
    // [名字, 臉的顏色, 眉毛斜多少, 嘴巴彎多少, 身體的感覺]
    const M = [
      ["開心", "#fff3c9", -6, 26, "身體輕輕的，好想跳起來"],
      ["生氣", "#f6b7a2", 18, -18, "臉熱熱的，心跳好快，手握得緊緊的"],
      ["難過", "#cfe0ec", -14, -20, "眼睛濕濕的，胸口悶悶的，不想說話"],
      ["緊張", "#e6f0dc", -10, -8, "手心流汗，肚子怪怪的，心跳很快"],
      ["害怕", "#e3dcee", -16, -14, "身體縮起來，手腳冷冷的，想躲起來"],
    ];
    let i = 0, k = 1, breath = null, t0 = 0, run = null;
    const mix = (a, b, t) => "#" + [1, 3, 5].map((o) => Math.round(parseInt(a.slice(o, o + 2), 16) * (1 - t) + parseInt(b.slice(o, o + 2), 16) * t).toString(16).padStart(2, "0")).join("");
    const face = (s, t) => {
      const m = M[i], calm = i === 0 ? 1 : k, col = mix("#fffdf4", m[1], calm);
      const brow = m[2] * calm, bend = 10 + (m[3] - 10) * calm, shake = i === 4 && calm > 0.4 && !still() ? Math.sin(t * 40) * 2.4 * calm : 0;
      const beat = (i === 1 || i === 3) && calm > 0.2 ? 1 + 0.12 * calm * Math.abs(Math.sin(t * 5)) : 1;
      return `<g transform="translate(${f(320 + shake)} 168) scale(${f(s)})"><path d="M-150-6Q-154-112-20-118Q138-122 146-10Q148 86 10 92L-40 94-92 136-84 88Q-146 74-150-6z" fill="${col}" ${LINE} stroke-width="5"/>` +
        `<g stroke="${INK}" stroke-width="8" stroke-linecap="round" fill="none"><path d="M${-78} ${f(-52 - brow * 0.5)}L${-36} ${f(-52 + brow * 0.7)}M${36} ${f(-52 + brow * 0.7)}L${78} ${f(-52 - brow * 0.5)}"/><path d="M-34 ${f(40 - bend * 0.4)}Q0 ${f(40 + bend)} 34 ${f(40 - bend * 0.4)}"/></g><ellipse cx="-54" cy="-20" rx="10" ry="${i === 4 ? 15 : 12}" fill="${INK}"/><ellipse cx="54" cy="-20" rx="10" ry="${i === 4 ? 15 : 12}" fill="${INK}"/><circle cx="-50" cy="-25" r="3.6" fill="#fff"/><circle cx="58" cy="-25" r="3.6" fill="#fff"/><ellipse cx="-92" cy="14" rx="20" ry="11" fill="${RED}" opacity="${f(0.25 + (i === 1 ? 0.5 * calm : 0))}"/><ellipse cx="92" cy="14" rx="20" ry="11" fill="${RED}" opacity="${f(0.25 + (i === 1 ? 0.5 * calm : 0))}"/>` +
        (i === 1 ? `<g stroke="${RED}" stroke-width="8" stroke-linecap="round" fill="none" opacity="${f(calm)}"><path d="M-120-120q-14-14-2-30M124-124q14-14 2-30M-96-138q-10-16 4-28"/></g>` : "") +
        (i === 2 ? `<path d="M-54 2q-13 24 0 31q13-7 0-31z" fill="${WATER}" stroke="${SKY}" stroke-width="4" opacity="${f(calm)}"/>` : "") +
        (i === 3 ? `<g fill="${WATER}" stroke="${SKY}" stroke-width="4" opacity="${f(calm)}"><path d="M112-86q-12 20 0 27q12-7 0-27z"/><path d="M-112-80q-10 17 0 23q10-6 0-23z"/></g>` : "") +
        `</g><g transform="translate(560 70) scale(${f(beat)})"><path d="M0 26C-44-6-30-36-10-32Q-2-30 0-20 2-30 10-32C30-36 44-6 0 26z" fill="${RED}" ${LINE}/></g>${T(560, 122, calm > 0.5 && (i === 1 || i === 3) ? "跳得好快" : "慢慢地跳", 19)}`;
    };
    const paint = (s = 1, t = 0, extra = "") => p.draw(`<path d="M0 0H640V360H0z" fill="${mix("#eef4ee", M[i][1], 0.45)}"/>${extra}${face(s, t)}`);
    const live = () => {
      if (run && run.on) return;
      run = loop(p.svg, (dt, t) => {
        let s = 1, extra = "";
        if (breath) {
          const u = t - t0, one = 7, n = Math.floor(u / one), q = u % one;
          if (n >= 3) {
            breath = false;
            k = 0;
            p.cap("身體安靜下來了。現在可以用說的：「我覺得……因為……」");
          } else {
            const inn = q < 3, z = inn ? q / 3 : 1 - (q - 3) / 4;
            if (!still()) s = 0.86 + 0.2 * ease(z);
            k = Math.max(0, 1 - u / (one * 3));
            extra = `<circle cx="320" cy="168" r="${f(120 + 66 * z)}" fill="${PAPER}" opacity="0.5"/>`;
            p.cap(inn ? "慢慢吸氣……肚子鼓起來" : "慢慢吐氣……像吹蠟燭，輕輕地");
          }
        }
        paint(s, t, extra);
        if (still() && !breath) return false;
      });
    };
    seg(p.ctl, M.map((m) => m[0]), (n) => {
      i = n;
      k = 1;
      breath = null;
      paint();
      if (!still()) live();
      p.cap(`${M[n][0]}的時候：${M[n][4]}`);
    }, 0, "選一種心情");
    btn(p.ctl, "一起慢慢呼吸", () => {
      breath = true;
      if (run) run.stop();
      t0 = 0;
      k = i ? k || 1 : 1;
      run = null;
      live();
    }, "primary");
  };

  // ---------- 一天 24 小時：短針走兩圈 ----------
  S.dayclock = (root) => {
    const p = frame(root, 640, 340, "一天二十四小時");
    // [從幾點, 做什麼, 圖, 哪一種時間]
    const D = [[0, "睡覺", "person-in-bed", 0], [6.5, "起床，刷牙", "toothbrush", 1], [7, "吃早餐", "sandwich", 1], [7.5, "上學", "backpack", 2], [8, "上課", "school", 2], [12, "吃午餐", "fork-and-knife-with-plate", 1], [13, "上課", "open-book", 2], [16, "放學，吃點心", "banana", 1], [16.5, "寫功課", "pencil", 2], [17.5, "玩，運動", "soccer-ball", 3], [18.5, "吃晚餐", "steaming-bowl", 1], [19.5, "看書，玩", "puzzle-piece", 3], [20.5, "洗澡", "bathtub", 1], [21, "睡覺", "person-in-bed", 0]];
    const COL = ["#6f8fb8", "#efb9c4", "#cfe3b4", "#f7c93c"], KIND = ["睡覺", "吃飯、洗澡", "上學、功課", "自己的時間"];
    const arc = (a, b, r0, r1) => {
      const q = (h, r) => { const t = rad((h / 24) * 360 - 90); return `${f(478 + r * Math.cos(t))} ${f(168 + r * Math.sin(t))}`; };
      const big = b - a > 12 ? 1 : 0;
      return `M${q(a, r1)}A${r1} ${r1} 0 ${big} 1 ${q(b, r1)}L${q(b, r0)}A${r0} ${r0} 0 ${big} 0 ${q(a, r0)}z`;
    };
    range(p.ctl, { min: 0, max: 24, step: 0.5, value: 7, label: "幾點鐘", text: (v) => `${v === 0 || v === 24 ? "半夜" : v < 5 ? "半夜" : v < 11 ? "早上" : v < 13 ? "中午" : v < 18 ? "下午" : "晚上"} ${((Math.floor(v) + 11) % 12) + 1} 點${v % 1 ? "半" : ""}` }, (v) => {
      const h = v % 24, now = [...D].reverse().find((d) => d[0] <= h), at = rad((v / 24) * 360 - 90);
      const night = h < 5.5 || h >= 18.5;
      p.draw(
        `<path d="M0 0H320V340H0z" fill="${night ? "#1b3554" : h < 7 || h > 17 ? "#f6c9a0" : "#bfe0ec"}"/><path d="M320 0H640V340H320z" fill="#f7f1e0"/><path d="M320 0V340" ${LINE}/>` +
          `<circle cx="160" cy="168" r="126" fill="${PAPER}" ${LINE} stroke-width="6"/>${Array.from({ length: 12 }, (_, i) => T(160 + 98 * Math.sin(rad((i + 1) * 30)), 168 - 98 * Math.cos(rad((i + 1) * 30)) + 9, String(i + 1), 25)).join("")}${Array.from({ length: 60 }, (_, i) => (i % 5 ? `<path d="M160 50v6" stroke="${INK}" stroke-width="2" transform="rotate(${i * 6} 160 168)"/>` : "")).join("")}` +
          `<path d="M160 180V78" stroke="${SKY}" stroke-width="8" stroke-linecap="round" transform="rotate(${(v % 1) * 360} 160 168)"/><path d="M160 178V108" stroke="${RED}" stroke-width="12" stroke-linecap="round" transform="rotate(${f((v % 12) * 30)} 160 168)"/><circle cx="160" cy="168" r="10" fill="${INK}"/>` +
          D.map((d, i) => `<path d="${arc(d[0], i + 1 < D.length ? D[i + 1][0] : 24, 98, 132)}" fill="${COL[d[3]]}" stroke="${INK}" stroke-width="2.5"/>`).join("") +
          `<circle cx="478" cy="168" r="96" fill="${night ? "#24425f" : "#e4f1f4"}" ${LINE}/>${K(now[2], 430, 104, 96)}${T(478, 232, now[1], 24, night ? 'fill="#fff"' : "")}<g transform="translate(${f(478 + 115 * Math.cos(at))} ${f(168 + 115 * Math.sin(at))})"><circle r="15" fill="${RED}" ${LINE}/></g>${T(478, 26, "半夜 12 點", 17)}`,
      );
      p.cap(v === 24 ? "短針走了兩圈，新的一天開始了" : `${now[3] ? `${now[1]}，算在「${KIND[now[3]]}」裡` : "睡覺的時間"}。短針${v < 12 ? "正在走第一圈" : "走到第二圈了"}`);
    });
    p.ctl.append(el(`<p class="sc-key">${KIND.map((n, i) => `<span><i style="--c:${COL[i]}"></i>${E(n)}</span>`).join("")}</p>`));
  };

  // ---------- 蝸牛：灑水、太陽、碰觸角、給葉子 ----------
  S.snail = (root) => {
    const p = frame(root, 640, 340, "一隻蝸牛");
    let x = 150, out = 1, eye = 1, wet = 1, sun = false, leaf = 0, bite = 0, run = null, trail = [], shy = 0;
    const paint = (t = 0) => {
      const wob = still() ? 0 : Math.sin(t * 2.4) * 3 * out;
      const L0 = 108 * out, ex = x + 60 + L0;
      p.draw(
        `<path d="M0 0H640V230H0z" fill="${sun ? "#fbe6b6" : "#cfe3d9"}"/>${sun ? K("sun", 520, 14, 92) : `<g fill="#9db9b4">${K("cloud", 500, 16, 96)}</g>`}<path d="M0 230Q320 214 640 230V340H0z" fill="${wet > 0.5 ? "#8fae6d" : "#c9b98a"}" ${LINE}/>` +
          (wet > 0.5 && !sun ? Array.from({ length: 9 }, (_, i) => `<ellipse cx="${40 + i * 72}" cy="${312 - (i % 3) * 14}" rx="17" ry="4" fill="#cfe9ee"/>`).join("") : "") +
          (trail.length > 1 ? `<path d="M${trail.map((q) => `${f(q)} 262`).join("L")}" stroke="#f4fbff" stroke-width="13" stroke-linecap="round" opacity="0.85"/><path d="M${trail.map((q) => `${f(q)} 260`).join("L")}" stroke="#fff" stroke-width="4" stroke-dasharray="16 22" stroke-linecap="round"/>` : "") +
          (leaf ? `<g transform="translate(520 262)"><path d="M-58-6Q-20-66 72-34Q48 22-58-6z" fill="${LEAF}" ${LINE}/><path d="M-50-8Q0-22 58-30" fill="none" stroke="#2f5f2f" stroke-width="4"/>${Array.from({ length: bite }, (_, i) => `<circle cx="${-50 + (i % 4) * 15}" cy="${-22 - Math.floor(i / 4) * 14 + (i % 2) * 8}" r="13" fill="${wet > 0.5 ? "#8fae6d" : "#c9b98a"}"/>`).join("")}</g>` : "") +
          // 身體
          `<g><path d="M${f(x - 74 * out - 10)} 268Q${f(x - 30)} 238 ${f(x + 20)} 246Q${f(x + 40 + L0 * 0.4)} 250 ${f(x + 30 + L0 * 0.72)} ${f(212 + wob * 0.4)}Q${f(ex - 24)} ${f(188 + wob)} ${f(ex)} ${f(204 + wob)}Q${f(ex + 14)} ${f(222 + wob)} ${f(ex - 6)} ${f(240 + wob * 0.6)}Q${f(ex - 26)} 268 ${f(x + 30)} 270z" fill="#e9c9a0" ${LINE}/>` +
          (out > 0.5
            ? `<g ${LINE} fill="none"><path d="M${f(ex - 12)} ${f(200 + wob)}Q${f(ex - 12)} ${f(200 - 34 * eye)} ${f(ex - 20 + 6 * eye)} ${f(200 - 62 * eye)}M${f(ex + 2)} ${f(206 + wob)}Q${f(ex + 14)} ${f(204 - 34 * eye)} ${f(ex + 24)} ${f(206 - 56 * eye)}"/><path d="M${f(ex + 8)} ${f(222 + wob)}q14 0 ${f(20 * eye)} 6M${f(ex + 2)} ${f(230 + wob)}q12 4 ${f(16 * eye)} 12"/></g><circle cx="${f(ex - 20 + 6 * eye)}" cy="${f(198 - 62 * eye)}" r="9" fill="${INK}"/><circle cx="${f(ex + 24)}" cy="${f(204 - 56 * eye)}" r="9" fill="${INK}"/><circle cx="${f(ex - 17 + 6 * eye)}" cy="${f(195 - 62 * eye)}" r="3" fill="#fff"/><circle cx="${f(ex + 27)}" cy="${f(201 - 56 * eye)}" r="3" fill="#fff"/><path d="M${f(ex - 8)} ${f(232 + wob)}q8 6 14-1" fill="none" ${LINE}/>`
            : "") +
          // 殼
          `<g transform="translate(${f(x)} 196)"><circle r="68" fill="#b5683f" ${LINE} stroke-width="5"/><path d="M0 0a10 10 0 0 1 20 0a22 22 0 0 1-44 0a36 36 0 0 1 72 0a50 50 0 0 1-100 4" fill="none" stroke="#7a3f22" stroke-width="7" stroke-linecap="round"/><path d="M-44-34q14-18 34-20" fill="none" stroke="#e0a07a" stroke-width="7" stroke-linecap="round"/></g></g>`,
      );
    };
    const live = () => {
      if (run && run.on) return;
      run = loop(p.svg, (dt, t) => {
        shy = Math.max(0, shy - dt);
        const want = sun || wet < 0.5 ? 0 : 1, to = (a, b, s) => a + Math.max(-s * dt, Math.min(s * dt, b - a));
        out = to(out, want, 1.1);
        eye = to(eye, shy > 0 ? 0.12 : 1, shy > 0 ? 7 : 1.3);
        const goal = leaf && bite < 8 ? 330 : 420;
        if (out > 0.95 && !shy && x < goal) {
          x += 15 * dt;
          if (!trail.length || x - trail[trail.length - 1] > 5) trail.push(x - 70);
        }
        if (leaf && x >= 329 && out > 0.9 && !shy && Math.random() < dt * 1.5 && bite < 8) {
          bite++;
          p.cap(bite < 8 ? "蝸牛的嘴巴裡有很多小小的牙齒，慢慢地把葉子刮下來吃" : "吃飽了，葉子上留下一個一個洞");
        }
        paint(t);
        if (out === want && x >= goal && !shy && eye === 1 && (!leaf || bite >= 8)) return false;
      });
    };
    btn(p.ctl, "灑一點水", () => ((sun = false), (wet = 1), (x = x > 400 ? 150 : x), (trail = x === 150 ? [] : trail), p.cap("濕濕的，蝸牛伸出身體，慢慢往前爬，留下一條亮亮的路"), live()), "primary");
    btn(p.ctl, "出大太陽", () => ((sun = true), (wet = 0), p.cap("太乾、太熱了，蝸牛把身體縮進殼裡，才不會乾掉"), live()));
    btn(p.ctl, "用草輕輕碰觸角", () => (out < 0.5 ? p.cap("牠躲在殼裡，碰不到。先灑一點水吧") : ((shy = 1.5), p.cap("觸角一碰就縮回去，等一下再慢慢伸出來。看長的那一對，最上面就是眼睛"), live())));
    btn(p.ctl, "放一片葉子", () => ((leaf = 1), (bite = 0), (x = Math.min(x, 330)), p.cap("聞到葉子的味道了，牠要慢慢爬過去"), live()));
    paint();
    p.cap("下過雨了，蝸牛出來散步。試試看下面的按鈕");
    if (!still()) live();
  };

  // ---------- 穿衣服：按一下就穿上，也會念 ----------
  S.dress = (root) => {
    const p = frame(root, 640, 380, "幫小朋友穿衣服");
    const C = { red: "#e4483b", blue: "#4d8fca", yellow: "#f7c93c", green: "#6aa860" };
    const skin = "#f2c9a5";
    let on = new Set(["T-shirt", "pants"]), col = { "T-shirt": "yellow", pants: "blue", skirt: "red", jacket: "green", hat: "red", socks: "yellow", shoes: "blue" }, last = "T-shirt", cold = false;
    const many = (n) => /s$/.test(n);
    const G = {
      socks: (c) => `<path d="M266 296h36v44h-40zM338 296h36v44h-32z" fill="${c}" ${LINE}/>`,
      pants: (c) => `<path d="M256 216h128l8 104h-52l-12-66h-16l-12 66h-52z" fill="${c}" ${LINE}/>`,
      skirt: (c) => `<path d="M262 216h116l34 74q-92 26-184 0z" fill="${c}" ${LINE}/><path d="M290 222l-14 74M320 222v80M350 222l14 74" fill="none" ${LINE}/>`,
      "T-shirt": (c) => `<path d="M280 134q40 20 80 0l46 26-18 42-24-12v36H276v-36l-24 12-18-42z" fill="${c}" ${LINE}/>`,
      jacket: (c) => `<path d="M278 130q42 24 84 0l54 30-6 78-34-4-4-34v36H268v-36l-4 34-34 4-6-78z" fill="${c}" ${LINE}/><path d="M320 146v88" ${LINE}/><path d="M282 206h22M336 206h22" ${LINE}/>`,
      shoes: (c) => `<path d="M252 334h50v26h-66q2-22 16-26zM338 334h50q14 4 16 26h-66z" fill="${c}" ${LINE}/>`,
      hat: (c) => `<path d="M270 62q4-44 50-44t50 44z" fill="${c}" ${LINE}/><path d="M250 62h140q10 14-6 16H256q-16-2-6-16z" fill="${c}" ${LINE}/>`,
    };
    const body = `<path d="M270 226v112h30l8-96h24l8 96h30V226z" fill="${skin}" ${LINE}/><path d="M262 340h42v16h-52zM336 340h42l10 16h-52z" fill="${skin}" ${LINE}/><path d="M262 146l-28 86q-2 16 12 14l34-74M378 146l28 86q2 16-12 14l-34-74" fill="${skin}" ${LINE}/><path d="M276 132h88v100h-88z" fill="${PAPER}" ${LINE}/>`;
    const head = `<circle cx="320" cy="88" r="48" fill="${skin}" ${LINE}/><path d="M271 92q-6-56 49-56t49 56q-14-26-44-28t-54 28z" fill="#5b3a29" ${LINE}/><circle cx="303" cy="96" r="5" fill="${INK}"/><circle cx="337" cy="96" r="5" fill="${INK}"/><circle cx="288" cy="108" r="7" fill="${RED}" opacity="0.4"/><circle cx="352" cy="108" r="7" fill="${RED}" opacity="0.4"/>`;
    const ORDER = ["socks", "pants", "skirt", "T-shirt", "jacket", "shoes", "hat"];
    const show = (line) => {
      const brr = cold && !on.has("jacket");
      p.draw(
        `<path d="M0 0H640V330H0z" fill="${cold ? "#dfe8ee" : "#fbeecb"}"/><path d="M0 330H640V380H0z" fill="${cold ? "#c9d3d8" : "#e3c08c"}"/><path d="M0 330H640" ${LINE}/>${cold ? [[70, 60], [130, 150], [60, 230], [560, 90], [500, 190], [590, 250], [470, 50]].map(([x, y]) => `<g stroke="#8fb0c4" stroke-width="4" stroke-linecap="round"><path d="M${x - 11} ${y}h22M${x - 6} ${y - 10}l12 20M${x + 6} ${y - 10}l-12 20"/></g>`).join("") : K("sun", 510, 20, 100)}` +
          `<g ${brr && !still() ? 'class="sc-shiver"' : ""}>${body}${ORDER.slice(0, 6).filter((n) => on.has(n)).map((n) => G[n](C[col[n]])).join("")}${head}${brr ? `<path d="M304 118l8-6 8 6 8-6 8 6" fill="none" ${LINE}/>` : `<path d="M308 114q12 11 24 0" fill="none" ${LINE}/>`}${on.has("hat") ? G.hat(C[col.hat]) : ""}</g>`,
      );
      p.cap(line || (cold ? "It's cold! 好冷，要穿什麼？" : "It's hot! 好熱，要穿什麼？"));
    };
    seg(p.ctl, ["It's hot. 很熱", "It's cold. 很冷"], (i) => {
      cold = i === 1;
      show();
    }, 0, "天氣");
    const row = el('<div class="sc-seg" role="group" aria-label="衣服"></div>');
    p.ctl.append(row);
    ORDER.slice().sort((a, b) => ["T-shirt", "jacket", "pants", "skirt", "hat", "socks", "shoes"].indexOf(a) - ["T-shirt", "jacket", "pants", "skirt", "hat", "socks", "shoes"].indexOf(b)).forEach((n) => {
      const b = el(`<button type="button" lang="en" aria-pressed="${on.has(n)}">${n}</button>`);
      b.onclick = () => {
        const put = !on.has(n);
        if (put) on.add(n);
        else on.delete(n);
        // 裙子和長褲選一件
        const other = n === "skirt" ? "pants" : n === "pants" ? "skirt" : "";
        if (put && other && on.delete(other)) row.querySelectorAll("button").forEach((o) => o.textContent === other && o.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", String(put));
        last = n;
        const s = `${put ? "Put on" : "Take off"} your ${n}.`;
        SAY_EN(s);
        show(`${s} ${put ? (n === "hat" ? "戴上" : "穿上") : "脫掉"}${{ "T-shirt": "短袖上衣", jacket: "外套", pants: "褲子", skirt: "裙子", hat: "帽子", socks: "襪子", shoes: "鞋子" }[n]}`);
      };
      row.append(b);
    });
    const paint = el(`<div class="sc-dye" role="group" aria-label="換顏色">${Object.keys(C).map((k) => `<button type="button" aria-label="${k}" style="--c:${C[k]}"></button>`).join("")}</div>`);
    p.ctl.append(paint);
    paint.querySelectorAll("button").forEach((b, i) => {
      b.onclick = () => {
        const k = Object.keys(C)[i];
        col[last] = k;
        const s = `My ${last} ${many(last) ? "are" : "is"} ${k}.`;
        SAY_EN(s);
        show(`${s} ${on.has(last) ? "" : "（還沒穿上）"}`);
      };
    });
  };

  // ---------- in, on, under：貓咪跳過去 ----------
  S.where = (root) => {
    const p = frame(root, 640, 340, "貓咪在哪裡");
    const P = [
      ["in the box", "在盒子裡", 176, 150, 1], ["on the box", "在盒子上", 176, 112, 0], ["on the table", "在桌子上", 462, 106, 0], ["under the table", "在桌子下", 462, 238, 0], ["on the floor", "在地板上", 316, 238, 0],
    ];
    let i = 4, busy = null;
    const draw = (x, y, inside, r = 0) => {
      const cat = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(r)})">${K("cat", -46, -46, 92)}</g>`;
      p.draw(
        `<path d="M0 0H640V280H0z" fill="#f3dfc0"/><path d="M0 280H640V340H0z" fill="#c99a63"/><path d="M0 280H640" ${LINE}/>${box(270, 34, 96, 80, "#cfe4ee", 6, LINE)}<path d="M318 34v80M270 74h96" ${LINE}/>` +
          // 桌子
          `<path d="M372 164h182v16H372zM390 180v114M536 180v114" fill="#b98354" ${LINE} stroke-width="5"/>` +
          // 盒子（後面）
          `<path d="M98 160h156v12H98z" fill="#8a5f3b" ${LINE}/>${inside ? "" : `<path d="M88 148h176v20H88z" fill="#d9a46a" ${LINE}/>`}` +
          (inside ? cat : "") +
          `<path d="M98 168h156v124H98z" fill="#d9a46a" ${LINE}/><path d="M176 168v34" stroke="#b27a45" stroke-width="18"/>${inside ? `<path d="M98 168l-34-24 10-14 34 26M254 168l34-24-10-14-34 26" fill="#e6bd8c" ${LINE}/>` : ""}` +
          (inside ? "" : cat),
      );
    };
    const jump = (n) => {
      const a = P[i], b = P[n];
      i = n;
      if (busy) busy();
      busy = tween(p.svg, 620, (k) => {
        const x = a[2] + (b[2] - a[2]) * k, y = a[3] + (b[3] - a[3]) * k - Math.sin(k * Math.PI) * 84;
        draw(x, y, k > 0.86 ? b[4] : k < 0.12 ? a[4] : 0, Math.sin(k * Math.PI * 2) * -9);
      });
      p.cap(`The cat is ${b[0]}. 貓咪${b[1]}`);
      SAY_EN(`The cat is ${b[0]}.`);
    };
    draw(P[4][2], P[4][3], 0);
    p.cap("Where is the cat? 貓咪在哪裡？叫牠換個地方");
    const row = el(`<div class="sc-seg" role="group" aria-label="叫貓咪去哪裡">${P.slice(0, 4).map((x) => `<button type="button" lang="en">${x[0]}</button>`).join("")}</div>`);
    row.querySelectorAll("button").forEach((b, n) => (b.onclick = () => (row.querySelectorAll("button").forEach((o, k) => o.setAttribute("aria-pressed", String(k === n))), jump(n))));
    p.ctl.append(row);
  };
})(typeof window !== "undefined" ? window : globalThis);
