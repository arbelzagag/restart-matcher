import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { LECTURE_MODES, REGIONS, LANGUAGES, INVOICE_TYPES, toKey, toKeysStrict, toLabel, toLabels } from "@/lib/lecturer-enums";
import { saveRecord } from "@/lib/schema/writer.server";
import { TEST_LECTURER_MODE, TEST_LECTURER_ID, TEST_LECTURER_NAME, TEST_LECTURER_MISSING } from "@/lib/test-lecturer";

const isTestAdmin = (context) => TEST_LECTURER_MODE && context.user.role === "admin";

// מרצה הבדיקה, רק אם המזהה קיים ושייך לשם הצפוי. אחרת null.
async function loadTestLecturer(service) {
  const rec = await service.entities.Lecturer.get(TEST_LECTURER_ID).catch((e) => {
    if (e?.status === 404) return null;
    throw e;
  });
  return rec && rec.full_name?.trim() === TEST_LECTURER_NAME ? rec : null;
}

// המרצה שעמודי המרצה פועלים עליו: למנהל במצב בדיקה — מרצה הבדיקה; לאחרים — לפי user_id.
export async function findMyLecturer(context) {
  const service = context.getBase44().asServiceRole;
  if (isTestAdmin(context)) {
    const rec = await loadTestLecturer(service);
    if (!rec) throw new Error(TEST_LECTURER_MISSING);
    return rec;
  }
  const rows = await service.entities.Lecturer.filter({ user_id: context.user.id });
  return Array.isArray(rows) ? rows[0] : rows?.items?.[0];
}

const actorFor = (context, me) => ({ userId: context.user.id, lecturerId: me?.id, isAdmin: context.user.role === "admin" });

// מצב הגישה לעמודי המרצה + רשומת המרצה להצגה.
export const getLecturerAccess = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (isTestAdmin(context)) {
      const rec = await loadTestLecturer(context.getBase44().asServiceRole);
      return rec ? { status: "test", name: TEST_LECTURER_NAME, record: rec } : { status: "test_missing", message: TEST_LECTURER_MISSING };
    }
    const me = await findMyLecturer(context);
    return me ? { status: "lecturer", record: me } : { status: "denied" };
  });

// בקשות הזמינות של המרצה המחובר בלבד.
export const listMyAvailabilityChecks = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const me = await findMyLecturer(context);
    if (!me) return [];
    const rows = await context.getBase44().asServiceRole.entities.AvailabilityCheck.filter(
      { lecturer_id: me.id },
      { sort: "-created_date", limit: 100 }
    );
    return Array.isArray(rows) ? rows : rows?.items || [];
  });

// תשובת המרצה לבקשת זמינות — רק לבקשה ששייכת לו.
export const respondToAvailabilityCheck = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64), status: z.enum(["pending", "available", "unavailable"]) }))
  .handler(async ({ data, context }) => {
    const me = await findMyLecturer(context);
    const service = context.getBase44().asServiceRole;
    const row = await service.entities.AvailabilityCheck.get(data.id);
    if (!me || row.lecturer_id !== me.id) throw new Error("forbidden");
    // מועד התשובה מתעדכן אוטומטית בשכבת האכיפה.
    return saveRecord({
      service,
      entity: "AvailabilityCheck",
      id: data.id,
      data: { availability_request_status: data.status },
      actor: actorFor(context, me),
    });
  });

// שמירת פרטי המרצה ברשומת ה-Lecturer המרכזית.
// המרצה יכול לעדכן רק את הרשומה שלו (מזוהה לפי user_id) — לא רשומות של אחרים.
export const saveMyLecturerProfile = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      full_name: z.string().trim().min(1).max(120),
      phone: z.string().trim().max(40),
      email: z.string().trim().max(160),
      source_key: z.string().trim().max(40).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const res = await upsertMyLecturer(context, {
      full_name: data.full_name,
      phone: data.phone,
      email: data.email,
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
  // רק מרצה קיים (או מנהל במצב בדיקה) מעדכן פרטים — אין יצירת רשומות מכאן.
  if (!existing) throw Object.assign(new Error("Forbidden"), { status: 403 });
  return saveRecord({
    service,
    entity: "Lecturer",
    id: existing.id,
    data: patch,
    actor: actorFor(context, existing),
  });
}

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

// פרטי תשלום — נשמרים על אותה רשומה, ומוצגים רק בלשונית הייעודית.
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
      source_key: z.string().trim().max(40).optional(),
    })
  )
  .handler(async ({ data, context }) => {
    const res = await upsertMyLecturer(context, {
      account_holder: data.account_holder,
      bank_name: data.bank_name,
      bank_branch: data.bank_branch,
      bank_branch_name: data.bank_branch_name,
      bank_account_number: data.bank_account_number,
      invoice_type: toKey(INVOICE_TYPES, data.invoice_type) ?? data.invoice_type,
      invoice_name: data.invoice_name,
      business_id: data.business_id,
    });
    if (!res.ok) return res;
    const saved = res.record;

    return {
      account_holder: saved.account_holder || "",
      bank_name: saved.bank_name || "",
      bank_branch: saved.bank_branch || "",
      bank_account_number: saved.bank_account_number || "",
      invoice_type: toLabel(INVOICE_TYPES, saved.invoice_type),
      invoice_name: saved.invoice_name || "",
      business_id: saved.business_id || "",
      bank_branch_name: saved.bank_branch_name || "",
    };
  });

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