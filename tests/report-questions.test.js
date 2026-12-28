// שאלות הדוחות: משפט התשובה, "הצג לפי", סוג הגרף והמשפך.
import { describe, it, expect } from "vitest";
import { applyFilters } from "@/lib/reports";
import { metricContext } from "@/lib/report-metrics";
import { QUESTIONS, QUESTION_BY_ID, answerOf } from "@/lib/report-questions";

const DEC = { unit: "month", start: "2026-12-01", end: "2026-12-31" };
const opp = (o) => ({ account_id: "a1", sales_status: "new", operational_status: "not_started", created_date: "2026-12-02T08:00:00", ...o });

function ctx() {
  const data = {
    accounts: [{ id: "a1", account_category: "municipality" }],
    lecturers: [{ id: "L1", full_name: "דנה" }, { id: "L2", full_name: "אבי" }],
    opportunities: [
      opp({ id: "o1", sales_status: "approved", approved_at: "2026-12-03T08:00:00", operational_status: "completed", confirmed_datetime: "2026-12-10T10:00", assigned_lecturer_id: "L1", quoted_amount: 2000 }),
      opp({ id: "o2", sales_status: "approved", approved_at: "2026-12-04T08:00:00", operational_status: "not_held", not_held_reason: "client_cancelled", confirmed_datetime: "2026-12-12T10:00" }),
      opp({ id: "o3", sales_status: "did_not_happen", loss_reason: "budget", updated_date: "2026-12-05T08:00:00" }),
      opp({ id: "o4" }),
    ],
    checks: [
      { id: "c1", opportunity_id: "o1", lecturer_id: "L1", availability_request_status: "available", delivery_status: "sent", sent_at: "2026-12-02T10:00:00" },
      { id: "c2", opportunity_id: "o1", lecturer_id: "L2", availability_request_status: "unavailable", delivery_status: "sent", sent_at: "2026-12-02T10:00:00" },
    ],
    feedback: [],
    logs: [],
  };
  return metricContext(applyFilters(data), data.lecturers);
}

describe("report questions", () => {
  it("every question answers in a sentence and draws something", () => {
    const c = ctx();
    for (const q of QUESTIONS) {
      const a = answerOf(c, DEC, { id: q.id });
      expect(a.answer.length).toBeGreaterThan(5);
      expect(a.bys.length).toBeGreaterThan(0);
      expect(a.visual.kind).toBeTruthy();
    }
  });

  it("inquiries: a funnel of the inquiries that came in", () => {
    const a = answerOf(ctx(), DEC, { id: "inquiries" });
    expect(a.kind).toBe("funnel");
    expect(a.visual.steps.map((s) => [s.key, s.value])).toEqual([["in", 4], ["closed", 2], ["held", 1], ["lost", 1]]);
    expect(a.answer).toBe("2 פניות נסגרו מתוך 4 שנכנסו (50%)");
    // "הצג לפי" אחר — המשפך לא זמין, ועוברים לעמודות
    const byCat = answerOf(ctx(), DEC, { id: "inquiries", by: "category", kind: "funnel" });
    expect(byCat.kind).toBe("columns");
    expect(byCat.kinds.map((k) => k.id)).not.toContain("funnel");
  });

  it("lecturers: one split bar per lecturer", () => {
    const a = answerOf(ctx(), DEC, { id: "lecturers" });
    expect(a.by).toBe("lecturer");
    expect(a.visual.groups.map((g) => [g.label, g.parts.map((p) => p.value)])).toEqual([["אבי", [0, 1, 0]], ["דנה", [1, 0, 0]]]);
    expect(a.answer).toBe("1 מתוך 2 בקשות קיבלו ״יכול/ה״ (50%)");
  });

  it("cancellations: out of all planned lectures, by who cancelled", () => {
    const q = QUESTION_BY_ID.cancels;
    const s = q.summary(ctx(), DEC);
    expect([s.value, s.planned]).toEqual(["1", 2]);
    const a = answerOf(ctx(), DEC, { id: "cancels" });
    expect(a.visual.groups.map((g) => g.label)).toEqual(["הלקוח ביטל"]);
    expect(a.side.rows[0]).toMatchObject({ label: "הלקוח ביטל", value: "1" });
  });

  it("an unknown 'show by' falls back to the question's default", () => {
    const a = answerOf(ctx(), DEC, { id: "lectures", by: "nonsense", kind: "nonsense" });
    expect([a.by, a.kind]).toEqual(["time", "columns"]);
  });
});
