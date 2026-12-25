import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/rules/economy.js';
import { DAYS, PLACES, UPGRADES } from '../src/rules/data.js';
import { seeded } from './rnd.js';
import { stats, season } from './sim.js';

test('היום הראשון תמיד שמשי והתחזית נכונה', () => {
  const s = E.newSeason(seeded(1));
  assert.equal(s.weather.sky, 'sun');
  assert.deepEqual(s.weather, s.forecast);
});
test('הכסף בסוף היום שווה לשורות הדוח', () => {
  const rnd = seeded(2);
  for (let i = 0; i < 300; i++) {
    const s = E.newSeason(rnd); s.plan.price = 1 + i % 12; s.plan.cups = i % 45;
    const list = E.openDay(s, rnd), r = s.report;
    assert.equal(s.cash, r.before + r.income + r.orderPay + r.refund - r.cost - r.rent - r.ad - r.wage + r.gift);
    assert.equal(r.sold + r.pricey + r.soldout + r.queue, list.length);
    assert.equal(r.sold + r.left, r.made);
  }
});
test('אי אפשר להכין יותר ממה שיש כסף או זמן', () => {
  const s = E.newSeason(seeded(3));
  s.plan.cups = 999; E.fitPlan(s);
  assert.ok(s.plan.cups * E.unitCost(s.plan, s) <= s.cash);
  s.cash = 5000; s.plan.cups = 999; E.fitPlan(s);
  assert.equal(s.plan.cups, 40);
});
test('רמות של שדרוגים מגדילות את מספר הכוסות, עד הרמה העליונה', () => {
  const s = E.newSeason(seeded(3)); s.cash = 5000;
  assert.equal(E.capacity(s), 40);
  for (let i = 0; i < 9; i++) { E.buyUpgrade(s, 'juicer'); E.buyUpgrade(s, 'helper'); E.buyUpgrade(s, 'stand'); }
  assert.equal(E.fullCapacity(s), 290);
  assert.equal(s.cash, 5000 - 120 - 180 - 260 - 120 - 180 - 300 - 600);
  delete s.plan.staff;
  s.up = { juicer: true, helper: true };             // שמירה מלפני שהיו רמות
  assert.equal(E.capacity(s), 110);
  assert.ok(E.buyUpgrade(s, 'juicer')); assert.equal(E.capacity(s), 140);
});
test('אחרי יום עני חוזרים לכמות שהשחקן ביקש', () => {
  const s = E.newSeason(seeded(3)); s.cash = 10; E.nextDay(s, seeded(3));
  assert.ok(s.plan.cups < 10);
  s.cash = 500; E.nextDay(s, seeded(3));
  assert.equal(s.plan.cups, 30);
});
const rich = (seed, event = null) => { const s = E.newSeason(seeded(seed)); s.cash = 5000; s.rep = 80; s.up = { juicer: 3, helper: 2 }; s.event = event; return s; };
test('פרסום מושך יותר אנשים, עולה פעם אחת ונמשך כמה ימים', () => {
  const s = rich(3), L = PLACES[0], plain = E.interested(s, L, s.weather);
  s.plan.ad = 'radio';
  assert.equal(E.interested(s, L, s.weather), Math.round(plain * 1.5));
  E.openDay(s, seeded(1)); assert.equal(s.report.ad, 100); assert.deepEqual(s.ad, { id: 'radio', left: 1 });
  s.event = null; E.nextDay(s, seeded(1)); assert.equal(s.plan.ad, null);
  E.openDay(s, seeded(1)); assert.equal(s.report.ad, 0); assert.equal(s.ad, null);
});
test('אין כסף לפרסום: הבחירה מתבטלת', () => { const s = E.newSeason(seeded(3)); s.plan.ad = 'tv'; E.fitPlan(s); assert.equal(s.plan.ad, null); });
test('הזמנה: מי שהכין מספיק מקבל תשלום, ומי שלא מפסיד מוניטין', () => {
  const run = cups => { const s = rich(4, { id: 'order', cups: 50, pay: 200 }); E.answer(s, true); s.plan.cups = cups; E.openDay(s, seeded(2)); return s.report; };
  const ok = run(80), bad = run(30);
  assert.equal(ok.orderPay, 200); assert.equal(ok.given + ok.sold + ok.left, 80);
  assert.equal(bad.orderPay, 0); assert.ok(bad.orderFail); assert.equal(bad.sold + bad.left, 30);
});
test('מבצע מוזיל שלושה ימים, ולימונים יקרים מייקרים', () => {
  const s = rich(5, { id: 'deal', price: 100 }), full = E.unitCost(s.plan, s);
  E.answer(s, true); assert.equal(s.cash, 4900); assert.equal(E.unitCost(s.plan, s), full / 2);
  for (let i = 0; i < 3; i++) { E.openDay(s, seeded(i)); s.event = null; } assert.equal(s.cheap, 0);
  s.event = { id: 'lemons' }; assert.ok(E.unitCost(s.plan, s) > full);
});
test('בקניון מזג האוויר לא משפיע, ומתחרה חוצה את הקהל', () => {
  const s = rich(6), mall = PLACES.find(p => p.id === 'mall'), n = E.interested(s, mall, { sky: 'rain', temp: 17 });
  assert.equal(n, E.interested(s, mall, { sky: 'heat', temp: 38 }));
  s.event = { id: 'rival', place: 'mall' }; assert.ok(Math.abs(E.interested(s, mall, s.weather) - n / 2) <= 1);
});
test('מבקרת אוכל: מתכון מדויק מעלה מוניטין, גרוע מוריד', () => {
  const run = off => { const s = rich(7, { id: 'critic' }), t = s.tastes.home; Object.assign(s.plan, { lemon: t.lemon + off, sugar: t.sugar + off, ice: E.idealIce(s.weather.temp) }); E.fitPlan(s); E.openDay(s, seeded(1)); return s.report.critic; };
  assert.equal(run(0), 12); assert.equal(run(2), -12);
});
test('שמירה ישנה, בלי טעמים ואירועים, ממשיכה לעבוד', () => {
  const s = E.newSeason(seeded(8)); for (const k of ['tastes', 'learned', 'ad', 'cheap', 'event']) delete s[k]; delete s.plan.ad;
  E.openDay(s, seeded(1)); E.nextDay(s, seeded(1)); E.openDay(s, seeded(1)); assert.ok(Number.isFinite(s.cash) && Number.isFinite(s.rep));
});
test('עובדים מקבלים שכר יומי, ומי שבחופש לא עולה ולא מכין', () => {
  const s = rich(9); s.plan.staff = 2; assert.equal(E.capacity(s), 210); assert.equal(E.wages(s), 60);
  s.plan.staff = 0; assert.equal(E.capacity(s), 130); E.openDay(s, seeded(1)); assert.equal(s.report.wage, 0);
  E.nextDay(s, seeded(1)); assert.equal(s.plan.staff, 2);
  s.cash = 40; E.fitPlan(s); assert.equal(s.plan.staff, 1);
});
test('מקום נפתח לפי כסף בלבד, גם עם מוניטין אפס', () => {
  const s = E.newSeason(seeded(4)); s.rep = 0; s.cash = 60; s.plan.place = 2; E.fitPlan(s); assert.equal(s.plan.place, 0);
  assert.ok(E.placeOpen(s, 1));
  s.cash = 170; s.plan.place = 3; E.fitPlan(s); assert.equal(s.plan.place, 3);
});
test('אחרי יום אחד במקום, מי שהולך לפי ההמלצה מקבל טעם מושלם, בכל מקום ובכל עונה', () => {
  for (let n = 0; n < 60; n++) {
    const rnd = seeded(n + 1), s = E.newSeason(rnd); s.cash = 9000;
    for (let i = 0; i < PLACES.length; i++) for (let d = 0; d < 2; d++) {
      s.event = null; s.plan.place = i; Object.assign(s.plan, E.advice(s, PLACES[i], s.weather), { price: 3, cups: 30 }); delete s.plan.sure;
      E.openDay(s, rnd); if (d) { assert.equal(s.report.taste, 100); assert.equal(s.report.say, 'perfect'); } else assert.ok(s.report.taste >= 55);
      s.phase = 'morning';
    }
  }
});
test('סבתא עוזרת פעם אחת בלבד', () => {
  const s = E.newSeason(seeded(5));
  s.cash = 5; s.plan.price = 12; E.openDay(s, seeded(1));
  assert.equal(s.report.gift, 30);
  E.nextDay(s, seeded(1)); s.cash = 5; s.plan.price = 12; E.openDay(s, seeded(1));
  assert.equal(s.report.gift, 0);
});
test('הכסף אף פעם לא שלילי, והמצב נשמר כ-JSON', () => {
  const rnd = seeded(6);
  for (let i = 0; i < 500; i++) { const s = season('random', rnd); assert.ok(s.cash >= 0); assert.equal(s.day, DAYS); assert.deepEqual(JSON.parse(JSON.stringify(s)), s); }
});
test('איזון: מי שלומד מרוויח יותר ממי שלא משנה כלום', () => {
  const [rnd, same, learner, best] = ['random', 'same', 'learner', 'best'].map(b => stats(b, 1500));
  assert.ok(rnd.stars[0] < 5);
  assert.ok(same.stars[0] > 90 && same.stars[1] < 10);
  assert.ok(learner.stars[1] > 50 && learner.stars[1] > same.stars[1] + 40);
  assert.ok(best.stars[2] > 85);
});

test('שדרוג: מי שהכין את המקסימום ממשיך להכין את המקסימום החדש', () => {
  for (const id of ['juicer', 'helper', 'stand']) {
    const s = E.newSeason(seeded(1)); s.cash = 5000; s.want = 40; E.buyUpgrade(s, id); E.nextDay(s, seeded(1));
    assert.equal(s.plan.cups, 40 + UPGRADES[id].cups, id);
  }
  const s = E.newSeason(seeded(1)); s.cash = 5000; s.want = 25; E.buyUpgrade(s, 'juicer'); E.nextDay(s, seeded(1)); assert.equal(s.plan.cups, 25);
});

test('עובדים וכוסות חוזרים אחרי מעבר למקום יקר ובחזרה', () => {
  const s = E.newSeason(seeded(1)); s.up.helper = 2; s.cash = 190; s.want = 60; E.refit(s); assert.equal(E.staff(s), 2);
  s.plan.place = 3; E.refit(s); assert.equal(E.staff(s), 0);
  s.plan.place = 0; E.refit(s); assert.equal(E.staff(s), 2); assert.equal(s.plan.cups, 60);
  s.crew = 0; E.refit(s); assert.equal(E.staff(s), 0); E.nextDay(s, seeded(1)); assert.equal(E.staff(s), 2);
});

test('מבצע הספק מגדיל את הכמות שאפשר לקנות', () => {
  const s = E.newSeason(seeded(1)); s.up.juicer = 3; s.cash = 130; s.want = 130; s.event = { id: 'deal', price: 20 }; E.refit(s);
  const before = s.plan.cups; E.answer(s, true); assert.ok(s.plan.cups > before);
});

test('קניית שדרוג אף פעם לא מורידה את מספר הכוסות באותו מצב כסף', () => {
  for (const id of ['juicer', 'helper', 'stand']) for (const place of [0, 1, 2, 3]) for (let cash = 20; cash < 900; cash += 7) {
    const s = E.newSeason(seeded(1)); s.cash = cash; s.want = 999; s.plan.place = place; E.refit(s);
    const before = s.plan.cups, at = s.plan.place; s.up[id] = E.level(s, id) + 1; E.refit(s);
    assert.ok(s.plan.cups >= before, `${id} ${place} ${cash}: ${before} -> ${s.plan.cups}`); assert.equal(s.plan.place, at);
  }
});

test('מחירי מצרכים: מדווחים על עלייה, על ירידה ועל חזרה למחיר הרגיל', () => {
  const s = E.newSeason(seeded(1)); assert.deepEqual(E.priceMoves(s), []);
  s.event = { id: 'lemons' }; assert.deepEqual(E.priceMoves(s), [{ id: 'lemon', from: 1, to: 2.5 }]);
  E.openDay(s, seeded(1)); s.event = null; assert.deepEqual(E.priceMoves(s), [{ id: 'lemon', from: 2.5, to: 1 }]);
  E.openDay(s, seeded(1)); s.cheap = 1; assert.equal(E.priceMoves(s).length, 4); assert.ok(E.priceMoves(s).every(m => m.to === m.from / 2));
  E.openDay(s, seeded(1)); assert.ok(E.priceMoves(s).every(m => m.from === m.to / 2));
});
test('הכסף למצרכים הוא הקופה פחות שכירות, פרסום ושכר', () => {
  const s = E.newSeason(seeded(1)); s.cash = 500; s.up.helper = 1; s.plan.staff = 1; s.plan.place = 2; s.plan.ad = 'radio';
  assert.equal(E.forGoods(s), 500 - 70 - 100 - 30); assert.equal(E.affordable(s), Math.floor(300 / E.unitCost(s.plan, s)));
});
