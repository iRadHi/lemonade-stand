// החוקים של מצב הצעירים: הזמנות לפי שלב, ומעבר בין שלבים. בלי DOM
import { DECOR, KID_CUSTOMERS, STICKERS } from './data.js';

export const newKid = () => ({ level: 1, auto: true, coins: 0, owned: [], stickers: 0, day: 1, served: 0, total: 0, recent: [], practice: {} });

const int = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));

/*
 * kind: 'make'   שמים כמות מדויקת. need: { lemon, ice }. digits: מציגים רק ספרה
 *       'change' בקנקן כבר יש start, וצריך אחד יותר או פחות
 *       'sum'    שתי כוסות עם מחירים, וצריך לומר כמה ביחד
 */
export function makeOrder(level, rnd = Math.random) {
  const pay = int(rnd, 1, 3);
  if (level === 1) return { kind: 'make', need: { lemon: int(rnd, 1, 3) }, pay };
  if (level === 2) return { kind: 'make', need: { lemon: int(rnd, 1, 5), ice: int(rnd, 1, 5) }, pay };
  if (level === 3) return { kind: 'make', need: { lemon: int(rnd, 3, 10) }, digits: true, pay };
  if (level === 4) {
    const step = rnd() < 0.6 ? 1 : -1, start = step > 0 ? int(rnd, 2, 9) : int(rnd, 3, 10);
    return { kind: 'change', start, step, need: { lemon: start + step }, pay };
  }
  const a = int(rnd, 1, 5), b = int(rnd, 1, 5);
  return { kind: 'sum', parts: [a, b], pay: a + b };
}

// שלוש תשובות קרובות, בלי כפילויות ובלי 0
export function choices(right, rnd = Math.random) {
  const near = [right - 2, right - 1, right + 1, right + 2].filter(n => n >= 1 && n <= 11);
  const list = [right];
  while (list.length < 3) list.push(...near.splice(int(rnd, 0, near.length - 1), 1));
  return list.sort((a, b) => a - b);
}

// firstTry: הצליח בלי עזרה. מחזיר 1 אם עלה שלב, 1- אם ירד, 0 אם נשאר
export function record(k, firstTry) {
  const p = k.practice[k.level] || (k.practice[k.level] = { done: 0, first: 0 });
  p.done++;
  if (firstTry) p.first++;
  k.recent = [...k.recent, firstTry].slice(-10);
  if (!k.auto) return 0;
  if (k.recent.length === 10 && k.recent.filter(Boolean).length >= 8 && k.level < 5) { k.level++; k.recent = []; return 1; }
  if (k.recent.length >= 3 && k.recent.slice(-3).every(v => !v)) { k.recent = []; if (k.level > 1) { k.level--; return -1; } }
  return 0;
}

export function serve(k, order) { k.coins += order.pay; k.served++; k.total++; }
export const dayDone = k => k.served >= KID_CUSTOMERS;
export const canBuy = (k, d) => !k.owned.includes(d.id) && k.coins >= d.price;
export const anyToBuy = k => DECOR.some(d => canBuy(k, d));
export function buyDecor(k, d) { if (!canBuy(k, d)) return false; k.coins -= d.price; k.owned.push(d.id); return true; }
export function endDay(k) { k.day++; k.served = 0; k.stickers++; }
export const sticker = i => STICKERS[i % STICKERS.length];

/* ---------- מספרים בעברית ---------- */
const FEM = ['אפס', 'אחת', 'שתיים', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר', 'אחת עשרה'];
const MASC = ['אפס', 'אחד', 'שניים', 'שלושה', 'ארבעה', 'חמישה', 'שישה', 'שבעה', 'שמונה', 'תשעה', 'עשרה', 'אחד עשר'];
const NOUNS = {
  lemon: { one: 'לימון אחד', two: 'שני לימונים', many: 'לימונים', words: MASC },
  ice: { one: 'קוביית קרח אחת', two: 'שתי קוביות קרח', many: 'קוביות קרח', words: FEM },
  coin: { one: 'מטבע אחד', two: 'שני מטבעות', many: 'מטבעות', words: MASC }
};
export const count = n => FEM[n];
export const amount = (n, noun) => { const w = NOUNS[noun]; return n === 1 ? w.one : n === 2 ? w.two : `${w.words[n]} ${w.many}`; };
