import { Link, useSearch } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, Clock, ExternalLink, MapPin, User, Video } from "lucide-react";
import StageTrack from "./StageTrack";
import CustomerContactActions from "./CustomerContactActions";
import { cn } from "@/lib/utils";

const fmtDate = (d) => (d ? String(d).split("-").reverse().join("/") : "");

// תא אחד בשורת הפרטים של הכותרת: תווית קטנה ומעליה אייקון, והערך מתחתיה. תאים מופרדים בקו דק.
function Cell({ icon: Icon, label, children, className }) {
  return (
    <div className={cn("min-w-0 border-s border-border/70 ps-5 first:border-s-0 first:ps-0", className)}>
      <span className="flex items-center gap-1 text-[11.5px] font-bold text-muted-foreground">
        <Icon className="h-3 w-3" aria-hidden="true" /> {label}
      </span>
      <div className="mt-0.5 text-[15px] font-semibold leading-snug text-foreground">{children}</div>
    </div>
  );
}

// כותרת הפנייה: חזרה (אייקון), שם הארגון, ושורת תאים — איש קשר · מועד · מיקום — ואחריה פעולות הקשר.
// מתחת: סרגל השלבים, ובקצהו הצעד הבא (nextStep).
// מיקום: הרצאה וירטואלית — ״הרצאה מקוונת״ בלי כתובת; פיזית בלי מיקום — ״טרם נקבע״.
export default function InquiryHeader({
  title, date, time, format, location, accountId, contact, stageNum, onSelectStage, lockBefore, busy, pendingStage, urgency, closedNotice, nextStep,
}) {
  const virtual = format === "virtual";
  const PlaceIcon = virtual ? Video : MapPin;
  const place = virtual ? "הרצאה מקוונת" : String(location || "").trim();
  // נכנסו מ״לוח הרצאות״ (?from=lectures) — החזרה היא לשם, והמסך משחזר את התצוגה, המסננים, החודש והגלילה.
  const fromLectures = useSearch({ strict: false })?.from === "lectures";
  const backLabel = fromLectures ? "חזרה ללוח ההרצאות" : "חזרה ללוח הראשי";
  return (
    <>
      <header className="rise-anim rounded-2xl border border-border bg-card px-5 py-4 shadow-[0_4px_18px_rgba(16,24,58,0.05)]">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to={fromLectures ? "/lectures" : "/dashboard"}
              title={backLabel}
              aria-label={backLabel}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-[24px] font-bold leading-tight tracking-tight text-foreground">{title}</h1>
              {accountId && (
                <Link
                  to="/accounts/$accountId"
                  params={{ accountId }}
                  className="mt-0.5 inline-flex items-center gap-1 text-[12px] font-semibold text-muted-foreground transition-colors hover:text-primary"
                >
                  <ExternalLink className="h-3 w-3" /> כרטיס הלקוח
                </Link>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-y-3 lg:justify-end">
            {contact?.name && (
              <Cell icon={User} label="איש קשר" className="max-w-[220px]">
                <span className="block truncate">{contact.name}</span>
              </Cell>
            )}
            <Cell icon={CalendarDays} label={stageNum >= 5 ? "מועד ההרצאה" : "מועד מבוקש"}>
              {date ? (
                <span className="tabular-nums">
                  {fmtDate(date)}
                  {time && <span className="text-muted-foreground"> · {time}</span>}
                </span>
              ) : (
                <span className="font-normal text-muted-foreground">טרם נקבע</span>
              )}
              {urgency && (
                <span className={cn("ms-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 align-middle text-[11.5px] font-bold", urgency.tone)}>
                  <Clock className="h-3 w-3" /> {urgency.label}
                </span>
              )}
            </Cell>
            <Cell icon={PlaceIcon} label="מיקום" className="max-w-[260px]">
              <span title={place || undefined} className={cn("block truncate", !place && "font-normal text-muted-foreground")}>
                {place || "טרם נקבע"}
              </span>
            </Cell>
            {contact && (
              <div className="border-s border-border/70 ps-4">
                <CustomerContactActions name={contact.name} phone={contact.phone} email={contact.email} />
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="mt-3">
        {/* פנייה שנסגרה (בוטלה / לא התקיימה) — מצב יציאה ולא שלב: במקום מחוון השלבים. */}
        {closedNotice || (
          <StageTrack current={stageNum} onSelect={onSelectStage} lockBefore={lockBefore} busy={busy} pending={pendingStage} action={nextStep} />
        )}
      </div>
    </>
  );
}
