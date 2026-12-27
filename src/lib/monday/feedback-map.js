// מיפוי משוב לקוח (LectureFeedback) לפריט בבורד «משובים הרצאות» במאנדי — בלי קריאות רשת.
// העמודות מזוהות לפי הכותרת, כמו שאלות הטופס של מאנדי. כותרת ארוכה מזוהה גם לפי תחילתה.
// עמודה שלא נמצאה בבורד פשוט לא נכתבת, והמשוב עצמו נשמר במערכת בכל מקרה.

const norm = (s) => String(s ?? "").replace(/[\s?？:׳'"״.,!-]/g, "").toLowerCase();

// field: שדה במשוב · titles: כותרות אפשריות בבורד (מספיק שהכותרת בבורד מתחילה באחת מהן) · types: סוגי עמודה מתאימים.
export const FEEDBACK_COLUMNS = [
  { field: "lecturer_name", titles: ["שם המרצה"], types: ["status", "dropdown", "text"] },
  { field: "lecture_date", titles: ["תאריך ההרצאה"], types: ["date"] },
  { field: "filler_name", titles: ["שם ממלא הטופס"], types: ["text", "long_text"] },
  { field: "rating", titles: ["מה הדירוג"], types: ["rating", "numbers"] },
  { field: "keep_text", titles: ["מה הייתם ממליצים לנו לשמר"], types: ["text", "long_text"] },
  { field: "improve_text", titles: ["במה לדעתכם ניתן לשפר"], types: ["text", "long_text"] },
  { field: "recommend_text", titles: ["מה הייתם אומרים למי ששוקל"], types: ["text", "long_text"] },
  { field: "takeaway_text", titles: ["מה לקחת מההרצאה"], types: ["text", "long_text"] },
  { field: "hear_more_text", titles: ["על איזה חלק מההרצאה"], types: ["text", "long_text"] },
  { field: "attendees_count", titles: ["מספר האנשים", "כמה אנשים"], types: ["numbers", "text"] },
  { field: "media", titles: ["נשמח שתעלו", "תמונות"], types: ["file"] },
];

// לכל שדה — העמודה בבורד (או null). עמודה אחת משמשת שדה אחד בלבד.
export function feedbackColumnsOf(meta) {
  const used = new Set();
  const out = {};
  for (const spec of FEEDBACK_COLUMNS) {
    const keys = spec.titles.map(norm);
    const column = (meta?.columns || []).find((c) => !used.has(c.id) && spec.types.includes(c.type) && keys.some((k) => norm(c.title).startsWith(k)));
    out[spec.field] = column || null;
    if (column) used.add(column.id);
  }
  return out;
}

// התוויות של עמודת סטטוס / dropdown, מתוך settings_str.
export function labelsOf(column) {
  let settings = {};
  try {
    settings = JSON.parse(column?.settings_str || "{}") || {};
  } catch {
    return [];
  }
  const labels = settings.labels;
  if (Array.isArray(labels)) return labels.map((l) => String(l?.name ?? "")).filter(Boolean);
  if (labels && typeof labels === "object") return Object.values(labels).map(String).filter(Boolean);
  return [];
}

// התווית של המרצה בעמודה «שם המרצה». תוספת אחרי מקף נחשבת (למשל «רפאל כהן - מרצה»), אבל רק התאמה יחידה מתקבלת.
// אין התאמה → null: לא מוסיפים תוויות חדשות לבורד בלי שמישהו החליט על כך.
export function lecturerLabelFor(name, labels) {
  const key = norm(name);
  if (!key) return null;
  const exact = labels.filter((l) => norm(l) === key);
  if (exact.length === 1) return exact[0];
  if (exact.length > 1) return null;
  const base = labels.filter((l) => norm(String(l).split(/\s[-–]\s/)[0]) === key);
  return base.length === 1 ? base[0] : null;
}

const textValue = (column, text) => (column.type === "long_text" ? { text } : text);

// ערכי העמודות לפריט החדש. missing: שדות שיש להם תשובה ולא נכתבו — כדי לרשום אותם בעדכון על הפריט.
export function feedbackItemOf(feedback, meta) {
  const columns = feedbackColumnsOf(meta);
  const values = {};
  const missing = [];
  let lecturerUnmatched = false;
  for (const spec of FEEDBACK_COLUMNS) {
    if (spec.field === "media") continue;
    const raw = feedback?.[spec.field];
    if (raw === undefined || raw === null || String(raw).trim() === "") continue;
    const column = columns[spec.field];
    if (!column) {
      missing.push(spec.field);
      continue;
    }
    const text = String(raw).trim();
    if (spec.field === "lecturer_name" && column.type !== "text") {
      const label = lecturerLabelFor(text, labelsOf(column));
      if (!label) {
        lecturerUnmatched = true;
        continue;
      }
      values[column.id] = column.type === "dropdown" ? { labels: [label] } : { label };
    } else if (column.type === "date") {
      values[column.id] = { date: text.slice(0, 10) };
    } else if (column.type === "rating") {
      values[column.id] = { rating: Number(raw) };
    } else if (column.type === "numbers") {
      values[column.id] = String(Number(raw));
    } else {
      values[column.id] = textValue(column, text);
    }
  }
  return {
    name: String(feedback?.org_name || "").trim() || "משוב ללא שם מוסד",
    values,
    missing,
    lecturerUnmatched,
    fileColumn: columns.media,
  };
}

const TEXT_FIELDS = ["keep_text", "improve_text", "recommend_text", "takeaway_text", "hear_more_text"];

export const FIELD_LABELS = {
  lecturer_name: "שם המרצה", lecture_date: "תאריך ההרצאה", filler_name: "שם ממלא הטופס", rating: "דירוג",
  keep_text: "מה לשמר", improve_text: "במה לשפר", recommend_text: "מה לומר למי ששוקל להזמין", takeaway_text: "מה לקחת מההרצאה",
  hear_more_text: "על מה לשמוע עוד", attendees_count: "מספר הנוכחים",
};

// עדכון על פריט המשוב, כשמשהו לא נכנס לעמודה שלו — כדי שהתשובה לא תלך לאיבוד.
export function feedbackNoteOf(feedback, { missing, lecturerUnmatched }) {
  const lines = [];
  if (lecturerUnmatched) {
    lines.push(`שם המרצה בטופס: ${feedback.lecturer_name} — אין תווית תואמת בעמודה «שם המרצה», לכן העמודה נשארה ריקה. אפשר לבחור את המרצה ידנית.`);
  }
  for (const field of missing) lines.push(`${FIELD_LABELS[field] || field}: ${feedback[field]}`);
  // טבלה שעוד אין בה עמודות התשובות: התשובות שמורות רק בהערה (comment) — מעבירים אותה כמו שהיא.
  const anyAnswer = TEXT_FIELDS.some((k) => String(feedback?.[k] ?? "").trim());
  if (!anyAnswer && String(feedback?.comment ?? "").trim()) lines.push(`התשובות מהטופס:\n${String(feedback.comment).trim()}`);
  return lines.length ? `נשלח מטופס המשוב במערכת.\n${lines.join("\n")}` : "";
}

const stars = (n) => "★".repeat(n) + "☆".repeat(Math.max(0, 5 - n));

// עדכון על פריט ההרצאה בבורד «מכירת הרצאות»: הדירוג וקישור לפריט המשוב.
export function lectureNoteOf(feedback, feedbackItemUrl) {
  const rating = Number(feedback?.rating) || 0;
  return `התקבל משוב מהלקוח${feedback?.filler_name ? ` (${feedback.filler_name})` : ""}: ${stars(rating)} ${rating}/5\nלמשוב המלא: ${feedbackItemUrl}`;
}
