// ── בורד "משובים test_sync" מול המשובים ב-Base44 (31.12). ──
// כל משוב שהלקוח מילא — פריט אחד. Base44 קובע בכל העמודות. פריט שקיים רק ב-Monday לא פותח משוב.
// המזהים: feedback-board. הקבצים והעדכון על פריט ההרצאה: sync/feedback-extras.server.
import { FEEDBACK_BOARD } from "@/lib/monday/feedback-board";
import { withCommentAnswers } from "@/lib/feedback-questions";
import { dateField, nameField, numberField, ratingField, relationField, textField } from "@/lib/monday/shadow/columns";
import { runShadow } from "@/lib/monday/shadow/engine";
import { readRelation } from "@/lib/monday/shadow/values";

export const FEEDBACK_COLUMNS = FEEDBACK_BOARD.columns;
const C = FEEDBACK_COLUMNS;
// עמודת הקבצים לא נקראת: אין מה להשוות בה, והקבצים שהועלו נרשמים בזיכרון הסנכרון.
export const FEEDBACK_COLUMN_IDS = Object.entries(C).filter(([key, id]) => id && key !== "files").map(([, id]) => id);
export const FEEDBACK_NO_NAME = "משוב ללא שם מוסד";

const opportunityOf = (f, ctx) => ctx?.opportunities?.get(String(f.opportunity_id)) || null;
const accountOf = (f, ctx) => ctx?.accounts?.get(String(opportunityOf(f, ctx)?.account_id)) || null;
const lecturerOf = (f, ctx) => ctx?.lecturers?.get(String(opportunityOf(f, ctx)?.assigned_lecturer_id)) || null;
// תשובה של הלקוח, גם כשהיא שמורה רק בעותק שבהערה (טבלה שעוד אין בה את שמונת השדות).
const answer = (key) => (f) => withCommentAnswers(f)?.[key] ?? null;
// נמחק ב-Base44 ← נמחק גם ב-Monday, רק ערך שסונכרן (החלטה 21).
const own = { direction: "to_monday", clearMonday: true };
const text = (field, label, col, type) => col && textField(field, label, col, answer(field), { ...own, type });

// ההרצאה מושווית לפי הפריט המקושר ולא לפי השם: ללקוח אחד יכולות להיות כמה הרצאות, ולכולן אותו שם פריט.
// ctx.lectureItems: פנייה ← הפריט שלה בבורד ההרצאות (מזיכרון הסנכרון). פריט לא ידוע ← סימן, כדי שהקישור ייכתב.
const lectureField = {
  ...relationField("lecture", "הרצאה", C.lecture, () => null, { direction: "to_monday", relationBoard: "lectures", pushValue: (f) => f.opportunity_id || null }),
  read: (m) => {
    const rel = readRelation(m.cols[C.lecture]);
    return { value: rel.ids.length ? rel.ids : null, shown: rel.shown || (rel.ids.length ? rel.ids.join(", ") : null), ids: rel.ids };
  },
  base44: (f, ctx) => {
    if (!f.opportunity_id) return { value: null, shown: null };
    const id = String(f.opportunity_id);
    return { value: [ctx?.lectureItems?.get(id) || `opportunity:${id}`], shown: accountOf(f, ctx)?.account_name || opportunityOf(f, ctx)?.opportunity_title || id };
  },
};

export const FEEDBACK_SPEC = {
  key: "feedback",
  route: "feedbacks",
  linkColumn: C.link,
  mondayIdMatch: false,
  nameOf: (f) => f.org_name || FEEDBACK_NO_NAME,
  // רק משוב שהלקוח שלח. קישור שנשלח ועוד לא מולא — לא בבורד.
  onBoard: (f) => Boolean(f.submitted_at),
  fields: [
    nameField("org_name", "שם (מוסד מזמין)", (f, ctx) => f.org_name || accountOf(f, ctx)?.account_name || FEEDBACK_NO_NAME, { direction: "to_monday" }),
    dateField("lecture_date", "תאריך ההרצאה", C.date, (f) => (f.lecture_date ? String(f.lecture_date).slice(0, 10) : null), own),
    text("filler_name", "שם ממלא הטופס", C.filler, "text"),
    ratingField("rating", "דירוג", C.rating, (f) => f.rating, own),
    numberField("attendees_count", "מספר הנוכחים", C.attendees, answer("attendees_count"), own),
    text("keep_text", "מה לשמר", C.keep, "long_text"),
    text("improve_text", "במה לשפר", C.improve, "long_text"),
    text("recommend_text", "מה לומר למי ששוקל להזמין", C.recommend, "long_text"),
    text("takeaway_text", "מה לקחת מההרצאה", C.takeaway, "long_text"),
    text("hear_more_text", "על מה לשמוע עוד", C.hearMore, "text"),
    lectureField,
    // לקוח ומרצה: לפי הפנייה, ולא לפי מה שהלקוח כתב בטופס. הפריט נמצא לפי עמודת base44 בבורד שלו.
    relationField("account", "לקוח", C.customer, (f, ctx) => accountOf(f, ctx)?.account_name, {
      direction: "to_monday",
      relationBoard: "customers",
      pushValue: (f, ctx) => opportunityOf(f, ctx)?.account_id || null,
    }),
    relationField("lecturer", "מרצה", C.lecturer, (f, ctx) => lecturerOf(f, ctx)?.full_name, {
      direction: "to_monday",
      relationBoard: "lecturers",
      pushValue: (f, ctx) => opportunityOf(f, ctx)?.assigned_lecturer_id || null,
    }),
  ].filter(Boolean),
  // רק עמודת base44: שם מוסד ותאריך לא מזהים משוב בוודאות.
  matchers: [],
  createRule: () => ({ missing: [], blocked: "feedback_needs_base44" }),
  notes: [
    "הרצאה, לקוח ומרצה נקבעים לפי הפנייה שהמשוב שייך לה.",
    "פריט שקיים רק ב-Monday לא פותח משוב: משוב נפתח רק מהקישור האישי שנשלח ללקוח.",
  ],
};

export const feedbackShadow = ({ items, feedbacks, ctx }) => runShadow({ spec: FEEDBACK_SPEC, items, records: feedbacks, ctx });
