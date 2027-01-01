// שאלות הדוחות: משפט התשובה, "הצג לפי", סוג הגרף והמשפך.
import { describe, it, expect } from "vitest";
import { applyFilters } from "@/lib/reports";
import { metricContext, measure } from "@/lib/report-metrics";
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

  it("cancellations: out of all planned lectures, by reason, with the list of cancelled lectures", () => {
    const q = QUESTION_BY_ID.cancels;
    const s = q.summary(ctx(), DEC);
    expect([s.value, s.planned]).toEqual(["1", 2]);
    const a = answerOf(ctx(), DEC, { id: "cancels" });
    expect(a.by).toBe("cancelWhy");
    expect(a.visual.groups.map((g) => g.label)).toEqual(["הלקוח ביטל"]);
    expect(a.side.cancelled).toEqual([expect.objectContaining({ oppId: "o2", lecturer: "בלי מרצה", reason: "הלקוח ביטל", day: "2026-12-12" })]);
    expect(answerOf(ctx(), DEC, { id: "cancels", by: "cancelReason" }).by).toBe("cancelWhy");
  });

  it("cancellations by lecturer add up to every planned lecture, with no lecturer and not-yet-marked", () => {
    const c = ctx();
    const extra = [
      opp({ id: "x1", sales_status: "approved", operational_status: "cancelled", loss_reason: "budget", confirmed_datetime: "2026-12-14T10:00", assigned_lecturer_id: "L2" }),
      opp({ id: "x2", sales_status: "approved", operational_status: "assigned", confirmed_datetime: "2026-12-20T10:00", assigned_lecturer_id: "L2" }),
    ];
    const data = { ...c.fd, opportunities: [...c.fd.opportunities, ...extra] };
    const c2 = metricContext(data, [{ id: "L1", full_name: "דנה" }, { id: "L2", full_name: "אבי" }]);
    const s = QUESTION_BY_ID.cancels.summary(c2, DEC);
    const a = answerOf(c2, DEC, { id: "cancels", by: "lecturer" });
    expect(a.visual.legend.map((l) => l.label)).toEqual(["התקיימו", "בוטלו או לא התקיימו", "עוד לא סומנו"]);
    expect(a.visual.groups.reduce((t, g) => t + g.total, 0)).toBe(s.planned);
    expect(a.visual.groups.map((g) => g.label)).toEqual(["אבי", "דנה", "בלי מרצה"]);
    const why = answerOf(c2, DEC, { id: "cancels" });
    expect(why.visual.groups.map((g) => g.label).sort()).toEqual(["הלקוח ביטל", "תקציב"].sort());
  });

  it("all lecturers are shown, not only the top 12", () => {
    const lecturers = Array.from({ length: 15 }, (_, i) => ({ id: `L${i}`, full_name: `מרצה ${i}` }));
    const data = { accounts: [{ id: "a1" }], checks: [], feedback: [], logs: [], lecturers,
      opportunities: lecturers.map((l, i) => opp({ id: `o${i}`, sales_status: "approved", operational_status: "completed", confirmed_datetime: "2026-12-10T10:00", assigned_lecturer_id: l.id })) };
    const a = answerOf(metricContext(applyFilters(data), lecturers), DEC, { id: "cancels", by: "lecturer" });
    expect(a.visual.groups).toHaveLength(15);
  });

  it("an unknown 'show by' falls back to the question's default", () => {
    const a = answerOf(ctx(), DEC, { id: "lectures", by: "nonsense", kind: "nonsense" });
    expect([a.by, a.kind]).toEqual(["time", "columns"]);
  });
});

describe("report questions: reasons", () => {
  const data = () => ({
    accounts: [{ id: "a1" }],
    lecturers: [{ id: "L1", full_name: "דנה" }],
    opportunities: [opp({ id: "o1", requested_date: "2026-12-20" }), opp({ id: "o2" })],
    checks: [
      { id: "c1", opportunity_id: "o1", lecturer_id: "L1", availability_request_status: "unavailable", delivery_status: "sent", sent_at: "2026-12-02T10:00:00", decline_reason: "too_far", answer_kind: "unavailable" },
      { id: "c2", opportunity_id: "o2", lecturer_id: "L1", availability_request_status: "unavailable", delivery_status: "sent", sent_at: "2026-12-03T10:00:00" },
      // בקשה שבוטלה — סוג התשובה עדיין נספר.
      { id: "c3", opportunity_id: "o2", lecturer_id: "L1", availability_request_status: "cancelled", delivery_status: "sent", sent_at: "2026-12-03T10:00:00", responded_at: "2026-12-04T10:00:00", answer_kind: "withdrew" },
    ],
    feedback: [],
    logs: [
      { id: "l1", entity: "Opportunity", opportunity_id: "o1", created_date: "2026-12-21T08:00:00", changes: ["תאריך: \u206820/12/2026\u2069 ← \u206822/12/2026\u2069"], date_change_reason: "client_asked" },
      { id: "l2", entity: "Opportunity", opportunity_id: "o1", created_date: "2026-12-22T08:00:00", changes: ["שעה: \u206810:00\u2069 ← \u206811:00\u2069"], date_change_reason: "error_fix" },
      { id: "l3", entity: "Opportunity", opportunity_id: "o2", created_date: "2026-12-22T08:00:00", changes: ["שעה: \u206810:00\u2069 ← \u206812:00\u2069"] },
    ],
  });
  const c = () => { const d = data(); return metricContext(applyFilters(d), d.lecturers); };

  it("why lecturers couldn't: by reason, with ״לא צוין״ last", () => {
    const a = answerOf(c(), DEC, { id: "declines" });
    // כולל מרצה שחזר/ה בו/ה בבקשה שבוטלה אחר כך.
    expect(a.visual.groups.map((g) => [g.label, g.total])).toEqual([["רחוק מדי", 1], ["לא צוין", 2]]);
    expect(a.answer).toBe("3 פעמים מרצים לא יכלו. הסיבה הנפוצה: רחוק מדי");
    expect(a.side.rows.map((r) => r.label)).toEqual(expect.arrayContaining(["לא יכול/ה", "חזר/ה בו/ה"]));
  });

  it("the headline counts the same answers as the side panel", () => {
    const d = data();
    d.checks.push({ id: "c4", opportunity_id: "o2", lecturer_id: "L1", availability_request_status: "unavailable", delivery_status: "sent", sent_at: "2026-12-05T10:00:00", alt_datetime: "2026-12-30T10:00:00" });
    const a = answerOf(metricContext(applyFilters(d), d.lecturers), DEC, { id: "declines" });
    const side = Object.fromEntries(a.side.rows.map((r) => [r.label, Number(r.value)]));
    expect(side["הציע/ה מועד אחר"]).toBe(1);
    // ״לא יכלו״ = לא יכול/ה + חזר/ה בו/ה; הצעת מועד אחר לא נספרת.
    expect(a.visual.groups.reduce((t, g) => t + g.total, 0)).toBe(side["לא יכול/ה"] + side["חזר/ה בו/ה"]);
  });

  it("date changes: by who asked, without error fixes", () => {
    const a = answerOf(c(), DEC, { id: "dates" });
    expect(a.by).toBe("dateReason");
    expect(a.visual.groups.map((g) => [g.label, g.total])).toEqual([["הלקוח ביקש", 1], ["לא צוין", 1]]);
  });
});

describe("lecturers who could not", () => {
  it("each lecturer shows how many times they marked they could not, and on which inquiries", () => {
    const a = answerOf(ctx(), DEC, { id: "lecturers" });
    expect(a.side.title).toBe("מי סימן לא יכול/ה");
    expect(a.side.declined).toHaveLength(1);
    expect(a.side.declined[0]).toMatchObject({ lecturerId: "L2", name: "אבי" });
    expect(a.side.declined[0].items.map((i) => i.oppId)).toEqual(["o1"]);
    expect(a.side.rows.map((r) => r.label)).toEqual(["בקשות שנשלחו", "הציעו מועד אחר", "חזרו בהם"]);
  });
});

describe("data connection fixes", () => {
  const base = (over = {}) => ({ accounts: [{ id: "a1", account_name: "עמותה" }], checks: [], feedback: [], logs: [], lecturers: [{ id: "L1", full_name: "דנה" }, { id: "L2", full_name: "אבי" }], opportunities: [], ...over });
  const mk = (data) => metricContext(applyFilters(data), data.lecturers);
  const heldOpp = (id, more = {}) => opp({ id, sales_status: "approved", operational_status: "completed", confirmed_datetime: "2026-12-10T10:00", assigned_lecturer_id: "L1", ...more });

  it("'how many lectures' side shows cancellation reasons, from both fields", () => {
    const c = mk(base({ opportunities: [
      opp({ id: "c1", sales_status: "approved", operational_status: "cancelled", loss_reason: "budget", confirmed_datetime: "2026-12-11T10:00" }),
      opp({ id: "c2", sales_status: "approved", operational_status: "not_held", not_held_reason: "client_cancelled", confirmed_datetime: "2026-12-12T10:00" }),
    ] }));
    const a = answerOf(c, DEC, { id: "lectures" });
    expect(a.side.title).toBe("למה בוטלו");
    expect(a.side.rows.map((r) => r.label).sort()).toEqual(["הלקוח ביטל", "תקציב"].sort());
  });

  it("side lists show every reason, not only six", () => {
    const reasons = ["budget", "stopped_responding", "alternative_content", "ordered_internally", "bureaucracy", "mismatch", "client_cancelled", "opened_by_mistake"];
    const c = mk(base({ opportunities: reasons.map((r, i) => opp({ id: `l${i}`, sales_status: "did_not_happen", loss_reason: r, updated_date: "2026-12-05T08:00:00" })) }));
    expect(answerOf(c, DEC, { id: "inquiries" }).side.rows).toHaveLength(8);
  });

  it("every 'by lecturer' view shows all lecturers", () => {
    const lecturers = Array.from({ length: 15 }, (_, i) => ({ id: `L${i}`, full_name: `מרצה ${i}` }));
    const c = mk(base({ lecturers, opportunities: lecturers.map((l, i) => heldOpp(`o${i}`, { assigned_lecturer_id: l.id, quoted_amount: 2000, lecturer_fee: 800 })) }));
    for (const id of ["lectures", "pay"]) expect([id, answerOf(c, DEC, { id, by: "lecturer" }).visual.groups.length]).toEqual([id, 15]);
  });

  it("attendees come from Nir's held count, else the feedback form", () => {
    const c = mk(base({
      opportunities: [heldOpp("h1", { actual_attendees: 70 }), heldOpp("h2"), heldOpp("h3")],
      feedback: [{ opportunity_id: "h1", submitted_at: "2026-12-11T08:00:00", attendees_count: 50 }, { opportunity_id: "h2", submitted_at: "2026-12-11T08:00:00", attendees_count: 30 }],
    }));
    const a = answerOf(c, DEC, { id: "feedback" });
    expect(a.side.rows[0]).toMatchObject({ label: "סה״כ משתתפים", value: "100" });
    expect(a.side.rows[1].value).toBe("50");
  });

  it("held lectures without filled feedback are listed, with whether a form was sent", () => {
    const c = mk(base({
      opportunities: [heldOpp("h1"), heldOpp("h2", { assigned_lecturer_id: "L2" }), heldOpp("h3")],
      feedback: [{ opportunity_id: "h1", submitted_at: "2026-12-11T08:00:00" }, { opportunity_id: "h2", sent_at: "2026-12-11T08:00:00" }],
    }));
    const side = answerOf(c, DEC, { id: "feedback" }).side;
    expect(side.missing.map((r) => [r.oppId, r.lecturer, r.reason]).sort()).toEqual([["h2", "אבי", "נשלח, עוד לא מולא"], ["h3", "דנה", "לא נשלח משוב"]]);
    expect(side.missingTitle).toBe("התקיימו בלי משוב (2)");
  });

  it("withdrawals count both the lecturer's own change and what Nir recorded, once per request", () => {
    const c = mk(base({
      opportunities: [heldOpp("o1")],
      checks: [
        { id: "k1", opportunity_id: "o1", lecturer_id: "L1", availability_request_status: "unavailable", answer_kind: "withdrew", answered_by: "admin", delivery_status: "sent", sent_at: "2026-12-02T10:00:00", responded_at: "2026-12-20T10:00:00" },
        { id: "k2", opportunity_id: "o1", lecturer_id: "L2", availability_request_status: "unavailable", answer_kind: "withdrew", delivery_status: "sent", sent_at: "2026-12-02T10:00:00", responded_at: "2026-12-21T10:00:00" },
      ],
      logs: [{ id: "g1", entity: "AvailabilityCheck", record_id: "k2", opportunity_id: "o1", lecturer_id: "L2", actor_kind: "lecturer", changes: ["תשובה: יכול/ה ← לא יכול/ה"], created_date: "2026-12-21T10:00:00" }],
    }));
    expect(measure(c, "withdrawals", DEC).value).toBe(2);
  });

  it("planned lectures include approved ones with no lecturer yet, shown under 'no lecturer'", () => {
    const c = mk(base({ opportunities: [heldOpp("h1"), opp({ id: "p1", sales_status: "approved", operational_status: "coordinating", confirmed_datetime: "2026-12-20T10:00" })] }));
    expect(QUESTION_BY_ID.cancels.summary(c, DEC).planned).toBe(2);
    const a = answerOf(c, DEC, { id: "cancels", by: "lecturer" });
    expect(a.visual.groups.map((g) => g.label)).toEqual(["דנה", "בלי מרצה"]);
  });
});

describe("time from inquiry to approval", () => {
  const data = () => ({
    accounts: [{ id: "a1", account_category: "municipality", account_name: "עירייה" }, { id: "a2", account_category: "school", account_name: "בית ספר" }],
    lecturers: [{ id: "L1", full_name: "דנה" }], checks: [], feedback: [], logs: [],
    opportunities: [
      opp({ id: "p1", account_id: "a1", sales_status: "approved", created_date: "2026-12-01T08:00:00", approved_at: "2026-12-05T08:00:00", assigned_lecturer_id: "L1" }),
      opp({ id: "p2", account_id: "a2", sales_status: "approved", created_date: "2026-11-01T08:00:00", approved_at: "2026-12-11T08:00:00" }),
      opp({ id: "p3", account_id: "a1", sales_status: "approved", created_date: "2026-12-02T08:00:00", approved_at: "2026-12-12T08:00:00" }),
      opp({ id: "p4", sales_status: "new" }),
    ],
  });
  const c = () => metricContext(applyFilters(data()), data().lecturers);

  it("answers with the average and median days, over approved inquiries", () => {
    const a = answerOf(c(), DEC, { id: "approval" });
    expect(a.answer).toBe("בממוצע 18 ימים מפנייה לאישור (חציון 10), ב־3 פניות שאושרו");
  });

  it("breaks down by customer type and lecturer as averages", () => {
    const byCat = answerOf(c(), DEC, { id: "approval", by: "category" }).visual.groups;
    expect(Object.fromEntries(byCat.map((g) => [g.key, g.parts[0].value]))).toEqual({ municipality: 7, school: 40 });
    const byLect = answerOf(c(), DEC, { id: "approval", by: "lecturer" }).visual.groups;
    expect(byLect.map((g) => [g.label, g.parts[0].value])).toEqual([["דנה", 4], ["בלי מרצה", 25]]);
  });

  it("side shows how long it took, in buckets", () => {
    const side = answerOf(c(), DEC, { id: "approval" }).side;
    expect(side.rows.map((r) => [r.label, r.value])).toEqual([["עד שבוע", "1"], ["שבוע עד שבועיים", "1"], ["שבועיים עד חודש", "0"], ["יותר מחודש", "1"]]);
  });
});
