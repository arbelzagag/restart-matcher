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

function ctx(extra = {}, filters) {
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
  return metricContext(applyFilters(data, filters), data.lecturers);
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
    expect(READY_REPORTS[2].spec).toMatchObject({ metrics: ["revenue"], by: "time", split: "category", grain: "quarter" });
    expect(READY_REPORTS[2].preset).toBe("this_year");
  });
});


describe("previous period with no data at all", () => {
  const SEP = { unit: "month", start: "2026-09-01", end: "2026-09-30" };
  it("says so instead of showing an arrow", () => {
    const r = buildCustom(ctx(), DEC, { metrics: ["newInquiries"], by: "time" }, { prev: SEP, grain: "week" });
    expect(r.answerNote).toBe("אין נתונים לתקופה הקודמת");
    expect(r.side.rows[0].note).toBe("אין נתונים לתקופה הקודמת");
  });
  it("a measure we only started saving later has no data before that day", () => {
    const r = buildCustom(ctx(), DEC, { metrics: ["actions"], by: "time" }, { prev: NOV, grain: "week" });
    expect(r.answerNote).toBe("אין נתונים לתקופה הקודמת");
  });
  it("a filter that leaves the previous period empty is not 'no data'", () => {
    const r = buildCustom(ctx({}, { category: "school" }), DEC, { metrics: ["newInquiries"], by: "time" }, { prev: NOV, grain: "week" });
    expect(r.answerNote).not.toBe("אין נתונים לתקופה הקודמת");
  });
  it("a previous period that has data still compares (even when the value is 0)", () => {
    const r = buildCustom(ctx(), DEC, { metrics: ["rating"], by: "time" }, { prev: NOV, grain: "week" });
    expect(r.answerNote).toMatch(/מהתקופה הקודמת$/);
  });
  it("main screen headline says there is nothing to compare to", async () => {
    const { buildReport } = await import("@/lib/reports");
    const data = { accounts: [{ id: "a1" }], lecturers: [], checks: [], feedback: [], logs: [], opportunities: [held({ id: "x", confirmed_datetime: "2026-12-10T10:00", created_date: "2026-12-01T08:00:00" })] };
    const r = buildReport(data, { period: DEC, today: "2026-12-31" });
    expect(r.compare.noData).toBe(true);
    expect(r.metrics.held.delta).toBe(null);
    expect(r.summary).toContain("אין נתונים לתקופה הקודמת להשוואה");
    expect(r.summary).not.toContain("יותר מאשר");
  });
});

describe("closed inquiries: same count as the home card", () => {
  it("closedOfNew counts inquiries opened in the period that closed (like the funnel), closed counts by approval day", async () => {
    const { QUESTION_BY_ID } = await import("@/lib/report-questions");
    const c = ctx({ opportunities: [
      opp({ id: "n1", sales_status: "approved", approved_at: "2026-12-04T08:00:00", created_date: "2026-12-02T08:00:00" }),
      opp({ id: "n2", created_date: "2026-12-03T08:00:00" }),
      opp({ id: "old", sales_status: "approved", approved_at: "2026-12-05T08:00:00", created_date: "2026-11-20T08:00:00" }),
    ] });
    const card = QUESTION_BY_ID.inquiries.summary(c, DEC);
    const r = buildCustom(c, DEC, READY_REPORTS.find((x) => x.id === "closed_by_source").spec);
    expect(r.side.rows.map((x) => x.value)).toEqual([String(c.fd.opportunities.filter((o) => o.created_date >= "2026-12").length), card.value]);
    expect(card.value).toBe("1");
    expect(buildCustom(c, DEC, { metrics: ["closed"], by: "" }).side.rows[0].value).toBe("2");
  });
});

describe("over time, split inside each period", () => {
  const YEAR = { unit: "year", start: "2026-01-01", end: "2026-12-31" };
  it("revenue by client type in every quarter, side by side in each quarter", () => {
    const r = buildCustom(ctx(), YEAR, READY_REPORTS.find((x) => x.id === "revenue_by_category_q").spec);
    expect(r.visual.groups).toHaveLength(4);
    expect(r.visual.legend.map((l) => l.label).sort()).toEqual(["בית ספר", "חברה", "עירייה"].sort());
    expect(r.visual.groups.map((g) => g.total)).toEqual([0, 0, 0, 3000]);
    expect(r.visual.groups[3].parts.map((p) => p.value)).toEqual([1000, 1000, 1000]);
    expect(r.money).toBe(true);
  });
  it("hiding and merging apply inside every period too", () => {
    const base = { metrics: ["held"], by: "time", split: "category", grain: "quarter" };
    const YEARp = { unit: "year", start: "2026-01-01", end: "2026-12-31" };
    const all = buildCustom(ctx(), YEARp, base);
    expect(all.visual.groups[3].total).toBe(3);
    const hid = buildCustom(ctx(), YEARp, { ...base, hidden: ["municipality"] });
    expect(hid.visual.groups[3].total).toBe(2);
    const merged = buildCustom(ctx(), YEARp, { ...base, merge: { municipality: "ציבורי", school: "ציבורי" } });
    expect(merged.visual.legend.map((l) => l.label)).toEqual(["ציבורי", "חברה"]);
    expect(merged.visual.groups[3].parts.find((p) => p.label === "ציבורי").value).toBe(2);
  });
  it("a split only fits one measure over time", () => {
    expect(sanitizeSpec({ metrics: ["held", "newInquiries"], by: "time", split: "category" }).split).toBe("");
    expect(sanitizeSpec({ metrics: ["held"], by: "lecturer", split: "category" }).split).toBe("");
    expect(sanitizeSpec({ metrics: ["held"], by: "time", split: "category", grain: "decade" })).toMatchObject({ split: "category", grain: "auto" });
  });
});

describe("who recorded the answer", () => {
  it("an answer with no answered_by (older records) is 'unknown', not guessed", () => {
    const checks = [
      { id: "c1", opportunity_id: "o4", lecturer_id: "L1", availability_request_status: "available", delivery_status: "sent", sent_at: "2026-12-03T08:00:00", responded_at: "2026-12-04T08:00:00", answered_by: "admin" },
      { id: "c2", opportunity_id: "o4", lecturer_id: "L2", availability_request_status: "available", delivery_status: "sent", sent_at: "2026-12-03T08:00:00", responded_at: "2026-12-04T08:00:00" },
    ];
    const r = buildCustom(ctx({ checks }), DEC, { metrics: ["answers"], by: "answeredBy" });
    expect(r.visual.groups.map((g) => [g.label, g.total])).toEqual([["ניר (בשם המרצה או בשיבוץ ישיר)", 1], ["לא ידוע", 1]]);
    expect(r.notes).toContain("1 תשובות הן מלפני שהמערכת שמרה מי ענה, ולכן מסומנות ״לא ידוע״.");
  });
  it("open inquiries by stage opens on 'since ever' so every open inquiry counts", () => {
    expect(READY_REPORTS.find((x) => x.id === "open_by_stage").preset).toBe("all");
  });
});

describe("estimates and late-starting data are said on the report", () => {
  it("lecturer fee from the payment split is marked as an estimate", () => {
    const r = buildCustom(ctx(), DEC, { metrics: ["lecturerDue"], by: "lecturer" });
    expect(r.notes.some((t) => t.startsWith("״מגיע למרצים״: ב־2 מתוך 2 הרצאות"))).toBe(true);
    const c = ctx({ opportunities: [held({ id: "f", confirmed_datetime: "2026-12-10T10:00", lecturer_fee: 400 })] });
    expect(buildCustom(c, DEC, { metrics: ["lecturerDue"], by: "lecturer" }).notes).toEqual([]);
  });
  it("activity-log measures say they start on 19/12", () => {
    const r = buildCustom(ctx(), DEC, { metrics: ["actions"], by: "actor" });
    expect(r.notes[0]).toContain("הנתונים מתחילים ב־19/12/2026");
    const late = { unit: "custom", start: "2026-12-20", end: "2026-12-27" };
    expect(buildCustom(ctx(), late, { metrics: ["actions"], by: "actor" }).notes).toEqual([]);
  });
  it("inquiry reports carry no estimate notes; completion day still says it is estimated", () => {
    const c = ctx({ opportunities: [
      opp({ id: "l", sales_status: "did_not_happen", updated_date: "2026-12-09T08:00:00" }),
      held({ id: "p", confirmed_datetime: "2026-12-10T10:00", client_payment_status: "paid", updated_date: "2026-12-11T08:00:00" }),
    ] });
    expect(buildCustom(c, DEC, { metrics: ["lost"], by: "time" }).notes).toEqual([]);
    expect(buildCustom(c, DEC, { metrics: ["newInquiries", "closed", "lost"], by: "source" }).notes).toEqual([]);
    expect(buildCustom(c, DEC, { metrics: ["closedPaid"], by: "time" }).notes[0]).toContain("ב־1 מתוך 1 פניות יום ההשלמה משוער");
  });
  it("the question screens carry the same notes", async () => {
    const { answerOf } = await import("@/lib/report-questions");
    const a = answerOf(ctx(), DEC, { id: "pay" });
    expect(a.notes.some((t) => t.startsWith("״מגיע למרצים״"))).toBe(true);
    for (const by of ["stage", "time", "category", "source"]) expect(answerOf(ctx(), DEC, { id: "inquiries", by }).notes).toEqual([]);
    const d = answerOf(ctx(), DEC, { id: "dates" });
    expect(d.notes.join(" ")).toContain("19/12/2026");
  });
});

describe("how many lecturers joined", () => {
  const lecturers = [
    { id: "L1", full_name: "דנה", lecturer_stage: "active", created_date: "2026-12-03T08:00:00" },
    { id: "L2", full_name: "אבי", lecturer_stage: "onboarding", created_date: "2026-12-04T08:00:00" },
    { id: "L3", full_name: "גיל", lecturer_stage: "onboarding", created_date: "2026-12-05T08:00:00" },
  ];
  const c = () => metricContext(applyFilters({ accounts: [], opportunities: [], checks: [], feedback: [], logs: [], lecturers }), lecturers);
  it("says the number once", async () => {
    const { answerOf } = await import("@/lib/report-questions");
    const a = answerOf(c(), DEC, { id: "joined" });
    expect(a.answer).toBe("3 מרצים הצטרפו, ו־0 אישרו את מסמכי ההסכמה");
    const one = { ...DEC, start: "2026-12-03", end: "2026-12-03" };
    expect(answerOf(c(), one, { id: "joined" }).answer.startsWith("מרצה אחד הצטרף")).toBe(true);
  });
  it("lists the lecturers behind the numbers by stage, with no activity-log note", async () => {
    const { answerOf } = await import("@/lib/report-questions");
    const a = answerOf(c(), DEC, { id: "joined" });
    expect(a.side.title).toBe("המרצים שהצטרפו");
    expect(a.side.rows.map((r) => [r.label, r.value])).toEqual([["אבי", "בקליטה"], ["גיל", "בקליטה"], ["דנה", "פעיל"]]);
    expect(a.side.rows[0].lecturerId).toBe("L2");
    expect(a.side.groups.map((g) => [g.label, g.rows.map((r) => r.label)])).toEqual([["בקליטה", ["אבי", "גיל"]], ["פעיל", ["דנה"]]]);
    expect(a.notes).toEqual([]);
  });
  it("a bar opens the lecturers behind it, by stage", async () => {
    const { answerOf, peopleDrill } = await import("@/lib/report-questions");
    const a = answerOf(c(), DEC, { id: "joined" });
    expect(a.noDrill).toBe(false);
    const part = a.visual.groups.find((g) => g.label === "בקליטה").parts[0];
    expect(part.answers.kind).toBe("people");
    expect(peopleDrill(c(), part.answers.events).map((g) => [g.label, g.rows.map((r) => r.label)])).toEqual([["בקליטה", ["אבי", "גיל"]]]);
  });
  it("cancellations headline says the number once", async () => {
    const { answerOf } = await import("@/lib/report-questions");
    const cc = ctx({ opportunities: [opp({ id: "x1", operational_status: "cancelled", sales_status: "approved", confirmed_datetime: "2026-12-10T10:00" }), opp({ id: "x2", operational_status: "cancelled", sales_status: "approved", confirmed_datetime: "2026-12-11T10:00" })] });
    expect(answerOf(cc, DEC, { id: "cancels" }).answer).toMatch(/^2 הרצאות בוטלו מתוך/);
  });
});

describe("answers list opens by lecturer", () => {
  it("groups answers under each lecturer, most answers first, with the reason", async () => {
    const { answerOf, answerDrill } = await import("@/lib/report-questions");
    const checks = [
      { id: "a1", opportunity_id: "o4", lecturer_id: "L1", availability_request_status: "unavailable", delivery_status: "sent", sent_at: "2026-12-03T08:00:00", responded_at: "2026-12-04T08:00:00", answer_kind: "unavailable", decline_reason: "too_far" },
      { id: "a2", opportunity_id: "o5", lecturer_id: "L1", availability_request_status: "unavailable", delivery_status: "sent", sent_at: "2026-12-03T08:00:00", responded_at: "2026-12-04T08:00:00", answer_kind: "unavailable" },
      { id: "a3", opportunity_id: "o4", lecturer_id: "L2", availability_request_status: "unavailable", delivery_status: "sent", sent_at: "2026-12-03T08:00:00", responded_at: "2026-12-04T08:00:00", answer_kind: "unavailable" },
    ];
    const c = ctx({ checks });
    const a = answerOf(c, DEC, { id: "lecturers", by: "time" });
    const part = a.visual.groups.flatMap((g) => g.parts).find((p) => p.label === "לא יכלו" && p.value);
    expect(part.answers.events).toHaveLength(3);
    expect(part.answers.kind).toBe("answers");
    const d = answerDrill(c, part.answers.events, c.accounts);
    expect(d.map((L) => [L.name, L.items.length])).toEqual([["דנה", 2], ["אבי", 1]]);
    expect(d[0].items.map((i) => i.reason).sort()).toEqual(["לא צוין", "רחוק מדי"].sort());
  });
});

describe("builder: lecturers joined bars open the lecturers", () => {
  it("every bar carries the lecturers behind it", () => {
    const lecturers = [{ id: "L1", full_name: "אבי", lecturer_stage: "active", created_date: "2026-12-03" }, { id: "L2", full_name: "דנה", lecturer_stage: "onboarding", created_date: "2026-12-10" }];
    const ctx = metricContext(applyFilters({ accounts: [], opportunities: [], checks: [], feedback: [], logs: [], lecturers }), lecturers);
    const r = buildCustom(ctx, DEC, { metrics: ["lecturersJoined"], by: "time", kind: "bars" });
    const parts = r.visual.groups.flatMap((g) => g.parts).filter((p) => p.value > 0);
    expect(parts.length).toBeGreaterThan(0);
    for (const p of parts) expect(p.answers.kind).toBe("people");
    expect(parts.flatMap((p) => p.answers.events.map((e) => e.lecturerId)).sort()).toEqual(["L1", "L2"]);
  });
});
