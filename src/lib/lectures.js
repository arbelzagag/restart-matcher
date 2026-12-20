// מסך ״לוח הרצאות״ — מאגר אחד לכל ההרצאות במערכת: רשימה ויומן חודשי מעל אותם נתונים ואותם מסננים.
// תצוגה בלבד: הכל נגזר מנתוני הלוח הקיימים (Opportunity דרך listOpportunityViews), בלי שדות או ישויות חדשים.
//
// מהי הרצאה: פנייה בשלב ״מתוכננת״ (שובץ מרצה ואושרה) או בשלב ״התקיימה״ (ניר תיעד ביצוע).
// ארכיון אינו סטטוס: כל הרצאה שסומנה ״התקיימה״ נשארת כאן לצמיתות, בלי תלות בקריאת משוב או בטווח זמן.
// הלוח הראשי ממשיך להציג רק את ההרצאות שהתקיימו לאחרונה — הוא כלי עבודה, וזה המאגר.
// הרצאות שבוטלו או לא התקיימו אינן מוצגות כאן (הן נשארות בעמוד הלקוח, בלשונית ״בוטלה״).
import { CalendarCheck, CircleCheck, LayoutList } from "lucide-react";

// שני מצבי ההרצאה — צבע, אייקון ותווית קבועים, כך שהמצב לעולם אינו מועבר בצבע בלבד.
// הגוונים תואמים לשלבים בלוח: ״מתוכננת״ בירוק, ״התקיימה״ באפור־כחלחל.
export const LECTURE_KINDS = {
  planned: {
    label: "מתוכננת",
    icon: CalendarCheck,
    chip: "border-[#bfe3d1] bg-[#e7f5ee] text-[#166a4b]",
    fill: "bg-[#dff1e8] text-[#14583f]",
    dot: "bg-[#1a7f5a]",
  },
  held: {
    label: "התקיימה",
    icon: CircleCheck,
    chip: "border-[#d5dde0] bg-[#eef2f3] text-[#41545b]",
    fill: "bg-[#e6ecee] text-[#36474d]",
    dot: "bg-[#6f8389]",
  },
};
export const KIND_ORDER = ["planned", "held"];

// מסנן המצב — משותף לרשימה וליומן.
export const STATUS_FILTERS = [
  { key: "all", label: "הכל", icon: LayoutList },
  { key: "planned", label: "מתוכננות", icon: CalendarCheck },
  { key: "held", label: "התקיימו", icon: CircleCheck },
];
export const STATUS_KEYS = STATUS_FILTERS.map((f) => f.key);

// מצב ההרצאה לפי השלב המחושב בלוח, או null כשהפנייה אינה הרצאה (עדיין בטיפול, בוטלה או לא התקיימה).
export function lectureKindOf(o) {
  if (o.boardState === "done") return "held";
  if (o.boardState === "open" && o.status === "אושרה") return "planned";
  return null;
}

// הפניות → הרצאות. day = מועד ההרצאה; בהרצאה שהתקיימה בלי מועד — מועד תיעוד הביצוע.
export function toLectures(opportunities) {
  return opportunities
    .map((o) => {
      const kind = lectureKindOf(o);
      if (!kind) return null;
      return { ...o, kind, day: o.date || (kind === "held" ? o.executionDate || "" : "") };
    })
    .filter(Boolean);
}

// חיפוש חופשי (לקוח, נושא, מרצה, מיקום) וסינון לפי מרצה.
export function matchesLecture(l, { query, lecturer }, nameOf) {
  if (lecturer && l.lecturer !== lecturer) return false;
  const q = String(query || "").trim().toLowerCase();
  if (!q) return true;
  return [l.org, l.contact, l.requestedTopic, l.topic, nameOf(l.lecturer), l.location].some((v) => String(v || "").toLowerCase().includes(q));
}

const stamp = (l) => `${l.day || "9999-99-99"}T${l.time || "99:99"}`;
// מתוכננות — הקרובה קודם; התקיימו — האחרונה קודם. הרצאה בלי מועד תמיד בסוף.
export const sortPlanned = (items) => [...items].sort((a, b) => stamp(a).localeCompare(stamp(b)));
export const sortHeld = (items) =>
  [...items].sort((a, b) => (!a.day || !b.day ? Number(!a.day) - Number(!b.day) : stamp(b).localeCompare(stamp(a))));

// שם החודש בעברית — כמו בכותרת היומן (״דצמבר 2026״).
export const monthLabel = (key) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("he-IL", { month: "long", year: "numeric" });
};

// קיבוץ רשימה ממוינת לפי חודש, בסדר שבו החודשים מופיעים. בלי מועד — קבוצה אחרונה ״ללא מועד״.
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

// מונים לפי מצב — לכותרת ולמסנן המצב.
export function countByKind(items) {
  const out = { all: items.length, planned: 0, held: 0 };
  items.forEach((l) => (out[l.kind] += 1));
  return out;
}

// תיאור מילולי של יום ביומן, לקורא מסך: ״2 הרצאות: 1 מתוכננת, 1 התקיימה״.
export function dayCountText(events) {
  if (!events.length) return "אין הרצאות";
  const parts = KIND_ORDER.map((k) => [k, events.filter((e) => e.kind === k).length])
    .filter(([, n]) => n)
    .map(([k, n]) => `${n} ${n === 1 ? LECTURE_KINDS[k].label : k === "planned" ? "מתוכננות" : "התקיימו"}`);
  return `${events.length === 1 ? "הרצאה אחת" : `${events.length} הרצאות`}: ${parts.join(", ")}`;
}
