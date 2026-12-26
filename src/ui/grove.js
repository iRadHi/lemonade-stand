// הפרדס: היעד הגדול הראשון. שורת היעד, מסך התשלום בחלקים, וההחלטה היומית. החוקים ב-rules/chain.js
import * as C from '../rules/chain.js';
import { GROVE } from '../rules/data.js';
import { pop, coin, happy } from '../audio.js';
import { screen, num } from './dom.js';
import { netHud } from './cities.js';

const bar = n => `<span class="n-bar gold"><i style="--to:${n.grove.paid / GROVE.price}"></i></span>`;
const HIGH = 2.4, LOW = 1.1, full = n => n.grove.lemons > GROVE.max * 0.6;
const sale = n => Math.round(n.grove.lemons * n.grove.market);
// מה מומלץ היום, ולמה
function tip(n) {
  const m = n.grove.market;
  if (m >= HIGH) return full(n) ? `📈 המחיר בשוק גבוה והעצים מלאים. מומלץ למכור היום` : '📈 המחיר בשוק גבוה, אבל אין הרבה לימונים על העצים. מומלץ לחכות שיצמחו';
  return m <= LOW ? '📉 המחיר בשוק נמוך. מומלץ לתת לדוכנים ולחכות' : 'המחיר בשוק רגיל. מומלץ לתת לדוכנים ולחכות למחיר גבוה';
}
// שורה אחת, תמיד באותו מקום: כמה חסר ליעד, או מה קורה היום בפרדס
export function groveRow(n) {
  const g = n.grove;
  if (!C.grown(n)) return `<button class="b-goal" data-act="grove"><i>🌳</i><span><b>היעד הבא: פרדס</b>${bar(n)}<small>${num(g.paid)} מתוך ${num(GROVE.price)} ₪</small></span><em>${g.paid ? 'להמשיך' : 'לראות'}</em></button>`;
  const text = n.phase === 'evening' ? `על העצים ${num(g.lemons)} לימונים. עד הבוקר יהיו ${num(C.overnight(g.lemons))}`
    : g.pick === 'sell' ? `היום מוכרים הכול בשוק: ${num(sale(n))} ₪` : g.market >= HIGH && full(n) ? `📈 בשוק ${g.market} ₪ ללימון. מומלץ למכור היום` : `${num(C.harvest(n))} לימונים חינם לדוכנים היום`;
  return `<button class="b-goal" data-act="grove"><i>🌳</i><span><b>הפרדס שלכם</b><small>${text}</small></span><em>להיכנס</em></button>`;
}
// מה הפרדס עשה היום, לסיכום הערב
export const groveNews = r => (r?.lemons ? `<p class="n-say"><span>🌳</span>${r.sold ? `מכרנו בשוק ${num(r.lemons)} לימונים והרווחנו ${num(r.worth)} ₪.` : `הפרדס נתן לדוכנים ${num(r.lemons)} לימונים וחסך ${num(r.worth)} ₪.`}</p>` : '');

export async function grove(world, panel, hud, n, keep) {
  const show = () => { world.grove(C.groveStage(n), n.grove.lemons / GROVE.max); hud.innerHTML = netHud(n); }, was = panel.classList.contains('night');
  world.clear(); show(); world.place('grove'); world.view('grove'); world.weather('sun');
  panel.classList.add('night', 'still'); panel.scrollTop = 0;
  await screen(panel, () => {
    const g = n.grove, cash = C.spare(n), left = GROVE.price - g.paid, stage = C.groveStage(n), back = '<div class="n-go"><button class="main" data-act="back">חזרה</button></div>';
    if (!C.grown(n)) return `<div class="n-top"><span>🌳 בונים פרדס</span><span>אפשר לשים: <b>${num(cash)} ₪</b></span></div>
      <section><h3>${num(g.paid)} מתוך ${num(GROVE.price)} ₪</h3>${bar(n)}<div class="g-steps">${['שותלים', 'העצים גדלים', 'לימונים!'].map((t, i) => `<span class="${stage > i ? 'on' : ''}">${stage > i ? '✓ ' : ''}${t}</span>`).join('')}</div></section>
      <div class="g-pay">${[200, 1000].filter(v => v < left).map(v => `<button data-act="pay-${v}" ${cash < v ? 'disabled' : ''}>לשים ${num(v)} ₪</button>`).join('')}<button data-act="pay-all" ${cash < 1 ? 'disabled' : ''}>${cash < 1 ? 'אין מספיק כסף' : cash >= left ? `לסיים, ${num(left)} ₪` : `לשים הכול, ${num(cash)} ₪`}</button></div>
      <p class="n-say"><span>🍋</span>לימונים חינם לכל הדוכנים, בכל יום. וכשהמחיר בשוק גבוה אפשר למכור שם את כל היבול.</p>
      <p class="n-say"><span>🪙</span>משלמים מתי שרוצים וכמה שרוצים. ${GROVE.leave} ₪ תמיד נשארים בקופה, כדי שיהיה עם מה לפתוח את הדוכנים.</p>${back}`;
    return `<div class="n-top"><span>🌳 הפרדס שלכם</span><span>🍋 <b>${num(g.lemons)}</b> מתוך ${num(GROVE.max)}</span></div>
      ${n.phase === 'morning' ? `<div class="g-pick"><button data-act="stands" class="${g.pick === 'stands' ? 'on' : ''}" aria-pressed="${g.pick === 'stands'}"><i>🏪</i><b>לדוכנים</b><span>עד ${num(C.harvest(n, 'stands'))} לימונים חינם</span><small>השאר נשארים על העצים וצומחים</small></button>
      <button data-act="sell" class="${g.pick === 'sell' ? 'on' : ''}" aria-pressed="${g.pick === 'sell'}"><i>🧺</i><b>למכור הכול בשוק</b><span>${g.market} ₪ ללימון, ${num(sale(n))} ₪</span><small>העצים יתרוקנו, ויתמלאו שוב בערך בשבוע</small></button></div>
      <p class="n-say"><span>💡</span>${tip(n)}.</p>` : `${groveNews(n.report?.grove)}<p class="n-say"><span>🌙</span>עד הבוקר יהיו על העצים ${num(C.overnight(g.lemons))} לימונים. בבוקר יתפרסם מחיר חדש בשוק, ותחליטו אם לתת לדוכנים או למכור.</p>`}
      <p class="n-say"><span>🌱</span>בכל לילה צומחים ${GROVE.base} לימונים, ועוד ${GROVE.grow * 100}% ממה שנשאר על העצים. ככל שמשאירים יותר, צומח יותר.</p>
      <p class="n-say"><span>⚖️</span>המחיר בשוק מתחלף כל בוקר, בין ${Math.min(...GROVE.market)} ל־${Math.max(...GROVE.market)} ₪. בחנות לימון עולה בדרך כלל 1 ₪. אם לא נוגעים, הלימונים הולכים לדוכנים.</p>${back}`;
  }, act => {
    if (act === 'back') { pop(2); return true; }
    if (act === 'stands' || act === 'sell') { n.grove.pick = act; pop(act === 'sell' ? 7 : 4); keep(); return; }
    const stage = C.groveStage(n), sum = act === 'pay-all' ? C.spare(n) : +act.slice(4);
    if (!C.payGrove(n, sum)) return;
    keep(); coin(); show(); if (C.groveStage(n) > stage) { happy(); world.cheer(); }
  });
  panel.classList.remove('still'); if (!was) panel.classList.remove('night'); panel.scrollTop = 0;
}
