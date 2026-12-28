(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 今天你當店長（2026-12-27）：便利店裡學數學、看標示。一到六年級各一套，值一次班做五件事。
  // 這裡只有內容和對答案（不碰畫面，測試直接跑這個檔）；店裡怎麼動在 js/shop-work-ui.js 和 tools/world3d/src/store/work.js。
  // 每一件事有兩到三種做法，輪流出現；數字、東西、客人每次重新配。答錯的時候店裡會真的發生那個結果（還空幾格、多幾瓶、少找幾元）。
  // 條目代號：十二年國教數學領域課程綱要的學習內容；標示的規定照衛生福利部、食品藥物管理署的公告（連結在 docs/shop-2026-12-27.md）。

  // ---------- 東西：立體的代號 → 名字、怎麼數、價錢大概在哪裡 ----------
  const N = {
    pet0: ["山泉水", "瓶", 18, 28], pet1: ["烏龍茶", "瓶", 20, 35], pet2: ["綠茶", "瓶", 20, 35], pet3: ["柳橙汁", "瓶", 28, 45], pet4: ["蘋果汁", "瓶", 28, 45], pet5: ["葡萄汁", "瓶", 28, 45],
    milk0: ["鮮奶", "瓶", 32, 48], milk1: ["豆漿", "瓶", 20, 35], milk2: ["巧克力奶", "瓶", 28, 45], milk3: ["草莓奶", "瓶", 28, 45],
    chip0: ["洋芋片", "包", 25, 49], chip1: ["海苔洋芋片", "包", 25, 49], chip2: ["玉米脆片", "包", 20, 45], chip3: ["起司波浪片", "包", 20, 45],
    box0: ["巧克力夾心餅", "盒", 35, 79], box1: ["奶油餅乾", "盒", 35, 79], box2: ["草莓捲心酥", "盒", 35, 79], box3: ["蔬菜餅乾", "盒", 30, 69],
    candy0: ["牛奶糖", "包", 20, 45], candy1: ["水果軟糖", "包", 20, 45], candy2: ["薄荷糖", "包", 15, 35],
    cup0: ["牛肉湯麵", "碗", 28, 59], cup1: ["玉米濃湯麵", "碗", 28, 59], cup2: ["海鮮湯麵", "碗", 28, 59],
    tin0: ["玉米罐頭", "罐", 25, 45], tin1: ["鮪魚罐頭", "罐", 35, 65], tin2: ["番茄湯罐頭", "罐", 30, 55],
    pud0: ["布丁", "個", 12, 20], pud1: ["優格", "個", 25, 39],
    tissue: ["面紙", "盒", 29, 59], wash0: ["洗髮精", "瓶", 119, 289], wash1: ["沐浴乳", "瓶", 99, 259],
    book0: ["故事書", "本", 180, 320], book1: ["昆蟲圖鑑", "本", 260, 450], book2: ["太空的書", "本", 260, 450], book3: ["著色本", "本", 69, 129],
    apple: ["蘋果", "顆", 15, 35], banana: ["香蕉", "根", 8, 15], orange: ["橘子", "顆", 10, 20], lemon: ["檸檬", "顆", 8, 15], grapes: ["葡萄", "串", 69, 129], strawberry: ["草莓", "顆", 5, 10], watermelon: ["西瓜", "顆", 120, 260], pineapple: ["鳳梨", "顆", 69, 120],
    carrot: ["紅蘿蔔", "根", 12, 25], tomato: ["番茄", "顆", 10, 20], potato: ["馬鈴薯", "顆", 12, 25], corn: ["玉米", "根", 20, 35], broccoli: ["花椰菜", "朵", 35, 59], onion: ["洋蔥", "顆", 12, 25],
    bread: ["吐司", "條", 45, 69], cake: ["草莓蛋糕", "塊", 55, 85], cookie: ["餅乾", "片", 10, 20], candy: ["糖果", "顆", 2, 9],
    milk: ["鮮奶", "瓶", 32, 48], juice: ["果汁", "瓶", 28, 45], cheese: ["起司", "塊", 45, 89], egg: ["蛋", "顆", 8, 12], riceball: ["飯糰", "個", 25, 39], icecream: ["冰淇淋", "支", 25, 45],
    bento0: ["排骨便當", "個", 79, 95], bento1: ["雞腿便當", "個", 85, 99], sand0: ["火腿蛋三明治", "個", 32, 45], sand1: ["鮪魚三明治", "個", 32, 45],
    ball: ["球", "顆", 99, 250], robot: ["機器人", "個", 299, 590], hat: ["帽子", "頂", 199, 390], socks: ["襪子", "雙", 39, 79], pencil: ["鉛筆", "枝", 8, 20], book: ["故事書", "本", 180, 320], cup: ["杯子", "個", 79, 180], umbrella: ["雨傘", "把", 129, 299],
  };
  const nm = (k) => N[k][0],
    u = (k) => N[k][1];
  const DRINK = ["pet0", "pet1", "pet2", "pet3", "pet4", "pet5"],
    TEA = ["pet1", "pet2"];
  const AREAS = { fruit: ["水果", "red-apple"], veg: ["蔬菜", "carrot"], bread: ["麵包和點心", "bread"], milk: ["牛奶和蛋", "glass-of-milk"], ice: ["冰淇淋", "ice-cream"], toys: ["玩具和用品", "robot"] };
  const JOBS = {
    stock: ["補貨", "beverage-box"],
    label: ["看標示", "magnifying-glass-tilted-left"],
    tidy: ["歸位", "shopping-bags"],
    price: ["標價", "crayon"],
    weigh: ["秤重", "balance-scale"],
    till: ["收銀", "coin"],
  };
  const LETTER = "ABCDEF";
  // 一顆大概幾公克（秤上放幾顆才像真的）
  // 一公斤大概多少元（照平常買菜的價錢）
  const KG = { orange: [58, 118], apple: [98, 198], potato: [38, 78], tomato: [78, 158], onion: [38, 78], banana: [48, 98] };
  const MASS = { orange: [120, 180], apple: [160, 230], potato: [120, 200], tomato: [90, 150], onion: [150, 220], lemon: [80, 110], egg: [55, 65], banana: [90, 130] };
  // 和幾個積木一樣重（一個積木大約 16 公克）：[代號, 最少, 最多]
  const BLOCKS = [["apple", 10, 14], ["orange", 8, 11], ["potato", 8, 12], ["onion", 9, 13], ["tomato", 6, 9], ["lemon", 5, 7], ["corn", 12, 16], ["banana", 6, 8]];
  const howMany = (k, g1) => Math.max(1, Math.round(g1 / ((MASS[k][0] + MASS[k][1]) / 2)));

  // ---------- 小工具 ----------
  const rand = (rnd) => {
    const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)),
      pick = (l) => l[Math.floor(rnd() * l.length)],
      mix = (l) => {
        const a = l.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      };
    return {
      int, pick, mix,
      some: (l, n) => mix(l).slice(0, n),
      // 一直配，配到合用的
      until: (make, ok) => {
        for (let i = 0; i < 4000; i++) {
          const v = make();
          if (ok(v)) return v;
        }
        throw Error("配不出題目");
      },
      price: (k, step = 1) => Math.round(int(N[k][2], N[k][3]) / step) * step,
    };
  };
  const fx = (v, d = 3) => String(Number(Number(v).toFixed(d)));
  const sum = (l) => l.reduce((a, b) => a + b, 0);
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const uniq = (l) => new Set(l).size === l.length;
  const and = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join("、")}和${l[l.length - 1]}`);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  // 日期：今天往後（往前）幾天
  const WEEK = ["日", "一", "二", "三", "四", "五", "六"];
  const dayAt = (now, off = 0) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), w: d.getDay(), md: `${d.getMonth() + 1} 月 ${d.getDate()} 日`, ymd: `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`, t: d.getTime() };
  };
  const hm = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  // 用最少的錢湊成 v 元
  const MONEY = [1000, 500, 100, 50, 10, 5, 1];
  const coins = (v) => {
    const o = [];
    for (const m of MONEY) while (v >= m) o.push(m), (v -= m);
    return o;
  };

  // ==================== 補貨：冰箱 ====================
  // rack：{ rows 幾層, cols 一層幾瓶, kinds 哪幾種, have 每一格現在放第幾種（-1 是空位、-2 不用放） }
  // load(答案) → { list 搬來的每一瓶是哪一種, order 照這個順序放進哪幾格（沒有就從左上開始）, cartons 用紙箱搬幾箱, per 一箱幾瓶 }
  const cells = (rows, cols, kinds, f) => ({ rows, cols, kinds, have: Array.from({ length: rows * cols }, (_, i) => f(Math.floor(i / cols), i % cols, i)) });
  const n1 = (n, k = 0) => Array(Math.max(0, n)).fill(k);
  // 搬過來放進去，會變成怎樣
  function put(job, a) {
    const { rack } = job,
      q = job.load(a),
      free = rack.have.map((k, i) => (k === -1 ? i : -1)).filter((i) => i >= 0),
      order = (q.order || free).filter((i) => free.includes(i)),
      n = Math.min(order.length, q.list.length);
    return { list: q.list, order: order.slice(0, n), left: q.list.length - n, empty: free.length - n, cartons: q.cartons || 0, per: q.per || 0 };
  }
  const stock = (o) => ({
    job: "stock",
    input: { type: "num", fields: [{ unit: o.unit || "瓶" }] },
    load: (a) => ({ list: n1(a[0]) }),
    act: true,
    miss: (a, r) => (r.left && !r.empty ? `放滿了，籃子裡還多 ${r.left} 瓶。` : r.empty ? `還空 ${r.empty} 格，瓶子不夠。` : ""),
    ...o,
    ans: [].concat(o.ans),
  });

  // ==================== 看標示：推車上的東西 ====================
  // cart：[{ form 形狀, name, pic 圖, tone 顏色, front 正面多寫的字, back 背面 [[項目, 內容]…], big 背面最重要的是第幾項 }]
  const label = (o) => ({ job: "label", act: false, ...o, cart: o.cart.map((x, i) => ({ id: LETTER[i], ...x })) });
  const FRESH = [
    { form: "rice", name: "鮪魚飯糰", pic: "rice-ball", tone: "#2b7cb3", unit: "個", as: "rice0" },
    { form: "rice", name: "肉鬆飯糰", pic: "rice-ball", tone: "#b5652a", unit: "個", as: "rice2" },
    { form: "carton", name: "鮮奶", pic: "glass-of-milk", tone: "#2f7fc6", unit: "盒" },
    { form: "bag", name: "奶油麵包", pic: "bread", tone: "#d98d2b", unit: "包" },
    { form: "box", name: "三明治", pic: "sandwich", tone: "#58a657", unit: "盒" },
    { form: "carton", name: "豆漿", pic: "cup-with-straw", tone: "#a3763f", unit: "盒" },
    { form: "box", name: "草莓蛋糕", pic: "shortcake", tone: "#d85c7a", unit: "盒" },
  ];
  // 可以放比較久的（有效日期差好幾個星期的題目用這些，飯糰不會放三個星期）
  const KEEP = [
    { form: "carton", name: "保久乳", pic: "glass-of-milk", tone: "#2f7fc6", unit: "盒" },
    { form: "carton", name: "蘋果汁", pic: "red-apple", tone: "#c8423a", unit: "盒" },
    { form: "box", name: "夾心餅乾", pic: "cookie", tone: "#3a5a8f", unit: "盒" },
    { form: "bag", name: "洋芋片", pic: "potato", tone: "#d98d2b", unit: "包" },
  ];

  // ==================== 標價：貨架上的東西 ====================
  // shelf：[{ goods: [[代號, 幾個]…], name, price, sub 小字, deal 大字的優惠, band 綁在一起的紙帶 }]
  const price = (o) => ({ job: "price", act: true, ...o });

  // ==================== 秤重、收銀、歸位 ====================
  const weigh = (o) => ({ job: "weigh", act: true, ...o });
  const till = (o) => ({ job: "till", act: true, ...o });
  // 找錢：客人收到 v 元會怎麼說
  const change = (need) => ({
    miss: (a) => (a[0] < need ? `客人說：少了 ${need - a[0]} 元。` : `客人說：多給了 ${a[0] - need} 元，還你。`),
  });

  const G = {};
  // ============================================================ 一年級 ============================================================
  G[1] = {
    stock: [
      // 湊成 10
      (R) => {
        const k = R.pick(DRINK),
          h = R.int(3, 9),
          n = 10 - h;
        return stock({
          id: "g1-ten", code: "N-1-2", ask: [`一排可以放 10 瓶${nm(k)}。`, `現在有 ${h} 瓶，還要搬幾瓶才會放滿？`], ans: n,
          rack: cells(1, 10, [k], (r, c) => (c < h ? 0 : -1)), hint: "亮起來的地方是空的，數一數有幾格。", why: `${h} 瓶再放 ${n} 瓶，就是 10 瓶。`, sum: `10 − ${h} ＝ ${n}`,
        });
      },
      // 兩排都放滿
      (R) => {
        const k = R.pick(DRINK),
          [a, b] = R.until(() => [R.int(5, 9), R.int(5, 9)], ([x, y]) => x !== y && 20 - x - y <= 9),
          n = 20 - a - b;
        return stock({
          id: "g1-two", code: "N-1-3", ask: [`一排放 10 瓶。上面有 ${a} 瓶，下面有 ${b} 瓶。`, "兩排都放滿，一共要搬幾瓶？"], ans: n,
          rack: cells(2, 10, [k], (r, c) => (c < (r ? b : a) ? 0 : -1)), hint: `先看上面那排少幾瓶，再看下面那排少幾瓶。`, why: `上面少 ${10 - a} 瓶，下面少 ${10 - b} 瓶，合起來是 ${n} 瓶。`, sum: `${10 - a} ＋ ${10 - b} ＝ ${n}`,
        });
      },
      // 放滿以後還剩幾瓶
      (R) => {
        const k = R.pick(DRINK),
          [h, b] = R.until(() => [R.int(6, 9), R.int(4, 9)], ([x, y]) => x + y > 11),
          n = h + b - 10;
        return stock({
          id: "g1-left", code: "N-1-3", ask: [`一排放 10 瓶。架上有 ${h} 瓶，籃子裡有 ${b} 瓶。`, "放滿以後，籃子裡剩幾瓶？"], ans: n, act: false,
          load: () => ({ list: n1(b) }), basket: b, rack: cells(1, 10, [k], (r, c) => (c < h ? 0 : -1)), hint: `先想想看：架上再放幾瓶，就會滿 10 瓶？`,
          miss: (v) => (v[0] >= b ? `籃子裡本來有 ${b} 瓶，拿走一些就變少了。` : v[0] === 10 - h ? `${v[0]} 瓶是放到架上的，要看籃子裡剩下的。` : "還不對，再想一次。"), why: `架上再放 ${10 - h} 瓶就滿了，${b} 瓶拿走 ${10 - h} 瓶，剩下 ${n} 瓶。`, sum: `${b} − ${10 - h} ＝ ${n}`,
        });
      },
    ],
    label: [
      // 昨天、今天、明天到期
      (R, now) => {
        const f = R.pick(FRESH),
          t = dayAt(now),
          last = dayAt(now, 1).m !== t.m, // 今天是這個月的最後一天
          first = t.d === 1,
          offs = last ? [-2, -1, 0] : first ? [0, 1, 2] : [-1, 0, 1],
          want = R.pick(last ? [-1, 0] : first ? [0, 1] : [-1, 0, 1]),
          order = R.mix(offs),
          w = { "-1": "昨天", 0: "今天", 1: "明天" }[want],
          tell = { "-2": "是前天", "-1": "是昨天", 0: "就是今天", 1: "是明天", 2: "是後天" };
        return label({
          id: "g1-day", code: "N-1-6",
          ask: [`今天是 ${t.md}。`, want < 0 ? `哪一${f.unit}昨天就到期了？要拿下來，不能賣。` : want ? `哪一${f.unit}明天到期？` : `哪一${f.unit}今天到期？今天要先賣掉。`],
          cart: order.map((o) => ({ ...f, back: [["有效日期", dayAt(now, o).md]], tell: tell[o] })),
          input: { type: "pick" }, ans: [order.indexOf(want)], hint: `${w}是幾月幾日？翻到背面，看有效日期。`,
          miss: (a) => `${LETTER[a[0]]} 的有效日期是 ${dayAt(now, order[a[0]]).md}，${tell[order[a[0]]]}。`,
          why: `今天是 ${t.md}，${want ? `${w}是 ${dayAt(now, want).md}` : "有效日期寫的就是今天"}。`, sum: `${w}：${dayAt(now, want).md}`,
        });
      },
      // 看時鐘貼紙：幾點半做好的
      (R) => {
        const h = R.int(1, 11),
          f = R.pick([{ form: "bag", name: "奶油麵包", pic: "bread", tone: "#d98d2b", unit: "包" }, { form: "box", name: "三明治", pic: "sandwich", tone: "#58a657", unit: "盒" }, { form: "bag", name: "甜甜圈", pic: "doughnut", tone: "#d85c7a", unit: "包" }]),
          half = R.pick([0, 1]),
          t = half ? [h, 30] : [h, 0],
          other = half ? [[h, 0], [h === 11 ? 12 : h + 1, 30]] : [[h, 30], [h === 11 ? 12 : h + 1, 0]],
          list = R.mix([t, ...other]),
          say = ([x, m]) => `${x} 點${m ? "半" : ""}`;
        return label({
          id: "g1-clock", code: "N-1-6", ask: [`每一${f.unit}後面都有時鐘貼紙，畫的是做好的時間。`, `哪一${f.unit}是 ${say(t)}做好的？`],
          cart: list.map((x) => ({ ...f, back: [["做好的時間", x]] })), input: { type: "pick" }, ans: [list.indexOf(t)], hint: half ? "長針指到 6，就是半點。" : "長針指到 12，就是幾點整。",
          miss: (a) => `${LETTER[a[0]]} 的時鐘是 ${say(list[a[0]])}。`, why: half ? `${h} 點半：長針指到 6，短針在 ${h} 和 ${h === 12 ? 1 : h + 1} 的中間。` : `${h} 點：長針指到 12，短針指到 ${h}。`, sum: `${say(t)}做好的`,
        });
      },
    ],
    tidy: [
      // 有一樣東西放錯地方
      (R) => {
        const HOME = { fruit: ["apple", "banana", "orange", "grapes", "pineapple"], veg: ["carrot", "corn", "broccoli", "potato"], bread: ["bread", "cake"], milk: ["milk", "cheese"], ice: ["icecream"], toys: ["ball", "robot", "hat", "cup", "book"] },
          near = { fruit: "veg", veg: "fruit" },
          area = R.pick(["fruit", "veg", "bread", "toys", "milk"]),
          home = R.pick(Object.keys(HOME).filter((x) => x !== area && x !== near[area])),
          k = R.pick(HOME[home]);
        return {
          job: "tidy", id: "g1-home", code: "D-1-1", act: true, ask: ["有一樣東西放錯地方了。", "找找看，點它一下。"], ask2: [`這是${nm(k)}。`, "要放回哪一區？"], odd: { area, item: k }, input: { type: "area" }, ans: [home],
          hint: `想想看，${nm(k)}和什麼東西放在一起？`, miss: (a) => `${AREAS[a[0]][0]}那一區，沒有賣${nm(k)}。`, why: `${nm(k)}放在「${AREAS[home][0]}」那一區。`, sum: `${nm(k)} → ${AREAS[home][0]}`,
        };
      },
    ],
    price: [
      // 從便宜排到貴
      (R) => {
        const ks = R.some(["chip0", "box1", "candy0", "cup0", "tin1", "tissue", "pud0", "socks", "cake", "box2"], 4),
          v = R.until(() => {
            const a = R.int(2, 8),
              b = R.int(a + 1, 9);
            return R.mix([a * 10 + b, b * 10 + a, R.int(12, 95), R.int(12, 95)]);
          }, (l) => uniq(l) && Math.min(...l.flatMap((x, i) => l.slice(i + 1).map((y) => Math.abs(x - y)))) >= 3),
          ans = v.map((_, i) => i).sort((a, b) => v[a] - v[b]);
        return price({
          id: "g1-order", code: "N-1-1", ask: ["把這四樣東西照價錢排好。", "從最便宜的開始點，一個一個點到最貴的。"], shelf: ks.map((k, i) => ({ goods: [[k, 1]], name: nm(k), price: v[i] })), input: { type: "order", lead: ["最便宜", "最貴"] }, ans,
          hint: "先看十位的數字，十位一樣大再看個位。",
          miss: (a) => {
            const i = a.findIndex((x, j) => j && v[x] < v[a[j - 1]]);
            return i > 0 ? `${v[a[i - 1]]} 元比 ${v[a[i]]} 元貴，不能排在前面。` : "";
          },
          why: `從小排到大：${ans.map((i) => v[i]).join("、")}。`, sum: ans.map((i) => v[i]).join(" ＜ "),
        });
      },
      // 帶的錢買得起哪幾樣
      (R) => {
        const ks = R.some(["chip0", "box1", "candy0", "cup0", "tin1", "pud0", "pencil", "cake", "candy2", "cookie", "milk1"], 4),
          m = R.pick([20, 30, 40, 50, 60]),
          v = R.mix([m, R.int(m - 9, m - 2), R.int(m + 2, m + 9), R.pick([R.int(8, m - 10), R.int(m + 11, 95)])]),
          ans = v.map((x, i) => (x <= m ? i : -1)).filter((i) => i >= 0);
        return price({
          id: "g1-buy", code: "N-1-1", ask: [`小貓帶了 ${m} 元，只買一樣。`, "哪幾樣他買得起？全部選出來。"], shelf: ks.map((k, i) => ({ goods: [[k, 1]], name: nm(k), price: v[i] })), input: { type: "many" }, ans,
          hint: `比 ${m} 元便宜，或剛好 ${m} 元，都買得起。`,
          miss: (a) => {
            const over = a.find((i) => v[i] > m),
              gone = ans.find((i) => !a.includes(i));
            return over !== undefined ? `${nm(ks[over])}要 ${v[over]} 元，${m} 元不夠。` : v[gone] === m ? `${nm(ks[gone])}剛好 ${m} 元，也買得起。` : `${nm(ks[gone])}只要 ${v[gone]} 元，也買得起。`;
          },
          why: `${ans.map((i) => `${v[i]} 元`).join("、")}，都沒有超過 ${m} 元。`, sum: `${m} 元買得起 ${ans.length} 樣`,
        });
      },
    ],
    till: [
      // 數客人付了多少錢
      (R) => {
        const k = R.pick(["cake", "bread", "chip0", "box1", "cup0", "socks"]),
          c = R.until(() => [R.int(0, 1), R.int(1, 4), R.int(0, 1), R.int(0, 4)], (x) => sum(x) >= 4 && sum(x) <= 9 && x[0] * 50 + x[1] * 10 + x[2] * 5 + x[3] <= 99 && x[2] + x[3] > 0),
          pay = [...n1(c[0], 50), ...n1(c[1], 10), ...n1(c[2], 5), ...n1(c[3], 1)],
          v = sum(pay);
        return till({
          id: "g1-count", code: "N-1-4", ask: [`客人買了${nm(k)}，付了這些錢。`, "一共是幾元？"], goods: [[k, 1]], pay, input: { type: "num", fields: [{ unit: "元" }] }, ans: [v],
          hint: "從大的開始數：先數 50 元和 10 元，再數 5 元，最後數 1 元。", miss: (a) => (a[0] > v ? `盤子上沒有 ${a[0]} 元這麼多。` : `盤子上不只 ${a[0]} 元。`), why: `從大的開始往上數：${pay.map((_, i) => sum(pay.slice(0, i + 1))).join("、")}，一共 ${v} 元。`, sum: `${pay.length} 個錢幣 ＝ ${v} 元`,
        });
      },
      // 付 10 元、15 元，找錢
      (R) => {
        const k = R.pick(["candy", "strawberry", "pencil", "candy"]),
          [p, m] = R.until(() => [R.int(2, 9), R.pick([10, 10, 15])], ([x, y]) => y - x <= 9),
          n = m - p;
        return till({
          id: "g1-change", code: "N-1-4", ask: [`一${u(k)}${nm(k)} ${p} 元，客人付了 ${m} 元。`, "要找他幾元？從抽屜拿錢給他。"], goods: [[k, 1]], pay: m === 15 ? [10, 5] : [10], input: { type: "coins", have: [1, 5, 10] }, ans: [n], ...change(n),
          hint: `從 ${p} 元開始往上數，數到 ${m} 元。`, why: `${p} 元再加 ${n} 元，就是 ${m} 元。`, sum: `${m} − ${p} ＝ ${n}`,
        });
      },
      // 換錢
      (R) => {
        const [a, b] = R.pick([[50, 10], [10, 5], [10, 1], [5, 1], [100, 10], [100, 50]]),
          n = a / b;
        return till({
          id: "g1-swap", code: "N-1-4", ask: [`客人拿來一${a >= 100 ? "張" : "個"} ${a} 元，想全部換成 ${b} 元的。`, `要給他幾個 ${b} 元？從抽屜拿給他。`], goods: [], pay: [a], input: { type: "coins", have: [b], count: true }, ans: [a], ...change(a),
          hint: `一個 ${b} 元、一個 ${b} 元慢慢數，數到 ${a} 元。`, why: `${n} 個 ${b} 元合起來是 ${a} 元。`, sum: `${a} 元 ＝ ${n} 個 ${b} 元`,
        });
      },
    ],
  };
  // ============================================================ 二年級 ============================================================
  G[2] = {
    stock: [
      // 一層幾瓶、幾層
      (R) => {
        const k = R.pick(DRINK),
          r = R.int(3, 5),
          c = R.int(4, 9);
        return stock({
          id: "g2-mul", code: "N-2-6", ask: [`一層放 ${c} 瓶，${r} 層都要放滿。`, "一共要搬幾瓶？"], ans: r * c, rack: cells(r, c, [k], () => -1),
          hint: `一層是 1 個 ${c}，${r} 層是 ${r} 個 ${c}。`, why: `${r} 個 ${c} 是 ${r * c}。`, sum: `${c} × ${r} ＝ ${r * c}`,
        });
      },
      // 架上已經有幾瓶
      (R) => {
        const k = R.pick(DRINK),
          r = R.int(3, 5),
          c = R.int(4, 9),
          h = R.int(2, c + 2);
        return stock({
          id: "g2-mulsub", code: "N-2-8", ask: [`一層放 ${c} 瓶，${r} 層都要放滿。`, `架上已經有 ${h} 瓶，還要搬幾瓶？`], ans: r * c - h, rack: cells(r, c, [k], (_, __, i) => (i < h ? 0 : -1)),
          hint: `先算全部放滿是幾瓶，再拿掉已經有的 ${h} 瓶。`, why: `放滿要 ${r * c} 瓶，已經有 ${h} 瓶，還要 ${r * c - h} 瓶。`, sum: `${c} × ${r} ＝ ${r * c}，${r * c} − ${h} ＝ ${r * c - h}`,
        });
      },
      // 最下面一層只放幾瓶
      (R) => {
        const k = R.pick(DRINK),
          r = R.int(3, 4),
          c = R.int(5, 9),
          h = R.int(2, c - 2);
        return stock({
          id: "g2-muladd", code: "N-2-8", ask: [`上面 ${r} 層，每層放 ${c} 瓶。最下面一層只放 ${h} 瓶。`, "一共要搬幾瓶？"], ans: r * c + h, rack: cells(r + 1, c, [k], (y, x) => (y === r && x >= h ? -2 : -1)),
          hint: `先算上面 ${r} 層一共幾瓶，再加上最下面的 ${h} 瓶。`, why: `上面是 ${r * c} 瓶，再加 ${h} 瓶是 ${r * c + h} 瓶。`, sum: `${c} × ${r} ＝ ${r * c}，${r * c} ＋ ${h} ＝ ${r * c + h}`,
        });
      },
    ],
    label: [
      // 先到期的排前面
      (R, now) => {
        const f = R.pick(KEEP.filter((x) => x.form === "carton")),
          left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate(), // 這個月還剩幾天
          range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i),
          a0 = Math.min(2, left), // 一定要跨到下個月（年底就會跨年）：幾號比較大，不一定比較晚
          offs = R.mix(a0 ? [...R.some(range(Math.max(1, left - 9), left), a0), ...R.some(range(left + 1, left + 12), 4 - a0)] : [...R.some(range(1, 20), 3), 31 + R.int(1, 8)]),
          ans = offs.map((_, i) => i).sort((a, b) => offs[a] - offs[b]),
          ds = offs.map((o) => dayAt(now, o));
        return label({
          id: "g2-order", code: "N-2-14", ask: ["先到期的要先賣，放最前面。", `看有效日期，從最早的開始點，把四${f.unit}${f.name}排好。`],
          cart: ds.map((d) => ({ ...f, back: [["有效日期", d.ymd]] })), input: { type: "order", lead: ["最早", "最晚"] }, ans, act: true, hint: "先比哪一年，再比幾月，最後比幾日。",
          miss: (a) => {
            const i = a.findIndex((x, j) => j && offs[x] < offs[a[j - 1]]);
            if (i < 1) return "";
            const [p, q] = [ds[a[i]], ds[a[i - 1]]];
            return p.y === q.y ? `${p.md}比 ${q.md}早，要排在前面。` : `${p.ymd}比 ${q.ymd}早，要排在前面。`;
          },
          why: ans.map((i) => ds[i].md).join("、") + "，這樣才對。", sum: ans.map((i) => `${ds[i].m}/${ds[i].d}`).join(" → "),
        });
      },
      // 哪幾盒已經過期
      (R, now) => {
        const f = R.pick(KEEP),
          t = dayAt(now),
          offs = R.mix([0, -R.int(1, 3), R.int(3, 20), R.pick([-R.int(4, 25), R.int(21, 40)])]),
          ds = offs.map((o) => dayAt(now, o)),
          ans = offs.map((o, i) => (o < 0 ? i : -1)).filter((i) => i >= 0);
        return label({
          id: "g2-late", code: "N-2-14", ask: [`今天是 ${t.ymd}。有效日期寫的那一天，還可以賣。`, `哪幾${f.unit}已經過期？全部拿下來。`], cart: ds.map((d) => ({ ...f, back: [["有效日期", d.ymd]] })), input: { type: "many" }, ans, act: true,
          hint: "有效日期在今天以前的，才是過期。",
          miss: (a) => {
            const bad = a.find((i) => !ans.includes(i)),
              gone = ans.find((i) => !a.includes(i));
            return bad !== undefined ? (offs[bad] ? `${LETTER[bad]} 是 ${ds[bad].ymd}，還沒到。` : `${LETTER[bad]} 是今天到期，今天還可以賣。`) : `${LETTER[gone]} 是 ${ds[gone].ymd}，已經過了。`;
          },
          why: `${ans.map((i) => `${LETTER[i]} 的 ${ds[i].md}`).join("、")}在今天以前，已經過期。`, sum: `${ans.map((i) => `${ds[i].m}/${ds[i].d}`).join("、")} 過期`,
        });
      },
      // 看月曆：那一天是星期幾
      (R, now) => {
        const f = R.pick(KEEP),
          d = dayAt(now, R.int(2, 24));
        return label({
          id: "g2-week", code: "N-2-14", ask: [`看看這${f.unit}${f.name}的有效日期。`, "那一天是星期幾？"], cart: [{ ...f, back: [["有效日期", d.ymd]] }], month: { y: d.y, m: d.m, d: d.d }, input: { type: "choice", opts: WEEK.map((w) => `星期${w}`) }, ans: [d.w],
          hint: `在月曆上找到 ${d.d}，再往上看是星期幾。`, miss: (a) => `星期${WEEK[a[0]]}那一直排裡，沒有 ${d.d} 日。`, why: `${d.md}那一格，最上面寫的是「${WEEK[d.w]}」。`, sum: `${d.m}/${d.d} 是星期${WEEK[d.w]}`,
        });
      },
    ],
    price: [
      // 貴幾元
      (R) => {
        const ks = R.some(["wash0", "wash1", "book3", "ball", "cup", "umbrella", "hat"], 2),
          [a, b] = R.until(() => [R.int(125, 389), R.int(95, 289)], ([x, y]) => x - y >= 25 && x % 10 < y % 10),
          ord = R.mix([0, 1]),
          v = ord[0] ? [b, a] : [a, b],
          hi = v[0] > v[1] ? 0 : 1;
        return price({
          id: "g2-diff", code: "N-2-3", ask: [`${nm(ks[0])} ${v[0]} 元，${nm(ks[1])} ${v[1]} 元。`, `${nm(ks[hi])}比${nm(ks[1 - hi])}貴幾元？`], shelf: ks.map((k, i) => ({ goods: [[k, 1]], name: nm(k), price: v[i] })), input: { type: "num", fields: [{ unit: "元" }] }, ans: [a - b],
          hint: "用貴的減便宜的。個位不夠減，要向十位借。", miss: (x) => `${b} 元加 ${x[0]} 元是 ${b + x[0]} 元，不是 ${a} 元。`, why: `${a} 比 ${b} 多 ${a - b}。`, sum: `${a} − ${b} ＝ ${a - b}`,
        });
      },
      // 便宜幾元：新的標價
      (R) => {
        const k = R.pick(["wash0", "wash1", "book0", "ball", "cup", "umbrella", "hat"]),
          [a, d] = R.until(() => [R.int(165, 395), R.int(15, 89)], ([x, y]) => x % 10 && y % 10 && (x % 10 < y % 10 || x % 100 < y));
        return price({
          id: "g2-off", code: "N-2-2", ask: [`${nm(k)}本來一${u(k)} ${a} 元，今天便宜 ${d} 元。`, "新的標價要寫幾元？"], shelf: [{ goods: [[k, 1]], name: nm(k), price: a }], rewrite: true, input: { type: "num", fields: [{ unit: "元" }] }, ans: [a - d],
          hint: `便宜 ${d} 元，就是少 ${d} 元。`, miss: (x) => (x[0] >= a ? `寫 ${x[0]} 元就變貴了，客人不會買。` : `寫 ${x[0]} 元，是便宜 ${a - x[0]} 元，不是 ${d} 元。`), why: `${a} 元少 ${d} 元是 ${a - d} 元。`, sum: `${a} − ${d} ＝ ${a - d}`,
        });
      },
      // 貴了幾元：新的標價
      (R) => {
        const k = R.pick(["wash0", "wash1", "book0", "ball", "cup", "umbrella", "hat"]),
          a = R.until(() => R.int(145, 385), (x) => x % 10 > 2),
          d = R.until(() => R.int(16, 88), (x) => x % 10 && (a % 10) + (x % 10) > 9);
        return price({
          id: "g2-up", code: "N-2-2", ask: [`${nm(k)}本來一${u(k)} ${a} 元，明天開始貴 ${d} 元。`, "明天的標價要寫幾元？"], shelf: [{ goods: [[k, 1]], name: nm(k), price: a }], rewrite: true, input: { type: "num", fields: [{ unit: "元" }] }, ans: [a + d],
          hint: "個位加起來超過 10，要進一到十位。", miss: (x) => (x[0] <= a ? `寫 ${x[0]} 元沒有變貴。` : `寫 ${x[0]} 元，是貴了 ${x[0] - a} 元，不是 ${d} 元。`), why: `${a} 元多 ${d} 元是 ${a + d} 元。`, sum: `${a} ＋ ${d} ＝ ${a + d}`,
        });
      },
    ],
    weigh: [
      // 和幾個積木一樣重
      (R) => {
        const [k, lo, hi] = R.pick(BLOCKS),
          n = R.int(lo, hi);
        return weigh({
          id: "g2-unit", code: "N-2-12", ask: ["在右邊的盤子放積木，放到兩邊一樣重。", `這${u(k)}${nm(k)}和幾個積木一樣重？`], scale: { kind: "balance", left: [[k, 1]], need: n }, input: { type: "add", unit: "個積木", max: 20 }, ans: [n],
          hint: "翹起來是不夠重，沉下去是太重了。", miss: (a) => (a[0] < n ? "右邊還翹著，積木不夠重。" : "右邊沉下去了，積木太多。"), why: `放 ${n} 個積木，兩邊剛好平平的。`, sum: `1 ${u(k)}${nm(k)} ＝ ${n} 個積木`,
        });
      },
      // 誰比較重、重幾個積木
      (R) => {
        const [p, q, a, b] = R.until(() => {
            const [x, y] = R.some(BLOCKS, 2);
            return [x[0], y[0], R.int(x[1], x[2]), R.int(y[1], y[2])];
          }, ([, , x, y]) => x - y >= 2 && x - y <= 9);
        return weigh({
          id: "g2-more", code: "N-2-12", ask: ["牌子上寫的，是和它一樣重的積木。", `${nm(p)}比${nm(q)}重幾個積木？`], alt: `${nm(p)} ${a} 個積木，${nm(q)} ${b} 個積木。`, scale: { kind: "balance", left: [[p, 1]], right: [[q, 1]], tip: -1, tags: [`${a} 個積木`, `${b} 個積木`] }, input: { type: "num", fields: [{ unit: "個積木" }] }, ans: [a - b], act: false,
          hint: `比一比：${a} 個積木比 ${b} 個積木多幾個？`, miss: (x) => `${nm(q)}再加 ${x[0]} 個積木，是 ${b + x[0]} 個，和${nm(p)}的 ${a} 個不一樣重。`, why: `${nm(q)}再加 ${a - b} 個積木，就和${nm(p)}一樣重。`, sum: `${a} − ${b} ＝ ${a - b}`, proof: a - b,
        });
      },
    ],
    till: [
      // 兩樣東西，付 100 元
      (R) => {
        const [ks, v] = R.until(() => {
            const l = R.some(["bread", "cake", "milk", "chip0", "box1", "cup0", "riceball", "sand0", "icecream"], 2);
            return [l, l.map((k) => R.price(k))];
          }, ([, l]) => sum(l) < 98 && sum(l) > 45 && (l[0] % 10) + (l[1] % 10) > 9),
          n = 100 - sum(v);
        return till({
          id: "g2-100", code: "N-2-8", ask: [`${nm(ks[0])} ${v[0]} 元，${nm(ks[1])} ${v[1]} 元。客人付了 100 元。`, "要找他幾元？從抽屜拿錢給他。"], goods: ks.map((k) => [k, 1]), tags: v, pay: [100], input: { type: "coins", have: [1, 5, 10, 50], total: true }, ans: [n], ...change(n),
          hint: "先算兩樣一共幾元，再用 100 去減。", why: `兩樣一共 ${sum(v)} 元，100 元減掉 ${sum(v)} 元，剩 ${n} 元。`, sum: `${v[0]} ＋ ${v[1]} ＝ ${sum(v)}，100 − ${sum(v)} ＝ ${n}`,
        });
      },
      // 三樣一共多少
      (R) => {
        const ks = R.some(["bread", "cake", "milk", "chip0", "box1", "cup0", "riceball", "sand0", "icecream", "socks", "cheese"], 3),
          v = R.until(() => ks.map((k) => R.price(k)), (l) => sum(l.map((x) => x % 10)) > 10 && sum(l) > 100);
        return till({
          id: "g2-three", code: "N-2-8", ask: [`客人買了${and(ks.map(nm))}。`, "看標籤上的價錢，一共是幾元？"], goods: ks.map((k) => [k, 1]), tags: v, input: { type: "num", fields: [{ unit: "元" }] }, ans: [sum(v)],
          hint: "先把前兩樣加起來，再加第三樣。", miss: (a) => (a[0] < sum(v) ? "收銀機說：這樣少收錢了，再加一次。" : "客人說：好像算太多了，再加一次。"), why: `${v[0]} ＋ ${v[1]} 是 ${v[0] + v[1]}，再加 ${v[2]} 是 ${sum(v)}。`, sum: `${v.join(" ＋ ")} ＝ ${sum(v)}`,
        });
      },
      // 付 500 元
      (R) => {
        const k = R.pick(["wash0", "wash1", "ball", "umbrella", "hat", "book"]),
          v = R.until(() => R.price(k), (x) => x % 10 && x % 100 > 10 && x < 390),
          n = 500 - v;
        return till({
          id: "g2-500", code: "N-2-5", ask: [`一${u(k)}${nm(k)} ${v} 元，客人付了 500 元。`, "要找他幾元？從抽屜拿錢給他。"], goods: [[k, 1]], tags: [v], pay: [500], input: { type: "coins", have: [1, 5, 10, 50, 100], total: true }, ans: [n], ...change(n),
          hint: `從 ${v} 元往上湊：先湊成整十，再湊成整百，最後湊到 500。`, why: `${v} 元再加 ${n} 元，就是 500 元。`, sum: `500 − ${v} ＝ ${n}`,
        });
      },
    ],
  };
  // ============================================================ 三年級 ============================================================
  const FOOD = [
    { form: "box", name: "花生夾心餅", pic: "cookie", tone: "#b9772c", in: "小麥粉、花生醬、糖、奶粉", al: ["花生", "牛奶", "含麩質之穀物"] },
    { form: "box", name: "芝麻脆餅", pic: "cookie", tone: "#5a4a3a", in: "小麥粉、芝麻、糖、蛋", al: ["芝麻", "蛋", "含麩質之穀物"] },
    { form: "box", name: "鮮奶布丁", pic: "jar", tone: "#e0a63a", in: "鮮奶、蛋、糖", al: ["牛奶", "蛋"] },
    { form: "bag", name: "芒果果凍", pic: "mango", tone: "#e98a1f", in: "水、芒果、糖、洋菜", al: ["芒果"] },
    { form: "bag", name: "鮮蝦脆片", pic: "popcorn", tone: "#d2522e", in: "樹薯粉、蝦、鹽", al: ["甲殼類"] },
    { form: "carton", name: "無糖豆漿", pic: "cup-with-straw", tone: "#a3763f", in: "水、黃豆", al: ["大豆"] },
    { form: "bag", name: "牛奶吐司", pic: "bread", tone: "#c98a4b", in: "小麥粉、牛奶、糖、酵母", al: ["牛奶", "含麩質之穀物"] },
    { form: "box", name: "杏仁巧克力", pic: "chocolate-bar", tone: "#6a3d24", in: "可可、糖、奶粉、杏仁", al: ["牛奶", "堅果類"] },
    { form: "carton", name: "蘋果汁", pic: "red-apple", tone: "#c8423a", in: "蘋果汁", al: [] },
    { form: "bag", name: "海苔玉米片", pic: "ear-of-corn", tone: "#2f8f6b", in: "玉米、葵花油、海苔、鹽", al: [] },
    { form: "rice", name: "鮪魚蛋飯糰", pic: "rice-ball", tone: "#2b7cb3", as: "rice0", in: "米、鮪魚、蛋、海苔、鹽", al: ["魚類", "蛋"] },
    { form: "bag", name: "醬油米果", pic: "sheaf-of-rice", tone: "#8a5a2b", in: "米、醬油（黃豆、小麥、鹽）、糖", al: ["大豆", "含麩質之穀物"] },
    { form: "bag", name: "綜合堅果", pic: "popcorn", tone: "#7a5230", in: "腰果、核桃、鹽", al: ["堅果類"] },
    { form: "bag", name: "蘋果軟糖", pic: "candy", tone: "#d85c7a", in: "糖、蘋果汁、果膠", al: [] },
  ];
  // 客人怎麼說 → 標示上的寫法
  const ALLERGY = { 花生: "花生", 牛奶: "牛奶", 蛋: "蛋", 芝麻: "芝麻", 堅果: "堅果類", 黃豆: "大豆", 魚: "魚類" };
  const allergen = (l) => (l.length ? [["過敏原資訊", `本產品含有${and(l).replace("和", "及")}，不適合對其過敏體質者食用。`]] : []);
  G[3] = {
    stock: [
      // 平均放
      (R) => {
        const k = R.pick(DRINK),
          r = R.int(3, 5),
          q = R.int(5, 9),
          n = r * q,
          c = Math.min(12, q + 3);
        return stock({
          id: "g3-share", code: "N-3-4", ask: [`籃子裡有 ${n} 瓶，要平均放在 ${r} 層。`, "一層放幾瓶？"], ans: q, basket: n, rack: cells(r, c, [k], () => -1), quiet: true,
          load: (a) => ({ list: n1(n), order: Array.from({ length: r }, (_, y) => Array.from({ length: Math.min(c, a[0]) }, (_, x) => y * c + x)).flat() }),
          hint: `${n} 瓶分成 ${r} 份，每一份一樣多。`,
          miss: (a) => (a[0] > c ? `一層放不下 ${a[0]} 瓶。` : a[0] < q ? `每層放 ${a[0]} 瓶，籃子裡還剩 ${n - a[0] * r} 瓶。` : `每層放 ${a[0]} 瓶，放到第 ${Math.floor(n / a[0]) + 1} 層就不夠了。`),
          why: `${r} 層各放 ${q} 瓶，剛好 ${n} 瓶。`, sum: `${n} ÷ ${r} ＝ ${q}`,
        });
      },
      // 放滿幾層、剩幾瓶
      (R) => {
        const k = R.pick(DRINK),
          c = R.int(6, 9),
          q = R.int(3, 5),
          m = R.int(2, c - 1),
          n = c * q + m;
        return stock({
          id: "g3-left", code: "N-3-4", ask: [`籃子裡有 ${n} 瓶，一層放 ${c} 瓶。`, "可以放滿幾層？還剩幾瓶？"], ans: [q, m], basket: n, rack: cells(5, c, [k], () => -1), quiet: true, input: { type: "num", fields: [{ pre: "放滿", unit: "層" }, { pre: "還剩", unit: "瓶" }] }, act: false, load: () => ({ list: n1(n), order: Array.from({ length: c * q }, (_, i) => i) }),
          hint: `想一想 ${c} 的乘法，最接近 ${n}、又沒有超過的是哪一個？`,
          miss: (a) => (a[0] * c > n ? `放滿 ${a[0]} 層要 ${a[0] * c} 瓶，沒有這麼多。` : a[0] * c + a[1] !== n ? `放滿 ${a[0]} 層是 ${a[0] * c} 瓶，加上 ${a[1]} 瓶是 ${a[0] * c + a[1]} 瓶，不是 ${n} 瓶。` : `還剩 ${a[1]} 瓶，可以再放滿一層。`),
          why: `${c} 瓶一層，${q} 層用掉 ${c * q} 瓶，剩下 ${m} 瓶。`, sum: `${n} ÷ ${c} ＝ ${q}…${m}`,
        });
      },
      // 先減再除
      (R) => {
        const k = R.pick(DRINK),
          r = R.int(3, 4),
          q = R.int(4, 8),
          h = R.int(4, 9),
          c = Math.max(q + 3, h),
          t = r * q + h;
        return stock({
          id: "g3-subdiv", code: "N-3-7", ask: [`一共要放 ${t} 瓶，最上面一層已經放了 ${h} 瓶。`, `其他的平均放在下面 ${r} 層，一層放幾瓶？`], ans: q, basket: t - h, rack: cells(r + 1, c, [k], (y, x) => (y ? -1 : x < h ? 0 : -2)), quiet: true,
          load: (a) => ({ list: n1(t - h), order: Array.from({ length: r }, (_, y) => Array.from({ length: Math.min(c, a[0]) }, (_, x) => (y + 1) * c + x)).flat() }),
          hint: `先算還有幾瓶要放，再分成 ${r} 層。`,
          miss: (a) => (a[0] > c ? `一層放不下 ${a[0]} 瓶。` : a[0] < q ? `每層放 ${a[0]} 瓶，籃子裡還剩 ${t - h - a[0] * r} 瓶。` : `每層放 ${a[0]} 瓶，最後一層就不夠了。`),
          why: `還要放 ${t - h} 瓶，分成 ${r} 層，一層 ${q} 瓶。`, sum: `${t} − ${h} ＝ ${t - h}，${t - h} ÷ ${r} ＝ ${q}`,
        });
      },
    ],
    label: [
      // 過敏的客人
      (R) => {
        const w = R.pick(Object.keys(ALLERGY)),
          al = ALLERGY[w],
          bad = FOOD.filter((f) => f.al.includes(al)),
          good = FOOD.filter((f) => !f.al.includes(al)),
          n = Math.min(bad.length, R.int(1, 2) + (bad.length > 2 ? 1 : 0)),
          b = Math.min(3, Math.max(1, n)),
          list = R.mix([...R.some(bad, b), ...R.some(good, 4 - b)]),
          ans = list.map((f, i) => (f.al.includes(al) ? -1 : i)).filter((i) => i >= 0);
        return label({
          id: "g3-allergy", code: "過敏原標示", ask: [`這位客人對${w}過敏，吃到會不舒服。`, "看背面的標示，哪幾樣可以賣給他？全部選出來。"], guest: true,
          cart: list.map((f) => ({ form: f.form, name: f.name, pic: f.pic, tone: f.tone, as: f.as, back: [["成分", f.in], ...allergen(f.al)] })), input: { type: "many" }, ans,
          hint: `每一樣都要翻到背面，找找看有沒有寫「${al}」。`,
          miss: (a) => {
            const x = a.find((i) => !ans.includes(i)),
              y = ans.find((i) => !a.includes(i));
            return x !== undefined ? `不行！${list[x].name}的標示寫著含有${al}。` : `${list[y].name}沒有${al}，也可以賣給他。`;
          },
          why: `過敏原那一行有寫「${al}」的，都不能給他。`, sum: `可以賣：${ans.map((i) => list[i].name).join("、")}`, more: "配方有時候會換，每一次買都要重新看標示。",
        });
      },
      // 哪一瓶裝得最多：公升和毫升
      (R) => {
        const f = R.pick([{ form: "bottle", name: "山泉水", pic: "droplet", tone: "#2f7fc6", liquid: "#9ecbe0", cap: "#2f7fc6" }, { form: "bottle", name: "綠茶", pic: "leaf-fluttering-in-wind", tone: "#2f7d43", liquid: "#a9b845", cap: "#f3f3ee" }, { form: "bottle", name: "烏龍茶", pic: "leaf-fluttering-in-wind", tone: "#b8332a", liquid: "#a85a22", cap: "#26282c" }]),
          v = R.until(() => R.mix([1000 + R.int(1, 9) * 10, R.int(97, 99) * 10, 1000 + R.int(10, 20) * 10, R.int(60, 95) * 10]), (l) => uniq(l) && Math.max(...l) - l.slice().sort((a, b) => b - a)[1] >= 20),
          top = v.indexOf(Math.max(...v)),
          mixT = v.map((x) => (x > 1000 && R.int(0, 2) ? `1 公升 ${x - 1000} 毫升` : `${x} 毫升`)),
          t = mixT.some((x) => x.includes("公升 ")) ? mixT : v.map((x) => (x > 1000 && x !== v[top] ? `1 公升 ${x - 1000} 毫升` : `${x} 毫升`));
        return label({
          id: "g3-volume", code: "N-3-15", ask: [`客人要買裝得最多的那一瓶${f.name}。`, "看標示上的容量，是哪一瓶？"], cart: t.map((x) => ({ ...f, back: [["品名", f.name], ["容量", x]] })), input: { type: "pick" }, ans: [top],
          hint: "1 公升是 1000 毫升，先全部換成毫升再比。", miss: (a) => `${LETTER[a[0]]} 是 ${v[a[0]]} 毫升，還有更多的。`, why: `換成毫升：${v.map((x, i) => `${LETTER[i]} 是 ${x}`).join("，")}。`, sum: `${LETTER[top]}：${v[top]} 毫升`,
        });
      },
      // 微波要按幾秒
      (R) => {
        const f = R.pick([{ form: "box", name: "雞腿便當", pic: "cooked-rice", tone: "#c8423a" }, { form: "box", name: "義大利麵", pic: "steaming-bowl", tone: "#d2522e" }, { form: "box", name: "咖哩飯", pic: "cooked-rice", tone: "#d98d2b" }]),
          m = R.int(1, 3),
          s = R.pick([10, 15, 20, 30, 40, 45, 50]),
          n = m * 60 + s;
        return label({
          id: "g3-second", code: "N-3-17", ask: [`客人要加熱${f.name}。看背面寫的加熱時間。`, "店裡的微波爐只能按秒數，要按幾秒？"], cart: [{ ...f, back: [["品名", f.name], ["微波加熱", `${m} 分 ${s} 秒`]] }], input: { type: "num", fields: [{ unit: "秒" }] }, ans: [n],
          hint: "1 分鐘是 60 秒。", miss: (a) => (a[0] === m * 100 + s ? "1 分鐘是 60 秒，不是 100 秒。" : a[0] < n ? `${a[0]} 秒不夠久，還是冷的。` : `${a[0]} 秒太久，會太燙。`), why: `${m} 分鐘是 ${m * 60} 秒，再加 ${s} 秒是 ${n} 秒。`, sum: `60 × ${m} ＋ ${s} ＝ ${n}`,
        });
      },
    ],
    price: [
      // 哪一組每瓶比較便宜
      (R) => {
        const k = R.pick(DRINK),
          q = R.until(() => ({ a: R.int(15, 30), n: R.pick([3, 4]), p: R.int(12, 28), m: R.pick([6, 8]), z: R.int(12, 28) }), (x) => uniq([x.a, x.p, x.z]) && Math.max(x.a, x.p, x.z) - Math.min(x.a, x.p, x.z) <= 5),
          list = [{ n: 1, v: q.a }, { n: q.n, v: q.p }, { n: q.m, v: q.z }],
          ans = list.reduce((b, x, i) => (x.v < list[b].v ? i : b), 0);
        return price({
          id: "g3-pack", code: "N-3-6", ask: [`一樣的${nm(k)}，有三種賣法。`, "哪一種，每瓶比較便宜？"], shelf: list.map((x) => ({ goods: [[k, x.n]], name: nm(k), price: x.n * x.v, sub: x.n > 1 ? `一組 ${x.n} 瓶` : "一瓶", band: x.n > 1 ? "#c9402f" : "" })), input: { type: "pick" }, ans: [ans],
          hint: "用一組的價錢除以瓶數，就知道一瓶多少元。", miss: (a) => `這一種每瓶是 ${list[a[0]].v} 元，還有更便宜的。`, why: `每瓶：單買 ${q.a} 元；${list.slice(1).map((x) => `${x.n} 瓶一組是 ${x.n * x.v} ÷ ${x.n} ＝ ${x.v} 元`).join("；")}。`, sum: list[ans].n > 1 ? `${list[ans].n * list[ans].v} ÷ ${list[ans].n} ＝ ${list[ans].v}` : `單買一瓶 ${list[ans].v} 元`,
        });
      },
      // 買一組，每瓶便宜幾元
      (R) => {
        const k = R.pick([...DRINK, "pud0", "cup0", "tin0"]),
          n = R.pick([3, 4, 6]),
          a = R.int(18, 39),
          d = R.int(2, 6),
          p = (a - d) * n;
        return price({
          id: "g3-save", code: "N-3-7", ask: [`${nm(k)}單買一${u(k)} ${a} 元，${n} ${u(k)}一組 ${p} 元。`, `買一組的話，每${u(k)}便宜幾元？`], shelf: [{ goods: [[k, 1]], name: nm(k), price: a, sub: `一${u(k)}` }, { goods: [[k, n]], name: nm(k), price: p, sub: `一組 ${n} ${u(k)}`, band: "#c9402f" }], input: { type: "num", fields: [{ unit: "元" }] }, ans: [d],
          hint: `先算一組裡面，一${u(k)}是多少元。`, miss: (x) => (x[0] === a - d ? `${x[0]} 元是一組裡每${u(k)}的價錢，題目問的是便宜幾元。` : `${n} ${u(k)}一組，每${u(k)}是 ${p} ÷ ${n} 元，再和 ${a} 元比。`), why: `一組裡每${u(k)} ${a - d} 元，比 ${a} 元便宜 ${d} 元。`, sum: `${p} ÷ ${n} ＝ ${a - d}，${a} − ${a - d} ＝ ${d}`,
        });
      },
    ],
    weigh: [
      // 讀指針秤
      (R) => {
        const [k, n] = R.pick([["orange", 4], ["apple", 3], ["potato", 4], ["tomato", 5], ["onion", 4], ["lemon", 5], ["egg", 8]]),
          v = R.until(() => R.int(12, 48) * 20, (x) => x % 100 && x >= MASS[k][0] * n && x <= MASS[k][1] * n);
        return weigh({
          id: "g3-dial", code: "N-3-16", ask: ["這個秤最多可以秤 1 公斤，一小格是 20 公克。", `這些${nm(k)}重幾公克？`], scale: { kind: "dial", max: 1000, big: 100, small: 20, left: [[k, n]], value: v }, input: { type: "num", fields: [{ unit: "公克" }] }, ans: [v],
          hint: "先看指針過了哪一個大的數字，再數後面有幾小格。", miss: (a) => (Math.abs(a[0] - v) < 20 ? "很接近了！一小格是 20 公克。" : a[0] < v ? "指針指的地方比這個多。" : "指針指的地方比這個少。"), why: `過了 ${Math.floor(v / 100) * 100}，再 ${(v % 100) / 20} 小格，是 ${v} 公克。`, sum: `${Math.floor(v / 100) * 100} ＋ ${v % 100} ＝ ${v}`,
        });
      },
      // 還差多少到 1 公斤
      (R) => {
        const [k, n] = R.pick([["orange", 5], ["apple", 4], ["potato", 5], ["tomato", 6], ["onion", 4]]),
          v = R.until(() => R.int(26, 47) * 20, (x) => x % 100 && x >= MASS[k][0] * n && x <= MASS[k][1] * n);
        return weigh({
          id: "g3-kilo", code: "N-3-16", ask: [`客人要剛好 1 公斤的${nm(k)}。一小格是 20 公克。`, "看指針，還差幾公克？"], scale: { kind: "dial", max: 1000, big: 100, small: 20, left: [[k, n]], value: v, more: 1000 }, input: { type: "num", fields: [{ unit: "公克" }] }, ans: [1000 - v],
          hint: "先讀出現在是幾公克，1 公斤是 1000 公克。", miss: (a) => (a[0] === v ? `${v} 公克是現在的重量，題目問還差幾公克。` : `再放 ${a[0]} 公克，會變成 ${v + a[0]} 公克，不是 1000 公克。`), why: `現在 ${v} 公克，再放 ${1000 - v} 公克就是 1000 公克。`, sum: `1000 − ${v} ＝ ${1000 - v}`,
        });
      },
      // 幾公斤幾公克
      (R) => {
        const k = R.pick(["watermelon", "pineapple", "pineapple", "watermelon"]),
          v = k === "watermelon" ? R.until(() => R.int(21, 38) * 100, (x) => x % 1000) : R.until(() => R.int(11, 24) * 100, (x) => x % 1000);
        return weigh({
          id: "g3-both", code: "N-3-16", ask: ["這個秤最多可以秤 4 公斤，一小格是 100 公克。", `這${u(k)}${nm(k)}重幾公克？`], scale: { kind: "dial", max: 4000, big: 1000, small: 100, left: [[k, 1]], value: v }, input: { type: "num", fields: [{ unit: "公克" }] }, ans: [v],
          hint: "1 公斤是 1000 公克。先看過了幾公斤，再數有幾小格。", miss: (a) => (a[0] * 10 === v || a[0] * 100 === v ? "1 公斤是 1000 公克，少寫了 0。" : a[0] < v ? "指針指的地方比這個多。" : "指針指的地方比這個少。"), why: `${Math.floor(v / 1000)} 公斤 ${v % 1000} 公克，就是 ${v} 公克。`, sum: `${Math.floor(v / 1000)} 公斤 ${v % 1000} 公克 ＝ ${v} 公克`,
        });
      },
    ],
    till: [
      // 連乘
      (R) => {
        const k = R.pick(["pud0", "candy", "egg", "cookie", "pencil"]),
          n = R.pick([4, 6, 8, 10]),
          p = R.price(k),
          b = R.int(3, 6),
          q = b * n * p;
        return till({
          id: "g3-mulmul", code: "N-3-7", ask: [`${nm(k)}一${u(k)} ${p} 元，一盒有 ${n} ${u(k)}。`, `客人要買 ${b} 盒，一共幾元？`], goods: [[k, Math.min(6, n)]], tags: [p], input: { type: "num", fields: [{ unit: "元" }] }, ans: [q],
          hint: `先算一盒幾元，再乘 ${b} 盒。`, miss: (a) => (a[0] === n * p ? `${a[0]} 元只是一盒的錢。` : a[0] === b * n ? `${a[0]} 是一共幾${u(k)}，還要再乘一${u(k)}的價錢。` : a[0] < q ? "收銀機說：這樣少收錢了，再算一次。" : "客人說：好像算太多了，再算一次。"), why: `一盒 ${n * p} 元，${b} 盒是 ${q} 元。`, sum: `${p} × ${n} ＝ ${n * p}，${n * p} × ${b} ＝ ${q}`,
        });
      },
      // 大家平分
      (R) => {
        const ks = R.some(["cake", "bread", "grapes", "pineapple", "cheese", "bento0", "bento1"], 2),
          n = R.pick([3, 4, 5]),
          v = R.until(() => ks.map((k) => R.price(k)), (l) => sum(l) % n === 0 && sum(l) > 90),
          t = sum(v);
        return till({
          id: "g3-split", code: "N-3-7", ask: [`${n} 個人一起買${and(ks.map((k, i) => `${nm(k)} ${v[i]} 元`))}。`, "錢要平均分，一個人付幾元？"], goods: ks.map((k) => [k, 1]), tags: v, input: { type: "num", fields: [{ unit: "元" }] }, ans: [t / n],
          hint: `先算一共幾元，再平分給 ${n} 個人。`, miss: (a) => `每個人付 ${a[0]} 元，${n} 個人是 ${a[0] * n} 元，一共要 ${t} 元。`, why: `一共 ${t} 元，${n} 個人平分，一個人 ${t / n} 元。`, sum: `${v[0]} ＋ ${v[1]} ＝ ${t}，${t} ÷ ${n} ＝ ${t / n}`,
        });
      },
      // 買幾瓶，找錢
      (R) => {
        const k = R.pick(["milk", "juice", "riceball", "sand0", "chip0", "icecream"]),
          n = R.int(3, 7),
          p = R.until(() => R.price(k), (x) => x % 10),
          t = n * p,
          m = t < 98 ? 100 : t < 196 ? 200 : 500;
        return till({
          id: "g3-change", code: "N-3-3", ask: [`${nm(k)}一${u(k)} ${p} 元，客人買了 ${n} ${u(k)}，付了 ${m} 元。`, "要找他幾元？從抽屜拿錢給他。"], goods: [[k, n]], tags: [p], pay: coins(m), input: { type: "coins", have: [1, 5, 10, 50, 100], total: true }, ans: [m - t], ...change(m - t),
          hint: `先算 ${n} ${u(k)}要幾元。`, why: `${n} ${u(k)}是 ${t} 元，${m} 元減掉 ${t} 元是 ${m - t} 元。`, sum: `${p} × ${n} ＝ ${t}，${m} − ${t} ＝ ${m - t}`,
        });
      },
    ],
  };
  // ============================================================ 四年級 ============================================================
  G[4] = {
    stock: [
      // 最少要搬幾箱
      (R) => {
        const k = R.pick(DRINK),
          b = R.pick([12, 15, 18]),
          [r, c] = R.until(() => [R.int(4, 5), R.int(9, 13)], ([x, y]) => x * y > b * 2 && (x * y) % b > 1 && Math.ceil((x * y) / b) <= 6),
          n = r * c,
          q = Math.ceil(n / b);
        return stock({
          id: "g4-ceil", code: "N-4-2", unit: "箱", ask: [`這扇門要補 ${n} 瓶，倉庫裡一箱有 ${b} 瓶。`, "最少要搬幾箱才夠？"], ans: q, rack: cells(r, c, [k], () => -1), load: (a) => ({ list: n1(a[0] * b), cartons: a[0], per: b }),
          hint: `一箱一箱加：${b}、${b * 2}、${b * 3}……到哪裡才夠 ${n} 瓶？`, miss: (a) => (a[0] < q ? `${a[0]} 箱是 ${a[0] * b} 瓶，還差 ${n - a[0] * b} 瓶。` : `搬 ${q} 箱就夠了，多搬了 ${a[0] - q} 箱。`),
          why: `${q - 1} 箱只有 ${(q - 1) * b} 瓶，不夠；${q} 箱有 ${q * b} 瓶，才夠。`, sum: `${n} ÷ ${b} ＝ ${q - 1}…${n - (q - 1) * b}，要搬 ${q} 箱`,
        });
      },
      // 幾扇門、一箱幾瓶：先乘再除
      (R) => {
        const k = R.pick(DRINK),
          q = R.until(() => ({ d: R.int(2, 4), r: R.int(4, 5), c: R.int(6, 12), b: R.pick([12, 15, 20, 24]) }), (x) => (x.d * x.r * x.c) % x.b === 0 && (x.r * x.c) % x.b !== 0 && (x.d * x.r * x.c) / x.b <= 8),
          n = q.r * q.c,
          a = (q.d * n) / q.b;
        return stock({
          id: "g4-muldiv", code: "N-4-3", unit: "箱", ask: [`${q.d} 扇門都是空的，一扇門要放 ${n} 瓶。一箱有 ${q.b} 瓶。`, "一共要搬幾箱，才會剛好放滿？"], ans: a, rack: cells(q.r, q.c, [k], () => -1), quiet: true, load: (x) => ({ list: n1(Math.min(n, x[0] * q.b)), cartons: x[0], per: q.b }),
          hint: `先算 ${q.d} 扇門一共要幾瓶，再看可以裝成幾箱。`, miss: (x) => `${x[0]} 箱是 ${x[0] * q.b} 瓶，${q.d} 扇門要 ${q.d * n} 瓶，${x[0] < a ? `還差 ${q.d * n - x[0] * q.b} 瓶` : `多了 ${x[0] * q.b - q.d * n} 瓶`}。`,
          why: `一共要 ${q.d * n} 瓶，一箱 ${q.b} 瓶，是 ${a} 箱。`, sum: `${n} × ${q.d} ÷ ${q.b} ＝ ${a}`,
        });
      },
      // 連除
      (R) => {
        const k = R.pick(DRINK),
          d = R.int(3, 6),
          r = R.int(4, 5),
          q = R.int(6, 9),
          n = d * r * q,
          c = q + 3;
        return stock({
          id: "g4-divdiv", code: "N-4-3", ask: [`${n} 瓶要平均放進 ${d} 扇門，每扇門有 ${r} 層。`, "每一層要放幾瓶？"], ans: q, rack: cells(r, c, [k], () => -1), quiet: true,
          load: (a) => ({ list: n1(Math.min(r * q, r * Math.min(c, a[0]))), order: Array.from({ length: r }, (_, y) => Array.from({ length: Math.min(c, a[0]) }, (_, x) => y * c + x)).flat() }),
          hint: `先算一扇門放幾瓶，再算一層放幾瓶。`, miss: (a) => `每層 ${a[0]} 瓶，${d} 扇門、每扇 ${r} 層，一共是 ${a[0] * r * d} 瓶，不是 ${n} 瓶。`, why: `一扇門 ${n / d} 瓶，分成 ${r} 層，一層 ${q} 瓶。`, sum: `${n} ÷ ${d} ÷ ${r} ＝ ${q}`,
        });
      },
    ],
    label: [
      // 哪幾個要下架
      (R, now) => {
        const fs = R.some(FRESH.filter((x) => !/鮮奶|豆漿/.test(x.name)), 4),
          at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), R.int(9, 18), R.pick([0, 10, 20, 30, 40, 50])),
          make = () => {
            const keep = R.pick([12, 16, 18, 20, 24]),
              gap = R.pick([-1, 1]) * (R.int(1, 8) * 20 + R.pick([0, 10])), // 到期離現在幾分鐘（負的是已經過了）
              end = new Date(at.getTime() + gap * 60000),
              from = new Date(end.getTime() - keep * 3600000);
            return { keep, gap, end, from };
          },
          list = R.until(() => fs.map(make), (l) => l.some((x) => x.gap < 0) && l.some((x) => x.gap > 0) && l.filter((x) => x.from.getDate() !== at.getDate()).length > 1 && uniq(l.map((x) => x.gap))),
          ans = list.map((x, i) => (x.gap < 0 ? i : -1)).filter((i) => i >= 0),
          day = (d) => `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${hm(d)}`;
        return label({
          id: "g4-expire", code: "N-4-13", ask: [`現在是 ${day(at)}。`, "哪幾個已經超過可以賣的時間，要拿下來？全部選出來。"], cart: list.map((x, i) => ({ ...fs[i], back: [["製作時間", day(x.from)], ["可以賣", `${x.keep} 小時`]] })), input: { type: "many" }, ans, act: true, clock: hm(at),
          hint: "製作時間加上可以賣的時間，就是賣到幾點。24 小時剛好是一天。",
          miss: (a) => {
            const x = a.find((i) => !ans.includes(i)),
              y = ans.find((i) => !a.includes(i)),
              i = x !== undefined ? x : y;
            return `${LETTER[i]} 可以賣到 ${day(list[i].end)}，${list[i].gap < 0 ? "已經過了" : "還沒到"}。`;
          },
          why: list.map((x, i) => `${LETTER[i]} 賣到 ${x.end.getDate()} 日 ${hm(x.end)}`).join("，") + "。", sum: `${ans.map((i) => LETTER[i]).join("、")} 要下架`,
        });
      },
      // 可以賣到幾點
      (R, now) => {
        const f = R.pick(FRESH.filter((x) => !/鮮奶|豆漿/.test(x.name))),
          from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, R.int(14, 22), R.pick([10, 20, 30, 40, 50])),
          keep = R.until(() => R.int(10, 23), (k) => from.getHours() + k > 25 && from.getHours() + k < 44),
          end = new Date(from.getTime() + keep * 3600000);
        return label({
          id: "g4-until", code: "N-4-13", ask: [`看看這${f.unit}${f.name}的製作時間，還有可以賣幾小時。`, "可以賣到幾日幾點？"], cart: [{ ...f, back: [["製作時間", `${from.getMonth() + 1} 月 ${from.getDate()} 日 ${hm(from)}`], ["可以賣", `${keep} 小時`]] }], input: { type: "num", fields: [{ pre: `${end.getMonth() + 1} 月`, unit: "日" }, { unit: `時 ${end.getMinutes()} 分` }] }, ans: [end.getDate(), end.getHours()],
          hint: "先算到半夜 24 點還有幾小時，剩下的時間從隔天 0 點開始算。", miss: (a) => (a[1] > 23 ? "一天只有 24 小時，過了 24 點就是隔天。" : a[0] === from.getDate() ? "過了半夜 12 點，日期要換成隔天。" : a[0] !== end.getDate() ? "日期再看一次。" : `從 ${hm(from)} 往後算 ${keep} 小時，時間再算一次。`),
          why: `${from.getHours()} ＋ ${keep} ＝ ${from.getHours() + keep}，減掉 24 是 ${end.getHours()}，所以是隔天 ${hm(end)}。`, sum: `${hm(from)} 過 ${keep} 小時 ＝ 隔天 ${hm(end)}`,
        });
      },
      // 小數的容量
      (R) => {
        const f = R.pick([{ form: "bottle", name: "山泉水", pic: "droplet", tone: "#2f7fc6", liquid: "#9ecbe0", cap: "#2f7fc6" }, { form: "bottle", name: "綠茶", pic: "leaf-fluttering-in-wind", tone: "#2f7d43", liquid: "#a9b845", cap: "#f3f3ee" }, { form: "bottle", name: "蘋果汁", pic: "red-apple", tone: "#c8423a", liquid: "#dba23c", cap: "#6fae3c" }]),
          t = R.int(1, 1),
          x = R.int(2, 8),
          v = R.mix([t + x / 10, t + (x - 1) / 10 + R.int(5, 9) / 100, t + R.int(2, 9) / 100, R.int(85, 98) / 100].map((y) => Number(y.toFixed(2)))),
          ans = v.map((_, i) => i).sort((a, b) => v[b] - v[a]);
        return label({
          id: "g4-litre", code: "N-4-7", ask: [`把四瓶${f.name}照容量排好。`, "從裝得最多的開始點。"], cart: v.map((y) => ({ ...f, back: [["品名", f.name], ["容量", `${fx(y)} 公升`]] })), input: { type: "order", lead: ["最多", "最少"] }, ans, act: true,
          hint: "先比個位，再比小數點後第一位，最後比第二位。位數多，不一定比較大。",
          miss: (a) => {
            const i = a.findIndex((y, j) => j && v[y] > v[a[j - 1]]);
            return i > 0 ? `${fx(v[a[i]])} 公升比 ${fx(v[a[i - 1]])} 公升多，要排在前面。` : "";
          },
          why: `${ans.map((i) => v[i].toFixed(2)).join("、")}，都看成兩位小數就好比了。`, sum: ans.map((i) => fx(v[i])).join(" ＞ "),
        });
      },
    ],
    price: [
      // 每 100 毫升多少元
      (R) => {
        const k = R.pick(["milk0", "milk1", "milk2"]),
          S = R.some([200, 300, 400, 500, 900, 1000], 3).sort((a, b) => a - b),
          r = R.until(() => S.map(() => R.int(6, 12)), (l) => l.filter((x) => x === Math.min(...l)).length === 1 && Math.max(...l) - Math.min(...l) <= 4),
          v = S.map((s, i) => (s / 100) * r[i]),
          ans = r.indexOf(Math.min(...r));
        return price({
          id: "g4-per100", code: "N-4-3", ask: [`三種大小的${nm(k)}。`, "哪一種，每 100 毫升比較便宜？"], shelf: S.map((s, i) => ({ goods: [[k, 1]], name: nm(k), price: v[i], sub: `${s} 毫升`, size: 0.72 + (0.28 * s) / 1000 })), input: { type: "pick" }, ans: [ans],
          hint: `${S[0]} 毫升是 ${S[0] / 100} 個 100 毫升，用價錢除以 ${S[0] / 100}。`, miss: (a) => `這一種每 100 毫升要 ${r[a[0]]} 元，還有更便宜的。`, why: `每 100 毫升：${S.map((s, i) => `${v[i]} ÷ ${s / 100} ＝ ${r[i]}`).join("；")}。`, sum: `${v[ans]} ÷ ${S[ans] / 100} ＝ ${r[ans]}`,
        });
      },
      // 看長條圖
      (R) => {
        const ks = R.some(DRINK, 4),
          step = R.pick([5, 10, 20]),
          v = R.until(() => ks.map(() => R.int(2, 9) * step), (l) => uniq(l)),
          [i, j] = R.until(() => R.some([0, 1, 2, 3], 2), ([a, b]) => v[a] - v[b] >= step * 2);
        return price({
          id: "g4-chart", title: "看銷量", code: "D-4-1", ask: ["這是上星期賣出的瓶數。", `${nm(ks[i])}比${nm(ks[j])}多賣幾瓶？`], shelf: ks.map((k) => ({ goods: [[k, 1]], name: nm(k), price: R.price(k) })), alt: `長條圖，一格是 ${step} 瓶：${ks.map((k, n) => `${nm(k)} ${v[n]} 瓶`).join("，")}。`, chart: { kind: "bar", title: "上星期賣出的瓶數", rows: ks.map((k, n) => [nm(k), v[n]]), step, unit: "瓶", at: [i, j] }, input: { type: "num", fields: [{ unit: "瓶" }] }, ans: [v[i] - v[j]],
          hint: `先看左邊：一格是 ${step} 瓶。`, miss: (a) => (a[0] * step === v[i] - v[j] ? `一格是 ${step} 瓶，不是 1 瓶。` : `先讀出${nm(ks[i])}賣幾瓶，再讀出${nm(ks[j])}賣幾瓶。`), why: `${nm(ks[i])} ${v[i]} 瓶，${nm(ks[j])} ${v[j]} 瓶。`, sum: `${v[i]} − ${v[j]} ＝ ${v[i] - v[j]}`,
        });
      },
      // 估算：四捨五入到百位
      (R) => {
        const ks = R.some(["wash0", "wash1", "ball", "hat", "umbrella", "book0", "cup"], 3),
          v = R.until(() => ks.map(() => R.int(108, 392)), (l) => l.every((x) => x % 100 > 8 && x % 100 < 92 && Math.abs((x % 100) - 50) > 6 && x % 10) && l.some((x) => x % 100 > 50) && l.some((x) => x % 100 < 50)),
          r = v.map((x) => Math.round(x / 100) * 100);
        return price({
          id: "g4-round", title: "估價", code: "N-4-4", ask: ["客人想先知道這三樣大約要多少錢。", "把每一樣的價錢四捨五入到百位，再加起來，大約幾元？"], shelf: ks.map((k, i) => ({ goods: [[k, 1]], name: nm(k), price: v[i] })), input: { type: "num", fields: [{ pre: "大約", unit: "元" }] }, ans: [sum(r)],
          hint: "看十位：5 以上進到下一百，4 以下就捨去。", miss: (a) => (a[0] === sum(v) ? "這是準確的價錢。先把每一樣變成整百，再加。" : "每一樣都先看十位，再決定是進還是捨。"), why: `${v.map((x, i) => `${x} 大約 ${r[i]}`).join("，")}。`, sum: `${r.join(" ＋ ")} ＝ ${sum(r)}`,
        });
      },
    ],
    weigh: [
      // 扣掉籃子
      (R) => {
        const k = R.pick(["orange", "apple", "potato", "tomato", "onion"]),
          b = R.pick([0.15, 0.18, 0.25, 0.35, 0.28]),
          w = R.until(() => R.int(65, 145) / 100, (x) => Math.round(x * 100) % 10),
          n = howMany(k, w * 1000),
          t = Number((w + b).toFixed(2));
        return weigh({
          id: "g4-net", code: "N-4-7", ask: [`${nm(k)}和籃子一起秤，看看秤上寫幾公斤。空的籃子重 ${b} 公斤。`, `${nm(k)}重幾公斤？`], scale: { kind: "digital", left: [[k, n]], basket: true, value: t, digits: 2 }, input: { type: "num", dec: 2, fields: [{ unit: "公斤" }] }, ans: [w],
          hint: "秤上的重量，要減掉籃子的重量。小數點要對齊。", miss: (a) => `${fx(a[0])} 公斤加籃子 ${b} 公斤，是 ${fx(a[0] + b)} 公斤，秤上寫的是 ${fx(t)} 公斤。`, why: `${fx(t)} 公斤減掉籃子 ${b} 公斤，是 ${fx(w)} 公斤。`, sum: `${t.toFixed(2)} − ${b.toFixed(2)} ＝ ${w.toFixed(2)}`,
        });
      },
      // 一包幾公斤，買幾包
      (R) => {
        const k = R.pick(["orange", "apple", "potato", "tomato", "onion"]),
          w = R.until(() => R.int(35, 95) / 100, (x) => Math.round(x * 100) % 10),
          n = R.int(3, 6),
          t = Number((w * n).toFixed(2));
        return weigh({
          id: "g4-times", code: "N-4-7", ask: [`秤上是一份${nm(k)}。`, `客人要買 ${n} 份一樣重的，一共幾公斤？`], scale: { kind: "digital", left: [[k, howMany(k, w * 1000)]], value: w, digits: 2, times: n }, input: { type: "num", dec: 2, fields: [{ unit: "公斤" }] }, ans: [t],
          hint: `先當成 ${Math.round(w * 100)} × ${n} 來算，再把小數點點回去。`, miss: (a) => (Math.abs(a[0] * 10 - t) < 1e-6 || Math.abs(a[0] / 10 - t) < 1e-6 || Math.abs(a[0] / 100 - t) < 1e-6 ? "數字對了，小數點的位置再看一次。" : `一份 ${fx(w)} 公斤，${n} 份是 ${n} 個 ${fx(w)}。`), why: `${n} 個 ${fx(w)} 是 ${fx(t)}。`, sum: `${fx(w)} × ${n} ＝ ${fx(t)}`,
        });
      },
    ],
    till: [
      // 併成一個算式：付的錢 − 單價 × 幾個
      (R) => {
        const k = R.pick(["bento0", "bento1", "sand0", "milk", "riceball", "chip0", "cake"]),
          n = R.int(4, 9),
          p = R.until(() => R.price(k), (x) => x % 10),
          t = n * p,
          m = t < 490 ? 500 : 1000;
        return till({
          id: "g4-one", code: "R-4-1", ask: [`${nm(k)}一${u(k)} ${p} 元，客人買 ${n} ${u(k)}，付了 ${m} 元。`, "要找他幾元？從抽屜拿錢給他。"], goods: [[k, Math.min(6, n)]], tags: [p], pay: [m], input: { type: "coins", have: [1, 5, 10, 50, 100, 500], total: true }, ans: [m - t], ...change(m - t),
          hint: `寫成一個算式：${m} − ${p} × ${n}，要先算乘法。`, why: `先算 ${p} × ${n} ＝ ${t}，再算 ${m} − ${t}。`, sum: `${m} − ${p} × ${n} ＝ ${m - t}`,
        });
      },
      // 括號：一人一份
      (R) => {
        const a = R.pick(["bento0", "bento1", "sand0", "sand1", "riceball"]),
          b = R.pick(["milk", "juice", "pud1"]),
          n = R.int(3, 8),
          [p, q] = R.until(() => [R.price(a), R.price(b)], ([x, y]) => (x + y) % 10),
          t = (p + q) * n;
        return till({
          id: "g4-paren", code: "R-4-1", ask: [`${n} 個人來買，每個人都買一${u(a)}${nm(a)} ${p} 元和一${u(b)}${nm(b)} ${q} 元。`, "一共要收幾元？"], goods: [[a, Math.min(3, n)], [b, Math.min(3, n)]], tags: [p, q], input: { type: "num", fields: [{ unit: "元" }] }, ans: [t],
          hint: "先算一個人要付幾元，再乘人數。", miss: (x) => (x[0] === p + q * n || x[0] === p * n + q ? "兩樣東西都要乘人數。" : x[0] === p + q ? `${x[0]} 元是一個人的錢。` : x[0] < t ? "收銀機說：這樣少收錢了，再算一次。" : "客人說：好像算太多了，再算一次。"), why: `一個人 ${p + q} 元，${n} 個人是 ${t} 元。`, sum: `（${p} ＋ ${q}）× ${n} ＝ ${t}`,
        });
      },
    ],
  };
  // ============================================================ 五年級 ============================================================
  // 水果、圖、標籤的顏色、果汁的顏色
  const JUICE = [["柳橙", "tangerine", "#d97a16", "#f0a02c"], ["蘋果", "red-apple", "#c8423a", "#dba23c"], ["葡萄", "grapes", "#6b3f96", "#5b2f7d"], ["鳳梨", "pineapple", "#3f8f4a", "#e8c23e"], ["桃子", "peach", "#d9654a", "#f0b48e"], ["檸檬", "lemon", "#4f8f3a", "#dfd15a"]];
  const DAYS5 = ["星期一", "星期二", "星期三", "星期四", "星期五"];
  G[5] = {
    stock: [
      // 平均
      (R) => {
        const k = R.pick(DRINK),
          [r, c] = R.pick([[3, 8], [4, 6], [4, 7], [4, 8], [4, 9], [3, 10], [5, 6], [4, 10], [5, 9]]),
          m = r * c,
          v = R.until(() => {
            const d = Array.from({ length: 4 }, () => R.int(-9, 9));
            return [...d, -sum(d)].map((x) => m + x);
          }, (l) => l[4] > m - 12 && l[4] < m + 12 && new Set(l).size >= 4 && l.every((x) => x > 5) && l.filter((x) => x === m).length === 0),
          h = R.int(3, c + 4);
        return stock({
          id: "g5-mean", code: "N-5-2", ask: ["下面是五天賣出的瓶數。今天要放得和平均一樣多。", `架上還有 ${h} 瓶，要再搬幾瓶？`], ans: m - h, rack: cells(r, c, [k], (_, __, i) => (i < h ? 0 : -1)), chart: { kind: "table", rows: DAYS5.map((d, i) => [d, v[i]]), unit: "瓶" },
          hint: "平均：把五天的瓶數加起來，再除以 5。", miss: (a, q) => (a[0] === m ? `${m} 瓶是平均，架上已經有 ${h} 瓶了。` : q.left ? `放滿了，還多 ${q.left} 瓶。` : `還空 ${q.empty} 格。`), why: `五天一共 ${m * 5} 瓶，平均 ${m} 瓶，減掉 ${h} 瓶是 ${m - h} 瓶。`, sum: `${m * 5} ÷ 5 ＝ ${m}，${m} − ${h} ＝ ${m - h}`,
        });
      },
      // 分數
      (R) => {
        const k = R.pick(DRINK),
          [r, c] = R.pick([[5, 8], [5, 10], [5, 12], [4, 9], [4, 10], [4, 12], [3, 12]]),
          h = R.int(1, r - 1),
          n = r * c,
          e = gcd(h, r),
          f = `${h / e}/${r / e}`;
        return stock({
          id: "g5-frac", code: "N-5-5", ask: [`這扇門放滿是 ${n} 瓶，現在只剩 {${f}}。`, "還要搬幾瓶才會放滿？"], ans: n - h * c, rack: cells(r, c, [k], (y) => (y >= r - h ? 0 : -1)),
          hint: `只剩 {${f}}，就是空了 {${(r - h) / e}/${r / e}}。`, miss: (a, q) => (a[0] === h * c ? `${h * c} 瓶是架上還有的，要搬的是空的那些。` : q.left ? `放滿了，還多 ${q.left} 瓶。` : `還空 ${q.empty} 格。`), why: `空了 {${(r - h) / e}/${r / e}}，${n} 瓶的 {${(r - h) / e}/${r / e}} 是 ${n - h * c} 瓶。`, sum: `${n} × {${(r - h) / e}/${r / e}} ＝ ${n - h * c}`,
        });
      },
      // 最多分成幾籃：最大公因數
      (R) => {
        const [a, b] = R.some(DRINK, 2),
          [q, x, y] = R.until(() => [R.int(3, 6), R.int(2, 6), R.int(2, 6)], ([d, m, n]) => m !== n && gcd(m, n) === 1 && m + n <= 9 && d * m <= 30 && d * n <= 30);
        return stock({
          id: "g5-gcd", code: "N-5-3", unit: "籃", act: true, ask: [`${nm(a)} ${q * x} 瓶、${nm(b)} ${q * y} 瓶，要裝成一籃一籃，每一籃都一樣，而且剛好裝完。`, "最多可以裝成幾籃？"], ans: q, packs: { kinds: [a, b], n: [q * x, q * y] }, load: (v) => ({ list: [], packs: v[0] }), rack: null,
          hint: `${q * x} 的因數有哪些？${q * y} 的因數有哪些？兩邊都有的，最大的是哪一個？`, miss: (v) => (!v[0] ? "0 籃不能裝。" : (q * x) % v[0] ? `分成 ${v[0]} 籃，${nm(a)} ${q * x} 瓶不能剛好分完。` : (q * y) % v[0] ? `分成 ${v[0]} 籃，${nm(b)} ${q * y} 瓶不能剛好分完。` : `${v[0]} 籃可以剛好分完，還可以分成更多籃。`),
          why: `${q * x} 和 ${q * y} 的最大公因數是 ${q}。每籃有 ${x} 瓶${nm(a)}、${y} 瓶${nm(b)}。`, sum: `（${q * x}，${q * y}）的最大公因數 ＝ ${q}`,
        });
      },
    ],
    label: [
      // 裡面有幾毫升果汁
      (R) => {
        const f = R.pick(JUICE),
          p = R.pick([10, 15, 20, 25, 30, 35, 40, 45]),
          v = R.until(() => R.int(5, 16) * 50, (x) => (x * p) % 100 === 0 && x >= 250),
          n = (v * p) / 100;
        return label({
          id: "g5-juice", code: "N-5-10", ask: [`看看這瓶${f[0]}汁飲料的標示。`, "裡面真正的果汁有幾毫升？"], cart: [{ form: "bottle", name: `${f[0]}汁飲料`, pic: f[1], tone: f[2], liquid: f[3], cap: "#fffaf0", front: `原汁含有率 ${p}%`, back: [["品名", `${f[0]}汁飲料`], ["原汁含有率", `${p}%`], ["容量", `${v} 毫升`]] }], input: { type: "num", fields: [{ unit: "毫升" }] }, ans: [n],
          hint: `${p}% 就是 100 份裡面的 ${p} 份。`, miss: (a) => (a[0] === v - n ? `${a[0]} 毫升是水和糖那些，不是果汁。` : a[0] * 10 === n || a[0] === n * 10 ? "數字對了，位數再看一次。" : a[0] >= v ? "比整瓶還多，不可能。" : `${v} 毫升的 10% 是 ${v / 10} 毫升，用這個再想想看。`), why: `${p}% 就是 ${p / 100}。${v} 毫升的 ${p / 100} 倍，就是裡面真正的果汁。`, sum: `${v} × ${p / 100} ＝ ${n}`,
        });
      },
      // 哪一瓶的果汁最多
      (R) => {
        const f = R.pick(JUICE),
          q = R.until(() => [[100, R.int(4, 6) * 50], [R.pick([25, 30, 35, 40, 50]), R.int(10, 16) * 50], [R.pick([10, 15, 20, 25]), R.int(16, 24) * 50]], (l) => {
            const w = l.map(([p, v]) => (p * v) / 100).sort((a, b) => b - a);
            return w.every((x) => Number.isInteger(x)) && w[0] - w[1] >= 20 && w[0] - w[2] < 160;
          }),
          list = R.mix(q),
          w = list.map(([p, v]) => (p * v) / 100),
          ans = w.indexOf(Math.max(...w));
        return label({
          id: "g5-most", code: "N-5-10", ask: [`三瓶裡面都有${f[0]}汁，大小和原汁含有率不一樣。`, "哪一瓶裡面，真正的果汁最多？"], cart: list.map(([p, v]) => ({ form: "bottle", name: p === 100 ? `${f[0]}汁` : `${f[0]}汁飲料`, pic: f[1], tone: f[2], liquid: f[3], cap: "#fffaf0", front: `原汁含有率 ${p}%`, back: [["品名", p === 100 ? `${f[0]}汁` : `${f[0]}汁飲料`], ["原汁含有率", `${p}%`], ["容量", `${v} 毫升`]] })), input: { type: "pick" }, ans: [ans],
          hint: "每一瓶都算：容量 × 原汁含有率。", miss: (a) => `${LETTER[a[0]]} 有 ${w[a[0]]} 毫升果汁，還有更多的。`, why: `${list.map(([p, v], i) => `${LETTER[i]}：${v} × ${p / 100} ＝ ${w[i]}`).join("；")}。`, sum: `${LETTER[ans]}：${w[ans]} 毫升`,
        });
      },
      // 名字寫錯了
      (R) => {
        const fs = R.some(JUICE, 4),
          low = R.int(3, 9),
          wrong = R.pick([
            (f) => ({ name: `${f[0]}汁`, front: `原汁含有率 ${low}%`, back: [["品名", `${f[0]}汁`], ["原汁含有率", `${low}%`]], tell: `原汁含有率只有 ${low}%，不到 10%，不能叫「${f[0]}汁」` }),
            (f) => ({ name: `${f[0]}汽水`, front: "無果汁", back: [["品名", `${f[0]}汽水`], ["果汁", "無果汁"]], tell: `裡面沒有果汁，名字要寫「${f[0]}口味」或「${f[0]}風味」` }),
          ]),
          ok = [
            (f) => ({ name: `${f[0]}汁`, front: "原汁含有率 100%", back: [["品名", `${f[0]}汁`], ["原汁含有率", "100%"]], tell: "果汁 10% 以上，可以叫果汁" }),
            (f) => ({ name: `${f[0]}汁飲料`, front: "原汁含有率 20%", back: [["品名", `${f[0]}汁飲料`], ["原汁含有率", "20%"]], tell: "果汁 10% 以上，可以叫果汁" }),
            (f) => ({ name: `${f[0]}口味汽水`, front: "無果汁", back: [["品名", `${f[0]}口味汽水`], ["果汁", "無果汁"]], tell: "沒有果汁，名字也寫了「口味」" }),
            (f) => ({ name: `${f[0]}風味飲料`, front: "無果汁", back: [["品名", `${f[0]}風味飲料`], ["果汁", "無果汁"]], tell: "沒有果汁，名字也寫了「風味」" }),
          ],
          list = R.mix([[wrong, 1], ...R.some(ok, 3).map((x) => [x, 0])]).map(([m, bad], i) => ({ form: "bottle", pic: fs[i][1], tone: fs[i][2], liquid: fs[i][3], cap: "#fffaf0", bad, ...m(fs[i]) })),
          ans = list.findIndex((x) => x.bad);
        return label({
          id: "g5-name", code: "果汁標示規定", ask: ["規定：果汁 10% 以上，才能叫果汁。完全沒有果汁的，名字要寫「口味」或「風味」。", "哪一瓶的名字寫錯了？"], cart: list, input: { type: "pick" }, ans: [ans],
          hint: "每一瓶看兩個地方：品名、果汁有多少。", miss: (a) => `${LETTER[a[0]]} 沒有寫錯：${list[a[0]].tell}。`, why: `${LETTER[ans]}：${list[ans].tell}。`, sum: `${LETTER[ans]} 的名字寫錯`,
        });
      },
    ],
    price: [
      // 打幾折
      (R) => {
        const k = R.pick(["wash0", "wash1", "ball", "hat", "umbrella", "book0", "robot"]),
          z = R.pick([6, 7, 8, 9, 75, 85, 95]),
          f = z > 10 ? z / 100 : z / 10,
          a = R.until(() => R.int(N[k][2], N[k][3]), (x) => Number.isInteger(Number((x * f).toFixed(6))) && (z > 10 || x % 10 === 0) && x % 20 === 0),
          n = Math.round(a * f);
        return price({
          id: "g5-sale", code: "N-5-10", ask: [`${nm(k)}原價 ${a} 元，今天打 ${z} 折。`, "新的標價要寫幾元？"], shelf: [{ goods: [[k, 1]], name: nm(k), price: a, deal: `打 ${z} 折` }], rewrite: true, input: { type: "num", fields: [{ unit: "元" }] }, ans: [n],
          hint: `打 ${z} 折，就是原價的 ${fx(f * 100)}%。`, miss: (x) => (x[0] === a - n ? `${x[0]} 元是便宜了多少，標價要寫還要付多少。` : `寫 ${x[0]} 元，是原價的 ${fx((x[0] / a) * 100, 1)}%，不是 ${fx(f * 100)}%。`), why: `${a} 元的 ${fx(f * 100)}% 是 ${n} 元。`, sum: `${a} × ${f} ＝ ${n}`,
        });
      },
      // 三種優惠
      (R) => {
        const k = R.pick([...DRINK, "pud1", "chip0", "cup0"]),
          p = R.pick([20, 25, 30, 35, 40, 45]),
          D = [["買二送一", 6, (x) => x * 4, "6 #只付 4 #的錢"], ["買三送一", 8, (x) => x * 6, "8 #只付 6 #的錢"], ["第二件半價", 6, (x) => x * 4.5, "3 組，每組付 1.5 #的錢"], ["第二件半價", 8, (x) => x * 6, "4 組，每組付 1.5 #的錢"], ["第二件 6 折", 6, (x) => x * 4.8, "3 組，每組付 1.6 #的錢"], ["第二件 6 折", 8, (x) => x * 6.4, "4 組，每組付 1.6 #的錢"], ["打 7 折", 6, (x) => x * 4.2, "6 #的錢再 × 0.7"], ["打 7 折", 8, (x) => x * 5.6, "8 #的錢再 × 0.7"], ["打 8 折", 6, (x) => x * 4.8, "6 #的錢再 × 0.8"], ["打 8 折", 8, (x) => x * 6.4, "8 #的錢再 × 0.8"], ["打 75 折", 8, (x) => x * 6, "8 #的錢再 × 0.75"], ["打 65 折", 6, (x) => x * 3.9, "6 #的錢再 × 0.65"]],
          n = R.pick([6, 8]),
          list = R.until(() => R.some(D.filter((d) => d[1] === n), 3), (l) => uniq(l.map((d) => d[0])) && uniq(l.map((d) => d[2](p))) && l.every((d) => Number.isInteger(Number(d[2](p).toFixed(6)))) && l.some((d) => /送|第二/.test(d[0]))),
          t = list.map((d) => Number(d[2](p).toFixed(2))),
          ans = t.indexOf(Math.min(...t));
        return price({
          id: "g5-deal", code: "N-5-10", ask: [`${nm(k)}一${u(k)} ${p} 元，客人要買 ${n} ${u(k)}。有三種優惠，只能選一種。`, "選哪一種最便宜？"], shelf: list.map((d) => ({ goods: [[k, 2]], name: nm(k), price: p, sub: `一${u(k)}`, deal: d[0] })), input: { type: "pick" }, ans: [ans],
          hint: `每一種都算算看，${n} ${u(k)}要付幾元。`, miss: (a) => `「${list[a[0]][0]}」要付 ${t[a[0]]} 元，還有更便宜的。`, why: `${list.map((d, i) => `${d[0]} ${t[i]} 元（${d[3].replace(/#/g, u(k))}）`).join("；")}。`, sum: `${list[ans][0]}：${t[ans]} 元`,
        });
      },
    ],
    weigh: [
      // 每公斤多少元 × 小數公斤
      (R) => {
        const k = R.pick(["orange", "apple", "potato", "tomato", "onion", "banana"]),
          [p, w] = R.until(() => [R.int(Math.ceil(KG[k][0] / 10), Math.floor(KG[k][1] / 10)) * 10, R.int(62, 185) / 100], ([x, y]) => Math.round(y * 100) % 10 && Number.isInteger(Number((x * y).toFixed(6)))),
          n = Math.round(p * w);
        return weigh({
          id: "g5-cost", code: "N-5-8", ask: [`${nm(k)}每公斤 ${p} 元。看看秤上是幾公斤。`, "要收幾元？"], scale: { kind: "digital", left: [[k, howMany(k, w * 1000)]], value: w, digits: 2, per: p }, input: { type: "num", fields: [{ unit: "元" }] }, ans: [n],
          hint: `先估一估：${fx(w)} 公斤${w < 1 ? "不到" : "比"} 1 公斤${w < 1 ? "" : "多"}，要比 ${p} 元${w < 1 ? "少" : "多"}。`, miss: (a) => (a[0] * 10 === n || a[0] === n * 10 || a[0] === n * 100 ? "數字對了，小數點的位置再看一次。" : a[0] < n ? `${a[0]} 元太少，${fx(w)} 公斤不只這個錢。` : `${a[0]} 元太多了，再算一次。`), why: `1 公斤 ${p} 元，${fx(w)} 公斤就是 ${p} 元的 ${fx(w)} 倍。`, sum: `${p} × ${fx(w)} ＝ ${n}`,
        });
      },
      // 四捨五入到整數
      (R) => {
        const k = R.pick(["orange", "apple", "potato", "tomato", "onion", "banana"]),
          [p, w] = R.until(() => [R.int(...KG[k]), R.int(62, 185) / 100], ([x, y]) => {
            const f = Number((x * y).toFixed(4)) % 1;
            return x % 10 && Math.round(y * 100) % 10 && f > 0.12 && f < 0.9 && Math.abs(f - 0.5) > 0.06;
          }),
          e = Number((p * w).toFixed(4)),
          n = Math.round(e);
        return weigh({
          id: "g5-round", code: "N-5-11", ask: [`${nm(k)}每公斤 ${p} 元。看看秤上是幾公斤。`, "收銀機把錢四捨五入到整數，要收幾元？"], scale: { kind: "digital", left: [[k, howMany(k, w * 1000)]], value: w, digits: 2, per: p }, input: { type: "num", dec: 2, fields: [{ unit: "元" }] }, ans: [n],
          hint: "先算出準確的錢，再看小數點後第一位：5 以上進一，4 以下捨去。", miss: (a) => (Math.abs(a[0] - e) < 0.006 ? "這是準確的錢，還要四捨五入到整數。" : Math.abs(a[0] - e) < 1 ? `準確的錢是 ${fx(e)} 元，再看看是進一還是捨去。` : "再乘一次，小數點的位置也看一下。"), why: `準確的錢是 ${fx(e)} 元。小數點後第一位是 ${Math.floor((e * 10) % 10)}，要${n > e ? "進一" : "捨去"}。`, sum: `${p} × ${fx(w)} ＝ ${fx(e)} ≈ ${n}`,
        });
      },
    ],
    till: [
      // 三步驟
      (R) => {
        const a = R.pick(["bento0", "bento1", "sand0", "cake", "cup0"]),
          b = R.pick(["milk", "juice", "pud1", "icecream"]),
          [x, y, p, q] = R.until(() => [R.int(2, 4), R.int(2, 5), R.price(a), R.price(b)], ([m, n, e, f]) => m !== n && e * m + f * n < 480 && (e * m + f * n) % 10),
          t = p * x + q * y;
        return till({
          id: "g5-three", code: "N-5-2", ask: [`${x} ${u(a)}${nm(a)}，一${u(a)} ${p} 元；${y} ${u(b)}${nm(b)}，一${u(b)} ${q} 元。客人付了 500 元。`, "要找他幾元？從抽屜拿錢給他。"], goods: [[a, x], [b, y]], tags: [p, q], pay: [500], input: { type: "coins", have: [1, 5, 10, 50, 100], total: true }, ans: [500 - t], ...change(500 - t),
          hint: `先分開算：${nm(a)}一共幾元、${nm(b)}一共幾元。`, why: `${nm(a)} ${p * x} 元，${nm(b)} ${q * y} 元，一共 ${t} 元。`, sum: `500 −（${p} × ${x} ＋ ${q} × ${y}）＝ ${500 - t}`,
        });
      },
      // 會員折扣再找錢
      (R) => {
        const ks = R.some(["bento0", "bento1", "sand0", "cake", "cup0", "box1", "tin1"], 2),
          z = R.pick([8, 9]),
          v = R.until(() => ks.map((k) => R.price(k)), (l) => sum(l) % 10 === 0 && (sum(l) * z) / 10 < 196),
          t = (sum(v) * z) / 10,
          m = t < 98 ? 100 : 200;
        return till({
          id: "g5-member", code: "N-5-10", ask: [`${nm(ks[0])} ${v[0]} 元，${nm(ks[1])} ${v[1]} 元，會員全部打 ${z} 折。客人付了 ${m} 元。`, "要找他幾元？從抽屜拿錢給他。"], goods: ks.map((k) => [k, 1]), tags: v, pay: coins(m), input: { type: "coins", have: [1, 5, 10, 50, 100], total: true }, ans: [m - t], ...change(m - t),
          hint: `先加起來，再乘 0.${z}，最後算找錢。`, why: `一共 ${sum(v)} 元，打 ${z} 折是 ${t} 元，找 ${m - t} 元。`, sum: `${m} −（${v[0]} ＋ ${v[1]}）× 0.${z} ＝ ${m - t}`,
        });
      },
    ],
  };
  // ============================================================ 六年級 ============================================================
  // 有加糖的飲料：名字、圖、標籤的顏色、飲料的顏色
  const SWEET = [["奶茶", "teacup-without-handle", "#8a5a2b", "#c79a6c"], ["可樂", "cup-with-straw", "#b8232a", "#3a1a12"], ["蜂蜜綠茶", "leaf-fluttering-in-wind", "#2f7d43", "#a9b845"], ["運動飲料", "droplet", "#2f6fa5", "#bcd6e2"], ["檸檬紅茶", "lemon", "#a8741a", "#a85a22"]];
  G[6] = {
    stock: [
      // 照比放：知道一共幾瓶
      (R) => {
        const a = R.pick(TEA),
          [x, y] = R.pick([[3, 2], [2, 3], [3, 1], [1, 3], [4, 1], [5, 3], [3, 5], [1, 4], [7, 3]]),
          [r, c] = R.until(() => [R.int(3, 5), R.int(6, 12)], ([p, q]) => (p * q) % (x + y) === 0 && p * q >= 24),
          n = r * c,
          m = (n / (x + y)) * y;
        return stock({
          id: "g6-ratio", code: "N-6-6", ask: [`這扇門一共放 ${n} 瓶，${nm(a)}和山泉水的瓶數比是 ${x}：${y}。`, "山泉水要搬幾瓶？"], ans: m, rack: cells(r, c, [a, "pet0"], (_, __, i) => (i < n - m ? 0 : -1)), load: (v) => ({ list: n1(v[0], 1) }),
          hint: `${x} 份和 ${y} 份，一共是 ${x + y} 份。先算一份是幾瓶。`, miss: (v, q) => (v[0] === n - m ? `${v[0]} 瓶是${nm(a)}的，山泉水是 ${y} 份。` : q.left ? `放不下，多了 ${q.left} 瓶。` : `還空 ${q.empty} 格。`), why: `一份是 ${n} ÷ ${x + y} ＝ ${n / (x + y)} 瓶，山泉水${y === 1 ? "剛好是 1 份" : `是 ${y} 份`}。`, sum: `${n} × {${y}/${x + y}} ＝ ${m}`,
        });
      },
      // 照比放：知道其中一種
      (R) => {
        const a = R.pick(TEA),
          q = R.until(() => ({ x: R.int(2, 7), y: R.int(1, 7), r: R.int(3, 5), c: R.int(6, 12) }), (o) => o.x !== o.y && gcd(o.x, o.y) === 1 && (o.r * o.c) % (o.x + o.y) === 0 && o.r * o.c >= 24),
          n = q.r * q.c,
          m = (n / (q.x + q.y)) * q.y,
          h = n - m;
        return stock({
          id: "g6-part", code: "N-6-6", ask: [`${nm(a)}已經放了 ${h} 瓶。${nm(a)}和山泉水的瓶數比要是 ${q.x}：${q.y}。`, "山泉水要搬幾瓶？"], ans: m, rack: cells(q.r, q.c, [a, "pet0"], (_, __, i) => (i < h ? 0 : -1)), load: (v) => ({ list: n1(v[0], 1) }),
          hint: `${h} 瓶是 ${q.x} 份，先算一份是幾瓶。`, miss: (v, o) => (o.left ? `放不下，多了 ${o.left} 瓶。` : `還空 ${o.empty} 格，比不是 ${q.x}：${q.y}。`), why: `一份是 ${h} ÷ ${q.x} ＝ ${h / q.x} 瓶，山泉水${q.y === 1 ? "剛好是 1 份" : `是 ${q.y} 份`}。`, sum: `${h} ÷ ${q.x} × ${q.y} ＝ ${m}`,
        });
      },
      // 比昨天多幾分之幾
      (R) => {
        const k = R.pick(DRINK),
          q = R.until(() => ({ d: R.pick([3, 4, 5]), u: R.int(1, 2), r: R.int(3, 5), c: R.int(6, 12) }), (o) => {
            const n = o.r * o.c;
            return gcd(o.u, o.d) === 1 && (n * o.d) % (o.d + o.u) === 0 && ((n * o.d) / (o.d + o.u)) % o.d === 0 && n >= 24;
          }),
          n = q.r * q.c,
          b = (n * q.d) / (q.d + q.u);
        return stock({
          id: "g6-more", code: "N-6-8", ask: [`昨天賣了 ${b} 瓶。明天放假，要比昨天多準備 {${q.u}/${q.d}}。`, "一共要搬幾瓶？"], ans: n, rack: cells(q.r, q.c, [k], () => -1),
          hint: `昨天是 1，多 {${q.u}/${q.d}}，一共是 1 ＋ {${q.u}/${q.d}}。`, miss: (v, o) => (v[0] === n - b ? `${v[0]} 瓶只是多出來的，還要加上昨天的 ${b} 瓶。` : o.left ? `放滿了，多了 ${o.left} 瓶。` : `還空 ${o.empty} 格。`), why: `${b} 的 {${q.u}/${q.d}} 是 ${n - b}，合起來是 ${n}。`, sum: `${b} ×（1 ＋ {${q.u}/${q.d}}）＝ ${n}`,
        });
      },
    ],
    label: [
      // 喝完一瓶，喝下幾公克的糖
      (R) => {
        const f = R.pick(SWEET.slice(0, 4)),
          a = R.until(() => R.int(42, 108) / 10, (x) => (x * 10) % 10),
          v = R.pick([300, 400, 500, 600]),
          n = Number(((a * v) / 100).toFixed(2)),
          c = Math.round(n / 5);
        return label({
          id: "g6-sugar", code: "N-5-8", ask: [`看看這瓶${f[0]}背面的營養標示。`, "整瓶喝完，會喝下幾公克的糖？"], cart: [{ form: "bottle", name: f[0], pic: f[1], tone: f[2], liquid: f[3], cap: "#26282c", back: [["內容量", `${v} 毫升`], ["每 100 毫升", ""], ["糖", `${a} 公克`]] }], input: { type: "num", dec: 1, fields: [{ unit: "公克" }] }, ans: [n],
          hint: `${v} 毫升是 ${v / 100} 個 100 毫升。`, miss: (x) => (x[0] === a ? `${a} 公克是 100 毫升裡的糖，整瓶有 ${v} 毫升。` : Math.abs(x[0] * 10 - n) < 1e-6 || Math.abs(x[0] / 10 - n) < 1e-6 ? "數字對了，小數點的位置再看一次。" : "看清楚：標示寫的是每 100 毫升有多少。"), why: `整瓶有 ${v / 100} 個 100 毫升。${fx(n)} 公克的糖，${n % 5 ? "大約" : "剛好"}是 ${c} 顆方糖（一顆 5 公克）。`, sum: `${a} × ${v / 100} ＝ ${fx(n)}`, cubes: c,
          more: "國民健康署的建議：一天吃 2000 大卡的人，加進食物裡的糖最好不要超過 50 公克。",
        });
      },
      // 三瓶比一比
      (R) => {
        const fs = R.some(SWEET, 3),
          q = R.until(() => fs.map(() => [R.int(42, 110) / 10, R.int(2, 6) * 100]), (l) => {
            const w = l.map(([a, v]) => (a * v) / 100),
              m = w.indexOf(Math.max(...w)),
              s = w.slice().sort((a, b) => b - a);
            return uniq(l.map((x) => x[1])) && l[m][0] !== Math.max(...l.map((x) => x[0])) && s[0] - s[1] >= 2; // 每 100 毫升最甜的，不是整瓶最多的
          }),
          w = q.map(([a, v]) => Number(((a * v) / 100).toFixed(2))),
          ans = w.indexOf(Math.max(...w));
        return label({
          id: "g6-sweet", code: "N-5-8", ask: ["三瓶飲料的大小不一樣。", "哪一瓶整瓶喝完，喝下的糖最多？"], cart: q.map(([a, v], i) => ({ form: "bottle", name: fs[i][0], pic: fs[i][1], tone: fs[i][2], liquid: fs[i][3], cap: "#26282c", back: [["內容量", `${v} 毫升`], ["每 100 毫升", ""], ["糖", `${fx(a)} 公克`]] })), input: { type: "pick" }, ans: [ans],
          hint: "每 100 毫升最甜的，不一定整瓶最多。每一瓶都要算整瓶的。", miss: (x) => `${fs[x[0]][0]}整瓶是 ${fx(w[x[0]])} 公克，還有更多的。`, why: `${q.map(([a, v], i) => `${fs[i][0]} ${fx(a)} × ${v / 100} ＝ ${fx(w[i])}`).join("；")}。`, sum: `${fs[ans][0]}：${fx(w[ans])} 公克`,
          more: "國民健康署的建議：一天吃 2000 大卡的人，加進食物裡的糖最好不要超過 50 公克。",
        });
      },
      // 本包裝含幾份
      (R) => {
        const f = R.pick([{ form: "bag", name: "洋芋片", pic: "potato", tone: "#d98d2b" }, { form: "box", name: "夾心餅乾", pic: "cookie", tone: "#3a5a8f" }, { form: "bag", name: "水果軟糖", pic: "candy", tone: "#d85c7a" }]),
          s = R.pick([2.5, 3.5, 4.5, 1.5, 5.5]),
          a = R.until(() => R.int(24, 168) / 10, (x) => (x * 10) % 10 && Number.isInteger(Number((x * s * 10).toFixed(4)))),
          n = Number((a * s).toFixed(2));
        return label({
          id: "g6-serve", code: "N-6-4", ask: [`看看這包${f.name}背面的營養標示。`, "一個人把整包吃完，會吃下幾公克的糖？"], cart: [{ ...f, back: [["本包裝含", `${s} 份`], ["每一份", ""], ["糖", `${fx(a)} 公克`]] }], input: { type: "num", dec: 2, fields: [{ unit: "公克" }] }, ans: [n],
          hint: `標示寫的是「每一份」，整包有 ${s} 份。`, miss: (x) => (x[0] === a ? `${fx(a)} 公克只是一份，整包有 ${s} 份。` : Math.abs(x[0] * 10 - n) < 1e-6 || Math.abs(x[0] / 10 - n) < 1e-6 ? "數字對了，小數點的位置再看一次。" : "再乘一次，小數點的位置也看一下。"), why: `一份 ${fx(a)} 公克，${s} 份是 ${fx(n)} 公克。`, sum: `${fx(a)} × ${s} ＝ ${fx(n)}`,
        });
      },
    ],
    price: [
      // 打折以後是多少，原價呢
      (R) => {
        const k = R.pick(["wash0", "wash1", "ball", "hat", "umbrella", "book0", "robot"]),
          z = R.pick([6, 7, 8, 9, 75]),
          f = z > 10 ? z / 100 : z / 10,
          a = R.until(() => R.int(N[k][2], N[k][3]), (x) => x % 20 === 0 && Number.isInteger(Number((x * f).toFixed(6)))),
          n = Math.round(a * f);
        return price({
          id: "g6-base", code: "N-6-8", ask: [`${nm(k)}打 ${z} 折以後是 ${n} 元。特價今天結束，要換回原來的標價。`, "原價要寫幾元？"], shelf: [{ goods: [[k, 1]], name: nm(k), price: n, deal: `打 ${z} 折` }], rewrite: true, input: { type: "num", fields: [{ unit: "元" }] }, ans: [a],
          hint: `原價的 ${fx(f)} 倍是 ${n} 元。`, miss: (x) => (x[0] <= n ? `${x[0]} 元沒有比特價貴，不會是原價。` : `${x[0]} 元打 ${z} 折是 ${fx(x[0] * f, 1)} 元，不是 ${n} 元。`), why: `原價 × ${fx(f)} ＝ ${n}，反過來用除的，就找回原價。`, sum: `${n} ÷ ${fx(f)} ＝ ${a}`,
        });
      },
      // 小數公斤比單價
      (R) => {
        const k = R.pick(["potato", "onion", "orange", "apple"]),
          q = R.until(() => R.mix([[0.5, 0.6, 0.8][R.int(0, 2)], [1.2, 1.5, 1.6][R.int(0, 2)], [2.4, 2.5, 3.2][R.int(0, 2)]]).map((w) => [w, R.int(...(k === "potato" || k === "onion" ? [44, 66] : k === "orange" ? [66, 92] : [118, 142]))]), (l) => uniq(l.map((x) => x[1])) && l.every(([w, p]) => Number.isInteger(Number((w * p).toFixed(6)))) && Math.max(...l.map((x) => x[1])) - Math.min(...l.map((x) => x[1])) <= (k === "apple" ? 20 : 14)),
          list = q.slice().sort((a, b) => a[0] - b[0]),
          v = list.map(([w, p]) => Math.round(w * p)),
          ans = list.reduce((b, x, i) => (x[1] < list[b][1] ? i : b), 0);
        return price({
          id: "g6-unit", code: "N-6-4", ask: [`${nm(k)}有小份、中份、大份。`, "哪一種，每公斤比較便宜？"], shelf: list.map(([w], i) => ({ goods: [[k, [2, 4, 6][i]]], name: nm(k), price: v[i], sub: `一份 ${w} 公斤`, key: `${w} 公斤` })), input: { type: "pick" }, ans: [ans],
          hint: "用價錢除以公斤數，就是每公斤多少元。", miss: (a) => `這一種每公斤 ${list[a[0]][1]} 元，還有更便宜的。`, why: `每公斤：${list.map(([w, p], i) => `${v[i]} ÷ ${w} ＝ ${p}`).join("；")}。`, sum: `${v[ans]} ÷ ${list[ans][0]} ＝ ${list[ans][1]}`,
        });
      },
      // 加兩成當售價
      (R) => {
        const k = R.pick(["wash0", "ball", "cup", "umbrella", "hat", "book0"]),
          c = R.pick([2, 3, 4, 15, 25]),
          f = c > 10 ? c / 100 : c / 10,
          a = R.until(() => R.int(80, 320), (x) => x % 20 === 0 && Number.isInteger(Number((x * f).toFixed(6)))),
          n = Math.round(a * (1 + f)),
          w = c > 10 ? `${c}%` : `${c} 成`;
        return price({
          id: "g6-markup", code: "N-6-8", ask: [`${nm(k)}的進貨價是一${u(k)} ${a} 元。店裡要加 ${w}當售價。`, "標價要寫幾元？"], shelf: [{ goods: [[k, 1]], name: nm(k), price: "", sub: `進貨 ${a} 元` }], rewrite: true, input: { type: "num", fields: [{ unit: "元" }] }, ans: [n],
          hint: `加 ${w}，就是進貨價的 ${fx(1 + f)} 倍。`, miss: (x) => (x[0] === n - a ? `${x[0]} 元只是加上去的部分，還要加進貨價。` : x[0] <= a ? `寫 ${x[0]} 元，賣一${u(k)}就賠錢了。` : `寫 ${x[0]} 元，是加了 ${fx(((x[0] - a) / a) * 100, 1)}%。`), why: `${a} 元的 ${w}是 ${n - a} 元，合起來 ${n} 元。`, sum: `${a} ×（1 ＋ ${fx(f)}）＝ ${n}`,
        });
      },
    ],
    weigh: [
      // 每公斤幾元
      (R) => {
        const k = R.pick(["orange", "apple", "potato", "tomato", "onion", "banana"]),
          [w, p] = R.until(() => [R.int(4, 19) / 10, R.int(...KG[k])], ([x, y]) => (x * 10) % 10 && Number.isInteger(Number((x * y).toFixed(6)))),
          v = Math.round(w * p);
        return weigh({
          id: "g6-per", code: "N-6-4", ask: [`秤上的${nm(k)}賣 ${v} 元。看看是幾公斤。`, "每公斤是幾元？"], scale: { kind: "digital", left: [[k, howMany(k, w * 1000)]], value: w, digits: 1, sum: v }, input: { type: "num", fields: [{ unit: "元" }] }, ans: [p],
          hint: w < 1 ? "不到 1 公斤就要這個錢，1 公斤會比較貴。" : "用價錢除以公斤數。除數是小數，先把小數點一起移一位。", miss: (a) => `每公斤 ${a[0]} 元的話，${fx(w)} 公斤是 ${fx(a[0] * w, 1)} 元，不是 ${v} 元。`, why: `${fx(w)} 公斤賣 ${v} 元，除以 ${fx(w)}，就是 1 公斤的錢。`, sum: `${v} ÷ ${fx(w)} ＝ ${p}`,
        });
      },
      // 只要買一部分
      (R) => {
        const k = R.pick(["orange", "apple", "potato", "tomato", "onion"]),
          [a, p, w] = R.until(() => [R.int(2, 5), R.int(...KG[k]), R.int(6, 19) / 10], ([x, y, z]) => (z * 10) % 10 && Math.abs(z - x) > 0.5 && Number.isInteger(Number((y * z).toFixed(6)))),
          n = Math.round(p * w);
        return weigh({
          id: "g6-prop", code: "N-6-7", ask: [`${nm(k)} ${a} 公斤賣 ${a * p} 元，照這樣算。`, "秤上這些要收幾元？"], scale: { kind: "digital", left: [[k, howMany(k, w * 1000)]], value: w, digits: 1 }, input: { type: "num", fields: [{ unit: "元" }] }, ans: [n],
          hint: "先算 1 公斤多少元。", miss: (x) => (x[0] === p ? `${p} 元是 1 公斤的錢。` : `1 公斤是 ${a * p} ÷ ${a} 元，再乘秤上的 ${fx(w)} 公斤。`), why: `1 公斤 ${p} 元，${fx(w)} 公斤是 ${n} 元。`, sum: `${a * p} ÷ ${a} × ${fx(w)} ＝ ${n}`,
        });
      },
    ],
    till: [
      // 圓形圖
      (R) => {
        const name = ["飲料", "便當和飯糰", "點心", "用品"],
          p = R.until(() => {
            const a = R.int(5, 8) * 5,
              b = R.int(4, 7) * 5,
              c = R.int(2, 5) * 5;
            return [a, b, c, 100 - a - b - c];
          }, (l) => l[3] >= 10 && uniq(l)),
          t = R.int(12, 48) * 100,
          i = R.int(0, 3),
          n = (t * p[i]) / 100;
        return till({
          id: "g6-pie", title: "結帳", code: "D-6-1", ask: [`今天一共賣了 ${t} 元，圓形圖是每一類占的百分率。`, `${name[i]}賣了幾元？`], goods: [], alt: `圓形圖：${name.map((x, j) => `${x} ${p[j]}%`).join("，")}。`, chart: { kind: "pie", title: "今天的營業報表", rows: name.map((x, j) => [x, p[j]]), unit: "%", total: t, at: [i] }, input: { type: "num", fields: [{ unit: "元" }] }, ans: [n],
          hint: `先找到${name[i]}占百分之幾，再乘 ${t} 元。`, miss: (a) => (a[0] * 10 === n || a[0] === n * 10 ? "數字對了，位數再看一次。" : a[0] >= t ? "比全部還多，不可能。" : `${t} 元的 10% 是 ${t / 10} 元，用這個再想想看。`), why: `${name[i]}占 ${p[i]}%，就是 ${t} 元的 ${p[i] / 100} 倍。`, sum: `${t} × ${p[i] / 100} ＝ ${n}`,
        });
      },
      // 照比分攤
      (R) => {
        const ks = R.some(["bento0", "bento1", "cake", "grapes", "pineapple", "cheese"], 2),
          [x, y] = R.pick([[3, 2], [2, 1], [3, 1], [5, 3], [4, 3], [5, 2]]),
          v = R.until(() => ks.map((k) => R.price(k)), (l) => sum(l) % (x + y) === 0 && sum(l) > 100),
          t = sum(v),
          n = (t / (x + y)) * y;
        return till({
          id: "g6-share", code: "N-6-6", ask: [`姊姊和弟弟一起買${and(ks.map((k, i) => `${nm(k)} ${v[i]} 元`))}，照 ${x}：${y} 出錢。`, "弟弟要付幾元？"], goods: ks.map((k) => [k, 1]), tags: v, input: { type: "num", fields: [{ unit: "元" }] }, ans: [n],
          hint: `一共分成 ${x + y} 份，弟弟是 ${y} 份。`, miss: (a) => (a[0] === t - n ? `${a[0]} 元是姊姊付的。` : a[0] === t / (x + y) ? `${a[0]} 元是一份，弟弟要付 ${y} 份。` : `一共 ${t} 元，先算一份是幾元。`), why: `一共 ${t} 元，一份 ${t / (x + y)} 元，弟弟 ${y} 份是 ${n} 元。`, sum: `${t} × {${y}/${x + y}} ＝ ${n}`,
        });
      },
    ],
  };

  // ==================== 值一次班 ====================
  const ORDER = { 1: ["stock", "label", "tidy", "price", "till"], other: ["stock", "label", "price", "weigh", "till"] };
  const GUEST = ["rabbit", "bear", "cat", "frog", "dog", "panda"];
  // 這個年級的五件事：[名字, 圖]（入口的卡片用，不用出題）
  const kinds = (grade) => (ORDER[grade] || ORDER.other).map((k) => JOBS[k]);
  // turn：這是第幾次值班（從 0 開始），用來輪流換做法
  function shift(grade, o = {}) {
    const lv = Math.min(6, Math.max(1, grade || 1)),
      rnd = o.rnd || Math.random,
      R = rand(rnd),
      now = o.now || new Date(),
      turn = o.turn || 0,
      list = ORDER[lv] || ORDER.other,
      jobs = list.map((k, i) => {
        const T = G[lv][k],
          j = T[(turn + i * (lv + 1)) % T.length](R, now);
        return { ...j, grade: lv, n: i, title: j.title || JOBS[k][0], pic: JOBS[k][1], who: GUEST[(turn * 2 + i + lv) % GUEST.length] };
      });
    return { grade: lv, jobs, turn };
  }
  // 對答案：{ ok, note 店裡會怎樣（答錯的時候）, r 補貨的結果 }
  function judge(j, a) {
    const v = j.input.type === "many" ? a.slice().sort((x, y) => x - y) : a;
    const ok = j.input.type === "num" ? v.length === j.ans.length && v.every((x, i) => Math.abs(x - j.ans[i]) < 1e-9) : same(v, j.ans);
    const r = j.job === "stock" && j.rack ? put(j, v) : null;
    return { ok, r, note: ok ? "" : (j.miss && j.miss(v, r || {})) || "還不對，再想一次。" };
  }
  // 照年級找每一種做法（測試、文件用）
  const all = () => Object.entries(G).flatMap(([lv, t]) => Object.entries(t).flatMap(([k, l]) => l.map((make, i) => ({ grade: Number(lv), job: k, i, make }))));
  const unit = (grade) => `shop-g${grade}`;
  const isUnit = (id) => /^shop-g[1-6]$/.test(id);
  // 念出來的時候：分數、比、符號
  const speak = (t) => t.replace(/\{(\d+)\/(\d+)\}/g, (_, a, b) => `${b}分之${a}`).replace(/(\d+)：(\d+)/g, "$1比$2").replace(/(\d{1,2}):(\d{2})/g, (_, h, m) => `${Number(h)}點${Number(m) ? `${Number(m)}分` : ""}`).replace(/(\d+(?:\.\d+)?)%/g, "百分之$1");
  L.ShopWork = { N, AREAS, JOBS, LETTER, GUEST, G, kinds, shift, judge, put, all, unit, isUnit, coins, speak, rand, dayAt, fx, title: "今天你當店長" };
})(typeof window !== "undefined" ? window : globalThis);
