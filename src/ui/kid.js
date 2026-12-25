// מצב צעירים: לקוח מזמין, סופרים, מגישים, סופרים מטבעות. החוקים ב-rules/kid.js
import * as K from '../rules/kid.js';
import { DECOR, KID_CUSTOMERS } from '../rules/data.js';
import { load, save } from '../save.js';
import { pop, coin, happy } from '../audio.js';
import { say } from '../speech.js';
import { wait } from './dom.js';

const ICON = { lemon: '🍋', ice: '🧊' };
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

export async function kid(world, panel, hud) {
  const k = load('kid') || K.newKid(), keep = () => save('kid', k);
  const showHud = () => { hud.innerHTML = `<span>🪙 <b>${k.coins}</b></span><span aria-label="לקוח ${k.served + 1} מתוך ${KID_CUSTOMERS}">${times(KID_CUSTOMERS, i => `<i class="dot ${i < k.served ? 'on' : ''}"></i>`)}</span>`; };
  let phrase = '', idle = 0;
  const tell = text => { phrase = text; return say(text); };
  const again = '<button class="again" data-again aria-label="לשמוע שוב">🔊</button>';

  // היד מופיעה בהתחלה, ואחרי כמה שניות בלי נגיעה, על הכפתור הבא
  const target = () => panel.querySelector('[data-next]');
  const hand = on => { const t = target(); if (t) t.classList.toggle('hand', on); };
  const calm = () => { clearTimeout(idle); hand(false); idle = setTimeout(() => { hand(true); if (phrase) say(phrase); }, 9000); };
  panel.addEventListener('pointerdown', calm);
  panel.addEventListener('click', e => { if (e.target.closest('[data-again]')) say(phrase); });
  const ready = () => { calm(); if (k.total < 2) hand(true); };

  world.place('home'); world.size(0); world.weather('sun');
  const dress = () => { world.view(k.owned.length ? 'party' : 'kid'); world.gear(Object.fromEntries(k.owned.map(id => [id, 1]))); world.stand(DECOR.filter(d => k.owned.includes(d.id)).map(d => d.icon)); };

  for (;;) {
    dress(); showHud(); keep();
    while (!K.dayDone(k)) await customer();
    await closing();
  }

  async function customer() {
    const o = K.makeOrder(k.level), w = world.walker(k.total * 5 + k.day, true);
    panel.innerHTML = '';
    await walk(w, 0, 0.5);
    let first;
    if (o.kind === 'sum') first = await sum(o, w); else first = await make(o, w);
    w.bubble('');
    await give(w);
    await pay(o, w); w.drink('love');
    K.serve(k, o); K.record(k, first); showHud(); keep();
    w.bubble('💛');
    panel.innerHTML = '';
    await Promise.all([tell('תודה רבה!'), wait(2300)]);
    await walk(w, 0.5, 1);
    w.remove();
  }
  function walk(w, a, b) { return new Promise(done => { const t0 = performance.now(); (function f(now) { const t = Math.min(1, Math.max(0, now - t0) / 2400); w.at(a + (b - a) * t); if (t < 1) requestAnimationFrame(f); else done(); })(t0); }); }

  /* ---------- מכינים: שמים בדיוק את הכמות ---------- */
  function make(o, w) {
    const kinds = Object.keys(o.need), jug = { lemon: o.start || 0, ice: 0 };
    let fails = 0, busy = false;
    const ask = o.kind === 'change'
      ? `יש ${K.amount(o.start, 'lemon')} בקנקן. ${o.step > 0 ? 'צריך עוד אחד' : 'צריך אחד פחות'}.`
      : `${kinds.map(q => K.amount(o.need[q], q)).join(' וְ')}, בבקשה!`;
    w.order();
    w.bubble(o.kind === 'change' ? `<em>${o.step > 0 ? '➕' : '➖'}</em>🍋` : kinds.map(q => `<div>${o.digits ? '' : ICON[q].repeat(o.need[q])} <em>${o.need[q]}</em>${o.digits ? ICON[q] : ''}</div>`).join(''));
    tell(ask);
    return new Promise(done => {
      const draw = (glow = -1) => {
        const right = kinds.every(q => jug[q] === o.need[q]), low = kinds.find(q => jug[q] < o.need[q]), high = kinds.find(q => jug[q] > o.need[q]);
        panel.innerHTML = `${again}<div class="jug" aria-label="הקנקן">${kinds.map(q => `<div class="j-row">${times(Math.max(jug[q], fails > 1 ? o.need[q] : 0), i => i < jug[q]
          ? `<button class="item ${i === glow ? 'glow' : ''} ${fails > 1 && i >= o.need[q] ? 'extra' : ''}" data-out="${q}" ${q === high && i === jug[q] - 1 ? 'data-next' : ''} aria-label="להוציא">${ICON[q]}</button>` : '<span class="slot"></span>')}</div>`).join('')}</div>
          <div class="k-row">${kinds.map(q => `<button class="source" data-in="${q}" ${q === low && !high ? 'data-next' : ''} aria-label="להוסיף">${ICON[q]}<em>+</em></button>`).join('')}<button class="done" data-done ${right ? 'data-next' : ''} aria-label="מוכן">✓</button></div>`;
      };
      draw(); ready();
      const countAll = async () => { for (const q of kinds) for (let i = 0; i < jug[q]; i++) { draw(i); pop(i); await Promise.all([say(K.count(i + 1)), wait(550)]); } draw(); };
      panel.onclick = async e => {
        const b = e.target.closest('button');
        if (!b || busy) return;
        if (b.dataset.in) { const q = b.dataset.in; if (jug[q] >= 10) return; jug[q]++; pop(jug[q]); say(K.count(jug[q])); draw(); return; }
        if (b.dataset.out) { const q = b.dataset.out; jug[q]--; pop(jug[q]); say(K.count(jug[q])); draw(); return; }
        if (!('done' in b.dataset)) return;
        const bad = kinds.find(q => jug[q] > o.need[q]) || kinds.find(q => jug[q] < o.need[q]);
        if (!bad) {
          panel.onclick = null; happy();
          if (o.kind === 'change') { w.bubble('🍋❓'); fails += await choose(o.need.lemon, 'כמה לימונים יש עכשיו?', `<div class="jug"><div class="j-row">${times(o.need.lemon, () => '<span class="item">🍋</span>')}</div></div>`); }
          return done(fails === 0);
        }
        fails++; busy = true;
        if (fails === 1) { await say('בוא נספור ביחד.'); await countAll(); }
        if (fails >= 3) for (const q of kinds) while (Math.abs(jug[q] - o.need[q]) > 1) { jug[q] += Math.sign(o.need[q] - jug[q]); pop(jug[q]); draw(); await Promise.all([say(K.count(jug[q])), wait(500)]); }
        draw(); busy = false;
        tell(jug[bad] < o.need[bad] ? `צריך ${K.amount(o.need[bad], bad)}. אפשר להוסיף עוד.` : `צריך ${K.amount(o.need[bad], bad)}. נוגעים באחד כדי להוציא.`);
        calm(); hand(true);
      };
    });
  }

  /* ---------- בוחרים מספר מתוך שלושה. מחזיר כמה ניסיונות נכשלו ---------- */
  function choose(right, ask, html) {
    const list = K.choices(right);
    let fails = 0;
    tell(ask);
    panel.innerHTML = `${again}${html}<div class="k-row" dir="ltr">${list.map(n => `<button class="digit" data-n="${n}">${n}</button>`).join('')}</div>`;
    calm();         // היד מצביעה על התשובה רק אחרי ניסיון אחד (data-next נוסף שם)
    return new Promise(done => {
      let busy = false;
      panel.onclick = async e => {
        const b = e.target.closest('[data-n]');
        if (!b || busy || b.disabled) return;
        if (+b.dataset.n === right) { panel.onclick = null; b.classList.add('right'); happy(); await Promise.all([say(K.count(right)), wait(700)]); return done(fails); }
        fails++; busy = true; b.disabled = true;
        await say('בוא נספור ביחד.');
        const items = [...panel.querySelectorAll('.item')];
        for (const [i, it] of items.entries()) { it.classList.add('glow'); pop(i); await Promise.all([say(K.count(i + 1)), wait(550)]); it.classList.remove('glow'); }
        panel.querySelector(`[data-n="${right}"]`).dataset.next = '';
        busy = false; hand(true); tell(ask);
      };
    });
  }
  async function sum(o, w) {
    const [a, b] = o.parts;
    w.bubble('🥤🥤');
    const group = n => `<div class="group">🥤<div class="j-row">${times(n, () => '<span class="item">🪙</span>')}</div><em>${n}</em></div>`;
    return await choose(o.pay, `כוס אחת עולה ${K.amount(a, 'coin')}, וכוס אחת עולה ${K.amount(b, 'coin')}. כמה ביחד?`, `<div class="groups">${group(a)}<em>+</em>${group(b)}</div>`) === 0;
  }

  /* ---------- מגישים ומקבלים תשלום ---------- */
  function give(w) {
    tell('הלימונדה מוכנה! נוגעים בכוס כדי להגיש.');
    panel.innerHTML = `${again}<div class="k-row"><button class="cup" data-next aria-label="להגיש">🥤</button></div>`;
    ready();
    return new Promise(done => { panel.onclick = e => { if (!e.target.closest('.cup')) return; panel.onclick = null; pop(6); panel.innerHTML = ''; w.serve().then(done); }; });
  }
  function pay(o, w) { return coins(o.pay, `קיבלת ${K.amount(o.pay, 'coin')}! נוגעים בכל מטבע וסופרים.`, '🏦', () => w.pay(1)); }
  // נוגעים במטבעות אחד אחד, והם עוברים למקומות הריקים
  function coins(n, ask, into, fly = () => {}) {
    let got = 0;
    tell(ask);
    const draw = () => { panel.innerHTML = `${again}<div class="purse">${times(n - got, i => `<button class="coin" ${i ? '' : 'data-next'} aria-label="מטבע">🪙</button>`)}</div><div class="till"><span>${into}</span><div class="j-row">${times(n, i => `<span class="${i < got ? 'item' : 'slot'}">${i < got ? '🪙' : ''}</span>`)}</div><em>${got}</em></div>`; };
    draw(); ready();
    return new Promise(done => {
      panel.onclick = async e => {
        if (!e.target.closest('.coin')) return;
        got++; coin(); fly(); draw();
        const s = say(K.count(got));
        if (got === n) { panel.onclick = null; await Promise.all([s, wait(700)]); done(); }
      };
    });
  }

  /* ---------- סוף היום: קישוט ומדבקה ---------- */
  async function closing() {
    world.clear();
    if (K.anyToBuy(k)) {
      tell('כל הכבוד! איזה קישוט נקנה לדוכן?');
      panel.innerHTML = `${again}<div class="decor">${DECOR.filter(d => !k.owned.includes(d.id)).map(d => `<button data-id="${d.id}" ${K.canBuy(k, d) ? '' : 'disabled'} aria-label="${d.name}, ${d.price} מטבעות"><i>${d.icon}</i><b>${d.price} 🪙</b></button>`).join('')}</div><div class="k-row"><button class="later" aria-label="לא עכשיו">🌙</button></div>`;
      calm();
      const d = await new Promise(done => { panel.onclick = e => { const b = e.target.closest('[data-id]'); if (b && !b.disabled) done(DECOR.find(x => x.id === b.dataset.id)); else if (e.target.closest('.later')) done(null); }; });
      panel.onclick = null;
      if (d) { await coins(d.price, `${d.name}! משלמים ${K.amount(d.price, 'coin')}.`, d.icon); K.buyDecor(k, d); happy(); dress(); showHud(); }
    }
    const got = K.sticker(k.stickers);
    K.endDay(k); keep(); showHud();
    tell('קיבלת מדבקה! נוגעים בחץ וממשיכים ליום חדש.');
    panel.innerHTML = `${again}<div class="album">${times(k.stickers, i => `<span class="${i === k.stickers - 1 ? 'new' : ''}">${K.sticker(i)}</span>`)}</div><div class="k-row"><button class="done go" data-next aria-label="ליום הבא">${got}<em>◀</em></button></div>`;
    happy(); ready();
    await new Promise(done => { panel.onclick = e => { if (e.target.closest('.go')) done(); }; });
    panel.onclick = null;
  }
}
