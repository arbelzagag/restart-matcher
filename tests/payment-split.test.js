// מפתח התשלומים: חלוקת המחיר בין המרצה לעמותה, ושינוי ידני להזדמנות אחת בשיבוץ.
import { describe, it, expect } from "vitest";
import { ADMIN, STAFF } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { adminAssignLecturer, lecturerFeeFor } from "@/lib/assignment-fns";
import { SPLIT_TIERS, defaultLecturerFee, splitOf, tierFor, tierText, lecturerFeeError, tiersError, tiersFromStored, tiersToStored } from "@/lib/payment-split";
import { getSettings, getPaymentKey, savePaymentKey, saveMessageTemplate } from "@/lib/settings-fns";
import { fillLines } from "@/lib/message-templates";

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

describe("editing the fixed key", () => {
  it("accepts a valid key and rejects broken ones", () => {
    expect(tiersError(SPLIT_TIERS)).toBe("");
    expect(tiersError([])).toBe("צריך לפחות מדרגה אחת");
    expect(tiersError([{ upTo: 1000, lecturerPct: 80 }, { upTo: 500, lecturerPct: 50 }, { upTo: Infinity, lecturerPct: 40 }]))
      .toBe("מדרגה 2: הגבול צריך להיות גבוה מהמדרגה הקודמת");
    expect(tiersError([{ upTo: 1000, lecturerPct: 120 }, { upTo: Infinity, lecturerPct: 50 }]))
      .toBe("מדרגה 1: האחוז למרצה צריך להיות מספר שלם בין 0 ל-100");
    expect(tiersError([{ upTo: 0, lecturerPct: 80 }, { upTo: Infinity, lecturerPct: 50 }]))
      .toBe("מדרגה 1: הגבול העליון צריך להיות מספר שלם וחיובי");
  });

  it("round-trips through storage, and falls back to the default when the stored key is broken", () => {
    const tiers = [{ upTo: 1000, lecturerPct: 90 }, { upTo: Infinity, lecturerPct: 60 }];
    expect(tiersToStored(tiers)).toEqual([{ up_to: 1000, lecturer_pct: 90 }, { up_to: null, lecturer_pct: 60 }]);
    expect(tiersFromStored(tiersToStored(tiers))).toEqual(tiers);
    expect(tiersFromStored(null)).toBe(SPLIT_TIERS);
    expect(tiersFromStored([{ up_to: 10, lecturer_pct: 500 }, { up_to: null, lecturer_pct: 1 }])).toBe(SPLIT_TIERS);
  });

  it("computes with a custom key", () => {
    const tiers = [{ upTo: 1000, lecturerPct: 90 }, { upTo: Infinity, lecturerPct: 60 }];
    expect(defaultLecturerFee(1000, tiers)).toBe(900);
    expect(defaultLecturerFee(2000, tiers)).toBe(1200);
    expect(tierText(tierFor(2000, tiers), tiers)).toBe("מעל 1,000 ₪: 60% למרצה, 40% לעמותה");
  });
});

describe("settings (server)", () => {
  const fake = () => inquiryScenario({ opportunity: { ...awaitingAssignment, quoted_amount: 2000 }, checks: [sentCheck("chk_a", "lec_a", "available")] });

  it("returns the defaults before anything was saved", async () => {
    const s = await getSettings({ context: fake().contextFor(ADMIN) });
    expect(s.tiers).toEqual([{ upTo: 500, lecturerPct: 100 }, { upTo: 3000, lecturerPct: 75 }, { upTo: null, lecturerPct: 50 }]);
    expect(s.templates.client_confirmation_email.body).toContain("מחיר: {{מחיר}}");
  });

  it("only admins may read or change settings", async () => {
    await expect(getSettings({ context: fake().contextFor(STAFF) })).rejects.toThrow();
    await expect(savePaymentKey({ data: { tiers: [{ upTo: null, lecturerPct: 50 }] }, context: fake().contextFor(STAFF) })).rejects.toThrow();
  });

  it("refuses a broken key", async () => {
    const res = await savePaymentKey({ data: { tiers: [{ upTo: 1000, lecturerPct: 101 }, { upTo: null, lecturerPct: 50 }] }, context: fake().contextFor(ADMIN) });
    expect(res.ok).toBe(false);
  });

  it("a saved key is used for the next assignment", async () => {
    const f = fake();
    const ctx = f.contextFor(ADMIN);
    expect((await savePaymentKey({ data: { tiers: [{ upTo: 1000, lecturerPct: 90 }, { upTo: null, lecturerPct: 60 }] }, context: ctx })).ok).toBe(true);
    expect((await getPaymentKey({ context: ctx }))).toEqual([{ upTo: 1000, lecturerPct: 90 }, { upTo: null, lecturerPct: 60 }]);
    const res = await adminAssignLecturer({ data: { opportunityId: "opp_1", lecturerId: "lec_a", clientApproved: true }, context: ctx });
    expect(res.ok).toBe(true);
    expect(f.row("Opportunity", "opp_1").lecturer_fee).toBe(1200);
  });

  it("saved message templates are used after the assignment", async () => {
    const f = fake();
    const ctx = f.contextFor(ADMIN);
    await saveMessageTemplate({ data: { key: "client_confirmation_email", subject: "שובץ! {{תאריך}}", body: "היי {{שם_איש_קשר}}\nהמרצה שלכם: {{מרצה}}\nעלות: {{מחיר}}" }, context: ctx });
    await saveMessageTemplate({ data: { key: "assignment_whatsapp", body: "שלום {{שם_מרצה}}, תגמול: {{שכר}}" }, context: ctx });
    const res = await adminAssignLecturer({ data: { opportunityId: "opp_1", lecturerId: "lec_a", clientApproved: true }, context: ctx });
    expect(res.channels.clientEmail.body).toBe("היי רונית ישראלי\nהמרצה שלכם: דנה כהן\nעלות: ₪2,000");
    expect(res.channels.whatsappTemplate).toBe("שלום {{שם_מרצה}}, תגמול: {{שכר}}");
    // שמירה שנייה מעדכנת את אותה תבנית ולא יוצרת עוד אחת.
    await saveMessageTemplate({ data: { key: "assignment_whatsapp", body: "נוסח אחר" }, context: ctx });
    expect(f.rows("MessageTemplate").filter((t) => t.key === "assignment_whatsapp")).toHaveLength(1);
  });

  it("an email template needs a subject", async () => {
    const res = await saveMessageTemplate({ data: { key: "client_confirmation_email", subject: "", body: "x" }, context: fake().contextFor(ADMIN) });
    expect(res).toEqual({ ok: false, errors: { subject: "צריך נושא למייל" } });
  });
});

describe("filling a template", () => {
  it("drops a labelled line whose values are empty, and keeps the rest", () => {
    const tpl = "שלום {{שם}},\nמיקום: {{מיקום}}\nמועד: {{תאריך}} בשעה {{שעה}}\nתודה";
    expect(fillLines(tpl, { "שם": "רונית", "מיקום": "", "תאריך": "24/12", "שעה": "" })).toBe("שלום רונית,\nמועד: 24/12\nתודה");
    expect(fillLines(tpl, { "שם": "", "מיקום": "חיפה", "תאריך": "", "שעה": "" })).toBe("שלום,\nמיקום: חיפה\nתודה");
  });
  it("cleans a dangling separator in a subject", () => {
    expect(fillLines("ההרצאה שובצה · {{תאריך}}", { "תאריך": "" })).toBe("ההרצאה שובצה");
  });
});

describe("changes are saved", () => {
  const ready = () => inquiryScenario({
    opportunity: { ...awaitingAssignment, quoted_amount: 1000 },
    checks: [sentCheck("chk_a", "lec_a", "available")],
  });
  const assign = (fake, data = {}) =>
    adminAssignLecturer({ data: { opportunityId: "opp_1", lecturerId: "lec_a", clientApproved: true, ...data }, context: fake.contextFor(ADMIN) });

  it("changing the fee for a lecturer who is already assigned saves the new fee", async () => {
    const fake = ready();
    await assign(fake);
    expect(fake.row("Opportunity", "opp_1").lecturer_fee).toBe(750);
    expect((await assign(fake, { lecturerFee: 900 })).ok).toBe(true);
    expect(fake.row("Opportunity", "opp_1").lecturer_fee).toBe(900);
    const over = await assign(fake, { lecturerFee: 5000 });
    expect(over.ok).toBe(false);
    expect(fake.row("Opportunity", "opp_1").lecturer_fee).toBe(900);
  });

  it("a failed write is reported with the reason, not as saved", async () => {
    const fake = ready();
    const ctx = fake.contextFor(ADMIN);
    fake.failOn("MessageTemplate", "create", new Error("Entity schema not found"));
    const res = await saveMessageTemplate({ data: { key: "assignment_whatsapp", body: "x" }, context: ctx });
    expect(res).toEqual({ ok: false, errors: { _form: "השמירה נכשלה: Entity schema not found" } });
    fake.failOn("AppSetting", "filter", new Error("Entity AppSetting not found"));
    const key = await savePaymentKey({ data: { tiers: [{ upTo: null, lecturerPct: 50 }] }, context: ctx });
    expect(key).toEqual({ ok: false, errors: { _form: "השמירה נכשלה: Entity AppSetting not found" } });
  });
});
