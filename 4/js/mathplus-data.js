(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 數學實驗室：App 自己做的單元（2026-12-22，補齊一到六年級）。網頁在 js/mathplus/，這裡是清單、插圖和課本對照。
  // 每一行：代號｜學期｜順序｜領域｜名稱｜說明｜先想一想　（年級看所在的那一組；順序照康軒版，翰林版只是先後不同）
  const T = {
    1: `g1-length|1|2|size|比長短|左邊對齊，再用一樣大的積木量量看。|沒有對齊的兩條繩子，要怎麼知道誰比較長？
g1-order|1|3|num|順序與多少|從左邊數、從右邊數，看看是第幾個。|「第 3 個」和「3 個」是一樣的意思嗎？
g1-split|1|4|num|分與合|把珠子推成兩邊，找出全部的分法。|8 可以分成幾和幾？有幾種分法？
g1-shape|1|5|form|形狀和形體|滾滾看、疊疊看、印印看，認識球、圓罐和盒子。|哪些東西會滾？哪些可以疊得高高的？
g1-number|1|6|num|十個一捆|十根綁一捆，數到 100 也很快。|很多根小棒，怎麼數才不會數錯？
g1-add|1|7|num|湊十加減|搬幾個過去湊成十，20 以內的加減就好算了。|8 加 5，不從 1 開始數，怎麼算比較快？
g1-clock|1|9|size|幾點鐘、幾點半|轉一轉短針和長針，認識整點和半點。|長針走一圈，短針走了多遠？
g1-sort|2|3|data|分類整理|照形狀、顏色或大小分開，數一數各有幾個。|同一堆東西，可以有幾種分法？
g1-money|2|7|num|認識錢幣|放錢幣、換錢幣，付出剛剛好的錢。|付 37 元，最少要用幾個錢幣？
g1-tens|2|8|num|兩位數的加減|十和十算、一和一算，滿十就換一捆。|28 加 5，個位滿十了怎麼辦？
g1-calendar|2|9|size|幾月幾日星期幾|翻日曆、找日期，一個星期有七天。|下個星期的今天是幾號？`,
    2: `g2-number|1|1|num|1000 以內的數|放圓片排出數字，十個就換上一位的一個。|十個十是多少？十個百呢？
g2-addsub|1|2|num|二、三位數的加減|一位一位算，滿十進位，不夠就拆一個。|個位不夠減的時候，要去哪裡借？
g2-length|1|3|size|公分和公尺|用尺量鉛筆，不從 0 開始也量得出來。|尺斷掉了，沒有 0，還能量嗎？
g2-area|1|5|form|面的大小比較|疊在一起比、鋪方塊數，看哪張紙比較大。|比較長的紙，一定比較大嗎？
g2-twostep|1|6|num|兩步驟的問題|把題目畫成圖，想想先算什麼、再算什麼。|題目有三個數字，要先算哪兩個？
g2-shape|2|3|form|平面圖形和立體形體|數一數邊、頂點和角，認識圖形。|三角形有幾條邊、幾個角？
g2-calendar|2|4|size|年、月、日|翻開十二個月，找出大月和小月。|哪些月份有 31 天？
g2-share|2|9|num|分裝與平分|把餅乾裝盤，看懂除法的兩種意思。|12 個餅乾，每盤 3 個和分給 3 盤，一樣嗎？
g2-fraction|2|10|num|認識分數|切蛋糕、塗一塗，認識幾分之一。|切成兩塊不一樣大，可以說一塊是二分之一嗎？`,
    3: `g3-number|1|1|num|10000 以內的數|排圓片、看數線，認識千位。|3 個千和 5 個一，合起來怎麼寫？
g3-addsub|1|2|num|四位數的加減|從個位算起，一位一位進位和退位。|5000 減 1234，中間都是 0 怎麼辦？
g3-times|1|4|num|乘法拆開算|把長方形切成好算的幾塊，再加起來。|34 乘 6，可以拆成哪兩個乘法？
g3-divide|1|7|num|除法一位一位分|從最大的位開始平分，剩下的換成下一位。|72 平分成 3 份，十位先分還是個位先分？
g3-fraction-add|2|1|num|分數的加減|一樣大的格子接起來、拿走，分母不變。|八分之三加八分之二，分母要加起來嗎？
g3-pattern|2|3|num|尋找規律|找出重複的一組，猜猜第幾個是什麼。|不用排出來，怎麼知道第 30 個是什麼？
g3-weight|2|4|size|公斤和公克|把水果放上秤，讀出指針指著多少。|1 公斤是幾公克？
g3-decimal|2|5|num|一位小數|把 1 切成十份，認識 0.1。|10 個 0.1 合起來是多少？
g3-circle|2|6|form|圓|用圓規畫圓，看看圓心、半徑和直徑。|圓上每一點到圓心，都一樣遠嗎？
g3-twostep|2|7|num|乘除兩步驟|看線段圖，想清楚先乘還是先除。|3 本 90 元，5 本要多少元？
g3-time|2|8|size|時間的長短|從開始到結束，算出經過多久。|9 時 40 分到 11 時 10 分，過了多久？
g3-table|2|9|data|統計表|橫的看、直的看，查出數字和合計。|橫的合計和直的合計，加起來會一樣嗎？`,
    4: `g4-number|1|1|num|一億以內的數|認識萬、十萬、百萬、千萬。|一萬有幾個千？一千萬有幾個百萬？
g4-times|1|2|num|多位數的乘法|切成四塊，看懂直式每一行在算什麼。|34 乘 26，為什麼要分成兩行算？
g4-divide|1|4|num|多位數的除法|從最高位分起，除以兩位數也一樣。|商的中間為什麼會出現 0？
g4-km|1|5|size|公里|在地圖上走走看，1 公里有多遠。|從家裡走到學校，有 1 公里嗎？
g4-decimal|1|7|num|二位小數|在一百格裡塗色，認識 0.01。|0.3 和 0.30 哪一個大？
g4-expr|1|8|num|四則運算的順序|點出要先算的符號，照順序算完。|2 加 3 乘 4，要先算哪一個？
g4-mixed|1|9|num|假分數和帶分數|塗滿一個圓再塗下一個，看懂比 1 大的分數。|7 個四分之一，是幾個圓又幾份？
g4-quad|2|2|form|四邊形、垂直和平行|看看哪些邊平行、哪些角是直角。|正方形算不算長方形？
g4-pattern|2|4|num|數量的規律|排火柴棒，找出規律，算出第 100 個。|多排一個正方形，要多幾根火柴棒？
g4-decimal-times|2|5|num|小數乘以整數|0.1 一格一格合起來，滿十格就是 1。|0.4 乘 3，小數點要放哪裡？
g4-equal|2|7|num|等值分數|切得更細，塗的長度不變。|二分之一和四分之二，哪一個大？
g4-time|2|9|size|時間的計算|時分、分秒、日時的加減，滿 60 才進位。|2 時 45 分加 1 時 30 分，是 3 時 75 分嗎？
g4-cube|2|10|form|體積和立方公分|用 1 立方公分的積木堆出形狀，轉一轉數清楚。|被擋住看不到的積木，要不要算？`,
    5: `g5-decimal|1|1|num|多位小數和十進位|數字往左往右移，就是十倍和十分之一。|0.253 乘 10，哪一個數字變了？
g5-lcm|1|3|num|最小公倍數|兩個人一起跳，找出第一次踩到同一格的地方。|4 的倍數和 6 的倍數，第一個一樣的是多少？
g5-volume|2|1|form|長方體的體積|一層一層疊積木，找出長、寬、高的公式。|一層有幾塊？一共有幾層？
g5-fraction-times|2|2|num|分數的乘法|直的切、橫的切，看懂分數乘分數。|二分之一的三分之一，是多少？
g5-capacity|2|3|size|容積|在水箱裡加水、放石頭，看水面上升多少。|石頭的形狀很奇怪，怎麼知道它的體積？
g5-decimal-times|2|4|num|小數乘以小數|在一百格裡圍一塊，數出 0.6 乘 0.4。|0.6 乘 0.4，答案會比 0.6 大嗎？
g5-divide|2|6|num|除以整數|分不完就換成十分位、百分位，繼續分。|3 除以 4，分不到整數怎麼辦？
g5-surface|2|7|form|表面積|把盒子攤開來，數一數六個面。|包一個盒子，要用多大的紙？
g5-percent|2|8|num|比率與百分率|塗一百格，看懂百分之幾和打折。|打 8 折，是便宜了百分之幾？
g5-time|2|9|size|時間的乘除|每次 1 時 25 分，做 3 次要多久？|分滿 60 要換，還是滿 100 要換？
g5-bigunit|2|10|size|生活中的大單位|公畝、公頃、平方公里和公噸有多大。|1 公頃有多大？操場夠不夠大？`,
    6: `g6-relation|1|3|num|數量關係|和不變、差不變、積不變、商不變，點連起來長什麼樣子。|一個數變大，另一個一定跟著變大嗎？
g6-decimal-divide|1|4|num|小數的除法|看看裡面裝得下幾份，兩個數同時乘 10。|2.4 裡面有幾個 0.6？
g6-calc|2|1|num|小數與分數的四則|小數和分數混在一起，照順序一步一步算。|0.5 乘四分之三，要先換成什麼？
g6-meet|2|2|size|速率的應用|兩個人面對面走、在後面追，多久會碰到？|面對面走，兩個人的速率要相加還是相減？
g6-prism|2|3|form|柱體的體積與表面積|底面一層一層疊上去，再把側面攤開。|底面是圓形的柱體，體積怎麼算？
g6-base|2|4|num|基準量與比較量|誰是 1、誰是幾倍，看圖就清楚。|「甲是乙的 1.5 倍」，誰是基準量？
g6-solve|2|5|num|怎樣解題|雞兔同籠和種樹問題，先假設再調整。|10 隻動物 28 隻腳，有幾隻兔子？
g6-pie|2|6|data|圓形圖|調整每一塊的大小，看懂百分率和圓心角。|占 25% 的那一塊，圓心角是幾度？`,
  };
  // mathlab/ 的單元，照康軒版的學期和順序放進來
  const POS = { multiplication: [1, 7], clock: [1, 8], capacity: [1, 10], weight: [1, 10.5], "g3-millimeter": [1, 3], "g3-angle": [1, 5], "g3-area": [1, 6], "g3-volume": [1, 8], "g3-fractions": [1, 9], "g4-angle": [1, 3], "g4-triangle": [1, 6], "g4-charts": [1, 10], "g4-rounding": [2, 3], "g4-area": [2, 6], factors: [1, 2], "common-factors": [1, 2.5], "common-multiples": [1, 2.9], fractions: [1, 4], triangle: [1, 5], polygon: [1, 5.1], circle: [1, 5.2], symmetry: [1, 7], "arithmetic-lab": [1, 8], area: [1, 9], solids: [1, 10], sphere: [1, 10.1], "g6-gcd": [1, 1], "g6-fraction": [1, 2], "g6-ratio": [1, 5], "g6-perimeter": [1, 6], "g6-circle-area": [1, 7], "g6-speed": [1, 8], "g6-scale": [1, 9] };
  // 名稱看不出在學什麼的，改成課本上的說法
  const NAME = { "common-factors": "最大公因數", "common-multiples": "公倍數", factors: "因數", "g6-gcd": "最大公因數與最小公倍數", multiplication: "乘法和九九", capacity: "容量", weight: "重量", clock: "幾點幾分", "g3-millimeter": "毫米", "g3-angle": "角", "g3-area": "面積", "g3-volume": "公升和毫升", "g3-fractions": "分數", "g4-angle": "角度和量角器", "g4-triangle": "三角形", "g4-rounding": "概數", "g4-area": "周長與面積", "g4-charts": "統計圖", circle: "扇形和圓心角", triangle: "三角形的邊與角", polygon: "多邊形", fractions: "擴分、約分、通分和加減", symmetry: "線對稱圖形", "arithmetic-lab": "四則運算和平均", area: "平行四邊形、三角形、梯形的面積", solids: "柱體和錐體", sphere: "球", "g6-fraction": "分數的除法", "g6-ratio": "比、比值與成正比", "g6-perimeter": "圓周長與扇形周長", "g6-circle-area": "圓面積與扇形面積", "g6-speed": "速率", "g6-scale": "放大圖、縮圖與比例尺" };
  // 這兩個單元換成 App 做的（可以轉的 3D），代號不變，成績接著記
  const REDO = { solids: ["form", "柱體和錐體", "轉一轉模型，數一數面、邊和頂點。", "角柱和角錐，差在哪裡？"], sphere: ["form", "球", "把球切開來看，找出球心和半徑。", "從哪裡切，切面最大？"] };

  // ---------- 課本每一課對到哪個單元 ----------
  // 單元名稱照均一教育平台整理的康軒版、翰林版章節（2026-12-22 查），tests/mathplus.test.cjs 檢查每一課都對得到
  const BOOK = {
    康軒: {
      1: ["10 以內的數=g1-number g1-split", "比長短=g1-length", "排順序、比多少=g1-order", "分與合=g1-split", "方盒、圓罐、球=g1-shape", "30 以內的數=g1-number", "10 以內的加法=g1-add g1-split", "10 以內的減法=g1-add g1-split", "幾點鐘=g1-clock", "50 以內的數=g1-number", "18 以內的加法=g1-add", "圖形與分類=g1-shape g1-sort", "18 以內的減法=g1-add", "有多長=g1-length", "100 以內的數=g1-number", "認識錢幣=g1-money", "二位數的加減=g1-tens", "幾月幾日星期幾=g1-calendar"],
      2: ["200 以內的數=g2-number", "二位數的直式加減=g2-addsub", "量長度=g2-length", "加減關係與應用=g2-twostep g2-addsub", "面積大小的比較=g2-area", "兩步驟的加減=g2-twostep", "2、5、4、8 的乘法=multiplication", "幾時幾分=clock", "3、6、9、7 的乘法=multiplication", "容量與重量=capacity weight", "1000 以內的數=g2-number", "三位數的加減=g2-addsub", "平面圖形=g2-shape", "年、月、日=g2-calendar", "乘法=multiplication", "兩步驟應用問題=g2-twostep", "公尺和公分=g2-length", "分類與立體圖形=g2-shape g1-sort", "分分看=g2-share", "分數=g2-fraction"],
      3: ["10000 以內的數=g3-number", "四位數的加減=g3-addsub", "毫米=g3-millimeter", "乘法=g3-times", "角=g3-angle", "面積=g3-area", "除法=g3-divide", "公升和毫升=g3-volume", "分數=g3-fractions", "分數的加減=g3-fraction-add", "除法=g3-divide", "尋找規律=g3-pattern", "公斤和公克=g3-weight", "小數=g3-decimal", "圓=g3-circle", "乘法與除法=g3-twostep", "時間=g3-time", "統計表=g3-table"],
      4: ["一億以內的數=g4-number", "整數的乘法=g4-times", "角度=g4-angle", "整數的除法=g4-divide", "公里=g4-km", "三角形=g4-triangle", "小數=g4-decimal", "整數四則計算=g4-expr", "分數=g4-mixed", "統計圖=g4-charts", "多位數的乘與除=g4-times g4-divide", "四邊形=g4-quad", "概數=g4-rounding", "數量規律=g4-pattern", "小數乘法=g4-decimal-times", "周長與面積=g4-area", "等值分數=g4-equal", "簡化計算=g4-expr", "時間的計算=g4-time", "立方公分=g4-cube"],
      5: ["多位小數與加減=g5-decimal", "因數與公因數=factors common-factors", "倍數與公倍數=common-multiples g5-lcm", "擴分、約分和通分=fractions", "多邊形與扇形=polygon triangle circle", "異分母分數的加減=fractions", "線對稱圖形=symmetry", "整數四則運算=arithmetic-lab", "面積=area", "柱體、錐體和球=solids sphere", "體積=g5-volume", "分數的計算=g5-fraction-times", "容積=g5-capacity", "小數的乘法=g5-decimal-times", "十進位結構=g5-decimal", "整數、小數除以整數=g5-divide", "表面積=g5-surface", "比率與百分率=g5-percent", "時間的乘除=g5-time", "生活中的大單位=g5-bigunit"],
      6: ["最大公因數與最小公倍數=g6-gcd", "分數除法=g6-fraction", "數量關係=g6-relation", "小數除法=g6-decimal-divide", "比、比值與成正比=g6-ratio", "圓周率與圓周長=g6-perimeter", "圓面積與扇形面積=g6-circle-area", "認識速率=g6-speed", "縮圖、放大圖與比例尺=g6-scale", "小數與分數的計算=g6-calc", "速率的應用=g6-meet", "柱體體積與表面積=g6-prism", "基準量與比較量=g6-base", "怎樣解題=g6-solve", "圓形圖=g6-pie"],
    },
    翰林: {
      1: ["10 以內的數=g1-number g1-split", "比長短=g1-length", "順序與多少=g1-order", "分與合=g1-split", "認識形狀=g1-shape", "10 以內的加法=g1-add g1-split", "10 以內的減法=g1-add g1-split", "30 以內的數=g1-number", "時間=g1-clock", "20 以內的加法=g1-add", "長度=g1-length", "20 以內的減法=g1-add", "100 以內的數=g1-number", "形狀與形體=g1-shape", "數數看有多少元=g1-money", "幾月幾日星期幾=g1-calendar", "兩位數的加減法=g1-tens", "分類整理=g1-sort"],
      2: ["200 以內的數=g2-number", "二位數的加減法=g2-addsub", "認識公分=g2-length", "加減應用=g2-twostep g2-addsub", "容量=capacity", "加減兩步驟=g2-twostep", "乘法（一）=multiplication", "時間=clock", "乘法（二）=multiplication", "面的大小比較=g2-area", "1000 以內的數=g2-number", "重量=weight", "加加減減=g2-addsub", "平面圖形與立體形體=g2-shape", "乘法=multiplication", "公尺與公分=g2-length", "乘與加兩步驟=g2-twostep", "年、月、日=g2-calendar", "分裝與平分=g2-share", "認識分數=g2-fraction"],
      3: ["10000 以內的數=g3-number", "10000 以內的加減=g3-addsub", "毫米與數線=g3-millimeter g3-number", "乘法=g3-times", "角與形狀=g3-angle g2-shape", "除法=g3-divide", "公斤與公克=g3-weight", "分數=g3-fractions", "列表與規律=g3-table g3-pattern", "除法=g3-divide", "公升與毫升=g3-volume", "分數與加法=g3-fraction-add", "圓=g3-circle", "兩步驟應用問題=g3-twostep", "一位小數=g3-decimal", "時間=g3-time", "乘與除=g3-twostep", "面積=g3-area"],
      4: ["一億以內的數=g4-number", "乘法=g4-times", "角度=g4-angle", "假分數與帶分數=g4-mixed", "公里=g4-km", "除法=g4-divide", "三角形與全等=g4-triangle", "兩步驟問題與併式=g4-expr", "二位小數=g4-decimal", "統計圖表=g4-charts", "概數=g4-rounding", "四則運算=g4-expr", "垂直、平行與四邊形=g4-quad", "分數（一）=g4-equal", "形體的大小=g4-cube", "小數乘法=g4-decimal-times", "周長與面積=g4-area", "分數（二）=g4-equal g4-mixed", "時間的計算=g4-time", "規律=g4-pattern"],
      5: ["折線圖=g4-charts", "倍數與因數=factors common-multiples", "平面圖形=triangle polygon", "公倍數與公因數=g5-lcm common-factors common-multiples", "立體形體=solids sphere", "四則運算=arithmetic-lab", "擴、約分與加減=fractions", "面積=area", "乘以幾分之一=g5-fraction-times", "扇形=circle", "數的十進位結構=g5-decimal", "分數的計算=g5-fraction-times", "長方體與正方體的體積=g5-volume", "小數=g5-decimal-times g5-divide", "生活中的大單位=g5-bigunit", "時間的乘除=g5-time", "容積=g5-capacity", "比率與百分率=g5-percent", "表面積=g5-surface", "線對稱圖形=symmetry"],
      6: ["最大公因數與最小公倍數=g6-gcd", "分數除法=g6-fraction", "小數除法=g6-decimal-divide", "比與比值=g6-ratio", "兩量關係=g6-relation", "圓周長與扇形周長=g6-perimeter", "放大、縮小與比例尺=g6-scale", "怎樣解題=g6-solve", "小數與分數的四則運算=g6-calc", "圓面積與扇形面積=g6-circle-area", "速率=g6-speed g6-meet", "統計圖表=g6-pie", "怎樣解題=g6-solve", "角柱與圓柱=g6-prism"],
    },
  };

  // ---------- 插圖（480×270） ----------
  const G = "#8fc3a0", Y = "#f0cf7e", B = "#9cc7e0", C = "#e8967a", P = "#c3aed6", W = "#fffdf6", K = "#24523f";
  const sv = (s) => `<svg viewBox="0 0 480 270" aria-hidden="true"><g stroke="${K}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${s}</g></svg>`;
  const R = (x, y, w, h, f, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const O = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const D = (d, f = "none", o = "") => `<path d="${d}" fill="${f}" ${o}/>`;
  const X = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const N = (x, y, s, z = 60) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Studio Serif, serif" font-weight="700" font-size="${z}" fill="#10302c" stroke="none">${s}</text>`;
  const pp = (cx, cy, r, a) => `${(cx + r * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(cy - r * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
  const S = (cx, cy, r, a, b, f) => D(`M${cx} ${cy}L${pp(cx, cy, r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pp(cx, cy, r, b)}Z`, f);
  const clk = (cx, cy, r, h, m) => O(cx, cy, r, W) + X(12, (i) => D(`M${pp(cx, cy, r * 0.93, i * 30)}L${pp(cx, cy, r * 0.8, i * 30)}`)) + D(`M${cx} ${cy}L${pp(cx, cy, r * 0.5, h)}`, "none", `stroke="#b65e2d" stroke-width="${r / 12}"`) + D(`M${cx} ${cy}L${pp(cx, cy, r * 0.74, m)}`, "none", `stroke="#287765" stroke-width="${r / 18}"`);
  const cols = (list) => list.map(([n, f], i) => X(n, (j) => O(70 + i * (340 / Math.max(1, list.length - 1)) + ((j % 2) - 0.5) * 44, 210 - Math.floor(j / 2) * 40, 17, f))).join("");
  const bun = (x, y) => X(5, (i) => R(x + i * 9, y, 10, 130, Y, 4)) + R(x - 4, y + 55, 58, 18, C, 4);
  const IMG = (id) => `<img src="js/mathplus/art/${id}.webp" alt="" width="960" height="540">`;
  const ART = {
    "g1-length": sv(D("M70 30V240", "none", 'stroke-dasharray="7 8"') + R(70, 48, 330, 34, C, 6) + R(70, 118, 210, 34, G, 6) + R(70, 188, 270, 34, B, 6)),
    "g1-order": sv(X(6, (i) => O(65 + i * 70, 135, 27, i === 3 ? C : W)) + D("M275 60v26m-9-10l9 10l9-10")),
    "g1-split": sv(D("M240 78L130 190M240 78L350 190") + O(240, 72, 42, Y) + O(130, 198, 42, C) + O(350, 198, 42, B) + N(240, 73, 8, 46) + N(130, 199, 3, 46) + N(350, 199, 5, 46)),
    "g1-number": sv(bun(70, 68) + bun(160, 68) + bun(250, 68) + X(4, (i) => R(345 + i * 22, 68, 11, 130, Y, 5))),
    "g1-add": sv(X(10, (i) => R(60 + (i % 5) * 72, 55 + Math.floor(i / 5) * 80, 72, 80, W)) + X(8, (i) => O(96 + (i % 5) * 72, 95 + Math.floor(i / 5) * 80, 25, C)) + O(312, 175, 25, B) + O(384, 175, 25, B)),
    "g1-clock": sv(clk(240, 135, 108, 90, 0)),
    "g1-sort": sv(R(30, 40, 130, 190, W, 8) + R(175, 40, 130, 190, W, 8) + R(320, 40, 130, 190, W, 8) + X(4, (i) => O(70 + (i % 2) * 50, 90 + Math.floor(i / 2) * 70, 19, C)) + X(3, (i) => R(196 + (i % 2) * 52, 72 + Math.floor(i / 2) * 70, 36, 36, Y)) + X(2, (i) => D(`M385 ${66 + i * 74}l24 40h-48Z`, G))),
    "g1-money": sv(O(110, 140, 62, "#ecc65a") + O(235, 140, 52, "#d5d8d6") + O(338, 140, 44, "#d5d8d6") + O(420, 140, 33, "#d9a066") + N(110, 141, 50, 48) + N(235, 141, 10, 42) + N(338, 141, 5, 40) + N(420, 141, 1, 32)),
    "g1-tens": sv(bun(60, 40) + bun(130, 40) + X(8, (i) => R(230 + i * 20, 40, 10, 130, Y, 5)) + N(420, 105, "＋", 50) + X(5, (i) => R(230 + i * 20, 196, 10, 44, C, 5))),
    "g1-calendar": sv(R(80, 40, 320, 200, W, 8) + R(80, 40, 320, 44, C, 8) + X(28, (i) => R(92 + (i % 7) * 43, 94 + Math.floor(i / 7) * 35, 37, 29, i === 16 ? Y : W, 4))),
    "g2-number": sv(cols([[2, C], [3, Y], [5, G]]) + N(70, 60, 2) + N(240, 60, 3) + N(410, 60, 5)),
    "g2-addsub": sv(cols([[3, C], [10, Y], [2, G]]) + D("M175 60C140 50 110 90 90 130m-4-20l4 20l18-8")),
    "g2-length": sv(R(30, 150, 420, 64, Y, 4) + X(11, (i) => D(`M${50 + i * 38} 150v${i % 5 ? 20 : 32}`)) + D("M126 82H316L354 104L316 126H126Z", C)),
    "g2-area": sv(X(12, (i) => R(40 + (i % 4) * 44, 60 + Math.floor(i / 4) * 44, 44, 44, C)) + X(10, (i) => R(270 + (i % 3) * 44, 48 + Math.floor(i / 3) * 44, 44, 44, B))),
    "g2-twostep": sv(R(40, 56, 230, 54, G) + R(270, 56, 130, 54, Y) + R(40, 156, 130, 54, C) + R(170, 156, 230, 54, B) + N(285, 184, "？", 40)),
    "g2-shape": sv(D("M110 60L185 200H35Z", G) + R(205, 78, 116, 116, Y) + D("M405 66L458 105L438 200H372L352 105Z", B) + [[110, 60], [185, 200], [35, 200]].map((q) => O(q[0], q[1], 8, W)).join("")),
    "g2-calendar": sv(X(12, (i) => R(52 + (i % 6) * 64, 50 + Math.floor(i / 6) * 92, 56, 80, [1].includes(i) ? P : [3, 5, 8, 10].includes(i) ? B : Y, 6) + N(80 + (i % 6) * 64, 91 + Math.floor(i / 6) * 92, i + 1, 32))),
    "g2-share": sv(X(3, (i) => `<ellipse cx="${100 + i * 140}" cy="150" rx="62" ry="52" fill="${W}"/>` + X(4, (j) => O(82 + i * 140 + (j % 2) * 36, 132 + Math.floor(j / 2) * 36, 14, Y)))),
    "g2-fraction": sv(X(4, (i) => S(145, 135, 98, i * 90, i * 90 + 90, i ? W : C)) + X(3, (i) => S(350, 135, 78, i * 120, i * 120 + 120, i ? W : Y))),
    "g3-number": sv(D("M30 180H450") + X(11, (i) => D(`M${40 + i * 40} ${i % 5 ? 168 : 158}v${i % 5 ? 24 : 44}`)) + D("M320 150l-14-28h28Z", C) + N(320, 80, 7000, 50)),
    "g3-addsub": sv(cols([[2, B], [4, C], [6, Y], [3, G]]) + N(240, 50, "＋　−", 52)),
    "g3-times": sv(R(60, 60, 260, 150, G) + R(326, 60, 100, 150, Y) + N(190, 136, "30×6", 42) + N(376, 136, "4×6", 32)),
    "g3-divide": sv(X(9, (i) => O(112 + i * 32, 52, 12, i < 6 ? Y : G)) + X(3, (i) => R(40 + i * 138, 110, 124, 110, W, 8) + O(72 + i * 138, 160, 14, Y) + O(104 + i * 138, 160, 14, Y) + O(136 + i * 138, 160, 14, G))),
    "g3-fraction-add": sv(X(8, (i) => R(40 + i * 50, 95, 50, 80, i < 3 ? C : i < 5 ? B : W))),
    "g3-pattern": sv(X(6, (i) => [O(62 + i * 72, 135, 28, C), R(34 + i * 72, 107, 56, 56, B), D(`M${62 + i * 72} 105l30 56h-60Z`, Y)][i % 3])),
    "g3-weight": sv(R(120, 74, 240, 170, G, 22) + R(100, 58, 280, 18, Y, 8) + O(240, 160, 66, W) + X(10, (i) => D(`M${pp(240, 160, 62, i * 36)}L${pp(240, 160, 50, i * 36)}`)) + D(`M240 160L${pp(240, 160, 46, 130)}`, "none", 'stroke="#d2522e" stroke-width="5"') + O(210, 36, 20, C) + O(262, 36, 20, C)),
    "g3-decimal": sv(X(10, (i) => R(40 + i * 40, 80, 40, 110, i < 7 ? C : W)) + N(240, 232, "0.7", 44)),
    "g3-circle": sv(O(240, 135, 105, G) + D("M240 135L330 81", "none", 'stroke="#d2522e" stroke-width="5"') + O(240, 135, 6, K) + O(330, 81, 10, Y)),
    "g3-twostep": sv(X(3, (i) => R(40 + i * 76, 60, 76, 56, G)) + X(5, (i) => R(40 + i * 76, 156, 76, 56, Y))),
    "g3-time": sv(clk(120, 125, 82, 290, 240) + clk(360, 125, 82, 335, 60) + D("M212 125h56m-14-12l14 12l-14 12", "none", 'stroke-width="5"')),
    "g3-table": sv(X(16, (i) => R(70 + (i % 4) * 86, 45 + Math.floor(i / 4) * 46, 86, 46, i < 4 || i % 4 === 0 ? G : i === 10 ? Y : W))),
    "g4-number": sv(X(8, (i) => R(36 + i * 52, 80, 48, 110, i < 4 ? Y : G, 5) + N(60 + i * 52, 136, [0, 2, 5, 0, 3, 0, 0, 0][i], 38))),
    "g4-times": sv(R(80, 40, 210, 120, G) + R(296, 40, 100, 120, Y) + R(80, 166, 210, 66, B) + R(296, 166, 100, 66, C)),
    "g4-divide": sv(N(150, 150, "24", 52) + D("M205 105q22 45 0 90M205 105H400", "none", 'stroke-width="5"') + N(310, 150, "1368", 64) + N(330, 70, "57", 52)),
    "g4-km": sv(D("M30 170H450", "none", 'stroke-width="12" stroke="#b9b3a0"') + X(6, (i) => D(`M${40 + i * 80} 190v18`)) + D("M60 160v-40l26-24l26 24v40Z", C) + D("M350 160v-64h64v64Z", B) + O(240, 118, 24, G) + D("M240 142v20")),
    "g4-decimal": sv(X(100, (i) => R(135 + Math.floor(i / 10) * 21, 30 + (i % 10) * 21, 21, 21, i < 36 ? C : W))),
    "g4-expr": sv(N(75, 135, 2, 70) + O(150, 135, 28, W) + N(150, 136, "＋", 36) + N(225, 135, 3, 70) + O(300, 135, 34, Y) + N(300, 136, "×", 44) + N(385, 135, 4, 70)),
    "g4-mixed": sv(X(4, (i) => S(140, 135, 88, i * 90, i * 90 + 90, C)) + X(4, (i) => S(345, 135, 88, i * 90, i * 90 + 90, i < 3 ? C : W))),
    "g4-quad": sv(D("M150 65H410L330 205H70Z", G) + D("M110 65H450M30 205H370", "none", 'stroke="#d2522e" stroke-width="4" stroke-dasharray="10 8"')),
    "g4-pattern": sv(`<g stroke="#b8793a" stroke-width="9">${X(4, (i) => D(`M${80 + i * 82} 180h70M${80 + i * 82} 95h70M${156 + i * 82} 175v-75`))}${D("M74 175v-75")}</g>`),
    "g4-decimal-times": sv(X(3, (k) => X(4, (i) => R(100 + (k * 4 + i) % 10 * 28, k * 4 + i < 10 ? 60 : 150, 28, 60, [C, Y, G][k]))) + R(100, 60, 280, 60, "none")),
    "g4-equal": sv(X(2, (i) => R(50 + i * 190, 50, 190, 70, i ? W : C)) + X(4, (i) => R(50 + i * 95, 150, 95, 70, i < 2 ? Y : W)) + D("M240 34V236", "none", 'stroke="#d2522e" stroke-dasharray="8 7"')),
    "g4-time": sv(R(60, 70, 150, 90, Y, 10) + R(270, 70, 150, 90, B, 10) + N(135, 117, "2", 60) + N(345, 117, "45", 60) + D("M345 180C330 230 150 230 135 184m-10 18l10-20l16 14", "none", 'stroke-width="4"')),
    "g5-decimal": sv(X(5, (i) => R(45 + i * 78, 65, 78, 130, i % 2 ? W : B)) + N(162, 132, 2, 74) + N(240, 132, 5, 74) + N(318, 132, 3, 74) + O(201, 176, 7, "#d2522e") + D("M330 225H150m16-12l-16 12l16 12", "none", 'stroke-width="4"')),
    "g5-lcm": sv(D("M30 140H450") + X(3, (i) => D(`M${42 + i * 132} 140q66 -110 132 0`, "none", 'stroke="#d2522e" stroke-width="4"')) + X(2, (i) => D(`M${42 + i * 198} 140q99 130 198 0`, "none", 'stroke="#287765" stroke-width="4"')) + X(4, (i) => O(42 + i * 132, 140, 7, C)) + O(438, 140, 17, Y)),
    "g5-fraction-times": sv(R(135, 30, 210, 210, W) + R(135, 30, 140, 210, Y) + R(135, 30, 140, 157, C) + D("M205 30V240M275 30V240M135 82H345M135 135H345M135 187H345")),
    "g5-decimal-times": sv(X(100, (i) => R(135 + (i % 10) * 21, 30 + Math.floor(i / 10) * 21, 21, 21, i % 10 < 6 && i < 40 ? C : W))),
    "g5-divide": sv(X(3, (i) => R(40, 40 + i * 70, 180, 52, Y, 5)) + D("M240 135h40m-12-11l12 11l-12 11", "none", 'stroke-width="4"') + X(4, (i) => R(305, 30 + i * 55, 135, 40, G, 5))),
    "g5-percent": sv(X(100, (i) => R(60 + Math.floor(i / 10) * 21, 30 + (i % 10) * 21, 21, 21, i < 80 ? C : W)) + N(370, 135, "80%", 66)),
    "g5-time": sv(X(3, (i) => clk(95 + i * 145, 135, 62, 42, 150))),
    "g5-bigunit": sv(R(135, 30, 210, 210, G) + D(X(9, (i) => `M${156 + i * 21} 30V240M135 ${51 + i * 21}H345`)) + R(135, 30, 21, 21, Y)),
    "g6-relation": sv(D("M70 235V30M70 235H440") + D("M95 60L400 215", "none", 'stroke-dasharray="7 7"') + X(6, (i) => O(95 + i * 61, 60 + i * 31, 10, i === 2 ? Y : B))),
    "g6-decimal-divide": sv(X(24, (i) => R(36 + i * 17, 90, 17, 90, [C, Y, G, B][Math.floor(i / 6)])) + X(4, (i) => R(36 + i * 102, 90, 102, 90, "none"))),
    "g6-calc": sv(N(110, 135, "0.5", 72) + O(222, 135, 32, Y) + N(222, 136, "×", 42) + N(345, 88, 3, 70) + D("M300 135H390", "none", 'stroke-width="6"') + N(345, 185, 4, 70)),
    "g6-meet": sv(D("M30 200H450", "none", 'stroke-width="9" stroke="#b9b3a0"') + O(90, 92, 22, C) + D("M90 114v44M66 134h52M90 158l-20 34M90 158l22 34", "none", 'stroke-width="6"') + O(390, 92, 22, B) + D("M390 114v44M364 134h52M390 158l-20 34M390 158l22 34", "none", 'stroke-width="6"') + D("M145 135h60m-14-12l14 12l-14 12M335 135h-60m14-12l-14 12l14 12", "none", 'stroke-width="4"')),
    "g6-base": sv(R(50, 55, 200, 62, Y) + R(50, 155, 300, 62, C) + D("M250 40V232", "none", 'stroke-dasharray="7 7"') + N(150, 87, 1, 42) + N(200, 187, "1.5", 42)),
    "g6-solve": sv(X(6, (i) => { const x = 75 + (i % 3) * 165, y = 72 + Math.floor(i / 3) * 112, k = i % 2; return O(x, y, 26, k ? C : Y) + D(k ? `M${x - 18} ${y + 20}v26M${x - 6} ${y + 26}v20M${x + 6} ${y + 26}v20M${x + 18} ${y + 20}v26` : `M${x - 9} ${y + 25}v24M${x + 9} ${y + 25}v24`); })),
    "g6-pie": sv(S(240, 135, 108, 0, 144, C) + S(240, 135, 108, 144, 252, Y) + S(240, 135, 108, 252, 324, G) + S(240, 135, 108, 324, 360, B)),
  };
  const PIC3 = ["g1-shape", "g4-cube", "g5-volume", "g5-capacity", "g5-surface", "g6-prism", "solids", "sphere"];

  const META = {};
  for (const [grade, text] of Object.entries(T)) for (const row of text.split("\n")) { const [id, term, pos, field, title, desc, think] = row.split("|"); META[id] = { id, grade: Number(grade), term: Number(term), pos: Number(pos), field, title, desc, think }; }
  for (const [id, [field, title, desc, think]] of Object.entries(REDO)) META[id] = { id, grade: 5, term: POS[id][0], pos: POS[id][1], field, title, desc, think, redo: true };
  const page = (m, id) => `../js/mathplus/${m}.html?u=${id}`;
  const pages = (id) => ({ explore: page("lab", id), exploreLabel: "開始動手", quiz: page("quiz", id), quizLabel: "五題小挑戰" });

  // 把兩邊的單元排在一起：照年級、學期、順序
  function merge(d) {
    if (!d || d.merged) return d;
    d.merged = true;
    for (const u of d.units) { [u.term, u.pos] = POS[u.id] || [u.term, 99]; if (NAME[u.id]) { u.title = NAME[u.id]; u.tag = ""; } if (META[u.id]) Object.assign(u, META[u.id], pages(u.id), { art: IMG(u.id) }); }
    for (const m of Object.values(META)) if (!m.redo) d.units.push({ ...m, tag: "", features: [], art: PIC3.includes(m.id) ? IMG(m.id) : ART[m.id], ...pages(m.id) });
    d.units.sort((a, b) => a.grade - b.grade || a.term - b.term || a.pos - b.pos);
    return d;
  }
  L.MathPlus = { META, BOOK, ART, PIC3, get: (id) => META[id] || null, field: (id) => (META[id] ? META[id].field : ""), merge };
  if (L.MathLabData) merge(L.MathLabData);
})(typeof window !== "undefined" ? window : globalThis);
