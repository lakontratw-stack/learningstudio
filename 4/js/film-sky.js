// 電影課〈神秘的天空〉（2026-12-10）：一個天空世界、7 場一鏡到底。
// 世界：嘉義（北回歸線經過，課本四季資料的地點）的一小片地面、一根竿子、一個像課本「圓頂帳篷」的透明天空圓頂。
// 白天在圓頂外面看（太陽的路線、影子、高度角、晝夜長短），天黑後鏡頭飛進圓頂裡、轉身面向北方看星星。
// 太陽位置用和 js/packs.js 一樣的 NOAA 公式（測試會比對課本的嘉義資料）；星星用真實星表（js/sky-data.js）照恆星時算。
(function SkyFilm(g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  if (!L.Film) return;
  const { D2R, clamp, lerp, smooth, V, dir, rng } = L.Film.kit;

  // ---------- 地點與尺寸 ----------
  const PLACE = { name: "嘉義", lat: 23.48, lon: 120.45 };
  const R = 10; // 圓頂半徑
  const STICK = 1.6; // 竿子高度
  const TERMS = { 79: "春分", 172: "夏至", 266: "秋分", 356: "冬至" };
  const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const yday = (doy) => ((((Math.round(doy) - 1) % 365) + 365) % 365) + 1;
  function dateOf(doy) {
    let d = yday(doy),
      m = 0;
    while (d > MONTH_DAYS[m]) d -= MONTH_DAYS[m++];
    return [m + 1, d];
  }
  function dateName(doy) {
    const t = TERMS[yday(doy)];
    if (t) return t;
    const [m, d] = dateOf(doy);
    return `${m} 月 ${d} 日`;
  }
  const clockText = (min) => {
    const m = ((Math.round(min) % 1440) + 1440) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  };
  const span = (min) => `${Math.floor(min / 60)} 小時 ${Math.round(min % 60)} 分`;

  // ---------- 太陽（NOAA 簡化公式；和 js/packs.js 相同） ----------
  function sunAt(doy, minutes) {
    const day = (((doy - 1) % 365) + 365) % 365;
    const y = ((2 * Math.PI) / 365) * (day + (minutes / 60 - 12) / 24);
    const eot = 229.18 * (0.000075 + 0.001868 * Math.cos(y) - 0.032077 * Math.sin(y) - 0.014615 * Math.cos(2 * y) - 0.040849 * Math.sin(2 * y));
    const decl =
      0.006918 - 0.399912 * Math.cos(y) + 0.070257 * Math.sin(y) - 0.006758 * Math.cos(2 * y) + 0.000907 * Math.sin(2 * y) - 0.002697 * Math.cos(3 * y) + 0.00148 * Math.sin(3 * y);
    return { decl: decl / D2R, eot };
  }
  // 太陽的高度角、方位角（方位角從北方順時針：東 90、南 180、西 270）
  function sunPos(doy, minutes) {
    const dd = Math.floor(minutes / 1440);
    const d = doy + dd,
      m = minutes - dd * 1440;
    const { decl, eot } = sunAt(d, m);
    const ha = (m + eot + 4 * PLACE.lon - 480) / 4 - 180;
    const p = PLACE.lat * D2R,
      dl = decl * D2R,
      h = ha * D2R;
    const cosZ = Math.sin(p) * Math.sin(dl) + Math.cos(p) * Math.cos(dl) * Math.cos(h);
    const alt = 90 - Math.acos(clamp(cosZ, -1, 1)) / D2R;
    const az = (Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(p) - Math.tan(dl) * Math.cos(p)) / D2R + 540) % 360;
    return { alt, az };
  }
  // 日出日落（分鐘；地平線用 -0.833 度：大氣折射加太陽半徑）
  function sunTimes(doy) {
    const { decl, eot } = sunAt(doy, 720);
    const p = PLACE.lat * D2R,
      dl = decl * D2R;
    const H = Math.acos(clamp((Math.sin(-0.833 * D2R) - Math.sin(p) * Math.sin(dl)) / (Math.cos(p) * Math.cos(dl)), -1, 1)) / D2R;
    return { rise: Math.round(720 - 4 * (PLACE.lon + H) - eot + 480), set: Math.round(720 - 4 * (PLACE.lon - H) - eot + 480) };
  }
  const sunDir = (doy, min) => {
    const s = sunPos(doy, min);
    return dir(s.az, s.alt);
  };
  // 方位角 → 「東偏北 26°」這樣的說法
  function bearing(az) {
    const a = ((az % 360) + 360) % 360;
    const near = (x, c) => Math.abs(((x - c + 540) % 360) - 180) < 2.5;
    if (near(a, 0)) return "正北";
    if (near(a, 90)) return "正東";
    if (near(a, 180)) return "正南";
    if (near(a, 270)) return "正西";
    if (a < 90) return a < 45 ? `北偏東 ${Math.round(a)}°` : `東偏北 ${Math.round(90 - a)}°`;
    if (a < 180) return a < 135 ? `東偏南 ${Math.round(a - 90)}°` : `南偏東 ${Math.round(180 - a)}°`;
    if (a < 270) return a < 225 ? `南偏西 ${Math.round(a - 180)}°` : `西偏南 ${Math.round(270 - a)}°`;
    return a < 315 ? `西偏北 ${Math.round(a - 270)}°` : `北偏西 ${Math.round(360 - a)}°`;
  }
  const DIR8 = ["北", "東北", "東", "東南", "南", "西南", "西", "西北"];
  const dir8 = (az) => DIR8[Math.round((((az % 360) + 360) % 360) / 45) % 8];

  // ---------- 恆星 ----------
  // 2026 年的恆星時（度）
  function lst(doy, min) {
    const jd = 2461041.5 + (doy - 1) + (min - 480) / 1440;
    return (((280.46061837 + 360.98564736629 * (jd - 2451545.0) + PLACE.lon) % 360) + 360) % 360;
  }
  // 赤道座標的單位向量 → 地平座標（x 東、y 北、z 上）的旋轉
  function horMatrix(theta) {
    const t = theta * D2R,
      p = PLACE.lat * D2R;
    const st = Math.sin(t),
      ct = Math.cos(t),
      sp = Math.sin(p),
      cp = Math.cos(p);
    return [-st, ct, 0, -ct * sp, -st * sp, cp, ct * cp, st * cp, sp];
  }
  const eqVec = (ra, dec) => [Math.cos(dec * D2R) * Math.cos(ra * D2R), Math.cos(dec * D2R) * Math.sin(ra * D2R), Math.sin(dec * D2R)];
  const apply = (M, e) => [M[0] * e[0] + M[1] * e[1] + M[2] * e[2], M[3] * e[0] + M[4] * e[1] + M[5] * e[2], M[6] * e[0] + M[7] * e[1] + M[8] * e[2]];
  // 星星的名字（課本用的名字）
  const NAMES = {
    11767: "北極星",
    54061: "天樞",
    53910: "天璇",
    58001: "天璣",
    59774: "天權",
    62956: "玉衡",
    65378: "開陽",
    67301: "搖光",
    8886: "閣道二",
    6686: "閣道三",
    4427: "策",
    3179: "王良四",
    746: "王良一",
    69673: "大角星",
    65474: "角宿一",
    57632: "五帝座一",
    91262: "織女一",
    97649: "河鼓二",
    102098: "天津四",
    113963: "室宿一",
    113881: "室宿二",
    1067: "壁宿一",
    677: "壁宿二",
    32349: "天狼星",
    37279: "南河三",
    27989: "參宿四",
    24436: "參宿七",
  };
  const CON = { 69673: "牧夫座", 65474: "室女座", 57632: "獅子座", 91262: "天琴座", 97649: "天鷹座", 102098: "天鵝座", 113963: "飛馬座", 113881: "飛馬座", 1067: "飛馬座", 677: "仙女座", 32349: "大犬座", 37279: "小犬座", 27989: "獵戶座" };
  const NICK = { 91262: "織女星", 97649: "牛郎星" };
  // 課本寫的星等（畫面上的數字要和課本一樣）
  const BOOK_MAG = { 32349: "−1.5", 91262: "0", 97649: "0.8", 102098: "1.3", 11767: "2" };
  // 星群：用星星編號（Hipparcos）連起來
  const GROUPS = {
    dipper: [67301, 65378, 62956, 59774, 58001, 53910, 54061, 59774],
    cas: [8886, 6686, 4427, 3179, 746],
    spring: [69673, 65474, 57632, 69673],
    summer: [91262, 97649, 102098, 91262],
    autumn: [113963, 113881, 677, 1067, 113963],
    winter: [32349, 37279, 27989, 32349],
  };
  const CONS = { dipper: ["UMa"], cas: ["Cas"], spring: ["Boo", "Vir", "Leo"], summer: ["Lyr", "Cyg", "Aql"], autumn: ["Peg", "And"], winter: ["Ori", "CMa", "CMi"], umi: ["UMi"] };
  let CAT = null;
  function catalog() {
    if (CAT) return CAT;
    const D = L.SkyData;
    const bin = typeof atob === "function" ? atob(D.stars) : Buffer.from(D.stars, "base64").toString("binary");
    const n = D.count;
    const ex = new Float32Array(n),
      ey = new Float32Array(n),
      ez = new Float32Array(n),
      mag = new Float32Array(n),
      bv = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const o = i * 6;
      const a = bin.charCodeAt(o) | (bin.charCodeAt(o + 1) << 8);
      const d = bin.charCodeAt(o + 2) | (bin.charCodeAt(o + 3) << 8);
      const ra = (a / 65536) * 360,
        dec = (d / 65535) * 180 - 90;
      const e = eqVec(ra, dec);
      ex[i] = e[0];
      ey[i] = e[1];
      ez[i] = e[2];
      mag[i] = bin.charCodeAt(o + 4) / 30 - 2;
      bv[i] = bin.charCodeAt(o + 5) / 100 - 0.5;
    }
    const idx = (hip) => (D.hip[hip] !== undefined ? D.hip[hip] : -1);
    const lines = {};
    for (const [k, polys] of Object.entries(D.lines)) lines[k] = polys.map((poly) => poly.map(([ra, dec]) => eqVec(ra, dec)));
    CAT = { n, ex, ey, ez, mag, bv, idx, lines };
    return CAT;
  }
  const starEq = (hip) => {
    const c = catalog();
    const i = c.idx(hip);
    return [c.ex[i], c.ey[i], c.ez[i]];
  };
  const starMag = (hip) => {
    const c = catalog();
    return c.mag[c.idx(hip)];
  };
  // 星星在某個時刻的方向（地平座標）
  const starAt = (hip, doy, min) => apply(horMatrix(lst(doy, min)), starEq(hip));
  // 一群星星的中心方向（鏡頭要看哪裡）
  function aim(hips, doy, min, up = 0) {
    let s = [0, 0, 0];
    for (const h of hips) s = V.add(s, starAt(h, doy, min));
    const d = V.norm(s);
    return { lookAz: ((Math.atan2(d[0], d[1]) / D2R + 360) % 360), lookAlt: Math.asin(d[2]) / D2R + up };
  }
  // 大圓：從 a 經過 b 再延長 k 倍（k = 0 在 a，k = 1 在 b）
  function slerp(a, b, k) {
    const om = Math.acos(clamp(V.dot(a, b), -1, 1));
    const s = Math.sin(om) || 1e-6;
    return V.add(V.mul(a, Math.sin((1 - k) * om) / s), V.mul(b, Math.sin(k * om) / s));
  }
  const angle = (a, b) => Math.acos(clamp(V.dot(a, b), -1, 1)) / D2R;
  // 仙后座的找法：第 1、2 顆和第 4、5 顆的延長線交點 A
  function casPoint(M) {
    const s = GROUPS.cas.map((h) => apply(M, starEq(h)));
    const n1 = V.norm(V.cross(s[0], s[1])),
      n2 = V.norm(V.cross(s[3], s[4]));
    let x = V.norm(V.cross(n1, n2));
    if (V.dot(x, s[2]) < 0) x = V.mul(x, -1);
    return { s, A: x };
  }

  // ---------- 顏色 ----------
  const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rgb = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
  const BV = [
    [-0.4, [160, 186, 255]],
    [0, [205, 218, 255]],
    [0.35, [246, 246, 255]],
    [0.6, [255, 244, 232]],
    [0.9, [255, 232, 206]],
    [1.3, [255, 214, 170]],
    [2, [255, 190, 130]],
  ];
  function bvColor(b) {
    for (let i = 1; i < BV.length; i++) if (b <= BV[i][0]) return mixc(BV[i - 1][1], BV[i][1], clamp((b - BV[i - 1][0]) / (BV[i][0] - BV[i - 1][0])));
    return BV[BV.length - 1][1];
  }
  const C = {
    earth: [78, 142, 224],
    summer: [255, 138, 61],
    equinox: [245, 200, 76],
    winter: [120, 183, 255],
    day: [255, 255, 255],
    ink: [16, 48, 44],
  };
  // 天空的顏色：看方向的高度（z）、和太陽的夾角（cosG）、太陽的高度（sa，度）
  function skyColor(z, cosG, sa) {
    const up = clamp(z);
    const hz = Math.pow(1 - up, 3);
    const glow = Math.pow(clamp((cosG + 1) / 2), 6);
    const day = smooth(-4, 8, sa),
      gold = smooth(-8, 2, sa) * (1 - smooth(4, 16, sa)),
      dusk = smooth(-18, -4, sa);
    // 夜晚
    let c = mixc([3, 6, 16], [14, 22, 42], hz);
    // 黃昏：天頂靛藍、地平線靠太陽那邊橘紅
    const dk = mixc(mixc([28, 34, 82], [92, 70, 118], hz), [255, 132, 72], hz * glow * 1.2);
    c = mixc(c, dk, dusk * (1 - day));
    // 白天
    const dy = mixc([46, 108, 196], [190, 218, 244], Math.pow(1 - up, 2.2));
    c = mixc(c, dy, day);
    // 金黃時刻
    c = mixc(c, [255, 176, 98], gold * hz * glow * 0.85);
    // 太陽周圍
    const halo = Math.pow(clamp((cosG - 0.86) / 0.14), 3) * smooth(-6, 2, sa);
    c = mixc(c, [255, 246, 222], halo * 0.8);
    return c;
  }

  // 銀河座標 → 赤道座標（J2000）
  const GAL = [
    [-0.0548755604, 0.4941094279, -0.867666149],
    [-0.8734370902, -0.44482963, -0.1980763734],
    [-0.4838350155, 0.7469822445, 0.4559837762],
  ];
  // 中午（12:00）的太陽高度角：和課本、A–H 卷用同一個公式
  const noonAlt = (doy) => sunPos(doy, 720).alt;

  // 圓頂外面的背景色（上、下），照太陽高度
  const BACK = [
    [-16, [6, 10, 24], [14, 20, 40]],
    [-8, [16, 22, 52], [92, 70, 110]],
    [-2, [52, 62, 118], [250, 160, 110]],
    [3, [120, 150, 200], [252, 214, 170]],
    [12, [196, 220, 240], [244, 240, 228]],
  ];
  function backdrop(alt) {
    if (alt <= BACK[0][0]) return [BACK[0][1], BACK[0][2]];
    for (let i = 1; i < BACK.length; i++)
      if (alt <= BACK[i][0]) {
        const t = smooth(BACK[i - 1][0], BACK[i][0], alt);
        return [mixc(BACK[i - 1][1], BACK[i][1], t), mixc(BACK[i - 1][2], BACK[i][2], t)];
      }
    return [BACK[BACK.length - 1][1], BACK[BACK.length - 1][2]];
  }

  // ---------- 說說（Learning Studio 的吉祥物），畫在地上陪孩子看天空 ----------
  const MASCOT =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -10 150 130"><path d="M38 12C70 6 100 6 116 14c14 8 16 44 8 58-8 14-34 18-62 18L40 108l4-20C24 86 12 76 10 58 8 34 16 16 38 12Z" fill="#fffdf8" stroke="#10302c" stroke-width="3.2" stroke-linejoin="round"/><ellipse cx="56" cy="45" rx="5" ry="6" fill="#10302c"/><ellipse cx="84" cy="43" rx="5" ry="6" fill="#10302c"/><circle cx="57.8" cy="42.6" r="1.6" fill="#fff"/><circle cx="85.8" cy="40.6" r="1.6" fill="#fff"/><ellipse cx="47" cy="57" rx="7" ry="4" fill="#f0a482" opacity=".75"/><ellipse cx="94" cy="55" rx="7" ry="4" fill="#f0a482" opacity=".75"/><ellipse cx="70" cy="60" rx="4" ry="4.6" fill="#10302c"/><path d="M120 14a7 7 0 1 1 9 6.6c-1.4.5-2 1.4-2 3v1.6M127 31v.4" fill="none" stroke="#3a8174" stroke-width="3" stroke-linecap="round"/></svg>';

  // ---------- 世界 ----------
  function create({ opts, doc }) {
    const cat = catalog();
    const dk = doc || g.document;
    const mk = (w, h) => {
      if (!dk || !dk.createElement) return null;
      const c = dk.createElement("canvas");
      c.width = w;
      c.height = h;
      return c;
    };
    // 柔和的光點（銀河、星星的光暈）
    const glow = mk(64, 64);
    if (glow) {
      const x = glow.getContext("2d");
      const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.25, "rgba(255,255,255,.55)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
    }
    // 低解析度的天空（每一格算一次顏色，銀河也在這裡一起算，再放大成平滑的漸層）
    const SW = 192,
      SH = 108;
    const skyC = mk(SW, SH);
    const skyX = skyC ? skyC.getContext("2d") : null;
    const skyImg = skyX && skyX.createImageData ? skyX.createImageData(SW, SH) : null;
    // 地面的紙紋
    const grain = mk(128, 128);
    if (grain) {
      const x = grain.getContext("2d");
      const r = rng("grain");
      for (let i = 0; i < 1400; i++) {
        x.fillStyle = r() < 0.5 ? `rgba(255,255,255,${0.04 + r() * 0.05})` : `rgba(0,0,0,${0.03 + r() * 0.05})`;
        x.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1 + r() * 2);
      }
    }
    const grainPat = { pat: null };
    // 說說的圖
    let mascot = null;
    if (g.Image && dk) {
      mascot = new g.Image();
      mascot.src = (opts && opts.art && opts.art.mascot) || "data:image/svg+xml;charset=utf-8," + encodeURIComponent(MASCOT);
    }
    // 很暗的星星：像星空裡的細沙，越靠近銀河越多（星表裡沒有的那些）
    const DUST = 2600;
    const dust = new Float32Array(DUST * 4);
    {
      const r = rng("dust");
      let k = 0;
      while (k < DUST) {
        const zz = r() * 2 - 1,
          ph = r() * 6.283,
          rr = Math.sqrt(1 - zz * zz);
        const gx = rr * Math.cos(ph),
          gy = rr * Math.sin(ph),
          gz = zz;
        const keep = 0.22 + 0.78 * Math.exp(-(gz * gz) / 0.03) * (0.45 + 0.55 * (1 + gx) * 0.5);
        if (r() > keep) continue;
        dust[k * 4] = GAL[0][0] * gx + GAL[0][1] * gy + GAL[0][2] * gz;
        dust[k * 4 + 1] = GAL[1][0] * gx + GAL[1][1] * gy + GAL[1][2] * gz;
        dust[k * 4 + 2] = GAL[2][0] * gx + GAL[2][1] * gy + GAL[2][2] * gz;
        dust[k * 4 + 3] = 0.16 + 0.55 * r() * r();
        k++;
      }
    }
    // 星星閃爍的相位、顏色
    const tw = new Float32Array(cat.n);
    {
      const r = rng("twinkle");
      for (let i = 0; i < cat.n; i++) tw[i] = r() * 6.283;
    }
    const starCol = [];
    for (let i = 0; i < cat.n; i++) starCol.push(bvColor(cat.bv[i]));
    const starStr = starCol.map((c) => rgb(c));
    // 遠山：每個方位一個高度（世界單位，在圓頂邊緣）
    const ridgeH = (() => {
      const r = rng("ridge");
      const k = [];
      for (let i = 0; i < 6; i++) k.push([1 + Math.floor(r() * 7), r() * 6.283, 0.03 + r() * 0.05]);
      return (az) => {
        const a = az * D2R;
        let h = 0.16;
        for (const [f, ph, amp] of k) h += Math.sin(a * f + ph) * amp;
        // 東邊（阿里山那一側）稍微高一點
        h += 0.28 * Math.exp(-Math.pow(((((az - 95) % 360) + 540) % 360 - 180) / 30, 2));
        return Math.max(0.05, h);
      };
    })();
    const ridgeAlt = (az) => Math.atan2(ridgeH(az), R) / D2R;
    // 樹（紙剪的），在圓頂裡面靠邊
    const TREES = [
      [32, 8.1, 1.5],
      [58, 8.6, 1.1],
      [137, 8.4, 1.3],
      [212, 8.2, 1.7],
      [246, 8.7, 1.2],
      [300, 8.0, 1.6],
      [328, 8.6, 1.25],
    ].map(([az, r, h]) => ({ p: [Math.sin(az * D2R) * r, Math.cos(az * D2R) * r, 0], h, az }));
    // 晚上在圓頂裡看到的樹影：方位、高度（度）、半寬（度）
    const SIL = [
      [306, 6.5, 2.6],
      [318, 4.4, 1.9],
      [339, 5.6, 2.2],
      [22, 6.2, 2.5],
      [37, 3.9, 1.7],
      [74, 4.8, 2.0],
      [128, 6.0, 2.4],
      [163, 4.2, 1.8],
      [201, 6.8, 2.7],
      [232, 4.6, 2.0],
      [268, 5.4, 2.2],
    ];
    let UI = 1; // 字和線的大小（每一格由播放器給）

    // ---------- 小工具 ----------
    let fontFam = '"Studio Serif","Songti TC","Noto Serif TC","Noto Serif CJK TC","PMingLiU",serif';
    function label(ctx, x, y, text, size, color, opt = {}) {
      ctx.font = `${opt.bold ? 700 : 500} ${Math.round(size)}px ${fontFam}`;
      ctx.textAlign = opt.align || "center";
      ctx.textBaseline = opt.base || "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(2, size * 0.22);
      ctx.strokeStyle = opt.halo || "rgba(5,10,20,.72)";
      ctx.strokeText(text, x, y);
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }
    function poly(ctx, pts) {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    }
    function strokePaths(ctx, paths, style, width, dash) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.setLineDash(dash || []);
      for (const pts of paths) {
        poly(ctx, pts);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    // 一天的太陽路線（圓頂上的點）；from、to 是分鐘
    function arcPts(doy, from, to, step = 6) {
      const pts = [];
      for (let m = from; m <= to + 0.01; m += step) pts.push(V.mul(sunDir(doy, Math.min(m, to)), R));
      return pts;
    }
    function dayArc(ctx, v, doy, col, a, opt = {}) {
      if (a <= 0.01) return;
      const t = sunTimes(doy);
      const s = v.focal / 900;
      const upTo = opt.upTo !== undefined ? Math.min(opt.upTo, t.set) : t.set;
      if (upTo > t.rise + 1) {
        const pts = arcPts(doy, t.rise, upTo);
        const paths = v.path(pts);
        strokePaths(ctx, paths, rgb(col, 0.18 * a), 16 * s);
        strokePaths(ctx, paths, rgb(col, 0.9 * a), 3.4 * s);
      }
    }
    function belowArc(ctx, v, doy, col, a) {
      if (a <= 0.01) return;
      const t = sunTimes(doy);
      const pts = arcPts(doy, t.set, t.rise + 1440, 8);
      strokePaths(ctx, v.path(pts), rgb(col, 0.55 * a), (2.4 * v.focal) / 900, [(10 * v.focal) / 900, (9 * v.focal) / 900]);
    }

    // ---------- 圓頂外面的畫面（白天、片頭、片尾） ----------
    function drawOutside(ctx, st, v, info, alpha) {
      const { w, h } = info;
      const sp = sunPos(st.doy, st.min);
      const night = smooth(2, -12, sp.alt);
      const golden = smooth(-6, 3, sp.alt) * (1 - smooth(6, 18, sp.alt));
      const s = v.focal / 900;
      ctx.globalAlpha = alpha;
      // 背景：像紙做的布景，白天米白到淡藍，日出日落暖色，夜晚深藍
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      const [top, bot] = backdrop(sp.alt);
      bg.addColorStop(0, rgb(top));
      bg.addColorStop(1, rgb(bot));
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      // 夜晚的遠方星點（裝飾）
      if (night > 0.05 && glow) {
        const r = rng("bgstars");
        ctx.fillStyle = `rgba(255,255,255,${0.6 * night})`;
        for (let i = 0; i < 220; i++) {
          const x = r() * w,
            y = r() * h * 0.8,
            z = r();
          ctx.globalAlpha = alpha * night * (0.25 + 0.6 * z) * (info.reduced ? 1 : 0.75 + 0.25 * Math.sin(info.t * 1.3 + i));
          ctx.fillRect(x, y, 1 + z * 1.5 * (w / 1600), 1 + z * 1.5 * (w / 1600));
        }
        ctx.globalAlpha = alpha;
      }
      // 地面：圓盤（下面有厚度）
      const rim = [],
        bottom = [];
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * 360;
        rim.push(v.project([Math.sin(a * D2R) * R, Math.cos(a * D2R) * R, 0]));
        bottom.push(v.project([Math.sin(a * D2R) * R, Math.cos(a * D2R) * R, -0.7]));
      }
      const ok = (arr) => arr.every(Boolean);
      const groundA = st.groundAlpha === undefined ? 1 : st.groundAlpha;
      const tint = (c) => mixc(mixc(c, [255, 190, 140], golden * 0.35), mixc(c, [18, 30, 58], 0.85), night);
      if (ok(bottom)) {
        ctx.fillStyle = rgb(tint([86, 110, 70]), 0.9 * groundA);
        poly(ctx, bottom);
        ctx.fill();
        // 地面下的陰影
        ctx.fillStyle = `rgba(0,0,0,${0.12 * (1 - night)})`;
        ctx.save();
        ctx.translate(0, 18 * s);
        poly(ctx, bottom);
        ctx.fill();
        ctx.restore();
      }
      // 地平線下面的路線（虛線，地面變透明時看得到）
      belowArc(ctx, v, 172, C.summer, (st.below || 0) * st.arcSum);
      belowArc(ctx, v, 79, C.equinox, (st.below || 0) * st.arcEq);
      belowArc(ctx, v, 356, C.winter, (st.below || 0) * st.arcWin);
      if (ok(rim)) {
        ctx.fillStyle = rgb(tint([157, 184, 128]), groundA);
        poly(ctx, rim);
        ctx.fill();
        if (grain && ctx.createPattern) {
          if (!grainPat.pat) grainPat.pat = ctx.createPattern(grain, "repeat");
          ctx.fillStyle = grainPat.pat;
          ctx.globalAlpha = alpha * groundA;
          poly(ctx, rim);
          ctx.fill();
          ctx.globalAlpha = alpha;
        }
        // 中間的觀測台（紙色圓）和方位
        const pad = [];
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * 360;
          pad.push(v.project([Math.sin(a * D2R) * 3.4, Math.cos(a * D2R) * 3.4, 0.01]));
        }
        if (ok(pad)) {
          ctx.fillStyle = rgb(tint([239, 231, 210]), groundA);
          poly(ctx, pad);
          ctx.fill();
          ctx.strokeStyle = rgb(tint([120, 110, 90]), 0.5 * groundA);
          ctx.lineWidth = 1.5 * s;
          ctx.stroke();
          // 十字線
          for (const [a, b] of [
            [
              [0, -3.2, 0.02],
              [0, 3.2, 0.02],
            ],
            [
              [-3.2, 0, 0.02],
              [3.2, 0, 0.02],
            ],
          ]) {
            const p = v.project(a),
              q = v.project(b);
            if (p && q) {
              ctx.strokeStyle = rgb(tint([120, 110, 90]), 0.45 * groundA);
              ctx.lineWidth = 1.2 * s;
              ctx.beginPath();
              ctx.moveTo(p[0], p[1]);
              ctx.lineTo(q[0], q[1]);
              ctx.stroke();
            }
          }
        }
      }
      // 遠山（圓頂邊緣的一圈紙山）
      const ridge = [];
      for (let i = 0; i <= 120; i++) {
        const a = (i / 120) * 360;
        const hh = ridgeH(a);
        ridge.push([a, v.project([Math.sin(a * D2R) * R * 0.985, Math.cos(a * D2R) * R * 0.985, hh]), v.project([Math.sin(a * D2R) * R * 0.985, Math.cos(a * D2R) * R * 0.985, 0])]);
      }
      ctx.fillStyle = rgb(tint([104, 132, 96]), 0.95);
      for (let i = 0; i < ridge.length - 1; i++) {
        const [, a1, b1] = ridge[i],
          [, a2, b2] = ridge[i + 1];
        if (!a1 || !a2 || !b1 || !b2) continue;
        ctx.beginPath();
        ctx.moveTo(b1[0], b1[1]);
        ctx.lineTo(a1[0], a1[1]);
        ctx.lineTo(a2[0], a2[1]);
        ctx.lineTo(b2[0], b2[1]);
        ctx.closePath();
        ctx.fill();
      }
      // 方位字
      if ((st.compass || 0) > 0.01) {
        for (const [t, az] of [
          ["北", 0],
          ["東", 90],
          ["南", 180],
          ["西", 270],
        ]) {
          const p = v.project([Math.sin(az * D2R) * 2.6, Math.cos(az * D2R) * 2.6, 0.05]);
          if (p) label(ctx, p[0], p[1], t, clamp(0.62 * (v.focal / p[2]), 13 * UI, 26 * UI), rgb(tint([60, 50, 40]), st.compass), { bold: true, halo: rgb(tint([239, 231, 210]), 0.9 * st.compass) });
        }
      }
      // 圓頂的內側（遠的那一半）
      domeFaces(ctx, v, st, night, golden, false);
      // 圓頂上的星星（片尾、夜晚從外面看）
      if (night > 0.05 && (st.domeStars === undefined ? 1 : st.domeStars) > 0) domeStarField(ctx, v, st, night * (st.domeStars === undefined ? 1 : st.domeStars), info);
      // 影子（地上）
      const sd = dir(sp.az, sp.alt);
      const up = smooth(-0.5, 2, sp.alt);
      const stickH = st.stickH || STICK;
      if ((st.gnomon || 0) > 0.01) {
        const sh = (st.shadow === undefined ? 1 : st.shadow) * (st.sun === undefined ? 1 : st.sun);
        if (up > 0 && sh > 0.01) shadow(ctx, v, sp, `rgba(24,34,28,${0.42 * up * sh})`, stickH);
        if ((st.noonShadows || 0) > 0.01)
          for (const [doy, col] of [
            [356, C.winter],
            [79, C.equinox],
            [172, C.summer],
          ])
            shadowLine(ctx, v, noonAlt(doy), col, st.noonShadows, stickH);
        if ((st.angDay || 0) > 0.01) shadowLine(ctx, v, noonAlt(st.doy), C.day, st.angDay, stickH);
      }
      // 地上的東西：樹、說說、竿子（照遠近排）
      const things = TREES.map((t) => ({ kind: "tree", p: t.p, h: t.h, d: v.depth(t.p) }));
      if ((st.gnomon || 0) > 0.01) things.push({ kind: "stick", p: [0, 0, 0], d: v.depth([0, 0, 0]) });
      if ((st.mascot === undefined ? 1 : st.mascot) > 0.01) things.push({ kind: "mascot", p: [1.25, -1.35, 0], d: v.depth([1.25, -1.35, 0]) });
      things.sort((a, b) => b.d - a.d);
      for (const t of things) {
        if (t.kind === "tree") tree(ctx, v, t.p, t.h, tint, s);
        else if (t.kind === "stick") stick(ctx, v, st, tint, s);
        else mascotDraw(ctx, v, t.p, st, night);
      }
      // 地平線上的日出位置
      if ((st.riseSum || 0) + (st.riseEq || 0) + (st.riseWin || 0) > 0.01) riseMarks(ctx, v, st);
      // 太陽路線
      dayArc(ctx, v, 172, C.summer, st.arcSum || 0);
      dayArc(ctx, v, 79, C.equinox, st.arcEq || 0);
      dayArc(ctx, v, 356, C.winter, st.arcWin || 0);
      if ((st.dayArc || 0) > 0.01) dayArc(ctx, v, st.doy, C.day, st.dayArc);
      if ((st.trail || 0) > 0.01) dayArc(ctx, v, st.doy, seasonCol(st.doy), st.trail, { upTo: st.min });
      // 季節的字
      seasonLabels(ctx, v, st);
      // 中午的高度角（從側面看）
      if ((st.angEq || 0) > 0.01 || (st.angSum || 0) > 0.01 || (st.angWin || 0) > 0.01 || (st.angDay || 0) > 0.01) noonAngles(ctx, v, st);
      // 陽光照到竿子頂端、落到影子尖端
      if ((st.ray || 0) > 0.01 && up > 0.05) rayLine(ctx, v, sp, st.ray * up, stickH);
      // 太陽
      if ((st.sun === undefined ? 1 : st.sun) > 0.01 && sp.alt > -3) sunDisc(ctx, v.project(V.mul(sd, R)), 12 * UI, (st.sun === undefined ? 1 : st.sun) * smooth(-3, 1, sp.alt), sp.alt);
      // 圓頂外側（近的那一半，玻璃反光）
      domeFaces(ctx, v, st, night, golden, true);
      // 晝夜長短：太陽路線變成長條
      if ((st.bars || 0) > 0.01) bars(ctx, v, st, info);
      if ((st.orbit || 0) > 0.01) orbit(ctx, st, { ...info, cx: v.cx });
      ctx.globalAlpha = 1;
    }
    function seasonCol(doy) {
      const d = yday(doy);
      const toSum = Math.abs(d - 172),
        toWin = Math.min(Math.abs(d - 356), Math.abs(d + 365 - 356), Math.abs(d - 365 - 356));
      if (toSum < 20) return C.summer;
      if (toWin < 20) return C.winter;
      if (Math.abs(d - 79) < 20 || Math.abs(d - 266) < 20) return C.equinox;
      return C.day;
    }
    function domeFaces(ctx, v, st, night, golden, front) {
      const a0 = st.dome === undefined ? 1 : st.dome;
      if (a0 <= 0.01) return;
      const tintC = mixc(mixc([214, 232, 255], [255, 214, 186], golden), [110, 140, 205], night);
      const RINGS = 9,
        SEG = 36;
      const cam = v.pos;
      for (let i = 0; i < RINGS; i++) {
        const a1 = (i / RINGS) * 90,
          a2 = ((i + 1) / RINGS) * 90;
        for (let j = 0; j < SEG; j++) {
          const z1 = (j / SEG) * 360,
            z2 = ((j + 1) / SEG) * 360;
          const c = V.mul(dir((z1 + z2) / 2, (a1 + a2) / 2), R);
          const facing = V.dot(V.norm(c), V.norm(V.sub(cam, c)));
          if (front !== facing > 0) continue;
          const p = [dir(z1, a1), dir(z2, a1), dir(z2, a2), dir(z1, a2)].map((d) => v.project(V.mul(d, R)));
          if (p.some((q) => !q)) continue;
          const f = 1 - Math.abs(facing);
          const al = front ? 0.02 + 0.2 * Math.pow(f, 3) : 0.015 + 0.07 * Math.pow(f, 2);
          ctx.fillStyle = rgb(tintC, al * a0);
          poly(ctx, p);
          ctx.closePath();
          ctx.fill();
        }
      }
      // 經緯線（淡淡的）
      const ga = (st.grid === undefined ? 0.6 : st.grid) * a0;
      if (ga > 0.01) {
        const lines = [];
        for (const alt of [0, 30, 60]) {
          const pts = [];
          for (let k = 0; k <= 72; k++) pts.push(V.mul(dir((k / 72) * 360, alt), R));
          lines.push(pts);
        }
        for (let az = 0; az < 360; az += 45) {
          const pts = [];
          for (let k = 0; k <= 18; k++) pts.push(V.mul(dir(az, (k / 18) * 90), R));
          lines.push(pts);
        }
        for (const pts of lines) {
          // 只畫這一面（前面或後面）
          const seg = [];
          let cur = [];
          for (const p of pts) {
            const facing = V.dot(V.norm(p), V.norm(V.sub(cam, p))) > 0;
            if (facing === front) cur.push(p);
            else {
              if (cur.length > 1) seg.push(cur);
              cur = [];
            }
          }
          if (cur.length > 1) seg.push(cur);
          for (const sgm of seg) strokePaths(ctx, v.path(sgm), rgb(mixc([255, 255, 255], tintC, 0.3), (front ? 0.22 : 0.12) * ga), (1.1 * v.focal) / 900);
        }
      }
      // 圓頂的輪廓光
      if (front) {
        const d = V.len(cam);
        if (d > R * 1.05) {
          const c0 = V.mul(cam, (R * R) / (d * d));
          const rs = R * Math.sqrt(1 - (R * R) / (d * d));
          const n = V.norm(cam);
          const ax = V.norm(V.cross(n, Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
          const ay = V.cross(n, ax);
          const pts = [];
          for (let k = 0; k <= 96; k++) {
            const t = (k / 96) * 2 * Math.PI;
            const p = V.add(c0, V.add(V.mul(ax, Math.cos(t) * rs), V.mul(ay, Math.sin(t) * rs)));
            if (p[2] >= 0) pts.push(p);
            else if (pts.length) {
              pts.push(null);
            }
          }
          const segs = [];
          let cur = [];
          for (const p of pts) {
            if (!p) {
              if (cur.length > 1) segs.push(cur);
              cur = [];
            } else cur.push(p);
          }
          if (cur.length > 1) segs.push(cur);
          for (const sgm of segs) strokePaths(ctx, v.path(sgm), rgb(mixc([255, 255, 255], tintC, 0.2), 0.32 * a0), (1.6 * v.focal) / 900);
        }
      }
    }
    function shadow(ctx, v, sp, color, hgt) {
      if (sp.alt <= 0.5) return;
      const len = Math.min(8.5, hgt / Math.tan(sp.alt * D2R));
      const d = [-Math.sin(sp.az * D2R), -Math.cos(sp.az * D2R)];
      const n = [-d[1], d[0]];
      const wb = 0.09,
        wt = 0.05;
      const p = [
        [n[0] * wb, n[1] * wb, 0.02],
        [d[0] * len + n[0] * wt, d[1] * len + n[1] * wt, 0.02],
        [d[0] * len - n[0] * wt, d[1] * len - n[1] * wt, 0.02],
        [-n[0] * wb, -n[1] * wb, 0.02],
      ].map((q) => v.project(q));
      if (p.some((q) => !q)) return;
      ctx.fillStyle = color;
      poly(ctx, p);
      ctx.closePath();
      ctx.fill();
    }
    function stick(ctx, v, st, tint, s) {
      const a = st.gnomon;
      const b = v.project([0, 0, 0]),
        t = v.project([0, 0, st.stickH || STICK]);
      if (!b || !t) return;
      const base = [];
      for (let i = 0; i <= 24; i++) {
        const q = v.project([Math.sin((i / 24) * 6.283) * 0.32, Math.cos((i / 24) * 6.283) * 0.32, 0.03]);
        if (q) base.push(q);
      }
      ctx.globalAlpha *= a;
      ctx.fillStyle = rgb(tint([94, 70, 48]));
      poly(ctx, base);
      ctx.fill();
      ctx.strokeStyle = rgb(tint([62, 44, 30]));
      ctx.lineWidth = Math.max(2, 0.11 * (v.focal / b[2]));
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(b[0], b[1]);
      ctx.lineTo(t[0], t[1]);
      ctx.stroke();
      ctx.fillStyle = rgb(tint([210, 82, 46]));
      ctx.beginPath();
      ctx.arc(t[0], t[1], Math.max(2, 0.09 * (v.focal / t[2])), 0, 6.283);
      ctx.fill();
      ctx.globalAlpha /= a || 1;
    }
    function tree(ctx, v, p, h, tint, s) {
      const b = v.project(p),
        t = v.project([p[0], p[1], h]);
      if (!b || !t) return;
      const hh = b[1] - t[1];
      const w = hh * 0.42;
      ctx.fillStyle = rgb(tint([92, 66, 44]));
      ctx.fillRect(b[0] - w * 0.06, b[1] - hh * 0.25, w * 0.12, hh * 0.27);
      ctx.fillStyle = rgb(tint([58, 104, 70]));
      ctx.beginPath();
      ctx.moveTo(t[0], t[1]);
      ctx.lineTo(b[0] + w / 2, b[1] - hh * 0.2);
      ctx.lineTo(b[0] - w / 2, b[1] - hh * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = rgb(tint([78, 128, 86]));
      ctx.beginPath();
      ctx.moveTo(t[0], t[1] + hh * 0.05);
      ctx.lineTo(b[0] + w * 0.34, b[1] - hh * 0.5);
      ctx.lineTo(b[0] - w * 0.34, b[1] - hh * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    function mascotDraw(ctx, v, p, st, night) {
      if (!mascot || !mascot.complete || !mascot.naturalWidth) return;
      const b = v.project(p),
        t = v.project([p[0], p[1], 1.35]);
      if (!b || !t) return;
      const hh = b[1] - t[1];
      if (hh < 4) return;
      const w = hh * (150 / 130);
      ctx.save();
      ctx.globalAlpha *= (st.mascot === undefined ? 1 : st.mascot) * (1 - 0.35 * night);
      ctx.drawImage(mascot, b[0] - w / 2, t[1], w, hh);
      ctx.restore();
    }
    function riseMarks(ctx, v, st) {
      const items = [
        [172, C.summer, "夏至：東偏北", st.riseSum || 0, 2.4],
        [79, C.equinox, "春分、秋分：正東", st.riseEq || 0, 1.55],
        [356, C.winter, "冬至：東偏南", st.riseWin || 0, 0.7],
      ];
      for (const [doy, col, txt, a, hgt] of items) {
        if (a < 0.02) continue;
        const az = sunPos(doy, sunTimes(doy).rise).az;
        const base = [Math.sin(az * D2R) * R, Math.cos(az * D2R) * R, 0];
        const p = v.project(base),
          q = v.project([base[0], base[1], hgt]);
        if (!p || !q) continue;
        ctx.save();
        ctx.globalAlpha *= a;
        ctx.strokeStyle = rgb(col, 0.95);
        ctx.lineWidth = 2 * UI;
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0], q[1]);
        ctx.stroke();
        ctx.fillStyle = rgb(col);
        ctx.beginPath();
        ctx.arc(p[0], p[1], 5 * UI, 0, 6.283);
        ctx.fill();
        label(ctx, q[0], q[1] - 13 * UI, txt, 19 * UI, "#fff", { bold: true, halo: rgb(mixc(col, [0, 0, 0], 0.58), 0.92) });
        ctx.restore();
      }
    }
    function seasonLabels(ctx, v, st) {
      for (const [doy, col, txt, a] of [
        [172, C.summer, "夏至", (st.arcSum || 0) * (st.seasonText || 0)],
        [79, C.equinox, "春分、秋分", (st.arcEq || 0) * (st.seasonText || 0)],
        [356, C.winter, "冬至", (st.arcWin || 0) * (st.seasonText || 0)],
      ]) {
        if (a < 0.05) continue;
        // 放在下午三點半的位置：三條路線在那裡分得最開
        const sp = sunPos(doy, 930);
        const p = v.project(V.mul(dir(sp.az, sp.alt), R));
        if (!p) continue;
        label(ctx, p[0] - 10 * UI, p[1], txt, 20 * UI, rgb([255, 255, 255], a), { bold: true, align: "right", halo: rgb(mixc(col, [0, 0, 0], 0.52), 0.88 * a) });
      }
    }
    // 中午的太陽高度角（從東邊看過去，南北方向的那個面）
    function noonAngles(ctx, v, st) {
      const o = v.project([0, 0, 0]);
      if (!o) return;
      const items = [
        [356, C.winter, st.angWin || 0, 3.0, "冬至"],
        [79, C.equinox, st.angEq || 0, 4.4, "春分、秋分"],
        [172, C.summer, st.angSum || 0, 5.8, "夏至"],
      ];
      if ((st.angDay || 0) > 0.01) items.push([st.doy, C.day, st.angDay, 7.3, dateName(st.doy)]);
      const top = Math.max(...items.map((x) => x[2]));
      // 地平面（往南）
      const hz = v.project([0, -R * 0.97, 0]);
      if (hz && top > 0.01) {
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * top})`;
        ctx.lineWidth = 1.8 * UI;
        ctx.beginPath();
        ctx.moveTo(o[0], o[1]);
        ctx.lineTo(hz[0], hz[1]);
        ctx.stroke();
        label(ctx, hz[0] + 6 * UI, hz[1] + 16 * UI, "地平面", 16 * UI, `rgba(255,255,255,${0.85 * top})`, { align: "left" });
      }
      for (const [doy, col, a, r, name] of items) {
        if (a < 0.02) continue;
        const alt = noonAlt(doy);
        const c = Math.cos(alt * D2R),
          sn = Math.sin(alt * D2R);
        const sun = [0, -R * c, R * sn];
        const tip = v.project(sun);
        if (!tip) continue;
        ctx.save();
        ctx.globalAlpha *= a;
        ctx.strokeStyle = rgb(col, 0.9);
        ctx.lineWidth = 2.4 * UI;
        ctx.setLineDash([9 * UI, 6 * UI]);
        ctx.beginPath();
        ctx.moveTo(o[0], o[1]);
        ctx.lineTo(tip[0], tip[1]);
        ctx.stroke();
        ctx.setLineDash([]);
        const pts = [];
        for (let k = 0; k <= 36; k++) {
          const t = (alt * k) / 36;
          pts.push([0, -r * Math.cos(t * D2R), r * Math.sin(t * D2R)]);
        }
        strokePaths(ctx, v.path(pts), rgb(col), 3.4 * UI);
        const mid = v.project([0, -(r + 1.15) * Math.cos((alt / 2) * D2R), (r + 1.15) * Math.sin((alt / 2) * D2R)]);
        if (mid) label(ctx, mid[0], mid[1], `${name} 約 ${Math.round(alt)}°`, 19 * UI, "#fff", { bold: true, halo: rgb(mixc(col, [0, 0, 0], 0.58), 0.92) });
        sunDisc(ctx, tip, 10 * UI, 1, alt, 0.55);
        ctx.restore();
      }
    }
    // 中午的影子：在地上畫一條粗線（從側面看也看得清楚）
    function shadowLine(ctx, v, alt, col, a, hgt) {
      if (alt <= 0.5 || a < 0.01) return;
      const len = Math.min(8.5, hgt / Math.tan(alt * D2R));
      const p = v.project([0, 0, 0.03]),
        q = v.project([0, len, 0.03]);
      if (!p || !q) return;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.strokeStyle = rgb(mixc(col, [20, 20, 20], 0.12));
      ctx.lineWidth = 8 * UI;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
      ctx.stroke();
      ctx.restore();
    }
    function rayLine(ctx, v, sp, a, hgt) {
      const s = UI;
      const sun = v.project(V.mul(dir(sp.az, sp.alt), R));
      const top = v.project([0, 0, hgt]);
      const len = Math.min(8.5, hgt / Math.tan(Math.max(1, sp.alt) * D2R));
      const tipW = [-Math.sin(sp.az * D2R) * len, -Math.cos(sp.az * D2R) * len, 0.02];
      const tip = v.project(tipW);
      if (!sun || !top || !tip) return;
      ctx.strokeStyle = `rgba(255,232,150,${0.8 * a})`;
      ctx.lineWidth = 2 * s;
      ctx.setLineDash([10 * s, 8 * s]);
      ctx.beginPath();
      ctx.moveTo(sun[0], sun[1]);
      ctx.lineTo(top[0], top[1]);
      ctx.lineTo(tip[0], tip[1]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // 太陽：r 是半徑（像素）；白天的光暈淡淡的，日出日落時暖一點、大一點
    function sunDisc(ctx, p, r, a, alt, bright = 1) {
      if (!p || a <= 0.01) return;
      const warm = smooth(12, -2, alt);
      const core = mixc([255, 252, 236], [255, 186, 104], warm);
      const halo = mixc([255, 240, 205], [255, 160, 84], warm);
      const R2 = r * (3 + 2.6 * warm);
      ctx.save();
      ctx.globalAlpha *= a;
      const g2 = ctx.createRadialGradient(p[0], p[1], r * 0.5, p[0], p[1], R2);
      g2.addColorStop(0, rgb(halo, 0.5 * bright));
      g2.addColorStop(0.45, rgb(halo, 0.16 * bright));
      g2.addColorStop(1, rgb(halo, 0));
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(p[0], p[1], R2, 0, 6.283);
      ctx.fill();
      const gr = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
      gr.addColorStop(0, "#fffef8");
      gr.addColorStop(0.72, rgb(core));
      gr.addColorStop(1, rgb(core, 0));
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(p[0], p[1], r, 0, 6.283);
      ctx.fill();
      ctx.restore();
    }
    // 晝夜長短：把地平線上面的路線拉直成一條一條的長條
    function bars(ctx, v, st, info) {
      const m = st.bars;
      const { w, h } = info;
      const s = UI;
      const tall = h > w;
      const x0 = w * (tall ? 0.2 : 0.16),
        x1 = w * (tall ? 0.9 : 0.84),
        y0 = h * (tall ? 0.27 : 0.37),
        gap = Math.min(h * 0.085, 58 * s);
      const X = (min) => lerp(x0, x1, min / 1440);
      const rows = [
        [172, C.summer, "夏至"],
        [79, C.equinox, "春分"],
        [356, C.winter, "冬至"],
      ];
      // 24 小時的刻度
      const am = smooth(0.55, 1, m);
      if (am > 0.01) {
        ctx.strokeStyle = `rgba(255,255,255,${0.35 * am})`;
        ctx.lineWidth = 1.2 * s;
        for (let hr = 0; hr <= 24; hr += 6) {
          ctx.beginPath();
          ctx.moveTo(X(hr * 60), y0 - gap * 0.55);
          ctx.lineTo(X(hr * 60), y0 + gap * 2.45);
          ctx.stroke();
          label(ctx, X(hr * 60), y0 - gap * 0.8, `${hr}:00`, 16 * s, `rgba(255,255,255,${0.8 * am})`);
        }
      }
      rows.forEach(([doy, col, name], k) => {
        const t = sunTimes(doy);
        const y = y0 + k * gap;
        // 夜晚的部分
        if (am > 0.01) {
          ctx.fillStyle = `rgba(10,18,36,${0.55 * am})`;
          ctx.fillRect(X(0), y - gap * 0.22, X(1440) - X(0), gap * 0.44);
        }
        const N = 40;
        const pts = [];
        for (let i = 0; i <= N; i++) {
          const min = lerp(t.rise, t.set, i / N);
          const p3 = v.project(V.mul(sunDir(doy, min), R));
          const q = [X(min), y];
          if (!p3) continue;
          pts.push([lerp(p3[0], q[0], m), lerp(p3[1], q[1], m)]);
        }
        ctx.strokeStyle = rgb(col, 0.95);
        ctx.lineWidth = lerp(3.4 * s, gap * 0.42, m);
        ctx.lineCap = m > 0.9 ? "butt" : "round";
        poly(ctx, pts);
        ctx.stroke();
        if (am > 0.01) {
          label(ctx, X(0) - 12 * s, y, name, 20 * s, rgb([255, 255, 255], am), { align: "right", bold: true });
          label(ctx, X(t.rise), y + gap * 0.42, clockText(t.rise), 14 * s, `rgba(255,255,255,${0.85 * am})`);
          label(ctx, X(t.set), y + gap * 0.42, clockText(t.set), 14 * s, `rgba(255,255,255,${0.85 * am})`);
          label(ctx, (X(t.rise) + X(t.set)) / 2, y, span(t.set - t.rise), 17 * s, rgb([20, 20, 20], am), { bold: true, halo: rgb(mixc(col, [255, 255, 255], 0.35), 0.9 * am) });
        }
      });
    }
    // 為什麼有季節：地軸傾斜、繞太陽公轉（小插圖）
    function orbit(ctx, st, info) {
      const a = st.orbit;
      const { w, h } = info;
      const u = Math.min(w, h);
      const cx = info.cx === undefined ? w * 0.5 : info.cx,
        cy = h * 0.52,
        rx = u * 0.32,
        ry = rx * 0.3;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = "rgba(4,8,18,.72)";
      const pad = u * 0.06;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cx - rx - pad * 2.2, cy - ry - pad * 2.6, (rx + pad * 2.2) * 2, (ry + pad * 2.6) * 2 + pad * 0.6, pad * 0.4);
      else ctx.rect(cx - rx - pad * 2.2, cy - ry - pad * 2.6, (rx + pad * 2.2) * 2, (ry + pad * 2.6) * 2 + pad * 0.6);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.35)";
      ctx.lineWidth = u / 500;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, 6.283);
      ctx.stroke();
      // 太陽
      if (glow) {
        ctx.globalCompositeOperation = "lighter";
        ctx.drawImage(glow, cx - u * 0.07, cy - u * 0.07, u * 0.14, u * 0.14);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.fillStyle = "#ffe9a8";
      ctx.beginPath();
      ctx.arc(cx, cy, u * 0.022, 0, 6.283);
      ctx.fill();
      const tilt = 23.5 * D2R;
      const pos = [
        [90, "春分"],
        [180, "夏至"],
        [270, "秋分"],
        [0, "冬至"],
      ];
      const er = u * 0.026;
      const earth = (th, name, big) => {
        const x = cx + Math.cos(th * D2R) * rx,
          y = cy - Math.sin(th * D2R) * ry;
        const r = big ? er * 1.25 : er;
        // 朝太陽那一面是亮的
        const toSun = Math.atan2(cy - y, cx - x);
        const gr = ctx.createLinearGradient(x + Math.cos(toSun) * r, y + Math.sin(toSun) * r, x - Math.cos(toSun) * r, y - Math.sin(toSun) * r);
        gr.addColorStop(0, "#7cc4ff");
        gr.addColorStop(0.5, "#2f6c8f");
        gr.addColorStop(0.52, "#0d2236");
        gr.addColorStop(1, "#08131f");
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 6.283);
        ctx.fill();
        // 地軸（永遠往同一個方向斜）
        ctx.strokeStyle = "#f5c84c";
        ctx.lineWidth = u / 360;
        ctx.beginPath();
        ctx.moveTo(x - Math.sin(tilt) * r * 1.7, y + Math.cos(tilt) * r * 1.7);
        ctx.lineTo(x + Math.sin(tilt) * r * 1.7, y - Math.cos(tilt) * r * 1.7);
        ctx.stroke();
        label(ctx, x + Math.sin(tilt) * r * 2.1, y - Math.cos(tilt) * r * 2.1, "北", u * 0.022, "#f5c84c", { bold: true });
        label(ctx, x, y + r + u * 0.034, name, u * 0.03, big ? "#fff" : "rgba(255,255,255,.75)", { bold: big });
      };
      for (const [th, name] of pos) earth(th, name, false);
      // 正在走的地球
      const th = 90 + (st.orbitT || 0) * 360;
      const near = pos.find(([p]) => Math.abs(((th - p + 540) % 360) - 180) < 14);
      earth(th, near ? near[1] : "", true);
      label(ctx, cx, cy - ry - pad * 1.7, "地軸傾斜，地球繞著太陽公轉", u * 0.032, "#fff", { bold: true });
      label(ctx, cx, cy + ry + pad * 1.5, "夏至：北半球朝向太陽　冬至：北半球背向太陽", u * 0.026, "rgba(255,255,255,.85)");
      ctx.restore();
    }
    function domeStarField(ctx, v, st, a, info) {
      const M = horMatrix(lst(st.doy, st.min));
      const s = v.focal / 900;
      ctx.save();
      for (let i = 0; i < cat.n; i++) {
        if (cat.mag[i] > 4.6) break;
        const d = apply(M, [cat.ex[i], cat.ey[i], cat.ez[i]]);
        if (d[2] < 0.02) continue;
        const pw = V.mul(d, R);
        const p = v.project(pw);
        if (!p) continue;
        const back = V.dot(d, V.norm(V.sub(v.pos, pw))) < 0;
        const r = Math.max(0.7, (5 - cat.mag[i]) * 0.55) * s * 1.4;
        ctx.globalAlpha = a * (back ? 0.4 : 0.95) * clamp((5 - cat.mag[i]) / 3);
        ctx.fillStyle = rgb(starCol[i]);
        ctx.beginPath();
        ctx.arc(p[0], p[1], r, 0, 6.283);
        ctx.fill();
      }
      ctx.restore();
    }

    // ---------- 圓頂裡面的畫面（看星星） ----------
    // 天空：每一格算顏色（白天、黃昏、夜晚），銀河也一起算進去
    function skyPass(ctx, st, v, sp, M, dark, info) {
      const { w, h } = info;
      if (!skyImg) {
        ctx.fillStyle = "#060a16";
        ctx.fillRect(0, 0, w, h);
        return;
      }
      const d = skyImg.data;
      const sa = sp.alt;
      const sd = dir(sp.az, sp.alt);
      const sdx = sd[0],
        sdy = sd[1],
        sdz = sd[2];
      const day = smooth(-4, 8, sa),
        gold = smooth(-8, 2, sa) * (1 - smooth(4, 16, sa)),
        dusk = smooth(-18, -4, sa) * (1 - day),
        haloK = smooth(-6, 2, sa) * 0.8;
      const mwK = (st.milky === undefined ? 1 : st.milky) * dark * 34;
      // 地平座標 → 銀河座標：gal = (M·G)ᵀ · hor
      const P = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) P.push(M[i * 3] * GAL[0][j] + M[i * 3 + 1] * GAL[1][j] + M[i * 3 + 2] * GAL[2][j]);
      const f = v.f,
        r = v.r,
        u = v.u,
        fo = v.focal;
      const ax = w / SW / fo,
        ay = h / SH / fo;
      const x0 = ((0.5 * w) / SW - v.cx) / fo,
        y0 = -((0.5 * h) / SH - v.cy) / fo;
      let o = 0;
      for (let j = 0; j < SH; j++) {
        const y = y0 - j * ay;
        const bx = f[0] + u[0] * y,
          by = f[1] + u[1] * y,
          bz = f[2] + u[2] * y;
        for (let i = 0; i < SW; i++) {
          const x = x0 + i * ax;
          let hx = bx + r[0] * x,
            hy = by + r[1] * x,
            hz = bz + r[2] * x;
          const il = 1 / Math.sqrt(hx * hx + hy * hy + hz * hz);
          hx *= il;
          hy *= il;
          hz *= il;
          const up = hz > 0 ? hz : 0;
          const q1 = 1 - up,
            hzn = q1 * q1 * q1;
          const cg = hx * sdx + hy * sdy + hz * sdz;
          let gl = (cg + 1) * 0.5;
          gl = gl * gl;
          gl = gl * gl * gl;
          // 夜晚
          let R0 = 3 + 11 * hzn,
            G0 = 6 + 16 * hzn,
            B0 = 16 + 26 * hzn;
          // 黃昏：天頂靛藍、靠太陽那邊的地平線橘紅
          if (dusk > 0.001) {
            const tg = Math.min(1, hzn * gl * 1.2);
            const dr = 28 + 64 * hzn,
              dg = 34 + 36 * hzn,
              db = 82 + 36 * hzn;
            R0 += (dr + (255 - dr) * tg - R0) * dusk;
            G0 += (dg + (132 - dg) * tg - G0) * dusk;
            B0 += (db + (72 - db) * tg - B0) * dusk;
          }
          // 白天
          if (day > 0.001) {
            const q2 = q1 * q1;
            R0 += (46 + 144 * q2 - R0) * day;
            G0 += (108 + 110 * q2 - G0) * day;
            B0 += (196 + 48 * q2 - B0) * day;
          }
          // 金黃時刻
          if (gold > 0.001) {
            const tg = gold * hzn * gl * 0.85;
            R0 += (255 - R0) * tg;
            G0 += (176 - G0) * tg;
            B0 += (98 - B0) * tg;
          }
          // 太陽周圍
          if (haloK > 0.001 && cg > 0.86) {
            let hq = (cg - 0.86) / 0.14;
            hq = hq * hq * hq * haloK;
            R0 += (255 - R0) * hq;
            G0 += (246 - G0) * hq;
            B0 += (222 - B0) * hq;
          }
          // 銀河：沿著銀道面的一條光帶，越靠近銀河中心（人馬座）越寬越亮，天鵝座到人馬座中間有暗帶
          if (mwK > 0.5 && hz > 0) {
            const gz = P[2] * hx + P[5] * hy + P[8] * hz;
            if (gz < 0.5 && gz > -0.5) {
              const gx = P[0] * hx + P[3] * hy + P[6] * hz,
                gy = P[1] * hx + P[4] * hy + P[7] * hz;
              const rho = Math.sqrt(gx * gx + gy * gy) + 1e-9;
              const cl = gx / rho,
                sl = gy / rho;
              const near = (1 + cl) * 0.5;
              const sig = 0.07 + 0.14 * near * near;
              const qq = (gz / sig) * (gz / sig);
              let I = Math.exp(-0.5 * qq) + 0.3 * Math.exp(-0.086 * qq);
              I *= 0.28 + 0.72 * near * near;
              I *= 0.6 + 0.4 * Math.sin(gx * 9.1 + gy * 4.3 + gz * 21) * Math.sin(gy * 7.7 - gx * 5.9 + gz * 17.3) + 0.15 * Math.sin(gx * 23 - gy * 19 + gz * 31);
              if (cl > 0.12 && sl > 0.08) {
                const rb = (gz - 0.025) / 0.035;
                I *= 1 - 0.6 * Math.exp(-rb * rb) * Math.min(1, (sl - 0.08) * 5) * Math.min(1, (cl - 0.12) * 4);
              }
              if (cl > 0.8) {
                const ex = sl / 0.2,
                  ey = (gz + 0.035) / 0.12;
                I += 0.9 * Math.exp(-ex * ex - ey * ey);
              }
              const k = I * mwK * Math.min(1, hz * 4);
              R0 += k * 0.9;
              G0 += k * 0.95;
              B0 += k * 1.1;
            }
          }
          d[o++] = R0;
          d[o++] = G0;
          d[o++] = B0;
          d[o++] = 255;
        }
      }
      skyX.putImageData(skyImg, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(skyC, 0, 0, w, h);
    }
    function drawInside(ctx, st, v, info, alpha) {
      const { w, h } = info;
      const sp = sunPos(st.doy, st.min);
      const sd = dir(sp.az, sp.alt);
      const dark = smooth(-3, -16, sp.alt);
      const s = UI;
      const M = horMatrix(lst(st.doy, st.min));
      ctx.globalAlpha = alpha;
      skyPass(ctx, st, v, sp, M, dark, info);
      const f = v.f,
        r = v.r,
        u = v.u,
        cx = v.cx,
        cy = v.cy,
        fo = v.focal;
      const m0 = M[0],
        m1 = M[1],
        m2 = M[2],
        m3 = M[3],
        m4 = M[4],
        m5 = M[5],
        m6 = M[6],
        m7 = M[7],
        m8 = M[8];
      // 很暗的星星（細沙）
      if (dark > 0.05) {
        ctx.fillStyle = "#dfe6ff";
        const sz = Math.max(1, 1.1 * UI);
        for (let k = 0; k < DUST; k++) {
          const ex = dust[k * 4],
            ey = dust[k * 4 + 1],
            ez = dust[k * 4 + 2];
          const hz = m6 * ex + m7 * ey + m8 * ez;
          if (hz < 0.02) continue;
          const hx = m0 * ex + m1 * ey + m2 * ez,
            hy = m3 * ex + m4 * ey + m5 * ez;
          const z = hx * f[0] + hy * f[1] + hz * f[2];
          if (z < 0.05) continue;
          const X = cx + ((hx * r[0] + hy * r[1] + hz * r[2]) / z) * fo,
            Y = cy - ((hx * u[0] + hy * u[1] + hz * u[2]) / z) * fo;
          if (X < 0 || X > w || Y < 0 || Y > h) continue;
          ctx.globalAlpha = alpha * dark * dust[k * 4 + 3] * Math.min(1, hz * 5);
          ctx.fillRect(X, Y, sz, sz);
        }
        ctx.globalAlpha = alpha;
      }
      // 星軌
      if ((st.trails || 0) > 0.01) trails(ctx, v, st, alpha);
      // 星星（星表照亮度排好了，太暗的就停）
      const limit = lerp(-1.5, 5.4, dark);
      const scale = st.starScale || 1;
      const t = info.t;
      for (let i = 0; i < cat.n; i++) {
        const m = cat.mag[i];
        if (m > limit) break;
        const ex = cat.ex[i],
          ey = cat.ey[i],
          ez = cat.ez[i];
        const hz = m6 * ex + m7 * ey + m8 * ez;
        if (hz < -0.01) continue;
        const hx = m0 * ex + m1 * ey + m2 * ez,
          hy = m3 * ex + m4 * ey + m5 * ez;
        const z = hx * f[0] + hy * f[1] + hz * f[2];
        if (z < 0.02) continue;
        const X = cx + ((hx * r[0] + hy * r[1] + hz * r[2]) / z) * fo,
          Y = cy - ((hx * u[0] + hy * u[1] + hz * u[2]) / z) * fo;
        if (X < -6 || X > w + 6 || Y < -6 || Y > h + 6) continue;
        const ext = smooth(-0.01, 0.25, hz);
        const fade = clamp((limit - m) / 1.2) * ext;
        const twk = info.reduced ? 1 : 0.82 + 0.18 * Math.sin(t * (1.5 + (i % 7) * 0.31) + tw[i]);
        const rr = Math.max(0.6, (5.6 - m) * 0.56) * UI * scale;
        ctx.globalAlpha = alpha * fade * twk;
        if (m < 1.6 && glow) {
          ctx.globalCompositeOperation = "lighter";
          ctx.drawImage(glow, X - rr * 4.5, Y - rr * 4.5, rr * 9, rr * 9);
          ctx.globalCompositeOperation = "source-over";
        }
        ctx.fillStyle = starStr[i];
        if (rr < 1.3) ctx.fillRect(X - rr, Y - rr, rr * 2, rr * 2);
        else {
          ctx.beginPath();
          ctx.arc(X, Y, rr, 0, 6.283);
          ctx.fill();
        }
      }
      ctx.globalAlpha = alpha;
      // 星座連線、找北極星的線、名字
      groupsDraw(ctx, v, st, M, s, alpha);
      // 太陽（黃昏還看得到時）
      if (sp.alt > -2 && (st.sun === undefined ? 1 : st.sun) > 0) sunDisc(ctx, v.projectDir(sd), 13 * UI, alpha * smooth(-2, 1, sp.alt), sp.alt);
      // 地面剪影
      groundInside(ctx, v, st, sp, alpha, info);
      ctx.globalAlpha = 1;
    }
    function trails(ctx, v, st, alpha) {
      const from = st.trailFrom === undefined ? st.min : st.trailFrom;
      const spanM = st.min - from;
      if (spanM < 2) return;
      const n = Math.min(48, Math.max(3, Math.round(spanM / 8)));
      const Ms = [];
      for (let k = 0; k <= n; k++) Ms.push(horMatrix(lst(st.doy, from + (spanM * k) / n)));
      const f = v.f,
        r = v.r,
        u = v.u,
        cx = v.cx,
        cy = v.cy,
        fo = v.focal;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 0; i < cat.n; i++) {
        const m = cat.mag[i];
        if (m > 3.5) break;
        const ex = cat.ex[i],
          ey = cat.ey[i],
          ez = cat.ez[i];
        ctx.beginPath();
        let pen = false,
          any = false;
        for (let k = 0; k <= n; k++) {
          const Q = Ms[k];
          const hz = Q[6] * ex + Q[7] * ey + Q[8] * ez;
          const hx = Q[0] * ex + Q[1] * ey + Q[2] * ez,
            hy = Q[3] * ex + Q[4] * ey + Q[5] * ez;
          const z = hx * f[0] + hy * f[1] + hz * f[2];
          if (hz < -0.02 || z < 0.05) {
            pen = false;
            continue;
          }
          const X = cx + ((hx * r[0] + hy * r[1] + hz * r[2]) / z) * fo,
            Y = cy - ((hx * u[0] + hy * u[1] + hz * u[2]) / z) * fo;
          if (pen) ctx.lineTo(X, Y);
          else ctx.moveTo(X, Y);
          pen = true;
          any = true;
        }
        if (!any) continue;
        ctx.globalAlpha = alpha * st.trails * clamp((4.1 - m) / 3) * 0.62;
        ctx.strokeStyle = starStr[i];
        ctx.lineWidth = Math.max(0.9, (4.5 - m) * 0.5) * UI;
        ctx.stroke();
      }
      ctx.restore();
    }
    function groupsDraw(ctx, v, st, M, s, alpha) {
      const P = (hip) => {
        const d = apply(M, starEq(hip));
        return d[2] > -0.03 ? v.projectDir(d) : null;
      };
      const lineGroup = (hips, a, col, width) => {
        if (a < 0.01) return;
        ctx.strokeStyle = rgb(col, a * alpha);
        ctx.lineWidth = width * s;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        let pen = false;
        for (const h of hips) {
          const p = P(h);
          if (!p) {
            pen = false;
            continue;
          }
          if (!pen) ctx.moveTo(p[0], p[1]);
          else ctx.lineTo(p[0], p[1]);
          pen = true;
        }
        ctx.stroke();
      };
      const conLines = (keys, a) => {
        if (a < 0.01) return;
        ctx.strokeStyle = `rgba(160,190,230,${0.32 * a * alpha})`;
        ctx.lineWidth = 1.3 * s;
        for (const k of keys)
          for (const poly3 of cat.lines[k] || []) {
            ctx.beginPath();
            let pen = false;
            for (const e of poly3) {
              const d = apply(M, e);
              const p = d[2] > -0.05 ? v.projectDir(d) : null;
              if (!p) {
                pen = false;
                continue;
              }
              if (!pen) ctx.moveTo(p[0], p[1]);
              else ctx.lineTo(p[0], p[1]);
              pen = true;
            }
            ctx.stroke();
          }
      };
      conLines(CONS.dipper, st.lnUMa || 0);
      conLines(CONS.umi, st.lnUMi || 0);
      conLines(CONS.spring, (st.lnSpring || 0) * 0.8);
      conLines(CONS.summer, (st.lnSummer || 0) * 0.8);
      conLines(CONS.autumn, (st.lnAutumn || 0) * 0.8);
      conLines(CONS.winter, (st.lnWinter || 0) * 0.8);
      lineGroup(GROUPS.dipper, st.lnDipper || 0, [245, 200, 76], 2.4);
      lineGroup(GROUPS.cas, st.lnCas || 0, [245, 200, 76], 2.4);
      lineGroup(GROUPS.spring, st.lnSpring || 0, [255, 170, 120], 2.4);
      lineGroup(GROUPS.summer, st.lnSummer || 0, [140, 200, 255], 2.4);
      lineGroup(GROUPS.autumn, st.lnAutumn || 0, [170, 230, 170], 2.4);
      lineGroup(GROUPS.winter, st.lnWinter || 0, [200, 180, 255], 2.4);
      // 指極星延長約 5 倍
      if ((st.pointer || 0) > 0.01) {
        const A = apply(M, starEq(53910)),
          B = apply(M, starEq(54061)),
          Pol = apply(M, starEq(11767));
        const kEnd = 1 + (angle(B, Pol) / angle(A, B)) * clamp(st.pointer);
        const pts = [];
        for (let k = 0; k <= kEnd + 1e-6; k += 0.08) pts.push(v.projectDir(slerp(A, B, Math.min(k, kEnd))));
        ctx.strokeStyle = `rgba(255,232,150,${0.95 * alpha})`;
        ctx.lineWidth = 2.6 * s;
        ctx.setLineDash([12 * s, 8 * s]);
        ctx.beginPath();
        let pen = false;
        for (const p of pts) {
          if (!p) {
            pen = false;
            continue;
          }
          if (!pen) ctx.moveTo(p[0], p[1]);
          else ctx.lineTo(p[0], p[1]);
          pen = true;
        }
        ctx.stroke();
        ctx.setLineDash([]);
        for (let k = 1; k <= 5; k++) {
          if (1 + k > kEnd + 0.02) break;
          const p = v.projectDir(slerp(A, B, 1 + k));
          if (!p) continue;
          ctx.fillStyle = `rgba(255,232,150,${alpha})`;
          ctx.beginPath();
          ctx.arc(p[0], p[1], 4 * s, 0, 6.283);
          ctx.fill();
          label(ctx, p[0] + 16 * s, p[1], `${k}`, 18 * s, `rgba(255,232,150,${alpha})`, { bold: true });
        }
        if (st.pointer > 0.97) ring(ctx, v.projectDir(Pol), 22 * s, [255, 232, 150], alpha * smooth(0.97, 1, st.pointer));
      }
      // 仙后座：交點 A，往第 3 顆星延長約 5 倍
      if ((st.casA || 0) > 0.01) {
        const { s: cs, A } = casPoint(M);
        const Pol = apply(M, starEq(11767));
        const p1 = clamp(st.casA / 0.45),
          p2 = clamp((st.casA - 0.45) / 0.55);
        const seg = (a, b, k0, k1) => {
          if (k1 <= k0 + 1e-4) return;
          ctx.strokeStyle = `rgba(255,232,150,${0.95 * alpha})`;
          ctx.lineWidth = 2.4 * s;
          ctx.lineCap = "round";
          ctx.setLineDash([9 * s, 7 * s]);
          ctx.beginPath();
          let pen = false;
          for (let j = 0; j <= 40; j++) {
            const p = v.projectDir(slerp(a, b, k0 + ((k1 - k0) * j) / 40));
            if (!p) {
              pen = false;
              continue;
            }
            if (!pen) ctx.moveTo(p[0], p[1]);
            else ctx.lineTo(p[0], p[1]);
            pen = true;
          }
          ctx.stroke();
          ctx.setLineDash([]);
        };
        // 第 1、2 顆和第 4、5 顆的連線，延長到交點 A
        const kA1 = angle(cs[0], A) / angle(cs[0], cs[1]),
          kA2 = angle(cs[4], A) / angle(cs[4], cs[3]);
        seg(cs[0], cs[1], 1, lerp(1, kA1, p1));
        seg(cs[4], cs[3], 1, lerp(1, kA2, p1));
        // 從 A 往第 3 顆星，再延長約 5 倍（每一段點一個點）
        const kPol = angle(cs[2], Pol) / angle(A, cs[2]);
        if (p2 > 0) {
          seg(A, cs[2], 0, 1 + kPol * p2);
          ctx.fillStyle = `rgba(255,232,150,${alpha})`;
          for (let j = 1; j <= 5; j++) {
            if (j > kPol * p2 + 0.03) break;
            const p = v.projectDir(slerp(A, cs[2], 1 + j));
            if (!p) continue;
            ctx.beginPath();
            ctx.arc(p[0], p[1], 3.8 * s, 0, 6.283);
            ctx.fill();
          }
          if (p2 > 0.97) ring(ctx, v.projectDir(Pol), 22 * s, [255, 232, 150], alpha * smooth(0.97, 1, p2));
        }
        if (p1 > 0.9) {
          const pA = v.projectDir(A);
          if (pA) {
            const aa = alpha * smooth(0.9, 1, p1);
            ctx.fillStyle = `rgba(255,232,150,${aa})`;
            ctx.beginPath();
            ctx.arc(pA[0], pA[1], 5 * s, 0, 6.283);
            ctx.fill();
            label(ctx, pA[0] + 16 * s, pA[1] - 14 * s, "A", 22 * s, `rgba(255,232,150,${aa})`, { bold: true });
          }
        }
        // 1 到 5 的編號
        cs.forEach((d, k) => {
          const p = v.projectDir(d);
          if (p) label(ctx, p[0], p[1] + 20 * s, String(k + 1), 18 * s, `rgba(255,255,255,${alpha * clamp(st.casA * 3)})`, { bold: true });
        });
      }
      // 名字
      const nameIf = (hips, a, opt = {}) => {
        if (a < 0.02) return;
        for (const h of hips) {
          const p = P(h);
          if (!p) continue;
          const nm = NAMES[h] + (opt.con && CON[h] ? `（${CON[h]}）` : "") + (opt.nick && NICK[h] ? `・${NICK[h]}` : "");
          ring(ctx, p, 13 * s, [255, 255, 255], a * alpha * 0.6);
          label(ctx, p[0], p[1] + 28 * s, nm, 19 * s, `rgba(255,255,255,${a * alpha})`, { bold: h === 11767 });
          if (opt.mag) label(ctx, p[0], p[1] + 50 * s, `約 ${BOOK_MAG[h] || fmtMag(starMag(h))} 等`, 16 * s, `rgba(245,200,76,${opt.mag * alpha})`, { bold: true });
        }
      };
      nameIf([11767], st.lbPolaris || 0);
      nameIf([54061, 53910], st.lbPointer || 0);
      nameIf([GROUPS.dipper[0], GROUPS.dipper[1], GROUPS.dipper[2], GROUPS.dipper[3], GROUPS.dipper[4]], st.lbDipper || 0);
      nameIf(GROUPS.cas, st.lbCas || 0);
      nameIf([69673, 65474, 57632], st.lbSpring || 0, { con: true });
      nameIf([91262, 97649, 102098], st.lbSummer || 0, { con: true, nick: true, mag: st.lbMag || 0 });
      nameIf([113963, 113881, 1067, 677], st.lbAutumn || 0, { con: true });
      nameIf([32349, 37279, 27989], st.lbWinter || 0, { con: true, mag: st.lbWinterMag || 0 });
    }
    function ring(ctx, p, r, col, a) {
      if (!p || a < 0.01) return;
      ctx.strokeStyle = rgb(col, a);
      ctx.lineWidth = Math.max(1.2, r * 0.1);
      ctx.beginPath();
      ctx.arc(p[0], p[1], r, 0, 6.283);
      ctx.stroke();
    }
    const fmtMag = (m) => {
      const r = Math.round(m * 10) / 10;
      if (Math.abs(r) < 0.15) return "0";
      return r < 0 ? `−${Math.abs(r).toFixed(1)}` : r.toFixed(1);
    };
    function groundInside(ctx, v, st, sp, alpha, info) {
      const { w, h } = info;
      const night = smooth(2, -12, sp.alt);
      const col = mixc([58, 70, 54], [5, 8, 15], night);
      const treeCol = rgb(mixc(col, [0, 0, 0], 0.3));
      // 地平線：遠山的輪廓
      const pts = [];
      const center = v.cam.lookAz;
      for (let k = -120; k <= 120; k += 1) {
        const az = center + k;
        const p = v.projectDir(dir(az, ridgeAlt(((az % 360) + 360) % 360)));
        if (p) pts.push(p);
      }
      if (pts.length > 1) {
        ctx.fillStyle = rgb(col);
        ctx.beginPath();
        ctx.moveTo(pts[0][0], h + 10);
        for (const p of pts) ctx.lineTo(p[0], p[1]);
        ctx.lineTo(pts[pts.length - 1][0], h + 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgb(mixc(col, [120, 140, 170], 0.35), 0.5);
        ctx.lineWidth = 1.2 * UI;
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.stroke();
      }
      // 樹影（三層的針葉樹，站在地平線前面）
      ctx.fillStyle = treeCol;
      const shape = [
        [0, 1],
        [0.42, 0.66],
        [0.2, 0.67],
        [0.72, 0.34],
        [0.34, 0.35],
        [1, 0.04],
        [0.1, 0.04],
        [0.1, -0.35],
      ];
      for (const [az, H, W] of SIL) {
        const base = ridgeAlt(az) - 1.2;
        const out = [];
        for (const [dx, dy] of shape) out.push([dx, dy]);
        for (let k = shape.length - 1; k >= 0; k--) out.push([-shape[k][0], shape[k][1]]);
        const scr = [];
        let ok = true;
        for (const [dx, dy] of out) {
          const p = v.projectDir(dir(az + dx * W, base + dy * H));
          if (!p) {
            ok = false;
            break;
          }
          scr.push(p);
        }
        if (!ok) continue;
        ctx.beginPath();
        scr.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.fill();
      }
      // 方位字（地平線下面）
      const ca = st.compassIn === undefined ? 1 : st.compassIn;
      if (ca > 0.01)
        for (let k = 0; k < 8; k++) {
          const az = k * 45;
          const p = v.projectDir(dir(az, ridgeAlt(az) - 3.6));
          if (!p || p[1] > h - 10) continue;
          label(ctx, p[0], p[1], DIR8[k], (k % 2 ? 17 : 22) * UI, `rgba(245,200,76,${(k % 2 ? 0.6 : 0.95) * ca * alpha})`, { bold: k % 2 === 0 });
        }
    }
    // ---------- 太空：太陽系（大小、距離都不是真的比例） ----------
    // 地球在原點（和圓頂同一個地方，鏡頭拉遠時圓頂就在地球上），太陽在 (-34, 0, 0)
    const E_R = 34;
    const SUNP = [-E_R, 0, 0];
    const PLANETS = [
      // 名字、軌道半徑、大小、顏色、公轉一圈要幾年、起始角度、小註解
      ["水星", 13, 0.8, [176, 168, 160], 0.24, 150, "最靠近太陽"],
      ["金星", 21, 1.25, [236, 204, 146], 0.62, 235, ""],
      ["地球", 34, 1.4, [78, 142, 224], 1, 0, ""],
      ["火星", 45, 1.0, [210, 104, 66], 1.88, 120, ""],
      ["木星", 62, 3.4, [218, 182, 142], 11.86, 78, "最大"],
      ["土星", 79, 2.9, [230, 208, 158], 29.46, 22, "有明顯的環"],
      ["天王星", 94, 2.0, [162, 216, 222], 84, 140, ""],
      ["海王星", 107, 1.95, [88, 122, 216], 165, 328, ""],
    ];
    const KUIPER = [];
    {
      const r = rng("kuiper");
      for (let i = 0; i < 360; i++) {
        const a = r() * 6.283,
          rr = 116 + r() * 34;
        KUIPER.push([SUNP[0] + Math.cos(a) * rr, Math.sin(a) * rr, (r() - 0.5) * 9, 0.3 + r() * 0.7]);
      }
    }
    // 某顆行星現在的位置；geo = 1 是地心說的樣子（大家繞著地球轉）
    function planetPos(i, st) {
      const P = PLANETS[i];
      const geo = st.geo || 0;
      const ang = (P[5] + (360 * (st.years || 0)) / P[4]) * D2R;
      const hx = SUNP[0] + Math.cos(ang) * P[1],
        hy = Math.sin(ang) * P[1];
      if (geo <= 0 || i === 2) return i === 2 ? [lerp(hx, 0, geo), lerp(hy, 0, geo), 0] : [hx, hy, 0];
      const gx = Math.cos(ang) * P[1],
        gy = Math.sin(ang) * P[1];
      return [lerp(hx, gx, geo), lerp(hy, gy, geo), 0];
    }
    function sunPosSpace(st) {
      const geo = st.geo || 0;
      if (geo <= 0) return SUNP;
      // 地心說：太陽也繞著地球轉（一年一圈）
      const a = (180 + 360 * ((st.years || 0) - 1)) * D2R;
      return [lerp(SUNP[0], Math.cos(a) * E_R, geo), lerp(0, Math.sin(a) * E_R, geo), 0];
    }
    // 有光照的球：亮面朝向 light（世界方向）
    function ball(ctx, v, c, rad, col, light, a, opt = {}) {
      const p = v.project(c);
      if (!p) return null;
      const r = (rad * v.focal) / p[2];
      if (r < 0.4) return p;
      const q = v.project(V.add(c, V.mul(light, rad)));
      let ox = 0,
        oy = 0;
      if (q) {
        ox = (q[0] - p[0]) / Math.max(1e-6, r);
        oy = (q[1] - p[1]) / Math.max(1e-6, r);
      }
      ctx.save();
      ctx.globalAlpha *= a;
      const gr = ctx.createRadialGradient(p[0] + ox * r * 0.45, p[1] + oy * r * 0.45, r * 0.05, p[0], p[1], r * 1.05);
      gr.addColorStop(0, rgb(mixc(col, [255, 255, 255], 0.3)));
      gr.addColorStop(0.55, rgb(col));
      gr.addColorStop(1, rgb(mixc(col, [6, 8, 16], 0.85)));
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(p[0], p[1], Math.max(1, r), 0, 6.283);
      ctx.fill();
      if (opt.bands && r > 6) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(p[0], p[1], r, 0, 6.283);
        ctx.clip();
        ctx.fillStyle = "rgba(120,80,50,.22)";
        for (const k of [-0.45, -0.15, 0.2, 0.5]) ctx.fillRect(p[0] - r, p[1] + k * r, r * 2, r * 0.12);
        ctx.restore();
      }
      if (opt.dots && r > 10) {
        // 地球：幾塊陸地（示意）
        ctx.save();
        ctx.beginPath();
        ctx.arc(p[0], p[1], r, 0, 6.283);
        ctx.clip();
        ctx.fillStyle = "rgba(96,150,92,.75)";
        for (const [dx, dy, s1, s2] of [
          [-0.35, -0.35, 0.34, 0.2],
          [0.25, -0.1, 0.22, 0.3],
          [-0.1, 0.35, 0.3, 0.16],
          [0.45, 0.42, 0.16, 0.12],
        ]) {
          ctx.beginPath();
          ctx.ellipse(p[0] + dx * r, p[1] + dy * r, s1 * r, s2 * r, 0.4, 0, 6.283);
          ctx.fill();
        }
        // 夜晚那一面
        const sh = ctx.createLinearGradient(p[0] + ox * r, p[1] + oy * r, p[0] - ox * r, p[1] - oy * r);
        sh.addColorStop(0, "rgba(0,0,10,0)");
        sh.addColorStop(0.5, "rgba(0,0,10,0)");
        sh.addColorStop(0.62, "rgba(0,0,10,.55)");
        sh.addColorStop(1, "rgba(0,0,10,.7)");
        ctx.fillStyle = sh;
        ctx.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
        ctx.restore();
      }
      ctx.restore();
      return [p[0], p[1], p[2], r];
    }
    function ring3(ctx, v, center, rad, normal, style, width, dash, front) {
      // 3D 的圓（軌道）；front：只畫前面或後面的一半（null 就全部）
      const n = V.norm(normal);
      const ax = V.norm(V.cross(n, Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]));
      const ay = V.cross(n, ax);
      const pts = [];
      for (let k = 0; k <= 120; k++) {
        const t = (k / 120) * 6.283;
        pts.push(V.add(center, V.add(V.mul(ax, Math.cos(t) * rad), V.mul(ay, Math.sin(t) * rad))));
      }
      let segs = [pts];
      if (front !== null && front !== undefined) {
        const cd = v.depth(center);
        segs = [];
        let cur = [];
        for (const q of pts) {
          if (v.depth(q) < cd === front) cur.push(q);
          else {
            if (cur.length > 1) segs.push(cur);
            cur = [];
          }
        }
        if (cur.length > 1) segs.push(cur);
      }
      for (const sg of segs) strokePaths(ctx, v.path(sg), style, width, dash);
    }
    function drawSpace(ctx, st, v, info, alpha) {
      const { w, h } = info;
      const s = UI;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#03050b";
      ctx.fillRect(0, 0, w, h);
      // 遠方的星星
      for (let i = 0; i < cat.n; i++) {
        const m = cat.mag[i];
        if (m > 4.8) break;
        const p = v.projectDir([cat.ex[i], cat.ey[i], cat.ez[i]]);
        if (!p || p[0] < 0 || p[0] > w || p[1] < 0 || p[1] > h) continue;
        const rr = Math.max(0.5, (5.2 - m) * 0.42) * s;
        ctx.globalAlpha = alpha * clamp((5 - m) / 3) * 0.85;
        ctx.fillStyle = starStr[i];
        ctx.fillRect(p[0] - rr, p[1] - rr, rr * 2, rr * 2);
      }
      ctx.globalAlpha = alpha;
      const geo = st.geo || 0;
      const sunW = sunPosSpace(st);
      const earthR = st.earthR === undefined ? 1.4 : st.earthR;
      const ez = -((earthR - 1.4) / (10 - 1.4)) * 10;
      const earthC = geo > 0 ? [0, 0, 0] : [planetPos(2, st)[0], planetPos(2, st)[1], ez];
      const sysA = smooth(6, 2.5, earthR); // 地球縮小以後才看得到整個太陽系
      // 軌道
      const orbitA = (st.orbits === undefined ? 1 : st.orbits) * sysA;
      if (orbitA > 0.01) {
        const center = [lerp(SUNP[0], 0, geo), 0, 0];
        PLANETS.forEach((P, i) => {
          let a = orbitA * (i === 2 ? 1 - geo : 1) * (i >= 6 ? 1 - geo : 1) * (i === 2 ? 1 : 1 - 0.7 * (st.dim || 0));
          if (a < 0.01) return;
          ring3(ctx, v, center, P[1], [0, 0, 1], `rgba(170,190,230,${0.28 * a})`, 1.2 * s);
        });
        if (geo > 0.01) ring3(ctx, v, [0, 0, 0], E_R, [0, 0, 1], `rgba(255,214,120,${0.45 * geo * orbitA})`, 1.6 * s);
      }
      // 冥王星和外面的小天體
      const pl = st.pluto || 0;
      if (pl > 0.01) {
        ctx.fillStyle = `rgba(200,210,235,${0.55 * pl * alpha})`;
        for (const [x, y, z, b] of KUIPER) {
          const p = v.project([x, y, z]);
          if (!p) continue;
          ctx.globalAlpha = alpha * pl * b * 0.6;
          ctx.fillRect(p[0], p[1], Math.max(1, 1.4 * s), Math.max(1, 1.4 * s));
        }
        ctx.globalAlpha = alpha;
        const inc = 17 * D2R;
        const pts = [];
        for (let k = 0; k <= 160; k++) {
          const t = (k / 160) * 6.283;
          const r = (126 * (1 - 0.25 * 0.25)) / (1 + 0.25 * Math.cos(t - 3.93));
          pts.push([SUNP[0] + Math.cos(t) * r, Math.sin(t) * r * Math.cos(inc), Math.sin(t) * r * Math.sin(inc)]);
        }
        strokePaths(ctx, v.path(pts), `rgba(220,200,255,${0.6 * pl})`, 1.4 * s, [6 * s, 6 * s]);
      }
      // 星體（照遠近畫）
      const bodies = [];
      bodies.push({ kind: "sun", c: sunW, d: v.depth(sunW) });
      PLANETS.forEach((P, i) => {
        if (i === 2) return;
        const a = sysA * (i >= 6 ? 1 - geo : 1) * (1 - (st.dim || 0));
        if (a < 0.01) return;
        const c = planetPos(i, st);
        bodies.push({ kind: "planet", i, c, a, d: v.depth(c) });
      });
      bodies.push({ kind: "earth", c: earthC, d: v.depth(earthC) });
      if ((st.moon || 0) > 0.01) {
        const ma = ((st.moonT || 0) * 360 + 40) * D2R;
        const mc = V.add(earthC, [Math.cos(ma) * 3.2, Math.sin(ma) * 3.2, 0.25]);
        bodies.push({ kind: "moon", c: mc, d: v.depth(mc) });
      }
      if (pl > 0.01) {
        const t = 40 * D2R,
          inc = 17 * D2R;
        const r = (126 * (1 - 0.0625)) / (1 + 0.25 * Math.cos(t - 3.93));
        const pc = [SUNP[0] + Math.cos(t) * r, Math.sin(t) * r * Math.cos(inc), Math.sin(t) * r * Math.sin(inc)];
        bodies.push({ kind: "pluto", c: pc, d: v.depth(pc) });
      }
      bodies.sort((a, b) => b.d - a.d);
      const labels = [];
      const lp = st.lp || 0;
      for (const b of bodies) {
        if (b.kind === "sun") {
          const p = v.project(b.c);
          if (!p) continue;
          const r = (6 * v.focal) / p[2];
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const gl = ctx.createRadialGradient(p[0], p[1], r * 0.6, p[0], p[1], r * 4.2);
          gl.addColorStop(0, "rgba(255,200,110,.55)");
          gl.addColorStop(1, "rgba(255,160,60,0)");
          ctx.fillStyle = gl;
          ctx.beginPath();
          ctx.arc(p[0], p[1], r * 4.2, 0, 6.283);
          ctx.fill();
          ctx.restore();
          const gr = ctx.createRadialGradient(p[0] - r * 0.2, p[1] - r * 0.2, r * 0.1, p[0], p[1], r);
          gr.addColorStop(0, "#fffbe8");
          gr.addColorStop(0.6, "#ffd36b");
          gr.addColorStop(1, "#f29a3a");
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.arc(p[0], p[1], Math.max(2, r), 0, 6.283);
          ctx.fill();
          if ((st.sunLabel || 0) > 0.01) labels.push([p[0], p[1] + r + 22 * s, "太陽（恆星）", st.sunLabel, "#ffd36b"]);
        } else if (b.kind === "earth") {
          const light = V.norm(V.sub(sunW, earthC));
          const q = ball(ctx, v, earthC, earthR, C.earth, light, 1, { dots: true });
          if (q && earthR > 3.2) {
            // 嘉義在地球的頂端（圓頂就在這裡）
            const tp = v.project([earthC[0], earthC[1], earthC[2] + earthR]);
            if (tp) {
              const ka = smooth(3.2, 5, earthR);
              ctx.fillStyle = `rgba(245,200,76,${ka})`;
              ctx.beginPath();
              ctx.arc(tp[0], tp[1], 4 * s, 0, 6.283);
              ctx.fill();
              labels.push([tp[0] + 10 * s, tp[1] - 12 * s, "嘉義", ka, "#f5c84c", "left"]);
            }
          }
          if (q && lp > 0.01) labels.push([q[0], q[1] + Math.max(q[3] || 0, 3) + 20 * s, geo > 0.5 ? "地球（在中心）" : `3 地球`, labelA(lp, 2) * sysA, "#fff"]);
        } else if (b.kind === "planet") {
          const P = PLANETS[b.i];
          const light = V.norm(V.sub(sunW, b.c));
          if (b.i === 5) ring3(ctx, v, b.c, P[2] * 2.1, [0.45, 0, 0.89], `rgba(230,210,160,${0.75 * b.a})`, Math.max(1.5, (P[2] * 0.5 * v.focal) / Math.max(1, v.depth(b.c))), null, false);
          const q = ball(ctx, v, b.c, P[2], P[3], light, b.a, { bands: b.i === 4 });
          if (b.i === 5) ring3(ctx, v, b.c, P[2] * 2.1, [0.45, 0, 0.89], `rgba(230,210,160,${0.85 * b.a})`, Math.max(1.5, (P[2] * 0.5 * v.focal) / Math.max(1, v.depth(b.c))), null, true);
          if (q && lp > 0.01) {
            const la = labelA(lp, b.i) * b.a;
            labels.push([q[0], q[1] + Math.max(q[3] || 0, 3) + 20 * s, `${b.i + 1} ${P[0]}`, la, "#fff"]);
            if (P[6] && (st.notes || 0) > 0.01) labels.push([q[0], q[1] + Math.max(q[3] || 0, 3) + 42 * s, P[6], la * st.notes, "#f5c84c"]);
          }
        } else if (b.kind === "moon") {
          const light = V.norm(V.sub(sunW, b.c));
          const q = ball(ctx, v, b.c, 0.4, [212, 210, 204], light, st.moon);
          if (q) labels.push([q[0], q[1] + Math.max(q[3] || 0, 3) + 18 * s, "月球（衛星）", st.moon, "#fff"]);
        } else if (b.kind === "pluto") {
          const q = ball(ctx, v, b.c, 0.6, [200, 182, 160], V.norm(V.sub(sunW, b.c)), pl);
          if (q) labels.push([q[0], q[1] + 20 * s, "冥王星（矮行星）", pl, "#e6d8ff"]);
        }
      }
      // 光：從太陽走到地球
      const lt = st.light || 0;
      if (lt > 0.001) {
        const a0 = v.project(sunW),
          a1 = v.project(earthC);
        if (a0 && a1) {
          const x = lerp(a0[0], a1[0], lt),
            y = lerp(a0[1], a1[1], lt);
          ctx.strokeStyle = `rgba(255,236,170,${0.85 * alpha})`;
          ctx.lineWidth = 2.4 * s;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(a0[0], a0[1]);
          ctx.lineTo(x, y);
          ctx.stroke();
          if (glow) {
            ctx.save();
            ctx.globalCompositeOperation = "lighter";
            ctx.drawImage(glow, x - 18 * s, y - 18 * s, 36 * s, 36 * s);
            ctx.restore();
          }
          const sec = Math.round(lt * 499);
          labels.push([x, y - 26 * s, `光走了 ${Math.floor(sec / 60)} 分 ${sec % 60} 秒`, 1, "#ffe9a8"]);
        }
      }
      for (const [x, y, t, a, col, align] of labels) if (a > 0.02) label(ctx, x, y, t, 18 * s, col.startsWith("#") ? hexA(col, a) : col, { bold: true, align: align || "center" });
      // 1 光年
      const ly = st.lyText || 0;
      if (ly > 0.01) {
        const cx = v.cx,
          cy = h * 0.72;
        ctx.globalAlpha = alpha * ly;
        ctx.fillStyle = "rgba(4,8,18,.78)";
        const bw = Math.min(w * 0.86, 560 * s),
          bh = 92 * s;
        ctx.fillRect(cx - bw / 2, cy - bh / 2, bw, bh);
        label(ctx, cx, cy - 16 * s, "1 光年 ＝ 光走 1 年的距離", 26 * s, "#ffe9a8", { bold: true });
        label(ctx, cx, cy + 22 * s, "光年是「距離」的單位，不是時間的單位", 17 * s, "rgba(255,255,255,.9)");
        ctx.globalAlpha = alpha;
      }
      ctx.restore();
    }
    // 行星的名字一個一個出現
    const labelA = (lp, i) => smooth(i / 8, (i + 1) / 8, lp * 1.0001);
    const hexA = (hex, a) => {
      let hx = hex.slice(1);
      if (hx.length === 3) hx = hx.replace(/./g, (c) => c + c);
      const n = parseInt(hx, 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    };

    // ---------- 一格 ----------
    function draw(ctx, st, v, info) {
      if (info.w < 2) return;
      UI = info.ui || Math.min(info.w, info.h) / 720;
      const space = st.space || 0;
      if (space < 0.999) {
        const camD = V.len(v.pos);
        const inside = 1 - smooth(R * 0.22, R * 0.75, camD);
        if (inside < 0.999) drawOutside(ctx, st, v, info, 1);
        if (inside > 0.001) drawInside(ctx, st, v, info, inside);
      }
      if (space > 0.001) drawSpace(ctx, st, v, info, space);
    }
    function place(st) {
      if ((st.space || 0) > 0.5) return "太陽系（大小、距離都不是真的比例）";
      return `${PLACE.name}・${dateName(st.doy + Math.floor(st.min / 1440))}　${clockText(st.min)}`;
    }
    return { draw, place, destroy() {} };
  }

  // ---------- 給拖拖看用的說明 ----------
  const readDay = (st) => {
    const sp = sunPos(st.doy, st.min);
    if (sp.alt < 0) return `${clockText(st.min)}　太陽在地平線下`;
    return `${clockText(st.min)}　太陽在${dir8(sp.az)}方，高度角 ${Math.round(sp.alt)}°，影子朝${dir8(sp.az + 180)}`;
  };
  const readYear = (st) => {
    const t = sunTimes(st.doy);
    return `${dateName(st.doy)}　日出：${bearing(sunPos(st.doy, t.rise).az)}　中午高度角 ${Math.round(noonAlt(st.doy))}°`;
  };
  const readNoon = (st) => {
    const a = noonAlt(st.doy);
    return `${dateName(st.doy)}　中午高度角 ${Math.round(a)}°　影子是竿子的 ${(1 / Math.tan(a * D2R)).toFixed(2)} 倍`;
  };
  const readNight = (st) => `${clockText(st.min)}　星星繞北極星轉了大約 ${Math.round(((st.min - 1230) / 60) * 15.04)}°`;

  // ---------- 片子 ----------
  // 鏡頭：圓頂外面（pivot 是圓頂中間偏上）、圓頂裡面（站在中間往外看）
  const OUT = { px: 0, py: 0, pz: 2.6, dist: 31, az: 162, el: 17, fov: 40 };
  const IN = { px: 0, py: 0, pz: 0, dist: 0, az: 0, el: 0 };
  // 夜晚各個場景要看的方向（照星星真的位置算）
  const look = {
    dipperNE: aim([11767, 54061, 53910, 62956], 79, 1290, -2),
    dipperTop: aim([11767, 54061, 53910, 59774], 79, 1440, -4),
    cas: aim([11767, 4427, 746, 8886], 319, 1260, -2),
    casW: aim([8886, 6686, 4427, 3179, 746], 319, 1260, 1),
    casPol: aim([4427, 11767], 319, 1260, 4),
    spring: aim([69673, 65474, 57632], 465, 1260, -4),
    summer: aim([91262, 97649, 102098], 571, 1200, -4),
    autumn: aim([113963, 113881, 1067, 677], 628, 1200, -4),
    winter: aim([32349, 37279, 27989], 740, 1260, -4),
  };
  const ZERO = { arcEq: 0, arcSum: 0, arcWin: 0, dayArc: 0, trail: 0, riseSum: 0, riseEq: 0, riseWin: 0, seasonText: 0, angEq: 0, angSum: 0, angWin: 0, angDay: 0, noonShadows: 0, bars: 0, orbit: 0, orbitT: 0, below: 0, stickH: STICK, space: 0, earthR: 10, years: 0, moon: 0, moonT: 0, light: 0, lyText: 0, geo: 0, pluto: 0, lp: 0, notes: 0, sunLabel: 0, orbits: 1, dim: 0 };
  const OFF = (keys) => Object.fromEntries(keys.map((k) => [k, [0, 0.15]]));
  const film = {
    id: "sky",
    world: "sky",
    title: "神秘的天空",
    sub: "一鏡到底：太陽、四季、太陽系和星空",
    minutes: 9,
    match: /神[秘祕]的天空/,
    credits: ["星表：XHIP（Anderson & Francis 2012），經 d3-celestial 整理", "太陽位置：NOAA 公式，用課本嘉義資料核對"],
    endLine: "從太陽到星星，都是同一片天空。點一下，回去再看任何一場",
    // A–H 卷的題型 → 哪一場（做錯了可以回去看）
    kinds: { shadow: "day", sunrisePoint: "seasons", noonOrder: "noon", readAltitude: "noon", dayLength: "length", planets: "space", starRotation: "night", dipperPolaris: "polaris", magnitude: "seasonsky", asterism: "seasonsky" },
    start: {
      state: { doy: 79, min: 362, ...ZERO, sun: 1, gnomon: 1, shadow: 0, compass: 1, dome: 1, grid: 0.6, ray: 0, groundAlpha: 1, mascot: 1, milky: 1, trails: 0, pointer: 0, casA: 0 },
      cam: { ...OUT, az: 140, el: 13, dist: 36 },
    },
    end: { state: { doy: 79, min: 1380, ...ZERO, domeStars: 1, mascot: 1, gnomon: 1, sun: 1 }, cam: { ...OUT, az: 200, el: 24, dist: 38 } },
    scenes: [
      {
        id: "day",
        title: "一天的太陽",
        recapTitle: "太陽每天東升西落",
        concepts: ["太陽每天東升西落", "一天中太陽的位置變化", "太陽與影子的方向"],
        beats: [
          { kind: "move", dur: 7, cam: { ...OUT }, state: { min: 400 }, linear: ["min"], headline: "東升", caption: "春分的清晨，太陽從東方的地平線升起。" },
          {
            kind: "predict",
            cam: { ...OUT, pz: 1.2, dist: 19, el: 24, az: 168 },
            ask: {
              q: "早上，竿子的影子會在竿子的哪一邊？",
              options: [
                { t: "西邊", ok: true },
                { t: "東邊", why: "影子在背向太陽的那一邊：太陽在東邊，影子就在西邊。" },
                { t: "南邊", why: "早上太陽在東方，影子會落在相反的西方。" },
              ],
              because: "影子在太陽的相反方向。",
            },
          },
          {
            kind: "reveal",
            dur: 13,
            cam: { ...OUT, el: 22, az: 172 },
            state: { min: 1070, trail: 1, ray: 1, shadow: 1 },
            linear: ["min"],
            timing: { shadow: [0, 0.08], ray: [0.02, 0.14] },
            headline: "西落",
            caption: "太陽往西移動，越升越高、中午最高，下午再降低。影子一直在太陽的另一邊，中午最短。",
          },
          {
            kind: "explore",
            state: { min: 600 },
            control: { key: "min", min: 380, max: 1070, step: 5, label: "拖拖看：一天裡的太陽和影子", readout: readDay },
            caption: "要說清楚太陽在哪裡，要同時說方位和高度角。",
          },
          {
            kind: "recap",
            state: { ray: 0 },
            recap: { title: "太陽每天東升西落", points: ["太陽大約從東方升起、往西方落下", "這是地球由西向東自轉造成的", "中午前後太陽最高，影子最短", "影子在太陽的相反方向"] },
          },
        ],
      },
      {
        id: "seasons",
        title: "四季的路線",
        recapTitle: "四季的太陽路線不一樣",
        concepts: ["四季日出日落的方位", "四季太陽運行軌跡", "春分、夏至、秋分與冬至"],
        beats: [
          {
            kind: "move",
            dur: 7,
            cam: { ...OUT, el: 30, dist: 34, az: 160 },
            set: { trail: 0 },
            state: { min: 720, arcEq: 1, seasonText: 1, shadow: 0.6 },
            timing: { arcEq: [0.15, 0.75], seasonText: [0.6, 1] },
            headline: "太陽的路線",
            caption: "把太陽一整天的位置連起來，就是一條弧線。課本用圓頂帳篷模擬天空，就像這樣。",
          },
          {
            kind: "predict",
            cam: { ...OUT, px: 2.5, pz: 1.5, el: 18, dist: 27, az: 128 },
            state: { min: 400, riseEq: 1 },
            ask: {
              q: "夏至那天，太陽會從哪裡升起？",
              options: [
                { t: "東偏北", ok: true },
                { t: "正東", why: "只有春分、秋分才大約從正東方升起。" },
                { t: "東偏南", why: "東偏南是冬至的日出方位。" },
              ],
              because: "夏至從東偏北升起、西偏北落下。",
            },
          },
          {
            kind: "reveal",
            dur: 10,
            cam: { ...OUT, el: 26, dist: 33, az: 150 },
            set: { doy: 172, min: 300, trail: 1 },
            state: { min: 1135, riseSum: 1 },
            linear: ["min"],
            timing: { riseSum: [0.04, 0.2] },
            headline: "夏至",
            caption: "夏至：太陽從東偏北升起，路線最高、最長。",
          },
          {
            kind: "move",
            dur: 9,
            cam: { ...OUT, el: 28, dist: 34, az: 168 },
            set: { doy: 356, min: 385, trail: 1, arcSum: 1 },
            state: { min: 1040, riseWin: 1 },
            linear: ["min"],
            timing: { riseWin: [0.04, 0.2] },
            headline: "冬至",
            caption: "冬至：太陽從東偏南升起，路線最低、最短。春分和秋分在兩者中間。",
          },
          {
            kind: "explore",
            set: { trail: 0, arcWin: 1 },
            state: { doy: 172, min: 720, dayArc: 1 },
            control: { key: "doy", min: 1, max: 365, step: 1, label: "拖拖看：一年裡每一天的太陽路線", readout: readYear },
            caption: "白色的線是你選的那一天。",
          },
          {
            kind: "recap",
            state: { dayArc: 0 },
            recap: { title: "四季的太陽路線不一樣", points: ["春分、秋分：大約從正東升起、正西落下", "夏至：從東偏北升起，路線最高、最長", "冬至：從東偏南升起，路線最低、最短"] },
          },
        ],
      },
      {
        id: "noon",
        title: "中午的高度角",
        recapTitle: "中午的太陽高度角",
        concepts: ["認識太陽高度角", "測量太陽高度角", "四季中午的太陽高度角", "公平的太陽觀測實驗"],
        beats: [
          {
            kind: "move",
            dur: 8,
            cam: { px: 0, py: -1.4, pz: 3.9, dist: 25, az: 93, el: 9, fov: 44 },
            set: { doy: 79 },
            state: { min: 720, arcEq: 0, arcSum: 0, arcWin: 0, seasonText: 0, riseSum: 0, riseEq: 0, riseWin: 0, dome: 0.5, angEq: 1, compass: 0.5, sun: 0, stickH: 2.6, mascot: 0, shadow: 0 },
            timing: { arcEq: [0, 0.3], arcSum: [0, 0.3], arcWin: [0, 0.3], riseSum: [0, 0.2], riseEq: [0, 0.2], riseWin: [0, 0.2], seasonText: [0, 0.2], sun: [0.35, 0.5], angEq: [0.35, 0.8] },
            headline: "太陽高度角",
            caption: "從側面看中午的太陽：太陽的方向和地平面的夾角，叫做太陽高度角。",
          },
          {
            kind: "predict",
            ask: {
              q: "冬至的中午，竿子的影子會怎麼樣？",
              options: [
                { t: "一年裡最長", ok: true },
                { t: "一年裡最短", why: "冬至中午的太陽最低，影子反而最長。" },
                { t: "和夏至一樣長", why: "太陽的高度角不同，影子的長短也不同。" },
              ],
              because: "太陽越低，影子越長。",
            },
          },
          {
            kind: "reveal",
            dur: 11,
            state: { angSum: 1, angWin: 1, noonShadows: 1 },
            timing: { angSum: [0, 0.28], angWin: [0.3, 0.58], noonShadows: [0.6, 0.85] },
            headline: "越低越長",
            caption: "嘉義中午：夏至約 90 度、春分秋分約 66 度、冬至約 43 度。太陽越低，影子越長。",
          },
          {
            kind: "explore",
            state: { angSum: 0.3, angWin: 0.3, angEq: 0.3, noonShadows: 0.35, angDay: 1, doy: 356 },
            control: { key: "doy", min: 1, max: 365, step: 1, label: "拖拖看：每一天中午的高度角和影子", readout: readNoon },
            caption: "比較不同日子要公平：地點和時間都固定，這裡都是嘉義、都是中午 12 點。",
          },
          {
            kind: "recap",
            state: { angDay: 0 },
            recap: { title: "中午的太陽高度角", points: ["高度角：太陽方向和地平面的夾角", "嘉義中午：夏至約 90°、春秋分約 66°、冬至約 43°", "太陽越高，影子越短"] },
          },
        ],
      },
      {
        id: "length",
        title: "晝夜長短",
        recapTitle: "四季的晝夜長短",
        concepts: ["四季晝夜長短", "太陽位置季節變化的原因", "春分、夏至、秋分與冬至"],
        beats: [
          {
            kind: "move",
            dur: 8,
            cam: { ...OUT, el: 30, dist: 35, az: 166 },
            set: { doy: 79 },
            state: { min: 720, angEq: 0, angSum: 0, angWin: 0, noonShadows: 0, stickH: STICK, arcEq: 1, arcSum: 1, arcWin: 1, dome: 0.85, groundAlpha: 0.45, below: 1, seasonText: 1, compass: 1, sun: 0, mascot: 1 },
            timing: { angEq: [0, 0.2], angSum: [0, 0.2], angWin: [0, 0.2], noonShadows: [0, 0.2], arcEq: [0.1, 0.45], arcSum: [0.1, 0.45], arcWin: [0.1, 0.45], groundAlpha: [0.45, 0.85], below: [0.55, 0.95], seasonText: [0.4, 0.7] },
            headline: "白天有多長",
            caption: "太陽的路線其實是一整圈：在地平線上面的是白天，下面的是夜晚。",
          },
          {
            kind: "predict",
            ask: {
              q: "哪一天的白天最長？",
              options: [
                { t: "夏至", ok: true },
                { t: "春分", why: "春分和秋分，白天和夜晚差不多一樣長。" },
                { t: "冬至", why: "冬至地平線上的路線最短，白天最短。" },
              ],
              because: "地平線上面的路線越長，白天越長。",
            },
          },
          {
            kind: "reveal",
            dur: 11,
            state: { bars: 1, groundAlpha: 1, below: 0, seasonText: 0 },
            timing: { below: [0, 0.25], groundAlpha: [0, 0.25], seasonText: [0, 0.2], bars: [0.08, 0.55] },
            headline: "晝長夜短",
            caption: "白天長度＝日落時刻－日出時刻。嘉義的夏至約 13 小時 35 分，冬至約 10 小時 41 分。",
          },
          {
            kind: "move",
            dur: 11,
            state: { bars: 0, orbit: 1, orbitT: 1, arcEq: 0.5, arcSum: 0.5, arcWin: 0.5 },
            linear: ["orbitT"],
            timing: { bars: [0, 0.12], orbit: [0.06, 0.2] },
            headline: "為什麼？",
            caption: "地球的地軸是斜的，又繞著太陽公轉。夏至時北半球朝向太陽，冬至時背向太陽。",
          },
          {
            kind: "recap",
            state: { orbit: 0 },
            timing: { orbit: [0, 0.6] },
            recap: { title: "四季的晝夜長短", points: ["白天長度＝日落時刻－日出時刻", "夏至白天最長，冬至白天最短", "春分、秋分晝夜大約一樣長", "原因：地軸傾斜，地球繞太陽公轉"] },
          },
        ],
      },
      {
        id: "space",
        title: "太陽系",
        recapTitle: "太陽和太陽系",
        concepts: ["太陽是一顆恆星", "行星與恆星的不同", "太陽系八大行星順序", "八大行星的特色", "月球是地球的衛星", "光年是距離單位", "地心說與日心說", "冥王星為什麼不是八大行星之一"],
        beats: [
          {
            kind: "move",
            dur: 12,
            cam: { px: -34, py: 0, pz: 0, dist: 150, az: 205, el: 34, fov: 40 },
            state: { space: 1, earthR: 1.4, arcEq: 0, arcSum: 0, arcWin: 0, sun: 1, sunLabel: 1 },
            timing: { arcEq: [0, 0.12], arcSum: [0, 0.12], arcWin: [0, 0.12], space: [0.12, 0.4], earthR: [0.28, 0.72], sunLabel: [0.75, 0.95] },
            headline: "太陽是恆星",
            caption: "太陽是會自己發光、發熱的恆星。地球是繞著太陽轉的行星，自己不會發光。",
          },
          {
            kind: "predict",
            ask: {
              q: "從太陽往外數，地球是第幾顆行星？",
              options: [
                { t: "第 3 顆", ok: true },
                { t: "第 1 顆", why: "最靠近太陽的是水星；地球前面還有水星和金星。" },
                { t: "第 5 顆", why: "第 5 顆是木星；地球是第 3 顆。" },
              ],
              because: "由內而外：水星、金星、地球。",
            },
          },
          {
            kind: "reveal",
            dur: 13,
            cam: { px: -34, py: 0, pz: 0, dist: 172, az: 215, el: 28, fov: 40 },
            state: { years: 1, lp: 1, notes: 1, sunLabel: 0 },
            linear: ["years"],
            timing: { lp: [0.04, 0.7], notes: [0.7, 0.9], sunLabel: [0, 0.1] },
            headline: "八大行星",
            caption: "由內而外：水星、金星、地球、火星、木星、土星、天王星、海王星。木星最大，土星有明顯的環。",
          },
          {
            kind: "move",
            dur: 10,
            cam: { px: 0, py: 0, pz: 0, dist: 13, az: 232, el: 22, fov: 40 },
            state: { moon: 1, moonT: 1, lp: 0, notes: 0 },
            linear: ["moonT"],
            timing: { lp: [0, 0.2], notes: [0, 0.2], moon: [0.25, 0.45] },
            headline: "月球",
            caption: "月球是地球的衛星，繞著地球轉。月球自己不會發光，是反射太陽的光。",
          },
          {
            kind: "move",
            dur: 11,
            cam: { px: -17, py: 0, pz: 0, dist: 64, az: 180, el: 12, fov: 40 },
            state: { light: 1, lyText: 1, moon: 0, dim: 0.9 },
            timing: { moon: [0, 0.2], dim: [0, 0.2], light: [0.12, 0.72], lyText: [0.78, 0.95] },
            headline: "光年",
            caption: "光非常快，太陽光到地球也要約 8 分 20 秒。光走一年的距離，叫做 1 光年。",
          },
          {
            kind: "move",
            dur: 10,
            cam: { px: 0, py: 0, pz: 0, dist: 190, az: 200, el: 55, fov: 40 },
            state: { geo: 1, years: 1.08, light: 0, lyText: 0, lp: 1, dim: 0 },
            linear: ["years"],
            timing: { light: [0, 0.1], lyText: [0, 0.1], dim: [0, 0.2], geo: [0.12, 0.7], lp: [0.5, 0.9] },
            headline: "地心說",
            caption: "很久以前，人們以為地球是宇宙的中心，太陽和行星都繞著地球轉，這叫地心說。",
          },
          {
            kind: "move",
            dur: 10,
            cam: { px: -34, py: 0, pz: 0, dist: 195, az: 212, el: 48, fov: 40 },
            state: { geo: 0, years: 1.16 },
            linear: ["years"],
            timing: { geo: [0.1, 0.75] },
            headline: "日心說",
            caption: "後來科學家發現，地球和其他行星都繞著太陽轉，這叫日心說。",
          },
          {
            kind: "move",
            dur: 9,
            cam: { px: -34, py: 0, pz: 0, dist: 330, az: 216, el: 32, fov: 40 },
            state: { pluto: 1, lp: 0.62 },
            timing: { pluto: [0.2, 0.6], lp: [0, 0.3] },
            headline: "冥王星",
            caption: "冥王星很小，軌道附近還有很多大小差不多的天體，2006 年被改列為矮行星。",
          },
          {
            kind: "recap",
            recap: { title: "太陽和太陽系", points: ["太陽是恆星；行星繞太陽轉，自己不發光", "八大行星：水、金、地、火、木、土、天、海", "月球是地球的衛星", "光年是距離的單位"] },
          },
        ],
      },
      {
        id: "night",
        title: "星星繞北極星轉",
        recapTitle: "星星繞著北極星轉",
        concepts: ["北極星與星星的視運動", "星座盤與天文軟體"],
        beats: [
          {
            kind: "move",
            dur: 12,
            cam: { px: 0, py: 0, pz: 2, dist: 25, az: 100, el: 9, fov: 44 },
            set: { sun: 1, orbitT: 0, min: 1010 },
            state: { min: 1095, dome: 1, space: 0, earthR: 10, pluto: 0, lp: 0 },
            linear: ["min"],
            timing: { pluto: [0, 0.15], lp: [0, 0.15], earthR: [0.12, 0.55], space: [0.5, 0.8] },
            headline: "回到地球",
            caption: "回到嘉義。太陽往西邊落下，天空變成橘紅色。",
          },
          {
            kind: "move",
            dur: 10,
            cam: { ...IN, lookAz: look.dipperNE.lookAz - 12, lookAlt: 30, fov: 80 },
            state: { min: 1230, gnomon: 0, mascot: 0 },
            linear: ["min"],
            headline: "夜晚的北方",
            caption: "轉身面向北方，等天色暗下來……星星一顆一顆出現了。",
            mood: "night",
          },
          {
            kind: "predict",
            state: { lbPolaris: 1 },
            ask: {
              q: "面向北方看一整晚，星星會怎麼移動？",
              options: [
                { t: "繞著北極星逆時針轉", ok: true },
                { t: "繞著北極星順時針轉", why: "面向北方的時候，星星是逆時針轉的。" },
                { t: "星星都不會動", why: "地球在自轉，星星看起來會慢慢移動。" },
              ],
              because: "北極星幾乎不動，其他星星繞著它轉。",
            },
          },
          {
            kind: "reveal",
            dur: 13,
            cam: { ...IN, lookAz: 0, lookAlt: 26, fov: 92 },
            set: { trailFrom: 1230 },
            state: { min: 1710, trails: 1 },
            linear: ["min"],
            timing: { trails: [0, 0.08] },
            headline: "繞著北極星",
            caption: "因為地球自轉，星星看起來繞著北極星逆時針轉，一小時大約 15 度。",
          },
          {
            kind: "explore",
            state: { min: 1380 },
            control: { key: "min", min: 1230, max: 1710, step: 5, label: "拖拖看：時間", readout: readNight },
            caption: "北極星很接近北天極，幾乎不動。星座盤和天文軟體，也是這樣轉到想看的時間。",
          },
          {
            kind: "recap",
            recap: { title: "星星繞著北極星轉", points: ["面向北方，星星繞北極星逆時針轉", "一小時大約轉 15 度，一天轉一圈", "原因是地球自轉；北極星幾乎不動"] },
          },
        ],
      },
      {
        id: "polaris",
        title: "找北極星",
        recapTitle: "找北極星的兩個方法",
        concepts: ["利用北斗七星找北極星", "利用仙后座找北極星", "認識星座"],
        beats: [
          {
            kind: "move",
            dur: 8,
            cam: { ...IN, lookAz: look.dipperTop.lookAz, lookAlt: look.dipperTop.lookAlt, fov: 66 },
            state: { min: 1440, trails: 0, lnDipper: 1, lnUMa: 0.7, lbPointer: 1, lbPolaris: 1 },
            timing: { trails: [0, 0.2], lnDipper: [0.3, 0.7], lnUMa: [0.5, 0.9], lbPointer: [0.65, 1] },
            headline: "北斗七星",
            caption: "北斗七星是大熊座的一部分，看起來像一把有柄的勺子。",
            mood: "night",
          },
          {
            kind: "predict",
            ask: {
              q: "從天璇往天樞畫線，延長大約幾倍會找到北極星？",
              options: [
                { t: "大約 5 倍", ok: true },
                { t: "大約 2 倍", why: "2 倍還不夠遠，還沒到北極星。" },
                { t: "大約 10 倍", why: "10 倍太遠，已經超過北極星了。" },
              ],
              because: "斗口外側的兩顆星叫做指極星。",
            },
          },
          {
            kind: "reveal",
            dur: 10,
            state: { pointer: 1, lnUMi: 1 },
            timing: { pointer: [0.05, 0.65], lnUMi: [0.65, 0.95] },
            headline: "延長約 5 倍",
            caption: "從天璇往天樞延長約 5 倍，附近就是北極星。北極星屬於小熊座，並不是最亮的星。",
          },
          {
            kind: "move",
            dur: 12,
            cam: { ...IN, lookAz: look.cas.lookAz, lookAlt: look.cas.lookAlt, fov: 70 },
            state: { doy: 319, min: 1260, pointer: 0, lnDipper: 0.35, lnUMa: 0, lnUMi: 0.4, lnCas: 1, lbPointer: 0, lbCas: 1 },
            linear: ["doy", "min"],
            timing: { pointer: [0, 0.15], lbPointer: [0, 0.15], lnUMa: [0, 0.2], lnCas: [0.7, 0.95], lbCas: [0.8, 1] },
            headline: "仙后座",
            caption: "秋天和冬天的晚上，北斗七星很低、甚至在地平線下，可以改用仙后座。",
          },
          {
            kind: "reveal",
            dur: 8,
            cam: { ...IN, lookAz: look.casW.lookAz, lookAlt: look.casW.lookAlt, fov: 34 },
            state: { casA: 0.45, lbCas: 0 },
            timing: { lbCas: [0, 0.15], casA: [0.15, 0.85] },
            headline: "交點 A",
            caption: "把第 1、2 顆和第 4、5 顆星連起來，再延長，會交在 A 點。",
          },
          {
            kind: "move",
            dur: 9,
            cam: { ...IN, lookAz: look.casPol.lookAz, lookAlt: look.casPol.lookAlt, fov: 70 },
            state: { casA: 1 },
            timing: { casA: [0.12, 0.85] },
            headline: "延長約 5 倍",
            caption: "從 A 往第 3 顆星畫線，再延長約 5 倍，就找到北極星。",
          },
          {
            kind: "recap",
            recap: { title: "找北極星的兩個方法", points: ["北斗七星：從天璇往天樞延長約 5 倍", "仙后座：從 A 往第 3 顆星延長約 5 倍", "北斗七星屬於大熊座，北極星屬於小熊座"] },
          },
        ],
      },
      {
        id: "seasonsky",
        title: "四季的星空",
        recapTitle: "四季的代表星空",
        concepts: ["春季大三角", "夏季大三角", "秋季四邊形", "冬季大三角", "星星亮度與星等", "星座神話與科學"],
        beats: [
          {
            kind: "move",
            dur: 11,
            cam: { ...IN, lookAz: look.spring.lookAz, lookAlt: look.spring.lookAlt, fov: 84 },
            state: { doy: 465, min: 1260, casA: 0, lnCas: 0, lnDipper: 0, lnUMi: 0, lbCas: 0, lbPolaris: 0, lnSpring: 1, lbSpring: 1 },
            linear: ["doy", "min"],
            timing: { ...OFF(["casA", "lnCas", "lnDipper", "lnUMi", "lbCas", "lbPolaris"]), lnSpring: [0.75, 0.95], lbSpring: [0.85, 1] },
            headline: "春季大三角",
            caption: "每個季節的晚上，都有好認的亮星圖形。春季大三角：大角星、角宿一和五帝座一。",
            mood: "night",
          },
          {
            kind: "move",
            dur: 10,
            cam: { ...IN, lookAz: look.summer.lookAz, lookAlt: look.summer.lookAlt, fov: 84 },
            state: { doy: 571, min: 1200, lnSpring: 0, lbSpring: 0, lnSummer: 1, lbSummer: 1, milky: 1.25 },
            linear: ["doy", "min"],
            timing: { ...OFF(["lnSpring", "lbSpring"]), lnSummer: [0.75, 0.95], lbSummer: [0.85, 1] },
            headline: "夏季大三角",
            caption: "夏季大三角：織女一、河鼓二和天津四。牛郎織女是神話故事；它們每年夏天出現，是天文規律。",
          },
          {
            kind: "predict",
            ask: {
              q: "夏季大三角的三顆星，哪一顆看起來最亮？",
              options: [
                { t: "織女一", ok: true },
                { t: "河鼓二", why: "河鼓二大約 0.8 等，比織女一暗；星等數字越小越亮。" },
                { t: "天津四", why: "天津四大約 1.3 等，是三顆裡最暗的。" },
              ],
              because: "星等數字越小，看起來越亮。",
            },
          },
          {
            kind: "reveal",
            dur: 8,
            state: { lbMag: 1, starScale: 1.25 },
            timing: { lbMag: [0.08, 0.35], starScale: [0, 0.4] },
            headline: "星等",
            caption: "織女一約 0 等、河鼓二約 0.8 等、天津四約 1.3 等。數字越小越亮。",
          },
          {
            kind: "move",
            dur: 10,
            cam: { ...IN, lookAz: look.autumn.lookAz, lookAlt: look.autumn.lookAlt, fov: 84 },
            state: { doy: 628, lnSummer: 0, lbSummer: 0, lbMag: 0, starScale: 1, milky: 1, lnAutumn: 1, lbAutumn: 1 },
            linear: ["doy"],
            timing: { ...OFF(["lnSummer", "lbSummer", "lbMag"]), lnAutumn: [0.75, 0.95], lbAutumn: [0.85, 1] },
            headline: "秋季四邊形",
            caption: "秋季四邊形：室宿一、室宿二、壁宿一屬於飛馬座，壁宿二屬於仙女座。",
          },
          {
            kind: "move",
            dur: 10,
            cam: { ...IN, lookAz: look.winter.lookAz, lookAlt: look.winter.lookAlt, fov: 84 },
            state: { doy: 740, min: 1260, lnAutumn: 0, lbAutumn: 0, lnWinter: 1, lbWinter: 1, lbWinterMag: 1 },
            linear: ["doy", "min"],
            timing: { ...OFF(["lnAutumn", "lbAutumn"]), lnWinter: [0.75, 0.95], lbWinter: [0.85, 1], lbWinterMag: [0.9, 1] },
            headline: "冬季大三角",
            caption: "冬季大三角：天狼星、南河三和參宿四。天狼星約 −1.5 等，是夜空中最亮的恆星。",
          },
          {
            kind: "recap",
            recap: { title: "四季的代表星空", points: ["春：大角星、角宿一、五帝座一", "夏：織女一、河鼓二、天津四", "秋：室宿一、室宿二、壁宿一、壁宿二", "冬：天狼星、南河三、參宿四"] },
          },
        ],
      },
    ],
  };

  L.Film.world("sky", { create, data: ["SkyData"], sources: [SkyFilm] });
  L.Film.register(film);
  L.Sky = { sunPos, sunTimes, noonAlt, starMag, lst, starAt, aim, bearing, angle, casPoint, horMatrix, starEq, slerp, PLACE, R, NAMES, GROUPS, dateName, clockText };
})(typeof window !== "undefined" ? window : globalThis);
