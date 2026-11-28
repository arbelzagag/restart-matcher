import { CheckCircle2, Circle, AlertCircle } from "lucide-react";
import { stageByStatus } from "@/lib/stages";

// לוח "תורך" — מה נעשה, מה נשאר, איזה פרטים חסרים.
export function ProfileGuidance({ opportunity: o }) {
  const stage = stageByStatus(o.status);
  const missing = getMissingDetails(o);
  const done = getDoneSteps(o);
  const guidance = getNextAction(o);

  return (
    <section
      className="rounded-2xl border p-5"
      style={{ borderColor: `hsl(${stage.fg} / 0.25)`, background: `hsl(${stage.bg} / 0.5)` }}
    >
      <div className="flex items-center gap-2">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full text-[14px] font-bold text-white"
          style={{ background: `hsl(${stage.fg})` }}
        >
          {stage.num}
        </span>
        <h2 className="text-[18px] font-bold" style={{ color: `hsl(${stage.fg})` }}>
          תורך עכשיו
        </h2>
      </div>

      <p className="mt-3 text-[16px] font-semibold text-foreground">{guidance.title}</p>
      <p className="mt-1 text-[15px] text-muted-foreground">{guidance.desc}</p>

      {/* מה נעשה */}
      {done.length > 0 && (
        <div className="mt-4">
          <div className="text-[13px] font-semibold text-muted-foreground">מה נעשה</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {done.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-[13px] font-medium text-foreground"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                {d}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* פרטים חסרים */}
      {missing.length > 0 && o.status !== "בוצעה" && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50/60 p-3">
          <div className="flex items-center gap-1.5 text-[14px] font-semibold text-red-700">
            <AlertCircle className="h-4 w-4" />
            פרטים שחסרים בפנייה
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {missing.map((m) => (
              <span
                key={m}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[13px] font-semibold text-red-700"
              >
                <Circle className="h-3 w-3" />
                {m}
              </span>
            ))}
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

function getNextAction(o) {
  switch (o.status) {
    case "חדשה":
      return { title: "חזור ללקוח לאימות פרטים ומחיר", desc: "שיחת אימות — מלא את הפרטים החסרים ואשר את המחיר עם הלקוח." };
    case "פרטים אושרו":
      return { title: "שלח בקשות זמינות למרצים", desc: "בחר מרצים מהרשימה המומלצת או ממאגר המרצים ושלח זימונים." };
    case "ממתין לתשובות":
      return { title: "בחר מרצה מתוך המאשרים", desc: "בדוק מי אישר זמינות ובחר ידנית את המרצה המתאים." };
    case "מרצה נבחר":
      return { title: "אשר הזמנה ושלח פרטים", desc: "שלח אישור למרצה הנבחר וללקוח, ועדכן את שאר המרצים." };
    case "אושרה":
      return { title: "סמן כבוצעה לאחר ההרצאה", desc: "סמן ידנית רק לאחר שההרצאה התקיימה בפועל." };
    case "בוצעה":
      return { title: "התיק הושלם", desc: "ההרצאה בוצעה. ניתן לעדכן סטטוס תשלום ב-Monday." };
    default:
      return { title: "", desc: "" };
  }
}

export default ProfileGuidance;