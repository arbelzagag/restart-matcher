import { CheckCircle2, Circle, AlertCircle, Target, MessageCircle, ArrowLeft, Clock, ListChecks } from "lucide-react";
import { stageByStatus } from "@/lib/stages";

// תורך עכשיו — לוח הכוונה מקיף בתיק הלקוח.
// מציג: מטרת השלב, ההחלטה הנדרשת, תסריט/הנחיות לשיחה, מה נעשה, מה פתוח/נשאר לסגור, פרטים חסרים, והצעד הבא.

const GUIDE_BY_STATUS = {
  "חדשה": {
    goal: "לאמת פרטים מול הלקוח ולסגור מחיר",
    decision: "הפרטים שלמים והמחיר אושר?",
    needsCall: true,
    script: [
      "שלום, מדבר ניר מ-RESTART. קיבלתי את הפנייה — לוודא כמה פרטים.",
      "התאריך שביקשת הוא ___? יש גמישות בתאריך או בשעה?",
      "כמה משתתפים צפויים ומאיזה קהל מדובר?",
      "התקציב בסביבות ___? אציע 2–3 מרצים מתאימים.",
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
    openItems: ["אימות פרטים עם הלקוח", "אישור מחיר"],
    nextStep: "מילוי פרטים חסרים ושמירה → התיק עובר לשלב בדיקת זמינות אצל מרצים",
  },
  "פרטים אושרו": {
    goal: "לבחור מרצים רלוונטיים ולשלוח בקשות זמינות",
    decision: "אילו מרצים לזמן? כמה מרצים לגבות?",
    needsCall: false,
    script: [
      "בחר מרצים מומלצים לפי נושא וקהל, או הוסף מרצים ידנית.",
      "המלצה: 3–5 מרצים לכיסוי זמינות מיטבי.",
      "הזמנה תישלח באימייל עם פרטי ההרצאה ובקשת אישור.",
    ],
    fields: [
      { key: "date", label: "תאריך" },
      { key: "time", label: "שעה" },
      { key: "participants", label: "משתתפים" },
      { key: "topic", label: "נושא" },
    ],
    openItems: ["בחירת מרצים לזימון", "שליחת בקשות זמינות"],
    nextStep: "שליחת בקשות זמינות → התיק עובר להמתנה לתשובות מרצים",
  },
  "ממתין לתשובות": {
    goal: "לעקוב אחר תשובות ולבחור את המרצה שאישר",
    decision: "איזה מרצה שאישר הכי מתאים? לשלוח תזכורת?",
    needsCall: false,
    script: [
      "בדוק כמה מרצים אישרו, כמה עדיין ממתינים.",
      "אם יש לפחות מרצה אחד מאשר — בחר את המתאים ביותר.",
      "אם אף אחד לא ענה — שלח תזכורת והמתן עוד יום.",
    ],
    fields: [
      { key: "lecturer", label: "מרצה שאישר", fromAnswers: true },
    ],
    openItems: ["מעקב תשובות מרצים", "בחירת מרצה מתוך המאשרים"],
    nextStep: "בחירת מרצה → התיק עובר לשלב אישור ושליחת פרטים",
  },
  "מרצה נבחר": {
    goal: "לאשר הזמנה ולשלוח פרטים למרצה וללקוח",
    decision: "כל הפרטים נכונים? לשלוח אישור לשני הצדדים?",
    needsCall: true,
    script: [
      "ללקוח: ניר מ-RESTART. שיבצנו את המרצה ___ לתאריך ___. נשלח אישור במייל.",
      "למרצה: ניר מ-RESTART. אישרת את התאריך. שולח אישור רשמי עם פרטי ההרצאה.",
      "ודא שכתובות המייל של המרצה והלקוח נכונות לפני שליחה.",
    ],
    fields: [
      { key: "lecturer", label: "מרצה נבחר" },
      { key: "date", label: "תאריך" },
      { key: "time", label: "שעה" },
      { key: "fee", label: "מחיר" },
    ],
    openItems: ["אישור הזמנה", "שליחת פרטים למרצה וללקוח"],
    nextStep: "שליחת אישורים → התיק עובר לסטטוס מתוכננת וממתינה לביצוע",
  },
  "אושרה": {
    goal: "להמתין לביצוע ולסמן כבוצעה לאחר מכן",
    decision: "ההרצאה התקיימה בפועל? המרצה והלקוח אישרו השלמה?",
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
    openItems: ["המתנה לביצוע ההרצאה", "סימון בוצעה לאחר ההרצאה"],
    nextStep: "סימון בוצעה → התיק נסגר ומתועד כהרצאה שהתקיימה",
  },
  "בוצעה": {
    goal: "התיק הושלם",
    decision: "—",
    needsCall: false,
    script: [],
    fields: [],
    openItems: [],
    nextStep: "ניתן לעדכן סטטוס תשלום ב-Monday",
  },
};

export function ProfileGuidance({ opportunity: o }) {
  const stage = stageByStatus(o.status);
  const guide = GUIDE_BY_STATUS[o.status];
  const missing = getMissingDetails(o);
  const done = getDoneSteps(o);
  const existing = guide?.fields?.filter((f) => hasValue(o, f)) || [];
  const missingFields = guide?.fields?.filter((f) => !hasValue(o, f)) || [];

  return (
    <section
      className="rounded-2xl border p-5"
      style={{ borderColor: `hsl(${stage.fg} / 0.25)`, background: `hsl(${stage.bg} / 0.5)` }}
    >
      {/* כותרת */}
      <div className="flex items-center gap-2">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full text-[14px] font-bold text-white"
          style={{ background: `hsl(${stage.fg})` }}
        >
          {stage.num}
        </span>
        <h2 className="text-[18px] font-bold" style={{ color: `hsl(${stage.fg})` }}>
          תורך עכשיו · {stage.label}
        </h2>
      </div>

      {/* מטרה + החלטה */}
      {guide && (
        <div className="mt-3 flex flex-col gap-1.5">
          <div className="flex gap-2.5">
            <Target className="mt-0.5 h-4 w-4 shrink-0" style={{ color: `hsl(${stage.fg})` }} />
            <div className="text-[15px] font-semibold text-foreground">{guide.goal}</div>
          </div>
          {guide.decision !== "—" && (
            <div className="flex gap-2.5">
              <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              <div className="text-[14px] text-muted-foreground">
                <span className="font-semibold text-foreground">ההחלטה: </span>
                {guide.decision}
              </div>
            </div>
          )}
        </div>
      )}

      {/* תסריט / הנחיות */}
      {guide && guide.script.length > 0 && (
        <div className="mt-3 rounded-xl border border-border bg-card p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-foreground">
            <MessageCircle className="h-3.5 w-3.5" style={{ color: `hsl(${stage.fg})` }} />
            {guide.needsCall ? "תסריט לשיחה עם הלקוח" : "הנחיות"}
          </div>
          <ul className="space-y-1.5">
            {guide.script.map((line, i) => (
              <li key={i} className="flex gap-2 text-[13.5px] leading-relaxed text-foreground/90">
                <span
                  className="mt-1.5 h-1 w-1 shrink-0 rounded-full"
                  style={{ background: `hsl(${stage.fg})` }}
                />
                {line}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* מה נעשה + מה פתוח */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {/* מה נעשה */}
        {done.length > 0 && (
          <div className="rounded-xl border border-green-200/60 bg-white/60 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-green-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              מה נעשה
            </div>
            <div className="flex flex-wrap gap-1.5">
              {done.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50/60 px-2.5 py-1 text-[12.5px] font-medium text-green-700"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {d}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* מה פתוח / נשאר לסגור */}
        {guide && guide.openItems.length > 0 && (
          <div className="rounded-xl border border-border bg-white/60 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-foreground">
              <Clock className="h-3.5 w-3.5" style={{ color: `hsl(${stage.fg})` }} />
              מה פתוח · נשאר לסגור
            </div>
            <div className="flex flex-wrap gap-1.5">
              {guide.openItems.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12.5px] font-medium"
                  style={{
                    borderColor: `hsl(${stage.fg} / 0.3)`,
                    color: `hsl(${stage.fg})`,
                    background: `hsl(${stage.bg})`,
                  }}
                >
                  <Circle className="h-3 w-3" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* פרטים חסרים */}
      {(missing.length > 0 || missingFields.length > 0) && o.status !== "בוצעה" && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/50 p-3">
          <div className="flex items-center gap-1.5 text-[14px] font-semibold text-amber-700">
            <AlertCircle className="h-4 w-4" />
            פרטים שחסרים בפנייה
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {missing.map((m) => (
              <span
                key={m}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-white px-2.5 py-0.5 text-[12.5px] font-semibold text-amber-700"
              >
                <Circle className="h-3 w-3" />
                {m}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* פרטים קיימים */}
      {existing.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {existing.map((f) => (
            <span
              key={`e${f.key}`}
              className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50/50 px-2.5 py-1 text-[12.5px] font-medium text-green-700"
            >
              <CheckCircle2 className="h-3 w-3" />
              {f.label}: {formatVal(o, f)}
            </span>
          ))}
        </div>
      )}

      {/* הצעד הבא */}
      {guide && (
        <div
          className="mt-4 flex items-start gap-2 rounded-xl px-4 py-3"
          style={{ background: `hsl(${stage.fg} / 0.08)`, border: `1px solid hsl(${stage.fg} / 0.2)` }}
        >
          <ArrowLeft className="mt-0.5 h-4 w-4 shrink-0" style={{ color: `hsl(${stage.fg})` }} />
          <div>
            <div className="text-[12.5px] font-bold" style={{ color: `hsl(${stage.fg})` }}>הצעד הבא</div>
            <div className="text-[14px] text-foreground/90">{guide.nextStep}</div>
          </div>
        </div>
      )}
    </section>
  );
}

function getMissingDetails(o) {
  const missing = [];
  if (!o.topic) missing.push("נושא");
  if (!o.audience) missing.push("קהל יעד");
  if (!o.date) missing.push("תאריך");
  if (!o.time) missing.push("שעה");
  if (!o.participants) missing.push("משתתפים");
  if (o.fee == null || o.fee === 0) missing.push("מחיר");
  return missing;
}

function getDoneSteps(o) {
  const done = [];
  const order = ["חדשה", "פרטים אושרו", "ממתין לתשובות", "מרצה נבחר", "אושרה", "בוצעה"];
  const idx = order.indexOf(o.status);
  if (idx >= 1) done.push("אימות פרטים ומחיר");
  if (idx >= 2) done.push("שליחת בקשות זמינות");
  if (idx >= 3) done.push("בחירת מרצה");
  if (idx >= 4) done.push("אישור הזמנה");
  if (idx >= 5) done.push("ביצוע ההרצאה");
  return done;
}

function hasValue(opp, f) {
  if (f.fromAnswers) return (opp.answers?.approved || 0) > 0;
  const v = opp[f.key];
  return v != null && v !== "" && !(Array.isArray(v) && v.length === 0);
}

function formatVal(opp, f) {
  if (f.fromAnswers) return `${opp.answers.approved} אישרו`;
  const v = opp[f.key];
  if (f.key === "fee" && v) return `₪${v.toLocaleString()}`;
  if (f.key === "lecturer") {
    return v ? "נבחר" : "—";
  }
  return String(v);
}

export default ProfileGuidance;