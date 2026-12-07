import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import LecturerThumb from "./LecturerThumb";
import CancelInviteButton from "./CancelInviteButton";
import InviteWhatsAppButton from "./InviteWhatsAppButton";
import RankDetails from "./RankDetails";
import AltDateProposal from "./AltDateProposal";

// מצב הזמינות — נפרד חזותית מהתאמת הערכים.
const STATUS = {
  approved: { label: "אישר זמינות", cls: "bg-[hsl(144_45%_92%)] text-[hsl(144_56%_27%)]" },
  declined: { label: "לא זמין", cls: "bg-destructive/10 text-destructive/80" },
  pending: { label: "ממתין לתשובה", cls: "bg-muted text-muted-foreground" },
};
// תוויות התצוגה בלבד — מפתחות המקור נשארים כפי שהם.
const BADGE_LABEL = { "בקשת הלקוח": "מועדף על הלקוח", "מומלץ": "מומלץ", "נשלחה בקשה": "נשלחה בקשה" };
const BADGE_CLS = {
  "בקשת הלקוח": "bg-board-sales/10 text-board-sales",
  "מומלץ": "bg-muted text-muted-foreground",
  "נשלחה בקשה": "bg-muted text-muted-foreground",
};
const fmt = (d) => (d ? d.split("-").reverse().join("/") : "");

// שורת מרצה קומפקטית: שם, מקור, התאמה, מצב הבקשה והפעולות הקיימות.
export default function LecturerPickRow({ lecturer, selected, onToggle, invite, badge, rank, onCancelInvite, onAltDate, cancelBusy, waDetails }) {
  const st = invite && (invite.altDate
    ? { label: "מועד חלופי", title: [fmt(invite.altDate), invite.altTime].filter(Boolean).join(" · "), cls: "bg-chart-4/10 text-chart-4" }
    : STATUS[invite.status]);
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-2 rounded-lg border bg-card pe-2 transition-colors",
        selected ? "border-primary bg-accent/30" : "border-border/80 hover:border-primary/40"
      )}
    >
      <button
        type="button"
        onClick={invite ? undefined : onToggle}
        aria-pressed={selected}
        disabled={!!invite}
        className="flex min-w-[220px] flex-1 items-center gap-3 py-2.5 ps-3 text-right disabled:cursor-default"
      >
        <span
          className={cn(
            "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
            selected ? "border-primary bg-primary text-primary-foreground" : invite ? "border-border bg-muted" : "border-primary/40 bg-card"
          )}
        >
          {(selected || invite) && <Check className={cn("h-3 w-3", !selected && "text-muted-foreground")} strokeWidth={3} />}
        </span>
        <LecturerThumb lecturer={lecturer} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[15px] font-semibold text-foreground">{lecturer.name}</span>
            {badge && (
              <span className={cn("rounded-full px-2 py-px text-[11px] font-bold", BADGE_CLS[badge])}>
                {BADGE_LABEL[badge] || badge}
              </span>
            )}
          </span>
          {rank && <RankDetails rank={rank} />}
        </span>
      </button>

      {invite && (
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 pb-2.5 ps-[3rem] sm:pb-0 sm:ps-0">
          {st && <span title={st.title} className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", st.cls)}>{st.label}</span>}
          {invite.status === "pending" && !invite.altDate && <InviteWhatsAppButton lecturer={lecturer} details={waDetails} />}
          {onCancelInvite && <CancelInviteButton name={lecturer.name} disabled={cancelBusy} onConfirm={() => onCancelInvite(invite.id, lecturer.id)} />}
        </div>
      )}

      {invite?.altDate && onAltDate && (
        <AltDateProposal invite={invite} busy={cancelBusy} onAnswer={(decision, date, time) => onAltDate(invite.id, decision, date, time)} />
      )}
    </div>
  );
}