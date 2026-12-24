(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 放著聽：把字、中文意思、例句（和自己寫的句子）一個一個念出來，中間停一下，不用看螢幕也能聽。
  // 這個模組只準備「要聽哪些字」和「念的順序」，以及一個照順序念的播放器；
  // 真正發出聲音的方法（錄好的語音或瀏覽器的語音）由 app.js 傳進來，所以可以在 Node 裡測試。
  const KEY = "learning-studio-lite-v2:listen"; // 這台裝置的選項（不進資料備份）
  const DEFAULTS = { zh: true, example: true, mine: true, twice: true, slow: false, gap: "short", loop: false };
  const GAP = { short: 900, long: 2600 }; // 每一段念完停多久（長：給孩子時間跟著念）
  const ITEM_GAP = 700; // 換下一個字之前多停一下
  const MAX_ITEMS = 60;
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  // 讀這台裝置存的選項：看不懂的欄位用預設值
  function options(raw) {
    let v = raw;
    if (typeof raw === "string") {
      try {
        v = JSON.parse(raw);
      } catch (_) {
        v = null;
      }
    }
    const out = { ...DEFAULTS };
    if (!obj(v)) return out;
    for (const k of ["zh", "example", "mine", "twice", "slow", "loop"]) if (typeof v[k] === "boolean") out[k] = v[k];
    if (own(GAP, v.gap)) out.gap = v.gap;
    return out;
  }
  // 每日新字的字：今天的、最近 7 天學的、要複習的
  function dailyWords(s, sid, which, now) {
    const D = L.Daily;
    const ln = D ? D.learner(s, sid) : null;
    if (!ln) return [];
    const idx = D.index(s);
    const today = D.dayKey(now);
    let keys = [];
    if (which === "today") {
      const view = D.dayView(s, sid, today, true);
      if (view) for (const set of view.sets) for (const w of set.words) keys.push(w.k);
    } else if (which === "recent") {
      const days = Object.keys(ln.days)
        .filter((k) => k <= today && k >= D.addDays(today, -6))
        .sort()
        .reverse();
      for (const day of days) for (const set of ln.days[day].sets) for (const w of set.words) keys.push(w.k);
    } else if (which === "due") keys = D.dueKeys(s, sid, now, idx);
    keys = Array.from(new Set(keys)).filter((k) => idx.has(k));
    return keys.map((k) => {
      const e = idx.get(k).entry;
      // 自己寫的句子：這個字最後寫的那一句；AI 批改過要修改時，念改好的句子
      const mine = ln.sentences.filter((x) => x.kind === "word" && x.k[0] === k).pop();
      const fixed = mine && mine.fb && mine.fb.v !== "great" && typeof mine.fb.c === "string" && mine.fb.c.trim() ? mine.fb.c.trim() : "";
      return {
        key: k,
        word: e.word,
        pos: e.pos || "",
        zh: e.zh || "",
        example: e.example || "",
        example_zh: e.example_zh || "",
        mine: mine ? fixed || mine.text : "",
        mineLabel: fixed ? "改好的句子" : "我寫的句子",
      };
    });
  }
  const vocabItem = (k, e) => ({
    key: k,
    word: e.word,
    pos: e.pos || "",
    zh: e.zh || "",
    example: e.example || "",
    example_zh: e.example_zh || "",
    mine: "",
    mineLabel: "",
  });
  // 要聽哪些字
  function items(s, sid, source, now = new Date()) {
    let list = [];
    const V = L.Vocab;
    if (source === "daily-today") list = dailyWords(s, sid, "today", now);
    else if (source === "daily-recent") list = dailyWords(s, sid, "recent", now);
    else if (source === "daily-due") list = dailyWords(s, sid, "due", now);
    else if (source === "wrong" && V) {
      const recs = V.records(s, sid);
      for (const [k, hit] of V.bankIndex(s)) if (own(recs, k) && V.isWrong(recs[k])) list.push(vocabItem(k, hit.entry));
    } else if (/^set:/.test(source) && V) {
      const set = (s.vocab && Array.isArray(s.vocab.sets) ? s.vocab.sets : []).find((x) => x.id === source.slice(4));
      if (set) {
        const seen = new Set();
        for (const w of set.document.words) {
          const k = V.key(w.word);
          if (!seen.has(k)) {
            seen.add(k);
            list.push(vocabItem(k, w));
          }
        }
      }
    } else if (/^exam:/.test(source) && L.Exam) {
      try {
        const exam = L.Exam.get(s, sid, source.slice(5));
        for (const w of L.Exam.scope(s, sid, exam).sets.flatMap((x) => x.words)) list.push(vocabItem(w.key, w.entry));
      } catch (_) {
        list = [];
      }
    }
    return list.slice(0, MAX_ITEMS);
  }
  // 可以選的來源（有字的才能選）
  function sources(s, sid, now = new Date()) {
    const out = [];
    const add = (id, label, group) => out.push({ id, label, group, count: items(s, sid, id, now).length });
    if (L.Daily && L.Daily.learner(s, sid)) {
      add("daily-today", "今天的字", "每日新字");
      add("daily-recent", "最近 7 天學的字", "每日新字");
      add("daily-due", "今天要複習的字", "每日新字");
    }
    if (L.Vocab) {
      add("wrong", "錯題本的字", "單字本");
      for (const set of s.vocab && Array.isArray(s.vocab.sets) ? s.vocab.sets : []) add("set:" + set.id, set.document.set.title, "單字本");
    }
    if (L.Exam) {
      const exam = L.Exam.next(s, sid, now);
      if (exam && exam.sets.length) add("exam:" + exam.id, `${exam.title}要考的單字`, "段考複習");
    }
    return out;
  }
  // 念的順序：每個字是一段一段的 { i: 第幾個字, kind, text, lang, after: 念完停幾毫秒 }
  // zh：這台裝置有沒有中文語音（沒有就不念中文，中文只顯示在畫面上）
  function steps(list, opt = DEFAULTS, voices = { zh: true }) {
    const o = options(opt);
    const gap = GAP[o.gap];
    const zh = o.zh && voices.zh;
    const out = [];
    list.forEach((it, i) => {
      const push = (kind, text, lang, after = gap) => text && out.push({ i, kind, text, lang, after });
      push("word", it.word, "en", o.twice ? Math.round(gap * 0.6) : gap);
      if (o.twice) push("word2", it.word, "en");
      if (zh) push("zh", it.zh, "zh");
      if (o.example) {
        push("example", it.example, "en");
        if (zh) push("example_zh", it.example_zh, "zh");
      }
      if (o.mine && it.mine) {
        if (zh) push("mine_label", it.mineLabel || "我寫的句子", "zh", 300);
        push("mine", it.mine, "en");
      }
      if (out.length && out[out.length - 1].i === i) out[out.length - 1].after += ITEM_GAP;
    });
    return out;
  }
  // 播放器：照順序念、停一下、再念下一段。io = { say(step) → Promise（念完 true、念不出來 false、被打斷 null）, wait(ms), cancel(), onStep(step, pos), onState(state), loop() }
  function player(io) {
    let list = [];
    let pos = 0;
    let state = "idle"; // idle（還沒開始或停止）、playing、paused、done
    let run = 0;
    const set = (v) => {
      state = v;
      if (io.onState) io.onState(v);
    };
    async function loop(token) {
      while (token === run && pos < list.length) {
        const st = list[pos];
        if (io.onStep) io.onStep(st, pos);
        await io.say(st);
        if (token !== run) return;
        await io.wait(st.after);
        if (token !== run) return;
        pos++;
      }
      if (token !== run) return;
      if (list.length && io.loop && io.loop()) {
        pos = 0;
        return loop(token);
      }
      pos = 0;
      set("done");
    }
    function start() {
      run++;
      set("playing");
      loop(run);
    }
    function halt() {
      run++;
      if (io.cancel) io.cancel();
    }
    // 第 i 個字的第一段
    const firstOf = (i) => {
      const j = list.findIndex((x) => x.i === i);
      return j < 0 ? 0 : j;
    };
    const itemAt = () => (list[pos] ? list[pos].i : list.length ? list[list.length - 1].i : 0);
    function moveTo(i) {
      const last = list.length ? list[list.length - 1].i : 0;
      const target = Math.max(0, Math.min(last, i));
      const playing = state === "playing";
      halt();
      pos = firstOf(target);
      if (playing) start();
      else if (io.onStep && list[pos]) io.onStep(list[pos], pos);
    }
    return {
      load(next, keepItem = false) {
        const at = keepItem ? itemAt() : 0;
        const playing = state === "playing";
        halt();
        list = Array.isArray(next) ? next : [];
        pos = keepItem ? firstOf(Math.min(at, list.length ? list[list.length - 1].i : 0)) : 0;
        if (playing && keepItem && list.length) start();
        else set("idle");
      },
      play() {
        if (!list.length || state === "playing") return;
        start();
      },
      pause() {
        if (state !== "playing") return;
        halt();
        // 再按播放時，從這個字的第一段重新念
        pos = firstOf(itemAt());
        set("paused");
      },
      toggle() {
        if (state === "playing") this.pause();
        else this.play();
      },
      next() {
        moveTo(itemAt() + 1);
      },
      prev() {
        const i = itemAt();
        // 這個字已經念了一段以上：回到這個字的開頭；在開頭就回到上一個字
        moveTo(pos > firstOf(i) && state === "playing" ? i : i - 1);
      },
      jump(i) {
        moveTo(i);
      },
      stop() {
        halt();
        pos = 0;
        set("idle");
      },
      get state() {
        return state;
      },
      get pos() {
        return pos;
      },
      get item() {
        return itemAt();
      },
      get length() {
        return list.length;
      },
    };
  }
  L.Listen = { KEY, DEFAULTS, GAP, ITEM_GAP, MAX_ITEMS, options, items, sources, steps, player };
})(typeof window !== "undefined" ? window : globalThis);
