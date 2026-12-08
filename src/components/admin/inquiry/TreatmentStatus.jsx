import { CircleDot, Loader2 } from "lucide-react";
import { OUTCOMES, labelOf } from "@/lib/customer-activity";
import { fmtDateTime } from "@/lib/treatment-history";
import { cn } from "@/lib/utils";

const TONE = {
  no_answer: "text-board-match",
  in_progress: "text-primary",
  awaiting_client: "text-board-sales",
  no_open_treatment: "text-board-ops",
};

// מצב הטיפול הנוכחי — לפי הפעילות האחרונה ששינתה אותו, ומועד העדכון.
export default function TreatmentStatus({ state, loading }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-muted/50 px-3 py-2">
      {loading ? (
        <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
      ) : (
        <CircleDot className={cn("mt-0.5 h-4 w-4 shrink-0", state ? TONE[state.outcome] : "text-muted-foreground")} aria-hidden="true" />
      )}
      <div className="min-w-0">
        <p className="text-[11.5px] font-semibold text-muted-foreground">מצב הטיפול</p>
        <p className="text-[14px] font-bold leading-snug text-foreground">
          {loading ? "טוען…" : state ? labelOf(OUTCOMES, state.outcome) : "טרם נוצר קשר"}
        </p>
        {state && (
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            עודכן · <span dir="ltr" className="tabular-nums">{fmtDateTime(state.created_date)}</span>
          </p>
        )}
      </div>
    </div>
  );
}