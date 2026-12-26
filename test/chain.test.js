import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/rules/chain.js';
import * as E from '../src/rules/economy.js';
import { BOSSES, LOAN, MONTH, PERKS, SETUP } from '../src/rules/data.js';
import { seeded } from './rnd.js';
import { chainStats, mature } from './sim.js';

const net = (cash = 60, cities = ['home'], seed = 1) => { const n = C.newNet(); n.cash = 1e5; cities.forEach(id => C.openStand(n, id, seeded(seed))); n.cash = cash; return n; };
const plan = (n, id, p = {}) => { const s = C.enter(n, id); Object.assign(s.plan, p); if (p.cups !== undefined) s.want = p.cups; E.refit(s); s.ready = true; return s; };

test('כל עיר בנויה פתוחה מההתחלה, הדוכן הראשון חינם והבא עולה כסף', () => {
  for (const id of ['home', 'haifa']) { const n = C.newNet(); assert.ok(C.openStand(n, id, seeded(1))); assert.equal(n.cash, 60); assert.deepEqual(C.ids(n), [id]); }
  const n = net(SETUP[1] + 20); assert.ok(C.openStand(n, 'haifa', seeded(1))); assert.equal(n.cash, 20);
  const poor = net(SETUP[1]); assert.ok(!C.openStand(poor, 'haifa', seeded(1))); assert.equal(poor.cash, SETUP[1]);
  assert.ok(!C.openStand(C.newNet(), 'eilat', seeded(1)));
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
  C.openDay(n, seeded(1)); assert.ok(n.stands.haifa.report.made > 0); assert.equal(n.stands.haifa.report.boss, 15);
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
test('איזון: כדאי להיכנס לדוכן בעצמך, אבל גם מנהל מרוויח', () => {
  const up = { juicer: 1, sign: 1 }, [me, top, junior, senior] = ['learner', 'best', 'junior', 'senior'].map(w => mature(w, up, 1, 50));
  assert.ok(junior > 20 && senior > junior && me > senior && top > me, `${me} ${top} ${junior} ${senior}`);
});
test('איזון: דוכן שני בשבועיים הראשונים, וכל הכוכבים לוקחים יותר מחודש', () => {
  const s = chainStats('learner', 'junior', 90, 40); assert.ok(s.open <= 14, JSON.stringify(s)); assert.ok(Math.max(s.star.home3, s.star.haifa3) > MONTH, JSON.stringify(s)); assert.ok(s.got > 45, JSON.stringify(s));
});
