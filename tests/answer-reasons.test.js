// הנתונים החסרים לדוחות: סיבה כשמרצה לא יכול, מי ביקש לשנות מועד, וסוג התשובה של המרצה.
import { describe, it, expect } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck, awaitingAssignment } from "./support/scenario.js";
import { saveRecord } from "@/lib/schema/writer.server";
import { sanitizeReasons, answerKindOf, isDateChange, reasonLabel } from "@/lib/answer-reasons";
import { setMyDeclineReason, getDeclineReasons, respondToAvailabilityCheck } from "@/lib/server-fns";
import { adminRecordAnswer } from "@/lib/answer-fns";
import { adminSaveInquiry, adminAnswerAltDate } from "@/lib/inquiry-fns";
import { saveReasonList, getReasonLists } from "@/lib/settings-fns";
import { formFromRecord, FIELD_KEYS } from "@/lib/inquiry";

const DANA = { id: "u_dana", role: "user", email: "dana@example.test" };
const lecturerActor = { userId: "u_dana", lecturerId: "lec_a" };
const coordinating = { ...awaitingAssignment, operational_status: "coordinating" };

function scenario(checks = [sentCheck("chk_a", "lec_a")], opportunity = coordinating) {
  const fake = inquiryScenario({ opportunity, checks });
  // המרצה מקושר למשתמש שלו.
  fake.insert("Lecturer", { ...fake.row("Lecturer", "lec_a"), user_id: "u_dana" });
  return fake;
}

describe("reason lists", () => {
  it("keeps the fixed item, gives new items a key, and hides instead of deleting", () => {
    const list = sanitizeReasons("decline_reasons", [{ key: "too_far", label: " רחוק " }, { label: "חופשה" }, { key: "payment", label: "התשלום", hidden: true }]);
    expect(list.map((x) => [x.key, x.label, !!x.hidden])).toEqual([["too_far", "רחוק", false], ["r1", "חופשה", false], ["payment", "התשלום", true], ["other", "אחר", false]]);
    // ״תיקון טעות״ לא נעלם ולא מוסתר.
    const dates = sanitizeReasons("date_change_reasons", [{ key: "error_fix", label: "טעות", hidden: true }, { key: "client_asked", label: "הלקוח" }]);
    expect(dates.at(-1)).toEqual({ key: "error_fix", label: "טעות", fixed: true });
    expect(reasonLabel(dates, "gone")).toBe("סיבה שהוסרה");
  });

  it("settings: saves the list and reads it back", async () => {
    const fake = scenario();
    const ctx = fake.contextFor(ADMIN);
    const res = await saveReasonList({ data: { kind: "decline_reasons", items: [{ label: "חופשה" }, { key: "too_far", label: "רחוק מדי" }] }, context: ctx });
    expect(res.ok).toBe(true);
    const lists = await getReasonLists({ context: ctx });
    expect(lists.decline_reasons.map((x) => x.label)).toEqual(["חופשה", "רחוק מדי", "אחר"]);
  });

  it("settings: says so when Base44 silently dropped the list", async () => {
    const fake = scenario();
    fake.dropFields("AppSetting", ["reason_options"]);
    const res = await saveReasonList({ data: { kind: "decline_reasons", items: [{ label: "חופשה" }] }, context: fake.contextFor(ADMIN) });
    expect(res.ok).toBe(false);
    expect(res.errors._form).toContain("לא נקלטה");
  });
});

describe("answer kind", () => {
  it("is derived from the answer", () => {
    expect(answerKindOf({}, { availability_request_status: "available", proposed_datetime: "2027-03-10T10:00:00" })).toBe("available");
    expect(answerKindOf({}, { availability_request_status: "available" })).toBe("interested");
    expect(answerKindOf({}, { availability_request_status: "unavailable", alt_datetime: "2027-03-11T10:00:00" })).toBe("alt_proposed");
    expect(answerKindOf({ availability_request_status: "available" }, { availability_request_status: "unavailable" })).toBe("withdrew");
    expect(answerKindOf({ availability_request_status: "pending" }, { availability_request_status: "unavailable" })).toBe("unavailable");
    expect(answerKindOf({}, { availability_request_status: "cancelled" })).toBeNull();
  });

  it("is saved with the answer and kept when the request is cancelled", async () => {
    const fake = scenario();
    await saveRecord({ service: fake.service, entity: "AvailabilityCheck", id: "chk_a", data: { availability_request_status: "available" }, actor: lecturerActor });
    expect(fake.row("AvailabilityCheck", "chk_a").answer_kind).toBe("available");
    await saveRecord({ service: fake.service, entity: "AvailabilityCheck", id: "chk_a", data: { availability_request_status: "unavailable" }, actor: lecturerActor });
    expect(fake.row("AvailabilityCheck", "chk_a").answer_kind).toBe("withdrew");
    await saveRecord({ service: fake.service, entity: "AvailabilityCheck", id: "chk_a", data: { availability_request_status: "cancelled" }, actor: { userId: ADMIN.id, isAdmin: true } });
    expect(fake.row("AvailabilityCheck", "chk_a")).toMatchObject({ availability_request_status: "cancelled", answer_kind: "withdrew" });
  });

  it("an alternative date proposal is its own kind", async () => {
    const fake = scenario();
    await respondToAvailabilityCheck({ data: { id: "chk_a", status: "unavailable", alt_date: "2027-03-12", alt_time: "11:00" }, context: fake.contextFor(DANA) });
    expect(fake.row("AvailabilityCheck", "chk_a").answer_kind).toBe("alt_proposed");
  });
});

describe("decline reason", () => {
  it("the lecturer picks a reason after ״לא מתאים לי״", async () => {
    const fake = scenario();
    const ctx = fake.contextFor(DANA);
    expect((await getDeclineReasons({ context: ctx })).map((r) => r.key)).toContain("too_far");
    await respondToAvailabilityCheck({ data: { id: "chk_a", status: "unavailable" }, context: ctx });
    const res = await setMyDeclineReason({ data: { id: "chk_a", reason: "other", note: "מילואים" }, context: ctx });
    expect(res.ok).toBe(true);
    expect(fake.row("AvailabilityCheck", "chk_a")).toMatchObject({ decline_reason: "other", decline_note: "מילואים", answer_kind: "unavailable" });
  });

  it("only on the lecturer's own request, only for ״לא יכול/ה״, only from the list", async () => {
    const fake = scenario([sentCheck("chk_a", "lec_a", "unavailable"), sentCheck("chk_b", "lec_b", "unavailable")]);
    const ctx = fake.contextFor(DANA);
    await expect(setMyDeclineReason({ data: { id: "chk_b", reason: "too_far" }, context: ctx })).rejects.toThrow();
    expect((await setMyDeclineReason({ data: { id: "chk_a", reason: "made_up" }, context: ctx })).ok).toBe(false);
    await respondToAvailabilityCheck({ data: { id: "chk_a", status: "available" }, context: ctx });
    expect((await setMyDeclineReason({ data: { id: "chk_a", reason: "too_far" }, context: ctx })).ok).toBe(false);
  });

  it("is cleared when the lecturer changes the answer to ״יכול/ה״", async () => {
    const fake = scenario([sentCheck("chk_a", "lec_a", "unavailable", { decline_reason: "too_far", answer_kind: "unavailable" })]);
    await respondToAvailabilityCheck({ data: { id: "chk_a", status: "available" }, context: fake.contextFor(DANA) });
    expect(fake.row("AvailabilityCheck", "chk_a").decline_reason ?? null).toBeNull();
  });

  it("says so when Base44 silently dropped the reason", async () => {
    const fake = scenario([sentCheck("chk_a", "lec_a", "unavailable")]);
    fake.dropFields("AvailabilityCheck", ["decline_reason", "decline_note"]);
    const res = await setMyDeclineReason({ data: { id: "chk_a", reason: "too_far" }, context: fake.contextFor(DANA) });
    expect(res).toMatchObject({ ok: false, notStored: true });
  });

  it("Nir can record the reason when he records ״אין זמינות״ for a lecturer", async () => {
    const fake = scenario();
    const res = await adminRecordAnswer({ data: { opportunityId: "opp_1", lecturerId: "lec_a", outcome: "unavailable", channel: "phone", confirmed: true, declineReason: "payment" }, context: fake.contextFor(ADMIN) });
    expect(res.ok).toBe(true);
    expect(res.warning).toBeUndefined();
    expect(fake.row("AvailabilityCheck", "chk_a")).toMatchObject({ availability_request_status: "unavailable", decline_reason: "payment", answer_kind: "unavailable" });
  });
});

describe("date change reason", () => {
  const formOf = (fake, patch) => ({ ...formFromRecord(fake.row("Opportunity", "opp_1"), fake.row("Account", "acc_1"), fake.row("Contact", "con_1")), valueIds: ["val_1"], preferredIds: [], confirmed: FIELD_KEYS, ...patch });
  const dateLogs = (fake) => fake.rows("ActivityLog").filter((l) => l.entity === "Opportunity" && (l.fields || []).some((f) => ["requested_date", "requested_time"].includes(f)));

  it("is required when a set date or time changes", () => {
    expect(isDateChange({ date: "2027-03-10", time: "10:00" }, { date: "2027-03-11", time: "10:00" })).toBe(true);
    expect(isDateChange({ date: "", time: "" }, { date: "2027-03-11", time: "10:00" })).toBe(false);
    expect(isDateChange({ date: "2027-03-10", time: "10:00" }, { date: "2027-03-10", time: "10:00" })).toBe(false);
  });

  it("the server refuses a date change without a reason, and logs the reason with it", async () => {
    const fake = scenario([], { sales_status: "in_review" });
    const ctx = fake.contextFor(ADMIN);
    const missing = await adminSaveInquiry({ data: { id: "opp_1", form: formOf(fake, { date: "2027-04-01" }) }, context: ctx });
    expect(missing.errors.dateChangeReason).toBeTruthy();
    expect(fake.row("Opportunity", "opp_1").requested_date).toBe("2027-03-10");
    const res = await adminSaveInquiry({ data: { id: "opp_1", form: formOf(fake, { date: "2027-04-01" }), dateChangeReason: "client_asked" }, context: ctx });
    expect(res).toEqual({ ok: true });
    expect(dateLogs(fake).at(-1).date_change_reason).toBe("client_asked");
  });

  it("other edits don't ask for a reason", async () => {
    const fake = scenario([], { sales_status: "in_review" });
    const res = await adminSaveInquiry({ data: { id: "opp_1", form: formOf(fake, { topic: "מנהיגות" }) }, context: fake.contextFor(ADMIN) });
    expect(res.ok).toBe(true);
  });

  it("warns when Base44 silently dropped the reason", async () => {
    const fake = scenario([], { sales_status: "in_review" });
    fake.dropFields("ActivityLog", ["date_change_reason"]);
    const res = await adminSaveInquiry({ data: { id: "opp_1", form: formOf(fake, { time: "12:00" }), dateChangeReason: "org_asked" }, context: fake.contextFor(ADMIN) });
    expect(res.ok).toBe(true);
    expect(res.warning).toContain("לא נשמר");
  });

  it("accepting the lecturer's alternative date counts as ״המרצה ביקש״", async () => {
    const fake = scenario([sentCheck("chk_a", "lec_a", "unavailable", { alt_datetime: "2027-03-12T11:00:00" })]);
    const res = await adminAnswerAltDate({ data: { checkId: "chk_a", decision: "accept" }, context: fake.contextFor(ADMIN) });
    expect(res.ok).toBe(true);
    expect(dateLogs(fake).at(-1).date_change_reason).toBe("lecturer_asked");
  });
});
