// מחיר כשדה חובה בשיבוץ, עם עקיפה מפורשת של ניר (״המחיר יושלם בהמשך״) וסימון ״חסר מחיר״ אחרי השיבוץ.
import { describe, it, expect } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { adminAssignLecturer } from "@/lib/assignment-fns";
import { assignGate, priceMissing } from "@/lib/assign-gate";
import { cardAlert } from "@/lib/board-cards";

const noPrice = () => inquiryScenario({
  opportunity: { ...awaitingAssignment, quoted_amount: null, currency: null },
  checks: [sentCheck("chk_a", "lec_a", "available")],
});
const assign = (fake, data = {}) =>
  adminAssignLecturer({ data: { opportunityId: "opp_1", lecturerId: "lec_a", clientApproved: true, ...data }, context: fake.contextFor(ADMIN) });

describe("price is required at assignment, with an explicit override for Nir", () => {
  it("blocks assignment without a price, and the message names all three ways forward", async () => {
    const fake = noPrice();
    const res = await assign(fake);
    expect(res.ok).toBe(false);
    expect(res.errors.quoted_amount).toContain("יושלם בהמשך");
    expect(fake.row("Opportunity", "opp_1").assigned_lecturer_id).toBeUndefined();
  });

  it("assigns when Nir explicitly chooses to complete the price later, without marking it as free", async () => {
    const fake = noPrice();
    const res = await assign(fake, { priceLater: true });
    expect(res.ok).toBe(true);
    const opp = fake.row("Opportunity", "opp_1");
    expect(opp.assigned_lecturer_id).toBe("lec_a");
    expect(opp.quoted_amount ?? null).toBeNull();
    expect(opp.no_client_charge).not.toBe(true);
  });

  it("the gate itself: price, no-charge, volunteer and override all pass; nothing else does", () => {
    const base = { participants: 1, estimated_attendees: 80, audience_description: "צוות" };
    expect(assignGate({ ...base, quoted_amount: null }, { clientApproved: true })).toHaveProperty("quoted_amount");
    expect(assignGate({ ...base, quoted_amount: 3000 }, { clientApproved: true })).toBeNull();
    expect(assignGate({ ...base, quoted_amount: null }, { noCharge: true, clientApproved: true })).toBeNull();
    expect(assignGate({ ...base, quoted_amount: null, is_volunteer: true }, { clientApproved: true })).toBeNull();
    expect(assignGate({ ...base, quoted_amount: null }, { priceLater: true, clientApproved: true })).toBeNull();
    // העקיפה היא רק על המחיר — אישור הלקוח עדיין נדרש.
    expect(assignGate({ ...base, quoted_amount: null }, { priceLater: true })).toEqual({ _form: "יש לאשר שהלקוח אישר את הפרטים המוצגים" });
  });
});

describe("a planned lecture with no price is flagged until the price is entered", () => {
  const planned = (over) => ({ status: "אושרה", boardState: "open", date: "2099-01-01", answers: {}, ...over });

  it("priceMissing: only when there is no price, no no-charge mark and it is not volunteer", () => {
    expect(priceMissing({ fee: null })).toBe(true);
    expect(priceMissing({ fee: 3000 })).toBe(false);
    expect(priceMissing({ fee: null, noClientCharge: true })).toBe(false);
    expect(priceMissing({ fee: null, isVolunteer: true })).toBe(false);
  });

  it("the board card shows a ״missing price״ reminder", () => {
    expect(cardAlert(planned({ fee: null }))).toEqual({ text: "חסר מחיר ללקוח · להשלמה", tone: "action" });
    expect(cardAlert(planned({ fee: 2500 }))).toBeNull();
    expect(cardAlert(planned({ fee: null, noClientCharge: true }))).toBeNull();
  });
});
