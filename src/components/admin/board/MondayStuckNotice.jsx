import { AlertTriangle, ExternalLink, FolderOpen } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { BOARD_LABELS, mondayLinkOf, problemText, recordLinkOf } from "@/lib/monday/stuck";

const fmt = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");

export const stuckTitle = (n) => (n === 1 ? "שורה ממאנדי לא נכנסה למערכת" : `${n} שורות ממאנדי לא נכנסו למערכת`);

// תווית צהובה בסרגל הלוח כשיש שורות ממאנדי שלא נכנסו למערכת. לחיצה פותחת את הרשימה המלאה.
export function MondayStuckChip({ count, onOpen }) {
  if (!count) return null;
  return (
    <button type="button" onClick={onOpen}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 text-[13px] font-semibold text-amber-900 hover:bg-amber-100">
      <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
      {stuckTitle(count)}
    </button>
  );
}

// הרשימה: לכל שורה — הבורד, הארגון או המרצה, פרטים שמבדילים בין פניות, מה חסר, וקישורים לתיק ולמאנדי.
export function MondayStuckDialog({ problems, open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader className="pr-8">
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" /> {stuckTitle(problems.length)}
          </DialogTitle>
          <DialogDescription className="text-foreground/80">
            השינויים בשורות האלה במאנדי לא נשמרו אצלנו. שום דבר לא נמחק, ושאר השורות מסתנכרנות כרגיל. אחרי שמתקנים, השורה נכנסת לבד תוך דקה.
          </DialogDescription>
        </DialogHeader>
        <ul className="max-h-[55vh] space-y-2.5 overflow-y-auto">
          {problems.map((p, i) => {
            const details = [p.date ? `תאריך ההרצאה ${fmt(p.date)}` : "", p.contact ? `איש קשר: ${p.contact}` : "", p.topic ? `נושא: ${p.topic}` : ""].filter(Boolean);
            const record = recordLinkOf(p);
            const monday = mondayLinkOf(p);
            return (
              <li key={`${p.itemId || p.recordId || i}`} className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-[13.5px] text-foreground">
                <p className="text-[12px] font-semibold text-amber-800">בורד {BOARD_LABELS[p.board] || ""}</p>
                <p className="font-semibold">{p.board === "lecturers" ? "מרצה" : "ארגון"}: {p.name || "—"}</p>
                {details.length > 0 && <p className="text-[13px] text-foreground/80">{details.join(" · ")}</p>}
                <p className="mt-1">{problemText(p)}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {record && (
                    <a href={record} className="btn-secondary h-8 px-2.5 text-[13px]"><FolderOpen className="h-4 w-4" /> פתיחה בתיק</a>
                  )}
                  {monday && (
                    <a href={monday} target="_blank" rel="noreferrer" className="btn-ghost h-8 px-2.5 text-[13px]"><ExternalLink className="h-4 w-4" /> פתיחה במאנדי</a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
