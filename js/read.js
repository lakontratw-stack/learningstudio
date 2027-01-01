(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 念給我聽（2026-12-23）：把課文、題目、選項念出來，念到哪一句就亮哪一句；也管「注音」的開關。
  // 用裝置內建的中文語音（不連網、不用金鑰）。還不太認字的孩子可以自己聽、自己看。
  // 開關跟著每個孩子記在這台裝置上（不放進學習資料，也不進備份）。

  // ---------- 怎麼念（純文字，測試用得到） ----------
  const NUM = "零一二三四五六七八九";
  const digits = (s) => Array.from(String(s), (d) => NUM[Number(d)]).join("");
  const half = (s) => s.replace(/[０-９]/g, (d) => String(d.charCodeAt(0) - 0xff10)).replace(/．/g, ".").replace(/／/g, "/");
  const UNITS = [
    [/(\d)\s*(?:cm²|平方cm)/g, "$1平方公分"], [/(\d)\s*(?:m²)/g, "$1平方公尺"], [/(\d)\s*(?:cm³)/g, "$1立方公分"], [/(\d)\s*(?:m³)/g, "$1立方公尺"],
    [/(\d)\s*km(?![a-z])/gi, "$1公里"], [/(\d)\s*cm(?![a-z])/gi, "$1公分"], [/(\d)\s*mm(?![a-z])/gi, "$1公釐"], [/(\d)\s*kg(?![a-z])/gi, "$1公斤"],
    [/(\d)\s*m[lL](?![a-z])/g, "$1毫升"], [/(\d)\s*g(?![a-zA-Z])/g, "$1公克"], [/(\d)\s*m(?![a-zA-Z])/g, "$1公尺"], [/(\d)\s*[Lℓ](?![a-zA-Z])/g, "$1公升"],
  ];
  // 畫面上的字 → 念的字：分數、百分比、年份、空格、運算符號
  function spoken(text) {
    let s = half(String(text || ""));
    s = s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{20E3}]/gu, "");
    s = s.replace(/（[\s\u3000]*）|\([\s\u3000]*\)|[□＿]+|_{2,}/g, "，空格，");
    s = s.replace(/([12]\d{3})(?=\s*年)/g, (m) => digits(m));
    s = s.replace(/(\d+)\s*又\s*(\d+)\s*\/\s*(\d+)/g, "$1又$3分之$2");
    s = s.replace(/(^|[^\d/.])(\d+)\s*\/\s*(\d+)(?![\d/])/g, "$1$3分之$2");
    s = s.replace(/(\d+(?:\.\d+)?)\s*[%％]/g, "百分之$1");
    s = s.replace(/([01]?\d|2[0-3])[:：]([0-5]\d)(?!\d)/g, (m, h, mi) => (mi === "00" ? `${Number(h)}點` : `${Number(h)}點${Number(mi)}分`));
    s = s.replace(/(\d)\s*[:：]\s*(?=\d)/g, "$1比");
    for (const [re, to] of UNITS) s = s.replace(re, to);
    s = s.replace(/(\d)\s*(?:℃|°\s*C|度C)/g, "$1度").replace(/(\d)\s*°/g, "$1度");
    s = s.replace(/(\d)\s*[~～]\s*(?=\d)/g, "$1到");
    s = s.replace(/\s*[×✕]\s*/g, "乘以").replace(/\s*÷\s*/g, "除以").replace(/\s*[＝=]\s*/g, "等於").replace(/\s*≈\s*/g, "大約等於");
    // 單字本的名字「Unit 3 wk3-4」是第三到第四週，不是減法
    s = s.replace(/\b((?:wk|week|unit|ch|chapter|pp?|page|lesson|day|no|vol|book|part)s?\.?\s*\d+)\s*[-–]\s*(?=\d)/gi, "$1到");
    s = s.replace(/([\d）)格])\s*[＋+]\s*(?=[\d（(，])/g, "$1加").replace(/([\d）)格，])\s*[－−-]\s*(?=[\d（(，])/g, "$1減");
    s = s.replace(/([\d格])\s*[＞>]\s*(?=[\d，])/g, "$1大於").replace(/([\d格])\s*[＜<]\s*(?=[\d，])/g, "$1小於");
    s = s.replace(/[→⇒➜]/g, "，").replace(/[—─–]+/g, "，").replace(/…+/g, "，").replace(/[・·•]/g, "、").replace(/[「」『』《》〈〉【】〔〕“”]/g, " ");
    s = s.replace(/，\s*(?:，\s*)+/g, "，").replace(/^[，、。\s]+/, "").replace(/\s+/g, " ").trim();
    return s;
  }
  // 一段文字切成一句一句（start、end 是在原文裡的位置）
  function sentences(text) {
    const out = [];
    const re = /[^。！？；!?\n]*[。！？；!?\n]+[」』）)]*|[^。！？；!?\n]+$/g;
    let m;
    while ((m = re.exec(text))) {
      if (!m[0].trim()) continue;
      let s = m.index;
      const whole = m[0];
      if (whole.length > 64) {
        // 太長的句子在逗號切開（一次念太長，有的瀏覽器會停掉）
        let from = 0;
        while (whole.length - from > 64) {
          const cut = whole.lastIndexOf("，", from + 60);
          const to = cut > from + 12 ? cut + 1 : from + 60;
          out.push({ start: s + from, end: s + to });
          from = to;
        }
        out.push({ start: s + from, end: s + whole.length });
      } else {
        const last = out[out.length - 1];
        // 太短的句子（「對。」「真的嗎？」）跟著前一句
        if (last && whole.trim().length <= 3 && last.end - last.start < 40 && last.end === s) last.end = s + whole.length;
        else out.push({ start: s, end: s + whole.length });
      }
    }
    return out;
  }
  // 一句話裡的中文和英文分開（英文單字用英文的聲音念；A、B 這種單一個字母跟著中文念）
  function segments(text) {
    const s = spoken(text);
    const out = [];
    const re = /[A-Za-z][A-Za-z'’]*[A-Za-z](?:[ ,.!?'’-]+[A-Za-z][A-Za-z'’]*)*/g;
    let at = 0,
      m;
    const zh = (t) => {
      if (/[\u3400-\u9fffA-Za-z0-9]/.test(t)) out.push({ lang: "zh", text: t.trim() });
    };
    while ((m = re.exec(s))) {
      zh(s.slice(at, m.index));
      out.push({ lang: "en", text: m[0] });
      at = m.index + m[0].length;
    }
    zh(s.slice(at));
    return out;
  }

  L.Read = { spoken, sentences, segments };
  if (typeof document === "undefined") return;

  // ---------- 聲音 ----------
  const synth = () => ("speechSynthesis" in g ? g.speechSynthesis : null);
  function voice(lang) {
    const s = synth();
    const all = s ? s.getVoices() : [];
    if (lang === "en") {
      const en = all.filter((v) => /^en/i.test(v.lang));
      const us = (v) => /^en[-_]US/i.test(v.lang);
      return en.find((v) => us(v) && v.localService) || en.find((v) => v.localService) || en.find(us) || en[0] || null;
    }
    const zh = all.filter((v) => /^(zh|cmn)/i.test(v.lang));
    const tw = (v) => /^(zh[-_](TW|Hant)|cmn[-_]Hant)/i.test(v.lang);
    const yue = (v) => /^(zh[-_]HK|yue)/i.test(v.lang);
    return zh.find((v) => tw(v) && v.localService) || zh.find(tw) || zh.find((v) => !yue(v) && v.localService) || zh.find((v) => !yue(v)) || null;
  }
  let token = 0; // 每次開始念就換一個號碼：舊的念完也不會接著念
  let hold = []; // 念的時候留著，不要被瀏覽器收走（收走就聽不到「念完了」）
  function say(seg, rate, id) {
    return new Promise((done) => {
      const s = synth();
      if (!s || id !== token) return done(false);
      const u = new SpeechSynthesisUtterance(seg.text);
      u.lang = seg.lang === "en" ? "en-US" : "zh-TW";
      u.rate = seg.lang === "en" ? Math.max(0.6, rate - 0.08) : rate;
      const v = voice(seg.lang);
      if (v) u.voice = v;
      let timer = 0;
      const end = (ok) => {
        clearTimeout(timer);
        hold = hold.filter((x) => x !== u);
        done(ok);
      };
      u.onend = () => end(true);
      u.onerror = (e) => end(e && (e.error === "interrupted" || e.error === "canceled") ? null : false);
      // 有的瀏覽器偶爾不通知念完：照字數算一個最長的時間
      timer = setTimeout(() => end(true), 4000 + (seg.text.length * (seg.lang === "en" ? 130 : 420)) / rate);
      hold.push(u);
      s.speak(u);
    });
  }

  // ---------- 念到哪裡 ----------
  const HIDE = "svg,button,.no-read,.visually-hidden,[aria-hidden='true'],.q-no,script,style,input,select,textarea";
  // 元素裡看得到的文字，和每一段文字在哪個節點
  function textOf(el) {
    const parts = [];
    let text = "";
    const walk = (n) => {
      for (const x of n.childNodes) {
        if (x.nodeType === 3) {
          parts.push({ node: x, start: text.length });
          text += x.nodeValue;
        } else if (x.nodeType === 1 && !x.matches(HIDE) && !x.hidden) {
          if (x.nodeName === "BR") text += "\n";
          walk(x);
        }
      }
    };
    walk(el);
    return { text, parts };
  }
  function rangeIn(el, start, end) {
    const { parts } = textOf(el);
    const at = (pos, last) => {
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        if (last ? pos > p.start : pos >= p.start) return [p.node, Math.min(p.node.nodeValue.length, pos - p.start)];
      }
      return parts.length ? [parts[0].node, 0] : null;
    };
    const a = at(start, false),
      b = at(end, true);
    if (!a || !b) return null;
    const r = el.ownerDocument.createRange();
    try {
      r.setStart(a[0], a[1]);
      r.setEnd(b[0], b[1]);
    } catch (_) {
      return null;
    }
    return r;
  }
  let lit = null; // 現在亮著的：{ doc, spans, el }
  function unlight() {
    if (!lit) return;
    const w = lit.doc.defaultView;
    if (w && w.CSS && w.CSS.highlights) w.CSS.highlights.delete("ls-read");
    lit.spans.forEach((x) => x.classList.remove("is-read"));
    if (lit.el) lit.el.classList.remove("is-reading");
    lit = null;
  }
  function light(el, start, end) {
    unlight();
    const doc = el.ownerDocument,
      w = doc.defaultView;
    if (!w) return;
    lit = { doc, spans: [], el };
    el.classList.add("is-reading");
    const r = rangeIn(el, start, end);
    if (!r) return;
    const zw = Array.from(el.querySelectorAll(".zw")).filter((x) => r.intersectsNode(x));
    if (zw.length) {
      // 有注音時，一個詞一個詞亮
      lit.spans = zw;
      zw.forEach((x) => x.classList.add("is-read"));
    } else if (w.CSS && w.CSS.highlights && w.Highlight) w.CSS.highlights.set("ls-read", new w.Highlight(r));
    const b = r.getBoundingClientRect();
    if (b.top < 90 || b.bottom > w.innerHeight - 110)
      el.scrollIntoView({ block: b.height > w.innerHeight * 0.6 ? "start" : "center", behavior: w.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  const LEAF = "h1,h2,h3,h4,p,li,dt,dd,figcaption,blockquote,summary,legend,label,td,th,[data-read]";
  const NOT = "nav,aside,.sidebar,.no-read,.crumb,.actions,.topbar,.footer,.rd-dock,.kicker,.vocab-keys,button:not([data-read]),a.button,[aria-hidden='true'],.visually-hidden,.skip";
  const shown = (el) => el.getClientRects().length > 0 && el.ownerDocument.defaultView.getComputedStyle(el).visibility !== "hidden" && !folded(el);
  // 收起來的提示（想不起來？看中文提示）：新的 Chrome 裡，裡面的字照樣量得到位置，要自己看有沒有打開，不然會把提示念出來
  const folded = (el) => {
    const d = el.closest("details:not([open])");
    if (!d) return false;
    const top = el.closest("summary");
    return !(top && top.parentElement === d) || Boolean(d.parentElement && folded(d));
  };
  // 這一頁可以念的段落（由上到下；裡面還有段落的外層不算）
  function blocks(root) {
    return Array.from(root.querySelectorAll(LEAF)).filter((el) => {
      if (el.closest(NOT) || !shown(el)) return false;
      if (!el.hasAttribute("data-read") && Array.from(el.querySelectorAll(LEAF)).some((x) => !x.closest(NOT) && x !== el)) return false;
      const t = textOf(el).text;
      return /[\u3400-\u9fffA-Za-z]/.test(t);
    });
  }

  // ---------- 開始、停止 ----------
  let now = null; // { list, i, id }
  let onState = () => {};
  function stop() {
    token++;
    const was = now;
    now = null;
    unlight();
    const s = synth();
    if (s && (s.speaking || s.pending)) s.cancel();
    hold = [];
    if (was) onState(false);
  }
  async function play(list, opt = {}) {
    stop();
    if (!list.length) return;
    const id = ++token;
    now = { id };
    onState(true);
    const gone = setInterval(() => {
      if (id !== token) clearInterval(gone);
      else if (lit && lit.el && !lit.el.isConnected) stop();
    }, 200);
    const rate = opt.rate || pref().slow ? 0.68 : 0.92;
    let first = opt.offset || 0;
    for (const el of list) {
      if (id !== token) return;
      if (!el.isConnected) continue;
      const { text } = textOf(el);
      for (const s of sentences(text)) {
        if (s.end <= first) continue;
        const segs = segments(text.slice(s.start, s.end));
        if (!segs.length) continue;
        light(el, s.start, s.end);
        for (const seg of segs) {
          const ok = await say(seg, rate, id);
          if (id !== token || ok === null) return;
        }
      }
      first = 0;
      await new Promise((r) => setTimeout(r, 120));
    }
    if (id === token) stop();
  }
  // 只念一段話（不亮字）：題目的喇叭、單字
  function talk(text, opt = {}) {
    stop();
    const id = ++token;
    now = { id };
    onState(true);
    return (async () => {
      // opt.lang：整句都用同一種聲音（英文的句子開頭是 A、I 時，不會被當成中文）；opt.rate：自己指定快慢
      for (const seg of opt.lang ? [{ lang: opt.lang, text: String(text) }] : segments(text)) {
        const ok = await say(seg, opt.rate || (opt.slow || pref().slow ? 0.68 : 0.92), id);
        if (id !== token || ok === null) return false;
      }
      if (id === token) stop();
      return true;
    })();
  }

  // ---------- 開關 ----------
  let deps = null; // { get, set, student, notice, icon, KEY }
  const all = () => {
    try {
      const v = JSON.parse(deps.get(deps.KEY) || "{}");
      return v && typeof v === "object" && !Array.isArray(v) ? v : {};
    } catch (_) {
      return {};
    }
  };
  // zy：標注音　auto：換題自動念　slow：慢慢念
  const pref = () => {
    const st = deps && deps.student();
    const v = st ? all()[st.id] : null;
    return v && typeof v === "object" ? v : {};
  };
  function setPref(patch) {
    const st = deps.student();
    if (!st) return;
    const v = all();
    v[st.id] = { ...pref(), ...patch };
    deps.set(deps.KEY, JSON.stringify(v));
  }

  // 要不要標注音：孩子自己按過就照他選的；還沒按過的，一、二年級的內容先標上
  const zyOn = () => {
    const v = pref().zy;
    return typeof v === "boolean" ? v : Boolean(deps && deps.young && deps.student() && deps.young());
  };
  // 標注音的範圍：讀的內容（課文、題目、選項、回饋）；選單和按鈕不標，畫面才不會擠
  const AREAS =
    ".zy-on,.lesson-head h1,.reading,.example h3,.reading-block h2,.concept-label,.quiz-item h3,.option,.explain-prompt .bubble,.notebook label,.hint-line,.tip,.warn,.success,.checkpoint h1,.checkpoint p,.checkpoint li,.done-card p,.vocab-word.zh,.er-card,.ep-point,.br-ask,.br-how,.br-say,.ml-help p,.ml-help li,.ml-help h3,.ml-unit-text,.ml-plate h3,.ml-desc,.sch-sign,.th-hello .lead,.td-text,.t-unit h2,.t-start h2";
  // 數學單元的網頁（框框裡）
  const FRAME_AREAS = "main h1,main h2,main h3,main h4,main p,main li,main legend,main figcaption,main label,.prompt,.question,.feedback,.explanation,.hint";
  const FRAME_CSS = (base) =>
    `@font-face{font-family:"LS Zhuyin";src:url("${base}fonts/zhuyin.woff2") format("woff2")}` +
    `.zy{display:inline-block;position:relative;padding-right:.6em;text-indent:0;line-height:inherit}.zy::after{content:attr(data-z);content:attr(data-z) / "";font-family:"LS Zhuyin";position:absolute;right:.06em;top:50%;transform:translateY(-50%);width:.5em;line-height:1;font-weight:400;font-style:normal;letter-spacing:0}` +
    `.zw{white-space:nowrap;font-size:max(1em,19px)}.zy-root{line-height:1.9}` +
    `::highlight(ls-read){background:#ffe08a;color:inherit}.zw.is-read{background:#ffe08a;box-shadow:0 0 0 2px #ffe08a;border-radius:3px}`;

  let narrow = null; // 平板和手機的寬度（按鈕放頁首）
  let dock = null,
    frameDoc = null,
    zyDocs = [];
  function applyZy() {
    const on = zyOn() && Boolean(L.Zhuyin) && L.Zhuyin.ready();
    const root = deps.main;
    document.documentElement.classList.toggle("has-zy", on);
    const extra = Array.from(document.querySelectorAll(".ml-help,.zy-layer"));
    if (on) {
      L.Zhuyin.watch(root, AREAS);
      extra.forEach((x) => L.Zhuyin.watch(x));
      if (frameDoc && frameDoc.body) {
        L.Zhuyin.watch(frameDoc.body, FRAME_AREAS);
        zyDocs.push(frameDoc);
      }
    } else {
      L.Zhuyin && L.Zhuyin.clear(root);
      extra.forEach((x) => L.Zhuyin.clear(x));
      if (frameDoc && frameDoc.body) L.Zhuyin.clear(frameDoc.body);
    }
  }
  function paint() {
    if (!dock) return;
    const p = pref();
    const sayBtn = dock.querySelector(".rd-say"),
      zy = dock.querySelector(".rd-zy"),
      slow = dock.querySelector(".rd-slow");
    const on = Boolean(now);
    sayBtn.setAttribute("aria-pressed", String(on));
    sayBtn.innerHTML = on ? `${deps.icon("pause")}<span>先停一下</span>` : `${deps.icon("speaker")}<span>念給我聽</span>`;
    zy.setAttribute("aria-pressed", String(zyOn()));
    slow.setAttribute("aria-pressed", String(Boolean(p.slow)));
    dock.classList.toggle("is-on", on);
  }
  // 課程頁左邊有目錄：只念右邊的課文
  const pageRoot = () => deps.main.querySelector("#lesson") || deps.main;
  const root = () => (frameDoc && dock && dock.classList.contains("in-math") ? frameDoc.body : pageRoot());
  function start(from = null) {
    if (!synth()) return deps.notice("這個瀏覽器不能念出文字。請換成 Safari、Chrome 或 Edge。", true);
    const list = pagePlan();
    if (!list.length) return deps.notice("這一頁沒有要念的內容。");
    let i = from ? list.indexOf(from.el) : -1;
    if (i < 0) {
      // 從畫面上看得到的地方開始
      i = list.findIndex((el) => el.getBoundingClientRect().bottom > 90);
      if (i < 0) i = 0;
    }
    play(list.slice(i), { offset: from ? from.offset : 0 });
    if (!voice("zh") && synth().getVoices().length)
      deps.notice("這台裝置還沒有中文語音。iPad 可以到「設定 › 輔助使用 › 朗讀內容 › 聲音」加入中文。", true);
  }
  let custom = null; // 有的頁面自己決定念什麼（一次一題的練習）
  function pagePlan() {
    if (custom) {
      const x = custom();
      if (x && x.length) return x;
    }
    return blocks(root());
  }
  // 點一句就從那一句開始念：正在念、或開了注音的時候才有（不然大人點到文字會嚇一跳）
  function tap(e) {
    if (!deps || (!now && !zyOn())) return;
    const el0 = e.target.nodeType === 1 ? e.target : e.target.parentElement;
    if (!el0 || el0.closest("button,a,input,select,textarea,summary,[role='button'],[role='slider'],svg,canvas,.rd-dock")) return;
    const sel = el0.ownerDocument.defaultView.getSelection();
    if (sel && !sel.isCollapsed) return;
    const list = blocks(el0.ownerDocument === document ? pageRoot() : el0.ownerDocument.body);
    const el = list.find((x) => x.contains(el0));
    if (!el) return;
    // 點到選項：選起來，也念出來（只念這一個）
    if (el.closest("label")) {
      play([el]);
      return;
    }
    let offset = 0;
    const doc = el0.ownerDocument;
    const pos = doc.caretRangeFromPoint ? doc.caretRangeFromPoint(e.clientX, e.clientY) : null;
    const node = pos ? pos.startContainer : null;
    const hit = node ? textOf(el).parts.find((p) => p.node === node) : null;
    if (hit) {
      const at = hit.start + pos.startOffset;
      const s = sentences(textOf(el).text).find((x) => at >= x.start && at <= x.end);
      if (s) offset = s.start;
    }
    start({ el, offset: offset + 0.5 });
  }

  // 哪些頁面有「念給我聽」：讀和練習的頁面。電影課、放著聽有自己的聲音；家長的頁面不放
  const PAGES = /^(?:home$|student$|learn\/|exam|brain|math|unit|write$|music$|bag$|bag\/[a-z0-9-]+$|story$|story\/shishuo(?:\/\d+)?$|field$|stamps$|pal$|vocab$|vocab\/practice$|vocab\/test\/|daily|play|try$)/;
  function place(path, mode) {
    if (!dock) return;
    const st = deps.student();
    const layer = document.querySelector(".ml-layer .ml-bar");
    const inMath = Boolean(layer);
    const show = Boolean(st) && mode !== "parent" && mode !== "tot" && (inMath || PAGES.test(path));
    dock.hidden = !show;
    // 計算紙：做題目的頁面才有
    dock.querySelector(".rd-pad").hidden = !(inMath || /^(?:learn\/|exam\/|brain\/|unit\/)/.test(path));
    dock.classList.toggle("in-math", inMath);
    // 平板和手機：放進頁首（分頁的左邊），不蓋住內容；沒有頁首的畫面（練習、寫字）和寬螢幕放在頁面右下角
    const bar = document.querySelector("body > .topbar"),
      inBar = !inMath && Boolean(bar && narrow && narrow.matches) && !/^(?:focus|tot|onboard|parent)$/.test(mode);
    dock.classList.toggle("in-bar", inBar);
    if (inMath) {
      const slot = layer.querySelector(".ml-tools");
      if (slot && dock.parentNode !== slot) slot.append(dock);
    } else if (inBar) {
      if (dock.parentNode !== bar) bar.insertBefore(dock, bar.querySelector(".tabs"));
    } else if (dock.parentNode !== document.body) document.body.append(dock);
    // 大人的頁面先收起注音，要用再開
    paint();
  }
  // 離開數學單元（或上面那一條要重畫）：把按鈕放回頁面上，不然會跟著一起被拿掉
  function leaveMath(keep = false) {
    if (!dock) return;
    if (!keep) {
      stop();
      frameDoc = null;
    }
    if (dock.classList.contains("in-math") && dock.parentNode !== document.body) document.body.append(dock);
    dock.classList.remove("in-math");
  }
  function onRoute(path, mode) {
    stop();
    custom = null;
    if (!document.querySelector(".ml-layer")) frameDoc = null;
    place(path, mode);
    applyZy();
  }
  // 數學單元的網頁載入好了
  function frame(doc) {
    stop();
    frameDoc = doc || null;
    if (!doc || !doc.head) return;
    if (!doc.getElementById("ls-read")) {
      const style = doc.createElement("style");
      style.id = "ls-read";
      style.textContent = FRAME_CSS(new URL("./", location.href).href);
      doc.head.append(style);
      doc.addEventListener("click", tap);
    }
    if (dock) dock.classList.toggle("in-math", Boolean(document.querySelector(".ml-layer")));
    applyZy();
  }
  function init(d) {
    deps = d;
    dock = document.createElement("div");
    dock.className = "rd-dock";
    dock.hidden = true;
    dock.setAttribute("role", "region");
    dock.setAttribute("aria-label", "閱讀幫手");
    dock.innerHTML = `<button type="button" class="rd-say" aria-pressed="false"></button><button type="button" class="rd-slow" aria-pressed="false" title="慢慢念"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9.5" cy="10.5" r="6.2"/><path d="M9.5 13.6a3 3 0 1 1 3-3.2M2.5 19.5h14.2a3.8 3.8 0 0 0 3.8-3.8V10M20.5 10l-2-3.4M20.5 10l1.7-3.6"/></svg><span>慢一點</span></button><button type="button" class="rd-zy" aria-pressed="false"><svg viewBox="8 6 84 88" aria-hidden="true"><path d="M35 14L20 39L73 34Q82 33 80 42Q77 66 67 79Q59 88 45 79" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg><span>注音</span></button><button type="button" class="rd-pad" aria-pressed="false">${d.icon("pencil")}<span>計算紙</span></button>`;
    document.body.append(dock);
    dock.querySelector(".rd-say").onclick = () => (now ? stop() : start());
    dock.querySelector(".rd-slow").onclick = () => {
      setPref({ slow: !pref().slow });
      paint();
      if (now) start();
    };
    dock.querySelector(".rd-zy").onclick = () => {
      if (L.Zhuyin && !L.Zhuyin.ready()) return deps.notice("注音資料沒有載入，請重新整理一次。", true);
      stop();
      setPref({ zy: !zyOn() });
      applyZy();
      paint();
      if (zyOn()) deps.notice("標上注音了。點一句話，就會念那一句。");
    };
    onState = paint;
    // 平板轉方向、視窗拉大縮小：重新決定放在頁首還是右下角
    narrow = g.matchMedia ? g.matchMedia("(max-width: 1279px)") : null;
    if (narrow && narrow.addEventListener) narrow.addEventListener("change", () => L.Router && place(L.Router.current(), document.body.dataset.mode));
    deps.main.addEventListener("click", tap);
    // 先讓瀏覽器把聲音準備好
    if (synth()) synth().getVoices();
    g.addEventListener("pagehide", stop);
    document.addEventListener("visibilitychange", () => document.hidden && stop());
  }
  Object.assign(L.Read, {
    padButton: () => dock.querySelector(".rd-pad"),
    young: () => Boolean(deps && deps.young && deps.student() && deps.young()), // 現在這一頁是不是一、二年級的內容
    init, onRoute, frame, place, leaveMath, stop, play, talk, blocks, voice, pref, setPref, applyZy,
    plan: (fn) => (custom = fn),
    playing: () => Boolean(now),
    // 同一頁裡換了內容（例如換年級）：停下聲音，重新決定要不要標注音
    refresh: () => (stop(), applyZy(), paint()),
    // 換題自動念（家長或孩子開了才念）
    auto: (list) => pref().auto && play(list),
  });
})(typeof window !== "undefined" ? window : globalThis);
