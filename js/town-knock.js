(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 敲開石膏（2026-12-26）：學會一課，小鎮裡那樣東西還包在白色的石膏裡。鏡頭靠過去，他用小木槌敲三下，
  // 裂縫從敲到的地方長出來、縫裡透出光，第三下整個裂開。敲在哪裡都可以；不敲也沒關係，等一下說說會幫忙。
  // 畫面在 tools/world3d/src/town/crack.js；什麼時候可以敲、敲開以後要記什麼，在 js/town-ui.js。
  // 只有選了「立體」、沒有要求「減少動態效果」的時候才有；其他時候就是原來的上色。
  const SAY = ["敲三下，把它敲開！", "裂開了，再兩下！", "有光！最後一下！"];
  const HELP = [7200, 3800, 3000]; // 沒有人敲：幾毫秒以後說說幫忙敲一下
  L.TownKnock = { SAY, HELP };
  if (typeof document === "undefined") return;
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  // 這台裝置、這個人，現在是用敲的嗎（不是的話，就是原來的慢慢上色）
  L.TownKnock.can = () => Boolean(L.Town3D && L.Town3D.can()) && !(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // o：{ box 整頁的框, T() 立體的小鎮（沒有就是空的）, id 哪一樣, mallet 木槌多大, wake(ms) 請它多畫一下, on() 還在這一頁嗎, sfx, zh, hop() 說說跳一下 }
  // 回傳 Promise：敲開了給 true；離開這一頁、畫面被系統收走給 false
  L.TownKnock.run = (o) =>
    new Promise((done) => {
      const el = document.createElement("div");
      el.className = "tk";
      el.innerHTML = `<div class="tk-pad"></div><button type="button" class="tn-b tk-b zy-on zy-btn"><b aria-live="polite">${SAY[0]}</b><span aria-hidden="true"><i></i><i></i><i></i></span></button>`;
      o.box.append(el);
      const [pad, btn] = el.children,
        text = btn.querySelector("b"),
        dots = btn.querySelectorAll("i");
      let n = 0,
        timer = 0,
        helped = false,
        over = false;
      const end = (ok) => {
        if (over) return;
        over = true;
        clearTimeout(timer);
        clearInterval(watch);
        const T = o.T();
        if (T) T.holdMallet(null);
        el.classList.add("is-out");
        setTimeout(() => el.remove(), 300);
        done(ok);
      };
      const watch = setInterval(() => (!o.on() || !o.T()) && end(false), 250);
      // x、y 是畫面上的位置；沒有給就是按按鈕、用鍵盤，或說說幫忙敲
      function hit(x, y) {
        const T = o.T();
        if (over || n >= 3 || !T) return;
        const r = T.canvas.getBoundingClientRect(),
          k = x === undefined ? T.knock(o.id) : T.knock(o.id, x - r.left, y - r.top);
        o.wake(3000);
        if (!k) return void T.leadMallet(); // 沒敲到：木槌回到它前面，再示範一次
        n = k;
        o.sfx("knock", k);
        dots[k - 1].classList.add("is-on");
        if (k < 3) {
          text.textContent = SAY[k];
          return help();
        }
        clearTimeout(timer);
        el.classList.add("is-done");
        T.holdMallet(null);
        // 換到別的分頁，畫面會停：不要一直等
        Promise.race([T.opened(o.id), wait(3600)]).then(() => {
          const t = o.T();
          if (t) t.unwrap(o.id);
          end(Boolean(t));
        });
      }
      function help() {
        clearTimeout(timer);
        timer = setTimeout(async () => {
          if (document.hidden) return help();
          if (!helped) o.zh("我來幫你敲一下！");
          helped = true;
          o.hop();
          await wait(280);
          hit();
        }, HELP[n]);
      }
      pad.addEventListener("pointerdown", (q) => {
        if (q.button) return;
        q.preventDefault();
        hit(q.clientX, q.clientY);
      });
      // 滑鼠：木槌跟著走
      pad.addEventListener("pointermove", (q) => {
        const T = q.pointerType === "mouse" && o.T();
        if (!T) return;
        const r = T.canvas.getBoundingClientRect();
        T.leadMallet(q.clientX - r.left, q.clientY - r.top);
        o.wake(200);
      });
      pad.addEventListener("pointerleave", () => o.T() && o.T().leadMallet());
      btn.addEventListener("click", () => hit());
      btn.focus({ preventScroll: true });
      o.T().holdMallet(o.id, o.mallet);
      o.wake(8000);
      help();
    });

  // 敲開以後，下面寫出它叫什麼、他教過說說什麼。回傳 { gone() }
  L.TownKnock.plate = (box, name, line, dark) => {
    const el = document.createElement("div");
    el.className = `tk-name zy-on${dark ? " is-dark" : ""}`;
    el.innerHTML = `<h2>${name}</h2>${line ? `<p>${line}</p>` : ""}`;
    box.append(el);
    return {
      gone() {
        el.classList.add("is-out");
        setTimeout(() => el.remove(), 400);
      },
    };
  };
})(typeof window !== "undefined" ? window : globalThis);
