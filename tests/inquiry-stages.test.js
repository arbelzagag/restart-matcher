// מעבר פנייה בין שלבים בלוח (adminInquiryStage): השלבים 1–6 והחסימות שלהם.
import { describe, it, expect } from "vitest";
import { ADMIN, STAFF, createFakeBase44 } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { adminInquiryStage } from "@/lib/inquiry-fns";
import { stageOf } from "@/lib/views.server";
import { stageByStatus } from "@/lib/stages";

const move = (fake, data, user = ADMIN) => adminInquiryStage({ data: { id: "opp_1", ...data }, context: fake.contextFor(user) });
const stageNum = (fake) => stageByStatus(stageOf(fake.row("Opportunity", "opp_1"))).num;

describe("moving an inquiry between stages", () => {
  it("starts a new inquiry in stage 1", () => {
    expect(stageNum(inquiryScenario())).toBe(1);
  });

  it("only admins may move inquiries", async () => {
    await expect(move(inquiryScenario(), { action: "call_done" }, STAFF)).rejects.toMatchObject({ status: 403 });
    await expect(move(inquiryScenario(), { action: "call_done" }, null)).rejects.toMatchObject({ status: 401 });
  });

  it("does not open stage 2 before the call with the client is marked", async () => {
    const fake = inquiryScenario();
    const res = await move(fake, { action: "set", stage: 2 });
    expect(res).toEqual({ ok: false, errors: { _form: "המעבר לבירור וסגירת פרטים נפתח אחרי סימון «השיחה התקיימה»" } });
    expect(stageNum(fake)).toBe(1);
  });

  it("call done → stage 2 when no availability request was sent yet", async () => {
    const fake = inquiryScenario();
    const res = await move(fake, { action: "call_done" });
    expect(res).toEqual({ ok: true, stage: 2 });
    const opp = fake.row("Opportunity", "opp_1");
    expect(opp.sales_status).toBe("in_review");
    expect(opp.call_completed_at).toBeTruthy();
    expect(stageNum(fake)).toBe(2);
  });

  it("call done → straight to stage 3 when details are complete and requests were sent", async () => {
    const fake = inquiryScenario({ checks: [sentCheck("chk_a", "lec_a")] });
    const res = await move(fake, { action: "call_done" });
    expect(res).toEqual({ ok: true, stage: 3 });
    const opp = fake.row("Opportunity", "opp_1");
    expect(opp).toMatchObject({ sales_status: "approved", operational_status: "coordinating" });
    expect(opp.approved_at).toBeTruthy();
    // אישור ההזמנה מפעיל לקוח שהיה ״בהקמה״.
    expect(fake.row("Account", "acc_1").account_status).toBe("active");
  });

  it("blocks stage 3 until availability requests were sent", async () => {
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review", call_completed_at: "2026-10-31T07:00:00.000Z" } });
    const res = await move(fake, { action: "set", stage: 3 });
    expect(res).toEqual({ ok: false, errors: { _form: "עדיין לא נשלחו בקשות זמינות למרצים" } });
  });

  it("blocks stage 3 while booking details are incomplete", async () => {
    const fake = inquiryScenario({
      opportunity: { sales_status: "in_review", call_completed_at: "2026-10-31T07:00:00.000Z", confirmed_fields: [] },
      checks: [sentCheck("chk_a", "lec_a")],
    });
    const res = await move(fake, { action: "set", stage: 3 });
    expect(res).toEqual({ ok: false, errors: { _form: "כדי לעבור להמתנה לתשובות יש להשלים את פרטי ההזמנה" } });
  });

  it("does not let the board jump forward to assignment (stage 4+)", async () => {
    const fake = inquiryScenario({ opportunity: { ...awaitingAssignment, operational_status: "coordinating" }, checks: [sentCheck("chk_a", "lec_a")] });
    const res = await move(fake, { action: "set", stage: 5 });
    expect(res).toEqual({ ok: false, errors: { _form: "ההתקדמות לשיבוץ נעשית מאזור השיבוץ, לפי תשובות המרצים" } });
  });

  it("a planned lecture does not move back to stage 2 while a lecturer is assigned (release first)", async () => {
    const fake = inquiryScenario({
      opportunity: {
        ...awaitingAssignment,
        operational_status: "assigned",
        assigned_lecturer_id: "lec_a",
        confirmed_datetime: "2027-03-10T10:00:00",
        lecturer_payment_status: "pending",
      },
      checks: [sentCheck("chk_a", "lec_a", "available")],
    });
    expect(stageNum(fake)).toBe(5);
    // מאז ״החלפת מרצה״ (main): קודם משחררים את השיבוץ במפורש, ורק אז אפשר לחזור אחורה.
    const res = await move(fake, { action: "set", stage: 2 });
    expect(res.ok).toBe(false);
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ assigned_lecturer_id: "lec_a", operational_status: "assigned" });
  });

  describe("marking a lecture as held (stage 6)", () => {
    const planned = (date) => inquiryScenario({
      opportunity: {
        ...awaitingAssignment,
        operational_status: "assigned",
        assigned_lecturer_id: "lec_a",
        requested_date: date,
        confirmed_datetime: `${date}T10:00:00`,
        lecturer_payment_status: "pending",
      },
      checks: [sentCheck("chk_a", "lec_a", "available")],
    });

    it("requires the lecture date to have passed", async () => {
      const res = await move(planned("2099-01-01"), { action: "set", stage: 6, actual_attendees: 50 });
      expect(res.ok).toBe(false);
      expect(res.errors._form).toContain("עוד לא הגיע");
    });

    it("requires the actual number of attendees", async () => {
      const res = await move(planned("2026-01-05"), { action: "set", stage: 6 });
      expect(res).toEqual({ ok: false, errors: { actual_attendees: "יש להזין את מספר המשתתפים בפועל" } });
    });

    it("completes the lecture with attendees and a completion time", async () => {
      const fake = planned("2026-01-05");
      const res = await move(fake, { action: "set", stage: 6, actual_attendees: 72 });
      expect(res).toEqual({ ok: true, stage: 6 });
      expect(fake.row("Opportunity", "opp_1")).toMatchObject({ operational_status: "completed", actual_attendees: 72 });
      expect(fake.row("Opportunity", "opp_1").completed_at).toBeTruthy();
    });

    it("only a planned lecture can be marked as held", async () => {
      const res = await move(inquiryScenario(), { action: "set", stage: 6, actual_attendees: 10 });
      expect(res).toEqual({ ok: false, errors: { _form: "אפשר לסמן שההרצאה התקיימה רק בהזמנה מתוכננת" } });
    });
  });

  it("rejects an unknown stage number", async () => {
    await expect(move(createFakeBase44(), { action: "set", stage: 9 })).rejects.toThrow();
  });
});
