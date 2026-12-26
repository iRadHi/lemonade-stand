// בוטים שמשחקים עונות שלמות, כדי לבדוק איזון: npm run sim
import * as E from '../src/rules/economy.js';
import { CITIES, ADS } from '../src/rules/data.js';
import { seeded } from './rnd.js';

// רמה נוספת קונים רק אם אתמול הקיבולת נגמרה (s.full)
const shop = (s, list, keep) => { if (s.day < 11) list.forEach(id => { if (((!s.up[id] && !['helper', 'stand'].includes(id)) || s.full) && s.cash > (id === 'stand' ? 250 : keep) + E.nextPrice(s, id)) E.buyUpgrade(s, id); }); };
export const BOTS = {
  random: (s, r) => ({ place: 0, price: 2 + Math.floor(r() * 9), cups: 10 + Math.floor(r() * 50), lemon: 1 + Math.floor(r() * 8), sugar: 1 + Math.floor(r() * 8), ice: Math.floor(r() * 5) }),
  same: () => ({ place: 0, price: 4, cups: 25, lemon: 4, sugar: 4, ice: 2 }),
  learner(s) {
    shop(s, ['sign', 'juicer', 'helper'], 150);
    if (E.needsAnswer(s)) E.answer(s, s.event.id === 'order' && s.event.cups < 25);
    // הולך לפי ההמלצה שבמסך, ומתקדם למקום הבא כשיש כסף
    const f = s.forecast, place = s.cash > 250 ? 2 : s.cash > 110 ? 1 : 0, L = E.advice(s, E.places(s)[place], f);
    // כמות ומחיר: מתחיל זהיר, ומשנה לפי הרמז של אתמול באותו מקום
    const mem = (s.mem ||= {})[place] ||= { cups: 30, price: 4 + (place > 1) }, r = s.last;
    if (r && r.place === place) {
      if (r.hint === 'soldout' || r.hint === 'queue') { mem.cups += 15; if (r.hint === 'queue') mem.price++; }
      if (r.hint === 'left') mem.cups -= 10;
      if (r.hint === 'pricey') mem.price--;
      if (r.hint === 'good') mem.price++;
    }
    mem.cups = Math.max(10, Math.min(mem.cups, E.capacity(s)));
    return { place, price: Math.max(2, mem.price), cups: Math.round(mem.cups * (f.sky === 'rain' ? 0.5 : 1)), lemon: L.lemon, sugar: L.sugar, ice: L.ice };
  },
  best(s) {
    shop(s, ['juicer', 'sign', 'helper', 'stand', 'cooler'], 60);
    if (E.needsAnswer(s)) E.answer(s, s.event.id === 'deal' ? E.capacity(s) > 60 : s.event.pay / s.event.cups > 4 || s.forecast.sky === 'rain');
    const f = s.forecast; let b = null;
    E.places(s).forEach((L, i) => {
      if (i && (!E.placeOpen(s, i) || s.cash < L.rent + 60)) return;
      const t = E.tasteOf(s, L), w = E.weatherAt(L, f), own = E.ordered(s);
      for (const ad of [null, ...Object.keys(ADS)]) if (!ad || (!s.ad && s.cash > ADS[ad].price + L.rent + 120))
      for (let price = 2; price <= 12; price++) {
        const z = (L.pays + (w.temp - 26) * 0.12 + (s.rep - 50) * 0.04 - price) / 1.2;
        const q = Math.min(E.interested(s, L, f, s.ad?.id || ad) / (1 + Math.exp(-1.7 * z)), E.capacity(s) - own), v = q * (price - E.unitCost({ ...t, ice: 2 }, s)) - L.rent - (ad ? ADS[ad].price / Math.min(ADS[ad].days, 15 - s.day) : 0);
        if (!b || v > b.v) b = { v, place: i, price, ad, cups: Math.ceil(q * 1.1) + own, lemon: t.lemon, sugar: t.sugar, ice: E.idealIce(w.temp) };
      }
    });
    delete b.v;
    // משחררים עובדים שלא צריך היום
    b.staff = E.level(s, 'helper'); while (b.staff && E.fullCapacity(s) - (E.level(s, 'helper') - b.staff + 1) * 40 >= b.cups) b.staff--;
    return b;
  }
};
export function season(bot, rnd, opt) {
  const s = E.newSeason(rnd, opt);
  for (;;) { Object.assign(s.plan, BOTS[bot](s, rnd)); E.openDay(s, rnd); s.full = s.report.queue > 0; s.last = { place: s.plan.place, hint: s.report.hint }; if (E.isLastDay(s)) return s; E.nextDay(s, rnd); }
}
export function stats(bot, n = 3000, opt = {}) {
  const goals = CITIES.find(c => c.id === (opt.city || 'home')).goals;
  const rnd = seeded(7), all = Array.from({ length: n }, () => season(bot, rnd, opt).cash).sort((a, b) => a - b);
  return { median: all[n >> 1], p10: all[Math.floor(n * .1)], p90: all[Math.floor(n * .9)], stars: [1, 2, 3].map(k => Math.round(all.filter(c => E.stars(c, goals) >= k).length / n * 100)) };
}
const all = { supplier: 2, brand: 2, forecast: 1 };
if (process.argv[1].endsWith('sim.js')) for (const [name, opt] of [['home', {}], ['haifa', { city: 'haifa' }], ['haifa +150', { city: 'haifa', boost: 150 }], ['haifa, כל השיפורים', { city: 'haifa', boost: 150, perks: all }]]) for (const b in BOTS) console.log(name, b.padEnd(8), JSON.stringify(stats(b, 1500, opt)));
