// כל הצלילים נוצרים בקוד: אפקטים, אווירה לכל מקום ומנגינה. שום דבר לא מתנגן לפני הנגיעה הראשונה במסך
import { load, save } from './save.js';

export const soundOn = () => load('sound') !== false;
export const musicOn = () => load('music') !== false;
let ac = null, out, fx, amb, mus, hiss, beds;
const pick = a => a[Math.random() * a.length | 0];

function start() {
  ac = new AudioContext();
  out = ac.createGain(); out.gain.value = soundOn() ? 1 : 0;
  const soft = ac.createDynamicsCompressor(); soft.threshold.value = -14; out.connect(soft).connect(ac.destination);
  [fx, amb, mus] = [1, 0, 0].map(v => { const g = ac.createGain(); g.gain.value = v; g.connect(out); return g; });
  hiss = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // רעשי רקע קבועים: רוח, ים, המולה וגשם. רק העוצמה שלהם משתנה
  const bed = (type, freq, q) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(amb); s.start(0, Math.random() * 3); return g.gain; };
  beds = { wind: bed('lowpass', 420, 0.3), sea: bed('lowpass', 750, 0.2), crowd: bed('bandpass', 480, 0.9), rain: bed('highpass', 1700, 0.2) };
  setInterval(beat, 120); levels();
}
// עוצמות יחסיות. בזמן הקראה הרקע יורד כדי שישמעו את הקול
let hush = false;
function levels() { if (!ac) return; const t = ac.currentTime; amb.gain.setTargetAtTime(hush ? 0.35 : 1, t, 0.15); mus.gain.setTargetAtTime(musicOn() ? (hush ? 0.15 : scene.kid ? 0.5 : 0.9) : 0, t, 0.2); out.gain.setTargetAtTime(soundOn() ? 1 : 0, t, 0.05); }
export function duck(on) { hush = on; levels(); }
export function setSound(on) { save('sound', on); levels(); }
export function setMusic(on) { save('music', on); levels(); }
addEventListener('pointerdown', () => { try { if (!ac) start(); else if (ac.state !== 'running') ac.resume(); } catch { /* בלי צליל */ } }, true);
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

/* ---------- אבני בניין ---------- */
function tone(freq, at, len, { type = 'sine', vol = 0.15, to = 0, bus = fx, soft = 0.004 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.02);
}
function puff(freq, at, len, { vol = 0.1, to = freq, q = 1, type = 'bandpass', bus = fx } = {}) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at;
  s.buffer = hiss; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.06, len / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 2); s.stop(t + len + 0.02);
}
const fxOf = f => (...a) => { if (ac && ac.state === 'running' && soundOn()) f(...a); };

/* ---------- אפקטים ---------- */
export const pop = fxOf((k = 0) => { tone(380 + k * 45, 0, 0.12, { vol: 0.15 }); });
export const coin = fxOf(() => { tone(990, 0, 0.09, { type: 'triangle' }); tone(1320, 0.07, 0.25, { type: 'triangle' }); tone(2640, 0.07, 0.12, { vol: 0.03 }); });
export const happy = fxOf(() => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, { type: 'triangle' })));
export const pour = fxOf(() => { puff(500, 0, 0.45, { to: 1500, vol: 0.16, q: 2.5 }); for (let i = 0; i < 5; i++) tone(420 + i * 90 + Math.random() * 60, i * 0.08, 0.07, { vol: 0.035, to: 700 + i * 90 }); });
export const clink = fxOf(() => { tone(2350, 0, 0.16, { vol: 0.05 }); tone(3140, 0.045, 0.2, { vol: 0.035 }); });
export const sip = fxOf(() => { for (const t of [0, 0.22, 0.44]) puff(900, t, 0.16, { to: 1900, vol: 0.05, q: 5 }); });
export const mood = fxOf(m => {
  if (m === 'love') { tone(660, 0, 0.12, { type: 'triangle', vol: 0.1, to: 880 }); tone(990, 0.11, 0.24, { type: 'triangle', vol: 0.1, to: 1180 }); }
  else if (m === 'ok') tone(600, 0, 0.16, { type: 'triangle', vol: 0.07, to: 740 });
  else tone(330, 0, 0.32, { type: 'triangle', vol: 0.09, to: 205 });
});

/* ---------- אווירה: איפה אנחנו, מה השעה ומה מזג האוויר ---------- */
const scene = { place: 'home', sky: 'sun', night: false, radio: false, kid: false };
export function ambience(o) { Object.assign(scene, o); levels(); }
const CHIRPS = [[3100, 3900], [2700, 3400], [3600, 2900], [2300, 3000]];
let wait = 2, step = 0, next = 0;
function beat() {
  if (ac.state !== 'running') return;
  const { place, sky, night } = scene, t = ac.currentTime, dry = place !== 'mall', wet = dry && sky === 'rain';
  beds.wind.setTargetAtTime(dry ? 0.035 + 0.02 * Math.sin(t * 0.4) : 0.008, t, 0.8);
  beds.sea.setTargetAtTime(place === 'beach' || place === 'reef' ? 0.05 + 0.1 * Math.max(0, Math.sin(t * 0.75)) ** 2 : 0, t, 0.5);
  beds.crowd.setTargetAtTime((place === 'mall' ? 0.055 : place === 'fest' || place === 'lemonpark' ? 0.045 : place === 'gate' || place === 'boulevard' ? 0.02 : 0) * (1 + 0.36 * Math.sin(t * 1.9) * Math.sin(t * 0.7)), t, 0.6);
  beds.rain.setTargetAtTime(wet ? 0.055 : 0, t, 0.8);
  if ((wait -= 0.12) < 0) {
    wait = 2 + Math.random() * 4;
    if (!dry) { wait = 14; [784, 659, 523].forEach((f, i) => tone(f, i * 0.32, 0.8, { bus: amb, vol: 0.025 })); }
    else if (wet) { wait = 0.5 + Math.random(); tone(1400 + Math.random() * 900, 0, 0.05, { bus: amb, vol: 0.02, to: 700 }); }
    else if (night) { wait = 1.6 + Math.random() * 1.5; for (let i = 0; i < 5; i++) tone(4250, i * 0.055, 0.035, { bus: amb, vol: 0.012 }); }
    else if (place === 'beach' || place === 'reef') { wait = 6 + Math.random() * 6; for (let i = 0; i < 3; i++) tone(1250, i * 0.28, 0.24, { type: 'triangle', bus: amb, vol: 0.02, to: 800 }); }
    else { const [a, b] = pick(CHIRPS); for (let i = 0, n = 2 + Math.random() * 4; i < n; i++) tone(a, i * 0.13, 0.09, { bus: amb, vol: 0.022, to: b }); }
  }
  tune(t);
}

/* ---------- המנגינה: אקורדים פרוטים. הרמקול שקונים מוסיף בס, קצב ולחן ---------- */
const CHORDS = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12], [0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]];   // דו, סול, לה מינור, פה
const LINE = [ // לחן מקורי: שמונה תיבות של שמיניות, null הוא שתיקה
  [12, null, 16, null, 19, 16, null, null], [14, null, 19, null, 14, null, null, null], [12, null, 16, null, 21, 19, null, null], [17, null, 16, null, 12, null, null, null],
  [12, null, 16, null, 19, 16, null, 19], [21, null, 17, null, 21, null, 19, null], [17, null, 14, null, 11, 14, null, null], [12, null, null, null, null, null, null, null]
];
const hz = n => 261.63 * 2 ** (n / 12);
function pluck(n, at, vol, len = 0.7) { tone(hz(n), at, len, { type: 'triangle', bus: mus, vol }); tone(hz(n + 12), at, len * 0.4, { bus: mus, vol: vol * 0.35 }); }
function tune(now) {
  const lazy = scene.night || scene.place === 'mall', half = 60 / (lazy ? 84 : 104) / 2, key = { home: 0, park: 2, beach: 5, mall: -2, carmel: 3, gate: -3, reef: 4, boulevard: 1 }[scene.place];
  if (next < now) next = now + 0.05;
  for (; next < now + 0.3; next += half, step++) {
    const bar = (step >> 3) % 8, i = step % 8, c = CHORDS[bar], at = next - now + (i % 2 ? half * 0.14 : 0);
    if (i === 0 || i === 3 || i === 6) c.forEach((n, j) => pluck(n + key, at + j * 0.022, i ? 0.045 : 0.065));
    else if (!lazy || i % 2 === 0) pluck(c[(i + bar) % 3] + 12 + key, at, 0.028, 0.45);
    if (!scene.radio) continue;
    if (i === 0 || i === 4) tone(hz(c[0] + key - 24 + (i ? 7 : 0)), at, 0.42, { type: 'triangle', bus: mus, vol: 0.13, soft: 0.01 });
    if (i % 2) puff(7000, at, 0.05, { type: 'highpass', bus: mus, vol: 0.03 });
    const m = LINE[bar][i], rest = (step >> 6) % 4 === 3; if (m !== null && !rest) tone(hz(m + key), at, 0.5, { type: 'sine', bus: mus, vol: 0.1, soft: 0.012 });
  }
}
if (import.meta.env.DEV) window.AUDIO = { scene, get ac() { return ac; }, get out() { return out; } };
