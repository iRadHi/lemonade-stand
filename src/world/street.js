// השכונה: שמיים, רחוב, בתים, גדר ועצים. כמעט הכול ממוזג לכמה עצמים בלבד
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, box, ball, rod, fuse, mesh, solid, windy, foliage, canvas, speckle, clock } from './kit.js';

export const sky = {
  top: { value: new T.Color() }, low: { value: new T.Color() }, sun: { value: new T.Vector3(0, 1, 0) }, glow: { value: new T.Color() }
};
export function skyDome() {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: sky,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 top, low, sun, glow; varying vec3 d;
      void main(){ vec3 n = normalize(d); float h = pow(clamp(n.y * 1.9, 0., 1.), .62), s = max(dot(n, normalize(sun)), 0.);
        gl_FragColor = vec4(mix(low, top, h) + glow * (pow(s, 6.) * .22 + pow(s, 60.) * .35), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  return new T.Mesh(new T.SphereGeometry(80, 24, 16), m);
}

/* ---------- חלקים משותפים לכל המקומות ---------- */
export const panes = new T.MeshStandardMaterial({ color: '#7fb4cc', roughness: 0.12, metalness: 0.15, emissive: '#ffb648', emissiveIntensity: 0 });
export const puff = new T.MeshStandardMaterial({ color: '#fff', roughness: 1, emissive: '#cfe3f2', emissiveIntensity: 0.55, fog: false });
export const GREEN = { dark: '#2f6d34', light: '#a9d64f' }, DEEP = { dark: '#245c40', light: '#7cc05a' };
export function plane(root, w, d, map, x, y, z, rough = 0.95) { const e = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map, roughness: rough })); e.rotation.x = -Math.PI / 2; e.position.set(x, y, z); e.receiveShadow = true; root.add(e); return e; }
export const lawnMap = (rx, ry) => canvas(256, 256, (x, w, h) => { x.fillStyle = '#86bd4c'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#5f9a34', '#a5d566', '#c2e080', '#6fae3f'], 5200, 3, 5); }, [rx, ry]);
export const CROWN = [[0, 0.35, 0, 0.95], [-0.8, 0, 0.15, 0.72], [0.82, 0.05, 0.1, 0.74], [0.1, 0.95, -0.05, 0.72], [-0.3, 0.15, 0.62, 0.62], [0.45, 0.3, 0.6, 0.55]];     // הצמרת: מרכז ורדיוס של כל גוש
export function tree(G, x, z, h, k, seed, o) {
  const r = 0.17 * k;
  G.push(fuse([{ g: rod(r * 0.6, r, h, 9), c: '#8a5f3c', p: [x, h / 2, z] }, { g: rod(r * 0.3, r * 0.5, h * 0.6, 7), c: '#7d5535', p: [x + 0.24, h * 0.93, z], r: [0, 0, -0.6] }, { g: rod(r * 0.3, r * 0.5, h * 0.6, 7), c: '#7d5535', p: [x - 0.26, h * 0.95, z], r: [0, 0, 0.65] }], { sway: true, ao: 0.4 }));
  G.push(foliage(CROWN.map(b => [x + b[0] * k, h + 0.3 + b[1] * k, z + b[2] * k, b[3] * k]), { seed, leaves: 1500, size: 0.13, ...o }));
}
export const bush = (G, x, z, k, tint, seed, o = GREEN) => G.push(foliage([[x, k * 0.6, z, k], [x + k * 0.8, k * 0.5, z + 0.05, k * 0.75], [x - k * 0.8, k * 0.5, z, k * 0.72]], { ...o, leaves: 260, size: 0.075, sway: 0.4, seed, tint: tint && [tint, 0.2] }));
export const hills = (G, list) => G.push(fuse(list.map(([x, r, c]) => ({ g: ball(r, 24, 12), c, p: [x, -r * 0.62, -40], s: [1.7, 1, 1] })), { sway: true }));
// הצמחים הקרובים לעצם אחד והרחוקים לאחר, כי רק הקרובים מטילים צל
export function plant(root, G) {
  const near = g => { g.computeBoundingSphere(); return g.boundingSphere.center.z > -6; };
  for (const cast of [true, false]) { const list = G.filter(g => near(g) === cast); if (list.length) { const e = mesh(mergeGeometries(list), windy); e.castShadow = cast; root.add(e); } }
}
// at(i) מחזיר [x, z] של להב, או null כדי לדלג
export function grass(root, n, R, at) {
  const pos = [], nor = [], col = [], sw = [], a = new T.Color('#5a9632'), b = new T.Color('#b5dc62'), c = new T.Color();
  for (let i = 0; i < n; i++) {
    const p = at(i); if (!p) continue;
    const [x, z] = p, h = 0.07 + R() * 0.13, w = 0.014 + R() * 0.012, q = R() * 6, k = R() * 0.4, dx = Math.cos(q) * w, dz = Math.sin(q) * w, l = (R() - 0.5) * 0.08;
    pos.push(x - dx, -0.02, z - dz, x + dx, -0.02, z + dz, x + l, h, z + l); nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0); sw.push(0, 0, 0.8);
    c.lerpColors(a, b, k); col.push(c.r, c.g, c.b, c.r, c.g, c.b); c.lerpColors(a, b, k + 0.6); col.push(c.r, c.g, c.b);
  }
  const g = new T.BufferGeometry();
  for (const [name, v, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['sway', sw, 1]]) g.setAttribute(name, new T.Float32BufferAttribute(v, s));
  const e = mesh(g, windy); e.castShadow = false; root.add(e);
}

/* ---------- השכונה ---------- */
export function street() {
  const root = new T.Group(), R = rng(7), P = [], add = (g, c, p, r, s) => P.push({ g, c, p, r, s });
  const shadeOf = (hex, k) => new T.Color(hex).multiplyScalar(1 + (R() - 0.5) * k);

  /* קרקע */
  plane(root, 60, 60, lawnMap(22, 22), 0, -0.02, -31.2);
  plane(root, 40, 3.7, canvas(512, 512, (x, w, h) => {
    const q = rng(21); x.fillStyle = '#a8977c'; x.fillRect(0, 0, w, h);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) {
      const l = 74 + q() * 9; x.fillStyle = `hsl(${36 + q() * 6} ${28 + q() * 12}% ${l}%)`;
      x.beginPath(); x.roundRect(i * 128 + (j % 2) * 64 + 3, j * 128 + 3, 122, 122, 9); x.fill();
      x.strokeStyle = '#ffffff50'; x.lineWidth = 3; x.stroke();
    }
    speckle(x, w, h, ['#8f7f66', '#fff6e2', '#b7a486'], 6000, 5, 3);
  }, [40 / 2.2, 3.7 / 2.2]), 0, 0, 0.65);
  plane(root, 40, 12, canvas(256, 256, (x, w, h) => { x.fillStyle = '#6d7480'; x.fillRect(0, 0, w, h); speckle(x, w, h, ['#4f5561', '#8b93a0', '#a3aab5'], 5000, 9, 3); }, [16, 5]), 0, -0.12, 8.5);
  for (let i = -14; i < 14; i++) add(box(1.395, 0.16, 0.2, 0.03), shadeOf('#d9d2c2', 0.12), [i * 1.4, -0.06, 2.56]);
  for (let i = -5; i < 5; i++) add(box(1.5, 0.01, 0.14, 0.004), '#f4efdf', [i * 2.8, -0.115, 4.3]);

  /* גדר לבנה, עם פתח לשביל הבית */
  for (let i = -44; i < 44; i++) {
    const x = i * 0.19; if (x > 2.55 && x < 3.65) continue;
    const c = shadeOf('#fffaf0', 0.07), h = 0.62 + R() * 0.02;
    add(new T.BoxGeometry(0.115, h, 0.035), c, [x, h / 2, -1.75], [0, 0, (R() - 0.5) * 0.025]);
    add(new T.ConeGeometry(0.08, 0.1, 4), c, [x, h + 0.045, -1.75], [0, Math.PI / 4, 0], [1, 1, 0.32]);
  }
  for (const y of [0.2, 0.47]) { add(box(10.9, 0.06, 0.03, 0.01), '#f1e8d6', [-2.9, y, -1.785]); add(box(4.6, 0.06, 0.03, 0.01), '#f1e8d6', [6, y, -1.785]); }
  for (const x of [2.52, 3.68]) { add(box(0.15, 0.95, 0.15, 0.02), '#fffaf0', [x, 0.47, -1.75]); add(ball(0.09), '#fffaf0', [x, 1.0, -1.75]); }
  for (let i = 0; i < 9; i++) add(rod(0.3, 0.32, 0.05, 9), shadeOf('#d8cbb1', 0.12), [3.1 + Math.sin(i * 0.8) * 0.16, 0, -2.1 - i * 0.62], [0, R() * 3, 0], [1.15, 1, 0.78]);

  /* בתים */
  // הבתים רחוקים, אז מספיקות להם קופסאות פשוטות
  const slab = (w, h, d) => new T.BoxGeometry(w, h, d);
  const glass = [], house = (x, z, w, h, d, wall, roof, door, side = 1) => {
    const f = z + d / 2, rows = Math.round(h / 0.17);
    add(slab(w, h, d, 0.02), wall, [x, h / 2, z]);
    for (let i = 0; i < rows; i++) add(slab(w + 0.05, h / rows - 0.02, 0.05, 0.018), shadeOf(wall, 0.05), [x, (i + 0.5) * h / rows, f]);
    for (const s of [-1, 1]) add(slab(0.13, h, 0.13, 0.02), '#fffdf6', [x + s * w / 2, h / 2, f]);
    // משולש הגג ורעפים בשורות
    const rise = w * 0.34, tri = new T.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, rise);
    add(new T.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false }), wall, [x, h, z - d / 2]);
    const len = Math.hypot(w / 2, rise) + 0.34, ang = Math.atan2(rise, w / 2), n = 9;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n * len;
      add(slab(len / n + 0.07, 0.09, d + 0.5, 0.03), shadeOf(roof, 0.2), [x + s * t * Math.cos(ang), h + rise + 0.09 - t * Math.sin(ang), z], [0, 0, -s * (ang - 0.1)]);
    }
    add(rod(0.09, 0.09, d + 0.56, 8), roof, [x, h + rise + 0.12, z], [Math.PI / 2, 0, 0]);
    add(rod(0.26, 0.26, 0.08, 18), '#fffdf6', [x, h + rise * 0.42, f + 0.02], [Math.PI / 2, 0, 0]);
    glass.push({ g: rod(0.2, 0.2, 0.09, 18), c: '#fff', p: [x, h + rise * 0.42, f + 0.03], r: [Math.PI / 2, 0, 0] });
    // דלת וחלונות
    const dx = x + side * w * 0.24;
    add(slab(0.86, 1.62, 0.1), '#fffdf6', [dx, 0.81, f + 0.03]); add(slab(0.68, 1.48, 0.12, 0.03), door, [dx, 0.76, f + 0.05]);
    for (const y of [0.5, 1.08]) add(slab(0.46, 0.42, 0.04, 0.03), shadeOf(door, 0.3), [dx, y, f + 0.11]);
    add(ball(0.04), '#f3c13f', [dx + 0.24, 0.76, f + 0.14]);
    add(slab(1.3, 0.12, 0.7), '#d8cbb1', [dx, 0.04, f + 0.3]); add(slab(1.24, 0.08, 0.76, 0.03), door, [dx, 1.78, f + 0.34], [0.22, 0, 0]);
    for (const [wx, wy] of [[x - side * w * 0.2, 1.05]]) {
      add(slab(1.16, 0.98, 0.09), '#fffdf6', [wx, wy, f + 0.03]);
      glass.push({ g: slab(1, 0.82, 0.1), c: '#fff', p: [wx, wy, f + 0.05] });
      add(slab(0.05, 0.84, 0.05, 0.01), '#fffdf6', [wx, wy, f + 0.1]); add(slab(1.02, 0.05, 0.05, 0.01), '#fffdf6', [wx, wy, f + 0.1]);
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) add(slab(0.3, 0.12, 0.05, 0.015), shadeOf(door, 0.12), [wx + s * 0.76, wy - 0.41 + i * 0.137, f + 0.06], [0.25, 0, 0]);
      add(slab(1.1, 0.18, 0.2, 0.03), '#b8743d', [wx, wy - 0.6, f + 0.14]);
      for (let i = 0; i < 16; i++) add(ball(0.055 + R() * 0.03, 7, 5), ['#ff6f7d', '#ffb0c4', '#ffd34d', '#6fae3f', '#5f9a34'][i % 5], [wx - 0.48 + i * 0.064, wy - 0.5 + R() * 0.1, f + 0.12 + R() * 0.12]);
    }
    add(slab(0.4, 0.9, 0.4), '#c77b5a', [x - w * 0.28, h + rise * 0.75, z - 0.3]); add(slab(0.5, 0.1, 0.5), '#e7ded0', [x - w * 0.28, h + rise * 0.75 + 0.47, z - 0.3]);
  };
  house(1.9, -9.4, 4.6, 2.35, 3.6, '#ffe6b8', '#d9694a', '#2f9e95', 1);
  house(-5.4, -11.5, 4.2, 2.3, 3.2, '#cfe6ee', '#7d8fb3', '#e2574c', -1);
  house(9, -11.5, 4.2, 2.4, 3.2, '#ffd3c4', '#a8604f', '#4b7fc4', -1);

  /* פרטים: פנס, תיבת דואר, אופניים */
  add(rod(0.045, 0.07, 2.9), '#2f5d56', [-2.25, 1.45, -1.35]); add(rod(0.13, 0.15, 0.16), '#2f5d56', [-2.25, 0.08, -1.35]);
  add(rod(0.03, 0.03, 0.5), '#2f5d56', [-2.05, 2.86, -1.35], [0, 0, Math.PI / 2]); add(new T.ConeGeometry(0.2, 0.16, 12), '#2f5d56', [-1.82, 2.84, -1.35]);
  glass.push({ g: ball(0.12), c: '#fff', p: [-1.82, 2.72, -1.35] });
  add(rod(0.04, 0.04, 0.9), '#8a5a35', [2.2, 0.45, -1.4]); add(box(0.24, 0.2, 0.42, 0.06), '#e2574c', [2.2, 0.98, -1.35]); add(box(0.02, 0.17, 0.04, 0.005), '#ffd34d', [2.34, 1.1, -1.3]);
  root.add(mesh(fuse(P, { ao: 0.32 }), solid));
  root.add(mesh(fuse(glass), panes, false));

  /* צמחייה */
  const G = [];
  tree(G, -2.75, -3.6, 2.1, 1.25, 1, { ...GREEN, tint: ['#ffd33a', 0.07] });          // עץ לימון, כמובן
  tree(G, 4.9, -4.6, 1.9, 1.1, 2, { ...DEEP, leaves: 1000 });
  tree(G, -6.6, -6.5, 2.1, 1.3, 3, { ...DEEP, leaves: 700 }); tree(G, -1.9, -13.5, 2.6, 1.7, 4, { ...DEEP, leaves: 700 }); tree(G, 6, -13, 2.6, 1.6, 5, { ...GREEN, leaves: 700 });
  for (const [i, [x, z, k, t]] of [[-1.0, -2.25, 0.36, '#ff8fa8'], [-0.2, -2.35, 0.3, '#ffffff'], [0.6, -2.25, 0.36, '#ff6f7d'], [1.5, -2.3, 0.33, '#ffd34d'], [4.3, -2.25, 0.4, '#ff8fa8'], [-3.9, -2.25, 0.4, '#c79bff'], [0.2, -7.3, 0.55, '#fff'], [4.6, -7.4, 0.5, '#ff8fa8']].entries()) bush(G, x, z, k, t, 20 + i, i % 2 ? GREEN : DEEP);
  hills(G, [[-16, 11, '#8fc27a'], [2, 14, '#9acca0'], [19, 12, '#86b985'], [-32, 14, '#a5cfae'], [36, 14, '#a5cfae']]);
  plant(root, G);
  grass(root, 5200, R, () => { const near = R() < 0.6, x = (R() - 0.5) * (near ? 9 : 16), z = near ? -1.22 - R() * 1.8 : -3 - R() ** 1.4 * 6; return x > 2.6 && x < 3.6 && z < -1.8 ? null : [x, z]; });
  return { root, tick() {} };
}

/* ---------- עננים ופרפרים, לכל מקום פתוח ---------- */
export function air() {
  const root = new T.Group();
  // החמישה האחרונים נמוכים, ונאספים רק כשמעונן או יורד גשם
  const FAIR = 5; let cover = 0;
  const clouds = [[-9, 10.5, 1.2], [6, 13, 1.5], [-20, 15, 1.8], [22, 11, 1.4], [-1, 17.5, 1.1], [-12, 7, 1.7], [-3, 8, 2], [7, 7.2, 1.8], [16, 8.5, 2], [-22, 8, 2]].map(([x, y, k], i) => {
    const q = rng(40 + i), e = new T.Mesh(fuse(Array.from({ length: 7 }, (_, j) => ({ g: ball(1 - Math.abs(j - 3) * 0.17, 14, 10), c: '#fff', p: [(j - 3) * 0.75, q() * 0.35, (q() - 0.5) * 0.8], s: [1, 0.72, 1] }))), puff);
    e.position.set(x, y, -34); e.scale.setScalar(k); e.userData.k = k; root.add(e); return e;
  });
  const wing = new T.Shape(); wing.moveTo(0, -0.03); wing.bezierCurveTo(0.03, 0.1, 0.13, 0.1, 0.1, 0.01); wing.bezierCurveTo(0.09, -0.06, 0.03, -0.09, 0, -0.03);
  const flies = [['#ff9f43', 0], ['#7ab8ff', 3]].map(([color, o]) => { const g = new T.Group(), m = new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: 0.7 }), l = [1, -1].map(s => { const w = new T.Mesh(new T.ShapeGeometry(wing), m); w.scale.x = s; w.rotation.x = -Math.PI / 2; const h = new T.Group(); h.add(w); g.add(h); return h; }); root.add(g); return { g, l, o }; });

  return {
    root,
    tick(dt, grey) {
      cover += (grey - cover) * (1 - Math.exp(-2 * dt));
      for (const [i, e] of clouds.entries()) { if (i >= FAIR) { e.visible = cover > 0.02; e.scale.setScalar(e.userData.k * cover); } e.position.x += dt * (0.14 + i * 0.03); if (e.position.x > 30) e.position.x = -30; }
      const t = clock.value;
      for (const { g, l, o } of flies) {
        g.visible = cover < 0.5;
        const u = t * 0.35 + o, x = Math.sin(u) * 2.4 + Math.sin(u * 2.7) * 0.4, z = -1.7 + Math.cos(u * 1.3) * 0.5;
        g.rotation.y = Math.atan2(x - g.position.x, z - g.position.z); g.position.set(x, 1 + Math.sin(u * 3.1) * 0.25 + Math.sin(t * 9 + o) * 0.03, z);
        const f = Math.sin(t * 16 + o) * 0.95; l[0].rotation.z = f; l[1].rotation.z = -f;
      }
    }
  };
}
