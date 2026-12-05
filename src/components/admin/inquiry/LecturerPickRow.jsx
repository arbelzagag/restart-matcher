import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import CancelInviteButton from "./CancelInviteButton";
import RankDetails from "./RankDetails";
import { assignmentsLabel } from "@/lib/lecturer-ranking";

const STATUS = {
  approved: { label: "זמין", cls: "text-[hsl(144_56%_27%)]" },
  declined: { label: "לא זמין", cls: "text-destructive" },
  pending: { label: "נשלחה · טרם השיב", cls: "text-muted-foreground" },
};

// מרצה ברשימה: בחירה בעיגול (גם מי שכבר קיבל בקשה — לשליחת וואטסאפ), ומצב הבקשה אם נשלחה.
export default function LecturerPickRow({ lecturer, selected, onToggle, invite, badge, rank, onCancelInvite, cancelBusy }) {
  const st = (invite && (invite.altDate
    ? { label: `הציע: ${invite.altDate.split("-").reverse().join("/")} · ${invite.altTime}`, cls: "text-[#8a5a00]" }
    : STATUS[invite.status])) || { label: "טרם נשלחה בקשה", cls: "text-muted-foreground" };
  return (
    <div className="flex items-center gap-2">
    <button
      type="button"
      onClick={onToggle}
      className="flex min-w-0 flex-1 items-center gap-4 py-3.5 text-right transition-colors hover:bg-accent/40"
    >
      <span
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-300",
          selected ? "border-primary bg-primary text-primary-foreground" : invite ? "border-border bg-muted" : "border-primary/50 bg-card"
        )}
      >
        {(selected || invite) && <Check className={cn("h-3.5 w-3.5", !selected && "text-muted-foreground")} strokeWidth={3} />}
      </span>
      {rank?.position && (
        <span className="w-6 shrink-0 text-center text-[15px] font-bold text-primary" title="מיקום בדירוג">{rank.position}</span>
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-[15px] font-semibold text-foreground">{lecturer.name}</span>
          {badge && <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", badge === "מהמאגר" ? "bg-muted text-muted-foreground" : badge === "בחירת הלקוח" ? "bg-primary text-primary-foreground" : "bg-accent text-primary")}>{badge}</span>}
        </span>
        {rank && <RankDetails rank={rank} />}
      </span>
      <span className="shrink-0 text-left">
        <span className={cn("block text-[12px] font-semibold", st.cls)}>{st.label}</span>
        {rank && (
          <span className="block text-[13px] font-semibold text-foreground">
            {assignmentsLabel(rank.assignments)} <span className="font-medium text-muted-foreground">שיבוצים</span>
          </span>
        )}
      </span>
    </button>
    {invite && onCancelInvite && <CancelInviteButton name={lecturer.name} disabled={cancelBusy} onConfirm={() => onCancelInvite(invite.id, lecturer.id)} />}
    </div>
  );
}