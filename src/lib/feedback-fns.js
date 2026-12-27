// טופס משוב ללקוח אחרי הרצאה שהתקיימה: ניר שולח קישור אישי, הלקוח עונה על שאלות המשוב (כמו בטופס של מאנדי), וניר רואה את התשובות.
// הקישור הציבורי מבוסס על מזהה אקראי (token) — בלי התחברות, ובלי לחשוף פרטי קשר או נתונים אחרים.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { saveRecord } from "@/lib/schema/writer.server";
import { FEEDBACK_BOARD_ID, mondayItemUrl } from "@/lib/monday/boards";
import { answersFromComment, mediaOf, mediaBlock, withMediaBlock, FEEDBACK_TEXT_QUESTIONS, FEEDBACK_TEXT_KEYS, FEEDBACK_TEXT_MAX, feedbackErrorsOf, MEDIA_MAX_FILES, MEDIA_MAX_BYTES, isMediaType } from "@/lib/feedback-questions";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const fail = (msg) => ({ ok: false, errors: { _form: msg } });
const idSchema = z.string().min(1).max(64);
const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{20,80}$/);
const originSchema = z.string().regex(/^https?:\/\/[^\s/]+$/).max(200);

export const feedbackLink = (origin, token) => `${origin}/feedback/${token}`;
const newToken = () => `${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`;

function adminService(context) {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
  return context.getBase44().asServiceRole;
}

// מצב המשוב לניר: לא נשלח · נשלח וממתין · התקבל (עם הדירוג וההערה).
// בטבלה ישנה (בלי עמודה לכל שאלה) התשובות קיימות רק בעותק שבהערה — מפרקים אותו בחזרה לשאלות.
const withCommentAnswers = (f) => {
  if (!f || FEEDBACK_TEXT_KEYS.some((k) => f[k]) || !f.comment) return f;
  const parsed = answersFromComment(f.comment);
  if (!Object.keys(parsed.answers).length && parsed.attendees == null) return f;
  return { ...f, ...parsed.answers, attendees_count: f.attendees_count ?? parsed.attendees, filler_name: f.filler_name || parsed.fillerName, comment: "" };
};
export const feedbackView = (raw) => { const f = withCommentAnswers(raw); return f ? {
  id: f.id, token: f.token, channel: f.send_channel || "", sentAt: f.sent_at || null,
  rating: f.rating ?? null, comment: f.comment || "", submittedAt: f.submitted_at || null, readAt: f.read_at || null,
  fillerName: f.filler_name || "", attendees: f.attendees_count ?? null,
  orgName: f.org_name || "", lecturerName: f.lecturer_name || "", lectureDate: f.lecture_date || "",
  answers: Object.fromEntries(FEEDBACK_TEXT_KEYS.map((k) => [k, f[k] || ""])),
  monday: { itemUrl: f.monday_item_id ? mondayItemUrl(FEEDBACK_BOARD_ID, f.monday_item_id) : "", syncedAt: f.monday_synced_at || null, error: f.monday_error || "" },
} : null; };

export async function latestFeedback(service, opportunityId) {
  return rowsOf(await service.entities.LectureFeedback.filter({ opportunity_id: opportunityId }, { sort: "-created_date", limit: 1 }))[0] || null;
}

// התמונות והסרטונים פרטיים: לניר נפתח קישור זמני (שעה) לכל קובץ.
async function withMedia(service, view, f) {
  if (!view) return view;
  const media = await Promise.all(mediaOf(f).map(async (m) => {
    const res = await service.integrations.Core.CreateFileSignedUrl({ file_uri: m.uri, expires_in: 3600 }).catch(() => null);
    return { name: m.name || "", type: m.type || "", url: res?.signed_url || "" };
  }));
  return { ...view, media };
}

export const adminGetFeedback = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ opportunityId: idSchema }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const f = await latestFeedback(service, data.opportunityId);
    return withMedia(service, feedbackView(f), f);
  });

const fmtDate = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");

// יצירת בקשת משוב (או שימוש בבקשה פתוחה קיימת — בלי כפילות) ושליחה במייל, או החזרת הקישור לוואטסאפ / להעתקה.
// link — ניר מעתיק את הקישור ושולח אותו בעצמו (send_channel נשאר ריק, כדי לא לשנות את רשימת הערכים בטבלה).
// Base44 שולח מייל רק למשתמשים רשומים באפליקציה, כל עוד אין מנוי בתשלום ודומיין מאומת — הסבר ברור ודרך חלופית.
const EMAIL_BLOCKED = "המייל לא נשלח: Base44 מאפשר כרגע לשלוח מייל רק למשתמשים רשומים באפליקציה (לשליחה ללקוחות נדרש דומיין מאומת). אפשר לשלוח בוואטסאפ או להעתיק את הקישור";

export const adminSendFeedbackRequest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ opportunityId: idSchema, channel: z.enum(["email", "whatsapp", "link"]), origin: originSchema }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const E = service.entities;
    const opp = await E.Opportunity.get(data.opportunityId).catch(() => null);
    if (!opp) return fail("הפנייה לא נמצאה");
    if (opp.operational_status !== "completed") return fail("אפשר לשלוח משוב רק אחרי שההרצאה התקיימה");
    const [lecturer, account, contact] = await Promise.all([
      opp.assigned_lecturer_id ? E.Lecturer.get(opp.assigned_lecturer_id).catch(() => null) : null,
      opp.account_id ? E.Account.get(opp.account_id).catch(() => null) : null,
      opp.requester_contact_id ? E.Contact.get(opp.requester_contact_id).catch(() => null) : null,
    ]);
    const email = contact?.email || account?.email || "";
    const phone = contact?.phone || account?.phone || "";
    if (data.channel === "email" && !email) return fail("ללקוח אין כתובת מייל");
    if (data.channel === "whatsapp" && !phone) return fail("ללקוח אין מספר טלפון");

    let f = await latestFeedback(service, opp.id);
    if (f?.submitted_at) return fail("הלקוח כבר מילא את המשוב להרצאה הזו");
    const now = new Date().toISOString();
    const snapshot = {
      contact_id: contact?.id, lecture_title: opp.requested_topic || "", lecture_date: (opp.confirmed_datetime || opp.requested_date || "").slice(0, 10) || undefined,
      lecturer_name: lecturer?.full_name || "", org_name: account?.account_name || "", contact_name: contact?.full_name || "",
      contact_email: email, contact_phone: phone, send_channel: data.channel === "link" ? undefined : data.channel, sent_at: now,
    };
    f = f ? await E.LectureFeedback.update(f.id, snapshot) : await E.LectureFeedback.create({ opportunity_id: opp.id, token: newToken(), ...snapshot });
    const link = feedbackLink(data.origin, f.token);
    const greet = contact?.full_name ? `שלום ${contact.full_name},` : "שלום,";
    const text = [
      greet,
      `תודה שבחרתם ב-RESTART${snapshot.lecturer_name ? ` ובהרצאה של ${snapshot.lecturer_name}` : ""}${snapshot.lecture_date ? ` (${fmtDate(snapshot.lecture_date)})` : ""}.`,
      "נשמח לשמוע איך היה — זה לוקח פחות מדקה:",
      link,
    ].join("\n");

    if (data.channel === "email") {
      const res = await service.integrations.Core.SendEmail({
        to: email, subject: "איך הייתה ההרצאה? נשמח למשוב קצר",
        body: `<div dir="rtl" style="font-family:Assistant,Arial,sans-serif;font-size:15px;line-height:1.6">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")}</div>`,
        category: "transactional",
      }).catch((e) => ({ success: false, message: e?.message }));
      if (res?.success === false) return fail(EMAIL_BLOCKED);
    }
    await saveRecord({
      service, entity: "CustomerActivity", mode: "app", actor: { userId: context.user.id, isAdmin: true },
      data: { opportunity_id: opp.id, activity_type: data.channel === "email" ? "email" : data.channel === "link" ? "internal_note" : "whatsapp", outcome: "no_change",
        summary: data.channel === "email" ? `נשלח ללקוח טופס משוב (${email})` : data.channel === "link" ? "הועתק קישור לטופס המשוב, לשליחה ללקוח" : "נפתחה הודעת וואטסאפ ללקוח עם טופס משוב",
        author_id: context.user.id, author_name: context.user.full_name || "" },
    }).catch(() => null);
    return { ok: true, feedback: feedbackView(f), link, text, phone };
  });

// שליחה (חוזרת) של משוב שהתקבל לבורד המשובים במאנדי — כשהשליחה האוטומטית נכשלה.
export const adminPushFeedbackToMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: idSchema }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const res = await pushToMonday(service, data.id, { files: true });
    const f = await service.entities.LectureFeedback.get(data.id).catch(() => null);
    return { ...res, feedback: feedbackView(f) };
  });

// הקוד של מאנדי נטען רק כשצריך אותו (כמו בסנכרון הפניות).
async function pushToMonday(service, id, options) {
  try {
    const { pushFeedbackToMonday } = await import("@/lib/monday/feedback-sync.server");
    return await pushFeedbackToMonday(service, id, options);
  } catch (error) {
    return { ok: false, message: String(error?.message || error) };
  }
}

export const adminMarkFeedbackRead = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: idSchema }))
  .handler(async ({ data, context }) => {
    const service = adminService(context);
    const f = await service.entities.LectureFeedback.get(data.id).catch(() => null);
    if (!f?.submitted_at) return fail("אין משוב לסמן");
    if (!f.read_at) await service.entities.LectureFeedback.update(f.id, { read_at: new Date().toISOString() });
    return { ok: true };
  });

// ציבורי — רק מה שהלקוח צריך לראות בטופס.
async function byToken(service, token) {
  return rowsOf(await service.entities.LectureFeedback.filter({ token }, { limit: 1 }))[0] || null;
}

export const getPublicFeedback = createServerFn({ method: "GET" })
  .validator(z.object({ token: tokenSchema }))
  .handler(async ({ data, context }) => {
    const f = await byToken(context.getBase44().asServiceRole, data.token);
    if (!f) return { found: false };
    return {
      found: true, submitted: !!f.submitted_at,
      lectureTitle: f.lecture_title || "", lectureDate: f.lecture_date || "", lecturerName: f.lecturer_name || "",
      orgName: f.org_name || "", contactName: f.contact_name || "",
      media: mediaOf(f).map((m) => ({ name: m.name || "", type: m.type || "" })),
    };
  });

const textSchema = z.string().trim().max(FEEDBACK_TEXT_MAX).optional();
// כל התשובות נשמרו ברשומה: בשדות שלהן, או כעותק מלא (לא מקוצר) בשדה ההערה.
function answersSaved(row, data, texts, copy) {
  if (!row) return false;
  const inFields = Number(row.attendees_count) === data.attendees && Number(row.rating) === data.rating &&
    FEEDBACK_TEXT_KEYS.every((k) => (row[k] || "") === texts[k]);
  const inCopy = Number(row.rating) === data.rating && copy.length <= FEEDBACK_TEXT_MAX && row.comment === copy;
  return inFields || inCopy;
}
// הלקוח רואה את שם המוסד, המרצה והתאריך כפי שנרשמו בפנייה, ויכול לתקן אותם — התיקון נשמר במשוב.
export const submitPublicFeedback = createServerFn({ method: "POST" })
  .validator(z.object({
    token: tokenSchema,
    orgName: z.string().trim().max(255),
    fillerName: z.string().trim().max(120).optional(),
    lecturerName: z.string().trim().max(120),
    lectureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    attendees: z.number().int().min(0).max(100000),
    rating: z.number().int().min(1).max(5),
    answers: z.object(Object.fromEntries(FEEDBACK_TEXT_KEYS.map((k) => [k, textSchema]))),
  }))
  .handler(async ({ data, context }) => {
    const errors = feedbackErrorsOf(data);
    if (Object.keys(errors).length) return { ok: false, errors };
    const service = context.getBase44().asServiceRole;
    const f = await byToken(service, data.token);
    if (!f) return fail("הקישור לא תקין");
    if (f.submitted_at) return fail("המשוב כבר נשלח, תודה!");
    const texts = Object.fromEntries(FEEDBACK_TEXT_KEYS.map((k) => [k, data.answers[k] || ""]));
    // עותק קריא של כל התשובות גם בשדה ההערה הקיים — כך שום תשובה לא הולכת לאיבוד גם אם שדות חדשים עוד לא קיימים בטבלה ב-Base44.
    const copy = [
      `נכחו: ${data.attendees}`, data.fillerName ? `מילא/ה: ${data.fillerName}` : "",
      ...FEEDBACK_TEXT_QUESTIONS.filter((q) => texts[q.key]).map((q) => `${q.label}\n${texts[q.key]}`),
      mediaBlock(mediaOf(f)),
    ].filter(Boolean).join("\n\n");
    const media = mediaOf(f);
    const E = service.entities.LectureFeedback;
    const saved = await E.update(f.id, {
      org_name: data.orgName, filler_name: data.fillerName || "", lecturer_name: data.lecturerName, lecture_date: data.lectureDate,
      attendees_count: data.attendees, rating: data.rating, ...texts, comment: copy.slice(0, FEEDBACK_TEXT_MAX),
    }).then(() => E.get(f.id)).catch(() => null);
    // המשוב מסומן כהתקבל רק אחרי שווידאנו שהתשובות באמת נשמרו — בשדות שלהן, או לפחות בעותק המלא שבשדה ההערה.
    // אחרת הלקוח מתבקש לנסות שוב, ולא רואה ״תודה״ על משוב שחלקו אבד.
    if (!answersSaved(saved, data, texts, copy) || mediaOf(saved).length !== media.length) return fail("לא הצלחנו לשמור את כל התשובות. אפשר לנסות לשלוח שוב בעוד רגע");
    await E.update(f.id, { submitted_at: new Date().toISOString() });
    // המשוב כבר שמור. הפריט במאנדי נוצר עכשיו; כישלון נרשם על המשוב ולא מוצג ללקוח.
    await pushToMonday(service, f.id, { files: false });
    return { ok: true };
  });

// אחרי השליחה הטופס מבקש להעלות את התמונות והסרטונים למאנדי — בנפרד, כדי שהלקוח לא יחכה להם.
export const syncPublicFeedbackToMonday = createServerFn({ method: "POST" })
  .validator(z.object({ token: tokenSchema }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const f = await byToken(service, data.token);
    if (!f?.submitted_at) return { ok: false };
    const res = await pushToMonday(service, f.id, { files: true });
    return { ok: !!res.ok };
  });

// העלאת תמונה או סרטון מהטופס הציבורי — רק עם קישור תקין, לפני שהמשוב נשלח, עד 10 קבצים ו-50MB לקובץ.
// הקבצים נשמרים כפרטיים: רק ניר רואה אותם, בקישור זמני.
export const uploadPublicFeedbackMedia = createServerFn({ method: "POST" })
  .validator((input) => {
    if (!(input instanceof FormData)) throw new Error("Invalid form data");
    const token = tokenSchema.parse(input.get("token"));
    const file = input.get("file");
    if (!file || typeof file === "string") throw new Error("Missing file");
    return { token, file };
  })
  .handler(async ({ data, context }) => {
    const { file } = data;
    if (!isMediaType(file.type)) return fail("אפשר להעלות רק תמונות או סרטונים");
    if (file.size > MEDIA_MAX_BYTES) return fail("הקובץ גדול מדי (עד 50MB)");
    const service = context.getBase44().asServiceRole;
    const f = await byToken(service, data.token);
    if (!f) return fail("הקישור לא תקין");
    if (f.submitted_at) return fail("המשוב כבר נשלח, תודה!");
    const media = mediaOf(f);
    if (media.length >= MEDIA_MAX_FILES) return fail(`אפשר להעלות עד ${MEDIA_MAX_FILES} קבצים`);
    const up = await service.integrations.Core.UploadPrivateFile({ file }).catch(() => null);
    if (!up?.file_uri) return fail("ההעלאה נכשלה, נסו שוב");
    const item = { uri: up.file_uri, name: String(file.name || "").slice(0, 200), type: file.type };
    const next = [...media, item];
    // גם בהערה — כך ההפניה לקובץ נשמרת גם בטבלה שעוד אין בה את השדה media. ואחר כך בודקים שבאמת נשמרה.
    const row = await service.entities.LectureFeedback.update(f.id, { media: next, comment: withMediaBlock(f.comment, next) })
      .then(() => service.entities.LectureFeedback.get(f.id)).catch(() => null);
    if (!mediaOf(row).some((m) => m.uri === item.uri)) return fail("הקובץ הועלה אבל לא נשמר. נסו להעלות אותו שוב");
    return { ok: true, file: { name: item.name, type: item.type } };
  });
