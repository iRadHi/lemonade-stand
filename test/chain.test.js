import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/rules/chain.js';
import * as E from '../src/rules/economy.js';
import { CITIES, INCOME, PERKS } from '../src/rules/data.js';
import { seeded } from './rnd.js';

const chain = (stars, boss = 'junior') => { const c = C.newChain(0); c.cities.home = { best: 900, stars, boss, slow: null }; return c; };

test('שמירה ישנה: שיא של 400 ומעלה פותח את חיפה, ופחות מזה לא', () => {
  assert.ok(C.cityOpen(C.newChain(400), 1)); assert.ok(!C.cityOpen(C.newChain(399), 1)); assert.ok(C.cityOpen(C.newChain(0), 0));
  assert.equal(C.starsIn(C.newChain(950), 'home'), 2); assert.equal(C.needsBoss(C.newChain(950)), 'home');
});
test('ערים שעוד לא נבנו נשארות נעולות', () => { const c = chain(3); c.cities.haifa = { best: 3000, stars: 3, boss: 'junior', slow: null }; assert.ok(!C.cityOpen(c, 2)); });
test('תוצאה חלשה לא מוחקת תוצאה טובה, ולפי היעדים של העיר', () => {
  const c = chain(2), s = E.newSeason(seeded(1)); s.cash = 100; assert.equal(C.finish(c, s).stars, 0); assert.equal(C.starsIn(c, 'home'), 2); assert.equal(c.cities.home.best, 900); assert.equal(c.cities.home.boss, 'junior');
  const h = E.newSeason(seeded(1), { city: 'haifa' }); h.cash = 800; assert.equal(C.finish(c, h).stars, 2); assert.equal(C.starsIn(c, 'haifa'), 2);
});
test('העיר שמשחקים בה לא מכניסה כסף לרשת', () => { const c = chain(3); assert.equal(C.payday(c, 'home', seeded(1)), null); assert.equal(c.purse, 0); C.payday(c, 'haifa', () => 0.99); assert.equal(c.purse, 85); });
test('הקופה אף פעם לא שלילית, והסכום המוצג שווה לשינוי בקופה', () => {
  for (const boss of ['junior', 'senior']) for (const n of [1, 2, 3]) { const c = chain(n, boss), r = seeded(n); for (let i = 0; i < 400; i++) { C.rollAsk(c, 'haifa', r); if (c.ask) C.answer(c, r() < 0.5, r); const was = c.purse, p = C.payday(c, 'haifa', r); assert.ok(c.purse >= 0); assert.equal(p.sum, c.purse - was); assert.deepEqual(JSON.parse(JSON.stringify(c)), c); if (r() < 0.05) c.purse = 0; } }
});
test('מנהל מתחיל משתלם בכוכב אחד, מנוסה בשלושה', () => {
  const run = (n, boss) => { const c = chain(n, boss), r = seeded(3); for (let i = 0; i < 5000; i++) { c.purse += 100; C.payday(c, 'haifa', r); } return c.purse / 5000 - 100; };
  assert.ok(run(1, 'junior') > run(1, 'senior') + 2); assert.ok(run(3, 'senior') > run(3, 'junior') + 5);
  assert.ok(Math.abs(run(2, 'junior') - C.average(2, 'junior')) < 1);
});
test('לכל תשובה יש מצב שבו היא הנכונה', () => {
  // שווי ממוצע של תשובה על פני השבוע שאחריה
  const worth = (kind, yes, stars, boss) => { const r = seeded(9); let sum = 0; for (let i = 0; i < 4000; i++) { const c = chain(stars, boss); c.purse = 1000; c.ask = { city: 'home', kind }; C.answer(c, yes, r); for (let d = 0; d < 5; d++) C.payday(c, 'haifa', r); sum += c.purse; } return sum / 4000; };
  const better = (kind, stars, boss) => worth(kind, true, stars, boss) > worth(kind, false, stars, boss);
  assert.deepEqual([better('rival', 1, 'junior'), better('rival', 3, 'senior')], [false, true]);
  assert.deepEqual([better('fix', 1, 'junior'), better('fix', 3, 'senior')], [false, true]);
  assert.deepEqual([better('wedding', 2, 'junior'), better('wedding', 2, 'senior')], [false, true]);
  assert.deepEqual([better('dayoff', 2, 'junior'), better('dayoff', 2, 'senior')], [false, true]);
});
test('שיפורי הרשת משפיעים על העונה', () => {
  const c = chain(3); c.purse = 2000; for (const id in PERKS) while (C.buyPerk(c, id)); assert.equal(c.purse, 2000 - 870); assert.ok(!C.buyPerk(c, 'brand'));
  const a = E.newSeason(seeded(1), { city: 'haifa' }), b = E.newSeason(seeded(1), { city: 'haifa', perks: c.perks, boost: 150 });
  assert.equal(b.cash, 210); assert.equal(b.rep, 66); assert.ok(Math.abs(E.unitCost(a.plan, b) - E.unitCost(a.plan, a) * 0.8) < 1e-9); assert.equal(E.truth(a), 0.6); assert.equal(E.truth(b), 0.75);
  assert.deepEqual(E.priceMoves(b), []);
});
test('בחיפה יורד הרבה גשם והתחזית טועה הרבה', () => {
  const s = E.newSeason(seeded(1), { city: 'haifa' }), r = seeded(4); let rain = 0, right = 0; const n = 4000;
  for (let i = 0; i < n; i++) { s.day = 1; E.nextDay(s, r); rain += s.weather.sky === 'rain'; right += s.weather === s.forecast; }
  assert.ok(Math.abs(rain / n - 0.33) < 0.03); assert.ok(Math.abs(right / n - 0.6) < 0.03);
  for (const x of CITIES.filter(x => x.chance)) assert.ok(Math.abs(Object.values(x.chance).reduce((a, b) => a + b) - 1) < 1e-9);
});
test('איזון חיפה: קשה מעיר הבית, והרשת עוזרת', async () => {
  const { stats } = await import('./sim.js'), run = opt => stats('learner', 800, opt).stars[1];
  const home = run({}), alone = run({ city: 'haifa' }), helped = run({ city: 'haifa', boost: 150, perks: { supplier: 1, brand: 1, forecast: 1 } });
  assert.ok(alone < home - 20 && alone > 10, `${alone} ${home}`); assert.ok(helped > alone + 20, `${helped}`);
});
test('עונה אחת עם דוכן של כוכב אחד מספיקה לקנות שיפור ראשון', () => {
  const r = seeded(5); let ok = 0;
  for (let i = 0; i < 500; i++) { const c = chain(1); for (let d = 0; d < 14; d++) { C.rollAsk(c, 'haifa', r); if (c.ask) C.answer(c, false, r); C.payday(c, 'haifa', r); } ok += c.purse >= 100; }
  assert.ok(ok > 400, `${ok}`);
});
