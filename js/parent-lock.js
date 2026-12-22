(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 家長密碼：防止孩子不小心改到備課、單字本、孩子名單與備份。
  // 這是「防孩子誤觸」的鎖，不是資安防護：資料存在這台裝置上，懂得操作瀏覽器的人仍然看得到。
  // 密碼只存雜湊值；密碼與復原碼只記在這台裝置，不會跟著資料備份，換裝置還原後要重新設定。
  const KEY = "learning-studio-lite-v2:parent-lock";
  const FAIL_KEY = "learning-studio-lite-v2:parent-lock-fails";
  const SESSION_KEY = "learning-studio-lite-v2:parent-unlocked-until";
  // 「立即上鎖」的次數：任何一個分頁上鎖時加一，在這之前解鎖的分頁全部失效。
  const LOCKED_KEY = "learning-studio-lite-v2:parent-lock-round";
  const UNLOCK_MINUTES = 10;
  const MAX_FAILS = 5;
  const COOLDOWN_SECONDS = 60;
  const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // 沒有 I、L、O、0、1，抄寫時不會看錯

  // ---------- SHA-256（同步版本，UTF-8） ----------
  const K = [],
    H0 = [];
  (function constants() {
    const found = [];
    for (let n = 2; found.length < 64; n++)
      if (found.every((p) => n % p)) found.push(n);
    const word = 2 ** 32;
    found.forEach((p, i) => {
      if (i < 8) H0.push((Math.pow(p, 1 / 2) * word) | 0);
      K.push((Math.pow(p, 1 / 3) * word) | 0);
    });
  })();
  function utf8(text) {
    const out = [];
    for (const ch of String(text)) {
      const c = ch.codePointAt(0);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000)
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else
        out.push(
          0xf0 | (c >> 18),
          0x80 | ((c >> 12) & 63),
          0x80 | ((c >> 6) & 63),
          0x80 | (c & 63),
        );
    }
    return out;
  }
  const ror = (x, n) => (x >>> n) | (x << (32 - n));
  function sha256(text) {
    const bytes = utf8(text);
    const bitLength = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const hi = Math.floor(bitLength / 2 ** 32);
    for (const x of [hi, bitLength >>> 0])
      bytes.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255);
    const h = H0.slice();
    const w = new Array(64);
    for (let off = 0; off < bytes.length; off += 64) {
      for (let i = 0; i < 16; i++)
        w[i] =
          ((bytes[off + i * 4] << 24) |
            (bytes[off + i * 4 + 1] << 16) |
            (bytes[off + i * 4 + 2] << 8) |
            bytes[off + i * 4 + 3]) >>>
          0;
      for (let i = 16; i < 64; i++) {
        const s0 = ror(w[i - 15], 7) ^ ror(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = ror(w[i - 2], 17) ^ ror(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, gg, hh] = h;
      for (let i = 0; i < 64; i++) {
        const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
        const ch = (e & f) ^ (~e & gg);
        const t1 = (hh + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        hh = gg;
        gg = f;
        f = e;
        e = (d + t1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (t1 + t2) >>> 0;
      }
      [a, b, c, d, e, f, gg, hh].forEach((x, i) => (h[i] = (h[i] + x) >>> 0));
    }
    return h.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
  }

  // ---------- 家長密碼 ----------
  function defaultRandom(n) {
    const out = new Uint8Array(n);
    g.crypto.getRandomValues(out);
    return out;
  }
  const hex = (bytes) =>
    Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const validPin = (pin) => typeof pin === "string" && /^\d{4,8}$/.test(pin);
  const cleanCode = (code) =>
    String(code || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
  const formatCode = (code) => {
    const c = cleanCode(code);
    return c.length === 8 ? c.slice(0, 4) + "-" + c.slice(4) : c;
  };
  function create(opts = {}) {
    const now = opts.now || (() => Date.now());
    const random = opts.random || defaultRandom;
    const store = (kind) => {
      try {
        return opts[kind] !== undefined ? opts[kind] : g[kind + "Storage"];
      } catch (_) {
        return null;
      }
    };
    const local = store("local"),
      session = store("session");
    // 讀寫都包起來：無痕視窗或封鎖網站資料時，當作沒有設定，不讓整個 App 壞掉。
    const get = (s, k) => {
      try {
        return s ? s.getItem(k) : null;
      } catch (_) {
        return null;
      }
    };
    const put = (s, k, v) => {
      if (!s) throw Error("這個瀏覽器無法儲存家長密碼。");
      s.setItem(k, v);
    };
    const drop = (s, k) => {
      try {
        if (s) s.removeItem(k);
      } catch (_) {}
    };
    function record() {
      try {
        const r = JSON.parse(get(local, KEY));
        const ok =
          r &&
          r.v === 1 &&
          /^[0-9a-f]{32}$/.test(r.salt) &&
          /^[0-9a-f]{64}$/.test(r.hash) &&
          /^[0-9a-f]{32}$/.test(r.rsalt) &&
          /^[0-9a-f]{64}$/.test(r.rhash);
        return ok ? r : null;
      } catch (_) {
        return null;
      }
    }
    const isSet = () => Boolean(record());
    function fails() {
      try {
        const f = JSON.parse(get(local, FAIL_KEY));
        return f && Number.isFinite(f.count) && Number.isFinite(f.until)
          ? f
          : { count: 0, until: 0 };
      } catch (_) {
        return { count: 0, until: 0 };
      }
    }
    const waitSeconds = () =>
      Math.max(0, Math.ceil((fails().until - now()) / 1000));
    const round = () => Number(get(local, LOCKED_KEY)) || 0;
    // 這個分頁的解鎖：{until 到何時, round 解鎖時是第幾輪}；之後有分頁按過「立即上鎖」就不算數。
    function unlockedUntil() {
      try {
        const u = JSON.parse(get(session, SESSION_KEY));
        if (!u || !Number.isFinite(u.until) || u.round !== round()) return 0;
        return u.until;
      } catch (_) {
        return 0;
      }
    }
    const isUnlocked = () => !isSet() || unlockedUntil() > now();
    const required = () => !isUnlocked();
    function openSession() {
      try {
        put(
          session,
          SESSION_KEY,
          JSON.stringify({ round: round(), until: now() + UNLOCK_MINUTES * 60000 }),
        );
      } catch (_) {
        // 沒有 sessionStorage 時，這次就不記住解鎖狀態（每次都要輸入）。
      }
    }
    function touch() {
      if (isSet() && isUnlocked()) openSession();
    }
    // 立即上鎖：這台裝置上所有已解鎖的分頁都一起上鎖。
    function lock() {
      drop(session, SESSION_KEY);
      try {
        put(local, LOCKED_KEY, String(round() + 1));
      } catch (_) {}
    }
    function mustBeUnlocked() {
      if (!isUnlocked()) throw Error("請先輸入家長密碼。");
    }
    function newCode() {
      const bytes = random(8);
      let code = "";
      for (const b of bytes) code += CODE_ALPHABET[b % CODE_ALPHABET.length];
      return code;
    }
    function write(pin, code, keep) {
      const salt = hex(random(16));
      const next = {
        v: 1,
        salt,
        hash: sha256(salt + "|" + pin),
        rsalt: keep ? keep.rsalt : hex(random(16)),
        rhash: keep ? keep.rhash : null,
        createdAt: keep ? keep.createdAt : new Date(now()).toISOString(),
        updatedAt: new Date(now()).toISOString(),
      };
      if (!keep) next.rhash = sha256(next.rsalt + "|" + code);
      put(local, KEY, JSON.stringify(next));
    }
    function checkPin(pin) {
      if (!validPin(pin)) throw Error("家長密碼要是 4 到 8 位數字。");
    }
    // 第一次設定：回傳復原碼（只顯示這一次，請家長抄下來）。
    function setPin(pin) {
      if (isSet()) throw Error("已經設定過家長密碼，請改用「修改密碼」。");
      checkPin(pin);
      const code = newCode();
      write(pin, code, null);
      drop(local, FAIL_KEY);
      openSession();
      return formatCode(code);
    }
    function changePin(pin) {
      mustBeUnlocked();
      const r = record();
      if (!r) throw Error("還沒有設定家長密碼。");
      checkPin(pin);
      write(pin, null, r);
      openSession();
    }
    function newRecoveryCode() {
      mustBeUnlocked();
      const r = record();
      if (!r) throw Error("還沒有設定家長密碼。");
      const code = newCode();
      const rsalt = hex(random(16));
      put(
        local,
        KEY,
        JSON.stringify({
          ...r,
          rsalt,
          rhash: sha256(rsalt + "|" + code),
          updatedAt: new Date(now()).toISOString(),
        }),
      );
      return formatCode(code);
    }
    function remove() {
      mustBeUnlocked();
      drop(local, KEY);
      drop(local, FAIL_KEY);
      drop(local, LOCKED_KEY);
      drop(session, SESSION_KEY);
    }
    function failed() {
      const f = fails();
      const count = f.count + 1;
      const until =
        count % MAX_FAILS === 0 ? now() + COOLDOWN_SECONDS * 1000 : f.until;
      try {
        put(local, FAIL_KEY, JSON.stringify({ count, until }));
      } catch (_) {}
      return count % MAX_FAILS === 0
        ? { ok: false, reason: "cooldown", wait: COOLDOWN_SECONDS }
        : { ok: false, reason: "wrong", left: MAX_FAILS - (count % MAX_FAILS) };
    }
    function attempt(match) {
      const r = record();
      if (!r) return { ok: true };
      const wait = waitSeconds();
      if (wait > 0) return { ok: false, reason: "cooldown", wait };
      if (!match(r)) return failed();
      drop(local, FAIL_KEY);
      return { ok: true };
    }
    function unlock(pin) {
      const result = attempt(
        (r) => validPin(pin) && sha256(r.salt + "|" + pin) === r.hash,
      );
      if (result.ok) openSession();
      return result;
    }
    // 忘記密碼：用復原碼設定新密碼，並換一組新的復原碼（舊的可能被看過）。
    function recover(code, pin) {
      checkPin(pin);
      const c = cleanCode(code);
      const result = attempt(
        (r) => c.length === 8 && sha256(r.rsalt + "|" + c) === r.rhash,
      );
      if (!result.ok) return result;
      const fresh = newCode();
      drop(local, KEY);
      write(pin, fresh, null);
      openSession();
      return { ok: true, code: formatCode(fresh) };
    }
    function status() {
      return {
        set: isSet(),
        unlocked: isUnlocked(),
        wait: waitSeconds(),
        minutesLeft: isSet()
          ? Math.max(0, Math.ceil((unlockedUntil() - now()) / 60000))
          : 0,
      };
    }
    return {
      KEY,
      FAIL_KEY,
      SESSION_KEY,
      LOCKED_KEY,
      UNLOCK_MINUTES,
      MAX_FAILS,
      COOLDOWN_SECONDS,
      sha256,
      validPin,
      formatCode,
      isSet,
      isUnlocked,
      required,
      status,
      setPin,
      changePin,
      newRecoveryCode,
      remove,
      unlock,
      recover,
      touch,
      lock,
      create,
    };
  }
  L.ParentLock = create();
})(typeof window !== "undefined" ? window : globalThis);
