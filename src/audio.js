// צלילים קצרים שנוצרים בקוד
import { load } from './save.js';
let ac = null;
export const soundOn = () => load('sound') !== false;
function note(freq, at, len, type = 'sine', vol = 0.15) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
const play = list => {
  if (!soundOn()) return;
  try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); list.forEach(n => note(...n)); } catch { /* בלי צליל */ }
};
export const pop = (k = 0) => play([[380 + k * 45, 0, 0.12]]);
export const coin = () => play([[990, 0, 0.09, 'triangle'], [1320, 0.07, 0.2, 'triangle']]);
export const happy = () => play([523, 659, 784, 1047].map((f, i) => [f, i * 0.09, 0.3, 'triangle']));
