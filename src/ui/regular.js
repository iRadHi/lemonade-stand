// המצב הרגיל: בוקר, יום, ערב. החוקים ב-rules/economy.js
import * as E from '../rules/economy.js';
import * as C from '../rules/chain.js';
import { SKIES, CITIES, MONTH, UPGRADES, LIMITS, ADS, EVENT, EVENTS, WAGE, PRICES, BOSSES } from '../rules/data.js';
import { load, save } from '../save.js';
import { pop, coin, happy } from '../audio.js';
import { screen, dialog, num, el, refresh } from './dom.js';
import { map, board, journal, did, network, city, netHud, rivalText, ready, wearBox } from './cities.js';
import { project, projectRows, isProject, groveNews, truckNews, factoryNews, festivalShow, dealShow } from './projects.js';

const SAY = {
  perfect: '😍 מושלם!', lemonHigh: '😖 חמוץ מדי!', lemonLow: '😕 חסר לימון', sugarHigh: '😝 מתוק מדי!', sugarLow: '😕 לא מספיק מתוק',
  iceHigh: '🥶 יותר מדי קרח', iceLow: '😓 פושר...', pricey: '💸 יקר לי', soldout: '😢 נגמר?!', queue: '😤 התור ארוך'
};
const HINT = {
  good: 'יום מצוין! אפשר לנסות מחיר קצת יותר גבוה, או מקום חדש.',
  none: 'לא הכנתם לימונדה היום, אז לא היה מה למכור.',
  lemonHigh: 'היה חמוץ מדי.', lemonLow: 'היה חסר לימון.', sugarHigh: 'היה מתוק מדי.', sugarLow: 'היה חסר סוכר.', iceHigh: 'היה יותר מדי קרח לחום של היום.', iceLow: 'הלימונדה הייתה פושרת, חסר קרח.'
};
const hintText = r => ({
  soldout: `${r.soldout} לקוחות הלכו כי נגמרה הלימונדה. כדאי להכין יותר.`,
  pricey: `${r.pricey} אנשים אמרו שיקר להם. אולי להוריד מעט את המחיר?`,
  left: `נשארו ${r.left} כוסות. מחר אפשר להכין פחות, או למשוך יותר אנשים.`
}[r.hint] || HINT[r.hint] + (/High|Low/.test(r.hint) ? ' מחר נראה לכם מתכון מדויק למקום הזה.' : ''));

// מה שקנו, כמו שרואים אותו בעולם. רואים רק עובדים שקיבלו שכר היום, גם כשהמנהל החליט כמה יבואו
export const gearOf = s => ({ ...Object.fromEntries(Object.keys(UPGRADES).map(k => [k, E.level(s, k)])), helper: s.phase === 'morning' ? E.staff(s) : (s.report?.wage || 0) / WAGE });
export const iconsOf = s => Object.keys(s.up).map(k => UPGRADES[k].icon);
const shekel = v => `${+v.toFixed(2)} ₪`;

// הרשת. מי ששיחק בעונות נפרדות מקבל רשת מהעונה, מהכוכבים ומהשיא שלו
export const loadNet = () => { const n = load('net'); return n ? C.revive(n) : C.migrate(load('regular'), load('chain'), load('best')); };

// כל השדרוגים של דוכן אחד
const shelf = (s, cash, bought) => `<div class="n-shop">${Object.entries(UPGRADES).map(([k, u]) => {
  const lv = E.level(s, k), price = E.nextPrice(s, k), dots = u.price.length > 1 ? `<span class="n-dots" role="img" aria-label="רמה ${lv} מתוך ${u.price.length}">${u.price.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>` : '';
  return `<button data-act="${k}" ${!price || cash < price ? 'disabled' : ''} class="${price ? '' : 'own'} ${bought === k ? 'new' : ''}"><i class="n-icon">${u.icon}</i><b>${u.name}</b><small>${u.info}</small>${dots}<em>${price ? `${price} ₪` : '✓ יש'}</em></button>`;
}).join('')}</div>`;

export async function regular(world, panel, hud, toMap) {
  const n = loadNet(), keep = () => save('net', n);
  let s;          // הדוכן שמסתכלים עליו עכשיו
  const use = id => { s = n.stands[id]; };
  const showHud = (cash = n.cash, rep = s.rep) => { hud.innerHTML = `<span>🪙 <b>${num(cash)}</b> ₪</span><span>💛 <b>${Math.round(rep)}</b></span><span>📅 יום <b>${n.day}</b></span>`; };
  const gear = () => world.gear(gearOf(s));
  const dress = () => { gear(); world.place(E.places(s)[s.plan.place].id); world.size(E.level(s, 'stand')); world.view(n.phase); world.level(1); world.weather(n.phase === 'morning' ? s.forecast.sky : s.weather.sky); world.stand(iconsOf(s)); };

  // העגלה בשורה העליונה: תמיד באותו מקום, מכל מסך, לכל הדוכנים. נסתרת רק כשהיום רץ
  const cart = document.querySelector('.cart');
  cart.onclick = () => {
    let id = s?.city || C.ids(n)[0], bought = '';
    const d = el('modal cart-box', '', 'dialog'), cash = () => (n.phase === 'morning' ? C.free(n, id) : n.cash);
    const show = () => { d.innerHTML = `<div class="n-top"><span>🛒 שדרוגים: ${city(id).name}</span><span>🪙 <b>${num(cash())} ₪</b></span></div>
      ${C.ids(n).length > 1 ? `<div class="b-tabs">${C.ids(n).map(x => `<button class="soft ${x === id ? 'on' : ''}" data-at="${x}" aria-pressed="${x === id}" aria-label="${city(x).name}">${city(x).icon}${ready(n, n.stands[x])}</button>`).join('')}</div>` : ''}
      ${shelf(n.stands[id], cash(), bought)}<button class="main wide" data-at="close">סגירה</button>`; };
    d.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.at === 'close') { d.close(); return; }
      bought = '';
      if (b.dataset.at) { id = b.dataset.at; pop(4); } else if (C.buyUpgrade(n, n.stands[id], b.dataset.act)) { bought = b.dataset.act; happy(); }
      show();
    };
    d.onclose = () => { d.remove(); if (s) { if (n.phase === 'morning') C.enter(n, s.city); gear(); world.size(E.level(s, 'stand')); world.stand(iconsOf(s)); } keep(); hud.querySelector('b').textContent = num(n.cash); refresh(); };
    pop(3); show(); document.body.append(d); d.showModal();
  };

  for (;;) {
    keep(); world.clear();
    if (n.phase === 'morning') { await planDay(); cart.hidden = true; const crowds = C.openDay(n); keep(); if (n.watch) { use(n.watch); await day(crowds); }
      if (n.report.truck) await festivalShow(world, panel, hud, n);
      if (n.report.factory?.end) await dealShow(world, panel, hud, n); }
    use(n.watch || C.ids(n)[0]); world.clear(); dress(); showHud();
    await evening();
    if (C.monthEnds(n)) await monthEnd();
    C.nextDay(n);
  }

  // דוכן אחד: ישר לתכנון שלו. כמה דוכנים: דרך לוח הדוכנים, עד שפותחים את היום. בתכנון אפשר לעבור ישר לדוכן אחר
  async function planDay() {
    const many = () => C.ids(n).length > 1;
    let at = toMap || !C.ids(n).length ? 'map' : many() ? 'board' : C.ids(n)[0];
    toMap = false;
    let from = at === 'board' ? 'board' : 'map';
    // בוקר של פסטיבל או של חוזה חדש: קודם בוחרים
    const first = [C.mustChoose(n) && 'truck', C.mustSign(n) && 'factory'].filter(Boolean); at = first.shift() || at;
    for (;;) {
      if (at === 'go') return;
      cart.hidden = !C.ids(n).length;
      if (isProject(at)) { await project(at, world, panel, hud, n, keep); at = first.shift() || from; continue; }
      if (at === 'map' || at === 'board') { from = at; at = await (at === 'map' ? map : board)(panel, hud, n, keep); continue; }
      if (at.startsWith('shop-')) { use(at.slice(5)); await morningShop(); at = 'board'; continue; }
      const id = at;
      use(id); C.enter(n, id); world.clear(); dress(); showHud(); panel.scrollTop = 0; keep();
      const act = await morning();
      if (act === 'open') { s.ready = true; n.watch = id; keep(); if (!many()) return; }
      at = act.startsWith('stand-') ? act.slice(6) : many() ? 'board' : 'map';
    }
  }

  // החנות בבוקר: אותו מסך כמו בערב
  async function morningShop() { C.enter(n, s.city); world.clear(); dress(); showHud(); panel.classList.add('night'); panel.scrollTop = 0; await shop(); panel.classList.remove('night'); keep(); }

  /* ---------- בוקר ---------- */
  async function morning() {
    const p = s.plan, f = s.forecast;
    if (E.needsAnswer(s)) await ask();
    let recipe = false;          // צעד ראשון: מקום ופרסום. צעד שני: מתכון וכוסות
    const step = (key, icon, title, unit, by = 1) => {
      const label = title.split(' <')[0];
      const [a, b] = key === 'cups' ? [0, E.maxCups(s)] : LIMITS[key];
      return `<div class="step"><span class="s-label">${icon} ${title}</span><div class="s-row"><button data-act="${key}-${by}" aria-label="עוד ${label}" ${p[key] >= b ? 'disabled' : ''}>+</button><output>${p[key]}${unit || ''}${key in PRICES ? cost(key) : ''}</output><button data-act="${key}--${by}" aria-label="פחות ${label}" ${p[key] <= a ? 'disabled' : ''}>−</button></div></div>`;
    };
    // מחיר של מצרך, עם חץ כשהוא לא המחיר הרגיל
    const cost = k => { const v = E.prices(s)[k], d = v - E.basePrices(s)[k]; return `<small class="price ${d > 0.001 ? 'up' : d < -0.001 ? 'down' : ''}">${d > 0.001 ? '▲ ' : d < -0.001 ? '▼ ' : ''}${shekel(v)}</small>`; };
    // מה השתנה במחירים מאז אתמול
    const news = () => {
      const m = E.priceMoves(s); if (!m.length) return '';
      const up = m.some(x => x.to > x.from), all = m.length === Object.keys(PRICES).length && m.every(x => Math.abs(x.to / x.from - m[0].to / m[0].from) < 0.001), name = { lemon: 'לימון', sugar: 'סוכר', ice: 'קרח', cup: 'כוס ריקה' };
      const text = all ? (up ? 'כל המצרכים חזרו למחיר הרגיל: המבצע של הספק נגמר' : s.cheap ? 'כל המצרכים בחצי מחיר: המבצע של הספק' : 'כל המצרכים הוזלו: הספק של הרשת') : m.map(x => `${name[x.id]} ${x.to > x.from ? 'עלה' : 'ירד'} מ־${shekel(x.from)} ל־${shekel(x.to)}`).join(', ');
      return `<p class="m-news ${up ? 'up' : 'down'}"><i>${up ? '📈' : '📉'}</i>${text}</p>`;
    };
    // הדרך מהקופה למספר הכוסות: כל מה שיורד לפני שקונים מצרכים
    const budget = unit => {
      const L = E.places(s)[p.place], ad = E.adCost(s), k = E.staff(s), left = E.forGoods(s), others = n.cash - s.cash;
      const out = [[others, '🏙️ דוכנים אחרים'], [L.rent, `${L.icon} שכירות`], [ad, ad && `${ADS[p.ad].icon} פרסום`], [E.wages(s), `🧑‍🍳 שכר${k > 1 ? ` ל־${k}` : ''}`]].filter(r => r[0]);
      return `<div class="m-budget"><span>🪙 בקופה<b>${num(n.cash)} ₪</b></span>${out.map(([v, t]) => `<span class="out">${t}<b><bdi dir="ltr">−${num(v)}</bdi> ₪</b></span>`).join('')}${out.length ? `<span class="left">נשאר למצרכים<b>${num(left)} ₪</b></span>` : ''}<p>${num(left)} ₪ לפי ${unit.toFixed(2)} ₪ לכוס = כסף ל־<b>${E.affordable(s)} כוסות</b></p></div>`;
    };
    // למה אי אפשר להכין יותר
    const limit = () => {
      const max = E.maxCups(s), cap = E.capacity(s), own = E.level(s, 'helper'), off = own - E.staff(s), home = (s.crew ?? own) - E.staff(s);
      if (home > 0) return `💰 יש כסף ל־${max} כוסות, אז ${home === 1 ? 'עובד אחד נח היום, בלי שכר' : `${home} עובדים נחים היום, בלי שכר`}.`;
      if (max < cap) return `💰 יש כסף רק ל־${max} כוסות. הדוכן יכול להכין ${cap}.`;
      if (p.cups < cap) return '';
      if (off) return `🧑‍🍳 זה המקסימום בלי ${off === 1 ? 'העובד שבחופש' : 'העובדים שבחופש'}.`;
      return ['juicer', 'helper', 'stand'].some(k => E.nextPrice(s, k)) ? '🥤 זה המקסימום. מסחטה, עובד או דוכן גדול יוסיפו.' : '';
    };
    for (;;) { const act = await screen(panel, () => {
      const unit = E.unitCost(p, s), gain = p.price - unit, L = E.places(s)[p.place], own = E.level(s, 'helper'), order = E.ordered(s), w = E.weatherAt(L, f), tip = E.advice(s, L, f), why = recipe && limit(), exact = p.lemon === tip.lemon && p.sugar === tip.sugar && p.ice === tip.ice;
      if (!recipe) return `
        ${C.ids(n).length > 1 ? `<div class="b-tabs">${C.ids(n).map(id => `<button data-act="stand-${id}" class="soft ${id === s.city ? 'on' : ''}" aria-pressed="${id === s.city}" aria-label="${city(id).name}">${city(id).icon}${C.ids(n).length < 4 || id === s.city ? ` ${city(id).name}` : ''}${n.stands[id].ready ? ' ✓' : ''}</button>`).join('')}</div>` : ''}
        <div class="forecast"><span class="big-icon">${SKIES[f.sky].icon}</span><div><b>${SKIES[f.sky].name}, ${f.temp}°</b><small>${E.cityOf(s).icon} ${E.cityOf(s).name}. ${s.day === 1 ? 'היום הראשון: התחזית בטוחה' : `התחזית נכונה ב־${Math.round(E.truth(s) * 100)}% מהימים`}</small></div><button class="b-shop" data-act="shop">🛒 שדרוגים${ready(n, s)}</button></div>
        <div class="places">${E.places(s).map((L, i) => { const open = E.placeOpen(s, i), low = Math.round(E.tired(s, L) * 100); return `<button data-act="place-${i}" class="${i === p.place ? 'on' : ''}" aria-pressed="${i === p.place}" ${open ? '' : 'disabled'}>${L.icon} ${L.name}<small>${open ? (L.rent ? `שכירות ${L.rent} ₪` : 'חינם') : `🔒 צריך ${L.rent + 20} ₪`}</small>${low ? `<small class="tired">😴 <bdi dir="ltr">−${low}%</bdi> אנשים</small>` : ''}</button>`; }).join('')}</div>
        ${wearBox(s, L)}
        ${s.event ? `<p class="m-event"><i>${EVENTS[s.event.id].icon}</i><span><b>${EVENTS[s.event.id].name}</b> ${eventText()}</span></p>` : ''}
        ${s.rival ? `<p class="m-news">${rivalText(s)}</p>` : ''}
        ${s.event?.id === 'lemons' || (s.event?.id === 'deal' && s.event.yes) ? '' : news()}
        <div class="m-ads"><span>📣 פרסום</span>${s.ad ? `<b>${ADS[s.ad.id].icon} ${ADS[s.ad.id].name} עובד ${s.ad.left === 1 ? 'היום, יום אחרון' : `עוד ${s.ad.left} ימים`}</b>` : Object.entries(ADS).map(([k, a]) => `<button data-act="ad-${k}" class="${p.ad === k ? 'on' : ''}" aria-pressed="${p.ad === k}" ${E.canAdvertise(s, k) ? '' : 'disabled'}>${a.icon} ${a.name}<small class="${E.adBoost(s, k) < a.boost ? 'tired' : ''}">+${Math.round(E.adBoost(s, k) * 100)}% אנשים<br>${a.days > 1 ? `${a.days} ימים` : 'יום אחד'}</small><em>${a.price} ₪</em></button>`).join('')}</div>
        ${C.ids(n).length === 1 && C.free(n) >= C.setup(n) + 20 ? `<p class="m-news down"><i>🗺️</i>יש מספיק כסף לדוכן בעיר נוספת, ב־${C.setup(n)} ₪. פותחים אותו במפה.</p>` : ''}
        ${Object.keys(ADS).filter(k => !s.ad && E.adRest(s, k)).length ? `<small class="m-units">😴 שחיקה בפרסום: ${Object.keys(ADS).filter(k => E.adRest(s, k)).map(k => `${ADS[k].name} יחזור לכוחו בעוד ${E.adRest(s, k)} ימים`).join(', ')}</small>` : ''}
        <div class="n-go"><button class="shop-go" data-act="map">${C.ids(n).length > 1 ? '📋 הדוכנים' : '🗺️ מפה'}</button><button class="main" data-act="recipe">למתכון ולמחיר</button></div>`;
      return `
        <div class="m-where"><button class="soft" data-act="back">→ חזרה</button><span><b>${L.icon} ${L.name}</b> ${SKIES[w.sky].icon} ${w.temp}°${L.indoor ? ' ממוזג' : ''}${p.ad || s.ad ? ` ${ADS[p.ad || s.ad.id].icon}` : ''}${s.event ? ` ${EVENTS[s.event.id].icon}` : ''}</span></div>
        <div class="m-tip ${tip.sure ? 'sure' : ''}"><span><b>${tip.sure ? 'מה שאוהבים כאן' : 'מה ששמענו על המקום'}</b><small>${tip.sure ? `הטעם קבוע עד סוף החודש. הקרח לפי ${w.temp}°` : 'בערך. אחרי יום אחד כאן נדע בדיוק'}</small></span><button class="soft" data-act="tip" ${exact ? 'disabled' : ''}>${exact ? '✓ מוכן' : `🍋${tip.lemon} 🥄${tip.sugar} 🧊${tip.ice}`}</button></div>
        ${news()}
        ${s.rival ? `<p class="m-news ${E.pricier(s, p.price) ? 'up' : 'down'}">${rivalText(s)}</p>` : ''}
        <div class="steps three">${step('lemon', '🍋', 'לימון')}${step('sugar', '🥄', 'סוכר')}${step('ice', '🧊', 'קרח')}</div>
        <small class="m-units">לימון וסוכר לקנקן של 8 כוסות, קרח לכל כוס. כוס ריקה: ${shekel(E.prices(s).cup)}</small>
        <div class="steps two">${step('cups', '🥤', `כוסות <small>עד ${E.maxCups(s)}</small>`, '', 5)}${step('price', '🏷️', 'מחיר', ' ₪')}</div>
        ${budget(unit)}
        ${C.harvest(n) ? `<p class="m-news down"><i>🌳</i>הפרדס ייתן לדוכנים היום עד ${num(C.harvest(n))} לימונים. בערב יחזור הכסף על הלימונים שבכוסות שנמכרו.</p>` : ''}
        ${why ? `<p class="m-limit">${why}</p>` : ''}
        ${own ? `<div class="m-staff"><span>🧑‍🍳 עובדים היום <small>${WAGE} ₪ ליום לכל אחד</small></span><button data-act="staff--1" aria-label="פחות עובדים" ${E.staff(s) ? '' : 'disabled'}>−</button><output>${E.staff(s)}</output><button data-act="staff-1" aria-label="עוד עובדים" ${E.canHire(s) ? '' : 'disabled'}>+</button></div>` : ''}
        ${order ? `<p class="m-order ${p.cups < order ? 'bad' : ''}">🎂 ${p.cups < order ? `להזמנה צריך ${order} כוסות!` : `${order} כוסות להזמנה, ${p.cups - order} למכירה`}</p>` : ''}
        <div class="calc"><span>כוס עולה <b>${unit.toFixed(2)} ₪</b></span><span>${gain >= 0 ? 'רווח' : 'הפסד'} לכוס <b class="${gain >= 0 ? 'plus' : 'minus'}">${Math.abs(gain).toFixed(2)} ₪</b></span><span>משלמים עכשיו <b>${num(Math.round(p.cups * unit) + L.rent + E.adCost(s) + E.wages(s))} ₪</b></span></div>
        <button class="main wide" data-act="open">${C.ids(n).length > 1 ? 'התוכנית מוכנה' : 'פותחים את הדוכן!'}</button>`;
    }, act => {
      if (act === 'open') { happy(); return act; }
      if (act === 'map') { pop(2); return act; }
      if (act === 'shop') { pop(3); return act; }
      if (act.startsWith('stand-')) { if (act.slice(6) === s.city) return; pop(4); return act; }
      if (act === 'recipe' || act === 'back') { recipe = act === 'recipe'; pop(3); panel.scrollTop = 0; return; }
      if (act === 'tip') { const { lemon, sugar, ice } = E.advice(s, E.places(s)[p.place], f); Object.assign(p, { lemon, sugar, ice }); E.refit(s); gear(); keep(); pop(6); return; }
      if (act.startsWith('ad-')) { const k = act.slice(3); p.ad = p.ad === k ? null : k; E.refit(s); gear(); keep(); pop(4); return; }
      const m = act.match(/^(\w+)-(-?\d+)$/);
      if (m[1] === 'place') { p.place = +m[2]; world.place(E.places(s)[p.place].id); } else p[m[1]] += +m[2];
      if (m[1] === 'cups') s.want = Math.min(p.cups, E.maxCups(s));
      if (m[1] === 'staff') s.crew = p.staff;
      E.refit(s); keep(); gear(); pop(p[m[1]] % 9);
    });
    if (act !== 'shop') return act; await morningShop(); }
  }

  function placeName(id) { const L = E.places(s).find(x => x.id === id); return `${L.icon} ${L.name}`; }
  function eventText() {
    const e = s.event;
    return {
      lemons: `לימון עולה היום ${shekel(E.prices(s).lemon)}, פי ${EVENT.lemon} מהרגיל.`, bus: `עוד ${EVENT.bus} אנשים היום: ${placeName(e.place || E.places(s)[0].id)}`,
      order: e.yes ? `${e.cups} כוסות תמורת ${e.pay} ₪` : 'ויתרתם על ההזמנה', critic: 'היא טועמת היום. מתכון מדויק יעלה את המוניטין!',
      rival: `חצי מהאנשים הולכים אליו: ${placeName(e.place || E.places(s)[0].id)}`, deal: e.yes ? 'המצרכים בחצי מחיר!' : 'ויתרתם על המבצע'
    }[e.id];
  }
  // אירועים שצריך להחליט עליהם לפני התכנון
  async function ask() {
    const e = s.event, order = e.id === 'order', can = E.capacity(s);
    const text = order ? `<p>מזמינים <b>${e.cups} כוסות</b> להיום, ומשלמים <b>${e.pay} ₪</b> (${(e.pay / e.cups).toFixed(0)} ₪ לכוס).</p><p>אתם יכולים להכין עד ${can} כוסות. אם לא תכינו מספיק, לא תקבלו תשלום והמוניטין ירד ב־${EVENT.fail}.</p>`
      : `<p>הספק מציע: משלמים עכשיו <b>${e.price} ₪</b>, וכל המצרכים בחצי מחיר לשלושה ימים.</p><p>משתלם רק אם מכינים הרבה כוסות.</p>`;
    pop(5);
    C.answer(n, s, await dialog(`<div class="e-icon">${EVENTS[e.id].icon}</div><h2>${EVENTS[e.id].name}</h2>${text}`, [order ? 'מקבלים!' : 'קונים!', 'לא הפעם']) === 0);
    keep(); showHud();
  }

  /* ---------- יום: מציגים את מה שהחוקים כבר חישבו. כמה דוכנים: לוח חי של כולם, ונגיעה בשורה מעבירה אליו את המצלמה ---------- */
  function day(crowds) {
    const SEC = 45, all = Object.entries(crowds).map(([id, list]) => {
      const st = n.stands[id], r = st.report;
      return { id, st, r, list, next: 0, sold: 0, stock: r.made - (r.given || 0), every: Math.max(1, Math.ceil(list.length / 28)), spent: r.cost + r.rent + r.ad + r.wage + r.boss - (r.orderPay || 0) };
    });
    const dash = all.length > 1, walkers = [], $ = q => panel.querySelector(q);
    let cur = all.find(x => x.id === n.watch), speed = 1, skip = false;
    const sky = st => `${SKIES[st.weather.sky].icon} ${st.weather.temp}°`, wrong = s.weather.sky !== s.forecast.sky || Math.abs(s.weather.temp - s.forecast.temp) > 3;
    const buttons = '<button class="soft speed" aria-pressed="false">×2 מהר</button><button class="soft skip">לערב</button>';
    panel.innerHTML = dash
      ? `<div class="forecast"><div><small>הרשת, עד עכשיו</small><b class="d-sum" id="d-sum"></b></div>${buttons}</div><div class="bar"><i></i></div>
      <div class="d-rows">${all.map(x => `<button data-row="${x.id}"><i>${city(x.id).icon}</i><span><b>${city(x.id).name}</b> <small>${sky(x.st)} ${x.r.boss ? BOSSES[x.st.boss.id].icon : '🙋'}</small><em class="d-stock"><u></u></em><small class="d-say">&nbsp;</small></span><span class="d-num"><b></b><small></small></span></button>`).join('')}</div>
      <p class="quote">נוגעים בדוכן כדי לראות אותו</p>`
      : `<div class="forecast"><span class="big-icon">${SKIES[s.weather.sky].icon}</span><div><b>${C.ids(n).length > 1 ? `${E.cityOf(s).name}: ` : ''}${SKIES[s.weather.sky].name}, ${s.weather.temp}°</b><small>${wrong ? 'התחזית טעתה היום!' : 'בדיוק כמו בתחזית'}</small></div>${buttons}</div>
      <div class="bar"><i></i></div><div class="live"><span>🥤 נמכרו<b id="d-sold">0</b></span><span>📦 נשארו<b id="d-left">${cur.stock}</b></span><span>🪙 הכנסות<b id="d-in">0</b></span></div><p class="quote" aria-live="polite">נוגעים בלקוח כדי לשמוע מה הוא חושב</p>`;
    const fast = $('.speed'), bar = $('.bar i'), quote = $('.quote'), base = n.report.before - n.report.out + all.reduce((v, x) => v + (x.r.orderPay || 0), 0);
    fast.onclick = () => { speed = speed === 1 ? 2 : 1; world.speed(speed); fast.classList.toggle('on', speed === 2); fast.setAttribute('aria-pressed', speed === 2); };
    $('.skip').onclick = () => { skip = true; };
    const income = () => all.reduce((v, x) => v + x.sold * x.r.price, 0);
    const show = x => {
      if (dash) {
        const row = $(`[data-row=${x.id}]`), left = x.stock - x.sold, gain = x.sold * x.r.price - x.spent;
        row.querySelector('u').style.transform = `scaleX(${x.stock ? left / x.stock : 0})`; row.classList.toggle('out', !left);
        row.querySelector('.d-num b').textContent = money(gain); row.querySelector('.d-num b').className = gain < 0 ? 'minus' : 'plus';
        row.querySelector('.d-num small').textContent = left ? `נמכרו ${x.sold} מתוך ${x.stock}` : 'הכול נמכר!';
        const sum = all.reduce((v, y) => v + y.sold * y.r.price - y.spent, 0); $('#d-sum').textContent = money(sum); $('#d-sum').classList.toggle('minus', sum < 0);
      } else { $('#d-sold').textContent = x.sold; $('#d-left').textContent = x.stock - x.sold; $('#d-in').textContent = num(x.sold * x.r.price); }
      if (x === cur) world.level(x.stock ? (x.stock - x.sold) / x.stock : 0);
      showHud(base + income(), cur.r.repBefore);
    };
    const count = (x, c) => { if (c.result === 'sold') { x.sold++; show(x); } };
    // המצלמה עוברת לדוכן אחר. מי שעמד בתור בדוכן הקודם נספר מיד
    const look = x => {
      for (const k of walkers) if (!k.done) count(cur, k.c);
      walkers.length = 0; cur = x; n.watch = x.id; use(x.id); world.clear(); dress(); world.view('day'); show(x);
      panel.querySelectorAll('[data-row]').forEach(b => { b.classList.toggle('on', b.dataset.row === x.id); b.setAttribute('aria-pressed', b.dataset.row === x.id); });
    };
    panel.querySelectorAll('[data-row]').forEach(b => { b.onclick = () => { if (b.dataset.row !== cur.id) { pop(4); look(all.find(x => x.id === b.dataset.row)); } }; });
    all.forEach(show); look(cur);
    return new Promise(done => {
      let t = 0, last = performance.now();
      (function frame(now) {
        if (skip) { world.speed(1); return done(); }
        t += Math.min(0.25, (now - last) / 1000) * speed * (import.meta.env.DEV && window.TEST_SPEED || 1); last = now;
        for (const x of all) while (x.next < x.list.length && t >= x.next / x.list.length * SEC) {
          const c = x.list[x.next], shown = x.next % x.every === 0;
          if (shown && dash) $(`[data-row=${x.id}] .d-say`).textContent = SAY[c.say];
          if (shown && x === cur) {
            const w = world.walker(), sayIt = SAY[c.say];
            w.el.onclick = () => { quote.textContent = `"${sayIt}"`; w.bubble(sayIt, c.result === 'sold' ? 'ok' : 'bad'); };
            walkers.push({ w, c, from: t, stop: c.result === 'sold' ? 3.5 : 1.3 });
          } else count(x, c);
          x.next++;
        }
        for (let i = walkers.length - 1; i >= 0; i--) {
          const k = walkers[i], age = t - k.from, at = 2.6, tally = () => { k.done = true; count(cur, k.c); };
          k.w.at(age < at ? age / at / 2 : age < at + k.stop ? 0.5 : 0.5 + (age - at - k.stop) / at / 2);
          // בדוכן: מוזגים, משלמים, שותים ומגיבים. מי שלא קנה מגיב מיד
          const buys = k.c.result === 'sold', do1 = (step, when, f) => { if (age > at + when && (k.step || 0) < step) { k.step = step; f(); } };
          if (buys) { do1(1, 0, () => k.w.serve()); do1(2, 1.35, () => { k.w.pay(); coin(); tally(); }); do1(3, 1.6, () => k.w.drink(k.c.say !== 'perfect' ? 'bad' : k.c.sat > 85 ? 'love' : 'ok')); }
          do1(4, buys ? 2.55 : 0.15, () => { if (!buys) { tally(); k.w.react('bad'); } k.w.bubble(SAY[k.c.say], buys ? 'ok' : 'bad'); });
          if (age > at * 2 + k.stop) { k.w.remove(); walkers.splice(i, 1); }
        }
        bar.style.transform = `scaleX(${Math.min(1, t / (SEC + 9))})`;
        if (all.every(x => x.next >= x.list.length) && !walkers.length) { world.speed(1); return done(); }
        requestAnimationFrame(frame);
      })(last);
    });
  }
  function money(v) { return `\u200e${v < 0 ? '−' : v ? '+' : ''}${num(Math.abs(v))} ₪`; }

  /* ---------- ערב ---------- */
  async function evening() {
    panel.classList.add('night'); cart.hidden = false;
    if (n.report.sum > 0) world.cheer();
    const many = C.ids(n).length > 1 || !s.report;          // גם דוכן יחיד שהמנהל לא פתח
    for (let first = true, act; ; first = false) {
      act = many ? await overview(first) : await summary(first);
      if (act === 'next') break;
      if (act === 'net') { await network(panel, n, () => { keep(); hud.innerHTML = netHud(n); }); continue; }
      if (act === 'log') { await journal(panel, n); continue; }
      if (isProject(act)) { await project(act, world, panel, hud, n, keep); use(n.watch || C.ids(n)[0]); dress(); showHud(); continue; }
      if (!many) { await shop(); continue; }
      // נכנסים לסיכום של דוכן אחד. דוכן שהיה סגור נפתח ישר בחנות
      const direct = act.startsWith('shop-');
      use(act.replace('shop-', '')); world.clear(); dress(); showHud(); panel.scrollTop = 0;
      if (direct || !s.report) { await shop(); continue; }
      while (await summary(false, true) === 'shop') await shop();
    }
    panel.classList.remove('night');
  }

  function signed(v) { return `<b class="${v < 0 ? 'minus' : 'plus'}" dir="ltr">${v < 0 ? '−' : '+'}${num(Math.abs(v))} ₪</b>`; }
  // מה שקורה רק ברמת הרשת
  function extras() {
    const r = n.report;
    return `${r.gift ? `<p class="n-say"><span>👵</span>סבתא נתנה ${r.gift} ₪ כדי שתמשיכו. היא עוזרת לכל היותר פעם בשבוע.</p>` : ''}${r.repaid ? `<p class="n-say"><span>🏦</span>החזרנו ${r.repaid} ₪ מההלוואה. ${n.loan ? `נשארו ${n.loan} ₪.` : 'זהו, הכול הוחזר!'}</p>` : ''}${groveNews(r.grove)}${truckNews(r.truck)}${factoryNews(r.factory)}${projectRows(n)}`;
  }
  // סיכום של כל הדוכנים
  function overview(first) {
    const r = n.report;
    panel.classList.toggle('still', !first); panel.scrollTop = 0;
    hud.innerHTML = netHud(n);
    const done = screen(panel, () => `
      <div class="n-top"><span>יום ${n.day} הסתיים</span><span>${r.rows.length > 1 ? `${r.rows.length} דוכנים` : ''}</span></div>
      <div class="n-hero ${r.sum < 0 ? 'loss' : ''}"><small>${r.sum < 0 ? 'הרשת הפסידה היום' : 'הרשת הרוויחה היום'}</small><strong><span data-count="${Math.abs(r.sum)}">${num(Math.abs(r.sum))}</span> ₪</strong></div>
      <div class="n-rows">${r.rows.map(x => { const st = n.stands[x.id], last = st.log?.[0];
        return `<div><button data-act="${x.id}"><i>${city(x.id).icon}</i><span><b>${city(x.id).name} ${'⭐'.repeat(C.starsIn(n, x.id))}</b><small>${last ? did(st, last) : ''}</small>${st.report && E.tired(st, E.places(st).find(L => L.id === st.report.place)) ? `<small class="tired">😴 שחיקה: מחר ${Math.round(E.tired(st, E.places(st).find(L => L.id === st.report.place)) * 100)}% פחות אנשים שם</small>` : ''}</span><em>${x.kind === 'self' || x.kind === 'boss' ? signed(x.profit) : '💤'}<small>לפרטים</small></em></button><button class="b-shop" data-act="shop-${x.id}" aria-label="שדרוגים: ${city(x.id).name}">🛒${ready(n, st)}<small>שדרוגים</small></button></div>`; }).join('')}</div>
      ${extras()}
      <div class="n-go"><button class="shop-go small" data-act="log">📒 יומן</button><button class="shop-go small" data-act="net">🏙️ הרשת</button><button class="main" data-act="next">ליום הבא</button></div>`,
    act => { pop(3); return act; });
    if (first) countUp();
    return done;
  }

  function summary(first, part) {
    const r = s.report, d = Math.round(r.repAfter) - Math.round(r.repBefore), missed = r.soldout + r.queue;
    const sign = signed;
    const parts = [['sold', r.sold, 'קנו'], ['pricey', r.pricey, 'יקר להם'], ['missed', missed, 'לא הספיקו']].filter(p => p[1]);
    const have = C.starsIn(n, s.city), goals = E.goals(s), goal = goals[Math.min(have, goals.length - 1)], ready = Object.keys(UPGRADES).filter(k => E.nextPrice(s, k) <= s.cash).length;
    panel.classList.toggle('still', !first);          // בחזרה מהחנות לא מריצים שוב את האנימציה
    const done = screen(panel, () => `
      <div class="n-top"><span>${part ? `${E.cityOf(s).icon} ${E.cityOf(s).name}` : `יום ${n.day} הסתיים`}</span><span>${SKIES[s.weather.sky].icon} ${s.weather.temp}°</span></div>
      <div class="n-hero ${r.profit < 0 ? 'loss' : ''}"><small>${r.profit < 0 ? 'הפסדנו היום' : 'הרווחנו היום'}</small><strong><span data-count="${Math.abs(r.profit)}">${num(Math.abs(r.profit))}</span> ₪</strong></div>
      <div class="n-money"><span>מכירות${sign(r.income)}</span><span>מצרכים${sign(-r.cost)}</span>${r.rent ? `<span>שכירות${sign(-r.rent)}</span>` : ''}${r.wage ? `<span>שכר${sign(-r.wage)}</span>` : ''}${r.boss ? `<span>מנהל${sign(-r.boss)}</span>` : ''}${r.ad ? `<span>פרסום${sign(-r.ad)}</span>` : ''}${r.orderPay ? `<span>הזמנה${sign(r.orderPay)}</span>` : ''}${r.grove ? `<span>מהפרדס${sign(r.grove)}</span>` : ''}${r.refund ? `<span>שאריות${sign(r.refund)}</span>` : ''}</div>
      ${r.visitors ? `<section><h3>${r.visitors} אנשים התעניינו</h3><div class="n-crowd">${parts.map(([c, v]) => `<i class="${c}" style="flex-grow:${v}"></i>`).join('')}</div>
      <div class="n-keys">${parts.map(([c, v, t]) => `<span class="${c}"><b>${v}</b> ${t}</span>`).join('')}</div></section>` : ''}
      ${r.sold && r.diff ? `<section><h3>מה אמרו על הטעם</h3><div class="n-taste">${[['lemon', '🍋', 'לימון'], ['sugar', '🥄', 'סוכר'], ['ice', '🧊', 'קרח']].map(([k, i, t]) => { const v = r.diff[k]; return `<span class="${v ? '' : 'ok'}">${i} ${t}<b>${!v ? '✓ בול' : `${Math.abs(v) > 1 ? 'הרבה ' : 'קצת '}${v > 0 ? 'יותר מדי' : 'פחות מדי'}`}</b></span>`; }).join('')}</div></section>` : ''}
      <div class="n-two"><section><h3>💛 מוניטין ${Math.round(r.repAfter)} ${d ? `<b class="${d < 0 ? 'minus' : 'plus'}" dir="ltr">${d > 0 ? '▲' : '▼'} ${Math.abs(d)}</b>` : ''}</h3><div class="n-bar"><i style="--to:${r.repAfter / 100}"></i></div></section>
      <section><h3>${'⭐'.repeat(have)}${have < goals.length ? ` ${num(s.earned)} מתוך ${num(goal)} ₪` : ' כל הכוכבים!'}</h3><div class="n-bar gold"><i style="--to:${Math.min(1, Math.max(0, s.earned) / goal)}"></i></div></section></div>
      ${part ? '' : extras()}
      ${r.weary ? `<p class="n-say"><span>😴</span>${Math.round(r.weary * 100)}% מהאנשים לא באו, כי הדוכן עמד כאן כמה ימים ברצף.</p>` : ''}
      ${wearBox(s)}
      ${r.lost ? `<p class="n-say"><span>🥊</span>הדוכן ממול מכר ב־${r.lost} ₪ והייתם יקרים ממנו, אז חלק מהאנשים הלכו אליו.</p>` : ''}
      ${r.orderFail ? `<p class="n-say"><span>🎂</span>ההזמנה לא הייתה מוכנה, והמוניטין ירד ב־${EVENT.fail}.</p>` : ''}
      ${r.event === 'critic' && r.made ? `<p class="n-say"><span>🧐</span>${r.critic > 0 ? `המבקרת התלהבה! עוד ${r.critic} מוניטין.` : r.critic < 0 ? `המבקרת התאכזבה. המוניטין ירד ב־${-r.critic}.` : 'המבקרת אמרה: בסדר, לא יותר.'}</p>` : ''}
      <p class="n-say"><span>💡</span>${r.hint === 'queue' ? queueHint(r) : hintText(r)}</p>
      <div class="n-go"><button class="shop-go" data-act="shop">🛒 שדרוגים${ready ? `<em aria-label="${ready} שדרוגים שאפשר לקנות">${ready}</em>` : ''}</button><button class="main" data-act="next">${part ? 'לכל הדוכנים' : 'ליום הבא'}</button></div>`,
    act => { pop(3); return act; });
    if (first) countUp();
    return done;
  }
  function queueHint(r) { return `${r.queue} לקוחות לא הספיקו לקנות. ${['juicer', 'helper', 'stand'].some(k => E.nextPrice(s, k)) ? 'אפשר לשדרג, או להעלות את המחיר.' : 'הדוכן כבר בתפוקה מלאה, אז אפשר להעלות את המחיר!'}`; }

  // הרווח נספר מאפס
  function countUp() {
    const e = panel.querySelector('[data-count]'), to = +e.dataset.count, t0 = performance.now();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    (function f(now) { const t = Math.min(1, Math.max(0, now - t0) / 900); e.textContent = num(to * (1 - (1 - t) ** 3)); if (t < 1 && e.isConnected) requestAnimationFrame(f); else if (to) coin(); })(t0);
  }

  function shop() {
    let bought = '';
    // כמה כוסות הכסף שנשאר יאפשר מחר, באותו מקום
    const short = () => { const t = { ...s, event: null, crew: undefined, plan: { ...s.plan, ad: null } }; E.refit(t); const max = E.maxCups(t); return max < E.fullCapacity(s) ? `<p class="m-limit">💰 הכסף שנשאר מספיק ${n.phase === 'morning' ? 'היום' : 'למחר'} לכ־${max} כוסות (${E.places(s)[t.plan.place].name}).</p>` : ''; };
    return screen(panel, () => `
      <div class="n-top"><span>שדרוגים${C.ids(n).length > 1 ? `: ${E.cityOf(s).name}` : ' לדוכן'}</span><span>🥤 עד ${E.fullCapacity(s)} כוסות ביום</span></div>
      ${short()}
      ${shelf(s, s.cash, bought)}
      <div class="n-go"><button class="main" data-act="back">חזרה</button></div>`,
    act => { if (act === 'back') { pop(2); return true; } bought = ''; if (C.buyUpgrade(n, s, act)) { bought = act; happy(); keep(); dress(); showHud(); world.cheer(); } });
  }

  async function monthEnd() {
    const record = n.best !== null && n.month > n.best, all = C.total(n) === CITIES.length * 3;
    happy();
    await dialog(`<div class="e-icon">${record ? '🏆' : '📅'}</div><h2>חודש ${n.day / MONTH} הסתיים!</h2><p>הרשת הרוויחה החודש</p><p class="sum">${num(n.month)} ₪</p><p>${record ? 'שיא חדש!' : n.best === null ? 'זה השיא שצריך לשבור בחודש הבא.' : `השיא: ${num(n.best)} ₪`}</p>${all ? '<p class="c-open">כל הכוכבים שלכם. מלכי הלימונדה!</p>' : ''}<p class="c-note">בחודש החדש הטעם של הלקוחות משתנה. יום אחד בכל מקום יגלה מה אוהבים בו.</p>`, ['ממשיכים']);
  }
}
