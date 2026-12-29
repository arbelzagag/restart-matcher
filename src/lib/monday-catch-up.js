// עדכונים ממאנדי: כל דקה, כשהלוח פתוח, נבדק מה השתנה בבורדים (משיכה בלבד) — במקום webhooks,
// שיצרו «גלים» של הודעות ושרפו את מכסת הקריאות. רק לשונית אחת בדפדפן בודקת בכל דקה.
// הבדיקה רצה רק בדפדפן שכבר הריץ סנכרון ידני ואישר אותו — כך שהסנכרון הראשון (שיוצר פניות מהבורד)
// תמיד עובר דרך התצוגה המקדימה.
import { pollMondayChanges, retryFeedbackToMonday } from "@/lib/monday-fns";

// kind: "inquiries" (בורד מכירת הרצאות) או "lecturers" (בורד המרצים) — כל אחד בנפרד.
const keyOf = (kind) => `restart:monday-synced-at:${kind}`;
const POLL_KEY = "restart:monday-polled-at";
export const POLL_MS = 60 * 1000;

const read = (key) => { try { return Number(localStorage.getItem(key) || 0); } catch { return 0; } };
const write = (key, v) => { try { localStorage.setItem(key, String(v)); } catch { /* דפדפן בלי אחסון */ } };

export function markMondaySynced(kind, now = Date.now()) {
  write(keyOf(kind), now);
}

export const syncedHere = (kind) => read(keyOf(kind)) > 0;

// האם הגיע תורה של הלשונית הזו לבדוק (ותופסת את התור אם כן).
export function claimPoll(now = Date.now()) {
  if (now - read(POLL_KEY) < POLL_MS - 5000) return false;
  write(POLL_KEY, now);
  return true;
}

// מחזיר { problems, mismatches } — שורות שלא נכנסו ופניות שבמאנדי נבחר להן מרצה אחר — או null כשלא היה צורך לבדוק.
export async function pollOnce(now = Date.now()) {
  const kinds = { inquiries: syncedHere("inquiries"), lecturers: syncedHere("lecturers") };
  if (!kinds.inquiries && !kinds.lecturers) return null;
  if (!claimPoll(now)) return null;
  const r = await pollMondayChanges({ data: kinds });
  return {
    problems: [
      ...(r.inquiries ? [...r.inquiries.failed] : []),
      ...(r.lecturers ? [...r.lecturers.pulled.failed] : []),
    ],
    // null — בורד הפניות לא נבדק הפעם, הרשימה הקודמת נשארת.
    mismatches: r.inquiries ? r.inquiries.lecturerMismatch || [] : null,
  };
}

// משובי לקוחות שלא הגיעו למאנדי: ניסיון חוזר כל 10 דקות, מלשונית אחת, כשהלוח פתוח.
const FEEDBACK_KEY = "restart:monday-feedback-retry-at";
export const FEEDBACK_RETRY_MS = 10 * 60 * 1000;
export async function retryFeedbackOnce(now = Date.now()) {
  if (now - read(FEEDBACK_KEY) < FEEDBACK_RETRY_MS - 5000) return null;
  write(FEEDBACK_KEY, now);
  return retryFeedbackToMonday();
}
