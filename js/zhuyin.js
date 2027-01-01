(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 注音（2026-12-23）：替國字標上注音。
  // 資料在 js/zhuyin-data.js：每個字平常的讀音，加上讀音不一樣的詞（破音字、輕聲）。
  // 做法：先把一句話切成最少的詞，照詞的讀音標；剩下的單字用平常的讀音，再看前後文處理
  //   「的／地／得／著／了」這些常用的破音字，最後處理「一」和「不」的變調。
  // 「一」「不」照教育部《國語辭典簡編本》的說明：
  //   一：表示數字、第幾、放在詞尾標 ㄧ；在第四聲前面標 ㄧˊ；其他標 ㄧˋ。
  //   夾在重複的動詞中間（看一看、想一想），辭典標 ㄧ，學校的課本照變調標（秤一秤 ㄧˊ、想一想 ㄧˋ），這裡跟課本一樣。
  //   不：在第四聲前面標 ㄅㄨˊ，其他標 ㄅㄨˋ。
  const HAN = /[\u3400-\u4dbf\u4e00-\u9fff]/;
  const CODE = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
  let base = null; // 字 → 平常的讀音
  let words = null; // 詞 → { z: 每個字的讀音, k: 多常見（數字越小越常見） }
  let single = null; // 字 → 單獨出現時多常見
  let longest = 0;
  const RARE = 21; // 沒列到的字
  // 辭典的詞庫沒有、或會切錯的（世說新語的人名和地名，2026-12-25）：字的讀音、詞的讀音
  const MORE =
    "剡 ㄕㄢˋ|岇 ㄤˊ|李子 ㄌㄧˇ ˙ㄗ|蓆子 ㄒㄧˊ ˙ㄗ|華歆 ㄏㄨㄚˋ ㄒㄧㄣ|周處 ㄓㄡ ㄔㄨˇ|老子 ㄌㄠˇ ㄗˇ|小時了了 ㄒㄧㄠˇ ㄕˊ ㄌㄧㄠˇ ㄌㄧㄠˇ|相國府 ㄒㄧㄤˋ ㄍㄨㄛˊ ㄈㄨˇ|朝聞夕死 ㄓㄠ ㄨㄣˊ ㄒㄧˋ ㄙˇ|乘興而來 ㄔㄥˊ ㄒㄧㄥˋ ㄦˊ ㄌㄞˊ|興盡而返 ㄒㄧㄥˋ ㄐㄧㄣˋ ㄦˊ ㄈㄢˇ|當夜 ㄉㄤˋ ㄧㄝˋ" +
    // 第二到第十卷：人名和書裡的詞
    "|惔 ㄊㄢˊ|渹 ㄑㄧㄥˋ|㡓 ㄎㄨㄣ|顧和 ㄍㄨˋ ㄏㄜˊ|酈食其 ㄌㄧˋ ㄧˋ ㄐㄧ|車騎 ㄐㄩ ㄐㄧˋ|僕射 ㄆㄨˊ ㄧㄝˋ|不相屬 ㄅㄨˋ ㄒㄧㄤ ㄓㄨˇ|的盧 ㄉㄧˋ ㄌㄨˊ|長物 ㄓㄤˋ ㄨˋ|傖父 ㄘㄤ ㄈㄨˇ|傍若無人 ㄆㄤˊ ㄖㄨㄛˋ ㄨˊ ㄖㄣˊ|了無怍容 ㄌㄧㄠˇ ㄨˊ ㄗㄨㄛˋ ㄖㄨㄥˊ|椑楯 ㄆㄧˊ ㄉㄨㄣˋ|百行 ㄅㄞˇ ㄒㄧㄥˋ|小差 ㄒㄧㄠˇ ㄔㄞˋ|洮之汰之 ㄊㄠˊ ㄓ ㄊㄞˋ ㄓ|不亦說乎 ㄅㄨˊ ㄧˋ ㄩㄝˋ ㄏㄨ|三都賦 ㄙㄢ ㄉㄨ ㄈㄨˋ|寫三都 ㄒㄧㄝˇ ㄙㄢ ㄉㄨ|南都賦 ㄋㄢˊ ㄉㄨ ㄈㄨˋ|都督 ㄉㄨ ㄉㄨ|天台山 ㄊㄧㄢ ㄊㄞ ㄕㄢ|阿堵 ㄜ ㄉㄨˇ|阿堵物 ㄜ ㄉㄨˇ ㄨˋ|樂廣 ㄩㄝˋ ㄍㄨㄤˇ|會稽 ㄎㄨㄞˋ ㄐㄧ|東阿 ㄉㄨㄥ ㄜ" +
    // 平常的話，詞庫裡沒有或會切錯的
    "|咻 ㄒㄧㄡ|暖暖 ㄋㄨㄢˇ ㄋㄨㄢˇ|睡不著 ㄕㄨㄟˋ ㄅㄨˋ ㄓㄠˊ|太過分 ㄊㄞˋ ㄍㄨㄛˋ ㄈㄣˋ|更夫 ㄍㄥ ㄈㄨ|打更 ㄉㄚˇ ㄍㄥ|五更 ㄨˇ ㄍㄥ|三更 ㄙㄢ ㄍㄥ|吹著火 ㄔㄨㄟ ˙ㄓㄜ ㄏㄨㄛˇ|都更甜 ㄉㄡ ㄍㄥˋ ㄊㄧㄢˊ|回家種 ㄏㄨㄟˊ ㄐㄧㄚ ㄓㄨㄥˋ|調出去 ㄉㄧㄠˋ ㄔㄨ ㄑㄩˋ|池子 ㄔˊ ˙ㄗ|園子 ㄩㄢˊ ˙ㄗ|太太 ㄊㄞˋ ˙ㄊㄞ|小魚兒 ㄒㄧㄠˇ ㄩˊ ㄦˊ|要的不是 ㄧㄠˋ ˙ㄉㄜ ㄅㄨˊ ㄕˋ|它在長 ㄊㄚ ㄗㄞˋ ㄓㄤˇ|長什麼樣子 ㄓㄤˇ ㄕㄣˊ ˙ㄇㄜ ㄧㄤˋ ˙ㄗ|一直長到 ㄧˋ ㄓˊ ㄓㄤˇ ㄉㄠˋ|已經長到 ㄧˇ ㄐㄧㄥ ㄓㄤˇ ㄉㄠˋ|長不出 ㄓㄤˇ ㄅㄨˋ ㄔㄨ|會再長 ㄏㄨㄟˋ ㄗㄞˋ ㄓㄤˇ|長這樣 ㄓㄤˇ ㄓㄜˋ ㄧㄤˋ|長長尾巴 ㄔㄤˊ ㄔㄤˊ ㄨㄟˇ ˙ㄅㄚ|個子 ㄍㄜˋ ˙ㄗ|小個子 ㄒㄧㄠˇ ㄍㄜˋ ˙ㄗ|高個子 ㄍㄠ ㄍㄜˋ ˙ㄗ|啞啞 ㄧㄚ ㄧㄚ" +
    // 「一場」：計算事情經過的（下雨、生病、打仗、作夢）念 ㄔㄤˊ；看電影、比賽念 ㄔㄤˇ
    "|一場雨 ㄧˋ ㄔㄤˊ ㄩˇ|一場夢 ㄧˋ ㄔㄤˊ ㄇㄥˋ|一場大病 ㄧˋ ㄔㄤˊ ㄉㄚˋ ㄅㄧㄥˋ|一場病 ㄧˋ ㄔㄤˊ ㄅㄧㄥˋ|一場大難 ㄧˋ ㄔㄤˊ ㄉㄚˋ ㄋㄢˋ|一場大戰 ㄧˋ ㄔㄤˊ ㄉㄚˋ ㄓㄢˋ|一場仗 ㄧˋ ㄔㄤˊ ㄓㄤˋ|一場又一場的仗 ㄧˋ ㄔㄤˊ ㄧㄡˋ ㄧˋ ㄔㄤˊ ˙ㄉㄜ ㄓㄤˋ|一場很重要的仗 ㄧˋ ㄔㄤˊ ㄏㄣˇ ㄓㄨㄥˋ ㄧㄠˋ ˙ㄉㄜ ㄓㄤˋ|一場很有名的勝仗 ㄧˋ ㄔㄤˊ ㄏㄣˇ ㄧㄡˇ ㄇㄧㄥˊ ˙ㄉㄜ ㄕㄥˋ ㄓㄤˋ|一場最大的仗 ㄧˋ ㄔㄤˊ ㄗㄨㄟˋ ㄉㄚˋ ˙ㄉㄜ ㄓㄤˋ";

  function load(d) {
    d = d || L.ZhuyinData;
    if (!d) return false;
    const syl = d.s.split(" ");
    base = new Map();
    d.c.split("|").forEach((cs, i) => {
      for (const c of cs) base.set(c, syl[i]);
    });
    single = new Map();
    d.f.forEach((cs, k) => {
      for (const c of cs) single.set(c, k + d.k);
    });
    words = new Map();
    longest = 1;
    const at = (a, b) => syl[CODE.indexOf(a) * 62 + CODE.indexOf(b)];
    d.w.forEach((list, k) => {
      if (!list) return;
      for (const item of list.split(",")) {
        const m = /^([^0-9]+)(.*)$/.exec(item);
        if (!m) continue;
        const cs = Array.from(m[1]);
        const z = cs.map((c) => base.get(c) || "");
        for (let i = 0; i + 2 < m[2].length; i += 3) z[Number(m[2][i])] = at(m[2][i + 1], m[2][i + 2]);
        // 「什麼」照教育部《重編國語辭典》和課本念 ㄕㄣˊ ˙ㄇㄜ（詞庫裡是又音 ㄕㄜˊ）
        if (m[1].includes("麼")) cs.forEach((c, i) => c === "什" && cs[i + 1] === "麼" && (z[i] = "ㄕㄣˊ"));
        words.set(m[1], { z, k: k + d.k });
        if (cs.length > longest) longest = cs.length;
      }
    });
    for (const x of MORE.split("|")) {
      const [w, ...z] = x.split(" ");
      if (z.length === 1) base.set(w, z[0]);
      else {
        words.set(w, { z, k: d.k });
        longest = Math.max(longest, z.length);
      }
    }
    return true;
  }
  const ready = () => Boolean(base) || load();

  const tone = (z) => (!z ? 0 : z[0] === "˙" ? 5 : z.endsWith("ˊ") ? 2 : z.endsWith("ˇ") ? 3 : z.endsWith("ˋ") ? 4 : 1);
  const has = (s, c) => c !== undefined && s.includes(c);
  // 「慢慢地走」「仔細地看」：前面是形容怎麼做的詞，後面還有字
  const ADV = /(?:(.)\1|快樂|高興|開心|小心|仔細|認真|努力|用力|大聲|小聲|安靜|不斷|不停|快速|迅速|緩慢|輕鬆|專心|生氣|難過|興奮|熱心|勇敢|親切|禮貌|整齊|平均|順利|清楚|簡單|詳細|正確|直接|間接|自動|主動|準時|完整|好奇|溫柔|熱情|勤勞|用心|放心|耐心|細心|虛心|公平|均勻|快快樂樂|一步一步|一個一個|一天一天|一點一點|一口一口|一筆一筆|一句一句)$/;

  // 一段連在一起的國字 → 每個字的讀音
  function run(cs, raw) {
    const n = cs.length;
    // 切成詞：每個詞有「多常見」的分數，選加起來最合理的切法（一樣好時，長的詞優先）
    const cost = new Array(n + 1).fill(null);
    cost[n] = [0, 0];
    for (let i = n - 1; i >= 0; i--) {
      let best = [cost[i + 1][0] + (single.has(cs[i]) ? single.get(cs[i]) : RARE), 1];
      let w = cs[i];
      for (let k = 2; k <= longest && i + k <= n; k++) {
        w += cs[i + k - 1];
        const it = words.get(w);
        if (!it) continue;
        const c = cost[i + k][0] + it.k;
        if (c <= best[0]) best = [c, k];
      }
      cost[i] = best;
    }
    const z = new Array(n).fill("");
    const inWord = new Array(n).fill(0); // 0 單字；1 詞裡面；2 詞的最後一個字
    for (let i = 0; i < n; ) {
      const k = cost[i][1];
      if (k === 1) {
        z[i] = base.get(cs[i]) || "";
        i++;
        continue;
      }
      const r = words.get(cs.slice(i, i + k).join("")).z;
      for (let j = 0; j < k; j++) {
        z[i + j] = r[j];
        inWord[i + j] = j === k - 1 ? 2 : 1;
      }
      i += k;
    }
    // 常用的破音字：看前後文
    for (let i = 0; i < n; i++) {
      if (inWord[i]) continue;
      const c = cs[i], p = cs[i - 1], q = cs[i + 1];
      if (c === "地") {
        if (ADV.test(cs.slice(Math.max(0, i - 6), i).join("")) && (q || cs[i - 1] === cs[i - 2] || i > 1)) z[i] = "˙ㄉㄜ";
      } else if (c === "得") {
        if (has("我你他她們就還必總非", p) && q) z[i] = "ㄉㄟˇ";
        else if (p && q) z[i] = "˙ㄉㄜ";
      } else if (c === "長") {
        if (p === "長" || q === "長") z[i] = "ㄔㄤˊ";
        else if (has("大高出在滿得著成了起齊胖壯芽葉根牙苔刺角蟲肉新鬍", q) || (q === "好" && !has("好很多", p))) z[i] = "ㄓㄤˇ";
      } else if (c === "種") {
        if (has("花草樹菜田植稻在了下出滿豆瓜果米麥茶", q) && !has("這那哪各每一二三四五六七八九十兩幾多某何此同品的", p)) z[i] = "ㄓㄨㄥˋ";
      } else if (c === "數") {
        if (q === "數" || p === "數" || (q === "一" && cs[i + 2] === "數") || (p === "一" && cs[i - 2] === "數") || has("到完錢出看過", q)) z[i] = "ㄕㄨˇ";
      } else if (c === "量") {
        if (q === "量" || p === "量" || (q === "一" && cs[i + 2] === "量") || (p === "一" && cs[i - 2] === "量") || has("出長身體看得", q)) z[i] = "ㄌㄧㄤˊ";
      } else if (c === "還") {
        if (has("給錢債清", q)) z[i] = "ㄏㄨㄢˊ";
      } else if (c === "為") {
        if (has("您你我他她它牠", q) || (q && /^(?:大家|自己|家人|孩子|別人|彼此|人民)/.test(cs.slice(i + 1, i + 3).join("")))) z[i] = "ㄨㄟˋ";
      } else if (c === "背") {
        if (has("著起了", q)) z[i] = "ㄅㄟ";
      } else if (c === "倒") {
        if (has("下地塌", q) || (q === "在" && has("地床路草沙", cs[i + 2]))) z[i] = "ㄉㄠˇ";
      } else if (c === "了") {
        if (p === "不") z[i] = "ㄌㄧㄠˇ";
      }
    }
    // 「哪一種樹」「三種花」：前面是數字或「這、哪」，種是「種類」（詞裡的「種樹、種花」讓給它）
    for (let i = 1; i < n; i++) if (cs[i] === "種" && z[i] === "ㄓㄨㄥˋ" && has("一兩三四五六七八九十幾這哪那各每", cs[i - 1])) z[i] = "ㄓㄨㄥˇ";
    // 詞庫會切錯的幾種（詞裡面的也要改）：都會＋動詞、太長、聽得到、數著、轉來轉去
    for (let i = 0; i < n; i++) {
      const c = cs[i], p = cs[i - 1], q = cs[i + 1], r = cs[i + 2];
      if (c === "都" && q === "會") {
        if (!has("區公生風男女化博", r) && !(p === "大" && r === undefined)) z[i] = "ㄉㄡ";
      } else if (c === "長") {
        if (p === "太" && !has("大高出", q)) z[i] = "ㄔㄤˊ";
      } else if (c === "得") {
        if (q === "到" && has("寄聽看找拿碰做走買摸追覺跑吃說想收辦學猜夠見達照摘", p)) z[i] = "˙ㄉㄜ";
      } else if (c === "數") {
        if ((has("著了", q) && !has("分次人總多少無倍整小歲算函指代", p)) || p === "又") z[i] = "ㄕㄨˇ";
      } else if (c === "轉") {
        if (q === "圈" || (q === "來" && r === "轉") || (p === "來" && q === "去") || (q === "一" && r === "轉") || (p === "一" && cs[i - 2] === "轉") || (r === "一" && cs[i + 3] === "圈")) z[i] = "ㄓㄨㄢˋ";
        // 轉啊轉、轉個不停、一直轉、還在轉（後面沒有別的字）：都是繞著圈子
        else if ((has("啊呀", q) && r === "轉") || (has("啊呀", p) && cs[i - 2] === "轉") || (q === "個" && r === "不") || (!q && has("直在", p))) z[i] = "ㄓㄨㄢˋ";
      }
    }
    // 「個」：一個、這個、整個、找個伴……是量詞，念輕聲；個子、個性、個人照原來的
    for (let i = 1; i < n; i++) {
      if (cs[i] !== "個") continue;
      const p = cs[i - 1], q = cs[i + 1];
      const many = has("一二兩三四五六七八九十百千萬億零幾半每這那哪某各整多少數", p);
      if (p === "個" || p === "自" || (!many && (!q || has("子性別體頭位兒案展人數", q)))) continue;
      if (many && q === "子" && !has("一二兩三四五六七八九十幾這那哪每", p)) continue;
      z[i] = "˙ㄍㄜ";
    }
    // 「啊」：一開口的「啊！」念第一聲，放在話的後面念輕聲。「看哪看」「天哪」的哪也是輕聲
    if (cs[0] === "啊") for (let i = 0; i < n && cs[i] === "啊"; i++) z[i] = "ㄚ";
    for (let i = 1; i < n; i++) if (cs[i] === "哪" && ((cs[i + 1] && cs[i + 1] === cs[i - 1]) || (!cs[i + 1] && !has("在去到住從往放是哪", cs[i - 1])))) z[i] = "˙ㄋㄚ";
    z.len = new Array(n).fill(0);
    for (let i = 0; i < n; i += cost[i][1]) z.len[i] = cost[i][1];
    if (raw) return z;
    // 「一」「不」的變調：從後面往前看，後面那個字先決定好
    for (let i = n - 1; i >= 0; i--) {
      const c = cs[i], p = cs[i - 1], q = cs[i + 1];
      if (c === "不" && /^ㄅㄨ/.test(z[i])) z[i] = tone(z[i + 1]) === 4 ? "ㄅㄨˊ" : "ㄅㄨˋ";
      else if (c === "一" && /^ㄧ/.test(z[i])) {
        const plain =
          !q || // 放在最後
          (inWord[i] === 2 && !has("這那哪每某此另同任", p)) || // 詞尾：統一、星期一、第一（「每一個」的一還是要變調）
          has("第初十零廿卅", p) || // 第一、十一
          has("一二三四五六七八九零", q) || // 一二三
          has("二三四五六七八九加減乘除以", p) || has("加減乘除等", q) || // 五一、三一、乘以一、一加一
          q === "月" || q === "號" || q === "樓" || (q === "班" && p === "年") || (q === "日" && p === "月") || (q === "年" && cs[i + 2] === "級");
        z[i] = plain ? "ㄧ" : tone(z[i + 1]) === 4 || tone(z[i + 1]) === 5 ? "ㄧˊ" : "ㄧˋ";
      }
    }
    return z;
  }
  // 一句話 → [{ c: 字, z: 注音（不是國字就是空的） }]
  function annotate(text, raw = false) {
    if (!ready()) return Array.from(String(text), (c) => ({ c, z: "" }));
    const cs = Array.from(String(text));
    const out = cs.map((c) => ({ c, z: "" }));
    // 「興」念作ㄒㄧㄥˋ：句子自己說了怎麼念，就照它說的
    const told = [...String(text).matchAll(/「([\u3400-\u9fff]{1,4})」念作?((?:[\u3105-\u3129ˊˇˋ˙]+ ?)+)/g)].map((m) => [m[1], m[2].trim().split(" ")]);
    for (let i = 0; i < cs.length; ) {
      if (!HAN.test(cs[i])) {
        i++;
        continue;
      }
      let j = i;
      while (j < cs.length && HAN.test(cs[j])) j++;
      const r = run(cs.slice(i, j), raw);
      r.forEach((z, k) => {
        out[i + k].z = z;
        out[i + k].n = r.len[k]; // 這個字開頭的詞有幾個字（0：在詞的中間）
      });
      i = j;
    }
    for (const [w, z] of told) {
      const n = Array.from(w).length;
      if (z.length === n) out.forEach((x, i) => x.c === "「" && cs.slice(i + 1, i + n + 2).join("") === w + "」" && z.forEach((y, k) => (out[i + 1 + k].z = y)));
    }
    if (out.length === 2 && text === "了了") out.forEach((x) => (x.z = "ㄌㄧㄠˇ"));
    return out;
  }
  const reading = (c) => (ready() ? base.get(c) || "" : "");
  // 教材自己寫好的讀音（學校教材，js/bag/）：[["要為國王", "ㄧㄠˋ ㄨㄟˋ ㄍㄨㄛˊ ㄨㄤˊ"], …]。照這樣念，不再猜
  function learn(list) {
    if (!ready() || !Array.isArray(list)) return;
    for (const [w, t] of list) {
      const z = String(t).split(" ");
      if (z.length < 2 || Array.from(w).length !== z.length) continue;
      words.set(w, { z, k: -40 });
      longest = Math.max(longest, z.length);
    }
  }

  // ---------- 標在畫面上（只在瀏覽器裡） ----------
  // 每個字包成 <zy-c class="zy" data-z="字符">字</zy-c>，注音畫在字的右邊（樣式表的 ::after，字型 fonts/zhuyin.woff2：
  // 一個音節一個字符，從 U+E000 開始，順序和資料的 s 一樣）。注音不是文字內容，所以 textContent、對答案、複製都不受影響。
  let code = null;
  const glyph = (z) => {
    if (!code) {
      code = new Map();
      L.ZhuyinData.s.split(" ").forEach((x, i) => code.set(x, String.fromCharCode(0xe000 + i)));
    }
    return code.get(z) || "";
  };
  const SKIP = "script,style,textarea,input,select,option,code,pre,kbd,svg,math,noscript,button:not(.zy-on):not(.zy-btn *),canvas,.zy,.no-zy,.visually-hidden,[contenteditable='true'],[lang='en']";
  const OPEN = /[「『（《〈【〔(\[]/;
  const CLOSE = /[，。、；：？！」』）》〉】〕…—．・,.;:?!)\]％%]/;
  // 瀏覽器會斷詞的話，借來用：「顏料」「鞦韆」這種沒有破音字的詞，也不拆成兩行
  let seg;
  function glueOf(text) {
    const glue = new Set();
    if (seg === undefined) {
      try {
        seg = new Intl.Segmenter("zh-Hant", { granularity: "word" });
      } catch (_) {
        seg = null;
      }
    }
    if (seg)
      for (const s of seg.segment(text)) {
        const n = Array.from(s.segment).length;
        if (s.isWordLike && n > 1 && n <= 4) for (let k = 1; k < s.segment.length; k++) glue.add(s.index + k);
      }
    // 「第幾聲」「第二題」：連量詞一起留在同一行
    for (const m of text.matchAll(/第[一二三四五六七八九十百零幾\d]+[聲課題天次個位名頁行格步組筆回集章種句段排週年月日]?/g)) for (let k = 1; k < m[0].length; k++) glue.add(m.index + k);
    return glue;
  }
  // 一段文字 → 片段：同一個詞（和緊接的標點）放在一起，不拆成兩行
  function fragment(doc, text) {
    const frag = doc.createDocumentFragment();
    const list = annotate(text);
    const glue = glueOf(text);
    let box = null,
      at = 0,
      left = 0;
    const open = () => {
      if (frag.childNodes.length) frag.append(doc.createElement("wbr"));
      box = doc.createElement("zy-w"); // 不用 span：各頁面的樣式常常指定 span
      box.className = "zw";
      frag.append(box);
    };
    for (let i = 0; i < list.length; i++) {
      const { c, z, n } = list[i];
      const here = at;
      at += c.length;
      if (/\s/.test(c)) {
        frag.append(doc.createTextNode(c));
        box = null;
        left = 0;
        continue;
      }
      const prev = i ? list[i - 1].c : "";
      const stick = box && (left > 0 || glue.has(here) || CLOSE.test(c) || OPEN.test(prev) || (!z && !list[i - 1].z && !OPEN.test(c) && !CLOSE.test(prev)));
      if (!stick) open();
      if (n) left = n;
      if (z) {
        left--;
        const s = doc.createElement("zy-c");
        s.className = "zy";
        s.dataset.z = glyph(z);
        s.append(doc.createTextNode(c));
        box.append(s);
      } else box.append(doc.createTextNode(c));
    }
    return frag;
  }
  // 同一個元素裡連在一起的文字（中間可能有 js/typeset.js 加的 <wbr>）一起標，前後文才完整
  function mark(el) {
    let group = [];
    const flush = () => {
      const nodes = group;
      group = [];
      const text = nodes.map((x) => (x.nodeType === 3 ? x.nodeValue : "")).join("");
      if (!HAN.test(text)) return;
      let frag = fragment(el.ownerDocument, text);
      // 排成一列的標題（flex、grid）：每個詞會變成一格，中間多出空隙，所以先包成一個
      if (/flex|grid/.test(el.ownerDocument.defaultView.getComputedStyle(el).display)) {
        const box = el.ownerDocument.createElement("zy-t");
        box.append(frag);
        frag = box;
      }
      nodes[0].before(frag);
      nodes.forEach((x) => x.remove());
    };
    for (const x of Array.from(el.childNodes)) {
      if (x.nodeType === 3 || (x.nodeType === 1 && x.nodeName === "WBR")) group.push(x);
      else {
        if (group.length) flush();
        if (x.nodeType === 1 && x.nodeName !== "ZY-T" && !x.matches(SKIP) && !x.classList.contains("zw")) mark(x);
      }
    }
    if (group.length) flush();
  }
  // areas：哪些地方要標（選擇器）；root 裡的內容之後換了也會跟著標
  const seen = typeof WeakMap === "function" ? new WeakMap() : null;
  function apply(root, areas) {
    if (!ready()) return;
    const list = areas ? Array.from(root.querySelectorAll(areas)) : [root];
    for (const el of list) if (!el.closest(SKIP)) mark(el);
  }
  function watch(root, areas) {
    if (!seen || seen.has(root)) return;
    const Obs = root.ownerDocument.defaultView.MutationObserver;
    let busy = false;
    const go = () => {
      if (busy) return;
      busy = true;
      apply(root, areas);
      ob.takeRecords();
      busy = false;
    };
    const ob = new Obs(go);
    seen.set(root, ob);
    root.classList.add("zy-root");
    ob.observe(root, { childList: true, characterData: true, subtree: true });
    go();
  }
  function clear(root) {
    const ob = seen && seen.get(root);
    if (ob) {
      ob.disconnect();
      seen.delete(root);
    }
    root.classList.remove("zy-root");
    root.querySelectorAll(".zw").forEach((w) => {
      const p = w.parentNode;
      const next = w.previousSibling;
      if (next && next.nodeName === "WBR") next.remove();
      w.replaceWith(root.ownerDocument.createTextNode(w.textContent));
      p.normalize();
    });
    root.querySelectorAll("zy-t").forEach((w) => {
      const p = w.parentNode;
      w.replaceWith(root.ownerDocument.createTextNode(w.textContent));
      p.normalize();
    });
  }

  L.Zhuyin = { load, ready, annotate, reading, learn, tone, HAN, glyph, fragment, apply, watch, clear };
})(typeof window !== "undefined" ? window : globalThis);
