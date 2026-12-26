// הפרויקטים הגדולים: שורות היעד, תשלום בחלקים, ההחלטות של הפרדס ושל המשאית. החוקים ב-rules/chain.js
import * as C from '../rules/chain.js';
import { GROVE, TRUCK, FESTS, LEAVE, SKIES } from '../rules/data.js';
import { pop, coin, happy } from '../audio.js';
import { screen, num } from './dom.js';
import { netHud, city } from './cities.js';

// steps: מה רואים אחרי כל שליש. gives: מה מקבלים
const INFO = {
  grove: { icon: '🌳', name: 'פרדס', title: 'בונים פרדס', place: 'grove', steps: ['שותלים', 'העצים גדלים', 'לימונים!'], gives: ['🍋', 'לימונים חינם לכל הדוכנים, בכל יום. וכשהמחיר בשוק גבוה אפשר למכור שם את כל היבול.'] },
  truck: { icon: '🚚', name: 'משאית לימונדה', title: 'בונים משאית', place: 'fest', steps: ['גלגלים', 'מרכב', 'יוצאים לדרך!'], gives: ['🎪', `פעם ב־${TRUCK.every} ימים נוסעים לפסטיבל. בוחרים לאיזה מהשניים, וכמה כוסות להעמיס.`] }
};
const bar = (n, id) => `<span class="n-bar gold"><i style="--to:${n[id].paid / C.PROJECTS[id].price}"></i></span>`;
const row = (id, title, text, go, hot) => `<button class="b-goal ${hot ? 'hot' : ''}" data-act="${id}"><i>${INFO[id].icon}</i><span><b>${title}</b>${text}</span><em>${go}</em></button>`;
// השורות הקבועות: מה קורה היום בכל פרויקט שגמרנו, וכמה חסר לבא בתור
export function projectRows(n) {
  const next = C.nextProject(n);
  return `${C.grown(n) ? groveRow(n) : ''}${C.built(n, 'truck') ? truckRow(n) : ''}${next ? row(next, `היעד הבא: ${INFO[next].name}`, `${bar(n, next)}<small>${num(n[next].paid)} מתוך ${num(C.PROJECTS[next].price)} ₪</small>`, n[next].paid ? 'להמשיך' : 'לראות') : ''}`;
}
export const isProject = act => act in INFO;

// נכנסים לפרויקט: אם הוא עוד לא גמור משלמים, ואם כן מחליטים
export async function project(id, world, panel, hud, n, keep) {
  const show = () => { world.project(INFO[id].place, C.stage(n, id), n.grove.lemons / GROVE.max); hud.innerHTML = netHud(n); }, was = panel.classList.contains('night');
  world.clear(); show(); world.place(INFO[id].place); world.view(INFO[id].place); world.weather('sun');
  panel.classList.add('night', 'still'); panel.scrollTop = 0;
  const back = '<div class="n-go"><button class="main" data-act="back">חזרה</button></div>';
  await screen(panel, () => (C.built(n, id) ? { grove: groveBody, truck: truckBody }[id](n) + (id === 'truck' && n.truck.go ? back.replace('חזרה', 'יוצאים לדרך!') : back) : payBody(n, id) + back), act => {
    if (act === 'back') { pop(2); return true; }
    if (act.startsWith('pay-')) {
      const stage = C.stage(n, id);
      if (!C.pay(n, id, act === 'pay-all' ? C.spare(n) : +act.slice(4))) return;
      keep(); coin(); show(); if (C.stage(n, id) > stage) { happy(); world.cheer(); }
      return;
    }
    if (id === 'grove') n.grove.pick = act; else truckAct(n, act);
    pop(5); keep();
  });
  panel.classList.remove('still'); if (!was) panel.classList.remove('night'); panel.scrollTop = 0;
}
function payBody(n, id) {
  const x = INFO[id], { price } = C.PROJECTS[id], cash = C.spare(n), left = price - n[id].paid, stage = C.stage(n, id), [icon, text] = x.gives, sums = price > 10000 ? [1000, 5000] : [200, 1000];
  return `<div class="n-top"><span>${x.icon} ${x.title}</span><span>אפשר לשים: <b>${num(cash)} ₪</b></span></div>
    <section><h3>${num(n[id].paid)} מתוך ${num(price)} ₪</h3>${bar(n, id)}<div class="g-steps">${x.steps.map((t, i) => `<span class="${stage > i ? 'on' : ''}">${stage > i ? '✓ ' : ''}${t}</span>`).join('')}</div></section>
    <div class="g-pay">${sums.filter(v => v < left).map(v => `<button data-act="pay-${v}" ${cash < v ? 'disabled' : ''}>לשים ${num(v)} ₪</button>`).join('')}<button data-act="pay-all" ${cash < 1 ? 'disabled' : ''}>${cash < 1 ? 'אין מספיק כסף' : cash >= left ? `לסיים, ${num(left)} ₪` : `לשים הכול, ${num(cash)} ₪`}</button></div>
    <p class="n-say"><span>${icon}</span>${text}</p>
    <p class="n-say"><span>🪙</span>משלמים מתי שרוצים וכמה שרוצים. ${LEAVE} ₪ תמיד נשארים בקופה, כדי שיהיה עם מה לפתוח את הדוכנים.</p>`;
}

/* ---------- הפרדס ---------- */
const HIGH = 2.4, LOW = 1.1, full = n => n.grove.lemons > GROVE.max * 0.6;
const sale = n => Math.round(n.grove.lemons * n.grove.market);
// מה מומלץ היום, ולמה
function tip(n) {
  const m = n.grove.market;
  if (m >= HIGH) return full(n) ? `📈 המחיר בשוק גבוה והעצים מלאים. מומלץ למכור היום` : '📈 המחיר בשוק גבוה, אבל אין הרבה לימונים על העצים. מומלץ לחכות שיצמחו';
  return m <= LOW ? '📉 המחיר בשוק נמוך. מומלץ לתת לדוכנים ולחכות' : 'המחיר בשוק רגיל. מומלץ לתת לדוכנים ולחכות למחיר גבוה';
}
function groveRow(n) {
  const g = n.grove, high = n.phase === 'morning' && g.pick !== 'sell' && g.market >= HIGH && full(n);
  const text = n.phase === 'evening' ? `על העצים ${num(g.lemons)} לימונים. עד הבוקר יהיו ${num(C.overnight(g.lemons))}`
    : g.pick === 'sell' ? `היום מוכרים הכול בשוק: ${num(sale(n))} ₪` : high ? `📈 בשוק ${g.market} ₪ ללימון. מומלץ למכור היום` : `${num(C.harvest(n))} לימונים חינם לדוכנים היום`;
  return row('grove', 'הפרדס שלכם', `<small>${text}</small>`, 'להיכנס', high);
}
// מה הפרדס עשה היום, לסיכום הערב
export const groveNews = r => (r?.lemons ? `<p class="n-say"><span>🌳</span>${r.sold ? `מכרנו בשוק ${num(r.lemons)} לימונים והרווחנו ${num(r.worth)} ₪.` : `הפרדס נתן לדוכנים ${num(r.lemons)} לימונים וחסך ${num(r.worth)} ₪.`}</p>` : '');

function groveBody(n) {
  const g = n.grove;
    return `<div class="n-top"><span>🌳 הפרדס שלכם</span><span>🍋 <b>${num(g.lemons)}</b> מתוך ${num(GROVE.max)}</span></div>
      ${n.phase === 'morning' ? `<div class="g-pick"><button data-act="stands" class="${g.pick === 'stands' ? 'on' : ''}" aria-pressed="${g.pick === 'stands'}"><i>🏪</i><b>לדוכנים</b><span>עד ${num(C.harvest(n, 'stands'))} לימונים חינם</span><small>השאר נשארים על העצים וצומחים</small></button>
      <button data-act="sell" class="${g.pick === 'sell' ? 'on' : ''}" aria-pressed="${g.pick === 'sell'}"><i>🧺</i><b>למכור הכול בשוק</b><span>${g.market} ₪ ללימון, ${num(sale(n))} ₪</span><small>העצים יתרוקנו, ויתמלאו שוב בערך בשבוע</small></button></div>
      <p class="n-say"><span>💡</span>${tip(n)}.</p>` : `${groveNews(n.report?.grove)}<p class="n-say"><span>🌙</span>עד הבוקר יהיו על העצים ${num(C.overnight(g.lemons))} לימונים. בבוקר יתפרסם מחיר חדש בשוק, ותחליטו אם לתת לדוכנים או למכור.</p>`}
      <p class="n-say"><span>🌱</span>בכל לילה צומחים ${GROVE.base} לימונים, ועוד ${GROVE.grow * 100}% ממה שנשאר על העצים. ככל שמשאירים יותר, צומח יותר.</p>
      <p class="n-say"><span>⚖️</span>המחיר בשוק מתחלף כל בוקר, בין ${Math.min(...GROVE.market)} ל־${Math.max(...GROVE.market)} ₪. בחנות לימון עולה בדרך כלל 1 ₪. אם לא נוגעים, הלימונים הולכים לדוכנים.</p>`;
}

/* ---------- המשאית ---------- */
const days = d => (d === 1 ? 'מחר' : d === 2 ? 'בעוד יומיים' : `בעוד ${d} ימים`);
const where = o => `${FESTS[o.kind].icon} ${FESTS[o.kind].name}, ${city(o.city).name}`;
const profit = (o, cups, came) => Math.min(cups, came) * FESTS[o.kind].price - cups * TRUCK.unit - FESTS[o.kind].fee;
const signed = v => `<b class="${v < 0 ? 'minus' : 'plus'}" dir="ltr">${v < 0 ? '−' : '+'}${num(Math.abs(v))} ₪</b>`;
function truckRow(n) {
  const { offers, go, stay } = n.truck, left = C.festivalIn(n) || TRUCK.every;
  const text = n.phase === 'evening' || !offers ? `הפסטיבל הבא ${days(left)}` : go ? `נוסעים היום: ${where(offers[go.at])}, ${go.cups} כוסות` : stay ? 'היום המשאית נחה' : '🎉 היום פסטיבל! צריך לבחור לאן לנסוע';
  return row('truck', 'המשאית שלכם', `<small>${text}</small>`, 'להיכנס', C.mustChoose(n));
}
export const truckNews = t => (t ? `<p class="n-say"><span>${FESTS[t.kind].icon}</span>${FESTS[t.kind].name}: נמכרו ${num(t.sold)} מתוך ${num(t.cups)} כוסות. ${t.profit < 0 ? 'הפסדנו' : 'הרווחנו'} ${num(Math.abs(t.profit))} ₪.</p>` : '');
function truckBody(n) {
  const { offers, go } = n.truck, top = `<div class="n-top"><span>🚚 המשאית שלכם</span><span>${offers ? '🎉 היום פסטיבל!' : ''}</span></div>`;
  const rules = `<p class="n-say"><span>📋</span>קונים כוסות ב־${TRUCK.unit} ₪, ומשלמים כניסה. כוסות שלא נמכרו הולכות לפח. כוסות שחסרות הן לקוחות שהלכו בלי לקנות.</p>`;
  if (!offers) return `${top}${truckNews(n.report?.truck)}<p class="n-say"><span>📅</span>הפסטיבל הבא ${days(C.festivalIn(n) || TRUCK.every)}. באותו בוקר תבחרו לאיזה פסטיבל לנסוע וכמה כוסות להעמיס.</p>${rules}<p class="n-say"><span>💛</span>מוניטין גבוה בעיר מביא יותר אנשים לפסטיבל אוכל.</p>`;
  const cards = offers.map((o, i) => { const f = FESTS[o.kind], [a, b] = C.expect(n, o), s = n.stands[o.city], on = go?.at === i;
    const why = { sky: `${SKIES[s.forecast.sky].icon} ${SKIES[s.forecast.sky].name}`, heat: `${SKIES[s.forecast.sky].icon} ${s.forecast.temp}°`, rep: `💛 מוניטין ${Math.round(s.rep)}` }[f.by];
    return `<button data-act="to-${i}" class="${on ? 'on' : ''}" aria-pressed="${on}"><i>${f.icon}</i><b>${f.name}</b><small>${city(o.city).icon} ${city(o.city).name}${why ? ` · ${why}` : ''}</small><span>${num(a)} עד ${num(b)} קונים</span><span>${f.price} ₪ לכוס</span><span>כניסה ${num(f.fee)} ₪</span><small>${f.info}</small></button>`; }).join('');
  let load = '';
  if (go) {
    const o = offers[go.at], [a, b] = C.expect(n, o), out = C.truckOut(n), more = C.free(n) >= TRUCK.step * TRUCK.unit, truth = FESTS[o.kind].by && FESTS[o.kind].by !== 'rep';
    load = `<div class="g-load"><span>🥤 כמה כוסות להעמיס?</span><button data-act="less" aria-label="פחות כוסות" ${go.cups <= TRUCK.step ? 'disabled' : ''}>−</button><output>${num(go.cups)}</output><button data-act="more" aria-label="עוד כוסות" ${go.cups >= TRUCK.max || !more ? 'disabled' : ''}>+</button></div>
      <div class="n-money"><span>משלמים עכשיו${signed(-out)}</span><span>אם יבואו מעט${signed(profit(o, go.cups, a))}</span><span>אם יבואו הרבה${signed(profit(o, go.cups, b))}</span></div>
      <p class="n-say"><span>💡</span>${go.cups > b ? 'העמסתם יותר ממה שצפוי להימכר. מומלץ להוריד.' : go.cups < a ? 'צפויים יותר קונים מכוסות. מומלץ להוסיף.' : 'הכמות מתאימה למה שצפוי.'}${truth ? ` התחזית נכונה ב־${Math.round(C.truth(n, o.city) * 100)}% מהימים.` : ''}</p>`;
  }
  return `${top}<div class="g-pick">${cards}</div>${load}<button data-act="stay" class="soft ${n.truck.stay ? 'on' : ''}" aria-pressed="${n.truck.stay}">לא נוסעים היום</button>${rules}`;
}
function truckAct(n, act) {
  const { offers, go } = n.truck;
  if (act === 'stay') { C.send(n, null); return; }
  if (act === 'more' || act === 'less') { C.send(n, go.at, go.cups + (act === 'more' ? 1 : -1) * TRUCK.step); return; }
  const at = +act.slice(3), [a, b] = C.expect(n, offers[at]);
  // מתחילים מאמצע הטווח, או ממה שיש עליו כסף
  for (let cups = Math.min(TRUCK.max, Math.max(1, Math.round((a + b) / 2 / TRUCK.step)) * TRUCK.step); cups > 0 && !C.send(n, at, cups); cups -= TRUCK.step);
}
// אחרי שהיום נגמר: מה היה בפסטיבל
export async function festivalShow(world, panel, hud, n) {
  const t = n.report.truck, f = FESTS[t.kind];
  world.clear(); world.project('fest', 3); world.place('fest'); world.view('fest'); world.weather(t.sky); hud.innerHTML = netHud(n);
  panel.classList.add('night'); panel.scrollTop = 0; setTimeout(() => { if (t.profit > 0) { world.cheer(); coin(); } }, 700);
  await screen(panel, () => `<div class="n-top"><span>${where(t)}</span><span>${SKIES[t.sky].icon} ${SKIES[t.sky].name}</span></div>
    <div class="n-hero ${t.profit < 0 ? 'loss' : ''}"><small>${t.profit < 0 ? 'המשאית הפסידה' : 'המשאית הרוויחה'}</small><strong>${num(Math.abs(t.profit))} ₪</strong></div>
    <div class="n-money"><span>מכירות${signed(t.income)}</span><span>כוסות${signed(-t.cost)}</span><span>כניסה${signed(-t.fee)}</span></div>
    <p class="n-say"><span>${f.icon}</span>באו ${num(t.came)} קונים, והעמסתם ${num(t.cups)} כוסות.</p>
    <p class="n-say"><span>💡</span>${t.came > t.cups ? `${num(t.came - t.cups)} אנשים הלכו בלי לקנות. ${t.cups < TRUCK.max ? 'בפעם הבאה אפשר להעמיס יותר.' : 'המשאית הייתה מלאה, יותר מזה אי אפשר!'}` : t.cups - t.came >= TRUCK.step ? `${num(t.cups - t.came)} כוסות הלכו לפח. בפעם הבאה אפשר להעמיס פחות.` : 'בול! כמעט כל הכוסות נמכרו.'}</p>
    <div class="n-go"><button class="main" data-act="on">לסיכום היום</button></div>`, () => { pop(3); return true; });
  panel.classList.remove('night');
}
