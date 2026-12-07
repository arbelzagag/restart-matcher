import { Bell, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { isOverdueInvite } from "@/lib/nudge";
import CancelInviteButton from "./CancelInviteButton";
import InviteWhatsAppButton from "./InviteWhatsAppButton";
import RankDetails from "./RankDetails";
import AltDateProposal from "./AltDateProposal";

const STATUS = {
  approved: { label: "זמין/ה", cls: "bg-[hsl(144_45%_92%)] text-[hsl(144_56%_27%)]" },
  declined: { label: "לא זמין/ה", cls: "bg-destructive/10 text-destructive" },
  pending: { label: "ממתינה לתשובה", cls: "bg-muted text-muted-foreground" },
};
const BADGE = {
  "בקשת הלקוח": "bg-primary text-primary-foreground",
  "מומלץ": "bg-accent text-primary",
  "נשלחה בקשה": "bg-muted text-muted-foreground",
};
const fmt = (d) => (d ? d.split("-").reverse().join("/") : "");

// כרטיס מרצה: בחירה, מקור (ביקש הלקוח / מומלץ), התאמה, ומצב הבקשה + פעולות אחרי השליחה.
export default function LecturerPickRow({ lecturer, selected, onToggle, invite, badge, rank, onCancelInvite, onAltDate, onNudge, cancelBusy, nudgeBusy, waDetails }) {
  const overdue = isOverdueInvite(invite);
  const st = invite && (invite.altDate
    ? { label: "הוצע מועד אחר", title: [fmt(invite.altDate), invite.altTime].filter(Boolean).join(" · "), cls: "bg-chart-4/10 text-chart-4" }
    : STATUS[invite.status]);
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2 rounded-xl border bg-card pe-2 transition-all duration-200",
      selected ? "border-primary shadow-[0_0_0_3px_hsl(var(--accent))]" : "border-border/80 hover:border-primary/40")}>
      <button type="button" onClick={invite ? undefined : onToggle} aria-pressed={selected} disabled={!!invite} className="flex min-w-[220px] flex-1 items-center gap-3.5 py-3 ps-3.5 text-right disabled:cursor-default">
        <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-300",
          selected ? "border-primary bg-primary text-primary-foreground" : invite ? "border-border bg-muted" : "border-primary/40 bg-card")}>
          {(selected || invite) && <Check className={cn("h-3.5 w-3.5", !selected && "text-muted-foreground")} strokeWidth={3} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate text-[15px] font-semibold text-foreground">{lecturer.name}</span>
            {badge && <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", BADGE[badge])}>{badge}</span>}
          </span>
          {rank && <RankDetails rank={rank} />}
        </span>
      </button>
      {invite && (
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 pb-3 ps-[3.25rem] sm:pb-0 sm:ps-0">
          {st && <span title={st.title} className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", st.cls)}>{st.label}</span>}
          {invite.status === "pending" && !invite.altDate && <InviteWhatsAppButton lecturer={lecturer} details={waDetails} />}
          {onCancelInvite && <CancelInviteButton name={lecturer.name} disabled={cancelBusy} onConfirm={() => onCancelInvite(invite.id, lecturer.id)} />}
        </div>
      )}
      {overdue && onNudge && (
        <div className="flex basis-full flex-wrap items-center gap-2 pb-3 ps-[3.25rem] sm:ps-3">
          <span className="text-[12px] font-semibold text-amber-800">לא ענו כבר 24 שעות</span>
          {invite.nudged && <span className="text-[12px] font-semibold text-primary">התזכורת מוצגת למרצה</span>}
          <button type="button" onClick={() => onNudge(invite.lecturerId)} disabled={nudgeBusy} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-amber-500 px-3 text-[12px] font-semibold text-white hover:bg-amber-600 disabled:opacity-40">
            {nudgeBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bell className="h-3.5 w-3.5" />}
            {invite.nudged ? "נדנד שוב" : "נדנד"}
          </button>
        </div>
      )}
      {invite?.altDate && onAltDate && (
        <AltDateProposal invite={invite} busy={cancelBusy} onAnswer={(decision, date, time) => onAltDate(invite.id, decision, date, time)} />
      )}
    </div>
  );
}