(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 看圖猜字的圖（2026-11-28）。兩種：
  // 1. 內建的圖：孩子入門的字，用 ChatGPT（Codex app）一次畫好、每張都人工看過，放在 pics/，清單在 js/pics-manifest.js
  //    （tools/pics.cjs 產生）。一張 2×2 四格圖，用的時候切成四張。家長覺得哪張不對，可以在這台裝置關掉（不出這一題）。
  // 2. 自己加的圖（選用）：家長複製請求給 ChatGPT，請它畫一張四格圖，再匯入這裡；App 把它切成四張（或直接用四張圖），
  //    家長確認四張圖都對得上這個字，看圖猜字才會出這一題。同一個字兩種都有時，用自己加的。
  // 自己加的圖和關掉的內建圖只存在這台裝置（IndexedDB、localStorage），不會上傳，也不在資料備份裡；清除資料時一起刪掉。
  // 自己加的圖一個字一筆：{ k（字的代號，L.Vocab.key）, word, zh, tiles: [4 張 JPEG（Blob）], ok（家長確認過）, at }
  const DB = "learning-studio-pics";
  const STORE = "pics";
  const OFF_KEY = "learning-studio-lite-v2:pics-off"; // 家長關掉的內建圖：["w:robot", …]
  const SIZE = 320; // 每一張存成 320×320
  const MAX_FILE = 20 * 1024 * 1024;
  const clean = (x) => String(x == null ? "" : x).normalize("NFC").replace(/\s+/g, " ").trim();
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);

  // ---------- 內建的圖 ----------
  // 清單：{ "w:robot": "pics/robot.jpg?v=內容雜湊前 8 碼" }。格式不對的略過。
  const SRC = /^pics\/([a-z]{3,12})\.jpg(?:\?v=[0-9a-f]{8})?$/;
  function manifest() {
    const m = L.PicsManifest && L.PicsManifest.files;
    const out = {};
    if (!m || typeof m !== "object" || Array.isArray(m)) return out;
    for (const [k, src] of Object.entries(m)) {
      const hit = typeof src === "string" && SRC.exec(src);
      if (hit && k === "w:" + hit[1]) out[k] = src;
    }
    return out;
  }
  function store() {
    try {
      return g.localStorage || null;
    } catch (_) {
      return null;
    }
  }
  // 家長關掉的內建圖（這台裝置）
  function offKeys() {
    const ls = store();
    if (!ls) return new Set();
    try {
      const v = JSON.parse(ls.getItem(OFF_KEY) || "[]");
      return new Set(Array.isArray(v) ? v.filter((k) => typeof k === "string" && /^w:[a-z]{3,12}$/.test(k)) : []);
    } catch (_) {
      return new Set();
    }
  }
  function setOff(k, off) {
    if (!own(manifest(), k)) throw Error("沒有這個字的內建圖。");
    const ls = store();
    if (!ls) throw Error("這個瀏覽器不能記住設定（可能是無痕模式）。");
    const set = offKeys();
    if (off) set.add(k);
    else set.delete(k);
    try {
      if (set.size) ls.setItem(OFF_KEY, JSON.stringify(Array.from(set).sort()));
      else ls.removeItem(OFF_KEY);
    } catch (_) {
      throw Error("沒有存好，請再試一次。");
    }
    return set.has(k);
  }
  // 可以出題的內建圖：{ k: 網址 }（不含關掉的）
  function builtins() {
    const off = offKeys();
    const out = {};
    for (const [k, src] of Object.entries(manifest())) if (!off.has(k)) out[k] = src;
    return out;
  }
  // 全部的內建圖（家長的頁面用）：[{ k, src, off }]，照字母排
  function builtinList() {
    const off = offKeys();
    return Object.entries(manifest())
      .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
      .map(([k, src]) => ({ k, src, off: off.has(k) }));
  }
  // 拿一張內建的四格圖，切成四張（Blob）
  async function builtinTiles(src) {
    if (typeof src !== "string" || !SRC.test(src)) throw Error("圖片的網址不對。");
    let res;
    try {
      res = await g.fetch(src);
    } catch (_) {
      throw Error("圖片載入不了，請確認網路連線。");
    }
    if (!res.ok) throw Error("圖片載入不了（" + res.status + "）。");
    const blob = new Blob([await res.arrayBuffer()], { type: "image/jpeg" });
    return tilesFrom([blob]);
  }

  // 給 ChatGPT 的請求：四格都和這個字有關、每一格不一樣、圖裡不要有字（不然直接看到答案）
  function prompt(word, zh, adult = false) {
    const w = clean(word),
      z = clean(zh);
    return [
      "請幫我畫一張正方形的圖，平均分成 2×2 四格，格子之間留白色的細線。",
      `四格都和英文單字「${w}」（${z}）有關，每一格畫一個不一樣的畫面，讓${adult ? "學英文的大人" : "小學生"}看四張圖就猜得到是這個字。`,
      "圖裡不要出現任何文字、字母或數字。",
      "不要畫有名的卡通或遊戲角色，也不要有品牌的標誌、圖案或真實 App 的圖示。",
      "風格：明亮、乾淨的扁平插畫，背景簡單。",
    ].join("\n");
  }
  // 一筆資料對不對（存進去以前檢查）
  function valid(rec) {
    if (!rec || typeof rec !== "object") return false;
    if (typeof rec.k !== "string" || !rec.k || typeof rec.word !== "string" || !clean(rec.word)) return false;
    if (typeof rec.zh !== "string" || typeof rec.ok !== "boolean" || typeof rec.at !== "string" || !Number.isFinite(Date.parse(rec.at))) return false;
    if (!Array.isArray(rec.tiles) || rec.tiles.length !== 4) return false;
    return rec.tiles.every((t) => t && typeof t === "object" && typeof t.size === "number" && t.size > 0);
  }

  // ---------- 存在這台裝置（IndexedDB） ----------
  const available = () => typeof g.indexedDB !== "undefined" && g.indexedDB !== null;
  let opening = null;
  function open() {
    if (!available()) return Promise.reject(Error("這個瀏覽器不能存圖片（可能是無痕模式）。"));
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      let req;
      try {
        req = g.indexedDB.open(DB, 1);
      } catch (e) {
        opening = null;
        reject(Error("這個瀏覽器不能存圖片：" + e.message));
        return;
      }
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: "k" });
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          opening = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        opening = null;
        reject(Error("打不開存圖片的地方：" + (req.error ? req.error.message : "")));
      };
      req.onblocked = () => {
        opening = null;
        reject(Error("存圖片的地方被另一個分頁占用，請關掉其他分頁再試一次。"));
      };
    });
    return opening;
  }
  // 做一件事（op 回傳 IDBRequest），完成時給結果
  function run(mode, op) {
    return open().then(
      (db) =>
        new Promise((resolve, reject) => {
          let t;
          try {
            t = db.transaction(STORE, mode);
          } catch (e) {
            reject(e);
            return;
          }
          const r = op(t.objectStore(STORE));
          t.oncomplete = () => resolve(r ? r.result : undefined);
          t.onerror = () => reject(t.error || Error("沒有存好"));
          t.onabort = () => reject(t.error || Error("沒有存好（空間可能不夠）"));
        }),
    );
  }
  // 全部的字（不含圖）：[{ k, word, zh, ok, at }]
  const list = () => run("readonly", (st) => st.getAll()).then((all) => (all || []).filter(valid).map((x) => ({ k: x.k, word: x.word, zh: x.zh, ok: x.ok, at: x.at })));
  const get = (k) => run("readonly", (st) => st.get(k)).then((x) => (valid(x) ? x : null));
  function put(rec) {
    if (!valid(rec)) return Promise.reject(Error("圖片的資料不完整，請重新匯入。"));
    return run("readwrite", (st) => st.put(rec));
  }
  // 家長確認：四張圖都對得上這個字
  const confirm = (k) =>
    get(k).then((x) => {
      if (!x) throw Error("找不到這個字的圖，請重新匯入。");
      return put({ ...x, ok: true, at: new Date().toISOString() });
    });
  const remove = (k) => run("readwrite", (st) => st.delete(k));
  // 清除資料時：全部刪掉（自己加的圖、關掉的內建圖）
  function clear() {
    const ls = store();
    if (ls)
      try {
        ls.removeItem(OFF_KEY);
      } catch (_) {
        /* 沒辦法存取就算了 */
      }
    if (!available()) return Promise.resolve();
    return run("readwrite", (st) => st.clear()).catch(() => undefined);
  }

  // ---------- 匯入：變成四張正方形的圖 ----------
  // 一張圖：先裁成正方形，再切成 2×2 四份（每份往內縮一點，去掉格線）。四張圖：各自裁成正方形（多的不用）。
  function readImage(file) {
    if (!file || !/^image\//.test(file.type || "")) return Promise.reject(Error("請選圖片檔（JPG、PNG、WebP）。"));
    if (file.size > MAX_FILE) return Promise.reject(Error("圖片太大了（超過 20 MB）。"));
    if (typeof g.createImageBitmap === "function") return g.createImageBitmap(file).catch(() => viaImg(file));
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(Error("讀不出這張圖，請換一張試試。"));
      };
      img.src = url;
    });
  }
  function cut(img, x, y, side) {
    const c = document.createElement("canvas");
    c.width = SIZE;
    c.height = SIZE;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.drawImage(img, x, y, side, side, 0, 0, SIZE, SIZE);
    return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(Error("圖片轉不出來，請換一張試試。"))), "image/jpeg", 0.86));
  }
  async function tilesFrom(files) {
    const list = Array.from(files || []).filter(Boolean);
    if (!list.length) throw Error("請選一張四格圖，或四張圖。");
    if (list.length >= 4) {
      const out = [];
      for (const f of list.slice(0, 4)) {
        const img = await readImage(f);
        const side = Math.min(img.width, img.height);
        out.push(await cut(img, (img.width - side) / 2, (img.height - side) / 2, side));
      }
      return out;
    }
    if (list.length > 1) throw Error("請選一張四格圖，或剛好四張圖。");
    const img = await readImage(list[0]);
    const side = Math.min(img.width, img.height);
    if (side < 200) throw Error("圖片太小了，請用大一點的圖。");
    const x0 = (img.width - side) / 2,
      y0 = (img.height - side) / 2,
      half = side / 2,
      inset = half * 0.035;
    const out = [];
    for (const [cx, cy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ])
      out.push(await cut(img, x0 + cx * half + inset, y0 + cy * half + inset, half - inset * 2));
    return out;
  }

  L.Pics = { SIZE, OFF_KEY, prompt, valid, manifest, offKeys, setOff, builtins, builtinList, builtinTiles, available, list, get, put, confirm, remove, clear, tilesFrom };
})(typeof window !== "undefined" ? window : globalThis);
