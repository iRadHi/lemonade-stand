// חיפה: טיילת על הכרמל. מאחורי המעקה בתים שמטפסים בהר, רכבל, והמפרץ עם הנמל
import * as T from 'three';
import { rng, box, ball, rod, fuse, mesh, solid, canvas, speckle, clock } from './kit.js';
import { panes, plane, lawnMap, tree, bush, plant, grass, GREEN, DEEP } from './street.js';
import { water } from './places.js';

export function carmel() {
  const root = new T.Group(), R = rng(303), P = [], G = [], glass = [], add = (g, c, p, r, s) => P.push({ g, c, p, r, s });
  const tone = (hex, k) => new T.Color(hex).multiplyScalar(1 + (R() - 0.5) * k), slab = (w, h, d) => new T.BoxGeometry(w, h, d);

  /* הטיילת: אבן בהירה, ורצועת דשא עד קצה ההר */
  const stone = (rx, ry, base) => canvas(512, 512, (x, w, h) => {
    const q = rng(33); x.fillStyle = '#b9ab90'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { x.fillStyle = `hsl(${38 + q() * 8} ${26 + q() * 10}% ${base + q() * 8}%)`; x.beginPath(); x.roundRect(i * 192 + (j % 2) * 90 + 3, j * 128 + 3, 186, 122, 6); x.fill(); }
    speckle(x, w, h, ['#a08f72', '#fffaf0', '#c9bb9e'], 6000, 8, 3);
  }, [rx, ry]);
  plane(root, 40, 3.7, stone(16, 1.5, 80), 0, 0, 0.65); plane(root, 40, 12, stone(16, 4.8, 70), 0, -0.1, 8.5); plane(root, 60, 3.6, lawnMap(22, 1.4), 0, -0.02, -2.95);
  for (let i = -14; i < 14; i++) add(box(1.395, 0.14, 0.2, 0.03), tone('#efe6d2', 0.1), [i * 1.4, -0.05, 2.56]);
  // מעקה הטיילת
  for (let i = -9; i <= 9; i++) { add(rod(0.035, 0.04, 0.95, 8), '#2f7f8f', [i * 0.95, 0.47, -1.7]); add(ball(0.055, 8, 6), '#ffc928', [i * 0.95, 0.97, -1.7]); }
  for (const y of [0.32, 0.6, 0.88]) add(rod(0.022, 0.022, 17.2, 6), '#3a97a8', [0, y, -1.7], [0, 0, Math.PI / 2]);
  add(slab(17.4, 0.14, 0.26), '#e2d6bb', [0, 0.05, -1.7]);
  // משקפת לתצפית ופנס
  add(rod(0.05, 0.08, 1.05), '#2f5d73', [2.35, 0.52, -1.32]); add(box(0.4, 0.2, 0.24, 0.06), '#3d9fb5', [2.35, 1.12, -1.36], [0.12, 0.35, 0]); for (const x of [-0.09, 0.09]) add(rod(0.06, 0.06, 0.1, 12), '#23323a', [2.35 + x - 0.05, 1.1, -1.5], [Math.PI / 2, 0, 0]);
  add(rod(0.045, 0.07, 2.9), '#2f5d73', [-2.3, 1.45, -1.35]); add(rod(0.13, 0.15, 0.16), '#2f5d73', [-2.3, 0.08, -1.35]); for (const s of [-1, 1]) { add(rod(0.025, 0.025, 0.5), '#2f5d73', [-2.3 + s * 0.22, 2.84, -1.35], [0, 0, Math.PI / 2]); glass.push({ g: ball(0.13), c: '#fff', p: [-2.3 + s * 0.45, 2.7, -1.35] }); }

  /* בתי העיר: גג שטוח, מרפסות, דוד שמש. מטפסים בהר משמאל ויורדים אל המפרץ מימין */
  const WALL = ['#fff1d8', '#f7dcb4', '#ffe3cf', '#e9eef0', '#f3cfae', '#fdf6e6'], SHUT = ['#3a97a8', '#d9694a', '#5fa05a', '#5a86c9'];
  const block = (x, y, z, w, h, d) => {
    const c = tone(WALL[R() * WALL.length | 0], 0.06), f = z + d / 2, floors = Math.max(1, Math.round(h / 0.8)), n = Math.max(2, Math.round(w / 0.62)), shut = SHUT[R() * SHUT.length | 0];
    add(slab(w, h + 2, d), c, [x, y + h / 2 - 1, z]); add(slab(w + 0.12, 0.1, d + 0.12), '#fffaf0', [x, y + h, z]);
    for (let j = 0; j < floors; j++) for (let i = 0; i < n; i++) {
      const wx = x + ((i + 0.5) / n - 0.5) * w * 0.94, wy = y + h - 0.44 - j * 0.8;
      glass.push({ g: slab(0.27, 0.36, 0.05), c: '#fff', p: [wx, wy, f + 0.01] }); add(slab(0.09, 0.38, 0.06), shut, [wx - 0.19, wy, f + 0.02]);
      if ((i + j) % 3 === 1) { add(slab(0.52, 0.05, 0.24), '#fffaf0', [wx, wy - 0.25, f + 0.12]); add(slab(0.52, 0.16, 0.03), shut, [wx, wy - 0.15, f + 0.23]); }
    }
    add(rod(0.13, 0.13, 0.42, 10), '#ffffff', [x + w * 0.2, y + h + 0.32, z], [0, 0, Math.PI / 2]); add(slab(0.46, 0.03, 0.4), '#2c4f78', [x + w * 0.2, y + h + 0.18, z + 0.3], [0.6, 0, 0]);
  };
  for (let r = 0; r < 6; r++) for (let x = -16 + (r % 2) * 1.1; x < (r ? 3.4 - r * 1.05 : 15); x += 2.2 + R() * 0.5) block(x, -3.6 + r * 1.25, -9.5 - r * 2.7, 1.6 + R() * 0.5, 2.1 + R() * 0.7, 1.7);
  // ההר עצמו
  for (const [x, y, z, a, b, c, col] of [[-15, -12.5, -27, 20, 15, 16, '#6fa656'], [-28, -10, -42, 22, 20, 14, '#7fb573'], [10, -12, -14, 26, 9.4, 9, '#7db562']]) add(ball(1, 28, 16), col, [x, y, z], [0, 0, 0], [a, b, c]);

  /* המפרץ: ים, רציף, מנופים ואוניות. הנמל נבנה סביב 0 וממוקם ומוקטן בבת אחת */
  const SEA = -3.8, H = [], port = (g, c, p, r) => H.push({ g, c, p, r });
  const sea = water(150, 60, -99); sea.position.set(20, SEA, -58); root.add(sea);
  port(slab(30, 1, 4), '#c9c3b6', [0, 0, 0]);
  for (const x of [-9, -4.5, 0, 6]) {
    const c = x === -4.5 ? '#3d86c6' : '#e2574c'; for (const s of [-0.8, 0.8]) for (const z of [-1, 1]) port(slab(0.22, 5.2, 0.22), c, [x + s, 3, z]);
    port(slab(2, 0.3, 2.4), c, [x, 5.5, 0]); port(slab(0.3, 0.3, 8), c, [x, 5.9, -2]); port(slab(0.24, 2, 0.24), c, [x, 6.9, 0]); port(slab(0.1, 0.1, 5.2), '#fff', [x, 6.85, -2.2], [-0.37, 0, 0]);
  }
  for (let i = 0; i < 34; i++) port(slab(1.3, 0.6, 0.7), ['#ff7f6e', '#ffc928', '#4fb8b0', '#5a86c9'][R() * 4 | 0], [-11 + (i % 17) * 1.4, 0.8 + (i / 17 | 0) * 0.62, 1.4]);
  const harbor = mesh(fuse(H), solid, false); harbor.scale.setScalar(0.5); harbor.position.set(13, SEA, -39); root.add(harbor);
  // החוף שמעבר למפרץ
  for (const [x, r, c] of [[2, 13, '#9cc7b5'], [26, 16, '#a7cfc4'], [48, 14, '#9cc7b5']]) add(ball(1, 24, 12), c, [x, SEA - 2, -84], [0, 0, 0], [r * 1.6, r * 0.55, 6]);
  root.add(mesh(fuse(P, { ao: 0 }), solid), mesh(fuse(glass), panes, false));

  const boat = (hull, load, k) => { const q = [{ g: slab(5, 0.8, 1.3), c: hull, p: [0, 0.3, 0] }, { g: new T.ConeGeometry(0.65, 1.2, 4), c: hull, p: [3, 0.3, 0], r: [0, 0, -Math.PI / 2], s: [0.62, 1, 1] }, { g: slab(5, 0.1, 1.32), c: '#fffaf0', p: [0, 0.72, 0] }, { g: slab(0.9, 1.3, 1), c: '#fffaf0', p: [-1.9, 1.3, 0] }, { g: rod(0.16, 0.18, 0.6), c: '#e2574c', p: [-2, 2.2, 0] }];
    if (load) for (let i = 0; i < 12; i++) q.push({ g: slab(0.62, 0.42, 1), c: ['#ff7f6e', '#ffc928', '#4fb8b0'][i % 3], p: [-0.9 + (i % 6) * 0.65, 1 + (i / 6 | 0) * 0.44, 0] });
    const m = mesh(fuse(q), solid, false); m.scale.setScalar(k); root.add(m); return m; };
  const ships = [boat('#2f5d8a', true, 0.75), boat('#c23f38', false, 0.6)];

  /* הרכבל */
  const A = new T.Vector3(-17, 6.6, -15), B = new T.Vector3(17, 2.2, -17), len = A.distanceTo(B), wire = [];
  for (const dz of [0, 1.4]) wire.push({ g: rod(0.025, 0.025, len, 5), c: '#4a5560', p: [0, 4.4, -16 - dz], r: [0, 0, Math.PI / 2 - 0.1287] });
  for (const x of [-6.2, 7.4]) { const y = 4.4 - x * 0.1294; wire.push({ g: rod(0.1, 0.18, y + 5, 8), c: '#e8ecee', p: [x, (y - 5) / 2, -16.7] }, { g: slab(0.3, 0.16, 2), c: '#3a97a8', p: [x, y + 0.02, -16.7] }); }
  root.add(mesh(fuse(wire), solid, false));
  const cabGeo = fuse([{ g: box(1, 0.78, 0.72, 0.2), c: '#ffffff', p: [0, -0.95, 0] }, { g: box(1.03, 0.3, 0.75, 0.12), c: '#2f7f9f', p: [0, -0.86, 0] }, { g: box(1.04, 0.1, 0.76, 0.04), c: '#ffc928', p: [0, -1.24, 0] }, { g: rod(0.03, 0.03, 0.6, 6), c: '#4a5560', p: [0, -0.3, 0] }]);
  const cabs = [0, 0.34, 0.68, 0.17, 0.51, 0.85].map((u, i) => { const m = mesh(cabGeo, solid, false); m.userData = { u, back: i > 2 }; root.add(m); return m; });

  /* צמחייה: אורנים וברושים של הכרמל */
  tree(G, -3.5, -3.3, 2.2, 1.15, 81, { ...DEEP, leaves: 1200 }); tree(G, 5.3, -3.4, 2, 1.1, 82, { ...GREEN, leaves: 1000 });
  for (const [i, [x, z, k, t]] of [[-1.3, -2.3, 0.32, '#c79bff'], [-0.3, -2.5, 0.28, '#fff'], [0.8, -2.35, 0.32, '#ff8fa8'], [1.7, -2.5, 0.28, '#ffd34d'], [3.6, -2.4, 0.36, '#ff6f7d'], [-5, -2.4, 0.4, '#ffd34d']].entries()) bush(G, x, z, k, t, 90 + i, i % 2 ? GREEN : DEEP);
  for (let i = 0; i < 9; i++) bush(G, -7.5 + i * 1.9, -5.2 - R() * 0.8, 0.24 + R() * 0.16, null, 110 + i, i % 2 ? DEEP : GREEN);
  plant(root, G);
  grass(root, 3600, R, () => [(R() - 0.5) * (R() < 0.6 ? 9 : 16), -1.95 - R() * 2.4]);

  return { root, tick() {
    const t = clock.value;
    ships.forEach((s, i) => { const u = (t * (i ? 0.012 : 0.007) + (i ? 0.62 : 0.45)) % 1; s.position.set(i ? 46 - u * 60 : -8 + u * 64, SEA + Math.sin(t * 0.9 + i) * 0.06, i ? -50 : -44); s.rotation.y = i ? Math.PI : 0; });
    for (const c of cabs) { const { u, back } = c.userData, k = (t * 0.018 + u) % 1; c.position.lerpVectors(back ? B : A, back ? A : B, k); c.position.z = back ? -17.4 : -16; c.rotation.z = Math.sin(t * 1.4 + u * 20) * 0.03; }
  } };
}
