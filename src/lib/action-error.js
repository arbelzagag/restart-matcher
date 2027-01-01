// ── שגיאה שנזרקה מפעולה ← הודעה קריאה בעברית (דוח החריגות 29.12, ממצא 3). ──
// מגבלת הקצב של Base44 (באנגלית) ובדיקת קלט (JSON טכני) מוחלפות בהסבר. כל הודעה אחרת עוברת כמו שהיא, מקוצרת.
import { lostResponse } from "@/lib/monday/ui-errors";

// שם הרשימה בטופס הפנייה, להודעה "אפשר לבחור עד N ...".
const LIST_NAMES = { valueIds: "ערכים", preferredIds: "מרצים מבוקשים" };
const INVALID = "חלק מהפרטים לא עברו בדיקה. כדאי לרענן את העמוד ולנסות שוב.";

function validationText(text) {
  if (!/"code"\s*:\s*"/.test(text) || !/"path"\s*:/.test(text)) return null;
  let issues = null;
  try { issues = JSON.parse(text.slice(text.indexOf("["))); } catch { return INVALID; }
  const issue = Array.isArray(issues) ? issues[0] : null;
  const name = LIST_NAMES[issue?.path?.[issue.path.length - 1]];
  if (issue?.code === "too_big" && name && issue.maximum) return `אפשר לבחור עד ${issue.maximum} ${name}.`;
  return INVALID;
}

export function actionErrorText(error, fallback = "הפעולה נכשלה. נסו שוב.") {
  const text = String(error?.message ?? error ?? "").trim();
  if (error?.status === 429 || /rate limit/i.test(text)) return "המערכת עמוסה כרגע, וייתכן שחלק מהפעולה כבר בוצע. כדאי לרענן את העמוד ולבדוק לפני שמנסים שוב.";
  if (lostResponse(error)) return "התשובה מהשרת לא הגיעה, וייתכן שהפעולה בוצעה. כדאי לרענן את העמוד ולבדוק.";
  return validationText(text) || text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300) || fallback;
}
