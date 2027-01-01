/* 由 tools/build.cjs 接起來的，請改原本的檔，不要改這個。授權見各檔和 LICENSE.txt */
/* ---- js/growth-home.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 「這週可以陪他做的一件事」（2026-12-30）：每個數學單元一件，用家裡有的東西，五到十分鐘。寫給家長看的。
  // 每一行：單元｜做什麼（標題）｜怎麼做
  const T = `g1-length|比誰的筆長|拿五枝筆，一邊靠著書本對齊，讓他從最短排到最長。
g1-order|排隊猜位子|把六個玩偶排成一排，問他：小熊是第幾個？牠前面有幾個？
g1-split|兩個盤子分糖果|拿 8 顆糖分到兩個盤子，看看有幾種分法，請他一種一種說出來。
g1-shape|會滾還是可以疊|找罐頭、面紙盒和球，先猜哪些會滾、哪些可以疊，再放放看。
g1-number|十根綁一捆|抓一把吸管，十根綁一捆，數數看有幾捆又幾根。
g1-add|用蛋盒加加看|蛋盒的 10 格先放 8 顆豆子，再給他 5 顆，問他怎麼放最快知道一共幾顆。
g1-clock|現在幾點|今天遇到整點和半點，請他看一次時鐘，說出短針和長針指哪裡。
g1-sort|一起收襪子|把洗好的襪子倒出來，讓他決定怎麼分，分好再數每一堆有幾雙。
g1-money|付出 23 元|把零錢倒在桌上，請他付 23 元，再問他還有沒有別的付法。
g1-tens|兩袋豆子合起來|一袋 28 顆、一袋 15 顆，十顆排一排，數數看合起來幾顆。
g1-calendar|圈出這個月的大事|一起看月曆，圈出家人的生日和放假的日子，請他說是星期幾。
g2-number|猜頁數|拿一本厚的書隨便翻一頁，請他說出頁數裡有幾個百、幾個十、幾個一，再問往後 10 頁是第幾頁。
g2-addsub|兩樣東西差多少|拿一張傳單，挑兩樣一百多元的東西，請他算一共多少、差多少。
g2-length|先猜再量|用捲尺量家裡三樣東西，每一樣都先猜幾公分，再量。
g2-area|哪一本書的封面大|拿兩本書，用便利貼貼滿封面，數數看哪一本用得比較多。
g2-twostep|100 元買早餐|給他 100 元的任務：一瓶牛奶、一個麵包，先問一共多少，再問剩多少。
multiplication|數筷子|一個人 2 根筷子，問他 5 個人要幾根，再換成 3 個人、6 個人。
clock|到了叫我|請他看著時鐘，長針走到 5 的時候告訴你，現在是幾點幾分。
capacity|這壺可以倒幾杯|拿水壺和杯子，先猜可以倒滿幾杯，再一起倒倒看。
weight|兩手當天平|左手拿蘋果、右手拿橘子，猜哪個重，再用料理秤看看。
g2-shape|找長方形|三分鐘內在家裡找到 5 個長方形、3 個圓形，邊找邊說各有幾個邊。
g2-calendar|還有幾天放假|看月曆數一數，到下一次放假還有幾天，是幾個星期又幾天。
g2-share|分點心|拿 12 塊餅乾，先問一人 3 塊可以給幾個人，再問 4 個人平分，一人幾塊。
g2-fraction|切吐司|把一片吐司切成一樣大的 4 塊，吃掉一塊，問他吃了幾分之幾，為什麼要切一樣大。
g3-number|讀出價錢|拿一張家電的傳單，請他把價錢讀出來，再從便宜排到貴。
g3-addsub|5000 元夠不夠|挑一樣三千多元的東西，問他付 5000 元要找多少，請他算給你看。
g3-millimeter|一本書有多厚|用尺量一本書的厚度，讀出幾公分幾毫米，再量一枚 10 元有多厚。
g3-times|買 6 盒要多少|拿一盒牛奶的價錢，問他買 6 盒多少錢，請他說說看怎麼拆開算。
g3-angle|剪刀張多大|把剪刀張開，再張大一點，問他哪一次的角比較大，再找找家裡的直角。
g3-area|數磁磚|選一小塊地，數數看鋪了幾塊磁磚，再和另一塊地比一比。
g3-divide|零錢分三份|拿 72 元零錢平分成 3 份，先分 10 元的，不夠分再換成 1 元。
g3-volume|一公升有多少|找一個 1 公升的牛奶盒，用 200 毫升的杯子倒水，數數看幾杯會滿。
g3-fractions|吃了幾分之幾條|拿一條有格子的巧克力，吃掉 2 格，請他說吃了幾分之幾條，還剩幾分之幾條。
g3-fraction-add|一起吃披薩|披薩切 8 片，把每個人吃的片數加起來，請他說一共吃了幾分之幾個。
g3-pattern|湯匙叉子排隊|用湯匙和叉子排出一直重複的順序，請他猜第 10 個是什麼，再換他出題考你。
g3-weight|猜猜幾公克|先猜一顆蘋果、一包麵多重，再放到料理秤上，看誰猜得近。
g3-decimal|手掌有多長|量一量手掌，把幾公分幾毫米改成「幾點幾公分」。
g3-circle|用線畫一個圓|把筆綁上 10 公分的線，按住另一頭畫一圈，問他半徑和直徑各是多少。
g3-twostep|一顆多少錢|拿一袋水果的價錢，先算一顆多少錢，再算買 5 顆要多少。
g3-time|煮飯要多久|記下電鍋按下去和跳起來的時間，請他算一共幾分鐘。
g3-table|做一張家人的表|問每個人這週運動幾次、看幾本書，請他整理成一張表。
g4-number|讀新聞裡的大數字|找一則有人口或金額的新聞，請他把那個數讀出來，再說裡面有幾個萬。
g4-times|一年喝幾瓶|家裡一天喝幾瓶牛奶？請他用直式算一年 365 天一共幾瓶。
g4-angle|門開了幾度|把門打開，先猜幾度，再把量角器放在地上量。
g4-divide|幾天看得完|拿一本三百多頁的書，一天看 24 頁，請他算要幾天、最後一天看幾頁。
g4-km|走一公里|用手機地圖找一個離家 1 公里的地方，一起走過去，看看要幾分鐘。
g4-triangle|三枝筆圍三角形|找三枝長短不同的筆圍成三角形，說說看是哪一種。把一枝換成很長的，還圍得起來嗎？
g4-decimal|跳遠比一比|在地上跳一下，量出幾公尺幾公分，寫成小數，全家輪流比。
g4-expr|看收據列算式|拿一張收據，請他把「3 杯飲料再加一個袋子」寫成一個算式。
g4-mixed|幾個又幾片|每個蘋果切 4 片，拿 7 片給他，請他用兩種寫法說這是幾個蘋果。
g4-charts|畫五天的氣溫|每天同一個時間記下氣溫，記五天，請他畫成折線圖。
g4-quad|找平行和垂直|在家裡找三組平行的線、三組垂直的線，門、窗、桌子都可以。
g4-rounding|先猜再結帳|買東西的時候，請他把每一樣看成幾十元，先猜一共多少，再看結帳的金額。
g4-pattern|桌子併起來坐幾人|用方形便利貼當桌子，一張坐 4 人。併 2 張、3 張各坐幾人？請他猜 10 張。
g4-decimal-times|3 瓶幾公升|拿一瓶 0.6 公升的水，問他 3 瓶、5 瓶各是幾公升。
g4-area|量書桌|量書桌的長和寬，算出繞一圈多長、桌面多大，問他這兩個有什麼不一樣。
g4-equal|摺紙看一樣大|一張紙對摺，塗一半；再對摺一次，問他塗色的是四分之幾，有沒有變大。
g4-time|電影幾點結束|查一部電影有多長，告訴他幾點開始，請他算幾點結束。
g4-cube|一樣多塊的房子|用一樣大的積木蓋一個房子，數出有幾塊，再用一樣多塊蓋一個不同樣子的。
g5-decimal|看油價|找一個有小數的油價或匯率，請他說出每一位各代表多少。
factors|36 顆豆子排隊|拿 36 顆豆子排成長方形，看看有幾種排法。每一種的長和寬，都是 36 的因數。
common-factors|剪一樣大的方塊|一張 24 乘 36 公分的紙，要剪成一樣大的正方形、不能剩，最大可以剪多大？
common-multiples|什麼時候一起拍手|你每 4 秒拍一下、他每 6 秒拍一下，看看第幾秒會一起拍。
g5-lcm|兩班公車什麼時候一起來|查兩班公車各幾分鐘一班，請他算下一次一起到是幾分鐘以後。
fractions|切法不一樣怎麼加|一個披薩切 6 片、一個切 8 片，各吃 1 片，請他算一共吃了幾分之幾個。
triangle|撕下三個角|剪一個三角形，把三個角撕下來拼在一起，看看會不會剛好變成一直線。
polygon|數招牌的邊|出門找交通標誌，數數看有幾個邊，算算看所有的角加起來幾度。
circle|一片披薩幾度|披薩切 8 片，請他算一片的角是幾度，再用量角器量量看。
symmetry|找對稱的東西|找一片葉子、一個字、一個商標，用鏡子立在中間，看看是不是線對稱。
arithmetic-lab|這週平均睡多久|記下五天的睡覺時間，請他算平均，再問他哪一天拉高了平均。
area|剪一剪、搬一搬|剪一張長方形的紙，從角落剪一塊三角形移到另一邊，問他面積有沒有變。
solids|拆開餅乾盒|把餅乾盒拆開攤平，數數看有幾個面、哪些一樣大，再摺回去。
sphere|切開一顆橘子|一刀切在正中間，一刀切在旁邊，看看哪個切面比較大，找出半徑。
g5-volume|量一個面紙盒|量面紙盒的長、寬、高，算出體積，再問他兩盒疊起來是多少。
g5-fraction-times|三分之二的一半|一條吐司留下三分之二，再切一半，請他說這是原來的幾分之幾。
g5-capacity|保鮮盒裝得下多少|量保鮮盒裡面的長、寬、高，算出容積是幾毫升，再用量杯倒水看準不準。
g5-decimal-times|1.5 公斤要多少錢|買水果的時候看一公斤多少錢，請他算 1.5 公斤要付多少。
g5-divide|一瓶分四杯|把 1.5 公升的飲料平分成 4 杯，先算一杯幾公升，再倒倒看。
g5-surface|包一個禮物|拿一個盒子，算算看至少要多大的包裝紙，再真的包包看。
g5-percent|打折省多少|看到打折的標籤，請他算打折後多少錢、省了百分之幾。
g5-time|做 4 次要多久|計時跳繩 50 下，請他算跳 4 次要幾分幾秒，再跳跳看準不準。
g5-bigunit|這座公園有多大|用手機地圖找附近的公園，查查看大約幾公頃，再想想可以放幾間教室。
g6-gcd|分裝糖果包|兩種糖果各 24 顆、36 顆，要分成一樣的糖果包、不能剩，最多分幾包？每包各幾顆？
g6-fraction|半杯可以舀幾次|用四分之一杯的量匙舀半杯水，數數看幾次，請他列成除法。
g6-relation|我們差幾歲|他 12 歲、15 歲、20 歲的時候，你幾歲？列成一張表，找出兩個數的關係。
g6-decimal-divide|一公升跑幾公里|看這次加了幾公升、跑了幾公里，請他算一公升可以跑多遠。
g6-ratio|調一壺檸檬水|檸檬汁和水用 1 比 5 調一杯，再請他算 1200 毫升各要多少。
g6-perimeter|輪子走一圈有多遠|量腳踏車輪子的直徑，算出一圈多長，再把車推一圈量量看。
g6-circle-area|哪一個披薩划算|找兩種大小的圓披薩和價錢，請他算每一平方公分多少錢，哪個划算。
g6-speed|我走得多快|量好 50 公尺，計時走過去，算出每秒幾公尺，再換成每小時幾公里。
g6-scale|用地圖量距離|在地圖上量量看，家到學校是幾公分，再用比例尺算出真的有多遠。
g6-calc|食譜變成一倍半|找一份食譜，請他把每一種材料改成 1.5 倍的份量。
g6-meet|什麼時候會碰面|你從巷子這頭走、他從那頭走，先算幾秒會碰面，再走走看。
g6-prism|一罐飲料有多少|量罐子的直徑和高，算出體積大約幾毫升，再看看罐子上寫多少。
g6-base|跟誰比|用全家的身高問他：爸爸是你的幾倍？你比爸爸少幾分之幾？先說清楚是跟誰比。
g6-solve|口袋裡的硬幣|告訴他：10 元和 5 元硬幣一共 12 枚，加起來 85 元，各有幾枚？請他說出怎麼想的。
g6-pie|零用錢的圓形圖|把上個月的零用錢分成幾類，算出百分率，畫成一個圓形圖。
shop|真的去一趟便利商店|出門買東西的時候，讓他找標價、看哪一種划算，再用零錢付錢。`;
  const HOME = {};
  for (const line of T.split("\n")) {
    const [id, t, how] = line.split("|");
    HOME[id] = { t, how };
  }
  L.GrowthHome = { HOME };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/growth.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 跨週的變化（家長專區，2026-12-30）：最近十二週，每個單元每一週答對幾成、卡住以後有沒有再試、以前答錯現在會了的字，
  // 和「這週可以陪他做的一件事」。全部從既有的紀錄算出來，只讀不寫；數學和國小教室的紀錄本來就留 120 天。
  const WEEKS = 12;
  const WEAK = 0.8; // 答對不到八成，算還可以再熟一點
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const back = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n);
  const sum = (list) => list.reduce((a, x) => a + x, 0);
  const SUBJECT = ["國語", "英語", "生活", "自然", "社會", "數學"];

  // 星期一開始的十二週，舊的在前面：{ key 星期一, days 七天, md "12/28", now 是不是這一週 }
  function weeksOf(now, n = WEEKS) {
    const mon = back(now, (now.getDay() + 6) % 7);
    return Array.from({ length: n }, (_, i) => {
      const a = back(mon, (n - 1 - i) * 7);
      return { key: dayKey(a), days: Array.from({ length: 7 }, (_, k) => dayKey(back(a, -k))), md: `${a.getMonth() + 1}/${a.getDate()}`, now: i === n - 1 };
    });
  }
  const logOf = (s, k, sid) => (obj(s[k]) && obj(s[k][sid]) && Array.isArray(s[k][sid].log) ? s[k][sid].log.filter((x) => obj(x) && typeof x.d === "string" && Number.isInteger(x.r) && Number.isInteger(x.n) && x.n > 0) : []);
  function info(kind, id) {
    if (kind === "math") {
      const u = L.MathLab ? L.MathLab.unitInfo(id) : { title: id, grade: 0 };
      return { title: u.title, grade: u.grade, subject: "數學", href: /^shop-g/.test(id) ? "#math/shop" : `#math/${id}` };
    }
    const u = L.Units ? L.Units.get(id) : null;
    return { title: u ? u.t : id, grade: u ? u.g : 0, subject: u ? L.Units.SUBJECTS[u.s].name : "", href: `#unit/${id}` };
  }

  function build(s, sid, now = new Date(), n = WEEKS) {
    const weeks = weeksOf(now, n), at = new Map();
    weeks.forEach((w, i) => w.days.forEach((d) => at.set(d, i)));
    const today = dayKey(now), blank = () => weeks.map(() => 0);
    const out = { weeks, active: blank(), fresh: blank(), rows: [], tries: null, words: { fixed: [], fixedN: 0, still: 0 }, one: null, total: { days: 0, units: 0, better: 0 } };
    if (!s || !Array.isArray(s.students) || !s.students.some((x) => x.id === sid)) return out;
    // 學了幾天、新學幾個字
    if (L.Profiles) for (const d of L.Profiles.activeDays(s, sid)) if (at.has(d) && d <= today) out.active[at.get(d)]++;
    const ln = L.Daily ? L.Daily.learner(s, sid) : null;
    if (ln) {
      // 每日新字：哪一週學的，現在還記得幾個（最近一次考答對）。還沒考過的另外數
      const cells = weeks.map(() => null), review = obj(ln.review) ? ln.review : {};
      for (const [k, x] of Object.entries(ln.seen || {})) {
        if (!obj(x) || x.known || !at.has(x.day)) continue;
        const i = at.get(x.day), c = cells[i] || (cells[i] = { r: 0, n: 0, tries: 1, untested: 0 }), rec = own(review, k) ? review[k] : null;
        out.fresh[i]++;
        c.n++;
        if (!rec || !(rec.seen > 0)) c.untested++;
        else if (rec.lastResult === true) c.r++;
      }
      if (cells.some(Boolean)) out.wordRow = { key: "word", id: "daily", kind: "word", title: "每日新字", subject: "英文單字", grade: 0, cells, tries: 0 };
    }
    // 每個單元、每一週：做了幾次、最好答對幾題
    const rows = new Map();
    for (const [kind, store] of [["math", "mathlab"], ["unit", "units"]])
      for (const x of logOf(s, store, sid)) {
        const i = at.get(x.d);
        if (i === undefined) continue;
        const key = kind + ":" + x.u, r = rows.get(key) || { key, id: x.u, kind, ...info(kind, x.u), cells: weeks.map(() => null), tries: 0, first: null, last: null };
        const c = r.cells[i] || (r.cells[i] = { r: 0, n: x.n, tries: 0 });
        c.tries++;
        if (x.r / x.n >= c.r / c.n) (c.r = x.r), (c.n = x.n);
        r.tries++;
        if (!r.first || x.d < r.first.d) r.first = { d: x.d, r: x.r, n: x.n };
        if (!r.last || x.d >= r.last.d) r.last = { d: x.d, r: x.r, n: x.n };
        rows.set(key, r);
      }
    out.rows = [...rows.values()].sort((a, b) => SUBJECT.indexOf(a.subject) - SUBJECT.indexOf(b.subject) || (a.last.d < b.last.d ? 1 : a.last.d > b.last.d ? -1 : 0) || (a.key < b.key ? -1 : 1));
    out.total = { days: sum(out.active), units: out.rows.length, better: out.rows.filter((r) => r.tries > 1 && r.last.r / r.last.n > r.first.r / r.first.n).length };
    // 卡住以後（js/pal.js 的 grow.days，2026-12-30 開始記）
    const days = L.Pal ? L.Pal.of(s, sid).days : {}, W = weeks.map(() => ({ w: 0, r: 0, f: 0, s: 0 }));
    let since = "";
    for (const [d, x] of Object.entries(days)) {
      if (!(x.w || x.r || x.s || x.f)) continue;
      if (!since || d < since) since = d;
      if (at.has(d)) for (const k of ["w", "r", "f", "s"]) W[at.get(d)][k] += x[k] || 0;
    }
    if (since) {
      const all = { w: 0, r: 0, f: 0, s: 0 };
      for (const x of W) for (const k of Object.keys(all)) all[k] += x[k];
      out.tries = { since, weeks: W, all };
    }
    // 以前答錯、現在記得的字；還在練的字
    const box = new Map(), see = (rec, entry) => {
      for (const [k, x] of Object.entries(obj(rec) ? rec : {})) {
        if (!obj(x) || !(x.wrong > 0)) continue;
        const p = box.get(k);
        if (!p || x.box > p.box) box.set(k, { k, box: x.box, wrong: Math.max(x.wrong, p ? p.wrong : 0), ok: x.lastResult !== false && x.box >= 3, last: x.last || "", entry: entry(k) || (p && p.entry) });
      }
    };
    if (ln) { const idx = L.Daily.index(s); see(ln.review, (k) => { const hit = idx.get(k); return hit ? hit.entry : null; }); }
    if (L.Vocab) { const bank = L.Vocab.bankIndex(s); see(L.Vocab.records(s, sid), (k) => { const hit = bank.get(k); return hit ? hit.entry : null; }); }
    const list = [...box.values()], fixed = list.filter((x) => x.ok).sort((a, b) => b.wrong - a.wrong || (a.last < b.last ? 1 : -1));
    out.words = { fixedN: fixed.length, still: list.length - fixed.length, fixed: fixed.slice(0, 12).map((x) => ({ word: x.entry ? x.entry.word : x.k.slice(2), zh: x.entry ? x.entry.zh || "" : "", wrong: x.wrong })) };
    out.one = one(s, sid, now, out);
    return out;
  }

  // ---------- 這週可以陪他做的一件事 ----------
  // 照順序看：這七天沒打開 → 最近答對不到八成的單元 → 常錯的字 → 以前答錯、今天可以再考的題目 → 都不錯就放下平板
  // 回傳 { kind, title, how, why, href, go（按鈕上的字） }
  function one(s, sid, now, all) {
    const st = s.students.find((x) => x.id === sid), kid = L.Profiles ? !L.Profiles.isAdult(st) : true;
    if (!kid) return null;
    const recent = L.Profiles ? L.Profiles.week(s, sid, now).filter((d) => d.on).length : 1, tot = L.Tots && L.Tots.isOn && L.Tots.isOn(s, sid);
    if (!recent) return { kind: "start", title: "今天先陪他做五分鐘", how: tot ? "打開大圖版，坐在旁邊，讓他點給你看、念給你聽。做完跟他擊掌。" : "打開「開始今天」，坐在旁邊，先做前五題就好。做完跟他擊掌。", why: "這七天還沒有打開來學。", href: "#home", go: "打開今天" };
    // 最近四週，最後一次答對不到八成的單元：先挑最不熟的，一樣就挑最近做的
    const edge = dayKey(back(now, 27));
    const weak = all.rows.filter((r) => r.last.d >= edge && r.last.r / r.last.n < WEAK).sort((a, b) => a.last.r / a.last.n - b.last.r / b.last.n || (a.last.d < b.last.d ? 1 : -1))[0];
    if (weak) {
      const best = weak.cells.filter(Boolean).reduce((a, c) => (c.r / c.n > a.r / a.n ? c : a)), why = `「${weak.title}」最近做了 ${weak.tries} 次，最好答對 ${best.r} / ${best.n} 題。`;
      if (weak.kind === "math") {
        const h = L.GrowthHome && (L.GrowthHome.HOME[weak.id] || (/^shop-g/.test(weak.id) && L.GrowthHome.HOME.shop));
        if (h) return { kind: "math", title: h.t, how: h.how, why, href: weak.href, go: "看看這個單元" };
      }
      const u = weak.kind === "unit" && L.Units ? L.Units.get(weak.id) : null;
      if (u && Array.isArray(u.y)) return { kind: "unit", title: "吃飯的時候問他一題", how: `問他：「${String(u.y[0]).replace(/[{}]/g, "")}」讓他說完，再告訴他：${String(u.y[2]).replace(/[{}]/g, "")}`, why, href: weak.href, go: "看看這個單元" };
    }
    // 大圖版：常聽錯的英文字
    if (tot) {
      const hard = L.Tots.week(s, sid, now).hard.slice(0, 3);
      if (hard.length) return { kind: "ear", title: "在家裡找找看", how: `找出${hard.map((w) => `${w.zh}（${w.en}）`).join("、")}，指著東西說一次英文，再換他說。`, why: `這${hard.length === 1 ? "個字" : `${"零一兩三"[hard.length]}個字`}他還常聽錯。`, href: "#tot/hear", go: "打開聽一聽" };
    }
    const tricky = L.WeekReport ? L.WeekReport.build(s, sid, now).tricky.filter((t) => t.still && t.wrong >= 2).slice(0, 3) : [];
    if (tricky.length >= 2) return { kind: "words", title: `${tricky.length === 3 ? "三" : "兩"}個字，今天各用一次`, how: `${tricky.map((t) => (t.zh ? `${t.word}（${t.zh}）` : t.word)).join("、")}。聊天的時候用英文說出來就好，不用考他。`, why: "這幾個字最近一直答錯。", href: "#vocab", go: "看看這些字" };
    const due = L.Units && L.Units.due ? L.Units.due(s, sid, now).length : 0;
    if (due >= 3) return { kind: "fix", title: "坐在旁邊，陪他做五題", how: "打開「再考一次」，都是他以前答錯的。答對了就問他：這次你是怎麼想到的？", why: `有 ${due} 題以前答錯的，今天可以再考。`, href: "#unit/daily", go: "打開再考一次" };
    const grade = tot ? 1 : (L.Units && L.Units.of(s, sid).g) || 3, x = L.Field ? L.Field.today(s, sid, grade, now)[0] : null;
    if (x) return { kind: "field", title: `一起做「${x.t}」`, how: x.go.join(""), why: "這幾週做過的都不錯，換一件放下平板的事。", href: `#field/${x.id}`, go: "看這個任務" };
    return null;
  }
  // 最上面那一句話
  function lead(q) {
    const t = q.total;
    if (!t.days && !t.units) return "還沒有紀錄。開始學以後，這裡會看得到每一週的變化。";
    const out = [`這十二週，有 ${t.days} 天打開來學`];
    if (t.units) out.push(`做過 ${t.units} 個單元`);
    if (t.better) out.push(`其中 ${t.better} 個後來答對得比第一次多`);
    return out.join("，") + "。";
  }
  L.Growth = { WEEKS, WEAK, SUBJECT, weeksOf, build, lead };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/growth-ui.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 家長專區的「這三個月」（2026-12-30）：一張跨週的圖、卡住以後有沒有再試、以前答錯現在記得的字、這週可以陪他做的一件事。
  // 數字在 js/growth.js 算好，這裡只負責畫。圖是真的表格：不用滑鼠、用念的也看得到每一格。
  const STEPS = ["不到四成", "四到六成", "六到八成", "八成以上", "全對"];
  const level = (c) => { const k = c.r / c.n; return k >= 1 ? 4 : k >= 0.8 ? 3 : k >= 0.6 ? 2 : k >= 0.4 ? 1 : 0; };
  const GRADE = ["", "一年級", "二年級", "三年級", "四年級", "五年級", "六年級"];
  const span = (w) => (w.now ? "這一週" : `${w.md} 那一週`);
  const MORE = 10; // 單元多的時候先放幾列
  const day = (d) => `${Number(d.slice(5, 7))} 月 ${Number(d.slice(8))} 日`;

  function oneHTML(q, name, d) {
    const x = q.one;
    if (!x) return "";
    return `<section class="gw-one" aria-labelledby="gw-one-h"><p class="gw-tag">這週可以陪${d.E(name)}做的一件事</p><h2 id="gw-one-h">${d.E(x.title)}</h2><p class="gw-how">${d.E(x.how)}</p><p class="gw-why">為什麼是這一件：${d.E(x.why)}</p><button type="button" class="button" data-go="${x.href}">${d.E(x.go)} ${d.icon("arrow")}</button></section>`;
  }
  // 直條：一週一根，數字寫在上面
  function bars(q, list, unit, top) {
    const m = top || Math.max(1, ...list);
    return q.weeks.map((w, i) => `<td class="gw-bar${w.now ? " is-now" : ""}"${list[i] ? ` tabindex="0" data-v="${list[i]} ${unit}" data-t="${span(w)}"` : ""}><span class="gw-col" style="--h:${(list[i] / m).toFixed(3)}"><b>${list[i] || ""}</b>${list[i] ? "<i></i>" : ""}</span></td>`).join("");
  }
  function cells(q, r, d) {
    return r.cells.map((c, i) => {
      const w = q.weeks[i];
      if (!c) return `<td${w.now ? ' class="is-now"' : ""}></td>`;
      const td = `<td${w.now ? ' class="is-now"' : ""}>`;
      if (r.kind === "word") {
        // 還沒考過的字不算不會：只看考過的裡面記得幾個；都還沒考，就寫還沒考
        const n = c.n - c.untested;
        if (!n) return `${td}<span class="gw-cell is-wait" tabindex="0" data-v="${c.n} 個字" data-t="${span(w)}新學的，還沒考過">還沒考</span></td>`;
        return `${td}<span class="gw-cell l${level({ r: c.r, n })}" tabindex="0" data-v="${c.r} / ${n}" data-t="${span(w)}新學了 ${c.n} 個字，考過 ${n} 個，記得 ${c.r} 個">${c.r}<small>/${n}</small></span></td>`;
      }
      return `${td}<span class="gw-cell l${level(c)}" tabindex="0" data-v="${c.r} / ${c.n}" data-t="${d.E(`${r.title}，${span(w)}，做了 ${c.tries} 次`)}">${c.r}<small>/${c.n}</small></span></td>`;
    }).join("");
  }
  function gridHTML(q, d) {
    const head = `<thead><tr><th scope="col"><span class="visually-hidden">項目</span></th>${q.weeks.map((w) => `<th scope="col"${w.now ? ' class="is-now"' : ""}>${w.now ? "這週" : w.md}</th>`).join("")}</tr></thead>`;
    const rows = [`<tr class="gw-days"><th scope="row"><b>打開來學</b><small>一週幾天</small></th>${bars(q, q.active, "天", 7)}</tr>`];
    if (q.fresh.some(Boolean)) rows.push(`<tr class="gw-days"><th scope="row"><b>新學的字</b><small>每日新字</small></th>${bars(q, q.fresh, "個字")}</tr>`);
    let subject = "", n = 0;
    const list = [...(q.wordRow ? [q.wordRow] : []), ...q.rows];
    for (const r of list) {
      if (r.subject !== subject) (subject = r.subject), rows.push(`<tr class="gw-group" data-g="${d.E(subject)}"><th scope="colgroup" colspan="${q.weeks.length + 1}"><span>${d.E(subject)}</span></th></tr>`);
      const more = r.kind !== "word" && ++n > MORE;
      const sub = r.kind === "word" ? "那一週學的，考過的記得幾個" : `${GRADE[r.grade] || ""}${r.tries > 1 ? `，第一次 ${r.first.r}/${r.first.n}，最近 ${r.last.r}/${r.last.n}` : "，做過一次"}`;
      rows.push(`<tr${more ? ' class="is-more" hidden' : ""} data-g="${d.E(subject)}"><th scope="row"><b>${d.E(r.title)}</b><small>${sub}</small></th>${cells(q, r, d)}</tr>`);
    }
    const hide = q.rows.length - MORE;
    return `<section class="card gw-card" aria-labelledby="gw-grid-h"><div class="gw-head"><h2 id="gw-grid-h">每一週，熟了幾成</h2>${list.length ? `<ul class="gw-legend" aria-label="顏色代表答對幾成">${STEPS.map((t, i) => `<li><i class="l${i}" aria-hidden="true"></i>${t}</li>`).join("")}</ul>` : ""}</div>
      <div class="gw-scroll" tabindex="0" role="region" aria-label="每一週的紀錄，可以左右捲動"><table class="gw">${head}<tbody>${rows.join("")}</tbody></table></div>
      ${list.length ? `<p class="gw-note">格子裡是那一週最好的一次。空白是那一週沒有做。</p>` : `<p class="gw-note">做過數學實驗室的小挑戰或國小教室的單元，這裡就會多一列。</p>`}
      ${hide > 0 ? `<button type="button" class="secondary" data-more>再看 ${hide} 個單元</button>` : ""}<div class="gw-tip" hidden><b></b><span></span></div></section>`;
  }
  function triesHTML(q, name, d) {
    const t = q.tries, E = d.E;
    if (!t) return `<section class="card gw-card" aria-labelledby="gw-try-h"><h2 id="gw-try-h">卡住以後，有沒有再試</h2><p class="gw-note">2026 年 12 月 30 日的版本開始記。${E(name)}下次答錯、再試一次，這裡就看得到。</p></section>`;
    const a = t.all, rows = q.weeks.map((w, i) => ({ w, x: t.weeks[i] })).filter(({ x }) => x.w || x.r || x.f || x.s).reverse(), top = Math.max(1, ...rows.map(({ x }) => Math.max(x.w, x.r)));
    const line = [a.w ? `第一次答錯 ${a.w} 題，當天再試就答對的有 ${Math.min(a.r, a.w)} 題` : "", a.f ? `以前答錯、隔幾天再考答對了 ${a.f} 題` : "", a.s ? `有 ${a.s} 題是用「先想一小步」走過的` : ""].filter(Boolean).join("。");
    return `<section class="card gw-card" aria-labelledby="gw-try-h"><h2 id="gw-try-h">卡住以後，有沒有再試</h2><p class="gw-lead">${line}。</p>
      <div class="gw-scroll"><table class="gw-try"><thead><tr><th scope="col">哪一週</th><th scope="col">答錯以後，當天改對</th><th scope="col">以前答錯，後來答對</th><th scope="col">先想一小步</th></tr></thead><tbody>${rows
        .map(({ w, x }) => { const n = Math.max(x.w, x.r), r = Math.min(x.r, n); return `<tr><th scope="row">${w.now ? "這週" : w.md}</th><td>${n ? `<span class="gw-meter" style="--w:${(n / top).toFixed(3)};--f:${((r / n) * 100).toFixed(1)}%" aria-hidden="true"><i></i></span><b>${r}<small> / ${n} 題</small></b>` : "<small>沒有答錯</small>"}</td><td><b>${x.f}<small> 題</small></b></td><td><b>${x.s}<small> 題</small></b></td></tr>`; })
        .join("")}</tbody></table></div><p class="gw-note">從 ${day(t.since)}開始記，包含數學小挑戰、單字和國小教室。</p></section>`;
  }
  function wordsHTML(q, d) {
    const w = q.words, E = d.E;
    if (!w.fixedN && !w.still) return "";
    return `<section class="card gw-card" aria-labelledby="gw-word-h"><h2 id="gw-word-h">以前答錯的字，現在呢</h2><p class="gw-lead">${w.fixedN ? `${w.fixedN} 個字以前答錯過，現在隔幾天考都記得。` : ""}${w.still ? `還有 ${w.still} 個正在練。` : ""}</p>${
      w.fixed.length ? `<ul class="gw-words">${w.fixed.map((x) => `<li><b lang="en">${E(x.word)}</b>${x.zh ? `<span>${E(x.zh)}</span>` : ""}<small>答錯過 ${x.wrong} 次</small></li>`).join("")}</ul>` : ""}</section>`;
  }
  const html = (q, name, d) => `<div class="stack gw-page">${oneHTML(q, name, d)}${gridHTML(q, d)}${triesHTML(q, name, d)}${wordsHTML(q, d)}</div>`;

  function bind(root, d) {
    root.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => d.go(b.dataset.go)));
    const more = root.querySelector("[data-more]");
    if (more) more.onclick = () => { root.querySelectorAll("tr.is-more").forEach((x) => (x.hidden = false)); more.remove(); };
    // 先看到最近幾週（手機放不下全部）
    const box = root.querySelector(".gw-scroll");
    if (box) box.scrollLeft = box.scrollWidth;
    // 移到格子上：這一格是什麼
    const tip = root.querySelector(".gw-tip"), card = tip && tip.closest(".gw-card");
    if (!tip) return;
    let on = null;
    const hide = () => { tip.hidden = true; if (on) on.classList.remove("is-on"); on = null; };
    const show = (x) => {
      if (on === x) return;
      hide();
      on = x;
      x.classList.add("is-on");
      tip.firstElementChild.textContent = x.dataset.v;
      tip.lastElementChild.textContent = x.dataset.t;
      tip.hidden = false;
      const a = x.getBoundingClientRect(), b = card.getBoundingClientRect(), w = tip.offsetWidth;
      tip.style.left = Math.max(8, Math.min(b.width - w - 8, a.left - b.left + a.width / 2 - w / 2)) + "px";
      tip.style.top = a.top - b.top - tip.offsetHeight - 9 + "px";
    };
    const hit = (e) => { const x = e.target.closest && e.target.closest("[data-v]"); x ? show(x) : hide(); };
    card.addEventListener("pointerover", hit);
    card.addEventListener("pointerleave", hide);
    card.addEventListener("focusin", hit);
    card.addEventListener("focusout", hide);
    if (box) box.addEventListener("scroll", hide, { passive: true });
    card.addEventListener("keydown", (e) => e.key === "Escape" && hide());
  }
  L.GrowthUI = { html, bind, level, STEPS };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/sure.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 先選，再確定（2026-12-30）：一、二年級的孩子常常手指碰到就算答了，或還沒看完選項就按下去。
  // 第一下：把選項拿起來，念給他聽；想聽別的就點別的。按「就選這個」，或再點一次同一個，才算作答。
  // 用在國小教室的考題和複習、教說說、故事的問題、小鎮的考我一題。
  // 平常一、二年級的內容會開著，其他年級關著；孩子或家長按過開關，就照他選的（記在這台裝置，每個孩子各記各的，js/read.js）。
  const pref = () => (L.Read && L.Read.pref ? L.Read.pref().sure : undefined);
  const on = () => { const v = pref(); return typeof v === "boolean" ? v : Boolean(L.Read && L.Read.young && L.Read.young()); };
  const set = (v) => L.Read && L.Read.setPref && L.Read.setPref({ sure: Boolean(v) });
  L.Sure = { on, set, GAP: 420 };
  if (typeof document === "undefined") return;

  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 12.800l5 5L19.500 6.500" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const EAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"/></svg>';

  // btns：選項按鈕；o.list：選項外面那一層（下面放「就選這個」）；o.commit(i, 按鈕)：真的作答；
  // o.say(i)：念什麼（空的就不念），或 o.speak(i)：自己念；o.keep：答錯可以再選一次的地方；o.label：確定的按鈕上寫什麼
  // 回傳 { bar, off }。沒開的時候，點一下就作答，和以前一樣
  function wire(btns, o) {
    if (!on()) {
      btns.forEach((b, i) => (b.onclick = () => o.commit(i, b)));
      return { bar: null, off() {} };
    }
    let at = -1,
      when = 0,
      shut = false;
    const bar = document.createElement("div");
    bar.className = "sure" + (o.cls ? " " + o.cls : "");
    bar.innerHTML = `<p class="sure-tip no-read">${EAR}<span>點一個，聽聽看</span></p><button type="button" class="button sure-go" hidden>${CHECK}<span>${o.label || "就選這個"}</span></button>`;
    o.list.after(bar);
    const go = bar.querySelector(".sure-go"),
      tip = bar.querySelector(".sure-tip");
    const paint = () => {
      btns.forEach((b, i) => {
        b.classList.toggle("is-picked", i === at);
        b.setAttribute("aria-pressed", String(i === at));
      });
      go.hidden = at < 0;
      tip.hidden = at >= 0;
      bar.classList.toggle("has-pick", at >= 0);
    };
    const off = () => {
      shut = true;
      bar.remove();
      btns.forEach((b) => {
        b.classList.remove("is-picked");
        b.removeAttribute("aria-pressed");
      });
    };
    const commit = () => {
      if (shut || at < 0) return;
      const i = at;
      if (L.Read && L.Read.stop) L.Read.stop();
      if (o.keep) { // 回到還沒選的樣子，等他再選一次
        at = -1;
        bar.classList.add("is-tried");
        paint();
      } else off();
      o.commit(i, btns[i]);
    };
    btns.forEach((b, i) => (b.onclick = () => {
      if (shut || b.disabled) return;
      const t = Date.now();
      if (at === i) return void (t - when > L.Sure.GAP && commit()); // 連點兩下不算「確定」
      at = i;
      when = t;
      if (L.Sfx && L.Sfx.play) L.Sfx.play("tap");
      paint();
      bar.classList.remove("is-new");
      void bar.offsetWidth;
      bar.classList.add("is-new");
      if (o.speak) o.speak(i);
      const text = o.say ? o.say(i) : "";
      if (text && L.Read && L.Read.talk && "speechSynthesis" in g) L.Read.talk(text);
      bar.scrollIntoView({ block: "nearest", behavior: g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }));
    go.onclick = commit;
    paint();
    return { bar, off };
  }
  // 開關：放在題目上面那一行的右邊
  const toggle = () => `<button type="button" class="sure-set no-read no-zy" role="switch" aria-checked="${on()}"><i></i><span>先選再確定</span></button>`;
  Object.assign(L.Sure, { wire, toggle });
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/music.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 音樂課（2026-12-31）：紀錄、要用才載入的程式、學校裡的那間音樂教室。
  // 歌、排譜、聲音、樂器、畫面都在 js/music/，走進音樂教室才載入（安裝時就存好，離線也能用）。
  //
  // state.music[學生 id] = {
  //   s:    { star: [15, 3, 4, 92, "2026-12-31"] }   每首歌：鋼琴會了哪幾句、空靈鼓會了哪幾句（第 1 句是 1、第 2 句是 2、第 3 句是 4……加起來）、整首彈完幾次、跟著拍子最好幾分、最後一次哪一天
  //   r:    { t60: [5, 1] }                          認音：t 高音譜表、b 低音譜表、j 簡譜、e 用聽的，加上哪個音；認對幾次、認錯幾次
  //   my:   [{ id, n: "名字", g: "a,,c,ce", at, x: 1 }]   自己打洞作的曲（一格是半拍，字母是第幾個音，x 是丟掉了）
  //   o:    { i: "piano", d: "11", k: 60, f: 0, … , at }   設定：用哪一種樂器、家裡的鼓幾個音、鼓上的 1 是哪個音、左右對調……
  //   days: { "2026-12-31": [600, 2] }               那天練了幾秒、整首彈完幾次
  // }
  const DAYS = 400,
    MINE = 30, // 自己作的曲最多幾首
    STEPS = 64,
    NAME = 14;
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isDay = (k) => typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k) && dayKey(new Date(...k.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0)))) === k;
  const bits = (n) => { let k = 0; for (let x = n; x; x &= x - 1) k++; return k; };
  const DRUMS = ["8", "8p", "11", "13", "14", "15"];
  // 設定可以是什麼（別的都不收）
  const OPTS = {
    i: (v) => v === "piano" || v === "drum",
    d: (v) => DRUMS.includes(v),
    k: (v) => int(v, 48, 84), // 鼓上的 1 是哪個音（midi）
    f: (v) => v === 0 || v === 1, // 左右對調
    c: (v) => int(v, 0, 5), // 鼓的顏色
    h: (v) => ["r", "l", "b"].includes(v), // 練哪隻手
    l: (v) => ["one", "chord", "roll", "own"].includes(v), // 左手彈什麼
    v: (v) => ["staff", "jian", "roll"].includes(v), // 看五線譜、簡譜、紙捲
    u: (v) => ["", "sol", "abc", "num", "words"].includes(v), // 音符下面寫什麼
    p: (v) => ["", "key", "all"].includes(v), // 指法：不要、重要的、全部
    n: (v) => ["", "sol", "abc"].includes(v), // 琴鍵上寫什麼
    s: (v) => [0.5, 0.75, 1].includes(v), // 速度
    a: (v) => v === 0 || v === 1, // 和弦的名字
    z: (v) => int(v, 0, 2), // 譜多大
  };
  const DEFAULT = { i: "piano", d: "11", k: 60, f: 0, c: 0, h: "r", l: "one", v: "staff", u: "sol", p: "key", n: "sol", s: 0.75, a: 0, z: 1 };

  // ---------- 讀 ----------
  const raw = (s, sid) => (s && obj(s.music) && own(s.music, sid) && obj(s.music[sid]) ? s.music[sid] : null);
  function of(s, sid) {
    const r = raw(s, sid) || {};
    return { s: obj(r.s) ? r.s : {}, r: obj(r.r) ? r.r : {}, my: Array.isArray(r.my) ? r.my.filter((x) => !x.x) : [], o: { ...DEFAULT, ...(obj(r.o) ? r.o : {}) }, days: obj(r.days) ? r.days : {} };
  }
  const song = (s, sid, id) => { const x = of(s, sid).s[id]; return x ? { p: x[0], d: x[1], n: x[2], b: x[3], at: x[4] } : { p: 0, d: 0, n: 0, b: 0, at: "" }; };
  // 一共會了幾句（紙夥伴用）
  const phrases = (s, sid) => Object.values(of(s, sid).s).reduce((a, x) => a + bits(x[0]) + bits(x[1]), 0);

  // ---------- 寫 ----------
  function store(s, sid) {
    if (!s || !Array.isArray(s.students) || !s.students.some((x) => x.id === sid)) throw Error("找不到這個學生");
    if (!obj(s.music)) s.music = {};
    if (!own(s.music, sid) || !obj(s.music[sid])) s.music[sid] = {};
    return s.music[sid];
  }
  function day(r, now) {
    const k = dayKey(now);
    if (!obj(r.days)) r.days = {};
    if (!own(r.days, k)) r.days[k] = [0, 0];
    const keys = Object.keys(r.days);
    if (keys.length > DAYS) for (const x of keys.sort().slice(0, keys.length - DAYS)) delete r.days[x];
    return r.days[k];
  }
  // 學會了幾句、彈完整首、跟著拍子幾分。回傳 { fresh 這次新學會哪幾句, first 第一次整首都會 }
  function learn(s, sid, { id, inst = "piano", got = [], total = 1, whole = false, pct = 0 }, now = new Date()) {
    if (typeof id !== "string" || !/^[a-z0-9-]{2,24}$/.test(id)) throw Error("沒有這首歌");
    const r = store(s, sid);
    if (!obj(r.s)) r.s = {};
    const x = own(r.s, id) ? r.s[id] : (r.s[id] = [0, 0, 0, 0, ""]), k = inst === "drum" ? 1 : 0, all = Math.pow(2, total) - 1, was = x[k];
    for (const i of got) if (int(i, 0, 14) && i < total) x[k] |= 1 << i;
    const fresh = Array.from({ length: total }, (_, i) => i).filter((i) => x[k] & (1 << i) && !(was & (1 << i)));
    if (whole) { x[2] = Math.min(9999, x[2] + 1); const d = day(r, now); d[1] = Math.min(999, d[1] + 1); }
    if (int(pct, 1, 100)) x[3] = Math.max(x[3], pct);
    x[4] = dayKey(now);
    return { fresh, first: was !== all && x[k] === all };
  }
  function read(s, sid, key, ok) {
    if (!/^[tbje]-?\d{1,3}$/.test(key)) throw Error("沒有這個音");
    const r = store(s, sid);
    if (!obj(r.r)) r.r = {};
    const x = own(r.r, key) ? r.r[key] : (r.r[key] = [0, 0]);
    x[ok ? 0 : 1] = Math.min(9999, x[ok ? 0 : 1] + 1);
  }
  function setOpt(s, sid, patch, now = new Date()) {
    const r = store(s, sid), o = { ...(obj(r.o) ? r.o : {}) };
    for (const [k, v] of Object.entries(patch)) if (OPTS[k] && OPTS[k](v)) o[k] = v;
    o.at = now.toISOString();
    r.o = o;
    return { ...DEFAULT, ...o };
  }
  function time(s, sid, secs, now = new Date()) {
    if (!(secs >= 1)) return;
    const d = day(store(s, sid), now);
    d[0] = Math.min(86400, d[0] + Math.round(secs));
    if (d[0] >= 60 && L.Profiles) L.Profiles.markActive(s, sid, now); // 練了一分鐘，今天就算有學習
  }
  const clip = (t) => Array.from(String(t || "").normalize("NFC").replace(/\s+/g, " ").trim()).slice(0, NAME).join("");
  const isGrid = (t) => typeof t === "string" && t.length <= 400 && /^[a-o]{0,3}(,[a-o]{0,3})*$/.test(t) && t.split(",").length <= STEPS;
  // 自己作的曲：有 id 就改那一首，沒有就新的一首。回傳 id
  function keep(s, sid, { id, n, g: grid }, now = new Date()) {
    if (!isGrid(grid)) throw Error("這條紙捲的格式不對");
    const r = store(s, sid);
    if (!Array.isArray(r.my)) r.my = [];
    let x = id ? r.my.find((q) => q.id === id) : null;
    if (!x) {
      if (r.my.filter((q) => !q.x).length >= MINE) throw Error(`最多放 ${MINE} 首，先丟掉幾首舊的`);
      x = { id: "my-" + now.getTime().toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, "0"), n: "", g: "", at: "" };
      r.my.push(x);
    }
    delete x.x;
    Object.assign(x, { n: clip(n) || "我的歌", g: grid, at: now.toISOString() });
    return x.id;
  }
  function drop(s, sid, id, now = new Date()) {
    const r = store(s, sid), x = Array.isArray(r.my) && r.my.find((q) => q.id === id);
    if (x) Object.assign(x, { x: 1, g: "", at: now.toISOString() });
    // 丟掉很久的就不用再記著
    if (Array.isArray(r.my)) r.my = r.my.filter((q) => !q.x || now.getTime() - Date.parse(q.at) < 180 * 864e5);
  }

  // ---------- 給家長、首頁看的 ----------
  // names：{ 歌的 id: { n 名字, k 幾句 } }（js/music/songs.js 沒有載入的時候，用下面這份小的）
  function look(s, sid, now = new Date(), span = 7) {
    const r = of(s, sid), from = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - span + 1)), days = Object.entries(r.days).filter(([k]) => k >= from && k <= dayKey(now));
    const list = Object.entries(r.s).map(([id, x]) => ({ id, n: (NAMES[id] || ["自己作的曲", 1])[0], p: x[0], d: x[1], times: x[2], best: x[3], at: x[4], k: NAMES[id] ? NAMES[id][1] : 0, full: NAMES[id] ? [x[0], x[1]].some((b) => bits(b) >= NAMES[id][1]) : false }));
    return { mins: Math.round(days.reduce((a, [, d]) => a + d[0], 0) / 60), times: days.reduce((a, [, d]) => a + d[1], 0), days: days.length, recent: list.filter((x) => x.at >= from).sort((a, b) => (a.at < b.at ? 1 : -1)), can: list.filter((x) => x.full), all: list, mine: r.my.length };
  }
  // 歌名和有幾句：首頁、週報用得到，不用為了幾個字載入整份歌（tests/music.test.cjs 會和 js/music/songs.js 比對）
  const NAMES = /* names */ {"bell":["上課鐘聲",4],"buns":["熱十字麵包",2],"lamb":["瑪莉有隻小綿羊",2],"cuckoo":["布穀",3],"saints":["聖者的行進",4],"bee":["小蜜蜂",4],"joy":["歡樂頌",4],"moon":["月光下",4],"star":["小星星",3],"tiger":["兩隻老虎",4],"bridge":["倫敦鐵橋",2],"farm":["王老先生有塊地",4],"same":["當我們同在一起",4],"row":["划小船",2],"oldman":["一位老先生",2],"birthday":["生日快樂",4],"spring":["春神來了",3],"longago":["往事難忘",4],"susanna":["噢！蘇珊娜",4],"yankee":["洋基歌",4],"weasel":["砰！黃鼠狼跑了",2],"newyear":["新年好",2],"jingle":["聖誕鈴聲",4],"reindeer":["屋頂上的馴鹿",4],"nicholas":["快樂的聖誕老公公",4],"tannenbaum":["聖誕樹",3],"deck":["佈置聖誕節",4],"silent":["平安夜",6],"world":["普世歡騰",5],"farewell":["送別",4],"largo":["念故鄉",3],"auld":["驪歌",4],"dragonfly":["紅蜻蜓",2],"jasmine":["茉莉花",4],"sakura":["櫻花",4],"grace":["奇異恩典",4],"lullaby":["搖籃曲",4],"surprise":["驚愕交響曲",4],"canon":["卡農",4],"sleeves":["綠袖子",4],"hero":["頒獎音樂",2],"minuet":["G 大調小步舞曲",4],"elise":["給愛麗絲",5],"breath":["呼吸",4],"rain":["雨滴",4],"firefly":["螢火蟲",4],"ripple":["水波",4],"stars":["星空",4]} /* names */;

  // 學校的門口（js/school-ui.js）：鋼琴上的紙捲畫的是〈小星星〉第一句，[左右, 高低] 都是 0–1
  const DOOR = [[0, 0], [0.06, 0], [0.13, 0.78], [0.19, 0.78], [0.25, 1], [0.31, 1], [0.38, 0.78], [0.5, 0.56], [0.56, 0.56], [0.63, 0.44], [0.69, 0.44], [0.75, 0.22], [0.81, 0.22], [0.88, 0]];
  // 學到一半的那一首（最近的）：{ id, n 名字, got 會了多少 0–1 }，沒有就是 null
  function half(s, sid) {
    const r = of(s, sid), k = r.o.i === "drum" ? 1 : 0;
    const x = Object.entries(r.s).filter(([id, q]) => NAMES[id] && q[k] && bits(q[k]) < NAMES[id][1]).sort((a, b) => (a[1][4] < b[1][4] ? 1 : -1))[0];
    return x ? { id: x[0], n: NAMES[x[0]][0], got: bits(x[1][k]) / NAMES[x[0]][1] } : null;
  }

  // ---------- 檢查 ----------
  function validateStore(v, students) {
    const bad = (m) => { throw Error("資料備份無效：音樂課紀錄" + m); };
    if (!obj(v)) bad("格式");
    for (const [sid, r] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!obj(r)) bad("格式");
      for (const k of Object.keys(r)) if (!["s", "r", "my", "o", "days"].includes(k)) bad("格式");
      if (r.s !== undefined) { if (!obj(r.s) || Object.keys(r.s).length > 400) bad("歌"); for (const [id, x] of Object.entries(r.s)) if (!/^[a-z0-9-]{2,24}$/.test(id) || !Array.isArray(x) || x.length !== 5 || !int(x[0], 0, 32767) || !int(x[1], 0, 32767) || !int(x[2], 0, 9999) || !int(x[3], 0, 100) || !(x[4] === "" || isDay(x[4]))) bad("歌"); }
      if (r.r !== undefined) { if (!obj(r.r) || Object.keys(r.r).length > 400) bad("認音"); for (const [k, x] of Object.entries(r.r)) if (!/^[tbje]-?\d{1,3}$/.test(k) || !Array.isArray(x) || x.length !== 2 || !x.every((n) => int(n, 0, 9999))) bad("認音"); }
      if (r.my !== undefined) { if (!Array.isArray(r.my) || r.my.length > 400) bad("自己的曲子"); const ids = new Set(); for (const x of r.my) { if (!obj(x) || Object.keys(x).some((k) => !["id", "n", "g", "at", "x"].includes(k)) || typeof x.id !== "string" || !/^my-[a-z0-9]{4,20}$/.test(x.id) || ids.has(x.id) || typeof x.n !== "string" || Array.from(x.n).length > NAME || !(x.x === 1 ? x.g === "" : x.x === undefined && isGrid(x.g)) || typeof x.at !== "string" || !Number.isFinite(Date.parse(x.at))) bad("自己的曲子"); ids.add(x.id); } }
      if (r.o !== undefined) { if (!obj(r.o)) bad("設定"); for (const [k, x] of Object.entries(r.o)) if (k === "at" ? typeof x !== "string" || !Number.isFinite(Date.parse(x)) : !OPTS[k] || !OPTS[k](x)) bad("設定"); }
      if (r.days !== undefined) { if (!obj(r.days) || Object.keys(r.days).length > DAYS + 40) bad("日子"); for (const [k, d] of Object.entries(r.days)) if (!isDay(k) || !Array.isArray(d) || d.length !== 2 || !int(d[0], 0, 86400) || !int(d[1], 0, 999)) bad("日子"); }
    }
    return true;
  }

  // ---------- 要用才載入 ----------
  const FILES = ["songs", "theory", "glyphs", "score", "play", "sound-map", "sound", "flat", "ear", "kit", "tell", "shelf", "read-ui", "punch-ui", "song-ui", "tot", "ui"];
  let loading = null;
  const ready = () => Boolean(L.MusicUI);
  function load() {
    if (ready()) return Promise.resolve(true);
    if (typeof document === "undefined") return Promise.resolve(false);
    // js/music/ 的每個檔接成一個（node tools/build.cjs，只接這個是 --music）
    if (!loading)
      loading = new Promise((ok, no) => { const x = document.createElement("script"); x.src = "js/music/all.js"; x.onload = ok; x.onerror = () => (x.remove(), no(Error("沒有載到音樂教室"))); document.head.append(x); })
        .then(ready)
        .catch(() => ((loading = null), false));
    return loading;
  }

  L.Music = { DEFAULT, DRUMS, DAYS, MINE, STEPS, FILES, NAMES, of, song, phrases, bits, learn, read, setOpt, time, keep, drop, look, half, DOOR, clip, isGrid, dayKey, validateStore, load, ready };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/bag.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 學校教材（2027-01-01）：紀錄、要用才載入的程式、這台裝置上有哪幾包教材、今天的功課。
  // 教材包（課文、生字、詞語、重點、題目、照片）不在網站裡：家長放進來，存在這台裝置（js/bag/store.js），
  // 用家裡的自動同步傳到別台。畫面、出題、考卷都在 js/bag/，走進來才載入（安裝時就存好，離線也能用）。
  //
  // state.bag[學生 id] = {
  //   p: { 教材包 id: {
  //     n: "國語 二上 期末考",                     名字（週報用）
  //     x: ["2027-01-15", "2027-01-01T…"],         哪一天考試、什麼時候改的
  //     l: { "7": [2, 100, 5, 92, 1, "2027-01-01"] }   每一課：課文讀過幾次、詞語最好幾分、重點做完哪幾個（第 1 個是 1、第 2 個是 2、第 3 個是 4……加起來）、測一測最好幾分、測過幾次、最後一次哪一天
  //     e: [["2027-01-05T…", 1, 0, 88, 31, 1]]     模擬考：什麼時候、第幾回、0 整張 1 半張、幾分、寫了幾分鐘、錯的都訂正了沒
  //     q: { "7h衣": [1, 0, "2027-01-01"] } } },   做錯過的題目：錯幾次、後來連對幾次（兩天都對就會了）、最後一次哪一天
  //   days: { "2027-01-01": [600, 18, 20, ["7r", "7c"]] }   那天做了幾秒、對幾題、一共幾題、做完哪幾樣（課＋r 讀 c 生字 w 詞語 f 重點 q 測；w 訂正、e 模擬考）
  // }
  const KEY = "learning-studio-lite-v2:bag",
    DAYS = 400,
    EXAMS = 60,
    WRONG = 600,
    PASS = 80;
  const PART = { r: "讀課文", c: "生字", w: "詞語", f: "重點", q: "測一測" };
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isDay = (k) => typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k) && dayKey(new Date(...k.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0)))) === k;
  const dayNo = (k) => { const [y, m, d] = k.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const bits = (n) => { let k = 0; for (let x = n; x; x &= x - 1) k++; return k; };
  const PID = /^[a-z0-9][a-z0-9-]{2,39}$/,
    LID = /^[0-9a-z]{1,6}$/,
    QID = /^[0-9a-z]{1,16}[\u3400-\u9fff]?$/,
    TASK = /^(?:[0-9a-z]{1,6}[rcwfq]|w|e)$/;

  // ---------- 讀 ----------
  const raw = (s, sid) => (s && obj(s.bag) && own(s.bag, sid) && obj(s.bag[sid]) ? s.bag[sid] : null);
  const blank = () => ({ n: "", x: ["", ""], l: {}, e: [], q: {} });
  function of(s, sid, pid) {
    const r = raw(s, sid), p = r && obj(r.p) && own(r.p, pid) && obj(r.p[pid]) ? r.p[pid] : null;
    return p ? { n: p.n || "", x: Array.isArray(p.x) ? p.x : ["", ""], l: obj(p.l) ? p.l : {}, e: Array.isArray(p.e) ? p.e : [], q: obj(p.q) ? p.q : {} } : blank();
  }
  const days = (s, sid) => { const r = raw(s, sid); return r && obj(r.days) ? r.days : {}; };
  const lessonOf = (s, sid, pid, lid) => { const x = of(s, sid, pid).l[lid]; return x ? { read: x[0], word: x[1], focus: x[2], quiz: x[3], times: x[4], at: x[5] } : { read: 0, word: 0, focus: 0, quiz: 0, times: 0, at: "" }; };

  // ---------- 寫 ----------
  function store(s, sid, pid, name = "") {
    if (!s || !Array.isArray(s.students) || !s.students.some((x) => x.id === sid)) throw Error("找不到這個學生");
    if (!obj(s.bag)) s.bag = {};
    if (!own(s.bag, sid) || !obj(s.bag[sid])) s.bag[sid] = {};
    const r = s.bag[sid];
    if (pid === undefined) return r;
    if (!PID.test(pid)) throw Error("沒有這包教材");
    if (!obj(r.p)) r.p = {};
    if (!own(r.p, pid) || !obj(r.p[pid])) r.p[pid] = {};
    const p = r.p[pid];
    if (name) p.n = Array.from(name).slice(0, 40).join("");
    return p;
  }
  function day(s, sid, now) {
    const r = store(s, sid), k = dayKey(now);
    if (!obj(r.days)) r.days = {};
    if (!own(r.days, k)) r.days[k] = [0, 0, 0, []];
    const keys = Object.keys(r.days);
    if (keys.length > DAYS) for (const x of keys.sort().slice(0, keys.length - DAYS)) delete r.days[x];
    return r.days[k];
  }
  const active = (s, sid, now) => L.Profiles && L.Profiles.markActive && L.Profiles.markActive(s, sid, now);
  // 做完一樣：今天的聯絡簿打勾
  function tick(s, sid, task, now = new Date()) {
    if (!TASK.test(task)) throw Error("沒有這樣功課");
    const d = day(s, sid, now);
    if (!d[3].includes(task) && d[3].length < 60) d[3].push(task);
    active(s, sid, now);
  }
  // 一課的一部分做完了。part：r 讀完一次；w 詞語幾分；f 重點第幾個；q 測一測幾分；c 生字（會不會寫記在寫字的紀錄裡，這裡只打勾）
  function did(s, sid, pack, lid, part, v = 0, now = new Date()) {
    if (!LID.test(lid) || !PART[part]) throw Error("沒有這一課");
    const p = store(s, sid, pack.id, pack.name);
    if (!obj(p.l)) p.l = {};
    const x = own(p.l, lid) ? p.l[lid] : (p.l[lid] = [0, 0, 0, 0, 0, ""]), was = x.slice();
    if (part === "r") x[0] = Math.min(999, x[0] + 1);
    if (part === "w" && int(v, 0, 100)) x[1] = Math.max(x[1], v);
    if (part === "f" && int(v, 0, 9)) x[2] |= 1 << v;
    if (part === "q" && int(v, 0, 100)) { x[3] = Math.max(x[3], v); x[4] = Math.min(999, x[4] + 1); }
    x[5] = dayKey(now);
    const full = part === "f" ? bits(x[2]) >= (pack.focus || 1) : part === "w" || part === "q" ? v >= PASS : true;
    if (full) tick(s, sid, lid + part, now);
    else active(s, sid, now);
    return { first: part === "q" ? was[3] < PASS && x[3] >= PASS : part === "w" ? was[1] < PASS && x[1] >= PASS : part === "r" ? !was[0] : !(was[2] & (1 << v)), best: x };
  }
  // 答一題。錯的記下來；以前錯的，兩天都答對就算會了。回傳 { was 以前錯過, fixed 這次會了 }
  function answer(s, sid, pack, qid, ok, now = new Date()) {
    if (!QID.test(qid)) throw Error("沒有這一題");
    const p = store(s, sid, pack.id, pack.name), d = day(s, sid, now), k = dayKey(now);
    d[2] = Math.min(9999, d[2] + 1);
    if (ok) d[1] = Math.min(9999, d[1] + 1);
    if (!obj(p.q)) p.q = {};
    const old = own(p.q, qid) ? p.q[qid] : null;
    active(s, sid, now);
    if (!ok) {
      p.q[qid] = [Math.min(99, (old ? old[0] : 0) + 1), 0, k];
      const keys = Object.keys(p.q);
      // 太多了：會了的先丟，再丟很久以前的
      if (keys.length > WRONG) for (const x of keys.sort((a, b) => (p.q[b][1] > 1) - (p.q[a][1] > 1) || (p.q[a][2] < p.q[b][2] ? -1 : 1)).slice(0, keys.length - WRONG)) delete p.q[x];
      return { was: Boolean(old), fixed: false };
    }
    if (!old || old[1] > 1) return { was: false, fixed: false };
    if (old[2] === k && old[1] > 0) return { was: true, fixed: false }; // 同一天再對一次不算：睡一覺還記得才是會了
    p.q[qid] = [old[0], old[1] + 1, k];
    return { was: true, fixed: old[1] + 1 > 1 };
  }
  // 手寫的字電腦看錯了，大人說寫對了：這一次的錯拿掉，今天多對一題
  function pardon(s, sid, pack, qid, now = new Date()) {
    if (!QID.test(qid)) throw Error("沒有這一題");
    const p = store(s, sid, pack.id, pack.name), d = day(s, sid, now), x = obj(p.q) && own(p.q, qid) ? p.q[qid] : null;
    if (x && x[0] > 1) p.q[qid] = [x[0] - 1, x[1], x[2]];
    else if (x) delete p.q[qid];
    d[1] = Math.min(d[2], d[1] + 1);
  }
  // 要再練的：最久沒練的在前面。today：今天已經練過的不出
  function wrong(s, sid, pid, { today = true, now = new Date(), lid = "" } = {}) {
    const k = dayKey(now);
    return Object.entries(of(s, sid, pid).q).filter(([id, x]) => x[1] < 2 && (!today || x[2] < k) && (!lid || (id.startsWith(lid) && /^[a-z]/.test(id.slice(lid.length))))).sort((a, b) => (a[1][2] < b[1][2] ? -1 : a[1][2] > b[1][2] ? 1 : b[1][0] - a[1][0])).map(([id]) => id);
  }
  function exam(s, sid, pack, { n, size = 0, score, min = 0 }, now = new Date()) {
    if (!int(n, 1, 999) || !int(score, 0, 100)) throw Error("考卷的分數不對");
    const p = store(s, sid, pack.id, pack.name);
    if (!Array.isArray(p.e)) p.e = [];
    const x = [now.toISOString(), n, size ? 1 : 0, score, Math.max(0, Math.min(600, Math.round(min))), 0];
    p.e.push(x);
    p.e = p.e.slice(-EXAMS);
    tick(s, sid, "e", now);
    return x[0];
  }
  // 錯的都訂正好了；造句給大人看過以後，分數可能多幾分
  function fixExam(s, sid, pid, at, { score, done } = {}) {
    const p = store(s, sid, pid), x = Array.isArray(p.e) && p.e.find((y) => y[0] === at);
    if (!x) return;
    if (int(score, 0, 100)) x[3] = score;
    if (done) x[5] = 1;
  }
  function time(s, sid, secs, now = new Date()) {
    if (!(secs >= 1)) return;
    const d = day(s, sid, now);
    d[0] = Math.min(86400, d[0] + Math.round(secs));
    if (d[0] >= 60) active(s, sid, now);
  }
  function setDate(s, sid, pack, x, now = new Date()) {
    if (x !== "" && !isDay(x)) throw Error("日期不對");
    store(s, sid, pack.id, pack.name).x = [x, now.toISOString()];
  }

  // ---------- 做到哪裡了 ----------
  // m 是小抄（packs() 的一筆），l 是裡面的一課。每一部分：{ k, on 做完了, n, of }
  function partsOf(s, sid, m, l) {
    const r = lessonOf(s, sid, m.id, l.id), out = [], w = L.Write ? L.Write.of(s, sid).c : {};
    const cs = Array.from(l.c || "");
    if (l.x) out.push({ k: "r", on: r.read > 0, n: Math.min(1, r.read), of: 1 });
    if (cs.length) { const n = cs.filter((c) => own(w, c) && w[c][0] > 0).length; out.push({ k: "c", on: n >= cs.length * 0.8, n, of: cs.length }); }
    if (l.w) out.push({ k: "w", on: r.word >= PASS, n: r.word, of: 100 });
    if (l.f) out.push({ k: "f", on: bits(r.focus) >= l.f, n: bits(r.focus), of: l.f });
    if (l.q) out.push({ k: "q", on: r.quiz >= PASS, n: r.quiz, of: 100 });
    return out;
  }
  const daysLeft = (s, sid, pid, now = new Date()) => { const x = of(s, sid, pid).x[0]; return x ? dayNo(x) - dayNo(dayKey(now)) : null; };
  // 今天的功課：已經做的＋接下來的，一共 want 樣。做完一樣，那一樣打勾，不會一直冒出新的
  function plan(s, sid, m, now = new Date()) {
    const left = daysLeft(s, sid, m.id, now), d = days(s, sid)[dayKey(now)], did0 = d ? d[3] : [];
    const ids = new Set(m.lessons.map((l) => l.id)), mine = (t) => t === "w" || t === "e" || ids.has(t.slice(0, -1));
    const todo = m.lessons.flatMap((l) => partsOf(s, sid, m, l).filter((x) => !x.on).map((x) => l.id + x.k));
    const redo = wrong(s, sid, m.id, { now }).length, e = of(s, sid, m.id).e, last = e.length ? dayNo(dayKey(new Date(e[e.length - 1][0]))) : 0;
    const span = left === null || left < 1 ? 0 : left;
    const want = Math.max(2, Math.min(5, span ? Math.ceil(todo.length / Math.max(1, span - 2)) + (redo ? 1 : 0) : 3));
    const next = [];
    if (redo && !did0.includes("w")) next.push("w");
    const mock = !did0.includes("e") && ((!todo.length && dayNo(dayKey(now)) - last >= 1) || (span && span <= 7 && dayNo(dayKey(now)) - last >= 2 && todo.length < m.lessons.length * 2));
    if (mock) next.push("e");
    for (const t of todo) if (!did0.includes(t)) next.push(t);
    const done = did0.filter(mine), rest = next.slice(0, Math.max(done.length >= want ? 0 : 1, want - done.length));
    return { left, date: of(s, sid, m.id).x[0], done, rest: done.length >= want ? [] : rest, more: next.filter((t) => !rest.includes(t) || done.length >= want), redo, all: todo.length };
  }
  // 紙夥伴：讀過、詞語會了、重點每做完一個、測一測五十分一摺、滿一百再一摺（寫字的算在寫字）
  const folds = (s, sid) => { const r = raw(s, sid); return r && obj(r.p) ? Object.values(r.p).reduce((a, p) => a + Object.values(obj(p.l) ? p.l : {}).reduce((b, x) => b + Math.min(1, x[0]) + (x[1] >= PASS ? 1 : 0) + bits(x[2]) + Math.floor(x[3] / 50), 0), 0) : 0; };
  // 給家長看的：這幾天
  function look(s, sid, now = new Date(), span = 7) {
    const from = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - span + 1)), to = dayKey(now), ds = Object.entries(days(s, sid)).filter(([k]) => k >= from && k <= to), r = raw(s, sid);
    const list = r && obj(r.p) ? Object.entries(r.p).map(([id, p]) => ({ id, n: p.n || "學校教材", left: daysLeft(s, sid, id, now), date: (p.x || [""])[0], exams: (p.e || []).filter((x) => dayKey(new Date(x[0])) >= from).map((x) => ({ at: x[0], n: x[1], short: Boolean(x[2]), score: x[3], min: x[4] })), wrong: Object.values(p.q || {}).filter((x) => x[1] < 2).length, fixed: Object.values(p.q || {}).filter((x) => x[1] > 1 && x[2] >= from).length })) : [];
    return { mins: Math.round(ds.reduce((a, [, d]) => a + d[0], 0) / 60), right: ds.reduce((a, [, d]) => a + d[1], 0), total: ds.reduce((a, [, d]) => a + d[2], 0), did: ds.reduce((a, [, d]) => a + d[3].length, 0), days: ds.length, packs: list.filter((p) => p.exams.length || p.wrong || p.fixed || (p.left !== null && p.left >= 0)) };
  }

  // ---------- 檢查 ----------
  function validateStore(v, students) {
    const bad = (m) => { throw Error("資料備份無效：學校教材紀錄" + m); };
    const iso = (x) => typeof x === "string" && x.length < 40 && Number.isFinite(Date.parse(x));
    if (!obj(v)) bad("格式");
    for (const [sid, r] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!obj(r) || Object.keys(r).some((k) => !["p", "days"].includes(k))) bad("格式");
      if (r.p !== undefined) {
        if (!obj(r.p) || Object.keys(r.p).length > 200) bad("教材");
        for (const [id, p] of Object.entries(r.p)) {
          if (!PID.test(id) || !obj(p) || Object.keys(p).some((k) => !["n", "x", "l", "e", "q"].includes(k))) bad("教材");
          if (p.n !== undefined && (typeof p.n !== "string" || Array.from(p.n).length > 40)) bad("名字");
          if (p.x !== undefined && (!Array.isArray(p.x) || p.x.length !== 2 || !(p.x[0] === "" || isDay(p.x[0])) || !iso(p.x[1]))) bad("考試日期");
          if (p.l !== undefined) { if (!obj(p.l) || Object.keys(p.l).length > 80) bad("課"); for (const [k, x] of Object.entries(p.l)) if (!LID.test(k) || !Array.isArray(x) || x.length !== 6 || !int(x[0], 0, 999) || !int(x[1], 0, 100) || !int(x[2], 0, 1023) || !int(x[3], 0, 100) || !int(x[4], 0, 999) || !(x[5] === "" || isDay(x[5]))) bad("課"); }
          if (p.e !== undefined) { if (!Array.isArray(p.e) || p.e.length > EXAMS + 20) bad("模擬考"); for (const x of p.e) if (!Array.isArray(x) || x.length !== 6 || !iso(x[0]) || !int(x[1], 1, 999) || !int(x[2], 0, 1) || !int(x[3], 0, 100) || !int(x[4], 0, 600) || !int(x[5], 0, 1)) bad("模擬考"); }
          if (p.q !== undefined) { if (!obj(p.q) || Object.keys(p.q).length > WRONG * 2) bad("錯題"); for (const [k, x] of Object.entries(p.q)) if (!QID.test(k) || !Array.isArray(x) || x.length !== 3 || !int(x[0], 0, 99) || !int(x[1], 0, 9) || !isDay(x[2])) bad("錯題"); }
        }
      }
      if (r.days !== undefined) { if (!obj(r.days) || Object.keys(r.days).length > DAYS + 40) bad("日子"); for (const [k, d] of Object.entries(r.days)) if (!isDay(k) || !Array.isArray(d) || d.length !== 4 || !int(d[0], 0, 86400) || !int(d[1], 0, 9999) || !int(d[2], 0, 9999) || !Array.isArray(d[3]) || d[3].length > 80 || d[3].some((t) => typeof t !== "string" || !TASK.test(t))) bad("日子"); }
    }
    return true;
  }

  // ---------- 這台裝置上有哪幾包（小抄；整包在 IndexedDB，js/bag/store.js） ----------
  let list0 = null;
  function packs() {
    if (list0) return list0;
    try { const v = JSON.parse(g.localStorage.getItem(KEY) || "[]"); list0 = Array.isArray(v) ? v.filter((m) => obj(m) && PID.test(m.id) && Array.isArray(m.lessons)) : []; } catch (_) { list0 = []; }
    return list0;
  }
  function setPacks(list) { list0 = list; try { g.localStorage.setItem(KEY, JSON.stringify(list)); } catch (_) {} fans.forEach((f) => f()); }
  // 整包 → 小抄
  const note = (p, h) => ({ id: p.id, v: p.v, h, title: p.title, subject: p.subject, grade: p.grade, term: p.term, exam: p.exam, from: p.from, range: p.range, tone: p.tone, reads: p.reads.length, lessons: p.lessons.map((l) => ({ id: l.id, n: l.n, t: l.t, a: l.art || "", c: l.chars.map((c) => c[0]).join(""), x: l.text.length ? 1 : 0, w: l.words.length > 3 ? 1 : 0, f: l.focus.filter((f) => f.do.length).length, q: l.q.length > 2 || l.hz.length ? 1 : 0 })) });
  const nameOf = (m) => [m.title, m.exam].filter(Boolean).join(" ");
  // 國語、英語叫「課」，其他科目叫「單元」
  const LINGO = (m) => (m.subject === "chi" || m.subject === "eng" ? { one: "課", many: "課文" } : { one: "個單元", many: "單元" });
  const fans = new Set();
  const on = (f) => (fans.add(f), () => fans.delete(f));

  // 家長拿掉過的：Mac 的資料夾不會自己又放回來（放新的一版，或在「放教材」按「放回來」才會）
  const GONE = KEY + ":gone";
  const goneOf = () => { try { const v = JSON.parse(g.localStorage.getItem(GONE) || "{}"); return obj(v) ? v : {}; } catch (_) { return {}; } };
  const setGone = (id, v) => { const x = goneOf(); if (v) x[id] = v; else delete x[id]; try { g.localStorage.setItem(GONE, JSON.stringify(x)); } catch (_) {} };

  // 「清除資料」：這台的教材包也拿掉（做過的紀錄在 state 裡，一起清了）
  function clear() { setPacks([]); try { g.localStorage.removeItem(GONE); g.indexedDB.deleteDatabase("learning-studio-bag"); } catch (_) {} }

  // ---------- 要用才載入 ----------
  const FILES = ["check", "make", "hand", "store", "text", "pad", "ask", "art", "home-ui", "read-ui", "chars-ui", "words-ui", "focus-ui", "quiz-ui", "paper-ui", "parent-ui", "ui"];
  let loading = null;
  const ready = () => Boolean(L.BagUI);
  function load() {
    if (ready()) return Promise.resolve(true);
    if (typeof document === "undefined") return Promise.resolve(false);
    if (!loading) {
      const add = (tag, set) => new Promise((ok, no) => { const x = document.createElement(tag); Object.assign(x, set); x.onload = ok; x.onerror = () => (x.remove(), no(Error("沒有載到學校教材"))); document.head.append(x); });
      // js/bag/ 的每個檔接成一個（node tools/build.cjs，只接這些是 --bundle）
      loading = Promise.all([add("link", { rel: "stylesheet", href: "css/bag.css" }), add("script", { src: "js/bag/all.js" })]).then(ready).catch(() => ((loading = null), false));
    }
    return loading;
  }

  // ---------- 自動同步、Mac 上的教材資料夾 ----------
  // 雲端的目錄（homes/…/bag/idx）和這台不一樣的時候才載入 js/bag/store.js 去拿、去放
  function init() {
    if (typeof document === "undefined") return;
    let off = null;
    const C = L.Cloud;
    const same = (idx) => { const mine = new Map(packs().map((m) => [m.id, m])), far = obj(idx) ? idx : {}; return Object.entries(far).every(([id, x]) => { const m = mine.get(id); return !obj(x) || (x.gone ? !m || m.v > x.v : m && m.v === x.v && m.h === x.h); }) && [...mine.keys()].every((id) => own(far, id) || /^demo-/.test(id)); };
    if (C && C.box && C.on) {
      const see = () => {
        const box = C.box();
        if (box && !off) off = box.listen("bag/idx", (v) => { if (!same(v)) load().then((ok) => ok && L.BagStore.meet(v)); });
        if (!box && off) { off(); off = null; }
      };
      C.on(see);
      see();
    }
    if (/^(?:localhost|127\.0\.0\.1)$/.test(g.location.hostname))
      fetch("bag/index.json").then((r) => (r.ok ? r.json() : [])).then((v) => { const mine = new Map(packs().map((m) => [m.id, m.v])), gone = goneOf(); const fresh = Array.isArray(v) ? v.filter((x) => obj(x) && PID.test(x.id) && !(mine.get(x.id) >= x.v) && !(gone[x.id] >= x.v)) : []; if (fresh.length) load().then((ok) => ok && L.BagStore.fromFolder(fresh)); }).catch(() => {});
  }

  L.Bag = { KEY, PART, PASS, DAYS, FILES, of, days, lessonOf, tick, did, answer, pardon, wrong, exam, fixExam, time, setDate, partsOf, daysLeft, plan, folds, look, validateStore, packs, setPacks, note, nameOf, LINGO, goneOf, setGone, on, load, ready, init, clear, dayKey, dayNo, bits };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/pal.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 紙夥伴和每天的努力（2026-12-30）。一張色紙，學會越多就多摺幾摺，慢慢變成一隻動物。
  // 只有計算和紀錄，不碰畫面。形狀在 js/pal-mesh.js，動作在 js/pal-move.js，畫面在 js/pal-ui.js。
  //
  // 「摺」從原本就有的學習紀錄算出來，不另外給分，所以重刷同一題不會多：
  //   單字、寫字、大圖版的字：每一級一摺（隔幾天再考還記得才會升級）　國小教室、數學、故事：最好那一次答對幾題就幾摺
  //   動腦：每打開一關一摺　課程：每讀懂一個概念兩摺　以前答錯、隔天以後答對的題目：每題一摺（答錯了，後來學會，一樣算）
  //
  // state.grow[學生 id] = {
  //   pal:  { k: "fox", c: 2, n: "小橘", at: "2026-12-30T…", b: 120 },   哪一種、第幾張色紙、名字、什麼時候選的、選的時候已經有幾摺
  //   n:    240,                 到現在最多有幾摺（忘記了幾個字，也不會縮小）
  //   s:    6,                   孩子看過他長到第幾階（還沒看過的，打開的時候會長給他看）
  //   old:  12,                  以前答錯、後來答對的題目一共幾題
  //   days: { "2026-12-30": { w: 3, r: 2, s: 1, f: 2, n: 240 } }   w 第一次答錯幾題、r 錯了再試後來答對、s 用一小步想過、f 以前錯的今天答對、n 那天最後有幾摺
  // }
  const KIND = ["fox", "rabbit", "dino", "elephant"];
  const COLORS = 6;
  const NEED = [0, 5, 20, 45, 80, 130, 200, 300, 430, 600]; // 長到每一階要幾摺（js/pal-mesh.js 的 STEPS）
  const STAR = 50; // 每幾摺一顆紙星星
  const DAYS = 400;
  const NAME_MAX = 8;
  const obj = (v) => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const own = (o, k) => Boolean(o) && Object.prototype.hasOwnProperty.call(o, k);
  const at = (o, k) => (own(o, k) ? o[k] : undefined);
  const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isDay = (k) => typeof k === "string" && /^\d{4}-\d{2}-\d{2}$/.test(k) && dayKey(new Date(...k.split("-").map((x, i) => Number(x) - (i === 1 ? 1 : 0)))) === k;
  const sum = (list) => list.reduce((a, x) => a + (Number.isFinite(x) ? x : 0), 0);

  // ---------- 幾摺 ----------
  function folds(s, sid) {
    const get = (k) => (obj(s) && obj(s[k]) && obj(s[k][sid]) ? s[k][sid] : {});
    const box = new Map(); // 同一個字在單字本和每日新字都有：算比較熟的那一邊
    const see = (rec) => { for (const k of Object.keys(obj(rec) ? rec : {})) box.set(k, Math.max(box.get(k) || 0, rec[k] && Number.isInteger(rec[k].box) ? rec[k].box : 0)); };
    see(at(obj(s.vocab) ? s.vocab.progress : {}, sid));
    see(at(at(obj(s.daily) ? s.daily.learners : {}, sid), "review"));
    const units = Object.values(get("units").u || {}), math = Object.values(get("mathlab").best || {}), story = Object.values(get("reading").b || {}), grow = get("grow");
    const out = {
      words: sum([...box.values()]),
      units: sum(units.map((x) => x.r + (x.e === 100 ? 1 : 0))),
      math: sum(math.map((x) => x.r)),
      write: sum(Object.values(get("write").c || {}).map((x) => x[0])),
      tots: sum(Object.values(get("tots").w || {}).map((x) => x[0])),
      story: sum(story.map((x) => x[1])),
      brain: sum(Object.values(get("brain").open || {}).map((x) => x - 1)),
      music: L.Music ? L.Music.phrases(s, sid) : 0, // 音樂課：會一句一摺
      bag: L.Bag ? L.Bag.folds(s, sid) : 0, // 學校教材：讀過、詞語會了、重點每做完一個、測一測五十分一摺
      course: 2 * sum(Object.values(get("progress")).map((p) => (p && Array.isArray(p.completed) ? p.completed.length : 0))),
      fixed: Number.isInteger(grow.old) ? grow.old : 0,
    };
    out.n = sum(Object.values(out));
    return out;
  }
  const stageOf = (n) => { let k = 0; while (k + 1 < NEED.length && n >= NEED[k + 1]) k++; return k; };
  const starsOf = (n) => Math.floor(n / STAR);
  const blank = () => ({ pal: null, n: 0, s: 0, old: 0, days: {} });
  function of(s, sid) {
    const r = s && obj(s.grow) && obj(at(s.grow, sid)) ? s.grow[sid] : null;
    return r ? { pal: obj(r.pal) ? r.pal : null, n: r.n || 0, s: r.s || 0, old: r.old || 0, days: obj(r.days) ? r.days : {} } : blank();
  }
  function store(s, sid) {
    if (!s || !Array.isArray(s.students) || !s.students.some((x) => x.id === sid)) throw Error("找不到這個學生");
    if (!obj(s.grow)) s.grow = {};
    if (!own(s.grow, sid) || !obj(s.grow[sid])) s.grow[sid] = {};
    return s.grow[sid];
  }
  function today(r, now) {
    const k = dayKey(now);
    if (!obj(r.days)) r.days = {};
    if (!own(r.days, k)) r.days[k] = {};
    const keys = Object.keys(r.days);
    if (keys.length > DAYS) for (const x of keys.sort().slice(0, keys.length - DAYS)) delete r.days[x];
    return r.days[k];
  }
  // 現在的樣子（只看，不寫）：{ pal, n 幾摺, step 第幾階, seen 看過第幾階, next 下一階要幾摺, left 還差幾摺, stars 幾顆星星, gain 今天多了幾摺 }
  function look(s, sid, now = new Date()) {
    const r = of(s, sid), n = Math.max(r.n, folds(s, sid).n), step = stageOf(n), next = step + 1 < NEED.length ? NEED[step + 1] : null;
    const k = dayKey(now), before = Object.keys(r.days).filter((d) => d < k && Number.isInteger(r.days[d].n)).sort().pop();
    const base = before ? r.days[before].n : r.pal ? Math.min(n, r.pal.b || 0) : n;
    return { pal: r.pal, n, step, seen: Math.min(step, r.s), from: NEED[step], next, left: next === null ? STAR - (n % STAR) : next - n, stars: starsOf(n), gain: Math.max(0, n - base), old: r.old };
  }
  // 選一隻（或換一隻、換一張紙）：學會的都還在，換了以後一樣大
  function choose(s, sid, { k, c, n }, now = new Date()) {
    if (k !== undefined && !KIND.includes(k)) throw Error("沒有這一種夥伴");
    if (c !== undefined && !int(c, 0, COLORS - 1)) throw Error("沒有這張色紙");
    const r = store(s, sid), old = obj(r.pal) ? r.pal : null;
    if (!old && k === undefined) throw Error("還沒有選夥伴");
    const have = folds(s, sid).n;
    r.pal = { k: k || old.k, c: c === undefined ? (old ? old.c : 0) : c, n: n === undefined ? (old ? old.n : "") : clip(n), at: now.toISOString(), b: old ? old.b : have };
    r.n = Math.max(r.n || 0, have);
    if (!Number.isInteger(r.s)) r.s = 0;
    today(r, now).n = r.n;
    return r.pal;
  }
  const clip = (t) => Array.from(String(t || "").normalize("NFC").replace(/\s+/g, " ").trim()).slice(0, NAME_MAX).join("");
  // 學會了新的東西：把最多有幾摺記下來。有養夥伴的孩子才記。回傳有沒有變
  function touch(s, sid, now = new Date()) {
    const r = s && obj(s.grow) && obj(at(s.grow, sid)) ? s.grow[sid] : null;
    if (!r || !obj(r.pal)) return false;
    const n = folds(s, sid).n;
    if (n <= (r.n || 0)) return false;
    r.n = n;
    today(r, now).n = n;
    return true;
  }
  // 孩子看過他長到第幾階了
  function seen(s, sid, step) {
    const r = store(s, sid);
    r.s = Math.max(r.s || 0, Math.min(step, stageOf(Math.max(r.n || 0, folds(s, sid).n))));
  }
  // 今天的努力：{ w 第一次答錯, r 再試答對, s 用一小步, f 以前錯的答對 }
  function note(s, sid, what, now = new Date()) {
    const add = ["w", "r", "s", "f"].filter((k) => int(what[k], 1, 99));
    if (!add.length) return;
    const r = store(s, sid), d = today(r, now);
    for (const k of add) d[k] = Math.min(999, (d[k] || 0) + what[k]);
    if (int(what.f, 1, 99)) r.old = Math.min(99999, (r.old || 0) + what.f);
  }

  // ---------- 現在可以多幾摺：下一步做什麼（真的有的才列，最多三個） ----------
  function ways(s, sid, now = new Date()) {
    const out = [];
    const due = L.Units && L.Units.due ? L.Units.due(s, sid, now).slice(0, 10).filter((k) => at(at(at(s.units, sid), "q"), k)[0] === 0).length : 0;
    if (due) out.push({ id: "fix", n: due, count: due, href: "#unit/daily" });
    const words = L.Vocab && L.Vocab.isDue ? (() => { let k = 0; const see = (rec) => { for (const x of Object.values(obj(rec) ? rec : {})) if (x && x.seen > 0 && x.box < 5 && L.Vocab.isDue(x, now)) k++; }; see(at(obj(s.vocab) ? s.vocab.progress : {}, sid)); see(at(at(obj(s.daily) ? s.daily.learners : {}, sid), "review")); return k; })() : 0;
    if (words) out.push({ id: "words", n: Math.min(words, 15), count: words, href: "#today" });
    const math = obj(s.mathlab) && obj(at(s.mathlab, sid)) ? Object.entries(s.mathlab[sid].best || {}).filter(([, x]) => x.r < x.n).sort((a, b) => (a[1].d < b[1].d ? 1 : -1)) : [];
    if (math.length) { const [id, x] = math[0], u = L.MathLab ? L.MathLab.unitInfo(id) : { title: id }; out.push({ id: "math", n: x.n - x.r, title: u.title, href: /^shop-g/.test(id) ? "#math/shop" : `#math/${id}/quiz` }); }
    return out;
  }

  // ---------- 檢查 ----------
  function validateStore(v, students) {
    const bad = (m) => { throw Error("資料備份無效：夥伴紀錄" + m); };
    if (!obj(v)) bad("格式");
    for (const [sid, r] of Object.entries(v)) {
      if (!students.has(sid)) bad("參照學生不存在");
      if (!obj(r)) bad("格式");
      for (const k of Object.keys(r)) if (!["pal", "n", "s", "old", "days"].includes(k)) bad("格式");
      if (r.pal !== undefined) {
        const p = r.pal;
        if (!obj(p) || Object.keys(p).length !== 5 || !KIND.includes(p.k) || !int(p.c, 0, COLORS - 1) || typeof p.n !== "string" || Array.from(p.n).length > NAME_MAX || typeof p.at !== "string" || !Number.isFinite(Date.parse(p.at)) || !int(p.b, 0, 1e6)) bad("夥伴");
      }
      if (r.n !== undefined && !int(r.n, 0, 1e6)) bad("摺數");
      if (r.s !== undefined && !int(r.s, 0, NEED.length - 1)) bad("階段");
      if (r.old !== undefined && !int(r.old, 0, 99999)) bad("題數");
      if (r.days !== undefined) {
        if (!obj(r.days) || Object.keys(r.days).length > DAYS + 40) bad("日子");
        for (const [k, d] of Object.entries(r.days)) if (!isDay(k) || !obj(d) || Object.keys(d).some((x) => !["w", "r", "s", "f", "n"].includes(x) || !int(d[x], 0, x === "n" ? 1e6 : 999))) bad("日子");
      }
    }
    return v;
  }
  L.Pal = { KIND, COLORS, NEED, STAR, NAME_MAX, folds, stageOf, starsOf, of, look, choose, touch, seen, note, ways, clip, dayKey, validateStore };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/pal-mesh.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 紙夥伴的形狀（2026-12-30）：一張色紙，一摺一摺變成的動物。平面和立體的畫法（js/pal-draw.js、js/lab3d.js）都用同一份。
  // 每一塊是一片平平的紙：v 是角的位置（x 往右、y 往上、z 往看的人），c 是顏色：
  //   a 紙的正面　w 紙的背面（白的）　b 深一點的　p 粉紅　k 墨（眼睛、鼻子）　h 亮點　s 圍巾　y 燈光　d 金色
  // 一隻分成幾個部分（頭、耳朵、身體、腳、尾巴……），一個接在另一個上面，各自繞著接的地方轉（pose）。
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len = (a) => Math.hypot(a[0], a[1], a[2]),
    unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    mid = (list) => list.reduce((s, p) => add(s, p, 1 / list.length), [0, 0, 0]),
    to = (a, b, k) => add(a, sub(b, a), k);
  function normal(v) {
    const n = [0, 0, 0];
    for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
    return unit(n);
  }
  const flip = (v) => v.map(([x, y, z]) => [-x, y, z]).reverse();

  // 一個部分。at：接在上一個部分的哪裡；up：接在誰身上；core：這一塊的中心（外面朝哪裡，照離中心的方向決定）
  function part(name, up, at, core) {
    const P = { name, up, at, polys: [] };
    const face = (v, open) => (core && !open && dot(normal(v), sub(mid(v), core)) < 0 ? v.slice().reverse() : v);
    P.one = (c, v, o = {}) => (P.polys.push({ ...o, c, v: face(v, o.open) }), P);
    P.two = (c, v, o = {}) => { const f = face(v, o.open); P.polys.push({ ...o, c, v: f }, { ...o, c, v: flip(f) }); return P; };
    // 畫在紙上的（眼睛、腮紅、花紋）：貼在 v 這一面上，中心在三個角的哪裡用比例說。n 幾邊形、w h 寬高、dx dy 再移一點
    P.spot = (c, v, k, r, o = {}) => {
      const f = face(v), n = normal(f), up2 = unit(sub(Math.abs(n[1]) > 0.96 ? [0, 0, 1] : [0, 1, 0], n.map((x) => x * (Math.abs(n[1]) > 0.96 ? n[2] : n[1])))), rt = cross(up2, n), m = o.n || 16, list = [];
      let q = [0, 0, 0];
      k.forEach((w, i) => (q = add(q, v[i], w)));
      q = add(q, n, o.lift || 0.4);
      for (let i = 0; i < m; i++) { const a = (i / m + (o.turn || 0)) * Math.PI * 2, R = o.star && i % 2 ? r * o.star : r; list.push(add(add(q, rt, Math.cos(a) * R * (o.w || 1) + (o.dx || 0)), up2, Math.sin(a) * R * (o.h || 1) + (o.dy || 0))); }
      const w = dot(normal(list), n) < 0 ? list.reverse() : list;
      P.polys.push({ c, v: w, mark: o.mark || "dot" });
      if (!o.once) P.polys.push({ c, v: flip(w), mark: o.mark || "dot" });
      return P;
    };
    // 眼睛：黑黑圓圓的，一點亮亮的
    P.eye = (v, k, r) => P.spot("k", v, k, r, { mark: "eye", h: 1.14, n: 20 }).spot("h", v, k, r * 0.34, { mark: "shine", lift: 0.7, dx: -r * 0.3, dy: r * 0.46, n: 12 }).spot("h", v, k, r * 0.16, { mark: "shine", lift: 0.7, dx: r * 0.34, dy: -r * 0.4, n: 8 });
    return P;
  }
  // 一段一段的紙筒：rings 是 [y, 半寬, 半深, x, z]；cols 每一段的顏色
  function tube(P, rings, cols, open) {
    const R = rings.map(([y, w, d, x = 0, z = 0]) => [[x + w, y, z + d], [x + w, y, z - d], [x - w, y, z - d], [x - w, y, z + d]]);
    for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < 4; j++) { const v = [R[i][j], R[i][(j + 1) % 4], R[i + 1][(j + 1) % 4], R[i + 1][j]], c = mid([...R[i], ...R[i + 1]]); P.polys.push({ c: cols[i], v: dot(normal(v), sub(mid(v), c)) < 0 ? v.reverse() : v }); }
    if (!open) { const v = R[R.length - 1].slice(); P.polys.push({ c: cols[cols.length - 1], v: normal(v)[1] > 0 ? v.reverse() : v }); }
    return P;
  }
  // 左右各一個（右邊做好，左邊照鏡子）
  const pair = (P) => [P, { ...P, name: P.name + "2", at: [-P.at[0], P.at[1], P.at[2]], polys: P.polys.map((p) => ({ ...p, v: flip(p.v) })), other: true }];

  // ---------- 頭（原點在下巴後面，接著身體） ----------
  const HEAD = {
    fox() {
      const T = [0, 35, 15], K = [0, 35, -15], O = [28, 23, 5], C = [47, 0, 1], N = [0, 1, 47], H = [0, -11, 24], D = [0, -13, -2], S = [27, 4, -19], R = [0, 6, -28], F = [T, O, N];
      const h = part("head", "body", [0, 46, 20], [0, 10, 0]);
      h.two("a", F).two("w", [O, C, N]).two("w", [C, H, N]).two("w", [C, D, H]).two("a", [C, S, D]).two("a", [O, S, C]).two("a", [T, K, O]).two("a", [K, S, O]).two("a", [K, R, S]).two("a", [S, R, D]);
      h.eye(F, [0.36, 0.32, 0.32], 6.2).spot("p", [O, C, N], [0.3, 0.34, 0.36], 5.4, { mark: "blush", h: 0.62 });
      h.one("k", [[-5.6, 6.4, 45.4], [5.6, 6.4, 45.4], [0, -0.8, 48.8]], { mark: "nose", open: true });
      h.print = [[F, [0.8, 0.02, 0.18], 3.2, true]];
      const e = part("ear", "head", [17, 28, 0], [0, 14, -2]), I = [-12, 6, 11], Q = [-1, 3, -14], U = [14, -7, 3], E = [10, 49, -5], V = [I, U, E], c = mid(V), n = normal(V);
      e.one("a", V).one("a", [U, Q, E]).one("a", [Q, I, E]).one("b", V.map((p) => add(to(c, p, 0.56), n, 0.4)), { mark: "inner", open: true });
      return [h, ...pair(e)];
    },
    rabbit() {
      const T = [0, 35, 17], K = [0, 36, -14], O = [28, 24, 9], C = [35, 0, 9], N = [0, 7, 40], M = [15, 2, 34], H = [0, -9, 28], D = [0, -12, 0], S = [27, 6, -18], R = [0, 6, -27], F = [T, O, N];
      const h = part("head", "body", [0, 46, 18], [0, 10, 0]);
      h.two("a", F).two("a", [O, C, M]).two("a", [O, M, N]).two("w", [N, M, H]).two("w", [M, C, H]).two("w", [C, D, H]).two("a", [C, S, D]).two("a", [O, S, C]).two("a", [T, K, O]).two("a", [K, S, O]).two("a", [K, R, S]).two("a", [S, R, D]);
      h.eye(F, [0.3, 0.36, 0.34], 6.4).spot("p", [O, C, M], [0.24, 0.44, 0.32], 5.4, { mark: "blush", h: 0.64 });
      h.one("p", [[-4.6, 9.6, 39.4], [4.6, 9.6, 39.4], [0, 4.2, 41.4]], { mark: "nose", open: true });
      for (const s of [1, -1]) { const v = [[s * 0.4, -1.2, 35.4], [s * 4.4, -1.4, 34.8], [s * 3.9, -8.6, 33], [s * 0.7, -9.2, 33.4]]; h.one("h", normal(v)[2] < 0 ? v.reverse() : v, { mark: "inner", open: true }); }
      h.print = [[F, [0.8, 0.02, 0.18], 3.2, true]];
      const ear = (name, bend) => {
        const e = part(name, "head", [12, 33, -4]), I = [-7, 0, 6], U = [9, -4, 4], Q = [1, 0, -7], a = [-7, 34, 4], b = [11, 34, 3], c = [2, 35, -5], t = bend ? [13, 41, 25] : [5, 66, -5], F1 = [I, U, b, a], F2 = [a, b, t], n = normal(F1), m = mid(F1);
        e.one("a", F1).one("a", [U, Q, c, b]).one("a", [Q, I, a, c]).one("a", F2).one("a", [b, c, t]).one("a", [c, a, t]);
        e.one("p", [to(I, U, 0.24), to(I, U, 0.76), to(a, b, 0.78), to(a, b, 0.22)].map((p) => add(to(m, p, 0.94), n, 0.4)), { mark: "inner" });
        if (!bend) { const k = mid(F2), q = normal(F2); e.one("p", [to(a, b, 0.22), to(a, b, 0.78), t].map((p, i) => add(i === 2 ? to(k, p, 0.5) : p, q, 0.4)), { mark: "inner" }); }
        return e;
      };
      const [r] = [ear("ear", false)], [, l] = pair(ear("ear", true)); // 一邊的耳朵尖尖摺下來
      return [h, r, l];
    },
    dino() {
      const T = [0, 38, 6], K = [0, 32, -22], O = [22, 30, 6], A = [0, 23, 40], B = [15, 20, 36], E = [27, 14, 4], J = [15, 5, 37], Z = [0, 4, 42], G = [23, 2, 6], H = [0, -7, 34], P1 = [12, -6, 30], D = [0, -12, 0], S = [22, 8, -20], R = [0, 6, -28], F = [T, O, B, A];
      const h = part("head", "body", [0, 46, 18], [0, 10, 4]);
      h.two("a", F).two("a", [O, E, B]).two("a", [B, E, J]).two("a", [A, B, J, Z]).two("a", [E, G, J]).two("w", [Z, J, P1, H]).two("w", [J, G, P1]).two("w", [P1, G, D]).two("w", [H, P1, D]).two("a", [O, S, E]).two("a", [E, S, G]).two("a", [G, S, D]).two("a", [T, K, O]).two("a", [K, S, O]).two("a", [K, R, S]).two("a", [S, R, D]);
      h.eye([O, E, B], [0.42, 0.24, 0.34], 6.2).spot("p", [E, G, J], [0.44, 0.24, 0.32], 5, { mark: "blush", h: 0.64 }).spot("k", [A, B, J], [0.42, 0.34, 0.24], 1.5, { n: 10 });
      h.print = [[F, [0.4, 0.1, 0.1, 0.4], 3.2, true]];
      const plate = (z0, z1, y0, y1, t) => { const w = 2.4; for (const s of [1, -1]) h.polys.push({ c: "s", v: s > 0 ? [[w, y0, z0], [w, y1, z1], [0, t[0], t[1]]] : [[-w, y1, z1], [-w, y0, z0], [0, t[0], t[1]]] }); };
      plate(14, -4, 35, 35, [56, 0]);
      plate(-4, -20, 35, 32, [53, -20]);
      h.polys.slice(-4).forEach((p) => { if (dot(normal(p.v), [p.v[0][0], 0, 0]) < 0) p.v.reverse(); });
      return [h];
    },
    elephant() {
      const T = [0, 40, 14], K = [0, 38, -14], O = [25, 30, 13], C = [29, 6, 14], A = [0, 22, 30], M = [12, 8, 29], H = [0, -4, 25], J = [13, -6, 20], D = [0, -11, 0], S = [25, 8, -18], R = [0, 8, -26], F = [T, O, M, A];
      const h = part("head", "body", [0, 46, 18], [0, 12, 0]);
      h.two("a", F).two("a", [O, C, M]).two("a", [M, C, J]).two("a", [A, M, H]).two("a", [H, M, J]).two("w", [H, J, D]).two("w", [J, C, D]).two("a", [C, S, D]).two("a", [O, S, C]).two("a", [T, K, O]).two("a", [K, S, O]).two("a", [K, R, S]).two("a", [S, R, D]);
      h.eye([O, C, M], [0.42, 0.2, 0.38], 5.8).spot("p", [O, C, M], [0.06, 0.62, 0.32], 5, { mark: "blush", h: 0.66 });
      h.print = [[F, [0.42, 0.06, 0.1, 0.42], 3.4, true]];
      // 象牙：小小的白紙
      h.two("w", [[8, 2, 28], [13, 1, 25], [13, -9, 34]], { open: true }).two("w", [[13, 1, 25], [9, -2, 24], [13, -9, 34]], { open: true });
      // 鼻子：一節一節摺起來，尾端往上翹
      const t = part("trunk", "head", [0, 12, 29]), path = [[2, 0, 9], [-8, 7, 8], [-18, 11, 7], [-26, 17, 6], [-29, 26, 5.2], [-24, 33, 4.6]], ring = path.map(([y, z, w], i) => {
        const p = path[Math.max(0, i - 1)], q = path[Math.min(path.length - 1, i + 1)], d = unit([0, q[0] - p[0], q[1] - p[1]]), n = [0, d[2], -d[1]], k = i % 2 ? 0.8 : 1.08; // 一節大一節小：像摺起來的
        return [[w * k, 0], [0, 1], [-w * k, 0], [0, -1]].map(([x, s]) => add([x, y, z], n, s * w * 0.86 * k));
      });
      for (let i = 0; i + 1 < ring.length; i++) { const c = mid([...ring[i], ...ring[i + 1]]); for (let j = 0; j < 4; j++) for (const v of [[ring[i][j], ring[i][(j + 1) % 4], ring[i + 1][j]], [ring[i][(j + 1) % 4], ring[i + 1][(j + 1) % 4], ring[i + 1][j]]]) t.polys.push({ c: "a", v: dot(normal(v), sub(mid(v), c)) < 0 ? v.reverse() : v }); }
      const end = ring[ring.length - 1].slice(); t.polys.push({ c: "p", v: dot(normal(end), [0, 0.8, 0.6]) < 0 ? end.reverse() : end });
      // 耳朵：扇子一樣一摺一摺
      const e = part("ear", "head", [25, 24, -1]), n = 6, a0 = 1.18, a1 = -1.42, pts = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n, r = 41 * (1 - 0.1 * Math.abs(i - 2.4) / 3); return [Math.cos(a) * r, Math.sin(a) * r, i % 2 ? 5 : -5]; });
      for (let i = 0; i < n; i++) { const q = [0, 3 - i * 1.1, i % 2 ? 1 : -1], w = [0, 3 - (i + 1) * 1.1, i % 2 ? -1 : 1]; let v = [q, w, pts[i + 1], pts[i]]; if (normal(v)[2] < 0) v = v.reverse(); e.polys.push({ c: "a", v }); }
      return [h, t, ...pair(e)];
    },
  };

  // ---------- 身體 ----------
  // 坐著（還沒有腳）：一個小鐘的樣子；站著：四隻腳
  function sit() {
    const A = [0, 47, 1], B = [0, 41, 15], F = [0, 42, -12], G = [16, 34, 1], C = [0, 0, 27], J = [16, 0, 21], D = [28, 0, -2], E = [16, 0, -27], Z = [0, 0, -32];
    const b = part("body", "", [0, 0, 0], [0, 16, -2]);
    b.two("w", [B, C, J]).two("a", [A, B, G]).two("a", [B, J, G]).two("a", [G, J, D]).two("a", [G, D, E]).two("a", [F, G, E]).two("a", [F, E, Z]).two("a", [A, G, F]).two("w", [C, J, D, E, Z]);
    b.print = [[[G, J, D], [0.34, 0.33, 0.33], 5], [[G, D, E], [0.3, 0.4, 0.3], 4]];
    return b;
  }
  const FORM = {
    fox: { w: 1, back: 0 },
    rabbit: { w: 0.98, back: 6 },
    dino: { w: 1.06, back: 2 },
    elephant: { w: 1.22, back: 1 },
  };
  function stand(kind) {
    const f = FORM[kind], w = f.w, k = f.back;
    const A = [0, 49, 13], B = [0, 34, 27], C = [0, 18, 17], D = [18 * w, 38, 8], E = [0, 50 + k * 0.6, -11], F = [0, 48 + k, -34], G = [0, 32, -45], Hh = [20 * w, 36 + k * 0.4, -29], J = [13 * w, 18, 8], K = [14 * w, 18, -31], I = [0, 18, -35];
    const b = part("body", "", [0, 0, 0], [0, 32, -10]);
    b.two("w", [A, B, D]).two("w", [B, C, J]).two("a", [B, J, D]).two("a", [A, D, E]).two("a", [E, D, Hh]).two("a", [E, Hh, F]).two("a", [F, Hh, G]).two("a", [D, J, K]).two("a", [D, K, Hh]).two("a", [Hh, K, G]).two("a", [G, K, I]).two("w", [C, I, K, J]);
    b.print = [[[D, K, Hh], [0.34, 0.26, 0.4], 5.4], [[D, J, K], [0.5, 0.2, 0.3], 3.6], [[E, D, Hh], [0.4, 0.26, 0.34], 4.4], [[F, Hh, G], [0.36, 0.36, 0.28], 4.2]];
    return b;
  }
  function legs(kind) {
    const w = FORM[kind].w, fat = kind === "elephant" ? 1.32 : kind === "dino" ? 1.16 : 1, low = kind === "fox" ? "b" : kind === "rabbit" ? "w" : "a", foot = (name, x, z, hind) => {
      const P = part(name, "body", [x * w, 24, z]), a = 6.4 * fat, d = (hind ? 8.6 : 6.6) * fat;
      return tube(P, [[7, a, d, 0, 0], [-12, a * 0.86, d * 0.8, 0, hind ? -1 : 0], [-24, a * 0.84, d * 0.92, 0, 2.6]], ["a", low]);
    };
    const out = [...pair(foot("legF", 10.4, 9, false)), ...pair(foot("legB", 11.4, -29, true))];
    if (kind === "elephant" || kind === "dino") out.forEach((P) => { const z = 2.6 + 6.6 * fat * 0.92 + 0.2; for (const x of [-3.2, 0.6, 4.2]) P.polys.push({ c: "w", mark: "inner", v: [[x - 1.5, -23.6, z], [x + 1.5, -23.6, z], [x, -19.4, z]] }); });
    return out;
  }
  // ---------- 尾巴 ----------
  const TAIL = {
    fox() {
      const P = part("tail", "body", [0, 42, -41]), b = [0, 0, 3], t1 = [0, 27, -17], u1 = [0, 4, -32], s1 = [15, 17, -27], t2 = [0, 45, -28], u2 = [0, 28, -47], s2 = [12, 38, -40], z = [0, 64, -42], c = [0, 26, -30];
      const f = (col, v) => { const w = dot(normal(v), sub(mid(v), c)) < 0 ? v.slice().reverse() : v; P.polys.push({ c: col, v: w }, { c: col, v: flip(w) }); };
      f("a", [b, s1, t1]); f("a", [b, u1, s1]); f("a", [t1, s1, s2]); f("a", [t1, s2, t2]); f("a", [s1, u1, u2]); f("a", [s1, u2, s2]); f("w", [t2, s2, z]); f("w", [s2, u2, z]);
      P.print = [[[t1, s1, s2], [0.4, 0.3, 0.3], 4.4]];
      return P;
    },
    rabbit() {
      const P = part("tail", "body", [0, 43, -40]), r = 11, v = [[0, r, 0], [0, -r, 0], [r, 0, 0], [-r, 0, 0], [0, 0, r], [0, 0, -r]], k = 0.62;
      // 小毛球：八面體的尖尖都切掉
      const cutp = (i, j) => to(v[i], v[j], 1 - k), F = [[0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2], [1, 4, 2], [1, 3, 4], [1, 5, 3], [1, 2, 5]];
      for (const [a, b, c] of F) { const q = [cutp(a, b), cutp(b, a), cutp(b, c), cutp(c, b), cutp(c, a), cutp(a, c)]; P.polys.push({ c: "w", v: dot(normal(q), mid(q)) < 0 ? q.reverse() : q }); }
      const near = { 0: [2, 4, 3, 5], 1: [2, 5, 3, 4], 2: [0, 5, 1, 4], 3: [0, 4, 1, 5], 4: [0, 2, 1, 3], 5: [0, 3, 1, 2] };
      for (const i in near) { const q = near[i].map((j) => cutp(Number(i), j)); P.polys.push({ c: "w", v: dot(normal(q), v[i]) < 0 ? q.reverse() : q }); }
      P.polys.forEach((p) => (p.v = p.v.map((q) => add(q, [0, 2, -6]))));
      return P;
    },
    dino() {
      const P = part("tail", "body", [0, 38, -40]), rings = [[0, 6, 15, 14], [-18, 2, 11, 11], [-37, 2, 7, 7], [-55, 9, 3.4, 4]], R = rings.map(([z, y, w, h]) => [[0, y + h, z], [w, y - h * 0.2, z], [0, y - h, z], [-w, y - h * 0.2, z]]), tip = [0, 17, -68];
      const put = (col, v, c) => P.polys.push({ c: col, v: dot(normal(v), sub(mid(v), c)) < 0 ? v.reverse() : v });
      for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < 4; j++) { const c = mid([...R[i], ...R[i + 1]]), q = [R[i][j], R[i][(j + 1) % 4], R[i + 1][(j + 1) % 4], R[i + 1][j]], col = j === 1 || j === 2 ? "w" : "a"; put(col, [q[0], q[1], q[2]], c); put(col, [q[0], q[2], q[3]], c); }
      for (let j = 0; j < 4; j++) put(j === 1 || j === 2 ? "w" : "a", [R[3][j], R[3][(j + 1) % 4], tip], mid(R[3]));
      for (let i = 0; i < 3; i++) { const a = R[i][0], b = R[i + 1][0], t = add(mid([a, b]), [0, 15 - i * 3, -3]); for (const s of [1, -1]) { const v = [[s * 1.8, a[1] - 1, a[2] - 2], [s * 1.8, b[1] - 1, b[2] + 2], t]; P.polys.push({ c: "s", v: normal(v)[0] * s < 0 ? v.reverse() : v }); } }
      P.print = [[[R[0][0], R[0][1], R[1][1]], [0.3, 0.3, 0.4], 4]];
      return P;
    },
    elephant() {
      const P = part("tail", "body", [0, 42, -44]);
      tube(P, [[2, 2.4, 2.4, 0, 0], [-12, 1.8, 1.8, 0, -7], [-22, 1.5, 1.5, 0, -8]], ["a", "a"]);
      const t = [0, -36, -9], q = [[4, -24, -5], [4, -24, -12], [-4, -24, -12], [-4, -24, -5]], top = [0, -20, -8];
      for (let j = 0; j < 4; j++) for (const [a, b, c] of [[q[j], q[(j + 1) % 4], t], [q[j], q[(j + 1) % 4], top]]) { const v = [a, b, c]; P.polys.push({ c: "b", v: dot(normal(v), sub(mid(v), [0, -26, -8.500])) < 0 ? v.reverse() : v }); }
      return P;
    },
  };
  // 背上的一排（恐龍）
  function ridge() {
    const P = part("ridge", "body", [0, 0, 0]);
    for (const [z0, z1, y0, y1, h] of [[6, -9, 49, 50, 15], [-9, -24, 50, 49, 17], [-24, -38, 49, 45, 14]]) for (const s of [1, -1]) { const v = [[s * 2.4, y0 - 1, z0], [s * 2.4, y1 - 1, z1], [0, (y0 + y1) / 2 + h, (z0 + z1) / 2 - 3]]; P.polys.push({ c: "s", v: normal(v)[0] * s < 0 ? v.reverse() : v }); }
    return P;
  }
  // 圍巾：繞一圈，前面打結，兩條垂下來
  function scarf(kind, sits) {
    const P = part("scarf", "body", [0, 0, 0]), n = 9, w = FORM[kind].w, up = [], lo = [], cy = sits ? 37 : 40, cz = sits ? 2 : 13;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), y = cy - 5 * c; up.push([s * 15.5 * w, y + 5, cz + c * 14.5]); lo.push([s * 19 * w, y - 5, cz + c * 18]); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, c = [0, cy, cz]; let v = [up[i], up[j], lo[j], lo[i]]; if (dot(normal(v), sub(mid(v), c)) < 0) v = v.reverse(); P.polys.push({ c: "s", v }); }
    const k = [7 * w, cy - 10, cz + 18], tail = (dx, l, dz) => { const v = [[k[0] - 3.4, k[1] + 3, k[2]], [k[0] + 3.4, k[1] + 3, k[2] - 1], [k[0] + dx + 5.4, k[1] - l, k[2] + dz], [k[0] + dx - 3.6, k[1] - l - 3, k[2] + dz + 1]]; P.polys.push({ c: "s", v: normal(v)[2] < 0 ? v.reverse() : v }); };
    tail(5, 14, 3); tail(-3, 11, 4);
    const q = [[k[0] - 5, k[1], k[2] + 2], [k[0], k[1] + 5, k[2] + 2], [k[0] + 5, k[1], k[2] + 1.400], [k[0], k[1] - 5, k[2] + 2.600]]; P.polys.push({ c: "s", v: normal(q)[2] < 0 ? q.reverse() : q });
    return P;
  }
  // 翅膀：像紙飛機，中間一條摺線
  function wing(sits) {
    const P = part("wing", "body", sits ? [7, 38, -9] : [7, 49, -10]), a = [0, 0, 11], b = [0, 0, -13], m = [21, 25, 0], t = [47, 52, -23], e = [41, 27, -31], n = [25, 9, -27];
    const put = (c, v) => P.polys.push({ c, v: normal(v)[0] < 0 ? v.reverse() : v });
    put("w", [a, m, b]); put("w", [b, m, n]); put("w", [m, e, n]); put("w", [m, t, e]);
    return P;
  }
  // 胸前的小燈籠
  function lamp(kind, sits) {
    const P = part("lamp", "body", sits ? [0, 26, 27] : [0, 27, 33]), n = 6, ring = (r, y) => Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; }), R = [ring(3.4, -3), ring(8, -8), ring(8, -15), ring(3.8, -20)];
    R.forEach((r, k) => { if (k + 1 < R.length) for (let i = 0; i < n; i++) { const j = (i + 1) % n, v = [r[i], r[j], R[k + 1][j], R[k + 1][i]]; P.polys.push({ c: "y", v: dot(normal(v), sub(mid(v), [0, -11.500, 0])) < 0 ? v.reverse() : v }); } });
    for (const [r, y0, y1] of [[4, 0, -3], [4.4, -20, -22.500]]) { const a = ring(r, y0), b = ring(r, y1); for (let i = 0; i < n; i++) { const j = (i + 1) % n, v = [a[i], a[j], b[j], b[i]]; P.polys.push({ c: "k", v: dot(normal(v), mid(v)) < 0 ? v.reverse() : v }); } const c = a.slice(); P.polys.push({ c: "k", v: normal(c)[1] < 0 ? c.reverse() : c }); }
    P.polys.push({ c: "k", v: [[-0.7, 8, 0], [0.7, 8, 0], [0.7, 0, 0], [-0.7, 0, 0]] });
    return P;
  }
  // 花紋：小小的星星和菱形，貼在頭、身體、尾巴上
  function prints(P) {
    (P.print || []).forEach(([v, k, r, once], i) => P.spot("h", v, k, r, i % 2 ? { n: 8, star: 0.5, turn: 0.125, mark: "print", once } : { n: 4, turn: 0.25, mark: "print", once, w: 0.86 }));
    return P;
  }

  // ---------- 一張紙 ----------
  function sheet() {
    const P = part("sheet", "", [0, 0, 0]), s = 46, n = 6, at = (i, j) => { const u = (i / n) * 2 - 1, w = (j / n) * 2 - 1, c = Math.max(0, Math.abs(u) + Math.abs(w) - 1.1); return [u * s, 0.6 + c * c * 11, w * s]; }; // 四個角翹一點點
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const v of [[at(i, j), at(i, j + 1), at(i + 1, j)], [at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)]]) P.polys.push({ c: "a", v: normal(v)[1] < 0 ? v.reverse() : v, soft: true });
    // 對角的虛線：下一摺從這裡摺
    for (let i = 0; i < 9; i++) { const a = -0.8 + i * 0.2 - 0.05, b = a + 0.1, h = (u) => { const c = Math.max(0, Math.abs(u) * 2 - 1.1); return 1.1 + c * c * 11; }, w = 0.012; P.polys.push({ c: "#fffaf0", mark: "dash", v: [[(-a - w) * s, h(a), (a - w) * s], [(-a + w) * s, h(a), (a + w) * s], [(-b + w) * s, h(b), (b + w) * s], [(-b - w) * s, h(b), (b - w) * s]].reverse() }); }
    P.polys.slice(-9).forEach((p) => { if (normal(p.v)[1] < 0) p.v.reverse(); });
    return P;
  }

  const KINDS = { fox: "狐狸", rabbit: "兔子", dino: "恐龍", elephant: "小象" };
  // 每一階多了什麼。need：要幾摺（js/pal.js 算）
  const STEPS = ["sheet", "head", "body", "legs", "tail", "scarf", "print", "wings", "gold", "lamp"];
  // 長到第 step 階的樣子：一串部分（上面的先，接在它身上的後）
  function build(kind, step) {
    if (step <= 0 || !HEAD[kind]) return [sheet()];
    const head = HEAD[kind](), top = head[0], sits = step === 2, body = step === 1 ? null : sits ? sit() : stand(kind), out = [];
    if (!body) { top.up = ""; top.at = [0, 13, 0]; top.at[1] -= Math.min(0, ...world(head).flatMap((p) => p.v.map((v) => v[1]))); } // 只有頭：放在桌上（小象的鼻子比較長，墊高一點）
    else {
      out.push(body);
      if (sits) top.at = [0, 46, 6];
      if (step >= 3) out.push(...legs(kind));
      if (step >= 3 && kind === "dino") out.push(ridge());
      if (step >= 4) out.push(TAIL[kind]());
      if (step >= 5) out.push(scarf(kind, sits));
      if (step >= 7) out.push(...pair(wing(sits)));
      if (step >= 9) out.push(lamp(kind, sits));
    }
    out.push(...head);
    if (step >= 6) out.forEach(prints);
    for (const [name, side] of [["eye", 1], ["eye2", -1]]) {
      const mine = top.polys.filter((p) => (p.mark === "eye" || p.mark === "shine") && mid(p.v)[0] * side > 0), c = mid(mine[0].v), e = part(name, "head", c);
      e.polys = mine.map((p) => ({ ...p, v: p.v.map((v) => sub(v, c)) }));
      top.polys = top.polys.filter((p) => !mine.includes(p));
      out.push(e);
    }
    out.gold = step >= 8;
    return out;
  }

  // ---------- 動作 ----------
  const mul = (A, B) => { const o = new Array(12); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) o[i * 4 + j] = A[i * 4] * B[j] + A[i * 4 + 1] * B[4 + j] + A[i * 4 + 2] * B[8 + j]; o[i * 4 + 3] = A[i * 4] * B[3] + A[i * 4 + 1] * B[7] + A[i * 4 + 2] * B[11] + A[i * 4 + 3]; } return o; };
  const run = (A, [x, y, z]) => [A[0] * x + A[1] * y + A[2] * z + A[3], A[4] * x + A[5] * y + A[6] * z + A[7], A[8] * x + A[9] * y + A[10] * z + A[11]];
  // 先縮放，再繞 x、y、z 轉，再移過去
  function trs([x, y, z], [a, b, c] = [0, 0, 0], [p, q, r] = [1, 1, 1]) {
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    return [cb * cc * p, -cb * sc * q, sb * r, x, (sa * sb * cc + ca * sc) * p, (-sa * sb * sc + ca * cc) * q, -sa * cb * r, y, (-ca * sb * cc + sa * sc) * p, (ca * sb * sc + sa * cc) * q, ca * cb * r, z];
  }
  // moves：{ 部分的名字: { r: [轉 x, y, z], s: [放大], t: [移動] } }；root：整隻
  function matrices(parts, moves = {}, root) {
    const M = {};
    for (const p of parts) { const m = moves[p.name] || {}, L0 = trs(m.t ? add(p.at, m.t) : p.at, m.r, m.s); M[p.name] = p.up && M[p.up] ? mul(M[p.up], L0) : root ? mul(root, L0) : L0; }
    return M;
  }
  // 那張紙：對角摺一次（a）、再摺一次（b）。0 是攤平，1 是摺好
  function crease([x, y, z], a, b) {
    const s = Math.SQRT1_2, turn = (u, h, t) => [u * Math.cos(t) - h * Math.sin(t), u * Math.sin(t) + h * Math.cos(t)];
    let u = (x + z) * s, w = (x - z) * s, h = y * (1 - Math.max(a, b)); // 摺下去的時候整張壓平，翹起來的角才不會穿過去
    if (a && u > 0) [u, h] = turn(u, h, a * Math.PI * 0.985);
    if (b && w > 0) [w, h] = turn(w, h, b * Math.PI * 0.97);
    return [(u + w) * s, h, (u - w) * s];
  }
  function world(parts, moves = {}, root) {
    const M = matrices(parts, moves, root), out = [];
    for (const p of parts) {
      const m = moves[p.name] || {};
      if (m.s && Math.abs(m.s[0]) + Math.abs(m.s[1]) < 0.01) continue; // 還沒長出來的
      for (const q of p.polys) out.push({ ...q, part: p.name, v: q.v.map((v) => run(M[p.name], m.fold ? crease(v, ...m.fold) : v)) });
    }
    return out;
  }
  L.PalMesh = { KINDS, STEPS, build, world, matrices, crease, trs, mul, run, vec: { sub, add, dot, cross, len, unit, mid, normal, to } };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/pal-draw.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 紙夥伴畫在畫布上（2026-12-30）。平面：墨線加一塊一塊的顏色；立體：有光、有影子、有紙的纖維。
  // 前後順序用平面切開來排（BSP），從哪一邊看都不會畫錯。不用 WebGL，舊的平板也能畫；大的立體畫面在 js/lab3d.js。
  const M = L.PalMesh, { sub, add, dot, cross, len, unit, mid, normal } = M.vec;
  const EPS = 0.02;

  // ---------- 前後順序 ----------
  function split(list, plane) {
    const [n, d] = plane, front = [], back = [], same = [];
    for (const p of list) {
      const h = p.v.map((q) => dot(q, n) - d);
      let f = 0, b = 0;
      for (const x of h) { if (x > EPS) f++; else if (x < -EPS) b++; }
      if (!f && !b) same.push(p);
      else if (!b) front.push(p);
      else if (!f) back.push(p);
      else {
        const A = [], B = [], ea = [], eb = []; // 切開來的兩塊；e：這一段是不是原來的邊
        for (let i = 0; i < p.v.length; i++) {
          const j = (i + 1) % p.v.length, x = h[i], y = h[j], v = p.v[i], w = p.v[j], e = p.e ? p.e[i] : i;
          if (x >= -EPS) A.push(v);
          if (x <= EPS) B.push(v);
          const cut = (x > EPS && y < -EPS) || (x < -EPS && y > EPS);
          if (cut) {
            const q = add(v, sub(w, v), x / (x - y));
            if (x > EPS) { ea.push(e); A.push(q); ea.push(-1); B.push(q); eb.push(e); }
            else { eb.push(e); B.push(q); eb.push(-1); A.push(q); ea.push(e); }
          } else {
            if (x >= -EPS && y >= -EPS) ea.push(e); else if (x >= -EPS) ea.push(-1);
            if (x <= EPS && y <= EPS) eb.push(e); else if (x <= EPS) eb.push(-1);
          }
        }
        if (A.length > 2) front.push({ ...p, v: A, e: ea });
        if (B.length > 2) back.push({ ...p, v: B, e: eb });
      }
    }
    return { front, back, same };
  }
  function sort(list, eye, out) {
    if (!list.length) return;
    if (list.length === 1) return void out.push(list[0]);
    // 挑一塊切最少別人的
    let best = null, low = 1e9;
    const step = Math.max(1, Math.floor(list.length / 7));
    for (let i = 0; i < list.length; i += step) {
      const n = list[i].n, d = dot(list[i].v[0], n);
      let s = 0, f = 0, b = 0;
      for (const p of list) { let u = 0, w = 0; for (const q of p.v) { const x = dot(q, n) - d; if (x > EPS) u = 1; else if (x < -EPS) w = 1; } if (u && w) s++; else if (u) f++; else if (w) b++; }
      const c = s * 4 + Math.abs(f - b);
      if (c < low) (low = c), (best = [n, d]);
    }
    const { front, back, same } = split(list, best), near = dot(eye, best[0]) - best[1] > 0;
    if (front.length === list.length || back.length === list.length) return void out.push(...list.sort((p, q) => len(sub(mid(q.v), eye)) - len(sub(mid(p.v), eye))));
    sort(near ? back : front, eye, out);
    out.push(...same);
    sort(near ? front : back, eye, out);
  }

  // ---------- 鏡頭 ----------
  // o：{ az 左右轉, el 上下, d 多遠, at 看著哪裡, k 放大, x, y 畫布上的中心 }
  function camera(o) {
    const ca = Math.cos(o.az), sa = Math.sin(o.az), ce = Math.cos(o.el), se = Math.sin(o.el), at = o.at || [0, 0, 0], D = o.d || 620;
    const eye = [at[0] + D * ce * sa, at[1] + D * se, at[2] + D * ce * ca];
    const fw = unit(sub(at, eye)), rt = unit(cross(fw, [0, 1, 0])), up = cross(rt, fw);
    return { eye, at: (p) => { const q = sub(p, eye), z = dot(q, fw), s = (o.k * D) / z; return [o.x + dot(q, rt) * s, o.y - dot(q, up) * s, z]; } };
  }

  // ---------- 顏色 ----------
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const css = (c, a) => `rgb(${c.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255)).join(" ")}${a === undefined ? "" : " / " + a})`;
  const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  const PAPERS = [
    { id: "persimmon", name: "柿子", a: "#ea7a43", b: "#8c3a1d", s: "#2f7f86" },
    { id: "mustard", name: "芥末", a: "#efb93f", b: "#99641a", s: "#3f6fa8" },
    { id: "pine", name: "松綠", a: "#5fa886", b: "#235844", s: "#d8573c" },
    { id: "lake", name: "湖水", a: "#5b9fcb", b: "#234f77", s: "#e9a63c" },
    { id: "sakura", name: "櫻花", a: "#f09bab", b: "#a34a63", s: "#4f8f7a" },
    { id: "wisteria", name: "紫藤", a: "#9b88cc", b: "#4d3d82", s: "#e58a4a" },
  ];
  const tint = (paper) => ({ a: paper.a, b: paper.b, s: paper.s, w: "#fffaf0", p: paper.id === "sakura" ? "#cf5f78" : "#f4a79c", k: "#231f20", h: "#ffffff", y: "#ffd77a", d: "#e2b24a" });

  // ---------- 桌上的東西 ----------
  // 六張色紙插在木座上：第 i 張的四個角（立體的桌子也用這個，兩邊擺得一樣）
  const FAN = { cx: -246, cz: -224, h: 24, side: 112 };
  function fanSheet(i) {
    const a = (2.5 - i) * 0.235, c = Math.cos(a), s = Math.sin(a), q = FAN.side / 2;
    return [[-q, 0], [q, 0], [q, FAN.side], [-q, FAN.side]].map(([u, v]) => [FAN.cx + u * c - v * s, Math.max(3, 15 + u * s + v * c), FAN.cz + i * 3.2]); // 下面的角藏在木座後面
  }
  const JAR = { x: 212, z: -236 }; // 裝紙星星的玻璃罐

  // ---------- 畫 ----------
  const INK = "#10302c";
  function draw(ctx, polys, cam, o = {}) {
    // o：{ paper 哪一張色紙, solid 立體的光, gold 金色的摺線, line 墨線多粗, how(p) 這一塊怎麼畫：""、"pale"（淡淡的）、"dash"（只畫虛線）、"red"（白底紅線）、"line"（只畫線） }
    const C = tint(o.paper || PAPERS[0]), solid = o.solid, how = o.how || (() => ""), list = polys.map((p) => ({ ...p, n: normal(p.v) })), out = [];
    // 哪些邊是兩塊紙共用的：兩塊都看得到就是摺線，只看得到一塊就是輪廓
    const key = (p) => p.map((x) => Math.round(x * 4)).join(), edges = new Map();
    for (const p of list) if (p.soft) { p.face = dot(sub(cam.eye, p.v[0]), p.n) > 0; p.line = p.v.map((v, i) => (Math.max(Math.abs(v[0]), Math.abs(v[2])) > 45.9 && Math.max(Math.abs(p.v[(i + 1) % 3][0]), Math.abs(p.v[(i + 1) % 3][2])) > 45.9 && (Math.abs(v[0] - p.v[(i + 1) % 3][0]) < 0.1 || Math.abs(v[2] - p.v[(i + 1) % 3][2]) < 0.1) ? 2 : 0)); }
    for (const p of list) { if (p.mark || p.soft) continue; p.face = dot(sub(cam.eye, p.v[0]), p.n) > 0; for (let i = 0; i < p.v.length; i++) { const a = key(p.v[i]), b = key(p.v[(i + 1) % p.v.length]), k = a < b ? a + "|" + b : b + "|" + a; (edges.get(k) || edges.set(k, []).get(k)).push(p); } }
    for (const p of list) if (!p.mark && !p.soft) p.line = p.v.map((v, i) => { const a = key(v), b = key(p.v[(i + 1) % p.v.length]), q = edges.get(a < b ? a + "|" + b : b + "|" + a); if (q.length < 2) return 2; const [x, y] = q; if (x.face !== y.face) return 2; const m = q[0] === p ? q[1] : q[0], bend = dot(sub(mid(m.v), mid(p.v)), p.n); return dot(m.n, p.n) > 0.996 ? 0 : bend < 0 ? 1 : -1; });
    sort(list, cam.eye, out);
    const key1 = unit([-0.62, 0.95, 0.66]), sky = unit([0.5, 0.7, 0.35]);
    ctx.lineJoin = ctx.lineCap = "round";
    const lw = o.line || 2.2;
    for (const p of out) {
      const q = p.v.map(cam.at), front = dot(sub(cam.eye, p.v[0]), p.n) > 0;
      if (p.mark && !front) continue;
      const path = () => { ctx.beginPath(); q.forEach((v, i) => (i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1]))); ctx.closePath(); };
      let c = hex(p.mark || front ? C[p.c] || p.c : p.c === "w" ? C.a : C.w);
      const n = front ? p.n : p.n.map((x) => -x), look = how(p);
      path();
      if (look === "dash" || look === "line") {
        if (p.mark) continue;
        ctx.save();
        ctx.setLineDash(look === "dash" ? [lw * 2.4, lw * 2.1] : []);
        ctx.strokeStyle = look === "dash" ? o.accent || "#cf4a2b" : "rgb(16 48 44 / 0.34)";
        ctx.lineWidth = look === "dash" ? lw * 0.9 : lw * 0.6;
        for (let i = 0; i < q.length; i++) { const e = p.e ? p.e[i] : i, w = e < 0 ? 0 : p.line[e], a = q[i], b = q[(i + 1) % q.length]; if (w !== 2) continue; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
        ctx.restore();
        continue;
      }
      if (look === "red") {
        ctx.fillStyle = "#fffdf6"; ctx.fill();
        for (let i = 0; i < q.length; i++) { const e = p.e ? p.e[i] : i, w = e < 0 ? 0 : p.mark ? 2 : p.line[e], a = q[i], b = q[(i + 1) % q.length]; if (w !== 2) continue; ctx.strokeStyle = "#cf4a2b"; ctx.lineWidth = lw * 0.8; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
        continue;
      }
      if (look === "pale") {
        ctx.fillStyle = p.mark === "eye" ? "rgb(16 48 44 / 0.5)" : p.mark ? "rgb(16 48 44 / 0)" : "#fffdf6";
        ctx.fill();
        if (p.line) for (let i = 0; i < q.length; i++) { const e = p.e ? p.e[i] : i, w = e < 0 ? 0 : p.line[e], a = q[i], b = q[(i + 1) % q.length]; if (!w) continue; ctx.strokeStyle = w === 2 ? "rgb(16 48 44 / 0.62)" : "rgb(16 48 44 / 0.2)"; ctx.lineWidth = w === 2 ? lw * 0.8 : lw * 0.45; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
        continue;
      }
      if (solid && p.c !== "k" && p.c !== "h" && p.c !== "y") {
        const kd = dot(n, key1), lit = 0.74 + 0.36 * Math.max(0, kd) + 0.08 * Math.max(0, dot(n, sky)) - 0.06 * Math.max(0, -kd), warm = mix([0.93, 0.95, 1.03], [1.03, 1, 0.95], Math.max(0, Math.min(1, kd * 0.7 + 0.5)));
        const f = (k) => css(c.map((x, i) => x * k * warm[i]));
        const ys = q.map((v) => v[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), gr = ctx.createLinearGradient(0, y0, 0, y1);
        gr.addColorStop(0, f(lit * 1.05));
        gr.addColorStop(1, f(lit * 0.9));
        ctx.fillStyle = gr;
      } else {
        if (!solid && !p.mark) c = mix(c, hex(p.c === "a" ? C.b : "#8d8f7c"), Math.max(0, 0.3 - 0.3 * Math.max(0, dot(n, key1))) * (p.c === "w" ? 0.6 : 0.8));
        ctx.fillStyle = css(c);
      }
      ctx.fill();
      if (!p.mark || p.mark === "inner" || p.mark === "nose") { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.8; ctx.stroke(); }
      if (p.line) for (let i = 0; i < q.length; i++) {
        const e = p.e ? p.e[i] : i, w = e < 0 ? 0 : p.line[e];
        if (!w) continue;
        const a = q[i], b = q[(i + 1) % q.length];
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
        if (o.gold && w !== 2 && !p.soft) { ctx.strokeStyle = solid ? "#e9b957" : "#e3a52c"; ctx.lineWidth = lw * (solid ? 0.62 : 0.8); }
        else if (solid) { ctx.strokeStyle = w === -1 ? "rgb(60 30 10 / 0.28)" : "rgb(255 255 255 / 0.5)"; ctx.lineWidth = w === -1 ? 1 : 1.1; }
        else { ctx.strokeStyle = w === 2 ? INK : "rgb(16 48 44 / 0.5)"; ctx.lineWidth = w === 2 ? lw : lw * 0.55; }
        ctx.stroke();
      }
    }
  }
  L.PalDraw = { sort, camera, draw, PAPERS, tint, FAN, fanSheet, JAR };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/pal-move.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 紙夥伴的動作（2026-12-30）：眨眼、抖耳朵、跳、走路、搖尾巴、拍翅膀、往手指的方向看、長大。
  // 只算每個部分轉多少、移多少，畫面交給 js/pal-draw.js（平面）或 js/lab3d.js（立體）。
  // 沒有動作的時候就停著不畫（省電），隔幾秒自己動一下。
  const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3, back = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; // back：超過一點再回來
  const bump = (t) => Math.sin(clamp(t) * PI);
  const EARS = ["ear", "ear2"], LEGS = ["legF", "legF2", "legB", "legB2"], WINGS = ["wing", "wing2"];
  // 每個動作：長度（毫秒），和在 t（0–1）的時候每個部分怎麼動
  const CLIPS = {
    blink: [170, (t, m) => { const k = 1 - 0.92 * bump(t); for (const e of ["eye", "eye2"]) m.s(e, 1, k); }],
    wink: [420, (t, m) => m.s("eye", 1, 1 - 0.92 * clamp(bump(t) * 1.8))],
    ear: [520, (t, m, o) => { const a = Math.sin(t * PI * 5) * (1 - t) * 0.3; m.r(o.side ? "ear2" : "ear", 0, 0, o.side ? a : -a); }],
    wag: [1300, (t, m) => { const a = Math.sin(t * PI * 8) * Math.sin(t * PI); m.r("tail", 0, a * 0.62, 0); m.r("body", 0, a * 0.05, 0); }],
    nod: [760, (t, m) => m.r("head", Math.sin(t * PI * 2) * 0.24 * (1 - t * 0.5), 0, 0)],
    tilt: [1100, (t, m, o) => m.r("head", 0, 0, (o.side ? -1 : 1) * 0.26 * ease(clamp(t * 4)) * (1 - ease(clamp((t - 0.7) / 0.3))))],
    no: [820, (t, m) => m.r("head", 0, Math.sin(t * PI * 5) * 0.32 * (1 - t), 0)],
    hop: [640, (t, m, o) => {
      const h = o.h || 26, a = clamp(t / 0.2), b = clamp((t - 0.2) / 0.52), c = clamp((t - 0.72) / 0.28), air = b > 0 && b < 1;
      const y = air ? 4 * b * (1 - b) * h : 0, q = t < 0.2 ? -0.2 * bump(a * 0.5) : t < 0.72 ? 0.13 * Math.cos(b * PI) : -0.17 * bump(c); // 蹲、伸長、落地再蹲
      m.root[1] += y; m.squash += q;
      const lag = air ? (b - 0.5) * 0.9 : 0;
      EARS.forEach((e, i) => m.r(e, lag * 0.5, 0, (i ? 1 : -1) * lag * 0.22)); m.r("tail", lag * 0.7, 0, 0);
      LEGS.forEach((e, i) => m.r(e, air ? (i < 2 ? -0.5 : 0.5) * bump(b) : 0, 0, 0));
      WINGS.forEach((e, i) => m.r(e, 0, 0, (i ? -1 : 1) * (air ? Math.sin(b * PI * 3) * 0.6 : 0)));
      m.r("trunk", lag * 0.6, 0, 0); m.r("scarf", lag * 0.1, 0, 0); m.r("lamp", lag * 0.8, 0, 0);
    }],
    turn: [900, (t, m) => { const k = ease(t); m.yaw += k * PI * 2; m.root[1] += bump(t) * 20; m.squash += 0.08 * Math.sin(t * PI * 2); WINGS.forEach((e, i) => m.r(e, 0, 0, (i ? -1 : 1) * Math.sin(t * PI * 6) * 0.5)); }],
    dance: [2400, (t, m) => {
      const a = Math.sin(t * PI * 10), e = clamp(t * 8) * clamp((1 - t) * 8);
      m.lean += a * 0.16 * e; m.root[1] += Math.abs(a) * 9 * e; m.r("head", 0, 0, -a * 0.2 * e); m.r("tail", 0, a * 0.7 * e, 0);
      EARS.forEach((k, i) => m.r(k, 0, 0, (i ? 1 : -1) * a * 0.24 * e)); LEGS.forEach((k, i) => m.r(k, (i % 3 ? 1 : -1) * a * 0.34 * e, 0, 0)); m.r("trunk", -0.7 * e + a * 0.2 * e, 0, 0); WINGS.forEach((k, i) => m.r(k, 0, 0, (i ? -1 : 1) * Math.sin(t * PI * 20) * 0.4 * e)); m.r("lamp", 0, 0, a * 0.4 * e);
    }],
    fly: [3200, (t, m) => {
      const e = ease(clamp(t * 3.4)) * ease(clamp((1 - t) * 3.4)), f = Math.sin(t * PI * 22);
      m.root[1] += e * 34 + Math.sin(t * PI * 6) * 3 * e; WINGS.forEach((k, i) => m.r(k, 0, 0, (i ? -1 : 1) * (0.1 + f * 0.62) * e)); LEGS.forEach((k, i) => m.r(k, (i < 2 ? -0.5 : 0.6) * e, 0, 0)); m.r("tail", -0.3 * e, 0, 0); m.r("lamp", 0.2 * e, 0, Math.sin(t * PI * 9) * 0.3 * e); m.pitch += -0.1 * e;
    }],
    walk: [2600, (t, m, o) => {
      const e = clamp(t * 7) * clamp((1 - t) * 7), a = t * PI * 2 * 5;
      LEGS.forEach((k, i) => m.r(k, Math.sin(a + (i === 0 || i === 3 ? 0 : PI)) * 0.52 * e, 0, 0));
      m.root[1] += Math.abs(Math.sin(a)) * 2.6 * e; m.lean += Math.sin(a) * 0.035 * e; m.r("head", 0, 0, Math.sin(a) * -0.05 * e); m.r("tail", 0, Math.sin(a) * 0.24 * e, 0); m.r("lamp", 0, 0, Math.sin(a) * 0.24 * e);
      if (o.path) { const p = o.path(ease(t)); m.root[0] += p[0]; m.root[2] += p[1]; m.yaw += p[2] || 0; }
    }],
    // 紙還沒摺的時候：一個角掀起來招招手
    flap: [1300, (t, m) => { const a = bump(t) * (0.2 + 0.09 * Math.sin(t * PI * 7)); m.fold = [Math.max(m.fold ? m.fold[0] : 0, a), 0]; }],
    // 一張紙對摺、再對摺，跳起來變成頭
    fold: [2100, (t, m) => { const a = ease(clamp(t / 0.36)), b = ease(clamp((t - 0.4) / 0.3)), c = clamp((t - 0.72) / 0.28); m.fold = [a, b]; m.root[1] += c * c * 60; m.yaw += c * 5; m.squash -= c * 0.5; m.size *= 1 - 0.75 * c; }],
    // 新長出來的部分：一個接一個，轉著打開
    grow: [1500, (t, m, o) => {
      const n = o.names.length;
      o.names.forEach((k, i) => { const s = (i / Math.max(1, n)) * 0.42, u = clamp((t - s) / (1 - s) / 0.62), z = u <= 0 ? 0.001 : back(u); m.s(k, z, z, z); m.r(k, (1 - out(u)) * 1.5, (1 - out(u)) * 2.6, 0); });
      if (o.pop) { const u = clamp(t / 0.5), z = back(u); m.size *= Math.max(0.05, z); m.root[1] += (1 - out(u)) * 60; m.yaw += (1 - out(u)) * -4; }
      m.squash += 0.1 * Math.sin(t * PI * 3) * (1 - t); m.root[1] += bump(clamp(t * 1.6)) * 8;
    }],
  };

  class Actor {
    constructor(o = {}) {
      this.still = Boolean(o.still);
      this.random = o.random || Math.random;
      this.clips = [];
      this.eye = [0, 0]; // 現在看哪裡（左右、上下，-1 到 1）
      this.want = [0, 0];
      this.next = 0;
      this.set(o.kind || "fox", o.step || 0);
    }
    set(kind, step) {
      this.kind = kind;
      this.step = step;
      this.parts = L.PalMesh.build(kind, step);
      this.has = new Set(this.parts.map((p) => p.name));
    }
    // 做一個動作。回傳做完的時候會通知的 Promise
    play(name, o = {}) {
      const c = CLIPS[name];
      if (!c || this.still) return Promise.resolve();
      return new Promise((done) => this.clips.push({ name, len: (o.ms || c[0]) , fn: c[1], o, done, t0: null, wait: o.wait || 0 }));
    }
    busy(name) { return this.clips.some((c) => !name || c.name === name); }
    stop() { this.clips.splice(0).forEach((c) => c.done()); }
    look(x, y) { this.want = [clamp(x, -1, 1), clamp(y, -1, 1)]; }
    // 從第幾階長到第幾階：回傳長完
    async grow(kind, from, to) {
      const names = (k) => new Set(L.PalMesh.build(kind, k).map((p) => p.name));
      this.stop();
      if (this.still) return this.set(kind, to);
      if (from <= 0) { this.set(kind, 0); await this.play("fold"); from = 0; }
      const old = from > 0 ? names(from) : new Set();
      this.set(kind, to);
      const fresh = this.parts.map((p) => p.name).filter((n) => !old.has(n) && !(from > 0 && n === "body" && old.has("body")));
      await this.play("grow", { names: from > 0 ? fresh : fresh.filter((n) => n !== "head" && n !== "body"), pop: from <= 0, ms: 1200 + fresh.length * 60 });
      this.play("hop"); this.play("wag");
    }
    // 自己動一下：眨眼最多，偶爾抖耳朵、歪頭、搖尾巴
    idle(now) {
      if (this.still || now < this.next || this.clips.length) return;
      const r = this.random(), side = this.random() < 0.5;
      if (!this.step) this.play("flap");
      else if (r < 0.52) { this.play("blink"); if (this.random() < 0.3) this.play("blink", { wait: 260 }); }
      else if (r < 0.7) this.play("ear", { side });
      else if (r < 0.84) this.play(this.has.has("tail") ? "wag" : "tilt", { side });
      else this.play("tilt", { side });
      this.next = now + 2200 + this.random() * 3600;
    }
    // 算這一刻的樣子：{ moves, root, moving }
    tick(now) {
      this.now = now;
      const moves = {}, M = L.PalMesh, get = (n) => moves[n] || (moves[n] = { r: [0, 0, 0], s: [1, 1, 1] });
      const m = {
        root: [0, 0, 0], yaw: 0, pitch: 0, lean: 0, squash: 0, size: 1, fold: null,
        r: (n, x, y, z) => { if (!this.has.has(n)) return; const q = get(n).r; q[0] += x; q[1] += y; q[2] += z; },
        s: (n, x, y, z = 1) => { if (!this.has.has(n)) return; const q = get(n).s; q[0] *= x; q[1] *= y; q[2] *= z; },
      };
      let moving = false;
      for (let i = 0; i < 2; i++) { const d = this.want[i] - this.eye[i]; if (Math.abs(d) > 0.004) (this.eye[i] += d * (this.still ? 1 : 0.14)), (moving = true); }
      m.r("head", -this.eye[1] * 0.24, this.eye[0] * 0.5, 0);
      for (const c of this.clips.slice()) {
        if (c.t0 === null) c.t0 = now + c.wait;
        const t = (now - c.t0) / c.len;
        if (t < 0) { moving = true; continue; }
        if (t >= 1) { this.clips.splice(this.clips.indexOf(c), 1); c.done(); if (!c.o.keep) { moving = true; continue; } }
        c.fn(clamp(t), m, c.o);
        moving = true;
      }
      if (m.fold) get("sheet").fold = m.fold;
      const w = 1 - m.squash * 0.5, h = 1 + m.squash;
      const root = M.mul(M.trs(m.root, [m.pitch, m.yaw, m.lean]), M.trs([0, 0, 0], [0, 0, 0], [w * m.size, h * m.size, w * m.size]));
      return { moves, root, moving, at: m.root };
    }
  }
  L.PalMove = { Actor, CLIPS };
})(typeof window !== "undefined" ? window : globalThis);
;
/* ---- js/pal-ui.js ---- */
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 紙夥伴的畫面（2026-12-30）：#pal 一整頁、「今天」的卡片、練習做完的那一行、小鎮裡跟著走的那一隻。
  // 平面用畫布畫（js/pal-draw.js），舊的平板也能用；選「立體」的人，桌上是一隻真的紙摺動物（js/lab3d.js，要用才載入）。
  // 規則在 js/pal.js：摺數從學習紀錄算出來，這裡只負責給人看。
  // d：{ icon, E, sid, tot, solid(), state(), mutate(fn), notice(文字), go(網址), zh(文字), quiet() }
  const P = L.Pal,
    M = L.PalMesh,
    D = L.PalDraw;
  const KINDS = M ? M.KINDS : {};
  const nameOf = (pal) => pal.n || "紙" + KINDS[pal.k];
  // 每一階多了什麼：接在「再 12 摺，」後面的、長出來以後說的、步驟圖下面寫的
  const NEXT = ["", "長出頭來", "長出身體", "長出四隻腳", "長出尾巴", "圍上圍巾", "身上會有花紋", "長出翅膀", "摺線變成金色", "提起一盞燈籠"];
  const GREW = ["", "長出頭來了", "長出身體了", "長出四隻腳了", "長出尾巴了", "圍上圍巾了", "身上有花紋了", "長出翅膀了", "摺線變成金色了", "提起燈籠了"];
  const STEP = ["一張紙", "頭", "身體", "四隻腳", "尾巴", "圍巾", "花紋", "翅膀", "金色摺線", "燈籠"];
  const nextLine = (q) => (q.next === null ? `再 ${q.left} 摺，多一顆紙星星` : `再 ${q.left} 摺，${NEXT[q.step + 1]}`);
  // 現在可以做什麼、會多幾摺
  function wayLine(w) {
    if (w.id === "fix") return { t: `以前答錯的 ${w.count} 題`, s: "現在答對，一題多一摺" };
    if (w.id === "words") return { t: `${w.n} 個舊字`, s: "還記得的，一個多一摺" };
    if (w.id === "math") return { t: `再挑戰「${w.title}」`, s: `上次差 ${w.n} 題全對` };
    return { t: "讀一個新的單元", s: "答對幾題，就多幾摺" };
  }
  const RULES = [
    ["單字、寫字", "隔幾天再考還記得，一個多一摺"],
    ["國小教室、數學、故事", "答對一題多一摺，算最好的那一次"],
    ["以前答錯的題目", "後來答對了，一樣多一摺"],
    ["音樂教室", "會彈一句多一摺，鋼琴和空靈鼓分開算"],
    ["動腦、課程", "多闖過一關多一摺，讀懂一個概念多兩摺"],
  ];
  // 風琴摺：這一階要摺的分成幾格、摺好幾格
  function pleats(q) {
    const a = q.next === null ? q.n - (q.n % P.STAR) : q.from,
      all = q.next === null ? P.STAR : q.next - q.from,
      have = q.n - a,
      m = Math.min(all, 20);
    return { m, on: have <= 0 ? 0 : Math.max(1, Math.min(m - 1, Math.floor((have / all) * m))) };
  }
  function strip(q) {
    const { m, on } = pleats(q), w = 300 / m, h = 26, up = 9;
    let out = "";
    for (let i = 0; i < m; i++) {
      const x = i * w, a = i % 2 ? up : 0, b = i % 2 ? 0 : up, f = (v) => Number(v.toFixed(2));
      out += `<path class="${i < on ? (i % 2 ? "b" : "a") : "e"}" d="M${f(x)} ${a}L${f(x + w)} ${b}V${b + h}L${f(x)} ${a + h}Z"/>`;
    }
    return `<svg class="pl-strip" viewBox="-2 -2 304 ${h + up + 4}" preserveAspectRatio="none" aria-hidden="true">${out}</svg>`;
  }

  // ---------- 練習做完的那一行 ----------
  // 這個孩子上次說到幾摺；做完一組，說多了幾摺。同一個畫面重畫的時候，說一樣的
  let who = () => null, // app.js 給的：現在是誰（和上面的 d 一樣）
    told = { sid: "", n: 0, more: 0 };
  const setup = (fn) => (who = fn);
  function watch() {
    const d = who();
    if (!d) return;
    const n = P.look(d.state(), d.sid).n;
    if (told.sid !== d.sid) told = { sid: d.sid, n, more: 0 };
  }
  const reset = () => { const d = who(); if (d) told = { sid: d.sid, n: P.look(d.state(), d.sid).n, more: 0 }; };
  function line(fresh = true) {
    const d = who();
    if (!d || d.adult) return "";
    const q = P.look(d.state(), d.sid);
    if (told.sid !== d.sid) told = { sid: d.sid, n: q.n, more: 0 };
    if (fresh) told = { sid: d.sid, n: q.n, more: q.n - told.n };
    if (!q.pal || told.more <= 0) return "";
    const up = q.step > q.seen;
    return `<a class="pl-line${up ? " is-up" : ""}" href="#pal" style="${tone(q.pal.c)}">${fig(q.pal, up ? q.seen : q.step, { live: 1, act: "hop", solid: d.solid(), frame: "fit" })}<span><b>${d.E(nameOf(q.pal))}多了 ${told.more} 摺</b><small>${up ? "他長大了，去看看" : nextLine(q)}</small></span></a>`;
  }

  // ---------- 一隻小小的（放在哪裡都可以的標籤） ----------
  // <pal-fig k="fox" s="4" c="0">：k 哪一種、s 第幾階、c 第幾張紙、mode（next 下一步用虛線、later 只有淡淡的線）、solid 有光影、live 自己會動、act 一出來先做的動作、frame（fit 剛好放滿、foot 剛好放滿而且腳踩在最下面；不寫就每一階用同一個框，看得出長大）
  const fig = (pal, s, o = {}) =>
    `<pal-fig k="${pal.k}" s="${s}" c="${pal.c}"${o.mode ? ` mode="${o.mode}"` : ""}${o.solid ? " solid" : ""}${o.live ? " live" : ""}${o.act ? ` act="${o.act}"` : ""}${o.frame ? ` frame="${o.frame}"` : ""}${o.az !== undefined ? ` az="${o.az}"` : ""}${o.cls ? ` class="${o.cls}"` : ""} aria-hidden="true"></pal-fig>`;
  const SIDE = { elephant: 0.98 }; // 從哪一邊看：小象的尾巴在後面，要多轉一點才看得到
  const sideOf = (el) => (el.hasAttribute("az") ? Number(el.getAttribute("az")) : SIDE[el.kind] || 0.62);
  const tone = (c) => { const p = D.PAPERS[c] || D.PAPERS[0]; return `--pa:${p.a};--pb:${p.b};--ps:${p.s};--pw:${WALL[c] || WALL[0]}`; };
  const WALL = ["#fbdfc9", "#fbeab6", "#cfe7d6", "#cae2f2", "#fbdbe1", "#e0d7f2"]; // 牆壁、卡片的底色：每張紙淡淡的樣子

  if (typeof document === "undefined") {
    L.PalUI = { nameOf, nextLine, wayLine, pleats, strip, NEXT, GREW, STEP };
    return;
  }

  const calm = () => Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const sfx = (n, k) => L.Sfx && L.Sfx.play(n, k);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const dprOf = () => Math.min(2, g.devicePixelRatio || 1);
  const TAU = Math.PI * 2;

  // 投影以後的外框（放大一倍、畫布中心在 0,0 的時候）
  const boxes = new Map();
  function boxOf(kind, step, az, el) {
    const key = [kind, step, az.toFixed(2), el.toFixed(2)].join();
    if (!boxes.has(key)) {
      const cam = D.camera({ az, el, at: [0, 40, 0], k: 1, x: 0, y: 0 }), b = [1e9, 1e9, -1e9, -1e9];
      for (const p of M.world(M.build(kind, step))) for (const v of p.v) { const q = cam.at(v); b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }
      boxes.set(key, b);
    }
    return boxes.get(key);
  }
  // 影子：腳下一塊
  function shade(ctx, cam, r, x, z, high, solid) {
    ctx.beginPath();
    for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU, q = cam.at([x + Math.cos(a) * r * 0.92 + (solid ? 7 : 0), 0, z + Math.sin(a) * r]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
    ctx.closePath();
    ctx.fillStyle = `rgb(${solid ? "38 26 18" : "16 48 44"} / ${(Math.max(0.05, 1 - high / 90) * (solid ? 0.2 : 0.15)).toFixed(3)})`;
    ctx.fill();
  }
  const reach = (parts) => (parts[0].name === "sheet" ? 0 : parts.length < 8 && !parts.some((p) => p.name === "legF") ? 27 : 39);
  function paint(ctx, w, h, o) {
    const az = o.az, el = o.el, full = boxOf(o.kind, o.step ? 9 : 0, az, el), b = o.frame ? boxOf(o.kind, o.step, az, el) : full, pad = o.pad === undefined ? 0.06 : o.pad;
    const k = Math.min((w * (1 - pad * 2)) / (b[2] - b[0]), (h * (1 - pad * 2)) / (b[3] - b[1])), top = o.step || o.frame ? b : boxOf(o.kind, 9, az, el);
    const x = w / 2 - ((b[0] + b[2]) / 2) * k, y = o.frame === "fit" ? h / 2 - ((b[1] + b[3]) / 2) * k : h * (1 - pad) - top[3] * k; // 同一個框的時候，腳都踩在同一條線上
    const cam = D.camera({ az, el, at: [0, 40, 0], k, x, y }), t = o.pose || { moves: {}, root: null, at: [0, 0, 0] };
    const polys = M.world(o.parts, t.moves, t.root || undefined), r = reach(o.parts), lw = o.line || Math.max(1.1, Math.min(3.4, 2.6 * k));
    if (r && !o.mode) shade(ctx, cam, r, 0, o.parts[0].name === "head" ? 0 : -6, t.at[1], o.solid);
    const old = o.mode === "next" ? new Set(o.step ? M.build(o.kind, o.step - 1).map((p) => p.name) : []) : null;
    const how = !o.mode ? undefined : o.mode === "later" ? () => "line" : (p) => (p.mark === "print" ? (o.step === 6 ? "red" : "pale") : old.has(p.part) ? "pale" : p.part === "lamp" ? "red" : "dash"); // 燈籠太小，虛線會糊成一團：用紅線畫
    D.draw(ctx, polys, cam, { paper: D.PAPERS[o.paper], gold: o.parts.gold && o.mode !== "later", line: lw, solid: o.solid, how });
    if (o.mode === "next") {
      if (o.step === 8) return gild(ctx, polys, cam, lw);
      arrow(ctx, polys.filter((p) => (o.step === 6 ? p.mark === "print" : !old.has(p.part))), cam, w, h, lw);
    }
  }
  // 摺線變成金色的那一步：摺線用虛線描一遍
  function gild(ctx, polys, cam, lw) {
    D.draw(ctx, polys.filter((p) => !p.mark), cam, { line: lw * 0.9, how: () => "dash", accent: "#c98a1a" });
  }
  // 摺紙圖上的箭頭：一條彎彎的線，指著新的那一塊
  function arrow(ctx, polys, cam, w, h, lw) {
    if (!polys.length) return;
    const pts = polys.flatMap((p) => p.v.map(cam.at)), cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cy = pts.reduce((a, q) => a + q[1], 0) / pts.length;
    const side = cx > w / 2 ? 1 : -1, x0 = Math.min(w - 12, Math.max(12, cx + side * w * 0.21)), y0 = Math.max(16, cy - h * 0.2), mx = (cx + x0) / 2 + side * 6, my = Math.min(cy, y0) - h * 0.09, ex = cx + side * 15, ey = cy - 5;
    const a = Math.atan2(ey - my, ex - mx), s = lw * 4.4;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = "#10302c";
    ctx.lineWidth = lw;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, ex - Math.cos(a) * s * 0.8, ey - Math.sin(a) * s * 0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex - Math.cos(a - 0.42) * s, ey - Math.sin(a - 0.42) * s); ctx.lineTo(ex - Math.cos(a + 0.42) * s, ey - Math.sin(a + 0.42) * s); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  if (g.customElements && !g.customElements.get("pal-fig")) {
    const seen = g.IntersectionObserver ? new g.IntersectionObserver((list) => list.forEach((e) => { e.target.near = e.isIntersecting; if (e.isIntersecting) e.target.wake(); })) : null;
    class Fig extends g.HTMLElement {
      static get observedAttributes() { return ["k", "s", "c", "mode", "solid", "az"]; }
      connectedCallback() {
        if (!this.canvas) { this.canvas = document.createElement("canvas"); this.append(this.canvas); }
        this.actor = this.hasAttribute("live") ? new L.PalMove.Actor({ still: calm() }) : null;
        this.near = !seen;
        this.dress();
        this.ro = g.ResizeObserver ? new g.ResizeObserver(() => this.draw()) : null;
        if (this.ro) this.ro.observe(this);
        else g.requestAnimationFrame(() => this.draw());
        if (seen && this.actor) seen.observe(this);
        const act = this.getAttribute("act");
        if (this.actor && act) this.actor.play(act, { wait: 320 });
      }
      disconnectedCallback() { if (this.ro) this.ro.disconnect(); if (seen) seen.unobserve(this); cancelAnimationFrame(this.raf); clearTimeout(this.timer); this.raf = 0; this.w = 0; }
      attributeChangedCallback() { if (this.canvas && this.isConnected) { this.dress(); this.draw(true); } }
      dress() {
        this.kind = KINDS[this.getAttribute("k")] ? this.getAttribute("k") : "fox";
        this.step = Math.max(0, Math.min(9, Number(this.getAttribute("s")) || 0));
        this.paper = Math.max(0, Math.min(P.COLORS - 1, Number(this.getAttribute("c")) || 0));
        if (this.actor) this.actor.set(this.kind, this.step);
        this.parts = this.actor ? this.actor.parts : M.build(this.kind, this.step);
      }
      draw(force) {
        const w = this.clientWidth, h = this.clientHeight, z = dprOf();
        if (!w || !h) return;
        const same = this.w === w && this.h === h && this.z === z;
        if (same && !force && !this.actor) return;
        if (!same) { Object.assign(this, { w, h, z }); this.canvas.width = Math.round(w * z); this.canvas.height = Math.round(h * z); }
        const ctx = this.canvas.getContext("2d");
        ctx.setTransform(z, 0, 0, z, 0, 0);
        ctx.clearRect(0, 0, w, h);
        paint(ctx, w, h, { kind: this.kind, step: this.step, paper: this.paper, parts: this.parts, mode: this.getAttribute("mode") || "", solid: this.hasAttribute("solid"), frame: this.getAttribute("frame") || "", az: sideOf(this), el: 0.2, pad: this.actor ? 0.1 : 0.05, pose: this.pose });
        if (this.actor) this.wake();
      }
      wake() { if (this.actor && !this.raf && this.isConnected) this.raf = requestAnimationFrame((t) => this.tick(t)); }
      tick(now) {
        this.raf = 0;
        if (!this.isConnected || !this.w) return;
        clearTimeout(this.timer);
        if (!document.hidden && this.near) this.actor.idle(now);
        const t = this.actor.tick(now);
        if (t.moving || !this.pose || this.pose.moving) { this.pose = t; this.parts = this.actor.parts; const c = this.canvas.getContext("2d"); c.setTransform(this.z, 0, 0, this.z, 0, 0); c.clearRect(0, 0, this.w, this.h); paint(c, this.w, this.h, { kind: this.kind, step: this.step, paper: this.paper, parts: this.parts, mode: "", solid: this.hasAttribute("solid"), frame: this.getAttribute("frame") || "", az: sideOf(this), el: 0.2, pad: 0.1, pose: t }); }
        if (t.moving) this.wake();
        else if (this.near && !this.actor.still) this.timer = setTimeout(() => this.wake(), 320);
      }
      play(name, o) { if (!this.actor) return Promise.resolve(); const p = this.actor.play(name, o); this.wake(); return p; }
      grow(to) { if (!this.actor) return Promise.resolve(); const p = this.actor.grow(this.kind, this.step, to); this.step = to; this.wake(); return p; } // 長到第幾階
    }
    g.customElements.define("pal-fig", Fig);
  }

  // ---------- 平面的桌子（和 js/lab3d.js 的 pal() 一樣的用法） ----------
  const K = 2.1; // 夥伴的一個單位是桌上的幾個單位（和 tools/lab3d/src/pal.js 一樣）
  class Flat {
    constructor(host, o) {
      this.host = host;
      this.o = o;
      this.canvas = document.createElement("canvas");
      this.canvas.className = "pal-canvas";
      this.canvas.setAttribute("aria-hidden", "true");
      host.append(this.canvas);
      this.actor = new L.PalMove.Actor({ kind: o.kind, step: o.step, still: calm() });
      this.view = { el: 0.2, d: 1180, y: 112, x: 0, ...(o.view || {}) };
      this.yaw = this.home = o.yaw === undefined ? 0.5 : o.yaw;
      this.paper = o.paper || 0;
      this.stars = o.stars || 0;
      this.spin = 0;
      this.dirty = true;
      this.ab = new AbortController();
      const on = (k, f) => host.addEventListener(k, f, { signal: this.ab.signal });
      on("pointerdown", (e) => { if (e.target.closest("button,a,input")) return; this.drag = { x: e.clientX, s: e.clientX, y: e.clientY }; this.spin = 0; });
      on("pointermove", (e) => {
        const b = this.canvas.getBoundingClientRect(), g0 = this.drag;
        if (!g0) { if (e.pointerType === "mouse") { this.actor.look((e.clientX - b.left - b.width / 2 - this.off) / (b.width / 2) - Math.sin(this.yaw) * 0.7, (b.top + b.height * 0.42 - e.clientY) / (b.height / 2)); this.wake(); } return; }
        if (Math.hypot(e.clientX - g0.s, e.clientY - g0.y) > 7) g0.moved = true;
        if (g0.moved) { const d = (e.clientX - g0.x) * 0.011; this.yaw += d; this.spin = this.actor.still ? 0 : d * 0.7; this.touched = performance.now(); this.dirty = true; this.wake(); }
        g0.x = e.clientX;
      });
      on("pointerup", (e) => { const q = this.drag; this.drag = null; if (q && !q.moved && o.onTap) { const k = this.hit(e); if (k) o.onTap(k); } this.wake(); });
      on("pointercancel", () => (this.drag = null));
      on("pointerleave", () => { this.actor.look(0, 0); this.wake(); });
      this.ro = new ResizeObserver(() => { this.dirty = true; this.wake(); });
      this.ro.observe(host);
      this.wake();
    }
    wake() { if (!this.raf && !this.dead) this.raf = requestAnimationFrame((t) => this.frame(t)); }
    frame(now) {
      this.raf = 0;
      if (this.dead) return;
      if (!this.canvas.isConnected) return this.dispose();
      clearTimeout(this.timer);
      const A = this.actor;
      if (!document.hidden) A.idle(now);
      const t = A.tick(now);
      let more = t.moving || this.dirty;
      if (!this.drag && Math.abs(this.spin) > 0.0006) (this.yaw += this.spin), (this.spin *= 0.93), (more = true);
      if (!this.drag && !A.still && this.touched && now - this.touched > 2600) { const d = ((((this.home - this.yaw + Math.PI) % TAU) + TAU) % TAU) - Math.PI; if (Math.abs(d) > 0.01) (this.yaw += d * 0.07), (more = true); else this.touched = 0; }
      this.dirty = false;
      if (more) { this.draw(t); this.wake(); }
      else if (!A.still) this.timer = setTimeout(() => this.wake(), 260);
    }
    camera(w, h) {
      const v = this.view, d = v.d / K / Math.min(1, (w / h) * (v.fitw || 0.78));
      this.off = 0;
      const cam = D.camera({ az: 0, el: v.el, d, at: [(v.x || 0) / K, v.y / K, 0], k: h / 2 / (d * Math.tan((12 * Math.PI) / 180)), x: w / 2, y: h / 2 });
      this.off = cam.at([0, 40, 0])[0] - w / 2;
      return cam;
    }
    draw(t) {
      const w = this.host.clientWidth || 600, h = this.host.clientHeight || 400, z = dprOf(), c = this.canvas;
      if (c.width !== Math.round(w * z) || c.height !== Math.round(h * z)) { c.width = Math.round(w * z); c.height = Math.round(h * z); }
      const x = c.getContext("2d"), cam = (this.cam = this.camera(w, h)), at = (a, b, q) => cam.at([a / K, b / K, q / K]), INK = "#10302c", lw = Math.max(2, Math.min(3.6, h / 190));
      x.setTransform(z, 0, 0, z, 0, 0);
      x.clearRect(0, 0, w, h);
      x.lineJoin = x.lineCap = "round";
      const poly = (pts, fill, line = lw, ink = INK) => { x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); if (fill) (x.fillStyle = fill), x.fill(); if (line) (x.strokeStyle = ink), (x.lineWidth = line), x.stroke(); };
      // 桌子
      const back = at(0, 0, -470)[1], front = at(0, 0, -430)[1];
      x.fillStyle = "#e3b57c"; x.fillRect(0, back, w, h - back);
      x.fillStyle = "#c98f52"; x.fillRect(0, back, w, Math.max(4, (front - back) * 0.6));
      x.strokeStyle = INK; x.lineWidth = lw; x.beginPath(); x.moveTo(-9, back); x.lineTo(w + 9, back); x.stroke();
      x.strokeStyle = "rgb(120 74 30 / 0.34)"; x.lineWidth = lw * 0.7;
      for (let i = 0; i < 9; i++) { const zz = -360 + i * 78, y = at(0, 0, zz)[1], a = ((i * 0.618) % 1) * w * 0.7 - 30, b = a + w * (0.18 + ((i * 0.377) % 1) * 0.34); if (y > h + 9) break; x.beginPath(); x.moveTo(a, y); x.quadraticCurveTo((a + b) / 2, y + 3, b, y); x.stroke(); }
      // 色紙：插在木座上，像一手牌
      const { cx: fx, cz: fz, h: fh } = D.FAN;
      this.fan = D.PAPERS.map((p, i) => { const q = D.fanSheet(i).map(([a, b, c]) => at(a, b, c)); poly(q, p.a, lw); return q; });
      const block = (x0, x1, y1, z0, z1) => { poly([at(x0, y1, z0), at(x1, y1, z0), at(x1, y1, z1), at(x0, y1, z1)], "#c98f52", lw); poly([at(x0, 0, z1), at(x1, 0, z1), at(x1, y1, z1), at(x0, y1, z1)], "#b47a40", lw); };
      block(fx - 66, fx + 66, fh, fz + 4, fz + 38);
      // 玻璃罐和紙星星
      const { x: jx, z: jz } = D.JAR, ring = (r, y) => Array.from({ length: 36 }, (_, i) => at(jx + Math.cos((i / 36) * TAU) * r, y, jz + Math.sin((i / 36) * TAU) * r));
      const bottom = ring(50, 2), top = ring(50, 106), neck = ring(41, 122), hull = (a, b) => { const lo = a.slice(0, 19), hi = b.slice(18).concat(b.slice(0, 1)); return lo.concat(hi); }; // 前半圈在下、後半圈在上
      this.jar = [Math.min(...bottom.map((q) => q[0])), Math.min(...neck.map((q) => q[1])) - 16, Math.max(...bottom.map((q) => q[0])), Math.max(...bottom.map((q) => q[1]))];
      poly(hull(bottom, top), "#f3fbf8", 0);
      const n = Math.min(70, this.stars), s = 9.6 * (at(jx + 1, 0, jz)[0] - at(jx, 0, jz)[0]);
      const pile = Array.from({ length: n }, (_, i) => { const layer = Math.floor(i / 7), k = i % 7, a = k * 1.047 + layer * 0.62, r = k === 6 ? 0 : 29; return { q: at(jx + Math.cos(a) * r, 9 + layer * 10.4 + (k === 6 ? 3 : 0), jz + Math.sin(a) * r), i }; }).sort((a, b) => a.q[2] < b.q[2] ? 1 : -1);
      for (const { q, i } of pile) poly(Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * TAU + i * 0.9, r = k % 2 ? s * 0.56 : s; return [q[0] + Math.sin(a) * r, q[1] - Math.cos(a) * r]; }), D.PAPERS[(i * 5 + (i >> 2)) % 6].a, lw * 0.42);
      poly(hull(bottom, top), "rgb(255 255 255 / 0.22)", lw);
      poly(hull(top, neck), "rgb(255 255 255 / 0.5)", lw);
      poly(hull(ring(39, 118), ring(39, 134)), "#d9a866", lw);
      x.strokeStyle = "#ffffff"; x.lineWidth = lw * 1.6; x.beginPath(); const g1 = at(jx - 34, 26, jz + 34), g2 = at(jx - 34, 86, jz + 34); x.moveTo(g1[0], g1[1]); x.lineTo(g2[0], g2[1]); x.stroke();
      // 剪下來的小紙片
      [[-130, 96, 0.5, 3], [148, 128, 1.9, 4], [208, 70, 2.8, 1], [-232, 40, 0.9, 5], [90, 170, 4.1, 0]].forEach(([a, b, r, k]) => poly([[0, 0], [9, 15], [17, 2]].map(([u, v]) => at(a + u * Math.cos(r) + v * Math.sin(r), 0.6, b - u * Math.sin(r) + v * Math.cos(r))), D.PAPERS[k].a, lw * 0.4));
      // 夥伴
      const A = this.actor, root = M.mul(M.trs([0, 0, 0], [0, this.yaw, 0], [1, 1, 1]), t.root), r = reach(A.parts);
      if (r) shade(x, cam, r, t.at[0], t.at[2], t.at[1], false);
      this.polys = M.world(A.parts, t.moves, root);
      D.draw(x, this.polys, cam, { paper: D.PAPERS[this.paper], gold: A.parts.gold, line: lw * 1.05 });
    }
    hit(e) {
      const b = this.canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, cam = this.cam;
      if (!cam) return "";
      const inside = (q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
      let best = null;
      for (const p of this.polys || []) { const q = p.v.map(cam.at); if (!inside(q)) continue; const far = q.reduce((a, v) => a + v[2], 0) / q.length - (p.mark ? 2 : 0); if (!best || far < best.far) best = { far, part: p.part }; }
      if (best) return best.part;
      const j = this.jar;
      if (j && x > j[0] && x < j[2] && y > j[1] && y < j[3]) return "jar";
      for (let i = (this.fan || []).length - 1; i >= 0; i--) if (inside(this.fan[i])) return "paper:" + i;
      return "";
    }
    play(name, o) { const p = this.actor.play(name, o); this.wake(); return p; }
    grow(kind, a, b) { const p = this.actor.grow(kind, a, b); this.wake(); return p; }
    set(q = {}) { const A = this.actor; if (q.kind !== undefined || q.step !== undefined) A.set(q.kind || A.kind, q.step === undefined ? A.step : q.step); if (q.paper !== undefined) this.paper = q.paper; if (q.stars !== undefined) this.stars = q.stars; if (q.yaw !== undefined) this.home = this.yaw = q.yaw; this.dirty = true; this.wake(); }
    turn(d) { this.yaw += d; this.touched = performance.now(); this.dirty = true; this.wake(); }
    aim(q) { Object.assign(this.view, q); this.dirty = true; this.wake(); }
    full() { this.draw(this.actor.tick(performance.now())); return this.canvas; }
    dispose() { if (this.dead) return; this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.timer); this.ro.disconnect(); this.ab.abort(); this.canvas.remove(); }
  }

  // ---------- 立體的桌子：要用才載入 ----------
  let ok3 = null, engine = null;
  function can() {
    if (ok3 !== null) return ok3;
    try {
      const x = document.createElement("canvas").getContext("webgl2");
      ok3 = Boolean(x && (x.getExtension("EXT_color_buffer_float") || x.getExtension("EXT_color_buffer_half_float")));
      const lose = x && x.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
    } catch (_) {
      ok3 = false;
    }
    return ok3;
  }
  function load3() {
    if (!engine)
      engine = new Promise((ok, no) => {
        const go = () => { g.LAB3.setBase("js/lab3d/"); g.LAB3.load().then(() => ok(g.LAB3), no); };
        if (g.LAB3) return go();
        const s = document.createElement("script");
        s.src = "js/lab3d.js";
        s.onload = go;
        s.onerror = () => (s.remove(), no(Error("沒有 lab3d.js")));
        document.head.append(s);
      }).catch((e) => ((engine = null), Promise.reject(e)));
    return engine;
  }

  // ---------- 一整頁 ----------
  let live = null; // 現在開著的這一頁
  function leave() {
    if (!live) return;
    live.dead = true;
    clearTimeout(live.saying);
    if (live.stage) live.stage.dispose();
    live = null;
  }
  const kindsHTML = (now, c, tot) =>
    `<div class="pl-kinds" role="group" aria-label="選一種動物">${P.KIND.map((k) => `<button type="button" data-kind="${k}" aria-pressed="${k === now}"${tot ? ` aria-label="${KINDS[k]}"` : ""}>${fig({ k, c }, 4, { frame: "fit" })}${tot ? "" : `<b>${KINDS[k]}</b>`}</button>`).join("")}</div>`;
  const papersHTML = (now) =>
    `<div class="pl-papers" role="group" aria-label="選一張色紙">${D.PAPERS.map((p, i) => `<button type="button" data-paper="${i}" aria-pressed="${i === now}" aria-label="${p.name}色的紙"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M3 3H30L45 18V45H3Z" fill="${p.a}"/><path d="M30 3V18H45Z" fill="#fffaf0"/></svg></button>`).join("")}</div>`;

  function page(root, d) {
    leave();
    const me = (live = { root, d, stage: null, dead: false, pick: null, taps: [], busy: false });
    const solid = d.solid() && can(), q = P.look(d.state(), d.sid);
    if (!q.pal) me.pick = { k: "fox", c: 0 };
    const pal = q.pal || me.pick;
    root.innerHTML =
      `<div class="pl ${solid ? "is-3d" : "is-flat"}${d.tot ? " is-tot" : ""}" style="${tone(pal.c)}"><section class="pl-stage"><div class="pl-host" tabindex="0" role="img"></div>` +
      `<svg class="pl-flags" viewBox="0 0 1200 74" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M-10 8Q600 66 1210 8" fill="none"/>${Array.from({ length: 24 }, (_, i) => { const t = (i + 0.5) / 24, x = -10 + t * 1220, y = 8 + 4 * t * (1 - t) * 29, r = (0.5 - t) * -5.4; return `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-r).toFixed(1)})" d="M-19 0H19L0 33Z" fill="${D.PAPERS[(i * 5) % 6].a}"/>`; }).join("")}</svg>` +
      (d.tot ? `<a class="pl-home" href="#home" aria-label="回到大圖首頁">${HOUSE}</a><button type="button" class="pl-again" aria-label="再聽一次">${d.icon("speaker")}</button>` : "") +
      `<p class="pl-say zy-on" role="status"></p><header class="pl-tag zy-on"></header><section class="pl-panel"></section></section><div class="pl-more zy-on zy-btn"></div></div>`;
    me.box = root.firstElementChild;
    me.host = root.querySelector(".pl-host");
    me.solid = solid;
    fill(me);
    open(me, solid);
    keys(me);
    const again = root.querySelector(".pl-again");
    if (again) again.onclick = () => (sfx("pop"), speak(me));
    if (d.tot) setTimeout(() => !me.dead && !me.busy && speak(me), 420);
    return me;
  }
  const HOUSE = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 12 4.5l8 7M6.5 10v9.5h11V10M10 19.5v-5h4v5"/></svg>';
  const now = (me) => P.look(me.d.state(), me.d.sid);
  // 看著哪裡：寬的畫面右邊有一張紙，夥伴往左邊站
  function viewOf(me) {
    const w = me.host.clientWidth, h = me.host.clientHeight, side = me.root.querySelector(".pl-panel"), beside = g.getComputedStyle(side).position === "absolute";
    const px = h / 2 / (1180 * Math.tan((12 * Math.PI) / 180)) * Math.min(1, (w / h) * 0.78);
    const x = beside ? Math.min(190, (w - side.offsetLeft) / 2 / px) : 0;
    me.box.style.setProperty("--cx", `${Math.round(w / 2 - x * px)}px`); // 名牌和說的話，放在他前面
    return { x, y: beside ? 112 : 104 };
  }
  async function open(me, solid) {
    const { d, host } = me, q = now(me), pal = q.pal || me.pick, grown = q.pal ? q.seen : 4;
    const o = { lib: L, kind: pal.k, step: grown, paper: pal.c, stars: q.pal ? q.stars : 0, view: viewOf(me), onTap: (k) => tap(me, k), lost: () => { if (me.dead) return; me.stage = null; ok3 = false; me.solid = false; me.box.classList.replace("is-3d", "is-flat"); open(me, false); } };
    if (solid) {
      try {
        const X = await load3();
        if (me.dead || live !== me) return;
        me.stage = X.pal(host, o);
      } catch (_) {
        if (me.dead || live !== me) return;
        me.solid = false;
        me.box.classList.replace("is-3d", "is-flat");
      }
    }
    if (!me.stage) me.stage = new Flat(host, o);
    me.box.classList.add("is-on");
    me.ro = new ResizeObserver(() => me.stage && !me.dead && me.stage.aim(viewOf(me)));
    me.ro.observe(host);
    if (q.pal && q.step > q.seen) grow(me, q.seen, q.step, false);
  }

  // 紙牌（名字、幾摺）、右邊那張紙、下面的步驟圖
  function fill(me) {
    const { d, root } = me, q = now(me), E = d.E, tag = root.querySelector(".pl-tag"), panel = root.querySelector(".pl-panel"), more = root.querySelector(".pl-more"), pal = q.pal;
    me.host.setAttribute("aria-label", pal ? `${nameOf(pal)}：用${D.PAPERS[pal.c].name}色的紙摺的${KINDS[pal.k]}，現在有 ${q.n} 摺。方向鍵可以轉，空白鍵摸摸他` : "桌上的紙夥伴。方向鍵可以轉，空白鍵摸摸他");
    if (!pal) {
      tag.hidden = true;
      panel.className = "pl-panel is-pick zy-on zy-btn";
      panel.setAttribute("aria-labelledby", "pl-h");
      panel.innerHTML = `<h1 id="pl-h" tabindex="-1"${d.tot ? ' class="visually-hidden"' : ""}>摺一個紙夥伴</h1>${d.tot ? "" : '<p class="pl-lead">你每學會一樣，他就多一摺，慢慢長大</p>'}${kindsHTML(me.pick.k, me.pick.c, d.tot)}${papersHTML(me.pick.c)}<button type="button" class="${d.tot ? "pl-go is-round" : "button big pl-go"}"${d.tot ? ' aria-label="就是他"' : ""}>${d.tot ? d.icon("check") : "就是他，開始摺"}</button>`;
      more.innerHTML = "";
      bindChoices(me, panel);
      panel.querySelector(".pl-go").onclick = () => begin(me);
      return;
    }
    tag.hidden = Boolean(d.tot);
    tag.innerHTML = d.tot ? "" : `<h1 tabindex="-1">${E(nameOf(pal))}</h1><p><b class="pl-count">${q.n}</b> 摺${q.gain ? `<span>今天多了 ${q.gain} 摺</span>` : ""}</p>`;
    panel.className = "pl-panel is-next zy-on zy-btn";
    panel.setAttribute("aria-labelledby", "pl-next-h");
    const to = q.next === null ? 9 : q.step + 1, ways = d.tot ? [] : P.ways(d.state(), d.sid).slice(0, 3);
    if (!d.tot && ways.length < 3) ways.push({ id: "new", href: "#unit" });
    panel.innerHTML =
      `<div class="pl-dia">${q.next === null ? fig(pal, 9) : fig(pal, to, { mode: "next" })}<i>${to + 1}</i></div><h2 id="pl-next-h"${d.tot ? ' class="visually-hidden"' : ""}>${nextLine(q)}</h2>${strip(q)}` +
      (d.tot ? "" : `<ul class="pl-ways">${ways.map((w) => { const x = wayLine(w); return `<li><a href="${w.href}"><b>${E(x.t)}</b><small>${E(x.s)}</small>${d.icon("arrow")}</a></li>`; }).join("")}</ul>`);
    if (d.tot) return void (more.innerHTML = `<section class="pl-change">${kindsHTML(pal.k, pal.c, true)}${papersHTML(pal.c)}</section>`), bindChoices(me, more);
    // 每一階是哪一天長出來的（選他以前就學會的，沒有日子）
    const days = P.of(d.state(), d.sid).days, list = Object.keys(days).sort(), day = (k) => { if (P.NEED[k] <= pal.b) return ""; const x = list.find((z) => days[z].n >= P.NEED[k]); return x ? `${Number(x.slice(5, 7))} 月 ${Number(x.slice(8))} 日` : ""; };
    more.innerHTML =
      `<section class="pl-steps" aria-labelledby="pl-steps-h"><h2 id="pl-steps-h">${E(nameOf(pal))}是這樣摺出來的</h2><ol>${STEP.map((t, i) => { const at = i <= q.step ? "done" : i === q.step + 1 ? "next" : "later"; return `<li class="is-${at}">${fig(pal, i, { mode: at === "done" ? "" : at })}<b>${t}</b><small>${at === "done" ? day(i) || (i ? `${P.NEED[i]} 摺` : "從這裡開始") : `${P.NEED[i]} 摺`}</small></li>`; }).join("")}</ol></section>` +
      `<div class="pl-two"><section class="pl-change" aria-labelledby="pl-change-h"><h2 id="pl-change-h">換一種動物、換一張紙</h2><p>學會的都跟著他，換了也不會變小</p>${kindsHTML(pal.k, pal.c)}${papersHTML(pal.c)}<form class="pl-name"><label for="pl-name">他叫什麼名字？</label><span><input id="pl-name" type="text" maxlength="${P.NAME_MAX}" autocomplete="off" value="${E(pal.n)}" placeholder="${E("紙" + KINDS[pal.k])}"><button type="submit" class="button">存起來</button></span></form></section>` +
      `<section class="pl-rule" aria-labelledby="pl-rule-h"><h2 id="pl-rule-h">怎樣會多一摺</h2><dl>${RULES.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl><p>同一題一直做，不會一直多。忘記了也不會變小，再學會就好</p></section></div>`;
    bindChoices(me, more);
    more.querySelector(".pl-name").onsubmit = (e) => {
      e.preventDefault();
      const input = more.querySelector("#pl-name");
      try { d.mutate((s) => P.choose(s, d.sid, { n: input.value })); } catch (err) { return d.notice(err.message, true); }
      input.blur();
      fill(me);
      sfx("stamp");
      say(me, `他叫${nameOf(now(me).pal)}`);
      me.stage.play("nod");
      me.box.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
    };
  }
  function bindChoices(me, box) {
    box.querySelectorAll("[data-kind]").forEach((b) => (b.onclick = () => change(me, { k: b.dataset.kind })));
    box.querySelectorAll("[data-paper]").forEach((b) => (b.onclick = () => change(me, { c: Number(b.dataset.paper) })));
  }
  // 換一種、換一張紙
  function change(me, what) {
    if (me.busy) return;
    const { d } = me, q = now(me), old = q.pal || me.pick, next = { ...old, ...what };
    if (next.k === old.k && next.c === old.c) return;
    if (q.pal) {
      try { d.mutate((s) => P.choose(s, d.sid, what)); } catch (e) { return d.notice(e.message, true); }
    } else me.pick = { k: next.k, c: next.c };
    me.box.setAttribute("style", tone(next.c));
    me.root.querySelectorAll("[data-kind]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kind === next.k)));
    me.root.querySelectorAll("[data-paper]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.paper) === next.c)));
    me.root.querySelectorAll("pal-fig").forEach((f) => { f.setAttribute("c", next.c); if (!f.closest("[data-kind]")) f.setAttribute("k", next.k); });
    if (me.stage) { me.stage.set({ kind: next.k, paper: next.c }); me.stage.play(me.stage.actor.step ? "turn" : "flap"); }
    sfx("flip");
    say(me, what.c === undefined ? KINDS[next.k] : `${D.PAPERS[next.c].name}色的紙`);
    if (d.tot) d.zh(what.c === undefined ? KINDS[next.k] : `${D.PAPERS[next.c].name}色`);
    else if (q.pal) { const h = me.root.querySelector(".pl-tag h1"), s = me.root.querySelector(".pl-steps h2"), n = nameOf(now(me).pal); if (h) h.textContent = n; if (s) s.textContent = `${n}是這樣摺出來的`; }
  }
  // 就是他：從一張紙開始，一摺一摺摺到現在學會的樣子
  async function begin(me) {
    if (me.busy || !me.stage) return;
    const { d } = me;
    try { d.mutate((s) => P.choose(s, d.sid, me.pick)); } catch (e) { return d.notice(e.message, true); }
    sfx("stamp");
    me.stage.set({ step: 0, stars: 0 });
    fill(me);
    const h = me.root.querySelector(d.tot ? ".pl-host" : ".pl-tag h1");
    if (h) h.focus({ preventScroll: true });
    if (me.box.getBoundingClientRect().top < 0) me.box.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
    const q = now(me);
    if (!q.step) { say(me, d.tot ? "" : `這張紙還沒摺。${nextLine(q)}`, 6000); if (d.tot) speak(me); return void me.stage.play("flap"); }
    await wait(calm() ? 0 : 700);
    if (!me.dead) await grow(me, 0, q.step, true);
  }
  async function grow(me, from, to, first) {
    const { d } = me, q = now(me), n = nameOf(q.pal);
    me.busy = true;
    me.box.classList.add("is-growing");
    say(me, first ? "你以前學會的，都摺進去了" : `${n}${GREW[to]}`, 9000);
    if (d.tot) d.zh(first ? "你學會的，都摺進去了。" : `你看，他${GREW[to]}！`);
    if (first) count(me, q.n);
    if (from <= 0) { sfx("flip"); setTimeout(() => !me.dead && sfx("flip"), 860); setTimeout(() => !me.dead && sfx("flip"), 1560); }
    const pop = from <= 0 ? 2150 : 80;
    for (let i = 0; i < Math.min(5, Math.max(2, to - from)); i++) setTimeout(() => !me.dead && sfx("pop"), pop + i * 170);
    if (calm()) me.stage.set({ step: to });
    else await me.stage.grow(q.pal.k, from, to);
    if (me.dead) return;
    me.stage.set({ stars: q.stars });
    sfx("done");
    if (L.Joy && L.Joy.confetti && !calm()) L.Joy.confetti(me.host);
    try { d.mutate((s) => P.seen(s, d.sid, to)); } catch (_) { /* 沒存到，下次打開再長一次給他看 */ }
    me.busy = false;
    me.box.classList.remove("is-growing");
    fill(me);
  }
  // 摺數從 0 往上跑
  function count(me, n) {
    const el = me.root.querySelector(".pl-count");
    if (!el || calm() || n < 2) return;
    const t0 = performance.now(), len = 3600;
    (function go(t) { if (me.dead || !el.isConnected) return; const k = Math.min(1, Math.max(0, (t - t0) / len)), e = 1 - (1 - k) ** 3; el.textContent = Math.round(n * e); if (k < 1) requestAnimationFrame(go); })(t0);
  }
  function say(me, text, ms = 3200) {
    const p = me.root.querySelector(".pl-say");
    if (!p || me.d.tot) return;
    clearTimeout(me.saying);
    p.textContent = text;
    p.classList.toggle("is-on", Boolean(text));
    me.saying = setTimeout(() => p.classList.remove("is-on"), ms);
  }
  // 大圖版：都用說的
  function speak(me) {
    const q = now(me);
    me.d.quiet();
    me.d.zh(!q.pal ? "挑一隻你喜歡的動物，再挑一張紙。好了就按打勾。" : q.next === null ? "再多學一點，罐子裡就會多一顆紙星星。" : `再多學會一點，他就${NEXT[q.step + 1]}了。`);
  }
  // 點他的哪裡，就動哪裡；一直點，他就跳起舞來
  const ACT = { sheet: "flap", head: "nod", eye: "wink", eye2: "wink", ear: "ear", ear2: "ear", trunk: "nod", body: "hop", legF: "hop", legF2: "hop", legB: "hop", legB2: "hop", ridge: "wag", tail: "wag", scarf: "turn", wing: "fly", wing2: "fly", lamp: "tilt" };
  const SOUND = { flap: "flip", nod: "ooh", wink: "pop", ear: "giggle", hop: "boing", wag: "giggle", turn: "flip", fly: "slide", tilt: "ooh", dance: "claps" };
  function tap(me, what) {
    if (me.busy || !me.stage) return;
    if (what.startsWith("paper:")) return change(me, { c: Number(what.slice(6)) });
    if (what === "jar") { const n = now(me).stars; sfx(n ? "star" : "ting"); say(me, n ? `${n} 顆紙星星。每 ${P.STAR} 摺一顆` : `每 ${P.STAR} 摺，罐子裡就多一顆紙星星`); if (me.d.tot) me.d.zh(n ? `有 ${n} 顆星星。` : "罐子還是空的。"); return; }
    const t = performance.now();
    me.taps = me.taps.filter((x) => t - x < 2400).concat(t);
    let act = ACT[what] || "hop";
    if (me.taps.length >= 5 && me.stage.actor.step > 1) (act = "dance"), (me.taps = []);
    if (me.stage.actor.busy(act)) return;
    sfx(SOUND[act]);
    me.stage.play(act, { side: what.endsWith("2") });
  }
  function keys(me) {
    me.host.addEventListener("keydown", (e) => {
      if (!me.stage) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); me.stage.turn(e.key === "ArrowLeft" ? -0.35 : 0.35); }
      else if (e.key === " " || e.key === "Enter") { e.preventDefault(); tap(me, ["body", "ear", "tail", "wing", "head"].filter((x) => me.stage.actor.has.has(x))[me.taps.length % 5] || "sheet"); }
    });
  }

  // ---------- 「今天」的卡片 ----------
  function card(d) {
    const q = P.look(d.state(), d.sid), pal = q.pal;
    if (!pal) return `<a class="td-pal is-new" href="#pal" style="${tone(1)}"><span class="td-text"><small>紙夥伴</small><b>摺一隻自己的動物</b><span>學會的越多，他長得越大</span></span><span class="td-pals" aria-hidden="true">${P.KIND.map((k, i) => fig({ k, c: [0, 4, 2, 3][i] }, 4, { solid: d.solid(), frame: "fit", az: [0.62, 0.3, -0.3, -0.6][i] })).join("")}</span></a>`;
    const up = q.step > q.seen;
    return `<a class="td-pal${up ? " is-up" : ""}" href="#pal" style="${tone(pal.c)}"><span class="td-text"><small>紙夥伴</small><b>${d.E(nameOf(pal))}</b><span>${up ? "他長大了，去看看" : nextLine(q)}</span></span>${fig(pal, up ? q.seen : q.step, { live: 1, solid: d.solid() })}${strip(q)}</a>`;
  }
  // 大圖版首頁下面的圓圈：他的夥伴；還沒選的話，是一張等著摺的紙
  function door(d) {
    const q = P.look(d.state(), d.sid), pal = q.pal || { k: "fox", c: 1 };
    return `<a class="tt-pal${q.step > q.seen && q.pal ? " is-up" : ""}" href="#pal" data-go="pal" style="${tone(pal.c)}" aria-label="${q.pal ? d.E(nameOf(pal)) : "摺一個紙夥伴"}">${fig(pal, q.pal ? Math.min(q.step, q.seen) : 0, { live: 1, solid: d.solid(), frame: "fit" })}</a>`;
  }

  L.PalUI = { nameOf, nextLine, wayLine, pleats, strip, NEXT, GREW, STEP, setup, watch, reset, line, page, leave, card, door, fig, tone, can };
})(typeof window !== "undefined" ? window : globalThis);
;
