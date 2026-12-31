// שאלות הדוחות — כל דוח במסך הוא שאלה במילים פשוטות ("כמה הרצאות היו?"), עם תשובה במשפט,
// תמונה אחת, ואפשרות לשנות במקום: "הצג לפי" (זמן, מרצה, סוג לקוח...) וסוג הגרף.
// החישובים עצמם מגיעים מ-report-metrics (measure / measureSeries); כאן רק מחליטים מה להציג ואיך.
import { labelOf } from "@/lib/enum-labels";
import { reasonLabel } from "@/lib/answer-reasons";
import { lectureDayOf, formatMoney, plural, dayOf, inRange, isHeld, isLost } from "@/lib/reports";
import { METRICS, BREAKDOWNS, drillOf as answersOf, reportNotes, measure, measureSeries, pct } from "@/lib/report-metrics";

export const LOG_SINCE = "19/12/2026";
// מאז נשמרות הסיבות (למה לא יכלו, מי ביקש לשנות מועד) וסוג התשובה.
export const REASONS_SINCE = "28/12/2026";

// צבעים עם משמעות: טורקיז = קרה / טוב, אלמוג = בוטל / לא, ענבר = ממתין, תכלת = נכנס.
export const COLORS = { done: "#00717a", deep: "#00525a", soft: "#7cc4c9", light: "#a8dade", bad: "#e8836b", badSoft: "#f3b9a8", wait: "#f2b84b", neutral: "#c9d4d6" };

const n = (v) => Number(v || 0).toLocaleString("he-IL");
const share = (a, b) => (b ? ` (${pct(a, b)}%)` : "");

// "הצג לפי": time = לאורך זמן; אחרת — מפתח מ-BREAKDOWNS.
export const BY_LABELS = { time: "זמן", lecturer: "מרצה", category: "סוג לקוח", source: "מקור", format: "פורמט", payType: "תשלום", cancelReason: "מי ביטל", cancelWhy: "סיבה", lossReason: "סיבה", afterAssignment: "לפני / אחרי שיבוץ", dateReason: "מי ביקש", declineReason: "סיבה", answerKind: "סוג תשובה", actor: "מי ביצע", stage: "שלב" };
export const KIND_LABELS = { columns: "עמודות", rows: "פסים", funnel: "משפך" };

// ---------- הפיכת מדדים לתמונה ----------

// עמודות / פסים: כל קבוצה (חודש, מרצה...) עם חלקים צבעוניים, ולכל חלק הרשומות שמאחוריו.

function grouped(ctx, period, series, by, { grain, yearStart, money, avg, all = false } = {}) {
  const val = (x) => (money ? x.sum : avg ? (x.value ? Math.round((x.sum / x.value) * 10) / 10 : 0) : x.value);
  if (by === "time") {
    return measureSeries(ctx, series.map((s) => s.metric), period, grain, yearStart).map((b) => ({
      key: b.start,
      label: b.label,
      parts: series.map((s) => ({ label: s.label, color: s.color, value: val(b.values[s.metric]), ids: b.values[s.metric].ids, answers: answersOf(s.metric, b.values[s.metric]) })),
    }));
  }
  const groups = new Map();
  series.forEach((s, i) => {
    for (const g of measure(ctx, s.metric, period, { breakdown: by }).groups) {
      const row = groups.get(g.key) || groups.set(g.key, { key: g.key, label: g.label, parts: series.map((x) => ({ label: x.label, color: x.color, value: 0, ids: [] })) }).get(g.key);
      row.parts[i] = { label: s.label, color: s.color, value: val(g), ids: g.ids, answers: answersOf(s.metric, g) };
    }
  });
  return [...groups.values()]
    .map((r) => ({ ...r, total: r.parts.reduce((t, p) => t + p.value, 0) }))
    .sort((a, b) => (a.key === "") - (b.key === "") || b.total - a.total || a.label.localeCompare(b.label, "he"))
    .slice(0, all || by === "lecturer" ? Infinity : 12);
}

const withTotals = (groups) => groups.map((g) => ({ ...g, total: g.parts.reduce((t, p) => t + p.value, 0), ids: [...new Set(g.parts.flatMap((p) => p.ids))] }));

// כל הערכים שיש להם לפחות מקרה אחד, מהנפוץ לנדיר (״לא צוין״ בסוף).
const sideFrom = (m, { money } = {}) => m.groups.filter((g) => g.value > 0).map((g) => ({ label: g.label, value: money ? formatMoney(g.sum) : n(g.value), ids: g.ids }));

// ---------- השאלות ----------

const lectures = {
  id: "lectures",
  title: "כמה הרצאות היו?",
  home: true,
  bys: ["time", "lecturer", "category", "format"],
  kinds: ["columns", "rows"],
  info: "הרצאות נספרות לפי תאריך ההרצאה. הרצאה שמועדה עבר ועוד לא סומנה ״התקיימה״ או ״בוטלה״ לא נספרת.",
  summary(ctx, period) {
    const held = measure(ctx, "held", period);
    const scheduled = measure(ctx, "scheduled", period);
    return { value: n(held.value), unit: "התקיימו", ids: held.ids, scheduled: scheduled.value };
  },
  answer(ctx, period) {
    const held = measure(ctx, "held", period).value;
    const cancelled = measure(ctx, "cancelled", period).value;
    return `${held === 1 ? "התקיימה הרצאה אחת" : `התקיימו ${n(held)} הרצאות`}${cancelled ? `, ו־${n(cancelled)} בוטלו או לא התקיימו` : ""}`;
  },
  series: [{ metric: "held", label: "התקיימו", color: COLORS.done }, { metric: "cancelled", label: "בוטלו או לא התקיימו", color: COLORS.bad }],
  side(ctx, period) {
    return { title: "למה בוטלו", rows: sideFrom(measure(ctx, "cancelled", period, { breakdown: "cancelWhy" })), empty: "אף הרצאה לא בוטלה" };
  },
};

// משפך: מהפניות שנכנסו בתקופה — כמה נסגרו, כמה התקיימו, כמה לא יצאו לפועל.
function inquiryFunnel(ctx, period) {
  const fresh = ctx.fd.opportunities.filter((o) => inRange(dayOf(o.created_date), period));
  const closed = fresh.filter((o) => o.sales_status === "approved");
  const held = closed.filter(isHeld);
  const lost = fresh.filter(isLost);
  const ids = (list) => list.map((o) => o.id);
  return [
    { key: "in", label: "נכנסו", value: fresh.length, ids: ids(fresh), color: COLORS.light },
    { key: "closed", label: "נסגרו", value: closed.length, ids: ids(closed), color: COLORS.done },
    { key: "held", label: "התקיימו", value: held.length, ids: ids(held), color: COLORS.deep },
    { key: "lost", label: "לא יצאו לפועל", value: lost.length, ids: ids(lost), color: COLORS.bad, aside: true },
  ];
}

const inquiries = {
  id: "inquiries",
  title: "כמה פניות נסגרו, ומתוך כמה?",
  home: true,
  bys: ["stage", "time", "category", "source"],
  defaultBy: "stage",
  kinds: ["funnel", "columns", "rows"],
  info: "המשפך עוקב אחרי הפניות שנכנסו בתקופה: כמה מהן נסגרו (הלקוח אישר) וכמה כבר התקיימו. בחלוקה לאורך זמן, כל מספר נספר ביום שבו קרה.",
  funnel: inquiryFunnel,
  summary(ctx, period) {
    const f = inquiryFunnel(ctx, period);
    return { value: n(f[1].value), unit: `מתוך ${n(f[0].value)} פניות`, ids: f[1].ids, funnel: f.slice(0, 3) };
  },
  answer(ctx, period) {
    const f = inquiryFunnel(ctx, period);
    return f[0].value ? `${n(f[1].value)} פניות נסגרו מתוך ${n(f[0].value)} שנכנסו${share(f[1].value, f[0].value)}` : "לא נכנסו פניות בתקופה הזו";
  },
  series: [{ metric: "newInquiries", label: "נכנסו", color: COLORS.light }, { metric: "closed", label: "נסגרו", color: COLORS.done }, { metric: "lost", label: "לא יצאו לפועל", color: COLORS.bad }],
  side(ctx, period) {
    return { title: "למה פניות לא יצאו לפועל", rows: sideFrom(measure(ctx, "lost", period, { breakdown: "lossReason" })), empty: "אין פניות שלא יצאו לפועל" };
  },
};

const lecturers = {
  id: "lecturers",
  title: "מה ענו המרצים?",
  home: true,
  bys: ["lecturer", "time"],
  defaultBy: "lecturer",
  kinds: ["rows", "columns"],
  info: "בקשות זמינות שנשלחו בתקופה, בלי טיוטות. ״חזרו בהם״ = אמרו שיכולים ואחר כך ביטלו, נספר מ־" + LOG_SINCE + ".",
  summary(ctx, period) {
    const asked = measure(ctx, "asked", period).value;
    const parts = [["available", "יכלו", COLORS.done], ["unavailable", "לא יכלו", COLORS.bad], ["noReply", "לא ענו", COLORS.wait]]
      .map(([id, label, color]) => { const m = measure(ctx, id, period); return { label, color, value: m.value, ids: m.ids }; });
    return { value: asked ? `${pct(parts[0].value, asked)}%` : "—", unit: asked ? `אמרו שיכולים, מתוך ${n(asked)} בקשות` : "לא נשלחו בקשות", ids: measure(ctx, "asked", period).ids, parts };
  },
  answer(ctx, period) {
    const asked = measure(ctx, "asked", period).value;
    const yes = measure(ctx, "available", period).value;
    return asked ? `${n(yes)} מתוך ${n(asked)} בקשות קיבלו ״יכול/ה״${share(yes, asked)}` : "לא נשלחו בקשות זמינות בתקופה הזו";
  },
  series: [{ metric: "available", label: "יכלו", color: COLORS.done }, { metric: "unavailable", label: "לא יכלו", color: COLORS.bad }, { metric: "noReply", label: "עוד לא ענו", color: COLORS.wait }],
  noteMetrics: ["withdrawals"],
  side(ctx, period) {
    const row = (id, label) => { const m = measure(ctx, id, period); return { label, value: n(m.value), ids: m.ids }; };
    // ליד כל מרצה: כמה פעמים סימן/ה ״לא יכול/ה״ (כולל מי שאמר/ה שיכול/ה וחזר/ה בו), ועל אילו פניות.
    const declined = answerDrill(ctx, measure(ctx, "unavailable", period).events || [], ctx.accounts);
    return {
      title: "מי סימן לא יכול/ה", declined, empty: "אף מרצה לא סימן שלא יכול",
      moreTitle: "מה עוד קרה", rows: [row("asked", "בקשות שנשלחו"), row("altProposed", "הציעו מועד אחר"), row("withdrawals", "חזרו בהם")],
    };
  },
};

const cancels = {
  id: "cancels",
  title: "כמה בוטלו, ולמה?",
  home: true,
  bys: ["cancelWhy", "lecturer", "time", "category"],
  defaultBy: "cancelWhy",
  kinds: ["rows", "columns"],
  allGroups: true,
  info: "הרצאות שבוטלו או לא התקיימו, מתוך כל ההרצאות שמועדן בתקופה (כולל משובצות שעוד לא סומנו). הסיבה היא מה שנבחר בסגירת הפנייה.",
  planned(ctx, period) {
    return ["held", "cancelled", "scheduled"].reduce((t, id) => t + measure(ctx, id, period).value, 0);
  },
  summary(ctx, period) {
    const c = measure(ctx, "cancelled", period, { breakdown: "cancelWhy" });
    const planned = cancels.planned(ctx, period);
    const top = c.groups.find((g) => g.key);
    return { value: n(c.value), count: c.value, unit: `מתוך ${n(planned)} הרצאות שתוכננו`, ids: c.ids, planned, groups: c.groups, note: top ? `הכי הרבה: ${top.label}` : "" };
  },
  answer(ctx, period) {
    const c = measure(ctx, "cancelled", period).value;
    const planned = cancels.planned(ctx, period);
    return c ? `${plural(c, "הרצאה אחת בוטלה", "הרצאות בוטלו")} מתוך ${n(planned)} שתוכננו${share(c, planned)}` : "אף הרצאה לא בוטלה בתקופה הזו";
  },
  // בחלוקה לפי סיבה — רק הביטולים; בשאר — כל ההרצאות שתוכננו, כך שהגרף מסתכם למספר שבכותרת.
  seriesFor: (by) => (by === "cancelWhy" ? [{ metric: "cancelled", label: "בוטלו", color: COLORS.bad }] : [...lectures.series, { metric: "scheduled", label: "עוד לא סומנו", color: COLORS.wait }]),
  side(ctx, period) {
    const evs = measure(ctx, "cancelled", period).events || [];
    const rows = evs
      .map((e) => {
        const o = ctx.oppById.get(e.oppId) || {};
        const why = BREAKDOWNS.cancelWhy.key(e, ctx);
        return {
          key: e.oppId, oppId: e.oppId,
          label: ctx.accounts.get(o.account_id)?.account_name || o.opportunity_title || "פנייה",
          day: lectureDayOf(o) || e.day,
          lecturer: ctx.lecturerName.get(e.lecturerId) || "בלי מרצה",
          reason: why ? BREAKDOWNS.cancelWhy.name(why) : "לא צוין",
        };
      })
      .sort((a, b) => (b.day || "").localeCompare(a.day || ""));
    return { title: "ההרצאות שבוטלו", cancelled: rows, rows: [], empty: "אף הרצאה לא בוטלה" };
  },
};

const dates = {
  id: "dates",
  title: "כמה שינו מועד?",
  bys: ["dateReason", "afterAssignment", "time", "actor"],
  defaultBy: "dateReason",
  kinds: ["rows", "columns"],
  info: `שינוי של תאריך או שעה שכבר נקבעו (הקביעה הראשונה לא נספרת, וגם לא ״תיקון טעות״). נספר מ־${LOG_SINCE}. ״מי ביקש״ נשמר מ־${REASONS_SINCE}; שינויים מלפני כן או ממאנדי — ״לא צוין״. ״מי ביצע״ = מי עדכן במערכת.`,
  answer(ctx, period) {
    const d = measure(ctx, "dateChanges", period, { breakdown: "afterAssignment" });
    const after = d.groups.find((g) => g.key === "after")?.value || 0;
    return d.value ? `${n(d.value)} שינויי מועד, ${n(after)} מהם אחרי ששובץ מרצה` : "לא היו שינויי מועד בתקופה הזו";
  },
  series: [{ metric: "dateChanges", label: "שינויי מועד", color: COLORS.wait }],
  noteBys: ["dateReason"],
  side(ctx, period) {
    const d = measure(ctx, "dateChanges", period, { breakdown: "afterAssignment" });
    return { title: "לפני או אחרי שיבוץ", rows: sideFrom(d), empty: "אין שינויים" };
  },
};

const declines = {
  id: "declines",
  title: "למה מרצים לא יכלו?",
  bys: ["declineReason", "lecturer", "time"],
  defaultBy: "declineReason",
  kinds: ["rows", "columns"],
  info: `תשובות ״לא יכול/ה״ או ״חזר/ה בו/ה״ (בלי הצעת מועד אחר) שניתנו בתקופה, גם אם הבקשה בוטלה אחר כך. הסיבה לא חובה, ונשמרת מ־${REASONS_SINCE}; בלי סיבה — ״לא צוין״.`,
  answer(ctx, period) {
    const d = measure(ctx, "declined", period, { breakdown: "declineReason" });
    const named = d.groups.filter((g) => g.key);
    // ״הנפוצה״ רק כשסיבה אחת באמת בולטת (לא תיקו).
    const top = named[0] && (!named[1] || named[0].value > named[1].value) ? named[0] : null;
    if (!d.value) return "אף מרצה לא סימן ״לא יכול/ה״ בתקופה הזו";
    return `${n(d.value)} פעמים מרצים לא יכלו${top ? `. הסיבה הנפוצה: ${top.label}` : ""}`;
  },
  series: [{ metric: "declined", label: "לא יכלו", color: COLORS.bad }],
  noteBys: ["declineReason", "answerKind"],
  side(ctx, period) {
    return { title: "איך ענו המרצים", rows: sideFrom(measure(ctx, "answers", period, { breakdown: "answerKind" })), empty: "אין תשובות" };
  },
};

const pay = {
  id: "pay",
  title: "כמה מגיע למרצים?",
  bys: ["lecturer", "time"],
  defaultBy: "lecturer",
  kinds: ["rows", "columns"],
  money: true,
  info: "לכל הרצאה שהתקיימה: מה שניר קבע למרצה, ואם לא נקבע — לפי מפתח התשלומים שבהגדרות.",
  answer(ctx, period) {
    const due = measure(ctx, "lecturerDue", period).sum;
    const paid = measure(ctx, "lecturerPaid", period).sum;
    return due ? `מגיע למרצים ${formatMoney(due)}: שולם ${formatMoney(paid)}, נשאר ${formatMoney(due - paid)}` : "אין תשלומים למרצים בתקופה הזו";
  },
  series: [{ metric: "lecturerPaid", label: "שולם", color: COLORS.done }, { metric: "lecturerOpen", label: "עוד לא שולם", color: COLORS.wait }],
  noteMetrics: ["closedPaid"],
  side(ctx, period) {
    const rev = measure(ctx, "revenue", period);
    const closed = measure(ctx, "closedPaid", period);
    return { title: "הכנסות", rows: [{ label: "מהרצאות שהתקיימו", value: formatMoney(rev.sum), ids: rev.ids }, { label: "פניות שהושלמו", value: n(closed.value), ids: closed.ids }] };
  },
};

const feedback = {
  id: "feedback",
  title: "כמה משובים מולאו?",
  bys: ["time", "lecturer", "category"],
  kinds: ["columns", "rows"],
  info: "משובים שנשלחו ללקוחות אחרי ההרצאה, וכמה מהם מולאו. משתתפים: המספר שניר מילא כשסימן ״התקיימה״, ואם חסר — מטופס המשוב.",
  answer(ctx, period) {
    const sent = measure(ctx, "feedbackSent", period).value;
    const filled = measure(ctx, "feedbackFilled", period).value;
    return sent ? `${n(filled)} משובים מולאו מתוך ${n(sent)} שנשלחו${share(filled, sent)}` : "לא נשלחו משובים בתקופה הזו";
  },
  series: [{ metric: "feedbackFilled", label: "מולאו", color: COLORS.done }, { metric: "feedbackSent", label: "נשלחו", color: COLORS.light }],
  side(ctx, period) {
    const a = measure(ctx, "attendees", period);
    const withA = a.events.filter((e) => e.hasAttendees).length;
    // הרצאות שהתקיימו בתקופה ואין להן משוב שמולא — כדי לראות ממי עוד לא התקבל.
    const fb = new Map();
    for (const f of ctx.fd.feedback) {
      const cur = fb.get(f.opportunity_id) || {};
      fb.set(f.opportunity_id, { sent: cur.sent || !!(f.sent_at || f.submitted_at), filled: cur.filled || !!f.submitted_at });
    }
    const missing = measure(ctx, "held", period).events
      .filter((e) => !fb.get(e.oppId)?.filled)
      .map((e) => {
        const o = ctx.oppById.get(e.oppId) || {};
        return {
          key: e.oppId, oppId: e.oppId, day: lectureDayOf(o) || e.day,
          label: ctx.accounts.get(o.account_id)?.account_name || o.opportunity_title || "פנייה",
          lecturer: ctx.lecturerName.get(o.assigned_lecturer_id) || "בלי מרצה",
          reason: fb.get(e.oppId)?.sent ? "נשלח, עוד לא מולא" : "לא נשלח משוב",
        };
      })
      .sort((x, y) => String(y.day).localeCompare(String(x.day)));
    return {
      title: "משתתפים", rows: [{ label: "סה״כ משתתפים", value: n(a.sum), ids: a.ids }, { label: "ממוצע בהרצאה", value: withA ? n(Math.round(a.sum / withA)) : "—", ids: a.ids }],
      missingTitle: `התקיימו בלי משוב (${n(missing.length)})`, missing,
    };
  },
};

const joined = {
  id: "joined",
  title: "כמה מרצים הצטרפו?",
  bys: ["stage", "time"],
  defaultBy: "stage",
  kinds: ["rows", "columns"],
  info: "מרצים שנוספו למאגר בתקופה, לפי השלב שבו הם נמצאים היום.",
  answer(ctx, period) {
    const j = measure(ctx, "lecturersJoined", period).value;
    const s = measure(ctx, "consentsSigned", period).value;
    return j ? `${plural(j, "מרצה אחד הצטרף", "מרצים הצטרפו")}, ו־${n(s)} אישרו את מסמכי ההסכמה` : "לא הצטרפו מרצים בתקופה הזו";
  },
  series: [{ metric: "lecturersJoined", label: "הצטרפו", color: COLORS.done }],
  // בצד: מי המרצים שמאחורי המספרים, לפי השלב שלהם היום (לחיצה פותחת את הפרופיל).
  side(ctx, period) {
    const order = ["onboarding", "active", "inactive"];
    const rank = (st) => (order.indexOf(st) < 0 ? order.length : order.indexOf(st));
    const rows = measure(ctx, "lecturersJoined", period).events
      .map((e) => ({ key: e.lecturerId, label: ctx.lecturerName.get(e.lecturerId) || "מרצה בלי שם", value: labelOf("lecturer_stage", e.stage) || "לא צוין", stage: e.stage, lecturerId: e.lecturerId }))
      .sort((a, b) => rank(a.stage) - rank(b.stage) || a.label.localeCompare(b.label, "he"));
    // קבוצה לכל שלב (בקליטה, פעיל, לא פעיל), והשמות בתוכה.
    const groups = [];
    for (const r of rows) {
      const g = groups.find((x) => x.label === r.value) || (groups.push({ label: r.value, rows: [] }), groups[groups.length - 1]);
      g.rows.push(r);
    }
    return { title: "המרצים שהצטרפו", rows, groups, empty: "לא הצטרפו מרצים", lecturers: true };
  },
};

const APPROVAL_BUCKETS = [["עד שבוע", 0, 7], ["שבוע עד שבועיים", 7, 14], ["שבועיים עד חודש", 14, 30], ["יותר מחודש", 30, Infinity]];
const days1 = (v) => (Math.round(v * 10) / 10).toLocaleString("he-IL");

const approval = {
  id: "approval",
  title: "כמה זמן מפנייה לאישור?",
  bys: ["time", "category", "lecturer"],
  kinds: ["columns", "rows"],
  avg: true,
  info: "לכל פנייה שהלקוח אישר בתקופה: כמה ימים עברו מהרגע שנפתחה ועד האישור. הגרף מראה ממוצע בימים.",
  answer(ctx, period) {
    const m = measure(ctx, "daysToApprove", period);
    if (!m.value) return "לא אושרו פניות בתקופה הזו";
    const sorted = m.events.map((e) => e.amount).sort((a, b) => a - b);
    const mid = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
    return `בממוצע ${days1(m.sum / m.value)} ימים מפנייה לאישור (חציון ${days1(mid)}), ב־${plural(m.value, "פנייה אחת שאושרה", "פניות שאושרו")}`;
  },
  series: [{ metric: "daysToApprove", label: "ימים בממוצע", color: COLORS.done }],
  side(ctx, period) {
    const evs = measure(ctx, "daysToApprove", period).events || [];
    return {
      title: "כמה זמן לקח",
      rows: APPROVAL_BUCKETS.map(([label, lo, hi]) => {
        const inB = evs.filter((e) => e.amount >= lo && e.amount < hi);
        return { label, value: n(inB.length), ids: inB.map((e) => e.oppId) };
      }),
      empty: "לא אושרו פניות",
    };
  },
};

export const QUESTIONS = [lectures, inquiries, approval, lecturers, cancels, dates, declines, pay, feedback, joined];
export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

// התשובה המלאה לשאלה: משפט, תמונה (לפי "הצג לפי" וסוג הגרף), מקרא וצד.
export function answerOf(ctx, period, { id, by, kind, grain = "auto", yearStart = 1 }) {
  const q = QUESTION_BY_ID[id];
  const useBy = q.bys.includes(by) ? by : q.defaultBy || q.bys[0];
  let useKind = q.kinds.includes(kind) ? kind : q.kinds[0];
  if (useKind === "funnel" && useBy !== "stage") useKind = "columns";
  if (useBy === "stage" && q.funnel) useKind = "funnel";
  const series = q.seriesFor ? q.seriesFor(useBy) : q.series;
  const visual = useKind === "funnel"
    ? { kind: "funnel", steps: q.funnel(ctx, period) }
    : { kind: useKind, groups: withTotals(grouped(ctx, period, series, useBy, { grain, yearStart, money: q.money, avg: q.avg, all: !!q.allGroups })), legend: series.map((s) => ({ label: s.label, color: s.color })) };
  return {
    id, title: q.title, info: q.info, money: !!q.money, noDrill: !!q.noDrill,
    answer: q.answer(ctx, period),
    by: useBy, kind: useKind,
    bys: q.bys.map((b) => ({ id: b, label: BY_LABELS[b] })),
    kinds: q.kinds.filter((k) => k !== "funnel" || useBy === "stage").map((k) => ({ id: k, label: KIND_LABELS[k] })),
    visual,
    side: q.side(ctx, period),
    notes: reportNotes(ctx, [...series.map((x) => x.metric), ...(q.noteMetrics || [])], period, [useBy, ...(q.noteBys || [])]),
  };
}



// הרשימה שנפתחת מתשובות מרצים: שורה לכל מרצה (כמה תשובות), ומתחתיה הפניות. ממוין: מי שענה הכי הרבה קודם.
export function answerDrill(ctx, events, accounts = new Map()) {
  const byLecturer = new Map();
  for (const e of events) {
    const o = ctx.oppById.get(e.oppId) || {};
    const row = {
      key: e.key, oppId: e.oppId,
      org: accounts.get(o.account_id)?.account_name || "",
      title: o.opportunity_title || o.requested_topic || "",
      day: lectureDayOf(o) || e.day,
      answer: labelOf("answer_kind", e.answerKind) || "",
      reason: e.answerKind === "unavailable" || e.answerKind === "withdrew" ? (e.declineReason ? reasonLabel(ctx.reasons.decline_reasons, e.declineReason) : "לא צוין") : "",
    };
    const L = byLecturer.get(e.lecturerId) || byLecturer.set(e.lecturerId, { lecturerId: e.lecturerId, name: ctx.lecturerName.get(e.lecturerId) || "מרצה שנמחק", items: [] }).get(e.lecturerId);
    L.items.push(row);
  }
  return [...byLecturer.values()]
    .map((L) => ({ ...L, items: L.items.sort((a, b) => String(b.day).localeCompare(String(a.day))) }))
    .sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name, "he"));
}

// מרצים שהצטרפו (לחיצה על פס): קבוצה לכל שלב, והשמות בתוכה.
export function peopleDrill(ctx, events) {
  const order = ["onboarding", "active", "inactive"];
  const rank = (st) => (order.indexOf(st) < 0 ? order.length : order.indexOf(st));
  const groups = [];
  [...events].sort((a, b) => rank(a.stage) - rank(b.stage) || (ctx.lecturerName.get(a.lecturerId) || "").localeCompare(ctx.lecturerName.get(b.lecturerId) || "", "he")).forEach((e) => {
    const label = labelOf("lecturer_stage", e.stage) || "לא צוין";
    const g = groups.find((x) => x.label === label) || (groups.push({ label, rows: [] }), groups[groups.length - 1]);
    g.rows.push({ key: e.lecturerId, lecturerId: e.lecturerId, label: ctx.lecturerName.get(e.lecturerId) || "מרצה בלי שם" });
  });
  return groups;
}
