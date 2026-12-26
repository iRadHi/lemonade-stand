// פארק הלימונדה: מגרש, שער, מתקנים בבנייה, ופארק פתוח. אין כאן דוכן (solo)
import * as T from 'three';
import { rng, box, ball, rod, lathe, fuse, mesh, solid, canvas, speckle, clock, board } from './kit.js';
import { plane, lawnMap, tree, bush, hills, plant, grass, GREEN, DEEP } from './street.js';
import { ferris } from './fest.js';
import { person } from './people.js';

const X = Math.PI / 2, COLORS = ['#ff6f61', '#ffd34d', '#4fb8b0', '#b58ad0', '#5aa6e8', '#ff9f43'];
const LEMON = [[0.001, -0.62], [0.07, -0.6], [0.12, -0.52], [0.3, -0.4], [0.42, -0.18], [0.45, 0.03], [0.39, 0.25], [0.24, 0.43], [0.1, 0.52], [0.07, 0.6], [0.001, 0.62]];
export function park() {
  const root = new T.Group(), R = rng(601), G = [];
  plane(root, 60, 60, lawnMap(22, 22), 0, -0.02, -31); plane(root, 60, 14, lawnMap(22, 5), 0, -0.02, 6);
  hills(G, [[-14, 12, '#8fc27a'], [6, 15, '#9acca0'], [24, 13, '#86b985'], [-32, 14, '#a5cfae'], [40, 14, '#a5cfae']]);
  tree(G, -6, -3.6, 2.1, 1.25, 611, { ...DEEP, leaves: 600 }); tree(G, 6.2, -3.8, 2.2, 1.3, 612, { ...GREEN, leaves: 600 }); plant(root, G);
  grass(root, 2400, R, () => [(R() - 0.5) * 15, R() < 0.5 ? 2.3 + R() * 1.6 : -8.5 - R() * 3]);
  const group = (to, f, m = solid) => { const L = []; f((g, c, p, r, s) => L.push({ g, c, p, r, s })); const e = mesh(fuse(L), m); to.add(e); return e; };
  const lot = new T.Group(), gate = new T.Group(), site = new T.Group(), open = new T.Group(); root.add(lot, gate, site, open);
  const lemon = (put, x, y, z, k) => { put(lathe(LEMON, 24), '#ffdb3a', [x, y, z], [0, 0, -1.3], k); put(ball(0.24 * k, 12, 8), '#5fae3f', [x + 0.68 * k, y + 0.3 * k, z], [0, 0, 0.5], [1, 0.16, 0.5]); };

  /* ---------- 0: מגרש ריק ---------- */
  group(lot, put => {
    for (let i = 0; i < 8; i++) { const x = -3.5 + i; put(rod(0.03, 0.04, 0.5, 6), '#e8c48c', [x, 0.25, -0.5]); put(box(0.18, 0.12, 0.014, 0.004), COLORS[i % 6], [x + 0.09, 0.43, -0.5]); }
    for (const x of [-0.85, 0.85]) put(rod(0.04, 0.04, 1.3, 8), '#c98647', [x, 0.65, -0.1]);
    put(ball(0.7, 14, 9), '#b98f5a', [-2.4, 0, -2.6], [0, 0, 0], [1.5, 0.6, 0.9]); put(ball(0.55, 14, 9), '#9c7446', [2.3, 0, -3], [0, 0, 0], [1.3, 0.6, 0.9]);
  });
  const soon = board('כאן יקום פארק', 2.1, 0.55, { size: 0.55 }); soon.position.set(0, 1.25, -0.05); lot.add(soon);

  /* ---------- 1: שביל, גדר ושער ---------- */
  plane(gate, 2.3, 9, canvas(256, 512, (x, w, h) => { x.fillStyle = '#f0d9a8'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#dcbf86', '#fff4d6', '#cfae72'], 4500, 14, 5); }, [1, 4]), 0, 0.005, -2.6);
  group(gate, put => {
    for (const s of [-1, 1]) {
      put(box(0.42, 2.3, 0.42, 0.06), '#fffaf0', [s * 1.45, 1.15, -0.5]); for (let i = 0; i < 4; i++) put(box(0.45, 0.24, 0.45, 0.05), '#ff6f61', [s * 1.45, 0.35 + i * 0.55, -0.5]);
      put(box(0.56, 0.12, 0.56, 0.03), '#2f9e95', [s * 1.45, 2.34, -0.5]); lemon(put, s * 1.45, 2.66, -0.5, 0.42);
      for (let i = 0; i < 4; i++) { const x = s * (2 + i * 0.7); put(box(0.09, 0.66, 0.09, 0.02), '#fff6e0', [x, 0.33, -0.5]); for (const y of [0.26, 0.5]) put(box(0.7, 0.07, 0.04, 0.01), '#fff6e0', [x + s * 0.3, y, -0.5]); }
    }
    put(box(2.6, 0.62, 0.12, 0.05), '#2f9e95', [0, 2.28, -0.5]);
  });
  const sign = board('פארק הלימונדה', 2.44, 0.46); sign.position.set(0, 2.28, -0.43); gate.add(sign);

  /* ---------- 2: מתקנים בבנייה, בלי צבע ---------- */
  const C = [-2.35, -3.1];                             // הקרוסלה
  const base = (put, a, b) => { put(rod(1.25, 1.35, 0.18, 32), a, [C[0], 0.09, C[1]]); put(rod(0.16, 0.16, 1.9, 14), b, [C[0], 1.1, C[1]]); };
  group(site, put => {
    base(put, '#c9c5ba', '#aeb4b4'); put(new T.ConeGeometry(1.4, 0.7, 24, 1, true), '#d6d9d6', [C[0], 2.35, C[1]]);
    for (const z of [-0.22, 0.22]) put(new T.TorusGeometry(2.1, 0.05, 6, 40, Math.PI * 1.35), '#aeb4b4', [2.7, 2.75, -6 + z], [0, 0, -0.6]); for (const s of [-1, 1]) put(box(0.12, 3.1, 0.12, 0.02), '#8d96a0', [2.7 + s * 0.62, 1.35, -6.45], [0, 0, s * 0.42]);
    put(box(0.18, 4.4, 0.18, 0.01), '#ffc928', [0.4, 2.2, -5.4]); put(box(2.8, 0.14, 0.14, 0.01), '#ffc928', [1.4, 4.3, -5.4]); put(rod(0.012, 0.012, 0.9, 5), '#3b3f58', [2.5, 3.85, -5.4]);
    for (const [x, y] of [[1.9, 0], [2.45, 0], [2.15, 0.34]]) put(box(0.5, 0.34, 0.4, 0.02), '#d8954f', [x, y + 0.17, -1.6]);
  });

  /* ---------- 3: הפארק פתוח ---------- */
  const turn = ferris(open, [2.7, 2.75, -6]), ride = new T.Group(); ride.position.set(C[0], 0, C[1]); open.add(ride);
  group(open, put => {
    base(put, '#ff6f61', '#ffd34d'); put(rod(1.27, 1.27, 0.03, 32), '#fff2cc', [C[0], 0.19, C[1]]);
    // מזרקת לימונדה באמצע השביל
    put(rod(0.62, 0.7, 0.26, 28), '#fffaf0', [0, 0.13, -2.6]); put(rod(0.54, 0.54, 0.03, 28), '#ffe066', [0, 0.26, -2.6]); put(rod(0.07, 0.12, 0.6, 12), '#fffaf0', [0, 0.5, -2.6]); lemon(put, 0, 1.02, -2.6, 0.5);
    // דוכן קטן, כמו זה שהתחלנו בו
    put(box(0.9, 0.62, 0.5, 0.03), '#d8954f', [2.35, 0.31, -2.1]); put(box(1, 0.06, 0.6, 0.02), '#f0bb78', [2.35, 0.65, -2.1]); for (const s of [-1, 1]) put(box(0.05, 1.1, 0.05, 0.01), '#fffaf0', [2.35 + s * 0.42, 1.2, -2.25]);
    for (let i = 0; i < 6; i++) put(box(0.19, 0.03, 0.7, 0.01), i % 2 ? '#fffaf0' : '#f0564a', [1.875 + i * 0.19, 1.74, -2.1], [0.25, 0, 0]); for (let i = 0; i < 4; i++) put(ball(0.07, 10, 8), '#ffd42e', [2.1 + i * 0.16, 0.74, -2], [0, i, 0], [1.25, 1, 1]);
    // רכבת הרים ברקע
    for (let i = 0; i < 9; i++) { const u = i / 8, x = -6 + u * 7.2, y = 2.1 + Math.sin(u * 9) * 1.05; put(rod(0.05, 0.05, y, 6), '#fffaf0', [x, y / 2, -7.6]); }
    for (let i = 0; i < 32; i++) { const u = i / 32, w = 7.2 / 32, y = 2.1 + Math.sin(u * 9) * 1.05, k = Math.cos((u + 1 / 64) * 9) * 9 * 1.05 / 7.2; put(box(w * Math.hypot(1, k) + 0.03, 0.08, 0.26, 0.02), i % 2 ? '#4fb8b0' : '#3a9a93', [-6 + (u + 1 / 64) * 7.2, y + k * w / 2, -7.6], [0, 0, Math.atan(k)]); }
    for (let i = 0; i < 22; i++) { const u = i / 21; put(new T.ConeGeometry(0.09, 0.2, 3), COLORS[i % 6], [-3.6 + u * 7.2, 3.35 - Math.sin(u * Math.PI) * 0.4, -1.4], [Math.PI, 0, 0], [1, 1, 0.2]); }
    for (const x of [-3.6, 3.6]) put(rod(0.05, 0.06, 3.5, 8), '#fffaf0', [x, 1.7, -1.4]);
  });
  group(ride, put => {
    for (let i = 0; i < 12; i++) put(new T.ConeGeometry(1.42, 0.7, 2, 1, true, i / 12 * Math.PI * 2, Math.PI / 6), i % 2 ? '#fffaf0' : '#ff6f61', [0, 2.35, 0]); lemon(put, 0, 2.95, 0, 0.5); put(rod(1.42, 1.42, 0.08, 32), '#ffd34d', [0, 2, 0]);
  });
  const seats = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2, m = mesh(fuse([{ g: rod(0.025, 0.025, 1.8, 6), c: '#ffc928', p: [0, 0.55, 0] }, { g: lathe(LEMON, 18), c: i % 2 ? '#ffdb3a' : '#b7dc5a', r: [0, 0, -X], s: 0.48 }]), solid); m.position.set(Math.cos(a) * 0.92, 0.75, Math.sin(a) * 0.92); m.rotation.y = -a + X; ride.add(m); return m; });
  const cars = Array.from({ length: 3 }, (_, i) => { const m = mesh(fuse([{ g: box(0.42, 0.26, 0.32, 0.07), c: ['#ff6f61', '#ffd34d', '#5aa6e8'][i], p: [0, 0.2, 0] }, { g: ball(0.1, 10, 8), c: '#e8b48c', p: [0, 0.4, 0] }]), solid, false); open.add(m); return m; });
  const balloons = [[-1.5, 0.4, '#ff6f61'], [-1.3, 0.55, '#ffd34d'], [-1.65, 0.6, '#5aa6e8']].map(([x, h, c], i) => { const m = mesh(fuse([{ g: ball(0.15, 14, 10), c, p: [0, 1.6 + h, 0], s: [1, 1.2, 1] }, { g: rod(0.005, 0.005, 1 + h, 4), c: '#ffffff', p: [0, 0.95 + h / 2, 0] }]), solid, false); m.position.set(x + 0.15, 0, 0.35 - i * 0.05); open.add(m); return m; });
  const people = [[6, -1.45, 0.45, 0.5], [14, -0.6, 0.75, 2.9], [18, 0.55, 0.7, -2.7], [23, 1.45, 0.4, -0.5], [27, 0.85, -1.7, 2]].map(([seed, x, z, yaw]) => { const m = person(seed); m.root.position.set(x, 0, z); m.root.rotation.y = yaw; m.hold = seed % 2 === 0; open.add(m.root); return m; });

  let shown = 0, next = 1;
  return {
    root, solo: true,
    show(k) { shown = k; lot.visible = !k; gate.visible = k > 0; site.visible = k === 2; open.visible = k === 3; },
    cheer() { if (shown === 3) for (const m of people) m.jump(3); },
    tick(dt) {
      if (shown < 3) return;
      const t = clock.value; turn(t * 0.16); ride.rotation.y = t * 0.45; seats.forEach((m, i) => { m.position.y = 0.78 + Math.sin(t * 2 + i * 2) * 0.16; });
      cars.forEach((m, i) => { const u = (((t * 0.1) % 1.3) - i * 0.062), k = Math.cos(u * 9) * 9 * 1.05 / 7.2; m.visible = u > 0 && u < 1; m.position.set(-6 + u * 7.2, 2.14 + Math.sin(u * 9) * 1.05, -7.6); m.rotation.z = Math.atan(k); });
      balloons.forEach((m, i) => { m.rotation.z = Math.sin(t * 0.9 + i) * 0.06; });
      if ((next -= dt) < 0) { next = 0.8 + Math.random() * 1.4; const m = people[Math.random() * people.length | 0]; if (Math.random() < 0.5) m.jump(1); else m.talk = 1.2; }
      for (const m of people) m.tick(dt);
    }
  };
}
