// כל המספרים של המשחק. ההסברים ב-GAME-DESIGN.md
export const MONTH = 30;             // המשחק לא נגמר. כל חודש יש סיכום, שיא, והטעמים משתנים
export const LOG = 14;               // כמה ימים אחורה היומן זוכר
export const START = { cash: 60, rep: 50 };
export const FORECAST_TRUTH = 0.8;
export const BASE_CAPACITY = 40;
export const GRANDMA = { below: 15, gift: 30, every: 7 };     // לכל היותר פעם בשבוע
export const SETUP = [0, 250, 500, 900, 1500];                // דמי הקמה, לפי מספר הדוכנים שכבר יש
export const LOAN = { amount: 200, total: 240, pay: 20 };     // הלוואה אחת בכל פעם
export const WAGE = 30;            // שכר יומי לעובד
export const STAND_PAYS = 0.4;     // כמה מוכנים לשלם יותר בכל רמה של דוכן
export const PRICES = { lemon: 1, sugar: 1, ice: 0.1, cup: 0.2 };   // לימון, כפית סוכר, קוביית קרח וכוס ריקה
export const LIMITS = { lemon: [1, 8], sugar: [1, 8], ice: [0, 4], price: [1, 12] };

export const SKIES = {
  sun: { icon: '☀️', name: 'שמש', chance: 0.45, temp: [25, 32], crowd: 1 },
  cloud: { icon: '⛅', name: 'מעונן', chance: 0.25, temp: [21, 27], crowd: 0.8 },
  heat: { icon: '🔥', name: 'שרב', chance: 0.18, temp: [33, 38], crowd: 1.3 },
  rain: { icon: '🌧️', name: 'גשם', chance: 0.12, temp: [17, 22], crowd: 0.4 }
};

export const PLACES = [
  { id: 'home', icon: '🏡', name: 'השכונה', rent: 0, crowd: 36, pays: 4.2, lemon: 5, sugar: 5 },
  { id: 'park', icon: '🌳', name: 'הפארק', rent: 25, crowd: 65, pays: 5.2, lemon: 4, sugar: 6 },
  { id: 'beach', icon: '🏖️', name: 'החוף', rent: 70, crowd: 100, pays: 6.5, lemon: 5, sugar: 4 },
  // indoor: ממוזג, מזג האוויר לא משפיע. picky: כמה חמור כל פספוס במתכון
  { id: 'mall', icon: '🏬', name: 'הקניון', rent: 150, crowd: 130, pays: 7, lemon: 4, sugar: 5, indoor: { sky: 'sun', temp: 24 }, picky: 1.4 }
];

// goals: רווח מצטבר בעיר לכל כוכב.
export const CITIES = [
  { id: 'home', icon: '🏡', name: 'עיר הבית', info: 'השכונה שבה הכול התחיל', truth: FORECAST_TRUTH, goals: [500, 3000, 12000], places: PLACES },
  { id: 'haifa', icon: '⛰️', name: 'חיפה', info: 'הרבה גשם, והתחזית טועה הרבה', truth: 0.6, goals: [400, 2400, 9500], chance: { sun: 0.33, cloud: 0.24, heat: 0.1, rain: 0.33 },
    places: [{ ...PLACES[0], id: 'carmel', icon: '⛰️', name: 'הכרמל' }, { ...PLACES[1], name: 'גן העיר' }, { ...PLACES[2], name: 'חוף הכרמל' }, PLACES[3]] },
  { id: 'jerusalem', icon: '🕌', name: 'ירושלים', info: 'לקוחות בררנים שמשלמים יותר. כל טעות במתכון עולה ביוקר', truth: 0.75, goals: [500, 3000, 12000], chance: { sun: 0.42, cloud: 0.3, heat: 0.1, rain: 0.18 },
    places: [{ ...PLACES[0], id: 'gate', icon: '🏰', name: 'שער יפו', pays: 5, sugar: 6, picky: 1.6 }, { ...PLACES[1], name: 'גן סאקר', rent: 30, crowd: 60, pays: 6, lemon: 5, sugar: 5, picky: 1.6 }, { ...PLACES[0], name: 'המושבה', rent: 80, crowd: 90, pays: 7.3, lemon: 4, sugar: 4, picky: 1.6 }, { ...PLACES[3], rent: 160, crowd: 120, pays: 7.8, picky: 2 }] },
  // costs: פי כמה עולה מצרך בעיר
  { id: 'eilat', icon: '🐠', name: 'אילת', info: 'תמיד חם, אף פעם לא יורד גשם, והקרח עולה פי 3', truth: 0.9, goals: [500, 3000, 12000], chance: { sun: 0.6, cloud: 0, heat: 0.4, rain: 0 }, costs: { ice: 3 },
    places: [{ ...PLACES[0], id: 'reef', icon: '🐬', name: 'הטיילת', crowd: 28, lemon: 6, sugar: 4 }, { ...PLACES[1], name: 'גן העיר', crowd: 50 }, { ...PLACES[2], name: 'חוף האלמוגים', crowd: 80, lemon: 5, sugar: 5 }, { ...PLACES[3], crowd: 115 }] },
  // rival: איזה חלק מהאנשים הולך לדוכן ממול כשאתם יקרים ממנו
  { id: 'telaviv', icon: '🌆', name: 'תל אביב', info: 'קהל ענק ושכירות גבוהה. הדוכן ממול מפרסם כל בוקר מחיר, ומי שיקר ממנו מאבד לקוחות', truth: FORECAST_TRUTH, goals: [700, 4000, 16000], chance: { sun: 0.5, cloud: 0.22, heat: 0.18, rain: 0.1 }, rival: 0.45,
    places: [{ ...PLACES[0], id: 'boulevard', icon: '🌆', name: 'השדרה', crowd: 56, pays: 4.8 }, { ...PLACES[1], name: 'פארק הירקון', rent: 45, crowd: 100 }, { ...PLACES[2], name: 'חוף הים', rent: 110, crowd: 155 }, { ...PLACES[3], rent: 210, crowd: 190 }] }
];
// מנהל לדוכן שלא נכנסים אליו. reach: כמה מהלקוחות הוא מצליח למשוך. slip: סיכוי לטעות במתכון
export const BOSSES = {
  junior: { icon: '🧢', name: 'מנהל מתחיל', wage: 10, reach: 0.4, slip: 0.3 },
  senior: { icon: '🎩', name: 'מנהל מנוסה', wage: 35, reach: 0.55, slip: 0 }
};
export const BUDGETS = [60, 120, 250, 0];   // כמה מותר למנהל להוציא ביום. 0: בלי הגבלה
export const PERKS = {
  supplier: { icon: '📦', name: 'ספק של הרשת', price: [400, 900], each: 0.1, info: 'מצרכים זולים ב־10%' },
  brand: { icon: '💛', name: 'מותג מוכר', price: [300, 600], each: 8, info: '+8 מוניטין בכל דוכן' },
  forecast: { icon: '🛰️', name: 'תחזית טובה', price: [250], each: 0.15, info: 'תחזית מדויקת ב־15% יותר' }
};

// הפרדס: משלמים בחלקים. בכל לילה צומחים base לימונים ועוד grow ממה שנשאר על העצים, עד max. keep: כמה משאירים כשנותנים לדוכנים. market: מחיר ללימון בשוק, מתחלף כל בוקר
export const GROVE = { price: 8000, start: 800, max: 800, base: 60, grow: 0.3, keep: 560, market: [0.5, 0.7, 0.9, 1.1, 1.4, 1.8, 2.4, 3] };
// המשאית: פעם ב-every ימים בוחרים פסטיבל אחד מתוך שניים וכמה כוסות להעמיס. unit: עלות כוס. מה שלא נמכר הולך לפח
export const TRUCK = { price: 20000, every: 7, unit: 2, max: 800, step: 100 };
// crowd: טווח הקונים. by: מה משנה אותו: sky מזג האוויר, rep המוניטין בעיר, heat החום
export const FESTS = {
  fair: { icon: '🎪', name: 'יריד שכונתי', price: 9, fee: 300, crowd: [350, 450], info: 'קהל קטן ובטוח, בכל מזג אוויר' },
  music: { icon: '🎸', name: 'פסטיבל מוזיקה', price: 10, fee: 600, crowd: [250, 1000], by: 'sky', info: 'אי אפשר לדעת כמה יבואו. בגשם באים מעט' },
  food: { icon: '🍽️', name: 'פסטיבל אוכל', price: 12, fee: 1000, crowd: [550, 750], by: 'rep', info: 'קהל בררן. באים לפי המוניטין שלכם בעיר' },
  beach: { icon: '🏖️', name: 'מסיבת חוף', price: 9, fee: 500, crowd: [600, 800], by: 'heat', info: 'ככל שחם יותר, באים יותר' }
};
// המפעל: הסופר מציע שלושה חוזים, ויש days ימים לייצר. pace: כמה בקבוקים ביום בשבוע הזה, פלוס מינוס spread. fail: הסיכוי שמכונה נתקעת ליום. night: משמרת לילה שמוסיפה extra בקבוקים. fine: קנס על בקבוק שחסר. spare: מחיר לבקבוק מיותר
export const FACTORY = { price: 30000, days: 7, pace: [70, 100, 130], spread: 0.3, fail: 0.12, night: 400, extra: 50, fine: 5, spare: 2, sizes: [400, 600, 800], pays: [6, 7, 8] };
export const PARK = { price: 60000 };          // היעד האחרון: חגיגה, ואחריה ממשיכים לשחק
export const LEAVE = 300;          // כשמשלמים על פרויקט, זה תמיד נשאר בקופה ליום עצמו

export const ADS = {
  paper: { icon: '📰', name: 'עיתון', price: 40, boost: 0.25, days: 1 },
  radio: { icon: '📻', name: 'רדיו', price: 100, boost: 0.5, days: 2 },
  tv: { icon: '📺', name: 'טלוויזיה', price: 280, boost: 1, days: 3 }
};

// מקום מתעייף: free ימים רצופים בלי ירידה, ומשם כל יום מוריד step מהאנשים. סופרים עד max ימים. ביום בלי הדוכן חוזרים rest. המקום הראשון בכל עיר לא מתעייף
export const TIRED = { free: 1, step: 0.2, max: 4, rest: 2 };
// פרסום נשחק: כל קמפיין נוסף מאותו סוג חלש פי cut, עד max פעמים. אחרי rest ימים בלעדיו הוא שוב חדש
export const WORN = { cut: 0.5, max: 3, rest: 7 };

export const EVENT = { from: 3, chance: 0.6, lemon: 2.5, bus: 45, rival: 0.5, critic: 12, fail: 8, dealDays: 3, dealCut: 0.5 };
export const EVENTS = {
  lemons: { icon: '🍋', name: 'לימונים יקרים' },
  bus: { icon: '🚌', name: 'אוטובוס תיירים' },
  order: { icon: '🎂', name: 'הזמנה ליום הולדת' },
  critic: { icon: '🧐', name: 'מבקרת אוכל' },
  rival: { icon: '🏪', name: 'דוכן מתחרה' },
  deal: { icon: '📦', name: 'מבצע של הספק' }
};

// price: מחיר לכל רמה. cups: כמה כוסות ביום מוסיפה כל רמה
export const UPGRADES = {
  cooler: { icon: '🧊', name: 'צידנית', price: [80], info: 'פחות שאריות' },
  music: { icon: '🎵', name: 'רמקול', price: [90], info: 'מחכים בסבלנות' },
  sign: { icon: '🪧', name: 'שלט', price: [100], info: '+20% לקוחות' },
  juicer: { icon: '🍋', name: 'מסחטה', price: [120, 180, 260], cups: 30, info: '+30 כוסות ביום' },
  helper: { icon: '🧑‍🍳', name: 'עובד', price: [120, 180], cups: 40, info: '+40 כוסות, 30 ₪ ליום' },
  stand: { icon: '🏪', name: 'דוכן גדול', price: [300, 600], cups: 40, info: '+40 כוסות, משלמים יותר' }
};

// מצב צעירים
export const KID_CUSTOMERS = 5;
export const DECOR = [
  { id: 'flowers', icon: '🌷', name: 'פרחים', price: 5 },
  { id: 'flags', icon: '🎏', name: 'דגלים', price: 5 },
  { id: 'balloons', icon: '🎈', name: 'בלונים', price: 5 },
  { id: 'dog', icon: '🐶', name: 'כלב חמוד', price: 8 },
  { id: 'parrot', icon: '🦜', name: 'תוכי', price: 8 },
  { id: 'teddy', icon: '🧸', name: 'דובי', price: 8 },
  { id: 'umbrella', icon: '⛱️', name: 'שמשייה', price: 10 },
  { id: 'rainbow', icon: '🌈', name: 'קשת בענן', price: 10 }
];
export const STICKERS = ['🍋', '⭐', '🦋', '🐠', '🚀', '🦕', '🍓', '🐢', '🌞', '🦄', '🐙', '🚂'];
