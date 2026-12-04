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

export function clearAppUserToken() {
  if (!isBrowser) return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // אחסון לא זמין — מתעלמים
  }
}