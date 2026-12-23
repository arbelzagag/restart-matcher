// מפתחות ה-webhook: יצירה, קריאה מהסוד ובדיקה.
// הקוד לא תלוי במקור המפתחות: היום הם מגיעים מסוד, ובהמשך פאנל השליטה יכול לספק רשימה אחרת לאותה בדיקה.

const encoder = new TextEncoder();

// מפתח חדש: 32 בתים אקראיים, בכתיב שמתאים לכתובת (43 תווים). עובד גם בדפדפן וגם בשרת.
export function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// ערך הסוד ← רשימת מפתחות. מפתח קצר מדי לא נחשב (כדי שמפתח חלש לא יעבור בטעות).
export function parseKeys(raw, minLength = 32) {
  return String(raw ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter((k) => k.length >= minLength);
}

async function digest(text) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(String(text))));
}

// השוואה בזמן קבוע: משווים את הגיבוב של שני הערכים, ועוברים על כל המפתחות גם אחרי התאמה,
// כדי שזמן התגובה לא יגלה כמה תווים נכונים או איזה מפתח התאים.
export async function tokenMatches(token, keys) {
  if (typeof token !== "string" || !token || !keys?.length) return false;
  const t = await digest(token);
  let ok = false;
  for (const key of keys) {
    const k = await digest(key);
    let diff = 0;
    for (let i = 0; i < k.length; i++) diff |= k[i] ^ t[i];
    ok = ok || diff === 0;
  }
  return ok;
}
