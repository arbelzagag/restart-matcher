import { Loader2, Lock, Send } from "lucide-react";
import OpenDateBadge from "@/components/OpenDateBadge";

const NOTE = "text-[12.5px] text-muted-foreground";

// סוף אזור הבחירה. במצב הרגיל של שלב 2 שולחים מהכפתור שבסרגל השלבים, וכאן רק שורה שמסבירה.
// הכפתור מופיע כאן רק כשהסרגל לא שולח: פנייה למרצים נוספים, או שליחה בלי תאריך, שעה או מחיר באישור מפורש.
// חסימה מוצגת כסיבה אחת ברורה — אותה מדיניות שהשרת אוכף.
export default function LecturerSendBar({ chosen, stageNum, more, onSend, canSend, blockers = [], override, busy }) {
  const labels = override?.labels || [];
  if (stageNum === 1 && !canSend) {
    return <p className={NOTE}>אפשר כבר לסמן. השליחה למרצים נפתחת אחרי שמסמנים «השיחה התקיימה».</p>;
  }
  if (stageNum === 2 && !more && canSend && !labels.length) {
    return <p className={NOTE}>{chosen.length ? "שולחים מהכפתור בסרגל השלבים למעלה." : "מסמנים מרצים, ושולחים מהכפתור בסרגל השלבים למעלה."}</p>;
  }
  if (!chosen.length) return <p className={NOTE}>מסמנים מרצים כדי לשלוח להם בקשת זמינות.</p>;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[14px] bg-muted/50 px-4 py-3">
      <div className="min-w-0 flex-1 basis-[220px] space-y-1.5">
        {!canSend && (
          <p className="flex items-start gap-1.5 text-[12.5px] font-medium text-muted-foreground">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {blockers[0] || "אי אפשר לשלוח בקשות זמינות עדיין"}
          </p>
        )}
        {labels.length > 0 && (
          <label className="flex cursor-pointer items-start gap-2 text-[12.5px] font-medium text-foreground">
            <input type="checkbox" checked={!!override.on} onChange={(e) => override.set(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" />
            <span>לשלוח בכל זאת, בלי: {labels.join(", ")}</span>
          </label>
        )}
        {override?.on && override.openDate && (
          <p className="flex flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground">
            <OpenDateBadge /> המרצים יתבקשו לסמן עניין או להציע מועדים
          </p>
        )}
        {canSend && !labels.length && <p className={NOTE}>הבקשה תישלח ל{chosen.map((l) => l.name).join(", ")}</p>}
      </div>
      <button type="button" onClick={() => onSend(chosen.map((l) => l.id))} disabled={!canSend || !!busy} className="btn-primary h-9 px-4 text-[13.5px]">
        {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {chosen.length > 1 ? `שליחה ל־${chosen.length} מרצים` : "שליחת בקשת זמינות"}
      </button>
    </div>
  );
}
