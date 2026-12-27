import { LECTURE_STATUSES, lecturePhase } from "@/lib/lecture-phase";
// אירועי לוח ההרצאות של מרצה: הרצאות שנקבעו לו, ופניות פתוחות שענה "זמין" או שטרם ענה עליהן.
// לא מוצגים: פניות שבוטלו, שענה "לא זמין", או שההזדמנות שלהן שובצה / נסגרה.
// הרצאות שלו מוצגות בכל תאריך, כדי שהלוח ייתן תמונה מלאה. הצבע לפי lecturePhase (lecture-phase.js) — אותו כלל
// כמו ״הרצאות קרובות״: משובצת — ״נקבעה״ (בצבע, גם אם המועד עבר); התקיימה — ״הרצאה שעברה״ (אפור).
// פניות (בקשות זמינות) — רק מהיום והלאה. הרצאות שבוטלו / לא התקיימו — לא מוצגות.
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const CLOSED_OP = ["completed", "cancelled", "not_held"];
const datePart = (dt) => (dt ? String(dt).slice(0, 10) : "");
const timePart = (dt) => (dt ? String(dt).slice(11, 16) : "");
const oppDate = (o) => (o.confirmed_datetime ? datePart(o.confirmed_datetime) : o.requested_date || "");
const oppTime = (o) => (o.confirmed_datetime ? timePart(o.confirmed_datetime) : o.requested_time || "");

export async function listCalendarEvents(service, lecturerId) {
  const E = service.entities;
  const [assignedRes, checksRes] = await Promise.all([
    E.Opportunity.filter({ assigned_lecturer_id: lecturerId, operational_status: { $in: LECTURE_STATUSES } }, { limit: 300 }),
    E.AvailabilityCheck.filter(
      { lecturer_id: lecturerId, delivery_status: { $ne: "draft" }, availability_request_status: { $in: ["pending", "available"] } },
      { limit: 300 }
    ),
  ]);
  const assigned = rowsOf(assignedRes);
  const checks = rowsOf(checksRes);
  const checkOppIds = [...new Set(checks.map((c) => c.opportunity_id))];
  const checkOpps = checkOppIds.length ? rowsOf(await E.Opportunity.filter({ id: { $in: checkOppIds } }, { limit: 300 })) : [];
  const openOpps = new Map(
    checkOpps
      // ניר יכול לשלוח בקשה עוד לפני שההזמנה אושרה — הפנייה מוצגת כל עוד לא נסגרה.
      .filter((o) => !o.assigned_lecturer_id && !CLOSED_OP.includes(o.operational_status) && !["did_not_happen", "future_opportunity"].includes(o.sales_status))
      .map((o) => [o.id, o])
  );

  const accountIds = [...new Set([...assigned, ...openOpps.values()].map((o) => o.account_id).filter(Boolean))];
  const accounts = accountIds.length ? rowsOf(await E.Account.filter({ id: { $in: accountIds } }, { limit: 300 })) : [];
  const orgOf = new Map(accounts.map((a) => [a.id, a.account_name]));
  const typeOf = new Map(accounts.map((a) => [a.id, a.customer_type || ""]));

  const base = (o) => ({
    opportunityId: o.id,
    // שם הפנייה הוא שם הארגון (מוצג בנפרד) — בלי נושא, היומן מציג רק את הארגון.
    topic: o.requested_topic || "",
    org: orgOf.get(o.account_id) || "",
    customerType: typeOf.get(o.account_id) || "",
    format: o.lecture_format || "",
    location: o.confirmed_location || o.requested_location || "",
  });

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
  const lectures = assigned
    .filter((o) => lecturePhase(o.operational_status))
    .map((o) => ({ id: o.id, kind: lecturePhase(o.operational_status) === "past" ? "past" : "assigned", date: oppDate(o), time: oppTime(o), ...base(o) }))
    .filter((e) => e.date);
  const requests = checks
    .filter((c) => openOpps.has(c.opportunity_id))
    .map((c) => {
      const o = openOpps.get(c.opportunity_id);
      return {
        id: c.id,
        kind: c.availability_request_status === "available" ? "available" : "pending",
        date: c.proposed_datetime ? datePart(c.proposed_datetime) : oppDate(o),
        time: c.proposed_datetime ? timePart(c.proposed_datetime) : oppTime(o),
        ...base(o),
      };
    })
    .filter((e) => e.date && e.date >= today);

  return [...lectures, ...requests].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
}