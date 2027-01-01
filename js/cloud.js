(function (g) {
  "use strict";
  // 自動同步接到 Firebase（2026-12-23）：登入、連線、一個瀏覽器只讓一個分頁同步、什麼時候該同步。
  // 核心在 js/sync.js，合併的規則在 js/merge.js，畫面在 js/cloud-ui.js。
  // Firebase 的程式（js/vendor/firebase.js）只有登入以後才載入；沒有用同步的家庭，什麼都不會連出去。
  const L = (g.LS = g.LS || {});
  const KEY = "learning-studio-lite-v2:cloud"; // 這台登入了誰、這台叫什麼：{ uid, email, id, name, at }
  const CONF = "learning-studio-lite-v2:cloud-config"; // 在畫面上貼的設定
  const SDK = "js/vendor/firebase.js";
  const DB = "learning-studio-cloud";

  const read = (k) => {
    try {
      return JSON.parse(g.localStorage.getItem(k) || "null");
    } catch (_) {
      return null;
    }
  };
  const write = (k, v) => {
    try {
      if (v === null) g.localStorage.removeItem(k);
      else g.localStorage.setItem(k, JSON.stringify(v));
    } catch (_) {}
  };
  const random = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 36).toString(36)).join("");

  // ---------- 專案的設定 ----------
  // 從 Firebase 主控台複製來的一段（const firebaseConfig = { … };）挑出要用的欄位
  function parseConfig(text) {
    const out = {};
    for (const k of ["apiKey", "authDomain", "databaseURL", "projectId", "appId"]) {
      const m = new RegExp(`["']?${k}["']?\\s*:\\s*["']([^"']{3,200})["']`).exec(String(text || ""));
      if (m) out[k] = m[1].trim();
    }
    if (!out.apiKey || !out.projectId) throw Error("找不到 apiKey 和 projectId。請把 firebaseConfig = { … } 整段貼上來。");
    // 先註冊應用程式、後開資料庫的時候，設定裡沒有資料庫網址
    if (!out.databaseURL) out.databaseURL = `https://${out.projectId}-default-rtdb.asia-southeast1.firebasedatabase.app`;
    if (!/^https:\/\/[a-z0-9.-]+\.(?:firebasedatabase\.app|firebaseio\.com)\/?$/.test(out.databaseURL)) throw Error("資料庫的網址看起來不對，請整段重新複製一次。");
    return out;
  }
  const config = () => L.CloudConfig || read(CONF);
  function setConfig(text) {
    write(CONF, text === null ? null : parseConfig(text));
    tell({ phase: config() ? "off" : "none", error: "" });
  }

  // ---------- 現在的樣子 ----------
  // phase：none 還沒有專案、off 沒有登入、wait 正在連、other 別的分頁在同步、meet 等家長看過再合、on 開著
  const st = { phase: "none", online: false, busy: false, at: 0, error: "", stop: "", uid: "", email: "", name: "", id: "", head: null, devices: {}, move: null };
  const fans = new Set();
  function tell(patch) {
    Object.assign(st, patch);
    for (const f of fans)
      try {
        f(st);
      } catch (e) {
        console.error(e);
      }
  }
  const on = (f) => (fans.add(f), () => fans.delete(f));

  // 這一頁的安全規則擋掉了 Firebase：本機伺服器是更新前就開著的
  let walled = false;
  if (g.document && g.document.addEventListener)
    g.document.addEventListener("securitypolicyviolation", (e) => {
      if (/firebase|identitytoolkit|securetoken/.test(e.blockedURI || "")) walled = true;
    });
  // 錯誤說成家長看得懂、知道下一步的話
  function say(e) {
    const code = String((e && e.code) || ""),
      text = String((e && e.message) || e || "");
    if (walled) return "這個視窗是更新前就開著的，還連不到同步的資料庫。請關掉 Learning Studio，再打開一次（用 start.command 的話，再雙擊一次）。";
    if (/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(code)) return "email 或密碼不對，請再檢查一次。";
    if (/too-many-requests/.test(code)) return "試太多次了，請等幾分鐘再試。";
    if (/user-disabled/.test(code)) return "這個帳號在 Firebase 被停用了。";
    if (/operation-not-allowed|configuration-not-found|admin-restricted/.test(code)) return "專案還沒有打開「電子郵件/密碼」登入：到 Firebase 的 Authentication，在「登入方式」啟用。";
    if (/api-key|invalid-app|app-deleted/.test(code)) return "專案的設定不對（apiKey），請重新複製一次 firebaseConfig。";
    if (/network-request-failed|^NET$|unavailable/.test(code) || /offline|network|timeout/i.test(text)) return "現在連不上網路，連上以後會自動補上。";
    if (/permission.?denied/i.test(code + text)) return "資料庫的規則改過了，這個帳號讀寫不了：到 Firebase 的 Realtime Database，在「規則」分頁換回原來那一段，再按「發布」。";
    if (code === "FULL") return "這台裝置的瀏覽器空間滿了，別台的新紀錄放不進來：到「資料管理 › 瀏覽器空間」騰出空間。";
    return text || "同步沒有成功，等一下會再試。";
  }

  // ---------- 存在這台裝置：上次同步完的樣子（IndexedDB，比 localStorage 放得下） ----------
  function idb(uid) {
    const open = () =>
      new Promise((ok, no) => {
        const q = g.indexedDB.open(DB, 1);
        q.onupgradeneeded = () => q.result.createObjectStore("kv");
        q.onsuccess = () => ok(q.result);
        q.onerror = () => no(q.error);
      });
    const run = async (mode, fn) => {
      const db = await open();
      try {
        return await new Promise((ok, no) => {
          const t = db.transaction("kv", mode),
            q = fn(t.objectStore("kv"));
          t.oncomplete = () => ok(q && q.result);
          t.onerror = t.onabort = () => no(t.error);
        });
      } finally {
        db.close();
      }
    };
    return {
      load: () => run("readonly", (s) => s.get(uid)),
      save: (x) => run("readwrite", (s) => (x ? s.put(x, uid) : s.delete(uid))),
    };
  }

  // ---------- Firebase ----------
  let F = null,
    fb = null,
    loading = null;
  const sdk = () =>
    (loading =
      loading ||
      new Promise((ok, no) => {
        if (g.LSFire) return ok(g.LSFire);
        const s = g.document.createElement("script");
        s.src = SDK;
        s.onload = () => ok(g.LSFire);
        s.onerror = () => {
          loading = null;
          no(Object.assign(Error("同步的程式沒有載入，請連上網路再試一次。"), { code: "NET" }));
        };
        g.document.head.append(s);
      }));
  async function open() {
    if (fb) return fb;
    const c = config();
    if (!c) throw Error("還沒有接上 Firebase 專案。");
    F = await sdk();
    const app = F.initializeApp({ apiKey: c.apiKey, authDomain: c.authDomain, databaseURL: c.databaseURL, projectId: c.projectId, appId: c.appId }, "learning-studio");
    const auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
    F.forceWebSockets();
    const db = F.getDatabase(app, c.databaseURL);
    if (c.test) {
      F.connectAuthEmulator(auth, `http://${c.test}:9099`, { disableWarnings: true });
      F.connectDatabaseEmulator(db, c.test, 9000);
    }
    return (fb = { app, auth, db });
  }
  const limit = (p, ms = 60000) => {
    let t;
    return Promise.race([p, new Promise((_, no) => (t = setTimeout(() => no(Object.assign(Error("timeout"), { code: "NET" })), ms)))]).finally(() => clearTimeout(t));
  };
  // 雲端的動作（js/sync.js 要的 remote）
  function remoteOf(db, uid) {
    const at = (path) => F.ref(db, `homes/${uid}/${path}`);
    const unpack = (v) => (v && typeof v.v === "string" ? JSON.parse(v.v) : null);
    const pack = (h) => ({ rev: h.rev, at: F.serverTimestamp(), by: h.by || "", v: JSON.stringify(h) });
    let onHead = () => {},
      onLost = () => {},
      latest,
      failed = null;
    const waiting = [];
    const stops = [
      F.onValue(
        at("head"),
        (snap) => {
          latest = unpack(snap.val());
          waiting.splice(0).forEach((f) => f());
          onHead(latest);
        },
        (e) => {
          failed = e;
          waiting.splice(0).forEach((f) => f());
          onLost(e);
        },
      ),
    ];
    return {
      listen: (a, b) => ((onHead = a), (onLost = b)),
      stop: () => stops.forEach((f) => f()),
      async head() {
        if (latest === undefined && !failed) await limit(new Promise((ok) => waiting.push(ok)), 30000);
        if (failed) throw failed;
        return latest ? JSON.parse(JSON.stringify(latest)) : null;
      },
      async blobs(ids) {
        const list = await limit(Promise.all(ids.map((id) => F.get(at("blobs/" + id)))));
        return new Map(list.map((s, i) => [ids[i], s.val()]).filter(([, v]) => typeof v === "string"));
      },
      put: (map) => F.update(at("blobs"), map),
      // 版本對了才換；不先改自己這邊的樣子（applyLocally: false），聽到的都是雲端真的有的
      swap: async (rev, next) => {
        const r = await F.runTransaction(at("head"), (cur) => ((cur ? cur.rev : 0) === rev ? pack(next) : undefined), { applyLocally: false });
        return r.committed;
      },
      drop: (ids) => (ids.length ? F.update(at("blobs"), Object.fromEntries(ids.map((id) => [id, null]))) : Promise.resolve()),
      day: async (k) => {
        const v = (await limit(F.get(at("days/" + k)))).val();
        return typeof v === "string" ? JSON.parse(v) : null;
      },
      setDay: (k, parts) => F.set(at("days/" + k), JSON.stringify(parts)),
      dropDay: (k) => F.remove(at("days/" + k)),
      devices: () => at("devices"),
      root: () => F.ref(db, `homes/${uid}`),
      at,
      pack,
    };
  }

  // ---------- 這台裝置 ----------
  function deviceName() {
    const n = g.navigator || {},
      ua = n.userAgent || "";
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && n.maxTouchPoints > 1)) return "iPad";
    if (/iPhone/.test(ua)) return "iPhone";
    if (/Android/.test(ua)) return /Mobile/.test(ua) ? "Android 手機" : "Android 平板";
    if (/Macintosh/.test(ua)) return "Mac";
    if (/Windows/.test(ua)) return "Windows 電腦";
    return "這台裝置";
  }

  const deviceKind = () => (/iPad|平板/.test(deviceName()) ? "tablet" : /iPhone|手機/.test(deviceName()) ? "phone" : "laptop");

  // ---------- 開著的時候 ----------
  let hooks = null, // app.js 給的：{ get, set, blocked }
    engine = null,
    remote = null,
    offs = [],
    release = null,
    skew = 0,
    timer = 0,
    due = 0,
    first = 0,
    fails = 0,
    touched = 0,
    moves = 0,
    lastDone = 0; // 這台最近一次有人做事（不算從別台收到的）
  const session = () => read(KEY);
  function plan(ms) {
    const t = Date.now() + ms;
    if (timer && due <= t) return;
    clearTimeout(timer);
    due = t;
    timer = setTimeout(run, ms);
  }
  // 這台的紀錄變了：停手一下子就傳；一直在做，最久八秒傳一次
  function changed() {
    const t = Date.now();
    if (hooks) lastDone = t; // 剛打開時 App 自己整理的不算
    if (!engine) return;
    first = first || t;
    clearTimeout(timer);
    timer = 0;
    plan(Math.max(0, Math.min(1500, first + 8000 - t)));
  }
  const flush = () => {
    if (!timer) return;
    clearTimeout(timer);
    run();
  };
  async function run() {
    clearTimeout(timer);
    timer = due = first = 0;
    // 這台的資料讀不出來的時候絕對不同步（手上是空的，會被當成全部刪掉）
    if (!engine || st.stop || hooks.blocked()) return;
    if (!st.online) return;
    tell({ busy: true });
    try {
      const r = await engine.sync();
      if (!engine) return;
      fails = 0;
      // 剛剛有紀錄送到（別台來的）或送出去（這台的）：畫面上的信照著走一趟
      if (r.got || r.sent) st.move = { n: ++moves, by: r.got && r.from ? r.from : session().id };
      tell({ phase: "on", busy: false, at: Date.now(), error: "", head: r.head });
      touch(r.sent);
    } catch (e) {
      if (!engine) return;
      if (e.code === "MEET") return tell({ phase: "meet", busy: false, error: "" });
      if (e.code === "OLD" || e.code === "GONE") return tell({ phase: "on", busy: false, stop: e.code, error: e.message });
      console.warn("同步", e);
      tell({ busy: false, error: say(e) });
      plan(Math.min(120000, 4000 * 2 ** Math.min(5, fails++)));
    }
  }
  // 這個孩子最近一次學習的時間：紀錄裡有寫；今天剛做的，用這台最後一次有人做事的時間（準到分）
  function when(sid) {
    const t = Date.parse(L.Profiles.lastActive(hooks.get(), sid) || "") || 0;
    return t && lastDone && L.Sync.dayKey(t) === L.Sync.dayKey(lastDone) ? lastDone + skew : t;
  }
  // 讓別台知道這台叫什麼、最近什麼時候同步過
  function touch(force) {
    const t = Date.now();
    if (!force && t - touched < 300000) return;
    touched = t;
    const s = session();
    if (s) F.update(remote.at("devices/" + s.id), { n: s.name, k: deviceKind(), at: F.serverTimestamp() }).catch(() => {});
  }

  async function attach(uid) {
    // 同一個瀏覽器開好幾個分頁：只有一個在同步，其他的會從 localStorage 收到
    if (g.navigator && g.navigator.locks) {
      let got = false;
      const mine = new Promise((ok) =>
        g.navigator.locks
          .request("learning-studio-cloud", () => {
            got = true;
            ok();
            return new Promise((r) => (release = r));
          })
          .catch(ok),
      );
      await Promise.race([mine, new Promise((ok) => setTimeout(ok, 400))]);
      if (!got) tell({ phase: "other", busy: false, error: "" });
      await mine;
      if (!session() || session().uid !== uid) return void (release && release());
    }
    const s = session();
    remote = remoteOf(fb.db, uid);
    engine = L.Sync.create({
      remote,
      store: idb(uid),
      app: { get: hooks.get, set: hooks.set, when },
      device: { id: s.id },
      now: () => Date.now() + skew,
    });
    offs = [
      F.onValue(F.ref(fb.db, ".info/serverTimeOffset"), (x) => (skew = Number(x.val()) || 0)),
      F.onValue(F.ref(fb.db, ".info/connected"), (x) => {
        tell({ online: x.val() === true });
        if (st.online) plan(30);
      }),
      F.onValue(remote.devices(), (x) => tell({ devices: x.val() || {} }), () => {}),
      () => remote.stop(),
    ];
    remote.listen(
      (h) => {
        if (h && st.head && h.rev === st.head.rev) return;
        plan(60);
      },
      (e) => tell({ error: say(e), busy: false }),
    );
    tell({ phase: "wait", stop: "", uid, email: s.email, name: s.name, id: s.id });
  }
  function detach() {
    clearTimeout(timer);
    timer = due = first = 0;
    offs.splice(0).forEach((f) => f());
    engine = remote = null;
    if (release) release();
    release = null;
    tell({ head: null, devices: {}, online: false, busy: false, stop: "", at: 0 });
  }

  // ---------- 登入、登出 ----------
  // 資料庫的規則：自己的地方讀得到，別人的地方讀不到。太寬（誰都讀得到）就不把孩子的紀錄放上去
  async function guard(uid) {
    const can = (path) => limit(F.get(F.ref(fb.db, path)), 20000).then(
      () => true,
      (e) => {
        if (/permission/i.test(String(e && e.message))) return false;
        throw e;
      },
    );
    if (!(await can(`homes/${uid}/head`))) throw Error("資料庫的規則還沒有貼好：到 Firebase 的 Realtime Database，按下面的「複製規則」，貼到「規則」分頁，再按「發布」。");
    if (await can(`homes/check-${random(8)}`)) throw Error("資料庫的規則太寬了，任何人都讀得到，所以沒有把紀錄放上去。到 Firebase 的 Realtime Database，按下面的「複製規則」，貼到「規則」分頁，再按「發布」。");
  }
  async function signIn(email, password) {
    if (!hooks) throw Error("現在不能登入。");
    if (hooks.blocked()) throw Error("這台的資料讀不出來，先到資料管理下載原始備份。");
    const { auth, db } = await open().catch((e) => {
      throw Error(say(e));
    });
    let user;
    try {
      F.goOnline(db);
      user = (await F.signInWithEmailAndPassword(auth, String(email).trim(), String(password))).user;
      await guard(user.uid);
      const head = (await limit(F.get(F.ref(db, `homes/${user.uid}/head`)))).val();
      // 以前按過「刪除雲端的資料」：家長再登入一次，就是要重新開始
      if (head && JSON.parse(head.v).gone) await F.remove(F.ref(db, `homes/${user.uid}/head`));
    } catch (e) {
      if (user) F.signOut(auth).catch(() => {});
      await new Promise((ok) => setTimeout(ok, 80)); // 被安全規則擋掉的通知會晚一點點到
      throw Error(say(e));
    }
    const old = session();
    write(KEY, { uid: user.uid, email: user.email || String(email).trim(), id: (old && old.id) || "d" + random(8), name: (old && old.name) || deviceName() });
    detach();
    tell({ phase: "wait", error: "" });
    await attach(user.uid);
    // 等到有結果：連上了、要家長看過、或是說得出哪裡不對
    return new Promise((ok) => {
      const done = () => ["on", "meet", "other"].includes(st.phase) || (st.error && !st.busy);
      if (done()) return ok(st.phase);
      const off = on(() => done() && (off(), ok(st.phase)));
    });
  }
  async function signOut() {
    const e = engine;
    detach(); // 先放開：從這一刻起，雲端來的東西不會再寫進這台
    const s = session();
    write(KEY, s ? { id: s.id, name: s.name } : null); // 記得這台叫什麼，下次登入不用再取
    tell({ phase: config() ? "off" : "none", uid: "", email: "", error: "" });
    if (e) await e.forget().catch(() => {});
    if (fb) {
      await F.signOut(fb.auth).catch(() => {});
      F.goOffline(fb.db);
    }
  }
  // 清除這台的資料：停止同步，這台記住的樣子和「合起來以前」的備份也一起刪掉
  async function clean() {
    await signOut();
    write(KEY, null);
    if (g.indexedDB) await new Promise((ok) => (g.indexedDB.deleteDatabase(DB).onsuccess = ok));
  }
  // 刪除雲端的資料：留一個「刪掉了」的記號，別台才不會又放回去
  async function wipe() {
    if (!remote) throw Error("還沒有登入。");
    const head = (await remote.head()) || { rev: 0 };
    await F.update(remote.root(), { head: remote.pack({ fmt: L.Sync.FMT, rev: head.rev + 1, gone: true }), blobs: null, days: null, devices: null, bag: null });
    await signOut();
  }
  async function resetPassword(email) {
    const { auth } = await open();
    await F.sendPasswordResetEmail(auth, String(email).trim()).catch((e) => {
      throw Error(say(e));
    });
  }
  function rename(name) {
    const s = session();
    const n = String(name || "").replace(/\s+/g, " ").trim().slice(0, 20);
    if (!s || !n) throw Error("請寫這台的名字，例如：客廳的平板");
    write(KEY, { ...s, name: n });
    tell({ name: n });
    touched = 0;
    if (remote) touch(true);
  }

  // app.js 打開的時候叫一次。以前登入過就接著同步
  async function init(h) {
    hooks = h;
    if (!config()) return tell({ phase: "none" });
    const s = session();
    if (!s || !s.uid) return tell({ phase: "off", name: (s && s.name) || deviceName() });
    tell({ phase: "wait", email: s.email, name: s.name, id: s.id });
    try {
      const { auth } = await open();
      const user = await new Promise((ok) => {
        const off = F.onAuthStateChanged(auth, (u) => {
          setTimeout(() => off());
          ok(u);
        });
      });
      if (!user || user.uid !== s.uid) return tell({ phase: "off", error: "登入過期了，請再登入一次。這台的紀錄都還在。" });
      await attach(user.uid);
    } catch (e) {
      tell({ phase: "wait", error: say(e) });
      g.addEventListener("online", () => init(h), { once: true });
    }
  }
  const linked = () => Boolean(session() && session().uid);
  // 紀錄以外、家裡每一台都要有的東西（學校教材的教材包，js/bag/store.js）放在同一個家的 homes/{uid}/bag/。
  // 還沒連上、還沒按過「合起來」的時候是 null
  let crate = null;
  function box() {
    if (!remote || !fb || st.phase !== "on" || st.stop) return (crate = null);
    if (crate && crate.of === remote) return crate;
    const mine = remote, uid = st.uid, ok = (path) => { if (!/^bag\//.test(path)) throw Error("這裡只能放教材"); return path; };
    return (crate = {
      of: mine,
      get: async (path) => (await limit(F.get(mine.at(ok(path))))).val(),
      update: (map) => limit(F.update(mine.root(), (Object.keys(map).forEach(ok), map))),
      listen: (path, f) => F.onValue(mine.at(ok(path)), (x) => f(x.val()), () => {}),
      uid,
    });
  }

  L.Cloud = {
    KEY,
    CONF,
    DB,
    init,
    config,
    parseConfig,
    setConfig,
    status: () => st,
    on,
    say,
    linked,
    box,
    signIn,
    signOut,
    clean,
    wipe,
    rename,
    resetPassword,
    changed,
    flush,
    now: () => {
      plan(0);
    },
    meet: () => engine.meet(),
    // 合起來以前，這台先自己留一份（存在這台的 IndexedDB，「自動同步」那一頁可以下載）
    before: () => (session() && session().uid ? idb("before:" + session().uid).load() : Promise.resolve(null)),
    agree: async (pairs) => {
      tell({ busy: true });
      try {
        await idb("before:" + session().uid).save({ at: Date.now(), text: JSON.stringify(hooks.get()) });
        await engine.agree(pairs);
      } finally {
        tell({ busy: false });
      }
      plan(0);
    },
    restore: async (k) => {
      await engine.restore(k);
      plan(0);
    },
    resume: () => {
      if (engine && !st.stop) plan(0);
    },
  };
})(window);
