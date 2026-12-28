// ״דוח משלך״: מדדים, פיצול, השוואה, שינוי שם, איחוד והסתרה של ערכים, ודוחות מוכנים.
import { describe, it, expect } from "vitest";
import { applyFilters } from "@/lib/reports";
import { metricContext } from "@/lib/report-metrics";
import { buildCustom, sanitizeSpec, dimsFor, READY_REPORTS, EMPTY_SPEC } from "@/lib/report-builder";
import { sanitizePrefs } from "@/lib/report-prefs";

const DEC = { unit: "month", start: "2026-12-01", end: "2026-12-31" };
const NOV = { unit: "month", start: "2026-11-01", end: "2026-11-30" };
const opp = (o) => ({ account_id: "a1", sales_status: "new", operational_status: "not_started", created_date: "2026-12-02T08:00:00", ...o });
const held = (o) => opp({ sales_status: "approved", operational_status: "completed", assigned_lecturer_id: "L1", quoted_amount: 1000, ...o });

function ctx(extra = {}) {
  const data = {
    accounts: [{ id: "a1", account_category: "municipality" }, { id: "a2", account_category: "school" }, { id: "a3", account_category: "business" }],
    lecturers: [{ id: "L1", full_name: "דנה" }, { id: "L2", full_name: "אבי" }],
    opportunities: [
      held({ id: "o1", confirmed_datetime: "2026-12-10T10:00", created_date: "2026-11-01T08:00:00" }),
      held({ id: "o2", account_id: "a2", confirmed_datetime: "2026-12-11T10:00", assigned_lecturer_id: "L2", client_payment_status: "paid" }),
      held({ id: "o3", account_id: "a3", confirmed_datetime: "2026-11-11T10:00", created_date: "2026-10-01T08:00:00" }),
      opp({ id: "o4", account_id: "a1", created_date: "2026-12-05T08:00:00" }),
      opp({ id: "o5", account_id: "a2", sales_status: "approved", operational_status: "coordinating", created_date: "2026-12-06T08:00:00" }),
    ],
    checks: [], feedback: [
      { opportunity_id: "o1", rating: 5, submitted_at: "2026-12-12T08:00:00" },
      { opportunity_id: "o2", rating: 4, submitted_at: "2026-12-12T08:00:00" },
      { opportunity_id: "o1", rating: 4, submitted_at: "2026-12-13T08:00:00" },
    ],
    logs: [],
    ...extra,
  };
  return metricContext(applyFilters(data), data.lecturers);
}

describe("custom report", () => {
  it("counts several measures over time, with a comparison", () => {
    const r = buildCustom(ctx(), DEC, { metrics: ["newInquiries", "held"], by: "time" }, { prev: NOV, grain: "week" });
    expect(r.visual.legend.map((l) => l.label)).toEqual(["פניות שנכנסו", "הרצאות שהתקיימו"]);
    expect(r.side.rows.map((x) => [x.label, x.value])).toEqual([["פניות שנכנסו", "3"], ["הרצאות שהתקיימו", "2"]]);
    expect(r.side.rows[1].note).toBe("▲ 1 יותר מהתקופה הקודמת");
    expect(r.answer).toBe("פניות שנכנסו: 3");
    expect(r.answerNote).toBe("▲ 2 יותר מהתקופה הקודמת");
    expect(r.sideBySide).toBe(true);
  });

  it("breaks down by a property, and offers only breakdowns that fit every measure", () => {
    expect(dimsFor(["held", "dateChanges"])).toEqual(["time", "category", "source", ""]);
    const r = buildCustom(ctx(), DEC, { metrics: ["held"], by: "lecturer" });
    expect(r.visual.groups.map((g) => [g.label, g.total])).toEqual([["אבי", 1], ["דנה", 1]]);
  });

  it("averages stay averages, also after merging values", () => {
    const r = buildCustom(ctx(), DEC, { metrics: ["rating"], by: "lecturer" });
    expect(r.visual.groups.map((g) => [g.label, g.total])).toEqual([["דנה", 4.5], ["אבי", 4]]);
    const merged = buildCustom(ctx(), DEC, { metrics: ["rating"], by: "lecturer", merge: { L1: "כולם", L2: "כולם" } });
    expect(merged.visual.groups.map((g) => [g.label, g.total])).toEqual([["כולם", 4.3]]);
  });

  it("renames, merges and hides values", () => {
    const base = { metrics: ["newInquiries"], by: "category" };
    const r = buildCustom(ctx(), DEC, { ...base, labels: { municipality: "רשויות" }, merge: { school: "חינוך ועסקים", business: "חינוך ועסקים" } });
    expect(r.visual.groups.map((g) => [g.label, g.total])).toEqual([["חינוך ועסקים", 2], ["רשויות", 1]]);
    const hidden = buildCustom(ctx(), DEC, { ...base, hidden: ["municipality"] });
    expect(hidden.visual.groups.map((g) => g.key)).not.toContain("municipality");
    // רשימת הערכים לעריכה כוללת גם את המוסתרים.
    expect(hidden.values.find((v) => v.key === "municipality")).toMatchObject({ hidden: true });
  });

  it("returning clients and open inquiries by stage", () => {
    const r = buildCustom(ctx(), DEC, { metrics: ["newInquiries"], by: "returning" });
    expect(Object.fromEntries(r.visual.groups.map((g) => [g.label, g.total]))).toEqual({ "לקוח חדש": 1, "לקוח חוזר": 2 });
    const open = buildCustom(ctx(), DEC, { metrics: ["openNow"], by: "oppStage" });
    expect(open.visual.groups.map((g) => [g.label, g.total])).toEqual([["ממתינה לשיחה", 1], ["ממתינה לתשובות מרצים", 1]]);
  });

  it("money is shown in shekels", () => {
    const r = buildCustom(ctx(), DEC, { metrics: ["unpaid"], by: "" });
    expect(r.side.rows[0].value).toBe("₪1,000");
  });

  it("a broken saved report falls back field by field", () => {
    const s = sanitizeSpec({ metrics: ["nope", "held", "held"], by: "answeredBy", kind: "pie", hidden: "x" });
    expect(s).toMatchObject({ metrics: ["held"], by: "time", kind: "columns", hidden: [] });
    expect(sanitizeSpec({})).toEqual(sanitizeSpec(EMPTY_SPEC));
  });

  it("every ready-made report is valid and builds", () => {
    for (const r of READY_REPORTS) {
      expect(sanitizeSpec(r.spec)).toEqual(r.spec);
      expect(buildCustom(ctx(), DEC, r.spec).visual.groups).toBeDefined();
    }
  });

  it("custom reports are kept in ״הדוחות שלי״", () => {
    const p = sanitizePrefs({ saved: [{ id: "s1", name: "שלי", custom: { metrics: ["held"], by: "lecturer" } }] });
    expect(p.saved[0]).toMatchObject({ name: "שלי", custom: { metrics: ["held"], by: "lecturer" } });
  });
});

describe("arbel's ready reports", () => {
  it("are first and well-formed", async () => {
    const { READY_REPORTS, sanitizeSpec } = await import("../src/lib/report-builder.js");
    expect(READY_REPORTS.slice(0, 3).map((r) => r.id)).toEqual(["closed_by_source", "cancelled_monthly", "revenue_by_category_q"]);
    for (const r of READY_REPORTS) expect(sanitizeSpec(r.spec)).toEqual(r.spec);
    expect(READY_REPORTS[1].spec).toMatchObject({ metrics: ["cancelled"], by: "time", compare: true });
    expect(READY_REPORTS[2].spec).toMatchObject({ metrics: ["revenue"], by: "category" });
    expect(READY_REPORTS[2].preset).toBe("this_quarter");
  });
});

