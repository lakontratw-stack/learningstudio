(function (g) {
  "use strict";
  // 自動同步的核心（2026-12-23）：什麼時候讀、什麼時候寫、兩台同時寫怎麼辦。
  // 不碰畫面，也不知道雲端是哪一家：雲端由 remote 提供（js/cloud.js 是 Firebase；測試用記憶體裡的假雲端）。
  //
  // 雲端長這樣：
  //   head：現在這一版的目錄 { fmt, rev, at, by, log, days, kids, parts }，parts[哪一份] = 內容的編號
  //   blobs/編號：那一份的內容（一段 JSON 文字）。編號不會重複使用，寫好就不再改
  //   days/名字：留底，那一天最後一版的 parts（可以回到那一天）。有哪幾份留底記在 head.days，舊的在前面
  // 寫入：先放新的內容，再換目錄。換目錄的時候會比對版本：別台先換過就不換，讀回來合併再試一次，所以不會蓋掉別人。
  // 底（base）：上次同步完的樣子，存在這台裝置；合併的規則在 js/merge.js。
  const L = (g.LS = g.LS || {});
  const FMT = 1; // 紀錄的格式變了（舊版的 App 會看不懂）就加一：舊版會停下來，請他先更新
  const LOG = 100; // 目錄裡記住最近幾次的代號（用來認出「其實有寫成功，只是沒等到回音」的那一次）
  const DAYS = 30; // 留底最多幾份
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (t) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const stampOf = (t) => {
    const d = new Date(t);
    return `${dayKey(t)}T${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  };
  // 內容的指紋（兩組 53 位元）：只用來看有沒有改過
  function hash(text) {
    const one = (seed) => {
      let a = 0xdeadbeef ^ seed,
        b = 0x41c6ce57 ^ seed;
      for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i);
        a = Math.imul(a ^ c, 2654435761);
        b = Math.imul(b ^ c, 1597334677);
      }
      a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
      b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
      return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
    };
    return one(7) + one(1013);
  }
  const hashOf = (id) => String(id).split("-")[0];
  const random = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 36).toString(36)).join("");
  const oops = (code, text) => Object.assign(Error(text), { code });

  // 這台現在的樣子，切成一份一份：Map(哪一份 → { json, h })。內容沒變的那幾份不用重算
  function cutter() {
    let last = new Map();
    return (state) => {
      const next = new Map();
      for (const [k, v] of L.Merge.split(state)) {
        const quick = JSON.stringify(v),
          old = last.get(k);
        if (old && old.quick === quick) next.set(k, old);
        else {
          const json = L.Merge.canon(v);
          next.set(k, { quick, json, h: hash(json) });
        }
      }
      last = next;
      return next;
    };
  }
  const build = (parts) => L.Merge.join(new Map([...parts].filter(([k]) => L.Merge.knownPart(k)).map(([k, x]) => [k, JSON.parse(x.json)])));
  // 自動同步上線以後才有的紀錄種類（新的加在後面）。舊版的底裡會有它不認得的紀錄，可是沒有放進這台；
  // 換成新版以後第一次同步，要當成「還沒收到的」重新讀一次，不然會以為是這台刪掉的，連雲端的一起刪掉
  const LATER = ["grow", "music", "bag"];
  const unread = (key, knows) => {
    const store = key.startsWith("kid:") ? key.slice(key.lastIndexOf(":") + 1) : "";
    return LATER.includes(store) && !(knows || []).includes(store);
  };
  // 這台裡面有沒有東西（全新的裝置沒有）
  const isEmpty = (s) => !s.students.length && !s.courses.length && !(s.vocab && s.vocab.sets.length);

  // remote：{ head(), blobs(ids), put({ id: 文字 }), swap(版本, 新目錄), drop(ids), day(名字), setDay(名字, parts), dropDay(名字) }
  // store：{ load(), save(值) }；app：{ get(), set(state), when(孩子) 最近一次在這台做事的時間 }；device：{ id }
  function create({ remote, store, app, device, now = () => Date.now(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)) }) {
    const cut = cutter();
    let base = null, // Map(哪一份 → { id, json })；null 是還沒同步過
      pending = null, // 寫出去了、還沒等到回音的那一次：{ cid, parts: Map, gone: [] }
      restart = false, // pending 是上次關掉以前留下來的
      ready = null,
      agreed = false, // 第一次遇到雲端已經有資料：家長看過、同意合起來了
      closed = false, // 停止同步了：跑到一半的也不再寫任何東西
      kept = { k: "", ids: new Set() }; // 最近一份留底用到的內容
    const issues = [];

    const load = () =>
      (ready =
        ready ||
        (async () => {
          const x = (await Promise.resolve(store.load()).catch(() => null)) || {};
          if (x.base) base = new Map(x.base.filter(([k]) => !unread(k, x.knows)));
          if (x.pending) {
            pending = { cid: x.pending.cid, parts: new Map(x.pending.parts), gone: x.pending.gone };
            restart = true;
          }
        })());
    const alive = () => {
      if (closed) throw oops("CLOSED", "已經停止同步了。");
    };
    const save = () => (alive(), store.save({ knows: LATER, base: base ? [...base] : null, pending: pending ? { cid: pending.cid, parts: [...pending.parts], gone: pending.gone } : null }));
    const quietly = (p) => p.catch(() => {}); // 清掉沒有人用的內容：沒清成也沒關係

    function check(head) {
      if (head && head.gone) throw oops("GONE", "雲端的資料已經刪除了。");
      if (head && head.fmt > FMT) throw oops("OLD", "另一台裝置已經是新版，請先更新這一台。");
      return head;
    }
    // 上一次寫出去、還沒等到回音就關掉了：目錄裡有那一次，就是寫成功了（不然會把自己做的事當成別台做的，多算一次）
    async function settle(head) {
      if (!pending) return head;
      const landed = (h) => Boolean(h && (h.log || []).includes(pending.cid));
      if (!landed(head) && restart) {
        await wait(2500); // 關掉前一刻才送出去的，可能還在路上
        head = check(await remote.head());
      }
      restart = false;
      if (landed(head)) {
        base = base || new Map();
        for (const [k, x] of pending.parts) base.set(k, x);
        for (const k of pending.gone) base.delete(k);
      } else quietly(remote.drop([...pending.parts.values()].map((x) => x.id)));
      pending = null;
      await save();
      return head;
    }

    // 目錄裡哪幾份和底不一樣（別台改過的）
    function incoming(head) {
      const mine = base || new Map();
      return {
        add: Object.entries(head.parts).filter(([k, id]) => !mine.has(k) || mine.get(k).id !== id),
        gone: [...mine.keys()].filter((k) => !(k in head.parts)),
      };
    }
    // 雲端的樣子：底加上改過的那幾份。讀到一半別台又換過，回傳 null
    async function fetchTheirs(head) {
      const { add, gone } = incoming(head);
      const got = add.length ? await remote.blobs(add.map(([, id]) => id)) : new Map();
      const parts = new Map(base || []);
      for (const [k, id] of add) {
        if (typeof got.get(id) !== "string") return null;
        parts.set(k, { id, json: got.get(id) });
      }
      for (const k of gone) parts.delete(k);
      return parts;
    }

    // ---------- 留底 ----------
    // 只要看最近的那一份：現在還在用的內容如果在更早的留底裡，一定也在最近的那一份裡
    async function keptIds(days) {
      const k = days.length ? days[days.length - 1].k : "";
      if (kept.k !== k) kept = { k, ids: new Set(k ? Object.values((await remote.day(k)) || {}) : []) };
      return kept.ids;
    }
    // 名字裡有版本：兩台同時留底的時候，手上是舊版的那一台不會把新的蓋掉
    async function keep(head, when) {
      const k = `${when}-${head.rev}`;
      await remote.setDay(k, head.parts);
      kept = { k, ids: new Set(Object.values(head.parts)) };
      return [...(head.days || []).filter((x) => x.k !== k), { k, at: head.at, by: head.by }];
    }
    // 每天第一次寫的時候，先把上一天最後的樣子留下來
    const keepDay = async (head) => (dayKey(head.at) === dayKey(now()) ? head.days || [] : keep(head, dayKey(head.at) + "T2400"));
    // 太舊的留底丟掉（還有別的留底在用的內容不丟）
    async function dropDays(list, after) {
      for (let i = 0; i < list.length; i++) {
        const old = await remote.day(list[i].k),
          next = await remote.day((list[i + 1] || after).k);
        if (!old || !next) continue;
        const used = new Set(Object.values(next));
        await remote.drop([...new Set(Object.values(old))].filter((id) => !used.has(id)));
        await remote.dropDay(list[i].k);
      }
    }

    // ---------- 寫 ----------
    function makeHead(head, parts, touched, days, cid) {
      const t = now();
      const kids = { ...((head && head.kids) || {}) };
      // 誰最近在哪一台學習：時間是真的在做的時候，不是傳上去的時候（離線練完，晚一點才連上）
      for (const k of touched)
        if (k.startsWith("kid:")) {
          const sid = k.slice(4, k.lastIndexOf(":")),
            when = Math.min(t, app.when ? app.when(sid) : t);
          if (when && (!kids[sid] || kids[sid].at <= when)) kids[sid] = { at: when, by: device.id };
        }
      const ids = new Set(JSON.parse((parts.get("students") || { json: "[]" }).json).map((x) => x.id));
      for (const k of Object.keys(kids)) if (!ids.has(k)) delete kids[k];
      return {
        fmt: FMT,
        rev: (head ? head.rev : 0) + 1,
        at: t,
        by: device.id,
        log: [...((head && head.log) || []).slice(1 - LOG), cid],
        days,
        kids,
        parts: Object.fromEntries([...parts].map(([k, x]) => [k, x.id])),
      };
    }
    // 把這台改過的放上去。null：沒有要放的；true：放好了；false：別台先寫了（再讀、再合、再試）
    async function push(head) {
      alive();
      const mine = cut(app.get()),
        had = base || new Map();
      const changed = [...mine].filter(([k, x]) => !had.has(k) || hashOf(had.get(k).id) !== x.h);
      const gone = [...had.keys()].filter((k) => !mine.has(k) && L.Merge.knownPart(k)); // 不認得的（新版才有的紀錄）不動它
      if (!changed.length && !gone.length) return null;
      const fresh = new Map(changed.map(([k, x]) => [k, { id: `${x.h}-${random(6)}`, json: x.json }]));
      const parts = new Map([...had, ...fresh]);
      for (const k of gone) parts.delete(k);
      let all = head ? await keepDay(head) : [];
      // 有孩子要被刪掉：先留一份，按錯了還回得來
      if (head && gone.some((k) => k.startsWith("kid:")) && (!all.length || all[all.length - 1].at !== head.at)) all = await keep(head, stampOf(now()));
      const cid = random(10);
      const next = makeHead(head, parts, [...fresh.keys()], all.slice(-DAYS), cid);
      const ids = [...fresh.values()].map((x) => x.id);
      pending = { cid, parts: fresh, gone };
      await save();
      await remote.put(Object.fromEntries([...fresh.values()].map((x) => [x.id, x.json])));
      let ok = await remote.swap(head ? head.rev : 0, next);
      // 斷線又連上的時候，同一次可能送了兩遍：第二遍會說「已經換過了」，其實就是自己換的
      if (!ok) ok = (((await remote.head()) || {}).log || []).includes(cid);
      pending = null;
      if (ok) base = parts;
      await save();
      if (!ok) {
        quietly(remote.drop(ids)); // 沒換成：剛剛放上去的內容沒有人用
        return false;
      }
      // 換掉的舊內容：留底還用得到的不刪
      const live = new Set(Object.values(next.parts));
      const old = head ? Object.values(head.parts).filter((id) => !live.has(id)) : [];
      if (old.length) {
        const still = await keptIds(next.days);
        quietly(remote.drop(old.filter((id) => !still.has(id))));
      }
      if (all.length > DAYS) quietly(dropDays(all.slice(0, -DAYS), next.days[0]));
      return true;
    }

    // ---------- 同步一次：讀別台的 → 合起來 → 放上去，直到兩邊一樣 ----------
    async function once() {
      await load();
      let got = false,
        sent = false,
        from = "", // 收到的是哪一台寫的
        missing = 0;
      for (let i = 0; i < 30; i++) {
        const head = await settle(check(await remote.head()));
        // 雲端是空的（第一台，或被清空了）：整份放上去。
        // 這台突然什麼都沒有：是瀏覽器把資料清掉了，不是家長全部刪掉，所以當成新的裝置，從雲端拿回來
        if (!head || (base && isEmpty(app.get()) && !isEmpty(build(base)))) base = null;
        const first = head && !base;
        if (first && !agreed && !isEmpty(app.get())) throw oops("MEET", "雲端已經有紀錄，請家長先看過再合起來。");
        const { add, gone } = head ? incoming(head) : { add: [], gone: [] };
        if (first || add.length || gone.length) {
          const theirs = await fetchTheirs(head);
          if (!theirs) {
            if (++missing > 8) throw Error("雲端少了一份資料，等一下再試。");
            await wait(200 * missing);
            continue;
          }
          // 從這裡到 app.set 中間不等待：合的一定是這台最新的樣子
          alive();
          const mine = app.get();
          const r = first && isEmpty(mine) ? { state: build(theirs), issues: [] } : L.Merge.merge(base ? build(base) : null, mine, build(theirs));
          issues.push(...r.issues);
          try {
            app.set(r.state);
          } catch (e) {
            if (e.code === "STALE") continue; // 同一台的另一個分頁剛寫過：用最新的再合一次
            throw e;
          }
          base = theirs;
          agreed = false;
          await save();
          got = true;
          from = head.by;
          continue;
        }
        const ok = await push(head);
        if (ok === null) return { got, sent, from, head };
        if (ok) sent = true;
      }
      throw Error("一直有別的裝置在寫，等一下再試。");
    }
    let running = null,
      again = false;
    // 一次只跑一個；跑到一半又有新的，就再跑一次
    function sync() {
      if (running) {
        again = true;
        return running;
      }
      running = (async () => {
        try {
          let r;
          do {
            again = false;
            r = await once();
          } while (again);
          return r;
        } finally {
          running = null;
        }
      })();
      return running;
    }

    // ---------- 第一次遇到雲端已經有資料 ----------
    // 給家長看：兩邊各有哪些孩子、哪些名字一樣
    async function meet() {
      await load();
      const head = check(await remote.head());
      if (!head || base) return null;
      const theirs = await fetchTheirs(head);
      if (!theirs) throw Error("雲端正在更新，請再試一次。");
      const [a, b] = [app.get(), build(theirs)];
      return { mine: a.students, theirs: b.students, mineState: a, theirState: b, same: L.Merge.matchUp(null, a, b).students };
    }
    // pairs：{ 這台的孩子編號: 雲端的孩子編號，或 "" 表示是不同的人 }
    async function agree(pairs = {}) {
      const theirs = build((await fetchTheirs(check(await remote.head()))) || new Map());
      const s = JSON.parse(JSON.stringify(app.get()));
      const taken = new Set(theirs.students.map((x) => L.Validator.nameKey(x.name)));
      const to = {};
      for (const st of s.students) {
        const id = pairs[st.id];
        if (id && id !== st.id) to[st.id] = id;
        else if (id === "") {
          const name = st.name;
          for (let n = 2; taken.has(L.Validator.nameKey(st.name)); n++) st.name = Array.from(name).slice(0, 18).join("") + n;
        }
      }
      const next = L.Merge.remap(s, { students: to });
      if (!L.Merge.same(next, app.get())) app.set(next);
      agreed = true;
      return sync();
    }

    // ---------- 回到以前 ----------
    // 先把現在的樣子留下來，再把那一天的內容當成這台的新內容
    async function restore(k) {
      await sync();
      const head = await remote.head(),
        old = await remote.day(k);
      const got = old ? await remote.blobs(Object.values(old)) : new Map();
      const parts = new Map();
      for (const [key, id] of Object.entries(old || {})) {
        if (typeof got.get(id) !== "string") throw Error("這一天的資料不完整，沒有更動任何東西。");
        parts.set(key, { id, json: got.get(id) });
      }
      if (!parts.size) throw Error("找不到這一天的資料。");
      const days = await keep(head, stampOf(now()));
      if (!(await remote.swap(head.rev, { ...head, rev: head.rev + 1, at: now(), by: device.id, days }))) throw Error("剛好有別的裝置在寫，請再按一次。");
      alive();
      const state = build(parts),
        who = app.get().currentStudent;
      state.currentStudent = state.students.some((x) => x.id === who) ? who : null;
      app.set(state);
      return sync();
    }
    // 登出：這台的紀錄留著，忘記上次同步的樣子
    async function forget() {
      closed = true;
      await (running || Promise.resolve()).catch(() => {});
      base = pending = null;
      await store.save(null);
    }
    return { sync, meet, agree, restore, forget, load, issues, linked: async () => (await load(), Boolean(base)), busy: () => Boolean(running) };
  }
  L.Sync = { FMT, DAYS, create, hash, dayKey, isEmpty };
})(window);
