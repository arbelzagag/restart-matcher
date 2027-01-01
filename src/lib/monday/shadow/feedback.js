// ── כלי פיתוח: דוח צל לבורד "משובים והרצאות test_sync". קריאה בלבד. ──
// החלטה 8: המשובים בצד בשלב הראשון — הסנכרון לא קורא ולא כותב בבורד הזה.
// הדוח בודק אם אפשר יהיה לחבר משוב להרצאה ב-Base44: אין בבורד עמודת קישור, ולכן ההצעה לפי המרצה והתאריך,
// או לפי שם המוסד והתאריך. וגם: תוויות "שם המרצה" מול המרצים ב-Base44.
import { accountOf, confirmedDay, dayOf, lecturerName } from "@/lib/monday/shadow/opportunity";
import { linkedRecords, runLinked } from "@/lib/monday/shadow/linked";
import { blank, nameKey, readDate, readNumber, readStatus } from "@/lib/monday/shadow/values";

export const FEEDBACK_COLUMNS = {
  lecturer: "single_selectv23buhf",
  date: "dateznhek8xk",
  rating: "ratingnvqg2gyf",
  attendees: "number2zxldp6e",
};
const F = FEEDBACK_COLUMNS;
// בלי שם ממלא הטופס, התשובות הפתוחות והקבצים.
export const FEEDBACK_COLUMN_IDS = Object.values(F);
export const FEEDBACK_LABEL_COLUMNS = [F.lecturer];

const lectureOf = (row, ctx) => linkedRecords(row, "lecture", ctx.opportunities || new Map())?.[0] || null;
const linkFor = (o, by, ctx) => ({
  key: "lecture",
  label: "הרצאה ב-Base44",
  mondayBoardId: null,
  mondayItemId: null,
  mondayName: null,
  base44Id: String(o.id),
  base44Url: `/opportunities/${o.id}`,
  base44Name: o.opportunity_title || accountOf(o, ctx)?.account_name || null,
  match: by,
});

// הצעת הרצאה: המרצה (לפי שם התווית) והיום. אם אין — שם המוסד (שם הלקוח) והיום.
export function suggestLecture(m, ctx) {
  const label = readStatus(m.cols[F.lecturer], ctx.labels?.get(F.lecturer)).value;
  const day = dayOf(readDate(m.cols[F.date]).value);
  const problems = [];
  const lecturers = label ? ctx.lecturersByName?.get(nameKey(label)) || [] : [];
  if (label && !lecturers.length) problems.push({ code: "label_no_lecturer", field: "lecturer", label: "שם המרצה" });
  if (lecturers.length > 1) problems.push({ code: "label_many_lecturers", field: "lecturer", label: "שם המרצה" });
  const opps = (ctx.opportunityList || []).filter((o) => day && confirmedDay(o) === day);
  let by = "lecturer_date";
  let found = lecturers.length === 1 ? opps.filter((o) => String(o.assigned_lecturer_id) === String(lecturers[0].id)) : [];
  if (!found.length && m.name) {
    by = "account_date";
    found = opps.filter((o) => nameKey(accountOf(o, ctx)?.account_name) === m.name);
  }
  if (found.length > 1) return { problems: [...problems, { code: "feedback_many_lectures", ids: found.map((o) => String(o.id)), urls: found.map((o) => `/opportunities/${o.id}`) }] };
  if (!found.length) return { problems: [...problems, { code: "feedback_no_lecture" }] };
  return { link: linkFor(found[0], by, ctx), problems };
}

export const FEEDBACK_SPEC = {
  key: "feedback",
  owner: "aside",
  suggest: suggestLecture,
  fields: [
    {
      field: "lecturer",
      label: "שם המרצה",
      kind: "info",
      read: (m, ctx) => readStatus(m.cols[F.lecturer], ctx.labels?.get(F.lecturer)),
      base44: (m, ctx, row) => {
        const o = lectureOf(row, ctx);
        if (!o) return { unresolved: true, value: null, shown: null };
        const name = lecturerName(o.assigned_lecturer_id, ctx);
        return { value: nameKey(name) || null, shown: name || null };
      },
      same: (a, b) => nameKey(a) === nameKey(b),
    },
    {
      field: "institution",
      label: "שם המוסד המזמין",
      kind: "info",
      read: (m) => ({ value: m.name, shown: m.name }),
      base44: (m, ctx, row) => {
        const o = lectureOf(row, ctx);
        if (!o) return { unresolved: true, value: null, shown: null };
        const name = accountOf(o, ctx)?.account_name || null;
        return { value: nameKey(name) || null, shown: name };
      },
      same: (a, b) => nameKey(a) === nameKey(b),
    },
    {
      field: "date",
      label: "תאריך ההרצאה",
      kind: "info",
      read: (m) => readDate(m.cols[F.date]),
      base44: (m, ctx, row) => {
        const o = lectureOf(row, ctx);
        if (!o) return { unresolved: true, value: null, shown: null };
        return { value: confirmedDay(o), shown: confirmedDay(o) };
      },
      same: (a, b) => dayOf(a) === dayOf(b),
    },
    {
      field: "attendees",
      label: "מספר האנשים שנכחו",
      kind: "info",
      read: (m) => readNumber(m.cols[F.attendees]),
      base44: (m, ctx, row) => {
        const o = lectureOf(row, ctx);
        if (!o) return { unresolved: true, value: null, shown: null };
        return { value: blank(o.actual_attendees) ? null : Number(o.actual_attendees), shown: blank(o.actual_attendees) ? null : String(o.actual_attendees) };
      },
      same: (a, b) => (blank(a) && blank(b)) || Number(a) === Number(b),
    },
    { field: "rating", label: "דירוג", kind: "monday", read: (m) => readNumber(m.cols[F.rating]) },
  ],
  notes: [
    "החלטה 8: המשובים בצד בשלב הראשון. הסנכרון לא קורא ולא כותב בבורד הזה.",
    "אין בבורד עמודת קישור. הדוח מציע הרצאה ב-Base44 לפי המרצה והתאריך, או לפי שם המוסד והתאריך, כדי לבדוק אם אפשר יהיה לחבר בעתיד.",
    "שם ממלא הטופס, התשובות הפתוחות והקבצים לא נקראים.",
  ],
};

// בדיקות על תוויות "שם המרצה": תווית בלי מרצה ב-Base44, ומרצה (לא "לא פעיל") בלי תווית — אי אפשר לבחור בו בטופס.
export function feedbackLabelChecks(labels, lecturers) {
  const names = new Set(lecturers.map((l) => nameKey(l.full_name)).filter(Boolean));
  const active = [...(labels?.active || [])];
  const orphan = active.filter((l) => !names.has(nameKey(l)));
  const labelSet = new Set(active.map(nameKey));
  const missing = lecturers.filter((l) => l.lecturer_stage !== "inactive" && nameKey(l.full_name) && !labelSet.has(nameKey(l.full_name)));
  const checks = [];
  if (orphan.length) {
    const count = orphan.length === 1 ? "תווית אחת" : `${orphan.length} תוויות`;
    checks.push({ code: "label_no_lecturer", text: `${count} ב"שם המרצה" בלי מרצה ב-Base44 באותו שם: ${orphan.join(", ")}` });
  }
  if (missing.length) {
    const count = missing.length === 1 ? "מרצה אחד" : `${missing.length} מרצים`;
    checks.push({ code: "lecturer_no_label", text: `${count} ב-Base44 (לא "לא פעיל") בלי תווית ב"שם המרצה", ולכן אי אפשר לבחור אותם בטופס המשוב: ${missing.map((l) => nameKey(l.full_name)).join(", ")}` });
  }
  return checks;
}

export function feedbackShadow({ items, ctx }) {
  const lecturers = [...(ctx.lecturers?.values() || [])];
  const lecturersByName = new Map();
  for (const l of lecturers) {
    const k = nameKey(l.full_name);
    if (k) lecturersByName.set(k, [...(lecturersByName.get(k) || []), l]);
  }
  const labelChecks = feedbackLabelChecks(ctx.labels?.get(F.lecturer), lecturers);
  return runLinked({ spec: FEEDBACK_SPEC, items, ctx: { ...ctx, lecturersByName, checks: [...(ctx.checks || []), ...labelChecks] } });
}
