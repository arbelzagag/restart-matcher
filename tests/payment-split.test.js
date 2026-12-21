// מפתח התשלומים: חלוקת המחיר בין המרצה לעמותה, ושינוי ידני להזדמנות אחת בשיבוץ.
import { describe, it, expect } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { adminAssignLecturer, lecturerFeeFor } from "@/lib/assignment-fns";
import { defaultLecturerFee, splitOf, tierFor, tierText, lecturerFeeError } from "@/lib/payment-split";

describe("the fixed payment key", () => {
  it.each([
    [0, 0], [300, 300], [500, 500],
    [501, 376], [1000, 750], [3000, 2250],
    [3001, 1501], [4000, 2000], [10000, 5000],
  ])("price ₪%i → lecturer ₪%i", (price, lecturer) => {
    expect(defaultLecturerFee(price)).toBe(lecturer);
  });

  it("has no split without a valid price", () => {
    expect(defaultLecturerFee("")).toBeNull();
    expect(defaultLecturerFee(null)).toBeNull();
    expect(defaultLecturerFee(-5)).toBeNull();
    expect(splitOf("", null)).toBeNull();
  });

  it("splits the price between the lecturer and the association", () => {
    expect(splitOf(1000, null)).toMatchObject({ price: 1000, lecturer: 750, association: 250, lecturerPct: 75, custom: false });
    expect(splitOf("4000", "")).toMatchObject({ lecturer: 2000, association: 2000, lecturerPct: 50, custom: false });
    expect(splitOf(400, null)).toMatchObject({ lecturer: 400, association: 0, lecturerPct: 100 });
  });

  it("uses a custom amount for this opportunity only, and marks it", () => {
    expect(splitOf(1000, "800")).toMatchObject({ lecturer: 800, association: 200, lecturerPct: 80, custom: true });
    // סכום ששווה למפתח אינו נחשב שינוי.
    expect(splitOf(1000, 750).custom).toBe(false);
  });

  it("describes each tier in plain words", () => {
    expect(tierText(tierFor(500))).toBe("עד 500 ₪: הכל למרצה");
    expect(tierText(tierFor(2000))).toBe("מ־501 עד 3,000 ₪: 75% למרצה, 25% לעמותה");
    expect(tierText(tierFor(5000))).toBe("מעל 3,000 ₪: 50% למרצה, 50% לעמותה");
  });

  it("refuses a lecturer fee above the client price or below zero", () => {
    expect(lecturerFeeError(1000, 1200)).toBe("התגמול למרצה לא יכול להיות גבוה מהמחיר ללקוח");
    expect(lecturerFeeError(1000, -1)).toBe("התגמול למרצה צריך להיות מספר חיובי");
    expect(lecturerFeeError(1000, 1000)).toBe("");
    expect(lecturerFeeError(null, 500)).toBe("");
    expect(lecturerFeeError(1000, "")).toBe("");
  });
});

describe("lecturerFeeFor (server)", () => {
  it("defaults to the key when the price is known", () => {
    expect(lecturerFeeFor({ quoted_amount: 2000 }, undefined)).toEqual({ value: 1500 });
  });
  it("keeps a custom amount", () => {
    expect(lecturerFeeFor({ quoted_amount: 2000 }, 1800)).toEqual({ value: 1800 });
  });
  it("saves nothing for a volunteer lecture", () => {
    expect(lecturerFeeFor({ quoted_amount: null, is_volunteer: true }, 300)).toEqual({});
  });
  it("leaves the fee to the availability offer when there is no price and no amount", () => {
    expect(lecturerFeeFor({ quoted_amount: null, no_client_charge: true }, null)).toEqual({});
  });
});

describe("assigning with the payment key", () => {
  const ready = (over = {}) => inquiryScenario({
    opportunity: { ...awaitingAssignment, ...over },
    checks: [sentCheck("chk_a", "lec_a", "available", { offered_fee: 1500 })],
  });
  const assign = (fake, data = {}) =>
    adminAssignLecturer({ data: { opportunityId: "opp_1", lecturerId: "lec_a", clientApproved: true, ...data }, context: fake.contextFor(ADMIN) });

  it("saves the lecturer share by the key", async () => {
    const fake = ready({ quoted_amount: 4000 });
    expect((await assign(fake)).ok).toBe(true);
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ quoted_amount: 4000, lecturer_fee: 2000 });
  });

  it("saves a custom amount for this opportunity", async () => {
    const fake = ready({ quoted_amount: 1000 });
    expect((await assign(fake, { lecturerFee: 900 })).ok).toBe(true);
    expect(fake.row("Opportunity", "opp_1").lecturer_fee).toBe(900);
  });

  it("refuses a lecturer fee above the client price, and assigns nothing", async () => {
    const fake = ready({ quoted_amount: 1000 });
    const res = await assign(fake, { lecturerFee: 1500 });
    expect(res).toEqual({ ok: false, errors: { lecturer_fee: "התגמול למרצה לא יכול להיות גבוה מהמחיר ללקוח" } });
    expect(fake.row("Opportunity", "opp_1").assigned_lecturer_id).toBeUndefined();
  });

  it("the lecturer's assignment message shows the share, not the full price", async () => {
    const fake = ready({ quoted_amount: 1000 });
    const res = await assign(fake);
    expect(res.channels.values["שכר"]).toBe("₪750");
  });
});
