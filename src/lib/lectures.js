// מסך ״לוח הרצאות״ — שתי תצוגות על אותם נתונים: יומן חודשי (ברירת המחדל) וארכיון.
// הנתונים נטענים מהשרת לפי מה שמוצג — חודש ביומן, עמוד בארכיון (lectures-fns.js / lectures.server.js) —
// ולא מנתוני הלוח הראשי, כך שאין מגבלת 500 והמסך לא מכביד כשהמאגר גדל. אין שדות או ישויות חדשים.
//
// יומן: הרצאות מתוכננות ושהתקיימו. ארכיון: הרצאות שהתקיימו ושבוטלו, ובבחירה — גם מתוכננות.
// ארכיון אינו סטטוס: כל הרצאה שסומנה ״התקיימה״ נשארת בו לצמיתות, בלי תלות בקריאת משוב או בטווח זמן.
// הרצאה שבוטלה אפשר לשחזר מהארכיון — היא חוזרת ל״בירור וסגירת פרטים״ (lecture-restore.js / .server.js).
// ״בוטלו״ מתחלק ל״אחרי שיבוץ״ (הרצאות) ול״לפני שיבוץ״ — פניות שבוטלו לפני שנקבע מרצה (DROP_TYPES ב-lectures.server.js).
import { BadgeCheck, CalendarCheck, CalendarX, CircleCheck, CircleOff, LayoutList } from "lucide-react";

// שלושת מצבי ההרצאה — צבע, אייקון ותווית קבועים, כך שהמצב לעולם אינו מועבר בצבע בלבד.
// ״מתוכננת״ בירוק ו״התקיימה״ באפור־כחלחל, כמו השלבים בלוח; ״בוטלה״ בגוון שקט — מידע היסטורי, לא התראה.
export const LECTURE_KINDS = {
  planned: {
    label: "מתוכננת",
    plural: "מתוכננות",
    icon: CalendarCheck,
    chip: "border-[#bfe3d1] bg-[#e7f5ee] text-[#166a4b]",
    fill: "bg-[#dff1e8] text-[#14583f]",
    dot: "bg-[#1a7f5a]",
    bar: "border-s-[#1a7f5a]",
  },
  held: {
    label: "התקיימה",
    plural: "התקיימו",
    icon: CircleCheck,
    chip: "border-[#d5dde0] bg-[#eef2f3] text-[#41545b]",
    fill: "bg-[#e6ecee] text-[#36474d]",
    dot: "bg-[#6f8389]",
    bar: "border-s-[#6f8389]",
  },
  cancelled: {
    label: "בוטלה",
    plural: "בוטלו",
    icon: CalendarX,
    chip: "border-[#ecd3d3] bg-[#fbf1f1] text-[#8a3b3b]",
    fill: "bg-[#f8e9e9] text-[#7a3434]",
    dot: "bg-[#b25c5c]",
    bar: "border-s-[#b25c5c]",
  },
};

// התווית של הרצאה מסוימת — ״לא התקיימה״ (not_held) שייכת לקבוצת ״בוטלו״ אבל מוצגת בשמה.
export const lectureLabel = (l) => (l.statusKey === "not_held" ? "לא התקיימה" : LECTURE_KINDS[l.kind].label);

// פנייה שבוטלה לפני שיבוץ (kind ״dropped״ בארכיון) — שני סוגים, כל אחד עם אייקון, תווית וצבע משלו.
// ״לא יצאה לפועל״ בגוון חול (ליד שלא נסגר); ״בוטלה לפני שיבוץ״ באותו גוון כמו הרצאה שבוטלה.
export const DROP_KINDS = {
  did_not_happen: { label: "לא יצאה לפועל", icon: CircleOff, chip: "border-[#e5d6bb] bg-[#f7f1e6] text-[#7a5520]" },
  cancelled: { label: "בוטלה לפני שיבוץ", icon: CalendarX, chip: LECTURE_KINDS.cancelled.chip },
};
export const DROP_TYPE_OPTIONS = [
  { value: "all", label: "כל הסוגים" },
  { value: "did_not_happen", label: DROP_KINDS.did_not_happen.label },
  { value: "cancelled", label: DROP_KINDS.cancelled.label },
];

// התג של שורה בארכיון: { label, icon, chip }.
export const badgeOf = (l) =>
  l.kind === "dropped"
    ? DROP_KINDS[l.statusKey === "did_not_happen" ? "did_not_happen" : "cancelled"]
    : { ...LECTURE_KINDS[l.kind], label: lectureLabel(l) };

// מסנן המצב ביומן (סינון בדפדפן על החודש שנטען).
export const CALENDAR_STATUS = [
  { key: "all", label: "הכל", icon: LayoutList },
  { key: "planned", label: "מתוכננות", icon: CalendarCheck },
  { key: "held", label: "התקיימו", icon: CircleCheck },
];
// מסנן המצב בארכיון. ״הצג גם מתוכננות״ הוא מתג נפרד שמוסיף אותן לכל בחירה (לא בתצוגת ״לפני שיבוץ״).
export const ARCHIVE_STATUS = [
  { key: "all", label: "הכל", icon: LayoutList },
  { key: "held", label: "התקיימו", icon: CircleCheck },
  { key: "completed", label: "הושלמו", icon: BadgeCheck },
  { key: "cancelled", label: "בוטלו", icon: CalendarX },
];
// ״הושלמו״ — הרצאות שהתקיימו והלקוח שילם עליהן (או שהטיפול בהן הסתיים, כשאין חיוב). ראו client-paid.js.
export const isCompletedView = (f) => f.status === "completed";
// ״בוטלו״ — מתי בוטלו: אחרי שיבוץ (ברירת המחדל, הרצאות) או לפני שיבוץ (פניות).
export const CANCEL_STAGES = [
  { key: "after", label: "אחרי שיבוץ" },
  { key: "before", label: "לפני שיבוץ" },
];
// האם הארכיון מציג עכשיו פניות שבוטלו לפני שיבוץ (f — מסנני הארכיון).
export const isDroppedView = (f) => f.status === "cancelled" && f.cancelStage === "before";
export const kindsForArchive = (status, includePlanned) => [
  ...(status === "all" ? ["held", "cancelled"] : [status === "completed" ? "held" : status]),
  ...(includePlanned && status !== "completed" ? ["planned"] : []),
];

// שם החודש בעברית — כמו בכותרת היומן (״דצמבר 2026״).
export const monthLabel = (key) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("he-IL", { month: "long", year: "numeric" });
};

// קיבוץ רשימה ממוינת לפי חודש, בסדר שבו החודשים מופיעים. בלי מועד — קבוצה ״ללא מועד״.
export function groupByMonth(items) {
  const groups = [];
  for (const l of items) {
    const key = l.day ? l.day.slice(0, 7) : "";
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) groups.push((g = { key, label: key ? monthLabel(key) : "ללא מועד", items: [] }));
    g.items.push(l);
  }
  return groups;
}

export const byTime = (a, b) => `${a.time || "99:99"}`.localeCompare(`${b.time || "99:99"}`);

// תיאור מילולי של יום, לקורא מסך ולכותרת החלונית: ״3 הרצאות: 2 מתוכננות, 1 התקיימה״.
export function dayCountText(events) {
  if (!events.length) return "אין הרצאות";
  const parts = Object.entries(LECTURE_KINDS)
    .map(([k, kind]) => [kind, events.filter((e) => e.kind === k).length])
    .filter(([, n]) => n)
    .map(([kind, n]) => `${n} ${n === 1 ? kind.label : kind.plural}`);
  return `${events.length === 1 ? "הרצאה אחת" : `${events.length} הרצאות`}: ${parts.join(", ")}`;
}
