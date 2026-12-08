import { Bell } from "lucide-react";
import { fmtNaive } from "@/lib/customer-activity";

// כבר קיים מעקב פעיל — מציגים אותו ומבקשים אישור מפורש לפני החלפה.
export default function FollowupReplaceConfirm({ current, busy, onReplace, onKeep, onBack }) {
  return (
    <div className="rounded-lg border border-board-match/30 bg-board-match-soft/60 px-3 py-2.5" role="alert">
      <p className="text-[13px] font-bold text-foreground">כבר קיים מעקב פעיל לפנייה</p>
      <p className="mt-1 flex items-start gap-1.5 text-[12.5px] text-foreground/80">
        <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-board-match" aria-hidden="true" />
        <span>
          <span dir="ltr" className="tabular-nums">{fmtNaive(current.at)}</span>
          {current.action && ` · ${current.action}`}
        </span>
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} onClick={onReplace} className="btn-primary !h-8 !px-3 !text-[13px]">החלפת המעקב</button>
        <button type="button" disabled={busy} onClick={onKeep} className="btn-ghost !h-8 !px-3 !text-[13px]">שמירה בלי להחליף</button>
        <button type="button" disabled={busy} onClick={onBack} className="text-[12.5px] font-semibold text-muted-foreground hover:text-foreground">חזרה לעריכה</button>
      </div>
    </div>
  );
}