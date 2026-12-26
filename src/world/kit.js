// כלי ציור משותפים: מיזוג צורות לעצם אחד עם צבע לכל קודקוד, עלווה, רוח וטקסטורות
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, rate, dt) => mix(a, b, 1 - Math.exp(-rate * dt));

export const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b);
export const rod = (r1, r2, h, n = 10) => new T.CylinderGeometry(r1, r2, h, n);
export const lathe = (pts, n = 18) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n);

/* חלק: { g: צורה, c: צבע או פונקציה (נקודה, צבע), p, r, s, sway } */
const V = new T.Vector3(), C = new T.Color(), M = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler();
export function prepare({ g, c, p = [0, 0, 0], r = [0, 0, 0], s = 1 }) {
  g = g.clone();
  g.applyMatrix4(M.compose(V.set(...p).clone(), Q.setFromEuler(EU.set(...r)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)));
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    if (typeof c === 'function') c(V.fromBufferAttribute(pos, i), C); else C.set(c);
    C.toArray(col, i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  if (!g.index) g.setIndex([...Array(pos.count).keys()]);
  return g;
}
export function fuse(parts, { ao = 0, sway = false } = {}) {
  const g = mergeGeometries(parts.map(q => {
    const n = prepare(q), pos = n.attributes.position;
    if (sway) n.setAttribute('sway', new T.BufferAttribute(new Float32Array(pos.count).fill(q.sway || 0), 1));
    return n;
  }));
  // הצללה עדינה ליד הקרקע, במקום חישוב AO
  if (ao) { const { position: p, color: c } = g.attributes; for (let i = 0; i < p.count; i++) { const k = mix(1 - ao, 1, smooth(0, 0.5, p.getY(i))); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } }
  return g;
}
export function mesh(g, m, shadow = true) { const e = new T.Mesh(g, m); e.castShadow = e.receiveShadow = shadow; return e; }

export const clock = { value: 0 };
export const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
export const windy = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide });
windy.onBeforeCompile = s => {
  s.uniforms.uT = clock;
  s.vertexShader = 'uniform float uT; attribute float sway;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float gust = 0.6 + 0.4 * sin(uT * 0.5 + position.x * 0.3);
    transformed.x += sway * gust * (sin(uT * 1.7 + position.x * 1.3 + position.y) * 0.05 + sin(uT * 4.3 + position.z * 5.0 + position.x * 7.0) * 0.014);
    transformed.z += sway * gust * sin(uT * 1.3 + position.x * 2.0) * 0.03;`);
  // הנורמל של עלה שומר על הכיוון שלו גם מאחור, כדי שהעלווה תיראה רכה
  s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
};

// גוש עלווה: כדורים, ומעליהם מאות עלים קטנים. כל הנורמלים יוצאים מהמרכז
export function foliage(blobs, { dark, light, leaves = 260, size = 0.11, sway = 1, seed = 1, tint = null }) {
  const R = rng(seed), a = new T.Color(dark), b = new T.Color(light), out = [];
  const lo = Math.min(...blobs.map(o => o[1] - o[3])), hi = Math.max(...blobs.map(o => o[1] + o[3]));
  const mid = blobs.reduce((v, o) => v.add(new T.Vector3(o[0], o[1], o[2])), new T.Vector3()).divideScalar(blobs.length);
  const shade = (y, k) => new T.Color().lerpColors(a, b, clamp(smooth(lo, hi, y) * 0.95 + k));
  const pos = [], nor = [], col = [], idx = [];
  const total = blobs.reduce((n, o) => n + o[3] ** 2, 0), n = new T.Vector3(), q = new T.Vector3(), u = new T.Vector3(), w = new T.Vector3();
  for (const [x, y, z, r] of blobs) {
    out.push({ g: ball(r * 0.93, 12, 9), p: [x, y, z], c: (v, c) => c.copy(shade(v.y, -0.22)), sway });
    for (let i = 0, m = leaves * r * r / total; i < m; i++) {
      n.set(R() * 2 - 1, R() * 1.8 - 0.8, R() * 2 - 1).normalize();
      q.copy(n).multiplyScalar(r * (0.93 + R() * 0.14)).add(V.set(x, y, z));
      u.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(n).normalize(); w.crossVectors(n, u).addScaledVector(n, 0.5).normalize();
      const s = size * (0.6 + R() * 0.8), k = pos.length / 3, c = shade(q.y, R() * 0.3 - 0.1);
      if (tint && R() < tint[1]) c.set(tint[0]);
      const o = n.clone().multiplyScalar(0.6).add(V.copy(q).sub(mid).normalize()).normalize();
      for (const [f, g] of [[0, -1], [0.55, 0], [0, 1], [-0.55, 0]]) { pos.push(q.x + (u.x * f + w.x * g) * s, q.y + (u.y * f + w.y * g) * s, q.z + (u.z * f + w.z * g) * s); nor.push(o.x, o.y, o.z); col.push(c.r, c.g, c.b); }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('sway', new T.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(sway), 1)); g.setIndex(idx);
  return mergeGeometries([fuse(out, { sway: true }), g]);
}

export function canvas(w, h, draw, repeat) {
  const e = document.createElement('canvas'); e.width = w; e.height = h;
  const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
  t.redraw = f => { f(e.getContext('2d'), w, h); t.needsUpdate = true; };
  t.redraw(draw);
  return t;
}
// שלט עם כתב עברי. מצויר שוב כשהגופן נטען
export function board(text, w, h, { back = '#fff4d2', ink = '#e0483c', size = 0.7 } = {}) {
  const H = 200, W = Math.round(H * w / h), map = canvas(W, H, () => {}), write = x => { x.fillStyle = back; x.fillRect(0, 0, W, H); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${H * size}px "Rubik Variable", sans-serif`; x.fillStyle = ink; x.fillText(text, W / 2, H / 2 + 8, W * 0.92); };
  map.redraw(write); document.fonts.load('900 40px "Rubik Variable"', text).then(() => map.redraw(write));
  return mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: 0.7 }), false);
}
export function speckle(x, w, h, list, n, seed, size = 2) { const R = rng(seed); for (let i = 0; i < n; i++) { x.globalAlpha = 0.08 + R() * 0.22; x.fillStyle = list[R() * list.length | 0]; const s = size * (0.4 + R()); x.fillRect(R() * w, R() * h, s, s); } x.globalAlpha = 1; }
