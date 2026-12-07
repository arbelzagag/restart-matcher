import LecturerThumb from "./LecturerThumb";
import { PreferredMark } from "./LecturerMarks";
import CancelInviteButton from "./CancelInviteButton";
import InviteWhatsAppButton from "./InviteWhatsAppButton";
import AltDateProposal from "./AltDateProposal";

const fmt = (d) => (d ? d.split("-").reverse().join("/") : "");

// שורת תגובת מרצה: מי, מתי, ומה אפשר לעשות — בלי לחזור על מצב הקבוצה.
export default function ResponseRow({ lecturer, invite, preferred, onCancelInvite, onAltDate, busy, waDetails }) {
  return (
    <div className="rounded-lg border border-border/80 bg-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
        <LecturerThumb lecturer={lecturer} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[14.5px] font-semibold text-foreground">{lecturer.name}</span>
            {preferred && <PreferredMark />}
          </div>
          {invite.altDate ? (
            <p className="text-[12px] font-semibold text-chart-4">
              הציע מועד חלופי · {fmt(invite.altDate)}{invite.altTime ? ` · ${invite.altTime}` : ""}
            </p>
          ) : invite.note ? (
            <p className="truncate text-[12px] text-muted-foreground">״{invite.note}״</p>
          ) : invite.sentAt ? (
            <p className="text-[12px] text-muted-foreground">הבקשה נשלחה · {fmt(String(invite.sentAt).slice(0, 10))}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {invite.status === "pending" && !invite.altDate && <InviteWhatsAppButton lecturer={lecturer} details={waDetails} />}
          {onCancelInvite && (
            <CancelInviteButton name={lecturer.name} disabled={busy} onConfirm={() => onCancelInvite(invite.id, lecturer.id)} />
          )}
        </div>
      </div>
      {invite.altDate && onAltDate && (
        <AltDateProposal invite={invite} busy={busy} onAnswer={(decision, date, time) => onAltDate(invite.id, decision, date, time)} />
      )}
    </div>
  );
}