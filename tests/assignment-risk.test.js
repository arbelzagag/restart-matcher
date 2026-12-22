// מרצה שחוזר בו אחרי שיבוץ: התראה וסימון ״בסיכון״, בלי להסיר אותו אוטומטית. ניר מחליט.
import { describe, it, expect } from "vitest";
import { ADMIN, STAFF } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { adminAssignLecturer } from "@/lib/assignment-fns";
import { updateMyAssignment, adminKeepAssignedLecturer } from "@/lib/assignment-risk-fns";
import { listOpportunityViews, listMyLectureViews } from "@/lib/views.server";

const DANA = { id: "u_dana", role: "user", email: "dana@example.test" };
const OTHER = { id: "u_avi", role: "user", email: "avi@example.test" };

async function assigned() {
  const fake = inquiryScenario({
    opportunity: awaitingAssignment,
    checks: [sentCheck("chk_a", "lec_a", "available"), sentCheck("chk_b", "lec_b", "available")],
  });
  fake.service.entities.Lecturer.update("lec_a", { user_id: DANA.id });
  fake.service.entities.Lecturer.update("lec_b", { user_id: OTHER.id });
  const res = await adminAssignLecturer({ data: { opportunityId: "opp_1", lecturerId: "lec_a", clientApproved: true }, context: fake.contextFor(ADMIN) });
  expect(res.ok).toBe(true);
  return fake;
}
const withdraw = (fake, user = DANA, note) =>
  updateMyAssignment({ data: { opportunityId: "opp_1", action: "withdraw", note }, context: fake.contextFor(user) });
const view = async (fake) => (await listOpportunityViews(fake.service)).find((o) => o.id === "opp_1");

describe("a lecturer withdraws after being assigned", () => {
  it("marks the lecture at risk, keeps the lecturer assigned and stores the note", async () => {
    const fake = await assigned();
    const res = await withdraw(fake, DANA, "חולה, מצטערת");
    expect(res.ok).toBe(true);
    const opp = fake.row("Opportunity", "opp_1");
    expect(opp).toMatchObject({ assigned_lecturer_id: "lec_a", operational_status: "assigned" });
    const v = await view(fake);
    expect(v.assignmentAtRisk).toBe(true);
    expect(v.riskNote).toBe("חולה, מצטערת");
  });

  it("the lecturer sees their own withdrawal on the upcoming lecture, and can take it back", async () => {
    const fake = await assigned();
    await withdraw(fake, DANA, "חולה");
    let mine = await listMyLectureViews(fake.service, "lec_a");
    expect(mine.upcoming[0]).toMatchObject({ id: "opp_1", withdrawn: true, withdrawNote: "חולה" });
    await updateMyAssignment({ data: { opportunityId: "opp_1", action: "confirm" }, context: fake.contextFor(DANA) });
    mine = await listMyLectureViews(fake.service, "lec_a");
    expect(mine.upcoming[0]).toMatchObject({ withdrawn: false, withdrawNote: "" });
    expect((await view(fake)).assignmentAtRisk).toBe(false);
  });

  it("another lecturer cannot withdraw from a lecture that is not theirs", async () => {
    const fake = await assigned();
    const res = await withdraw(fake, OTHER);
    expect(res).toEqual({ ok: false, errors: { _form: "ההרצאה הזו אינה משובצת אליך כרגע" } });
    expect((await view(fake)).assignmentAtRisk).toBe(false);
  });

  it("Nir keeps the lecturer after talking to them: the risk mark goes away, still assigned", async () => {
    const fake = await assigned();
    await withdraw(fake, DANA);
    const res = await adminKeepAssignedLecturer({ data: { opportunityId: "opp_1" }, context: fake.contextFor(ADMIN) });
    expect(res.ok).toBe(true);
    expect((await view(fake)).assignmentAtRisk).toBe(false);
    expect(fake.row("Opportunity", "opp_1").assigned_lecturer_id).toBe("lec_a");
  });

  it("only admins may clear the risk", async () => {
    const fake = await assigned();
    await withdraw(fake, DANA);
    const res = await adminKeepAssignedLecturer({ data: { opportunityId: "opp_1" }, context: fake.contextFor(STAFF) });
    expect(res.ok).toBe(false);
    expect((await view(fake)).assignmentAtRisk).toBe(true);
  });

  it("no messages go out to the other lecturers or the client when someone withdraws", async () => {
    const fake = await assigned();
    const before = fake.rows("LecturerNotification").length;
    await withdraw(fake, DANA);
    expect(fake.rows("LecturerNotification")).toHaveLength(before);
  });
});
