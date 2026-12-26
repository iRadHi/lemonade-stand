// הרשת: כמה דוכנים, יום משותף וקופה אחת. בלי DOM. ההסברים ב-GAME-DESIGN.md
import { CITIES, START, SETUP, GRANDMA, LOAN, MONTH, LOG, BOSSES, BUDGETS, PERKS, LIMITS } from './data.js';
import * as E from './economy.js';

export const newNet = () => ({ day: 1, phase: 'morning', cash: START.cash, stands: {}, perks: { supplier: 0, brand: 0, forecast: 0 }, loan: 0, granny: null, month: 0, best: null, watch: null, report: null });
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
export const free = (n, id) => ids(n).filter(x => x !== id && n.stands[x].ready).reduce((c, x) => c - E.outlay(n.stands[x]), n.cash);
export function enter(n, id) { const s = n.stands[id]; s.cash = free(n, id); E.refit(s); return s; }
export function answer(n, s, yes) { const before = s.cash; E.answer(s, yes); n.cash += s.cash - before; }

// איך המנהל מתכנן: עובר על כל מקום, מספר עובדים ומחיר, ובוחר את מה שצפוי להשאיר הכי הרבה כסף. s.boss.place: רק אם השחקן קבע לו מקום
export function bossPlan(s, cash) {
  const boss = BOSSES[s.boss.id], fixed = E.places(s).findIndex(L => L.id === s.boss.place), own = E.level(s, 'helper'), slip = s.slip < boss.slip ? 2 : 0;
  let best = null;
  E.places(s).forEach((L, place) => {
    if (fixed >= 0 && place !== fixed) return;
    const { lemon, sugar, ice } = E.advice(s, L, s.forecast), w = E.weatherAt(L, s.forecast);
    for (let staff = 0; staff <= own; staff++) {
      const t = { ...s, cash, reach: boss.reach, plan: { ...s.plan, place, staff, ad: null, lemon: Math.min(LIMITS.lemon[1], lemon + slip), sugar, ice } }, max = E.maxCups(t), unit = E.unitCost(t.plan, t);
      if (max < 5) continue;
      for (let price = 2; price <= LIMITS.price[1]; price++) {
        const sell = E.expected(t, L, w, price), cups = Math.min(max, Math.max(5, Math.ceil(sell))), gain = Math.round(Math.min(sell, cups) * price - cups * unit - L.rent - E.wages(t) - boss.wage);
        if (!best || gain > best.gain) best = { gain, plan: { ...t.plan, cups, price } };
      }
    }
  });
  return best;
}
// מה יקרה בכל דוכן אם פותחים עכשיו. kind: self תכננתם, boss מנהל, rest המנהל חושב שלא כדאי לפתוח, poor אין כסף למנהל, closed אין מי שיפתח
export function lineup(n) {
  let left = free(n);
  return ids(n).map(id => {
    const s = n.stands[id];
    if (s.ready) return { id, kind: 'self', plan: s.plan, out: E.outlay(s) };
    if (!s.boss) return { id, kind: 'closed', out: 0 };
    const wage = BOSSES[s.boss.id].wage, cash = Math.min(s.boss.budget || Infinity, left - wage), best = cash < 15 ? null : bossPlan(s, cash);
    if (!best) return { id, kind: 'poor', out: 0 };
    if (best.gain <= 0) return { id, kind: 'rest', out: 0, gain: best.gain };
    const out = E.outlay({ ...s, plan: best.plan }) + wage;
    left -= out;
    return { id, kind: 'boss', plan: best.plan, out, cash, gain: best.gain };
  });
}

/* ---------- היום: כל הדוכנים נפתחים יחד. מחזיר את הלקוחות של כל דוכן פתוח ---------- */
export function openDay(n, rnd = Math.random) {
  const list = lineup(n), before = n.cash, open = list.filter(r => r.plan), rows = [];
  // צופים בדוכן שהשחקן תכנן, ורק אם אין כזה בדוכן של מנהל
  const show = open.some(r => r.kind === 'self') ? open.filter(r => r.kind === 'self') : open;
  if (!show.some(r => r.id === n.watch)) n.watch = show[0]?.id || null;
  const crowds = {};
  for (const { id, kind, plan, cash } of list) {
    const s = n.stands[id];
    if (!plan) { E.skipDay(s); rows.push({ id, kind, profit: 0 }); continue; }
    const mine = s.plan, spot = E.places(s)[plan.place].id, boss = kind === 'boss' && BOSSES[s.boss.id];
    if (boss) { s.plan = plan; s.cash = cash; s.reach = boss.reach; } else s.cash = before - list.reduce((v, r) => v + (r.kind === 'self' && r.id !== id ? r.out : 0), 0);
    const had = s.cash, customers = E.openDay(s, rnd), profit = s.cash - had - (boss ? boss.wage : 0);
    s.plan = mine; s.ready = false; delete s.reach;
    s.report.place = spot; s.report.boss = boss ? boss.wage : 0; s.report.profit = profit;
    s.earned += profit; s.top = Math.max(s.top, s.earned); n.cash += profit;
    rows.push({ id, kind, profit });
    crowds[id] = customers;
  }
  rows.forEach(({ id, kind, profit }) => note(n, id, kind, profit));
  const sum = rows.reduce((v, r) => v + r.profit, 0);
  n.month += sum;
  const repaid = Math.min(n.loan, LOAN.pay, Math.max(0, n.cash - GRANDMA.below));
  n.loan -= repaid; n.cash -= repaid;
  let gift = 0;
  if (n.cash < GRANDMA.below && (n.granny === null || n.day - n.granny >= GRANDMA.every)) { gift = GRANDMA.gift; n.cash += gift; n.granny = n.day; }
  n.report = { rows, sum, before, repaid, gift, out: open.reduce((v, r) => v + r.out, 0) };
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
  n.day++; n.phase = 'morning'; n.report = null; share(n);
  ids(n).forEach(id => { const s = n.stands[id]; s.ready = false; s.slip = rnd(); E.nextDay(s, rnd); });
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

/* ---------- שמירות ---------- */
// אחרי טעינה כל הדוכנים שוב חולקים את אותם שיפורים
export function revive(n) { ids(n).forEach(id => { n.stands[id].perks = n.perks; }); return n; }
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
