// מפת הערים וקופת הרשת. החוקים ב-rules/chain.js
import * as C from '../rules/chain.js';
import * as E from '../rules/economy.js';
import { CITIES, INCOME, BOSSES, BOOSTS, PERKS, ASK, DAYS } from '../rules/data.js';
import { pop, happy, coin } from '../audio.js';
import { screen, dialog, num } from './dom.js';

const city = id => CITIES.find(x => x.id === id);
const starRow = n => `<span class="c-stars" role="img" aria-label="${n} כוכבים מתוך 3">${[0, 1, 2].map(i => `<i class="${i < n ? '' : 'off'}">⭐</i>`).join('')}</span>`;
export const chainHud = c => `<span>🏙️ <b>${num(c.purse)}</b> ₪</span><span>⭐ <b>${C.total(c)}</b>/${CITIES.length * 3}</span>`;

// איפה כל עיר על המפה, באחוזים
const AT = { haifa: [40, 24], home: [59, 36], telaviv: [31, 48], jerusalem: [59, 56], eilat: [52, 83] };
const ROUTE = CITIES.slice(1).map((x, i) => [AT[CITIES[i].id], AT[x.id]]);
const LAND = 'M175 -5 L168 62 Q150 78 122 92 Q118 130 104 176 Q90 232 58 290 Q30 330 -5 345 L-5 435 L165 435 Q172 418 178 398 L192 398 Q194 418 196 435 L365 435 L365 -5 Z';
const TERRAIN = `<svg viewBox="0 0 360 430" preserveAspectRatio="none" aria-hidden="true">
  <defs><linearGradient id="c-sea" x1="0" x2="1"><stop offset="0" stop-color="#3f9fd8"/><stop offset="1" stop-color="#8fd6ee"/></linearGradient><linearGradient id="c-land" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8cc56a"/><stop offset=".45" stop-color="#bcd57c"/><stop offset=".68" stop-color="#ecd394"/><stop offset="1" stop-color="#e3b677"/></linearGradient></defs>
  <rect width="360" height="430" fill="url(#c-sea)"/>
  <g fill="none" stroke="#fff" stroke-linecap="round" stroke-width="3" opacity=".45"><path d="M22 120q9 -7 18 0t18 0M60 168q8 -6 16 0t16 0M18 232q9 -7 18 0t18 0M92 60q8 -6 16 0t16 0"/></g>
  <path d="${LAND}" fill="#fff3cf" stroke="#fff3cf" stroke-width="12" stroke-linejoin="round"/><path d="${LAND}" fill="url(#c-land)"/>
  <g fill="#6fae52" opacity=".55"><ellipse cx="205" cy="70" rx="34" ry="15"/><ellipse cx="258" cy="96" rx="40" ry="18"/><ellipse cx="300" cy="46" rx="46" ry="20"/><ellipse cx="168" cy="128" rx="26" ry="11"/></g>
  <g fill="#d39a57" opacity=".45"><path d="M90 335q22 -34 46 0zM235 330q26 -40 54 0zM120 385q20 -28 40 0zM280 385q26 -38 52 0zM268 270q18 -26 38 0z"/></g>
  <g fill="#5bb9e0" stroke="#fff3cf" stroke-width="3"><path d="M262 118q13 7 9 24q-9 12 -17 -1q-3 -18 8 -23z"/><path d="M264 232q10 14 5 34q2 20 -8 26q-10 -12 -6 -32q-1 -20 9 -28z"/></g>
  <path d="M262 144q-9 26 2 46q4 22 0 42" fill="none" stroke="#5bb9e0" stroke-width="3"/>
  ${ROUTE.map(([a, b]) => `<path d="M${a[0] * 3.6} ${a[1] * 4.3}L${b[0] * 3.6} ${b[1] * 4.3}" stroke="#fff" stroke-width="4" stroke-dasharray="1 9" stroke-linecap="round" opacity=".9"/>`).join('')}
</svg>`;

// בוחרים מנהל לדוכן שנשאר מאחור
export async function hire(c, id) {
  const x = city(id), day = INCOME[C.starsIn(c, id)], list = Object.entries(BOSSES);
  const i = await dialog(`<div class="e-icon">${x.icon}</div><h2>מי ינהל את הדוכן ב${x.name}?</h2><p>ביום טוב הדוכן מכניס <b>${day} ₪</b>. ביום שהמנהל מסתבך הוא לא מכניס כלום, והשכר משולם בכל מקרה.</p><div class="c-bosses">${list.map(([, b]) => `<span><i>${b.icon}</i><b>${b.name}</b>${b.wage} ₪ ליום<small>מסתבך ב־${b.trouble * 100}% מהימים</small></span>`).join('')}</div>`, list.map(([, b]) => b.name.replace('מנהל ', '')));
  c.cities[id].boss = list[i][0]; pop(5);
}

// שאלה מהרשת, לפני שהיום מתחיל
export async function chainAsk(c) {
  const { city: id, kind } = c.ask, x = city(id), me = c.cities[id], boss = BOSSES[me.boss || 'junior'], day = INCOME[me.stars], where = `ב${x.name}`;
  const Q = {
    rival: ['🏪', `מתחרה חדש ${where}`, `<p>נפתח דוכן ממש ליד שלנו. פרסום ישאיר את הלקוחות. בלי פרסום נכניס רק חצי במשך 3 ימים.</p>`, `פרסום, ${ASK.rival} ₪`, 'מוותרים', 'הפרסום עבד, והלקוחות נשארו.', 'חצי הכנסה במשך 3 ימים.'],
    fix: ['🔧', `המסחטה ${where} התקלקלה`, `<p>טכנאי יתקן בטוח. אם המנהל יתקן לבד, יש סיכוי של ${ASK.broken * 100}% שזה לא יצליח, והדוכן ייסגר ליומיים.</p>`, `טכנאי, ${ASK.fix} ₪`, 'שיתקן לבד', 'המסחטה עובדת כמו חדשה.', 'המנהל הצליח לתקן לבד!', 'התיקון לא הצליח. הדוכן סגור יומיים.'],
    wedding: ['💒', `הזמנה לחתונה ${where}`, `<p>מציעים <b>${day} ₪</b> נוספים. ל${boss.name} יש סיכוי של ${boss.fail * 100}% להיכשל, ואז הדוכן ייסגר ליומיים.</p>`, 'מקבלים', 'מוותרים', `החתונה הצליחה! ${day} ₪ נכנסו לקופת הרשת.`, 'ויתרתם על החתונה.', 'המנהל לא עמד בזה. הדוכן סגור יומיים.'],
    dayoff: [boss.icon, `המנהל ${where} מבקש חופש`, `<p>אם נסכים, הדוכן סגור היום. אם נסרב, יש סיכוי של ${Math.round(boss.sulk * 100)}% שהוא ייעלב, ונכניס רק חצי במשך 3 ימים.</p>`, 'שינוח', 'לא היום', 'המנהל שמח. הדוכן סגור היום.', 'המנהל הבין, והדוכן פתוח כרגיל.', 'המנהל נעלב. חצי הכנסה במשך 3 ימים.']
  }[kind];
  pop(5);
  const yes = await dialog(`<div class="e-icon">${Q[0]}</div><h2>${Q[1]}</h2>${Q[2]}<p class="c-note">ביום רגיל הדוכן הזה מכניס ${day} ₪. בקופת הרשת: ${num(c.purse)} ₪.</p>`, [Q[3], Q[4]]) === 0;
  const r = C.answer(c, yes);
  return { text: !r.good ? Q[7] : yes ? Q[5] : Q[6], good: r.good };
}
export const chainResult = r => { if (r.good) coin(); return dialog(`<div class="e-icon">${r.good ? '👍' : '😬'}</div><p>${r.text}</p>`, ['ממשיכים']); };

/* ---------- קופת הרשת: דוכנים, מנהלים ושיפורים ---------- */
export async function network(panel, c, here, changed) {
  const was = panel.classList.contains('night'); let bought = '';
  panel.classList.add('night'); panel.scrollTop = 0;
  for (;;) {
    const act = await screen(panel, () => `
      <div class="n-top"><span>🏙️ הרשת שלי</span><span>קופת הרשת: <b>${num(c.purse)} ₪</b></span></div>
      <div class="c-list">${CITIES.filter(x => C.starsIn(c, x.id)).map(x => { const me = c.cities[x.id], b = BOSSES[me.boss || 'junior'];
        const state = x.id === here ? 'אתם מנהלים אותו עכשיו' : me.slow ? `${me.slow.k ? 'חצי הכנסה' : 'סגור'}, ${me.slow.left === 1 ? 'עוד יום אחד' : `עוד ${me.slow.left} ימים`}` : `בממוצע ${num(C.average(me.stars, me.boss || 'junior'))} ₪ ליום`;
        return `<div><i>${x.icon}</i><span><b>${x.name}</b> ${starRow(me.stars)}<small>${state}</small></span><button data-act="boss-${x.id}" aria-label="להחליף מנהל ב${x.name}">${b.icon} ${b.name.replace('מנהל ', '')}</button></div>`; }).join('')}</div>
      <h3>שיפורים לכל הערים, לתמיד</h3>
      <div class="n-shop">${Object.entries(PERKS).map(([k, u]) => { const lv = c.perks[k], price = C.nextPerk(c, k);
        return `<button data-act="${k}" ${!price || c.purse < price ? 'disabled' : ''} class="${price ? '' : 'own'} ${bought === k ? 'new' : ''}"><i class="n-icon">${u.icon}</i><b>${u.name}</b><small>${u.info}</small>${u.price.length > 1 ? `<span class="n-dots" role="img" aria-label="רמה ${lv} מתוך ${u.price.length}">${u.price.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>` : ''}<em>${price ? `${price} ₪` : '✓ יש'}</em></button>`; }).join('')}</div>
      <p class="m-limit">הקופה הזו נפרדת מהקופה של העונה, ולא נספרת לכוכבים.</p>
      <div class="n-go"><button class="main" data-act="back">חזרה</button></div>`,
    act => { bought = ''; if (PERKS[act]) { if (C.buyPerk(c, act)) { bought = act; happy(); changed(); } return; } return act; });
    if (act === 'back') { pop(2); if (!was) panel.classList.remove('night'); return; }
    await hire(c, act.slice(5)); changed();
  }
}

/* ---------- המפה: מחזירה { city, boost } לעונה חדשה, או null כדי להמשיך את הקיימת ---------- */
export async function map(panel, hud, c, s, changed) {
  const app = document.getElementById('app'), now = s && (s.city || 'home');
  app.classList.add('on-map');
  // העיר הבאה שעוד אין בה כוכב, או העונה שבאמצע
  let pick = now || [...CITIES].reverse().find(x => C.cityOpen(c, CITIES.indexOf(x)) && !C.starsIn(c, x.id))?.id || CITIES.filter((x, i) => C.cityOpen(c, i)).at(-1).id, boost = 0, out;
  const show = () => { hud.innerHTML = chainHud(c); };
  for (;;) {
    show();
    const act = await screen(panel, () => {
      const i = CITIES.findIndex(x => x.id === pick), x = CITIES[i], open = C.cityOpen(c, i), me = c.cities[pick], playing = pick === now;
      boost = Math.min(boost, C.maxBoost(c));
      return `<div class="c-map">${TERRAIN}${CITIES.map((x, i) => { const [l, t] = AT[x.id], ok = C.cityOpen(c, i), n = C.starsIn(c, x.id);
        return `<button data-act="city-${x.id}" class="${ok ? '' : 'locked'} ${x.id === pick ? 'on' : ''}" style="left:${l}%;top:${t}%" aria-pressed="${x.id === pick}" aria-label="${x.name}${ok ? '' : ', נעולה'}"><i>${x.icon}</i>${ok ? '' : '<u>🔒</u>'}<b>${x.name}</b>${n ? `<s aria-hidden="true">${'⭐'.repeat(n)}</s>` : ''}${x.id === now ? '<em>כאן</em>' : ''}</button>`; }).join('')}</div>
      <div class="c-card"><div class="c-head"><h2>${x.icon} ${x.name}</h2>${open ? starRow(me?.stars || 0) : ''}</div><p>${x.info}${me?.best && !playing ? `. השיא: ${num(me.best)} ₪` : ''}</p>
      ${open ? `<div class="c-goals">${x.goals.map((g, i) => `<span>${'⭐'.repeat(i + 1)}<b>${num(g)} ₪</b></span>`).join('')}</div>` : ''}
      ${open && !playing && c.purse >= BOOSTS[1] ? `<div class="c-boost"><span>תוספת מקופת הרשת</span>${BOOSTS.map(b => `<button data-act="boost-${b}" class="${b === boost ? 'on' : ''}" aria-pressed="${b === boost}" ${b > c.purse ? 'disabled' : ''}>${b ? `<bdi dir="ltr">+${b}</bdi> ₪` : 'בלי'}</button>`).join('')}</div>` : ''}
      <button class="main wide" data-act="go" ${open ? '' : 'disabled'}>${x.soon ? 'בקרוב' : !open ? `🔒 צריך כוכב אחד ב${CITIES[i - 1].name}` : playing ? `ממשיכים, יום ${s.day}` : `עונה חדשה ב${x.name}`}</button>
      ${C.total(c) ? '<button class="soft" data-act="net">🏙️ דוכנים, מנהלים ושיפורים</button>' : ''}</div>`;
    }, act => { if (act.startsWith('city-')) { pick = act.slice(5); pop(4); return; } if (act.startsWith('boost-')) { boost = +act.slice(6); pop(6); return; } return act; });
    if (act === 'net') { await network(panel, c, now, () => { changed(); show(); }); continue; }
    if (pick === now) { out = null; break; }
    if (now && await dialog(`<h2>להתחיל עונה ב${city(pick).name}?</h2><p>העונה הנוכחית ב${city(now).name}, יום ${s.day} מתוך ${DAYS}, תימחק. כוכבים וקופת הרשת נשמרים.</p>`, ['מתחילים', 'ביטול'])) continue;
    out = { city: pick, boost }; break;
  }
  app.classList.remove('on-map'); happy();
  return out;
}
