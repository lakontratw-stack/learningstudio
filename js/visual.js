// 圖解：課程每個概念可以有一張選填的小圖（visual），讓概念「看得見」。
//   { type: "formula", formula: "比例 ＝ 部分 ÷ 整體" }                                   算式
//   { type: "bars", unit?, max?, items: [{ label, value, note? }],                          比一比多少
//       marks?: [{ value, label }],   參考線（例如中位數、平均數）
//       average?: true,               「平均分一分」：長條動畫，把多的分給少的
//       cut?: 95 }                    同一份資料畫兩次：縱軸從 95 開始 vs 從 0 開始
//   { type: "parts", items: [{ label, part, whole, note? }] }                               部分和整體
//   { type: "steps", items: [{ label, note? }] }                                            先後順序
//   { type: "fork", from: "天氣熱", to: ["冰品賣得多", "游泳的人多"], between? }            共同原因
//   { type: "solid", shape: "cuboid", dims?: { length, width, height }, unit?, net? }        立體圖形（可以轉動、攤開成展開圖）
//       shape：cube（dims: edge）、cuboid（length、width、height）、prism（三角柱：edge、height）、
//              pyramid（四角錐：edge、height）、cylinder（radius、height）、cone（radius、height）
// 每一種都可以有 title、caption。只產生 HTML 文字（文字都已跳脫），App 和匯出的上課 HTML 共用。
(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const num = (x) => typeof x === "number" && Number.isFinite(x);
  // 數字的寫法：整數照寫，小數最多兩位
  const fmt = (x) => (Number.isInteger(x) ? String(x) : String(Math.round(x * 100) / 100));
  const pct = (part, whole) => (Math.round((part / whole) * 1000) / 10).toString() + "%";
  const clamp = (x) => Math.max(0, Math.min(100, x));
  // 檢查在 js/validator.js（課程檢查時一起檢查）；沒有載入檢查模組時不畫
  const validate = (v) =>
    L.Validator && L.Validator.validateVisual ? L.Validator.validateVisual(v) : ["no validator"];
  // 部分和整體：整體不超過 60 個時一格一格畫（10 格一排），多的時候畫成長條
  function cells(part, whole) {
    if (!Number.isInteger(part) || !Number.isInteger(whole) || whole > 60) return "";
    let out = "";
    for (let i = 0; i < whole; i++) out += i < part ? '<i class="on"></i>' : "<i></i>";
    return `<span class="lsv-cells" aria-hidden="true">${out}</span>`;
  }
  const f1 = (x) => x.toFixed(1) + "%";
  // 斜紋對齊：每一段長條的斜紋都以整條軌道為準，接在一起的兩段、上下每一列的斜紋都對得起來
  const seg = (a, b) => {
    const w = b - a;
    if (w <= 0.05) return "";
    return `;--bs:${((100 * 100) / w).toFixed(1)}%;--bp:${(w >= 99.95 ? 0 : (100 * a) / (100 - w)).toFixed(1)}%`;
  };
  // 橫的長條：每一列一根，所有列的長條一樣長、對齊同一個刻度。
  // 參考線（中位數、平均數）畫在全部長條上面一層，從第一根一路穿到最後一根。
  // 有「平均分一分」時：比平均多的那一段是黃色，比平均少的地方是虛線框；分完以後，
  // 多的黃色縮回去、少的虛線框補上黃色，看得出「把多的分給少的」。
  function barRows(v, marks, mean, max, even) {
    const unit = v.unit ? esc(v.unit) : "";
    const at = (x) => clamp((x / max) * 100);
    const m = at(mean);
    const rows = v.items.map((it, i) => {
      const w = at(it.value);
      let bar = `<span class="lsv-fill" style="width:${f1(w)}${seg(0, w)}"></span>`;
      let cls = "";
      if (even && w > m + 0.05) {
        cls = " over";
        bar = `<span class="lsv-fill" style="width:${f1(m)}${seg(0, m)}"></span><span class="lsv-extra" style="left:${f1(m)};width:${f1(w - m)}${seg(m, w)}"></span>`;
      } else if (even && w < m - 0.05) {
        // 虛線框放在長條下面一層：補進來的黃色從長條的圓角後面長出來
        cls = " under";
        bar = `<span class="lsv-gap" style="left:${f1(w)};width:${f1(m - w)}"><span class="lsv-add"></span></span><span class="lsv-fill" style="width:${f1(w)}${seg(0, w)}"></span>`;
      }
      // 平均分一分以後，旁邊的數字也變成平均數（等長條動完才換）
      const value = even
        ? `<span class="lsv-value v-swap"><span class="v-raw">${fmt(it.value)}${unit}</span><span class="v-mean" aria-hidden="true">${fmt(mean)}${unit}</span></span>`
        : `<span class="lsv-value">${fmt(it.value)}${unit}</span>`;
      return `<li class="lsv-row${cls}" style="grid-row:${i + 1}"><span class="lsv-label">${esc(it.label)}</span><span class="lsv-track" aria-hidden="true"><span class="lsv-bar">${bar}</span></span>${value}${it.note ? `<small class="lsv-note">${esc(it.note)}</small>` : ""}</li>`;
    });
    const guides = marks.length
      ? `<li class="lsv-guides" aria-hidden="true" style="grid-row:1 / span ${v.items.length}">${marks
          .map((mk, k) => `<i class="lsv-markline ${mk.avg ? "avg" : "m" + k}" style="left:${f1(at(mk.value))}"></i>`)
          .join("")}</li>`
      : "";
    return `<ul class="lsv-rows">${rows.join("")}${guides}</ul>`;
  }
  // 「猜猜看」的三個選項：最少的、平均數、最多的。分完以後會落在中間，這正是要看出來的事
  const guesses = (values, mean) => [Math.min(...values), mean, Math.max(...values)];
  // 刻度：最下面一個，中間每隔一個整齊的數字（1、2、2.5、5 的倍數），太靠近最上面時不寫
  function ticks(lo, hi) {
    const raw = (hi - lo) / 4;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((x) => x >= raw) || raw;
    const out = [lo];
    for (let t = Math.ceil(lo / step) * step; t < hi - 1e-9; t += step)
      if ((t - lo) / (hi - lo) >= 0.15) out.push(Math.round(t * 1e6) / 1e6);
    if ((hi - out[out.length - 1]) / (hi - lo) >= 0.15) out.push(hi);
    return out;
  }
  // 直的柱子，縱軸從 lo 開始：給「縱軸從哪裡開始畫」比較用。
  // 縱軸不是從 0 開始時，軸的下端畫一個「截斷」記號。
  function columns(v, lo, hi, cut) {
    const unit = v.unit ? esc(v.unit) : "";
    const at = (x) => clamp(((x - lo) / (hi - lo)) * 100);
    const axis = ticks(lo, hi)
      .map((t) => `<span style="bottom:${f1(at(t))}"><em>${fmt(t)}</em></span>`)
      .join("");
    const cls = (cut ? " cut" : "") + (v.items.length > 3 ? " many" : "");
    return `<div class="lsv-cols${cls}" style="--n:${v.items.length}"><div class="lsv-axis" aria-hidden="true">${axis}</div>${v.items
      .map(
        (it) =>
          `<div class="lsv-colwrap" style="--h:${f1(at(it.value))}"><small class="lsv-colname">${esc(it.label)}</small><span class="lsv-plotcol"><span class="lsv-col" aria-hidden="true"></span><b class="lsv-colval">${fmt(it.value)}${unit}</b></span></div>`,
      )
      .join("")}</div>`;
  }

  // ---------- 立體圖形（solid） ----------
  // 用 CSS 3D 畫的立體圖（不用外部函式庫，離線也能用）：拖曳或用方向鍵轉動。
  // 正方體、長方體可以「攤開成展開圖」（每一面沿著邊轉開）；其他形狀在旁邊畫出展開圖。
  // 相對的兩個面同一個顏色：攤開以後，看得出哪兩面摺起來會相對。
  const SOLIDS = {
    cube: { name: "正方體", dims: ["edge"], count: [6, 12, 8], fold: true },
    cuboid: { name: "長方體", dims: ["length", "width", "height"], count: [6, 12, 8], fold: true },
    prism: { name: "三角柱", dims: ["edge", "height"], count: [5, 9, 6] },
    pyramid: { name: "四角錐", dims: ["edge", "height"], count: [5, 8, 5] },
    cylinder: { name: "圓柱", dims: ["radius", "height"] },
    cone: { name: "圓錐", dims: ["radius", "height"] },
  };
  const DIM_NAME = { length: "長", width: "寬", height: "高", edge: "邊長", radius: "半徑" };
  // 沒有寫尺寸時用的比例
  const SOLID_DEFAULT = {
    cube: { edge: 1 },
    cuboid: { length: 4, width: 2.5, height: 2 },
    prism: { edge: 2, height: 2.6 },
    pyramid: { edge: 2, height: 1.8 },
    cylinder: { radius: 1, height: 2.4 },
    cone: { radius: 1, height: 2.2 },
  };
  const VIEW = { rx: -22, ry: -35 }; // 一開始從右前方、稍微高一點的地方看
  const px = (x) => Math.round(x * 10) / 10 + "px";
  const deg = (x) => Math.round(x * 100) / 100 + "deg";
  const TRI = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="50,0 100,100 0,100"/></svg>';
  const face = (cls, style, inner = "") => `<div class="lsv-face ${cls}" style="${style}">${inner}</div>`;
  // 側面的明暗：轉一圈的每一條，深淺不同，看起來是圓的
  function shade(k, n) {
    const t = 0.5 + 0.5 * Math.cos(((k * 360) / n - 40) * (Math.PI / 180));
    const mix = (a, b) => Math.round(a + (b - a) * t);
    return `rgb(${mix(94, 196)},${mix(152, 226)},${mix(138, 214)})`;
  }
  // 長方體（正方體）：底面放平，四個側面接在底面的四條邊上，頂面接在後面那一面上。
  // 摺起來時每一面沿著接著的那條邊轉 90 度；加上 is-flat 就全部轉回平面，成為展開圖。
  function boxModel(l, d, h) {
    const top = face("f-top c3", `left:0;top:${px(-d)};width:${px(l)};height:${px(d)}`);
    return face(
      "f-base c3",
      `left:0;top:0;width:${px(l)};height:${px(d)};margin:${px(-d / 2)} 0 0 ${px(-l / 2)};transform:translateY(${px(h / 2)}) rotateX(90deg)`,
      face("f-front c1", `left:0;top:${px(d)};width:${px(l)};height:${px(h)}`) +
        face("f-back c1", `left:0;top:${px(-h)};width:${px(l)};height:${px(h)}`, top) +
        face("f-left c2", `left:${px(-h)};top:0;width:${px(h)};height:${px(d)}`) +
        face("f-right c2", `left:${px(l)};top:0;width:${px(h)};height:${px(d)}`),
    );
  }
  // 三角柱：三個長方形繞著中心排一圈，上下兩個三角形
  function prismModel(a, h) {
    const r = a / (2 * Math.sqrt(3)),
      th = (a * Math.sqrt(3)) / 2;
    const rect = (t) => face("c1", `left:${px(-a / 2)};top:${px(-h / 2)};width:${px(a)};height:${px(h)};transform:rotateY(${t}deg) translateZ(${px(r)})`);
    const tri = (y) =>
      face("lsv-poly c3", `left:${px(-a / 2)};top:${px((-th * 2) / 3)};width:${px(a)};height:${px(th)};transform-origin:50% 66.667%;transform:translateY(${px(y)}) rotateX(90deg)`, TRI);
    return rect(0) + rect(120) + rect(240) + tri(-h / 2) + tri(h / 2);
  }
  // 四角錐：正方形的底，四個三角形從底的邊往中間斜上去，在頂點碰在一起
  function pyramidModel(a, h) {
    const s = Math.sqrt(h * h + (a / 2) * (a / 2)),
      tilt = (Math.atan2(a / 2, h) * 180) / Math.PI;
    const side = (t, c) =>
      face(`lsv-poly c${c}`, `left:${px(-a / 2)};top:${px(h / 2 - s)};width:${px(a)};height:${px(s)};transform-origin:50% 100%;transform:rotateY(${t}deg) translateZ(${px(a / 2)}) rotateX(${deg(tilt)})`, TRI);
    return face("c3", `left:${px(-a / 2)};top:${px(-a / 2)};width:${px(a)};height:${px(a)};transform:translateY(${px(h / 2)}) rotateX(90deg)`) + side(0, 1) + side(90, 2) + side(180, 1) + side(270, 2);
  }
  // 圓柱、圓錐：側面用 24 條細長的面圍成一圈
  const N_STRIPS = 24;
  function cylinderModel(r, h) {
    const w = (2 * Math.PI * r) / N_STRIPS,
      ap = r * Math.cos(Math.PI / N_STRIPS);
    let out = "";
    for (let k = 0; k < N_STRIPS; k++)
      out += face("lsv-strip", `left:${px(-w / 2 - 0.5)};top:${px(-h / 2)};width:${px(w + 1)};height:${px(h)};background:${shade(k, N_STRIPS)};transform:rotateY(${deg((k * 360) / N_STRIPS)}) translateZ(${px(ap)})`);
    const cap = (y) => face("lsv-cap c3", `left:${px(-r)};top:${px(-r)};width:${px(2 * r)};height:${px(2 * r)};transform:translateY(${px(y)}) rotateX(90deg)`);
    return out + cap(-h / 2) + cap(h / 2);
  }
  function coneModel(r, h) {
    const w = (2 * Math.PI * r) / N_STRIPS,
      slant = Math.sqrt(h * h + r * r),
      tilt = (Math.atan2(r, h) * 180) / Math.PI,
      ap = r * Math.cos(Math.PI / N_STRIPS);
    let out = "";
    for (let k = 0; k < N_STRIPS; k++)
      out += face("lsv-strip lsv-sliver", `left:${px(-w / 2 - 0.5)};top:${px(h / 2 - slant)};width:${px(w + 1)};height:${px(slant)};background:${shade(k, N_STRIPS)};transform-origin:50% 100%;transform:rotateY(${deg((k * 360) / N_STRIPS)}) translateZ(${px(ap)}) rotateX(${deg(tilt)})`);
    return out + face("lsv-cap c3", `left:${px(-r)};top:${px(-r)};width:${px(2 * r)};height:${px(2 * r)};transform:translateY(${px(h / 2)}) rotateX(90deg)`);
  }
  // 展開圖（三角柱、四角錐、圓柱、圓錐）：平面的 SVG，顏色和立體圖一樣
  const pt = (x, y) => Math.round(x * 100) / 100 + "," + Math.round(y * 100) / 100;
  function netSVG(shape, d) {
    let w,
      hh,
      body = "";
    if (shape === "prism") {
      const a = d.edge,
        h = d.height,
        th = (a * Math.sqrt(3)) / 2;
      w = 3 * a;
      hh = h + 2 * th;
      for (let i = 0; i < 3; i++) body += `<rect class="n1" x="${i * a}" y="${th}" width="${a}" height="${h}"/>`;
      body += `<polygon class="n3" points="${pt(a, th)} ${pt(2 * a, th)} ${pt(1.5 * a, 0)}"/><polygon class="n3" points="${pt(a, th + h)} ${pt(2 * a, th + h)} ${pt(1.5 * a, th + h + th)}"/>`;
    } else if (shape === "pyramid") {
      const a = d.edge,
        s = Math.sqrt(d.height * d.height + (a / 2) * (a / 2));
      w = hh = a + 2 * s;
      const o = s;
      body = `<rect class="n3" x="${o}" y="${o}" width="${a}" height="${a}"/>`;
      body += `<polygon class="n1" points="${pt(o, o)} ${pt(o + a, o)} ${pt(o + a / 2, 0)}"/><polygon class="n1" points="${pt(o, o + a)} ${pt(o + a, o + a)} ${pt(o + a / 2, o + a + s)}"/>`;
      body += `<polygon class="n2" points="${pt(o, o)} ${pt(o, o + a)} ${pt(0, o + a / 2)}"/><polygon class="n2" points="${pt(o + a, o)} ${pt(o + a, o + a)} ${pt(o + a + s, o + a / 2)}"/>`;
    } else if (shape === "cylinder") {
      const r = d.radius,
        h = d.height,
        c = 2 * Math.PI * r;
      w = c;
      hh = h + 4 * r;
      body = `<rect class="n1" x="0" y="${2 * r}" width="${c}" height="${h}"/><circle class="n3" cx="${c / 2}" cy="${r}" r="${r}"/><circle class="n3" cx="${c / 2}" cy="${3 * r + h}" r="${r}"/>`;
    } else {
      // 圓錐：側面攤開是扇形（半徑是斜邊，弧長是底面圓周），底面的圓接在弧的中間
      const r = d.radius,
        s = Math.sqrt(d.height * d.height + r * r),
        angle = (2 * Math.PI * r) / s;
      const at = (t) => [s * Math.sin(t), s * Math.cos(t)];
      const pts = [[0, 0]];
      for (let i = 0; i <= 48; i++) pts.push(at(-angle / 2 + (angle * i) / 48));
      pts.push([0, s + 2 * r], [r, s + r], [-r, s + r]);
      const xs = pts.map((p) => p[0]),
        ys = pts.map((p) => p[1]);
      const x0 = Math.min(...xs),
        y0 = Math.min(...ys);
      w = Math.max(...xs) - x0;
      hh = Math.max(...ys) - y0;
      const [ax, ay] = at(-angle / 2),
        [bx, by] = at(angle / 2);
      body = `<path class="n1" d="M${pt(-x0, -y0)} L${pt(ax - x0, ay - y0)} A${s} ${s} 0 ${angle > Math.PI ? 1 : 0} 0 ${pt(bx - x0, by - y0)} Z"/><circle class="n3" cx="${-x0}" cy="${s + r - y0}" r="${r}"/>`;
    }
    const pad = Math.max(w, hh) * 0.04;
    return `<svg viewBox="${pt(-pad, -pad)} ${pt(w + 2 * pad, hh + 2 * pad).replace(",", " ")}" role="img" aria-label="展開圖">${body}</svg>`;
  }
  function solidHTML(v, title, caption) {
    const S = SOLIDS[v.shape];
    const d = v.dims ? v.dims : SOLID_DEFAULT[v.shape];
    const unit = v.unit ? esc(v.unit) : "";
    let model,
      k,
      flat = 1;
    if (v.shape === "cube" || v.shape === "cuboid") {
      const l = v.shape === "cube" ? d.edge : d.length,
        w = v.shape === "cube" ? d.edge : d.width,
        h = v.shape === "cube" ? d.edge : d.height;
      // 摺起來的盒子畫大一點；攤開的展開圖比較大，攤開時整個縮小到放得進畫面
      k = 190 / Math.max(l, w, h);
      flat = Math.min(1, 280 / ((2 * w + 2 * h) * k), 440 / ((l + 2 * h) * k));
      model = boxModel(l * k, w * k, h * k);
    } else if (v.shape === "prism") {
      k = 190 / Math.max(d.edge, d.height);
      model = prismModel(d.edge * k, d.height * k);
    } else if (v.shape === "pyramid") {
      k = 190 / Math.max(d.edge, d.height);
      model = pyramidModel(d.edge * k, d.height * k);
    } else if (v.shape === "cylinder") {
      k = 190 / Math.max(2 * d.radius, d.height);
      model = cylinderModel(d.radius * k, d.height * k);
    } else {
      k = 190 / Math.max(2 * d.radius, d.height);
      model = coneModel(d.radius * k, d.height * k);
    }
    const facts = S.count
      ? `<span>面 <b>${S.count[0]}</b> 個</span><span>邊 <b>${S.count[1]}</b> 條</span><span>頂點 <b>${S.count[2]}</b> 個</span>`
      : v.shape === "cylinder"
        ? "<span>上下 2 個圓形的底面</span><span>1 個彎曲的側面（攤開是長方形）</span>"
        : "<span>1 個圓形的底面</span><span>1 個彎曲的側面（攤開是扇形）</span><span>1 個頂點</span>";
    const dims = v.dims ? `<p class="lsv-solid-dims">${S.dims.map((x) => `${DIM_NAME[x]} ${fmt(v.dims[x])}${unit}`).join(" · ")}</p>` : "";
    const net = v.net !== false;
    const button = !net
      ? ""
      : S.fold
        ? '<button type="button" class="lsv-toggle secondary small" data-lsv-fold aria-pressed="false">攤開成展開圖</button>'
        : '<button type="button" class="lsv-toggle secondary small" data-lsv-net aria-expanded="false">看展開圖</button>';
    const panel = net && !S.fold ? `<div class="lsv-net" hidden>${netSVG(v.shape, d)}</div>` : "";
    return `<figure class="lsv lsv-solid lsv-${v.shape}">${title}<div class="lsv-solid-wrap"><div class="lsv-solid-scene" tabindex="0" role="img" aria-label="${S.name}的立體圖，可以拖曳或用方向鍵轉動" data-lsv-solid><div class="lsv-3d" style="--rx:${VIEW.rx}deg;--ry:${VIEW.ry}deg${flat < 1 ? `;--flat:${Math.round(flat * 1000) / 1000}` : ""}" data-rx="${VIEW.rx}" data-ry="${VIEW.ry}">${model}</div></div>${panel}</div><p class="lsv-solid-facts"><b>${S.name}</b>${facts}</p>${dims}<div class="lsv-actions">${button}<span class="lsv-solid-hint">拖曳或用方向鍵轉一轉</span><span class="visually-hidden lsv-solid-live" aria-live="polite"></span></div>${caption}</figure>`;
  }
  function html(v) {
    if (!v || validate(v).length) return "";
    const title = v.title ? `<figcaption class="lsv-title">${esc(v.title)}</figcaption>` : "";
    const caption = v.caption ? `<p class="lsv-caption">${esc(v.caption)}</p>` : "";
    if (v.type === "solid") return solidHTML(v, title, caption);
    if (v.type === "formula")
      return `<figure class="lsv lsv-formula">${title}<p class="lsv-eq">${esc(v.formula)}</p>${caption}</figure>`;
    if (v.type === "steps")
      return `<figure class="lsv lsv-steps">${title}<ol class="lsv-flow">${v.items
        .map(
          (it, i) =>
            `<li><b class="lsv-n" aria-hidden="true">${i + 1}</b><span class="lsv-step">${esc(it.label)}</span>${it.note ? `<small>${esc(it.note)}</small>` : ""}</li>`,
        )
        .join("")}</ol>${caption}</figure>`;
    if (v.type === "fork")
      return `<figure class="lsv lsv-fork">${title}<div class="lsv-cause"><small>共同的原因</small><b>${esc(v.from)}</b></div><ul class="lsv-effects" style="--n:${v.to.length}">${v.to
        .map((t) => `<li><span class="visually-hidden">造成：</span>${esc(t)}</li>`)
        .join("")}</ul><p class="lsv-not"><span>${esc(v.between || "彼此不是誰造成誰")}</span></p>${caption}</figure>`;
    if (v.type === "bars") {
      const unit = v.unit ? esc(v.unit) : "";
      const values = v.items.map((it) => it.value);
      const top = Math.max(...values, 0);
      const max = num(v.max) ? v.max : top || 1;
      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      // 同一份資料畫兩次：縱軸從 cut 開始 vs 從 0 開始
      if (num(v.cut)) {
        const hi = Math.max(max, top);
        return `<figure class="lsv lsv-bars lsv-compare">${title}<div class="lsv-panels"><div class="lsv-panel lsv-cut"><p class="lsv-panel-title">縱軸從 ${fmt(v.cut)} 開始畫</p>${columns(v, v.cut, hi, true)}</div><div class="lsv-panel"><p class="lsv-panel-title">縱軸從 0 開始畫</p>${columns(v, 0, hi, false)}</div></div>${caption}</figure>`;
      }
      const marks = (v.marks || []).map((m) => ({ value: m.value, label: m.label }));
      const keys = marks.map(
        (m, k) => `<span><i class="lsv-key m${k}" aria-hidden="true"></i>${esc(m.label)}</span>`,
      );
      // 平均分一分：一開始只看到原本的長條，先猜一猜；按下去以後才出現平均線、多的和少的
      const even = Boolean(v.average) && values.some((x) => Math.abs(x - mean) > 1e-9);
      let head = keys.length ? `<p class="lsv-legend">${keys.join("")}</p>` : "";
      if (even) {
        marks.push({ value: mean, avg: true });
        const avgKeys = [
          `<span class="k-avg"><i class="lsv-key avg" aria-hidden="true"></i>平均<span class="k-num"> ${fmt(mean)}${unit}</span></span>`,
          '<span class="k-avg"><i class="lsv-key extra" aria-hidden="true"></i>比平均多</span>',
          '<span class="k-avg"><i class="lsv-key gap" aria-hidden="true"></i>比平均少</span>',
        ];
        const u = v.unit ? esc(v.unit.trim()) : "";
        // 先猜：點一個數字就開始分；分完才看得出猜得對不對
        const chips = guesses(values, mean)
          .map(
            (x) =>
              `<button type="button" class="lsv-guess" data-lsv-guess="${Math.abs(x - mean) < 1e-9 ? 1 : 0}" aria-pressed="false">${fmt(x)}${unit}</button>`,
          )
          .join("");
        head = keys.length
          ? `<p class="lsv-legend">${keys.concat(avgKeys).join("")}</p>`
          : `<div class="lsv-head"><div class="lsv-swap"><p class="lsv-ask">猜猜看：把多的分給少的，每一個會變成多少${u}？</p><p class="lsv-legend">${avgKeys.join("")}</p></div><div class="lsv-guesses" role="group" aria-label="猜一個答案">${chips}</div></div>`;
      }
      // 分完以後的那一句話：寫在說明文字的位置（先佔好位置，圖不會跳動），也念給螢幕閱讀器聽
      const done = `每一個都變成 ${fmt(mean)}${unit}，這就是平均數。`;
      const toggle = even
        ? `<div class="lsv-actions"><button type="button" class="lsv-toggle secondary small" data-lsv-toggle data-done="${done}">平均分一分</button><span class="visually-hidden lsv-live" aria-live="polite"></span></div>`
        : "";
      const foot = even ? `<div class="lsv-foot">${caption}<p class="lsv-result" aria-hidden="true">${done}</p></div>` : caption;
      return `<figure class="lsv lsv-bars${even ? " lsv-avg" : ""}">${title}${head}${barRows(v, marks, mean, max, even)}${toggle}${foot}</figure>`;
    }
    return `<figure class="lsv lsv-parts">${title}<ul class="lsv-rows">${v.items
      .map((it) => {
        const grid = cells(it.part, it.whole);
        const w = clamp((it.part / it.whole) * 100);
        return `<li><span class="lsv-label">${esc(it.label)}</span>${grid || `<span class="lsv-track" aria-hidden="true"><span class="lsv-bar"><span class="lsv-fill" style="width:${f1(w)}${seg(0, w)}"></span></span></span>`}<span class="lsv-value">${fmt(it.part)} / ${fmt(it.whole)}<b>${pct(it.part, it.whole)}</b></span>${it.note ? `<small class="lsv-note">${esc(it.note)}</small>` : ""}</li>`;
      })
      .join("")}</ul>${caption}</figure>`;
  }
  // 「平均分一分」和「猜猜看」：App 和匯出的上課 HTML 都用這一段。
  // 匯出時會把整個函式放進檔案裡，所以這裡只能用參數和瀏覽器內建的東西。
  function wire(doc) {
    const flip = (fig, on, guess) => {
      fig.classList.toggle("leveled", on);
      const button = fig.querySelector("[data-lsv-toggle]");
      if (button) button.textContent = on ? "看原本的樣子" : "平均分一分";
      fig.querySelectorAll("[data-lsv-guess]").forEach((b) => {
        b.setAttribute("aria-pressed", String(on && b === guess));
        b.disabled = on;
      });
      const done = (button && button.getAttribute("data-done")) || "";
      const verdict = guess ? (guess.getAttribute("data-lsv-guess") === "1" ? "猜對了！" : "差一點！") : "";
      const out = fig.querySelector(".lsv-result");
      if (out) out.textContent = on ? verdict + done : done;
      const live = fig.querySelector(".lsv-live");
      if (live) live.textContent = on ? verdict + done : "回到原本的樣子，可以再猜一次。";
      // 點了猜的數字以後，焦點交給「看原本的樣子」（猜的按鈕這時不能按）
      if (guess && button) button.focus();
    };
    doc.addEventListener("click", (event) => {
      const t =
        event.target && event.target.closest ? event.target.closest("[data-lsv-toggle], [data-lsv-guess]") : null;
      const fig = t && t.closest(".lsv");
      if (!fig) return;
      if (t.hasAttribute("data-lsv-guess")) {
        if (!fig.classList.contains("leveled")) flip(fig, true, t);
        return;
      }
      flip(fig, !fig.classList.contains("leveled"), null);
    });
    // 立體圖形：拖曳或方向鍵轉動；正方體、長方體攤開成展開圖；其他形狀打開旁邊的展開圖
    const turnTo = (o, rx, ry) => {
      rx = Math.max(-89, Math.min(89, rx));
      ry = ry % 360;
      o.setAttribute("data-rx", String(Math.round(rx * 10) / 10));
      o.setAttribute("data-ry", String(Math.round(ry * 10) / 10));
      o.style.setProperty("--rx", Math.round(rx * 10) / 10 + "deg");
      o.style.setProperty("--ry", Math.round(ry * 10) / 10 + "deg");
    };
    const turn = (o, dx, dy) => turnTo(o, (parseFloat(o.getAttribute("data-rx")) || 0) - dy, (parseFloat(o.getAttribute("data-ry")) || 0) + dx);
    doc.addEventListener("pointerdown", (event) => {
      const scene = event.target && event.target.closest ? event.target.closest("[data-lsv-solid]") : null;
      const o = scene && scene.querySelector(".lsv-3d");
      if (!o || (event.pointerType === "mouse" && event.button !== 0)) return;
      let x = event.clientX,
        y = event.clientY;
      o.classList.add("dragging");
      try {
        scene.setPointerCapture(event.pointerId);
      } catch (_) {
        // 沒有 pointer capture 也可以轉
      }
      const move = (e) => {
        turn(o, (e.clientX - x) * 0.6, (e.clientY - y) * 0.6);
        x = e.clientX;
        y = e.clientY;
      };
      const up = () => {
        o.classList.remove("dragging");
        scene.removeEventListener("pointermove", move);
        scene.removeEventListener("pointerup", up);
        scene.removeEventListener("pointercancel", up);
      };
      scene.addEventListener("pointermove", move);
      scene.addEventListener("pointerup", up);
      scene.addEventListener("pointercancel", up);
    });
    doc.addEventListener("keydown", (event) => {
      const scene = event.target && event.target.closest ? event.target.closest("[data-lsv-solid]") : null;
      const o = scene && scene.querySelector(".lsv-3d");
      const step = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] }[event.key];
      if (!o || !step) return;
      event.preventDefault();
      event.stopPropagation();
      turn(o, step[0], step[1]);
    });
    doc.addEventListener("click", (event) => {
      const b = event.target && event.target.closest ? event.target.closest("[data-lsv-fold], [data-lsv-net]") : null;
      const fig = b && b.closest(".lsv");
      if (!fig) return;
      const live = fig.querySelector(".lsv-solid-live");
      if (b.hasAttribute("data-lsv-fold")) {
        const o = fig.querySelector(".lsv-3d");
        const flat = !o.classList.contains("is-flat");
        o.classList.toggle("is-flat", flat);
        // 攤開時從上面看；摺回去時回到原本的角度
        if (flat) {
          o.setAttribute("data-back", o.getAttribute("data-rx") + "," + o.getAttribute("data-ry"));
          turnTo(o, -72, 0);
        } else {
          const back = (o.getAttribute("data-back") || "-22,-35").split(",").map(Number);
          turnTo(o, back[0], back[1]);
        }
        b.textContent = flat ? "摺回去" : "攤開成展開圖";
        b.setAttribute("aria-pressed", String(flat));
        if (live) live.textContent = flat ? "攤開了：這就是展開圖。同一個顏色的兩個面，摺起來會相對。" : "摺回去了。";
        return;
      }
      const net = fig.querySelector(".lsv-net");
      if (!net) return;
      const open = net.hidden;
      net.hidden = !open;
      b.textContent = open ? "收起展開圖" : "看展開圖";
      b.setAttribute("aria-expanded", String(open));
      if (live) live.textContent = open ? "旁邊是展開圖，顏色和立體圖一樣。" : "";
    });
  }
  // 匯出的上課 HTML 用的樣式（App 裡用 css/app.css）
  const CSS =
    ".lsv{margin:24px 0;padding:20px 22px;border:1px solid #d0ded9;border-radius:14px;background:#fbfdfc}.lsv-title{font-weight:700;margin-bottom:12px}.lsv-eq{margin:0;font-size:clamp(24px,3vw,32px);font-weight:700;text-align:center;letter-spacing:.04em}" +
    ".lsv-rows{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:fit-content(8em) minmax(0,1fr) auto;gap:14px}.lsv-rows>li{grid-column:1/-1;display:grid;grid-template-columns:5em minmax(0,1fr) 6.5em;grid-template-columns:subgrid;align-items:center;row-gap:2px}.lsv-label{font-weight:700;line-height:1.35}" +
    ".lsv-track{position:relative;height:18px;border-radius:9px;background:#e3ebe8;overflow:hidden}.lsv-bar{position:absolute;inset:0}.lsv-fill,.lsv-extra,.lsv-gap{position:absolute;top:0;bottom:0;left:0}.lsv-fill,.lsv-extra{background:#36715b;border-radius:0 9px 9px 0}.lsv-row.over .lsv-fill{border-radius:0}" +
    ".lsv-extra{transform-origin:left;transition:transform .5s .3s}.lsv-extra:after{content:'';position:absolute;inset:0;border-radius:inherit;background:#f5c84c;opacity:0;transition:opacity .3s .8s}.lsv.leveled .lsv-extra{transform:scaleX(0);transition:transform .6s .4s}.lsv.leveled .lsv-extra:after{opacity:1;transition-delay:0s}" +
    ".lsv-gap{border:2px dashed #8dbcb0;border-left:0;border-radius:0 9px 9px 0}.lsv-add{position:absolute;top:-2px;right:-2px;bottom:-2px;left:-10px;border-radius:0 9px 9px 0;background:#f5c84c;transform:scaleX(0);transform-origin:left;transition:transform .45s}.lsv.leveled .lsv-add{transform:none;transition:transform .6s .8s}" +
    ".lsv-avg .lsv-gap,.lsv-avg .lsv-markline.avg{opacity:0;transition:opacity .3s .8s}.lsv-avg.leveled .lsv-gap,.lsv-avg.leveled .lsv-markline.avg{opacity:1;transition-delay:0s}" +
    ".lsv-head{margin:0 0 12px}.lsv-swap{display:grid}.lsv-swap>*{grid-area:1/1;align-self:center;margin:0}.lsv-ask{font-weight:700;color:#41645c;transition:opacity .25s .85s}.lsv-guesses{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.lsv-guess{border-radius:999px;padding:6px 16px;font-weight:700;background:#fff;border:1.5px solid #8dbcb0;color:#36715b}.lsv-guess:disabled{cursor:default;opacity:.55}.lsv-guess[aria-pressed=true]{opacity:1;border-color:#c9952e;background:#fdf7e7;color:#5c3d07}.lsv.leveled .lsv-guess[data-lsv-guess='1']{opacity:1;background:#36715b;border-color:#36715b;color:#fff;transition:background .2s 1.35s,color .2s 1.35s,opacity .2s 1.35s}.lsv-guess{position:relative}.lsv.leveled .lsv-guess[data-lsv-guess='1']:after,.lsv.leveled .lsv-guess[aria-pressed=true][data-lsv-guess='0']:after{content:'✓';position:absolute;top:-8px;right:-6px;width:20px;height:20px;line-height:20px;border-radius:50%;background:#1f5148;color:#fff;font-size:12px;text-align:center;animation:lsvfade .2s 1.35s backwards}.lsv.leveled .lsv-guess[aria-pressed=true][data-lsv-guess='0']:after{content:'✕';background:#c9952e}@keyframes lsvfade{from{opacity:0}}.lsv-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}.lsv-avg .k-num{opacity:0;transition:opacity .15s}.lsv-avg.leveled .k-num{opacity:1;transition:opacity .3s 1.35s}.lsv-foot{display:grid;margin:14px 0 0}.lsv-foot>*{grid-area:1/1;margin:0}.lsv-foot .lsv-caption{transition:opacity .2s}.lsv.leveled .lsv-foot .lsv-caption{opacity:0;transition:opacity .2s 1.2s}.lsv-result{font-weight:700;color:#7a520c;opacity:0;transition:opacity .15s}.lsv.leveled .lsv-result{opacity:1;transition:opacity .3s 1.35s}.lsv-head .lsv-legend,.lsv-avg .k-avg{opacity:0;visibility:hidden;transition:opacity .25s .8s,visibility 0s 1.05s}.lsv.leveled .lsv-ask{opacity:0;transition-delay:0s}.lsv.leveled .lsv-head .lsv-legend,.lsv-avg.leveled .k-avg{opacity:1;visibility:visible;transition:opacity .3s .15s,visibility 0s 0s}" +
    ".lsv-rows>.lsv-guides{grid-column:2;display:block;position:relative;z-index:1;margin:-7px 0}.lsv-markline{position:absolute;top:0;bottom:0;width:0;margin-left:-1px;border-left:3px dashed #8a5a0e;filter:drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff)}.lsv-markline.m1{border-left:3px dotted #2f6c8f}.lsv-markline.avg{border-left:2px solid #7a520c}" +
    ".lsv-value.v-swap{display:inline-grid}.v-swap>span{grid-area:1/1;transition:opacity .2s}.v-mean{opacity:0;color:#7a520c}.lsv.leveled .v-raw{opacity:0;transition-delay:1.35s}.lsv.leveled .v-mean{opacity:1;transition-delay:1.35s}" +
    ".lsv-legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin:0 0 12px;color:#53645f;font-weight:700}.lsv-key{display:inline-block;width:20px;margin-right:6px;border-top:3px dashed #8a5a0e;vertical-align:middle}.lsv-key.m1{border-top:3px dotted #2f6c8f}.lsv-key.avg{border-top:2px solid #7a520c}.lsv-key.extra,.lsv-key.gap{height:12px;border-radius:3px}.lsv-key.extra{border:0;background:#f5c84c}.lsv-key.gap{border:2px dashed #8dbcb0}" +
    ".lsv-value{font-weight:700;white-space:nowrap}.lsv-value b{margin-left:8px;color:#36715b}.lsv-note{grid-column:2/-1;color:#53645f;font-size:.85em}.lsv-bars .lsv-note{grid-column:1;grid-row:2;align-self:start}.lsv-parts .lsv-rows{grid-template-columns:fit-content(8em) auto auto;justify-content:start}.lsv-parts .lsv-track{width:220px}.lsv-cells{display:grid;grid-template-columns:repeat(10,14px);gap:4px}.lsv-cells i{width:14px;height:14px;border-radius:4px;border:1.5px solid #9db8ae}.lsv-cells i.on{background:#36715b;border-color:#36715b}.lsv-caption{margin:14px 0 0;color:#41645c}" +
    ".lsv-panels{display:grid;grid-template-columns:1fr 1fr;gap:18px}.lsv-panel{min-width:0;padding:14px;border:1px solid #d0ded9;border-radius:10px;background:#fff}.lsv-cut{background:#fdf7e7;border-color:#e6c88a}.lsv-panel-title{margin:0;font-weight:700;color:#41645c}.lsv-cut .lsv-panel-title{color:#8a5a0e}" +
    ".lsv-cols{--plot-h:150px;--gutter:2.6em;position:relative;display:grid;grid-template-columns:repeat(var(--n,2),minmax(0,1fr));gap:0 12px;padding:2.4em 8px 0 calc(var(--gutter) + 12px)}.lsv-axis{position:absolute;top:2.4em;left:0;right:0;height:var(--plot-h)}.lsv-axis:before{content:'';position:absolute;top:-8px;bottom:0;left:var(--gutter);border-left:2px solid #34504b}.lsv-axis span{position:absolute;left:var(--gutter);right:0;height:0;border-top:1px dashed #c5d3ce}.lsv-axis span:first-child{border-top:2px solid #34504b}.lsv-axis em{position:absolute;right:calc(100% + 8px);top:-.72em;font-style:normal;font-size:.85em;color:#53645f;line-height:1.4;white-space:nowrap}" +
    ".lsv-cols.cut .lsv-axis:after{content:'';position:absolute;left:calc(var(--gutter) - 9px);bottom:8px;width:20px;height:14px;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 14'%3E%3Cpath d='M0 6 20 2v6L0 12Z' fill='%23fdf7e7'/%3E%3Cpath d='M0 6 20 2M0 12 20 8' fill='none' stroke='%2334504b' stroke-width='1.8'/%3E%3C/svg%3E\") center/contain no-repeat}" +
    ".lsv-colwrap{display:grid;grid-template-rows:var(--plot-h) auto;min-width:0}.lsv-colname{grid-row:2;margin-top:6px;text-align:center;font-weight:700}.lsv-plotcol{grid-row:1;position:relative}.lsv-col{position:absolute;left:0;right:0;bottom:0;width:min(56px,72%);height:var(--h);margin:0 auto;border-radius:6px 6px 0 0;background:#36715b}.lsv-colval{position:absolute;left:-50%;right:-50%;bottom:calc(var(--h) + 4px);text-align:center;font-weight:700;white-space:nowrap}.lsv-cols.many .lsv-colval{left:0;right:0;white-space:normal;font-size:.85em}" +
    ".lsv-actions{margin:12px 0 0}.lsv-flow{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:10px}.lsv-flow li{flex:1 1 140px;padding:12px;border:1px solid #b8cbc3;border-radius:10px;background:#fff}.lsv-n{display:inline-block;margin-right:6px;color:#36715b}.lsv-flow small{display:block;color:#53645f}" +
    ".lsv-cause{max-width:240px;margin:0 auto;padding:10px;border:2px solid #36715b;border-radius:10px;text-align:center}.lsv-cause small,.lsv-cause b{display:block}.lsv-effects{list-style:none;margin:16px 0 0;padding:0;display:grid;grid-template-columns:repeat(var(--n),1fr);gap:12px}.lsv-effects li{padding:10px;border:1px solid #b8cbc3;border-radius:10px;background:#fff;text-align:center}.lsv-not{margin:10px 0 0;text-align:center;color:#8a5a0e;font-weight:700}.visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}" +
    "@media(max-width:650px){.lsv-guess{padding:6px 12px}.lsv-rows{grid-template-columns:fit-content(4.5em) minmax(0,1fr) auto;column-gap:10px}.lsv-parts .lsv-rows{grid-template-columns:minmax(0,1fr) auto}.lsv-parts .lsv-label,.lsv-parts .lsv-value{grid-row:1}.lsv-parts .lsv-track,.lsv-parts .lsv-cells{grid-row:2;grid-column:1/-1;width:auto}.lsv-parts .lsv-note{grid-row:3;grid-column:1/-1}.lsv-panels{grid-template-columns:1fr}.lsv-cols{--plot-h:130px}}" +
    ".lsv-solid-wrap{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px}.lsv-solid-scene{position:relative;flex:1 1 280px;max-width:520px;height:300px;perspective:900px;touch-action:none;cursor:grab;border-radius:12px;outline-offset:3px;-webkit-user-select:none;user-select:none}.lsv-solid-scene:active{cursor:grabbing}" +
    ".lsv-3d{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;transform:rotateX(var(--rx,-22deg)) rotateY(var(--ry,-35deg)) scale3d(var(--sc,1),var(--sc,1),var(--sc,1));transition:transform .7s cubic-bezier(.2,.8,.2,1)}.lsv-3d.is-flat{--sc:var(--flat,1)}.lsv-3d.dragging{transition:none}" +
    ".lsv-face{position:absolute;box-sizing:border-box;transform-style:preserve-3d;border:2px solid #174d47;background:rgba(141,188,176,.42);transition:transform 1s cubic-bezier(.2,.8,.2,1)}.lsv-face.c2{background:rgba(245,200,76,.45)}.lsv-face.c3{background:rgba(240,164,130,.45)}" +
    ".lsv-face.lsv-poly{border:0;background:none}.lsv-poly svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.lsv-poly polygon{fill:rgba(141,188,176,.42);stroke:#174d47;stroke-width:2;vector-effect:non-scaling-stroke;stroke-linejoin:round}.lsv-poly.c2 polygon{fill:rgba(245,200,76,.45)}.lsv-poly.c3 polygon{fill:rgba(240,164,130,.45)}" +
    ".lsv-face.lsv-strip{border:0}.lsv-sliver{clip-path:polygon(50% 0,100% 100%,0 100%)}.lsv-face.lsv-cap{border-radius:50%}" +
    ".f-front{transform-origin:50% 0;transform:rotateX(90deg)}.f-back,.f-top{transform-origin:50% 100%;transform:rotateX(-90deg)}.f-left{transform-origin:100% 50%;transform:rotateY(90deg)}.f-right{transform-origin:0 50%;transform:rotateY(-90deg)}" +
    ".lsv-3d.is-flat .f-front,.lsv-3d.is-flat .f-back,.lsv-3d.is-flat .f-top,.lsv-3d.is-flat .f-left,.lsv-3d.is-flat .f-right{transform:none}" +
    ".lsv-net{flex:1 1 220px;max-width:320px}.lsv-net[hidden]{display:none}.lsv-net svg{display:block;width:100%;height:auto;max-height:300px}.lsv-net rect,.lsv-net polygon,.lsv-net circle,.lsv-net path{stroke:#174d47;stroke-width:2;vector-effect:non-scaling-stroke;stroke-linejoin:round}.lsv-net .n1{fill:rgba(141,188,176,.42)}.lsv-net .n2{fill:rgba(245,200,76,.45)}.lsv-net .n3{fill:rgba(240,164,130,.45)}" +
    ".lsv-solid-facts{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 16px;margin:12px 0 0}.lsv-solid-facts b{color:#174d47}.lsv-solid-dims{margin:4px 0 0;text-align:center;color:#53645f}.lsv-solid .lsv-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 16px}.lsv-solid-hint{color:#53645f;font-size:.85em}" +
    "@media(prefers-reduced-motion:reduce){.lsv-3d,.lsv-face{transition:none}}" +
    "@media print{.lsv-actions{display:none}}";
  L.Visual = { html, wire, CSS, SOLIDS };
})(typeof window !== "undefined" ? window : globalThis);
