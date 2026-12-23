(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 換你教說說（2026-12-23）：國小教室每個單元的第四步。說說搞不懂，孩子選一種教法；說說照著去考試，教錯了他就寫錯。
  // 一個單元兩題，一題是 [說說的困惑, [對的教法, 錯的, 錯的], 考卷題目, [照著寫的答案 ×3]]
  // 教法和答案同一個位置是一對：教了第 k 種，考卷上就寫第 k 個答案。第 0 個是對的，畫面上會打散。
  const DATA = new Map();
  const add = (o) => {
    for (const [id, list] of Object.entries(o)) {
      if (DATA.has(id)) throw Error("重複的單元：" + id);
      DATA.set(id, list.map(([s, a, q, w]) => ({ s, a, q, w })));
    }
  };
  const get = (id) => DATA.get(id) || null;
  const ids = () => [...DATA.keys()];

  // ---------- 一堂課：教 → 考 → 再教 ----------
  // said：[每一題現在教了哪一種（null 還沒教）]；tried：每一題教錯過哪幾種；first：第一次考試的分數
  function open(id) {
    const turns = get(id);
    if (!turns) return null;
    return { id, turns, said: turns.map(() => null), tried: turns.map(() => []), first: null };
  }
  function teach(run, i, k) {
    if (!run.turns[i] || !run.turns[i].a[k]) throw Error("沒有這種教法");
    run.said[i] = k;
  }
  const ready = (run) => run.said.every((k) => k !== null);
  // 考試：照教的寫。回傳 { right:[true,false], score }；第一次的分數記下來，之後的是訂正
  function exam(run) {
    if (!ready(run)) throw Error("還沒教完");
    const right = run.said.map((k) => k === 0);
    const score = Math.round((right.filter(Boolean).length / right.length) * 100);
    if (run.first === null) run.first = score;
    return { right, score, first: run.first };
  }
  // 錯的那幾題：記下教錯的，拿掉，重新教
  function again(run) {
    const list = [];
    run.said.forEach((k, i) => {
      if (k === 0 || k === null) return;
      run.tried[i].push(k);
      run.said[i] = null;
      list.push(i);
    });
    return list;
  }

  // ---------- 內容的檢查（測試用） ----------
  const len = (t) => Array.from(t).length;
  function check(units) {
    const bad = [];
    const say = (id, m) => bad.push(`${id}：${m}`);
    for (const u of units) {
      const turns = get(u.id);
      if (!turns) {
        say(u.id, "沒有教說說的題目");
        continue;
      }
      if (turns.length !== 2) say(u.id, "要兩題");
      turns.forEach((x, i) => {
        if (len(x.s) < 8 || len(x.s) > 40) say(u.id, `第 ${i + 1} 題的困惑 ${len(x.s)} 個字`);
        if (len(x.q) < 6 || len(x.q) > 40) say(u.id, `第 ${i + 1} 題的考卷 ${len(x.q)} 個字`);
        for (const [name, list, max] of [["教法", x.a, 40], ["答案", x.w, 40]]) {
          if (list.length !== 3 || new Set(list).size !== 3) say(u.id, `第 ${i + 1} 題的${name}要三種不一樣的`);
          if (list.some((t) => !t || len(t) > max)) say(u.id, `第 ${i + 1} 題的${name}太長`);
          if (list.some((t) => /[{}<>]|undefined/.test(t))) say(u.id, `第 ${i + 1} 題的${name}有怪字`);
        }
        const n = x.a.map(len);
        if (Math.max(...n) - Math.min(...n) > 9) say(u.id, `第 ${i + 1} 題的教法長短差太多 ${n.join("/")}`);
      });
    }
    return bad;
  }
  L.Teach = { add, get, ids, open, teach, ready, exam, again, check, len };
})(typeof window !== "undefined" ? window : globalThis);
