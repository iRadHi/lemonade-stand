// הרשת: כמה דוכנים, יום משותף וקופה אחת. בלי DOM. ההסברים ב-GAME-DESIGN.md
import { CITIES, START, SETUP, GRANDMA, LOAN, MONTH, LOG, BOSSES, BUDGETS, PERKS, LIMITS, GROVE, TRUCK, FESTS, FACTORY, PARK, LEAVE } from './data.js';
import * as E from './economy.js';

const newGrove = () => ({ paid: 0, lemons: 0, pick: 'stands', market: 1.1 }), newTruck = () => ({ paid: 0, offers: null, go: null, stay: false }), newFactory = () => ({ paid: 0, offers: null, deal: null, night: false }), newPark = () => ({ paid: 0, day: null });
export const newNet = () => ({ day: 1, phase: 'morning', cash: START.cash, stands: {}, perks: { supplier: 0, brand: 0, forecast: 0 }, loan: 0, grove: newGrove(), truck: newTruck(), factory: newFactory(), park: newPark(), granny: null, month: 0, best: null, watch: null, report: null });
export const ids = n => CITIES.map(c => c.id).filter(id => n.stands[id]);
// top: הרווח המצטבר הכי גבוה שהיה. כוכב שהושג לא נעלם אחרי יום הפסד
export const starsIn = (n, id) => (n.stands[id] ? E.stars(n.stands[id].top, E.goals(n.stands[id])) : 0);
export const total = n => ids(n).reduce((sum, id) => sum + starsIn(n, id), 0);

/* ---------- דוכן חדש ---------- */
export const setup = n => SETUP[ids(n).length];
// אחרי דמי ההקמה צריך להישאר כסף למצרכים
export const canOpen = (n, id) => n.phase === 'morning' && !n.stands[id] && free(n, id) >= setup(n) + (setup(n) && 20);
export function openStand(n, id, rnd = Math.random) {
  if (!canOpen(n, id)) return false;
  n.cash -= setup(n);
  n.stands[id] = Object.assign(E.newStand(rnd, { city: id, perks: n.perks, cash: n.cash }), { ready: false, boss: null, slip: rnd(), top: 0 });
  return true;
}

/* ---------- בוקר: מי מקבל כמה מהקופה ---------- */
// מה שפנוי לדוכן אחד: הקופה, פחות מה שכבר תוכנן בדוכנים אחרים. מנהלים מקבלים ממה שנשאר
export const free = (n, id) => ids(n).filter(x => x !== id && n.stands[x].ready).reduce((c, x) => c - E.outlay(n.stands[x]), n.cash - projectsOut(n));
export function enter(n, id) { const s = n.stands[id]; s.cash = free(n, id); E.refit(s); return s; }
export function answer(n, s, yes) { const before = s.cash; E.answer(s, yes); n.cash += s.cash - before; }

// איך המנהל מתכנן: עובר על כל מקום, מספר עובדים ומחיר, ובוחר את מה שצפוי להשאיר הכי הרבה כסף. s.boss.place: רק אם השחקן קבע לו מקום
export function bossPlan(s, cash, lemons = 0) {
  const boss = BOSSES[s.boss.id], fixed = E.places(s).findIndex(L => L.id === s.boss.place), own = E.level(s, 'helper'), slip = s.slip < boss.slip ? 2 : 0;
  let best = null;
  E.places(s).forEach((L, place) => {
    if (fixed >= 0 && place !== fixed) return;
    const { lemon, sugar, ice } = E.advice(s, L, s.forecast), w = E.weatherAt(L, s.forecast);
    for (let staff = 0; staff <= own; staff++) {
      const t = { ...s, cash, reach: boss.reach, plan: { ...s.plan, place, staff, ad: null, lemon: Math.min(LIMITS.lemon[1], lemon + slip), sugar, ice } }, max = E.maxCups(t), unit = E.unitCost(t.plan, t), worth = E.prices(s).lemon;
      if (max < 5) continue;
      for (let price = 2; price <= LIMITS.price[1]; price++) {
        const sell = E.expected(t, L, w, price), cups = Math.min(max, Math.max(5, Math.ceil(sell))), gain = Math.round(Math.min(sell, cups) * price - cups * unit - L.rent - E.wages(t) - boss.wage + Math.min(lemons, Math.min(sell, cups) * t.plan.lemon / 8) * worth);
        if (!best || gain > best.gain) best = { gain, plan: { ...t.plan, cups, price } };
      }
    }
  });
  return best;
}
// מה יקרה בכל דוכן אם פותחים עכשיו. kind: self תכננתם, boss מנהל, rest המנהל חושב שלא כדאי לפתוח, poor אין כסף למנהל, closed אין מי שיפתח
export function lineup(n) {
  // לימונים מהפרדס: קודם לדוכנים שתוכננו, והמנהלים מחשבים עם מה שנשאר
  let left = free(n), lemons = ids(n).reduce((v, id) => v - (n.stands[id].ready ? n.stands[id].plan.cups * n.stands[id].plan.lemon / 8 : 0), harvest(n));
  return ids(n).map(id => {
    const s = n.stands[id];
    if (s.ready) return { id, kind: 'self', plan: s.plan, out: E.outlay(s) };
    if (!s.boss) return { id, kind: 'closed', out: 0 };
    const wage = BOSSES[s.boss.id].wage, cash = Math.min(s.boss.budget || Infinity, left - wage), best = cash < 15 ? null : bossPlan(s, cash, Math.max(0, lemons));
    if (!best) return { id, kind: 'poor', out: 0 };
    if (best.gain <= 0) return { id, kind: 'rest', out: 0, gain: best.gain };
    const out = E.outlay({ ...s, plan: best.plan }) + wage;
    left -= out; lemons -= best.plan.cups * best.plan.lemon / 8;
    return { id, kind: 'boss', plan: best.plan, out, cash, gain: best.gain };
  });
}

/* ---------- היום: כל הדוכנים נפתחים יחד. מחזיר את הלקוחות של כל דוכן פתוח ---------- */
export function openDay(n, rnd = Math.random) {
  const list = lineup(n), before = n.cash, open = list.filter(r => r.plan), rows = [];
  // צופים בדוכן שהשחקן תכנן, ורק אם אין כזה בדוכן של מנהל
  const show = open.some(r => r.kind === 'self') ? open.filter(r => r.kind === 'self') : open;
  if (!show.some(r => r.id === n.watch)) n.watch = show[0]?.id || null;
  const crowds = {}, selling = grown(n) && n.grove.pick === 'sell', grove = { lemons: 0, worth: 0, sold: selling }; let crate = harvest(n);
  const aside = projectsOut(n), truck = n.truck.go && festival(n, rnd), factory = n.factory.deal && produce(n, rnd);
  // הלימונים מהפרדס הולכים קודם למקום שבו הלימון הכי יקר היום
  for (const { id, kind, plan, cash } of [...list].sort((a, b) => E.prices(n.stands[b.id]).lemon - E.prices(n.stands[a.id]).lemon)) {
    const s = n.stands[id];
    if (!plan) { E.skipDay(s); rows.push({ id, kind, profit: 0 }); continue; }
    const mine = s.plan, spot = E.places(s)[plan.place].id, boss = kind === 'boss' && BOSSES[s.boss.id];
    if (boss) { s.plan = plan; s.cash = cash; s.reach = boss.reach; } else s.cash = before - aside - list.reduce((v, r) => v + (r.kind === 'self' && r.id !== id ? r.out : 0), 0);
    const had = s.cash, worth = E.prices(s).lemon, customers = E.openDay(s, rnd), picked = Math.min(crate, Math.round((s.report.sold + s.report.given) * plan.lemon / 8)), saved = Math.round(picked * worth);
    crate -= picked; grove.lemons += picked; grove.worth += saved; s.cash += saved; s.report.grove = saved;
    const profit = s.cash - had - (boss ? boss.wage : 0);
    s.plan = mine; s.ready = false; delete s.reach;
    s.report.place = spot; s.report.boss = boss ? boss.wage : 0; s.report.profit = profit;
    s.earned += profit; s.top = Math.max(s.top, s.earned); n.cash += profit;
    rows.push({ id, kind, profit });
    crowds[id] = customers;
  }
  rows.sort((a, b) => ids(n).indexOf(a.id) - ids(n).indexOf(b.id)); if (selling) { grove.lemons = n.grove.lemons; grove.worth = Math.round(grove.lemons * n.grove.market); n.cash += grove.worth; }
  n.grove.lemons -= grove.lemons;
  if (truck) n.cash += truck.profit;
  if (factory) n.cash += factory.profit;
  Object.assign(n.truck, { offers: null, go: null, stay: false });
  rows.forEach(({ id, kind, profit }) => note(n, id, kind, profit));
  const sum = rows.reduce((v, r) => v + r.profit, 0) + (selling ? grove.worth : 0) + (truck ? truck.profit : 0) + (factory ? factory.profit : 0);
  n.month += sum;
  const repaid = Math.min(n.loan, LOAN.pay, Math.max(0, n.cash - GRANDMA.below));
  n.loan -= repaid; n.cash -= repaid;
  let gift = 0;
  if (n.cash < GRANDMA.below && (n.granny === null || n.day - n.granny >= GRANDMA.every)) { gift = GRANDMA.gift; n.cash += gift; n.granny = n.day; }
  n.report = { rows, sum, before, repaid, gift, grove, truck, factory, out: open.reduce((v, r) => v + r.out, 0) };
  n.phase = 'evening'; share(n);
  return crowds;
}
// היומן של הדוכן: מה קרה בכל יום, מהחדש לישן
function note(n, id, kind, profit) {
  const s = n.stands[id], r = s.report;
  s.log = [{ day: n.day, kind, profit, sky: s.weather.sky, ...(kind === 'boss' && { boss: s.boss.id }), ...(r && { place: r.place, made: r.made, sold: r.sold + (r.given || 0), price: r.price }) }, ...(s.log || [])].slice(0, LOG);
}
// כמה ימים וכמה רווח ביום בממוצע, כשהשחקן ניהל (self) או כשהמנהל ניהל (boss)
export function average(s, kind) { const list = (s.log || []).filter(x => x.kind === kind); return { days: list.length, profit: list.length ? Math.round(list.reduce((v, x) => v + x.profit, 0) / list.length) : 0 }; }
// מה המנהל יעשה היום עם ההוראות האלה, גם אם השחקן כבר תכנן את הדוכן בעצמו
export const preview = (n, id, boss = n.stands[id].boss) => lineup({ ...n, stands: { ...n.stands, [id]: { ...n.stands[id], ready: false, boss } } }).find(r => r.id === id);
// בערב כל הקופה פנויה לכל דוכן
function share(n) { ids(n).forEach(id => { n.stands[id].cash = n.cash; }); }
// בבוקר אפשר לקנות רק ממה שפנוי אחרי התוכניות של הדוכנים האחרים
export function buyUpgrade(n, s, up) {
  const day = n.phase === 'morning', had = s.cash = day ? free(n, s.city) : n.cash, ok = E.buyUpgrade(s, up);
  n.cash -= had - s.cash;
  if (day) enter(n, s.city); else share(n);
  return ok;
}

export const monthEnds = n => n.day % MONTH === 0;
export function nextDay(n, rnd = Math.random) {
  if (monthEnds(n)) {
    n.best = Math.max(n.best ?? -Infinity, n.month); n.month = 0;
    ids(n).forEach(id => E.newTastes(n.stands[id], rnd));
  }
  if (grown(n)) { n.grove.lemons = overnight(n.grove.lemons); n.grove.pick = 'stands'; n.grove.market = GROVE.market[Math.floor(rnd() * GROVE.market.length)]; }
  n.day++; n.phase = 'morning'; n.report = null; share(n);
  ids(n).forEach(id => { const s = n.stands[id]; s.ready = false; s.slip = rnd(); E.nextDay(s, rnd); });
  if (built(n, 'truck') && !festivalIn(n)) n.truck.offers = offers(n, rnd);
  if (built(n, 'factory') && !n.factory.deal) n.factory.offers ||= tenders(rnd);
}

/* ---------- שיפורים והלוואה ---------- */
export const nextPerk = (n, id) => PERKS[id].price[n.perks[id]];
export function buyPerk(n, id) {
  const price = nextPerk(n, id);
  if (!price || free(n) < price) return false;
  n.cash -= price; n.perks[id]++; share(n);
  if (id === 'brand') ids(n).forEach(x => { n.stands[x].rep = Math.min(100, n.stands[x].rep + PERKS.brand.each); });
  return true;
}
export function borrow(n) { if (n.loan) return false; n.loan = LOAN.total; n.cash += LOAN.amount; share(n); return true; }

/* ---------- הפרויקטים הגדולים: נבנים לפי הסדר, ומשלמים בחלקים ---------- */
export const PROJECTS = { grove: GROVE, truck: TRUCK, factory: FACTORY, park: PARK };
export const built = (n, id) => n[id].paid >= PROJECTS[id].price;
export const nextProject = n => Object.keys(PROJECTS).find(id => !built(n, id));
// 0 עוד לא התחיל, 3 גמור
export const stage = (n, id) => Math.floor(n[id].paid / PROJECTS[id].price * 3);
// כמה אפשר לשים עכשיו
export const spare = n => Math.max(0, Math.floor(free(n)) - LEAVE);
export function pay(n, id, sum, rnd = Math.random) {
  sum = Math.min(Math.floor(sum), PROJECTS[id].price - n[id].paid);
  if (id !== nextProject(n) || sum <= 0 || spare(n) < sum) return false;
  n.cash -= sum; n[id].paid += sum; if (grown(n) && id === 'grove') n.grove.lemons = GROVE.start;
  if (built(n, id) && id === 'factory') n.factory.offers = tenders(rnd);
  if (built(n, id) && id === 'park') n.park.day = n.day;
  share(n); return true;
}

/* ---------- הפרדס ---------- */
export const grown = n => built(n, 'grove');
// כמה לימונים הדוכנים מקבלים היום לכל היותר, לפי הכוסות שנמכרו. ביום שמוכרים בשוק הם קונים כרגיל
export const harvest = (n, pick = n.grove.pick) => (!grown(n) || pick === 'sell' ? 0 : Math.max(0, n.grove.lemons - GROVE.keep));
export const overnight = left => Math.min(GROVE.max, Math.round(left * (1 + GROVE.grow)) + GROVE.base);

/* ---------- המשאית והפסטיבלים ---------- */
export const festivalIn = n => (TRUCK.every - n.day % TRUCK.every) % TRUCK.every;      // 0: היום
function offers(n, rnd) {
  const from = list => list.splice(Math.floor(rnd() * list.length), 1)[0], kinds = Object.keys(FESTS), towns = ids(n);
  return [0, 1].map(() => ({ kind: from(kinds), city: towns.length > 1 ? from(towns) : towns[0] }));
}
// כמה קונים יבואו. luck: 0 הכי מעט, 1 הכי הרבה
function crowd(n, { kind, city }, w, luck) {
  const { crowd: [a, b], by } = FESTS[kind], s = n.stands[city];
  const k = by === 'sky' ? { rain: 0.35, cloud: 0.8 }[w.sky] || 1 : by === 'rep' ? E.clamp((s.rep - 35) / 60, 0.1, 1) : by === 'heat' ? (w.sky === 'rain' ? 0.1 : E.clamp((w.temp - 18) / 16, 0.1, 1.1)) : 1;
  return Math.round((a + (b - a) * luck) * k);
}
export const expect = (n, offer) => [0, 1].map(luck => crowd(n, offer, n.stands[offer.city].forecast, luck));
export const truth = (n, id) => Math.min(1, E.truth(n.stands[id]));
export const truckOut = n => (n.truck.go ? FESTS[n.truck.offers[n.truck.go.at].kind].fee + n.truck.go.cups * TRUCK.unit : 0);
export const mustChoose = n => !!n.truck.offers && !n.truck.go && !n.truck.stay;
// at: איזה פסטיבל. null: המשאית נשארת בבית
export function send(n, at, cups) {
  const was = n.truck.go; n.truck.go = null; n.truck.stay = at === null;
  if (at === null) return true;
  n.truck.go = { at, cups: E.clamp(cups, TRUCK.step, TRUCK.max) };
  if (free(n) >= 0) return true;
  n.truck.go = was; return false;
}
function festival(n, rnd) {
  const { at, cups } = n.truck.go, offer = n.truck.offers[at], came = crowd(n, offer, n.stands[offer.city].weather, rnd()), sold = Math.min(cups, came), { price, fee } = FESTS[offer.kind];
  return { ...offer, cups, came, sold, income: sold * price, cost: cups * TRUCK.unit, fee, sky: n.stands[offer.city].weather.sky, profit: sold * price - truckOut(n) };
}

/* ---------- המפעל והחוזה עם הסופר ---------- */
// שלושה חוזים לאותו שבוע: אותו קצב ייצור, ומחיר אחר לכל גודל
function tenders(rnd) {
  const one = list => list[Math.floor(rnd() * list.length)], pace = one(FACTORY.pace);
  return FACTORY.sizes.map(cups => ({ cups, price: one(FACTORY.pays), pace }));
}
export const mustSign = n => !!n.factory.offers && !n.factory.deal;
// אפשר להתחרט עד שפותחים את היום
export function sign(n, at) { if (n.factory.offers) { n.factory.deal = { ...n.factory.offers[at], at, left: FACTORY.days, made: 0, spent: 0 }; n.factory.night = false; } }
export const nightOut = n => (n.factory.night ? FACTORY.night : 0);
export function night(n, on) { n.factory.night = on && !!n.factory.deal; if (free(n) >= 0) return true; n.factory.night = false; return false; }
// כמה צפוי להיות בסוף השבוע בלי משמרות לילה, וכמה משמרות חסרות כדי לעמוד בחוזה
export const heading = d => Math.round(d.made + d.pace * (1 - FACTORY.fail) * d.left);
export const nights = d => Math.max(0, Math.ceil((d.cups - heading(d)) / FACTORY.extra));
function produce(n, rnd) {
  const f = n.factory, d = f.deal, broken = rnd() < FACTORY.fail, out = nightOut(n);
  const made = (broken ? 0 : Math.round(d.pace * (1 + (rnd() * 2 - 1) * FACTORY.spread))) + (f.night ? FACTORY.extra : 0);
  d.made += made; d.left--; d.spent += out;
  const r = { made, broken, night: out, cups: d.cups, total: d.made, left: d.left, end: null, profit: -out };
  if (!d.left) {
    // הקנס אף פעם לא גדול ממה שהסופר משלם
    const given = Math.min(d.made, d.cups), short = d.cups - given, income = given * d.price, spare = (d.made - given) * FACTORY.spare, fine = Math.min(income, short * FACTORY.fine);
    r.end = { given, short, income, over: d.made - given, spare, fine, spent: d.spent, price: d.price, profit: income + spare - fine - d.spent };
    r.profit += income + spare - fine; f.deal = null;
  }
  f.night = false; f.offers = null;
  return r;
}
// כסף ששמור להיום לפרויקטים, לפני הדוכנים
export const projectsOut = n => truckOut(n) + nightOut(n);

/* ---------- שמירות ---------- */
// אחרי טעינה כל הדוכנים שוב חולקים את אותם שיפורים
export function revive(n) { n.grove ||= newGrove(); n.truck ||= newTruck(); n.factory ||= newFactory(); n.park ||= newPark(); ids(n).forEach(id => { n.stands[id].perks = n.perks; }); return n; }
// מי ששיחק בעונות: העונה שבאמצע וכל עיר עם כוכבים הופכות לדוכנים, והקופות מתאחדות
export function migrate(season, chain, best, rnd = Math.random) {
  const n = newNet(), OLD = [400, 900, 3000];
  const won = chain ? Object.entries(chain.cities).map(([id, x]) => [id, x.stars, x.boss]) : best ? [['home', E.stars(best, OLD), null]] : [];
  if (chain) { n.perks = { ...n.perks, ...chain.perks }; n.cash += chain.purse; }
  if (season?.day) {
    const city = season.city || 'home', { grandma, ...s } = season;
    n.cash += season.cash - START.cash; n.day = season.day; n.phase = season.phase === 'evening' ? 'evening' : 'morning'; n.watch = city;
    n.stands[city] = { ...s, city, earned: Math.max(0, season.cash - START.cash), ready: false, boss: null, slip: 1 };
    if (!s.tastes) E.newTastes(n.stands[city], rnd);
  }
  for (const [id, stars, boss] of won) if (stars) {
    const s = n.stands[id] ||= Object.assign(E.newStand(rnd, { city: id, perks: n.perks, cash: n.cash }), { ready: false, slip: 1 });
    if (id !== n.watch && boss) s.boss = { id: boss, budget: BUDGETS[1] };
    s.boss ||= null; s.earned = Math.max(s.earned, E.goals(s)[stars - 1]);
  }
  ids(n).forEach(id => { n.stands[id].top = n.stands[id].earned; });
  if (n.phase === 'evening') { const r = n.stands[n.watch].report; r.price = season.plan.price; r.boss = 0; n.report = { rows: ids(n).map(id => ({ id, kind: id === n.watch ? 'self' : 'closed', profit: id === n.watch ? r.profit : 0 })), sum: r.profit, before: r.before, repaid: 0, gift: 0, out: 0 }; }
  share(n);
  return revive(n);
}
