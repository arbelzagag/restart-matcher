// טופס משוב: ניר שולח קישור אחרי שההרצאה התקיימה, הלקוח מדרג, וניר רואה את התשובה.
import { describe, it, expect, vi } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, awaitingAssignment } from "./support/scenario.js";
import { adminSendFeedbackRequest, adminGetFeedback, adminMarkFeedbackRead, getPublicFeedback, submitPublicFeedback } from "@/lib/feedback-fns";
import { adminAttention } from "@/lib/activity-log-fns";
import { uploadPublicFeedbackMedia } from "@/lib/feedback-fns";
import { listOpportunityViews } from "@/lib/views.server";
import { answersFromComment } from "@/lib/feedback-questions";

const full = (token, over = {}) => ({
  token, orgName: "חברת בדיקה בע״מ", fillerName: "רונית", lecturerName: "דנה כהן", lectureDate: "2027-03-10", attendees: 65, rating: 5,
  answers: { takeaway_text: "לא לוותר", improve_text: "עוד זמן לשאלות" }, ...over,
});

const held = { ...awaitingAssignment, operational_status: "completed", assigned_lecturer_id: "lec_a", confirmed_datetime: "2027-03-10T10:00:00",
  lecturer_payment_status: "pending", completed_at: "2027-03-10T12:00:00.000Z", actual_attendees: 70 };
const origin = "https://app.example";
const setup = () => {
  const fake = inquiryScenario({ opportunity: held });
  const SendEmail = vi.fn(async () => ({ success: true }));
  fake.service.integrations = { Core: { SendEmail } };
  return { fake, SendEmail, ctx: fake.contextFor(ADMIN) };
};

describe("טופס משוב", () => {
  it("שליחה במייל: קישור אישי, בלי כפילות, ונרשם בתיעוד הלקוח", async () => {
    const { fake, SendEmail, ctx } = setup();
    const res = await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "email", origin }, context: ctx });
    expect(res.ok).toBe(true);
    const [row] = fake.rows("LectureFeedback");
    expect(row).toMatchObject({ opportunity_id: "opp_1", lecturer_name: "דנה כהן", send_channel: "email", contact_email: "ronit@example.test" });
    expect(row.token).toMatch(/^[a-f0-9]{40}$/);
    expect(SendEmail.mock.calls[0][0]).toMatchObject({ to: "ronit@example.test" });
    expect(SendEmail.mock.calls[0][0].body).toContain(`${origin}/feedback/${row.token}`);
    expect(fake.rows("CustomerActivity")[0]).toMatchObject({ activity_type: "email" });
    await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "whatsapp", origin }, context: ctx });
    expect(fake.rows("LectureFeedback")).toHaveLength(1);
  });

  it("רק אחרי שההרצאה התקיימה", async () => {
    const fake = inquiryScenario({ opportunity: awaitingAssignment });
    const res = await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "email", origin }, context: fake.contextFor(ADMIN) });
    expect(res.errors._form).toContain("אחרי שההרצאה התקיימה");
  });

  it("הלקוח רואה רק את פרטי ההרצאה, מדרג פעם אחת, וניר רואה את התשובה", async () => {
    const { fake, ctx } = setup();
    await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "whatsapp", origin }, context: ctx });
    const { token } = fake.rows("LectureFeedback")[0];
    const pub = { getBase44: () => ({ asServiceRole: fake.service }) };
    const info = await getPublicFeedback({ data: { token }, context: pub });
    expect(info).toMatchObject({ found: true, submitted: false, lecturerName: "דנה כהן" });
    expect(JSON.stringify(info)).not.toContain("ronit@example.test");
    expect(JSON.stringify(info)).not.toContain("+972");

    expect(info).toMatchObject({ orgName: "חברת בדיקה", lectureDate: "2027-03-10" });
    expect(await submitPublicFeedback({ data: full(token, { lecturerName: "דנה כהן-לוי" }), context: pub })).toEqual({ ok: true });
    expect((await submitPublicFeedback({ data: full(token, { rating: 1 }), context: pub })).ok).toBe(false);
    const view = await adminGetFeedback({ data: { opportunityId: "opp_1" }, context: ctx });
    expect(view).toMatchObject({ rating: 5, attendees: 65, fillerName: "רונית", lecturerName: "דנה כהן-לוי", readAt: null });
    expect(view.answers).toMatchObject({ takeaway_text: "לא לוותר", improve_text: "עוד זמן לשאלות", keep_text: "" });
  });

  it("קישור לא קיים: לא נמצא", async () => {
    const { fake } = setup();
    const pub = { getBase44: () => ({ asServiceRole: fake.service }) };
    expect(await getPublicFeedback({ data: { token: "x".repeat(40) }, context: pub })).toEqual({ found: false });
    expect((await submitPublicFeedback({ data: full("x".repeat(40)), context: pub })).ok).toBe(false);
  });

  it("״דורש תשומת לב״: לא נשלח משוב → משוב חדש → אחרי קריאה נעלם", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-03-15T10:00:00Z"));
    try {
      const { fake, ctx } = setup();
      expect((await adminAttention({ context: ctx })).map((i) => i.kind)).toEqual(["feedback_missing"]);
      await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "whatsapp", origin }, context: ctx });
      expect(await adminAttention({ context: ctx })).toEqual([]);
      const f = fake.rows("LectureFeedback")[0];
      await submitPublicFeedback({ data: full(f.token, { rating: 4, answers: { takeaway_text: "טוב מאוד", improve_text: "-" } }), context: { getBase44: () => ({ asServiceRole: fake.service }) } });
      const [item] = await adminAttention({ context: ctx });
      expect(item).toMatchObject({ kind: "feedback_new", note: "טוב מאוד" });
      expect(item.text).toContain("★★★★☆");
      await adminMarkFeedbackRead({ data: { id: f.id }, context: ctx });
      expect(await adminAttention({ context: ctx })).toEqual([]);
    } finally { vi.useRealTimers(); }
  });

  it("רק מנהלים שולחים ורואים", async () => {
    const { fake } = setup();
    const user = fake.contextFor({ id: "u", role: "user" });
    await expect(adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "email", origin }, context: user })).rejects.toThrow();
    await expect(adminGetFeedback({ data: { opportunityId: "opp_1" }, context: user })).rejects.toThrow();
  });

  it("שדות החובה כמו בטופס של מאנדי: בלי מספר נוכחים או «במה ניתן לשפר» — לא נשמר", async () => {
    const { fake, ctx } = setup();
    await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "whatsapp", origin }, context: ctx });
    const { token } = fake.rows("LectureFeedback")[0];
    const pub = { getBase44: () => ({ asServiceRole: fake.service }) };
    const res = await submitPublicFeedback({ data: full(token, { orgName: " ", answers: { takeaway_text: "x" } }), context: pub });
    expect(res.ok).toBe(false);
    expect(Object.keys(res.errors).sort()).toEqual(["improve_text", "orgName"]);
    expect(fake.rows("LectureFeedback")[0].submitted_at).toBeFalsy();
  });

  it("העלאת תמונה: קובץ פרטי, רק תמונה או סרטון, וניר מקבל קישור זמני", async () => {
    const { fake, ctx } = setup();
    const UploadPrivateFile = vi.fn(async () => ({ file_uri: "private/abc.jpg" }));
    const CreateFileSignedUrl = vi.fn(async () => ({ signed_url: "https://files.example/abc.jpg?sig=1" }));
    Object.assign(fake.service.integrations.Core, { UploadPrivateFile, CreateFileSignedUrl });
    await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "whatsapp", origin }, context: ctx });
    const { token } = fake.rows("LectureFeedback")[0];
    const pub = { getBase44: () => ({ asServiceRole: fake.service }) };
    const form = (file) => { const fd = new FormData(); fd.append("token", token); fd.append("file", file); return fd; };
    const pdf = await uploadPublicFeedbackMedia({ data: form(new File(["x"], "a.pdf", { type: "application/pdf" })), context: pub });
    expect(pdf.ok).toBe(false);
    const img = await uploadPublicFeedbackMedia({ data: form(new File(["x"], "stage.jpg", { type: "image/jpeg" })), context: pub });
    expect(img).toEqual({ ok: true, file: { name: "stage.jpg", type: "image/jpeg" } });
    expect(fake.rows("LectureFeedback")[0].media).toEqual([{ uri: "private/abc.jpg", name: "stage.jpg", type: "image/jpeg" }]);
    const view = await adminGetFeedback({ data: { opportunityId: "opp_1" }, context: ctx });
    expect(view.media).toEqual([{ name: "stage.jpg", type: "image/jpeg", url: "https://files.example/abc.jpg?sig=1" }]);
    expect(JSON.stringify(await getPublicFeedback({ data: { token }, context: pub }))).not.toContain("private/abc.jpg");
  });

  it("אם השדות החדשים לא נשמרים בטבלה: התשובות נשמרות בעותק בשדה ההערה; ואם גם זה לא — הלקוח מתבקש לנסות שוב ולא מסומן שהתקבל", async () => {
    const { fake, ctx } = setup();
    await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "whatsapp", origin }, context: ctx });
    const { token, id } = fake.rows("LectureFeedback")[0];
    const pub = { getBase44: () => ({ asServiceRole: fake.service }) };
    const NEW = ["filler_name", "attendees_count", "recommend_text", "takeaway_text", "hear_more_text", "keep_text", "improve_text", "media"];
    // טבלה ישנה: שדות שלא קיימים בה נזרקים בשקט.
    const oldTable = (svc, dropped) => {
      const real = svc.entities;
      svc.entities = new Proxy({}, { get: (_, n) => {
        const e = real[n];
        return n === "LectureFeedback" ? { ...e, update: (rid, patch) => e.update(rid, Object.fromEntries(Object.entries(patch).filter(([k]) => !dropped.includes(k)))) } : e;
      } });
    };
    oldTable(fake.service, NEW);
    expect(await submitPublicFeedback({ data: full(token), context: pub })).toEqual({ ok: true });
    const row = fake.row("LectureFeedback", id);
    expect(row.attendees_count).toBeUndefined();
    expect(row.comment).toContain("נכחו: 65");
    expect(row.comment).toContain("במה לדעתכם ניתן לשפר בהרצאה?\nעוד זמן לשאלות");
    const view = await adminGetFeedback({ data: { opportunityId: "opp_1" }, context: ctx });
    // ניר רואה כל תשובה מתחת לשאלה שלה, בלי בלוק כפול.
    expect(view).toMatchObject({ attendees: 65, fillerName: "רונית", comment: "" });
    expect(view.answers).toMatchObject({ takeaway_text: "לא לוותר", improve_text: "עוד זמן לשאלות", keep_text: "" });

    // ואם גם ההערה לא נשמרת — לא ״תודה״, והמשוב לא מסומן כהתקבל.
    const fake2 = setup();
    await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "whatsapp", origin }, context: fake2.ctx });
    const r2 = fake2.fake.rows("LectureFeedback")[0];
    oldTable(fake2.fake.service, [...NEW, "comment"]);
    const res = await submitPublicFeedback({ data: full(r2.token), context: { getBase44: () => ({ asServiceRole: fake2.fake.service }) } });
    expect(res.ok).toBe(false);
    expect(fake2.fake.row("LectureFeedback", r2.id).submitted_at).toBeFalsy();
  });

  it("הלוח יודע את מצב המשוב: לא נשלח → נשלח → חדש (לא נקרא) → נקרא", async () => {
    const { fake, ctx } = setup();
    const state = async () => (await listOpportunityViews(fake.service)).find((o) => o.id === "opp_1").feedback;
    expect((await state()).state).toBe("none");
    await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "whatsapp", origin }, context: ctx });
    expect(await state()).toMatchObject({ state: "sent", channel: "whatsapp" });
    const f = fake.rows("LectureFeedback")[0];
    await submitPublicFeedback({ data: full(f.token, { rating: 4 }), context: { getBase44: () => ({ asServiceRole: fake.service }) } });
    expect(await state()).toMatchObject({ state: "received", rating: 4 });
    await adminMarkFeedbackRead({ data: { id: f.id }, context: ctx });
    expect((await state()).state).toBe("read");
  });

  it("העתקת קישור: נוצר קישור אישי בלי מייל ובלי טלפון, ונרשם בתיעוד", async () => {
    const { fake, SendEmail, ctx } = setup();
    const res = await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "link", origin }, context: ctx });
    expect(res.ok).toBe(true);
    const [row] = fake.rows("LectureFeedback");
    expect(res.link).toBe(`${origin}/feedback/${row.token}`);
    expect(row.send_channel).toBeUndefined();
    expect(row.sent_at).toBeTruthy();
    expect(SendEmail).not.toHaveBeenCalled();
    expect(fake.rows("CustomerActivity")[0]).toMatchObject({ activity_type: "internal_note" });
  });

  it("מייל שנחסם ב-Base44: הודעה ברורה שמפנה לוואטסאפ או לקישור", async () => {
    const { fake, ctx } = setup();
    fake.service.integrations.Core.SendEmail = vi.fn(async () => { throw new Error("Domain not verified"); });
    const res = await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "email", origin }, context: ctx });
    expect(res.ok).toBe(false);
    expect(res.errors._form).toContain("בוואטסאפ או להעתיק את הקישור");
  });

  it("פירוק העותק שבהערה: תשובה עם שורה ריקה נשארת שלמה", () => {
    const c = "נכחו: 80\n\nמילא/ה: רונית\n\nמה לקחת מההרצאה?\nגבורה\n\nוגם אומץ\n\nבמה לדעתכם ניתן לשפר בהרצאה?\nכלום";
    expect(answersFromComment(c)).toEqual({ attendees: 80, fillerName: "רונית", answers: { takeaway_text: "גבורה\n\nוגם אומץ", improve_text: "כלום" } });
  });

  it("טבלה ישנה בלי השדה media: ההפניות לתמונות נשמרות בהערה, נבדקות לפני ״תודה״, וניר רואה אותן", async () => {
    const { fake, ctx } = setup();
    Object.assign(fake.service.integrations.Core, {
      UploadPrivateFile: vi.fn(async ({ file }) => ({ file_uri: `private/${file.name}` })),
      CreateFileSignedUrl: vi.fn(async ({ file_uri }) => ({ signed_url: `https://files.example/${file_uri}` })),
    });
    await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "whatsapp", origin }, context: ctx });
    const { token, id } = fake.rows("LectureFeedback")[0];
    const real = fake.service.entities;
    const NEW = ["filler_name", "attendees_count", "recommend_text", "takeaway_text", "hear_more_text", "keep_text", "improve_text", "media"];
    fake.service.entities = new Proxy({}, { get: (_, n) => {
      const e = real[n];
      return n === "LectureFeedback" ? { ...e, update: (rid, patch) => e.update(rid, Object.fromEntries(Object.entries(patch).filter(([k]) => !NEW.includes(k)))) } : e;
    } });
    const pub = { getBase44: () => ({ asServiceRole: fake.service }) };
    const form = (name) => { const fd = new FormData(); fd.append("token", token); fd.append("file", new File(["x"], name, { type: "image/jpeg" })); return fd; };
    expect((await uploadPublicFeedbackMedia({ data: form("a.jpg"), context: pub })).ok).toBe(true);
    expect((await uploadPublicFeedbackMedia({ data: form("b.jpg"), context: pub })).ok).toBe(true);
    expect(fake.row("LectureFeedback", id).media).toBeUndefined();
    expect(await submitPublicFeedback({ data: full(token), context: pub })).toEqual({ ok: true });
    const row = fake.row("LectureFeedback", id);
    expect(row.comment).toContain("קבצים:\nprivate/a.jpg | image/jpeg | a.jpg\nprivate/b.jpg | image/jpeg | b.jpg");
    const view = await adminGetFeedback({ data: { opportunityId: "opp_1" }, context: ctx });
    expect(view.media.map((m) => m.name)).toEqual(["a.jpg", "b.jpg"]);
    expect(view.answers.improve_text).toBe("עוד זמן לשאלות");
  });
});
