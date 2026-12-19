// טופס משוב: ניר שולח קישור אחרי שההרצאה התקיימה, הלקוח מדרג, וניר רואה את התשובה.
import { describe, it, expect, vi } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, awaitingAssignment } from "./support/scenario.js";
import { adminSendFeedbackRequest, adminGetFeedback, adminMarkFeedbackRead, getPublicFeedback, submitPublicFeedback } from "@/lib/feedback-fns";
import { adminAttention } from "@/lib/activity-log-fns";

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

    expect(await submitPublicFeedback({ data: { token, rating: 5, comment: "מעולה" }, context: pub })).toEqual({ ok: true });
    expect((await submitPublicFeedback({ data: { token, rating: 1 }, context: pub })).ok).toBe(false);
    const view = await adminGetFeedback({ data: { opportunityId: "opp_1" }, context: ctx });
    expect(view).toMatchObject({ rating: 5, comment: "מעולה", readAt: null });
  });

  it("קישור לא קיים: לא נמצא", async () => {
    const { fake } = setup();
    const pub = { getBase44: () => ({ asServiceRole: fake.service }) };
    expect(await getPublicFeedback({ data: { token: "x".repeat(40) }, context: pub })).toEqual({ found: false });
    expect((await submitPublicFeedback({ data: { token: "x".repeat(40), rating: 4 }, context: pub })).ok).toBe(false);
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
      await submitPublicFeedback({ data: { token: f.token, rating: 4, comment: "טוב מאוד" }, context: { getBase44: () => ({ asServiceRole: fake.service }) } });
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
});
