/*
 * העולם בתלת־ממד. המשחק מדבר איתו רק דרך הפונקציות שמוחזרות כאן:
 * view (מצלמה ושעה), gear (מה קנו), place (איפה הדוכן עומד), size (כמה הוא גדול), weather, stand (סמלים על הלוח), level (כמה נשאר בקנקן), speed, walker ו-clear.
 * walker מחזיר { el, at(x), serve(), pay(n), drink(mood), react(mood), bubble(html, tone), remove() }
 */
import * as T from 'three';
import { el } from '../ui/dom.js';
import { ambience, clink, mood as moodSound, pour, sip } from '../audio.js';
import { clock, clamp, mix, smooth, rng } from './kit.js';
import { street, air, skyDome, sky, panes, puff } from './street.js';
import { park, beach, mall } from './places.js';
import { carmel } from './haifa.js';
import { gate, reef, boulevard } from './cities.js';
import { grove } from './grove.js';
import { fest } from './fest.js';
import { factory } from './factory.js';
import { park as lemonPark } from './park.js';
import { stand as makeStand, cup, CASH, SPOTS } from './stand.js';
import { person, deal } from './people.js';
import { gear as makeGear, JUICER, SPEAKER } from './gear.js';
import { weather as makeWeather, umbrella } from './weather.js';

// מה חייב להיכנס לתמונה: מרכז, חצי רוחב, חצי גובה, זווית מהצד וזווית מלמעלה
const VIEWS = {
  home: { c: [0, 1.32, 0], w: 1.75, h: 1.62, az: -0.2, el: 0.13, hour: 'day' },
  morning: { c: [-0.1, 1.2, 0], w: 1.7, h: 1.22, az: -0.34, el: 0.12, hour: 'morning' },
  day: { c: [0.3, 1.12, 0], w: 1.95, h: 1.4, az: -0.16, el: 0.17, hour: 'day' },
  evening: { c: [0, 1.25, 0], w: 1.8, h: 1.3, az: 0.24, el: 0.1, hour: 'evening' },
  kid: { c: [0.52, 1.08, 0], w: 1.12, h: 1.0, az: -0.12, el: 0.12, hour: 'day' },
  grove: { c: [0.2, 1.05, -1.6], w: 2.3, h: 1.6, az: -0.1, el: 0.2, hour: 'day' },
  fest: { c: [0, 1.5, -0.4], w: 2.25, h: 1.65, az: -0.16, el: 0.1, hour: 'day' },
  factory: { c: [0, 1.6, -0.6], w: 2.35, h: 1.75, az: -0.14, el: 0.13, hour: 'day' },
  lemonpark: { c: [0, 1.65, -0.8], w: 2.45, h: 1.8, az: -0.1, el: 0.13, hour: 'day' },
  party: { c: [0.12, 1.42, 0], w: 1.62, h: 1.62, az: -0.14, el: 0.1, hour: 'day' }        // מוד צעירים אחרי הקישוט הראשון
};
const HOURS = {
  morning: { sun: [-7, 5, 7.5], color: '#ffe0b0', power: 3.1, top: '#5fb4ea', low: '#ffe9cf', fill: 0.62, glow: '#ffcf8a', lamp: 0 },
  day: { sun: [-4.6, 6.6, 8], color: '#fff0d2', power: 3.4, top: '#3d9fe6', low: '#d3eefb', fill: 0.68, glow: '#fff0c0', lamp: 0 },
  evening: { sun: [6.5, 3.4, 5], color: '#ff9f5e', power: 3, top: '#6a68b8', low: '#ffc08a', fill: 0.5, glow: '#ff9a50', lamp: 1.7 }
};
// בקניון אין שעה ואין מזג אוויר
const INDOOR = { sun: [-3, 9, 6.5], color: '#fff3e0', power: 2.3, top: '#ffffff', low: '#f4e6d2', fill: 0.68, glow: '#000000', lamp: 0.35 };
const BUILD = { home: street, park, beach, mall, carmel, gate, reef, boulevard, grove, fest, factory, lemonpark: lemonPark };
// האור של ימים מעוננים, חמים וגשומים
const SKY = { sun: { power: 1, tint: null, k: 0 }, heat: { power: 1.12, tint: '#ffd08a', k: 0.38 }, cloud: { power: 0.5, tint: '#c3d0d8', k: 0.62 }, rain: { power: 0.28, tint: '#8fa0ad', k: 0.8 } };

const PLACES = [{ x: 1.16, z: 0.06, yaw: -0.98 }, { x: 0.86, z: 0.98, yaw: -2.35 }, { x: -0.3, z: 1.0, yaw: -2.9 }];
const STAND_X = -0.3;

export function createWorld(root) {
  const canvasBox = el('w-view'), people = el('w-people');
  root.append(canvasBox, people);
  const gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1.02; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false;
  canvasBox.append(gl.domElement);

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(27, 1, 0.5, 120), dome = skyDome();
  scene.fog = new T.Fog('#fff', 16, 62);
  const sun = new T.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = 3.2;
  Object.assign(sun.shadow.camera, { left: -5.5, right: 5.5, top: 5, bottom: -4.5, near: 1, far: 30 });
  sun.target.position.set(0.3, 0.4, -1.2);
  const hemi = new T.HemisphereLight('#fff', '#a8a070', 1);
  // אור מילוי רך מכיוון המצלמה, כדי שפנים לא יהיו חשוכות
  const fill = new T.DirectionalLight('#ffe9d2', 0.9); fill.position.set(1.5, 2, 9);
  scene.add(dome, sun, sun.target, hemi, fill);

  const sets = { home: street() }, open = air(), shop = makeStand(), seller = person('vendor');
  shop.root.position.x = STAND_X; scene.add(sets.home.root, open.root, shop.root);
  const gear = makeGear(), air2 = makeWeather(), crew = []; shop.root.add(gear.root); scene.add(air2.root);
  let here = 'home', want = 'home', town = sets.home;
  seller.root.position.set(0.14, 0.13, -0.6); seller.ground = 0.13; scene.add(seller.root);

  /* ---------- אור לפי שעה ומזג אוויר ---------- */
  let hour = 'day', weather = 'sun', view = VIEWS.home;
  const lit = { sun: new T.Vector3(...HOURS.day.sun), color: new T.Color(HOURS.day.color), top: new T.Color(HOURS.day.top), low: new T.Color(HOURS.day.low), glow: new T.Color(HOURS.day.glow), power: 3.4, fill: 0.7, lamp: 0 }, c1 = new T.Color(), c2 = new T.Color(), v = new T.Vector3(), v2 = new T.Vector3();
  function light(dt) {
    const H = town.indoor ? INDOOR : HOURS[hour], W = SKY[town.indoor ? 'sun' : weather], k = 1 - Math.exp(-2.2 * dt), tint = (c, a) => { c1.set(c); if (W.tint) c1.lerp(c2.set(W.tint), W.k * a); return c1; };
    lit.sun.lerp(v.set(...H.sun), k); lit.color.lerp(tint(H.color, 0.5), k); lit.top.lerp(tint(H.top, 0.8), k); lit.low.lerp(tint(H.low, 1), k); lit.glow.lerp(c1.set(H.glow).multiplyScalar(W.power > 0.9 ? 1 : 0.1), k);
    lit.power = mix(lit.power, H.power * W.power, k); lit.fill = mix(lit.fill, H.fill * (0.75 + 0.25 * W.power), k); lit.lamp = mix(lit.lamp, H.lamp, k);
    sun.position.copy(lit.sun).add(sun.target.position); sun.color.copy(lit.color); sun.intensity = lit.power;
    hemi.color.copy(lit.top).lerp(c1.set('#fff'), 0.55); hemi.intensity = lit.fill * 1.5; fill.intensity = lit.fill * 1.7; scene.environmentIntensity = lit.fill * 0.75;
    sky.top.value.copy(lit.top); sky.low.value.copy(lit.low); sky.sun.value.copy(lit.sun); sky.glow.value.copy(lit.glow); scene.fog.color.copy(lit.low);
    panes.emissiveIntensity = lit.lamp; puff.color.copy(c1.set('#fff')).lerp(lit.low, 0.35); puff.emissive.copy(lit.low);
  }
  light(9);
  // השתקפויות בזכוכית ואור סביבה: צילום אחד של השמיים
  { const s = new T.Scene(), g = new T.Mesh(new T.CircleGeometry(70, 24), new T.MeshBasicMaterial({ color: '#b7b283' })); g.rotation.x = -Math.PI / 2; g.position.y = -2; s.add(skyDome(), g); const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(s, 0.03).texture; p.dispose(); }

  /* ---------- מעבר בין מקומות: כל מקום נבנה פעם אחת, כשמגיעים אליו ---------- */
  let project = [0, 0];                                  // שלב הבנייה של הפרויקט, וכמה הפרדס מלא
  function swap() {
    if (here === want) return;
    town.root.visible = false; here = want;
    if (!sets[here]) { sets[here] = BUILD[here](); scene.add(sets[here].root); }
    town = sets[here]; town.root.visible = true; open.root.visible = !town.indoor; light(9);
    if (town.show) town.show(...project); for (const e of [shop.root, seller.root, ...crew.map(h => h.m.root)]) e.visible = !town.solo;
  }

  /* ---------- חלקיקים: מטבעות, לבבות וניצוצות ---------- */
  const heart = new T.Shape(); heart.moveTo(0, -0.05); heart.bezierCurveTo(-0.09, 0.01, -0.055, 0.075, 0, 0.035); heart.bezierCurveTo(0.055, 0.075, 0.09, 0.01, 0, -0.05);
  const star = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.022 : 0.052, a = i * Math.PI / 5; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const flat = (shape, color) => pool(new T.ShapeGeometry(shape, 5), new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false }), 30, true);
  const coinGeo = new T.CylinderGeometry(0.048, 0.048, 0.013, 18); coinGeo.rotateX(Math.PI / 2);
  const coins = pool(coinGeo, new T.MeshStandardMaterial({ color: '#ffc62e', metalness: 0.75, roughness: 0.24, emissive: '#a86400', emissiveIntensity: 0.35 }), 24, false);
  const hearts = flat(heart, '#ff5b78'), stars = flat(star, '#ffcf33'), drops = flat(new T.Shape().moveTo(0, 0.05).quadraticCurveTo(0.045, -0.02, 0, -0.035).quadraticCurveTo(-0.045, -0.02, 0, 0.05), '#6fc0f0');
  const note = new T.Shape(); note.absellipse(-0.012, -0.045, 0.026, 0.019, 0, Math.PI * 2, false, 0.4); const stem = new T.Shape().moveTo(0.006, -0.045).lineTo(0.016, -0.045).lineTo(0.016, 0.045).quadraticCurveTo(0.04, 0.035, 0.044, 0.005).quadraticCurveTo(0.03, 0.022, 0.006, 0.022);
  const notes = flat([note, stem], '#ff5b78');
  const pools = [coins, hearts, stars, drops, notes];
  function pool(geo, mat, max, face) {
    const m = new T.InstancedMesh(geo, mat, max), list = [], d = new T.Object3D(); m.frustumCulled = false; m.count = 0; m.castShadow = !face; scene.add(m);
    return {
      list,
      add(o) { if (list.length < max) list.push({ age: 0, wait: 0, spin: 0, size: 1, ...o }); else if (o.done) o.done(); },
      tick(dt) {
        for (let i = list.length - 1; i >= 0; i--) { const o = list[i]; if (o.wait > 0) { o.wait -= dt; continue; } o.age += dt; if (o.age >= o.life) { list.splice(i, 1); if (o.done) o.done(); } }
        let n = 0;
        for (const o of list) {
          if (o.wait > 0) continue;
          const u = clamp(o.age / o.life);
          if (o.to) { d.position.lerpVectors(o.from, o.to, u); d.position.y += Math.sin(u * Math.PI) * o.high; } else d.position.copy(o.from).addScaledVector(o.vel, o.age).y -= (o.fall || 0) * o.age * o.age;
          if (face) { d.quaternion.copy(cam.quaternion); d.rotateZ(Math.sin(o.age * 5 + o.spin) * 0.35); } else d.rotation.set(o.age * 9, o.age * 13 + o.spin, 0);
          d.scale.setScalar(o.size * (face ? smooth(0, 0.15, u) * (1 - smooth(0.7, 1, u)) : 1)); d.updateMatrix(); m.setMatrixAt(n++, d.matrix);
        }
        m.count = n; m.instanceMatrix.needsUpdate = true;
      }
    };
  }
  const burst = (p, at, n, up = 0.7, size = 1.2, fall = 0.25) => { for (let i = 0; i < n; i++) p.add({ from: at.clone(), vel: v.set((Math.random() - 0.5) * 1.1, up * (0.6 + Math.random() * 0.7), Math.random() * 0.5).clone(), life: 0.9 + Math.random() * 0.5, fall, spin: Math.random() * 6, size: size * (0.7 + Math.random() * 0.6), wait: i * 0.04 }); };

  /* ---------- תזמון לפי שעון העולם, כדי ש-×2 יאיץ הכול ---------- */
  const jobs = [];
  const after = (t, f, who) => jobs.push({ t, f, who });
  const flying = [];                                    // כוסות בדרך מהדלפק ליד
  let speed = 1;

  /* ---------- עובדים: סוחטים, מסדרים לימונים ומציצים בלקוחות ---------- */
  const HANDS = [new T.Vector3(STAND_X + JUICER.x, JUICER.y + 0.05, JUICER.z), new T.Vector3(STAND_X - 0.76, 1.12, -0.05)];
  function hire(n) {
    while (crew.length > n) { const h = crew.pop(); scene.remove(h.m.root); h.m.dispose(); }
    while (crew.length < n) { const i = crew.length, m = person('helper' + i); m.root.position.set(STAND_X - 0.1 - i * 0.53, 0.13, -0.6); m.ground = 0.13; m.root.children[0].castShadow = false; m.root.visible = !town.solo; scene.add(m.root); crew.push({ m, i, t: i * 1.7, to: new T.Vector3() }); }
  }
  function work(h, dt) {
    h.t += dt; const busy = h.t % 5 < 3.4, a = [...active][h.i % Math.max(1, active.size)];
    h.m.reach = busy ? h.to.copy(HANDS[h.i]).add(v.set(Math.sin(h.t * 6) * 0.04 - 0.05, Math.abs(Math.sin(h.t * 6)) * 0.05, 0)) : null;
    h.m.look = busy ? HANDS[h.i] : a ? (h.see ||= new T.Vector3()).copy(a.m.root.position).setY(1.1) : cam.position; h.m.tick(dt);
  }
  let beat = 0, sweat = 0;

  /* ---------- לקוח ---------- */
  const active = new Set(), umbrellaMat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.7 });
  function walker(first) {
    const seed = deal(), m = person(seed), taken = [...active].map(w => w.slot), free = [0, 1, 2].find(i => !taken.includes(i)), slot = first ? 0 : free ?? seed % 3, S = PLACES[slot], R = rng(seed * 31 + 5);
    const crowd = free === undefined && !first ? 0.35 : 0, from = new T.Vector3(3.9, 0, 1.35 + R() * 0.5), stop = new T.Vector3(S.x + crowd, 0, S.z + crowd), to = new T.Vector3(-3.9, 0, 1.75 + R() * 0.45);
    const c1 = new T.Vector3(stop.x + 0.9, 0, Math.max(1.1, S.z + 0.2)), c2 = new T.Vector3(stop.x + 0.15, 0, 2.05);
    const e = el('w-man', '<span class="w-bubble" hidden></span>', 'button'), b = e.firstChild; e.type = 'button'; e.setAttribute('aria-label', 'לקוח'); people.append(e);
    scene.add(m.root);
    const wet = weather === 'rain' && !town.indoor && new T.Mesh(umbrella(seed), umbrellaMat), grip2 = new T.Vector3();
    if (wet) { wet.castShadow = true; wet.position.set(0.2, 0.78, 0.13); wet.rotation.set(-0.06, 0, 0.12); m.root.add(wet); m.grab = grip2; }
    let yaw = null, goal = 0, stopped = false, half = 0, tall = 0;
    const curve = (a, c, z, u, out) => out.set(0, 0, 0).addScaledVector(a, (1 - u) ** 2).addScaledVector(c, 2 * u * (1 - u)).addScaledVector(z, u * u);
    const eye = new T.Vector3(), spot = new T.Vector3().copy(SPOTS[slot]).add(shop.root.position), hand = new T.Vector3();
    const w = {
      m, slot, el: e,
      // 0 נכנס, 0.5 ליד הדוכן, 1 יצא
      at(x) {
        const g = m.root.position;
        stopped = Math.abs(x - 0.5) < 0.001;
        if (x <= 0.5) { const u = x * 2, s = u * (1.45 - 0.45 * u); curve(from, c1, stop, s, g); curve(from, c1, stop, Math.min(1, s + 0.02), v); } else { const u = x * 2 - 1, s = u * (0.55 + 0.45 * u); curve(stop, c2, to, s, g); curve(stop, c2, to, Math.min(1, s + 0.02), v); m.drink = false; }
        goal = stopped ? S.yaw : Math.atan2(v.x - g.x, v.z - g.z);
        if (yaw === null) { yaw = goal; m.root.rotation.y = yaw; }
        m.look = stopped || (x < 0.5 && x > 0.2) ? eye.set(-0.2, 1.2, 0.5) : null;
      },
      order() { m.talk = 1; },
      serve() {
        return new Promise(done => {
          const hold = () => {
            m.reach = spot.clone().add(v.set(0.1, 0.07, 0.03));
            const f = shop.cups[slot]; f.visible = false; const c = cup(); scene.add(c);
            flying.push({ c, from: spot.clone(), t: 0, m, end() { m.hold = true; m.reach = null; done(); } });
          };
          if (active.has(w) && !shop.busy()) { seller.look = spot; shop.pour(slot, hold); after(0.28, pour, w); } else { shop.ready(slot); after(0.35, hold, w); }
          after(0.45, () => { m.reach = spot.clone().add(v.set(0.12, 0.1, 0.03)); }, w);
        });
      },
      pay(n = 3) {
        m.hand(hand); const box = CASH.clone().add(shop.root.position);
        for (let i = 0; i < n; i++) coins.add({ from: hand.clone(), to: box, high: 0.5, life: 0.5, wait: i * 0.11, spin: i, size: 1.15, done() { shop.ring(); burst(stars, box, 2, 0.5, 0.8); } });
      },
      drink(mood = 'ok') {
        m.drink = true; turn = cam.position; sip();
        after(0.95, () => { m.drink = false; feel(mood); }, w);
      },
      react(mood) { turn = cam.position; feel(mood); },
      bubble(html, tone = '') { const was = b.innerHTML; b.hidden = !html; b.innerHTML = html || ''; b.dataset.tone = tone; half = html ? b.offsetWidth / 2 : 0; tall = b.offsetHeight; if (html && html !== was) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } },
      tick(dt) {
        let g = goal;
        if (turn && stopped) { g = Math.atan2(turn.x - m.root.position.x, turn.z - m.root.position.z); g = S.yaw + Math.atan2(Math.sin(g - S.yaw), Math.cos(g - S.yaw)) * 0.82; m.look = turn; }
        yaw += Math.atan2(Math.sin(g - yaw), Math.cos(g - yaw)) * (1 - Math.exp(-8 * dt)); m.root.rotation.y = yaw;
        if (wet) m.root.localToWorld(grip2.set(0.2, 0.8, 0.13));
        m.tick(dt);
      },
      label(W, H, placed) {
        eye2.copy(m.root.position).y += (wet ? 1.88 : 1.62) * m.h; eye2.project(cam); const x = (eye2.x + 1) / 2 * W, y = (1 - eye2.y) / 2 * H;
        let up = 0;
        if (half) {                                       // בועה שעולה על אחרת מטפסת מעליה
          const mid = clamp(x, half + 8, W - half - 8), hit = () => placed.find(o => Math.abs(o.x - mid) < o.half + half + 4 && Math.abs(o.y - (y - up)) < tall + 4);
          for (let o; up < 160 && (o = hit());) up = y - o.y + tall + 5;
          placed.push({ x: mid, y: y - up, half }); b.style.bottom = `calc(100% + ${6 + up}px)`;
        }
        e.style.transform = `translate(${x.toFixed(1)}px,${Math.max(half ? tall + up + 10 + pad : 0, y).toFixed(1)}px)`; e.style.height = `${pixels * 1.6 * m.h}px`;
        if (half) b.style.left = `${clamp(x, half + 8, W - half - 8) - x}px`;
        e.style.visibility = x < -40 || x > W + 40 ? 'hidden' : '';
      },
      remove() { active.delete(w); scene.remove(m.root); if (wet) wet.geometry.dispose(); m.dispose(); e.remove(); shop.cups[slot].visible = false; for (let i = jobs.length - 1; i >= 0; i--) if (jobs[i].who === w) jobs.splice(i, 1); }
    };
    let turn = null; const eye2 = new T.Vector3();
    const head = () => v2.copy(m.root.position).add(v.set(0, 1.55 * m.h, 0)).clone();
    function feel(mood) {
      moodSound(mood);
      if (mood === 'love') { m.jump(3); burst(hearts, head(), 6); burst(stars, head(), 5); seller.jump(1); }
      else if (mood === 'ok') { m.jump(1); burst(hearts, head(), 2, 0.5, 1); }
      else { m.mood = 'bad'; m.shake(); burst(drops, head(), 3, 0.35, 0.9, 0.9); }
    }
    active.add(w); w.at(0); return w;
  }

  /* ---------- מצלמה, גודל ולולאה ---------- */
  // pad: גובה הסרגל שצף מעל העולם. ממסגרים את התמונה בשטח שמתחתיו
  let size3d = 0, W = 0, H = 0, pad = 0, pixels = 100, ratio = Math.min(devicePixelRatio, 2), best = ratio, dist = 13;
  const now = { c: new T.Vector3(-0.6, 2.4, 0), az: -0.75, el: 0.3, w: 3, h: 2.7 }, quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const size = () => { W = root.clientWidth; H = root.clientHeight; if (W && H) { gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; cam.setViewOffset(W, H, 0, -pad / 2, W, H); } };
  new ResizeObserver(() => { size(); if (W && H) { aim(0); draw(); } }).observe(root);
  function aim(dt) {
    const big = town.solo ? 0 : size3d, k = quiet ? 1 : 1 - Math.exp(-1.9 * dt); now.c.lerp(v.set(view.c[0] - big * 0.1, view.c[1] + big * 0.27, view.c[2]), k);
    for (const n of ['az', 'el', 'w', 'h']) now[n] = mix(now[n], view[n] + ({ w: 0.1, h: 0.32 }[n] || 0) * big, k);
    const tan = Math.tan(cam.fov * Math.PI / 360); dist = Math.max(now.h / (tan * (1 - pad / H)), now.w / (tan * cam.aspect));
    const az = now.az + (quiet ? 0 : Math.sin(clock.value * 0.21) * 0.045), e = now.el + (quiet ? 0 : Math.sin(clock.value * 0.17) * 0.012);
    cam.position.set(now.c.x + dist * Math.sin(az) * Math.cos(e), now.c.y + dist * Math.sin(e), now.c.z + dist * Math.cos(az) * Math.cos(e)); cam.lookAt(now.c); cam.updateMatrixWorld(); dome.position.copy(cam.position);
    pixels = H / (2 * tan * dist);
  }
  let odd = false;
  function draw() {
    if (odd = !odd) gl.shadowMap.needsUpdate = true;     // הצללים מתעדכנים בכל תמונה שנייה
    gl.render(scene, cam);
    const placed = [];
    for (const w of active) w.label(W, H, placed);
  }

  // רזולוציה: יורדים מדרגה רק אם זה באמת עוזר. אם הקצב מוגבל מסיבה אחרת, חוזרים לתמונה החדה
  let frames = 0, took = 0, trial = 0, settled = false;
  function tune(ms) {
    if (settled || ms > 200) return;
    took += ms; if (++frames < 50) return;
    const avg = took / frames; frames = took = 0;
    if (trial) { if (avg > trial * 0.88) { ratio = best; settled = true; size(); return; } best = ratio; trial = 0; }
    if (avg > 21 && ratio > 1) { trial = avg; ratio = Math.max(1, ratio - 0.35); size(); }
  }

  let lastT = performance.now(), idle = 3;
  function step(dt) {
    clock.value += dt;
    for (let i = jobs.length - 1; i >= 0; i--) if ((jobs[i].t -= dt) <= 0) jobs.splice(i, 1)[0].f();
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i]; f.t += dt / 0.3; f.m.hand(v); v.y -= 0.06; f.c.position.lerpVectors(f.from, v, smooth(0, 1, f.t)); f.c.position.y += Math.sin(clamp(f.t) * Math.PI) * 0.1;
      if (f.t >= 1) { scene.remove(f.c); flying.splice(i, 1); f.end(); clink(); }
    }
    town.tick(dt); if (!town.indoor) open.tick(dt, weather === 'rain' ? 1 : weather === 'cloud' ? 0.8 : 0); air2.tick(dt, town.indoor ? null : weather); shop.tick(dt); gear.tick(); seller.reach = shop.grip() || null;
    if (!shop.busy()) { const a = [...active].find(w => Math.abs(w.m.root.position.x - PLACES[w.slot].x) < 1.4); seller.look = a ? v2.copy(a.m.root.position).setY(1.15 * a.m.h) : cam.position; }
    if (!shop.busy() && !active.size && (idle -= dt) < 0) { idle = 5 + Math.random() * 4; seller.talk = 1.4; }
    seller.tick(dt); for (const h of crew) work(h, dt); for (const w of active) w.tick(dt);
    if (gear.has('music') && !town.solo && (beat -= dt) < 0) { beat = 0.75; notes.add({ from: v.copy(SPEAKER).add(shop.root.position).clone(), vel: v2.set((Math.random() - 0.3) * 0.25, 0.42, 0.1).clone(), life: 2, spin: Math.random() * 6, size: 1.7 }); }
    if (weather === 'heat' && !town.indoor && active.size && (sweat -= dt) < 0) { sweat = 0.9; const w = [...active][Math.random() * active.size | 0]; burst(drops, v2.copy(w.m.root.position).setY(1.42 * w.m.h).clone(), 2, 0.4, 0.8, 0.9); }
    for (const p of pools) p.tick(dt);
  }
  // tune לפני הציור: שינוי רזולוציה מוחק את התמונה
  function frame(t) {
    const ms = t - lastT; lastT = t;
    if (W && H) { const dt = Math.min(0.05, ms / 1000), n = Math.max(1, Math.round(speed)); for (let i = 0; i < n; i++) step(dt * speed / n); tune(ms); light(dt); aim(dt); draw(); }
    requestAnimationFrame(frame);
  }
  size(); gl.compile(scene, cam); requestAnimationFrame(frame);
  if (import.meta.env.DEV) window.WORLD = { gl, scene, cam, now, VIEWS, step, aim, light, draw, active, get ratio() { return ratio; } };

  return {
    view(name) { view = VIEWS[name]; hour = view.hour; ambience({ night: hour === 'evening', kid: name === 'kid' || name === 'party' }); pad = name === 'home' ? 0 : 58; size(); },
    place(id) {
      if (id === want) return; want = id; ambience({ place: id });
      canvasBox.style.opacity = 0; setTimeout(() => { swap(); canvasBox.style.opacity = 1; }, 200);
    },
    gear(map) {
      for (const at of gear.set(map)) burst(stars, new T.Vector3(...at).add(shop.root.position), 8, 0.8, 1.5);
      ambience({ radio: !!map.music }); hire(map.helper || 0); shop.pots[1].visible = !map.cooler && !map.umbrella;
    },
    project(id, ...state) { project = state; if (here === id) town.show(...state); },
    size(n) { size3d = n; shop.size(n); },
    weather(name) { weather = name; ambience({ sky: name }); root.dataset.sky = name; },
    cheer() { if (town.cheer) town.cheer(); seller.jump(3); for (const h of crew) h.m.jump(2); const at = v2.set(STAND_X, 1.7, 0.6).clone(); burst(stars, at, 10, 1, 1.6); burst(coins, at, 8, 1.5, 1.2, 2.2); },
    stand: shop.icons, level: shop.level, speed(n) { speed = n; }, walker,
    clear() { for (const w of [...active]) w.remove(); }
  };
}
