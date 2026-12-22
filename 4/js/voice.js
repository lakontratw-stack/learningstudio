(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 錄好的語音（例如用 OmniVoice 做的）：有這一句的音檔就播音檔，沒有或播不出來時，
  // 由 app.js 改用瀏覽器內建的語音念。
  // - 音檔放在 audio/en/，檔名是這句話的代號 key(text)，例如 audio/en/3f2a9c1d.mp3。
  // - 有哪些音檔記在 js/audio-manifest.js（執行 node tools/voice.cjs --manifest 產生）。
  // - 要錄哪些句子：node tools/voice.cjs 會列出內建的單字、例句和語塊（audio/texts.tsv）。
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  // 同一句話：不分大小寫、全形半形、彎引號和多餘的空白
  const norm = (t) =>
    String(t == null ? "" : t)
      .normalize("NFKC")
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  // FNV-1a（32 位元）：同一句話一定得到同一個 8 位的代號
  function key(text) {
    const s = norm(text);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
  }
  const files = () => {
    const m = L.AudioManifest;
    return m && m.files && typeof m.files === "object" ? m.files : {};
  };
  function url(text) {
    if (!norm(text)) return null;
    const k = key(text);
    const f = files();
    return own(f, k) && /^[0-9a-f]{8}\.(?:mp3|m4a|wav|ogg)$/.test(f[k]) ? "audio/en/" + f[k] : null;
  }
  let current = null;
  function stop() {
    const a = current;
    current = null;
    if (!a) return;
    try {
      a.pause();
    } catch (_) {
      // 已經停了
    }
  }
  // 播放這一句：Promise 播完時給 true；沒有音檔、讀不到或播不出來時給 false（讓 app.js 改用內建語音）
  function play(text) {
    stop();
    const src = url(text);
    if (!src || typeof g.Audio !== "function") return Promise.resolve(false);
    return new Promise((resolve) => {
      let a;
      try {
        a = new g.Audio(src);
      } catch (_) {
        resolve(false);
        return;
      }
      current = a;
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        if (current === a) current = null;
        resolve(ok);
      };
      a.onended = () => done(true);
      a.onerror = () => done(false);
      try {
        const p = a.play();
        if (p && typeof p.catch === "function") p.catch(() => done(false));
      } catch (_) {
        done(false);
      }
    });
  }
  L.Voice = { key, norm, url, play, stop, has: (t) => Boolean(url(t)), count: () => Object.keys(files()).length };
})(typeof window !== "undefined" ? window : globalThis);
