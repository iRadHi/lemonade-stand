// הרשת: לוח דוכנים, הוראות למנהל, יומן, מפה, שיפורים והלוואה. החוקים ב-rules/chain.js
import * as C from '../rules/chain.js';
import * as E from '../rules/economy.js';
import { CITIES, SKIES, EVENTS, BOSSES, BUDGETS, PERKS, LOAN, MONTH, LOG, UPGRADES, ADS } from '../rules/data.js';
import { pop, happy, coin } from '../audio.js';
import { screen, dialog, num } from './dom.js';
import { projectRows, isProject } from './projects.js';

export const city = id => CITIES.find(x => x.id === id);
const starRow = n => `<span class="c-stars" role="img" aria-label="${n} כוכבים מתוך 3">${[0, 1, 2].map(i => `<i class="${i < n ? '' : 'off'}">⭐</i>`).join('')}</span>`;
export const built = CITIES.length * 3;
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

const signed = v => `<b class="${v < 0 ? 'minus' : 'plus'}" dir="ltr">${v < 0 ? '−' : v ? '+' : ''}${num(Math.abs(v))} ₪</b>`;
const spot = (s, id) => { const L = E.places(s).find(x => x.id === id); return `${L.icon} ${L.name}`; };
// מה הדוכן עשה ביום אחד, לפי שורה ביומן
export const did = (s, x) => ({ rest: '😴 המנהל לא פתח, היה צפוי הפסד', poor: '💸 סגור, לא היה כסף למנהל', closed: '💤 היה סגור' }[x.kind]
  || `${x.kind === 'boss' ? `${BOSSES[x.boss].icon} המנהל` : '🙋 אתם'}: ${spot(s, x.place)}<br>נמכרו ${x.sold} מתוך ${x.made} כוסות, ${x.price} ₪ לכוס`);
// שחיקה: מה נשחק, בכמה, ומה מומלץ לעשות. here: רק המקום הזה, בלי פרסום
const DAYS = d => (d === 1 ? 'יום אחד' : d === 2 ? 'יומיים' : `${d} ימים`);
export function wearText(s, here) {
  const spots = (here ? [here] : E.places(s)).filter(L => E.tired(s, L)).map(L => `<b>שחיקה: ${L.icon} ${L.name}.</b> ${Math.round(E.tired(s, L) * 100)}% פחות אנשים. מומלץ לעבור למקום אחר ל${DAYS(E.restDays(s, L)).replace('יום אחד', 'יום')}`);
  if (here && E.soon(s, here)) spots.push(`<b>${here.icon} ${here.name}:</b> היום עוד אין שחיקה, אבל מחר היא תתחיל. כדאי לתכנן מעבר`);
  const ads = here ? [] : Object.keys(ADS).filter(k => E.adRest(s, k) && !s.ad).map(k => `<b>שחיקה: ${ADS[k].icon} ${ADS[k].name}.</b> מוסיף רק ${Math.round(E.adBoost(s, k) * 100)}% אנשים במקום ${ADS[k].boost * 100}%. מומלץ לחכות עוד ${DAYS(E.adRest(s, k))}, או לבחור פרסום אחר`);
  return [...spots, ...ads];
}
export const wearBox = (s, here) => wearText(s, here).map(t => `<p class="m-wear"><i>😴</i><span>${t}</span></p>`).join('');
// תל אביב: המחיר של הדוכן ממול
export const rivalText = s => (s.rival ? `🥊 הדוכן ממול מוכר היום ב־${s.rival} ₪. אם תהיו יקרים ממנו, ${Math.round(E.cityOf(s).rival * 100)}% מהאנשים ילכו אליו` : '');
const planText = (s, p) => `${E.places(s)[p.place].icon} ${E.places(s)[p.place].name}, ${p.cups} כוסות ב־${p.price} ₪`;
// המנהל עזב מקום שנשחק: אומרים את זה
const moved = (s, r) => { const L = E.places(s).find(x => x.id === s.log?.[0]?.place); return L && E.tired(s, L) && E.places(s)[r.plan.place] !== L ? `. עבר מקום, כי יש שחיקה: ${L.icon} ${L.name}` : ''; };
function status(s, r) {
  return { self: () => `<b>✓ תכננתם:</b> ${planText(s, r.plan)}`, boss: () => `<b>${BOSSES[s.boss.id].icon} המנהל מתכנן:</b> ${planText(s, r.plan)}. צפוי להרוויח כ־${num(r.gain)} ₪${moved(s, r)}`, rest: () => '<b>😴 המנהל לא פותח היום:</b> צפוי הפסד, אז הוא נח בלי שכר', poor: () => '<b>💸 סגור היום:</b> אין מספיק כסף למנהל', closed: () => '<b>💤 סגור היום,</b> אלא אם תתכננו או תבחרו מנהל' }[r.kind]();
}
// לפני שפותחים: מזהירים על דוכנים שיהיו סגורים בלי שהתכוונו
async function sure(n) {
  const idle = C.lineup(n).filter(r => r.kind === 'closed' || r.kind === 'poor'), many = idle.length > 1;
  return !idle.length || await dialog(`<h2>לפתוח את היום?</h2><p>${idle.map(r => city(r.id).name).join(', ')}: ${many ? 'הדוכנים סגורים' : 'הדוכן סגור'} היום ולא ${many ? 'ירוויחו' : 'ירוויח'} כלום.</p>`, ['פותחים', 'חזרה']) === 0;
}
const goButton = (n, rows) => { const open = rows.filter(r => r.plan); return `<button class="main" data-act="go" ${open.length || rows.some(r => r.kind === 'rest') ? '' : 'disabled'}>פותחים את היום<small>${open.length ? `${open.length} מתוך ${rows.length} דוכנים, מוציאים ${num(open.reduce((v, r) => v + r.out, C.projectsOut(n)))} ₪` : rows.some(r => r.kind === 'rest') ? 'כל הדוכנים נחים היום' : 'קודם נכנסים לדוכן'}</small></button>`; };

/* ---------- הוראות למנהל: מי, איפה וכמה כסף. ומיד רואים מה הוא יעשה היום ---------- */
async function orders(panel, n, id, changed) {
  const s = n.stands[id], x = city(id), pick = (key, list, on) => `<div class="b-pick">${list.map(([v, t]) => `<button data-act="${key}-${v}" class="${v === on ? 'on' : ''}" aria-pressed="${v === on}">${t}</button>`).join('')}</div>`;
  panel.scrollTop = 0;
  await screen(panel, () => {
    const b = s.boss, r = b && C.preview(n, id), rich = b?.budget && C.preview(n, id, { ...b, budget: 0 }), more = rich?.plan && rich.gain - (r.gain || 0) >= 10;
    return `<div class="b-wrap"><h2>${x.icon} המנהל ב${x.name}</h2>
      ${b ? `<div class="b-today ${r.kind}"><h3>${s.ready ? 'היום אתם מתכננים. אם תחזירו לו את הדוכן:' : 'מה הוא יעשה היום'}</h3><p>${r.kind === 'boss' ? `${planText(s, r.plan)}<br>צפוי להרוויח <b>כ־${num(r.gain)} ₪</b>, אחרי השכר שלו` : r.kind === 'rest' ? '😴 לא יפתח. בהוראות האלה צפוי הפסד, אז הוא נח בלי שכר' : '💸 לא יפתח. אין מספיק כסף להוראות האלה'}</p>${more ? `<p>💡 בלי הגבלת כסף היה צפוי להרוויח כ־${num(rich.gain)} ₪</p>` : ''}</div>` : ''}
      <h3>מי מנהל כשאתם לא מתכננים?</h3>
      <div class="c-bosses">${Object.entries(BOSSES).map(([k, v]) => `<button data-act="who-${k}" class="${b?.id === k ? 'on' : ''}" aria-pressed="${b?.id === k}"><i>${v.icon}</i><b>${v.name}</b>${v.wage} ₪ ליום<small>${Math.round(v.reach * 100)}% מהלקוחות<br>${v.slip ? `טועה במתכון ב־${v.slip * 100}% מהימים` : 'לא טועה במתכון'}</small></button>`).join('')}</div>
      <button data-act="who-none" class="soft ${b ? '' : 'on'}" aria-pressed="${!b}">💤 בלי מנהל, הדוכן סגור</button>
      ${b ? `<h3>איפה לעמוד?</h3>${pick('place', [['any', '🧠 שיבחר לבד'], ...E.places(s).map(L => [L.id, `${L.icon} ${L.name}`])], b.place || 'any')}${b.place ? wearBox(s, E.places(s).find(L => L.id === b.place)) : ''}${b.place && E.tired(s, E.places(s).find(L => L.id === b.place)) ? '<small>💡 קבעתם לו מקום, אז הוא יישאר שם. "שיבחר לבד" ייתן לו לעבור.</small>' : ''}
      <h3>כמה מותר להוציא ביום?</h3>${pick('budget', BUDGETS.map(v => [v, v ? `${v} ₪` : 'בלי הגבלה']), b.budget)}
      <small>הוא קובע לבד מתכון, כמות, מחיר ועובדים, ומחליף מקום כשיש שחיקה (אם נתתם לו לבחור). הוא לא מפרסם, לא מקבל הזמנות ולא קונה שדרוגים. ביום שאתם מתכננים הוא לא עובד ולא מקבל שכר.</small>` : ''}
      <div class="c-day"><button class="main" data-act="back">שמירה וחזרה</button></div></div>`;
  }, act => {
    if (act === 'back') { pop(2); return true; }
    const [, key, v] = act.match(/^(\w+)-(.+)$/);
    if (key === 'who') s.boss = v === 'none' ? null : { budget: 0, ...s.boss, id: v };
    if (key === 'place') s.boss.place = v === 'any' ? undefined : v;
    if (key === 'budget') s.boss.budget = +v;
    pop(5); changed();
  });
  panel.scrollTop = 0;
}

/* ---------- היומן: מה עשה כל דוכן בכל יום ---------- */
export async function journal(panel, n) {
  const was = panel.classList.contains('night'); let only = 'all';
  panel.classList.add('night'); panel.scrollTop = 0;
  await screen(panel, () => {
    const list = C.ids(n).filter(id => only === 'all' || id === only), all = list.flatMap(id => (n.stands[id].log || []).map(x => ({ ...x, id }))), days = [...new Set(all.map(x => x.day))].sort((a, b) => b - a);
    const mean = (id, kind, t) => { const v = C.average(n.stands[id], kind); return v.days ? `<small>${t}: ${v.days === 1 ? 'יום אחד' : `${v.days} ימים`}, בממוצע ${signed(v.profit)} ליום</small>` : ''; };
    return `<div class="n-top"><span>📒 היומן</span><span>עד ${LOG} ימים אחורה</span></div>
      ${C.ids(n).length > 1 ? `<div class="b-pick">${[['all', 'כל הדוכנים'], ...C.ids(n).map(id => [id, `${city(id).icon} ${city(id).name}`])].map(([v, t]) => `<button data-act="only-${v}" class="${v === only ? 'on' : ''}" aria-pressed="${v === only}">${t}</button>`).join('')}</div>` : ''}
      ${all.length ? `<div class="c-list">${list.map(id => `<div><i>${city(id).icon}</i><span><b>${city(id).name}</b>${mean(id, 'self', '🙋 אתם ניהלתם')}${mean(id, 'boss', '🧢 המנהל ניהל')}</span></div>`).join('')}</div>` : '<p class="n-say"><span>📒</span>היומן יתמלא אחרי היום הראשון.</p>'}
      ${days.map(d => { const rows = all.filter(x => x.day === d); return `<section class="b-log"><h3><span>יום ${d}</span>${signed(rows.reduce((v, x) => v + x.profit, 0))}</h3>${rows.map(x => `<div><i>${city(x.id).icon}</i><span><b>${city(x.id).name} ${SKIES[x.sky].icon}</b><small>${did(n.stands[x.id], x)}</small></span>${x.made === undefined ? '' : signed(x.profit)}</div>`).join('')}</section>`; }).join('')}
      <div class="n-go"><button class="main" data-act="back">חזרה</button></div>`;
  }, act => { pop(3); if (act === 'back') return true; only = act.slice(5); });
  if (!was) panel.classList.remove('night');
  panel.scrollTop = 0;
}

// כמה שדרוגים אפשר לקנות עכשיו
export const ready = (n, s) => { const cash = n.phase === 'morning' ? C.free(n, s.city) : n.cash, k = Object.keys(UPGRADES).filter(u => E.nextPrice(s, u) <= cash).length; return k ? ` <em aria-label="${k} שאפשר לקנות">${k}</em>` : ''; };

/* ---------- לוח הדוכנים: הבוקר של מי שיש לו כמה דוכנים. מחזיר עיר, 'shop-עיר', 'map' או 'go' ---------- */
export async function board(panel, hud, n, changed) {
  const app = document.getElementById('app'), save = () => { changed(); hud.innerHTML = netHud(n); };
  app.classList.add('on-map'); panel.scrollTop = 0; let out;
  for (;;) {
    hud.innerHTML = netHud(n);
    const act = await screen(panel, () => {
      const rows = C.lineup(n);
      return `<div class="b-wrap"><div class="b-tabs"><button class="soft" data-act="map">🗺️ מפה</button><button class="soft" data-act="log">📒 יומן</button><button class="soft" data-act="net">🏙️ הרשת</button></div>
      ${projectRows(n)}
      ${rows.map(r => { const s = n.stands[r.id], x = city(r.id), last = s.log?.[0];
        return `<section class="b-card"><div class="c-head"><h2>${x.icon} ${x.name}</h2>${starRow(C.starsIn(n, r.id))}</div>
        <p>${SKIES[s.forecast.sky].icon} ${s.forecast.temp}°${s.event ? ` · ${EVENTS[s.event.id].icon} ${EVENTS[s.event.id].name}` : ''}${last?.made !== undefined && last ? ` · אתמול ${signed(last.profit)}` : ''}</p>
        ${s.rival ? `<p class="c-note">${rivalText(s)}</p>` : ''}
        <p class="c-state ${r.kind}">${status(s, r)}</p>
        ${s.boss && !s.boss.place && r.kind !== 'self' ? '' : wearBox(s)}
        <div class="row"><button class="${r.kind === 'self' ? 'soft' : 'enter'}" data-act="enter-${r.id}">${r.kind === 'self' ? 'לשנות תוכנית' : '🙋 לתכנן בעצמי'}</button>${r.kind === 'self' && s.boss ? `<button class="soft" data-act="give-${r.id}">${BOSSES[s.boss.id].icon} להחזיר למנהל</button>` : `<button class="soft" data-act="boss-${r.id}">${s.boss ? `${BOSSES[s.boss.id].icon} הוראות למנהל` : '🧢 לבחור מנהל'}</button>`}</div><button class="b-shop" data-act="shop-${r.id}">🛒 שדרוגים לדוכן${ready(n, s)}</button></section>`; }).join('')}
      <div class="c-day">${goButton(n, rows)}</div></div>`;
    }, act => { if (act.startsWith('give-')) { n.stands[act.slice(5)].ready = false; save(); pop(3); return; } return act; });
    if (act === 'net') { await network(panel, n, save); continue; }
    if (act === 'log') { await journal(panel, n); continue; }
    if (act.startsWith('boss-')) { await orders(panel, n, act.slice(5), save); continue; }
    if (act === 'go' && !await sure(n)) continue;
    out = act.replace('enter-', ''); break;
  }
  app.classList.remove('on-map'); pop(6);
  return out;
}

/* ---------- שיפורים והלוואה ---------- */
export async function network(panel, n, changed) {
  const was = panel.classList.contains('night'); let bought = '';
  panel.classList.add('night'); panel.scrollTop = 0;
  for (;;) {
    const act = await screen(panel, () => { const cash = C.free(n); return `
      <div class="n-top"><span>🏙️ שיפורים לרשת</span><span>פנוי בקופה: <b>${num(cash)} ₪</b></span></div>
      <h3>שיפורים לכל הדוכנים, לתמיד</h3>
      <div class="n-shop">${Object.entries(PERKS).map(([k, u]) => { const lv = n.perks[k], price = C.nextPerk(n, k);
        return `<button data-act="${k}" ${!price || cash < price ? 'disabled' : ''} class="${price ? '' : 'own'} ${bought === k ? 'new' : ''}"><i class="n-icon">${u.icon}</i><b>${u.name}</b><small>${u.info}</small>${u.price.length > 1 ? `<span class="n-dots" role="img" aria-label="רמה ${lv} מתוך ${u.price.length}">${u.price.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>` : ''}<em>${price ? `${price} ₪` : '✓ יש'}</em></button>`; }).join('')}</div>
      <div class="c-list"><div><i>🏦</i><span><b>הלוואה</b><small>${n.loan ? `נשאר להחזיר ${num(n.loan)} ₪, ${LOAN.pay} ₪ בכל ערב` : `מקבלים ${LOAN.amount} ₪ ומחזירים ${LOAN.total} ₪, ${LOAN.pay} ₪ בכל ערב`}</small></span>${n.loan ? '' : '<button data-act="loan">לקחת</button>'}</div>
      <div><i>📅</i><span><b>החודש הרווחנו ${num(n.month)} ₪</b><small>${n.best === null ? `סיכום ושיא בכל ${MONTH} ימים` : `החודש הכי טוב: ${num(n.best)} ₪`}</small></span></div></div>
      <div class="n-go"><button class="main" data-act="back">חזרה</button></div>`; },
    act => { bought = ''; if (PERKS[act]) { if (C.buyPerk(n, act)) { bought = act; happy(); changed(); } return; } if (act === 'loan') { C.borrow(n); coin(); changed(); return; } return act; });
    pop(2); if (!was) panel.classList.remove('night'); return;
  }
}

/* ---------- המפה: מחזירה עיר שנכנסים אליה, 'go' כדי לפתוח את היום, או 'board' ללוח הדוכנים ---------- */
export async function map(panel, hud, n, changed) {
  const app = document.getElementById('app'), save = () => { changed(); show(); };
  app.classList.add('on-map');
  // קודם דוכן שעוד צריך תכנון
  let pick = C.lineup(n).find(r => r.kind === 'closed' || r.kind === 'poor')?.id || (n.stands[n.watch] ? n.watch : C.ids(n)[0]) || 'home', out;
  const show = () => { hud.innerHTML = netHud(n); }, BADGE = { self: '✓', rest: '😴', poor: '💸', closed: '💤' };
  for (;;) {
    show();
    const act = await screen(panel, () => {
      const rows = C.lineup(n), row = id => rows.find(r => r.id === id), x = city(pick), s = n.stands[pick], r = row(pick);
      const goals = E.goals({ city: pick }), have = C.starsIn(n, pick), goal = goals[Math.min(have, 2)], price = C.setup(n);
      return `<div class="c-map">${TERRAIN}${CITIES.map(x => { const [l, t] = AT[x.id], s = n.stands[x.id], k = C.starsIn(n, x.id), r = row(x.id);
        return `<button data-act="city-${x.id}" class="${s ? 'mine' : ''} ${x.id === pick ? 'on' : ''}" style="left:${l}%;top:${t}%" aria-pressed="${x.id === pick}" aria-label="${x.name}${s ? ', יש לכם דוכן' : ''}"><i>${x.icon}</i><b>${x.name}</b>${k ? `<s aria-hidden="true">${'⭐'.repeat(k)}</s>` : ''}${r ? `<em class="${r.kind}">${SKIES[s.forecast.sky].icon}${s.event ? EVENTS[s.event.id].icon : ''} ${r.kind === 'boss' ? BOSSES[s.boss.id].icon : BADGE[r.kind]}</em>` : ''}</button>`; }).join('')}</div>
      <div class="c-card"><div class="c-head"><h2>${x.icon} ${x.name}</h2>${starRow(have)}</div>
      ${s ? `<p>${SKIES[s.forecast.sky].icon} ${s.forecast.temp}°${s.event ? ` · ${EVENTS[s.event.id].icon} ${EVENTS[s.event.id].name}` : ''}</p><p class="c-state ${r.kind}">${status(s, r)}</p>
      <div class="c-goal"><small>${have < 3 ? `הרווח בעיר: ${num(s.earned)} מתוך ${num(goal)} ₪ לכוכב הבא` : `כל הכוכבים! הרווח בעיר: ${num(s.earned)} ₪`}</small><div class="n-bar gold"><i style="--to:${Math.min(1, Math.max(0, s.earned) / goal)}"></i></div></div>
      <div class="row"><button class="${r.kind === 'self' ? 'soft' : 'enter'}" data-act="enter">${r.kind === 'self' ? 'לשנות תוכנית' : '🍋 להיכנס לדוכן'}</button><button class="soft" data-act="boss">${s.boss ? `${BOSSES[s.boss.id].icon} הוראות למנהל` : '🧢 לבחור מנהל'}</button></div>`
      : `<p>${x.info}</p><button class="enter" data-act="build" ${C.canOpen(n, pick) ? '' : 'disabled'}>${price ? `לפתוח דוכן, ${num(price)} ₪` : 'לפתוח כאן את הדוכן הראשון'}</button>${price && !C.canOpen(n, pick) ? `<p class="m-limit">צריך ${num(price + 20)} ₪ פנויים. עכשיו יש ${num(C.free(n))}.</p>` : ''}`}
      ${rows.length ? projectRows(n) : ''}
      ${rows.length ? `<div class="c-day"><button class="net" data-act="net" aria-label="שיפורים לכל הרשת והלוואה">🏙️<small>הרשת</small></button>${rows.length > 1 ? '<button class="main" data-act="board">📋 ללוח הדוכנים</button>' : goButton(n, rows)}</div>` : ''}</div>`;
    }, act => { if (act.startsWith('city-')) { pick = act.slice(5); pop(4); return; } return act; });
    if (act === 'net') { await network(panel, n, save); continue; }
    if (act === 'boss') { await orders(panel, n, pick, save); continue; }
    if (act === 'build') { if (C.openStand(n, pick)) { happy(); save(); } else continue; }
    if (act === 'go' && !await sure(n)) continue;
    out = act === 'go' || act === 'board' || isProject(act) ? act : pick; break;
  }
  app.classList.remove('on-map'); pop(6);
  return out;
}
