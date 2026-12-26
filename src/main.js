import '@fontsource-variable/rubik';
import './style.css';
import { createWorld } from './world/world.js';
import { regular, gearOf, iconsOf, loadNet } from './ui/regular.js';
import { kid } from './ui/kid.js';
import { newKid } from './rules/kid.js';
import { total, ids, newNet } from './rules/chain.js';
import { cityOf, places } from './rules/economy.js';
import { built } from './ui/cities.js';
import { load, save } from './save.js';
import { soundOn, musicOn, setSound, setMusic, pop } from './audio.js';
import { say, hasVoice } from './speech.js';
import { canInstall, install } from './install.js';
import { dialog, num, wait } from './ui/dom.js';

const app = document.getElementById('app');
app.innerHTML = '<header hidden><button class="home" aria-label="למסך הפתיחה">🏠</button><div class="hud"></div><button class="cart" hidden>🛒<small>שדרוגים</small></button></header><button class="mute"></button><div class="world"></div><main class="panel"></main>';
const [header, hud, root, panel] = ['header', '.hud', '.world', '.panel'].map(q => app.querySelector(q));
const world = createWorld(root);
// הכול נשמר בכל שלב, אז טעינה מחדש היא הדרך הפשוטה לעצור כל מה שרץ
app.querySelector('.home').onclick = () => location.reload();

const mute = app.querySelector('.mute');
const showMute = () => { mute.textContent = soundOn() ? '🔊' : '🔇'; mute.setAttribute('aria-label', soundOn() ? 'להשתיק' : 'להפעיל צליל'); };
mute.onclick = () => { setSound(!soundOn()); if (!soundOn() && window.speechSynthesis) speechSynthesis.cancel(); showMute(); pop(5); };
showMute();

function home() {
  app.classList.add('at-home');
  const n = loadNet(), all = ids(n), s = n.stands[n.watch] || n.stands[all[0]], stars = total(n), going = s && (n.day > 1 || all.length > 1);
  world.place(s ? places(s)[0].id : 'home'); world.view('home'); world.weather('sun'); world.stand(s ? iconsOf(s) : []); world.gear(s ? gearOf(s) : {}); world.size(s ? +(s.up.stand || 0) : 0); visitors();
  panel.innerHTML = `<h1>דוכן הלימונדה</h1>
    <button class="mode big" data-mode="regular"><i>🍋</i><span>${going ? `ממשיכים, יום ${n.day}` : 'משחקים'}<small>${going ? `${all.length > 1 ? `${all.length} דוכנים` : cityOf(s).name}, ${num(n.cash)} ₪ בקופה` : 'בונים רשת של דוכנים'}</small></span></button>
    <div class="row">${going ? '<button class="link" data-map>🗺️ מפה</button>' : ''}${canInstall() ? '<button class="link" data-install>📲 למסך הבית</button>' : ''}<button class="link" data-settings>⚙️ הגדרות</button></div>${stars ? `<p class="best">⭐ ${stars} מתוך ${built} כוכבים</p>` : ''}`;
  const enter = (mode, toMap) => {
    app.classList.remove('at-home'); world.clear(); header.hidden = false; panel.innerHTML = '';
    app.dataset.mode = mode;
    (mode === 'kid' ? kid : regular)(world, panel, hud, toMap);
  };
  panel.querySelectorAll('[data-mode]').forEach(b => { b.onclick = () => enter(b.dataset.mode); });
  const cities = panel.querySelector('[data-map]');
  if (cities) cities.onclick = () => enter('regular', true);
  const add = panel.querySelector('[data-install]');
  if (add) add.onclick = () => install().then(home);
  panel.querySelector('[data-settings]').onclick = () => settings(enter);
}

// במסך הפתיחה הדוכן כבר עובד: לקוחות באים, קונים ושותים
let open = false;
async function visitors() {
  if (open) return;
  open = true;
  while (app.classList.contains('at-home')) {
    const w = world.walker(), on = () => app.classList.contains('at-home');
    const go = (a, b) => new Promise(done => { const t0 = performance.now(); (function f(now) { if (!on()) return done(); const t = Math.min(1, Math.max(0, now - t0) / 2600); w.at(a + (b - a) * t); if (t < 1) requestAnimationFrame(f); else done(); })(t0); });
    await go(0, 0.5); if (!on()) break;
    w.order(); await wait(900); if (!on()) break;
    await w.serve(); if (!on()) break;
    w.pay(); await wait(500); if (!on()) break;
    w.drink('love'); await wait(2500); if (!on()) break;
    go(0.5, 1).then(() => w.remove()); await wait(900);
  }
  open = false;
}

async function settings(enter) {
  const k = load('kid') || newKid(), NAMES = ['ספירה עד 3', 'ספירה עד 5', 'ספרות עד 10', 'אחד יותר, אחד פחות', 'חיבור עד 10'], KID = 1, RESET = 2;
  const p = dialog(`<h2>הגדרות</h2>
    <label class="check"><input type="checkbox" id="p-sound" ${soundOn() ? 'checked' : ''}> צלילים והקראה</label>
    <label class="check"><input type="checkbox" id="p-music" ${musicOn() ? 'checked' : ''}> מוזיקת רקע</label>
    <h3>🧒 משחק לצעירים</h3><p class="c-note">סופרים ומכינים לימונדה, בלי לקרוא</p>
    <div class="row"><button class="soft" value="${KID}">להיכנס למשחק לצעירים</button></div>
    <details><summary>להורים: שלב, קול ומה תורגל</summary><label>שלב<select id="p-level"><option value="0">אוטומטי (עכשיו: ${k.level})</option>${NAMES.map((n, i) => `<option value="${i + 1}" ${!k.auto && k.level === i + 1 ? 'selected' : ''}>${i + 1}. ${n}</option>`).join('')}</select></label>
    <button class="soft" id="p-voice">בדיקת קול</button><p>${hasVoice() ? '' : 'אין במכשיר הזה קול עברי. המשחק ידגים הכול על המסך.'}</p>
    ${Object.keys(k.practice).length ? `<ul>${Object.entries(k.practice).map(([l, v]) => `<li>${NAMES[l - 1]}: ${v.first} מתוך ${v.done} בניסיון ראשון</li>`).join('')}</ul>` : '<p>עוד לא שיחקו במשחק לצעירים.</p>'}</details>
    <h3>🔄 התחלה מחדש</h3>
    <div class="row"><button class="soft danger" value="${RESET}">לאפס את המשחק</button></div>`, ['סגירה']);
  const level = document.getElementById('p-level'), sound = document.getElementById('p-sound');
  sound.onchange = () => { setSound(sound.checked); showMute(); };
  document.getElementById('p-music').onchange = e => setMusic(e.target.checked);
  document.getElementById('p-voice').onclick = () => say('שלום! שלושה לימונים, בבקשה.');
  const act = await p, v = +level.value;
  if (k.auto ? v > 0 : v !== k.level) { k.auto = !v; if (v) k.level = v; k.recent = []; save('kid', k); }
  if (act === KID) return enter('kid');
  if (act === RESET && await dialog('<h2>לאפס את המשחק?</h2><p>כל הדוכנים, הכסף, הכוכבים והשיא יימחקו, ואי אפשר לשחזר אותם. המשחק לצעירים לא ישתנה.</p>', ['לא, ממשיכים לשחק', 'כן, לאפס']) === 1) save('net', newNet());
  home();
}
home();
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* בלי אינטרנט לא יעבוד, כל השאר כן */ });
