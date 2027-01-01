// יומן פעילות: כל שמירה רגילה נרשמת — מי, מתי, מה השתנה. ייבוא/סנכרון אינו נרשם, וכשל ביומן לא מכשיל שמירה.
import { describe, it, expect, vi } from "vitest";
import { ADMIN, STAFF } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { saveRecord, deleteRecord } from "@/lib/schema/writer.server";
import { adminAssignLecturer } from "@/lib/assignment-fns";
import { adminListActivity } from "@/lib/activity-log-fns";
import { actorKindOf } from "@/lib/schema/activity-log.server";

const log = (fake) => fake.rows("ActivityLog");
const admin = { userId: ADMIN.id, isAdmin: true };

describe("activity log", () => {
  it("records a field change by an admin, with before → after", async () => {
    const fake = inquiryScenario();
    await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: 4500 }, actor: admin });
    const [row] = log(fake);
    expect(row).toMatchObject({ entity: "Opportunity", record_id: "opp_1", opportunity_id: "opp_1", action: "update", actor_kind: "admin", actor_id: ADMIN.id });
    expect(row.summary).toContain("מחיר ללקוח");
    expect(row.changes).toEqual(["מחיר ללקוח: \u20683000\u2069 ← \u20684500\u2069"]);
  });

  it("records a lecturer's answer in plain words", async () => {
    const fake = inquiryScenario({ opportunity: { ...awaitingAssignment, operational_status: "coordinating" }, checks: [sentCheck("chk_a", "lec_a")] });
    await saveRecord({ service: fake.service, entity: "AvailabilityCheck", id: "chk_a", data: { availability_request_status: "available" }, actor: { userId: "u_dana", lecturerId: "lec_a" } });
    const answer = log(fake).find((r) => r.entity === "AvailabilityCheck");
    expect(answer).toMatchObject({ summary: "דנה כהן ענה/תה: זמין", actor_kind: "lecturer", lecturer_id: "lec_a", opportunity_id: "opp_1" });
    // והמעבר האוטומטי לשלב הבא נרשם כפעולה אוטומטית.
    const auto = log(fake).find((r) => r.entity === "Opportunity");
    expect(auto).toMatchObject({ actor_kind: "system", summary: "מעבר שלב: ממתינה לתשובות מרצים ← ממתינה לשיבוץ" });
  });

  it("records an assignment with the lecturer's name", async () => {
    const fake = inquiryScenario({ opportunity: awaitingAssignment, checks: [sentCheck("chk_a", "lec_a", "available")] });
    await adminAssignLecturer({ data: { opportunityId: "opp_1", lecturerId: "lec_a", clientApproved: true }, context: fake.contextFor(ADMIN) });
    expect(log(fake).map((r) => r.summary)).toContain("שובץ מרצה: דנה כהן");
  });

  it("does not record imports / sync, and records nothing when nothing changed", async () => {
    const fake = inquiryScenario();
    await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: 1 }, mode: "import" });
    await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: 1 }, actor: admin });
    expect(log(fake)).toHaveLength(0);
  });

  it("masks bank details: only that they changed", async () => {
    const fake = inquiryScenario();
    await saveRecord({ service: fake.service, entity: "Lecturer", id: "lec_b", data: { bank_account_number: "123456" }, actor: { userId: "u_avi", lecturerId: "lec_b" } });
    const [row] = log(fake);
    expect(row.changes[0]).not.toContain("123456");
    expect(row.changes[0]).toContain("עודכן");
  });

  it("a failing log never fails the save, but the failure is written to the server log", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const fake = inquiryScenario();
    fake.failOn("ActivityLog", "create");
    const res = await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: 4500 }, actor: admin });
    expect(res.ok).toBe(true);
    expect(fake.row("Opportunity", "opp_1").quoted_amount).toBe(4500);
    expect(errorLog).toHaveBeenCalledWith("[activity-log] write failed", "Opportunity", expect.any(String));
  });

  it("the inquiry's log includes changes to its client and contact details", async () => {
    const fake = inquiryScenario();
    await saveRecord({ service: fake.service, entity: "Contact", id: "con_1", data: { phone: "+972509999999" }, actor: admin });
    await saveRecord({ service: fake.service, entity: "Account", id: "acc_1", data: { account_name: "חברת בדיקה החדשה" }, actor: admin });
    await saveRecord({ service: fake.service, entity: "Contact", id: "con_other", data: { full_name: "אחר", phone: "+972508888888" }, actor: admin }).catch(() => {});
    const rows = await adminListActivity({ data: { opportunityId: "opp_1" }, context: fake.contextFor(ADMIN) });
    const entities = rows.map((r) => r.summary).join(" | ");
    expect(rows).toHaveLength(2);
    expect(entities).toContain("טלפון");
    expect(entities).toContain("שם הלקוח");
  });

  it("records deletes", async () => {
    const fake = inquiryScenario({ extra: { CustomerActivity: [{ id: "act_1", opportunity_id: "opp_1", activity_type: "phone", outcome: "no_answer", summary: "x" }] } });
    await deleteRecord({ service: fake.service, entity: "CustomerActivity", id: "act_1", actor: admin });
    expect(log(fake)[0]).toMatchObject({ action: "delete", opportunity_id: "opp_1" });
  });

  it("who did it", () => {
    expect(actorKindOf({ userId: "u", isAdmin: true })).toBe("admin");
    expect(actorKindOf({ userId: "u", lecturerId: "l" })).toBe("lecturer");
    expect(actorKindOf({ userId: "u", isAdmin: true, system: true })).toBe("system");
    expect(actorKindOf({ system: true, isAdmin: true })).toBe("public_form");
  });

  it("only admins can read it; it can be filtered by inquiry", async () => {
    const fake = inquiryScenario();
    await saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data: { quoted_amount: 4500 }, actor: admin });
    await expect(adminListActivity({ data: {}, context: fake.contextFor(STAFF) })).rejects.toMatchObject({ status: 403 });
    const rows = await adminListActivity({ data: { opportunityId: "opp_1" }, context: fake.contextFor(ADMIN) });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: "admin", opportunityTitle: "חברת בדיקה" });
  });
});
