import { Loader2, Send, X, CheckCircle2, AlertCircle, MoreVertical, UserCheck } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import OpenDateBadge from "@/components/OpenDateBadge";

// סיכום הבחירה ושליחת בקשות הזמינות. וואטסאפ נפתח מכרטיס המרצה אחרי השליחה.
// חסימה מוצגת כסיבה אחת ברורה — אותה מדיניות שהשרת אוכף.
// override.labels — חסרים רק תאריך, שעה או מחיר: ניר יכול לסמן במפורש «לשלוח בכל זאת».
// onDirect(lecturerId) — ״שיבוץ ישיר״ מתפריט ⋯: ניר כבר דיבר עם המרצה, בלי לשלוח בקשה. רק כשנבחר מרצה אחד.
export default function LecturerSendBar({ chosen, sentIds, onRemove, onSend, canSend, blockers = [], override, busy, onDirect }) {
  const chosenNew = chosen.filter((l) => !sentIds.has(l.id));
  const overrideLabels = override?.labels || [];
  return (
    // צמוד מעל סרגל הפעולה הראשי, כך ששניהם נשארים גלויים בגלילה ואינם מסתירים זה את זה.
    <div className="sticky bottom-[4.75rem] z-10 rounded-xl border border-border bg-card px-4 py-3 shadow-[0_6px_20px_rgba(18,54,59,0.08)]">
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-primary px-2 text-[14px] font-bold text-primary-foreground">{chosenNew.length}</span>
            <span className="text-[15px] font-bold text-foreground">{chosenNew.length ? "מרצים נבחרו" : "עוד לא נבחרו מרצים"}</span>
          </div>
          {chosenNew.length > 0 && (
            <>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {chosenNew.map((l) => (
                  <button key={l.id} type="button" onClick={() => onRemove(l.id)} className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[12px] font-semibold text-primary transition-opacity hover:opacity-75">
                    {l.name} <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
              <p className={`mt-2 flex items-start gap-1.5 text-[12px] font-medium ${canSend ? "text-primary" : "text-muted-foreground"}`}>
                {canSend ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                {canSend
                  ? override?.on ? `שליחה בלי ${overrideLabels.join(", ")} — באישורך` : "פרטי ההזמנה הושלמו — אפשר לשלוח"
                  : blockers[0] || "אי אפשר לשלוח בקשות זמינות עדיין"}
              </p>
              {overrideLabels.length > 0 && (
                <label className="mt-2 flex cursor-pointer items-start gap-2 text-[12.5px] font-medium text-foreground">
                  <input
                    type="checkbox"
                    checked={!!override.on}
                    onChange={(e) => override.set(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                  />
                  <span>לשלוח בכל זאת, בלי: {overrideLabels.join(", ")}</span>
                </label>
              )}
              {override?.on && override.openDate && (
                <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground">
                  <OpenDateBadge /> תישלח כבקשה עם מועד פתוח: המרצים יתבקשו לסמן עניין או להציע מועדים
                </p>
              )}
            </>
          )}
        </div>
        <button type="button" onClick={() => onSend(chosenNew.map((l) => l.id))} disabled={!chosenNew.length || !canSend || !!busy} className="btn-secondary h-10 px-5 text-[14px]">
          {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {chosenNew.length > 1 ? `שליחת בקשת זמינות ל־${chosenNew.length} מרצים` : "שליחת בקשת זמינות"}
        </button>
        {onDirect && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                disabled={!!busy}
                title="פעולות נוספות"
                aria-label="פעולות נוספות"
                className="grid h-10 w-10 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" dir="rtl" className="w-64">
              <DropdownMenuItem
                disabled={chosenNew.length !== 1}
                onSelect={() => chosenNew.length === 1 && onDirect(chosenNew[0].id)}
                className="gap-2 text-[13px] font-semibold"
              >
                <UserCheck className="h-4 w-4" />
                {chosenNew.length === 1 ? `שיבוץ ישיר: ${chosenNew[0].name}…` : "שיבוץ ישיר (בוחרים מרצה אחד)"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}