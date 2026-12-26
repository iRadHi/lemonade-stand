// המשאית: בונים אותה בחצר, וכשהיא גמורה עומדים איתה בפסטיבל. אין כאן דוכן (solo)
import * as T from 'three';
import { rng, box, ball, rod, lathe, fuse, mesh, solid, canvas, speckle, clock } from './kit.js';
import { panes, plane, lawnMap, tree, hills, plant, grass, GREEN, DEEP } from './street.js';
import { person } from './people.js';

const X = Math.PI / 2, COLORS = ['#ff6f61', '#ffd34d', '#4fb8b0', '#b58ad0', '#5aa6e8', '#ff9f43'];
// גלגל ענק. מחזיר פונקציה שמסובבת אותו
export function ferris(to, hub) {
  const wheel = new T.Group(), all = (g, L) => g.add(mesh(fuse(L), solid)), W = [], legs = []; wheel.position.set(...hub); to.add(wheel);
  for (const z of [-0.22, 0.22]) W.push({ g: new T.TorusGeometry(2.1, 0.045, 6, 44), c: '#ff6f61', p: [0, 0, z] }); for (let i = 0; i < 6; i++) W.push({ g: box(4.2, 0.05, 0.05, 0.01), c: '#fffaf0', r: [0, 0, i * Math.PI / 6] }); W.push({ g: rod(0.2, 0.2, 0.6, 16), c: '#ffd34d', r: [X, 0, 0] }); all(wheel, W);
  for (const s of [-1, 1]) legs.push({ g: box(0.12, 3.1, 0.12, 0.02), c: '#5a86c9', p: [hub[0] + s * 0.62, hub[1] - 1.4, hub[2] - 0.45], r: [0, 0, s * 0.42] }); all(to, legs);
  const geo = COLORS.map(c => fuse([{ g: box(0.5, 0.3, 0.42, 0.08), c, p: [0, -0.42, 0] }, { g: new T.ConeGeometry(0.36, 0.2, 8), c: '#fffaf0', p: [0, -0.02, 0] }, { g: rod(0.02, 0.02, 0.34, 6), c: '#fffaf0', p: [0, -0.18, 0] }]));
  const cabins = Array.from({ length: 12 }, (_, i) => { const m = mesh(geo[i % 6], solid, false); to.add(m); return m; });
  return a => { wheel.rotation.z = a; cabins.forEach((c, i) => { const q = a + i * Math.PI / 6; c.position.set(hub[0] + Math.cos(q) * 2.1, hub[1] + Math.sin(q) * 2.1, hub[2]); }); };
}
export function fest() {
  const root = new T.Group(), R = rng(401), G = [], van = new T.Group(), yard = new T.Group(), fair = new T.Group();
  root.add(van, yard, fair);
  const group = (to, f, m = solid) => { const L = []; f((g, c, p, r, s) => L.push({ g, c, p, r, s })); const e = mesh(fuse(L), m); to.add(e); return e; };
  plane(root, 60, 60, lawnMap(22, 22), 0, -0.02, -31); plane(root, 60, 14, lawnMap(22, 5), 0, -0.02, 6);
  plane(root, 60, 4.6, canvas(512, 256, (x, w, h) => { x.fillStyle = '#e2c795'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#c9a468', '#fff0cf', '#b98f55'], 6000, 12, 4); }, [12, 1]), 0, 0, 0.5);
  hills(G, [[-14, 12, '#8fc27a'], [6, 15, '#9acca0'], [24, 13, '#86b985'], [-32, 14, '#a5cfae'], [40, 14, '#a5cfae']]);
  tree(G, -6.4, -4.6, 2.2, 1.3, 411, { ...DEEP, leaves: 700 }); tree(G, 6.6, -5, 2.3, 1.35, 412, { ...GREEN, leaves: 700 }); plant(root, G);
  grass(root, 2600, R, () => [(R() - 0.5) * 15, R() < 0.4 ? 2.9 + R() * 1.4 : -1.9 - R() * 4]);

  /* ---------- המשאית, חלק אחרי חלק ---------- */
  const chassis = group(van, put => {
    put(box(3.5, 0.14, 1.3, 0.03), '#4a4f5c', [0.1, 0.4, -0.75]);
    for (const x of [-1.05, 1.35]) for (const z of [-0.12, -1.38]) { put(rod(0.32, 0.32, 0.22, 22), '#2b2d36', [x, 0.32, z], [X, 0, 0]); put(rod(0.17, 0.17, 0.24, 16), '#f3efe4', [x, 0.32, z], [X, 0, 0]); put(rod(0.06, 0.06, 0.26, 10), '#ffc928', [x, 0.32, z], [X, 0, 0]); }
  });
  // גוף המשאית עם פתח הגשה. צבע אחד בזמן הבנייה, וצהוב כשהיא גמורה
  const shell = (skin, trim) => put => {
    put(box(2.7, 0.62, 0.06, 0.02), skin, [-0.4, 0.77, -0.1]); put(box(2.7, 0.42, 0.06, 0.02), skin, [-0.4, 2.04, -0.1]);
    for (const [x, w] of [[-1.58, 0.34], [0.72, 0.46]]) put(box(w, 1.7, 0.06, 0.02), skin, [x, 1.36, -0.1]);
    put(box(2.7, 1.8, 0.06, 0.02), skin, [-0.4, 1.36, -1.4]); for (const x of [-1.74, 0.94]) put(box(0.06, 1.8, 1.34, 0.02), skin, [x, 1.36, -0.75]);
    put(box(2.84, 0.1, 1.46, 0.04), trim, [-0.4, 2.29, -0.75]); put(box(2.66, 0.05, 1.26, 0.01), '#c98f5a', [-0.4, 0.49, -0.75]);
    // תא הנהג
    put(box(0.98, 0.72, 1.3, 0.12), skin, [1.42, 0.82, -0.75]); put(box(0.78, 0.78, 1.24, 0.14), skin, [1.3, 1.42, -0.75]); put(box(0.12, 0.16, 1.34, 0.04), trim, [1.93, 0.5, -0.75]);
    for (const z of [-0.28, -1.22]) put(rod(0.1, 0.1, 0.05, 14), '#fff6cf', [1.92, 0.86, z], [0, 0, X]);
  };
  const plain = group(van, shell('#d6d9d6', '#aeb4b4')), done = new T.Group(); van.add(done);
  const glass = group(van, put => { put(box(0.5, 0.42, 0.03, 0.02), '#fff', [1.32, 1.46, -0.115]); put(box(0.03, 0.44, 1, 0.02), '#fff', [1.695, 1.46, -0.75]); }, panes);
  group(done, shell('#ffd028', '#2f9e95'));
  group(done, put => {
    put(box(1.87, 0.44, 0.06, 0.03), '#2f9e95', [-0.4, 2.5, -0.035]); put(box(2.7, 0.1, 0.03, 0.01), '#2f9e95', [-0.4, 0.55, -0.06]); put(box(2.0, 0.06, 0.42, 0.02), '#f0bb78', [-0.45, 1.09, 0.06]); put(box(1.9, 1.1, 0.03, 0.01), '#fff2cc', [-0.45, 1.5, -1.34]);
    for (let i = 0; i < 10; i++) { const x = -1.44 + i * 0.22; put(box(0.22, 0.03, 0.72, 0.01), i % 2 ? '#fffaf0' : '#f0564a', [x, 1.96, 0.2], [0.42, 0, 0]); put(rod(0.11, 0.11, 0.025, 12), i % 2 ? '#fffaf0' : '#f0564a', [x, 1.8, 0.53], [X, 0, 0]); }
    for (let i = 0; i < 4; i++) put(rod(0.045, 0.036, 0.13, 10), ['#ffd42e', '#ff9f43'][i % 2], [0.05 + i * 0.12, 1.19, 0.08]);
    for (let i = 0; i < 7; i++) put(ball(0.062, 10, 8), '#ffd42e', [-1.3 + (i % 4) * 0.12, 1.17 + (i > 3 ? 0.09 : 0), 0.06], [0, i, 0], [1.25, 1, 1]);
  });
  const big = group(done, put => { put(lathe([[0.001, -0.62], [0.07, -0.6], [0.12, -0.52], [0.3, -0.4], [0.42, -0.18], [0.45, 0.03], [0.39, 0.25], [0.24, 0.43], [0.1, 0.52], [0.07, 0.6], [0.001, 0.62]], 26), '#ffdb3a', [0, 0, 0], [0, 0, -1.3]); put(ball(0.24, 12, 8), '#5fae3f', [0.68, 0.3, 0], [0, 0, 0.5], [1, 0.16, 0.5]); put(ball(0.19, 12, 8), '#7cc05a', [0.54, 0.4, 0.06], [0, 0.7, 1.4], [1, 0.16, 0.5]); });
  big.position.set(-0.4, 2.95, -0.8);
  const text = canvas(1024, 200, () => {}), write = (x, w, h) => { x.fillStyle = '#fff4d2'; x.fillRect(0, 0, w, h); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 140px "Rubik Variable", sans-serif'; x.fillStyle = '#e0483c'; x.fillText('לימונדה', w / 2, h / 2 + 8); };
  text.redraw(write); document.fonts.load('900 40px "Rubik Variable"', 'לימונדה').then(() => text.redraw(write));
  const sign = mesh(new T.PlaneGeometry(1.75, 0.34), new T.MeshStandardMaterial({ map: text, roughness: 0.7 }), false); sign.position.set(-0.4, 2.5, 0); done.add(sign);

  /* ---------- החצר, לפני שהמשאית גמורה ---------- */
  group(yard, put => {
    put(box(5.4, 0.06, 2.5, 0.02), '#c9c5ba', [0.1, 0.0, -0.7]);
    for (const [x, y, z] of [[-2.2, 0.12, 0.2], [-2.2, 0.32, 0.2], [2.5, 0.12, -1.3]]) put(new T.TorusGeometry(0.24, 0.09, 8, 20), '#2b2d36', [x, y, z], [X, 0, 0]);
    put(box(0.56, 0.24, 0.28, 0.03), '#e2574c', [2.1, 0.16, 0.35]); put(new T.TorusGeometry(0.1, 0.018, 6, 14, Math.PI), '#3b3f58', [2.1, 0.28, 0.35]);
    for (const x of [-3.1, -2.7]) put(box(0.05, 1.7, 0.05, 0.01), '#c98647', [x, 0.8, -1.5], [0.18, 0, 0]); for (let i = 0; i < 5; i++) put(box(0.42, 0.04, 0.05, 0.01), '#c98647', [-2.9, 0.25 + i * 0.3, -1.6 + i * 0.054], [0.18, 0, 0]);
  });
  const plan = group(yard, put => { put(box(1.3, 0.04, 0.8, 0.01), '#4f87c9', [0, 0.78, -0.5], [0.35, 0, 0]); put(box(0.7, 0.045, 0.3, 0.01), '#cfe2f7', [-0.05, 0.785, -0.5], [0.35, 0, 0]); for (const x of [-0.55, 0.55]) for (const z of [-0.8, -0.2]) put(box(0.06, 0.76, 0.06, 0.01), '#c98647', [x, 0.38, z]); });

  /* ---------- הפסטיבל: גלגל ענק, אוהלים, דגלים וקהל ---------- */
  const turn = ferris(fair, [3.1, 2.75, -6.2]);
  group(fair, put => {
    for (const [x, z, c] of [[-3.1, -3.6, '#ff6f61'], [-0.9, -5.2, '#4fb8b0']]) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; put(new T.ConeGeometry(1.25, 0.95, 2, 1, true, a, Math.PI / 6), i % 2 ? '#fffaf0' : c, [x, 2.05, z]); put(new T.CylinderGeometry(1.05, 1.05, 1.6, 2, 1, true, a, Math.PI / 6), i % 2 ? '#fffaf0' : c, [x, 0.8, z]); }
    for (let i = 0; i < 26; i++) { const u = i / 25; put(new T.ConeGeometry(0.09, 0.2, 3), COLORS[i % 6], [-4 + u * 8, 3.25 - Math.sin(u * Math.PI) * 0.45, -2.1], [Math.PI, 0, 0], [1, 1, 0.2]); }
    for (const x of [-4, 4]) put(rod(0.05, 0.06, 3.4, 8), '#fffaf0', [x, 1.6, -2.1]);
  });
  const seller = person('vendor'); seller.root.position.set(-0.45, 0.3, -0.6); seller.ground = 0.3; fair.add(seller.root);
  const crowd = [[6, -1.45, 0.95, 2.7], [14, -0.55, 0.85, 3.05], [18, 0.4, 0.95, -2.8], [23, 1.5, 0.75, -1.9], [27, -2.45, 0.6, 1.9]].map(([seed, x, z, yaw]) => { const m = person(seed); m.root.position.set(x, 0, z); m.root.rotation.y = yaw; m.hold = seed % 2 === 0; fair.add(m.root); return m; });

  let shown = 0, next = 1;
  return {
    root, solo: true,
    show(k) { shown = k; chassis.visible = k > 0; plain.visible = glass.visible = k === 2; done.visible = fair.visible = k === 3; if (k === 3) glass.visible = true; yard.visible = k < 3; plan.visible = !k; },
    cheer() { if (shown === 3) for (const m of [seller, ...crowd]) m.jump(3); },
    tick(dt) {
      if (shown < 3) return;
      turn(clock.value * 0.16); big.rotation.y = Math.sin(clock.value * 0.7) * 0.4;
      if ((next -= dt) < 0) { next = 0.8 + Math.random() * 1.4; const m = crowd[Math.random() * crowd.length | 0]; if (Math.random() < 0.5) m.jump(1); else m.talk = 1.2; if (Math.random() < 0.4) seller.talk = 1; }
      seller.tick(dt); for (const m of crowd) m.tick(dt);
    }
  };
}
