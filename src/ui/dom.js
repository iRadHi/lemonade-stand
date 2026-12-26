export const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const num = n => Math.round(n).toLocaleString('he-IL');

// מצייר פאנל ומחכה ללחיצה על כפתור עם data-act. on(act) מחזיר undefined כדי להישאר במסך, או ערך כדי לסיים
export let refresh = () => {};          // מצייר שוב את המסך הנוכחי, אחרי שמשהו השתנה מחוץ לו
export function screen(panel, draw, on) {
  return new Promise(done => {
    const show = () => { panel.innerHTML = draw(); };
    show(); refresh = show;
    panel.onclick = e => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      const act = b.dataset.act, r = on(act);
      if (r !== undefined) { panel.onclick = null; refresh = () => {}; done(r); return; }
      show();
      const again = panel.querySelector(`[data-act="${act}"]:not(:disabled)`);
      if (again) again.focus({ preventScroll: true });
    };
  });
}

export function dialog(html, buttons) {
  return new Promise(done => {
    const d = el('modal', html + `<div class="row">${buttons.map((b, i) => `<button class="${i ? 'soft' : 'main'}" value="${i}">${b}</button>`).join('')}</div>`, 'dialog');
    document.body.append(d);
    d.addEventListener('cancel', e => e.preventDefault());
    d.querySelectorAll('.row button').forEach(b => { b.onclick = () => { d.close(); d.remove(); done(+b.value); }; });
    d.showModal();
  });
}
