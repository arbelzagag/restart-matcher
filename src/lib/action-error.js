// שגיאה שנזרקה מפעולה ← הודעה קריאה בעברית.
// בדיקת קלט שנכשלה בשרת חוזרת כ-JSON טכני באנגלית — מוחלפת בהסבר. כל הודעה אחרת עוברת כמו שהיא.
const LIST_NAMES = { valueIds: "ערכים", preferredIds: "מרצים מבוקשים" };
const INVALID = "חלק מהפרטים לא עברו בדיקה. כדאי לרענן את העמוד ולנסות שוב.";

function validationText(text) {
  if (!/"code"\s*:/.test(text) || !/"path"\s*:/.test(text)) return null;
  let issues;
  try { issues = JSON.parse(text.slice(text.indexOf("["))); } catch { return INVALID; }
  const issue = Array.isArray(issues) ? issues[0] : null;
  const name = LIST_NAMES[issue?.path?.at(-1)];
  return issue?.code === "too_big" && name && issue.maximum ? `אפשר לבחור עד ${issue.maximum} ${name}.` : INVALID;
}

export function actionErrorText(error, fallback = "הפעולה נכשלה. נסו שוב.") {
  const text = String(error?.message ?? error ?? "").trim();
  return validationText(text) || text || fallback;
}
