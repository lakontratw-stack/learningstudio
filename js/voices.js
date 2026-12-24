(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 家人的聲音（2026-12-24）：爸爸媽媽、阿公阿嬤錄幾句話，孩子答對的時候偶爾放出來。畫面在 js/voices-ui.js。
  // - 錄音只存在這台裝置的瀏覽器裡（IndexedDB learning-studio-voices），不上傳、不同步、不在備份檔裡。
  // - 什麼時候放：答對（right）、以前錯的這次答對（fixed）、做完的時候（done）。
  // - 不會每題都放，放太多就不稀奇了：離上次放又答對 5 題才放一次；連對 3、5、10 題時隔 3 題就可以；
  //   以前錯的答對了，隔 1 題就可以。做完放一句。
  // - 說給誰聽：每個孩子，或指定一個（可以叫他的名字）。大人自己學的時候不放。
  // - 「聲音」關掉就不放，晚上小聲（和音效走同一個出口，js/sfx.js）；電腦正在念題目的時候等它念完，念題目開始了就先停下來。
  const DB = "learning-studio-voices",
    STORE = "clips",
    FLAG = "learning-studio-lite-v2:voices", // 這台裝置錄了幾句（沒有就不用打開資料庫）
    MAX = 24, // 最多幾句
    LIMIT = 8000, // 一句最長幾毫秒
    RATE = 24000, // 存的時候的取樣頻率
    BARS = 36; // 畫聲音的樣子用幾條
  const WHEN = ["right", "fixed", "done"];

  // ---------- 規則（純資料，測試用得到） ----------
  // since：離上次放又答對了幾題。一開始當作已經 3 題，第一次開始練的時候不用等太久
  const begin = () => ({ since: 3, last: "" });
  function due(what, since) {
    if (what === "done") return true;
    return since >= (what === "fixed" ? 1 : what === "streak" ? 3 : 5);
  }
  // 挑一句：以前錯的沒有專用的，就用「答對的時候」的；指定給這個孩子的優先；不連著放同一句
  function choose(clips, what, sid, last = "", rand = Math.random) {
    for (const w of what === "done" ? ["done"] : what === "fixed" ? ["fixed", "right"] : ["right"]) {
      const all = clips.filter((c) => c.when === w && (!c.sid || c.sid === sid));
      if (!all.length) continue;
      const own = all.filter((c) => c.sid === sid && sid);
      const pool = own.length && rand() < 0.7 ? own : all;
      const fresh = pool.filter((c) => c.id !== last);
      const list = fresh.length ? fresh : all.filter((c) => c.id !== last).length ? all.filter((c) => c.id !== last) : all;
      return list[Math.floor(rand() * list.length) % list.length];
    }
    return null;
  }
  // 整理一段錄音：頭尾沒有聲音的地方剪掉、大小聲調到差不多、換成比較省空間的格式。
  // 回傳 { pcm（Int16）, rate, ms, wave（畫圖用，0 到 1） }；整段都沒有聲音就是 null
  function tidy(data, rate) {
    if (!data || !data.length || !rate) return null;
    // 降低取樣頻率：一格取平均（說話的聲音夠用）
    const k = Math.max(1, rate / RATE),
      n = Math.floor(data.length / k),
      x = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.floor(i * k),
        b = Math.max(a + 1, Math.floor((i + 1) * k));
      let sum = 0;
      for (let j = a; j < b; j++) sum += data[j] || 0;
      x[i] = sum / (b - a);
    }
    const r = Math.round(rate / k),
      win = Math.max(1, Math.round(r * 0.02)); // 0.02 秒看一次有沒有聲音
    const loud = [];
    for (let i = 0; i < n; i += win) {
      let sum = 0,
        m = 0;
      for (let j = i; j < Math.min(n, i + win); j++, m++) sum += x[j] * x[j];
      loud.push(Math.sqrt(sum / (m || 1)));
    }
    const top = loud.reduce((a, b) => Math.max(a, b), 0);
    if (top < 0.004) return null; // 沒有聲音
    const line = Math.max(0.003, top * 0.07);
    let from = loud.findIndex((v) => v > line),
      to = loud.length - 1;
    while (to > from && loud[to] <= line) to--;
    from = Math.max(0, from - 5) * win; // 前後各留一點
    to = Math.min(n, (to + 9) * win);
    const y = x.subarray(from, to);
    // 大小聲：說話的部分調到差不多一樣大，最大不破音
    let peak = 0,
      sum = 0,
      cnt = 0;
    for (const v of y) {
      peak = Math.max(peak, Math.abs(v));
      if (Math.abs(v) > line) {
        sum += v * v;
        cnt++;
      }
    }
    const rms = Math.sqrt(sum / (cnt || 1)) || 0.0001;
    const gain = Math.min(12, 0.2 / rms, 0.95 / (peak || 1));
    const pcm = new Int16Array(y.length),
      fade = Math.min(Math.round(r * 0.015), y.length >> 1);
    for (let i = 0; i < y.length; i++) {
      const edge = Math.min(1, i / fade, (y.length - 1 - i) / fade);
      pcm[i] = Math.round(Math.max(-1, Math.min(1, y[i] * gain * edge)) * 32767);
    }
    const wave = Array.from({ length: BARS }, (_, i) => {
      const a = Math.floor((i / BARS) * y.length),
        b = Math.floor(((i + 1) / BARS) * y.length);
      let m = 0;
      for (let j = a; j < b; j += 3) m = Math.max(m, Math.abs(y[j]) * gain);
      return Math.round(Math.min(1, m) * 100) / 100;
    });
    return { pcm, rate: r, ms: Math.round((y.length / r) * 1000), wave };
  }

  // ---------- 存在這台裝置 ----------
  const can = () => typeof g.indexedDB !== "undefined" && g.indexedDB !== null;
  function open() {
    return new Promise((ok, no) => {
      if (!can()) return no(Error("這個瀏覽器不能存錄音（可能是無痕模式）。"));
      const q = g.indexedDB.open(DB, 1);
      q.onupgradeneeded = () => q.result.createObjectStore(STORE, { keyPath: "id" });
      q.onsuccess = () => ok(q.result);
      q.onerror = () => no(q.error || Error("錄音打不開"));
    });
  }
  async function run(mode, op) {
    const db = await open();
    try {
      return await new Promise((ok, no) => {
        const t = db.transaction(STORE, mode),
          q = op(t.objectStore(STORE));
        t.oncomplete = () => ok(q && q.result);
        t.onerror = t.onabort = () => no(t.error || Error("沒有存好，可能是空間不夠了。"));
      });
    } finally {
      db.close();
    }
  }
  const count = () => {
    try {
      return Number(g.localStorage.getItem(FLAG)) || 0;
    } catch (_) {
      return 0;
    }
  };
  const setCount = (n) => {
    try {
      if (n) g.localStorage.setItem(FLAG, String(n));
      else g.localStorage.removeItem(FLAG);
    } catch (_) {
      // 記不了：下次打開家人的聲音那一頁會再數一次
    }
  };
  let list = null; // 讀進來的錄音（新的在前面）
  async function all(again = false) {
    if (list && !again) return list;
    const x = (await run("readonly", (s) => s.getAll())) || [];
    list = x.sort((a, b) => b.at - a.at);
    setCount(list.length);
    return list;
  }
  // c：{ who 誰說的, when, sid 說給誰（空的是每個孩子）, pcm, rate, ms, wave }
  async function add(c) {
    const have = await all();
    if (have.length >= MAX) throw Error(`最多錄 ${MAX} 句，先刪掉幾句不要的。`);
    if (!WHEN.includes(c.when)) throw Error("選一個什麼時候放。");
    const one = { id: `v-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`, at: Date.now(), who: Array.from(String(c.who || "").trim()).slice(0, 8).join("") || "家人", when: c.when, sid: String(c.sid || ""), pcm: c.pcm, rate: c.rate, ms: c.ms, wave: c.wave };
    await run("readwrite", (s) => s.put(one));
    await all(true);
    return one;
  }
  async function remove(id) {
    await run("readwrite", (s) => s.delete(id));
    await all(true);
  }
  // 刪掉一個孩子：說給他聽的那幾句一起刪（沒有錄過就不用打開資料庫）
  async function drop(sid) {
    if (!sid || !count() || !can()) return 0;
    const own = (await all(true)).filter((c) => c.sid === sid);
    if (!own.length) return 0;
    await run("readwrite", (s) => own.map((c) => s.delete(c.id))[0]);
    await all(true);
    return own.length;
  }
  async function clear() {
    list = null;
    setCount(0);
    if (can()) await run("readwrite", (s) => s.clear());
  }

  // ---------- 放出來 ----------
  let who = () => ({ sid: "", kid: false }); // app.js：現在是誰在學、是不是小孩
  const setup = (o) => {
    if (o && o.who) who = o.who;
  };
  const st = begin();
  let playing = null; // { stop }
  const talking = () => Boolean(L.Shadow && L.Shadow.talking && L.Shadow.talking());
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function play(c) {
    stop();
    if (!c || !L.Sfx || !L.Sfx.clip) return false;
    const x = new Float32Array(c.pcm.length);
    for (let i = 0; i < x.length; i++) x[i] = c.pcm[i] / 32768;
    const p = L.Sfx.clip(x, c.rate);
    playing = p;
    // 電腦開始念題目、孩子開始錄音：讓給它
    const watch = setInterval(() => (talking() || (L.Shadow && L.Shadow.recording && L.Shadow.recording())) && p.stop(), 180);
    const ok = await p.done;
    clearInterval(watch);
    if (playing === p) playing = null;
    return ok;
  }
  function stop() {
    if (playing) playing.stop();
    playing = null;
  }
  // 答對了（right、fixed、streak）、做完了（done）：輪到了才放。host：把「媽媽說」放在哪裡（稱讚的旁邊）。
  // 回傳有沒有放；放完才結束（大圖版要等它說完再往下）
  async function cue(what, host = null, delay = 700) {
    const p = who();
    if (what !== "done") st.since++;
    if (!p.kid || !count() || !due(what, st.since) || !L.Sfx || !L.Sfx.on()) return false;
    let clips;
    try {
      clips = await all();
    } catch (_) {
      return false;
    }
    const c = choose(clips, what, p.sid, st.last);
    if (!c) return false;
    st.since = 0;
    st.last = c.id;
    await wait(delay);
    for (let i = 0; i < 20 && talking(); i++) await wait(150); // 正在念題目：最多等三秒
    if (talking() || (host && !host.isConnected)) return false;
    const chip = tag(c, host);
    const ok = await play(c);
    chip.classList.add("is-done");
    setTimeout(() => chip.remove(), 900);
    return ok;
  }
  // 誰在說話：稱讚旁邊的小標籤，聲音放完就收起來
  function tag(c, host) {
    const el = document.createElement("span");
    el.className = `vo-tag${host ? "" : " is-float"}`;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = "<i></i><i></i><i></i><i></i><b></b>";
    el.querySelector("b").textContent = c.who;
    (host || document.body).appendChild(el);
    return el;
  }

  L.Voices = { DB, WHEN, MAX, LIMIT, RATE, BARS, begin, due, choose, tidy, can, count, all, add, remove, drop, clear, setup, play, stop, cue };
})(typeof window !== "undefined" ? window : globalThis);
