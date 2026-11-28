import { CheckCircle2, Circle, MessageCircle, Target, ArrowLeft } from "lucide-react";

// הכוונת שיחה והחלטה לכל שלב — מוצגת בראש הדיאלוג כדי לעזור לניר לנהל את השיחה וההחלטה.
// מציג: מטרת השלב + ההחלטה, תסריט שיחה קצר (שאלות/ניסוחים), מה קיים ומה חסר, והצעד הבא.

const GUIDE_BY_STATUS = {
  "חדשה": {
    goal: "לאמת את פרטי הפנייה מול הלקוח ולסגור מחיר",
    decision: "האם הפרטים שלמים והמחיר אושר? האם להמשיך לשלב בדיקת זמינות?",
    needsCall: true,
    script: [
      "שלום, מדבר ניר מ-RESTART. קיבלתי את הפנייה שלך — לוודא כמה פרטים.",
      "התאריך שביקשת הוא ___? יש גמישות בתאריך או בשעה?",
      "כמה משתתפים צפויים? מאיזה קהל מדובר?",
      "התקציב שלכם הוא בסביבות ___? אציע לך 2–3 מרצים מתאימים.",
    ],
    fields: [
      { key: "org", label: "ארגון" },
      { key: "contact", label: "איש קשר" },
      { key: "topic", label: "נושא" },
      { key: "date", label: "תאריך" },
      { key: "time", label: "שעה" },
      { key: "participants", label: "משתתפים" },
      { key: "fee", label: "מחיר" },
    ],
    nextStep: "מילוי פרטים חסרים ושמירה — ההזדמנות עוברת לשלב בדיקת זמינות אצל מרצים.",
  },
  "פרטים אושרו": {
    goal: "לבחור מרצים רלוונטיים ולשלוח להם בקשת זמינות",
    decision: "אילו מרצים לזמן? כמה מרצים לגבות כדי לייעל את הסגירה?",
    needsCall: false,
    script: [
      "בחר מרצים מומלצים לפי הנושא והקהל, או הוסף מרצים ידנית.",
      "המלצה: 3–5 מרצים לכיסוי זמינות מיטבי.",
      "הזמנה תישלח באימייל עם פרטי ההרצאה ובקשת אישור.",
    ],
    fields: [
      { key: "date", label: "תאריך" },
      { key: "time", label: "שעה" },
      { key: "participants", label: "משתתפים" },
      { key: "topic", label: "נושא" },
    ],
    nextStep: "שליחת בקשות זמינות — ההזדמנות עוברת להמתנה לתשובות מרצים.",
  },
  "ממתין לתשובות": {
    goal: "לעקוב אחר תשובות מרצים ולבחור את המרצה שאישר",
    decision: "איזה מרצה שאישר זמינות הכי מתאים? האם לשלוח תזכורת למרצים שטרם ענו?",
    needsCall: false,
    script: [
      "בדוק כמה מרצים אישרו, כמה עדיין ממתינים.",
      "אם יש לפחות מרצה אחד מאשר — בחר את המתאים ביותר.",
      "אם אף אחד לא ענה — שלח תזכורת והמתן עוד יום.",
    ],
    fields: [
      { key: "lecturer", label: "מרצה שאישר", fromAnswers: true },
    ],
    nextStep: "בחירת מרצה — ההזדמנות עוברת לשלב אישור ושליחת פרטים למרצה וללקוח.",
  },
  "מרצה נבחר": {
    goal: "לאשר את ההזמנה ולשלוח פרטים למרצה וללקוח",
    decision: "האם כל הפרטים נכונים? האם לשלוח אישור לשני הצדדים?",
    needsCall: true,
    script: [
      "ללקוח: ניר מ-RESTART. שיבצנו את המרצה ___ לתאריך ___. נשלח לך אישור במייל.",
      "למרצה: ניר מ-RESTART. אישרת את התאריך. שולח לך אישור רשמי עם פרטי ההרצאה.",
      "ודא שכתובות המייל של המרצה והלקוח נכונות לפני שליחה.",
    ],
    fields: [
      { key: "lecturer", label: "מרצה נבחר" },
      { key: "date", label: "תאריך" },
      { key: "time", label: "שעה" },
      { key: "fee", label: "מחיר" },
    ],
    nextStep: "שליחת אישורים — ההזדמנות עוברת לסטטוס מתוכננת וממתינה לביצוע.",
  },
  "אושרה": {
    goal: "להמתין לביצוע ההרצאה ולסמן כבוצעה לאחר מכן",
    decision: "האם ההרצאה התקיימה בפועל? האם המרצה והלקוח אישרו השלמה?",
    needsCall: false,
    script: [
      "סמן כבוצעה רק לאחר שההרצאה התקיימה בפועל.",
      "אל תסמן אוטומטית לפי תאריך — הרצאות שבוטלו לא יסומנו.",
      "מומלץ: ודא עם המרצה שההרצאה עברה בהצלחה לפני הסימון.",
    ],
    fields: [
      { key: "date", label: "תאריך הרצאה" },
      { key: "lecturer", label: "מרצה" },
    ],
    nextStep: "סימון בוצעה — ההזדמנות נסגרת ומתועדת כהרצאה שהתקיימה.",
  },
};

export function ConversationGuide({ opportunity }) {
  const guide = GUIDE_BY_STATUS[opportunity.status];
  if (!guide) return null;

  const existing = guide.fields.filter((f) => hasValue(opportunity, f));
  const missing = guide.fields.filter((f) => !hasValue(opportunity, f));

  return (
    <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
      {/* מטרה והחלטה */}
      <div className="flex gap-2.5">
        <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <div>
          <div className="text-[14px] font-bold text-foreground">{guide.goal}</div>
          <div className="mt-0.5 text-[13px] text-muted-foreground">
            <span className="font-semibold text-foreground">ההחלטה: </span>
            {guide.decision}
          </div>
        </div>
      </div>

      {/* תסריט שיחה או הנחיות */}
      <div className="rounded-lg border border-border bg-card p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-foreground">
          <MessageCircle className="h-3.5 w-3.5 text-primary" />
          {guide.needsCall ? "תסריט לשיחה" : "הנחיות"}
        </div>
        <ul className="space-y-1.5">
          {guide.script.map((line, i) => (
            <li key={i} className="flex gap-2 text-[13.5px] leading-relaxed text-foreground/90">
              <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-primary/60" />
              {line}
            </li>
          ))}
        </ul>
      </div>

      {/* מה קיים ומה חסר */}
      {guide.fields.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {existing.map((f) => (
            <span
              key={`e${f.key}`}
              className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50/60 px-2.5 py-1 text-[12.5px] font-medium text-green-700"
            >
              <CheckCircle2 className="h-3 w-3" />
              {f.label}: {formatVal(opportunity, f)}
            </span>
          ))}
          {missing.map((f) => (
            <span
              key={`m${f.key}`}
              className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50/60 px-2.5 py-1 text-[12.5px] font-medium text-amber-700"
            >
              <Circle className="h-3 w-3" />
              {f.label} — חסר
            </span>
          ))}
        </div>
      )}

      {/* צעד הבא */}
      <div className="flex items-start gap-2 rounded-lg bg-accent/50 px-3 py-2">
        <ArrowLeft className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-foreground" />
        <div>
          <div className="text-[12.5px] font-bold text-accent-foreground">הצעד הבא</div>
          <div className="text-[13px] text-accent-foreground/90">{guide.nextStep}</div>
        </div>
      </div>
    </div>
  );
}

function hasValue(opp, f) {
  if (f.fromAnswers) return (opp.answers?.approved || 0) > 0;
  const v = opp[f.key];
  return v != null && v !== "" && !(Array.isArray(v) && v.length === 0);
}

function formatVal(opp, f) {
  if (f.fromAnswers) return `${opp.answers.approved} אישרו`;
  const v = opp[f.key];
  if (f.key === "fee" && v) return `₪${v}`;
  if (f.key === "lecturer") {
    // lecturer stored as id — handled by parent context, show raw if present
    return v ? "נבחר" : "—";
  }
  return String(v);
}

export default ConversationGuide;