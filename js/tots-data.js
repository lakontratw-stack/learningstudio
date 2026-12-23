(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 大圖版的內容（2026-12-23）：給還不識字的孩子。聽英文、描線和描字、動腦、看一看，全部用圖和聲音。
  // 圖的名字是 js/kid-pics.js 裡的；引擎在 js/tots.js，畫面在 js/tots-ui.js。

  // ---------- 聽：單字 ----------
  // 每一組：[代號, 英文, 中文, 封面的圖, 單字]
  // 單字：[英文, 中文, 圖, 怎麼問]
  //   怎麼問：沒寫＝一個東西（the duck）；s＝複數（the socks）；u＝不能數的（It's milk.）；the＝只有一個（the sun）；n＝家人的稱呼（It's grandpa.）；
  //   ing:xxx＝動作（Who is running?）；adj＝心情（Who is happy?）；bare＝顏色、數字（Touch red.）
  const WORDS = [
    ["animals", "Animals", "動物", "cat-face", [
      ["cat", "貓", "cat-face"], ["dog", "狗", "dog-face"], ["duck", "鴨子", "duck"], ["fish", "魚", "tropical-fish"], ["bird", "鳥", "bird"],
      ["rabbit", "兔子", "rabbit-face"], ["cow", "牛", "cow-face"], ["pig", "豬", "pig-face"], ["horse", "馬", "horse-face"], ["sheep", "羊", "ewe"],
    ]],
    ["fruit", "Fruit", "水果", "red-apple", [
      ["apple", "蘋果", "red-apple"], ["banana", "香蕉", "banana"], ["orange", "橘子", "tangerine"], ["grapes", "葡萄", "grapes", "s"], ["strawberry", "草莓", "strawberry"],
      ["watermelon", "西瓜", "watermelon"], ["lemon", "檸檬", "lemon"], ["pineapple", "鳳梨", "pineapple"], ["mango", "芒果", "mango"], ["peach", "桃子", "peach"],
    ]],
    ["colours", "Colors", "顏色", "@paint-red", [
      ["red", "紅色", "@paint-red", "bare"], ["blue", "藍色", "@paint-blue", "bare"], ["yellow", "黃色", "@paint-yellow", "bare"], ["green", "綠色", "@paint-green", "bare"], ["orange", "橘色", "@paint-orange", "bare"],
      ["purple", "紫色", "@paint-purple", "bare"], ["pink", "粉紅色", "@paint-pink", "bare"], ["brown", "咖啡色", "@paint-brown", "bare"], ["black", "黑色", "@paint-black", "bare"], ["white", "白色", "@paint-white", "bare"],
    ]],
    ["vehicles", "Cars and planes", "車子和飛機", "bus", [
      ["car", "車子", "automobile"], ["bus", "公車", "bus"], ["train", "火車", "locomotive"], ["plane", "飛機", "airplane"], ["boat", "船", "sailboat"],
      ["bike", "腳踏車", "bicycle"], ["truck", "卡車", "delivery-truck"], ["helicopter", "直升機", "helicopter"], ["rocket", "火箭", "rocket"], ["fire truck", "消防車", "fire-engine"],
    ]],
    ["body", "My body", "身體", "hand-with-fingers-splayed", [
      ["eye", "眼睛", "eye"], ["ear", "耳朵", "ear"], ["nose", "鼻子", "nose"], ["mouth", "嘴巴", "mouth"],
      ["hand", "手", "hand-with-fingers-splayed"], ["foot", "腳", "foot"], ["leg", "腿", "leg"], ["tooth", "牙齒", "tooth"],
    ]],
    ["food", "Food", "吃的喝的", "bread", [
      ["bread", "麵包", "bread", "u"], ["egg", "蛋", "egg"], ["milk", "牛奶", "glass-of-milk", "u"], ["rice", "飯", "cooked-rice", "u"], ["cake", "蛋糕", "shortcake"],
      ["cookie", "餅乾", "cookie"], ["ice cream", "冰淇淋", "soft-ice-cream"], ["juice", "果汁", "beverage-box", "u"], ["cheese", "起司", "cheese-wedge", "u"], ["candy", "糖果", "candy", "u"],
    ]],
    ["numbers", "Numbers", "數字", "@many-3", [
      ["one", "一", "@many-1", "bare"], ["two", "二", "@many-2", "bare"], ["three", "三", "@many-3", "bare"], ["four", "四", "@many-4", "bare"], ["five", "五", "@many-5", "bare"],
      ["six", "六", "@many-6", "bare"], ["seven", "七", "@many-7", "bare"], ["eight", "八", "@many-8", "bare"], ["nine", "九", "@many-9", "bare"], ["ten", "十", "@many-10", "bare"],
    ]],
    ["zoo", "At the zoo", "動物園", "elephant", [
      ["lion", "獅子", "lion"], ["tiger", "老虎", "tiger-face"], ["elephant", "大象", "elephant"], ["monkey", "猴子", "monkey-face"], ["bear", "熊", "bear"],
      ["panda", "熊貓", "panda"], ["giraffe", "長頸鹿", "giraffe"], ["zebra", "斑馬", "zebra"], ["snake", "蛇", "snake"], ["penguin", "企鵝", "penguin"],
    ]],
    ["clothes", "Clothes", "衣服", "t-shirt", [
      ["hat", "帽子", "womans-hat"], ["T-shirt", "上衣", "t-shirt"], ["dress", "洋裝", "dress"], ["shoe", "鞋子", "running-shoe"], ["socks", "襪子", "socks", "s"],
      ["pants", "褲子", "jeans", "s"], ["coat", "外套", "coat"], ["gloves", "手套", "gloves", "s"], ["scarf", "圍巾", "scarf"], ["glasses", "眼鏡", "glasses", "s"],
    ]],
    ["people", "People", "人", "girl", [
      ["baby", "小寶寶", "baby"], ["boy", "男生", "boy"], ["girl", "女生", "girl"], ["man", "男人", "man"],
      ["woman", "女人", "woman"], ["grandpa", "爺爺", "old-man", "n"], ["grandma", "奶奶", "old-woman", "n"], ["princess", "公主", "princess"],
    ]],
    ["sky", "The sky and the earth", "天空和大地", "rainbow", [
      ["sun", "太陽", "sun", "the"], ["moon", "月亮", "crescent-moon", "the"], ["star", "星星", "star"], ["cloud", "雲", "cloud"], ["rain", "雨", "cloud-with-rain", "u"],
      ["rainbow", "彩虹", "rainbow"], ["tree", "樹", "deciduous-tree"], ["flower", "花", "tulip"], ["mountain", "山", "mountain"], ["snowman", "雪人", "snowman-without-snow"],
    ]],
    ["toys", "Toys", "玩具", "teddy-bear", [
      ["ball", "球", "soccer-ball"], ["kite", "風箏", "kite"], ["robot", "機器人", "robot"], ["teddy bear", "泰迪熊", "teddy-bear"],
      ["balloon", "氣球", "balloon"], ["drum", "鼓", "drum"], ["yo-yo", "溜溜球", "yo-yo"], ["guitar", "吉他", "guitar"],
    ]],
    ["home", "At home", "家裡", "bed", [
      ["bed", "床", "bed"], ["chair", "椅子", "chair"], ["door", "門", "door"], ["window", "窗戶", "window"], ["light", "燈", "light-bulb"],
      ["clock", "時鐘", "alarm-clock"], ["cup", "杯子", "hot-beverage"], ["spoon", "湯匙", "spoon"], ["TV", "電視", "television"], ["key", "鑰匙", "key"],
    ]],
    ["actions", "What are they doing?", "他在做什麼", "person-running", [
      ["run", "跑步", "person-running", "ing:running"], ["walk", "走路", "person-walking", "ing:walking"], ["swim", "游泳", "person-swimming", "ing:swimming"], ["sleep", "睡覺", "person-in-bed", "ing:sleeping"], ["dance", "跳舞", "woman-dancing", "ing:dancing"],
      ["climb", "攀岩", "person-climbing", "ing:climbing"], ["sing", "唱歌", "singer", "ing:singing"], ["cook", "煮飯", "cook", "ing:cooking"], ["paint", "畫畫", "artist", "ing:painting"], ["ride", "騎車", "person-biking", "ing:riding a bike"],
    ]],
    ["feelings", "How do they feel?", "心情", "grinning-face-with-smiling-eyes", [
      ["happy", "開心", "grinning-face-with-smiling-eyes", "adj"], ["sad", "難過", "crying-face", "adj"], ["angry", "生氣", "angry-face", "adj"], ["sleepy", "想睡覺", "yawning-face", "adj"],
      ["scared", "害怕", "fearful-face", "adj"], ["sick", "生病", "face-with-thermometer", "adj"], ["hot", "很熱", "hot-face", "adj"], ["cold", "很冷", "cold-face", "adj"],
    ]],
    ["bugs", "Little animals", "小動物", "butterfly", [
      ["butterfly", "蝴蝶", "butterfly"], ["bee", "蜜蜂", "honeybee"], ["ant", "螞蟻", "ant"], ["spider", "蜘蛛", "spider"], ["ladybug", "瓢蟲", "lady-beetle"],
      ["snail", "蝸牛", "snail"], ["frog", "青蛙", "frog"], ["turtle", "烏龜", "turtle"], ["mouse", "老鼠", "mouse-face"], ["chick", "小雞", "front-facing-baby-chick"],
    ]],
    ["sea", "In the sea", "海裡", "whale", [
      ["whale", "鯨魚", "whale"], ["dolphin", "海豚", "dolphin"], ["shark", "鯊魚", "shark"], ["crab", "螃蟹", "crab"],
      ["octopus", "章魚", "octopus"], ["seal", "海豹", "seal"], ["shell", "貝殼", "spiral-shell"], ["jellyfish", "水母", "jellyfish"],
    ]],
    ["veg", "Vegetables", "蔬菜", "carrot", [
      ["carrot", "紅蘿蔔", "carrot"], ["corn", "玉米", "ear-of-corn", "u"], ["tomato", "番茄", "tomato"], ["potato", "馬鈴薯", "potato"],
      ["broccoli", "花椰菜", "broccoli", "u"], ["mushroom", "香菇", "mushroom"], ["onion", "洋蔥", "onion"], ["cucumber", "小黃瓜", "cucumber"],
    ]],
    ["school", "At school", "上學", "backpack", [
      ["book", "書", "closed-book"], ["pencil", "鉛筆", "pencil"], ["crayon", "蠟筆", "crayon"], ["scissors", "剪刀", "scissors", "s"],
      ["bag", "書包", "backpack"], ["ruler", "尺", "straight-ruler"], ["bell", "鈴", "bell"], ["computer", "電腦", "laptop"],
    ]],
    ["jobs", "Jobs", "工作的人", "firefighter", [
      ["doctor", "醫生", "health-worker"], ["teacher", "老師", "teacher"], ["police officer", "警察", "police-officer"], ["firefighter", "消防員", "firefighter"],
      ["farmer", "農夫", "farmer"], ["pilot", "機師", "pilot"], ["astronaut", "太空人", "astronaut"], ["student", "學生", "student"],
    ]],
  ];

  // ---------- 聽：兩個字、三個字（每一題當場組出來，四張圖只差一個地方，兩個字都要聽懂） ----------
  // 可以換顏色的東西（自己畫的）
  const TINT = ["ball", "hat", "car", "fish", "balloon", "cup", "flower", "boat"];
  const TINT_ZH = { ball: "球", hat: "帽子", car: "車子", fish: "魚", balloon: "氣球", cup: "杯子", flower: "花", boat: "船" };
  const HUES = ["red", "blue", "yellow", "green", "orange", "purple", "pink", "white"];
  const COMBOS = [
    { id: "two-colour", en: "Red ball, blue hat", zh: "什麼顏色的什麼", pic: "#ball-red", kind: "colour" },
    { id: "two-many", en: "Three ducks", zh: "幾個什麼", pic: "@many-3", kind: "many" },
    { id: "two-size", en: "Big bear, small bear", zh: "大的小的", pic: "bear", kind: "size" },
    { id: "three-mix", en: "A big red car", zh: "三個字一起聽", pic: "#car-red", kind: "mix" },
  ];
  // 數量和大小用的動物、水果：複數規則簡單、孩子前面聽過的
  const COUNT = [["cat", "cats", "cat-face", "貓"], ["dog", "dogs", "dog-face", "狗"], ["duck", "ducks", "duck", "鴨子"], ["bird", "birds", "bird", "鳥"], ["apple", "apples", "red-apple", "蘋果"], ["banana", "bananas", "banana", "香蕉"], ["star", "stars", "star", "星星"], ["car", "cars", "automobile", "車子"], ["frog", "frogs", "frog", "青蛙"], ["bee", "bees", "honeybee", "蜜蜂"]];
  const NUM = ["zero", "one", "two", "three", "four", "five", "six"];

  // ---------- 聽：一句話，動手做 ----------
  // 地方：[代號, 英文說法, 放上去的位置（畫面 1000×620，東西的中心）]
  const DO = [
    {
      id: "do-kitchen", en: "In the kitchen", zh: "在廚房", pic: "fork-and-knife-with-plate", scene: "kitchen",
      things: [["apple", "red-apple"], ["banana", "banana"], ["egg", "egg"], ["cup", "hot-beverage"], ["cake", "shortcake"], ["fish", "tropical-fish"], ["spoon", "spoon"], ["carrot", "carrot"]],
      places: [["in the basket", 205, 288], ["on the plate", 500, 254], ["under the table", 500, 488], ["in the box", 800, 288]],
    },
    {
      id: "do-room", en: "In my room", zh: "在我的房間", pic: "teddy-bear", scene: "room",
      things: [["teddy bear", "teddy-bear"], ["ball", "soccer-ball"], ["cat", "cat-face"], ["book", "closed-book"], ["shoe", "running-shoe"], ["robot", "robot"], ["hat", "womans-hat"], ["car", "automobile"]],
      places: [["on the bed", 320, 274], ["under the bed", 285, 494], ["on the chair", 636, 338], ["in the box", 850, 412]],
    },
    {
      id: "do-park", en: "At the park", zh: "在公園", pic: "deciduous-tree", scene: "park",
      things: [["bird", "bird"], ["duck", "duck"], ["dog", "dog-face"], ["cat", "cat-face"], ["frog", "frog"], ["rabbit", "rabbit-face"], ["ball", "soccer-ball"], ["butterfly", "butterfly"]],
      places: [["in the tree", 215, 156], ["under the tree", 215, 500], ["on the bench", 530, 342], ["in the water", 840, 474]],
    },
    {
      id: "do-farm", en: "On the farm", zh: "在農場", pic: "tractor", scene: "farm",
      things: [["cow", "cow-face"], ["pig", "pig-face"], ["horse", "horse-face"], ["chick", "front-facing-baby-chick"], ["sheep", "ewe"], ["dog", "dog-face"], ["duck", "duck"], ["cat", "cat-face"]],
      places: [["in the house", 220, 412], ["on the house", 220, 72], ["behind the fence", 545, 326], ["in the truck", 772, 318]],
    },
  ];

  // ---------- 寫：線條（畫面 1024×1024 的中線） ----------
  // [代號, 名字, 開頭的圖, 終點的圖, 每一筆]
  const LINES = [
    ["bee", "直直飛過去", "honeybee", "tulip", ["M150 512H874"]],
    ["rocket", "直直飛上去", "rocket", "crescent-moon", ["M512 880V150"]],
    ["rain", "下雨了", "cloud-with-rain", "", ["M250 200V820", "M425 200V820", "M600 200V820", "M775 200V820"]],
    ["hop", "兔子跳跳跳", "rabbit-face", "carrot", ["M130 700Q240 300 350 700Q460 300 570 700Q680 300 790 700"]],
    ["wave", "小船過海浪", "sailboat", "desert-island", ["M120 512C200 330 280 330 360 512S520 694 600 512S760 330 840 512"]],
    ["zig", "老鼠找起司", "mouse-face", "cheese-wedge", ["M130 700 300 330 470 700 640 330 810 700"]],
    ["road", "開車回家", "automobile", "house", ["M160 220H640Q820 220 820 380T640 540H380Q200 540 200 700T380 860H800"]],
    ["snail", "蝸牛的家", "snail", "", ["M540 540C600 470 660 560 590 630C480 720 370 600 420 480C490 330 720 340 780 510C850 740 660 900 460 870C250 830 160 610 220 420"]],
    ["round", "圓圓的太陽", "sun", "", ["M512 200A312 312 0 1 0 513 200"]],
    ["box", "方方的窗戶", "window", "", ["M230 230V794", "M230 230H794V794", "M230 794H794"]],
    ["tri", "三角飯糰", "rice-ball", "", ["M512 190 190 800", "M512 190 834 800", "M190 800H834"]],
    ["loop", "蜜蜂繞圈圈", "honeybee", "sunflower", ["M120 640C300 640 420 560 420 420S250 260 250 420S420 640 560 640S760 560 760 420S600 260 600 420S740 640 900 640"]],
  ];
  // 數字 1–10：[數字, 中文, 每一筆]
  const DIGITS = [
    ["1", "一", ["M512 170V854"]],
    ["2", "二", ["M320 350C330 130 700 130 700 360C700 540 420 680 310 850H720"]],
    ["3", "三", ["M330 260C420 120 690 160 690 330C690 450 590 492 470 492C610 492 720 550 720 680C720 880 420 910 310 760"]],
    ["4", "四", ["M560 170 290 620H760", "M630 420V860"]],
    ["5", "五", ["M390 190 360 480C480 410 720 440 720 650C720 880 430 910 320 770", "M390 190H710"]],
    ["6", "六", ["M650 180C430 250 312 470 312 650C312 800 410 864 512 864C640 864 716 770 716 660C716 540 624 472 512 472C400 472 326 550 316 640"]],
    ["7", "七", ["M310 200H716C600 400 520 620 500 860"]],
    ["8", "八", ["M660 300C610 140 350 170 360 330C370 480 684 520 696 690C704 880 336 900 326 700C318 540 640 480 664 330"]],
    ["9", "九", ["M700 350C680 170 340 170 340 390C340 580 640 590 700 370V350C712 600 690 750 600 866"]],
    ["10", "十", ["M270 200V840", "M650 200C510 200 440 350 440 520S510 840 650 840S860 690 860 520S790 200 650 200"]],
  ];
  // 注音：每個符號一個詞和一張圖，那個音就在詞的念法裡
  const ZHUYIN = {
    ㄅ: ["背包", "backpack"], ㄆ: ["蘋果", "red-apple"], ㄇ: ["貓咪", "cat-face"], ㄈ: ["飛機", "airplane"], ㄉ: ["蛋糕", "shortcake"], ㄊ: ["兔子", "rabbit-face"], ㄋ: ["牛奶", "glass-of-milk"], ㄌ: ["老虎", "tiger-face"],
    ㄍ: ["狗狗", "dog-face"], ㄎ: ["恐龍", "t-rex"], ㄏ: ["猴子", "monkey-face"], ㄐ: ["剪刀", "scissors"], ㄑ: ["氣球", "balloon"], ㄒ: ["西瓜", "watermelon"],
    ㄓ: ["蜘蛛", "spider"], ㄔ: ["車子", "automobile"], ㄕ: ["獅子", "lion"], ㄖ: ["熱狗", "hot-dog"], ㄗ: ["足球", "soccer-ball"], ㄘ: ["草莓", "strawberry"], ㄙ: ["傘", "umbrella"],
    ㄧ: ["衣服", "t-shirt"], ㄨ: ["烏龜", "turtle"], ㄩ: ["魚", "tropical-fish"],
    ㄚ: ["鴨子", "duck"], ㄛ: ["火", "fire"], ㄜ: ["鵝", "goose"], ㄝ: ["葉子", "leaf-fluttering-in-wind"], ㄞ: ["愛心", "red-heart"], ㄟ: ["杯子", "hot-beverage"], ㄠ: ["帽子", "billed-cap"], ㄡ: ["豆子", "pea-pod"],
    ㄢ: ["山", "mountain"], ㄣ: ["門", "door"], ㄤ: ["羊", "ewe"], ㄥ: ["風箏", "kite"], ㄦ: ["耳朵", "ear"],
  };
  // 簡單的國字：看圖就懂意思的
  const CHARS = {
    一: ["一", "@many-1"], 二: ["二", "@many-2"], 三: ["三", "@many-3"], 人: ["人", "person-standing"], 口: ["嘴巴", "mouth"], 日: ["太陽", "sun"], 月: ["月亮", "crescent-moon"], 山: ["山", "mountain"],
    木: ["樹木", "deciduous-tree"], 水: ["水", "droplet"], 火: ["火", "fire"], 手: ["手", "raised-hand"], 大: ["大象的大", "elephant"], 小: ["小螞蟻的小", "ant"], 上: ["往上", "up-arrow"], 下: ["往下", "down-arrow"],
  };

  // ---------- 看：可以玩的小圖（國小教室低年級畫好的圖，配上聲音） ----------
  // [單元代號（圖從那裡拿）, 名字, 封面的圖, 開頭說的話]
  const SEE = [
    ["l1-seed", "種子長大了", "seedling", "把種子種下去，拉一拉，看它長大。"],
    ["l1-shadow", "影子跟著我", "sun", "太陽走到哪裡，影子就跑到另一邊。拉拉看。"],
    ["l2-color", "調顏色", "artist-palette", "兩個顏色加在一起，會變成什麼顏色？"],
    ["l1-teeth", "換牙了", "tooth", "長大了，牙齒會一顆一顆換。"],
    ["l1-road", "過馬路", "@traffic", "紅燈停，綠燈走。"],
    ["l2-season", "春夏秋冬", "maple-leaf", "一年有四個季節，看看樹有什麼不一樣。"],
    ["n4-moon", "月亮的臉", "full-moon", "月亮每天都不太一樣。"],
    ["n3-magnet", "磁鐵", "magnet", "磁鐵會吸在一起，也會把對方推開。"],
    ["n4-insect", "蝴蝶長大記", "butterfly", "毛毛蟲會變成蝴蝶喔。"],
    ["l2-helper", "緊急電話", "telephone-receiver", "失火打一一九，遇到壞人打一一零。這是假的電話，不會真的打出去。"],
  ];
  // 電影課（js/film.js）：每一部的封面圖
  const FILMS = { sky: "milky-way", burn: "fire", land: "sheaf-of-rice", book: "open-book" };

  L.TotsData = { WORDS, COMBOS, TINT, TINT_ZH, HUES, COUNT, NUM, DO, LINES, DIGITS, ZHUYIN, CHARS, SEE, FILMS };
})(typeof window !== "undefined" ? window : globalThis);
