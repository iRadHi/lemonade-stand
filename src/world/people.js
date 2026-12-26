// דמויות: כל אדם הוא עצם אחד עם שלד, כולל הפנים. התנועה מחושבת בקוד, בלי קובצי אנימציה
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { prepare, ball, rod, box, lathe, clamp, damp, smooth, mix } from './kit.js';

const BONES = [
  ['root', null, 0, 0, 0], ['hips', 'root', 0, 0.5, 0], ['chest', 'hips', 0, 0.63, 0], ['head', 'chest', 0, 0.97, 0],
  ['eyes', 'head', 0, 1.2, 0.2], ['browL', 'head', 0.09, 1.292, 0.215], ['browR', 'head', -0.09, 1.292, 0.215],
  ['smile', 'head', 0, 1.105, 0.222], ['frown', 'head', 0, 1.09, 0.222], ['open', 'head', 0, 1.09, 0.215], ['tail', 'head', 0, 1.27, -0.22],
  ['armL', 'chest', 0.19, 0.9, 0], ['foreL', 'armL', 0.19, 0.72, 0], ['armR', 'chest', -0.19, 0.9, 0], ['foreR', 'armR', -0.19, 0.72, 0], ['cup', 'foreR', -0.19, 0.51, 0],
  ['legL', 'hips', 0.085, 0.47, 0], ['shinL', 'legL', 0.085, 0.27, 0], ['footL', 'shinL', 0.085, 0.07, 0],
  ['legR', 'hips', -0.085, 0.47, 0], ['shinR', 'legR', -0.085, 0.27, 0], ['footR', 'shinR', -0.085, 0.07, 0]
];
const ID = Object.fromEntries(BONES.map(([n], i) => [n, i])), UPPER = 0.18, LOWER = 0.21;

export const LOOKS = [
  { skin: '#f3c19c', hair: 'pony', hc: '#8a4b2a', top: '#ff7f6e', low: 'skirt', lc: '#4a78b8', shoe: '#ffffff', h: 0.86 },
  { skin: '#c98d62', hair: 'curly', hc: '#33211b', top: '#4fb8b0', low: 'shorts', lc: '#f0c65a', shoe: '#e2574c', h: 0.84, stripe: '#ffffff' },
  { skin: '#f0b98f', hair: 'bob', hc: '#2d2322', top: '#ffd34d', low: 'dress', lc: '#ffd34d', shoe: '#c23f38', h: 1.02 },
  { skin: '#e3a77c', hair: 'short', hc: '#4c3122', top: '#5a86c9', low: 'pants', lc: '#5b5148', shoe: '#3a332e', h: 1.08, beard: '#4c3122' },
  { skin: '#f1c6a7', hair: 'bun', hc: '#e4e2e4', top: '#b58ad0', low: 'skirt', lc: '#6c5a86', shoe: '#5d4a3c', h: 0.96, glasses: '#7a4a9c', wide: 1.12 },
  { skin: '#eebb95', hair: 'bald', hc: '#dcdad6', top: '#7fae62', low: 'pants', lc: '#8a7256', shoe: '#4a3d33', h: 1, glasses: '#3d3a3a', beard: '#e9e6e0', wide: 1.14 },
  { skin: '#8d5a3b', hair: 'cap', hc: '#251815', top: '#f7f3e8', low: 'shorts', lc: '#3f6f9e', shoe: '#f0564a', h: 0.94, hat: '#f0564a', stripe: '#f0564a' },
  { skin: '#f6cba9', hair: 'sunhat', hc: '#c98a3c', top: '#f7f7f2', low: 'dress', lc: '#ff9db0', shoe: '#ffffff', h: 1.03, hat: '#f0d9a0' },
  { skin: '#e2a57b', hair: 'scarf', hc: '#2f8f95', top: '#e9967a', low: 'dress', lc: '#e9967a', shoe: '#6b4a3a', h: 1.02 },
  { skin: '#7b4b31', hair: 'curly', hc: '#1f1513', top: '#ff9f43', low: 'pants', lc: '#3d5a80', shoe: '#ffffff', h: 1.06 },
  { skin: '#f7cfae', hair: 'pony', hc: '#e8b04a', top: '#6cc0e5', low: 'pants', lc: '#4b5f86', shoe: '#ff7f6e', h: 1.0 },
  { skin: '#f0bd97', hair: 'short', hc: '#c4622d', top: '#8fd07a', low: 'shorts', lc: '#6b5b4c', shoe: '#3f6f9e', h: 0.8, stripe: '#ffffff', freckles: true },
  { skin: '#5f3a26', hair: 'afro', hc: '#1c1210', top: '#ffd34d', low: 'pants', lc: '#2f6f8f', shoe: '#ffffff', h: 1.05, phones: '#ff5d7a' },
  { skin: '#f4c7a4', hair: 'long', hc: '#c4502a', top: '#5fb58a', low: 'dress', lc: '#5fb58a', shoe: '#7a4a35', h: 1.04, freckles: true, bag: '#f0c65a' },
  { skin: '#e9b48b', hair: 'pigtails', hc: '#3a241a', top: '#ff9ec4', low: 'skirt', lc: '#8a63c0', shoe: '#ffffff', h: 0.74, pack: '#4fb8b0' },
  { skin: '#efc19c', hair: 'kippah', hc: '#5a3a26', hat: '#2f5fa8', top: '#ffffff', low: 'pants', lc: '#2f3a52', shoe: '#2a2523', h: 1.06, beard: '#5a3a26' },
  { skin: '#c68a5e', hair: 'short', hc: '#241a17', top: '#dfe8f2', low: 'pants', lc: '#39405a', shoe: '#2a2523', h: 1.12, tie: '#c23f38' },
  { skin: '#f3c9aa', hair: 'mohawk', hc: '#3fc27a', top: '#3b3f58', low: 'pants', lc: '#6b6f86', shoe: '#e2574c', h: 1.05, shades: '#20222e' },
  { skin: '#a86f49', hair: 'long', hc: '#1f1614', top: '#e2574c', low: 'pants', lc: '#f2e6cf', shoe: '#c23f38', h: 1.03, shades: '#5a2a4a' },
  { skin: '#f2c4a2', hair: 'cap', hc: '#b8863c', hat: '#5a6fd0', top: '#a7dcf0', low: 'shorts', lc: '#5a6fd0', shoe: '#ffd34d', h: 0.72, pack: '#ff7f3f', freckles: true },
  { skin: '#e8b58e', hair: 'bun', hc: '#6d6a70', top: '#d8574f', low: 'dress', lc: '#d8574f', shoe: '#4a3d33', h: 0.92, wide: 1.16, bag: '#3d5a80' },
  { skin: '#d49a6c', hair: 'bald', hc: '#3a2a22', top: '#ffb52e', low: 'shorts', lc: '#3a7a6a', shoe: '#ffffff', h: 1.1, beard: '#2e211b', shades: '#23263a', wide: 1.12 },
  { skin: '#6f452d', hair: 'pigtails', hc: '#1c1210', top: '#ffffff', low: 'shorts', lc: '#ff7f6e', shoe: '#6cc0e5', h: 0.82, stripe: '#4a9fe8' },
  { skin: '#f6d0b2', hair: 'sunhat', hc: '#e0dcd6', hat: '#a7c98a', top: '#7a8fd0', low: 'pants', lc: '#d9c8a4', shoe: '#8a6a4a', h: 0.95, glasses: '#8a3d52', bag: '#ff9f43' },
  { skin: '#f0c6a0', hair: 'bob', hc: '#e58ab0', top: '#2f3448', low: 'skirt', lc: '#e2b93f', shoe: '#2a2523', h: 1.0, phones: '#6fe0d0' },
  { skin: '#b57a50', hair: 'scarf', hc: '#c05a86', top: '#4b5f86', low: 'dress', lc: '#4b5f86', shoe: '#ffffff', h: 0.98, glasses: '#2a2a36', bag: '#e9c46a' },
  { skin: '#eab88f', hair: 'curly', hc: '#a85a28', top: '#9a6fd0', low: 'pants', lc: '#3f4a5e', shoe: '#ff7f3f', h: 1.09, beard: '#a85a28', pack: '#3f6f4e' },
  { skin: '#f3c8a6', hair: 'short', hc: '#e9c25a', top: '#ff6f61', low: 'shorts', lc: '#f4ead2', shoe: '#4fb8b0', h: 1.07, stripe: '#ffffff', shades: '#1f6f8f' }
];
// תור מעורבב: כל הקונים מגיעים לפני שמישהו חוזר, וחוזרים רק אחרי הפסקה
let queue = [];
export function deal() {
  if (queue.length <= LOOKS.length / 3) { const rest = LOOKS.map((_, i) => i).filter(i => !queue.includes(i)); for (let i = rest.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; } queue.push(...rest); }
  return queue.shift();
}
const VENDOR = { skin: '#f2bf98', hair: 'cap', hc: '#6a3d22', top: '#fffaf0', low: 'pants', lc: '#4a78b8', shoe: '#e2574c', h: 0.98, hat: '#ffc928', apron: '#2f9e95', freckles: true };

// העובדים, עם סינר כמו של המוכר
const HELPERS = [
  { skin: '#c98d62', hair: 'bun', hc: '#3a231a', top: '#fffaf0', low: 'pants', lc: '#5b5148', shoe: '#e2574c', h: 0.95, apron: '#e2574c' },
  { skin: '#f0b98f', hair: 'short', hc: '#a8502a', top: '#ffe9b8', low: 'pants', lc: '#4b5f86', shoe: '#3a332e', h: 1.0, apron: '#5a86c9', glasses: '#3d3a3a' }
];
const CAST = { vendor: VENDOR, helper0: HELPERS[0], helper1: HELPERS[1] };

const skinMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
// קו אור חם בקצוות, מפריד את הדמות מהרקע
skinMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.) * vec3(1., .88, .66) * .3 * diffuseColor.rgb;\n#include <opaque_fragment>'); };

function build(L) {
  const P = [], add = (b, g, c, p, r, s) => P.push({ b, g, c, p, r, s });
  const bend = (a, b, y, k = 0.05) => (v) => { const t = smooth(y - k, y + k, v.y); return [[a, t], [b, 1 - t]]; };
  const dress = L.low === 'dress', skirt = dress || L.low === 'skirt', w = L.wide || 1, stripes = L.stripe && new T.Color(L.stripe), top = new T.Color(L.top);
  const cloth = L.stripe ? (v, c) => c.copy(Math.sin(v.y * 62) > 0.25 ? stripes : top) : L.top;

  /* גוף */
  add(bend('chest', 'hips', 0.63, 0.1), lathe([[0.001, 0.47], [0.13 * w, 0.475], [0.148 * w, 0.54], [0.152 * w, 0.64], [0.158, 0.76], [0.152, 0.86], [0.118, 0.935], [0.06, 0.965], [0.001, 0.97]], 20), cloth, [0, 0, 0], [0, 0, 0], [1.1, 1, 0.84]);
  add('head', rod(0.055, 0.06, 0.1, 10), L.skin, [0, 0.98, 0]);
  if (skirt) {
    const g = lathe([[0.135 * w, 0.62], [0.16 * w, 0.56], [0.2, 0.44], [0.245, 0.31], [0.235, 0.305], [0.15, 0.5]], 22), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = 1 + smooth(0.55, 0.3, p.getY(i)) * 0.055 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals();
    add(v => { const d = smooth(0.56, 0.3, v.y) * 0.62, q = smooth(-0.1, 0.1, v.x); return [['hips', 1 - d], ['legL', d * q], ['legR', d * (1 - q)]]; }, g, L.lc, [0, 0, 0], [0, 0, 0], [1.1, 1, 0.95]);
  } else add('hips', ball(0.15 * w, 16, 10), L.lc, [0, 0.505, 0], [0, 0, 0], [1.08, 0.56, 0.86]);
  if (L.apron) {
    add(bend('chest', 'hips', 0.63, 0.1), new T.CylinderGeometry(0.17, 0.182, 0.36, 14, 1, true, -0.95, 1.9), L.apron, [0, 0.67, 0], [0, 0, 0], [1.03, 1, 0.86]);
    add('chest', box(0.1, 0.07, 0.02, 0.01), '#ffd34d', [0, 0.71, 0.153]);
  }
  /* ידיים ורגליים */
  for (const [k, x] of [['L', 1], ['R', -1]]) {
    const ax = 0.19 * x, lx = 0.085 * x, long = L.low === 'pants';
    const arm = new T.CapsuleGeometry(0.042, 0.33, 3, 8, 6);
    add(bend('arm' + k, 'fore' + k, 0.72, 0.04), arm, L.skin, [ax, 0.725, 0]);
    add('arm' + k, new T.CapsuleGeometry(0.058, 0.09, 3, 9), cloth, [ax, 0.853, 0]);
    add('fore' + k, ball(0.05, 9, 7), L.skin, [ax, 0.515, 0.004], [0, 0, 0], [0.86, 1.12, 0.95]); add('fore' + k, ball(0.02, 6, 5), L.skin, [ax - 0.03 * x, 0.53, 0.034], [0, 0, 0], [1, 1.5, 1]);
    add(bend('leg' + k, 'shin' + k, 0.27, 0.045), new T.CapsuleGeometry(0.056, 0.34, 2, 9, 6), long ? L.lc : L.skin, [lx, 0.27, 0], [0, 0, 0], long ? [1.16, 1, 1.16] : 1);
    if (L.low === 'shorts') add('leg' + k, rod(0.082, 0.093, 0.18, 14), L.lc, [lx, 0.4, 0]);
    if (!long) add('shin' + k, rod(0.06, 0.058, 0.06, 12), '#ffffff', [lx, 0.115, 0]);
    add('foot' + k, ball(0.078, 11, 7), L.shoe, [lx, 0.045, 0.04], [0, 0, 0], [0.86, 0.66, 1.4]); add('foot' + k, new T.BoxGeometry(0.125, 0.026, 0.215), '#f6efe2', [lx, 0.013, 0.04]);
  }
  /* ראש ופנים */
  const cheek = new T.Color(L.skin).lerp(new T.Color('#ff5d5d'), 0.3), skin = new T.Color(L.skin);
  add('head', ball(0.24, 24, 16), (v, c) => { const d = Math.min(Math.hypot(v.x - 0.145, v.y - 1.125), Math.hypot(v.x + 0.145, v.y - 1.125)); c.copy(skin).lerp(cheek, v.z > 0 ? 1 - smooth(0.02, 0.085, d) : 0); }, [0, 1.2, 0], [0, 0, 0], [1.02, 0.96, 0.94]);
  add('head', ball(0.032, 10, 8), new T.Color(L.skin).lerp(new T.Color('#e8705a'), 0.16), [0, 1.155, 0.232], [0, 0, 0], [1, 0.85, 0.8]);
  for (const x of [1, -1]) {
    add('head', ball(0.05, 10, 8), L.skin, [0.242 * x, 1.18, 0], [0, 0, 0], [0.55, 1, 0.8]);
    add('eyes', ball(0.034, 10, 8), '#2a1a16', [0.088 * x, 1.2, 0.2], [0, 0.3 * x, 0], [0.86, 1.25, 0.62]);
    add('eyes', ball(0.0115, 6, 4), '#ffffff', [0.088 * x + 0.012, 1.217, 0.2225]); add('eyes', ball(0.006, 6, 5), '#ffffff', [0.088 * x - 0.01, 1.187, 0.2215]);
    add(x > 0 ? 'browL' : 'browR', new T.CapsuleGeometry(0.0095, 0.045, 3, 6), new T.Color(L.hair === 'scarf' ? '#3a2a22' : L.hc).multiplyScalar(0.8), [0.09 * x, 1.287, 0.2], [0, 0.4 * x, Math.PI / 2 - 0.12 * x]);
    if (L.freckles) for (let i = 0; i < 3; i++) add('head', ball(0.007, 5, 4), '#b8703f', [(0.115 + i * 0.022) * x, 1.142 - (i % 2) * 0.016, 0.193 - i * 0.012]);
    if (L.glasses) add('head', new T.TorusGeometry(0.056, 0.0075, 6, 20), L.glasses, [0.088 * x, 1.198, 0.226], [0, 0.22 * x, 0]);
  }
  if (L.glasses) add('head', rod(0.007, 0.007, 0.07, 6), L.glasses, [0, 1.205, 0.24], [0, 0, Math.PI / 2]);
  add('smile', new T.TorusGeometry(0.05, 0.0095, 5, 10, 2.1), '#8a2f28', [0, 1.128, 0.21], [-0.12, 0, Math.PI + 0.52]);
  add('frown', new T.TorusGeometry(0.036, 0.0095, 5, 8, 2.1), '#8a2f28', [0, 1.062, 0.213], [0.12, 0, 0.52]);
  // פה פתוח בצורת חיוך: חצי כדור, שטוח למעלה, עם שיניים ולשון
  add('open', new T.SphereGeometry(0.06, 14, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), (v, c) => c.set(v.y < 1.075 ? '#ff8478' : '#7a231f'), [0, 1.112, 0.2], [-0.1, 0, 0], [1, 0.98, 0.5]);
  add('open', box(0.088, 0.014, 0.02, 0.006), '#ffffff', [0, 1.106, 0.216]);
  if (L.shades) { for (const x of [1, -1]) add('head', ball(0.062, 14, 10), L.shades, [0.086 * x, 1.203, 0.222], [0, 0.32 * x, 0], [1.05, 0.82, 0.3]); add('head', box(0.07, 0.014, 0.014, 0.005), L.shades, [0, 1.22, 0.24]); }
  if (L.beard) add('head', new T.SphereGeometry(0.247, 22, 10, 0, Math.PI * 2, 1.95, 1.2), L.beard, [0, 1.2, -0.004], [0, 0, 0], [1.02, 0.99, 0.96]);

  /* שיער וכובעים */
  const strand = new T.Color(L.hc), hc = (v, c) => c.copy(strand).multiplyScalar(0.88 + 0.2 * smooth(1.1, 1.45, v.y) + 0.07 * Math.sin(Math.atan2(v.x, v.z + 0.3) * 38));
  const cap = (end = 1.62, tilt = -0.5, r = 0.258) => add('head', new T.SphereGeometry(r, 22, 11, 0, Math.PI * 2, 0, end), hc, [0, 1.205, -0.006], [tilt, 0, 0], [1.03, 1, 0.99]);
  const fringe = (n, y = 1.375, k = 1) => { for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * 2; add('head', ball(0.07, 8, 6), hc, [u * 0.165, y - Math.abs(u) * 0.045, 0.16 - Math.abs(u) * 0.055], [0.5, u * 0.7, u * 0.5 + 0.2], [1.05 * k, 0.55, 0.75]); } };
  if (L.hair === 'short') { cap(); fringe(5); add('head', ball(0.08, 10, 8), hc, [0.05, 1.46, 0.05], [0, 0, -0.3], [1.5, 0.6, 1.2]); }
  if (L.hair === 'pony') { cap(); fringe(4); add('tail', rod(0.04, 0.04, 0.045, 10), '#ffd34d', [0, 1.3, -0.25], [1.2, 0, 0]); add('tail', new T.CapsuleGeometry(0.068, 0.2, 5, 12), hc, [0, 1.17, -0.325], [0.24, 0, 0], [1, 1, 0.85]); }
  if (L.hair === 'bob') { cap(1.75, -0.55, 0.264); fringe(6, 1.36); for (const x of [1, -1]) add('head', ball(0.1, 12, 10), hc, [0.19 * x, 1.12, -0.035], [0, 0, 0.12 * x], [0.75, 1.45, 1.15]); add('head', ball(0.2, 16, 12), hc, [0, 1.1, -0.1], [0, 0, 0], [1.05, 0.85, 0.8]); }
  if (L.hair === 'bun') { cap(1.68, -0.52); fringe(4); add('tail', ball(0.1, 14, 10), hc, [0, 1.46, -0.13]); add('tail', new T.TorusGeometry(0.06, 0.018, 6, 16), '#b58ad0', [0, 1.4, -0.105], [1.2, 0, 0]); }
  if (L.hair === 'long') { cap(1.75, -0.55, 0.264); fringe(5); add('head', new T.CapsuleGeometry(0.17, 0.3, 5, 16), hc, [0, 1.0, -0.13], [0.06, 0, 0], [1.2, 1, 0.6]); for (const x of [1, -1]) add('head', new T.CapsuleGeometry(0.055, 0.26, 4, 10), hc, [0.215 * x, 1.05, 0.0], [0, 0, 0.05 * x]); }
  if (L.hair === 'pigtails') { cap(); fringe(5); for (const x of [1, -1]) { add('tail', ball(0.045, 10, 8), '#ff6f91', [0.235 * x, 1.31, -0.06]); add('tail', new T.CapsuleGeometry(0.062, 0.15, 5, 10), hc, [0.31 * x, 1.2, -0.06], [0, 0, 0.35 * x]); } }
  if (L.hair === 'kippah') { cap(); fringe(5); add('head', new T.SphereGeometry(0.272, 20, 5, 0, Math.PI * 2, 0, 0.62), L.hat, [0, 1.212, -0.012], [-0.42, 0, 0], [1.03, 1.02, 1]); }
  if (L.hair === 'mohawk') { cap(1.5, -0.45, 0.247); for (let i = 0; i < 8; i++) { const a = 1.0 - i * 0.33; add('head', new T.ConeGeometry(0.06, 0.2, 8), hc, [0, 1.2 + Math.cos(a) * 0.32, Math.sin(a) * 0.31], [a, 0, 0], [0.6, 1, 1.15]); } }
  if (L.hair === 'afro') { cap(1.6, -0.5, 0.25); for (let i = 0; i < 46; i++) { const y = 1 - i / 45 * 1.3, q = i * 2.4, r = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.cos(q) * r; if (z > 0.3 && y < 0.5) continue; add('head', ball(0.1, 7, 5), hc, [Math.sin(q) * r * 0.29, 1.26 + y * 0.27, z * 0.27 - 0.04]); } }
  if (L.hair === 'curly') { cap(1.6, -0.5, 0.25); for (let i = 0; i < 34; i++) { const y = 1 - i / 33 * 1.15, q = i * 2.4, r = Math.sqrt(1 - y * y), z = Math.cos(q) * r; if (z > 0.35 && y < 0.45) continue; add('head', ball(0.075, 7, 5), hc, [Math.sin(q) * r * 0.245, 1.22 + y * 0.235, z * 0.235 - 0.015]); } }
  if (L.hair === 'bald') for (const x of [1, -1]) for (let i = 0; i < 3; i++) add('head', ball(0.06, 10, 8), hc, [(0.225 - i * 0.045) * x, 1.21, -0.07 - i * 0.065], [0, 0, 0], [0.7, 1.15, 1]);
  if (L.hair === 'cap') {
    cap(1.75, -0.55, 0.25); add('head', new T.SphereGeometry(0.268, 24, 10, 0, Math.PI * 2, 0, 1.38), L.hat, [0, 1.232, -0.008], [-0.14, 0, 0], [1.02, 0.95, 1.01]);
    add('head', new T.CylinderGeometry(0.17, 0.17, 0.018, 20, 1, false, -Math.PI / 2, Math.PI), new T.Color(L.hat).multiplyScalar(0.85), [0, 1.312, 0.195], [0.16, 0, 0], [1.06, 1, 0.98]); add('head', ball(0.024, 8, 6), '#ffffff', [0, 1.488, -0.045]);
    if (L.apron) add('head', ball(0.05, 12, 8), '#fff6b8', [0, 1.392, 0.226], [-0.4, 0, 0.3], [1.25, 0.85, 0.3]);
  }
  if (L.hair === 'sunhat') {
    cap(1.8, -0.55, 0.26); add('head', ball(0.2, 14, 10), hc, [0, 1.06, -0.1], [0, 0, 0], [1.08, 1.05, 0.75]);
    add('head', lathe([[0.001, 0.18], [0.12, 0.17], [0.2, 0.1], [0.235, 0], [0.4, -0.05], [0.405, -0.035], [0.24, 0.02]], 26), L.hat, [0, 1.335, -0.02], [-0.16, 0, 0]);
    add('head', lathe([[0.226, 0.045], [0.244, 0], [0.252, 0.004], [0.232, 0.05]], 24), '#ff6f7d', [0, 1.337, -0.02], [-0.16, 0, 0]);
  }
  if (L.hair === 'scarf') { cap(1.95, -0.72, 0.268); add('head', ball(0.2, 18, 12), hc, [0, 1.06, -0.045], [0, 0, 0], [1.12, 0.92, 1]); add('chest', lathe([[0.1, 0.99], [0.15, 0.95], [0.185, 0.87], [0.16, 0.87]], 20), hc, [0, 0, 0], [0, 0, 0], [1.1, 1, 0.95]); }

  /* אביזרים */
  if (L.phones) { const r = L.hair === 'afro' ? 0.37 : 0.28; add('head', new T.TorusGeometry(r, 0.016, 6, 24, Math.PI), L.phones, [0, 1.2, 0]); for (const x of [1, -1]) add('head', rod(0.062, 0.062, 0.06, 14), L.phones, [0.275 * x, 1.18, 0.005], [0, 0, Math.PI / 2]); }
  if (L.tie) { add('chest', box(0.045, 0.035, 0.02, 0.008), L.tie, [0, 0.925, 0.115]); add('chest', box(0.05, 0.22, 0.014, 0.006), L.tie, [0, 0.8, 0.138], [-0.1, 0, 0]); }
  if (L.pack) { add('chest', box(0.25, 0.29, 0.13, 0.05), L.pack, [0, 0.77, -0.185]); add('chest', box(0.17, 0.11, 0.05, 0.02), new T.Color(L.pack).multiplyScalar(0.8), [0, 0.71, -0.25]); for (const x of [1, -1]) add('chest', box(0.034, 0.24, 0.016, 0.006), L.pack, [0.095 * x, 0.82, 0.132], [-0.12, 0, 0]); }
  if (L.bag) { add('chest', new T.TorusGeometry(0.2, 0.011, 6, 28), L.bag, [0.02, 0.75, 0], [0, 0.12, 0.62], [0.62, 1.12, 0.8]); add('hips', box(0.09, 0.15, 0.17, 0.03), L.bag, [0.215, 0.53, -0.02], [0, 0, 0.12]); }

  /* כוס לימונדה ביד, מוסתרת עד שמקבלים אותה */
  const cx = -0.135, cz = 0.03;
  add('cup', lathe([[0.001, 0], [0.04, 0], [0.05, 0.1], [0.001, 0.1]], 14), '#ffd02e', [cx, 0.45, cz]); add('cup', lathe([[0.05, 0.1], [0.056, 0.145], [0.05, 0.145], [0.046, 0.1]], 14), '#eefaff', [cx, 0.45, cz]); add('cup', rod(0.008, 0.008, 0.2, 6), '#f0564a', [cx, 0.6, cz], [0.2, 0, 0]);

  return mergeGeometries(P.map(q => {
    const g = prepare(q), p = g.attributes.position, si = new Uint16Array(p.count * 4), sw = new Float32Array(p.count * 4), v = new T.Vector3();
    for (let i = 0; i < p.count; i++) (typeof q.b === 'function' ? q.b(v.fromBufferAttribute(p, i)) : [[q.b, 1]]).forEach(([n, k], j) => { si[i * 4 + j] = ID[n]; sw[i * 4 + j] = k; });
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    return g;
  }));
}

const cache = new Map(), Y = new T.Vector3(0, -1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), e1 = new T.Euler();
const JOINTS = ['hips', 'chest', 'head', 'armL', 'foreL', 'armR', 'foreR'];

// person: מזיזים את root, והצעדים נגזרים מהמרחק. הפעולות: reach, hold, drink, mood, look, talk, jump, shake
export function person(seed) {
  const L = CAST[seed] || LOOKS[seed % LOOKS.length];
  if (!cache.has(L)) cache.set(L, build(L));
  const B = {}, bones = BONES.map(([n, up, x, y, z]) => { const b = B[n] = new T.Bone(), p = BONES[ID[up]]; b.position.set(x - (p ? p[2] : 0), y - (p ? p[3] : 0), z - (p ? p[4] : 0)); if (up) B[up].add(b); return b; });
  const body = new T.SkinnedMesh(cache.get(L), skinMat), root = new T.Group();
  body.add(bones[0]); body.bind(new T.Skeleton(bones)); body.castShadow = body.receiveShadow = true; body.frustumCulled = false;
  root.add(body); root.scale.setScalar(L.h); root.position.y = 0;

  const s = { root, h: L.h, hold: false, drink: false, reach: null, grab: null, look: null, mood: 'happy', talk: 0, ground: 0 };
  const cur = Object.fromEntries(JOINTS.map(j => [j, [0, 0, 0]])), last = new T.Vector3(NaN);
  let ph = Math.random() * 6, walk = 0, t = Math.random() * 9, blink = 2, jump = 0, jumps = 0, shake = 0, cheer = 0, cup = 0.001, ikR = 0, ikL = 0, mouth = [1, 0, 0], lastYaw = 0;
  s.jump = n => { jumps = n; jump = 0; cheer = n * 0.5 + 0.2; };
  s.shake = () => { shake = 0.9; };
  s.hand = out => B.cup.getWorldPosition(out);

  // שתי עצמות אל מטרה: כתף ומרפק. at נתון במערכת הצירים של החזה
  function reach(side, at, k) {
    const a = B['arm' + side], f = B['fore' + side];
    v1.copy(at).sub(a.position); const len = clamp(v1.length(), 0.06, UPPER + LOWER - 0.002); v1.normalize();
    const cos = clamp((UPPER * UPPER + len * len - LOWER * LOWER) / (2 * UPPER * len), -1, 1);
    v2.set(side === 'L' ? 0.7 : -0.7, -1, -0.35).addScaledVector(v1, -v2.dot(v1)).normalize();
    v3.copy(v1).multiplyScalar(cos).addScaledVector(v2, Math.sqrt(1 - cos * cos)).normalize();
    q1.setFromUnitVectors(Y, v3);
    v2.copy(v1).multiplyScalar(len).addScaledVector(v3, -UPPER).normalize();
    q2.setFromUnitVectors(Y, v2).premultiply(q3.copy(q1).invert());
    a.quaternion.slerp(q1, k); f.quaternion.slerp(q2, k);
  }

  s.tick = dt => {
    if (!dt) return;
    t += dt;
    const p = root.position, d = isNaN(last.x) ? 0 : Math.hypot(p.x - last.x, p.z - last.z), v = d / dt / L.h;
    last.copy(p); walk = damp(walk, clamp(v / 0.9), 10, dt); ph += d / (0.98 * L.h) * Math.PI * 2;
    const S = Math.sin(ph), Co = Math.cos(ph), w = walk, br = Math.sin(t * 2.1), sway = Math.sin(t * 0.9) * (1 - w);
    const sad = s.mood === 'bad', turn = clamp((root.rotation.y - lastYaw) / dt * 0.05, -0.15, 0.15); lastYaw = root.rotation.y;

    // קפיצה עם כיווץ ומתיחה
    let hop = 0, sq = 0;
    if (jumps > 0) { jump += dt / 0.46; if (jump >= 1) { jump -= 1; jumps--; } if (jumps > 0) { hop = Math.max(0, Math.sin((jump - 0.18) / 0.82 * Math.PI)) * 0.2; sq = jump < 0.18 ? Math.sin(jump / 0.18 * Math.PI) : -0.35 * hop / 0.2; } }
    cheer = Math.max(0, cheer - dt); shake = Math.max(0, shake - dt);
    body.scale.set(1 + sq * 0.09, 1 - sq * 0.13, 1 + sq * 0.09);
    p.y = s.ground + hop * L.h;
    B.hips.position.y = 0.5 + Math.abs(Co) * 0.03 * w - 0.012 * w + br * 0.002;
    B.hips.position.x = sway * 0.014 + Co * 0.012 * w;

    const pose = {
      hips: [0.05 * w, S * 0.13 * w, -sway * 0.03 + turn], chest: [0.05 * w + br * 0.012 + (sad ? 0.12 : 0) + (s.drink ? 0.05 : 0), -S * 0.24 * w, sway * 0.05],
      head: [(sad ? 0.1 : -0.02) + (s.drink ? 0.1 : 0) - 0.05 * w + (s.talk > 0 ? Math.sin(t * 9) * 0.045 : 0), S * 0.1 * w, Math.sin(t * 0.7) * 0.04],
      armL: [S * 0.62 * w + br * 0.03, 0, 0.1 + 0.04 * w], foreL: [-0.18 - 0.5 * w - Math.max(0, -S) * 0.3 * w, 0, 0],
      armR: [-S * 0.62 * w + br * 0.03, 0, -0.1 - 0.04 * w], foreR: [-0.18 - 0.5 * w - Math.max(0, S) * 0.3 * w, 0, 0]
    };
    if (cheer > 0) { pose.armL = [-0.3, 0, 2.65 + Math.sin(t * 16) * 0.16]; pose.foreL = [-0.35, 0, 0]; if (!s.hold) { pose.armR = [-0.3, 0, -2.65 - Math.sin(t * 16) * 0.16]; pose.foreR = [-0.35, 0, 0]; } }
    if (s.talk > 0) { s.talk -= dt; pose.armL = [-0.75 + Math.sin(t * 6) * 0.14, 0, 0.3]; pose.foreL = [-1.15 + Math.sin(t * 6 + 1) * 0.2, 0, 0]; }
    // הראש מסתכל על מה שמעניין
    if (s.look) {
      const a = Math.atan2(s.look.x - p.x, s.look.z - p.z) - root.rotation.y, yaw = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(yaw) < 2.3) { pose.head[1] += clamp(yaw, -1, 1); pose.head[0] += clamp((p.y + 1.2 * L.h - s.look.y) * 0.45, -0.3, 0.4); pose.chest[1] += clamp(yaw, -1, 1) * 0.18; }
    }
    if (shake > 0) pose.head[1] += Math.sin(shake * 21) * 0.42 * Math.min(1, shake * 3);
    const k = 1 - Math.exp(-13 * dt);
    for (const j of JOINTS) { const c = cur[j], g = pose[j]; for (let i = 0; i < 3; i++) c[i] += (g[i] - c[i]) * k; B[j].quaternion.setFromEuler(e1.set(c[0], c[1], c[2])); }

    // רגליים: ירך, ברך וכף רגל. הברך מתכופפת כשהרגל בדרך קדימה
    for (const [side, q] of [['L', 0], ['R', Math.PI]]) {
      const a = Math.sin(ph + q), c = Math.cos(ph + q), thigh = -a * 0.56 * w, knee = (0.1 + Math.max(0, c) * 0.95) * w;
      B['leg' + side].rotation.set(thigh - knee * 0.12 - sq * 0.4, 0, (side === 'L' ? 1 : -1) * 0.03); B['shin' + side].rotation.x = knee + Math.max(0, sq) * 0.8 + (hop > 0 ? 0.5 * hop / 0.2 : 0);
      B['foot' + side].rotation.x = -(thigh + knee) * 0.72 + (hop > 0 ? 0.5 : 0);
    }
    B.tail.rotation.set(Math.sin(ph * 2) * 0.13 * w - hop * 2, 0, Math.sin(ph) * 0.24 * w + Math.sin(t * 1.3) * 0.04);

    // ידיים אל מטרה: לקחת, להחזיק, לשתות
    root.updateWorldMatrix(true, false); B.chest.updateWorldMatrix(true, false);
    const want = s.reach || s.hold;
    ikR = damp(ikR, want ? 1 : 0, 10, dt); ikL = damp(ikL, s.grab ? 1 : 0, 10, dt);
    s.goal ||= new T.Vector3(-0.19, -0.1, 0.1); const goal = v1.clone();
    if (s.reach) B.chest.worldToLocal(goal.copy(s.reach)); else if (s.drink) goal.set(-0.1, 0.27, 0.25); else goal.set(-0.17, 0.1, 0.25 + S * 0.02 * w);
    if (want) s.goal.lerp(goal, 1 - Math.exp(-12 * dt));
    if (ikR > 0.01) reach('R', s.goal, ikR);
    if (s.grab) { s.goalL ||= new T.Vector3(); s.goalL.copy(B.chest.worldToLocal(goal.copy(s.grab))); }
    if (ikL > 0.01) reach('L', s.goalL, ikL);
    cup = damp(cup, s.hold ? 1 : 0.0001, 24, dt); B.cup.scale.setScalar(Math.max(0.0001, cup));
    if (cup > 0.01) { B.foreR.updateWorldMatrix(true, false); B.foreR.getWorldQuaternion(q1).invert(); root.getWorldQuaternion(q2); B.cup.quaternion.copy(q1.multiply(q2)); if (s.drink) B.cup.quaternion.multiply(q3.setFromEuler(e1.set(-0.12, 0, 0.3))); }

    // פנים
    blink -= dt; if (blink < 0) blink = 1.8 + Math.random() * 3.2;
    const happyEyes = cheer > 0 ? 0.35 : 1, squint = sad ? 0.55 : 1;
    B.eyes.scale.y = blink < 0.13 ? 0.12 : damp(B.eyes.scale.y, Math.min(happyEyes, squint), 16, dt);
    const m = cheer > 0 || (s.talk > 0 && Math.sin(t * 17) > -0.2) ? 2 : s.drink ? 3 : sad ? 1 : 0;
    ['smile', 'frown', 'open'].forEach((n, i) => { mouth[i] = damp(mouth[i], m === i ? 1 : 0, 20, dt); const z = Math.max(0.001, mouth[i]); B[n].scale.set(z, m === 2 && !cheer ? z * 0.75 : z, z); });
    if (m === 3) B.open.scale.setScalar(0.42);
    const up = cheer > 0 ? 0.022 : sad ? -0.012 : Math.sin(t * 0.8) > 0.93 ? 0.014 : 0;
    B.browL.position.y = damp(B.browL.position.y, 0.322 + up, 12, dt); B.browR.position.y = B.browL.position.y;
    B.browL.rotation.z = damp(B.browL.rotation.z, sad ? -0.42 : 0, 12, dt); B.browR.rotation.z = -B.browL.rotation.z;
  };
  s.dispose = () => body.skeleton.dispose();
  return s;
}
