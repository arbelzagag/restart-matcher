// ── כלי פיתוח: דוח צל לבורד "גביה פרויקטים מרכז מרצים test_sync". קריאה בלבד. ──
// הבורד של Monday (המסמך: גבייה נערכת ב-Monday, ו-Base44 רק מציג). הסנכרון לא כותב בו.
// כל פריט: פרויקט עם ההרצאות שלו. הדוח בודק שההרצאות המקושרות מותאמות לפניות ב-Base44,
// ומה יציג "סה״כ עלות" אחרי שבורד ההרצאות יתעדכן לפי המחיר ב-Base44.
import { labelOf } from "@/lib/enum-labels";
import { LECTURE_COLUMNS } from "@/lib/monday/shadow/lectures";
import { joinShown, linkedRecords, runLinked, sourceValues } from "@/lib/monday/shadow/linked";
import { blank, readNumber, readStatus } from "@/lib/monday/shadow/values";

export const COLLECTION_COLUMNS = {
  lectures: "board_relation_mm5yfyb9",
  total: "lookup_mm5yr8cw",
  lectureStatus: "lookup_mm5ynwyx",
  status: "color_mm6dx470",
};
const C = COLLECTION_COLUMNS;
export const COLLECTION_COLUMN_IDS = [C.lectures, C.status];
export const COLLECTION_LABEL_COLUMNS = [C.status];
// "סטטוס גבייה" בבורד ההרצאות — המראה "סטטוס גביה" מציג אותו. נקרא יחד עם עמודות בורד ההרצאות.
export const LECTURE_COLLECTION_STATUS = "color_mknyd9vf";

const LECTURES_BOARD = "18445214577";
const lecturesOf = (row, ctx) => linkedRecords(row, "lecture", ctx.opportunities || new Map());
const source = (m, ctx, read) => sourceValues(m, C.lectures, ctx.sourceItems || new Map(), read);
const sum = (list) => list.reduce((acc, v) => acc + (Number(v) || 0), 0);

export const COLLECTION_SPEC = {
  key: "collection",
  owner: "monday_board",
  links: [
    {
      key: "lecture",
      label: "הרצאות",
      col: C.lectures,
      board: LECTURES_BOARD,
      route: "opportunities",
      pairs: (ctx) => ctx.lecturePairs || new Map(),
      recordName: (id, ctx) => ctx.opportunities?.get(String(id))?.opportunity_title,
    },
  ],
  fields: [
    {
      field: "total",
      label: "סה״כ עלות (מראה מבורד ההרצאות)",
      kind: "mirror",
      mirror: C.total,
      read: (m, ctx) => {
        const list = source(m, ctx, (c) => readNumber(c[LECTURE_COLUMNS.price]).value);
        if (!list.length) return { value: null, shown: null };
        return { value: sum(list), shown: `${sum(list)} (${list.length} הרצאות)` };
      },
      base44: (m, ctx, row) => {
        const recs = lecturesOf(row, ctx);
        if (!recs) return { unresolved: true, value: null, shown: null };
        const prices = recs.map((o) => o.quoted_amount);
        return { value: sum(prices), shown: `${sum(prices)} (${recs.length} הרצאות)` };
      },
      same: (a, b) => (blank(a) && blank(b)) || Number(a) === Number(b),
    },
    {
      field: "lecture_collection_status",
      label: "סטטוס גביה (מראה מבורד ההרצאות)",
      kind: "monday",
      read: (m, ctx) => {
        const list = source(m, ctx, (c) => readStatus(c[LECTURE_COLLECTION_STATUS]).shown);
        return { value: null, shown: joinShown(list) };
      },
      base44: (m, ctx, row) => {
        const recs = lecturesOf(row, ctx);
        // בלי סטטוס באף הרצאה: מוצג כריק, כמו שדה ריק.
        if (!recs?.length || recs.every((o) => !o.client_payment_status)) return null;
        const labels = [...new Set(recs.map((o) => labelOf("payment_status", o.client_payment_status) || "ריק"))];
        return { value: null, shown: `תשלום הלקוח: ${labels.join(", ")}` };
      },
    },
    {
      field: "collection_status",
      label: "סטטוס גבייה",
      kind: "monday",
      read: (m, ctx) => readStatus(m.cols[C.status], ctx.labels?.get(C.status)),
    },
  ],
  notes: [
    "הבורד של Monday: הסנכרון לא כותב בו ולא יוצר ממנו רשומות ב-Base44 (המסמך: גבייה — לא נוצר כלום).",
    "סה״כ עלות: מראה של \"עלות הרצאה\" בבורד ההרצאות. מוצג הסכום היום מול סכום המחיר ב-Base44 של ההרצאות המקושרות, כי Base44 קובע את המחיר.",
    "סטטוס גביה (מראה) וסטטוס גבייה: של Monday. ב-Base44 מוצג לבדיקה סטטוס התשלום של הלקוח.",
    "החשבונית (קובץ) והנוסחאות (מספר הרצאות, עלות הרצאה) לא נקראות.",
  ],
};

export const collectionShadow = ({ items, ctx }) => runLinked({ spec: COLLECTION_SPEC, items, ctx });
