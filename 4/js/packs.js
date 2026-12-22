(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  // 期末考 A 到 H 卷（2026-12-09）：照 ChemFig Studio 的做法出題。
  // 1. 圖和答案都由程式算出來：太陽的方位和高度角、日出日落（NOAA 的公式，用課本的嘉義資料核對過）、
  //    北斗七星繞北極星轉（真實星表投影）；不請 AI 估。
  // 2. A 到 H 卷的同一題，題型和難度特徵都一樣，只換數字或例子；每一題附「怎麼算的」。
  // 3. 錯的選項照常見的錯誤算出來（沒借位、影子畫在太陽那一邊、往斗底延長……），選錯就知道卡在哪裡。
  // 題型包對應五上的課程（自然〈神秘的天空〉〈燃燒與生鏽〉、社會〈土地的利用與變遷〉〈製作小書看見臺灣〉），
  // 課程名稱對得上就會出現在段考複習；一個科目一份卷子。社會沒有公式，改用課程內容做成的表格出題（見社會那一段）。
  // 見 docs/packs-2026-12-09.md。
  const VERSIONS = ["A", "B", "C", "D", "E", "F", "G", "H"];

  // ---------- 亂數（同一個種子一定出同一份卷子） ----------
  function hash(text) {
    let h = 2166136261 >>> 0;
    for (const ch of String(text)) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function rng(seed) {
    let a = hash(seed) || 1;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, r) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // 第 v 卷用第幾個候選：先照種子洗牌，A 到 H 依序拿，八卷都不一樣（候選夠多時）
  const pick = (list, seed, v) => shuffle(list, rng(seed))[v % list.length];
  const esc = (v) =>
    String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const round = (x, n = 0) => Math.round(x * 10 ** n) / 10 ** n;

  // ---------- 太陽（NOAA 的簡化公式；臺灣時間 UTC+8） ----------
  const RAD = Math.PI / 180;
  // 課本的四季資料是嘉義（北回歸線經過）的觀測
  const PLACES = {
    嘉義: [23.48, 120.45],
    臺北: [25.04, 121.56],
    新竹: [24.8, 120.97],
    臺中: [24.15, 120.67],
    臺南: [22.99, 120.21],
    高雄: [22.63, 120.3],
    宜蘭: [24.75, 121.75],
    花蓮: [23.99, 121.6],
    臺東: [22.76, 121.15],
  };
  const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const dayOfYear = (m, d) => MONTH_DAYS.slice(0, m - 1).reduce((a, b) => a + b, 0) + d;
  // 赤緯（度）和均時差（分鐘）
  function sunAt(m, d, minutes = 720) {
    const y = ((2 * Math.PI) / 365) * (dayOfYear(m, d) - 1 + (minutes / 60 - 12) / 24);
    const eot =
      229.18 *
      (0.000075 + 0.001868 * Math.cos(y) - 0.032077 * Math.sin(y) - 0.014615 * Math.cos(2 * y) - 0.040849 * Math.sin(2 * y));
    const decl =
      0.006918 -
      0.399912 * Math.cos(y) +
      0.070257 * Math.sin(y) -
      0.006758 * Math.cos(2 * y) +
      0.000907 * Math.sin(2 * y) -
      0.002697 * Math.cos(3 * y) +
      0.00148 * Math.sin(3 * y);
    return { decl: decl / RAD, eot };
  }
  // 太陽的高度角和方位角（方位角從北方順時針量：東 90、南 180、西 270）
  function sunPosition(place, m, d, minutes) {
    const [lat, lon] = PLACES[place];
    const { decl, eot } = sunAt(m, d, minutes);
    const ha = (minutes + eot + 4 * lon - 480) / 4 - 180;
    const p = lat * RAD,
      dl = decl * RAD,
      h = ha * RAD;
    const cosZ = Math.sin(p) * Math.sin(dl) + Math.cos(p) * Math.cos(dl) * Math.cos(h);
    const alt = 90 - Math.acos(Math.max(-1, Math.min(1, cosZ))) / RAD;
    const az = (Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(p) - Math.tan(dl) * Math.cos(p)) / RAD + 540) % 360;
    return { alt, az };
  }
  // 日出、日落（臺灣時間，從午夜算起的分鐘）；地平線用 -0.833 度（大氣折射和太陽半徑）
  function sunTimes(place, m, d) {
    const [lat, lon] = PLACES[place];
    const { decl, eot } = sunAt(m, d, 720);
    const p = lat * RAD,
      dl = decl * RAD;
    const cosH = (Math.sin(-0.833 * RAD) - Math.sin(p) * Math.sin(dl)) / (Math.cos(p) * Math.cos(dl));
    const H = Math.acos(cosH) / RAD;
    return { rise: Math.round(720 - 4 * (lon + H) - eot + 480), set: Math.round(720 - 4 * (lon - H) - eot + 480) };
  }
  // 中午（12 時）的太陽高度角
  const noonAltitude = (place, m, d) => sunPosition(place, m, d, 720).alt;
  // 日出（日落）的方位角
  function riseAzimuth(place, m, d, setting = false) {
    const t = sunTimes(place, m, d);
    return sunPosition(place, m, d, setting ? t.set : t.rise).az;
  }
  const clock = (min) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
  const span = (min) => `${Math.floor(min / 60)} 小時 ${min % 60} 分`;
  const DIRS = ["北", "東北", "東", "東南", "南", "西南", "西", "西北"];
  // 方位角換成八個方位；離分界太近（看不出是哪一個）就回傳 null
  function dir8(az, margin = 8) {
    const i = Math.round(az / 45) % 8;
    let diff = Math.abs(az - i * 45);
    if (diff > 180) diff = 360 - diff;
    return diff <= 22.5 - margin ? DIRS[i] : null;
  }
  const opposite = (d) => DIRS[(DIRS.indexOf(d) + 4) % 8];
  const turn = (d, k) => DIRS[(DIRS.indexOf(d) + k + 8) % 8];
  const SOLAR_TERMS = { "3-20": "春分", "6-21": "夏至", "9-23": "秋分", "12-22": "冬至" };
  const dateText = (m, d) => `${m} 月 ${d} 日${SOLAR_TERMS[`${m}-${d}`] ? `（${SOLAR_TERMS[`${m}-${d}`]}）` : ""}`;

  // ---------- 北斗七星和北極星（J2000 星表，赤經、赤緯，度） ----------
  const DIPPER = [
    ["天樞", 165.932, 61.751],
    ["天璇", 165.46, 56.383],
    ["天璣", 178.457, 53.695],
    ["天權", 183.857, 57.033],
    ["玉衡", 193.507, 55.96],
    ["開陽", 200.981, 54.925],
    ["搖光", 206.885, 49.313],
  ];
  const POLARIS = ["北極星", 37.955, 89.264];
  // 面向北方、頭頂朝上，以北天極為中心投影（離北天極幾度就畫多遠）；lst 是恆星時（度），越大星星就逆時針轉越多
  function sky(star, lst) {
    const r = 90 - star[2];
    const h = (lst - star[1]) * RAD;
    return { name: star[0], x: -r * Math.sin(h), y: r * Math.cos(h) };
  }

  // ---------- 圖（SVG；全部從數字畫出來） ----------
  const INK = "#1f3a36";
  const SOFT = "#7c8f8a";
  const SUN = "#e3a21a";
  function svg(w, h, body, label, cls = "") {
    return `<svg class="pk-fig${cls ? ` ${cls}` : ""}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg" font-family="sans-serif">${body}</svg>`;
  }
  const text = (x, y, t, o = {}) =>
    `<text x="${round(x, 1)}" y="${round(y, 1)}" font-size="${o.size || 13}" text-anchor="${o.anchor || "middle"}" fill="${o.fill || INK}"${o.bold ? ' font-weight="700"' : ""}>${esc(t)}</text>`;
  const line = (x1, y1, x2, y2, o = {}) =>
    `<line x1="${round(x1, 1)}" y1="${round(y1, 1)}" x2="${round(x2, 1)}" y2="${round(y2, 1)}" stroke="${o.stroke || INK}" stroke-width="${o.width || 1.5}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""}${o.cap ? ` stroke-linecap="${o.cap}"` : ""}/>`;
  const dot = (x, y, r, fill = INK) => `<circle cx="${round(x, 1)}" cy="${round(y, 1)}" r="${r}" fill="${fill}"/>`;
  const sunIcon = (x, y) =>
    `<g>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => line(x + 12 * Math.cos(a * RAD), y + 12 * Math.sin(a * RAD), x + 17 * Math.cos(a * RAD), y + 17 * Math.sin(a * RAD), { stroke: SUN, width: 2, cap: "round" })).join("")}${dot(x, y, 9, SUN)}</g>`;

  // 一天 24 小時的長條：白天（日出到日落）塗亮
  function figDay(rise, set) {
    const W = 420,
      x0 = 20,
      x1 = 400,
      X = (min) => x0 + ((x1 - x0) * min) / 1440;
    const ticks = [0, 6, 12, 18, 24].map((hr) => line(X(hr * 60), 44, X(hr * 60), 52, { stroke: SOFT }) + text(X(hr * 60), 68, `${hr}`, { size: 11, fill: SOFT })).join("");
    return svg(
      W,
      78,
      `<rect x="${x0}" y="22" width="${x1 - x0}" height="22" rx="4" fill="#2b3f5c"/><rect x="${round(X(rise), 1)}" y="22" width="${round(X(set) - X(rise), 1)}" height="22" fill="#f7d774"/>${ticks}${text(X(rise), 16, `日出 ${clock(rise)}`, { size: 12 })}${text(X(set), 16, `日落 ${clock(set)}`, { size: 12 })}`,
      `一天 24 小時，日出 ${clock(rise)}、日落 ${clock(set)}`,
    );
  }
  // 方位盤：中間一根竿子，太陽（或影子）在某個方向
  function figCompass(sunDir, shadowDir) {
    const c = 110,
      R = 78;
    const at = (d, r) => {
      const a = (DIRS.indexOf(d) * 45 - 90) * RAD;
      return [c + r * Math.cos(a), c + r * Math.sin(a)];
    };
    const labels = DIRS.map((d) => {
      const [x, y] = at(d, R + 18);
      return text(x, y + 5, d, { size: d.length > 1 ? 12 : 14, bold: d.length === 1 });
    }).join("");
    let thing = "";
    if (sunDir) {
      const [x, y] = at(sunDir, R - 14);
      thing = sunIcon(x, y);
    }
    if (shadowDir) {
      const [x, y] = at(shadowDir, R - 22);
      thing += line(c, c, x, y, { stroke: "#5b5b5b", width: 7, cap: "round" });
    }
    return svg(
      220,
      220,
      `<circle cx="${c}" cy="${c}" r="${R}" fill="#f6f3ea" stroke="${SOFT}"/>${DIRS.map((d) => {
        const [x, y] = at(d, R);
        return line(c, c, x, y, { stroke: "#d8d2c2", width: 1 });
      }).join("")}${thing}${dot(c, c, 5, INK)}${labels}`,
      sunDir ? `方位盤，太陽在${sunDir}方` : `方位盤，影子朝${shadowDir}方`,
    );
  }
  // 量角器：太陽光線和地面的夾角；外圈從右邊 0 度開始，內圈從左邊 0 度開始
  function figProtractor(deg) {
    const cx = 170,
      cy = 170,
      R = 130;
    let ticks = "";
    for (let a = 0; a <= 180; a += 5) {
      const big = a % 10 === 0;
      const p = (180 - a) * RAD;
      const x1 = cx + R * Math.cos(p),
        y1 = cy - R * Math.sin(p),
        x2 = cx + (R - (big ? 12 : 6)) * Math.cos(p),
        y2 = cy - (R - (big ? 12 : 6)) * Math.sin(p);
      ticks += line(x1, y1, x2, y2, { stroke: SOFT, width: big ? 1.4 : 0.8 });
      if (a % 30 === 0) {
        // 外圈：右邊是 0；內圈：左邊是 0
        const q = a * RAD;
        ticks += text(cx + (R + 12) * Math.cos(q), cy - (R + 12) * Math.sin(q) + 4, `${a}`, { size: 11 });
        ticks += text(cx + (R - 26) * Math.cos(q), cy - (R - 26) * Math.sin(q) + 4, `${180 - a}`, { size: 10, fill: SOFT });
      }
    }
    const q = deg * RAD;
    const ray = line(cx, cy, cx + (R + 30) * Math.cos(q), cy - (R + 30) * Math.sin(q), { stroke: SUN, width: 3, cap: "round" });
    return svg(
      340,
      196,
      `<path d="M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy} Z" fill="#f6f3ea" stroke="${SOFT}"/>${ticks}${line(10, cy, 330, cy, { stroke: INK, width: 2 })}${ray}${sunIcon(cx + (R + 44) * Math.cos(q), cy - (R + 44) * Math.sin(q))}${dot(cx, cy, 4)}${text(300, cy + 18, "地面", { size: 12, fill: SOFT })}`,
      "量角器和太陽光線",
    );
  }
  // 面向東方（或西方）的地平線，三個日出（日落）位置
  function figHorizon(marks, facing) {
    // marks：[{label, az}]；面向東：左北右南，中間正東；面向西：左南右北，中間正西
    const W = 360,
      mid = 180,
      k = 3.2,
      y = 110;
    const center = facing === "東" ? 90 : 270;
    const X = (az) => (facing === "東" ? mid + (az - center) * k : mid + (center - az) * k);
    const left = facing === "東" ? "北" : "南",
      right = facing === "東" ? "南" : "北";
    const body =
      `<rect x="0" y="0" width="${W}" height="${y}" fill="#eef4fb"/><rect x="0" y="${y}" width="${W}" height="44" fill="#d9e8c8"/>${line(0, y, W, y, { stroke: INK, width: 2 })}` +
      text(18, y + 30, `← ${left}`, { size: 13, anchor: "start" }) +
      text(W - 18, y + 30, `${right} →`, { size: 13, anchor: "end" }) +
      text(mid, y + 30, `正${facing}`, { size: 13, bold: true }) +
      line(mid, y, mid, y + 10, { stroke: INK }) +
      marks.map((m) => `${dot(X(m.az), y - 8, 7, SUN)}${text(X(m.az), y - 22, m.label, { size: 15, bold: true })}`).join("");
    return svg(W, 160, body, `面向${facing}方的地平線，標了 ${marks.map((m) => m.label).join("、")} 三個位置`);
  }
  // 北斗七星（面向北方）；points：[{label, x, y}] 是要選的位置
  function figDipper(lst, points, opts = {}) {
    const stars = DIPPER.map((s) => sky(s, lst));
    const all = stars.concat(points, [{ x: 0, y: 0 }]);
    const xs = all.map((p) => p.x),
      ys = all.map((p) => p.y);
    const minX = Math.min(...xs),
      maxX = Math.max(...xs),
      minY = Math.min(...ys),
      maxY = Math.max(...ys);
    const S = Math.min(340 / Math.max(maxX - minX, 1), 300 / Math.max(maxY - minY, 1));
    const cx = 210 - ((minX + maxX) / 2) * S,
      cy = 190 + ((minY + maxY) / 2) * S;
    const P = (p) => [cx + p.x * S, cy - p.y * S];
    const lines = [0, 1, 2, 3, 0]
      .map((i, j, a) => (j ? line(...P(stars[a[j - 1]]), ...P(stars[i]), { stroke: "#9fb0c8", width: 1 }) : ""))
      .join("") + [3, 4, 5, 6].map((i, j, a) => (j ? line(...P(stars[a[j - 1]]), ...P(stars[i]), { stroke: "#9fb0c8", width: 1 }) : "")).join("");
    const dots = stars.map((s) => dot(...P(s), 4.5, "#fff8d6")).join("");
    const names = opts.names
      ? [0, 1].map((i) => text(P(stars[i])[0], P(stars[i])[1] - 10, stars[i].name, { size: 14, fill: "#fff8d6" })).join("")
      : "";
    const marks = points
      .map((p) => {
        const [x, y] = P(p);
        return `<circle cx="${round(x, 1)}" cy="${round(y, 1)}" r="9" fill="none" stroke="#f2c14e" stroke-width="2"/>${text(x, y + 26, p.label, { size: 14, bold: true, fill: "#f2c14e" })}`;
      })
      .join("");
    const pole = opts.pole ? `${dot(cx, cy, 4, "#f2c14e")}${text(cx, cy + 20, "北極星", { size: 14, fill: "#f2c14e" })}` : "";
    return svg(420, 400, `<rect width="420" height="400" rx="10" fill="#14213d"/>${lines}${dots}${names}${marks}${pole}${text(210, 390, "面向北方", { size: 13, fill: "#c9d3e3" })}`, opts.label || "北斗七星", "pk-sky");
  }
  // 兩組實驗的條件表（HTML）
  function figTable(head, rows) {
    return `<table class="pk-table"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join("")}</tr>`).join("")}</tbody></table>`;
  }

  // ---------- 一題的樣子 ----------
  // 每個出題函式回傳 { prompt, figure, options: [{ text, wrong }], explain, steps, features }；
  // options 的第一個是正確答案，wrong 是選錯時「卡在哪裡」（正確答案沒有）。之後統一排選項的位置。
  const right = (t) => ({ text: String(t), wrong: null });
  const wrong = (t, why) => ({ text: String(t), wrong: why });

  // ======================= 自然〈神秘的天空〉 =======================
  // 1. 用日出、日落時刻算白天多長（要借位）
  function dayLength(v, seed) {
    const cands = [];
    for (const place of Object.keys(PLACES))
      for (let m = 1; m <= 12; m++)
        for (const d of [1, 11, 21]) {
          const { rise, set } = sunTimes(place, m, d);
          const rm = rise % 60,
            sm = set % 60;
          if (sm >= rm || rm - sm < 5) continue; // 要借位，而且看得出差別
          const day = set - rise;
          const noBorrow = (Math.floor(set / 60) - Math.floor(rise / 60)) * 60 + (rm - sm);
          const noHour = day + 60;
          const night = 1440 - day;
          const all = [day, noBorrow, noHour, night];
          if (new Set(all).size === 4) cands.push({ place, m, d, rise, set, day, noBorrow, noHour, night });
        }
    const c = pick(cands, seed, v);
    const H = (min) => Math.floor(min / 60);
    return {
      prompt: `${dateText(c.m, c.d)}，${c.place}的日出時刻是 ${clock(c.rise)}，日落時刻是 ${clock(c.set)}。這一天白天大約有多長？`,
      figure: figDay(c.rise, c.set),
      options: [
        right(span(c.day)),
        wrong(span(c.noBorrow), "分鐘不夠減時，用大的減小的（沒有借位）"),
        wrong(span(c.noHour), "借了 60 分鐘，小時卻忘了少 1"),
        wrong(span(c.night), "算成夜晚的長度"),
      ],
      explain: "白天長度＝日落時刻－日出時刻。分鐘不夠減，要向小時借 60 分鐘。",
      steps: [
        `日落 ${clock(c.set)} － 日出 ${clock(c.rise)}`,
        `${c.set % 60} 分減 ${c.rise % 60} 分不夠，向小時借 1 小時（60 分）：${(c.set % 60) + 60} － ${c.rise % 60} ＝ ${c.day % 60} 分`,
        `小時：${H(c.set)} － 1 － ${H(c.rise)} ＝ ${H(c.day)} 小時`,
        `白天大約 ${span(c.day)}（日出、日落是用公式為${c.place}算的時刻）`,
      ],
      features: { borrow: true },
    };
  }
  // 2. 三天中午的太陽高度角排順序（嘉義，各一天在冬、春秋、夏）
  function noonOrder(v, seed) {
    const groups = [
      [11, 12, 1],
      [3, 4, 9, 10],
      [5, 6, 7],
    ];
    const cands = [];
    for (const a of groups[0])
      for (const b of groups[1])
        for (const c of groups[2]) {
          const days = [a, b, c].map((m) => ({ m, d: 21, alt: noonAltitude("嘉義", m, 21) }));
          const s = days.slice().sort((x, y) => y.alt - x.alt);
          if (s[0].alt - s[1].alt >= 10 && s[1].alt - s[2].alt >= 10) cands.push(days);
        }
    const days = pick(cands, seed, v);
    const r = rng(seed + ":order:" + v);
    const shown = shuffle(days, r);
    const name = (x) => `${x.m} 月 ${x.d} 日`;
    const order = shown.slice().sort((x, y) => y.alt - x.alt);
    const rev = order.slice().reverse();
    const join = (list) => list.map(name).join(" ＞ ");
    return {
      prompt: `在嘉義的同一個地點，${shown.map(name).join("、")}這三天的中午 12 點，太陽高度角由大到小怎麼排？`,
      figure: null,
      options: [
        right(join(order)),
        wrong(join(rev), "以為冬天中午的太陽比較高（順序剛好相反）"),
        wrong(join([order[1], order[0], order[2]]), "夏天和春分、秋分前後的順序弄反了：夏天最高"),
        wrong(join([order[0], order[2], order[1]]), "冬天和春分、秋分前後的順序弄反了：冬天最低"),
      ],
      explain: "臺灣中午的太陽高度角夏天最大、冬天最小，春分、秋分前後在中間。",
      steps: [
        `用公式為嘉義算中午的太陽高度角：${order.map((x) => `${name(x)}約 ${Math.round(x.alt)} 度`).join("、")}`,
        "夏天高、冬天低，春分秋分前後居中",
      ],
      features: { gap: 10 },
    };
  }
  // 3. 太陽在某個方向，竿子的影子朝哪裡（斜的方位）
  function shadow(v, seed) {
    const cands = [];
    const dates = [
      [12, 22],
      [1, 21],
      [11, 21],
      [2, 21],
      [10, 21],
      [6, 21],
      [3, 20],
      [9, 23],
    ];
    for (const [m, d] of dates)
      for (const hr of [8, 9, 10, 14, 15, 16]) {
        const p = sunPosition("嘉義", m, d, hr * 60);
        const dir = p.alt >= 12 ? dir8(p.az, 9) : null;
        if (dir && dir.length === 2) cands.push({ m, d, hr, dir, az: p.az, alt: p.alt });
      }
    const c = pick(cands, seed, v);
    const sh = opposite(c.dir);
    const when = `${dateText(c.m, c.d)}${c.hr < 12 ? "上午" : "下午"} ${c.hr <= 12 ? c.hr : c.hr - 12} 點`;
    return {
      prompt: `${when}，在嘉義的操場上立一根竿子，太陽在${c.dir}方的天空（如圖）。竿子的影子會朝哪個方向？`,
      figure: figCompass(c.dir, null),
      options: [
        right(`${sh}方`),
        wrong(`${c.dir}方`, "以為影子和太陽在同一邊"),
        wrong(`${turn(c.dir, 2)}方`, "東西或南北看反了"),
        wrong(`${turn(c.dir, -2)}方`, "東西或南北看反了"),
      ],
      explain: "影子出現在背向太陽的一邊，所以影子的方向和太陽大致相反。",
      steps: [
        `用公式算：這時太陽的方位角約 ${Math.round(c.az)} 度（${c.dir}方）、高度角約 ${Math.round(c.alt)} 度`,
        `太陽在${c.dir}方，影子就在相反的${sh}方`,
      ],
      features: { diagonal: true },
    };
  }
  // 4. 從量角器讀太陽高度角
  function readAltitude(v, seed) {
    const seen = new Map();
    for (const [m, d] of [
      [12, 22],
      [1, 21],
      [2, 21],
      [3, 20],
      [10, 21],
      [11, 21],
      [9, 23],
    ])
      for (const hr of [8, 9, 10, 14, 15, 16]) {
        const p = sunPosition("嘉義", m, d, hr * 60);
        const deg = Math.round(p.alt / 5) * 5;
        const had = seen.get(deg);
        if (deg >= 25 && deg <= 65 && deg !== 45 && (!had || Math.abs(p.alt - deg) < Math.abs(had.alt - deg))) seen.set(deg, { m, d, hr, deg, alt: p.alt });
      }
    const c = pick([...seen.values()].sort((a, b) => a.deg - b.deg), seed, v);
    const when = `${dateText(c.m, c.d)}${c.hr < 12 ? "上午" : "下午"} ${c.hr <= 12 ? c.hr : c.hr - 12} 點`;
    const off = c.deg + 10 === 90 - c.deg ? c.deg - 10 : c.deg + 10;
    return {
      prompt: `${when}，小華在嘉義用量角器量太陽光線和地面的夾角（如圖）。這時的太陽高度角大約是幾度？`,
      figure: figProtractor(c.deg),
      options: [
        right(`${c.deg} 度`),
        wrong(`${90 - c.deg} 度`, "量成光線和直立線（頭頂方向）的夾角"),
        wrong(`${180 - c.deg} 度`, "量角器看錯圈（從左邊的 0 開始讀）"),
        wrong(`${off} 度`, "刻度數錯一格"),
      ],
      explain: "太陽高度角是太陽光線和地面的夾角，從地面這一邊的 0 度開始讀。",
      steps: [`光線從右邊地面的 0 度量起，指到 ${c.deg} 度`, `用公式算這個時刻的高度角約 ${round(c.alt, 1)} 度，所以大約 ${c.deg} 度`],
      features: { band: "25-65" },
    };
  }
  // 5. 面向東方，四季日出的位置
  function sunrisePoint(v, seed) {
    const az = { 夏至: riseAzimuth("嘉義", 6, 21), 春分: riseAzimuth("嘉義", 3, 20), 秋分: riseAzimuth("嘉義", 9, 23), 冬至: riseAzimuth("嘉義", 12, 22) };
    const cands = [];
    for (const season of ["夏至", "冬至", "春分", "秋分"])
      for (const labels of [
        ["甲", "乙", "丙"],
        ["丙", "甲", "乙"],
      ])
        cands.push({ season, labels });
    const c = pick(cands, seed, v);
    // 左到右：東偏北（夏至）、正東（春分、秋分）、東偏南（冬至）
    const marks = [
      { label: c.labels[0], az: az.夏至, key: "夏至" },
      { label: c.labels[1], az: (az.春分 + az.秋分) / 2, key: "春秋分" },
      { label: c.labels[2], az: az.冬至, key: "冬至" },
    ];
    const want = c.season === "春分" || c.season === "秋分" ? "春秋分" : c.season;
    const ans = marks.find((m) => m.key === want);
    const others = marks.filter((m) => m !== ans);
    const why = (m) =>
      m.key === "春秋分" ? "以為每天都從正東方升起" : want === "春秋分" ? "春分、秋分是從正東方升起" : "把夏至和冬至的位置弄反了";
    return {
      prompt: `在嘉義面向東方看日出，圖上的${marks.map((m) => m.label).join("、")}是不同季節日出的位置。${c.season}那天，太陽大約從哪一個位置升起？`,
      figure: figHorizon(marks, "東"),
      options: [
        right(`${ans.label}`),
        ...others.map((m) => wrong(`${m.label}`, why(m))),
        wrong("每天都從同一個地方升起", "以為太陽每天都從正東方升起"),
      ],
      explain: "春分、秋分從正東方升起；夏至從東偏北升起；冬至從東偏南升起。",
      steps: [
        `用公式為嘉義算日出方位角：夏至約 ${Math.round(az.夏至)} 度（東偏北）、春分秋分約 ${Math.round(az.春分)} 度（正東）、冬至約 ${Math.round(az.冬至)} 度（東偏南）`,
        "面向東方時，左手邊是北、右手邊是南",
      ],
      features: { facing: "東" },
    };
  }
  // 6. 用北斗七星的指極星找北極星（八卷的北斗七星轉到不同角度）
  function dipperPolaris(v, seed) {
    const lst = (hash(seed) % 45) + v * 45; // 每卷轉 45 度
    const st = DIPPER.map((s) => sky(s, lst));
    const pole = sky(POLARIS, lst);
    const [dubhe, merak] = st;
    const dx = dubhe.x - merak.x,
      dy = dubhe.y - merak.y;
    const at = (base, k, ux, uy) => ({ x: base.x + k * ux, y: base.y + k * uy });
    const back = at(merak, -3, dx, dy); // 往斗底那一邊延長
    const short = at(dubhe, 1.5, dx, dy); // 延長太短
    const [p3, p2] = [st[3], st[2]]; // 用錯兩顆星（斗的另一邊）
    const sideK = 5;
    const side = at(p3, sideK, p3.x - p2.x, p3.y - p2.y);
    const r = rng(seed + ":dp:" + v);
    const labels = shuffle(["甲", "乙", "丙", "丁"], r);
    const pts = [
      { ...pole, label: labels[0], good: true },
      { ...back, label: labels[1], why: "往斗底的方向延長了" },
      { ...short, label: labels[2], why: "只延長一點點，不到 5 倍" },
      { ...side, label: labels[3], why: "用錯兩顆星（要用斗口外側的兩顆指極星）" },
    ];
    return {
      prompt: "照課本的方法，用北斗七星斗口外側的兩顆星（天璇、天樞）找北極星。北極星大約在圖上的哪一個位置？",
      figure: figDipper(lst, pts, { names: true, label: "北斗七星和四個可能的位置" }),
      options: [right(pts[0].label), ...pts.slice(1).map((p) => wrong(p.label, p.why))],
      explain: "從天璇往天樞畫一條線，朝斗口開口的方向延長約 5 倍，就可以找到北極星。",
      steps: [
        "天璇 → 天樞是指極星的方向",
        `沿著這條線延長約 5 倍（用星表算，北極星離天樞約是兩星距離的 ${round(Math.hypot(pole.x - dubhe.x, pole.y - dubhe.y) / Math.hypot(dx, dy), 1)} 倍）`,
      ],
      features: { rotate: 45 },
    };
  }
  // 7. 星星繞北極星轉：每小時逆時針約 15 度
  function starRotation(v, seed) {
    const cands = [];
    for (const hrs of [1, 2, 3, 4]) for (const start of [8, 9]) cands.push({ hrs, start });
    const c = pick(cands, seed, v);
    const lst = (hash(seed) % 360) + v * 30;
    const deg = 15 * c.hrs;
    return {
      prompt: `晚上 ${c.start} 點，面向北方看到北斗七星在圖上的位置。到了晚上 ${c.start + c.hrs} 點，北斗七星會怎麼移動？`,
      figure: figDipper(lst, [], { pole: true, label: "北斗七星和北極星" }),
      options: [
        right(`繞著北極星逆時針轉約 ${deg} 度`),
        wrong(`繞著北極星順時針轉約 ${deg} 度`, "轉的方向弄反了（面向北方是逆時針）"),
        wrong(`繞著北極星逆時針轉約 ${deg * 2} 度`, "以為每小時轉 30 度（其實約 15 度）"),
        wrong(`繞著北極星順時針轉約 ${deg * 2} 度`, "方向反了，也以為每小時轉 30 度"),
      ],
      explain: "地球自轉，面向北方時，星星看起來繞著北極星逆時針轉，一小時大約 15 度（一天轉一圈 360 度）；星星不是固定不動的。",
      steps: [`360 度 ÷ 24 小時 ＝ 每小時約 15 度`, `${c.hrs} 小時 × 15 度 ＝ ${deg} 度，方向是逆時針`],
      features: { hours: "1-4" },
    };
  }
  // 8. 星等：數字越小越亮（課本的例子：天狼星 -1.5、織女一 0、河鼓二 0.8、北極星 2）
  const STARS = [
    ["天狼星", -1.5],
    ["大角星", 0],
    ["織女一", 0],
    ["南河三", 0.4],
    ["參宿四", 0.5],
    ["河鼓二", 0.8],
    ["角宿一", 1],
    ["天津四", 1.3],
    ["北極星", 2],
  ];
  function magnitude(v, seed) {
    const cands = [];
    const n = STARS.length;
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++)
        for (let c = b + 1; c < n; c++)
          for (let d = c + 1; d < n; d++) {
            const set = [STARS[a], STARS[b], STARS[c], STARS[d]];
            const mags = set.map((s) => s[1]).sort((x, y) => x - y);
            if (mags.some((x, i) => i && x - mags[i - 1] < 0.3)) continue;
            if (mags[0] > 0 || mags[3] < 1) continue; // 一顆 0 等以下、一顆 1 等以上
            cands.push(set);
          }
    const set = pick(cands, seed, v);
    const sorted = set.slice().sort((x, y) => x[1] - y[1]);
    const fmt = (m) => (m < 0 ? `負 ${Math.abs(m)}` : `${m}`);
    return {
      prompt: `下面四顆星的星等是：${set.map((s) => `${s[0]}約 ${fmt(s[1])} 等`).join("、")}。從地球看，哪一顆看起來最亮？`,
      figure: null,
      options: [
        right(sorted[0][0]),
        wrong(sorted[3][0], "以為星等的數字越大越亮"),
        wrong(sorted[1][0], sorted[0][1] < 0 ? "負的星等比 0 等和正的星等更亮" : "星等數字越小越亮，這顆不是最小的"),
        wrong(sorted[2][0], "星等數字越小越亮，這顆不是最小的"),
      ],
      explain: "星等的數字越小，看起來越亮；負的星等比 0 等更亮。",
      steps: [`由亮到暗：${sorted.map((s) => `${s[0]}（${fmt(s[1])} 等）`).join(" ＞ ")}`],
      features: { span: "≤0 到 ≥1" },
    };
  }
  // 9. 四季星空的大三角
  const ASTERISMS = {
    春季大三角: ["大角星", "角宿一", "五帝座一"],
    夏季大三角: ["織女一", "河鼓二", "天津四"],
    冬季大三角: ["天狼星", "南河三", "參宿四"],
  };
  function asterism(v, seed) {
    const cands = [];
    for (const name of Object.keys(ASTERISMS)) for (const k of [0, 1, 2]) cands.push({ name, k });
    const c = pick(cands, seed, v);
    const trio = ASTERISMS[c.name];
    const others = Object.keys(ASTERISMS).filter((x) => x !== c.name);
    const r = rng(seed + ":as:" + v);
    const swapA = trio.slice();
    swapA[c.k] = ASTERISMS[others[0]][c.k];
    const swapB = trio.slice();
    swapB[(c.k + 1) % 3] = ASTERISMS[others[1]][(c.k + 1) % 3];
    const fmt = (list) => shuffle(list, r).join("、");
    return {
      prompt: `${c.name}是由哪三顆亮星組成的？`,
      figure: null,
      options: [
        right(fmt(trio)),
        wrong(fmt(swapA), `混進了${others[0]}的星`),
        wrong(fmt(swapB), `混進了${others[1]}的星`),
        wrong(fmt(ASTERISMS[others[0]]), `記成${others[0]}了`),
      ],
      explain: `${c.name}：${trio.join("、")}。`,
      steps: Object.entries(ASTERISMS).map(([k, list]) => `${k}：${list.join("、")}`),
      features: { asterism: true },
    };
  }
  // 10. 八大行星的順序
  const PLANETS = ["水星", "金星", "地球", "火星", "木星", "土星", "天王星", "海王星"];
  function planets(v, seed) {
    const cands = [];
    for (let n = 2; n <= 7; n++) {
      cands.push({ n, from: "太陽" });
      cands.push({ n, from: "海王星" });
    }
    const c = pick(cands, seed, v);
    const list = c.from === "太陽" ? PLANETS : PLANETS.slice().reverse();
    const ans = list[c.n - 1];
    const prompt =
      c.from === "太陽"
        ? `八大行星從最靠近太陽的開始數，第 ${c.n} 顆是哪一顆？`
        : `八大行星從最外側的海王星開始往太陽數（海王星算第 1 顆），第 ${c.n} 顆是哪一顆？`;
    return {
      prompt,
      figure: null,
      options: [
        right(ans),
        wrong(list[c.n - 2], "少數了一顆"),
        wrong(list[c.n], "多數了一顆"),
        wrong("冥王星", "冥王星現在不算八大行星"),
      ],
      explain: "八大行星由內到外：水星、金星、地球、火星、木星、土星、天王星、海王星。",
      steps: [`${c.from === "太陽" ? "從最靠近太陽的開始往外數" : "從海王星開始往太陽數"}：${list.map((p, i) => `第 ${i + 1} 顆${p}`).join("、")}`, `所以第 ${c.n} 顆是${ans}`],
      features: { count: true },
    };
  }

  // ======================= 自然〈燃燒與生鏽〉 =======================
  // 實驗：操縱變因、控制變因（兩個）、應變變因
  const EXPERIMENTS = [
    { goal: "空氣流通會不會影響蠟燭燃燒", m: "蠟燭有沒有被瓶子罩住", c: ["蠟燭的大小和長度", "點燃蠟燭的方法和時間"], r: "蠟燭過了多久才熄滅", levels: ["罩住", "不罩"] },
    { goal: "風會不會影響木炭燃燒", m: "有沒有對木炭搧風", c: ["木炭的數量", "使用的烤肉架和地點"], r: "木炭燒得旺不旺", levels: ["搧風", "不搧風"] },
    { goal: "滴水會不會影響鐵生鏽", m: "鋼絲絨有沒有滴水", c: ["鋼絲絨球的大小和材質", "放置的時間"], r: "鋼絲絨生鏽的程度", levels: ["滴水", "不滴水"] },
    { goal: "滴醋會不會讓鐵更容易生鏽", m: "鋼絲絨滴醋還是滴水", c: ["鋼絲絨球的大小和材質", "滴入的量"], r: "鋼絲絨生鏽的程度", levels: ["滴醋", "滴水"] },
    { goal: "鐵生鏽會不會消耗氧氣", m: "瓶裡有沒有放溼的鋼絲絨", c: ["廣口瓶的大小、形狀和材質", "放置的地方和時間"], r: "蠟燭放進瓶內多久熄滅", levels: ["有放", "沒放"] },
    { goal: "氧氣能不能幫助燃燒", m: "瓶子裡的氧氣多不多", c: ["線香的大小和種類", "瓶子的大小、形狀和材質"], r: "線香燃燒得旺不旺", levels: ["氧氣較多", "一般空氣"] },
    { goal: "塗油能不能減少鐵生鏽", m: "鐵釘有沒有塗油", c: ["鐵釘的大小和材質", "放置的地方和時間"], r: "鐵釘生鏽的程度", levels: ["塗油", "不塗油"] },
    { goal: "擦乾能不能減少生鏽", m: "花剪用完後有沒有擦乾", c: ["花剪的材質和大小", "放置的地方"], r: "花剪生鏽的程度", levels: ["擦乾", "不擦乾"] },
  ];
  // 同一卷的「操縱變因」「應變變因」「公平的設計」三題，用三個不同的實驗
  const experiment = (v, k) => shuffle(EXPERIMENTS, rng("burn:experiments"))[(v + k) % EXPERIMENTS.length];
  // 11. 哪一個是操縱變因（或應變變因）
  function variablesRole(role) {
    return function (v, seed) {
      const askM = role === "操縱";
      const e = experiment(v, askM ? 0 : 3);
      return {
        prompt: `想知道「${e.goal}」，做了一個實驗。下面哪一個是這個實驗的${role}變因？`,
        figure: null,
        options: askM
          ? [right(e.m), wrong(e.c[0], "把控制變因（要保持相同的條件）當成操縱變因"), wrong(e.c[1], "把控制變因（要保持相同的條件）當成操縱變因"), wrong(e.r, "把要觀察的結果（應變變因）當成操縱變因")]
          : [right(e.r), wrong(e.m, "把主動改變的條件（操縱變因）當成結果"), wrong(e.c[0], "把控制變因當成應變變因"), wrong(e.c[1], "把控制變因當成應變變因")],
        explain: "操縱變因是主動改變的條件；控制變因是要保持相同的條件；應變變因是觀察或測量的結果。",
        steps: [`操縱變因：${e.m}`, `控制變因：${e.c.join("、")}`, `應變變因：${e.r}`],
        features: { role },
      };
    };
  }
  // 12. 哪一種設計公平（只改變一個條件）
  function fairDesign(v, seed) {
    const e = experiment(v, 5);
    const [c1, c2] = e.c;
    const same = "兩組相同";
    const diff = "兩組不同";
    const designs = [
      { name: "", row: [`甲${e.levels[0]}、乙${e.levels[1]}`, same, same], good: true },
      { name: "", row: [`甲${e.levels[0]}、乙${e.levels[1]}`, diff, same], why: "一次改了兩個條件，不知道是哪一個造成差別" },
      { name: "", row: [`兩組都${e.levels[0]}`, diff, same], why: "改錯了條件：要改的是操縱變因" },
      { name: "", row: [`兩組都${e.levels[0]}`, same, same], why: "兩組完全一樣，沒辦法比較" },
    ];
    const r = rng(seed + ":fd:" + v);
    const labels = ["設計 1", "設計 2", "設計 3", "設計 4"];
    const order = shuffle(designs, r);
    order.forEach((d, i) => (d.name = labels[i]));
    return {
      prompt: `想知道「${e.goal}」，下面四種設計中，哪一種是公平的實驗？`,
      figure: figTable(["", e.m, c1, c2], order.map((d) => [d.name, ...d.row])),
      options: [right(designs[0].name), ...designs.slice(1).map((d) => wrong(d.name, d.why))],
      explain: "公平的實驗一次只改變一個條件（操縱變因），其他條件（控制變因）都要相同。",
      steps: [`要改變的只有「${e.m}」`, `「${c1}」「${c2}」兩組都要相同`, `所以是${designs[0].name}`],
      features: { designs: 4 },
    };
  }
  // 13. 滅火的方法是破壞燃燒三要素的哪一個
  const FIRES = [
    ["森林裡砍出一條防火線，不讓火燒過來", "移除可燃物"],
    ["建築物之間留下防火巷", "移除可燃物"],
    ["把營火旁邊的木柴先搬開", "移除可燃物"],
    ["小型油鍋起火時，由大人蓋上合適的鍋蓋", "隔絕氧氣"],
    ["用泡沫蓋住燃燒的地方", "隔絕氧氣"],
    ["用沙子蓋住快熄的營火", "隔絕氧氣"],
    ["消防員用水柱對著燃燒的木材噴水", "降低溫度到燃點以下"],
    ["用水澆熄烤肉後剩下的木炭", "降低溫度到燃點以下"],
  ];
  function fireTriangle(v, seed) {
    const [what, how] = pick(FIRES, seed, v);
    const all = ["移除可燃物", "隔絕氧氣", "降低溫度到燃點以下"];
    return {
      prompt: `「${what}」是破壞燃燒三要素的哪一個，來滅火或防止延燒？`,
      figure: null,
      options: [
        right(how),
        ...all.filter((x) => x !== how).map((x) => wrong(x, "滅火的原理分錯了")),
        wrong("讓空氣更流通", "空氣流通反而會讓火燒得更旺"),
      ],
      explain: "燃燒三要素是可燃物、助燃物（氧氣）、達到燃點；破壞其中一個就能滅火。",
      steps: [`「${what}」→ ${how}`],
      features: { triangle: true },
    };
  }
  // 14. 燃點：紙約 230°C，木炭約 350°C（課本的例子）
  function ignition(v, seed) {
    const t = pick([200, 220, 250, 270, 300, 330, 370, 400], seed, v);
    const paper = t >= 230,
      coal = t >= 350;
    const answer = paper && coal ? "紙和木炭都會" : paper ? "只有紙" : "都不會";
    const why = {
      紙和木炭都會: paper ? "溫度沒有到木炭的燃點 350°C，木炭不會燒" : "溫度還沒到燃點，兩個都不會燒",
      只有紙: paper ? "溫度已經超過木炭的燃點 350°C，木炭也會燒" : "溫度還沒到紙的燃點 230°C",
      只有木炭: "木炭的燃點比紙高，比紙難點燃",
      都不會: "溫度已經超過紙的燃點 230°C",
    };
    const all = ["只有紙", "紙和木炭都會", "都不會", "只有木炭"];
    return {
      prompt: `紙的燃點約 230°C，烤肉木炭的燃點約 350°C。把一張紙和一塊木炭放在溫度約 ${t}°C、有充足空氣的地方，哪一個會開始燃燒？`,
      figure: null,
      options: [right(answer), ...all.filter((x) => x !== answer).map((x) => wrong(x, why[x]))],
      explain: "物質要達到燃點才會開始燃燒；不同物質的燃點不同。",
      steps: [
        `${t}°C ${paper ? "高於" : "低於"}紙的燃點 230°C → 紙${paper ? "會" : "不會"}燃燒`,
        `${t}°C ${coal ? "高於" : "低於"}木炭的燃點 350°C → 木炭${coal ? "會" : "不會"}燃燒`,
      ],
      features: { thresholds: 2 },
    };
  }
  // 15. 鋼絲絨生鏽實驗：哪兩組比較
  function rustPair(v, seed) {
    const groups = [
      { key: "dry", text: "鋼絲絨不滴水" },
      { key: "wet", text: "鋼絲絨滴水" },
      { key: "acid", text: "鋼絲絨滴醋" },
    ];
    const cands = [];
    for (const factor of ["水", "醋（酸性）"])
      for (const perm of [
        [0, 1, 2],
        [0, 2, 1],
        [1, 0, 2],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
      ])
        cands.push({ factor, perm });
    const c = pick(cands, seed, v);
    const labels = ["甲", "乙", "丙"];
    const labelOf = {};
    c.perm.forEach((gi, i) => (labelOf[groups[gi].key] = labels[i]));
    const rows = c.perm.map((gi, i) => [`${labels[i]}組`, groups[gi].text, "相同大小的鋼絲絨球，放置相同的時間"]);
    const pair = (a, b) => [labelOf[a], labelOf[b]].sort((x, y) => labels.indexOf(x) - labels.indexOf(y)).join("、") + "兩組";
    const good = c.factor === "水" ? pair("dry", "wet") : pair("wet", "acid");
    const otherFactor = c.factor === "水" ? pair("wet", "acid") : pair("dry", "wet");
    return {
      prompt: `下表是三組鋼絲絨生鏽的實驗。想知道「${c.factor}」會不會影響鐵生鏽，應該比較哪兩組？`,
      figure: figTable(["組別", "做法", "其他條件"], rows),
      options: [
        right(good),
        wrong(otherFactor, "比較的條件弄錯了"),
        wrong(pair("dry", "acid"), "這兩組不只差一個條件（有沒有水、是不是酸性都不同）"),
        wrong("三組都要一起比，不能只看兩組", "一次比較一個條件，只要看差這個條件的兩組"),
      ],
      explain: "要知道某個條件的影響，就比較只差這個條件、其他都相同的兩組。",
      steps: [
        c.factor === "水" ? `不滴水和滴水的兩組，只差「有沒有水」` : `滴水和滴醋的兩組，只差「是不是酸性」`,
        `所以比較${good}`,
      ],
      features: { pair: true },
    };
  }
  // 16. 空氣的成分（課本：氮氣約 78%、氧氣約 21%、其他約 1%）
  function airParts(v, seed) {
    const forms = [
      { q: "空氣中含量最多的氣體是哪一種？", a: "氮氣" },
      { q: "空氣中含量第二多的氣體是哪一種？", a: "氧氣" },
      { q: "空氣中約占 78% 的氣體是哪一種？", a: "氮氣" },
      { q: "空氣中約占 21% 的氣體是哪一種？", a: "氧氣" },
      { q: "把空氣分成 100 個一樣大的格子，約 78 格是哪一種氣體？", a: "氮氣" },
      { q: "把空氣分成 100 個一樣大的格子，約 21 格是哪一種氣體？", a: "氧氣" },
      { q: "會幫助燃燒、約占空氣 21% 的氣體是哪一種？", a: "氧氣" },
      { q: "空氣中最多、約占五分之四左右的氣體是哪一種？", a: "氮氣" },
    ];
    const f = pick(forms, seed, v);
    const other = f.a === "氮氣" ? "氧氣" : "氮氣";
    return {
      prompt: f.q,
      figure: null,
      options: [
        right(f.a),
        wrong(other, "氮氣（約 78%）和氧氣（約 21%）的比例弄反了"),
        wrong("二氧化碳", "二氧化碳只占其他約 1% 的一部分"),
        wrong("水蒸氣", "空氣中最多的是氮氣，第二是氧氣"),
      ],
      explain: "空氣約有 78% 氮氣、21% 氧氣、1% 其他氣體（包含二氧化碳）。",
      steps: ["把空氣想成 100 格：氮氣約 78 格、氧氣約 21 格、其他氣體（包含二氧化碳）約 1 格", `所以答案是${f.a}`],
      features: { air: true },
    };
  }
  // 17. 防鏽的方法和原因
  const RUST_WHY = { coat: "形成保護膜，隔絕水和氧氣", dry: "保持乾燥，讓鐵不容易碰到水", alloy: "改用不容易生鏽的合金材料" };
  const RUSTPROOF = [
    ["在鐵窗上刷油漆", "coat"],
    ["在腳踏車鏈條上油", "coat"],
    ["在鑰匙表面電鍍一層金屬", "coat"],
    ["花剪用完後擦乾", "dry"],
    ["下雨後把腳踏車的鐵製零件擦乾", "dry"],
    ["曬衣架的鐵條外面包一層塑膠", "coat"],
    ["湯匙用不鏽鋼來做", "alloy"],
    ["水壺用不鏽鋼來做", "alloy"],
  ];
  function rustproof(v, seed) {
    const [what, key] = pick(RUSTPROOF, seed, v);
    const why = RUST_WHY[key];
    return {
      prompt: `「${what}」可以防鏽，主要是因為什麼？`,
      figure: null,
      options: [
        right(why),
        ...Object.values(RUST_WHY)
          .filter((x) => x !== why)
          .map((x) => wrong(x, "防鏽的方法和原因配錯了")),
        wrong("讓鐵多接觸一點氧氣，變得更堅固", "生鏽需要氧氣和水，防鏽是要減少接觸"),
      ],
      explain: "鐵生鏽和水、氧氣有關；防鏽就是減少鐵接觸水和氧氣，或改用不容易生鏽的合金。",
      steps: [`「${what}」→ ${why}`],
      features: { rustproof: true },
    };
  }

  // ======================= 社會〈土地的利用與變遷〉 =======================
  // 社會沒有公式可以算，照一樣的原則出題：課程裡的知識寫成表格，題目從表格配出來；
  // A 到 H 卷換地方、換時期、換例子，題型和難度一樣。錯的選項是「別的地方、別的時期的答案」
  // 或課程列出的錯誤想法，選錯時說出是哪裡混了。內容都照課程（課本第 76 至 111 頁）。
  const LANDFORMS = [
    { name: "山地", look: "地勢很高，坡度很陡" },
    { name: "丘陵", look: "高低起伏，比山地低" },
    { name: "台地", look: "地勢較高，頂部平坦" },
    { name: "盆地", look: "四周較高，中間低平" },
    { name: "平原", look: "地勢低平，土地平坦" },
  ];
  // 最容易混在一起的放前面
  const LAND_MIX = { 山地: ["丘陵", "台地", "平原"], 丘陵: ["山地", "台地", "盆地"], 台地: ["盆地", "平原", "丘陵"], 盆地: ["台地", "平原", "山地"], 平原: ["台地", "盆地", "丘陵"] };
  const landform = (name) => LANDFORMS.find((x) => x.name === name);
  // 1. 地形的特色
  function landformTerm(v, seed) {
    const cands = [];
    for (const f of LANDFORMS) for (const dir of ["look", "name"]) cands.push({ f, dir });
    const c = pick(cands, seed, v);
    const mix = LAND_MIX[c.f.name].map(landform);
    const base = { figure: null, explain: `${c.f.name}的特色是「${c.f.look}」。`, steps: LANDFORMS.map((x) => `${x.name}：${x.look}`), features: { landform: true } };
    if (c.dir === "look")
      return {
        ...base,
        prompt: `「${c.f.look}」是哪一種地形？`,
        options: [right(c.f.name), ...mix.map((m) => wrong(m.name, `${m.name}是「${m.look}」，和${c.f.name}弄混了`))],
      };
    return {
      ...base,
      prompt: `下面哪一個是「${c.f.name}」的特色？`,
      options: [right(c.f.look), ...mix.map((m) => wrong(m.look, `這是${m.name}的特色，和${c.f.name}弄混了`))],
    };
  }
  // 2. 五個地方的土地利用（早期、後來）
  const LAND_PLACES = [
    { place: "宜蘭太平山", land: "山地", early: "採伐林木", now: "轉型成國家森林遊樂區" },
    { place: "新竹北埔", land: "丘陵", early: "在坡地開闢階梯狀茶園", now: "結合茶文化，發展休閒觀光" },
    { place: "桃園台地", land: "台地", early: "挖埤塘儲存雨水來灌溉", now: "部分埤塘填平，部分變成生態公園" },
    { place: "臺北盆地", land: "盆地", early: "靠淡水河航運發展商業", now: "發展成大都市，興建捷運" },
    { place: "屏東平原", land: "平原", early: "種植稻米和甘蔗", now: "改種蓮霧等熱帶水果" },
  ];
  function placeUse(v, seed) {
    const cands = [];
    for (const p of LAND_PLACES) for (const when of ["early", "now"]) cands.push({ p, when });
    const c = pick(cands, seed, v);
    const word = c.when === "early" ? "早期" : "後來";
    const others = shuffle(
      LAND_PLACES.filter((x) => x !== c.p),
      rng(`${seed}:others:${v}`),
    ).slice(0, 3);
    return {
      prompt: `${word}「${c.p[c.when]}」的是哪一個地方？`,
      figure: null,
      options: [right(c.p.place), ...others.map((o) => wrong(o.place, `${o.place}${word}是「${o[c.when]}」`))],
      explain: `${c.p.place}（${c.p.land}）：早期${c.p.early}；後來${c.p.now}。`,
      steps: [`${c.p.place}是${c.p.land}`, `早期：${c.p.early}`, `後來：${c.p.now}`],
      features: { place: true },
    };
  }
  // 3. 地形和自然現象的原因
  const EARTH_WHY = [
    {
      q: "臺灣島主要是怎麼形成的？",
      a: "兩個板塊擠壓，地層隆起",
      w: [
        ["一次火山噴發，岩漿堆成的", "臺灣島主要是板塊擠壓、地層隆起形成的，不是火山噴發"],
        ["河川的泥沙在海上堆積成的", "泥沙堆積形成的是沙洲等地形，不是整座島"],
        ["珊瑚長期生長，堆成了島", "珊瑚形成的是珊瑚礁海岸，不是整座島"],
      ],
      note: "臺灣在菲律賓海板塊和歐亞板塊的交界，大約 600 萬年前兩個板塊擠壓，臺灣島逐漸浮出海面",
    },
    {
      q: "為什麼臺灣常常發生地震？",
      a: "板塊現在還在擠壓",
      w: [
        ["臺灣四面都是海洋", "四面環海不會造成地震；地震和板塊運動有關"],
        ["臺灣的河川又短又急", "河川短而急和地形有關，不會造成地震"],
        ["山一直被雨水侵蝕", "侵蝕會帶走岩石和土壤，不是地震的原因"],
      ],
      note: "臺灣在菲律賓海板塊和歐亞板塊的交界，板塊到現在還在運動、擠壓",
    },
    {
      q: "板塊一直擠壓，為什麼臺灣的山沒有一直變高？",
      a: "山同時也被雨水侵蝕",
      w: [
        ["板塊已經停止移動了", "板塊還在運動，臺灣才會常常有地震"],
        ["侵蝕只會發生在海邊", "山區、河岸也會被雨水和河流侵蝕"],
        ["山上的樹木把山壓低了", "樹木不會把山壓低；是侵蝕帶走岩石和土壤"],
      ],
      note: "隆起讓地形變高；雨水和河流的侵蝕會帶走岩石和土壤。兩種作用同時進行",
    },
    {
      q: "臺灣的河川為什麼大多又短又急？",
      a: "島嶼狹長、山地多，落差大",
      w: [
        ["臺灣一年到頭很少下雨", "臺灣的雨其實很多；河川短而急是因為地形"],
        ["河川大多流過平原，坡度很小", "臺灣河川的上游多在山地，坡度很大"],
        ["臺灣的面積很大，河川都很長", "臺灣島狹長，山到海的距離短"],
      ],
      note: "臺灣島狹長、山地多，山到海的距離短、高低落差大，所以河川短、水流急",
    },
    {
      q: "臺灣西部海岸的沙洲，主要是怎麼形成的？",
      a: "河川帶來的泥沙堆積而成",
      w: [
        ["人們用機器填海造出來的", "許多沙洲是泥沙受河流和海浪作用，自然堆積形成的"],
        ["珊瑚長期生長，堆積而成", "珊瑚形成的是珊瑚礁，在南部海岸"],
        ["板塊擠壓，海底隆起", "沙洲是泥沙堆積成的，不是板塊擠壓隆起"],
      ],
      note: "山區的岩石、土壤被侵蝕，河川把泥沙帶到出海口，受海浪作用堆積成沙洲；沙洲和海岸之間的水域是潟湖",
    },
    {
      q: "臺灣南部墾丁一帶的海岸，為什麼有珊瑚礁？",
      a: "海水溫暖，適合珊瑚生長",
      w: [
        ["河川帶來很多泥沙堆積", "泥沙堆積形成沙洲、潟湖，是西部海岸的特色"],
        ["珊瑚礁是普通石頭，本來就在", "珊瑚礁是珊瑚等生物長期累積形成的，不是普通石頭"],
        ["海岸曲折，有天然港灣", "天然港灣是北部海岸的特色"],
      ],
      note: "臺灣南部比較溫暖，部分海域適合珊瑚生長；珊瑚長期生長，形成珊瑚礁海岸",
    },
    {
      q: "臺灣東部海岸，早期為什麼比較不容易開發？",
      a: "山地緊鄰海洋，海岸陡峭",
      w: [
        ["泥沙堆積，形成很多沙洲", "沙洲、潟湖是西部海岸的特色"],
        ["海水溫暖，到處是珊瑚礁", "珊瑚礁是南部海岸的特色"],
        ["海岸曲折，有很多港灣", "天然港灣是北部海岸的特色，反而方便船隻停靠"],
      ],
      note: "東部許多地方山地緊鄰海洋，登陸和交通都不容易；後來沿著海岸興建公路和鐵路",
    },
    {
      q: "臺灣各地的土地利用方式不一樣，主要是因為什麼？",
      a: "地形、水源和氣候不同",
      w: [
        ["只看人們喜歡做什麼", "土地利用不只看喜好，還要看地形、水源、氣候和交通"],
        ["臺灣各地的地形都一樣", "臺灣有山地、丘陵、台地、盆地、平原等不同的地形"],
        ["臺灣的土地都適合蓋房子", "陡峭的山坡、容易淹水的低地，都要考慮安全"],
      ],
      note: "不同地形的高度、坡度和水源不一樣，人們會依照環境選擇耕作、林業、居住或觀光",
    },
  ];
  function earthWhy(v, seed) {
    const c = pick(EARTH_WHY, seed, v);
    return {
      prompt: c.q,
      figure: null,
      options: [right(c.a), ...c.w.map(([t, why]) => wrong(t, why))],
      explain: `${c.note}。`,
      steps: [c.note],
      features: { why: true },
    };
  }
  // 4. 四邊的海岸和土地利用
  const COASTS = [
    { coast: "西部海岸", eg: "臺南七股", look: "地勢平緩，有沙洲和潟湖", use: "在潟湖養殖牡蠣，也曾開闢鹽田" },
    { coast: "北部海岸", eg: "新北野柳", look: "海岸曲折，有天然港灣", use: "發展港口和漁業，也有地質公園" },
    { coast: "東部海岸", eg: "花蓮豐濱", look: "山地緊鄰海洋，海岸陡峭", use: "在坡地開闢梯田，沿海邊修公路" },
    { coast: "南部海岸", eg: "屏東墾丁", look: "海水溫暖，有珊瑚礁", use: "發展觀光，也要好好保護珊瑚礁" },
  ];
  function coastUse(v, seed) {
    const cands = [];
    for (const c of COASTS) for (const dir of ["use", "coast"]) cands.push({ c, dir });
    const { c, dir } = pick(cands, seed, v);
    const others = COASTS.filter((x) => x !== c);
    const base = { figure: null, explain: `${c.coast}（例如${c.eg}）${c.look}：${c.use}。`, steps: COASTS.map((x) => `${x.coast}：${x.look} → ${x.use}`), features: { coast: true } };
    if (dir === "use")
      return {
        ...base,
        prompt: `「${c.use}」是臺灣哪一邊海岸的土地利用？`,
        options: [right(c.coast), ...others.map((o) => wrong(o.coast, `${o.coast}${o.look}，利用方式是「${o.use}」`))],
      };
    return {
      ...base,
      prompt: `${c.coast}（例如${c.eg}）的居民，怎麼利用當地的環境？`,
      options: [right(c.use), ...others.map((o) => wrong(o.use, `這是${o.coast}的利用方式`))],
    };
  }
  // 5. 變化的過程（因果鏈填空）
  const CHAINS = [
    {
      title: "臺灣島的形成",
      steps: ["兩個板塊互相擠壓", "地層受到擠壓、隆起", "臺灣島浮出海面", "板塊還在動，常有地震"],
      blank: 1,
      w: [
        ["火山噴出岩漿堆成島", "臺灣島主要是板塊擠壓、地層隆起形成的，不是火山噴發"],
        ["河川把泥沙堆到海上", "泥沙堆積形成的是沙洲，不是整座島"],
        ["板塊停下來，不再移動", "板塊到現在還在運動，才會常有地震"],
      ],
    },
    {
      title: "西部海岸地形的形成",
      steps: ["山區的岩石、土壤被侵蝕", "河川把泥沙帶到出海口", "泥沙堆積成沙洲", "沙洲和海岸之間形成潟湖"],
      blank: 2,
      w: [
        ["珊瑚長期生長成礁", "珊瑚礁在南部海岸，不是泥沙堆積成的"],
        ["人們用機器填海", "許多沙洲是泥沙自然堆積形成的"],
        ["泥沙全部沖到外海", "泥沙會在出海口附近堆積下來"],
      ],
    },
    {
      title: "西南沿海的地面慢慢變低",
      steps: ["大量抽取地下水", "地下水位下降", "地層受到壓密", "地表慢慢下陷"],
      blank: 2,
      w: [
        ["海平面上升", "地層下陷是土地本身變低，和海平面上升是不同的現象"],
        ["地下水馬上補回來", "地下水補注需要時間，不是取之不盡"],
        ["地層向上隆起", "抽太多地下水會讓地層壓密、變低，不是隆起"],
      ],
    },
    {
      title: "山坡地過度開發",
      steps: ["過度開發山坡地", "植被和水土保持被破壞", "遇到強降雨或地震", "發生山崩、土石流"],
      blank: 3,
      w: [
        ["發生地層下陷", "地層下陷是抽太多地下水造成的"],
        ["形成沙洲和潟湖", "沙洲、潟湖是泥沙在海岸堆積形成的"],
        ["山坡變得比以前更穩固", "植被和水土保持被破壞，山坡會更不穩"],
      ],
    },
    {
      title: "高雄愛河的變化",
      steps: ["都市人口和工廠增加", "汙水沒處理就排入河川", "河川受到汙染", "興建汙水下水道整治"],
      blank: 3,
      w: [
        ["只撈走河裡的垃圾", "只撈垃圾不夠，還要處理汙水、控制汙染來源"],
        ["只把河岸種花美化一下", "改善水質、處理汙水才是重點"],
        ["把河川填平蓋房子", "整治是要讓河川恢復乾淨，不是填平"],
      ],
    },
    {
      title: "桃園台地的土地利用",
      steps: ["台地較高，取水不容易", "挖埤塘儲存雨水灌溉", "工商業發展，部分埤塘填平", "部分埤塘變成生態公園"],
      blank: 1,
      w: [
        ["挖埤塘讓居民在裡面游泳", "埤塘早期主要是用來儲水灌溉"],
        ["開闢階梯狀茶園", "階梯狀茶園是新竹北埔丘陵的利用方式"],
        ["開闢鹽田來製鹽", "鹽田在西部沿海，不在台地上"],
      ],
    },
    {
      title: "屏東平原的農業",
      steps: ["種植稻米和甘蔗", "製糖產業沒落", "改種蓮霧等熱帶水果", "結合農業和休閒觀光"],
      blank: 2,
      w: [
        ["農民全部不再種田了", "農業轉型不是不種田，而是改種別的作物或結合觀光"],
        ["平原慢慢地變成了山地", "地形沒有改變，改變的是產業和需求"],
        ["改成挖埤塘儲水", "挖埤塘是桃園台地的做法"],
      ],
    },
    {
      title: "臺北盆地發展成都市",
      steps: ["淡水河航運方便", "人口和商業聚集", "形成都市，交通壅塞", "興建捷運等大眾運輸"],
      blank: 1,
      w: [
        ["開闢階梯狀茶園", "階梯狀茶園是新竹北埔的利用方式"],
        ["人口越來越少", "河運方便，讓人口和商業聚集"],
        ["改種蓮霧等熱帶水果", "改種蓮霧等熱帶水果的是屏東平原"],
      ],
    },
  ];
  function figChain(steps, blank) {
    return `<ol class="pk-chain" aria-label="變化的過程">${steps.map((s, i) => (i === blank ? '<li class="pk-blank" aria-label="空格">？</li>' : `<li>${esc(s)}</li>`)).join("")}</ol>`;
  }
  function causeNext(v, seed) {
    const c = pick(CHAINS, seed, v);
    const ans = c.steps[c.blank];
    return {
      prompt: `下面是「${c.title}」的過程，「？」應該填哪一個？`,
      figure: figChain(c.steps, c.blank),
      options: [right(ans), ...c.w.map(([t, why]) => wrong(t, why))],
      explain: `${c.steps.join(" → ")}。`,
      steps: [c.steps.map((s, i) => (i === c.blank ? `【${s}】` : s)).join(" → ")],
      features: { chain: 4 },
    };
  }
  // 6. 環境問題的原因和改善
  const ENV = [
    { problem: "山崩、土石流", cause: "過度開發山坡地", fix: "開發前評估安全，做好水土保持" },
    { problem: "地層下陷", cause: "過度抽取地下水", fix: "改種用水量少的作物，例如高粱" },
    { problem: "河川汙染", cause: "未處理的汙水直接排放", fix: "興建汙水下水道，處理汙水" },
    { problem: "海岸和海洋生物受害", cause: "隨手丟棄塑膠垃圾", fix: "減少一次性塑膠，參加淨灘" },
  ];
  function envFix(v, seed) {
    const cands = [];
    for (const e of ENV) for (const dir of ["cause", "fix"]) cands.push({ e, dir });
    const { e, dir } = pick(cands, seed, v);
    const others = ENV.filter((x) => x !== e);
    const base = { figure: null, explain: `${e.cause} → ${e.problem}；改善：${e.fix}。`, steps: ENV.map((x) => `${x.cause} → ${x.problem}；改善：${x.fix}`), features: { env: true } };
    if (dir === "cause")
      return {
        ...base,
        prompt: `「${e.cause}」最可能造成哪一種問題？`,
        options: [right(e.problem), ...others.map((o) => wrong(o.problem, `「${o.problem}」是${o.cause}造成的`))],
      };
    return {
      ...base,
      prompt: `想改善「${e.problem}」的問題，哪一個做法最適合？`,
      options: [right(e.fix), ...others.map((o) => wrong(o.fix, `這是改善「${o.problem}」的做法`))],
    };
  }
  // 7. 傳統建築和在地材料
  const BUILD = [
    {
      q: "澎湖望安島的花宅聚落，早期用哪些材料蓋房子？",
      a: "珊瑚礁岩、玄武岩和泥沙",
      w: [
        ["山區容易取得的石板", "石板是屏東霧臺魯凱族石板屋的材料"],
        ["從外地運來的鋼筋水泥", "傳統建築用的是當地容易取得的材料"],
        ["竹子、木頭和茅草", "花宅用的是當地的珊瑚礁岩和玄武岩"],
      ],
    },
    {
      q: "屏東霧臺的魯凱族傳統住宅，主要用什麼材料蓋的？",
      a: "石板",
      w: [
        ["珊瑚礁岩", "這是澎湖花宅聚落的材料"],
        ["鋼筋水泥", "傳統建築用的是當地容易取得的材料"],
        ["茅草", "魯凱族用的是山區容易取得的石板"],
      ],
    },
    {
      q: "用石板堆疊牆面、屋頂也鋪石板的傳統住宅，是哪一族的？",
      a: "魯凱族",
      w: [
        ["阿美族", "課本介紹的石板屋是屏東霧臺魯凱族的傳統住宅"],
        ["雅美族（達悟族）", "課本介紹的石板屋是屏東霧臺魯凱族的傳統住宅"],
        ["噶瑪蘭族", "課本介紹的石板屋是屏東霧臺魯凱族的傳統住宅"],
      ],
    },
    {
      q: "用珊瑚礁岩、玄武岩蓋石牆的花宅聚落在哪裡？",
      a: "澎湖望安島",
      w: [
        ["屏東霧臺", "屏東霧臺是魯凱族的石板屋"],
        ["宜蘭太平山", "太平山是從林場轉型的森林遊樂區"],
        ["新竹北埔", "北埔是丘陵上的茶園"],
      ],
    },
    {
      q: "課本介紹的魯凱族石板屋，在哪一個地方？",
      a: "屏東霧臺",
      w: [
        ["澎湖望安島", "澎湖望安島是花宅聚落"],
        ["桃園台地", "桃園台地以埤塘出名"],
        ["臺南七股", "七股在西部海岸，有潟湖和鹽田"],
      ],
    },
    {
      q: "花宅聚落和魯凱族石板屋，建材有什麼共同的地方？",
      a: "都用當地容易取得的材料",
      w: [
        ["兩個地方用一樣的材料", "材料不一樣：花宅用珊瑚礁岩、玄武岩，石板屋用石板"],
        ["都從外地運來昂貴材料", "兩個都是用當地的材料"],
        ["都只是為了好看", "建材和配置也是為了適應環境和生活需要"],
      ],
    },
    {
      q: "魯凱族的石板屋，為什麼適合山地生活？",
      a: "石板好取得，能遮風擋雨",
      w: [
        ["石板屋是現代的觀光建築", "石板屋原本就是有生活功能的傳統住宅"],
        ["山上沒有風雨，不必遮蔽", "山上也有風雨，石板屋能遮風擋雨"],
        ["石板是從澎湖運上山的", "石板是山區容易取得的材料"],
      ],
    },
    {
      q: "為什麼各地的傳統住宅，會用不同的建材？",
      a: "當地好取得的材料不一樣",
      w: [
        ["傳統建築都比現代建築差", "許多傳統建築運用了在地材料和適應環境的智慧"],
        ["大家只是喜歡不一樣的顏色", "建材的選擇和當地環境、生活需要有關"],
        ["政府規定每一族用的材料", "是依照當地的自然環境和容易取得的材料"],
      ],
    },
  ];
  function localBuild(v, seed) {
    const c = pick(BUILD, seed, v);
    return {
      prompt: c.q,
      figure: null,
      options: [right(c.a), ...c.w.map(([t, why]) => wrong(t, why))],
      explain: "澎湖望安島的花宅聚落用珊瑚礁岩、玄武岩和泥沙；屏東霧臺的魯凱族石板屋用石板。都是用當地容易取得的材料，適應當地環境。",
      steps: ["花宅聚落（澎湖望安島）：珊瑚礁岩、玄武岩、泥沙", "魯凱族石板屋（屏東霧臺）：石板，能遮風擋雨"],
      features: { build: true },
    };
  }
  // 8. 臺灣農業發展的年表（圖上的甲到戊）
  const ERAS = [
    { era: "舊石器時代", when: "5 萬～5 千年前" },
    { era: "新石器時代", when: "3500～2000 年前" },
    { era: "金屬器時代", when: "2000～400 年前" },
    { era: "大航海時代", when: "17 世紀" },
    { era: "清帝國時期", when: "18～19 世紀" },
  ];
  const SLOTS = ["甲", "乙", "丙", "丁", "戊"];
  const ERA_FACTS = [
    { fact: "長濱遺址：靠採集、漁撈和狩獵取得食物", era: 0 },
    { fact: "卑南遺址：已經有農業耕作", era: 1 },
    { fact: "十三行遺址：會煉鐵，用鐵製農具耕種", era: 2 },
    { fact: "荷蘭人引進黃牛，招募漢人來開墾", era: 3 },
    { fact: "鄭成功的軍隊一邊駐守、一邊耕種", era: 3 },
    { fact: "施世榜興建八堡圳，開發彰化平原", era: 4 },
    { fact: "郭錫瑠興建瑠公圳，開發臺北盆地", era: 4 },
    { fact: "吳沙招募移民，到宜蘭開墾", era: 4 },
  ];
  // 年表（HTML，手機上也排得下）：由左到右是早到晚，上面是甲到戊
  function figTimeline() {
    return `<div class="pk-timeline"><p class="pk-tl-ends" aria-hidden="true"><span>早</span><span>晚</span></p><ol aria-label="臺灣農業發展年表，由早到晚">${ERAS.map(
      // 名稱和年代分成兩段，窄的螢幕上在「時代」「～」後面換行，不會從字中間斷開
      (e, i) => `<li><b>${SLOTS[i]}</b><span><i>${esc(e.era.slice(0, 3))}</i><i>${esc(e.era.slice(3))}</i></span><small>${e.when.split(/(?<=～)/).map((x) => `<i>${esc(x)}</i>`).join("")}</small></li>`,
    ).join("")}</ol></div>`;
  }
  function eraTimeline(v, seed) {
    const c = pick(ERA_FACTS, seed, v);
    // 錯的選項：前後的時期先放，再放隔一個的；最遠的那一格不放
    const near = [0, 1, 2, 3, 4].filter((i) => i !== c.era).sort((a, b) => Math.abs(a - c.era) - Math.abs(b - c.era) || a - b).slice(0, 3);
    return {
      prompt: `下面是臺灣農業發展的年表。「${c.fact}」應該寫在年表的哪一格？`,
      figure: figTimeline(),
      options: [right(SLOTS[c.era]), ...near.map((i) => wrong(SLOTS[i], `${SLOTS[i]}是${ERAS[i].era}；這件事是${ERAS[c.era].era}的事`))],
      explain: `「${c.fact}」是${ERAS[c.era].era}（${ERAS[c.era].when}）的事。`,
      steps: [`${c.fact} → ${ERAS[c.era].era}`, `年表由早到晚：${ERAS.map((e, i) => `${SLOTS[i]} ${e.era}`).join("、")}`, `所以是「${SLOTS[c.era]}」`],
      features: { timeline: 5 },
    };
  }
  // 9. 清帝國時期的水圳
  const CANALS = [
    { who: "施世榜", canal: "八堡圳", area: "彰化平原" },
    { who: "郭錫瑠", canal: "瑠公圳", area: "臺北盆地" },
    { who: "曹謹", canal: "曹公圳", area: "鳳山地區" },
  ];
  function canalMatch(v, seed) {
    const cands = [];
    for (const c of CANALS) for (const dir of ["canal", "who", "area"]) cands.push({ c, dir });
    const { c, dir } = pick(cands, seed, v);
    const others = CANALS.filter((x) => x !== c);
    const steps = CANALS.map((x) => `${x.who}興建${x.canal} → 開發${x.area}`).concat(["吳沙招募移民開墾宜蘭（沒有興建這幾條水圳）"]);
    const base = { figure: null, explain: `清帝國時期，${c.who}興建${c.canal}，促進${c.area}的開發。`, steps, features: { canal: true } };
    if (dir === "canal")
      return {
        ...base,
        prompt: `清帝國時期興建的「${c.canal}」，促進了哪裡的開發？`,
        options: [right(c.area), ...others.map((o) => wrong(o.area, `${o.area}是${o.canal}（${o.who}）`)), wrong("宜蘭", "宜蘭是吳沙招募移民開墾的，不是靠這條水圳")],
      };
    if (dir === "who")
      return {
        ...base,
        prompt: `清帝國時期，${c.who}興建水圳，促進了哪裡的開發？`,
        options: [right(c.area), ...others.map((o) => wrong(o.area, `${o.area}是${o.who}興建的${o.canal}`)), wrong("宜蘭", "宜蘭是吳沙招募移民開墾的")],
      };
    return {
      ...base,
      prompt: `清帝國時期，是誰興建水圳，促進了${c.area}的開發？`,
      options: [right(c.who), ...others.map((o) => wrong(o.who, `${o.who}興建${o.canal}，開發的是${o.area}`)), wrong("吳沙", "吳沙是招募移民到宜蘭開墾")],
    };
  }

  // ======================= 社會〈製作小書看見臺灣〉 =======================
  // 1. 製作小書的順序（下一步做什麼）
  const BOOK_FLOW = ["選擇研究主題", "提出研究問題", "規劃目錄", "蒐集資料、記錄出處", "編排、裝訂成書", "舉辦展示會"];
  const MAKE_FLOW = ["把負責的資料準備齊全", "取下小書內頁附件", "把資料貼上或寫在對應頁面", "照組裝說明裝訂完成"];
  function bookStep(v, seed) {
    const cands = [0, 1, 2, 3, 4].map((i) => ({ flow: BOOK_FLOW, i, what: "製作「看見臺灣」小書" })).concat([0, 1, 2].map((i) => ({ flow: MAKE_FLOW, i, what: "照課本的四個步驟動手做" })));
    const c = pick(cands, seed, v);
    const { flow, i } = c;
    const next = flow[i + 1];
    // 錯的選項：前一步、跳過一步、更後面的步驟、更前面的步驟（照這個順序挑）
    const picks = [];
    if (i > 0) picks.push(wrong(flow[i - 1], `「${flow[i - 1]}」要在「${flow[i]}」之前做`));
    if (i + 2 < flow.length) picks.push(wrong(flow[i + 2], `跳過了「${next}」`));
    for (let k = flow.length - 1; k > i + 2; k--) picks.push(wrong(flow[k], `「${flow[k]}」是更後面的步驟`));
    for (let k = i - 2; k >= 0; k--) picks.push(wrong(flow[k], `「${flow[k]}」要在「${flow[i]}」之前做`));
    if (picks.length < 3) picks.push(wrong("舉辦展示會", "小書還沒做好，還不能展示"));
    return {
      prompt: `${c.what}，「${flow[i]}」之後，下一步要做什麼？`,
      figure: null,
      options: [right(next), ...picks.slice(0, 3)],
      explain: `順序：${flow.join(" → ")}。`,
      steps: [flow.map((x, k) => (k === i + 1 ? `【${x}】` : x)).join(" → ")],
      features: { flow: true },
    };
  }
  // 2. 好的研究問題
  const TOPICS = [
    { topic: "臺灣的高山", why: "為什麼臺灣有這麼多高山？", yesno: "臺灣是不是有很多很高的山呢？", feel: "臺灣的高山好壯觀" },
    { topic: "臺灣的烏魚季", why: "為什麼烏魚季常在冬天？", yesno: "臺灣的漁民會不會捕烏魚呢？", feel: "我覺得烏魚子很好吃" },
    { topic: "雅美族的名稱", why: "為什麼雅美族有兩個名稱？", yesno: "雅美族是不是住在蘭嶼呢？", feel: "雅美族的拼板舟好漂亮" },
    { topic: "桃園的埤塘", why: "為什麼桃園有很多埤塘？", yesno: "現在的桃園還有沒有埤塘？", feel: "埤塘旁邊的風景很美" },
    { topic: "墾丁的珊瑚礁", why: "為什麼墾丁有珊瑚礁？", yesno: "墾丁的海邊是不是有珊瑚礁？", feel: "我好想去墾丁看珊瑚" },
    { topic: "西南沿海的地層下陷", why: "為什麼西南沿海會地層下陷？", yesno: "西南沿海是不是有地層下陷？", feel: "地層下陷聽起來好可怕" },
    { topic: "魯凱族的石板屋", why: "為什麼魯凱族用石板蓋房子？", yesno: "魯凱族是不是住在石板屋裡？", feel: "石板屋看起來很特別" },
    { topic: "臺北的捷運", why: "為什麼臺北要興建捷運？", yesno: "臺北是不是有很多條捷運？", feel: "我最喜歡搭捷運了" },
  ];
  function researchQ(v, seed) {
    const c = pick(TOPICS, seed, v);
    return {
      prompt: `小組想研究「${c.topic}」。下面哪一個最適合當作深入探究的研究問題？`,
      figure: null,
      options: [
        right(c.why),
        wrong(c.topic, "這只是主題的名稱，還沒說出想知道什麼"),
        wrong(c.yesno, "只能回答是或不是，很難深入探究"),
        wrong(c.feel, "這是感想，不是要查資料才能回答的問題"),
      ],
      explain: "用「為什麼」開頭的問題，要查資料、解釋原因才能回答，適合深入探究。",
      steps: ["主題是研究的範圍；研究問題要說出想知道什麼", `「${c.why}」要查資料、解釋原因才能回答`],
      features: { research: true },
    };
  }
  // 3. 資料出處要記什麼
  const SOURCES = [
    { kind: "實體書籍", fields: "作者、書名、出版時間、出版社" },
    { kind: "新聞報導", fields: "作者、日期、標題、報紙名稱" },
    { kind: "網路資料", fields: "網站名稱、網址、查詢日期" },
    { kind: "自己拍的照片", fields: "拍攝者、拍攝時間" },
  ];
  function sourceFields(v, seed) {
    const cands = [];
    for (const s of SOURCES) for (const dir of ["fields", "kind"]) cands.push({ s, dir });
    const { s, dir } = pick(cands, seed, v);
    const others = SOURCES.filter((x) => x !== s);
    const base = { figure: null, explain: `${s.kind}的出處要記：${s.fields}。`, steps: SOURCES.map((x) => `${x.kind}：${x.fields}`), features: { source: true } };
    if (dir === "fields")
      return {
        ...base,
        prompt: `小書裡用到「${s.kind}」，出處要記錄哪些？`,
        options: [right(s.fields), ...others.map((o) => wrong(o.fields, `這是「${o.kind}」要記錄的`))],
      };
    return {
      ...base,
      prompt: `資料出處記的是「${s.fields}」，這是哪一種資料？`,
      options: [right(s.kind), ...others.map((o) => wrong(o.kind, `${o.kind}要記的是「${o.fields}」`))],
    };
  }
  // 4. 想說明的事，用哪一種資料最清楚
  const SHOW = { 地圖: "說明位置在哪裡", 照片: "讓讀者看到外觀", 文字解說: "說明原因或過程", 新聞報導: "了解最近發生的事" };
  const SHOW_NEEDS = [
    ["讓讀者知道蘭嶼在哪裡", "地圖"],
    ["讓讀者看到石板屋的外觀", "照片"],
    ["說明臺灣為什麼有很多高山", "文字解說"],
    ["了解今年烏魚季的最新消息", "新聞報導"],
    ["讓讀者知道高山分布在哪裡", "地圖"],
    ["讓讀者看到野柳岩石的樣子", "照片"],
    ["說明魯凱族為什麼用石板", "文字解說"],
    ["了解上週淨灘活動的情形", "新聞報導"],
  ];
  function showWay(v, seed) {
    const [need, a] = pick(SHOW_NEEDS, seed, v);
    return {
      prompt: `小書想「${need}」，用哪一種資料最清楚？`,
      figure: null,
      options: [right(a), ...Object.keys(SHOW).filter((k) => k !== a).map((k) => wrong(k, `${k}比較適合${SHOW[k]}`))],
      explain: `要${SHOW[a]}，用${a}最清楚。`,
      steps: Object.entries(SHOW).map(([k, t]) => `${k}：${t}`),
      features: { show: true },
    };
  }
  // 5. 蒐集資料的四種方式
  const WAYS = { 實體書籍: "閱讀書本", 新聞或報紙: "看新聞報導", 上網查找: "用網路搜尋", 實地踏查: "親自到現場觀察、拍照、訪問" };
  const WAY_CASES = [
    ["到七股潟湖觀察，訪問養蚵的人", "實地踏查"],
    ["到圖書館借一本原住民族的書", "實體書籍"],
    ["從報上剪下烏魚季的消息", "新聞或報紙"],
    ["在政府機關的網站查地層下陷", "上網查找"],
    ["到霧臺拍下石板屋的牆和屋頂", "實地踏查"],
    ["讀一本介紹臺灣地形的書", "實體書籍"],
    ["看電視播報愛河整治的消息", "新聞或報紙"],
    ["在專業機構的網站查珊瑚礁", "上網查找"],
  ];
  function collectWay(v, seed) {
    const [what, a] = pick(WAY_CASES, seed, v);
    return {
      prompt: `「${what}」，是用哪一種方式蒐集資料？`,
      figure: null,
      options: [right(a), ...Object.keys(WAYS).filter((k) => k !== a).map((k) => wrong(k, `${k}是${WAYS[k]}`))],
      explain: `課本介紹四種蒐集資料的方式：${Object.entries(WAYS).map(([k, t]) => `${k}（${t}）`).join("、")}。`,
      steps: [`「${what}」→ ${a}（${WAYS[a]}）`],
      features: { collect: true },
    };
  }
  // 6. 做小書時的好做法（課程裡的錯誤想法當錯的選項）
  const PRACTICE = [
    {
      when: "上網查到第一筆資料時",
      a: "先確認來源，再比較別的資料",
      w: [
        ["第一筆一定正確，直接抄下來", "網路上的資料要確認來源、比較內容"],
        ["網路上的資料全都不能用", "可以用，但要選來源清楚、可靠的網站"],
        ["改成自己的話，就不用寫出處", "參考別人的資料，還是要記錄出處"],
      ],
    },
    {
      when: "小組分好工作之後",
      a: "互相溝通，把成果整合起來",
      w: [
        ["各做各的，做完就好，不用討論", "分工後還要溝通，成果才接得起來"],
        ["工作都交給組長一個人做", "組長負責協調，大家一起承擔"],
        ["只做自己喜歡的部分就好", "要照工作需要分工，一起確認成果"],
      ],
    },
    {
      when: "發現製作進度落後時",
      a: "找出原因，和組員一起調整",
      w: [
        ["表示整個計畫已經失敗了", "進度落後可以找出原因、調整工作"],
        ["不告訴組員，自己偷偷趕", "要讓組員知道，一起重新安排"],
        ["跳過檢查資料，直接拿去裝訂", "還是要檢查內容和頁面順序"],
      ],
    },
    {
      when: "在展示會介紹自己的小書時",
      a: "用自己的話，說明研究的發現",
      w: [
        ["照著每一頁念一遍就好", "要理解內容，用自己的話說明"],
        ["把書放在桌上，不用多做介紹", "可以安排一到兩位專家介紹、回答問題"],
        ["只介紹封面畫得多漂亮", "重點是研究的主題和主要發現"],
      ],
    },
    {
      when: "參觀別組的小書時",
      a: "讀內容、提出問題，記下發現",
      w: [
        ["只要看封面和書名就夠了", "要閱讀內容，才看得到別組的發現"],
        ["比一比哪一本做得最厚最重", "重點是內容，不是厚度"],
        ["有疑問也不要問，免得被同學笑", "主動提問是深入理解的好方法"],
      ],
    },
    {
      when: "選擇研究主題時",
      a: "選自己好奇、找得到資料的題目",
      w: [
        ["範圍越大、越難的題目越好", "範圍太大容易失去焦點，可以縮小主題"],
        ["一定要選以前完全沒有學過的題目", "可以從學過的內容延伸，提出新的問題"],
        ["朋友喜歡什麼就選什麼", "從自己的興趣出發，比較願意主動查資料"],
      ],
    },
    {
      when: "規劃小書內容時",
      a: "先列目錄，之後再調整",
      w: [
        ["等整本書做完才寫目錄", "可以先規劃目錄，之後再調整"],
        ["查到的資料全部放進去", "資料要切合研究問題，不是越多越好"],
        ["只放文字，不放照片和地圖", "可以依內容搭配照片或地圖"],
      ],
    },
    {
      when: "小書展示會結束後",
      a: "放到班級圖書館給同學看",
      w: [
        ["小書就沒有用了，可以丟掉", "小書可以保存，繼續給別人閱讀"],
        ["把資料出處那一頁撕掉", "作品要保留清楚的資料出處"],
        ["帶回家收起來，不給別人看", "課本建議放在班級圖書館，讓同學繼續閱讀"],
      ],
    },
  ];
  function goodPractice(v, seed) {
    const c = pick(PRACTICE, seed, v);
    return {
      prompt: `製作小書，${c.when}，哪一種做法最適合？`,
      figure: null,
      options: [right(c.a), ...c.w.map(([t, why]) => wrong(t, why))],
      explain: `${c.when}：${c.a}。`,
      steps: [`${c.when} → ${c.a}`],
      features: { practice: true },
    };
  }

  // ---------- 題型包 ----------
  // match：課程名稱（去掉空白）符合就用這個包；slots：每卷的題目（每卷都一樣的題型，順序固定）
  const PACKS = [
    {
      id: "sky",
      title: "神秘的天空",
      subject: "自然",
      source: "五上自然",
      match: /神[秘祕]的天空/,
      slots: [
        ["dayLength", dayLength],
        ["noonOrder", noonOrder],
        ["shadow", shadow],
        ["readAltitude", readAltitude],
        ["sunrisePoint", sunrisePoint],
        ["dipperPolaris", dipperPolaris],
        ["starRotation", starRotation],
        ["magnitude", magnitude],
        ["asterism", asterism],
        ["planets", planets],
      ],
    },
    {
      id: "burn",
      title: "燃燒與生鏽",
      subject: "自然",
      source: "五上自然",
      match: /燃燒與生鏽/,
      slots: [
        ["roleM", variablesRole("操縱")],
        ["roleR", variablesRole("應變")],
        ["fairDesign", fairDesign],
        ["fireTriangle", fireTriangle],
        ["ignition", ignition],
        ["rustPair", rustPair],
        ["airParts", airParts],
        ["rustproof", rustproof],
      ],
    },
    {
      id: "land",
      title: "土地的利用與變遷",
      subject: "社會",
      source: "五上社會",
      match: /土地的利用與變遷/,
      slots: [
        ["landformTerm", landformTerm],
        ["placeUse", placeUse],
        ["earthWhy", earthWhy],
        ["coastUse", coastUse],
        ["causeNext", causeNext],
        ["envFix", envFix],
        ["localBuild", localBuild],
        ["eraTimeline", eraTimeline],
        ["canalMatch", canalMatch],
      ],
    },
    {
      id: "book",
      title: "製作小書看見臺灣",
      subject: "社會",
      source: "五上社會",
      match: /製作小書|看見[臺台]灣/,
      slots: [
        ["bookStep", bookStep],
        ["researchQ", researchQ],
        ["sourceFields", sourceFields],
        ["showWay", showWay],
        ["collectWay", collectWay],
        ["goodPractice", goodPractice],
      ],
    },
  ];
  const byId = (id) => PACKS.find((p) => p.id === id) || null;
  const titleOf = (c) => String((c && c.document && c.document.course && c.document.course.title) || (c && c.title) || "").replace(/\s+/g, "");
  // 這些課程（課程物件或標題）對得上哪些題型包（不重複，照包的順序）
  function forCourses(courses) {
    const titles = (courses || []).map(titleOf);
    return PACKS.filter((p) => titles.some((t) => p.match.test(t))).map((p) => ({ id: p.id, title: p.title, subject: p.subject, source: p.source, count: p.slots.length }));
  }
  // 出一卷：packIds 照順序，version 是 A 到 H
  function paper(packIds, version) {
    const v = VERSIONS.indexOf(version);
    if (v < 0) throw Error("卷別要是 A 到 H");
    const packs = packIds.map(byId).filter(Boolean);
    if (!packs.length) throw Error("沒有對得上的題型包");
    const questions = [];
    const total = packs.reduce((t, p) => t + p.slots.length, 0);
    // 正確答案的位置：每個位置次數差不多，但順序打亂，看不出規律
    // 題數不是 4 的倍數時，多出來的那幾次輪流給不同的位置（八卷加起來還是平均）
    const spots = shuffle(Array.from({ length: total }, (_, i) => (i + v) % 4), rng(`${packIds.join("+")}:${version}:spots`));
    let n = 0;
    for (const p of packs)
      p.slots.forEach(([kind, make], i) => {
        const q = make(v, `${p.id}:${kind}`);
        const k = q.options.length;
        const at = spots[n] % k;
        const r = rng(`${p.id}:${kind}:${version}:options`);
        const rest = shuffle(q.options.slice(1), r);
        const options = rest.slice(0, at).concat([q.options[0]], rest.slice(at));
        questions.push({
          id: `${p.id}-${kind}-${version}`,
          pack: p.id,
          kind,
          no: ++n,
          prompt: q.prompt,
          figure: q.figure,
          options: options.map((o) => o.text),
          wrong: options.map((o) => o.wrong),
          answer: at,
          explain: q.explain,
          steps: q.steps,
          features: q.features,
          slot: i,
        });
      });
    return { version, packs: packs.map((p) => ({ id: p.id, title: p.title, subject: p.subject, source: p.source })), questions };
  }

  // ---------- 可列印的 A 到 H 卷 ----------
  // 印在紙上：星空圖改成白底（省墨水），其他圖照原樣
  const PRINT_INK = [
    ['rx="10" fill="#14213d"', 'rx="10" fill="#ffffff" stroke="#c9c2b0"'],
    ["#fff8d6", INK],
    ["#9fb0c8", "#a9b4b1"],
    ["#f2c14e", "#b9770e"],
    ["#c9d3e3", SOFT],
  ];
  const inkFriendly = (fig) => PRINT_INK.reduce((t, [a, b]) => t.split(a).join(b), fig);
  const PRINT_CSS = `
    body{font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif;color:#1f2a28;margin:0;padding:24px;line-height:1.55;font-size:15px}
    .tools{position:sticky;top:0;z-index:2;background:#f6f3ea;border:1px solid #ddd7c7;border-radius:10px;padding:10px 14px;margin:0 0 24px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .tools b{margin-right:4px}
    .tools button{font:inherit;font-size:14px;padding:6px 12px;border-radius:8px;border:1px solid #1f3a36;background:#fff;color:#1f3a36;cursor:pointer}
    .tools button[aria-pressed="true"]{background:#1f3a36;color:#fff}
    .tools small{flex-basis:100%;color:#555}
    [hidden]{display:none!important}
    .paper{break-after:page;page-break-after:always;margin-bottom:40px}
    header{border-bottom:2px solid #1f3a36;margin-bottom:12px}
    h1{font-size:19px;margin:0 0 4px}
    header p{margin:0 0 8px;font-size:14px}
    .qs{list-style:none;padding:0;margin:0}
    .q{break-inside:avoid;page-break-inside:avoid;margin:0 0 16px}
    .q p{margin:0 0 6px;padding-left:1.9em;text-indent:-1.9em}
    .q p b{display:inline-block;min-width:1.9em;text-indent:0}
    .q .opts,.q .fig{margin-left:1.9em}
    .q.side .fig{margin-left:0}
    .q.side{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:18px;align-items:start}
    .q.side>p{grid-column:1/-1}
    .q.side .opts{grid-column:1;grid-row:2;grid-template-columns:1fr}
    .q.side .fig{grid-column:2;grid-row:2;margin:0}
    .fig{margin:4px 0 8px}
    .fig svg{display:block;width:auto;height:auto;max-width:260px;max-height:200px}
    .fig svg.pk-sky{max-width:300px;max-height:286px}
    .fig.wide svg{max-width:min(100%,360px);max-height:none}
    .pk-timeline{max-width:560px;font-size:13px}
    .pk-tl-ends{display:flex;justify-content:space-between;margin:0 0 2px;color:#555;font-size:12px}
    .pk-timeline ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));position:relative;text-align:center}
    .pk-timeline ol::before{content:"";position:absolute;left:0;right:8px;top:13px;border-top:2px solid #1f3a36}
    .pk-timeline ol::after{content:"";position:absolute;right:0;top:8px;border-left:10px solid #1f3a36;border-top:6px solid transparent;border-bottom:6px solid transparent}
    .pk-timeline li{display:flex;flex-direction:column;align-items:center;line-height:1.3}
    .pk-timeline b{position:relative;z-index:1;width:26px;height:26px;border-radius:50%;border:1.5px solid #1f3a36;background:#fff;display:flex;align-items:center;justify-content:center;margin-bottom:3px}
    .pk-timeline small{color:#555;font-size:11px}
    .pk-timeline i{font-style:normal;display:inline-block}
    .opts{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:3px 18px}
    .pk-table{border-collapse:collapse;font-size:13px;margin:4px 0}
    .pk-table th,.pk-table td{border:1px solid #888;padding:3px 7px;text-align:left}
    .pk-chain{list-style:none;padding:0;margin:4px 0 8px;display:flex;flex-direction:column;align-items:flex-start;gap:14px;font-size:14px}
    .pk-chain li{position:relative;border:1.5px solid #888;border-radius:8px;padding:2px 10px}
    .pk-chain li:not(:last-child)::after{content:"↓";position:absolute;left:14px;bottom:-15px;font-size:12px;line-height:1;color:#555}
    .pk-chain li.pk-blank{border-style:dashed;min-width:5em;text-align:center;font-weight:700}
    .keys>h1{margin-top:0}
    .note{font-size:13px;color:#555;margin:0 0 12px}
    .grid{border-collapse:collapse;font-size:13px;margin:0 0 18px}
    .grid th,.grid td{border:1px solid #999;padding:3px 0;width:2.1em;text-align:center}
    .grid th:first-child{width:3.4em}
    .key{margin:0 0 14px}
    .key h2{font-size:16px;margin:14px 0 4px;break-after:avoid;page-break-after:avoid}
    .key ol{margin:0;padding-left:24px;font-size:13px}
    .key li{break-inside:avoid;page-break-inside:avoid;margin:0 0 3px}
    .key small{color:#555}
    @media print{body{padding:0;font-size:14px}.tools{display:none}}
  `;
  const MARKS = ["(A)", "(B)", "(C)", "(D)"];
  const LETTER = ["A", "B", "C", "D"];
  // 只印其中一卷：家長在瀏覽器打開這個檔案，按一下要印的卷就好（不用另外選頁數）
  const PRINT_JS = `(function(){var bs=document.querySelectorAll(".tools [data-only]");function show(v){document.querySelectorAll("[data-v]").forEach(function(el){el.hidden=v!=="all"&&el.getAttribute("data-v")!==v});var g=document.querySelector(".overview");if(g)g.hidden=v!=="all";bs.forEach(function(b){b.setAttribute("aria-pressed",String(b.getAttribute("data-only")===v))})}bs.forEach(function(b){b.addEventListener("click",function(){var v=b.getAttribute("data-only");show(v);if(b.hasAttribute("data-print"))setTimeout(function(){window.print()},50)})})})();`;
  function printHTML(packIds, opts = {}) {
    const papers = VERSIONS.map((v) => paper(packIds, v));
    const units = papers[0].packs.map((p) => `〈${p.title}〉`).join("");
    const title = `${opts.title ? `${opts.title}：` : ""}${units}練習卷`;
    const item = (q) => {
      // 方方的圖放在選項右邊；長條的圖（日出日落、地平線）和表格放在題目下面
      const box = q.figure && q.figure.startsWith("<svg") ? q.figure.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/) : null;
      const side = Boolean(box) && Number(box[1]) / Number(box[2]) <= 2.4;
      const fig = q.figure ? `<div class="fig${box && !side ? " wide" : ""}">${inkFriendly(q.figure)}</div>` : "";
      return `<li class="q${side ? " side" : ""}"><p><b>${q.no}.</b>${esc(q.prompt)}</p>${side ? "" : fig}<ol class="opts">${q.options.map((o, i) => `<li>${MARKS[i]} ${esc(o)}</li>`).join("")}</ol>${side ? fig : ""}</li>`;
    };
    const sheet = (p) =>
      `<section class="paper" data-v="${p.version}"><header><h1>${esc(title)}　${p.version} 卷</h1><p>姓名：＿＿＿＿＿＿　日期：＿＿＿＿＿＿　答對：＿＿＿ / ${p.questions.length} 題</p></header><ol class="qs">${p.questions.map(item).join("")}</ol></section>`;
    const n = papers[0].questions.length;
    const overview = `<table class="grid overview"><thead><tr><th>卷</th>${papers[0].questions.map((q) => `<th>${q.no}</th>`).join("")}</tr></thead><tbody>${papers
      .map((p) => `<tr><th>${p.version} 卷</th>${p.questions.map((q) => `<td>${LETTER[q.answer]}</td>`).join("")}</tr>`)
      .join("")}</tbody></table>`;
    const key = (p) =>
      `<section class="key" data-v="${p.version}"><h2>${p.version} 卷答案和算法</h2><ol>${p.questions.map((q) => `<li><b>${MARKS[q.answer]} ${esc(q.options[q.answer])}</b><br><small>${q.steps.map(esc).join("；")}</small></li>`).join("")}</ol></section>`;
    const tools = `<nav class="tools" aria-label="列印"><b>要印哪一卷？</b>${VERSIONS.map((v) => `<button type="button" data-only="${v}" data-print aria-pressed="false">${v} 卷</button>`).join("")}<button type="button" data-only="all" aria-pressed="true">全部顯示</button><small>按一下就只印那一卷和它的答案（一卷約 ${n} 題）。也可以直接用瀏覽器的列印，印全部。</small></nav>`;
    return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><style>${PRINT_CSS}</style></head><body>${tools}${papers.map(sheet).join("")}<div class="keys"><h1>答案卷</h1><p class="note">題目和圖都是用公式算出來的（太陽的位置和日出日落，用課本裡嘉義的資料核對過）。每個錯的選項，都對應一種常見的錯誤想法。</p>${overview}${papers.map(key).join("")}</div><script>${PRINT_JS}</script></body></html>`;
  }

  L.Packs = {
    VERSIONS,
    printHTML,
    PACKS: PACKS.map((p) => ({ id: p.id, title: p.title, subject: p.subject, source: p.source, count: p.slots.length })),
    forCourses,
    paper,
    // 給測試用：公式本身
    sun: { sunPosition, sunTimes, noonAltitude, riseAzimuth, dir8, PLACES },
    stars: { DIPPER, POLARIS, sky },
    rng,
  };
})(window);
