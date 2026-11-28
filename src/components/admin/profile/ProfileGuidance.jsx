import { useState } from "react";
import { CheckCircle2, Circle, AlertCircle, Target, MessageCircle, ArrowLeft, Clock, ListChecks, ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { stageByStatus } from "@/lib/stages";

// תורך עכשיו — לוח הכוונה מדויק עם חלוניות ניתנות להסתרה.
const GUIDE_BY_STATUS = {
  "חדשה": {
    goal: "לאמת פרטים ולסגור מחיר",
    decision: "הפרטים שלמים והמחיר אושר?",
    needsCall: true,
    script: [
      "שלום, ניר מ-RESTART. קיבלתי את הפנייה — לוודא כמה פרטים.",
      "התאריך שביקשת הוא ___? יש גמישות?",
      "כמה משתתפים ואיזה קהל?",
      "התקציב בסביבות ___?",
    ],
    openItems: ["אימות פרטים", "אישור מחיר"],
    nextStep: "מילוי פרטים ושמירה → בדיקת זמינות מרצים",
  },
  "פרטים אושרו": {
    goal: "לבחור מרצים ולשלוח בקשות זמינות",
    decision: "אילו מרצים לזמן?",
    needsCall: false,
    script: [
      "בחר מרצים מומלצים לפי נושא וקהל.",
      "המלצה: 3–5 מרצים.",
      "הזמנה תישלח באימייל עם פרטי ההרצאה.",
    ],
    openItems: ["בחירת מרצים", "שליחת בקשות זמינות"],
    nextStep: "שליחת בקשות זמינות → המתנה לתשובות",
  },
  "ממתין לתשובות": {
    goal: "לעקוב אחר תשובות ולבחור מרצה",
    decision: "איזה מרצה שאישר הכי מתאים?",
    needsCall: false,
    script: [
      "בדוק כמה מרצים אישרו.",
      "אם יש מאשר — בחר את המתאים ביותר.",
      "אם אף אחד לא ענה — שלח תזכורת.",
    ],
    openItems: ["מעקב תשובות", "בחירת מרצה"],
    nextStep: "בחירת מרצה → אישור ושליחת פרטים",
  },
  "מרצה נבחר": {
    goal: "לשלוח אישור למרצה וללקוח",
    decision: "כל הפרטים נכונים?",
    needsCall: true,
    script: [
      "ללקוח: שיבצנו את המרצה ___ לתאריך ___.",
      "למרצה: אישרת את התאריך. שולח אישור רשמי.",
      "ודא שכתובות המייל נכונות.",
    ],
    openItems: ["אישור הזמנה", "שליחת פרטים למרצה וללקוח"],
    nextStep: "שליחת אישורים → מתוכננת",
  },
  "אושרה": {
    goal: "להמתין לביצוע ולסמן כבוצעה",
    decision: "ההרצאה התקיימה?",
    needsCall: false,
    script: [
      "סמן כבוצעה רק לאחר שהתקיימה.",
      "אל תסמן אוטומטית לפי תאריך.",
    ],
    openItems: ["המתנה לביצוע", "סימון בוצעה"],
    nextStep: "סימון בוצעה → התיק נסגר",
  },
  "בוצעה": {
    goal: "התיק הושלם",
    decision: "—",
    needsCall: false,
    script: [],
    openItems: [],
    nextStep: "ניתן לעדכן סטטוס תשלום ב-Monday",
  },
};

export function ProfileGuidance({ opportunity: o }) {
  const stage = stageByStatus(o.status);
  const guide = GUIDE_BY_STATUS[o.status];
  const missing = getMissingDetails(o);
  const done = getDoneSteps(o);

  return (
    <section
      className="rounded-2xl border p-6"
      style={{ borderColor: `hsl(${stage.fg} / 0.25)`, background: `hsl(${stage.bg} / 0.4)` }}
    >
      {/* כותרת */}
      <div className="flex items-center gap-3">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-full text-[17px] font-bold text-white"
          style={{ background: `hsl(${stage.fg})` }}
        >
          {stage.num}
        </span>
        <div>
          <div className="text-[13px] font-semibold text-muted-foreground">תורך עכשיו</div>
          <h2 className="text-[20px] font-bold leading-tight" style={{ color: `hsl(${stage.fg})` }}>
            {stage.label}
          </h2>
        </div>
      </div>

      {/* מטרה + החלטה — תמיד גלוי */}
      {guide && (
        <div className="mt-4 space-y-2">
          <div className="flex items-start gap-2.5">
            <Target className="mt-0.5 h-5 w-5 shrink-0" style={{ color: `hsl(${stage.fg})` }} />
            <div className="text-[17px] font-semibold text-foreground">{guide.goal}</div>
          </div>
          {guide.decision !== "—" && (
            <div className="flex items-start gap-2.5">
              <ListChecks className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <div className="text-[16px] text-muted-foreground">
                <span className="font-semibold text-foreground">ההחלטה: </span>
                {guide.decision}
              </div>
            </div>
          )}
        </div>
      )}

      {/* פרטים חסרים — תמיד גלוי אם יש */}
      {missing.length > 0 && o.status !== "בוצעה" && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <span className="text-[14px] font-semibold text-amber-700">חסר:</span>
          {missing.map((m) => (
            <span key={m} className="rounded-full border border-amber-200 bg-white px-3 py-0.5 text-[13px] font-medium text-amber-700">
              {m}
            </span>
          ))}
        </div>
      )}

      {/* חלונית: מה נעשה · מה פתוח */}
      {guide && guide.openItems.length > 0 && (
        <Collapsible defaultOpen className="mt-4">
          <CollapsibleTrigger className="flex w-full items-center justify-between rounded-xl border border-border bg-card/80 px-4 py-2.5 text-right transition-colors hover:bg-card">
            <span className="flex items-center gap-2 text-[15px] font-bold text-foreground">
              <Clock className="h-4 w-4" style={{ color: `hsl(${stage.fg})` }} />
              מה נעשה · מה פתוח
            </span>
            <ChevronDown className="h-4 w-4 text-muted-foreground [[data-state=open]>&]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2">
            <div className="grid gap-3 sm:grid-cols-2">
              {done.length > 0 && (
                <div className="rounded-xl border border-green-200/60 bg-white/70 p-3">
                  <div className="mb-2 text-[14px] font-bold text-green-700">מה נעשה</div>
                  <div className="flex flex-wrap gap-1.5">
                    {done.map((d) => (
                      <span key={d} className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-[14px] font-medium text-green-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="rounded-xl border border-border bg-white/70 p-3">
                <div className="mb-2 text-[14px] font-bold text-foreground">מה פתוח</div>
                <div className="flex flex-wrap gap-1.5">
                  {guide.openItems.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[14px] font-medium"
                      style={{ color: `hsl(${stage.fg})`, background: `hsl(${stage.bg})` }}
                    >
                      <Circle className="h-3.5 w-3.5" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}

      {/* חלונית: הנחיות / תסריט */}
      {guide && guide.script.length > 0 && (
        <Collapsible className="mt-3">
          <CollapsibleTrigger className="flex w-full items-center justify-between rounded-xl border border-border bg-card/80 px-4 py-2.5 text-right transition-colors hover:bg-card">
            <span className="flex items-center gap-2 text-[15px] font-bold text-foreground">
              <MessageCircle className="h-4 w-4" style={{ color: `hsl(${stage.fg})` }} />
              {guide.needsCall ? "תסריט לשיחה" : "הנחיות"}
            </span>
            <ChevronDown className="h-4 w-4 text-muted-foreground [[data-state=open]>&]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2">
            <div className="rounded-xl border border-border bg-card p-4">
              <ul className="space-y-2.5">
                {guide.script.map((line, i) => (
                  <li key={i} className="flex gap-2.5 text-[15px] leading-relaxed text-foreground/90">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: `hsl(${stage.fg})` }} />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}

      {/* הצעד הבא — תמיד גלוי */}
      {guide && (
        <div
          className="mt-4 flex items-center gap-3 rounded-xl px-4 py-3"
          style={{ background: `hsl(${stage.fg} / 0.08)`, border: `1px solid hsl(${stage.fg} / 0.2)` }}
        >
          <ArrowLeft className="h-5 w-5 shrink-0" style={{ color: `hsl(${stage.fg})` }} />
          <div>
            <div className="text-[13px] font-bold" style={{ color: `hsl(${stage.fg})` }}>הצעד הבא</div>
            <div className="text-[16px] text-foreground">{guide.nextStep}</div>
          </div>
        </div>
      )}
    </section>
  );
}

function getMissingDetails(o) {
  const missing = [];
  if (!o.topic) missing.push("נושא");
  if (!o.audience) missing.push("קהל");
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
  if (idx >= 1) done.push("אימות פרטים");
  if (idx >= 2) done.push("שליחת בקשות");
  if (idx >= 3) done.push("בחירת מרצה");
  if (idx >= 4) done.push("אישור הזמנה");
  if (idx >= 5) done.push("ביצוע");
  return done;
}

export default ProfileGuidance;