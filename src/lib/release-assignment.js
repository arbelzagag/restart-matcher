// ביטול שיבוץ / החלפת מרצה — הסיבות והנוסח ברירת המחדל של ההודעה למרצה. משותף לחלון ולשרת.
// ההודעה ניטרלית ומכבדת: לא חושפת את הסיבה ולא מזכירה מרצה אחר (החלטה 22 בסיכום דרופ 1).

export const RELEASE_REASONS = [
  { key: "lecturer_cancelled", label: "המרצה ביטל" },
  { key: "client_request", label: "הלקוח ביקש מרצה אחר" },
  { key: "date_change", label: "המועד השתנה" },
  { key: "other", label: "אחר" },
];

export const releaseReasonLabel = (key) => RELEASE_REASONS.find((r) => r.key === key)?.label || "";

const fmtDate = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");

// org — שם הלקוח · date — YYYY-MM-DD (או מועד מלא).
export function defaultReleaseText(org, date) {
  const what = `להרצאה${org ? ` ב${org}` : ""}${date ? ` בתאריך ${fmtDate(date)}` : ""}`;
  return {
    title: "עדכון לגבי ההרצאה",
    message: `רצינו לעדכן שהשיבוץ שלך ${what} בוטל, ולכן ההרצאה הוסרה מהלוח שלך. תודה רבה על הזמינות וההבנה, נשמח לחזור אליך בהזדמנויות הבאות`,
  };
}

export const RELEASE_LIMITS = { title: 120, message: 1000, note: 300 };
