// הרשת: ערים, מנהלים, קופת הרשת והשאלות שלה. בלי DOM. ההסברים ב-GAME-DESIGN.md
import { CITIES, INCOME, BOSSES, ASK, PERKS, BOOSTS } from './data.js';
import { stars, goals } from './economy.js';

// best: השיא מלפני שהייתה רשת. הוא שייך לעיר הבית
export function newChain(best = 0) {
  const n = stars(best);
  return { purse: 0, cities: best ? { home: { best, stars: n, boss: null, slow: null } } : {}, perks: { supplier: 0, brand: 0, forecast: 0 }, ask: null, last: null };
}
export const starsIn = (c, id) => c.cities[id]?.stars || 0;
export const total = c => CITIES.reduce((n, x) => n + starsIn(c, x.id), 0);
export const cityOpen = (c, i) => !CITIES[i].soon && (i === 0 || starsIn(c, CITIES[i - 1].id) > 0);
// הדוכנים שעובדים בלעדינו. here: העיר שבה משחקים עכשיו
export const working = (c, here) => CITIES.filter(x => starsIn(c, x.id) && x.id !== here).map(x => x.id);
export const needsBoss = c => Object.keys(c.cities).find(id => starsIn(c, id) && !c.cities[id].boss);
// כמה דוכן מכניס בממוצע ביום, אחרי שכר ותקלות
export const average = (n, boss) => INCOME[n] * (1 - BOSSES[boss].trouble) - BOSSES[boss].wage;

// סוף עונה: רושמים את התוצאה. תוצאה חלשה יותר לא מוחקת טובה
export function finish(c, s) {
  const n = stars(s.cash, goals(s)), id = s.city || 'home', old = c.cities[id] || { best: 0, stars: 0, boss: null, slow: null };
  c.cities[id] = { ...old, best: Math.max(old.best, s.cash), stars: Math.max(old.stars, n) };
  c.ask = null;
  return { stars: n, record: s.cash > old.best, better: n > old.stars };
}

// הכנסות של יום אחד. off: הדוכן סגור או מרוויח פחות עוד כמה ימים
export function payday(c, here, rnd = Math.random) {
  const rows = working(c, here).map(id => {
    const x = c.cities[id], boss = BOSSES[x.boss || 'junior'], trouble = rnd() < boss.trouble, slow = x.slow;
    if (slow && !--slow.left) x.slow = null;
    return { id, trouble: trouble && (!slow || slow.k > 0), slow: slow ? slow.k : 1, pay: Math.round((trouble ? 0 : INCOME[x.stars] * (slow ? slow.k : 1)) - boss.wage) };
  });
  const before = c.purse;
  c.purse = Math.max(0, c.purse + rows.reduce((n, r) => n + r.pay, 0));
  c.last = rows.length ? { rows, sum: c.purse - before } : null;
  return c.last;
}

/* ---------- שאלה מהרשת: לכל היותר אחת ביום ---------- */
export function rollAsk(c, here, rnd = Math.random) {
  c.ask = null;
  const list = working(c, here).filter(id => !c.cities[id].slow), roll = rnd(), a = rnd(), b = rnd();
  if (!list.length || roll > ASK.chance) return;
  const kinds = ['wedding', 'dayoff', ...(c.purse >= ASK.rival ? ['rival'] : []), ...(c.purse >= ASK.fix ? ['fix'] : [])];
  c.ask = { city: list[Math.floor(a * list.length)], kind: kinds[Math.floor(b * kinds.length)] };
}
// מחזיר מה קרה: { good, purse }
export function answer(c, yes, rnd = Math.random) {
  const { city, kind } = c.ask, x = c.cities[city], boss = BOSSES[x.boss || 'junior'], day = INCOME[x.stars], before = c.purse, roll = rnd();
  let good = true;
  const slow = (left, k) => { x.slow = { left, k }; };
  if (kind === 'rival') yes ? c.purse -= ASK.rival : slow(3, 0.5);
  if (kind === 'fix') { if (yes) c.purse -= ASK.fix; else if (roll < ASK.broken) { good = false; slow(2, 0); } }
  if (kind === 'wedding' && yes) { if (roll < boss.fail) { good = false; slow(2, 0); } else c.purse += day; }
  if (kind === 'dayoff') { if (yes) slow(1, 0); else if (roll < boss.sulk) { good = false; slow(3, 0.5); } }
  c.ask = null;
  return { good, purse: c.purse - before };
}

export const nextPerk = (c, id) => PERKS[id].price[c.perks[id]];
export function buyPerk(c, id) {
  const price = nextPerk(c, id);
  if (!price || c.purse < price) return false;
  c.purse -= price; c.perks[id]++;
  return true;
}
export const maxBoost = c => BOOSTS.filter(b => b <= c.purse).at(-1);
