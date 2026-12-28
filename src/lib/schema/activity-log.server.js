// יומן פעילות: כל שמירה רגילה (לא ייבוא / סנכרון) נרשמת — מי, מתי, מה השתנה ובאיזו פנייה.
// הרישום לעולם לא מכשיל שמירה: שגיאה ביומן נבלעת.
import { SPECS, ENTITY_LABELS } from "@/lib/schema/specs";
import { isEmpty } from "@/lib/schema/fields";
import { labelOf } from "@/lib/enum-labels";
import { stageOf } from "@/lib/board";
import { stageByStatus } from "@/lib/stages";
import { isClosedRecord, isFreeRecord } from "@/lib/client-paid";

// ישויות שנרשמות ביומן. הודעות פנימיות, קישורים טכניים ובקשות בנק — לא.
const LOGGED = new Set(["Opportunity", "AvailabilityCheck", "Account", "Contact", "Lecturer", "CustomerActivity"]);
// שדות טכניים שאין טעם להציג.
const SKIP = new Set(["confirmed_fields", "form_answers", "intake_required_fields", "monday_item_id", "requested_location_place_id",
  "requested_location_lat", "requested_location_lng", "responded_at", "approved_at", "completed_at", "client_details_confirmed_at",
  "client_details_confirmed_by", "currency"]);
// פרטי בנק — נרשם רק שעודכנו, בלי הערכים.
const MASKED = new Set(["account_holder", "bank_name", "bank_branch", "bank_branch_name", "bank_account_number", "invoice_type", "invoice_name", "business_id"]);

export const FIELD_LABELS = {
  opportunity_title: "שם הפנייה", requested_topic: "נושא", requested_date: "תאריך", requested_time: "שעה", requested_location: "מיקום",
  lecture_format: "אופן ההרצאה", estimated_attendees: "מספר משתתפים", attendees_text: "מספר משתתפים", audience_description: "קהל יעד",
  quoted_amount: "מחיר ללקוח", lecturer_fee: "שכר מרצה", no_client_charge: "ללא חיוב ללקוח", is_volunteer: "התנדבות",
  sales_status: "סטטוס מכירה", operational_status: "סטטוס תפעולי", assigned_lecturer_id: "מרצה משובץ", confirmed_datetime: "מועד מאושר",
  confirmed_location: "מיקום מאושר", internal_notes: "סיכום שיחה", client_notes: "הערות הלקוח", loss_reason: "סיבת אי־קיום",
  call_completed_at: "השיחה התקיימה", client_payment_status: "תשלום לקוח", lecturer_payment_status: "תשלום למרצה",
  actual_attendees: "משתתפים בפועל", attendees_range: "טווח משתתפים", preferred_lecturer_ids: "מרצים מועדפים", requested_lecturer_id: "מרצה מועדף",
  next_followup_at: "מועד מעקב", next_action: "הפעולה הבאה", requester_contact_id: "איש קשר", account_id: "לקוח",
  availability_request_status: "תשובת המרצה", delivery_status: "מצב שליחה", delivery_channel: "ערוץ", offered_fee: "שכר מוצע",
  sent_at: "נשלחה", proposed_datetime: "מועד הבקשה", alt_datetime: "מועד חלופי", response_note: "הערת המרצה",
  account_name: "שם הלקוח", customer_type: "סוג לקוח", account_status: "סטטוס לקוח", full_name: "שם", phone: "טלפון", email: "אימייל",
  lecturer_stage: "סטטוס מרצה", bio: "ביוגרפיה", regions: "אזורים", lecture_modes: "אופני הרצאה", languages: "שפות",
  preferred_contact_channel: "ערוץ קשר מועדף", profile_media_url: "תמונת פרופיל",
  account_holder: "שם בעל החשבון", bank_name: "בנק", bank_branch: "סניף", bank_branch_name: "שם הסניף", bank_account_number: "מספר חשבון",
  invoice_type: "סוג חשבונית", invoice_name: "שם בחשבונית", business_id: "מספר עוסק", summary: "סיכום", activity_type: "סוג פעילות", outcome: "תוצאה",
};

const DATE_FIELDS = ["requested_date", "requested_time", "confirmed_datetime"];

const WHAT = { Opportunity: "הפנייה", AvailabilityCheck: "בקשת הזמינות", Lecturer: "המרצה", Account: "הלקוח", Contact: "איש הקשר" };
const ACTIVITY_TYPES = { phone: "שיחת טלפון", whatsapp: "וואטסאפ", email: "אימייל", internal_note: "הערה פנימית" };
const dmy = (v) => String(v).slice(0, 10).split("-").reverse().join("/");
const MAX = 80;
const same = (v) => JSON.stringify(isEmpty(v) ? null : v);

// בידוד כיווניות: מספרי טלפון, סכומים ושעות נשארים בסדר הנכון בתוך משפט בעברית.
const iso = (t) => `\u2068${t}\u2069`;
const valueText = async (...args) => iso(await rawValueText(...args));

async function rawValueText(db, spec, field, v) {
  if (isEmpty(v)) return "ריק";
  const fs = spec[field] || {};
  if (MASKED.has(field)) return "עודכן";
  if (fs.enumOf) return labelOf(fs.enumOf, v) || String(v);
  if (fs.ref === "Lecturer") return (await db.get("Lecturer", v))?.full_name || "מרצה";
  if (fs.ref) return (await db.get(fs.ref, v))?.account_name || (await db.get(fs.ref, v))?.full_name || "—";
  if (fs.t === "bool") return v ? "כן" : "לא";
  if (fs.t === "date") return dmy(v);
  if (fs.t === "datetime") return `${dmy(v)}${String(v).length > 15 ? ` ${String(v).slice(11, 16)}` : ""}`;
  if (Array.isArray(v)) return `${v.length} פריטים`;
  const s = String(v);
  return s.length > MAX ? `${s.slice(0, MAX)}…` : s;
}

export function actorKindOf(actor = {}) {
  if (actor.monday) return "monday";
  if (actor.system) return actor.userId ? "system" : "public_form";
  if (actor.lecturerId && !actor.isAdmin) return "lecturer";
  return "admin";
}

const lecturerName = async (db, id) => (id ? (await db.get("Lecturer", id))?.full_name || "מרצה" : "מרצה");

// משפט אחד שמתאר את השינוי החשוב ביותר. מקבל את הרשומה לפני ואחרי.
async function summaryOf({ db, entity, isCreate, before, record, fields }) {
  const has = (f) => fields.includes(f);
  if (entity === "Opportunity") {
    if (isCreate) return "נפתחה פנייה";
    if (has("assigned_lecturer_id")) {
      return record.assigned_lecturer_id ? `שובץ מרצה: ${await lecturerName(db, record.assigned_lecturer_id)}` : "שיבוץ המרצה בוטל";
    }
    if (has("operational_status") && record.operational_status === "cancelled") return "ההרצאה בוטלה";
    if (has("sales_status") && record.sales_status === "did_not_happen") return "הפנייה סומנה כלא יצאה לפועל";
    if (has("sales_status") || has("operational_status")) {
      const from = stageByStatus(stageOf(before)).label;
      const to = stageByStatus(stageOf(record)).label;
      if (from !== to) return `מעבר שלב: ${from} ← ${to}`;
    }
    if (has("client_payment_status") && isClosedRecord(record) !== isClosedRecord(before)) {
      const free = isFreeRecord(record);
      if (isClosedRecord(record)) return free ? "הטיפול הסתיים (ללא חיוב). הפנייה הושלמה ויצאה מהלוח" : "סומן שהלקוח שילם. הפנייה הושלמה ויצאה מהלוח";
      return free ? "סיום הטיפול בוטל. הפנייה חזרה ללוח" : "סימון התשלום בוטל. הפנייה חזרה ללוח";
    }
    if (has("call_completed_at") && record.call_completed_at) return "סומן שהשיחה עם הלקוח התקיימה";
  }
  if (entity === "AvailabilityCheck") {
    const name = await lecturerName(db, record.lecturer_id);
    const sent = record.delivery_status !== "draft" && (isCreate || (has("delivery_status") && before.delivery_status === "draft"));
    if (sent) return `נשלחה בקשת זמינות ל${name}`;
    if (has("availability_request_status")) {
      if (record.availability_request_status === "cancelled") return `בקשת הזמינות של ${name} בוטלה`;
      const alt = record.alt_datetime ? " והציע/ה מועד חלופי" : "";
      return `${name} ענה/תה: ${labelOf("availability_request_status", record.availability_request_status)}${alt}`;
    }
    if (has("sent_at")) return `נשלחה ל${name} בקשה חוזרת למועד חדש`;
  }
  if (entity === "CustomerActivity" && isCreate) return `תיעוד קשר עם הלקוח: ${ACTIVITY_TYPES[record.activity_type] || "פעילות"}`;
  // מרצה: בשם שלו/ה, כדי שבקטגוריית ״פרופיל מרצים״ יהיה ברור מי שינה.
  const what = (entity === "Lecturer" && record.full_name) || WHAT[entity] || ENTITY_LABELS[entity] || entity;
  if (isCreate) return `נוצר/ה ${what}`;
  // שדה אחד שהשתנה: מה היה ומה נהיה, במשפט אחד.
  if (fields.length === 1) {
    const [f] = fields;
    const spec = SPECS[entity] || {};
    const label = FIELD_LABELS[f] || f;
    const prefix = entity === "Opportunity" ? "" : `${what} · `;
    if (MASKED.has(f)) return `${prefix}${label} עודכן`;
    return `${prefix}${label}: ${await valueText(db, spec, f, before[f])} ← ${await valueText(db, spec, f, record[f])}`;
  }
  const names = fields.map((f) => FIELD_LABELS[f] || f).slice(0, 4).join(", ");
  return `עודכנו פרטי ${what}: ${names}${fields.length > 4 ? "…" : ""}`;
}

// נקרא אחרי כתיבה מוצלחת ב-saveRecord. db = אותו מסד של השמירה. מחזיר את רשומת היומן שנוצרה (או כלום).
export async function logChange({ db, entity, isCreate, before = {}, record, patch = {}, actor = {} }) {
  if (!LOGGED.has(entity) || !record?.id) return;
  try {
    const spec = SPECS[entity] || {};
    const fields = Object.keys(isCreate ? record : patch).filter((f) => spec[f] && !SKIP.has(f) && (isCreate ? !isEmpty(record[f]) : same(before[f]) !== same(record[f])));
    if (!isCreate && !fields.length) return;
    // פרטי בנק: רק שהשדה עודכן, בלי ערכים — גם לא ״ריק ←״.
    const changes = isCreate ? [] : await Promise.all(fields.map(async (f) => (MASKED.has(f) ? `${FIELD_LABELS[f] || f} עודכן`
      : `${FIELD_LABELS[f] || f}: ${await valueText(db, spec, f, before[f])} ← ${await valueText(db, spec, f, record[f])}`)));
    const opportunityId = entity === "Opportunity" ? record.id : record.opportunity_id || null;
    const lecturerId = entity === "Lecturer" ? record.id : record.lecturer_id || (actor.lecturerId && !actor.isAdmin ? actor.lecturerId : null);
    // שינוי מועד: מי ביקש (נבחר בחלון השמירה). נרשם רק כשהתאריך או השעה באמת השתנו.
    const dateReason = entity === "Opportunity" && actor.dateChangeReason && fields.some((f) => DATE_FIELDS.includes(f)) ? actor.dateChangeReason : null;
    return await db.create("ActivityLog", {
      entity,
      record_id: record.id,
      ...(dateReason ? { date_change_reason: dateReason } : {}),
      ...(opportunityId ? { opportunity_id: opportunityId } : {}),
      ...(lecturerId ? { lecturer_id: lecturerId } : {}),
      action: isCreate ? "create" : "update",
      summary: (await summaryOf({ db, entity, isCreate, before, record, fields })).slice(0, 300),
      changes,
      actor_kind: actorKindOf(actor),
      ...(actor.userId ? { actor_id: actor.userId } : {}),
      fields: isCreate ? [] : fields,
      ...(!isCreate && entity === "Opportunity" && !isEmpty(before.assigned_lecturer_id) && !isEmpty(record.assigned_lecturer_id)
        ? { after_assignment: true } : {}),
    });
  } catch (error) {
    // היומן אינו חלק מהשמירה — כשל ברישום לא משנה את התוצאה, אבל נרשם ביומן השרת כדי שלא ייעלם בשקט.
    console.error("[activity-log] write failed", entity, String(error?.message || error));
  }
}

export async function logDelete({ db, entity, record, actor = {} }) {
  if (!LOGGED.has(entity) || !record?.id) return;
  try {
    await db.create("ActivityLog", {
      entity,
      record_id: record.id,
      ...(entity === "Opportunity" || record.opportunity_id ? { opportunity_id: entity === "Opportunity" ? record.id : record.opportunity_id } : {}),
      action: "delete",
      summary: `נמחק/ה ${ENTITY_LABELS[entity] || entity}`,
      changes: [],
      actor_kind: actorKindOf(actor),
      ...(actor.userId ? { actor_id: actor.userId } : {}),
    });
  } catch (error) {
    console.error("[activity-log] write failed", entity, String(error?.message || error));
  }
}
