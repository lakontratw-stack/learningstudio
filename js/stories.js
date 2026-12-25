(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 立體故事書（2026-12-23）：18 個原創短篇，一個年級三本。故事都是自己寫的，沒有用課本或別人的書。
  // 一本：{ id, g（年級）, t（書名）, by（一句話）, c（封面）, hard（難字）, a（選之前）, q（要選什麼）, o（兩條路）, z（一樣的結尾）, quiz（三題） }
  // 一頁：[場景, [一句一句], [紙片], 其他]；紙片：[圖, 左右 x, 前後 z, 多高, { say（點了說什麼）, y, sway, bob, glow, flip, drag }]
  // w: 1 的是「世說新語」，放在另一排書架，不算在十八本裡面：十卷，一卷十二則
  const all = [];
  const old = [];
  const byId = new Map();
  const S = (s) => {
    (s.w ? old : all).push(s);
    byId.set(s.id, s);
  };
  const NUM = ["", "一", "二", "三", "四", "五", "六"];
  // ---------- 世說新語：目錄先到，故事要讀的時候才到 ----------
  // 目錄（js/shishuo-index.js）有書名、封面、全家聊；一卷的故事在 js/shishuo/NN.js，打開那一則才載入
  const vols = [];
  function index(list) {
    for (const v of list) {
      const one = { n: v.n, t: v.t, by: v.by, list: [] };
      v.list.forEach(([id, t, ch, by, bg, items, min, talk]) => {
        const s = { id, w: 1, g: Number(id[1]), t, ch, by, c: { bg, items }, min, talk, vol: v.n };
        one.list.push(s);
        S(s);
      });
      vols.push(one);
    }
  }
  // 一卷的故事到了：填進目錄裡的那一則（同一個東西，別的地方拿著的也會有）。沒有目錄的時候（產生目錄的工具、測試）就直接放進去
  function vol(n, list) {
    for (const x of list) {
      const s = byId.get(x.id);
      if (s) Object.assign(s, x, { vol: n });
      else S(Object.assign(x, { vol: n }));
    }
  }
  const ready = (s) => Boolean(s && s.a);
  const coming = new Map();
  // 要讀這一則：故事到了給 true，拿不到（沒網路又沒存過）給 false，下次還可以再試
  function need(s) {
    if (ready(s) || !s) return Promise.resolve(ready(s));
    const n = s.vol;
    if (!coming.has(n))
      coming.set(
        n,
        new Promise((ok) => {
          if (typeof document === "undefined") return ok();
          const x = document.createElement("script");
          x.src = `js/shishuo/${String(n).padStart(2, "0")}.js`;
          x.onload = x.onerror = () => (x.remove(), ok());
          document.head.append(x);
        }).then(() => coming.delete(n)),
      );
    return coming.get(n).then(() => ready(s));
  }
  // 走一遍：選了哪一條路 → 全部的頁（選的那一頁自己是一頁）
  function walk(s, pick) {
    const list = s.a.map((p) => ({ p }));
    list.push({ ask: true, p: s.a[s.a.length - 1] });
    if (pick === 0 || pick === 1) {
      for (const p of s.o[pick][2]) list.push({ p, way: pick });
      for (const p of s.z) list.push({ p });
    }
    return list;
  }
  const lines = (s, pick) => walk(s, pick).filter((x) => !x.ask).flatMap((x) => x.p[1]);
  // 大約幾個字、讀幾分鐘（照一條路算）。低年級一分鐘 90 字，中年級 160，高年級 230
  const words = (s) => lines(s, 0).join("").replace(/[^\u4e00-\u9fff]/g, "").length;
  const minutes = (s) => s.min || Math.max(2, Math.round(words(s) / [0, 80, 100, 150, 170, 210, 230][s.g]));

  // ---------- 紀錄：state.reading[學生] = { b: { 書: [讀完幾次, 最好答對幾題, 看過哪些結局（1、2、3）, 最後一天] }, d: { 日期: 讀完幾本 } } ----------
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const get = (state, sid) => ((state.reading || {})[sid] || { b: {}, d: {} });
  // 讀完一次：way 走哪一條路（0、1）
  function finish(state, sid, id, way, now = new Date()) {
    if (!sid || !byId.has(id)) return null;
    state.reading = state.reading || {};
    const r = (state.reading[sid] = state.reading[sid] || { b: {}, d: {} });
    const old = r.b[id] || [0, 0, 0, ""],
      first = !old[0],
      both = old[2] !== 3 && (old[2] | (way === 1 ? 2 : 1)) === 3;
    r.b[id] = [Math.min(9999, old[0] + 1), old[1], old[2] | (way === 1 ? 2 : 1), day(now)];
    r.d[day(now)] = Math.min(99, (r.d[day(now)] || 0) + 1);
    const days = Object.keys(r.d).sort();
    while (days.length > 400) delete r.d[days.shift()];
    return { first, both, times: r.b[id][0] };
  }
  const done = (state, sid) => Object.keys(get(state, sid).b).filter((id) => byId.has(id) && get(state, sid).b[id][0] > 0);
  // 看過幾個結局：世說新語只有一個真的結局，不算
  const endings = (state, sid) => Object.entries(get(state, sid).b).reduce((n, [id, v]) => (byId.has(id) && byId.get(id).w ? n : n + (v[2] & 1) + (v[2] >> 1)), 0);
  const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);
  const isDay = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
  const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：故事書" + m);
    };
    if (!isObj(v)) bad("格式");
    for (const [sid, r] of Object.entries(v)) {
      if (students && !students.has(sid)) bad("參照學生不存在");
      if (!isObj(r) || !isObj(r.b) || !isObj(r.d) || Object.keys(r).some((k) => k !== "b" && k !== "d")) bad("格式");
      if (Object.keys(r.b).length > 400 || Object.keys(r.d).length > 400) bad("太多筆");
      for (const [id, x] of Object.entries(r.b)) if (!/^g[1-6]-[a-z]{2,20}$/.test(id) || !Array.isArray(x) || x.length !== 4 || !int(x[0], 1, 9999) || !int(x[1], 0, 3) || !int(x[2], 1, 3) || !isDay(x[3])) bad("讀過的書");
      for (const [k, n] of Object.entries(r.d)) if (!isDay(k) || !int(n, 1, 99)) bad("讀書的日子");
    }
    return v;
  }
  // 三個問題做完：只留最好的一次
  function grade(state, sid, id, score) {
    const x = get(state, sid).b[id];
    if (x) x[1] = Math.max(x[1], Math.min(3, Math.max(0, score | 0)));
    return x ? x[1] : 0;
  }
  // 這七天讀了什麼（家長週報用）
  function week(state, sid, now = new Date()) {
    const from = day(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)),
      r = get(state, sid);
    const books = Object.entries(r.b).filter(([id, v]) => v[3] >= from && byId.has(id)).map(([id]) => byId.get(id));
    return { n: Object.entries(r.d).reduce((n, [d, k]) => n + (d >= from ? k : 0), 0), books };
  }
  // 原文裡的注音寫在字的後面：{ㄈㄡˇ}。plain 拿掉它，剩下原文
  const plain = (t) => String(t).replace(/\{[^}]*\}/g, "");
  // 念給我聽：電腦的聲音不會念古文的破音字和很少見的字，先換成同音的常見字再念（畫面上的字不變）
  const SOUND = Object.fromEntries(("ㄕㄜˇ捨 ㄈㄡˇ否 ㄋㄚˋ納 ㄓㄢˇ展 ㄩˋ玉 ㄌㄧㄠˇ瞭 ㄔㄚ插 ㄐㄧㄠ交 ㄏㄨㄚˋ化 ㄒㄧㄣ心 ㄔㄥˊ成 ㄔㄨˇ楚 ㄑㄧㄤˊ強 ㄍㄥ耕 ㄇㄛˋ末 ㄕㄠˋ紹 ㄐㄩㄝˊ決 ㄆㄤˊ旁 ㄏㄨㄤˊ黃 ㄕㄢˋ善 ㄒㄧㄥˋ幸 ㄒㄧㄥˊ形 ㄏㄠˋ浩 ㄤˊ昂 ㄨㄟˋ位 ㄨㄟˇ偉 ㄓㄤˇ掌 ㄕㄚ沙 ㄏㄜˊ合 ㄓㄨˋ住 ㄘㄨˋ促 ㄐㄧˊ及 ㄘㄨㄟ催 ㄅㄟ杯 ㄉㄢˋ淡 ㄍㄢ甘 ㄓㄚˇ眨 ㄎㄢˇ砍 ㄧㄡˊ由 ㄒㄧㄤˋ向 ㄧㄝˊ爺 ㄉㄜˊ德 ㄓㄠ招 " +
    // 第二到第十卷用到的
    "ㄊㄡˊ投 ㄕㄨˋ樹 ㄌㄧㄥˋ另 ㄗㄠˋ造 ㄧㄥˋ硬 ㄏㄨㄢˊ環 ㄩㄣˋ運 ㄓㄨㄛˊ濁 ㄎㄨㄣ昆 ㄨㄟˊ圍 ㄅㄧˋ必 ㄔㄤˊ常 ㄓˋ志 ㄈㄨˊ福 ㄔㄨㄥˊ蟲 ㄐㄧㄢˋ見 ㄓㄢˋ站 ㄓㄨˇ主 ㄌㄟˇ壘 ㄙㄜˋ色 ㄓㄨㄥˇ腫 ㄊㄨˋ兔 ㄐㄧ機 ㄙˋ四 ㄐㄧㄢ肩 ㄘㄤ倉 ㄊㄢˊ談 ㄑㄧㄥˋ慶 ㄗㄨㄛˋ坐 ㄉㄨ督 ㄉㄧㄠˋ掉 ㄐㄧˇ擠 ㄜˋ餓 ㄎㄨㄞˋ快 ㄉㄧㄢˋ電 ㄓㄤˋ帳 ㄉㄧˋ弟 ㄐㄧㄠˋ叫 ㄓㄨㄢˋ賺 ㄩˇ雨 ㄔ吃 ㄊㄧㄠˊ條 ㄋㄢˊ南 ㄐㄧˋ記 ㄧㄠ腰 ㄅㄛˇ跛 ㄊㄠˊ桃 ㄘㄢ餐 ㄐㄩ居 ㄩˊ魚 ㄋㄚˇ哪 ㄎㄨㄟˊ葵 ㄗˇ紫 ㄓㄣˋ鎮 ㄓㄨㄟˋ墜 ㄑㄧㄤˇ搶 ㄏㄨㄟˋ匯 ㄏㄤˊ航 ㄐㄩㄣ軍 ㄇㄧㄠˇ秒 ㄔㄣˋ趁 ㄊㄨㄥˊ同 ㄇㄥˊ盟 ㄓㄨㄥˋ眾 ㄏㄨㄚˊ滑 ㄔㄨˋ觸 ㄧˋ意 ㄏㄠˊ毫 ㄆㄨˊ葡 ㄒㄩˋ序 ㄒㄧㄚˊ霞 ㄩㄢˋ院 ㄍㄨ姑 ㄒㄩㄢˋ炫 ㄐㄩˋ巨 ㄕㄡˊ熟 ㄏㄞ嗨 ㄏㄢ憨 ㄨㄤˋ望 ㄩㄝˋ月 ㄖㄨˋ入 ㄗㄜˊ則 ㄐㄩˇ舉 ㄐㄧㄣ今 ㄔㄠˊ潮 ㄈㄨˇ府 ㄅㄧㄥˋ病 ㄉㄤˋ盪 ㄌㄨˋ路 ㄌㄧㄤˋ亮 ㄘㄨㄥˊ從 ㄇㄨˇ母 ㄒㄧㄢ先 ㄈㄢˇ返 ㄒㄧㄢˋ現 ㄨˋ誤 ㄌㄧㄢˊ連 ㄍㄨㄢˋ慣 ㄔㄥ撐 ㄢˋ暗 ㄕㄨˇ鼠 ㄏㄨˊ湖 ㄆㄧˊ皮 ㄉㄨㄣˋ盾 ㄕˇ史 ㄆㄧㄥˊ平 ㄐㄧㄝˋ借 ㄏㄨㄤ慌 ㄊㄚˋ踏 ㄑㄧˊ其 ㄔㄜ車 ㄌㄧˋ力 ㄑㄩ區 ㄊㄞ胎 ㄐㄩㄢˋ倦 ㄐㄧㄡˋ舊 ㄑㄧㄝˋ妾 ㄇㄧˋ密 ㄖㄣˋ認 ㄔㄨㄛˋ綽 ㄉㄨㄛˋ惰 ㄈㄥˋ鳳 ㄧㄡˋ右 ㄑㄧˋ氣 ㄇㄧㄣˇ敏 ㄘㄨㄛˋ錯 ㄗㄨㄥˋ縱 ㄑㄩㄝ缺 ㄐㄧㄚˋ價 ㄗ資 ㄌㄠˇ老 ˙ㄌㄠ老 ㄌㄧㄣˊ林 ㄌㄧㄣˋ吝 ㄔㄞˋ蠆").split(" ").map((x) => [x.slice(0, -1), x.slice(-1)]));
  // 沒有常見的同音字：用說的
  const SAY = { "ㄊㄧㄥˋ": "聽的第四聲", "ㄋㄢˋ": "難的第四聲", "ㄔㄞˋ": "拆的第四聲" };
  const NAMES = [["華歆", "化心"], ["周處", "周楚"], ["剡", "善"], ["猷", "由"], ["韙", "偉"], ["韞", "運"], ["岇", "昂"], ["鎩", "沙"], ["了了", "瞭瞭"], ["相國府", "向國府"], ["朝聞", "招聞"], ["興盡", "幸盡"], ["當夜", "蕩夜"],
    ["郗", "痴"], ["褚裒", "楚抔"], ["褚", "楚"], ["酈食其", "力意機"], ["渹", "慶"], ["顗", "以"], ["惔", "談"], ["勖", "序"], ["玠", "借"], ["胤", "印"], ["謐", "密"], ["愔", "音"], ["逵", "葵"], ["璪", "早"], ["庾", "雨"], ["祜", "戶"], ["鍾繇", "鍾搖"], ["毓", "玉"], ["怍", "坐"], ["箄", "必"], ["㡓", "昆"], ["噉", "淡"], ["仡", "意"], ["娵隅", "居魚"], ["薤", "謝"], ["氃氋", "同盟"], ["寤", "誤"],
    ["車騎", "居記"], ["僕射", "葡夜"], ["的盧", "弟盧"], ["長物", "帳物"], ["傖父", "倉府"], ["傖", "倉"], ["會稽", "快機"], ["都督", "督督"], ["樂廣", "月廣"], ["椑楯", "皮盾"], ["百行", "百幸"], ["傍若無人", "旁若無人"], ["天台山", "天胎山"], ["不亦說乎", "不亦月乎"], ["不相屬", "不相主"]];
  const sound = (t) => {
    let x = String(t).replace(/([^{}])\{~?([^}]*)\}/g, (_, c, z) => SOUND[z] || c);
    for (const [a, b] of NAMES) x = x.split(a).join(b);
    return x.replace(/念作((?:[\u3105-\u3129ˊˇˋ˙]+ ?)+)/g, (_, z) => "念作" + z.trim().split(" ").map((a) => SAY[a] || SOUND[a] || "").join(""));
  };
  L.Stories = { S, all, old, vols, index, vol, need, ready, plain, sound, get: (id) => byId.get(id), by: (n) => all.filter((s) => s.g === n), NUM, walk, lines, words, minutes, record: get, finish, grade, done, endings, validateStore, week, day };
})(typeof window !== "undefined" ? window : globalThis);
