// אחסון עצמאי לטוקן המשתמש שהתחבר לאפליקציה, במפתח נפרד שה-SDK של Base44 לא נוגע בו.
// ה-SDK (getAccessToken) קורא ?access_token מה-URL ושומר אותו ל-base44_access_token,
// ובפריוויו של העורך זהו טוקן הבונה (מנהל) — שמשכתב את הטוקן של המרצה המחובר.
// המפתח הזה מחוץ לטווח של ה-SDK, כך שהזהות של המשתמש שהתחבר נשמרת גם אחרי רענון.
const KEY = "restart:user-token";
const isBrowser = typeof window !== "undefined";

export function saveAppUserToken(token) {
  if (!isBrowser || !token) return;
  try {
    window.localStorage.setItem(KEY, token);
  } catch {
    // אחסון לא זמין — מתעלמים
  }
}

export function readAppUserToken() {
  if (!isBrowser) return null;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

// סימון שהתחברות חיצונית (Google וכו') יצאה מהאפליקציה — כדי שהטוקן שיחזור ב-URL
// יזוהה כטוקן המשתמש שהתחבר, ולא יתבלבל עם טוקן הבונה של תצוגת העורך.
const PENDING_KEY = "restart:pending-social-login";

export function markPendingSocialLogin() {
  if (!isBrowser) return;
  try {
    window.sessionStorage.setItem(PENDING_KEY, "1");
  } catch {
    // אחסון לא זמין — מתעלמים
  }
}

// אם חזרנו מהתחברות חיצונית עם טוקן ב-URL — שומרים אותו כטוקן המשתמש. מחזיר את הטוקן או null.
export function claimSocialLoginToken(urlToken) {
  if (!isBrowser || !urlToken) return null;
  try {
    if (window.sessionStorage.getItem(PENDING_KEY) !== "1") return null;
    window.sessionStorage.removeItem(PENDING_KEY);
  } catch {
    return null;
  }
  saveAppUserToken(urlToken);
  return urlToken;
}

export function clearAppUserToken() {
  if (!isBrowser) return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // אחסון לא זמין — מתעלמים
  }
}