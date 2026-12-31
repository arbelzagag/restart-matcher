// ── כלי פיתוח: דוח צל. בוני שדות לפי סוג העמודה, כדי שכל בורד יהיה רק הגדרה. ──
// כל שדה: איך קוראים את העמודה ב-Monday (read), מה הערך המקביל ב-Base44 (base44), ואיך משווים (same).
// direction: "both" — שני הצדדים עורכים · "to_monday" — Base44 קובע ונדחף ל-Monday.
// type: סוג העמודה ב-Monday, כדי ששלב הדחיפה (push/values.js) יידע איך לכתוב את הערך.
// push: false — השדה לא נדחף ל-Monday (pushNote: למה). pushValue — ערך לדחיפה שונה מהערך שבדוח.
import { labelOf, valuesOf } from "@/lib/enum-labels";
import {
  blank,
  nameKey,
  readDate,
  readDropdown,
  readEmail,
  readLocation,
  readNumber,
  readPhone,
  readRelation,
  readStatus,
  readText,
  sameEmail,
  sameList,
  sameSet,
  sameText,
  toE164,
} from "@/lib/monday/shadow/values";

const shown = (v) => (blank(v) ? null : v);
const plain = (v) => ({ value: shown(v), shown: shown(v) });

export const textField = (field, label, col, get, opts = {}) => ({
  field,
  label,
  col,
  type: "text",
  direction: "both",
  read: (m) => readText(m.cols[col]),
  base44: (r, ctx) => plain(get(r, ctx)),
  same: (a, b) => (blank(a) && blank(b)) || sameText(a, b),
  ...opts,
});

// עמודת קישור (link): הכתובת. ההשוואה בלי פרוטוקול, www ו-/ בסוף (כלל 8: "אתר" בבורד הלקוחות).
export const urlKey = (v) => (blank(v) ? null : String(v).trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "") || null);
export const linkField = (field, label, col, get, opts = {}) => ({
  field,
  label,
  col,
  type: "link",
  direction: "both",
  read: (m) => {
    const cv = m.cols[col];
    let url = null;
    try { url = JSON.parse(cv?.value || "null")?.url || null; } catch { url = null; }
    return plain(url);
  },
  base44: (r, ctx) => plain(get(r, ctx)),
  same: (a, b) => urlKey(a) === urlKey(b),
  ...opts,
});

// "אופן ההרצאה" (כלל 8): lecture_format ← התווית ב-Monday.
export const FORMAT_LABELS = { physical: "פיזי", virtual: "וירטואלי" };
export const formatField = (col, opts = {}) =>
  statusField("lecture_format", "אופן ההרצאה", col, (o) => (FORMAT_LABELS[o.lecture_format] ? [FORMAT_LABELS[o.lecture_format]] : []), {
    known: new Set(Object.values(FORMAT_LABELS)),
    ...opts,
  });

// שם הפריט (עמודת name).
export const nameField = (field, label, get, opts = {}) => ({
  ...textField(field, label, "name", get, opts),
  type: "name",
  read: (m) => ({ value: m.name, shown: m.name }),
});

export const emailField = (field, label, col, get, opts = {}) => ({
  field,
  label,
  col,
  type: "email",
  direction: "both",
  read: (m) => readEmail(m.cols[col]),
  base44: (r, ctx) => plain(get(r, ctx)),
  same: (a, b) => (blank(a) && blank(b)) || sameEmail(a, b),
  ...opts,
});

export const phoneField = (field, label, col, get, opts = {}) => ({
  field,
  label,
  col,
  type: "phone",
  direction: "both",
  read: (m) => readPhone(m.cols[col]),
  base44: (r, ctx) => {
    const v = get(r, ctx);
    return { value: blank(v) ? null : toE164(v) || v, shown: shown(v) };
  },
  same: (a, b) => (blank(a) && blank(b)) || a === b,
  ...opts,
});

export const numberField = (field, label, col, get, opts = {}) => ({
  field,
  label,
  col,
  type: "numbers",
  direction: "both",
  read: (m) => readNumber(m.cols[col]),
  base44: (r, ctx) => {
    const v = get(r, ctx);
    const n = blank(v) ? null : Number(v);
    return { value: Number.isFinite(n) ? n : null, shown: blank(v) ? null : String(v) };
  },
  same: (a, b) => (blank(a) && blank(b)) || Number(a) === Number(b),
  ...opts,
});

// עמודת דירוג (rating): מספר שלם מ-1 עד 5.
export const ratingField = (field, label, col, get, opts = {}) => ({ ...numberField(field, label, col, get, opts), type: "rating" });

// תאריך: get מחזיר מחרוזת "YYYY-MM-DD HH:MM" או "YYYY-MM-DD" בשעון ישראל (values.js).
export const dateField = (field, label, col, get, opts = {}) => ({
  field,
  label,
  col,
  type: "date",
  direction: "both",
  read: (m) => readDate(m.cols[col]),
  base44: (r, ctx) => plain(get(r, ctx)),
  same: (a, b) => (blank(a) && blank(b)) || a === b,
  ...opts,
});

export const locationField = (field, label, col, get, opts = {}) => ({
  field,
  label,
  col,
  type: "location",
  direction: "both",
  read: (m) => readLocation(m.cols[col]),
  base44: (r, ctx) => plain(get(r, ctx)),
  same: (a, b) => (blank(a) && blank(b)) || sameText(a, b),
  ...opts,
});

// עמודת סטטוס. labelsOf מחזיר את התוויות שמתאימות לרשומה ב-Base44 — הראשונה היא זו שנכתבת ב-Monday.
// known: כל התוויות שיש להן משמעות ב-Base44. תווית אחרת מסומנת "אין לה מיפוי" (החלטה 15: לא מנחשים).
// emptyLabel: תווית שפירושה "ריק" (למשל "לא נקבע"). shownOf: איך להציג את הערך של Base44 (ברירת מחדל: התווית).
export const statusField = (field, label, col, labelsOf, opts = {}) => {
  const { emptyLabel, known, shownOf, ...rest } = opts;
  return {
    field,
    label,
    col,
    type: "status",
    direction: "both",
    read: (m, ctx) => {
      const v = readStatus(m.cols[col], ctx?.labels?.get(col));
      if (emptyLabel && v.value === emptyLabel) return { ...v, value: null };
      const set = typeof known === "function" ? known(ctx) : known;
      // תווית בלי מיפוי נקראת כריקה (לא מנחשים), ומסומנת.
      if (set && v.value && !set.has(v.value)) return { ...v, value: null, problems: [...(v.problems || []), { code: "unknown_label" }] };
      return v;
    },
    base44: (r, ctx) => {
      const list = labelsOf(r, ctx) || [];
      const write = list[0] || emptyLabel || null;
      const shownValue = shownOf ? shownOf(r, ctx) : list[0] || null;
      return { value: list[0] || null, shown: shownValue || null, write: write && write !== shownValue ? write : undefined };
    },
    same: (a, b, r, ctx) => {
      const list = labelsOf(r, ctx) || [];
      return list.length ? list.includes(a) : blank(a);
    },
    ...rest,
  };
};

// תוויות של רשימת enum ב-Base44, כקבוצה (לבדיקת "אין לה מיפוי").
export const enumLabels = (enumName) => new Set(valuesOf(enumName).map((v) => labelOf(enumName, v)));

// עמודת סטטוס שמתורגמת לרשימת enum ב-Base44 לפי התווית בעברית (התוויות זהות בשני הצדדים).
export const enumField = (field, label, col, enumName, get, opts = {}) =>
  statusField(field, label, col, (r, ctx) => {
    const key = get(r, ctx);
    return blank(key) ? [] : [labelOf(enumName, key)];
  }, { known: enumLabels(enumName), ...opts });

// עמודת כן/לא שמיוצגת בתוויות (למשל "בהתנדבות" / "בתשלום").
// nullAs: איך לקרוא ערך ריק ב-Base44 — false (כמו "לא") או null (ריק).
export const boolField = (field, label, col, get, yes, no, opts = {}) => {
  const { nullAs = null, ...rest } = opts;
  return statusField(field, label, col, (r, ctx) => {
    const raw = get(r, ctx);
    const v = raw === null || raw === undefined ? nullAs : raw;
    if (v === true) return [yes];
    if (v === false) return no ? [no] : [];
    return [];
  }, { known: new Set([yes, no].filter(Boolean)), ...rest });
};

// עמודת קישור לבורד אחר, לפי שם הפריט המקושר: הרשומות ב-Base44 מקושרות היום לעותק הקודם, ולכן מזהה לא עוזר.
// nameOf מחזיר את השם שהפריט המקושר אמור לשאת (למשל שם הלקוח), או null כשאין קישור.
export const relationField = (field, label, col, nameOf, opts = {}) => ({
  field,
  label,
  col,
  type: "board_relation",
  direction: "to_monday",
  read: (m) => {
    const rel = readRelation(m.cols[col]);
    const names = rel.names.map(nameKey);
    return { value: names.length ? names : rel.ids.length ? rel.ids : null, shown: rel.shown || (rel.ids.length ? rel.ids.join(", ") : null), ids: rel.ids };
  },
  base44: (r, ctx) => {
    const name = nameKey(nameOf(r, ctx));
    return { value: name ? [name] : null, shown: name || null };
  },
  // סופרים כפילויות: שני פריטים מקושרים עם אותו שם הם הבדל, והסנכרון משאיר פריט אחד.
  same: (a, b) => (blank(a) && blank(b)) || sameList(a, b),
  ...opts,
});

// עמודת dropdown מרובת תוויות. known: התוויות שיש להן ערך ב-Base44 — תוויות נוספות ב-Monday נשמרות ולא נחשבות הבדל.
export const multiField = (field, label, col, get, known, opts = {}) => ({
  field,
  label,
  col,
  type: "dropdown",
  direction: "both",
  // בדחיפה: תוויות ב-Monday שאין להן ערך ב-Base44 נשמרות (החלטה 15).
  known,
  read: (m, ctx) => {
    const d = readDropdown(m.cols[col], ctx?.labels?.get(col)?.names);
    return { value: d.labels.length ? d.labels : null, shown: d.shown };
  },
  base44: (r, ctx) => {
    const list = get(r, ctx) || [];
    return { value: list.length ? list : null, shown: list.length ? list.join(", ") : null };
  },
  same: (a, b, r, ctx) => {
    const set = known(ctx);
    return sameSet((a || []).filter((x) => set.has(x)), b || []);
  },
  ...opts,
});
