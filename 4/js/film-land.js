// 電影課〈土地的利用與變遷〉（2026-12-10）：一座臺灣的立體地形模型，一鏡到底。
// 板塊擠壓、隆起和侵蝕 → 五種地形和短而急的河川 → 山地、丘陵、台地、盆地、平原的土地利用 → 四邊的海岸
// → 開發的問題 → 就地取材的房子 → 史前時代 → 大航海時代和清帝國的開墾、水圳。
// 輪廓是真的（js/land-data.js），山的高度是照山脈畫的示意（垂直放大），內容和 A–H 卷的表格一樣。
(function LandFilm(g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  if (!L.Film) return;
  const { D2R, clamp, lerp, smooth, rng } = L.Film.kit;

  // ---------- 座標：1 個單位 = 10 公里；高度垂直放大 ----------
  const LON0 = 120.95,
    LAT0 = 23.7;
  const KX = (111.32 * Math.cos(LAT0 * D2R)) / 10,
    KY = 110.57 / 10;
  const W = (lon, lat) => [(lon - LON0) * KX, (lat - LAT0) * KY];
  const ZS = 0.00075; // 公尺 → 世界的高度（約放大 7.5 倍）

  // 山脈：寬度（公里）、沿線的點（經度、緯度、高度公尺）
  const RANGES = [
    ["中央山脈", 20, [[121.72, 24.58, 1600], [121.4, 24.2, 3100], [121.15, 23.55, 3300], [120.98, 22.95, 2700], [120.86, 22.3, 1500], [120.82, 22.0, 500]]],
    ["雪山山脈", 13, [[121.82, 24.98, 600], [121.45, 24.62, 2600], [121.23, 24.38, 3700], [121.0, 24.08, 2200]]],
    ["玉山山脈", 9, [[121.02, 23.78, 2600], [120.96, 23.47, 3900], [120.9, 23.12, 2600]]],
    ["阿里山山脈", 11, [[120.92, 23.98, 1400], [120.78, 23.5, 2500], [120.66, 23.05, 1600]]],
    ["海岸山脈", 5, [[121.58, 23.98, 900], [121.42, 23.45, 1500], [121.2, 22.82, 900]]],
    ["西部丘陵", 16, [[121.45, 25.0, 450], [121.05, 24.55, 650], [120.78, 24.05, 550], [120.6, 23.3, 500], [120.5, 22.95, 380]]],
    ["大屯山", 7, [[121.48, 25.2, 900], [121.58, 25.17, 1000]]],
  ];
  const PLACES = {
    taipingshan: [121.53, 24.5],
    beipu: [121.06, 24.7],
    taoyuan: [121.2, 24.93],
    taipei: [121.52, 25.05],
    pingtung: [120.55, 22.66],
    qigu: [120.08, 23.15],
    yehliu: [121.69, 25.21],
    keelung: [121.74, 25.14],
    fengbin: [121.52, 23.62],
    kenting: [120.8, 21.95],
    lushan: [121.18, 24.03],
    subside: [120.24, 23.62],
    loveRiver: [120.29, 22.63],
    beach: [121.62, 25.27],
    wangan: [119.5, 23.37],
    wutai: [120.73, 22.75],
    changbin: [121.45, 23.32],
    beinan: [121.11, 22.79],
    shisanhang: [121.39, 25.16],
    tainan: [120.16, 23.0],
    changhua: [120.55, 23.98],
    fengshan: [120.36, 22.63],
  };
  const RIVERS = {
    淡水河: [[121.35, 24.62], [121.38, 24.83], [121.47, 24.98], [121.5, 25.06], [121.46, 25.12], [121.41, 25.17]],
    濁水溪: [[121.27, 24.08], [121.1, 23.9], [120.9, 23.83], [120.65, 23.82], [120.43, 23.84], [120.25, 23.83]],
    高屏溪: [[120.95, 23.35], [120.8, 23.05], [120.62, 22.82], [120.5, 22.6], [120.43, 22.48]],
    曾文溪: [[120.85, 23.38], [120.6, 23.22], [120.35, 23.1], [120.08, 23.04]],
    蘭陽溪: [[121.33, 24.42], [121.55, 24.62], [121.83, 24.72]],
    秀姑巒溪: [[121.27, 23.3], [121.36, 23.5], [121.5, 23.47]],
    卑南溪: [[121.02, 23.02], [121.12, 22.87], [121.18, 22.78]],
    大甲溪: [[121.27, 24.3], [120.95, 24.25], [120.73, 24.3], [120.55, 24.33]],
  };
  const CANALS = [
    ["八堡圳", "施世榜", "彰化平原", [[120.62, 23.85], [120.58, 23.93], [120.52, 24.0], [120.45, 24.05]]],
    ["瑠公圳", "郭錫瑠", "臺北盆地", [[121.56, 24.96], [121.55, 25.01], [121.52, 25.04], [121.5, 25.06]]],
    ["曹公圳", "曹謹", "鳳山地區", [[120.42, 22.7], [120.38, 22.66], [120.35, 22.62], [120.33, 22.58]]],
  ];
  const ERAS = [
    ["舊石器時代", "5 萬～5 千年前", "採集、漁撈、狩獵"],
    ["新石器時代", "3500～2000 年前", "開始種植作物"],
    ["金屬器時代", "2000～400 年前", "煉鐵，鐵製農具"],
    ["大航海時代", "17 世紀", "引進黃牛、開墾"],
    ["清帝國時期", "18～19 世紀", "興建水圳"],
  ];
  const LANDFORMS = [
    ["山地", "地勢很高，坡度很陡", [121.15, 23.75], 1.6],
    ["丘陵", "高低起伏，比山地低", [120.88, 24.45], 1.2],
    ["台地", "地勢較高，頂部平坦", [121.2, 24.93], 0.9],
    ["盆地", "四周較高，中間低平", [121.52, 25.05], 2.0],
    ["平原", "地勢低平，土地平坦", [120.27, 23.3], 1.0],
  ];

  // ---------- 地形 ----------
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax,
      dy = by - ay;
    const l2 = dx * dx + dy * dy || 1e-9;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2);
    return [Math.hypot(px - ax - t * dx, py - ay - t * dy), t];
  }
  // 沒有海岸修正的高度（公尺）
  function rawHeight(x, y) {
    let s3 = 0;
    for (const [, wkm, pts] of RANGES) {
      const w = wkm / 10;
      let best = 1e9,
        hh = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = W(pts[i][0], pts[i][1]),
          b = W(pts[i + 1][0], pts[i + 1][1]);
        const [d, t] = segDist(x, y, a[0], a[1], b[0], b[1]);
        if (d < best) {
          best = d;
          hh = lerp(pts[i][2], pts[i + 1][2], t);
        }
      }
      const c = hh * Math.exp(-((best / w) ** 2));
      s3 += c * c * c;
    }
    let h = Math.cbrt(s3);
    // 臺北盆地：四周高、中間低
    const tp = W(...PLACES.taipei);
    const dT = Math.hypot(x - tp[0], y - tp[1]);
    h *= 1 - 0.95 * Math.exp(-((dT / 1.1) ** 2));
    // 桃園台地：頂部平坦
    const ty = W(...PLACES.taoyuan);
    const dY = Math.hypot((x - ty[0]) / 1.4, y - ty[1]);
    const plateau = Math.exp(-((dY / 1.2) ** 4));
    h = lerp(h, 260, plateau * 0.85);
    // 小小的起伏
    h += Math.min(h, 900) * 0.06 * Math.sin(x * 2.7 + y * 1.3) * Math.sin(y * 2.1 - x * 0.7);
    return Math.max(0, h);
  }

  function create({ opts }) {
    let UI = 1;
    const fontFam = '"Studio Serif","Songti TC","Noto Serif TC","Noto Serif CJK TC","PMingLiU",serif';
    const D = L.LandData;
    const outline = D.outline.map(([lon, lat]) => W(lon, lat));
    const islands = D.islands.map((i) => ({ name: i.name, pts: i.pts.map(([lon, lat]) => W(lon, lat)) }));
    // 點在不在臺灣本島裡面、離海岸多遠
    function inside(x, y) {
      let c = false;
      for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
        const [xi, yi] = outline[i],
          [xj, yj] = outline[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    }
    function coastDist(x, y) {
      let best = 1e9;
      for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) best = Math.min(best, segDist(x, y, outline[j][0], outline[j][1], outline[i][0], outline[i][1])[0]);
      return best;
    }
    function heightAt(x, y) {
      if (!inside(x, y)) return 0;
      return rawHeight(x, y) * smooth(0, 0.7, coastDist(x, y));
    }
    // 網格（只留四個角都在島上的格子）
    const STEP = 0.33;
    const xs0 = -9.8,
      ys0 = -20.6;
    const NX = Math.ceil(20.8 / STEP),
      NY = Math.ceil(39 / STEP);
    const VX = new Float32Array((NX + 1) * (NY + 1)),
      VY = new Float32Array((NX + 1) * (NY + 1)),
      VH = new Float32Array((NX + 1) * (NY + 1));
    const IN = new Uint8Array((NX + 1) * (NY + 1));
    for (let j = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) {
        const k = j * (NX + 1) + i;
        const x = xs0 + i * STEP,
          y = ys0 + j * STEP;
        VX[k] = x;
        VY[k] = y;
        IN[k] = inside(x, y) ? 1 : 0;
        VH[k] = IN[k] ? heightAt(x, y) : 0;
      }
    const QUADS = [];
    const LIGHT = [-0.55, 0.45, 0.7];
    {
      const ln = Math.hypot(...LIGHT);
      for (let i = 0; i < 3; i++) LIGHT[i] /= ln;
    }
    const hyp = (h) => {
      const stops = [
        [0, [146, 186, 112]],
        [250, [174, 192, 116]],
        [800, [196, 178, 120]],
        [1600, [170, 136, 96]],
        [2600, [150, 128, 112]],
        [3500, [222, 216, 206]],
      ];
      for (let i = 1; i < stops.length; i++)
        if (h <= stops[i][0]) {
          const t = (h - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
          const a = stops[i - 1][1],
            b = stops[i][1];
          return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
        }
      return stops[stops.length - 1][1];
    };
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const a = j * (NX + 1) + i,
          b = a + 1,
          c = a + NX + 2,
          d = a + NX + 1;
        if (!(IN[a] && IN[b] && IN[c] && IN[d])) continue;
        // 法向量（照真的高度算陰影）
        const dzx = ((VH[b] + VH[c] - VH[a] - VH[d]) / 2) * ZS,
          dzy = ((VH[d] + VH[c] - VH[a] - VH[b]) / 2) * ZS;
        const n = [-dzx / STEP, -dzy / STEP, 1];
        const nl = Math.hypot(...n);
        const lam = (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / nl;
        const hAvg = (VH[a] + VH[b] + VH[c] + VH[d]) / 4;
        const col = hyp(hAvg);
        const sh = 0.7 + 0.42 * clamp(lam);
        QUADS.push({ v: [a, b, c, d], col: [col[0] * sh, col[1] * sh, col[2] * sh], h: hAvg });
      }
    const SX = new Float32Array(VX.length),
      SY = new Float32Array(VX.length),
      SZ = new Float32Array(VX.length);
    // 雨、垃圾、粒子
    const RAIN = [];
    {
      const r = rng("rain-land");
      for (let i = 0; i < 160; i++) {
        const lat = 22.4 + r() * 2.4,
          lon = 120.8 + r() * 0.7;
        RAIN.push({ p: W(lon, lat), ph: r(), sp: 0.8 + r() * 0.5 });
      }
    }
    const COLORS = new Map();
    const css = (c, a = 1) => {
      const key = ((Math.round(c[0]) & 255) << 16) | ((Math.round(c[1]) & 255) << 8) | (Math.round(c[2]) & 255);
      if (a === 1) {
        let s = COLORS.get(key);
        if (!s) {
          s = `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
          COLORS.set(key, s);
        }
        return s;
      }
      return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
    };
    const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    const SEA = [92, 150, 196],
      SEA_DEEP = [52, 98, 150];

    // ---------- 小工具 ----------
    function label(ctx, x, y, text, size, color, o = {}) {
      ctx.font = `${o.bold ? 700 : 500} ${Math.round(size)}px ${fontFam}`;
      ctx.textAlign = o.align || "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      if (o.halo !== false) {
        ctx.lineWidth = Math.max(2, size * 0.24);
        ctx.strokeStyle = o.halo || "rgba(255,252,244,.92)";
        ctx.strokeText(text, x, y);
      }
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    }
    function rrect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
    }
    function tag(ctx, x, y, text, size, o = {}) {
      ctx.font = `${o.bold === false ? 500 : 700} ${Math.round(size)}px ${fontFam}`;
      const tw = ctx.measureText(text).width;
      const pw = tw + size * 1.1,
        ph = size * 1.7;
      ctx.save();
      ctx.globalAlpha *= o.a === undefined ? 1 : o.a;
      ctx.fillStyle = o.bg || "#fffdf8";
      ctx.strokeStyle = o.line || "rgba(16,48,44,.25)";
      ctx.lineWidth = 1.2 * UI;
      rrect(ctx, x - pw / 2, y - ph / 2, pw, ph, size * 0.35);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = o.color || "#10302c";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x, y + size * 0.04);
      ctx.restore();
    }
    // 插在地圖上的牌子（細線連到地面）
    function pin(ctx, v, lonlat, text, a, o = {}) {
      if (a <= 0.01) return null;
      const [x, y] = W(lonlat[0], lonlat[1]);
      const z = heightAt(x, y) * ZS * (o.u === undefined ? 1 : o.u);
      const g0 = v.project([x, y, z]),
        g1 = v.project([x, y, z + (o.high || 1.1)]);
      if (!g0 || !g1) return null;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.strokeStyle = "rgba(16,48,44,.55)";
      ctx.lineWidth = 1.4 * UI;
      ctx.beginPath();
      ctx.moveTo(g0[0], g0[1]);
      ctx.lineTo(g1[0], g1[1]);
      ctx.stroke();
      ctx.fillStyle = o.dot || "#d2522e";
      ctx.beginPath();
      ctx.arc(g0[0], g0[1], 3.5 * UI, 0, 6.283);
      ctx.fill();
      ctx.restore();
      tag(ctx, g1[0], g1[1] - 10 * UI, text, (o.size || 16) * UI, { a, color: o.color, bg: o.bg });
      if (o.sub) label(ctx, g1[0], g1[1] + 14 * UI, o.sub, 13 * UI, `rgba(16,48,44,${a})`);
      return g0;
    }
    const K = (v, p) => v.focal / p[2];
    const ground = (lon, lat, u = 1, up = 0) => {
      const [x, y] = W(lon, lat);
      return [x, y, heightAt(x, y) * ZS * u + up];
    };
    function polyW(ctx, v, pts, z = 0.002) {
      const s = [];
      for (const [x, y] of pts) {
        const p = v.project([x, y, z]);
        if (!p) return false;
        s.push(p);
      }
      ctx.beginPath();
      s.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      return true;
    }
    function lineLL(ctx, v, ll, u, up, n = 6) {
      // 經緯度折線 → 貼在地形上的螢幕折線
      const pts = [];
      for (let i = 0; i < ll.length - 1; i++)
        for (let k = 0; k < n; k++) {
          const t = k / n;
          const lon = lerp(ll[i][0], ll[i + 1][0], t),
            lat = lerp(ll[i][1], ll[i + 1][1], t);
          const p = v.project(ground(lon, lat, u, up));
          if (p) pts.push(p);
        }
      const last = v.project(ground(ll[ll.length - 1][0], ll[ll.length - 1][1], u, up));
      if (last) pts.push(last);
      return pts;
    }
    function stroke(ctx, pts) {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke();
    }

    // ---------- 海、板塊、島 ----------
    function sea(ctx, v, st, info) {
      const { w, h } = info;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#e9e2d0");
      bg.addColorStop(1, "#d9cfb8");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      // 海面：一大片
      const R = 60;
      const c = [v.project([-R, -R, 0]), v.project([R, -R, 0]), v.project([R, R, 0]), v.project([-R, R, 0])];
      if (c.every(Boolean)) {
        const gr = ctx.createLinearGradient(0, Math.min(...c.map((p) => p[1])), 0, h);
        gr.addColorStop(0, css(SEA_DEEP));
        gr.addColorStop(1, css(SEA));
        ctx.fillStyle = gr;
        ctx.beginPath();
        c.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = css(SEA);
        ctx.fillRect(0, 0, w, h);
      }
      // 淡淡的波紋
      ctx.strokeStyle = "rgba(255,255,255,.12)";
      ctx.lineWidth = 1 * UI;
      for (let yy = -40; yy <= 40; yy += 4) {
        const a = v.project([-40, yy, 0]),
          b = v.project([40, yy, 0]);
        if (a && b) {
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
      }
    }
    const PLATE_LINE = [[124.2, 24.75], [122.6, 24.4], [121.62, 24.05], [121.36, 23.35], [121.13, 22.78], [120.96, 22.05], [120.75, 20.6]].map(([a, b]) => W(a, b));
    function plates(ctx, v, st, info) {
      const a = st.plates || 0;
      if (a < 0.01) return;
      const push = st.push || 0;
      const far = 45;
      ctx.save();
      ctx.globalAlpha *= a;
      // 歐亞板塊（西）、菲律賓海板塊（東）
      const westPoly = [[-far, -far], [-far, far], [PLATE_LINE[0][0], far], ...PLATE_LINE, [PLATE_LINE[PLATE_LINE.length - 1][0], -far]];
      const eastPoly = [[far, -far], [far, far], [PLATE_LINE[0][0], far], ...PLATE_LINE, [PLATE_LINE[PLATE_LINE.length - 1][0], -far]];
      if (polyW(ctx, v, westPoly, 0.003)) {
        ctx.fillStyle = "rgba(196,164,110,.30)";
        ctx.fill();
      }
      if (polyW(ctx, v, eastPoly, 0.003)) {
        ctx.fillStyle = "rgba(150,110,190,.30)";
        ctx.fill();
      }
      // 交界線
      const pts = PLATE_LINE.map(([x, y]) => v.project([x, y, 0.01])).filter(Boolean);
      ctx.strokeStyle = "rgba(173,59,26,.9)";
      ctx.lineWidth = 3 * UI;
      ctx.setLineDash([10 * UI, 7 * UI]);
      stroke(ctx, pts);
      ctx.setLineDash([]);
      // 箭頭：互相擠壓
      const arrow = (from, to, col) => {
        const off = (st.reduced ? 0 : Math.sin(info.t * 2) * 0.15) + push * 0.6;
        const fx = lerp(from[0], to[0], off * 0.5),
          fy = lerp(from[1], to[1], off * 0.5);
        const p = v.project([fx, fy, 0.05]),
          q = v.project([lerp(fx, to[0], 1), lerp(fy, to[1], 1), 0.05]);
        if (!p || !q) return;
        const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = 9 * UI;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(q[0] - Math.cos(ang) * 14 * UI, q[1] - Math.sin(ang) * 14 * UI);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(q[0], q[1]);
        ctx.lineTo(q[0] - Math.cos(ang - 0.5) * 26 * UI, q[1] - Math.sin(ang - 0.5) * 26 * UI);
        ctx.lineTo(q[0] - Math.cos(ang + 0.5) * 26 * UI, q[1] - Math.sin(ang + 0.5) * 26 * UI);
        ctx.closePath();
        ctx.fill();
      };
      arrow(W(123.6, 22.0), W(122.2, 23.0), "rgba(120,80,170,.95)");
      arrow(W(118.6, 24.3), W(119.9, 23.95), "rgba(150,110,60,.95)");
      const lw = v.project([...W(118.9, 22.6), 0.05]),
        le = v.project([...W(123.3, 23.3), 0.05]);
      if (lw) tag(ctx, lw[0], lw[1], "歐亞板塊", 18 * UI, { color: "#7a5a2a" });
      if (le) tag(ctx, le[0], le[1], "菲律賓海板塊", 18 * UI, { color: "#5a3a8a" });
      ctx.restore();
    }
    function island(ctx, v, st, info) {
      const u = st.uplift === undefined ? 1 : st.uplift;
      const landT = smooth(0.08, 0.45, u);
      // 淺海的光暈
      if (polyW(ctx, v, outline, 0.001)) {
        ctx.strokeStyle = `rgba(190,230,240,${0.55 * landT})`;
        ctx.lineWidth = 10 * UI;
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.fillStyle = css(mix(mix(SEA, [70, 120, 150], 0.4), [146, 186, 112], landT));
        ctx.fill();
      }
      for (const isl of islands)
        if (polyW(ctx, v, isl.pts, 0.002)) {
          ctx.fillStyle = css(mix(SEA, isl.name === "外傘頂洲" ? [226, 210, 160] : [150, 186, 116], landT));
          ctx.fill();
        }
      // 網格：投影所有點
      const zs = ZS * u;
      for (let k = 0; k < VX.length; k++) {
        if (!IN[k]) continue;
        const p = v.project([VX[k], VY[k], VH[k] * zs]);
        if (p) {
          SX[k] = p[0];
          SY[k] = p[1];
          SZ[k] = p[2];
        } else SZ[k] = -1;
      }
      const list = [];
      for (const q of QUADS) {
        const [a, b, c, d] = q.v;
        if (SZ[a] < 0 || SZ[b] < 0 || SZ[c] < 0 || SZ[d] < 0) continue;
        q.d = SZ[a] + SZ[b] + SZ[c] + SZ[d];
        list.push(q);
      }
      list.sort((p, q) => q.d - p.d);
      const under = 1 - landT;
      for (const q of list) {
        const [a, b, c, d] = q.v;
        const col = under > 0.01 ? mix(q.col, [70, 120, 150], under * 0.8) : q.col;
        const s = css(col);
        ctx.fillStyle = s;
        ctx.strokeStyle = s;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(SX[a], SY[a]);
        ctx.lineTo(SX[b], SY[b]);
        ctx.lineTo(SX[c], SY[c]);
        ctx.lineTo(SX[d], SY[d]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // 海岸線
      const cs = outline.map(([x, y]) => v.project([x, y, 0.004])).filter(Boolean);
      if (cs.length > 3) {
        ctx.strokeStyle = `rgba(40,70,60,${0.45 * landT})`;
        ctx.lineWidth = 1.3 * UI;
        ctx.beginPath();
        cs.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.stroke();
      }
    }
    function rivers(ctx, v, st, info) {
      const a = st.rivers || 0;
      if (a < 0.01) return;
      const u = st.uplift === undefined ? 1 : st.uplift;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const [name, ll] of Object.entries(RIVERS)) {
        const pts = lineLL(ctx, v, ll, u, 0.03, 8);
        if (pts.length < 2) continue;
        // 畫到多長（a 從 0 到 1，河從上游流到下游）
        const n = Math.max(2, Math.round(pts.length * clamp(a * 1.05)));
        const sub = pts.slice(0, n);
        ctx.strokeStyle = "rgba(60,130,210,.95)";
        ctx.lineWidth = (name === "濁水溪" ? 3.4 : 2.6) * UI;
        stroke(ctx, sub);
        if (!info.reduced && a > 0.95) {
          ctx.strokeStyle = "rgba(220,240,255,.85)";
          ctx.lineWidth = 1.4 * UI;
          ctx.setLineDash([4 * UI, 12 * UI]);
          ctx.lineDashOffset = -info.t * 30 * UI;
          stroke(ctx, sub);
          ctx.setLineDash([]);
        }
        if ((st.riverNames || 0) > 0.01) {
          const mid = pts[Math.floor(pts.length * 0.55)];
          if (mid) label(ctx, mid[0] + 8 * UI, mid[1] - 10 * UI, name, 14 * UI, `rgba(30,80,150,${st.riverNames})`, { bold: true, align: "left" });
        }
      }
      ctx.restore();
    }
    // 下雨（侵蝕）
    function rain(ctx, v, st, info) {
      const a = st.rain || 0;
      if (a < 0.01 || info.reduced) return;
      ctx.save();
      ctx.strokeStyle = `rgba(70,130,200,${0.6 * a})`;
      ctx.lineWidth = 1.4 * UI;
      for (const d of RAIN) {
        const ph = (info.t * d.sp + d.ph) % 1;
        const hz = heightAt(d.p[0], d.p[1]) * ZS;
        const z = lerp(hz + 3.2, hz, ph);
        const p = v.project([d.p[0], d.p[1], z]),
          q = v.project([d.p[0], d.p[1], z - 0.25]);
        if (p && q) {
          ctx.beginPath();
          ctx.moveTo(p[0], p[1]);
          ctx.lineTo(q[0], q[1]);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // ---------- 地圖上的小東西 ----------
    function icon(ctx, v, ll, size, fn, a = 1, up = 0) {
      if (a <= 0.01) return null;
      const p = v.project(ground(ll[0], ll[1], 1, up));
      if (!p) return null;
      const s = size * K(v, p);
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.translate(p[0], p[1]);
      fn(ctx, s);
      ctx.restore();
      return p;
    }
    const tree = (ctx, s, col = "#3f7a4e") => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.4, 0);
      ctx.lineTo(-s * 0.4, 0);
      ctx.closePath();
      ctx.fill();
    };
    function forestIcons(ctx, v, st) {
      const a = st.forest || 0;
      if (a < 0.01) return;
      const r = rng("forest-land");
      const park = st.park || 0;
      for (let i = 0; i < 18; i++) {
        const ll = [PLACES.taipingshan[0] + (r() - 0.5) * 0.18, PLACES.taipingshan[1] + (r() - 0.5) * 0.14];
        const cut = (1 - park) * (i % 3 === 0 ? 1 : 0);
        icon(ctx, v, ll, 0.12, (c, s) => {
          if (cut > 0.5) {
            c.fillStyle = "#8a6440";
            c.fillRect(-s * 0.12, -s * 0.2, s * 0.24, s * 0.2);
          } else tree(c, s, park > 0.5 ? "#2f7a4a" : "#4a7a50");
        }, a);
      }
      if (park > 0.3) {
        // 遊客步道
        icon(ctx, v, PLACES.taipingshan, 0.3, (c, s) => {
          c.strokeStyle = "rgba(255,240,200,.95)";
          c.lineWidth = Math.max(2, s * 0.06);
          c.setLineDash([s * 0.12, s * 0.08]);
          c.beginPath();
          c.moveTo(-s, s * 0.2);
          c.quadraticCurveTo(0, -s * 0.4, s, s * 0.1);
          c.stroke();
          c.setLineDash([]);
        }, a * smooth(0.3, 0.7, park), 0.02);
      }
    }
    function teaIcons(ctx, v, st) {
      const a = st.tea || 0;
      if (a < 0.01) return;
      icon(ctx, v, PLACES.beipu, 0.42, (c, s) => {
        for (let i = 0; i < 5; i++) {
          c.strokeStyle = i % 2 ? "#5f9a50" : "#4c8a44";
          c.lineWidth = Math.max(2, s * 0.09);
          c.beginPath();
          c.ellipse(0, -i * s * 0.12, s * (0.9 - i * 0.14), s * (0.32 - i * 0.04), 0, Math.PI * 1.05, Math.PI * 1.95);
          c.stroke();
        }
      }, a, 0.02);
    }
    function pondIcons(ctx, v, st) {
      const a = st.ponds || 0;
      if (a < 0.01) return;
      const r = rng("ponds");
      const fill = st.pondFill || 0;
      for (let i = 0; i < 26; i++) {
        const ll = [PLACES.taoyuan[0] + (r() - 0.5) * 0.3, PLACES.taoyuan[1] + (r() - 0.5) * 0.16];
        const show = smooth(i / 26, i / 26 + 0.2, a);
        const filled = i % 3 === 0 ? fill : 0; // 後來部分填平
        icon(ctx, v, ll, 0.05 + r() * 0.03, (c, s) => {
          c.fillStyle = filled > 0.5 ? "#9a9488" : "#5aa0d8";
          c.beginPath();
          c.ellipse(0, 0, s, s * 0.6, 0.3, 0, 6.283);
          c.fill();
          c.strokeStyle = "rgba(255,255,255,.7)";
          c.lineWidth = 1;
          c.stroke();
        }, show, 0.01);
      }
    }
    function cityIcons(ctx, v, st, info) {
      const a = st.city || 0;
      if (a < 0.01) return;
      const r = rng("city");
      const items = [];
      for (let i = 0; i < 30; i++) {
        const ll = [PLACES.taipei[0] + (r() - 0.5) * 0.12, PLACES.taipei[1] + (r() - 0.5) * 0.09];
        const hh = 0.12 + r() * 0.5;
        items.push([ll, hh, r()]);
      }
      items.sort((p, q) => q[0][1] - p[0][1]);
      for (const [ll, hh, ph] of items) {
        const grow = smooth(ph * 0.6, ph * 0.6 + 0.4, a);
        icon(ctx, v, ll, 0.07, (c, s) => {
          const H = hh * grow * s * 6;
          c.fillStyle = "#cfc8bd";
          c.fillRect(-s * 0.5, -H, s, H);
          c.fillStyle = "#b0a89c";
          c.fillRect(s * 0.15, -H, s * 0.35, H);
          c.fillStyle = "rgba(255,240,170,.8)";
          for (let k = 1; k < 5; k++) if (k * s * 0.9 < H) c.fillRect(-s * 0.3, -k * s * 0.9, s * 0.2, s * 0.25);
        }, 1, 0.01);
      }
      // 淡水河上的船
      const boat = st.boats || 0;
      if (boat > 0.01) {
        const pts = RIVERS.淡水河;
        const ph = info.reduced ? 0.5 : (info.t * 0.05) % 1;
        const seg = Math.min(pts.length - 2, Math.floor(ph * (pts.length - 1)) + 2);
        const ll = [lerp(pts[seg][0], pts[seg + 1] ? pts[seg + 1][0] : pts[seg][0], 0.5), lerp(pts[seg][1], pts[seg + 1] ? pts[seg + 1][1] : pts[seg][1], 0.5)];
        icon(ctx, v, ll, 0.12, (c, s) => {
          c.fillStyle = "#7a5636";
          c.beginPath();
          c.moveTo(-s, 0);
          c.lineTo(s, 0);
          c.lineTo(s * 0.6, s * 0.35);
          c.lineTo(-s * 0.6, s * 0.35);
          c.closePath();
          c.fill();
          c.fillStyle = "#fffdf6";
          c.beginPath();
          c.moveTo(0, -s * 1.2);
          c.lineTo(s * 0.7, -s * 0.1);
          c.lineTo(0, -s * 0.1);
          c.closePath();
          c.fill();
        }, boat, 0.04);
      }
    }
    function farmIcons(ctx, v, st) {
      const a = st.farm || 0;
      if (a < 0.01) return;
      const fruit = st.fruit || 0;
      const r = rng("farm");
      for (let i = 0; i < 22; i++) {
        const ll = [PLACES.pingtung[0] + (r() - 0.5) * 0.2, PLACES.pingtung[1] + (r() - 0.5) * 0.24];
        icon(ctx, v, ll, 0.15, (c, s) => {
          if (fruit < 0.5) {
            // 甘蔗田
            c.strokeStyle = "#6a9a40";
            c.lineWidth = Math.max(1.5, s * 0.12);
            for (let k = -2; k <= 2; k++) {
              c.beginPath();
              c.moveTo(k * s * 0.25, 0);
              c.lineTo(k * s * 0.25 + s * 0.08, -s * 1.1);
              c.stroke();
            }
          } else {
            // 蓮霧樹
            c.fillStyle = "#3f7a4e";
            c.beginPath();
            c.arc(0, -s * 0.7, s * 0.55, 0, 6.283);
            c.fill();
            c.fillStyle = "#d8443a";
            for (let k = 0; k < 4; k++) {
              c.beginPath();
              c.arc(Math.cos(k * 1.7) * s * 0.3, -s * 0.7 + Math.sin(k * 1.7) * s * 0.3, s * 0.12, 0, 6.283);
              c.fill();
            }
          }
        }, a, 0.01);
      }
    }
    function westCoast(ctx, v, st, info) {
      const a = st.lagoon || 0;
      if (a < 0.01) return;
      // 沙洲（長條）和潟湖（沙洲和海岸之間）
      const sand = [[120.02, 23.32], [120.0, 23.22], [119.99, 23.12], [120.02, 23.02]];
      const ptsS = sand.map(([lon, lat]) => v.project([...W(lon, lat), 0.004])).filter(Boolean);
      const grow = smooth(0, 1, a);
      if (ptsS.length > 1) {
        ctx.save();
        ctx.strokeStyle = `rgba(232,214,160,${grow})`;
        ctx.lineWidth = 9 * UI;
        ctx.lineCap = "round";
        const n = Math.max(2, Math.round(ptsS.length * grow));
        stroke(ctx, ptsS.slice(0, n));
        ctx.restore();
        if (grow > 0.6) {
          const lag = [[120.025, 23.31], [120.07, 23.3], [120.085, 23.2], [120.075, 23.07], [120.035, 23.03], [120.01, 23.13]].map(([lon, lat]) => W(lon, lat));
          if (polyW(ctx, v, lag, 0.003)) {
            ctx.fillStyle = `rgba(160,214,226,${smooth(0.6, 1, grow) * 0.85})`;
            ctx.fill();
          }
          const lb = v.project([...W(120.05, 23.17), 0.01]);
          if (lb && grow > 0.85) label(ctx, lb[0], lb[1], "潟湖", 14 * UI, `rgba(30,80,150,${smooth(0.85, 1, grow)})`, { bold: true });
          const sb = v.project([...W(119.985, 23.17), 0.01]);
          if (sb && grow > 0.85) label(ctx, sb[0] - 8 * UI, sb[1], "沙洲", 14 * UI, `rgba(120,90,40,${smooth(0.85, 1, grow)})`, { bold: true, align: "right" });
        }
      }
      // 河川帶來的泥沙（小點從河口往外）
      if ((st.sediment || 0) > 0.01 && !info.reduced) {
        const mouth = v.project([...W(120.08, 23.04), 0.01]);
        if (mouth) {
          for (let i = 0; i < 18; i++) {
            const ph = (info.t * 0.4 + i / 18) % 1;
            const ang = -2.6 + (i % 5) * 0.25;
            ctx.fillStyle = `rgba(190,150,90,${(1 - ph) * st.sediment})`;
            ctx.beginPath();
            ctx.arc(mouth[0] + Math.cos(ang) * ph * 40 * UI, mouth[1] + Math.sin(ang) * ph * 30 * UI, 2.6 * UI, 0, 6.283);
            ctx.fill();
          }
        }
      }
      const use = st.saltpan || 0;
      if (use > 0.01) {
        // 鹽田（白色的格子）和牡蠣棚
        icon(ctx, v, [120.12, 23.12], 0.25, (c, s) => {
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++) {
              c.fillStyle = (i + j) % 2 ? "#f4f2ea" : "#e3e0d6";
              c.fillRect(-s + i * s * 0.66, -s * 0.3 + j * s * 0.22, s * 0.6, s * 0.18);
            }
        }, use, 0.005);
        icon(ctx, v, [120.05, 23.2], 0.22, (c, s) => {
          c.strokeStyle = "#7a6a52";
          c.lineWidth = Math.max(1, s * 0.05);
          for (let i = -2; i <= 2; i++) {
            c.beginPath();
            c.moveTo(i * s * 0.3, -s * 0.3);
            c.lineTo(i * s * 0.3, s * 0.3);
            c.stroke();
          }
        }, use, 0.005);
      }
    }
    function northCoast(ctx, v, st) {
      const a = st.harbor || 0;
      if (a < 0.01) return;
      // 港口裡的船
      for (let i = 0; i < 3; i++)
        icon(ctx, v, [PLACES.keelung[0] + 0.02 * i, PLACES.keelung[1] + 0.03], 0.1, (c, s) => {
          c.fillStyle = "#e8e2d4";
          c.beginPath();
          c.moveTo(-s, 0);
          c.lineTo(s, 0);
          c.lineTo(s * 0.7, s * 0.3);
          c.lineTo(-s * 0.7, s * 0.3);
          c.closePath();
          c.fill();
          c.fillStyle = "#b8473a";
          c.fillRect(-s * 0.3, -s * 0.5, s * 0.5, s * 0.5);
        }, a, 0.02);
      // 野柳的女王頭（示意）
      icon(ctx, v, PLACES.yehliu, 0.22, (c, s) => {
        c.fillStyle = "#c8a878";
        c.beginPath();
        c.moveTo(-s * 0.15, 0);
        c.lineTo(-s * 0.1, -s * 0.6);
        c.quadraticCurveTo(-s * 0.4, -s * 0.9, 0, -s * 1.15);
        c.quadraticCurveTo(s * 0.45, -s * 0.9, s * 0.12, -s * 0.6);
        c.lineTo(s * 0.18, 0);
        c.closePath();
        c.fill();
      }, a, 0.02);
    }
    function eastCoast(ctx, v, st) {
      const a = st.cliff || 0;
      if (a < 0.01) return;
      // 沿著海岸的公路和鐵路（蘇澳到花蓮）
      const road = [[121.86, 24.6], [121.82, 24.45], [121.74, 24.3], [121.68, 24.15], [121.61, 23.99]];
      const pts = lineLL(ctx, v, road, 1, 0.04, 6);
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.strokeStyle = "#5a4a3a";
      ctx.lineWidth = 3 * UI;
      ctx.setLineDash([8 * UI, 5 * UI]);
      stroke(ctx, pts);
      ctx.setLineDash([]);
      ctx.restore();
      // 坡地上的梯田
      icon(ctx, v, PLACES.fengbin, 0.32, (c, s) => {
        for (let i = 0; i < 4; i++) {
          c.strokeStyle = i % 2 ? "#a8c86a" : "#88b25a";
          c.lineWidth = Math.max(2, s * 0.1);
          c.beginPath();
          c.moveTo(-s * 0.8 + i * s * 0.1, -i * s * 0.18);
          c.lineTo(s * 0.5 - i * s * 0.05, -i * s * 0.18 - s * 0.05);
          c.stroke();
        }
      }, a, 0.02);
    }
    function coral(ctx, v, st, info) {
      const a = st.coral || 0;
      if (a < 0.01) return;
      const r = rng("coral");
      const center = W(120.8, 21.93);
      for (let i = 0; i < 46; i++) {
        const ang = r() * 6.283;
        const rr = 0.35 + r() * 0.4;
        const p = v.project([center[0] + Math.cos(ang) * rr * 1.3, center[1] + Math.sin(ang) * rr - 0.15, 0.006]);
        if (!p || inside(center[0] + Math.cos(ang) * rr * 1.3, center[1] + Math.sin(ang) * rr - 0.15)) continue;
        const show = smooth(i / 46, i / 46 + 0.3, a);
        const s = (0.04 + r() * 0.05) * K(v, p);
        ctx.fillStyle = [`rgba(255,140,120,${show})`, `rgba(250,190,90,${show})`, `rgba(220,110,160,${show})`][i % 3];
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const aa = (k / 6) * 6.283;
          const R = s * (k % 2 ? 0.55 : 1);
          if (k) ctx.lineTo(p[0] + Math.cos(aa) * R, p[1] + Math.sin(aa) * R * 0.6);
          else ctx.moveTo(p[0] + R, p[1]);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
    // 山坡地開發和土石流
    function slope(ctx, v, st, info) {
      const a = st.slope || 0;
      if (a < 0.01) return;
      const r = rng("slope");
      for (let i = 0; i < 9; i++) {
        const ll = [PLACES.lushan[0] + (r() - 0.5) * 0.06, PLACES.lushan[1] + (r() - 0.5) * 0.05];
        icon(ctx, v, ll, 0.06, (c, s) => {
          c.fillStyle = "#e6dccb";
          c.fillRect(-s * 0.6, -s, s * 1.2, s);
          c.fillStyle = "#b8473a";
          c.beginPath();
          c.moveTo(-s * 0.75, -s);
          c.lineTo(0, -s * 1.6);
          c.lineTo(s * 0.75, -s);
          c.closePath();
          c.fill();
        }, a, 0.01);
      }
      const slide = st.slide || 0;
      if (slide > 0.01) {
        const top = v.project(ground(PLACES.lushan[0] + 0.05, PLACES.lushan[1] + 0.06, 1, 0.02)),
          bot = v.project(ground(PLACES.lushan[0] - 0.02, PLACES.lushan[1] - 0.05, 1, 0.02));
        if (top && bot) {
          const gr = ctx.createLinearGradient(top[0], top[1], bot[0], bot[1]);
          gr.addColorStop(0, "rgba(120,80,40,.95)");
          gr.addColorStop(1, "rgba(150,110,60,.75)");
          ctx.strokeStyle = gr;
          ctx.lineWidth = lerp(4, 22, slide) * UI;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(top[0], top[1]);
          ctx.lineTo(lerp(top[0], bot[0], slide), lerp(top[1], bot[1], slide));
          ctx.stroke();
        }
      }
    }
    function cleanRiver(ctx, v, st) {
      const a = st.loveRiver || 0;
      if (a < 0.01) return;
      const clean = st.clean || 0;
      const ll = [[120.32, 22.68], [120.3, 22.65], [120.29, 22.62], [120.28, 22.61]];
      const pts = lineLL(ctx, v, ll, 1, 0.02, 6);
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.strokeStyle = clean > 0.5 ? `rgba(70,150,220,${clean})` : `rgba(110,90,60,${1 - clean})`;
      ctx.lineWidth = 6 * UI;
      ctx.lineCap = "round";
      stroke(ctx, pts);
      ctx.restore();
    }
    function trash(ctx, v, st, info) {
      const a = st.trash || 0;
      if (a < 0.01) return;
      const clean = st.cleanup || 0;
      const r = rng("trash");
      for (let i = 0; i < 26; i++) {
        const ll = [PLACES.beach[0] + (r() - 0.5) * 0.2, PLACES.beach[1] + (r() - 0.5) * 0.04];
        const gone = smooth(i / 26, i / 26 + 0.15, clean);
        icon(ctx, v, ll, 0.04, (c, s) => {
          c.fillStyle = ["#e8e2d4", "#6aa0d8", "#d8443a", "#f0c040"][i % 4];
          c.fillRect(-s * 0.5, -s * 0.5, s, s * 0.6);
        }, a * (1 - gone), 0.005);
      }
    }
    // 澎湖花宅、魯凱族石板屋
    function houses(ctx, v, st) {
      const pa = st.penghu || 0;
      if (pa > 0.01)
        for (let i = 0; i < 6; i++)
          icon(ctx, v, [PLACES.wangan[0] + (i % 3) * 0.015 - 0.015, PLACES.wangan[1] + Math.floor(i / 3) * 0.012], 0.06, (c, s) => {
            c.fillStyle = "#d8cdb8";
            c.fillRect(-s, -s * 0.9, s * 2, s * 0.9);
            c.fillStyle = "#8a8072";
            c.fillRect(-s * 0.3, -s * 0.5, s * 0.6, s * 0.5);
            c.fillStyle = "#b8a890";
            c.beginPath();
            c.moveTo(-s * 1.1, -s * 0.9);
            c.lineTo(0, -s * 1.5);
            c.lineTo(s * 1.1, -s * 0.9);
            c.closePath();
            c.fill();
          }, pa, 0.003);
      const ru = st.rukai || 0;
      if (ru > 0.01)
        for (let i = 0; i < 4; i++)
          icon(ctx, v, [PLACES.wutai[0] + (i % 2) * 0.02, PLACES.wutai[1] + Math.floor(i / 2) * 0.015], 0.07, (c, s) => {
            c.fillStyle = "#6e6a66";
            c.fillRect(-s, -s * 0.8, s * 2, s * 0.8);
            c.strokeStyle = "#4e4a46";
            c.lineWidth = 1;
            for (let k = 1; k < 4; k++) {
              c.beginPath();
              c.moveTo(-s, -s * 0.2 * k);
              c.lineTo(s, -s * 0.2 * k);
              c.stroke();
            }
            c.fillStyle = "#5a5652";
            c.beginPath();
            c.moveTo(-s * 1.15, -s * 0.8);
            c.lineTo(0, -s * 1.25);
            c.lineTo(s * 1.15, -s * 0.8);
            c.closePath();
            c.fill();
          }, ru, 0.01);
    }
    // 史前遺址和大航海時代
    function sites(ctx, v, st) {
      pin(ctx, v, PLACES.changbin, "長濱遺址", st.siteA || 0, { sub: "舊石器時代", dot: "#7a5a2a" });
      pin(ctx, v, PLACES.beinan, "卑南遺址", st.siteB || 0, { sub: "新石器時代", dot: "#3a8174" });
      pin(ctx, v, PLACES.shisanhang, "十三行遺址", st.siteC || 0, { sub: "金屬器時代", dot: "#5a62b0" });
      const ship = st.ship || 0;
      if (ship > 0.01) {
        icon(ctx, v, [PLACES.tainan[0] - 0.12, PLACES.tainan[1] + 0.02], 0.22, (c, s) => {
          c.fillStyle = "#6a4a2a";
          c.beginPath();
          c.moveTo(-s, 0);
          c.lineTo(s, 0);
          c.lineTo(s * 0.7, s * 0.35);
          c.lineTo(-s * 0.7, s * 0.35);
          c.closePath();
          c.fill();
          c.fillStyle = "#fbf6e8";
          c.fillRect(-s * 0.55, -s * 1.1, s * 0.45, s * 0.9);
          c.fillRect(s * 0.05, -s * 1.3, s * 0.5, s * 1.1);
          c.fillStyle = "#d2522e";
          c.fillRect(s * 0.05, -s * 1.45, s * 0.25, s * 0.15);
        }, ship, 0.02);
        icon(ctx, v, [PLACES.tainan[0] + 0.12, PLACES.tainan[1] + 0.05], 0.12, (c, s) => {
          // 黃牛
          c.fillStyle = "#b8864a";
          c.fillRect(-s * 0.7, -s * 0.6, s * 1.3, s * 0.45);
          c.fillRect(s * 0.5, -s * 0.8, s * 0.35, s * 0.3);
          c.fillRect(-s * 0.6, -s * 0.15, s * 0.12, s * 0.3);
          c.fillRect(s * 0.35, -s * 0.15, s * 0.12, s * 0.3);
        }, ship, 0.02);
      }
    }
    function canals(ctx, v, st) {
      const a = st.canals || 0;
      if (a < 0.01) return;
      CANALS.forEach(([name, who, area, ll], i) => {
        const show = smooth(i / 3, i / 3 + 0.3, a);
        if (show < 0.01) return;
        const pts = lineLL(ctx, v, ll, 1, 0.03, 6);
        ctx.save();
        ctx.globalAlpha *= show;
        ctx.strokeStyle = "#2f7fd0";
        ctx.lineWidth = 4 * UI;
        ctx.lineCap = "round";
        const n = Math.max(2, Math.round(pts.length * clamp(show * 1.2)));
        stroke(ctx, pts.slice(0, n));
        ctx.restore();
        pin(ctx, v, ll[ll.length - 1], `${name}（${who}）`, show, { sub: area, dot: "#2f7fd0", high: 0.9 });
      });
    }

    // ---------- 貼在畫面上的說明 ----------
    function landformLabels(ctx, v, st) {
      const a = st.landforms || 0;
      if (a < 0.01) return;
      LANDFORMS.forEach(([name, look, ll, high], i) => {
        const show = smooth(i / 5, i / 5 + 0.3, a);
        pin(ctx, v, ll, name, show, { sub: look, size: 18, high });
      });
    }
    function placeLabels(ctx, v, st) {
      pin(ctx, v, PLACES.taipingshan, "宜蘭太平山", st.lbTaiping || 0, { sub: "山地" });
      pin(ctx, v, PLACES.beipu, "新竹北埔", st.lbBeipu || 0, { sub: "丘陵" });
      pin(ctx, v, PLACES.taoyuan, "桃園台地", st.lbTaoyuan || 0, { sub: "台地" });
      pin(ctx, v, PLACES.taipei, "臺北盆地", st.lbTaipei || 0, { sub: "盆地" });
      pin(ctx, v, PLACES.pingtung, "屏東平原", st.lbPingtung || 0, { sub: "平原" });
      pin(ctx, v, PLACES.qigu, "臺南七股", st.lbQigu || 0, { sub: "西部海岸" });
      pin(ctx, v, PLACES.yehliu, "新北野柳", st.lbYehliu || 0, { sub: "北部海岸" });
      pin(ctx, v, PLACES.fengbin, "花蓮豐濱", st.lbFengbin || 0, { sub: "東部海岸" });
      pin(ctx, v, PLACES.kenting, "屏東墾丁", st.lbKenting || 0, { sub: "南部海岸" });
      pin(ctx, v, PLACES.lushan, "南投廬山", st.lbLushan || 0, { sub: "山坡地" });
      pin(ctx, v, PLACES.subside, "西南沿海", st.lbSubside || 0, { sub: "地層下陷" });
      pin(ctx, v, PLACES.loveRiver, "高雄愛河", st.lbLove || 0, { sub: "河川整治" });
      pin(ctx, v, PLACES.beach, "淨灘", st.lbBeach || 0, { sub: "保護海岸" });
      pin(ctx, v, PLACES.wangan, "澎湖望安花宅", st.lbWangan || 0, { sub: "珊瑚礁岩、玄武岩" });
      pin(ctx, v, PLACES.wutai, "屏東霧臺", st.lbWutai || 0, { sub: "魯凱族石板屋" });
      pin(ctx, v, PLACES.tainan, "臺南", st.lbTainan || 0, { sub: "17 世紀：荷蘭人、鄭成功" });
    }
    function panel(ctx, x, y, w, h) {
      ctx.fillStyle = "rgba(255,253,248,.95)";
      ctx.strokeStyle = "rgba(16,48,44,.2)";
      ctx.lineWidth = 1.2 * UI;
      rrect(ctx, x, y, w, h, 10 * UI);
      ctx.fill();
      ctx.stroke();
    }
    // 隆起和侵蝕的天平
    function meter(ctx, st, info, v) {
      const a = st.meter || 0;
      if (a < 0.01) return;
      const { w, h } = info;
      const pw = 230 * UI,
        ph = 150 * UI,
        x0 = Math.max(20 * UI, v.cx - w * 0.5 + 30 * UI),
        y0 = h * 0.28;
      ctx.save();
      ctx.globalAlpha *= a;
      panel(ctx, x0, y0, pw, ph);
      const t = info.reduced ? 0 : Math.sin(info.t * 1.6) * 6 * UI;
      const up = (cx, col, text, dir) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        const yy = y0 + ph * 0.52 + (dir > 0 ? -t : t);
        ctx.moveTo(cx, yy - dir * 34 * UI);
        ctx.lineTo(cx + 18 * UI, yy - dir * 8 * UI);
        ctx.lineTo(cx + 7 * UI, yy - dir * 8 * UI);
        ctx.lineTo(cx + 7 * UI, yy + dir * 28 * UI);
        ctx.lineTo(cx - 7 * UI, yy + dir * 28 * UI);
        ctx.lineTo(cx - 7 * UI, yy - dir * 8 * UI);
        ctx.lineTo(cx - 18 * UI, yy - dir * 8 * UI);
        ctx.closePath();
        ctx.fill();
        label(ctx, cx, y0 + ph - 20 * UI, text, 17 * UI, col, { bold: true, halo: false });
      };
      up(x0 + pw * 0.28, "#d2522e", "隆起", 1);
      up(x0 + pw * 0.72, "#3f78b8", "侵蝕", -1);
      label(ctx, x0 + pw / 2, y0 + 18 * UI, "兩種作用同時進行", 15 * UI, "#10302c", { bold: true, halo: false });
      ctx.restore();
    }
    // 河川的剖面：臺灣的河 vs 大陸上的長河
    function profile(ctx, st, info, v) {
      const a = st.profile || 0;
      if (a < 0.01) return;
      const { w, h } = info;
      const pw = Math.min(w * 0.38, 440 * UI),
        ph = 190 * UI,
        x0 = Math.max(20 * UI, v.cx - w * 0.5 + 24 * UI),
        y0 = h * 0.24;
      ctx.save();
      ctx.globalAlpha *= a;
      panel(ctx, x0, y0, pw, ph);
      const gx = x0 + 24 * UI,
        gy = y0 + 40 * UI,
        gw = pw - 48 * UI,
        gh = ph - 80 * UI;
      ctx.strokeStyle = "rgba(16,48,44,.3)";
      ctx.lineWidth = 1.2 * UI;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx, gy + gh);
      ctx.lineTo(gx + gw, gy + gh);
      ctx.stroke();
      label(ctx, gx + 4 * UI, gy - 14 * UI, "高", 13 * UI, "#34504b", { align: "left", halo: false });
      label(ctx, gx + gw, gy + gh + 14 * UI, "離源頭的距離 →", 13 * UI, "#34504b", { align: "right", halo: false });
      const draw = (len, col, text) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.4 * UI;
        ctx.beginPath();
        for (let i = 0; i <= 30; i++) {
          const t = i / 30;
          const X = gx + t * gw * len,
            Y = gy + gh - gh * Math.pow(1 - t, 2.2) * 0.95;
          if (i) ctx.lineTo(X, Y);
          else ctx.moveTo(X, Y);
        }
        ctx.stroke();
        label(ctx, gx + gw * len * 0.3 + 8 * UI, gy + gh * 0.45 - (len < 0.5 ? 26 : -8) * UI, text, 14 * UI, col, { bold: true, align: "left" });
      };
      draw(1, "#7a8a9a", "大陸上的長河：長而緩");
      draw(0.28 * smooth(0, 0.6, a) + 0.0001, "#2f7fd0", "臺灣的河：短而急");
      label(ctx, x0 + pw / 2, y0 + 18 * UI, "河川的剖面（示意）", 15 * UI, "#10302c", { bold: true, halo: false });
      ctx.restore();
    }
    // 沿著濁水溪往下走
    function riverWalk(ctx, v, st) {
      const a = st.walk || 0;
      if (a < 0.01) return;
      const t = clamp(st.riverT || 0);
      const ll = RIVERS.濁水溪;
      const f = t * (ll.length - 1);
      const i = Math.min(ll.length - 2, Math.floor(f));
      const lon = lerp(ll[i][0], ll[i + 1][0], f - i),
        lat = lerp(ll[i][1], ll[i + 1][1], f - i);
      const p = v.project(ground(lon, lat, 1, 0.08));
      if (!p) return;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = "#d2522e";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2.5 * UI;
      ctx.beginPath();
      ctx.arc(p[0], p[1], 8 * UI, 0, 6.283);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // 地層下陷的剖面
    function subsidence(ctx, st, info, v) {
      const a = st.sink || 0;
      if (a < 0.01) return;
      const { w, h } = info;
      const pw = Math.min(w * 0.4, 460 * UI),
        ph = 210 * UI,
        x0 = Math.max(20 * UI, v.cx - w * 0.5 + 24 * UI),
        y0 = h * 0.22;
      const s = st.sinkT || 0;
      ctx.save();
      ctx.globalAlpha *= a;
      panel(ctx, x0, y0, pw, ph);
      label(ctx, x0 + pw / 2, y0 + 18 * UI, "抽太多地下水 → 地層壓密 → 地面下陷", 14 * UI, "#10302c", { bold: true, halo: false });
      const gx = x0 + 20 * UI,
        gw = pw - 40 * UI,
        top = y0 + 70 * UI;
      const drop = 22 * UI * s;
      // 地層
      const layers = [
        ["#c8a878", 0, 28],
        ["#9fb8c8", 28, 64],
        ["#b49a74", 64, 110],
      ];
      layers.forEach(([col, a0, a1], i) => {
        const squeeze = i === 1 ? s * 0.45 : 0;
        const yA = top + a0 * UI + drop * (i === 0 ? 1 : i === 1 ? 0.6 : 0),
          yB = top + a1 * UI - (i === 1 ? squeeze * 36 * UI : 0) + drop * (i === 0 ? 0.6 : 0);
        ctx.fillStyle = col;
        ctx.fillRect(gx, yA, gw, Math.max(4, yB - yA));
      });
      label(ctx, gx + gw - 6 * UI, top + 46 * UI + drop * 0.5, "含水層（被壓扁）", 13 * UI, "#2a4a60", { align: "right" });
      // 房子和抽水井
      ctx.fillStyle = "#e6dccb";
      ctx.fillRect(gx + gw * 0.62, top - 30 * UI + drop, 40 * UI, 30 * UI);
      ctx.fillStyle = "#b8473a";
      ctx.beginPath();
      ctx.moveTo(gx + gw * 0.62 - 5 * UI, top - 30 * UI + drop);
      ctx.lineTo(gx + gw * 0.62 + 20 * UI, top - 50 * UI + drop);
      ctx.lineTo(gx + gw * 0.62 + 45 * UI, top - 30 * UI + drop);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#5a6a7a";
      ctx.lineWidth = 4 * UI;
      ctx.beginPath();
      ctx.moveTo(gx + gw * 0.25, top - 26 * UI + drop);
      ctx.lineTo(gx + gw * 0.25, top + 60 * UI);
      ctx.stroke();
      if (!info.reduced)
        for (let k = 0; k < 4; k++) {
          const ph2 = (info.t * 0.8 + k / 4) % 1;
          ctx.fillStyle = `rgba(80,150,220,${1 - ph2})`;
          ctx.beginPath();
          ctx.arc(gx + gw * 0.25, top + 60 * UI - ph2 * 84 * UI, 3.5 * UI, 0, 6.283);
          ctx.fill();
        }
      // 原本的地面（虛線）
      ctx.strokeStyle = "rgba(173,59,26,.8)";
      ctx.setLineDash([6 * UI, 5 * UI]);
      ctx.lineWidth = 1.5 * UI;
      ctx.beginPath();
      ctx.moveTo(gx, top);
      ctx.lineTo(gx + gw, top);
      ctx.stroke();
      ctx.setLineDash([]);
      if (s > 0.5) label(ctx, gx + 6 * UI, top - 10 * UI, "原本的地面", 12 * UI, "#ad3b1a", { align: "left" });
      ctx.restore();
    }
    // 年表
    function timeline(ctx, st, info, v) {
      const a = st.timeline || 0;
      if (a < 0.01) return;
      const { w, h } = info;
      const n = ERAS.length;
      const pw = Math.min(w * 0.92, 900 * UI),
        ph = 96 * UI,
        x0 = v.cx - pw / 2,
        y0 = h - ph - (h > w ? 200 : 178) * UI;
      const hi = st.era === undefined ? -1 : st.era;
      ctx.save();
      ctx.globalAlpha *= a;
      panel(ctx, x0, y0, pw, ph);
      const cw = pw / n;
      ERAS.forEach(([name, when, what], i) => {
        const cx = x0 + cw * (i + 0.5);
        const on = Math.abs(hi - i) < 0.5;
        const show = smooth(i / n, i / n + 0.25, st.eraShow === undefined ? 1 : st.eraShow);
        ctx.globalAlpha = a * (0.25 + 0.75 * show);
        if (on) {
          ctx.fillStyle = "rgba(245,200,76,.32)";
          rrect(ctx, x0 + cw * i + 4 * UI, y0 + 4 * UI, cw - 8 * UI, ph - 8 * UI, 8 * UI);
          ctx.fill();
        }
        label(ctx, cx, y0 + 24 * UI, name, 16 * UI, on ? "#ad3b1a" : "#10302c", { bold: true, halo: false });
        label(ctx, cx, y0 + 48 * UI, when, 12 * UI, "#5b6e69", { halo: false });
        label(ctx, cx, y0 + 72 * UI, what, 13 * UI, "#174d47", { halo: false, bold: on });
        if (i < n - 1) {
          ctx.strokeStyle = "rgba(16,48,44,.25)";
          ctx.lineWidth = 1.2 * UI;
          ctx.beginPath();
          ctx.moveTo(x0 + cw * (i + 1), y0 + 14 * UI);
          ctx.lineTo(x0 + cw * (i + 1), y0 + ph - 14 * UI);
          ctx.stroke();
        }
      });
      ctx.restore();
    }

    // ---------- 一格 ----------
    function draw(ctx, st, v, info) {
      if (info.w < 2) return;
      UI = info.ui || Math.min(info.w, info.h) / 720;
      ctx.globalAlpha = 1;
      sea(ctx, v, st, info);
      plates(ctx, v, { ...st, reduced: info.reduced }, info);
      island(ctx, v, st, info);
      coral(ctx, v, st, info);
      westCoast(ctx, v, st, info);
      rivers(ctx, v, st, info);
      cleanRiver(ctx, v, st);
      canals(ctx, v, st);
      rain(ctx, v, st, info);
      forestIcons(ctx, v, st);
      teaIcons(ctx, v, st);
      pondIcons(ctx, v, st);
      cityIcons(ctx, v, st, info);
      farmIcons(ctx, v, st);
      northCoast(ctx, v, st);
      eastCoast(ctx, v, st);
      slope(ctx, v, st, info);
      trash(ctx, v, st, info);
      houses(ctx, v, st);
      riverWalk(ctx, v, st);
      sites(ctx, v, st);
      landformLabels(ctx, v, st);
      placeLabels(ctx, v, st);
      meter(ctx, st, info, v);
      profile(ctx, st, info, v);
      subsidence(ctx, st, info, v);
      timeline(ctx, st, info, v);
      ctx.globalAlpha = 1;
    }
    function place(st) {
      return st.where || "臺灣";
    }
    return { draw, place, destroy() {}, heightAt };
  }

  // ---------- 給拖拖看用的說明 ----------
  const readRiver = (st) => {
    const t = st.riverT || 0;
    if (t < 0.34) return "上游：在山地，坡度大、水流急";
    if (t < 0.67) return "中游：流過丘陵、台地，坡度變小";
    return "下游：流過平原，最後進入大海";
  };

  // ---------- 片子 ----------
  // 鏡頭：看著某個經緯度（高度大約是地形上面一點）
  const AT = (lon, lat, o = {}) => {
    const [x, y] = W(lon, lat);
    return { px: x, py: y, pz: o.pz === undefined ? 0.3 : o.pz, dist: 14, az: 190, el: 42, fov: 40, ...o };
  };
  const WHOLE = { ...AT(120.95, 23.55), dist: 58, el: 52, az: 186 };
  const OFF = (keys, to = 0.2) => Object.fromEntries(keys.map((k) => [k, [0, to]]));
  const CLEAR = (keys) => Object.fromEntries(keys.map((k) => [k, 0]));
  const film = {
    id: "land",
    world: "taiwan",
    title: "土地的利用與變遷",
    sub: "一鏡到底：一座臺灣的立體地形模型",
    minutes: 9,
    match: /土地的利用與變遷/,
    credits: ["臺灣輪廓：內政部國土測繪中心（政府資料開放授權條款第 1 版），經 g0v twgeojson 簡化", "山的高度是示意（垂直放大）"],
    endLine: "地形、海岸、歷史，都寫在這座島上。點一下，回去再看任何一場",
    kinds: { earthWhy: "island", landformTerm: "terrain", placeUse: "use", coastUse: "coast", causeNext: "problems", envFix: "problems", localBuild: "houses", eraTimeline: "history", canalMatch: "farming" },
    start: {
      state: { where: "臺灣", uplift: 1, plates: 0, push: 0, meter: 0, rain: 0, rivers: 1, riverNames: 0, landforms: 0, profile: 0, walk: 0, riverT: 0, forest: 0, park: 0, tea: 0, ponds: 0, pondFill: 0, city: 0, boats: 0, farm: 0, fruit: 0, lagoon: 0, sediment: 0, saltpan: 0, harbor: 0, cliff: 0, coral: 0, slope: 0, slide: 0, sink: 0, sinkT: 0, loveRiver: 0, clean: 0, trash: 0, cleanup: 0, penghu: 0, rukai: 0, timeline: 0, era: -1, eraShow: 0, siteA: 0, siteB: 0, siteC: 0, ship: 0, canals: 0, lbTaiping: 0, lbBeipu: 0, lbTaoyuan: 0, lbTaipei: 0, lbPingtung: 0, lbQigu: 0, lbYehliu: 0, lbFengbin: 0, lbKenting: 0, lbLushan: 0, lbSubside: 0, lbLove: 0, lbBeach: 0, lbWangan: 0, lbWutai: 0, lbTainan: 0 },
      title: { uplift: 1, rivers: 1 },
      cam: { ...WHOLE, dist: 70, el: 40, az: 200 },
    },
    end: { state: { uplift: 1, rivers: 1 }, cam: { ...WHOLE, dist: 64, el: 46, az: 160 } },
    scenes: [
      {
        id: "island",
        title: "臺灣島的形成",
        recapTitle: "臺灣島的形成",
        concepts: ["板塊運動如何形成臺灣島？", "為什麼臺灣的山脈沒有一直升高？"],
        beats: [
          {
            kind: "move",
            dur: 9,
            cam: { ...WHOLE, dist: 74, el: 48, az: 178 },
            state: { where: "臺灣・板塊交界", plates: 1, uplift: 0, rivers: 0 },
            timing: { uplift: [0, 0.35], rivers: [0, 0.2], plates: [0.35, 0.7] },
            headline: "兩個板塊",
            caption: "臺灣在歐亞板塊和菲律賓海板塊的交界。很久以前，這裡還是一片海。",
          },
          {
            kind: "predict",
            ask: {
              q: "臺灣島主要是怎麼形成的？",
              options: [
                { t: "兩個板塊擠壓，地層隆起", ok: true },
                { t: "一次火山噴發，岩漿堆成的", why: "臺灣島主要是板塊擠壓、地層隆起形成的，不是火山噴發。" },
                { t: "河川的泥沙在海上堆積成的", why: "泥沙堆積形成的是沙洲等地形，不是整座島。" },
              ],
              because: "兩個板塊互相擠壓，地層隆起。",
            },
          },
          {
            kind: "reveal",
            dur: 12,
            cam: { ...WHOLE, dist: 58, el: 34, az: 150 },
            state: { push: 1, uplift: 1 },
            timing: { push: [0, 0.6], uplift: [0.15, 0.85] },
            headline: "擠壓隆起",
            caption: "大約 600 萬年前，兩個板塊擠壓，地層隆起，臺灣島浮出海面。板塊到現在還在動，所以常有地震。",
          },
          {
            kind: "move",
            dur: 11,
            cam: { ...AT(121.1, 23.6), dist: 30, el: 26, az: 120 },
            state: { plates: 0, rain: 1, rivers: 1, meter: 1 },
            timing: { plates: [0, 0.25], rain: [0.25, 0.5], rivers: [0.35, 0.9], meter: [0.45, 0.7] },
            headline: "隆起和侵蝕",
            caption: "山一邊被擠高，一邊被雨水和河流侵蝕，帶走岩石和土壤，所以沒有一直變高。",
          },
          { kind: "recap", recap: { title: "臺灣島的形成", points: ["歐亞板塊和菲律賓海板塊擠壓", "地層隆起，臺灣島浮出海面", "板塊還在動，所以常有地震", "隆起和侵蝕同時進行"] } },
        ],
      },
      {
        id: "terrain",
        title: "多樣的地形",
        recapTitle: "五種地形和河川",
        concepts: ["臺灣為什麼有多樣的地形？", "臺灣河川為什麼短而急？"],
        beats: [
          {
            kind: "move",
            dur: 10,
            cam: { ...AT(120.85, 23.75), dist: 50, el: 42, az: 258 },
            state: { where: "臺灣・地形", rain: 0, meter: 0, landforms: 1 },
            timing: { rain: [0, 0.2], meter: [0, 0.2], landforms: [0.3, 0.95] },
            headline: "五種地形",
            caption: "臺灣有山地、丘陵、台地、盆地和平原。不同的地形，適合不同的土地利用。",
          },
          {
            kind: "predict",
            ask: {
              q: "臺灣的河川大多有什麼特色？",
              options: [
                { t: "短而急", ok: true },
                { t: "長而緩", why: "臺灣島狹長、山地多，山到海很近，河川又短又急。" },
                { t: "又寬又平", why: "臺灣河川的上游在山地，坡度很大。" },
              ],
              because: "島嶼狹長、山地多，落差大。",
            },
          },
          {
            kind: "reveal",
            dur: 11,
            cam: { ...AT(120.75, 23.85), dist: 34, el: 30, az: 200 },
            state: { landforms: 0, profile: 1, riverNames: 1 },
            timing: { landforms: [0, 0.2], profile: [0.15, 0.6], riverNames: [0.4, 0.7] },
            headline: "短而急",
            caption: "臺灣島狹長、山地多，山到海的距離短、高低落差大，所以河川短、水流急。",
          },
          {
            kind: "explore",
            state: { profile: 0, walk: 1, riverT: 0.1 },
            control: { key: "riverT", min: 0, max: 1, step: 0.01, label: "拖拖看：沿著濁水溪往下走", readout: readRiver },
            caption: "河川的上游在山地，中游經過丘陵或台地，下游流過平原進入大海。",
          },
          { kind: "recap", recap: { title: "五種地形和河川", points: ["山地、丘陵、台地、盆地、平原", "地形不同，土地利用也不同", "臺灣河川短而急：島狹長、山地多"] } },
        ],
      },
      {
        id: "use",
        title: "地形和土地利用",
        recapTitle: "地形和土地利用",
        concepts: ["山地如何從林木採伐轉向森林保育？", "丘陵如何發展茶業與觀光？", "桃園台地為什麼有埤塘？", "臺北盆地如何發展成都市？", "屏東平原的農業為什麼改變？"],
        beats: [
          {
            kind: "move",
            dur: 9,
            cam: AT(121.53, 24.5, { dist: 17, el: 42, az: 200, pz: 1.2 }),
            state: { where: "宜蘭太平山・山地", walk: 0, riverNames: 0, forest: 1, park: 1, lbTaiping: 1 },
            timing: { walk: [0, 0.2], riverNames: [0, 0.2], forest: [0.4, 0.6], lbTaiping: [0.5, 0.7], park: [0.65, 0.95] },
            headline: "山地",
            caption: "宜蘭太平山（山地）：早期採伐林木，後來轉型成國家森林遊樂區。",
          },
          {
            kind: "move",
            dur: 8,
            cam: AT(121.06, 24.7, { dist: 15, el: 40, az: 210, pz: 0.5 }),
            state: { where: "新竹北埔・丘陵", lbTaiping: 0, tea: 1, lbBeipu: 1 },
            timing: { lbTaiping: [0, 0.2], tea: [0.5, 0.8], lbBeipu: [0.6, 0.8] },
            headline: "丘陵",
            caption: "新竹北埔（丘陵）：在坡地開闢階梯狀茶園，現在結合茶文化發展觀光。",
          },
          {
            kind: "predict",
            cam: AT(121.2, 24.93, { dist: 14, el: 46, az: 200, pz: 0.3 }),
            state: { where: "桃園台地・台地", lbBeipu: 0, lbTaoyuan: 1 },
            ask: {
              q: "桃園台地早期為什麼挖了很多埤塘？",
              options: [
                { t: "儲存雨水來灌溉", ok: true },
                { t: "讓居民游泳玩水", why: "埤塘早期主要是用來儲水灌溉。" },
                { t: "養殖牡蠣", why: "養殖牡蠣是西部海岸潟湖的利用方式。" },
              ],
              because: "台地較高，取水不容易，要自己存水。",
            },
          },
          {
            kind: "reveal",
            dur: 10,
            state: { ponds: 1, pondFill: 1 },
            timing: { ponds: [0.05, 0.55], pondFill: [0.7, 0.9] },
            headline: "挖埤塘",
            caption: "台地較高、取水不容易，所以挖埤塘儲存雨水灌溉。後來部分填平，部分變成生態公園。",
          },
          {
            kind: "move",
            dur: 9,
            cam: AT(121.5, 25.07, { dist: 13, el: 42, az: 215, pz: 0.3 }),
            state: { where: "臺北盆地・盆地", lbTaoyuan: 0, city: 1, boats: 1, lbTaipei: 1 },
            timing: { lbTaoyuan: [0, 0.2], city: [0.35, 0.95], boats: [0.4, 0.6], lbTaipei: [0.5, 0.7] },
            headline: "盆地",
            caption: "臺北盆地：靠淡水河航運發展商業，人口聚集，發展成大都市。",
          },
          {
            kind: "move",
            dur: 9,
            cam: AT(120.55, 22.68, { dist: 14, el: 44, az: 195, pz: 0.3 }),
            state: { where: "屏東平原・平原", lbTaipei: 0, farm: 1, fruit: 1, lbPingtung: 1 },
            timing: { lbTaipei: [0, 0.2], farm: [0.4, 0.6], lbPingtung: [0.5, 0.7], fruit: [0.72, 0.8] },
            headline: "平原",
            caption: "屏東平原：早期種稻米和甘蔗，後來改種蓮霧等熱帶水果，也發展休閒農業。",
          },
          { kind: "recap", recap: { title: "地形和土地利用", points: ["山地：太平山，採伐林木→森林遊樂區", "丘陵：北埔，階梯狀茶園", "台地：桃園，挖埤塘灌溉", "盆地臺北變都市；平原屏東改種蓮霧"] } },
        ],
      },
      {
        id: "coast",
        title: "四邊的海岸",
        recapTitle: "四邊的海岸",
        concepts: ["西部海岸為什麼有沙洲與潟湖？", "西部海岸如何利用自然資源？", "北部海岸為什麼適合港口與觀光？", "東部海岸如何克服陡峭地形？", "南部海岸為什麼有珊瑚礁？"],
        beats: [
          {
            kind: "move",
            dur: 10,
            cam: AT(120.1, 23.15, { dist: 9, el: 42, az: 240, pz: 0.1 }),
            state: { where: "臺南七股・西部海岸", lbPingtung: 0, lagoon: 1, sediment: 1, lbQigu: 1, ...CLEAR(["forest", "park", "tea", "ponds", "pondFill", "city", "boats", "farm", "fruit"]) },
            timing: { ...OFF(["lbPingtung", "forest", "park", "tea", "ponds", "pondFill", "city", "boats", "farm", "fruit"]), sediment: [0.3, 0.5], lagoon: [0.4, 0.9], lbQigu: [0.5, 0.7] },
            headline: "沙洲和潟湖",
            caption: "西部海岸地勢平緩：河川帶來的泥沙堆積成沙洲，沙洲和海岸之間是潟湖。",
          },
          {
            kind: "move",
            dur: 8,
            state: { saltpan: 1, sediment: 0 },
            timing: { saltpan: [0.15, 0.5], sediment: [0, 0.3] },
            headline: "鹽田和養殖",
            caption: "西部海岸的居民在潟湖養殖牡蠣，也曾開闢鹽田製鹽。",
          },
          {
            kind: "move",
            dur: 10,
            cam: AT(121.7, 25.18, { dist: 9, el: 38, az: 170, pz: 0.2 }),
            state: { where: "新北野柳・北部海岸", lbQigu: 0, harbor: 1, lbYehliu: 1 },
            timing: { lbQigu: [0, 0.2], harbor: [0.5, 0.8], lbYehliu: [0.55, 0.75] },
            headline: "北部海岸",
            caption: "北部海岸曲折，有天然港灣，適合港口和漁業；野柳的奇特岩石吸引觀光。",
          },
          {
            kind: "move",
            dur: 10,
            cam: AT(121.6, 23.9, { dist: 13, el: 30, az: 120, pz: 0.6 }),
            state: { where: "花蓮豐濱・東部海岸", lbYehliu: 0, cliff: 1, lbFengbin: 1 },
            timing: { lbYehliu: [0, 0.2], cliff: [0.5, 0.85], lbFengbin: [0.55, 0.75] },
            headline: "東部海岸",
            caption: "東部山地緊鄰海洋，海岸陡峭：居民在坡地開闢梯田，沿著海岸修公路和鐵路。",
          },
          {
            kind: "predict",
            cam: AT(120.8, 21.98, { dist: 8, el: 44, az: 190, pz: 0.1 }),
            state: { where: "屏東墾丁・南部海岸", lbFengbin: 0, lbKenting: 1 },
            ask: {
              q: "南部墾丁一帶的海岸，為什麼有珊瑚礁？",
              options: [
                { t: "海水溫暖，適合珊瑚生長", ok: true },
                { t: "河川帶來很多泥沙堆積", why: "泥沙堆積形成沙洲、潟湖，是西部海岸的特色。" },
                { t: "海岸曲折，有天然港灣", why: "天然港灣是北部海岸的特色。" },
              ],
              because: "南部比較溫暖，適合珊瑚生長。",
            },
          },
          {
            kind: "reveal",
            dur: 9,
            state: { coral: 1 },
            timing: { coral: [0.05, 0.6] },
            headline: "珊瑚礁",
            caption: "臺灣南部比較溫暖，適合珊瑚生長；珊瑚長期累積形成珊瑚礁海岸，要好好保護。",
          },
          { kind: "recap", recap: { title: "四邊的海岸", points: ["西部：沙洲、潟湖，鹽田和養殖", "北部：海岸曲折，港口和野柳", "東部：海岸陡峭，梯田和公路", "南部：珊瑚礁，觀光和保育"] } },
        ],
      },
      {
        id: "problems",
        title: "開發的問題",
        recapTitle: "開發的問題和改善",
        concepts: ["過度開發山坡地會造成什麼問題？", "過度抽取地下水為什麼造成地層下陷？", "河川受到汙染後如何改善？", "如何保護海岸資源？"],
        beats: [
          {
            kind: "move",
            dur: 11,
            cam: AT(121.18, 24.03, { dist: 14, el: 36, az: 230, pz: 1.4 }),
            state: { where: "南投廬山・山坡地", lbKenting: 0, slope: 1, slide: 1, rain: 1, lbLushan: 1, ...CLEAR(["lagoon", "saltpan", "harbor", "cliff", "coral"]) },
            timing: { ...OFF(["lbKenting", "lagoon", "saltpan", "harbor", "cliff", "coral"]), slope: [0.35, 0.5], lbLushan: [0.4, 0.6], rain: [0.5, 0.65], slide: [0.65, 0.95] },
            headline: "山坡地",
            caption: "山坡地過度開發，破壞植被和水土保持，遇到大雨或地震，容易山崩、土石流。",
          },
          {
            kind: "predict",
            cam: AT(120.25, 23.62, { dist: 12, el: 40, az: 220, pz: 0.1 }),
            state: { where: "西南沿海", rain: 0, lbLushan: 0, lbSubside: 1 },
            ask: {
              q: "西南沿海的地面慢慢變低，主要是因為什麼？",
              options: [
                { t: "過度抽取地下水", ok: true },
                { t: "海平面上升", why: "地層下陷是土地本身變低，和海平面上升是不同的現象。" },
                { t: "地層向上隆起", why: "抽太多地下水會讓地層壓密、變低，不是隆起。" },
              ],
              because: "地下水抽太多，地層被壓密。",
            },
          },
          {
            kind: "reveal",
            dur: 11,
            state: { sink: 1, sinkT: 1 },
            timing: { sink: [0, 0.2], sinkT: [0.25, 0.85] },
            headline: "地層下陷",
            caption: "大量抽取地下水，地下水位下降，地層受到壓密，地表慢慢下陷。可以改種用水量少的作物。",
          },
          {
            kind: "move",
            dur: 9,
            cam: AT(120.3, 22.64, { dist: 8, el: 40, az: 200, pz: 0.1 }),
            state: { where: "高雄愛河", sink: 0, lbSubside: 0, loveRiver: 1, clean: 1, lbLove: 1 },
            timing: { sink: [0, 0.2], lbSubside: [0, 0.2], loveRiver: [0.3, 0.45], lbLove: [0.4, 0.6], clean: [0.6, 0.9] },
            headline: "河川整治",
            caption: "高雄愛河曾受汙水汙染，興建汙水下水道整治後，水質和景觀慢慢改善。",
          },
          {
            kind: "move",
            dur: 9,
            cam: AT(121.62, 25.26, { dist: 8, el: 40, az: 180, pz: 0.1 }),
            state: { where: "北部海岸・淨灘", lbLove: 0, trash: 1, cleanup: 1, lbBeach: 1 },
            timing: { lbLove: [0, 0.2], trash: [0.35, 0.5], lbBeach: [0.45, 0.6], cleanup: [0.6, 0.95] },
            headline: "保護海岸",
            caption: "減少使用一次性塑膠、參加淨灘，可以保護海岸和海洋生物。",
          },
          { kind: "recap", recap: { title: "開發的問題和改善", points: ["過度開發山坡地 → 山崩、土石流", "過度抽地下水 → 地層下陷", "汙水處理，整治河川", "減少塑膠、淨灘，保護海岸"] } },
        ],
      },
      {
        id: "houses",
        title: "就地取材的房子",
        recapTitle: "就地取材的傳統建築",
        concepts: ["澎湖花宅聚落如何適應自然環境？", "魯凱族石板屋為什麼適合山地生活？"],
        beats: [
          {
            kind: "move",
            dur: 11,
            cam: AT(119.5, 23.37, { dist: 7, el: 40, az: 200, pz: 0.05 }),
            state: { where: "澎湖望安", lbBeach: 0, penghu: 1, lbWangan: 1, ...CLEAR(["slope", "slide", "loveRiver", "clean", "trash", "cleanup"]) },
            timing: { ...OFF(["lbBeach", "slope", "slide", "loveRiver", "clean", "trash", "cleanup"]), penghu: [0.55, 0.8], lbWangan: [0.6, 0.8] },
            headline: "澎湖花宅",
            caption: "澎湖望安的花宅聚落，用當地的珊瑚礁岩、玄武岩和泥沙蓋房子，適應海島的環境。",
          },
          {
            kind: "predict",
            ask: {
              q: "屏東霧臺魯凱族的傳統住宅，主要用什麼材料蓋的？",
              options: [
                { t: "石板", ok: true },
                { t: "珊瑚礁岩", why: "珊瑚礁岩是澎湖花宅聚落的材料。" },
                { t: "鋼筋水泥", why: "傳統建築用的是當地容易取得的材料。" },
              ],
              because: "用山區容易取得的材料。",
            },
          },
          {
            kind: "reveal",
            dur: 10,
            cam: AT(120.73, 22.76, { dist: 12, el: 38, az: 210, pz: 0.8 }),
            state: { where: "屏東霧臺", lbWangan: 0, rukai: 1, lbWutai: 1 },
            timing: { lbWangan: [0, 0.2], rukai: [0.5, 0.8], lbWutai: [0.55, 0.75] },
            headline: "石板屋",
            caption: "魯凱族用山區容易取得的石板堆牆、鋪屋頂，石板屋適合山上的生活。",
          },
          { kind: "recap", recap: { title: "就地取材的傳統建築", points: ["傳統建築用當地容易取得的材料", "澎湖花宅：珊瑚礁岩、玄武岩", "魯凱族：石板屋"] } },
        ],
      },
      {
        id: "history",
        title: "史前時代",
        recapTitle: "史前時代的生活",
        concepts: ["舊石器時代的人如何取得食物？", "新石器時代為什麼開始發展農業？", "金屬器時代如何改善農業生產？"],
        beats: [
          {
            kind: "move",
            dur: 11,
            cam: { ...AT(121.2, 23.08), dist: 26, el: 46, az: 200 },
            state: { where: "臺灣・史前時代", lbWutai: 0, timeline: 1, eraShow: 1, era: 0, siteA: 1, ...CLEAR(["penghu", "rukai"]) },
            timing: { ...OFF(["lbWutai", "penghu", "rukai"]), timeline: [0.3, 0.5], eraShow: [0.35, 0.7], siteA: [0.6, 0.8] },
            headline: "舊石器時代",
            caption: "舊石器時代（長濱遺址）：人們靠採集、漁撈和狩獵取得食物。",
          },
          {
            kind: "predict",
            ask: {
              q: "哪一個時代的人開始種植作物？",
              options: [
                { t: "新石器時代", ok: true },
                { t: "舊石器時代", why: "舊石器時代靠採集、漁撈和狩獵。" },
                { t: "大航海時代", why: "早在新石器時代，人們就開始種植作物了。" },
              ],
              because: "卑南遺址顯示已經有農業。",
            },
          },
          {
            kind: "reveal",
            dur: 9,
            state: { era: 1, siteB: 1 },
            timing: { siteB: [0.2, 0.5] },
            headline: "新石器時代",
            caption: "新石器時代（卑南遺址）：人們開始栽培作物，農業成為重要的生活。",
          },
          {
            kind: "move",
            dur: 10,
            cam: { ...AT(121.3, 24.6), dist: 34, el: 46, az: 200 },
            state: { era: 2, siteC: 1 },
            timing: { siteC: [0.4, 0.7] },
            headline: "金屬器時代",
            caption: "金屬器時代（十三行遺址）：居民會煉鐵，用鐵製農具耕種和收割。",
          },
          { kind: "recap", recap: { title: "史前時代的生活", points: ["舊石器：採集、漁撈、狩獵", "新石器：開始種植作物", "金屬器：煉鐵，鐵製農具"] } },
        ],
      },
      {
        id: "farming",
        title: "開墾和水圳",
        recapTitle: "開墾和水圳",
        concepts: ["大航海時代如何影響臺灣土地開墾？", "清帝國時期水圳如何促進農業？", "如何比較臺灣各時期的農業發展？"],
        beats: [
          {
            kind: "move",
            dur: 11,
            cam: AT(120.2, 23.0, { dist: 12, el: 40, az: 220, pz: 0.1 }),
            state: { where: "臺南・大航海時代", era: 3, siteA: 0, siteB: 0, siteC: 0, ship: 1, lbTainan: 1 },
            timing: { siteA: [0, 0.2], siteB: [0, 0.2], siteC: [0, 0.2], ship: [0.5, 0.8], lbTainan: [0.55, 0.75] },
            headline: "大航海時代",
            caption: "17 世紀：荷蘭人引進黃牛、招募漢人開墾；鄭成功的軍隊一邊駐守、一邊耕種。",
          },
          {
            kind: "predict",
            cam: { ...AT(120.7, 23.8), dist: 48, el: 46, az: 262 },
            state: { where: "臺灣・清帝國時期", era: 4, ship: 0, lbTainan: 0, timeline: 0 },
            ask: {
              q: "清帝國時期，施世榜興建的八堡圳開發了哪裡？",
              options: [
                { t: "彰化平原", ok: true },
                { t: "臺北盆地", why: "臺北盆地是郭錫瑠興建的瑠公圳。" },
                { t: "鳳山地區", why: "鳳山地區是曹謹興建的曹公圳。" },
              ],
              because: "八堡圳灌溉彰化平原。",
            },
          },
          {
            kind: "reveal",
            dur: 11,
            state: { canals: 1 },
            timing: { canals: [0.05, 0.85] },
            headline: "水圳",
            caption: "清帝國時期興建水圳：八堡圳開發彰化平原、瑠公圳開發臺北盆地、曹公圳開發鳳山地區。",
          },
          {
            kind: "move",
            dur: 11,
            cam: { ...WHOLE, dist: 62, el: 48, az: 180 },
            set: { era: -0.4 },
            state: { era: 4.4, eraShow: 1, timeline: 1, canals: 0.35 },
            timing: { era: [0.15, 0.9], timeline: [0, 0.15], canals: [0, 0.2] },
            linear: ["era"],
            headline: "越來越發達",
            caption: "從採集狩獵、開始耕作、改用鐵器，到開墾和興建水圳，農業越來越發達。",
          },
          { kind: "recap", recap: { title: "開墾和水圳", points: ["大航海時代：荷蘭人引進黃牛", "清帝國：興建水圳灌溉", "農業：採集→耕作→鐵器→水圳"] } },
        ],
      },
    ],
  };

  L.Film.world("taiwan", { create, data: ["LandData"], sources: [LandFilm] });
  L.Film.register(film);
  L.Land = { W, PLACES, RIVERS, CANALS, ERAS, LANDFORMS, RANGES, rawHeight, readRiver };
})(typeof window !== "undefined" ? window : globalThis);
