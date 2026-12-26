// הפארק, החוף והקניון. אותה במה כמו השכונה: הדוכן ב-0, הלקוחות הולכים לפניו, והרקע מאחור
import * as T from 'three';
import { rng, box, ball, rod, lathe, fuse, mesh, solid, foliage, canvas, speckle, smooth, clock } from './kit.js';
import { panes, plane, lawnMap, tree, bush, hills, plant, grass, GREEN, DEEP } from './street.js';
import { person } from './people.js';

const maker = seed => { const R = rng(seed), P = []; return { R, P, add: (g, c, p, r, s) => P.push({ g, c, p, r, s }), tone: (hex, k) => new T.Color(hex).multiplyScalar(1 + (R() - 0.5) * k) }; };
const wall = (w, h, d) => new T.BoxGeometry(w, h, d);

/* מים: אותם גלים בצבע ובגובה */
export function water(w, d, shore) {
  const g = new T.PlaneGeometry(w, d, 60, 40); g.rotateX(-Math.PI / 2);
  const m = new T.MeshStandardMaterial({ color: '#2aa7c9', roughness: 0.16, metalness: 0.05 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = clock;
    s.vertexShader = 'uniform float uT; varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vP = (modelMatrix * vec4(position, 1.)).xyz;
      transformed.y += sin(vP.x * .9 + uT * 1.1) * .035 + sin(vP.z * 1.7 - uT * 1.6 + vP.x * .3) * .045;`);
    s.fragmentShader = 'uniform float uT; varying vec3 vP;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float w1 = sin(vP.x * 2.1 + sin(vP.z * 1.3 + uT * .7) * 1.6 + uT * .8) * sin(vP.z * 3.1 - uT * 1.3 + sin(vP.x * 1.1));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .2, .42), smoothstep(0., 20., ${shore.toFixed(1)} - vP.z) * .8);
      diffuseColor.rgb += smoothstep(.72, .98, w1) * .22;
      float edge = ${shore.toFixed(1)} - vP.z + sin(vP.x * 1.4 + uT * .5) * .16 + sin(uT * .8) * .28;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), ${shore > -50 ? 'smoothstep(.55, .3, edge) * .9 + smoothstep(.12, 0., abs(edge - 1.3 - sin(vP.x * .8) * .2)) * .5' : '0.'});`);
  };
  const e = new T.Mesh(g, m); e.receiveShadow = true; return e;
}

/* ---------- הפארק ---------- */
export function park() {
  const root = new T.Group(), { R, P, add, tone } = maker(101), G = [];
  plane(root, 60, 60, lawnMap(22, 22), 0, -0.02, -31); plane(root, 60, 12, lawnMap(22, 4.4), 0, -0.02, 8.4);
  plane(root, 60, 3.5, canvas(512, 256, (x, w, h) => { x.fillStyle = '#e6c993'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#c9a468', '#fff0cf', '#b98f55', '#f3dcae'], 7000, 12, 4); }, [14, 0.9]), 0, 0, 0.7);
  for (const z of [-1.07, 2.47]) for (let i = -26; i < 26; i++) add(ball(0.1 + R() * 0.05, 7, 5), tone('#c9c3b6', 0.2), [i * 0.27 + R() * 0.05, 0.01, z + (R() - 0.5) * 0.05], [R(), R() * 3, 0], [1.1, 0.7, 0.9]);

  // בריכה עם ברווזים
  const pond = water(7, 4.6, -99); pond.geometry = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(3.1, 1, 1.75); pond.position.set(3, 0.015, -6.2); pond.castShadow = false; root.add(pond);
  for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2; add(ball(0.17 + R() * 0.12, 8, 6), tone('#aeb0ab', 0.25), [3 + Math.cos(a) * 3.15, 0.03, -6.2 + Math.sin(a) * 1.8], [R(), R() * 3, 0], [1.2, 0.7, 1]); }
  const duckGeo = fuse([{ g: ball(0.17), c: '#ffffff', p: [0, 0.09, 0], s: [0.85, 0.7, 1.3] }, { g: ball(0.1), c: '#ffffff', p: [0, 0.27, 0.16] }, { g: rod(0.05, 0.07, 0.14), c: '#ffffff', p: [0, 0.18, 0.14] }, { g: ball(0.045), c: '#ff9f2e', p: [0, 0.25, 0.27], s: [1, 0.45, 1.2] }, { g: ball(0.015, 6, 5), c: '#222', p: [0.06, 0.3, 0.23] }, { g: ball(0.015, 6, 5), c: '#222', p: [-0.06, 0.3, 0.23] }, { g: new T.ConeGeometry(0.07, 0.16, 6), c: '#f2f2ee', p: [0, 0.15, -0.23], r: [-0.9, 0, 0] }]);
  const ducks = [0, 1, 2].map(i => { const d = mesh(duckGeo, solid); d.scale.setScalar(i ? 0.72 : 1.1); root.add(d); return d; });

  // נדנדה ומגלשה
  const sx = -3.4, sz = -5.6;
  for (const x of [-1.1, 1.1]) for (const s of [-1, 1]) add(rod(0.05, 0.05, 2.35), '#e2574c', [sx + x, 1.1, sz + s * 0.38], [s * -0.33, 0, 0]);
  add(rod(0.055, 0.055, 2.4), '#ffc928', [sx, 2.2, sz], [0, 0, Math.PI / 2]);
  const swings = [-0.45, 0.45].map((x, i) => { const g = new T.Group(); g.add(mesh(fuse([{ g: rod(0.012, 0.012, 1.5, 5), c: '#6b6b6b', p: [-0.17, -0.75, 0] }, { g: rod(0.012, 0.012, 1.5, 5), c: '#6b6b6b', p: [0.17, -0.75, 0] }, { g: box(0.42, 0.05, 0.2), c: i ? '#4fb8b0' : '#5a86c9', p: [0, -1.5, 0] }]), solid)); g.position.set(sx + x, 2.2, sz); root.add(g); return g; });
  const kid = person(11); kid.root.position.set(0, -1.88, 0.02); kid.ground = -1.88; swings[1].add(kid.root);
  const lx = 0.35, lz = -4.6;                                   // המגלשה
  for (const x of [-0.3, 0.3]) for (const z of [0, -0.7]) add(rod(0.045, 0.045, 1.5), '#5a86c9', [lx + x, 0.75, lz + z]);
  add(box(0.72, 0.07, 0.8), '#ffc928', [lx, 1.45, lz - 0.35]); for (let i = 0; i < 5; i++) add(rod(0.025, 0.025, 0.6), '#ffc928', [lx, 0.25 + i * 0.27, lz - 0.75], [0, 0, Math.PI / 2]);
  add(box(0.56, 0.05, 2.0), '#ff7f6e', [lx, 0.79, lz + 0.8], [0.72, 0, 0]); for (const x of [-0.29, 0.29]) add(box(0.05, 0.16, 2.0), '#e2574c', [lx + x, 0.84, lz + 0.8], [0.72, 0, 0]);
  add(new T.ConeGeometry(0.66, 0.5, 4), '#4fb8b0', [lx, 2.5, lz - 0.35], [0, Math.PI / 4, 0]); for (const x of [-0.3, 0.3]) for (const z of [0, -0.7]) add(rod(0.03, 0.03, 0.85), '#5a86c9', [lx + x, 1.88, lz + z]);

  // ספסל, פנסים ושמיכת פיקניק
  for (let i = 0; i < 4; i++) { add(box(1.3, 0.04, 0.09), tone('#c98647', 0.15), [2.35, 0.42, -1.62 + i * 0.105]); add(box(1.3, 0.09, 0.04), tone('#c98647', 0.15), [2.35, 0.56 + i * 0.12, -1.72 - i * 0.02], [-0.15, 0, 0]); }
  for (const x of [1.85, 2.85]) add(box(0.06, 0.42, 0.4), '#3b4a52', [x, 0.21, -1.5]);
  const glow = [];
  for (const [x, z] of [[-2.2, -1.45], [4.2, -2.6]]) { add(rod(0.04, 0.06, 2.6), '#3b4a52', [x, 1.3, z]); add(rod(0.12, 0.14, 0.14), '#3b4a52', [x, 0.07, z]); add(new T.ConeGeometry(0.2, 0.14, 10), '#3b4a52', [x, 2.86, z]); glow.push({ g: ball(0.15), c: '#fff', p: [x, 2.7, z] }); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) add(wall(0.24, 0.012, 0.24), (i + j) % 2 ? '#fff' : '#f0564a', [-1.35 + i * 0.24, 0.02, -3.5 + j * 0.24]);
  add(box(0.4, 0.22, 0.28, 0.04), '#b8743d', [-0.95, 0.13, -3.15], [0, 0.4, 0]); add(new T.TorusGeometry(0.15, 0.018, 6, 14, Math.PI), '#8a5a35', [-0.95, 0.24, -3.15], [0, 0.4, 0]); for (let i = 0; i < 3; i++) add(ball(0.055), ['#ff5d4f', '#ffd42e', '#7fbf45'][i], [-0.55 + i * 0.1, 0.07, -2.95 + (i % 2) * 0.1]);
  root.add(mesh(fuse(P, { ao: 0.28 }), solid), mesh(fuse(glow), panes, false));

  tree(G, -4.9, -3, 2.2, 1.25, 51, { ...GREEN, leaves: 1200 }); tree(G, 5.6, -3.9, 2.3, 1.35, 52, { ...DEEP, leaves: 1200 }); tree(G, 1.9, -10.5, 2.8, 1.7, 53, { ...GREEN, leaves: 800 }); tree(G, -2.2, -10, 2.6, 1.6, 54, { ...DEEP, leaves: 800, tint: ['#ffb3cf', 0.5] }); tree(G, -7, -9.5, 2.8, 1.8, 55, { ...GREEN, leaves: 600 }); tree(G, 7, -10.5, 2.8, 1.8, 56, { ...DEEP, leaves: 600 });
  for (const [i, [x, z, k, t]] of [[0.9, -1.75, 0.3, '#ff8fa8'], [-0.5, -1.7, 0.28, '#ffd34d'], [-3.3, -1.8, 0.36, '#c79bff'], [3.8, -1.75, 0.32, '#ffffff'], [-1.7, 3.2, 0.24, '#ff6f7d'], [2.7, 3.2, 0.24, '#ffd34d']].entries()) bush(G, x, z, k, t, 60 + i, i % 2 ? GREEN : DEEP);
  hills(G, [[-14, 12, '#8fc27a'], [6, 15, '#9acca0'], [24, 13, '#86b985'], [-32, 14, '#a5cfae'], [40, 14, '#a5cfae']]); plant(root, G);
  grass(root, 6000, R, () => { const u = R(), front = u < 0.25, x = (R() - 0.5) * (u < 0.7 ? 9 : 18), z = front ? 2.6 + R() * 1.6 : u < 0.7 ? -1.15 - R() * 2 : -3 - R() ** 1.4 * 7; return ((x - 3) / 3.2) ** 2 + ((z + 6.2) / 1.9) ** 2 < 1 ? null : [x, z]; });

  return { root, tick(dt) {
    const t = clock.value;
    ducks.forEach((d, i) => { const a = t * 0.16 - i * 0.24; d.position.set(3 + Math.cos(a) * 1.9, 0.01 + Math.sin(t * 2 + i) * 0.012, -6.2 + Math.sin(a) * 0.95); d.rotation.y = Math.atan2(-Math.sin(a) * 1.9, Math.cos(a) * 0.95); });
    swings[0].rotation.x = Math.sin(t * 1.1) * 0.05; swings[1].rotation.x = Math.sin(t * 2.1) * 0.55; kid.look = null; kid.mood = 'happy'; kid.tick(dt);
  } };
}

/* ---------- החוף ---------- */
export function beach() {
  const root = new T.Group(), { R, P, add, tone } = maker(202), G = [];
  const sand = (rx, ry) => canvas(512, 512, (x, w, h) => { x.fillStyle = '#f3dcaa'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#dcbd83', '#fff3d6', '#c9a56b', '#ead09b'], 9000, 31, 4); x.strokeStyle = '#d9ba8055'; x.lineWidth = 5; for (let i = 0; i < 9; i++) { x.beginPath(); for (let j = 0; j <= w; j += 16) x.lineTo(j, i * 58 + 20 + Math.sin(j / w * Math.PI * 4 + i) * 9); x.stroke(); } }, [rx, ry]);
  plane(root, 60, 9, sand(16, 2.4), 0, -0.02, -5.4); plane(root, 60, 12, sand(16, 3), 0, -0.06, 8.6);
  const slope = plane(root, 60, 3, sand(16, 0.8), 0, -0.12, -10.6); slope.rotation.x += 0.09;
  // טיילת עץ
  for (let i = -30; i < 30; i++) { const base = tone('#d2a26a', 0.2); add(box(0.31, 0.07, 3.5, 0.015), base, [i * 0.325, -0.035, 0.72]); }
  for (const z of [-1.08, 2.5]) add(wall(20, 0.1, 0.1), '#a9743f', [0, -0.03, z]);
  const sea = water(90, 60, -9.6); sea.position.set(0, -0.12, -39.6); root.add(sea);

  // שמשיות, כיסאות נוח ומגבות
  const shade = (x, z, a, b, tilt) => {
    add(rod(0.03, 0.035, 2.1, 8), '#fff8ea', [x, 1.02, z], [0, 0, tilt]);
    for (let i = 0; i < 10; i++) { const g = new T.ConeGeometry(1.05, 0.5, 2, 1, true, i / 10 * Math.PI * 2, Math.PI / 5); P.push({ g: solidSide(g), c: i % 2 ? a : b, p: [x - Math.sin(tilt) * 2.1, 2.08, z], r: [0, 0, tilt] }); }
    add(ball(0.05), a, [x - Math.sin(tilt) * 2.35, 2.36, z]);
  };
  const solidSide = g => { const n = g.clone(), i = [...(n.index ? n.index.array : Array(n.attributes.position.count).keys())]; n.setIndex([...i, ...i.slice().reverse()]); return n; };
  shade(-3.1, -4.2, '#ff6f61', '#ffffff', 0.12); shade(2.5, -4.6, '#2f9e95', '#fff4d2', -0.1); shade(5.6, -6.6, '#ffc928', '#ffffff', 0.1); shade(-0.6, -7.2, '#5a86c9', '#ffffff', -0.08); shade(-6.6, -6.6, '#b58ad0', '#ffffff', 0.08);
  for (const [x, z, c] of [[-2.2, -3.9, '#4fb8b0'], [3.5, -4.3, '#ff7f6e'], [0.3, -6.8, '#ffd34d'], [5, -5.8, '#5aa6e8']]) { for (let i = 0; i < 6; i++) add(wall(0.72, 0.014, 0.25), i % 2 ? c : '#ffffff', [x, 0.005, z + i * 0.25]); add(box(0.5, 0.1, 0.24, 0.05), c, [x, 0.06, z + 0.05]); }
  // סוכת מציל
  const hx = -5.4, hz = -7.8; for (const x of [-0.7, 0.7]) for (const z of [-0.6, 0.6]) add(rod(0.07, 0.07, 1.9), '#f4e3c3', [hx + x, 0.95, hz + z], [z * 0.12, 0, x * -0.1]);
  add(box(1.9, 0.12, 1.7), '#e8c48a', [hx, 1.85, hz]); add(wall(1.4, 1.1, 1.2), '#ff6f61', [hx, 2.45, hz]); add(wall(0.8, 0.5, 0.05), '#bfe4f2', [hx, 2.55, hz + 0.61]); add(box(1.9, 0.1, 1.7), '#fffaf0', [hx, 3.05, hz], [0.08, 0, 0]);
  add(rod(0.025, 0.025, 1), '#fff', [hx + 0.7, 3.5, hz]); add(wall(0.5, 0.3, 0.02), '#e2574c', [hx + 0.95, 3.8, hz]);
  // ארמון חול, דלי, כדור
  const cx = 1.15, cz = -2.4, sandC = () => tone('#e3c082', 0.08);
  add(box(0.8, 0.22, 0.6, 0.04), sandC(), [cx, 0.09, cz]); for (const x of [-0.38, 0.38]) for (const z of [-0.26, 0.26]) { add(rod(0.11, 0.14, 0.44, 12), sandC(), [cx + x, 0.2, cz + z]); add(new T.ConeGeometry(0.14, 0.2, 12), sandC(), [cx + x, 0.52, cz + z]); } add(rod(0.14, 0.17, 0.65, 12), sandC(), [cx, 0.32, cz]); add(new T.ConeGeometry(0.18, 0.26, 12), sandC(), [cx, 0.77, cz]); add(rod(0.008, 0.008, 0.25, 5), '#8a5a35', [cx, 1.0, cz]); add(wall(0.15, 0.09, 0.01), '#ff5d4f', [cx + 0.075, 1.07, cz]);
  add(rod(0.13, 0.09, 0.2, 14), '#5a86c9', [cx - 0.75, 0.09, cz + 0.2]); add(new T.TorusGeometry(0.12, 0.01, 6, 14, Math.PI), '#fff', [cx - 0.75, 0.19, cz + 0.2]);
  for (let i = 0; i < 6; i++) add(new T.SphereGeometry(0.21, 5, 12, i / 6 * Math.PI * 2, Math.PI / 3), ['#ff5d4f', '#ffffff', '#ffc928', '#ffffff', '#3d9fe6', '#ffffff'][i], [-1.35, 0.19, -2.3], [0.5, 0, 0.5]);
  for (let i = 0; i < 9; i++) add(ball(0.05, 7, 5), ['#ffd9cc', '#fff3e6', '#ffc0b0'][i % 3], [(R() - 0.5) * 9, 0, -1.6 - R() * 5], [0, R() * 3, 0], [1, 0.45, 0.8]);
  root.add(mesh(fuse(P, { ao: 0.15 }), solid));

  // דקלים: גזע מכופף וכפות שמתנדנדות
  const palm = (x, z, h, lean, seed) => {
    const q = rng(seed), parts = [], n = 9; let px = x, py = 0;
    for (let i = 0; i < n; i++) { const u = i / n, a = lean * (0.3 + u); parts.push({ g: rod(0.12 - u * 0.03, 0.14 - u * 0.03, h / n + 0.04, 9), c: i % 2 ? '#a9794a' : '#b98a58', p: [px, py + h / n / 2, z], r: [0, 0, -a], sway: u * 0.35 }); px += Math.sin(a) * h / n; py += Math.cos(a) * h / n; }
    for (let i = 0; i < 3; i++) parts.push({ g: ball(0.11), c: '#7b4f2c', p: [px + Math.sin(i * 2.1) * 0.13, py - 0.06, z + Math.cos(i * 2.1) * 0.13], sway: 0.4 });
    for (let i = 0; i < 11; i++) {
      const g = new T.PlaneGeometry(0.5, 1.9, 2, 7), p = g.attributes.position, up = 0.35 + q() * 0.35;
      for (let j = 0; j < p.count; j++) { const u = (p.getY(j) + 0.95) / 1.9, w = p.getX(j) * Math.sin(Math.min(1, u * 1.15 + 0.08) * Math.PI) * 1.05; p.setXYZ(j, w, Math.sin(u * 1.9 + 0.1) * up - u * u * 1.0 - Math.abs(w) * 0.6, u * 1.75); }
      g.computeVertexNormals(); const a = i / 11 * Math.PI * 2 + q() * 0.3, col = new T.Color().lerpColors(new T.Color('#3f8f3a'), new T.Color('#9ccf4e'), q());
      parts.push({ g, c: (v, c) => c.copy(col).multiplyScalar(0.8 + 0.3 * smooth(py - 0.6, py + 0.4, v.y)), p: [px, py, z], r: [0, a, 0], sway: 1.1 });
    }
    return fuse(parts, { sway: true });
  };
  G.push(palm(-3.7, -2.3, 3.5, 0.22, 71), palm(4.1, -2.8, 3.9, -0.16, 72), palm(7.2, -5.2, 4.2, -0.2, 73), palm(-8, -4.6, 4.2, 0.2, 74));
  G.push(fuse([[-20, 6, '#8fb6a0'], [24, 7, '#97bcb0']].map(([x, r, c]) => ({ g: ball(r, 24, 12), c, p: [x, -r * 0.55, -50], s: [2, 0.8, 1] })), { sway: true }));
  plant(root, G);

  // סירות מפרש ושחפים
  const boat = (hull, sail) => mesh(fuse([{ g: ball(0.7, 16, 8), c: hull, s: [1.5, 0.45, 0.55] }, { g: wall(1.7, 0.08, 0.6), c: '#fff', p: [0, 0.22, 0] }, { g: rod(0.035, 0.035, 2.5), c: '#a9683a', p: [0, 1.4, 0] }, ...[[1, 0.95], [-1, 0.65]].map(([s, k]) => { const q = new T.Shape(); q.moveTo(0.06 * s, 0.45); q.lineTo(1.15 * s * k, 0.45); q.lineTo(0.06 * s, 2.6 * Math.max(k, 0.85)); return { g: new T.ExtrudeGeometry(q, { depth: 0.03, bevelEnabled: false }), c: s > 0 ? sail : '#ffffff' }; })]), solid, false);
  const boats = [['#e2574c', '#ffffff', -4, -24, 1.25], ['#3d5a80', '#ffc928', 6.5, -30, 1.5]].map(([a, b, x, z, k]) => { const e = boat(a, b); e.position.set(x, 0.1, z); e.scale.setScalar(k); root.add(e); return e; });
  const wingGeo = new T.BufferGeometry(); wingGeo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.09, 0, 0, -0.09, 0.32, 0.05, 0.02, 0.32, 0.05, 0.02, 0, 0, -0.09, 0.62, 0, -0.1], 3)); wingGeo.computeVertexNormals();
  const white = new T.MeshStandardMaterial({ color: '#fff', side: T.DoubleSide, roughness: 0.8, emissive: '#aab6c0', emissiveIntensity: 0.4 });
  const gulls = [0, 1, 2].map(i => { const g = new T.Group(), b = new T.Mesh(ball(0.09, 10, 7), white); b.scale.set(0.8, 0.7, 2.1); const l = [1, -1].map(s => { const w = new T.Mesh(wingGeo, white); w.scale.x = s; g.add(w); return w; }); g.add(b); root.add(g); return { g, l, i }; });
  return { root, tick() {
    const t = clock.value;
    boats.forEach((b, i) => { b.position.x += Math.cos(t * 0.07 + i * 2) * 0.004; b.rotation.z = Math.sin(t * 0.9 + i) * 0.05; b.position.y = 0.08 + Math.sin(t * 1.1 + i) * 0.06; });
    for (const { g, l, i } of gulls) { const a = t * 0.25 + i * 2.1; g.position.set(Math.cos(a) * (5 + i), 5 + i * 0.6 + Math.sin(t + i) * 0.25, -11 + Math.sin(a) * 4); g.rotation.y = -a; const f = Math.sin(t * 6 + i) * 0.5 * (0.5 + 0.5 * Math.sin(t * 0.7 + i)); l[0].rotation.z = f; l[1].rotation.z = -f; }
  } };
}

/* ---------- הקניון: מקורה, רצפה מבריקה ושתי קומות של חנויות ---------- */
export function mall() {
  const root = new T.Group(), { R, P, add, tone } = maker(303), G = [], glow = [], glass = [], W = 24, B = -5.6;
  const floor = plane(root, 40, 24, canvas(512, 512, (x, w, h) => {
    const q = rng(8); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = (i + j) % 2 ? '#f6efe4' : '#e6d8c6'; x.fillRect(i * 128, j * 128, 128, 128); }
    x.strokeStyle = '#ffffff'; x.globalAlpha = 0.35; for (let i = 0; i < 26; i++) { x.lineWidth = 1 + q() * 3; x.beginPath(); let a = q() * w, b = q() * h; x.moveTo(a, b); for (let j = 0; j < 5; j++) { a += (q() - 0.5) * 120; b += (q() - 0.3) * 60; x.lineTo(a, b); } x.stroke(); } x.globalAlpha = 1;
    x.strokeStyle = '#cdbda8'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, h); x.moveTo(0, i * 128); x.lineTo(w, i * 128); x.stroke(); }
  }, [12, 7.2]), 0, 0, 4, 0.16); floor.material.envMapIntensity = 1.4;

  // חזית: קיר, עמודים, מרפסת קומה שנייה ומעקה זכוכית
  add(wall(W, 9.5, 0.3), '#fbf3e6', [0, 4.75, B - 0.6]); add(box(W, 0.4, 1.7, 0.05), '#fffaf2', [0, 3.35, B + 0.25]); add(box(W, 0.1, 1.76, 0.03), '#e0a24a', [0, 3.13, B + 0.25]);
  add(rod(0.04, 0.04, W), '#e0a24a', [0, 4.35, B + 1.02], [0, 0, Math.PI / 2]); for (let i = -9; i <= 9; i++) add(rod(0.022, 0.022, 0.8, 6), '#d9d2c4', [i * 1.25, 3.95, B + 1.02]);
  add(box(W, 0.5, 0.9, 0.05), '#fffaf2', [0, 7.1, B]);
  const rail = new T.Mesh(wall(W, 0.72, 0.03), new T.MeshStandardMaterial({ color: '#cfeef2', transparent: true, opacity: 0.26, roughness: 0.05, depthWrite: false, envMapIntensity: 2 })); rail.position.set(0, 3.93, B + 1.02); root.add(rail);
  const shop = (x, y, w, hue, name, art) => {
    const h = 2.35; add(wall(w, h, 0.12), hue, [x, y + h / 2, B - 0.36]); glass.push({ g: wall(w - 0.5, 1.62, 0.06), c: '#fff', p: [x, y + 0.98, B - 0.29] });
    add(wall(w - 0.5, 0.18, 0.5), tone(hue, 0.1), [x, y + 0.09, B - 0.1]); for (const s of [-1, 1]) add(box(0.16, h + 0.1, 0.4, 0.03), '#fffaf2', [x + s * (w / 2), y + h / 2, B - 0.25]);
    const map = canvas(512, 112, (c, a, b) => { c.fillStyle = hue; c.fillRect(0, 0, a, b); const draw = () => { c.font = '800 70px "Rubik Variable", sans-serif'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(name, a / 2, b / 2 + 5); }; draw(); });
    const e = new T.Mesh(new T.PlaneGeometry(w - 0.4, (w - 0.4) * 0.2), new T.MeshStandardMaterial({ map, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.45, roughness: 0.6 })); e.position.set(x, y + 2.05, B - 0.22); root.add(e); art(x, y + 0.18, B - 0.02);
  };
  const toys = (x, y, z) => { add(ball(0.2), '#b8743d', [x - 0.6, y + 0.2, z]); add(ball(0.15), '#c98647', [x - 0.6, y + 0.48, z]); for (const s of [-1, 1]) add(ball(0.06), '#b8743d', [x - 0.6 + s * 0.12, y + 0.6, z]); add(ball(0.17), '#3d9fe6', [x + 0.55, y + 0.17, z + 0.05]); ['#ff5d4f', '#ffc928', '#4fb86c'].forEach((c, i) => add(box(0.24, 0.24, 0.24, 0.03), c, [x + (i - 1) * 0.14 + 0.05, y + 0.12 + (i === 1 ? 0.24 : 0), z])); };
  const dress = (x, y, z) => [['#ff7f9e', -0.6], ['#5a86c9', 0], ['#ffc928', 0.6]].forEach(([c, d]) => { add(rod(0.02, 0.02, 0.4, 6), '#a9a39a', [x + d, y + 0.2, z]); add(lathe([[0.2, 0], [0.11, 0.36], [0.13, 0.6], [0.05, 0.68]], 14), c, [x + d, y + 0.32, z]); add(ball(0.09), '#f4e8da', [x + d, y + 1.1, z]); });
  const cakes = (x, y, z) => [-0.6, 0, 0.6].forEach((d, i) => { add(rod(0.22, 0.22, 0.05, 16), '#fff', [x + d, y + 0.3, z]); add(rod(0.03, 0.09, 0.3, 8), '#fff', [x + d, y + 0.15, z]); add(rod(0.17, 0.17, 0.2, 16), ['#ffb3cf', '#8a5a3a', '#fff0b8'][i], [x + d, y + 0.42, z]); add(ball(0.05), '#e2374c', [x + d, y + 0.56, z]); });
  const books = (x, y, z) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 13; i++) add(wall(0.09, 0.34 + R() * 0.1, 0.2), ['#e2574c', '#5a86c9', '#ffc928', '#4fb8b0', '#b58ad0'][R() * 5 | 0], [x - 0.65 + i * 0.105, y + 0.24 + j * 0.62, z - 0.05]); for (let j = 0; j < 2; j++) add(wall(1.6, 0.05, 0.26), '#c98647', [x, y + 0.04 + j * 0.62, z - 0.05]); };
  shop(-6.6, 0, 3.0, '#4fb8b0', 'ספרים', books); shop(-3.1, 0, 3.2, '#ff7f6e', 'צעצועים', toys); shop(0.7, 0, 3.4, '#8a78c9', 'אופנה', dress); shop(4.5, 0, 3.2, '#f0a63c', 'מאפייה', cakes); shop(8, 0, 3.0, '#5a86c9', 'מוזיקה', toys);
  shop(-5.2, 3.55, 3.2, '#f08fb0', 'פרחים', cakes); shop(-1.4, 3.55, 3.2, '#5aa06c', 'טבע', toys); shop(2.6, 3.55, 3.4, '#e2574c', 'משחקים', books); shop(6.4, 3.55, 3.2, '#4a8fb8', 'ספורט', toys);

  // עמודים, אדניות, מנורות תלויות ודגלים
  for (const x of [-4.95, 2.6, 6.3]) { add(rod(0.2, 0.2, 3.2, 18), '#fffaf2', [x, 1.6, B + 0.85]); add(rod(0.28, 0.3, 0.16, 18), '#e0a24a', [x, 0.08, B + 0.85]); add(rod(0.28, 0.24, 0.16, 18), '#e0a24a', [x, 3.05, B + 0.85]); }
  for (const [x, z, k, sd] of [[-3.2, -2.2, 1, 81], [3.1, -2.0, 1, 82], [0.4, -3.4, 0.85, 83]]) {
    add(lathe([[0.001, 0], [0.34, 0], [0.42, 0.5], [0.46, 0.52], [0.4, 0.54], [0.001, 0.5]], 20), '#fffaf2', [x, 0, z], [0, 0, 0], k); add(rod(0.4, 0.4, 0.03, 18), '#6b4a30', [x, 0.5 * k, z], [0, 0, 0], k);
    G.push(foliage([[x, 1.05 * k, z, 0.42 * k], [x + 0.26 * k, 0.8 * k, z + 0.1, 0.3 * k], [x - 0.27 * k, 0.82 * k, z, 0.32 * k], [x + 0.05, 1.42 * k, z, 0.28 * k]], { ...DEEP, leaves: 420, size: 0.11, sway: 0.15, seed: sd }));
  }
  for (const [x, z, y] of [[-3.4, -2.6, 4.7], [-0.6, -3.2, 5.3], [2.4, -2.6, 4.8], [5, -3, 5.4]]) { add(rod(0.012, 0.012, 4, 5), '#b9ad9a', [x, y + 2.2, z]); glow.push({ g: ball(0.27, 18, 12), c: '#fff', p: [x, y, z] }); add(rod(0.1, 0.14, 0.12, 14), '#e0a24a', [x, y + 0.27, z]); }
  for (const [x, c] of [[-1.1, '#ffc928'], [4.2, '#ff7f6e'], [-6, '#4fb8b0']]) G.push(fuse([{ g: new T.PlaneGeometry(0.75, 1.9, 1, 6), c: (v, k) => k.set(v.y > 5.3 && v.y < 5.5 ? '#ffffff' : c), p: [x, 5.6, -2.9], sway: 0.35 }], { sway: true }));
  // ספסל עגול ודוכן גלידה קטן מאחור
  add(box(1.5, 0.12, 0.45, 0.05), '#d2a26a', [1.95, 0.44, -2.5]); for (const s of [-0.55, 0.55]) add(box(0.12, 0.4, 0.4, 0.03), '#fffaf2', [1.95 + s, 0.2, -2.5]);
  root.add(mesh(fuse(P, { ao: 0.12 }), solid), mesh(fuse(glass), panes, false)); plant(root, G);
  const bulbs = new T.Mesh(fuse(glow), new T.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffe2a0', emissiveIntensity: 1.1 })); root.add(bulbs);

  // קונים שמטיילים ברקע
  const strollers = [[2, -4.05, 0.55, 0], [5, -3.7, -0.42, 5]].map(([seed, z, v, x]) => { const m = person(seed); m.root.position.set(x, 0, z); m.root.rotation.y = v > 0 ? Math.PI / 2 : -Math.PI / 2; root.add(m.root); return { m, v }; });
  return { root, indoor: true, tick(dt) { for (const { m, v } of strollers) { const p = m.root.position; p.x += v * dt; if (Math.abs(p.x) > 8) { p.x = -Math.sign(v) * 8; } m.tick(dt); } } };
}
