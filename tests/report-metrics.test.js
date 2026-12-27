// מדדי הדוחות: אירועים מהנתונים ומיומן הפעילות, חלוקות, גרף לאורך זמן וטבלת מרצים.
import { describe, it, expect } from "vitest";
import { applyFilters } from "@/lib/reports";
import { parseChange, metricContext, measure, measureSeries, lecturerAnswerTable, pct } from "@/lib/report-metrics";

const iso = (t) => `\u2068${t}\u2069`;
const ch = (label, before, after) => `${label}: ${iso(before)} ← ${iso(after)}`;
const DEC = { unit: "month", start: "2026-12-01", end: "2026-12-31" };

const opp = (o) => ({ account_id: "a1", sales_status: "new", operational_status: "not_started", created_date: "2026-12-02T08:00:00", ...o });

function data() {
  return {
    accounts: [{ id: "a1", account_category: "municipality" }, { id: "a2", account_category: "nonprofit" }],
    lecturers: [{ id: "L1", full_name: "דנה" }, { id: "L2", full_name: "אבי" }],
    opportunities: [
      opp({ id: "o1", sales_status: "approved", approved_at: "2026-12-03T08:00:00", operational_status: "completed", confirmed_datetime: "2026-12-10T10:00", assigned_lecturer_id: "L1" }),
      opp({ id: "o2", account_id: "a2", sales_status: "approved", operational_status: "not_held", not_held_reason: "client_cancelled", confirmed_datetime: "2026-12-12T10:00" }),
      opp({ id: "o3", sales_status: "approved", operational_status: "cancelled", confirmed_datetime: "2026-12-14T10:00" }),
      opp({ id: "o4", created_date: "2026-11-20T08:00:00", sales_status: "did_not_happen", loss_reason: "budget", updated_date: "2026-12-05T08:00:00" }),
    ],
    checks: [
      { id: "c1", opportunity_id: "o1", lecturer_id: "L1", availability_request_status: "available", delivery_status: "sent", sent_at: "2026-12-02T10:00:00" },
      { id: "c2", opportunity_id: "o1", lecturer_id: "L2", availability_request_status: "unavailable", delivery_status: "sent", sent_at: "2026-12-02T10:00:00", alt_datetime: "2026-12-11T10:00" },
      { id: "c3", opportunity_id: "o2", lecturer_id: "L2", availability_request_status: "pending", delivery_status: "sent", sent_at: "2026-12-04T10:00:00" },
      { id: "c4", opportunity_id: "o2", lecturer_id: "L1", availability_request_status: "pending", delivery_status: "draft", created_date: "2026-12-04T10:00:00" },
    ],
    feedback: [],
    logs: [
      // L1 אמר כן ואז חזר בו
      { id: "g1", entity: "AvailabilityCheck", record_id: "c9", opportunity_id: "o2", lecturer_id: "L1", actor_kind: "lecturer", changes: [ch("תשובת המרצה", "זמין", "לא זמין")], created_date: "2026-12-20T09:00:00" },
      // תשובה ראשונה ״לא זמין״ — לא חזרה בו
      { id: "g2", entity: "AvailabilityCheck", record_id: "c2", opportunity_id: "o1", lecturer_id: "L2", actor_kind: "lecturer", changes: [ch("תשובת המרצה", "ממתינה לתשובה", "לא זמין"), ch("מועד חלופי", "ריק", "11/12/2026 10:00")], created_date: "2026-12-02T12:00:00" },
      // שינוי מועד אחרי שיבוץ, על ידי ניר
      { id: "g3", entity: "Opportunity", record_id: "o1", opportunity_id: "o1", actor_kind: "admin", after_assignment: true, changes: [ch("מועד מאושר", "08/12/2026 10:00", "10/12/2026 10:00")], created_date: "2026-12-06T09:00:00" },
      // קביעת תאריך ראשונה — לא שינוי
      { id: "g4", entity: "Opportunity", record_id: "o3", opportunity_id: "o3", actor_kind: "admin", changes: [ch("תאריך", "ריק", "14/12/2026")], created_date: "2026-12-03T09:00:00" },
      // שינוי תאריך לפני שיבוץ, מ-Monday
      { id: "g5", entity: "Opportunity", record_id: "o3", opportunity_id: "o3", actor_kind: "monday", changes: [ch("תאריך", "13/12/2026", "14/12/2026")], created_date: "2026-12-04T09:00:00" },
    ],
  };
}

const ctxOf = (d = data(), filters) => metricContext(applyFilters(d, filters), d.lecturers);

describe("parseChange", () => {
  it("reads label, before and after from a log line", () => {
    expect(parseChange(ch("תשובת המרצה", "זמין", "לא זמין"))).toEqual({ label: "תשובת המרצה", before: "זמין", after: "לא זמין" });
    expect(parseChange("בלי פורמט")).toBeNull();
  });
});

describe("metrics", () => {
  it("counts lectures, cancellations and inquiries in the period", () => {
    const ctx = ctxOf();
    expect(measure(ctx, "held", DEC).value).toBe(1);
    expect(measure(ctx, "newInquiries", DEC).value).toBe(3); // o4 נפתחה בנובמבר
    expect(measure(ctx, "closed", DEC).ids).toEqual(["o1"]);
    expect(measure(ctx, "lost", DEC).ids).toEqual(["o4"]);
    const c = measure(ctx, "cancelled", DEC, { breakdown: "cancelReason" });
    expect(c.value).toBe(2);
    expect(c.groups.map((g) => [g.label, g.value])).toEqual([["הלקוח ביטל", 1], ["לא צוין", 1]]);
  });

  it("counts lecturer answers out of everyone asked, without drafts", () => {
    const ctx = ctxOf();
    expect(measure(ctx, "asked", DEC).value).toBe(3);
    expect(measure(ctx, "available", DEC).value).toBe(1);
    expect(measure(ctx, "unavailable", DEC).value).toBe(1);
    expect(measure(ctx, "noReply", DEC).value).toBe(1);
    expect(measure(ctx, "asked", DEC, { breakdown: "answer" }).groups.map((g) => g.key).sort()).toEqual(["available", "pending", "unavailable"]);
  });

  it("finds withdrawals and alternative-date proposals in the activity log", () => {
    const ctx = ctxOf();
    const w = measure(ctx, "withdrawals", DEC);
    expect(w.value).toBe(1);
    expect(w.events[0].lecturerId).toBe("L1");
    // c2 — גם ביומן וגם במועד החלופי שנשמר: נספרת פעם אחת
    expect(measure(ctx, "altProposed", DEC).value).toBe(1);
  });

  it("counts real date changes only, split before / after assignment", () => {
    const ctx = ctxOf();
    const d = measure(ctx, "dateChanges", DEC, { breakdown: "afterAssignment" });
    expect(d.value).toBe(2);
    expect(d.groups.map((g) => [g.key, g.value]).sort()).toEqual([["after", 1], ["before", 1]]);
    expect(measure(ctx, "dateChanges", DEC, { breakdown: "actor" }).groups.map((g) => g.label).sort()).toEqual(["Monday", "ניר / מנהל"]);
  });

  it("respects the filters, including activity log rows", () => {
    const ctx = ctxOf(data(), { category: "nonprofit" });
    expect(measure(ctx, "dateChanges", DEC).value).toBe(0);
    expect(measure(ctx, "withdrawals", DEC).value).toBe(1); // o2 שייכת לעמותה
    const byLecturer = ctxOf(data(), { lecturer: "L2" });
    expect(measure(byLecturer, "asked", DEC).value).toBe(2);
    expect(measure(byLecturer, "withdrawals", DEC).value).toBe(0);
  });

  it("builds a series and a lecturer table with totals", () => {
    const ctx = ctxOf();
    const s = measureSeries(ctx, ["newInquiries", "closed"], { unit: "custom", start: "2026-11-01", end: "2026-12-31" }, "month");
    expect(s.map((b) => b.values.newInquiries.value)).toEqual([1, 3]);
    const t = lecturerAnswerTable(ctx, DEC);
    expect(t.rows.map((r) => r.name)).toEqual(["אבי", "דנה"]);
    expect(t.total.asked.value).toBe(3);
    expect(t.rows.find((r) => r.id === "L1").withdrawals.value).toBe(1);
    expect(pct(1, 3)).toBe(33);
    expect(pct(1, 0)).toBeNull();
  });
});
