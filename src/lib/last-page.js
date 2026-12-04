// זיכרון הנתיב האחרון בתחום המחובר — כדי שרענון מלא שנוחת על "/" יחזיר מרצה לעמוד שלו
// ולא יאבד את הכתובת. מנהלים תמיד מגיעים ל-/dashboard, לכן לא משתמשים בזיכרון עבורם.
const KEY = "restart:last-authed-path";
const isBrowser = typeof window !== "undefined";

const PUBLIC_PREFIXES = ["/login", "/register", "/forgot", "/reset", "/mfa", "/invite", "/form", "/oauth"];

export function recordLastPath(pathname) {
  if (!isBrowser || !pathname) return;
  if (pathname === "/") return;
  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) return;
  try {
    window.sessionStorage.setItem(KEY, pathname);
  } catch {
    // sessionStorage לא זמין — מתעלמים
  }
}

export function readLastLecturerPath() {
  if (!isBrowser) return null;
  try {
    const p = window.sessionStorage.getItem(KEY);
    return p && p.startsWith("/lecturer/") ? p : null;
  } catch {
    return null;
  }
}

// ניקוי זיכרון הנתיב — ביציאה, כדי שהמשתמש הבא לא יופנה לעמוד של הקודם.
export function clearLastPath() {
  if (!isBrowser) return;
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // sessionStorage לא זמין — מתעלמים
  }
}