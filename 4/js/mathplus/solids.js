// 立體形體的組件：把長方體、角柱、角錐、圓柱、展開圖換成 3D 畫面看得懂的一串東西（見 tools/mathplus-3d/kit.js）
(function () {
  "use strict";
  const { G, Y, B, C, P, W, seq } = MP, K = "#24523f";
  const line = (id, a, b, w = 0.022, c = K) => ({ k: "line", id, a, b, w, c });
  const face = (id, pts, c, o = {}) => ({ k: "poly", id, pts, c, ...o });
  // 多邊形的底面，n 邊；4 邊轉 45 度，擺正
  const ring = (n, R, z = 0, x = 0, y = 0) => seq(n, (i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2 + (n % 2 ? Math.PI : Math.PI / n); return [x + R * Math.cos(a), y + R * Math.sin(a), z]; });
  // 角柱：o.base、o.side 顏色；o.op 透明；o.dots 畫頂點；o.tap 可以點
  function prism(id, base, h, o = {}) {
    const n = base.length, z = base[0][2] || 0, top = base.map((q) => [q[0], q[1], z + h]), tap = (x) => (o.tap ? { tap: x } : {}), op = o.op ? { o: o.op } : {};
    const col = (x, d) => (o.colors && o.colors[x]) || d;
    return [
      face(id + "b", base.slice().reverse(), col("b", o.base || Y), { ...tap("b"), ...op }), face(id + "t", top, col("t", o.base || Y), { ...tap("t"), ...op }),
      ...base.map((q, i) => face(id + "s" + i, [q, base[(i + 1) % n], top[(i + 1) % n], top[i]], col("s" + i, o.side || G), { ...tap("s" + i), ...op })),
      ...base.flatMap((q, i) => [line(id + "eb" + i, q, base[(i + 1) % n], o.w, o.ec), line(id + "et" + i, top[i], top[(i + 1) % n], o.w, o.ec), line(id + "ev" + i, q, top[i], o.w, o.ec)]),
      ...(o.dots ? [...base, ...top].map((q, i) => ({ k: "dot", id: id + "d" + i, p: q, R: 0.085, c: C })) : []),
    ];
  }
  function pyramid(id, base, h, o = {}) {
    const n = base.length, cx = base.reduce((a, q) => a + q[0], 0) / n, cy = base.reduce((a, q) => a + q[1], 0) / n, z = base[0][2] || 0, tip = [cx, cy, z + h], tap = (x) => (o.tap ? { tap: x } : {});
    const col = (x, d) => (o.colors && o.colors[x]) || d;
    return [
      face(id + "b", base.slice().reverse(), col("b", o.base || Y), tap("b")), ...base.map((q, i) => face(id + "s" + i, [q, base[(i + 1) % n], tip], col("s" + i, o.side || G), tap("s" + i))),
      ...base.flatMap((q, i) => [line(id + "eb" + i, q, base[(i + 1) % n], o.w, o.ec), line(id + "ev" + i, q, tip, o.w, o.ec)]),
      ...(o.dots ? [...base, tip].map((q, i) => ({ k: "dot", id: id + "d" + i, p: q, R: 0.085, c: C })) : []),
    ];
  }
  const rect = (x, y, a, b, z = 0) => [[x, y, z], [x + a, y, z], [x + a, y + b, z], [x, y + b, z]];
  const block = (id, x, y, z, a, b, h, o = {}) => prism(id, rect(x, y, a, b, z), h, o);
  const can = (id, x, y, z, R, h, o = {}) => [{ k: "cyl", id: id + "s", p: [x, y, z], R, h, c: o.side || B, open: true, ...(o.tap ? { tap: "s0" } : {}) }, { k: "cyl", id: id + "t", p: [x, y, z + h - 0.004], R: R - 0.002, h: 0.006, c: (o.colors && o.colors.t) || o.base || Y, ...(o.tap ? { tap: "t" } : {}) }, { k: "cyl", id: id + "b", p: [x, y, z], R: R - 0.002, h: 0.006, c: (o.colors && o.colors.b) || o.base || Y, ...(o.tap ? { tap: "b" } : {}) }, { k: "ring", id: id + "r1", p: [x, y, z + h], R, c: K, w: 0.018 }, { k: "ring", id: id + "r0", p: [x, y, z + 0.01], R, c: K, w: 0.018 }];
  const cone = (id, x, y, z, R, h, o = {}) => [{ k: "cyl", id: id + "s", p: [x, y, z], R, r: 0.001, h, c: o.side || C, open: true, ...(o.tap ? { tap: "s0" } : {}) }, { k: "cyl", id: id + "b", p: [x, y, z], R: R - 0.004, h: 0.006, c: o.base || Y, ...(o.tap ? { tap: "b" } : {}) }, { k: "ring", id: id + "r0", p: [x, y, z + 0.01], R, c: K, w: 0.018 }];
  // 1 立方公分的積木堆；cells 是 [x, y, z]
  const cubes = (cells, col = () => G, o = {}) => cells.map((q) => ({ k: "box", id: "c" + q.join("_"), p: [q[0] + 0.5, q[1] + 0.5, q[2] + 0.5], s: [0.97, 0.97, 0.97], c: col(q), e: 0.07, drop: o.drop, ...(o.tap ? { tap: q.join("_") } : {}) }));
  // 長方體的展開圖：f＝1 是盒子，f＝0 完全攤平
  function net(a, b, h, f, col) {
    const w = (f * Math.PI) / 2, cs = Math.cos(w), sn = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w), cc = col || [Y, Y, G, G, B, B];
    const F = { 下: rect(0, 0, a, b), 前: [[0, 0, 0], [a, 0, 0], [a, -h * cs, h * sn], [0, -h * cs, h * sn]], 後: [[0, b, 0], [a, b, 0], [a, b + h * cs, h * sn], [0, b + h * cs, h * sn]], 左: [[0, 0, 0], [0, b, 0], [-h * cs, b, h * sn], [-h * cs, 0, h * sn]], 右: [[a, 0, 0], [a, b, 0], [a + h * cs, b, h * sn], [a + h * cs, 0, h * sn]] };
    const q = F.後[3], r = F.後[2];
    F.上 = [q, r, [r[0], r[1] + b * c2, r[2] + b * s2], [q[0], q[1] + b * c2, q[2] + b * s2]];
    const lift = (pts) => pts.map((p) => [p[0], p[1], p[2] + 0.01]);
    return ["上", "下", "前", "後", "左", "右"].flatMap((n, i) => { const pts = lift(F[n]); return [face("f" + n, pts, cc[i], { tap: n }), ...pts.map((p, j) => line(`l${n}${j}`, p, pts[(j + 1) % 4], 0.03))]; });
  }
  // 圓柱的側面打開：f＝1 是圓柱，f＝0 攤平成長方形
  function roll(R, h, f) {
    const L = 2 * Math.PI * R, k = Math.max(0.0001, f), n = 48, pt = (i, z) => { const s = (i / n - 0.5) * L, a = (s / R) * k, rr = R / k; return [rr * Math.sin(a), rr - rr * Math.cos(a) - R, z]; };
    return [...seq(n, (i) => face("w" + i, [pt(i, 0.01), pt(i + 1, 0.01), pt(i + 1, h), pt(i, h)], B)), { k: "cyl", id: "bt", p: [0, -(1 - f) * 0.2, h + (1 - f) * (R + 0.3)], R, h: 0.03, c: Y }, { k: "cyl", id: "bb", p: [0, -(1 - f) * (R * 2 + 0.6), 0], R, h: 0.03, c: Y }, line("e0", pt(0, 0), pt(0, h), 0.03), line("e1", pt(n, 0), pt(n, h), 0.03)];
  }
  MP.S3 = { line, face, ring, rect, prism, pyramid, block, can, cone, cubes, net, roll, label: (at, t, c) => ({ k: "label", at, t, c }) };
})();
