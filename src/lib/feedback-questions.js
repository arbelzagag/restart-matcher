// שאלות טופס המשוב — אותן שאלות ובאותו סדר כמו בטופס «משוב לאחר הרצאה» במאנדי (ארבל, 27.12).
// שם המוסד, המרצה ותאריך ההרצאה ידועים מהפנייה ומוצגים ללקוח בראש הטופס, בלי שיצטרך למלא אותם.
// חובה — כמו במאנדי: שם המוסד, שם המרצה, תאריך, מספר הנוכחים, הדירוג, «מה לקחת» ו«במה ניתן לשפר».
export const FEEDBACK_TEXT_QUESTIONS = [
  { key: "recommend_text", label: "מה הייתם אומרים למי ששוקל להזמין הרצאה?", rows: 3 },
  { key: "takeaway_text", label: "מה לקחת מההרצאה?", hint: "מהו המסר המרכזי שאתם לוקחים איתכם מההרצאה?", rows: 3, required: true },
  { key: "hear_more_text", label: "על איזה חלק מההרצאה היית רוצה לשמוע עוד?", rows: 1 },
  { key: "keep_text", label: "מה הייתם ממליצים לנו לשמר?", rows: 3 },
  { key: "improve_text", label: "במה לדעתכם ניתן לשפר בהרצאה?", rows: 3, required: true },
];
export const FEEDBACK_REQUIRED_TEXT = FEEDBACK_TEXT_QUESTIONS.filter((q) => q.required).map((q) => q.key);
export const MEDIA_MAX_FILES = 10;
export const MEDIA_MAX_BYTES = 50 * 1024 * 1024;
export const isMediaType = (t) => /^(image|video)\//.test(String(t || ""));

// בדיקת הטופס לפני שליחה — אותה בדיקה בדפדפן ובשרת. מחזירה שגיאה לכל שדה.
export function feedbackErrorsOf(d) {
  const e = {};
  const blank = (v) => !String(v ?? "").trim();
  if (blank(d.orgName)) e.orgName = "יש למלא את שם החברה / המוסד";
  if (blank(d.lecturerName)) e.lecturerName = "יש למלא את שם המרצה";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.lectureDate || ""))) e.lectureDate = "יש לבחור את תאריך ההרצאה";
  const n = d.attendees;
  if (n === "" || n == null || !Number.isInteger(Number(n)) || Number(n) < 0) e.attendees = "יש למלא כמה אנשים נכחו בהרצאה";
  if (!(d.rating >= 1 && d.rating <= 5)) e.rating = "יש לבחור דירוג";
  for (const k of FEEDBACK_REQUIRED_TEXT) if (blank(d.answers?.[k])) e[k] = "שדה חובה";
  return e;
}
export const FEEDBACK_TEXT_KEYS = FEEDBACK_TEXT_QUESTIONS.map((q) => q.key);
export const FEEDBACK_TEXT_MAX = 2000;
export const RATING_LABELS = ["", "לא טוב", "בסדר", "טוב", "טוב מאוד", "מצוין"];

// משפט קצר מתוך התשובות — לתצוגה ביומן הפעילות.
export const feedbackGist = (f) => FEEDBACK_TEXT_KEYS.map((k) => f?.[k]).find((v) => v && String(v).trim()) || f?.comment || "";

// קריאת העותק שבשדה ההערה (comment) בחזרה לתשובות נפרדות — לטבלה שעוד אין בה עמודות לכל שאלה.
// הפורמט כפי שנשמר ב-submitPublicFeedback: בלוקים מופרדים בשורה ריקה — «נכחו: N», «מילא/ה: שם», ו«שאלה\nתשובה».
// תשובה שיש בה שורה ריקה מצורפת לשאלה שלפניה.
export function answersFromComment(comment) {
  const out = { attendees: null, fillerName: "", answers: {} };
  const byLabel = new Map(FEEDBACK_TEXT_QUESTIONS.map((q) => [q.label, q.key]));
  let last = null;
  for (const block of String(comment || "").split(/\n{2,}/)) {
    const [first, ...rest] = block.split("\n");
    const m = /^נכחו:\s*(\d+)\s*$/.exec(block.trim());
    if (m) { out.attendees = Number(m[1]); last = null; continue; }
    if (block.startsWith("מילא/ה: ")) { out.fillerName = block.slice(8).trim(); last = null; continue; }
    if (block.startsWith(MEDIA_HEADER) || block.startsWith(MONDAY_HEADER)) { last = null; continue; }
    const key = byLabel.get(first.trim());
    if (key && rest.length) { out.answers[key] = rest.join("\n").trim(); last = key; continue; }
    if (last) out.answers[last] = `${out.answers[last]}\n\n${block}`.trim();
  }
  return out;
}

// תמונות וסרטונים: בטבלה ישנה (בלי השדה media) ההפניות לקבצים נשמרות גם בבלוק בסוף ההערה —
// «קבצים:» ואחריו שורה לכל קובץ: «file_uri | סוג | שם». מאנדי וחלון הקריאה קוראים מכאן כשאין media.
export const MEDIA_HEADER = "קבצים:";
const mediaLine = (m) => [m.uri, m.type || "", String(m.name || "").replace(/[|\n]/g, " ")].join(" | ");
export function mediaBlock(media) {
  return media?.length ? `${MEDIA_HEADER}\n${media.map(mediaLine).join("\n")}` : "";
}
export function mediaFromComment(comment) {
  const block = String(comment || "").split(/\n{2,}/).find((b) => b.startsWith(MEDIA_HEADER));
  if (!block) return [];
  return block.split("\n").slice(1).map((l) => l.split(" | ")).filter(([uri]) => uri?.trim())
    .map(([uri, type = "", ...name]) => ({ uri: uri.trim(), type: type.trim(), name: name.join(" | ").trim() }));
}
export const mediaOf = (f) => (Array.isArray(f?.media) && f.media.length ? f.media : mediaFromComment(f?.comment));
// מחליף (או מוסיף) את בלוק הקבצים בהערה, בלי לגעת בשאר.
export function withMediaBlock(comment, media) {
  const rest = String(comment || "").split(/\n{2,}/).filter((b) => b && !b.startsWith(MEDIA_HEADER));
  return [...rest, mediaBlock(media)].filter(Boolean).join("\n\n");
}

// השורה במאנדי של המשוב: בטבלה ישנה (בלי monday_item_id) נשמרת כבלוק קצר בסוף ההערה —
// «מאנדי: 12345» אחרי שהשורה נוצרה, או «מאנדי: בתהליך <זמן>» בזמן היצירה (כדי ששתי שליחות במקביל לא ייצרו שתי שורות).
export const MONDAY_HEADER = "מאנדי:";
export function mondayRefFromComment(comment) {
  const block = String(comment || "").split(/\n{2,}/).find((b) => b.startsWith(MONDAY_HEADER));
  const v = block ? block.slice(MONDAY_HEADER.length).trim() : "";
  const id = /^(\d+)$/.exec(v);
  const claim = /^בתהליך (\S+)$/.exec(v);
  return { itemId: id ? id[1] : null, claimAt: claim ? claim[1] : null };
}
export function withMondayBlock(comment, value) {
  const rest = String(comment || "").split(/\n{2,}/).filter((b) => b && !b.startsWith(MONDAY_HEADER));
  return [...rest, value ? `${MONDAY_HEADER} ${value}` : ""].filter(Boolean).join("\n\n");
}
