(function (g) {
  "use strict";
  // 「自動同步」的畫面（2026-12-23）：家長專區的一頁、家長首頁的一張卡、名字選單的一行。
  // 連線在 js/cloud.js，合併在 js/merge.js。
  const L = (g.LS = g.LS || {});
  const C = () => L.Cloud;
  const pad = (n) => String(n).padStart(2, "0");
  let d = null; // app.js 給的：{ E, icon, notice, safe, crumb, pageHead, parentOnly, avatar, state, saveBackup, download, mascot, onDone }

  // 多久以前：剛剛、12 分鐘前、今天 14:05、昨天 20:11、12月20日
  function ago(t, now = Date.now()) {
    if (!t) return "";
    const min = Math.floor((now - t) / 60000);
    if (min < 2) return "剛剛";
    if (min < 60) return `${min} 分鐘前`;
    const a = new Date(t),
      b = new Date(now);
    const day = Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
    const clock = `${pad(a.getHours())}:${pad(a.getMinutes())}`;
    return day <= 0 ? `今天 ${clock}` : day === 1 ? `昨天 ${clock}` : `${a.getFullYear() === b.getFullYear() ? "" : `${a.getFullYear()}年`}${a.getMonth() + 1}月${a.getDate()}日`;
  }
  // 「剛剛在 iPad 練過」
  const where = (t, name) => `${ago(t)}${name ? `在 ${name} 練過` : "練過"}`;
  const kindOf = (name) => (/iPad|平板/.test(name) ? "tablet" : /iPhone|手機/.test(name) ? "phone" : "laptop");
  const PIC = {
    laptop: '<rect x="14" y="10" width="52" height="34" rx="4"/><path d="M5 52h70l-4 6H9z"/><path class="cl-scr" d="M20 16h40v22H20z"/>',
    tablet: '<rect x="20" y="4" width="40" height="56" rx="6"/><path class="cl-scr" d="M26 11h28v38H26z"/><circle cx="40" cy="55" r="1.6"/>',
    phone: '<rect x="26" y="4" width="28" height="56" rx="6"/><path class="cl-scr" d="M30.5 11h19v38h-19z"/><circle cx="40" cy="55" r="1.6"/>',
  };
  const pic = (kind) => `<svg class="cl-pic" viewBox="0 0 80 64" aria-hidden="true">${PIC[kind] || PIC.laptop}</svg>`;

  // 一句話：現在同步得怎麼樣
  function line(st = C().status()) {
    if (st.phase === "none" || st.phase === "off") return "還沒有打開";
    if (st.stop === "OLD") return "另一台已經是新版，請先更新這一台";
    if (st.stop === "GONE") return "雲端的資料已經刪除，同步停止了";
    if (st.phase === "meet") return "等你看過，就把兩邊的紀錄合起來";
    if (st.error) return st.error;
    if (st.phase === "other") return "另一個分頁正在同步，這裡會跟著更新";
    if (st.phase === "wait" && g.navigator.onLine !== false) return "正在連線……";
    if (!st.online) return "現在沒有網路，連上以後會自動補上";
    if (st.busy) return "正在同步……";
    return `已經同步 · ${ago(st.at)}`;
  }
  const isOn = () => ["on", "other", "wait", "meet"].includes(C().status().phase);

  // ---------- 開著：雲端和每一台裝置 ----------
  function mapHTML(st) {
    const E = d.E,
      kids = (st.head && st.head.kids) || {},
      students = d.state().students;
    const all = Object.entries(st.devices || {}).sort((a, b) => Number(b[0] === st.id) - Number(a[0] === st.id) || (b[1].at || 0) - (a[1].at || 0));
    const list = all.some(([id]) => id === st.id) ? all : [[st.id, { n: st.name, at: st.at }], ...all];
    const who = (id) => students.filter((s) => kids[s.id] && kids[s.id].by === id);
    return `<div class="cl-map${st.busy ? " is-busy" : ""}" style="--n:${Math.min(list.length, 4)}">
      <div class="cl-sky"><span class="cl-cloud" aria-hidden="true"><svg viewBox="0 0 200 104"><path d="M52 96a34 34 0 0 1-6-67 46 46 0 0 1 86-10 38 38 0 0 1 20 77z"/></svg>${d.mascot(st.error || st.stop ? "curious" : "hello")}</span><p class="cl-now" role="status">${E(line(st))}</p></div>
      <ul class="cl-devs">${list
        .slice(0, 8)
        .map(([id, x]) => {
          const mine = id === st.id,
            here = who(id);
          return `<li class="cl-dev${mine ? " is-me" : ""}" data-dev="${E(id)}">${pic(x.k || kindOf(x.n || ""))}<b>${E(x.n || "一台裝置")}</b><small>${mine ? "這一台" : x.at ? E(ago(x.at)) : ""}</small>${here.length ? `<span class="cl-here" role="img" aria-label="最近在這台學習的人：${E(here.map((s) => s.name).join("、"))}">${here.map((s) => d.avatar(s)).join("")}</span>` : ""}</li>`;
        })
        .join("")}</ul></div>`;
  }
  // 每個人：最近一次在哪一台、今天做了什麼（照集章本）
  function kidsHTML(st) {
    const E = d.E,
      s = d.state(),
      kids = (st.head && st.head.kids) || {},
      today = L.Sync.dayKey(Date.now());
    if (!s.students.length) return "";
    return `<section class="card cl-kids"><h2>每個人的最新狀況</h2><ul>${s.students
      .map((x) => {
        const k = kids[x.id],
          dev = k && (k.by === st.id ? st.name : (st.devices[k.by] || {}).n);
        const did = (((s.stamps || {})[x.id] || { days: {} }).days[today] || []).map((t) => (L.Stamps ? L.Stamps.NAME[t] : t)).filter(Boolean);
        const some = ((s.activity || {})[x.id] || []).includes(today);
        return `<li>${d.avatar(x)}<b>${E(x.name)}</b><span>${k ? E(where(k.at, dev)) : "還沒有紀錄"}</span><small>${did.length ? `今天：${E(did.join("、"))}` : some ? "今天練過一點，還沒蓋章" : "今天還沒開始"}</small></li>`;
      })
      .join("")}</ul></section>`;
  }
  function dayName(k) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2})(\d{2})/.exec(k);
    if (!m) return k;
    const day = `${Number(m[2])}月${Number(m[3])}日`;
    const w = "日一二三四五六"[new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getDay()];
    return m[4] === "24" ? `${day}（${w}）最後的樣子` : `${day}（${w}）${m[4]}:${m[5]}，更動以前`;
  }
  function onHTML(st) {
    const E = d.E,
      days = ((st.head && st.head.days) || []).slice().reverse();
    if (st.stop === "GONE")
      return `<section class="card"><h2>這台的紀錄都還在</h2><p>有人按了「刪除雲端的資料」，所以每一台都停止同步了。想重新開始的話，先登出，再登入一次，這台的紀錄就會放上去。</p><div class="actions"><button type="button" class="secondary" id="cl-out">登出</button></div></section>`;
    const stuck = st.stop === "OLD" ? `<div class="warn"><p>先在這台按「立即更新」（或重新整理），再回到這裡。這段時間的紀錄都存在這台，更新以後會自動補上。</p></div>` : "";
    return `${stuck}${kidsHTML(st)}
      <div class="cl-two"><section class="card"><h2>這台裝置</h2><form id="cl-name" class="cl-form"><label for="cl-name-in">這台叫什麼</label><div class="inline-row"><input id="cl-name-in" maxlength="20" autocomplete="off" value="${E(st.name)}"><button type="submit" class="secondary">改名字</button></div></form><p class="muted">登入的帳號：${E(st.email)}</p><div class="actions">${st.stop ? "" : `<button type="button" class="secondary" id="cl-go">${d.icon("refresh")}現在就同步</button>`}<button type="button" class="quiet" id="cl-out">這台不要再同步</button></div><p class="field-note">停止同步以後，這台的紀錄都還在，只是不再和其他裝置合在一起。</p></section>
      <section class="card"><h2>回到以前</h2><p>雲端每天留一份，最多 ${L.Sync.DAYS} 份。弄錯了，可以整個家一起回到那一天；現在的樣子也會先留一份。</p>${
        days.length
          ? `<ul class="cl-days">${days.map((x) => `<li><span>${E(dayName(x.k))}</span><button type="button" class="secondary small" data-cl-day="${E(x.k)}">回到這裡</button></li>`).join("")}</ul>`
          : '<p class="muted">明天開始會有第一份。</p>'
      }<p id="cl-before"></p></section></div>
      <section class="card"><h2>放在雲端的是什麼</h2>${whatHTML()}<div class="actions"><button type="button" class="danger" id="cl-wipe">刪除雲端的資料</button></div><p class="field-note">只刪雲端的，每一台裝置上的紀錄都還在；所有裝置都會停止同步。</p>${/^[\w-]{6,128}$/.test(st.uid || "") ? `<details class="cl-more"><summary>想鎖得更緊</summary><p>別人就算在你的專案註冊了帳號，也讀不到你家的資料，但可能放自己的東西、用掉你的免費額度。把資料庫的規則換成這一段，就只有這個帳號能用：</p><pre id="cl-rules">${E(rulesOnly(st.uid))}</pre><button type="button" class="secondary small" id="cl-copy">${d.icon("copy")}複製規則</button></details>` : ""}</section>`;
  }
  const whatHTML = () =>
    `<ul class="cl-what"><li class="is-yes">會放上去：孩子的名字或暱稱、課程和單字本、學習紀錄，還有他們寫的句子和說明。</li><li class="is-no">不會放上去：觀察本的照片（留在拍的那一台）、跟讀的錄音、家人錄的聲音（留在錄的那一台）、AI 金鑰、家長密碼。</li></ul><p class="muted">資料在你自己開的 Firebase 專案裡，由 Google 的機器保管。只有登入這個帳號的裝置讀得到。</p>`;

  // ---------- 還沒登入 ----------
  const RULES = '{\n  "rules": {\n    "homes": {\n      "$uid": {\n        ".read": "auth != null && auth.uid === $uid",\n        ".write": "auth != null && auth.uid === $uid"\n      }\n    }\n  }\n}';
  // 只准這一個帳號用的規則（uid 不是密碼）
  const rulesOnly = (uid) => RULES.replace('"$uid"', JSON.stringify(uid)).replace(/=== \$uid/g, `=== '${uid}'`);
  const stepsHTML = () =>
    `<ol class="cl-steps"><li><b>開專案</b>：到 <a href="https://console.firebase.google.com/" target="_blank" rel="noopener">Firebase 主控台</a>按「建立專案」。Google Analytics 可以不開。</li><li><b>開資料庫</b>：「資料庫和儲存空間 › Realtime Database」，建立資料庫，位置選新加坡，選「鎖定模式」。再到「規則」分頁，整段換成下面這一段，按「發布」。<pre id="cl-rules">${d.E(RULES)}</pre><button type="button" class="secondary small" id="cl-copy">${d.icon("copy")}複製規則</button></li><li><b>開登入</b>：「安全性 › Authentication」，登入方式啟用「電子郵件/密碼」。再到「使用者」新增一個使用者，填 email 和一組新密碼：這就是全家共用的登入。</li><li><b>拿設定</b>：「專案設定 › 一般設定 › 您的應用程式」，按 &lt;/&gt; 註冊，把 firebaseConfig 那一段複製下來。</li></ol>`;
  function noneHTML() {
    return `<section class="card cl-lead"><h2>先接上你自己的 Firebase 專案</h2><p>孩子的紀錄會放在你自己的 Google 帳號底下，不經過我們。只要做一次。</p>${stepsHTML()}<form id="cl-conf" class="cl-form"><label for="cl-conf-in">把 firebaseConfig 整段貼在這裡</label><textarea id="cl-conf-in" rows="7" spellcheck="false" autocomplete="off" placeholder="const firebaseConfig = {&#10;  apiKey: …&#10;};"></textarea><div class="actions"><button type="submit" class="big">接上</button></div></form></section>`;
  }
  function offHTML(st) {
    return `<div class="cl-two"><section class="card cl-login"><h2>登入家庭帳號</h2>${st.error ? `<div class="warn" role="alert">${d.E(st.error)}</div>` : ""}<form id="cl-in" class="cl-form"><label for="cl-mail">email</label><input id="cl-mail" type="email" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" required><label for="cl-pass">密碼</label><input id="cl-pass" type="password" autocomplete="current-password" required><div id="cl-err" class="error" role="alert" hidden></div><div class="actions"><button type="submit" class="big">登入，開始同步</button><button type="button" class="quiet" id="cl-forgot">忘記密碼</button></div></form><div id="cl-fix" class="cl-steps" hidden><pre id="cl-rules">${d.E(RULES)}</pre><button type="button" class="secondary small" id="cl-copy">${d.icon("copy")}複製規則</button></div><p class="field-note">每台裝置登入一次就好。孩子一樣點自己的名字，不用記密碼。</p></section>
      <section class="card"><h2>打開以後會怎樣</h2><ul class="cl-list"><li>每個孩子的紀錄分開放。一個用平板、一個用電腦，不會碰到對方。</li><li>同一個孩子兩台都練過，會合起來：句子、章、讀完的單元都留著，同一個字算比較晚練的那一次。</li><li>沒有網路照樣能用，連上以後自動補上。</li></ul>${whatHTML()}${L.CloudConfig ? "" : '<div class="actions"><button type="button" class="quiet" id="cl-unconf">換另一個 Firebase 專案</button></div>'}</section></div>`;
  }

  // ---------- 第一次遇到雲端已經有紀錄 ----------
  function meetHTML(m) {
    const E = d.E;
    const sum = (s, id) => {
      const x = L.Profiles.summary(s, id),
        n = ((s.activity || {})[id] || []).length;
      return [n ? `學了 ${n} 天` : "", x.concepts ? `完成 ${x.concepts} 個概念` : "", x.words ? `熟練 ${x.words} 個字` : ""].filter(Boolean).join("、") || "還沒有紀錄";
    };
    const have = new Set(m.mine.map((x) => x.id));
    const open = m.theirs.filter((x) => !have.has(x.id));
    const row = (x) => {
      const twin = m.theirs.find((y) => y.id === x.id);
      const pick = twin
        ? `<div class="cl-pick"><span class="cl-same">${d.icon("check")}就是雲端的「${E(twin.name)}」</span><small>${E(sum(m.theirState, twin.id))}</small></div>`
        : `<div class="cl-pick"><label class="visually-hidden" for="cl-k-${E(x.id)}">${E(x.name)}是雲端的誰</label><select id="cl-k-${E(x.id)}" data-cl-kid="${E(x.id)}">${open.map((y) => `<option value="${E(y.id)}" data-sum="${E(sum(m.theirState, y.id))}"${m.same[x.id] === y.id ? " selected" : ""}>就是雲端的「${E(y.name)}」</option>`).join("")}<option value="" data-sum="合起來以後，每一台都會多這個人"${m.same[x.id] ? "" : " selected"}>雲端沒有這個人，新增</option></select><small>${E(m.same[x.id] ? sum(m.theirState, m.same[x.id]) : "合起來以後，每一台都會多這個人")}</small></div>`;
      return `<li>${d.avatar(x)}<div><b>這台的「${E(x.name)}」</b><small>${E(sum(m.mineState, x.id))}</small></div>${pick}</li>`;
    };
    const rest = open.filter((y) => !Object.values(m.same).includes(y.id));
    return `<section class="card cl-meet"><h2><span class="ph">兩邊都有紀錄，</span><span class="ph">先看一下是不是同一個人</span></h2><p>按下去以後，兩邊的紀錄都會留著，不會互相蓋掉。合起來以前，這台會先自己留一份備份。</p><ul>${m.mine.map(row).join("")}</ul>${rest.length ? `<p class="muted">雲端還有：${rest.map((y) => "「" + E(y.name) + "」").join("、")}，合起來以後這台也會看到。</p>` : ""}<div id="cl-err" class="error" role="alert" hidden></div><div class="actions"><button type="button" class="big" id="cl-agree">把兩邊合起來</button><button type="button" class="quiet" id="cl-out">先不要，登出</button></div></section>`;
  }

  // ---------- 整頁 ----------
  const headOf = (st) =>
    d.crumb() + d.pageHead("自動同步", isOn() ? "在哪一台練都可以，紀錄會合在一起，誰也不蓋過誰。" : "讓平板、電腦、手機上的紀錄合在一起，不用再換備份檔。", `${d.icon("refresh")}家長專區`);
  let shown = "",
    off = null,
    meeting = null;
  const view = (st) => (st.phase === "wait" || st.phase === "other" ? "on" : st.phase) + (st.stop || "") + ((st.head && st.head.days) || []).length;
  function page(main, deps) {
    d = deps || d;
    if (off) off();
    const st = C().status();
    shown = view(st);
    seen = st.move ? st.move.n : 0;
    playing = false;
    const body = st.phase === "none" ? noneHTML() : st.phase === "off" ? offHTML(st) : st.phase === "meet" ? '<div id="cl-meet-box"><section class="card"><p class="muted" role="status">正在看兩邊各有什麼……</p></section></div>' : `<div id="cl-live">${mapHTML(st)}</div>${onHTML(st)}`;
    main.innerHTML = headOf(st) + `<div class="stack cl-page">${body}</div>`;
    bind(main, st);
    // 狀態變了：整頁換一種樣子才重畫；不然只更新那一塊（正在打的字不會不見）
    off = C().on((now) => {
      if (!main.querySelector(".cl-page")) return void (off && off());
      if (view(now) !== shown) return page(main);
      paint(main, now);
    });
    if (st.phase === "meet") showMeet(main);
  }
  // 換掉雲和裝置那一塊。有紀錄剛送到的時候，先看它從那一台走上雲、再走下來，走完才換
  let playing = false;
  function paint(main, now) {
    const live = main.querySelector("#cl-live");
    if (!live || playing) return;
    const fresh = now.move && now.move.n !== seen;
    if (fresh) seen = now.move.n;
    live.innerHTML = mapHTML(now);
    const kids = main.querySelector(".cl-kids");
    if (kids) kids.outerHTML = kidsHTML(now);
    if (!fresh) return;
    playing = true;
    carry(live, now)
      .catch(() => {})
      .then(() => {
        playing = false;
        if (live.isConnected) paint(main, C().status());
      });
  }
  let seen = 0;
  // 一封信沿著虛線走：從 from 那一台到雲（別台來的，再從雲到這一台）
  async function carry(live, st) {
    const map = live.querySelector(".cl-map"),
      cloud = live.querySelector(".cl-cloud"),
      list = live.querySelector(".cl-devs"),
      card = (id) => live.querySelector(`[data-dev="${g.CSS.escape(id || "")}"]`),
      me = card(st.id),
      from = card(st.move.by);
    if (!map || !me || !from || !map.animate || g.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const o = map.getBoundingClientRect(),
      mid = (e) => {
        const r = e.getBoundingClientRect();
        return { x: r.left + r.width / 2 - o.left, y: r.top - o.top };
      };
    const rail = list.getBoundingClientRect().top - o.top + 26,
      top = rail - 26,
      x0 = o.width / 2;
    const walk = async (points, end) => {
      const dot = g.document.createElement("span");
      dot.className = "cl-mail";
      dot.setAttribute("aria-hidden", "true");
      dot.innerHTML = '<svg viewBox="0 0 34 24"><rect x="2" y="2" width="30" height="20" rx="4"/><path d="M4 5l13 9 13-9"/></svg>';
      map.append(dot);
      let far = 0;
      const at = points.map((p, i) => (i ? (far += Math.abs(p.x - points[i - 1].x) + Math.abs(p.y - points[i - 1].y)) : 0));
      const moves = points.map((p, i) => ({ transform: `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`, offset: far ? at[i] / far : i }));
      await dot.animate(moves, { duration: Math.min(1100, 420 + far * 1.4), easing: "cubic-bezier(.45,.05,.4,1)", fill: "forwards" }).finished;
      dot.remove();
      await end.animate([{ transform: "none" }, { transform: "scale(1.07, .93)" }, { transform: "scale(.97, 1.04)" }, { transform: "none" }], { duration: 320, easing: "ease-out" }).finished;
    };
    const a = mid(from),
      b = mid(me);
    await walk([{ x: a.x, y: a.y }, { x: a.x, y: rail }, { x: x0, y: rail }, { x: x0, y: top }], cloud);
    if (from !== me) await walk([{ x: x0, y: top }, { x: x0, y: rail }, { x: b.x, y: rail }, { x: b.x, y: b.y }], me);
  }
  async function showMeet(main) {
    const box = main.querySelector("#cl-meet-box");
    try {
      meeting = await C().meet();
      if (!box.isConnected) return;
      if (!meeting) return C().now();
      box.innerHTML = meetHTML(meeting);
      bind(main, C().status());
    } catch (e) {
      if (box.isConnected) box.innerHTML = `<section class="card"><div class="warn" role="alert">${d.E(C().say(e))}</div><div class="actions"><button type="button" class="secondary" id="cl-again">再試一次</button></div></section>`;
      const again = main.querySelector("#cl-again");
      if (again) again.onclick = () => page(main);
    }
  }
  function bind(main, st) {
    const $ = (s) => main.querySelector(s);
    const click = (id, fn) => {
      const b = $(id);
      if (b) b.onclick = d.safe(fn);
    };
    const fail = (text) => {
      const e = $("#cl-err");
      if (!e) return d.notice(text, true);
      e.textContent = text;
      e.hidden = !text;
    };
    const wait = (b, text) => {
      const old = b.innerHTML;
      b.disabled = true;
      b.textContent = text;
      return () => {
        if (!b.isConnected) return;
        b.disabled = false;
        b.innerHTML = old;
      };
    };
    const login = $("#cl-in");
    if (login)
      login.onsubmit = async (e) => {
        e.preventDefault();
        d.parentOnly();
        fail("");
        const done = wait(login.querySelector("button[type=submit]"), "正在登入……");
        try {
          const phase = await C().signIn($("#cl-mail").value, $("#cl-pass").value);
          const fresh = d.onDone && d.onDone() && phase === "on"; // 全新的裝置：直接去選名字
          if (phase === "on") d.notice(fresh && d.state().students.length ? "大家的紀錄都在這台了，點自己的名字就能開始。" : "打開了。之後會自己同步，不用再換備份檔。");
          if (!fresh) page(main);
        } catch (err) {
          done();
          fail(err.message || "沒有登入成功，請再試一次。");
          $("#cl-fix").hidden = !/複製規則/.test(err.message); // 資料庫的規則不對：要貼的那一段就放在這裡
        }
      };
    const conf = $("#cl-conf");
    if (conf)
      conf.onsubmit = d.safe((e) => {
        e.preventDefault();
        d.parentOnly();
        C().setConfig($("#cl-conf-in").value);
        d.notice("接上了。用你在 Firebase 新增的 email 和密碼登入。");
      });
    click("#cl-copy", async () => {
      await g.navigator.clipboard.writeText($("#cl-rules").textContent);
      d.notice("複製好了，到 Firebase 的「規則」分頁整段換掉。");
    });
    click("#cl-unconf", () => {
      d.parentOnly();
      C().setConfig(null);
    });
    click("#cl-forgot", async () => {
      const mail = $("#cl-mail").value.trim();
      if (!mail) return fail("先在上面填 email，再按一次「忘記密碼」。");
      await C().resetPassword(mail);
      d.notice("已經請 Firebase 寄信到這個 email，照信裡的連結換新密碼。");
    });
    click("#cl-agree", async () => {
      d.parentOnly();
      const pairs = {},
        used = new Set();
      for (const s of main.querySelectorAll("[data-cl-kid]")) {
        if (s.value && used.has(s.value)) return fail("雲端的同一個人只能對到這台的一個人，請再看一次。");
        used.add(s.value);
        pairs[s.dataset.clKid] = s.value;
      }
      const done = wait($("#cl-agree"), "正在合起來……");
      try {
        await C().agree(pairs);
        d.notice("合起來了，兩邊的紀錄都在。");
      } catch (e) {
        done();
        fail(C().say(e));
      }
    });
    click("#cl-go", () => {
      C().now();
      d.notice("");
    });
    click("#cl-out", async () => {
      d.parentOnly();
      const now = C().status();
      if (now.phase !== "meet" && now.stop !== "GONE" && !g.confirm("這台要停止同步嗎？\n\n這台的紀錄都還在，只是之後不再和其他裝置合在一起。")) return;
      await C().signOut();
      d.notice("這台停止同步了，紀錄都還在。");
    });
    click("#cl-wipe", async () => {
      d.parentOnly();
      if (!g.confirm("刪除雲端的全部資料，也包含留底？\n\n每一台裝置上的紀錄都還在，但會停止同步。這個動作不能復原。")) return;
      await C().wipe();
      d.notice("雲端的資料刪除了。每台裝置上的紀錄都還在。");
    });
    main.querySelectorAll("[data-cl-kid]").forEach((s) => {
      s.onchange = () => (s.nextElementSibling.textContent = s.selectedOptions[0].dataset.sum);
    });
    const name = $("#cl-name");
    if (name)
      name.onsubmit = d.safe((e) => {
        e.preventDefault();
        d.parentOnly();
        C().rename($("#cl-name-in").value);
        d.notice("名字改好了。");
      });
    main.querySelectorAll("[data-cl-day]").forEach((b) => {
      b.onclick = d.safe(async () => {
        d.parentOnly();
        if (!g.confirm(`整個家一起回到「${dayName(b.dataset.clDay)}」嗎？\n\n之後的紀錄會收起來，現在的樣子會先留一份，還可以再回來。`)) return;
        const done = wait(b, "正在準備……");
        try {
          await C().restore(b.dataset.clDay);
          d.notice("回到那一天了，其他裝置也會跟著換。");
        } finally {
          done();
        }
      });
    });
    const before = $("#cl-before");
    if (before && C().before)
      C()
        .before()
        .then((x) => {
          if (!x || !before.isConnected) return;
          before.innerHTML = `這台第一次合起來以前的樣子（${d.E(ago(x.at))}）：<button type="button" class="link-btn" id="cl-old">下載備份檔</button>`;
          before.querySelector("#cl-old").onclick = d.safe(() => d.download(`learning-studio-合起來以前.json`, x.text));
        })
        .catch(() => {});
  }

  // 家長首頁的一張卡
  const cardHTML = (icon, E) =>
    `<article class="card tool-card"><span class="tool-icon">${icon("refresh")}</span><h3>自動同步</h3><p data-cloud-line>${isOn() ? E(line()) : "讓平板、電腦上的紀錄合在一起，誰也不蓋過誰，不用再換備份檔。"}</p><div class="actions"><a class="button${isOn() ? " secondary" : ""}" href="#cloud">${isOn() ? "看每一台的狀況" : "打開自動同步"} ${icon("arrow")}</a></div></article>`;
  // 某個孩子最近一次在哪一台（家長首頁的孩子卡片）
  function kidLine(id) {
    const st = C().status(),
      k = st.head && st.head.kids && st.head.kids[id];
    if (!k) return "";
    const n = k.by === st.id ? st.name : (st.devices[k.by] || {}).n;
    return n ? where(k.at, n) : "";
  }
  L.CloudUI = { page, line, isOn, ago, dayName, cardHTML, kidLine, RULES, rulesOnly };
})(window);
