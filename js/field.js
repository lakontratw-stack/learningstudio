(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 出門任務和觀察本（2026-12-23）：放下平板，去看、去摸、去問，回來記一張照片或一句話。
  // 紀錄：state.field[學生] = { r: [{ k 編號, i 任務, d 日期, t 寫的話, p 有沒有照片（0、1） }] }，最多留 400 筆。
  // 照片只存在這台裝置的瀏覽器裡（IndexedDB learning-studio-field），不上傳、不在備份檔裡；存之前重新畫過，照片裡的拍攝地點會一起拿掉。
  const MAX = 400,
    TEXT = 300,
    SIDE = 1100; // 照片長邊
  const NUM = ["", "一", "二", "三", "四", "五", "六"];
  // g：給幾年級　at：in 在家裡、out 外面、night 晚上　big：要大人陪　m：幾月才有　u：和國小教室哪一課有關　pic：圖
  // go：去做什麼　ask：回來寫一句（開頭幫孩子起好）　why：交回來以後，說說告訴他的一件事
  const ALL = [
    // ---------- 一、二年級 ----------
    { id: "shadow", g: [1, 2], at: "out", big: 1, u: "l1-shadow", pic: "sun", t: "影子在哪一邊", go: ["早上，站在太陽下，看看影子在哪一邊、有多長。", "下午，再站到同一個地方看一次。"], ask: "早上和下午的影子，", why: "太陽在東邊，影子就在西邊。太陽越低，影子越長。" },
    { id: "bean", g: [1, 3], at: "in", u: "l1-seed", pic: "seedling", t: "讓豆子喝水", go: ["把三顆豆子放在濕濕的衛生紙上。", "每天看一次，不要讓紙乾掉。"], ask: "今天，豆子", why: "最先長出來的是根。它要先找到水，才長葉子。" },
    { id: "tone", g: [1, 1], at: "in", u: "c1-tone", pic: "television", t: "找三樣第四聲的東西", go: ["在家裡走一圈。", "找三樣東西，名字裡有第四聲的字，像「電視」的「電」。"], ask: "我找到了", why: "第四聲從高高的地方往下掉，念的時候像在踩腳。" },
    { id: "color", g: [1, 2], at: "in", u: "e1-color", pic: "artist-palette", t: "一個顏色，找五樣", go: ["先選一個顏色，用英文念出來。", "在家裡找五樣那個顏色的東西。"], ask: "我選的顏色是", why: "紅是 red，黃是 yellow，藍是 blue，綠是 green。" },
    { id: "teeth", g: [1, 2], at: "in", u: "l1-teeth", pic: "tooth", t: "數數看，有幾顆牙", go: ["先把手洗乾淨。", "對著鏡子，數一數有幾顆牙，有沒有會搖的。"], ask: "我有", why: "小時候的乳牙一共有 20 顆，會慢慢換成恆牙。" },
    { id: "cross", g: [1, 2], at: "out", big: 1, u: "l1-road", pic: "police-officer", t: "路口有什麼", go: ["跟大人出門，在路口停下來。", "找三樣保護走路的人的東西。"], ask: "路口有", why: "綠燈亮了也要先看左邊、看右邊，再看一次左邊，才走過去。" },
    { id: "sign", g: [2, 3], at: "out", big: 1, u: "c2-radical", pic: "magnifying-glass-tilted-left", t: "招牌上的部首", go: ["跟大人走一條街，看看招牌。", "找三個有「氵」、「艹」或「飠」的字。"], ask: "我找到的字是", why: "有「飠」的字，常常和吃的東西有關，像飯、餅、飲、餐。" },
    { id: "pair", g: [1, 2], at: "in", u: "c2-opposite", pic: "teddy-bear", t: "相反的東西", go: ["在家裡找三對相反的東西。", "像大和小、軟和硬、新和舊。"], ask: "我找到", why: "要比的時候才會相反。小貓比老鼠大，比老虎小。" },
    { id: "mix", g: [2, 2], at: "in", big: 1, u: "l2-color", pic: "artist-palette", t: "混出一個新顏色", go: ["用兩種水彩，在盤子上混在一起。", "先猜會變成什麼，再混混看。"], ask: "我把", why: "黃加藍會變綠，紅加黃會變橘，紅加藍會變紫。" },
    { id: "tree", g: [1, 4], at: "out", big: 1, u: "l2-season", pic: "deciduous-tree", t: "選一棵你的樹", go: ["選一棵離家近的樹，拍一張。", "下一個季節，再回來拍同一棵。"], ask: "我的樹", why: "欒樹、欖仁樹冬天會掉葉子；榕樹一年到頭都綠綠的。" },
    { id: "thanks", g: [1, 3], at: "out", big: 1, u: "l2-helper", pic: "red-heart", t: "說一句謝謝", go: ["今天遇到幫忙你的人，像司機、店員、警衛。", "看著他的眼睛，說一句謝謝。"], ask: "我跟", why: "很多人每天幫忙大家，卻很少聽到謝謝。" },
    { id: "card", g: [1, 3], at: "in", u: "c2-card", pic: "love-letter", t: "藏一張小卡片", go: ["寫一張小卡片給家人。", "藏在他一定會發現的地方，像鞋子裡。"], ask: "我寫給", why: "卡片要寫清楚三件事：給誰、想說什麼、是誰寫的。" },
    { id: "beast", g: [1, 2], at: "out", big: 1, u: "e2-animal", pic: "bird", t: "找三種動物", go: ["在外面找三種動物，小小的也算。", "只看，不要摸。看牠在做什麼。"], ask: "我看到", why: "螞蟻、麻雀、小狗都是動物。昆蟲也是動物喔！" },
    // ---------- 三、四年級 ----------
    { id: "magnet", g: [3, 4], at: "in", u: "n3-magnet", pic: "magnet", t: "磁鐵吸得住誰", go: ["拿一個冰箱上的磁鐵，先猜再試，試十樣東西。", "不要靠近手機、手錶和有磁條的卡片。"], ask: "吸得住的有", why: "不是每一種金屬都會被吸住。鐵會；鋁罐和銅不會。" },
    { id: "leaf", g: [3, 4], at: "out", big: 1, u: "n3-plant", pic: "maple-leaf", t: "三片不一樣的葉子", go: ["撿三片掉在地上的葉子，不要從樹上拔。", "比一比形狀、邊邊和葉脈。"], ask: "這三片葉子", why: "葉脈像水管，把水送到葉子的每一個地方。" },
    { id: "air", g: [3, 4], at: "in", big: 1, u: "n3-air", pic: "glass-of-milk", t: "把空氣關在杯子裡", go: ["把一張衛生紙塞在杯子底部。", "杯子倒過來，直直的壓進一盆水裡，再拿起來摸摸看。"], ask: "衛生紙", why: "杯子裡本來就有空氣，它占著位置，水就進不去。" },
    { id: "dry", g: [3, 4], at: "in", u: "n3-water", pic: "droplet", t: "水去哪裡了", go: ["在兩個盤子裡，各倒一點點水。", "一個用保鮮膜蓋起來，一個不要蓋。放在窗邊，明天再看。"], ask: "沒有蓋的那一盤", why: "水變成看不見的水蒸氣，飄到空氣裡，這就叫做蒸發。" },
    { id: "ant", g: [3, 6], at: "out", big: 1, u: "n4-insect", pic: "ant", t: "跟著螞蟻走五分鐘", go: ["找一隊螞蟻，蹲下來看五分鐘，不要碰。", "牠們搬什麼？碰到同伴的時候，會做什麼？"], ask: "螞蟻", why: "螞蟻會在路上留下氣味，後面的螞蟻才跟得上。" },
    { id: "unit", g: [3, 4], at: "in", u: "c3-measure", pic: "carrot", t: "冰箱裡的量詞", go: ["打開冰箱，找五樣東西，快快看完快快關。", "用對的量詞說一遍，像一瓶、一盒、一顆。"], ask: "冰箱裡有", why: "同一種東西，放的樣子不一樣，量詞就不一樣：一顆蛋、一盒蛋、一打蛋。" },
    { id: "moon", g: [3, 6], at: "night", big: 1, u: "n4-moon", pic: "crescent-moon", t: "今天晚上的月亮", go: ["天黑以後，找找看月亮在哪一邊。", "記住它的形狀，回來畫下來或寫下來。"], ask: "今天的月亮", why: "月亮每天大約晚五十分鐘升起。明天同一個時間再看，它會在不一樣的地方。" },
    { id: "beam", g: [3, 5], at: "in", u: "n4-light", pic: "light-bulb", t: "光會不會轉彎", go: ["晚上，把房間的燈關掉，用手電筒照牆壁。", "用手擋住一半。光會繞過你的手嗎？"], ask: "手擋住的地方", why: "光走直線。被擋住的地方照不到，就變成影子。" },
    { id: "guess", g: [4, 6], at: "in", u: "n4-weather", pic: "cloud", t: "看天空，猜明天", go: ["傍晚的時候，從窗邊看一眼天上的雲。", "猜猜看明天會不會下雨，明天再對答案。"], ask: "我猜明天", why: "氣象署用衛星、雷達和很多測站一起看，所以比我們用眼睛猜的準。" },
    { id: "route", g: [4, 5], at: "out", big: 1, u: "s4-map", pic: "house", t: "畫一張回家的路", go: ["跟大人走一趟，從家裡到學校，或到最近的商店。", "記住要轉幾次彎，回來畫成地圖。"], ask: "從我家出發，", why: "地圖通常把北邊放在上面，所以也要記得畫一個指北的箭頭。" },
    { id: "name", g: [4, 6], at: "in", u: "s4-old", pic: "old-woman", t: "問一個地名的故事", go: ["問家裡的長輩：你小時候住在哪裡？", "那個地方，為什麼叫那個名字？"], ask: "那個地方叫做", why: "很多地名藏著以前的樣子。有「埔」的常是平平的空地，有「崙」的常是小山丘。" },
    { id: "aloud", g: [1, 3], at: "in", u: "c1-mark", pic: "open-book", t: "念一頁給家人聽", go: ["從書架上拿一本紙做的書，挑一頁。", "念給家人聽。看到逗號停一下，看到句號停久一點。"], ask: "我念的是", why: "念出聲音的句子，比只用眼睛看的更容易記住。標點會告訴你，在哪裡喘一口氣。" },
    { id: "want", g: [3, 4], at: "out", big: 1, u: "s3-money", pic: "coin", t: "籃子裡的「需要」", go: ["跟家人去買東西，看看籃子裡有什麼。", "一樣一樣分成「需要」和「想要」。"], ask: "我覺得「需要」的有", why: "每個人分的不一定一樣。說得出理由，就是好的答案。" },
    { id: "dish", g: [4, 5], at: "in", u: "s4-fest", pic: "steaming-bowl", t: "過節才吃的那道菜", go: ["問家裡的長輩：有沒有一道菜，過節才會吃？", "它怎麼做？為什麼是那一天吃？"], ask: "這道菜叫做", why: "同一個節日，不同的地方、不同的家，吃的東西常常不一樣。" },
    { id: "menu", g: [4, 5], at: "in", u: "e4-food", pic: "bread", t: "包裝上的英文", go: ["看看零食或飲料的包裝，找三個英文字。", "猜猜看是什麼意思，再查一查。"], ask: "我找到的字有", why: "包裝上常看到 milk（牛奶）、sugar（糖）、salt（鹽）。" },
    // ---------- 五、六年級 ----------
    { id: "stick", g: [5, 6], at: "out", big: 1, u: "n5-sun", pic: "sun", t: "跟太陽走一天", go: ["在曬得到太陽的地方立一枝筆，下面墊一張紙。", "每隔兩個小時，把影子的尖端點一個點。"], ask: "影子最短的時候是", why: "在臺灣，一年裡大部分的日子，中午的影子最短，而且指向北方。" },
    { id: "orion", g: [4, 6], at: "night", big: 1, m: [12, 1, 2], u: "n5-star", pic: "glowing-star", t: "找三顆排成一排的星星", go: ["晚上八、九點，跟大人找一個比較暗的地方。", "往東邊到南邊的天空，找三顆排成一排的亮星。"], ask: "我看到的星星", why: "那是獵戶座的腰帶。冬天的晚上很好認。" },
    { id: "triangle", g: [4, 6], at: "night", big: 1, m: [8, 9, 10], u: "n5-star", pic: "glowing-star", t: "找夏天的大三角", go: ["晚上八、九點，跟大人找一個比較暗的地方。", "抬頭看頭頂附近，找三顆最亮的星星，連成大三角形。"], ask: "我看到的星星", why: "那是織女星、牛郎星和天津四，叫做夏季大三角。" },
    { id: "rust", g: [5, 6], at: "in", big: 1, u: "n5-burn", pic: "alarm-clock", t: "誰先生鏽", go: ["請大人撕三小團鋼絲絨：一團乾的、一團沾水、一團沾鹽水。", "放在三個盤子上，兩天以後再看。"], ask: "兩天以後，", why: "鐵碰到水和空氣才會生鏽，有鹽的時候鏽得更快。" },
    { id: "cabbage", g: [5, 6], at: "in", big: 1, u: "n5-solution", pic: "droplet", t: "會變色的紫高麗菜", go: ["請大人用熱水泡紫高麗菜，放涼，倒成兩杯。", "一杯加一點醋，一杯加一點小蘇打水。"], ask: "加了醋的那一杯", why: "碰到酸會變紅，碰到鹼會變成藍綠色。" },
    { id: "band", g: [5, 6], at: "in", u: "n5-force", pic: "coin", t: "橡皮筋做的秤", go: ["用橡皮筋吊住一個小袋子。", "一次多放三個十元，量量看橡皮筋有多長。"], ask: "多放三個十元，", why: "力越大，橡皮筋拉得越長。彈簧秤也是用這個道理。" },
    { id: "glass", g: [5, 6], at: "in", big: 1, u: "n5-sound", pic: "musical-note", t: "會唱歌的杯子", go: ["四個一樣的玻璃杯，倒不一樣多的水。", "用筷子輕輕敲，聽聽看哪一個聲音最高。"], ask: "聲音最高的是", why: "水越多，杯子振動得越慢，敲起來的聲音就越低。" },
    { id: "river", g: [5, 6], at: "out", big: 1, u: "n6-land", pic: "sailboat", t: "河流的兩邊", go: ["跟大人站在橋上，看一條彎彎的河，不要走下去。", "哪一邊堆了沙石？哪一邊被水沖得陡陡的？"], ask: "彎彎的地方，", why: "彎彎的河，外側流得快，會沖刷；內側流得慢，沙石就留下來了。" },
    { id: "lever", g: [6, 6], at: "in", u: "n6-lever", pic: "scissors", t: "工具的支點在哪裡", go: ["找三樣工具，像剪刀、開瓶器、筷子。", "用用看，找出不動的那一點，就是支點。"], ask: "我找到的支點", why: "開瓶器省力；筷子要多用一點力，可是夾東西又準又快。" },
    { id: "spoon", g: [5, 6], at: "in", big: 1, u: "n6-heat", pic: "spoon", t: "哪一根湯匙先變熱", go: ["請大人倒一杯溫熱的水，不要用滾燙的。", "放一根金屬湯匙、一根木頭或塑膠湯匙。一分鐘以後，摸摸露在外面的那一端。"], ask: "先變熱的是", why: "金屬傳熱很快，木頭和塑膠傳熱慢，所以鍋子的把手常用它們做。" },
    { id: "square", g: [5, 6], at: "out", big: 1, u: "n6-eco", pic: "lady-beetle", t: "一小塊草地的世界", go: ["用繩子在草地上圍一個小方塊。", "蹲下來看五分鐘，數數看有幾種生物。"], ask: "小方塊裡有", why: "草、蟲、鳥和土裡看不見的小生物，誰少了，別人都會受影響。" },
    { id: "clouds", g: [5, 6], at: "in", u: "n6-weather", pic: "cloud-with-rain", t: "連看三天的雲", go: ["連續三天，在同一個時間，從窗邊看天空。", "雲高不高？厚不厚？往哪一邊走？"], ask: "今天的雲", why: "雲變厚、變低、變黑，常常是快要下雨了。" },
    { id: "listen", g: [5, 6], at: "in", u: "c5-rhetoric", pic: "ear", t: "窗邊的三分鐘", go: ["走到窗邊，安靜的站三分鐘。", "寫一句有聲音、有味道，或有顏色的話。"], ask: "窗外", why: "把看到、聽到、聞到的寫進去，讀的人就會跟你站在一起。" },
    { id: "manual", g: [5, 6], at: "in", u: "c5-expo", pic: "open-book", t: "拆解一張說明書", go: ["找一張玩具、電器或桌遊的說明書。", "它用了什麼方法：數字、比較、步驟，還是圖？"], ask: "這張說明書", why: "好的說明文會照順序，而且只說需要知道的事。" },
    { id: "paper", g: [4, 6], at: "in", u: "c5-idiom", pic: "closed-book", t: "找到紙做的那一則", go: ["讀過一則《世說新語》以後，在家裡或圖書館找一本紙做的。", "翻到同一則，看看兩本書說得一樣不一樣。"], ask: "我發現", why: "原文只有一個。後來的人用自己的話再說一次，每個人說的都不太一樣。" },
    { id: "argue", g: [6, 6], at: "in", u: "c6-argue", pic: "speech-balloon", t: "說服家人一件小事", go: ["想一件小事，像「晚餐後大家一起散步」。", "說出主張、理由和一個例子，看看有沒有成功。"], ask: "我想說服", why: "先聽對方擔心什麼，再回答他，比一直說自己的理由有用。" },
    { id: "label", g: [5, 6], at: "in", u: "s6-world", pic: "globe-showing-asia-australia", t: "衣服從哪裡來", go: ["看看三件衣服的標籤，是哪一國做的？", "在地圖上找到那個國家。"], ask: "我的衣服來自", why: "一件衣服的棉花、布料和縫製，常常在不同的國家完成。" },
    { id: "rule", g: [6, 6], at: "out", big: 1, u: "s6-law", pic: "classical-building", t: "這個規定在保護誰", go: ["在公園、車站或社區，找三個告示。", "想想看：它在保護誰？"], ask: "我看到的規定", why: "好的規定都說得出理由。說不出來的，大家可以一起討論要不要改。" },
    { id: "elder", g: [5, 6], at: "in", u: "c6-speech", pic: "old-man", t: "訪問一位長輩", go: ["問一位長輩：你跟我一樣大的時候，放學都做什麼？", "聽完以後，用自己的話說給另一個人聽。"], ask: "他小時候", why: "把聽到的故事再說一次，是記住它最好的方法。" },
    { id: "past", g: [6, 6], at: "in", u: "e6-past", pic: "studio-microphone", t: "用英文說昨天", go: ["想昨天做過的三件事。", "用英文說出來，像「我走路回家」是 I walked home。"], ask: "昨天，I ", why: "說過去的事，動詞常常要加 ed，像 walk 變成 walked。" },
  ];
  const byId = new Map(ALL.map((x) => [x.id, x]));
  const AT = { in: "在家裡", out: "到外面", night: "天黑以後" };

  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const isDay = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);
  const list = (s, sid) => ((s.field || {})[sid] || { r: [] }).r;
  const hash = (t) => {
    let h = 2166136261;
    for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    return (h ^ (h >>> 13)) >>> 0;
  };
  // 今天的三個：年級對、月份對；最近做過的放後面；讀過的單元優先；一定有一個在家裡就能做的
  function today(s, sid, grade, now = new Date()) {
    const n = grade || 3,
      m = now.getMonth() + 1,
      from = day(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 45)),
      done = new Map(list(s, sid).map((x) => [x.i, x.d])),
      read = L.Units && L.Units.record ? null : ((s.units || {})[sid] || {}).u || {};
    const score = (x) => (hash(day(now) + sid + x.id) % 997) / 997 + (done.has(x.id) ? (done.get(x.id) >= from ? 9 : 2) : 0) - (read && read[x.u] ? 0.45 : 0);
    const fit = ALL.filter((x) => n >= x.g[0] && n <= x.g[1] && (!x.m || x.m.includes(m))).sort((a, b) => score(a) - score(b));
    const out = fit.slice(0, 3);
    if (!out.some((x) => x.at === "in")) {
      const home = fit.find((x) => x.at === "in");
      if (home) out[2] = home;
    }
    return out;
  }
  // 記一筆：回傳編號（照片用同一個編號存）
  function add(s, sid, id, text, photo, now = new Date()) {
    if (!sid || !byId.has(id)) return null;
    s.field = s.field || {};
    const f = (s.field[sid] = s.field[sid] || { r: [] });
    const key = `${day(now)}-${id}-${(hash(now.getTime() + sid) % 46656).toString(36).padStart(3, "0")}`;
    f.r.push({ k: key, i: id, d: day(now), t: String(text || "").trim().slice(0, TEXT), p: photo ? 1 : 0 });
    const gone = f.r.length > MAX ? f.r.splice(0, f.r.length - MAX) : [];
    return { k: key, gone: gone.map((x) => x.k), first: f.r.filter((x) => x.i === id).length === 1 };
  }
  function drop(s, sid, k) {
    const f = (s.field || {})[sid];
    if (f) f.r = f.r.filter((x) => x.k !== k);
  }
  function week(s, sid, now = new Date()) {
    const from = day(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));
    return list(s, sid).filter((x) => x.d >= from);
  }
  function validateStore(v, students) {
    const bad = (m) => {
      throw Error("資料備份無效：觀察本" + m);
    };
    if (!obj(v)) bad("格式");
    for (const [sid, f] of Object.entries(v)) {
      if (students && !students.has(sid)) bad("參照學生不存在");
      if (!obj(f) || !Array.isArray(f.r) || f.r.length > MAX || Object.keys(f).some((k) => k !== "r")) bad("格式");
      for (const x of f.r) if (!obj(x) || !/^[0-9a-z-]{8,60}$/.test(x.k) || !/^[a-z]{2,20}$/.test(x.i) || !isDay(x.d) || typeof x.t !== "string" || Array.from(x.t).length > TEXT + 20 || (x.p !== 0 && x.p !== 1)) bad("紀錄");
    }
    return v;
  }

  // ---------- 照片：只在這台裝置 ----------
  const DB = "learning-studio-field",
    STORE = "photos";
  const can = () => typeof g.indexedDB !== "undefined" && g.indexedDB !== null;
  function open() {
    return new Promise((ok, no) => {
      if (!can()) return no(Error("這個瀏覽器不能存照片（可能是無痕模式）。"));
      const q = g.indexedDB.open(DB, 1);
      q.onupgradeneeded = () => q.result.createObjectStore(STORE);
      q.onsuccess = () => ok(q.result);
      q.onerror = () => no(q.error || Error("照片打不開"));
    });
  }
  async function run(mode, op) {
    const db = await open();
    try {
      return await new Promise((ok, no) => {
        const t = db.transaction(STORE, mode),
          q = op(t.objectStore(STORE));
        t.oncomplete = () => ok(q && q.result);
        t.onerror = t.onabort = () => no(t.error || Error("照片沒有存好，可能是空間不夠了。"));
      });
    } finally {
      db.close();
    }
  }
  const photo = {
    put: (k, blob) => run("readwrite", (s) => s.put(blob, k)),
    get: (k) => run("readonly", (s) => s.get(k)),
    del: (ks) => run("readwrite", (s) => (ks.forEach((k) => s.delete(k)), null)),
    keys: () => run("readonly", (s) => s.getAllKeys()),
    clear: () => run("readwrite", (s) => s.clear()),
  };
  // 縮小、重新畫一次（拍攝地點這些資料不會留下來），存成 JPEG
  async function shrink(file) {
    if (!file || !/^image\//.test(file.type || "image/")) throw Error("請選一張照片。");
    if (file.size > 40 * 1024 * 1024) throw Error("這張照片太大了，請換一張。");
    let img;
    try {
      img = await g.createImageBitmap(file, { imageOrientation: "from-image" });
    } catch (_) {
      throw Error("這張照片打不開，請換一張。");
    }
    const k = Math.min(1, SIDE / Math.max(img.width, img.height)),
      c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * k));
    c.height = Math.max(1, Math.round(img.height * k));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    if (img.close) img.close();
    return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(Error("這張照片存不起來，請換一張。"))), "image/jpeg", 0.82));
  }
  // 沒有人用的照片（學生刪掉了、換成別的備份了）：先記下日期，過了三十天還是沒有人用才刪。
  // 所以還原舊備份、再還原新備份，照片都還在。
  const LOST = "learning-studio-field-lost",
    WAIT = 30;
  function lost(keys, keep, old, now = new Date()) {
    const today = day(now),
      limit = day(new Date(now.getFullYear(), now.getMonth(), now.getDate() - WAIT)),
      gone = [],
      next = {};
    for (const k of keys) {
      if (keep.has(k)) continue;
      const since = /^\d{4}-\d{2}-\d{2}$/.test(old[k]) && old[k] <= today ? old[k] : today;
      if (since < limit) gone.push(k);
      else next[k] = since;
    }
    return { gone, next };
  }
  // 開 App 的時候整理一次。get、set：這台裝置的小紀錄（localStorage）
  async function sweep(s, get, set, now = new Date()) {
    if (!can()) return 0;
    const keep = new Set(Object.values(s.field || {}).flatMap((f) => f.r.filter((x) => x.p).map((x) => x.k)));
    let old = {};
    try {
      old = JSON.parse(get(LOST) || "{}") || {};
    } catch (_) {
      old = {};
    }
    const { gone, next } = lost(await photo.keys(), keep, old, now);
    if (gone.length) await photo.del(gone);
    set(LOST, Object.keys(next).length ? JSON.stringify(next) : null);
    return gone.length;
  }
  L.Field = { ALL, AT, NUM, MAX, TEXT, DB, get: (id) => byId.get(id), list, today, add, drop, week, validateStore, photo, shrink, sweep, lost, day };
})(typeof window !== "undefined" ? window : globalThis);
