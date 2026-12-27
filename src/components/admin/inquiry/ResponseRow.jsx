import { useState } from "react";
import { MessageSquareText, MoreVertical, Phone, Undo2, UserCheck } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { normalizePhone } from "@/lib/summons";
import LecturerThumb from "./LecturerThumb";
import LecturerLink from "./LecturerLink";
import { PreferredMark } from "./LecturerMarks";
import CancelInviteButton from "./CancelInviteButton";
import InviteWhatsAppButton from "./InviteWhatsAppButton";
import AltDateProposal from "./AltDateProposal";
import OpenDateBadge from "@/components/OpenDateBadge";
import ApprovedMatchLine from "./ApprovedMatchLine";
import { waitingText } from "./ResponseStatus";
import { slotText } from "@/lib/approval-validity";
import { answerTagOf, isDirectEntry } from "@/lib/answer-tag";

// תאריך קצר לשורה המשנית — יום/חודש, בלי שנה.
const short = (d) => (d ? String(d).slice(0, 10).split("-").slice(1).reverse().join("/") : "");

// שורת בקשת זמינות: מי, מתי נשלחה וכמה זמן ממתינים — ופעולות קומפקטיות: שיבוץ (למי שאישר זמינות תקפה),
// וואטסאפ, חיוג, ותפריט משני לביטול. מצב התשובה מוצג בכותרת הקבוצה.
export default function ResponseRow({ lecturer, invite, group, valid, rank, preferred, onAssign, onCancelInvite, onAltDate, onRecord, onClearAnswer, busy, waDetails }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const digits = normalizePhone(lecturer.phone);
  const wait = group === "pending" ? waitingText(invite.sentAt) : "";
  const assignable = group === "approved" && onAssign;
  // תשובה שניר תיעד בשם המרצה — תגית קבועה ליד השם, ואפשרות לבטל את הסימון (לפני שיבוץ).
  const tag = answerTagOf(invite);
  const canRecord = onRecord && group !== "approved";
  const canClear = onClearAnswer && invite.answeredBy === "admin" && invite.status !== "pending";
  const direct = isDirectEntry(invite);

  return (
    <div className={`rounded-lg border bg-card ${group === "approved" ? "border-signal-ok/30" : invite.openDate ? "border-dashed border-[#9d92e6]" : "border-border/70"}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2">
        <LecturerLink lecturerId={lecturer.id} title={`לכרטיס של ${lecturer.name}`} className="shrink-0 rounded-full">
          <LecturerThumb lecturer={lecturer} size="row" />
        </LecturerLink>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <LecturerLink lecturerId={lecturer.id} title={`לכרטיס של ${lecturer.name}`} className="min-w-0 truncate text-[15px] font-semibold text-foreground underline-offset-4 hover:text-primary hover:underline">
              {lecturer.name}
            </LecturerLink>
            {preferred && <PreferredMark />}
            {invite.openDate && <OpenDateBadge />}
            {tag && (
              <span title={tag.title} className="inline-flex items-center gap-1 rounded-md bg-accent px-1.5 py-px text-[11.5px] font-semibold text-primary">
                <Phone className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
                {direct ? "תואם בשיחה" : tag.text}
              </span>
            )}
          </div>
          {group === "interested" && (
            <p className="text-[12px] font-semibold text-[#4b3db0]">יש עניין · המועד עוד לא נקבע</p>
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
              {invite.sentAt && (direct
                ? <span className="tabular-nums">{short(invite.sentAt)}</span>
                : <>נשלחה <span className="tabular-nums">{short(invite.sentAt)}</span></>)}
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
          {invite.status === "pending" && !invite.altDate && <InviteWhatsAppButton lecturer={lecturer} details={{ ...waDetails, checkId: invite.id }} />}
          {digits && (
            <a
              href={`tel:+${digits}`}
              title={`חיוג ל${lecturer.name}`}
              aria-label={`חיוג ל${lecturer.name}`}
              className="contact-icon"
            >
              <Phone className="h-[15px] w-[15px]" strokeWidth={1.9} />
            </a>
          )}
          {(onCancelInvite || canRecord || canClear) && (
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
              <DropdownMenuContent align="start" dir="rtl" className="w-60">
                {/* שיבוץ ישיר — כמו בלשונית ״בחירת מרצים נוספים״: הזמינות תואמה בשיחה, ממשיכים ישר לשיבוץ. */}
                {canRecord && (
                  <DropdownMenuItem onSelect={() => onRecord(lecturer.id, { assign: true })} className="gap-2 text-[13px] font-semibold">
                    <UserCheck className="h-4 w-4" />
                    <span>
                      שיבוץ ישיר
                      <span className="block text-[11.5px] font-normal text-muted-foreground">הזמינות כבר תואמה בשיחה</span>
                    </span>
                  </DropdownMenuItem>
                )}
                {canRecord && (
                  <DropdownMenuItem onSelect={() => onRecord(lecturer.id)} className="gap-2 text-[13px] font-semibold">
                    <MessageSquareText className="h-4 w-4" /> תיעוד תשובה מהמרצה
                  </DropdownMenuItem>
                )}
                {canClear && (
                  <DropdownMenuItem onSelect={() => onClearAnswer(invite.id)} className="gap-2 text-[13px] font-semibold">
                    <Undo2 className="h-4 w-4" /> ביטול הסימון שתיעדתי
                  </DropdownMenuItem>
                )}
                {onCancelInvite && (
                <DropdownMenuItem
                  onSelect={() => setConfirmCancel(true)}
                  className="text-[13px] font-semibold text-destructive focus:text-destructive"
                >
                  ביטול בקשת זמינות
                </DropdownMenuItem>
                )}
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
          onAnswer={(decision, date, time, clientConfirmed) => onAltDate(invite.id, decision, date, time, clientConfirmed)}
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