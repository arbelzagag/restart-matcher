import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, History, Loader2 } from "lucide-react";
import { adminListActivity } from "@/lib/activity-log-fns";
import { cn } from "@/lib/utils";
import ActivityTimeline from "./ActivityTimeline";

// ציר הזמן של פנייה אחת: מה קרה ומתי, מקובץ לפי ימים. פתוח כברירת מחדל ומתרענן כשהפנייה משתנה.
export default function InquiryActivityLog({ opportunityId, version }) {
  const list = useServerFn(adminListActivity);
  const [open, setOpen] = useState(true);
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    list({ data: { opportunityId: String(opportunityId), limit: 100 } })
      .then((r) => { setFailed(false); setRows(r); })
      .catch(() => { setFailed(true); setRows([]); });
  }, [open, opportunityId, version]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="rounded-xl border border-border bg-card">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-2 px-4 py-3 text-right">
        <History className="h-4 w-4 text-primary" aria-hidden="true" />
        <span className="flex-1 text-[15px] font-bold text-foreground">מה קרה בפנייה</span>
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open && (
        <div className="max-h-[520px] overflow-y-auto border-t border-border px-4 py-1">
          {failed
            ? <p role="alert" className="py-8 text-center text-[14px] font-medium text-destructive">לא הצלחנו לטעון את היומן. נסו לרענן את העמוד</p>
            : rows === null
            ? <div className="flex items-center justify-center py-6 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /></div>
            : <ActivityTimeline rows={rows} empty="עוד אין פעולות ביומן לפנייה הזו" />}
        </div>
      )}
    </section>
  );
}
