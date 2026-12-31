// מה מרצה מחובר יכול לראות ולשנות: רק את עצמו ואת הבקשות שלו.
import { describe, expect, it } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, sentCheck } from "./support/scenario.js";
import { dismissMyNotification, getLecturerAccess, respondToAvailabilityCheck, saveMyLecturerProfile } from "@/lib/server-fns";
import { adminSaveRecord, adminDeleteRecord } from "@/lib/data-fns";

const DANA = { id: "user_dana", role: "user", email: "Dana@Example.test" };
const STRANGER = { id: "user_x", role: "user", email: "stranger@example.test" };
const scenario = () => {
  return inquiryScenario({
    opportunity: { sales_status: "approved", operational_status: "coordinating", approved_at: "2026-11-01T07:00:00.000Z", client_payment_status: "pending", call_completed_at: "2026-10-31T07:00:00.000Z" },
    checks: [sentCheck("chk_a", "lec_a"), sentCheck("chk_b", "lec_b")],
    extra: { User: [DANA, STRANGER], LecturerNotification: [{ id: "n_b", lecturer_id: "lec_b", opportunity_id: "opp_1", kind: "lecture_assigned", title: "t", message: "m" }] },
  });
};
const as = (fake, user, fn, data) => fn({ context: fake.contextFor(user), data });

describe("the lecturer area", () => {
  it("the first sign-in links by email; internal staff notes are never sent to the lecturer", async () => {
    const fake = scenario();
    await fake.service.entities.Lecturer.update("lec_a", { internal_notes: "הערה של הצוות" });
    const res = await as(fake, DANA, getLecturerAccess);
    expect(res).toMatchObject({ status: "lecturer", record: { id: "lec_a" } });
    expect(JSON.stringify(res)).not.toContain("הערה של הצוות");
    expect(fake.row("Lecturer", "lec_a").user_id).toBe("user_dana");
  });

  it("an unknown email, or one shared by two lecturers, gets no access", async () => {
    const fake = scenario();
    expect((await as(fake, STRANGER, getLecturerAccess)).status).toBe("denied");
    fake.insert("Lecturer", { id: "lec_twin", full_name: "דנה אחרת", email: "dana@example.test", lecturer_stage: "active" });
    expect((await as(fake, DANA, getLecturerAccess)).status).toBe("denied");
  });

  it("a lecturer already linked to another account is not taken over by the same email", async () => {
    const fake = scenario();
    await fake.service.entities.Lecturer.update("lec_a", { user_id: "user_original" });
    expect((await as(fake, DANA, getLecturerAccess)).status).toBe("denied");
    expect(fake.row("Lecturer", "lec_a").user_id).toBe("user_original");
  });

  it("answers their own request, and cannot touch another lecturer's request or message", async () => {
    const fake = scenario();
    expect((await as(fake, DANA, respondToAvailabilityCheck, { id: "chk_a", status: "available" })).ok).toBe(true);
    expect(fake.row("AvailabilityCheck", "chk_a")).toMatchObject({ availability_request_status: "available", answered_by: "lecturer" });
    await expect(as(fake, DANA, respondToAvailabilityCheck, { id: "chk_b", status: "available" })).rejects.toThrow("forbidden");
    await expect(as(fake, DANA, dismissMyNotification, { id: "n_b" })).rejects.toThrow("forbidden");
    expect(fake.row("AvailabilityCheck", "chk_b").availability_request_status).toBe("pending");
    expect(fake.row("LecturerNotification", "n_b").read_at ?? null).toBeNull();
  });

  it("updates only their own name and phone", async () => {
    const fake = scenario();
    const other = fake.row("Lecturer", "lec_b");
    await as(fake, DANA, saveMyLecturerProfile, { full_name: "דנה לוי", phone: "0523333333" });
    expect(fake.row("Lecturer", "lec_a")).toMatchObject({ full_name: "דנה לוי", phone: "+972523333333", email: "dana@example.test" });
    expect(fake.row("Lecturer", "lec_b")).toEqual(other);
    await expect(as(fake, STRANGER, saveMyLecturerProfile, { full_name: "זר", phone: "0523333333" })).rejects.toMatchObject({ status: 403 });
  });

  it("admin saving and deleting are closed to lecturers and to visitors", async () => {
    const fake = scenario();
    const save = { entity: "Opportunity", id: "opp_1", data: { requested_topic: "אחר" } };
    const del = { entity: "Lecturer", id: "lec_b" };
    const attempt = async (fn, data, user) => fn({ context: fake.contextFor(user), data });
    await expect(attempt(adminSaveRecord, save, DANA)).rejects.toMatchObject({ status: 403 });
    await expect(attempt(adminDeleteRecord, del, DANA)).rejects.toMatchObject({ status: 403 });
    await expect(attempt(adminSaveRecord, save, null)).rejects.toMatchObject({ status: 401 });
    expect(fake.row("Opportunity", "opp_1").requested_topic).toBe("חוסן");
    expect(fake.row("Lecturer", "lec_b")).toBeTruthy();
    expect((await as(fake, ADMIN, getLecturerAccess)).status).toBe("admin");
  });
});
