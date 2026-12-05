import { CheckCircle2, Circle, MessageCircle, Target, ArrowLeft } from "lucide-react";

// הכוונת שיחה והחלטה לכל שלב — מוצגת בראש הדיאלוג כדי לעזור לניר לנהל את השיחה וההחלטה.
// מציג: מטרת השלב + ההחלטה, תסריט שיחה קצר (שאלות/ניסוחים), מה קיים ומה חסר, והצעד הבא.

import { STAGE_GUIDES } from "@/lib/stage-guides";

// הפרטים שכדאי לוודא בכל שלב — מה קיים ומה חסר.
export const FIELDS_BY_STATUS = {
  "חדשה": [
    { key: "org", label: "ארגון" },
    { key: "contact", label: "איש קשר" },
    { key: "topic", label: "נושא" },
    { key: "date", label: "תאריך" },
    { key: "time", label: "שעה" },
    { key: "participants", label: "משתתפים" },
    { key: "fee", label: "מחיר" },
  ],
  "פרטים אושרו": [
    { key: "date", label: "תאריך" },
    { key: "time", label: "שעה" },
    { key: "participants", label: "משתתפים" },
    { key: "topic", label: "נושא" },
  ],
  "ממתין לתשובות": [{ key: "lecturer", label: "אישור זמינות", fromAnswers: true }],
  "מרצה נבחר": [
    { key: "date", label: "תאריך" },
    { key: "time", label: "שעה" },
    { key: "location", label: "מיקום" },
    { key: "fee", label: "מחיר" },
  ],
  "אושרה": [
    { key: "date", label: "תאריך הרצאה" },
    { key: "lecturer", label: "מרצה משובץ" },
  ],
};

export function ConversationGuide({ opportunity }) {
  const base = STAGE_GUIDES[opportunity.status];
  if (!base || opportunity.status === "בוצעה") return null;
  const guide = { ...base, fields: FIELDS_BY_STATUS[opportunity.status] || [] };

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
    return v ? "שובץ" : "—";
  }
  return String(v);
}

export default ConversationGuide;