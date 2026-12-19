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
