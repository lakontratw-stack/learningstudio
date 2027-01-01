(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 這週的學習報告（家長專區）：從既有的學習紀錄算出最近 7 天（含今天）做了什麼、哪些字常錯。
  // 只讀資料、不寫入，也沒有新的資料格式；文字摘要可以複製給家人（例如貼到 LINE）。
  // 2026-12-22 起也算數學實驗室的小挑戰（js/mathlab.js 的紀錄）。
  const DAY = 864e5;
  const TRICKY_DAYS = 14; // 常錯的字：最近 14 天答錯過，或還在錯題本裡
  const TRICKY_MAX = 5;
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  // 最近 7 天：6 天前的 0 點到明天 0 點
  function range(now = new Date()) {
    const keys = [];
    for (let i = 6; i >= 0; i--) keys.push(dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)));
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime();
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    return { keys, start, end };
  }
  const at = (v) => {
    const t = Date.parse(v);
    return Number.isFinite(t) ? t : NaN;
  };
  const within = (v, r) => {
    const t = at(v);
    return t >= r.start && t < r.end;
  };
  function build(s, sid, now = new Date()) {
    const r = range(now);
    const days = new Set(r.keys);
    const out = {
      from: r.keys[0],
      to: r.keys[6],
      activeDays: 0,
      daily: null,
      vocab: null,
      quiz: null,
      speak: null,
      stamps: 0,
      math: null,
      write: null,
      units: null,
      tots: null,
      stories: null,
      field: null,
      tries: null,
      tricky: [],
      empty: true,
    };
    if (!s || !sid || !Array.isArray(s.students) || !s.students.some((x) => x.id === sid)) return out;
    if (L.Profiles) out.activeDays = L.Profiles.week(s, sid, now).filter((d) => d.on).length;
    const tricky = new Map();
    const note = (k, rec, source, entry) => {
      if (!obj(rec) || !(rec.wrong > 0)) return;
      const still = L.Vocab ? L.Vocab.isWrong(rec) : rec.lastResult === false;
      const recent = at(rec.lastWrong) >= r.end - TRICKY_DAYS * DAY;
      if (!still && !recent) return;
      const prev = tricky.get(k);
      if (prev) {
        prev.wrong += rec.wrong;
        prev.still = prev.still || still;
        if (!prev.sources.includes(source)) prev.sources.push(source);
        if (at(rec.lastWrong) > at(prev.last)) prev.last = rec.lastWrong;
        if (!prev.zh && entry && entry.zh) prev.zh = entry.zh;
        return;
      }
      tricky.set(k, {
        k,
        word: entry && entry.word ? entry.word : k.slice(2),
        zh: entry && entry.zh ? entry.zh : "",
        wrong: rec.wrong,
        still,
        last: rec.lastWrong || "",
        sources: [source],
      });
    };
    // 每日新字
    const ln = L.Daily ? L.Daily.learner(s, sid) : null;
    if (ln) {
      const seen = Object.values(ln.seen || {}).filter((x) => obj(x) && days.has(x.day));
      const sentences = (ln.sentences || []).filter((x) => obj(x) && days.has(x.day));
      const verdicts = { great: 0, fix: 0, retry: 0 };
      for (const x of sentences) if (x.fb && own(verdicts, x.fb.v)) verdicts[x.fb.v]++;
      // 第一組完成就算達成那一天的目標（和每日新字一樣；done 是完成的時間）
      const goalDays = r.keys.filter((k) => own(ln.days, k) && Array.isArray(ln.days[k].sets) && ln.days[k].sets[0] && Boolean(ln.days[k].sets[0].done)).length;
      const review = obj(ln.review) ? ln.review : {};
      out.daily = {
        learned: seen.filter((x) => !x.known).length,
        known: seen.filter((x) => x.known).length,
        sentences: sentences.length,
        verdicts,
        goalDays,
        // 真的複習過（seen > 0）才算；完成一組時建立的複習紀錄還沒考過
        reviewed: Object.values(review).filter((x) => obj(x) && x.seen > 0 && within(x.last, r)).length,
      };
      const idx = L.Daily.index(s);
      for (const k of Object.keys(review)) {
        const hit = idx.get(k);
        note(k, review[k], "每日新字", hit ? hit.entry : null);
      }
    }
    // 單字本
    if (L.Vocab) {
      const recs = L.Vocab.records(s, sid);
      const keys = Object.keys(recs);
      if (keys.length) {
        out.vocab = {
          practiced: keys.filter((k) => within(recs[k].last, r)).length,
          wrong: keys.filter((k) => within(recs[k].lastWrong, r)).length,
          mastered: keys.filter((k) => recs[k].box >= L.Vocab.MASTERED).length,
        };
        const bank = L.Vocab.bankIndex(s);
        for (const k of keys) {
          const hit = bank.get(k);
          note(k, recs[k], "單字本", hit ? hit.entry : null);
        }
      }
    }
    // 課程的測驗題：這週作答幾題、答對幾題（簡答題不計分，不算在內）
    let answered = 0,
      right = 0;
    const progress = obj(s.progress) && obj(s.progress[sid]) ? s.progress[sid] : {};
    for (const p of Object.values(progress))
      for (const list of Object.values((p && p.quizAttempts) || {}))
        if (Array.isArray(list))
          for (const a of list)
            if (obj(a) && typeof a.correct === "boolean" && within(a.at, r)) {
              answered++;
              if (a.correct) right++;
            }
    if (answered) out.quiz = { answered, right };
    // 我念念看：這週念了幾次、平均幾顆星、還沒念清楚的字（2026-11-17 起）
    if (L.SpeakLog) {
      const sp = L.SpeakLog.week(s, sid, r.keys);
      if (sp.n) out.speak = sp;
    }
    // 集章本：這週蓋了幾個章
    if (L.Stamps) out.stamps = L.Stamps.count(s, sid, r.keys);
    // 數學實驗室的小挑戰（2026-12-22 起）：這週做了幾次、加起來第一次就答對幾題；每個單元幾次、最好和最近一次
    if (L.MathLab) {
      const m = L.MathLab.week(s, sid, r.keys);
      if (m.tries) out.math = { ...m, units: m.units.map((u) => ({ ...u, ...L.MathLab.unitInfo(u.id) })) };
    }
    // 寫字練習（2026-12-23 起）：這週寫了幾個字、會寫的一共幾個、還要再練的
    if (L.Write) {
      const w = L.Write.week(s, sid, r.keys);
      if (w.n) out.write = w;
    }
    // 國小教室（2026-12-23 起）：這週讀了哪些單元、答對幾題、最近一次自己怎麼說
    if (L.Units) {
      const u = L.Units.week(s, sid, r.keys);
      if (u.n) out.units = u;
    }
    // 大圖版（2026-12-23 起）：聽、寫、想、看各玩了幾次，認識幾個英文字，哪幾個還常聽錯
    if (L.Tots) {
      const t = L.Tots.week(s, sid, now);
      const n = t.areas.reduce((a, b) => a + b, 0);
      if (n) out.tots = { n, hear: t.areas[0], write: t.areas[1], think: t.areas[2], see: t.areas[3], minutes: t.minutes, fresh: t.fresh, met: t.met, known: t.known, hard: t.hard.map((w) => ({ word: w.en, zh: w.zh })) };
    }
    // 立體故事書（2026-12-23 起）：這週讀了哪幾本、三個問題最好答對幾題、看過幾個結局
    if (L.Stories) {
      const b = L.Stories.week(s, sid, now),
        rec = L.Stories.record(s, sid).b;
      if (b.n) out.stories = { n: b.n, books: b.books.map((x) => ({ title: x.t, grade: x.g, r: rec[x.id][1], n: 3, ends: rec[x.id][2] === 3 ? 2 : 1, ...(x.w ? { w: 1, talk: x.talk } : {}) })) };
    }
    // 出門任務（2026-12-23 起）：這週交回來幾個，寫了什麼（照片在這台裝置上，另外放）
    if (L.Field) {
      const f = L.Field.week(s, sid, now);
      if (f.length) out.field = { n: f.length, items: f.map((x) => ({ k: x.k, title: (L.Field.get(x.i) || { t: "" }).t, day: x.d, text: x.t, photo: x.p === 1 })) };
    }
    // 答錯以後有沒有再試（2026-12-30 起，js/pal.js 的 grow.days）：w 第一次答錯、r 當天改對、f 以前答錯現在答對、s 用一小步想過
    if (L.Pal) {
      const t = { w: 0, r: 0, f: 0, s: 0 };
      for (const [d, x] of Object.entries(L.Pal.of(s, sid).days)) if (days.has(d)) for (const k of Object.keys(t)) t[k] += x[k] || 0;
      if (t.w || t.r || t.f || t.s) out.tries = t;
    }
    // 音樂教室（2026-12-31 起）：這週練了幾分鐘、整首彈完幾次、練了哪幾首
    if (L.Music) {
      const m = L.Music.look(s, sid, now);
      if (m.mins || m.times || m.recent.length) out.music = { mins: m.mins, times: m.times, days: m.days, songs: m.recent.map((x) => ({ n: x.n, full: x.full, k: x.k, p: L.Music.bits(x.p), d: L.Music.bits(x.d), best: x.best })), can: m.can.length, mine: m.mine };
    }
    // 學校教材（2027-01-01 起）：這週做了幾分鐘、答對幾題、模擬考幾分、還有幾題要再練
    if (L.Bag) {
      const b = L.Bag.look(s, sid, now);
      if (b.mins || b.total || b.did) out.bag = b;
    }
    out.tricky = Array.from(tricky.values())
      .sort((a, b) => Number(b.still) - Number(a.still) || b.wrong - a.wrong || (at(b.last) || 0) - (at(a.last) || 0))
      .slice(0, TRICKY_MAX);
    out.empty =
      !out.activeDays &&
      !out.tricky.length &&
      !out.quiz &&
      !(out.daily && (out.daily.learned || out.daily.sentences || out.daily.reviewed)) &&
      !(out.vocab && out.vocab.practiced) &&
      !out.speak &&
      !out.stamps &&
      !out.math &&
      !out.write &&
      !out.units &&
      !out.tots &&
      !out.stories &&
      !out.field &&
      !out.music &&
      !out.bag;
    return out;
  }
  // 這七天每一天做了哪幾種事（2026-12-23 起，家長看的小圖）：集章本有記的看章，沒有章的看那一區自己的紀錄。
  // 回傳 { keys: 七天, rows: [{ type, name, on: [七個 true／false] }] }，只列這七天有做過的
  const ROWS = [
    ["daily", "每日新字"],
    ["vocab", "單字練習"],
    ["course", "課程"],
    ["bag", "學校教材"],
    ["unit", "國小教室"],
    ["write", "寫字"],
    ["hear", "聽英文"],
    ["math", "數學"],
    ["brain", "動腦"],
    ["music", "音樂教室"],
    ["story", "故事書"],
    ["field", "出門任務"],
  ];
  function days(s, sid, now = new Date()) {
    const keys = range(now).keys;
    if (!s || !sid) return { keys, rows: [] };
    const st = obj(s.stamps) && obj(s.stamps[sid]) && obj(s.stamps[sid].days) ? s.stamps[sid].days : {};
    const math = obj(s.mathlab) && obj(s.mathlab[sid]) && Array.isArray(s.mathlab[sid].log) ? new Set(s.mathlab[sid].log.map((x) => x && x.d)) : new Set();
    const brain = obj(s.brain) && obj(s.brain[sid]) && obj(s.brain[sid].time) ? s.brain[sid].time : {};
    const book = obj(s.reading) && obj(s.reading[sid]) && obj(s.reading[sid].d) ? s.reading[sid].d : {};
    const walk = obj(s.field) && obj(s.field[sid]) && Array.isArray(s.field[sid].r) ? new Set(s.field[sid].r.map((x) => x.d)) : new Set();
    const music = L.Music ? L.Music.of(s, sid).days : {};
    const bag = L.Bag ? L.Bag.days(s, sid) : {};
    const did = (type, k) => {
      if (Array.isArray(st[k]) && st[k].includes(type)) return true;
      if (type === "math") return math.has(k);
      if (type === "brain") return own(brain, k) && brain[k] > 0;
      if (type === "music") return own(music, k) && (music[k][0] >= 60 || music[k][1] > 0);
      if (type === "bag") return own(bag, k) && (bag[k][0] >= 60 || bag[k][2] > 0 || bag[k][3].length > 0);
      if (type === "story") return own(book, k);
      if (type === "field") return walk.has(k);
      return false;
    };
    return { keys, rows: ROWS.map(([type, name]) => ({ type, name, on: keys.map((k) => did(type, k)) })).filter((x) => x.on.some(Boolean)) };
  }
  // 11/10（一）
  const md = (key) => {
    const [y, m, d] = key.split("-").map(Number);
    return `${m}/${d}（${"日一二三四五六"[new Date(y, m - 1, d).getDay()]}）`;
  };
  // 給家人的文字摘要
  function text(rep, name) {
    const lines = [`${name}這週的學習（${md(rep.from)}～${md(rep.to)}）`];
    if (rep.empty) {
      lines.push("・這週還沒有學習紀錄");
      return lines.join("\n");
    }
    lines.push(`・有學習的日子：${rep.activeDays} 天`);
    const d = rep.daily;
    if (d && (d.learned || d.sentences || d.reviewed || d.goalDays)) {
      const v = d.verdicts;
      const fb = v.great + v.fix + v.retry ? `（AI 批改：很好 ${v.great}、小修改 ${v.fix}、再想想 ${v.retry}）` : "";
      lines.push(`・每日新字：新學 ${d.learned} 個字，寫了 ${d.sentences} 句${fb}，複習 ${d.reviewed} 個字，完成 ${d.goalDays} 天`);
    }
    const w = rep.vocab;
    if (w && w.practiced) lines.push(`・單字本：練了 ${w.practiced} 個字，其中 ${w.wrong} 個答錯過；熟練的字一共 ${w.mastered} 個`);
    if (rep.quiz) lines.push(`・課程測驗：作答 ${rep.quiz.answered} 題，答對 ${rep.quiz.right} 題`);
    const sp = rep.speak;
    if (sp)
      lines.push(
        `・我念念看：念了 ${sp.n} 次${sp.avg !== null ? `，平均 ${sp.avg} 顆星` : ""}${sp.tricky.length ? `；還沒念清楚的字：${sp.tricky.map((x) => x.word).join("、")}` : ""}`,
      );
    if (rep.stamps) lines.push(`・集章本：這週蓋了 ${rep.stamps} 個章`);
    const m = rep.math;
    if (m)
      lines.push(
        `・數學實驗室：做了 ${m.tries} 次小挑戰，第一次就答對 ${m.right} / ${m.total} 題（${m.units.map((u) => `${u.title} 最好 ${u.best.r}/${u.best.n}${u.tries > 1 ? `，做了 ${u.tries} 次` : ""}`).join("；")}）`,
      );
    const un = rep.units;
    if (un) lines.push(`・國小教室：讀了 ${un.n} 個單元，答對 ${un.right} / ${un.total} 題（${un.units.map((x) => `${x.subject}「${x.title}」${x.r}/${x.n}`).join("；")}）${un.teach ? `；教說說 ${un.teach.n} 個單元，第一次就教對 ${un.teach.full} 個${un.teach.again.length ? `，教錯過再教對：${un.teach.again.map((x) => `「${x}」`).join("、")}` : ""}` : ""}`);
    const tt = rep.tots;
    if (tt)
      lines.push(
        `・大圖版：${[["聽英文", tt.hear, "輪"], ["描寫", tt.write, "個"], ["動腦", tt.think, "次"], ["看", tt.see, "個"]].filter((x) => x[1]).map((x) => `${x[0]} ${x[1]} ${x[2]}`).join("、")}${tt.met ? `；這週新認識 ${tt.fresh} 個英文字，一共 ${tt.met} 個` : ""}${tt.hard.length ? `；還常聽錯：${tt.hard.map((x) => `${x.word}（${x.zh}）`).join("、")}` : ""}`,
      );
    const sb = rep.stories;
    if (sb) lines.push(`・故事書：讀了 ${sb.n} 次（${sb.books.map((x) => `${x.w ? "世說新語" : ""}《${x.title}》問題答對 ${x.r}/${x.n}${x.w ? "" : `，看過 ${x.ends} 個結局`}`).join("；")}）`);
    const fd = rep.field;
    if (fd) lines.push(`・出門任務：做了 ${fd.n} 個（${fd.items.map((x) => `${x.title}${x.text ? `：「${x.text}」` : ""}`).join("；")}）`);
    const wr = rep.write;
    if (wr) lines.push(`・寫字練習：寫了 ${wr.chars} 個字，會寫的一共 ${wr.know} 個${wr.again.length ? `；還要再練：${wr.again.join("、")}` : ""}`);
    const mu = rep.music;
    if (mu) lines.push(`・音樂教室：練了 ${mu.mins} 分鐘${mu.times ? `，整首彈完 ${mu.times} 次` : ""}${mu.songs.length ? `（${mu.songs.slice(0, 6).map((x) => x.n + (x.full ? "，整首會了" : "")).join("；")}）` : ""}`);
    const ba = rep.bag;
    if (ba) lines.push(`・學校教材：${[ba.mins ? `${ba.mins} 分鐘` : "", ba.did ? `做完 ${ba.did} 樣功課` : "", ba.total ? `答對 ${ba.right}/${ba.total} 題` : ""].filter(Boolean).join("，")}${ba.packs.map((p) => `；${p.n}${p.left > 0 ? `（還有 ${p.left} 天考試）` : p.left === 0 ? "（今天考試）" : ""}${p.exams.length ? `模擬考 ${p.exams.map((x) => `${x.score} 分`).join("、")}` : ""}${p.wrong ? `，還有 ${p.wrong} 題錯題` : ""}`).join("")}`);
    const tr = rep.tries;
    if (tr) lines.push(`・答錯以後：${[tr.w ? `第一次答錯 ${tr.w} 題，當天改對 ${Math.min(tr.r, tr.w)} 題` : "", tr.f ? `以前答錯的，這週答對 ${tr.f} 題` : "", tr.s ? `用「先想一小步」走過 ${tr.s} 題` : ""].filter(Boolean).join("；")}`);
    if (rep.tricky.length)
      lines.push(`・常錯的字：${rep.tricky.map((t) => (t.zh ? `${t.word}（${t.zh}）` : t.word)).join("、")}`);
    return lines.join("\n");
  }
  L.WeekReport = { TRICKY_DAYS, TRICKY_MAX, range, build, days, text, md };
})(typeof window !== "undefined" ? window : globalThis);
