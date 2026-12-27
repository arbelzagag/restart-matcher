import { useEffect, useRef } from "react";

// ״חזור״ (בטלפון, בתנועת החלקה ב-iPhone או בדפדפן) סוגר את החלונית העליונה באזור המרצה, במקום לצאת מהעמוד.
// משמש את: חלון ״פרטי ההרצאה״ (LectureDetailsSheet), חלונית היום בלוח (CalendarDaySheet) והלוח בשכבה (CalendarOverlay).
//
// איך זה עובד:
// • כשחלונית נפתחת נוספת להיסטוריה רשומה שקופה באותה כתובת. הרשומה נוספת דרך pushState המקורי של הדפדפן
//   (History.prototype) ולא דרך הנתב — הנתב עוטף את window.history.pushState, וכך הוא לא יודע עליה ולא טוען נתונים מחדש.
// • ״חזור״ מבטל את הרשומה. המאזין שלנו ל-popstate רץ לפני המאזין של הנתב, סוגר את החלונית ועוצר את האירוע —
//   הנתב לא רואה אותו, ולכן לא מנווט, לא טוען מחדש ולא משחזר גלילה.
//   חשוב: המאזין נרשם ב-src/router.jsx (installBackToClose) לפני יצירת הנתב. בבדיקה ב-Chromium התברר שבאירוע על window
//   המאזינים רצים לפי סדר הרישום גם כשאחד מהם capture — כך שרק רישום מוקדם מבטיח שנרוץ ראשונים בכל הדפדפנים.
// • חלונית שנסגרת בדרך אחרת (החלקה, X, Esc, לחיצה בחוץ) מוחקת את הרשומה שלה ב-history.go(-1) — שגם אותו הנתב לא רואה.
//   כך אין ״חזור״ מיותר אחר כך.
//
// מחסנית: כל רשומה מקבלת מספר רץ (n). ״חזור״ סוגר כל חלונית שהמספר שלה גדול מזה של הרשומה שאליה חזרנו — בפועל חלונית אחת.
// מספר רץ ולא ״עומק״: כך גם רשומה ישנה שנשארה בהיסטוריה (למשל אחרי מעבר עמוד כשחלונית הייתה פתוחה) לא תיחשב חלונית פתוחה.
// פתיחה בזמן שמחיקה עדיין בדרך (למשל ״הצג בלוח״: חלון הפרטים נסגר והלוח נפתח באותו רגע) ממתינה עד שהמחיקה הסתיימה,
// אחרת המחיקה הייתה מוחקת דווקא את הרשומה החדשה.
// חלונית שנסגרת כשיש חלונית פתוחה מעליה (לא קורה בממשק, רק אם רכיב יורד מהמסך) נשארת כ״רשומה מתה״ ונמחקת כשהיא נחשפת.
//
// מקרה קצה ידוע: רענון העמוד כשחלונית פתוחה משאיר רשומה ישנה — אחריו ״חזור״ אחד לא עושה כלום (רשומות מטעינה קודמת מזוהות לפי SESSION).
// כך גם ״קדימה״ (בדפדפן במחשב) לרשומה של חלונית שכבר נסגרה — הנתב מקבל אותו כרגיל, בלי שינוי נראה.

const MARK = "__lectureOverlay";
// מזהה הטעינה הנוכחית של העמוד — רשומות מטעינה קודמת (אחרי רענון) לא נחשבות חלוניות פתוחות.
const SESSION = Math.random().toString(36).slice(2);

const stack = []; // [{ close, pushed, dead, href, n }] — לפי סדר הפתיחה, כמו סדר הרשומות בהיסטוריה
const queue = []; // פעולות שממתינות לסיום מחיקה שיזמנו
let seq = 0; // המספר הרץ של הרשומה האחרונה שהוספנו
let ownPops = 0; // כמה popstate בדרך שאנחנו גרמנו (מחיקת רשומה) — לא מגיעים לנתב ולא סוגרים כלום
let listening = false;

const nativePush = (state) => History.prototype.pushState.call(window.history, state, "");

// מחיקת n רשומות שלנו מההיסטוריה, בלי שהנתב יראה.
function goBack(n) {
  ownPops += 1;
  window.history.go(-n);
}

// כל עוד מחיקה שלנו בדרך — פעולות חדשות ממתינות בתור.
function run(fn) {
  if (ownPops > 0) queue.push(fn);
  else fn();
}
function drain() {
  while (ownPops === 0 && queue.length) queue.shift()();
}

// הרשומה הנוכחית צריכה תמיד להיות של חלונית חיה (או בלי חלונית). רשומות מתות שנחשפו — נמחקות.
function dropDeadTop() {
  let n = 0;
  while (stack.length && stack[stack.length - 1].dead) {
    stack.pop();
    n += 1;
  }
  if (n) goBack(n);
}

function onPopState(e) {
  if (ownPops > 0) {
    ownPops -= 1;
    e.stopImmediatePropagation();
    drain();
    return;
  }
  if (!stack.length) return; // אין חלונית פתוחה — ״חזור״ רגיל, הנתב מטפל
  const mark = e.state?.[MARK];
  const at = mark?.s === SESSION ? mark.n : 0; // רשומה בלי סימון, או מטעינה קודמת = מתחת לכל החלוניות
  const k = stack.findIndex((x) => !x.pushed || x.n > at); // החלונית הראשונה שנפתחה אחרי הרשומה שאליה חזרנו
  if (k === -1) return; // אין חלונית מעל (למשל ״קדימה״) — לא שלנו, הנתב מטפל
  e.stopImmediatePropagation();
  const closing = stack.splice(k).reverse(); // מהעליונה למטה
  closing.forEach((x) => !x.dead && x.close());
  dropDeadTop();
}

function listen() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  // capture — בדפדפנים שמריצים מאזיני capture ראשונים; ובכל מקרה נרשם לפני הנתב (ראו installBackToClose).
  window.addEventListener("popstate", onPopState, { capture: true });
}

// נקרא פעם אחת ב-src/router.jsx לפני יצירת הנתב, כדי שהמאזין שלנו יירשם לפני המאזין של הנתב. בשרת — לא עושה כלום.
export function installBackToClose() {
  listen();
}

function register(close) {
  listen();
  const entry = { close, pushed: false, dead: false, href: "", n: 0 };
  stack.push(entry);
  run(() => {
    const i = stack.indexOf(entry);
    if (i === -1) return; // נסגרה עוד לפני שהרשומה נוספה
    entry.n = ++seq;
    nativePush({ ...(window.history.state || {}), [MARK]: { s: SESSION, n: entry.n } });
    entry.pushed = true;
    entry.href = window.location.href;
  });
  return entry;
}

function unregister(entry) {
  const i = stack.indexOf(entry);
  if (i === -1) return; // נסגרה ב״חזור״ — הרשומה כבר לא קיימת
  if (!entry.pushed) {
    stack.splice(i, 1); // הרשומה עוד לא נוספה (המתינה בתור) — אין מה למחוק
    return;
  }
  if (window.location.href !== entry.href) {
    // הנתב עבר לעמוד אחר כשהחלונית הייתה פתוחה (למשל הפניה להתחברות) — לא חוזרים אחורה, זה היה מחזיר לעמוד הקודם.
    // הרשומה נשארת בהיסטוריה; ״חזור״ מהעמוד החדש יגיע אליה כרגיל (הנתב מטפל, כי אין חלונית פתוחה).
    stack.splice(i, 1);
    while (stack.length && stack[stack.length - 1].dead) stack.pop();
    return;
  }
  if (i < stack.length - 1) {
    entry.dead = true; // יש חלונית פתוחה מעליה — נמחקת כשתיחשף
    return;
  }
  stack.pop();
  let n = 1;
  while (stack.length && stack[stack.length - 1].dead) {
    stack.pop();
    n += 1;
  }
  goBack(n);
}

// open — האם החלונית פתוחה; onClose — סוגר אותה (אותה פונקציה שה-X / ההחלקה קוראים לה).
export function useBackToClose(open, onClose) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    const entry = register(() => closeRef.current?.());
    return () => unregister(entry);
  }, [open]);
}
