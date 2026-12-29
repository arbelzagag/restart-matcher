import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { recordLecturerChange } from "@/lib/lecturer-change.server";
import { requireUser } from "@/lib/auth-middleware";
import { LECTURE_MODES, REGIONS, LANGUAGES, INVOICE_TYPES, toKeysStrict, toLabels, toLabel, toKey } from "@/lib/lecturer-enums";
import { saveRecord } from "@/lib/schema/writer.server";
import { findMyLecturer } from "@/lib/lecturer-access.server";
import { slotError } from "@/lib/schedule-rules";
import { noticeTime } from "@/lib/schema/notify.server";
import { pendingOnboardingSteps } from "@/lib/lecturer-onboarding.server";
import { OTHER, activeReasons, isActiveReason } from "@/lib/answer-reasons";
import { loadReasons } from "@/lib/reasons.server";

const HEBREW_NAME = /^[\u05D0-\u05EA\s'"\-״׳]+$/;

const actorFor = (context, me) => ({ userId: context.user.id, lecturerId: me?.id, isAdmin: context.user.role === "admin" });

// מצב הגישה לעמודי המרצה + רשומת המרצה להצגה.
export const getLecturerAccess = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role === "admin") return { status: "admin" };
    const me = await findMyLecturer(context);
    if (!me) return { status: "denied", email: context.user.email || "" };
    // הערות פנימיות של הצוות אינן נחשפות למרצה.
    const { internal_notes, ...safe } = me;
    // שלבי פתיחה שעוד לא הושלמו (למשל אישור מדיניות פרטיות) — מסך הכניסה חוסם את אזור המרצה עד שהרשימה ריקה.
    const onboarding = await pendingOnboardingSteps(context.getBase44().asServiceRole, me);
    return { status: "lecturer", record: safe, onboarding };
  });

// תשובת המרצה לבקשת זמינות — רק לבקשה ששייכת לו.
export const respondToAvailabilityCheck = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    status: z.enum(["pending", "available", "unavailable"]),
    alt_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    alt_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    note: z.string().trim().max(500).optional(),
  }))
  .handler(async ({ data, context }) => {
    // מועד חלופי: לא תאריך שעבר, ושעה בין 08:00 ל-23:00.
    const slot = data.alt_date && slotError(data.alt_date, data.alt_time);
    if (slot) throw new Error(slot);
    const me = await findMyLecturer(context);
    const service = context.getBase44().asServiceRole;
    const row = await service.entities.AvailabilityCheck.get(data.id);
    if (!me || row.lecturer_id !== me.id) throw new Error("forbidden");
    // מועד התשובה מתעדכן אוטומטית בשכבת האכיפה.
    return saveRecord({
      service,
      entity: "AvailabilityCheck",
      id: data.id,
      // הצעת מועד חלופי = לא זמין במועד המבוקש + המועד שהמרצה מציע. תשובה אחרת מנקה את ההצעה.
      data: {
        availability_request_status: data.status,
        alt_datetime: data.alt_date && data.alt_time ? `${data.alt_date}T${data.alt_time}:00` : null,
        response_note: data.alt_date ? data.note || null : null,
        // המרצה ענה בעצמו — גם אם ניר תיעד קודם תשובה בשמו, התשובה של המרצה גוברת.
        answered_by: data.status === "pending" ? null : "lecturer",
        answer_channel: data.status === "pending" ? null : "app",
      },
      actor: actorFor(context, me),
    });
  });

// רשימת הסיבות ש״המועד לא מתאים לי״ מציג — רק הסיבות הפעילות.
export const getDeclineReasons = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = context.user.role === "admin" ? null : await findMyLecturer(context);
    if (context.user.role !== "admin" && !me) throw Object.assign(new Error("Forbidden"), { status: 403 });
    return activeReasons(await loadReasons(context.getBase44().asServiceRole, "decline_reasons")).map(({ key, label }) => ({ key, label }));
  });

// הסיבה שהמרצה בחר אחרי ״המועד לא מתאים לי״ — לא חובה. רק לבקשה שלו, ורק כשהתשובה היא ״לא יכול/ה״.
export const setMyDeclineReason = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({
    id: z.string().min(1).max(64),
    reason: z.string().min(1).max(32),
    note: z.string().trim().max(300).optional(),
  }))
  .handler(async ({ data, context }) => {
    const me = await findMyLecturer(context);
    const service = context.getBase44().asServiceRole;
    const row = await service.entities.AvailabilityCheck.get(data.id).catch(() => null);
    if (!me || !row || row.lecturer_id !== me.id) throw Object.assign(new Error("Forbidden"), { status: 403 });
    if (row.availability_request_status !== "unavailable" || row.alt_datetime) return { ok: false, errors: { _form: "אפשר לבחור סיבה רק אחרי ״המועד לא מתאים לי״" } };
    const list = await loadReasons(service, "decline_reasons");
    if (!isActiveReason(list, data.reason)) return { ok: false, errors: { _form: "הסיבה הזו כבר לא ברשימה" } };
    const note = data.reason === OTHER ? data.note || null : null;
    const res = await saveRecord({
      service, entity: "AvailabilityCheck", id: data.id,
      data: { decline_reason: data.reason, decline_note: note },
      actor: actorFor(context, me),
    });
    if (!res.ok) return res;
    // Base44 מתעלם בשקט משדה שעוד לא פורסם — בודקים שהסיבה באמת נשמרה.
    if (res.record?.decline_reason !== data.reason) return { ok: false, notStored: true, errors: { _form: "הסיבה לא נשמרה" } };
    return { ok: true };
  });

// שמירת פרטי המרצה ברשומת ה-Lecturer המרכזית.
// המרצה יכול לעדכן רק את הרשומה שלו (מזוהה לפי user_id) — לא רשומות של אחרים.
// המייל משמש לשיוך החשבון ולכן אינו נשמר מכאן — רק מנהל מתקן אותו.
export const saveMyLecturerProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      full_name: z.string().trim().min(1).max(120),
      phone: z.string().trim().max(40),
    })
  )
  .handler(async ({ data, context }) => {
    // שם המרצה נשמר בעברית בלבד.
    if (!HEBREW_NAME.test(data.full_name)) return { ok: false, errors: { full_name: "יש לכתוב את השם בעברית בלבד" } };
    const res = await upsertMyLecturer(context, {
      full_name: data.full_name,
      phone: data.phone,
    });
    if (!res.ok) return res;
    const saved = res.record;

    return {
      id: saved.id,
      full_name: saved.full_name || "",
      phone: saved.phone || "",
      email: saved.email || "",
    };
  });

// מעדכן את רשומת המרצה של המשתמש המחובר (ויוצר אותה אם עוד אין) — דרך שכבת האכיפה.
// מחזיר { ok, record } או { ok: false, errors }.
async function upsertMyLecturer(context, patch) {
  const service = context.getBase44().asServiceRole;
  const existing = await findMyLecturer(context);
  // רק מרצה מקושר מעדכן פרטים — אין יצירת רשומות מכאן.
  if (!existing) throw Object.assign(new Error("Forbidden"), { status: 403 });
  const actor = actorFor(context, existing);
  const res = await saveRecord({
    service,
    entity: "Lecturer",
    id: existing.id,
    data: patch,
    actor,
  });
  // השינוי נכנס לתוקף מיד; כאן רק נרשם מה השתנה, כדי שהצוות יקבל התראה (בלי אישור). כשל ברישום לא מבטל את השמירה.
  // הערכים אחרי השמירה נלקחים מהרשומה השמורה (למשל טלפון אחרי נרמול), רק של השדות שנשלחו.
  if (res.ok) {
    const after = Object.fromEntries(Object.keys(patch).map((field) => [field, res.record?.[field]]));
    await recordLecturerChange({ service, lecturerId: existing.id, before: existing, after, actor });
  }
  return res;
}

// תמונת פרופיל — file_uri פרטי נשמר בכרטיס המרצה (לא קישור חתום, ולא כתובת חיצונית).
export const saveMyLecturerPhoto = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ file_uri: z.string().trim().max(500).refine((v) => !/^https?:/i.test(v)) }))
  .handler(async ({ data, context }) => {
    // ערך ריק = הסרת התמונה.
    const res = await upsertMyLecturer(context, { profile_media_url: data.file_uri || null });
    if (!res.ok) return res;
    return { profile_media_url: res.record.profile_media_url || "" };
  });

// פרטי תשלום — המרצה עורך בעצמו. האדמין רואה לקריאה בלבד (נאכף בשכבת התהליך).
export const saveMyLecturerPayment = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      account_holder: z.string().trim().max(120),
      bank_name: z.string().trim().max(60),
      bank_branch: z.string().trim().max(20),
      bank_branch_name: z.string().trim().max(160),
      bank_account_number: z.string().trim().max(30),
      invoice_type: z.string().trim().max(30),
      invoice_name: z.string().trim().max(120),
      business_id: z.string().trim().max(20),
    })
  )
  .handler(async ({ data, context }) => {
    const res = await upsertMyLecturer(context, {
      account_holder: data.account_holder,
      bank_name: data.bank_name,
      bank_branch: data.bank_branch,
      bank_branch_name: data.bank_branch_name,
      bank_account_number: data.bank_account_number,
      invoice_type: toKey(INVOICE_TYPES, data.invoice_type) || "",
      invoice_name: data.invoice_name,
      business_id: data.business_id,
    });
    if (!res.ok) return res;
    const saved = res.record;

    return {
      account_holder: saved.account_holder || "",
      bank_name: saved.bank_name || "",
      bank_branch: saved.bank_branch || "",
      bank_branch_name: saved.bank_branch_name || "",
      bank_account_number: saved.bank_account_number || "",
      invoice_type: saved.invoice_type || "",
      invoice_name: saved.invoice_name || "",
      business_id: saved.business_id || "",
    };
  });

// פרטים מקצועיים — מה עוזר לשבץ את המרצה בהרצאה מתאימה.
export const saveMyLecturerProfessional = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      bio: z.string().trim().max(600),
      lecture_modes: z.array(z.string().trim().max(30)).max(5),
      regions: z.array(z.string().trim().max(40)).max(15),
      languages: z.array(z.string().trim().max(30)).max(10),
      duration_minutes: z.number().int().min(15).max(240).nullable().optional(),
      source_key: z.string().trim().max(40).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const res = await upsertMyLecturer(context, {
      bio: data.bio,
      lecture_modes: toKeysStrict(LECTURE_MODES, data.lecture_modes),
      regions: toKeysStrict(REGIONS, data.regions),
      languages: toKeysStrict(LANGUAGES, data.languages),
    });
    if (!res.ok) return res;
    const saved = res.record;

    return {
      bio: saved.bio || "",
      lecture_modes: toLabels(LECTURE_MODES, saved.lecture_modes),
      regions: toLabels(REGIONS, saved.regions),
      languages: toLabels(LANGUAGES, saved.languages),
    };
  });

// פרטי תשלום נשמרים ישירות על ידי המרצה (saveMyLecturerPayment, למעלה), והצוות מקבל על כך התראה.
// decideMyBankUpdate (למטה) שייך למנגנון ישן של בקשת עדכון מהצוות שהמרצה מאשר — הממשק שלו לא מוצג כרגע באף מסך.

// רשימת סניפי הבנקים הרשמית — מאגר המידע הממשלתי של בנק ישראל (data.gov.il).
const BRANCHES_RESOURCE = "2202bada-4baf-45f5-aa61-8c5bad9646d3";
let branchesCache = null;

async function loadBranches() {
  if (branchesCache) return branchesCache;
  const response = await fetch(
    `https://data.gov.il/api/3/action/datastore_search?resource_id=${BRANCHES_RESOURCE}&limit=3200`
  );
  if (!response.ok) throw new Error("bank dataset unavailable");
  const json = await response.json();
  const records = json?.result?.records || [];

  branchesCache = records
    .filter((r) => !r.Close_Date)
    .map((r) => ({
      bank_code: String(r.Bank_Code),
      bank_name: String(r.Bank_Name || "").replace(/ בע["\u05f4]מ$/, ""),
      branch_code: String(r.Branch_Code).padStart(3, "0"),
      city: r.City || "",
      address: r.Branch_Address || "",
    }));

  return branchesCache;
}

// הודעות שלא נקראו למרצה המחובר — רק שלו (למשל: הזימון נסגר / ההרצאה בוטלה).
export const listMyNotifications = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    if (!me) return [];
    // ״לא נקראה״ = read_at ריק. השמירה כותבת null (לא משאירה את השדה חסר), ולכן $exists:false לא מצא אף הודעה —
    // הסינון נעשה כאן, אחרי השליפה, ולא בשאילתה.
    const service = context.getBase44().asServiceRole;
    const rows = await service.entities.LecturerNotification.filter(
      { lecturer_id: me.id },
      { sort: "-created_date", limit: 100 }
    );
    // רק מ-14 הימים האחרונים: הודעות ישנות שלא הוצגו בגלל הבאג לא קופצות עכשיו בבת אחת.
    const since = Date.now() - 14 * 24 * 60 * 60 * 1000;
    const unread = (Array.isArray(rows) ? rows : rows?.items || []).filter((n) => !n.read_at && noticeTime(n) >= since);
    // תזכורת מוצגת רק כל עוד הבקשה עדיין ממתינה לתשובה של המרצה.
    let waiting = new Set();
    if (unread.some((n) => n.kind === "availability_nudge")) {
      const pending = await service.entities.AvailabilityCheck.filter({ lecturer_id: me.id, availability_request_status: "pending" }, { limit: 100 });
      waiting = new Set((Array.isArray(pending) ? pending : pending?.items || []).map((c) => c.opportunity_id));
    }
    return unread
      .filter((n) => n.kind !== "availability_nudge" || waiting.has(n.opportunity_id))
      .slice(0, 20)
      .map((n) => ({ id: n.id, kind: n.kind, title: n.title, message: n.message, created_date: n.created_date }));
  });

// סימון הודעה כנקראה — רק הודעה של המרצה המחובר.
export const dismissMyNotification = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const me = await findMyLecturer(context);
    const service = context.getBase44().asServiceRole;
    const row = await service.entities.LecturerNotification.get(data.id);
    if (!me || row.lecturer_id !== me.id) throw new Error("forbidden");
    return saveRecord({ service, entity: "LecturerNotification", id: data.id, data: { read_at: new Date().toISOString() }, actor: actorFor(context, me) });
  });

// בקשות עדכון הבנק של המרצה המחובר — כדי שרואה ומאשר/דוחה.
export const listMyBankUpdateRequests = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    if (!me) return [];
    const rows = await context.getBase44().asServiceRole.entities.BankUpdateRequest.filter(
      { lecturer_id: me.id },
      { sort: "-created_date", limit: 10 }
    );
    return Array.isArray(rows) ? rows : rows?.items || [];
  });

// החלטת המרצה על בקשת עדכון בנק — אישור כותב את הפרטים לרשומתו, דחייה משאירה הכל כמו שהיה.
export const decideMyBankUpdate = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ request_id: z.string().min(1).max(64), decision: z.enum(["approved", "rejected"]) }))
  .handler(async ({ data, context }) => {
    const me = await findMyLecturer(context);
    const service = context.getBase44().asServiceRole;
    const req = await service.entities.BankUpdateRequest.get(data.request_id);
    if (!me || req.lecturer_id !== me.id) throw new Error("forbidden");
    if (req.request_status !== "pending") return { ok: false, errors: { _form: "הבקשה כבר טופלה" } };

    const now = new Date().toISOString();
    if (data.decision === "approved") {
      const res = await saveRecord({
        service,
        entity: "Lecturer",
        id: me.id,
        data: {
          account_holder: req.account_holder,
          bank_name: req.bank_name,
          bank_branch: req.bank_branch,
          bank_branch_name: req.bank_branch_name,
          bank_account_number: req.bank_account_number,
          invoice_type: req.invoice_type,
          invoice_name: req.invoice_name,
          business_id: req.business_id,
        },
        actor: { userId: context.user.id, lecturerId: me.id },
      });
      if (!res.ok) return res;
    }
    return saveRecord({
      service,
      entity: "BankUpdateRequest",
      id: data.request_id,
      data: { request_status: data.decision, decided_at: now },
      actor: { userId: context.user.id, lecturerId: me.id },
    });
  });

export const listIsraeliBanks = createServerFn({ method: "GET" }).handler(async () => {
  const rows = await loadBranches();
  const banks = new Map();
  rows.forEach((r) => {
    if (!banks.has(r.bank_code)) banks.set(r.bank_code, r.bank_name);
  });
  return [...banks.entries()]
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => Number(a.code) - Number(b.code));
});

export const listBankBranches = createServerFn({ method: "GET" })
  .validator(z.object({ bank_code: z.string().trim().min(1).max(6) }))
  .handler(async ({ data }) => {
    const rows = await loadBranches();
    return rows.filter((r) => r.bank_code === data.bank_code);
  });