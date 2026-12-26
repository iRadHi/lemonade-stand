// הדוכן: עץ, סוכך, שלט, קנקן שנמזג וכוסות. קדמת הדוכן פונה ל-z+
import * as T from 'three';
import { rng, box, ball, rod, lathe, fuse, mesh, solid, windy, canvas, foliage, speckle, clamp, smooth, mix, clock } from './kit.js';

export const TOP = 0.86;                       // גובה הדלפק
export const CASH = new T.Vector3(-0.28, TOP + 0.2, 0.08);
const JUG = new T.Vector3(0.5, TOP, 0.02);
export const SPOTS = [[0.94, 0.06], [0.82, 0.24], [0.1, 0.24]].map(([x, z]) => new T.Vector3(x, TOP, z));  // כוס לכל מקום בתור

export const lemonade = new T.MeshStandardMaterial({ color: '#ffd83d', roughness: 0.25, emissive: '#ffb300', emissiveIntensity: 0.18 });
const glass = new T.MeshStandardMaterial({ color: '#eafaff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide, envMapIntensity: 2.2 });
const cupGlass = lathe([[0.001, 0], [0.042, 0], [0.055, 0.15], [0.058, 0.152], [0.05, 0.15], [0.038, 0.01]], 16);
const cupFill = lathe([[0.001, 0], [0.037, 0], [0.049, 0.12], [0.001, 0.12]], 16); cupFill.translate(0, 0.008, 0);
const lemon = (p, r = [0, 0, 0], k = 1) => ({ g: ball(0.062, 12, 9), c: (v, c) => c.set('#ffd42e'), p, r, s: [1.28 * k, k, k] });

const strawGeo = fuse([{ g: rod(0.007, 0.007, 0.2, 6), c: '#f0564a', p: [0.015, 0.13, 0], r: [0, 0, -0.16] }]);

export function cup() {
  const g = new T.Group(), fill = new T.Mesh(cupFill, lemonade);
  const straw = mesh(strawGeo, solid, false);
  g.add(fill, straw, new T.Mesh(cupGlass, glass)); g.userData = { fill, straw };
  return g;
}

function lemonArt(x, cx, cy, r) {
  x.save(); x.translate(cx, cy); x.rotate(-0.35);
  x.fillStyle = '#ffd42e'; x.strokeStyle = '#c98a00'; x.lineWidth = r * 0.12; x.beginPath(); x.ellipse(0, 0, r * 1.25, r, 0, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#fff6b8'; x.beginPath(); x.ellipse(-r * 0.4, -r * 0.4, r * 0.35, r * 0.18, -0.5, 0, 7); x.fill();
  x.fillStyle = '#5fae3f'; x.beginPath(); x.ellipse(r * 1.2, -r * 0.75, r * 0.55, r * 0.25, -0.6, 0, 7); x.fill(); x.restore();
}

/* ---------- קיוסק הלימון: קליפה אחת עם פתח הגשה, גג עלים ובפנים פלח לימון ---------- */
const HULL = { y: 1.42, z: -0.35, w: 1.38, h: 1.42, d: 0.86, p: 2.4 };
const hullZ = (x, y) => HULL.d * Math.max(0, 1 - Math.abs(x / HULL.w) ** HULL.p - Math.abs((y - HULL.y) / HULL.h) ** HULL.p) ** (1 / HULL.p);
const hatch = grow => { const w = 1.1 + grow, lo = TOP - 0.02 - grow, hi = 2.1 + grow, r = 0.42 + grow, q = 0.08 + grow, s = new T.Shape(); s.moveTo(-w + q, lo); s.lineTo(w - q, lo); s.quadraticCurveTo(w, lo, w, lo + q); s.lineTo(w, hi - r); s.quadraticCurveTo(w, hi, w - r, hi); s.lineTo(-w + r, hi); s.quadraticCurveTo(-w, hi, -w, hi - r); s.lineTo(-w, lo + q); s.quadraticCurveTo(-w, lo, -w + q, lo); return s; };
const inside = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: '#ffd98a', emissiveIntensity: 0.28 });
// רשת נקודות סגורה: שורות של היקף, מחוברות זו לזו
function skin(rows, flip) {
  const n = rows[0].length, g = new T.BufferGeometry(), idx = [];
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; idx.push(...(flip ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); }
  g.setAttribute('position', new T.Float32BufferAttribute(rows.flat(2), 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function lemonHut(root, add, bulb) {
  const edge = hatch(0.03).getSpacedPoints(96).slice(0, 96).map(p => { const x = p.x, y = p.y - HULL.y, k = (Math.abs(x / HULL.w) ** HULL.p + Math.abs(y / HULL.h) ** HULL.p) ** (-1 / HULL.p); return { x, y, k }; });
  const ring = (f, side, k = 1) => edge.map(e => { const m = f(e) * k; return [e.x * m, HULL.y + e.y * m, HULL.z + side * k * hullZ(e.x * m / k, HULL.y + e.y * m / k)]; });
  const ease = u => Math.sin(u * Math.PI / 2), front = Array.from({ length: 13 }, (_, j) => ring(e => mix(1, e.k, ease(j / 12)), 1)), back = k => Array.from({ length: 14 }, (_, j) => ring(e => e.k * Math.max(0.002, Math.cos((j + 1) / 14 * Math.PI / 2)), -1, k));
  const peel = (v, c) => c.set('#ffd21f').multiplyScalar(0.95 + 0.06 * Math.sin(v.x * 31 + v.z * 9) * Math.sin(v.y * 37)).lerp(C2.set('#f2a91a'), 0.45 * smooth(0.8, 0, v.y));
  const tip = lathe([[0.001, 0.36], [0.05, 0.35], [0.085, 0.3], [0.1, 0.22], [0.15, 0.12], [0.27, 0.03], [0.44, -0.06]], 24);
  root.add(mesh(fuse([{ g: skin([...front, ...back(1)]), c: peel }, ...[-1, 1].map(s => ({ g: tip, c: peel, p: [s * 1.33, HULL.y, HULL.z], r: [0, 0, -s * Math.PI / 2] }))]), solid));
  // הקיר הפנימי: פלח לימון חתוך
  const flesh = (v, c) => { const x = v.x, y = v.y - HULL.y - 0.15, a = Math.atan2(y, x) / Math.PI * 5, r = Math.hypot(x, y), rib = Math.abs(a - Math.round(a)); c.set(r > 1.05 || r < 0.1 || rib < 0.09 ? '#fffbe6' : '#ffe261'); };
  root.add(mesh(fuse([{ g: skin(back(0.96), true), c: flesh }]), inside, false));
  // מסגרת הפתח: קליפה לבנה בעומק, ואורות מסביב
  const rim = hatch(0.13); rim.holes.push(hatch(0)); add(new T.ExtrudeGeometry(rim, { depth: 0.46, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 10 }), '#fffbe8', [0, 0, -0.06]);
  hatch(0.065).getSpacedPoints(40).slice(0, 40).forEach(p => bulb(p.x, p.y, 0.43, 0.03));
  // בסיס, גבעול וגג עלים
  add(rod(1.0, 1.08, 0.12, 28), '#a9683a', [0, 0.06, HULL.z], [0, 0, 0], [1, 1, 0.68]); add(rod(0.05, 0.085, 0.36, 10), '#7a5a2e', [0, 2.98, HULL.z], [0, 0, -0.2]);
  const leaves = [];
  for (const [n, len, wide, lift, turn, hex] of [[9, 1.12, 0.36, 0, 0, '#4f9f3a'], [7, 0.8, 0.3, 0.08, 0.35, '#7cc24f']]) for (let i = 0; i < n; i++) {
    const g = new T.PlaneGeometry(2, 1, 4, 9), p = g.attributes.position, a = turn + i / n * Math.PI * 2, base = new T.Color(hex).multiplyScalar(0.92 + (i % 3) * 0.07);
    for (let j = 0; j < p.count; j++) { const u = 0.5 - p.getY(j), q = p.getX(j), s = u * len, side = q * wide * Math.sin(Math.PI * u ** 0.75) ** 0.8; p.setXYZ(j, side, 2.88 + lift - 0.42 * s * s + Math.abs(q) * 0.05 * Math.sin(Math.PI * u), s); }
    g.computeVertexNormals(); g.rotateY(a); g.scale(1.05, 1, 0.92); g.translate(0, 0, HULL.z);
    leaves.push({ g, c: (v, c) => c.copy(base).multiplyScalar(0.8 + 0.28 * smooth(2.3, 2.95, v.y)), sway: 0.35 });
  }
  root.add(mesh(fuse(leaves, { sway: true }), windy));
}
// השלט מצויר על הקליפה
function curvedSign() { const g = new T.PlaneGeometry(1.36, 0.42, 24, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + 0.46; p.setXYZ(i, x, y, HULL.z + hullZ(x, y) + 0.02); } g.computeVertexNormals(); return g; }
const C2 = new T.Color();

export function stand() {
  const root = new T.Group(), R = rng(11), P = [], F = [], add = (g, c, p, r, s) => P.push({ g, c, p, r, s }), frame = (g, c, p) => F.push({ g, c, p });
  const wood = (hex, k = 0.16) => { const base = new T.Color(hex).multiplyScalar(1 + (R() - 0.5) * k), o = R() * 9; return (v, c) => c.copy(base).multiplyScalar(0.94 + 0.09 * Math.sin(v.x * 9 + v.y * 23 + o) * Math.sin(v.y * 41 + v.z * 17 + o)); };

  /* גוף הדלפק: קרשים נפרדים, עם מסגרת. הכול חוץ ממשטח הדלפק נעלם כשהדוכן הופך ללימון */
  for (let i = 0; i < 11; i++) frame(box(0.186, 0.78, 0.05, 0.014), wood('#e0a05a'), [-0.97 + i * 0.194, 0.42, 0.29]);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) frame(box(0.05, 0.78, 0.19, 0.014), wood('#d8954f'), [s * 1.05, 0.42, -0.2 + i * 0.2]);
  for (let i = 0; i < 4; i++) add(box(2.36, 0.06, 0.186, 0.018), wood('#f0bb78', 0.1), [0, TOP - 0.03, -0.26 + i * 0.19]);
  frame(box(2.2, 0.07, 0.03, 0.01), '#fff6e0', [0, 0.76, 0.325]); frame(box(2.2, 0.08, 0.04, 0.01), '#a9683a', [0, 0.05, 0.32]);
  for (const x of [-1.08, 1.08]) for (const z of [-0.42, 0.34]) frame(box(0.075, z < 0 ? 2.36 : 2.08, 0.075, 0.015), wood('#fff3da', 0.04), [x, z < 0 ? 1.18 : 1.04, z]);
  frame(box(2.3, 0.06, 0.06, 0.012), '#f4e3c3', [0, 2.06, 0.34]); frame(box(2.3, 0.06, 0.06, 0.012), '#f4e3c3', [0, 2.33, -0.42]);

  /* ארגז לימונים, צנצנת סוכר, קופה, מגש, מסחטה */
  for (const [y, z] of [[0.05, 0.17], [0.05, -0.17], [0.13, 0.17], [0.13, -0.17]]) add(box(0.5, 0.065, 0.025, 0.008), wood('#c98647'), [-0.76, TOP + y, z + 0.02]);
  for (const x of [-1.0, -0.52]) add(box(0.03, 0.19, 0.36, 0.008), wood('#b87539'), [x, TOP + 0.095, 0.02]);
  for (let i = 0; i < 17; i++) P.push(lemon([-0.94 + (i % 5) * 0.09 + (i > 9 ? 0.04 : 0), TOP + 0.1 + (i > 9 ? 0.09 : 0.02), -0.09 + (i % 10 > 4 ? 0.14 : 0) + (i > 9 ? 0.05 : 0)], [R() * 3, R() * 3, R()], 0.95));
  for (let i = 0; i < 4; i++) add(new T.ConeGeometry(0.035, 0.11, 4), '#5fae3f', [-0.9 + i * 0.11, TOP + 0.24, 0.06], [1.1, i, 0.6], [1, 1, 0.25]);
  const spill = [[0.98, 0.1], [1.05, 0.03]]; for (const [x, z] of spill) P.push(lemon([x * -1 + 0.62, TOP + 0.055, z + 0.18], [0, x * 9, 0], 0.85));
  const hut = mesh(fuse(F, { ao: 0.3 }), solid); root.add(mesh(fuse(P, { ao: 0.3 }), solid), hut);

  // הקופה בנפרד, כדי שתקפוץ כשנופל מטבע
  const till = mesh(fuse([{ g: box(0.26, 0.15, 0.2, 0.03), c: '#e2574c', p: [0, 0.075, 0] }, { g: box(0.27, 0.05, 0.21, 0.02), c: '#c23f38', p: [0, 0.165, 0] }, { g: box(0.1, 0.012, 0.02, 0.004), c: '#4a1512', p: [0, 0.192, 0] }, { g: rod(0.05, 0.05, 0.012, 16), c: '#ffd34d', p: [0, 0.085, 0.102], r: [Math.PI / 2, 0, 0] }]), solid);
  till.position.set(CASH.x, TOP, CASH.z); root.add(till);

  /* סוכך: פסים עם שיפוע, קצה גלי ונפנוף ברוח */
  const n = 12, W = 2.62;
  const awning = (c1, c2) => { const A = []; for (let i = 0; i < n; i++) {
    const g = new T.PlaneGeometry(W / n, 1.3, 2, 8), p = g.attributes.position, x0 = -W / 2 + (i + 0.5) * W / n;
    for (let j = 0; j < p.count; j++) { const u = 0.5 - p.getY(j) / 1.3, x = p.getX(j), belly = Math.cos(x / (W / n) * Math.PI) * 0.022; p.setXYZ(j, x + x0, mix(2.44, 1.98, u) - Math.sin(u * Math.PI) * 0.05 + belly, mix(-0.52, 0.72, u)); }
    g.computeVertexNormals();
    const c = i % 2 ? c1 : c2; A.push({ g, c, sway: 0.12 });
    const f = new T.CircleGeometry(W / n / 2, 10, Math.PI, Math.PI); f.scale(1, 1.35, 1);
    A.push({ g: f, c, p: [x0, 1.985, 0.725], sway: 0.45 });
  }
  // דגלונים בין העמודים
    const flag = new T.Shape(); flag.moveTo(-0.075, 0); flag.lineTo(0.075, 0); flag.lineTo(0, -0.15);
  for (let i = 0; i < 11; i++) { const u = (i + 0.5) / 11; A.push({ g: new T.ShapeGeometry(flag), c: ['#ff6f61', '#4fb8b0', '#ffffff', '#5aa6e8'][i % 4], p: [mix(-1.04, 1.04, u), 1.9 - Math.sin(u * Math.PI) * 0.13, 0.4], sway: 0.9 }); }
  return fuse(A, { sway: true }); };
  const roof = mesh(awning('#fffaf0', '#ffc928'), windy); root.add(roof);

  /* שלטים */
  const font = 'px "Rubik Variable", sans-serif';
  const board = canvas(1024, 300, () => {}), chalk = canvas(384, 480, () => {});
  const drawBoard = (x, w, h) => {
    x.fillStyle = '#fff4d2'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#e5cf97', '#fffdf2'], 2500, 4, 5);
    x.strokeStyle = '#2f9e95'; x.lineWidth = 14; x.beginPath(); x.roundRect(16, 16, w - 32, h - 32, 34); x.stroke();
    x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 178' + font;
    x.fillStyle = '#c23f38'; x.fillText('לימונדה', w / 2, h / 2 + 18); x.fillStyle = '#f0564a'; x.fillText('לימונדה', w / 2, h / 2 + 8);
    lemonArt(x, 118, h / 2, 54); lemonArt(x, w - 118, h / 2, 54);
  };
  let icons = [];
  const drawChalk = (x, w, h) => {
    x.fillStyle = '#2f4a43'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#5d7d74', '#22382f'], 1800, 6, 9);
    x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff8e2'; x.font = '800 74' + font; x.fillText(icons.length ? 'יש אצלנו' : 'קר וטרי!', w / 2, 74);
    x.strokeStyle = '#ffd34d'; x.lineWidth = 6; x.beginPath(); x.moveTo(70, 124); x.quadraticCurveTo(w / 2, 142, w - 70, 122); x.stroke();
    if (!icons.length) return lemonArt(x, w / 2, 300, 88);
    const per = icons.length > 4 ? 3 : 2; x.font = (per === 3 ? 84 : 112) + 'px sans-serif';
    icons.forEach((t, i) => x.fillText(t, w / 2 + ((i % per) - (per - 1) / 2) * -(w / per - 14), 205 + (i / per | 0) * (per === 3 ? 108 : 138)));
  };
  const redraw = () => { board.redraw(drawBoard); chalk.redraw(drawChalk); };
  redraw(); document.fonts.load('900 40' + font, 'לימונדה').then(redraw);
  const flatSign = new T.PlaneGeometry(1.62, 0.475), sign = mesh(flatSign, new T.MeshStandardMaterial({ map: board, roughness: 0.7 })); sign.position.set(0, 0.42, 0.345); sign.castShadow = false; root.add(sign);
  const easel = new T.Group(), slate = mesh(new T.PlaneGeometry(0.46, 0.575), new T.MeshStandardMaterial({ map: chalk, roughness: 0.95 })); slate.position.set(0, 0.43, 0.024); slate.castShadow = false;
  easel.add(mesh(fuse([{ g: box(0.54, 0.655, 0.04, 0.015), c: '#c98647', p: [0, 0.43, 0] }, ...[-0.22, 0.22].map(x => ({ g: box(0.045, 0.82, 0.045, 0.01), c: '#a9683a', p: [x, 0.38, -0.02] }))]), solid), slate);
  easel.position.set(-1.36, 0, 0.74); easel.rotation.set(-0.12, 0.12, 0); root.add(easel);

  /* הקנקן */
  const jug = new T.Group(), body = lathe([[0.001, 0], [0.098, 0], [0.112, 0.03], [0.118, 0.16], [0.095, 0.25], [0.105, 0.3]], 20);
  const juice = new T.Mesh(lathe([[0.001, 0], [0.1, 0.004], [0.108, 0.03], [0.112, 0.16], [0.1, 0.2], [0.001, 0.2]], 20), lemonade);
  const bits = mesh(fuse([0, 1, 2].map(i => ({ g: rod(0.042, 0.042, 0.012, 14), c: '#fff3a0', p: [Math.sin(i * 2.1) * 0.045, 0, Math.cos(i * 2.1) * 0.045], r: [0.3, 0, 0.25 * i] })).concat([0, 1, 2].map(i => ({ g: box(0.045, 0.045, 0.045, 0.01), c: '#f2fdff', p: [Math.sin(i * 2.1 + 1) * 0.05, 0.005, Math.cos(i * 2.1 + 1) * 0.05], r: [i, i, 0] })))), solid, false);
  const handle = new T.Mesh(new T.TorusGeometry(0.075, 0.014, 8, 14, Math.PI), glass); handle.position.set(-0.112, 0.15, 0); handle.rotation.z = Math.PI / 2;
  juice.castShadow = true; jug.add(juice, bits, new T.Mesh(body, glass), handle); jug.position.copy(JUG); root.add(jug);
  const stream = new T.Mesh(rod(0.011, 0.007, 1, 7), lemonade); stream.visible = false; root.add(stream);
  let level = 1, shown = 1;

  /* כוסות מוכנות בערימה, וכוס אחת לכל מקום */
  const stack = new T.Mesh(fuse(Array.from({ length: 6 }, (_, i) => ({ g: cupGlass, c: '#fff', p: [0.17 + (i % 3) * 0.12, TOP, -0.2 + (i / 3 | 0) * 0.13] }))), glass); root.add(stack);
  const cups = SPOTS.map(p => { const c = cup(); c.position.copy(p); c.visible = false; root.add(c); return c; });

  /* צמחים בעציצים משני הצדדים */
  const pots = [[-1.42, -0.1, 31, '#ff6f7d'], [1.36, -0.55, 32, '#ffffff']].map(([x, z, s, t]) => {
    const pot = new T.Group(); root.add(pot);
    pot.add(mesh(fuse([{ g: rod(0.17, 0.125, 0.26, 14), c: '#d9694a', p: [x, 0.13, z] }, { g: rod(0.19, 0.18, 0.06, 14), c: '#e67d5c', p: [x, 0.25, z] }], { ao: 0.3 }), solid));
    pot.add(mesh(foliage([[x, 0.42, z, 0.2], [x - 0.13, 0.36, z + 0.05, 0.14], [x + 0.13, 0.37, z, 0.15]], { dark: '#2f6d34', light: '#9fd256', leaves: 170, size: 0.05, sway: 0.4, seed: s, tint: [t, 0.3] }), windy)); return pot;
  });

  /* הדוכן הגדול. דרגה 1: אגף צד, לימון ענק ושרשרת אורות. דרגה 2: כל הדוכן הופך לקיוסק בצורת לימון */
  const bulbs = [0, 1].map(() => new T.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffb52e', emissiveIntensity: 0.9, roughness: 0.4 }));
  let extra = null, giant = null, size = 0, grow = 0, lemonSign = null;
  function build() {
    if (extra) { root.remove(extra); extra.traverse(o => o.geometry && o.geometry.dispose()); extra = giant = null; }
    hut.visible = roof.visible = size < 2; sign.geometry = size > 1 ? lemonSign ||= curvedSign() : flatSign; sign.position.set(0, size > 1 ? 0 : 0.42, size > 1 ? 0 : 0.345);
    if (!size) return;
    extra = new T.Group(); root.add(extra);
    const P = [], L = [[], []], add = (g, c, p, r, s) => P.push({ g, c, p, r, s }), bulb = (x, y, z, k = 0.036) => { const i = (L[0].length + L[1].length) % 2; L[i].push({ g: ball(k, 8, 6), c: '#fff', p: [x, y, z] }); };
    if (size > 1) lemonHut(extra, add, bulb);
    else {
      // אגף צד: מדף פירות מדורג עם גגון
      const x0 = -1.62;
      for (let i = 0; i < 4; i++) add(box(0.17, 0.66, 0.05, 0.014), wood('#e0a05a'), [x0 - 0.27 + i * 0.18, 0.36, 0.1]);
      for (const x of [x0 - 0.38, x0 + 0.38]) { add(box(0.06, 1.75, 0.06, 0.012), '#fff3da', [x, 0.87, -0.36]); add(box(0.05, 0.68, 0.5, 0.012), wood('#d8954f'), [x, 0.35, -0.14]); }
      for (const [y, z] of [[0.7, -0.02], [1.02, -0.26]]) add(box(0.84, 0.05, 0.3, 0.014), wood('#f0bb78', 0.1), [x0, y, z]);
      for (const [y, z, c, k] of [[0.79, -0.02, '#ffd42e', 1.25], [1.11, -0.26, '#ff8a3c', 1]]) for (let i = 0; i < 12; i++) add(ball(0.06, 10, 8), i % 5 === 4 ? '#7fbf45' : c, [x0 - 0.29 + (i % 6) * 0.115, y + (i > 5 ? 0.02 : 0), z - 0.06 + (i > 5 ? 0.12 : 0)], [i, i * 2, 0], [k, 1, 1]);
      for (let i = 0; i < 5; i++) add(box(0.186, 0.03, 0.72, 0.01), i % 2 ? '#fffaf0' : '#ff7f6e', [x0 - 0.37 + i * 0.185, 1.74, -0.16], [0.3, 0, 0]);
      // לימון ענק על הגג
      const lemonade3d = lathe([[0.001, -0.42], [0.05, -0.41], [0.08, -0.35], [0.2, -0.27], [0.28, -0.12], [0.3, 0.02], [0.26, 0.17], [0.16, 0.29], [0.07, 0.35], [0.05, 0.41], [0.001, 0.42]], 24);
      giant = mesh(fuse([{ g: lemonade3d, c: (v, c) => c.set('#ffd42e').multiplyScalar(0.93 + 0.07 * Math.sin(v.y * 70) * Math.sin(v.x * 60 + v.z * 40)), r: [0, 0, -1.2] }, { g: ball(0.17, 12, 8), c: '#5fae3f', p: [0.44, 0.27, 0], r: [0, 0, 0.5], s: [1, 0.16, 0.5] }, { g: ball(0.13, 12, 8), c: '#7cc05a', p: [0.33, 0.33, 0.05], r: [0, 0.7, 1.4], s: [1, 0.16, 0.5] }]), solid);
      giant.position.set(0, 2.78, 0.02); extra.add(giant);
      // שרשרת אורות לאורך הסוכך
      for (let i = 0; i <= 18; i++) { const u = i / 18; bulb(mix(-1.27, 1.27, u), 1.89 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.09, 0.76); }
      add(rod(0.03, 0.03, 0.4), '#a9683a', [0, 2.42, 0]); add(rod(0.2, 0.26, 0.07, 18), '#fff3da', [0, 2.44, 0]);
    }
    extra.add(mesh(fuse(P, { ao: 0.3 }), solid)); L.forEach((q, i) => extra.add(mesh(fuse(q), bulbs[i], false)));
  }

  let pouring = null, bump = 0;
  const grip = new T.Vector3(), lip = new T.Vector3();
  return {
    root, cups, pots,
    icons(list) { icons = list; chalk.redraw(drawChalk); },
    level(v) { level = clamp(v); },
    busy: () => !!pouring,
    // מוזגים לכוס i. מסתיים אחרי 0.95 שניות
    pour(i, done) { const c = cups[i]; c.visible = true; c.position.copy(SPOTS[i]); c.userData.fill.scale.y = 0.02; pouring = { i, t: 0, done }; },
    ready(i) { cups[i].visible = true; cups[i].position.copy(SPOTS[i]); cups[i].userData.fill.scale.y = 1; },
    ring() { bump = 1; },
    size(n) { if (n === size) return; grow = n > size ? 1 : 0; size = n; pots[0].visible = n !== 1; build(); },
    // איפה היד של המוכר צריכה להיות בזמן מזיגה
    grip: () => pouring && root.localToWorld(grip.set(-0.13, 0.16, 0).applyEuler(jug.rotation).add(jug.position)),
    tick(dt) {
      shown = mix(shown, level, 1 - Math.exp(-3 * dt)); juice.scale.y = Math.max(0.05, shown); juice.visible = shown > 0.03; bits.visible = juice.visible; bits.position.y = 0.2 * juice.scale.y;
      bump = Math.max(0, bump - dt * 4); till.scale.set(1 + bump * 0.08, 1 - Math.sin(bump * 9) * 0.12 * bump, 1 + bump * 0.08);
      if (extra) {
        grow = Math.max(0, grow - dt * 1.4); extra.scale.setScalar(1 + Math.sin(grow * 12) * 0.07 * grow);
        if (giant) giant.rotation.y = Math.sin(clock.value * 0.8) * 0.45;
        const t = Math.sin(clock.value * 3.2) * (size > 1 ? 0.7 : 0.25); bulbs[0].emissiveIntensity = 0.9 + t; bulbs[1].emissiveIntensity = 0.9 - t;
      }
      jug.position.copy(JUG); jug.rotation.set(0, 0, 0); stream.visible = false;
      if (!pouring) return;
      const q = pouring, D = 0.95; q.t += dt;
      const s = SPOTS[q.i], lift = smooth(0, 0.24, q.t) * (1 - smooth(0.72, D, q.t)), tilt = smooth(0.14, 0.3, q.t) * (1 - smooth(0.64, 0.8, q.t)), side = s.x < JUG.x ? -1 : 1;
      jug.position.lerpVectors(JUG, grip.set(s.x - side * 0.23, TOP + 0.24, s.z), lift);
      jug.rotation.z = -side * tilt * 1.25;
      const k = smooth(0.28, 0.68, q.t); cups[q.i].userData.fill.scale.y = Math.max(0.02, k);
      if (q.t > 0.28 && q.t < 0.7) {
        lip.set(side * 0.105, 0.3, 0).applyEuler(jug.rotation).add(jug.position);
        const low = TOP + 0.012 + k * 0.12, len = Math.max(0.02, lip.y - low);
        stream.visible = true; stream.scale.set(1, len, 1); stream.position.set(mix(lip.x, s.x, 0.8), low + len / 2, s.z);
      }
      if (q.t >= D) { pouring = null; q.done(); }
    }
  };
}
