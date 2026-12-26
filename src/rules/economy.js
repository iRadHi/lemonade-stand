// החוקים של המצב הרגיל. בלי DOM ובלי ציור. rnd מגיע מבחוץ, כדי שאפשר יהיה לבדוק
import { START, BASE_CAPACITY, PRICES, LIMITS, SKIES, CITIES, PERKS, UPGRADES, ADS, TIRED, WORN, EVENT, EVENTS, WAGE, STAND_PAYS } from './data.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// s הוא דוכן בעיר אחת. s.cash: כמה מהקופה המשותפת פנוי בשבילו (rules/chain.js). בשמירות ישנות אין עיר, וזו עיר הבית
export const cityOf = s => CITIES.find(c => c.id === s.city) || CITIES[0];
export const places = s => cityOf(s).places;
const perk = (s, id) => (s.perks?.[id] || 0) * PERKS[id].each;
export const truth = s => cityOf(s).truth + perk(s, 'forecast');

function rollWeather(s, rnd) {
  const chance = cityOf(s).chance; let r = rnd(), id = 'sun';
  for (const k in SKIES) { r -= chance?.[k] ?? SKIES[k].chance; if (r < 0) { id = k; break; } }
  const [a, b] = SKIES[id].temp;
  return { sky: id, temp: a + Math.floor(rnd() * (b - a + 1)) };
}

// הטעם האהוב בכל מקום מתחלף פעם בחודש. learned: מה כבר גילינו עליו
export function newTastes(s, rnd) {
  const shift = () => Math.floor(rnd() * 3) - 1;
  s.tastes = Object.fromEntries(places(s).map(L => [L.id, { lemon: L.lemon + shift(), sugar: L.sugar + shift() }])); s.learned = {};
}

export function newStand(rnd = Math.random, { city = 'home', perks = {}, cash = START.cash } = {}) {
  const s = {
    city, perks,
    ad: null, cheap: 0, event: null, earned: 0,
    day: 0, phase: 'morning', cash, rep: START.rep + perk({ perks }, 'brand'), up: {}, report: null,
    plan: { place: 0, lemon: 5, sugar: 4, ice: 2, cups: 30, price: 4, ad: null },
    want: 30      // כמה כוסות השחקן ביקש. ביום עני מכינים פחות, וכשיש כסף חוזרים לכמות הזו
  };
  newTastes(s, rnd);
  nextDay(s, rnd);
  return s;
}

export function nextDay(s, rnd = Math.random) {
  s.day++;
  s.phase = 'morning';
  s.report = null;
  if (s.day === 1) {
    s.weather = { sky: 'sun', temp: 28 };
    s.forecast = s.weather;
  } else {
    s.weather = rollWeather(s, rnd);
    s.forecast = rnd() < truth(s) ? s.weather : rollWeather(s, rnd);
  }
  if (cityOf(s).rival) s.rival = 5 + Math.floor(rnd() * 4);        // המחיר של הדוכן ממול היום
  s.plan.staff = level(s, 'helper');
  delete s.crew;
  s.event = rollEvent(s, rnd);
  s.plan.ad = null;
  refit(s);
}

export const idealIce = temp => clamp(Math.round((temp - 16) / 5), 0, 4);
const isEvent = (s, id, place) => !!s.event && s.event.id === id && (!place || s.event.place === place.id);
export const tasteOf = (s, place) => s.tastes?.[place.id] || place;     // בשמירות ישנות אין טעמים משלהן
export const weatherAt = (place, w) => place.indoor || w;
// המחיר הרגיל של המצרכים, והמחיר היום
export const basePrices = s => Object.fromEntries(Object.entries(PRICES).map(([k, v]) => [k, v * (cityOf(s).costs?.[k] || 1) * (1 - perk(s, 'supplier'))]));
export const prices = s => Object.fromEntries(Object.entries(basePrices(s)).map(([k, v]) => [k, v * (k === 'lemon' && isEvent(s, 'lemons') ? EVENT.lemon : 1) * (s.cheap ? EVENT.dealCut : 1)]));
export const unitCost = (p, s) => { const c = prices(s); return (p.lemon * c.lemon + p.sugar * c.sugar) / 8 + c.cup + p.ice * c.ice; };
// מה התייקר ומה הוזל מאז אתמול: [{ id, from, to }]
export const priceMoves = s => { const c = prices(s), was = s.was || basePrices(s); return Object.keys(PRICES).filter(k => Math.abs(c[k] - was[k]) > 0.001).map(id => ({ id, from: was[id], to: c[id] })); };
export const adCost = s => (s.plan.ad && !s.ad ? ADS[s.plan.ad].price : 0);
// ההמלצה למקום ולמזג אוויר. לפני ניסיון: מה שידוע על המקום, בערך. אחרי יום אחד: לפי מה שהלקוחות אמרו
export function advice(s, place, w) {
  const know = s.learned?.[place.id];
  return { lemon: (know || place).lemon, sugar: (know || place).sugar, ice: idealIce(weatherAt(place, w).temp), sure: !!know };
}
export const canAdvertise = (s, id) => !s.ad && s.cash >= ADS[id].price + places(s)[s.plan.place].rent;
export const ordered = s => (isEvent(s, 'order') && s.event.yes ? s.event.cups : 0);

function rollEvent(s, rnd) {
  const last = s.event?.id, roll = rnd(), pick = rnd(), a = rnd(), b = rnd();
  if (s.day < EVENT.from || roll > EVENT.chance) return null;
  const open = places(s).filter((L, i) => placeOpen(s, i)), cap = capacity(s), price = Math.round(cap * 0.7 / 5) * 5;
  const ids = Object.keys(EVENTS).filter(id => id !== last && (id !== 'deal' || (!s.cheap && s.cash >= price * 2)) && (id !== 'rival' || open.length > 1));
  const e = { id: ids[Math.floor(pick * ids.length)] };
  if (e.id === 'bus' || e.id === 'rival') e.place = open[Math.floor(a * open.length)].id;
  if (e.id === 'order') { e.cups = Math.max(10, Math.round(cap * (0.25 + a * 0.35) / 5) * 5); e.pay = e.cups * (3 + Math.floor(b * 4)); }
  if (e.id === 'deal') e.price = price;
  return e;
}
export const needsAnswer = s => !!s.event && ['order', 'deal'].includes(s.event.id) && s.event.yes === undefined;
export function answer(s, yes) {
  s.event.yes = yes;
  if (yes && s.event.id === 'deal') { s.cash -= s.event.price; s.cheap = EVENT.dealDays; }
  refit(s);
}
export const level = (s, id) => +(s.up[id] || 0);          // בשמירות ישנות זה true, כלומר רמה 1
export const nextPrice = (s, id) => UPGRADES[id].price[level(s, id)];   // undefined כשהגענו לרמה העליונה
export const staff = s => Math.min(s.plan.staff ?? level(s, 'helper'), level(s, 'helper'));    // כמה עובדים באים היום
export const wages = s => staff(s) * WAGE;
export const fullCapacity = s => Object.keys(UPGRADES).reduce((n, id) => n + level(s, id) * (UPGRADES[id].cups || 0), BASE_CAPACITY);
export const capacity = s => fullCapacity(s) - (level(s, 'helper') - staff(s)) * UPGRADES.helper.cups;
export const placeOpen = (s, i) => (i === 0 || s.cash >= places(s)[i].rent + 20);
// כל מה שיוצא מהקופה כשפותחים את הדוכן
export const outlay = s => places(s)[s.plan.place].rent + adCost(s) + wages(s) + Math.round(s.plan.cups * unitCost(s.plan, s));
// כמה כסף נשאר למצרכים אחרי שכירות, פרסום ושכר, ולכמה כוסות הוא מספיק
export const forGoods = s => s.cash - places(s)[s.plan.place].rent - adCost(s) - wages(s);
export const affordable = s => Math.max(0, Math.floor(forGoods(s) / unitCost(s.plan, s)));
export const maxCups = s => Math.min(affordable(s), capacity(s));
export const canHire = s => staff(s) < level(s, 'helper') && s.cash >= places(s)[s.plan.place].rent + adCost(s) + wages(s) + WAGE;

// שומר שהתוכנית תהיה אפשרית: מיקום פתוח, ערכים בטווח, ולא יותר כוסות ממה שיש כסף וזמן להכין
export function fitPlan(s) {
  const p = s.plan;
  if (!placeOpen(s, p.place)) p.place = 0;
  if (p.ad && !canAdvertise(s, p.ad)) p.ad = null;
  p.staff = staff(s);
  while (p.staff && s.cash < places(s)[p.place].rent + adCost(s) + wages(s)) p.staff--;
  for (const k in LIMITS) p[k] = clamp(p[k], ...LIMITS[k]);
  p.cups = clamp(p.cups, 0, maxCups(s));
}

// חוזרים למה שהשחקן ביקש (want כוסות, crew עובדים) ומתאימים מחדש. בלי זה, בחירה יקרה שבוטלה משאירה אותו עם פחות
export function refit(s) {
  s.plan.cups = s.want;
  s.plan.staff = s.crew ?? level(s, 'helper');
  // עובד שהשכר שלו בא על חשבון המצרכים ולא מוסיף אף כוס נח היום, אלא אם השחקן ביקש אותו
  const max = n => maxCups({ ...s, plan: { ...s.plan, staff: n } });
  while (s.crew === undefined && s.plan.staff && max(s.plan.staff - 1) >= max(s.plan.staff)) s.plan.staff--;
  fitPlan(s);
}

// איזה חלק מהאנשים הלך כי ראו את הדוכן יותר מדי ימים ברצף, וכמה הפרסום באמת מוסיף
export const tired = (s, place) => Math.max(0, (s.tired?.[place.id] || 0) - TIRED.free) * TIRED.step;
export const adBoost = (s, ad) => ADS[ad].boost * (s.ad ? s.ad.k ?? 1 : WORN.cut ** (s.worn?.[ad]?.n || 0));
// כמה ימי מנוחה עד שהמקום או הפרסום חוזרים לכוחם. soon: עוד יום כאן והשחיקה מתחילה
export const restDays = (s, place) => Math.max(0, Math.ceil(((s.tired?.[place.id] || 0) - TIRED.free) / TIRED.rest));
export const adRest = (s, ad) => (s.worn?.[ad] ? WORN.rest - s.worn[ad].rest : 0);
export const soon = (s, place) => s.tired?.[place.id] === TIRED.free;
function wear(s, place) {
  s.tired = Object.fromEntries(places(s).map((L, i) => [L.id, i && clamp((s.tired?.[L.id] || 0) + (L === place ? 1 : -TIRED.rest), 0, TIRED.max)]).filter(x => x[1]));
  for (const [id, w] of Object.entries(s.worn || {})) { w.rest = s.ad?.id === id ? 0 : w.rest + 1; if (w.rest >= WORN.rest) delete s.worn[id]; }
}
export const pricier = (s, price) => !!s.rival && price > s.rival;      // יקרים מהדוכן ממול
export const interested = (s, place, sky, ad = s.ad?.id || s.plan.ad, price = s.plan.price) => {
  const w = weatherAt(place, sky);
  return Math.round((place.crowd * SKIES[w.sky].crowd * (0.5 + (w.temp - 16) / 20) * (0.6 + 0.8 * s.rep / 100) * (s.up.sign ? 1.2 : 1) * (s.reach || 1) + (isEvent(s, 'bus', place) ? EVENT.bus : 0))
    * (ad ? 1 + adBoost(s, ad) : 1) * (1 - tired(s, place)) * (isEvent(s, 'rival', place) ? EVENT.rival : 1) * (pricier(s, price) ? 1 - cityOf(s).rival : 1));
};

// כמה צפוי למכור במחיר מסוים. 1.2: הפיזור של התקציב בין הלקוחות
export const expected = (s, place, w, price, ad) => interested(s, place, w, ad, price) / (1 + Math.exp(-1.7 * (place.pays + level(s, 'stand') * STAND_PAYS + (w.temp - 26) * 0.12 + (s.rep - 50) * 0.04 - price) / 1.2));

// מה הכי מפריע בטעם
function complaint(d) {
  const [k] = Object.keys(d).sort((a, b) => Math.abs(d[b]) - Math.abs(d[a]));
  if (!d[k]) return 'perfect';
  return k + (d[k] > 0 ? 'High' : 'Low');
}

// היום מחושב בבת אחת ונשמר מיד. המסך רק מציג את רשימת הלקוחות
export function openDay(s, rnd = Math.random) {
  fitPlan(s);
  const p = s.plan, place = places(s)[p.place], w = weatherAt(place, s.weather), unit = unitCost(p, s), cap = capacity(s), love = tasteOf(s, place), ad = adCost(s), wage = wages(s);
  s.was = prices(s);
  const before = s.cash, repBefore = s.rep, made = p.cups, cost = Math.round(made * unit);
  const diff = { lemon: p.lemon - love.lemon, sugar: p.sugar - love.sugar, ice: p.ice - idealIce(w.temp) };
  const taste = Math.max(0, 100 - (16 * Math.abs(diff.lemon) + 16 * Math.abs(diff.sugar) + 18 * Math.abs(diff.ice)) * (place.picky || 1));
  if (ad) { s.ad = { id: p.ad, left: ADS[p.ad].days, k: adBoost(s, p.ad) / ADS[p.ad].boost }; (s.worn ||= {})[p.ad] = { n: Math.min(WORN.max, (s.worn[p.ad]?.n || 0) + 1), rest: 0 }; }
  // הזמנה מראש יוצאת ראשונה, ומה שנשאר נמכר בדוכן
  const order = ordered(s), orderFail = order > made, given = orderFail ? 0 : order, orderPay = given ? s.event.pay : 0, stock = made - given;
  // הלקוחות מתחלקים בין כל מה שלא מדויק, לא רק הבעיה הגדולה
  const say = complaint(diff), says = Object.keys(diff).filter(k => diff[k]).map(k => k + (diff[k] > 0 ? 'High' : 'Low')), customers = [], count = { sold: 0, pricey: 0, soldout: 0, queue: 0 };
  let satisfaction = 0;
  for (let i = interested(s, place, w); i > 0; i--) {
    const noise = (rnd() + rnd() + rnd() + rnd() - 2) * 2.04;
    const budget = place.pays + level(s, 'stand') * STAND_PAYS + (w.temp - 26) * 0.12 + (s.rep - 50) * 0.04 + noise;
    let result = 'sold', sat = null;
    if (p.price > budget) result = 'pricey';
    else if (count.sold >= stock) result = made >= cap ? 'queue' : 'soldout';
    if (result === 'sold') sat = clamp(taste + clamp((budget - p.price) * 4, 0, 10), 0, 100);
    else if (result !== 'pricey') sat = s.up.music ? 45 : 25;
    if (sat !== null) satisfaction += sat;
    count[result]++;
    customers.push({ result, sat, say: result === 'sold' ? (says.length ? says[count.sold % says.length] : 'perfect') : result });
  }
  const wanted = customers.length - count.pricey, left = stock - count.sold;
  const income = count.sold * p.price, refund = Math.round(left * unit * (s.up.cooler ? 0.85 : 0.7));
  s.cash += income + orderPay + refund - cost - place.rent - ad - wage;
  if (wanted) s.rep += (satisfaction / wanted - s.rep) * 0.25;
  const critic = isEvent(s, 'critic') && made ? (taste >= 85 ? EVENT.critic : taste < 60 ? -EVENT.critic : 0) : 0;
  s.rep = clamp(s.rep + critic - (orderFail ? EVENT.fail : 0), 0, 100);
  const weary = tired(s, place);
  wear(s, place);
  // כל מי ששתה מספר בדיוק מה חסר ומה מיותר, ולכן אחרי יום אחד ההמלצה למקום מדויקת
  if (count.sold) (s.learned ||= {})[place.id] = { lemon: love.lemon, sugar: love.sugar };
  if (s.ad && !--s.ad.left) s.ad = null;
  if (s.cheap) s.cheap--;
  s.report = {
    ...count, visitors: customers.length, made, left, income, cost, rent: place.rent, refund, before, price: p.price, ad, wage, given, orderPay, orderFail, critic, event: s.event?.id || null, lost: pricier(s, p.price) ? s.rival : 0, weary,
    profit: income + orderPay + refund - cost - place.rent - ad - wage, repBefore, repAfter: s.rep, taste, say, diff
  };
  s.report.hint = hint(s.report);
  s.phase = 'evening';
  return customers;
}

// יום שהדוכן סגור: הזמן עובר גם על הפרסום ועל המבצע
export function skipDay(s) {
  s.was = prices(s); s.report = null; s.phase = 'evening'; wear(s);
  if (s.ad && !--s.ad.left) s.ad = null;
  if (s.cheap) s.cheap--;
}

// הרמז של הערב: הבעיה שעלתה הכי הרבה
function hint(r) {
  if (!r.made) return 'none';
  const n = r.visitors || 1;
  const costs = {
    soldout: r.soldout,
    queue: r.queue,
    taste: r.sold * (100 - r.taste) / 100 * 1.2,
    pricey: Math.max(0, r.pricey - n * 0.55),
    left: r.left > r.made * 0.25 ? r.left * 0.6 : 0
  };
  const [k] = Object.keys(costs).sort((a, b) => costs[b] - costs[a]);
  if (costs[k] < 2) return 'good';
  return k === 'taste' ? r.say : k;
}

export function buyUpgrade(s, id) {
  const price = nextPrice(s, id);
  if (!price || s.cash < price) return false;
  s.cash -= price;
  if (s.want >= fullCapacity(s)) s.want += UPGRADES[id].cups || 0;     // מי שהכין את המקסימום ממשיך להכין את המקסימום
  s.up[id] = level(s, id) + 1;
  return true;
}

export const goals = s => cityOf(s).goals;
export const stars = (earned, to) => to.filter(v => earned >= v).length;
