// מחיר כשדה חובה בשיבוץ — בלי עקיפה. בקשות זמינות עדיין יכולות לצאת בלי מחיר; השיבוץ והמעבר לשלב הבא חסומים.
import { describe, it, expect } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { adminAssignLecturer } from "@/lib/assignment-fns";
import { adminInquiryStage } from "@/lib/inquiry-fns";
import { assignGate, hasPriceDecision } from "@/lib/assign-gate";
import { cardAlert } from "@/lib/board-cards";

const noPrice = () => inquiryScenario({
  opportunity: { ...awaitingAssignment, quoted_amount: null, currency: null },
  checks: [sentCheck("chk_a", "lec_a", "available")],
});
const assign = (fake, data = {}) =>
  adminAssignLecturer({ data: { opportunityId: "opp_1", lecturerId: "lec_a", clientApproved: true, ...data }, context: fake.contextFor(ADMIN) });

describe("no price, no assignment", () => {
  it("blocks assignment without a price, with a clear message", async () => {
    const fake = noPrice();
    const res = await assign(fake);
    expect(res).toMatchObject({ ok: false, errors: { quoted_amount: expect.stringContaining("לפני שיבוץ סופי יש להזין מחיר") } });
    expect(fake.row("Opportunity", "opp_1").assigned_lecturer_id).toBeUndefined();
  });

  it("there is no bypass: an unknown ״price later״ flag is ignored and still blocks", async () => {
    const fake = noPrice();
    const res = await assign(fake, { priceLater: true });
    expect(res.ok).toBe(false);
    expect(fake.row("Opportunity", "opp_1").operational_status).toBe("availability_received");
  });

  it("the next stage cannot be reached by moving stages directly either", async () => {
    const fake = noPrice();
    const res = await adminInquiryStage({ data: { id: "opp_1", action: "set", stage: 5 }, context: fake.contextFor(ADMIN) });
    expect(res.ok).toBe(false);
    expect(fake.row("Opportunity", "opp_1").operational_status).toBe("availability_received");
  });

  it("assigns once a price is entered", async () => {
    const fake = noPrice();
    fake.service.entities.Opportunity.update("opp_1", { quoted_amount: 2500, currency: "ILS" });
    expect((await assign(fake)).ok).toBe(true);
  });

  it("an explicit ״no charge to client״ is a price decision and allows assignment", async () => {
    const fake = noPrice();
    expect((await assign(fake, { noCharge: true })).ok).toBe(true);
    expect(fake.row("Opportunity", "opp_1").no_client_charge).toBe(true);
  });

  it("the gate: price, no-charge and volunteer pass; nothing else", () => {
    const base = { estimated_attendees: 80, audience_description: "צוות" };
    expect(assignGate({ ...base, quoted_amount: null }, { clientApproved: true })).toHaveProperty("quoted_amount");
    expect(assignGate({ ...base, quoted_amount: null }, { priceLater: true, clientApproved: true })).toHaveProperty("quoted_amount");
    expect(assignGate({ ...base, quoted_amount: 3000 }, { clientApproved: true })).toBeNull();
    expect(assignGate({ ...base, quoted_amount: null }, { noCharge: true, clientApproved: true })).toBeNull();
    expect(assignGate({ ...base, quoted_amount: null, is_volunteer: true }, { clientApproved: true })).toBeNull();
  });
});

describe("what Nir sees in waiting for assignment", () => {
  const waiting = (over) => ({ status: "מרצה נבחר", boardState: "open", date: "2099-01-01", answers: { approved: 1 }, ...over });

  it("hasPriceDecision", () => {
    expect(hasPriceDecision({ fee: null })).toBe(false);
    expect(hasPriceDecision({ fee: 3000 })).toBe(true);
    expect(hasPriceDecision({ fee: null, noClientCharge: true })).toBe(true);
    expect(hasPriceDecision({ fee: null, isVolunteer: true })).toBe(true);
  });

  it("the board card says ״missing price to assign״ instead of ״ready to assign״", () => {
    expect(cardAlert(waiting({ fee: null }))).toEqual({ text: "מרצה זמין · חסר מחיר כדי לשבץ", tone: "action" });
    expect(cardAlert(waiting({ fee: 2500 }))).toEqual({ text: "ניתן לשבץ", tone: "ready" });
  });
});
