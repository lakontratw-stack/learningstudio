/* 由 tools/build.cjs 接起來的，請改原本的檔，不要改這個。授權見各檔和 LICENSE.txt */
/* ---- js/music/songs.js ---- */
(function (g) {
  "use strict";
  // 音樂課的歌（2026-12-31）
  // 只放傳統歌謠，和 1929 年以前就出版的曲子（作者都過世超過五十年）；還在保護期的歌不放。
  // 右手的旋律用唱名寫，五線譜、簡譜、空靈鼓都從同一份資料畫出來：
  //   1–7  Do 到 Ti；0 休止；# b 寫在數字前面，升、降半音
  //   ,    低八度；' 高八度
  //   （沒寫）一拍；_ 半拍；= 四分之一拍；- 多一拍；. 附點
  //   ~    和下一個音連成一個長音；[1,5] 兩個音一起
  //   |    小節線；( ) 圓滑線
  // 每一首：
  //   id、n（中文）、e（原文）、g（哪一區）、lv（難度 1–5）、k（鋼琴用的調；up 是整首高幾個八度）、mi（小調）、only（只給空靈鼓）、t（拍號）、q（一分鐘幾個四分音符）、pu（一開始不完整的小節有幾拍）
  //   m（右手）、h（每一小節的和弦：1 4 5 6 2 3 是音階上的第幾級，3+ 是大三和弦；一格可以放兩個，5:1 1:2 是自己寫各幾拍）
  //   l（自己寫好的左手；沒寫就照和弦配）、f（右手指法，一個字一個音，. 是不用寫）
  //   ph（一句有幾小節，不算一開始不完整的那一小節）、pp（每一句提早幾拍開始；沒寫就都是 pu，負的是晚幾拍）、by（從哪裡來）、s（一段小故事）、new（這首會用到的新東西）
  //   rd（輪唱：晚幾小節進來）、w（歌詞，只放已經沒有保護期的）
  const S = [];
  const add = (o) => S.push(o);

  // ---------- 第一次彈 ----------
  add({ id: "bell", n: "上課鐘聲", e: "Westminster Chimes", g: "first", lv: 1, k: "F", t: "3/4", q: 100,
    m: "1 3 2 | 5,-- | 1 2 3 | 1-- | 3 1 2 | 5,-- | 5, 2 3 | 1--",
    f: "354 1 345 3 534 1 145 3",
    h: "1 | 5 | 1 | 1 | 1 | 5 | 5 | 1", ph: [2, 2, 2, 2],
    by: "英國劍橋的教堂鐘聲，1793 年", s: "倫敦的大笨鐘整點也敲這個。台灣和日本的學校把它拿來當上課鐘", new: "四個音" });
  add({ id: "buns", n: "熱十字麵包", e: "Hot Cross Buns", g: "first", lv: 1, k: "C", t: "4/4", q: 92,
    m: "3 2 1- | 3 2 1- | 1_ 1_ 1_ 1_ 2_ 2_ 2_ 2_ | 3 2 1-",
    f: "321 321 11112222 321",
    h: "1 | 1 | 1 5 | 5 1", ph: [2, 2],
    by: "英國兒歌，十八世紀", s: "以前英國街上賣麵包的人，就是這樣一邊走一邊叫賣的", new: "三個音",
    w: "Hot cross buns, Hot cross buns, One a pen- ny, two a pen- ny, Hot cross buns!" });
  add({ id: "lamb", n: "瑪莉有隻小綿羊", e: "Mary Had a Little Lamb", g: "first", lv: 1, k: "C", t: "4/4", q: 112,
    m: "3 2 1 2 | 3 3 3- | 2 2 2- | 3 5 5- | 3 2 1 2 | 3 3 3 3 | 2 2 3 2 | 1---",
    f: "3212 333 222 355 3212 3333 2232 1",
    h: "1 | 1 | 5 | 1 | 1 | 1 | 5 | 1", ph: [4, 4],
    by: "美國兒歌，歌詞 1830 年", s: "1877 年，愛迪生試他剛發明的留聲機，念的就是這首歌的歌詞",
    w: "Ma- ry had a lit- tle lamb, lit- tle lamb, lit- tle lamb, Ma- ry had a lit- tle lamb, its fleece was white as snow." });
  add({ id: "cuckoo", n: "布穀", e: "Kuckuck, Kuckuck, ruft’s aus dem Wald", g: "first", lv: 1, k: "C", t: "3/4", q: 116,
    m: "5 3 0 | 5 3 0 | 2 1 2 | 1- 0 | 2 2 3 | 4- 2 | 3 3 4 | 5- 3 | 5 3 0 | 5 3 0 | 4 3 2 | 1- 0",
    f: "53 53 212 1 223 42 334 53 53 53 432 1",
    h: "1 | 1 | 5 | 1 | 5 | 5 | 1 | 1 | 1 | 1 | 5 | 1", ph: [4, 4, 4],
    by: "奧地利民歌，歌詞 1835 年", s: "5 3、5 3：布穀鳥真的是這樣叫的", new: "休息一拍" });
  add({ id: "saints", n: "聖者的行進", e: "When the Saints Go Marching In", g: "first", lv: 1, k: "C", t: "4/4", q: 132,
    m: "0 1 3 4 | 5---~ | 5 1 3 4 | 5---~ | 5 1 3 4 | 5- 3- | 1- 3- | 2---~ | 2- 3 2 | 1-- 1 | 3- 5- | 5 4--~ | 4- 3 4 | 5- 3- | 1- 2- | 1---",
    f: "134 5 134 5 134 53 13 2 32 11 35 54 34 53 12 1",
    h: "1 | 1 | 1 | 1 | 1 | 1 | 1 | 5 | 5 | 1 | 1 | 4 | 4 | 1 | 5 | 1", ph: [4, 4, 4, 4], pp: [0, -1, -2, -2],
    by: "美國黑人靈歌", s: "紐奧良的樂隊最愛演奏的一首，走在街上一邊走一邊吹", new: "連成一個長音" });
  add({ id: "bee", n: "小蜜蜂", e: "Hänschen klein", g: "first", lv: 1, k: "C", t: "4/4", q: 120,
    m: "5 3 3- | 4 2 2- | 1 2 3 4 | 5 5 5- | 5 3 3- | 4 2 2- | 1 3 5 5 | 1--- | 2 2 2 2 | 2 3 4- | 3 3 3 3 | 3 4 5- | 5 3 3- | 4 2 2- | 1 3 5 5 | 1---",
    f: "533 422 1234 555 533 422 1355 1 2222 234 3333 345 533 422 1355 1",
    h: "1 | 5 | 1 | 1 5 | 1 | 5 | 1 5 | 1 | 5 | 5 | 1 | 1 | 1 | 5 | 1 5 | 1", ph: [4, 4, 4, 4],
    by: "德國兒歌，旋律 1784 年", s: "德文原本唱的是小漢斯自己出門去旅行。英文叫 Lightly Row，唱的是划船" });
  add({ id: "joy", n: "歡樂頌", e: "Ode an die Freude", g: "first", lv: 1, k: "C", t: "4/4", q: 116,
    m: "3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3. 2_ 2- | 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2. 1_ 1- | 2 2 3 1 | 2 3_ 4_ 3 1 | 2 3_ 4_ 3 2 | 1 2 5,- | 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2. 1_ 1-",
    f: "3345 5432 1123 322 3345 5432 1123 211 2231 23431 23432 121 3345 5432 1123 211",
    h: "1 | 1 5 | 1 | 1 5 | 1 | 1 5 | 1 | 5 1 | 5 1 | 5 1 | 5 3+ | 6 5 | 1 | 1 5 | 1 | 5 1", ph: [4, 4, 4, 4],
    by: "貝多芬，1824 年", s: "寫第九號交響曲的時候，貝多芬的耳朵幾乎聽不見了", new: "附點：一拍半" });
  add({ id: "moon", n: "月光下", e: "Au clair de la lune", g: "first", lv: 1, k: "G", t: "4/4", q: 108,
    m: "1 1 1 2 | 3- 2- | 1 3 2 2 | 1--- | 1 1 1 2 | 3- 2- | 1 3 2 2 | 1--- | 2 2 2 2 | 6,- 6,- | 2 1 7, 6, | 5,--- | 1 1 1 2 | 3- 2- | 1 3 2 2 | 1---",
    f: "1112 32 1322 1 1112 32 1322 1 5555 22 5432 1 1112 32 1322 1",
    h: "1 | 1 5 | 1 5 | 1 | 1 | 1 5 | 1 5 | 1 | 5 | 2 | 5 | 5 | 1 | 1 5 | 1 5 | 1", ph: [4, 4, 4, 4],
    by: "法國民歌，十八世紀", s: "1860 年有人把這首歌錄成一條彎彎的線。一直到 2008 年，才有人把那條線變回聲音",
    w: "Au clair de la lu- ne, mon a- mi Pier- rot, prê- te- moi ta plu- me, pour é- crire un mot. Ma chan- delle est mor- te, je n’ai plus de feu, ou- vre- moi ta por- te, pour l’a- mour de Dieu." });

  // ---------- 大家都會唱 ----------
  add({ id: "star", n: "小星星", e: "Ah ! vous dirai-je, maman", g: "sing", lv: 1, k: "C", t: "4/4", q: 104,
    m: "1 1 5 5 | 6 6 5- | 4 4 3 3 | 2 2 1- | 5 5 4 4 | 3 3 2- | 5 5 4 4 | 3 3 2- | 1 1 5 5 | 6 6 5- | 4 4 3 3 | 2 2 1-",
    f: "1144 554 4433 221 5544 332 5544 332 1144 554 4433 221",
    h: "1 | 4 1 | 4 1 | 5 1 | 1 4 | 1 5 | 1 4 | 1 5 | 1 | 4 1 | 4 1 | 5 1", ph: [4, 4, 4],
    by: "法國歌曲，1761 年", s: "莫札特用這首歌寫了十二段變奏，一段比一段難", new: "手要伸開到 La",
    w: "Twin- kle, twin- kle, lit- tle star, How I won- der what you are! Up a- bove the world so high, Like a dia- mond in the sky, Twin- kle, twin- kle, lit- tle star, How I won- der what you are!" });
  add({ id: "tiger", n: "兩隻老虎", e: "Frère Jacques", g: "sing", lv: 1, k: "G", t: "4/4", q: 116, rd: 2,
    m: "1 2 3 1 | 1 2 3 1 | 3 4 5- | 3 4 5- | 5_ 6_ 5_ 4_ 3 1 | 5_ 6_ 5_ 4_ 3 1 | 1 5, 1- | 1 5, 1-",
    f: "1231 1231 234 234 454321 454321 414 414",
    h: "1 | 1 | 1 | 1 | 1 | 1 | 1 | 1", ph: [2, 2, 2, 2],
    by: "法國兒歌，十八世紀", s: "原本唱的是睡過頭的雅克修士：快起來敲鐘！這首可以輪唱，第二個人晚兩小節再開始",
    w: "Frè- re Jac- ques, Frè- re Jac- ques, Dor- mez- vous? Dor- mez- vous? Son- nez les ma- ti- nes! Son- nez les ma- ti- nes! Din, dan, don. Din, dan, don." });
  add({ id: "bridge", n: "倫敦鐵橋", e: "London Bridge Is Falling Down", g: "sing", lv: 1, k: "C", t: "4/4", q: 120,
    m: "5. 6_ 5 4 | 3 4 5- | 2 3 4- | 3 4 5- | 5. 6_ 5 4 | 3 4 5- | 2- 5- | 3 1--",
    f: "4543 234 123 234 4543 234 14 21",
    h: "1 | 1 | 5 | 1 | 1 | 1 | 5 | 1", ph: [4, 4],
    by: "英國兒歌，歌詞 1744 年", s: "倫敦真的有一座倫敦橋，重蓋過好幾次",
    w: "Lon- don Bridge is fall- ing down, fall- ing down, fall- ing down, Lon- don Bridge is fall- ing down, my fair la- dy." });
  add({ id: "farm", n: "王老先生有塊地", e: "Old MacDonald Had a Farm", g: "sing", lv: 2, k: "G", t: "4/4", q: 126,
    m: "1 1 1 5, | 6, 6, 5,- | 3 3 2 2 | 1-- 5, | 1 1 1 5, | 6, 6, 5,- | 3 3 2 2 | 1-- 5,_ 5,_ | 1 1 1 5,_ 5,_ | 1 1 1 0 | 1_ 1_ 1 1_ 1_ 1 | 1_ 1_ 1_ 1_ 1 1 | 1 1 1 5, | 6, 6, 5,- | 3 3 2 2 | 1---",
    f: "4441 221 5544 31 4441 221 5544 311 44411 444 444444 444444 4441 221 5544 3",
    h: "1 | 4 1 | 1 5 | 1 | 1 | 4 1 | 1 5 | 1 | 1 | 1 | 1 | 1 | 1 | 4 1 | 1 5 | 1", ph: [4, 4, 4, 4],
    by: "英國、美國民歌，1917 年出版", s: "每一段多一種動物，前面學過的叫聲要從頭再叫一次" });
  add({ id: "same", n: "當我們同在一起", e: "O du lieber Augustin", g: "sing", lv: 2, k: "G", t: "3/4", q: 132,
    m: "5. 6_ 5_ 4_ | 3 1 1 | 2 5, 5, | 3 1 1 | 5. 6_ 5_ 4_ | 3 1 1 | 2 5, 5, | 1-- | 2 5, 5, | 3 1 1 | 2 5, 5, | 3 1 1 | 5. 6_ 5_ 4_ | 3 1 1 | 2 5, 5, | 1--",
    f: "4543 211 511 533 4543 211 511 4 511 533 511 533 4543 211 511 4",
    h: "1 | 1 | 5 | 1 | 1 | 1 | 5 | 1 | 5 | 1 | 5 | 1 | 1 | 1 | 5 | 1", ph: [4, 4, 4, 4],
    by: "奧地利民歌，十七世紀", s: "原本唱的是維也納一個很愛唱歌的人，名字叫奧古斯丁", new: "三拍子：蹦恰恰" });
  add({ id: "row", n: "划小船", e: "Row, Row, Row Your Boat", g: "sing", lv: 2, k: "C", t: "6/8", q: 108, rd: 2,
    m: "1. 1. | 1 2_ 3. | 3 2_ 3 4_ | 5-- | 1'_ 1'_ 1'_ 5_ 5_ 5_ | 3_ 3_ 3_ 1_ 1_ 1_ | 5 4_ 3 2_ | 1--",
    f: "11 123 3234 5 444111 333111 5432 1",
    h: "1 | 1 | 1 | 1 | 1 | 1 | 5 | 1", ph: [4, 4],
    by: "美國兒歌，歌詞 1852 年", s: "這首也可以輪唱：你彈到第三小節，第二個人再開始", new: "高音 Do",
    w: "Row, row, row your boat, Gent- ly down the stream, Mer- ri- ly, mer- ri- ly, mer- ri- ly, mer- ri- ly, Life is but a dream." });
  add({ id: "oldman", n: "一位老先生", e: "This Old Man", g: "sing", lv: 2, k: "C", t: "4/4", q: 126,
    m: "5 3 5- | 5 3 5- | 6 5 4 3 | 2 3 4 3_ 4_ | 5 1 1_ 1_ 1 | 1_ 2_ 3_ 4_ 5- | 5 2 2 4 | 3 2 1-",
    f: "424 424 5432 12323 41111 12345 5224 321",
    h: "1 | 1 | 4 1 | 5 | 1 | 1 | 5 | 5 1", ph: [4, 4],
    by: "英國兒歌，1906 年出版", s: "一邊唱一邊數數，從一數到十" });
  add({ id: "birthday", n: "生日快樂", e: "Good Morning to All", g: "sing", lv: 2, k: "F", t: "3/4", q: 104, pu: 1,
    m: "5,_. 5,= | 6, 5, 1 | 7,- 5,_. 5,= | 6, 5, 2 | 1- 5,_. 5,= | 5 3 1 | 7, 6, 4_. 4= | 3 1 2 | 1-",
    f: "11 214 311 215 411 543 2144 312 1",
    h: "1 | 1 | 5 | 5 | 1 | 1 | 4 | 1 5 | 1", ph: [2, 2, 2, 2],
    by: "希爾姊妹，1893 年", s: "本來是兩姊妹寫給幼兒園的早安歌，後來才換成生日快樂的歌詞", new: "黑鍵：降 Si" });
  add({ id: "spring", n: "春神來了", e: "Alle Vögel sind schon da", g: "sing", lv: 2, k: "C", t: "4/4", q: 116,
    m: "1. 3_ 5 1' | 6 1'_ 6_ 5- | 4. 5_ 3 1 | 2- 1- | 5 5 4 4 | 3 5_ 3_ 2- | 5 5 4 4 | 3 5_ 3_ 2- | 1. 3_ 5 1' | 6 1'_ 6_ 5- | 4. 5_ 3 1 | 2- 1-",
    f: "1235 4543 4531 21 5544 3532 5544 3532 1235 4543 4531 21",
    h: "1 | 4 1 | 4 1 | 5 1 | 1 4 | 1 5 | 1 4 | 1 5 | 1 | 4 1 | 4 1 | 5 1", ph: [4, 4, 4],
    by: "德國民歌，歌詞 1835 年", s: "德文唱的是：小鳥全都回來了，春天到了" });
  add({ id: "longago", n: "往事難忘", e: "Long, Long Ago", g: "sing", lv: 2, k: "C", t: "4/4", q: 104,
    m: "1 1_ 2_ 3 3_ 4_ | 5 6_ 5_ 3- | 5 4_ 3_ 2- | 4 3_ 2_ 1- | 1 1_ 2_ 3 3_ 4_ | 5 6_ 5_ 3- | 5 4_ 3_ 2 3_ 2_ | 1--- | 5 4_ 3_ 2 5_ 5_ | 4 3_ 2_ 1- | 5 4_ 3_ 2 5_ 5_ | 4 3_ 2_ 1- | 1 1_ 2_ 3 3_ 4_ | 5 6_ 5_ 3- | 5 4_ 3_ 2 3_ 2_ | 1---",
    f: "112312 3431 5432 4321 112312 3431 543232 1 543255 4321 543255 4321 112312 3431 543232 1",
    h: "1 | 1 | 5 | 5 1 | 1 | 1 | 5 | 1 | 5 | 5 1 | 5 | 5 1 | 1 | 1 | 5 | 1", ph: [4, 4, 4, 4],
    by: "英國人貝利，1833 年", s: "很多人學小提琴、學鋼琴，頭幾首就會遇到它",
    w: "Tell me the tales that to me were so dear, Long, long a- go, long, long a- go, Sing me the songs I de- light- ed to hear, Long, long a- go, long a- go. Now you are come, all my grief is re- moved, Let me for- get that so long you have roved, Let me be- lieve that you love as you loved, Long, long a- go, long a- go." });
  add({ id: "susanna", n: "噢！蘇珊娜", e: "Oh! Susanna", g: "sing", lv: 3, k: "F", t: "4/4", q: 132, pu: 1,
    m: "1_ 2_ | 3 5 5. 6_ | 5 3 1. 2_ | 3 3 2 1 | 2-- 1_ 2_ | 3 5 5. 6_ | 5 3 1. 2_ | 3 3 2 2 | 1--- | 4- 4- | 6 6- 6 | 5 5 3 1 | 2-- 1_ 2_ | 3 5 5. 6_ | 5 3 1. 2_ | 3 3 2 2 | 1--",
    f: "12 3445 4312 3321 212 3445 4312 3322 1 33 555 4421 212 3445 4312 3322 1",
    h: "1 | 1 | 1 | 1 | 5 | 1 | 1 | 1 5 | 1 | 4 | 4 | 1 | 5 | 1 | 1 | 1 5 | 1", ph: [4, 4, 4, 4], pp: [1, 1, 0, 1],
    by: "美國人佛斯特，1848 年", s: "佛斯特二十一歲寫的。歌裡的人背著五弦琴，要去找蘇珊娜" });
  add({ id: "yankee", n: "洋基歌", e: "Yankee Doodle", g: "sing", lv: 3, k: "G", t: "4/4", q: 138,
    m: "1 1 2 3 | 1 3 2- | 1 1 2 3 | 1- 7,- | 1 1 2 3 | 4 3 2 1 | 7, 5, 6, 7, | 1- 1- | 6,. 7,_ 6, 5, | 6, 7, 1- | 5,. 6,_ 5, 4, | 3, 4, 5,- | 6,. 7,_ 6, 5, | 6, 7, 1 6, | 5, 1 7, 2 | 1- 1-",
    f: "3345 354 3345 32 1123 4321 3123 44 2321 234 3432 123 2321 2342 1435 44",
    h: "1 | 1 5 | 1 | 1 5 | 1 | 4 | 5 | 1 | 4 | 4 1 | 1 | 1 5 | 4 | 4 | 1 5 | 1", ph: [4, 4, 4, 4],
    by: "美國歌謠，十八世紀", s: "美國獨立戰爭的時候，士兵一邊走一邊唱", new: "升 Fa，手往下移" });
  add({ id: "weasel", n: "砰！黃鼠狼跑了", e: "Pop! Goes the Weasel", g: "sing", lv: 3, k: "C", t: "6/8", q: 126,
    m: "1 1_ 2 2_ | 3_ 5_ 3_ 1 0_ | 1 1_ 2 4_ | 3. 1 0_ | 1 1_ 2 2_ | 3_ 5_ 3_ 1 0_ | 6. 2 4_ | 3. 1 0_",
    f: "1122 3531 1124 31 1122 3531 524 31",
    h: "1 5 | 1 | 1 5 | 1 | 1 5 | 1 | 4 5 | 1", ph: [4, 4],
    by: "英國歌謠，1853 年", s: "很多小丑音樂盒放的就是這首：轉啊轉，轉到 Pop!，小丑就跳出來" });
  add({ id: "newyear", n: "新年好", e: "Oh My Darling, Clementine", g: "sing", lv: 2, k: "F", t: "3/4", q: 116, pu: 1,
    m: "1_. 1= | 1 5, 3_. 3= | 3 1 1_. 3= | 5 5 4_. 3= | 2- 2_. 3= | 4 4 3_. 2= | 3 1 1_. 3= | 2 5, 7,_. 2= | 1-",
    f: "33 3153 3113 5543 223 4432 3135 4124 3",
    h: "1 | 1 | 1 | 1 | 5 | 5 | 1 | 5 | 1", ph: [4, 4],
    by: "美國民歌，1884 年", s: "旋律是美國老歌〈Clementine〉，台灣的小朋友拿來唱新年好", new: "跳一跳的附點" });

  // ---------- 聖誕節 ----------
  add({ id: "jingle", n: "聖誕鈴聲", e: "Jingle Bells", g: "xmas", lv: 2, k: "G", t: "4/4", q: 152,
    m: "3 3 3- | 3 3 3- | 3 5 1. 2_ | 3--- | 4 4 4. 4_ | 4 3 3 3_ 3_ | 3 2 2 3 | 2- 5- | 3 3 3- | 3 3 3- | 3 5 1. 2_ | 3--- | 4 4 4. 4_ | 4 3 3 3_ 3_ | 5 5 4 2 | 1---",
    f: "333 333 3512 3 4444 43333 3223 25 333 333 3512 3 4444 43333 5542 1",
    h: "1 | 1 | 1 | 1 | 4 | 1 | 2+ | 5 | 1 | 1 | 1 | 1 | 4 | 1 | 5 | 1", ph: [4, 4, 4, 4],
    by: "美國人皮爾龐特，1857 年", s: "唱的是坐雪橇出去玩，歌詞裡其實沒有提到聖誕節", new: "五根手指就能彈完",
    w: "Jin- gle bells, jin- gle bells, Jin- gle all the way! Oh, what fun it is to ride In a one- horse o- pen sleigh, hey! Jin- gle bells, jin- gle bells, Jin- gle all the way! Oh, what fun it is to ride In a one- horse o- pen sleigh!" });
  add({ id: "reindeer", n: "屋頂上的馴鹿", e: "Up on the Housetop", g: "xmas", lv: 2, k: "C", t: "4/4", q: 144,
    m: "5 5_ 6_ 5 3_ 2_ | 1 3 5- | 6 6 5 3 | 2 5 5- | 5 5_ 6_ 5 3_ 2_ | 1 3 5- | 6 6_ 6_ 5_ 5_ 3 | 2 5 1- | 4 4 6- | 5 5_ 5_ 3- | 2 4 4- | 3 5_ 5_ 1- | 5 5_ 6_ 5 3 | 4 5 6- | 5 5_ 6_ 5 3_ 3_ | 2 5 1-",
    f: "112132 135 5542 144 112132 135 555443 251 335 4442 133 2441 44542 345 445433 251",
    h: "1 | 1 | 4 1 | 5 | 1 | 1 | 4 1 | 5 1 | 4 | 1 | 5 | 1 | 1 | 4 | 1 | 5 1", ph: [4, 4, 4, 4],
    by: "美國人漢比，1864 年", s: "馴鹿停在屋頂上，聖誕老公公從煙囪溜下去。這是最早唱聖誕老公公的歌之一" });
  add({ id: "nicholas", n: "快樂的聖誕老公公", e: "Jolly Old Saint Nicholas", g: "xmas", lv: 1, k: "G", t: "4/4", q: 126,
    m: "3 3 3 3 | 2 2 2- | 1 1 1 1 | 3--- | 6, 6, 6, 6, | 5, 5, 1- | 2 1 2 3 | 2--- | 3 3 3 3 | 2 2 2- | 1 1 1 1 | 3--- | 6, 6, 6, 6, | 5, 5, 1- | 2 1 2 3 | 1---",
    f: "3333 222 1111 3 2222 113 4345 4 3333 222 1111 3 2222 113 4345 3",
    h: "1 | 5 | 6 | 1 | 4 | 1 | 5 | 5 | 1 | 5 | 6 | 1 | 4 | 1 | 5 | 1", ph: [4, 4, 4, 4],
    by: "美國歌曲，1874 年", s: "小朋友靠在聖誕老公公耳朵旁邊，小聲說自己想要什麼" });
  add({ id: "tannenbaum", n: "聖誕樹", e: "O Tannenbaum", g: "xmas", lv: 3, k: "F", t: "3/4", q: 108, pu: 0.5,
    m: "5,_ | 1_. 1= 1. 2_ | 3_. 3= 3. 3_ | 2_ 3_ 4 7, | 2 1 0_ 5_ | 5_ 3_ 6. 5_ | 5_ 4_ 4. 4_ | 4_ 2_ 5. 4_ | 4_ 3_ 3 0_ 5,_ | 1_. 1= 1. 2_ | 3_. 3= 3. 3_ | 2_ 3_ 4 7, | 2 1 0_",
    f: "1 2223 4444 3451 324 4254 4333 3143 3221 2223 4444 3451 32",
    h: "1 | 1 | 1 | 5 | 5:1 1:2 | 1:1 4:2 | 5 | 5 | 1 | 1 | 1 | 5 | 5:1 1:2", ph: [4, 4, 4],
    by: "德國歌曲，1824 年", s: "唱的是樅樹：夏天是綠的，冬天下雪也是綠的",
    w: "O Tan- nen- baum, o Tan- nen- baum, wie treu sind dei- ne Blät- ter! Du grünst nicht nur zur Som- mer- zeit, nein, auch im Win- ter, wenn es schneit. O Tan- nen- baum, o Tan- nen- baum, wie treu sind dei- ne Blät- ter!" });
  add({ id: "deck", n: "佈置聖誕節", e: "Deck the Hall", g: "xmas", lv: 3, k: "F", t: "4/4", q: 144,
    m: "5. 4_ 3 2 | 1 2 3 1 | 2_ 3_ 4_ 2_ 3. 2_ | 1 7, 1- | 5. 4_ 3 2 | 1 2 3 1 | 2_ 3_ 4_ 2_ 3. 2_ | 1 7, 1- | 2. 3_ 4 2 | 3. 4_ 5 2 | 3_ 4_ 5 6_ 7_ 1' | 7 6 5- | 5. 4_ 3 2 | 1 2 3 1 | 6_ 6_ 6_ 6_ 5. 4_ | 3 2 1-",
    f: "5432 1231 234243 212 5432 1231 234243 212 1231 2341 231234 321 5432 1231 555543 212",
    h: "1 | 1 | 5 1 | 5 1 | 1 | 1 | 5 1 | 5 1 | 5 | 1 5 | 1 4 | 5 | 1 | 1 | 4 1 | 5 1", ph: [4, 4, 4, 4],
    by: "威爾斯民歌，1794 年出版", s: "本來是威爾斯的跨年歌。fa la la 那幾句，以前是給豎琴彈的" });
  add({ id: "silent", n: "平安夜", e: "Stille Nacht", g: "xmas", lv: 3, k: "C", t: "3/4", q: 84,
    m: "5. 6_ 5 | 3-- | 5. 6_ 5 | 3-- | 2'- 2' | 7-- | 1'- 1' | 5-- | 6- 6 | 1'. 7_ 6 | 5. 6_ 5 | 3-- | 6- 6 | 1'. 7_ 6 | 5. 6_ 5 | 3-- | 2'- 2' | 4'. 2'_ 7 | 1'-- | 3'-- | 1' 5 3 | 5. 4_ 2 | 1--~ | 1--",
    f: "343 1 343 1 55 3 44 1 33 543 232 1 33 543 232 1 33 531 2 4 413 542 1",
    h: "1 | 1 | 1 | 1 | 5 | 5 | 1 | 1 | 4 | 4 | 1 | 1 | 4 | 4 | 1 | 1 | 5 | 5 | 1 | 1 | 1 | 5 | 1 | 1", ph: [4, 4, 4, 4, 4, 4],
    by: "奧地利人格魯伯，1818 年", s: "1818 年的聖誕夜，在奧地利一間小教堂第一次唱。那天的伴奏是一把吉他" });
  add({ id: "world", n: "普世歡騰", e: "Joy to the World", g: "xmas", lv: 4, k: "D", t: "2/4", q: 84,
    m: "1' 7_. 6= | 5. 4_ | 3 2 | 1. 5_ | 6. 6_ | 7. 7_ | 1'. 1'_ | 1'_ 7_ 6_ 5_ | 5_. 4= 3_ 1'_ | 1'_ 7_ 6_ 5_ | 5_. 4= 3_ 3_ | 3_ 3_ 3_ 3= 4= | 5. 4= 3= | 2_ 2_ 2_ 2= 3= | 4. 3= 2= | 1_ 1' 6_ | 5_. 4= 3_ 4_ | 3 2 | 1-",
    f: "543 21 32 12 33 44 55 5432 2125 5432 2123 33334 543 22223 432 153 2134 32 1",
    h: "1 | 1 | 1 5 | 1 | 4 | 5 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 5 | 5 | 1 4 | 1 | 1 5 | 1", ph: [4, 4, 4, 4, 3],
    by: "美國人梅森，1836 年", s: "開頭就是一整條音階：從高音 Do 一路走到低音 Do", new: "兩個升記號" });

  // ---------- 慢慢的 ----------
  add({ id: "farewell", n: "送別", e: "Dreaming of Home and Mother", g: "slow", lv: 3, k: "F", t: "4/4", q: 84,
    m: "5 3_ 5_ 1'- | 6 1' 5- | 5 1_ 2_ 3 2_ 1_ | 2--- | 5 3_ 5_ 1'. 7_ | 6 1' 5- | 5 2_ 3_ 4. 7,_ | 1--- | 6 1' 1'- | 7 6_ 7_ 1'- | 6_ 7_ 1'_ 6_ 6_ 5_ 3_ 1_ | 2--- | 5 3_ 5_ 1'. 7_ | 6 1' 5- | 5 2_ 3_ 4. 7,_ | 1---",
    f: "2125 352 512321 2 21254 352 52341 2 355 4345 34535431 2 21254 352 52341 2",
    h: "1 | 4 1 | 1 | 5 | 1 | 4 1 | 5 | 1 | 4 | 5 1 | 4 1 | 5 | 1 | 4 1 | 5 | 1", ph: [4, 4, 4, 4],
    by: "曲：美國人奧德威，1868 年；詞：李叔同，1915 年", s: "旋律是美國人寫的，李叔同填上中文的詞",
    w: "長 亭 _ 外 古 道 邊 芳 草 _ 碧 連 _ 天 晚 風 拂 柳 _ 笛 聲 殘 夕 陽 _ 山 外 山 天 之 涯 地 之 _ 角 知 _ 交 _ 半 _ 零 _ 落 一 觚 濁 酒 _ 盡 餘 歡 今 宵 _ 別 夢 寒" });
  add({ id: "largo", n: "念故鄉", e: "Largo, “From the New World”", g: "slow", lv: 3, k: "C", t: "4/4", q: 66,
    m: "3_. 5= 5 3_. 2= 1 | 2_. 3= 5_. 3= 2- | 3_. 5= 5 3_. 2= 1 | 2_ 3_ 2_. 1= 1- | 6_. 1'= 1' 7_ 5_ 6 | 6_ 1'_ 7_ 5_ 6- | 6_. 1'= 1' 7_ 5_ 6 | 6_ 1'_ 7_ 5_ 6- | 3_. 5= 5 3_ 2_ 1 | 2_. 3= 5_. 3= 2- | 3_. 5= 5 1'_. 2'= 3' | 2'_. 1'= 2'_ 6_ 1'-",
    f: "355321 23532 355321 23211 355423 35423 355423 35423 355321 23532 351345 43413",
    h: "1 | 5 | 1 | 5 1 | 4 6 | 4 6 | 4 6 | 4 6 | 1 | 5 | 1 | 4 1", ph: [4, 4, 4],
    by: "捷克人德弗札克，1893 年", s: "德弗札克住在美國的時候寫的《新世界》交響曲。慢板這一段，後來被填上詞，變成〈念故鄉〉", new: "四分之一拍" });
  add({ id: "auld", n: "驪歌", e: "Auld Lang Syne", g: "slow", lv: 2, k: "F", t: "4/4", q: 96, pu: 1,
    m: "5, | 1. 1_ 1 3 | 2. 1_ 2 3 | 1. 1_ 3 5 | 6-- 6 | 5. 3_ 3 1 | 2. 1_ 2 3 | 1. 6,_ 6, 5, | 1-- 6 | 5. 3_ 3 1 | 2. 1_ 2 6 | 5. 3_ 3 5 | 6-- 6 | 5. 3_ 3 1 | 2. 1_ 2 3 | 1. 6,_ 6, 5, | 1--",
    f: "1 3335 4345 3124 55 4231 2123 1221 45 4231 2125 4224 55 4231 2123 1221 4",
    h: "1 | 1 | 5 | 1 | 4 | 1 | 5 | 4 5 | 1 | 1 | 5 | 1 | 4 | 1 | 5 | 4 5 | 1", ph: [4, 4, 4, 4],
    by: "蘇格蘭民歌，1799 年出版", s: "台灣在畢業典禮唱，很多國家在跨年的最後一刻唱", new: "只有五個音",
    w: "Should auld ac- quaint- ance be for- got, And ne- ver brought to mind? Should auld ac- quaint- ance be for- got, And auld _ lang _ syne? For auld _ lang _ syne, my dear, For auld _ lang _ syne, We’ll tak a cup o’ kind- ness yet, For auld _ lang _ syne." });
  add({ id: "dragonfly", n: "紅蜻蜓", e: "赤とんぼ", g: "slow", lv: 2, k: "F", t: "3/4", q: 66,
    m: "5,_ 1_ 1. 2_ | 3_ 5_ 1'_ 6_ 5 | 6_ 1_ 1 2 | 3- 0 | 3_ 6_ 5. 6_ | 1'_ 6_ 5_ 6_ 5_ 3_ | 5_ 3_ 1_ 3_ 2_ 1_ | 1- 0",
    f: "1223 12532 5112 3 1323 532321 531321 1",
    h: "1 | 1 | 4:1 1:2 | 1 | 4:1 1:2 | 4:1 1:2 | 1 5 | 1", ph: [4, 4],
    by: "日本人山田耕筰，1927 年", s: "傍晚的天是紅的，想起小時候在大人背上看到的紅蜻蜓。整首只用五個音" });
  add({ id: "jasmine", n: "茉莉花", e: "Mo Li Hua", g: "slow", lv: 3, k: "F", t: "4/4", q: 88,
    m: "3 3_ 5_ 6_ 1'_ 1'_ 6_ | 5 5_ 6_ 5- | 3 3_ 5_ 6_ 1'_ 1'_ 6_ | 5 5_ 6_ 5- | 5 5 5 3_ 5_ | 6 6 5- | 3 2_ 3_ 5 3_ 2_ | 1 1_ 2_ 1- | 3_ 2_ 1_ 3_ 2. 3_ | 5 6_ 1'_ 5- | 2 3_ 5_ 2_ 3_ 1_ 6,_ | 5,- 6, 1 | 2. 3_ 1_ 2_ 1_ 6,_ | 5,---",
    f: "1123553 2232 1123553 2232 22212 332 323532 1121 321323 1241 2352312 124 231212 1",
    h: "1 4 | 1 | 1 4 | 1 | 1 | 4 1 | 1 | 1 | 1 5 | 1 | 5 6 | 1 4 | 5 6 | 1", ph: [4, 4, 4, 2],
    by: "江蘇民歌，十八世紀", s: "義大利的普契尼把它寫進歌劇《杜蘭朵》，全世界都聽過這首歌" });
  add({ id: "sakura", n: "櫻花", e: "さくらさくら", g: "slow", lv: 2, k: "C", t: "4/4", q: 80, mi: 1,
    m: "6 6 7- | 6 6 7- | 6 7 1' 7 | 6 7_ 6_ 4- | 3 1 3 4 | 3 3_ 1_ 7,- | 6 7 1' 7 | 6 7_ 6_ 4- | 3 1 3 4 | 3 3_ 1_ 7,- | 6 6 7- | 6 6 7- | 3 4 7_ 6_ 4 | 3---",
    f: "334 334 3454 3431 4245 4421 3454 3431 4245 4421 334 334 12542 1",
    h: "6 | 6 | 6 | 4 | 6 | 3 | 6 | 4 | 6 | 3 | 6 | 6 | 4 | 3", ph: [2, 4, 4, 4],
    by: "日本民歌，1888 年出版", s: "日本的老歌喜歡用這五個音，聽起來有一點點難過，又很漂亮" });
  add({ id: "grace", n: "奇異恩典", e: "Amazing Grace", g: "slow", lv: 2, k: "G", t: "3/4", q: 80, pu: 1,
    m: "5, | 1- 3_ 1_ | 3- 2 | 1- 6, | 5,- 5, | 1- 3_ 1_ | 3- 2 | 5--~ | 5- 3 | 5- 3_ 1_ | 3- 2 | 1- 6, | 5,- 5, | 1- 3_ 1_ | 3- 2 | 1--~ | 1-",
    f: "1 353 54 32 11 242 43 5 3 531 32 12 11 353 54 3",
    h: "1 | 1 | 1 | 4 | 1 | 1 | 1 | 5 | 5 | 1 | 1 | 4 | 1 | 1 | 5 | 1 | 1", ph: [4, 4, 4, 4],
    by: "美國老歌，1835 年", s: "蘇格蘭風笛最常吹的一首",
    w: "A- maz- ing _ grace! how sweet the sound, That saved a _ wretch like me! I once was _ lost, but now am found, Was blind, but _ now I see." });
  add({ id: "lullaby", n: "搖籃曲", e: "Wiegenlied", g: "slow", lv: 3, k: "F", t: "3/4", q: 80, pu: 1,
    m: "3_ 3_ | 5. 3_ 3 | 5- 3_ 5_ | 1' 7. 6_ | 6 5 2_ 3_ | 4 2 2_ 3_ | 4- 2_ 4_ | 7_ 6_ 5 7 | 1'- 1_ 1_ | 1'- 6_ 4_ | 5- 3_ 1_ | 4 5 6 | 5- 1_ 1_ | 1'- 6_ 4_ | 5- 3_ 1_ | 4 3 2 | 1-",
    f: "11 211 212 543 3212 3112 312 4324 511 542 421 345 411 542 421 432 1",
    h: "1 | 1 | 1 | 1 | 1 | 5 | 5 | 5 | 1 | 4 | 1 | 5 | 1 | 4 | 1 | 5 | 1", ph: [4, 4, 4, 4],
    by: "德國人布拉姆斯，1868 年", s: "布拉姆斯的朋友剛生了寶寶，他寫了這首歌送給她" });

  // ---------- 有名的鋼琴曲（簡單版） ----------
  add({ id: "surprise", n: "驚愕交響曲", e: "Symphony No. 94 “Surprise”", g: "famous", lv: 3, k: "C", t: "2/4", q: 76, bang: 16,
    m: "1_ 1_ 3_ 3_ | 5_ 5_ 3 | 4_ 4_ 2_ 2_ | 7,_ 7,_ 5, | 1_ 1_ 3_ 3_ | 5_ 5_ 3 | 1'_ 1'_ #4_ #4_ | 5 0 | 1_ 1_ 3_ 3_ | 5_ 5_ 3 | 4_ 4_ 2_ 2_ | 7,_ 7,_ 5, | 1_ 1_ 3_ 3_ | 5_ 5_ 3 | 1'_ 1'_ #4_ #4_ | [5,7,2'] 0",
    f: "1133 553 5533 221 4411 331 5522 3 1133 553 5533 221 4411 331 5522 5",
    h: "1 | 1 | 5 | 5 | 1 | 1 | 2+ | 5 | 1 | 1 | 5 | 5 | 1 | 1 | 2+ | 5", ph: [4, 4, 4, 4],
    by: "奧地利人海頓，1791 年", s: "一直很小聲、很小聲，最後突然一個很大聲的和弦。據說是要嚇醒打瞌睡的人", new: "升 Fa" });
  add({ id: "canon", n: "卡農", e: "Canon in D", g: "famous", lv: 4, k: "D", t: "4/4", q: 72,
    m: "3'- 2'- | 1'- 7- | 6- 5- | 6- 7- | 1'- 7- | 6- 5- | 4- 3- | 4- 2- | 1 3 5 4 | 3 1 3 2 | 1 6, 1 5 | 4 6 5 4 | 3'- 2'- | 1'- 7- | 6- 5- | 6 5 4 2 | 1---",
    l: "1,- 5,,- | 6,,- 3,,- | 4,,- 1,- | 4,,- 5,,- | 1,- 5,,- | 6,,- 3,,- | 4,,- 1,- | 4,,- 5,,- | 1,- 5,,- | 6,,- 3,,- | 4,,- 1,- | 4,,- 5,,- | 1,- 5,,- | 6,,- 3,,- | 4,,- 1,- | 4,,- 5,,- | 1,---",
    f: "54 32 12 12 54 32 13 42 1354 3132 1214 3543 54 32 12 5432 1",
    h: "1 5 | 6 3 | 4 1 | 4 5 | 1 5 | 6 3 | 4 1 | 4 5 | 1 5 | 6 3 | 4 1 | 4 5 | 1 5 | 6 3 | 4 1 | 4 5 | 1", ph: [4, 4, 4, 5],
    by: "德國人帕海貝爾，約 1680 年", s: "卡農就是輪唱：三把小提琴拉一樣的旋律，一個比一個晚進來。左手那八個音從頭到尾一直重複" });
  add({ id: "sleeves", n: "綠袖子", e: "Greensleeves", g: "famous", lv: 4, k: "C", up: 1, t: "6/8", q: 96, pu: 0.5, mi: 1,
    m: "6,_ | 1 2_ 3_. 4= 3_ | 2 7,_ 5,_. 6,= 7,_ | 1 6,_ 6,_. #5,= 6,_ | 7, #5,_ 3, 6,_ | 1 2_ 3_. 4= 3_ | 2 7,_ 5,_. 6,= 7,_ | 1_. 7,= 6,_ #5,_. #4,= #5,_ | 6,. 6, 0_ | 5. 5_. #4= 3_ | 2 7,_ 5,_. 6,= 7,_ | 1 6,_ 6,_. #5,= 6,_ | 7, #5,_ 3, 0_ | 5. 5_. #4= 3_ | 2 7,_ 5,_. 6,= 7,_ | 1_. 7,= 6,_ #5,_. #4,= #5,_ | 6,. 6,",
    f: "1 23454 31234 53323 4211 23454 31234 543212 33 5543 21234 53323 421 5543 21234 543212 33",
    h: "6 | 6 | 5 | 6 | 3+ | 6 | 5 | 6 3+ | 6 | 1 | 5 | 6 | 3+ | 1 | 5 | 6 3+ | 6", ph: [4, 4, 4, 4], pp: [0.5, 0.5, 0, 0],
    by: "英國民歌，十六世紀", s: "四百多年前的英國歌，那時候的人用魯特琴彈它", new: "小調" });
  add({ id: "hero", n: "頒獎音樂", e: "See, the Conquering Hero Comes", g: "famous", lv: 3, k: "G", t: "4/4", q: 112,
    m: "5- 3. 4_ | 5- 1- | 2_ 3_ 4_ 5_ 4 3 | 2--- | 3_ 4_ 5_ 6_ 5 5 | 1'- 5- | 4 3 2. 1_ | 1---",
    f: "534 51 234543 2 123433 51 4321 1",
    h: "1 | 1 | 5 | 5 | 1 | 1 | 5 | 1", ph: [4, 4],
    by: "韓德爾，1747 年", s: "台灣的頒獎典禮常放這一首。韓德爾寫的是迎接打勝仗回來的英雄" });
  add({ id: "minuet", n: "G 大調小步舞曲", e: "Menuet in G", g: "famous", lv: 5, k: "G", t: "3/4", q: 116,
    m: "5 1_ 2_ 3_ 4_ | 5 1 1 | 6 4_ 5_ 6_ 7_ | 1' 1 1 | 4 5_ 4_ 3_ 2_ | 3 4_ 3_ 2_ 1_ | 7, 1_ 2_ 3_ 1_ | 2-- | 5 1_ 2_ 3_ 4_ | 5 1 1 | 6 4_ 5_ 6_ 7_ | 1' 1 1 | 4 5_ 4_ 3_ 2_ | 3 4_ 3_ 2_ 1_ | 2 3_ 2_ 1_ 7,_ | 1--",
    l: "1,- 2, | 3,-- | 4,-- | 3,-- | 2,-- | 1,-- | 5, 3, 1, | 5, 5,,_ 4,_ 3,_ 2,_ | 3,- 2, | 1, 3, 1, | 4,-- | 3, 4,_ 3,_ 2,_ 1,_ | 2,- 7,, | 1,- 3, | 4, 5, 5,, | 1,- 1,,",
    f: "51234 511 31234 511 45432 34321 23453 4 51234 511 31234 511 45432 34321 23212 3",
    h: "1 | 1 | 4 | 1 | 5 | 1 | 5 | 5 | 1 | 1 | 4 | 1 | 5 | 1 | 5 | 1", ph: [4, 4, 4, 4],
    by: "德國人佩措爾德，1725 年", s: "以前大家都以為是巴哈寫的，後來才發現是另一位作曲家佩措爾德" });
  add({ id: "elise", n: "給愛麗絲", e: "Für Elise", g: "famous", lv: 5, k: "C", t: "3/8", q: 60, pu: 0.5, mi: 1,
    m: "3'= #2'= | 3'= #2'= 3'= 7= 2'= 1'= | 6_ 0= 1= 3= 6= | 7_ 0= 3= #5= 7= | 1'_ 0= 3= 3'= #2'= | 3'= #2'= 3'= 7= 2'= 1'= | 6_ 0= 1= 3= 6= | 7_ 0= 3= 1'= 7= | 6_ 0= 7= 1'= 2'= | 3'_. 5= 4'= 3'= | 2'_. 4= 3'= 2'= | 1'_. 3= 2'= 1'= | 7 3'= #2'= | 3'= #2'= 3'= 7= 2'= 1'= | 6_ 0= 1= 3= 6= | 7_ 0= 3= #5= 7= | 1'_ 0= 3= 3'= #2'= | 3'= #2'= 3'= 7= 2'= 1'= | 6_ 0= 1= 3= 6= | 7_ 0= 3= 1'= 7= | 6",
    l: "0_ | 0. | 6,,= 3,= 6,= 0= 0_ | 3,,= 3,= #5,= 0= 0_ | 6,,= 3,= 6,= 0= 0_ | 0. | 6,,= 3,= 6,= 0= 0_ | 3,,= 3,= #5,= 0= 0_ | 6,,= 3,= 6,= 0= 0_ | 1,= 5,= 1= 0= 0_ | 5,,= 5,= 7,= 0= 0_ | 6,,= 3,= 6,= 0= 0_ | 3,,= 3,= 3= 0= 0_ | 0. | 6,,= 3,= 6,= 0= 0_ | 3,,= 3,= #5,= 0= 0_ | 6,,= 3,= 6,= 0= 0_ | 0. | 6,,= 3,= 6,= 0= 0_ | 3,,= 3,= #5,= 0= 0_ | 6,,",
    f: "54 545243 1124 5124 5154 545243 1124 5154 3123 4154 3154 3154 354 545243 1124 5124 5154 545243 1124 5154 3",
    h: "6 | 6 | 6 | 3+ | 6 | 6 | 6 | 3+ | 6 | 1 | 5 | 6 | 3+ | 6 | 6 | 3+ | 6 | 6 | 6 | 3+ | 6", ph: [4, 4, 4, 4, 4], pp: [0.5, 0.5, 0.75, 0.5, 0.5],
    by: "貝多芬，1810 年", s: "台灣的垃圾車也放這一首：聽到就知道要倒垃圾了", new: "十六分音符、黑鍵" });

  // ---------- 空靈鼓小品（自己寫的；只用 1 2 3 5 6 五個音，八音五聲的小鼓也能敲） ----------
  add({ id: "breath", n: "呼吸", e: "Breathing", g: "drum", only: "drum", lv: 1, k: "C", t: "4/4", q: 60,
    m: "1 2 3 5 | 6--- | 5 3 2 1 | 6,--- | 1 2 3 5 | 1'--- | 6 5 3 2 | 1---",
    h: "1 | 6 | 1 | 6 | 1 | 1 | 5 | 1", ph: [2, 2, 2, 2],
    by: "Learning Studio 寫的", s: "往上敲的時候慢慢吸氣，往下敲的時候慢慢吐氣。睡覺前、有點緊張的時候敲一遍" });
  add({ id: "rain", n: "雨滴", e: "Raindrops", g: "drum", only: "drum", lv: 1, k: "C", t: "4/4", q: 84,
    m: "3 5 3 5 | 6 5 3- | 2 3 2 3 | 5 3 2- | 3 5 3 5 | 6 1' 5- | 3 2 3 5 | 2--- | 1'_ 6_ 5_ 3_ 5- | 6_ 5_ 3_ 2_ 3- | 5_ 3_ 2_ 1_ 2- | 3_ 2_ 1_ 6,_ [5,,2]- | 3 5 3 5 | 6 1' 5- | 3 2 3 2 | [5,,1]---",
    h: "1 | 6 | 5 | 5 | 1 | 4 1 | 1 | 5 | 1 | 6 | 5 | 6 5 | 1 | 4 1 | 5 | 1", ph: [4, 4, 4, 4],
    by: "Learning Studio 寫的", s: "一開始是屋簷的水滴，左右手輪流敲。中間雨變大了，要敲快一點" });
  add({ id: "firefly", n: "螢火蟲", e: "Fireflies", g: "drum", only: "drum", lv: 2, k: "C", t: "4/4", q: 100,
    m: "[1,5] 0 3 0 | 5 0 6 0 | 1' 6 5 3 | 2--- | [6,,3] 0 2 0 | 3 0 5 0 | 3 2 1 6, | 5,--- | [1,5] 0 3 0 | 5 0 6 0 | 1' 6 5 6 | 1'--- | 6 5 3 5 | 2 3 1 6, | [5,,2] 3 2- | 1---",
    h: "1 | 4 | 1 | 5 | 6 | 1 | 5 | 5 | 1 | 4 | 1 | 1 | 4 | 5 | 5 | 1", ph: [4, 4, 4, 4],
    by: "Learning Studio 寫的", s: "敲一下是亮，休息一拍是暗。休息的時候不要急，讓聲音自己慢慢變小" });
  add({ id: "ripple", n: "水波", e: "Ripples", g: "drum", only: "drum", lv: 3, k: "C", t: "6/8", q: 96,
    m: "5,_ 1_ 3_ 5_ 3_ 1_ | 6,_ 1_ 3_ 6_ 3_ 1_ | 1_ 3_ 5_ 1'_ 5_ 3_ | 5,_ 2_ 5_ 6_ 5_ 2_ | 5,_ 1_ 3_ 5_ 3_ 1_ | 6,_ 1_ 3_ 6_ 3_ 1_ | 5,_ 2_ 3_ 5_ 3_ 2_ | 1_ 3_ 5_ 1'. | 1'_ 6_ 5_ 3. | 6_ 5_ 3_ 2. | 5_ 3_ 2_ 1. | 2_ 1_ 6,_ 5,. | 5,_ 1_ 3_ 5_ 3_ 1_ | 6,_ 1_ 3_ 6_ 3_ 1_ | 5,_ 2_ 3_ 5_ 3_ 2_ | [1,5]--",
    h: "1 | 6 | 1 | 5 | 1 | 6 | 5 | 1 | 1 | 6 | 1 | 5 | 1 | 6 | 5 | 1", ph: [4, 4, 4, 4],
    by: "Learning Studio 寫的", s: "丟一顆小石頭到水裡，一圈一圈往外跑。兩隻手輪流，不要停" });
  add({ id: "stars", n: "星空", e: "Night Sky", g: "drum", only: "drum", lv: 2, k: "C", t: "4/4", q: 66,
    m: "[1,5]-- 6 | 1'--- | [6,,3]-- 5 | 6--- | [5,,2]-- 3 | 5--- | [6,,3] 2 1 6, | 5,--- | [1,5]-- 6 | 1'-- 6 | [6,,5]-- 3 | 2--- | [1,3]- 5- | 6- 3- | [5,,2]- 3- | [1,5]---",
    h: "1 | 1 | 6 | 6 | 5 | 1 | 6 | 5 | 1 | 1 | 6 | 5 | 1 | 6 | 5 | 1", ph: [4, 4, 4, 4],
    by: "Learning Studio 寫的", s: "兩個音一起敲：左手敲低音，右手敲高音。敲完聽一聽，聲音散掉再敲下一個", new: "兩手一起" });

  g.MusicSongs = S;
  if (typeof module !== "undefined" && module.exports) module.exports = S;
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/theory.js ---- */
(function (g) {
  "use strict";
  // 音樂課：把寫成文字的旋律變成音符（2026-12-31）。這裡不碰畫面、不發聲，測試直接用。
  // 一拍 = 一個四分音符 = 1；十六分音符 = 0.25
  const SCALE = [0, 2, 4, 5, 7, 9, 11]; // Do 到 Si 離 Do 幾個半音
  const LETTER = "CDEFGAB";
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
  const SOL = ["", "Do", "Re", "Mi", "Fa", "Sol", "La", "Si"];
  // 固定唱名：C 永遠是 Do（學鋼琴的人這樣唱）。簡譜的 1 是「這首歌的 Do」，兩種不一樣
  const FIX = { C: "Do", D: "Re", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };
  const ZH = ["", "ㄉㄡ", "ㄖㄨㄟ", "ㄇㄧ", "ㄈㄚ", "ㄙㄡ", "ㄌㄚ", "ㄒㄧ"];
  // 每一個調：Do 是哪個音（中央那一組）、有幾個升降記號（正的是升、負的是降）
  const KEY = { C: { do: 60, sig: 0 }, G: { do: 67, sig: 1 }, D: { do: 62, sig: 2 }, F: { do: 65, sig: -1 }, A: { do: 69, sig: 3 }, Bb: { do: 70, sig: -2 }, Eb: { do: 63, sig: -3 }, E: { do: 64, sig: 4 } };
  const SHARPS = "FCGDAEB",
    FLATS = "BEADGCF";
  const sigOf = (key) => { const n = KEY[key].sig, m = {}; for (let i = 0; i < Math.abs(n); i++) m[n > 0 ? SHARPS[i] : FLATS[i]] = n > 0 ? 1 : -1; return m; };
  const round = (v) => Math.round(v * 1e6) / 1e6;

  // 一個音的寫法：[#b]數字[,'…][_=][-…][.][~]，或 [音,音]…
  const HEAD = /^([#b]?)([0-7])([,']*)$/;
  function pitch(text) {
    const q = HEAD.exec(text);
    if (!q) throw Error("看不懂的音：" + text);
    return { acc: q[1] === "#" ? 1 : q[1] === "b" ? -1 : 0, deg: Number(q[2]), oct: [...q[3]].reduce((a, c) => a + (c === "'" ? 1 : -1), 0) };
  }
  function token(text) {
    let t = text, tie = false, on = false, off = false;
    if (t.startsWith("(")) (on = true), (t = t.slice(1));
    if (t.endsWith(")")) (off = true), (t = t.slice(0, -1));
    if (t.endsWith("~")) (tie = true), (t = t.slice(0, -1));
    const q = /^(\[[^\]]+\]|[#b]?[0-7][,']*)([_=]?)(-*)(\.?)$/.exec(t);
    if (!q) throw Error("看不懂的音：" + text);
    let d = q[2] === "_" ? 0.5 : q[2] === "=" ? 0.25 : 1;
    d += q[3].length;
    if (q[4]) d *= 1.5;
    const ps = q[1][0] === "[" ? q[1].slice(1, -1).split(/,(?=[#b]?[1-7])/).map(pitch) : [pitch(q[1])];
    return { dur: d, dot: Boolean(q[4]), rest: ps[0].deg === 0, ps: ps[0].deg === 0 ? [] : ps, tie, on, off };
  }
  // 半音數（從中央那一組的 Do 算起）
  const semi = (p) => SCALE[p.deg - 1] + 12 * p.oct + p.acc;
  // 一整段：每一小節裡有哪些音、第幾拍開始
  function line(text) {
    const bars = text.split("|").map((b) => b.trim().split(/\s+/).filter(Boolean).map(token));
    let at = 0;
    const notes = [];
    const out = bars.map((list, i) => {
      const from = at, a = notes.length;
      for (const n of list) { notes.push({ ...n, at: round(at), bar: i, i: notes.length }); at = round(at + n.dur); }
      return { i, at: round(from), len: round(at - from), notes: [a, notes.length] };
    });
    notes.forEach((n, i) => { if (n.tie && notes[i + 1]) notes[i + 1].held = true; }); // held：接著上一個音，不用再按一次
    return { bars: out, notes, len: at };
  }
  const beatsOf = (t) => { const [a, b] = t.split("/").map(Number); return (a * 4) / b; };

  // ---------- 和弦配左手 ----------
  // 和弦的寫法：級數（1 4 5…），5 是大三和弦，加 + 變成大三和弦（3+、2+）
  const CHORD = { 1: [0, 4, 7], 2: [2, 5, 9], 3: [4, 7, 11], 4: [5, 9, 12], 5: [7, 11, 14], 6: [9, 12, 16], "2+": [2, 6, 9], "3+": [4, 8, 11], "6+": [9, 13, 16] };
  const chordName = (c, key) => {
    const n = Number(c[0]), root = (KEY[key].do + SCALE[n - 1]) % 12, flat = KEY[key].sig < 0;
    const name = (flat ? ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"] : ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"])[root];
    return name + (c.endsWith("+") || n === 1 || n === 4 || n === 5 ? "" : "m");
  };
  // 一小節一格；一格兩個和弦：偶數拍對半分，三拍子是前兩拍、後一拍；「5:1 1:2」是自己寫幾拍
  const chords = (h, bars, bar) => h.split("|").map((x, i) => {
    const list = x.trim().split(/\s+/).map((c) => c.split(":")), b = bars[i], out = [];
    let at = 0;
    list.forEach(([c, n], k) => {
      const want = n ? Number(n) : list.length === 1 ? b.len : list.length === 2 && bar === 3 ? (k ? 1 : 2) : bar / list.length;
      const len = Math.min(k === list.length - 1 ? b.len : want, b.len - at);
      if (len > 1e-6) out.push({ c, at: round(b.at + at), len: round(len) });
      at = round(at + len);
    });
    return out;
  });
  // 左手的和弦：三個音疊得最緊的三種排法，放在 lo 到 hi 中間
  function voicings(tones, lo, hi) {
    const pcs = tones.map((t) => ((t % 12) + 12) % 12), out = [];
    for (let base = lo; base <= hi; base++) {
      const k = pcs.indexOf(base % 12);
      if (k < 0) continue;
      const v = [base];
      for (let i = 1; i < 3; i++) { let n = v[i - 1] + 1; while (n % 12 !== pcs[(k + i) % 3]) n++; v.push(n); }
      if (v[2] <= hi) out.push(v);
    }
    return out;
  }
  // 左手的家：主和弦（Do Mi Sol）放在哪裡。盡量高一點，可是要在右手最低的音下面
  function home(song) {
    const key = { do: KEY[song.k].do + 12 * (song.up || 0) }, low = Math.min(...song.line.notes.filter((n) => !n.rest).map((n) => key.do + Math.min(...n.ps.map(semi)))), tones = CHORD[song.mi ? 6 : 1].map((t) => t + key.do);
    let v = tones.slice();
    while (v[0] > 55 || v[2] > 60 || v[2] >= low) v = v.map((n) => n - 12);
    if (v[0] < 40) v = v.map((n) => n + 12);
    return v;
  }
  // how：one 一個長音、chord 和弦、roll 分解和弦。每個和弦都放在離「家」最近的地方，所以同一個和弦永遠是同三個鍵
  function left(song, how) {
    const L = song.line, key = { do: KEY[song.k].do + 12 * (song.up || 0) }, bar = song.beats, list = chords(song.h, L.bars, bar).flat(), out = [];
    const six = song.t === "6/8", three = bar === 3 && !six, short = bar <= 1.5, h0 = home(song), memo = new Map();
    const put = (c) => {
      if (!memo.has(c)) {
        const all = voicings(CHORD[c].map((t) => t + key.do), h0[0] - 4, h0[2] + 5), cost = (v) => v.reduce((a, n, i) => a + Math.abs(n - h0[i]), 0) + (v[2] > h0[2] + 2 ? 2 : 0);
        memo.set(c, all.sort((a, b) => cost(a) - cost(b))[0]);
      }
      return memo.get(c);
    };
    list.forEach((q) => {
      const push = (at, dur, ps) => dur > 0 && out.push({ at: round(q.at + at), dur: round(dur), ps, c: q.c });
      if (q.at < song.pu) return push(0, q.len, null); // 一開始不完整的小節：左手先休息
      // 右手也走到下面來的時候，讓給右手：左手不按同一個鍵
      const rh = L.notes.filter((n) => !n.rest && n.at < q.at + q.len - 1e-6 && n.at + n.dur > q.at + 1e-6).map((n) => key.do + Math.min(...n.ps.map(semi))), floor = rh.length ? Math.min(...rh) : 99;
      if (how === "one") { let r = CHORD[q.c][0] + key.do; while (r > h0[0] + 7 && r - 12 >= 40) r -= 12; while (r < h0[0] - 4) r += 12; if (r >= floor) r -= 12; return push(0, q.len, [r]); }
      let v = put(q.c).filter((n) => n < floor);
      if (!v.length) v = [put(q.c)[0] - 12];
      if (how === "chord") return push(0, q.len, v);
      // 分解：四拍子 低高中高、三拍子 蹦恰恰、六八拍 低中高低中高
      const [a, b = a, c = b] = v, up = v.length > 1 ? v.slice(1) : v;
      if (three || short) { const n = Math.floor(q.len + 1e-6), first = (q.at - song.pu) % bar < 1e-6 || q.len > 1; push(0, Math.min(1, q.len), first ? [a] : up); for (let i = 1; i < n; i++) push(i, 1, up); if (n && q.len > n + 1e-6) push(n, q.len - n, null); return; }
      const step = 0.5, seq = six ? [a, b, c] : [a, c, b, c], n = Math.round(q.len / step);
      for (let i = 0; i < n; i++) push(i * step, step, [seq[i % seq.length]]);
    });
    return fill(out, L.bars);
  }
  // 左手也切成一小節一小節：沒有音的地方補休止
  function fill(list, bars) {
    return bars.map((b) => { const own = list.filter((n) => n.at >= b.at - 1e-6 && n.at < b.at + b.len - 1e-6), out = []; let at = b.at; for (const n of own) { if (n.at > at + 1e-6) out.push({ at, dur: round(n.at - at), rest: true, ps: [] }); out.push(n.ps ? { at: n.at, dur: n.dur, ps: n.ps, c: n.c } : { at: n.at, dur: n.dur, rest: true, ps: [] }); at = round(n.at + n.dur); } if (at < b.at + b.len - 1e-6) out.push({ at, dur: round(b.at + b.len - at), rest: true, ps: [] }); return out; });
  }

  // ---------- 一首歌 ----------
  const cache = new Map();
  function song(raw) {
    const id = raw.id;
    if (cache.has(id) && cache.get(id).src === raw) return cache.get(id);
    const L = line(raw.m), beats = beatsOf(raw.t), pu = raw.pu || 0;
    // 句子：從第幾拍到第幾拍
    let at = pu;
    const pp = raw.pp || raw.ph.map(() => pu), starts = raw.ph.map((n, i) => { const s = round(at - pp[i]); at = round(at + n * beats); return s; });
    const phrases = starts.map((s, i) => ({ i, from: Math.max(0, s), to: i + 1 < starts.length ? starts[i + 1] : L.len }));
    L.notes.forEach((n) => { n.ph = phrases.findIndex((p) => n.at >= p.from - 1e-6 && n.at < p.to - 1e-6); if (n.ph < 0) n.ph = 0; });
    // 歌詞：一個字一個音，_ 是拉長的音
    if (raw.w) { const w = raw.w.split(/\s+/); let k = 0; L.notes.forEach((n) => { if (n.rest || n.held) return; const x = w[k++]; if (x && x !== "_") n.w = x; }); L.words = [w.length, k]; }
    // 指法
    if (raw.f) { let k = 0; const f = raw.f.replace(/[\s|]/g, ""); L.notes.forEach((n) => { if (n.rest || n.held) return; const x = f[k++]; if (x && x !== ".") n.f = Number(x); }); L.fingers = [f.length, k]; }
    const out = { ...raw, src: raw, line: L, beats, pu, phrases, len: L.len };
    cache.set(id, out);
    return out;
  }
  // 鋼琴：每個音是琴鍵的哪一個（midi），寫在五線譜的哪一格。up：整首高幾個八度（綠袖子用）
  function spell(p, key, up = 0) {
    const K = { ...KEY[key], do: KEY[key].do + 12 * up }, sig = sigOf(key), doLetter = LETTER_PC.indexOf(K.do % 12) >= 0 && !(K.sig < 0 && "BbEb".includes(key)) ? LETTER_PC.indexOf(K.do % 12) : LETTER.indexOf(key[0]);
    const step = doLetter + (p.deg - 1) + 7 * (Math.floor(K.do / 12) - 1 + p.oct); // C0 = 0，一格一個
    const letter = LETTER[((step % 7) + 7) % 7], alter = (sig[letter] || 0) + p.acc;
    return { step, letter, alter, midi: K.do + semi(p) };
  }
  // 琴鍵寫回五線譜（左手、認譜用）：白鍵直接寫；黑鍵照這個調有的升降記號
  function write(midi, key) {
    const sig = sigOf(key), pc = ((midi % 12) + 12) % 12, oct = Math.floor(midi / 12) - 1;
    for (const alter of [0, 1, -1]) for (let i = 0; i < 7; i++) if (((LETTER_PC[i] + alter + 12) % 12 === pc) && (sig[LETTER[i]] || 0) === alter) return { step: i + 7 * (oct + (LETTER_PC[i] + alter < 0 ? 1 : LETTER_PC[i] + alter > 11 ? -1 : 0)), letter: LETTER[i], alter, midi };
    const up = KEY[key].sig >= 0;
    for (const alter of up ? [0, 1] : [0, -1]) for (let i = 0; i < 7; i++) if ((LETTER_PC[i] + alter + 12) % 12 === pc) return { step: i + 7 * (oct + (LETTER_PC[i] + alter < 0 ? 1 : LETTER_PC[i] + alter > 11 ? -1 : 0)), letter: LETTER[i], alter, midi };
    return null;
  }
  // 半音數 → 簡譜（1–7 加高低八度）；不在音階裡的寫成升
  const DEG = { 0: 1, 2: 2, 4: 3, 5: 4, 7: 5, 9: 6, 11: 7 };
  const degree = (s) => { const o = Math.floor(s / 12), r = s - o * 12; return DEG[r] ? { deg: DEG[r], oct: o, acc: 0 } : { deg: DEG[r - 1], oct: o, acc: 1 }; };
  const dots = (p) => (p.acc > 0 ? "♯" : p.acc < 0 ? "♭" : "") + p.deg + (p.oct > 0 ? "̇".repeat(p.oct) : p.oct < 0 ? "̣".repeat(-p.oct) : "");
  const say = (p) => (p.oct < 0 ? "低音 " : p.oct > 0 ? "高音 " : "") + SOL[p.deg];

  // ---------- 空靈鼓 ----------
  // 每一種鼓有哪些音（從 Do 算幾個半音）：in 是中間那一排，out 是外圈（從最靠近自己的開始，一左一右往上）
  const DRUMS = {
    8: { n: 8, name: "8 音", more: "1 到高音 1", s: [0, 2, 4, 5, 7, 9, 11, 12], up: 12, in: 0 },
    "8p": { n: 8, name: "8 音五聲", more: "沒有 4 和 7", s: [-5, -3, 0, 2, 4, 7, 9, 12], up: 12, in: 0 },
    11: { n: 11, name: "11 音", more: "低音 5 到高音 1", s: [-5, -3, -1, 0, 2, 4, 5, 7, 9, 11, 12], up: 0, in: 3 },
    13: { n: 13, name: "13 音", more: "低音 5 到高音 3", s: [-5, -3, -1, 0, 2, 4, 5, 7, 9, 11, 12, 14, 16], up: 0, in: 3 },
    14: { n: 14, name: "14 音", more: "低音 4 到高音 3", s: [-7, -5, -3, -1, 0, 2, 4, 5, 7, 9, 11, 12, 14, 16], up: 0, in: 3 },
    15: { n: 15, name: "15 音", more: "低音 3 到高音 3", s: [-8, -7, -5, -3, -1, 0, 2, 4, 5, 7, 9, 11, 12, 14, 16], up: 0, in: 3 },
  };
  // 這首歌在這顆鼓上怎麼敲。先照原本的數字；敲不到的句子改成高八度或低八度（數字不變，只是上下的點不一樣）；
  // 小小的鼓才整首換位置（數字會變）。都不行，就說缺哪些音。
  // 回傳 { ok, shift 整首移幾個半音, oct 每個音再移幾個半音（沒有要移就是 null）, moved 哪幾句動過, miss }
  function fit(sg, kind) {
    const D = DRUMS[kind], have = new Set(D.s), notes = sg.line.notes, play = notes.filter((n) => !n.rest), used = [...new Set(play.flatMap((n) => n.ps.map(semi)))].sort((a, b) => a - b);
    const all = (t) => used.every((u) => have.has(u + t)), yes = (o) => ({ ok: true, shift: 0, oct: null, moved: [], miss: [], used, ...o });
    for (const t of [0, 12, -12]) if (all(t)) return yes({ shift: t });
    const f = fold(sg, have), move = [5, -7, 7, -5, 2, -2, 4, -4, 3, -3, 9, -9, 8, -8, 10, -10, 11, -11, 1, -1, 6, -6].find(all);
    if (f && (D.n >= 11 || move === undefined) && f.turns <= Math.max(3, sg.phrases.length)) return yes({ oct: f.oct, moved: f.moved });
    if (move !== undefined) return yes({ shift: move });
    return { ok: false, shift: 0, oct: null, moved: [], miss: used.filter((u) => ![0, 12, -12].some((t) => have.has(u + t))), used };
  }
  // 一句一句挑：照原本、高八度、低八度，換得越少越好，要換就在一句的開頭換
  function fold(sg, have) {
    const list = sg.line.notes.filter((n) => !n.rest && !n.held), S3 = [0, -12, 12], can = (n, t) => n.ps.every((p) => have.has(semi(p) + t));
    let row = null;
    const back = [];
    list.forEach((n, i) => {
      const prev = list[i - 1], start = sg.phrases.some((p) => Math.abs(p.from - n.at) < 1e-6), bar = sg.line.bars.some((b) => Math.abs(b.at - n.at) < 1e-6), turn = start ? 1 : bar ? 2 : 4.5;
      const from = [];
      row = S3.map((t, k) => {
        if (!can(n, t)) return Infinity;
        const own = t ? 0.03 : 0;
        if (!row) return own;
        let best = Infinity;
        S3.forEach((u, q) => { const leap = Math.abs(semi(n.ps[0]) + t - semi(prev.ps[0]) - u), c = row[q] + (q === k ? 0 : turn + (start ? (leap > 16 ? 0.5 : 0) : leap >= 8 ? 2 : 0)); if (c < best) (best = c), (from[k] = q); });
        return best + own;
      });
      back.push(from);
    });
    if (!row || !row.some((c) => c < Infinity)) return null;
    let k = row.indexOf(Math.min(...row)), turns = 0;
    const pick = new Map();
    for (let i = list.length - 1; i >= 0; i--) { pick.set(list[i].i, S3[k]); if (i) { if (back[i][k] !== k) turns++; k = back[i][k]; } }
    let last = 0;
    const oct = sg.line.notes.map((n) => { if (n.rest) return 0; if (!n.held) last = pick.get(n.i); return last; });
    return { oct, turns, moved: [...new Set(sg.line.notes.filter((n) => oct[n.i]).map((n) => n.ph))] };
  }
  // 鼓上的「1」是哪個音。key：C、D（8 音的小鼓高一個八度），或直接給音高（敲一下讓 App 聽出來的）
  const drumDo = (kind, key) => (typeof key === "number" ? key : (key === "D" ? 62 : 60) + DRUMS[kind].up);

  const api = { SCALE, SOL, FIX, ZH, LETTER, KEY, CHORD, DRUMS, sigOf, token, pitch, semi, line, beatsOf, left, fill, chords, chordName, song, spell, write, degree, dots, say, fit, fold, drumDo, voicings, home };
  g.MusicTheory = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/glyphs.js ---- */
// 由 tools/music/glyphs.py 產生。樂譜記號的外框，取自 Bravura 字型
// Copyright © 2019, Steinberg Media Technologies GmbH (http://www.steinberg.net/), with Reserved Font Name "Bravura".
// This Font Software is licensed under the SIL Open Font License, Version 1.1（全文在 js/music/LICENSE.txt）
// d 外框（一格五線譜＝100）、w 寬、b 外框的範圍、u／n 符桿往上／往下接在哪裡
(typeof window !== "undefined" ? window : globalThis).MusicGlyphs = {"clefG":{"d":"M150 -166C150 -171 150 -171 153 -174C196 -214 229 -265 229 -326C229 -361 219 -395 203 -419C197 -428 186 -439 182 -439C176 -439 164 -429 156 -420C126 -387 117 -337 117 -296C117 -272 120 -246 122 -230C123 -225 124 -224 119 -220C61 -173 0 -116 0 -35C0 35 48 101 146 101C155 101 165 100 173 98C178 98 178 97 179 102C184 129 190 164 190 182C190 242 150 249 126 249C105 249 94 242 94 237C94 234 98 233 107 230C120 227 134 216 134 193C134 171 120 152 96 152C69 152 53 173 53 198C53 224 68 263 129 263C156 263 208 251 208 183C208 160 200 122 196 98C195 93 196 93 201 91C242 75 268 41 268 -4C268 -56 231 -101 172 -101C162 -101 162 -101 160 -108ZM188 -377C201 -377 212 -366 212 -344C212 -300 174 -264 142 -236C140 -234 138 -234 137 -240C136 -250 135 -264 135 -276C135 -339 164 -377 188 -377ZM144 -105C146 -97 146 -98 138 -95C103 -83 80 -52 80 -18C80 18 99 44 126 53C130 54 134 56 137 56C140 56 142 54 142 51C142 48 139 47 136 46C119 39 107 22 107 3C107 -20 123 -37 147 -44C154 -45 154 -45 155 -40L175 79C176 83 176 83 170 84C163 86 155 86 147 86C77 86 32 48 32 -8C32 -32 36 -63 69 -101C93 -128 112 -142 130 -158C134 -161 135 -160 136 -156ZM172 -41C171 -46 172 -47 176 -47C209 -44 236 -17 236 18C236 44 220 64 198 75C193 78 192 78 192 73Z","w":268,"b":[0,-439,268,263]},"clefF":{"d":"M101 -105C31 -105 0 -54 0 -16C0 16 17 44 49 44C74 44 92 26 92 2C92 -24 73 -40 53 -40C42 -40 38 -37 33 -37C28 -37 27 -40 27 -44C27 -60 51 -90 92 -90C134 -90 152 -48 152 15C152 126 97 189 4 242C0 244 -2 246 -2 249C-2 252 0 254 3 254C5 254 8 253 10 252C108 204 212 133 212 11C212 -58 170 -105 101 -105ZM252 -72C239 -72 230 -62 230 -50C230 -38 239 -28 252 -28C264 -28 274 -38 274 -50C274 -62 264 -72 252 -72ZM252 28C240 28 230 38 230 50C230 62 240 72 252 72C264 72 274 62 274 50C274 38 264 28 252 28Z","w":274,"b":[-2,-105,274,254]},"brace":{"d":"M8 -199C20 -206 33 -235 33 -258C33 -260 33 -263 32 -265C30 -289 18 -326 18 -348C18 -368 27 -388 29 -392C30 -394 31 -395 31 -396C31 -397 30 -399 28 -399C28 -399 27 -398 25 -396C16 -385 6 -362 6 -322C6 -282 20 -266 20 -241C20 -222 12 -212 1 -199C8 -191 20 -185 20 -159C20 -131 6 -106 6 -77C6 -37 16 -14 25 -2C27 0 28 0 28 0C30 0 31 -1 31 -2C31 -4 30 -4 29 -7C27 -10 18 -30 18 -51C18 -72 30 -110 32 -134C33 -136 33 -138 33 -140C33 -164 20 -192 8 -199Z","w":34,"b":[1,-399,33,0]},"t0":{"d":"M180 0C180 -56 142 -100 94 -100C46 -100 8 -56 8 0C8 55 46 100 94 100C142 100 180 55 180 0ZM94 -88C110 -88 124 -50 124 -3C124 44 110 82 94 82C77 82 64 44 64 -3C64 -50 77 -88 94 -88Z","w":188,"b":[8,-100,180,100]},"t1":{"d":"M10 -5C10 -5 8 -3 8 0C8 2 9 4 12 6C14 6 16 6 16 6C20 6 22 3 22 3C22 3 39 -25 43 -32C45 -35 46 -36 47 -36C49 -36 50 -33 50 -31L50 72C50 82 40 88 32 88C29 88 25 89 25 94C25 98 29 100 34 100L119 100C126 100 126 94 126 94C126 94 126 88 120 88C114 88 107 80 107 74L107 -91C107 -98 104 -100 99 -100C93 -100 83 -99 78 -99C70 -99 63 -99 57 -100C56 -100 56 -100 55 -100C51 -100 50 -96 48 -93Z","w":134,"b":[8,-100,126,100]},"t2":{"d":"M168 36C168 32 166 31 164 31C160 31 159 32 158 35L158 36C154 46 151 53 142 53C140 53 138 53 136 52C130 50 128 50 124 48C116 44 97 38 80 38C75 38 70 39 66 40C74 26 108 14 117 12C145 4 170 -8 170 -41C170 -83 129 -102 92 -102C64 -102 39 -99 19 -76C12 -68 8 -58 8 -47C8 -42 9 -36 12 -30C18 -18 30 -8 44 -8C69 -8 72 -33 72 -43C72 -67 45 -68 45 -76C46 -82 53 -92 76 -92C112 -92 112 -65 112 -53C112 -17 82 11 54 28C32 42 16 62 9 88L9 89C9 94 13 103 19 103C28 103 33 78 56 78C72 78 78 100 114 100C131 100 162 98 168 36Z","w":178,"b":[8,-102,170,103]},"t3":{"d":"M85 -99C85 -99 84 -99 84 -99L81 -100C80 -100 80 -100 79 -100C45 -100 10 -77 10 -56C10 -42 18 -25 43 -23L45 -23C62 -23 71 -36 71 -49L71 -52C70 -67 60 -68 58 -69C56 -70 50 -69 50 -74L50 -76C51 -83 63 -86 67 -86C101 -86 104 -65 104 -55L104 -52C104 -23 80 -11 55 -10C51 -10 46 -8 46 -3C46 2 52 2 56 2C102 2 105 33 105 38C105 80 84 85 75 85C73 85 72 85 71 85C68 84 60 84 60 78L60 76C60 68 69 62 69 50C69 33 58 21 40 21C39 21 38 21 36 22C29 23 22 27 17 32C10 38 8 48 8 56C9 88 37 100 76 100L80 100C120 100 160 80 160 45L160 42C160 30 157 23 149 14C147 11 144 8 140 6L131 1L118 -3C116 -3 115 -3 114 -5C114 -6 114 -6 114 -7C114 -8 114 -10 115 -10C120 -12 124 -12 128 -14C144 -22 152 -32 152 -50C152 -87 102 -98 85 -99Z","w":168,"b":[8,-100,160,100]},"t4":{"d":"M145 30L145 -56C145 -59 144 -63 140 -63C136 -63 134 -62 132 -59L94 -13C92 -11 90 -9 90 -4L90 30L36 30C68 2 132 -88 134 -93L134 -94C134 -98 131 -100 128 -100C124 -100 108 -100 101 -100C94 -100 76 -100 72 -100C69 -100 63 -99 63 -93C63 -43 24 12 12 29L10 32C10 32 10 33 10 33L9 33C8 35 8 37 8 38C8 42 11 45 16 45L90 45L90 70C90 81 82 84 74 84C68 84 65 88 65 92C65 96 67 100 73 100L158 100C162 100 166 97 166 92C166 86 161 84 157 84C153 84 145 81 145 68L145 45L174 45C178 45 180 42 180 37C180 32 178 30 174 30Z","w":188,"b":[8,-100,180,100]},"t5":{"d":"M30 -24C30 -24 32 -46 32 -50C33 -53 35 -55 38 -55L40 -55C44 -54 63 -51 79 -51C135 -51 137 -83 137 -90C137 -95 136 -98 131 -98C126 -98 95 -94 82 -94C69 -94 35 -98 28 -98C21 -98 19 -95 18 -92L14 -3L14 -2C14 3 18 4 22 4C26 4 26 0 31 -4C35 -8 44 -17 58 -17C72 -17 99 -10 99 35C99 79 76 84 65 84C62 84 59 84 56 83C54 82 52 80 51 78C51 75 54 73 56 72C65 66 71 56 71 45C71 28 57 14 40 14C18 14 10 30 8 44C8 46 8 48 8 51C8 84 30 100 79 100C127 100 153 71 153 35C153 -2 124 -31 87 -31C64 -31 47 -27 34 -20C33 -19 32 -19 32 -19C30 -19 30 -21 30 -22Z","w":161,"b":[8,-98,153,100]},"t6":{"d":"M122 -33C139 -33 154 -46 154 -64C154 -65 154 -66 154 -68C150 -94 118 -100 97 -100C66 -100 38 -85 24 -58C15 -41 8 -20 8 -1L8 0C8 19 12 40 20 56C37 85 56 100 90 100C108 100 128 97 142 85C156 74 166 56 166 38C166 7 136 -20 105 -20C92 -20 79 -15 69 -6C68 -5 67 -5 66 -5C64 -5 63 -8 63 -15C64 -89 88 -91 96 -91C104 -91 109 -89 109 -85C109 -79 102 -74 99 -70C97 -66 96 -62 96 -58C96 -52 98 -46 102 -42C105 -36 117 -33 122 -33ZM89 -1C102 -1 112 19 112 44C112 69 102 89 89 89C76 89 66 69 66 44C66 19 76 -1 89 -1Z","w":174,"b":[8,-100,166,100]},"t7":{"d":"M168 -82C168 -92 168 -98 162 -98C161 -98 155 -96 153 -93C150 -88 145 -66 135 -66C125 -66 106 -100 73 -100C50 -100 44 -90 38 -85C32 -80 30 -78 27 -78C24 -78 19 -84 17 -88C16 -89 14 -90 12 -90C10 -90 8 -89 8 -86L8 -20C8 -20 8 -13 12 -13C16 -13 17 -17 18 -21C22 -31 28 -54 46 -54C62 -54 81 -24 104 -24C115 -24 121 -30 124 -33C125 -34 127 -34 128 -34C129 -34 130 -33 130 -31C130 -20 100 3 76 31C60 49 48 72 48 88C48 96 48 100 56 100C63 100 72 96 82 96C92 96 110 100 114 100C118 100 121 97 121 85C121 18 168 -39 168 -80Z","w":176,"b":[8,-100,168,100]},"t8":{"d":"M134 -14C148 -24 158 -37 158 -57C158 -98 99 -104 88 -104C42 -104 10 -82 10 -49C10 -21 26 -6 45 4C24 14 8 28 8 53C8 88 44 104 84 104C124 104 166 86 166 32C166 8 152 -5 134 -14ZM113 -24C81 -35 47 -42 47 -67C47 -84 70 -92 87 -92C100 -92 134 -86 134 -58C134 -42 126 -31 113 -24ZM82 90C55 90 31 77 31 51C31 35 45 20 62 13C92 26 121 34 121 61C121 77 109 90 82 90Z","w":174,"b":[8,-104,166,104]},"t9":{"d":"M52 32C35 32 20 46 20 63C20 64 20 66 20 67C24 93 55 100 77 100C107 99 136 84 150 57C159 40 166 19 166 0L166 -1C165 -20 162 -40 153 -56C137 -86 117 -100 84 -100C66 -100 46 -98 31 -86C17 -75 8 -57 8 -39C8 -8 38 19 68 19C81 19 94 14 105 5C106 4 106 4 107 4C110 4 111 8 111 14C110 88 86 90 78 90C70 90 64 88 64 84C64 78 72 74 74 69C76 65 77 61 77 57C77 51 75 45 71 41C68 36 57 32 52 32ZM85 0C72 0 61 -20 61 -45C61 -70 72 -90 85 -90C98 -90 108 -70 108 -45C108 -20 98 0 85 0Z","w":174,"b":[8,-100,166,100]},"whole":{"d":"M86 -50C33 -50 0 -28 0 -1C0 26 23 50 82 50C148 50 169 27 169 -1C169 -29 124 -50 86 -50ZM44 -25C49 -39 64 -41 76 -41C104 -41 126 -12 126 12C126 25 120 36 107 39C103 40 99 41 95 41C80 41 66 31 57 20C49 11 43 -3 43 -16C43 -19 44 -22 44 -25Z","w":169,"b":[0,-50,169,50]},"half":{"d":"M39 50C105 50 118 -4 118 -17C118 -37 102 -50 78 -50C19 -50 0 -4 0 17C0 38 17 50 39 50ZM30 35C22 35 17 30 14 26C13 23 12 20 12 18C12 -2 70 -34 88 -34C96 -34 100 -30 103 -25C104 -23 106 -20 106 -18C106 0 49 35 30 35Z","w":118,"b":[0,-50,118,50],"u":[118,-17],"n":[0,17]},"black":{"d":"M39 50C74 50 118 17 118 -17C118 -37 102 -50 79 -50C35 -50 0 -18 0 17C0 38 17 50 39 50Z","w":118,"b":[0,-50,118,50],"u":[118,-17],"n":[0,17]},"f8u":{"d":"M95 316C95 316 106 278 106 247C106 197 85 150 60 110C39 78 22 44 16 5C15 -1 12 -4 8 -4C3 -4 0 -2 0 2L0 98C26 103 64 157 79 191C85 205 88 228 88 251C88 269 86 288 79 306C78 308 78 310 78 312C78 318 82 322 84 324C86 325 93 323 95 316Z","w":106,"b":[0,-4,106,324],"u":[0,4]},"f8d":{"d":"M96 -304C102 -287 104 -267 104 -249C104 -226 94 -192 88 -178C74 -145 54 -112 0 -94L0 0C0 4 3 6 6 6C10 6 15 3 16 -3C23 -41 52 -76 73 -108C98 -147 122 -195 122 -245C122 -276 114 -304 111 -317C110 -322 108 -323 105 -323C99 -323 92 -316 96 -304Z","w":122,"b":[0,-323,122,6],"n":[0,-13]},"f16u":{"d":"M109 318C110 316 112 294 112 274L112 266C112 249 107 232 100 218C100 216 100 216 100 214C100 213 100 212 100 211C101 209 110 185 110 160C110 155 110 151 109 146C105 119 94 108 66 76C44 53 22 47 15 4C14 0 9 -1 7 -1C4 -1 0 0 0 3L0 158L2 158C27 159 55 160 83 216C92 235 96 255 96 276C96 287 94 299 92 311C92 313 92 314 92 315C92 320 95 325 101 325C104 325 106 324 109 318ZM84 184C77 174 70 166 62 156C43 134 25 125 16 92C16 92 16 91 16 91C16 89 18 87 22 87L25 87C49 87 71 109 84 129C91 139 95 152 95 164C95 167 95 170 94 172C94 176 94 180 92 183C91 184 88 185 86 185C85 185 84 185 84 184Z","w":112,"b":[0,-1,112,325],"u":[0,9]},"f16d":{"d":"M96 -314C102 -281 102 -244 87 -213C59 -157 27 -156 2 -155L0 -155L0 0C0 2 3 4 7 4C10 4 14 3 15 -2C24 -63 103 -80 113 -143C114 -148 114 -152 114 -158C114 -182 105 -206 104 -208C104 -209 104 -210 104 -211C104 -213 104 -214 104 -215C118 -245 119 -284 112 -316C110 -325 108 -325 103 -325C98 -324 95 -321 96 -314ZM90 -182C92 -182 95 -181 96 -180C98 -177 98 -173 98 -170C99 -167 99 -164 99 -162C99 -148 95 -136 88 -126C75 -106 49 -84 25 -84L22 -84C18 -84 16 -86 16 -88C16 -88 16 -89 16 -89C25 -122 47 -131 66 -153C74 -162 81 -170 88 -181C88 -182 89 -182 90 -182Z","w":117,"b":[0,-325,116,4],"n":[0,-13]},"sharp":{"d":"M95 -47C98 -48 100 -52 100 -54L100 -82C100 -84 98 -86 97 -86C96 -86 96 -86 95 -85C95 -85 87 -82 85 -82C82 -82 79 -84 79 -87L79 -136C79 -138 77 -140 74 -140C70 -140 67 -138 67 -136L67 -84C67 -80 66 -74 62 -72C57 -69 44 -64 37 -62C33 -62 32 -67 32 -70L32 -118C32 -120 29 -122 26 -122C22 -122 20 -120 20 -118L20 -64C20 -58 18 -54 15 -53C13 -52 5 -49 5 -49C2 -48 0 -45 0 -42L0 -14C0 -12 1 -10 4 -10L4 -11C5 -11 11 -13 14 -15L14 -15C18 -15 20 -11 20 -8L20 32C20 36 18 40 16 41C13 42 5 45 5 45C2 46 0 49 0 52L0 80C0 82 1 84 4 84L4 83C5 83 10 81 14 80C14 79 15 79 15 79C18 79 20 84 20 86L20 135C20 137 22 139 25 139C29 139 32 137 32 135L32 79C32 74 34 71 36 70L60 60C60 60 61 60 61 60L62 60C65 60 67 65 67 67L67 117C67 120 70 122 72 122C77 122 79 120 79 117L79 60C79 57 81 52 84 51C86 50 95 47 95 47C98 46 100 42 100 40L100 12C100 10 98 8 97 8C96 8 96 8 95 9L84 13C82 13 79 10 79 6L79 -32C79 -34 81 -42 84 -43ZM67 18C65 26 46 34 37 34C34 34 32 33 32 32C31 30 31 22 31 12C31 0 31 -14 32 -18C33 -24 51 -33 61 -33C64 -33 66 -32 67 -30C68 -28 69 -18 69 -8C69 3 68 14 67 18Z","w":100,"b":[0,-140,100,139]},"flat":{"d":"M5 68C6 70 7 70 8 70C10 70 11 69 11 69C23 62 32 52 42 45C78 20 90 -4 90 -23C90 -46 73 -60 54 -61C48 -61 38 -58 32 -54C30 -52 26 -49 24 -49C23 -49 22 -49 22 -49C19 -50 17 -53 17 -56C18 -65 20 -161 20 -169C20 -173 16 -176 12 -176C7 -176 0 -172 0 -164C0 -164 2 64 5 68ZM19 32C19 32 18 8 18 -8C18 -14 18 -19 18 -20C21 -28 37 -40 46 -40C58 -40 63 -27 63 -17C63 5 44 26 27 37C26 38 24 38 23 38C20 38 19 34 19 32Z","w":90,"b":[0,-176,90,70]},"natural":{"d":"M56 -72C56 -72 55 -72 55 -72C55 -72 29 -63 19 -63C16 -63 15 -63 15 -65L15 -132C15 -134 12 -136 10 -136L5 -136C2 -136 0 -134 0 -132L0 74C0 77 1 78 4 78L4 78C5 78 6 78 6 77C12 75 34 65 46 65C50 65 52 66 52 70L52 129C52 132 54 134 57 134L62 134C65 134 67 132 67 129L67 -72C67 -74 66 -75 64 -75C64 -75 63 -75 62 -74ZM15 -16C15 -21 39 -32 49 -32C51 -32 52 -31 52 -30L52 12C52 19 30 28 20 28C17 28 15 27 15 26Z","w":67,"b":[0,-136,67,134]},"r1":{"d":"M113 44L113 7C113 1 108 -4 102 -4L10 -4C4 -4 0 1 0 7L0 44C0 49 4 54 10 54L102 54C108 54 113 49 113 44Z","w":113,"b":[0,-4,113,54]},"r2":{"d":"M113 -10L113 -46C113 -52 108 -57 102 -57L10 -57C4 -57 0 -52 0 -46L0 -10C0 -4 4 1 10 1L102 1C108 1 113 -4 113 -10Z","w":113,"b":[0,-57,113,1]},"r4":{"d":"M31 15C38 23 43 31 48 39C49 41 51 44 51 45C51 45 51 46 50 46C50 48 48 48 46 48C44 48 41 48 40 47C39 47 38 47 38 47L35 46C14 46 0 65 0 84C0 104 18 124 47 146C50 149 54 150 57 150C60 150 63 149 63 148C64 146 64 146 64 145C64 141 61 138 58 135C52 135 48 124 47 121C46 118 46 114 46 110C46 94 54 81 71 81C82 81 96 86 102 88L103 88C104 89 105 89 106 89C107 89 108 88 108 87C108 82 98 69 93 64C78 46 66 31 66 9C66 8 66 8 66 8L66 5C66 4 66 4 66 4C68 -20 82 -39 92 -55C94 -57 94 -59 94 -61C94 -65 92 -69 92 -69C92 -69 33 -139 26 -146C24 -148 22 -149 19 -149C15 -149 11 -146 11 -141C11 -139 12 -137 13 -134C14 -130 37 -110 37 -81C37 -66 31 -49 13 -30C9 -26 8 -22 8 -18C8 -13 12 -9 12 -9Z","w":108,"b":[0,-149,108,150]},"r8":{"d":"M54 -43C54 -58 42 -70 27 -70C12 -70 0 -58 0 -43C0 -34 5 -27 11 -22C17 -18 25 -16 32 -16C38 -16 44 -17 48 -18C54 -20 57 -22 62 -24C63 -25 64 -25 64 -25C66 -25 66 -23 66 -21C66 -20 66 -18 66 -17C65 -11 36 69 29 95C29 100 38 100 40 100C45 100 50 100 54 96C56 96 95 -45 95 -45C96 -52 98 -58 99 -60C99 -64 95 -66 94 -67C93 -67 92 -67 90 -65C87 -63 67 -39 54 -39Z","w":100,"b":[0,-70,99,100]},"r16":{"d":"M83 -44C83 -60 71 -72 56 -72C41 -72 29 -60 29 -44C29 -28 46 -17 61 -17C72 -17 83 -21 92 -26C93 -26 94 -27 95 -27C96 -27 97 -26 97 -24C97 -18 76 42 74 48C70 56 60 60 54 60C54 59 54 58 54 56C54 41 42 29 27 29C12 29 0 41 0 56C0 73 17 84 32 84C42 84 53 80 62 75C63 75 64 76 64 78L63 78C63 78 63 78 63 78L25 192C25 192 25 192 25 192L25 192C25 196 28 200 37 200C49 200 51 195 52 191L99 38C109 4 117 -22 117 -22C117 -22 127 -58 128 -63C128 -64 128 -64 128 -64C128 -67 125 -68 124 -69C122 -69 121 -68 120 -67C117 -65 97 -41 83 -40Z","w":128,"b":[0,-72,128,200]},"dot":{"d":"M40 0C40 -11 31 -20 20 -20C9 -20 0 -11 0 0C0 11 9 20 20 20C31 20 40 11 40 0Z","w":40,"b":[0,-20,40,20]}};
;
/* ---- js/music/score.js ---- */
(function (g) {
  "use strict";
  // 音樂課：排譜（2026-12-31）。給一首歌和畫面的寬度，算出五線譜或簡譜的 SVG，和每個音在哪裡。
  // 不碰畫面（只回傳文字和數字），所以列印、測試也用同一份。長度的單位：s＝五線譜一格的距離（幾點）
  const T = g.MusicTheory || (typeof require !== "undefined" && require("./theory.js"));
  const G = g.MusicGlyphs || (typeof require !== "undefined" && (require("./glyphs.js"), globalThis.MusicGlyphs));
  const f = (v) => String(Math.round(v * 100) / 100);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const EPS = 1e-6;
  const TREBLE = 38, // 高音譜表最上面那條線是 F5
    BASS = 26; // 低音譜表最上面那條線是 A3
  const SHARP_AT = [38, 35, 39, 36, 33, 37, 34], // 升記號由左到右寫在哪裡（高音譜表）
    FLAT_AT = [34, 37, 33, 36, 32, 35, 31];

  // 一個記號：x、y 是接點，s 是一格幾點
  const glyph = (id, x, y, s, cls = "") => `<path${cls ? ` class="${cls}"` : ""} d="${G[id].d}" transform="translate(${f(x)} ${f(y)}) scale(${f(s / 100)})"/>`;
  // 寬度的估計：中文字一個字寬，英文大約一半
  const textW = (t, size) => [...String(t)].reduce((a, c) => a + (c.charCodeAt(0) > 0x2e80 ? 1 : /[ilj.,'’!-]/.test(c) ? 0.3 : /[mwMW]/.test(c) ? 0.82 : /[A-Z]/.test(c) ? 0.66 : 0.52), 0) * size;

  // ---------- 拍子的小事 ----------
  const kindOf = (d) => (d >= 4 - EPS ? 1 : d >= 2 - EPS ? 2 : d >= 1 - EPS ? 4 : d >= 0.5 - EPS ? 8 : 16);
  const dotted = (d) => [6, 3, 1.5, 0.75, 0.375].some((x) => Math.abs(x - d) < EPS);
  // 哪些音的尾巴連在一起：同一拍（六八拍、三八拍是三個八分音符一組）
  const group = (song) => (/\/8$/.test(song.t) ? 1.5 : 1);
  function beams(notes, from, size) {
    const out = [];
    let run = [];
    const end = () => { if (run.length > 1) out.push(run); run = []; };
    let cell = -1;
    for (const n of notes) {
      const c = Math.floor((n.at - from + EPS) / size);
      if (c !== cell) end();
      cell = c;
      if (n.rest || n.dur >= 1 - EPS) { end(); continue; }
      run.push(n);
    }
    end();
    return out;
  }

  // ---------- 把一首歌變成兩隻手的音 ----------
  // o：{ hands: r／l／b, left: one／chord／roll／own }
  function voices(song, o) {
    const key = song.k, bars = song.line.bars, out = {};
    const cook = (list, hand, top) => {
      // 臨時記號：同一小節裡，同一格寫過就不用再寫
      const sig = T.sigOf(key);
      return list.map((bar, b) => {
        const now = {};
        return bar.map((n) => {
          const ps = n.ps.map((p) => {
            const had = now[p.step] === undefined ? sig[p.letter] || 0 : now[p.step], show = p.alter !== had && !n.held;
            now[p.step] = p.alter;
            return { ...p, show, y: (top - p.step) / 2 };
          }).sort((a, z) => a.step - z.step);
          return { ...n, ps, bar: b, hand };
        });
      });
    };
    if (o.hands !== "l") {
      const all = song.line.notes.map((n) => ({ ...n, id: "r" + n.i, ps: n.ps.map((p) => T.spell(p, key, song.up)) }));
      out.r = cook(bars.map((b) => all.slice(b.notes[0], b.notes[1])), "r", TREBLE);
    }
    if (o.hands !== "r") {
      let k = 0;
      const own = song.l && (o.left === "own" || !song.h), src = own ? leftOwn(song) : T.left(song, o.left && o.left !== "own" ? o.left : "chord");
      out.l = cook(src.map((bar) => bar.map((n) => ({ ...n, id: "l" + k++, ps: n.ps.map((m) => T.write(m, key)) }))), "l", BASS);
    }
    return out;
  }
  // 自己寫好的左手
  function leftOwn(song) {
    const L = T.line(song.l);
    return L.bars.map((b, i) => L.notes.slice(b.notes[0], b.notes[1]).map((n) => ({ at: song.line.bars[i].at + (n.at - b.at), dur: n.dur, rest: n.rest, held: n.held, tie: n.tie, ps: n.ps.map((p) => T.spell(p, song.k, song.up).midi) })));
  }

  // ---------- 分行 ----------
  // w：每一小節自然的寬度；ends：在哪些小節後面換行最好（一句的結尾）
  function breakLines(w, first, later, avail, ends) {
    const n = w.length, best = Array(n + 1).fill(Infinity), from = Array(n + 1).fill(0);
    best[0] = 0;
    for (let i = 0; i < n; i++) {
      if (best[i] === Infinity) continue;
      let sum = i ? later : first;
      for (let j = i; j < n; j++) {
        sum += w[j];
        const r = avail / sum;
        if (r < 0.84 && j > i) break;
        const loose = r > 1 ? Math.min(3, (r - 1) * (r - 1) * 0.7) : (1 - r) * (1 - r) * 12, end = ends.get(j + 1);
        const cost = best[i] + 0.35 + (j + 1 === n ? loose * 0.4 : loose) + (end === undefined ? 1.6 : end);
        if (cost < best[j + 1] - EPS) (best[j + 1] = cost), (from[j + 1] = i);
      }
    }
    const out = [];
    for (let j = n; j > 0; j = from[j]) out.unshift([from[j], j]);
    return out;
  }
  // 每一句的結尾、一半、四分之一：換行的好地方
  function goodEnds(song) {
    const m = new Map(), off = song.pu ? 1 : 0;
    let b = off;
    for (const n of song.ph) {
      for (let k = 1; k <= n; k++) m.set(b + k, k === n ? 0 : k * 2 === n ? 0.3 : k % 2 === 0 ? 0.55 : 2.4);
      b += n;
    }
    return m;
  }

  // 一行放幾小節：照句子分，放得下就一句一行（四小節），放不下就半句、一小節。整首的每一行一樣多，看起來才整齊
  function rowsOf(song, w, first, later, avail) {
    const off = song.pu ? 1 : 0, fit = (a, z, li) => avail / (w.slice(a, z).reduce((x, y) => x + y, 0) + (li ? later : first)) >= 0.82;
    const make = (n) => {
      const out = [];
      let b = off;
      for (const len of song.ph) {
        const m = len <= n ? 1 : len % n === 0 ? len / n : Math.ceil(len / n);
        let at = b;
        for (let k = 0; k < m; k++) { const z = b + (m === 1 ? len : k === m - 1 ? len : Math.min(len, Math.ceil(len / m) * (k + 1))); out.push([at, z]); at = z; }
        b += len;
      }
      // 一句只有兩小節的，兩句併成一行
      for (let i = 0; i + 1 < out.length; i++) if (out[i + 1][1] - out[i][0] <= n && out[i][1] - out[i][0] <= n / 2 && out[i + 1][1] - out[i + 1][0] <= n / 2) out.splice(i, 2, [out[i][0], out[i + 1][1]]);
      if (off) out[0][0] = 0;
      return out;
    };
    for (const n of [5, 4, 3, 2, 1]) {
      if (n === 3 && song.ph.every((x) => x % 3)) continue;
      if (n === 5 && !song.ph.some((x) => x === 5)) continue;
      const out = make(n);
      if (n === 1 || out.every(([a, z], i) => fit(a, z, i))) return out;
    }
    return breakLines(w, first, later, avail, goodEnds(song));
  }

  // ---------- 五線譜 ----------
  // o：{ width, s, hands, left, under: 空的／sol／num／abc／words, fingers（true 全部寫；Set 只寫這幾個音的）, chords, first（第一行縮排，留給標題）, mark（要不要寫第幾句） }
  function staff(song, o) {
    const s = o.s || 10, W = o.width, V = voices(song, o), both = V.r && V.l, main = V.r || V.l, bars = song.line.bars;
    const sig = T.KEY[song.k].sig, sigW = Math.abs(sig) * 0.98 * s + (sig ? 0.5 * s : 0);
    const pad = 0.2 * s, clefW = 3.4 * s, timeW = 2.4 * s, brace = both ? 1.5 * s : 0;
    const under = V.r ? o.under || "" : "", size = 1.7 * s, wordSize = 1.55 * s;
    const sharp = (p) => (p.alter > 0 ? "♯" : p.alter < 0 ? "♭" : "");
    const label = (n) => (n.rest || n.held || !n.ps.length ? "" : under === "sol" ? T.FIX[n.ps[n.ps.length - 1].letter] + sharp(n.ps[n.ps.length - 1]) : under === "num" ? "" : under === "abc" ? n.ps[n.ps.length - 1].letter + sharp(n.ps[n.ps.length - 1]) : under === "words" ? n.w || "" : "");
    if (V.r) V.r.flat().forEach((n) => { n.src = song.line.notes[n.i].ps[song.line.notes[n.i].ps.length - 1]; });
    // 每一小節：有哪些開始的時間、之間要多寬
    const cells = bars.map((b, i) => {
      const at = [...new Set([...(V.r ? V.r[i] : []), ...(V.l ? V.l[i] : [])].map((n) => Math.round(n.at * 1e4) / 1e4))].sort((x, y) => x - y);
      const ns = [...(V.r ? V.r[i] : []), ...(V.l ? V.l[i] : [])];
      const gaps = at.map((t, k) => {
        const to = k + 1 < at.length ? at[k + 1] : b.at + b.len, d = to - t;
        let w = 2.2 * Math.pow(1.36, Math.log2(Math.max(d, 0.25) / 0.25)) * s;
        const here = ns.filter((n) => Math.abs(n.at - t) < 1e-3), next = k + 1 < at.length ? ns.filter((n) => Math.abs(n.at - at[k + 1]) < 1e-3) : [];
        if (next.some((n) => n.ps.some((p) => p.show))) w += 1.15 * s;
        if (here.some((n) => !n.rest && dotted(n.dur))) w += 0.5 * s;
        // 下面寫的字對齊音符的中間：這個字的一半，加下一個字的一半，再留一點空
        const wide = (list) => Math.max(0, ...list.map((n) => (V.r && n.hand === "r" ? textW(label(n), under === "words" ? wordSize : size) : 0))), mine = wide(here);
        if (mine) w = Math.max(w, (mine + (wide(next) || mine)) / 2 + 0.72 * s);
        return w;
      });
      const head = ns.some((n) => Math.abs(n.at - b.at) < 1e-3 && n.ps.some((p) => p.show)) ? 1.1 * s : 0;
      return { at, gaps, head, w: gaps.reduce((x, y) => x + y, 0) + head + 1.5 * s };
    });
    // 一開始不完整的小節，和第一小節同一行
    const w = cells.map((c) => c.w), left0 = brace + pad;
    if (song.pu && w.length > 1) { w[1] += w[0]; w[0] = 0; }
    const lines = rowsOf(song, w, left0 + clefW + sigW + timeW + 0.6 * s, left0 + clefW + sigW + 0.6 * s, W - 0.3 * s);

    let y = 0;
    const svg = [], marks = [], xs = [], rows = [];
    const lineGap = (o.gap || 3.2) * s;
    lines.forEach(([a, z], li) => {
      const head = left0 + clefW + sigW + (li ? 0 : timeW) + 0.6 * s, own = cells.slice(a, z), natural = own.reduce((q, c) => q + c.w, 0);
      let k = (W - 0.3 * s - head) / natural;
      if (li === lines.length - 1 && k > 1.45) k = 1.2; // 最後一行很短就不要硬撐
      const slim = Math.max(0.8, Math.min(1, k * k)); // 這一行擠一點的時候，下面寫的字也小一點，才不會黏在一起
      // 先放好每個音的位置
      let x = head;
      const at = new Map(), edge = [];
      own.forEach((c, i) => {
        const b0 = x;
        let q = x + (c.head + 0.95 * s) * Math.min(k, 1.35);
        const room = c.w * k - (c.head + 0.95 * s) * Math.min(k, 1.35) - 0.35 * s, sum = c.gaps.reduce((m, n) => m + n, 0);
        c.at.forEach((t, j) => { at.set(t, q); xs.push({ at: t, x: q + 0.59 * s, line: li }); q += (c.gaps[j] / sum) * room; });
        x += c.w * k;
        edge.push({ bar: a + i, x0: b0, x1: x });
      });
      const X = (n) => at.get(Math.round(n.at * 1e4) / 1e4);
      // 一隻手一行：先算符桿、最高和最低的地方
      const part = (bars1, mid) => {
        const list = bars1.slice(a, z).flat(), info = new Map();
        bars1.slice(a, z).forEach((bar, i) => {
          for (const run of beams(bar, bars[a + i].at < song.pu - EPS ? bars[a + i].at - (group(song) - (bars[a + i].len % group(song) || group(song))) : bars[a + i].at, group(song))) {
            const ys = run.flatMap((n) => n.ps.map((p) => p.y)), up = Math.max(...ys) + Math.min(...ys) > 4 + EPS || (Math.abs(Math.max(...ys) + Math.min(...ys) - 4) < EPS && mid === "up");
            const first = run[0], last = run[run.length - 1], tip = (n) => (up ? Math.min(...n.ps.map((p) => p.y)) : Math.max(...n.ps.map((p) => p.y)));
            const x0 = X(first) + (up ? 1.18 * s : 0), x1 = X(last) + (up ? 1.18 * s : 0);
            let slope = Math.max(-0.5, Math.min(0.5, (tip(last) - tip(first)) * 0.45)), len = 3.25;
            const line = (n) => tip(first) + (up ? -len : len) + slope * ((X(n) + (up ? 1.18 * s : 0) - x0) / (x1 - x0 || 1));
            // 每一根符桿至少要夠長
            let push = 0;
            for (const n of run) { const gap = up ? tip(n) - line(n) : line(n) - tip(n); push = Math.max(push, 2.7 - gap); }
            const yy = (n) => line(n) + (up ? -push : push);
            run.forEach((n, j) => info.set(n.id, { up, end: yy(n), beam: { run, j, x0, x1, y0: yy(first), y1: yy(last) } }));
          }
        });
        for (const n of list) {
          if (n.rest || info.has(n.id)) continue;
          const hi = Math.min(...n.ps.map((p) => p.y)), lo = Math.max(...n.ps.map((p) => p.y)), up = hi + lo > 4 + EPS;
          if (n.dur >= 4 - EPS) { info.set(n.id, { up, none: true }); continue; }
          let end = up ? Math.min(hi - 3.5, 2) : Math.max(lo + 3.5, 2);
          if (n.dur < 0.5 - EPS) end += up ? -0.3 : 0.3;
          info.set(n.id, { up, end });
        }
        let hi = 0, lo = 4;
        for (const n of list) { if (n.rest) continue; const q = info.get(n.id); for (const p of n.ps) { hi = Math.min(hi, p.y - 0.5); lo = Math.max(lo, p.y + 0.5); } if (!q.none) { hi = Math.min(hi, q.end); lo = Math.max(lo, q.end); } }
        return { list, info, hi, lo };
      };
      const R = V.r ? part(V.r, "") : null, L = V.l ? part(V.l, "") : null, A = R || L;
      // 上面要留多少：指法、和弦的名字、第幾句
      const fing = o.fingers && R && R.list.some((n) => n.f), over = (fing ? 1.75 : 0) + (o.chords ? 1.9 : 0) + (o.mark ? 1.5 : 0);
      const top = y + (-A.hi + 0.6 + over) * s, y1 = top;
      const texts = under ? 2.15 : 0;
      const y2 = both ? y1 + (Math.max(4, R.lo) + texts + 1.5 + Math.max(0, -L.hi) + 1.1) * s : 0;
      const bottom = both ? y2 + Math.max(4, L.lo) * s : y1 + (Math.max(4, A.lo) + (R ? texts : 0)) * s;
      const five = (yy) => `<path class="ms-lines" d="${[0, 1, 2, 3, 4].map((i) => `M${f(left0)} ${f(yy + i * s)}H${f(x)}`).join("")}"/>`;
      svg.push(`<g class="ms-row" data-row="${li}">`);
      const phr = []; // 每一句在這一行的哪一段（底色、選句子用）
      svg.push(five(y1) + (both ? five(y2) : ""));
      const Y0 = y1, Y1 = both ? y2 + 4 * s : y1 + 4 * s;
      if (both) svg.push(`<path class="ms-brace" d="${G.brace.d}" transform="translate(${f(brace - 0.55 * s)} ${f(Y1)}) scale(${f((s / 100) * 1.9)} ${f((Y1 - Y0) / 400)})"/><path class="ms-bar" d="M${f(left0)} ${f(Y0)}V${f(Y1)}"/>`);
      // 譜號、調號、拍號
      const start = (yy, treble) => {
        const c = left0 + 0.5 * s;
        let q = `<g class="ms-tap" data-k="${treble ? "clefG" : "clefF"}">${hit(c - 0.2 * s, yy - 1.4 * s, 2.9 * s, 6.6 * s)}${glyph(treble ? "clefG" : "clefF", c, yy + (treble ? 3 : 1) * s, s, "ms-ink")}</g>`;
        const list = sig > 0 ? SHARP_AT.slice(0, sig) : FLAT_AT.slice(0, -sig);
        if (list.length) q += `<g class="ms-tap" data-k="key">${hit(left0 + clefW - 0.1 * s, yy - 0.6 * s, sigW + 0.2 * s, 5.2 * s)}${list.map((st, i) => glyph(sig > 0 ? "sharp" : "flat", left0 + clefW + i * 0.98 * s, yy + ((38 - st) / 2 + (treble ? 0 : 1)) * s, s, "ms-ink")).join("")}</g>`;
        if (!li) { const [n, m] = song.t.split("/"), tx = left0 + clefW + sigW; q += `<g class="ms-tap" data-k="time">${hit(tx - 0.1 * s, yy - 0.4 * s, 2.1 * s, 4.8 * s)}${[[n, 1], [m, 3]].map(([d, k2]) => [...d].map((c1, i) => glyph("t" + c1, tx + i * 1.7 * s, yy + k2 * s, s, "ms-ink")).join("")).join("")}</g>`; }
        return q;
      };
      svg.push(start(y1, Boolean(V.r)));
      if (both) svg.push(start(y2, false));
      // 小節線
      edge.forEach((e, i) => {
        const last = a + i === bars.length - 1, xx = e.x1;
        if (last) svg.push(`<path class="ms-bar" d="M${f(xx - 0.62 * s)} ${f(Y0)}V${f(Y1)}"/><path class="ms-end" d="M${f(xx - 0.21 * s)} ${f(Y0)}V${f(Y1)}" stroke-width="${f(0.42 * s)}"/>`);
        else svg.push(`<path class="ms-bar" d="M${f(xx)} ${f(Y0)}V${f(Y1)}"/>`);
      });
      const drawPart = (P, yy, hand) => {
        const doneBeam = new Set();
        P.list.forEach((n, idx) => {
          const x0 = X(n), q = P.info.get(n.id), cls = `ms-n is-${hand}${n.rest ? " is-rest" : ""}`;
          let out = "";
          if (n.rest) {
            const kd = kindOf(n.dur), bar = bars[n.bar], whole = Math.abs(n.dur - bar.len) < EPS && n.dur >= 1.5 - EPS && bar.len >= song.beats - EPS;
            const e = edge[n.bar - a], rx = whole ? (e.x0 + e.x1) / 2 - 0.55 * s : x0, id = whole ? "r1" : "r" + kd, ry = whole || kd === 1 ? 1 : kd === 2 ? 2 : 2;
            out = glyph(id, rx, yy + ry * s, s, "ms-ink");
            if (!whole && dotted(n.dur)) out += glyph("dot", rx + (G[id].w / 100 + 0.35) * s, yy + 1.5 * s, s, "ms-ink");
            svg.push(`<g class="${cls} ms-tap" data-k="rest" data-n="${n.id}">${hit(rx - 0.4 * s, yy + 0.2 * s, 1.9 * s, 3.6 * s)}${out}</g>`);
            marks.push({ id: n.id, at: n.at, dur: n.dur, hand, rest: true, x: rx + 0.55 * s, y: yy + 2 * s, line: li, bar: n.bar, ps: [] });
            return;
          }
          const kd = kindOf(n.dur), headId = kd === 1 ? "whole" : kd === 2 ? "half" : "black", hw = (G[headId].w / 100) * s;
          // 加線
          for (const p of n.ps) { for (let l = -1; l >= p.y - EPS; l--) out += `<path class="ms-ledger" d="M${f(x0 - 0.36 * s)} ${f(yy + l * s)}h${f(hw + 0.72 * s)}"/>`; for (let l = 5; l <= p.y + EPS; l++) out += `<path class="ms-ledger" d="M${f(x0 - 0.36 * s)} ${f(yy + l * s)}h${f(hw + 0.72 * s)}"/>`; }
          // 臨時記號
          let ax = 0;
          for (const p of n.ps) if (p.show) { const id = p.alter > 0 ? "sharp" : p.alter < 0 ? "flat" : "natural"; out += glyph(id, x0 - (1.2 + ax) * s, yy + p.y * s, s, "ms-ink"); ax += 0.9; }
          if (!q.none) { const px = q.up ? x0 + hw - 0.06 * s : x0 + 0.06 * s, py = yy + (q.up ? Math.max(...n.ps.map((p) => p.y)) - 0.17 : Math.min(...n.ps.map((p) => p.y)) + 0.17) * s; out += `<path class="ms-stem" d="M${f(px)} ${f(py)}V${f(yy + q.end * s)}"/>`; if (!q.beam && n.dur < 1 - EPS) out += glyph((n.dur < 0.5 - EPS ? "f16" : "f8") + (q.up ? "u" : "d"), q.up ? px - 0.06 * s : px - 0.06 * s, yy + q.end * s, s, "ms-ink"); }
          for (const p of n.ps) { out += glyph(headId, x0, yy + p.y * s, s, "ms-head"); if (dotted(n.dur)) out += glyph("dot", x0 + hw + 0.4 * s, yy + (p.y % 1 === 0 ? p.y - 0.5 : p.y) * s, s, "ms-ink"); }
          const hi = Math.min(...n.ps.map((p) => p.y)), lo = Math.max(...n.ps.map((p) => p.y));
          const tall = q.none ? [hi - 0.5, lo + 0.5] : [Math.min(hi - 0.5, q.end), Math.max(lo + 0.5, q.end)];
          svg.push(`<g class="${cls} ms-tap" data-k="note" data-n="${n.id}">${hit(x0 - 0.45 * s, yy + tall[0] * s - 0.1 * s, hw + 0.9 * s, (tall[1] - tall[0] + 0.2) * s)}<ellipse class="ms-glow" cx="${f(x0 + hw / 2)}" cy="${f(yy + ((hi + lo) / 2) * s)}" rx="${f(1.15 * s)}" ry="${f((lo - hi) / 2 * s + 0.98 * s)}"/>${out}</g>`);
          if (q.beam && !doneBeam.has(q.beam.run)) { doneBeam.add(q.beam.run); svg.push(beamSVG(q.beam, q.up, X, yy, s)); }
          marks.push({ id: n.id, at: n.at, dur: n.dur, hand, held: Boolean(n.held), x: x0 + hw / 2, y: yy + (hi + lo) / 2 * s, line: li, bar: n.bar, ps: n.ps.map((p) => p.midi), i: n.i });
          // 指法、下面的字
          if (hand === "r" && fing && n.f && (!(o.fingers instanceof Set) || o.fingers.has(n.i))) svg.push(`<text class="ms-fing" data-n="${n.id}" x="${f(x0 + hw / 2)}" y="${f(yy + Math.min(-0.75, tall[0] - 0.55) * s)}" font-size="${f(1.5 * s)}">${n.f}</text>`);
          const t = hand === "r" ? label(n) : "";
          if (t) svg.push(`<text class="ms-under is-${under}" x="${f(x0 + hw / 2)}" y="${f(yy + (Math.max(4, P.lo) + 1.85) * s)}" font-size="${f((under === "words" ? wordSize : size) * slim)}" data-n="${n.id}">${esc(t.replace(/-$/, ""))}${/-$/.test(t) ? '<tspan class="ms-hy">-</tspan>' : ""}</text>`);
          if (hand === "r" && under === "num" && !n.held) svg.push(jianSmall(n.src, x0 + hw / 2, yy + (Math.max(4, P.lo) + 1.75) * s, size, n.id));
          // 連結線
          if (n.tie) {
            const next = (hand === "r" ? V.r : V.l).flat().find((k3) => Math.abs(k3.at - (n.at + n.dur)) < 1e-3), same = next && at.has(Math.round(next.at * 1e4) / 1e4);
            for (const p of n.ps) { const below = q.up, ya = yy + (p.y + (below ? 0.72 : -0.72)) * s, xa = x0 + hw * 0.62, xb = same ? X(next) + hw * 0.38 : x - 0.4 * s; svg.push(arc(xa, xb, ya, below ? 1 : -1, s)); }
          }
          if (n.held && idx === 0) for (const p of n.ps) { const below = q.up; svg.push(arc(x0 - 1.7 * s, x0 + hw * 0.38, yy + (p.y + (below ? 0.72 : -0.72)) * s, below ? 1 : -1, s)); }
        });
      };
      if (R) drawPart(R, y1, "r");
      if (L) drawPart(L, both ? y2 : y1, "l");
      // 和弦的名字
      if (o.chords && song.h) {
        const cy = y1 + (A.hi - 0.55 - (fing ? 1.75 : 0)) * s;
        T.chords(song.h, bars, song.beats).slice(a, z).flat().forEach((c) => { if (c.at < song.pu - EPS) return; svg.push(`<text class="ms-chord ms-tap" data-k="chord" data-c="${c.c}" x="${f(near(xs, c.at, li) - 0.59 * s)}" y="${f(cy)}" font-size="${f(1.65 * s)}">${T.chordName(c.c, song.k)}</text>`); });
      }
      // 小節的編號（每一行的第一個）
      if (a > (song.pu ? 1 : 0)) svg.push(`<text class="ms-no" x="${f(left0)}" y="${f(y1 - 0.75 * s)}" font-size="${f(1.15 * s)}">${a + (song.pu ? 0 : 1)}</text>`);
      // 每一句
      song.phrases.forEach((p) => { const t0 = bars[a].at, t1 = bars[z - 1].at + bars[z - 1].len, from = Math.max(p.from, t0), to = Math.min(p.to, t1); if (to - from < EPS) return; const x0 = from <= t0 + EPS ? left0 : near(xs, from, li) - 1.5 * s, x1 = to >= t1 - EPS ? x : near(xs, to, li) - 1.5 * s; phr.push({ i: p.i, x: x0, w: x1 - x0, start: from === p.from }); });
      rows.push({ y: y1 - (-A.hi + 0.6 + over) * s, top: y1 + Math.min(0, A.hi) * s, y0: Y0, y1: Y1, bottom, from: bars[a].at, to: bars[z - 1].at + bars[z - 1].len, bars: [a, z], phrases: phr, x0: left0, x1: x });
      svg.push("</g>");
      y = bottom + lineGap;
    });
    const H = y - lineGap + 0.8 * s;
    return { svg: wrap(svg.join(""), W, H, "staff", o), w: W, h: H, s, rows, marks, xs, kind: "staff" };
  }
  // 橫桿：八分音符一條，十六分音符兩條
  function beamSVG(b, up, X, yy, s) {
    const { run, x0, x1, y0, y1 } = b, th = 0.5 * s, sx = (n) => X(n) + (up ? 1.18 * s - 0.06 * s : 0.06 * s), k = (y1 - y0) / (x1 - x0 || 1), at = (x) => yy + (y0 + k * (x - x0)) * s, dir = up ? 1 : -1;
    const bar = (xa, xb, lv) => { const o1 = lv * 0.75 * s * dir; return `<path class="ms-beam" d="M${f(xa)} ${f(at(xa) + o1)}L${f(xb)} ${f(at(xb) + o1)}v${f(th * dir)}L${f(xa)} ${f(at(xa) + o1 + th * dir)}Z"/>`; };
    let out = bar(sx(run[0]) - 0.06 * s, sx(run[run.length - 1]) + 0.06 * s, 0);
    run.forEach((n, i) => {
      if (n.dur >= 0.5 - EPS) return;
      const next = run[i + 1], prev = run[i - 1], xn = sx(n);
      if (next && next.dur < 0.5 - EPS) out += bar(xn - 0.06 * s, sx(next) + 0.06 * s, 1);
      else if (!(prev && prev.dur < 0.5 - EPS)) out += prev ? bar(xn - 1.15 * s, xn + 0.06 * s, 1) : bar(xn - 0.06 * s, xn + 1.15 * s, 1);
    });
    return `<g class="ms-beams" data-n="${run.map((n) => n.id).join(" ")}">${out}</g>`;
  }
  const arc = (xa, xb, y, dir, s) => { const w = xb - xa, h = Math.min(1.5, 0.55 + w / s * 0.07) * s * dir, t = 0.2 * s * dir; return `<path class="ms-arc ms-tap" data-k="tie" d="M${f(xa)} ${f(y)}C${f(xa + w * 0.25)} ${f(y + h)} ${f(xb - w * 0.25)} ${f(y + h)} ${f(xb)} ${f(y)}C${f(xb - w * 0.25)} ${f(y + h + t)} ${f(xa + w * 0.25)} ${f(y + h + t)} ${f(xa)} ${f(y)}Z"/>`; };
  const hit = (x, y, w, h) => `<rect class="ms-hit" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/>`;
  // 第 beat 拍在這一行的哪裡
  function near(xs, at, line) {
    let a = null, b = null;
    for (const q of xs) { if (q.line !== line) continue; if (q.at <= at + EPS) a = q; else { b = q; break; } }
    if (!a) return b ? b.x : 0;
    if (!b || at - a.at < EPS) return a.x;
    return a.x + ((b.x - a.x) * (at - a.at)) / (b.at - a.at);
  }
  // 寫在五線譜下面的小簡譜
  function jianSmall(p, x, y, size, id) {
    const dot = (yy) => `<circle cx="${f(x)}" cy="${f(yy)}" r="${f(size * 0.09)}"/>`;
    return `<g class="ms-under is-num" data-n="${id}"><text x="${f(x)}" y="${f(y)}" font-size="${f(size)}">${p.acc > 0 ? '<tspan class="ms-acc">♯</tspan>' : p.acc < 0 ? '<tspan class="ms-acc">♭</tspan>' : ""}${p.deg}</text>${p.oct > 0 ? dot(y - size * 0.86) : p.oct < 0 ? dot(y + size * 0.22) : ""}</g>`;
  }

  // ---------- 簡譜 ----------
  // 一拍一樣寬：看得出來哪裡長、哪裡短。o：{ width, d（數字多大）, fit（空靈鼓的敲法：整首、哪些音要移）, under, have（這顆鼓有的音，沒有的畫淡） }
  function jian(song, o) {
    const d = o.d || 30, W = o.width, bars = song.line.bars, notes = song.line.notes, small = Math.min(...notes.map((n) => n.dur).concat([1])), under = o.under || "";
    const label = (n) => (n.rest || n.held ? "" : under === "sol" ? T.SOL[n.show[n.show.length - 1].deg] : under === "words" ? n.w || "" : "");
    const F = o.fit || { shift: 0 }, moved = (n) => F.shift + (F.oct ? F.oct[n.i] : 0);
    const list = notes.map((n) => ({ ...n, id: "r" + n.i, show: n.ps.map((p) => (moved(n) ? T.degree(T.semi(p) + moved(n)) : p)).sort((a, b) => T.semi(a) - T.semi(b)) }));
    const size = d * 0.52, wordSize = d * 0.5;
    // 一拍多寬：最短的音也要放得下數字，下面的字也不能疊在一起
    let beat = Math.max(d * 1.42, (d * (small < 0.5 - EPS ? 0.72 : 0.8)) / small);
    if (label) list.forEach((n) => { const t = label(n); if (t) beat = Math.max(beat, (textW(t, under === "words" ? wordSize : size) + d * 0.14) / Math.max(n.dur, 0.25)); });
    beat = Math.min(beat, d * 3.4);
    const pad = d * 0.55, w = bars.map((b) => b.len * beat + pad * 1.5);
    if (song.pu && w.length > 1) { w[1] += w[0]; w[0] = 0; }
    const lines = rowsOf(song, w, 0, 0, W - d * 0.2);
    const svg = [], marks = [], xs = [], rows = [];
    let y = 0;
    const have = o.have ? new Set(o.have) : null;
    lines.forEach(([a, z], li) => {
      const own = bars.slice(a, z), nat = own.reduce((q, b) => q + b.len * beat + pad * 1.5, 0);
      let k = (W - d * 0.2) / nat;
      if (li === lines.length - 1 && k > 1.45) k = 1.15;
      const B = beat * k, P = pad * k, inRow = list.slice(own[0].notes[0], own[own.length - 1].notes[1]);
      const stack = Math.max(1, ...inRow.map((n) => n.show.length)), high = Math.max(0, ...inRow.map((n) => (n.show.length ? n.show[n.show.length - 1].oct : 0))), low = Math.max(0, ...inRow.map((n) => (n.show.length ? -n.show[0].oct : 0)));
      const ups = 0.24 + high * 0.2 + (stack - 1) * 1.02 + (o.mark ? 0.52 : 0), base = y + (0.76 + ups) * d;
      const downs = 0.34 + low * 0.2 + (under ? 0.86 : 0), bottom = base + downs * d;
      const phr = [];
      svg.push(`<g class="ms-row is-jian" data-row="${li}">`);
      let x = d * 0.1;
      const mid = base - d * 0.36, X = new Map();
      own.forEach((b, i) => {
        const x0 = x + P * 0.75;
        list.slice(b.notes[0], b.notes[1]).forEach((n) => { const nx = x0 + (n.at - b.at) * B + Math.min(B * 0.5, B * n.dur * 0.5); X.set(n.id, nx); xs.push({ at: n.at, x: nx, line: li }); });
        x += b.len * B + P * 1.5;
        const last = a + i === bars.length - 1;
        svg.push(last ? `<path class="ms-bar" d="M${f(x - d * 0.2)} ${f(mid - d * 0.5)}v${f(d)}"/><path class="ms-end" stroke-width="${f(d * 0.12)}" d="M${f(x - d * 0.06)} ${f(mid - d * 0.5)}v${f(d)}"/>` : `<path class="ms-bar" d="M${f(x)} ${f(mid - d * 0.5)}v${f(d)}"/>`);
        // 底線：同一拍的連在一起
        const inBar = list.slice(b.notes[0], b.notes[1]), size0 = group(song), off = b.at < song.pu - EPS ? b.at - (size0 - (b.len % size0 || size0)) : b.at;
        for (const lv of [0.5, 0.25]) {
          let run = null;
          const flush = () => { if (run) svg.push(`<path class="ms-under-line" d="M${f(run[0] - d * 0.29)} ${f(base + d * (lv === 0.5 ? 0.15 : 0.25))}H${f(run[1] + d * 0.29)}"/>`); run = null; };
          let cell = -1;
          for (const n of inBar) {
            const c = Math.floor((n.at - off + EPS) / size0), short = lv === 0.5 ? n.dur < 1 - EPS : n.dur < 0.5 - EPS, nx = X.get(n.id);
            if (c !== cell) flush();
            cell = c;
            if (!short) { flush(); continue; }
            run = run ? [run[0], nx] : [nx, nx];
          }
          flush();
        }
        inBar.forEach((n) => {
          const nx = X.get(n.id), lineN = n.dur < 0.5 - EPS ? 2 : n.dur < 1 - EPS ? 1 : 0, gone = have && n.show.some((p) => !have.has(T.semi(p)));
          let out = "";
          const one = (p, by, lowest) => {
            const dots = Array.from({ length: Math.abs(p.oct) }, (_, q) => `<circle cx="${f(nx)}" cy="${f(p.oct > 0 ? by - d * (0.88 + q * 0.19) : by + d * ((lowest ? 0.2 + lineN * 0.1 : 0.14) + q * 0.19))}" r="${f(d * 0.068)}"/>`).join("");
            return `<text class="ms-num" x="${f(nx)}" y="${f(by)}" font-size="${f(d)}">${p.deg}</text>${p.acc ? `<text class="ms-num-acc" x="${f(nx - d * 0.36)}" y="${f(by - d * 0.36)}" font-size="${f(d * 0.6)}">${p.acc > 0 ? "♯" : "♭"}</text>` : ""}${dots}`;
          };
          if (n.rest) out = `<text class="ms-num" x="${f(nx)}" y="${f(base)}" font-size="${f(d)}">0</text>`;
          else n.show.forEach((p, q) => (out += one(p, base - q * d * 1.02, q === 0)));
          // 附點、延長的橫線
          const whole = Math.floor(n.dur + EPS), extra = n.dur - whole;
          if (n.dur < 1 - EPS ? dotted(n.dur) : Math.abs(extra - 0.5) < EPS && whole === 1) out += `<circle cx="${f(nx + d * 0.42)}" cy="${f(mid + d * 0.02)}" r="${f(d * 0.062)}"/>`;
          else if (whole > 1) {
            const step = (n.at - b.at) * B + x0;
            for (let q = 1; q < whole; q++) out += `<path class="ms-dash" d="M${f(step + q * B + B * 0.5 - d * 0.23)} ${f(mid)}h${f(d * 0.46)}"/>`;
          }
          const top = base - (n.show.length || 1) * d * 1.02 + d * 0.12;
          svg.push(`<g class="ms-n is-r${n.rest ? " is-rest" : ""}${gone ? " is-gone" : ""} ms-tap" data-k="${n.rest ? "rest" : "note"}" data-n="${n.id}">${hit(nx - Math.min(d * 0.52, B * n.dur * 0.5 + d * 0.1), top - d * 0.18, Math.min(d * 1.04, B * n.dur + d * 0.2), base - top + d * 0.5)}<rect class="ms-glow" x="${f(nx - d * 0.42)}" y="${f(top - d * 0.14)}" width="${f(d * 0.84)}" height="${f(base - top + d * 0.3)}" rx="${f(d * 0.24)}"/>${out}</g>`);
          marks.push({ id: n.id, at: n.at, dur: n.dur, hand: "r", rest: n.rest, held: Boolean(n.held), x: nx, y: base - d * 0.35, line: li, bar: n.bar, i: n.i, semi: n.show.map(T.semi) });
          const t = label(n);
          if (t) svg.push(`<text class="ms-under is-${under}" x="${f(nx)}" y="${f(base + (0.34 + low * 0.2 + 0.56) * d)}" font-size="${f(under === "words" ? wordSize : size)}" data-n="${n.id}">${esc(t.replace(/-$/, ""))}${/-$/.test(t) ? '<tspan class="ms-hy">-</tspan>' : ""}</text>`);
          if (n.tie) { const nn = list[n.i + 1], there = nn && nn.bar < z; const xb = there ? null : x - d * 0.3; marks.push({ tie: [n.id, there ? nn.id : null, xb], line: li, y: base - (n.show.length - 1) * d * 1.02 - d * (0.92 + (n.show.length && n.show[n.show.length - 1].oct > 0 ? 0.18 : 0)) }); }
        });
      });
      // 連結線（兩個音都放好才畫得出來）
      for (let i = marks.length - 1; i >= 0; i--) { const m = marks[i]; if (!m.tie) continue; marks.splice(i, 1); const xa = X.get(m.tie[0]) + d * 0.08, xb = m.tie[1] ? X.get(m.tie[1]) - d * 0.08 : m.tie[2]; svg.push(arc(xa, xb, m.y, -1, d * 0.36)); }
      if (inRow[0] && inRow[0].held) svg.push(arc(d * 0.1, X.get(inRow[0].id) - d * 0.08, base - d * 0.92, -1, d * 0.36));
      if (a > (song.pu ? 1 : 0)) svg.push(`<text class="ms-no" x="${f(d * 0.06)}" y="${f(base - d * 1.12)}" font-size="${f(d * 0.38)}">${a + (song.pu ? 0 : 1)}</text>`);
      song.phrases.forEach((p) => { const t0 = own[0].at, t1 = own[own.length - 1].at + own[own.length - 1].len, from = Math.max(p.from, t0), to = Math.min(p.to, t1); if (to - from < EPS) return; const x0 = from <= t0 + EPS ? 0 : near(xs, from, li) - d * 0.55, x1 = to >= t1 - EPS ? x : near(xs, to, li) - d * 0.55; phr.push({ i: p.i, x: x0, w: x1 - x0, start: from === p.from }); });
      rows.push({ y, top: y + (o.mark ? 0.52 : 0) * d, y0: mid - d * 0.5, y1: mid + d * 0.5, bottom, from: own[0].at, to: own[own.length - 1].at + own[own.length - 1].len, bars: [a, z], phrases: phr, x0: 0, x1: x });
      svg.push("</g>");
      y = bottom + (o.gap === undefined ? 0.75 : o.gap) * d;
    });
    const H = y - (o.gap === undefined ? 0.75 : o.gap) * d + d * 0.12;
    return { svg: wrap(svg.join(""), W, H, "jian", o), w: W, h: H, s: d / 3, rows, marks, xs, kind: "jian" };
  }
  const wrap = (inner, w, h, cls, o) => `<svg class="ms ms-${cls}" viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}"${o.label ? ` role="img" aria-label="${esc(o.label)}"` : ' aria-hidden="true"'}>${inner}</svg>`;
  // 現在彈到第幾拍：在哪一行、哪裡
  function place(sheet, beat) {
    const li = Math.max(0, sheet.rows.findIndex((r) => beat < r.to - EPS)), r = beat >= sheet.rows[sheet.rows.length - 1].to - EPS ? sheet.rows.length - 1 : li;
    return { line: r, x: near(sheet.xs, Math.min(beat, sheet.rows[r].to), r) };
  }

  const api = { staff, jian, place, voices, leftOwn, breakLines, rowsOf, beams, kindOf, dotted, near, textW };
  g.MusicScore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/play.js ---- */
(function (g) {
  "use strict";
  // 音樂課：彈一首歌（2026-12-31）。這裡只管時間、該彈哪個音、彈得對不對，不畫畫面。
  // 時間的單位是「拍」（四分音符）。發聲的事交給 o.sound（js/music/sound.js；測試的時候給假的）
  const T = g.MusicTheory || (typeof require !== "undefined" && require("./theory.js"));
  const M = g.MusicScore || (typeof require !== "undefined" && require("./score.js"));
  const EPS = 1e-6;
  const round = (v) => Math.round(v * 1e4) / 1e4;

  // ---------- 要彈的音 ----------
  // o：{ inst: piano／drum, left, kind, key, fit（MusicTheory.fit 算好的敲法） }。回傳 [{ at, dur, ps:[midi], hand, ids:[譜上的哪幾個] }]，照時間排
  function events(song, o) {
    const out = [];
    const put = (list, hand) => {
      let last = null;
      for (const n of list) {
        if (n.rest) { last = null; continue; }
        if (n.held && last) { last.dur = round(n.at + n.dur - last.at); last.ids.push(n.id); continue; } // 連起來的音：不用再按一次
        out.push((last = { at: round(n.at), dur: n.dur, ps: n.ps, hand, ids: [n.id], i: n.i, f: n.f, bar: n.bar }));
      }
    };
    if (o.inst === "drum") {
      const F = o.fit || { shift: 0 }, base = T.drumDo(o.kind, o.key) + F.shift, have = new Set(T.DRUMS[o.kind].s.map((s) => s + T.drumDo(o.kind, o.key)));
      put(song.line.notes.map((n) => ({ ...n, id: "r" + n.i, ps: n.ps.map((p) => base + T.semi(p) + (F.oct ? F.oct[n.i] : 0)).filter((m) => have.has(m)) })), "r");
      return out.filter((e) => e.ps.length);
    }
    const V = M.voices(song, { hands: "b", left: song.l && (o.left === "own" || !o.left) ? "own" : o.left || "one" });
    put(V.r.flat().map((n) => ({ ...n, ps: n.ps.map((p) => p.midi), f: song.line.notes[n.i].f })), "r");
    put(V.l.flat().map((n) => ({ ...n, ps: n.ps.map((p) => p.midi) })), "l");
    return out.sort((a, b) => a.at - b.at || (a.hand < b.hand ? 1 : -1));
  }
  // 左手每個音用哪根手指：手放在「家」的位置，小指在最低音
  function leftFinger(ps, home) {
    const w = (m) => { const q = T.write(m, "C"); return q ? q.step : 0; };
    if (ps.length > 1) { const a = ps.map(w).sort((x, y) => x - y); return ps.map((m) => { const d = w(m) - a[0], all = a[a.length - 1] - a[0]; return d === 0 ? 5 : w(m) === a[a.length - 1] ? 1 : a[1] - a[0] >= 3 ? 2 : all >= 5 ? 3 : 3; }); }
    const d = w(ps[0]) - w(home[0]);
    return [Math.max(1, Math.min(5, 5 - Math.max(0, d)))];
  }
  // 只寫重要的指法：每一句的第一個音、手換位置的地方（手指差幾根，和音差幾級不一樣）
  function keyFingers(song) {
    const out = new Set();
    let p = null;
    for (const n of song.line.notes) {
      if (n.rest || n.held || !n.f) continue;
      const q = n.ps[n.ps.length - 1], step = q.deg + 7 * q.oct;
      if (!p || p.ph !== n.ph || n.f - p.f !== step - p.step) out.add(n.i);
      p = { ph: n.ph, f: n.f, step };
    }
    return out;
  }
  // 同一個時間一起彈的，合成一組
  function groups(list) {
    const out = [];
    for (const e of list) { const q = out[out.length - 1]; if (q && Math.abs(q.at - e.at) < 1e-3) q.ev.push(e), (q.dur = Math.max(q.dur, e.dur)); else out.push({ at: e.at, dur: e.dur, ev: [e] }); }
    out.forEach((q) => { q.ps = [...new Set(q.ev.flatMap((e) => e.ps))].sort((a, b) => a - b); q.ids = q.ev.flatMap((e) => e.ids); });
    return out;
  }
  // 彈的速度：一分鐘幾個四分音符 → 一拍幾秒
  const secs = (song, pace) => 60 / (song.q * pace);

  // ---------- 聽一遍（也是跟著拍子的底） ----------
  // 排好要出的聲音，一次只排前面一小段，停下來才不會還在響
  class Clock {
    // o：{ sound, from, to, spb（一拍幾秒）, list, voice(e) → 要不要出聲（0–1）, beat 拍號一小節幾拍, tick 要不要節拍器, lead 先數幾拍, loop, onEnd, onLoop }
    constructor(o) {
      Object.assign(this, o);
      this.k = 0;
      this.turn = 0;
      this.len = this.to - this.from;
    }
    start() {
      const s = this.sound;
      this.t0 = s.now() + 0.09 + (this.lead || 0) * this.spb; // 從 from 開始的那一刻
      this.next = this.list.filter((e) => e.at >= this.from - EPS && e.at < this.to - EPS);
      this.i = 0;
      this.click = -(this.lead || 0);
      this.on = true;
      this.pump();
      this.timer = setInterval(() => this.pump(), 30);
      return this;
    }
    // 現在是第幾拍（負的：還在數拍子）
    beat(at = this.sound.now() - this.sound.delay()) {
      return this.on || this.held !== undefined ? this.from + (this.held !== undefined ? this.held : (at - this.t0) / this.spb - this.turn * this.len) : this.from;
    }
    time(beat, turn = this.turn) { return this.t0 + (turn * this.len + beat - this.from) * this.spb; }
    pump() {
      if (!this.on) return;
      const s = this.sound, now = s.now(), far = now + 0.16;
      for (;;) {
        const e = this.next[this.i];
        if (e) {
          const t = this.time(e.at, this.laps || 0);
          if (t > far) break;
          this.i++;
          if (t < now - 0.08) continue; // 分頁睡著了：過去的就不補
          const v = this.voice ? this.voice(e) : 0.75;
          if (v) for (const m of e.ps) s.note(this.inst, m, { at: t, dur: Math.min(e.dur, this.to - e.at) * this.spb * (this.inst === "piano" ? 0.96 : 1), vel: v });
          if (this.onNote) this.onNote(e, t);
        } else if (this.loop) {
          if (this.time(this.to, this.laps || 0) > far) break;
          this.laps = (this.laps || 0) + 1;
          this.i = 0;
        } else break;
      }
      // 節拍器：先數拍子的時候一定有，後面看開關
      while (this.t0 + this.click * this.spb < far) {
        const t = this.t0 + this.click * this.spb, b = this.click;
        this.click += this.unit || 1;
        if (t < now - 0.05) continue;
        if (b >= this.len - EPS && !this.loop) continue;
        if (b < -EPS || this.tick) { const at = ((((this.from + (this.loop ? ((b % this.len) + this.len) % this.len : b) - (this.pu || 0)) % this.bar) + this.bar) % this.bar); s.click(t, at < EPS || this.bar - at < EPS, b < -EPS ? 1 : 0.8); }
      }
      if (this.loop) while (now >= this.time(this.to)) { this.turn++; if (this.onLoop) this.onLoop(this.turn); }
      else if (now >= this.time(this.to) + 0.02) { this.stop(false); if (this.onEnd) this.onEnd(); }
    }
    pause() { if (!this.on) return; this.held = this.beat() - this.from; this.stop(true); }
    stop(cut = true) { this.on = false; clearInterval(this.timer); if (cut) this.sound.hush(); }
  }

  // ---------- 一個一個來 ----------
  // 等孩子彈對了才往前。彈錯：說是高了還是低了；同一個音錯兩次，或是等了一下子，才把那個鍵亮起來
  class Steps {
    // o：{ list（要孩子彈的）, from, to, any（高低八度都算）, onNext(組, 第幾組), onRight(組), onWrong({ midi, want, way }), onEnd(成績) }
    constructor(o) {
      Object.assign(this, o);
      this.all = groups(o.list.filter((e) => e.at >= o.from - EPS && e.at < o.to - EPS));
      this.k = 0;
      this.miss = new Set(); // 哪幾組彈錯過
      this.bad = 0; // 這一組錯幾次
      this.got = new Set();
      this.slips = 0;
    }
    get now() { return this.all[this.k] || null; }
    start() { if (this.onNext) this.onNext(this.now, this.k); return this; }
    same(a, b) { return a === b || (this.any && (a - b) % 12 === 0); }
    press(midi) {
      const q = this.now;
      if (!q) return "";
      const want = q.ps.find((m) => this.same(m, midi) && !this.got.has(m));
      if (want === undefined) {
        if (q.ps.some((m) => this.same(m, midi))) return "again"; // 這個音剛剛按過了
        this.bad++;
        this.slips++;
        this.miss.add(this.k);
        const near = q.ps.filter((m) => !this.got.has(m)).reduce((a, m) => (Math.abs(m - midi) < Math.abs(a - midi) ? m : a), Infinity);
        // 高低八度都算的時候，比同一個八度裡的位置
        const here = this.any ? near + ((((midi - near) % 12) + 18) % 12) - 6 : midi;
        if (this.onWrong) this.onWrong({ midi, want: near, way: near > here ? "up" : "down", times: this.bad, k: this.k });
        return "wrong";
      }
      this.got.add(want);
      if (this.got.size < q.ps.length) { if (this.onPart) this.onPart(q, this.got); return "part"; }
      const k = this.k++;
      this.got = new Set();
      this.bad = 0;
      if (this.onRight) this.onRight(q, k);
      if (this.k >= this.all.length) { if (this.onEnd) this.onEnd(this.result()); return "end"; }
      if (this.onNext) this.onNext(this.now, this.k);
      return "right";
    }
    // 用麥克風聽的：偶爾會漏聽「同一個音又彈一次」。聽到再下面那個音，中間重複的就當也彈了，孩子不用停下來等
    hear(midi) {
      const q = this.now;
      if (q && this.k && !q.ps.some((m) => this.same(m, midi))) {
        const was = this.all[this.k - 1].ps.join();
        let j = this.k;
        while (j < this.all.length && j - this.k < 3 && this.all[j].ps.join() === was) j++;
        if (j > this.k && this.all[j] && this.all[j].ps.some((m) => this.same(m, midi))) while (this.k < j) this.all[this.k].ps.slice().forEach((m) => this.press(m));
      }
      return this.press(midi);
    }
    // 每一句：沒有彈錯過，或錯很少，就算會了
    result() { return { n: this.all.length, miss: [...this.miss], slips: this.slips, at: [...this.miss].map((k) => this.all[k].at) }; }
  }
  // 錯幾個以內算「這一句會了」：八個音以內不能錯超過一個，再長一點可以錯兩個
  const learned = (n, miss) => miss <= (n <= 8 ? 1 : n <= 16 ? 2 : 3);

  // ---------- 跟著拍子 ----------
  // 譜自己往前走，看每個音有沒有準時彈到。寬容度：一拍的三成，最少 0.12 秒、最多 0.26 秒
  class Beat {
    // o：{ list, from, to, spb, any }
    constructor(o) {
      Object.assign(this, o);
      this.all = groups(o.list.filter((e) => e.at >= o.from - EPS && e.at < o.to - EPS)).map((q) => ({ ...q, got: new Map(), done: false }));
      this.room = Math.max(0.12, Math.min(0.26, o.spb * 0.3)) / o.spb; // 換成拍
      this.extra = 0;
    }
    same(a, b) { return a === b || (this.any && (a - b) % 12 === 0); }
    // 第 beat 拍按了 midi：對到最近的、還沒彈的那個音
    press(midi, beat) {
      let best = null;
      for (const q of this.all) {
        if (q.at < beat - this.room - EPS) continue;
        if (q.at > beat + this.room + EPS) break;
        const m = q.ps.find((x) => this.same(x, midi) && !q.got.has(x));
        if (m === undefined) continue;
        const d = beat - q.at;
        if (!best || Math.abs(d) < Math.abs(best.d)) best = { q, m, d };
      }
      if (!best) { this.extra++; return { kind: "extra" }; }
      best.q.got.set(best.m, best.d);
      best.q.done = best.q.got.size === best.q.ps.length;
      const late = Math.abs(best.d) <= this.room * 0.45 ? 0 : best.d > 0 ? 1 : -1;
      return { kind: "hit", q: best.q, late };
    }
    // 過了時間還沒彈到的
    passed(beat) { return this.all.filter((q) => !q.told && q.at + this.room < beat).map((q) => { q.told = true; return q; }); }
    result() {
      const n = this.all.length, hit = this.all.filter((q) => q.done), good = hit.filter((q) => Math.max(...[...q.got.values()].map(Math.abs)) <= this.room * 0.45), ds = hit.flatMap((q) => [...q.got.values()]);
      const mean = ds.length ? ds.reduce((a, d) => a + d, 0) / ds.length : 0;
      return { n, hit: hit.length, good: good.length, extra: this.extra, pct: n ? Math.round((hit.length / n) * 100) : 0, lean: Math.abs(mean) * this.spb < 0.045 ? 0 : mean > 0 ? 1 : -1, miss: this.all.filter((q) => !q.done).map((q) => q.at) };
    }
  }

  const api = { events, groups, secs, leftFinger, keyFingers, Clock, Steps, Beat, learned };
  g.MusicPlay = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/sound-map.js ---- */
// 由 tools/music/sound.py 產生：兩個聲音檔裡，每個音在第幾秒、多長。[音高（midi）, 開始, 秒數]
(typeof window !== "undefined" ? window : globalThis).MusicSoundMap = {"piano":[[36,0.08,5.2],[39,5.36,5.1],[42,10.54,5.0],[45,15.62,4.9],[48,20.6,4.8],[51,25.48,4.7],[54,30.26,4.6],[57,34.94,4.5],[60,39.52,4.4],[63,44.0,4.2],[66,48.28,4.0],[69,52.36,3.8],[72,56.24,3.6],[75,59.92,3.4],[78,63.4,3.2],[81,66.68,3.0],[84,69.76,2.8],[87,72.63998,2.55],[90,75.26995,2.3],[93,77.64993,2.05],[96,79.77991,1.8]],"drum":[[52,0.08,4.6],[55,4.75998,4.45],[58,9.28995,4.3],[61,13.66995,4.15],[64,17.89995,4.0],[67,21.97995,3.75],[70,25.80995,3.5],[73,29.38995,3.25],[76,32.71995,3.0],[79,35.79995,2.8],[82,38.67993,2.6],[85,41.35993,2.4],[88,43.83993,2.2]]};
;
/* ---- js/music/sound.js ---- */
(function (g) {
  "use strict";
  // 音樂課的聲音（2026-12-31）：鋼琴是錄音（js/music/piano.mp3），空靈鼓是算出來的（js/music/drum.mp3），都由 tools/music/sound.py 做好。
  // 第一次用才載入。沒有載到（很舊的瀏覽器、檔案不見了）就用簡單的合成音，照樣聽得到旋律。
  const L = (g.LS = g.LS || {});
  const BASE = "js/music/";
  const Ctx = g.AudioContext || g.webkitAudioContext;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  let ac = null,
    out = null,
    dry = null;
  const banks = {}; // piano／drum：{ buffer, map, late }
  const loading = {};
  const live = new Set(); // 正在響的

  function ctx() {
    if (!Ctx) return null;
    if (!ac) {
      try {
        ac = new Ctx({ latencyHint: "interactive" });
      } catch (_) {
        try { ac = new Ctx(); } catch (_e) { return null; }
      }
      out = ac.createGain();
      const squash = ac.createDynamicsCompressor();
      squash.threshold.value = -14;
      squash.knee.value = 18;
      squash.ratio.value = 3;
      squash.attack.value = 0.004;
      squash.release.value = 0.22;
      out.connect(squash);
      squash.connect(ac.destination);
      dry = out;
    }
    return ac;
  }
  // 晚上九點以後小聲一點（和其他音效一樣）
  const volume = () => { const h = new Date().getHours(); return L.Sfx && L.Sfx.loud(h) < 1 ? 0.6 : 1; };
  function wake() {
    const c = ctx();
    if (!c) return Promise.resolve(false);
    out.gain.value = volume();
    // iPhone、iPad 切成靜音的時候也要出得了聲：這是在彈琴，不是提示音
    // 麥克風開著（或正要開）就不能這樣說：Safari 會把麥克風關掉（ear.js）
    try { if (navigator.audioSession && navigator.audioSession.type !== "play-and-record" && !(L.MusicEar && L.MusicEar.on())) navigator.audioSession.type = "playback"; } catch (_) { /* 舊的系統沒有 */ }
    return c.state === "running" ? Promise.resolve(true) : c.resume().then(() => c.state === "running", () => false);
  }
  const rest = () => { try { if (navigator.audioSession) navigator.audioSession.type = "auto"; } catch (_) { /* 沒有就算了 */ } };

  function load(kind) {
    if (banks[kind]) return Promise.resolve(true);
    if (!ctx() || !g.fetch || !g.MusicSoundMap) return Promise.resolve(false);
    if (!loading[kind])
      loading[kind] = g.fetch(BASE + kind + ".mp3")
        .then((r) => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })
        .then((b) => new Promise((ok, no) => { const p = ac.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }))
        .then((buffer) => {
          const map = g.MusicSoundMap[kind];
          // 有些瀏覽器解開 mp3 的時候，前面會多一小段空白：看第一個音實際從哪裡開始，後面的都跟著挪
          const d = buffer.getChannelData(0), sr = buffer.sampleRate, n = Math.min(d.length, Math.floor(sr * 0.6));
          let top = 0;
          for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i]));
          let i = 0;
          while (i < n && Math.abs(d[i]) < top * 0.04) i++;
          const late = Math.max(-0.05, Math.min(0.12, i / sr - map[0][1] - (kind === "piano" ? 0.0035 : 0.0005)));
          banks[kind] = { buffer, map, late };
          return true;
        })
        .catch(() => { delete loading[kind]; return false; });
    return loading[kind];
  }

  // 一個音。o：{ at 幾點開始（ctx 的時間）, dur 按多久（秒；空靈鼓不管）, vel 多大力 0–1, to 接到哪裡 }
  function note(kind, midi, o = {}) {
    if (!ctx()) return null;
    const at = Math.max(ac.currentTime, o.at || 0), vel = o.vel === undefined ? 0.75 : o.vel, B = banks[kind], a = ac.createGain();
    a.connect(o.to || out);
    const h = { kind, midi, at, a, end: Infinity, stop: null };
    if (B) {
      const [m, from, secs] = B.map.reduce((q, x) => (Math.abs(x[0] - midi) < Math.abs(q[0] - midi) ? x : q)), s = ac.createBufferSource(), rate = Math.pow(2, (midi - m) / 12);
      s.buffer = B.buffer;
      s.playbackRate.value = rate;
      a.gain.setValueAtTime(vel * (kind === "piano" ? 0.95 : 0.9), at);
      s.connect(a);
      s.start(at, from + B.late, secs);
      h.src = s;
      h.end = at + secs / rate;
    } else {
      // 沒有錄音：三個倍音的簡單合成
      const life = kind === "drum" ? 2.2 : 1.6;
      [[1, 1], [2, 0.36], [3, 0.14]].forEach(([k, v]) => { const x = ac.createOscillator(), b = ac.createGain(); x.frequency.value = hz(midi) * k; b.gain.setValueAtTime(0.0001, at); b.gain.exponentialRampToValueAtTime(v * vel * 0.3, at + 0.006); b.gain.exponentialRampToValueAtTime(0.0001, at + life / k); x.connect(b); b.connect(a); x.start(at); x.stop(at + life / k + 0.05); if (k === 1) h.src = x; });
      h.end = at + life;
    }
    // 放開：鋼琴的制音器落下來；空靈鼓只有「同一片又敲一次」才會停
    h.stop = (when = ac.currentTime, fade = kind === "piano" ? 0.11 + Math.max(0, 60 - midi) * 0.004 : 0.03) => {
      const t = Math.max(when, at + 0.012);
      if (h.done || t > h.end) return;
      h.done = true;
      try { a.gain.setTargetAtTime(0, t, fade / 2.4); h.src.stop(t + fade * 2.4); } catch (_) { /* 已經停了 */ }
    };
    if (o.dur && kind === "piano") h.stop(at + o.dur);
    if (h.src) h.src.onended = () => { live.delete(h); try { a.disconnect(); } catch (_) { /* 已經拿掉 */ } };
    if (kind === "drum") for (const q of live) if (q.kind === "drum" && q.midi === midi && !q.done && q.at < at) q.stop(at);
    live.add(h);
    // 一次最多三十二個音，太多就把最早的收掉
    if (live.size > 32) { const first = live.values().next().value; first.stop(ac.currentTime, 0.05); live.delete(first); }
    return h;
  }
  // 節拍器：木頭敲一下。第一拍高一點
  function click(at, strong, vol = 1) {
    if (!ctx()) return;
    const t = Math.max(ac.currentTime, at || 0), o = ac.createOscillator(), a = ac.createGain(), f = strong ? 1480 : 1040;
    o.type = "triangle";
    o.frequency.setValueAtTime(f * 1.5, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.012);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime((strong ? 0.42 : 0.26) * vol, t + 0.002);
    a.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(a);
    a.connect(out);
    o.start(t);
    o.stop(t + 0.09);
  }
  // 打洞：紙被打穿的那一聲「啵」。k 0–1：越後面高一點點
  let puff = null;
  function pok(k = 0) {
    if (!ctx()) return;
    const t = ac.currentTime + 0.004;
    if (!puff) { puff = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.05), ac.sampleRate); const d = puff.getChannelData(0); let x = 1; for (let i = 0; i < d.length; i++) { x = (x * 16807) % 2147483647; d[i] = (x / 1073741824 - 1) * Math.pow(1 - i / d.length, 5); } }
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(), o = ac.createOscillator(), b = ac.createGain();
    n.buffer = puff;
    f.type = "bandpass";
    f.frequency.value = 1500 + k * 500;
    f.Q.value = 0.8;
    a.gain.value = 0.34;
    n.connect(f); f.connect(a); a.connect(out);
    o.frequency.setValueAtTime(250 + k * 90, t);
    o.frequency.exponentialRampToValueAtTime(120, t + 0.05);
    b.gain.setValueAtTime(0.0001, t);
    b.gain.exponentialRampToValueAtTime(0.3, t + 0.004);
    b.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
    o.connect(b); b.connect(out);
    n.start(t); o.start(t); o.stop(t + 0.09);
  }
  function hush(fade = 0.12) { for (const h of [...live]) { if (h.at > ac.currentTime) { try { h.a.gain.cancelScheduledValues(0); h.a.gain.value = 0; h.src.stop(); } catch (_) { /* 還沒開始的 */ } h.done = true; live.delete(h); } else h.stop(ac.currentTime, fade); } }
  const now = () => (ac ? ac.currentTime : 0);
  // 聲音從算好到真的出來，慢多少（秒）
  const delay = () => (ac ? (ac.outputLatency || ac.baseLatency || 0) : 0);

  L.MusicSound = { ctx, wake, rest, load, note, click, pok, hush, now, delay, hz, live, ready: (k) => Boolean(banks[k]), can: () => Boolean(Ctx) };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/flat.js ---- */
(function (g) {
  "use strict";
  // 音樂課的樂器，平面的樣子（2026-12-31）：會自己彈的鋼琴（琴鍵＋打洞的紙捲）、空靈鼓。
  // 立體的在 js/lab3d.js（LAB3.piano、LAB3.drum），用法一樣，換哪一個，頁面的程式都不用改。
  const L = (g.LS = g.LS || {});
  const T = g.MusicTheory;
  const INK = "#10302c";
  const f1 = (v) => Math.round(v * 10) / 10;

  // ---------- 琴鍵在哪裡（平面、立體、紙捲都用這一份） ----------
  // 單位是一個白鍵的寬。黑鍵不在正中間：Do♯ 靠左、Re♯ 靠右……和真的鋼琴一樣
  const WHITE = [0, 2, 4, 5, 7, 9, 11],
    SHIFT = { 1: -0.09, 3: 0.09, 6: -0.13, 8: 0, 10: 0.13 },
    BW = 0.58;
  const black = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
  const wi = (m) => { const o = Math.floor(m / 12), p = ((m % 12) + 12) % 12; return o * 7 + WHITE.filter((x) => x < p || x === p).length - 1; }; // 第幾個白鍵（黑鍵：左邊那個白鍵）
  const mid = (m, lo) => { const p = ((m % 12) + 12) % 12; return black(m) ? wi(m) - wi(lo) + 1 + SHIFT[p] : wi(m) - wi(lo) + 0.5; };
  const whites = (lo, hi) => { const out = []; for (let m = lo; m <= hi; m++) if (!black(m)) out.push(m); return out; };
  // 要用到的音 → 琴鍵從哪裡到哪裡：前後多留一點，頭尾都是白鍵，至少 n 個白鍵
  function range(ps, n = 10) {
    let lo = Math.min(...ps), hi = Math.max(...ps);
    if (black(lo)) lo--;
    if (black(hi)) hi++;
    const down = (m) => { do m--; while (black(m)); return m; }, up = (m) => { do m++; while (black(m)); return m; };
    if (lo % 12 !== 0 && lo % 12 !== 5) lo = down(lo);
    hi = up(hi);
    let side = 0;
    while (whites(lo, hi).length < n) side++ % 2 ? (lo = down(lo)) : (hi = up(hi));
    return [lo, hi];
  }
  // 琴鍵上的一點 → 哪一個音。x：從最左邊算幾個白鍵；y：0 是最裡面、1 是最前面
  function at(x, y, lo, hi) {
    if (y < 0.63) for (let m = lo; m <= hi; m++) if (black(m) && Math.abs(x - mid(m, lo)) <= BW / 2 + 0.02) return m;
    const w = whites(lo, hi), i = Math.floor(x);
    return i >= 0 && i < w.length ? w[i] : null;
  }
  L.MusicKeys = { black, wi, mid, whites, range, at, BW };

  // ---------- 空靈鼓的音舌排在哪裡（平面、立體一樣） ----------
  // 半徑是 1 的圓。中間一排是最低的三個音；外圈從最靠近自己的開始，一左一右往上。flip：左右對調
  function petals(kind, flip) {
    const D = T.DRUMS[kind], k = D.in, ring = D.s.length - k, out = [], side = flip ? -1 : 1;
    // 中間：三片直的，最低的在中間、長一點
    if (k === 3) [[0, 0, 1], [1, -1, 0.94], [2, 1, 0.9]].forEach(([i, c, s]) => out.push({ i, s: D.s[i], in: true, x: c * side * 0.235, y: 0, a: 0, len: 0.52 * s, w: 0.185 }));
    for (let j = 0; j < ring; j++) {
      // 最靠近自己的是第一個；接著左、右、左、右
      const step = Math.ceil(j / 2) * (j % 2 ? -1 : 1) * side, ang = -Math.PI / 2 + (step * 2 * Math.PI) / ring; // 從下面開始
      out.push({ i: k + j, s: D.s[k + j], in: false, ang, r0: k ? 0.44 : 0.2, r1: 0.93 - j * 0.004, w: Math.min(0.31, (2 * Math.PI * 0.72) / ring - 0.035) });
    }
    return out;
  }
  // 一片花瓣的外形（外圈）：根在裡面，圓圓的尖端朝外。回傳一圈點
  function petalShape(p, n = 14) {
    const pts = [];
    if (p.in) {
      const h = p.len / 2, w = p.w / 2;
      for (let i = 0; i <= n; i++) { const a = Math.PI * (i / n); pts.push([p.x + w * Math.cos(a), p.y + h - w + w * Math.sin(a)]); }
      for (let i = 0; i <= n; i++) { const a = Math.PI + Math.PI * (i / n); pts.push([p.x + w * Math.cos(a), p.y - h + w + w * Math.sin(a)]); }
      return pts;
    }
    const c = Math.cos(p.ang), s = Math.sin(p.ang), len = p.r1 - p.r0, half = (t) => (p.w / 2) * (t < 0.62 ? 0.5 + 0.5 * Math.sin((t / 0.62) * (Math.PI / 2)) : Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.62) / 0.38, 2.3))));
    const put = (t, sd) => { const r = p.r0 + len * t, w = half(t) * sd; pts.push([c * r - s * w, s * r + c * w]); };
    for (let i = 0; i <= n; i++) put(1 - Math.pow(1 - i / n, 1.6), 1);
    for (let i = n; i >= 0; i--) put(1 - Math.pow(1 - i / n, 1.6), -1);
    return pts;
  }
  // 數字貼紙貼在哪裡
  const sticker = (p) => (p.in ? [p.x, p.y] : [Math.cos(p.ang) * (p.r0 + (p.r1 - p.r0) * 0.66), Math.sin(p.ang) * (p.r0 + (p.r1 - p.r0) * 0.66)]);
  L.MusicDrum = { petals, petalShape, sticker };

  if (typeof document === "undefined") return;
  const NS = "http://www.w3.org/2000/svg";
  const el = (n, a = {}, up) => { const x = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) x.setAttribute(k, v); if (up) up.append(x); return x; };
  const div = (cls, up) => { const x = document.createElement("div"); x.className = cls; if (up) up.append(x); return x; };

  // ---------- 紙捲（自動鋼琴：打了洞的紙往下走，洞到了哪個鍵，那個鍵就自己按下去） ----------
  // draw(畫布, 寬, 高, { events, beat, ahead 看得到前面幾拍, x(midi) → 中心, w(midi) → 寬, done(e) → 顏色, song })
  function roll(c, W, H, o) {
    const z = Math.min(2, g.devicePixelRatio || 1);
    if (c.width !== Math.round(W * z) || c.height !== Math.round(H * z)) { c.width = Math.round(W * z); c.height = Math.round(H * z); }
    const x = c.getContext("2d"), px = H / o.ahead, yOf = (b) => H - (b - o.beat) * px;
    x.setTransform(z, 0, 0, z, 0, 0);
    x.clearRect(0, 0, W, H);
    // 紙只蓋住歌會用到的鍵（x0 到 x1），兩邊看得到後面的牆
    const x0 = o.x0 === undefined ? 0 : Math.max(-4, o.x0), x1 = o.x1 === undefined ? W : Math.min(W + 4, o.x1);
    x.fillStyle = "#f3e6c4";
    x.fillRect(x0, 0, x1 - x0, H);
    x.save();
    x.beginPath();
    x.rect(x0, 0, x1 - x0, H);
    x.clip();
    // 紙上印的線：每一個 Do、每一小節
    x.lineWidth = 1.5;
    for (const m of o.marks || []) { x.strokeStyle = "rgb(150 104 52 / 0.2)"; x.beginPath(); x.moveTo(o.edge(m), 0); x.lineTo(o.edge(m), H); x.stroke(); }
    x.font = "600 15px " + (o.font || "serif");
    x.textBaseline = "bottom";
    for (const b of o.bars || []) { const y = yOf(b.at); if (y < -20 || y > H + 20) continue; x.strokeStyle = "rgb(150 104 52 / 0.38)"; x.setLineDash([2, 7]); x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke(); x.setLineDash([]); if (b.n) { x.fillStyle = "rgb(120 78 34 / 0.62)"; x.fillText(b.n, x0 + 18, y - 4); } }
    // 洞
    for (const e of o.events) {
      const y1 = yOf(e.at), y0 = yOf(e.at + Math.max(0.16, e.dur - 0.1));
      if (y1 < -4 || y0 > H + 4) continue;
      const now = o.beat >= e.at - 1e-6 && o.beat < e.at + e.dur - 0.02;
      for (const m of e.ps) {
        const w = Math.min(o.w(m) * 0.62, 34), cx = o.x(m), r = w / 2;
        x.beginPath();
        x.roundRect ? x.roundRect(cx - r, y0, w, Math.max(w, y1 - y0), r) : x.rect(cx - r, y0, w, Math.max(w, y1 - y0));
        x.fillStyle = now ? (e.hand === "l" ? "#4f97c4" : "#e4572e") : e.mine === false ? "#8d8466" : e.hand === "l" ? "#24506b" : "#2c2017";
        x.fill();
        x.lineWidth = 3;
        x.strokeStyle = INK;
        x.stroke();
      }
    }
    // 紙的兩邊：一排帶紙用的小圓孔、一條邊
    x.fillStyle = "rgb(120 78 34 / 0.3)";
    const hole = 26, off = ((o.beat * px) % hole + hole) % hole;
    for (let y = off - hole; y < H + hole; y += hole) for (const cx of [x0 + 7, x1 - 7]) { x.beginPath(); x.arc(cx, y, 1.9, 0, 6.3); x.fill(); }
    x.restore();
    x.strokeStyle = INK;
    x.lineWidth = 4;
    if (x0 > 0) { x.beginPath(); x.moveTo(x0, 0); x.lineTo(x0, H); x.stroke(); }
    if (x1 < W) { x.beginPath(); x.moveTo(x1, 0); x.lineTo(x1, H); x.stroke(); }
    // 讀紙捲的那一條（銅的）
    x.fillStyle = "#dba63f";
    x.fillRect(x0, H - 10, x1 - x0, 10);
    x.lineWidth = 3;
    x.beginPath(); x.moveTo(x0, H - 10); x.lineTo(x1, H - 10); x.stroke();
  }
  L.MusicRoll = roll;

  // ---------- 鋼琴 ----------
  class Piano {
    // o：{ lo, hi, label(midi) → 琴鍵上寫什麼, onDown(midi, 多大力), onUp(midi), roll（要不要紙捲） }
    constructor(host, o) {
      this.host = host;
      this.o = o;
      this.lo = o.lo;
      this.hi = o.hi;
      this.held = new Map(); // 哪一根手指按著哪個鍵
      this.on = new Map(); // midi → Set（誰按的）
      this.k = new Map(); // midi → 畫好的鍵。放琴的地方還沒有大小（例如設定蓋住整個手機畫面）就先不畫，這時候是空的
      this.hints = [];
      this.pan = 0;
      this.box = div("mk mk-piano", host);
      this.paper = document.createElement("canvas");
      this.paper.className = "mk-roll";
      this.box.append(this.paper);
      // 琴鍵上面那塊蓋板：曲名刻在上面，像鋼琴的牌子
      this.fall = div("mk-fall", this.box);
      this.fall.setAttribute("aria-hidden", "true");
      this.title(o.title || "");
      this.keys = div("mk-keys", this.box);
      this.ab = new AbortController();
      const on = (k, fn, opt) => this.keys.addEventListener(k, fn, { signal: this.ab.signal, ...(opt || {}) });
      on("pointerdown", (e) => { if (e.button) return; const m = this.hit(e); if (m === null) return; e.preventDefault(); try { this.keys.setPointerCapture(e.pointerId); } catch (_) { /* 有的瀏覽器不讓抓 */ } this.held.set(e.pointerId, m); this.o.onDown(m, this.force(e)); });
      on("pointermove", (e) => { if (!this.held.has(e.pointerId)) return; const m = this.hit(e), old = this.held.get(e.pointerId); if (m === old) return; if (old !== null) this.o.onUp(old); this.held.set(e.pointerId, m); if (m !== null) this.o.onDown(m, 0.6); }); // 手指滑過去，一個接一個響
      const up = (e) => { if (!this.held.has(e.pointerId)) return; const m = this.held.get(e.pointerId); this.held.delete(e.pointerId); if (m !== null) this.o.onUp(m); };
      on("pointerup", up);
      on("pointercancel", up);
      on("contextmenu", (e) => e.preventDefault());
      this.ro = new ResizeObserver(() => this.layout());
      this.ro.observe(host);
      this.layout();
    }
    title(t) { this.fall.replaceChildren(Object.assign(document.createElement("span"), { textContent: t })); }
    // 按在鍵的前面大聲一點、裡面小聲一點（和真的琴鍵一樣，前面比較好使力）
    force(e) { const b = this.keys.getBoundingClientRect(); return 0.55 + 0.35 * Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)); }
    hit(e) {
      const b = this.keys.getBoundingClientRect(), x = (e.clientX - b.left + this.pan) / this.w, y = (e.clientY - b.top) / b.height;
      return y < -0.05 || y > 1.2 ? null : at(x, y, this.lo, this.hi);
    }
    range(lo, hi) { if (lo === this.lo && hi === this.hi) return; this.lo = lo; this.hi = hi; this.layout(true); }
    layout(force) {
      const W = this.host.clientWidth, H = this.keys.clientHeight;
      if (!W || !H) return;
      const n = whites(this.lo, this.hi).length, w = Math.max(W / n, this.o.min || 38);
      if (!force && this.W === W && this.H === H && this.n === n) return;
      Object.assign(this, { W, H, n, w });
      this.pan = Math.max(0, Math.min(this.pan, w * n - W));
      this.draw();
      this.paint();
    }
    draw() {
      const { w, H } = this, full = w * this.n, s = (this.svg = el("svg", { viewBox: `0 0 ${f1(full)} ${H}`, width: f1(full), height: H, "aria-hidden": "true", class: "mk-svg" }));
      this.k = new Map();
      for (let pass = 0; pass < 2; pass++)
        for (let m = this.lo; m <= this.hi; m++) {
          const b = black(m);
          if (b !== Boolean(pass)) continue;
          const cx = mid(m, this.lo) * w, kw = b ? BW * w : w, h = b ? H * 0.62 : H - 5, r = Math.min(b ? 6 : 10, kw * 0.2), G = el("g", { class: `mk-k ${b ? "is-b" : "is-w"}`, "data-m": m }, s);
          el("path", { class: "mk-side", d: `M${f1(cx - kw / 2)} 0h${f1(kw)}v${f1(h - r + (b ? 0 : 4))}q0 ${r} ${-r} ${r}h${f1(-kw + 2 * r)}q${-r} 0 ${-r} ${-r}Z` }, G);
          const top = el("g", { class: "mk-top" }, G);
          el("path", { class: "mk-face", d: `M${f1(cx - kw / 2)} -12h${f1(kw)}v${f1(12 + h - r - (b ? 9 : 0))}q0 ${r} ${-r} ${r}h${f1(-kw + 2 * r)}q${-r} 0 ${-r} ${-r}Z` }, top);
          if (b) el("path", { class: "mk-shine", d: `M${f1(cx - kw * 0.24)} 6v${f1(h - 32)}` }, top);
          const text = this.o.label ? this.o.label(m) : "";
          if (text && !b) { const t = el("text", { class: "mk-name", x: f1(cx), y: f1(h - 15), "font-size": f1(Math.min(21, w * 0.34)) }, top); t.textContent = text; }
          const dot = el("g", { class: "mk-dot", transform: `translate(${f1(cx)} ${f1(b ? h - 34 : h - (text ? 58 : 40))})` }, top);
          el("circle", { r: f1(Math.min(b ? 15 : 21, kw * 0.38)) }, dot);
          el("text", { y: "0.35em", "font-size": f1(Math.min(b ? 19 : 26, kw * 0.46)) }, dot);
          this.k.set(m, G);
        }
      this.keys.replaceChildren(s);
      s.style.transform = `translateX(${-this.pan}px)`;
      this.show();
    }
    show() { for (const [m, G] of this.k) { const who = this.on.get(m), h = this.hints.find((q) => q.midi === m); G.classList.toggle("is-me", Boolean(who && who.has("me"))); G.classList.toggle("is-app", Boolean(who && who.has("r"))); G.classList.toggle("is-app-l", Boolean(who && who.has("l"))); G.classList.toggle("is-hint", Boolean(h)); G.classList.toggle("is-left", Boolean(h && h.hand === "l")); G.querySelector(".mk-dot text").textContent = h && h.f ? h.f : ""; } }
    // 按下去、放開。who：me 自己按的、r／l 鋼琴自己彈的右手／左手
    down(m, who = "me") { if (!this.on.has(m)) this.on.set(m, new Set()); this.on.get(m).add(who); this.show(); }
    up(m, who = "me") { const s = this.on.get(m); if (s) { s.delete(who); if (!s.size) this.on.delete(m); } this.show(); }
    clear() { this.on.clear(); this.hints = []; this.show(); }
    hint(list) { this.hints = list || []; this.show(); const c = this.hints[0]; if (c) this.center(this.hints.map((q) => q.midi)); }
    // 彈錯：搖一下，箭頭指著要往哪邊找
    wrong(m, way) { const G = this.k.get(m); if (!G) return; G.classList.remove("is-bad"); void G.getBoundingClientRect(); G.classList.add("is-bad"); G.dataset.way = way || ""; setTimeout(() => G.classList.remove("is-bad"), 620); if (way) { const cx = mid(m, this.lo) * this.w, r = way === "up" ? 1 : -1, a = el("path", { class: "mk-way", d: `M${f1(cx - 20 * r)} ${f1(this.H * 0.34)}h${40 * r}m${-14 * r} -13l${14 * r} 13l${-14 * r} 13`, style: `--d:${r * 26}px` }, this.svg); setTimeout(() => a.remove(), 760); } }
    good(m) { const G = this.k.get(m); if (!G) return; G.classList.add("is-good"); setTimeout(() => G.classList.remove("is-good"), 420); }
    // 琴鍵比畫面寬：滑到看得到這幾個音的地方
    center(ms) {
      const full = this.w * this.n;
      if (full <= this.W + 1) return;
      const a = Math.min(...ms.map((m) => mid(m, this.lo))) * this.w, b = Math.max(...ms.map((m) => mid(m, this.lo))) * this.w;
      if (a - this.w * 1.2 > this.pan && b + this.w * 1.2 < this.pan + this.W) return;
      this.pan = Math.max(0, Math.min(full - this.W, (a + b) / 2 - this.W / 2));
      this.svg.style.transform = `translateX(${-this.pan}px)`;
      this.paint();
    }
    // 紙捲：q = { events, bars }；null 是收起來
    setRoll(q) { this.rollOf = q; this.box.classList.toggle("has-roll", Boolean(q)); this.beat = q ? q.beat || 0 : 0; this.layout(true); }
    setBeat(b) { this.beat = b; if (!this.rollOf || this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; this.paint(); }); }
    paint() {
      const q = this.rollOf;
      if (!q || !this.w) return;
      const W = this.paper.clientWidth, H = this.paper.clientHeight, side = q.only ? [mid(q.only[0], this.lo), mid(q.only[1], this.lo)].map((k, i) => k * this.w - this.pan + (i ? 1 : -1) * this.w * 1.15) : [undefined, undefined];
      if (!W || !H) return;
      roll(this.paper, W, H, { ...q, x0: side[0], x1: side[1], beat: this.beat, ahead: q.ahead || Math.max(3, Math.min(9, H / 58)), x: (m) => mid(m, this.lo) * this.w - this.pan, w: (m) => (black(m) ? BW : 1) * this.w, edge: (m) => (wi(m) - wi(this.lo)) * this.w - this.pan, marks: whites(this.lo, this.hi).filter((m) => m % 12 === 0), font: "Studio Serif" });
    }
    dispose() { this.ab.abort(); this.ro.disconnect(); cancelAnimationFrame(this.raf); this.box.remove(); }
  }

  // ---------- 空靈鼓 ----------
  class Drum {
    // o：{ kind, key, flip, label(半音) → { deg, oct } , onHit(midi, 多大力) }
    constructor(host, o) {
      this.host = host;
      this.o = o;
      this.box = div("mk mk-drum", host);
      if (o.tint) this.box.style.setProperty("--tint", o.tint);
      this.on = new Map();
      this.hints = [];
      this.ab = new AbortController();
      this.box.addEventListener("pointerdown", (e) => { if (e.button) return; const G = e.target.closest("[data-m]"); if (!G) return; e.preventDefault(); this.o.onHit(Number(G.dataset.m), 0.8); }, { signal: this.ab.signal });
      this.box.addEventListener("contextmenu", (e) => e.preventDefault(), { signal: this.ab.signal });
      this.draw();
    }
    set(o) { Object.assign(this.o, o); if (o.tint) this.box.style.setProperty("--tint", o.tint); this.draw(); }
    title() {}
    draw() {
      const base = T.drumDo(this.o.kind, this.o.key), R = 300, s = el("svg", { viewBox: "-330 -330 660 672", "aria-hidden": "true", class: "mk-svg" });
      el("ellipse", { class: "md-shadow", cx: 0, cy: 26, rx: 316, ry: 310 }, s);
      el("circle", { class: "md-side", r: 318, cy: 10 }, s);
      el("circle", { class: "md-body", r: 316 }, s);
      el("circle", { class: "md-rim", r: 300 }, s);
      this.k = new Map();
      for (const p of petals(this.o.kind, this.o.flip)) {
        const m = base + p.s, G = el("g", { class: "md-p", "data-m": m }, s), d = petalShape(p).map(([x, y], i) => `${i ? "L" : "M"}${f1(x * R)} ${f1(-y * R)}`).join("") + "Z", [sx, sy] = sticker(p), t = T.degree(p.s), top = el("g", { class: "md-top" }, G);
        el("path", { class: "md-face", d }, top);
        el("path", { class: "md-ring", d }, top);
        const S = el("g", { class: "md-num", transform: `translate(${f1(sx * R)} ${f1(-sy * R)})` }, top);
        el("circle", { r: 27 }, S);
        const n = el("text", { y: "0.35em", "font-size": 34 }, S);
        n.textContent = t.deg;
        for (let i = 0; i < Math.abs(t.oct); i++) el("circle", { class: "md-oct", cx: 0, cy: t.oct > 0 ? -19 - i * 7 : 19 + i * 7, r: 2.8 }, S);
        this.k.set(m, G);
      }
      this.box.replaceChildren(s);
      this.svg = s;
      this.show();
    }
    show() { for (const [m, G] of this.k) { G.classList.toggle("is-hint", this.hints.some((h) => h.midi === m)); } }
    hint(list) { this.hints = list || []; this.show(); }
    // 敲到了：亮一下，一圈一圈往外
    strike(m, who = "me") {
      const G = this.k.get(m);
      if (!G) return;
      G.classList.remove("is-hit", "is-app");
      void G.getBoundingClientRect();
      G.classList.add("is-hit");
      if (who !== "me") G.classList.add("is-app");
      clearTimeout(this.on.get(m));
      this.on.set(m, setTimeout(() => G.classList.remove("is-hit", "is-app"), 900));
      if (!this.still) { const f = G.querySelector(".md-face").cloneNode(); f.setAttribute("class", "md-wave"); G.append(f); setTimeout(() => f.remove(), 1000); }
    }
    down(m, who) { this.strike(m, who); }
    up() {}
    clear() { this.hints = []; this.show(); }
    wrong(m, way) { const G = this.k.get(m); if (!G) return; G.classList.remove("is-bad"); void G.getBoundingClientRect(); G.classList.add("is-bad"); G.dataset.way = way || ""; setTimeout(() => G.classList.remove("is-bad"), 620); }
    good() {}
    center() {}
    setRoll() {}
    setBeat() {}
    range() {}
    layout() {}
    dispose() { this.ab.abort(); this.on.forEach(clearTimeout); this.box.remove(); }
  }
  L.MusicFlat = { piano: (host, o) => new Piano(host, o), drum: (host, o) => new Drum(host, o), roll };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/ear.js ---- */
(function (g) {
  "use strict";
  // 音樂課的耳朵（2026-12-31）：用麥克風聽家裡真的鋼琴、空靈鼓彈了哪個音；電腦接電子琴（MIDI）也可以。
  // 聲音只在這台裝置裡算，不錄音、不存、不送出去；離開這一頁就關掉麥克風。
  const L = (g.LS = g.LS || {});

  // ---------- 算音高（純數學，測試用得到） ----------
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= n; len <<= 1) {
      const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
      for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, xr = re[q] * cr - im[q] * ci, xi = re[q] * ci + im[q] * cr; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
    }
  }
  // 一段聲音是哪個音：和自己錯開一點點比，錯開剛好一個週期的時候最像（McLeod 的方法）。回傳 { hz, clear 多像 0–1 }
  function pitchOf(x, sr, lo = 70, hi = 1400) {
    const n = x.length, N = 2 * n, re = new Float64Array(N), im = new Float64Array(N);
    let mean = 0;
    for (let i = 0; i < n; i++) mean += x[i];
    mean /= n;
    for (let i = 0; i < n; i++) re[i] = x[i] - mean;
    fft(re, im);
    for (let i = 0; i < N; i++) { re[i] = re[i] * re[i] + im[i] * im[i]; im[i] = 0; }
    fft(re, im); // 對稱的，正著轉一次就是反轉換（差 N 倍）
    let m = 0;
    for (let i = 0; i < n; i++) m += 2 * (x[i] - mean) * (x[i] - mean);
    if (m < 1e-9) return null;
    const max = Math.min(n - 2, Math.floor(sr / lo)), min = Math.max(2, Math.floor(sr / hi)), d = new Float64Array(max + 2);
    let e = m;
    for (let t = 0; t <= max + 1; t++) { if (t) { const a = x[t - 1] - mean, b = x[n - t] - mean; e -= a * a + b * b; } d[t] = e > 1e-12 ? (2 * re[t]) / N / e : 0; }
    // 第一次掉到零以下之後，每一座山的山頂
    let t = 1;
    while (t < max && d[t] > 0) t++;
    const peaks = [];
    while (t < max) { while (t < max && d[t] <= 0) t++; let best = t; while (t < max && d[t] > 0) { if (d[t] > d[best]) best = t; t++; } if (best > min && best < max && d[best] > 0.3) peaks.push(best); }
    if (!peaks.length) return null;
    const top = Math.max(...peaks.map((p) => d[p])), p = peaks.find((q) => d[q] >= top * 0.9), a = d[p - 1], b = d[p], c = d[p + 1], k = a - 2 * b + c, s = k ? (0.5 * (a - c)) / k : 0;
    return { hz: sr / (p + s), clear: Math.min(1, b - 0.25 * (a - c) * s) };
  }
  const midiOf = (hz) => 69 + 12 * Math.log2(hz / 440);
  // 頻譜（加漢寧窗）
  const wins = {};
  function spectrum(x) {
    const n = x.length, win = wins[n] || (wins[n] = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1))));
    const re = new Float64Array(n), im = new Float64Array(n), out = new Float64Array(n / 2);
    for (let i = 0; i < n; i++) re[i] = x[i] * win[i];
    fft(re, im);
    for (let i = 0; i < n / 2; i++) out[i] = Math.hypot(re[i], im[i]);
    return out;
  }
  // 一個音的倍音在多出來的聲音 D 裡有多少（先開根號：大小聲差很多的時候，才不會只看最大的那一根）
  const W = [1, 0.8, 0.62, 0.42, 0.3];
  function weigh(D, sr, midi) {
    const N = D.length * 2, f0 = 440 * Math.pow(2, (midi - 69) / 12);
    let sum = 0, one = 0, top = 0;
    for (let h = 1; h <= 5; h++) {
      const f = f0 * h, a = (f * 0.982 * N) / sr, z = (f * 1.018 * N) / sr;
      if (z >= D.length - 1) break;
      let m = 0;
      // 兩格中間的也要看：用上下兩格連成直線估
      for (let i = Math.floor(a); i <= Math.ceil(z); i++) { const lo = Math.max(a, i), hi = Math.min(z, i + 1); if (hi < lo) continue; for (const q of [lo, hi]) { const k = Math.floor(q), v = D[k] + (D[Math.min(k + 1, D.length - 1)] - D[k]) * (q - k); if (v > m) m = v; } }
      const v = Math.sqrt(m);
      if (h === 1) one = v;
      top = Math.max(top, v);
      sum += W[h - 1] * v;
    }
    // 基音幾乎沒有：多半是高八度的音，不是它
    const need = midi < 52 ? 0.12 : 0.3;
    return top ? sum * Math.min(1, one / (need * top)) : 0;
  }

  // 多出來的聲音有幾成落在這個音的倍音上（0–1）：樂器的聲音幾乎都在，敲桌子、講話散得到處都是
  function share(D, sr, midi) {
    const N = D.length * 2, f0 = 440 * Math.pow(2, (midi - 69) / 12), a = Math.floor((100 * N) / sr), z = Math.min(D.length, Math.ceil((5200 * N) / sr));
    let all = 1e-12, on = 0;
    for (let i = a; i < z; i++) all += D[i] * D[i];
    for (let h = 1; h <= 6; h++) {
      const w = Math.max(1.6, (f0 * h * 0.02 * N) / sr), c = (f0 * h * N) / sr;
      if (c + w >= z) break;
      for (let i = Math.max(a, Math.round(c - w)); i <= Math.round(c + w); i++) on += D[i] * D[i];
    }
    return Math.min(1, on / all);
  }

  // ---------- 一直聽，聽到新的一下就報 ----------
  // feed(最近的一段聲音, 幾毫秒)：大約每 20 毫秒叫一次。
  // o：{ onNote({ midi, clear }｜{ midis }), onLevel(0–1), want() → 現在等的音（可以好幾個）, notes() → 可能是哪些音（空靈鼓就那幾個） }
  class Core {
    constructor(sr, o) {
      this.sr = sr;
      this.o = o;
      this.floor = 0.002; // 房間本來就有的聲音
      this.last = -1e9;
      this.hit = 0;
      this.flux = [];
      this.near = []; // 最近幾格的短頻譜
      this.back = []; // 最近幾格的長頻譜（敲之前是什麼樣子）
    }
    feed(x, now) {
      const n = x.length, k = 1024;
      let e = 0;
      for (let i = n - k; i < n; i++) e += x[i] * x[i];
      e = Math.sqrt(e / k);
      this.floor = Math.min(0.02, e < this.floor ? this.floor * 0.9 + e * 0.1 : this.floor * 1.0015 + 1e-7);
      const quiet = Math.max(0.003, this.floor * 2.6);
      if (this.o.onLevel) this.o.onLevel(Math.min(1, Math.max(0, Math.log10(e / quiet + 1e-9) / 1.6 + 0.12)));
      // 新的一下：哪些頻率突然變大聲
      const S = spectrum(x.subarray(n - k, n)), hz = this.sr / k, a = Math.max(1, Math.floor(110 / hz)), z = Math.min(S.length, Math.ceil(5200 / hz)), L1 = new Float64Array(z);
      for (let i = a; i < z; i++) L1[i] = Math.sqrt(S[i]);
      let f = 0, all = 1e-6;
      if (this.near.length >= 3) for (let i = a; i < z; i++) { let m = 0; for (const q of this.near) if (q[i] > m) m = q[i]; if (L1[i] > m) f += L1[i] - m; all += m; }
      this.near.push(L1);
      if (this.near.length > 3) this.near.shift();
      const F = this.flux, mean = F.length ? F.reduce((p, q) => p + q, 0) / F.length : 0, dev = F.length ? Math.sqrt(F.reduce((p, q) => p + (q - mean) ** 2, 0) / F.length) : 0, jump = e > quiet && f > mean + 2.6 * dev + 0.02 && f / all > 0.055;
      F.push(Math.min(f, mean + 4 * dev + 0.05));
      if (F.length > 40) F.shift();
      const long = spectrum(x);
      if (jump && now - this.last > 85) { this.hit = this.last = now; this.told = false; this.seen = []; this.base = this.back[Math.max(0, this.back.length - 3)] || new Float64Array(long.length); }
      this.back.push(long);
      if (this.back.length > 5) this.back.shift();
      if (!this.hit || this.told) return;
      const age = now - this.hit;
      if (age < 42) return;
      if (age > 330) { this.hit = 0; return; }
      const D = new Float64Array(long.length);
      for (let i = 0; i < D.length; i++) D[i] = Math.max(0, long[i] - this.base[i] * 0.96);
      const list = (this.o.notes && this.o.notes()) || RANGE, score = new Map(list.map((m) => [m, weigh(D, this.sr, m)]));
      let best = list[0];
      for (const m of list) if (score.get(m) > score.get(best)) best = m;
      const want = (this.o.want && this.o.want()) || [], up = best - this.prev;
      if (age > 60 && want.length === 1 && want[0] === this.prev && (!score.get(best) || [12, 19, 24].includes(up)) && share(D, this.sr, this.prev) > 0.5) return this.tell({ midi: this.prev, clear: 1 });
      if (!score.get(best)) return;
      this.seen.push({ best, score });
      const L2 = this.seen.slice(-2);
      if (want.length > 1) {
        // 兩個以上一起彈：每一個都要夠清楚
        if (age > 70 && L2.length === 2 && want.every((m) => L2.every((q) => q.score.get(m) > q.score.get(q.best) * 0.42))) return this.tell({ midis: want.slice(), clear: 1 });
        if (age < 200) return;
      }
      // 正在等的那個音差不多是最像的，就算它（連看兩次）。最像的剛好是它的倍音（高八度、高十二度、高兩個八度）就放寬一點：
      // 真的彈高八度的話，低的那個音幾乎沒有基音，不會算錯
      const w = want.find((m) => L2.length === 2 && L2.every((q) => (q.score.get(m) || 0) > q.score.get(q.best) * ([12, 19, 24].includes(q.best - m) ? 0.5 : 0.9)));
      // 多出來的聲音散得到處都是：是敲桌子、講話、椅子的聲音，不是琴
      if (share(D, this.sr, w === undefined ? best : w) < 0.45) return;
      if (w !== undefined) return this.tell({ midi: w, clear: 1 });
      const p = this.o.notes ? null : pitchOf(x.subarray(n - 2048, n), this.sr), pm = p && p.clear > 0.86 ? Math.round(midiOf(p.hz)) : null;
      if (L2.length === 2 && L2[0].best === L2[1].best && (age > 95 || pm === best)) return this.tell({ midi: best, clear: p ? p.clear : 1 });
    }
    tell(q) { this.told = true; this.prev = q.midi; this.o.onNote(q); }
  }
  const RANGE = Array.from({ length: 54 }, (_, i) => 43 + i); // G2 到 C7
  L.MusicEarCore = { fft, pitchOf, midiOf, spectrum, weigh, share, Core };
  if (typeof module !== "undefined" && module.exports) module.exports = L.MusicEarCore;
  if (typeof document === "undefined") return;

  // ---------- 麥克風 ----------
  // Safari（iPad、iPhone、Mac）的規定：網頁說過「只放聲音」（sound.js 的 wake：iPad 切成靜音，琴也要有聲音），就不准開麥克風，
  // 會丟 InvalidStateError。所以一定要先改成「又放又收」，才開麥克風；用完、或打不開，再改回來。（2026-12-31：之前是開了才改，所以一直打不開）
  let on = null,
    code = ""; // 上一次打不開的原因（瀏覽器給的名字）
  const canMic = () => Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && L.MusicSound && L.MusicSound.can());
  const use = (t) => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (_) { /* 沒有就算了 */ } };
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const WHY = { NotAllowedError: "deny", SecurityError: "deny", NotFoundError: "none" };
  // 不要幫忙消雜音、自動調大小聲：那些是給講話用的，會把琴聲削掉
  const RAW = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  async function open(me) {
    use("play-and-record");
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: RAW });
    } catch (e) {
      if (me.dead || WHY[e && e.name]) throw e;
    }
    // 不是不答應、也不是沒有麥克風：別的 App 剛放開、耳機剛接上，常常等一下就好。用最簡單的方式再試一次
    use("auto");
    await nap(450);
    if (me.dead) throw Error("stop");
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    use("play-and-record");
    return s;
  }
  const shut = (s) => { if (s) s.getTracks().forEach((t) => t.stop()); };
  // 把麥克風接到算音高的地方。最後接一條沒有聲音的線到喇叭：有的瀏覽器，沒有接到喇叭的就不算
  function plug(me, ac) {
    unplug(me);
    me.ac = ac;
    me.src = ac.createMediaStreamSource(me.stream);
    me.an = ac.createAnalyser();
    me.an.fftSize = 4096;
    me.an.smoothingTimeConstant = 0;
    me.mute = ac.createGain();
    me.mute.gain.value = 0;
    me.src.connect(me.an);
    me.an.connect(me.mute);
    me.mute.connect(ac.destination);
  }
  function unplug(me) {
    for (const k of ["src", "an", "mute"]) { try { if (me[k]) me[k].disconnect(); } catch (_) { /* 還沒接上 */ } me[k] = null; }
  }
  // o：{ onNote, onLevel, want, onLost, onDeaf }。回傳 Promise：打開了是 true；不能用是原因的代號（deny、none、busy；why() 是瀏覽器說的名字）
  async function mic(o) {
    stopMic();
    code = "";
    if (!canMic()) return "none";
    const me = (on = { dead: false, tries: 0 });
    try {
      me.stream = await open(me);
    } catch (e) {
      if (on === me) { on = null; use("playback"); }
      if (me.dead) return "stop";
      code = (e && e.name) || "Error";
      return WHY[code] || "busy";
    }
    if (me.dead) { shut(me.stream); return "stop"; }
    const ac = L.MusicSound.ctx();
    await L.MusicSound.wake();
    if (me.dead) { shut(me.stream); return "stop"; }
    try {
      plug(me, ac);
    } catch (e) {
      stopMic();
      code = (e && e.name) || "Error";
      return "busy";
    }
    const buf = new Float32Array(4096);
    let core = new Core(ac.sampleRate, o),
      heard = performance.now(),
      ok = false, // 這樣接，真的收到過聲音
      odd = false, // 收到過以後，被打斷過（換到別的 App、來電話）
      away = 0; // 什麼時候換到別的 App 去的
    me.timer = setInterval(() => {
      const now = performance.now();
      if (document.hidden) {
        odd = true;
        me.tries = 0;
        heard = now;
        away = away || now;
        if (now - away > 60000) { stopMic(); if (o.onLost) o.onLost(); } // 走開一分鐘：麥克風不要一直開著
        return;
      }
      away = 0;
      if (!me.an) return (heard = now);
      const live = me.ac.state === "running"; // 停住的時候，拿到的是舊的聲音，不能算
      if (!live) odd = true;
      me.an.getFloatTimeDomainData(buf);
      let any = false;
      for (let i = 0; live && i < buf.length && !any; i += 7) any = buf[i] !== 0;
      if (any) { heard = now; ok = true; odd = false; me.tries = 0; }
      // 真的麥克風再安靜也有一點點雜音，不會剛好全是 0。一秒多都是 0：麥克風開了，聲音卻沒有進來 → 重新接。
      // 已經收到過聲音、也沒有被打斷，就不要動它：有的耳機沒聲音的時候真的會給 0
      else if (now - heard > 1300 && (!ok || odd)) { heard = now; ok = false; return again(); }
      if (live) core.feed(buf, now);
    }, 18);
    async function again() {
      if (me.busy || me.dead) return;
      if (me.tries >= 2) { if (me.tries++ === 2 && o.onDeaf) o.onDeaf(); return; }
      me.busy = true;
      try {
        if (!me.tries++) {
          // 先換一個開了麥克風以後才建立的 AudioContext
          const old = me.own;
          me.own = new (g.AudioContext || g.webkitAudioContext)();
          if (old) old.close().catch(() => {});
          await Promise.race([me.own.resume(), nap(500)]);
        } else {
          // 還是沒有：整支麥克風重新開
          const s = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (me.dead) return shut(s);
          const old = me.stream;
          me.stream = s;
          watch();
          unplug(me);
          shut(old);
        }
        if (me.dead) return;
        plug(me, me.own || ac);
        core = new Core(me.ac.sampleRate, o);
      } catch (_) { /* 重新接不起來：下一次再試，或告訴他 */ } finally { me.busy = false; }
    }
    function watch() {
      const s = me.stream;
      s.getTracks().forEach((t) => t.addEventListener("ended", () => { if (on === me && me.stream === s) { stopMic(); if (o.onLost) o.onLost(); } }));
    }
    watch();
    return true;
  }
  function stopMic() {
    const me = on;
    on = null;
    if (!me) return;
    me.dead = true;
    clearInterval(me.timer);
    unplug(me);
    shut(me.stream);
    if (me.own) me.own.close().catch(() => {});
    use("playback");
  }

  // ---------- 電子琴（MIDI） ----------
  const canMidi = () => typeof navigator.requestMIDIAccess === "function";
  let access = null,
    keys = null;
  async function midi(o) {
    if (!canMidi()) return "none";
    try { access = access || (await navigator.requestMIDIAccess()); } catch (_) { return "deny"; }
    keys = o;
    const plug = () => { const list = [...access.inputs.values()].filter((x) => x.state !== "disconnected"); list.forEach((x) => (x.onmidimessage = (e) => { if (!keys) return; const [s, n, v] = e.data, kind = s & 0xf0; if (kind === 0x90 && v > 0) keys.onDown(n, v / 127); else if (kind === 0x80 || (kind === 0x90 && !v)) keys.onUp(n); })); if (o.onList) o.onList(list.map((x) => x.name || "電子琴")); return list.length; };
    access.onstatechange = plug;
    return plug() ? true : "empty";
  }
  const stopMidi = () => { keys = null; if (access) { access.onstatechange = null; access.inputs.forEach((x) => (x.onmidimessage = null)); } };

  L.MusicEar = { canMic, mic, stopMic, why: () => code, canMidi, midi, stopMidi, on: () => Boolean(on) };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/kit.js ---- */
(function (g) {
  "use strict";
  // 音樂課每一頁共用的東西（2026-12-31）：圖示、琴鍵和鼓的名字、把樂器放上來（平面或立體）、電腦鍵盤、紙捲的圖、自己作的曲變成譜。
  const L = (g.LS = g.LS || {});
  const T = g.MusicTheory;
  const f1 = (v) => Math.round(v * 10) / 10;
  const GROUPS = [["first", "第一次彈"], ["sing", "大家都會唱"], ["xmas", "聖誕節"], ["slow", "慢慢的"], ["famous", "有名的鋼琴曲"], ["drum", "空靈鼓小品"]];
  const svg = (inner, box = "0 0 24 24") => `<svg class="icon" viewBox="${box}" aria-hidden="true">${inner}</svg>`;
  const ICON = {
    piano: svg('<path d="M3.500 5.500h17v13h-17z"/><path d="M9.200 11.500v7M14.800 11.500v7"/><path d="M7.700 5.500h3v6h-3zM13.300 5.500h3v6h-3z" fill="currentColor"/>'),
    drum: svg('<ellipse cx="12" cy="13" rx="9" ry="6.500"/><path d="M12 8.800q1.500 2.700 0 4.600q-1.500-1.900 0-4.600M6.200 11q3.100.2 4.200 2.300q-3 .5-4.200-2.300M17.800 11q-3.100.2-4.200 2.300q3 .5 4.200-2.300M8.300 17q.6-2.400 2.900-2.900q-.2 2.700-2.900 2.900M15.700 17q-.6-2.400-2.900-2.900q.2 2.700 2.900 2.900"/>'),
    stop: svg('<rect x="6.500" y="6.500" width="11" height="11" rx="1.500" fill="currentColor"/>'),
    step: svg('<path d="M9 12.500V5.700a1.700 1.700 0 0 1 3.400 0v5M12.400 10.700a1.600 1.600 0 0 1 3.200 0v1.300M15.600 12a1.500 1.500 0 0 1 3 0v3.500c0 3-2 5-5 5h-1.200c-1.900 0-3.100-.8-4-2.300l-3-4.800a1.500 1.500 0 0 1 2.500-1.700L9 13.500"/>'),
    beat: svg('<path d="M8.700 4.500h6.600l3 15.500H5.700z"/><path d="M7 14.500h10M12 14.500l5.500-9"/>'),
    stand: svg('<path d="M4.500 9V4.500H9M15 4.500h4.500V9M19.500 15v4.500H15M9 19.500H4.500V15"/>'),
    look: svg('<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h9M17 18h3"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="15" cy="18" r="2"/>'),
    hand: svg('<path d="M7 12V6.500a1.500 1.500 0 0 1 3 0V11M10 10.500V4.700a1.500 1.500 0 0 1 3 0v5.800M13 10.500V5.700a1.500 1.500 0 0 1 3 0V12M16 11V8.500a1.500 1.500 0 0 1 3 0v6c0 3.500-2.400 6-5.700 6-2.700 0-4.200-1-5.500-3.100L4.600 13a1.600 1.600 0 0 1 2.400-2"/>'),
    round: svg('<path d="M20 12a8 8 0 0 1-13.700 5.600M4 12a8 8 0 0 1 13.700-5.600"/><path d="M17.900 2.900v3.700h-3.700M6.100 21.100v-3.700h3.700"/>'),
    punch: svg('<path d="M3 7.500h18v9H3z"/><circle cx="7.500" cy="10.700" r="1" fill="currentColor"/><circle cx="12" cy="13.500" r="1" fill="currentColor"/><circle cx="16.500" cy="10.700" r="1" fill="currentColor"/>'),
  };

  // ---------- 琴鍵、音舌叫什麼 ----------
  // how：sol 固定唱名、abc 音名、num 簡譜（這首歌的 1）
  function keyName(m, how, song) {
    if (!how) return "";
    if (how === "num" && song) { const d = T.degree(m - (T.KEY[song.k].do + 12 * (song.up || 0))); return d.acc ? "" : String(d.deg) + (d.oct > 0 ? "̇".repeat(d.oct) : d.oct < 0 ? "̣".repeat(-d.oct) : ""); }
    const w = T.write(m, "C");
    return !w || w.alter ? "" : how === "abc" ? w.letter : T.FIX[w.letter];
  }
  const NOTE = ["C", "升 C", "D", "降 E", "E", "F", "升 F", "G", "降 A", "A", "降 B", "B"];
  const noteName = (m) => NOTE[((m % 12) + 12) % 12];
  // 鼓上的 1 是哪個音：常見的四種，加上聽出來的
  const DOS = [[60, "C"], [62, "D"], [72, "高音 C"], [74, "高音 D"]];
  const doName = (m) => (DOS.find((x) => x[0] === m) || [m, (m >= 72 ? "高音 " : m < 60 ? "低音 " : "") + noteName(m)])[1];
  // 簡譜的一個音念出來：低音 5、高音 1
  const numName = (s) => { const d = T.degree(s); return (d.oct < 0 ? "低音 " : d.oct > 0 ? "高音 " : "") + (d.acc ? "升 " : "") + d.deg; };

  // ---------- 把樂器放上來 ----------
  let engine = null;
  function load3() {
    if (!engine)
      engine = new Promise((ok, no) => {
        const go = () => { g.LAB3.setBase("js/lab3d/"); g.LAB3.load().then(() => (g.LAB3.piano ? ok(g.LAB3) : no(Error("舊的 lab3d.js"))), no); };
        if (g.LAB3) return go();
        const s = document.createElement("script");
        s.src = "js/lab3d.js";
        s.onload = go;
        s.onerror = () => (s.remove(), no(Error("沒有 lab3d.js")));
        document.head.append(s);
      }).catch((e) => ((engine = null), Promise.reject(e)));
    return engine;
  }
  let ok3 = null;
  function can3() {
    if (ok3 !== null) return ok3;
    try { const x = document.createElement("canvas").getContext("webgl2"); ok3 = Boolean(x && (x.getExtension("EXT_color_buffer_float") || x.getExtension("EXT_color_buffer_half_float"))); const lose = x && x.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext(); } catch (_) { ok3 = false; }
    return ok3;
  }
  // kind：piano／drum。o 和 js/music/flat.js 的一樣，多一個 solid（要不要立體）。回傳 Promise
  async function mount(host, kind, o) {
    if (o.solid && can3()) {
      try { const X = await load3(); if (o.gone && o.gone()) return null; return X[kind](host, { ...o, lib: L, lost: () => { ok3 = false; if (o.lost) o.lost(); } }); } catch (_) { if (o.gone && o.gone()) return null; }
    }
    return L.MusicFlat[kind](host, o);
  }

  // 舞台上的鋼琴有幾個鍵：照畫面多寬；歌要用的鍵放在偏右的地方，左邊留給標題
  function stageKeys(W, ps) {
    const Q = L.MusicKeys, n = Math.max(9, Math.min(29, Math.round(W / (W < 620 ? 40 : 59)))), lo = Math.min(...ps), hi = Math.max(...ps), mid = (Q.wi(lo) + Q.wi(hi) + 1) / 2, at = W < 900 ? 0.5 : 0.66, first = Math.max(16, Math.min(57 - n, Math.round(mid - at * n))), key = (i) => Math.floor(i / 7) * 12 + [0, 2, 4, 5, 7, 9, 11][i % 7];
    return [key(first), key(first + n - 1)];
  }

  // ---------- 電腦鍵盤 ----------
  // 鋼琴：A 是中央 Do，W E T Y U 是黑鍵。空靈鼓：A 到 J 是 1 到 7，K L ; 是高音，Z X C 是低音 5 6 7
  const PK = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ";": 16 };
  const DK = { z: -5, x: -3, c: -1, a: 0, s: 2, d: 4, f: 5, g: 7, h: 9, j: 11, k: 12, l: 14, ";": 16 };
  const typed = (e, inst, base) => { const k = e.key && e.key.toLowerCase(), v = (inst === "drum" ? DK : PK)[k]; return v === undefined || e.metaKey || e.ctrlKey || e.altKey ? null : base + v; };

  // ---------- 紙捲的圖 ----------
  // 一首歌的一條紙：每個音一個洞。會彈的句子打了洞，還沒會的是鉛筆畫的圈。o：{ h 多高, px 一拍幾點, got 會哪幾句（一位元一句）, from, to, pad, t 洞多寬 }
  function strip(song, o = {}) {
    const h = o.h || 62, px = o.px || 15, pad = o.pad === undefined ? 20 : o.pad, from = o.from || 0, to = o.to || song.len, got = o.got || 0, t = o.t || 6.4;
    const ns = song.line.notes.filter((n) => !n.rest && !n.held && n.at >= from - 1e-6 && n.at < to - 1e-6), ps = ns.flatMap((n) => n.ps.map(T.semi)), lo = Math.min(...ps), hi = Math.max(...ps, lo + 7), w = (to - from) * px + pad * 2, y = (s) => h - 11 - ((s - lo) / (hi - lo)) * (h - 22);
    const len = (n) => { let d = n.dur; for (let k = n.i + 1; song.line.notes[k] && song.line.notes[k].held; k++) d += song.line.notes[k].dur; return d; };
    const holes = ns.map((n) => n.ps.map((p) => { const x = pad + (n.at - from) * px, L1 = Math.max(t, len(n) * px - 3.4), on = got & (1 << n.ph); return `<rect class="${on ? "on" : "no"}" data-ph="${n.ph}" data-at="${n.at}" x="${f1(x)}" y="${f1(y(T.semi(p)) - t / 2)}" width="${f1(L1)}" height="${t}" rx="${t / 2}"/>`; }).join("")).join("");
    const lines = song.line.bars.filter((b) => b.at > from && b.at < to).map((b) => `M${f1(pad + (b.at - from) * px - 1.7)} 5V${h - 5}`).join("");
    return `<svg class="mu-strip" viewBox="0 0 ${f1(w)} ${h}" width="${f1(w)}" height="${h}" aria-hidden="true"><path class="ln" d="${lines}"/>${holes}</svg>`;
  }

  // 打洞：學會的那一句，一個一個「啵」地打下去，打下來的小紙片往下掉。el 裡面要有上面那張圖
  async function punch(el, o = {}) {
    const all = [...el.querySelectorAll(".mu-strip rect.no")].filter((x) => !o.ph || o.ph.includes(Number(x.dataset.ph))), gap = Math.max(26, Math.min(95, 1500 / Math.max(1, all.length)));
    for (let i = 0; i < all.length; i++) {
      if (!el.isConnected) return;
      const x = all[i];
      x.setAttribute("class", "on" + (o.calm ? "" : " pop"));
      if (o.calm) continue;
      if (o.pok) o.pok(i / all.length);
      const r = x.getBoundingClientRect(), b = el.getBoundingClientRect(), c = document.createElement("i");
      c.className = "mu-chad";
      c.style.cssText = `left:${f1(r.left - b.left)}px;top:${f1(r.top - b.top)}px;width:${f1(r.width)}px;height:${f1(r.height)}px;--dx:${Math.round(Math.sin(i * 2.4) * 46)}px;--r:${Math.round(Math.cos(i * 1.7) * 210)}deg;--dy:${70 + ((i * 37) % 60)}px`;
      el.append(c);
      setTimeout(() => c.remove(), 1300);
      await new Promise((ok) => setTimeout(ok, gap));
    }
  }

  // 立體的鼓：寬的畫面，桌子鋪滿整個下面，鼓放在譜（或認譜的卡片）的右邊。回傳鼓可以放的那一塊 [左, 上, 寬, 高]
  function beside(desk, inst, w, h) {
    const r = desk.getBoundingClientRect(), b = inst.getBoundingClientRect();
    return r.right < b.right - 200 && r.top < b.bottom && r.bottom > b.top + 60 ? [r.right - b.left, 0, b.right - r.right - 6, h] : [0, 0, w, h];
  }

  // ---------- 空靈鼓的設定（歌的頁面、首頁都用） ----------
  const TINTS = [["#2f6f79", "湖水"], ["#8c3f4a", "酒紅"], ["#35508a", "深藍"], ["#5b4a86", "紫藤"], ["#b7842f", "黃銅"], ["#3f7a4d", "森林"]];
  function drumPicks(o, pick, mic) {
    const known = DOS.some((x) => x[0] === o.k);
    return pick("d", "我的鼓有幾個音", L.Music.DRUMS.map((k) => [k, T.DRUMS[k].name]), o.d) +
      `<fieldset><legend>鼓上的 1 是哪個音</legend><div class="mu-pick">${(known ? DOS : [...DOS, [o.k, doName(o.k)]]).map(([m, t]) => `<button type="button" data-set="k" data-v="${m}" aria-pressed="${m === o.k}">${t}</button>`).join("")}${mic ? `<button type="button" class="is-do" data-set="listen" data-v="1">${ICON.drum}敲一下讓我聽</button>` : ""}</div><p class="mu-dosay" role="status">不知道就敲敲看，螢幕和真的鼓一樣高就對了</p></fieldset>` +
      pick("f", "最低的音旁邊，2 在", [[0, "左邊"], [1, "右邊"]], o.f) +
      `<fieldset><legend>顏色</legend><div class="mu-pick is-tint">${TINTS.map(([c, n], i) => `<button type="button" data-set="c" data-v="${i}" aria-pressed="${i === o.c}" aria-label="${n}"><i style="background:${c}"></i></button>`).join("")}</div></fieldset>`;
  }
  // 麥克風打不開的時候說什麼。r：deny 沒有答應、none 沒有麥克風、其他是打不開；code 是瀏覽器說的名字（問問題的時候用得到）
  const micSay = (r, code) => (r === "deny" ? "麥克風沒有打開。把這一頁關掉、重新打開再按一次，問的時候選「允許」。沒有問的話，到裝置的設定裡打開" : r === "none" ? "這台裝置沒有麥克風可以用" : `麥克風打不開。先關掉正在通話、錄音或視訊的 App，再按一次${code ? `（${code}）` : ""}`);
  // 聽一下「1」是哪個音：聽到第一個清楚的音就停。回傳 true（正在聽）、deny、none、busy
  function hearDo(cb) {
    const Ear = L.MusicEar;
    let done = false;
    const notes = Array.from({ length: 28 }, (_, i) => 53 + i);
    return Ear.mic({ notes: () => notes, onNote: (n) => { if (done) return; done = true; Ear.stopMic(); cb(n.midi === undefined ? n.midis[0] : n.midi); } });
  }

  // ---------- 自己作的曲 → 和其他歌一樣的寫法 ----------
  // 一格半拍，八格一小節。字母 a 是低音 3，往上一個一個音：h 是高音前的 3……（和 15 音的鼓一樣）
  const ROWS = [-8, -7, -5, -3, -1, 0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
  const code = (s) => { const d = T.degree(s); return d.deg + (d.oct > 0 ? "'".repeat(d.oct) : ",".repeat(-d.oct)); };
  const letter = (i) => String.fromCharCode(97 + i);
  const cells = (grid) => grid.split(",").map((c) => [...new Set(c)].map((x) => x.charCodeAt(0) - 97).filter((i) => i >= 0 && i < ROWS.length));
  // 替自己作的曲配左手：每一小節選一個最合得來的和弦（在和弦裡的音越長越好，第一拍算重一點），前後接得順，最後想回到 1
  const GO = { 1: { 1: 0, 4: 0.3, 5: 0.3, 6: 0.25, 2: 0.1 }, 4: { 1: 0.3, 4: 0, 5: 0.5, 6: 0, 2: 0.1 }, 5: { 1: 0.6, 4: -0.5, 5: 0, 6: 0.3, 2: -0.5 }, 6: { 1: 0, 4: 0.4, 5: 0.2, 6: 0, 2: 0.3 }, 2: { 1: -0.3, 4: 0, 5: 0.6, 6: 0, 2: 0 } };
  function chordsFor(c, bars) {
    const names = Object.keys(GO), pcs = names.map((q) => T.CHORD[q].map((s) => s % 12));
    const fit = (b, k) => {
      let sum = 0, all = 0;
      for (let i = 0; i < 8; i++) {
        const now = c[b * 8 + i] || [];
        if (!now.length) continue;
        let n = 1;
        while (i + n < 8 && !(c[b * 8 + i + n] || []).length) n++;
        const w = Math.min(4, n) * (i === 0 ? 1.7 : i === 4 ? 1.3 : 1);
        for (const x of now) { all += w; sum += pcs[k].includes(((ROWS[x] % 12) + 12) % 12) ? w : -0.7 * w; }
      }
      return all ? (sum / all) * 2 : 0;
    };
    let best = names.map((q, k) => ({ v: fit(0, k) + (q === "1" ? 0.5 : 0), way: [q] }));
    for (let b = 1; b < bars; b++) best = names.map((q, k) => { const p = best.reduce((a, x) => (x.v + GO[x.way[b - 1]][q] > a.v + GO[a.way[b - 1]][q] ? x : a)); return { v: p.v + GO[p.way[b - 1]][q] + fit(b, k) + (b === bars - 1 && q === "1" ? 0.9 : 0), way: [...p.way, q] }; });
    return best.reduce((a, x) => (x.v > a.v ? x : a)).way.join(" | ");
  }
  function tune(x) {
    const c = cells(x.g || ""), last = c.reduce((a, q, i) => (q.length ? i : a), -1), bars = Math.max(1, Math.ceil((last + 1) / 8)), out = [];
    const rest = (at, n) => { const t = []; let k = at, left = n; while (left > 0) { if (k % 2 || left === 1) t.push("0_"), k++, left--; else t.push("0"), (k += 2), (left -= 2); } return t; };
    for (let b = 0; b < bars; b++) {
      const t = [];
      let i = 0;
      while (i < 8) {
        const now = c[b * 8 + i] || [];
        let n = 1;
        while (i + n < 8 && !(c[b * 8 + i + n] || []).length) n++;
        if (!now.length) t.push(...rest(i, n));
        else {
          const use = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 4, 6: 6, 7: 6, 8: 8 }[n], tail = { 1: "_", 2: "", 3: ".", 4: "-", 6: "--", 8: "---" }[use], ps = [...now].sort((a, z) => a - z).map((k) => code(ROWS[k]));
          t.push((ps.length > 1 ? `[${ps.join(",")}]` : ps[0]) + tail);
          if (n > use) t.push(...rest(i + use, n - use));
        }
        i += n;
      }
      out.push(t.join(" "));
    }
    const ph = []; for (let b = bars; b > 0; b -= 2) ph.push(Math.min(2, b));
    return { id: x.id, n: x.n, e: "", g: "my", lv: 0, k: "C", t: "4/4", q: 108, m: out.join(" | "), h: chordsFor(c, bars), ph, my: 1, empty: last < 0, by: "", s: "" };
  }
  const find = (id, mine = []) => (g.MusicSongs.find((x) => x.id === id) || (mine.find((x) => x.id === id) ? tune(mine.find((x) => x.id === id)) : null));

  // 先學哪一首：學到一半的（最近的那首）→ 照順序下一首還沒會的
  function next(state, sid, inst, fits = () => true) {
    const M = L.Music, r = M.of(state, sid), k = inst === "drum" ? 1 : 0, full = (x) => Math.pow(2, x.ph.length) - 1;
    const list = g.MusicSongs.filter((x) => (inst === "drum" ? fits(x) : !x.only));
    const half = Object.entries(r.s).filter(([id, x]) => { const q = list.find((y) => y.id === id); return q && x[k] !== full(q) && x[k]; }).sort((a, b) => (a[1][4] < b[1][4] ? 1 : -1))[0];
    return half ? list.find((x) => x.id === half[0]) : list.filter((x) => !(r.s[x.id] && r.s[x.id][k] === full(x))).sort((a, b) => a.lv - b.lv)[0] || list[0];
  }

  L.MusicKit = { GROUPS, ICON, keyName, noteName, numName, DOS, doName, TINTS, beside, drumPicks, micSay, hearDo, mount, can3, stageKeys, typed, strip, punch, ROWS, letter, cells, tune, find, next };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/tell.js ---- */
(function (g) {
  "use strict";
  // 音樂課：點譜上的記號，說給孩子聽這是什麼（2026-12-31）。只管說什麼，不管畫面。
  // 每一個都回傳 { t 標題, s 音名（C D E）, b [一句一句], ps [要響、要亮的音 midi] }
  const T = g.MusicTheory || (typeof require !== "undefined" && require("./theory.js"));
  const NAME = { 6: "附點全音符", 4: "全音符", 3: "附點二分音符", 2: "二分音符", 1.5: "附點四分音符", 1: "四分音符", 0.75: "附點八分音符", 0.5: "八分音符", 0.25: "十六分音符" };
  const REST = { 4: "全休止符", 3: "附點二分休止符", 2: "二分休止符", 1.5: "附點四分休止符", 1: "四分休止符", 0.75: "附點八分休止符", 0.5: "八分休止符", 0.25: "十六分休止符" };
  const N = ["", "一", "兩", "三", "四", "五", "六"];
  // 幾拍：六八拍的歌算「下」（一下是一個八分音符）
  function count(dur, song) {
    const eight = song.t.split("/")[1] === "8", n = eight ? dur * 2 : dur, u = eight ? "下" : "拍", w = Math.floor(n + 1e-6), r = n - w;
    if (!w) return Math.abs(r - 0.5) < 1e-6 ? `半${u}` : Math.abs(r - 0.75) < 1e-6 ? `四分之三${u}` : `四分之一${u}`;
    return Math.abs(r - 0.5) < 1e-6 ? `${N[w]}${u}半` : `${N[w] || w}${u}`;
  }
  const wi = (m) => Math.floor(m / 12) * 7 + [0, 2, 4, 5, 7, 9, 11].filter((x) => x <= ((m % 12) + 12) % 12).length - 1;
  const black = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
  // 琴鍵在哪裡：從中央 Do 數
  function where(m) {
    if (m === 60) return "就是中央 Do：琴鍵正中間，兩個黑鍵左邊的白鍵";
    const w = T.write(m, "C"), d = wi(m) - wi(60);
    if (black(m)) return `黑鍵，在 ${T.FIX[w.letter]} 的${w.alter > 0 ? "右" : "左"}邊`;
    if (d % 7 === 0) return `也是 Do，比中央 Do ${d > 0 ? "高" : "低"}${N[Math.abs(d / 7)] === "一" ? "一" : N[Math.abs(d / 7)]}個八度`;
    return `從中央 Do 往${d > 0 ? "右" : "左"}數，第 ${Math.abs(d)} 個白鍵`;
  }
  // 在五線譜的哪一條線、哪一個間。y：最上面那條線是 0，往下一格是 1
  function spot(y) {
    const r = Math.round(y * 2) / 2;
    if (r >= 0 && r <= 4) return Number.isInteger(r) ? `第${["一", "二", "三", "四", "五"][4 - r]}線` : `第${["一", "二", "三", "四"][3.5 - r]}間`;
    if (r > 4) { const k = r - 4; return Number.isInteger(k) ? `下加${N[k] === "兩" ? "二" : N[k]}線` : k < 1 ? "第一線的下面" : `下加${N[Math.floor(k)] === "兩" ? "二" : N[Math.floor(k)]}線的下面`; }
    const k = -r;
    return Number.isInteger(k) ? `上加${N[k] === "兩" ? "二" : N[k]}線` : k < 1 ? "第五線的上面" : `上加${N[Math.floor(k)] === "兩" ? "二" : N[Math.floor(k)]}線的上面`;
  }
  const full = (w) => (w.alter > 0 ? "升 " : w.alter < 0 ? "降 " : "") + T.FIX[w.letter];
  // 五線譜上的一個音。m：排譜時記下來的 { ps, dur, hand }
  function note(song, m) {
    const w = m.ps.map((p) => T.write(p, song.k)), top = w[w.length - 1], y = ((m.hand === "l" ? 26 : 38) - top.step) / 2;
    return {
      t: w.map(full).join("、"),
      s: w.map((q) => q.letter + (q.alter > 0 ? "♯" : q.alter < 0 ? "♭" : "")).join(" "),
      b: [`${NAME[m.dur] || "這個音"}，${m.held ? "接著前面的音，不用再彈" : `按${count(m.dur, song)}`}`, w.length > 1 ? `${w.length} 個音一起按` : `寫在${spot(y)}`, w.length > 1 ? "" : where(m.ps[0]), top.alter && w.length === 1 ? (T.sigOf(song.k)[top.letter] ? "譜的最前面有記號，所以整首歌的這個音都是黑鍵" : top.alter > 0 ? "升記號：往右邊找最近的鍵" : "降記號：往左邊找最近的鍵") : ""].filter(Boolean),
      ps: m.ps,
    };
  }
  // 簡譜上的一個數字。s：離「這首歌的 Do」幾個半音；ps：真的音高
  function num(song, m, s, ps) {
    const q = T.degree(s[0]), dot = q.oct > 0 ? `上面有 ${N[q.oct] === "一" ? "一" : N[q.oct]}個點：高八度` : q.oct < 0 ? "下面有一個點：低八度" : "";
    const len = m.dur < 0.5 ? "下面兩條線：四分之一拍" : m.dur < 1 ? (m.dur > 0.5 ? "一條線加一點：四分之三拍" : "下面一條線：半拍") : m.dur === 1.5 ? "右邊有一點：一拍半" : m.dur > 1 ? `後面有 ${Math.floor(m.dur) - 1} 條橫線：一共${count(m.dur, { t: "4/4" })}` : "什麼都沒有加：一拍";
    return { t: `${s.map((x) => T.degree(x).deg).join("、")} 唱 ${s.map((x) => T.SOL[T.degree(x).deg]).join("、")}`, b: [dot, q.acc ? "前面有升記號：高半個音" : "", len, m.held ? "弧線接著前面的音，不用再敲" : ""].filter(Boolean), ps };
  }
  const rest = (song, dur, jian) => ({ t: jian ? "0 是休息" : REST[dur] || "休止符", b: [`停${count(dur, song)}，不要出聲`, "心裡的拍子要繼續數"], ps: [] });
  const clef = (k) => (k === "clefG" ? { t: "高音譜號", b: ["中間繞起來的那條線（第二線）就是 Sol", "右手彈的音，多半寫在這一行"], ps: [67] } : { t: "低音譜號", b: ["兩個點中間的那條線（第四線）就是 Fa", "左手彈的音，多半寫在這一行"], ps: [53] });
  function key(song) {
    const sig = T.sigOf(song.k), l = Object.keys(sig), up = T.KEY[song.k].sig > 0;
    return { t: up ? "升記號" : "降記號", b: [`整首歌的 ${l.map((x) => T.FIX[x]).join("、")} 都要彈${up ? "右" : "左"}邊的黑鍵`, `這是 ${song.mi ? T.chordName("6", song.k).replace("m", "") + " 小調" : song.k.replace("b", "♭") + " 大調"}，寫在最前面，後面就不用每次寫`], ps: l.map((x) => { let m = 60; for (let w = T.write(m, song.k); w.letter !== x || w.alter !== sig[x]; w = T.write(m, song.k)) m++; return m; }) };
  }
  function time(song) {
    const [a, b] = song.t.split("/");
    if (b === "8") return { t: `${a}/${b} 拍`, b: [`一小節有 ${a} 下，八分音符算一下`, a === "6" ? "三下三下一起數，像在盪鞦韆" : ""].filter(Boolean), ps: [] };
    return { t: `${a}/${b} 拍`, b: [`一小節有 ${a} 拍，四分音符算一拍`, a === "3" ? "強、弱、弱，像圓舞曲" : a === "2" ? "強、弱，像走路" : "強、弱、次強、弱"], ps: [] };
  }
  const tie = () => ({ t: "連結線", b: ["兩個一樣的音連起來，只彈一次", "一直按到第二個音數完"], ps: [] });
  function chord(song, c) {
    const d = T.KEY[song.k].do + 12 * (song.up || 0), at = T.chords(song.h, song.line.bars, song.beats).flat().find((q) => q.c === c), base = T.CHORD[c].map((t) => t + d);
    let ps = base; while (ps[0] > 55) ps = ps.map((m) => m - 12);
    return { t: `${T.chordName(at ? at.c : c, song.k)} 和弦`, b: [`${ps.map((m) => full(T.write(m, song.k))).join("、")} 一起彈`, "左手可以用這幾個音幫右手伴奏"], ps };
  }
  const api = { NAME, count, where, spot, full, note, num, rest, clef, key, time, tie, chord };
  g.MusicTell = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/shelf.js ---- */
(function (g) {
  "use strict";
  // 音樂課：自己的譜（2026-12-31）。拍下家裡買的譜、老師給的譜，放在譜架上，下面就是琴鍵或鼓。
  // 照片只留在這台裝置的瀏覽器裡（IndexedDB）：不上傳、不跟別台同步、不放進備份檔。
  const L = (g.LS = g.LS || {});
  const T = g.MusicTheory,
    M = L.Music,
    K = L.MusicKit,
    Snd = L.MusicSound;
  const calm = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const DB = "learning-studio-music",
    MAXSIDE = 2200,
    PAGES = 12;
  let v = null,
    many = 0; // 一共幾份（首頁要寫）
  const $ = (s) => v.host.querySelector(s);

  // ---------- 放照片的地方 ----------
  let open = null;
  function db() {
    if (!open)
      open = new Promise((ok, no) => {
        if (!g.indexedDB) return no(Error("這個瀏覽器不能放照片"));
        const r = g.indexedDB.open(DB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore("sheets", { keyPath: "id" });
        r.onsuccess = () => ok(r.result);
        r.onerror = () => no(r.error || Error("打不開放照片的地方"));
      }).catch((e) => ((open = null), Promise.reject(e)));
    return open;
  }
  const run = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction("sheets", mode), q = fn(t.objectStore("sheets")); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error || Error("沒有存好")); }); };
  const all = async () => { const l = (await run("readonly", (s) => s.getAll())) || []; many = l.length; return l.sort((a, b) => (a.at < b.at ? 1 : -1)); };
  const get = (id) => run("readonly", (s) => s.get(id));
  const put = (x) => run("readwrite", (s) => s.put(x));
  const del = (id) => run("readwrite", (s) => s.delete(id));
  all().catch(() => {});

  // ---------- 照片：縮小、把紙變白 ----------
  // 用手機拍的譜常常一邊亮一邊暗：先糊成一張「光線的圖」，每一點除以它，紙就一樣白、線就一樣黑
  async function clean(file) {
    const img = await new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => (ok(i), setTimeout(() => URL.revokeObjectURL(u), 2000)); i.onerror = () => (URL.revokeObjectURL(u), no(Error("這張照片打不開，換一張試試"))); i.src = u; });
    const k = Math.min(1, MAXSIDE / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
    c.width = w; c.height = h;
    x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h), at = whiten(d.data, w, h);
    if (at) { c.width = at.w; c.height = at.h; x.putImageData(d, -at.x, -at.y); }
    return new Promise((ok, no) => c.toBlob((b) => (b ? ok({ b, w: c.width, h: c.height }) : no(Error("照片存不下來"))), "image/jpeg", 0.86));
  }
  // 回傳紙在哪裡 { x, y, w, h }；不像一張紙的照片就不動，回傳 null
  function whiten(p, w, h) {
    const S = 24, W = Math.ceil(w / S), H = Math.ceil(h / S), top = [0, 1, 2].map(() => new Float32Array(W * H)), lum = new Float32Array(W * H), tint = new Float32Array(W * H);
    // 每一小格裡最亮的那一群 = 紙的顏色
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const hist = new Uint16Array(64), pts = [];
      for (let y = Y * S; y < Math.min(h, Y * S + S); y += 2) for (let x = X * S; x < Math.min(w, X * S + S); x += 2) { const i = (y * w + x) * 4, l = (p[i] * 77 + p[i + 1] * 151 + p[i + 2] * 28) >> 10; hist[l]++; pts.push(i, l); }
      let q = 0, b = 63;
      while (b > 0 && (q += hist[b]) < pts.length * 0.16) b--;
      const c = [0, 0, 0];
      let n = 0;
      for (let k = 0; k < pts.length; k += 2) if (pts[k + 1] >= b) { for (let j = 0; j < 3; j++) c[j] += p[pts[k] + j]; n++; }
      const at = Y * W + X;
      for (let j = 0; j < 3; j++) top[j][at] = c[j] / n;
      lum[at] = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / n;
      tint[at] = 1 - Math.min(...c) / Math.max(...c, 1);
    }
    // 哪些格子是紙：夠亮、顏色淡；連在一起最大的那一塊
    const light = [...lum].sort((x, y) => y - x)[Math.floor(lum.length * 0.05)], paper = (i) => lum[i] > light * 0.34 && tint[i] < 0.4, mark = new Int32Array(W * H);
    let best = null, id = 0;
    for (let i = 0; i < W * H; i++) {
      if (mark[i] || !paper(i)) continue;
      const list = [i], me = ++id;
      mark[i] = me;
      for (let k = 0; k < list.length; k++) { const c = list[k], X = c % W; for (const n of [X ? c - 1 : -1, X < W - 1 ? c + 1 : -1, c - W, c + W]) if (n >= 0 && n < W * H && !mark[n] && paper(n)) (mark[n] = me), list.push(n); }
      if (!best || list.length > best.length) best = list;
    }
    if (!best || best.length < W * H * 0.22 || light < 60) return null;
    const lo = new Int32Array(H).fill(W), hi = new Int32Array(H).fill(-1);
    for (const c of best) { const Y = Math.floor(c / W), X = c % W; lo[Y] = Math.min(lo[Y], X); hi[Y] = Math.max(hi[Y], X); }
    const rows = [...hi.keys()].filter((Y) => hi[Y] - lo[Y] > W * 0.12), y0 = Math.max(0, rows[0] * S - 6), y1 = Math.min(h, (rows[rows.length - 1] + 1) * S + 6), x0 = Math.max(0, Math.min(...rows.map((Y) => lo[Y])) * S - 6), x1 = Math.min(w, (Math.max(...rows.map((Y) => hi[Y])) + 1) * S + 6);
    // 不是紙的地方，光線照旁邊的紙算；鄰居一起平均，才不會看得出一格一格
    const ok = (X, Y) => hi[Y] >= 0 && X >= lo[Y] && X <= hi[Y];
    const soft = (a, first) => { const o = new Float32Array(W * H); for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { let s = 0, c = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const xx = X + i, yy = Y + j; if (xx < 0 || yy < 0 || xx >= W || yy >= H || (first && !ok(xx, yy))) continue; s += a[yy * W + xx]; c++; } o[Y * W + X] = c ? s / c : a[Y * W + X]; } return o; };
    const M3 = top.map((a) => soft(soft(a, true)));
    for (let y = y0; y < y1; y++) {
      const fy = Math.max(0, Math.min(H - 1.001, y / S - 0.5)), Y = Math.floor(fy), ty = fy - Y, row = Math.min(H - 1, Math.floor(y / S)), off = hi[row] < 0;
      for (let x = x0; x < x1; x++) {
        const i = (y * w + x) * 4;
        if (off || x < lo[row] * S - 4 || x > (hi[row] + 1) * S + 4) { p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = 254; continue; } // 254：塗白的，不是紙
        const fx = Math.max(0, Math.min(W - 1.001, x / S - 0.5)), X = Math.floor(fx), tx = fx - X, a = Y * W + X, r = W > 1 ? 1 : 0, dn = H > 1 ? W : 0;
        for (let c = 0; c < 3; c++) { const L2 = M3[c], l = (L2[a] * (1 - tx) + L2[a + r] * tx) * (1 - ty) + (L2[a + dn] * (1 - tx) + L2[a + dn + r] * tx) * ty; let q = Math.min(1, (p[i + c] * 1.03) / Math.max(30, l)); q = q * q * (3 - 2 * q); p[i + c] = q * 255; } // 淡的更白、深的更黑
      }
    }
    // 紙的邊邊露出來的桌子：從四邊往裡面走，走到連續六點都是紙的白色為止
    const trim = (start, step, len) => { let run = 0; for (let k = 0, n = 0, i = start; k < len && n < S * 2.4; k++, i += step) { if (p[i + 3] === 254) continue; n++; run = Math.min(p[i], p[i + 1], p[i + 2]) > 214 ? run + 1 : 0; if (run >= 6) return; if (!run) p[i] = p[i + 1] = p[i + 2] = 255; } };
    for (let y = y0; y < y1; y++) { trim((y * w + x0) * 4, 4, x1 - x0); trim((y * w + x1 - 1) * 4, -4, x1 - x0); }
    for (let x = x0; x < x1; x++) { trim((y0 * w + x) * 4, w * 4, y1 - y0); trim(((y1 - 1) * w + x) * 4, -w * 4, y1 - y0); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  // ---------- 一整面譜 ----------
  async function page(host, d, id) {
    leave();
    v = { host, d, id, ab: new AbortController(), urls: [], o: { ...M.of(d.state(), d.sid).o }, held: new Map(), solid: d.solid(), timers: new Set() };
    const q = v;
    host.addEventListener("click", (e) => { if (v === q) click(e).catch((x) => d.notice(x.message, true)); }, { signal: v.ab.signal });
    host.addEventListener("change", (e) => { if (v === q && e.target.type === "file") add(e.target).catch((x) => d.notice(x.message, true)); }, { signal: v.ab.signal });
    host.addEventListener("pointerdown", () => Snd.wake(), { capture: true, signal: v.ab.signal });
    try {
      if (id) { v.x = await get(id); if (v !== q) return; if (v.x) return stand(); return d.go("music/shelf"); }
      const list = await all();
      if (v === q) shelf(list);
    } catch (e) { if (v === q) host.innerHTML = `<section class="mu mu-shelf"><header class="mu-bar"><a class="mu-back" href="#music" aria-label="回音樂教室">${d.icon("back")}</a><div class="mu-name"><h1>自己的譜</h1></div></header><p class="mu-none">${esc(e.message || "打不開放照片的地方")}</p></section>`; }
  }
  function leave() {
    if (!v) return;
    const q = v;
    v = null;
    q.ab.abort();
    q.urls.forEach((u) => URL.revokeObjectURL(u));
    q.timers.forEach(clearTimeout);
    if (q.beat) clearInterval(q.beat);
    if (q.keys) q.keys.dispose();
    if (q.lamp) q.lamp.release().catch(() => {});
    Snd.hush();
  }
  const url = (b) => { const u = URL.createObjectURL(b); v.urls.push(u); return u; };
  const pickers = (more) => `<label class="button${more ? " secondary" : ""}">${v.d.icon("camera")}<span>${more ? "加一頁" : "拍一份譜"}</span><input type="file" accept="image/*" capture="environment" data-kind="shot" /></label>${more ? "" : `<label class="button secondary">${v.d.icon("image")}<span>從照片選</span><input type="file" accept="image/*" multiple data-kind="pick" /></label>`}`;
  function shelf(list) {
    const { host, d } = v, icon = d.icon;
    host.innerHTML = `<section class="mu mu-shelf">
      <header class="mu-bar"><a class="mu-back" href="#music" aria-label="回音樂教室">${icon("back")}</a><div class="mu-name"><h1>自己的譜</h1></div></header>
      <div class="mu-board"><div class="mu-lead"><p>${list.length ? "拍下家裡的譜，放在這裡，練的時候打開來" : "家裡買的譜、老師給的譜，拍下來放在這裡。練的時候打開來，下面就是琴鍵"}</p><div class="mu-acts">${pickers(false)}</div><small>照片只留在這台裝置，不會上傳，也不會跟別台同步</small></div>
      <ul class="mu-pins">${list.map((x, i) => `<li style="--t:${[-1.6, 1.1, -0.6, 1.8, -1.2][i % 5]}deg"><a href="#music/shelf/${x.id}"><i class="mu-clip" aria-hidden="true"></i><img src="${url(x.pages[0].b)}" alt="" loading="lazy" /><b>${esc(x.n)}</b><small>${x.pages.length > 1 ? `${x.pages.length} 頁` : ""}</small></a></li>`).join("")}${list.length ? "" : `<li class="is-ghost" style="--t:-1.6deg" aria-hidden="true"><i></i></li><li class="is-ghost" style="--t:1.1deg" aria-hidden="true"><i></i></li><li class="is-ghost" style="--t:-0.6deg" aria-hidden="true"><i></i></li>`}</ul></div>
      <p class="visually-hidden" role="status"></p>
    </section>`;
  }
  async function add(input) {
    const files = [...input.files].slice(0, PAGES), q = v, d = v.d;
    input.value = "";
    if (!files.length) return;
    v.host.querySelector("section").classList.add("is-busy");
    d.notice("正在把紙變白");
    const pages = [];
    for (const f of files) { pages.push(await clean(f)); if (v !== q) return; }
    d.notice("");
    if (v.x) {
      if (v.x.pages.length + pages.length > PAGES) throw Error(`一份最多 ${PAGES} 頁`);
      v.x.pages.push(...pages);
      await put(v.x);
      if (v !== q) return;
      stand(true);
      return;
    }
    const now = new Date(), x = { id: "s" + now.getTime().toString(36), n: `${now.getMonth() + 1} 月 ${now.getDate()} 日拍的譜`, at: now.toISOString(), pages };
    try { await put(x); } catch (_) { throw Error("這台裝置的空間不夠，照片沒有存進去"); }
    many++;
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // 請瀏覽器不要自己清掉
    if (v === q) d.go("music/shelf/" + x.id);
  }

  // ---------- 放上譜架 ----------
  function stand(end) {
    const { host, d, x } = v, icon = d.icon;
    v.keys && v.keys.dispose();
    v.keys = null;
    host.innerHTML = `<section class="mu mu-song mu-own" data-inst="${v.o.i}"${v.solid ? ' data-look="3d"' : ""}>
      <header class="mu-bar"><a class="mu-back" href="#music/shelf" aria-label="回自己的譜">${icon("back")}</a><div class="mu-name"><label class="mu-title"><span class="visually-hidden">這份譜的名字</span><input type="text" maxlength="24" value="${esc(x.n)}" autocomplete="off" enterkeyhint="done" /></label></div><div class="mu-tabs" role="group" aria-label="下面放什麼"><button type="button" data-low="piano" aria-pressed="${v.low ? v.low === "piano" : v.o.i === "piano"}">鋼琴</button><button type="button" data-low="drum" aria-pressed="${v.low ? v.low === "drum" : v.o.i === "drum"}">空靈鼓</button><button type="button" data-low="none" aria-pressed="${v.low === "none"}">只看譜</button></div><div class="mu-tools"><button type="button" class="mu-ib" data-act="beat" aria-pressed="false">${K.ICON.beat}<span>節拍器</span></button><label class="mu-ib">${icon("camera")}<span>加一頁</span><input type="file" accept="image/*" capture="environment" /></label><button type="button" class="mu-ib" data-act="drop">${icon("trash")}<span>丟掉</span></button></div></header>
      <div class="mu-desk"><div class="mu-paper" tabindex="0" role="region" aria-label="${esc(x.n)}"><div class="mu-pages" style="--zoom:${v.zoom || 1}">${x.pages.map((p, i) => `<img src="${url(p.b)}" width="${p.w}" height="${p.h}" alt="第 ${i + 1} 頁" />`).join("")}</div></div><div class="mu-zoom"><button type="button" data-zoom="-1" aria-label="縮小">－</button><button type="button" data-zoom="1" aria-label="放大">＋</button></div><div class="mu-lip" aria-hidden="true"></div></div>
      <div class="mu-tempo" hidden><button type="button" data-bpm="-4" aria-label="慢一點">－</button><b>一分鐘 <span>${v.bpm || 80}</span> 拍</b><button type="button" data-bpm="4" aria-label="快一點">＋</button><div class="mu-seg" role="group" aria-label="一小節幾拍">${[2, 3, 4].map((n) => `<button type="button" data-bar="${n}" aria-pressed="${(v.bar || 4) === n}">${n} 拍</button>`).join("")}</div></div>
      <div class="mu-inst"></div></section>`;
    v.bpm = v.bpm || 80;
    v.bar = v.bar || 4;
    v.low = v.low || v.o.i;
    low(v.low);
    const t = $(".mu-title input");
    t.addEventListener("change", async () => { x.n = t.value.trim().slice(0, 24) || x.n; t.value = x.n; await put(x); });
    t.addEventListener("keydown", (e) => { if (e.key === "Enter") t.blur(); });
    if (end) requestAnimationFrame(() => { const p = v && $(".mu-paper"); if (p) p.scrollTo({ top: p.scrollHeight }); });
    if (navigator.wakeLock) { const q = v; navigator.wakeLock.request("screen").then((l) => (v === q ? (v.lamp = l) : l.release()), () => {}); }
  }
  async function low(k) {
    v.low = k;
    const s = $(".mu-song"), host = $(".mu-inst"), q = v, o = v.o;
    s.classList.toggle("is-bare", k === "none");
    if (k !== "none") s.dataset.inst = k;
    v.host.querySelectorAll("[data-low]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.low === k)));
    if (v.keys) v.keys.dispose();
    v.keys = null;
    host.replaceChildren();
    if (k === "none") return;
    Snd.load(k);
    const down = (m, f = 0.75) => { Snd.wake(); const h = Snd.note(k, m, { vel: f }); if (h) v.held.set(m, h); if (v.keys) v.keys.down(m, "me"); }, up = (m) => { if (!v) return; const h = v.held.get(m); if (h && k === "piano") h.stop(); v.held.delete(m); if (v.keys) v.keys.up(m, "me"); };
    const n = host.clientWidth < 520 ? 9 : host.clientWidth < 900 ? 14 : 20, wi = L.MusicKeys.wi(60) - Math.floor(n * 0.4), key = (i) => Math.floor(i / 7) * 12 + [0, 2, 4, 5, 7, 9, 11][i % 7];
    const x = await K.mount(host, k, { ...(k === "drum" ? { kind: o.d, key: o.k, flip: Boolean(o.f), tint: K.TINTS[o.c][0], onHit: down, title: "" } : { lo: key(wi), hi: key(wi + n - 1), title: "", label: (m) => (m % 12 === 0 ? K.keyName(m, o.n || "sol") : ""), min: 32, onDown: down, onUp: up }), solid: v.solid, calm: calm(), gone: () => v !== q || v.low !== k, lost: () => { if (v === q) low(k); } });
    if (!x) return;
    if (v !== q || v.low !== k) return x.dispose();
    v.keys = x;
  }
  // 節拍器
  async function beat(on) {
    clearInterval(v.beat);
    v.beat = 0;
    $('[data-act="beat"]').setAttribute("aria-pressed", String(on));
    $(".mu-tempo").hidden = !on;
    if (!on) return;
    await Snd.wake();
    if (!v) return;
    let next = Snd.now() + 0.1, i = 0;
    v.beat = setInterval(() => { while (next < Snd.now() + 0.2) { Snd.click(next, i % v.bar === 0); i++; next += 60 / v.bpm; } }, 40);
  }
  async function click(e) {
    const b = e.target.closest("button");
    if (!b || !v) return;
    if (b.dataset.low) return low(b.dataset.low);
    if (b.dataset.zoom) { v.zoom = Math.max(0.6, Math.min(2.4, (v.zoom || 1) + Number(b.dataset.zoom) * 0.2)); $(".mu-pages").style.setProperty("--zoom", v.zoom); return; }
    if (b.dataset.bpm) { v.bpm = Math.max(40, Math.min(200, v.bpm + Number(b.dataset.bpm))); $(".mu-tempo span").textContent = v.bpm; return; }
    if (b.dataset.bar) { v.bar = Number(b.dataset.bar); v.host.querySelectorAll("[data-bar]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); return; }
    const a = b.dataset.act;
    if (a === "beat") return beat(!v.beat);
    if (a === "drop") {
      const s = b.querySelector("span");
      if (!v.sure) { v.sure = true; s.textContent = "再按一次"; const q = v, t = setTimeout(() => { if (v === q) { v.sure = false; if (s.isConnected) s.textContent = "丟掉"; } }, 3200); v.timers.add(t); return; }
      const { d, x } = v;
      await del(x.id);
      many = Math.max(0, many - 1);
      d.notice(`「${x.n}」丟掉了`);
      d.go("music/shelf");
    }
  }
  L.MusicShelf = { page, leave, count: () => many, whiten, DB };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/read-ui.js ---- */
(function (g) {
  "use strict";
  // 音樂課：認譜（2026-12-31）。看一個音，在琴鍵（或鼓）上找到它；也可以只用聽的。
  // 十題一組；常常認錯的、還沒看過的先出來。答錯先說「你按的是哪一個、要往哪邊」，第二次還錯才亮出來。
  const L = (g.LS = g.LS || {});
  const T = g.MusicTheory,
    S = g.MusicScore,
    W = g.MusicTell,
    M = L.Music,
    K = L.MusicKit,
    Snd = L.MusicSound,
    Ear = L.MusicEar;
  const calm = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  // 一步一步加：c 是哪個譜號，ps 是哪幾個音
  const span = (a, b) => { const out = []; for (let m = a; m <= b; m++) if (T.write(m, "C").alter === 0) out.push(m); return out; };
  const STEPS = [
    { n: "五個音", s: "中央 Do 到 Sol", c: "t", ps: span(60, 67) },
    { n: "到高音 Do", s: "多三個：La、Si、Do", c: "t", ps: span(60, 72) },
    { n: "到最上面", s: "一直到第五線的上面", c: "t", ps: span(60, 79) },
    { n: "左手的譜", s: "低音譜號，Fa 到中央 Do", c: "b", ps: span(53, 60) },
    { n: "左手多一點", s: "低音譜號，兩個 Do 中間", c: "b", ps: span(48, 60) },
    { n: "兩隻手", s: "兩種譜號都有", c: "tb", ps: span(48, 79) },
  ];
  const N = 10;
  let v = null;
  const $ = (s) => v.host.querySelector(s);
  const drum = () => v.o.i === "drum";
  // 鼓上有的音：照鼓的 1 是哪個音，寫在五線譜上用 C 大調（1 = Do）
  const onDrum = (kind) => T.DRUMS[kind].s.map((s) => 60 + s);
  const pool = (k) => { const q = STEPS[k], have = drum() ? new Set(onDrum(v.o.d)) : null; return q.ps.flatMap((m) => (q.c === "tb" ? (m < 60 ? ["b" + m] : m === 60 ? ["t60", "b60"] : ["t" + m]) : [q.c + m])).filter((x) => !have || have.has(Number(x.slice(1)))); };
  const rec = () => M.of(v.d.state(), v.d.sid).r;
  const good = (x) => { const r = rec()[(v.ear ? "e" : "") + x] || rec()[x]; return r && r[0] >= 3 && r[0] > r[1] * 2; };
  // 從哪一步開始：第一個還沒全認得的
  const firstStep = () => { const list = STEPS.map((_, i) => i).filter((i) => pool(i).length >= 4); return list.find((i) => !pool(i).every(good)) ?? list[list.length - 1]; };

  function page(host, d) {
    leave();
    v = { host, d, o: { ...M.of(d.state(), d.sid).o }, ab: new AbortController(), keys: null, solid: d.solid(), gone: false, timers: new Set(), ear: false, k: 0, list: [], step: 0, held: new Map() };
    v.step = firstStep();
    const icon = d.icon;
    host.innerHTML = `<section class="mu mu-song mu-read" data-inst="${v.o.i}"${v.solid ? ' data-look="3d"' : ""}>
      <header class="mu-bar"><a class="mu-back" href="#music" aria-label="回音樂教室">${icon("back")}</a><div class="mu-name"><h1>認譜</h1></div><div class="mu-tabs" role="group" aria-label="怎麼認"><button type="button" data-ear="0" aria-pressed="true">看譜找${drum() ? "鼓片" : "鍵"}</button><button type="button" data-ear="1" aria-pressed="false">聽音找${drum() ? "鼓片" : "鍵"}</button></div></header>
      <div class="mu-desk"><div class="mu-card" aria-live="polite"></div></div>
      <div class="mu-ctl is-run"><div class="mu-talk" data-mood="curious"><span class="mu-face" aria-hidden="true">${L.Art.mascot("curious")}</span><p></p></div><div class="mu-dots" aria-hidden="true"></div><button type="button" class="button secondary" data-act="hint">${icon("bulb")}<span>提示</span></button></div>
      <div class="mu-inst"></div>
    </section>`;
    const on = (t, k, fn, opt) => t.addEventListener(k, fn, { signal: v.ab.signal, ...(opt || {}) });
    on(host, "click", click);
    on(host, "pointerdown", () => Snd.wake(), { capture: true });
    on(document, "keydown", (e) => { if (e.repeat || (e.target.closest && e.target.closest("input, textarea"))) return; const m = K.typed(e, v.o.i, drum() ? v.o.k : 60); if (m === null) return; e.preventDefault(); down(m); later(180, () => up(m)); });
    Snd.load(v.o.i);
    mount();
    round();
  }
  function leave() {
    if (!v) return;
    const q = v;
    v = null;
    q.gone = true;
    q.ab.abort();
    q.timers.forEach(clearTimeout);
    if (q.keys) q.keys.dispose();
    Snd.hush();
  }
  const later = (ms, fn) => { const q = v, t = setTimeout(() => { q.timers.delete(t); if (v === q) fn(); }, ms); q.timers.add(t); return t; };
  async function mount() {
    const q = v, host = $(".mu-inst"), ps = STEPS[v.step].ps, o = v.o;
    if (v.keys) v.keys.dispose();
    v.keys = null;
    host.replaceChildren();
    const [lo, hi] = L.MusicKeys.range(ps, host.clientWidth < 520 ? 8 : host.clientWidth < 900 ? 10 : 14);
    // 琴鍵上只寫 Do：要自己從 Do 數過去，不然看字就好了
    const at = drum() ? { kind: o.d, key: o.k, flip: Boolean(o.f), tint: K.TINTS[o.c][0], onHit: down, title: "", area: (w, h) => K.beside($(".mu-desk"), $(".mu-inst"), w, h) } : { lo, hi, title: "", label: (m) => (m % 12 === 0 ? K.keyName(m, o.n || "sol") : ""), min: host.clientWidth < 520 ? 34 : 40, onDown: down, onUp: up };
    const x = await K.mount(host, o.i, { ...at, solid: v.solid, calm: calm(), gone: () => v !== q, lost: () => { if (v === q) mount(); } });
    if (!x) return;
    if (v !== q) return x.dispose();
    v.keys = x;
  }
  const bigDo = () => (drum() ? T.drumDo(v.o.d, v.o.k) : 60);
  // 譜上的音 → 這個樂器真的發出來的音
  const real = (m) => bigDo() + (m - 60);

  // ---------- 一組十題 ----------
  function round() {
    const all = pool(v.step), r = rec(), key = (x) => (v.ear ? "e" + x.slice(1) : x), need = (x) => { const q = r[key(x)] || [0, 0]; return (q[0] ? 1 : 2.4) + (q[1] / (q[0] + q[1] + 1)) * 4 + (q[0] < 3 ? 0.8 : 0); };
    v.list = [];
    while (v.list.length < N) {
      const last = v.list[v.list.length - 1], own = all.filter((x) => x !== last && Number(x.slice(1)) !== Number((last || "x0").slice(1))), w = own.map((x) => need(x) / (1 + v.list.filter((y) => y === x).length * 2.4)), sum = w.reduce((a, b) => a + b, 0);
      let p = Math.random() * sum, i = 0;
      while (i < own.length - 1 && (p -= w[i]) > 0) i++;
      v.list.push(own[i] || all[0]);
    }
    v.k = 0;
    v.marks = [];
    v.weak = new Set();
    ask();
  }
  function ask() {
    const x = v.list[v.k];
    v.bad = 0;
    v.done = false;
    v.shown = false;
    if (v.keys) v.keys.clear();
    card(x, false);
    dots();
    if (v.ear) { talk(v.k ? "這個音呢？" : "先聽 Do，再聽下一個音。在哪裡？"); play(true); }
    else talk(v.k ? ["這個呢？", "下一個", "這是哪一個音？"][v.k % 3] : `看譜，在${drum() ? "鼓" : "琴鍵"}上找到這個音`);
  }
  function card(x, open) {
    const c = $(".mu-card"), m = Number(x.slice(1)), treble = x[0] === "t", icon = v.d.icon;
    c.className = "mu-card" + (open ? " is-open" : "");
    if (v.ear && !open) { c.innerHTML = `<button type="button" class="mu-hear" data-act="again" aria-label="再聽一次">${icon("ear")}<span>再聽一次</span></button>`; return; }
    c.innerHTML = `<div class="mu-one">${one(m, treble, open)}</div>${open ? `<p class="mu-ans"><b>${W.full(T.write(m, "C"))}</b><small>${T.write(m, "C").letter}${drum() ? `　簡譜 ${T.dots(T.degree(m - 60))}` : ""}</small></p>` : ""}`;
  }
  // 一個大大的音
  function one(m, treble, open) {
    const h = $(".mu-desk").clientHeight, s = Math.max(11, Math.min(34, (h - 96) / 10.4, ($(".mu-desk").clientWidth - 60) / 19)), st = T.write(m, "C").step, y = ((treble ? 38 : 26) - st) / 2, G = g.MusicGlyphs, k = s / 100, f = (n) => n.toFixed(1), W0 = 19 * s, top = 3.6 * s, x = 11.2 * s;
    const lines = [0, 1, 2, 3, 4].map((i) => `M${f(1 * s)} ${f(top + i * s)}H${f(W0 - s)}`).join(""), led = [];
    for (let l = 5; l <= y + 1e-6; l++) led.push(l);
    for (let l = -1; l >= y - 1e-6; l--) led.push(l);
    const glyph = (id, gx, gy, c) => `<path class="${c}" d="${G[id].d}" transform="translate(${f(gx)} ${f(gy)}) scale(${f(k * 1000) / 1000})"/>`;
    return `<svg class="ms" viewBox="0 0 ${f(W0)} ${f(11.4 * s)}" width="${f(W0)}" height="${f(11.4 * s)}" role="img" aria-label="${open ? W.full(T.write(m, "C")) : `${treble ? "高音" : "低音"}譜號，${W.spot(y)}的音`}"><path class="ms-lines" style="stroke-width:${f(s * 0.11)}" d="${lines}"/>${glyph(treble ? "clefG" : "clefF", 1.9 * s, top + (treble ? 3 : 1) * s, "ms-ink")}${led.map((l) => `<path class="ms-ledger" style="stroke-width:${f(s * 0.14)}" d="M${f(x - 0.5 * s)} ${f(top + l * s)}h${f(2.7 * s)}"/>`).join("")}${glyph("whole", x, top + y * s, open ? "mu-got" : "ms-ink")}</svg>`;
  }
  const dots = () => { $(".mu-dots").innerHTML = Array.from({ length: N }, (_, i) => `<i class="${v.marks[i] === undefined ? (i === v.k ? "now" : "") : v.marks[i] ? "ok" : "no"}"></i>`).join(""); };
  function talk(text, mood = "curious") { const b = $(".mu-talk"); if (!b) return; b.querySelector("p").textContent = text; if (b.dataset.mood !== mood) { b.dataset.mood = mood; b.querySelector(".mu-face").innerHTML = L.Art.mascot(mood); } }
  // 用聽的：先彈 Do，再彈這個音
  async function play(first) {
    const q = v, k = v.k;
    await Promise.all([Snd.wake(), Snd.load(v.o.i)]);
    if (v !== q || v.k !== k || !v.ear) return;
    const t = Snd.now() + (first ? 0.25 : 0.05), m = Number(v.list[v.k].slice(1));
    Snd.note(v.o.i, bigDo(), { at: t, dur: 0.55, vel: 0.7 });
    Snd.note(v.o.i, real(m), { at: t + 0.8, dur: 1, vel: 0.8 });
    if (v.keys) { v.keys.down(bigDo(), "l"); later(700, () => v.keys && v.keys.up(bigDo(), "l")); }
  }

  // ---------- 按了一個音 ----------
  function down(m, f = 0.75) {
    Snd.wake();
    const h = Snd.note(v.o.i, m, { vel: f });
    if (h) v.held.set(m, h);
    if (v.keys) v.keys.down(m, "me");
    if (v.done || v.over) return;
    const x = v.list[v.k], want = Number(x.slice(1)), got = m - bigDo() + 60, key = v.ear ? "e" + want : x;
    // 差八度：唱名對，位置不對
    if (got === want) {
      v.done = true;
      const ok = v.bad === 0 && !v.shown;
      v.marks[v.k] = ok;
      if (!ok) v.weak.add(x);
      v.d.mutate((s) => M.read(s, v.d.sid, key, ok));
      card(x, true);
      dots();
      if (v.keys) { v.keys.hint([]); v.keys.good(m); }
      const run = v.marks.length - 1 - v.marks.lastIndexOf(false);
      talk(ok ? (run === 3 ? "三個都對" : run === 5 ? "連對五個" : run === 10 ? "十個全對" : ["對", "就是它", "找到了"][v.k % 3]) : `${W.full(T.write(want, "C"))} 在這裡`, "happy");
      later(ok ? 900 : 1700, () => { if (v.k + 1 >= N) return end(); v.k++; ask(); });
      return;
    }
    v.bad++;
    if (v.keys) v.keys.wrong(m, got < want ? "up" : "down");
    const w = T.write(got, "C"), name = w ? W.full(w) : "";
    if ((got - want) % 12 === 0) talk(`是 ${name}，可是要${got < want ? "高" : "低"}一個八度的那個`, "think");
    else talk(v.ear ? `你按的是 ${name}，要再${got < want ? "高" : "低"}一點` : `你按的是 ${name}。${v.bad >= 2 ? "看亮起來的地方" : `要往${got < want ? (drum() ? "高的" : "右") : drum() ? "低的" : "左"}邊找`}`, "think");
    if (v.bad >= 2 && v.keys) v.keys.hint([{ midi: real(want), hand: "r" }]);
  }
  function up(m) { const h = v && v.held.get(m); if (h && !drum()) h.stop(); if (v) { v.held.delete(m); if (v.keys) v.keys.up(m, "me"); } }
  // 提示：從認得的「地標」數過去
  function hint() {
    if (v.done || v.over) return;
    const x = v.list[v.k], m = Number(x.slice(1)), st = T.write(m, "C").step, marks = x[0] === "t" ? [[60, "中央 Do，下加一線"], [67, "Sol，第二線"], [72, "高音 Do，第三間"]] : [[60, "中央 Do，上加一線"], [53, "Fa，第四線"], [48, "Do，第二間"]];
    v.shown = true;
    if (v.ear) { play(); talk("再聽一次。心裡從 Do 開始唱上去，唱到一樣高"); return; }
    const [a, name] = marks.reduce((p, q) => (Math.abs(T.write(q[0], "C").step - st) < Math.abs(T.write(p[0], "C").step - st) ? q : p)), n = st - T.write(a, "C").step;
    talk(n ? `先記住 ${name}。從那裡往${n > 0 ? "上" : "下"}數 ${Math.abs(n)} 個` : `這個要記住：${name}`, "think");
    if (v.keys && n) v.keys.hint([{ midi: real(a), hand: "l" }]);
  }

  function end() {
    v.over = true;
    const ok = v.marks.filter(Boolean).length, all = pool(v.step).every(good), next = v.step + 1 < STEPS.length && pool(v.step + 1).length >= 4 ? v.step + 1 : null, icon = v.d.icon, weak = [...v.weak].map((x) => W.full(T.write(Number(x.slice(1)), "C")));
    $(".mu-card").className = "mu-card is-end";
    $(".mu-card").innerHTML = `<div class="mu-fin"><h2>${ok === N ? "十個全對" : `十個對 ${ok} 個`}</h2><p>${weak.length ? `${[...new Set(weak)].join("、")} 下次先出來` : v.ear ? "耳朵很靈" : "看一眼就知道了"}</p><div class="mu-steps">${STEPS.map((q, i) => (pool(i).length < 4 ? "" : `<button type="button" data-step="${i}" aria-pressed="${i === v.step}" class="${pool(i).every(good) ? "is-got" : ""}"><b>${q.n}</b><small>${q.s}</small></button>`)).join("")}</div><div class="mu-acts"><button type="button" class="button" data-act="${ok >= 8 && next !== null && all ? "next" : "more"}">${ok >= 8 && next !== null && all ? `下一步：${STEPS[next].n}` : "再來十個"}${icon("arrow")}</button><a class="button secondary" href="#music">回音樂教室</a></div></div>`;
    talk(ok >= 8 ? "愈來愈快了" : "錯的那幾個，等一下會再出來", ok >= 8 ? "happy" : "curious");
    dots();
    if (ok >= 8 && v.d.stamp) v.d.stamp();
  }
  function click(e) {
    const b = e.target.closest("button");
    if (!b || !v) return;
    if (b.dataset.ear !== undefined) { v.ear = b.dataset.ear === "1"; v.host.querySelectorAll("[data-ear]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); v.over = false; round(); return; }
    if (b.dataset.step !== undefined) { v.step = Number(b.dataset.step); v.over = false; mount(); round(); return; }
    const a = b.dataset.act;
    if (a === "again") play();
    else if (a === "hint") hint();
    else if (a === "more") { v.over = false; round(); }
    else if (a === "next") { v.step++; v.over = false; mount(); round(); }
  }
  L.MusicReadUI = { page, leave, STEPS };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/punch-ui.js ---- */
(function (g) {
  "use strict";
  // 音樂課：打洞作曲（2026-12-31）。一條紙捲，點一下打一個洞；轉把手，紙捲往前走，洞經過就響。
  // 做好的紙捲會變成一張真的譜（五線譜、簡譜），和其他歌一樣可以練。
  const L = (g.LS = g.LS || {});
  const T = g.MusicTheory,
    M = L.Music,
    K = L.MusicKit,
    Snd = L.MusicSound;
  const R = K.ROWS.length,
    COLS = M.STEPS;
  const calm = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  let v = null;
  const $ = (s) => v.host.querySelector(s);
  const base = () => (v.o.i === "drum" ? T.drumDo(v.o.d, v.o.k) : 60);
  // 起頭：給一小段，改一改就是自己的
  const START = "f,,h,,j,,h,,f,,,,,,,";

  function page(host, d, id) {
    leave();
    const of = M.of(d.state(), d.sid), old = of.my.find((x) => x.id === id);
    v = { host, d, o: { ...of.o }, id: old ? old.id : "", n: old ? old.n : "", cells: K.cells(old ? old.g : START).map((c) => new Set(c)), fresh: !old, dirty: false, ab: new AbortController(), at: 0, run: null, timers: new Set() };
    while (v.cells.length < COLS) v.cells.push(new Set());
    const icon = d.icon;
    host.innerHTML = `<section class="mu mu-song mu-punch" data-inst="${v.o.i}">
      <header class="mu-bar"><a class="mu-back" href="#music" aria-label="回音樂教室">${icon("back")}</a><div class="mu-name"><h1 class="visually-hidden">打洞作曲</h1><label class="mu-title"><span class="visually-hidden">歌的名字</span><input type="text" maxlength="14" value="${esc(v.n)}" placeholder="幫這首歌取名字" autocomplete="off" enterkeyhint="done" /></label></div><div class="mu-tools"><button type="button" class="mu-ib" data-act="undo" disabled>${icon("back")}<span>上一步</span></button><button type="button" class="mu-ib" data-act="wipe">${icon("trash")}<span>${v.fresh ? "清掉" : "丟掉"}</span></button></div></header>
      <div class="mu-bench"><div class="mu-names" aria-hidden="true">${K.ROWS.map((s, i) => ({ s, i })).reverse().map(({ s, i }) => { const q = T.degree(s), no = v.o.i === "drum" && !T.DRUMS[v.o.d].s.includes(s); return `<span class="${q.deg === 1 ? "is-do" : ""}${no ? " is-no" : ""}" data-i="${i}">${v.o.i === "drum" ? T.dots(q) : T.SOL[q.deg]}</span>`; }).join("")}</div>
        <div class="mu-strip-box" tabindex="0" role="application" aria-label="紙捲。用方向鍵移動，按空白鍵打洞"><div class="mu-long"><canvas></canvas><i class="mu-spot" hidden></i></div></div><i class="mu-reader" aria-hidden="true"></i></div>
      <div class="mu-crankrow"><button type="button" class="button" data-act="play">${icon("play")}<span>自動轉</span></button><p class="mu-say" role="status">${v.fresh ? "點紙捲，打一個洞。轉把手，聽聽看" : "點一下打洞，再點一下補起來"}</p><button type="button" class="button secondary" data-act="score">${K.ICON.punch}<span>變成譜</span></button><div class="mu-crank" role="slider" tabindex="0" aria-label="把手，轉它紙捲就往前走" aria-valuemin="0" aria-valuemax="${COLS / 2}" aria-valuenow="0"><svg viewBox="-70 -70 140 140" aria-hidden="true"><circle class="a" r="46"/><circle class="b" r="13"/><g class="arm"><path d="M-8 0V-46H8V0Z"/><circle class="k" cy="-50" r="17"/></g></svg><span>轉把手</span></div></div>
    </section>`;
    v.canvas = $("canvas");
    v.undo = [];
    const on = (t, k, fn, opt) => t.addEventListener(k, fn, { signal: v.ab.signal, ...(opt || {}) });
    on(host, "click", click);
    on(host, "pointerdown", () => Snd.wake(), { capture: true });
    on($(".mu-long"), "click", tap);
    on($(".mu-title input"), "input", (e) => { v.n = e.target.value; v.dirty = true; soon(); });
    on($(".mu-title input"), "keydown", (e) => { if (e.key === "Enter") e.target.blur(); });
    on($(".mu-strip-box"), "keydown", keys);
    on($(".mu-strip-box"), "blur", () => ($(".mu-spot").hidden = true));
    crank(on);
    v.ro = new ResizeObserver(() => size());
    v.ro.observe($(".mu-strip-box"));
    size();
    Snd.load(v.o.i);
  }
  function leave() {
    if (!v) return;
    const q = v;
    halt();
    save();
    v = null;
    q.ab.abort();
    q.timers.forEach(clearTimeout);
    if (q.ro) q.ro.disconnect();
    Snd.hush();
  }

  // ---------- 紙捲 ----------
  function size() {
    const box = $(".mu-strip-box"), H = box.clientHeight, W = box.clientWidth;
    if (!H || !W) return;
    v.rh = H / R;
    v.cw = Math.max(26, Math.min(46, v.rh * 1.3));
    v.pad = Math.round(W * 0.2); // 讀紙捲的地方在左邊兩成
    const long = $(".mu-long");
    long.style.width = `${v.pad + v.cw * COLS + W * 0.8}px`;
    $(".mu-reader").style.left = `${box.offsetLeft + v.pad}px`;
    draw();
    scroll();
  }
  function draw() {
    const z = Math.min(2, g.devicePixelRatio || 1), w = v.cw * COLS + 8, h = v.rh * R, c = v.canvas, x = c.getContext("2d");
    c.width = Math.round(w * z);
    c.height = Math.round(h * z);
    c.style.cssText = `width:${w}px;height:${h}px;left:${v.pad - 4}px`;
    x.setTransform(z, 0, 0, z, 0, 0);
    x.fillStyle = "#f3e6c4";
    x.fillRect(0, 0, w, h);
    for (let b = 0; b < COLS / 8; b += 2) { x.fillStyle = "rgb(230 211 164 / 0.62)"; x.fillRect(4 + b * 8 * v.cw, 0, 8 * v.cw, h); }
    x.lineWidth = 1.4;
    for (let i = 0; i < R; i++) { const y = h - (i + 0.5) * v.rh, d = T.degree(K.ROWS[i]).deg === 1; x.strokeStyle = d ? "rgb(150 104 52 / 0.62)" : "rgb(150 104 52 / 0.26)"; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
    x.font = `600 ${Math.max(12, v.rh * 0.52)}px "Studio Serif", serif`;
    for (let i = 0; i <= COLS; i++) { const X = 4 + i * v.cw; x.strokeStyle = i % 8 === 0 ? "rgb(90 60 28 / 0.75)" : i % 2 === 0 ? "rgb(150 104 52 / 0.4)" : "rgb(150 104 52 / 0.16)"; x.beginPath(); x.moveTo(X, 0); x.lineTo(X, h); x.stroke(); }
    for (let i = 0; i < COLS; i++) for (const r of v.cells[i]) { const q = spot(i, r); hole(x, q.x + 4, q.y, "#2c2017"); }
  }
  const spot = (c, r) => ({ x: c * v.cw + v.cw / 2, y: v.rh * R - (r + 0.5) * v.rh });
  function hole(x, cx, cy, color) { const r = Math.min(v.rh * 0.42, v.cw * 0.4); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = color; x.fill(); x.lineWidth = 2; x.strokeStyle = "#a07f48"; x.stroke(); }
  // 紙捲走到第 at 格
  function scroll() { const b = $(".mu-strip-box"); v.auto = true; b.scrollLeft = v.at * v.cw; const s = $(".mu-crank"); s.setAttribute("aria-valuenow", String(Math.round(v.at / 2))); const arm = s.querySelector(".arm"); arm.style.transform = `rotate(${v.at * 45}deg)`; }
  const text = () => { let k = v.cells.length; while (k && !v.cells[k - 1].size) k--; return v.cells.slice(0, k).map((c) => [...c].sort((a, b) => a - b).map(K.letter).join("")).join(","); };
  function toggle(c, r, quiet) {
    if (c < 0 || c >= COLS || r < 0 || r >= R) return;
    const cell = v.cells[c], was = text();
    if (cell.has(r)) cell.delete(r);
    else {
      if (cell.size >= 3) return tell("同一個時間最多三個音");
      cell.add(r);
      if (!quiet) { const m = base() + K.ROWS[r]; Snd.pok(r / R); Snd.load(v.o.i).then(() => Snd.note(v.o.i, m, { dur: 0.6, vel: 0.75 })); chad(c, r); }
    }
    v.undo.push(was);
    if (v.undo.length > 60) v.undo.shift();
    $('[data-act="undo"]').disabled = false;
    v.dirty = true;
    draw();
    soon();
  }
  function chad(c, r) {
    if (calm()) return;
    const q = spot(c, r), i = document.createElement("i"), d = Math.min(v.rh * 0.84, v.cw * 0.8);
    i.className = "mu-chad";
    i.style.cssText = `left:${v.pad + q.x - d / 2}px;top:${q.y - d / 2}px;width:${d}px;height:${d}px;--dx:${Math.round((Math.random() - 0.5) * 70)}px;--dy:${90 + Math.round(Math.random() * 70)}px;--r:${Math.round(Math.random() * 300)}deg`;
    $(".mu-long").append(i);
    setTimeout(() => i.remove(), 1300);
  }
  function tap(e) {
    const b = v.canvas.getBoundingClientRect(), c = Math.floor((e.clientX - b.left - 4) / v.cw), r = R - 1 - Math.floor((e.clientY - b.top) / v.rh);
    toggle(c, r);
  }
  function keys(e) {
    const s = v.sel || (v.sel = { c: Math.round(v.at), r: 7 });
    const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (mv) { s.c = Math.max(0, Math.min(COLS - 1, s.c + mv[0])); s.r = Math.max(0, Math.min(R - 1, s.r + mv[1])); }
    else if (e.key === " " || e.key === "Enter") toggle(s.c, s.r);
    else return;
    e.preventDefault();
    const q = spot(s.c, s.r), i = $(".mu-spot"), b = $(".mu-strip-box"), x = v.pad + q.x;
    i.hidden = false;
    i.style.cssText = `left:${x - v.cw / 2}px;top:${q.y - v.rh / 2}px;width:${v.cw}px;height:${v.rh}px`;
    if (x < b.scrollLeft + 40 || x > b.scrollLeft + b.clientWidth - 60) b.scrollLeft = x - b.clientWidth / 2;
    tell(`第 ${s.c / 2 + 1} 拍，${T.say(T.degree(K.ROWS[s.r]))}${v.cells[s.c].has(s.r) ? "，有洞" : ""}`);
  }
  const tell = (t) => ($(".mu-say").textContent = t);

  // ---------- 轉把手 ----------
  // 從 a 格走到 b 格，中間的洞響一下
  function pass(a, b) {
    // 洞的正中間走到讀紙捲的那一條才響
    for (let c = Math.max(0, Math.ceil(a - 0.5 + 1e-6)); c <= Math.min(COLS - 1, Math.floor(b - 0.5 + 1e-6)); c++) for (const r of v.cells[c]) { Snd.note(v.o.i, base() + K.ROWS[r], { dur: 0.9, vel: 0.78 }); flash(c, r); }
  }
  function flash(c, r) {
    const q = spot(c, r), i = document.createElement("i"), d = Math.min(v.rh * 0.84, v.cw * 0.8);
    i.className = "mu-ring";
    i.style.cssText = `left:${v.pad + q.x - d / 2}px;top:${q.y - d / 2}px;width:${d}px;height:${d}px`;
    $(".mu-long").append(i);
    setTimeout(() => i.remove(), 520);
    const n = v.host.querySelector(`.mu-names [data-i="${r}"]`);
    if (n) { n.classList.add("is-on"); setTimeout(() => n.classList.remove("is-on"), 300); }
  }
  const lastCol = () => { let k = COLS; while (k && !v.cells[k - 1].size) k--; return k; };
  function move(d) {
    const was = v.at, end = Math.max(8, Math.ceil(lastCol() / 8) * 8);
    let to = v.at + d;
    if (to < 0) to = 0;
    if (to > end + 0.6) { v.at = 0; scroll(); return; } // 到底了：從頭再來
    if (d > 0) pass(was, to);
    v.at = to;
    scroll();
  }
  function crank(on) {
    const el = $(".mu-crank");
    let a0 = null;
    const ang = (e) => { const b = el.querySelector("svg").getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
    on(el, "pointerdown", (e) => { halt(); a0 = ang(e); el.setPointerCapture(e.pointerId); el.classList.add("is-held"); Snd.load(v.o.i); tell("一直轉，紙捲就一直走"); });
    on(el, "pointermove", (e) => { if (a0 === null) return; const a = ang(e); let d = a - a0; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; a0 = a; if (Math.abs(d) > 0.002) move((d / (Math.PI * 2)) * 8); });
    const off = () => { a0 = null; el.classList.remove("is-held"); };
    on(el, "pointerup", off);
    on(el, "pointercancel", off);
    on(el, "keydown", (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); halt(); move(d); });
    on($(".mu-strip-box"), "scroll", () => { if (v.auto) { v.auto = false; return; } if (v.run) return; v.at = Math.max(0, Math.min(COLS, $(".mu-strip-box").scrollLeft / v.cw)); $(".mu-crank .arm").style.transform = `rotate(${v.at * 45}deg)`; }, { passive: true });
  }
  async function auto() {
    if (v.run) return halt();
    if (!lastCol()) return tell("先打幾個洞");
    const q = v, b = $('[data-act="play"]');
    await Promise.all([Snd.wake(), Snd.load(v.o.i)]);
    if (v !== q) return;
    if (v.at >= Math.ceil(lastCol() / 8) * 8 - 0.5) v.at = 0;
    b.querySelector(".icon").outerHTML = K.ICON.stop;
    b.querySelector("span").textContent = "停";
    let t0 = performance.now(), raf = 0;
    const tick = (now) => {
      if (v !== q || !v.run) return;
      const d = Math.min(0.1, (now - t0) / 1000) * (108 / 60) * 2; // 一分鐘 108 拍，一格半拍
      t0 = now;
      const end = Math.max(8, Math.ceil(lastCol() / 8) * 8);
      if (v.at + d >= end) { pass(v.at, end); v.at = 0; scroll(); if (++v.run.n >= 2) return halt(); }
      else move(d);
      raf = requestAnimationFrame(tick);
    };
    v.run = { n: 0, end: () => cancelAnimationFrame(raf) };
    raf = requestAnimationFrame(tick);
    $(".mu-song").dataset.run = "punch";
  }
  function halt() {
    if (!v || !v.run) return;
    v.run.end();
    v.run = null;
    const b = $('[data-act="play"]');
    if (b) { b.querySelector(".icon").outerHTML = v.d.icon("play"); b.querySelector("span").textContent = "自動轉"; }
    const s = $(".mu-song");
    if (s) s.removeAttribute("data-run");
  }

  // ---------- 存起來 ----------
  let wait = 0;
  const soon = () => { clearTimeout(wait); wait = setTimeout(() => v && save(), 900); };
  function save() {
    clearTimeout(wait);
    if (!v || !v.dirty) return v ? v.id : "";
    const grid = text();
    if (!grid || (v.fresh && !v.id && grid === START.replace(/,+$/, "") && !v.n)) return "";
    try { v.id = v.d.mutate((s) => M.keep(s, v.d.sid, { id: v.id || undefined, n: v.n || nameIt(), g: grid })); v.dirty = false; } catch (e) { v.d.notice(e.message, true); }
    return v.id;
  }
  const nameIt = () => { const have = new Set(M.of(v.d.state(), v.d.sid).my.map((x) => x.n)); let i = 1; while (have.has(`我的歌 ${i}`)) i++; return (v.n = `我的歌 ${i}`); };
  function click(e) {
    const b = e.target.closest("button");
    if (!b || !v) return;
    const a = b.dataset.act;
    if (a === "play") auto();
    if (a === "undo") { const t = v.undo.pop(); if (t === undefined) return; v.cells = K.cells(t).map((c) => new Set(c)); while (v.cells.length < COLS) v.cells.push(new Set()); b.disabled = !v.undo.length; v.dirty = true; draw(); soon(); }
    if (a === "wipe") {
      if (!v.sure) { v.sure = true; b.querySelector("span").textContent = "再按一次"; const t = setTimeout(() => { if (!v) return; v.sure = false; if (b.isConnected) b.querySelector("span").textContent = v.id ? "丟掉" : "清掉"; }, 3200); v.timers.add(t); return; }
      halt();
      if (v.id) { const id = v.id; v.dirty = false; v.d.mutate((s) => M.drop(s, v.d.sid, id)); v.d.notice("這條紙捲丟掉了"); return v.d.go("music"); }
      v.undo.push(text());
      $('[data-act="undo"]').disabled = false;
      v.cells = Array.from({ length: COLS }, () => new Set());
      v.sure = false;
      b.querySelector("span").textContent = "清掉";
      v.at = 0;
      draw();
      scroll();
      tell("空白的紙捲，從第一格開始打");
    }
    if (a === "score") { v.dirty = v.dirty || !v.id; const id = save(); if (!id) return tell("先打幾個洞，才能變成譜"); v.d.go("music/" + id); }
  }
  L.MusicPunchUI = { page, leave };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/song-ui.js ---- */
(function (g) {
  "use strict";
  // 音樂課：一首歌的畫面（2026-12-31）。上面是譜、中間一排按鈕、下面是樂器。
  // 三種練法：聽一遍、一個一個來（等孩子彈對才往前）、跟著拍子。彈會一句，那一句的紙捲就打上洞。
  const L = (g.LS = g.LS || {});
  const T = g.MusicTheory,
    S = g.MusicScore,
    P = g.MusicPlay,
    W = g.MusicTell,
    M = L.Music,
    K = L.MusicKit,
    Snd = L.MusicSound,
    Ear = L.MusicEar;
  const E = (t) => L.Art ? String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]) : String(t);
  const calm = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const VIEWS = { staff: "五線譜", jian: "簡譜", roll: "紙捲" };
  const PACE = [[0.5, "慢"], [0.75, "中"], [1, "原速"]];
  let v = null; // 現在這一頁

  // ---------- 開始、離開 ----------
  function page(host, d, id) {
    leave();
    const of = M.of(d.state(), d.sid), raw = K.find(id, of.my);
    if (!raw) return d.go("music");
    const song = T.song(raw), o = { ...of.o };
    if (song.only === "drum") o.i = "drum";
    v = { host, d, id, song, o, part: -1, view: "", mode: "", run: null, keys: null, sheet: null, els: new Map(), ab: new AbortController(), gone: false, ear: "", rec: [], timers: new Set(), down: new Map(), solid: d.solid() };
    v.part = firstPart();
    v.view = o.i === "drum" ? (o.v === "staff" ? "staff" : "jian") : o.v;
    v.fit = o.i === "drum" ? T.fit(song, o.d) : null;
    frame();
    const on = (t, k, fn, opt) => t.addEventListener(k, fn, { signal: v.ab.signal, ...(opt || {}) });
    on(host, "click", click);
    on(host, "pointerdown", wake, { capture: true });
    on(paper(), "scroll", pager, { passive: true });
    on(document, "keydown", key);
    on(document, "keyup", keyUp);
    on(document, "visibilitychange", () => { if (document.hidden && v && v.mode) stop(); });
    let was = 0;
    v.ro = new ResizeObserver(() => { const w = paper().clientWidth; if (w && Math.abs(w - was) > 1) { was = w; draw(); if (!v.mode) snug(); } pager(); });
    v.ro.observe(paper());
    was = paper().clientWidth;
    draw();
    row();
    mount();
    Snd.load(o.i);
  }
  function leave() {
    if (!v) return;
    const q = v;
    v = null;
    q.gone = true;
    q.timers.forEach(clearTimeout);
    if (q.run && q.run.end) q.run.end();
    q.ab.abort();
    if (q.ro) q.ro.disconnect();
    if (q.keys) q.keys.dispose();
    Ear.stopMic(); // 正在問要不要允許的時候離開，也要關：不然答應以後麥克風會一直開著
    if (q.ear === "midi") Ear.stopMidi();
    if (q.lamp) q.lamp.release().catch(() => {});
    Snd.hush();
    document.querySelectorAll(".mu-print").forEach((x) => x.remove());
  }
  const later = (ms, fn) => { const q = v, t = setTimeout(() => { q.timers.delete(t); if (v === q) fn(); }, ms); q.timers.add(t); return t; };
  const cancel = (t) => { clearTimeout(t); if (v) v.timers.delete(t); };
  const $ = (s) => v.host.querySelector(s);
  const paper = () => $(".mu-paper");
  const wake = () => { Snd.wake(); };
  const drum = () => v.o.i === "drum";
  const own = () => Boolean(v.song.l); // 左手自己寫的歌
  const total = () => v.song.phrases.length;
  const bitsOf = () => { const x = M.song(v.d.state(), v.d.sid, v.id); return drum() ? x.d : x.p; };
  const isMine = () => v.id.startsWith("my-");
  // 一打開先練哪一句：第一個還沒會的；都會了就是整首
  function firstPart() { const x = M.song(v.d.state(), v.d.sid, v.id), b = drum() ? x.d : x.p, n = v.song.phrases.length; if (n < 2) return -1; for (let i = 0; i < n; i++) if (!(b & (1 << i))) return i; return -1; }
  const span = () => (v.part < 0 ? [0, v.song.len] : [v.song.phrases[v.part].from, v.song.phrases[v.part].to]);
  const hands = () => (drum() ? "r" : v.o.h);
  const leftHow = () => (own() ? "own" : v.o.l === "own" ? "one" : v.o.l);
  const all = () => P.events(v.song, drum() ? { inst: "drum", kind: v.o.d, key: v.o.k, fit: v.fit } : { inst: "piano", left: leftHow() });
  // 輪唱（〈兩隻老虎〉〈划小船〉）：晚幾小節，同一個旋律再進來一次。鋼琴的高八度，聽得出是另一個人
  const turns = () => Boolean(v.song.rd) && v.part < 0;
  const echo = () => (turns() && v.round ? all().filter((e) => e.hand === "r").map((e) => ({ ...e, at: e.at + v.song.rd * v.song.beats, ps: drum() ? e.ps : e.ps.map((m) => m + 12), hand: "l", ids: [], echo: 1 })) : []);
  const later2 = () => (turns() && v.round ? v.song.rd * v.song.beats : 0);
  const mine = (e) => drum() || hands() === "b" || e.hand === hands();
  const save = (patch) => { v.o = v.d.mutate((s) => M.setOpt(s, v.d.sid, patch)); };

  // ---------- 畫面 ----------
  function frame() {
    const { song, d } = v, icon = d.icon, small = [song.e, song.by].filter(Boolean).join("　");
    v.host.innerHTML = `<section class="mu mu-song" data-inst="${v.o.i}"${v.solid ? ' data-look="3d"' : ""}>
      <header class="mu-bar"><a class="mu-back" href="#music" aria-label="回音樂教室">${icon("back")}</a><div class="mu-name"><h1>${E(song.n)}</h1>${small ? `<small>${E(small)}</small>` : ""}</div><div class="mu-tabs" role="group" aria-label="看哪一種譜"></div><div class="mu-tools">${isMine() ? `<a class="mu-ib" href="#music/punch/${E(v.id)}">${K.ICON.punch}<span>改紙捲</span></a>` : ""}<button type="button" class="mu-ib" data-act="stand" aria-pressed="false">${K.ICON.stand}<span>譜架</span></button><button type="button" class="mu-ib" data-act="print">${icon("print")}<span>印出來</span></button><button type="button" class="mu-ib" data-act="look">${K.ICON.look}<span>設定</span></button></div></header>
      <div class="mu-desk"><div class="mu-paper" tabindex="0" role="region" aria-label="${E(song.n)}的譜，點記號會說明"><div class="mu-sheet"><i class="mu-cursor" hidden></i><div class="mu-svg"></div></div></div><div class="mu-lip" aria-hidden="true"></div><div class="mu-turns" hidden><button type="button" data-turn="-1" aria-label="上一頁">${icon("arrow")}</button><button type="button" data-turn="1" aria-label="下一頁">${icon("arrow")}</button></div><div class="mu-over" hidden></div></div>
      <div class="mu-ctl"></div>
      <div class="mu-inst"></div>
      <div class="mu-pop" hidden></div>
      <div class="mu-side" hidden></div>
      <p class="visually-hidden" role="status" aria-live="polite"></p>
    </section>`;
    tabs();
  }
  function tabs() {
    const list = drum() ? ["jian", "staff"] : ["staff", "jian", "roll"];
    $(".mu-tabs").innerHTML = list.map((k) => `<button type="button" data-view="${k}" aria-pressed="${v.view === k}">${VIEWS[k]}</button>`).join("");
    $(".mu-song").classList.toggle("is-roll", v.view === "roll");
  }
  // 譜多大：照畫面寬、孩子選的大小
  function scale(w, view) {
    const base = w < 460 ? 7.3 : w < 760 ? 8.2 : w < 1080 ? 9.2 : 10, k = [0.84, 1, 1.24][v.o.z];
    return view === "jian" ? Math.min(46, base * 3.35 * k) : base * k;
  }
  function draw() {
    if (!v || v.view === "roll") return;
    const box = paper(), pad = parseFloat(getComputedStyle($(".mu-sheet")).paddingLeft) || 0, w = Math.max(240, box.clientWidth - pad * 2), song = v.song, o = v.o;
    const f = o.p === "all" ? true : o.p === "key" ? P.keyFingers(song) : false, under = o.u === "words" && !song.w ? "" : o.u;
    const make = (k) => (v.view === "jian"
      ? S.jian(song, { width: w, d: scale(w, "jian") * k, fit: v.fit, under: under === "words" ? "words" : under === "sol" ? "sol" : "", have: drum() ? T.DRUMS[o.d].s : null })
      : S.staff(song, { width: w, s: scale(w, "staff") * k, hands: drum() ? "r" : o.h, left: leftHow(), under: o.h === "l" && !drum() ? "" : under, fingers: !drum() && f, chords: Boolean(o.a) && Boolean(song.h) && !drum() }));
    // 整首放得進一張紙就放大一點、縮小一點，剛好放滿；放不進去才用捲的
    const room = box.clientHeight - (parseFloat(getComputedStyle($(".mu-sheet")).paddingTop) || 0) - 14, wide = w > 1300 ? 1.36 : 1, top = (v.view === "jian" ? 1.3 : 1.45) * wide;
    v.sheet = null;
    for (const k of [top, top * 0.92, top * 0.84, 1.28, 1.16, 1.06, 1, 0.94, 0.87, ...(w > 1080 ? [0.8, 0.75] : [])].filter((x, i, l) => !i || x < l[i - 1])) { const q = make(k); if (q.h <= room) { v.sheet = q; break; } }
    if (!v.sheet) v.sheet = make(1);
    v.pad = null;
    $(".mu-svg").innerHTML = v.sheet.svg;
    v.els = new Map();
    $(".mu-svg").querySelectorAll("[data-n]").forEach((x) => { for (const id of x.dataset.n.split(" ")) { if (!v.els.has(id)) v.els.set(id, []); v.els.get(id).push(x); } });
    range();
  }
  // 選了哪一句：其他句淡一點
  function range() {
    if (!v.sheet || v.view === "roll") return;
    const [a, b] = span(), whole = v.part < 0 || v.stand; // 譜架上整首都看得清楚
    $(".mu-sheet").classList.toggle("has-part", !whole);
    for (const m of v.sheet.marks) for (const x of v.els.get(m.id) || []) x.classList.toggle("is-off", !whole && (m.at < a - 1e-6 || m.at >= b - 1e-6));
    if (!whole) show(a, true);
  }
  const mark = (ids, cls, on = true) => { for (const id of ids) for (const x of v.els.get(id) || []) x.classList.toggle(cls, on); };
  const wipe = (...cls) => { for (const l of v.els.values()) for (const x of l) x.classList.remove(...cls); };
  // 捲到看得到第 beat 拍那一行
  function show(beat, now) {
    if (!v.sheet || v.view === "roll") return;
    const q = S.place(v.sheet, beat);
    if (v.line === q.line && !now) return;
    v.line = q.line;
    const r = v.sheet.rows[q.line], next = v.sheet.rows[q.line + 1], box = paper(), pad = parseFloat(getComputedStyle($(".mu-sheet")).paddingTop) || 0, top = r.y + pad - 14, end = (next ? next.bottom : r.bottom) + pad + 18;
    // 這一行和下一行都看得到就不要動
    if (top >= box.scrollTop && end <= box.scrollTop + box.clientHeight) return;
    box.scrollTo({ top: Math.max(0, top - (end - top < box.clientHeight ? Math.min(30, (box.clientHeight - (end - top)) / 2) : 0)), behavior: calm() ? "auto" : "smooth" });
  }
  function cursor(beat) {
    const c = $(".mu-cursor");
    if (beat === null || !v.sheet || v.view === "roll") { c.hidden = true; return; }
    const q = S.place(v.sheet, beat), r = v.sheet.rows[q.line], s = v.sheet.s, pad = v.pad || (v.pad = [parseFloat(getComputedStyle($(".mu-sheet")).paddingLeft) || 0, parseFloat(getComputedStyle($(".mu-sheet")).paddingTop) || 0]);
    c.hidden = false;
    c.style.width = `${2.6 * s}px`;
    c.style.height = `${r.y1 - r.y0 + 3.4 * s}px`;
    c.style.transform = `translate(${(pad[0] + q.x - 1.3 * s).toFixed(1)}px, ${(pad[1] + r.y0 - 1.7 * s).toFixed(1)}px)`;
    show(beat);
  }

  // ---------- 樂器 ----------
  async function mount() {
    const q = v, host = $(".mu-inst"), o = v.o;
    if (v.keys) { v.keys.dispose(); v.keys = null; }
    host.replaceChildren();
    if (drum() && !v.fit.ok) return row();
    const list = all(), use = list.filter((e) => hands() === "b" || drum() || e.hand === hands() || v.view === "roll").concat(echo());
    const [lo, hi] = drum() ? [0, 0] : L.MusicKeys.range((use.length ? use : list).flatMap((e) => e.ps), host.clientWidth < 520 ? 8 : host.clientWidth < 900 ? 10 : 14);
    const at = drum() ? { kind: o.d, key: o.k, flip: Boolean(o.f), tint: K.TINTS[o.c][0], onHit: (m, f) => down(m, f), title: v.song.n, area } : { lo, hi, title: v.song.n, label: (m) => K.keyName(m, o.n), min: host.clientWidth < 520 ? 36 : 40, onDown: (m, f) => down(m, f), onUp: (m) => up(m) };
    const x = await K.mount(host, o.i, { ...at, solid: v.solid, calm: calm(), gone: () => v !== q, lost: () => { if (v === q) mount(); } });
    if (!x) return;
    if (v !== q) return x.dispose();
    v.keys = x;
    if (v.view === "roll" && !drum()) roll(span()[0]);
    if (v.run && v.run.keys) v.run.keys();
  }
  // 立體的鼓：寬的畫面，桌子鋪滿整個下面，鼓放在譜的右邊
  const area = (w, h) => K.beside($(".mu-desk"), $(".mu-inst"), w, h);
  function roll(beat) {
    if (!v.keys || drum()) return;
    v.keys.setRoll(v.view === "roll" ? { events: all().map((e) => ({ ...e, mine: mine(e) })).concat(echo().map((e) => ({ ...e, mine: false }))), bars: v.song.line.bars.map((b, i) => ({ at: b.at, n: String(i + (v.song.pu ? 0 : 1)) })), beat } : null);
    if (v.view === "roll") v.keys.setBeat(beat);
  }

  // ---------- 按下去、放開 ----------
  function down(midi, force = 0.75, from = "me") {
    if (!v) return;
    v.touched = Date.now();
    if (from === "me") { Snd.wake(); if (v.down.has(midi)) v.down.get(midi).stop(); const h = Snd.note(v.o.i, midi, { vel: force }); if (h) v.down.set(midi, h); }
    if (v.keys && from !== "ear") v.keys.down(midi, "me");
    if (v.keys && from === "ear") { v.keys.down(midi, "me"); later(260, () => v.keys && v.keys.up(midi, "me")); }
    v.rec.push({ t: Snd.now(), m: midi });
    if (v.rec.length > 1200) v.rec.shift();
    if (v.run && v.run.press) v.run.press(midi, from);
  }
  function up(midi) {
    if (!v) return;
    const h = v.down.get(midi);
    if (h && !drum()) h.stop();
    v.down.delete(midi);
    if (v.keys) v.keys.up(midi, "me");
  }
  function key(e) {
    const el = e.target.closest ? e.target : document.body;
    if (!v || el.closest("input, textarea, select")) return;
    if (e.key === "Escape") { if (!$(".mu-side").hidden) return side(""); if (!$(".mu-pop").hidden) return pop(null); if (v.mode) return stop(); if (v.stand) stand(false); return; }
    if (!$(".mu-side").hidden) return;
    if (v.stand) { const way = ["PageDown", "ArrowDown", "ArrowRight", " ", "Enter"].includes(e.key) ? 1 : ["PageUp", "ArrowUp", "ArrowLeft"].includes(e.key) ? -1 : 0; if (way && !el.closest("button, a")) { e.preventDefault(); turn(way); } return; }
    if (e.key === " " && !el.closest("button, a")) { e.preventDefault(); return v.mode ? stop() : listen(); }
    if (e.repeat) return;
    const m = K.typed(e, v.o.i, drum() ? v.o.k : 60);
    if (m === null) return;
    e.preventDefault();
    if (drum()) down(m, 0.8);
    else { v.typing = v.typing || new Map(); v.typing.set(e.key.toLowerCase(), m); down(m, 0.75); }
  }
  function keyUp(e) { if (!v || !v.typing || !e.key) return; const k = e.key.toLowerCase(), m = v.typing.get(k); if (m !== undefined) { v.typing.delete(k); up(m); } }

  // ---------- 控制的那一排 ----------
  function row(html) {
    const box = $(".mu-ctl"), { d } = v, icon = d.icon;
    if (html) { box.innerHTML = html; box.classList.add("is-run"); return; }
    box.classList.remove("is-run");
    if (drum() && !v.fit.ok) {
      box.innerHTML = `<p class="mu-miss">${v.fit.miss.length ? `${T.DRUMS[v.o.d].name}的鼓上，沒有這首歌要的音：${v.fit.miss.map((s) => K.numName(s)).join("、")}。可以改用鋼琴彈` : `${T.DRUMS[v.o.d].name}的鼓不夠高也不夠低，這首歌要 11 音以上的鼓。也可以改用鋼琴彈`}</p><button type="button" class="button" data-act="inst">改用鋼琴</button>`;
      return;
    }
    const got = bitsOf(), n = total(), seg = (act, list, now, label) => `<div class="mu-seg" role="group" aria-label="${label}">${list.map(([k, t]) => `<button type="button" data-act="${act}" data-v="${k}" aria-pressed="${String(k) === String(now)}">${t}</button>`).join("")}</div>`;
    const parts = n > 1 ? `<div class="mu-parts" role="group" aria-label="練哪一句"><button type="button" data-part="-1" aria-pressed="${v.part < 0}" class="is-all">整首</button>${v.song.phrases.map((p) => `<button type="button" data-part="${p.i}" aria-pressed="${v.part === p.i}" class="${got & (1 << p.i) ? "is-got" : ""}" aria-label="第 ${p.i + 1} 句${got & (1 << p.i) ? "，會了" : ""}"><b>${p.i + 1}</b><i aria-hidden="true"></i></button>`).join("")}</div>` : "";
    box.innerHTML = `<div class="mu-modes"><button type="button" class="button secondary" data-act="listen">${icon("play")}<span>聽一遍</span></button><button type="button" class="button" data-act="step">${K.ICON.step}<span>一個一個來</span></button><button type="button" class="button secondary" data-act="beat">${K.ICON.beat}<span>跟著拍子</span></button></div>${parts}<div class="mu-mini">${seg("pace", PACE, v.o.s, "速度")}${drum() ? "" : seg("hand", [["r", "右手"], ["l", "左手"], ["b", "兩手"]], v.o.h, "練哪隻手")}${turns() ? `<button type="button" class="mu-ear" data-act="round" aria-pressed="${Boolean(v.round)}">${K.ICON.round}<span>輪唱</span></button>` : ""}<button type="button" class="mu-ear${v.ear ? " is-on" : ""}" data-act="ear" aria-pressed="${Boolean(v.ear)}">${icon("mic")}<span>${v.ear ? (drum() ? "聽我的鼓" : "聽我的琴") : drum() ? "用我的鼓" : "用我的琴"}</span></button></div>`;
    snug();
  }
  // 一排放不下：先縮小一點，再把「速度」「哪隻手」各收成一顆（按一下換下一個），還是不行才分成兩排
  function snug() {
    const box = $(".mu-ctl"), full = () => box.scrollWidth <= box.clientWidth + 1;
    if (!box) return;
    box.classList.remove("is-snug", "is-tight", "is-wrap");
    if (box.classList.contains("is-run") || innerWidth <= 640 || innerHeight <= 480) return; // 手機有自己的排法
    for (const c of ["is-snug", "is-tight"]) if (!full()) box.classList.add(c);
    if (!full()) { box.classList.remove("is-tight"); box.classList.add("is-wrap"); }
    const tight = box.classList.contains("is-tight");
    for (const s of box.querySelectorAll(".mu-seg")) {
      const all = [...s.children], i = all.findIndex((b) => b.getAttribute("aria-pressed") === "true"), b = all[i], to = all[(i + 1) % all.length];
      if (b && tight) b.setAttribute("aria-label", `${s.getAttribute("aria-label")}：${b.textContent}，按一下換成${to.textContent}`);
      else if (b) b.removeAttribute("aria-label");
    }
  }
  const say = (t) => { const x = $('[role="status"]'); if (x) x.textContent = t; };
  // 練的時候：停止鈕、說說講的話、右邊的小按鈕
  const running = (kind, text, more = "") => row(`<button type="button" class="button secondary mu-stop" data-act="stop">${K.ICON.stop}<span>停</span></button><div class="mu-talk" data-mood="curious"><span class="mu-face" aria-hidden="true">${L.Art.mascot("curious")}</span><p>${text}</p></div>${more}`);
  function talk(text, mood = "curious") {
    const b = $(".mu-talk");
    if (!b) return;
    b.querySelector("p").innerHTML = text;
    if (b.dataset.mood !== mood) { b.dataset.mood = mood; b.querySelector(".mu-face").innerHTML = L.Art.mascot(mood); }
  }

  // ---------- 停 ----------
  function stop() {
    if (!v) return;
    const r = v.run;
    v.run = null;
    v.mode = "";
    if (r && r.end) r.end();
    Snd.hush();
    cursor(null);
    wipe("is-now", "is-play", "is-play-l");
    if (v.keys) { v.keys.clear(); if (v.view === "roll") roll(span()[0]); }
    $(".mu-song").removeAttribute("data-run");
    $(".mu-count") && $(".mu-count").remove();
    lamp(false);
    row();
  }
  function begin(mode) {
    stop();
    over(null);
    pop(null);
    wipe("is-done", "is-miss", "is-late");
    v.mode = mode;
    v.line = -1;
    v.rec = [];
    $(".mu-song").dataset.run = mode;
    lamp(true);
  }
  // 練的時候螢幕不要自己暗掉
  function lamp(on) {
    if (on && !v.lamp && navigator.wakeLock) { const q = v; navigator.wakeLock.request("screen").then((x) => { if (v !== q || (!v.mode && !v.stand)) return x.release(); v.lamp = x; x.addEventListener("release", () => { if (v === q) v.lamp = null; }); }, () => {}); }
    if (!on && v.lamp && !v.stand) { v.lamp.release().catch(() => {}); v.lamp = null; }
  }
  // 每一格畫面：現在第幾拍、哪些鍵自己按下去
  function reel(clock, list, each) {
    const q = v, on = new Map();
    let raf = 0;
    const tick = () => {
      if (v !== q || !v.run) return;
      const b = clock.beat();
      if (b >= clock.from - 1e-6) cursor(Math.min(b, (clock.till || clock.to) - 1e-3));
      if (v.view === "roll" && v.keys) v.keys.setBeat(b);
      const now = new Set();
      for (const e of list) if (b >= e.at - 1e-3 && b < e.at + Math.max(0.12, e.dur - 0.07)) now.add(e);
      for (const e of now) if (!on.has(e)) { on.set(e, 1); if (e.lit !== false && v.keys) e.ps.forEach((m) => v.keys.down(m, e.hand)); mark(e.ids, e.hand === "l" ? "is-play-l" : "is-play"); }
      for (const e of [...on.keys()]) if (!now.has(e)) { on.delete(e); if (e.lit !== false && v.keys) e.ps.forEach((m) => v.keys.up(m, e.hand)); mark(e.ids, e.hand === "l" ? "is-play-l" : "is-play", false); }
      if (each) each(b);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }
  const ready = async () => { const q = v; await Promise.all([Snd.wake(), Snd.load(v.o.i)]); return v === q; };

  // ---------- 聽一遍 ----------
  async function listen(o = {}) {
    begin("listen");
    running("listen", o.text || (later2() ? `第二個人晚 ${v.song.rd} 小節進來，聽得出來嗎？` : "先聽，手指在腿上跟著動"), speeds());
    const q = v, [a, b] = span(), z = b + later2(), list = all().filter((e) => e.at >= a - 1e-6 && e.at < b - 1e-6 && (drum() || hands() !== "l" || e.hand === "l" || o.both)).concat(echo()).sort((x, y) => x.at - y.at);
    if (!(await ready()) || v !== q || v.mode !== "listen") return;
    const clock = new P.Clock({ sound: Snd, inst: v.o.i, from: a, to: z, till: b, spb: P.secs(v.song, v.o.s), list, bar: v.song.beats, pu: v.song.pu, voice: (e) => (e.echo ? 0.66 : e.hand === "l" ? 0.5 : 0.8), onEnd: () => { if (v !== q) return; stop(); if (o.done) o.done(); } }).start();
    v.run = { end: reel(clock, list), clock };
    const end = v.run.end;
    v.run.end = () => { clock.stop(); end(); };
  }
  const speeds = () => `<div class="mu-seg" role="group" aria-label="速度">${PACE.map(([k, t]) => `<button type="button" data-act="pace" data-v="${k}" aria-pressed="${k === v.o.s}">${t}</button>`).join("")}</div>`;

  // ---------- 一個一個來 ----------
  const WAYS = () => (drum() ? { up: "要再高一點的音", down: "要再低一點的音" } : { up: "太低了，往右邊找", down: "太高了，往左邊找" });
  async function step() {
    begin("step");
    const q = v, [a, b] = span(), list = all().filter((e) => e.at >= a - 1e-6 && e.at < b - 1e-6), me = list.filter(mine), rest = list.filter((e) => !mine(e));
    if (!me.length) { stop(); say("這一句這隻手沒有音"); return; }
    running("step", "", `<button type="button" class="button secondary" data-act="show">${v.d.icon("eye")}<span>給我看</span></button>`);
    const spb = P.secs(v.song, v.o.s), ear = () => v.ear === "mic";
    let hint = 0, good = 0, shown = false, at0 = a;
    const light = (n) => { shown = true; if (v.keys) v.keys.hint(n.ev.flatMap((e) => (e.f ? [{ midi: e.ps[e.ps.length - 1], f: e.f, hand: e.hand }, ...e.ps.slice(0, -1).map((m) => ({ midi: m, hand: e.hand }))] : fingers(e)))); };
    const st = new P.Steps({
      list: me,
      from: a,
      to: b,
      any: ear() && !drum(), // 用真的鋼琴彈：坐在哪一個八度都可以
      onNext(n, k) {
        cancel(hint);
        shown = false;
        mark(n.ids, "is-now");
        cursor(n.at);
        if (v.view === "roll" && v.keys) v.keys.setBeat(n.at);
        if (v.keys) v.keys.hint([]);
        const left = st.all.length - k;
        // 第一個音一開始就亮：手要先找到位置。後面等一下子還沒彈，才亮
        if (k === 0) { light(n); talk(drum() ? "敲亮起來的那一片" : `手放好，${n.ev[0].f ? `從 ${n.ev[0].f} 號手指開始` : "從亮起來的鍵開始"}`); }
        else { hint = later(ear() ? 5200 : 4200, () => { light(n); talk("在這裡", "think"); }); if (left === 1) talk("最後一個音"); }
      },
      onPart() { talk("對，再按另一個音", "happy"); },
      onRight(n) {
        mark(n.ids, "is-now", false);
        mark(n.ids, "is-done");
        good++;
        if (v.keys) n.ps.forEach((m) => v.keys.good(m));
        if (good === 5 || good === 12 || good === 24) talk(good === 5 ? "對，就是這樣" : good === 12 ? "好順，繼續" : "停不下來了", "happy");
        // 另一隻手由鋼琴陪著彈：這個音到下一個音中間的，照拍子響
        const next = st.all[st.k], z = next ? next.at : b;
        if (!ear()) for (const e of rest) if (e.at >= at0 - 1e-3 && e.at < z - 1e-3) { const t = Snd.now() + Math.max(0, e.at - n.at) * spb; e.ps.forEach((m) => Snd.note(v.o.i, m, { at: t, dur: e.dur * spb, vel: 0.42 })); if (v.keys && Math.abs(e.at - n.at) < 1e-3) { e.ps.forEach((m) => v.keys.down(m, e.hand)); later(Math.min(900, e.dur * spb * 900), () => v.keys && e.ps.forEach((m) => v.keys.up(m, e.hand))); } mark(e.ids, "is-done"); }
        at0 = z;
      },
      onWrong(w) {
        good = 0;
        if (v.keys) v.keys.wrong(w.midi, w.way);
        talk(WAYS()[w.way], "think");
        say(WAYS()[w.way]);
        if (w.times >= 2 && !shown) light(st.now);
      },
      onEnd(r) { cancel(hint); later(420, () => finish({ how: "step", n: r.n, miss: r.miss.length, slips: r.slips })); },
    });
    v.run = { press: (m, from) => (from === "ear" ? st.hear(m) : st.press(m)), show: () => { if (st.now) { light(st.now); talk("看亮起來的地方"); } }, end: () => cancel(hint), keys: () => st.now && light(st.now), st };
    if (!(await ready()) || v !== q || v.mode !== "step") return;
    st.start();
  }
  const fingers = (e) => { const f = !drum() && e.hand === "l" && !own() ? P.leftFinger(e.ps, T.home(v.song)) : []; return e.ps.map((m, i) => ({ midi: m, f: f[i], hand: e.hand })); };

  // ---------- 跟著拍子 ----------
  async function beat() {
    begin("beat");
    const q = v, [a, b] = span(), song = v.song, bar = song.beats, list = all().filter((e) => e.at >= a - 1e-6 && e.at < b - 1e-6), me = list.filter(mine), rest = list.filter((e) => !mine(e)).concat(echo()).sort((x, y) => x.at - y.at), mic = v.ear === "mic";
    if (!me.length) { stop(); return; }
    running("beat", later2() ? `你先，第二個人晚 ${song.rd} 小節跟上來` : mic ? "看著亮光彈，節拍器先不出聲" : "先數拍子，再開始彈", "");
    if (!(await ready()) || v !== q || v.mode !== "beat") return;
    const spb = P.secs(song, v.o.s), eight = song.t.split("/")[1] === "8", unit = eight ? 0.5 : 1, ofs = (((a - song.pu) % bar) + bar) % bar, lead = ofs >= 2 - 1e-6 ? ofs : ofs + bar;
    const game = new P.Beat({ list: me, from: a, to: b, spb, any: mic && !drum() }), each = rest.concat(me.map((e) => ({ ...e, lit: false })));
    let on = 0;
    const clock = new P.Clock({ sound: Snd, inst: v.o.i, from: a, to: b + later2(), till: b, spb, list: rest, bar, pu: song.pu, unit, tick: !mic, lead, voice: () => (mic ? 0 : 0.42), onEnd: () => { if (v !== q) return; const r = game.result(); mark(r.miss.flatMap((t) => me.filter((e) => Math.abs(e.at - t) < 1e-3).flatMap((e) => e.ids)), "is-miss"); const run = v.run; v.run = null; run.end(); later(500, () => finish({ how: "beat", ...r })); } }).start();
    const big = document.createElement("div");
    big.className = "mu-count";
    big.setAttribute("aria-hidden", "true");
    $(".mu-desk").append(big);
    let last = -1;
    const end = reel(clock, each, (bt) => {
      const x = bt - a;
      // 一開始一定是從「一」數起：lead 就是這樣算出來的
      if (x < 0) { const n = Math.max(0, Math.floor((x + lead) / unit + 1e-6)); if (n !== last) { last = n; big.textContent = String((n % Math.round(bar / unit)) + 1); big.classList.remove("is-in"); void big.offsetWidth; big.classList.add("is-in"); } }
      else if (big.isConnected) big.remove();
      game.passed(bt).forEach((n) => { if (!n.done) mark(n.ids, "is-miss"); });
    });
    v.run = {
      press(m) {
        const at = clock.beat() - (mic ? 0.1 / spb : 0);
        if (at < a - 0.6) return;
        const r = game.press(m, at);
        if (r.kind !== "hit") { talk("這裡不是這個音，跟上就好", "think"); return; }
        mark(r.q.ids, r.late ? "is-late" : "is-done");
        on++;
        if (r.late) talk(r.late > 0 ? "慢了一點點" : "早了一點點");
        else if (on % 8 === 4) talk(["準！", "拍子抓到了", "就是這個速度"][Math.floor(on / 8) % 3], "happy");
      },
      end() { clock.stop(); end(); if (big.isConnected) big.remove(); },
    };
  }

  // ---------- 彈完了 ----------
  function finish(r) {
    if (!v) return;
    const q = v, whole = v.part < 0, n = total(), id = v.id;
    // 哪幾句算會了：練一句看錯幾個；練整首，錯得不多就每一句都算
    const ok = r.how === "step" ? P.learned(r.n, r.miss) : r.pct >= 80, all1 = whole ? v.song.phrases.map((p) => p.i) : [v.part], got = ok ? all1 : [];
    const was = bitsOf();
    let res = { fresh: [], first: false };
    if (!isMine() || M.of(v.d.state(), v.d.sid).my.some((x) => x.id === id)) res = v.d.mutate((s) => M.learn(s, v.d.sid, { id, inst: v.o.i, got, total: n, whole: whole || n === 1, pct: r.how === "beat" && (whole || n === 1) ? Math.max(1, r.pct) : 0 }));
    stopQuiet();
    const next = nextPart(), rec = v.rec.slice(), pct = r.how === "beat" ? r.pct : 0;
    const head = r.how === "beat" ? (r.pct >= 95 ? "每個音都跟上了" : r.pct >= 80 ? "跟上了" : r.pct >= 50 ? "跟上一半了" : "這個速度還太快") : ok ? (whole ? "整首會了" : `第 ${v.part + 1} 句會了`) : "彈完了";
    const lines = r.how === "beat"
      ? [`${r.n} 個音，跟上 ${r.hit} 個`, r.lean > 0 ? "整體慢了一點點，手指早一點準備" : r.lean < 0 ? "整體快了一點點，等拍子到了再彈" : r.hit > 3 ? "拍子很穩" : ""].filter(Boolean)
      : [r.miss ? `${r.n} 個音，有 ${r.miss} 個找了一下` : `${r.n} 個音，一個都沒有彈錯`];
    const fresh = res.fresh.length;
    const main = r.how === "beat" && r.pct < 50 && v.o.s > 0.5 ? ["slower", "慢一點，再一次"] : !ok ? ["again", "再一次"] : next !== null && next !== v.part ? [`part:${next}`, next < 0 ? "整首彈一次" : `第 ${next + 1} 句`] : r.how === "step" ? ["beat", "跟著拍子彈"] : ["again", "再一次"];
    over(`<div class="mu-end" role="dialog" aria-label="${head}"><div class="mu-tape">${tape(whole ? null : v.part, was)}</div><h2>${head}</h2><p>${lines.join("。")}</p><div class="mu-acts"><button type="button" class="button" data-end="${main[0]}">${main[1]}${v.d.icon("arrow")}</button>${main[0] === "again" ? "" : `<button type="button" class="button secondary" data-end="again">再一次</button>`}<button type="button" class="button secondary" data-end="hear">${v.d.icon("ear")}<span>${r.how === "beat" ? "聽我剛剛彈的" : "加上伴奏聽一次"}</span></button><button type="button" class="button quiet" data-end="shut">關起來</button></div></div>`);
    v.over = { r, rec, pct };
    say(`${head}。${lines.join("。")}`);
    const tapeEl = $(".mu-tape");
    if (fresh) { (async () => { await wait(calm() ? 0 : 520); if (v !== q || !tapeEl.isConnected) return; await K.punch(tapeEl, { ph: res.fresh, calm: calm(), pok: (k) => Snd.pok && Snd.pok(k) }); if (v === q && res.first && v.d.cheer) v.d.cheer(); if (v === q && v.d.stamp) v.d.stamp(); })(); }
    else if ((whole || n === 1) && ok && v.d.stamp) later(700, () => v.d.stamp());
    const b = $(".mu-end .button");
    if (b) b.focus({ preventScroll: true });
    row();
  }
  // 停下來，可是譜上的顏色留著（看得到哪裡漏了）
  function stopQuiet() {
    const r = v.run;
    v.run = null;
    v.mode = "";
    if (r && r.end) r.end();
    cursor(null);
    wipe("is-now", "is-play", "is-play-l");
    if (v.keys) { v.keys.clear(); if (v.view === "roll") roll(span()[0]); }
    $(".mu-song").removeAttribute("data-run");
    lamp(false);
  }
  // 會了這一句，接下來：下一個還沒會的句子；都會了就整首
  function nextPart() { const b = bitsOf(), n = total(); if (n < 2) return null; for (let k = 1; k <= n; k++) { const i = ((v.part < 0 ? n - 1 : v.part) + k) % n; if (!(b & (1 << i))) return i; } return v.part < 0 ? null : -1; }
  const tape = (part, got) => { const p = part === null ? null : v.song.phrases[part], w = Math.min(620, paper().clientWidth - 90), len = p ? p.to - p.from : v.song.len; return K.strip(v.song, { from: p ? p.from : 0, to: p ? p.to : v.song.len, got, h: 74, t: part === null ? 6 : 9, px: Math.max(5, Math.min(30, (w - 40) / len)) }); };
  function over(html) { const o = $(".mu-over"); o.hidden = !html; o.innerHTML = html || ""; v.over = null; }
  // 聽我剛剛彈的：照孩子按的時間再放一次
  async function replay() {
    const { r, rec } = v.over || {};
    over(null);
    if (!r) return;
    if (r.how === "step") return listen({ text: "右手、左手一起，就是這個樣子", both: true, done: () => {} });
    begin("replay");
    running("replay", "這是你剛剛彈的");
    if (!(await ready()) || !rec.length || v.mode !== "replay") return stop();
    const q = v, t0 = Snd.now() + 0.2 - rec[0].t;
    rec.forEach((x) => { Snd.note(v.o.i, x.m, { at: x.t + t0, dur: 0.5, vel: 0.8 }); later((x.t - rec[0].t) * 1000 + 200, () => { if (v.mode !== "replay" || !v.keys) return; v.keys.down(x.m, "r"); later(240, () => v.keys && v.keys.up(x.m, "r")); }); });
    later((rec[rec.length - 1].t - rec[0].t) * 1000 + 1200, () => { if (v === q && v.mode === "replay") stop(); });
    v.run = { end: () => Snd.hush() };
  }

  // ---------- 點譜上的記號 ----------
  function tap(x) {
    if (v.mode && v.mode !== "step") return;
    const k = x.dataset.k, song = v.song;
    let t = null, m = null;
    if (k === "note" || k === "rest") {
      m = v.sheet.marks.find((q) => q.id === x.dataset.n);
      if (!m) return;
      if (k === "rest") t = W.rest(song, m.dur, v.view === "jian");
      else if (v.view === "jian") { const base = drum() ? T.drumDo(v.o.d, v.o.k) : T.KEY[song.k].do + 12 * (song.up || 0); t = W.num(song, m, m.semi, m.semi.map((s) => base + s)); }
      else { t = W.note(song, m); if (drum()) t.ps = []; }
    } else t = k === "clefG" || k === "clefF" ? W.clef(k) : k === "key" ? W.key(song) : k === "time" ? W.time(song) : k === "tie" ? W.tie() : k === "chord" ? W.chord(song, x.dataset.c) : null;
    if (!t) return;
    if (v.mode !== "step" && t.ps.length) { Snd.wake().then(() => Snd.load(v.o.i)).then(() => { if (!v) return; t.ps.forEach((p, i) => { Snd.note(v.o.i, p, { at: Snd.now() + i * (k === "chord" ? 0.16 : 0.32), dur: 0.9, vel: 0.75 }); if (v.keys) { later(i * (k === "chord" ? 160 : 320), () => { if (!v.keys) return; if (v.keys.center) v.keys.center([p]); v.keys.down(p, "r"); }); later(i * (k === "chord" ? 160 : 320) + 700, () => v.keys && v.keys.up(p, "r")); } }); }); }
    pop(x, `<b>${t.t}${t.s ? `<small>${t.s}</small>` : ""}</b>${t.b.map((q) => `<span>${q}</span>`).join("")}`);
    say(`${t.t}。${t.b.join("。")}`);
  }
  // 小紙條：指著點到的那個記號
  function pop(x, html) {
    const b = $(".mu-pop"), old = v.popAt;
    if (old) old.classList.remove("is-tap");
    v.popAt = null;
    if (!x) { b.hidden = true; return; }
    x.classList.add("is-tap");
    v.popAt = x;
    b.innerHTML = html;
    b.hidden = false;
    const r = x.getBoundingClientRect(), h = v.host.querySelector(".mu-song").getBoundingClientRect(), w = b.offsetWidth, t = b.offsetHeight, cx = r.left + r.width / 2 - h.left, left = Math.max(12, Math.min(h.width - w - 12, cx - w / 2)), below = r.top - h.top - t - 16 < 60;
    b.style.left = `${left}px`;
    b.style.top = `${below ? r.bottom - h.top + 14 : r.top - h.top - t - 14}px`;
    b.style.setProperty("--ax", `${Math.max(22, Math.min(w - 22, cx - left))}px`);
    b.classList.toggle("is-below", below);
  }

  // ---------- 旁邊拉出來的：設定、用我的琴 ----------
  function side(kind) {
    const b = $(".mu-side");
    if (!kind) { if (v.ear !== "mic" && Ear.on()) Ear.stopMic(); b.hidden = true; b.innerHTML = ""; if (v.sideFrom && v.sideFrom.isConnected) v.sideFrom.focus({ preventScroll: true }); v.sideFrom = null; return; }
    if (b.hidden) v.sideFrom = document.activeElement;
    const o = v.o, song = v.song, icon = v.d.icon;
    const pick = (k, title, list, now) => `<fieldset><legend>${title}</legend><div class="mu-pick">${list.map(([a, t]) => `<button type="button" data-set="${k}" data-v="${a}" aria-pressed="${String(a) === String(now)}">${t}</button>`).join("")}</div></fieldset>`;
    const body = kind === "look"
      ? [
          `<div class="mu-phone">${pick("s", "速度", PACE, o.s)}${drum() ? "" : pick("h", "練哪隻手", [["r", "右手"], ["l", "左手"], ["b", "兩手"]], o.h)}</div>`,
          song.only ? "" : pick("i", "樂器", [["piano", `${K.ICON.piano}鋼琴`], ["drum", `${K.ICON.drum}空靈鼓`]], o.i),
          pick("u", drum() || v.view === "jian" ? "數字下面寫" : "音符下面寫", [["", "不寫"], ["sol", "Do Re Mi"], ...(v.view === "jian" ? [] : [["abc", "C D E"], ["num", "1 2 3"]]), ...(song.w ? [["words", "歌詞"]] : [])], o.u),
          drum() ? "" : pick("p", "哪根手指", [["", "不寫"], ["key", "重要的"], ["all", "每個音"]], o.p),
          drum() ? "" : pick("n", "琴鍵上寫", [["", "不寫"], ["sol", "Do Re Mi"], ["abc", "C D E"]], o.n),
          drum() || own() ? "" : pick("l", "左手彈", [["one", "一個音"], ["chord", "和弦"], ["roll", "分解和弦"]], o.l === "own" ? "one" : o.l),
          drum() || !song.h ? "" : pick("a", "和弦的名字", [[0, "不寫"], [1, "寫"]], o.a),
          pick("z", "譜的大小", [[0, "小"], [1, "中"], [2, "大"]], o.z),
          drum() ? K.drumPicks(o, pick, Ear.canMic()) : "",
        ].join("")
      : `<p>${drum() ? "把平板放在鼓旁邊。App 用麥克風聽你敲的是哪一片，敲對了，譜就往前走" : "把平板放在琴譜架上。App 用麥克風聽你彈的是哪個音，彈對了，譜就往前走"}</p><div class="mu-earbtns"><button type="button" class="button" data-ear="mic">${icon("mic")}<span>${v.ear === "mic" ? "正在聽" : "用麥克風聽"}</span></button>${Ear.canMidi() && !drum() ? `<button type="button" class="button secondary" data-ear="midi">${K.ICON.piano}<span>接 MIDI 電子琴</span></button>` : ""}${v.ear ? `<button type="button" class="button quiet" data-ear="">不用了</button>` : ""}</div><div class="mu-level" aria-hidden="true"><i></i></div><p class="mu-earsay" role="status">${v.ear === "mic" ? "彈一個音看看" : ""}</p><small>聲音只在這台裝置裡判斷，不會錄下來，也不會傳出去</small>`;
    b.innerHTML = `<div class="mu-sheetbox" role="dialog" aria-modal="true" aria-label="${kind === "look" ? "設定" : "用我的琴"}"><header><h2>${kind === "look" ? "設定" : drum() ? "用我的鼓" : "用我的琴"}</h2><button type="button" class="mu-ib" data-act="shut" aria-label="關起來">${icon("x")}</button></header>${body}</div>`;
    b.dataset.kind = kind;
    b.hidden = false;
    const first = b.querySelector("header button");
    if (first && !b.contains(document.activeElement)) first.focus({ preventScroll: true });
  }
  async function ear(kind) {
    const q = v, tell = (t) => { const p = $(".mu-earsay"); if (p) p.textContent = t; };
    if (v.ear === "mic") Ear.stopMic();
    if (v.ear === "midi") Ear.stopMidi();
    v.ear = "";
    if (kind === "midi") {
      const r = await Ear.midi({ onDown: (m, f) => { if (v === q) down(m, 0.4 + f * 0.6); }, onUp: (m) => { if (v === q) up(m); }, onList: (l) => tell(l && l.length ? `接到了：${l[0]}` : "還沒有接到琴。把線插好就會出現") });
      if (v !== q) return;
      v.ear = r === "deny" || r === "none" ? "" : "midi";
      side("ear");
      tell(r === true ? "接好了，彈一個音看看" : r === "deny" ? "瀏覽器沒有答應接琴" : "還沒有接到琴。把線插好就會出現");
    } else if (kind === "mic") {
      tell("等你按「允許」");
      const have = drum() ? T.DRUMS[v.o.d].s.map((s) => s + T.drumDo(v.o.d, v.o.k)) : null;
      const r = await Ear.mic({
        want: () => (v === q && v.run && v.run.st && v.run.st.now ? v.run.st.now.ps : []),
        notes: have ? () => have : undefined,
        onLevel: (x) => { if (v !== q) return; const i = $(".mu-level i"); if (i) i.style.transform = `scaleX(${Math.min(1, x)})`; },
        onNote: (n) => { if (v !== q || v.mode === "listen" || v.mode === "replay") return; const l = n.midis || [n.midi]; l.forEach((m) => down(m, 0.7, "ear")); if (!$(".mu-side").hidden) tell(`聽到 ${l.map((m) => (drum() ? K.numName(m - T.drumDo(v.o.d, v.o.k)) : T.FIX[(T.write(m, "C") || {}).letter] || "")).join("、")}`); },
        onLost: () => { if (v !== q) return; v.ear = ""; row(); if (!$(".mu-side").hidden) { side("ear"); tell("麥克風停了，再按一次「用麥克風聽」"); } },
        onDeaf: () => { if (v === q) tell("麥克風開了，可是一點聲音都沒有。看看是不是接著藍牙耳機，關掉再試一次"); },
      });
      if (v !== q || r === "stop") return;
      v.ear = r === true ? "mic" : "";
      side("ear");
      tell(r === true ? "彈一個音看看" : K.micSay(r, Ear.why()));
    } else side("");
    if (!v.mode) row();
  }

  // ---------- 印出來 ----------
  function print() {
    const song = v.song, o = v.o, box = document.createElement("div"), jian = v.view === "jian", f = o.p === "all" ? true : o.p === "key" ? P.keyFingers(song) : false;
    const sh = jian ? S.jian(song, { width: 720, d: 25, fit: v.fit, under: o.u === "words" && song.w ? "words" : o.u === "sol" ? "sol" : "" }) : S.staff(song, { width: 720, s: 7.2, hands: drum() ? "r" : o.h, left: leftHow(), under: o.u === "words" && !song.w ? "" : o.u, fingers: !drum() && f, chords: Boolean(o.a) && Boolean(song.h) && !drum() });
    box.className = "mu-print";
    // 一行一張圖：換頁的時候不會把一行切成兩半
    const cut = sh.rows.map((r, i) => { const top = i ? (sh.rows[i - 1].bottom + r.y) / 2 : 0, end = i + 1 < sh.rows.length ? (r.bottom + sh.rows[i + 1].y) / 2 : sh.h; return `<svg class="ms" viewBox="0 ${top.toFixed(1)} ${sh.w} ${(end - top).toFixed(1)}" width="100%">${rowOf(sh.svg, i)}</svg>`; });
    box.innerHTML = `<header><h1>${E(song.n)}</h1><p>${E([song.e, song.by].filter(Boolean).join("　"))}</p></header>${cut.join("")}`;
    document.body.append(box);
    document.documentElement.classList.add("mu-printing");
    const off = () => { document.documentElement.classList.remove("mu-printing"); box.remove(); g.removeEventListener("afterprint", off); };
    g.addEventListener("afterprint", off);
    setTimeout(() => { try { g.print(); } catch (_) { off(); } }, 60);
  }
  const rowOf = (svg, i) => { const t = document.createElement("template"); t.innerHTML = svg; return t.content.querySelectorAll(".ms-row")[i].outerHTML; };

  // ---------- 譜架：只有譜，字大一點，螢幕不會暗 ----------
  function stand(on) {
    v.stand = on;
    $(".mu-song").classList.toggle("is-stand", on);
    $('[data-act="stand"]').setAttribute("aria-pressed", String(on));
    $('[data-act="stand"] span').textContent = on ? "收起來" : "譜架";
    if (on && v.view === "roll") view("staff");
    lamp(on);
    if (on && document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    v.pad = null;
    requestAnimationFrame(() => { if (!v) return; draw(); if (on) paper().scrollTo({ top: 0 }); pager(); });
  }
  // 譜架上翻頁：往下翻到第一行還沒看完的。藍牙翻頁踏板（送出 Page Down、方向鍵）也可以用
  function turn(way) {
    const box = paper(), pad = parseFloat(getComputedStyle($(".mu-sheet")).paddingTop) || 0, rows = v.sheet ? v.sheet.rows : [], y = box.scrollTop, h = box.clientHeight, top = (r) => Math.max(0, r.y + pad - 16);
    const r = way > 0 ? rows.find((q) => top(q) > y + 6 && q.bottom + pad > y + h - 4) : rows.find((q) => top(q) >= y - h + 10);
    box.scrollTo({ top: r ? top(r) : y + way * h, behavior: calm() ? "auto" : "smooth" });
  }
  function pager() {
    const box = paper(), t = $(".mu-turns"), more = box.scrollHeight - box.clientHeight;
    t.hidden = !(v.stand && more > 24);
    if (t.hidden) return;
    t.children[0].disabled = box.scrollTop < 6;
    t.children[1].disabled = box.scrollTop > more - 6;
  }
  function view(k) {
    if (v.mode) stop();
    v.view = k;
    v.pad = null;
    if (!drum() || k !== "roll") save({ v: k });
    tabs();
    pop(null);
    if (k !== "roll") draw();
    mount();
  }

  // ---------- 點 ----------
  function click(e) {
    if (!v) return;
    const t = e.target, b = t.closest("button, [data-k]");
    if (!t.closest(".mu-pop, [data-k]")) pop(null);
    if (t.classList.contains("mu-side")) return side("");
    // 譜架上點譜的空白處：下半邊往下翻，上半邊往上翻
    if (!b && v.stand && t.closest(".mu-paper")) { const r = paper().getBoundingClientRect(); return turn(e.clientY > r.top + r.height * 0.4 ? 1 : -1); }
    if (!b) return;
    if (b.dataset.turn) return turn(Number(b.dataset.turn));
    if (b.dataset.k && b.closest(".mu-svg")) return tap(b);
    if (b.dataset.view) return view(b.dataset.view);
    if (b.dataset.part !== undefined) { v.part = Number(b.dataset.part); over(null); wipe("is-done", "is-miss", "is-late"); range(); if (v.view === "roll") roll(span()[0]); row(); return; }
    if (b.dataset.ear !== undefined) return ear(b.dataset.ear);
    if (b.dataset.set) return set(b.dataset.set, b.dataset.v);
    if (b.dataset.end) return ending(b.dataset.end);
    // 收成一顆的時候：按一下換下一個
    const pick = b.closest(".is-tight .mu-seg") ? b.nextElementSibling || b.parentNode.firstElementChild : b;
    const a = b.dataset.act, val = pick.dataset.v;
    if (a === "listen") listen();
    else if (a === "step") step();
    else if (a === "beat") beat();
    else if (a === "stop") stop();
    else if (a === "show" && v.run && v.run.show) v.run.show();
    else if (a === "pace") { const was = v.mode; save({ s: Number(val) }); if (was === "listen") listen(); else row(); }
    else if (a === "hand") { save({ h: val }); draw(); mount(); row(); }
    // 打開的時候先聽一遍：聽過就知道什麼是輪唱
    else if (a === "round") { v.round = !v.round; mount(); if (v.round) listen(); else row(); }
    else if (a === "ear") side("ear");
    else if (a === "look") side("look");
    else if (a === "shut") side("");
    else if (a === "print") print();
    else if (a === "stand") stand(!v.stand);
    else if (a === "inst") set("i", "piano");
  }
  function ending(k) {
    if (k === "shut") return over(null);
    if (k === "hear") return replay();
    if (k === "again") { const how = v.over && v.over.r.how; over(null); return how === "beat" ? beat() : step(); }
    if (k === "slower") { save({ s: v.o.s === 1 ? 0.75 : 0.5 }); over(null); return beat(); }
    if (k === "beat") { over(null); return beat(); }
    if (k.startsWith("part:")) { v.part = Number(k.slice(5)); over(null); wipe("is-done", "is-miss", "is-late"); range(); row(); return step(); }
  }
  function set(k, x) {
    const val = ["k", "f", "c", "a", "z", "s"].includes(k) ? Number(x) : x;
    if (k === "listen") return drumDo();
    save({ [k]: val });
    if (k === "i" || k === "d") v.fit = drum() ? T.fit(v.song, v.o.d) : null; // 要先算好：下面 stop() 畫那一排的時候就用得到
    if (k === "i") { stop(); over(null); v.view = val === "drum" ? "jian" : v.o.v === "jian" ? "jian" : v.o.v; $(".mu-song").dataset.inst = val; v.part = firstPart(); tabs(); Snd.load(val); if (v.ear) { Ear.stopMic(); Ear.stopMidi(); v.ear = ""; } }
    v.pad = null;
    draw();
    if (["i", "d", "k", "f", "c", "n", "l", "h"].includes(k)) mount();
    if (!v.mode) row();
    const at = $(".mu-sheetbox") ? $(".mu-sheetbox").scrollTop : 0;
    side("look");
    $(".mu-sheetbox").scrollTop = at;
    const again = $(`.mu-side [data-set="${k}"][data-v="${CSS.escape(String(x))}"]`);
    if (again) again.focus({ preventScroll: true });
  }
  // 敲一下鼓上的 1：聽出是哪個音
  async function drumDo() {
    if (v.ear === "mic") { v.ear = ""; row(); } // 麥克風先借來聽這一下
    const q = v, tell = (t) => { const p = $(".mu-dosay"); if (p) p.textContent = t; };
    tell("敲一下鼓上寫 1 的那一片");
    const r = await K.hearDo((m) => { if (v !== q) return; set("k", m); const p = $(".mu-dosay"); if (p) p.textContent = `聽到了：你的 1 是 ${K.doName(m)}`; });
    if (v === q && r !== true && r !== "stop") tell(`${K.micSay(r, Ear.why())}。也可以自己選`);
  }

  L.MusicSongUI = { page, leave };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/tot.js ---- */
(function (g) {
  "use strict";
  // 大圖版的空靈鼓（2026-12-31）：不用看字。可以自己亂敲；按一張圖，先聽一句，再照著亮的敲。
  // 用的歌、鼓、聲音和音樂教室同一份，學會的那一句也記在同一個地方（js/music.js）。畫面的外框是 js/tots-ui.js
  const L = (g.LS = g.LS || {});
  const T = g.MusicTheory,
    P = g.MusicPlay,
    M = L.Music,
    K = L.MusicKit,
    Snd = L.MusicSound;
  const SONGS = [["star", "star"], ["tiger", "tiger-face"], ["bee", "honeybee"], ["lamb", "ewe"], ["birthday", "shortcake"], ["jingle", "snowman-without-snow"]];
  const TINTS = ["sun", "coral", "leaf", "sky", "plum", "paper"];
  const calm = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  let v = null;

  // 哪幾首：這顆鼓敲得出第一句的
  function list(o) {
    return SONGS.map(([id, pic], i) => {
      const song = T.song(K.find(id)), fit = T.fit(song, o.d), to = song.phrases[0].to;
      return { id, pic, tint: TINTS[i], song, fit, to, ev: fit.ok ? P.events(song, { inst: "drum", kind: o.d, key: o.k, fit }).filter((e) => e.at < to - 1e-6) : [] };
    }).filter((x) => x.fit.ok);
  }
  // f：大圖版的外框；d：App 給的；kit：L.TotsUI.kit；start：一進來就敲哪一首（從「下一首」來的）
  function play(f, d, kit, start) {
    leave();
    const o = M.of(d.state(), d.sid).o, songs = list(o), did = M.of(d.state(), d.sid).s;
    v = { f, d, kit, o, songs, keys: null, clock: null, st: null, turn: 0, gone: false, secs: Date.now(), free: 0 };
    const q = v;
    f.body.innerHTML = `<div class="td"><div class="td-songs">${songs.map((x) => `<button type="button" class="tt-tile td-song c-${x.tint}${did[x.id] && did[x.id][1] & 1 ? " is-got" : ""}" data-song="${x.id}" aria-label="${x.song.n}${did[x.id] && did[x.id][1] & 1 ? "，會敲第一句了" : ""}">${kit.pic(x.pic)}<i class="td-tick" aria-hidden="true">${d.icon("check")}</i></button>`).join("")}</div>
      <div class="td-stage"><div class="td-dots" aria-hidden="true"></div><div class="td-drum"></div><span class="td-mate" aria-hidden="true">${L.Art.mascot("hello")}</span></div></div>`;
    f.body.querySelectorAll("[data-song]").forEach((b) => (b.onclick = () => { Snd.wake(); kit.jelly(b); song(songs.find((x) => x.id === b.dataset.song)); }));
    f.body.addEventListener("pointerdown", () => Snd.wake(), { capture: true });
    Snd.load("drum");
    const host = f.body.querySelector(".td-drum"), solid = Boolean(L.Look && L.Look.get(d.sid) === "3d");
    const mount = () => K.mount(host, "drum", { kind: o.d, key: o.k, flip: Boolean(o.f), tint: K.TINTS[o.c][0], title: "", solid, calm: calm(), onHit: hit, gone: () => v !== q, lost: () => v === q && mount() }).then((x) => { if (!x) return; if (v !== q) return x.dispose(); q.keys = x; if (q.st && q.st.now) light(q.st.now); });
    mount();
    // 換頁：外框的編號變了就收起來
    q.watch = setInterval(() => { if (!f.on() || !f.body.isConnected) leave(); }, 400);
    if (start && songs.some((x) => x.id === start)) song(songs.find((x) => x.id === start));
    else hello();
  }
  const hello = () => v && v.d.zh("敲敲看，每一片的聲音都不一樣。按一張圖，就有一首歌。");
  function face(mood) {
    const m = v.f.body.querySelector(".td-mate");
    if (!m) return;
    if (v.mood !== mood) { v.mood = mood; m.innerHTML = L.Art.mascot(mood); }
    v.kit.jelly(m, 0.6);
  }
  function hit(midi, force) {
    if (!v) return;
    Snd.wake();
    Snd.note("drum", midi, { vel: force || 0.8 });
    if (v.keys) v.keys.down(midi, "me");
    if (v.st) return void v.st.press(midi);
    if (!v.clock && ++v.free % 4 === 1) face("happy");
  }
  const light = (n) => v.keys && v.keys.hint(n.ps.map((m) => ({ midi: m })));
  function halt() {
    if (v.clock) v.clock.stop();
    clearInterval(v.show);
    v.clock = null;
    v.st = null;
    if (v.keys) v.keys.hint([]);
  }
  // 一首歌：先聽一句，再換他敲
  async function song(x) {
    const q = v, my = ++v.turn, on = () => v === q && q.turn === my && q.f.on(), { d, kit, f } = v;
    halt();
    d.quiet();
    f.body.querySelectorAll("[data-song]").forEach((b) => b.classList.toggle("is-on", b.dataset.song === x.id));
    const dots = f.body.querySelector(".td-dots");
    dots.innerHTML = x.ev.map(() => "<i></i>").join("");
    f.setSay(() => song(x));
    face("curious");
    await Promise.all([d.zh(`${x.song.n}。先聽一次。`), Snd.load("drum")]);
    if (!on()) return;
    await Snd.wake();
    if (!on()) return;
    await new Promise((done) => {
      const spb = P.secs(x.song, 0.8), seen = new Set();
      q.clock = new P.Clock({ sound: Snd, inst: "drum", from: 0, to: x.to, spb, list: x.ev, bar: x.song.beats, pu: x.song.pu, voice: () => 0.8, onEnd: done }).start();
      q.show = setInterval(() => { if (!on()) return done(); const b = q.clock ? q.clock.beat() : -1; x.ev.forEach((e, i) => { if (b >= e.at && !seen.has(i)) { seen.add(i); if (q.keys) e.ps.forEach((m) => q.keys.down(m, "r")); if (dots.children[i]) dots.children[i].className = "is-on"; } }); }, 16);
    });
    if (!on()) return;
    halt();
    await kit.wait(420);
    if (!on()) return;
    dots.innerHTML = x.ev.map(() => "<i></i>").join("");
    const t0 = Date.now(), say = d.zh("換你敲。敲亮起來的那一片。");
    let bad = 0, k = 0;
    q.st = new P.Steps({
      list: x.ev,
      from: 0,
      to: x.to,
      onNext: light,
      onRight: (n, i) => { bad = 0; k++; const c = dots.children[i]; if (c) c.className = "is-ok"; if (k % 4 === 0) { face("happy"); kit.burst(f.body.querySelector(".td-mate"), 8); } },
      onWrong: (w) => { if (q.keys) q.keys.wrong(w.midi, w.way); if (++bad === 3) d.zh("找找看，哪一片亮亮的？"); },
      onEnd: (r) => {
        q.st = null;
        if (q.keys) q.keys.hint([]);
        const nx = q.songs[(q.songs.indexOf(x) + 1) % q.songs.length];
        kit.wait(900).then(() => {
          if (!on()) return;
          const save = (s) => { M.learn(s, d.sid, { id: x.id, inst: "drum", got: [0], total: x.song.phrases.length }); M.time(s, d.sid, Math.min(600, (Date.now() - q.secs) / 1000)); };
          leave();
          kit.ending(f, "hear", "hear/drum", { right: Math.max(1, r.n - r.miss.length), total: r.n }, { t0, save, got: [x.pic], back: "tot/hear", next: "tot/hear/drum/" + nx.id, again: () => play(f, d, kit, x.id), say: () => `${x.song.n}，你會敲第一句了！` });
        });
      },
    });
    q.st.start();
    await say;
  }
  function leave() {
    if (!v) return;
    const q = v;
    halt();
    v = null;
    q.gone = true;
    clearInterval(q.watch);
    if (q.keys) q.keys.dispose();
    Snd.hush();
    Snd.rest();
  }
  L.MusicTot = { play, leave, SONGS };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music/ui.js ---- */
(function (g) {
  "use strict";
  // 音樂教室（2026-12-31）：首頁、換頁、記時間。
  // 首頁的舞台是一台會自己彈的鋼琴（或一顆空靈鼓），直接就能彈；下面每首歌是一條打了洞的紙捲：會彈的句子打了洞，還沒會的是鉛筆圈。
  const L = (g.LS = g.LS || {});
  const T = g.MusicTheory,
    S = g.MusicScore,
    P = g.MusicPlay,
    M = L.Music,
    K = L.MusicKit,
    Snd = L.MusicSound;
  const calm = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const PX = 16; // 紙捲上一拍多寬
  let v = null;

  // ---------- 首頁 ----------
  const songOf = (id) => T.song(K.find(id, M.of(v.d.state(), v.d.sid).my));
  const fitOf = (s) => (v.o.i === "drum" ? T.fit(s, v.o.d) : null);
  const full = (n) => Math.pow(2, n) - 1;
  function list(group) {
    const r = M.of(v.d.state(), v.d.sid);
    if (group === "my") return r.my.map((x) => T.song(K.tune(x))).filter((x) => !x.empty);
    return g.MusicSongs.filter((x) => x.g === group && (v.o.i === "drum" || !x.only)).map((x) => T.song(x));
  }
  const groups = () => [...K.GROUPS.filter(([k]) => k !== "drum" || v.o.i === "drum"), ["my", "自己作的"]];
  function home(host, d) {
    const r = M.of(d.state(), d.sid);
    v = { host, d, o: { ...r.o }, ab: new AbortController(), keys: null, run: null, on: new Map(), solid: d.solid(), gone: false, timers: new Set(), group: "" };
    const next = K.next(d.state(), d.sid, v.o.i, (x) => T.fit(T.song(x), v.o.d).ok);
    v.song = T.song(next);
    v.group = next.g;
    draw();
    const on = (t, k, fn, opt) => t.addEventListener(k, fn, { signal: v.ab.signal, ...(opt || {}) });
    on(host, "click", click);
    on(host, "pointerdown", () => Snd.wake(), { capture: true });
    on(document, "keydown", (e) => { if (e.repeat || (e.target.closest && e.target.closest("input, textarea, select, button, a"))) return; const m = K.typed(e, v.o.i, v.o.i === "drum" ? v.o.k : 60); if (m === null) return; e.preventDefault(); down(m); v.typed = v.typed || new Map(); v.typed.set(e.key.toLowerCase(), m); });
    on(document, "keyup", (e) => { const m = v.typed && e.key && v.typed.get(e.key.toLowerCase()); if (m !== undefined && m !== null) { v.typed.delete(e.key.toLowerCase()); up(m); } });
    on(document, "visibilitychange", () => { if (document.hidden) stop(); });
    let was = host.clientWidth;
    v.ro = new ResizeObserver(() => { const w = host.clientWidth; if (w && Math.abs(w - was) > 40) { was = w; mount(); } });
    v.ro.observe(host);
    Snd.load(v.o.i);
  }
  function draw() {
    const { d, host, song, o } = v, icon = d.icon, k = M.song(d.state(), d.sid, song.id), b = o.i === "drum" ? k.d : k.p, n = song.phrases.length, left = song.phrases.findIndex((p) => !(b & (1 << p.i))), week = M.look(d.state(), d.sid), can = week.all.filter((x) => (o.i === "drum" ? x.d : x.p) >= full((M.NAMES[x.id] || ["", 1])[1])).length;
    const go = !b ? "開始彈" : left < 0 ? "再彈一次" : n > 1 ? `練第 ${left + 1} 句` : "接著練";
    const did = [can ? `會${o.i === "drum" ? "敲" : "彈"} ${can} 首` : "", week.mins ? `這個星期練了 ${week.mins} 分鐘` : ""].filter(Boolean).join("，");
    host.innerHTML = `<section class="mu mu-home" data-inst="${o.i}"${v.solid ? ' data-look="3d"' : ""}>
      <div class="mu-stage"><div class="mu-hi"><h1>音樂教室</h1><div class="mu-switch" role="group" aria-label="樂器"><button type="button" data-inst="piano" aria-pressed="${o.i === "piano"}">${K.ICON.piano}<span>鋼琴</span></button><button type="button" data-inst="drum" aria-pressed="${o.i === "drum"}">${K.ICON.drum}<span>空靈鼓</span></button></div><p class="mu-next"><span>${b ? "接著練" : k.n ? "再來一次" : "先彈這一首"}</span><b>${esc(song.n)}</b></p><div class="mu-go"><a class="button" href="#music/${song.id}">${go}${icon("arrow")}</a><button type="button" class="button secondary" data-hear="${song.id}" aria-pressed="false">${icon("play")}<span>聽</span></button></div>${did ? `<p class="mu-did">${did}</p>` : ""}</div>
        ${o.i === "drum" ? `<div class="mu-line" aria-hidden="true"></div>` : ""}<div class="mu-inst"></div></div>
      <nav class="mu-doors" aria-label="音樂教室裡還有">${doors()}</nav>
      <div class="mu-songs"><div class="mu-groups" role="tablist" aria-label="歌的分類">${groups().map(([g1, t]) => `<button type="button" role="tab" id="mu-tab-${g1}" data-group="${g1}" aria-selected="${v.group === g1}" aria-controls="mu-rolls" tabindex="${v.group === g1 ? 0 : -1}">${t}</button>`).join("")}</div><div class="mu-rolls" id="mu-rolls" role="tabpanel"></div></div>
      ${o.i === "drum" ? `<p class="mu-mydrum">${T.DRUMS[o.d].name}的鼓，1 是 ${K.doName(o.k)}<button type="button" class="link" data-act="drum">換成我的鼓</button></p>` : ""}
      <div class="mu-side" hidden></div>
    </section>`;
    rolls();
    mount();
  }
  // 三個門：認譜、打洞作曲、自己的譜
  function doors() {
    const r = M.of(v.d.state(), v.d.sid), known = Object.values(r.r).filter(([a, b]) => a >= 3 && a > b * 3).length, box = L.MusicShelf ? L.MusicShelf.count() : 0;
    const art = {
      read: `<svg viewBox="0 0 220 132" aria-hidden="true"><path class="l" d="M14 34H206M14 52H206M14 70H206M14 88H206M14 106H206"/><path class="k" d="M150 61V14"/><ellipse class="c" cx="138" cy="61" rx="13.500" ry="10" transform="rotate(-18 138 61)"/><path class="k" d="M92 88V40"/><ellipse class="i" cx="80" cy="88" rx="13.500" ry="10" transform="rotate(-18 80 88)"/><path class="k" d="M44 97V50"/><ellipse class="i" cx="32" cy="97" rx="13.500" ry="10" transform="rotate(-18 32 97)"/><path class="q" d="M178 40a14 14 0 1 1 19 13q-5 3-5 10M192 77v.5"/></svg>`,
      punch: `<svg viewBox="0 0 220 132" aria-hidden="true"><path class="p" d="M8 34H212V104H8Z"/>${[[24, 88, 1], [48, 74, 1], [72, 60, 1], [96, 74, 1], [120, 46, 0], [144, 60, 0], [168, 88, 0]].map(([x, y, on]) => `<rect class="${on ? "h" : "o"}" x="${x}" y="${y - 6}" width="17" height="12" rx="6"/>`).join("")}<g class="m"><path class="w" d="M104 8h44v24h-44Z"/><path class="i2" d="M118 32h16v12h-16Z"/><path class="k" d="M126 8V-4"/></g></svg>`,
      shelf: `<svg viewBox="0 0 220 132" aria-hidden="true"><path class="p" d="M60 18L150 10L160 116L70 124Z"/><path class="l" d="M74 40L144 34M75 48L145 42M76 56L146 50M77 82L147 76M78 90L148 84M79 98L149 92"/><path class="c2" d="M96 4h26v18H96Z"/><path class="w" d="M22 120H198V130H22Z"/></svg>`,
    };
    return [
      ["read", "認譜", known ? `認得 ${known} 個音` : "看譜找鍵，聽音找鍵"],
      ["punch", "打洞作曲", r.my.length ? `做了 ${r.my.length} 首` : "自己打洞，變成一張譜"],
      ["shelf", "自己的譜", box ? `放了 ${box} 份` : "拍下家裡的譜，放上譜架"],
    ].map(([k, t, s]) => `<a class="mu-door is-${k}" href="#music/${k}">${art[k]}<span><b>${t}</b><small>${s}</small></span></a>`).join("");
  }
  // 一組歌：一首一條紙捲
  function rolls() {
    const box = v.host.querySelector(".mu-rolls"), { d } = v, icon = d.icon, drum = v.o.i === "drum", all = list(v.group);
    box.setAttribute("aria-labelledby", `mu-tab-${v.group}`);
    if (!all.length) { box.innerHTML = `<p class="mu-none">還沒有自己作的歌。<a class="link" href="#music/punch">去打第一條紙捲</a></p>`; return; }
    const row = (s) => {
      const k = M.song(d.state(), d.sid, s.id), b = drum ? k.d : k.p, n = s.phrases.length, have = M.bits(b & full(n)), f = fitOf(s), no = f && !f.ok;
      const sub = no ? (f.miss.length ? `鼓上沒有 ${f.miss.map(K.numName).join("、")}` : "要 11 音以上的鼓") : have === n && k.n ? `會了，彈過 ${k.n} 次` : have ? `會 ${have} 句，還有 ${n - have} 句` : s.new && !drum ? `<i>新</i>${esc(s.new)}` : esc(s.by || s.e || "");
      const name = `<b>${esc(s.n)}</b><small>${sub}</small>`;
      return `<li class="mu-item${no ? " is-no" : ""}${have === n ? " is-all" : ""}" data-id="${s.id}">${no ? `<div class="mu-tag">${name}</div>` : `<a class="mu-tag" href="#music/${s.id}">${name}</a>`}<${no ? "div" : `a href="#music/${s.id}" tabindex="-1" aria-hidden="true"`} class="mu-tape">${K.strip(s, { got: b, px: PX, h: 74, t: 8 })}</${no ? "div" : "a"}>${no ? "" : `<button type="button" class="mu-play" data-hear="${s.id}" aria-label="聽${esc(s.n)}" aria-pressed="false">${icon("play")}</button>`}</li>`;
    };
    box.innerHTML = `<ul>${all.map(row).join("")}</ul>`;
  }

  // ---------- 舞台上的樂器 ----------
  async function mount() {
    const q = v, host = v.host.querySelector(".mu-inst"), o = v.o, song = v.song;
    if (v.keys) v.keys.dispose();
    v.keys = null;
    host.replaceChildren();
    const ev = events(song), W = host.clientWidth, ps = ev.flatMap((e) => e.ps), right = ev.filter((e) => e.hand === "r").flatMap((e) => e.ps), [lo, hi] = o.i === "drum" ? [0, 0] : K.stageKeys(W, right.length ? right : [60, 72]);
    const at = o.i === "drum" ? { kind: o.d, key: o.k, flip: Boolean(o.f), tint: K.TINTS[o.c][0], onHit: down, title: song.n, area } : { lo, hi, title: song.n, label: (m) => (m % 12 === 0 || m === 60 ? K.keyName(m, o.n || "sol") : ""), min: 30, onDown: down, onUp: up, clear: (w) => (w > 860 ? 0 : v.host.querySelector(".mu-hi").offsetTop + v.host.querySelector(".mu-hi").offsetHeight + 12) };
    const x = await K.mount(host, o.i, { ...at, solid: v.solid && !(o.i === "piano" && innerHeight <= 480 && innerWidth > innerHeight), calm: calm(), stage: true, gone: () => v !== q, lost: () => { if (v === q) mount(); } });
    if (!x) return;
    if (v !== q) return x.dispose();
    v.keys = x;
    v.span = [Math.min(...ps), Math.max(...ps)];
    put(song);
  }
  // 立體的鼓：整條舞台都是桌子，鼓放在右邊（窄的畫面放在標題和那一行簡譜下面）
  const area = (w, h) => { const top = v.host.querySelector(".mu-line"), y = top ? top.offsetTop + top.offsetHeight + 12 : h * 0.2; return w > 860 ? [w * 0.36, y - 6, w * 0.64, h - y - 4] : [0, y, w, h - y - 8]; };
  function events(song) { return P.events(song, v.o.i === "drum" ? { inst: "drum", kind: v.o.d, key: v.o.k, fit: fitOf(song) } : { inst: "piano", left: song.l ? "own" : v.o.l === "own" ? "one" : v.o.l }).filter((e) => v.o.i === "drum" || e.ps.length); }
  // 換一首放到舞台上（紙捲、曲名；空靈鼓是一行簡譜）
  function put(song) {
    v.song = song;
    if (!v.keys) return;
    const k = M.song(v.d.state(), v.d.sid, song.id), ev = events(song);
    if (v.keys.title) v.keys.title(song.n);
    if (v.o.i === "piano") {
      const r = ev.filter((e) => e.hand === "r" && !song.l || song.l).flatMap((e) => e.ps);
      v.keys.setRoll({ events: ev, bars: song.line.bars.map((b) => ({ at: b.at })), only: [Math.min(...r), Math.max(...r)], beat: -0.9, ahead: 11 });
    } else {
      const box = v.host.querySelector(".mu-line"), w = Math.max(240, box.clientWidth - 40), one = { ...song }, f = fitOf(song);
      v.sheet = S.jian(one, { width: w, d: w < 420 ? 24 : 30, fit: f, gap: 0.5 });
      box.innerHTML = `<div>${v.sheet.svg}</div>`;
      v.els = new Map([...box.querySelectorAll(".ms-n")].map((x) => [x.dataset.n, x]));
      line(0);
    }
  }
  // 空靈鼓上面那一行簡譜：捲到現在這一行
  function line(b) {
    const box = v.host.querySelector(".mu-line > div");
    if (!box || !v.sheet) return;
    const q = S.place(v.sheet, Math.max(0, b)), r = v.sheet.rows[q.line];
    if (v.lineAt === q.line && b) return;
    v.lineAt = q.line;
    box.style.transform = `translateY(${(-r.y).toFixed(1)}px)`;
    box.parentNode.style.height = `${(r.bottom - r.y + 26).toFixed(0)}px`;
  }
  function down(m, f = 0.75) { Snd.wake(); v.touched = Date.now(); if (v.on.has(m)) v.on.get(m).stop(); const h = Snd.note(v.o.i, m, { vel: f }); if (h) v.on.set(m, h); if (v.keys) v.keys.down(m, "me"); act(); }
  function up(m) { const h = v.on.get(m); if (h && v.o.i === "piano") h.stop(); v.on.delete(m); if (v.keys) v.keys.up(m, "me"); }

  // ---------- 聽：舞台上的樂器自己彈，那一條紙捲也跟著走 ----------
  async function hear(id) {
    const was = v.run && v.run.id;
    stop();
    if (was === id) return;
    const q = v, song = songOf(id), ev = events(song), btns = [...v.host.querySelectorAll(`[data-hear="${CSS.escape(id)}"]`)], icon = v.d.icon, item = v.host.querySelector(`.mu-item[data-id="${CSS.escape(id)}"]`);
    if (!ev.length) return;
    btns.forEach((b) => { b.setAttribute("aria-pressed", "true"); b.querySelector(".icon").outerHTML = K.ICON.stop; });
    put(song);
    v.run = { id, end: () => {} };
    await Promise.all([Snd.wake(), Snd.load(v.o.i)]);
    if (v !== q || !v.run || v.run.id !== id) return;
    const tape = item && item.querySelector(".mu-strip"), px = PX, pad = 20, holes = tape ? [...tape.querySelectorAll("rect")].map((x) => ({ x, at: Number(x.dataset.at) })) : [], on = new Set();
    const clock = new P.Clock({ sound: Snd, inst: v.o.i, from: 0, to: song.len, spb: P.secs(song, v.o.i === "drum" ? 0.85 : 1), list: ev, bar: song.beats, pu: song.pu, voice: (e) => (e.hand === "l" ? 0.46 : 0.8), onEnd: () => v === q && stop() }).start();
    let raf = 0, hole = 0;
    const tick = () => {
      if (v !== q || !v.run) return;
      const b = clock.beat();
      if (v.keys && v.o.i === "piano") v.keys.setBeat(b);
      else line(b);
      for (const e of ev) { const now = b >= e.at - 1e-3 && b < e.at + Math.max(0.12, e.dur - 0.07); if (now === on.has(e)) continue; if (now) { on.add(e); if (v.keys) e.ps.forEach((m) => v.keys.down(m, e.hand)); } else { on.delete(e); if (v.keys) e.ps.forEach((m) => v.keys.up(m, e.hand)); } if (v.els && v.o.i === "drum") e.ids.forEach((i) => { const x = v.els.get(i); if (x) x.classList.toggle("is-play", now); }); }
      if (tape) {
        const w = tape.parentNode.clientWidth, x = pad + b * px;
        tape.style.transform = `translateX(${(-Math.max(0, Math.min(tape.clientWidth - w, x - w * 0.38))).toFixed(1)}px)`;
        while (hole < holes.length && holes[hole].at <= b + 1e-3) { const h = holes[hole++].x; h.classList.add("is-now"); setTimeout(() => h.classList.remove("is-now"), 420); }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    if (item) item.classList.add("is-on");
    v.run.end = () => { clock.stop(); cancelAnimationFrame(raf); if (item) item.classList.remove("is-on"); if (tape) tape.style.transform = ""; btns.forEach((b) => { if (b.isConnected) { b.setAttribute("aria-pressed", "false"); b.querySelector(".icon").outerHTML = icon("play"); } }); };
  }
  function stop() {
    if (!v || !v.run) return;
    const r = v.run;
    v.run = null;
    r.end();
    Snd.hush();
    if (v.keys) { v.keys.clear(); if (v.o.i === "piano") v.keys.setBeat(-0.9); }
    if (v.els) v.els.forEach((x) => x.classList.remove("is-play"));
    v.host.querySelectorAll('[data-hear][aria-pressed="true"]').forEach((b) => { b.setAttribute("aria-pressed", "false"); b.querySelector(".icon").outerHTML = v.d.icon("play"); });
  }

  function side(on) {
    const b = v.host.querySelector(".mu-side");
    if (!on) { L.MusicEar.stopMic(); b.hidden = true; b.innerHTML = ""; return; } // 還在等他敲「1」：麥克風也關掉
    const pick = (k, title, l, now) => `<fieldset><legend>${title}</legend><div class="mu-pick">${l.map(([a, t]) => `<button type="button" data-set="${k}" data-v="${a}" aria-pressed="${String(a) === String(now)}">${t}</button>`).join("")}</div></fieldset>`;
    b.innerHTML = `<div class="mu-sheetbox" role="dialog" aria-modal="true" aria-label="我的空靈鼓"><header><h2>我的空靈鼓</h2><button type="button" class="mu-ib" data-act="shut" aria-label="關起來">${v.d.icon("x")}</button></header>${K.drumPicks(v.o, pick, L.MusicEar.canMic())}</div>`;
    b.hidden = false;
    b.querySelector("header button").focus({ preventScroll: true });
  }
  async function set(k, x) {
    if (k === "listen") {
      const q = v, tell = (t) => { const p = v && v.host.querySelector(".mu-dosay"); if (p) p.textContent = t; };
      tell("敲一下鼓上寫 1 的那一片");
      const r = await K.hearDo((m) => { if (v !== q) return; set("k", m); tell(`聽到了：你的 1 是 ${K.doName(m)}`); });
      if (v === q && r !== true && r !== "stop") tell(`${K.micSay(r, L.MusicEar.why())}。也可以自己選`);
      return;
    }
    v.o = v.d.mutate((s) => M.setOpt(s, v.d.sid, { [k]: ["k", "f", "c"].includes(k) ? Number(x) : x }));
    side(true);
    rolls();
    mount();
    const again = v.host.querySelector(`.mu-side [data-set="${k}"][data-v="${CSS.escape(String(x))}"]`);
    if (again) again.focus({ preventScroll: true });
  }
  function click(e) {
    const t = e.target;
    if (t.classList.contains("mu-side")) return side(false);
    const b = t.closest("button");
    if (!b) return;
    if (b.dataset.hear) { hear(b.dataset.hear); return; }
    if (b.dataset.inst) {
      if (b.dataset.inst === v.o.i) return;
      stop();
      const { host, d } = v;
      d.mutate((s) => M.setOpt(s, d.sid, { i: b.dataset.inst }));
      leave();
      home(host, d);
      const again = host.querySelector(`.mu-switch [data-inst="${b.dataset.inst}"]`);
      if (again) again.focus({ preventScroll: true });
      return;
    }
    if (b.dataset.group) { stop(); v.group = b.dataset.group; v.host.querySelectorAll("[data-group]").forEach((x) => { const on = x === b; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; }); rolls(); return; }
    if (b.dataset.set) return set(b.dataset.set, b.dataset.v);
    if (b.dataset.act === "drum") side(true);
    if (b.dataset.act === "shut") side(false);
  }

  // ---------- 記時間：真的在彈、在聽才算 ----------
  let clock = { t: 0, secs: 0, last: 0, d: null };
  const act = () => (clock.last = Date.now());
  function watch(d) {
    settle();
    clock = { t: setInterval(() => { if (document.hidden) return; const busy = document.querySelector(".mu-song[data-run], .mu-item.is-on"); if (busy || Date.now() - clock.last < 15000) clock.secs++; if (clock.secs >= 60) note(); }, 1000), secs: 0, last: 0, d };
  }
  function note() { const { d, secs } = clock; clock.secs = 0; if (d && secs >= 3) try { d.mutate((s) => M.time(s, d.sid, secs)); } catch (_) { /* 另一個分頁剛寫過，這一分鐘就算了 */ } }
  function settle() { clearInterval(clock.t); if (clock.d) note(); clock.d = null; }

  // ---------- 換頁 ----------
  function page(host, d, sub) {
    leave();
    watch(d);
    const [a, b] = String(sub || "").split("/");
    if (!a) home(host, d);
    else if (a === "read") L.MusicReadUI.page(host, d);
    else if (a === "punch") L.MusicPunchUI.page(host, d, b || "");
    else if (a === "shelf") L.MusicShelf.page(host, d, b || "");
    else L.MusicSongUI.page(host, d, a);
    host.addEventListener("pointerdown", act, { passive: true });
  }
  function leave() {
    if (v) { const q = v; stop(); v = null; q.gone = true; q.ab.abort(); if (q.ro) q.ro.disconnect(); if (q.keys) q.keys.dispose(); }
    if (L.MusicSongUI) L.MusicSongUI.leave();
    if (L.MusicReadUI) L.MusicReadUI.leave();
    if (L.MusicPunchUI) L.MusicPunchUI.leave();
    if (L.MusicShelf) L.MusicShelf.leave();
    if (L.MusicEar) L.MusicEar.stopMic(); // 不管從哪一頁離開、答應了沒有
    settle();
    Snd.rest();
  }
  L.MusicUI = { page, leave };
})(typeof window !== "undefined" ? window : globalThis);
;
