import { CircleDot, Loader2 } from "lucide-react";
import { OUTCOMES, labelOf } from "@/lib/customer-activity";
import { fmtDateTime } from "@/lib/treatment-history";
import { cn } from "@/lib/utils";

const TONE = {
  no_answer: "text-board-match",
  in_progress: "text-primary",
  awaiting_client: "text-board-sales",
  no_open_treatment: "text-board-ops",
  come_back_later: "text-board-pref",
  not_relevant: "text-board-muted",
};

// כשלא תועד מצב טיפול — המצב נגזר משלב הפנייה, כדי שלא יוצג ״טרם נוצר קשר״ אחרי שיחה או שיבוץ.
const byStage = (stage) => (stage >= 6 ? "אין טיפול פתוח" : stage >= 2 ? "בטיפול" : "טרם נוצר קשר");

// מצב הטיפול הנוכחי — לפי הפעילות האחרונה ששינתה אותו, ומועד העדכון.
export default function TreatmentStatus({ state, stage = 1, loading }) {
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
          {loading ? "טוען…" : state ? labelOf(OUTCOMES, state.outcome) : byStage(stage)}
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