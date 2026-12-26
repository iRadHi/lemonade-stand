// כל מה שקונים ורואים: שדרוגים של המצב הרגיל וקישוטים של הצעירים. הקואורדינטות יחסיות לדוכן
import * as T from 'three';
import { rng, box, ball, rod, lathe, fuse, mesh, solid, windy, canvas, clock } from './kit.js';
import { TOP, lemonade } from './stand.js';

const RAINBOW = ['#ff5d5d', '#ff9f43', '#ffd34d', '#5fbf6a', '#4a9fe8', '#a77be0'];
export const JUICER = new T.Vector3(-0.28, TOP + 0.25, -0.2);
export const SPEAKER = new T.Vector3(1.08, 1.95, 0.5);

/* כל פריט מוסיף חלקים קבועים ל-P, חלקים שזזים ברוח ל-A, או מחזיר tick לעצם שזז בעצמו. at: איפה לנצנץ כשקונים */
const ITEMS = {
  cooler: { at: [1.45, 0.6, -0.5], build({ add }) {
    const x = 1.45, z = -0.5; add(box(0.56, 0.34, 0.38, 0.04), '#3d9fe6', [x, 0.21, z]); add(box(0.58, 0.05, 0.4, 0.02), '#ffffff', [x, 0.36, z]); add(box(0.58, 0.06, 0.4, 0.025), '#ffffff', [x, 0.53, z - 0.24], [-1.15, 0, 0]);
    add(box(0.3, 0.12, 0.01, 0.004), '#ffffff', [x, 0.22, z + 0.192]); for (const s of [-1, 1]) add(box(0.03, 0.06, 0.2, 0.01), '#ffffff', [x + s * 0.29, 0.26, z]);
    const R = rng(5); for (let i = 0; i < 16; i++) add(box(0.075, 0.075, 0.075, 0.015), i % 3 ? '#e4f8ff' : '#bfe8fa', [x - 0.21 + (i % 6) * 0.085, 0.39 + R() * 0.03, z - 0.1 + (i / 6 | 0) * 0.1], [R() * 2, R() * 2, 0]);
    for (const [d, c] of [[-0.12, '#ffd42e'], [0.1, '#ff8a5c']]) { add(rod(0.035, 0.035, 0.17, 10), c, [x + d, 0.46, z], [0.15, 0, d]); add(rod(0.015, 0.02, 0.05, 8), '#ffffff', [x + d, 0.565, z + 0.015], [0.15, 0, d]); }
  } },
  music: { at: SPEAKER.toArray(), build({ add }, n, map) {
    for (const s of [-1, 1]) { const x = s * (map.stand > 1 ? 1.27 : 1.08), y = 1.62; add(box(0.23, 0.34, 0.18, 0.03), '#3b3f58', [x, y, 0.47]); for (const [dy, r] of [[-0.06, 0.082], [0.095, 0.045]]) { add(rod(r, r, 0.02, 18), '#ffc928', [x, y + dy, 0.563], [Math.PI / 2, 0, 0]); add(rod(r * 0.8, r * 0.8, 0.025, 18), '#23263a', [x, y + dy, 0.565], [Math.PI / 2, 0, 0]); add(ball(r * 0.35, 10, 8), '#e2574c', [x, y + dy, 0.575]); } }
  } },
  sign: { at: [1.8, 2.2, -0.7], build({ add, root }) {
    add(rod(0.022, 0.03, 2.75, 8), '#fffaf0', [1.55, 1.37, -0.75]); add(rod(0.2, 0.24, 0.08, 16), '#5b6470', [1.55, 0.04, -0.75]);
    const map = canvas(256, 900, () => {}), draw = (x, w, h) => {
      x.fillStyle = '#ffc928'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffe48a'; x.beginPath(); x.ellipse(w * 0.2, h * 0.12, 190, 120, 0.4, 0, 7); x.fill(); x.fillStyle = '#2f9e95'; x.fillRect(0, h - 46, w, 46);
      x.save(); x.translate(w / 2 + 10, h / 2 - 20); x.rotate(-Math.PI / 2); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 150px "Rubik Variable", sans-serif'; x.fillStyle = '#c23f38'; x.fillText('לימונדה!', 0, 0, h - 150); x.restore();
    };
    map.redraw(draw); document.fonts.load('900 40px "Rubik Variable"', 'לימונדה').then(() => map.redraw(draw));
    // דגל נוצה: צד אחד ישר על המוט והשני מעוגל למעלה
    const g = new T.PlaneGeometry(0.58, 2.05, 6, 16), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = (p.getX(i) + 0.29) / 0.58, v = (p.getY(i) + 1.025) / 2.05; p.setXYZ(i, u * 0.58, v * 2.05 - u * u * v * 0.38, Math.sin(u * 3.4 + v * 2) * 0.05); }
    g.computeVertexNormals();
    const f = mesh(g, new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.85 })); f.position.set(1.56, 0.66, -0.75); root.add(f);
    return () => { f.rotation.y = 0.1 + Math.sin(clock.value * 1.3) * 0.13 + Math.sin(clock.value * 3.1) * 0.04; };
  } },
  juicer: { at: JUICER.toArray(), build({ add, root }, n) {
    const W = 0.1 + n * 0.17, x0 = JUICER.x, z = JUICER.z; add(box(W, 0.09, 0.22, 0.02), '#d7dde2', [x0, TOP + 0.045, z]); add(box(W, 0.035, 0.22, 0.012), '#2f9e95', [x0, TOP + 0.2, z]);
    const fills = [], tops = [];
    for (let i = 0; i < n; i++) {
      const x = x0 + (i - (n - 1) / 2) * 0.17; fills.push({ g: rod(0.065, 0.065, 0.1, 18), c: '#fff', p: [x, TOP + 0.14, z] }); add(rod(0.012, 0.012, 0.05, 8), '#8f989f', [x, TOP + 0.06, z + 0.125], [Math.PI / 2, 0, 0]);
      const t = mesh(fuse([{ g: new T.SphereGeometry(0.06, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), c: '#ffd42e', p: [0, 0.02, 0] }, { g: rod(0.06, 0.06, 0.012, 14), c: '#fff6b8', p: [0, 0.016, 0] }, { g: box(0.018, 0.012, 0.11, 0.004), c: '#5fae3f', p: [0, 0.085, 0] }]), solid); t.position.set(x, TOP + 0.215, z); root.add(t); tops.push(t);
    }
    root.add(new T.Mesh(fuse(fills), lemonade));
    return () => tops.forEach((t, i) => { t.rotation.y = clock.value * 5 + i; t.position.y = TOP + 0.215 + Math.abs(Math.sin(clock.value * 2.4 + i)) * 0.018; });
  } },

  flowers: { at: [-0.7, 1.1, 0.42], build({ add, A }) {
    add(box(0.74, 0.13, 0.15, 0.02), '#4fb8b0', [-0.72, TOP + 0.01, 0.42]); add(box(0.68, 0.02, 0.1, 0.004), '#6b4a30', [-0.72, TOP + 0.075, 0.42]);
    for (let i = 0; i < 8; i++) { const x = -1.02 + i * 0.086, h = 0.13 + (i % 3) * 0.03, y = TOP + 0.07 + h; A.push({ g: rod(0.007, 0.007, h, 5), c: '#4f9a3a', p: [x, y - h / 2, 0.42], sway: 0.15 }, { g: lathe([[0.001, 0], [0.032, 0.015], [0.036, 0.05], [0.02, 0.075], [0.001, 0.06]], 8), c: ['#ff6f91', '#ffd34d', '#ffffff', '#b58ad0'][i % 4], p: [x, y, 0.42], sway: 0.3 }, { g: ball(0.03, 6, 5), c: '#6fae3f', p: [x + 0.02, y - h * 0.7, 0.43], s: [0.4, 1.3, 0.2], sway: 0.1 }); }
  } },
  flags: { at: [0, 2.2, 0.75], build({ A }) {
    const f = new T.Shape(); f.moveTo(-0.1, 0); f.lineTo(0.1, 0); f.lineTo(0, -0.23);
    for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12; A.push({ g: new T.ShapeGeometry(f), c: RAINBOW[i % 6], p: [-1.25 + u * 2.5, 2.2 - Math.sin(u * Math.PI) * 0.12, 0.6], sway: 1.1 }); }
    for (const x of [-1.25, 1.25]) A.push({ g: rod(0.018, 0.018, 0.5, 6), c: '#fffaf0', p: [x, 2.18, 0.56], sway: 0 }, { g: ball(0.045, 10, 8), c: '#ff5d5d', p: [x, 2.45, 0.56], sway: 0 });
  } },
  balloons: { at: [1.2, 2.4, 0.3], build({ A }) {
    for (const [x, y, z, c] of [[1.05, 2.4, 0.35, '#ff5d5d'], [1.32, 2.55, 0.25, '#4a9fe8'], [1.24, 2.24, 0.48, '#ffd34d']]) {
      A.push({ g: ball(0.15, 16, 12), c: (v, k) => k.set(c).multiplyScalar(0.92 + 0.16 * Math.max(0, v.y - y + 0.05) / 0.2), p: [x, y, z], s: [1, 1.18, 1], sway: 1.6 }, { g: new T.ConeGeometry(0.03, 0.04, 8), c, p: [x, y - 0.19, z], sway: 1.5 });
      const a = new T.Vector3(1.08, 1.55, 0.36), b = new T.Vector3(x, y - 0.2, z), n = 5;
      for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, (i + 0.5) / n), d = b.clone().sub(a), q = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); A.push({ g: rod(0.004, 0.004, d.length() / n, 4), c: '#ffffff', p: p.toArray(), r: [q.x, q.y, q.z], sway: 1.4 * i / n }); }
    }
  } },
  dog: { at: [-0.62, 0.7, 0.72], build({ add, root }) {
    const x = -0.62, z = 0.72, c = '#d9964f', w = '#fff3df';
    add(ball(0.15, 14, 10), c, [x, 0.2, z - 0.05], [0, 0, 0], [0.95, 1.25, 1.05]); add(ball(0.1, 12, 8), w, [x, 0.22, z + 0.055], [0, 0, 0], [0.85, 1.25, 0.7]); add(new T.TorusGeometry(0.095, 0.018, 8, 18), '#e2374c', [x, 0.36, z - 0.01], [1.4, 0, 0]);
    for (const s of [-1, 1]) { add(rod(0.035, 0.04, 0.2, 10), c, [x + s * 0.07, 0.11, z + 0.08]); add(ball(0.047, 10, 7), w, [x + s * 0.07, 0.03, z + 0.1], [0, 0, 0], [1, 0.7, 1.3]); add(ball(0.085, 10, 8), c, [x + s * 0.12, 0.09, z - 0.05], [0, 0, 0], [0.7, 1, 1.2]); }
    const head = mesh(fuse([{ g: ball(0.145, 16, 12), c, s: [1.05, 0.95, 0.95] }, { g: ball(0.08, 12, 8), c: w, p: [0, -0.035, 0.115], s: [1.1, 0.8, 0.9] }, { g: ball(0.026, 10, 8), c: '#2a1a16', p: [0, -0.005, 0.185], s: [1.3, 0.9, 0.8] }, { g: ball(0.03, 8, 6), c: '#ff7d8c', p: [0, -0.1, 0.145], s: [0.9, 1.3, 0.4] },
      ...[-1, 1].flatMap(s => [{ g: ball(0.022, 8, 6), c: '#2a1a16', p: [s * 0.058, 0.035, 0.122] }, { g: ball(0.007, 5, 4), c: '#fff', p: [s * 0.058 + 0.007, 0.043, 0.141] }, { g: ball(0.07, 10, 8), c: '#a9683a', p: [s * 0.145, -0.01, -0.01], r: [0, 0, s * 0.25], s: [0.45, 1.35, 0.85] }])]), solid);
    head.position.set(x, 0.47, z); const tail = mesh(fuse([{ g: new T.CapsuleGeometry(0.026, 0.16, 4, 8), c, p: [0, 0.1, 0] }, { g: ball(0.034, 8, 6), c: w, p: [0, 0.2, 0] }]), solid); tail.position.set(x + 0.08, 0.13, z - 0.18); root.add(head, tail);
    return () => { const t = clock.value; tail.rotation.set(-0.5, 0, -0.5 + Math.sin(t * 11) * 0.45); head.rotation.set(Math.sin(t * 5) * 0.03, Math.sin(t * 0.6) * 0.45, Math.sin(t * 0.9) * 0.16); };
  } },
  parrot: { at: [-0.98, 1.3, 0.02], build({ root }) {
    const e = mesh(fuse([{ g: ball(0.075, 12, 10), c: (v, c) => c.set(v.y > 0.07 ? '#ff4d4d' : '#ff7a3d'), p: [0, 0.1, 0], r: [-0.2, 0, 0], s: [0.85, 1.35, 0.85] }, { g: ball(0.062, 12, 10), c: '#ff4d4d', p: [0, 0.22, 0.015] }, { g: ball(0.028, 8, 6), c: '#ffc928', p: [0, 0.205, 0.075], s: [0.8, 1.1, 1.1] },
      ...[-1, 1].flatMap(s => [{ g: ball(0.022, 8, 6), c: '#ffffff', p: [s * 0.042, 0.235, 0.045] }, { g: ball(0.012, 6, 5), c: '#222', p: [s * 0.05, 0.236, 0.058] }, { g: ball(0.06, 10, 8), c: (v, c) => c.set(v.y < 0.07 ? '#4a9fe8' : v.y < 0.11 ? '#ffd34d' : '#3fae5a'), p: [s * 0.062, 0.1, -0.015], r: [-0.25, 0, s * 0.12], s: [0.35, 1.45, 0.9] }]),
      { g: box(0.05, 0.2, 0.02, 0.008), c: '#4a9fe8', p: [0, -0.02, -0.075], r: [0.35, 0, 0] }, { g: new T.ConeGeometry(0.022, 0.07, 6), c: '#ffd34d', p: [0, 0.295, -0.01], r: [-0.4, 0, 0] }]), solid);
    e.position.set(-0.98, TOP + 0.2, 0.02); e.scale.setScalar(1.15); root.add(e);
    return () => { const t = clock.value, hop = Math.sin(t * 0.7) > 0.8 ? Math.abs(Math.sin(t * 9)) : 0; e.position.y = TOP + 0.2 + hop * 0.05; e.rotation.set(Math.sin(t * 2.2) * 0.07, 0.35 + Math.sin(t * 0.5) * 0.5, Math.sin(t * 1.7) * 0.09); };
  } },
  teddy: { at: [0.14, 1.2, 0.18], build({ add }) {
    const x = 0.14, z = 0.2, c = '#c98647', w = '#f3d9ae', y = TOP;
    add(ball(0.09, 12, 10), c, [x, y + 0.085, z], [0, 0, 0], [1, 1.05, 0.9]); add(ball(0.06, 10, 8), w, [x, y + 0.085, z + 0.04], [0, 0, 0], [0.95, 1.1, 0.7]); add(ball(0.082, 12, 10), c, [x, y + 0.23, z]); add(ball(0.036, 10, 8), w, [x, y + 0.212, z + 0.066]); add(ball(0.013, 8, 6), '#2a1a16', [x, y + 0.222, z + 0.1]);
    for (const s of [-1, 1]) { add(ball(0.032, 8, 6), c, [x + s * 0.062, y + 0.295, z]); add(ball(0.018, 8, 6), w, [x + s * 0.062, y + 0.295, z + 0.02]); add(ball(0.011, 6, 5), '#2a1a16', [x + s * 0.03, y + 0.246, z + 0.072]); add(ball(0.036, 8, 6), c, [x + s * 0.09, y + 0.12, z + 0.03], [0, 0, s * 0.7], [0.8, 1.5, 0.8]); add(ball(0.042, 8, 6), c, [x + s * 0.062, y + 0.035, z + 0.085], [0, 0, 0], [0.85, 0.85, 1.4]); add(ball(0.024, 8, 6), w, [x + s * 0.062, y + 0.037, z + 0.137], [0, 0, 0], [1, 1, 0.4]); add(new T.ConeGeometry(0.026, 0.05, 8), '#ff5d5d', [x + s * 0.026, y + 0.155, z + 0.078], [0, 0, s * Math.PI / 2]); }
  } },
  umbrella: { at: [1.75, 1.9, -0.8], build({ add }) {
    const x = 1.72, z = -0.85; add(rod(0.028, 0.03, 2.2, 8), '#fffaf0', [x, 1.1, z]); add(rod(0.2, 0.24, 0.08, 16), '#5b6470', [x, 0.04, z]);
    for (let i = 0; i < 12; i++) add(new T.ConeGeometry(0.82, 0.42, 2, 1, false, i / 12 * Math.PI * 2, Math.PI / 6), i % 2 ? '#ffffff' : '#ff6f91', [x, 2.12, z]); add(ball(0.045, 10, 8), '#ffd34d', [x, 2.35, z]);
  } },
  rainbow: { at: [0, 2.9, -0.7], build({ add }) {
    RAINBOW.forEach((c, i) => add(new T.TorusGeometry(1.62 - i * 0.075, 0.038, 8, 40, Math.PI), c, [0, 1.42, -0.95]));
    for (const s of [-1, 1]) for (const [dx, dy, r] of [[0, 0, 0.22], [-0.2, -0.05, 0.16], [0.2, -0.05, 0.16]]) add(ball(r, 12, 9), '#ffffff', [s * 1.43 + dx, 1.42 + dy, -0.93]);
  } }
};

export function gear() {
  const root = new T.Group(); let have = null, key = '', ticks = [];
  return {
    root, has: id => !!(have && have[id]),
    // map: פריט ורמה. מחזיר איפה לנצנץ על מה שחדש
    set(map) {
      const k = JSON.stringify(map); if (k === key) return []; key = k;
      const fresh = have ? Object.keys(ITEMS).filter(id => (map[id] || 0) > (have[id] || 0)) : []; have = { ...map };
      root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); } }); root.clear(); ticks = [];
      const P = [], A = [], kit = { P, A, root, add: (g, c, p, r, s) => P.push({ g, c, p, r, s }) };
      for (const id in ITEMS) if (map[id]) { const t = ITEMS[id].build(kit, map[id], map); if (t) ticks.push(t); }
      if (P.length) root.add(mesh(fuse(P), solid)); if (A.length) root.add(mesh(fuse(A, { sway: true }), windy));
      return fresh.map(id => ITEMS[id].at);
    },
    tick() { for (const t of ticks) t(); }
  };
}
