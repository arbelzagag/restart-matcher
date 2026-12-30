// יומן פנייה: כל שמירה של Opportunity דרך saveRecord כותבת כאן מה השתנה, מי שינה ומתי.
// כתיבה ישירה (לא דרך saveRecord) — היומן לא מפעיל כללים ולא נרשם על עצמו. כשל כאן לא מפיל את השמירה.
import { boardOf, stageOf } from "@/lib/board";
import { stageByStatus } from "@/lib/stages";
import { labelOf } from "@/lib/enum-labels";
import { nowIL } from "@/lib/il-time";

const ilDate = (v) => (/^\d{4}-\d{2}-\d{2}/.test(v || "") ? v.slice(0, 10).split("-").reverse().join("/") : v);
const money = (v) => (v == null || v === "" ? "" : `${Number(v).toLocaleString("he-IL")} ₪`);
const FORMAT = { virtual: "מקוונת", physical: "פרונטלית", frontal: "פרונטלית", hybrid: "היברידית" };

// שדה → [שם בעברית, איך להציג ערך]. שדה שלא ברשימה לא נרשם (שדות פנימיים, מעקבים — הם בהיסטוריית הטיפול).
const FIELDS = {
  opportunity_title: ["שם הפנייה"],
  requested_topic: ["נושא ההרצאה"],
  requested_date: ["מועד מבוקש", ilDate],
  requested_time: ["שעה"],
  requested_location: ["מיקום"],
  lecture_format: ["אופן ההרצאה", (v) => FORMAT[v] || v],
  estimated_attendees: ["מספר משתתפים"],
  audience_description: ["קהל יעד"],
  quoted_amount: ["מחיר ללקוח", money],
  lecturer_fee: ["שכר מרצה", money],
  no_client_charge: ["ללא חיוב לקוח", (v) => (v ? "כן" : "לא")],
  requester_name: ["איש קשר"],
  requester_phone: ["טלפון"],
  requester_email: ["אימייל"],
  client_payment_status: ["תשלום לקוח", (v) => labelOf("payment_status", v)],
  client_payment_date: ["תאריך התשלום", ilDate],
  client_payment_amount: ["סכום שהתקבל", money],
  client_payment_note: ["הערה לתשלום"],
  lecturer_payment_status: ["תשלום למרצה", (v) => labelOf("payment_status", v, "lecturer")],
  actual_attendees: ["משתתפים בפועל"],
  loss_reason: ["סיבת סגירה", (v) => labelOf("loss_reason", v)],
  close_note: ["הערת סגירה"],
  not_held_reason: ["סיבה שההרצאה לא התקיימה", (v) => labelOf("not_held_reason", v)],
};
// שינוי שמגיע מ-Monday (החלטה 28.12): נרשם בשם "Monday". שדות שנמשכים מבורד המכירות ואינם ברשימה למעלה — נרשמים רק כשהשינוי מ-Monday.
export const MONDAY_ACTOR = "Monday";
const MONDAY_FIELDS = {
  event_purpose: ["מטרת האירוע"],
  attendees_range: ["כמות משתתפים", (v) => labelOf("attendees_range", v)],
  lead_source: ["מקור הליד", (v) => labelOf("lead_source", v)],
};
// הנוסח משמש גם לזיהוי פנייה שהוחזרה (returned.server.js).
export const REOPENED_TEXT = "הפנייה נפתחה מחדש";
const NOTE_ONLY = { internal_notes: "ההערות עודכנו", client_notes: "בקשות הלקוח עודכנו" };
const SOURCE = { website: "מטופס האתר", phone: "טלפונית" };

const show = (fmt, v) => {
  const out = v == null || v === "" ? "" : fmt ? fmt(v) : String(v);
  return out || "ריק";
};
const stageLabel = (o) => {
  const b = boardOf(o);
  return b.boardState === "closed" ? "סגורה" : stageByStatus(stageOf(o)).label;
};

export async function logInquiryChange({ db, isCreate, before, rec, patch, changed, record, actor }) {
  try {
    if (actor?.noLog) return; // הקורא רושם שורה משלו (למשל החלפת איש קשר ראשי)
    const opportunity_id = record?.id || rec.id;
    if (!opportunity_id) return;
    const rows = [];
    const fromMonday = actor?.source === "monday_sync";
    const fields = fromMonday ? { ...FIELDS, ...MONDAY_FIELDS } : FIELDS;
    if (isCreate) {
      rows.push({ kind: "created", text: `הפנייה נפתחה ${SOURCE[rec.inquiry_source] || ""}`.trim() });
    } else {
      const from = stageLabel(before);
      const to = stageLabel(rec);
      if (from !== to) rows.push({ kind: "stage", text: to === "סגורה" ? "הפנייה נסגרה" : from === "סגורה" ? `${REOPENED_TEXT} ב«${to}»` : `עברה מ«${from}» ל«${to}»` });
      if (changed("call_completed_at") && rec.call_completed_at) rows.push({ kind: "field", text: "סומן «השיחה התקיימה»" });
      if (changed("assigned_lecturer_id")) {
        const [a, b] = await Promise.all([db.get("Lecturer", before.assigned_lecturer_id), db.get("Lecturer", rec.assigned_lecturer_id)]);
        rows.push({ kind: "field", text: b ? `שיבוץ: ${b.full_name}${a ? ` (במקום ${a.full_name})` : ""}` : `השיבוץ של ${a?.full_name || "המרצה"} בוטל` });
      }
      for (const [f, [label, fmt]] of Object.entries(fields)) {
        if (f in patch && changed(f)) rows.push({ kind: "field", text: `${label}: ${show(fmt, before[f])} ← ${show(fmt, rec[f])}` });
      }
      for (const [f, text] of Object.entries(NOTE_ONLY)) if (f in patch && changed(f)) rows.push({ kind: "field", text });
    }
    if (!rows.length) return;
    const user = actor?.userId ? await db.get("User", actor.userId).catch(() => null) : null;
    const who = { actor_id: actor?.userId || null, actor_name: fromMonday ? MONDAY_ACTOR : user?.full_name || user?.email || "" };
    const event_at = nowIL();
    for (const r of rows) await db.create("InquiryLog", { opportunity_id, event_at, ...who, ...r });
  } catch (e) {
    console.error("inquiry log failed", e?.message);
  }
}
