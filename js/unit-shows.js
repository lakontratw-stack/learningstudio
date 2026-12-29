(function (g) {
  "use strict";
  const L = (g.LS = g.LS || {});
  if (typeof document === "undefined") return;
  // 國小教室：每一課在桌上怎麼擺、有哪些自己的模型和動作（2026-12-29）。
  // 沒有寫到的課照一般的方式：有地板的站起來，網頁做的卡片平放。寫在 SHOW[名字]，名字和 js/units-scenes.js 的 S.名字 一樣。
  //   lay 平放、ground 地平線的高度、block 切開的地有多深、floor／paper 地板和紙的顏色、eye 眼睛的位置
  //   piece(元素, 樣子, 形狀)：這一塊要不要改——skip 不畫、ink 印在下面那塊上、floor 地板、wall 背景、thick 厚度、at 站的前後
  //   show(桌子, 工具)：自己做的模型。update(按鈕和拉桿的狀態)、play(時間) 回傳 true 就會一直動、dispose 收掉
  const SHOW = {};
  L.UnitShows = { SHOW, of: (v) => { const s = SHOW[v[0]]; return typeof s === "function" ? s(v) : s || {}; } };
  const calm = Boolean(g.matchMedia && g.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const INK = "#10302c", RED = "#d2522e", SUN = "#f5c84c", LEAF = "#4f8a4a", SKY = "#2f6c8f", SOIL = "#a9784a", WATER = "#9fcbe0", PAPER = "#fffefa";
  const rad = (d) => (d * Math.PI) / 180, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);
  // 每次都一樣的亂數：同一棵樹每次長得一樣
  const dice = (s = 7) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const skipAll = (e, s, it) => (it.s.t === "text" ? null : { skip: true });

  // ---------- 做模型的工具 ----------
  // d 是桌子，K 是 js/unit-stage.js 的材料。站著的課用 P(x, y, 前後)，平放的課用 F(x, y, 高度)：x、y 都是原本圖上的位置
  L.UnitKit = (d, K) => {
    const { T, V, X, skin, fit, glow, halo } = K, G = new T.Group(), bin = [];
    d.stage.scene.add(G);
    const P = (x, y, at) => { const [a, b] = d.stands(x, y, at); return V(a, b, at); };
    const F = (x, y, h = 0) => { const [a, b] = d.flat(x, y, h); return V(a, h, b); };
    const add = (o, to = G) => (to.add(o), o);
    const mesh = (geo, mat, o = {}) => { const m = new T.Mesh(geo, mat); m.castShadow = o.cast !== false; m.receiveShadow = o.get !== false; if (o.order) m.renderOrder = o.order; return add(m, o.to); };
    // 圓的東西斜斜地看會被拉長：先壓扁一點，看起來才是圓的
    const relief = (o, k = 1, deep = 0.45) => (o.scale.set(k, k * (d.lay ? 1 : 1 / Math.hypot(1, deep)), k * (d.lay ? 0.87 : deep)), o);
    // 站著的模型：腳在圖上的 (x, y)。離中間遠的會歪，先往回推一點，看起來才是直的
    const stand = (o, x, y, at, k = [1, 1, 0.45]) => { const p = P(x, y, at), q = (K.D - p.y) / K.D, M = new T.Matrix4().makeTranslation(p.x, p.y, at), S = new T.Matrix4().set(1, -(p.x - d.E.x) / (K.D - p.y), 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); o.matrixAutoUpdate = false; o.matrix.copy(M.multiply(S).multiply(new T.Matrix4().makeScale(k[0] * q, k[1], k[2] * q))); return o; };
    // 一張立著的畫，四個角剛好是圖上的 (x0, y0) 到 (x1, y1)
    const sheet = (x0, y0, x1, y1, at, mat, o = {}) => { const n = o.n || 14, G2 = new T.PlaneGeometry(1, 1, n, n), p = G2.attributes.position; for (let i = 0; i < p.count; i++) { const q = P(mix(x0, x1, p.getX(i) + 0.5), mix(y0, y1, 0.5 - p.getY(i)), at); p.setXYZ(i, q.x, q.y, at); } return mesh(G2, mat, { cast: false, get: false, ...o }); };
    const pill = (w, h, z, r, mat, o) => { const s = new T.Shape(), q = K.round(-w / 2, -h / 2, w / 2, h / 2, Math.min(r, w / 2, h / 2)); q.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const e = Math.min(2, z * 0.2), geo = new T.ExtrudeGeometry(s, { depth: z - e * 2, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 3, curveSegments: 1 }); geo.translate(0, 0, e); return mesh(geo, mat, o); };
    const tube = (pts, r, mat, o = {}) => { const c = o.straight ? (() => { const q = new T.CurvePath(); for (let i = 0; i + 1 < pts.length; i++) q.add(new T.LineCurve3(pts[i], pts[i + 1])); return q; })() : new T.CatmullRomCurve3(pts, Boolean(o.shut), "catmullrom", o.tight === undefined ? 0.4 : o.tight); return mesh(new T.TubeGeometry(c, o.seg || pts.length * 8, r, o.side || 10, Boolean(o.shut)), mat, o); };
    // 很多顆一樣的東西
    const swarm = (geo, mat, n, o = {}) => {
      const m = new T.InstancedMesh(geo, mat, n), q = new T.Object3D(), c = new T.Color();
      m.castShadow = o.cast !== false; m.receiveShadow = o.get !== false; m.frustumCulled = false; if (o.order) m.renderOrder = o.order;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      add(m, o.to);
      return { m, n, put(i, x, y, z, s = 1, rx = 0, ry = 0, rz = 0) { q.position.set(x, y, z); if (typeof s === "number") q.scale.set(s, s, s); else q.scale.set(...s); q.rotation.set(rx, ry, rz); q.updateMatrix(); m.setMatrixAt(i, q.matrix); }, at(i, p, s, rx, ry, rz) { this.put(i, p.x, p.y, p.z, s, rx, ry, rz); }, hide(i) { this.put(i, 0, -500, 0, 0.001); }, tint(i, col, k = 1) { m.setColorAt(i, c.set(col).multiplyScalar(k)); }, done() { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
    };
    const lamp = (color, k, far = 400) => { const l = new T.PointLight(color, k, far, 1.6); add(l); return l; };
    const shader = (frag, o = {}) => new T.ShaderMaterial({ uniforms: { t: { value: 0 }, ...(o.u || {}) }, vertexShader: o.vert || "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform float t;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}\n" + frag, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide, ...(o.m || {}) });
    // 一團會跳動的火：w、h 是圖上的大小
    const flame = (x, y, at, w, h) => {
      const m = shader(`uniform float on;void main(){vec2 q=vec2(v.x*2.-1.,v.y);float sway=(ns(vec2(q.y*2.2-t*1.9,1.7))-.5)*.62*q.y*q.y+(ns(vec2(t*.9,4.))-.5)*.22*q.y;float w=.62*pow(max(0.,1.-q.y),.62)*smoothstep(-.02,.20,q.y)+.01;float d=abs(q.x-sway)/w;
float top=q.y+(ns(vec2(q.x*2.6+3.,q.y*2.4-t*2.6))-.5)*.30;float a=smoothstep(1.,.72,d)*smoothstep(1.,.80,top)*on;float core=smoothstep(.85,.05,d)*smoothstep(.78,.12,q.y);
vec3 c=mix(vec3(1.05,.27,.04),vec3(1.25,.66,.10),smoothstep(1.,.35,d+q.y*.35));c=mix(c,vec3(1.35,1.15,.62),core);c=mix(c,vec3(.25,.42,1.),smoothstep(.17,.02,q.y)*.75);gl_FragColor=vec4(c,a*(.72+.28*core));}`, { u: { on: { value: 1 } } });
      const geo = new T.PlaneGeometry(1, 1), o = mesh(geo, m, { cast: false, get: false, order: 6 }), a = P(x, y, at), b = P(x, y - h, at), k = (K.D - a.y) / K.D;
      geo.translate(0, 0.5, 0);
      o.position.copy(a); o.scale.set(w * k, b.y - a.y, 1);
      const li = lamp("#ff9d45", 0, 520), glowing = add(halo("#ff9d42", 0.42, h * 3));
      li.position.set(a.x, mix(a.y, b.y, 0.42), at + 46); glowing.position.set(a.x, mix(a.y, b.y, 0.4), at + 3);
      return { m, o, li, halo: glowing, set(on) { m.uniforms.on.value = on; }, step(t) { const f = m.uniforms.on.value; m.uniforms.t.value = t; const n = 0.82 + 0.18 * Math.sin(t * 11) * Math.sin(t * 7.3 + 1); li.intensity = 2600 * f * n; glowing.material.opacity = f * n; glowing.visible = f > 0.02; o.visible = f > 0.02; } };
    };
    const glass = (o = {}) => X.mat("glass", { op: 0.16, ...o }), water = (o = {}) => X.mat("water", { op: 0.62, ...o });
    const metal = (color = "#c9ced1", rough = 0.28) => X.mat("metal", { color, rough }), brass = () => X.mat("brass", { color: "#d9b566" });
    const text = (s, size, color, o = {}) => { const c = document.createElement("canvas"), k = 3, x = c.getContext("2d"), font = `700 ${size * k}px ${o.serif ? d.o.serif : d.o.sans}`; x.font = font; c.width = Math.ceil(x.measureText(s).width) + 12; c.height = Math.ceil(size * k * 1.4); x.font = font; x.textBaseline = "middle"; x.fillStyle = color; x.fillText(s, 6, c.height / 2); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(c.width / k, c.height / k), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.renderOrder = 4; bin.push(t); return add(m, o.to); };
    const free = (o) => { o.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.dispose && m.isInstancedMesh) m.dispose(); const l = m.material ? [].concat(m.material) : []; for (const q of l) if (!q.userData.key) q.dispose(); }); if (o.parent) o.parent.remove(o); };
    // 清空一個群組，留著群組自己
    const clear = (q) => { for (const o of [...q.children]) free(o); return q; };
    return { ...K, G, P, F, add, mesh, relief, stand, sheet, pill, tube, swarm, lamp, shader, flame, glass, water, metal, brass, text, free, clear, fit, skin, glow, halo, group: (to) => add(new T.Group(), to), dispose() { free(G); bin.forEach((t) => t.dispose()); } };
  };
  const kit = (d, K) => L.UnitKit(d, K);
  // 出場以後才開始動；選了「減少動態」就停在最後的樣子
  const clock = () => { let t = 0; return (dt) => (calm ? 3 : (t += dt)); };

  // ---------- 自然 ----------
  // 燃燒：暗暗的房間裡一支蠟燭，火會跳，熄了會冒煙
  SHOW.fire = {
    paper: "rgb(45,72,76)", floor: "rgb(168,116,70)",
    piece: (e, s, it) => (it.s.t === "circle" || it.s.t === "text" ? null : { skip: true }),
    show(d, K) {
      const k = kit(d, K), { T, P } = k, at = 296, wax = k.skin({ color: "#fff0d2", roughness: 0.5, emissive: "#ff8428", emissiveIntensity: 0 }, 0.6), body = k.group(), tick = clock();
      const cyl = k.mesh(new T.CylinderGeometry(35, 37, 1, 48), wax, { to: body }), lip = k.mesh(new T.TorusGeometry(31, 5, 14, 48), wax, { to: body }), wick = k.mesh(new T.CylinderGeometry(2.6, 2.6, 26, 8), k.skin({ color: "#2a211c" }), { to: body }), dish = k.mesh(new T.CylinderGeometry(66, 54, 11, 56), k.brass(), { to: body }), edge = k.mesh(new T.TorusGeometry(66, 3.4, 12, 64), k.brass(), { to: body });
      k.fit(dish.geometry); k.fit(edge.geometry);
      lip.rotation.x = edge.rotation.x = Math.PI / 2; dish.position.y = 5.5; edge.position.y = 11;
      const drips = [[-29, 40], [20, 64], [32, 26]].map(([x, l]) => { const m = k.mesh(new T.CapsuleGeometry(5.5, l, 6, 12), wax, { to: body }); m.userData = { x, l }; return m; });
      const f = k.flame(320, 130, at, 96, 118), smoke = Array.from({ length: 9 }, () => { const m = k.halo("#ffffff", 1, 64); m.material.blending = T.NormalBlending; m.material.color.set("#b9b9b6"); return k.add(m); });
      let lit = 1, want = 1, h = 1, wantH = 1, out = 9, time = 0;
      const shape = () => {
        const y0 = mix(282, 164, h), H = P(320, y0, at).y;
        k.stand(body, 320, at, at, [1, 1, 0.42]);
        cyl.scale.y = H - 8; cyl.position.y = 8 + (H - 8) / 2; lip.position.y = H - 1; wick.position.y = H + 10;
        for (const m of drips) { m.visible = h > 0.5; m.position.set(m.userData.x, H - 8 - m.userData.l / 2, 23); }
        const p = P(320, y0 - 16, at), q = P(320, y0 - 134, at);
        f.o.position.copy(p); f.o.scale.y = q.y - p.y; f.li.position.y = mix(p.y, q.y, 0.42); f.halo.position.y = mix(p.y, q.y, 0.4);
        return p;
      };
      return {
        update(s) { const on = s.tog.every(Boolean); if (want && !on) out = 0; want = on ? 1 : 0; wantH = s.tog[0] ? 1 : 0; if (s.still || calm) (lit = want), (h = wantH), shape(), f.set(lit), f.step(2.4); },
        play(t, dt) {
          time = tick(dt);
          lit += (want - lit) * Math.min(1, dt * (want ? 5 : 14)); h += (wantH - h) * Math.min(1, dt * 6); out += dt;
          const p = shape();
          wax.emissiveIntensity = 0.34 * lit;
          f.set(lit); f.step(time);
          smoke.forEach((m, i) => { const u = out / 2.6 - i * 0.07, v = clamp(u); m.visible = u > 0 && u < 1 && !want; m.position.set(p.x + Math.sin(v * 7 + i) * 14 * v, p.y + 8 + v * 120, at + 6); m.scale.setScalar(0.4 + v * 1.3); m.material.opacity = 0.34 * (1 - v) * Math.min(1, v * 8); });
          // 氧氣輕輕地飄；燒起來的時候往火那邊靠
          let i = 0;
          for (const c of d.cards.values()) if (c.g && c.g.list[0].s.t === "circle" && !d.moves.has(c)) { const w = time * 1.1 + i++ * 1.9; c.mesh.position.x = Math.sin(w) * 5 + (320 - c.c[0]) * 0.06 * lit * (0.5 + 0.5 * Math.sin(w * 0.7)); c.mesh.position.y = Math.cos(w * 1.3) * 5; }
          return !calm;
        },
        still() { lit = want; h = wantH; shape(); f.set(want); f.step(2.4); },
        dispose: k.dispose,
      };
    },
  };

  // 水的三態：水分子排好、流動、飛走
  SHOW.states = {
    piece: skipAll, floor: "rgb(226,184,119)", ground: 288,
    show(d, K) {
      const k = kit(d, K), { T, P } = k, at = 298, N = 84, r = dice(5), tick = clock(), ball = k.swarm(new T.SphereGeometry(9.2, 24, 16), k.skin({ color: "#ffffff", roughness: 0.25 }, 0.3), N);
      const cup = k.group(), a = P(320, at, at), H = P(320, 118, at).y - a.y, wall = k.mesh(k.fit(new T.CylinderGeometry(130, 130, H, 64, 1, true)), k.glass({ op: 0.2 }), { to: cup, cast: false, order: 7 }), rim = k.mesh(new T.TorusGeometry(130, 3.2, 12, 72), k.skin({ color: "#dfeef2", roughness: 0.12 }, 0), { to: cup });
      wall.material.side = T.DoubleSide; wall.position.y = H / 2; rim.position.y = H; rim.rotation.x = Math.PI / 2; k.stand(cup, 320, at - 11, at, [1, 1, 0.3]);
      const base = k.mesh(new T.CylinderGeometry(131, 131, 5, 64), k.skin({ color: "#cfe3ea", roughness: 0.2 }, 0), { to: cup });
      base.position.y = 2;
      const wet = k.mesh(k.fit(new T.CylinderGeometry(126, 126, 1, 64)), k.water({ color: "#7fbbd6", op: 0.5 }), { to: cup, cast: false, order: 5 });
      const ice = k.pill(214, 124, 96, 14, k.skin({ color: "#d5ebf5", roughness: 0.18, transparent: true, opacity: 0.5, depthWrite: false }, 0.3), { cast: false, order: 6 });
      const plate = k.mesh(new T.CylinderGeometry(140, 146, 11, 64), k.skin({ color: "#3a3f41", roughness: 0.5, emissive: "#ff5a1e", emissiveIntensity: 0 }, 0.6));
      plate.position.set(a.x, 5, at); plate.scale.set(1, 1, 0.3);
      // 溫度計
      const th = k.group(), q = P(562, 262, at), tall = P(562, 44, at).y - q.y, red = k.skin({ color: RED, roughness: 0.25 }, 0), tubeG = k.mesh(k.fit(new T.CapsuleGeometry(12, tall, 8, 24)), k.glass({ op: 0.3 }), { to: th, order: 7, cast: true }), col = k.mesh(new T.CylinderGeometry(5.4, 5.4, 1, 20), red, { to: th }), bulb = k.mesh(new T.SphereGeometry(20, 32, 20), red, { to: th });
      k.stand(th, 562, 262, at, [1, 1, 0.5]); tubeG.position.y = tall / 2; bulb.position.y = -4;
      const back = k.pill(58, 250, 8, 12, k.skin({ color: "#fffaf0" }), { to: th }); back.position.set(3, tall / 2 - 8, -34);
      for (let i = 0; i <= 7; i++) { const m = k.mesh(new T.BoxGeometry(i % 5 ? 9 : 14, 1.8, 1), k.skin({ color: INK }), { cast: false, to: th }); m.position.set(22, 12 + (tall * (i * 20)) / 150, -25); }
      const M = Array.from({ length: N }, (_, i) => ({ p: [0, 0, 0], v: [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], s: r(), o: [r() * 9, r() * 9, r() * 9], i }));
      let temp = 20, t0 = 20, first = true;
      const tri = (x) => (2 / Math.PI) * Math.asin(Math.sin(x));
      // 每一顆現在應該在哪裡：x、y 是圖上的位置，z 是前後
      const home = (m, time) => {
        const { i, o } = m;
        if (t0 < 0) { const c = i % 9, w = Math.floor(i / 9) % 5, z = Math.floor(i / 45), j = 1.1 + (t0 + 20) * 0.03; return [232 + c * 22 + Math.sin(time * 21 + o[0] * 9) * j, 180 + w * 23 + Math.cos(time * 19 + o[1] * 9) * j, (z - 0.5) * 42 + Math.sin(time * 23 + o[2]) * j]; }
        const up = t0 >= 100 ? 1 : clamp(t0 / 100) * 0.3, sp = 0.35 + t0 / 60;
        if (m.s < up) return [290 + tri(time * 0.32 * sp + o[0] * 3) * 215, 104 + tri(time * 0.43 * sp + o[1] * 4) * 74, tri(time * 0.3 + o[2]) * 30 + 12];
        return [320 + tri(time * 0.27 * sp + o[0] * 5) * 108, 238 + tri(time * 0.38 * sp + o[1] * 5) * 38, tri(time * 0.33 * sp + o[2] * 5) * 60];
      };
      const lay = (time, w) => { for (const m of M) { const h = home(m, time); for (let j = 0; j < 3; j++) m.p[j] = w >= 1 ? h[j] : m.p[j] + (h[j] - m.p[j]) * w; const p = P(m.p[0], m.p[1], at - 8 + m.p[2] * 0.3), hot = clamp((t0 + 20) / 140); ball.put(m.i, p.x, p.y, p.z, [0.94, 0.86, 0.5]); ball.m.setColorAt(m.i, new T.Color().setRGB(mix(0.05, 0.62, hot * hot), mix(0.24, 0.27, hot), mix(0.5, 0.1, hot))); } ball.done(); };
      const pose = () => {
        const liquid = t0 >= 0 && t0 < 100, level = P(320, 186, at).y - a.y;
        wet.visible = liquid; wet.scale.y = level; wet.position.y = level / 2 + 3;
        ice.visible = t0 < 0; const c = P(320, 226, at); ice.position.set(c.x, c.y, at - 26); ice.scale.set(0.92, 0.94, 0.5);
        const h = tall * clamp((t0 + 26) / 156, 0.02, 0.98); col.scale.y = h; col.position.y = h / 2;
        plate.material.emissiveIntensity = clamp((t0 - 25) / 80) * 1.5;
      };
      return {
        update(s) { temp = s.range[0]; if (first || s.still) (t0 = temp), lay(3, 1), pose(), (first = false); },
        play(t, dt) { t0 += (temp - t0) * Math.min(1, dt * 5); lay(tick(dt), calm ? 1 : Math.min(1, dt * 7)); pose(); return !calm; },
        still() { t0 = temp; lay(3, 1); pose(); },
        dispose: k.dispose,
      };
    },
  };

  // 針筒：空氣擠得進去，水擠不動
  SHOW.syringe = {
    lay: true, piece: skipAll, paper: "rgb(247,241,226)",
    show(d, K) {
      const k = kit(d, K), { T, F, V } = k, tick = clock(), R = 42, h = 46, r = dice(11), N = 70, line = (x) => F(x, 115, h), g0 = k.group();
      const rod = (x0, x1, rad, mat, o = {}) => { const a = line(x0), b = line(x1), m = k.mesh(k.fit(new T.CylinderGeometry(rad, o.r2 === undefined ? rad : o.r2, 1, 48, 1, Boolean(o.open))), mat, { ...o, to: g0 }); m.rotation.z = Math.PI / 2; m.scale.y = b.x - a.x; m.position.set((a.x + b.x) / 2, h, a.z); return m; };
      const dark = k.skin({ color: "#23312f", roughness: 0.45 }, 0.4), white = k.skin({ color: "#e9eef0", roughness: 0.3 }, 0.2);
      const barrel = rod(120, 462, R + 3, k.glass({ op: 0.22 }), { open: true, cast: true, order: 7 }); barrel.material.side = T.DoubleSide;
      for (const x of [121, 461]) { const m = k.mesh(new T.TorusGeometry(R + 3, 2.6, 12, 60), white, { to: g0 }), p = line(x); m.position.copy(p); m.rotation.y = Math.PI / 2; }
      const flange = k.pill(16, 128, 26, 7, white); flange.rotation.x = -Math.PI / 2; const fp = F(470, 115, 34); flange.position.set(fp.x, h - 12, fp.z);
      rod(96, 121, 13, white); rod(70, 98, 21, k.skin({ color: RED, roughness: 0.5 }, 0.5));
      for (let i = 0; i <= 10; i++) { const m = k.mesh(new T.TorusGeometry(R + 4.2, i % 5 ? 0.7 : 1.2, 6, 40, i % 5 ? 0.9 : 1.5), k.skin({ color: INK }), { to: g0, cast: false }), p = line(150 + i * 28); m.position.copy(p); m.rotation.set(0, Math.PI / 2, 0); m.rotateZ(Math.PI / 2 - (i % 5 ? 0.45 : 0.75)); }
      const seal = rod(0, 18, R, dark), stem = rod(0, 140, 9, white), thumb = rod(0, 14, 40, white), wet = rod(120, 400, R, k.water({ color: "#8cc6df", op: 0.72 }), { order: 5, cast: false });
      const dots = k.swarm(new T.SphereGeometry(5, 18, 12), k.skin({ color: SKY, roughness: 0.3 }, 0.2), N), A = Array.from({ length: N }, () => ({ u: r(), a: r() * 6.28, q: Math.sqrt(r()), s: 0.5 + r(), o: r() * 9 }));
      let x = 440, vx = 0, to = 440, air = true, arrows = 0;
      const slide = (m, a, b) => { const p = line(a), q = line(b); m.scale.y = q.x - p.x; m.position.x = (p.x + q.x) / 2; };
      const pose = (time) => {
        slide(seal, x, x + 18); slide(stem, x + 16, x + 150); slide(thumb, x + 146, x + 160);
        wet.visible = !air; if (!air) slide(wet, 122, x);
        dots.m.visible = air;
        const W = x - 132, fast = 1 + (440 - x) / 90;
        A.forEach((p, i) => { const u = 0.5 + 0.48 * Math.sin(time * 0.5 * p.s * fast + p.u * 40), a = p.a + time * 0.35 * p.s * fast, q = (R - 7) * (0.25 + 0.75 * Math.abs(Math.sin(p.o + time * 0.6 * p.s * fast))), c = line(127 + u * W); dots.put(i, c.x, h + Math.cos(a) * q, c.z + Math.sin(a) * q * 0.87, [1, 1, 0.87]); });
        dots.done();
      };
      return {
        update(s) { air = s.seg[0] === 0; const p = s.range[0]; to = 440 - (air ? p * 1.9 : Math.min(p * 0.05, 3)); if (s.still || calm) (x = to), pose(1); },
        play(t, dt) { const back = to > x; vx += ((to - x) * (back ? 260 : 420) - vx * (back ? 9 : 30)) * dt; x = clamp(x + vx * dt, 130, 452); pose(tick(dt)); return !calm; },
        still() { x = to; pose(1); },
        dispose: k.dispose,
      };
    },
  };

  // 磁鐵：旁邊撒滿鐵粉，會跟著磁力線轉
  SHOW.magnet = {
    lay: true, paper: "rgb(250,246,236)",
    piece: (e, s, it) => (it.s.t === "rect" ? { thick: 26, key: e.parentNode, side: "#e8e2d2" } : null),
    show(d, K) {
      const k = kit(d, K), { T, F } = k, r = dice(3), N = 1150, bits = k.swarm(new T.BoxGeometry(10, 1.5, 1.6), k.skin({ color: "#4a4f52", roughness: 0.42, metalness: 0.6 }, 0.2), N, { cast: true });
      const S = Array.from({ length: N }, (_, i) => ({ x: 8 + ((i * 0.754877666) % 1) * 624, y: 6 + ((i * 0.569840296) % 1) * 248, a: r() * 6.28, now: r() * 6.28, l: 0, s: 0.6 + r() * 0.7, j: (r() - 0.5) * 0.3 }));
      let first = true, busy = true;
      const aim = (s) => {
        // 兩塊磁鐵現在在哪裡、哪一邊是 N：看圖上的字
        const Q = [...d.o.svg().querySelectorAll("g")].map((e) => { const x = parseFloat(/translate\(([-\d.]+)/.exec(e.getAttribute("transform") || "")?.[1]), n = e.querySelector("text"); return Number.isNaN(x) || !n ? null : [x, n.textContent.trim() === "N" ? 1 : -1]; }).filter(Boolean);
        const poles = Q.flatMap(([x, q]) => [[x + 10, 125, q], [x + 150, 125, -q]]);
        for (const b of S) {
          let u = 0, v = 0;
          for (const [px, py, q] of poles) { const dx = b.x - px, dy = b.y - py, w = Math.pow(dx * dx + dy * dy + 500, 1.5); u += (q * dx) / w; v += (q * dy) / w; }
          const m = Math.hypot(u, v), on = Q.some(([x]) => b.x > x - 3 && b.x < x + 163 && b.y > 87 && b.y < 163);
          b.a = Math.atan2(v, u) + b.j * clamp(1 - m * 6000);
          b.want = on ? 0 : clamp(Math.sqrt(m * 9000), 0.22, 1) * b.s;
        }
        busy = true;
      };
      const pose = (w) => {
        let move = 0;
        S.forEach((b, i) => { let e = ((b.a - b.now + Math.PI * 1.5) % Math.PI) - Math.PI / 2; b.now += e * w; b.l += (b.want - b.l) * w; move = Math.max(move, Math.abs(e), Math.abs(b.want - b.l)); const p = F(b.x, b.y, 1); if (b.l < 0.03) bits.hide(i); else bits.put(i, p.x, 0.9 + Math.abs(e) * 5, p.z, [b.l, 1, 1], 0, -b.now, Math.abs(e) * 0.4); });
        bits.done();
        return move > 0.012;
      };
      return { update(s) { aim(s); if (first || s.still || calm) pose(1), (first = false), (busy = false); }, play(t, dt) { if (busy) busy = pose(Math.min(1, dt * 11)); return busy; }, still() { pose(1); }, dispose: k.dispose };
    },
  };
  L.UnitShowTools = { SHOW, kit, clock, dice, skipAll, calm, INK, RED, SUN, LEAF, SKY, SOIL, WATER, PAPER, rad, mix, clamp, ease };
})(window);
(function (g) {
  "use strict";
  const Q = g.LS && g.LS.UnitShowTools;
  if (!Q) return;
  const { SHOW, kit, clock, dice, skipAll, calm, INK, RED, SUN, LEAF, SKY, rad, mix, clamp } = Q;

  // 月亮：真的球、真的明暗；下面的小模型看得到太陽、地球和月亮現在的位置
  // 夜空：紙會反光，黑色不夠黑，所以前面再放一張自己會有顏色的
  const night = (k, d) => { const R = d.R, m = k.shader("void main(){vec3 c=mix(vec3(.018,.044,.095),vec3(.003,.008,.028),smoothstep(0.,.9,v.y));c+=vec3(.022,.013,.036)*exp(-pow((v.y-.28-.22*v.x)*3.4,2.));gl_FragColor=vec4(c,1.);}", { m: { transparent: false, depthWrite: true } }); k.sheet(R.x + 2, R.y + 3, R.x + R.w - 2, d.hz, d.hz + 1, m, { order: 0, n: 4 }); };
  SHOW.moon = {
    night: true,
    paper: "rgb(6,20,34)", floor: "rgb(14,36,48)", ground: 292,
    piece: (e, s, it) => ({ skip: true }),
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, at = d.hz + 26, tick = clock(), r = dice(9); night(k, d);
      const ball = k.shader(`uniform float ph;uniform vec2 eye;float fbm(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*ns(p);p=p*2.03+7.1;w*=.5;}return a;}
float crater(vec2 p){float o=0.;for(int i=0;i<3;i++){float s=pow(2.,float(i))*2.6;vec2 c=floor(p*s),f=fract(p*s)-.5;vec2 j=vec2(h2(c+3.1),h2(c+8.7))-.5;float r=.12+.22*h2(c+1.3),q=length(f-j*.5)/r;o+=(smoothstep(1.25,.95,q)*.6-smoothstep(.95,.5,q))*(.5/float(i+1))*step(.42,h2(c+5.));}return o;}
void main(){vec2 p=(v*2.-1.)*1.012;float rr=dot(p,p);float a=smoothstep(1.,.984,rr);vec3 n=vec3(p,sqrt(max(0.,1.-rr)));vec2 q=vec2(asin(clamp(n.x,-1.,1.)),asin(clamp(n.y,-1.,1.)))*1.15+eye;
float e=.012,h=crater(q),hx=crater(q+vec2(e,0.)),hy=crater(q+vec2(0.,e));vec3 b=normalize(n+vec3(h-hx,h-hy,0.)*.9);vec3 l=normalize(vec3(sin(ph),.06,-cos(ph)));
float sea=smoothstep(.42,.66,fbm(q*1.5+vec2(2.3,.4)));vec3 alb=mix(vec3(1.02,.95,.78),vec3(.50,.48,.43),sea*.85)*(.86+.3*fbm(q*7.));
float lit=smoothstep(-.05,.30,dot(b,l))*smoothstep(-.09,.05,dot(n,l));vec3 c=alb*(lit*1.05+.035)+vec3(.05,.085,.11)*(1.-lit)*(.5+.5*n.z);if(a<.02)discard;gl_FragColor=vec4(c,a);}`, { u: { ph: { value: 0 }, eye: { value: new T.Vector2() } }, m: { depthWrite: true } });
      const c = P(320, 146, at), size = 119; k.sheet(320 - size, 146 - size, 320 + size, 146 + size, at, ball, { order: 3 }); const glowing = k.add(k.halo("#cfe0ff", 0.34, 520));
      glowing.position.set(c.x, c.y, at - 14);
      // 星星在不同的遠近，眼睛一動就看得出來
      const N = 150, dot = k.swarm(new T.SphereGeometry(1, 8, 6), k.glow("#ffffff", 1), N, { cast: false, get: false }), S = Array.from({ length: N }, () => ({ x: 10 + r() * 620, y: 8 + r() * 270, z: d.hz + 4 + r() * 60, s: 0.7 + r() * r() * 2.1, o: r() * 9 }));
      // 桌上的小模型：右邊是太陽
      const sun = k.mesh(new T.SphereGeometry(17, 32, 20), k.glow("#ffca4a", 1.5), { cast: false }), rays = k.add(k.halo("#ffb52e", 0.7, 150)), globe = k.group(), earth = k.mesh(new T.SphereGeometry(13, 32, 20), k.skin({ color: "#3f86ad", roughness: 0.5 }, 0.4), { to: globe }), land = k.mesh(new T.SphereGeometry(13.25, 24, 16, 0, 2.1, 0.7, 1.1), k.skin({ color: "#7fae63" }, 0.5), { to: globe }), mini = k.mesh(new T.SphereGeometry(6.5, 24, 16), k.shader("uniform vec2 s;varying vec3 w;void main(){float l=smoothstep(-.12,.2,w.x);gl_FragColor=vec4(mix(vec3(.10,.14,.17),vec3(1.05,.97,.76),l),1.);}", { vert: "varying vec2 v;varying vec3 w;void main(){v=uv;w=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", m: { transparent: false, depthWrite: true } }));
      const C = [118, 318], ring = k.tube(Array.from({ length: 60 }, (_, i) => V(d.flat(C[0], C[1], 14)[0] + Math.cos((i / 60) * 6.2832) * 74, 14, C[1] + Math.sin((i / 60) * 6.2832) * 15)), 0.8, k.glow("#7fa9b8", 0.9), { shut: true, cast: false, seg: 120, side: 6 });
      const put = (o, x, z, y) => { const [a, b] = d.flat(x, z, y); o.position.set(a, y, b); };
      put(sun, 602, 318, 20); put(rays, 602, 318, 20); put(globe, C[0], C[1], 16); for (const o of [globe, sun, mini]) o.scale.set(1, 0.9, 0.5);
      for (let i = 0; i < 3; i++) { const y = 306 + i * 11, m = k.tube([V(...[d.flat(566, y, 14)[0], 14, y]), V(...[d.flat(206, y, 14)[0], 14, y])], 0.7, k.glow("#ffd36b", 0.8), { straight: true, seg: 2, side: 5, cast: false }); m.material.transparent = true; m.material.opacity = 0.5; }
      let a = 0, to = 0, first = true;
      const pose = (time) => {
        ball.uniforms.ph.value = a; ball.uniforms.eye.value.set(d.sway.x / 2600, d.sway.z / 4200);
        glowing.material.opacity = 0.25 + 0.75 * (1 - Math.cos(a)) / 2;
        const x = d.flat(C[0], C[1], 14)[0] + Math.cos(a) * 74, z = C[1] - Math.sin(a) * 15; mini.position.set(x, 14, z);
        S.forEach((q, i) => { const p = P(q.x, q.y, q.z), w = 0.75 + 0.25 * Math.sin(time * 1.6 + q.o * 3), hide = Math.hypot(q.x - 320, q.y - 146) < 124; dot.at(i, p, hide ? 0.001 : q.s * w); });
        dot.done();
      };
      return {
        update(s) { to = rad(((s.range[0] - 1) / 29.5) * 360); if (first || s.still || calm) (a = to), pose(2), (first = false); },
        play(t, dt) { a += (to - a) * Math.min(1, dt * 7); earth.rotation.y = land.rotation.y += dt * 0.5; pose(tick(dt)); return !calm; },
        still() { a = to; pose(2); },
        dispose: k.dispose,
      };
    },
  };

  // 星座：每顆星有自己的遠近，線一段一段畫出來
  SHOW.sky = {
    night: true,
    paper: "rgb(6,18,32)", floor: "rgb(14,34,46)", ground: 404,
    piece: (e, s, it) => (it.s.t === "text" ? { on: "wall" } : { skip: true }),
    show(d, K) {
      const k = kit(d, K), { T, P } = k; night(k, d); const r = dice(21), tick = clock(), N = 340, far = k.swarm(new T.SphereGeometry(1, 8, 6), k.glow("#ffffff", 1), N, { cast: false, get: false });
      const S = Array.from({ length: N }, () => ({ x: 6 + r() * 628, y: 6 + r() * 392, z: d.hz + 3 + r() * r() * 60, s: 0.5 + r() * r() * 1.9, o: r() * 9, c: ["#ffffff", "#cfe2ff", "#ffe6c4"][Math.floor(r() * 3)] }));
      S.forEach((q, i) => far.tint(i, q.c, 0.5 + r()));
      // 銀河：淡淡的一條
      const milk = k.sheet(8, 6, 632, 402, d.hz + 1.5, k.shader("void main(){vec2 q=v-.5;float b=exp(-pow((q.x*.75+q.y*.9+.06*sin(q.y*9.))*4.2,2.));float n=0.,w=.5;vec2 z=v*vec2(9.,6.);for(int i=0;i<5;i++){n+=w*ns(z);z=mat2(1.6,1.2,-1.2,1.6)*z+3.1;w*=.52;}float e=smoothstep(0.,.10,v.x)*smoothstep(1.,.90,v.x)*smoothstep(0.,.12,v.y)*smoothstep(1.,.88,v.y);n=smoothstep(.28,.80,n);gl_FragColor=vec4(mix(vec3(.16,.28,.46),vec3(.52,.50,.58),n)*b*n*.40*e,1.);}", { m: { blending: T.AdditiveBlending } }), { order: 1 });
      milk.visible = true;
      const set = k.group();
      let stars = [], lines = [], key = "", age = 0;
      const read = () => {
        const svg = d.o.svg(), n = (e, q) => parseFloat(e.getAttribute(q)), pts = [...svg.querySelectorAll("circle")].filter((e) => !e.hasAttribute("opacity")).map((e) => ({ x: n(e, "cx"), y: n(e, "cy"), r: n(e, "r"), c: g.getComputedStyle(e).fill }));
        const seg = [...svg.querySelectorAll("path")].filter((e) => e.getAttribute("stroke") && e.getAttribute("d").includes("L")).map((e) => ({ p: e.getAttribute("d").match(/-?[\d.]+/g).map(Number), dash: e.hasAttribute("stroke-dasharray"), c: e.getAttribute("stroke") }));
        const now = JSON.stringify([pts, seg]);
        if (now === key) return;
        key = now; age = 0; k.clear(set);
        const q = dice(Math.round(pts[0].x * 7) + 3), deep = pts.map(() => d.hz + 14 + q() * 58), at = (x, y) => { const i = pts.findIndex((p) => Math.hypot(p.x - x, p.y - y) < 1); return P(x, y, i < 0 ? d.hz + 20 : deep[i]); };
        stars = pts.map((p, i) => { const w = P(p.x, p.y, deep[i]), hot = new T.Color(p.c), m = k.mesh(new T.SphereGeometry(p.r * 0.82, 20, 14), new T.MeshBasicMaterial({ color: hot.clone().multiplyScalar(1.7), toneMapped: false }), { cast: false, to: set }), o = k.halo("#ffffff", 0.95, p.r * 11); o.material.color.copy(hot).multiplyScalar(0.62); m.position.copy(w); o.position.copy(w); set.add(o); return { m, o, i }; });
        lines = seg.map((s) => { const A = at(s.p[0], s.p[1]), B = at(s.p[2], s.p[3]), m = k.mesh(new T.CylinderGeometry(s.dash ? 1.1 : 0.9, s.dash ? 1.1 : 0.9, 1, 6), k.glow(s.dash ? "#ffd15c" : "#8fc6dc", 1.05), { cast: false, to: set }); m.userData = { A, B }; m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m; });
      };
      const pose = (time, u) => {
        S.forEach((q, i) => far.at(i, P(q.x, q.y, q.z), q.s * (0.7 + 0.3 * Math.sin(time * 1.3 + q.o * 5)))); far.done();
        stars.forEach((s) => { const w = clamp(u * 2.4 - s.i * 0.1), z = w * (1 + 0.1 * Math.sin(time * 2.1 + s.i * 1.7)); s.m.scale.setScalar(Math.max(0.001, z)); s.o.scale.setScalar(Math.max(0.001, z)); });
        lines.forEach((m, i) => { const w = Math.max(0.001, clamp(u * 2.2 - 0.35 - i * 0.12)), { A, B } = m.userData, l = A.distanceTo(B) * w; m.scale.y = l; m.position.copy(A).lerp(B, w / 2); });
      };
      return { update(s) { read(); if (s.still || calm) pose(2, 9); }, play(t, dt) { age += dt; pose(tick(dt), calm ? 9 : age); return !calm; }, still() { pose(2, 9); }, dispose: k.dispose };
    },
  };

  // 發光的一條光：中間最亮，兩邊散開，裡面有灰塵
  const beam = (k, color, w) => {
    const { T } = k, m = k.shader("uniform vec3 c;uniform float len,k1;void main(){float x=abs(v.x*2.-1.);float core=exp(-x*x*26.),soft=exp(-x*x*4.2);float dust=.8+.35*ns(vec2(v.x*5.,v.y*len*.05-t*.35))+.3*step(.985,h2(floor(vec2(v.x*7.,v.y*len*.16-t*.6))));gl_FragColor=vec4(c*(core*1.5+soft*.34*dust)*k1,1.);}", { u: { c: { value: new T.Color(color) }, len: { value: 100 }, k1: { value: 1 } }, m: { blending: T.AdditiveBlending } }), o = k.mesh(new T.PlaneGeometry(1, 1), m, { cast: false, get: false, order: 8 });
    return { m, o, between(a, b) { const v = b.clone().sub(a), l = v.length(); o.position.copy(a).add(b).multiplyScalar(0.5); o.scale.set(w, l, 1); const y = v.normalize(), z = k.lay ? new T.Vector3(0, 1, 0) : new T.Vector3(0, 0, 1), x = new T.Vector3().crossVectors(y, z).normalize(); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); m.uniforms.len.value = l; } };
  };
  Q.beam = beam;

  // 鏡子：進來多斜，出去就多斜；照到星星會亮
  SHOW.mirror = {
    lay: true, paper: "rgb(28,56,64)", piece: skipAll,
    show(d, K) {
      const k = kit(d, K), { T, F, V } = k, tick = clock(), H = 24; k.lay = true;
      const at = (a, r) => F(320 + r * Math.sin(rad(a)), 280 - r * Math.cos(rad(a)), H);
      const p = F(320, 292, 24), glass = k.mesh(k.fit(new T.BoxGeometry(440, 46, 7)), k.metal("#d6e6ec", 0.05)), foot = k.mesh(new T.BoxGeometry(456, 13, 26), k.skin({ color: "#b98a54" }, 1.4)); glass.position.set(p.x, 26, p.z); foot.position.set(p.x, 6.5, p.z + 3);
      const shine = k.mesh(new T.BoxGeometry(440, 1.6, 7.4), k.glow("#e8fbff", 1.25), { cast: false }); shine.position.set(p.x, 49.6, p.z);
      for (let i = 0; i <= 12; i++) { const a = -90 + i * 15, A = at(a, 196), B = at(a, i % 3 ? 204 : 212); if (Math.abs(a) < 88) k.tube([V(A.x, 1, A.z), V(B.x, 1, B.z)], i % 3 ? 0.9 : 1.6, k.skin({ color: "#8fb2ba" }), { straight: true, seg: 1, side: 6, cast: false }); }
      for (let i = 0; i < 15; i++) { const A = F(320, 276 - i * 17, 1), m = k.mesh(new T.BoxGeometry(2, 1, 8), k.skin({ color: "#8fb2ba" }), { cast: false }); m.position.copy(A); }
      const torch = k.group(), black = k.skin({ color: "#1d2b2a", roughness: 0.42 }, 0.4), cy = (r1, r2, l, x, mat) => { const m = k.mesh(new T.CylinderGeometry(r1, r2, l, 36), mat, { to: torch }); m.rotation.z = Math.PI / 2; m.position.x = x; return m; };
      cy(13, 13, 62, -46, black); cy(20, 13, 16, -8, black); k.fit(cy(20.5, 20.5, 5, 1, k.brass()).geometry); cy(16, 16, 1, 4, k.glow("#fff1b8", 2.2)).castShadow = false; const knob = k.mesh(new T.BoxGeometry(12, 5, 7), k.skin({ color: RED }), { to: torch }); knob.position.set(-40, 14, 0);
      const b1 = beam(k, "#ffcf55", 26), b2 = beam(k, "#ffcf55", 26), hit = k.add(k.halo("#fff0b0", 1.1, 90)), src = k.add(k.halo("#ffe7a0", 1.2, 110)); hit.rotation.x = src.rotation.x = -Math.PI / 2;
      const shape = new T.Shape(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 12 : 27; i ? shape.lineTo(Math.cos(a) * r, -Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, -Math.sin(a) * r); }
      const starM = k.skin({ color: "#f5c84c", roughness: 0.35, emissive: "#ffb52e", emissiveIntensity: 0 }, 0.4), star = k.mesh(new T.ExtrudeGeometry(shape, { depth: 6, bevelThickness: 2, bevelSize: 2, bevelSegments: 3 }), starM), ring = k.add(k.halo("#ffd35c", 1, 240)); star.rotation.x = ring.rotation.x = -Math.PI / 2;
      const spark = k.swarm(new T.SphereGeometry(2.4, 10, 8), k.glow("#ffe08a", 1.6), 26, { cast: false, get: false });
      let a = 58, to = 58, goal = 35, on = 0, lit = 0, burst = 9, time = 0;
      const pose = (dt) => {
        const A = at(-a, 262), M = F(320, 283, H), B = at(a, lit ? 232 : Math.min(302 / Math.sin(rad(a)), 268 / Math.cos(rad(a)))), S = at(goal, 232), v = M.clone().sub(A).normalize();
        b1.between(A.clone().addScaledVector(v, 6), M); b2.between(M, B);
        hit.position.set(M.x, H + 1, M.z); src.position.copy(A).addScaledVector(v, 6);
        torch.position.copy(A); torch.rotation.y = Math.atan2(-v.z, v.x);
        star.position.set(S.x, 8, S.z); ring.position.set(S.x, 12, S.z); on += (lit - on) * Math.min(1, dt * 9); burst += dt;
        starM.emissiveIntensity = on * 1.5; ring.material.opacity = on * (0.85 + 0.15 * Math.sin(time * 5)); ring.visible = on > 0.02; star.rotation.z = on * Math.sin(time * 2.4) * 0.16;
        for (let i = 0; i < 26; i++) { const u = burst / 1.1, q = i * 2.399, r = 30 + u * (60 + (i % 5) * 16); if (u >= 1) spark.hide(i); else spark.put(i, S.x + Math.cos(q) * r, 14 + Math.sin(u * 3.1) * 40, S.z + Math.sin(q) * r * 0.87, 1 - u); } spark.done();
        b1.m.uniforms.t.value = b2.m.uniforms.t.value = time;
      };
      return {
        update(s) { to = s.range[0]; const e = [...d.o.svg().querySelectorAll("path[transform]")].pop(), q = e && e.getAttribute("transform").match(/-?[\d.]+/g); if (q) goal = Math.round((Math.atan2(q[0] - 320, 280 - q[1]) * 180) / Math.PI); const now = Math.abs(to - goal) <= 2 ? 1 : 0; if (now && !lit) burst = calm ? 9 : 0; lit = now; if (s.still || calm) (a = to), (on = lit), pose(0); },
        play(t, dt) { time = tick(dt); a += (to - a) * Math.min(1, dt * 14); pose(dt); return !calm; },
        still() { a = to; on = lit; burst = 9; time = 2; pose(0); },
        dispose: k.dispose,
      };
    },
  };
})(window);
(function (g) {
  "use strict";
  const Q = g.LS && g.LS.UnitShowTools;
  if (!Q) return;
  const { SHOW, kit, clock, dice, skipAll, calm, INK, RED, SUN, LEAF, SKY, rad, mix, clamp, ease } = Q;
  const TAU = Math.PI * 2;
  // 轉角是圓的折線
  const route = (pts, r = 16) => { const o = [pts[0]]; for (let i = 1; i + 1 < pts.length; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, la / 2, lc / 2), s = [b[0] + ((a[0] - b[0]) / la) * q, b[1] + ((a[1] - b[1]) / la) * q], e = [b[0] + ((c[0] - b[0]) / lc) * q, b[1] + ((c[1] - b[1]) / lc) * q]; for (let j = 0; j <= 5; j++) { const t = j / 5; o.push([(1 - t) ** 2 * s[0] + 2 * t * (1 - t) * b[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * b[1] + t * t * e[1]]); } } o.push(pts[pts.length - 1]); return o; };
  // 沿著折線走：給 0 到 1，回答現在在哪裡
  const walker = (pts) => { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const all = L[L.length - 1]; const f = (u) => { const w = (((u % 1) + 1) % 1) * all; let i = 1; while (i < L.length - 1 && L[i] < w) i++; const t = (w - L[i - 1]) / (L[i] - L[i - 1] || 1); return [mix(pts[i - 1][0], pts[i][0], t), mix(pts[i - 1][1], pts[i][1], t)]; }; f.all = all; return f; };
  // 一顆躺著的乾電池：x0 到 x1，凸起來的那一頭是正極
  const cell = (k, x0, x1, y, r, o = {}) => {
    const { T, F } = k, G = o.to || k.group(), h = r + 1, a = F(x0, y, h), b = F(x1, y, h), l = b.x - a.x, m = (r1, len, x, mat) => { const q = k.mesh(new T.CylinderGeometry(r1, r1, len, 40), mat, { to: G }); q.rotation.z = Math.PI / 2; q.position.set(a.x + x, h, a.z); return q; };
    const s = o.flip ? -1 : 1, c = l / 2;
    m(r, l * 0.66, c - s * l * 0.17, k.skin({ color: "#f0bf3a", roughness: 0.32 }, 0.2)); m(r, l * 0.34, c + s * l * 0.33, k.skin({ color: "#22302e", roughness: 0.32 }, 0.2)); k.fit(m(r * 0.96, l + 3, c, k.metal("#d5d8d8")).geometry); k.fit(m(r * 0.34, 9, c + s * (l / 2 + 5), k.metal("#d5d8d8")).geometry);
    const t = (q, x, col) => { const e = k.text(q, r * 1.25, col, { to: G }); e.rotation.x = -Math.PI / 2; e.position.set(a.x + x, h + r + 0.6, a.z); };
    t("−", c - s * l * 0.32, INK); t("＋", c + s * l * 0.31, "#fff3d0");
    return G;
  };
  Q.route = route; Q.walker = walker; Q.cell = cell;

  // 電路：接成一圈，光點才會跑，燈泡才會亮
  SHOW.circuit = {
    lay: true, piece: skipAll, paper: "rgb(40,72,68)",
    show(d, K) {
      const k = kit(d, K), { T, V, F } = k, tick = clock(), wireM = k.skin({ color: "#d9603a", roughness: 0.4 }, 0.2), set = k.group(), H = 5;
      const wire = (pts, to) => k.tube(route(pts).map((p) => { const q = F(p[0], p[1], H); return V(q.x, H, q.z); }), 3.6, wireM, { to, seg: 150, tight: 0.1 });
      cell(k, 260, 368, 250, 25);
      // 開關
      const pin = (x) => { const p = F(x, 250, 0), m = k.mesh(k.fit(new T.CylinderGeometry(8, 9, 14, 28)), k.brass()); m.position.set(p.x, 7, p.z); return p; }, p0 = pin(440), p1 = pin(500), plate = k.mesh(new T.BoxGeometry(92, 4, 34), k.skin({ color: "#8a5a32" }, 1.2)); plate.position.set((p0.x + p1.x) / 2, 2, p0.z);
      const arm = k.group(), bar = k.mesh(k.fit(new T.BoxGeometry(66, 4, 9)), k.brass(), { to: arm }), grip = k.mesh(new T.SphereGeometry(8, 24, 16), k.skin({ color: RED, roughness: 0.35 }, 0.2), { to: arm }); bar.position.x = 33; grip.position.set(66, 4, 0); arm.position.set(p0.x, 15, p0.z);
      const dots = k.swarm(new T.SphereGeometry(3.4, 14, 10), k.glow("#ffb52e", 1.9), 64, { cast: false, get: false });
      let bulbs = [], routes = [], key = "", on = 1, tilt = 0, u = 0, state = {};
      const bulb = (x, y, lit, bright, gone) => {
        const G = k.group(set), base = F(x, y, 0), hold = k.mesh(new T.CylinderGeometry(25, 27, 9, 44), k.skin({ color: "#8a5a32" }, 1.2), { to: G }), cup = k.mesh(k.fit(new T.CylinderGeometry(13, 13, 14, 32)), k.brass(), { to: G });
        hold.position.set(base.x, 4.5, base.z); cup.position.set(base.x, 14, base.z);
        const B = k.group(G), at = gone ? F(x + 62, y + 46, 0) : base, up = gone ? 21 : 40;
        const mat = k.skin({ color: "#fffdf2", roughness: 0.08, transparent: true, opacity: 0.42, emissive: "#ffb63c", emissiveIntensity: 0, depthWrite: false }, 0), ball = k.mesh(new T.SphereGeometry(22, 40, 28), mat, { to: B, order: 7 }), fil = k.mesh(new T.TorusKnotGeometry(5.5, 1.1, 60, 8, 1, 4), k.glow("#fff0b8", 1), { to: B, cast: false }), neck = k.mesh(k.fit(new T.CylinderGeometry(11, 11, 16, 28)), k.metal("#c9c4b4"), { to: B });
        ball.position.y = 0; ball.scale.z = 0.9; neck.position.y = -24; B.position.set(at.x, up, at.z); if (gone) (B.rotation.z = Math.PI / 2 - 0.15), (B.rotation.y = 0.5);
        const o = k.halo("#ffab38", 0.62, 300), l = new T.PointLight("#ffb14a", 0, 420, 1.5); o.rotation.x = -Math.PI / 2; o.position.set(base.x, 64, base.z); l.position.set(base.x, 74, base.z); G.add(o, l);
        return { mat, fil, o, l, lit: gone ? 0 : lit * bright, now: 0 };
      };
      const build = (s) => {
        const kind = s.seg[0], sw = s.tog[0], out = kind > 0 && s.tog[1], id = [kind, out].join(), full = sw && !(kind === 1 && out), b = kind === 1 ? 0.45 : 1;
        if (id !== key) {
          key = id; k.clear(set);
          const main = [[374, 250], [436, 250]], loop = [[504, 250], [530, 250], [530, 90], [110, 90], [110, 250], [258, 250]];
          wire([[374, 250], [440, 250]], set); wire(loop, set);
          const A = [...main, [500, 250], ...loop.slice(1), [374, 250]], C = [...main, [500, 250], [530, 250], [530, 90], [440, 90], [440, 170], [200, 170], [200, 90], [110, 90], [110, 250], [258, 250], [374, 250]];
          if (kind === 2) wire([[440, 90], [440, 170], [200, 170], [200, 90]], set);
          routes = kind === 2 && !out ? [walker(route(A)), walker(route(C))] : [walker(route(A))];
          bulbs = (kind === 0 ? [[320, 90, 0]] : kind === 1 ? [[230, 90, 0], [410, 90, out]] : [[320, 90, 0], [320, 170, out]]).map(([x, y, q]) => bulb(x, y, 1, 1, q));
        }
        bulbs.forEach((q, i) => (q.lit = (kind > 0 && out && i === 1) || !full ? 0 : b));
        state = { full, b }; on = sw ? 1 : 0;
      };
      const pose = (time, dt) => {
        tilt += ((on ? 0 : 0.62) - tilt) * (dt ? Math.min(1, dt * 13) : 1); arm.rotation.z = tilt;
        for (const q of bulbs) { q.now += (q.lit - q.now) * (dt ? Math.min(1, dt * 12) : 1); const w = q.now * (0.97 + 0.03 * Math.sin(time * 40)); q.mat.emissiveIntensity = w * 0.75; q.mat.opacity = 0.34 + 0.3 * w; q.fil.material.color.set("#ffe9a8").multiplyScalar(0.25 + 3.4 * w); q.o.material.opacity = w; q.o.visible = w > 0.02; q.l.intensity = 3800 * w; }
        const n = 64, run = state.full && tilt < 0.05;
        if (run) u += dt * 0.085 * (state.b < 1 ? 0.55 : 1);
        for (let i = 0; i < n; i++) { const w = routes[i % routes.length], q = w((i - (i % routes.length)) / n + u), p = F(q[0], q[1], 10); if (!run) dots.hide(i); else dots.put(i, p.x, 10 + 2 * Math.sin(time * 6 + i), p.z, i % 2 ? 0.8 : 1); }
        dots.done();
      };
      return { update(s) { build(s); if (s.still || calm) pose(1, 0); }, play(t, dt) { pose(tick(dt), dt); return !calm; }, still() { pose(1, 0); }, dispose: k.dispose };
    },
  };

  // 電磁鐵：線圈、電池、會飛過來的迴紋針
  SHOW.coil = {
    lay: true, piece: () => ({ skip: true }), paper: "rgb(246,240,224)",
    show(d, K) {
      const k = kit(d, K), { T, V, F } = k, tick = clock(), r = dice(17), y = 92, h = 27, set = k.group(), steel = k.metal("#b9bfc2", 0.3), A = (x) => F(x, y, h), rod = (x0, x1, r0, r1) => { const a = A(x0), b = A(x1), m = k.mesh(k.fit(new T.CylinderGeometry(r1, r0, b.x - a.x, 40)), steel); m.rotation.z = -Math.PI / 2; m.position.set((a.x + b.x) / 2, h, a.z); return m; };
      rod(150, 446, 17, 17); rod(446, 486, 17, 2.5); rod(134, 151, 31, 31);
      const pts = []; const cl = (q) => pts.push(V(...q)); // 一枝迴紋針
      [[-13, -4], [9, -4], [13, 0], [9, 4], [-10, 4], [-13, 1.2], [-10, -1.6], [5, -1.6], [8, 0.6], [5, 2]].forEach(([a, b]) => cl([a, 0, b]));
      const N = 24, clips = k.swarm(new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, "catmullrom", 0.5), 70, 1.05, 6), k.skin({ color: "#8d979b", roughness: 0.3, metalness: 0.75 }, 0), N), C = Array.from({ length: N }, (_, i) => { const a = (i * 2.399) % TAU, q = 10 + (i % 6) * 7; return { x: 440 + r() * 180, y: 150 + r() * 150, a: r() * TAU, hx: 484 + Math.cos(a) * q * 0.7 + 6, hy: y + Math.sin(a) * q * 0.62, hh: h + Math.sin(i * 1.7) * 12, ha: a, u: 0, to: 0, w: i * 0.028 }; });
      const flow = k.swarm(new T.SphereGeometry(2.8, 12, 8), k.glow("#ffb52e", 1.8), 40, { cast: false, get: false }), names = ["N", "S"].map((q) => { const m = k.text(q, 34, q === "N" ? RED : SKY); m.rotation.x = -Math.PI / 2; return m; });
      let key = "", path = null, on = 0, n = 0, u = 0, rev = 0;
      const build = (turns, cells) => {
        const id = turns + "," + cells; if (id === key) return; key = id; k.clear(set);
        const a = A(170).x, b = A(414).x, z = A(0).z, R = 21, th = Math.min(3.6, (b - a) / turns / 2.1), P = [];
        for (let i = 0; i <= turns * 18; i++) { const t = i / 18, w = t * TAU; P.push(V(mix(a, b, t / turns), h + Math.cos(w) * R, z + Math.sin(w) * R)); }
        const cop = k.metal("#cf7a3c", 0.24), G = new T.TubeGeometry(new T.CatmullRomCurve3(P), turns * 26, th, 7); k.mesh(k.fit(G), cop, { to: set });
        const red = k.skin({ color: RED, roughness: 0.4 }, 0.2), end = 156 + cells * 90, L = [[166, 118], [166, 188], [122, 188], [122, 262], [146, 262]], M = [[418, 118], [418, 208], [end + 26, 208], [end + 26, 262], [end + 4, 262]], lay = (Z, H0) => k.tube(route(Z, 14).map((p, i) => { const q = F(p[0], p[1], 5); return V(q.x, i < 2 ? H0 : 5, q.z); }), 3, red, { to: set, seg: 90, tight: 0.1 });
        lay(L, 14); lay(M, 14);
        for (let i = 0; i < cells; i++) cell(k, 154 + i * 90, 236 + i * 90, 262, 20, { to: k.group(set) });
        path = walker(route([...M].reverse().concat([[418, 96], [166, 96]], L), 12));
      };
      const pose = (time, dt) => {
        let move = false;
        C.forEach((c, i) => { const to = i < n * on ? 1 : 0; c.u += clamp(to - c.u, -dt * 2.6, dt * (2.4 - c.w)); if (Math.abs(to - c.u) > 0.001) move = true; const e = ease(c.u), p = F(mix(c.x, c.hx, e), mix(c.y, c.hy, e), 0), lift = Math.sin(e * Math.PI) * 34; clips.put(i, p.x, mix(1.4, c.hh, e) + lift, p.z, 1, e * Math.sin(i) * 0.9, -mix(c.a, c.ha, e), e * Math.cos(i * 2) * 0.7 + lift * 0.02); });
        clips.done();
        if (on) u += dt * 0.11 * (rev ? -1 : 1);
        for (let i = 0; i < 40; i++) { if (!on || !path) { flow.hide(i); continue; } const q = path(i / 40 + u), under = q[1] < 112 && q[0] > 168 && q[0] < 416, p = F(q[0], q[1], 9); if (under) flow.hide(i); else flow.put(i, p.x, 9, p.z); }
        flow.done();
        names.forEach((m, i) => { const left = (i === 0) !== Boolean(rev), p = F(left ? 104 : 520, left ? y : y - 34, 2); m.visible = Boolean(on); m.position.set(p.x, 2, p.z); });
        return move;
      };
      return {
        update(s) { const [turns, cells] = s.range; on = s.tog[0] ? 1 : 0; rev = s.tog[1] ? 1 : 0; n = Math.round((turns / 10) * cells * 1.5); build(turns, cells); if (s.still || calm) { C.forEach((c, i) => (c.u = i < n * on ? 1 : 0)); pose(1, 0); } },
        play(t, dt) { const m = pose(tick(dt), dt); return !calm && (m || Boolean(on)); },
        still() { C.forEach((c, i) => (c.u = i < n * on ? 1 : 0)); pose(1, 0); },
        dispose: k.dispose,
      };
    },
  };

  // 聲音的波：一串珠子在振動
  SHOW.wave = {
    piece: skipAll, ground: 214, floor: "rgb(168,116,70)", paper: "rgb(236,232,218)",
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, tick = clock(), N = 97, at = d.hz + 14, bead = k.swarm(new T.SphereGeometry(6.6, 26, 18), k.skin({ color: "#ffffff", roughness: 0.22 }, 0.1), N), rail = k.mesh(new T.CylinderGeometry(1.2, 1.2, 1, 8), k.skin({ color: "#8d7a5a" })), c = new T.Color(), lo = new T.Color("#7fb6d2"), mid = new T.Color(SKY), hi = new T.Color(RED);
      const strings = k.swarm(new T.CylinderGeometry(0.55, 0.55, 1, 6), k.skin({ color: "#9a8a68" }), N, { cast: false });
      const a = P(16, 24, at), b = P(624, 24, at); rail.rotation.z = Math.PI / 2; rail.scale.y = b.x - a.x; rail.position.set((a.x + b.x) / 2, a.y, at);
      let big = 60, fast = 5, B = 60, W = 5, ph = 0;
      const pose = () => {
        for (let i = 0; i < N; i++) { const x = 20 + (i / (N - 1)) * 600, s = Math.sin(((x - 20) / 600) * W * TAU - ph), p = P(x, 122 - B * 0.86 * s, at), q = P(x, 24, at); bead.at(i, p, [0.94, 0.86, 0.5]); c.copy(mid).lerp(s > 0 ? hi : lo, Math.abs(s) * (B / 100)); bead.m.setColorAt(i, c); strings.put(i, (q.x + p.x) / 2, (q.y + p.y) / 2, at, [1, Math.max(1, Math.hypot(q.y - p.y, q.x - p.x)), 1], 0, 0, -Math.atan2(q.x - p.x, q.y - p.y)); }
        bead.done(); strings.done();
      };
      return { update(s) { [big, fast] = s.range; if (s.still || calm) (B = big), (W = fast), pose(); }, play(t, dt) { tick(dt); const e = Math.min(1, dt * 9); B += (big - B) * e; W += (fast - W) * e; ph += dt * (1.4 + W * 0.55); pose(); return !calm; }, still() { B = big; W = fast; pose(); }, dispose: k.dispose };
    },
  };

  // 摩擦力：木地板、會彎的草、會留下痕跡的沙
  SHOW.friction = {
    piece: (e, s, it) => (it.b[2] - it.b[0] > 600 || it.s.t === "text" || (it.s.s.sw === 3 && it.b[2] - it.b[0] < 2) ? null : { skip: true }), ground: 150, paper: "rgb(226,236,238)",
    show(d, K) {
      const k = kit(d, K), { T, V } = k, tick = clock(), r = dice(4), z0 = 196, R = 23, ball = k.group(), body = k.mesh(new T.SphereGeometry(R, 48, 32), k.skin({ color: RED, roughness: 0.28 }, 0.2), { to: ball }), band = k.mesh(new T.TorusGeometry(R * 0.985, 2.6, 12, 60), k.skin({ color: "#fff7e8" }, 0.2), { to: ball }), hub = k.mesh(new T.CylinderGeometry(6, 6, R * 2.02, 24), k.skin({ color: SUN }, 0.2), { to: ball }), outer = k.group();
      hub.rotation.x = Math.PI / 2; band.rotation.y = 0; outer.add(ball); outer.scale.set(1, 0.92, 0.55);
      const N = 2300, blades = k.swarm(new T.ConeGeometry(1.7, 17, 4), k.skin({ color: "#ffffff", roughness: 0.8 }, 0.4), N), B = Array.from({ length: N }, () => ({ x: 4 + r() * 632, z: d.hz + 4 + r() * (238 - d.hz - 6), h: 0.6 + r() * 0.75, a: (r() - 0.5) * 0.5, s: r(), bend: 0 })); B.forEach((b, i) => blades.tint(i, b.s < 0.5 ? "#6f9f4e" : b.s < 0.8 ? "#5b8f45" : "#93b862", 0.8 + b.s * 0.3));
      const sandN = 1500, sand = k.swarm(new T.SphereGeometry(3.2, 7, 5), k.skin({ color: "#e3c98f", roughness: 0.95 }, 0.6), sandN), S = Array.from({ length: sandN }, () => ({ x: 4 + r() * 632, z: d.hz + 4 + r() * (238 - d.hz - 6), s: 0.4 + r() * 0.9 }));
      const planks = k.group(); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const a = d.flat(((j + (i % 2) * 0.5) / 4) * 640 + 1, 0, 2)[0], x1 = Math.min(639, ((j + 1 + (i % 2) * 0.5) / 4) * 640 - 1), b = d.flat(x1, 0, 2)[0]; if (b - a < 4) continue; const w = (238 - d.hz) / 5, m = k.mesh(new T.BoxGeometry(b - a, 2.4, w - 1.4), k.skin({ color: ["#c98f52", "#d29a5e", "#bd8347"][(i * 3 + j) % 3], roughness: 0.32 }, 1.4), { to: planks, cast: false }); m.position.set((a + b) / 2, 1.2, d.hz + 1 + (i + 0.5) * w); }
      // 牆上的刻度：滾了幾格，一看就知道
      for (let i = 0; i <= 10; i++) { const X0 = 50 + i * 54, m = k.sheet(X0 - 1.2, i % 5 ? 126 : 118, X0 + 1.2, d.hz - 1, d.hz + 1.4, k.glow("#8fa3a1", 1), { order: 1 }); void m; const n = k.text(String(i), i % 5 ? 15 : 19, "#6d807e"); n.position.copy(k.P(X0, i % 5 ? 116 : 106, d.hz + 2)); }
      let kind = 0, x = 0, far = 0, first = true;
      const read = () => { const c = [...d.o.svg().querySelectorAll("g")].pop(), m = c && /translate\(([-\d.]+)/.exec(c.getAttribute("transform") || ""); return m ? Number(m[1]) : 50; };
      const pose = (time) => {
        const [wx] = d.flat(x, 0, R), y = kind === 2 ? R - 5 : kind === 1 ? R + 2 : R + 2.4;
        outer.position.set(wx, y, z0); ball.rotation.z = -(x - 50) / R;
        if (kind === 1) { B.forEach((b, i) => { const dx = b.x - x, dz = (b.z - z0) * 1.6, q = Math.max(0, 1 - Math.hypot(dx, dz) / 34), track = b.x < far && Math.abs(b.z - z0) < 11 ? 0.75 : 0; b.bend = Math.max(q, track); const p = d.flat(b.x, b.z, 0), l = b.h * (1 - 0.55 * b.bend); blades.put(i, p[0], 8 * l, p[1], [1, l, 1], b.bend * 0.5, 0, b.a + Math.sin(time * 1.4 + b.x * 0.03) * 0.09 - b.bend * 1.1); }); blades.done(); }
        if (kind === 2) { S.forEach((b, i) => { const off = Math.abs(b.z - z0) * 1.4, t = b.x < x + 6 && b.x > 40 ? 1 : 0, y = t && off < 13 ? -2.4 : t && off < 22 ? 2.6 : 0.4, p = d.flat(b.x, b.z, 0); sand.put(i, p[0], y, p[1], [b.s, b.s * 0.8, b.s]); }); sand.done(); }
        blades.m.visible = kind === 1; sand.m.visible = kind === 2; planks.visible = kind === 0;
      };
      return { update(s) { if (kind !== s.seg[0]) far = 0; kind = s.seg[0]; x = read(); if (x < 60) far = 0; far = Math.max(far, x); pose(first ? 0 : tick(0)); first = false; }, play(t, dt) { const time = tick(dt); if (kind === 1) pose(time); return !calm && kind === 1; }, still() { pose(1); }, dispose: k.dispose };
    },
  };

  // 石蕊試紙：顏色從泡到水的地方慢慢爬上去
  SHOW.litmus = {
    piece: (e, s, it) => (it.s.t === "text" && it.sh.y < 200 ? null : { skip: true }), ground: 286, floor: "rgb(196,150,100)",
    show(d, K) {
      const k = kit(d, K), { T, P } = k, at = 302, tick = clock();
      const cup = (x, r, top, mat, fill) => { const G = k.group(), H = P(x, top, at).y, w = k.mesh(k.fit(new T.CylinderGeometry(r, r * 0.96, H, 60, 1, true)), k.glass({ op: 0.2 }), { to: G, order: 7, cast: false }), rim = k.mesh(new T.TorusGeometry(r, 2.6, 10, 64), k.skin({ color: "#e3eff2", roughness: 0.12 }, 0), { to: G }), bot = k.mesh(new T.CylinderGeometry(r * 0.96, r * 0.96, 5, 60), k.skin({ color: "#d3e4e9", roughness: 0.2 }, 0), { to: G }), L = P(x, fill, at).y, wet = k.mesh(k.fit(new T.CylinderGeometry(r * 0.95, r * 0.93, L, 60)), mat, { to: G, order: 5, cast: false }); w.material.side = T.DoubleSide; w.position.y = H / 2; rim.position.y = H; rim.rotation.x = Math.PI / 2; bot.position.y = 2.5; wet.position.y = L / 2 + 3; k.stand(G, x, at, at, [1, 1, 0.34]); return wet; };
      const mats = ["#9ccbe0", "#efe0a0", "#a9d3e4", "#b9d9e2", "#d5e6e6", "#cfe0ea"].map((c) => k.water({ color: c, op: 0.55 })), wet = cup(250, 100, 150, mats[0], 184);
      const juice = k.skin({ color: "#d9466f", roughness: 0.12, transparent: true, opacity: 0.86 }, 0), tube = cup(497, 46, 121, juice, 139), CAB = ["#d9466f", "#7d4fa0", "#3f8f7a"], B = "#3f6fae", R = "#cf4a4a";
      const strip = (x, base, z) => { const m = k.shader("uniform vec3 a,b;uniform float w;void main(){float n=ns(vec2(v.x*9.,v.y*30.))*.05;float e=smoothstep(w+.03+n,w-.03+n,v.y);vec3 c=mix(a,b,e)*(.94+.1*ns(v*vec2(60.,190.)));c*=mix(1.,.86,smoothstep(w+.08,w,v.y));gl_FragColor=vec4(c,1.);}", { u: { a: { value: new T.Color(base) }, b: { value: new T.Color(base) }, w: { value: 0 } }, m: { transparent: false, depthWrite: true } }), o = k.sheet(x - 23, 36, x + 23, 252, z, m, { cast: true, get: true }); o.renderOrder = 1; return m; };
      const s1 = strip(199, B, at + 4), s2 = strip(301, R, at + 4), clip = k.mesh(new T.CylinderGeometry(4.5, 4.5, 214, 16), k.skin({ color: "#c99a62" }, 1.2)), c0 = P(250, 40, at + 4); clip.rotation.z = Math.PI / 2; clip.position.set(c0.x, c0.y, at + 2);
      let w = 0, i = 0, col = new T.Color(CAB[0]);
      return {
        update(s) { const n = s.seg[0]; if (n !== i || !w) w = 0; i = n; const q = [0, 0, 1, 1, 2, 2][n]; wet.material = mats[n]; s1.uniforms.b.value.set(q === 0 ? R : B); s2.uniforms.b.value.set(q === 2 ? B : R); col.set(CAB[q]); if (s.still || calm) (w = 1), juice.color.copy(col), (s1.uniforms.w.value = s2.uniforms.w.value = 0.47); },
        play(t, dt) { tick(dt); w = Math.min(1, w + dt / 1.9); juice.color.lerp(col, Math.min(1, dt * 3.4)); s1.uniforms.w.value = s2.uniforms.w.value = 0.1 + 0.37 * ease(w); return w < 1 || Math.abs(juice.color.r - col.r) > 0.004; },
        still() { w = 1; juice.color.copy(col); s1.uniforms.w.value = s2.uniforms.w.value = 0.47; }, dispose: k.dispose,
      };
    },
  };

  // 熱怎麼傳：鐵棒裡的粒子、鍋子裡的水、太陽的光
  SHOW.heat = {
    piece: (e, s, it) => (it.s.t === "text" ? null : it.b[0] > 460 && it.s.el.parentNode.tagName === "g" ? null : { skip: true }), ground: 268, floor: "rgb(150,102,62)", paper: "rgb(45,72,76)", ink: "#f6ecd2",
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, at = 292, tick = clock(), r = dice(8), A = k.group(), B = k.group(), C = k.group(), warm = (u, c) => c.setRGB(...(u > 0.5 ? [1, mix(0.62, 0.14, (u - 0.5) * 2), mix(0.18, 0.03, (u - 0.5) * 2)] : [mix(0.32, 1, u * 2), mix(0.42, 0.62, u * 2), mix(0.46, 0.18, u * 2)])), c = new T.Color();
      const f1 = k.flame(124, at + 5, at + 13, 60, 96), f2 = k.flame(320, at + 6, at + 14, 74, 62);
      // 傳導
      const nx = 40, ny = 3, n1 = k.swarm(new T.SphereGeometry(6.6, 18, 12), k.skin({ color: "#ffffff", roughness: 0.2 }, 0), nx * ny, { to: A }), pipe = k.mesh(k.fit(new T.CapsuleGeometry(17, P(520, 0, at).x - P(112, 0, at).x, 10, 36)), k.glass({ op: 0.24 }), { to: A, order: 7 }), pp = P(316, 187, at); pipe.rotation.z = Math.PI / 2; pipe.position.copy(pp); pipe.scale.z = 0.5;
      for (const x of [196, 498]) { const h = P(x, 202, at).y, G = k.group(A), m = k.mesh(new T.BoxGeometry(12, h, 16), k.skin({ color: "#b07a45" }, 1.2), { to: G }); m.position.y = h / 2; k.stand(G, x, at, at - 4, [1, 1, 1]); }
      // 對流
      const iron = k.skin({ color: "#3f4648", roughness: 0.5 }), pot = k.group(B), H = P(320, 100, at + 13).y, h0 = P(320, 210, at + 13).y, w = k.mesh(k.fit(new T.CylinderGeometry(140, 140, H - h0, 64, 1, true)), k.glass({ op: 0.2 }), { to: pot, order: 7, cast: false }), wet = k.mesh(k.fit(new T.CylinderGeometry(136, 136, H - h0 - 20, 64)), k.water({ color: "#a7d3e6", op: 0.42 }), { to: pot, order: 5, cast: false }), rim = k.mesh(new T.TorusGeometry(140, 3, 10, 72), k.skin({ color: "#e3eff2", roughness: 0.12 }, 0), { to: pot }), bot = k.mesh(k.fit(new T.CylinderGeometry(141, 139, 8, 64)), k.metal("#9aa3a6"), { to: pot }); w.material.side = T.DoubleSide; w.position.y = (H + h0) / 2; wet.position.y = (H + h0 - 18) / 2; rim.position.y = H; rim.rotation.x = Math.PI / 2; bot.position.y = h0;
      // 鍋子架在三腳架上，火在下面
      const ring = k.mesh(new T.TorusGeometry(116, 4.5, 10, 72), iron, { to: pot }); ring.rotation.x = Math.PI / 2; ring.position.y = h0 - 9;
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.tube([V(x * 92, h0 - 9, z * 62), V(x * 108, 2, z * 66)], 5, iron, { straight: true, to: pot });
      k.stand(pot, 320, at + 13, at + 13, [1, 1, 0.24]);
      const burner = k.group(B), b1 = k.mesh(k.fit(new T.CylinderGeometry(40, 48, 11, 44)), iron, { to: burner }); b1.position.y = 5.5; k.stand(burner, 320, at + 13, at + 13, [1, 1, 0.34]); const burner1 = k.group(A), b2 = k.mesh(b1.geometry.clone(), iron, { to: burner1 }); b2.position.y = 5.5; k.stand(burner1, 124, at + 13, at + 13, [0.72, 1, 0.26]);
      const n2 = k.swarm(new T.SphereGeometry(5.4, 16, 12), k.skin({ color: "#ffffff", roughness: 0.25 }, 0), 130, { to: B }), M = Array.from({ length: 130 }, () => ({ u: r(), q: 0.25 + r() * 0.75, s: r() < 0.5 ? -1 : 1, z: (r() - 0.5) * 60, v: 0.7 + r() * 0.6 }));
      // 輻射
      const sun = k.mesh(new T.SphereGeometry(54, 48, 32), k.glow("#ffc23a", 1.35), { to: C, cast: false }), sp = P(110, 112, at), sh = k.halo("#ffab2e", 0.8, 360); sun.scale.set(0.93, 0.85, 0.42); sun.position.copy(sp); sh.position.set(sp.x, sp.y, at + 24); C.add(sh);
      const waves = Array.from({ length: 7 }, () => { const m = k.shader("uniform float a;void main(){float x=abs(v.y*2.-1.);float e=smoothstep(0.,.2,v.x)*smoothstep(1.,.8,v.x);gl_FragColor=vec4(vec3(1.15,.42,.12),a*e*smoothstep(1.,.2,x));}", { u: { a: { value: 0 } } }), o = k.mesh(new T.RingGeometry(1, 1.07, 40, 1, -0.62, 1.0), m, { to: C, cast: false, get: false, order: 6 }); return o; });
      let mode = 0;
      const pose = (time) => {
        A.visible = mode === 0; B.visible = mode === 1; C.visible = mode === 2;
        f1.set(mode === 0 ? 1 : 0); f2.set(mode === 1 ? 1 : 0); f1.step(time); f2.step(time + 3);
        if (mode === 0) { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const u = i / (nx - 1), hot = clamp(1.08 - u * 0.95 - Math.max(0, 1 - time * 0.42) * (u > time * 0.42 ? 1 : 0)), a = 0.5 + hot * 3.2, x = 125 + u * 393, p = P(x + Math.sin(time * 27 + i * 2.1 + j) * a, 187 + (j - 1) * 10.5 + Math.cos(time * 31 + i * 1.3 + j * 2) * a, at); n1.at(i * ny + j, p, [0.92, 0.84, 0.45]); n1.m.setColorAt(i * ny + j, warm(hot, c)); } n1.done(); }
        if (mode === 1) { M.forEach((m, i) => { const u = (m.u + time * 0.075 * m.v) % 1, a = u * TAU, x = 320 + m.s * (62 - Math.cos(a) * 58 * m.q), y = 162 + Math.sin(a + Math.PI) * 42 * m.q, hot = clamp(0.5 + 0.5 * Math.cos(a - 0.9)); const p = P(x, y, at + 11 + m.z * 0.3); n2.at(i, p, [0.94, 0.86, 0.5]); n2.m.setColorAt(i, warm(0.08 + hot * 0.9, c)); }); n2.done(); }
        if (mode === 2) { sh.material.opacity = 0.9 + 0.1 * Math.sin(time * 2); waves.forEach((o, i) => { const u = (time * 0.17 + i / 7) % 1, q = 70 + u * 340; o.position.set(sp.x, sp.y, at + 10); o.scale.set(q, q, 1); o.material.uniforms.a.value = Math.sin(u * Math.PI) * 0.85; }); }
      };
      return { update(s) { mode = s.seg[0]; if (s.still || calm) pose(4); }, play(t, dt) { pose(tick(dt)); return !calm; }, still() { pose(4); }, dispose: k.dispose };
    },
  };
})(window);
(function (g) {
  "use strict";
  const Q = g.LS && g.LS.UnitShowTools;
  if (!Q) return;
  const { SHOW, kit, clock, dice, skipAll, calm, INK, RED, SUN, LEAF, SKY, rad, mix, clamp, ease } = Q;
  const TAU = Math.PI * 2, smooth = (a, b, x) => ease(clamp((x - a) / (b - a)));

  // ---------- 疊出來的地形：把高度切成一層一層，每一層是一塊木板（像建築模型） ----------
  // H(i, j) 是格子點的高度，畫出高度 z 的那一圈
  function contour(H, nx, ny, z) {
    const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? -1e6 : H[j * nx + i]), next = new Map(), pt = new Map();
    const cut = (i, j, k, l) => { const a = at(i, j), b = at(k, l), t = a < -1e5 ? 1 - 1e-3 : b < -1e5 ? 1e-3 : (z - a) / (b - a); return [mix(i, k, t), mix(j, l, t)]; };
    for (let j = -1; j < ny; j++) for (let i = -1; i < nx; i++) {
      const c = (at(i, j) > z ? 8 : 0) | (at(i + 1, j) > z ? 4 : 0) | (at(i + 1, j + 1) > z ? 2 : 0) | (at(i, j + 1) > z ? 1 : 0);
      if (!c || c === 15) continue;
      const E = { t: ["h" + i + "," + j, () => cut(i, j, i + 1, j)], r: ["v" + (i + 1) + "," + j, () => cut(i + 1, j, i + 1, j + 1)], b: ["h" + i + "," + (j + 1), () => cut(i, j + 1, i + 1, j + 1)], l: ["v" + i + "," + j, () => cut(i, j, i, j + 1)] };
      const S = { 1: ["lb"], 2: ["br"], 3: ["lr"], 4: ["rt"], 5: ["lt", "rb"], 6: ["bt"], 7: ["lt"], 8: ["tl"], 9: ["tb"], 10: ["tr", "bl"], 11: ["tr"], 12: ["rl"], 13: ["rb"], 14: ["bl"] }[c];
      for (const s of S) { const a = E[s[0]], b = E[s[1]]; if (!pt.has(a[0])) pt.set(a[0], a[1]()); if (!pt.has(b[0])) pt.set(b[0], b[1]()); next.set(a[0], b[0]); }
    }
    const out = [];
    while (next.size) { const s = next.keys().next().value, p = []; let k = s; while (next.has(k)) { p.push(pt.get(k)); const n = next.get(k); next.delete(k); k = n; } if (p.length > 3) out.push(p); }
    return out;
  }
  // 把折線磨圓
  const round = (p, n = 1) => { for (; n--; ) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]]; }); return p; };
  // 一塊平放的板子：上面有顏色，邊是夾板的木頭
  const slab = (k, d, list, y, thick, color, o = {}) => {
    const { T } = k, S = k.shapes(list);
    if (!S.length) return null;
    const G = new T.ExtrudeGeometry(S, { depth: thick - 1, bevelThickness: 0.5, bevelSize: 0.5, bevelOffset: -0.5, bevelSegments: 1, curveSegments: 1 }), p = G.attributes.position, n = G.attributes.normal;
    for (let i = 0; i < p.count; i++) { const [a, b] = d.flat(p.getX(i), -p.getY(i), y); p.setXYZ(i, a, y - thick + 0.5 + p.getZ(i), b); n.setXYZ(i, n.getX(i), n.getZ(i), -n.getY(i)); }
    G.computeBoundingSphere();
    return k.mesh(G, [o.mat || k.skin({ color, roughness: 0.78, ...(o.top || {}) }), k.skin({ color: o.side || "#ecd3a4", roughness: 0.85 }, 1.4)], { to: o.to });
  };
  // 一疊：levels 是 [高度, 顏色]，每一層厚 step
  const stack = (k, d, H, nx, ny, box, levels, step, o = {}) => {
    const G = k.group(o.to), [x0, y0, x1, y1] = box, sx = (x1 - x0) / (nx - 1), sy = (y1 - y0) / (ny - 1);
    G.userData.L = levels.map(([z, col], i) => { const q = contour(H, nx, ny, z).map((p) => round(p, o.soft === undefined ? 1 : o.soft).map(([a, b]) => [clamp(x0 + a * sx, x0, x1), clamp(y0 + b * sy, y0, y1)])), m = slab(k, d, q, (o.base || 0) + (i + 1) * step, step, col, { to: G, side: o.side }); if (m) m.userData.i = i; return m; }).filter(Boolean);
    return G;
  };
  Object.assign(Q, { contour, slab, stack, smooth });
  // 換一種地形：舊的一層一層沉下去，新的一層一層浮上來
  const swap = (k, make) => {
    let now = null, old = [], key = -1;
    const sink = (G, u, up) => { const L = G.userData.L, n = L.length; for (const m of L) { const w = clamp(u * 2 - (up ? m.userData.i / n : (n - m.userData.i) / n)); m.position.y = (up ? w - 1 : -w) * 190 + (up ? Math.sin(w * Math.PI) * 5 * (1 - w) : 0); m.visible = up ? w > 0.001 : w < 0.999; } for (const o of G.userData.top || []) { const w = up ? ease(clamp(u * 2.6 - 1.6)) : 1 - clamp(u * 3); o.scale.setScalar(Math.max(0.001, w)); o.visible = w > 0.002; } };
    return {
      to(i, now0) { if (i === key) return; key = i; if (now) old.push({ G: now, u: 0 }); now = make(i); now.userData.u = now0 ? 1 : 0; sink(now, now.userData.u, true); if (now0) { for (const o of old) k.free(o.G); old = []; } },
      step(dt) { let more = false; if (now && now.userData.u < 1) (now.userData.u = Math.min(1, now.userData.u + dt / 1.15)), sink(now, now.userData.u, true), (more = true); for (const o of [...old]) { o.u += dt / 0.6; sink(o.G, Math.min(1, o.u), false); more = true; if (o.u >= 1) k.free(o.G), old.splice(old.indexOf(o), 1); } return more; },
      end() { for (const o of old) k.free(o.G); old = []; if (now) (now.userData.u = 1), sink(now, 1, true); },
      get now() { return now; },
    };
  };
  // 平滑的亂數地形
  const field = (seed) => { const r = dice(seed), T = Array.from({ length: 1024 }, r), v = (i, j) => T[(((i * 57 + j * 131) % 1024) + 1024) % 1024], n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j); return mix(mix(v(i, j), v(i + 1, j), a), mix(v(i, j + 1), v(i + 1, j + 1), a), b); }; return { n, fbm: (x, y, o = 4) => { let s = 0, w = 0.5; for (let i = 0; i < o; i++) (s += w * n(x, y)), (x = x * 2.03 + 11), (y = y * 2.03 + 5), (w *= 0.5); return s; }, ridge: (x, y, o = 4) => { let s = 0, w = 0.55; for (let i = 0; i < o; i++) (s += w * (1 - Math.abs(n(x, y) * 2 - 1))), (x = x * 2.07 + 7), (y = y * 2.07 + 3), (w *= 0.48); return s; } }; };
  const grid = (nx, ny, f) => { const H = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = f(i / (nx - 1), j / (ny - 1)); return H; };
  const trees = (k, d, list, to) => { const { T } = k, G = k.group(to), a = k.swarm(new T.ConeGeometry(5.2, 14, 7), k.skin({ color: "#ffffff" }), list.length, { to: G }), b = k.swarm(new T.CylinderGeometry(1, 1.2, 5, 6), k.skin({ color: "#7d5632" }), list.length, { to: G }); list.forEach(([x, z, y, s = 1, col = "#5b8f45"], i) => { const p = d.flat(x, z, y); a.put(i, p[0], y + 11 * s, p[1], s); b.put(i, p[0], y + 2 * s, p[1], s); a.tint(i, col); }); a.done(); b.done(); return G; };
  const house = (k, d, x, z, y, w, h, col, roof, to) => { const { T } = k, G = k.group(to), p = d.flat(x, z, y), m = k.mesh(new T.BoxGeometry(w, h, w * 0.8), k.skin({ color: col }), { to: G }); m.position.y = h / 2; if (roof) { const q = k.mesh(new T.ConeGeometry(w * 0.78, h * 0.62, 4), k.skin({ color: roof }), { to: G }); q.rotation.y = Math.PI / 4; q.scale.z = 0.85; q.position.y = h * 1.3; } G.position.set(p[0], y, p[1]); return G; };

  Object.assign(Q, { house, trees });
  // 五種地形
  SHOW.terrain = {
    lay: true, piece: skipAll, paper: "rgb(176,208,224)", eye: { z: 1250 }, edge: [44, 30, 44, 30],
    show(d, K) {
      const k = kit(d, K), { T } = k, nx = 84, ny = 38, B = [2, 2, 638, 278], N = field(31), step = 10, tick = clock();
      const GREEN = ["#c3cf93", "#b1c481", "#9cb66f", "#89a660", "#7b9657"], HIGH = ["#b9c98a", "#a3bb76", "#8dab66", "#7c9a5b", "#86945c", "#97895f", "#8c7a5c", "#a29887", "#cfd3cf", "#ffffff"], PEAK = ["#a9c17c", "#93b06a", "#7f9f5d", "#74935a", "#7f8a56", "#8d8259", "#8a7453", "#95846b", "#aaa094", "#c9cbc6", "#e9ebe8", "#ffffff"];
      const make = (i) => {
        const at = (x, y, H) => H[Math.round(clamp((y - B[1]) / (B[3] - B[1])) * (ny - 1)) * nx + Math.round(clamp((x - B[0]) / (B[2] - B[0])) * (nx - 1))];
        const F = [
          (u, v) => 0.6 + 0.9 * N.fbm(u * 3, v * 2 + 3, 3) + (Math.abs(v - 0.52 - 0.16 * Math.sin(u * 5.2)) < 0.055 ? -9 : 0),
          (u, v) => { const r = Math.hypot((u - 0.5) * 1.06, (v - 0.52) * 0.98); return 0.9 + smooth(0.2, 0.47, r) * (6.2 + 3.4 * N.ridge(u * 5, v * 3, 3)); },
          (u, v) => 0.7 + 4.4 * Math.pow(N.fbm(u * 5.2 + 2, v * 3.2, 3), 1.15) * 1.5,
          (u, v) => { const a = u + (N.fbm(u * 5, v * 3, 3) - 0.47) * 0.16, b = v + (N.fbm(u * 5 + 9, v * 3 + 4, 3) - 0.47) * 0.3; let h = 0; for (const [x, y, z, w] of [[0.5, 0.42, 15.4, 0.3], [0.27, 0.5, 12, 0.23], [0.74, 0.5, 12.8, 0.24], [0.12, 0.34, 8.2, 0.17], [0.89, 0.34, 8.6, 0.17], [0.4, 0.76, 7.2, 0.15], [0.62, 0.78, 6.6, 0.15], [0.1, 0.8, 5.2, 0.14], [0.88, 0.8, 5.6, 0.14]]) h = Math.max(h, z * Math.exp(-Math.pow(Math.hypot((a - x) * 1.5, (b - y) * 0.8) / w, 0.8) * 1.05)); return 0.7 + h + (N.ridge(u * 9, v * 5, 2) - 0.5) * 0.9; },
          (u, v) => { const c = 0.56 + 0.12 * Math.sin(u * 6.6 + 0.6) + 0.05 * Math.sin(u * 17); return v < c ? 1.2 + smooth(0.02, 0.5, c - v) * 4.6 * (0.6 + 0.8 * N.fbm(u * 4, v * 3 + 9, 3)) : -5; },
        ][i], H = grid(nx, ny, F), pal = i === 3 ? PEAK : i === 1 ? HIGH : i === 4 ? ["#ead9ab", ...GREEN] : GREEN, G = stack(k, d, H, nx, ny, B, pal.map((c, z) => [z + 0.3, c]), step, {}), r = dice(40 + i), top = [], h = (x, y) => Math.max(0, Math.min(pal.length, Math.ceil(at(x, y, H) - 0.3))) * step;
        const T0 = [], pick = (n, f) => { for (let q = 0, c = 0; q < 900 && c < n; q++) { const x = 16 + r() * 608, y = 14 + r() * 252, z = h(x, y); if (z > 0 && f(x, y, z)) T0.push([x, y, z, 0.7 + r() * 0.6, ["#5b8f45", "#4f7f3d", "#79a356"][Math.floor(r() * 3)]]), c++; } };
        if (i === 0) { // 平原：一格一格的田和房子
          for (let q = 0; q < 26; q++) { const x = 34 + (q % 9) * 70, y = q < 9 ? 34 : q < 18 ? 78 : 244, c = ["#9fc36a", "#d9c25a", "#7fae63"][q % 3], z = h(x, y); if (z <= 0 || (q + 3) % 7 === 0) continue; const e = slab(k, d, [[[x - 27, y - 15], [x + 27, y - 15], [x + 27, y + 15], [x - 27, y + 15]]], z + 2.4, 2.4, c, { to: G }); e.userData.i = 1; G.userData.L.push(e); }
          [[236, 226, "#fff8ea", RED], [262, 238, "#f6e3c0", "#8a5a32"], [420, 226, "#fff8ea", SKY], [566, 206, "#f6e3c0", RED]].forEach(([x, y, c, f]) => top.push(house(k, d, x, y, h(x, y), 22, 16, c, f, G)));
          pick(16, (x, y) => y > 190 || y < 20);
        }
        if (i === 1) { for (let q = 0; q < 22; q++) { const x = 254 + (q % 6) * 26 + (r() - 0.5) * 6, y = 116 + Math.floor(q / 6) * 21, z = h(x, y); if (z <= step * 2) top.push(house(k, d, x, y, z, 13 + r() * 5, 14 + r() * 40, ["#fffaf0", "#e7eef0", "#f3dfc0"][q % 3], null, G)); } pick(60, (x, y, z) => z > step * 2 && z < step * 7); }
        if (i === 2) { const b = []; for (let y = 16; y < 268; y += 11) for (let x = 14; x < 628; x += 9) { const z = h(x, y); if (z >= step * 2 && N.n(x / 60, y / 40) > 0.46) b.push([x, y, z]); } const s = k.swarm(new T.SphereGeometry(4.4, 10, 7), k.skin({ color: "#5d9447" }), Math.max(1, b.length), { to: G }); b.forEach(([x, y, z], q) => { const p = d.flat(x, y, z); s.put(q, p[0], z + 2, p[1], [1.15, 0.72, 0.9]); }); s.done(); top.push(house(k, d, 86, 240, h(86, 240), 22, 16, "#fff8ea", RED, G)); G.userData.L[0].userData.i = 0; s.m.userData.i = 3; G.userData.L.push(s.m); }
        if (i === 3) pick(110, (x, y, z) => z < step * 6 && z > step);
        if (i === 4) { pick(40, (x, y, z) => z > step * 2); const L = k.group(G), p = d.flat(470, 118, h(470, 118)); L.position.set(p[0], h(470, 118), p[1]); [["#fffaf0", 9, 7.4, 34, 17], [RED, 7.4, 7, 9, 26], ["#24312f", 9, 9, 3, 38], [SUN, 5, 5, 8, 43], [RED, 0.5, 8, 8, 51]].forEach(([c, a, b, l, y]) => { const m = k.mesh(new T.CylinderGeometry(a, b, l, 24), k.skin({ color: c }), { to: L }); m.position.y = y; }); top.push(L); }
        const tg = trees(k, d, T0.length ? T0 : [[0, 0, -400]], G); tg.userData.i = 2; top.push(tg); tg.scale.setScalar(1);
        G.userData.top = top.filter((o) => o !== tg); tg.userData.i = Math.min(4, pal.length - 1); G.userData.L.push(tg);
        G.userData.sea = i === 4 || i === 0;
        return G;
      };
      const S = swap(k, make), sea = k.sheet ? null : null, W = k.shader("void main(){vec2 q=v*vec2(22.,10.);float a=ns(q+vec2(t*.5,t*.18)),b=ns(q*1.7-vec2(t*.4,.0));float w=smoothstep(.62,.74,a*.6+b*.5);gl_FragColor=vec4(vec3(1.),w*.34);}", {}), w = k.mesh(new T.PlaneGeometry(1, 1), W, { cast: false, get: false, order: 2 }), a = d.flat(2, 2, 1), b = d.flat(638, 278, 1);
      w.rotation.x = -Math.PI / 2; w.position.set((a[0] + b[0]) / 2, 0.8, (a[1] + b[1]) / 2); w.scale.set(b[0] - a[0], b[1] - a[1], 1);
      return { update(s) { S.to(s.seg[0], s.still || calm); }, play(t, dt) { const time = tick(dt), more = S.step(dt); W.uniforms.t.value = time; return more || (!calm && S.now && S.now.userData.sea); }, still() { S.end(); W.uniforms.t.value = 2; }, dispose: k.dispose };
    },
  };

  // ---------- 臺灣：照山脈疊出來的地形（高度是示意，和「土地的利用與變遷」那部電影同一組數字） ----------
  const RANGE = [[20, [[121.72, 24.58, 1600], [121.4, 24.2, 3100], [121.15, 23.55, 3300], [120.98, 22.95, 2700], [120.86, 22.3, 1500], [120.82, 22.0, 500]]], [13, [[121.82, 24.98, 600], [121.45, 24.62, 2600], [121.23, 24.38, 3700], [121.0, 24.08, 2200]]], [9, [[121.02, 23.78, 2600], [120.96, 23.47, 3900], [120.9, 23.12, 2600]]], [11, [[120.92, 23.98, 1400], [120.78, 23.5, 2500], [120.66, 23.05, 1600]]], [5, [[121.58, 23.98, 900], [121.42, 23.45, 1500], [121.2, 22.82, 900]]], [7, [[121.48, 25.2, 900], [121.58, 25.17, 1000]]]];
  const alt = (lon, lat) => { let s = 0; for (const [w, P] of RANGE) for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], dx = (b[0] - a[0]) * 102, dy = (b[1] - a[1]) * 111, t = clamp(((lon - a[0]) * 102 * dx + (lat - a[1]) * 111 * dy) / (dx * dx + dy * dy)), q = Math.hypot((lon - a[0]) * 102 - dx * t, (lat - a[1]) * 111 - dy * t); s = Math.max(s, mix(a[2], b[2], t) * Math.exp(-(q * q) / (1.5 * w * w))); } return s; };
  // lon、lat 換成圖上位置的公式由每一課自己給
  const taiwan = (k, d, X, Y, o = {}) => {
    const D = g.LS.LandData, step = o.step || 7, ring = D.outline.map(([a, b]) => [X(a), Y(b)]), b = k.box([ring]), nx = 76, ny = Math.round((76 * (b[3] - b[1])) / (b[2] - b[0])), lonAt = (x) => 121 + (x - X(121)) / (X(122) - X(121)), latAt = (y) => 23.65 + (y - Y(23.65)) / (Y(24.65) - Y(23.65));
    const edge = (x, y) => { let m = 1e9; for (const p of ring) m = Math.min(m, (p[0] - x) ** 2 + (p[1] - y) ** 2); return (Math.sqrt(m) / (X(122) - X(121))) * 102; };
    const H = grid(nx, ny, (u, v) => { const x = mix(b[0], b[2], u), y = mix(b[1], b[3], v); return k.inside(ring, x, y) ? alt(lonAt(x), latAt(y)) * smooth(0.5, 9, edge(x, y)) : -50; });
    const G = k.group(o.to), L = [[0, "#bfd394"], [320, "#a5c07b"], [800, "#8bab65"], [1500, "#779557"], [2300, "#978355"], [3050, "#7e6648"]];
    const base = slab(k, d, [ring], step, step, L[0][1], { to: G });
    for (const q of D.islands || []) slab(k, d, [q.pts.map(([a, c]) => [X(a), Y(c)])], step * 0.7, step * 0.7, L[0][1], { to: G });
    const up = stack(k, d, H, nx, ny, b, L.slice(1), step, { to: G, base: step, soft: 1 });
    G.userData.L = [base, ...up.userData.L]; G.userData.L.forEach((m, i) => (m.userData.i = i));
    const high = (x, y) => { if (!k.inside(ring, x, y)) return 0; const m = H[Math.round(clamp((y - b[1]) / (b[3] - b[1])) * (ny - 1)) * nx + Math.round(clamp((x - b[0]) / (b[2] - b[0])) * (nx - 1))]; let n = 1; for (let i = 1; i < L.length; i++) if (m > L[i][0]) n = i + 1; return n * step; };
    return { G, high, ring, rise(u) { G.userData.L.forEach((m, i) => { const w = clamp(u * 2.2 - i * 0.2), e = w >= 1 ? 1 : 1 - (1 - w) ** 3; m.position.y = (1 - e) * (i ? 120 + i * 26 : 60); m.visible = w > 0.001; }); } };
  };
  Q.taiwan = taiwan;
  // 海面：慢慢動的波光
  const ocean = (k, d, box, o = {}) => { const { T } = k, W = k.shader(`void main(){vec2 q=v*vec2(${(o.nx || 24).toFixed(1)},${(o.ny || 23).toFixed(1)});float a=ns(q+vec2(t*.42,t*.16)),b=ns(q*1.9-vec2(t*.3,t*.1));float c=a*.62+b*.44,w=smoothstep(.58,.66,c)*smoothstep(.76,.66,c);float e=smoothstep(0.,.03,v.x)*smoothstep(1.,.97,v.x);gl_FragColor=vec4(vec3(1.),w*e*${(o.k || 0.26).toFixed(2)});}`), m = k.mesh(new T.PlaneGeometry(1, 1), W, { cast: false, get: false, order: 2 }), a = d.flat(box[0], box[1], 0.6), b = d.flat(box[2], box[3], 0.6); m.rotation.x = -Math.PI / 2; m.position.set((a[0] + b[0]) / 2, 0.6, (a[1] + b[1]) / 2); m.scale.set(b[0] - a[0], b[1] - a[1], 1); return W; };
  Q.ocean = ocean;
  // 寫在地圖上的字：浮在地形上面，不會被山擋住
  const label = (k, d, e, h) => { const cs = g.getComputedStyle(e), m = k.text(e.textContent.trim(), parseFloat(cs.fontSize), e.getAttribute("fill") || INK), x = Number(e.getAttribute("x")), y = Number(e.getAttribute("y")) - parseFloat(cs.fontSize) * 0.36, p = d.flat(x, y, h); m.rotation.x = -Math.PI / 2; m.position.set(p[0], h, p[1]); return m; };

  SHOW.twmap = {
    lay: true, piece: () => ({ skip: true }), paper: "rgb(122,176,203)", eye: { z: 900 }, tall: 1.25,
    show(d, K) {
      const k = kit(d, K), { T, V } = k, X = (a) => 325 + (a - 121) * 137.5, Y = (b) => 294 - (b - 23.65) * 150, M = taiwan(k, d, X, Y, { step: 9 }), W = ocean(k, d, [2, 2, 638, 608]), set = k.group(), tick = clock();
      let key = "", age = 0, grown = 0;
      // 一條線貼著地形走
      const drape = (pts, r, col, lift = 3) => { const q = []; for (let i = 0; i + 1 < pts.length; i++) { const n = Math.max(1, Math.round(Math.hypot(pts[i][0] - pts[i + 1][0], pts[i][1] - pts[i + 1][1]) / 9)); for (let j = 0; j <= n; j++) { const x = mix(pts[i][0], pts[i + 1][0], j / n), y = mix(pts[i][1], pts[i + 1][1], j / n), h = M.high(x, y) + lift, p = d.flat(x, y, h); q.push(V(p[0], h, p[1])); } } return k.tube(q, r, k.skin({ color: col, roughness: 0.5 }), { to: set, seg: q.length * 2, tight: 0.2, side: 8 }); };
      const thread = (a, b, h, col) => { const p = d.flat(a[0], a[1], h), q = d.flat(b[0], b[1], h); for (const [x, y] of [p, q]) { const m = k.mesh(new T.CylinderGeometry(2.4, 2.8, h + 5, 12), k.skin({ color: "#c99a62" }, 1.2), { to: set }); m.position.set(x, (h + 5) / 2, y); } return k.tube([V(p[0], h, p[1]), V(q[0], h, q[1])], 1.5, k.skin({ color: col, roughness: 0.5 }), { to: set, straight: true, seg: 2, side: 8 }); };
      const flag = (x, y, col) => { const h = M.high(x, y), p = d.flat(x, y, h), G = k.group(set), a = k.mesh(new T.CylinderGeometry(1.3, 1.3, 40, 10), k.skin({ color: "#fff7e8" }), { to: G }), b = k.mesh(new T.SphereGeometry(8, 28, 20), k.skin({ color: col, roughness: 0.25 }, 0.2), { to: G }); a.position.y = 20; b.position.y = 43; G.position.set(p[0], h, p[1]); return G; };
      const build = () => {
        const svg = d.o.svg(), now = [...svg.querySelectorAll("text")].map((e) => e.textContent).join();
        if (now === key) return;
        key = now; age = 0; k.clear(set);
        const num = (e) => (e.getAttribute("d") || "").match(/-?[\d.]+/g).map(Number), sea = [...svg.querySelectorAll("text")].map((e) => label(k, d, e, 58)); sea.forEach((m) => set.add(m));
        const L = [...svg.querySelectorAll("path")].filter((e) => e.getAttribute("fill") !== "#cfdcae" && !/^M0 0H/.test(e.getAttribute("d")));
        for (const e of L) {
          const D = e.getAttribute("d"), n = num(e), st = e.getAttribute("stroke"), w = Number(e.getAttribute("stroke-width")) || 0;
          if (/^M[-\d.]+ 0V/.test(D)) thread([n[0], 8], [n[0], 602], 62, st);
          else if (/^M0 [-\d.]+H/.test(D)) thread([8, n[1]], [632, n[1]], 62, st);
          else if (w > 20) continue; // 山脈那條色帶：疊出來的高山就看得到了
          else if (e.getAttribute("transform")) { const t = e.getAttribute("transform").match(/-?[\d.]+/g).map(Number); flag(t[0], t[1], e.getAttribute("fill")); }
          else if (/^M[^A-Z]*H/.test(D) && n.length === 3) { const x0 = n[0], y0 = n[1], x1 = n[2], a = d.flat(x0 - 14, y0, M.high(x0 - 14, y0) + 43), b = d.flat(x1, y0, 56); k.tube([V(a[0], M.high(x0 - 14, y0) + 43, a[1]), V(b[0], 56, b[1])], 1, k.skin({ color: INK }), { to: set, straight: true, seg: 1, side: 6 }); }
          else { const p = k.X.shapeOf({ t: "path", d: D, m: [1, 0, 0, 1, 0, 0], s: {} }).P; for (const q of p) drape(q.p, Math.max(1.4, w * 0.42), st || INK); }
        }
        for (const e of svg.querySelectorAll("ellipse")) { const c = ["cx", "cy", "rx", "ry"].map((q) => Number(e.getAttribute(q))), a = rad(Number((/rotate\(([-\d.]+)/.exec(e.getAttribute("transform") || "") || [0, 0])[1])), q = Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * TAU, x = Math.cos(t) * c[2], y = Math.sin(t) * c[3]; return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]; }); slab(k, d, [q], 14, 4, e.getAttribute("fill"), { to: set, top: { emissive: "#7a5200", emissiveIntensity: 0.35 } }); }
        for (const e of svg.querySelectorAll("circle")) flag(Number(e.getAttribute("cx")), Number(e.getAttribute("cy")), e.getAttribute("fill"));
      };
      const pop = (u) => set.children.forEach((m, i) => { const w = clamp(u * 2.4 - i * 0.16), e = 1 - (1 - w) ** 3; m.visible = w > 0; if (!m.userData.y0) m.userData.y0 = [m.position.y]; m.position.y = m.userData.y0[0] + (1 - e) * 70; });
      return {
        update(s) { build(); if (s.still || calm) (grown = age = 9), M.rise(9), pop(9); },
        rise() { if (!calm) grown = 0; },
        play(t, dt) { grown += dt / 1.2; age += dt; if (grown < 2) M.rise(grown); pop(Math.max(0, age - (grown < 1.4 ? 0.9 : 0))); W.uniforms.t.value = tick(dt); return !calm; },
        still() { M.rise(9); pop(9); W.uniforms.t.value = 2; }, dispose: k.dispose,
      };
    },
  };

  // 河流：上游又陡又窄、中游變寬、下游平平的；石頭越往下越圓、越小
  SHOW.river = {
    lay: true, piece: skipAll, paper: "rgb(159,203,224)", eye: { z: 1250 }, edge: [44, 30, 44, 30],
    show(d, K) {
      const k = kit(d, K), { T } = k, nx = 84, ny = 44, B = [2, 2, 638, 318], N = field(77), tick = clock(), step = 10;
      const mid = (u, i) => 0.55 + [0.05, 0.13, 0.17][i] * Math.sin(u * [9.5, 7, 5.4][i] + 0.8), wide = (u, i) => [0.055, 0.105, 0.17][i] * (1 + 0.25 * Math.sin(u * 13 + i));
      const flow = k.shader("uniform float w;void main(){vec2 q=vec2(v.x*34.-t*w,v.y*17.);float a=ns(q*vec2(.35,1.1)),b=ns(q*vec2(.8,2.3)+4.);float f=smoothstep(.60,.76,a*.62+b*.44);gl_FragColor=vec4(vec3(1.),f*.55);}", { u: { w: { value: 5 } } }), sea = k.mesh(new T.PlaneGeometry(1, 1), flow, { cast: false, get: false, order: 2 }), a = d.flat(B[0], B[1], 1), b = d.flat(B[2], B[3], 1);
      sea.rotation.x = -Math.PI / 2; sea.position.set((a[0] + b[0]) / 2, 1, (a[1] + b[1]) / 2); sea.scale.set(b[0] - a[0], b[1] - a[1], 1);
      const make = (i) => {
        const H = grid(nx, ny, (u, v) => { const q = Math.abs(v - mid(u, i)) - wide(u, i); return q < 0 ? -4 : [0.7 + Math.pow(q / 0.42, 0.72) * 9.5 + 2.4 * (N.ridge(u * 6, v * 4, 3) - 0.5), 0.7 + smooth(0.02, 0.5, q) * 6.4 + 1.4 * (N.fbm(u * 5, v * 3, 3) - 0.4), 0.7 + smooth(0.12, 0.7, q) * 1.9 + 0.5 * (N.fbm(u * 4, v * 3, 2) - 0.4)][i]; });
        const pal = i === 2 ? ["#e3d3a0", "#c3cf93", "#a9c07b"] : i === 1 ? ["#d9c593", "#b1c481", "#9cb66f", "#89a660", "#7b9657", "#86945c", "#8c7a5c"] : ["#b9a57a", "#9aa56b", "#86a05f", "#7c9a5b", "#7b8f57", "#8a8a5c", "#8f7f5e", "#8c7a5c", "#a29887", "#c9ccc6"];
        const G = stack(k, d, H, nx, ny, B, pal.map((c, z) => [z + 0.3, c]), step, {}), r = dice(12 + i), rocks = [22, 64, 240][i], geo = i === 0 ? new T.DodecahedronGeometry(1, 0) : new T.IcosahedronGeometry(1, 2);
        if (i === 0) geo.computeVertexNormals();
        const S = k.swarm(geo, k.skin({ color: "#ffffff", roughness: 0.86, flatShading: i === 0 }), rocks, { to: G });
        for (let q = 0; q < rocks; q++) { const u = 0.03 + r() * 0.94, w = wide(u, i), v = mid(u, i) + (r() * 2 - 1) * w * (i === 2 ? 1.05 : 0.8), s = [8 + r() * 11, 5 + r() * 5, 1.6 + r() * 2.2][i], p = d.flat(mix(B[0], B[2], u), mix(B[1], B[3], v), 0); S.put(q, p[0], s * 0.42, p[1], [s * (0.9 + r() * 0.4), s * (i ? 0.6 : 0.95), s * (0.8 + r() * 0.3)], i ? 0 : r() * 3, r() * 3, i ? 0 : r()); S.tint(q, ["#b8b3a2", "#a39e8e", "#c9c3b0"][q % 3]); } S.done(); S.m.userData.i = 1; G.userData.L.push(S.m);
        const at = (x, y) => Math.max(0, Math.min(pal.length, Math.ceil(H[Math.round(clamp((y - B[1]) / (B[3] - B[1])) * (ny - 1)) * nx + Math.round(clamp((x - B[0]) / (B[2] - B[0])) * (nx - 1))] - 0.3))) * step, T0 = [];
        for (let q = 0; q < 700 && T0.length < [70, 46, 22][i]; q++) { const x = 14 + r() * 612, y = 12 + r() * 296, z = at(x, y); if (z >= step * (i === 2 ? 2 : 2) && z < step * 7) T0.push([x, y, z, 0.7 + r() * 0.6, ["#5b8f45", "#4f7f3d", "#79a356"][q % 3]]); }
        const tg = trees(k, d, T0, G); tg.userData.i = 4; G.userData.L.push(tg);
        G.userData.top = i === 2 ? [[96, 60, "#fff8ea", RED], [124, 72, "#f6e3c0", SKY], [520, 52, "#fff8ea", RED], [560, 270, "#f6e3c0", "#8a5a32"]].map(([x, y, c, f]) => house(k, d, x, y, at(x, y), 22, 16, c, f, G)) : [];
        return G;
      };
      const S = swap(k, make); let i = 0, w = 6, ph = 0;
      return { update(s) { i = s.seg[0]; S.to(i, s.still || calm); }, play(t, dt) { tick(dt); w += ([7.5, 4, 1.6][i] - w) * Math.min(1, dt * 3); ph += dt * w; flow.uniforms.w.value = 1; flow.uniforms.t.value = ph; S.step(dt); return !calm; }, still() { S.end(); }, dispose: k.dispose };
    },
  };

  // 考古：一層土蓋著，挖開來，東西在洞裡
  SHOW.dig = {
    lay: true, paper: "rgb(108,72,44)", eye: { z: 1050 },
    piece: (e, s, it) => (it.b[2] - it.b[0] > 600 || it.s.t === "ellipse" || it.s.t === "text" ? { skip: true } : { thick: 7 }),
    show(d, K) {
      const k = kit(d, K), { T, V } = k, C = [[92, 200], [214, 236], [326, 196], [440, 238], [556, 200]], r = dice(6), H = 26, oval = (x, y, a, b) => Array.from({ length: 44 }, (_, i) => { const t = (i / 44) * TAU, w = 1 + 0.05 * Math.sin(t * 3 + x) + 0.04 * Math.sin(t * 5 + y); return [x + Math.cos(t) * a * w, y + Math.sin(t) * b * w]; });
      const holes = C.map(([x, y]) => oval(x, y, 50, 36)), rect = (y0, y1) => [[2, y0], [638, y0], [638, y1], [2, y1]];
      // 兩層土，上面那一塊還是草地
      slab(k, d, [rect(88, 298), ...holes], H * 0.55, H * 0.55, "#8d6036", { side: "#6b4526" });
      slab(k, d, [rect(88, 298), ...C.map(([x, y]) => oval(x, y, 53, 38.5))], H, H * 0.45, "#a9784a", { side: "#8a5e38" });
      slab(k, d, [[[2, 2], [638, 2], [638, 92], [540, 97], [430, 90], [320, 96], [200, 90], [90, 98], [2, 92]]], H + 9, H + 9, "#8fb56b", { side: "#7a5534" });
      const N = 620, grass = k.swarm(new T.ConeGeometry(1.5, 13, 4), k.skin({ color: "#ffffff" }), N), stones = k.swarm(new T.IcosahedronGeometry(3, 1), k.skin({ color: "#ffffff" }), 90);
      for (let i = 0; i < N; i++) { const x = 6 + r() * 628, y = 8 + r() * 76, p = d.flat(x, y, H + 9), l = 0.5 + r() * 0.8; grass.put(i, p[0], H + 9 + 6 * l, p[1], [1, l, 1], (r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); grass.tint(i, ["#6f9f4e", "#5b8f45", "#93b862"][i % 3]); } grass.done();
      for (let i = 0; i < 90; i++) { const x = 8 + r() * 624, y = 104 + r() * 188, on = C.some((c) => Math.hypot((x - c[0]) / 58, (y - c[1]) / 44) < 1), p = d.flat(x, y, H), s = 0.4 + r() * 0.8; if (on) stones.hide(i); else stones.put(i, p[0], H, p[1], [s, s * 0.6, s], r(), r() * 3, 0); stones.tint(i, ["#8a6a48", "#c9b08a", "#75502f"][i % 3]); } stones.done();
      // 考古的方格線
      const peg = k.skin({ color: "#fff3dc" }), rope = k.skin({ color: "#fffaf0" }), pin = (x, y) => { const p = d.flat(x, y, H), m = k.mesh(new T.CylinderGeometry(2.6, 1.6, 24, 10), peg); m.position.set(p[0], H + 10, p[1]); }, line = (a, b) => { const p = d.flat(a[0], a[1], H + 16), q = d.flat(b[0], b[1], H + 16); k.tube([V(p[0], H + 16, p[1]), V(q[0], H + 16, q[1])], 0.7, rope, { straight: true, seg: 1, side: 6 }); };
      for (const x of [22, 153, 270, 383, 498, 618]) { pin(x, 122); pin(x, 286); line([x, 122], [x, 286]); } line([22, 122], [618, 122]); line([22, 286], [618, 286]);
      const lids = C.map(([x, y], i) => { const G = k.group(), m = slab(k, d, [oval(x, y, 47, 33)], H + 4, 13, "#7d5330", { to: G, side: "#5f3d20" }), t = k.text("？", 30, "#fff3dc", { to: G }), p = d.flat(x, y, H + 5); t.rotation.x = -Math.PI / 2; t.position.set(p[0], H + 4.6, p[1]); m.userData.i = i; return { G, x: p[0], z: p[1], u: 0, to: 0 }; });
      const dust = k.swarm(new T.IcosahedronGeometry(3.4, 1), k.skin({ color: "#9a6b40" }), 80), D = Array.from({ length: 80 }, () => ({ a: r() * TAU, v: 0.5 + r(), s: 0.4 + r() * 0.9 }));
      const pose = () => { lids.forEach((l, i) => { const u = ease(l.u); l.G.position.set(-l.x * 0 + u * (i < 2 ? -70 : 70), u * 190, -u * 60); l.G.visible = l.u < 0.99; for (let j = 0; j < 16; j++) { const q = D[i * 16 + j], w = l.u * 1.5; if (l.u <= 0 || w >= 1) dust.hide(i * 16 + j); else dust.put(i * 16 + j, l.x + Math.cos(q.a) * (30 + w * 46 * q.v), H + Math.sin(w * 3) * 52 * q.v, l.z + Math.sin(q.a) * (22 + w * 36 * q.v), q.s * (1 - w * 0.7)); } }); dust.done(); };
      return {
        update(s) { const open = [...d.o.svg().querySelectorAll("ellipse")].filter((e) => Number(e.getAttribute("rx")) > 50).map((e) => Number(e.getAttribute("cx"))); lids.forEach((l, i) => { l.to = open.includes(C[i][0]) ? 1 : 0; if (s.still || calm) l.u = l.to; }); pose(); },
        play(t, dt) { let more = false; for (const l of lids) if (l.u < l.to) (l.u = Math.min(1, l.u + dt / 0.75)), (more = true); if (more) pose(); return more; },
        still() { lids.forEach((l) => (l.u = l.to)); pose(); }, dispose: k.dispose,
      };
    },
  };
})(window);
(function (g) {
  "use strict";
  const Q = g.LS && g.LS.UnitShowTools;
  if (!Q) return;
  const { SHOW, kit, clock, dice, skipAll, calm, INK, RED, SUN, LEAF, SKY, rad, mix, clamp, ease, slab, smooth } = Q;
  const TAU = Math.PI * 2;
  // 太陽換了位置：桌上的光真的跟著換，影子是算出來的，不是畫的
  const sunlight = (d, K, v, o = {}) => { const { V } = K, s = d.stage, n = v.clone().normalize(), r = Math.abs(n.z) > 0.96 ? V(1, 0, 0) : V(0, 0, 1).cross(n).normalize(), a = n.clone().cross(r), q = o.soft || 0.07; s.own = s.own || s.rays; s.rays = s.own.map((e, i) => { const k = n.clone().addScaledVector(r, ((((i + 1) * 0.754877) % 1) * 2 - 1) * q).addScaledVector(a, ((((i + 1) * 0.56984) % 1) * 2 - 1) * q).normalize(); return { ...e, k, kw: Math.min(o.max || 2.2, 1 / Math.max(0.2, k.y)) * (o.k === undefined ? 1 : o.k) }; }); s.n = 0; };
  Q.sunlight = sunlight;
  const leafShape = (T, l, w) => { const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w, l * 0.35, 0, l); s.quadraticCurveTo(-w, l * 0.35, 0, 0); const G = new T.ShapeGeometry(s, 6), p = G.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.55 + Math.sin((p.getY(i) / l) * 3) * l * 0.1); G.computeVertexNormals(); return G; };
  const flowerShape = (T, r) => { const s = new T.Shape(), n = 60; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, q = r * (0.62 + 0.38 * Math.abs(Math.cos(a * 2.5))); i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); } const G = new T.ShapeGeometry(s), p = G.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.hypot(p.getX(i), p.getY(i)) ** 2 * 0.035); G.computeVertexNormals(); return G; };

  // 四季的樹：每一片葉子、每一朵花都是紙做的
  SHOW.season = {
    piece: (e, s, it) => ((it.s.t === "path" && it.line) || it.sw > 10 || (it.s.t === "circle" && it.s.r !== 44) || it.s.t === "ellipse" ? { skip: true } : null),
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, at = 288, r = dice(23), tick = clock(), seg = [], tips = [];
      const grow = (x, y, z, a, l, w, n) => { const x1 = x + Math.sin(a) * l, y1 = y - Math.cos(a) * l, z1 = z + (r() - 0.5) * l * 0.7; seg.push([x, y, z, x1, y1, z1, w, w * 0.74]); if (n <= 2) tips.push([x1, y1, z1]); if (n) { const c = n > 4 ? 2 : r() < 0.55 ? 3 : 2; for (let i = 0; i < c; i++) grow(x1, y1, z1, a * 0.72 + (i - (c - 1) / 2) * (0.62 + r() * 0.3) + (r() - 0.5) * 0.28, l * (0.7 + r() * 0.16), w * (0.6 + r() * 0.08), n - 1); } };
      grow(320, 290, 0, 0.02, 62, 11, 5);
      const wood = k.swarm(new T.CylinderGeometry(0.74, 1, 1, 12), k.skin({ color: "#8a5c37", roughness: 0.9 }, 1.8), seg.length), up = V(0, 1, 0), q = new T.Quaternion(), m4 = new T.Matrix4();
      seg.forEach(([x, y, z, x1, y1, z1, w], i) => { const a = P(x, y, at + z * 0.4), b = P(x1, y1, at + z1 * 0.4), v = b.clone().sub(a), l = v.length(); q.setFromUnitVectors(up, v.normalize()); m4.compose(a.add(b).multiplyScalar(0.5), q, V(w, l * 1.06, w * 0.7)); wood.m.setMatrixAt(i, m4); }); wood.done();
      const N = 640, A = Array.from({ length: N }, (_, i) => { const t = tips[Math.floor(r() * tips.length)], a = r() * TAU, b = Math.acos(2 * r() - 1), R = 27 * Math.cbrt(r()); return { x: t[0] + Math.sin(b) * Math.cos(a) * R, y: t[1] + Math.cos(b) * R * 0.86, z: t[2] + Math.sin(b) * Math.sin(a) * R, rx: (r() - 0.5) * 1.5, ry: (r() - 0.5) * 1.7, rz: r() * TAU, s: 0.75 + r() * 0.6, o: r() * 9, d: r(), c: r(), i }; }), W = A.map((e) => P(e.x, e.y, at + e.z * 0.55));
      const paper = () => k.skin({ color: "#ffffff", side: T.DoubleSide, roughness: 0.8 }, 0.5), bloom = k.swarm(flowerShape(T, 8.6), paper(), N), leaf = k.swarm(leafShape(T, 19, 9), paper(), N), F = 44, fallB = k.swarm(flowerShape(T, 6), paper(), F), fallL = k.swarm(leafShape(T, 15, 7), paper(), F), D = Array.from({ length: F }, (_, i) => ({ x: 170 + r() * 320, z: r() * 26 - 8, v: 0.1 + r() * 0.08, u: i / F, o: r() * 9, s: 0.8 + r() * 0.5 }));
      const lie = k.swarm(leafShape(T, 15, 7), paper(), 60), G = Array.from({ length: 60 }, () => [60 + r() * 520, 268 + r() * 46, r() * TAU, r()]);
      const TINT = [["#f7bcc9", "#ef9db1", "#fbdbe1", "#e9879f", "#fff3f4"], ["#5f9a4b", "#4f8a4a", "#78ad58", "#3f7a41", "#8fbd63"], ["#d98a2b", "#c95a2a", "#e8b13c", "#b5432b", "#e39a3c"], ["#a5774a", "#8d6b48", "#b98d5a", "#97724d", "#a88257"]], MANY = [1, 1, 0.78, 0.035], tint = (S, i, s, c) => S.tint(i, TINT[s][Math.floor(c * 4.99)], 0.92 + 0.16 * ((c * 7) % 1));
      // 蝴蝶
      const fly = [0, 1].map((j) => { const B = k.group(), wing = new T.Shape(); wing.moveTo(0, -2); wing.bezierCurveTo(4, -12, 15, -13, 14, -3); wing.bezierCurveTo(18, 6, 8, 12, 0, 3); const mat = k.skin({ color: ["#f5c84c", "#7fb6d2"][j], side: T.DoubleSide }, 0.4), a = k.mesh(new T.ShapeGeometry(wing, 10), mat, { to: B }), b = k.mesh(new T.ShapeGeometry(wing, 10), mat, { to: B }), body = k.mesh(new T.CapsuleGeometry(1.2, 9, 4, 8), k.skin({ color: INK }), { to: B }); b.scale.x = -1; void body; return { B, a, b }; });
      let s0 = 0, s1 = 0, u = 1, first = true;
      const pose = (time) => {
        const wind = Math.sin(time * 0.9) * 0.5 + Math.sin(time * 2.3) * 0.2;
        A.forEach((e, i) => {
          const w = u * 1.7 - e.d * 0.7, off = clamp(w * 2), on = clamp(w * 2 - 1), s = w < 0.5 ? s0 : s1, live = e.c * 0 + ((e.i * 0.618034) % 1) < MANY[s] ? 1 : 0, k1 = live * (u >= 1 ? 1 : w < 0.5 ? 1 - off : 1 - (1 - on) ** 3), sway = wind * (0.6 + 0.4 * Math.sin(e.o)), S = s === 0 ? bloom : leaf, O = s === 0 ? leaf : bloom;
          O.hide(i);
          if (k1 < 0.01) S.hide(i); else { S.put(i, W[i].x + sway * 2.2, W[i].y + Math.sin(time * 1.7 + e.o * 3) * 0.7, W[i].z, e.s * k1, e.rx + sway * 0.12, e.ry + sway * 0.2, e.rz); tint(S, i, s, e.c); }
        });
        bloom.done(); leaf.done();
        const S = s1, O = S === 0 ? fallL : fallB, C = S === 0 ? fallB : fallL, cnt = [30, 0, F, 12][S];
        D.forEach((e, i) => { O.hide(i); if (i >= cnt || calm) return C.hide(i); const w = (e.u + time * e.v * (S === 3 ? 1.3 : 1)) % 1, x = e.x + Math.sin(w * 11 + e.o) * 24 + w * (S === 3 ? 190 : 46), p = P(clamp(x, 8, 632), mix(120, 300, Math.min(1, w * 1.12)), at + e.z), land = w > 0.88; C.put(i, p.x, Math.max(1.4, p.y), p.z, e.s * (w > 0.94 ? (1 - w) / 0.06 : 1), land ? -1.5 : Math.sin(w * 17 + e.o) * 1.2, land ? 0 : w * 9, e.o + w * 6); tint(C, i, S, (e.o * 0.37) % 1); });
        fallB.done(); fallL.done();
        G.forEach(([x, z, a, c], i) => { if (S < 2 || i > (S === 2 ? 60 : 26)) return lie.hide(i); const p = d.flat(x, z, 1.6), e = clamp(u * 2 - 0.6); lie.put(i, p[0], 1.6, p[1], e, -Math.PI / 2 + (c - 0.5) * 0.3, 0, a); tint(lie, i, S, c); }); lie.done();
        fly.forEach(({ B, a, b }, j) => { B.visible = S < 2; const w = time * (0.31 + j * 0.07) + j * 2.4, p = P(320 + Math.sin(w * 1.9) * (190 - j * 40), 120 + Math.sin(w * 3.1) * 66 + j * 40, at + 24 + Math.cos(w) * 10), f = Math.sin(time * 17 + j) * 1.05; B.position.copy(p); B.rotation.z = Math.cos(w * 1.9) * -0.7; a.rotation.y = f; b.rotation.y = -f; });
      };
      return {
        update(s) { const n = s.seg[0]; if (first || s.still || calm) (s0 = s1 = n), (u = 1), pose(2); else if (n !== s1) (s0 = s1), (s1 = n), (u = 0); first = false; },
        rise() { if (!calm) (u = 0.0), (s0 = 3); },
        play(t, dt) { u = Math.min(1, u + dt / 1.7); pose(tick(dt)); return !calm; },
        still() { u = 1; s0 = s1; pose(2); }, dispose: k.dispose,
      };
    },
  };

  // 太陽和影子：移動的是真的光
  SHOW.shadow = {
    ground: 150, floor: "rgb(190,204,142)", paper: "rgb(196,222,236)",
    piece: (e, s, it) => (it.s.t === "text" || (it.s.el.closest("g") && it.s.el.closest("g") !== it.s.el) ? null : { skip: true }),
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, ball = k.mesh(new T.SphereGeometry(25, 40, 28), k.glow("#ffc93f", 1.45), { cast: false }), h = k.add(k.halo("#ffbe3c", 0.75, 210)), dots = k.swarm(new T.SphereGeometry(2.2, 10, 8), k.glow("#e9a92e", 1), 37, { cast: false, get: false }), at = d.hz + 16; ball.scale.set(1, 0.9, 0.45);
      const sky = (a, q = 1) => P(320 + 268 * Math.cos(a) * q, 146 - 112 * Math.sin(a) * q, at);
      for (let i = 0; i < 37; i++) dots.at(i, sky((i / 36) * Math.PI), i % 3 ? 0.7 : 1); dots.done();
      // 一起站在操場上的東西，影子的方向都一樣
      const tree = (x, z, s) => { const G = k.group(), a = k.mesh(new T.CylinderGeometry(4, 5.5, 34, 12), k.skin({ color: "#8a5c37" }, 1.4), { to: G }), b = k.mesh(new T.IcosahedronGeometry(25, 2), k.skin({ color: "#6fa354" }, 1.6), { to: G }), c = k.mesh(new T.IcosahedronGeometry(18, 2), k.skin({ color: "#83b563" }, 1.6), { to: G }); a.position.y = 17; b.position.y = 52; c.position.set(10, 74, 0); const p = d.flat(x, z, 0); G.position.set(p[0], 0, p[1]); G.scale.set(s, s * 0.92, s * 0.6); };
      tree(150, 226, 1); tree(498, 214, 0.86);
      const r = dice(2), N = 260, tuft = k.swarm(new T.ConeGeometry(1.4, 8, 4), k.skin({ color: "#ffffff" }), N); for (let i = 0; i < N; i++) { const p = d.flat(6 + r() * 628, d.hz + 6 + r() * 172, 0); tuft.put(i, p[0], 3, p[1], 0.6 + r() * 0.7, 0, 0, (r() - 0.5) * 0.6); tuft.tint(i, ["#8fb56b", "#a7c37c", "#7ea45c"][i % 3]); } tuft.done();
      let a = 0.5, to = 0.5, first = true;
      const pose = () => { const p = sky(a), high = Math.sin(a); ball.position.copy(p); h.position.set(p.x, p.y, at + 14); sunlight(d, k, V(Math.cos(a) * 1.02, Math.max(0.2, high) * 0.94, 0.3 + 0.12 * high), { soft: 0.045, max: 1.9 }); };
      return { update(s) { to = (((s.range[0] - 6) / 12) * Math.PI); if (first || s.still || calm) (a = to), (first = false); pose(); }, play(t, dt) { if (Math.abs(to - a) < 0.001) return false; a += (to - a) * Math.min(1, dt * 12); if (Math.abs(to - a) < 0.001) a = to; pose(); return true; }, still() { a = to; pose(); }, dispose: k.dispose };
    },
  };

  // 切開的地：斷面上的石頭，地面上會搖的草。clear(x, y) 是不要放石頭的地方，bare 是不長草的地方
  const soil = (k, d, clear, bare, seed = 14) => {
    const { T, P } = k, r = dice(seed), at = d.R.y + d.R.h, y0 = d.hz, N = 150, peb = k.swarm(new T.IcosahedronGeometry(1, 1), k.skin({ color: "#ffffff" }, 1), N), top = P(320, y0, at).y;
    for (let i = 0; i < N; i++) { const x = 6 + r() * 628, y = y0 + 10 + r() * (at - y0 - 18), s = 1.4 + r() * r() * 8, p = P(x, y, at); if (clear(x, y)) { peb.hide(i); continue; } peb.put(i, p.x, p.y, at - s * 0.15, [s * (1 + r() * 0.5), s * 0.8, s * 0.4], 0, 0, r() * 3); peb.tint(i, ["#8a6a48", "#c9ab80", "#75502f", "#b9a68a"][i % 4]); } peb.done();
    const M = 420, gr = k.swarm(new T.ConeGeometry(1.7, 15, 4), k.skin({ color: "#ffffff" }, 0.5), M), B = Array.from({ length: M }, () => ({ x: 4 + r() * 632, z: at - 4 - r() * 66, l: 0.5 + r() * 0.8, a: (r() - 0.5) * 0.5, c: r() }));
    B.forEach((b, i) => gr.tint(i, b.c < 0.5 ? "#7fa856" : b.c < 0.8 ? "#6a9a49" : "#9abf69"));
    return { top, at, step(t) { B.forEach((b, i) => { const q = P(b.x, y0, at), l = bare(b.x, b.z) ? 0.001 : b.l; gr.put(i, q.x, top + 7 * l - 1, b.z, [1, l, 1], 0.12, 0, b.a + Math.sin(t * 1.5 + b.x * 0.02) * 0.1); }); gr.done(); } };
  };
  Q.soil = soil;
  // 斜斜的陽光：x0、x1 是地上照到的範圍
  const beams = (k, at, top, list, hue = [1, 0.86, 0.5]) => { const M = list.map(([x0, x1, y0, y1, slant = 0.55, a = 0.2], i) => { const m = k.shader(`void main(){float x=abs(v.x*2.-1.);gl_FragColor=vec4(vec3(${hue.map((q) => q.toFixed(3))}),(1.-x)*smoothstep(0.,.25,v.y)*${a.toFixed(3)}*(.75+.25*sin(t*.8+v.y*3.)));}`, {}), o = k.sheet(x0, y0, x1, y1, at, m, { order: 3 }), p = o.geometry.attributes.position; for (let j = 0; j < p.count; j++) p.setX(j, p.getX(j) + (p.getY(j) - top) * slant); p.needsUpdate = true; m.uniforms.t.value = i * 2; o.userData.a = a; return { m, o }; }); return { list: M, step(t) { M.forEach((e, i) => (e.m.uniforms.t.value = t + i * 2)); } }; };
  Q.beams = beams;

  // 種子：把地切開來看
  SHOW.seed = {
    block: 74, top: "#8a6038", piece: (e, s, it) => (it.line && it.b[2] - it.b[0] > 600 ? { skip: true } : it.s.s.fill === "rgb(95, 143, 62)" ? { thick: 9 } : null),
    show(d, K) {
      const k = kit(d, K), tick = clock(), y0 = d.hz, S = soil(k, d, (x, y) => Math.abs(x - 320) < 96 && y < y0 + 128, (x, z) => Math.abs(x - 320) < 20 && z > d.R.y + d.R.h - 24), rays = beams(k, S.at - 60, S.top, [0, 1, 2, 3].map((i) => [392 - i * 78, 452 - i * 78, 60, 232]));
      S.step(0);
      return { update() {}, play(t, dt) { const q = tick(dt); S.step(q); rays.step(q); return !calm; }, dispose: k.dispose };
    },
  };

  // 水循環：水滴自己走一圈
  SHOW.cycle = {
    piece: (e, s, it) => { const f = it.s.s.fill; if (it.s.s.dash || (it.line && it.sw < 7)) return { skip: true }; if (f === "rgb(157, 186, 124)") return { piece: 1, at: 340, thick: 9 }; if (it.s.t === "path" && it.f && it.b[1] > 200) return { piece: 1, at: 356, thick: 10 }; if (it.s.el.closest("g")) return { skip: true }; return null; },
    ground: 330,
    show(d, K) {
      const k = kit(d, K), { T, P } = k, r = dice(19), tick = clock(), N = 130, drop = k.swarm(new T.SphereGeometry(1, 14, 10), k.skin({ color: "#ffffff", roughness: 0.15 }, 0), N), D = Array.from({ length: N }, () => ({ u: r(), a: r(), b: r(), o: r() * 9, s: 0.6 + r() * 0.8 })), at = 364;
      const cloud = k.group(), puff = [[-46, 6, 30], [-8, -12, 40], [36, 2, 32], [66, 14, 22], [-70, 18, 20], [12, 16, 30]].map(([x, y, s]) => { const m = k.mesh(new T.IcosahedronGeometry(1, 4), k.skin({ color: "#ffffff", roughness: 0.95 }, 0.8), { to: cloud }); m.userData = { x, y, s }; return m; });
      const steam = Array.from({ length: 10 }, () => { const m = k.halo("#ffffff", 1, 70); m.material.blending = T.NormalBlending; m.material.color.set("#f4fafc"); return k.add(m); }), path = Q.walker([[196, 206], [214, 232], [240, 258], [276, 280], [330, 300]]);
      let step = 0, puffy = 0.6, dark = 0;
      const pose = (t, dt) => {
        const e = dt ? Math.min(1, dt * 4) : 1; puffy += (([0.62, 1, 1.06, 0.74][step]) - puffy) * e; dark += ((step === 2 ? 1 : 0) - dark) * e;
        const c = P(264, 74, 360); cloud.position.set(c.x + Math.sin(t * 0.4) * 4, c.y, 360);
        puff.forEach((m, i) => { const q = m.userData, s = q.s * puffy * (1 + 0.03 * Math.sin(t * 1.3 + i)); m.scale.set(s, s * 0.86, s * 0.5); m.position.set(q.x * (0.6 + 0.4 * puffy), -q.y * 0.9, i * 1.5); m.material.color.setRGB(mix(1, 0.52, dark), mix(1, 0.6, dark), mix(1, 0.68, dark)); });
        D.forEach((q, i) => {
          let p, s = [1, 1, 1], col = "#5fa5c9";
          if (step === 0) { const u = (q.u + t * 0.13 * (0.7 + q.a * 0.6)) % 1; p = P(360 + q.a * 262 + Math.sin(u * 7 + q.o) * 12, mix(292, 100, u), at + q.b * 6); const z = 4.4 * q.s * Math.sin(Math.min(1, u * 5) * 1.57) * (1 - u * 0.55); s = [z, z, z * 0.6]; col = "#a9d6ea"; if (i > 90) s = [0.001, 0.001, 0.001]; }
          else if (step === 1) { const u = (q.u + t * 0.16) % 1, w = ease(u), ang = q.a * TAU + u * 5; p = P(mix(500 + q.a * 60, 264, w) + Math.cos(ang) * 60 * (1 - w), mix(110 + q.b * 40, 74, w) + Math.sin(ang) * 30 * (1 - w), 372); const z = 3.4 * q.s * (1 - w * 0.4); s = [z, z, z * 0.6]; col = "#cfe9f4"; if (i > 100) s = [0.001, 0.001, 0.001]; }
          else if (step === 2) { const u = (q.u + t * 0.75 * (0.8 + q.a * 0.3)) % 1, x = 196 + q.a * 140; p = P(x - u * 14, mix(96, 262, u), 366); s = [1.5, 8, 1.2]; col = "#4f97bd"; }
          else { const u = (q.u + t * 0.2 * (0.8 + q.a * 0.3)) % 1, w = path(u); p = P(w[0] + (q.b - 0.5) * 10, w[1] + (q.a - 0.5) * 7, at); const z = 3.6 * q.s; s = [z, z * 0.8, z * 0.6]; col = i % 3 ? "#8cc7e0" : "#e4f5fb"; if (i > 80) s = [0.001, 0.001, 0.001]; }
          drop.at(i, p, s); drop.tint(i, col);
        }); drop.done();
        steam.forEach((m, i) => { const u = (i / 10 + t * 0.09) % 1, p = P(400 + ((i * 97) % 200), mix(284, 120, u), 370); m.visible = step === 0; m.position.copy(p); m.scale.setScalar(0.5 + u); m.material.opacity = 0.3 * Math.sin(u * Math.PI); });
      };
      return { update(s) { step = s.seg[0]; if (s.still || calm) pose(2, 0); }, play(t, dt) { pose(tick(dt), dt); return !calm; }, still() { pose(2, 0); }, dispose: k.dispose };
    },
  };

  // ---------- 只要換一種擺法的課 ----------
  const mat = "rgb(58,98,88)", board = (o) => ({ lay: true, ...o });
  Object.assign(SHOW, {
    street: { ground: 60, floor: "rgb(233,226,207)", paper: "rgb(206,226,234)", piece: (e, s, it) => (it.f && it.b[2] - it.b[0] > 600 ? { floor: true } : it.f && it.b[3] - it.b[1] > 130 && it.b[2] - it.b[0] < 20 ? { ink: true, on: "floor" } : null) },
    teeth: board({ paper: "rgb(236,220,204)", thick: 16 }), mix: board({ paper: "rgb(236,226,206)" }), festival: board({}), plant: { block: 60, top: "#8a6038", piece: (e, s, it) => (it.s.s.op < 0.9 && !(it.b[2] - it.b[0] > 600) ? { piece: true } : null) },
    town: board({ paper: "rgb(206,220,190)", piece: (e, s, it) => (it.line && it.sw > 10 ? { ink: true } : it.f && it.b[2] - it.b[0] > 300 ? { ink: true } : it.f ? { thick: 15 } : null) }), dayclock: board({}), insect: { ground: 236 }, opposite: { ground: 236 },
  });
})(window);
(function (g) {
  "use strict";
  const Q = g.LS && g.LS.UnitShowTools;
  if (!Q) return;
  const { SHOW, kit, clock, dice, skipAll, calm, INK, RED, SUN, LEAF, SKY, rad, mix, clamp, ease, slab, taiwan, ocean, beam, sunlight } = Q;
  const TAU = Math.PI * 2;

  // 吹泡泡：薄膜的顏色會流動；不管框是什麼形狀，飛出去的都是圓的
  SHOW.bubble = {
    ground: 300, paper: "rgb(158,204,227)", floor: "rgb(185,215,154)",
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, tick = clock(), at = 332, live = () => (d.o.figure.live ? d.o.figure.live() : { list: [], bits: [], shape: 0, blow: 0 });
      const film = () => k.shader(`varying vec3 n;varying vec3 e;uniform float s,al;vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
void main(){vec3 N=normalize(n);float f=clamp(1.-abs(e.x),0.,1.);float th=.9+.8*f+.22*ns(vec2(N.x*2.4+t*.25+s,N.y*3.1-t*.4))+.14*N.y;vec3 c=mix(vec3(1.),hue(fract(th*1.55+t*.05)),.72);float r=pow(f,2.3);float edge=smoothstep(.62,.97,f);float hi=smoothstep(.93,.985,dot(N,normalize(vec3(-.45,.62,.64))))+.6*smoothstep(.965,.995,dot(N,normalize(vec3(.42,-.6,.68))));
r=pow(f,1.55);gl_FragColor=vec4(mix(c*(.8+.42*r),vec3(1.),edge*.3)+hi,(.08+.62*r+.2*edge+hi)*al);}`, { u: { s: { value: Math.random() * 9 }, al: { value: 1 } }, vert: "varying vec2 v;varying vec3 n;varying vec3 e;void main(){v=uv;n=normal;vec4 w=modelMatrix*vec4(position,1.);vec3 q=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));e=vec3(dot(normalize(normal/q),normalize(cameraPosition-w.xyz)),0.,0.);gl_Position=projectionMatrix*viewMatrix*w;}", m: { side: T.FrontSide } });
      const geo = new T.SphereGeometry(1, 48, 32), pool = [], ball = () => { const m = k.mesh(geo, film(), { cast: false, get: false, order: 7 }); return m; }, blob = ball();
      const put = (m, x, y, r, z, sx = 1) => { const p = P(x, y, z), q = (K.D - p.y) / K.D; m.position.copy(p); m.scale.set(r * q * sx, r * q * 0.92, r * q * 0.42); };
      // 三種框
      const yellow = k.skin({ color: SUN, roughness: 0.28 }, 0.2), frames = [0, 1, 2].map((s) => { const n = s === 0 ? 60 : s === 1 ? 4 : 10, pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (s === 1 ? Math.PI / 4 : -Math.PI / 2), q = s === 0 ? 40 : s === 1 ? 47 : i % 2 ? 21 : 46; pts.push(P(150 + Math.cos(a) * q, 196 + Math.sin(a) * q, at)); } const c = new T.CatmullRomCurve3(pts, true, "catmullrom", s ? 0.02 : 0.5); return k.mesh(new T.TubeGeometry(c, 200, 4.4, 14, true), yellow); }), 
        // 框裡那一層膜：剛好填滿框，顏色一條一條慢慢往下流
        skinM = k.shader(`vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}void main(){float h=v.y*1.9+.34*ns(v*vec2(2.6,3.4)+vec2(t*.16,-t*.1))-t*.045;float hi=smoothstep(.09,0.,abs(v.x+v.y*.55-.98))*.3+smoothstep(.03,0.,abs(v.x+v.y*.55-1.13))*.2;gl_FragColor=vec4(mix(vec3(1.),hue(fract(h)),.6)+hi,.26+hi);}`, {}),
        skins = [0, 1, 2].map((s) => {
          const n = s === 0 ? 60 : s === 1 ? 4 : 10, pos = [], uv = [], at0 = (x, y) => { const p = P(x, y, at - 0.5); pos.push(p.x, p.y, p.z); uv.push((x - 104) / 92, 1 - (y - 150) / 92); }, pt = (i) => { const a = (i / n) * TAU + (s === 1 ? Math.PI / 4 : -Math.PI / 2), q = s === 0 ? 40 : s === 1 ? 47 : i % 2 ? 21 : 46; at0(150 + Math.cos(a) * q, 196 + Math.sin(a) * q); };
          for (let i = 0; i < n; i++) { at0(150, 196); pt(i + 1); pt(i); }
          const G = new T.BufferGeometry(); G.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); G.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); G.computeVertexNormals();
          return k.mesh(G, skinM, { cast: false, get: false, order: 6 });
        });
      const sticks = [237, 229, 217].map((y) => k.tube([P(150 + (240 - y) * 0.12, y, at), P(138, 290, at), P(126, 338, at)], 4.6, yellow)), bits = k.swarm(new T.SphereGeometry(1, 10, 8), k.skin({ color: "#e9f8ff", roughness: 0.1 }, 0), 140, { cast: false });
      const r = dice(12), N = 900, gr = k.swarm(new T.ConeGeometry(1.5, 12, 4), k.skin({ color: "#ffffff" }), N), B = Array.from({ length: N }, () => [r() * 632 + 4, d.hz + 3 + r() * 54, 0.5 + r() * 0.9, r() - 0.5]); B.forEach((b, i) => gr.tint(i, ["#8fbb63", "#a5cb79", "#79a853"][i % 3]));
      const hills = [[90, 300, 210, 46, "#a9cf8c"], [430, 300, 290, 64, "#97c27c"]].map(([x, y, w, h, c], i) => { const q = Array.from({ length: 30 }, (_, j) => { const a = Math.PI + (j / 29) * Math.PI; return [x + Math.cos(a) * w / 2 * 1.3, y + Math.sin(a) * h]; }), S = K.shapes([q]), G = new T.ExtrudeGeometry(S, { depth: 4, bevelEnabled: false }), p = G.attributes.position; for (let j = 0; j < p.count; j++) { const e = P(clamp(p.getX(j), 1, 639), -p.getY(j), d.hz + 6 + i * 8); p.setXYZ(j, e.x, e.y, d.hz + 2 + i * 8 + p.getZ(j)); } return k.mesh(G, k.skin({ color: c })); }); void hills;
      const pose = (t) => {
        const s = live(); frames.forEach((f, i) => (f.visible = sticks[i].visible = i === s.shape));
        skinM.uniforms.t.value = t; skins.forEach((m, i) => (m.visible = i === s.shape && !(s.blow > 0 && !s.hard)));
        const up = s.blow > 0 && !s.hard, R = 14 + 46 * Math.min(1, s.blow / 1.9); blob.visible = up; if (up) { put(blob, 150 + R * 0.86, 196, R, at + 4, 1 + 0.05 * Math.sin(t * 9)); blob.material.uniforms.t.value = t; }
        while (pool.length < s.list.length) pool.push(ball());
        pool.forEach((m, i) => { const b = s.list[i]; m.visible = Boolean(b); if (!b) return; put(m, b.x, b.y, b.r * (1 + 0.02 * Math.sin(t * 5 + i)), at + 8 + (i % 7) * 5); m.material.uniforms.t.value = t + b.t; });
        for (let i = 0; i < 140; i++) { const b = s.bits[i]; if (!b) bits.hide(i); else bits.at(i, P(b.x, b.y, at + 16), 2.2 * clamp(b.a)); } bits.done();
        B.forEach((b, i) => { const p = d.flat(b[0], b[1], 0); gr.put(i, p[0], 5 * b[2], p[1], [1, b[2], 1], 0, 0, b[3] * 0.4 + Math.sin(t * 1.6 + b[0] * 0.03) * 0.12); }); gr.done();
      };
      // 一打開，先飄幾顆出來打招呼
      let hello = 9;
      return { update(s) { if (s.still || calm) pose(1); }, rise() { if (!calm) hello = 0; }, play(t, dt) { const was = hello; hello += dt; for (const [at0, r0] of [[0.9, 34], [1.5, 19], [1.9, 27], [2.7, 44], [3.3, 15]]) if (was < at0 && hello >= at0 && live().puff) live().puff(r0); pose(tick(dt)); return !calm; }, still() { pose(1); }, dispose: k.dispose };
    },
  };

  // 螞蟻：每一隻都會走，氣味越走越濃
  SHOW.ants = {
    lay: true, paper: "rgb(226,208,160)",
    show(d, K) {
      const k = kit(d, K), { T, V } = k, live = () => (d.o.figure.live ? d.o.figure.live() : null), N = 70, tick = clock(), r = dice(5), black = k.skin({ color: "#2b1d18", roughness: 0.32 }, 0.1);
      const body = [[-5.4, 3.5, 1.35], [0, 2.1, 1.3], [4.8, 2.7, 1.1]].map(([x, s, l]) => ({ x, s, l, w: k.swarm(new T.SphereGeometry(1, 14, 10), black, N) })), legs = k.swarm(new T.CylinderGeometry(0.32, 0.22, 7, 5), black, N * 6, { cast: true }), load = k.swarm(new T.BoxGeometry(6.4, 6.4, 6.4), k.skin({ color: "#fffdf6", roughness: 0.5 }), N), cube = k.swarm(new T.BoxGeometry(10.5, 10.5, 10.5), k.skin({ color: "#fffdf6", roughness: 0.5 }), 54);
      // 沙堆做的窩
      const nest = k.group(), p0 = d.flat(92, 200, 0), hill = new T.LatheGeometry([[0.1, -4], [12, -3], [17, 5], [24, 13], [34, 9], [46, 3], [58, 0]].map((q) => new T.Vector2(q[0], q[1])), 48), hp = hill.attributes.position; for (let i = 0; i < hp.count; i++) { const a = Math.atan2(hp.getZ(i), hp.getX(i)); hp.setY(i, hp.getY(i) + Math.sin(a * 5) * 1.2 + Math.sin(a * 9 + 1) * 0.8); } hill.computeVertexNormals(); k.mesh(hill, k.skin({ color: "#b98a56", roughness: 0.95 }, 2), { to: nest }); const hole = k.mesh(new T.CircleGeometry(16, 32), k.skin({ color: "#2a1a12" }), { to: nest, cast: false }); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.6; nest.position.set(p0[0], 0, p0[1]);
      const S = 700, sand = k.swarm(new T.IcosahedronGeometry(1.5, 0), k.skin({ color: "#ffffff" }), S); for (let i = 0; i < S; i++) { const p = d.flat(6 + r() * 628, 6 + r() * 368, 0), s = 0.4 + r() * 0.9; sand.put(i, p[0], 0.4, p[1], s, r() * 3, r() * 3); sand.tint(i, ["#c9ad72", "#f1e3bd", "#a98d5a"][i % 3]); } sand.done();
      const plants = [[40, 40], [588, 346], [600, 60]].map(([x, y]) => { const G = k.group(), p = d.flat(x, y, 0); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, m = k.mesh(new T.ConeGeometry(4, 40 + r() * 16, 5), k.skin({ color: i % 2 ? "#6f9f4e" : "#8db862" }), { to: G }); m.position.set(Math.cos(a) * 9, 15, Math.sin(a) * 9); m.rotation.set(Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62); } G.position.set(p[0], 0, p[1]); return G; }); void plants;
      // 氣味：貼在地上的一層橘色
      const s0 = live() || { wide: 128, tall: 76, smell: new Float32Array(128 * 76) }, data = new Uint8Array(s0.wide * s0.tall * 4), tex = new T.DataTexture(data, s0.wide, s0.tall); tex.magFilter = tex.minFilter = T.LinearFilter; tex.flipY = false;
      const trail = k.mesh(new T.PlaneGeometry(1, 1), k.shader("uniform sampler2D m;void main(){float a=texture2D(m,vec2(v.x,1.-v.y)).r;a=smoothstep(.02,.75,a);float n=.78+.35*ns(v*vec2(90.,52.));gl_FragColor=vec4(vec3(.93,.34,.12)*n,a*.74);}", { u: { m: { value: tex } } }), { cast: false, get: false, order: 2 }), a = d.flat(0, 0, 0.7), b = d.flat(640, 380, 0.7); trail.rotation.x = -Math.PI / 2; trail.position.set((a[0] + b[0]) / 2, 0.7, (a[1] + b[1]) / 2); trail.scale.set(b[0] - a[0], b[1] - a[1], 1);
      const pose = (t) => {
        const s = live(); if (!s) return;
        for (let i = 0; i < s.smell.length; i++) data[i * 4] = Math.min(255, s.smell[i] * 1.6 * 255), (data[i * 4 + 3] = 255); tex.needsUpdate = true;
        for (let i = 0; i < N; i++) {
          const n = s.ants[i], hide = !n || n.w > 0; if (hide) { body.forEach((q) => q.w.hide(i)); load.hide(i); for (let j = 0; j < 6; j++) legs.hide(i * 6 + j); continue; }
          const c = Math.cos(n.a), z = Math.sin(n.a), h = 3.6, w = t * 21 + i, near = Math.hypot(n.x - 92, n.y - 200), up = near < 58 ? 13 * clamp(1 - Math.abs(near - 24) / 34) : 0;
          for (const q of body) { const p = d.flat(n.x + c * q.x, n.y + z * q.x, h + up); q.w.put(i, p[0], h + up + (q.x > 3 ? 0.8 : 0), p[1], [q.s * q.l, q.s * 0.9, q.s], 0, -n.a, 0); }
          for (let j = 0; j < 6; j++) { const side = j % 2 ? 1 : -1, o = (Math.floor(j / 2) - 1) * 2.5, sw = Math.sin(w + (j % 3) * 2.1 + (side > 0 ? 1.6 : 0)) * 0.42, ang = n.a + side * (Math.PI / 2) + sw * side * -1 + (Math.floor(j / 2) - 1) * -0.45 * side, x = n.x + c * o + Math.cos(ang) * 3.4, y = n.y + z * o + Math.sin(ang) * 3.4, p = d.flat(x, y, 2); legs.put(i * 6 + j, p[0], 2 + up, p[1], 1, 0, -ang, Math.PI / 2 - 0.42); }
          if (n.carry) { const p = d.flat(n.x + c * 10, n.y + z * 10, 6 + up); load.put(i, p[0], 6.5 + up, p[1], 1, 0.2, -n.a, 0.2); } else load.hide(i);
        }
        body.forEach((q) => q.w.done()); legs.done(); load.done();
        let c = 0; for (const q of s.food) for (let i = 0; i < Math.ceil(q.n / 6) && c < 54; i++, c++) { const e = i * 2.4, w = 5.2 * Math.sqrt(i), y = i > 9 ? 16 : 5.4, u = i > 9 ? 0.5 : 1, p = d.flat(q.x + Math.cos(e) * w * u, q.y + Math.sin(e) * w * u, y); cube.put(c, p[0], y, p[1], 1, 0, e, 0); } for (; c < 54; c++) cube.hide(c); cube.done();
      };
      return { update() { pose(0); }, play(t, dt) { const s = live(), on = s && s.food.some((q) => q.n > 0); pose(tick(dt)); return !calm && (on || (s && s.ants.some((n) => n.t > 0.05))); }, still() { pose(1); }, dispose: k.dispose };
    },
  };

  // 浮還是沉：一缸真的水，東西掉進去會濺起來
  SHOW.float = {
    ground: 330, floor: "rgb(176,126,80)", paper: "rgb(240,231,212)",
    piece: (e, s, it) => { let q = it.s.el.closest('g[transform*="translate"]'); if (!q) return { skip: true }; while (q.parentNode && q.parentNode.tagName === "g") q = q.parentNode; return { key: q, piece: it.op > 0.6, at: 342, thick: 8 }; },
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, tick = clock(), z0 = 334, z1 = 358, TOP = 126, x0 = 40, x1 = 600, bot = 362;
      const behind = k.sheet(x0, TOP, x1, bot, z0 - 2, k.shader("void main(){float r=smoothstep(.5,1.,ns(vec2(v.x*9.+v.y*3.+t*.12,t*.2)))*pow(v.y,1.5);gl_FragColor=vec4(mix(vec3(.07,.33,.50),vec3(.30,.68,.82),pow(v.y,.8))+r*.16,.94);}"), { order: 1 }), front = k.sheet(x0, TOP, x1, bot, z1, k.shader("void main(){vec2 q=v*vec2(14.,6.);float a=ns(q+vec2(t*.3,t*.12)),b=ns(q*1.8-vec2(t*.24,0.));float c=smoothstep(.62,.70,a*.6+b*.45)*smoothstep(.80,.70,a*.6+b*.45);vec3 w=mix(vec3(.05,.27,.44),vec3(.20,.56,.72),v.y);gl_FragColor=vec4(w+c*.5*v.y,.16+.14*(1.-v.y)+c*.3*v.y);}"), { order: 6 }), W = front.material;
      // 水面：會起伏的一片，東西掉下去有波紋
      const sg = new T.PlaneGeometry(1, 1, 110, 8), top = k.mesh(sg, k.skin({ color: "#5fa9c8", roughness: 0.06, transparent: true, opacity: 0.82 }, 0), { cast: false, order: 5 }), sp = sg.attributes.position, G0 = Array.from({ length: sp.count }, (_, i) => [sp.getX(i) + 0.5, sp.getY(i) + 0.5]);
      const glassM = () => k.shader("void main(){float e=smoothstep(.012,0.,abs(v.x-.03))*.5;float s=smoothstep(.05,.0,abs(v.x-.12-v.y*.10))*.22+smoothstep(.02,.0,abs(v.x-.20-v.y*.10))*.16;s*=smoothstep(0.,.2,v.y);gl_FragColor=vec4(vec3(1.),e+s*.8);}"), pane = (a, b, z, w) => { const p = P(a[0], a[1], z), q = P(b[0], b[1], z), m = k.mesh(new T.PlaneGeometry(q.x - p.x, p.y - q.y), glassM(), { cast: false, get: false, order: 7 }); m.position.set((p.x + q.x) / 2, (p.y + q.y) / 2, z); void w; return m; };
      pane([x0, 60], [x1, bot], z1 + 1, 2); const rimM = k.skin({ color: "#eaf6f8", roughness: 0.1, transparent: true, opacity: 0.85 }, 0), rod = (a, b, r = 2.6) => k.tube([a, b], r, rimM, { straight: true, seg: 1, side: 8 });
      for (const z of [z0 - 4, z1 + 2]) { rod(P(x0, 60, z1).setZ(z), P(x1, 60, z1).setZ(z)); rod(P(x0, bot, z1).setZ(z), P(x1, bot, z1).setZ(z)); for (const x of [x0, x1]) rod(P(x, 60, z1).setZ(z), P(x, bot, z1).setZ(z)); } for (const x of [x0, x1]) rod(P(x, 60, z1).setZ(z0 - 4), P(x, 60, z1).setZ(z1 + 2));
      const r = dice(3), peb = k.swarm(new T.IcosahedronGeometry(5, 1), k.skin({ color: "#ffffff" }), 90); for (let i = 0; i < 90; i++) { const p = P(48 + r() * 544, bot - 2, z1), s = 0.5 + r() * 0.8; peb.put(i, p.x, 3, z0 + r() * 20, [s * 1.3, s * 0.7, s], 0, r() * 3); peb.tint(i, ["#e3d3a6", "#c9ab80", "#b9b3a2"][i % 3]); } peb.done();
      const n = 90, drops = k.swarm(new T.SphereGeometry(2.7, 10, 8), k.skin({ color: "#bfe4f2", roughness: 0.1 }, 0), n), bub = k.swarm(new T.SphereGeometry(3, 10, 8), k.skin({ color: "#ffffff", roughness: 0.1, transparent: true, opacity: 0.75 }, 0), 24, { cast: false, order: 6 }), D = Array.from({ length: n }, () => ({ a: r(), v: 0.6 + r() * 0.8, z: r(), s: 0.4 + r() * 0.9 }));
      let hit = 9, hx = 320, last = null, wave = 0, y = P(320, TOP, z1).y, sunk = 0;
      const pose = (t) => {
        W.uniforms.t.value = behind.material.uniforms.t.value = t; const a = P(x0 + 2, TOP, z1), b = P(x1 - 2, TOP, z1), cx = P(hx, TOP, z1).x;
        G0.forEach(([u, v], i) => { const x = mix(a.x, b.x, u), q = Math.abs(x - cx); sp.setXYZ(i, x, y + Math.sin(u * 26 + t * 1.6) * 1.1 + Math.sin(u * 11 - t) * 1.1 + wave * Math.sin(q * 0.13 - hit * 15) * 10 * Math.exp(-q * 0.011 - hit * 1.2), mix(z1, z0 - 4, v)); }); sp.needsUpdate = true; sg.computeVertexNormals();
        for (let i = 0; i < n; i++) { const e = D[i], u = hit / 0.72, s = (e.a - 0.5) * 2; if (u >= 1 || hit > 5) { drops.hide(i); continue; } drops.put(i, cx + s * (14 + 74 * u * e.v), y + Math.max(-2, 150 * e.v * u * (1 - Math.abs(s) * 0.45) - 210 * u * u * e.v), mix(z0, z1 + 16, e.z), e.s * (1 - u * 0.5)); } drops.done();
        for (let i = 0; i < 24; i++) { const u = hit * 0.5 - i * 0.045; if (!sunk || u < 0 || u > 1) { bub.hide(i); continue; } const p = P(hx + Math.sin(i * 2.4 + t * 5) * 9, mix(330, TOP + 6, u), z1 - 4); bub.at(i, p, 0.5 + (i % 4) * 0.28); } bub.done();
      };
      return {
        update(s) { const e = [...d.o.svg().children].filter((q) => q.tagName === "g" && /translate/.test(q.getAttribute("transform") || "")).pop(), m = e && /translate\(([-\d.]+) ([-\d.]+)/.exec(e.getAttribute("transform")); if (m) { const v = Number(m[2]), id = Number(m[1]); if (last && last[0] === id && last[1] < TOP && v >= TOP && !calm) (hit = 0), (hx = id), (wave = 1), (sunk = 1); last = [id, v]; } if (s.still || calm) pose(1); },
        play(t, dt) { hit += dt; pose(tick(dt)); return !calm; }, still() { hit = 9; pose(1); }, dispose: k.dispose,
      };
    },
  };

  // 光會轉彎：雷射、筷子、硬幣、彩虹
  const dark = (d) => { const p = d.o.svg().firstElementChild, f = p && p.getAttribute("fill"); return f === "#16314f" ? 0 : f === "#101c2b" ? 3 : f === "#f3efe2" ? 1 : 2; };
  SHOW.refract = {
    ground: (R) => (R.list[0] && R.list[0].s.fill === "rgb(243, 239, 226)" ? 344 : 366), floor: "rgb(150,102,62)",
    piece(e, s, it, R) { const f = e.ownerSVGElement && e.ownerSVGElement.firstElementChild.getAttribute("fill"), m = f === "#16314f" ? 0 : f === "#101c2b" ? 3 : f === "#f3efe2" ? 1 : 2; if (it.s.t === "text") return m === 0 && it.s.text === "水" ? { skip: true } : { on: "wall" }; if (it.b[2] - it.b[0] > 630 && it.b[3] - it.b[1] > 370) return { wall: true }; if (m === 2) return it.op < 0.8 || (it.f && it.f[3] < 0.9) ? { piece: 1, at: 372 } : null; if (m === 1) return it.s.s.dash ? null : { skip: true }; return { skip: true }; },
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, tick = clock(), at = 374, A = k.group(), B = k.group(), C = k.group(), Y = 190;
      // 雷射
      const tank = k.sheet(6, Y, 634, 374, at - 6, k.shader("void main(){vec2 q=v*vec2(12.,5.);float a=ns(q+vec2(t*.3,t*.1)),b=ns(q*1.8-vec2(t*.22,0.));float c=smoothstep(.62,.70,a*.6+b*.45)*smoothstep(.80,.70,a*.6+b*.45);gl_FragColor=vec4(mix(vec3(.02,.13,.24),vec3(.09,.36,.50),v.y)+c*.22*v.y,.94);}"), { to: A, order: 1 }), line = k.sheet(6, Y - 2, 634, Y + 2, at - 5, k.glow("#bfeaf6", 1.1), { to: A, order: 2 }); void line;
      const b1 = beam(k, "#ff3b26", 20), b2 = beam(k, "#ff3b26", 20), dot = k.halo("#ff6a4a", 1.1, 90), src = k.halo("#ff5136", 1, 70), pen = k.group(A), tube = k.mesh(k.fit(new T.CylinderGeometry(12, 12, 62, 32)), k.metal("#9aa3a6"), { to: pen }), tip = k.mesh(new T.CylinderGeometry(7, 9, 12, 24), k.skin({ color: "#1d2b2a" }), { to: pen }); tube.position.y = 34; tip.position.y = 0; pen.scale.z = 0.5; A.add(b1.o, b2.o, dot, src);
      const wet0 = k.text("水", 24, "#ffffff", { to: A }); wet0.position.copy(P(70, 355, at + 1)); wet0.renderOrder = 8;
      const dash = k.swarm(new T.BoxGeometry(2.2, 9, 1), k.glow("#ffffff", 0.8), 60, { to: A, cast: false, get: false });
      // 筷子
      const a1 = 367, cup = k.group(B), H = P(349, 84, a1).y, wet = P(349, Y, a1).y, gl = k.mesh(k.fit(new T.CylinderGeometry(152, 148, H, 64, 1, true)), k.glass({ op: 0.2 }), { to: cup, cast: false, order: 7 }), rim = k.mesh(new T.TorusGeometry(152, 3, 10, 72), k.skin({ color: "#e3eff2", roughness: 0.1 }, 0), { to: cup }), wat = k.mesh(k.fit(new T.CylinderGeometry(149, 146, wet, 64)), k.water({ color: "#8cc6df", op: 0.5 }), { to: cup, cast: false, order: 5 }), bot = k.mesh(new T.CylinderGeometry(148, 148, 5, 64), k.skin({ color: "#d3e4e9", roughness: 0.2 }, 0), { to: cup }); gl.material.side = T.DoubleSide; gl.position.y = H / 2; rim.position.y = H; rim.rotation.x = Math.PI / 2; wat.position.y = wet / 2 + 2; bot.position.y = 2; k.stand(cup, 349, a1, a1, [1, 1, 0.145]);
      const woodM = k.skin({ color: "#d9a46a", roughness: 0.5 }, 1.2), s1 = k.mesh(new T.CylinderGeometry(5.6, 5.6, 1, 20), woodM, { to: B }), s2 = k.mesh(new T.CylinderGeometry(5, 5.4, 1, 20), woodM, { to: B }), span = (m, a, b) => { const v = b.clone().sub(a), l = v.length(); m.scale.set(1, l, 0.7); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); };
      // 三稜鏡
      const tri = new T.Shape(); [[300, 86], [396, 284], [204, 284]].forEach(([x, y], i) => { const p = P(x, y, at); i ? tri.lineTo(p.x, p.y) : tri.moveTo(p.x, p.y); }); const pris = k.mesh(k.fit(new T.ExtrudeGeometry(tri, { depth: 26, bevelThickness: 2, bevelSize: 2, bevelSegments: 2 })), k.glass({ op: 0.34 }), { to: C, order: 7 }); pris.position.z = at - 4;
      const COL = ["#ff3a24", "#ff8a1e", "#ffd52e", "#3fd45a", "#2f9dff", "#4a55ff", "#a24bff"], w0 = beam(k, "#fff6e0", 30), w1 = COL.map((c) => beam(k, c, 20)), w2 = COL.map((c) => beam(k, c, 34)), gleam = k.halo("#ffffff", 0.8, 120); C.add(w0.o, ...w1.map((b) => b.o), ...w2.map((b) => b.o), gleam);
      let m = 0, v = 45, a = 45;
      const pose = (t) => {
        A.visible = m === 0; B.visible = m === 1; C.visible = m === 3; tank.material.uniforms.t.value = t;
        if (m === 0) {
          const th = rad(a), be = Math.asin(Math.sin(th) / 1.33), S = P(320 - 176 * Math.sin(th), Y - 176 * Math.cos(th), at), M = P(320, Y, at), E = P(320 + 176 * Math.tan(be), Y + 176, at); b1.between(S, M); b2.between(M, E); b1.m.uniforms.t.value = b2.m.uniforms.t.value = t; b2.m.uniforms.k1.value = 0.85; dot.position.copy(M).setZ(at + 4); src.position.copy(S).setZ(at + 4); pen.position.copy(S); pen.rotation.z = Math.atan2(S.x - M.x, S.y - M.y) * -1;
          for (let i = 0; i < 60; i++) { if (i < 22) { const p = P(320, 26 + i * 15.4, at - 2); dash.at(i, p, [1, 0.8, 1]); continue; } const q = (i - 21) * 11, x = 320 + q * Math.sin(th), y = Y + q * Math.cos(th); if (x > 632 || y > 366 || a < 2) dash.hide(i); else { const p = P(x, y, at - 2); dash.at(i, p, [0.9, 0.55, 1], 0, 0, th); } } dash.done();
        }
        if (m === 1) { const q = Math.tan(rad(a)), M = P(320, Y, a1); span(s1, P(320 - 150 * q, Y - 150, a1), M); span(s2, M, P(320 + 150 * q, Y + 150 / 1.33, a1)); }
        if (m === 3) { const open = 0.6 + a / 80, I = P(262, 192, at); w0.between(P(4, 214, at), I); COL.forEach((_, i) => { const J = P(346 + i * 1.5, 184 + i * 5, at), E = P(636, 205 + (i - 2.2) * 17 * open, at); w1[i].between(I.clone().setY(I.y - i * 1.4), J); w2[i].between(J, E); w1[i].m.uniforms.k1.value = 0.5; w2[i].m.uniforms.k1.value = 0.8; w1[i].m.uniforms.t.value = w2[i].m.uniforms.t.value = t + i; }); w0.m.uniforms.t.value = t; gleam.position.copy(I).setZ(at + 6); }
      };
      return { update(s) { const n = dark(d); v = s.range[0]; if (n !== m) (m = n), (a = v); if (s.still || calm) (a = v), pose(2); }, play(t, dt) { a += (v - a) * Math.min(1, dt * 13); pose(tick(dt)); return !calm && (m === 0 || m === 3 || Math.abs(v - a) > 0.05); }, still() { a = v; pose(2); }, dispose: k.dispose };
    },
  };

  // 有臺灣的另外兩張地圖：船、港口照原本的圖擺，島換成疊出來的地形
  const island = (X0, Y0, o = {}) => ({
    lay: true, eye: { z: 900 }, paper: o.sea, tall: o.tall || 1,
    piece(e, s, it) { const f = s.fill; if (f === "rgb(207, 220, 174)" || (it.sw > 25 && it.line) || (it.b[2] - it.b[0] > 630 && it.b[3] - it.b[1] > 370)) return { skip: true }; if (it.s.t === "text") return { skip: !e.closest("g[transform]") }; if (o.calm && it.sw === 4 && s.stroke === "rgb(207, 228, 238)" && it.b[0] < o.calm[2] && it.b[2] > o.calm[0] && it.b[1] < o.calm[3] && it.b[3] > o.calm[1]) return { skip: true }; if (s.fill === "rgb(59, 111, 148)") return { ink: true }; const G = e.closest("g[transform]"); if (G) return { y: it.s.t === "rect" ? 6 : 24, thick: 5, key: G }; if (it.s.t === "circle") return { y: 20, thick: 6 }; return null; },
    show(d, K) {
      const k = kit(d, K), { T } = k, M = taiwan(k, d, X0, Y0, { step: o.step || 7 }), W = ocean(k, d, [2, 2, 638, d.R.h - 2]), set = k.group(), tick = clock(); let key = "", grown = 0;
      // 地名：山上的寫在一張小紙牌上才看得清楚；歪著放的（黑水溝）改成一個字一個字往下排
      const lie = (t, z, col, x, y, tag) => { const h = tag ? 58 : 48, m = k.text(t, z, col, { to: set }), p = d.flat(x, y, h); m.rotation.x = -Math.PI / 2; m.position.set(p[0], h, p[1]); if (col === "#fff") m.material.color.setScalar(1.7); if (tag) { const b = k.pill(z * t.length + 16, z * 1.36, 3, z * 0.3, k.skin({ color: "#fffaf0" }, 0.6), { to: set }); b.rotation.x = -Math.PI / 2; b.position.set(p[0], h - 3.6, p[1]); } };
      const words = () => {
        const L = [...d.o.svg().querySelectorAll("text")].filter((e) => !e.closest("g[transform]")), now = L.map((e) => e.textContent + e.getAttribute("x")).join(); if (now === key) return; key = now; k.clear(set);
        for (const e of L) { const z = parseFloat(g.getComputedStyle(e).fontSize), t = e.textContent.trim(), tr = /translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)/.exec(e.getAttribute("transform") || ""), col = e.getAttribute("fill") || INK; if (tr) { const q = rad(Number(tr[3])), c = [...t]; c.forEach((w, i) => { const u = (i - (c.length - 1) / 2) * z * 1.16; lie(w, z, col, Number(tr[1]) + Math.cos(q) * u, Number(tr[2]) + Math.sin(q) * u); }); } else lie(t, z, col, Number(e.getAttribute("x")), Number(e.getAttribute("y")) - z * 0.36, t === "臺灣"); }
      };
      return { update(s) { words(); if (s.still || calm) M.rise((grown = 9)); }, rise() { if (!calm) grown = 0; }, play(t, dt) { grown += dt / 1.2; if (grown < 2) M.rise(grown); set.visible = grown > 0.8; W.uniforms.t.value = tick(dt); return !calm; }, still() { M.rise(9); set.visible = true; W.uniforms.t.value = 2; }, dispose: k.dispose };
    },
  });
  SHOW.voyage = island((a) => 470 + (a - 121) * 96, (b) => 176 - (b - 23.65) * 105, { sea: "rgb(133,184,208)", step: 6, calm: [238, 138, 288, 244] });
  SHOW.ports = island((a) => 372 + (a - 121) * 128, (b) => 250 - (b - 23.65) * 134, { sea: "rgb(133,184,208)", tall: 1.12 });
})(window);
(function (g) {
  "use strict";
  const Q = g.LS && g.LS.UnitShowTools;
  if (!Q) return;
  const { SHOW, kit, clock, dice, calm, INK, RED, SUN, rad, mix, clamp, ease, sunlight } = Q;
  const TAU = Math.PI * 2, PHI = rad(24), DEC = [23.44, 0, -23.44], NAME = ["夏至", "春分、秋分", "冬至"], TINT = ["#e4673b", "#2f8f6b", "#3f78b5"];

  // 太陽的路線（北緯 24 度，真的算出來的）：太陽走到哪裡，桌上的光就從哪裡來。
  // 可以拖太陽、轉方向、看太陽走一天，也可以在影子的尖端插旗子，比一比三個日子。
  SHOW.sunpath = {
    ground: 186, floor: "rgb(169,190,118)", paper: "rgb(158,204,227)", tall: 1.1, shade: false,
    piece: () => ({ skip: true }),
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, CX = 320, CY = 290, RX = 230, RY = 78, RZ = 236, tick = clock(), fig = d.o.figure, r = dice(9);
      let yaw = 0, yawTo = 0, hour = 9, season = 0, dec = DEC[0], auto = 0, held = false, night = 0;
      const input = () => fig && fig.querySelector(".sc-range input");
      const sun = (dc, h) => { const D = rad(dc), H = rad((h - 12) * 15), up = Math.sin(PHI) * Math.sin(D) + Math.cos(PHI) * Math.cos(D) * Math.cos(H); return { e: -Math.cos(D) * Math.sin(H), n: Math.sin(D) * Math.cos(PHI) - Math.cos(D) * Math.cos(H) * Math.sin(PHI), z: up }; };
      // 東、北、高 → 桌上的位置（轉方向的時候整個操場一起轉）
      const turn = (e, n) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [e * c - n * s, e * s + n * c]; };
      const spot = (e, n, z = 0) => { const [a, b] = turn(e, n), y = CY - b * RY, p = d.flat(CX + a * RX, y, 0), q = (K.D - z * RZ) / K.D; return V(d.E.x + (p[0] - d.E.x) * (z ? q : 1), z * RZ * 0.985, p[1]); };
      const board = k.group(), sky = k.group();

      // ---------- 天空：一張會變色的紙 ----------
      const back = k.shader(`uniform float h,x,far;void main(){float day=smoothstep(-.10,.22,h),dusk=smoothstep(-.22,.02,h)*smoothstep(.42,.05,h);
vec3 top=mix(vec3(.018,.035,.10),vec3(.17,.46,.74),day),low=mix(vec3(.05,.09,.20),vec3(.66,.86,.95),day);vec3 c=mix(low,top,pow(v.y,.8));
float s=exp(-pow(distance(v*vec2(1.5,1.),vec2(x*1.5,max(h,-.05)*.95+.02))*2.3,2.));c=mix(c,vec3(1.,.50,.20),dusk*(.75*exp(-v.y*3.4)+.42*s)*smoothstep(1.25,.1,abs(v.x-x)+v.y*.4));c+=vec3(1.,.78,.44)*s*.16*day*(1.-dusk*.4);
vec2 g=floor(v*vec2(96.,34.)),f=fract(v*vec2(96.,34.))-.5;float n=h2(g+3.7);vec2 o=(vec2(h2(g+9.1),h2(g+5.3))-.5)*.6;float st=smoothstep(.16,.0,length(f-o))*step(.955,n)*(.55+.45*sin(t*(1.+n*2.)+n*90.));c+=vec3(.95,.97,1.)*st*(1.-smoothstep(-.12,.04,h))*smoothstep(.04,.3,v.y);
gl_FragColor=vec4(c,1.);}`, { u: { h: { value: 0.5 }, x: { value: 0.5 }, far: { value: 0 } }, m: { transparent: false, depthWrite: true } });
      k.sheet(2, 3, 638, d.hz, d.hz + 1, back, { order: 0, n: 20 });
      // 紙做的雲、遠遠的山
      const cloudM = k.skin({ color: "#ffffff", roughness: 0.9 }, 0.8), clouds = [[116, 62, 1], [508, 44, 0.82], [372, 104, 0.6], [30, 122, 0.55]].map(([x, y, s], i) => { const S = new T.Shape(), pts = []; for (let a = 0; a <= 40; a++) { const u = a / 40, w = Math.PI * u; pts.push([Math.cos(Math.PI - w) * 46, Math.sin(w) * 19 * (1 + 0.34 * Math.sin(u * 17 + i * 2)) ]); } pts.forEach(([a, b], j) => (j ? S.lineTo(a * s, b * s) : S.moveTo(a * s, b * s))); const m = k.mesh(new T.ExtrudeGeometry(S, { depth: 2, bevelSize: 0.6, bevelThickness: 0.6, bevelSegments: 1 }), cloudM); m.userData = { x, y, v: 2.2 + r() * 2.4 }; return m; });
      const hillM = [k.skin({ color: "#8fb58c" }, 1), k.skin({ color: "#76a06f" }, 1)], hills = [[[60, 150], [150, 132], [250, 156], [330, 140], [430, 158], [520, 134], [600, 152]], [[0, 172], [110, 160], [230, 174], [360, 163], [470, 176], [580, 160], [640, 170]]].map((q, i) => { const c = new T.CatmullRomCurve3(q.map(([x, y]) => V(x, y, 0))), pts = c.getPoints(60), z = d.hz + 5 + i * 5, S = new T.Shape(); pts.forEach((p, j) => { const w = P(clamp(p.x, 2, 638), p.y, z); j ? S.lineTo(w.x, w.y) : S.moveTo(w.x, w.y); }); const a = P(clamp(pts[60].x, 2, 638), d.hz, z), b = P(clamp(pts[0].x, 2, 638), d.hz, z); S.lineTo(a.x, 0); S.lineTo(b.x, 0); const m = k.mesh(new T.ExtrudeGeometry(S, { depth: 2.4, bevelEnabled: false }), hillM[i]); m.position.z = z; m.castShadow = false; return m; }); void hills;

      // ---------- 操場：跑道、刻度、方位 ----------
      const ring = (a, b, col, y, seg = 128) => { const q = (n) => Array.from({ length: seg }, (_, i) => { const t = (i / seg) * TAU; return [CX + Math.cos(t) * RX * n, CY + Math.sin(t) * RY * n]; }), S = k.shapes(a ? [q(b), q(a)] : [q(b)]), G = new T.ExtrudeGeometry(S, { depth: 1.2, bevelEnabled: false }), p = G.attributes.position, m0 = G.attributes.normal; for (let i = 0; i < p.count; i++) { const w = d.flat(p.getX(i), -p.getY(i), 0); p.setXYZ(i, w[0], y + p.getZ(i), w[1]); m0.setXYZ(i, m0.getX(i), m0.getZ(i), -m0.getY(i)); } return k.mesh(G, k.skin({ color: col, roughness: 0.9 }, 1.5)); };
      ring(0, 1.0, "#8fae5e", 0.2); ring(0.86, 1.12, "#c1603c", 0.6); for (const q of [0.862, 0.946, 1.03, 1.115]) ring(q - 0.004, q + 0.004, "#fff3e2", 1.4);
      const marks = k.swarm(new T.BoxGeometry(1, 1.2, 1), k.skin({ color: "#fffaf0" }), 72 + 4 * 90, { cast: false }), words = ["東", "北", "西", "南"].map((s) => { const G = k.group(), post = k.mesh(new T.CylinderGeometry(1.7, 1.7, 16, 10), k.skin({ color: "#a9784a" }, 1.4), { to: G }), b = k.pill(31, 28, 3, 6, k.skin({ color: "#fffaf0" }), { to: G }), m = k.text(s, 22, INK, { serif: true, to: G }); post.position.y = 7; b.position.y = 28; m.position.set(0, 28.5, 3.4); m.renderOrder = 4; m.material.depthTest = true; return G; });
      // 一根竹竿高：影子有幾根竹竿長，看圈圈就知道
      const POLE = 0.24, bamboo = k.group(), H = POLE * RZ; for (let i = 0; i < 4; i++) { const m = k.mesh(new T.CylinderGeometry(3.4, 3.4, H / 4 - 1.2, 18), k.skin({ color: i % 2 ? "#e2bd62" : "#d0a546", roughness: 0.45 }, 0.8), { to: bamboo }); m.position.y = (i + 0.5) * (H / 4); const n = k.mesh(new T.TorusGeometry(3.5, 0.8, 8, 24), k.skin({ color: "#a87f2c" }), { to: bamboo }); n.rotation.x = Math.PI / 2; n.position.y = ((i + 1) * H) / 4 - (i === 3 ? 1 : 0); }
      const foot = k.mesh(new T.CylinderGeometry(9, 11, 5, 28), k.skin({ color: "#f1e6cf" }), { to: bamboo }); foot.position.y = 2.5;
      // 學校、樹：影子的方向都一樣
      const lit = k.glow("#ffd98a", 0), school = k.group(board), box = (w, h, z, x, y, col, o = {}) => { const m = k.mesh(new T.BoxGeometry(w, h, z), typeof col === "string" ? k.skin({ color: col }) : col, { to: school, ...o }); m.position.set(x, y, o.z || 0); return m; };
      box(108, 34, 18, 0, 17, "#fbf0da"); box(112, 5, 22, 0, 36.5, "#c8623e"); box(30, 50, 22, 0, 25, "#f7e4c0"); const roof = k.mesh(new T.ConeGeometry(23, 15, 4), k.skin({ color: "#c8623e" }), { to: school }); roof.rotation.y = Math.PI / 4; roof.position.y = 57; box(12, 16, 1.4, 0, 8, "#7b4b2b", { z: 11.6 });
      const dial = k.mesh(new T.CylinderGeometry(6.4, 6.4, 1.4, 28), k.skin({ color: "#fffdf4" }), { to: school }); dial.rotation.x = Math.PI / 2; dial.position.set(0, 38, 11.6); const hands = [k.mesh(new T.BoxGeometry(0.9, 4.2, 0.5), k.skin({ color: INK }), { to: school, cast: false }), k.mesh(new T.BoxGeometry(0.7, 5.4, 0.5), k.skin({ color: RED }), { to: school, cast: false })];
      const panes = []; for (const x of [-46, -34, -22, 22, 34, 46]) for (const y of [11, 25]) { const day = box(7, 7, 1, x, y, "#8fc3da", { z: 9.4, cast: false }), n = k.mesh(new T.PlaneGeometry(6.4, 6.4), lit, { to: school, cast: false, get: false }); n.position.set(x, y, 10.2); panes.push(n, day); }
      const tree = (e, n, s, kind) => { const G = k.group(board), t = k.mesh(new T.CylinderGeometry(2.4, 3.4, 20, 10), k.skin({ color: "#8a5c37" }, 1.4), { to: G }); t.position.y = 10; if (kind) for (let i = 0; i < 3; i++) { const c = k.mesh(new T.ConeGeometry(15 - i * 3.6, 20, 9), k.skin({ color: ["#4f8650", "#5c955a", "#6ba366"][i] }, 1.3), { to: G }); c.position.y = 24 + i * 12; } else [[0, 32, 15, "#6fa354"], [8, 43, 10.5, "#83b563"], [-8, 40, 10, "#649a4c"]].forEach(([x, y, q, c]) => { const m = k.mesh(new T.IcosahedronGeometry(q, 2), k.skin({ color: c }, 1.6), { to: G }); m.position.set(x, y, x * 0.3); }); G.userData = { e, n, s }; return G; };
      const things = [tree(-0.98, 0.98, 1.05, 0), tree(1.02, 0.94, 0.95, 1), tree(0.78, 1.18, 0.8, 0), tree(-0.7, 1.24, 0.75, 1), tree(-1.32, 0.2, 0.9, 1), tree(1.34, 0.12, 0.95, 0), tree(1.22, -0.72, 0.82, 0), tree(-1.24, -0.66, 0.86, 0)]; school.userData = { e: -0.44, n: 1.2, s: 0.92 }; things.push(school);
      const TF = 520, tuft = k.swarm(new T.ConeGeometry(1.3, 7, 4), k.skin({ color: "#ffffff" }), TF, { cast: true }), TU = Array.from({ length: TF }, () => { let e, n; do { e = (r() - 0.5) * 2.7; n = (r() - 0.5) * 2.7; } while (Math.hypot(e, n) < 1.16); return [e, n, 0.5 + r() * 0.8, (r() - 0.5) * 0.7]; }); for (let i = 0; i < TF; i++) tuft.tint(i, ["#8fb56b", "#a7c37c", "#7ea45c"][i % 3]);

      // ---------- 三條路線、太陽、光線 ----------
      const lineM = NAME.map((_, i) => k.skin({ color: TINT[i], roughness: 0.35, emissive: TINT[i], emissiveIntensity: 0.32 }, 0.2)), thin = k.skin({ color: "#d9cfb4", roughness: 0.5 }, 0.2), paths = DEC.map((dc) => { const w = (Math.acos(-Math.tan(PHI) * Math.tan(rad(dc))) * 12) / Math.PI; return Array.from({ length: 49 }, (_, i) => sun(dc, 12 - w + (i / 48) * 2 * w)); }), tubes = [null, null, null], beads = k.swarm(new T.SphereGeometry(1, 16, 12), k.skin({ color: "#fff8e6", roughness: 0.3 }, 0), 24), tags = [6, 9, 12, 15, 18].map((h) => { const m = k.text(String(h), 17, "#fffaf0"); m.renderOrder = 5; m.userData.h = h; return m; });
      const ball = k.mesh(new T.SphereGeometry(17, 40, 28), k.glow("#ffc93f", 1.5), { cast: false, get: false }), hl = [k.add(k.halo("#ffbe3c", 0.8, 170)), k.add(k.halo("#ffd98a", 0.35, 360))], ray = k.mesh(new T.CylinderGeometry(0.8, 0.8, 1, 8), k.glow("#ffd76a", 1.1, { transparent: true, opacity: 0.55, depthWrite: false }), { cast: false, get: false }), tipM = k.mesh(new T.TorusGeometry(6, 1.3, 8, 32), k.glow("#ff7a4d", 1), { cast: false, get: false }); tipM.rotation.x = Math.PI / 2; const dark0 = k.mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: "#123024", transparent: true, opacity: 0.46, depthWrite: false }), { cast: false, get: false, order: 1 });
      const span = (m, a, b) => { const v = b.clone().sub(a), l = v.length() || 1; m.scale.y = l; m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), v.multiplyScalar(1 / l)); };

      // ---------- 旗子 ----------
      const flags = [], flagAt = (F) => { const p = spot(F.e, F.n); F.G.position.set(p.x, 0, p.z); };
      const plant = () => { const s = sun(dec, hour); if (s.z < 0.07) return false; const m = Math.hypot(s.e, s.n) || 1, l = Math.min(1.12, POLE / Math.tan(Math.asin(s.z))), e = (-s.e / m) * l, n = (-s.n / m) * l, old = flags.find((F) => Math.hypot(F.e - e, F.n - n) < 0.02 && F.season === season); if (old) return true; const G = k.group(), pole = k.mesh(new T.CylinderGeometry(0.9, 0.9, 26, 8), k.skin({ color: "#fff7e8" }), { to: G }), S = new T.Shape(); S.moveTo(0, 0); S.lineTo(17, -5.4); S.lineTo(0, -11); const f = k.mesh(new T.ShapeGeometry(S), k.skin({ color: TINT[season], side: T.DoubleSide }), { to: G }); pole.position.y = 13; f.position.set(0.8, 26, 0); const F = { G, f, e, n, season, u: 0 }; flags.push(F); if (flags.length > 40) k.free(flags.shift().G); flagAt(F); if (calm) F.u = 1; return true; };

      // ---------- 多出來的按鈕（只有立體有） ----------
      const ctl = fig && fig.querySelector(".sc-ctl"), row = ctl && document.createElement("div");
      if (row) { row.className = "ub-more"; row.innerHTML = '<button type="button">看太陽走一天</button><button type="button">在影子的尖端插旗子</button><button type="button" hidden>收掉旗子</button><small>太陽可以拖著走，操場也可以轉一轉</small>'; ctl.append(row); const [a, b, c] = row.children; a.onclick = () => (auto ? stop() : run()); b.onclick = () => { if (plant()) c.hidden = false; d.wake(); }; c.onclick = () => { flags.splice(0).forEach((F) => k.free(F.G)); c.hidden = true; d.stage.n = 0; d.wake(); }; }
      const push = (h) => { const i = input(); if (!i) return; const v = String(Math.round(clamp(h, 5, 19) * 2) / 2); if (i.value !== v) (i.value = v), i.dispatchEvent(new Event("input", { bubbles: true })); };
      const run = () => { auto = 1; if (hour > 18.4) hour = 5; if (row) row.children[0].textContent = "停下來"; d.wake(); }, stop = () => { auto = 0; if (row) row.children[0].textContent = "看太陽走一天"; push(hour); };
      // 太陽可以拖、操場可以轉
      const wrap = d.o.host, grip = document.createElement("i"), pad = document.createElement("i"); grip.className = "ub-grip"; pad.className = "ub-turn"; if (fig) wrap.append(pad, grip);
      const place = () => { if (!fig || !d.rect) return; const w = d.canvas.clientWidth || 1, k0 = w / (d.rect[2] - d.rect[0]), s = sun(dec, hour), [a, b] = turn(s.e, s.n), x = CX + a * RX, y = CY - b * RY - s.z * RZ; grip.style.transform = `translate(${((x - d.rect[0]) * k0).toFixed(1)}px,${((y - d.rect[1]) * k0).toFixed(1)}px)`; grip.hidden = s.z < -0.02; };
      let from = null;
      const toSvg = (e) => { const b = d.canvas.getBoundingClientRect(), k0 = b.width / (d.rect[2] - d.rect[0]); return [(e.clientX - b.left) / k0 + d.rect[0], (e.clientY - b.top) / k0 + d.rect[1]]; };
      const dragSun = (e) => { const [x, y] = toSvg(e); let best = hour, m = 1e9; for (let h = 5; h <= 19; h += 0.05) { const s = sun(dec, h), [a, b] = turn(s.e, s.n), q = (CX + a * RX - x) ** 2 + (CY - b * RY - s.z * RZ - y) ** 2 + (h - hour) ** 2 * 30; if (s.z > -0.03 && q < m) (m = q), (best = h); } hour = best; push(best); d.wake(); };
      grip.onpointerdown = (e) => { if (auto) stop(); held = true; grip.setPointerCapture(e.pointerId); e.preventDefault(); }; grip.onpointermove = (e) => held && dragSun(e); grip.onpointerup = grip.onpointercancel = () => (held = false);
      pad.onpointerdown = (e) => { from = [e.clientX, yawTo]; pad.setPointerCapture(e.pointerId); }; pad.onpointermove = (e) => { if (!from) return; yawTo = clamp(from[1] + (e.clientX - from[0]) * 0.006, -1.45, 1.45); d.wake(); }; pad.onpointerup = pad.onpointercancel = () => (from = null);

      // ---------- 擺好 ----------
      let laid = null, done = "";
      const lay = () => {
        if (laid === yaw) return; laid = yaw;
        for (const G of things) { const { e, n, s } = G.userData, p = spot(e, n), out = Math.abs(turn(e, n)[0]) * RX > 296 || turn(e, n)[1] < -1.32; G.visible = !out; G.position.set(p.x, 0, clamp(p.z, d.hz + 14, 398)); const y = Math.sin(yaw) * 0.6; G.scale.set(s, s, s * 0.62); G.rotation.y = G === school ? -y * 0.5 : 0; }
        TU.forEach(([e, n, s, a], i) => { const [x, y] = turn(e, n), X = CX + x * RX, Y = CY - y * RY; if (X < 6 || X > 634 || Y < d.hz + 8 || Y > 396) return tuft.hide(i); const p = d.flat(X, Y, 0); tuft.put(i, p[0], 3 * s, p[1], s, 0, 0, a); }); tuft.done();
        let c = 0; for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU, l = i % 18 === 0 ? 0.075 : i % 6 === 0 ? 0.05 : 0.026, p = spot(Math.cos(a) * (0.845 - l / 2), Math.sin(a) * (0.845 - l / 2)), q = spot(Math.cos(a) * 0.845, Math.sin(a) * 0.845), w = Math.atan2(q.x - p.x, q.z - p.z); marks.put(c++, p.x, 1.2, p.z, [i % 6 ? 0.8 : 1.6, 1, Math.hypot(q.x - p.x, q.z - p.z) * 2], 0, w, 0); }
        for (let j = 1; j <= 3; j++) for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU, a2 = ((i + 0.5) / 90) * TAU, p = spot(Math.cos(a) * POLE * j, Math.sin(a) * POLE * j), q = spot(Math.cos(a2) * POLE * j, Math.sin(a2) * POLE * j); marks.put(c++, (p.x + q.x) / 2, 1.2, (p.z + q.z) / 2, [0.8, 0.6, Math.hypot(q.x - p.x, q.z - p.z)], 0, Math.atan2(q.x - p.x, q.z - p.z), 0); } while (c < marks.n) marks.hide(c++); marks.done();
        words.forEach((m, i) => { const a = (i / 4) * TAU, p = spot(Math.cos(a) * 1.2, Math.sin(a) * 1.2); m.position.set(clamp(p.x, d.E.x - 340, d.E.x + 380), 0, Math.min(394, p.z)); });
        paths.forEach((q, i) => { if (tubes[i]) k.free(tubes[i]); const on = i === season; tubes[i] = k.tube(q.map((s) => spot(s.e, s.n, Math.max(0.004, s.z))), on ? 2.9 : 1.15, on ? lineM[i].clone() : thin.clone(), { seg: 96, side: 10, tight: 0.5 }); tubes[i].castShadow = false; });
        flags.forEach(flagAt);
      };
      const pose = (t) => {
        lay();
        const s = sun(dec, hour), p = spot(s.e, s.n, s.z), up = s.z, m = Math.hypot(s.e, s.n) || 1e-6, [a, b] = turn(s.e, s.n);
        ball.position.copy(p); ball.scale.set(1, 0.98, 0.5); ball.visible = up > -0.07; hl.forEach((o, i) => { o.position.set(p.x, p.y, p.z + 8 + i); o.visible = up > -0.05; o.material.opacity = clamp((up + 0.06) * 9); });
        back.uniforms.h.value = up; back.uniforms.x.value = (CX + a * RX) / 640; back.uniforms.t.value = t;
        // 光：太陽的方向；快下山的時候變橘、變弱，晚上換成月光
        const low = clamp(1 - up / 0.42), dark = clamp(-up / 0.12 + 0.35, 0, 1); night = up > 0.03 ? 0 : dark;
        const dir = up > 0.03 ? V(a * RX, up * RZ, -b * RY * 1.9) : V(-0.5, 0.8, 0.4);
        const c1 = up > 0.03 ? [1, mix(1, 0.62, low * low), mix(1, 0.34, low * low)] : [0.2, 0.3, 0.52], f1 = up > 0.03 ? mix(1, 0.8, low * low) : 0.8, rest = up > 0.03 ? mix(1, 0.72, low * low) : 0.46;
        d.tone([c1[0] * f1, c1[1] * f1, c1[2] * f1], [rest, rest * mix(1, 0.95, low), rest * mix(1.02, 1.12, dark)]);
        sunlight(d, k, dir, { soft: 0.03, max: 2.1 });
        lit.color.set("#ffd98a").multiplyScalar(up > 0.03 ? 0 : 1.25); panes.forEach((o, i) => i % 2 === 0 && (o.visible = up <= 0.03));
        lineM.forEach((_, i) => tubes[i] && tubes[i].material.emissive && i === season && (tubes[i].material.emissiveIntensity = 0.32 + 0.5 * night));
        // 影子的尖端和那一道光
        const l = up > 0.02 ? POLE / Math.tan(Math.asin(Math.min(1, up))) : 9, on = up > 0.02 && l < 1.14, tip = spot((-s.e / m) * l, (-s.n / m) * l), head = spot(0, 0, POLE); tipM.visible = ray.visible = dark0.visible = on; if (on) { const v = tip.clone().sub(spot(0, 0)); dark0.scale.set(6.4, Math.max(1, v.length()), 1); dark0.position.copy(spot(0, 0)).add(tip).multiplyScalar(0.5).setY(1.7); dark0.rotation.set(-Math.PI / 2, 0, Math.atan2(-v.x, -v.z), "XYZ"); tipM.position.set(tip.x, 2.4, tip.z); tipM.scale.setScalar(1 + 0.14 * Math.sin(t * 3.4)); span(ray, p, V(tip.x, 1.5, tip.z)); } void head;
        let j = 0; for (let h = 5; h <= 19; h++) { const q = sun(dec, h); if (q.z < 0.01) { beads.hide(j++); continue; } beads.at(j++, spot(q.e, q.n, q.z), [h % 3 ? 3 : 4.6, h % 3 ? 3 : 4.6, h % 3 ? 2.2 : 3.2]); } while (j < 24) beads.hide(j++); beads.done();
        tags.forEach((o) => { const q = sun(dec, o.userData.h); o.visible = q.z > 0.02 && Math.abs(hour - o.userData.h) > 0.9; const w = spot(q.e * 1.075, q.n * 1.075, q.z * 1.075 + 0.01); o.position.set(w.x, w.y, w.z + 4); });
        hands[0].rotation.z = -(hour / 12) * TAU; hands[1].rotation.z = -(hour % 1) * TAU; hands.forEach((h, i) => { const L = i ? 2.4 : 1.8; h.position.set(Math.sin(-h.rotation.z) * L, 38 + Math.cos(h.rotation.z) * L, 12.8 + i * 0.4); });
        clouds.forEach((c) => { const x = ((c.userData.x + t * c.userData.v + 60) % 760) - 60, e = clamp(Math.min(x - 30, 612 - x) / 26), w = P(clamp(x, 0, 640), c.userData.y, d.hz + 9); c.position.copy(w); c.scale.setScalar(Math.max(0.001, e)); });
        cloudM.color.setRGB(...(up > 0.03 ? [1, mix(1, 0.72, low * low), mix(1, 0.56, low * low)] : [0.25, 0.3, 0.42]));
        flags.forEach((F) => { F.G.scale.y = F.u < 1 ? 1 - Math.pow(1 - F.u, 3) + Math.sin(F.u * Math.PI) * 0.18 : 1; F.f.rotation.y = Math.sin(t * 2.6 + F.e * 9) * 0.28; });
        place();
      };
      const bam = spot(0, 0); bamboo.position.set(bam.x, 0, bam.z); bamboo.scale.set(1, 0.985, 0.7); void sky;
      return {
        update(s) { const i = Math.max(0, s.seg[0]), v = s.range[0]; if (i !== season) (season = i), (laid = null); if (!auto && !held) d.aimHour = v; else d.aimHour = null; if (s.still || calm) { if (d.aimHour !== null) hour = v; dec = DEC[season]; yaw = yawTo; pose(1); } },
        play(t, dt) {
          const time = tick(dt), h0 = hour, y0 = yaw, c0 = dec;
          if (auto) { hour += dt * 1.55; if (hour >= 19) (hour = 19), stop(); else push(hour); }
          else if (!held && d.aimHour !== null && d.aimHour !== undefined) { hour += (d.aimHour - hour) * Math.min(1, dt * 9); if (Math.abs(d.aimHour - hour) < 0.004) hour = d.aimHour; }
          dec += (DEC[season] - dec) * Math.min(1, dt * 6); if (Math.abs(DEC[season] - dec) < 0.02) dec = DEC[season];
          yaw += (yawTo - yaw) * Math.min(1, dt * 10); if (Math.abs(yawTo - yaw) < 0.001) yaw = yawTo;
          const grow = flags.some((F) => F.u < 1); flags.forEach((F) => (F.u = Math.min(1, F.u + dt / 0.5)));
          void h0; void y0; void c0;
          // 選了「減少動態」：只有真的變了才重畫
          const now = [hour.toFixed(3), dec.toFixed(2), yaw.toFixed(3), flags.length].join();
          if (calm && now === done && !grow && !auto) return false;
          done = now; pose(time);
          return !calm || auto || grow || hour !== h0 || dec !== c0 || yaw !== y0;
        },
        rise() { if (calm) return; hour = 5; },
        still() { if (d.aimHour !== null && d.aimHour !== undefined) hour = d.aimHour; dec = DEC[season]; yaw = yawTo; flags.forEach((F) => (F.u = 1)); pose(2); },
        dispose() { if (row) row.remove(); grip.remove(); pad.remove(); k.dispose(); },
      };
    },
  };
})(window);
(function (g) {
  "use strict";
  const Q = g.LS && g.LS.UnitShowTools;
  if (!Q) return;
  const { SHOW, kit, clock, dice, calm, INK, RED, SUN, LEAF, SKY, rad, mix, clamp, ease, soil, beams } = Q;
  const TAU = Math.PI * 2;

  // 一片有弧度的花瓣：w 半寬、l 長、bow 往前拱多少。UV 的 v 從花心到花瓣的尖端
  const petalGeo = (T, w, l, bow, dip = 0.06, nx = 14, ny = 18) => {
    const G = new T.PlaneGeometry(1, 1, nx, ny), p = G.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2, v = p.getY(i) + 0.5, s = Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(v, 0.72) * 0.86 + 0.02)), 0.75), end = 1 - dip * Math.pow(1 - Math.abs(u), 2) * Math.pow(v, 6) - 0.13 * u * u * Math.pow(v, 3);
      p.setXYZ(i, u * w * s, v * l * end, bow * (Math.sin(v * Math.PI * 0.92) * 0.9 + (1 - Math.cos(u * 1.5)) * (0.2 - v * 0.9)) + Math.sin(u * 5 + v * 3) * bow * 0.07);
    }
    G.computeVertexNormals();
    return G;
  };
  Q.petalGeo = petalGeo;
  // 一片葉子：w 半寬、l 長、fold 兩邊往前翹多少
  Q.leafy = (T, w, l, fold = 0.5, droop = 0.5, nx = 16, ny = 34) => { const G = new T.PlaneGeometry(1, 1, nx, ny), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5, s = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.78)), 0.9), wave = Math.sin(v * 17 + u * 2) * Math.abs(u) * w * 0.045; p.setXYZ(i, u * w * s, v * l + Math.abs(u) * s * w * 0.2, fold * Math.abs(u) * s * w * 0.2 + wave - droop * v * v * l * 0.1 + Math.sin(v * Math.PI) * l * 0.034); } G.computeVertexNormals(); return G; };

  // 花把有顏色的水喝上去：花瓣上的細紋一點一點染開
  SHOW.xylem = {
    floor: "rgb(180,132,84)",
    piece(e, s, it) { const f = it.s.s.fill, G = e.closest("g"), t = (G && G.parentNode && G.parentNode.getAttribute && G.parentNode.getAttribute("transform")) || "", b = it.b; if (/translate\(220 112\)/.test(t + ((G && G.getAttribute("transform")) || ""))) return { skip: true }; if (b[0] > 145 && b[2] < 296 && b[1] > 225 && b[3] < 392) return { skip: true }; if (it.s.s.dash) return { on: "wall" }; if (it.b[0] > 195 && it.b[2] < 245 && it.b[3] > 360) return { skip: true }; if (f === "rgb(79, 138, 74)" || (it.b[0] > 220 && it.b[2] < 360 && it.b[1] > 150 && it.b[3] < 225 && it.op === 1)) return { key: "leaf", at: 402 }; return null; },
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, at = 398, svg = () => d.o.svg(), tick = clock();
      const cup = k.group(), H = P(220, 232, at).y - P(220, 384, at).y, wall = k.mesh(k.fit(new T.CylinderGeometry(70, 55, H, 56, 1, true)), k.glass({ op: 0.22 }), { to: cup, cast: false, order: 7 }), rim = k.mesh(new T.TorusGeometry(70, 2.6, 10, 64), k.skin({ color: "#e6f3f6", roughness: 0.1 }, 0), { to: cup }), base = k.mesh(new T.CylinderGeometry(55, 55, 5, 56), k.skin({ color: "#d6e6ea", roughness: 0.15 }, 0), { to: cup });
      wall.material.side = T.DoubleSide; wall.position.y = H / 2; rim.position.y = H; rim.rotation.x = Math.PI / 2; base.position.y = 2.5; k.stand(cup, 220, 384, at, [1, 1, 0.42]);
      const wetM = k.skin({ color: "#e4483b", roughness: 0.12, transparent: true, opacity: 0.8 }, 0), wet = k.mesh(new T.CylinderGeometry(1, 1, 1, 56), wetM, { to: cup, cast: false, order: 5 }), topM = k.skin({ color: "#e4483b", roughness: 0.05 }, 0), top = k.mesh(new T.CircleGeometry(1, 56), topM, { to: cup, cast: false, order: 6 }); top.rotation.x = -Math.PI / 2;
      // 莖：外面一層綠色，前面切開看得到三條水管
      const y0 = 376, y1 = 118, A = P(220, y0, at), B = P(220, y1, at), stem = k.mesh(new T.CylinderGeometry(10, 11, 1, 24), k.skin({ color: "#8fbd6b", roughness: 0.6 }, 0.8)), len = A.distanceTo(B); stem.scale.set(1, len, 0.5); stem.position.copy(A).add(B).multiplyScalar(0.5); stem.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize());
      const pipes = [-5.4, 0, 5.4].map((x) => { const a = P(220 + x, y0 - 4, at + 5.5), b = P(220 + x, y1 + 8, at + 5.5); return { x, back: k.tube([a, b], 1.9, k.skin({ color: "#eef6df" }), { straight: true, seg: 1, side: 10 }), ink: k.mesh(new T.CylinderGeometry(2.1, 2.1, 1, 10), wetM.clone()), a, b }; }); pipes.forEach((q) => { q.ink.material.transparent = false; q.ink.material.emissiveIntensity = 0.25; });
      // 花瓣：一張共用的圖，水走到哪裡就染到哪裡
      const cv = document.createElement("canvas"); cv.width = 256; cv.height = 512; const x = cv.getContext("2d"), tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
      const petalM = k.skin({ map: tex, side: T.DoubleSide, roughness: 0.7 }, 0.5), head = k.group(), c0 = P(220, 112, at + 10), list = [];
      const big = petalGeo(T, 25, 96, 13), mid = petalGeo(T, 20, 64, 15); [[big, 8, 0, 0], [mid, 6, 22, 9]].forEach(([geo, n, off, z]) => { for (let i = 0; i < n; i++) { const m = k.mesh(geo, petalM, { to: head }); m.rotation.set(0, 0, -rad(off + (360 / n) * i)); m.position.z = z + (i % 2) * 1.6; m.userData = { r: m.rotation.z, o: i * 1.7 + off, z: m.position.z }; list.push(m); } }); const heart = k.mesh(new T.SphereGeometry(15, 28, 20), k.skin({ color: "#f2b92e", roughness: 0.8 }, 2), { to: head }); heart.scale.z = 0.6; heart.position.z = 15;
      const seeds = k.swarm(new T.SphereGeometry(1.7, 8, 6), k.skin({ color: "#c98a1c" }), 60, { to: head }); for (let i = 0; i < 60; i++) { const a = i * 2.39996, q = 14 * Math.sqrt(i / 60); seeds.put(i, Math.cos(a) * q, Math.sin(a) * q, 15 + Math.sqrt(Math.max(0, 196 - q * q)) * 0.62); } seeds.done(); head.position.copy(c0); head.scale.set(1, 0.95, 0.7);
      const paint = (col, dye) => {
        const w = 256, h = 512, c = new T.Color(col).convertLinearToSRGB(), rgb = `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "#fffdf8"; x.fillRect(0, 0, w, h);
        const q = x.createLinearGradient(0, h, 0, 0); q.addColorStop(0, "rgba(190,214,140,.55)"); q.addColorStop(0.22, "rgba(190,214,140,0)"); x.fillStyle = q; x.fillRect(0, 0, w, h);
        if (dye > 0) { const e = x.createLinearGradient(0, h, 0, 0), t = clamp(dye * 1.25); e.addColorStop(0, `rgba(${rgb},${0.5 * dye})`); e.addColorStop(clamp(t * 0.98 + 0.01), `rgba(${rgb},${0.34 * dye})`); e.addColorStop(clamp(t + 0.02), `rgba(${rgb},${t >= 1 ? 0.55 * dye : 0})`); x.fillStyle = e; x.fillRect(0, 0, w, h); x.lineCap = "round"; const r = dice(4); for (let i = -5; i <= 5; i++) { const L = h * dye * (0.92 - Math.abs(i) * 0.035); x.strokeStyle = `rgba(${rgb},${0.85 - Math.abs(i) * 0.05})`; x.lineWidth = 4.4 - Math.abs(i) * 0.4; x.beginPath(); x.moveTo(w / 2 + i * 3, h); x.bezierCurveTo(w / 2 + i * 14, h - L * 0.35, w / 2 + i * 22, h - L * 0.7, w / 2 + i * 20, h - L); x.stroke(); x.lineWidth = 1.6; for (let j = 1; j < 7; j++) { const v = j / 7; if (v > dye) break; const px = w / 2 + i * (3 + v * 19), py = h - h * v * 0.9; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 40, py - 20 - r() * 26); x.stroke(); } } }
        else { x.strokeStyle = "rgba(120,140,110,.22)"; x.lineWidth = 2; for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(w / 2 + i * 3, h); x.bezierCurveTo(w / 2 + i * 14, h * 0.65, w / 2 + i * 22, h * 0.3, w / 2 + i * 20, 20); x.stroke(); } }
        tex.needsUpdate = true;
      };
      let hour = 0, to = 0, key = "", col = "#e4483b";
      const pose = (t) => {
        const up = Math.min(1, hour / 8), dye = clamp((hour - 8) / 14), low = 250 + hour * 1.5, L = P(220, low, at).y - P(220, 384, at).y, sig = col + dye.toFixed(2);
        if (key !== sig) (key = sig), paint(col, dye);
        const r = mix(55, 70, L / H) - 2; wet.geometry.dispose(); wet.geometry = new T.CylinderGeometry(r, 53, L - 5, 56, 1, true); wet.position.y = 5 + (L - 5) / 2; top.scale.setScalar(r); top.position.y = L; wetM.color.set(col); topM.color.set(col);
        pipes.forEach((q) => { const e = q.a.clone().lerp(q.b, Math.max(0.001, up)), v = e.clone().sub(q.a), l = v.length(); q.ink.visible = up > 0.01; q.ink.scale.y = l; q.ink.position.copy(q.a).add(e).multiplyScalar(0.5); q.ink.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); q.ink.material.color.set(col); q.ink.material.emissive.set(col); });
        list.forEach((m) => { m.rotation.x = Math.sin(t * 0.9 + m.userData.o) * 0.045; m.rotation.z = m.userData.r + Math.sin(t * 0.7 + m.userData.o) * 0.012; }); head.rotation.z = Math.sin(t * 0.6) * 0.02;
      };
      return { update(s) { to = s.range[0]; col = s.seg[0] === 1 ? "#3f86c4" : "#e4483b"; if (s.still || calm) (hour = to), pose(1); void svg; }, play(t, dt) { hour += (to - hour) * Math.min(1, dt * 9); if (Math.abs(to - hour) < 0.01) hour = to; pose(tick(dt)); return !calm; }, still() { hour = to; pose(1); }, dispose() { tex.dispose(); k.dispose(); } };
    },
  };

  // 桃花到桃子：花瓣有弧度，掉下來的時候會飄
  SHOW.bloom = {
    low: 0.93, floor: "rgb(196,214,170)",
    piece(e, s, it) { const f = it.s.s.fill, st = it.s.s.stroke; if (f === "rgb(246, 184, 198)" || st === "rgb(229, 138, 160)") return { skip: true }; if (it.s.t === "text") return { on: "wall" }; const G = e.closest("g"); if (it.op < 1 && G && G.getAttribute("opacity")) return it.op < 0.06 ? { skip: true } : { piece: 1 }; if (it.line && it.sw > 15) return { solo: true, at: 378, key: "branch", side: "#6f4a2c" }; const M = e.closest("g[transform]"); return { at: M && !/rotate/.test(M.getAttribute("transform")) ? 426 : 394, key: G || undefined }; },
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, at = 384, tick = clock(), geo = petalGeo(T, 47, 160, 30, 0.07), n = geo.attributes.position.count, uv = geo.attributes.uv, C = new Float32Array(n * 3), a = new T.Color("#e88aa6"), b = new T.Color("#fbd3dc"), c = new T.Color("#fff0f3"), q = new T.Color();
      for (let i = 0; i < n; i++) { const v = uv.getY(i), u = Math.abs(uv.getX(i) - 0.5) * 2; q.copy(a).lerp(b, ease(clamp(v * 1.5))).lerp(c, ease(clamp((v - 0.5) * 1.5)) * 0.7).lerp(a, 0.42 * Math.pow(u, 7)); if (u < 0.05 || (v > 0.1 && Math.abs(((u * 4 + v * 0.7) % 1) - 0.5) < 0.05)) q.lerp(a, 0.35 * (1 - v)); C.set([q.r, q.g, q.b], i * 3); }
      geo.setAttribute("color", new T.BufferAttribute(C, 3));
      const M = k.skin({ color: "#ffffff", vertexColors: true, side: T.DoubleSide, roughness: 0.65 }, 0.5), P0 = Array.from({ length: 5 }, () => k.mesh(geo, M)), base = P(320, 252, at), dust = k.swarm(new T.SphereGeometry(1.6, 8, 6), k.skin({ color: "#ffd24a", emissive: "#c98a00", emissiveIntensity: 0.4 }, 0), 40, { cast: false }), r = dice(6), U = Array.from({ length: 40 }, () => [r(), r(), r(), r()]); let v = 0, to = 0;
      const pose = (t) => {
        const L = [...d.o.svg().querySelectorAll("g[transform]")].filter((e) => { const p = e.firstElementChild; return p && p.getAttribute("fill") === "#f6b8c6"; }), s = (x, y) => clamp((v - x) / (y - x)), drop = s(38, 58);
        P0.forEach((m, i) => {
          const e = L[i]; m.visible = Boolean(e); if (!e) return; const o = Number(e.getAttribute("opacity") || 1), T0 = (/translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)/.exec(e.getAttribute("transform")) || [0, 0, 0, 0]).map(Number), ang = rad(T0[3]), land = clamp((drop - 0.72) / 0.28);
          m.visible = o > 0.03; const w = P(clamp(320 + T0[1] * 1.15, 30, 610), clamp(252 + T0[2] * 0.72, 0, 384), at + [-14, -5, -8, 7, 3][i] + drop * 6); m.position.set(w.x, Math.max(3, w.y), w.z); m.rotation.set(-0.12 + Math.sin(t * 0.8 + i) * 0.03 - 1.2 * land + Math.sin(drop * 9 + i) * 0.8 * drop * (1 - land), Math.sin(drop * 11 + i * 2) * 0.9 * drop * (1 - land), -ang); const z = (1 - 0.25 * drop) * Math.min(1, o * 1.6); m.scale.set(z, z * 0.96, z * 0.7);
        }); void base;
        const pol = s(14, 34) * (1 - s(34, 42)); for (let i = 0; i < 40; i++) { if (pol <= 0.02) { dust.hide(i); continue; } const e = U[i], w = (e[0] + t * 0.35) % 1; dust.at(i, P(336 + (e[1] - 0.5) * 60 - w * 16, 112 + w * 34 + e[2] * 10, at + 24 + e[3] * 8), 0.6 + e[2] * 0.8 * Math.sin(w * Math.PI) * pol); } dust.done();
      };
      return { update(s) { to = v = s.range[0]; if (s.still || calm) pose(1); }, play(t, dt) { v = to; pose(tick(dt)); return !calm; }, still() { v = to; pose(1); }, dispose: k.dispose };
    },
  };

  // 點桌上的東西，就等於按下面那一排的第幾個按鈕：list 是 [左, 上, 寬, 高, 第幾個]，圖上的位置
  Q.hots = (d, list) => {
    const fig = d.o.figure, host = d.o.host, seg = () => fig.querySelectorAll(".sc-seg button"), on = [];
    if (!fig || !fig.querySelector(".sc-seg")) return { place() {}, dispose() {} };
    for (const [x, y, w, h, i] of list) { const e = document.createElement("i"); e.className = "ub-hot"; e.onclick = () => { const b = typeof i === "function" ? i() : seg()[i]; if (b) b.click(); }; host.append(e); on.push({ e, x, y, w, h }); }
    let key = "";
    return { place() { if (!d.rect) return; const k = (d.canvas.clientWidth || 1) / (d.rect[2] - d.rect[0]), q = k.toFixed(3) + d.rect; if (q === key) return; key = q; for (const { e, x, y, w, h } of on) Object.assign(e.style, { left: (x - d.rect[0]) * k + "px", top: (y - d.rect[1]) * k + "px", width: w * k + "px", height: h * k + "px" }); }, dispose() { on.forEach(({ e }) => e.remove()); } };
  };

  // 圖下面多一行提示（只有立體有）
  Q.tip = (d, text) => { const e = document.createElement("div"); e.className = "ub-more ub-tip"; e.innerHTML = "<small></small>"; e.firstChild.textContent = text; if (d.o.figure) d.o.figure.append(e); return e; };

  // 植物的身體：一株還沒上色的紙黏土小番茄，選到哪裡，哪裡就有顏色，也看得到它在做什麼
  SHOW.plant = {
    ground: 300, block: 74, top: "#8a6038", floor: "rgb(150,104,62)", paper: "rgb(232,238,236)", tall: 1.06, piece: () => ({ skip: true }),
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, at = d.R.y + d.R.h, tick = clock(), r = dice(31), CLAY = new T.Color("#ece5d8"), part = Array.from({ length: 5 }, () => ({ v: 0, m: [], G: k.group() })), S = soil(k, d, (x, y) => Math.abs(x - 320) < 100, (x, z) => Math.abs(x - 320) < 14 && z > at - 30, 8);
      const mat = (i, color, o = {}, rough = 0.6) => { const m = k.skin({ color, ...o }, rough); part[i].m.push([m, m.color.clone(), m.emissive ? new T.Color(color) : null]); return m; };
      const line = (pts, z = 0) => new T.CatmullRomCurve3(pts.map(([x, y, dz = 0]) => P(x, y, at + z + dz)), false, "catmullrom", 0.5);
      // 越往後越細的管子
      const taper = (c, a, b, m, to, seg = 48, flat = 0.8) => { const G = new T.TubeGeometry(c, seg, 1, 12), p = G.attributes.position, o = V(0, 0, 0); for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const w = mix(a, b, Math.pow(i / seg, 0.8)); for (let j = 0; j <= 12; j++) { const n = i * 13 + j; p.setXYZ(n, o.x + (p.getX(n) - o.x) * w, o.y + (p.getY(n) - o.y) * w, o.z + (p.getZ(n) - o.z) * w * flat); } } G.computeVertexNormals(); return k.mesh(G, m, { to }); };

      // 根：主根、側根，和很細很細的根毛
      const rootM = mat(4, "#efc070", { roughness: 0.7 }), rootsAt = [[[320, 300], [320, 340], [322, 372], [319, 406]], [[320, 322], [292, 332], [266, 352], [246, 388]], [[320, 332], [350, 344], [376, 364], [398, 392]], [[320, 350], [304, 360], [292, 376], [286, 402]], [[320, 312], [346, 316], [372, 326], [398, 344]], [[320, 308], [290, 312], [262, 320], [234, 338]], [[321, 366], [334, 376], [344, 390], [350, 408]]], roots = rootsAt.map((q) => line(q, 3));
      roots.forEach((c, i) => taper(c, i ? 4.2 : 7, i ? 0.9 : 1.6, rootM, part[4].G, 40));
      const hair = k.swarm(new T.CylinderGeometry(0.22, 0.6, 1, 5), rootM, 190, { to: part[4].G }), up = V(0, 1, 0), q4 = new T.Quaternion(), m4 = new T.Matrix4(); for (let i = 0; i < 190; i++) { const c = roots[i % roots.length], u = 0.25 + r() * 0.74, a = c.getPointAt(u), t = c.getTangentAt(u), s = r() < 0.5 ? -1 : 1, n = V(-t.y * s, t.x * s, 0).addScaledVector(t, 0.5 + r() * 0.5).normalize(), l = 5 + r() * 9 * (1.2 - u * 0.5); q4.setFromUnitVectors(up, n); m4.compose(a.clone().addScaledVector(n, l / 2), q4, V(1, l, 1)); hair.m.setMatrixAt(i, m4); } hair.done();
      // 莖
      const stemM = mat(3, "#5f9a4d"), stemC = line([[320, 304], [321, 250], [319, 180], [320, 104]], -3), armC = line([[320, 205], [352, 198], [392, 158], [414, 122], [428, 106]], -3); taper(stemC, 8.6, 5.4, stemM, part[3].G, 60, 0.9); taper(armC, 5, 2.6, stemM, part[3].G, 40, 0.9);
      // 葉：葉脈畫在圖上，葉子自己有弧度
      const cv = document.createElement("canvas"); cv.width = 256; cv.height = 512; const x = cv.getContext("2d"), tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; { x.fillStyle = "#fff"; x.fillRect(0, 0, 256, 512); const g0 = x.createLinearGradient(0, 512, 0, 0); g0.addColorStop(0, "rgba(120,140,100,.42)"); g0.addColorStop(0.5, "rgba(255,255,255,0)"); x.fillStyle = g0; x.fillRect(0, 0, 256, 512); x.strokeStyle = "rgba(255,255,220,1)"; x.lineCap = "round"; for (const [w, c] of [[9, "rgba(70,96,52,.34)"], [4.5, "rgba(255,255,232,.95)"]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(128, 512); x.lineTo(128, 20); x.stroke(); for (let i = 1; i < 9; i++) for (const s of [-1, 1]) { x.lineWidth = w * 0.52; x.beginPath(); const y = 500 - i * 52; x.moveTo(128, y); x.quadraticCurveTo(128 + s * 60, y - 14, 128 + s * 118, y - 66); x.stroke(); } } tex.needsUpdate = true; }
      const leafGeo = (w, l, fold, droop) => Q.leafy(T, w, l, fold, droop);
      const leafM = mat(2, "#6fae55", { map: tex, side: T.DoubleSide, roughness: 0.55 }, 0.4), leaves = [[319, 262, 80, 152, 33, 1.0], [321, 228, -76, 138, 31, 1.0], [320, 178, 60, 78, 19, 0.8]].map(([px, py, a, l, w, f], i) => { const G = k.group(part[2].G), m = k.mesh(leafGeo(w, l, f, 0.5), leafM, { to: G }), c = new T.CylinderGeometry(1.5, 2.4, 16, 10); m.position.y = 10; const n = k.mesh(c, leafM, { to: G }); n.position.y = 6; G.position.copy(P(px, py, at + 1)); G.rotation.z = rad(a); G.userData = { a: rad(a), o: i * 2.1 }; return G; });
      // 花：花瓣會從花苞慢慢打開
      const petal = mat(0, "#f0908f", { side: T.DoubleSide, roughness: 0.65 }, 0.5), head = k.group(part[0].G), geo = petalGeo(T, 23, 53, 10), petals = Array.from({ length: 5 }, (_, i) => { const H = k.group(head), m = k.mesh(geo, petal, { to: H }); H.rotation.z = (-i / 5) * TAU; m.position.set(0, 4, 5 + (i % 2) * 2); return m; }), heartM = mat(0, "#f2b92e", { roughness: 0.8 }, 2), heart = k.mesh(new T.SphereGeometry(15, 28, 20), heartM, { to: head }), dots = k.swarm(new T.SphereGeometry(1.9, 8, 6), mat(0, "#c98a1c"), 60, { to: head }); heart.scale.z = 0.6; heart.position.z = 13; for (let i = 0; i < 60; i++) { const a = i * 2.39996, q = 14 * Math.sqrt(i / 60); dots.put(i, Math.cos(a) * q, Math.sin(a) * q, 13 + Math.sqrt(Math.max(0, 196 - q * q)) * 0.62); } dots.done(); head.position.copy(P(320, 94, at + 8));
      // 果實：前面那一半可以打開，裡面有種子
      const redM = mat(1, "#dd4a35", { roughness: 0.22, side: T.DoubleSide }, 0), greenM = mat(1, "#4f8a4a"), fruit = k.group(part[1].G), R0 = 35, lobe = (G) => { const p = G.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), a = Math.atan2(Z, X), s = 1 + 0.04 * Math.cos(a * 6) * (1 - Math.abs(Y) / R0), n = Math.max(0, Y / R0 - 0.72); p.setXYZ(i, X * s, Y * 0.9 - n * 26, Z * s); } G.computeVertexNormals(); return G; };
      const cut = document.createElement("canvas"); cut.width = cut.height = 256; const c2 = cut.getContext("2d"), cutT = new T.CanvasTexture(cut); cutT.colorSpace = T.SRGBColorSpace; { const E = (X, Y, a, b, rot, f) => { c2.save(); c2.translate(X, Y); c2.rotate(rot); c2.beginPath(); c2.ellipse(0, 0, a, b, 0, 0, TAU); c2.fillStyle = f; c2.fill(); c2.restore(); }; c2.fillStyle = "#e4543f"; c2.fillRect(0, 0, 256, 256); E(128, 128, 118, 118, 0, "#ec6b52"); for (const s of [-1, 1]) { E(128 + s * 56, 134, 42, 74, s * 0.16, "#c93a28"); E(128 + s * 56, 134, 36, 67, s * 0.16, "#ef8a52"); for (let i = 0; i < 9; i++) E(128 + s * (36 + (i % 3) * 18 + r() * 5), 88 + Math.floor(i / 3) * 40 + r() * 12 + (i % 3) * 5, 6, 10, s * 0.6 + (r() - 0.5), "#fff0c4"); } E(128, 128, 15, 92, 0, "#f7b49a"); cutT.needsUpdate = true; }
      const faceM = k.skin({ map: cutT, roughness: 0.3, side: T.DoubleSide }, 0), disc = () => { const G = new T.CircleGeometry(R0 - 0.6, 48), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const Y = p.getY(i), n = Math.max(0, Y / R0 - 0.72); p.setY(i, Y * 0.9 - n * 26); } return G; };
      k.mesh(lobe(new T.SphereGeometry(R0, 48, 32, Math.PI, Math.PI)), redM, { to: fruit }); const inA = k.mesh(disc(), faceM, { to: fruit, cast: false }); inA.position.z = 0.2; const lid = k.group(fruit), half = k.group(lid); lid.position.x = R0; half.position.x = -R0; k.mesh(lobe(new T.SphereGeometry(R0, 48, 32, 0, Math.PI)), redM, { to: half }); const inB = k.mesh(disc(), faceM, { to: half, cast: false }); inB.position.z = 0.35;
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3, m = k.mesh(petalGeo(T, 5, 22, 2.4), greenM, { to: fruit }); m.position.set(0, R0 * 0.74, 0); m.rotation.set(0, 0, 0); m.rotation.order = "YXZ"; m.rotation.y = a; m.rotation.x = 1.25; } const stalk = k.mesh(new T.CylinderGeometry(2, 2.6, 14, 10), greenM, { to: fruit }); stalk.position.y = R0 * 0.74 + 5; fruit.position.copy(P(428, 138, at + 2)); fruit.scale.set(1, 0.96, 0.62);

      // 水、糖、花粉：小小的珠子沿著路走
      const wet = k.swarm(new T.SphereGeometry(1, 12, 10), k.skin({ color: "#5fb4e6", emissive: "#2b86c4", emissiveIntensity: 0.5, roughness: 0.1 }, 0), 90, { cast: false }), gold = k.swarm(new T.SphereGeometry(1, 10, 8), k.skin({ color: "#ffcf4a", emissive: "#e39a10", emissiveIntensity: 0.55, roughness: 0.3 }, 0), 90, { cast: false }), D = Array.from({ length: 90 }, () => ({ u: r(), v: 0.7 + r() * 0.6, a: r(), b: r(), c: r() })), sun = beams(k, at - 40, S.top, [[250, 312, 6, 246, 0.42, 0.62], [352, 410, 6, 214, 0.42, 0.62], [168, 220, 6, 262, 0.42, 0.55]], [1, 0.8, 0.36]);
      const runs = [line([[320, 262], [250, 246], [172, 240]], 9), line([[320, 228], [390, 214], [452, 218]], 9), armC, line([[320, 160], [320, 110]], 8)], flower = P(320, 94, at + 16);
      const tip = Q.tip(d, "也可以直接點那棵植物"), hot = Q.hots(d, [[232, 304, 170, 106, 4], [306, 190, 28, 112, 3], [160, 206, 146, 78, 2], [336, 196, 140, 74, 2], [256, 20, 128, 140, 0], [390, 96, 80, 82, 1]]);
      const o = V(0, 0, 0), ball = (q) => [q, q * 0.86, q * 0.5]; let sel = 4, first = true;
      const pose = (t) => {
        S.step(t); hot.place();
        part.forEach((q, i) => { const e = ease(q.v), glow = 0.05 + 0.05 * Math.sin(t * 3); for (const [m, c, em] of q.m) { m.color.copy(CLAY).lerp(c, e); if (em && m.emissive) m.emissive.copy(em).multiplyScalar(e * glow); } void i; });
        const v = part.map((q) => ease(q.v));
        leaves.forEach((G) => { G.rotation.z = G.userData.a + Math.sin(t * 1.1 + G.userData.o) * 0.03 + v[2] * 0.05 * Math.sin(G.userData.a); G.rotation.x = Math.sin(t * 0.9 + G.userData.o) * 0.05; });
        petals.forEach((m, i) => { m.rotation.x = mix(0.62, -0.06, v[0]) + Math.sin(t * 1.2 + i) * 0.03; }); head.rotation.z = Math.sin(t * 0.7) * 0.04; const z = mix(0.86, 1.06, v[0]); head.scale.set(z, z * 0.96, z * 0.7);
        lid.rotation.y = 2.35 * v[1]; lid.position.z = 1.5 * v[1]; inA.visible = inB.visible = v[1] > 0.01; fruit.rotation.z = Math.sin(t * 0.8) * 0.03 * (1 - v[1]);
        D.forEach((e, i) => {
          // 根吸水、莖送水
          const w = v[4] + v[3] * (1 - v[4]); if (w < 0.02 || calm) wet.hide(i); else {
            const f = (e.u + t * 0.16 * e.v) % 1, c = roots[i % roots.length], R = 1.9 * w * (0.7 + e.b * 0.6);
            if (sel === 4) { if (f < 0.4) { const g1 = f / 0.4, s = c.getPointAt(mix(0.55, 1, e.a)); o.copy(s); o.x += (e.b - 0.5) * 92 * (1 - g1); o.y += ((e.c - 0.6) * 66) * (1 - g1); o.z = at + 4; wet.at(i, o, ball(R * Math.min(1, g1 * 5))); } else { c.getPointAt(mix(0.55, 1, e.a) * (1 - (f - 0.4) / 0.6), o); o.z += 5; wet.at(i, o, ball(R * 0.9)); } }
            else { const g1 = f * 1.7; if (g1 < 1) { stemC.getPointAt(clamp(g1 * [0.21, 0.38, 0.5, 0.7][i % 4]), o); o.x += Math.sin(i * 2.4) * 3; o.z += 9; } else { runs[i % 4].getPointAt(clamp((g1 - 1) / 0.7), o); o.y += Math.sin(i * 1.7) * 3; o.z += i % 4 === 2 ? 5 : 0; } wet.at(i, o, ball(R * (f > 0.92 ? (1 - f) / 0.08 : 1))); }
          }
          // 葉子做的養分、花粉
          const y = v[2] + v[0]; if (y < 0.02 || calm || i > 60) gold.hide(i); else {
            const f = (e.u + t * 0.12 * e.v) % 1;
            if (sel === 2 || v[2] > v[0]) { runs[i % 2].getPointAt(clamp(1 - f) * mix(0.35, 1, e.a), o); o.y += Math.sin(i * 2.1) * 13 * Math.sin((1 - f) * Math.PI) * e.b; o.z += 3; gold.at(i, o, ball(2.1 * v[2] * Math.sin(Math.min(1, f * 1.6 + 0.12) * Math.PI * 0.5) * (f > 0.9 ? (1 - f) / 0.1 : 1))); }
            else { const a = e.a * TAU + t * 0.5 * (e.b - 0.3), R = 16 + f * 66; gold.put(i, flower.x + Math.cos(a) * R, flower.y + Math.sin(a) * R * 0.9 + f * 12, flower.z + 12, ball(1.6 * v[0] * Math.sin(f * Math.PI))); }
          }
        }); wet.done(); gold.done();
        sun.step(t); sun.list.forEach((e) => { e.o.visible = v[2] > 0.02; e.o.scale.y = 1; });
      };
      return {
        update(s) { sel = Math.max(0, s.seg[0]); if (first || s.still || calm) part.forEach((q, i) => (q.v = i === sel ? 1 : 0)), pose(calm ? 2 : 1); first = false; },
        rise() { part.forEach((q) => (q.v = 0)); },
        play(t, dt) { part.forEach((q, i) => { const to = i === sel ? 1 : 0; q.v += (to - q.v) * Math.min(1, dt * 5); if (Math.abs(to - q.v) < 0.004) q.v = to; }); pose(tick(dt)); return !calm; },
        still() { part.forEach((q, i) => (q.v = i === sel ? 1 : 0)); pose(2.4); },
        dispose() { hot.dispose(); tip.remove(); tex.dispose(); cutT.dispose(); k.dispose(); },
      };
    },
  };

  // 小偵探：還沒查到的貓是一個黑影子
  SHOW.detective = { piece: (e) => (e.closest("g[style]") ? { piece: 1, tint: "#5f7473", key: "cat", thick: 5 } : null) };

  // 娃娃屋：每一間都有深度，房間裡的燈是亮的
  SHOW.house = {
    piece: (e) => ({ key: e.closest(".sc-act") || e.closest(".sc-room") || undefined }),
  };
})(window);
(function (g) {
  "use strict";
  const L = g.LS, Q = L && L.UnitShowTools;
  if (!Q) return;
  const { SHOW, kit, clock, dice, calm, INK, RED, SUN, rad, mix, clamp, ease, slab } = Q, TAU = Math.PI * 2;

  // ---------- 網頁做的卡片：放在綠色的切割墊上，每一張旁邊站著一塊小立牌 ----------
  // 小立牌用 App 本來就有的圖（js/kid-pics.js）；那裡沒有的幾樣自己畫。只有「立體」會放，選「平面」完全沒有。
  const ART = {
    crayon: (c) => `<g transform="rotate(16 16 16)"><path d="M10.5 11h11v18a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z" fill="${c}"/><path d="M12.3 11L15 3.4q1-1.5 2 0L19.7 11z" fill="${c}"/><path d="M10.5 14.5h11v11h-11z" fill="#fffaf0" fill-opacity=".9"/><path d="M12 18.4q2-2.4 4 0t4 0M12 22q2-2.4 4 0t4 0" fill="none" stroke="${c === "#fffefa" ? "#b9b3a2" : c}" stroke-width="1.5"/></g>`,
    canoe: () => `<path d="M0 15q16 9 32 0-1.4 10.4-8 11.4H8Q1.4 25.4 0 15z" fill="#a9653a"/><path d="M4.4 21q11.6 5.4 23.2 0" fill="none" stroke="#6f4022" stroke-width="1.5"/><path d="M23.4 1.5L11.6 21" stroke="#e0b57c" stroke-width="2.2"/><path d="M24.4 0l3.4 1.8-2.6 5.4-3.6-2.2z" fill="#e0b57c"/><path d="M1 30q4-3 7.5 0t7.5 0 7.5 0 7.5 0" fill="none" stroke="#3f86c4" stroke-width="2"/>`,
    eagle: () => `<path d="M16 9C11.5 9.6 5 5.6.6 7.6c.8 8 7 12.4 12.2 12.6L10.4 30h11.2l-2.4-9.8c5.200-.2 11.400-4.6 12.200-12.600C27 5.600 20.500 9.600 16 9z" fill="#7d5130"/><path d="M4 10.4q3.600 5.600 8.200 6.600M28 10.4q-3.600 5.600-8.200 6.600" fill="none" stroke="#5a371e" stroke-width="1.500"/><path d="M11.600 25.200h8.800L21.600 30H10.400z" fill="#fffaf0"/><circle cx="16" cy="8.400" r="5.200" fill="#fffaf0"/><path d="M14.200 9.200h3.600L16 13.600z" fill="#f2b21f"/><circle cx="13.900" cy="7.600" r="1" fill="#10302c"/><circle cx="18.100" cy="7.600" r="1" fill="#10302c"/>`,
    popsicle: () => `<path d="M14.200 23h3.600v7.400a1.800 1.800 0 0 1-3.600 0z" fill="#e3b77e"/><path d="M8 8.600a8 8 0 0 1 16 0V22a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" fill="#f07f8f"/><path d="M8 13.500q4 3.500 8 0t8 0V8.600a8 8 0 0 0-16 0z" fill="#fff1c9"/><path d="M12 8v3M12 17.500v3" stroke="#fff" stroke-width="1.800"/>`,
    rings: () => `<path d="M3 26h26v4.600H3z" fill="#a9653a"/><path d="M14.600 3h2.800v23h-2.800z" fill="#e3b77e"/><ellipse cx="16" cy="23.600" rx="10.500" ry="3.200" fill="#d2522e"/><ellipse cx="16" cy="18.400" rx="8.800" ry="2.900" fill="#f5c84c"/><ellipse cx="16" cy="13.600" rx="7.200" ry="2.600" fill="#3f86c4"/>`,
    capsule: () => `<path d="M3 16a13 13 0 0 0 26 0z" fill="#d2522e"/><path d="M3 16a13 13 0 0 1 26 0z" fill="#e3f3f8"/><path d="M16 7.400l1.700 3.500 3.800.5-2.800 2.700.4 1.900h-6.200l.4-1.900-2.800-2.700 3.800-.5z" fill="#f5c84c"/><path d="M2.600 14.800h26.800v2.600H2.600z" fill="#fffaf0"/>`,
    bottle: () => `<path d="M12 1.500h8v4h-8z" fill="#f5c84c"/><path d="M10 6.500q0-1 1-1h10q1 0 1 1v3q2 1.500 2 4V28a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V13.500q0-2.500 2-4z" fill="#5aa7cf"/><path d="M8 16.500h16v8H8z" fill="#fffaf0"/><path d="M16 17.600q3 3.600 0 5.600-3-2 0-5.600z" fill="#3f86c4"/>`,
    stump: () => `<path d="M6 13q-1 9-4.500 15.500Q8 26.500 10 30.500q3.500-4 6-.500 3-3.500 6 .500 2-4 8.500-2Q27 22 26 13z" fill="#93623b"/><path d="M10 17v7M16 18v8M21.500 17v6" fill="none" stroke="#6b4325" stroke-width="1.600"/><ellipse cx="16" cy="12" rx="10.500" ry="4.600" fill="#e6c08c"/><ellipse cx="16" cy="12" rx="6" ry="2.500" fill="none" stroke="#b98754" stroke-width="1.300"/><ellipse cx="16" cy="12" rx="2.200" ry=".900" fill="#b98754"/>`,
    tower: () => `<path d="M4 30h24v2H4z" fill="#b9b3a2"/><path d="M8 22h16v8H8zM9.500 13h13v6h-13zM11 5h10v5H11z" fill="#c8563a"/><path d="M3.500 22.500Q8 21.500 9 18.500h14q1 3 5.500 4zM5.500 13.500Q9.500 12.500 10.500 9.700h11q1 2.800 5 3.800zM8 5.500Q13 4 16-1q3 5 8 6.500z" fill="#3c5a58"/><path d="M14 24.500h4V30h-4zM11 14.700h2.600v2.800H11zM18.400 14.700H21v2.800h-2.600zM14.600 6.400h2.800V9h-2.800z" fill="#fff1c9"/>`,
    zongzi: () => `<path d="M16 3.500Q18 3.500 19 5.500L29.500 25q1.500 3.500-2.500 3.500H5Q1 28.500 2.500 25L13 5.500q1-2 3-2z" fill="#5d8a4c"/><path d="M16 4L10 28.500M16 4l6.500 24.500M5.500 19.500Q16 13 27 20" fill="none" stroke="#3f6a38" stroke-width="1.500"/><path d="M6.500 17q9.500 5.500 19.500 0" fill="none" stroke="#e8d9b0" stroke-width="2.600"/><path d="M16 19.500q-5 6-8.500 5M16 19.500q3 7 8 6" fill="none" stroke="#e8d9b0" stroke-width="2"/>`,
    page: () => `<path d="M6 1h15l6 6v24H6z" fill="#fffef8"/><path d="M21 1v6h6" fill="#e3dcc8"/><path d="M10 12h12M10 17h12M10 22h8" stroke="#7d8b88" stroke-width="1.700"/>`,
  };
  const make = (name) => {
    const [n, arg] = String(name).split("|"), P = L.KidPics, box = document.createElement("template");
    if (ART[n]) box.innerHTML = `<svg class="kp" viewBox="-2 -2 36 36" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round">${ART[n](arg)}</g></svg>`;
    else if (P && P.has(n)) box.innerHTML = P.svg(n);
    const e = box.content.firstElementChild;
    if (e) e.classList.add("ub-pic"), (e.dataset.pic = name);
    return e;
  };
  // 這一格要站的是哪一塊：一樣就不動，不一樣才換
  const want = (at, name, o = {}) => {
    if (!at) return;
    const sel = ":scope > .ub-pic" + (o.id ? `[data-id="${o.id}"]` : ":not([data-id])"), old = at.querySelector(sel);
    if ((old && old.dataset.pic) === (name || undefined)) return old;
    if (old) old.remove();
    const e = name && make(name);
    if (!e) return;
    if (o.id) e.dataset.id = o.id;
    if (o.cls) e.classList.add(o.cls);
    if (o.end) at.append(e); else at.prepend(e);
    return e;
  };
  const each = (b, s, f) => b.querySelectorAll(s).forEach(f), said = (e) => (e ? e.textContent.trim() : "");
  Q.want = want;
  Q.make = make;

  const WORD = {
    cat: "cat", dog: "dog", bird: "bird", fish: "fish", rabbit: "rabbit", duck: "duck", pig: "pig", cow: "cow", rice: "cooked-rice", noodles: "steaming-bowl", bread: "bread", egg: "egg", milk: "glass-of-milk", juice: "beverage-box", apple: "red-apple", banana: "banana",
    sunny: "sun", rainy: "cloud-with-rain", cloudy: "cloud", windy: "leaf-fluttering-in-wind", hot: "hot-face", cold: "cold-face", "get up": "alarm-clock", "eat breakfast": "sandwich", "go to school": "school", "do homework": "pencil", "take a bath": "bathtub", "go to bed": "person-in-bed",
    swim: "person-swimming", sing: "studio-microphone", dance: "woman-dancing", cook: "cook", draw: "artist-palette", "ride a bike": "person-biking", "jump rope": "running-shoe", "fly a kite": "kite", "play → played": "soccer-ball", "watch → watched": "television", "go → went": "person-walking", "eat → ate": "rice-ball", "see → saw": "eye", "have → had": "backpack",
  };
  SHOW.words = { dress: (b) => each(b, ".sc-words button", (e) => { const c = e.style.getPropertyValue("--c").trim(); want(e, c ? "crayon|" + c : WORD[said(e.querySelector("b"))]); }) };

  const MADE = { 媽: "woman", 包: "bread", 狗: "dog", 花: "hibiscus", 小: "baby", 家: "house", 羊: "ewe", 我: "boy", 月: "crescent-moon", 葉: "maple-leaf", 碗: "steaming-bowl", 雲: "cloud", 河: "sailboat", 拍: "raised-hand", 椅: "chair", 湖: "duck", 唱: "studio-microphone", 梅: "blossom", 蛙: "frog" };
  // 注音拼一拼：一塊一塊的木頭積木，推在一起就變成字
  SHOW.blend = { dress(b) { const w = b.querySelector(".sc-word"), r = b.querySelector(".sc-blend"); if (r) want(r, w && !w.hidden ? MADE[said(w)] : "", { end: true }); } };
  SHOW.hanzi = {
    dress(b, s) {
      const h = b.querySelector(".sc-han"); if (!h) return;
      if (!h.querySelector(".ub-grid")) h.insertAdjacentHTML("afterbegin", '<svg class="ub-grid" viewBox="0 0 1024 1024" aria-hidden="true"><path d="M40 40H984V984H40z" fill="none" stroke="#d98a78" stroke-width="7"/><path d="M40 512H984M512 40V984" fill="none" stroke="#e6b3a6" stroke-width="5" stroke-dasharray="26 22"/></svg>');
      const v = h.querySelector("svg:not(.ub-grid):not(.ub-pic)"); want(h, v ? MADE[v.getAttribute("aria-label")] : "", { end: true }); void s;
    },
  };
  SHOW.marks = {};
  // 一年的節日：圈圈是一年，點到的節日站出來
  SHOW.festival = { lay: true, mat: true, ink: "rgb(253,246,227)", piece: (e, s, it) => (it.sw === 3 && it.b[2] - it.b[0] > 200 ? { piece: 1, thick: 8, side: "#c4965c" } : it.s.t === "circle" ? { thick: 6 } : null), pics: (s) => [["party-popper", "tangerine"], ["red-paper-lantern", "steaming-bowl"], ["zongzi", "canoe"], ["full-moon", "rabbit"], ["steaming-bowl", "scarf"]][Math.max(0, s.seg[0])].map((name, i) => ({ name, x: i ? 555 : 85, y: 226, s: 126, id: "f" + i })) };
  SHOW.comic = { lay: true, paper: "rgb(243,239,226)" };
  SHOW.phonics = { dress(b) { const w = [...b.querySelectorAll(".sc-cvc b")].map(said).join(""), P = { bag: "shopping-bags", big: "elephant", bin: "wastebasket", bug: "bug", bun: "bread", cat: "cat", can: "canned-food", cot: "bed", cut: "scissors", hat: "womans-hat", hen: "rooster", hot: "hot-face", hog: "pig", hut: "house", hug: "teddy-bear", man: "man", mug: "hot-beverage", pen: "pencil", pet: "dog-face", pig: "pig-face", rat: "mouse", run: "person-running", ran: "person-running", met: "woman", men: "old-man", pot: "steaming-bowl", bat: "cricket" }; delete P.bat; want(b.querySelector(".sc-cvc"), P[w] || "", { end: true }); } };
  // 說話：兩個人面對面
  const WHO = { 老師: "teacher", 學生: "girl", 旅客: "backpack", 你: "boy" };
  SHOW.talk = { dress: (b) => each(b, ".sc-talk button", (e) => want(e, WHO[said(e.querySelector("small"))])) };
  // 一段一段的說明卡
  const SAID = {
    "下雨天留客，天留我不留。": "cloud-with-rain", "下雨天，留客天，留我不？留！": "umbrella", "下雨天，留客天，留我不留？": "house", 不給我上學: "school", 偷看我的日記: "locked", 有人亂碰我: "raised-hand", 不准我說話: "megaphone",
    "因為下雨，所以比賽取消。": "cloud-with-rain", "雖然下雨，但是比賽照常。": "umbrella", "如果下雨，比賽就取消。": "cloud", "不但下雨，而且颳大風。": "leaf-fluttering-in-wind", 艋舺: "canoe", 九如: "house", 鹿谷: "deer", 田寮: "sheaf-of-rice", 豐年祭: "sheaf-of-rice", 打耳祭: "deer", 飛魚祭: "fish", 矮靈祭: "mountain",
    原來的句子: "sun", 譬喻: "fire", 擬人: "deciduous-tree", 誇飾: "egg", 排比: "herb", 列舉: "fish", 比較: "spoon", 因果: "snowman-without-snow", 數據: "bar-chart",
    "森林起火了，小鳥的家快要燒掉": "fire", "小鳥一次一次用嘴巴含水，飛回來滅火": "bird", "動物們看了很感動，一起來幫忙，火滅了": "elephant", "力量雖然小，肯去做，就能帶動別人": "red-heart", "我們應該每天走路上學。": "footprints", "走路是運動，醫生建議小孩每天都要活動身體。": "health-worker", "我走路上學一個月，跑操場比較不喘了。": "person-running", "有人說會遲到，只要早十五分鐘出門就可以。": "alarm-clock",
    "你知道一瓶水要多久才能分解嗎？": "bottle", "塑膠瓶很難分解。例子：海邊撿到的舊瓶子": "spiral-shell", "自己帶水壺，一天就少一個瓶子": "backpack", "明天，從一個水壺開始。": "glowing-star", "行政院、立法委員等可以提出": "page", "在立法院討論，聽取各方的意見": "speech-balloon", "表決通過，完成立法": "ballot-box-with-ballot", "公布以後，大家都要遵守": "megaphone",
  };
  const say = (b) => { const e = b.querySelector(".sc-say"); if (e) want(e, SAID[said(e.querySelector("b"))] || SAID[said(e.querySelector("span"))]); };
  SHOW.tabs = { dress: say };
  SHOW.path = { dress(b) { say(b); const p = b.querySelector(".sc-path"); if (p && !p.querySelector(".ub-rail")) p.insertAdjacentHTML("afterbegin", '<i class="ub-rail" aria-hidden="true"></i>'); } };
  const TWO = { 長頸鹿: "giraffe", 長大: "seedling", 快樂: "grinning-face-with-smiling-eyes", 音樂: "musical-note", 還有: "candy", 還書: "closed-book", 重量: "balance-scale", 重複: "footprints", 數學: "straight-ruler", 數一數: "hand-with-fingers-splayed" };
  SHOW.poly = { dress: (b) => each(b, ".sc-poly button", (e) => want(e, TWO[said(e.querySelector(":scope > span"))])) };
  SHOW.vote = { dress: (b) => each(b, ".sc-vote button", (e) => want(e, { 賣冰棒: "popsicle", 套圈圈: "rings", 賣二手書: "open-book" }[said(e.querySelector("b"))])) };
  SHOW.shop = { dress: (b) => each(b, ".sc-shop button", (e, i) => want(e, ["cooked-rice", "pencil", "star", "capsule", "cup-with-straw", "coin"][i])) };
  SHOW.chain = { dress: (b) => each(b, ".sc-chain button", (e, i) => want(e, e.dataset.e === "0" ? "" : ["sheaf-of-rice", "cricket", "frog", "snake", "eagle"][i])) };
  SHOW.forecast = { dress(b) { const e = b.querySelector(".sc-cast"), t = said(e && e.querySelector("b")); if (!e) return; want(e, /70%/.test(t) ? "cloud-with-rain" : /80%/.test(t) ? "cloud-with-rain" : /33/.test(t) ? "sun" : "cloud", { id: "sky" }); want(e, /33|31/.test(t) ? "hot-face" : "cold-face", { id: "face" }); each(e, ".sc-tog", (q) => want(q, { 雨傘: "umbrella", 外套: "coat", 帽子: "billed-cap", 水壺: "bottle" }[said(q)])); } };
  const REEL = { 今天下午: "sun", 晚上: "crescent-moon", 放學以後: "school", 弟弟: "boy", 小狗: "dog", 我和奶奶: "old-woman", 在公園: "playground-slide", 在客廳: "couch-and-lamp", 在圖書館: "closed-book", 開心地: "grinning-face-with-smiling-eyes", 慢慢地: "snail", 安靜地: "mouse", 看書: "open-book", 散步: "footprints", 吃點心: "doughnut" };
  SHOW.builder = { dress: (b) => each(b, ".sc-reels button", (e) => want(e, REEL[said(e.querySelector("b"))], { end: true })) };
  SHOW.letter = { dress(b) { const e = b.querySelector(".sc-letter"); want(e, "postbox", { id: "box", end: true }); want(e, "pencil", { id: "pen", end: true }); } };
  SHOW.phone = { dress(b) { const e = b.querySelector("output"), t = said(e), w = b.firstElementChild; b.dataset.call = t; want(b, t === "119" ? "fire-engine" : "fire", { id: "l" }); want(b, t === "119" ? "health-worker" : t === "110" ? "police-officer" : "crying-face", { id: "r", end: true }); void w; } };
  SHOW.samesound = {};
  SHOW.digest = { dress(b) { const i = b.querySelector(".sc-digest-n i"); if (i && !i.firstElementChild) i.innerHTML = '<u class="ub-fill"></u>'; } };
  SHOW.diary = { mat: true };

  // 聲調：線是立起來的軌道，點一個字，彈珠就沿著聲音的樣子滾過去
  SHOW.tone = {
    show(d, K) {
      const k = kit(d, K), { T } = k, B = [...d.o.svg().querySelectorAll("button")], ball = B.map(() => k.mesh(new T.SphereGeometry(10.5, 28, 20), k.skin({ color: "#2f6c8f", roughness: 0.18 }, 0))), run = B.map(() => ({ u: -1 }));
      const at = (i, u) => { const o = d.o.svg().getBoundingClientRect(), s = B[i].querySelector("svg"), l = s && s.querySelector(".ln"); if (!l) return [0, 0]; const r = s.getBoundingClientRect(), q = l.getPointAtLength(l.getTotalLength() * u), z = Math.min(r.width / 200, r.height / 170); return [r.left - o.left + (r.width - 200 * z) / 2 + q.x * z, r.top - o.top + (r.height - 170 * z) / 2 + q.y * z]; };
      const put = () => ball.forEach((m, i) => { const u = run[i].u, on = u >= 0, p = on ? at(i, ease(clamp(u))) : at(i, 0), f = d.flat(p[0], p[1], 24); m.visible = true; m.position.set(f[0], 24 + (on && u > 1 ? Math.abs(Math.sin((u - 1) * 14)) * 9 * Math.max(0, 1 - (u - 1) * 2.4) : 0), f[1]); m.rotation.x = u * 9; });
      const go = (e) => { const b = e.target.closest && e.target.closest(".sc-tones button"), i = B.indexOf(b); if (i >= 0 && !calm) (run[i].u = 0), d.wake(); };
      d.o.svg().addEventListener("click", go);
      return { update: put, play(t, dt) { let more = false; run.forEach((r) => { if (r.u >= 0 && r.u < 1.5) (r.u += dt / 0.95), (more = true); }); if (more) put(); return more; }, still: put, dispose() { d.o.svg() && d.o.svg().removeEventListener("click", go); k.dispose(); } };
    },
  };

  // 時間線：一把木頭尺，刻度是真的年份；插著的圖釘就是那一年
  SHOW.timeline = {
    lay: true, mat: true, ink: "rgb(253,246,227)", piece: (e, st, it) => (it.s.t === "text" ? null : { skip: true }),
    show(d, K) {
      const k = kit(d, K), { T, V } = k, set = k.group(), wood = k.X.mat("wood", { color: "#d9b27a" }), Y = 150, tick = clock(); let key = "", pins = [], on = 0, t0 = 0;
      const rod = (x, y, r, h, m, y0 = 0) => { const p = d.flat(x, y, y0), q = k.mesh(new T.CylinderGeometry(r, r, h, 24), m, { to: set }); q.position.set(p[0], y0 + h / 2, p[1]); return q; };
      const build = () => {
        const C = [...d.o.svg().querySelectorAll("circle")].map((c) => [Number(c.getAttribute("cx")), Number(c.getAttribute("r"))]), tx = [...d.o.svg().querySelectorAll("text")].map((e) => Number(e.textContent)), a = tx[1], b = tx[2], now = C.map((c) => c.join()).join("|"); if (now === key) return; key = now; k.clear(set); pins = [];
        const B = slab(k, d, [k.round(22, Y - 20, 618, Y + 20, 7)], 14, 14, "#e2bd86", { to: set, side: "#c4965c" }); void B; void wood;
        const step = b - a > 120 ? 10 : 5, L = []; for (let y = Math.ceil(a / step) * step; y <= b; y += step) L.push([50 + ((y - a) / (b - a)) * 540, y % (step * 5) === 0]);
        const S = k.swarm(new T.BoxGeometry(1, 0.8, 1), k.skin({ color: "#5a3a1c" }), L.length, { to: set, cast: false }); L.forEach(([x, big], i) => { const p = d.flat(x, Y - 20 + (big ? 9 : 6), 14.3); S.put(i, p[0], 14.3, p[1], [big ? 1.7 : 1.1, 1, big ? 16 : 10]); }); S.done();
        C.forEach(([x, r], i) => { const big = r > 12, m = k.skin({ color: big ? RED : "#f4efe2", roughness: 0.22 }, 0), G = [rod(x, Y + 2, 1.3, 20, k.metal(), 12)]; if (big) { on = i; const h = [rod(x, Y + 2, 11, 5, m, 26), rod(x, Y + 2, 7, 13, m, 31), rod(x, Y + 2, 12.5, 5, m, 44)]; G.push(...h); } else { const p = d.flat(x, Y + 2, 30), q = k.mesh(new T.SphereGeometry(8, 24, 18), m, { to: set }); q.position.set(p[0], 28, p[1]); G.push(q); } pins.push(G); G.forEach((q) => (q.userData.y = q.position.y)); });
        t0 = 0;
      };
      const pose = (u) => pins.forEach((G, i) => { const w = i === on ? clamp(u / 0.34) : 1, e = w * w; G.forEach((q) => (q.position.y = q.userData.y + (1 - e) * 90)); });
      return { update(s) { build(); if (s.still || calm) t0 = 9; pose(t0); }, play(t, dt) { if (t0 > 0.5) return false; t0 += dt; tick(dt); pose(t0); return true; }, still() { t0 = 9; pose(9); }, dispose: k.dispose };
    },
  };

  // ---------- 詩：直著寫，旁邊是一幅一層一層疊出來的紙雕 ----------
  const wavy = (r, x0, x1, y, amp, n, base) => { const q = []; for (let i = 0; i <= n; i++) q.push([mix(x0, x1, i / n), y - amp * (0.5 + 0.5 * Math.sin(i * 0.9 + r() * 0.8)) * (0.6 + r() * 0.5)]); return [...q, [x1, base], [x0, base]]; };
  const soft = (k, pts, n = 90) => new k.T.CatmullRomCurve3(pts.map(([x, y]) => new k.T.Vector3(x, y, 0)), false, "catmullrom", 0.5).getPoints(n).map((p) => [p.x, p.y]);
  const ART2 = {
    // 登鸛雀樓：太陽落下去、河流走、山一層一層展開、人往上爬一層
    tower(k, d, x1, y0, y1) {
      const { T } = k, G = k.group(), X = (u) => 12 + (x1 - 12) * u, Y = (v) => y0 + (y1 - y0) * v, back = slab(k, d, [k.round(12, y0, x1, y1, 10)], 3, 3, "#f3dcb3", { to: G }); void back;
      const glow = k.shader("void main(){float r=distance(v*vec2(1.4,1.),vec2(.82,.62));vec3 c=mix(vec3(.98,.62,.34),vec3(.96,.86,.68),smoothstep(0.,.62,r));gl_FragColor=vec4(c,.86);}"), sky = k.mesh(new T.PlaneGeometry(1, 1), glow, { to: G, cast: false, order: 1 }), a = d.flat(12, y0, 3.6), b = d.flat(x1, y1, 3.6); sky.rotation.x = -Math.PI / 2; sky.position.set((a[0] + b[0]) / 2, 3.6, (a[1] + b[1]) / 2); sky.scale.set(b[0] - a[0] - 4, b[1] - a[1] - 4, 1);
      const sun = slab(k, d, [Array.from({ length: 48 }, (_, i) => [X(0.6) + Math.cos((i / 48) * TAU) * 34, Y(0.3) + Math.sin((i / 48) * TAU) * 34])], 8, 4, "#e4572e", { to: G, top: { emissive: "#c0300c", emissiveIntensity: 0.5 } });
      const hill = (pts, y, c, base = y1 - 2) => { const q = soft(k, pts.map(([u, v]) => [X(u), Y(v)])); return slab(k, d, [[...q, [X(1) - 2, base], [X(0) + 2, base]].map(([x, z]) => [clamp(x, 14, x1 - 2), clamp(z, y0 + 2, y1 - 2)])], y, 4, c, { to: G, side: "#f6ead0" }); };
      const far = [hill([[0, 0.5], [0.16, 0.36], [0.3, 0.46], [0.48, 0.3], [0.64, 0.44], [0.82, 0.34], [1, 0.46]], 12, "#b9c9b4"), hill([[0, 0.58], [0.14, 0.48], [0.3, 0.58], [0.46, 0.45], [0.62, 0.57], [0.8, 0.47], [1, 0.56]], 17, "#8fb09a"), hill([[0, 0.62], [0.2, 0.6], [0.36, 0.67], [0.56, 0.58], [0.74, 0.66], [1, 0.6]], 22, "#5f8f7c")];
      const river = [[0.42, 0.62, 0.012], [0.5, 0.68, 0.022], [0.4, 0.75, 0.04], [0.56, 0.82, 0.065], [0.52, 0.9, 0.1], [0.72, 1.02, 0.19]], L0 = soft(k, river.map(([u, v, w]) => [X(u - w), Y(v)])), R0 = soft(k, river.map(([u, v, w]) => [X(u + w), Y(v + 0.012)])).reverse(), poly = [...L0, ...R0].map(([x, z]) => [clamp(x, 14, x1 - 2), clamp(z, y0 + 2, y1 - 2)]), plain = hill([[0, 0.72], [0.3, 0.69], [0.6, 0.72], [1, 0.68]], 26, "#a9bd7a"), water = slab(k, d, [poly], 29, 3, "#d9a83f", { to: G, side: "#c08a2c" }), near = hill([[0, 0.8], [0.16, 0.78], [0.3, 0.88], [0.42, 1.02], [0.7, 1.04], [1, 1.04]], 35, "#4f7d55"); void plain;
      const S = 26, spark = k.swarm(new T.SphereGeometry(2.2, 10, 8), k.skin({ color: "#fff3c4", roughness: 0.2 }, 0), S, { to: G, cast: false }), mid = river.map(([u, v]) => [X(u), Y(v)]), lineM = new T.CatmullRomCurve3(mid.map(([x, y]) => new T.Vector3(x, y, 0))), birds = [0, 1, 2].map((i) => { const B = k.group(G), w = [0, 1].map((j) => { const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(7, -4, 13, 1); s.quadraticCurveTo(7, -1, 0, 3); const m = k.mesh(new T.ShapeGeometry(s, 6), k.skin({ color: "#4a4036", side: T.DoubleSide }), { to: B }); m.rotation.x = -Math.PI / 2; m.scale.x = j ? -1 : 1; return m; }); B.userData = { w, i }; return B; });
      let sink = 0, open = 1, on = 0;
      return { G, step(i, first) { on = i; if (first) return; }, pose(t, dt) {
        sink += ((on === 1 ? 1 : 0) - sink) * Math.min(1, dt * 0.9); open += ((on === 3 ? 1.6 : 1) - open) * Math.min(1, dt * 1.6);
        sun.position.z = sink * 58; far.forEach((m, i) => { m.position.y = (open - 1) * (2 - i) * 16; m.position.z = -(open - 1) * (2 - i) * 20; });
        for (let i = 0; i < S; i++) { const u = (i / S + t * (on === 2 ? 0.16 : 0.045)) % 1, p = lineM.getPoint(u), w = Math.sin(i * 2.4) * (3 + u * 26), f = d.flat(clamp(p.x + w, 14, x1 - 4), Math.min(p.y, y1 - 5), 31); if (p.y > y1 - 3 || p.x + w > x1 - 5) spark.hide(i); else spark.put(i, f[0], 30.4, f[1], [(2.2 + u * 3.4), 0.24, 0.55 + u * 0.5]); } spark.done();
        birds.forEach((B, i) => { const u = (t * 0.03 + i * 0.09) % 1, f = d.flat(mix(20, x1 - 20, u), Y(0.2) + i * 13 + Math.sin(t + i) * 5, 60); B.position.set(f[0], 60, f[1]); const a = Math.sin(t * 5 + i) * 0.55; B.userData.w[0].rotation.y = a; B.userData.w[1].rotation.y = -a; }); void water; void near;
      } };
    },
    // 守株待兔：一塊一塊的田
    field(k, d, x1, y0, y1) {
      const { T } = k, G = k.group(), r = dice(3); slab(k, d, [k.round(12, y0, x1, y1, 10)], 3, 3, "#cfe3e6", { to: G });
      const X = (u) => 12 + (x1 - 12) * u, Y = (v) => y0 + (y1 - y0) * v, hill = (pts, y, c) => { const q = soft(k, pts.map(([u, v]) => [X(u), Y(v)])); return slab(k, d, [[...q, [X(1) - 2, y1 - 2], [X(0) + 2, y1 - 2]].map(([x, z]) => [clamp(x, 14, x1 - 2), clamp(z, y0 + 2, y1 - 2)])], y, 4, c, { to: G, side: "#f6ead0" }); };
      hill([[0, 0.4], [0.2, 0.28], [0.42, 0.42], [0.66, 0.26], [0.86, 0.38], [1, 0.3]], 8, "#b7cfae"); hill([[0, 0.48], [0.3, 0.42], [0.6, 0.5], [1, 0.42]], 13, "#93b57e"); hill([[0, 0.54], [0.4, 0.52], [1, 0.54]], 17, "#c79a63");
      for (let i = 0; i < 6; i++) { const v = 0.58 + i * 0.075, q = [[X(0.02), Y(v)], [X(0.98), Y(v - 0.012)], [X(0.98), Y(v + 0.022)], [X(0.02), Y(v + 0.034)]]; slab(k, d, [q], 21, 4, "#a9764a", { to: G, side: "#8a5c37" }); }
      const N = 90, sprout = k.swarm(new T.ConeGeometry(2.2, 9, 5), k.skin({ color: "#6f9f4e" }), N, { to: G }), A = Array.from({ length: N }, (_, i) => [X(0.04 + ((i % 15) / 15) * 0.92 + r() * 0.02), Y(0.595 + Math.floor(i / 15) * 0.075), 0.6 + r() * 0.6]), cloud = [0, 1].map((i) => { const s = Array.from({ length: 36 }, (_, j) => { const a = (j / 36) * TAU; return [X(0.3 + i * 0.4) + Math.cos(a) * 30 * (1 + 0.16 * Math.sin(a * 5)), Y(0.14 + i * 0.05) + Math.sin(a) * 12 * (1 + 0.2 * Math.cos(a * 4))]; }); return slab(k, d, [s], 26, 5, "#ffffff", { to: G }); }); let grown = 1, on = 0;
      return { G, step(i) { on = i; }, pose(t, dt) { grown += ((on === 4 ? 2.4 : 1) - grown) * Math.min(1, dt * 0.8); A.forEach((q, i) => { const f = d.flat(q[0], q[1], 21); sprout.put(i, f[0], 21 + 3 * q[2] * grown, f[1], [q[2], q[2] * grown, q[2]], Math.sin(t * 1.4 + i) * 0.08, 0, Math.sin(t * 1.7 + i) * 0.1); }); sprout.done(); cloud.forEach((c, i) => c && (c.position.x = Math.sin(t * 0.12 + i * 2) * 22)); } };
    },
  };
  SHOW.poem = {
    mat: false, paper: "rgb(250,243,226)",
    dress(b) {
      const p = b.querySelector(".sc-poem"); if (!p) return;
      // 直著寫：Safari 的按鈕自己不會直著排，裡面包一層
      each(p, "button", (e) => { if (!e.querySelector(".ub-v")) e.innerHTML = `<span class="ub-v">${e.innerHTML}</span>`; });
      const a = said(p.querySelector("button")), field = /宋人/.test(a), on = [...p.querySelectorAll("button")].findIndex((x) => x.classList.contains("is-on")) + 1;
      b.classList.add("ub-poem"); if (b.dataset.on !== String(on)) b.dataset.on = on; b.dataset.art = field ? "field" : "tower";
      if (field) { want(b, "stump", { id: "stump", end: true }); want(b, "farmer", { id: "farmer", end: true }); want(b, on === 3 || on === 4 ? "" : "rabbit", { id: "rabbit", end: true }); }
      else { want(b, "tower", { id: "tower", end: true }); want(b, "boy", { id: "boy", end: true }); }
    },
    show(d, K) {
      const k = kit(d, K), tick = clock(), B = d.o.svg(); let A = null, key = "";
      const build = (R) => { const now = [R.w.toFixed(0), R.h.toFixed(0), B.dataset.art].join(); if (now === key) return; key = now; if (A) k.free(A.G); { const cs = g.getComputedStyle(B), v = (n, all) => (parseFloat(cs.getPropertyValue(n)) / 100) * all, tall = v("--aw", 1) > 0.9; A = ART2[B.dataset.art || "tower"](k, d, tall ? R.w - 12 : v("--aw", R.w), v("--at", R.h) + 12, R.h - 12); } };
      return { update(s) { build(s.R); A.step(Number(B.dataset.on) || 0); if (s.still || calm) A.pose(1, 9); }, play(t, dt) { if (A) A.pose(tick(dt), dt); return !calm; }, still() { if (A) A.pose(1, 9); }, dispose: k.dispose };
    },
  };
})(window);
(function (g) {
  "use strict";
  const Q = g.LS && g.LS.UnitShowTools;
  if (!Q) return;
  const { SHOW, kit, clock, dice, calm, INK, RED, mix, clamp, ease, slab } = Q, TAU = Math.PI * 2;

  // 調色盤：木頭的盤子、會反光的顏料。混在一起的那一灘會慢慢轉，看得到原來的顏色
  SHOW.mix = {
    lay: true, paper: "rgb(236,226,204)", piece: () => ({ skip: true }), small: 5,
    show(d, K) {
      const k = kit(d, K), { T } = k, tick = clock(), hole = Array.from({ length: 48 }, (_, i) => [540 + Math.cos((i / 48) * TAU) * 26, 190 + Math.sin((i / 48) * TAU) * 20]), rim = Array.from({ length: 120 }, (_, i) => { const a = (i / 120) * TAU, q = 1 - 0.09 * Math.exp(-((a - 0.62) ** 2) * 9); return [320 + Math.cos(a) * 288 * q, 150 + Math.sin(a) * 134 * q]; });
      slab(k, d, [rim, hole], 15, 15, "#e0b67c", { side: "#b98448", mat: k.X.mat("wood", { color: "#dfb279" }) && k.skin({ color: "#e0b67c", roughness: 0.42 }, 1.6) });
      const blob = (pts, h, mat) => { const S = k.shapes([pts])[0], G = new T.ExtrudeGeometry(S, { depth: 0.6, bevelThickness: h, bevelSize: h * 1.5, bevelOffset: -h * 1.5, bevelSegments: 7, curveSegments: 1 }), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const y = 15 + Math.max(0, p.getZ(i) + h) * 0.62, f = d.flat(p.getX(i), -p.getY(i), y); p.setXYZ(i, f[0], y, f[1]); } G.computeVertexNormals(); return k.mesh(G, mat); };
      const wet = (c) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }), COL = ["#d63a2f", "#f4c928", "#2563a8", "#ffffff"], r = dice(8);
      const wells = COL.map((c, i) => { const cx = 170 + i * 100, w = Array.from({ length: 44 }, (_, j) => { const a = (j / 44) * TAU; return [cx + Math.cos(a) * 33 * (1 + 0.06 * Math.sin(a * 3 + i) + 0.03 * Math.sin(a * 7 + i * 2)), 82 + Math.sin(a) * 27 * (1 + 0.05 * Math.sin(a * 4 + i))]; }), m = blob(w, 7, wet(c)), peak = k.mesh(new T.SphereGeometry(9, 24, 16), wet(c)), f = d.flat(cx - 7, 77, 24); peak.scale.set(1.3, 0.62, 1); peak.position.set(f[0], 24, f[1]); return [m, peak]; });
      // 混在一起的那一灘：用一張會動的圖
      const swirl = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, m: { value: 1 }, n: { value: 2 }, c: { value: [0, 1, 2, 3].map(() => new T.Color("#fff")) }, to: { value: new T.Color("#4b9444") } }, vertexShader: "varying vec3 q;varying vec3 w;void main(){q=position;w=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec3 q;varying vec3 w;uniform float t,m;uniform int n;uniform vec3 c[4];uniform vec3 to;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec2 p=(q.xz-vec2(${d.flat(332, 200, 20)[0].toFixed(1)},${d.flat(332, 200, 20)[1].toFixed(1)}))/90.;float r=length(p*vec2(.72,1.4)),a=atan(p.y*1.7,p.x)+(1.6-r)*(1.5+m*4.)+t*.05;vec2 u=vec2(cos(a),sin(a))*r;float s=ns(u*2.2+3.)*.6+ns(u*4.6)*.4;float k=fract(a/6.2832+s*.55+.5)*float(n);int i=int(floor(k));vec3 x=c[0],y=c[0];for(int j=0;j<4;j++){if(j==i)x=c[j];if(j==(i+1<n?i+1:0))y=c[j];}vec3 z=mix(x,y,smoothstep(.62,1.,fract(k)));vec3 e=mix(z,to,smoothstep(.0,1.,m)*(.80+.20*smoothstep(.2,.8,s)));
vec3 N=normalize(w),L=normalize(vec3(-.62,.72,-.32)),H=normalize(L+vec3(0.,.87,.5));float df=.58+.52*max(0.,dot(N,L));float sp=pow(max(0.,dot(N,H)),60.)*.9+pow(max(0.,dot(N,H)),9.)*.07;gl_FragColor=vec4(e*df*1.62+sp*1.4,1.);}` });
      const P = [[196, 196], [214, 168], [252, 154], [310, 152], [372, 150], [424, 160], [446, 182], [440, 212], [410, 236], [362, 250], [306, 254], [250, 250], [212, 234], [194, 214]], C = new T.CatmullRomCurve3(P.map(([x, y]) => new T.Vector3(x, y, 0)), true).getPoints(80).slice(0, -1).map((p) => [p.x, p.y]), pool = blob(C, 9, swirl); pool.castShadow = true;
      // 水彩筆靠在盤子邊
      const brush = k.group(), stick = k.mesh(new T.CylinderGeometry(4.2, 6.4, 190, 20), k.skin({ color: "#c8452b", roughness: 0.3 }, 0.6), { to: brush }), band = k.mesh(k.fit(new T.CylinderGeometry(6.8, 7.4, 26, 24)), k.metal(), { to: brush }), hairM = wet("#4b9444"), hair = k.mesh(new T.ConeGeometry(8.4, 34, 24), hairM, { to: brush }), f0 = d.flat(452, 226, 26); stick.position.y = 122; band.position.y = 18; hair.position.y = -10; hair.rotation.x = Math.PI; brush.position.set(f0[0], 24, f0[1]); brush.rotation.set(0.42, 0, -1.18, "ZXY");
      const TO = { 紅: "#d63a2f", 黃: "#f4c928", 藍: "#2563a8", 白: "#ffffff" }; void TO; let m = 1, key = "", first = true, lift = [0, 0, 0, 0], on = [];
      const set = (u) => { swirl.uniforms.m.value = u; };
      return {
        update(s) {
          on = s.tog; const ids = [0, 1, 2, 3].filter((i) => on[i]), e = [...d.o.svg().querySelectorAll("path")].pop(), to = e ? e.getAttribute("fill") : "#efe8d8", now = ids.join("") + to;
          if (now !== key) { key = now; m = first || s.still || calm ? 1 : 0; first = false; swirl.uniforms.to.value.set(to); hairM.color.set(to); swirl.uniforms.n.value = Math.max(1, ids.length); ids.forEach((i, j) => swirl.uniforms.c.value[j].set(COL[i])); if (!ids.length) swirl.uniforms.c.value[0].set(to); set(ease(m)); }
          if (s.still || calm) (m = 1), set(1);
        },
        play(t, dt) { const time = tick(dt); let more = false; if (m < 1) (m = Math.min(1, m + dt / 1.7)), set(ease(m)), (more = true); wells.forEach((w, i) => { const to = on[i] ? 1 : 0; if (Math.abs(to - lift[i]) > 0.004) (lift[i] += (to - lift[i]) * Math.min(1, dt * 9)), (more = true); w[1].scale.y = 0.62 - 0.4 * lift[i]; }); swirl.uniforms.t.value = time; void r; return more; },
        still() { m = 1; set(1); }, dispose: k.dispose,
      };
    },
  };
  // 小鎮地圖：路畫在地上，房子和樹站在一格一格裡
  SHOW.town = {
    lay: true, paper: "rgb(196,216,176)",
    piece: (e, s, it) => (it.sw === 14 || it.sw === 26 || it.b[2] - it.b[0] > 400 ? { ink: true } : it.s.t === "rect" ? { thick: 13 } : null),
    pics: () => [["school", 4, 2], ["classical-building", 2, 0], ["deciduous-tree", 0, 2], ["health-worker", 2, 4], ["locomotive", 2, 2]].map(([name, x, y]) => ({ name, x: 150 + x * 85, y: 40 + y * 85 - 20, s: 60, id: name })),
    show(d, K) {
      const k = kit(d, K), r = dice(17), G = k.group(), T0 = [], WALL = ["#fff8ea", "#f6e3c0", "#f3d3c0", "#dfe9ea"], ROOF = [RED, "#2f6c8f", "#8a5a32", "#4f8a4a", "#c98a2b"];
      for (let i = -1; i < 5; i++) for (let j = 0; j < 4; j++) {
        const cx = 150 + 85 * (i + 0.5), cy = 40 + 85 * (j + 0.5), n = i < 0 || i > 3 ? 0 : 3;
        for (let q = 0; q < n; q++) { const x = cx + [-15, 14, 1][q] + (r() - 0.5) * 5, y = cy + [-14, -6, 17][q] + (r() - 0.5) * 5; if (r() < 0.72) Q.house(k, d, x, y, 0, 13 + r() * 5, 9 + r() * 9, WALL[Math.floor(r() * 4)], ROOF[Math.floor(r() * 5)], G); else T0.push([x, y, 0, 0.6 + r() * 0.5, ["#5b8f45", "#79a356", "#4f7f3d"][q]]); }
      }
      for (let i = 0; i < 46; i++) { const side = i % 2, x = side ? 14 + r() * 86 : 542 + r() * 84, y = 14 + r() * 392; if (!side && y < 120) continue; T0.push([x, y, 0, 0.7 + r() * 0.8, ["#5b8f45", "#79a356", "#4f7f3d"][i % 3]]); }
      Q.trees(k, d, T0, G);
      return { dispose: k.dispose };
    },
  };
  void INK; void RED; void mix; void clamp;
})(window);
(function (g) {
  "use strict";
  const Q = g.LS && g.LS.UnitShowTools;
  if (!Q) return;
  const { SHOW, kit, clock, dice, calm, INK, RED, rad, mix, clamp, ease, petalGeo } = Q;
  const TAU = Math.PI * 2;

  // ---------- 做動物用的工具 ----------
  const zoo = (k, d) => {
    const { T, V, P } = k, bin = [];
    // 畫出來的薄片：draw 畫在 w×h 的紙上（原點在左下角），透明的地方就剪掉。bend(u, v) 讓它有弧度
    const card = (w, h, draw, o = {}) => {
      const s = o.res || 2.4, c = document.createElement("canvas"), x = c.getContext("2d"); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; bin.push(t);
      const paint = (...a) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(s, 0, 0, -s, 0, h * s); draw(x, ...a); t.needsUpdate = true; }; paint();
      const n = o.n || 14, G = new T.PlaneGeometry(w, h, n, n), p = G.attributes.position, uv = G.attributes.uv; for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i); p.setXYZ(i, u * w - (o.ox || 0), v * h - (o.oy || 0), o.bend ? o.bend(u, v) : 0); } G.computeVertexNormals();
      const m = k.mesh(G, k.skin({ map: t, alphaTest: 0.5, side: T.DoubleSide, roughness: o.rough || 0.7, ...(o.m || {}) }, o.bump === undefined ? 0.4 : o.bump), { to: o.to }); m.userData.paint = paint; return m;
    };
    // 粗細會變的管子：r(0…1) 是半徑，flat 是前後壓扁多少
    const limb = (pts, r, mat, o = {}) => { const c = pts.isCurve || pts.getPoint ? pts : new T.CatmullRomCurve3(pts.map((q) => (q.isVector3 ? q : V(q[0], q[1], q[2] || 0))), false, "catmullrom", o.tight || 0.5), n = o.seg || 28, m = o.side || 16, G = new T.TubeGeometry(c, n, 1, m), p = G.attributes.position, a = V(0, 0, 0); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, a); const w = r(i / n); for (let j = 0; j <= m; j++) { const q = i * (m + 1) + j; p.setXYZ(q, a.x + (p.getX(q) - a.x) * w, a.y + (p.getY(q) - a.y) * w, a.z + (p.getZ(q) - a.z) * w * (o.flat || 1)); } } if (o.tint) { const C = new Float32Array(p.count * 3), c = new T.Color(); for (let i = 0; i <= n; i++) { o.tint(i / n, c); for (let j = 0; j <= m; j++) C.set([c.r, c.g, c.b], (i * (m + 1) + j) * 3); } G.setAttribute("color", new T.BufferAttribute(C, 3)); } G.computeVertexNormals(); return k.mesh(G, mat, { to: o.to }); };
    const ball = (x, y, z, a, b, c, mat, to, o = {}) => { const m = k.mesh(new T.SphereGeometry(1, o.n || 36, o.m || 24), mat, { to, ...o }); m.position.set(x, y, z); m.scale.set(a, b, c); if (o.rz) m.rotation.z = o.rz; return m; };
    // 一根骨頭：從 a 接到 b（都在同一個平面上）
    const bone = (w, mat, to, z = 0, w2 = w) => { const G = new T.CylinderGeometry(w2, w, 1, 20, 1), m = k.mesh(G, mat, { to }), e = [k.mesh(new T.SphereGeometry(w, 20, 14), mat, { to }), k.mesh(new T.SphereGeometry(w2, 20, 14), mat, { to })]; return { set(a, b) { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 0.01; m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z); m.scale.set(1, l, 1); m.rotation.z = Math.atan2(y, x) - Math.PI / 2; e[0].position.set(a[0], a[1], z); e[1].position.set(b[0], b[1], z); } }; };
    // 立在前面的紙牌
    const sign = (t, x, y, z, size = 24, to, o = {}) => { const G = k.group(to), m = k.text(t, size, o.ink || INK, { to: G }), w = m.geometry.parameters.width, b = k.pill(w + size * 0.9, size * 1.62, 3, size * 0.34, k.skin({ color: o.paper || "#fffaf0" }, 0.6), { to: G }), q = k.group(to); m.position.z = 3.6; void b; q.add(G); k.stand(q, x, y, z, [1, 1, 1]); return G; };
    // 換一張圖的時候，從小變大
    const pop = (G, p, e) => { G.visible = e > 0.01; const s = 0.6 + 0.4 * (e < 1 ? 1 - (1 - e) ** 3 + Math.sin(e * Math.PI) * 0.12 : 1); G.scale.setScalar(s); G.position.copy(p).multiplyScalar(1 - s); };
    const cloth = (color, o = {}, b = 0.8) => k.skin({ color, roughness: 0.75, ...o }, b);
    // 遠遠的山
    const hills = (list, to) => list.map(([col, pts], i) => { const c = new T.CatmullRomCurve3(pts.map(([x, y]) => V(x, y, 0))).getPoints(60), z = d.hz + 3 + i * 5, S = new T.Shape(); c.forEach((p, j) => { const w = P(clamp(p.x, 2, d.R.w - 2), p.y, z); j ? S.lineTo(w.x, w.y) : S.moveTo(w.x, w.y); }); const a = P(clamp(c[60].x, 2, d.R.w - 2), d.hz, z), b = P(clamp(c[0].x, 2, d.R.w - 2), d.hz, z); S.lineTo(a.x, 0); S.lineTo(b.x, 0); const m = k.mesh(new T.ExtrudeGeometry(S, { depth: 2.4, bevelEnabled: false }), cloth(col, {}, 1), { to }); m.position.z = z; m.castShadow = false; return m; });
    // 地上的草：只長在 ok(x, y) 的地方
    const grass = (n, ok, r, to, tint = ["#8fb56b", "#a7c37c", "#7ea45c"], tall = 9) => { const S = k.swarm(new T.ConeGeometry(1.4, tall, 4), k.skin({ color: "#ffffff" }), n, { to }), A = Array.from({ length: n }, (_, i) => { let x, y, c = 0; do { x = 6 + r() * (d.R.w - 12); y = d.hz + 4 + r() * (d.R.y + d.R.h - d.hz - 8); } while (!ok(x, y) && c++ < 30); S.tint(i, tint[i % tint.length]); return [x, y, 0.5 + r() * 0.8, (r() - 0.5) * 0.7, c > 29]; }); return { S, A, step(t, dx = 0) { A.forEach(([x, y, s, a, off], i) => { const X = dx ? 6 + ((((x - dx - 6) % (d.R.w - 12)) + (d.R.w - 12)) % (d.R.w - 12)) : x, p = d.flat(X, y, 0); off ? S.hide(i) : S.put(i, p[0], (tall / 2) * s, p[1], [s, s, s], 0, 0, a + Math.sin(t * 1.7 + x * 0.05) * 0.08); }); S.done(); } }; };
    return { card, limb, ball, bone, sign, pop, cloth, hills, grass, dispose() { bin.forEach((t) => t.dispose()); } };
  };
  Q.zoo = zoo;

  // ---------- 昆蟲的一生 ----------
  SHOW.insect = {
    ground: 236, floor: "rgb(150,180,104)", paper: "rgb(206,228,230)", tall: 1.08, piece: () => ({ skip: true }),
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, z = zoo(k, d), r = dice(17), tick = clock(), W = d.R.w;
      z.hills([["#a9c9a4", [[0, 168], [90, 146], [200, 172], [320, 150], [450, 174], [560, 148], [640, 164]]], ["#8fb886", [[0, 196], [120, 182], [260, 204], [380, 188], [520, 206], [640, 190]]]]);
      const turf = z.grass(260, () => true, r);

      // 葉子：斜斜地對著我們，葉脈和被咬掉的洞畫在圖上
      const A = k.group(), leafAt = (v, u, up = 0) => { const x = 92 + 452 * v, s = Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(v, 0.86))), 0.82), y = 206 - 34 * Math.sin(Math.PI * v) + v * 8; return P(x, y + u * 46 * s - up, 266 + u * 20 - 3 * u * u + Math.sin(v * 21) * Math.abs(u) * 1.6); };
      const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 256; const cx = cv.getContext("2d"), leafT = new T.CanvasTexture(cv); leafT.colorSpace = T.SRGBColorSpace; leafT.anisotropy = 4;
      const paintLeaf = (bites) => {
        const x = cx; x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, 1024, 256); const q = x.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, "#79ad52"); q.addColorStop(0.5, "#5f9a4a"); q.addColorStop(1, "#6fa850"); x.fillStyle = q; x.fillRect(0, 0, 1024, 256);
        for (const [w, c] of [[9, "rgba(48,84,38,.34)"], [4.5, "rgba(222,238,176,.9)"]]) { x.strokeStyle = c; x.lineCap = "round"; x.lineWidth = w; x.beginPath(); x.moveTo(0, 128); x.lineTo(1010, 128); x.stroke(); x.lineWidth = w * 0.5; for (let i = 1; i < 15; i++) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(i * 64, 128); x.quadraticCurveTo(i * 64 + 36, 128 + s * 50, i * 64 + 88, 128 + s * 124); x.stroke(); } }
        x.globalCompositeOperation = "destination-out"; x.fillStyle = "#000"; for (const [u, v, R] of bites) { x.beginPath(); x.ellipse(u * 1024, v * 256, R, R * 1.25, 0, 0, TAU); x.fill(); } leafT.needsUpdate = true;
      };
      { const G = new T.PlaneGeometry(1, 1, 90, 18), p = G.attributes.position, uv = G.attributes.uv; for (let i = 0; i < p.count; i++) { const q = leafAt(uv.getX(i), 1 - uv.getY(i) * 2); p.setXYZ(i, q.x, q.y, q.z); } G.computeVertexNormals(); k.mesh(G, k.skin({ map: leafT, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.55 }, 0.5), { to: A }); }
      z.limb([P(20, 262, 262), P(44, 236, 263), P(66, 214, 265), leafAt(0.02, 0)], (u) => 4.6 - u * 1.8, z.cloth("#5f8f48"), { to: A }); z.limb([P(44, 236, 263), P(30, 206, 262), P(34, 170, 261)], (u) => 3.4 - u * 2, z.cloth("#5f8f48"), { to: A }); const bud = z.limb([P(34, 172, 261), P(37, 158, 262), P(46, 146, 264)], (u) => 7 * Math.sin(Math.PI * (0.12 + u * 0.86)), z.cloth("#83b563"), { to: A }); void bud;
      // 卵：一條一條稜線的小黃豆
      const eg = new T.SphereGeometry(1, 40, 24), ep = eg.attributes.position; for (let i = 0; i < ep.count; i++) { const a = Math.atan2(ep.getZ(i), ep.getX(i)), s = 1 + 0.05 * Math.cos(a * 16); ep.setXYZ(i, ep.getX(i) * s, ep.getY(i), ep.getZ(i) * s); } eg.computeVertexNormals();
      const eggs = k.group(A), EG = [[0.44, -0.12], [0.49, 0.1], [0.54, -0.14], [0.59, 0.12], [0.465, 0.42], [0.565, 0.44], [0.515, -0.44]].map(([v, u], i) => { const m = k.mesh(eg, k.skin({ color: ["#fdf0bd", "#fbe9a8", "#fff4cc"][i % 3], roughness: 0.28 }, 0.2), { to: eggs }), p = leafAt(v, u, 13); m.position.copy(p).add(V(0, 0, 8)); m.scale.set(11, 13.5, 7); m.userData = { o: r() * 9, y: m.position.y }; return m; });
      // 毛毛蟲：一節一節，拱起來往前爬
      const band = document.createElement("canvas"); band.width = 256; band.height = 128; { const x = band.getContext("2d"); x.fillStyle = "#a6cf57"; x.fillRect(0, 0, 256, 128); x.fillStyle = "#8dbb45"; x.fillRect(0, 0, 256, 26); x.fillRect(0, 102, 256, 26); x.fillStyle = "#2f3b26"; x.fillRect(0, 50, 256, 26); x.fillStyle = "#f6c33a"; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(i * 32 + 16, 63, 8.5, 0, TAU); x.fill(); } } const bandT = new T.CanvasTexture(band); bandT.colorSpace = T.SRGBColorSpace;
      const worm = k.group(A), N = 11, seg = new T.SphereGeometry(1, 32, 22); seg.rotateZ(Math.PI / 2); const body = k.swarm(seg, k.skin({ map: bandT, roughness: 0.6 }, 0.6), N, { to: worm }), feet = k.swarm(new T.ConeGeometry(3.2, 11, 10), z.cloth("#6d8f35"), 16, { to: worm }), head = k.group(worm); z.ball(0, 0, 0, 15.5, 15, 9.5, z.cloth("#587d2f"), head); z.ball(6, -5, 5.5, 8, 6, 5, z.cloth("#7fa348"), head);
      for (const s of [0, 1]) { z.ball(7 - s * 9, 3.6, 8 - s * 0.6, 3.1, 3.5, 2, k.skin({ color: "#14211d", roughness: 0.15 }, 0), head); z.ball(8 - s * 9, 5, 9.8 - s * 0.6, 1, 1, 0.8, k.glow("#ffffff", 1.2), head, { cast: false }); const a = z.limb([[2 - s * 6, 12, 2], [5 - s * 9, 21, 3], [11 - s * 13, 27, 4]], (u) => 1.2 - u * 0.4, z.cloth("#2f3b26"), { to: head, seg: 10, side: 8 }); void a; z.ball(11 - s * 13, 27.5, 4, 2.4, 2.4, 1.6, z.cloth("#f08a3a"), head); }
      z.ball(-6, -4.5, 8.2, 3.4, 2.2, 1.2, z.cloth("#f2a08a"), head, { cast: false }); const crumbs = k.swarm(new T.IcosahedronGeometry(1.7, 0), z.cloth("#7fb056"), 26, { to: worm }), CR = Array.from({ length: 26 }, () => [r(), r(), r()]);

      // 蛹：掛在樹枝下，殼有時候透一點光，看得到裡面的翅膀
      const B = k.group(), bark = z.cloth("#8a5c37", { roughness: 0.9 }, 1.8); z.limb([P(70, 40, 264), P(190, 30, 266), P(330, 40, 268), P(470, 30, 266), P(590, 46, 262)], (u) => 7.5 - u * 3, bark, { to: B, seg: 60 }); z.limb([P(210, 32, 266), P(236, 52, 268), P(250, 78, 270)], (u) => 3.4 - u * 2, bark, { to: B }); z.limb([P(470, 32, 266), P(498, 56, 268), P(520, 66, 270)], (u) => 3.2 - u * 2, bark, { to: B });
      const lf = Q.leafy(T, 17, 62, 0.4), lm = z.cloth("#6fae55", { side: T.DoubleSide, roughness: 0.55 }, 0.6), twigs = [[250, 78, 200], [232, 50, 128], [520, 66, 232], [500, 58, 150], [586, 46, -110], [128, 34, 128], [420, 34, -142], [84, 38, 74]].map(([x, y, a], i) => { const m = k.mesh(lf, lm, { to: B }); m.position.copy(P(x, y, 270)); m.rotation.z = rad(a); m.userData = { a: rad(a), o: i }; return m; });
      const pupa = k.group(B), shellM = k.skin({ color: "#9cc658", roughness: 0.2, transparent: true, opacity: 1 }, 0.15), prof = [[0.6, 0], [2.4, -5], [6, -11], [16, -24], [22, -42], [22.5, -60], [18.5, -80], [12, -98], [5, -112], [0.4, -121]].map(([a, b]) => new T.Vector2(a, b)), shell = k.mesh(new T.LatheGeometry(new T.SplineCurve(prof).getPoints(46), 44), shellM, { to: pupa, order: 6 }); shell.scale.set(1.12, 1.06, 0.72); const goldM = k.skin({ color: "#ffd054", roughness: 0.15, metalness: 0.6, emissive: "#8a5a00", emissiveIntensity: 0.4 }, 0), gd = k.swarm(new T.SphereGeometry(1.9, 12, 10), goldM, 24, { to: pupa }); for (let i = 0; i < 24; i++) { const ring = i < 15, a = ring ? (i / 15) * TAU : ((i - 15) / 9) * TAU, R = ring ? 21.4 : 20, y = ring ? -34 : -74; gd.put(i, Math.cos(a) * R * 1.12, y * 1.06, Math.sin(a) * R * 0.74, [1, 1, 0.8]); } gd.done(); for (const s of [-1, 1]) { const c = k.mesh(new T.ConeGeometry(3.6, 11, 12), shellM, { to: pupa, order: 6 }); c.position.set(s * 11, -17, 6); c.rotation.z = -s * 0.7; } const silk = z.ball(0, 2, 0, 7, 4, 4, z.cloth("#f6f1df"), pupa); void silk; pupa.position.copy(P(330, 44, 272));

      // 蝴蝶
      const wingUp = (x) => { x.beginPath(); x.moveTo(0, 52); x.bezierCurveTo(30, 110, 98, 142, 142, 130); x.bezierCurveTo(156, 125, 156, 108, 146, 94); x.bezierCurveTo(134, 76, 134, 62, 126, 44); x.bezierCurveTo(92, 26, 40, 22, 0, 36); x.closePath(); }, wingLow = (x) => { x.beginPath(); x.moveTo(0, 104); x.bezierCurveTo(40, 100, 92, 104, 114, 84); x.bezierCurveTo(124, 66, 114, 44, 95, 30); x.bezierCurveTo(90, 14, 86, 2, 77, 2); x.bezierCurveTo(70, 4, 74, 18, 68, 26); x.bezierCurveTo(44, 28, 14, 62, 0, 92); x.closePath(); };
      const dress = (path, cxy, base, spots) => (x) => { x.save(); path(x); x.clip(); const q = x.createRadialGradient(0, cxy[1], 6, 0, cxy[1], 170); base.forEach(([a, c]) => q.addColorStop(a, c)); x.fillStyle = q; x.fillRect(-4, -4, 170, 160); x.strokeStyle = "#2a1d18"; x.lineWidth = 2.6; for (const [a, b] of spots) { x.beginPath(); x.moveTo(0, cxy[2]); x.quadraticCurveTo(a * 0.45, mix(cxy[2], b, 0.75), a, b); x.stroke(); } path(x); x.lineWidth = 25; x.stroke(); x.save(); x.translate(cxy[0], cxy[1]); x.scale(0.875, 0.86); x.translate(-cxy[0], -cxy[1]); path(x); x.restore(); x.setLineDash([0.1, 15]); x.lineCap = "round"; x.lineWidth = 6; x.strokeStyle = "#fff4d8"; x.stroke(); x.restore(); };
      const ORANGE = [[0, "#ffd36a"], [0.32, "#f79b34"], [0.75, "#e4602a"], [1, "#d2482a"]], GOLD = [[0, "#ffe9a0"], [0.45, "#ffc542"], [0.8, "#f0932e"], [1, "#df6a2a"]], upD = dress(wingUp, [82, 80, 44], ORANGE, [[142, 128], [148, 104], [136, 78], [126, 46], [84, 26]]), lowD = dress(wingLow, [62, 62, 98], GOLD, [[116, 82], [118, 58], [98, 32], [78, 4], [52, 34]]);
      const wingSet = (to, sc = 1) => { const L = []; for (const s of [-1, 1]) { const H = k.group(to); H.scale.set(s * sc, sc, sc); const low = z.card(126, 108, lowD, { oy: 98, bend: (u, v) => Math.pow(u, 1.6) * 9 - Math.abs(v - 0.5) * 3, to: H }), up = z.card(160, 146, upD, { oy: 44, bend: (u, v) => Math.pow(u, 1.5) * 13 + (v - 0.4) * 4, to: H }); low.position.set(3, 1, -2.4); up.position.set(3, 6, 0); L.push(H); } return L; };
      const C = k.group(), fly = k.group(C), wings = wingSet(fly), dark = z.cloth("#46342a", { roughness: 0.8 }, 1.4), pale = z.cloth("#d9a05a", {}, 1); z.ball(0, 27, 3, 7.4, 7.2, 5, dark, fly); z.ball(0, 9, 3, 8.6, 13.5, 6.4, dark, fly); for (let i = 0; i < 7; i++) z.ball(0, -8 - i * 6.4, 2.6 - i * 0.2, 7.2 - i * 0.72, 4.6, 5.2 - i * 0.5, i % 2 ? pale : dark, fly); for (const s of [-1, 1]) { z.ball(s * 5, 29, 6, 2.6, 3, 2, k.skin({ color: "#0f1614", roughness: 0.1 }, 0), fly); z.limb([[s * 2.6, 32, 3], [s * 11, 47, 5], [s * 25, 61, 6]], (u) => 0.95 - u * 0.2, dark, { to: fly, seg: 14, side: 8 }); z.ball(s * 25.6, 61.6, 6, 2.3, 2.8, 1.8, dark, fly); for (let i = 0; i < 3; i++) z.limb([[s * 6, 14 - i * 6, 6], [s * (22 + i * 2), 12 - i * 11, 11], [s * (28 + i * 3), -4 - i * 13, 10], [s * (35 + i * 3), -8 - i * 14, 9]], (u) => 1.25 - u * 0.5, dark, { to: fly, seg: 16, side: 8, tight: 0.2 }); }
      const mini = k.group(pupa), mw = wingSet(mini, 0.5); mini.position.set(0, -58, 0); z.ball(0, 2, 0, 5.5, 30, 3.4, dark, mini); mw.forEach((h, i) => h.scale.set((i ? 1 : -1) * 0.13, 0.46, 0.06));
      const bloomM = [z.cloth("#f6b8c6", { side: T.DoubleSide }), z.cloth("#fff3f4", { side: T.DoubleSide }), z.cloth("#c9a5dd", { side: T.DoubleSide })], pg = petalGeo(T, 8.4, 25, 4), flowers = [[74, 251, 0, 66], [34, 266, 1, 38], [562, 251, 2, 64], [606, 266, 0, 36]].map(([x, y, c, h], i) => { const G = k.group(), a = P(x, y, y), m = k.group(G), s = z.limb([a, a.clone().add(V(3, h * 0.5, 0)), a.clone().add(V(0, h, 0))], (u) => 2 - u * 0.6, z.cloth("#5f8f48"), { to: G, seg: 12, side: 10 }); void s; m.position.copy(a).add(V(0, h, 3)); for (let j = 0; j < 7; j++) { const p = k.mesh(pg, bloomM[c], { to: m }); p.rotation.z = (j / 7) * TAU; p.rotation.x = -0.1; } z.ball(0, 0, 3, 7, 7, 4, z.cloth("#f2b92e", {}, 2), m); m.scale.z = 0.7; m.userData.o = i; return m; });

      // 蝗蟲的卵：生在土裡，切開來看
      const S = k.group(), top = P(320, 176, 276).y, soilM = k.skin({ color: "#9a6b41", roughness: 0.95 }, 2.4), box = (() => { const q = (a, b, c, e, n, m) => { const G = new T.PlaneGeometry(1, 1, n, m), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), o = a.clone().lerp(b, u).lerp(e.clone().lerp(c, u), v); p.setXYZ(i, o.x, o.y, o.z); } G.computeVertexNormals(); return k.mesh(k.fit(G), soilM, { to: S }); }, bk = 138; q(P(3, 176, 276), P(637, 176, 276), P(637, 277, 276), P(3, 277, 276), 20, 6); return q(P(3, bk, 238), P(637, bk, 238), P(637, 176, 276), P(3, 176, 276), 20, 3); })(); void box; const peb = k.swarm(new T.IcosahedronGeometry(1, 1), k.skin({ color: "#ffffff" }, 1), 90, { to: S }); for (let i = 0; i < 90; i++) { const x = 16 + r() * 608, y = 186 + r() * 84, s = 1.4 + r() * r() * 7, p = P(x, y, 276); if (Math.hypot((x - 320) / 84, (y - 230) / 42) < 1) { peb.hide(i); continue; } peb.put(i, p.x, p.y, 276 - s * 0.15, [s * 1.3, s * 0.8, s * 0.4], 0, 0, r() * 3); peb.tint(i, ["#8a6a48", "#c9ab80", "#75502f", "#b9a68a"][i % 4]); } peb.done();
      const nest = z.ball(P(320, 229, 276).x, P(320, 229, 276).y, 276, 76, 38, 3, z.cloth("#5c3b22", { roughness: 1 }, 2), S, { cast: false }), rim = k.mesh(new T.TorusGeometry(1, 0.05, 10, 60), z.cloth("#b98d5e", {}, 2), { to: S }); rim.position.copy(nest.position).setZ(277); rim.scale.set(77, 39, 60); const rice = Array.from({ length: 13 }, (_, i) => { const w = i < 7 ? 0 : 1, c = w ? i - 7 : i, m = z.ball(0, 0, 0, 7.2, 14.5, 6, k.skin({ color: ["#fff0cf", "#fbe2ac", "#fff6e0"][i % 3], roughness: 0.35 }, 0.3), S), p = P(268 + c * 17.5 + w * 9, 217 + w * 25, 281 + w * 2.4); m.position.copy(p); m.rotation.z = 0.24; m.userData.o = r() * 9; return m; }), sod = k.swarm(new T.ConeGeometry(1.5, 15, 4), k.skin({ color: "#ffffff" }), 260, { to: S }); for (let i = 0; i < 260; i++) { const s = 0.5 + r() * 0.8; sod.put(i, P(12 + r() * 616, 176, 276).x, top + 6 * s, 242 + r() * 32, [1, s, 1], 0, 0, (r() - 0.5) * 0.5); sod.tint(i, ["#7fa856", "#6a9a49", "#9abf69"][i % 3]); } sod.done();

      // 蝗蟲：頭、胸、腹三段，六隻腳都長在胸上；還沒長大的沒有翅膀
      const locust = (big) => {
        const G = k.group(), M = z.cloth(big ? "#8fae4b" : "#a5cc62", { roughness: 0.55 }, 0.8), M2 = z.cloth(big ? "#738f3a" : "#86b04c", {}, 0.8), M3 = z.cloth("#c9b06a", {}, 0.8);
        for (let i = 0; i < 7; i++) z.ball(-18 + i * 17, 54 - i * 1.1, 0, 13.5, 21 - i * 2, 14 - i * 1.4, i % 2 ? M : M2, G); // 腹
        z.ball(-54, 57, 0, 31, 26, 17, M, G); z.limb([[-86, 62, 0], [-62, 83, 0], [-28, 74, 0]], (u) => 8 * Math.sin(Math.PI * (0.18 + 0.66 * u)), M2, { to: G, flat: 1.5 }); // 胸
        const hd = k.group(G); hd.position.set(-90, 62, 0); z.ball(-9, -1, 0, 19, 25, 15, M, hd, { rz: 0.2 }); z.ball(-15, -20, 0, 10, 8, 10, M3, hd); z.ball(-15, 7, 11, 6.4, 8.6, 5, k.skin({ color: "#5b2f1c", roughness: 0.12 }, 0), hd); z.ball(-17, 10, 15.4, 1.6, 2, 1, k.glow("#ffffff", 1.1), hd, { cast: false }); const ant = [0, 1].map((s) => z.limb([[-18, 20, 5 - s * 10], [-40, 42 + s * 10, 7 - s * 12], [-76 + s * 16, 54 + s * 22, 8 - s * 14]], (u) => 1.7 - u * 1.1, M2, { to: hd, seg: 16, side: 8 }));
        const legs = [], leg = (w, m, zz) => z.bone(w, m, G, zz, w * 0.72); for (const s of [1, -1]) { for (let i = 0; i < 2; i++) legs.push({ s, i, a: leg(3.6, M2, s * 14), b: leg(2.7, M2, s * 17), c: leg(2.3, M2, s * 17) }); }
        const hind = [1, -1].map((s) => ({ s, f: z.limb([[0, 0, 0], [30, 0, 0], [62, 0, 0], [78, 0, 0]], (u) => mix(12.5, 4.4, Math.pow(u, 0.7)), M, { to: G, flat: 0.55 }), t: leg(3.1, M3, s * 21), c: leg(2.7, M3, s * 21) })); hind.forEach((h) => (h.f.position.z = h.s * 19));
        const W1 = big ? [1, -1].map((s) => { const m = z.card(196, 46, (x) => { x.beginPath(); x.moveTo(0, 20); x.bezierCurveTo(30, 48, 150, 46, 194, 22); x.bezierCurveTo(170, 4, 40, -2, 0, 20); x.closePath(); x.save(); x.clip(); const q = x.createLinearGradient(0, 0, 0, 46); q.addColorStop(0, "#c2a765"); q.addColorStop(1, "#d9c78a"); x.fillStyle = q; x.fillRect(0, 0, 196, 46); x.strokeStyle = "rgba(96,74,34,.55)"; x.lineWidth = 1.5; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, 21); x.quadraticCurveTo(90, 5 + i * 8, 194, 14 + i * 3.2); x.stroke(); } x.fillStyle = "rgba(94,68,30,.5)"; for (let i = 0; i < 16; i++) { x.beginPath(); x.ellipse(24 + i * 10.6, 22 + Math.sin(i * 2.3) * 10, 4, 2.6, 0, 0, TAU); x.fill(); } x.restore(); }, { oy: 20, bend: (u, v) => -Math.abs(v - 0.5) * 7 }); m.removeFromParent(); G.add(m); m.position.set(-46, 68, s * 15); m.userData.s = s; return m; }) : [1, -1].map((s) => { const m = k.mesh(petalGeo(T, 8, 30, 2), M2, { to: G }); m.position.set(-34, 70, s * 14); m.rotation.z = -1.75; return m; });
        const tags = k.group(G); if (big) [["頭", -128, 142, -100, 82], ["胸", -58, 150, -54, 84], ["腹", 72, 142, 52, 70]].forEach(([t, x, y, a, b]) => { const m = k.text(t, 23, INK, { to: tags }), p = k.pill(36, 34, 3, 8, k.skin({ color: "#fffaf0" }, 0.6), { to: tags }), l = k.tube([V(x, y - 17, 18), V(a, b, 22)], 1.1, k.skin({ color: "#fffaf0" }, 0), { to: tags, straight: true, seg: 1, side: 6 }); m.position.set(x, y, 22.4); p.position.set(x, y, 18); void l; });
        // crouch 0 站著、1 用力蹬出去；t 讓觸角和肚子動一動
        const pose = (kick, open, t) => {
          hd.rotation.z = Math.sin(t * 1.3) * 0.03; ant.forEach((a, i) => (a.rotation.z = Math.sin(t * 2.1 + i * 1.8) * 0.12));
          for (const l of legs) { const x = -66 + l.i * 26, sw = kick * 14, k0 = [x + (l.i ? 0 : -4), 44], k1 = [x - 24 + l.i * 34 + sw, 26 + kick * 14], k2 = [x - 34 + l.i * 46 + sw * 1.6, 3 + kick * 20], k3 = [k2[0] - 11 + l.i * 22, 1.5 + kick * 16]; l.a.set(k0, k1); l.b.set(k1, k2); l.c.set(k2, k3); }
          for (const h of hind) { const a = mix(1.18, -0.42, kick), o = [-22 + (h.s < 0 ? 8 : 0), 50], n = [o[0] + Math.cos(a) * 80, o[1] + Math.sin(a) * 80], b = mix(-1.22, -0.62, kick), e = [n[0] + Math.cos(b) * 88 * mix(1, 0.92, kick), Math.max(mix(2, -40, kick), n[1] + Math.sin(b) * 124)]; h.f.position.set(o[0], o[1], h.s * 19); h.f.rotation.z = a; h.t.set(n, e); h.c.set(e, [e[0] + mix(17, 13, kick), e[1] + mix(-0.5, -9, kick)]); }
          if (big) W1.forEach((m) => { m.rotation.z = -0.05 + open * (0.9 + Math.sin(t * 46) * 0.5) * 0.55; m.rotation.x = open * m.userData.s * (0.6 + Math.sin(t * 46) * 0.45); m.scale.y = 1 + open * 0.8; });
        };
        return { G, pose, tags };
      };
      const L1 = locust(false), L2 = locust(true), dust = k.swarm(new T.IcosahedronGeometry(2.2, 0), z.cloth("#b9ad7a"), 18);

      const tip = Q.tip(d, "點一下牠，就長大一點"), hot = Q.hots(d, [[0, 0, W, 280, () => { const L = [...d.o.figure.querySelectorAll(".sc-seg")].pop(), b = L ? [...L.querySelectorAll("button")] : [], i = b.findIndex((e) => e.getAttribute("aria-pressed") === "true" || e.getAttribute("aria-checked") === "true"); return b[(i + 1) % b.length]; }]]);
      let kind = 0, step = 0, sig = "", age = 0; const vis = { A: 0, B: 0, C: 0, S: 0, L1: 0, L2: 0 }, BITE = Array.from({ length: 15 }, (_, i) => [0.992 - Math.floor(i / 3) * 0.05 - (i % 3 === 2 ? 0.012 : 0), [0.16, 0.84, 0.5][i % 3], 40 + r() * 7]), BT = 0.62, GO = 3.8; let bitten = -1, hx = 0.3, hu = 0;
      const pose = (t, dt) => {
        const on = { A: kind === 0 && step < 2, B: kind === 0 && step === 2, C: kind === 0 && step === 3, S: kind === 1 && step === 0, L1: kind === 1 && step === 1, L2: kind === 1 && step === 2 };
        for (const n in vis) vis[n] = on[n] ? Math.min(1, vis[n] + dt / 0.5) : 0;
        z.pop(A, P(80, 236, 262), vis.A); z.pop(B, P(330, 30, 268), vis.B); z.pop(S, P(320, 276, 258), vis.S); C.visible = vis.C > 0;
        hot.place(); turf.step(t); flowers.forEach((m) => { m.rotation.z = Math.sin(t * 1.1 + m.userData.o) * 0.08; });
        if (A.visible) {
          eggs.visible = step === 0; worm.visible = step === 1; EG.forEach((m, i) => { const w = Math.max(0, Math.sin(t * 0.9 + m.userData.o)) ** 6; m.rotation.z = Math.sin(t * 15 + i) * 0.13 * w; m.scale.y = 13.5 * (1 + 0.03 * Math.sin(t * 2 + i)); });
          const n = step === 1 ? clamp(Math.floor((age - GO) / BT), 0, 15) : 0; if (n !== bitten) (bitten = n), paintLeaf(BITE.slice(0, n));
          if (step === 1) {
            // 先爬到葉子的尖端，再一口一口往回吃：上面一口、下面一口、中間一口
            const go = clamp(age / GO), eat = go >= 1 && n < 15 ? 1 : 0, b = BITE[Math.min(14, n)], tx = go < 1 ? mix(0.33, BITE[0][0] - 0.055, ease(go)) : b[0] - 0.052, tu = go < 1 ? -0.08 : (b[1] - 0.5) * 1.5, wave = go < 1 ? 1 : 0.22, sp = 0.0335, f = dt > 1 ? 1 : Math.min(1, dt * 7); hx = go < 1 ? tx : hx + (tx - hx) * f; hu += (tu - hu) * f;
            const spot = (i) => { const v = hx - i * sp + Math.sin(age * 5.2 - i * 0.75) * 0.006 * wave, lift = 15 + Math.max(0, Math.sin(age * 5.2 - i * 0.75)) * 8 * wave; return leafAt(v, hu * Math.exp(-i * 0.5) - 0.08, lift).add(V(0, 0, 13)); };
            for (let i = 0; i < N; i++) { const p = spot(i + 1), q = spot(i + 0.4), a = Math.atan2(q.y - p.y, q.x - p.x), s = 13.4 - Math.abs(i - 4.5) * 0.55 - (i > 8 ? 1.6 : 0); body.put(i, p.x, p.y, p.z, [s * 0.86, s, s * 0.66], 0, 0, a); } body.done();
            for (let i = 0; i < 16; i++) { const j = [1, 2, 3, 5, 6, 7, 8, 11][i % 8], p = spot(j), s = i < 8 ? 1 : -1, up = Math.max(0, Math.sin(age * 5.2 - j * 0.75)) * wave; feet.put(i, p.x + 1, p.y - 12 + up * 2, p.z + s * 5, [1, 1, 0.8], Math.PI, 0, 0); } feet.done();
            const h = spot(0); head.position.set(h.x + 5 + eat * Math.sin(age * 9) * 1.6, h.y + 3 + eat * (3 + Math.sin(age * 9) * 3.4), h.z + 1); head.rotation.z = (go < 1 ? 0.05 + Math.sin(age * 5.2) * 0.07 : eat ? 0.16 + Math.sin(age * 9) * 0.1 : 0.12 * Math.sin(age * 0.9));
            const e = head.position; CR.forEach((c, i) => { const u = (age * 1.5 + c[0]) % 1; if (!eat) return crumbs.hide(i); crumbs.put(i, e.x + 16 + (c[1] - 0.4) * 34 * u, e.y + 4 + c[2] * 12 * u - 58 * u * u, e.z + 8, 1 - u * 0.5, u * 5, u * 4); }); crumbs.done();
          }
        }
        if (B.visible) { pupa.rotation.z = Math.sin(t * 1.25) * 0.075; const see = ease(clamp(0.5 - 0.72 * Math.cos((age - 0.4) * 0.8))); shellM.opacity = mix(1, 0.52, see); shellM.emissive && shellM.emissive.set("#ffd36a").multiplyScalar(0.12 * see); mini.visible = see > 0.02; mini.rotation.z = Math.sin(t * 2.6) * 0.04 * see; twigs.forEach((m) => { m.rotation.z = m.userData.a + Math.sin(t * 1.4 + m.userData.o) * 0.05; }); }
        if (C.visible) { const e = ease(clamp(age / 1.5)), calmly = clamp((age - 0.6) / 1.4), w = age * 0.55, p = P(320 + Math.sin(w) * 120 * calmly, mix(96, 108 - Math.sin(w * 2) * 22, calmly), 290), flap = 0.5 + 0.5 * Math.sin(age * (7.2 + Math.sin(age * 0.7) * 2.4)), a = mix(1.35, mix(-0.08, 0.98, flap), calmly); fly.position.copy(p).add(V(0, flap * -5, 0)); fly.scale.setScalar(mix(0.24, 0.86, e)); fly.rotation.z = -Math.cos(w) * 0.2 * calmly; fly.rotation.x = -0.12; wings.forEach((h, i) => { h.rotation.y = (i ? -1 : 1) * a; }); }
        if (S.visible) rice.forEach((m, i) => { const w = Math.max(0, Math.sin(t * 0.8 + m.userData.o)) ** 6; m.rotation.z = 0.24 + Math.sin(t * 14 + i) * 0.1 * w; });
        // 跳：蹲、蹬、飛、落地，再轉身跳回來
        let hop = 0, base = [320, 0]; [[L1, vis.L1, 3.1, 0.62, 58, 120], [L2, vis.L2, 6.4, 0.86, 96, 200]].forEach(([b, v, per, sc, H, D], n) => {
          b.G.visible = v > 0; if (!v) return; const big = n === 1, c = Math.floor((age - 1) / per), u = age < 1 ? 0 : ((age - 1) % per) / per, dir = age < 1 || c % 2 === 0 ? 1 : -1, s0 = big ? 0.62 : 0.5, j = clamp((u - s0) / (big ? 0.17 : 0.2)), cr = clamp((u - s0 + 0.07) / 0.07) * (1 - clamp((u - s0) / 0.02)), kick = Math.sin(Math.min(1, j * 1.6) * Math.PI) * (j > 0 && j < 1 ? 1 : 0), land = j >= 1 ? Math.exp(-(u - s0 - (big ? 0.17 : 0.2)) * 60) : 0, x = 320 + dir * (D / 2 - D * ease(j)), spin = clamp((u - 0.9) / 0.1), face = dir * Math.cos(spin * Math.PI), y = 4 * H * j * (1 - j), sy = 1 - cr * 0.1 - land * 0.14;
          b.pose(kick, big ? Math.sin(clamp(j) * Math.PI) : 0, age); const q = sc * (0.5 + 0.5 * Math.min(1, ease(v) * 1.05)); k.stand(b.G, x, 262 - y, 262, [q * (Math.abs(face) < 0.08 ? 0.08 : face), q * sy, q * 0.62]); b.G.rotation.z = 0; const rest = big ? clamp((age - 1.4) / 0.4) * (1 - clamp((u - 0.5) / 0.04)) * (age > 1 && u < 0.04 && c > 0 ? 0 : 1) : 0; b.tags.visible = big && rest > 0.05 && dir > 0; b.tags.scale.setScalar(Math.max(0.01, rest)); if (land > 0.02) (hop = land), (base = [x, 0]);
        });
        for (let i = 0; i < 18; i++) { if (hop < 0.03) { dust.hide(i); continue; } const a = (i / 18) * TAU, q = 1 - hop, p = P(base[0] + Math.cos(a) * (30 + 60 * q), 262, 262); dust.put(i, p.x, 3 + 16 * q * (1 - q) * 2, p.z + Math.sin(a) * 14, hop * 1.4); } dust.done();
      };
      paintLeaf([]);
      return {
        update(s) { const a = Math.max(0, s.seg[0]), b = Math.max(0, s.seg[1] || 0), n = a + "," + b; if (n !== sig) (sig = n), (kind = a), (step = b), (age = 0); if (s.still || calm) this.still(); },
        play(t, dt) { age += dt; pose(tick(dt), dt); return !calm; },
        still() { for (const n in vis) vis[n] = 1; age = [[2, 9.2, 2.7, 4.2], [2, 0.9, 3]][kind][step]; pose(2, 9); },
        dispose() { hot.dispose(); tip.remove(); z.dispose(); leafT.dispose(); bandT.dispose(); k.dispose(); },
      };
    },
  };

  // ---------- 動物的身體：腳、嘴、後腿、鰭，各自在做拿手的事 ----------
  const ANIMAL = {
    ground: 240, floor: "rgb(168,190,120)", paper: "rgb(214,230,230)", tall: 1.08, piece: () => ({ skip: true }),
    show(d, K) {
      const k = kit(d, K), { T, V, P } = k, z = zoo(k, d), r = dice(29), tick = clock(), cloth = z.cloth, W = d.R.w, G0 = k.group(), G1 = k.group(), G2 = k.group(), G3 = k.group(), land = k.group();
      const white = (m, to, x, y, zz, s = 1) => z.ball(x, y, zz, 2.1 * s, 2.3 * s, 1.2 * s, k.glow("#ffffff", 1.15), to, { cast: false }), black = k.skin({ color: "#101a18", roughness: 0.1 }, 0);
      const HILLS = [["#a9c9a4", [[0, 170], [90, 150], [200, 176], [320, 154], [450, 178], [560, 152], [640, 168]]], ["#8fb886", [[0, 200], [120, 186], [260, 208], [380, 192], [520, 210], [640, 194]]]]; z.hills(HILLS, land);
      const turf = z.grass(230, () => true, r, land);
      const plate = (x0, x1, y0, y1, h, col, to) => { const G = new T.PlaneGeometry(1, 1, 30, 4), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const q = d.flat(mix(x0, x1, p.getX(i) + 0.5), mix(y0, y1, 0.5 - p.getY(i)), h); p.setXYZ(i, q[0], h, q[1]); } G.computeVertexNormals(); return k.mesh(k.fit(G), cloth(col, {}, 1.6), { to, cast: false }); };
      // 水：後面一片深的，前面一片淺的，會有光在晃
      const water = (x0, y0, x1, y1, za, zb, to) => { const a = k.sheet(x0, y0, x1, Math.min(y1, za), za, k.shader("void main(){float r=smoothstep(.5,1.,ns(vec2(v.x*7.+v.y*3.+t*.12,t*.2)))*pow(v.y,1.5);gl_FragColor=vec4(mix(vec3(.08,.36,.53),vec3(.34,.71,.83),pow(v.y,.8))+r*.16,.97);}"), { order: 1, to }), b = k.sheet(x0, y0, x1, y1, zb, k.shader("void main(){vec2 q=v*vec2(11.,6.);float a=ns(q+vec2(t*.3,t*.12)),b=ns(q*1.8-vec2(t*.24,0.));float c=smoothstep(.62,.70,a*.6+b*.45)*smoothstep(.80,.70,a*.6+b*.45);vec3 w=mix(vec3(.05,.27,.44),vec3(.22,.58,.74),v.y);gl_FragColor=vec4(w+c*.5*v.y,.12+.10*(1.-v.y)+c*.22*v.y);}"), { order: 7, to }); return { step(t) { a.material.uniforms.t.value = b.material.uniforms.t.value = t; } }; };

      // ---------- 鴨子和雞的腳 ----------
      const X0 = 14, X1 = 312, Y0 = 42, TOP = 62, BOT = 274, ZA = 246, ZB = 277, pond = water(X0, TOP, X1, BOT, ZA, ZB, G0), rimM = k.skin({ color: "#eaf6f8", roughness: 0.1, transparent: true, opacity: 0.85 }, 0), rod = (a, b) => k.tube([a, b], 2.2, rimM, { straight: true, seg: 1, side: 8, to: G0 });
      for (const q of [ZA - 2, ZB + 2]) { rod(P(X0, Y0, ZB).setZ(q), P(X1, Y0, ZB).setZ(q)); rod(P(X0, BOT, ZB).setZ(q), P(X1, BOT, ZB).setZ(q)); for (const x of [X0, X1]) rod(P(x, Y0, ZB).setZ(q), P(x, BOT, ZB).setZ(q)); } for (const x of [X0, X1]) rod(P(x, Y0, ZB).setZ(ZA - 2), P(x, Y0, ZB).setZ(ZB + 2));
      const face = k.mesh(new T.PlaneGeometry(1, 1), k.skin({ color: "#63b0cf", roughness: 0.06, transparent: true, opacity: 0.7 }, 0), { to: G0, cast: false, order: 5 }); { const a = P(X0, TOP, ZB), b = P(X1, TOP, ZB); face.rotation.x = -Math.PI / 2; face.scale.set(b.x - a.x, ZB - ZA, 1); face.position.set((a.x + b.x) / 2, a.y, (ZA + ZB) / 2); }
      plate(3, 637, d.hz + 1, 278, 0.7, "#e2cda0", G0);
      const orange = k.skin({ color: "#f29a3a", roughness: 0.5 }, 0.8), webM = k.skin({ color: "#f8b765", roughness: 0.45, side: T.DoubleSide, transparent: true, opacity: 0.94 }, 0.5), tan = k.skin({ color: "#d9a04a", roughness: 0.55 }, 1.2), claw = k.skin({ color: "#4a3a30", roughness: 0.35 }, 0.2);
      // 一隻腳：origin 在腳趾分開的地方，腳趾往下長
      const toe = (L, w, m, to) => { const G = k.group(to); z.limb([[0, 0, 0], [0, -L * 0.34, 3], [0, -L * 0.7, 3.4], [0, -L, 0]], (u) => w * (1 - u * 0.42) * (1 + 0.13 * Math.cos(u * 19)), m, { to: G, seg: 26 }); const c = k.mesh(new T.ConeGeometry(w * 0.52, w * 1.7, 12), claw, { to: G }); c.rotation.x = Math.PI; c.position.set(0, -L - w * 0.5, 0); return G; };
      const duck = k.group(G0), dLeg = k.group(duck), dFoot = k.group(dLeg), DL = 104, dToes = [-1, 0, 1].map((i) => toe(DL * (i ? 0.96 : 1), 7.6, orange, dFoot)); z.limb([[0, 26, 0], [0, -30, 0], [0, -86, 0]], (u) => 7.6 - u * 1.4 + 1.6 * Math.exp(-(((u - 0.98) / 0.12) ** 2)), orange, { to: dLeg }); dFoot.position.y = -74;
      const NX = 10, NY = 12, wg = new T.BufferGeometry(), wp = new Float32Array((NX + 1) * (NY + 1) * 2 * 3), wi = []; for (let e = 0; e < 2; e++) for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const o = e * (NX + 1) * (NY + 1) + j * (NX + 1) + i; wi.push(o, o + 1, o + NX + 1, o + 1, o + NX + 2, o + NX + 1); } wg.setAttribute("position", new T.BufferAttribute(wp, 3)); wg.setAttribute("uv", new T.BufferAttribute(new Float32Array(wp.length / 3 * 2), 2)); wg.setIndex(wi); const web = k.mesh(wg, webM, { to: dFoot, order: 2 }); web.frustumCulled = false;
      const spread = (a, puff) => { dToes.forEach((q, i) => (q.rotation.z = (i - 1) * a)); let n = 0; for (let e = 0; e < 2; e++) for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = i / NX, v = j / NY, an = mix((e - 1) * a, e * a, u), R = DL * v * (1 - 0.13 * Math.sin(u * Math.PI) * v * v); wp[n++] = Math.sin(an) * R; wp[n++] = -Math.cos(an) * R; wp[n++] = 1.5 + Math.sin(u * Math.PI) * v * puff; } wg.attributes.position.needsUpdate = true; wg.computeVertexNormals(); };
      const down = cloth("#fff6df", {}, 1.6), fluff = (cx, cy, a, b, mats, to, n = 3) => { const geo = Q.leafy(T, 8.6, 25, 0.5, 0.5, 6, 10), S = mats.map((m) => k.swarm(geo, m, 13, { to })), c = mats.map(() => 0); for (let q = 0; q < n; q++) for (let i = 0; i < 13; i++) { const u = (i + (q % 2) * 0.5) / 12.5 - 0.5, w = (i + q) % 3; S[w].put(c[w]++, cx + u * a * 1.9 * (1 - q * 0.1), cy - b * (0.56 - q * 0.26) * Math.sqrt(Math.max(0.08, 1 - 3.4 * u * u)), 15 + q * 5, 1, 0, 0, Math.PI + u * 1.5); } S.forEach((e, i) => { while (c[i] < 13) e.hide(c[i]++); e.done(); }); };
      z.ball(0, 4, 0, 92, 34, 26, down, duck); fluff(0, 6, 88, 33, ["#fff6df", "#fbeecb", "#fffaf0"].map((c) => cloth(c, { side: T.DoubleSide }, 0.6)), duck);
      // 雞：在土上扒，把蟲子和玉米粒扒出來
      const yard = k.group(G0), soilM = k.skin({ color: "#9a6b41", roughness: 0.95 }, 2.4), quad = (a, b, c, e, n, m, to) => { const G = new T.PlaneGeometry(1, 1, n, m), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), o = a.clone().lerp(b, u).lerp(e.clone().lerp(c, u), v); p.setXYZ(i, o.x, o.y, o.z); } G.computeVertexNormals(); return k.mesh(k.fit(G), soilM, { to }); }, SX0 = 328, SX1 = 632, SY = 222; quad(P(SX0, SY, 277), P(SX1, SY, 277), P(SX1, 277, 277), P(SX0, 277, 277), 14, 4, yard); quad(P(SX0, SY - 34, 243), P(SX1, SY - 34, 243), P(SX1, SY, 277), P(SX0, SY, 277), 14, 5, yard); quad(P(SX0, SY - 34, 243), P(SX0, SY, 277), P(SX0, 277, 277), P(SX0, 243, 243), 3, 4, yard);
      const sTop = P(480, SY, 277).y, corn = Array.from({ length: 9 }, (_, i) => { const m = z.ball(0, 0, 0, 5, 4, 3.6, k.skin({ color: i % 3 ? "#f7c640" : "#ffe08a", roughness: 0.35 }, 0.2), yard), p = P(364 + i * 31 + r() * 12, SY - 8 - r() * 20, 262); m.position.set(p.x, sTop + 2.5, 252 + r() * 20); return m; }), bits = k.swarm(new T.IcosahedronGeometry(2.6, 0), k.skin({ color: "#ffffff" }, 1), 70, { to: yard }), BI = Array.from({ length: 70 }, () => [r(), r(), r(), r()]); for (let i = 0; i < 70; i++) bits.tint(i, ["#8a5f3a", "#a87748", "#6f4a2c"][i % 3]);
      const hen = k.group(G0), hLeg = k.group(hen), hFoot = k.group(hLeg), hToes = [-0.62, 0, 0.62].map((a, i) => { const G = toe(i === 1 ? 74 : 66, 6, tan, hFoot); G.rotation.z = a; return G; }), back = toe(34, 5, tan, hFoot); back.rotation.z = 2.5; back.position.z = -4; z.limb([[0, 40, 0], [0, -40, 0], [0, -122, 0]], (u) => 7 - u * 0.8 + 1.4 * Math.exp(-(((u - 0.98) / 0.12) ** 2)) + 0.35 * Math.cos(u * 60), tan, { to: hLeg, seg: 60 }); hFoot.position.y = -120; void hToes;
      z.ball(0, 14, 0, 92, 38, 26, cloth("#b06a38", {}, 1.6), hen); fluff(0, 14, 88, 38, ["#b9713c", "#9a5a2e", "#cd8a4c"].map((c) => cloth(c, { side: T.DoubleSide }, 0.6)), hen);
      const N0 = 230, mote = k.swarm(new T.SphereGeometry(2.3, 10, 8), k.skin({ color: "#e8fbff", roughness: 0.15, emissive: "#8fd4ea", emissiveIntensity: 0.35 }, 0), N0, { to: G0, cast: false }), MO = Array.from({ length: N0 }, () => ({ x: mix(X0 + 12, X1 - 12, r()), y: mix(TOP + 12, BOT - 8, r()), z: r(), u: 0, v: 0, s: 0.45 + r() * 0.75 }));
      z.sign("鴨子：有蹼", 163, 264, 322, 20, G0); z.sign("雞：腳趾分開", 480, 264, 322, 20, G0);

      // ---------- 老鷹和麻雀的嘴 ----------
      // 一排一排疊上去的羽毛：c(t) 是脖子的中心，R(t) 是半徑
      const coat = (to, c, R, rows, n, t0, t1, cols, w, l) => { const mats = cols.map((q) => cloth(q, { side: T.DoubleSide }, 0.5)), geo = Q.leafy(T, w, l, 0.7, 0.2, 6, 10), a = V(0, 0, 0), b = V(0, 0, 0), M = new T.Matrix4(), S = mats.map((m) => k.swarm(geo, m, Math.ceil((rows * (n + 1)) / mats.length) + 2, { to })), cnt = S.map(() => 0); for (let q = 0; q < rows; q++) { const t = mix(t0, t1, q / (rows - 1)); c(t, a); c(Math.max(0, t - 0.05), b); const dn = b.clone().sub(a).normalize(); for (let i = 0; i <= n; i++) { const f = ((i + (q % 2) * 0.5) / n - 0.5) * 3.5, sd = V(-dn.y, dn.x, 0), out = sd.clone().multiplyScalar(Math.sin(f)).add(V(0, 0, Math.cos(f))), p = a.clone().addScaledVector(out, R(t) * 0.97), y = dn.clone().addScaledVector(out, 0.2).normalize(), x = V(0, 0, 0).crossVectors(y, out).normalize(), zz = V(0, 0, 0).crossVectors(x, y); M.makeBasis(x, y, zz).setPosition(p); const g1 = (i * 7 + q * 3) % S.length; S[g1].m.setMatrixAt(cnt[g1]++, M); } } S.forEach((q, i) => { while (cnt[i] < q.n) q.hide(cnt[i]++); q.done(); }); };
      const eagle = k.group(G1), eN = k.group(eagle), snow = cloth("#fffdf4", {}, 1.2), gold = k.skin({ color: "#ffffff", vertexColors: true, roughness: 0.3 }, 0.3), ramp = (list) => { const L = list.map(([u, c]) => [u, new T.Color(c)]); return (u, c) => { let i = 0; while (i < L.length - 2 && u > L[i + 1][0]) i++; c.copy(L[i][1]).lerp(L[i + 1][1], clamp((u - L[i][0]) / (L[i + 1][0] - L[i][0]))); }; }, eC = (t, o) => o.set(mix(10, 50, Math.pow(t, 0.8)), mix(-8, 122, t), 0);
      z.limb([[10, -10, 0], [22, 40, 0], [44, 100, 0]], (u) => mix(60, 47, u), snow, { to: eN, flat: 0.8, side: 30 }); z.ball(50, 118, 0, 52, 48, 40, snow, eN); coat(eN, eC, (t) => mix(61, 49, t), 9, 15, 0.04, 0.9, ["#fffdf4", "#f6efe0", "#fff8ea"], 10, 33); coat(eN, eC, (t) => mix(64, 60, t), 2, 15, 0.0, 0.1, ["#5b4231", "#6d5140", "#4a3527"], 11, 38);
      const beakTint = ramp([[0, "#ffd45c"], [0.55, "#f8b62f"], [0.86, "#d98a24"], [1, "#5d4630"]]); z.limb([[86, 124, 0], [128, 141, 0], [170, 130, 0], [195, 100, 0], [199, 62, 0]], (u) => (u < 0.55 ? 28 - u * 9 : 23 * Math.pow(Math.max(0, 1 - (u - 0.55) / 0.45), 0.72) + 0.6), gold, { to: eN, flat: 0.74, seg: 60, side: 26, tint: beakTint }); z.ball(94, 124, 0, 12, 29, 24, k.skin({ color: "#ffd96b", roughness: 0.4 }, 0.6), eN, { rz: 0.1 }); z.ball(122, 148, 17, 5.4, 2.8, 3, claw, eN, { rz: 0.3 });
      const jaw = k.group(eN); jaw.position.set(90, 106, 0); z.limb([[-4, 0, 0], [34, -5, 0], [66, -4, 0], [82, -3, 0]], (u) => mix(14.5, 1.2, Math.pow(u, 1.5)), k.skin({ color: "#eda92c", roughness: 0.35 }, 0.3), { to: jaw, flat: 0.78 }); z.ball(24, 3, 0, 32, 5, 11, k.skin({ color: "#a33a35", roughness: 0.3 }, 0), jaw);
      z.ball(80, 124, 33, 12.5, 12.5, 8, k.skin({ color: "#f7c437", roughness: 0.15 }, 0), eN); z.ball(83, 124, 39, 7, 7, 4, black, eN); white(0, eN, 80, 128, 43); z.ball(76, 142, 33, 32, 6.8, 11, cloth("#5b4231", {}, 1), eN, { rz: -0.3 });
      const meat = k.group(G1), beef = k.skin({ color: "#b9473a", roughness: 0.6 }, 1.2), fat = k.skin({ color: "#fbe6d2", roughness: 0.55 }, 0.8); z.limb([[-46, 16, 0], [-26, 24, 0], [4, 25, 0], [30, 18, 0]], (u) => 21 * Math.pow(Math.sin(Math.PI * (0.1 + u * 0.84)), 0.6), beef, { to: meat, flat: 0.95, side: 22 }); z.limb([[-50, 12, 4], [-28, 12, 13], [4, 11, 14], [34, 11, 5]], (u) => 8 * Math.pow(Math.sin(Math.PI * (0.08 + u * 0.86)), 0.7), fat, { to: meat }); for (const [x, y, a, l] of [[-22, 30, 0.2, 13], [2, 32, -0.15, 15], [-6, 24, 0.05, 11]]) z.ball(x, y, 15, l, 1.7, 5, fat, meat, { rz: a }); z.limb([[24, 18, 0], [48, 22, 0], [64, 27, 0]], (u) => 5.6 + 3.8 * Math.exp(-(((u - 1) / 0.16) ** 2)), k.skin({ color: "#fff6e6", roughness: 0.4 }, 0.4), { to: meat }); const strip = z.bone(5, beef, G1, 0, 3.6);
      const bird = k.group(G1), bN = k.group(bird), brown = cloth("#a9764a", {}, 1.2), bC = (t, o) => o.set(mix(0, 22, t), mix(-8, 62, t), 0); z.limb([[-2, -10, 0], [8, 26, 0], [22, 58, 0]], (u) => mix(42, 36, u), brown, { to: bN, flat: 0.82, side: 26 }); z.ball(28, 60, 0, 42, 37, 31, brown, bN); coat(bN, bC, (t) => mix(43, 38, t), 7, 13, 0.02, 0.86, ["#b98457", "#9a693f", "#c99a6c", "#8a5c37"], 7.4, 24); { const c = k.mesh(new T.SphereGeometry(1, 40, 16, 0, TAU, 0, 1.12), cloth("#7b4c2c", { side: T.DoubleSide }, 1.2), { to: bN }); c.position.set(28, 60, 0); c.scale.set(43.4, 38.2, 32.2); c.rotation.z = 0.1; } z.ball(42, 50, 19, 19, 15, 13, cloth("#f6ead6", {}, 1), bN); z.ball(58, 36, 9, 14, 13, 16, cloth("#2f2622", {}, 1), bN); z.ball(52, 63, 27, 14, 3, 4, cloth("#2f2622", {}, 1), bN, { rz: -0.1 }); z.ball(48, 66, 27, 6, 6.4, 5, black, bN); white(0, bN, 46.4, 68.4, 32, 0.8);
      z.limb([[60, 58, 0], [82, 55, 0], [103, 49, 0]], (u) => mix(12.5, 0.8, Math.pow(u, 0.85)), k.skin({ color: "#6b5440", roughness: 0.35 }, 0.3), { to: bN, flat: 0.9 }); const bill = k.group(bN); bill.position.set(60, 48, 0); z.limb([[0, 0, 0], [18, 0, 0], [35, 1, 0]], (u) => mix(7.6, 0.6, u), k.skin({ color: "#8a6e54", roughness: 0.35 }, 0.3), { to: bill, flat: 0.9 });
      const seeds = Array.from({ length: 13 }, (_, i) => { const m = z.ball(0, 0, 0, 5.2, 3, 3, k.skin({ color: i % 2 ? "#e9d3a0" : "#d6b06c", roughness: 0.4 }, 0.3), G1), p = d.flat(532 + (i % 7) * 10 + r() * 6, 252 + (i % 3) * 9, 2.4); m.position.set(p[0], 2.6, p[1]); m.rotation.y = r() * 3; m.userData.p = p; return m; });
      z.sign("老鷹：像鉤子", 146, 260, 306, 20, G1); z.sign("麻雀：短短的", 462, 260, 300, 20, G1);

      // ---------- 兔子：後腿用力蹬 ----------
      const bun = k.group(G2), fur = cloth("#eadfcd", {}, 1.6), fur2 = cloth("#f8f0e2", {}, 1.6), pink = cloth("#f2b6ae", { side: T.DoubleSide }, 0.6), redM = [k.skin({ color: "#dd5236", roughness: 0.65 }, 1.4), k.skin({ color: "#b8432c", roughness: 0.7 }, 1.4)], trunk = k.group(bun);
      z.ball(46, 72, 0, 78, 47, 38, fur, trunk, { rz: 0.08 }); z.ball(2, 66, 0, 52, 49, 37, fur, trunk); z.ball(98, 66, 0, 38, 41, 31, fur, trunk); z.ball(108, 52, 6, 24, 26, 25, fur2, trunk); const tail = z.ball(-52, 74, 0, 17, 16, 14, fur2, trunk), tf = k.swarm(new T.SphereGeometry(6, 10, 8), fur2, 26, { to: trunk }); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - (i / 25) * 2, q = Math.sqrt(1 - y * y); tf.put(i, -52 + Math.cos(a) * q * 13, 74 + y * 12, Math.sin(a) * q * 11, 0.8 + (i % 3) * 0.14); } tf.done(); void tail;
      const hd = k.group(trunk); hd.position.set(146, 116, 0); z.ball(0, 0, 0, 40, 33, 27, fur, hd, { rz: -0.1 }); z.ball(27, -9, 0, 20, 16, 18, fur2, hd); z.ball(45, -5, 0, 4.4, 3.4, 4.6, pink, hd); z.ball(15, 7, 23, 6.6, 7.4, 5, black, hd); white(0, hd, 13, 10.4, 28); z.ball(12, -11, 24, 7.5, 5, 3, pink, hd, { cast: false }); for (let i = 0; i < 3; i++) z.limb([[34, -8 - i * 3, 15], [50, -9 - i * 6, 24], [64, -6 - i * 10, 27]], (u) => 0.7 - u * 0.4, cloth("#fffdf6"), { to: hd, seg: 8, side: 6 }); const ears = [0, 1].map((i) => { const E = k.group(hd), o = k.mesh(Q.leafy(T, 14.5, 84, 0.9, 0.3), cloth("#eadfcd", { side: T.DoubleSide }, 1.4), { to: E }), q = k.mesh(Q.leafy(T, 8.4, 64, 0.9, 0.3), pink, { to: E }); q.position.set(0, 8, 2.6); void o; E.position.set(-12 + i * 5, 25, 9 - i * 20); return E; });
      const arm = [1, 0].map((n) => ({ a: z.bone(11, fur, bun, n ? 17 : -17, 9), b: z.bone(9, fur, bun, n ? 17 : -17, 7.5), c: z.bone(7.8, fur2, bun, n ? 17 : -17, 7) })), hip = [1, 0].map((n) => { const q = n ? 31 : -29, m = redM[n ? 0 : 1], th = k.mesh(new T.SphereGeometry(1, 36, 24), m, { to: bun }); th.position.z = q; return { q, th, s: z.bone(12.5, m, bun, q, 9.5), f: z.bone(9.6, m, bun, q, 8.4) }; });
      const far = Array.from({ length: 9 }, (_, i) => { const G = k.group(G2), kind = i % 3; if (kind === 1) z.ball(0, 5, 0, 13 + r() * 8, 8, 8, cloth("#b9b3a2", {}, 1.6), G); else { z.limb([[0, 0, 0], [2, 14, 0], [0, 30, 0]], (u) => 1.8 - u * 0.6, cloth("#5f8f48"), { to: G, seg: 10, side: 8 }); const f = k.group(G); f.position.set(0, 30, 3); f.scale.z = 0.7; const m = cloth(["#f6b8c6", "#fff3f4", "#c9a5dd"][i % 3 === 0 ? (i / 3) % 3 : 1], { side: T.DoubleSide }), pg = petalGeo(T, 7, 20, 3); for (let j = 0; j < 7; j++) { const p = k.mesh(pg, m, { to: f }); p.rotation.z = (j / 7) * TAU; } z.ball(0, 0, 3, 6, 6, 4, cloth("#f2b92e", {}, 2), f); } G.userData = { x: i * 78 + r() * 30, y: kind === 1 ? 250 + r() * 10 : 246 + (i % 2) * 24 }; return G; });
      const dots = k.swarm(new T.SphereGeometry(3, 12, 10), k.skin({ color: "#dd5236", emissive: "#dd5236", emissiveIntensity: 0.25 }, 0), 46, { to: G2, cast: false }), trail = []; z.sign("紅色的是後腿", 104, 74, 252, 21, G2);
      // 後腿三節的方向（從水平算起）：縮著、蹬直
      const LEG = [44, 56, 60], BENT = [-0.5, -2.66, -0.06], LONG = [-2.2, -2.5, -2.72], HOP = 1.25;

      // ---------- 魚：鰭在推水、轉彎 ----------
      const sea = water(4, 2, 636, 238, d.hz + 2, 296, G3); plate(3, 637, d.hz + 1, 278, 0.7, "#e6d2a0", G3); const peb = k.swarm(new T.IcosahedronGeometry(5, 1), k.skin({ color: "#ffffff" }), 80, { to: G3 }); for (let i = 0; i < 80; i++) { const p = d.flat(10 + r() * 620, 246 + r() * 30, 0), s = 0.4 + r() * 0.9; peb.put(i, p[0], 2.4, p[1], [s * 1.3, s * 0.7, s], 0, r() * 3); peb.tint(i, ["#efe0b8", "#cdb58a", "#bdb8a8", "#d98f6a"][i % 4]); } peb.done();
      const weed = [[40, 120, "#4f8f5a"], [66, 90, "#6fae6a"], [92, 64, "#3f7f55"], [566, 84, "#6fae6a"], [592, 132, "#4f8f5a"], [614, 100, "#3f7f55"]].map(([x, h, c], i) => { const G = k.group(G3), m = cloth(c, { side: T.DoubleSide }, 0.6), L = Array.from({ length: Math.round(h / 17) }, (_, j) => { const q = k.mesh(Q.leafy(T, 7, 34, 0.6, 0.5, 6, 12), m, { to: G }); q.position.set(0, j * 17, 0); q.userData = { s: j % 2 ? 1 : -1, j }; return q; }); G.position.copy(P(x, 256, 256)); G.userData = { L, o: i }; return G; });
      const FL = 268, NU = 64, NR = 28, prof = [[0, 0.5], [0.03, 13], [0.1, 27], [0.22, 42], [0.4, 51], [0.58, 45], [0.76, 27], [0.9, 13], [1, 11]], PH = (u) => { let i = 0; while (i < prof.length - 2 && u > prof[i + 1][0]) i++; const a = prof[Math.max(0, i - 1)], b = prof[i], c = prof[i + 1], e = prof[Math.min(prof.length - 1, i + 2)], t = (u - b[0]) / (c[0] - b[0]), m1 = ((c[1] - a[1]) / (c[0] - a[0] || 1)) * (c[0] - b[0]), m2 = ((e[1] - b[1]) / (e[0] - b[0])) * (c[0] - b[0]), t2 = t * t, t3 = t2 * t; return Math.max(0.4, (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m2); };
      const sk = document.createElement("canvas"); sk.width = 1024; sk.height = 512; const sx = sk.getContext("2d"), skT = new T.CanvasTexture(sk); skT.colorSpace = T.SRGBColorSpace; skT.anisotropy = 4; { const q = sx.createLinearGradient(0, 0, 0, 512); [[0, "#4f86a3"], [0.14, "#6fa3ba"], [0.3, "#9cc4d0"], [0.42, "#e6eee4"], [0.5, "#f6f1e0"], [0.58, "#e6eee4"], [0.7, "#9cc4d0"], [0.86, "#6fa3ba"], [1, "#4f86a3"]].forEach(([a, c]) => q.addColorStop(a, c)); sx.fillStyle = q; sx.fillRect(0, 0, 1024, 512); sx.lineWidth = 2.2; for (let i = 0; i < 26; i++) for (let j = 0; j < 27; j++) { const x = 270 + i * 27 + (j % 2) * 13.5, y = j * 19; if (x > 968) continue; sx.strokeStyle = "rgba(38,76,96,.34)"; sx.beginPath(); sx.arc(x, y, 14, -1.25, 1.25); sx.stroke(); sx.strokeStyle = "rgba(255,255,255,.3)"; sx.beginPath(); sx.arc(x - 2, y, 14, -1.1, 1.1); sx.stroke(); } sx.strokeStyle = "rgba(30,62,80,.8)"; sx.lineWidth = 7; for (const c of [128, 384]) { sx.beginPath(); sx.arc(178, c, 84, -1.0, 1.0); sx.stroke(); } skT.needsUpdate = true; }
      const fish = k.group(G3), fg = new T.PlaneGeometry(1, 1, NU, NR), fp = fg.attributes.position, fu = fg.attributes.uv, FV = Array.from({ length: fp.count }, (_, i) => { const u = fu.getX(i), a = fu.getY(i) * TAU, h = PH(u); fu.setXY(i, u, fu.getY(i)); return [142 - u * FL, Math.cos(a) * h * (Math.cos(a) < 0 ? 0.94 : 1), Math.sin(a) * h * 0.46, u]; }); k.mesh(fg, k.skin({ map: skT, roughness: 0.28, side: T.DoubleSide }, 0.25), { to: fish }).frustumCulled = false;
      const ray = (path, w, h, ox, oy, fan) => (x) => { x.save(); path(x); x.clip(); const q = x.createLinearGradient(0, 0, w, h); q.addColorStop(0, "#e0432a"); q.addColorStop(1, "#ff8460"); x.fillStyle = q; x.fillRect(-2, -2, w + 4, h + 4); x.strokeStyle = "rgba(110,24,8,.5)"; x.lineWidth = 1.8; for (let i = 0; i < 15; i++) { const [a, b, c, e] = fan(i / 14); x.beginPath(); x.moveTo(a, b); x.lineTo(c, e); x.stroke(); } x.lineWidth = 5; x.strokeStyle = "rgba(255,214,190,.55)"; path(x); x.stroke(); x.restore(); };
      const pTail = (x) => { x.beginPath(); x.moveTo(96, 62); x.bezierCurveTo(70, 82, 34, 110, 3, 132); x.bezierCurveTo(20, 100, 24, 84, 22, 66); x.bezierCurveTo(24, 48, 20, 30, 3, 0); x.bezierCurveTo(34, 20, 70, 44, 96, 62); x.closePath(); }, pTop = (x) => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(6, 30, 30, 50, 62, 47); x.bezierCurveTo(92, 44, 112, 22, 124, 0); x.closePath(); }, pLow = (x) => { x.beginPath(); x.moveTo(0, 38); x.bezierCurveTo(4, 14, 12, 4, 26, 1); x.bezierCurveTo(44, 8, 62, 24, 70, 38); x.closePath(); }, pSide = (x) => { x.beginPath(); x.moveTo(74, 34); x.bezierCurveTo(52, 46, 16, 46, 2, 22); x.bezierCurveTo(10, 4, 44, 0, 74, 22); x.closePath(); };
      const fins = [
        { m: z.card(98, 134, ray(pTail, 98, 134, 0, 0, (u) => [96, 62, 0, u * 134]), { ox: 96, oy: 66, to: fish, n: 10 }), x: -122, y: 0, zz: 0 },
        { m: z.card(126, 50, ray(pTop, 126, 50, 0, 0, (u) => [u * 118 + 4, 0, u * 96 + 6, 52]), { ox: 62, oy: 4, to: fish, n: 8 }), x: 14, y: 45, zz: 0 },
        { m: z.card(72, 40, ray(pLow, 72, 40, 0, 0, (u) => [u * 66 + 3, 38, u * 40 + 6, 0]), { ox: 36, oy: 36, to: fish, n: 8 }), x: 34, y: -42, zz: 0 },
        { m: z.card(72, 40, ray(pLow, 72, 40, 0, 0, (u) => [u * 66 + 3, 38, u * 40 + 6, 0]), { ox: 36, oy: 36, to: fish, n: 8 }), x: -52, y: -27, zz: 0, s: 0.72 },
        { m: z.card(76, 48, ray(pSide, 76, 48, 0, 0, (u) => [74, 28, 2, u * 46]), { ox: 73, oy: 28, to: fish, n: 8 }), x: 66, y: -13, zz: 21, side: 1 },
      ];
      const eye = k.group(fish); z.ball(0, 0, 0, 10, 10, 5, k.skin({ color: "#fdf6e0", roughness: 0.15 }, 0), eye); z.ball(1, 0, 3.4, 6.4, 6.6, 3.2, black, eye); white(0, eye, -1, 3, 6.6, 0.9); const lip = z.limb([[139, -8, 3], [128, -12, 9], [117, -11, 14]], () => 1.3, k.skin({ color: "#2b4c5c" }, 0), { to: fish, seg: 10, side: 8 }); void lip;
      const bub = k.swarm(new T.SphereGeometry(4, 14, 10), k.skin({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.72 }, 0), 22, { to: G3, cast: false, order: 6 }), BU = Array.from({ length: 22 }, () => [r(), r(), r()]);
      const small = Array.from({ length: 6 }, (_, i) => { const col = ["#f7c640", "#f08a3a", "#f3efe0"][i % 3], m = z.card(40, 20, (x) => { x.fillStyle = col; x.beginPath(); x.moveTo(12, 10); x.lineTo(1, 19); x.lineTo(4, 10); x.lineTo(1, 1); x.closePath(); x.fill(); x.beginPath(); x.ellipse(24, 10, 15, 7.6, 0, 0, TAU); x.fill(); x.fillStyle = "rgba(255,255,255,.6)"; x.fillRect(22, 3, 3.4, 14); x.fillStyle = "#14211d"; x.beginPath(); x.arc(33, 12, 1.7, 0, TAU); x.fill(); }, { ox: 20, oy: 10, to: G3, n: 4 }); m.userData = { y: 40 + i * 27 + r() * 12, v: 24 + r() * 20, o: r() * 700, s: 0.7 + r() * 0.5 }; return m; });
      z.sign("紅色的都是鰭", 100, 42, 300, 21, G3);

      let sel = 0, age = 0, was = -1, last = 0; const vis = [0, 0, 0, 0], GR = [G0, G1, G2, G3], PV = [P(320, 250, 262), P(320, 262, 262), P(300, 262, 262), P(320, 150, 262)];
      const seg = (a, l, o) => [o[0] + Math.cos(a) * l, o[1] + Math.sin(a) * l];
      const pose = (t, dt) => {
        GR.forEach((G, i) => { vis[i] = i === sel ? Math.min(1, vis[i] + dt / 0.45) : 0; z.pop(G, PV[i], vis[i]); }); land.visible = sel === 1 || sel === 2;
        if (sel === 0) {
          pond.step(t); const u = (t / 1.9) % 1, go = u < 0.42, w = go ? ease(u / 0.42) : 1 - ease((u - 0.42) / 0.58), a = mix(-0.72, 0.86, w), open = go ? Math.min(1, u / 0.08) : Math.max(0, 1 - (u - 0.42) / 0.12), sp = mix(0.17, 0.64, open), bob = Math.sin((t / 1.9) * TAU) * 2.5;
          k.stand(duck, 163, 44 - bob, 262, [1, 1, 0.6]); dLeg.rotation.x = -a * 0.5; dFoot.rotation.x = -a * 0.42; spread(sp, go ? -13 : 5);
          // 蹼打開的時候，水真的被推著走
          const cx = 163, cy = 178 + Math.max(0, a) * 26, push = go ? Math.sin((u / 0.42) * Math.PI) : 0;
          MO.forEach((e, i) => { const q = (e.x - cx) / 62, y = (e.y - cy) / 58, n = Math.exp(-(q * q + y * y)); e.v += push * n * 520 * dt; e.u += push * n * q * 330 * dt; e.v += Math.sin(t * 0.8 + i) * 2.4 * dt - (e.y - 168) * 0.02 * dt; const f = Math.exp(-dt * 1.7); e.u *= f; e.v *= f; e.x += e.u * dt; e.y += e.v * dt; if (e.x < X0 + 8) (e.x = X0 + 8), (e.u *= -0.4); if (e.x > X1 - 8) (e.x = X1 - 8), (e.u *= -0.4); if (e.y > BOT - 6) (e.y = TOP + 10 + r() * 30), (e.v = 0), (e.x = mix(X0 + 12, X1 - 12, r())); if (e.y < TOP + 6) e.y = TOP + 6; const w1 = Math.min(1, Math.hypot(e.u, e.v) / 120), s = e.s * (1 + 0.35 * w1); mote.at(i, P(e.x, e.y, mix(ZA + 4, ZB - 3, e.z)), [s * 0.82, s * (0.9 + 0.9 * w1), s * 0.5], 0, 0, Math.atan2(e.u, e.v)); }); mote.done();
          const h = (t / 2.3 + 0.3) % 1, lift = h < 0.3 ? Math.sin((h / 0.3) * Math.PI * 0.5) : h < 0.42 ? 1 - ease((h - 0.3) / 0.12) : 0, drag = h < 0.42 ? 0 : h < 0.68 ? ease((h - 0.42) / 0.26) : 1 - ease((h - 0.68) / 0.32), hb = Math.sin((t / 2.3) * TAU) * 1.5;
          k.stand(hen, 480, 16 - lift * 30 - hb, 262, [1, 1, 0.6]); hLeg.rotation.x = -mix(-0.36, 0.42, drag) * (1 - lift * 0.5); hFoot.rotation.x = -mix(-0.2, 0.5, drag) + lift * 0.5;
          const fl = h > 0.42 ? (h - 0.42) / 0.5 : -1; BI.forEach((e, i) => { const q = fl * 1.15 - e[3] * 0.3; if (q < 0 || q > 1) return bits.hide(i); const x = 480 + (e[0] - 0.5) * (60 + 230 * q), y = sTop + 3 + 175 * (0.35 + e[1] * 0.65) * q - 250 * q * q * (0.6 + e[1] * 0.4); y < 1 ? bits.hide(i) : bits.put(i, P(x, SY, 277).x, y, 266 + e[2] * 46 * q, 0.6 + e[2] * 0.9, q * 6 + i, q * 5); }); bits.done(); corn.forEach((m, i) => { const q = clamp(fl * 1.6 - (i % 3) * 0.1), j = fl > 0 && q < 1 ? Math.sin(q * Math.PI) * (6 + (i % 4) * 5) : 0; m.position.y = sTop + 2.5 + j; m.rotation.z = j * 0.2; });
        }
        if (sel === 1) {
          const u = (t / 5.4) % 1, S = (a, b) => ease(clamp((u - a) / (b - a))), dn = S(0.1, 0.24) - S(0.34, 0.56), pull = S(0.34, 0.56), tug = u > 0.32 && u < 0.5 ? Math.sin(t * 24) * 0.014 : 0, a = -0.2 * dn + 0.05 * S(0.5, 0.58) * (1 - S(0.7, 0.9)) + tug + Math.sin(t * 0.9) * 0.012, op = S(0.08, 0.2) * (1 - S(0.27, 0.32)) + (u > 0.62 && u < 0.86 ? Math.abs(Math.sin((u - 0.62) * 52)) * 0.34 : 0);
          k.stand(eagle, 112, 236, 262, [1, 1, 0.62]); eN.rotation.z = a; jaw.rotation.z = -0.04 - 0.36 * op; k.stand(meat, 318, 262, 262, [1, 1, 0.62]); meat.children.forEach((q) => void q);
          const c = Math.cos(a), s = Math.sin(a), bx = 112 + 198 * c - 60 * s, by = 236 - (198 * s + 60 * c), on = u > 0.29 && u < 0.78, snap = u > 0.555, A = P(bx, by, 264), B = P(312, 262 - 24, 264), eat = snap ? S(0.6, 0.78) : 0, end = snap ? [A.x - 5, A.y - mix(40, 5, eat)] : [B.x, B.y]; [strip].forEach((q) => q.set([A.x, A.y + 5], on ? end : [A.x, A.y + 4])); G1.children.forEach((q) => void q); stripShow(on, 264); void pull;
          const v = (t / 3.3) % 1, pk = v < 0.42 ? Math.max(0, Math.sin((v / 0.42) * Math.PI * 3)) ** 1.5 * (Math.floor((v / 0.42) * 3) % 2 === 0 ? 1 : 1) : 0, hop2 = Math.floor(t / 3.3) % 13; k.stand(bird, 440, 238, 262, [1, 1, 0.62]); bN.rotation.z = -0.36 * pk + (v > 0.5 ? Math.sin((v - 0.5) * 9) * 0.04 : 0); bill.rotation.z = -0.24 * (v < 0.42 ? 1 - pk : 0.0); seeds.forEach((m, i) => { const w = i === hop2 && v < 0.42 ? pk : 0; m.position.set(m.userData.p[0], 2.6 + w * 7, m.userData.p[1]); m.scale.setScalar(1).multiply(V(5.2, 3, 3)).multiplyScalar(i === hop2 && v > 0.3 && v < 0.94 ? 0.001 : 1); });
        }
        if (sel === 2) {
          const c = Math.floor(t / HOP), u = (t / HOP) % 1, S = (a, b) => ease(clamp((u - a) / (b - a))), air = clamp((u - 0.27) / 0.5), up = 4 * air * (1 - air), D = 236, run = ease(clamp((u - 0.22) / 0.56)), dist = (c + run) * D, crouch = S(0.02, 0.16) * (1 - S(0.2, 0.3)) + S(0.74, 0.82) * (1 - S(0.84, 1)), str = S(0.2, 0.33) * (1 - S(0.42, 0.72)), y = up * 60 - crouch * 9, tilt = S(0.18, 0.32) * 0.26 - S(0.4, 0.74) * 0.44 + S(0.76, 0.96) * 0.18;
          k.stand(bun, 242 + up * 20, 262, 262, [0.84, 0.84, 0.55]); trunk.position.set(0, y, 0); trunk.rotation.z = tilt; hd.rotation.z = -tilt * 0.75 + Math.sin(t * 2) * 0.02; ears.forEach((e, i) => { e.rotation.z = 0.16 - i * 0.26 + up * 0.62 + crouch * 0.3 + Math.sin(t * 5 + i) * 0.03; });
          const T1 = (p) => { const s = Math.sin(tilt), q = Math.cos(tilt); return [p[0] * q - p[1] * s, p[0] * s + p[1] * q + y]; }, H = T1([-4, 60]), AN = LEG.map((_, i) => mix(BENT[i], LONG[i], i === 2 ? Math.pow(str, 1.2) : str)), K1 = seg(AN[0], LEG[0], H), A1 = seg(AN[1], LEG[1], K1), low = air > 0 && air < 1 ? -99 : 9.6; if (A1[1] < low) A1[1] = low; const F1 = seg(AN[2], LEG[2], A1); if (F1[1] < 8 && low > 0) F1[1] = 8;
          hip.forEach(({ q, th, s: s1, f }) => { th.position.set((H[0] + K1[0]) / 2, (H[1] + K1[1]) / 2, q); th.rotation.z = Math.atan2(K1[1] - H[1], K1[0] - H[0]); th.scale.set(44, 27, 15); s1.set(K1, A1); f.set(A1, F1); });
          const SH = T1([100, 52]), reach = up * 0.5 + S(0.5, 0.78) * (1 - S(0.8, 0.96)) * 0.7; arm.forEach((m, i) => { const e = i ? 6 : 0, k1 = [SH[0] + 4 + reach * 26 + e, SH[1] - 27 + reach * 10], k2 = [k1[0] + 2 + reach * 24, Math.max(6.5, k1[1] - 27 + reach * 8)]; m.a.set(SH, k1); m.b.set(k1, k2); m.c.set(k2, [k2[0] + 11, Math.max(6, k2[1] - 1.5)]); });
          turf.step(t, dist); far.forEach((G) => { const e = G.userData, x = ((((e.x - dist) % 760) + 760) % 760) - 60, p = d.flat(clamp(x, -40, 690), e.y, 0); G.visible = x > 14 && x < 626; G.position.set(p[0], 0, p[1]); });
          if (air > 0 && air < 1 && t - last > 0.045) { last = t; trail.push([dist + 242, y + 50]); if (trail.length > 46) trail.shift(); } for (let i = 0; i < 46; i++) { const e = trail[i]; if (!e) { dots.hide(i); continue; } const x = e[0] - dist; x < 12 || x > 242 ? dots.hide(i) : dots.at(i, P(x, 262 - e[1] * 0.84, 246), 0.55 + 0.45 * clamp((x - 12) / 200)); } dots.done();
        }
        if (sel === 3) {
          sea.step(t); const w = t * 5.2, B = (x) => { const u = clamp((142 - x) / FL, 0, 1.4); return Math.sin(u * 5.4 - w) * (1 + 11 * u * u); }, dB = (x) => (B(x + 2) - B(x - 2)) / 4, turn = Math.sin(t * 0.55) * 0.1, x0 = 320 + Math.sin(t * 0.4) * 34, y0 = 146 + Math.sin(t * 0.9) * 8;
          fish.position.copy(P(x0, y0, 262)); fish.rotation.y = turn; fish.rotation.z = Math.sin(t * 0.7) * 0.05; fish.scale.set(1, 0.97, 0.78);
          for (let i = 0; i < FV.length; i++) { const e = FV[i]; fp.setXYZ(i, e[0], e[1], e[2] + B(e[0])); } fp.needsUpdate = true; fg.computeVertexNormals();
          fins.forEach((f, i) => { const s = f.s || 1; f.m.position.set(f.x, f.y, f.zz + B(f.x)); f.m.scale.set(s, s, 1); if (f.side) { f.m.rotation.set(0.1, 0.5 + Math.sin(t * 3.1) * 0.55 + Math.max(0, turn) * 2, 0.34 + Math.sin(t * 3.1 + 1) * 0.34); } else { f.m.rotation.y = -Math.atan(dB(f.x)) * (i === 0 ? 1.7 : 1); f.m.rotation.x = i === 1 ? Math.sin(w * 0.7) * 0.12 : i === 0 ? 0 : 0.18 + Math.sin(w * 0.6 + i) * 0.16; } });
          eye.position.set(108, 13, 13 + B(108)); weed.forEach((G) => G.userData.L.forEach((q) => { q.rotation.z = q.userData.s * 0.42 + Math.sin(t * 1.1 + q.userData.j * 0.5 + G.userData.o) * 0.16; q.position.x = Math.sin(t * 1.1 + q.userData.j * 0.5 + G.userData.o) * q.userData.j * 1.3; }));
          BU.forEach((e, i) => { const u = (t * 0.2 + e[0]) % 1, s = (0.4 + e[1] * 0.7) * Math.min(1, u * 8), one = i < 9; bub.at(i, one ? P(clamp(x0 + 142 + u * 14 + Math.sin(t * 3 + i) * 5, 8, 632), Math.max(8, y0 + 6 - u * 170), 272) : P(20 + e[2] * 600 + Math.sin(t * 2 + i) * 4, 236 - u * 226, 250), s); }); bub.done();
          small.forEach((m, i) => { const e = m.userData, x = ((t * e.v + e.o) % 760) - 60, p = P(clamp(x, 0, 640), e.y + Math.sin(t * 1.3 + i) * 6, 246 + (i % 3)); m.visible = x > 16 && x < 624; m.position.copy(p); m.scale.set(e.s, e.s, 1); m.rotation.y = Math.sin(t * 9 + i) * 0.2; });
        }
      };
      function stripShow(on, zz) { stripG.visible = on; stripG.position.z = zz; }
      const stripG = k.group(G1); G1.children.filter((q) => q !== stripG && q.geometry && q.material === beef).forEach((q) => stripG.add(q)); // 被撕起來的那一條肉
      return {
        update(s) { const n = Math.max(0, s.seg[0]); if (n !== was) (was = sel = n), (age = 0), (trail.length = 0), (last = 0); if (s.still || calm) this.still(); },
        play(t, dt) { age += dt; pose(age, dt); return !calm; },
        still() { vis[sel] = 1; trail.length = 0; if (sel === 2) for (let q = 0; q < 1.25 * 0.5; q += 0.03) pose(2.5 + q, 0.03); if (sel === 0) for (let q = 0; q < 2.4; q += 0.04) pose(q, 0.04); vis[sel] = 1; pose([2.4, 2.2, 3.05, 3.2][sel], 0.001); },
        dispose() { z.dispose(); skT.dispose(); k.dispose(); },
      };
    },
  };
  SHOW.pics = (v) => (v[1] && v[1][0] && v[1][0][0] === "鴨子的腳" ? ANIMAL : {});
})(window);
