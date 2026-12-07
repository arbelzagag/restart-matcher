import { useState } from "react";
import { Bell, CalendarClock, Loader2, MoreVertical, Phone } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { normalizePhone } from "@/lib/summons";
import { isOverdueInvite } from "@/lib/nudge";
import LecturerThumb from "./LecturerThumb";
import { PreferredMark } from "./LecturerMarks";
import CancelInviteButton from "./CancelInviteButton";
import InviteWhatsAppButton from "./InviteWhatsAppButton";
import AltDateProposal from "./AltDateProposal";

const fmt = (d) => (d ? String(d).split("-").reverse().join("/") : "");

// שורת בקשת זמינות: מי, מה המצב (מהקבוצה שמעל), ופעולות קומפקטיות — וואטסאפ, חיוג, ותפריט משני לביטול.
export default function ResponseRow({ lecturer, invite, preferred, onCancelInvite, onAltDate, onNudge, busy, nudgeBusyId, waDetails }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const digits = normalizePhone(lecturer.phone);
  const overdue = isOverdueInvite(invite);

  return (
    <div className="rounded-lg border border-border/70 bg-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2">
        <LecturerThumb lecturer={lecturer} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[15px] font-semibold text-foreground">{lecturer.name}</span>
            {preferred && <PreferredMark />}
            {invite.altDate && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-board-sales/25 bg-board-sales-soft px-1.5 py-px text-[11px] font-bold text-board-sales">
                <CalendarClock className="h-2.5 w-2.5" aria-hidden="true" /> מועד חלופי
              </span>
            )}
          </div>
          {!invite.altDate && invite.note && <p className="truncate text-[12px] text-muted-foreground">״{invite.note}״</p>}
          {!invite.altDate && !invite.note && invite.sentAt && (
            <p className="text-[12px] text-muted-foreground">הבקשה נשלחה · {fmt(String(invite.sentAt).slice(0, 10))}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {overdue && onNudge && (
            <button
              type="button"
              title={invite.nudged ? "נדנד שוב — התזכורת מוצגת למרצה" : "לא ענו כבר 24 שעות — נדנד"}
              onClick={() => onNudge(invite.lecturerId)}
              disabled={nudgeBusyId === invite.lecturerId}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-500 px-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-amber-600 disabled:opacity-40"
            >
              {nudgeBusyId === invite.lecturerId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bell className="h-3.5 w-3.5" />}
              {invite.nudged ? "נדנד שוב" : "נדנד"}
            </button>
          )}
          {invite.status === "pending" && !invite.altDate && <InviteWhatsAppButton lecturer={lecturer} details={waDetails} />}
          {digits && (
            <a
              href={`tel:+${digits}`}
              title={`חיוג ל${lecturer.name}`}
              aria-label={`חיוג ל${lecturer.name}`}
              className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <Phone className="h-[15px] w-[15px]" strokeWidth={1.9} />
            </a>
          )}
          {onCancelInvite && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  disabled={busy}
                  title="פעולות נוספות"
                  aria-label={`פעולות נוספות לבקשה של ${lecturer.name}`}
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" dir="rtl" className="w-52">
                <DropdownMenuItem
                  onSelect={() => setConfirmCancel(true)}
                  className="text-[13px] font-semibold text-destructive focus:text-destructive"
                >
                  ביטול בקשת זמינות
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {invite.altDate && onAltDate && (
        <AltDateProposal
          invite={invite}
          original={waDetails}
          busy={busy}
          onAnswer={(decision, date, time) => onAltDate(invite.id, decision, date, time)}
        />
      )}

      <CancelInviteButton
        name={lecturer.name}
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        disabled={busy}
        onConfirm={() => {
          setConfirmCancel(false);
          onCancelInvite?.(invite.id, lecturer.id);
        }}
      />
    </div>
  );
}