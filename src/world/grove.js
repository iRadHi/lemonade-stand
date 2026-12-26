// הפרדס: אותו שדה בארבעה מצבים, משדה ריק ועד עצים מלאים בלימונים. אין כאן דוכן (solo)
import * as T from 'three';
import { rng, box, ball, rod, fuse, mesh, solid, canvas, speckle, clock } from './kit.js';
import { plane, lawnMap, tree, bush, hills, plant, grass, GREEN, DEEP, CROWN } from './street.js';
import { person } from './people.js';

const SPOTS = [-3.6, -1.75, 0.1, 1.95, 3.8].flatMap(x => [[x, -1.7], [x + 0.5, -4.3], [x + 0.2, -7]]);
const LEAF = { dark: '#2c6b30', light: '#8ccb47' }, PER = 12;

export function grove() {
  const root = new T.Group(), R = rng(301), G = [], P = [], add = (g, c, p, r, s) => P.push({ g, c, p, r, s });
  plane(root, 60, 60, lawnMap(22, 22), 0, -0.02, -31); plane(root, 60, 14, lawnMap(22, 5), 0, -0.02, 6);
  plane(root, 10.4, 8, canvas(256, 256, (x, w, h) => { x.fillStyle = '#9a6b42'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#7d5233', '#b98659', '#6b452a'], 4000, 9, 5); }, [5, 4]), 0.2, 0, -4.3);
  for (let i = 0; i < 12; i++) for (const z of [-0.15, -8.5]) { add(box(0.09, 0.62, 0.09, 0.02), '#fff6e0', [-5.3 + i, 0.3, z]); if (i < 11) for (const y of [0.24, 0.48]) add(box(1, 0.07, 0.04, 0.01), '#fff6e0', [-4.8 + i, y, z]); }
  root.add(mesh(fuse(P, { ao: 0.25 }), solid));
  hills(G, [[-14, 12, '#8fc27a'], [6, 15, '#9acca0'], [24, 13, '#86b985'], [-32, 14, '#a5cfae'], [40, 14, '#a5cfae']]);
  for (const [i, [x, z, k, t]] of [[-5.9, -1.2, 0.4, '#ffd34d'], [5.9, -1.4, 0.42, '#ffffff'], [-2.6, 1.3, 0.2, '#ff8fa8'], [2.9, 1.2, 0.2, '#ffd34d']].entries()) bush(G, x, z, k, t, 310 + i, i % 2 ? GREEN : DEEP);
  tree(G, -7.4, -10.5, 2.6, 1.6, 320, { ...DEEP, leaves: 500 }); tree(G, 7.6, -10.8, 2.7, 1.7, 321, { ...GREEN, leaves: 500 }); plant(root, G);
  grass(root, 3500, R, () => { const x = (R() - 0.5) * 14, z = R() < 0.6 ? 0.1 + R() * 2.6 : -8.8 - R() * 3; return [x, z]; });

  const stage = [0, 1, 2, 3].map(() => { const g = new T.Group(); g.visible = false; root.add(g); return g; });
  const parts = (i, f) => { const L = []; f((g, c, p, r, s) => L.push({ g, c, p, r, s })); stage[i].add(mesh(fuse(L), solid)); };
  // 0: שדה מסומן ביתדות וערימת אדמה
  parts(0, put => {
    for (const [x, z] of SPOTS) { put(rod(0.025, 0.035, 0.42, 6), '#e8c48c', [x, 0.2, z]); put(box(0.16, 0.1, 0.012, 0.004), '#ffd34d', [x + 0.08, 0.36, z]); }
    put(ball(0.5, 12, 8), '#8a5c37', [-2.6, 0, -0.75], [0, 0, 0], [1.3, 0.6, 0.6]); put(rod(0.022, 0.022, 1, 7), '#c98647', [-2.3, 0.6, -0.5], [0.2, 0, -0.35]); put(box(0.18, 0.24, 0.03, 0.01), '#9aa4ab', [-2.48, 0.17, -0.41], [0.2, 0, -0.35]);
  });
  // תלמים, לכל מי שכבר שתל
  const rows = (put) => { for (let i = 0; i < 9; i++) put(new T.CapsuleGeometry(0.1, 9.6, 3, 7), i % 2 ? '#8a5c37' : '#93643d', [0.2, 0, -0.75 - i * 0.88], [0, 0, Math.PI / 2], [0.8, 1, 1.4]); };
  const orchard = (i, k, h, leaves) => { const list = []; SPOTS.forEach(([x, z], j) => tree(list, x, z, h, k, 330 + j, { ...LEAF, leaves, size: 0.1 + k * 0.04 })); plant(stage[i], list); };
  // 1: שתילים עם מקל תמיכה. 2: עצים צעירים וצינור השקיה
  parts(1, put => { rows(put); for (const [x, z] of SPOTS) put(rod(0.018, 0.018, 0.7, 6), '#e8c48c', [x + 0.12, 0.35, z + 0.05]); put(rod(0.15, 0.12, 0.26, 14), '#4fa3d8', [2.9, 0.14, 0.35]); put(rod(0.02, 0.03, 0.3, 7), '#4fa3d8', [3.12, 0.22, 0.35], [0, 0, -0.9]); });
  orchard(1, 0.2, 0.3, 60);
  parts(2, put => { rows(put); for (const z of [-1.35, -3.95, -6.65]) put(rod(0.03, 0.03, 9.8, 7), '#3b4a52', [0.2, 0.1, z], [0, 0, Math.PI / 2]); });
  orchard(2, 0.48, 0.6, 170);
  // 3: פרדס מלא, מחסן וארגזים
  parts(3, put => {
    rows(put);
    put(box(1.5, 1.2, 1.1, 0.03), '#d8574f', [-4.9, 0.6, -9.6]); for (const s of [-1, 1]) put(box(1, 0.07, 1.35, 0.02), '#fff6e0', [-4.9 + s * 0.4, 1.4, -9.6], [0, 0, -s * 0.62]); put(box(0.5, 0.8, 0.05, 0.02), '#fff6e0', [-4.9, 0.4, -9.04]);
    for (const [x, z, y] of [[1.35, 0.3, 0], [1.95, 0.25, 0], [1.65, 0.27, 0.3]]) {
      for (const s of [-1, 1]) { put(box(0.5, 0.24, 0.03, 0.01), '#d8954f', [x, y + 0.14, z + s * 0.17]); put(box(0.03, 0.24, 0.34, 0.01), '#b87539', [x + s * 0.24, y + 0.14, z]); }
      for (let i = 0; i < 12; i++) put(ball(0.062, 9, 7), '#ffd42e', [x - 0.16 + (i % 4) * 0.11, y + 0.24 + (i % 3) * 0.02, z - 0.1 + (i / 4 | 0) * 0.1], [i, i, 0], [1.25, 1, 1]);
    }
  });
  orchard(3, 0.8, 0.85, 250);
  const fruit = new T.InstancedMesh(ball(0.075, 9, 7), new T.MeshStandardMaterial({ color: '#ffd21f', roughness: 0.55 }), SPOTS.length * PER), d = new T.Object3D();
  // לימון על פני העלווה, בצד שרואים. הסדר מעורבב בין העצים, כדי שכולם יתרוקנו יחד
  for (let j = 0; j < PER; j++) SPOTS.forEach(([x, z], i) => {
    const b = CROWN[(i + j) % CROWN.length], a = (R() - 0.5) * 2.6, e = (R() - 0.35) * 1.3, r = b[3] * 1.04;
    d.position.set(x + (b[0] + Math.sin(a) * Math.cos(e) * r) * 0.8, 1.15 + (b[1] + Math.sin(e) * r) * 0.8, z + (b[2] + Math.cos(a) * Math.cos(e) * r) * 0.8); d.rotation.set(R(), R(), 1.2 + R() * 0.6); d.scale.set(0.95, 1.25, 0.95); d.updateMatrix(); fruit.setMatrixAt(j * SPOTS.length + i, d.matrix);
  });
  fruit.castShadow = false; stage[3].add(fruit);

  const farmer = person('helper1'); farmer.root.position.set(-1.15, 0, 0.35); farmer.root.rotation.y = 0.1; root.add(farmer.root);
  return {
    root, solo: true,
    // k: שלב הבנייה. ripe: כמה מהעצים מלאים, 0 עד 1
    show(k, ripe) { stage.forEach((g, i) => { g.visible = i === k; }); fruit.count = Math.round(fruit.instanceMatrix.count * ripe); },
    cheer: () => farmer.jump(3),
    tick(dt) { farmer.look = null; farmer.root.rotation.y = 0.1 + Math.sin(clock.value * 0.4) * 0.3; farmer.tick(dt); }
  };
}
