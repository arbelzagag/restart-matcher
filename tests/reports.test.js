import { describe, it, expect } from "vitest";
import {
  addMonths, addDays, dayOf, lectureDayOf, periodFromPreset, shiftPeriod, comparePeriod, periodLabel,
  customPeriod, applyFilters, computePeriod, buildReport, delta, autoGrain, buckets, formatDays, formatHours, toCsv, drillRows,
} from "@/lib/reports";

const TODAY = "2026-12-19";

const acc = [
  { id: "a1", account_name: "עיריית חולון", account_category: "municipality" },
  { id: "a2", account_name: "בית ספר אורט", account_category: "school" },
];
const lecturers = [{ id: "L1", full_name: "דנה כהן" }, { id: "L2", full_name: "אבי מזרחי" }];

const opp = (o) => ({ account_id: "a1", sales_status: "new", operational_status: "not_started", created_date: "2026-12-01T08:00:00", ...o });

function fixture() {
  return {
    accounts: acc,
    lecturers,
    opportunities: [
      // התקיימה בדצמבר, נפתחה בנובמבר
      opp({ id: "o1", created_date: "2026-11-20T08:00:00", sales_status: "approved", approved_at: "2026-11-25T08:00:00", operational_status: "completed", confirmed_datetime: "2026-12-03T10:00", assigned_lecturer_id: "L1", quoted_amount: 2000, client_payment_status: "pending" }),
      // התקיימה בדצמבר, בהתנדבות
      opp({ id: "o2", account_id: "a2", sales_status: "approved", approved_at: "2026-12-03T08:00:00", operational_status: "completed", confirmed_datetime: "2026-12-10T10:00", assigned_lecturer_id: "L2", quoted_amount: 1500, is_volunteer: true }),
      // משובצת, מועד עבר, לא סומנה — לא נספרת
      opp({ id: "o3", sales_status: "approved", approved_at: "2026-12-02T08:00:00", operational_status: "assigned", confirmed_datetime: "2026-12-15T10:00", assigned_lecturer_id: "L1" }),
      // משובצת לעתיד בדצמבר — מתוכננת
      opp({ id: "o4", sales_status: "approved", approved_at: "2026-12-05T08:00:00", operational_status: "assigned", confirmed_datetime: "2026-12-28T10:00", assigned_lecturer_id: "L2" }),
      // לא יצאה לפועל בדצמבר
      opp({ id: "o5", sales_status: "did_not_happen", loss_reason: "budget", updated_date: "2026-12-12T08:00:00", lead_source: "recommendation" }),
      // פנייה חדשה בדצמבר
      opp({ id: "o6", created_date: "2026-12-18T08:00:00", lead_source: "restart_website" }),
      // התקיימה בנובמבר
      opp({ id: "o7", created_date: "2026-10-01T08:00:00", sales_status: "approved", approved_at: "2026-10-11T08:00:00", operational_status: "completed", confirmed_datetime: "2026-11-05T10:00", assigned_lecturer_id: "L1", quoted_amount: 1000 }),
      // בוטלה בדצמבר
      opp({ id: "o8", sales_status: "approved", operational_status: "cancelled", confirmed_datetime: "2026-12-08T10:00" }),
      // לקוח שלא קיים — לא נספרת בכלל
      opp({ id: "o9", account_id: "missing", operational_status: "completed", sales_status: "approved", confirmed_datetime: "2026-12-04T10:00" }),
    ],
    checks: [
      { id: "c1", opportunity_id: "o1", lecturer_id: "L1", availability_request_status: "available", delivery_status: "sent", sent_at: "2026-12-01T08:00:00", responded_at: "2026-12-01T13:00:00" },
      { id: "c2", opportunity_id: "o4", lecturer_id: "L2", availability_request_status: "unavailable", delivery_status: "sent", sent_at: "2026-12-04T08:00:00", responded_at: "2026-12-05T20:00:00" },
      { id: "c3", opportunity_id: "o4", lecturer_id: "L1", availability_request_status: "pending", delivery_status: "draft", created_date: "2026-12-04T08:00:00" },
    ],
    feedback: [{ opportunity_id: "o1", rating: 5, submitted_at: "2026-12-05T08:00:00" }],
  };
}

describe("dates", () => {
  it("adds months and clamps the day", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(addMonths("2026-03-01", -3)).toBe("2025-12-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("converts UTC timestamps to the Israeli day", () => {
    expect(dayOf("2026-12-18T23:30:00")).toBe("2026-12-19"); // UTC בלי Z → 01:30 בישראל
    expect(dayOf("2026-12-18T10:00:00Z")).toBe("2026-12-18");
    expect(dayOf("2026-12-18")).toBe("2026-12-18");
    expect(dayOf(null)).toBe("");
  });
  it("uses the confirmed lecture date, then the requested date, then the completion day", () => {
    expect(lectureDayOf({ confirmed_datetime: "2026-12-03T22:30", requested_date: "2026-11-01" })).toBe("2026-12-03");
    expect(lectureDayOf({ requested_date: "2026-11-01" })).toBe("2026-11-01");
    expect(lectureDayOf({ completed_at: "2026-11-02T10:00:00Z" })).toBe("2026-11-02");
  });
});

describe("periods", () => {
  it("builds every preset", () => {
    const p = (id, yearStart) => periodFromPreset(id, { today: TODAY, yearStart });
    expect(p("this_month")).toEqual({ unit: "month", start: "2026-12-01", end: "2026-12-31" });
    expect(p("last_month")).toEqual({ unit: "month", start: "2026-11-01", end: "2026-11-30" });
    expect(p("this_quarter")).toEqual({ unit: "quarter", start: "2026-10-01", end: "2026-12-31" });
    expect(p("last_quarter")).toEqual({ unit: "quarter", start: "2026-07-01", end: "2026-09-30" });
    expect(p("this_year")).toEqual({ unit: "year", start: "2026-01-01", end: "2026-12-31" });
    expect(p("last_year")).toEqual({ unit: "year", start: "2025-01-01", end: "2025-12-31" });
    expect(p("ytd")).toEqual({ unit: "custom", start: "2026-01-01", end: TODAY });
    expect(p("last_12")).toEqual({ unit: "rolling12", start: "2026-01-01", end: "2026-12-31" });
    expect(p("all").unit).toBe("all");
  });
  it("supports a year that starts in September", () => {
    const p = (id) => periodFromPreset(id, { today: TODAY, yearStart: 9 });
    expect(p("this_year")).toEqual({ unit: "year", start: "2026-09-01", end: "2027-08-31" });
    expect(p("this_quarter")).toEqual({ unit: "quarter", start: "2026-12-01", end: "2027-02-28" });
    expect(periodLabel(p("this_quarter"), 9).title).toBe("רבעון 2");
    expect(periodLabel(p("this_year"), 9).title).toBe("שנת פעילות 2026–2027");
  });
  it("shifts by the period's own length", () => {
    expect(shiftPeriod({ unit: "quarter", start: "2026-10-01", end: "2026-12-31" }, -1)).toEqual({ unit: "quarter", start: "2026-07-01", end: "2026-09-30" });
    expect(shiftPeriod({ unit: "month", start: "2026-12-01", end: "2026-12-31" }, 1)).toEqual({ unit: "month", start: "2027-01-01", end: "2027-01-31" });
    expect(shiftPeriod({ unit: "custom", start: "2026-12-01", end: "2026-12-10" }, -1)).toEqual({ unit: "custom", start: "2026-11-21", end: "2026-11-30" });
    const all = { unit: "all", start: "2000-01-01", end: "2028-12-19" };
    expect(shiftPeriod(all, 1)).toBe(all);
  });
  it("orders reversed custom dates", () => {
    expect(customPeriod("2026-12-10", "2026-12-01")).toEqual({ unit: "custom", start: "2026-12-01", end: "2026-12-10" });
  });
  it("compares to the previous period or the same period last year", () => {
    const q = { unit: "quarter", start: "2026-10-01", end: "2026-12-31" };
    expect(comparePeriod(q, "previous").start).toBe("2026-07-01");
    expect(comparePeriod(q, "last_year")).toEqual({ unit: "quarter", start: "2025-10-01", end: "2025-12-31" });
    expect(comparePeriod(q, "none")).toBeNull();
  });
  it("labels periods in Hebrew", () => {
    expect(periodLabel({ unit: "month", start: "2026-12-01", end: "2026-12-31" }).title).toBe("דצמבר 2026");
    expect(periodLabel({ unit: "quarter", start: "2026-10-01", end: "2026-12-31" })).toEqual({ title: "רבעון 4", range: "אוקטובר עד דצמבר 2026" });
    expect(periodLabel({ unit: "custom", start: "2026-09-01", end: "2026-12-19" }).range).toBe("01/09/2026 עד 19/12/2026");
  });
});

describe("metrics", () => {
  const dec = { unit: "month", start: "2026-12-01", end: "2026-12-31" };

  it("counts what actually happened in the period", () => {
    const fd = applyFilters(fixture());
    const m = computePeriod(fd, dec, { today: TODAY });
    expect(m.held.ids.sort()).toEqual(["o1", "o2"]); // o9 בלי לקוח לא נספרת
    expect(m.planned.ids).toEqual(["o4"]);
    expect(m.unconfirmed.ids).toEqual(["o3"]);
    expect(m.cancelled.ids).toEqual(["o8"]);
    expect(m.newInquiries.value).toBe(6); // o2,o3,o4,o5,o6,o8
    expect(m.closeRate).toMatchObject({ value: 75, approved: 3, lost: 1 }); // o2,o3,o4 אושרו, o5 לא יצאה לפועל
    expect(m.revenue.value).toBe(2000); // התנדבות לא נספרת
    expect(m.rating).toMatchObject({ value: 5, count: 1 });
    expect(m.openPayments.ids).toEqual(["o1"]);
  });

  it("averages the days from opening to approval", () => {
    const fd = applyFilters(fixture());
    const m = computePeriod(fd, dec, { today: TODAY });
    // o2: 2 ימים, o3: יום אחד, o4: 4 ימים
    expect(m.timeToAssign.value).toBeCloseTo(2.3, 1);
  });

  it("applies filters to every number", () => {
    const fd = applyFilters(fixture(), { lecturer: "L1" });
    const m = computePeriod(fd, dec, { today: TODAY });
    expect(m.held.ids).toEqual(["o1"]);
    expect(fd.checks.map((c) => c.id)).toEqual(["c1", "c3"]);
    const byCat = computePeriod(applyFilters(fixture(), { category: "school" }), dec, { today: TODAY });
    expect(byCat.held.ids).toEqual(["o2"]);
    const paid = computePeriod(applyFilters(fixture(), { payType: "paid" }), dec, { today: TODAY });
    expect(paid.held.ids).toEqual(["o1"]);
  });

  it("knows which direction is good", () => {
    expect(delta("held", 5, 3)).toMatchObject({ diff: 2, pct: 67, tone: "good" });
    expect(delta("timeToAssign", 5, 3).tone).toBe("bad");
    expect(delta("timeToAssign", 2, 3).tone).toBe("good");
    expect(delta("held", 3, 3).tone).toBe("same");
    expect(delta("closeRate", null, 3)).toBeNull();
  });
});

describe("full report", () => {
  it("breaks cancelled lectures down by who cancelled (R3 not_held_reason)", () => {
    const data = fixture();
    data.opportunities.push(opp({ id: "o10", sales_status: "approved", operational_status: "not_held", not_held_reason: "client_cancelled", confirmed_datetime: "2026-12-09T10:00" }));
    const r = buildReport(data, { period: periodFromPreset("this_month", { today: TODAY }), today: TODAY });
    expect(r.metrics.cancelled.value).toBe(2);
    expect(r.cancelReasons).toEqual([
      { key: "", label: "לא צוין", ids: ["o8"], value: 1 },
      { key: "client_cancelled", label: "הלקוח ביטל", ids: ["o10"], value: 1 },
    ]);
  });

  it("treats 'no client charge' like volunteer for revenue, open payments and the pay filter", () => {
    const data = fixture();
    data.opportunities[0].no_client_charge = true; // o1
    const p = periodFromPreset("this_month", { today: TODAY });
    const r = buildReport(data, { period: p, today: TODAY });
    expect(r.metrics.revenue.value).toBe(0);
    expect(r.metrics.openPayments.value).toBe(0);
    const paid = buildReport(data, { period: p, today: TODAY, filters: { payType: "paid" } });
    expect(paid.metrics.held.value).toBe(0);
  });

  it("compares an ongoing month to the same number of days last month", () => {
    const r = buildReport(fixture(), { period: periodFromPreset("this_month", { today: TODAY }), today: TODAY });
    expect(r.ongoing).toBe(true);
    expect(r.compare.partial).toBe(true);
    expect(r.metrics.held.value).toBe(2);
    expect(r.metrics.held.prev).toBe(1); // o7 ב-5 בנובמבר, לפני ה-19
    expect(r.metrics.held.delta.tone).toBe("good");
    expect(r.unconfirmed.ids).toEqual(["o3"]);
    expect(r.summary).toContain("החודש התקיימו 2 הרצאות");
    expect(r.summary).toContain("ועוד אחת מתוכננת");
  });

  it("builds lecturer rows from availability requests and held lectures", () => {
    const r = buildReport(fixture(), { period: periodFromPreset("this_month", { today: TODAY }), today: TODAY });
    const dana = r.lecturers.find((x) => x.id === "L1");
    expect(dana).toMatchObject({ name: "דנה כהן", sent: 1, approved: 1, held: 1, responseHours: 5, rating: 5 }); // הטיוטה c3 לא נספרת
    const avi = r.lecturers.find((x) => x.id === "L2");
    expect(avi).toMatchObject({ sent: 1, declined: 1, held: 1, responseHours: 36 });
  });

  it("breaks down loss reasons and sources", () => {
    const r = buildReport(fixture(), { period: periodFromPreset("this_month", { today: TODAY }), today: TODAY });
    expect(r.loss).toEqual([{ key: "budget", label: "תקציב", ids: ["o5"], value: 1 }]);
    expect(r.sources.find((s) => s.key === "restart_website").value).toBe(1);
  });

  it("charts weeks for a month and months for a year", () => {
    expect(autoGrain({ start: "2026-12-01", end: "2026-12-31" })).toBe("week");
    expect(autoGrain({ start: "2026-01-01", end: "2026-12-31" })).toBe("month");
    expect(autoGrain({ start: "2020-01-01", end: "2026-12-31" })).toBe("quarter");
    expect(buckets({ start: "2026-01-01", end: "2026-12-31" }, "month")).toHaveLength(12);
    expect(buckets({ start: "2026-12-01", end: "2026-12-31" }, "week")).toHaveLength(5);
    const r = buildReport(fixture(), { period: periodFromPreset("this_year", { today: TODAY }), today: TODAY });
    const decBar = r.series[11];
    expect(decBar).toMatchObject({ held: 2, planned: 1 });
  });

  it("shows nothing for an empty system", () => {
    const r = buildReport({ opportunities: [], accounts: [], checks: [], feedback: [], lecturers: [] }, { period: periodFromPreset("this_month", { today: TODAY }), today: TODAY });
    expect(r.metrics.held.value).toBe(0);
    expect(r.metrics.closeRate.value).toBeNull();
    expect(r.summary).toContain("עוד לא התקיימו הרצאות");
  });
});

describe("formatting and export", () => {
  it("writes durations in plain Hebrew", () => {
    expect(formatDays(2)).toBe("יומיים");
    expect(formatDays(1)).toBe("יום אחד");
    expect(formatDays(6.5)).toBe("6.5 ימים");
    expect(formatHours(5)).toBe("5 שעות");
    expect(formatHours(36)).toBe("1.5 ימים");
  });

  it("exports a CSV that Excel opens in Hebrew and cannot run formulas", () => {
    const data = fixture();
    data.accounts[0].account_name = "=HYPERLINK(1)";
    const r = buildReport(data, { period: periodFromPreset("this_month", { today: TODAY }), today: TODAY });
    const csv = toCsv(r, lecturers);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("הרצאות שהתקיימו,2");
    expect(csv).toContain("'=HYPERLINK(1)");
    const rows = drillRows(r, ["o1"], lecturers);
    expect(rows[0]).toMatchObject({ org: "=HYPERLINK(1)", lecturer: "דנה כהן", lectureDay: "2026-12-03", amount: 2000 });
  });
});
