import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/rules/chain.js';
import * as E from '../src/rules/economy.js';
import { BOSSES, CITIES, FACTORY, FESTS, GROVE, LEAVE, LOAN, LOG, MONTH, PARK, PERKS, SETUP, TRUCK } from '../src/rules/data.js';
import { seeded } from './rnd.js';
import { chainStats, mature, projectStats, routine } from './sim.js';

const net = (cash = 60, cities = ['home'], seed = 1) => { const n = C.newNet(); n.cash = 1e5; cities.forEach(id => C.openStand(n, id, seeded(seed))); n.cash = cash; return n; };
const plan = (n, id, p = {}) => { const s = C.enter(n, id); Object.assign(s.plan, p); if (p.cups !== undefined) s.want = p.cups; E.refit(s); s.ready = true; return s; };

test('כל עיר בנויה פתוחה מההתחלה, הדוכן הראשון חינם והבא עולה כסף', () => {
  for (const { id } of CITIES) { const n = C.newNet(); assert.ok(C.openStand(n, id, seeded(1))); assert.equal(n.cash, 60); assert.deepEqual(C.ids(n), [id]); }
  const n = net(SETUP[1] + 20); assert.ok(C.openStand(n, 'haifa', seeded(1))); assert.equal(n.cash, 20);
  const poor = net(SETUP[1]); assert.ok(!C.openStand(poor, 'haifa', seeded(1))); assert.equal(poor.cash, SETUP[1]);
});
test('עיר שכבר יש בה דוכן לא מתחילה מחדש', () => { const n = net(9999), s = n.stands.home; assert.ok(!C.openStand(n, 'home', seeded(1))); assert.equal(n.stands.home, s); });
test('קופה אחת: מה שתוכנן בדוכן אחד לא פנוי לאחר', () => {
  const n = net(200, ['home', 'haifa']), a = plan(n, 'home', { cups: 40 }), b = C.enter(n, 'haifa');
  assert.equal(b.cash, 200 - E.outlay(a)); b.plan.place = 2; b.want = 999; E.refit(b); b.ready = true;
  assert.ok(E.outlay(a) + E.outlay(b) <= 200);
});
test('יום משותף: הקופה משתנה בדיוק לפי סכום הדוכנים, ואף פעם לא שלילית', () => {
  const rnd = seeded(3);
  for (let i = 0; i < 40; i++) {
    const n = net(60 + i * 20, ['home', 'haifa'], i); if (i % 2) n.stands.haifa.boss = { id: i % 4 === 1 ? 'junior' : 'senior', budget: [60, 0][i % 3 % 2] };
    if (i % 5 === 0) C.borrow(n);
    for (let d = 0; d < 25; d++) {
      const s = plan(n, 'home', { price: 1 + d % 9, cups: d * 7 % 60, place: d % 4, ad: d % 6 === 0 ? 'paper' : null });
      if (E.needsAnswer(s)) { C.answer(n, s, d % 2 === 0); E.refit(s); }
      const day = [n.stands.home.day, n.stands.haifa.day], before = n.cash; C.openDay(n, rnd); const r = n.report;
      assert.equal(n.cash, before + r.sum - r.repaid + r.gift); assert.ok(n.cash >= 0); assert.ok(Number.isInteger(n.cash));
      assert.equal(r.sum, r.rows.reduce((v, x) => v + x.profit, 0));
      assert.deepEqual(JSON.parse(JSON.stringify(n)), n); C.nextDay(n, rnd);
      assert.deepEqual([n.stands.home.day, n.stands.haifa.day], day.map(x => x + 1));
    }
  }
});
test('דוכן בלי מנהל שלא נכנסו אליו סגור, ודוכן עם מנהל עובד', () => {
  const n = net(500, ['home', 'haifa']); plan(n, 'home'); assert.equal(C.lineup(n)[1].kind, 'closed');
  n.stands.haifa.boss = { id: 'junior', budget: 60 }; const row = C.lineup(n)[1]; assert.equal(row.kind, 'boss'); assert.ok(row.out <= 60 + BOSSES.junior.wage);
  C.openDay(n, seeded(1)); assert.ok(n.stands.haifa.report.made > 0); assert.equal(n.stands.haifa.report.boss, BOSSES.junior.wage);
  n.cash = 20; C.nextDay(n, seeded(1)); n.cash = 20; assert.equal(C.lineup(n)[1].kind, 'poor');
});
test('המנהל לא משנה את התוכנית של השחקן', () => {
  const n = net(500); Object.assign(n.stands.home.plan, { lemon: 7, price: 9 }); n.stands.home.boss = { id: 'senior', budget: 0 }; C.openDay(n, seeded(1));
  assert.equal(n.stands.home.plan.lemon, 7); assert.equal(n.stands.home.plan.price, 9); assert.equal(n.stands.home.reach, undefined);
});
test('כוכב שהושג לא נעלם, וצופים בדוכן שהשחקן תכנן', () => {
  const n = net(500, ['home', 'haifa']); n.stands.home.earned = n.stands.home.top = 500; n.stands.home.boss = { id: 'senior', budget: 60 }; n.watch = 'home'; plan(n, 'haifa');
  n.stands.home.earned = 480; C.openDay(n, seeded(1)); assert.equal(C.starsIn(n, 'home'), 1); assert.equal(n.watch, 'haifa');
});
test('שדרוגים נקנים מהקופה המשותפת, רק לדוכן אחד', () => {
  const n = net(500, ['home', 'haifa']); n.phase = 'evening'; assert.ok(C.buyUpgrade(n, n.stands.home, 'juicer'));
  assert.equal(n.cash, 380); assert.equal(n.stands.haifa.cash, 380); assert.equal(E.level(n.stands.haifa, 'juicer'), 0);
});
test('הלוואה: אחת בכל פעם, ומחזירים בדיוק את הסכום', () => {
  const n = net(60); assert.ok(C.borrow(n)); assert.equal(n.cash, 260); assert.ok(!C.borrow(n));
  let paid = 0; for (let i = 0; i < 40; i++) { n.cash = 300; C.openDay(n, seeded(i)); paid += n.report.repaid; C.nextDay(n, seeded(i)); }
  assert.equal(paid, LOAN.total); assert.equal(n.loan, 0); assert.ok(C.borrow(n));
});
test('סבתא עוזרת לכל היותר פעם בשבוע', () => {
  const n = net(0), days = []; for (let i = 0; i < 16; i++) { n.cash = 0; C.openDay(n, seeded(i)); if (n.report.gift) days.push(n.day); C.nextDay(n, seeded(i)); }
  assert.deepEqual(days, [1, 8, 15]);
});
test('אין סוף למשחק: אחרי חודש יש שיא, הטעמים מתחלפים והדוכן נשאר', () => {
  const n = net(300), rnd = seeded(2); n.stands.home.up.juicer = 2; let sum = 0;
  for (let i = 0; i < MONTH * 3; i++) {
    plan(n, 'home'); C.openDay(n, rnd); sum += n.report.sum;
    if (C.monthEnds(n)) { assert.equal(n.month, sum); assert.ok(Object.keys(n.stands.home.learned).length); sum = 0; C.nextDay(n, rnd); assert.equal(n.month, 0); assert.ok(n.best !== null); assert.deepEqual(n.stands.home.learned, {}); } else C.nextDay(n, rnd);
  }
  assert.equal(n.day, MONTH * 3 + 1); assert.equal(n.stands.home.up.juicer, 2);
});
test('שיפור של הרשת עובד בכל הדוכנים, גם אחרי טעינה', () => {
  let n = net(5000, ['home', 'haifa']); C.buyPerk(n, 'supplier'); C.buyPerk(n, 'brand'); assert.equal(n.cash, 5000 - PERKS.supplier.price[0] - PERKS.brand.price[0]);
  n = C.revive(JSON.parse(JSON.stringify(n))); C.buyPerk(n, 'supplier');
  for (const id of C.ids(n)) { assert.ok(Math.abs(E.basePrices(n.stands[id]).lemon - 0.8) < 1e-9); assert.equal(Math.round(n.stands[id].rep), 58); }
});
test('שמירות ישנות: העונה, הכוכבים, המנהלים והקופות עוברים לרשת', () => {
  const season = phase => { const s = E.newStand(seeded(4), { cash: 60 }); delete s.earned; s.grandma = true; s.up.juicer = 1; if (phase === 'evening') E.openDay(s, seeded(1)); s.cash = 700; s.day = 9; return s; };
  for (const phase of ['morning', 'evening']) {
    const n = C.migrate(season(phase), { purse: 80, cities: { home: { best: 950, stars: 2, boss: 'senior', slow: null }, haifa: { best: 400, stars: 1, boss: 'junior', slow: null } }, perks: { supplier: 1, brand: 0, forecast: 0 } }, 950, seeded(1));
    assert.equal(n.cash, 780); assert.equal(n.day, 9); assert.equal(n.phase, phase); assert.equal(n.stands.home.up.juicer, 1);
    assert.equal(C.starsIn(n, 'home'), 2); assert.equal(C.starsIn(n, 'haifa'), 1); assert.equal(n.stands.haifa.boss.id, 'junior'); assert.equal(n.stands.haifa.perks, n.perks);
    if (phase === 'morning') { plan(n, 'home'); C.openDay(n, seeded(1)); } C.nextDay(n, seeded(1)); assert.equal(n.day, 10);
  }
  const best = C.migrate(null, null, 950, seeded(1)); assert.deepEqual(C.ids(best), ['home']); assert.equal(C.starsIn(best, 'home'), 2); assert.equal(best.cash, 60);
  assert.deepEqual(C.ids(C.migrate(null, null, null)), []);
  const old = season('morning'); for (const k of ['city', 'tastes', 'learned', 'perks', 'event', 'ad', 'cheap']) delete old[k]; const n = C.migrate(old, null, null, seeded(1)); plan(n, 'home'); C.openDay(n, seeded(1)); assert.ok(Number.isFinite(n.cash));
});
test('המנהל בוחר מקום לבד, ואם קבעו לו מקום הוא נשאר בו', () => {
  const n = net(2000), s = n.stands.home; Object.assign(s.up, { juicer: 3, helper: 2, stand: 1 }); s.forecast = { sky: 'sun', temp: 30 }; s.event = null; s.plan.place = 0;
  s.boss = { id: 'senior', budget: 0 }; const free = C.lineup(n)[0]; assert.ok(free.plan.place > 0);
  s.boss.place = 'home'; const fixed = C.lineup(n)[0]; assert.equal(fixed.plan.place, 0); assert.ok(free.gain >= fixed.gain);
  assert.equal(s.plan.place, 0);
});
test('ביום שצפוי הפסד המנהל לא פותח ולא מקבל שכר, גם כשזה הדוכן היחיד', () => {
  const n = net(2000), s = n.stands.home; s.forecast = s.weather = { sky: 'rain', temp: 17 }; s.event = null; s.rep = 10; s.boss = { id: 'senior', budget: 0, place: 'mall' };
  assert.equal(C.lineup(n)[0].kind, 'rest'); C.openDay(n, seeded(1)); assert.equal(n.cash, 2000); assert.equal(n.watch, null); assert.equal(s.log[0].kind, 'rest');
});
test('המנהל שומר על תקציב היום, ותקציב גדול לא מוריד את הרווח הצפוי', () => {
  for (let i = 1; i < 60; i++) { const n = net(3000, ['home'], i), s = n.stands.home; s.up = { juicer: i % 4, helper: i % 3 }; s.forecast = { sky: ['sun', 'rain', 'heat'][i % 3], temp: 17 + i % 20 }; let was = -1e9;
    for (const budget of [60, 120, 250, 0]) { const r = C.preview(n, 'home', { id: i % 2 ? 'junior' : 'senior', budget }); if (budget && r.plan) assert.ok(r.out <= budget + BOSSES[i % 2 ? 'junior' : 'senior'].wage); if (r.gain !== undefined) { assert.ok(r.gain >= was); was = r.gain; } } }
});
test('היומן זוכר מה עשה כל דוכן, עד גבול הימים', () => {
  const n = net(2000, ['home', 'haifa']), rnd = seeded(4); n.stands.haifa.boss = { id: 'junior', budget: 0 };
  for (let d = 0; d < LOG + 5; d++) { if (d % 2) plan(n, 'home'); C.openDay(n, rnd); for (const r of n.report.rows) { const x = n.stands[r.id].log[0]; assert.equal(x.day, n.day); assert.equal(x.profit, r.profit); assert.equal(x.kind, r.kind); } C.nextDay(n, rnd); }
  assert.equal(n.stands.home.log.length, LOG); assert.equal(C.average(n.stands.home, 'self').days, LOG / 2); assert.equal(C.average(n.stands.home, 'boss').days, 0);
});
test('איזון: מנהל משתלם בכל גודל של דוכן, מנוסה יותר ממתחיל, ומי שמשחק טוב מרוויח הרבה יותר', () => {
  for (const [up, place] of [[{}, 0], [{ juicer: 1, sign: 1 }, 1], [{ juicer: 3, helper: 2, sign: 1, stand: 1 }, 2]]) {
    const [me, top, junior, senior] = ['learner', 'best', 'junior', 'senior'].map(w => mature(w, up, place, 50));
    assert.ok(junior > me * 0.6 && senior > junior && top > senior * 1.25, `${me} ${top} ${junior} ${senior}`);
  }
});
test('איזון: דוכן שני בשבועיים הראשונים, וכל הכוכבים לוקחים יותר מחודש', () => {
  const s = chainStats('learner', 'junior', 90, 40); assert.ok(s.open <= 14, JSON.stringify(s)); assert.ok(Math.max(s.star.home3, s.star.haifa3) > MONTH, JSON.stringify(s)); assert.ok(s.got > 45, JSON.stringify(s));
});
test('אילת: אף פעם לא יורד גשם, והקרח עולה פי 3', () => {
  const rnd = seeded(8), s = E.newStand(rnd, { city: 'eilat' }), home = E.newStand(rnd);
  assert.ok(Math.abs(E.basePrices(s).ice - E.basePrices(home).ice * 3) < 1e-9); assert.equal(E.basePrices(s).lemon, E.basePrices(home).lemon);
  for (let i = 0; i < 300; i++) { E.nextDay(s, rnd); assert.ok(['sun', 'heat'].includes(s.weather.sky)); assert.ok(['sun', 'heat'].includes(s.forecast.sky)); }
});
test('ירושלים: אותה טעות במתכון עולה יותר מאשר בעיר הבית', () => {
  const taste = city => { const s = E.newStand(seeded(3), { city }), t = E.tasteOf(s, E.places(s)[0]); Object.assign(s.plan, { lemon: t.lemon + 1, sugar: t.sugar, ice: E.idealIce(s.weather.temp) }); E.openDay(s, seeded(1)); return s.report.taste; };
  assert.ok(taste('jerusalem') < taste('home'));
});
test('תל אביב: מי שיקר מהדוכן ממול מאבד לקוחות, ומחיר שווה לא', () => {
  const s = E.newStand(seeded(3), { city: 'telaviv' }), L = E.places(s)[0], count = price => E.interested(s, L, s.weather, null, price);
  assert.ok(s.rival >= 5 && s.rival <= 8); assert.equal(count(s.rival), count(2)); assert.ok(count(s.rival + 1) < count(s.rival) * 0.6);
  s.plan.price = s.rival + 1; E.openDay(s, seeded(1)); assert.equal(s.report.lost, s.rival);
  assert.equal(E.newStand(seeded(3)).rival, undefined);
});
test('בכל עיר יש ארבעה מקומות, הראשון חינם, וגם מנהל מתחיל מרוויח בה', () => {
  for (const c of CITIES) { assert.equal(c.places.length, 4); assert.equal(c.places[0].rent, 0); assert.equal(new Set(c.places.map(p => p.id)).size, 4); assert.ok(mature('junior', {}, 0, 25, c.id) > 30, c.id); }
});
test('שדרוג בבוקר: רק ממה שפנוי, ובלי לפגוע בתוכנית של דוכן אחר', () => {
  const n = net(300, ['home', 'haifa']), a = plan(n, 'home', { cups: 40 }), out = E.outlay(a), s = C.enter(n, 'haifa');
  assert.ok(C.buyUpgrade(n, s, 'juicer')); assert.equal(n.cash, 180); assert.equal(s.cash, 180 - out); assert.equal(E.outlay(a), out);
  n.cash = out + 100; C.enter(n, 'haifa'); assert.ok(!C.buyUpgrade(n, s, 'helper')); assert.equal(n.cash, out + 100);
});
test('מקום מתעייף בימים רצופים ומתאושש, והמקום הראשון לא מתעייף', () => {
  const n = net(9000), rnd = seeded(2), s = n.stands.home, day = place => { s.event = null; plan(n, 'home', { place }); C.openDay(n, rnd); C.nextDay(n, rnd); }, at = i => Math.round(E.tired(s, E.places(s)[i]) * 100);
  const seen = []; for (let i = 0; i < 6; i++) { day(3); seen.push(at(3)); } assert.deepEqual(seen, [0, 20, 40, 60, 60, 60]);
  assert.equal(E.restDays(s, E.places(s)[3]), 2); day(0); assert.equal(at(3), 20); assert.equal(E.restDays(s, E.places(s)[3]), 1); day(0); assert.equal(at(3), 0); assert.equal(at(0), 0);
  // מנהל שבוחר לבד עוזב מקום שנשחק, ומנהל שקבעו לו מקום נשאר
  s.boss = { id: 'senior', budget: 0 }; s.event = null; s.tired = {}; const spot = () => E.places(s)[C.bossPlan(s, 9000).plan.place], best = spot();
  s.tired = { [best.id]: 4 }; assert.notEqual(spot().id, best.id); s.boss.place = best.id; assert.equal(spot().id, best.id); s.boss = null; s.tired = {};
  day(2); day(2); C.openDay(n, rnd); assert.equal(at(2), 0);          // יום סגור הוא גם מנוחה
});
test('פרסום חוזר נחלש, ואחרי שבוע בלעדיו חוזר לכוחו', () => {
  const n = net(9000), rnd = seeded(2), s = n.stands.home, day = ad => { plan(n, 'home', { ad }); C.openDay(n, rnd); C.nextDay(n, rnd); };
  day('paper'); assert.equal(E.adBoost(s, 'paper'), 0.125); assert.equal(E.adBoost(s, 'radio'), 0.5); day('paper'); assert.equal(E.adBoost(s, 'paper'), 0.0625);
  for (let i = 0; i < 6; i++) day(null); assert.ok(E.adBoost(s, 'paper') < 0.25); day(null); assert.equal(E.adBoost(s, 'paper'), 0.25);
});
test('איזון: שגרה קבועה מרוויחה פחות ממנהל, ומי שמתכנן כל יום מרוויח הכי הרבה', () => {
  for (const c of ['home', 'telaviv']) { const [lazy, boss, smart] = ['lazy', 'senior', 'smart'].map(w => routine(w, c, 6)); assert.ok(lazy < boss && smart > boss * 1.5, `${c} ${lazy} ${boss} ${smart}`); }
});

const orchard = (n, lemons = GROVE.max) => { n.grove = { paid: GROVE.price, lemons, pick: 'stands', market: 3 }; return n; };
test('פרדס: משלמים בחלקים, אף פעם לא יותר מהפנוי או מהמחיר', () => {
  const n = net(3000 + LEAVE); assert.ok(!C.pay(n, 'grove', 3001)); assert.ok(!C.pay(n, 'grove', 0)); assert.ok(C.pay(n, 'grove', 3000)); assert.equal(n.cash, LEAVE); assert.equal(C.stage(n, 'grove'), 1); assert.ok(!C.grown(n)); assert.equal(C.harvest(n), 0);
  n.cash = 1000; plan(n, 'home', { cups: 30 }); const free = C.spare(n); assert.ok(free < 1000 - LEAVE && !C.pay(n, 'grove', free + 1)); assert.ok(C.pay(n, 'grove', free)); assert.equal(n.cash, 1000 - free); n.cash = 9000; C.pay(n, 'grove', 9000); assert.equal(n.cash, 9000 - (5000 - free)); assert.ok(C.grown(n)); assert.equal(C.stage(n, 'grove'), 3); assert.equal(n.grove.lemons, GROVE.start); assert.ok(!C.pay(n, 'grove', 1));
});
test('פרדס: לימונים לדוכנים חוסכים כסף, והקופה תמיד מסתדרת', () => {
  const rnd = seeded(4), n = orchard(net(9000, ['home', 'haifa', 'eilat'])); n.stands.haifa.boss = { id: 'senior', budget: 0 }; let gave = 0;
  for (let i = 0; i < 40; i++) {
    plan(n, 'home', { cups: 40 }); n.grove.pick = i % 12 ? 'stands' : 'sell'; const cash = n.cash, had = n.grove.lemons, most = C.harvest(n), price = n.grove.market; C.openDay(n, rnd); const g = n.report.grove;
    assert.equal(n.cash, cash + n.report.sum + n.report.gift - n.report.repaid); assert.equal(n.grove.lemons, had - g.lemons); assert.ok(n.grove.lemons >= 0);
    if (i % 12) { assert.ok(g.lemons <= most); gave += g.lemons; } else { assert.equal(g.lemons, had); assert.equal(g.worth, Math.round(had * price)); assert.ok(!n.stands.home.report.grove); }
    C.nextDay(n, rnd); assert.equal(n.grove.pick, 'stands'); assert.ok(n.grove.lemons <= GROVE.max && GROVE.market.includes(n.grove.market));
  }
  assert.ok(gave > 0);
});
test('פרדס: כוסות שלא נמכרו לא מקבלות לימונים, ושמירה ישנה מקבלת שדה ריק', () => {
  const n = orchard(net(9000)); plan(n, 'home', { cups: 40, price: 12, lemon: 8 }); C.openDay(n, seeded(2)); const r = n.stands.home.report; assert.equal(n.report.grove.lemons, Math.round((r.sold + r.given) * 8 / 8));
  const old = net(100); delete old.grove; C.revive(old); assert.equal(C.stage(old, 'grove'), 0); assert.equal(C.harvest(old), 0);
});
test('פרדס: למכור רק כשהמחיר גבוה משתלם יותר מלא לגעת, ולמכור תמיד משתלם פחות', () => {
  const run = when => { const rnd = seeded(9); let left = GROVE.max, sum = 0; for (let i = 0; i < 6000; i++) { const m = GROVE.market[Math.floor(rnd() * GROVE.market.length)], sell = when(m, left), take = sell ? left : Math.max(0, left - GROVE.keep); sum += take * (sell ? m : 1); left = C.overnight(left - take); } return sum / 6000; };
  const never = run(() => false), always = run(() => true), wise = run((m, left) => m >= 2.4 && left > GROVE.max * 0.6); assert.ok(always < never * 0.6 && wise > never * 1.2, [always, never, wise].join());
});

const van = (cash = 9000, cities = ['home', 'haifa']) => { const n = orchard(net(cash, cities)); n.truck.paid = TRUCK.price; n.day = TRUCK.every - 1; C.openDay(n, seeded(1)); C.nextDay(n, seeded(2)); return n; };
test('פרויקטים נבנים לפי הסדר', () => { const n = net(90000); assert.ok(!C.pay(n, 'truck', 100)); C.pay(n, 'grove', 90000); assert.equal(C.nextProject(n), 'truck'); assert.ok(C.pay(n, 'truck', 90000)); assert.equal(C.nextProject(n), 'factory'); });
test('פסטיבל: פעם בשבוע, שתי הצעות שונות בערים שיש בהן דוכן', () => {
  const n = van(), rnd = seeded(8); let seen = 0;
  for (let i = 0; i < 60; i++) { assert.equal(!!n.truck.offers, n.day % TRUCK.every === 0); if (n.truck.offers) { seen++; const [a, b] = n.truck.offers; assert.notEqual(a.kind, b.kind); assert.ok(n.stands[a.city] && n.stands[b.city]); assert.ok(C.mustChoose(n)); } C.openDay(n, rnd); assert.ok(!n.report.truck); C.nextDay(n, rnd); }
  assert.ok(seen >= 8); assert.equal(net().truck.offers, null);
});
test('פסטיבל: הקופה מסתדרת, המשאית שומרת כסף לעצמה, ואי אפשר להעמיס בלי כסף', () => {
  for (let i = 0; i < 60; i++) {
    const n = van(700 + i * 90); n.cash = 700 + i * 90; n.stands.haifa.boss = { id: 'senior', budget: 0 }; const all = C.free(n), ok = C.send(n, i % 2, 100 * (1 + i % 8)); assert.equal(ok, C.free(n) >= 0 && !!n.truck.go); assert.ok(C.free(n) >= 0);
    if (ok) assert.equal(C.free(n), all - C.truckOut(n)); plan(n, 'home', { cups: 200, place: 3 }); const cash = n.cash; C.openDay(n, seeded(i)); assert.equal(n.cash, cash + n.report.sum + n.report.gift - n.report.repaid); assert.ok(n.cash >= 0);
    const t = n.report.truck; assert.equal(!!t, ok); if (t) { assert.equal(t.sold, Math.min(t.cups, t.came)); assert.equal(t.profit, t.income - t.cost - t.fee); } assert.equal(n.truck.go, null); assert.equal(n.truck.offers, null);
  }
});
test('פסטיבל: גשם, חום ומוניטין משנים כמה באים, וכשהתחזית נכונה הקהל בתוך הטווח', () => {
  const n = van(), s = n.stands.home, mid = kind => C.expect(n, { kind, city: 'home' })[1], at = (sky, temp, rep) => { s.forecast = { sky, temp }; s.rep = rep; };
  at('sun', 28, 60); const m = mid('music'), f = mid('food'), b = mid('beach'), fair = mid('fair'); at('rain', 18, 90); assert.ok(mid('music') < m / 2 && mid('food') > f && mid('beach') < b / 3); assert.equal(mid('fair'), fair);
  for (let i = 0; i < 40; i++) { const q = van(), at = i % 2, o = q.truck.offers[at]; q.stands[o.city].weather = q.stands[o.city].forecast; const [a, z] = C.expect(q, o); C.send(q, at, 100); C.openDay(q, seeded(i)); assert.ok(q.report.truck.came >= a && q.report.truck.came <= z); }
  assert.deepEqual(Object.keys(FESTS).length, 4);
});
test('פסטיבל: מי שקורא את המסך מרוויח יותר ממי שבוחר בלי לחשוב', () => { const lazy = projectStats('learner', 'lazy', 3).trip, wise = projectStats('learner', 'wise', 3).trip; assert.ok(wise > lazy * 1.3, [lazy, wise].join()); });

const plant = (cash = 9000) => { const n = van(cash); n.truck.offers = null; n.cash = FACTORY.price + LEAVE; assert.ok(C.pay(n, 'factory', FACTORY.price, seeded(3))); n.cash = cash; return n; };
test('מפעל: אחרי שבונים בוחרים חוזה, אפשר להתחרט רק עד שפותחים את היום, ואחרי שבוע באים חוזים חדשים', () => {
  const n = plant(), rnd = seeded(5); assert.ok(C.mustSign(n)); assert.deepEqual(n.factory.offers.map(o => o.cups), FACTORY.sizes);
  C.sign(n, 2); C.sign(n, 0); assert.equal(n.factory.deal.cups, FACTORY.sizes[0]); assert.ok(!C.mustSign(n));
  for (let i = 1; i <= FACTORY.days; i++) { C.openDay(n, rnd); assert.equal(n.report.factory.left, FACTORY.days - i); C.nextDay(n, rnd); if (i < FACTORY.days) { assert.equal(n.factory.offers, null); C.sign(n, 1); assert.equal(n.factory.deal.cups, FACTORY.sizes[0]); } }
  assert.ok(C.mustSign(n)); C.openDay(n, rnd); assert.equal(n.report.factory, null); const same = n.factory.offers; C.nextDay(n, rnd); assert.equal(n.factory.offers, same);
});
test('מפעל: הקופה מסתדרת בכל יום, הקנס לא גדול מהתשלום, ומשמרת לילה דורשת כסף', () => {
  for (let i = 0; i < 40; i++) {
    const n = plant(2000), rnd = seeded(i); n.stands.haifa.boss = { id: 'senior', budget: 0 }; C.sign(n, i % 3); let sum = 0;
    for (;;) {
      const all = C.free(n); if (i % 2 && C.night(n, true)) assert.equal(C.free(n), all - FACTORY.night);
      const cash = n.cash; C.openDay(n, rnd); assert.equal(n.cash, cash + n.report.sum + n.report.gift - n.report.repaid); assert.ok(n.cash >= 0); assert.ok(!n.factory.night);
      const f = n.report.factory; sum += f.profit; if (f.end) { assert.equal(f.end.given + f.end.short, f.cups); assert.ok(f.end.fine <= f.end.income); assert.equal(sum, f.end.profit); break; }
      C.nextDay(n, rnd);
    }
  }
  const poor = plant(FACTORY.night - 1); C.sign(poor, 0); assert.ok(!C.night(poor, true)); assert.equal(poor.factory.night, false);
});
test('מפעל: אין חוזה אחד שתמיד הכי טוב, ומי שקורא את המסך מרוויח יותר', () => {
  const [lazy, wise] = ['lazy', 'wise'].map(p => projectStats('best', p, 3, 90).deal); assert.ok(wise > lazy * 1.1, [lazy, wise].join());
});
test('פארק: היעד האחרון, זוכר באיזה יום נבנה, ושמירה ישנה ממשיכה', () => {
  const n = plant(); assert.equal(C.nextProject(n), 'park'); n.cash = 90000; assert.ok(C.pay(n, 'park', 90000)); assert.equal(n.cash, 90000 - PARK.price); assert.equal(n.park.day, n.day); assert.equal(C.nextProject(n), undefined);
  const old = van(); delete old.factory; delete old.park; C.revive(old); assert.equal(C.nextProject(old), 'factory'); C.openDay(old, seeded(1)); C.nextDay(old, seeded(1)); assert.equal(old.factory.offers, null);
});
