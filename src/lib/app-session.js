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

// הסימון תקף 10 דקות בלבד — התחברות שבוטלה באמצע לא תגרום לטוקן אחר להיתפס מאוחר יותר.
const PENDING_TTL_MS = 10 * 60 * 1000;

export function markPendingSocialLogin() {
  if (!isBrowser) return;
  try {
    window.sessionStorage.setItem(PENDING_KEY, String(Date.now()));
  } catch {
    // אחסון לא זמין — מתעלמים
  }
}

export function clearPendingSocialLogin() {
  if (!isBrowser) return;
  try {
    window.sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // אחסון לא זמין — מתעלמים
  }
}

// אם חזרנו מהתחברות חיצונית עם טוקן ב-URL — שומרים אותו כטוקן המשתמש. מחזיר את הטוקן או null.
export function claimSocialLoginToken(urlToken) {
  if (!isBrowser) return null;
  let startedAt = 0;
  try {
    startedAt = Number(window.sessionStorage.getItem(PENDING_KEY)) || 0;
  } catch {
    return null;
  }
  const fresh = startedAt > 0 && Date.now() - startedAt < PENDING_TTL_MS;
  if (!fresh) {
    if (startedAt) clearPendingSocialLogin();
    return null;
  }
  if (!urlToken) return null;
  clearPendingSocialLogin();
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