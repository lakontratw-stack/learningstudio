(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 大圖版的英文路（2026-12-24）：26 個星期，一個星期一個主題，五站：認識新朋友、再認識幾個、聽句子、英文小書、動手做。
  // 走到第幾個星期，是從做過的事算出來的，不看日曆：沒玩的日子不會變成「落後」。
  // 紀錄都放在原本的地方（state.tots[孩子].w 和 t），代號是 hear/w01-say、hear/w01-book、hear/w01-do。
  const T = L.Tots,
    D = L.TotsData;

  // ---------- 英文的小零件 ----------
  const ODD = { fish: "fish", sheep: "sheep", mouse: "mice", foot: "feet", tooth: "teeth", jellyfish: "jellyfish", strawberry: "strawberries", butterfly: "butterflies", candy: "candies", policeofficer: "police officers", peach: "peaches", mango: "mangoes", potato: "potatoes", tomato: "tomatoes", box: "boxes", bus: "buses", octopus: "octopuses", scissors: "scissors", glasses: "glasses" };
  const MASS = new Set(["bread", "milk", "rice", "juice", "cheese", "candy", "corn", "broccoli", "water"]); // 不能數的
  const PAIR = new Set(["socks", "pants", "gloves", "glasses", "grapes", "scissors"]); // 本來就是兩個、一串
  const NAME = new Set(["grandpa", "grandma"]); // 稱呼：前面不加 the
  const pl = (w) => (PAIR.has(w) || MASS.has(w) ? w : ODD[w] || w + "s");
  const a = (w) => (PAIR.has(w) || MASS.has(w) ? w : (/^[aeiou]/i.test(w) ? "an " : "a ") + w);
  const the = (w) => (NAME.has(w) ? w : "the " + w);
  const Cap = (s) => s[0].toUpperCase() + s.slice(1);
  const NUM = ["zero", "one", "two", "three", "four", "five", "six"];
  const some = (n, w) => `${NUM[n]} ${n === 1 ? w : pl(w)}`;

  // ---------- 用到的字（都是大圖版的單字，加上幾個圖一看就懂的） ----------
  const FARM = ["cat", "dog", "cow", "pig", "rabbit", "horse", "duck", "sheep"],
    FACES = ["cat", "dog", "cow", "pig", "rabbit", "horse"], // 正面的臉，戴得了帽子
    ZOO = ["lion", "tiger", "elephant", "monkey", "bear", "panda", "giraffe", "zebra", "penguin"],
    ZFACE = ["tiger", "monkey", "bear", "panda"],
    HUE = ["red", "blue", "yellow", "green", "orange", "purple", "pink"],
    FRUIT = ["apple", "banana", "orange", "strawberry", "watermelon", "lemon", "pineapple", "mango", "peach"],
    FOOD = ["bread", "egg", "milk", "rice", "cake", "cookie", "ice cream", "juice", "cheese"],
    EAT = ["bread", "egg", "rice", "cake", "cookie", "ice cream", "cheese"],
    WEAR = ["hat", "T-shirt", "dress", "socks", "pants", "coat", "gloves", "scarf"],
    FOLK = ["boy", "girl", "man", "woman", "baby", "grandpa", "grandma"],
    LIKER = ["boy", "girl", "man", "woman", "grandpa", "grandma"],
    TOY = ["ball", "kite", "robot", "teddy bear", "balloon", "drum", "yo-yo", "guitar"],
    BUG = ["butterfly", "bee", "ant", "spider", "ladybug", "snail", "frog", "turtle"],
    SEA = ["whale", "dolphin", "shark", "crab", "octopus", "seal"],
    VEG = ["carrot", "corn", "tomato", "potato", "broccoli", "mushroom", "onion", "cucumber"],
    SCHOOL = ["book", "pencil", "crayon", "scissors", "ruler"],
    JOB = ["doctor", "teacher", "police officer", "firefighter", "farmer", "pilot", "astronaut"],
    HEAD = ["bear", "rabbit", "cat", "dog", "pig", "panda", "monkey", "frog"],
    MOOD = ["happy", "sad", "angry", "sleepy", "scared", "sick", "hot", "cold"],
    DOING = ["sleeping", "swimming", "running", "singing", "eating", "painting", "reading", "dancing", "cooking", "riding a bike"],
    INDOOR = ["on the bed", "under the bed", "on the chair", "under the chair", "on the table", "under the table", "in the box", "on the box", "behind the box"],
    OUTDOOR = ["in the tree", "under the tree", "behind the tree", "on the rock", "in the water", "on the boat"];
  const RIDE = { car: "in the car", bus: "on the bus", train: "on the train", truck: "in the truck", "fire truck": "in the fire truck", boat: "on the boat", plane: "on the plane", helicopter: "in the helicopter", rocket: "in the rocket", bike: "on the bike" };
  const SOUND = { cow: "moo", cat: "meow", dog: "woof, woof", duck: "quack, quack", pig: "oink, oink", sheep: "baa", bird: "tweet, tweet", horse: "neigh" };
  const PARTS = { eyes: "eye", ears: "ear", hands: "hand", legs: "leg", teeth: "tooth" };

  // ---------- 句型 ----------
  // say：一張圖說一句話；ask（可以沒有）：問的時候換一種說法；slot：每一個會變的地方；draw：畫哪一種圖卡
  const P = {
    size: { slot: { w: FARM, big: [1, 0] }, say: (x) => `It's a ${x.big ? "big" : "small"} ${x.w}.`, ask: (x) => `Where is the ${x.big ? "big" : "small"} ${x.w}?`, draw: (x) => ["size", x] },
    sound: { slot: { w: Object.keys(SOUND) }, say: (x) => `The ${x.w} says: ${SOUND[x.w]}!`, ask: (x) => `Who says ${SOUND[x.w]}?`, draw: (x) => ["one", x] },
    tint: { slot: { hue: HUE, w: ["ball", "hat", "car", "fish"] }, say: (x) => `It's ${a(x.hue)} ${x.w}.`, ask: (x) => `Where is the ${x.hue} ${x.w}?`, draw: (x) => ["tint", x] },
    hasHue: { slot: { who: FACES, hue: HUE }, say: (x) => `The ${x.who} has ${a(x.hue)} ball.`, draw: (x) => ["has", { ...x, w: "ball" }] },
    likes: { slot: { w: FRUIT, yes: [1, 0] }, keep: { who: ["boy", "girl"] }, say: (x) => (x.yes ? `I like ${pl(x.w)}.` : `I don't like ${pl(x.w)}.`), draw: (x) => ["like", x] },
    eatFruit: { slot: { who: FARM, w: FRUIT }, say: (x) => `The ${x.who} is eating ${a(x.w)}.`, draw: (x) => ["eat", x] },
    count: { slot: { n: [1, 2, 3, 4, 5, 6], w: ["cat", "dog", "duck", "bird", "rabbit", "pig"] }, say: (x) => `I see ${some(x.n, x.w)}.`, draw: (x) => ["many", x] },
    hasMany: { slot: { who: FACES, n: [1, 2, 3, 4, 5] }, keep: { w: ["apple", "banana", "orange", "lemon"] }, say: (x) => `The ${x.who} has ${some(x.n, x.w)}.`, draw: (x) => ["has", x] },
    hasThree: { slot: { who: FACES, n: [1, 2, 3, 4], w: ["apple", "banana", "orange", "peach", "strawberry"] }, say: (x) => `The ${x.who} has ${some(x.n, x.w)}.`, draw: (x) => ["has", x] },
    tintSize: { slot: { big: [1, 0], hue: HUE, w: ["ball", "hat", "car", "fish"] }, say: (x) => `It's a ${x.big ? "big" : "small"} ${x.hue} ${x.w}.`, ask: (x) => `Where is the ${x.big ? "big" : "small"} ${x.hue} ${x.w}?`, draw: (x) => ["tint", x] },
    touch: { slot: { w: ["eye", "ear", "nose", "mouth", "hand", "foot", "leg", "tooth"] }, say: (x) => `This is ${a(x.w)}.`, ask: (x) => `Touch your ${x.w}. Now touch the ${x.w} here.`, draw: (x) => ["one", x] },
    monster: { slot: { part: Object.keys(PARTS), n: [1, 3, 4, 5] }, keep: { hue: HUE }, say: (x) => `The monster has ${NUM[x.n]} ${x.n === 1 ? PARTS[x.part] : x.part}.`, draw: (x) => ["monster", x] },
    monsterHue: { slot: { hue: HUE, part: Object.keys(PARTS), n: [1, 3, 4, 5] }, say: (x) => `The ${x.hue} monster has ${NUM[x.n]} ${x.n === 1 ? PARTS[x.part] : x.part}.`, draw: (x) => ["monster", x] },
    want: { slot: { a: FOOD, b: FOOD }, bad: (x) => x.a === x.b, say: (x) => `${Cap(a(x.a))} and ${a(x.b)}, please.`, ask: (x) => `I want ${a(x.a)} and ${a(x.b)}, please.`, draw: (x) => ["tray", x] },
    eatFood: { slot: { who: FARM, w: EAT }, say: (x) => `The ${x.who} is eating ${a(x.w)}.`, draw: (x) => ["eat", x] },
    hatHue: { slot: { who: FACES, hue: HUE }, say: (x) => `The ${x.who} has ${a(x.hue)} hat.`, draw: (x) => ["wear", { ...x, item: "hat" }] },
    hang: { slot: { a: WEAR, b: WEAR }, bad: (x) => x.a === x.b, say: (x) => `I have ${a(x.a)} and ${a(x.b)}.`, draw: (x) => ["hang", x] },
    folkEat: { slot: { who: FOLK, w: ["apple", "banana", "bread", "egg", "cake", "cookie", "ice cream", "cheese"] }, say: (x) => `${Cap(the(x.who))} is eating ${a(x.w)}.`, draw: (x) => ["eat", x] },
    folkLike: { slot: { who: LIKER, w: ["cake", "milk", "apple", "banana", "egg", "cookie", "cheese"] }, say: (x) => `${Cap(the(x.who))} likes ${pl(x.w)}.`, draw: (x) => ["like", { ...x, yes: 1 }] },
    folkMany: { slot: { who: FOLK, n: [1, 2, 3, 4], w: ["cookie", "egg", "apple", "banana"] }, say: (x) => `${Cap(the(x.who))} has ${some(x.n, x.w)}.`, draw: (x) => ["has", x] },
    wearHue: { slot: { who: FACES, item: ["hat", "scarf"], hue: HUE }, say: (x) => `The ${x.who} has ${a(x.hue)} ${x.item}.`, draw: (x) => ["wear", x] },
    hasToy: { slot: { who: FOLK, w: TOY }, say: (x) => `${Cap(the(x.who))} has ${a(x.w)}.`, draw: (x) => ["has", x] },
    toyHue: { slot: { who: FOLK, hue: HUE }, keep: { w: ["balloon", "ball", "car"] }, say: (x) => `${Cap(the(x.who))} has ${a(x.hue)} ${x.w}.`, draw: (x) => ["has", x] },
    where: { slot: { w: ["cat", "dog", "ball", "robot", "teddy bear", "duck"], at: INDOOR }, near: "at", say: (x) => `The ${x.w} is ${x.at}.`, draw: (x) => ["place", x] },
    open: { slot: { w: ["door", "window", "box", "book"], on: [1, 0] }, say: (x) => `The ${x.w} is ${x.on ? "open" : "closed"}.`, draw: (x) => ["open", x] },
    ride: { slot: { who: [...FACES, "mouse"], w: Object.keys(RIDE) }, say: (x) => `The ${x.who} is ${RIDE[x.w]}.`, draw: (x) => ["ride", x] },
    carBoat: { slot: { big: [1, 0], hue: HUE, w: ["car", "boat"] }, say: (x) => `Here comes a ${x.big ? "big" : "small"} ${x.hue} ${x.w}.`, draw: (x) => ["tint", x] },
    zooAt: { slot: { w: ["monkey", "tiger", "panda", "bear", "penguin", "snake"], at: OUTDOOR }, near: "at", say: (x) => `The ${x.w} is ${x.at}.`, draw: (x) => ["place", x] },
    zooMany: { slot: { who: ZOO, n: [1, 2, 3, 4, 5] }, keep: { w: ["banana", "apple", "fish"] }, say: (x) => `The ${x.who} has ${some(x.n, x.w)}.`, draw: (x) => ["has", x] },
    zooWear: { slot: { who: ZFACE, item: ["hat", "scarf"], hue: HUE }, say: (x) => `The ${x.who} has ${a(x.hue)} ${x.item}.`, draw: (x) => ["wear", x] },
    toyAt: { slot: { w: ["robot", "teddy bear", "ball", "drum", "yo-yo", "balloon"], at: [...INDOOR, "in the bag"] }, near: "at", say: (x) => `The ${x.w} is ${x.at}.`, draw: (x) => ["place", x] },
    act: { slot: { who: [...FACES, ...ZFACE, "frog"], doing: DOING }, say: (x) => `The ${x.who} is ${x.doing}.`, draw: (x) => ["act", x] },
    whoAct: { slot: { doing: DOING }, free: { who: [...FACES, ...ZFACE, "frog"] }, say: (x) => `The ${x.who} is ${x.doing}.`, ask: (x) => `Who is ${x.doing}?`, draw: (x) => ["act", x] },
    feel: { slot: { who: HEAD, mood: MOOD }, say: (x) => `The ${x.who} is ${x.mood}.`, draw: (x) => ["feel", x] },
    whoFeel: { slot: { mood: MOOD }, free: { who: HEAD }, say: (x) => `The ${x.who} is ${x.mood}.`, ask: (x) => `Who is ${x.mood}?`, draw: (x) => ["feel", x] },
    seeMood: { slot: { who: HEAD, mood: MOOD }, say: (x) => `I see ${a(x.mood)} ${x.who}.`, ask: (x) => `Can you find the ${x.mood} ${x.who}?`, draw: (x) => ["feel", x] },
    weather: { slot: { who: [...FACES, "duck"], at: ["in the sun", "in the rain", "in the snow", "in the wind"] }, say: (x) => `The ${x.who} is ${x.at}.`, draw: (x) => ["weather", x] },
    sky: { slot: { n: [1, 2, 3, 4, 5], w: ["star", "cloud", "kite", "balloon", "plane", "bird"] }, say: (x) => `I see ${some(x.n, x.w)} in the sky.`, draw: (x) => ["sky", x] },
    bugAt: { slot: { w: BUG, at: ["on the flower", "on the mushroom", "on the rock", "under the tree", "in the box", "in the tree"] }, near: "at", say: (x) => `The ${x.w} is ${x.at}.`, draw: (x) => ["place", x] },
    bugMany: { slot: { n: [1, 2, 3, 4, 5, 6], w: BUG }, say: (x) => (x.n === 1 ? `There is one ${x.w}.` : `There are ${some(x.n, x.w)}.`), draw: (x) => ["many", x] },
    allAt: { slot: { w: [...FARM.filter((x) => x !== "horse"), "monkey", "panda", "frog", "penguin"], at: [...INDOOR, ...OUTDOOR, "on the beach", "on the mushroom"] }, near: "at", say: (x) => `The ${x.w} is ${x.at}.`, draw: (x) => ["place", x] },
    likesVeg: { slot: { w: VEG, yes: [1, 0] }, keep: { who: LIKER }, say: (x) => (x.yes ? `I like ${pl(x.w)}.` : `I don't like ${pl(x.w)}.`), draw: (x) => ["like", x] },
    eatVeg: { slot: { who: [...FARM, "monkey", "bear", "panda"], w: VEG }, say: (x) => `The ${x.who} is eating ${a(x.w)}.`, draw: (x) => ["eat", x] },
    wantVeg: { slot: { a: VEG, b: [...VEG, ...FOOD] }, bad: (x) => x.a === x.b, say: (x) => `${Cap(a(x.a))} and ${a(x.b)}, please.`, ask: (x) => `I want ${a(x.a)} and ${a(x.b)}, please.`, draw: (x) => ["tray", x] },
    seaAt: { slot: { w: SEA, at: ["in the water", "on the beach", "on the rock", "on the boat"] }, near: "at", say: (x) => `The ${x.w} is ${x.at}.`, draw: (x) => ["place", x] },
    seaBall: { slot: { who: SEA, hue: HUE }, say: (x) => `The ${x.who} has ${a(x.hue)} ball.`, draw: (x) => ["has", { ...x, w: "ball" }] },
    schoolAt: { slot: { w: SCHOOL, at: ["in the bag", "on the table", "under the table", "on the chair", "under the chair", "in the box"] }, near: "at", say: (x) => (PAIR.has(x.w) ? `The ${x.w} are ${x.at}.` : `The ${x.w} is ${x.at}.`), draw: (x) => ["place", x] },
    schoolHas: { slot: { who: ["boy", "girl", "man", "woman", "grandpa", "grandma"], w: [...SCHOOL, "bag", "bell"] }, say: (x) => `${Cap(the(x.who))} has ${a(x.w)}.`, draw: (x) => ["has", x] },
    jobRide: { slot: { who: JOB, w: Object.keys(RIDE) }, say: (x) => `The ${x.who} is ${RIDE[x.w]}.`, draw: (x) => ["ride", x] },
    jobHas: { slot: { who: JOB, w: ["apple", "book", "ball", "carrot", "cat", "cup", "key", "egg"] }, say: (x) => `The ${x.who} has ${a(x.w)}.`, draw: (x) => ["has", x] },
    jobMany: { slot: { who: JOB, n: [1, 2, 3, 4], w: ["book", "pencil", "apple", "carrot", "egg"] }, say: (x) => `The ${x.who} has ${some(x.n, x.w)}.`, draw: (x) => ["has", x] },
  };

  // ---------- 26 個星期 ----------
  // [主題（單字的那一組；"" 是把前面學過的合起來）, 中文, 英文, 封面的圖, 句型, 動手做什麼]
  const PLAN = [
    ["animals", "動物", "Animals", "cat-face", ["size", "sound"], "two-size"],
    ["colours", "顏色", "Colors", "@paint-red", ["tint", "hasHue"], "two-colour"],
    ["fruit", "水果", "Fruit", "red-apple", ["likes", "eatFruit"], "shop-1"],
    ["numbers", "數字", "Numbers", "@many-3", ["count", "hasMany"], "two-many"],
    ["", "便利商店開門了", "The shop is open", "shopping-bags", ["hasThree", "tintSize"], "shop-2"],
    ["body", "身體", "My body", "hand-with-fingers-splayed", ["touch", "monster"], "monster"],
    ["food", "吃的喝的", "Food", "bread", ["want", "eatFood"], "shop-3"],
    ["clothes", "衣服", "Clothes", "t-shirt", ["hatHue", "hang"], "dress"],
    ["people", "人", "People", "girl", ["folkEat", "folkLike"], "do-park"],
    ["", "去野餐", "A picnic", "sandwich", ["folkMany", "monsterHue", "wearHue"], "shop-4"],
    ["toys", "玩具", "Toys", "teddy-bear", ["hasToy", "toyHue"], "do-room"],
    ["home", "家裡", "At home", "bed", ["where", "open"], "do-kitchen"],
    ["vehicles", "車子和飛機", "Cars and planes", "bus", ["ride", "carBoat"], "three-mix"],
    ["zoo", "動物園", "At the zoo", "elephant", ["zooAt", "zooMany"], "do-farm"],
    ["", "坐公車去玩", "On the bus", "bus", ["zooWear", "toyAt"], "shop-5"],
    ["actions", "他在做什麼", "What are they doing?", "person-running", ["act", "whoAct"], "move"],
    ["feelings", "心情", "How do they feel?", "grinning-face-with-smiling-eyes", ["feel", "whoFeel"], "move-2"],
    ["sky", "天空和大地", "The sky", "rainbow", ["weather", "sky"], "dress-2"],
    ["bugs", "小動物", "Little animals", "butterfly", ["bugAt", "bugMany"], "do-garden"],
    ["", "氣球飛走了", "Up, up and away", "balloon", ["seeMood", "act", "allAt"], "shop-6"],
    ["veg", "蔬菜", "Vegetables", "carrot", ["likesVeg", "eatVeg", "wantVeg"], "shop-7"],
    ["sea", "海裡", "In the sea", "whale", ["seaAt", "seaBall"], "do-beach"],
    ["school", "上學", "At school", "backpack", ["schoolAt", "schoolHas"], "do-class"],
    ["jobs", "工作的人", "Jobs", "firefighter", ["jobRide", "jobHas"], "do-street"],
    ["", "大家來幫忙", "Help!", "fire-engine", ["jobMany", "allAt", "seeMood"], "shop-8"],
    ["", "大派對", "The big party", "party-popper", [], "monster-2"],
  ];
  // 給大人的：這個星期在家裡可以說的一句話（家長週報用）
  const HOME = [
    ["What does the cat say?", "貓怎麼叫？"], ["Can you find something red?", "找找看，哪裡有紅色的東西？"], ["Do you like bananas?", "你喜歡香蕉嗎？"], ["How many spoons?", "有幾支湯匙？"], ["Two apples, please.", "請給我兩顆蘋果。"],
    ["Touch your nose!", "摸摸你的鼻子！"], ["What do you want to eat?", "你想吃什麼？"], ["Put on your coat, please.", "把外套穿上。"], ["Where is Grandma?", "奶奶在哪裡？"], ["Here you are.", "給你。（拿東西給他的時候說）"],
    ["Let's play ball!", "我們來玩球！"], ["Where is the key?", "鑰匙在哪裡？"], ["Look! A big bus!", "你看！好大的公車！"], ["Can you walk like an elephant?", "你會學大象走路嗎？"], ["Put on your hat.", "把帽子戴上。"],
    ["What are you doing?", "你在做什麼？"], ["Are you happy?", "你開心嗎？"], ["Is it raining?", "在下雨嗎？"], ["Look! An ant!", "你看！一隻螞蟻！"], ["Are you sleepy?", "你想睡覺了嗎？"],
    ["Do you like carrots?", "你喜歡紅蘿蔔嗎？"], ["What is in the sea?", "海裡有什麼？"], ["Open your book.", "把書打開。"], ["What do you want to be?", "你長大想做什麼？"], ["Can you help me, please?", "可以幫我一下嗎？"], ["Good night. I love you.", "晚安，我愛你。"],
  ];
  const pad = (n) => String(n).padStart(2, "0");
  const WEEKS = PLAN.map(([set, zh, en, pic, pats, act], i) => ({ n: i + 1, id: "w" + pad(i + 1), set, zh, en, pic, pats, act, home: HOME[i] }));
  // 最後一個星期：每一個星期的句子都有可能出現
  WEEKS[25].pats = [...new Set(WEEKS.slice(0, 25).flatMap((w) => w.pats))].filter((k) => !["touch", "sound"].includes(k));
  const week = (id) => WEEKS.find((w) => w.id === id) || null;

  // ---------- 出題 ----------
  const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
  const other = (list, v, rnd) => pick(list.filter((x) => x !== v), rnd);
  // 換地方的時候，先換「同一個東西、不同位置」（on the bed → under the bed），才知道他有沒有聽到 on、under
  const twin = (list, v, rnd) => {
    const same = list.filter((x) => x !== v && x.split(" ").pop() === v.split(" ").pop());
    return same.length ? pick(same, rnd) : other(list, v, rnd);
  };
  function make(key, rnd = Math.random) {
    const q = P[key],
      names = Object.keys(q.slot);
    for (let guard = 0; guard < 60; guard++) {
      const x = {};
      for (const k of names) x[k] = pick(q.slot[k], rnd);
      for (const k of Object.keys(q.keep || {})) x[k] = pick(q.keep[k], rnd);
      for (const k of Object.keys(q.free || {})) x[k] = pick(q.free[k], rnd);
      const swap = (...ks) => {
        const y = { ...x };
        for (const k of ks) y[k] = q.near === k ? twin(q.slot[k], x[k], rnd) : other(q.slot[k], x[k], rnd);
        for (const k of Object.keys(q.free || {})) y[k] = other(q.free[k], x[k], rnd);
        return y;
      };
      let list;
      if (names.length === 1) {
        const rest = T.shuffle(q.slot[names[0]].filter((v) => v !== x[names[0]]), rnd).slice(0, 3);
        const free = Object.fromEntries(Object.keys(q.free || {}).map((k) => [k, T.shuffle(q.free[k].filter((v) => v !== x[k]), rnd)]));
        list = [x, ...rest.map((v, i) => ({ ...x, [names[0]]: v, ...Object.fromEntries(Object.keys(free).map((k) => [k, free[k][i]])) }))];
      } else if (names.length === 2) {
        const p = swap(names[0]),
          r = swap(names[1]);
        list = [x, p, r, { ...x, [names[0]]: p[names[0]], [names[1]]: r[names[1]] }];
      } else list = [x, ...names.map((k) => swap(k))];
      const said = list.map((y) => q.say(y));
      if (new Set(said).size < 4 || (q.bad && list.some(q.bad))) continue;
      // 「外套和圍巾」和「圍巾和外套」是同一張圖
      if (q.slot.a && q.slot.b && new Set(list.map((y) => [y.a, y.b].sort().join())).size < 4) continue;
      return { key, say: (q.ask || q.say)(x), yes: said[0], id: said[0], opts: list.map((y, i) => ({ ok: i === 0, name: said[i], draw: q.draw(y) })) };
    }
    return null;
  }
  // 一輪八題：句型輪流，同一句不會出現兩次；前兩題只有兩張圖，先暖身
  function sentences(id, n = 8, rnd = Math.random) {
    const w = week(id),
      out = [],
      used = new Set();
    const order = w.pats.length > n ? T.shuffle(w.pats, rnd).slice(0, n) : w.pats;
    for (let i = 0, guard = 0; out.length < n && guard < 400; guard++) {
      const q = make(order[i % order.length], rnd);
      if (!q || used.has(q.id)) continue;
      used.add(q.id);
      if (out.length < 2 && w.n < 26) q.opts = [q.opts[0], q.opts[1 + Math.floor(rnd() * 3)]];
      q.opts = T.shuffle(q.opts, rnd);
      out.push(q);
      i++;
    }
    return out;
  }
  // 開始以前先聽三個例子
  function samples(id, rnd = Math.random) {
    const w = week(id),
      out = [];
    for (let i = 0, guard = 0; out.length < 3 && guard < 60; guard++) {
      const q = make(w.pats[i % w.pats.length], rnd);
      if (!q || out.some((x) => x.say === q.yes)) continue;
      out.push({ say: q.yes, draw: q.opts[0].draw });
      i++;
    }
    return out;
  }

  // ---------- 走到哪裡 ----------
  // 五站：[代號, 走去哪一頁, 做完了嗎]。合起來的星期沒有新字，第一站是「老朋友」（以前聽過的字再聽一次）
  function stops(s, sid, w) {
    const t = T.of(s, sid).t,
      did = (k) => Boolean(t[`hear/${k}`]);
    const list = [];
    if (w.set) {
      const q = T.setInfo(s, sid, w.set),
        half = Math.ceil(q.n / 2) - 1;
      list.push({ k: "words", go: w.set, done: q.met >= Math.min(4, half) });
      list.push({ k: "more", go: w.set, done: q.met >= q.n });
    } else list.push({ k: "old", go: w.id + "-old", done: did(w.id + "-old") });
    list.push({ k: "say", go: w.id + "-say", done: did(w.id + "-say") });
    list.push({ k: "book", go: w.id + "-book", done: did(w.id + "-book") });
    list.push({ k: "do", go: w.id + "-do", done: did(w.id + "-do") });
    return list;
  }
  // 現在是第幾個星期：第一個還沒走完的
  function now(s, sid) {
    for (const w of WEEKS) {
      const list = stops(s, sid, w);
      const i = list.findIndex((x) => !x.done);
      if (i >= 0) return { week: w, stops: list, at: i };
    }
    const w = WEEKS[25];
    return { week: w, stops: stops(s, sid, w), at: -1 };
  }
  const doneWeeks = (s, sid) => WEEKS.filter((w) => stops(s, sid, w).every((x) => x.done)).length;
  // 「老朋友」：到這個星期為止學過的字，挑八個（到了該再聽的先）
  function oldWords(s, sid, w, now = new Date(), rnd = Math.random) {
    const rec = T.of(s, sid).w,
      today = T.dayKey(now),
      sets = new Set(WEEKS.slice(0, w.n).map((x) => x.set).filter(Boolean));
    const list = T.words().filter((x) => sets.has(x.set) && rec[x.id]);
    return T.shuffle(list, rnd).sort((x, y) => Number(rec[y.id][1] <= today) - Number(rec[x.id][1] <= today) || rec[x.id][0] - rec[y.id][0]).slice(0, 8);
  }
  L.TotsWeeks = { WEEKS, P, week, make, sentences, samples, stops, now, doneWeeks, oldWords, say: { a, pl, the, some, Cap, NUM, RIDE, PARTS }, MASS, PAIR, HUE };
  void D;
})(typeof window !== "undefined" ? window : globalThis);
