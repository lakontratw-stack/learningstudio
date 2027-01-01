(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 我念念看的評價：系統聽孩子念完，告訴他念得怎麼樣。分兩層：
  // 1. 聲音檢查（每台裝置都有、不連網）：在這台裝置上分析剛錄好的那段，看聲音大小、快慢、
  //    中間有沒有停太久、有沒有念完。
  // 2. 每個字的比對（語音辨識，家長在家長專區選）：交給瀏覽器內建的語音辨識，把聽到的英文
  //    和要念的句子一個字一個字比對，給一到三顆星，標出系統沒聽清楚的字。
  //    - local（預設）：只用瀏覽器「在裝置上」的辨識（例如新版 Chrome，要先下載英文語言包），聲音不離開這台裝置。
  //    - cloud：裝置上不能辨識時，交給瀏覽器的雲端語音服務（Chrome 是 Google、Safari 是 Apple、Edge 是 Microsoft）。
  //    - off：只做聲音檢查。
  // 錄音和辨識結果都不存；設定只存在這台裝置（不放進資料備份）。
  // 語音辨識看的是「系統聽不聽得懂」，不是發音老師：孩子的聲音、口音都可能被聽錯，所以評語一律用鼓勵的說法。
  const KEY = "learning-studio-lite-v2:hear";
  // 這台裝置的這個瀏覽器：語音辨識一起聽的時候，「我念念看」錄不到聲音（Safari）。記下瀏覽器版本，換版本會再試一次。
  const BUSY_KEY = KEY + "-busy";
  const MODES = ["local", "cloud", "off"];
  const LANG = "en-US";
  const WAIT = 4000; // 念完以後，最多再等辨識結果幾毫秒
  const STATES = ["available", "downloadable", "downloading", "unavailable"];
  let known = "unknown"; // 裝置上的英文辨識：available | downloadable | downloading | unavailable | unknown
  let checking = null; // 正在確認裝置上能不能辨識（Promise）
  let current = null; // 正在聽的那一次

  // ---------- 設定（只存在這台裝置） ----------
  function mode() {
    try {
      const v = g.localStorage.getItem(KEY);
      return MODES.includes(v) ? v : "local";
    } catch (_) {
      return "local";
    }
  }
  function setMode(v) {
    if (!MODES.includes(v)) throw Error("不認得的設定：" + v);
    try {
      g.localStorage.setItem(KEY, v);
      return true;
    } catch (_) {
      return false;
    }
  }

  // ---------- 瀏覽器的語音辨識 ----------
  const api = () => g.SpeechRecognition || g.webkitSpeechRecognition || null;
  const supported = () => Boolean(api());
  // 能不能指定「只在裝置上辨識」（Web Speech API 的 processLocally）
  const canLocal = (R = api()) =>
    Boolean(R && typeof R.available === "function" && R.prototype && "processLocally" in R.prototype);
  // 語音辨識能不能直接聽「我念念看」的麥克風（start(track)）：有 processLocally 的瀏覽器（Chrome）可以。
  // 不行的瀏覽器（Safari）語音辨識自己開麥克風，WebKit 會把別的麥克風 mute，錄到的聲音會變成 0。
  const shares = (R = api()) => canLocal(R);
  const agent = () => String((g.navigator && g.navigator.userAgent) || "");
  // 這個瀏覽器是不是已經知道「不能一邊錄音一邊辨識」
  function busy() {
    try {
      const v = JSON.parse(g.localStorage.getItem(BUSY_KEY) || "null");
      return Boolean(v && v.ua === agent());
    } catch (_) {
      return false;
    }
  }
  function setBusy(on) {
    try {
      if (on) g.localStorage.setItem(BUSY_KEY, JSON.stringify({ ua: agent(), at: new Date().toISOString() }));
      else g.localStorage.removeItem(BUSY_KEY);
      return true;
    } catch (_) {
      return false;
    }
  }
  // 只比對英文：有中文字的句子只做聲音檢查
  const english = (text) => {
    const s = String(text || "");
    return /[a-z]/i.test(s) && !/[　-鿿豈-﫿]/.test(s);
  };
  // 雲端辨識是哪一家的服務（只用來寫說明；猜不到就說「瀏覽器的」）
  function vendor(nav = g.navigator) {
    const ua = String((nav && nav.userAgent) || "");
    if (/\b(iPhone|iPad|iPod)\b/.test(ua)) return "Apple"; // iPhone、iPad 上的瀏覽器都用 Apple 的
    if (/Edg\//.test(ua)) return "Microsoft";
    if (/OPR\/|Opera/.test(ua)) return "";
    if (/Chrome\/|Chromium\//.test(ua)) return "Google";
    if (/Safari\//.test(ua) && /Version\//.test(ua)) return "Apple";
    return "";
  }
  // 這台裝置能不能在裝置上辨識英文：{ api, localApi, local, vendor }
  async function status() {
    const R = api();
    if (!R) return { api: false, localApi: false, local: "unavailable", vendor: vendor() };
    let local = "unavailable";
    if (canLocal(R)) {
      try {
        local = String(await R.available({ langs: [LANG], processLocally: true }));
      } catch (_) {
        local = "unavailable";
      }
      if (!STATES.includes(local)) local = "unavailable";
    }
    known = local;
    return { api: true, localApi: canLocal(R), local, vendor: vendor() };
  }
  // 第一次用到時先確認一次（不用等）；之後照這個結果決定在哪裡辨識
  function prepare() {
    if (!checking && api() && mode() !== "off") checking = status().catch(() => null);
    return checking || Promise.resolve(null);
  }
  // 下載裝置上的英文辨識（瀏覽器自己下載語言包）。要在按鈕的點擊裡呼叫。
  async function install() {
    const R = api();
    if (!canLocal(R) || typeof R.install !== "function") return false;
    let ok = false;
    try {
      ok = Boolean(await R.install({ langs: [LANG], processLocally: true }));
    } catch (_) {
      ok = false;
    }
    checking = status().catch(() => null);
    await checking;
    return ok;
  }
  // 這一次要不要辨識、在哪裡辨識：{ via: "local" | "cloud" }，或 { skip: 原因 }
  function route(text) {
    const m = mode();
    if (m === "off") return { skip: "off" };
    const R = api();
    if (!R) return { skip: "no-api" };
    if (!english(text)) return { skip: "not-english" };
    const local = canLocal(R);
    if (local && (known === "available" || (known === "unknown" && m === "local"))) return { via: "local" };
    // 已經知道這個瀏覽器一邊辨識，錄音就沒有聲音：只錄音（家長專區可以再試一次）
    if (m === "cloud") return !local && busy() ? { skip: "busy-mic" } : { via: "cloud" };
    return { skip: local ? "local-" + known : "no-local" };
  }
  // 錄音的麥克風一直沒有聲音（js/shadow.js 的 onSilent，第 n 次）。語音辨識自己開麥克風的瀏覽器（Safari），
  // 重新開了一次麥克風還是沒有聲音，就先停掉語音辨識，把麥克風讓給錄音（孩子要聽得到自己的聲音）。
  // 回傳之後要用的 listening：停掉時換成不辨識的（skip "busy-mic"、released: true），不然是原本的。
  function release(listening, n) {
    if (!listening || !listening.via || n < 2 || shares()) return listening;
    listening.abort();
    return { via: null, skip: "busy-mic", released: true, stop: () => Promise.resolve(null), abort() {} };
  }
  // 念完：停掉語音辨識以後錄到了聲音，表示這個瀏覽器不能一邊錄音一邊辨識，記下來（之後只錄音）。記下了回傳 true
  function settle(listening, sound) {
    if (!listening || !listening.released || !sound || !sound.heard) return false;
    return setBusy(true);
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // 開始聽（錄音開始時呼叫）。opts.stream：錄音用的麥克風，瀏覽器支援時語音辨識直接聽這支，
  // 不用再開一次麥克風（不支援的瀏覽器會忽略，自己開麥克風）。
  // stop() 在念完、麥克風關掉之前呼叫（重複呼叫拿到同一個結果）：
  // { via, segments: [[{ transcript, confidence }, …], …], error }；abort() 不要結果。
  // 不辨識時回傳 { via: null, skip: 原因 }，stop() 給 null。
  function listen(text, opts = {}) {
    abort();
    const plan = route(text);
    if (!plan.via) return { via: null, skip: plan.skip, stop: () => Promise.resolve(null), abort() {} };
    const R = api();
    const stream = opts && opts.stream;
    const track = stream && typeof stream.getAudioTracks === "function" ? stream.getAudioTracks()[0] || null : null;
    const segs = [];
    let error = null;
    let rec = null;
    let restarts = 0;
    let state = "on"; // on：還在念；stopping：念完了，等結果；done
    let result = null;
    let finish;
    const done = new Promise((resolve) => (finish = resolve));
    const s = { via: plan.via, skip: null };
    const end = () => {
      rec = null;
      state = "done";
      finish();
    };
    const heardSome = () => segs.some((a) => a && a.length);
    const make = () => {
      const r = new R();
      r.lang = LANG;
      r.continuous = true;
      r.interimResults = true;
      r.maxAlternatives = 5;
      if (plan.via === "local") r.processLocally = true;
      else if ("processLocally" in r) r.processLocally = false;
      const offset = segs.length; // 重新開始辨識時，新的結果接在後面
      r.onresult = (e) => {
        if (rec !== r) return;
        const list = (e && e.results) || [];
        for (let i = (e && e.resultIndex) || 0; i < list.length; i++) {
          const res = list[i];
          if (!res) continue;
          const alts = [];
          for (let k = 0; k < (res.length || 0); k++) {
            const a = res[k] || (typeof res.item === "function" ? res.item(k) : null);
            const t = a && typeof a.transcript === "string" ? a.transcript.trim() : "";
            if (t) alts.push({ transcript: t, confidence: Number(a.confidence) || 0 });
          }
          segs[offset + i] = alts;
        }
      };
      r.onerror = (e) => {
        if (rec !== r) return;
        const code = String((e && e.error) || "error");
        if (code === "no-speech" || code === "aborted") return;
        // 念完、正在收尾時才出的錯（例如麥克風剛關掉）：已經聽到的照用
        if (!(state === "stopping" && heardSome()) && !error) error = code;
        // 有些瀏覽器出錯以後不會再通知結束：直接當作結束
        end();
        try {
          r.abort();
        } catch (_) {
          // 已經停了
        }
      };
      r.onend = () => {
        if (rec !== r) return;
        // 還在念，辨識卻自己停了（例如開頭安靜太久）：再開一次，接著聽
        if (state === "on" && !error && restarts < 3) {
          restarts++;
          try {
            begin();
            return;
          } catch (_) {
            // 開不了就算了，用已經聽到的
          }
        }
        end();
      };
      return r;
    };
    const begin = () => {
      if (L.Shadow && L.Shadow.free) L.Shadow.free(); // Safari：說過「只放聲音」就開不了麥克風
      let r = make();
      rec = r;
      if (track && track.readyState === "live") {
        try {
          r.start(track);
          return;
        } catch (_) {
          // 不能直接聽這支麥克風：換一個，讓瀏覽器自己開麥克風
          r = make();
          rec = r;
        }
      }
      r.start();
    };
    try {
      begin();
    } catch (_) {
      error = "start";
      end();
    }
    const release = () => {
      if (current === s) current = null;
    };
    s.stop = (wait = WAIT) => {
      if (result) return result;
      if (state === "on") {
        state = "stopping";
        try {
          if (rec) rec.stop();
          else finish();
        } catch (_) {
          finish();
        }
      }
      result = Promise.race([done, sleep(wait)]).then(() => {
        // 等太久：不等了，用已經聽到的
        if (rec) {
          const r = rec;
          rec = null;
          try {
            r.abort();
          } catch (_) {
            // 已經停了
          }
        }
        state = "done";
        release();
        return { via: plan.via, segments: segs.filter((a) => a && a.length), error };
      });
      return result;
    };
    s.abort = () => {
      state = "done";
      if (rec) {
        const r = rec;
        rec = null;
        try {
          r.abort();
        } catch (_) {
          // 已經停了
        }
      }
      finish();
      release();
    };
    current = s;
    return s;
  }
  // 換頁、離開分頁：不聽了
  function abort() {
    if (current) current.abort();
  }

  // ---------- 把句子拆成要比對的字 ----------
  const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
  const TENS = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  function spell(n) {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
    if (n < 1000) return ONES[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + spell(n % 100) : "");
    if (n < 1e6) return spell(Math.floor(n / 1000)) + " thousand" + (n % 1000 ? " " + spell(n % 1000) : "");
    return String(n);
  }
  const ORD = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" };
  function ordinal(n) {
    const w = spell(n).split(" ");
    const last = w.pop();
    w.push(ORD[last] || (last.endsWith("y") ? last.slice(0, -1) + "ieth" : last + "th"));
    return w.join(" ");
  }
  const ABBR = { mr: "mister", mrs: "missus", ms: "miz", dr: "doctor" };
  // 英式拼法換成美式（辨識都寫美式）
  const SPELLING = {
    colour: "color", colours: "colors", colourful: "colorful", favourite: "favorite", favourites: "favorites",
    favour: "favor", centre: "center", centres: "centers", metre: "meter", metres: "meters", litre: "liter",
    theatre: "theater", grey: "gray", neighbour: "neighbor", neighbours: "neighbors", honour: "honor",
    labour: "labor", behaviour: "behavior", flavour: "flavor", humour: "humor", harbour: "harbor",
    realise: "realize", realised: "realized", organise: "organize", organised: "organized",
    recognise: "recognize", apologise: "apologize", analyse: "analyze", travelling: "traveling",
    travelled: "traveled", traveller: "traveler", jewellery: "jewelry", programme: "program", tyre: "tire",
    cheque: "check", aeroplane: "airplane", practise: "practice", defence: "defense", licence: "license",
    catalogue: "catalog", okay: "ok",
  };
  // 同音的字：辨識常常寫成另一個同音的字，算念對
  const SAME = {};
  "to too two|there their theyre|your youre|for four|one won|eight ate|right write|here hear|no know|new knew|by buy bye|see sea|meet meat|week weak|sun son|flower flour|i eye|hole whole|where wear|weather whether|blue blew|male mail|pair pear|peace piece|plane plain|tail tale|wait weight|sale sail|road rode|rain reign rein|deer dear|our hour|be bee|tea tee|night knight|not knot|made maid|cent sent scent|bear bare|fair fare|flew flu|break brake|steal steel|stair stare|toe tow|heal heel|would wood|aunt ant|berry bury|sell cell|nose knows|past passed|through threw|which witch|high hi|die dye|so sew sow"
    .split("|")
    .forEach((set) => {
      const list = set.split(" ");
      list.forEach((w) => (SAME[w] = list[0]));
    });
  // 縮寫的完整說法（不分大小寫、去掉撇號）：don't ↔ do not
  const EXPAND = {};
  "dont=do not|doesnt=does not|didnt=did not|cant=can not|cannot=can not|wont=will not|isnt=is not|arent=are not|wasnt=was not|werent=were not|havent=have not|hasnt=has not|hadnt=had not|wouldnt=would not|shouldnt=should not|couldnt=could not|mustnt=must not|im=i am|ive=i have|ill=i will|id=i would,i had|youre=you are|youve=you have|youll=you will|youd=you would|hes=he is,he has|shes=she is,she has|its=it is,it has|were=we are|weve=we have|well=we will|theyre=they are|theyve=they have|theyll=they will|theyd=they would|thats=that is|whats=what is|wheres=where is|whos=who is|hows=how is|theres=there is|heres=here is|lets=let us|alright=all right|gonna=going to|wanna=want to"
    .split("|")
    .forEach((pair) => {
      const [k, v] = pair.split("=");
      EXPAND[k] = v.split(",");
    });
  // 一個字拆成小寫的字：數字、時間、序數念成英文（3 → three、7:30 → seven thirty、1st → first）
  function piece(p) {
    p = p.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
    if (!p) return [];
    let m;
    if ((m = p.match(/^(\d{1,2}):(\d{2})$/))) {
      const mm = Number(m[2]);
      return (spell(Number(m[1])) + (mm === 0 ? " oclock" : mm < 10 ? " oh " + ONES[mm] : " " + spell(mm))).split(" ");
    }
    if (/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(p)) p = p.replace(/,/g, "");
    if ((m = p.match(/^(\d+)(?:\.(\d+))?$/))) {
      const out = spell(Number(m[1])).split(" ");
      if (m[2]) out.push("point", ...Array.from(m[2], (d) => ONES[Number(d)]));
      return out;
    }
    if ((m = p.match(/^(\d+)(?:st|nd|rd|th)$/))) return ordinal(Number(m[1])).split(" ");
    return p
      .split(/[^a-z0-9']+/)
      .map((x) => x.replace(/^'+|'+$/g, ""))
      .filter(Boolean);
  }
  // 整段文字拆成小寫的字（標點、大小寫、連字號都不管）。
  // strict（聽寫用）：照寫的樣子比，數字、縮寫、符號都不換成英文字
  function words(text, strict = false) {
    let s = String(text || "").normalize("NFKC").toLowerCase();
    s = s.replace(/[‘’ʼ`´]/g, "'").replace(/[‐-―−]/g, "-");
    if (strict)
      return s
        .split(/[\s\-/]+/)
        .map((p) => p.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ""))
        .filter(Boolean);
    s = s.replace(/\b(mrs|mr|ms|dr)\./g, (_, a) => ABBR[a] + " ").replace(/\b([ap])\.m\./g, "$1m");
    s = s
      .replace(/\$\s?(\d[\d,]*(?:\.\d+)?)/g, "$1 dollars")
      .replace(/(\d[\d,]*(?:\.\d+)?)\s?%/g, "$1 percent")
      .replace(/&/g, " and ")
      .replace(/\+/g, " plus ");
    const out = [];
    for (const p of s.split(/[\s\-/]+/)) out.push(...piece(p));
    return out;
  }
  // 比對用的字：raw 去掉撇號、換成美式拼法；key 再把同音的字換成同一個。
  // strict（聽寫用）：照寫的樣子比，同音字、英式拼法、撇號都要寫對
  function tok(t, d = -1, strict = false) {
    if (strict) return { text: t, raw: t, key: t, d, strict: true };
    let raw = t.replace(/'/g, "");
    raw = SPELLING[raw] || ABBR[raw] || raw;
    return { text: t, raw, key: SAME[raw] || raw, d };
  }
  const tokens = (text, strict = false) => words(text, strict).map((t) => tok(t, -1, strict));
  const NUMBER = new Set([...ONES, ...TENS.filter(Boolean), "hundred", "thousand"]);
  // 要念的句子：show 是畫面上的每個字（含標點），toks 是要比對的字，d 指回畫面上的第幾個字
  function target(text, strict = false) {
    const show = String(text || "").trim().split(/\s+/).filter(Boolean);
    const list = [];
    show.forEach((w, d) => words(w, strict).forEach((t) => list.push(tok(t, d, strict))));
    if (strict) return { show, toks: list };
    // one hundred and five：數字中間的 and 念不念都可以，不算分
    const toks = list.filter(
      (t, i) =>
        !(
          t.key === "and" &&
          i > 0 &&
          i < list.length - 1 &&
          ["hundred", "thousand"].includes(list[i - 1].key) &&
          NUMBER.has(list[i + 1].key)
        ),
    );
    return { show, toks };
  }

  // ---------- 兩個字像不像 ----------
  function lev(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++)
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  // 去掉常見的字尾：apples → apple、liked → like、running → run
  function stem(w) {
    let s = w;
    if (s.length > 4 && s.endsWith("ies")) s = s.slice(0, -3) + "y";
    else if (s.length > 4 && /(?:s|x|z|ch|sh)es$/.test(s)) s = s.slice(0, -2);
    else if (s.length > 5 && s.endsWith("ing")) s = s.slice(0, -3).replace(/([^aeiou])\1$/, "$1");
    else if (s.length > 4 && s.endsWith("ed")) s = s.slice(0, -2).replace(/([^aeiou])\1$/, "$1");
    else if (s.length > 3 && s.endsWith("s") && !s.endsWith("ss")) s = s.slice(0, -1);
    return s.replace(/e$/, "");
  }
  // 粗略的「聽起來」：常見的拼法換成同一個音，母音併成一個（ship 和 sheep 一樣）
  function sounds(w) {
    let s = w.replace(/[^a-z]/g, "");
    s = s.replace(/^kn/, "n").replace(/^wr/, "r").replace(/^wh/, "w").replace(/^ps/, "s");
    s = s
      .replace(/ph/g, "f")
      .replace(/ck/g, "k")
      .replace(/tch/g, "ch")
      .replace(/dge/g, "j")
      .replace(/gh/g, "")
      .replace(/q/g, "k")
      .replace(/x/g, "ks");
    s = s.replace(/c(?=[eiy])/g, "s").replace(/c/g, "k");
    if (s.length > 2) s = s.replace(/e$/, "");
    return s.replace(/[aeiouy]+/g, "a").replace(/(.)\1+/g, "$1");
  }
  // 不一樣、但很接近的字：同一個字的變化（apple／apples）、聽起來差不多（ship／sheep）、只差一個字母
  function near(a, b) {
    if (!a || !b || a === b) return false;
    if (stem(a) === stem(b)) return true;
    const sa = sounds(a);
    const sb = sounds(b);
    if (sa && sa === sb) return true;
    const n = Math.min(a.length, b.length);
    if (n >= 3 && lev(a, b) <= 1) return true;
    if (n >= 6 && lev(a, b) <= 2) return true;
    return n >= 4 && Math.min(sa.length, sb.length) >= 3 && lev(sa, sb) <= 1 && lev(a, b) <= 2;
  }
  function same(a, b) {
    if (a.key === b.key) return true;
    if (a.strict || b.strict) return false;
    const ea = EXPAND[a.raw];
    const eb = EXPAND[b.raw];
    return Boolean(ea && eb && ea.some((x) => eb.includes(x)));
  }
  // 一個字對上兩個字：everyday ↔ every day、don't ↔ do not、cannot ↔ can not
  function joins(one, x, y) {
    if (one.strict) return false;
    if (one.raw === x.raw + y.raw || one.key === x.key + y.key) return true;
    const e = EXPAND[one.raw];
    return Boolean(e && e.includes(x.raw + " " + y.raw));
  }

  // ---------- 一個字一個字比對 ----------
  // 編輯距離的對齊：念對 0、很接近 0.45、念成別的字 1、漏念 1、多念一個字 0.7（多念不扣分，只影響對齊）
  const COST = { ok: 0, close: 0.45, miss: 1, del: 1, ins: 0.7 };
  function align(T, H) {
    const n = T.length;
    const m = H.length;
    const W = m + 1;
    const cost = new Float64Array((n + 1) * W).fill(Infinity);
    const step = new Array((n + 1) * W);
    cost[0] = 0;
    const relax = (k, c, how, from) => {
      if (c < cost[k] - 1e-9) {
        cost[k] = c;
        step[k] = { how, from };
      }
    };
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const k = i * W + j;
        const c = cost[k];
        if (c === Infinity) continue;
        if (i < n && j < m) {
          const how = same(T[i], H[j]) ? "ok" : near(T[i].raw, H[j].raw) ? "close" : "miss";
          relax(k + W + 1, c + COST[how], how, k);
        }
        if (i < n && j + 1 < m && joins(T[i], H[j], H[j + 1])) relax(k + W + 2, c, "ok", k);
        if (i + 1 < n && j < m && joins(H[j], T[i], T[i + 1])) relax(k + 2 * W + 1, c, "ok2", k);
        if (i < n) relax(k + W, c + COST.del, "del", k);
        if (j < m) relax(k + 1, c + COST.ins, "ins", k);
      }
    // 從終點往回走，標出每個要念的字
    const marks = new Array(n);
    let k = n * W + m;
    while (k > 0) {
      const st = step[k];
      const pi = Math.floor(st.from / W);
      const pj = st.from % W;
      const j = k % W;
      if (st.how === "del") marks[pi] = { status: "miss", heard: "" };
      else if (st.how === "ok2") marks[pi] = marks[pi + 1] = { status: "ok", heard: H[pj].text };
      else if (st.how !== "ins")
        marks[pi] = { status: st.how, heard: H.slice(pj, j).map((h) => h.text).join(" ") };
      k = st.from;
    }
    return marks;
  }
  const VALUE = { ok: 1, close: 0.5, miss: 0 };
  const speakable = (w) => w.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, "") || w;
  // 把要念的句子和辨識出來的幾種說法比對，取最好的一種：
  // { ratio（0–1）, words: [{ text, say, status: ok | close | miss | null, heard }], transcript, missed }
  // opts.strict：聽寫用，照寫的樣子比（同音字、數字、縮寫、英式拼法都不算對；拼錯一點點是 close）
  function compare(text, transcripts, opts = {}) {
    const strict = Boolean(opts && opts.strict);
    const t = target(text, strict);
    const list = (transcripts || []).map((x) => String(x || "").trim()).filter(Boolean);
    if (!t.toks.length || !list.length) return null;
    let best = null;
    for (const tr of list) {
      const marks = align(t.toks, tokens(tr, strict));
      const ratio = marks.reduce((s, x) => s + VALUE[x.status], 0) / marks.length;
      if (!best || ratio > best.ratio + 1e-9) best = { ratio, marks, transcript: tr };
    }
    const out = t.show.map((w, d) => {
      const idx = [];
      t.toks.forEach((x, i) => x.d === d && idx.push(i));
      if (!idx.length) return { text: w, say: speakable(w), status: null, heard: "" };
      const st = idx.map((i) => best.marks[i].status);
      const status = st.every((s) => s === "ok") ? "ok" : st.every((s) => s === "miss") ? "miss" : "close";
      const heard = idx
        .map((i) => best.marks[i].heard)
        .filter(Boolean)
        .join(" ");
      return { text: w, say: speakable(w), status, heard: status === "ok" ? "" : heard };
    });
    return {
      ratio: Math.round(best.ratio * 1000) / 1000,
      words: out,
      transcript: best.transcript,
      missed: out.filter((w) => w.status && w.status !== "ok").length,
    };
  }
  // 辨識給的每一段都有幾種說法：全部用第一種，再一段一段換成其他說法，最多 24 種
  function candidates(segments) {
    const segs = (segments || []).filter((a) => a && a.length);
    if (!segs.length) return [];
    const tops = segs.map((a) => a[0].transcript);
    const out = [tops.join(" ")];
    segs.forEach((alts, i) =>
      alts.slice(1).forEach((a) => {
        const t = tops.slice();
        t[i] = a.transcript;
        out.push(t.join(" "));
      }),
    );
    return Array.from(new Set(out.map((s) => s.replace(/\s+/g, " ").trim())))
      .filter(Boolean)
      .slice(0, 24);
  }

  // ---------- 聲音檢查（在這台裝置上分析錄音） ----------
  // data：單聲道的取樣（-1 到 1），rate：每秒取樣數。每 20 毫秒算一次音量（dBFS），
  // 比背景聲大一截的地方算有聲音；回傳秒數和音量：
  // { duration, heard, start, end, span, voiced, longestGap, tail, lastLen, level, noise }
  // （不檢查破音：瀏覽器會自動調整麥克風音量，錄音又經過壓縮，破音看不出來）
  function analyze(data, rate) {
    const len = data ? data.length : 0;
    if (!len || !rate) return null;
    const hop = Math.max(1, Math.round(rate * 0.02));
    const n = Math.floor(len / hop);
    const T = hop / rate;
    const duration = len / rate;
    const quiet = { duration, heard: false, start: 0, end: 0, span: 0, voiced: 0, longestGap: 0, tail: duration, lastLen: 0, level: -100, noise: -100 };
    if (n < 3) return quiet;
    const db = new Float64Array(n);
    for (let f = 0; f < n; f++) {
      let sum = 0;
      for (let i = f * hop, e = i + hop; i < e; i++) sum += data[i] * data[i];
      db[f] = 10 * Math.log10(sum / hop + 1e-12);
    }
    const sorted = Array.from(db).sort((a, b) => a - b);
    const pct = (list, p) => list[Math.min(list.length - 1, Math.max(0, Math.floor(p * (list.length - 1))))];
    const noise = pct(sorted, 0.1);
    const thr = Math.max(noise + 8, pct(sorted, 0.95) - 30, -55);
    // 有聲音的段落：中間停不到 0.16 秒算同一段，短於 0.06 秒的雜音不算
    const raw = [];
    let s = -1;
    for (let f = 0; f <= n; f++) {
      const on = f < n && db[f] > thr;
      if (on && s < 0) s = f;
      if (!on && s >= 0) {
        raw.push([s, f]);
        s = -1;
      }
    }
    const merged = [];
    for (const seg of raw) {
      const last = merged[merged.length - 1];
      if (last && seg[0] - last[1] < 8) last[1] = seg[1];
      else merged.push(seg.slice());
    }
    let parts = merged.filter(([a, b]) => b - a >= 3);
    // 按按鈕的聲音：開頭或結尾一下下的雜音不算
    const blip = ([a, b]) => b - a < 5;
    if (parts.length > 1 && blip(parts[parts.length - 1]) && n - parts[parts.length - 1][1] < 15) parts = parts.slice(0, -1);
    if (parts.length > 1 && blip(parts[0]) && parts[0][0] < 10) parts = parts.slice(1);
    if (!parts.length) return { ...quiet, noise: Math.round(noise * 10) / 10 };
    let voiced = 0;
    let longestGap = 0;
    const levels = [];
    parts.forEach(([a, b], i) => {
      voiced += (b - a) * T;
      if (i) longestGap = Math.max(longestGap, (a - parts[i - 1][1]) * T);
      for (let f = a; f < b; f++) levels.push(db[f]);
    });
    levels.sort((a, b) => a - b);
    const first = parts[0];
    const last = parts[parts.length - 1];
    const r3 = (x) => Math.round(x * 1000) / 1000;
    return {
      duration: r3(duration),
      heard: voiced >= 0.12,
      start: r3(first[0] * T),
      end: r3(last[1] * T),
      span: r3((last[1] - first[0]) * T),
      voiced: r3(voiced),
      longestGap: r3(longestGap),
      tail: r3(Math.max(0, duration - last[1] * T)),
      lastLen: r3((last[1] - last[0]) * T),
      level: Math.round(pct(levels, 0.9) * 10) / 10,
      noise: Math.round(noise * 10) / 10,
    };
  }
  // 估計一個英文字有幾個音節（念得太快、太慢用）
  function syllables(word) {
    let w = String(word || "").toLowerCase().replace(/[^a-z]/g, "");
    if (!w) return 0;
    if (w.length <= 3) return 1;
    w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
    const m = w.match(/[aeiouy]{1,2}/g);
    return Math.max(1, m ? m.length : 0);
  }
  const syllablesOf = (text) => words(text).reduce((n, w) => n + syllables(w), 0);
  const QUIET_DB = -42; // 說話的地方比這個小，就提醒大聲一點
  // 聲音檢查的結果：[{ id, ok, label }]
  function checks(sound, text, kind = "sentence", auto = false) {
    if (!sound || !sound.heard) return [];
    const list = [];
    if (sound.level < QUIET_DB) list.push({ id: "quiet", ok: false, label: "聲音小了一點" });
    else list.push({ id: "level", ok: true, label: "聲音清楚" });
    if (kind !== "word") {
      const syl = syllablesOf(text);
      if (syl >= 4) {
        const rate = syl / Math.max(sound.span, 0.4);
        // 快到不可能整句都念了：多半是漏了字
        if (rate > 8) list.push({ id: "short", ok: false, label: "好像少念了幾個字" });
        else if (rate > 6.5) list.push({ id: "fast", ok: false, label: "念得有點快" });
        else if (rate < 1.6 && syl >= 6) list.push({ id: "slow", ok: false, label: "念得有點慢" });
        else list.push({ id: "pace", ok: true, label: "速度剛好" });
      }
      if (sound.longestGap >= 1.2) list.push({ id: "pause", ok: false, label: "中間停比較久" });
      else list.push({ id: "flow", ok: true, label: "一口氣念完" });
    }
    // 一直念到錄音的最後（不是按鈕的雜音）：時間到了，或還沒念完就按停了
    if (sound.tail < 0.08 && sound.lastLen >= 0.3)
      list.push(auto ? { id: "timeup", ok: false, label: "時間到還沒念完" } : { id: "cut", ok: false, label: "好像還沒念完" });
    return list;
  }
  const TIPS = {
    quiet: "靠近麥克風一點，大聲念出來。",
    timeup: "時間到了還沒念完，可以念快一點點。",
    cut: "念完最後一個字，再按「念好了」。",
    short: "整句都念出來，一個字都不要漏。",
    pause: "中間停了一下，試著一口氣念完整句。",
    fast: "念慢一點，每個字都念清楚。",
    slow: "多念幾次，就會念得更順。",
  };
  const TIP_ORDER = ["quiet", "timeup", "cut", "short", "pause", "fast", "slow"];
  const tipOf = (list) => {
    const id = TIP_ORDER.find((x) => list.some((c) => c.id === x));
    return id ? TIPS[id] : "";
  };
  // 語音辨識沒成功時的說明
  const FAIL = {
    "not-allowed": "瀏覽器沒有允許語音辨識，這次只檢查了聲音。",
    "service-not-allowed": "瀏覽器沒有允許語音辨識，這次只檢查了聲音。",
    network: "連不上語音辨識服務，這次只檢查了聲音。",
    "language-not-supported": "這台裝置還不能辨識英文，這次只檢查了聲音。",
    "audio-capture": "語音辨識聽不到麥克風，這次只檢查了聲音。",
    start: "語音辨識沒有啟動，這次只檢查了聲音。",
    other: "語音辨識這次沒有成功，只檢查了聲音。",
  };
  // 給家長的提示：可以在家長專區打開每個字的比對
  const HINT = "想讓系統聽每個字、給星星：請家長到「家長專區」的「我念念看」設定。";
  const BUSY_NOTE = "這個瀏覽器不能一邊錄你的聲音、一邊讓系統聽字，這次只檢查了聲音。想讓系統聽字，可以改用 Chrome。";
  const viaNote = (via) =>
    via === "local"
      ? "在這台裝置上辨識，聲音沒有傳出去。"
      : `由${vendor() ? " " + vendor() + " 的" : "瀏覽器的"}語音服務辨識。`;
  // 評價：把聲音檢查和辨識結果合在一起。
  // 輸入 { text, kind, sound（analyze 的結果或 null）, rec（listen().stop() 的結果或 null）, skip（不辨識的原因）, auto（時間到自動停） }
  // 輸出 { stars（0–3，沒有辨識時是 null）, title, tip, words, transcript, via, note, checks, ratio, empty }
  function judge({ text, kind = "sentence", sound = null, rec = null, skip = null, auto = false } = {}) {
    const all = checks(sound, text, kind, auto);
    const said = rec && !rec.error && rec.segments && rec.segments.length ? compare(text, candidates(rec.segments)) : null;
    const ev = { stars: null, title: "", tip: "", words: null, transcript: "", via: null, note: "", checks: all, ratio: null, empty: false };
    if (sound && !sound.heard && !said) {
      ev.stars = 0;
      ev.title = "沒有聽到聲音";
      ev.tip = "靠近麥克風，再念一次。";
      ev.checks = [];
      if (rec && rec.error) ev.note = FAIL[rec.error] || FAIL.other;
      return ev;
    }
    if (said) {
      const r = said.ratio;
      const one = said.words.filter((w) => w.status).length === 1;
      const w0 = said.words.find((w) => w.status);
      ev.via = rec.via;
      ev.ratio = r;
      ev.words = said.words;
      ev.transcript = said.transcript;
      ev.stars = r >= 0.85 ? 3 : r >= 0.5 ? 2 : 1;
      if (one) {
        if (w0.status === "ok") ev.title = "太棒了！系統聽得很清楚。";
        else if (w0.status === "close") ev.title = `差一點！系統聽成「${w0.heard}」。`;
        else ev.title = w0.heard ? `系統聽成「${w0.heard}」，先聽標準的發音，再念一次。` : "系統沒聽清楚，先聽標準的發音，再念一次。";
      } else if (ev.stars === 3) ev.title = r === 1 ? "每個字都念得很清楚！" : "幾乎每個字都念得很清楚！";
      else if (ev.stars === 2) ev.title = `不錯喔！還有 ${said.missed} 個字可以念得更清楚。`;
      else ev.title = r > 0 ? "加油！先聽標準的發音，再慢慢念一次。" : "系統聽成別的話了，先聽標準的發音，再慢慢念一次。";
      // 小提醒：幾乎每個字都聽懂了，就只提醒聲音太小；最後一個字沒聽到，才提醒「還沒念完」
      const marked = said.words.filter((w) => w.status);
      const lastOk = marked.length && marked[marked.length - 1].status === "ok";
      ev.checks = all.filter((c) => {
        if (c.ok) return false;
        if (c.id === "cut" || c.id === "timeup") return !lastOk;
        return r < 0.85 || c.id === "quiet";
      });
      ev.tip = tipOf(ev.checks) || (said.missed && !one ? "點一下標起來的字，聽聽看怎麼念。" : "");
      ev.note = viaNote(rec.via);
      return ev;
    }
    // 沒有每個字的比對：只看聲音檢查
    const issues = all.filter((c) => !c.ok);
    if (rec && !rec.error) {
      ev.via = rec.via;
      ev.title = "系統這次沒聽懂，再慢慢念一次。";
      ev.tip = tipOf(issues) || "一個字一個字念清楚。";
      ev.checks = issues;
      ev.note = viaNote(rec.via);
      return ev;
    }
    if (!all.length) {
      // 連聲音都沒辦法分析（例如瀏覽器不能解碼錄音）：不顯示評價
      ev.empty = !(rec && rec.error);
      ev.title = "錄好了！按「對照聽」比比看。";
    } else if (!issues.length) ev.title = kind === "word" ? "錄好了！聲音很清楚。" : "念得很順！聲音和速度都不錯。";
    else ev.title = "錄好了！";
    ev.tip = tipOf(issues);
    if (rec && rec.error) ev.note = FAIL[rec.error] || FAIL.other;
    else if (skip && /^(local-|no-local)/.test(skip)) ev.note = HINT;
    else if (skip === "busy-mic") ev.note = BUSY_NOTE;
    return ev;
  }

  L.Hear = {
    KEY,
    BUSY_KEY,
    MODES,
    LANG,
    mode,
    setMode,
    supported,
    canLocal: () => canLocal(),
    shares: () => shares(),
    busy,
    setBusy,
    release,
    settle,
    english,
    vendor,
    status,
    prepare,
    install,
    route,
    listen,
    abort,
    listening: () => Boolean(current),
    words,
    tokens,
    target,
    near,
    compare,
    candidates,
    analyze,
    syllables,
    syllablesOf,
    checks,
    judge,
    TIPS,
    FAIL,
    HINT,
    BUSY_NOTE,
  };
})(typeof window !== "undefined" ? window : globalThis);
