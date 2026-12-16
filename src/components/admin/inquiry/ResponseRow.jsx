import { useState } from "react";
import { MoreVertical, Phone } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { normalizePhone } from "@/lib/summons";
import LecturerThumb from "./LecturerThumb";
import { PreferredMark } from "./LecturerMarks";
import CancelInviteButton from "./CancelInviteButton";
import InviteWhatsAppButton from "./InviteWhatsAppButton";
import AltDateProposal from "./AltDateProposal";
import OpenDateBadge from "@/components/OpenDateBadge";
import ApprovedMatchLine from "./ApprovedMatchLine";
import { waitingText } from "./ResponseStatus";
import { slotText } from "@/lib/approval-validity";

const fmt = (d) => (d ? String(d).split("-").reverse().join("/") : "");

// שורת בקשת זמינות: מי, מתי נשלחה וכמה זמן ממתינים — ופעולות קומפקטיות: שיבוץ (למי שאישר זמינות תקפה),
// וואטסאפ, חיוג, ותפריט משני לביטול. מצב התשובה מוצג בכותרת הקבוצה.
export default function ResponseRow({ lecturer, invite, group, valid, rank, preferred, onAssign, onCancelInvite, onAltDate, busy, waDetails }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const digits = normalizePhone(lecturer.phone);
  const wait = group === "pending" ? waitingText(invite.sentAt) : "";
  const assignable = group === "approved" && onAssign;

  return (
    <div className={`rounded-lg border bg-card ${group === "approved" ? "border-signal-ok/30" : invite.openDate ? "border-dashed border-[#9d92e6]" : "border-border/70"}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2">
        <LecturerThumb lecturer={lecturer} size="row" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[15px] font-semibold text-foreground">{lecturer.name}</span>
            {preferred && <PreferredMark />}
            {invite.openDate && <OpenDateBadge />}
          </div>
          {group === "interested" && (
            <p className="text-[12px] font-semibold text-[#4b3db0]">מעוניין/ת · ממתין/ה לקביעת מועד</p>
          )}
          {/* לצורך החלטת השיבוץ: התאמת הערכים והרצאות שהתקיימו — רק למי שאישר זמינות. */}
          {group === "approved" && rank && <ApprovedMatchLine rank={rank} />}
          {/* אישור שניתן למועד אחר מהמועד הנוכחי של הפנייה אינו פותח שיבוץ. */}
          {assignable && !valid && (
            <p className="text-[12px] font-semibold text-destructive">
              האישור ניתן למועד אחר{slotText(invite) && <> · <bdi className="tabular-nums">{slotText(invite)}</bdi></>} · יש לבקש זמינות למועד הנוכחי
            </p>
          )}
          {/* מועד שליחת הבקשה תמיד גלוי; הערת המרצה לצידו (בהצעת מועד חלופי ההערה מוצגת בהצעה עצמה). */}
          {(invite.sentAt || (!invite.altDate && invite.note)) && (
            <p className="truncate text-[12px] text-muted-foreground">
              {invite.sentAt && <>הבקשה נשלחה · <span className="tabular-nums">{fmt(String(invite.sentAt).slice(0, 10))}</span></>}
              {wait && <> · <span className="font-semibold text-foreground/70">{wait}</span></>}
              {invite.sentAt && !invite.altDate && invite.note && " · "}
              {!invite.altDate && invite.note && `״${invite.note}״`}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {assignable && valid && (
            <button type="button" onClick={() => onAssign(lecturer.id)} disabled={busy} className="btn-primary ms-1 h-8 px-3.5 text-[13px]">
              שיבוץ להרצאה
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