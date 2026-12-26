// המפעל: מגרש, שלד, מבנה, ומפעל עובד עם מסוע בקבוקים. אין כאן דוכן (solo)
import * as T from 'three';
import { rng, box, ball, rod, lathe, fuse, mesh, solid, canvas, speckle, clock, board, smooth } from './kit.js';
import { panes, plane, lawnMap, tree, bush, hills, plant, grass, GREEN, DEEP } from './street.js';
import { person } from './people.js';

const X = Math.PI / 2, LEMON = [[0.001, -0.62], [0.07, -0.6], [0.12, -0.52], [0.3, -0.4], [0.42, -0.18], [0.45, 0.03], [0.39, 0.25], [0.24, 0.43], [0.1, 0.52], [0.07, 0.6], [0.001, 0.62]];
const BELT = 5, COUNT = 15, FILL = -0.35;          // אורך המסוע, כמה בקבוקים עליו, ואיפה ממלאים
export function factory() {
  const root = new T.Group(), R = rng(501), G = [];
  plane(root, 60, 60, lawnMap(22, 22), 0, -0.02, -31); plane(root, 60, 14, lawnMap(22, 5), 0, -0.02, 6);
  plane(root, 7.6, 6.4, canvas(256, 256, (x, w, h) => { x.fillStyle = '#c9c5ba'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#aaa598', '#dedace', '#b8b2a4'], 3500, 13, 4); }, [3, 3]), 0, 0, -1.5);
  hills(G, [[-14, 12, '#8fc27a'], [6, 15, '#9acca0'], [24, 13, '#86b985'], [-32, 14, '#a5cfae'], [40, 14, '#a5cfae']]);
  tree(G, -5.6, -4.8, 2.1, 1.25, 511, { ...DEEP, leaves: 700 }); tree(G, 5.8, -5, 2.3, 1.35, 512, { ...GREEN, leaves: 700 });
  bush(G, -4.1, -0.4, 0.34, '#ffd34d', 513, GREEN); bush(G, 4.2, -0.6, 0.36, '#ffffff', 514, DEEP); plant(root, G);
  grass(root, 2400, R, () => { const x = (R() - 0.5) * 15; return [x, R() < 0.5 ? 1.9 + R() * 1.8 : -5 - R() * 3]; });

  const stage = [0, 1, 2, 3].map(() => { const g = new T.Group(); root.add(g); return g; });
  const group = (to, f, m = solid) => { const L = []; f((g, c, p, r, s) => L.push({ g, c, p, r, s })); const e = mesh(fuse(L), m); to.add(e); return e; };
  const crates = (put, list) => { for (const [x, y, z] of list) { put(box(0.5, 0.3, 0.36, 0.02), '#d8954f', [x, y + 0.15, z]); put(box(0.52, 0.05, 0.38, 0.01), '#b87539', [x, y + 0.27, z]); } };

  // 0: מגרש מסומן, שלט וערימות
  group(stage[0], put => {
    for (const x of [-2.2, 2.2]) for (const z of [-0.9, -3.6]) { put(rod(0.03, 0.04, 0.5, 6), '#e8c48c', [x, 0.25, z]); put(box(0.18, 0.12, 0.014, 0.004), '#ff6f61', [x + 0.09, 0.43, z]); }
    for (const z of [-0.9, -3.6]) put(box(4.4, 0.012, 0.012, 0.004), '#ffffff', [0, 0.4, z]);
    put(ball(0.7, 14, 9), '#b98f5a', [-1.2, 0, -2.4], [0, 0, 0], [1.4, 0.65, 0.9]); put(ball(0.5, 14, 9), '#9c7446', [-0.3, 0, -2.7], [0, 0, 0], [1.2, 0.6, 0.9]);
    for (let i = 0; i < 9; i++) put(box(0.34, 0.13, 0.17, 0.02), i % 2 ? '#d8674f' : '#c75a45', [1 + (i % 3) * 0.36, 0.07 + (i / 3 | 0) * 0.14, -1.7]);
    for (const x of [-0.55, 0.55]) put(rod(0.035, 0.035, 1, 8), '#c98647', [x, 0.5, -0.4]);
  });
  const soon = board('כאן יקום מפעל', 1.5, 0.42, { size: 0.5 }); soon.position.set(0, 1, -0.35); stage[0].add(soon);
  // 1: יסודות ושלד פלדה
  const slab = put => put(box(4.7, 0.12, 3.1, 0.02), '#a9a9a4', [0, 0.05, -2.2]);
  group(stage[1], put => {
    slab(put);
    for (const x of [-2.2, -0.75, 0.75, 2.2]) for (const z of [-0.8, -3.6]) put(box(0.12, 2.1, 0.12, 0.01), '#d8674f', [x, 1.1, z]);
    for (const z of [-0.8, -3.6]) for (const y of [1.15, 2.1]) put(box(4.5, 0.1, 0.1, 0.01), '#d8674f', [0, y, z]); for (const x of [-2.2, -0.75, 0.75, 2.2]) put(box(0.1, 0.1, 2.8, 0.01), '#c75a45', [x, 2.1, -2.2]);
    // עגורן
    put(box(0.18, 3.4, 0.18, 0.01), '#ffc928', [2.9, 1.7, -3.2]); put(box(3.1, 0.14, 0.14, 0.01), '#ffc928', [1.9, 3.3, -3.2]); put(rod(0.012, 0.012, 0.8, 5), '#3b3f58', [0.7, 2.9, -3.2]); put(box(0.6, 0.12, 0.12, 0.01), '#d8674f', [0.7, 2.45, -3.2]); put(box(0.34, 0.36, 0.34, 0.03), '#fff6e0', [2.9, 3.02, -2.98]);
  });
  // 2 ו-3: המבנה. אפור בזמן הבנייה, צבעוני בסוף
  const hall = (skin, trim, roof) => put => {
    slab(put); put(box(4.5, 2.1, 0.08, 0.02), skin, [0, 1.15, -3.62]); for (const x of [-2.22, 2.22]) put(box(0.08, 2.1, 2.8, 0.02), skin, [x, 1.15, -2.2]);
    for (const x of [-1.86, 1.86]) put(box(0.8, 2.1, 0.08, 0.02), skin, [x, 1.15, -0.8]); put(box(3, 0.62, 0.08, 0.02), skin, [0, 1.89, -0.8]);
    put(box(4.64, 0.12, 0.14, 0.03), trim, [0, 2.22, -0.8]); put(box(4.4, 0.06, 2.7, 0.01), roof, [0, 2.2, -2.2]);
    // גג משונן, כמו של בית חרושת
    for (let i = 0; i < 3; i++) { const x = -1.48 + i * 1.48; put(new T.CylinderGeometry(0.62, 0.62, 2.72, 3, 1), roof, [x, 2.44, -2.2], [-X, 0, 0], [1.18, 1, 0.75]); }
    for (const x of [-1.5, 1.5]) put(box(0.08, 1.56, 0.12, 0.01), trim, [x, 0.86, -0.78]);
  };
  group(stage[2], hall('#d6d9d6', '#aeb4b4', '#b9bfc0'));
  group(stage[2], put => { for (const x of [-2.5, -1.3]) for (const z of [-0.6, -0.15]) put(rod(0.025, 0.025, 2.2, 6), '#9aa4ab', [x, 1.1, z]); for (const y of [0.75, 1.5]) put(box(1.3, 0.05, 0.5, 0.01), '#c98647', [-1.9, y, -0.38]); put(rod(0.12, 0.09, 0.2, 12), '#ffd34d', [-1.7, 1.62, -0.38]); crates(put, [[1.6, 0, 0], [2.2, 0, 0.1], [1.9, 0.3, 0.05]]); });
  group(stage[3], hall('#ffd64a', '#2f9e95', '#3cb1a6'));
  group(stage[3], put => {
    put(box(2.98, 1.5, 0.04, 0.01), '#fff2cc', [0, 0.85, -3.5]); put(box(2.5, 0.52, 0.08, 0.03), '#2f9e95', [0, 2.62, -0.74]); for (const x of [-0.9, 0.9]) put(box(0.08, 0.3, 0.06, 0.01), '#2f9e95', [x, 2.3, -0.78]);
    put(rod(0.2, 0.26, 1.5, 18), '#ff6f61', [1.75, 2.9, -3]); for (const y of [2.75, 3.25]) put(rod(0.225, 0.235, 0.16, 18), '#fffaf0', [1.75, y, -3]);
    // המסוע
    put(box(BELT, 0.06, 0.4, 0.03), '#4a4f5c', [0, 0.62, 0]); for (const z of [-0.23, 0.23]) put(box(BELT, 0.12, 0.05, 0.02), '#2f9e95', [0, 0.62, z]); for (let i = 0; i < 6; i++) for (const z of [-0.18, 0.18]) put(box(0.06, 0.58, 0.06, 0.01), '#8d96a0', [-2.2 + i * 0.88, 0.3, z]);
    // מכונת המילוי ומיכל הלימונדה
    for (const x of [-0.75, 0.05]) put(box(0.1, 1.5, 0.12, 0.02), '#5a86c9', [x, 0.8, -0.34]); put(box(1, 0.24, 0.5, 0.05), '#5a86c9', [FILL, 1.45, -0.16]); put(rod(0.05, 0.03, 0.24, 12), '#d6dde2', [FILL, 1.25, 0]); put(rod(0.06, 0.06, 0.05, 12), '#ff6f61', [FILL - 0.28, 1.47, 0.1], [X, 0, 0]); put(rod(0.06, 0.06, 0.05, 12), '#7ed08a', [FILL - 0.1, 1.47, 0.1], [X, 0, 0]);
    crates(put, [[2.05, 0, -0.52], [1.5, 0, -0.55], [1.78, 0.3, -0.53], [-2.4, 0, 0.62], [-2.4, 0.3, 0.62]]);
    for (let i = 0; i < 9; i++) put(ball(0.075, 10, 8), '#ffd42e', [-2.56 + (i % 4) * 0.11, 0.63, 0.54 + (i / 4 | 0) * 0.09], [i, i, 0], [1.25, 1, 1]);
  });
  const tank = group(stage[3], put => { put(lathe(LEMON, 26), '#ffdb3a', [0, 0, 0], [0, 0, -1.3], 0.66); put(ball(0.2, 12, 8), '#5fae3f', [0.46, 0.2, 0], [0, 0, 0.5], [1, 0.16, 0.5]); }); tank.position.set(FILL, 1.82, -0.14);
  const crown = group(stage[3], put => { put(lathe(LEMON, 26), '#ffdb3a', [0, 0, 0], [0, 0, -1.3], 1.15); put(ball(0.28, 12, 8), '#5fae3f', [0.8, 0.36, 0], [0, 0, 0.5], [1, 0.16, 0.5]); put(ball(0.22, 12, 8), '#7cc05a', [0.62, 0.48, 0.06], [0, 0.7, 1.4], [1, 0.16, 0.5]); }); crown.position.set(-0.6, 3.3, -1.7);
  group(stage[3], put => { for (const x of [-1.86, 1.86]) put(box(0.42, 0.5, 0.03, 0.02), '#fff', [x, 1.35, -0.75]); }, panes);
  const sign = board('מפעל הלימונדה', 2.2, 0.38); sign.position.set(0, 2.62, -0.69); stage[3].add(sign);

  // בקבוקים: ריקים לפני המכונה, מלאים אחריה
  const bottle = c => fuse([{ g: rod(0.075, 0.075, 0.2, 12), c, p: [0, 0.1, 0] }, { g: rod(0.028, 0.072, 0.08, 12), c, p: [0, 0.24, 0] }, { g: rod(0.034, 0.034, 0.05, 10), c: '#2f9e95', p: [0, 0.3, 0] }, { g: rod(0.0765, 0.0765, 0.08, 12), c: '#fffaf0', p: [0, 0.1, 0] }]);
  const [empty, full] = ['#dcebf0', '#ffcf33'].map(c => { const m = new T.InstancedMesh(bottle(c), solid, COUNT); m.castShadow = true; m.frustumCulled = false; stage[3].add(m); return m; });
  const steam = new T.InstancedMesh(ball(0.2, 10, 8), new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.75 }), 6); steam.frustumCulled = false; stage[3].add(steam);
  const team = [['helper1', -1.35, -0.62, 0.15], ['helper0', 0.75, -0.62, -0.1]].map(([who, x, z, yaw]) => { const m = person(who); m.root.position.set(x, 0, z); m.root.rotation.y = yaw; stage[3].add(m.root); return m; });

  const d = new T.Object3D(); let shown = 0, next = 2;
  return {
    root, solo: true,
    show(k) { shown = k; stage.forEach((g, i) => { g.visible = i === k; }); },
    cheer() { if (shown === 3) for (const m of team) m.jump(3); },
    tick(dt) {
      if (shown < 3) return;
      const t = clock.value; let a = 0, b = 0;
      for (let i = 0; i < COUNT; i++) {
        const x = ((i / COUNT + t * 0.05) % 1 - 0.5) * BELT; d.position.set(x, 0.65, 0); d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix();
        if (x < FILL) empty.setMatrixAt(a++, d.matrix); else full.setMatrixAt(b++, d.matrix);
      }
      empty.count = a; full.count = b; empty.instanceMatrix.needsUpdate = full.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 6; i++) { const u = (i / 6 + t * 0.12) % 1; d.position.set(1.75 + u * u * 0.9, 3.7 + u * 1.3, -3); d.scale.setScalar((0.5 + u * 1.2) * (1 - smooth(0.7, 1, u))); d.updateMatrix(); steam.setMatrixAt(i, d.matrix); } steam.instanceMatrix.needsUpdate = true;
      tank.scale.set(1 + Math.sin(t * 5) * 0.015, 1 - Math.sin(t * 5) * 0.015, 1); crown.rotation.y = Math.sin(t * 0.6) * 0.4;
      if ((next -= dt) < 0) { next = 2 + Math.random() * 2; const m = team[Math.random() * 2 | 0]; if (Math.random() < 0.3) m.jump(1); else m.talk = 1.2; }
      for (const m of team) m.tick(dt);
    }
  };
}
