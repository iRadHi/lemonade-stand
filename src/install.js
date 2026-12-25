// הוספה למסך הבית. באנדרואיד הדפדפן מציע בעצמו, באייפון צריך להסביר איפה ללחוץ
import { dialog } from './ui/dom.js';
let offer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
addEventListener('appinstalled', () => { offer = null; });
const phone = () => matchMedia('(pointer: coarse)').matches;
export const canInstall = () => !matchMedia('(display-mode: standalone)').matches && !navigator.standalone && (!!offer || phone());
export async function install() {
  if (offer) { const o = offer; offer = null; o.prompt(); await o.userChoice; return; }
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  await dialog(`<div class="e-icon">🍋</div><h2>למסך הבית</h2><p>${apple ? 'בספארי: לוחצים על כפתור השיתוף (ריבוע עם חץ למעלה), ואז על <b>הוספה למסך הבית</b>.' : 'בתפריט של הדפדפן (⋮) בוחרים <b>הוספה למסך הבית</b> או <b>התקנת האפליקציה</b>.'}</p><p>אחרי זה המשחק נפתח כמו אפליקציה, גם בלי אינטרנט.</p>`, ['הבנתי']);
}
