(function (g) {
  "use strict";
  // 試用清單的畫面（2026-12-22 第二版）：把太陽拖過天空，用一天走完每個功能；每個功能放一個可以當場動手的小樣本。
  // 早上學新的、下午練習、傍晚放鬆、晚上是家長看的。紅點＝可以動手的地方（和數學實驗室的量角器一樣）。
  // 樣本只在畫面上，不寫進任何紀錄；內容用 js/trial-data.js 的示範教材。
  const L = (g.LS = g.LS || {});
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const words = () => {
    const out = new Map();
    for (const d of L.TrialData.domains) for (const w of d.words) out.set(w.word, w);
    for (const s of L.TrialData.sets) for (const w of s.document.words) out.set(w.word, w);
    return out;
  };
  const DOT = '<i class="ty-dot" aria-hidden="true"></i>';

  // ---------- 天空 ----------
  // 面向南方：東邊在左，太陽從左邊升起、往右邊落下。角度 0 是東邊的地平線，180 是西邊的地平線。
  const PARTS = [
    { key: "morning", name: "早上", at: 42, to: 72 },
    { key: "noon", name: "下午", at: 106, to: 130 },
    { key: "dusk", name: "傍晚", at: 153, to: 170 },
    { key: "night", name: "晚上", at: 180, to: 181 },
  ];
  const C = { x: 320, y: 300, rx: 250, ry: 215 };
  const pos = (deg, k = 1) => [C.x - C.rx * k * Math.cos((deg * Math.PI) / 180), C.y - C.ry * k * Math.sin((deg * Math.PI) / 180)];
  const partAt = (deg) => PARTS.findIndex((p) => deg <= p.to);
  // 冬天晚上面向南方看得到的獵戶座：照星星真正的位置排（1 度 5.4 個單位，東邊在左）
  const ORION = [[-4.8, 7.4, 3.2], [2.7, 6.3, 2.4], [-1.2, -1.9, 2.2], [0, -1.2, 2.2], [1, -0.3, 2.2], [-3, -9.7, 2.2], [5.4, -8.2, 3.2]].map(([x, y, r]) => [268 + x * 5.4, 172 - y * 5.4, r]);
  const STARS = [[92, 92], [140, 48], [196, 74], [378, 52], [430, 96], [486, 58], [548, 104], [588, 62], [70, 170], [352, 98], [520, 168]];
  function skyHTML() {
    const arc = Array.from({ length: 61 }, (_, i) => pos(i * 3).map((v) => v.toFixed(1)).join(" ")).join("L");
    const o = ORION.map((p) => p.slice(0, 2).map((v) => v.toFixed(1)).join(" "));
    const line = `M${o[0]}L${o[1]}L${o[4]}L${o[3]}L${o[2]}L${o[0]}M${o[2]}L${o[5]}L${o[6]}L${o[4]}`;
    return `<svg viewBox="0 0 640 372" aria-hidden="true"><g class="ty-stars">${STARS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5"/>`).join("")}<path d="${line}"/>${ORION.map(([x, y, r]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`).join("")}</g><path class="ty-arc" d="M${arc}"/><g class="ty-sun"><circle class="ty-halo" r="38"/><circle class="ty-disc" r="22"/></g><path class="ty-hill" d="M-1400 372V330C-900 300 -420 344 -180 330C-70 323 60 300 176 304C262 310 330 296 420 298C510 300 566 306 640 316C780 332 1000 296 1900 330V372Z"/><g class="ty-house"><path d="M258 304v-34l26-21 26 21v34z"/><rect class="ty-window" x="275" y="277" width="18" height="16" rx="1"/><path d="M342 302v-14M342 291c-13 0-15-12-9-18 0-11 18-11 18 0 6 6 4 18-9 18z"/></g><text x="70" y="344">東</text><text x="570" y="344">西</text></svg>${PARTS.map((p, i) => {
      const [x, y] = p.key === "night" ? [606, 238] : pos(p.at, 0.66);
      return `<button type="button" role="radio" class="ty-time" data-part="${i}" aria-checked="false" tabindex="-1" style="left:${(x / 6.4).toFixed(2)}%;top:${(y / 3.72).toFixed(2)}%">${p.name}</button>`;
    }).join("")}`;
  }
  function sky(el, start, pick) {
    el.innerHTML = skyHTML();
    const svg = el.querySelector("svg"),
      sun = el.querySelector(".ty-sun"),
      btns = [...el.querySelectorAll(".ty-time")];
    let cur = -1,
      drag = false;
    const move = (deg) => {
      const [x, y] = pos(deg);
      sun.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    };
    const set = (i, first) => {
      if (i === cur) return;
      cur = i;
      btns.forEach((b, j) => {
        b.setAttribute("aria-checked", String(j === i));
        b.tabIndex = j === i ? 0 : -1;
      });
      pick(i, Boolean(first));
    };
    const go = (i) => {
      set(i);
      move(PARTS[i].at);
    };
    btns.forEach((b, i) => {
      b.onclick = () => go(i);
      b.onkeydown = (e) => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const n = Math.max(0, Math.min(PARTS.length - 1, cur + d));
        go(n);
        btns[n].focus();
      };
    });
    const degOf = (e) => {
      const r = svg.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 640 - C.x,
        y = C.y - ((e.clientY - r.top) / r.height) * 372;
      const a = (Math.atan2(y / C.ry, -x / C.rx) * 180) / Math.PI;
      return a < -90 ? 180 : Math.max(8, Math.min(180, a));
    };
    svg.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      drag = true;
      el.classList.add("is-drag");
      try {
        svg.setPointerCapture(e.pointerId);
      } catch (_) {}
      const d = degOf(e);
      move(d);
      set(partAt(d));
    });
    svg.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const d = degOf(e);
      move(d);
      set(partAt(d));
    });
    const end = () => {
      if (!drag) return;
      drag = false;
      el.classList.remove("is-drag");
      move(PARTS[cur].at);
    };
    svg.addEventListener("pointerup", end);
    svg.addEventListener("pointercancel", end);
    move(PARTS[start].at);
    set(start, true);
    return { go };
  }

  // ---------- 小樣本：每個功能一個 ----------
  const S = {
    // 課程：先判斷，再看為什麼
    course(el) {
      const draw = (say, done) => {
        el.innerHTML = `<div class="ts-note${done ? " is-done" : ""}"><p class="ts-ask">太陽每天真的繞著地球轉一圈？</p>${done ? `<p class="ts-why">${say}</p><span class="ts-seal" aria-hidden="true">懂了</span>` : `<div class="ts-row"><button type="button" class="ts-btn" data-v="1">對</button><button type="button" class="ts-btn" data-v="0">不對</button></div><p class="ts-why" role="status">${say}</p>`}</div>`;
        el.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => (b.dataset.v === "0" ? draw("是地球自己在轉。像坐在往前開的車上，窗外的樹看起來往後跑。", true) : draw("再想想：坐在往前開的車上，窗外的樹真的在跑嗎？"))));
      };
      draw("");
    },
    // 電影課：真的畫面，按一下換另一部
    film(el) {
      const F = [["sky", "神秘的天空", "太陽的路線"], ["land", "土地的利用與變遷", "五種地形"]];
      let i = 0;
      el.innerHTML = `<button type="button" class="ts-film" aria-label="換另一部電影課">${F.map(([k]) => `<span class="ts-still still-${k}"></span>`).join("")}<span class="ts-cap"><b></b><small></small></span>${DOT}</button>`;
      const b = el.firstChild;
      const draw = () => {
        b.dataset.i = i;
        b.querySelector("b").textContent = F[i][1];
        b.querySelector("small").textContent = F[i][2];
      };
      b.onclick = () => {
        i = 1 - i;
        draw();
      };
      draw();
    },
    // 立體故事書：點一下打開，紙片站起來；再點一下換一本
    story(el) {
      const ids = ["g1-umbrella", "g2-bus", "g3-cookiebox", "g5-three"];
      let i = 0;
      el.innerHTML = `<div class="ts-book"><button type="button" aria-label="打開這本書"><span></span>${DOT}</button><p class="ts-why" role="status"></p></div>`;
      const b = el.querySelector("button"),
        say = el.querySelector(".ts-why");
      const draw = () => {
        const s = L.Stories.get(ids[i]);
        b.classList.remove("is-open");
        b.querySelector("span").innerHTML = L.StoryUI.mini(s);
        say.textContent = `點一下，打開《${s.t}》`;
      };
      b.onclick = () => {
        if (b.classList.contains("is-open")) {
          i = (i + 1) % ids.length;
          return draw();
        }
        b.classList.add("is-open");
        say.textContent = L.Stories.get(ids[i]).by;
      };
      draw();
    },
    // 大圖版：聽英文找圖片
    tots(el, ctx) {
      const Q = [["duck", ["cat-face", "duck", "bus"], 1], ["apple", ["red-apple", "dog-face", "star"], 0], ["bus", ["rabbit-face", "banana", "bus"], 2]];
      let i = 0;
      const draw = () => {
        const [w, pics, ok] = Q[i];
        el.innerHTML = `<div class="ts-tots"><p lang="en">Where is the ${w}?</p><div>${pics.map((p, k) => `<button type="button" aria-label="第 ${k + 1} 張圖">${L.KidPics.svg(p)}${k === ok ? DOT : ""}</button>`).join("")}</div><p class="ts-why" role="status">點對的那一張</p></div>`;
        el.querySelectorAll("button").forEach((b, k) => (b.onclick = () => {
          if (b.classList.contains("is-up")) {
            i = (i + 1) % Q.length;
            return draw();
          }
          b.classList.remove("is-bad");
          void b.offsetWidth;
          b.classList.add(k === ok ? "is-up" : "is-bad");
          el.querySelector(".ts-why").textContent = k === ok ? "找到了！再點一下，換下一題" : "再聽一次，再找找看";
          ctx.speak(k === ok ? w : `Where is the ${w}?`);
        }));
      };
      draw();
    },
    // 英文路：兩張圖只差一個地方，每個字都聽懂才點得對
    road(el, ctx) {
      const Q = [["The ball is under the chair.", [["place", { w: "ball", at: "on the chair" }], ["place", { w: "ball", at: "under the chair" }]], 1], ["Three ducks.", [["many", { w: "duck", n: 3 }], ["many", { w: "duck", n: 2 }]], 0], ["The cat is angry.", [["feel", { who: "cat", mood: "happy" }], ["feel", { who: "cat", mood: "angry" }]], 1]];
      let i = 0;
      const draw = () => {
        const [say, cards, ok] = Q[i];
        el.innerHTML = `<div class="ts-tots ts-road"><p lang="en">${say}</p><div>${cards.map((c, k) => `<button type="button" aria-label="第 ${k + 1} 張圖">${L.TotsCards.draw(...c)}${k === ok ? DOT : ""}</button>`).join("")}</div><p class="ts-why" role="status">聽完整句，哪一張才對？</p></div>`;
        el.querySelectorAll("button").forEach((b, k) => (b.onclick = () => {
          if (b.classList.contains("is-up")) {
            i = (i + 1) % Q.length;
            return draw();
          }
          b.classList.remove("is-bad");
          void b.offsetWidth;
          b.classList.add(k === ok ? "is-up" : "is-bad");
          el.querySelector(".ts-why").textContent = k === ok ? "對了！再點一下，換下一句" : "再聽一次整句話";
          ctx.speak(say);
        }));
      };
      draw();
    },
    // 說說便利店：說說要幾個，就拿幾個
    shop(el, ctx) {
      const NUM = ["", "one", "two", "three"];
      const Q = [["Two bananas, please.", 1, 2, ["apple", "banana", "lemon"], ["red-apple", "banana", "lemon"]], ["Three oranges, please.", 0, 3, ["orange", "carrot", "egg"], ["tangerine", "carrot", "egg"]], ["One ice cream, please.", 2, 1, ["cake", "cookie", "ice cream"], ["shortcake", "cookie", "ice-cream"]]];
      let i = 0;
      const draw = () => {
        const [say, ok, n, words, pics] = Q[i];
        let got = 0;
        el.innerHTML = `<div class="ts-shop"><img src="${L.ShopUI ? L.ShopUI.photo() : ""}" alt="下過雨的傍晚，街角亮著燈的說說便利店"><p lang="en">${say}</p><div>${pics.map((p, k) => `<button type="button" lang="en" aria-label="${words[k]}">${L.KidPics.svg(p)}${k === ok ? DOT : ""}<i aria-hidden="true"></i></button>`).join("")}</div><span class="ts-why" role="status">說說要什麼？點一點，放進籃子</span></div>`;
        const why = el.querySelector(".ts-why");
        el.querySelectorAll("button").forEach((b, k) => (b.onclick = () => {
          if (got >= n) {
            i = (i + 1) % Q.length;
            return draw();
          }
          b.classList.remove("is-bad", "is-up");
          void b.offsetWidth;
          if (k !== ok) {
            b.classList.add("is-bad");
            why.textContent = `這是 ${words[k]}，再聽一次說說要什麼`;
            return ctx.speak(say);
          }
          got++;
          b.classList.add("is-up");
          b.lastElementChild.textContent = got;
          why.textContent = got < n ? `${got} 個，還要 ${n - got} 個` : "拿對了！再點一下，換下一位客人要的";
          ctx.speak(got < n ? NUM[got] : `${NUM[got]}. Thank you!`);
        }));
      };
      draw();
    },
    // 今天你當店長：算幾瓶，架上就真的來幾瓶
    work(el) {
      const Q = [["pet3", 7, [2, 3, 4]], ["pet0", 4, [5, 6, 7]], ["pet5", 8, [1, 2, 3]]];
      let i = 0;
      const draw = () => {
        const [k, have, opts] = Q[i],
          need = 10 - have,
          one = L.ShopWorkFlat ? L.ShopWorkFlat.thing(k) : "";
        el.innerHTML = `<div class="ts-work"><div class="ts-rack">${Array.from({ length: 10 }, (_, c) => `<i>${c < have ? one : ""}</i>`).join("")}</div><p>一排放 10 瓶，現在有 ${have} 瓶。還要搬幾瓶？</p><div>${opts.map((n) => `<button type="button" aria-label="${n} 瓶">${n}${n === need ? DOT : ""}</button>`).join("")}</div><span class="ts-why" role="status">算算看，按下去就真的搬來</span></div>`;
        const why = el.querySelector(".ts-why"),
          cells = Array.from(el.querySelectorAll(".ts-rack i"));
        el.querySelectorAll("button").forEach((b, x) => (b.onclick = () => {
          if (b.classList.contains("is-up")) {
            i = (i + 1) % Q.length;
            return draw();
          }
          const n = opts[x];
          cells.forEach((c, at) => {
            c.className = "";
            if (at < have) return;
            c.innerHTML = at < have + n ? one : "";
            if (at < have + n) (c.style.animationDelay = `${(at - have) * 90}ms`), (c.className = "is-new");
            else c.className = "is-gap";
          });
          el.querySelectorAll("button").forEach((q) => q.classList.remove("is-bad"));
          void b.offsetWidth;
          b.classList.add(n === need ? "is-up" : "is-bad");
          why.textContent = n === need ? "剛剛好！再按一次，換下一排" : n > need ? `放滿了，還多 ${n - need} 瓶` : `還空 ${need - n} 格`;
        }));
      };
      draw();
    },
    // 說說的小鎮：學會了才有顏色
    town(el) {
      const T = [["n3-air", "空氣和風"], ["n4-insect", "昆蟲的一生"], ["e2-animal", "動物的英文"], ["s5-sea", "大航海的時代"]].filter(([id]) => L.Units.get(id));
      const o = { now: new Date(2026, 5, 1, 10), moon: 0.5, built: () => true };
      let i = 0;
      el.innerHTML = `<div class="ts-town"><button type="button" aria-label="學會這個單元"><svg class="tn" viewBox="-210 -330 420 370" aria-hidden="true"><ellipse class="ts-land" cx="0" cy="4" rx="176" ry="24"/><g class="tn-item"></g></svg>${DOT}</button><p class="ts-why" role="status"></p></div>`;
      const b = el.querySelector("button"),
        g1 = el.querySelector(".tn-item"),
        say = el.querySelector(".ts-why");
      const draw = () => {
        const [id] = T[i],
          w = L.TownData.WHERE.get(id);
        g1.innerHTML = L.TownArt.ART[id](o);
        g1.classList.add("is-empty");
        b.classList.remove("is-up");
        say.textContent = `${w.name}還沒上色。點一下，學會「${L.Units.get(id).t}」`;
      };
      b.onclick = () => {
        if (b.classList.contains("is-up")) {
          i = (i + 1) % T.length;
          return draw();
        }
        g1.classList.remove("is-empty");
        b.classList.add("is-up");
        say.textContent = `${L.TownData.WHERE.get(T[i][0]).name}蓋好了！`;
      };
      draw();
    },
    // 出門任務：抽一張
    field(el) {
      const list = ["shadow", "pair", ...L.Field.ALL.map((x) => x.id)].filter((id, k, a) => L.Field.get(id) && a.indexOf(id) === k).slice(0, 7);
      let i = 0;
      el.innerHTML = `<div class="ts-field"><button type="button" aria-label="換一個任務"></button><p class="ts-why" role="status">點一下，換一個任務</p></div>`;
      const b = el.querySelector("button");
      const draw = () => {
        const x = L.Field.get(list[i]);
        b.innerHTML = `<small>${esc(L.Field.AT[x.at])}</small>${L.KidPics.svg(x.pic)}<b>${esc(x.t)}</b><span>${esc(x.go[0])}</span>${i ? "" : DOT}`;
      };
      b.onclick = () => {
        i = (i + 1) % list.length;
        draw();
        b.classList.remove("is-new");
        void b.offsetWidth;
        b.classList.add("is-new");
      };
      draw();
    },
    // 國小教室：磁鐵吸得住哪一個
    school(el) {
      const T = [["迴紋針", 1, "有鐵"], ["鋁罐", 0, "鋁不是鐵"], ["鐵釘", 1, "有鐵"]];
      const D = ['<path d="M-14 22V-18a14 14 0 0 1 28 0V26a9 9 0 0 1-18 0V-8" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>', '<path d="M-20-24q0-8 20-8t20 8V26q0 8-20 8t-20-8z" fill="#c9c4b2" stroke="currentColor" stroke-width="4"/><path d="M-20-12h40v24h-40z" fill="#d2522e" stroke="currentColor" stroke-width="4"/>', '<path d="M-16-32h32v8H5L0 34-5-24h-11z" fill="#8e9a94" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>'];
      el.innerHTML = `<div class="ts-magnet"><div class="ts-bar" aria-hidden="true"><span>N</span><span>S</span></div><div class="ts-things">${T.map(([n], i) => `<button type="button" aria-label="拿磁鐵吸${n}"><svg viewBox="-34 -40 68 80" aria-hidden="true">${D[i]}</svg><b>${n}</b>${i ? "" : DOT}</button>`).join("")}</div><p class="ts-why" role="status">點一樣東西，看看磁鐵吸不吸得住</p></div>`;
      const say = el.querySelector(".ts-why");
      el.querySelectorAll("button").forEach((b, i) => (b.onclick = () => {
        const [n, ok, why] = T[i];
        b.classList.remove("is-up", "is-bad");
        void b.offsetWidth;
        b.classList.add(ok ? "is-up" : "is-bad");
        say.textContent = ok ? `${n}${why}，吸住了` : `${n}吸不住：${why}`;
      }));
    },
    // 每日新字：翻字卡
    daily(el) {
      const W = words(),
        list = ["recipe", "dessert", "hungry", "snack", "cookie"].map((w) => W.get(w)).filter(Boolean);
      let i = 0;
      const draw = () => {
        const w = list[i];
        el.innerHTML = `<div class="ts-deck"><button type="button" class="ts-flip" aria-label="翻面看 ${esc(w.word)} 的中文"><span class="ts-face"><b lang="en">${esc(w.word)}</b>${DOT}</span><span class="ts-face ts-back"><b>${esc(w.zh)}</b><small lang="en">${esc(w.example)}</small></span></button><span class="ts-pips" aria-label="第 ${i + 1} 個字，共 ${list.length} 個">${list.map((_, j) => `<i class="${j === i ? "on" : ""}"></i>`).join("")}</span></div>`;
        const b = el.querySelector(".ts-flip");
        b.onclick = () => {
          if (!b.classList.contains("is-back")) return b.classList.add("is-back");
          i = (i + 1) % list.length;
          draw();
          el.querySelector(".ts-flip").focus({ preventScroll: true });
        };
      };
      draw();
    },
    // 寫字：點一下寫一筆
    hand(el) {
      el.innerHTML = `<div class="ts-hand"><button type="button" aria-label="寫下一筆"><svg viewBox="0 0 1024 1024" aria-hidden="true"><path class="g" d="M512 0V1024M0 512H1024"/><g></g></svg>${DOT}</button><p class="ts-why" role="status">點格子，一筆一筆寫「永」</p></div>`;
      const box = el.querySelector("g"),
        say = el.querySelector(".ts-why");
      const NAME = ["點", "橫折鉤", "橫撇", "撇", "捺"];
      let n = 0,
        gl = null;
      const draw = () => {
        if (gl) box.innerHTML = gl.strokes.map((s, i) => `<path d="${s.d}" class="${i < n ? "is-ink" : ""}"/>`).join("");
      };
      L.Write.load(["永"]).then(() => ((gl = L.Write.glyph("永")), draw())).catch(() => (say.textContent = "筆順沒有載入，請重新整理一次"));
      el.querySelector("button").onclick = () => {
        if (!gl) return;
        n = n >= gl.strokes.length ? 0 : n + 1;
        draw();
        say.textContent = n === gl.strokes.length ? "寫好了，一共五筆" : n ? `第 ${n} 筆：${NAME[n - 1]}` : "再寫一次";
      };
    },
    // 數學：拖分針
    clock(el) {
      let m = 3 * 60 + 20;
      const ticks = Array.from({ length: 60 }, (_, i) => `<line x1="0" y1="${i % 5 ? -84 : -80}" x2="0" y2="-88" transform="rotate(${i * 6})"${i % 5 ? ' class="s"' : ""}/>`).join("");
      const nums = Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * Math.PI) / 6; return `<text x="${(66 * Math.sin(a)).toFixed(1)}" y="${(-66 * Math.cos(a) + 5.5).toFixed(1)}">${i + 1}</text>`; }).join("");
      el.innerHTML = `<div class="ts-clock"><svg viewBox="-100 -100 200 200" role="slider" tabindex="0" aria-label="時鐘的分針" aria-valuemin="0" aria-valuemax="719"><circle class="face" r="94"/>${ticks}${nums}<line class="hr" y2="-44"/><g class="mn"><line y2="-74"/><circle cy="-74" r="9"/></g><circle class="pin" r="5"/></svg><p class="ts-read"><b></b></p></div>`;
      const svg = el.querySelector("svg");
      const draw = () => {
        const v = ((m % 720) + 720) % 720,
          h = Math.floor(v / 60) || 12,
          t = `${h} 時 ${v % 60 ? (v % 60) + " 分" : "整"}`;
        svg.querySelector(".hr").setAttribute("transform", `rotate(${v / 2})`);
        svg.querySelector(".mn").setAttribute("transform", `rotate(${v * 6})`);
        svg.setAttribute("aria-valuenow", v);
        svg.setAttribute("aria-valuetext", t);
        el.querySelector("b").textContent = t;
      };
      const at = (e) => {
        const r = svg.getBoundingClientRect();
        const a = (Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180) / Math.PI;
        const want = Math.round(((a + 360) % 360) / 6);
        let d = want - (((m % 60) + 60) % 60);
        if (d > 30) d -= 60;
        if (d < -30) d += 60;
        m += d;
        draw();
      };
      let drag = false;
      svg.onpointerdown = (e) => {
        drag = true;
        try {
          svg.setPointerCapture(e.pointerId);
        } catch (_) {}
        at(e);
      };
      svg.onpointermove = (e) => drag && at(e);
      svg.onpointerup = svg.onpointercancel = () => (drag = false);
      svg.onkeydown = (e) => {
        const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
        if (!d) return;
        e.preventDefault();
        m += d;
        draw();
      };
      draw();
    },
    // AI 小旅行：看 AI 怎麼切字（用 App 裡真的切字方法）
    token(el, ctx) {
      const list = ["strawberry", "unhappy", "breakfast"];
      let i = 0,
        cut = false;
      const draw = () => {
        const parts = ctx.split(list[i]);
        el.innerHTML = `<button type="button" class="ts-token${cut ? " is-cut" : ""}" aria-label="${cut ? "換下一個字" : `切開 ${list[i]}`}"><span class="ts-word" lang="en">${(parts.length ? parts : [list[i]]).map((p, j) => `<span class="c${j % 4}">${esc(p)}</span>`).join("")}${DOT}</span><small>${cut ? (parts.length > 1 ? `AI 把它切成 ${parts.length} 塊` : "常見的字，不用切") : "AI 看到的不是一整個字"}</small></button>`;
        el.firstChild.onclick = () => {
          if (cut) i = (i + 1) % list.length;
          cut = !cut;
          draw();
          el.firstChild.focus({ preventScroll: true });
        };
      };
      draw();
    },
    // 單字本：選一個
    vocab(el) {
      const W = words(),
        ask = [["astronomer", "baker", "pilot"], ["mechanic", "zookeeper", "astronomer"], ["photographer", "pilot", "baker"]];
      let i = 0;
      const draw = (bad) => {
        const [right, ...rest] = ask[i],
          opts = [right, ...rest].sort();
        el.innerHTML = `<div class="ts-quiz"><p class="ts-ask">${esc(W.get(right).zh)}</p><div class="ts-col">${opts.map((o) => `<button type="button" class="ts-btn${bad === o ? " is-bad" : ""}" lang="en" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div><p class="ts-why" role="status">${bad ? "這個字會放進錯題本，過幾天再考你。" : ""}</p></div>`;
        el.querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => {
          if (b.dataset.o !== right) return draw(b.dataset.o);
          b.classList.add("is-ok");
          el.querySelectorAll("[data-o]").forEach((x) => (x.disabled = true));
          setTimeout(() => {
            if (!el.isConnected) return;
            i = (i + 1) % ask.length;
            draw();
          }, 900);
        }));
      };
      draw();
    },
    // 答對以後：每按一次，說說換一個樣子替你高興，第五題跟他擊掌；下面是跟家人擊掌
    joy(el) {
      const seen = L.Cheer.history();
      let n = 0;
      const draw = (fresh) => {
        n = (n % 5) + 1;
        el.innerHTML = `<div class="ts-quiz ts-joy">${L.Joy.card(L.Cheer.praise({ streak: n, recent: seen }), { fresh })}<div class="ts-col"><button type="button" class="ts-btn" data-more>再答對一題${DOT}</button><button type="button" class="ts-btn" data-hi>${L.Joy.handIcon()}跟家人擊掌</button></div></div>`;
        const more = el.querySelector("[data-more]");
        more.onclick = () => draw(true);
        el.querySelector("[data-hi]").onclick = () => L.Joy.family({ name: "孩子", tone: "kid", list: [] });
        if (fresh) more.focus({ preventScroll: true });
      };
      draw(false);
    },
    // 單字測驗：同一個字，換四種考法（看英選中 → 看中選英 → 看英文解釋 → 聽英拼字）
    quiz(el, ctx) {
      const W = words(),
        T = L.WordTest;
      const Q = [["pilot", ["baker", "pilot", "mechanic"]], ["baker", ["zookeeper", "pilot", "baker"]]];
      let n = 0,
        k = 0,
        typed = 0;
      const draw = (note = "") => {
        const [w, list] = Q[n],
          zh = (x) => W.get(x).zh.split("；")[0],
          done = k > 3,
          m = T.mode(T.GROUPS[Math.min(k, 3)].modes[0]);
        const steps = `<ol class="ts-four" aria-hidden="true">${T.GROUPS.map((x, i) => `<li class="is-${x.id}${i < k ? " is-ok" : i === k ? " is-now" : ""}">${x.name.replace("英文", "")}</li>`).join("")}</ol>`;
        const ask = k === 3 ? `<button type="button" class="ts-btn ts-hear" data-hear>${ctx.icon("speaker")}再聽一次</button>` : `<p class="ts-ask${k === 2 ? " is-def" : ""}"${k === 1 ? "" : ' lang="en"'}>${esc(k === 1 ? zh(w) : k === 2 ? W.get(w).definition : w)}</p>`;
        const pick = k < 3 ? `<div class="ts-col">${list.map((x) => `<button type="button" class="ts-btn" data-o="${esc(x)}"${k ? ' lang="en"' : ""}>${esc(k ? x : zh(x))}${!k && x === w ? DOT : ""}</button>`).join("")}</div>` : "";
        const mix = [...w].map((c, i) => [c, i]).sort((a, b) => ((a[1] * 7 + 3) % 5) - ((b[1] * 7 + 3) % 5));
        const spell = k === 3 ? `<p class="ts-spell" lang="en">${[...w].map((c, i) => `<b>${i < typed ? esc(c) : ""}</b>`).join("")}</p><div class="ts-keys" lang="en">${mix.map(([c, i]) => `<button type="button" class="ts-btn" data-k="${i}"${i < typed ? " disabled" : ""}>${esc(c)}</button>`).join("")}</div>` : "";
        el.innerHTML = `<div class="ts-quiz ts-ways">${steps}${ask}${pick}${spell}${done ? `<button type="button" class="ts-btn ts-wide" data-again>換一個字${DOT}</button>` : ""}<p class="ts-why" role="status">${note || (done ? "同一個字，四種都會了" : m.line || "讀英文的意思，選出是哪個字")}</p></div>`;
        const go = () => {
          k++;
          typed = 0;
          draw();
          if (k === 3) ctx.speak(w);
        };
        el.querySelectorAll("[data-hear]").forEach((b) => (b.onclick = () => ctx.speak(w)));
        el.querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => {
          if (b.dataset.o !== w) {
            b.classList.add("is-bad");
            el.querySelector(".ts-why").textContent = "再想一下";
            return;
          }
          b.classList.add("is-ok");
          el.querySelectorAll("[data-o]").forEach((x) => (x.disabled = true));
          setTimeout(() => el.isConnected && go(), 700);
        }));
        el.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => {
          if (b.textContent !== w[typed]) {
            b.classList.add("is-bad");
            el.querySelector(".ts-why").textContent = "再聽一次，下一個是哪個字母？";
            return ctx.speak(w);
          }
          typed++;
          if (typed === w.length) return go();
          draw();
          const next = el.querySelector("[data-k]:not(:disabled)");
          if (next) next.focus({ preventScroll: true });
        }));
        el.querySelectorAll("[data-again]").forEach((b) => (b.onclick = () => {
          n = (n + 1) % Q.length;
          k = 0;
          draw();
        }));
      };
      draw();
    },
    // 段考複習：一天一天過
    exam(el) {
      const plan = L.TrialData.courses[0].document.chunks.map((c) => c.title);
      let n = 0;
      const draw = () => {
        const left = 6 - n;
        el.innerHTML = `<div class="ts-exam"><p class="ts-big"><b>${left}</b><span>${left ? "天後考自然" : "今天考自然，加油！"}</span></p><div class="ts-days">${plan.map((_, j) => `<span class="${j < n ? "is-past" : ""}">${j < n ? "讀" : ""}</span>`).join("")}<span class="is-day">考</span></div><button type="button" class="ts-btn ts-wide">${left ? `今天讀「${esc(plan[n])}」` : "重新排一次"}${DOT}</button></div>`;
        el.querySelector("button").onclick = () => {
          n = left ? n + 1 : 0;
          draw();
          el.querySelector("button").focus({ preventScroll: true });
        };
      };
      draw();
    },
    // 念念看：標準發音和自己的聲音
    say(el, ctx) {
      const wave = (seed, k) => Array.from({ length: 34 }, (_, i) => { const x = i / 33, env = Math.sin(Math.PI * Math.min(1, x * 1.9)) * (x < 0.52 ? 1 : 0) + Math.sin(Math.PI * Math.max(0, (x - 0.5) * 2)) * 0.82; const h = Math.max(5, 58 * env * (0.62 + 0.38 * Math.abs(Math.sin(i * seed))) * k); return `<rect x="${i * 8}" y="${(32 - h / 2).toFixed(1)}" width="4" height="${h.toFixed(1)}" rx="2" style="--i:${i}"/>`; }).join("");
      el.innerHTML = `<div class="ts-say"><button type="button" class="ts-wave" aria-label="聽 dessert 的標準發音"><span><b lang="en">dessert</b><small>標準發音</small></span><svg viewBox="0 0 268 64" aria-hidden="true">${wave(1.7, 1)}</svg>${DOT}</button><div class="ts-wave is-you"><span><b>你念的</b><small>疊在一起比比看</small></span><svg viewBox="0 0 268 64" aria-hidden="true">${wave(2.3, 0.8)}</svg></div></div>`;
      const b = el.querySelector("button");
      b.onclick = () => {
        ctx.speak("dessert");
        b.classList.remove("is-on");
        void b.offsetWidth;
        b.classList.add("is-on");
      };
    },
    // 放著聽：一個字接一個字
    listen(el, ctx) {
      const list = L.TrialData.sets[1].document.words;
      let i = 0,
        on = false,
        t = 0;
      el.innerHTML = `<button type="button" class="ts-player" aria-pressed="false" aria-label="播放科學單字"><span class="ts-eq" aria-hidden="true">${'<i></i>'.repeat(5)}</span><span class="ts-song"><b lang="en"></b><small></small></span><span class="ts-play" aria-hidden="true"></span></button>`;
      const b = el.firstChild;
      const draw = () => {
        b.querySelector("b").textContent = list[i].word;
        b.querySelector("small").textContent = list[i].zh;
      };
      const next = () => {
        if (!on || !el.isConnected) return;
        ctx.speak(list[i].word);
        t = setTimeout(() => {
          if (!on || !el.isConnected) return;
          i = (i + 1) % list.length;
          draw();
          next();
        }, 2000);
      };
      b.onclick = () => {
        on = !on;
        b.setAttribute("aria-pressed", String(on));
        clearTimeout(t);
        if (on) next();
      };
      draw();
    },
    // 小遊戲：六張牌的翻翻牌
    memory(el) {
      const W = words();
      const deal = () => {
        const cards = ["apple", "cake", "milk"].flatMap((w, k) => [{ k, t: w, en: 1 }, { k, t: W.get(w).zh }]);
        for (let i = cards.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [cards[i], cards[j]] = [cards[j], cards[i]];
        }
        let open = [],
          got = 0,
          wait = false;
        el.innerHTML = `<div class="ts-mem"><div class="ts-cards">${cards.map((c, i) => `<button type="button" class="ts-card" data-i="${i}" aria-label="第 ${i + 1} 張牌"><span class="ts-face">${i === 1 ? DOT : ""}</span><span class="ts-face ts-back"${c.en ? ' lang="en"' : ""}>${esc(c.t)}</span></button>`).join("")}</div><p class="ts-why" role="status"></p></div>`;
        const say = el.querySelector("[role=status]"),
          btn = [...el.querySelectorAll(".ts-card")];
        btn.forEach((b, i) => (b.onclick = () => {
          if (wait || b.classList.contains("is-back")) return;
          b.classList.add("is-back");
          b.setAttribute("aria-label", cards[i].t);
          open.push(i);
          if (open.length < 2) return;
          const [x, y] = open;
          open = [];
          if (cards[x].k === cards[y].k) {
            btn[x].classList.add("is-got");
            btn[y].classList.add("is-got");
            if (++got === 3) {
              say.innerHTML = '全部配對了！<button type="button" class="ts-link">再玩一次</button>';
              say.querySelector("button").onclick = deal;
            }
            return;
          }
          wait = true;
          setTimeout(() => {
            wait = false;
            for (const z of [x, y]) {
              btn[z].classList.remove("is-back");
              btn[z].setAttribute("aria-label", `第 ${z + 1} 張牌`);
            }
          }, 850);
        }));
      };
      deal();
    },
    // 動腦：下一個是哪一個
    brain(el) {
      const c = "#2f6fb3",
        o = "#df7a22",
        p = "#7b4fb3";
      const sh = (k, col, r = 0) => `<svg viewBox="-20 -20 40 40" aria-hidden="true"><g transform="rotate(${r})" fill="${col}">${k === "circle" ? '<circle r="15"/>' : k === "square" ? '<rect x="-14" y="-14" width="28" height="28"/>' : k === "arrow" ? '<path d="M0-17 14 1H6v15H-6V1h-8z"/>' : '<path d="M0-16 16 13H-16z"/>'}</g></svg>`;
      const Q = [
        { row: [["circle", c], ["triangle", o], ["triangle", o], ["circle", c], ["triangle", o]], opts: [["circle", c], ["triangle", o], ["square", p]], right: 1, why: "一個圓形、兩個三角形，一直重複。", names: ["藍色圓形", "橘色三角形", "紫色正方形"] },
        { row: [["arrow", p, 0], ["arrow", p, 90], ["arrow", p, 180]], opts: [["arrow", p, 0], ["arrow", p, 270], ["arrow", p, 180]], right: 1, why: "每次往右轉四分之一圈。", names: ["朝上的箭頭", "朝左的箭頭", "朝下的箭頭"] },
      ];
      let i = 0;
      const draw = (state, pick) => {
        const q = Q[i];
        el.innerHTML = `<div class="ts-seq"><div class="ts-line">${q.row.map((x) => sh(...x)).join("")}<span class="ts-hole">${state === "ok" ? sh(...q.opts[q.right]) : "?"}</span></div><div class="ts-row">${q.opts.map((x, j) => `<button type="button" class="ts-btn ts-shape${pick === j && state === "bad" ? " is-bad" : ""}" data-j="${j}" aria-label="${q.names[j]}">${sh(...x)}</button>`).join("")}</div><p class="ts-why" role="status">${state === "ok" ? `${q.why}<button type="button" class="ts-link">下一題</button>` : state === "bad" ? "再看一次規律。" : ""}</p></div>`;
        el.querySelectorAll("[data-j]").forEach((b) => (b.onclick = () => draw(Number(b.dataset.j) === q.right ? "ok" : "bad", Number(b.dataset.j))));
        const n = el.querySelector(".ts-link");
        if (n) n.onclick = () => {
          i = (i + 1) % Q.length;
          draw();
        };
      };
      draw();
    },
    // 紙夥伴：點一下多摺幾摺，長出下一個地方
    pal(el) {
      const N = L.PalUI.GREW;
      let n = 0,
        busy = false;
      const draw = () => {
        el.innerHTML = `<div class="ts-pal" style="${L.PalUI.tone(0)}">${L.PalUI.fig({ k: "fox", c: 0 }, n, { live: 1 })}<div class="ts-col"><p class="ts-ask">${n ? N[n] : "一張色紙"}</p><button type="button" class="ts-btn">${n < 9 ? `學會了，再摺${DOT}` : "從頭摺一次"}</button></div></div>`;
        const b = el.querySelector("button"),
          f = el.querySelector("pal-fig");
        b.onclick = async () => {
          if (busy) return;
          busy = true;
          if (n < 9) await f.grow(++n);
          else n = 0;
          busy = false;
          if (!el.isConnected) return;
          draw();
          el.querySelector("button").focus({ preventScroll: true });
        };
      };
      draw();
    },
    // 音樂教室：敲亮著的那一片，敲對一個，紙捲上就多一個洞（〈小星星〉第一句）
    music(el) {
      const TUNE = [0, 0, 4, 4, 5, 5, 4],
        MIDI = [72, 74, 76, 77, 79, 81, 83, 84],
        AT = [180, 140, 220, 95, 265, 50, 310, 0]; // 1 在最靠近自己的地方，左右輪流往上
      let n = 0;
      const petal = (i) => `<g class="tm-p${TUNE[n] === i ? " is-next" : ""}" data-k="${i}" transform="rotate(${AT[i]})"><path d="M-21 -84a21 21 0 0 1 42 0l-7 38h-28z"/><g transform="translate(0 -82) rotate(${-AT[i]})"><text y=".36em">${i === 7 ? 1 : i + 1}</text>${i === 7 ? '<circle cy="-13" r="2.2"/>' : ""}</g></g>`;
      const say = () => (n === 0 ? "敲亮著的那一片" : n < 7 ? `敲對 ${n} 個了` : "第一句會了");
      const strip = () => TUNE.map((k, i) => `<i class="${i < n ? "is-on" : ""}" style="left:${8 + i * 12.6}%;bottom:${14 + (k / 5) * 58}%"></i>`).join("");
      // 真的鼓聲：先悄悄載入，還沒載好就用簡單的合成音
      let rest = 0;
      const quiet = setTimeout(() => el.isConnected && L.Music && L.Music.load(), 900);
      const ring = (i) => {
        const S = L.MusicSound;
        if (!S) return;
        S.wake();
        S.load("drum");
        S.note("drum", MIDI[i], { vel: 0.8 });
        clearTimeout(rest);
        rest = setTimeout(() => S.rest(), 4000); // 響完了：把聲音的用途還回去
      };
      const draw = () => {
        el.innerHTML = `<div class="ts-drum"><svg viewBox="-128 -128 256 262" role="group" aria-label="空靈鼓"><ellipse class="tm-sh" cy="16" rx="116" ry="112"/><circle class="tm-side" cy="7" r="120"/><circle class="tm-body" r="120"/>${AT.map((_, i) => petal(i)).join("")}</svg><div class="ts-col"><p class="ts-ask" aria-live="polite">${say()}</p><div class="tm-roll" aria-hidden="true">${strip()}</div>${n >= 7 ? '<button type="button" class="ts-link">再敲一次</button>' : ""}</div></div>`;
        el.querySelectorAll(".tm-p").forEach((p) => {
          p.setAttribute("role", "button");
          p.setAttribute("tabindex", "0");
          p.setAttribute("aria-label", `敲 ${Number(p.dataset.k) === 7 ? "高音 1" : Number(p.dataset.k) + 1}${p.classList.contains("is-next") ? "，現在敲這一片" : ""}`);
          const go = (e) => {
            e.preventDefault();
            const i = Number(p.dataset.k),
              ok = n < 7 && TUNE[n] === i,
              keys = e.type === "keydown";
            clearTimeout(quiet);
            ring(i);
            if (ok) {
              n++;
              draw();
            }
            const now = el.querySelector(`[data-k="${i}"]`);
            now.classList.add("is-hit");
            setTimeout(() => now.classList.remove("is-hit"), 420);
            if (keys) (el.querySelector(".is-next") || el.querySelector(".ts-link") || now).focus({ preventScroll: true });
          };
          p.addEventListener("pointerdown", go);
          p.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && go(e));
        });
        const r = el.querySelector(".ts-link");
        if (r) r.onclick = () => {
          n = 0;
          draw();
          el.querySelector(".is-next").focus({ preventScroll: true });
        };
      };
      draw();
      if (L.Music && !L.Music.ready()) el.addEventListener("pointerenter", () => L.Music.load(), { once: true });
    },
    // 集章本：蓋章，說說就有新東西穿（門檻照 js/stamps.js 的衣櫃）
    stamps(el) {
      let n = 0;
      const T = ["新字", "單字", "課程", "任務", "新字"];
      const draw = () => {
        const wear = {};
        for (const w of L.Stamps.WEAR) if (w.need <= n) wear[w.slot] = w.id;
        const last = L.Stamps.WEAR.filter((w) => w.need === n)[0];
        el.innerHTML = `<div class="ts-stamps"><div class="ts-mate">${L.Art.mascot(n >= 5 ? "cheer" : "hello", "", wear)}</div><div class="ts-stampbook">${T.map((t, i) => (i === n ? `<button type="button" class="ts-slot" aria-label="蓋第 ${i + 1} 個章">${DOT}</button>` : `<span class="ts-slot${i < n ? " is-on" : ""}${i === n - 1 ? " is-new" : ""}">${i < n ? `<b>${t}</b>` : ""}</span>`)).join("")}</div><p class="ts-why" role="status">${n === 5 ? `說說戴上${last ? last.name : "新衣服"}了！<button type="button" class="ts-link">重新蓋</button>` : last ? `說說拿到${last.name}了！` : n ? "再蓋幾個，說說還有新東西。" : "做完一件事，就蓋一個章。"}</p></div>`;
        const b = el.querySelector("button.ts-slot");
        if (b) b.onclick = () => {
          n++;
          draw();
          const f = el.querySelector("button");
          if (f) f.focus({ preventScroll: true });
        };
        const r = el.querySelector(".ts-link");
        if (r) r.onclick = () => {
          n = 0;
          draw();
        };
      };
      draw();
    },
    // 學習狀況：這週每天學了什麼
    report(el) {
      const D = [["一", 2, "3 個新字、複習 15 個"], ["二", 0, "休息一天"], ["三", 3, "3 個新字、一個概念、數學 4／5"], ["四", 1, "3 個新字"], ["五", 2, "3 個新字、玩猜謎"], ["六", 4, "五個字、兩個概念、動腦"], ["日", 1, "聽了 10 個單字"]];
      let at = 2;
      const draw = () => {
        el.innerHTML = `<div class="ts-week"><p class="ts-ask">星期${D[at][0]}<small>${D[at][2]}</small></p><div class="ts-bars">${D.map(([d, v], i) => `<button type="button" aria-pressed="${i === at}" aria-label="星期${d}：${D[i][2]}"><span style="height:${v ? 18 + v * 23 : 4}px"></span><small>${d}</small></button>`).join("")}</div></div>`;
        el.querySelectorAll("button").forEach((b, i) => (b.onclick = () => {
          at = i;
          draw();
          el.querySelectorAll("button")[i].focus({ preventScroll: true });
        }));
      };
      draw();
    },
    // 準備教材：一段課文變成一個概念
    teach(el) {
      let on = false;
      el.innerHTML = `<div class="ts-teach"><div class="ts-page" aria-hidden="true"><p>每天早上，太陽從東方附近升起，傍晚往西方落下。這是因為地球自己在轉……</p></div><div class="ts-out" aria-hidden="true"><span><b>先讀懂</b>太陽每天東升西落</span><span><b>試試看</b>太陽往哪個方向移動？</span><span><b>說給別人聽</b>為什麼從東邊升起？</span></div><button type="button" class="ts-btn ts-wide"></button></div>`;
      const b = el.querySelector("button");
      const draw = () => {
        el.firstChild.classList.toggle("is-on", on);
        b.innerHTML = (on ? "看原本的課文" : "整理成課程") + DOT;
      };
      b.onclick = () => {
        on = !on;
        draw();
      };
      draw();
    },
  };

  // ---------- 整頁 ----------
  // ctx：{ seen, part, last, icon, speak, split, open(id), part(i), stop() }
  function render(root, ctx) {
    const LIST = L.Trial.LIST;
    const all = LIST.flatMap((x) => x.items);
    const did = (x) => x.demos.some((_, i) => ctx.seen.has(`${x.name}:${i}`));
    const tried = all.filter(did).length;
    root.innerHTML = `<div class="ty"><header class="ty-hero"><div class="ty-in"><div class="ty-copy"><h1><span>一天玩遍</span><span>每個功能</span></h1><p>把太陽拖過天空，看看不同時間可以做什麼。</p><p>看到${DOT}就能動手玩。</p><p class="ty-count">${tried ? `試過 ${tried} 個，還有 ${all.length - tried} 個` : `${all.length} 個功能，每個放了兩個示範`}</p></div><div class="ty-sky" role="radiogroup" aria-label="選一天裡的時間"></div></div></header><section class="ty-body" aria-labelledby="ty-title"></section></div>`;
    const hero = root.querySelector(".ty-hero"),
      body = root.querySelector(".ty-body");
    let ctl = null;
    const show = (i, first) => {
      const G = LIST[i],
        P = PARTS[i];
      root.querySelector(".ty").dataset.part = P.key;
      hero.dataset.part = P.key;
      ctx.onPart(i);
      const next = PARTS[i + 1];
      body.innerHTML = `<h2 id="ty-title">${P.name}，${esc(G.title)}</h2><div class="ty-grid n${G.items.length}">${G.items
        .map(
          (x) => `<article class="ty-plate" data-name="${esc(x.name)}"><div class="ty-stage" data-sample="${x.sample}"></div><div class="ty-text"><h3>${esc(x.name)}</h3><p>${esc(x.line)}</p><div class="ty-demos">${x.demos
            .map((d, j) => {
              const id = `${x.name}:${j}`,
                ok = ctx.seen.has(id);
              return `<button type="button" class="ty-demo${ok ? " is-done" : ""}" data-try="${esc(id)}"><span><b>${esc(d.t)}</b><small>${esc(d.d)}</small></span>${ok ? `${ctx.icon("check")}<span class="visually-hidden">試過了</span>` : ctx.icon("arrow")}</button>`;
            })
            .join("")}</div></div></article>`,
        )
        .join("")}</div>${next ? `<button type="button" class="ty-next" data-part="${i + 1}"><span><small>接著看</small><b>${next.name}，${esc(LIST[i + 1].title)}</b></span>${ctx.icon("arrow")}</button>` : `<div class="ty-end"><h2>想用在自己家裡？</h2><p>結束試用後，寫下孩子的名字，或從備份還原，就能開始。</p><button type="button" class="big" data-trial-stop>結束試用，開始設定 ${ctx.icon("arrow")}</button></div>`}`;
      body.querySelectorAll("[data-sample]").forEach((el) => S[el.dataset.sample](el, ctx));
      body.querySelectorAll("[data-try]").forEach((b) => (b.onclick = () => ctx.open(b.dataset.try)));
      ctx.bindStop(body);
      const n = body.querySelector(".ty-next");
      if (n) n.onclick = () => {
        ctl.go(i + 1);
        hero.scrollIntoView({ block: "start", behavior: ctx.still ? "auto" : "smooth" });
      };
      if (!first) {
        body.classList.remove("is-new");
        void body.offsetWidth;
        body.classList.add("is-new");
      }
    };
    ctl = sky(root.querySelector(".ty-sky"), ctx.part, show);
    return ctl;
  }
  L.TrialPlay = { render, PARTS, SAMPLES: Object.keys(S), partAt };
})(typeof window !== "undefined" ? window : globalThis);
