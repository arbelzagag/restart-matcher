import { Hand, AlertCircle, LayoutGrid, AlertTriangle, BellRing } from "lucide-react";
import { nextActionOf } from "@/lib/next-action";
import { isUrgentCard, isFollowupDue, URGENT_DAYS } from "@/lib/board-cards";
import { BOARD_GROUPS } from "@/lib/board-groups";

// מסנני המיקוד בלוח — תצוגה בלבד: אינם שלבים ואינם משנים סטטוס, ופנייה יכולה להתאים ליותר ממסנן אחד.
// התנאים הם התנאים הקיימים; ההסבר (tip) מתאר אותם כפי שהם.
const needsNir = (o) => o.assignmentAtRisk || nextActionOf(o)?.needsNir;

export const FILTERS = [
  {
    key: "all", label: "כל הפעילות", icon: LayoutGrid, test: () => true,
    tip: "כל הפניות הפתוחות, מפנייה חדשה ועד הרצאה מתוכננת. הרצאות שהתקיימו מוצגות בנפרד ואינן נספרות כאן",
  },
  {
    key: "mine", label: "דורשות טיפול", icon: Hand, test: needsNir, empty: "אין כרגע פניות שדורשות טיפול",
    tip: "הצעד הבא אצלך: חזרה ללקוח בפנייה חדשה, שליחת בקשות זמינות בבירור, שיבוץ כשמרצה אישר זמינות, בחירת מרצים כשאף מרצה לא אישר או כשאין בקשות פתוחות, תיעוד ביצוע כשמועד ההרצאה הגיע, או שיבוץ בסיכון",
  },
  {
    key: "followup", label: "מעקבים להיום", icon: BellRing, test: isFollowupDue, empty: "אין כרגע מעקבים להיום",
    tip: "פניות שקבעת להן מעקב בתיעוד הטיפול, והמועד שלו הגיע או עבר. המעקב מופיע בכרטיס, ואפשר לסגור או לקבוע חדש מתוך הפנייה",
  },
  {
    key: "urgent", label: "דחופות", icon: AlertCircle, test: isUrgentCard, empty: "אין כרגע פניות דחופות",
    tip: `פנייה פתוחה שטרם שובץ לה מרצה, ומועד ההרצאה בעוד ${URGENT_DAYS} ימים או פחות, או שכבר עבר. הרצאות מתוכננות ופניות בלי מועד אינן נכללות`,
  },
  {
    key: "risk", label: "בסיכון", icon: AlertTriangle, test: (o) => !!o.assignmentAtRisk, empty: "אין כרגע פניות בסיכון",
    tip: "הרצאה שכבר שובץ לה מרצה, והמרצה המשובץ שינה את תשובת הזמינות שלו כך שאינו מאשר עוד את המועד",
  },
];
export const FILTER_KEYS = FILTERS.map((f) => f.key);
export const filterTest = (key) => (FILTERS.find((f) => f.key === key) || FILTERS[0]).test;

// מסנן קטגוריה אחד לכל הלוח — לפי שלוש הקבוצות הקיימות.
export const CATEGORIES = [{ key: "all", label: "כל הקטגוריות" }, ...BOARD_GROUPS.map((g) => ({ key: g.key, label: g.title }))];
export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key);
const GROUP_OF_STATUS = Object.fromEntries(BOARD_GROUPS.flatMap((g) => g.lanes.map((l) => [l.status, g.key])));
export const inCategory = (o, category) => category === "all" || GROUP_OF_STATUS[o.status] === category;

// הודעת מצב ריק לפי מה שנבחר בפועל.
export function emptyMessage({ filter, category, query }) {
  const group = BOARD_GROUPS.find((g) => g.key === category);
  const where = group ? ` בקטגוריית ${group.title}` : "";
  const q = query.trim();
  if (q) {
    const more = filter !== "all" || group ? " במסננים שנבחרו" : "";
    return { title: "לא נמצאו פניות התואמות לחיפוש", hint: `אין פנייה שבה שם הלקוח, איש הקשר או מספר הפנייה כוללים ״${q}״${more}` };
  }
  const f = FILTERS.find((x) => x.key === filter);
  if (f?.empty) return { title: f.empty + where, hint: f.tip };
  return { title: `אין כרגע פניות פעילות${where}`, hint: null };
}