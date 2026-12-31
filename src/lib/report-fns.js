// נתוני מסך הדוחות — לאדמין בלבד. מחזיר את הרשומות כמו שהן במערכת ברגע הקריאה (בלי מטמון),
// רק עם השדות שהדוח צריך. כל החישובים נעשים ב-reports.js.
import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { REASON_KINDS, sanitizeReasons } from "@/lib/answer-reasons";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const LIMIT = 5000;
const all = async (E, query = {}, sort) => rowsOf(await E.filter(query, sort ? { sort, limit: LIMIT } : { limit: LIMIT }));
const pick = (row, fields) => Object.fromEntries(fields.map((f) => [f, row[f] ?? null]));

const OPP_FIELDS = [
  "id", "created_date", "updated_date", "account_id", "opportunity_title", "requested_topic",
  "sales_status", "operational_status", "approved_at", "confirmed_datetime", "requested_date", "completed_at",
  "assigned_lecturer_id", "quoted_amount", "is_volunteer", "no_client_charge", "client_payment_status",
  "loss_reason", "not_held_reason", "lead_source", "lecturer_fee", "lecturer_payment_status", "lecture_format", "client_rating", "actual_attendees",
];
const CHECK_FIELDS = ["id", "opportunity_id", "lecturer_id", "availability_request_status", "delivery_status", "sent_at", "responded_at", "created_date", "alt_datetime", "answered_by", "proposed_datetime", "answer_kind", "decline_reason", "updated_date"];
// יומן הפעילות (מ-19/12/2026): רק שינויים בפניות ובבקשות זמינות, ורק השדות שהדוחות צריכים.
const LOG_FIELDS = ["id", "entity", "record_id", "opportunity_id", "lecturer_id", "actor_kind", "fields", "changes", "after_assignment", "date_change_reason", "created_date"];

export const adminLoadReportData = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const E = context.getBase44().asServiceRole.entities;
    const [opportunities, accounts, checks, feedback, lecturers, consents, settings, logs] = await Promise.all([
      all(E.Opportunity),
      all(E.Account),
      all(E.AvailabilityCheck),
      all(E.LectureFeedback),
      all(E.Lecturer),
      all(E.LecturerConsent).catch(() => []),
      all(E.AppSetting, { key: { $in: ["payment_split", ...REASON_KINDS] } }).catch(() => []),
      all(E.ActivityLog, { entity: { $in: ["Opportunity", "AvailabilityCheck"] }, action: "update" }, "-created_date").catch(() => []),
    ]);
    return {
      loadedAt: new Date().toISOString(),
      opportunities: opportunities.map((o) => pick(o, OPP_FIELDS)),
      accounts: accounts.map((a) => pick(a, ["id", "account_name", "account_category"])),
      checks: checks.map((c) => pick(c, CHECK_FIELDS)),
      feedback: feedback.map((f) => pick(f, ["opportunity_id", "rating", "submitted_at", "sent_at", "attendees_count", "created_date"])),
      lecturers: lecturers.map((l) => pick(l, ["id", "full_name", "lecturer_stage", "created_date"])),
      consents: consents.map((c) => pick(c, ["lecturer_id", "accepted_at", "document_type"])),
      // מפתח התשלומים כפי שנשמר (המדרגה האחרונה בלי גבול) — המסך ממיר אותו עם tiersFromStored.
      paymentTiers: settings.find((x) => x.key === "payment_split")?.payment_tiers || null,
      // רשימות הסיבות (כולל סיבות שהוסרו) — לשמות בדוחות.
      reasons: Object.fromEntries(REASON_KINDS.map((k) => [k, sanitizeReasons(k, settings.find((x) => x.key === k)?.reason_options)])),
      logs: logs.map((l) => pick(l, LOG_FIELDS)),
      // אם הגענו לתקרה — המסך מציין שהנתונים חלקיים.
      truncated: [opportunities, checks, logs].some((r) => r.length >= LIMIT),
    };
  });
