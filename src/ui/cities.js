// מפת הרשת: כל הדוכנים, מנהלים, שיפורים והלוואה. החוקים ב-rules/chain.js
import * as C from '../rules/chain.js';
import * as E from '../rules/economy.js';
import { CITIES, SKIES, EVENTS, BOSSES, BUDGETS, PERKS, LOAN, MONTH } from '../rules/data.js';
import { pop, happy, coin } from '../audio.js';
import { screen, dialog, num } from './dom.js';

export const city = id => CITIES.find(x => x.id === id);
const starRow = n => `<span class="c-stars" role="img" aria-label="${n} כוכבים מתוך 3">${[0, 1, 2].map(i => `<i class="${i < n ? '' : 'off'}">⭐</i>`).join('')}</span>`;
export const built = CITIES.filter(x => !x.soon).length * 3;
export const netHud = (n, cash = n.cash) => `<span>🪙 <b>${num(cash)}</b> ₪</span><span>⭐ <b>${C.total(n)}</b>/${built}</span><span>📅 יום <b>${n.day}</b></span>`;

// איפה כל עיר על המפה, באחוזים
const AT = { haifa: [40, 24], home: [59, 34], telaviv: [31, 48], jerusalem: [59, 60], eilat: [52, 81] };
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

// מי מנהל את הדוכן בימים שלא נכנסים אליו, וכמה כסף מותר לו להוציא
async function hire(n, id) {
  const x = city(id), s = n.stands[id], list = Object.entries(BOSSES);
  const i = await dialog(`<div class="e-icon">${x.icon}</div><h2>מי ינהל את הדוכן ב${x.name}?</h2><p>המנהל עובד רק בימים שלא נכנסתם לדוכן. הוא נשאר במקום שבחרתם, וקובע לבד מתכון, כמות ומחיר. מנהל מנוסה משתלם רק בדוכן גדול.</p><div class="c-bosses">${list.map(([, b]) => `<span><i>${b.icon}</i><b>${b.name}</b>${b.wage} ₪ ליום<small>מושך ${Math.round(b.reach * 100)}% מהלקוחות, וטועה במתכון ב־${b.slip * 100}% מהימים</small></span>`).join('')}</div>`, [...list.map(([, b]) => b.name.replace('מנהל ', '')), 'בלי']);
  if (!list[i]) { s.boss = null; pop(2); return; }
  const k = await dialog(`<div class="e-icon">💰</div><h2>כמה מותר לו להוציא ביום?</h2><p>על שכירות, מצרכים ועובדים. קודם מקבלים כסף הדוכנים שתכננתם, והמנהלים מקבלים ממה שנשאר.</p>`, BUDGETS.map(b => (b ? `${b} ₪` : 'בלי הגבלה')));
  s.boss = { id: list[i][0], budget: BUDGETS[k] }; pop(5);
}

/* ---------- הרשת: דוכנים, שיפורים והלוואה ---------- */
export async function network(panel, n, changed) {
  const was = panel.classList.contains('night'); let bought = '';
  panel.classList.add('night'); panel.scrollTop = 0;
  for (;;) {
    const act = await screen(panel, () => { const cash = C.free(n); return `
      <div class="n-top"><span>🏙️ הרשת שלי</span><span>פנוי בקופה: <b>${num(cash)} ₪</b></span></div>
      <div class="c-list">${C.ids(n).map(id => { const s = n.stands[id], b = s.boss && BOSSES[s.boss.id];
        return `<div><i>${city(id).icon}</i><span><b>${city(id).name}</b> ${starRow(C.starsIn(n, id))}<small>הרוויח עד היום ${num(s.earned)} ₪</small></span><button data-act="boss-${id}" aria-label="לבחור מנהל ב${city(id).name}">${b ? `${b.icon} ${b.name.replace('מנהל ', '')}` : 'בלי מנהל'}</button></div>`; }).join('')}</div>
      <h3>שיפורים לכל הדוכנים, לתמיד</h3>
      <div class="n-shop">${Object.entries(PERKS).map(([k, u]) => { const lv = n.perks[k], price = C.nextPerk(n, k);
        return `<button data-act="${k}" ${!price || cash < price ? 'disabled' : ''} class="${price ? '' : 'own'} ${bought === k ? 'new' : ''}"><i class="n-icon">${u.icon}</i><b>${u.name}</b><small>${u.info}</small>${u.price.length > 1 ? `<span class="n-dots" role="img" aria-label="רמה ${lv} מתוך ${u.price.length}">${u.price.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>` : ''}<em>${price ? `${price} ₪` : '✓ יש'}</em></button>`; }).join('')}</div>
      <div class="c-list"><div><i>🏦</i><span><b>הלוואה</b><small>${n.loan ? `נשאר להחזיר ${num(n.loan)} ₪, ${LOAN.pay} ₪ בכל ערב` : `מקבלים ${LOAN.amount} ₪ ומחזירים ${LOAN.total} ₪, ${LOAN.pay} ₪ בכל ערב`}</small></span>${n.loan ? '' : '<button data-act="loan">לקחת</button>'}</div>
      <div><i>📅</i><span><b>החודש הרווחנו ${num(n.month)} ₪</b><small>${n.best === null ? `סיכום ושיא בכל ${MONTH} ימים` : `החודש הכי טוב: ${num(n.best)} ₪`}</small></span></div></div>
      <button class="link" data-act="new">להתחיל רשת חדשה</button>
      <div class="n-go"><button class="main" data-act="back">חזרה</button></div>`; },
    act => { bought = ''; if (PERKS[act]) { if (C.buyPerk(n, act)) { bought = act; happy(); changed(); } return; } if (act === 'loan') { C.borrow(n); coin(); changed(); return; } return act; });
    if (act === 'back') { pop(2); if (!was) panel.classList.remove('night'); return; }
    if (act === 'new') {
      if (await dialog('<h2>להתחיל רשת חדשה?</h2><p>כל הדוכנים, הכסף והכוכבים יימחקו. השיא החודשי נשמר.</p>', ['ממשיכים לשחק', 'מוחקים ומתחילים']) === 1) { const { best } = n; Object.assign(n, C.newNet(), { best }); changed(); location.reload(); await new Promise(() => {}); }
      continue;
    }
    await hire(n, act.slice(5)); changed();
  }
}

/* ---------- המפה בבוקר: מחזירה עיר שנכנסים אליה, או 'go' כדי לפתוח את היום ---------- */
export async function map(panel, hud, n, changed) {
  const app = document.getElementById('app'), save = () => { changed(); show(); };
  app.classList.add('on-map');
  // קודם דוכן שעוד צריך תכנון
  let pick = C.lineup(n).find(r => r.kind === 'closed' || r.kind === 'poor')?.id || (n.stands[n.watch] ? n.watch : C.ids(n)[0]) || 'home', out;
  const show = () => { hud.innerHTML = netHud(n); }, BADGE = { self: '✓', poor: '💸', closed: '💤' };
  for (;;) {
    show();
    const act = await screen(panel, () => {
      const rows = C.lineup(n), row = id => rows.find(r => r.id === id), open = rows.filter(r => r.plan), x = city(pick), s = n.stands[pick], r = row(pick);
      const status = () => {
        const p = r.plan, where = p && E.places(s)[p.place], what = p && `${where.icon} ${where.name}, ${p.cups} כוסות ב־${p.price} ₪`;
        return { self: `<b>✓ מוכן:</b> ${what}`, boss: `<b>${BOSSES[s.boss?.id]?.icon} המנהל מתכנן:</b> ${what}`, poor: '<b>💸 סגור היום:</b> לא נשאר כסף למנהל', closed: '<b>💤 סגור היום,</b> אלא אם תיכנסו או תבחרו מנהל' }[r.kind];
      };
      const goals = E.goals({ city: pick }), have = C.starsIn(n, pick), goal = goals[Math.min(have, 2)], price = C.setup(n);
      return `<div class="c-map">${TERRAIN}${CITIES.map(x => { const [l, t] = AT[x.id], s = n.stands[x.id], k = C.starsIn(n, x.id), r = row(x.id);
        return `<button data-act="city-${x.id}" class="${x.soon ? 'locked' : s ? 'mine' : ''} ${x.id === pick ? 'on' : ''}" style="left:${l}%;top:${t}%" aria-pressed="${x.id === pick}" aria-label="${x.name}${x.soon ? ', בקרוב' : s ? ', יש לכם דוכן' : ''}"><i>${x.icon}</i><b>${x.name}</b>${k ? `<s aria-hidden="true">${'⭐'.repeat(k)}</s>` : ''}${r ? `<em class="${r.kind}">${SKIES[s.forecast.sky].icon}${s.event ? EVENTS[s.event.id].icon : ''} ${r.kind === 'boss' ? BOSSES[s.boss.id].icon : BADGE[r.kind]}</em>` : x.soon ? '<em class="closed">בקרוב</em>' : ''}</button>`; }).join('')}</div>
      <div class="c-card"><div class="c-head"><h2>${x.icon} ${x.name}</h2>${x.soon ? '' : starRow(have)}</div>
      ${s ? `<p>${SKIES[s.forecast.sky].icon} ${s.forecast.temp}°${s.event ? ` · ${EVENTS[s.event.id].icon} ${EVENTS[s.event.id].name}` : ''}</p><p class="c-state ${r.kind}">${status()}</p>
      <div class="c-goal"><small>${have < 3 ? `הרווח בעיר: ${num(s.earned)} מתוך ${num(goal)} ₪ לכוכב הבא` : `כל הכוכבים! הרווח בעיר: ${num(s.earned)} ₪`}</small><div class="n-bar gold"><i style="--to:${Math.min(1, Math.max(0, s.earned) / goal)}"></i></div></div>
      <div class="row"><button class="${r.kind === 'self' ? 'soft' : 'enter'}" data-act="enter">${r.kind === 'self' ? 'לשנות תוכנית' : '🍋 להיכנס לדוכן'}</button><button class="soft" data-act="boss">${s.boss ? `${BOSSES[s.boss.id].icon} ${s.boss.budget ? `עד ${s.boss.budget} ₪` : 'בלי הגבלה'}` : 'לבחור מנהל'}</button></div>`
      : `<p>${x.info}</p>${x.soon ? '<p class="c-state closed">העיר הזו עוד בבנייה.</p>' : `<button class="enter" data-act="build" ${C.canOpen(n, pick) ? '' : 'disabled'}>${price ? `לפתוח דוכן, ${num(price)} ₪` : 'לפתוח כאן את הדוכן הראשון'}</button>${price && !C.canOpen(n, pick) ? `<p class="m-limit">צריך ${num(price + 20)} ₪ פנויים. עכשיו יש ${num(C.free(n))}.</p>` : ''}`}`}
      ${rows.length ? `<div class="c-day"><button class="net" data-act="net" aria-label="הרשת: מנהלים, שיפורים והלוואה">🏙️<small>הרשת</small></button><button class="main" data-act="go" ${open.length ? '' : 'disabled'}>פותחים את היום<small>${open.length ? `${open.length} מתוך ${rows.length} דוכנים, מוציאים ${num(open.reduce((v, r) => v + r.out, 0))} ₪` : 'קודם נכנסים לדוכן'}</small></button></div>` : ''}</div>`;
    }, act => { if (act.startsWith('city-')) { pick = act.slice(5); pop(4); return; } return act; });
    if (act === 'net') { await network(panel, n, save); continue; }
    if (act === 'boss') { await hire(n, pick); save(); continue; }
    if (act === 'build') { if (C.openStand(n, pick)) { happy(); save(); } else continue; }
    if (act === 'go') {
      const idle = C.lineup(n).filter(r => !r.plan);
      if (idle.length && await dialog(`<h2>לפתוח את היום?</h2><p>${idle.map(r => city(r.id).name).join(', ')}: ${idle.length > 1 ? 'הדוכנים סגורים' : 'הדוכן סגור'} היום ולא ${idle.length > 1 ? 'ירוויחו' : 'ירוויח'} כלום.</p>`, ['פותחים', 'חזרה'])) continue;
    }
    out = act === 'go' ? 'go' : pick; break;
  }
  app.classList.remove('on-map'); pop(6);
  return out;
}
