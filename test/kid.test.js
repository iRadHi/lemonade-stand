import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../src/rules/kid.js';
import { seeded } from './rnd.js';

test('הזמנות: תמיד עד 10, ובטווח של השלב', () => {
  const rnd = seeded(1);
  for (let i = 0; i < 5000; i++) {
    const lv = 1 + i % 5, o = K.makeOrder(lv, rnd), all = [...Object.values(o.need || {}), o.pay];
    assert.ok(all.every(n => n >= 1 && n <= 10), JSON.stringify(o));
    if (lv === 1) assert.ok(o.need.lemon <= 3);
    if (lv === 5) assert.equal(o.pay, o.parts[0] + o.parts[1]);
  }
});
test('תשובות: שלוש שונות, כולל הנכונה', () => {
  const rnd = seeded(2);
  for (let n = 1; n <= 10; n++) for (let i = 0; i < 50; i++) { const c = K.choices(n, rnd); assert.equal(new Set(c).size, 3); assert.ok(c.includes(n) && c.every(x => x > 0)); }
});
test('עולים אחרי 8 מתוך 10, יורדים אחרי 3 קשיים', () => {
  const k = K.newKid();
  [1, 0, 1, 1, 1, 0, 1, 1, 1].forEach(v => assert.equal(K.record(k, !!v), 0));
  assert.equal(K.record(k, true), 1);
  assert.equal(k.level, 2);
  assert.deepEqual([K.record(k, false), K.record(k, false), K.record(k, false)], [0, 0, -1]);
  assert.equal(k.level, 1);
});
test('שלב שהורה קבע לא משתנה', () => {
  const k = K.newKid(); k.auto = false; k.level = 3;
  for (let i = 0; i < 20; i++) K.record(k, i > 10);
  assert.equal(k.level, 3);
});
test('אחרי יום ראשון יש מספיק לקישוט', () => {
  for (let i = 0; i < 200; i++) { const k = K.newKid(), rnd = seeded(i); while (!K.dayDone(k)) K.serve(k, K.makeOrder(1, rnd)); assert.ok(K.anyToBuy(k)); }
});
test('מספרים בעברית', () => {
  assert.equal(K.amount(1, 'lemon'), 'לימון אחד');
  assert.equal(K.amount(3, 'lemon'), 'שלושה לימונים');
  assert.equal(K.amount(4, 'ice'), 'ארבע קוביות קרח');
});
