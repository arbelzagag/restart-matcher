// פונקציות שרת לתצוגות המחושבות — מנהל: לוח ההזדמנויות והמרצים. מרצה: הבקשות וההרצאות שלו בלבד.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { findMyLecturer } from "@/lib/lecturer-access.server";
import { listCalendarEvents } from "@/lib/calendar.server";
import { lectureDetailsFor } from "@/lib/lecture-details.server";
import { listLecturerViews, listOpportunityViews, listRequestCards, listMyLectureViews, listLecturerHistoryViews, listPerformedLecturesLean, lecturerStats, lecturerView } from "@/lib/views.server";

function requireAdmin(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

export const adminLoadBoard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const service = requireAdmin(context);
    // הלוח נקרא בהרשאות של המנהל עצמו (כל הישויות פתוחות לקריאה למנהלים), כך שיש לו מכסת קריאות משלו
    // ב-Base44 — הסנכרון עם מאנדי וה-webhooks רצים בהרשאות השרת ולא יכולים לחסום אותו.
    // אם הקריאה בהרשאות המנהל נכשלת (עומס או הרשאה) — מנסים פעם אחת בהרשאות השרת.
    const load = (client) => Promise.all([listOpportunityViews(client), listLecturerViews(client)]);
    let rows;
    try {
      rows = await load(context.getBase44());
    } catch (error) {
      console.error("[board] load as user failed, retrying as service", String(error?.message || error));
      rows = await load(service);
    }
    const [opportunities, { lecturers, topicValues }] = rows;
    return { opportunities, lecturers, topicValues };
  });

// שדות התצוגה → שדות הישות. שם לקוח ואיש קשר נשלפים, ולכן לא נשמרים מכאן.
const FIELD = {
  callNotes: "internal_notes",
  topic: "requested_topic",
  audience: "audience_description",
  date: "requested_date",
  time: "requested_time",
  participants: "estimated_attendees",
  fee: "quoted_amount",
  location: "requested_location",
  actualAttendees: "actual_attendees",
};

function translate(patch, current) {
  const data = {};
  for (const [key, field] of Object.entries(FIELD)) if (key in patch) data[field] = patch[key] === "" ? null : patch[key];
  if ("fee" in patch && !patch.fee) data.quoted_amount = null;
  if (data.quoted_amount && !current.currency) data.currency = "ILS";
  // כתובת שנערכה ידנית — הקואורדינטות הישנות כבר לא שייכות אליה.
  if ("location" in patch && (patch.location || null) !== (current.requested_location || null)) {
    data.requested_location_place_id = null;
    data.requested_location_lat = null;
    data.requested_location_lng = null;
  }
  if ("lecturer" in patch) data.assigned_lecturer_id = patch.lecturer || null;
  if (patch.status === "פרטים אושרו" && current.sales_status !== "approved") data.sales_status = "approved";
  if (patch.status === "בוצעה") data.operational_status = "completed";
  return Object.fromEntries(
    Object.entries(data).filter(([f, v]) => JSON.stringify(current[f] ?? null) !== JSON.stringify(v ?? null))
  );
}

// עדכון הזדמנות מהמסכים — דרך שכבת השמירה, כולל כל הפעולות האוטומטיות.
export const adminUpdateOpportunity = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), patch: z.record(z.string(), z.any()) }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    const current = await service.entities.Opportunity.get(data.id);
    const changes = translate(data.patch, current);
    if (!Object.keys(changes).length) return { ok: true, changed: false };
    const res = await saveRecord({
      service,
      entity: "Opportunity",
      id: data.id,
      data: changes,
      actor: { userId: context.user.id, isAdmin: true },
    });
    return res.ok ? { ok: true, changed: true } : res;
  });

export const listMyRequestCards = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    if (!me) return [];
    return listRequestCards(context.getBase44().asServiceRole, me.id);
  });

export const listMyLectures = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    if (!me) return { upcoming: [], performed: [] };
    return listMyLectureViews(context.getBase44().asServiceRole, me.id);
  });

// היסטוריית ההרצאות של המרצה המחובר — מה שהתקיים, בוטל, לא התקיים ומתוכנן.
export const listMyLectureHistory = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    if (!me) return [];
    return listLecturerHistoryViews(context.getBase44().asServiceRole, me.id, { forLecturer: true });
  });

// היסטוריית ההרצאות של מרצה נבחר — לאדמין בלבד.
export const adminLoadLecturerHistory = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ lecturerId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    return listLecturerHistoryViews(service, data.lecturerId);
  });

// ההרצאות שהתקיימו למרצה נבחר — לאדמין בלבד. גרסה רזה לחלונית במאגר המרצים.
export const adminLoadLecturerPerformed = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ lecturerId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const service = requireAdmin(context);
    return listPerformedLecturesLean(service, data.lecturerId);
  });

// לוח ההרצאות של המרצה המחובר — רק ההרצאות והפניות שלו.
export const listMyCalendar = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    if (!me) return [];
    return listCalendarEvents(context.getBase44().asServiceRole, me.id);
  });

// פרטי הרצאה מלאים לחלון ״פרטי ההרצאה״ של המרצה המחובר — רק הרצאה שהוא משובץ אליה או שקיבל עליה בקשה.
// הבדיקה ורשימת השדות המותרים — ב-lecture-details.server.js.
export const getMyLectureDetails = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ opportunityId: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const me = await findMyLecturer(context);
    if (!me) return null;
    return lectureDetailsFor(context.getBase44().asServiceRole, me.id, data.opportunityId);
  });

// הדירוג, מספר ההרצאות והנושאים של המרצה המחובר.
export const getMyLecturerSummary = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    if (!me) return null;
    const { stats } = await lecturerStats(context.getBase44().asServiceRole);
    return lecturerView(me, stats);
  });