// ״לא התקיימה״: סיבת ביטול מאותה רשימה כמו ״ביטול הרצאה״, והסיכום הישן (הלקוח / המרצה / אחר) נשמר לצדה.
import { describe, it, expect } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, awaitingAssignment } from "./support/scenario.js";
import { adminMarkNotHeld, adminReopenInquiry } from "@/lib/inquiry-fns";
import { listOpportunityViews } from "@/lib/views.server";

const due = { ...awaitingAssignment, operational_status: "assigned", assigned_lecturer_id: "lec_a", confirmed_datetime: "2026-12-10T10:00:00" };
const setup = (over = {}) => {
  const fake = inquiryScenario({ opportunity: { ...due, created_date: "2026-12-06T08:00:00Z", ...over } });
  const ctx = fake.contextFor(ADMIN);
  return { fake, mark: (data) => adminMarkNotHeld({ data: { id: "opp_1", ...data }, context: ctx }), row: () => fake.row("Opportunity", "opp_1"), ctx };
};

describe("לא התקיימה — סיבת הביטול", () => {
  it("סיבה מהרשימה המלאה נשמרת, עם הסיכום ״אחר״ בשדה הישן ועם הערה", async () => {
    const t = setup();
    expect(await t.mark({ reason: "budget", note: "קיצוץ" })).toEqual({ ok: true });
    expect(t.row()).toMatchObject({ operational_status: "not_held", loss_reason: "budget", not_held_reason: "other", close_note: "קיצוץ" });
    expect((await listOpportunityViews(t.fake.service))[0]).toMatchObject({ lossReason: "budget", notHeldReason: "other" });
  });

  it("הלקוח ביטל / המרצה ביטל — גם בשדה הישן", async () => {
    const t = setup();
    await t.mark({ reason: "client_cancelled" });
    expect(t.row()).toMatchObject({ loss_reason: "client_cancelled", not_held_reason: "client_cancelled" });
  });

  it("סיבה שלא ברשימה נדחית", async () => {
    const t = setup();
    await expect(t.mark({ reason: "other" })).rejects.toThrow();
  });

  it("פתיחה מחדש מנקה את שתי הסיבות", async () => {
    const t = setup();
    await t.mark({ reason: "budget" });
    expect(await adminReopenInquiry({ data: { id: "opp_1" }, context: t.ctx })).toMatchObject({ ok: true });
    expect(t.row()).toMatchObject({ operational_status: "assigned" });
    expect(t.row().loss_reason ?? null).toBe(null);
    expect(t.row().not_held_reason ?? null).toBe(null);
  });
});

describe("מסך ״לא יצאו לפועל״ — סינון לפי סיבה", () => {
  it("הרצאה שלא התקיימה מסיבת תקציב נמצאת בסינון ״תקציב״ ובקבוצת ״הלקוח״, עם הסיבה המלאה", async () => {
    const { lecturesPage } = await import("@/lib/lectures.server");
    const t = setup();
    await t.mark({ reason: "budget" });
    const page = (over) => lecturesPage(t.fake.service, { tab: "fallen", page: 1, pageSize: 10, sort: "desc", ...over });
    const byReason = await page({ reason: "budget" });
    expect(byReason.items.map((r) => [r.id, r.reason])).toEqual([["opp_1", "תקציב"]]);
    expect((await page({ group: "client" })).items.map((r) => r.id)).toEqual(["opp_1"]);
    expect((await page({ group: "ours" })).items).toEqual([]);
  });
});
