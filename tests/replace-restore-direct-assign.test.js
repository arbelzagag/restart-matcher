// שלושה תהליכים שלא היו להם בדיקות: החלפת מרצה משובץ, שחזור הרצאה שבוטלה, ושיבוץ ישיר אחרי שיחה עם המרצה.
// נבדקים השיבוץ, המועד וההודעות למרצים. שדות תשלום לא נבדקים כאן בכוונה.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN, STAFF } from "./support/fake-base44.js";
import { awaitingAssignment, inquiryScenario, sentCheck } from "./support/scenario.js";
import { clearSecrets } from "./support/base44-runtime.js";
import { adminSwapInfo, adminSwapLecturer } from "@/lib/swap-lecturer-fns";
import { adminDirectAssign } from "@/lib/direct-assign-fns";
import { restoreLecture, restorePreview } from "@/lib/lecture-restore.server";

afterEach(() => vi.useRealTimers());
beforeEach(() => {
  clearSecrets();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-05T09:00:00Z") });
});

const assigned = {
  ...awaitingAssignment, operational_status: "assigned", assigned_lecturer_id: "lec_a",
  confirmed_datetime: "2027-03-10T10:00:00", confirmed_location: "תל אביב",
};
const oldNotice = { id: "n1", lecturer_id: "lec_a", opportunity_id: "opp_1", kind: "lecture_assigned", title: "מחכה לך הרצאה חדשה", message: "x" };
const call = (fake, fn, data, user = ADMIN) => fn({ context: fake.contextFor(user), data });
const notices = (fake, lecturerId) => fake.rows("LecturerNotification").filter((n) => n.lecturer_id === lecturerId).map((n) => n.kind);

describe("replacing the assigned lecturer", () => {
  const scenario = (extra = {}) => inquiryScenario({ opportunity: assigned, checks: [sentCheck("chk_a", "lec_a", "available")], extra: { LecturerNotification: [oldNotice], ...extra } });
  const swap = (fake, over = {}, user) => call(fake, adminSwapLecturer, { id: "opp_1", lecturerId: "lec_b", notify: false, keepFee: false, ...over }, user);

  it("the lecture moves to the new lecturer with the same time and place", async () => {
    const fake = scenario();
    expect(await swap(fake)).toMatchObject({ ok: true, warnings: [] });
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ assigned_lecturer_id: "lec_b", operational_status: "assigned", confirmed_datetime: "2027-03-10T10:00:00", confirmed_location: "תל אביב" });
    expect(fake.rows("AvailabilityCheck").find((c) => c.lecturer_id === "lec_b")).toMatchObject({ availability_request_status: "available", answered_by: "admin" });
    expect(fake.rows("InquiryLog").some((l) => l.text.includes("אבי מזרחי במקום דנה כהן"))).toBe(true);
  });

  it("without notifying: nobody gets a new message, and the old 'new lecture' message is no longer open", async () => {
    const fake = scenario();
    await swap(fake);
    expect(notices(fake, "lec_b")).toEqual([]);
    expect(notices(fake, "lec_a")).not.toContain("assignment_released");
    expect(fake.rows("LecturerNotification").filter((n) => n.kind === "lecture_assigned" && n.lecturer_id === "lec_a" && !n.read_at)).toEqual([]);
  });

  it("with notifying: each lecturer gets their own message", async () => {
    const fake = scenario();
    await swap(fake, { notify: true });
    expect(notices(fake, "lec_a")).toContain("assignment_released");
    expect(notices(fake, "lec_b")).toEqual(["lecture_assigned"]);
  });

  it("refused: same lecturer, inactive lecturer, no assigned lecturer, not an admin", async () => {
    const fake = scenario();
    for (const [over, user] of [[{ lecturerId: "lec_a" }], [{ lecturerId: "lec_off" }], [{ lecturerId: "nobody" }], [{}, STAFF]]) expect((await swap(fake, over, user)).ok).toBe(false);
    expect(fake.row("Opportunity", "opp_1").assigned_lecturer_id).toBe("lec_a");
    expect((await swap(inquiryScenario({ opportunity: awaitingAssignment }))).ok).toBe(false);
  });

  it("warns when the new lecturer already has a lecture that day", async () => {
    const fake = scenario();
    const info = () => call(fake, adminSwapInfo, { id: "opp_1", lecturerId: "lec_b" });
    expect((await info()).clash).toBe("");
    fake.insert("Opportunity", { id: "opp_2", assigned_lecturer_id: "lec_b", operational_status: "assigned", confirmed_datetime: "2027-03-10T18:00:00" });
    expect((await info()).clash).toBe("10/03/2027");
  });
});

describe("restoring a cancelled lecture", () => {
  const scenario = (opportunity = {}) => inquiryScenario({
    opportunity: { ...assigned, operational_status: "cancelled", loss_reason: "budget", ...opportunity },
    checks: [sentCheck("chk_a", "lec_a", "cancelled")],
    extra: { LecturerNotification: [oldNotice, { ...oldNotice, id: "n2", kind: "lecture_cancelled" }] },
  });
  const restore = (fake, over = {}) => restoreLecture(fake.service, { id: "opp_1", ...over }, ADMIN);

  it("goes back to checking details, keeps the details, and the old lecturer is not assigned", async () => {
    const fake = scenario();
    expect(await restore(fake)).toEqual({ ok: true });
    const opp = fake.row("Opportunity", "opp_1");
    expect(opp).toMatchObject({ sales_status: "in_review", operational_status: "not_started", requested_topic: "חוסן", requested_date: "2027-03-10", requested_time: "10:00", requested_location: "תל אביב" });
    for (const f of ["assigned_lecturer_id", "confirmed_datetime", "confirmed_location", "loss_reason"]) expect(opp[f] ?? null, f).toBeNull();
  });

  it("no request reopens by itself, and old messages are removed so new ones can be sent", async () => {
    const fake = scenario();
    await restore(fake);
    expect(fake.rows("AvailabilityCheck").map((c) => c.availability_request_status)).toEqual(["cancelled"]);
    expect(fake.rows("LecturerNotification")).toEqual([]);
  });

  it("the history says who was assigned and why it was cancelled", async () => {
    const fake = scenario();
    await restore(fake, { note: "הלקוח חזר" });
    const text = fake.rows("CustomerActivity").map((a) => a.summary).join("\n");
    for (const part of ["דנה כהן", "תקציב", "הלקוח חזר"]) expect(text).toContain(part);
  });

  it("a date that already passed is refused and nothing changes; a new date is accepted", async () => {
    const fake = scenario({ confirmed_datetime: "2026-12-01T10:00:00" });
    const before = fake.row("Opportunity", "opp_1");
    expect((await restore(fake)).errors).toHaveProperty("date");
    expect(fake.row("Opportunity", "opp_1")).toEqual(before);
    expect(await restore(fake, { fields: { date: "2027-05-02", time: "11:30" } })).toEqual({ ok: true });
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ requested_date: "2027-05-02", requested_time: "11:30" });
  });

  it("an active lecture cannot be restored", async () => {
    const fake = inquiryScenario({ opportunity: assigned });
    expect((await restorePreview(fake.service, "opp_1")).blockers).toHaveLength(1);
    expect((await restore(fake)).ok).toBe(false);
    expect(fake.row("Opportunity", "opp_1").assigned_lecturer_id).toBe("lec_a");
  });
});

describe("assigning directly after a call with the lecturer", () => {
  const assign = (fake, over = {}, user) => call(fake, adminDirectAssign, { opportunityId: "opp_1", lecturerId: "lec_b", channel: "phone", confirmed: true, clientApproved: true, ...over }, user);
  const ready = () => inquiryScenario({ opportunity: { ...awaitingAssignment, operational_status: "coordinating", client_details_confirmed_at: "2026-11-01T07:00:00.000Z" } });

  it("records the answer and assigns in one step", async () => {
    const fake = ready();
    expect(await assign(fake)).toMatchObject({ ok: true });
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ assigned_lecturer_id: "lec_b", operational_status: "assigned" });
    expect(fake.rows("AvailabilityCheck")).toEqual([expect.objectContaining({ lecturer_id: "lec_b", availability_request_status: "available", answered_by: "admin", answer_channel: "phone" })]);
  });

  it("the assignment failed: the lecturer is not left with an answer they did not give", async () => {
    const fake = ready();
    // הרצאה אחרת של אותו מרצה באותו יום חוסמת את השיבוץ.
    fake.insert("Opportunity", { id: "opp_2", assigned_lecturer_id: "lec_b", sales_status: "approved", operational_status: "assigned", confirmed_datetime: "2027-03-10T18:00:00" });
    const before = fake.row("Opportunity", "opp_1");
    expect((await assign(fake)).ok).toBe(false);
    expect(fake.rows("AvailabilityCheck").filter((c) => c.availability_request_status === "available")).toEqual([]);
    const after = fake.row("Opportunity", "opp_1");
    for (const f of ["sales_status", "operational_status", "assigned_lecturer_id"]) expect(after[f] ?? null, f).toBe(before[f] ?? null);
  });

  it("the assignment failed and a request was already waiting: it goes back to waiting for the lecturer", async () => {
    const fake = ready();
    fake.insert("AvailabilityCheck", sentCheck("chk_b", "lec_b"));
    fake.insert("Opportunity", { id: "opp_2", assigned_lecturer_id: "lec_b", sales_status: "approved", operational_status: "assigned", confirmed_datetime: "2027-03-10T18:00:00" });
    expect((await assign(fake)).ok).toBe(false);
    const check = fake.row("AvailabilityCheck", "chk_b");
    expect(check.availability_request_status).toBe("pending");
    expect(check.answered_by ?? null).toBeNull();
  });

  it("refused when a lecturer is already assigned, and for anyone who is not an admin", async () => {
    const fake = inquiryScenario({ opportunity: assigned });
    expect((await assign(fake)).ok).toBe(false);
    await expect(assign(fake, {}, STAFF)).rejects.toMatchObject({ status: 403 });
    expect(fake.row("Opportunity", "opp_1").assigned_lecturer_id).toBe("lec_a");
  });
});
