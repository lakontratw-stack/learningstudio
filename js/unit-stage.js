(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  if (typeof document === "undefined") return;
  // 國小教室的立體畫面（2026-12-29）：把單元裡的平面圖立起來，變成桌上的木板小劇場。
  // 用的是數學實驗室同一個引擎（js/lab3d.js）、同一張桌子、同一種光，所以兩邊看起來是同一間教室。
  // 做法：原本的圖還在（看不見，照樣可以點、可以拖），它就是資料；圖一改變，桌上的東西就跟著擺。
  // 眼睛斜斜地往下看，立著的木板剛好和原本的圖疊在一起，所以點得到、拖得到的地方都沒有變。
  // 兩種擺法：stand 站起來（有地板、有背景），lay 平放在桌上（地圖、卡片、電路）。每一課怎麼擺寫在 js/unit-shows.js。
  L.UnitStage = (X) => {
    const T = X.T, D = 1500, PLY = "#e9d2a6";
    const V = (x, y, z) => new T.Vector3(x, y, z);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const rgba = (c) => { const m = String(c || "").match(/^rgba?\(([^)]+)\)/); if (m) { const q = m[1].split(/[\s,/]+/).map(parseFloat); return [q[0] / 255, q[1] / 255, q[2] / 255, q.length > 3 ? q[3] : 1]; } if (!c || c === "none" || c === "transparent") return null; if (/^url/.test(c)) return [0.86, 0.72, 0.5, 1]; const k = new T.Color(c); k.convertLinearToSRGB(); return [k.r, k.g, k.b, 1]; };
    const css = (c) => `rgba(${c.slice(0, 3).map((v) => Math.round(v * 255)).join()},${c[3]})`;
    const linear = (hex) => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };
    const WOOD = linear(PLY), OAK = linear("#c6a07a");

    // ---------- 形狀 ----------
    const arc = (x, y, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(a + ((b - a) * i) / n), y + r * Math.sin(a + ((b - a) * i) / n)]);
    const round = (x, y, X2, Y2, r) => { const h = Math.PI / 2; return r < 0.6 ? [[x, y], [X2, y], [X2, Y2], [x, Y2]] : [...arc(X2 - r, y + r, r, -h, 0, 7), ...arc(X2 - r, Y2 - r, r, 0, h, 7), ...arc(x + r, Y2 - r, r, h, 2 * h, 7), ...arc(x + r, y + r, r, 2 * h, 3 * h, 7)]; };
    function rings(sh) {
      if (sh.k === "disc") return [arc(sh.x, sh.y, sh.r, 0, Math.PI * 2, 56).slice(0, -1)];
      if (sh.k === "box") return [round(sh.x - sh.w / 2, sh.y - sh.h / 2, sh.x + sh.w / 2, sh.y + sh.h / 2, Math.min(sh.r || 0, sh.w / 2, sh.h / 2))];
      return sh.P.filter((q) => q.p.length > 2).map((q) => q.p);
    }
    const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
    const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
    const tidy = (p) => { const o = []; for (const q of p) { const l = o[o.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.12) o.push(q); } while (o.length > 2 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 0.12) o.pop(); return o; };
    // 點太多的輪廓拿掉幾個：看不出來，可是畫起來輕很多
    const thin = (p, e) => {
      if (p.length < 8) return p;
      const keep = new Uint8Array(p.length), q = [[0, p.length - 1]];
      keep[0] = keep[p.length - 1] = 1;
      while (q.length) {
        const [a, b] = q.pop(), dx = p[b][0] - p[a][0], dy = p[b][1] - p[a][1], l = Math.hypot(dx, dy) || 1e-6;
        let m = 0, k = -1;
        for (let i = a + 1; i < b; i++) { const d = l < 1e-3 ? Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]) : Math.abs(dy * (p[i][0] - p[a][0]) - dx * (p[i][1] - p[a][1])) / l; if (d > m) (m = d), (k = i); }
        if (m > e) (keep[k] = 1), q.push([a, k], [k, b]);
      }
      return p.filter((_, i) => keep[i]);
    };
    // 外框的線有一半在外面：木板要多出那一半
    function grow(p, d) {
      p = tidy(p);
      const n = p.length;
      if (!d || n < 3) return p;
      const s = area(p) > 0 ? 1 : -1;
      return p.map((b, i) => {
        const a = p[(i + n - 1) % n], c = p[(i + 1) % n];
        let ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1];
        const lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
        ux /= lu; uy /= lu; vx /= lv; vy /= lv;
        let nx = uy + vy, ny = -ux - vx;
        const q = Math.hypot(nx, ny);
        if (q < 0.2) return [b[0] + s * d * uy, b[1] - s * d * ux];
        nx /= q; ny /= q;
        const k = Math.min(2, 1 / Math.max(0.35, nx * uy - ny * ux));
        return [b[0] + s * d * k * nx, b[1] + s * d * k * ny];
      });
    }
    // 粗線變成一段一段的圓頭木條
    function bars(P, w) {
      const out = [], r = w / 2;
      for (const q of P || []) {
        const p = tidy(q.shut ? [...q.p, q.p[0]] : q.p);
        if (p.length === 1) out.push(arc(p[0][0], p[0][1], r, 0, Math.PI * 2, 16).slice(0, -1));
        for (let i = 0; i + 1 < p.length; i++) {
          const [a, b] = [p[i], p[i + 1]], t = Math.atan2(b[1] - a[1], b[0] - a[0]);
          out.push([...arc(b[0], b[1], r, t - Math.PI / 2, t + Math.PI / 2, 8), ...arc(a[0], a[1], r, t + Math.PI / 2, t + Math.PI * 1.5, 8)]);
        }
      }
      return out;
    }
    function shapes(list, solid) {
      const out = [];
      for (const p of list.map(tidy).filter((q) => q.length > 2 && Math.abs(area(q)) > 0.4).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))) {
        const v = p.map((q) => new T.Vector2(q[0], -q[1])), home = !solid && out.find((s) => inside(s.src, p[0][0], p[0][1]));
        if (home) home.holes.push(new T.Path(v));
        else { const s = new T.Shape(v); s.src = p; out.push(s); }
      }
      return out;
    }
    // 超出畫面的地方切掉（原本的圖也看不到）
    const trim = (p, R) => {
      for (const [i, v, s] of [[0, R.x, 1], [0, R.x + R.w, -1], [1, R.y, 1], [1, R.y + R.h, -1]]) {
        const o = [], d = (q) => (q[i] - v) * s;
        p.forEach((a, k) => { const b = p[(k + 1) % p.length], m = d(a), n = d(b); if (m >= 0) o.push(a); if (m >= 0 !== n >= 0) { const t = m / (m - n); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
        p = o;
        if (p.length < 3) return [];
      }
      return p;
    };
    const box = (ps) => { const b = [1e9, 1e9, -1e9, -1e9]; for (const p of ps) for (const q of p) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); } return b; };
    const meet = (a, b, m = 0) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;
    // 沖出一塊有厚度的板子；一樣的形狀只沖一次
    const mold = new Map();
    function solid(list, thick, one, bev) {
      const o = box(list), key = thick.toFixed(1) + (one ? "s" : "") + bev + list.map((p) => p.map((q) => ((q[0] - o[0]) * 10 | 0) + "," + ((q[1] - o[1]) * 10 | 0)).join(" ")).join("/");
      let m = mold.get(key);
      if (!m) {
        const e = Math.min(bev, thick * 0.3), G = new T.ExtrudeGeometry(shapes(list.map((p) => p.map((q) => [q[0] - o[0], q[1] - o[1]])), one), { depth: thick - e * 2, bevelEnabled: e > 0.05, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 2, curveSegments: 1 });
        m = { p: G.attributes.position.array, n: G.attributes.normal.array, e };
        if (mold.size > 600) mold.clear();
        mold.set(key, m);
      }
      return { ...m, x: o[0], y: o[1] };
    }

    // 網頁做的卡片：看每一格的底色和框，字留在網頁上（清楚、有注音、念得出來），只把紙板換成立體的
    // 卡片裡的小圖：整張剪成一塊立牌，外面留一圈白邊；其他的線條圖（聲調的線、字的筆畫）一筆一筆疊上去
    const seen = new WeakMap();
    function inner(p, o, no, font) {
      const r = p.getBoundingClientRect(), vb = (p.getAttribute("viewBox") || "0 0 32 32").split(/[\s,]+/).map(Number), k = Math.min(r.width / vb[2], r.height / vb[3]);
      if (!(k > 0.01) || p.classList.contains("icon")) return [];
      return cutout(p, k, r.left - o.left + (r.width - vb[2] * k) / 2 - vb[0] * k, r.top - o.top + (r.height - vb[3] * k) / 2 - vb[1] * k, no, font);
    }
    function cutout(p, k, ox, oy, no, font) {
      const pic = p.classList.contains("kp") || p.classList.contains("ub-pic"), key = [k, ox, oy].map((v) => v.toFixed(2)).join();
      let q = pic && seen.get(p);
      if (q && q.key === key) return [{ ...q.it, no }];
      const list = X.read(p, { ...font, scale: 1 }).list.map((s) => ({ ...s, m: [s.m[0] * k, s.m[1] * k, s.m[2] * k, s.m[3] * k, s.m[4] * k + ox, s.m[5] * k + oy] }));
      if (!pic) return list.map((s, i) => ({ ...s, no: no + i / 1000, raised: true }));
      const cut = [];
      for (const s of list) {
        if (s.t === "text") continue;
        const sh = X.shapeOf(s), w = s.s.stroke !== "none" ? s.s.sw * Math.hypot(s.m[0], s.m[1]) : 0, f = rgba(s.s.fill), more = w / 2 + Math.max(2.2, k * 1.1);
        let solid = false;
        if (f && f[3] > 0.05) for (const h of rings(sh)) if (Math.abs(area(h)) > 6) (solid = true), cut.push(thin(grow(h, more), 0.35));
        if (!solid && w) cut.push(...bars((sh.P || rings(sh).map((h) => ({ p: h, shut: true }))).map((h) => ({ ...h, p: thin(h.p, 0.5) })), w + more));
      }
      const it = { t: "pic", el: p, items: list, cut, stand: !p.dataset.flat, m: [1, 0, 0, 1, 0, 0], s: { fill: "#fffdf6", stroke: "none", sw: 0, op: 1, dash: "", key: "", fs: 16 } };
      seen.set(p, { key, it });
      return [{ ...it, no }];
    }
    function boxes(host, font) {
      const o = host.getBoundingClientRect(), list = [];
      let no = 0;
      const walk = (e, z0) => {
        for (const p of e.children) {
          if (p.tagName === "CANVAS") continue;
          const cs = g.getComputedStyle(p), z = cs.position !== "static" && cs.zIndex !== "auto" ? Number(cs.zIndex) : z0;
          if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) < 0.05) continue;
          if (p.tagName === "svg") { if (!p.closest("[data-plain]")) inner(p, o, no++, font).forEach((s) => list.push({ ...s, z })); continue; }
          const mm = (k) => { const v = parseFloat(cs.getPropertyValue(k)); return Number.isFinite(v) ? v : undefined; }, thick = mm("--thick"), wood = cs.getPropertyValue("--wood").trim(), side = cs.getPropertyValue("--side").trim(), paint = cs.getPropertyValue("--face").trim();
          const r = p.getBoundingClientRect(), b = rgba(cs.backgroundColor), W = ["Top", "Right", "Bottom", "Left"].map((k) => (cs["border" + k + "Style"] === "none" ? 0 : parseFloat(cs["border" + k + "Width"]) || 0)), C = ["Top", "Right", "Bottom", "Left"].map((k) => cs["border" + k + "Color"]);
          const x = r.left - o.left, y = r.top - o.top, w = r.width, h = r.height, all = Math.min(...W), seen = b && b[3] > 0.04, line = all > 0 && rgba(C[0]) && rgba(C[0])[3] > 0.04, rad = Math.min(parseFloat(cs.borderTopLeftRadius) * (/%/.test(cs.borderTopLeftRadius) ? w / 100 : 1) || 0, w / 2, h / 2);
          const one = (x, y, w, h, r, fill, stroke, sw) => list.push({ t: "rect", el: p, z, thick, side, wood, m: [1, 0, 0, 1, 0, 0], no: no++, x, y, w, h, r, s: { fill: fill || "none", stroke: stroke || "none", sw: sw || 0, op: 1, dash: cs.borderTopStyle === "dashed" ? "8 7" : "", key: "", fs: 16 } });
          if (w > 3 && h > 3 && (seen || line)) {
            one(x + all / 2, y + all / 2, w - all, h - all, Math.max(0, rad - all / 2), paint || (seen ? cs.backgroundColor : ""), line ? C[0] : "", line ? all : 0);
            W.forEach((v, i) => { if (v > all + 1.5 && rgba(C[i]) && rgba(C[i])[3] > 0.04) one(...(i === 0 ? [x, y, w, v] : i === 2 ? [x, y + h - v, w, v] : i === 1 ? [x + w - v, y, v, h] : [x, y, v, h]), 0, C[i]); });
          }
          walk(p, z);
        }
      };
      walk(host, 0);
      return { x: 0, y: 0, w: o.width, h: o.height, list: list.map((s, i) => [s, i]).sort((a, b) => a[0].z - b[0].z || a[1] - b[1]).map((q) => q[0]) };
    }

    // ---------- 材料 ----------
    // 每一塊都用同一種材料：正面是印上去的圖，邊是夾板的木頭。圖從眼睛的位置照過去，所以不管站在哪裡都對得準
    const U = { tFine: { value: null }, tGrain: { value: null }, uE: { value: V(0, D, 0) }, uUp: { value: V(1.05, 1.07, 1.16) }, uFlat: { value: V(0.8, 0.82, 0.88) } };
    function paper() {
      const load = (f) => { const t = new T.TextureLoader().load((X.base || "js/lab3d/") + f, () => stages.forEach((s) => ((s.stage.n = 0), s.wake()))); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
      if (!U.tFine.value) (U.tFine.value = load("fine.webp")), (U.tGrain.value = load("grain.webp"));
      return U.tFine;
    }
    const stages = new Set();
    const FIBER = "{vec3 f=texture2D(tFine,vP.xy/74.).rgb,q=texture2D(tFine,vP.xy/290.+.31).rgb;pH=(f.r-.5)*.5+(f.g-.5)*.25;diffuseColor.rgb*=1.+K*((f.r-.5)*.08+(q.b-.5)*.07);}";
    const BUMP = "{vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);float x=dFdx(pH),y=dFdy(pH);vec3 p=cross(b,normal),q=cross(normal,a);float d=dot(a,p);normal=normalize(abs(d)*normal-sign(d)*(x*p+y*q)*.5*K);}";
    function printed(eye) {
      const m = new T.MeshStandardMaterial({ roughness: 0.72 });
      m.print = { value: null };
      m.onBeforeCompile = (e) => {
        Object.assign(e.uniforms, { tFine: paper(), tGrain: U.tGrain, tPrint: m.print, uE: eye, uUp: m.up, uFlat: m.flat });
        e.vertexShader = e.vertexShader
          .replace("#include <common>", "#include <common>\nattribute vec4 aC,aS;attribute vec3 aP;varying vec4 vC;varying vec3 vR,vS,vP,vO;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvC=aC;vS=aS.rgb;vP=aP;vR=position+vec3(0.,0.,aS.w);vO=normal;");
        e.fragmentShader = e.fragmentShader
          .replace("#include <common>", "#include <common>\n#define K 1.\nuniform sampler2D tFine,tPrint,tGrain;uniform vec3 uE,uUp,uFlat;varying vec4 vC;varying vec3 vR,vS,vP,vO;float pH;")
          .replace("#include <color_fragment>", `#include <color_fragment>
{vec2 q=uE.xz+(vR.xz-uE.xz)*(uE.y/(uE.y-vR.y));float lie=step(vC.z,-1e-6);float face=smoothstep(.62,.8,mix(vO.z,vO.y,lie))*step(1e-6,abs(vC.z));
vec3 pic=texture2D(tPrint,vec2(vC.x+q.x*abs(vC.z),vC.y+q.y*vC.w)).rgb*mix(uUp,uFlat,lie);
float l=abs(fract(vP.z/3.1)-.5)*2.;vec3 ply=vS*mix(vec3(.80,.74,.66),vec3(1.05,1.04,1.02),smoothstep(.18,.42,l));
float up=smoothstep(.7,.95,vO.y);vec3 gr=texture2D(tGrain,vP.xy/vec2(330.,170.)).rgb;ply=mix(ply,vS*mix(vec3(.62,.55,.47),vec3(.88,.86,.82),smoothstep(.2,.7,gr.r))*(1.+(gr.b-.5)*.2),up);
diffuseColor.rgb=mix(ply,pic,face);}${FIBER}`)
          .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${BUMP}`);
      };
      m.up = { value: V(1, 1, 1) }; m.flat = { value: V(1, 1, 1) };
      m.customProgramCacheKey = () => "unit-print";
      return m;
    }
    // 自己另外做的東西（球、管子、地形）也用一樣的紙纖維；color、rough 之外的設定直接給 three.js
    function skin(o = {}, k = 1) {
      const m = new T.MeshStandardMaterial({ roughness: 0.75, ...o });
      m.onBeforeCompile = (e) => {
        Object.assign(e.uniforms, { tFine: paper() });
        e.vertexShader = e.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=vec3(position.x+position.z*.7,position.y+position.z*.7,0.);");
        e.fragmentShader = e.fragmentShader.replace("#include <common>", `#include <common>\n#define K ${k.toFixed(2)}\nuniform sampler2D tFine;varying vec3 vP;float pH;`).replace("#include <color_fragment>", "#include <color_fragment>\n" + FIBER).replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + BUMP);
      };
      m.customProgramCacheKey = () => "unit-skin" + k;
      return m;
    }
    // 引擎裡的玻璃、水、金屬：形狀要多帶一個屬性才畫得出來
    const fit = (G) => { if (!G.attributes.iRest) G.setAttribute("iRest", new T.BufferAttribute(new Float32Array(G.attributes.position.count * 4).fill(0.37), 4)); return G; };
    // 會發光的東西：顏色可以比白色還亮
    const glow = (color, k = 1, o = {}) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), toneMapped: false, ...o });
    let soft = null;
    function halo(color, k, size) {
      if (!soft) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.18, 0.62], [0.42, 0.22], [0.7, 0.06], [1, 0]].forEach(([p, a]) => q.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = q; x.fillRect(0, 0, 128, 128); soft = new T.CanvasTexture(c); }
      const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: soft, color: new T.Color(color).multiplyScalar(k), transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
      m.renderOrder = 9;
      return m;
    }
    // 一塊一塊的形狀接成一個，畫起來比較快
    class Join {
      constructor(at) { this.at = at; this.n = 0; this.l = []; }
      add(...a) { this.l.push(a); this.n += a[0].length / 3; }
      done() {
        const n = this.n, G = new T.BufferGeometry(), p = new Float32Array(n * 3), m = new Float32Array(n * 3), c = new Float32Array(n * 4), s = new Float32Array(n * 4), q = new Float32Array(n * 3);
        let k = 0;
        for (const [pos, nor, cell, side, aP] of this.l) {
          p.set(pos, k * 3); m.set(nor, k * 3); q.set(aP, k * 3);
          for (let i = 0; i < pos.length / 3; i++) { c.set(cell, (k + i) * 4); s.set(side, (k + i) * 4); s[(k + i) * 4 + 3] = this.at; }
          k += pos.length / 3;
        }
        for (const [name, a, w] of [["position", p, 3], ["normal", m, 3], ["aC", c, 4], ["aS", s, 4], ["aP", q, 3]]) G.setAttribute(name, new T.BufferAttribute(a, w));
        return G;
      }
    }

    // ---------- 小劇場 ----------
    class Theatre extends X.Desk {
      constructor(o) {
        super(o);
        this.set = new T.Group();
        this.stage.scene.add(this.set);
        this.sheet2 = new this.under.constructor(4096); // 每一塊木板正面的圖
        this.eyeAt = { value: V(0, D, 0) };
        this.face = printed(this.eyeAt);
        this.cards = new Map();
        this.moves = new Set();
        this.old = new Set();
        this.cells = new Map();
        const step = this.world.step.bind(this.world);
        this.world.step = (t) => { const a = step(t); return this.play(t) || a; };
        this.over.size([0, 0, 8, 8], 1); this.over.done();
        stages.add(this);
      }
      get cfg() { return this.o.cfg || {}; }
      // 眼睛看出去，(x, z) 這一點如果在前後 at 的立牌上，實際上有多高
      stands(x, z, at) { const E = this.E, q = (at - E.z) / (z - E.z); return [E.x + (x - E.x) * q, E.y * (1 - q)]; }
      // 平放在高度 y 的板子上
      flat(x, z, y) { const E = this.E, q = (E.y - y) / E.y; return [E.x + (x - E.x) * q, E.z + (z - E.z) * q]; }
      // 換光的顏色：太陽快下山、晚上。桌子自己補回來，才接得上網頁的桌面
      tone(key, rest = [1, 1, 1]) {
        const s = this.stage, C = s.key.color, D2 = s.dome.color, tint = (c, k) => { c.k = k; if (c.own) return; c.own = c.setRGB; c.setRGB = function (r, g2, b) { return this.own(r * this.k[0], g2 * this.k[1], b * this.k[2]); }; };
        tint(C, key); tint(D2, rest);
        const m = (rest[0] + rest[1] + rest[2]) / 3;
        s.scene.environmentIntensity = 0.85 * m;
        s.amb.intensity = Math.PI * m;
        this.lit = key.map((v, i) => 1 / Math.max(0.05, 0.62 * v + 0.38 * rest[i]));
        this.dye();
        s.n = 0;
      }
      dye() { const q = 1 / (this.dim || 1), l = this.lit || [1, 1, 1]; if (this.table) this.table.material.color.setRGB(q * l[0], q * l[1], q * l[2], T.LinearSRGBColorSpace || ""); }
      // 桌面比圖低 13：木紋照這個深度往回推，兩邊的木板縫才會和網頁的桌面接成一條
      wood() {
        super.wood();
        const M = this.table, t = this.place, r = this.rect;
        if (M) M.position.y = -13;
        if (!M || !t || !r) return;
        const e = this.stage.cut ? this.stage.cut.eye : [0, 0, D], cx = (r[0] + r[2]) / 2 + e[0], cz = (r[1] + r[3]) / 2 + e[1], q = e[2] / (e[2] + 13), m = M.material.map;
        const u = (x) => (t.x + (cx + (x - cx) * q - r[0]) * t.k) / t.tile[0], v = (z) => (t.y + (cz + (z - cz) * q - r[1]) * t.k) / t.tile[1];
        m.repeat.set(u(r[2] + 80) - u(r[0] - 80), v(r[3] + 80) - v(r[1] - 80));
        m.offset.set(u(r[0] - 80), 1 - v(r[3] + 80));
      }
      // 按鈕、拉桿現在選到哪裡（自己另外做模型的那幾課要看）
      state() {
        const f = this.o.figure, all = (q) => (f ? [...f.querySelectorAll(q)] : []), on = (b) => b.getAttribute("aria-pressed") === "true";
        return { seg: all(".sc-seg").map((s) => [...s.children].findIndex(on)), range: all(".sc-range input").map((i) => Number(i.value)), tog: all(".sc-tog").map(on), cap: f && f.querySelector(".sc-cap") ? f.querySelector(".sc-cap").textContent : "" };
      }
      // 另外站上去的小立牌：[{ name, x, y, s }]，x 是中間、y 是腳、s 是多大（圖的單位）
      extra(list) {
        const M = L.UnitShowTools && L.UnitShowTools.make;
        if (!M || !list) return [];
        if (!this.shelf) (this.shelf = this.o.host.appendChild(document.createElement("div"))), (this.shelf.className = "ub-shelf"), this.shelf.setAttribute("aria-hidden", "true");
        return list.flatMap((q, i) => {
          let e = this.shelf.querySelector(`[data-pic="${q.name}"][data-n="${i}"]`);
          if (!e && !(e = M(q.name))) return [];
          if (!this.shelf.contains(e)) (e.dataset.n = i), this.shelf.append(e);
          const k = q.s / 36;
          return cutout(e, k, q.x - 16 * k, q.y - 33 * k, 900 + i, { serif: this.o.serif, sans: this.o.sans }).map((s) => ({ ...s, stand: q.flat ? false : true, id: q.id || q.name }));
        });
      }
      update(t = {}) {
        const o = this.o, c = this.cfg, s = o.svg();
        if (!s || this.dead) return;
        if (c.dress) c.dress(s, this.state());
        const R = (this.R = o.box ? boxes(s, { serif: o.serif, sans: o.sans }) : s.tagName === "CANVAS" ? { x: 0, y: 0, w: s.width / 2, h: s.height / 2, list: [] } : X.read(s, { serif: o.serif, sans: o.sans, scale: 1 })), e = o.edge;
        if (c.pics) R.list = [...R.list, ...this.extra(c.pics(this.state(), R, s))];
        this.mat = c.mat === undefined ? Boolean(o.box) : c.mat;
        this.lay = c.lay === undefined ? Boolean(o.box) : Boolean(c.lay);
        const r = (this.rect = [R.x - e[3], R.y - e[0], R.x + R.w + e[1], R.y + R.h + e[2]]), cx = (r[0] + r[2]) / 2, cz = (r[1] + r[3]) / 2;
        this.home = { x: -40, z: this.lay ? 860 : D, d: D, ...(c.eye || {}) };
        this.eye = { x: this.home.x + this.sway.x, z: this.home.z + this.sway.z, d: this.home.d };
        this.E = this.eyeAt.value = V(cx + this.home.x, this.home.d, cz + this.home.z);
        const desk = this.lay && !c.front;
        this.stage.light(desk ? "desk" : "orbit");
        // 桌上的燈很亮：平放的整個調暗一點，顏色才和原本的圖一樣（桌子自己補回來，才接得上網頁的桌面）
        const dim = desk ? 0.6 : 1;
        this.face.up.value.set(...(desk ? [3.6, 3.75, 4.05] : [1.02, 1.05, 1.15]));
        this.face.flat.value.set(...(desk ? [1.02, 1.07, 1.12] : [0.8, 0.82, 0.88]));
        if (!this.table) this.bench();
        this.stage.out.uniforms.e.value = dim;
        this.dim = dim;
        this.dye();
        this.world.lens = { ...this.eye, cx, cz };
        this.lens();
        this.build(R, c, t);
        this.stage.bounds(V(cx, this.lay ? 20 : 60, cz), Math.hypot(r[2] - r[0], r[3] - r[1]) / 2 + (this.lay ? 40 : 90));
        this.wood();
        if (c.show && !this.show) this.show = c.show(this, this.kit) || {};
        if (this.show && this.show.update) this.show.update({ ...this.state(), ...t, R });
        this.stage.n = 0;
        this.wake();
      }
      look(x, z) { const n = this.sway, k = this.lay ? 2 : 1; n.tx = x * 165 * k; n.tz = z * 95 * k; if (Math.abs(n.tx - n.x) > 1 || Math.abs(n.tz - n.z) > 1) this.wake(); }

      // 綠色的切割墊：印著格子和刻度
      lines(R) {
        const key = R.w.toFixed(0) + "x" + R.h.toFixed(0);
        if (this.grid && this.grid.key === key) return this.grid.list;
        const L = (d, stroke, sw) => ({ no: -1, more: {}, b: [0, 0, 0, 0], s: { t: "path", d, m: [1, 0, 0, 1, 0, 0], s: { fill: "none", stroke, sw, op: 1, dash: "", fs: 16 } } }), n = 26, x0 = (R.w % (n * 5)) / 2 || n * 2.5, y0 = (R.h % (n * 5)) / 2 || n * 2.5;
        let a = "", b = "";
        for (let i = -5, x; (x = x0 + i * n) < R.w; i++) if (x > 2) i % 5 ? (a += `M${x.toFixed(1)} 0V${R.h.toFixed(1)}`) : (b += `M${x.toFixed(1)} 0V${R.h.toFixed(1)}`);
        for (let i = -5, y; (y = y0 + i * n) < R.h; i++) if (y > 2) i % 5 ? (a += `M0 ${y.toFixed(1)}H${R.w.toFixed(1)}`) : (b += `M0 ${y.toFixed(1)}H${R.w.toFixed(1)}`);
        return (this.grid = { key, list: [L(a, "rgba(214,238,222,0.13)", 1), L(b, "rgba(214,238,222,0.3)", 1.3)] }).list;
      }
      // 把圖分成：後面的牆（天空）、地板、一塊一塊的東西、印在上面的線和字
      sort(R, c) {
        const W = R.w, H = R.h, lay = this.lay, P = [], ink = [], wall = [], floor = [], small = c.small || 5;
        const ground = typeof c.ground === "function" ? c.ground(R) : c.ground;
        let hz = ground || 0;
        if (this.mat) floor.push(...this.lines(R));
        R.list.forEach((s, no) => {
          if (s.t === "pic") { const b = box(s.cut), it = { s, no, f: [0.996, 0.988, 0.957, 1], st: null, sw: 0, op: 1, sh: null, more: { thick: 5 }, rings: s.cut, solid: true, items: s.items, up: s.stand, b }; if (s.cut.length) P.push(it); return; }
          if (s.t === "text" && c.ink) s = { ...s, s: { ...s.s, fill: c.ink } }; // 暗的背景，字要亮
          const f0 = s.t === "text" || s.t === "line" ? null : rgba(s.s.fill), st = rgba(s.s.stroke), sw = st && s.s.sw ? s.s.sw * Math.hypot(s.m[0], s.m[1]) : 0, sh = X.shapeOf(s);
          const f = f0 && (sh.k !== "path" || rings(sh).some((p) => Math.abs(area(p)) > 0.5)) ? f0 : null, it = { s, no, f, st, sw, sh, op: s.s.op };
          const b = (it.b = s.t === "text" ? [sh.x, sh.y - s.s.fs, sh.x, sh.y] : sh.k === "path" ? box(sh.P.map((q) => q.p)) : [sh.x - sh.w / 2, sh.y - sh.h / 2, sh.x + sh.w / 2, sh.y + sh.h / 2]);
          const more = (it.more = (c.piece && c.piece(s.el, s.s, it, R)) || {});
          if (s.thick !== undefined && more.thick === undefined) more.thick = s.thick;
          if (s.side && !more.side) more.side = s.side;
          if (more.skip) return;
          if (more.tint) { const q = { ...s.s, op: 1 }; if (q.fill !== "none") q.fill = more.tint; if (q.stroke !== "none") q.stroke = more.tint; it.s = { ...s, s: q }; it.op = 1; if (it.f) it.f = rgba(more.tint); if (it.st) it.st = rgba(more.tint); }
          const wide = b[2] - b[0] > W * 0.94, tall = b[3] - b[1] > H * 0.9;
          if (more.wall) return void wall.push(it);
          if (more.floor || (lay && f && wide && tall && !more.piece)) return void floor.push(it);
          if (!lay && f && wide && b[1] <= R.y + 2 && !more.piece) return void wall.push(it);
          if (!lay && f && wide && b[3] >= R.y + H - 2 && b[1] > R.y + H * 0.3 && !more.piece) { floor.push(it); if (!ground) hz = hz || b[1]; return; }
          const full = it.f && it.f[3] * it.op > 0.72, d = Math.min(b[2] - b[0], b[3] - b[1]);
          if (s.t === "text" || more.ink || s.s.dash || (it.op < 0.72 && !more.piece)) return void ink.push(it);
          if (full && d + sw >= small) {
            it.rings = rings(sh).map((p) => thin(grow(p, sw / 2), 0.16)); P.push(it);
            // 桌腳那種：和桌面畫在同一筆，可是只有一條線
            const legs = sh.k === "path" && sw >= 3 && !more.solo ? sh.P.filter((q) => q.p.length === 2 && Math.hypot(q.p[0][0] - q.p[1][0], q.p[0][1] - q.p[1][1]) > 14) : [];
            if (legs.length) P.push({ ...it, sh: { ...sh, P: legs }, f: null, line: true, rings: null });
          }
          else if (!f || !full) (it.line = true), (sw >= 3 ? P : ink).push(it);
          else ink.push(it);
        });
        if (!hz) {
          hz = R.y + H * (c.low || 0.86);
          // 有字剛好壓在牆和地板的交界：地板往下讓一點，字才不會被切掉
          for (const it of ink) if (it.s.t === "text" && it.b[3] < hz + it.s.s.fs * 0.62 && it.b[3] + it.s.s.fs * 0.3 > hz) hz = Math.min(R.y + H - 14, it.b[3] + it.s.s.fs * 0.3 + 3);
        }
        // 線和小東西：畫在下面那一塊上；下面沒有東西的粗線自己是一塊
        const holds = (p, it) => { if (p.up || !p.rings || p.no > it.no || !meet(p.b, it.b, 0.5)) return false; const q = it.s.t === "text" ? [[it.b[0], (it.b[1] + it.b[3]) / 2]] : it.sh.k === "path" ? it.sh.P.flatMap((x) => x.p) : [[it.sh.x, it.sh.y]], n = q.filter((v) => p.rings.some((k) => inside(k, v[0], v[1]))).length; return n >= q.length * 0.55; };
        const keep = [], under = (it) => { for (let i = keep.length - 1; i >= 0; i--) if (holds(keep[i], it)) return keep[i]; return null; };
        for (const it of P) {
          if (it.items) { keep.push(it); continue; }
          if (it.s.raised && it.sw > 5) (it.more.piece = 1), (it.more.thick = 9);
          if (it.line && !it.more.piece && it.sw < 9 && (under(it) || (lay && it.sw < 5))) { ink.push(it); continue; }
          if (it.line) (it.rings = bars(it.sh.P || rings(it.sh).map((p) => ({ p, shut: true })), it.sw)), (it.solid = true);
          it.b = box(it.rings);
          if (it.s.s.clip) { for (const q of it.s.s.clip) it.rings = it.rings.map((p) => trim(p, { x: q.m[4] + q.x * q.m[0], y: q.m[5] + q.y * q.m[3], w: q.w * q.m[0], h: q.h * q.m[3] })).filter((p) => p.length > 2); it.b = box(it.rings); }
          if (it.rings.length && !this.o.box && !c.over && (it.b[0] < R.x - 1 || it.b[2] > R.x + W + 1 || it.b[1] < R.y - 1 || it.b[3] > R.y + H + 1)) (it.rings = it.rings.map((p) => trim(p, R)).filter((p) => p.length > 2)), (it.b = box(it.rings));
          if (it.rings.length) keep.push(it);
        }
        for (const it of ink) it.on = it.more.on ? null : under(it);
        return { P: keep, ink, wall, floor, hz };
      }
      // 哪些是同一個東西（一棵樹、一個人）：同一個 <g>，或是連在一起畫的
      group(P, R) {
        const svg = this.o.svg(), W = R.w, G = [], size = new Map();
        const big = (x) => { if (x.tagName !== "g" || x.children.length < 2) return false; if (!size.has(x)) { let w = 0; try { w = x.getBBox().width; } catch (_) {} size.set(x, w > W * 0.7); } return size.get(x); };
        const top = (e) => { const line = []; for (let a = e; a && a !== svg; a = a.parentNode) line.unshift(a); let i = 0; while (i < line.length - 1 && big(line[i])) i++; return line[i]; };
        for (const it of P) {
          let k;
          if (it.up || it.s.raised) G.push((k = { key: it.s.el, up: it.up, list: [] }));
          else if (this.o.box) {
            // 網頁做的卡片：完全在裡面的東西跟著那一張
            const p = [...G].reverse().find((q) => q.b && q.b[0] <= it.b[0] + 1 && q.b[1] <= it.b[1] + 1 && q.b[2] >= it.b[2] - 1 && q.b[3] >= it.b[3] - 1 && q.b[2] - q.b[0] < W * 0.92);
            k = p || null;
            if (!k) G.push((k = { key: it.s.el, b: it.b, list: [] }));
          } else {
            const t = it.more.key || top(it.s.el);
            k = G.find((q) => q.key === t);
            if (!k && t === it.s.el && !it.more.solo) { const l = G[G.length - 1]; if (l && l.loose && l.list.some((p) => meet(p.b, it.b, 1.5) && this.touch(p, it))) k = l; }
            if (!k) G.push((k = { key: t, loose: t === it.s.el && !it.more.solo, list: [] }));
          }
          k.list.push(it);
          it.g = k;
        }
        return G;
      }
      touch(a, b) { const t = (p, q) => p.rings.some((r) => r.some((v) => q.rings.some((k) => inside(k, v[0], v[1])))); return a.line || b.line || t(a, b) || t(b, a); }
      build(R, c, t) {
        const lay = this.lay, { P, ink, wall, floor, hz } = this.sort(R, c), G = this.group(P, R), bottom = R.y + R.h, x0 = R.x, x1 = R.x + R.w, deep = c.block || 0;
        this.hz = hz;
        this.back = deep ? bottom - deep : hz; // 牆站在哪裡
        P.sort((a, b) => a.no - b.no);
        for (const it of P) { const d = Math.min(it.b[2] - it.b[0], it.b[3] - it.b[1]); it.thick = it.more.thick || (lay ? clamp(d * 0.1, 1.6, c.thick || 6) : clamp(d * 0.12, 1.6, 6)); }
        if (lay) P.forEach((it, i) => { let y = it.more.y || 0; if (it.up) { const x = (it.b[0] + it.b[2]) / 2, z = it.b[3] - 3; for (let j = 0; j < i; j++) if (!P[j].up && P[j].top > y && P[j].rings.some((r) => inside(r, x, z))) y = P[j].top; it.y = it.top = y; it.z = this.flat(x, it.b[3], y)[1]; return; } for (let j = 0; j < i; j++) { const p = P[j]; if (!p.up && p.top > y && meet(p.b, it.b, -0.5) && this.touch(p, it)) y = p.top; } it.y = y; it.top = y + it.thick; });
        else {
          for (const k of G) {
            k.foot = Math.max(...k.list.map((p) => p.b[3]));
            const m = k.list.find((p) => p.more.at !== undefined);
            k.at = m ? m.more.at : deep ? bottom + 2 : k.foot > hz + 3 ? Math.min(k.foot, bottom - 4) : hz + 9;
            k.air = !deep && k.foot <= hz + 3;
          }
          // 後畫的疊在前面
          P.forEach((it, i) => {
            let z = it.g.at + (it.more.dz || 0);
            for (let j = 0; j < i; j++) { const p = P[j]; if (p.z + 5 > z && meet(p.b, it.b, -0.5) && this.touch(p, it)) z = Math.max(z, p.z + (p.g === it.g ? 1.5 : 4)); }
            it.z = deep ? z : Math.min(z, bottom + 44);
          });
        }
        this.paint({ P, ink, wall, floor, R, c });
        const seen = new Set(), pad = lay ? 12 : 10, pack = this.pack;
        const card = (id, sig, at, make, info) => {
          seen.add(id);
          const old = this.cards.get(id);
          sig += pack;
          if (old && old.sig === sig) { Object.assign(old, info); return old; }
          const J = new Join(at);
          make(J);
          const mesh = new T.Mesh(J.done(), this.face), k = { id, sig, mesh, at, ...info };
          mesh.receiveShadow = true;
          mesh.castShadow = !(info && info.back && c.shade === false);
          mesh.position.z = at;
          this.set.add(mesh);
          this.cards.set(id, k);
          const m = old && this.moves.has(old) && /rise|drop|place/.test(old.act) ? old : null; // 還在出場就又變了：接著原來的動作
          if (m) { this.toss(old, true); Object.assign(k, { t0: m.t0, ms: m.ms, act: m.act, said: m.said }); this.moves.add(k); this.pose(k, clamp((g.performance.now() - k.t0) / k.ms, 0, 1)); }
          else if (old) { this.toss(old, true); if (!t.live && !t.still && k.c && old.c) this.slide(k, old); }
          else if (!t.live && !t.still) this.stand(k);
          return k;
        };
        const wc = this.cells.get("wall"), fc = this.cells.get("floor"), r = 12;
        if (lay) {
          if (!c.bare) card("floor", ["floor", x0, x1, bottom, fc && fc.u].join(), 0, (J) => { this.board(J, [round(x0, R.y, x1, bottom, 5)], 0, 3, fc); this.board(J, [round(x0 - pad, R.y - pad, x1 + pad, bottom + pad, 9)], -3, 10, null, OAK); }, { base: true });
        } else {
          if (!c.bare) card("wall", ["wall", this.back, x0, x1, R.y, wc && wc.u].join(), this.back, (J) => this.plate(J, [[...arc(x1 - r, R.y + r, r, -Math.PI / 2, 0, 8), [x1, this.back + 1], [x0, this.back + 1], ...arc(x0 + r, R.y + r, r, Math.PI, Math.PI * 1.5, 8)]], this.back, 7, wc), { back: true });
          if (!c.bare) card("floor", ["floor", hz, x0, x1, bottom, deep, fc && fc.u].join(), 0, (J) => {
            if (deep) {
              // 切開的地：前面看得到裡面，上面是地面
              const h = this.stands(0, hz, bottom)[1];
              this.plate(J, [[[x0, hz], [x1, hz], [x1, bottom], [x0, bottom]]], bottom, deep, fc, { more: { side: c.top || "#8d6440" } });
              this.lid = h;
            } else this.board(J, [[[x0, hz], [x1, hz], [x1, bottom], [x0, bottom]]], 0, 3, fc);
            this.board(J, [round(x0 - pad, (deep ? this.back : hz) - 14, x1 + pad, bottom + pad, 8)], deep ? 0 : -3, deep ? 13 : 10, null, OAK);
          }, { base: true });
        }
        const n = new Map();
        for (const k of G) {
          k.list.sort((a, b) => a.no - b.no);
          k.at = lay && !k.up ? 0 : Math.min(...k.list.map((p) => p.z));
          const b = (k.b = box(k.list.flatMap((p) => p.rings))), first = k.list[0], name = (p) => `${Math.round((p.b[2] - p.b[0]) / 4)},${Math.round((p.b[3] - p.b[1]) / 4)},${p.f && !this.o.box ? css(p.f) : ""}`, raw = k.up ? "p" + (k.list[0].s.id || "") : this.o.box ? "e" : k.list.length + "|" + [first, k.list[1] || first, k.list[k.list.length - 1]].map(name).join("|"), m = n.get(raw) || 0;
          n.set(raw, m + 1);
          k.c = [(b[0] + b[2]) / 2, b[3], k.at];
          card(first.more.id || raw + "#" + m, k.list.map((p) => [p.b.map((v) => v.toFixed(1)).join(), (lay ? p.y : p.z).toFixed(1), p.rings.length, p.thick.toFixed(1), this.cells.get(p).sig].join(";")).join("|"), k.at, (J) => { for (const p of k.list) lay && !k.up ? this.board(J, p.rings, p.top, p.thick, p.s.wood ? null : this.cells.get(p), p.s.wood ? linear(p.s.wood) : null, p) : this.plate(J, p.rings, p.z, p.thick, this.cells.get(p), p); }, { air: k.air, g: k, c: k.c });
        }
        for (const [id, k] of [...this.cards]) if (!seen.has(id)) { this.cards.delete(id); this.toss(k, t.live || t.still); }
        this.G = G;
      }
      // 每一塊正面印的東西，全部排進一張大圖。只有變了的那幾格重畫
      paint({ P, ink, wall, floor, R, c }) {
        const S = clamp((this.px || 2) * 1.2, 1.3, 2.5), pad = 4, list = [], lay = this.lay, hz = this.hz, base = this.back, bottom = R.y + R.h;
        const add = (key, b, draw, col) => list.push({ key, b: [b[0] - 1, b[1] - 1, b[2] + 1, b[3] + 1], draw, col });
        const on = (it) => ink.filter((k) => k.on === it), loose = ink.filter((k) => !k.on), up = (k) => k.more.on === "wall" || (k.more.on !== "floor" && (k.b[1] + k.b[3]) / 2 <= hz + 2);
        const body = c.paper ? rgba(c.paper) : this.mat ? [0.16, 0.36, 0.315, 1] : lay ? [0.992, 0.98, 0.945, 1] : [0.965, 0.945, 0.895, 1];
        if (lay) add("floor", [R.x, R.y, R.x + R.w, bottom], [...floor, ...loose], body);
        else {
          add("wall", [R.x, R.y, R.x + R.w, base + 2], [...wall, ...loose.filter(up)], body);
          add("floor", [R.x, hz, R.x + R.w, bottom], [...floor, ...loose.filter((k) => !up(k))], floor[0] ? floor[0].f : c.floor ? rgba(c.floor) : [0.9, 0.85, 0.74, 1]);
        }
        for (const it of P) add(it, it.b, it.items ? it.items.map((s) => ({ s })) : [it, ...on(it)], it.line || (it.sw && it.st) ? it.st : it.f);
        // 一排一排往下放
        const wmax = Math.max(1024, ...list.map((k) => Math.ceil((k.b[2] - k.b[0]) * S) + pad * 2)), sorted = [...list].sort((a, b) => b.b[3] - b.b[1] - (a.b[3] - a.b[1]));
        let x = 0, y = 0, row = 0;
        for (const k of sorted) {
          const w = Math.ceil((k.b[2] - k.b[0]) * S) + pad * 2, h = Math.ceil((k.b[3] - k.b[1]) * S) + pad * 2;
          if (x + w > wmax) (x = 0), (y += row), (row = 0);
          Object.assign(k, { x, y, w, h });
          x += w; row = Math.max(row, h);
        }
        const sh = this.sheet2, AW = Math.ceil(wmax), AH = Math.max(sh.c.width === AW && y + row <= sh.c.height ? sh.c.height : 0, Math.ceil((y + row) / 128) * 128), same = sh.t && sh.c.width === AW && sh.c.height === AH;
        sh.size([0, 0, AW, AH], 1);
        if (!same) sh.clear(""), (this.done = new Map());
        const q = sh.x, now = new Map(), rel = (s, b) => [s.t, s.d || s.text || "", s.x, s.y, s.w, s.h, s.r, s.cx, s.rx, s.ry, s.x1, s.y1, s.x2, s.y2, s.m.map((v, i) => (i < 4 ? v.toFixed(3) : (v - b[i - 4]).toFixed(1))).join(), s.s.fill, s.s.stroke, s.s.sw, s.s.op, s.s.dash, s.s.fs].join();
        let fresh = false;
        for (const k of list) {
          const sig = k.draw.map((it) => rel(it.s, k.b)).join("|") + (k.col ? css(k.col) : "") + S.toFixed(2), at = [k.x, k.y, k.w, k.h].join();
          now.set(at, sig);
          this.cells.set(k.key, { u: [(k.x + pad) / AW, (k.y + pad) / AH, S / AW, S / AH], b: k.b, sig: at + "/" + sig });
          if (this.done.get(at) === sig) continue;
          fresh = true;
          q.setTransform(1, 0, 0, 1, 0, 0);
          q.save();
          q.beginPath(); q.rect(k.x, k.y, k.w, k.h); q.clip();
          q.globalAlpha = 1;
          q.fillStyle = k.col ? css([...k.col.slice(0, 3), 1]) : "#000"; q.fillRect(k.x, k.y, k.w, k.h);
          sh.sx = sh.sy = S;
          sh.rect = [k.b[0] - (k.x + pad) / S, k.b[1] - (k.y + pad) / S];
          for (const it of k.draw) sh.draw(it.s);
          q.restore();
        }
        for (const k of [...this.cells.keys()]) if (!list.some((l) => l.key === k)) this.cells.delete(k);
        this.done = now;
        if (fresh || !same) sh.done();
        this.pack = "/" + AW + "x" + AH + "@" + S.toFixed(2);
        this.face.print.value = sh.t;
      }
      // 印刷的位置：[u0, v0, 一格多寬, 一格多高]。寬是負的：這一塊是平放的
      spot(cell, lie) { if (!cell) return [0, 0, 0, 0]; const { u, b } = cell; return [u[0] - b[0] * u[2], 1 - u[1] + b[1] * u[3], lie ? -u[2] : u[2], -u[3]]; }
      edge(it) { if (!it || !it.b) return WOOD; if (it.more && it.more.side) return linear(it.more.side); return it.f && Math.min(it.b[2] - it.b[0], it.b[3] - it.b[1]) < 13 ? linear(css(it.line ? it.st : it.f)).map((v) => v * 0.8 + 0.02) : WOOD; }
      // 立著的板子：正面在 at，厚度往後
      plate(J, list, at, thick, cell, it) {
        if (!list.length) return;
        const { p, n, e, x: ox, y: oy } = solid(list, thick, it && it.solid, 0.7), pos = new Float32Array(p.length), aP = new Float32Array(p.length);
        for (let i = 0; i < p.length; i += 3) {
          const x = p[i] + ox, z = oy - p[i + 1], d = p[i + 2] + e, [a, b] = this.stands(x, z, at);
          pos[i] = a; pos[i + 1] = b; pos[i + 2] = at - J.at - thick + d;
          aP[i] = x + d * 3; aP[i + 1] = z + d * 3; aP[i + 2] = d;
        }
        J.add(pos, n, this.spot(cell), it && !it.b && it.more ? linear(it.more.side) : this.edge(it), aP);
      }
      // 平放的板子：上面在 y，厚度往下
      board(J, list, y, thick, cell, color, it) {
        if (!list.length) return;
        const { p, n, e, x: ox, y: oy } = solid(list, thick, it && it.solid, it ? 0.7 : 1.2), pos = new Float32Array(p.length), nor = new Float32Array(p.length), aP = new Float32Array(p.length);
        for (let i = 0; i < p.length; i += 3) {
          const x = p[i] + ox, z = oy - p[i + 1], d = p[i + 2] + e, [a, b] = this.flat(x, z, y);
          pos[i] = a; pos[i + 1] = y - thick + d; pos[i + 2] = b - J.at;
          nor[i] = n[i]; nor[i + 1] = n[i + 2]; nor[i + 2] = -n[i + 1];
          aP[i] = x; aP[i + 1] = z + d * 2; aP[i + 2] = d;
        }
        J.add(pos, nor, this.spot(cell, true), color || this.edge(it), aP);
      }
      // ---------- 動作 ----------
      // 出場：站著的從躺平立起來，像打開立體書；掛著的、平放的從上面放下來
      stand(k) {
        if (k.base) return;
        const n = this.moves.size;
        k.t0 = g.performance.now() + (k.back ? 0 : 160 + Math.min(900, (this.lay ? 0 : Math.max(0, k.at - this.hz) * 1.3) + n * 42));
        k.ms = k.back ? 640 : this.lay ? 480 : 700;
        k.act = k.g && k.g.up ? "rise" : this.lay ? "place" : k.air ? "drop" : "rise";
        if (k.g && k.g.up) (k.t0 += 420), (k.ms = 620);
        this.go(k);
      }
      // 換了位置就滑過去；沒有換位置、只是換了樣子就跳一下
      slide(k, old) {
        k.dx = old.c[0] - k.c[0]; k.dy = k.c[1] - old.c[1];
        const d = Math.hypot(k.dx, k.dy);
        if (d > 420) return;
        k.t0 = g.performance.now();
        k.ms = d < 0.6 ? 300 : 260 + Math.min(260, d);
        k.act = d < 0.6 ? "hop" : "slide";
        if (d < 0.6 && !this.lay) return;
        this.go(k);
      }
      go(k) { this.moves.add(k); this.pose(k, 0); this.wake(); }
      pose(k, t) {
        const m = k.mesh, spring = t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) + Math.sin(Math.min(1, t) * Math.PI) * 0.1 * t, h = (k.up || 0) - (k.dip || 0);
        m.visible = true;
        if (k.act === "drop") (m.position.y = (1 - spring) * 300), (m.visible = t > 0);
        else if (k.act === "place") { const q = t < 0.62 ? (t / 0.62) ** 2 : 1, b = t < 0.62 ? 0 : Math.sin(((t - 0.62) / 0.38) * Math.PI) * 5 * (1 - t) * 2; m.position.y = (1 - q) * 120 + b + h; m.visible = t > 0; }
        else if (k.act === "slide") { const q = Math.pow(1 - t, 3); m.position.x = k.dx * q; m.position.y = (this.lay ? Math.sin(Math.min(1, t) * Math.PI) * 16 : (k.air ? k.dy : 0) * q) + h; m.position.z = k.at - (k.air ? 0 : k.dy) * q; }
        else if (k.act === "hop") m.position.y = Math.sin(Math.min(1, t) * Math.PI) * 9 + h;
        else if (k.act === "fold") (m.rotation.x = -1.55 * t * t), (m.visible = t < 1);
        else if (k.act === "lift") (m.position.y = 200 * t * t), (m.visible = t < 1);
        else m.rotation.x = (1 - spring) * (k.back ? 1.5 : -1.5);
      }
      play(t) {
        for (const k of [...this.moves]) {
          const p = (t - k.t0) / k.ms;
          if (p < 0) continue;
          if (k.act === "rise" && p > 0.42 && !k.said) (k.said = true), this.o.sound && this.o.sound(k);
          if (k.act === "place" && p > 0.6 && !k.said) (k.said = true), this.o.sound && this.o.sound(k);
          this.pose(k, Math.min(1, p));
          if (p >= 1) { this.moves.delete(k); if (this.old.has(k)) this.bin(k); }
        }
        // 手指碰到的那一塊：往上浮一點，按下去會沉
        let more = false;
        for (const k of this.cards.values()) {
          const a = (k.upTo || 0) - (k.up || 0), b = (k.dipTo || 0) - (k.dip || 0);
          if (!a && !b) continue;
          k.up = Math.abs(a) < 0.05 ? k.upTo || 0 : (k.up || 0) + a * 0.25;
          k.dip = Math.abs(b) < 0.05 ? k.dipTo || 0 : (k.dip || 0) + b * 0.45;
          if (!this.moves.has(k)) k.mesh.position.y = k.up - k.dip;
          more = true;
        }
        const s = this.show && this.show.play ? this.show.play(t, clamp((t - (this.then || t)) / 1000, 0, 0.05)) : false;
        this.then = t;
        return this.jig(t) || this.moves.size > 0 || more || s;
      }
      // 原本的圖有些東西會一直動（跳舞的姊姊、冷得發抖的人）：木板也跟著動
      jig(t) {
        let on = false;
        for (const k of this.cards.values()) {
          if (k.wig === undefined) k.wig = (k.g && !this.lay && k.g.list[0].s.el.closest(".sc-act, .sc-shiver")) || null;
          if (!k.wig || this.moves.has(k)) continue;
          const c = k.wig.classList, live = !this.o.calm && (c.contains("sc-shiver") || Boolean(k.wig.closest(".is-on"))), m = k.mesh;
          if (!live) { if (k.wild) (k.wild = false), m.position.set(0, 0, k.at), (m.rotation.z = 0), (on = true); continue; }
          on = k.wild = true;
          const s = t / 1000, [x, y] = this.stands(k.c[0], k.c[1], k.at), a = c.contains("a-sway") ? Math.sin(s * 5.1) * 0.075 : 0;
          m.rotation.z = a;
          m.position.x = x - (x * Math.cos(a) - y * Math.sin(a)) + (c.contains("sc-shiver") ? Math.sin(s * 46) * 1.5 : 0);
          m.position.y = y - (x * Math.sin(a) + y * Math.cos(a)) + (c.contains("a-up") ? Math.abs(Math.sin(s * 4.4)) * 9 : a ? Math.abs(Math.sin(s * 5.1)) * 4 : 0);
        }
        return on;
      }
      // 哪一塊是這個元素的
      owner(el) { if (!el) return null; for (const k of this.cards.values()) if (k.g && k.g.list.some((p) => p.s.el === el || (p.s.el.contains && el.contains(p.s.el)))) return k; return null; }
      on(k, o) { if (!o || k === o) return k === o; const a = k.g && k.g.up && k.g.b, b = o.g && o.g.b; return Boolean(a && b && (a[0] + a[2]) / 2 > b[0] && (a[0] + a[2]) / 2 < b[2] && a[3] > b[1] && a[3] < b[3] + 4); }
      hover(el) { const o = this.lay ? this.owner(el) : null; for (const k of this.cards.values()) { const to = this.on(k, o) ? 5 : 0; if ((k.upTo || 0) !== to) (k.upTo = to), this.wake(); } }
      press(el) { const o = this.lay ? this.owner(el) : null; for (const k of this.cards.values()) { const to = this.on(k, o) ? 4 : 0; if ((k.dipTo || 0) !== to) (k.dipTo = to), this.wake(); } }
      // 收起來：往前倒下；掛著的往上拉走
      toss(k, now) { this.moves.delete(k); if (now) return this.bin(k); this.old.add(k); k.t0 = g.performance.now(); k.ms = 230; k.act = k.air || this.lay ? "lift" : "fold"; this.go(k); }
      bin(k) { this.old.delete(k); this.moves.delete(k); this.set.remove(k.mesh); k.mesh.geometry.dispose(); }
      rise() { for (const k of this.cards.values()) this.stand(k); if (this.show && this.show.rise) this.show.rise(); }
      final(n) { for (const k of [...this.old]) this.bin(k); for (const k of this.moves) this.pose(k, 1); this.moves.clear(); if (this.show && this.show.still) this.show.still(); super.final(n); }
      dispose() { stages.delete(this); if (this.shelf) this.shelf.remove(); if (this.show && this.show.dispose) this.show.dispose(); for (const k of [...this.cards.values(), ...this.old]) this.bin(k); if (this.sheet2.t) this.sheet2.t.dispose(); this.face.dispose(); super.dispose(); }
    }
    Theatre.prototype.kit = { T, V, D, X, U, skin, fit, glow, halo, clamp, rgba, css, linear, arc, round, box, rings, bars, shapes, solid, Join, inside, area };
    return { Theatre };
  };
})(window);
