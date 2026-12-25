// הקראה בעברית. אם אין קול עברי במכשיר שותקים, וההדגמה על המסך מספיקה
import { soundOn, duck } from './audio.js';
const synth = window.speechSynthesis;
const isHe = v => /^(he|iw)/i.test(v.lang);
export function hasVoice() { const l = synth ? synth.getVoices() : []; return !!synth && (!l.length || l.some(isHe)); }
if (synth) synth.getVoices();

let stop = null;
export function say(text) {
  if (stop) stop();
  return new Promise(done => {
    if (!soundOn() || !hasVoice()) return done();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const end = () => { clearTimeout(timer); stop = null; duck(false); done(); };
    const timer = setTimeout(end, 1500 + text.length * 120);   // יש דפדפנים שלא מודיעים שסיימו
    stop = end; duck(true);
    u.lang = 'he-IL'; u.rate = 0.9; u.voice = synth.getVoices().find(isHe) || null;
    u.onend = u.onerror = () => { if (stop === end) end(); };
    synth.speak(u);
  });
}
