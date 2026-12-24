(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 出門任務和觀察本：畫面（2026-12-23）。
  // 任務是一張行李牌；交回來的照片變成拍立得，貼進觀察本；觀察本可以打開，變成孩子自己的立體書（js/story-ui.js 的 open）。
  // d：{ icon, E, sid, name, grade, tot, state(), mutate, notice, zh(字), quiet(), stamp() → 章的 HTML、download(名字, 內容, 種類) }
  if (typeof document === "undefined") {
    L.FieldUI = {};
    return;
  }
  const F = L.Field,
    K = L.KidPics;
  const sfx = (n, k) => L.Sfx && L.Sfx.play(n, k);
  const still = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  let d = null,
    urls = new Map(); // 照片的編號 → 網址（換頁時收回來）
  const md = (k) => {
    const [, m, x] = k.split("-").map(Number);
    return `${m} 月 ${x} 日`;
  };
  const pic = (n, cls = "") => K.svg(n, { cls, ink: 1.5 });
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10H4ZM16 9q2 3 0 6M18.6 6.6q4 5.4 0 10.8"/></svg>';
  function stop() {
    for (const u of urls.values()) URL.revokeObjectURL(u);
    urls = new Map();
    if (d) d.quiet();
  }
  async function url(k) {
    if (urls.has(k)) return urls.get(k);
    const b = await F.photo.get(k).catch(() => null);
    if (!b) return "";
    const u = URL.createObjectURL(b);
    urls.set(k, u);
    return u;
  }
  // 把畫面上的 <img data-photo="編號"> 都填上照片；照片不在這台裝置就說一聲
  async function fill(root) {
    for (const x of root.querySelectorAll("img[data-photo]")) {
      const u = await url(x.dataset.photo);
      if (u) x.src = u;
      else {
        const p = document.createElement("span");
        p.className = "fd-gone";
        p.textContent = "照片在另一台裝置上";
        x.replaceWith(p);
      }
    }
  }
  // ---------- 一張行李牌 ----------
  function tag(x, i, big = false) {
    const u = L.Units && L.Units.get(x.u);
    const inner = `<span class="fd-hole" aria-hidden="true"></span><span class="fd-where"><b>${F.AT[x.at]}</b>${x.big ? "<i>要大人陪</i>" : ""}</span><span class="fd-pic" aria-hidden="true">${pic(x.pic)}</span>`;
    if (big) return `<div class="fd-tag is-${x.at} is-big">${inner}</div>`;
    return `<a class="fd-tag is-${x.at}" href="#field/${x.id}" style="--i:${i}">${inner}<b class="fd-t zy-on">${d.E(x.t)}</b><span class="fd-go zy-on">${d.E(x.go[0])}</span>${u ? `<small>和國小教室的「${d.E(u.title || u.t)}」有關</small>` : ""}</a>`;
  }
  // ---------- 一張拍立得 ----------
  function shot(x, i = 0) {
    const m = F.get(x.i);
    return `<li class="fd-shot" style="--r:${(((i * 37) % 7) - 3) * 0.7}deg"><figure>${x.p ? `<img data-photo="${x.k}" alt="${d.E(m ? m.t : "照片")}" />` : `<span class="fd-draw" aria-hidden="true">${pic(m ? m.pic : "pencil")}</span>`}<figcaption><b>${d.E(m ? m.t : "")}</b><time datetime="${x.d}">${md(x.d)}</time>${x.t ? `<p>${d.E(x.t)}</p>` : ""}</figcaption></figure><button type="button" class="fd-del" data-k="${x.k}" aria-label="刪掉「${d.E(m ? m.t : "")}」這一頁">刪掉</button></li>`;
  }
  let all = false;
  function page(main, deps) {
    stop();
    d = deps;
    const list = F.list(d.state(), d.sid).slice().reverse(),
      three = F.today(d.state(), d.sid, d.grade, new Date());
    const shown = all ? list : list.slice(0, 8);
    main.innerHTML = `<section class="fd"><header class="fd-head"><div><h1 class="display">出門任務</h1><p class="lead">放下平板，去看一看、摸一摸、問一問。回來記一張照片或一句話，你的觀察本就會多一頁</p></div><div class="fd-buddy" aria-hidden="true">${L.KidPics.svg("deciduous-tree", { ink: 1.2 })}${L.Art.mascot("curious")}${L.KidPics.svg("backpack", { ink: 1.5 })}</div></header>
      <h2 class="fd-h">今天選一個就好</h2><div class="fd-tags">${three.map((x, i) => tag(x, i)).join("")}</div>
      <section class="fd-book"><div class="fd-book-head"><h2>${d.E(d.name)}的觀察本</h2>${list.length ? `<a class="button big" href="#field/book">打開成立體書</a>` : ""}</div>${
        list.length
          ? `<ul class="fd-shots">${shown.map(shot).join("")}</ul>${list.length > shown.length ? `<p class="fd-more"><button type="button" class="button secondary" id="fd-all">看全部 ${list.length} 頁</button></p>` : ""}<p class="fd-note">照片只存在這台裝置，不會上傳，也不在備份檔裡。想留下來，可以<button type="button" class="link-btn" id="fd-save">把觀察本存成一個檔案</button></p>`
          : `<div class="fd-empty"><div class="fd-blank" aria-hidden="true"><i></i><i></i><i></i></div><p>第一頁還是空的。選一個任務，出去走一走</p></div>`
      }</section></section>`;
    fill(main);
    const more = main.querySelector("#fd-all");
    if (more) more.onclick = () => ((all = true), page(main, d));
    const save = main.querySelector("#fd-save");
    if (save) save.onclick = () => exportBook().catch((e) => d.notice(e.message, true));
    main.querySelectorAll(".fd-del").forEach(
      (b) =>
        (b.onclick = async () => {
          if (!confirm("要刪掉這一頁嗎？照片也會一起刪掉，不能復原。")) return;
          d.mutate((s) => F.drop(s, d.sid, b.dataset.k));
          await F.photo.del([b.dataset.k]).catch(() => {});
          page(main, d);
        }),
    );
  }
  // ---------- 一個任務：去做 → 回來記 ----------
  function mission(main, deps, id) {
    stop();
    d = deps;
    const x = F.get(id);
    if (!x) return void (location.hash = "#field");
    const E = d.E;
    let blob = null,
      seen = "";
    main.innerHTML = `<section class="fd-one is-${x.at}"><p class="crumb"><a href="#field">出門任務</a></p>
      <div class="fd-mission">${tag(x, 0, true)}<div class="fd-do"><h1 class="display zy-on">${E(x.t)}</h1><ol class="fd-steps">${x.go.map((t) => `<li class="zy-on">${E(t)}</li>`).join("")}</ol>${x.big ? `<p class="fd-big">這個任務要有大人陪。先去找一位大人</p>` : ""}<div class="actions"><button type="button" class="button big" id="fd-back">我回來了</button><button type="button" class="button secondary fd-hear">${EYE}<span>念給我聽</span></button></div><p class="fd-bye">把平板放下，去吧！</p></div></div>
      <form class="fd-form" hidden><h2 class="zy-on">你發現了什麼？</h2><div class="fd-desk"><label class="fd-cam"><input type="file" accept="image/*" capture="environment" /><span class="fd-frame"><svg viewBox="0 0 120 90" aria-hidden="true"><path d="M14 26h22l8-12h32l8 12h22a6 6 0 0 1 6 6v42a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6V32a6 6 0 0 1 6-6Z"/><circle cx="60" cy="52" r="18"/><circle cx="60" cy="52" r="8"/></svg><b>拍一張</b><small>也可以選一張拍好的，或是你畫的圖</small></span></label><div class="fd-write notebook"><label for="fd-text">寫一句，或用說的</label><textarea id="fd-text" class="ruled" rows="3" maxlength="${F.TEXT}">${E(x.ask)}</textarea></div></div><p class="fd-err" role="alert" hidden></p><div class="actions"><button type="submit" class="button big">貼進觀察本</button></div></form><div class="fd-done" role="status"></div></section>`;
    const $ = (q) => main.querySelector(q),
      form = $(".fd-form"),
      err = $(".fd-err");
    $(".fd-hear").onclick = () => d.zh([x.t, ...x.go].join(" "));
    $("#fd-back").onclick = () => {
      form.hidden = false;
      $("#fd-back").hidden = true;
      $(".fd-bye").hidden = true;
      sfx("pop");
      form.scrollIntoView({ behavior: still() ? "auto" : "smooth", block: "start" });
      const t = $("#fd-text");
      setTimeout(() => (t.focus({ preventScroll: true }), t.setSelectionRange(t.value.length, t.value.length)), 350);
    };
    $(".fd-cam input").onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      err.hidden = true;
      try {
        blob = await F.shrink(f);
        if (seen) URL.revokeObjectURL(seen);
        seen = URL.createObjectURL(blob);
        $(".fd-frame").innerHTML = `<img src="${seen}" alt="你拍的照片" /><small>換一張</small>`;
        $(".fd-cam").classList.add("has-pic");
        sfx("camera");
      } catch (e2) {
        err.textContent = e2.message;
        err.hidden = false;
      }
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const text = $("#fd-text").value.trim(),
        own = text && text !== x.ask.trim();
      if (!blob && !own) {
        err.textContent = "拍一張照片，或把這句話寫完，就可以貼進去了。";
        err.hidden = false;
        return $("#fd-text").focus();
      }
      const btn = form.querySelector("[type=submit]");
      btn.disabled = true;
      const r = d.mutate((s) => F.add(s, d.sid, id, own ? text : "", Boolean(blob), new Date()));
      try {
        if (blob) await F.photo.put(r.k, blob);
        if (r.gone.length) await F.photo.del(r.gone);
      } catch (e2) {
        // 照片存不了：文字留著，照片不要記成「有」
        d.mutate((s) => {
          const one = F.list(s, d.sid).find((q) => q.k === r.k);
          if (one) one.p = 0;
        });
        d.notice(e2.message, true);
      }
      const stamp = d.stamp();
      sfx("stamp");
      form.hidden = true;
      $(".fd-mission").hidden = true;
      $(".fd-done").innerHTML = `<div class="fd-pasted"><ul class="fd-shots is-one">${shot(F.list(d.state(), d.sid).find((q) => q.k === r.k), 3)}</ul><div class="fd-tell"><h2 class="zy-on">貼好了！</h2>${stamp ? `<p class="fd-stamp">${stamp}</p>` : ""}<div class="fd-why"><span aria-hidden="true">${L.Art.mascot("aha")}</span><p class="zy-on"><b>說說告訴你</b>${E(x.why)}</p></div><div class="actions"><a class="button big" href="#field/book">看它變成立體書</a><a class="button secondary" href="#field">再出一個任務</a></div></div></div>`;
      const del = $(".fd-done .fd-del");
      if (del) del.remove();
      fill(main);
      g.scrollTo(0, 0);
    };
    if (d.tot) d.zh([x.t, ...x.go].join(" "));
  }
  // ---------- 孩子自己的立體書 ----------
  const PLACE = { in: "room", out: "meadow", night: "night" };
  const POSE = ["cheer", "curious", "proud", "hello"];
  async function book(main, deps) {
    stop();
    d = deps;
    const list = F.list(d.state(), d.sid);
    if (!list.length) return void (location.hash = d.tot ? "#tot/see/go" : "#field");
    main.innerHTML = `<div class="fd-wait" role="status">正在把照片貼進書裡…</div>`;
    const here = location.hash;
    for (const x of list) if (x.p) await url(x.k);
    if (location.hash !== here) return;
    const E = d.E;
    const a = list.map((x, i) => {
      const m = F.get(x.i) || { t: "", at: "in", pic: "pencil" },
        has = x.p && urls.get(x.k),
        cold = [12, 1, 2].includes(Number(x.d.slice(5, 7)));
      const side = i % 2 ? 1 : -1;
      return [
        m.at === "out" && cold ? "grass" : PLACE[m.at],
        [`${md(x.d)}，${m.t}`, x.t].filter(Boolean),
        [
          [has ? `photo:${x.k}` : m.pic, 0.05 * side, 0.35, has ? 1.95 : 1.55, { say: m.t }],
          ...(has ? [[m.pic, 1.75 * side, 0.7, 0.85, { sway: 0.02, say: "找到了！" }]] : []),
          [`說說:${POSE[i % 4]}`, -1.85 * side, 0.65, 0.95, { bob: 0.04, say: ["哇，你真的去看了！", "這是什麼？", "你看得好仔細！", "我也想去！"][i % 4] }],
        ],
        m.at === "night" ? { fx: ["star"] } : i % 3 === 0 ? { fx: [m.at === "out" ? "petal" : "paper"] } : {},
      ];
    });
    const n = list.length;
    const s = { id: `mine-${d.sid}-${n}-${list[n - 1].k}`, g: d.grade || 3, t: `${d.name}的觀察本`, by: "這本書，是你自己走出去做出來的。", cut: Array.from(d.name).length > 1 ? Array.from(d.name).length + 1 : 0, badge: `${n} 頁`, info: `一共 ${n} 頁`, home: d.tot ? "#tot/see/go" : "#field", done: `${n} 頁，都是你自己找到的！`, c: { bg: "#58a657", fg: "#fff6c9", deco: "dot", items: [["說說:curious", 158, 486, 190], ["magnifying-glass-tilted-left", 342, 486, 170]] }, a };
    L.StoryUI.open(main, { ...d, E, art: (k) => (k.startsWith("photo:") ? { key: k, src: { photo: urls.get(k.slice(6)) } } : L.StoryArt.get(k)), pic: (k) => (k.startsWith("photo:") ? urls.get(k.slice(6)) : "") }, s);
  }
  // ---------- 存成一個檔案：照片都放在裡面，沒有網路也打得開 ----------
  async function exportBook() {
    const list = F.list(d.state(), d.sid),
      E = d.E;
    const data = async (k) => {
      const b = await F.photo.get(k).catch(() => null);
      if (!b) return "";
      return new Promise((ok) => {
        const r = new FileReader();
        r.onload = () => ok(r.result);
        r.onerror = () => ok("");
        r.readAsDataURL(b);
      });
    };
    let out = "";
    for (const x of list) {
      const m = F.get(x.i) || { t: "" },
        src = x.p ? await data(x.k) : "";
      out += `<figure>${src ? `<img src="${src}" alt="${E(m.t)}">` : ""}<figcaption><b>${E(m.t)}</b><time>${md(x.d)}</time><p>${E(x.t)}</p></figcaption></figure>`;
    }
    const html = `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${E(d.name)}的觀察本</title><style>body{margin:0;background:#cfe3cc;color:#10302c;font:17px/1.8 -apple-system,"PingFang TC","Noto Sans TC",sans-serif}h1{font:900 44px/1.3 "Songti TC","Noto Serif TC",serif;text-align:center;margin:48px 16px 24px}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:28px;max-width:1120px;margin:auto;padding:16px 24px 64px}figure{margin:0;padding:16px 16px 20px;background:#fffdf6;border:2.5px solid #10302c;break-inside:avoid}img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border:2px solid #10302c}figcaption b{display:block;margin-top:12px;font:700 21px/1.5 "Songti TC","Noto Serif TC",serif}time{color:#5b6e69;font-size:15px}p{margin:6px 0 0}</style><h1>${E(d.name)}的觀察本</h1><main>${out}</main></html>`;
    d.download(`${d.name.replace(/[^\p{L}\p{N}]/gu, "")}的觀察本.html`, html, "text/html;charset=utf-8");
    d.notice("存好了。照片都在這個檔案裡，請自己收好，不要放到公開的地方。");
  }
  L.FieldUI = { page, mission, book, stop, fill, tag, shot };
})(typeof window !== "undefined" ? window : globalThis);
