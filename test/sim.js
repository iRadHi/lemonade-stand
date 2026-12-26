// בוטים שמשחקים ימים רבים, כדי לבדוק איזון: npm run sim
import * as E from '../src/rules/economy.js';
import * as C from '../src/rules/chain.js';
import { ADS, PERKS, BUDGETS, GROVE, FESTS, TRUCK, FACTORY } from '../src/rules/data.js';
import { seeded } from './rnd.js';

// רמה נוספת קונים רק אם אתמול הקיבולת נגמרה (s.full)
const shop = (s, list, keep) => { if (s.short !== true) list.forEach(id => { if (((!s.up[id] && !['helper', 'stand'].includes(id)) || s.full) && s.cash > (id === 'stand' ? 250 : keep) + E.nextPrice(s, id)) E.buyUpgrade(s, id); }); };
export const BOTS = {
  random: (s, r) => ({ place: 0, price: 2 + Math.floor(r() * 9), cups: 10 + Math.floor(r() * 50), lemon: 1 + Math.floor(r() * 8), sugar: 1 + Math.floor(r() * 8), ice: Math.floor(r() * 5) }),
  same: () => ({ place: 0, price: 4, cups: 25, lemon: 4, sugar: 4, ice: 2 }),
  learner(s) {
    shop(s, ['sign', 'juicer', 'helper'], 150);
    if (E.needsAnswer(s)) E.answer(s, s.event.id === 'order' && s.event.cups < 25);
    // הולך לפי ההמלצה שבמסך, ומתקדם למקום הבא כשיש כסף
    const f = s.forecast, top = s.cash > 250 ? 2 : s.cash > 110 ? 1 : 0, place = top && E.tired(s, E.places(s)[top]) > 0 ? top - 1 : top, L = E.advice(s, E.places(s)[place], f);
    // כמות ומחיר: מתחיל זהיר, וזוכר לכל מקום מה הרמז אמר עליו
    const of = i => (s.mem ||= {})[i] ||= { cups: 30, price: 4 + (i > 1) }, r = s.last, mem = of(place);
    if (r) {
      const was = of(r.place);
      if (r.hint === 'soldout' || r.hint === 'queue') { was.cups += 15; if (r.hint === 'queue') was.price++; }
      if (r.hint === 'left') was.cups -= 10;
      if (r.hint === 'pricey') was.price--;
      if (r.hint === 'good') was.price++;
      s.last = null;
    }
    mem.cups = Math.max(10, Math.min(mem.cups, E.capacity(s)));
    return { place, price: Math.max(2, Math.min(mem.price, s.rival || 99)), cups: Math.round(mem.cups * (f.sky === 'rain' ? 0.5 : 1) * (1 - E.tired(s, E.places(s)[place]))), lemon: L.lemon, sugar: L.sugar, ice: L.ice };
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
        const q = Math.min(E.interested(s, L, f, s.ad?.id || ad, price) / (1 + Math.exp(-1.7 * z)), E.capacity(s) - own), v = q * (price - E.unitCost({ ...t, ice: 2 }, s)) - L.rent - (ad ? ADS[ad].price / ADS[ad].days : 0);
        if (!b || v > b.v) b = { v, place: i, price, ad, cups: Math.ceil(q * 1.1) + own, lemon: t.lemon, sugar: t.sugar, ice: E.idealIce(w.temp) };
      }
    });
    delete b.v;
    // משחררים עובדים שלא צריך היום
    b.staff = E.level(s, 'helper'); while (b.staff && E.fullCapacity(s) - (E.level(s, 'helper') - b.staff + 1) * 40 >= b.cups) b.staff--;
    return b;
  }
};
// דוכן אחד לבד, במשך 14 ימים: בודק את החוקים הבסיסיים. goals: סכומי כסף להשוואה
export const DAYS = 14;
export function season(bot, rnd, opt) {
  const s = E.newStand(rnd, opt);
  for (;;) { s.short = s.day > 10; Object.assign(s.plan, BOTS[bot](s, rnd)); E.openDay(s, rnd); s.full = s.report.queue > 0; s.last = { place: s.plan.place, hint: s.report.hint }; if (s.day >= DAYS) return s; E.nextDay(s, rnd); }
}
export function stats(bot, n = 3000, opt = {}, goals = [400, 900, 3000]) {
  const rnd = seeded(7), all = Array.from({ length: n }, () => season(bot, rnd, opt).cash).sort((a, b) => a - b);
  return { median: all[n >> 1], p10: all[Math.floor(n * .1)], p90: all[Math.floor(n * .9)], stars: [1, 2, 3].map(k => Math.round(all.filter(c => E.stars(c, goals) >= k).length / n * 100)) };
}

// projects: בונים פרדס ומשאית אחרי שכל הערים פתוחות. grove(n) בוחר כל יום 'stands' או 'sell', ו-truck(n) מחזיר [פסטיבל, כוסות]
// רשת שלמה. how: hands השחקן נכנס לכל דוכן, junior / senior: השחקן מנהל רק את האחרון שפתח
export function chain(bot, how, days, rnd, start = 'home', towns = ['home', 'haifa'], projects = null) {
  const n = C.newNet(), log = { star: {}, open: {}, month: [], cash: {} };
  C.openStand(n, start, rnd);
  for (;;) {
    for (const id of towns) if (!n.stands[id] && n.cash > C.setup(n) * 1.6 && C.openStand(n, id, rnd)) log.open[id] = n.day;
    const all = C.ids(n), mine = how === 'hands' ? all : [all.find(id => id !== start) || start];
    all.forEach(id => { n.stands[id].boss = mine.includes(id) ? null : { id: how, budget: BUDGETS[3] }; });
    for (const id of mine) {
      const s = C.enter(n, id), before = s.cash; s.short = true; Object.assign(s.plan, BOTS[bot](s, rnd)); n.cash += s.cash - before;
      s.want = s.plan.cups; E.fitPlan(s); s.ready = true;
    }
    if (projects) { n.grove.pick = projects.grove(n); if (n.truck.offers) C.send(n, ...projects.truck(n)); if (C.built(n, 'factory')) projects.factory(n); }
    C.openDay(n, rnd);
    for (const id of all) {
      const s = n.stands[id]; if (s.report) { s.full = s.report.queue > 0; s.last = { place: s.plan.place, hint: s.report.hint }; }
      const k = C.starsIn(n, id); for (let i = 1; i <= k; i++) log.star[id + i] ||= n.day;
      if (s.full || !Object.keys(s.up).length) for (const up of ['juicer', 'sign', 'helper', 'stand']) if (E.nextPrice(s, up) && n.cash > 150 + E.nextPrice(s, up)) { C.buyUpgrade(n, s, up); break; }
    }
    const goal = projects && towns.every(t => n.stands[t]) && C.nextProject(n);
    const hold = C.built(n, 'truck') ? 4000 : 800;          // שומרים כסף לנסיעה לפסטיבל
    if (goal && n.cash > hold + 200) { C.pay(n, goal, n.cash - hold); if (C.built(n, goal)) log[goal] = n.day; }
    if (n.report.truck) (log.trips ||= []).push(n.report.truck.profit);
    if (n.report.factory?.end) (log.deals ||= []).push(n.report.factory.end.profit);
    if (C.grown(n)) { log.picked = (log.picked || 0) + n.report.grove.lemons; log.worth = (log.worth || 0) + n.report.grove.worth; log.days = (log.days || 0) + 1; }
    for (const k in PERKS) if (n.cash > 600 + C.nextPerk(n, k)) C.buyPerk(n, k);
    if (n.day % 10 === 0) log.cash[n.day] = n.cash;
    if (C.monthEnds(n)) log.month.push(n.month);
    if (n.day >= days) return Object.assign(log, { n });
    C.nextDay(n, rnd);
  }
}
const mid = a => { a = a.filter(v => v !== undefined).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : '-'; };
export function chainStats(bot, how, days = 90, runs = 150, start) {
  const rnd = seeded(11), all = Array.from({ length: runs }, () => chain(bot, how, days, rnd, start));
  return { star: Object.fromEntries(['home1', 'home2', 'home3', 'haifa1', 'haifa2', 'haifa3'].map(k => [k, mid(all.map(l => l.star[k]))])), got: Math.round(all.filter(l => l.star.home3 && l.star.haifa3).length / runs * 100), open: mid(all.map(l => l.open[start === 'haifa' ? 'home' : 'haifa'])), month: all[0].month.map((_, i) => mid(all.map(l => l.month[i]))), cash: Object.fromEntries(Object.keys(all[0].cash).map(d => [d, mid(all.map(l => l.cash[d]))])) };
}
// רווח ממוצע ליום של דוכן בשל: שחקן מול מנהל, באותם שדרוגים ובאותו מקום
export function mature(who, up, place, runs = 150, city = 'home') {
  const rnd = seeded(5); let sum = 0, days = 0;
  for (let i = 0; i < runs; i++) {
    const n = C.newNet(); n.cash = 5000; C.openStand(n, city, rnd); const s = n.stands[city]; s.up = { ...up }; s.rep = 65; s.plan.place = place;
    for (let d = 0; d < 20; d++) {
      if (who in BOTS) { C.enter(n, city); s.short = true; Object.assign(s.plan, BOTS[who](s, rnd)); E.fitPlan(s); s.ready = true; } else s.boss = { id: who, budget: 0 };
      C.openDay(n, rnd); if (s.report) { s.full = s.report.queue > 0; s.last = { place: s.plan.place, hint: s.report.hint }; } sum += n.report.sum; days++; C.nextDay(n, rnd);
    }
  }
  return Math.round(sum / days);
}
// דוכן עם כל השדרוגים. lazy: תמיד קניון, טלוויזיה ומחיר 8. smart: בוחר כל יום מקום, מחיר ופרסום. אחרת: מנהל
export function routine(who, city = 'home', runs = 12) {
  const rnd = seeded(5); let sum = 0, days = 0;
  for (let i = 0; i < runs; i++) {
    const n = C.newNet(); n.cash = 9000; C.openStand(n, city, rnd); const s = n.stands[city], lazy = who === 'lazy'; s.up = { juicer: 3, helper: 2, stand: 2, sign: 1, music: 1, cooler: 1 }; s.rep = 70;
    for (let d = 0; d < 30; d++) {
      if (lazy || who === 'smart') {
        C.enter(n, city); let b = null;
        E.places(s).forEach((L, place) => {
          if (lazy && place !== 3) return;
          const { lemon, sugar, ice } = E.advice(s, L, s.forecast), w = E.weatherAt(L, s.forecast);
          for (const ad of [null, ...Object.keys(ADS)]) if (!(ad && s.ad) && (!lazy || s.ad || ad === 'tv')) for (let price = lazy ? 8 : 4; price <= (lazy ? 8 : 11); price++) {
            const plan = { ...s.plan, place, ad, price, lemon, sugar, ice }, sell = Math.min(E.expected(s, L, w, price, s.ad?.id || ad), E.capacity(s)), v = sell * (price - E.unitCost(plan, s)) - L.rent - (ad ? ADS[ad].price / ADS[ad].days : 0);
            if (!b || v > b.v) b = { v, plan, cups: Math.ceil(sell * 1.05) };
          }
        });
        s.plan = b.plan; s.want = lazy ? 999 : b.cups; E.refit(s); s.ready = true;
      } else s.boss = { id: who, budget: 0 };
      C.openDay(n, rnd); sum += n.report.sum; days++; C.nextDay(n, rnd);
    }
  }
  return Math.round(sum / days);
}
// איך בוחרים בפרדס ובמשאית. lazy: תמיד הפסטיבל הראשון וחצי משאית. wise: לפי מה שהמסך מראה
const middle = r => (r[0] + r[1]) / 2, worth = (n, o) => { const f = FESTS[o.kind]; return Math.min(TRUCK.max, middle(C.expect(n, o))) * (f.price - TRUCK.unit) - f.fee; };
const PICK = {
  lazy: { grove: () => 'stands', truck: () => [0, 400], factory: n => { if (C.mustSign(n)) C.sign(n, 2); } },
  wise: { grove: n => (n.grove.market >= 2.4 && n.grove.lemons > GROVE.max * 0.6 ? 'sell' : 'stands'), truck: n => { const [a, b] = n.truck.offers.map(o => worth(n, o)), at = b > a ? 1 : 0, r = C.expect(n, n.truck.offers[at]); return Math.max(a, b) > 0 ? [at, Math.round((r[0] + (r[1] - r[0]) * 0.7) / TRUCK.step) * TRUCK.step] : [null]; },
    factory: n => { const f = n.factory; if (C.mustSign(n)) { const v = f.offers.map(o => { const d = { ...o, made: 0, left: FACTORY.days }; return Math.min(o.cups, C.heading(d)) * o.price - C.nights(d) * (FACTORY.night - FACTORY.extra * o.price) + Math.max(0, C.heading(d) - o.cups) * FACTORY.spare; }); C.sign(n, v.indexOf(Math.max(...v))); } if (C.nights(f.deal) >= f.deal.left) C.night(n, true); } }
};
export function projectStats(bot, p, runs = 8, days = 90) {
  const rnd = seeded(11), all = Array.from({ length: runs }, () => chain(bot, 'hands', days, rnd, 'home', ['home', 'haifa', 'jerusalem', 'eilat', 'telaviv'], PICK[p])), trips = all.flatMap(l => l.trips || []), deals = all.flatMap(l => l.deals || []);
  return { grove: mid(all.map(l => l.grove)), truck: mid(all.map(l => l.truck)), factory: mid(all.map(l => l.factory)), park: mid(all.map(l => l.park)), deal: Math.round(deals.reduce((a, b) => a + b, 0) / deals.length), missed: Math.round(deals.filter(v => v < 1500).length / deals.length * 100), orchard: Math.round(mid(all.map(l => l.worth / l.days))), trip: Math.round(trips.reduce((a, b) => a + b, 0) / trips.length), loss: Math.round(trips.filter(v => v < 0).length / trips.length * 100), cash: mid(all.map(l => l.n.cash)) };
}
if (process.argv[1].endsWith('sim.js')) {
  for (const city of ['home', 'haifa']) for (const b in BOTS) console.log('14 ימים', city, b.padEnd(8), JSON.stringify(stats(b, 1000, { city })));
  for (const [t, up, place] of [['בסיסי, שכונה', {}, 0], ['בינוני, פארק', { juicer: 1, sign: 1 }, 1], ['בשל, חוף', { juicer: 3, helper: 2, sign: 1, stand: 1 }, 2]]) console.log(t, ['learner', 'best', 'junior', 'senior'].map(w => `${w} ${mature(w, up, place)}`).join(' | '));
  for (const [b, how] of [['learner', 'hands'], ['learner', 'junior'], ['learner', 'senior'], ['best', 'hands'], ['best', 'senior']]) console.log(b, how, JSON.stringify(chainStats(b, how)));
  for (const b of ['learner', 'best']) for (const p in PICK) console.log('חמש ערים ופרויקטים', b, p, JSON.stringify(projectStats(b, p)));
}
