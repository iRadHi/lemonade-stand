// שמירה במכשיר. אם האחסון חסום, המשחק פשוט לא נשמר
export const load = key => { try { return JSON.parse(localStorage.getItem('lemonade-' + key)); } catch { return null; } };
export const save = (key, v) => { try { localStorage.setItem('lemonade-' + key, JSON.stringify(v)); } catch { /* בלי שמירה */ } };
