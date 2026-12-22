(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // AI 小旅行（2026-11-24）：用五站帶大人和小孩看懂 AI 怎麼寫字。內容是我們自己寫的。
  // 每一站：一段說明、一個可以玩的東西（標清楚是「真的算」還是「示意」）、這一站的英文字、一題小問題。
  // 答對小問題就完成這一站，記在 s.aiTour[學生 id] = { done: { "1": "2026-11-24", … } }（完成的那一天）。
  const STATIONS = [
    {
      n: 1,
      id: "token",
      title: "切成小塊",
      short: "AI 讀句子前，會先切成一小塊一小塊",
      intro:
        "AI 讀句子的時候，不是一個字一個字看，而是先切成一小塊一小塊，這種小塊叫 token。常見的字整個是一塊；比較少見的長字，會切成好幾塊。下面這個切字器，是 App 用自己的英文句子練出來的，方法和真的 AI 一樣，只是小很多。",
      more:
        "真的 AI 常用的切字法叫 BPE（或類似的方法），字表有好幾萬到二十幾萬塊；中文字、表情符號也各有自己的塊，真的沒看過的字會退回成更小的位元組。AI 服務的價錢和長度限制，都是用 token 數來算的。",
      real: true,
      words: [
        { en: "token", pos: "n.", zh: "詞元；AI 讀的一小塊文字" },
        { en: "split", pos: "v.", zh: "切開；分開" },
        { en: "common", pos: "adj.", zh: "常見的" },
      ],
      check: {
        q: "AI 讀到很少見的長字（例如 unbelievable）時，通常會怎麼做？",
        options: ["切成好幾小塊再讀", "直接跳過不讀", "先換成中文再讀"],
        answer: 0,
        right: "對！少見的字會被切成好幾塊；常見的字就整塊讀。",
        wrong: "再想想：AI 不會跳過，也不會換成中文。看看上面的 unbelievable 被切成幾塊？",
      },
    },
    {
      n: 2,
      id: "map",
      title: "字的地圖",
      short: "意思接近的字，在 AI 心裡住得很近",
      intro:
        "切好的每一塊，AI 都會換成一長串數字，就像地圖上的位置。意思接近的字，位置也靠在一起：cat 和 kitten 很近，cat 和 truck 很遠。點一個字，看看誰是它的鄰居。",
      more:
        "這一長串數字叫嵌入（embedding），常常有幾百到幾千個維度。要比較兩個字像不像，常用餘弦相似度（cosine similarity）。有名的例子是 king − man + woman 會落在 queen 附近：從「男」到「女」是同一個方向。",
      real: false,
      words: [
        { en: "similar", pos: "adj.", zh: "相似的" },
        { en: "meaning", pos: "n.", zh: "意思" },
        { en: "distance", pos: "n.", zh: "距離" },
      ],
      check: {
        q: "在 AI 的字地圖上，哪兩個字會住得比較近？",
        options: ["puppy 和 dog", "puppy 和 rain", "dog 和 bread"],
        answer: 0,
        right: "對！puppy 是小狗，和 dog 意思很近，所以住在旁邊。",
        wrong: "再想想：意思越接近，住得越近。puppy 是什麼意思呢？",
      },
    },
    {
      n: 3,
      id: "attention",
      title: "誰在看誰",
      short: "讀到 it，AI 會回頭找它指的是誰",
      intro:
        "讀到 it、she、they 這種字的時候，AI 會回頭看前面的每一個字，找出它指的是誰。看得越用力，線就越粗，這叫注意力（attention）。同樣的 it，句子最後換一個字，指的就不一樣了。",
      more:
        "這叫自注意力（self-attention）：每一個字都會看前面所有的字，算出「該注意誰」。模型有很多層，每一層又有很多「頭」，各自注意不同的關係，例如誰指誰、動詞和受詞、句子的開頭和結尾。",
      real: false,
      words: [
        { en: "attention", pos: "n.", zh: "注意力" },
        { en: "refer to", pos: "v.", zh: "指的是" },
        { en: "clue", pos: "n.", zh: "線索" },
      ],
      check: {
        q: "「The cake did not fit in the box because it was too small.」這裡的 it 指的是？",
        options: ["the box（盒子）", "the cake（蛋糕）"],
        answer: 0,
        right: "對！太小的是盒子，所以蛋糕放不進去。AI 也是靠 small 這個線索找到的。",
        wrong: "再想想：蛋糕放不進去，是因為什麼太小？",
      },
    },
    {
      n: 4,
      id: "predict",
      title: "猜下一個字",
      short: "AI 寫字，就是一直猜下一個字",
      intro:
        "AI 寫字的方法，就是一直猜「下一個字是什麼」。它會給每個可能的字一個機率，再挑一個。大膽程度（temperature）調低，它幾乎都挑最有可能的字；調高，它會挑一些意外的字，比較有創意，但也比較容易說錯。",
      more:
        "模型先給每個字一個分數（logits），再用 softmax 換成機率。temperature 讓機率變尖或變平；Top-K 只從前 K 個字裡挑，Top-P 從加起來到 P 的那幾個字裡挑。這個小 AI 用的是 n-gram，只看前面兩個字；真的 AI 可以看前面好幾萬個 token。",
      real: true,
      words: [
        { en: "predict", pos: "v.", zh: "預測" },
        { en: "probability", pos: "n.", zh: "機率" },
        { en: "guess", pos: "v.", zh: "猜" },
      ],
      check: {
        q: "把大膽程度調到最高，小 AI 會怎樣？",
        options: ["比較常挑意外的字", "每次都挑一模一樣的字", "就不會寫字了"],
        answer: 0,
        right: "對！越大膽，意外的字越有機會被挑到，句子比較有創意，也比較容易怪怪的。",
        wrong: "再想想：試試看把滑桿拉到最右邊，再按「讓小 AI 接著寫」幾次。",
      },
    },
    {
      n: 5,
      id: "chat",
      title: "跟 AI 聊天",
      short: "AI 一塊一塊寫，寫到它猜「說完了」",
      intro:
        "跟 AI 聊天時，App 會把你的話和前面的對話包在一起交給 AI。AI 再一塊一塊接著寫，一直寫到它猜「說完了」才停。因為它是用猜的，所以有時候會很有自信地說錯，這叫幻覺（hallucination）。",
      more:
        "聊天 App 會用固定的格式（chat template）標出系統、使用者和 AI 說的話；AI 寫到特別的「結束」token 就停。幻覺沒辦法完全消除，重要的資訊要查來源；工作上也不要把客戶資料、個人資料貼進公司沒有核准的 AI 工具。",
      real: false,
      words: [
        { en: "prompt", pos: "n.", zh: "提示詞；你給 AI 的話" },
        { en: "hallucination", pos: "n.", zh: "幻覺；AI 編出來的錯誤內容" },
        { en: "privacy", pos: "n.", zh: "隱私" },
      ],
      check: {
        q: "AI 很有自信地回答了你一個問題，你應該怎麼做？",
        options: ["重要的事再查一查，或問大人", "它說得很有自信，一定是對的", "把名字和地址也告訴它，它會答得更好"],
        answer: 0,
        right: "對！AI 是用猜的，重要的事要查證。也不要把名字、地址、學校或密碼告訴 AI。",
        wrong: "再想想：AI 是用猜的，會不會猜錯？名字和地址可以隨便告訴別人嗎？",
      },
    },
  ];

  // 第 2 站：字的地圖（示意）。位置是我們畫的：同一類的字靠在一起，
  // 而且「大的 → 小的」是同一個方向（dog → puppy 和 cat → kitten 平行）。
  const MAP = {
    points: [
      { w: "dog", zh: "狗", x: 14, y: 14, g: "animal" },
      { w: "puppy", zh: "小狗", x: 32, y: 22, g: "animal" },
      { w: "cat", zh: "貓", x: 10, y: 32, g: "animal" },
      { w: "kitten", zh: "小貓", x: 28, y: 40, g: "animal" },
      { w: "bird", zh: "鳥", x: 44, y: 10, g: "animal" },
      { w: "apple", zh: "蘋果", x: 66, y: 12, g: "food" },
      { w: "banana", zh: "香蕉", x: 86, y: 18, g: "food" },
      { w: "bread", zh: "麵包", x: 64, y: 30, g: "food" },
      { w: "rice", zh: "米飯", x: 84, y: 36, g: "food" },
      { w: "car", zh: "汽車", x: 12, y: 68, g: "move" },
      { w: "bus", zh: "公車", x: 32, y: 76, g: "move" },
      { w: "truck", zh: "卡車", x: 14, y: 90, g: "move" },
      { w: "bike", zh: "腳踏車", x: 36, y: 60, g: "move" },
      { w: "rain", zh: "雨", x: 64, y: 68, g: "weather" },
      { w: "snow", zh: "雪", x: 84, y: 62, g: "weather" },
      { w: "sun", zh: "太陽", x: 68, y: 88, g: "weather" },
      { w: "cloud", zh: "雲", x: 88, y: 82, g: "weather" },
    ],
    groups: { animal: "動物", food: "食物", move: "交通工具", weather: "天氣" },
    analogy: { from: "dog", to: "puppy", start: "cat", answer: "kitten", options: ["kitten", "bus", "rain"] },
  };
  // 第 3 站：誰在看誰（示意）。weights：it 回頭看每個字有多用力（0–1，App 設定的）
  const ATTENTION = [
    {
      words: ["The", "dog", "chased", "the", "ball", "because", "it", "was", "hungry."],
      it: 6,
      choices: [1, 4],
      answer: 1,
      clue: 8,
      weights: { 1: 0.82, 4: 0.18, 8: 0.6, 2: 0.12 },
      why: "會餓（hungry）的是狗，不是球。",
    },
    {
      words: ["The", "dog", "chased", "the", "ball", "because", "it", "was", "rolling."],
      it: 6,
      choices: [1, 4],
      answer: 4,
      clue: 8,
      weights: { 1: 0.2, 4: 0.8, 8: 0.6, 2: 0.15 },
      why: "會滾（rolling）的是球。只換了最後一個字，it 指的就不一樣了！",
    },
    {
      words: ["The", "cake", "did", "not", "fit", "in", "the", "box", "because", "it", "was", "too", "big."],
      it: 9,
      choices: [1, 7],
      answer: 1,
      clue: 12,
      weights: { 1: 0.78, 7: 0.22, 12: 0.6, 4: 0.2 },
      why: "太大（too big）的是蛋糕，所以放不進盒子。",
    },
  ];
  // 第 4 站：猜的句子（內建字庫的例句；小 AI 沒讀過這一句時才算數）
  const GUESS = [
    { word: "predict", text: "The weather app can predict rain three days early.", zh: "天氣 App 可以提早三天預測會不會下雨。" },
    { word: "computer", text: "I use the computer to make a birthday card.", zh: "我用電腦做生日卡片。" },
  ];
  // 第 5 站：聊天（示意）。回答是我們先寫好的；第三題是 AI 編出來的錯誤答案（幻覺）
  const CHAT = [
    {
      q: "Why is the sky blue?",
      zh: "為什麼天空是藍色的？",
      a: "Sunlight has many colors. The air spreads blue light around the sky more than other colors, so the sky looks blue.",
      fake: false,
      note: "這個回答是對的：陽光裡的藍光比較容易被空氣散開。",
    },
    {
      q: "How many legs does a spider have?",
      zh: "蜘蛛有幾隻腳？",
      a: "A spider has eight legs.",
      fake: false,
      note: "這個回答是對的：蜘蛛有八隻腳（昆蟲才是六隻）。",
    },
    {
      q: "Who was the first person to walk on Mars?",
      zh: "第一個在火星上走路的人是誰？",
      a: "The first person to walk on Mars was Captain Lily Chen, in 2019.",
      fake: true,
      note: "這是 AI 編出來的！到現在還沒有人去過火星，也沒有這個人。AI 不知道答案時，可能會編一個聽起來很像真的答案，這就是幻覺。",
    },
  ];

  // ---------- 進度 ----------
  const MAX = STATIONS.length;
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isDay = (k) => typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(Date.parse(k + "T00:00:00"));
  const has = (s, sid) => Boolean(s && Array.isArray(s.students) && sid && s.students.some((x) => x.id === sid));
  const station = (n) => STATIONS.find((x) => x.n === Number(n)) || null;
  // 這個人走完的站：{ "1": "2026-11-24", … }
  function done(s, sid) {
    const r = s && obj(s.aiTour) && own(s.aiTour, sid) && obj(s.aiTour[sid]) ? s.aiTour[sid] : null;
    return r && obj(r.done) ? r.done : {};
  }
  const count = (s, sid) => Object.keys(done(s, sid)).length;
  // 下一個還沒走完的站（全部走完時是 null）
  function nextStation(s, sid) {
    const d = done(s, sid);
    const x = STATIONS.find((st) => !own(d, String(st.n)));
    return x ? x.n : null;
  }
  // 答對小問題：記下這一站（第一次完成時回傳 true）
  function finish(s, sid, n, now = new Date()) {
    if (!has(s, sid)) throw Error("請先點選是誰在學習");
    if (!station(n)) throw Error("找不到這一站");
    if (!obj(s.aiTour)) s.aiTour = {};
    if (!obj(s.aiTour[sid])) s.aiTour[sid] = { done: {} };
    if (!obj(s.aiTour[sid].done)) s.aiTour[sid].done = {};
    const k = String(n);
    if (own(s.aiTour[sid].done, k)) return false;
    s.aiTour[sid].done[k] = dayKey(now);
    return true;
  }
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("AI 小旅行資料格式錯誤：" + m);
    };
    if (!obj(v)) bad("根結構");
    for (const [sid, r] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照的學生不存在");
      if (!obj(r) || !obj(r.done)) bad("進度");
      for (const [k, day] of Object.entries(r.done)) if (!station(k) || String(Number(k)) !== k || !isDay(day)) bad("完成的站");
    }
    return true;
  }
  L.AiTour = { STATIONS, MAP, ATTENTION, GUESS, CHAT, MAX, station, done, count, nextStation, finish, validateStore };
})(typeof window !== "undefined" ? window : globalThis);
