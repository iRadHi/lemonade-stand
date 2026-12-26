// כל המספרים של המשחק. ההסברים ב-GAME-DESIGN.md
export const DAYS = 14;
export const START = { cash: 60, rep: 50 };
export const STARS = [400, 900, 3000];
export const FORECAST_TRUTH = 0.8;
export const BASE_CAPACITY = 40;
export const GRANDMA = { below: 15, gift: 30 };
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

// הערים, לפי הסדר שבו הן נפתחות. scene: איזו סביבה בעולם. soon: עוד לא בנויה
export const CITIES = [
  { id: 'home', icon: '🏡', name: 'עיר הבית', info: 'השכונה שבה הכול התחיל', truth: FORECAST_TRUTH, goals: STARS, places: PLACES },
  { id: 'haifa', icon: '⛰️', name: 'חיפה', info: 'הרבה גשם, והתחזית טועה הרבה', truth: 0.6, goals: [350, 800, 2600], chance: { sun: 0.33, cloud: 0.24, heat: 0.1, rain: 0.33 },
    places: [{ ...PLACES[0], id: 'carmel', icon: '⛰️', name: 'הכרמל' }, { ...PLACES[1], name: 'גן העיר' }, { ...PLACES[2], name: 'חוף הכרמל' }, PLACES[3]] },
  { id: 'jerusalem', icon: '🕌', name: 'ירושלים', info: 'לקוחות בררנים שמשלמים יותר', soon: true },
  { id: 'eilat', icon: '🐠', name: 'אילת', info: 'תמיד חם, והקרח יקר', soon: true },
  { id: 'telaviv', icon: '🌆', name: 'תל אביב', info: 'קהל ענק, שכירות גבוהה ומתחרה קבוע', soon: true }
];
// הדוכנים שנשארים מאחור
export const INCOME = [0, 30, 50, 90];      // ליום, לפי הכוכבים
export const BOSSES = {
  junior: { icon: '🧢', name: 'מנהל מתחיל', wage: 5, trouble: 0.3, fail: 0.5, sulk: 0.3 },
  senior: { icon: '🎩', name: 'מנהל מנוסה', wage: 15, trouble: 0.05, fail: 0.1, sulk: 0.8 }
};
export const ASK = { chance: 0.4, rival: 35, fix: 25, broken: 0.5 };
export const BOOSTS = [0, 50, 100, 150];    // כסף התחלתי לעונה חדשה, מקופת הרשת
export const PERKS = {
  supplier: { icon: '📦', name: 'ספק של הרשת', price: [150, 300], each: 0.1, info: 'מצרכים זולים ב־10%' },
  brand: { icon: '💛', name: 'מותג מוכר', price: [100, 200], each: 8, info: '+8 מוניטין בתחילת עונה' },
  forecast: { icon: '🛰️', name: 'תחזית טובה', price: [120], each: 0.15, info: 'תחזית מדויקת ב־15% יותר' }
};

export const ADS = {
  paper: { icon: '📰', name: 'עיתון', price: 40, boost: 0.25, days: 1 },
  radio: { icon: '📻', name: 'רדיו', price: 100, boost: 0.5, days: 2 },
  tv: { icon: '📺', name: 'טלוויזיה', price: 280, boost: 1, days: 3 }
};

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
