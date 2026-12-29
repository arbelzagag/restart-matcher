// מיפוי בין פנייה במערכת לבין פריט בבורד «מכירת הרצאות» במאנדי.
// העמודות מזוהות לפי הכותרת שלהן בבורד (לא לפי מזהה), כך ששינוי סדר או שכפול של הבורד לא שובר את החיבור.
// עמודות שנשארות במאנדי בלבד (סוג לקוח, סוג גוף, משימות להמשך, ח״פ וכו׳) לא נקראות ולא נכתבות.
import { isEmpty, emailError } from "@/lib/schema/fields";
import { appPhone, mondayPhone } from "@/lib/monday/lecturer-map";

export const TZ = "Asia/Jerusalem";

export const COL = {
  status: "סטטוס ליד",
  followup: "תאריך לפולואפ",
  notes: "הערות",
  purpose: "מטרת האירוע",
  audience: "קהל",
  attendees: "כמות משתתפים",
  requestedDate: "תאריך מבוקש להרצאה",
  values: "ערכים",
  lecturer: "רשימת מרצים - הרצאות",
  price: "מחיר פוטנציאלי",
  location: "מיקום",
  contactName: "שם איש קשר",
  phone: "טלפון",
  email: "מייל",
  leadSource: "מקור הליד",
  leadDate: "תאריך כניסת הליד",
  closeDate: "תאריך סגירה",
  lossReason: "סיבת הדחייה",
};

// שדות הפנייה שהשינוי בהם נכתב למאנדי.
export const SYNCED_FIELDS = [
  "opportunity_title", "sales_status", "operational_status", "loss_reason", "next_followup_at", "internal_notes", "event_purpose",
  "audience_description", "attendees_range", "requested_date", "requested_time", "quoted_amount", "requested_location",
  "requester_name", "requester_phone", "requester_email", "requester_contact_id", "lead_source", "approved_at",
  "assigned_lecturer_id", "requested_lecturer_id", "account_id", "call_completed_at",
];

// ── שלבים ─────────────────────────────────────────────────────────────
// תווית «סטטוס ליד» = שם הקבוצה בבורד (חוץ מ«קשרים והזדמנות בעתיד», שהקבוצה שלה ברבים).
export const STAGE = {
  review: "בירור והתאמה",
  decision: "החלטת לקוח",
  closing: "תיאומים וסגירה",
  won: "נסגר ניצחון",
  lost: "נסגר הפסד",
  future: "קשרים והזדמנות בעתיד",
};
const WON_OPS = ["assigned", "completed", "not_held"];
const BEFORE_CALL = "לפני שהשיחה עם הלקוח מסומנת כ״התקיימה״ ב-Base44";

const norm = (v) => String(v ?? "").replace(/[״"׳']/g, "").replace(/\s+/g, " ").trim();
// «קשרים והזדמנות בעתיד» / «קשרים והזדמנויות בעתיד» — אותו שלב.
const stageKey = (v) => norm(v).replace("הזדמנויות", "הזדמנות");
const isCancelled = (o) => o.sales_status === "did_not_happen" || o.operational_status === "cancelled";

// השלב במאנדי לפי מצב הפנייה ב-Base44:
// פנייה חדשה → בירור והתאמה · השיחה התקיימה → החלטת לקוח · נשלחו בקשות למרצים / מרצה זמין → תיאומים וסגירה ·
// מרצה שובץ / ההרצאה התקיימה → נסגר ניצחון · ביטול → נסגר הפסד · הזדמנות עתידית → קשרים והזדמנות בעתיד.
export function stageLabelOf(o) {
  if (isCancelled(o)) return STAGE.lost;
  switch (o.sales_status) {
    case "approved": return WON_OPS.includes(o.operational_status) ? STAGE.won : STAGE.closing;
    case "future_opportunity": return STAGE.future;
    case "closing": return STAGE.closing;
    case "in_review":
    case "proposal": return STAGE.decision;
    default: return STAGE.review;
  }
}
export const stageOfLabel = (label) => Object.values(STAGE).find((s) => stageKey(s) === stageKey(label)) || null;
export const groupFor = (meta, label) => (meta.groups || []).find((g) => stageKey(g.title) === stageKey(label)) || null;

// מעבר שלב שהגיע ממאנדי → שינוי בפנייה, או סירוב מנומק. null = אין מה לשנות.
// ניר מנהל את הפנייה ב-Base44: שיבוץ ובקשות למרצים נעשים שם. במאנדי מנהלים את שלבי המכירה שלפני כן.
export function stagePatchFor(opp, label) {
  const target = stageOfLabel(label);
  if (!target || target === stageLabelOf(opp)) return null;
  const approved = opp.sales_status === "approved";
  if (target === STAGE.lost) {
    if (opp.operational_status === "completed") return { error: "ההרצאה כבר התקיימה — אי אפשר לסמן אותה כהפסד" };
    return approved ? { patch: { operational_status: "cancelled" } } : { patch: { sales_status: "did_not_happen", operational_status: "not_started" } };
  }
  if (target === STAGE.won) return { error: "סגירה בניצחון קורית כשמשבצים מרצה — שיבוץ המרצה נעשה ב-Base44" };
  if (isCancelled(opp)) {
    return approved
      ? { error: "ההרצאה בוטלה אחרי שאושרה — אי אפשר לפתוח אותה מחדש ממאנדי" }
      : { error: "הפנייה בוטלה במערכת — כדי לפתוח אותה מחדש צריך לעשות זאת ב-Base44" };
  }
  // (נשלחו בקשות ועדיין אין שיבוץ = «תיאומים וסגירה», שכבר נבדק למעלה כשלב זהה.)
  if (approved) return { error: "כבר נשלחו בקשות זמינות למרצים — אי אפשר להחזיר את הפנייה לשלב מכירה קודם ממאנדי" };
  if (target === STAGE.review) return { patch: { sales_status: "new" } };
  if (target === STAGE.future) return { patch: { sales_status: "future_opportunity" } };
  if (!opp.call_completed_at) return { error: `אי אפשר להעביר ל״${target}״ ${BEFORE_CALL}` };
  return { patch: { sales_status: target === STAGE.decision ? "proposal" : "closing" } };
}

// פריט חדש שנפתח במאנדי → השלב שבו הפנייה נפתחת ב-Base44.
// פריט ב«החלטת לקוח» / «תיאומים וסגירה» — השיחה עם הלקוח כבר התקיימה. «נסגר ניצחון» לא נפתח כפנייה:
// עסקה שנסגרה בלי שיבוץ ב-Base44 (למשל היסטוריה מהבורד) לא נכנסת ללוח.
export function importStageFor(label, now = new Date().toISOString()) {
  switch (stageOfLabel(label)) {
    case STAGE.won: return { skip: "עסקה שכבר נסגרה בניצחון במאנדי לא נפתחת כפנייה חדשה" };
    case STAGE.lost: return { patch: { sales_status: "did_not_happen", operational_status: "not_started" } };
    case STAGE.future: return { patch: { sales_status: "future_opportunity", operational_status: "not_started" } };
    case STAGE.decision: return { patch: { sales_status: "proposal", operational_status: "not_started", call_completed_at: now } };
    case STAGE.closing: return { patch: { sales_status: "closing", operational_status: "not_started", call_completed_at: now } };
    default: return { patch: { sales_status: "new", operational_status: "not_started" } };
  }
}

// ── רשימות ────────────────────────────────────────────────────────────
const LEAD_SOURCE = {
  social_media: "רשתות חברתיות", recommendation: "המלצה", partners: "שותפים", whatsapp_groups: "קבוצות הוואצפ",
  restart_website: "אתר ריסטארט", via_team_member: "דרך חבר.ת צוות", proactive_outreach: "פניה יזומה", community: "קהילה",
  community_event: "אירוע קהילתי", volunteer_community: "מתנדב קהילתי", mentoring: "מנטורינג", met_restart_rep: "נציג ריסטרט",
  speaker_team: "מרצה בנבחרת", project: "פרוייקט", returning_customer: "לקוח חוזר",
};
const LOSS_REASON = {
  ordered_internally: "הזמינו מתוך הארגון הרצאה", stopped_responding: "הפסיקו לענות", budget: "תקציב", mismatch: "אי התאמה",
  alternative_content: "בחירת תוכן חלופי", bureaucracy: "בירוקרטיה", internal_gap_restart: "פער פנימי - ריסטארט",
};
const ATTENDEES = { "0-49": "0-49", "50-99": "50-99", "100-149": "100-200", "150-199": "100-200", "200+": "200+" };
const reverse = (map) => (label) => Object.keys(map).find((k) => norm(map[k]) === norm(label)) || null;
const leadSourceOf = reverse(LEAD_SOURCE);
const lossReasonOf = reverse(LOSS_REASON);
function attendeesOf(label, current) {
  const v = norm(label);
  if (!v) return null;
  if (["0-49", "50-99", "200+"].includes(v)) return v;
  if (v === "100-200" || v === "100+") return ["100-149", "150-199"].includes(current) ? current : "100-149";
  return null;
}

// ── תאריכים ושעות (במאנדי השעה נשמרת ב-UTC) ──────────────────────────
function tzOffsetMs(utcMs) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}
// תאריך ושעה בישראל → רגע ב-UTC (ISO).
export function localToIso(date, time = "09:00") {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let utc = guess - tzOffsetMs(guess);
  utc = guess - tzOffsetMs(utc);
  return new Date(utc).toISOString();
}
// רגע ב-UTC → תאריך ושעה בישראל.
export function isoToLocal(iso) {
  const ms = Date.parse(iso);
  const local = new Date(ms + tzOffsetMs(ms)).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}
const mondayDateTime = (iso) => ({ date: iso.slice(0, 10), time: iso.slice(11, 19) });
function dateValueOf(cell) {
  try {
    const v = cell?.value ? JSON.parse(cell.value) : null;
    if (!v?.date) return null;
    return { date: v.date, time: v.time ? String(v.time).slice(0, 8) : null };
  } catch {
    return null;
  }
}
// ערך עמודת תאריך במאנדי → רגע ב-UTC. בלי שעה — 09:00 בישראל.
const isoOfCell = (cell) => {
  const v = dateValueOf(cell);
  if (!v) return null;
  return v.time ? new Date(`${v.date}T${v.time}Z`).toISOString() : localToIso(v.date, "09:00");
};
const sameMinute = (a, b) => !isEmpty(a) && !isEmpty(b) && Math.floor(Date.parse(a) / 60000) === Math.floor(Date.parse(b) / 60000);

// ── כתיבה למאנדי ──────────────────────────────────────────────────────
// ערך אחד בפורמט שהעמודה מקבלת, לפי סוג העמודה בבורד. null = לא כותבים לעמודה הזו.
function cellValue(column, v) {
  if (isEmpty(v)) return null;
  const type = column.type;
  if (v.kind === "date") return type === "date" ? (v.iso ? mondayDateTime(v.iso) : { date: v.date }) : null;
  if (v.kind === "labels") {
    if (type === "dropdown") return { labels: v.names };
    if (type === "board_relation") return v.itemIds?.length ? { item_ids: v.itemIds.map(Number) } : null;
    if (type === "status") return { label: v.names[0] };
    return ["text", "long_text"].includes(type) ? cellValue(column, v.names.join(", ")) : null;
  }
  if (v.kind === "location") {
    if (type === "location") return v.lat != null && v.lng != null ? { lat: String(v.lat), lng: String(v.lng), address: v.address } : null;
    return cellValue(column, v.address);
  }
  const s = String(v);
  switch (type) {
    case "status": return { label: s };
    case "dropdown": return { labels: [s] };
    case "long_text": return { text: s };
    case "numbers": return s;
    case "email": return { email: s, text: s };
    case "phone": return { phone: mondayPhone(s), countryShortName: "IL" };
    case "text": return s;
    default: return null; // עמודות מסוג אחר (נוסחה, קישור לבורד וכו׳) — לא נוגעים.
  }
}

const byTitle = (meta) => new Map((meta.columns || []).map((c) => [norm(c.title), c]));

// rel: { accountName, contact: { name, email, phone }, lecturer: { name, mondayItemId }, valueNames }
export function columnsFromOpportunity(opp, rel, meta) {
  const columns = byTitle(meta);
  const raw = {
    [COL.status]: stageLabelOf(opp),
    [COL.followup]: opp.next_followup_at ? { kind: "date", iso: new Date(opp.next_followup_at).toISOString() } : null,
    [COL.notes]: opp.internal_notes,
    [COL.purpose]: opp.event_purpose,
    [COL.audience]: opp.audience_description,
    [COL.attendees]: ATTENDEES[opp.attendees_range] || null,
    [COL.requestedDate]: opp.requested_date
      ? (opp.requested_time ? { kind: "date", iso: localToIso(opp.requested_date, opp.requested_time) } : { kind: "date", date: opp.requested_date })
      : null,
    [COL.values]: rel.valueNames?.length ? { kind: "labels", names: rel.valueNames } : null,
    [COL.lecturer]: rel.lecturer?.name
      ? { kind: "labels", names: [rel.lecturer.name], itemIds: rel.lecturer.mondayItemId ? [rel.lecturer.mondayItemId] : [] }
      : null,
    [COL.price]: isEmpty(opp.quoted_amount) ? null : opp.quoted_amount,
    [COL.location]: opp.requested_location
      ? { kind: "location", address: opp.requested_location, lat: opp.requested_location_lat, lng: opp.requested_location_lng }
      : null,
    [COL.contactName]: rel.contact?.name,
    [COL.phone]: rel.contact?.phone,
    [COL.email]: rel.contact?.email,
    [COL.leadSource]: LEAD_SOURCE[opp.lead_source] || null,
    [COL.leadDate]: opp.created_date ? { kind: "date", date: isoToLocal(opp.created_date).date } : null,
    // תאריך סגירה — רק כשהעסקה נסגרה בניצחון (מרצה שובץ).
    [COL.closeDate]: stageLabelOf(opp) === STAGE.won && opp.approved_at ? { kind: "date", date: isoToLocal(opp.approved_at).date } : null,
    [COL.lossReason]: isCancelled(opp) ? LOSS_REASON[opp.loss_reason] || null : null,
  };
  const values = {};
  for (const [title, v] of Object.entries(raw)) {
    const column = columns.get(norm(title));
    const value = column && cellValue(column, v);
    if (value != null) values[column.id] = value;
  }
  const label = stageLabelOf(opp);
  return { name: rel.accountName || opp.opportunity_title || "פנייה", values, stageLabel: label, groupId: groupFor(meta, label)?.id || null };
}

// ── קריאה ממאנדי ──────────────────────────────────────────────────────
export function cellsOf(item, meta) {
  const columns = byTitle(meta);
  const byId = new Map((item.column_values || []).map((c) => [c.id, c]));
  return (title) => {
    const column = columns.get(norm(title));
    return column ? byId.get(column.id) || null : null;
  };
}
const textOf = (cell) => String(cell?.text ?? "").trim();

// השלב שהפריט נמצא בו במאנדי. prefer "group" — כשהפריט נגרר לקבוצה אחרת; אחרת לפי «סטטוס ליד».
export function itemStageLabel(item, meta, prefer = "status") {
  const status = stageOfLabel(textOf(cellsOf(item, meta)(COL.status)));
  const group = stageOfLabel(item.group?.title);
  return prefer === "group" ? group || status : status || group;
}

// ערכי הפריט שהשתנו לעומת הפנייה. ערך ריק במאנדי אינו מוחק נתון קיים במערכת.
export function fieldPatchFromItem(item, meta, opp) {
  const cell = cellsOf(item, meta);
  const next = {};
  const put = (field, value) => {
    if (isEmpty(value)) return;
    if (JSON.stringify(opp[field] ?? null) !== JSON.stringify(value)) next[field] = value;
  };
  put("internal_notes", textOf(cell(COL.notes)));
  put("event_purpose", textOf(cell(COL.purpose)));
  put("audience_description", textOf(cell(COL.audience)));
  put("attendees_range", attendeesOf(textOf(cell(COL.attendees)), opp.attendees_range));
  const price = textOf(cell(COL.price)).replace(/[^\d.]/g, "");
  if (price && Number(price) !== Number(opp.quoted_amount)) {
    next.quoted_amount = Number(price);
    if (isEmpty(opp.currency)) next.currency = "ILS"; // המחירים בבורד בשקלים.
  }
  const location = textOf(cell(COL.location));
  if (location && location !== opp.requested_location) {
    Object.assign(next, { requested_location: location, requested_location_place_id: null, requested_location_lat: null, requested_location_lng: null });
  }
  put("lead_source", leadSourceOf(textOf(cell(COL.leadSource))));
  const followup = isoOfCell(cell(COL.followup));
  if (followup && !sameMinute(followup, opp.next_followup_at)) next.next_followup_at = followup;
  const requested = dateValueOf(cell(COL.requestedDate));
  if (requested) {
    const local = requested.time ? isoToLocal(`${requested.date}T${requested.time}Z`) : { date: requested.date, time: null };
    put("requested_date", local.date);
    if (local.time) put("requested_time", local.time);
  }
  const reason = lossReasonOf(textOf(cell(COL.lossReason)));
  if (reason && isCancelled({ ...opp, ...next }) && reason !== opp.loss_reason) next.loss_reason = reason;
  return next;
}

// פרטי פריט חדש שנפתח במאנדי → פנייה חדשה (שם הלקוח ואיש הקשר).
export function newInquiryFromItem(item, meta) {
  const cell = cellsOf(item, meta);
  const email = textOf(cell(COL.email));
  return {
    name: String(item.name || "").trim(),
    requester_name: textOf(cell(COL.contactName)) || null,
    requester_phone: appPhone(textOf(cell(COL.phone))) || null,
    requester_email: email && !emailError(email) ? email : null,
  };
}

// הפסד שסומן במאנדי — סיבת הדחייה נקראת מאותו פריט.
export const lossReasonFromItem = (item, meta) => lossReasonOf(textOf(cellsOf(item, meta)(COL.lossReason)));
export const normName = norm;

// ── מרצה שונה במאנדי ─────────────────────────────────────────────────
// השיבוץ נעשה רק במערכת (הוא שולח הודעות וקובע תשלום), ולכן עמודת המרצים במאנדי לא נקראת לתוך הפנייה.
// כשמישהו בחר במאנדי מרצה אחר מזה שבמערכת — מתריעים, כדי שיעשו את השיבוץ במערכת.
const lecturerNameKey = (v) => norm(String(v ?? "").split(" - ")[0]);
function linkedLecturers(cell) {
  const ids = (cell?.linked_item_ids || []).map(String);
  const shown = String(cell?.display_value || cell?.text || "").trim();
  const names = shown ? shown.split(",").map((n) => n.trim()).filter(Boolean) : [];
  return { ids, names };
}

// lecturer — הרשומה של המרצה שבמערכת (משובץ, ואם אין — המבוקש), או null. מחזיר null כשאין פער.
export function lecturerMismatchOf(item, meta, opp, lecturer) {
  if (isCancelled(opp)) return null;
  const cell = cellsOf(item, meta)(COL.lecturer);
  const { ids, names } = linkedLecturers(cell);
  if (!ids.length && !names.length) return null; // עמודה ריקה במאנדי — אין מה להשוות.
  const systemId = opp.assigned_lecturer_id || opp.requested_lecturer_id || null;
  const role = !systemId ? "none" : !lecturer ? "deleted" : opp.assigned_lecturer_id ? "assigned" : "requested";
  // אותו מרצה: מרצה אחד במאנדי, לפי מזהה הפריט בבורד המרצים כשיש, ואחרת לפי השם.
  if (lecturer && (ids.length || names.length) === 1) {
    const same = lecturer.monday_item_id && ids.length
      ? ids[0] === String(lecturer.monday_item_id)
      : names.length === 1 && lecturerNameKey(names[0]) === lecturerNameKey(lecturer.full_name);
    if (same) return null;
  }
  return { mondayNames: names, systemName: lecturer?.full_name || "", role };
}
