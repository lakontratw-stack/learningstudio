// 電影課〈製作小書看見臺灣〉（2026-12-10）：一張書桌上，一本小書從無到有，一鏡到底。
// 六個步驟 → 選主題 → 研究問題 → 目錄和需要的資料 → 蒐集資料、記錄出處 → 分工和進度 → 動手做、呈現方式 → 展示會 → 製作紀錄、班級圖書館。
// 例子用「臺灣的高山」（課本的例子之一）；步驟、出處欄位、呈現方式、蒐集方式和好的做法，用的是 A–H 卷同一份表格的說法。
(function BookFilm(g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  if (!L.Film) return;
  const { clamp, lerp, smooth, rng } = L.Film.kit;

  const TOPIC = "臺灣的高山";
  const QUESTION = "為什麼臺灣有這麼多高山？";
  const FLOW = ["選擇研究主題", "提出研究問題", "規劃目錄", "蒐集資料、記錄出處", "編排、裝訂成書", "舉辦展示會"];
  const MAKE = ["把負責的資料準備齊全", "取下小書內頁附件", "把資料貼上或寫在對應頁面", "照組裝說明裝訂完成"];
  const NOTES = ["桃園的埤塘", "雅美族的名稱", "墾丁的珊瑚礁", "魯凱族的石板屋", "臺灣的烏魚季", TOPIC];
  const SUBQ = ["高山主要分布在哪裡？", "高山如何形成？"];
  const TOC = ["高山的照片", "高山在哪裡", "為什麼有這麼多高山", "我的發現"];
  const WAYS = [
    ["實體書籍", "閱讀書本"],
    ["新聞或報紙", "看新聞報導"],
    ["上網查找", "用網路搜尋"],
    ["實地踏查", "親自到現場觀察、拍照、訪問"],
  ];
  const SOURCES = [
    ["實體書籍", "作者、書名、出版時間、出版社"],
    ["新聞報導", "作者、日期、標題、報紙名稱"],
    ["網路資料", "網站名稱、網址、查詢日期"],
    ["自己拍的照片", "拍攝者、拍攝時間"],
  ];
  const SHOW = [
    ["地圖", "說明位置在哪裡"],
    ["照片", "讓讀者看到外觀"],
    ["文字解說", "說明原因或過程"],
    ["新聞報導", "了解最近發生的事"],
  ];
  const MAKE_LINES = [["把負責的資料", "準備齊全"], ["取下小書內頁附件"], ["把資料貼上或", "寫在對應頁面"], ["照組裝說明", "裝訂完成"]];
  const SHOW_LINES = [["說明位置", "在哪裡"], ["讓讀者", "看到外觀"], ["說明原因", "或過程"], ["了解最近", "發生的事"]];
  const TEAM = [
    ["小華", "查閱資料", "#f5c84c"],
    ["小美", "整理文字", "#7fc4a8"],
    ["阿明", "繪製地圖", "#9fb8e8"],
  ];
  const INK = "#10302c";

  function create() {
    let UI = 1,
      TALL = false;
    const FAM = '"Studio Serif","Songti TC","Noto Serif TC","Noto Serif CJK TC","PMingLiU",serif';
    const font = (px, bold) => `${bold ? 700 : 500} ${Math.round(px)}px ${FAM}`;
    const poly = (ctx, pts) => {
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
    };
    const rrect = (ctx, x, y, w, h, r) => {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
    };
    // 畫面上的字（桌子是深色的：淺色字、深色的邊）
    function label(ctx, x, y, t, size, color = "#fff4dc", o = {}) {
      ctx.font = font(size, o.bold);
      ctx.textAlign = o.align || "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(2, size * 0.26);
      ctx.strokeStyle = o.halo || "rgba(22,13,7,.82)";
      ctx.strokeText(t, x, y);
      ctx.fillStyle = color;
      ctx.fillText(t, x, y);
    }
    // 紙上的字（紙的座標：一個單位 = 100）
    function text(c, x, y, t, size, color = INK, o = {}) {
      c.font = font(size, o.bold);
      c.textAlign = o.align || "left";
      c.textBaseline = "middle";
      c.fillStyle = color;
      c.fillText(t, x, y);
    }
    function lines(c, x, y, w, n, gap, col = "rgba(16,48,44,.2)") {
      c.strokeStyle = col;
      c.lineWidth = 4;
      c.lineCap = "round";
      for (let i = 0; i < n; i++) {
        c.beginPath();
        c.moveTo(x, y + i * gap);
        c.lineTo(x + w * (i === n - 1 ? 0.62 : 1), y + i * gap);
        c.stroke();
      }
    }
    function check(c, x, y, s, col = "#3a8174") {
      c.strokeStyle = col;
      c.lineWidth = s * 0.17;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(x - s * 0.4, y);
      c.lineTo(x - s * 0.1, y + s * 0.3);
      c.lineTo(x + s * 0.45, y - s * 0.35);
      c.stroke();
    }

    // ---------- 紙：3D 空間裡的長方形，內容用紙自己的座標畫 ----------
    // A 左上、B 右上、D 左下（C 自己算）
    function sheet(ctx, v, A, B, D, o, draw) {
      const a = o.a === undefined ? 1 : o.a;
      if (a <= 0.01) return null;
      const C = [B[0] + D[0] - A[0], B[1] + D[1] - A[1], B[2] + D[2] - A[2]];
      const pa = v.project(A),
        pb = v.project(B),
        pc = v.project(C),
        pd = v.project(D);
      if (!pa || !pb || !pc || !pd) return null;
      ctx.save();
      ctx.globalAlpha *= a;
      if (o.shadow) {
        // 影子：檯燈在後上方，紙浮得越高，影子越淡、越往前
        const sh = (p) => v.project([p[0] + p[2] * 0.22 + 0.05, p[1] - p[2] * 0.3 - 0.07, 0.003]);
        const s = [A, B, C, D].map(sh);
        if (s.every(Boolean)) {
          ctx.fillStyle = `rgba(8,4,2,${0.42 / (1 + (o.lift || 0) * 1.4)})`;
          poly(ctx, s);
          ctx.fill();
        }
      }
      poly(ctx, [pa, pb, pc, pd]);
      ctx.fillStyle = o.bg || "#fffdf8";
      ctx.fill();
      if (o.line !== false) {
        ctx.strokeStyle = o.line || "rgba(16,48,44,.22)";
        ctx.lineWidth = UI;
        ctx.stroke();
      }
      if (draw) {
        const W = Math.max(1, o.W || 100),
          H = Math.max(1, o.H || 100);
        ctx.save();
        poly(ctx, [pa, pb, pc, pd]);
        ctx.clip();
        ctx.transform((pb[0] - pa[0]) / W, (pb[1] - pa[1]) / W, (pd[0] - pa[0]) / H, (pd[1] - pa[1]) / H, pa[0], pa[1]);
        draw(ctx, W, H);
        ctx.restore();
      }
      ctx.restore();
      return { pa, pb, pc, pd };
    }
    // 卡片：平放（rot 是轉幾度）或立起來（tilt 90）
    function card(ctx, v, c, draw) {
      const r = ((c.rot || 0) * Math.PI) / 180,
        tl = ((c.tilt || 0) * Math.PI) / 180;
      const ux = Math.cos(r),
        uy = Math.sin(r);
      // 卡片的「往下」：平放時朝向鏡頭（−y），立起來時朝下（−z）
      const dx = Math.sin(r) * Math.cos(tl),
        dy = -Math.cos(r) * Math.cos(tl),
        dz = -Math.sin(tl);
      const z = c.z === undefined ? 0.01 : c.z;
      const hw = c.w / 2,
        hh = c.h / 2;
      const at = (s, t) => [c.x + ux * s + dx * t, c.y + uy * s + dy * t, z + dz * t];
      return sheet(ctx, v, at(-hw, -hh), at(hw, -hh), at(-hw, hh), { a: c.a, bg: c.bg, line: c.line, shadow: c.shadow !== false && !((c.tilt || 0) > 1), lift: z, W: c.w * 100, H: c.h * 100 }, draw);
    }
    // 立體書的效果：底邊固定在 (x, y, z)，從平躺（0 度）立起來（90 度）
    const pop = (x, y, z, w, h, tau, extra) => {
      const t = (tau * Math.PI) / 180;
      return { x, y: y + (h / 2) * Math.cos(t), z: z + (h / 2) * Math.sin(t), w, h, tilt: tau, ...extra };
    };

    // ---------- 小圖 ----------
    // 臺灣（有輪廓資料就畫真的輪廓），長寬比照實際
    function miniMap(c, x, y, w, h, hi) {
      c.fillStyle = "#cfe3ee";
      c.fillRect(x, y, w, h);
      const D = L.LandData;
      if (!D || !D.outline) return;
      const k = Math.min(w / 2.2, h / 3.7),
        ox = x + w / 2,
        oy = y + h / 2;
      const M = (lon, lat) => [ox + (lon - 120.95) * 0.917 * k, oy - (lat - 23.65) * k];
      c.fillStyle = "#a9c98a";
      c.beginPath();
      D.outline.forEach(([lon, lat], i) => {
        const [px, py] = M(lon, lat);
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      });
      c.closePath();
      c.fill();
      if (!hi) return;
      // 高山（中央山脈一帶）和玉山
      c.strokeStyle = "rgba(128,82,44,.9)";
      c.lineWidth = k * 0.16;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      [
        [121.62, 24.62],
        [121.32, 24.3],
        [121.12, 23.7],
        [120.97, 23.1],
        [120.85, 22.4],
      ].forEach(([lon, lat], i) => {
        const [px, py] = M(lon, lat);
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      });
      c.stroke();
      const [yx, yy] = M(120.957, 23.47);
      c.fillStyle = "#d2522e";
      c.beginPath();
      c.moveTo(yx, yy - k * 0.2);
      c.lineTo(yx + k * 0.14, yy + k * 0.06);
      c.lineTo(yx - k * 0.14, yy + k * 0.06);
      c.closePath();
      c.fill();
    }
    function mountainPhoto(c, x, y, w, h) {
      const gr = c.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, "#8fbde3");
      gr.addColorStop(1, "#e6eff4");
      c.fillStyle = gr;
      c.fillRect(x, y, w, h);
      c.fillStyle = "#71879a";
      c.beginPath();
      c.moveTo(x, y + h * 0.8);
      c.lineTo(x + w * 0.28, y + h * 0.32);
      c.lineTo(x + w * 0.46, y + h * 0.56);
      c.lineTo(x + w * 0.68, y + h * 0.2);
      c.lineTo(x + w, y + h * 0.66);
      c.lineTo(x + w, y + h);
      c.lineTo(x, y + h);
      c.closePath();
      c.fill();
      c.fillStyle = "#f4f6f8";
      c.beginPath();
      c.moveTo(x + w * 0.68, y + h * 0.2);
      c.lineTo(x + w * 0.6, y + h * 0.32);
      c.lineTo(x + w * 0.66, y + h * 0.3);
      c.lineTo(x + w * 0.72, y + h * 0.34);
      c.lineTo(x + w * 0.77, y + h * 0.3);
      c.closePath();
      c.fill();
      c.fillStyle = "#56815a";
      c.fillRect(x, y + h * 0.84, w, h * 0.16);
    }
    // 拼板舟和小島（雅美族那一組的海報）
    function boatPic(c, x, y, w, h) {
      c.fillStyle = "#bfe0ee";
      c.fillRect(x, y, w, h);
      c.fillStyle = "#6c9a6a";
      c.beginPath();
      c.ellipse(x + w * 0.7, y + h * 0.42, w * 0.22, h * 0.16, 0, 0, 6.283);
      c.fill();
      c.fillStyle = "#fffdf8";
      c.beginPath();
      c.moveTo(x + w * 0.1, y + h * 0.7);
      c.quadraticCurveTo(x + w * 0.4, y + h * 0.86, x + w * 0.7, y + h * 0.7);
      c.lineTo(x + w * 0.64, y + h * 0.62);
      c.quadraticCurveTo(x + w * 0.4, y + h * 0.72, x + w * 0.16, y + h * 0.62);
      c.closePath();
      c.fill();
      c.strokeStyle = "#b8342a";
      c.lineWidth = Math.max(2, h * 0.025);
      c.beginPath();
      c.moveTo(x + w * 0.2, y + h * 0.68);
      c.quadraticCurveTo(x + w * 0.4, y + h * 0.78, x + w * 0.62, y + h * 0.68);
      c.stroke();
    }
    // 埤塘（桃園那一組的海報）
    function pondPic(c, x, y, w, h) {
      c.fillStyle = "#b9d39a";
      c.fillRect(x, y, w, h);
      c.fillStyle = "#6fa6c9";
      for (const [px, py, r] of [
        [0.25, 0.3, 0.14],
        [0.62, 0.26, 0.11],
        [0.45, 0.66, 0.16],
        [0.8, 0.62, 0.1],
      ]) {
        c.beginPath();
        c.ellipse(x + w * px, y + h * py, w * r, h * r * 0.9, 0.3, 0, 6.283);
        c.fill();
      }
    }
    // 臉（正面）／後腦勺（背對鏡頭）
    function face(c, x, y, r, hair, back) {
      c.save();
      c.fillStyle = back ? hair : "#f6d8b8";
      c.strokeStyle = "rgba(16,48,44,.65)";
      c.lineWidth = Math.max(1, r * 0.08);
      c.beginPath();
      c.arc(x, y, r, 0, 6.283);
      c.fill();
      c.stroke();
      if (!back) {
        c.fillStyle = hair;
        c.beginPath();
        c.arc(x, y, r, Math.PI * 1.02, Math.PI * 1.98);
        c.quadraticCurveTo(x, y - r * 0.35, x - r, y - r * 0.05);
        c.fill();
        c.fillStyle = INK;
        c.beginPath();
        c.arc(x - r * 0.34, y + r * 0.08, r * 0.1, 0, 6.283);
        c.arc(x + r * 0.34, y + r * 0.08, r * 0.1, 0, 6.283);
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = Math.max(1, r * 0.08);
        c.beginPath();
        c.arc(x, y + r * 0.22, r * 0.26, 0.25, Math.PI - 0.25);
        c.stroke();
      }
      c.restore();
    }

    // ---------- 書桌（深色的木頭，檯燈照在中間） ----------
    function desk(ctx, v, info) {
      const { w, h } = info;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#1e150f");
      bg.addColorStop(1, "#0e0906");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const T = [
        [-12, -7],
        [12, -7],
        [12, 7],
        [-12, 7],
      ].map(([x, y]) => v.project([x, y, 0]));
      if (!T.every(Boolean)) return;
      const F = [
        [-12, -7, 0],
        [12, -7, 0],
        [12, -7, -0.7],
        [-12, -7, -0.7],
      ].map((p) => v.project(p));
      if (F.every(Boolean)) {
        poly(ctx, F);
        ctx.fillStyle = "#38261a";
        ctx.fill();
      }
      poly(ctx, T);
      ctx.fillStyle = "#5a3e2a";
      ctx.fill();
      ctx.save();
      poly(ctx, T);
      ctx.clip();
      // 木紋
      const r = rng("desk-grain");
      for (let k = 0; k < 36; k++) {
        const y0 = -7 + ((k + r() * 0.7) * 14) / 36;
        ctx.strokeStyle = `rgba(26,12,4,${0.1 + r() * 0.14})`;
        ctx.lineWidth = (0.6 + r() * 1.6) * UI;
        ctx.beginPath();
        const ph = r() * 6;
        for (let s = 0; s <= 12; s++) {
          const x = -12 + s * 2;
          const p = v.project([x, y0 + Math.sin(s * 0.7 + ph) * 0.07, 0.001]);
          if (!p) continue;
          if (s) ctx.lineTo(p[0], p[1]);
          else ctx.moveTo(p[0], p[1]);
        }
        ctx.stroke();
      }
      // 檯燈的光
      const c0 = v.project([0.4, 0.9, 0]),
        c1 = v.project([10.4, 0.9, 0]);
      if (c0 && c1) {
        const R = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) * 1.15;
        const gr = ctx.createRadialGradient(c0[0], c0[1], 0, c0[0], c0[1], R);
        gr.addColorStop(0, "rgba(255,206,140,.34)");
        gr.addColorStop(0.45, "rgba(255,190,120,.12)");
        gr.addColorStop(1, "rgba(0,0,0,.32)");
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }

    // ---------- 小書：三個跨頁，會翻頁、會合起來 ----------
    function gutter(c, W, H, side) {
      const gr = side === "L" ? c.createLinearGradient(W, 0, W * 0.84, 0) : c.createLinearGradient(0, 0, W * 0.16, 0);
      gr.addColorStop(0, "rgba(90,60,30,.24)");
      gr.addColorStop(1, "rgba(90,60,30,0)");
      c.fillStyle = gr;
      if (side === "L") c.fillRect(W * 0.84, 0, W * 0.16, H);
      else c.fillRect(0, 0, W * 0.16, H);
    }
    function fadeIn(c, s, fn) {
      if (s <= 0.01) return;
      c.save();
      c.globalAlpha *= s;
      fn();
      c.restore();
    }
    const PAGES = {
      title(c, W, H, st) {
        const s = smooth(0.78, 1, st.pick || 0);
        if (s < 1) text(c, W / 2, H * 0.4, "書名", 30, `rgba(16,48,44,${0.22 * (1 - s)})`, { align: "center", bold: true });
        fadeIn(c, s, () => {
          text(c, W / 2, 52, "看見臺灣", 24, "#ad3b1a", { align: "center", bold: true });
          text(c, W / 2, 96, TOPIC, 36, INK, { align: "center", bold: true });
          mountainPhoto(c, W * 0.12, 132, W * 0.76, 128);
          text(c, W / 2, 298, "第三組", 20, "#5b6e69", { align: "center" });
        });
      },
      question(c, W, H, st) {
        const s = st.qpage || 0;
        lines(c, 26, s > 0.01 ? 170 : 60, W - 52, s > 0.01 ? 5 : 8, 32, "rgba(16,48,44,.12)");
        fadeIn(c, s, () => {
          text(c, 26, 42, "研究問題", 22, "#ad3b1a", { bold: true });
          text(c, 26, 88, "為什麼臺灣", 28, INK, { bold: true });
          text(c, 26, 128, "有這麼多高山？", 28, INK, { bold: true });
        });
      },
      toc(c, W, H, st) {
        const t = st.toc || 0;
        fadeIn(c, smooth(0, 0.3, t), () => text(c, 22, 44, "目錄", 30, INK, { bold: true }));
        TOC.forEach((e, i) => {
          fadeIn(c, smooth(0.25 + i * 0.17, 0.42 + i * 0.17, t), () => {
            text(c, 22, 104 + i * 56, `${i + 1}　${e}`, 20, INK);
            c.strokeStyle = "rgba(16,48,44,.22)";
            c.setLineDash([3, 6]);
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(22, 124 + i * 56);
            c.lineTo(W - 24, 124 + i * 56);
            c.stroke();
            c.setLineDash([]);
          });
        });
      },
      needs(c, W, H, st) {
        const t = st.needs || 0;
        fadeIn(c, smooth(0, 0.25, t), () => text(c, 24, 44, "需要的資料", 26, INK, { bold: true }));
        ["照片", "地圖", "文字資料"].forEach((name, i) => {
          fadeIn(c, smooth(0.15 + i * 0.25, 0.4 + i * 0.25, t), () => {
            const y = 96 + i * 76;
            if (i === 0) mountainPhoto(c, 24, y, 64, 48);
            else if (i === 1) miniMap(c, 24, y, 64, 48, true);
            else {
              c.fillStyle = "#f3eee2";
              c.fillRect(24, y, 64, 48);
              lines(c, 32, y + 12, 48, 3, 12, "rgba(16,48,44,.35)");
            }
            text(c, 104, y + 24, name, 24, INK, { bold: i === 1 });
            if (i === 1) check(c, W - 44, y + 22, 34);
          });
        });
      },
      photo(c, W, H, st) {
        const p = st.paste || 0;
        text(c, 22, 36, "1　高山的照片", 22, INK, { bold: true });
        fadeIn(c, smooth(0, 0.4, p), () => mountainPhoto(c, 22, 60, W - 44, 140));
        fadeIn(c, smooth(0.3, 0.6, p), () => {
          lines(c, 22, 228, W - 44, 3, 30);
          text(c, 22, 318, "照片：小美拍攝", 16, "#5b6e69");
        });
      },
      map(c, W, H, st) {
        const p = st.paste || 0;
        text(c, 22, 36, "2　高山在哪裡", 22, INK, { bold: true });
        fadeIn(c, smooth(0.2, 0.6, p), () => miniMap(c, 22, 56, 112, 152, true));
        fadeIn(c, smooth(0.4, 0.75, p), () => lines(c, 148, 72, W - 172, 5, 28));
        text(c, 22, 236, "3　為什麼有這麼多高山", 19, INK, { bold: true });
        fadeIn(c, smooth(0.6, 1, p), () => lines(c, 22, 268, W - 44, 3, 26));
      },
    };
    const SPREADS = [
      ["title", "question"],
      ["toc", "needs"],
      ["photo", "map"],
    ];
    function cover(c, W, H) {
      c.fillStyle = "#2f5d50";
      c.fillRect(0, 0, W, H);
      c.strokeStyle = "rgba(245,200,76,.7)";
      c.lineWidth = 3;
      c.strokeRect(12, 12, W - 24, H - 24);
      text(c, W / 2, 62, "看見臺灣", 26, "#f5c84c", { align: "center", bold: true });
      text(c, W / 2, 108, TOPIC, 34, "#fffdf8", { align: "center", bold: true });
      c.fillStyle = "#fffdf8";
      c.fillRect(W * 0.15, 140, W * 0.7, 118);
      mountainPhoto(c, W * 0.15 + 6, 146, W * 0.7 - 12, 106);
      text(c, W / 2, 298, "第三組", 20, "#d8e6df", { align: "center" });
    }
    const TH = 1.15; // 展示桌的高度
    const BOOTH_HW = 1.9,
      BOOTH_HH = 0.8;
    const BOOTHS = [
      { t: "雅美族的名稱", col: "#7a5a8a", hair: "#3b2a20", L: [-5.6, 3.6], T: [-4.1, 3.6], pic: boatPic },
      { t: TOPIC, col: "#2f5d50", hair: "#2a1d15", L: [0, 3.6], T: [0, 3.6], pic: null },
      { t: "桃園的埤塘", col: "#2d5f86", hair: "#4a3424", L: [5.6, 3.6], T: [4.1, 3.6], pic: pondPic },
    ];
    const boothAt = (i) => (TALL ? BOOTHS[i].T : BOOTHS[i].L);
    const SHELF = { L: [7.2, 4.4], T: [5.2, 4.6] };
    const shelfAt = () => (TALL ? SHELF.T : SHELF.L);
    const SLOT = { dx: 1.35, z: 2.3, s: 0.33 };
    function booklet(ctx, v, st) {
      const a = st.book || 0;
      if (a < 0.01) return;
      const closed = clamp(st.closed || 0),
        toExpo = st.toExpo || 0,
        toShelf = st.toShelf || 0;
      const [bx, by] = boothAt(1);
      const eh = TH * smooth(0.05, 0.75, st.expo || 0);
      let cx = lerp(0, bx, toExpo),
        cy = lerp(0.3, by - 0.12, toExpo),
        cz = lerp(0.02, eh + 0.02, toExpo) + Math.sin(toExpo * Math.PI) * 1.4 * (st.expo || 0),
        s = lerp(1, 0.42, toExpo);
      const f = smooth(0, 1, toShelf);
      if (f > 0) {
        const [sx0, sy0] = shelfAt();
        cx = lerp(cx, sx0 + SLOT.dx, f);
        cy = lerp(cy, sy0 - 0.08, f);
        cz = lerp(cz, SLOT.z, f) + Math.sin(f * Math.PI) * 2.2;
        s = lerp(s, SLOT.s, f);
      }
      const pw = 2.6 * s,
        ph = 3.4 * s;
      if (closed > 0.999) {
        card(ctx, v, { x: cx, y: cy, z: cz, w: pw, h: ph, tilt: 90 * smooth(0.45, 0.95, toShelf), a, bg: "#2f5d50", line: "rgba(0,0,0,.4)" }, cover);
        const k = smooth(0.88, 1, toShelf);
        if (k > 0.01) {
          const p = v.project([cx + pw / 2 + 0.75, cy - 0.05, cz]);
          if (p) {
            ctx.save();
            ctx.globalAlpha *= k * a;
            label(ctx, p[0], p[1], "← 我們的小書", 15 * UI, "#f5c84c", { align: "left", bold: true });
            ctx.restore();
          }
        }
        return;
      }
      const sx = cx - (pw / 2) * closed; // 書脊
      const top = cy + ph / 2,
        bot = cy - ph / 2;
      const O = (bg, shadow) => ({ a, bg, shadow, lift: cz, W: 260, H: 340, line: "rgba(16,48,44,.18)" });
      const pg = (id, side) => (c, W, H) => {
        PAGES[id](c, W, H, st);
        gutter(c, W, H, side);
      };
      const flat = (x0, id, side) => sheet(ctx, v, [x0, top, cz], [x0 + pw, top, cz], [x0, bot, cz], O("#fffdf6", true), pg(id, side));
      // 書頁的厚度
      const thick = [
        [sx - pw * (1 - closed) + 0.04, top - 0.03],
        [sx + pw + 0.04, top - 0.03],
        [sx + pw + 0.04, bot - 0.05],
        [sx - pw * (1 - closed) + 0.04, bot - 0.05],
      ].map(([x, y]) => v.project([x, y, cz - 0.005]));
      if (thick.every(Boolean)) {
        ctx.save();
        ctx.globalAlpha *= a;
        poly(ctx, thick);
        ctx.fillStyle = "#d6c8ac";
        ctx.fill();
        ctx.restore();
      }
      const sp = clamp(st.spread || 0, 0, SPREADS.length - 1);
      const s0 = Math.min(SPREADS.length - 1, Math.floor(sp + 1e-6)),
        fr = sp - s0,
        s1 = Math.min(SPREADS.length - 1, s0 + 1);
      if (closed > 0.001) {
        // 合起來：左半邊翻到右邊，封面在它的背面
        flat(sx, SPREADS[s0][1], "R");
        const th = Math.PI * (1 - closed);
        const ex = sx + pw * Math.cos(th),
          ez = cz + 0.01 + pw * Math.sin(th);
        if (th > Math.PI / 2) sheet(ctx, v, [ex, top, ez], [sx, top, cz + 0.01], [ex, bot, ez], O("#fffdf6"), pg(SPREADS[s0][0], "L"));
        else sheet(ctx, v, [sx, top, cz + 0.01], [ex, top, ez], [sx, bot, cz + 0.01], O("#2f5d50"), cover);
        return;
      }
      flat(sx - pw, SPREADS[s0][0], "L");
      flat(sx, SPREADS[fr > 0.001 ? s1 : s0][1], "R");
      if (fr > 0.001) {
        // 翻頁：右頁翻到左邊（θ 從 0 到 π）
        const th = fr * Math.PI;
        const ex = sx + pw * Math.cos(th),
          ez = cz + 0.01 + pw * Math.sin(th);
        if (th < Math.PI / 2) sheet(ctx, v, [sx, top, cz + 0.01], [ex, top, ez], [sx, bot, cz + 0.01], O("#fffdf6"), pg(SPREADS[s0][1], "R"));
        else sheet(ctx, v, [ex, top, ez], [sx, top, cz + 0.01], [ex, bot, ez], O("#fffdf6"), pg(SPREADS[s1][0], "L"));
      }
    }

    // ---------- 1. 六個步驟、學過的主題（便利貼） ----------
    function roadmap(ctx, v, st) {
      const a = st.road || 0;
      if (a < 0.01) return;
      FLOW.forEach((t, i) => {
        const s = smooth(i / 7, i / 7 + 0.25, a);
        const [x, y] = TALL ? [i < 3 ? -8.0 : -4.8, 2.4 - (i % 3) * 1.6] : [-10.0 + (i % 3) * 2.95, i < 3 ? 1.5 : -0.1];
        card(ctx, v, { x, y, w: 2.85, h: 1.2, rot: i % 2 ? 1.4 : -1.4, z: 0.03, a: s, bg: "#fdf6e3" }, (c, W, H) => {
          c.fillStyle = "#174d47";
          c.beginPath();
          c.arc(38, H / 2, 23, 0, 6.283);
          c.fill();
          text(c, 38, H / 2 + 1, String(i + 1), 26, "#fffdf8", { align: "center", bold: true });
          text(c, 72, H / 2, t, t.length > 7 ? 21 : 24, INK, { bold: true });
        });
      });
    }
    const NOTE_AT = {
      L: [
        [-6.6, 2.9, -7],
        [-7.1, 0.6, 5],
        [-6.3, -1.7, -4],
        [6.4, -1.6, 6],
        [7.0, 0.7, -5],
        [6.2, 2.9, 4],
      ],
      T: [
        [-2.9, 4.4, -6],
        [2.6, 4.9, 5],
        [-3.2, -3.4, 4],
        [3.0, -3.7, -5],
        [-0.9, 6.6, 3],
        [2.9, -5.6, -4],
      ],
    };
    const NOTE_COL = ["#fce9a8", "#cfe8d6", "#f9d3c7", "#d8e2f6", "#ece0f7", "#fce9a8"];
    function notes(ctx, v, st) {
      const a = st.notes || 0,
        pick = st.pick || 0;
      if (a < 0.01) return;
      const at = TALL ? NOTE_AT.T : NOTE_AT.L;
      NOTES.forEach((t, i) => {
        const chosen = i === NOTES.length - 1;
        let show = smooth(i / 7, i / 7 + 0.3, a) * (chosen ? 1 - smooth(0.85, 1, pick) : 1 - 0.75 * smooth(0, 0.4, pick));
        if (show < 0.01) return;
        let [x, y, rot] = at[i];
        let z = 0.04;
        if (chosen && pick > 0) {
          // 飛到小書的書名頁
          const k = smooth(0.05, 0.85, pick);
          x = lerp(x, -1.3, k);
          y = lerp(y, 0.3, k);
          rot = lerp(rot, 0, k);
          z += Math.sin(k * Math.PI) * 1.6;
        }
        card(ctx, v, { x, y, w: 2.5, h: 1.45, rot, z, a: show, bg: NOTE_COL[i], line: "rgba(0,0,0,.1)" }, (c, W, H) => {
          c.fillStyle = "rgba(0,0,0,.06)";
          c.fillRect(0, 0, W, 22);
          text(c, W / 2, H / 2 + 8, t, t.length > 5 ? 30 : 34, INK, { align: "center", bold: true });
          if (chosen && (st.star || 0) > 0.01) {
            c.save();
            c.globalAlpha *= st.star;
            text(c, W - 30, 40, "★", 34, "#d2522e", { align: "center", bold: true });
            c.restore();
          }
        });
      });
    }
    // ---------- 2. 研究問題 ----------
    function questionCards(ctx, v, st) {
      const a = st.qcard || 0;
      if (a < 0.01) return;
      const turn = st.qturn || 0;
      const [x, y] = TALL ? [-3.0, 4.7] : [-5.6, 2.0];
      // 翻面：先變窄，換成問題，再變寬
      const flipW = Math.abs(Math.cos(turn * Math.PI));
      card(ctx, v, { x, y, w: Math.max(0.05, 3.9 * flipW), h: 2.0, rot: -3, z: 0.06 + Math.sin(turn * Math.PI) * 0.8, a, bg: turn > 0.5 ? "#fff6e0" : "#fffdf8" }, (c, W, H) => {
        if (turn < 0.5) {
          text(c, 24, 42, "主題", 26, "#5b6e69", { bold: true });
          text(c, 24, 108, TOPIC, 50, INK, { bold: true });
          text(c, 24, 168, "範圍很大……", 24, "#8a5a3c");
        } else {
          text(c, 24, 40, "研究問題", 26, "#ad3b1a", { bold: true });
          text(c, 24, 108, QUESTION, 31, INK, { bold: true });
          text(c, 24, 166, "用「為什麼」問", 22, "#5b6e69");
        }
      });
      const n = st.qneeds || 0;
      if (n < 0.01) return;
      const at = TALL
        ? [
            [2.6, 4.45, -3],
            [2.3, 3.2, 3],
          ]
        : [
            [4.5, 1.3, -3],
            [4.85, 0.05, 3],
          ];
      SUBQ.forEach((t, i) => {
        const s = smooth(i * 0.35, i * 0.35 + 0.5, n);
        const [qx, qy, rot] = at[i];
        card(ctx, v, { x: qx, y: qy, w: 3.25, h: 1.05, rot, z: 0.04, a: s, bg: "#e8f4ee" }, (c, W, H) => {
          text(c, W / 2, H / 2, t, 27, "#174d47", { align: "center", bold: true });
        });
      });
    }
    // ---------- 3. 照片和地圖：哪一個說得清楚位置？ ----------
    function choiceCards(ctx, v, st) {
      const a = st.choice || 0;
      if (a < 0.01) return;
      const pickMap = st.chooseMap || 0;
      const sA = smooth(0, 0.6, a),
        sB = smooth(0.3, 1, a);
      card(ctx, v, { x: 4.3, y: 2.8, w: 2.9, h: 2.1, rot: 4, z: 0.04, a: sA * (1 - 0.5 * pickMap) }, (c, W, H) => {
        mountainPhoto(c, 14, 14, W - 28, H - 70);
        text(c, W / 2, H - 30, "風景照片", 28, INK, { align: "center", bold: true });
      });
      card(ctx, v, { x: 6.0, y: 0.2, w: 2.5, h: 3.1, rot: -3, z: 0.04 + 0.5 * Math.sin(pickMap * Math.PI * 0.5), a: sB }, (c, W, H) => {
        miniMap(c, 14, 14, W - 28, H - 76, true);
        text(c, W / 2, H - 32, "地圖", 30, INK, { align: "center", bold: true });
        fadeIn(c, smooth(0.5, 0.9, pickMap), () => check(c, W - 44, 46, 64));
      });
    }
    // ---------- 4. 蒐集資料的方式、資料出處表 ----------
    function icon(c, i, x, y, s) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      if (i === 0) {
        c.fillStyle = "#3a8174";
        c.fillRect(-26, -34, 52, 68);
        c.fillStyle = "#fffdf8";
        c.fillRect(-16, -22, 32, 7);
        c.fillRect(-16, -10, 24, 5);
      } else if (i === 1) {
        c.fillStyle = "#ebe5d5";
        c.fillRect(-32, -32, 64, 64);
        c.fillStyle = INK;
        c.fillRect(-25, -25, 50, 10);
        c.fillStyle = "rgba(16,48,44,.4)";
        for (let k = 0; k < 3; k++) c.fillRect(-25, -8 + k * 13, 50, 5);
      } else if (i === 2) {
        c.fillStyle = "#4f625d";
        rrect(c, -36, -28, 72, 52, 6);
        c.fill();
        c.fillStyle = "#d4eaf3";
        c.fillRect(-30, -22, 60, 40);
        c.fillStyle = "#4f625d";
        c.fillRect(-12, 24, 24, 8);
      } else {
        c.fillStyle = "#454545";
        rrect(c, -34, -20, 68, 46, 7);
        c.fill();
        c.fillStyle = "#cfd8de";
        c.beginPath();
        c.arc(0, 3, 14, 0, 6.283);
        c.fill();
        c.fillStyle = "#454545";
        c.fillRect(-12, -29, 24, 11);
      }
      c.restore();
    }
    function wayCards(ctx, v, st) {
      const a = st.channels || 0;
      if (a < 0.01) return;
      WAYS.forEach(([name, how], i) => {
        const s = smooth(i / 5, i / 5 + 0.3, a);
        const x = i % 2 ? -4.8 : -8.0,
          y = i < 2 ? 1.75 : -0.55;
        card(ctx, v, { x, y, w: 2.95, h: 2.05, rot: i % 3 ? 2 : -2, z: 0.04, a: s }, (c, W, H) => {
          icon(c, i, 52, 62, 1);
          text(c, 104, 46, name, name.length > 4 ? 28 : 31, INK, { bold: true });
          const parts = how.length > 7 ? [how.slice(0, 5), how.slice(5)] : [how];
          parts.forEach((p, k) => text(c, 22, 132 + k * 32, p, 23, "#34504b"));
        });
      });
    }
    function sourceTable(ctx, v, st) {
      const a = st.srcTable || 0;
      if (a < 0.01) return;
      card(ctx, v, { x: 5.6, y: 0.75, w: 5.2, h: 3.9, rot: -2, z: 0.05, a: smooth(0, 0.2, a) }, (c, W, H) => {
        text(c, 22, 38, "資料出處表", 32, INK, { bold: true });
        const top = 72,
          rh = (H - top - 12) / SOURCES.length;
        SOURCES.forEach(([kind, fields], i) => {
          const y = top + i * rh;
          c.strokeStyle = "rgba(16,48,44,.16)";
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(16, y);
          c.lineTo(W - 16, y);
          c.stroke();
          text(c, 24, y + rh * 0.32, kind, 26, "#ad3b1a", { bold: true });
          fadeIn(c, smooth(0.15 + i * 0.2, 0.32 + i * 0.2, a), () => text(c, 24, y + rh * 0.72, fields, 26, INK));
        });
      });
    }
    // ---------- 5. 分工和進度 ----------
    function team(ctx, v, st) {
      const a = st.team || 0;
      if (a < 0.01) return;
      const at = TALL
        ? [
            [-7.0, 3.6],
            [-4.9, 3.95],
            [-2.8, 3.6],
          ]
        : [
            [-8.2, 1.4],
            [-6.0, 1.75],
            [-3.8, 1.4],
          ];
      TEAM.forEach(([who, role, col], i) => {
        const s = smooth(i / 4, i / 4 + 0.35, a);
        const [x, y] = at[i];
        card(ctx, v, { x, y, w: 1.95, h: 2.6, rot: (i - 1) * 3, z: 0.04, a: s }, (c, W, H) => {
          c.fillStyle = col;
          c.fillRect(0, 0, W, 22);
          face(c, W / 2, 92, 46, "#3b2a20");
          text(c, W / 2, 168, who, 26, "#5b6e69", { align: "center", bold: true });
          text(c, W / 2, 214, role, 28, INK, { align: "center", bold: true });
          fadeIn(c, smooth(0.4, 0.9, st.check || 0), () => check(c, W - 36, 50, 44));
        });
      });
      const k = st.check || 0;
      if (k > 0.05) {
        const p = v.project(TALL ? [-4.9, 1.75, 0.05] : [-6.0, -0.35, 0.05]);
        if (p) {
          ctx.save();
          ctx.globalAlpha *= smooth(0.3, 0.9, k);
          label(ctx, p[0], p[1], "互相溝通，把成果整合起來", 15 * UI, "#fff4dc", { bold: true });
          ctx.restore();
        }
      }
    }
    function calendar(ctx, v, st) {
      const a = st.cal || 0;
      if (a < 0.01) return;
      const late = st.late || 0,
        fix = st.replan || 0;
      card(ctx, v, { x: 6.2, y: 1.3, w: 4.7, h: 3.5, rot: 2, z: 0.05, a }, (c, W, H) => {
        text(c, 22, 36, "製作進度（12 月）", 28, INK, { bold: true });
        const gx = 18,
          gw = W - 36,
          cw = gw / 5,
          hy = 76,
          top = 96,
          ch = (H - top - 14) / 2;
        ["一", "二", "三", "四", "五"].forEach((d, i) => text(c, gx + cw * (i + 0.5), hy, d, 20, "#5b6e69", { align: "center" }));
        for (let r = 0; r < 2; r++)
          for (let k = 0; k < 5; k++) {
            const day = 15 + r * 7 + k;
            const x = gx + cw * k,
              y = top + ch * r;
            if (day === 22 && late > 0.01) {
              c.fillStyle = `rgba(210,82,46,${0.28 * late * (1 - fix)})`;
              c.fillRect(x + 2, y + 2, cw - 4, ch - 6);
            }
            c.strokeStyle = "rgba(16,48,44,.14)";
            c.lineWidth = 2;
            c.strokeRect(x + 2, y + 2, cw - 4, ch - 6);
            text(c, x + 10, y + 18, String(day), 18, "#5b6e69");
          }
        const bar = (t, d0, d1, row, col) => {
          const x0 = gx + cw * d0 + 6,
            x1 = gx + cw * (d1 + 1) - 6,
            y = top + ch * row + ch * 0.62;
          c.fillStyle = col;
          rrect(c, x0, y - 14, Math.max(8, x1 - x0), 28, 8);
          c.fill();
          text(c, x0 + 8, y, t, 18, "#fffdf8", { bold: true });
        };
        bar("查資料", 0, 4, 0, "#3a8174");
        bar("查資料", 0, lerp(0, 1, fix), 1, late > 0.5 && fix < 0.5 ? "#d2522e" : "#3a8174");
        bar("整理文字", lerp(1, 2, fix), lerp(2, 3, fix), 1, "#5a62b0");
        bar("裝訂", lerp(3, 4, fix), 4, 1, "#ad7a2a");
        fadeIn(c, smooth(0.5, 0.9, late) * (1 - smooth(0, 0.3, fix)), () => text(c, W - 22, 36, "還沒查完！", 24, "#ad3b1a", { align: "right", bold: true }));
        fadeIn(c, smooth(0.5, 0.9, fix), () => text(c, W - 22, 36, "一起調整", 24, "#174d47", { align: "right", bold: true }));
      });
    }
    // ---------- 6. 製作步驟、呈現方式 ----------
    function stepCards(ctx, v, st) {
      const a = st.steps || 0;
      if (a < 0.01) return;
      MAKE_LINES.forEach((parts, i) => {
        const s = smooth(i / 5, i / 5 + 0.28, a);
        const [x, y] = TALL ? [i % 2 ? -1.5 : -5.5, i < 2 ? 6.4 : 4.6] : [i % 2 ? -4.4 : -8.0, i < 2 ? 1.6 : 0.0];
        card(ctx, v, { x, y, w: 3.4, h: 1.4, rot: i % 2 ? 1.5 : -1.5, z: 0.04, a: s, bg: "#f6f1e4" }, (c, W, H) => {
          c.fillStyle = "#174d47";
          c.beginPath();
          c.arc(42, H / 2, 25, 0, 6.283);
          c.fill();
          text(c, 42, H / 2 + 1, String(i + 1), 28, "#fffdf8", { align: "center", bold: true });
          parts.forEach((p, k) => text(c, 80, H / 2 + (k - (parts.length - 1) / 2) * 34, p, 26, INK, { bold: true }));
        });
      });
    }
    function methodCards(ctx, v, st) {
      const a = st.methods || 0;
      if (a < 0.01) return;
      const why = st.methodWhy || 0,
        hi = st.methodHi || 0;
      SHOW.forEach(([name], i) => {
        const s = smooth(i / 5, i / 5 + 0.3, a);
        const [x, y] = TALL ? [i % 2 ? 1.8 : -1.8, i < 2 ? 5.0 : -3.7] : [i < 2 ? -5.6 : 5.6, i % 2 ? -1.1 : 2.1];
        const focus = i === 2 ? hi : 0;
        card(ctx, v, { x, y, w: 3.3, h: 2.3, rot: i % 2 ? 3 : -3, z: 0.04 + focus * 0.45, a: s * (i === 2 ? 1 : 1 - 0.45 * hi) }, (c, W, H) => {
          if (i === 0) miniMap(c, 16, 16, 112, H - 32, true);
          else if (i === 1) mountainPhoto(c, 16, 16, 112, H - 32);
          else if (i === 2) {
            c.fillStyle = "#f3eee2";
            c.fillRect(16, 16, 112, H - 32);
            lines(c, 28, 44, 88, 6, 26, "rgba(16,48,44,.35)");
          } else {
            c.fillStyle = "#ebe5d5";
            c.fillRect(16, 16, 112, H - 32);
            c.fillStyle = INK;
            c.fillRect(26, 28, 92, 18);
            lines(c, 28, 70, 88, 5, 24, "rgba(16,48,44,.35)");
          }
          text(c, 146, 52, name, name.length > 2 ? 32 : 36, i === 2 && hi > 0.5 ? "#ad3b1a" : INK, { bold: true });
          fadeIn(c, why, () => SHOW_LINES[i].forEach((p, k) => text(c, 146, 116 + k * 36, p, 25, "#34504b")));
          fadeIn(c, smooth(0.5, 0.9, hi) * (i === 2 ? 1 : 0), () => check(c, W - 36, H - 40, 50));
        });
      });
    }
    // ---------- 7. 展示會（立體書：攤位從桌面立起來） ----------
    let heads = [];
    function person(ctx, v, x, y, z, hgt, col, hair, tau, a, back) {
      const t = (tau * Math.PI) / 180;
      const up = [0, Math.cos(t), Math.sin(t)];
      const at = (k) => v.project([x + up[0] * k, y + up[1] * k, z + up[2] * k]);
      const b = v.project([x, y, z]),
        hd = at(hgt * 0.84),
        sh = at(hgt * 0.64),
        side = v.project([x + 1, y, z]);
      if (!b || !hd || !sh || !side) return null;
      const s = Math.hypot(side[0] - b[0], side[1] - b[1]);
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = col;
      ctx.strokeStyle = "rgba(16,48,44,.55)";
      ctx.lineWidth = Math.max(1, s * 0.03);
      ctx.beginPath();
      ctx.moveTo(b[0] - s * 0.4, b[1]);
      ctx.lineTo(sh[0] - s * 0.36, sh[1] + s * 0.08);
      ctx.quadraticCurveTo(sh[0], sh[1] - s * 0.16, sh[0] + s * 0.36, sh[1] + s * 0.08);
      ctx.lineTo(b[0] + s * 0.4, b[1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      face(ctx, hd[0], hd[1], s * 0.27, back ? "#6a4a34" : hair, back);
      ctx.restore();
      return { x: hd[0], y: hd[1], r: s * 0.27, s };
    }
    function boothBox(ctx, v, x, y, h, a, col) {
      if (h < 0.02) return;
      const hw = BOOTH_HW,
        hh = BOOTH_HH;
      const Q = (pts) => pts.map((p) => v.project(p));
      const top = Q([
        [x - hw, y + hh, h],
        [x + hw, y + hh, h],
        [x + hw, y - hh, h],
        [x - hw, y - hh, h],
      ]);
      const front = Q([
        [x - hw, y - hh, h],
        [x + hw, y - hh, h],
        [x + hw, y - hh, 0],
        [x - hw, y - hh, 0],
      ]);
      const band = Q([
        [x - hw, y - hh, h],
        [x + hw, y - hh, h],
        [x + hw, y - hh, Math.max(0, h - 0.24)],
        [x - hw, y - hh, Math.max(0, h - 0.24)],
      ]);
      ctx.save();
      ctx.globalAlpha *= a;
      const cam = v.pos[0];
      const sideAt = cam < x - hw ? x - hw : cam > x + hw ? x + hw : null;
      if (sideAt !== null) {
        const sd = Q([
          [sideAt, y + hh, h],
          [sideAt, y - hh, h],
          [sideAt, y - hh, 0],
          [sideAt, y + hh, 0],
        ]);
        if (sd.every(Boolean)) {
          poly(ctx, sd);
          ctx.fillStyle = "#cdbf9f";
          ctx.fill();
        }
      }
      if (front.every(Boolean)) {
        poly(ctx, front);
        ctx.fillStyle = "#efe4cb";
        ctx.fill();
      }
      if (band.every(Boolean)) {
        poly(ctx, band);
        ctx.fillStyle = col;
        ctx.fill();
      }
      if (top.every(Boolean)) {
        poly(ctx, top);
        ctx.fillStyle = "#f7efdc";
        ctx.fill();
        ctx.strokeStyle = "rgba(16,48,44,.2)";
        ctx.lineWidth = UI;
        ctx.stroke();
      }
      ctx.restore();
    }
    function expoBack(ctx, v, st) {
      heads = [];
      const e = st.expo || 0;
      if (e < 0.01) return;
      const a = smooth(0, 0.3, e),
        tau = 90 * smooth(0.1, 0.85, e),
        h = TH * smooth(0.05, 0.75, e);
      BOOTHS.forEach((b, i) => {
        const [x, y] = boothAt(i);
        // 海報板（在桌子後面）
        card(ctx, v, pop(x - (i === 1 ? -0.35 : 0.35), y + BOOTH_HH + 0.3, h + 0.05, 3.0, 1.75, tau, { a, bg: "#fffdf6", line: "rgba(0,0,0,.25)" }), (c, W, H) => {
          c.fillStyle = b.col;
          c.fillRect(0, 0, W, 52);
          text(c, W / 2, 28, b.t, 30, "#fffdf8", { align: "center", bold: true });
          if (b.pic) b.pic(c, 16, 66, W - 32, H - 82);
          else {
            miniMap(c, 16, 66, 100, H - 82, true);
            mountainPhoto(c, 128, 66, W - 144, H - 82);
          }
        });
        // 解說的同學（站在桌子後面、海報旁邊）
        heads[i] = person(ctx, v, x + (i === 1 ? -1.25 : 1.2), y + BOOTH_HH + 0.1, 0, 2.5, i === 1 ? "#f5c84c" : i === 0 ? "#c9b2e8" : "#f0a482", b.hair, tau, a, false);
      });
      BOOTHS.forEach((b, i) => {
        const [x, y] = boothAt(i);
        boothBox(ctx, v, x, y, h, a, b.col);
        // 別組的小書（我們的那本由 booklet() 畫）
        if (i !== 1) card(ctx, v, { x: x - 0.5, y: y - 0.1, z: h + 0.02, w: 1.1, h: 1.43, rot: i ? 6 : -6, a: a * smooth(0.6, 1, e), bg: b.col, line: "rgba(0,0,0,.3)" }, (c, W, H) => {
          text(c, W / 2, H * 0.36, b.t.slice(0, 3), 26, "#fffdf8", { align: "center", bold: true });
          text(c, W / 2, H * 0.56, b.t.slice(3), 26, "#fffdf8", { align: "center", bold: true });
        });
      });
    }
    function bubble(ctx, x, y, t, a, side) {
      if (a < 0.01) return;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.font = font(16 * UI, true);
      const w = ctx.measureText(t).width + 24 * UI,
        h = 34 * UI;
      const bx = side === "left" ? x - w : x,
        by = y - h;
      ctx.fillStyle = "#fffdf8";
      ctx.strokeStyle = "rgba(16,48,44,.4)";
      ctx.lineWidth = 1.4 * UI;
      rrect(ctx, bx, by, w, h, 12 * UI);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      const tx = side === "left" ? bx + w - 18 * UI : bx + 18 * UI;
      ctx.moveTo(tx - 6 * UI, by + h - 1);
      ctx.lineTo(side === "left" ? x + 4 * UI : x - 4 * UI, y + 10 * UI);
      ctx.lineTo(tx + 6 * UI, by + h - 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t, bx + w / 2, by + h / 2);
      ctx.restore();
    }
    function expoFront(ctx, v, st) {
      const e = st.expo || 0;
      if (e < 0.01) return;
      const a = smooth(0, 0.3, e),
        tau = 90 * smooth(0.1, 0.85, e);
      const [lx, ly] = boothAt(0),
        [cx, cy] = boothAt(1);
      const fy = (y) => y - BOOTH_HH - 1.0;
      const visitor = person(ctx, v, lx + 0.6, fy(ly) - 0.1, 0, 2.3, "#9fb8e8", "#2a1d15", tau, a, true);
      person(ctx, v, cx - 0.95, fy(cy), 0, 2.25, "#7fc4a8", "#4a3424", tau, a, true);
      person(ctx, v, cx + 0.95, fy(cy) - 0.25, 0, 2.35, "#f9d3c7", "#2a1d15", tau, a, true);
      const P = heads[1];
      if (P && (st.present || 0) > 0.01) bubble(ctx, P.x - P.r * 0.6, P.y - P.r * 1.3, "我們發現……", st.present * a, "left");
      if (visitor && (st.ask || 0) > 0.01) bubble(ctx, visitor.x + visitor.r * 0.4, visitor.y - visitor.r * 1.4, "為什麼有兩個名稱？", st.ask * a, "right");
      const n = st.note || 0;
      if (visitor && n > 0.01) {
        // 筆記本
        const s = visitor.s;
        const nw = s * 0.9,
          nh = s * 0.62,
          nx = visitor.x + s * 0.5,
          ny = visitor.y + s * 0.55;
        ctx.save();
        ctx.globalAlpha *= n * a;
        ctx.fillStyle = "#fffdf8";
        ctx.strokeStyle = "rgba(16,48,44,.5)";
        ctx.lineWidth = Math.max(1, s * 0.025);
        ctx.fillRect(nx, ny, nw, nh);
        ctx.strokeRect(nx, ny, nw, nh);
        ctx.strokeStyle = "rgba(16,48,44,.35)";
        for (let k = 1; k < 4; k++) {
          ctx.beginPath();
          ctx.moveTo(nx + nw * 0.12, ny + (k * nh) / 4);
          ctx.lineTo(nx + nw * 0.88, ny + (k * nh) / 4);
          ctx.stroke();
        }
        ctx.restore();
        ctx.save();
        ctx.globalAlpha *= n * a;
        label(ctx, nx + nw / 2, ny + nh + 16 * UI, "記下新學到的", 15 * UI, "#fff4dc", { bold: true });
        ctx.restore();
      }
    }
    // ---------- 8. 製作紀錄、班級圖書館 ----------
    function recordCard(ctx, v, st) {
      const a = st.record || 0;
      if (a < 0.01) return;
      const [x, y] = TALL ? [-4.9, 0.7] : [-6.2, 0.7];
      card(ctx, v, { x, y, w: 3.8, h: 4.6, rot: -2, z: 0.05, a: smooth(0, 0.25, a) }, (c, W, H) => {
        text(c, 22, 40, "小書製作紀錄", 32, INK, { bold: true });
        const rows = [
          ["主題", [TOPIC]],
          ["研究問題", SUBQ],
          ["需要的資料", ["地圖、文字資料"]],
          ["資料出處", ["記在資料出處表"]],
        ];
        let yy = 92;
        rows.forEach(([k, vals], i) => {
          text(c, 22, yy, k, 20, "#5b6e69", { bold: true });
          yy += 32;
          fadeIn(c, smooth(0.2 + i * 0.17, 0.36 + i * 0.17, a), () => vals.forEach((t, j) => text(c, 22, yy + j * 34, t, 25, INK)));
          yy += vals.length * 34 + 10;
        });
      });
    }
    function shelf(ctx, v, st) {
      const a = st.shelf || 0;
      if (a < 0.01) return;
      const [x, y] = shelfAt();
      const tau = 90 * smooth(0, 0.8, a);
      card(ctx, v, pop(x, y, 0, 4.2, 3.4, tau, { a: smooth(0, 0.3, a), bg: "#8a6440", line: "rgba(0,0,0,.35)" }), (c, W, H) => {
        c.fillStyle = "#6a4a2e";
        c.fillRect(0, 0, W, 52);
        text(c, W / 2, 28, "班級圖書館", 30, "#fff1d6", { align: "center", bold: true });
        c.fillStyle = "#74532f";
        c.fillRect(10, 58, W - 20, H - 66);
        const r = rng("class-library");
        // 上層：兩本封面朝外、幾本書背；右邊留給我們的小書
        const face = (bx, col, t) => {
          c.fillStyle = col;
          c.fillRect(bx, 70, 72, 96);
          c.fillStyle = "rgba(255,253,248,.85)";
          c.fillRect(bx + 10, 84, 52, 12);
          c.fillRect(bx + 14, 104, 44, 30);
          if (t) text(c, bx + 36, 152, t, 14, "#fffdf8", { align: "center", bold: true });
        };
        face(22, "#7a5a8a", "雅美族");
        face(104, "#2d5f86", "埤塘");
        let bx = 188;
        while (bx < 278) {
          const bw = 12 + r() * 10,
            bh = 70 + r() * 26;
          c.fillStyle = ["#d2522e", "#3a8174", "#5a62b0", "#f5c84c", "#e9e4d6"][Math.floor(r() * 5)];
          c.fillRect(bx, 166 - bh, bw, bh);
          bx += bw + 3;
        }
        c.fillStyle = "#4e3520";
        c.fillRect(10, 166, W - 20, 12);
        // 下層：一排書背
        bx = 20;
        while (bx < W - 26) {
          const bw = 12 + r() * 12,
            bh = 92 + r() * 34;
          c.fillStyle = ["#d2522e", "#3a8174", "#5a62b0", "#f5c84c", "#e9e4d6", "#7a5a8a"][Math.floor(r() * 6)];
          c.fillRect(bx, 326 - bh, bw, bh);
          bx += bw + 3;
        }
        c.fillStyle = "#4e3520";
        c.fillRect(10, 326, W - 20, 14);
      });
    }

    // ---------- 一格 ----------
    function draw(ctx, st, v, info) {
      if (info.w < 2) return;
      UI = info.ui || Math.min(info.w, info.h) / 720;
      TALL = info.h > info.w * 1.1;
      ctx.globalAlpha = 1;
      desk(ctx, v, info);
      roadmap(ctx, v, st);
      questionCards(ctx, v, st);
      choiceCards(ctx, v, st);
      wayCards(ctx, v, st);
      sourceTable(ctx, v, st);
      team(ctx, v, st);
      calendar(ctx, v, st);
      stepCards(ctx, v, st);
      methodCards(ctx, v, st);
      recordCard(ctx, v, st);
      expoBack(ctx, v, st);
      shelf(ctx, v, st);
      // 小書飛向展示桌的前半段，在參觀的同學前面
      const bookInFront = (st.expo || 0) > 0.01 && (st.toExpo || 0) < 0.5;
      if (!bookInFront) booklet(ctx, v, st);
      notes(ctx, v, st);
      expoFront(ctx, v, st);
      if (bookInFront) booklet(ctx, v, st);
      ctx.globalAlpha = 1;
    }
    function place(st) {
      return st.where || "書桌";
    }
    return { draw, place, destroy() {} };
  }

  // ---------- 片子 ----------
  const DESK = (x, y, o = {}) => ({ px: x, py: y, pz: 0, dist: 13, az: 180, el: 60, fov: 40, ...o });
  const OFF = (keys, to = 0.25) => Object.fromEntries(keys.map((k) => [k, [0, to]]));
  const CLEAR = (keys) => Object.fromEntries(keys.map((k) => [k, 0]));
  // A–H 卷的題型 → 哪一場；「下一步」和「好的做法」照題目說的是哪一個時候來分
  const PRACTICE_AT = [
    ["上網", "sources"],
    ["分好工作", "team"],
    ["進度", "team"],
    ["展示會結束", "keep"],
    ["展示會", "show"],
    ["參觀", "show"],
    ["研究主題", "why"],
    ["規劃", "plan"],
  ];
  const promptOf = (q) => String((q && q.prompt) || "");
  const film = {
    id: "book",
    world: "desk",
    title: "製作小書看見臺灣",
    sub: "一鏡到底：一本小書從無到有",
    minutes: 7,
    match: /製作小書|看見[臺台]灣/,
    credits: ["例子：「臺灣的高山」（課本的例子之一）", "步驟、資料出處和呈現方式照課本整理，和 A 到 H 卷一樣"],
    endLine: "從一個好奇的問題，到一本放進班級圖書館的小書。點一下，回去再看任何一步",
    kinds: {
      bookStep: (q) => (/四個步驟/.test(promptOf(q)) ? "make" : "why"),
      researchQ: "question",
      sourceFields: "sources",
      showWay: "make",
      collectWay: "sources",
      goodPractice: (q) => {
        const p = promptOf(q);
        const hit = PRACTICE_AT.find(([k]) => p.includes(k));
        return hit ? hit[1] : "team";
      },
    },
    start: {
      state: {
        where: "書桌",
        book: 0,
        spread: 0,
        road: 0,
        notes: 0,
        star: 0,
        pick: 0,
        qcard: 0,
        qturn: 0,
        qneeds: 0,
        qpage: 0,
        toc: 0,
        needs: 0,
        choice: 0,
        chooseMap: 0,
        channels: 0,
        srcTable: 0,
        team: 0,
        check: 0,
        cal: 0,
        late: 0,
        replan: 0,
        steps: 0,
        paste: 0,
        methods: 0,
        methodWhy: 0,
        methodHi: 0,
        closed: 0,
        toExpo: 0,
        expo: 0,
        present: 0,
        ask: 0,
        note: 0,
        record: 0,
        shelf: 0,
        toShelf: 0,
      },
      title: { notes: 1 },
      cam: DESK(0, 0.4, { dist: 15.5, el: 54, az: 172 }),
    },
    end: { state: { book: 1, closed: 1, shelf: 1, toShelf: 1 }, cam: { px: 4.4, py: 3.0, pz: 2.0, dist: 13, az: 198, el: 30, fov: 40 } },
    scenes: [
      {
        id: "why",
        title: "為什麼做小書",
        recapTitle: "目的、步驟和主題",
        concepts: ["認識製作小書的目的", "回顧學過的臺灣知識", "從興趣選擇研究主題"],
        beats: [
          {
            kind: "move",
            dur: 8,
            cam: DESK(0, 0.4, { dist: 9.5, el: 62 }),
            state: { where: "步驟 1・選擇研究主題", book: 1 },
            timing: { book: [0.25, 0.6] },
            headline: "一本小書",
            caption: "製作小書，可以把學過的知識整理起來，深入探究，再分享給同學。",
          },
          {
            kind: "move",
            dur: 9,
            cam: DESK(-6.6, 0.8, { dist: 12, el: 62 }),
            state: { road: 1 },
            timing: { road: [0.1, 0.85] },
            headline: "六個步驟",
            caption: "製作小書有六個步驟：選擇研究主題、提出研究問題、規劃目錄、蒐集資料、編排裝訂、舉辦展示會。",
          },
          {
            kind: "move",
            dur: 8,
            cam: DESK(0, 0, { dist: 15.5, el: 58 }),
            state: { road: 0, notes: 1 },
            timing: { road: [0, 0.3], notes: [0.2, 0.9] },
            headline: "回顧學過的",
            caption: "回顧學過的臺灣知識：埤塘、珊瑚礁、石板屋、高山……哪一個讓你最想深入了解？",
          },
          {
            kind: "predict",
            ask: {
              q: "選擇研究主題時，哪一種做法最適合？",
              options: [
                { t: "選自己好奇、找得到資料的題目", ok: true },
                { t: "範圍越大、越難的題目越好", why: "範圍太大容易失去焦點，可以縮小主題" },
                { t: "朋友喜歡什麼就選什麼", why: "從自己的興趣出發，比較願意主動查資料" },
              ],
              because: "好的主題：自己有興趣，又找得到資料、能繼續探索。",
            },
          },
          {
            kind: "reveal",
            dur: 9,
            state: { star: 1, pick: 1 },
            timing: { star: [0, 0.2], pick: [0.25, 0.92] },
            headline: "選好主題",
            caption: "小美喜歡自然地理，又找得到資料，選了「臺灣的高山」，寫上小書的書名頁。",
          },
          { kind: "recap", recap: { title: "目的、步驟和主題", points: ["小書：整理所學、深入探究、分享", "順序：主題→問題→目錄→資料→裝訂→展示", "選自己好奇、找得到資料的題目"] } },
        ],
      },
      {
        id: "question",
        title: "研究問題",
        recapTitle: "提出研究問題",
        concepts: ["用「為什麼」提出研究問題"],
        beats: [
          {
            kind: "move",
            dur: 7,
            cam: DESK(-4.2, 0.8, { dist: 9.5, el: 58 }),
            state: { where: "步驟 2・提出研究問題", notes: 0, qcard: 1 },
            timing: { notes: [0, 0.3], qcard: [0.3, 0.6] },
            headline: "主題太大",
            caption: "「臺灣的高山」只是主題，範圍很大，要變成一個想找出答案的問題。",
          },
          {
            kind: "predict",
            ask: {
              q: "想研究「臺灣的高山」，哪一個最適合當研究問題？",
              options: [
                { t: QUESTION, ok: true },
                { t: "臺灣是不是有很多很高的山呢？", why: "只能回答是或不是，很難深入探究" },
                { t: "臺灣的高山好壯觀", why: "這是感想，不是要查資料才能回答的問題" },
              ],
              because: "用「為什麼」問，要查資料、解釋原因才能回答。",
            },
          },
          {
            kind: "reveal",
            dur: 9,
            cam: DESK(0, 0.7, { dist: 13, el: 60 }),
            state: { qturn: 1, qpage: 1, qneeds: 1 },
            timing: { qturn: [0.04, 0.34], qpage: [0.34, 0.6], qneeds: [0.55, 0.95] },
            headline: "用「為什麼」",
            caption: "問「為什麼臺灣有這麼多高山？」，就知道要查高山分布在哪裡、如何形成。",
          },
          { kind: "recap", recap: { title: "提出研究問題", points: ["主題是範圍，問題說出想知道什麼", "用「為什麼」問，要查資料才能回答", "是非題、感想都不是好問題"] } },
        ],
      },
      {
        id: "plan",
        title: "目錄和資料",
        recapTitle: "規劃目錄、決定資料",
        concepts: ["利用目錄規劃小書", "根據問題決定需要哪些資料"],
        beats: [
          {
            kind: "move",
            dur: 10,
            cam: DESK(0, 0.4, { dist: 8.8, el: 64 }),
            state: { where: "步驟 3・規劃目錄", ...CLEAR(["qcard", "qneeds"]), spread: 1, toc: 1 },
            timing: { ...OFF(["qcard", "qneeds"]), spread: [0.1, 0.45], toc: [0.5, 0.96] },
            headline: "規劃目錄",
            caption: "利用目錄安排小書的內容和順序：高山的照片、分布位置、形成原因，最後是自己的發現。",
          },
          {
            kind: "predict",
            dur: 3,
            cam: DESK(3.0, 0.8, { dist: 11, el: 60 }),
            state: { choice: 1 },
            timing: { choice: [0.1, 0.85] },
            ask: {
              q: "想讓讀者知道高山分布在哪裡，用哪一種資料最清楚？",
              options: [
                { t: "地圖", ok: true },
                { t: "照片", why: "照片比較適合讓讀者看到外觀" },
                { t: "新聞報導", why: "新聞報導比較適合了解最近發生的事" },
              ],
              because: "地圖能說明位置在哪裡。",
            },
          },
          {
            kind: "reveal",
            dur: 9,
            cam: DESK(2.4, 0.8, { dist: 11.5, el: 60 }),
            state: { chooseMap: 1, needs: 1 },
            timing: { chooseMap: [0.05, 0.4], needs: [0.42, 0.95] },
            headline: "選對資料",
            caption: "根據研究問題決定需要的資料：想說明高山在哪裡，就找一張地圖。",
          },
          { kind: "recap", recap: { title: "規劃目錄、決定資料", points: ["先列目錄，之後可以再調整", "照研究問題決定需要的資料", "說明位置：用地圖"] } },
        ],
      },
      {
        id: "sources",
        title: "蒐集資料",
        recapTitle: "蒐集資料、記錄出處",
        concepts: ["運用不同管道蒐集資料", "正確記錄資料出處"],
        beats: [
          {
            kind: "move",
            dur: 10,
            cam: DESK(-4.6, 0.6, { dist: 13, el: 58 }),
            state: { where: "步驟 4・蒐集資料、記錄出處", ...CLEAR(["choice", "chooseMap"]), channels: 1 },
            timing: { ...OFF(["choice", "chooseMap"]), channels: [0.2, 0.95] },
            headline: "四種方式",
            caption: "蒐集資料有四種方式：閱讀書本、看新聞報導、用網路搜尋，也可以實地踏查。",
          },
          {
            kind: "predict",
            ask: {
              q: "小書裡用到「實體書籍」，出處要記錄哪些？",
              options: [
                { t: "作者、書名、出版時間、出版社", ok: true },
                { t: "網站名稱、網址、查詢日期", why: "這是「網路資料」要記錄的" },
                { t: "作者、日期、標題、報紙名稱", why: "這是「新聞報導」要記錄的" },
              ],
              because: "用了別人的資料，就要清楚記錄出處。",
            },
          },
          {
            kind: "reveal",
            dur: 10,
            cam: DESK(4.0, 0.7, { dist: 10.5, el: 58 }),
            state: { srcTable: 1 },
            timing: { srcTable: [0.1, 0.9] },
            headline: "記錄出處",
            caption: "資料出處表：不同的資料，要記的不一樣。網路資料也要先確認來源，再比較別的資料。",
          },
          { kind: "recap", recap: { title: "蒐集資料、記錄出處", points: ["書、新聞、網路、實地踏查", "用了別人的資料，要記出處", "網路資料：先確認來源再比較"] } },
        ],
      },
      {
        id: "team",
        title: "分工和進度",
        recapTitle: "分工合作、安排進度",
        concepts: ["小組分工與合作", "安排製作進度"],
        beats: [
          {
            kind: "move",
            dur: 9,
            cam: DESK(-4.8, 1.0, { dist: 10.5, el: 58 }),
            state: { where: "製作期間・分工和進度", ...CLEAR(["channels", "srcTable"]), team: 1, check: 1 },
            timing: { ...OFF(["channels", "srcTable"]), team: [0.2, 0.7], check: [0.78, 1] },
            headline: "小組分工",
            caption: "小組分工：小華查資料、小美整理文字、阿明畫地圖；分工後要互相溝通，把成果整合起來。",
          },
          {
            kind: "move",
            dur: 8,
            cam: DESK(4.4, 1.0, { dist: 10.5, el: 60 }),
            state: { cal: 1, late: 1 },
            timing: { cal: [0.15, 0.45], late: [0.62, 0.85] },
            headline: "安排進度",
            caption: "先排好進度、定期檢查。小華預計 12 月 22 日查完資料，到了那天卻還沒查完……",
          },
          {
            kind: "predict",
            ask: {
              q: "發現製作進度落後時，哪一種做法最適合？",
              options: [
                { t: "找出原因，和組員一起調整", ok: true },
                { t: "不告訴組員，自己偷偷趕", why: "要讓組員知道，一起重新安排" },
                { t: "表示整個計畫已經失敗了", why: "進度落後可以找出原因、調整工作" },
              ],
              because: "讓組員知道，一起重新安排。",
            },
          },
          {
            kind: "reveal",
            dur: 8,
            state: { replan: 1 },
            timing: { replan: [0.15, 0.6] },
            headline: "一起調整",
            caption: "小華告訴組員原因，大家一起調整工作和日期，小書還是能準時完成。",
          },
          { kind: "recap", recap: { title: "分工合作、安排進度", points: ["合理分工，再一起檢查", "分工後要溝通、整合成果", "先排進度，定期檢查", "落後時找出原因一起調整"] } },
        ],
      },
      {
        id: "make",
        title: "動手做小書",
        recapTitle: "製作步驟和呈現方式",
        concepts: ["掌握小書製作步驟", "選擇適合的呈現方式"],
        beats: [
          {
            kind: "move",
            dur: 11,
            cam: DESK(-3.2, 0.6, { dist: 13.5, el: 58 }),
            state: { where: "步驟 5・編排、裝訂成書", ...CLEAR(["team", "check", "cal", "late", "replan"]), steps: 1, spread: 2, paste: 1 },
            timing: { ...OFF(["team", "check", "cal", "late", "replan"], 0.2), steps: [0.12, 0.6], spread: [0.55, 0.75], paste: [0.74, 0.98] },
            headline: "製作步驟",
            caption: "製作步驟：準備好資料、取下內頁附件、貼上或寫在對應頁面，再照說明裝訂。",
          },
          {
            kind: "predict",
            dur: 3,
            cam: DESK(0, 0.4, { dist: 15.5, el: 60 }),
            state: { steps: 0, methods: 1 },
            timing: { steps: [0, 0.4], methods: [0.2, 0.9] },
            ask: {
              q: "要說明「為什麼臺灣有這麼多高山」，用哪一種方式最適合？",
              options: [
                { t: "文字解說", ok: true },
                { t: "照片", why: "照片比較適合讓讀者看到外觀" },
                { t: "地圖", why: "地圖比較適合說明位置在哪裡" },
              ],
              because: "要說明原因或過程，用文字解說最清楚。",
            },
          },
          {
            kind: "reveal",
            dur: 9,
            state: { methodWhy: 1, methodHi: 1 },
            timing: { methodWhy: [0.05, 0.5], methodHi: [0.45, 0.8] },
            headline: "選呈現方式",
            caption: "依照內容選呈現方式：位置用地圖、外觀用照片、原因用文字解說、最近的事看新聞。",
          },
          { kind: "recap", recap: { title: "製作步驟和呈現方式", points: ["資料→附件→貼上→裝訂", "地圖：位置；照片：外觀", "文字解說：原因或過程", "新聞報導：最近發生的事"] } },
        ],
      },
      {
        id: "show",
        title: "展示會",
        recapTitle: "展示和參觀",
        concepts: ["舉辦小書展示會", "參觀交流與學習反思"],
        beats: [
          {
            kind: "move",
            dur: 12,
            cam: { px: 0, py: 2.6, pz: 1.7, dist: 15, az: 180, el: 22, fov: 42 },
            state: { where: "步驟 6・舉辦展示會", ...CLEAR(["methods", "methodWhy", "methodHi"]), closed: 1, expo: 1, toExpo: 1, present: 1 },
            timing: { ...OFF(["methods", "methodWhy", "methodHi"], 0.2), closed: [0.05, 0.32], expo: [0.3, 0.68], toExpo: [0.4, 0.72], present: [0.8, 0.95] },
            headline: "小書展示會",
            caption: "在展示會上，用自己的話說明研究的發現，回答同學的問題。",
          },
          {
            kind: "predict",
            ask: {
              q: "參觀別組的小書時，哪一種做法最適合？",
              options: [
                { t: "讀內容、提出問題，記下發現", ok: true },
                { t: "只要看封面和書名就夠了", why: "要閱讀內容，才看得到別組的發現" },
                { t: "有疑問也不要問，免得被同學笑", why: "主動提問是深入理解的好方法" },
              ],
              because: "讀內容、主動提問，再記下新的發現。",
            },
          },
          {
            kind: "reveal",
            dur: 10,
            cam: { px: -4.6, py: 2.8, pz: 1.6, dist: 11, az: 186, el: 18, fov: 42 },
            state: { present: 0, ask: 1, note: 1 },
            timing: { present: [0, 0.2], ask: [0.12, 0.36], note: [0.55, 0.8] },
            headline: "提問和記錄",
            caption: "小華讀了「雅美族的名稱」，向解說的同學提問，再把新學到的記下來。",
          },
          { kind: "recap", recap: { title: "展示和參觀", points: ["用自己的話說明研究發現", "參觀時讀內容、提出問題", "把新學到的記下來"] } },
        ],
      },
      {
        id: "keep",
        title: "紀錄和保存",
        recapTitle: "整理紀錄、保存成果",
        concepts: ["填寫小書製作紀錄", "整理附件與保存學習成果"],
        beats: [
          {
            kind: "move",
            dur: 10,
            cam: DESK(-3.2, 0.6, { dist: 11.5, el: 58 }),
            state: { where: "展示之後・紀錄和保存", ...CLEAR(["expo", "toExpo", "present", "ask", "note"]), record: 1 },
            timing: { ...OFF(["present", "ask", "note"], 0.15), expo: [0.05, 0.4], toExpo: [0.05, 0.4], record: [0.4, 0.95] },
            headline: "製作紀錄",
            caption: "填寫小書製作紀錄：主題、研究問題、需要的資料，把研究的規劃和過程整理清楚。",
          },
          {
            kind: "predict",
            dur: 3,
            cam: DESK(2.6, 1.6, { dist: 13.5, el: 52, az: 186 }),
            ask: {
              q: "小書展示會結束後，哪一種做法最適合？",
              options: [
                { t: "放到班級圖書館給同學看", ok: true },
                { t: "小書就沒有用了，可以丟掉", why: "小書可以保存，繼續給別人閱讀" },
                { t: "把資料出處那一頁撕掉", why: "作品要保留清楚的資料出處" },
              ],
              because: "整理好、保存下來，讓同學繼續閱讀。",
            },
          },
          {
            kind: "reveal",
            dur: 10,
            cam: { px: 4.6, py: 3.2, pz: 2.3, dist: 10.5, az: 192, el: 26, fov: 40 },
            state: { record: 0, shelf: 1, toShelf: 1 },
            timing: { record: [0, 0.2], shelf: [0.05, 0.4], toShelf: [0.35, 0.95] },
            headline: "保存成果",
            caption: "整理好附件和資料出處，展示會後把小書放到班級圖書館，讓同學繼續閱讀。",
          },
          { kind: "recap", recap: { title: "整理紀錄、保存成果", points: ["製作紀錄：主題、問題、資料", "整理附件和資料出處", "放到班級圖書館給同學看"] } },
        ],
      },
    ],
  };

  L.Film.world("desk", { create, data: ["LandData"], sources: [BookFilm] });
  L.Film.register(film);
  L.Book = { TOPIC, QUESTION, FLOW, MAKE, MAKE_LINES, NOTES, SUBQ, TOC, WAYS, SOURCES, SHOW, SHOW_LINES, TEAM, PRACTICE_AT };
})(typeof window !== "undefined" ? window : globalThis);
