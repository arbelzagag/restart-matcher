import { ExternalLink, FolderOpen, UserRoundSearch } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { mismatchMondayLink, mismatchRecordLink, mismatchTitle, mondaySide, systemSide } from "@/lib/monday/lecturer-mismatch";

const fmt = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");

// תווית בסרגל הלוח כשבמאנדי נבחר לפנייה מרצה אחר מזה שבמערכת. לחיצה פותחת את הרשימה.
export function MondayMismatchChip({ count, onOpen }) {
  if (!count) return null;
  return (
    <button type="button" onClick={onOpen}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-2.5 text-[13px] font-semibold text-sky-900 hover:bg-sky-100">
      <UserRoundSearch className="h-4 w-4 text-sky-700" aria-hidden="true" />
      {mismatchTitle(count)}
    </button>
  );
}

// הרשימה: לכל פנייה — הארגון והתאריך, מי במאנדי ומי במערכת, וקישורים לפנייה ולמאנדי.
export function MondayMismatchDialog({ mismatches, open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px]">
        <DialogHeader className="pr-8">
          <DialogTitle className="flex items-center gap-2">
            <UserRoundSearch className="h-5 w-5 text-sky-700" aria-hidden="true" /> {mismatchTitle(mismatches.length)}
          </DialogTitle>
          <DialogDescription className="text-foreground/80">
            השיבוץ נעשה רק במערכת, כי הוא שולח הודעה למרצה וקובע את התשלום. כדי לשבץ את המרצה שבחרת במאנדי, פתחי את הפנייה ושבצי אותו שם. אחרי השיבוץ מאנדי מתעדכן לבד.
          </DialogDescription>
        </DialogHeader>
        <ul className="max-h-[55vh] space-y-2.5 overflow-y-auto">
          {mismatches.map((m) => (
            <li key={m.itemId} className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-[13.5px] text-foreground">
              <p className="font-semibold">ארגון: {m.name || "—"}{m.date ? ` · תאריך ההרצאה ${fmt(m.date)}` : ""}</p>
              <p className="mt-1">{mondaySide(m)}</p>
              <p>{systemSide(m)}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a href={mismatchRecordLink(m)} className="btn-secondary h-8 px-2.5 text-[13px]"><FolderOpen className="h-4 w-4" /> פתיחת הפנייה</a>
                <a href={mismatchMondayLink(m)} target="_blank" rel="noreferrer" className="btn-ghost h-8 px-2.5 text-[13px]"><ExternalLink className="h-4 w-4" /> פתיחה במאנדי</a>
              </div>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
