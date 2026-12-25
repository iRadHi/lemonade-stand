// גשם, שלוליות וקרני שמש של שרב. הכול בכמה עצמים, והתנועה מחושבת בכרטיס המסך
import * as T from 'three';
import { rng, ball, rod, fuse, clock } from './kit.js';

const COLORS = ['#e2574c', '#3d9fe6', '#ffc928', '#5fae6a', '#b58ad0'];
export const umbrella = i => fuse([
  { g: rod(0.011, 0.011, 1.0, 6), c: '#5b4636', p: [0, 0.5, 0] }, { g: ball(0.026, 8, 6), c: '#5b4636', p: [0, 0, 0] }, { g: ball(0.022, 8, 6), c: '#fffaf0', p: [0, 1.03, 0] },
  ...Array.from({ length: 8 }, (_, j) => ({ g: new T.SphereGeometry(0.46, 3, 5, j / 8 * Math.PI * 2, Math.PI / 4, 0, 1.15), c: j % 2 ? '#fffaf0' : COLORS[i % COLORS.length], p: [0, 0.6, 0], s: [1, 0.9, 1] }))
]);

// מרובעים שכל אחד מהם יודע רק איפה הוא ומתי הוא מתחיל
function quads(n, place) {
  const at = [], uv = [], idx = [];
  for (let i = 0; i < n; i++) { const p = place(i); for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { at.push(...p); uv.push(u, v); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 4)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const layer = (g, vertex, fragment, add) => {
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { uT: clock, k: { value: 0 } },
    vertexShader: `uniform float uT, k; varying vec2 q; varying float a;\n${vertex}`, fragmentShader: `uniform float k; varying vec2 q; varying float a;\n${fragment}` });
  const e = new T.Mesh(g, m); e.frustumCulled = false; e.visible = false; return e;
};

export function weather() {
  const root = new T.Group(), R = rng(77);
  const spot = (x, z) => (Math.abs(x + 0.3) < 1.35 && z > -0.6 && z < 0.8 ? [x, z - 3] : [x, z]);       // לא יורד גשם בתוך הדוכן
  const seeded = (n, f) => { const g = quads(n, f), p = g.attributes.position; const pos = [], s = []; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); s.push(p.getW(i)); } g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('seed', new T.Float32BufferAttribute(s, 1)); return g; };
  const rain = layer(seeded(650, () => { const [x, z] = spot((R() - 0.5) * 11, 4.5 - R() * 11); return [x, R() * 7, z, R()]; }),
    `attribute float seed; void main(){ q = uv; float y = mod(position.y - uT * (8.5 + seed * 2.), 7.); vec3 p = vec3(position.x + y * .07 + uv.x * .007, y + uv.y * (.22 + seed * .16), position.z); a = .28 + seed * .3; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    'void main(){ gl_FragColor = vec4(.86, .94, 1., a * k * (1. - q.y * .8) * (1. - q.x * q.x)); }');
  const splash = layer(seeded(110, () => { const [x, z] = spot((R() - 0.5) * 8, 2.5 - R() * 3.6); return [x, 0.02, z, R()]; }),
    `attribute float seed; void main(){ float t = fract(uT * 1.5 + seed * 7.); q = vec2(uv.x, uv.y * 2. - 1.); a = 1. - t; float r = .02 + t * .11; vec3 p = position + vec3(q.x * r, 0., q.y * r); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    'void main(){ float d = length(q); gl_FragColor = vec4(1., 1., 1., k * a * .6 * smoothstep(.55, .8, d) * smoothstep(1., .85, d)); }');
  const beams = layer(seeded(6, i => [-5.4 + i * 1.9 + R() * 0.5, 0, -1.4 - R() * 1.6, R()]),
    `attribute float seed; void main(){ q = uv; a = .55 + .45 * sin(uT * .5 + seed * 9.); vec3 p = vec3(position.x + uv.x * (.28 + seed * .5) * (1.5 - uv.y * .6) - uv.y * 3.4, uv.y * 7., position.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    'void main(){ gl_FragColor = vec4(1., .78, .36, k * a * .13 * (1. - q.x * q.x) * smoothstep(0., .25, q.y)); }', true);
  // שלוליות: משקפות את השמיים
  const wet = new T.MeshStandardMaterial({ color: '#8fa6b5', roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0, depthWrite: false, envMapIntensity: 1.8 });
  const pools = new T.Mesh(fuse([[-1.9, 1.75, 0.55], [1.5, 1.95, 0.7], [0.25, 1.95, 0.4], [2.4, 0.3, 0.45], [-3.2, 0.9, 0.6]].flatMap(([x, z, r]) => [[0, 0, 1], [0.7, 0.1, 0.55], [-0.65, -0.08, 0.6]].map(([dx, dz, k]) => ({ g: new T.CircleGeometry(r * k, 22), c: '#fff', p: [x + dx * r, 0.012 + k * 0.001, z + dz * r], r: [-Math.PI / 2, 0, 0], s: [1, 0.42, 1] })))), wet);
  pools.visible = false; pools.receiveShadow = true; root.add(rain, splash, beams, pools);
  let wetness = 0, heat = 0;
  return { root, tick(dt, sky) {                          // sky הוא null במקום מקורה
    const s = 1 - Math.exp(-2.5 * dt); wetness += ((sky === 'rain') - wetness) * s; heat += ((sky === 'heat') - heat) * s;
    for (const [e, v] of [[rain, wetness], [splash, wetness], [beams, heat]]) { e.material.uniforms.k.value = v; e.visible = v > 0.01; }
    wet.opacity = wetness * 0.62; pools.visible = wetness > 0.01;
  } };
}
