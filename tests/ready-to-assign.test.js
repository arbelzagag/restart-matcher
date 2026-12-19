// מעבר ל״ממתינה לשיבוץ״ ברגע שמרצה אחד לפחות אישר זמינות — בלי לחייב שיבוץ מיידי.
import { describe, it, expect } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { saveRecord } from "@/lib/schema/writer.server";
import { adminInquiryStage } from "@/lib/inquiry-fns";
import { stageOf } from "@/lib/views.server";
import { nextStepOf } from "@/lib/inquiry";
import { cardAlert } from "@/lib/board-cards";

const stage = (fake) => stageOf(fake.row("Opportunity", "opp_1"));
const answer = (fake, id, status, lecturerId = "lec_a") =>
  saveRecord({ service: fake.service, entity: "AvailabilityCheck", id, data: { availability_request_status: status }, actor: { lecturerId } });
const inReview = { sales_status: "in_review", call_completed_at: "2026-10-31T07:00:00.000Z" };

describe("one available lecturer is enough to wait for assignment", () => {
  it("stage 3: the first ״available״ moves the inquiry to waiting for assignment, nothing is assigned", async () => {
    const fake = inquiryScenario({ opportunity: { ...awaitingAssignment, operational_status: "coordinating" }, checks: [sentCheck("chk_a", "lec_a"), sentCheck("chk_b", "lec_b")] });
    await answer(fake, "chk_a", "available");
    expect(stage(fake)).toBe("מרצה נבחר");
    expect(fake.row("Opportunity", "opp_1").assigned_lecturer_id).toBeUndefined();
    // מרצה שני עוד יכול לענות — הבקשה שלו נשארת פתוחה.
    expect(fake.row("AvailabilityCheck", "chk_b").availability_request_status).toBe("pending");
  });

  it("goes back to waiting for answers if the only available lecturer changes their answer", async () => {
    const fake = inquiryScenario({ opportunity: { ...awaitingAssignment, operational_status: "coordinating" }, checks: [sentCheck("chk_a", "lec_a"), sentCheck("chk_b", "lec_b")] });
    await answer(fake, "chk_a", "available");
    await answer(fake, "chk_a", "unavailable");
    expect(stage(fake)).toBe("ממתין לתשובות");
  });

  it("stage 2 with all details complete: an ״available״ approves the booking and moves straight to waiting for assignment", async () => {
    const fake = inquiryScenario({ opportunity: inReview, checks: [sentCheck("chk_a", "lec_a")] });
    await answer(fake, "chk_a", "available");
    const opp = fake.row("Opportunity", "opp_1");
    expect(opp).toMatchObject({ sales_status: "approved", operational_status: "availability_received" });
    expect(opp.approved_at).toBeTruthy();
    expect(stage(fake)).toBe("מרצה נבחר");
  });

  it("stage 2 with open details: stays in review (no booking is approved behind Nir's back)", async () => {
    const fake = inquiryScenario({ opportunity: { ...inReview, quoted_amount: null, confirmed_fields: [] }, checks: [sentCheck("chk_a", "lec_a")] });
    await answer(fake, "chk_a", "available");
    expect(fake.row("Opportunity", "opp_1").sales_status).toBe("in_review");
    expect(stage(fake)).toBe("פרטים אושרו");
  });

  it("stage 2 before the call was marked: stays in review", async () => {
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review" }, checks: [sentCheck("chk_a", "lec_a")] });
    await answer(fake, "chk_a", "available");
    expect(fake.row("Opportunity", "opp_1").sales_status).toBe("in_review");
  });

  it("״advance״ from stage 2 skips straight to waiting for assignment when someone already answered available", async () => {
    const fake = inquiryScenario({ opportunity: inReview, checks: [sentCheck("chk_a", "lec_a", "available"), sentCheck("chk_b", "lec_b")] });
    const res = await adminInquiryStage({ data: { id: "opp_1", action: "set", stage: 3 }, context: fake.contextFor(ADMIN) });
    expect(res).toEqual({ ok: true, stage: 4 });
    expect(stage(fake)).toBe("מרצה נבחר");
  });

  it("״advance״ without any available answer still lands in waiting for answers", async () => {
    const fake = inquiryScenario({ opportunity: inReview, checks: [sentCheck("chk_a", "lec_a")] });
    const res = await adminInquiryStage({ data: { id: "opp_1", action: "set", stage: 3 }, context: fake.contextFor(ADMIN) });
    expect(res).toEqual({ ok: true, stage: 3 });
  });
});

describe("what Nir sees", () => {
  it("the next-step button in stage 2 names the right destination", () => {
    const base = { isNew: false, stageNum: 2, complete: true, sentCount: 2, selectedCount: 0 };
    expect(nextStepOf({ ...base, availableCount: 1 }).label).toBe("העברה לממתינה לשיבוץ");
    expect(nextStepOf({ ...base, availableCount: 0 }).label).toBe("העברה לממתינה לתשובות");
  });

  it("a stage 2 board card says a lecturer is available and what is left", () => {
    const card = { status: "פרטים אושרו", answers: { approved: 1 }, confirmedFields: [], intakeRequired: [], fee: null };
    expect(cardAlert(card).text).toBe("מרצה אחד אישר זמינות · להשלים פרטים ולעבור לשיבוץ");
  });
});
