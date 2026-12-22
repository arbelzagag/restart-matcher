// טעינת לוח הפניות: ספירת ההרצאות של המרצים היא תוספת, וכשל בה לא מפיל את הלוח.
import { describe, it, expect, vi } from "vitest";
import { createFakeBase44, ADMIN } from "./support/fake-base44.js";
import { adminLoadBoard } from "@/lib/view-fns";

const seed = () => ({
  Lecturer: [{ id: "lec_1", full_name: "דנה כהן", lecturer_stage: "active" }],
  Account: [{ id: "acc_1", account_name: "חברה", customer_type: "organization", account_status: "initial" }],
  Opportunity: [{ id: "opp_1", account_id: "acc_1", opportunity_title: "חברה", sales_status: "new", operational_status: "not_started" }],
});

describe("לוח הפניות", () => {
  it("נטען גם כשספירת ההרצאות נכשלת", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fake = createFakeBase44(seed());
    fake.failOn("Opportunity", "aggregate");
    const board = await adminLoadBoard({ context: fake.contextFor(ADMIN) });
    expect(board.opportunities.map((o) => o.id)).toEqual(["opp_1"]);
    expect(board.lecturers[0]).toMatchObject({ id: "lec_1", lecturesDone: 0 });
  });
});

describe("לוח הפניות — מכסת קריאות נפרדת", () => {
  it("נקרא בהרשאות המנהל עצמו, לא בהרשאות השרת", async () => {
    const fake = createFakeBase44(seed());
    const asUser = fake.contextFor(ADMIN).getBase44().entities;
    const used = [];
    const userEntities = new Proxy({}, { get: (_, name) => { used.push(name); return asUser[name]; } });
    const serviceEntities = new Proxy({}, { get: () => { throw new Error("service role should not be used"); } });
    const context = { user: ADMIN, getBase44: () => ({ entities: userEntities, asServiceRole: { entities: serviceEntities } }) };
    const board = await adminLoadBoard({ context });
    expect(board.opportunities.map((o) => o.id)).toEqual(["opp_1"]);
    expect(used).toContain("Opportunity");
  });

  it("כשהקריאה בהרשאות המנהל נכשלת (למשל עומס) — נטען בהרשאות השרת", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fake = createFakeBase44(seed());
    const failing = new Proxy({}, { get: () => ({ filter: async () => { throw Object.assign(new Error("Rate limit exceeded"), { status: 429 }); } }) });
    const context = { user: ADMIN, getBase44: () => ({ entities: failing, asServiceRole: fake.service }) };
    const board = await adminLoadBoard({ context });
    expect(board.opportunities.map((o) => o.id)).toEqual(["opp_1"]);
  });
});
