// ירושלים, אילת ותל אביב: המקום הראשון בכל עיר. אותה במה כמו השכונה: הדוכן ב-0, הלקוחות הולכים לפניו, והרקע מאחור
import * as T from 'three';
import { rng, box, ball, rod, lathe, fuse, mesh, solid, canvas, speckle, clock } from './kit.js';
import { panes, plane, lawnMap, tree, bush, plant, grass, GREEN, DEEP } from './street.js';
import { water, palm } from './places.js';
import { person } from './people.js';

const slab = (w, h, d) => new T.BoxGeometry(w, h, d);
const maker = seed => { const R = rng(seed), P = [], glass = []; return { R, P, glass, add: (g, c, p, r, s) => P.push({ g, c, p, r, s }), pane: (g, p, r) => glass.push({ g, c: '#fff', p, r }), tone: (hex, k) => new T.Color(hex).multiplyScalar(1 + (R() - 0.5) * k) }; };
// אריחי אבן בשורות, לריצוף ולקירות
const blocks = (rx, ry, { gap, hue, sat, light, rows = 4, cols = 3, seed = 5 }) => canvas(512, 512, (x, w, h) => {
  const q = rng(seed), a = w / cols, b = h / rows; x.fillStyle = gap; x.fillRect(0, 0, w, h);
  for (let j = 0; j < rows; j++) for (let i = -1; i < cols; i++) { x.fillStyle = `hsl(${hue + q() * 8} ${sat + q() * 12}% ${light + q() * 9}%)`; x.beginPath(); x.roundRect(i * a + (j % 2) * a / 2 + 3, j * b + 3, a - 6, b - 6, 8); x.fill(); if (i === -1 && j % 2) { x.beginPath(); x.roundRect((cols - 1) * a + a / 2 + 3, j * b + 3, a - 6, b - 6, 8); x.fill(); } }
  speckle(x, w, h, ['#9d8a66', '#fffaf0', '#c9b58e'], 5000, seed + 1, 3);
}, [rx, ry]);
const upright = (root, w, h, map, x, y, z) => { const e = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: 0.95 })); e.position.set(x, y, z); e.receiveShadow = true; root.add(e); return e; };
const strollers = (root, list) => list.map(([seed, z, v, x]) => { const m = person(seed); m.root.position.set(x, 0, z); m.root.rotation.y = v > 0 ? Math.PI / 2 : -Math.PI / 2; root.add(m.root); return { m, v }; });
const stroll = (list, dt) => { for (const { m, v } of list) { const p = m.root.position; p.x += v * dt; if (Math.abs(p.x) > 8) p.x = -Math.sign(v) * 8; m.tick(dt); } };
const lamp = (add, pane, x, z, color) => { add(rod(0.045, 0.07, 2.7), color, [x, 1.35, z]); add(rod(0.13, 0.16, 0.16), color, [x, 0.08, z]); add(rod(0.16, 0.1, 0.05, 6), color, [x, 2.72, z]); pane(rod(0.15, 0.1, 0.3, 6), [x, 2.9, z]); add(new T.ConeGeometry(0.21, 0.18, 6), color, [x, 3.14, z]); };

/* ---------- ירושלים: שער בחומה, כיפות מאחור ודוכני שוק ---------- */
export function gate() {
  const root = new T.Group(), { R, P, glass, add, pane, tone } = maker(404), G = [], STONE = '#e9d5a6', EDGE = '#f3e4bf', Z = -7.4;
  plane(root, 40, 3.7, blocks(14, 1.3, { gap: '#b59f77', hue: 38, sat: 30, light: 76 }), 0, 0, 0.65); plane(root, 40, 12, blocks(14, 4.2, { gap: '#a58f6a', hue: 36, sat: 24, light: 68 }), 0, -0.1, 8.5);
  plane(root, 40, 8, blocks(14, 2.8, { gap: '#ab956d', hue: 38, sat: 28, light: 72, seed: 9 }), 0, -0.01, -5.1);
  for (let i = -14; i < 14; i++) add(box(1.395, 0.14, 0.2, 0.03), tone('#eadbb8', 0.1), [i * 1.4, -0.05, 2.56]);

  // החומה, השער ושני מגדלים
  const brick = (rx, ry, s) => blocks(rx, ry, { gap: '#b89c68', hue: 39, sat: 44, light: 74, rows: 5, cols: 3, seed: s });
  const GX = 1.7, half = 1.05, wall = new T.Group(), from = P.length;       // החומה נבנית בגודל מלא ומוקטנת בבת אחת
  wall.scale.setScalar(0.68); wall.position.set(GX * 0.32, 0, -9 - Z * 0.68); root.add(wall);
  upright(wall, 14, 4.1, brick(6, 1.8, 11), GX - half - 7, 2.05, Z); upright(wall, 14, 4.1, brick(6, 1.8, 12), GX + half + 7, 2.05, Z);
  for (const s of [-1, 1]) {
    add(slab(1.7, 5.3, 1.1), STONE, [GX + s * 1.95, 2.65, Z - 0.32]); upright(wall, 1.7, 5.3, brick(0.75, 2.3, 14), GX + s * 1.95, 2.65, Z + 0.24);
    for (let i = -1; i <= 1; i++) add(slab(0.4, 0.42, 1.1), EDGE, [GX + s * 1.95 + i * 0.62, 5.5, Z - 0.32]);
    add(slab(1.84, 0.12, 1.2), EDGE, [GX + s * 1.95, 5.24, Z - 0.32]); add(slab(0.16, 0.8, 0.06), '#5b4a31', [GX + s * 1.95, 3.7, Z + 0.25]);
  }
  // הקשת: צורה עם חור
  const arch = new T.Shape().moveTo(-half - 0.1, 0).lineTo(-half - 0.1, 4.7).lineTo(half + 0.1, 4.7).lineTo(half + 0.1, 0).lineTo(0.78, 0).lineTo(0.78, 2).absarc(0, 2, 0.78, 0, Math.PI, false).lineTo(-0.78, 0);
  add(new T.ExtrudeGeometry(arch, { depth: 0.5, bevelEnabled: false, curveSegments: 10 }), STONE, [GX, 0, Z - 0.35]);
  for (let i = 0; i < 11; i++) { const a = i / 10 * Math.PI; add(slab(0.26, 0.3, 0.12), tone(EDGE, 0.12), [GX + Math.cos(a) * 0.93, 2 + Math.sin(a) * 0.93, Z + 0.18], [0, 0, a - Math.PI / 2]); }
  for (const s of [-1, 1]) add(slab(0.55, 2.3, 0.08), '#7a4f2c', [GX + s * 0.98, 1.15, Z - 0.75], [0, s * -1.1, 0]);
  add(slab(3, 3.4, 0.1), '#caa86e', [GX, 1.7, Z - 3.4]); add(slab(0.8, 1.5, 0.12), '#3d8f8a', [GX + 0.2, 0.75, Z - 3.32]);
  for (let i = -1; i <= 1; i++) add(slab(0.4, 0.4, 0.5), EDGE, [GX + i * 0.72, 4.88, Z - 0.1]);
  for (let i = 0; i < 15; i++) { add(slab(0.5, 0.44, 0.5), tone(EDGE, 0.08), [GX - 3.2 - i * 0.86, 4.3, Z - 0.22]); if (i < 9) add(slab(0.5, 0.44, 0.5), tone(EDGE, 0.08), [GX + 3.2 + i * 0.86, 4.3, Z - 0.22]); }
  wall.add(mesh(fuse(P.splice(from), { ao: 0.18 }), solid));

  // העיר שמעל החומה: בתי אבן, כיפות ומגדלים
  const house = (x, y, z, w, h, roof) => {
    add(slab(w, h, 1.8), tone('#ecd9ae', 0.12), [x, y + h / 2, z]); add(slab(w + 0.1, 0.1, 1.9), EDGE, [x, y + h, z]);
    for (let i = 0; i < Math.round(w / 0.75); i++) for (let j = 0; j < 2; j++) { const wx = x + (i + 0.5) * 0.72 - w / 2 + 0.1, wy = y + h - 0.6 - j * 0.9; pane(slab(0.24, 0.42, 0.05), [wx, wy, z + 0.91]); pane(rod(0.12, 0.12, 0.05, 10), [wx, wy + 0.21, z + 0.91], [Math.PI / 2, 0, 0]); }
    if (roof) add(new T.SphereGeometry(w * 0.32, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), roof, [x, y + h, z]);
  };
  const ROOF = ['#fff4d8', null, '#8fb7b5', null, '#e8cf9a'];
  for (let r = 0; r < 3; r++) for (let x = -11 - r; x < 12 + r; x += 2.1 + R() * 0.4) house(x + (r % 2), 0.2 + r * 0.5, -11.5 - r * 2.8, 1.7 + R() * 0.4, 2.7 + R() * 0.7, ROOF[R() * 5 | 0]);
  // כיפת הזהב, מגדל דוד ומגדל פעמונים
  const D = [2.6, 2.7, -22]; add(rod(2.3, 2.3, 1.7, 8), '#4d8fb3', [D[0], D[1], D[2]]); add(rod(2.42, 2.42, 0.2, 8), '#f4e6c2', [D[0], D[1] + 0.9, D[2]]); add(rod(1.55, 1.55, 0.7, 20), '#5aa3b8', [D[0], D[1] + 1.3, D[2]]);
  const gold = mesh(new T.SphereGeometry(1.62, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.12, 1), new T.MeshStandardMaterial({ color: '#f7bf35', roughness: 0.28, metalness: 0.45, emissive: '#a86a00', emissiveIntensity: 0.3 }), false); root.add(gold); gold.position.set(D[0], D[1] + 1.62, D[2]); add(rod(0.05, 0.05, 0.6, 6), '#f7bf35', [D[0], D[1] + 3.6, D[2]]);
  add(rod(0.5, 0.58, 6.5, 10), '#f0dfb8', [6.9, 1.4, -21]); add(rod(0.72, 0.6, 0.35, 10), EDGE, [6.9, 4, -21]); add(rod(0.38, 0.42, 1, 10), '#f0dfb8', [6.9, 4.6, -21]); add(new T.ConeGeometry(0.46, 1, 10), '#6d9a9b', [6.9, 5.5, -21]);
  add(slab(1.2, 6, 1.2), '#e6cf9c', [-0.9, 1.2, -22]); add(slab(1.4, 0.2, 1.4), EDGE, [-0.9, 4.2, -22]); add(new T.ConeGeometry(0.95, 1.3, 4), '#b8694a', [-0.9, 4.9, -22], [0, Math.PI / 4, 0]); pane(slab(0.45, 0.9, 0.1), [-0.9, 3.3, -21.38]);
  for (const [x, z, a, b, c] of [[-16, -40, 20, 9.5, '#a9b97e'], [12, -42, 24, 8.5, '#bcc48b'], [34, -44, 18, 11, '#a9b97e']]) add(ball(1, 24, 12), c, [x, 0, z], [0, 0, 0], [a, b, 6]);

  // דוכן תבלינים ועגלת כעכים
  const awn = (x, z, w, a, b) => { for (const s of [-1, 1]) add(rod(0.03, 0.03, 2, 6), '#8a5a35', [x + s * w / 2, 1, z + 0.45]); for (let i = 0; i < 8; i++) add(slab(w / 8, 0.05, 1.3), i % 2 ? a : b, [x + (i - 3.5) * w / 8, 2.12, z], [0.3, 0, 0]); add(box(w, 0.7, 0.8, 0.03), '#b27a45', [x, 0.35, z]); };
  awn(-2.3, -4.6, 2.3, '#c8483c', '#fff1d2'); ['#e8a21f', '#c4402c', '#7d9a3c', '#d9701f', '#8a4b2a', '#f0cf4c'].forEach((c, i) => { const x = -3.15 + (i % 3) * 0.85, z = -4.75 + (i / 3 | 0) * 0.38; add(rod(0.2, 0.15, 0.16, 12), '#e9d2a0', [x, 0.77, z]); add(new T.ConeGeometry(0.19, 0.3, 12), c, [x, 0.98, z]); });
  add(box(1.3, 0.12, 0.7, 0.03), '#4a86a8', [3.1, 0.8, -3.2]); for (const s of [-1, 1]) add(new T.TorusGeometry(0.32, 0.04, 6, 18), '#5b3a22', [3.1 + s * 0.42, 0.34, -2.82]); add(slab(1.2, 0.36, 0.6), '#5c9bbd', [3.1, 0.58, -3.2]);
  for (let i = 0; i < 12; i++) add(new T.TorusGeometry(0.13, 0.045, 6, 12), tone('#c9822f', 0.2), [2.65 + (i % 4) * 0.3, 0.9 + (i / 4 | 0) * 0.08, -3.3 + (i % 3) * 0.12], [Math.PI / 2 - 0.2, 0, 0], [1.25, 0.85, 1]);
  lamp(add, pane, -2.25, -1.45, '#3b4038'); lamp(add, pane, 4.4, -1.9, '#3b4038');
  // שרשרת דגלונים בין המגדל לדוכן השוק, ועציצים
  for (let i = 0; i < 15; i++) { const u = i / 14; add(new T.ConeGeometry(0.13, 0.26, 3), ['#e2574c', '#ffc928', '#4fb8b0', '#5a86c9'][i % 4], [-4.2 + u * 4.2, 2.9 - Math.sin(u * Math.PI) * 0.5 + u * 0.5, -4.6 - u * 4], [Math.PI, 0.5, 0], [1, 1, 0.2]); }
  for (const x of [0.15, 4.1]) add(lathe([[0.001, 0], [0.2, 0], [0.3, 0.42], [0.33, 0.46], [0.001, 0.44]], 14), '#c4714a', [x, 0, x > 1 ? -2.6 : -2.4]);
  root.add(mesh(fuse(P, { ao: 0.18 }), solid), mesh(fuse(glass), panes, false));

  const OLIVE = { dark: '#55703f', light: '#b9c98a' };
  tree(G, -4.9, -3.4, 1.6, 1.05, 141, { ...OLIVE, leaves: 1100 }); tree(G, 5.7, -5, 1.7, 1.1, 142, { ...OLIVE, leaves: 900 });
  bush(G, 0.15, -2.4, 0.3, '#ff8fa8', 143, DEEP); bush(G, 4.1, -2.6, 0.3, '#d95cc0', 144); for (const g of G.slice(-2)) g.translate(0, 0.4, 0);
  for (const [x, z] of [[-0.9, -10], [6.4, -10.4], [-7.4, -10.2]]) G.push(fuse([0, 1, 2, 3].map(i => ({ g: ball(0.5 - i * 0.09, 10, 8), c: ['#2f5c3a', '#356642', '#3d714a', '#467c52'][i], p: [x, 2.2 + i * 0.7, z], s: [0.8, 1.5, 0.8], sway: 0.25 + i * 0.15 })), { sway: true }));
  plant(root, G);
  const folk = strollers(root, [[23, -5.6, 0.5, -3], [26, -6.2, -0.4, 4]]);
  // יונים שמנקרות ברחבה
  const doveGeo = fuse([{ g: ball(0.09, 8, 6), c: '#b9c2cc', p: [0, 0.1, 0], s: [0.8, 0.8, 1.4] }, { g: ball(0.05, 7, 5), c: '#7f93a8', p: [0, 0.2, 0.1] }, { g: new T.ConeGeometry(0.015, 0.05, 5), c: '#e8a13a', p: [0, 0.19, 0.165], r: [Math.PI / 2, 0, 0] }]);
  const doves = [[-1.2, -2.6], [0.9, -3], [1.4, -2.7], [-0.3, -3.5]].map(([x, z], i) => { const d = mesh(doveGeo, solid); d.position.set(x, 0, z); d.rotation.y = i * 1.9; root.add(d); return d; });
  return { root, tick(dt) { stroll(folk, dt); doves.forEach((d, i) => { const t = clock.value * 0.8 + i * 1.7; d.rotation.x = Math.max(0, Math.sin(t * 5)) * (Math.sin(t) > 0 ? 0.6 : 0); d.rotation.y += Math.sin(t * 0.7) * dt * 0.6; }); } };
}

/* ---------- אילת: טיילת, מפרץ טורקיז, הרים אדומים ודולפינים ---------- */
export function reef() {
  const root = new T.Group(), { R, P, glass, add, pane, tone } = maker(505), G = [];
  plane(root, 40, 3.7, blocks(15, 1.4, { gap: '#cdb594', hue: 28, sat: 42, light: 84 }), 0, 0, 0.65); plane(root, 40, 12, blocks(15, 4.5, { gap: '#bda27f', hue: 24, sat: 36, light: 76 }), 0, -0.1, 8.5);
  for (let i = -14; i < 14; i++) { add(box(1.395, 0.14, 0.2, 0.03), i % 2 ? '#fffaf0' : '#3fb3c4', [i * 1.4, -0.05, 2.56]); add(box(1.39, 0.3, 0.3, 0.05), tone('#fff4e2', 0.06), [i * 1.4, 0.1, -1.6]); }
  plane(root, 60, 3.4, canvas(256, 256, (x, w, h) => { x.fillStyle = '#f2d3a2'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#d9ad74', '#fff0d2', '#c99a63', '#e8b98f'], 5200, 41, 4); }, [22, 1.2]), 0, -0.04, -3.3);
  const slope = plane(root, 60, 2, canvas(64, 64, (x, w, h) => { x.fillStyle = '#e6c394'; x.fillRect(0, 0, w, h); }), 0, -0.12, -5.8); slope.rotation.x += 0.09;
  const sea = water(90, 44, -5.6); sea.material.color.set('#22c0c8'); sea.position.set(0, -0.12, -27.6); root.add(sea);

  // ההרים האדומים שמעבר למפרץ: רכסים זוויתיים
  const red = [], ridge = (z, n, w, h, c1, c2, seed) => { const q = rng(seed); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w * 0.62 + (q() - 0.5) * w * 0.3, k = h * (0.6 + q() * 0.55); red.push({ g: new T.ConeGeometry(w * 0.62, k, 9, 4), c: (v, c) => c.set(c1).lerp(new T.Color(c2), Math.min(1, Math.max(0, v.y / k + Math.sin(v.x * 3 + v.y * 5) * 0.12))), p: [x, k / 2 - 0.4, z], r: [0, q() * 3, 0], s: [1, 1, 0.5] }); } };
  ridge(-44, 15, 8, 5.6, '#b98a9c', '#e3b0ac', 6); ridge(-38, 15, 7, 3.7, '#b05a48', '#f0a47c', 7);
  root.add(mesh(fuse(red), new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false }), false));
  // עיר קטנה על החוף שממול
  for (let i = 0; i < 26; i++) add(slab(0.8 + R() * 0.7, 0.6 + R() * 1.1, 0.6), tone('#fff1de', 0.12), [-16 + i * 1.3, 0.2, -34.5]);

  // מצפה תת־ימי: גשר לבן ומגדל עגול
  const ox = 3.7, oz = -17; add(slab(9, 0.12, 0.7), '#fffaf0', [ox + 4.6, 0.62, oz]); for (let i = 0; i < 6; i++) add(rod(0.07, 0.07, 1.3, 6), '#dfe8ea', [ox + 1 + i * 1.5, 0.1, oz]); for (const z of [-0.32, 0.32]) add(slab(9, 0.04, 0.04), '#3fb3c4', [ox + 4.6, 1.0, oz + z]);
  add(rod(1.15, 1.35, 0.7, 20), '#fffaf0', [ox, 0.4, oz]); add(rod(0.5, 0.62, 3.4, 16), '#ffffff', [ox, 2.4, oz]); add(rod(1.15, 0.7, 0.5, 20), '#fffaf0', [ox, 4.1, oz]); pane(rod(1.05, 1.1, 0.5, 20), [ox, 4.55, oz]); add(rod(0.5, 1.2, 0.35, 20), '#3fb3c4', [ox, 4.95, oz]); add(rod(0.03, 0.03, 1.1, 5), '#fff', [ox, 5.6, oz]); add(slab(0.55, 0.32, 0.03), '#ff7f6e', [ox + 0.28, 5.95, oz]);

  // מלונות בצד, סככות קש, מגבות וגלשנים
  for (const [x, z, w, h, c] of [[-9.6, -11, 3.6, 5.4, '#fff3e2'], [-13.4, -13, 3.4, 7, '#ffe2cf'], [12.5, -9, 4, 5.6, '#fff3e2']]) { add(slab(w, h, 2.6), c, [x, h / 2, z]); for (let j = 0; j < h / 0.8 - 1; j++) { add(slab(w + 0.1, 0.07, 3), '#ffffff', [x, 0.8 + j * 0.8, z]); for (let i = 0; i < 4; i++) pane(slab(w / 5.4, 0.42, 0.05), [x + (i - 1.5) * w / 4.3, 1.18 + j * 0.8, z + 1.31]); } }
  const hut = (x, z, k) => { add(rod(0.05, 0.06, 2, 8), '#a9794a', [x, 1, z]); add(new T.ConeGeometry(1.05 * k, 0.6, 14), '#d9a955', [x, 2.15, z]); add(new T.ConeGeometry(0.72 * k, 0.5, 14), '#e8c070', [x, 2.42, z]); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; add(slab(0.07, 0.24, 0.03), tone('#c9954a', 0.25), [x + Math.cos(a) * 1.0 * k, 1.8, z + Math.sin(a) * 1.0 * k], [0, -a, 0]); } };
  hut(-3.1, -3.7, 1); hut(2.7, -3.9, 0.95); hut(6, -3.4, 1); hut(-6.8, -3.5, 1);
  for (const [x, c] of [[-2, '#ff7f6e'], [3.7, '#ffc928'], [-5.4, '#3fb3c4']]) { for (let i = 0; i < 4; i++) { add(slab(0.55, 0.03, 0.3), i % 2 ? '#fff' : c, [x, 0.3, -3.8 + i * 0.3]); } add(slab(0.55, 0.03, 0.55), c, [x, 0.5, -4.15], [0.9, 0, 0]); for (const s of [-0.22, 0.22]) for (const z of [-3.8, -2.95]) add(rod(0.02, 0.02, 0.3, 5), '#fff', [x + s, 0.14, z]); }
  [['#ff6f61', '#fff'], ['#ffc928', '#3fb3c4'], ['#8a78c9', '#fff']].forEach(([a, b], i) => { add(ball(0.26, 14, 10), a, [0.5 + i * 0.52, 0.85, -2.55], [0.12, 0, 0.06 - i * 0.05], [0.85, 3.3, 0.16]); add(slab(0.05, 1.5, 0.05), b, [0.5 + i * 0.52, 0.85, -2.52], [0.12, 0, 0.06 - i * 0.05]); });
  add(slab(1.7, 0.07, 0.07), '#a9794a', [1.02, 0.95, -2.72]); for (const x of [0.2, 1.85]) add(rod(0.035, 0.04, 1, 6), '#a9794a', [x, 0.47, -2.72]);
  lamp(add, pane, -2.3, -1.35, '#3f8f9f'); lamp(add, pane, 4.3, -1.35, '#3f8f9f');
  root.add(mesh(fuse(P, { ao: 0.12 }), solid), mesh(fuse(glass), panes, false));

  G.push(palm(-3.9, -2.4, 3.6, 0.2, 171), palm(4.9, -2.6, 3.8, -0.15, 172), palm(-7.4, -5, 4.4, 0.18, 173), palm(8.2, -4.8, 4.4, -0.18, 174));
  for (const [i, [x, t]] of [[-1.1, '#ff5fa2'], [2.4, '#ff8f4d'], [-3.1, '#ff5fa2']].entries()) bush(G, x, -2.05, 0.27, t, 180 + i, i % 2 ? GREEN : DEEP);
  plant(root, G);

  // יאכטות ומצנח גלישה
  const yacht = k => { const m = mesh(fuse([{ g: ball(0.7, 16, 8), c: '#ffffff', s: [2, 0.5, 0.6] }, { g: slab(2.3, 0.08, 0.7), c: '#3fb3c4', p: [0, 0.24, 0] }, { g: box(1.1, 0.4, 0.5, 0.1), c: '#ffffff', p: [-0.1, 0.48, 0] }, { g: slab(0.8, 0.14, 0.52), c: '#2c4f68', p: [-0.05, 0.52, 0] }, { g: rod(0.03, 0.03, 1.1, 5), c: '#cfd8dc', p: [-0.3, 1.1, 0] }]), solid, false); m.scale.setScalar(k); root.add(m); return m; };
  const boats = [yacht(1.1), yacht(1.5)];
  // דולפינים: קפיצה בקשת ואז צלילה
  const fin = new T.ConeGeometry(0.1, 0.3, 4), dolphinGeo = fuse([{ g: ball(0.3, 16, 10), c: (v, c) => c.set(v.y < -0.06 ? '#e4eef2' : '#5f8ea8'), s: [2.3, 0.85, 0.75] }, { g: ball(0.1, 10, 8), c: '#5f8ea8', p: [0.72, -0.05, 0], s: [1.9, 0.65, 0.8] }, { g: fin, c: '#4d7a94', p: [-0.05, 0.32, 0], r: [0, 0, 0.6], s: [1, 1, 0.35] }, { g: rod(0.05, 0.14, 0.4, 8), c: '#5f8ea8', p: [-0.75, 0, 0], r: [0, 0, Math.PI / 2] }, { g: box(0.2, 0.05, 0.62, 0.02), c: '#4d7a94', p: [-0.95, 0, 0] }, { g: ball(0.025, 6, 5), c: '#1b2a33', p: [0.55, 0.05, 0.16] }]);
  const pod = [[0, -1.2, -9.5, 1], [0.5, 0.2, -10.4, 0.85], [4.2, 2.8, -12, 1]].map(([o, x, z, k]) => { const m = mesh(dolphinGeo, solid, false); m.scale.setScalar(k); m.userData = { o, x, z }; root.add(m); return m; });
  return { root, tick() {
    const t = clock.value;
    boats.forEach((b, i) => { b.position.set((i ? 5 : -5) + Math.sin(t * 0.05 + i * 2) * 3, 0.12 + Math.sin(t * 1.1 + i) * 0.06, i ? -31 : -22); b.rotation.set(0, i ? Math.PI : 0, Math.sin(t * 0.9 + i) * 0.04); });
    for (const m of pod) { const { o, x, z } = m.userData, u = ((t + o) % 7) / 1.7; m.visible = u < 1; m.position.set(x - 1.5 + u * 3, -0.7 + Math.sin(u * Math.PI) * 2, z); m.rotation.z = Math.cos(u * Math.PI) * 0.95; }
  } };
}

/* ---------- תל אביב: שדרה, בתים לבנים, מגדלים, ודוכן מתחרה ממול ---------- */
export function boulevard() {
  const root = new T.Group(), { R, P, glass, add, pane, tone } = maker(606), G = [];
  plane(root, 40, 3.7, blocks(15, 1.4, { gap: '#b9b4a8', hue: 40, sat: 10, light: 82 }), 0, 0, 0.65); plane(root, 60, 3.6, lawnMap(22, 1.4), 0, -0.02, -2.95);
  // שביל אופניים לפני הבתים
  plane(root, 40, 2.3, canvas(256, 256, (x, w, h) => { x.fillStyle = '#c9695a'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#a84f43', '#e08a7a'], 3000, 51, 3); x.fillStyle = '#fff6e8'; for (let i = 0; i < 2; i++) x.fillRect(i * 128 + 20, 122, 70, 12); }, [12, 1]), 0, 0, -5.85);
  plane(root, 40, 12, canvas(256, 256, (x, w, h) => { x.fillStyle = '#69707c'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#4f5561', '#8b93a0', '#a3aab5'], 5000, 9, 3); }, [16, 5]), 0, -0.12, 8.5); plane(root, 60, 6, blocks(20, 2, { gap: '#b9b4a8', hue: 40, sat: 8, light: 78, seed: 8 }), 0, -0.01, -9.95);
  for (let i = -14; i < 14; i++) { add(box(1.395, 0.16, 0.2, 0.03), i % 2 ? '#f4f1ea' : '#4c5560', [i * 1.4, -0.06, 2.56]); add(box(1.39, 0.12, 0.14, 0.03), '#e9e5da', [i * 1.4, 0.02, -1.15]); add(box(1.39, 0.12, 0.14, 0.03), '#e9e5da', [i * 1.4, 0.02, -4.68]); }

  // בתים בסגנון הבינלאומי: פינות עגולות, מרפסות סרט, עמודים
  const bau = (x, z, w, floors, wall, trim, side) => {
    const F = 1.05, f = z + 1.2;
    add(slab(w - 0.4, 0.9, 1.7), tone('#d8d2c4', 0.05), [x, 0.45, z - 0.3]); for (let i = 0; i < 4; i++) add(rod(0.07, 0.07, 0.95, 8), '#ffffff', [x + (i - 1.5) * (w - 0.6) / 3, 0.47, f - 0.15]);
    pane(slab(0.7, 0.75, 0.05), [x, 0.42, z + 0.56]);
    add(slab(w, floors * F, 2.4), wall, [x, 0.9 + floors * F / 2, z]); add(slab(w + 0.12, 0.14, 2.52), '#fffdf8', [x, 0.95 + floors * F, z]);
    for (let j = 0; j < floors; j++) {
      const y = 0.9 + j * F, bw = w * 0.56, bx = x + side * (w / 2 - bw / 2 + 0.1);
      add(slab(bw, 0.36, 0.5), '#fffdf8', [bx, y + 0.2, f + 0.24]); add(rod(0.5, 0.5, 0.36, 14), '#fffdf8', [bx + side * bw / 2, y + 0.2, f]); add(slab(bw, 0.05, 0.52), trim, [bx, y + 0.4, f + 0.24]);
      pane(slab(bw * 0.8, 0.48, 0.05), [bx, y + 0.66, f + 0.01]);
      for (let i = 0; i < 2; i++) pane(slab(w * 0.13, 0.42, 0.05), [x - side * (w * 0.14 + i * w * 0.2), y + 0.62, f + 0.01]);
      if (j === 1) for (let i = 0; i < 5; i++) add(ball(0.09, 7, 5), i % 2 ? '#ff8fa8' : '#5f9a34', [bx - 0.4 + i * 0.2, y + 0.46, f + 0.42]);
    }
    add(rod(0.16, 0.16, 0.5, 10), '#fff', [x - w * 0.2, 1.25 + floors * F, z], [0, 0, Math.PI / 2]); add(slab(0.55, 0.03, 0.42), '#2c4f78', [x - w * 0.2, 1.12 + floors * F, z + 0.4], [0.6, 0, 0]);
  };
  bau(-3.5, -12, 3.6, 3, '#fbf7ee', '#4fb8b0', 1); bau(0.6, -12.3, 3.5, 2, '#fff0d8', '#ff7f6e', -1); bau(4.8, -12, 3.6, 2, '#f3f6f4', '#5a86c9', 1); bau(-7.6, -12, 3.6, 2, '#ffe6da', '#f0a63c', -1); bau(8.9, -12, 3.6, 3, '#fbf7ee', '#4fb8b0', -1);

  // קו הרקיע: מגדל עגול, מרובע ומשולש, וכמה נמוכים יותר
  const facade = (rx, ry, a, b) => new T.MeshStandardMaterial({ map: canvas(64, 64, (x) => { x.fillStyle = a; x.fillRect(0, 0, 64, 64); x.fillStyle = b; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) x.fillRect(i * 16 + 2, j * 16 + 3, 12, 9); }, [rx, ry]), roughness: 0.45 });
  const tower = (g, m, x, y, z, ry = 0) => { const e = mesh(g, m, false); e.position.set(x, y, z); e.rotation.y = ry; root.add(e); };
  tower(rod(1.1, 1.1, 7, 24), facade(6, 7, '#f2f5f6', '#7fb0c8'), 5.6, 3.5, -30); tower(slab(1.8, 6.2, 1.8), facade(2, 6, '#eef0f0', '#86a9c4'), 2.7, 3.1, -31, 0.5); tower(rod(1.4, 1.4, 6.6, 3), facade(5, 6, '#f6f1ea', '#94b4c6'), 0, 3.3, -30, 0.3);
  tower(slab(1.7, 5, 1.7), facade(2, 5, '#dfe8ec', '#6f9fb8'), -2.4, 2.5, -28, 0.2); tower(slab(1.9, 5.4, 1.7), facade(2, 5, '#f0e6da', '#8ab0c2'), 8.2, 2.7, -28, -0.2);
  add(rod(0.05, 0.05, 2, 5), '#e2574c', [2.7, 7.1, -31]); for (const [x, y] of [[5.6, 7.1], [0, 6.7]]) add(rod(0.6, 0.75, 0.25, 16), '#dfe5e7', [x, y, -30]);
  // דוכן מתחרה: גגון אדום ושלט מחיר
  const kx = 3.05, kz = -3.35;
  add(box(1.5, 0.85, 0.6, 0.04), '#e2574c', [kx, 0.43, kz]); add(box(1.62, 0.07, 0.72, 0.02), '#fffaf0', [kx, 0.88, kz]); for (const s of [-1, 1]) for (const z of [-0.28, 0.28]) add(rod(0.03, 0.03, 1.2, 6), '#fffaf0', [kx + s * 0.72, 1.45, kz + z]);
  for (let i = 0; i < 9; i++) { add(slab(0.19, 0.05, 0.95), i % 2 ? '#fffaf0' : '#d8433a', [kx + (i - 4) * 0.19, 2.12, kz + 0.05], [0.28, 0, 0]); add(rod(0.095, 0.095, 0.04, 10), i % 2 ? '#fffaf0' : '#d8433a', [kx + (i - 4) * 0.19, 1.98, kz + 0.51], [Math.PI / 2, 0, 0]); }
  add(lathe([[0.001, 0], [0.12, 0], [0.13, 0.28], [0.1, 0.32], [0.001, 0.3]], 14), '#ff8fa8', [kx - 0.45, 0.92, kz + 0.05]); for (let i = 0; i < 4; i++) add(rod(0.05, 0.04, 0.13, 10), '#ffb0c4', [kx + 0.05 + i * 0.15, 0.98, kz + 0.12]);
  const cross = canvas(256, 128, (c, a, b) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, a, b); c.font = '800 62px "Rubik Variable", sans-serif'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#d8433a'; c.fillText('פטל קר', a / 2, b / 2 + 5); });
  upright(root, 1.1, 0.5, cross, kx, 0.44, kz + 0.31);
  // ספסל, פנסים ועמדת קורקינטים
  for (let i = 0; i < 4; i++) add(box(1.3, 0.04, 0.09, 0.01), tone('#c98647', 0.15), [-1.2, 0.42, -1.75 + i * 0.105]); for (const x of [-1.7, -0.7]) add(box(0.06, 0.42, 0.4), '#3b4a52', [x, 0.21, -1.6]);
  lamp(add, pane, -2.35, -1.45, '#4c5560'); lamp(add, pane, 4.5, -1.6, '#4c5560');
  root.add(mesh(fuse(P, { ao: 0.12 }), solid), mesh(fuse(glass), panes, false));

  tree(G, -3.6, -3.4, 2.3, 1.2, 191, { ...DEEP, leaves: 1100 }); tree(G, 5.6, -3.6, 2.3, 1.2, 192, { ...GREEN, leaves: 900 }); tree(G, 1, -7.9, 1.7, 0.85, 193, { ...DEEP, leaves: 700, size: 0.09, tint: ['#c79bff', 0.45] }); tree(G, -5.6, -8, 1.8, 0.9, 194, { ...GREEN, leaves: 500 });
  for (const [i, [x, t]] of [[0.3, '#ff8fa8'], [1.4, '#ffd34d'], [-2.7, '#c79bff']].entries()) bush(G, x, -2.2, 0.3, t, 200 + i, i % 2 ? GREEN : DEEP);
  plant(root, G);
  grass(root, 3600, R, () => { const x = (R() - 0.5) * (R() < 0.6 ? 9 : 16), z = -1.35 - R() * 3.2; return Math.abs(x - kx) < 0.95 && z < -2.7 && z > -3.9 ? null : [x, z]; });

  const other = person(31); other.root.position.set(kx, 0.05, kz - 0.5); other.ground = 0.05; root.add(other.root);
  // רוכבי קורקינט בשביל
  const kick = fuse([{ g: box(0.75, 0.05, 0.17, 0.02), c: '#2f3a44', p: [0, 0.12, 0] }, { g: rod(0.02, 0.02, 0.95, 6), c: '#2fae8f', p: [0.4, 0.6, 0], r: [0, 0, 0.1] }, { g: rod(0.018, 0.018, 0.42, 6), c: '#2f3a44', p: [0.35, 1.07, 0], r: [Math.PI / 2, 0, 0] }, ...[-0.36, 0.42].map(x => ({ g: rod(0.09, 0.09, 0.05, 12), c: '#20262c', p: [x, 0.09, 0], r: [Math.PI / 2, 0, 0] }))]);
  const riders = [[17, 1.7, -5.5, -4], [28, -1.4, -6.2, 5]].map(([seed, v, z, x]) => { const g = new T.Group(), m = person(seed); m.root.position.y = 0.15; m.ground = 0.15; m.root.rotation.y = Math.PI / 2; g.add(mesh(kick, solid), m.root); g.position.set(x, 0, z); g.rotation.y = v > 0 ? 0 : Math.PI; root.add(g); return { g, m, v }; });
  return { root, tick(dt) { other.look = null; other.tick(dt); for (const { g, m, v } of riders) { g.position.x += v * dt; if (Math.abs(g.position.x) > 9) g.position.x = -Math.sign(v) * 9; m.tick(dt); } } };
}
