import { useState } from "react";
import { MessageSquareText, MoreVertical, Phone, Undo2, UserCheck } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import LecturerThumb from "./LecturerThumb";
import LecturerLink from "./LecturerLink";
import LecturerContacts from "./LecturerContacts";
import { StatusBadge, ValueDots } from "./lecturer-blocks";
import { MEASUREMENT_MONTHS } from "@/lib/lecturer-ranking";
import CancelInviteButton from "./CancelInviteButton";
import AltDateProposal from "./AltDateProposal";
import OpenDateBadge from "@/components/OpenDateBadge";
import { waitingText } from "./ResponseStatus";
import { slotText } from "@/lib/approval-validity";
import { answerTagOf, isDirectEntry } from "@/lib/answer-tag";

// תאריך קצר לשורה המשנית — יום/חודש, בלי שנה.
const short = (d) => (d ? String(d).slice(0, 10).split("-").slice(1).reverse().join("/") : "");

// שורת מרצה בבקשות הזמינות: תמונה עם תג המצב · שם · נקודות ערכים · הרצאות · ארבעת אייקוני הקשר ·
// כפתור אחד רק כשצריך (שיבוץ, למי שהאישור שלו תקף) · ⋮ עם שאר הפעולות. המצב עצמו בכותרת הבלוק.
export default function ResponseRow({ opportunityId, lecturer, invite, group, valid, rank, preferred, onAssign, onCancelInvite, onAltDate, onRecord, onClearAnswer, busy, waDetails }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const wait = group === "pending" ? waitingText(invite.sentAt) : "";
  const assignable = group === "approved" && onAssign;
  // תשובה שניר תיעד בשם המרצה — תגית קבועה ליד השם, ואפשרות לבטל את הסימון (לפני שיבוץ).
  const tag = answerTagOf(invite);
  const canRecord = onRecord && group !== "approved";
  const canClear = onClearAnswer && invite.answeredBy === "admin" && invite.status !== "pending";
  const direct = isDirectEntry(invite);

  return (
    <div>
      <div className="lec-row lec-req">
        <div className="flex min-w-0 items-center gap-2.5">
          <LecturerLink lecturerId={lecturer.id} title={`לכרטיס של ${lecturer.name}`} className="relative shrink-0 rounded-full">
            <LecturerThumb lecturer={lecturer} size="list" />
            <StatusBadge kind={group} />
          </LecturerLink>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <LecturerLink lecturerId={lecturer.id} title={`לכרטיס של ${lecturer.name}`} className="min-w-0 break-words text-[15px] font-semibold leading-snug text-foreground">
                {lecturer.name}
              </LecturerLink>
              {preferred && <span role="img" aria-label="הלקוח ביקש" title="הלקוח ביקש" className="text-[13px] leading-none text-[#8a5a12]">★</span>}
              {invite.openDate && group !== "interested" && <OpenDateBadge />}
              {tag && (
                <span title={tag.title} className="inline-flex items-center gap-1 rounded-md bg-accent px-1.5 py-px text-[11.5px] font-semibold text-primary">
                  <Phone className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
                  {direct ? "תואם בשיחה" : tag.text}
                </span>
              )}
            </div>
            {/* אישור שניתן למועד אחר מהמועד הנוכחי של הפנייה אינו פותח שיבוץ. */}
            {group === "approved" && !valid && (
              <p className="mt-0.5 text-[12px] font-semibold text-[#b45309]">
                האישור למועד אחר{slotText(invite) && <> · <bdi className="tabular-nums">{slotText(invite)}</bdi></>} · יש לבקש זמינות למועד הנוכחי
              </p>
            )}
            {(invite.sentAt || (!invite.altDate && invite.note)) && (
              <p className="mt-0.5 break-words text-[12px] leading-snug text-muted-foreground">
                {invite.sentAt && <>{!direct && "נשלחה "}<span className="tabular-nums">{short(invite.sentAt)}</span></>}
                {wait && ` · ${wait}`}
                {invite.sentAt && !invite.altDate && invite.note && " · "}
                {!invite.altDate && invite.note && `״${invite.note}״`}
              </p>
            )}
          </div>
        </div>
        <ValueDots rank={rank} />
        <span className="lec-count text-center text-[14.5px] font-semibold tabular-nums text-foreground" title={`הרצאות שהתקיימו ב־${MEASUREMENT_MONTHS} החודשים האחרונים`}>{rank?.done ?? 0}</span>
        <div className="lec-contact"><LecturerContacts lecturer={lecturer} pending={group === "pending"} details={{ ...waDetails, checkId: invite.id }} opportunityId={opportunityId} /></div>
        <div className="lec-act">{assignable && valid ? (
          <button type="button" onClick={() => onAssign(lecturer.id)} disabled={busy} className="btn-primary h-8 px-4 text-[13px]">שיבוץ</button>
        ) : null}</div>
        <div className="lec-menu">
          {(onCancelInvite || canRecord || canClear) && (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  disabled={busy}
                  title="פעולות נוספות"
                  aria-label={`פעולות נוספות לבקשה של ${lecturer.name}`}
                  className="grid h-8 w-6 place-items-center rounded-lg text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-40"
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