import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, ChevronLeft, Clock, ExternalLink, Globe, MapPin, Phone, Video } from "lucide-react";
import StageTrack from "./StageTrack";
import FormAnswersPanel from "./FormAnswersPanel";
import { InquiryMenu, PhoneSourceTag } from "./InquiryMenu";
import { cn } from "@/lib/utils";

const fmtDate = (d) => (d ? String(d).split("-").reverse().join("/") : "");
const TAG = "inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11.5px] font-semibold text-muted-foreground";

// תא בשורת הפרטים: תווית קטנה עם אייקון, והערך מתחתיה. במסך רחב — קו דק מפריד בין התאים.
function Cell({ icon: Icon, label, children, className }) {
  return (
    <div className={cn("min-w-0 lg:border-s lg:border-border/70 lg:ps-5", className)}>
      <span className="flex items-center gap-1 text-[11.5px] font-bold text-muted-foreground">
        <Icon className="h-3 w-3" aria-hidden="true" /> {label}
      </span>
      <div className="mt-0.5 text-[15px] font-semibold leading-snug text-foreground">{children}</div>
    </div>
  );
}

// כותרת הפנייה: חזרה (אייקון), שם הארגון ומתחתיו מספר הפנייה, המקור וכרטיס הלקוח.
// אחריהם שורת תאים: איש קשר (עם וואטסאפ / חיוג / מייל) · מועד · מיקום, ובקצה תפריט ⋮.
// מתחת: סרגל השלבים, ושורת הצעד הבא (nextStep). במסך צר התאים יורדים לשורה משלהם.
// מיקום: הרצאה וירטואלית — ״הרצאה מקוונת״ בלי כתובת; פיזית בלי מיקום — ״טרם נקבע״.
export default function InquiryHeader({
  opportunityId, title, number, date, time, format, location, source, formAnswers = [], submittedAt, accountId, contact,
  stageNum, onSelectStage, lockBefore, busy, pendingStage, urgency, closedNotice, nextStep,
}) {
  const { pathname } = useLocation();
  const fromSite = source === "website";
  const virtual = format === "virtual";
  const PlaceIcon = virtual ? Video : MapPin;
  const place = virtual ? "הרצאה מקוונת" : String(location || "").trim();
  const backLabel = "חזרה ללוח הראשי";

  const sourceTag = !source ? null : fromSite && formAnswers.length > 0 ? (
    // טופס האתר עם תשובות — התגית נלחצת ופותחת את כל התשובות בלוח צד.
    <FormAnswersPanel
      answers={formAnswers}
      submittedAt={submittedAt}
      trigger={
        <button type="button" title="כל התשובות מהטופס" className={cn(TAG, "transition-colors hover:bg-accent hover:text-primary")}>
          <Globe className="h-3 w-3" /> טופס האתר <ChevronLeft className="h-3 w-3" />
        </button>
      }
    />
  ) : !fromSite && opportunityId ? (
    <PhoneSourceTag opportunityId={opportunityId} />
  ) : (
    <span className={TAG}>
      {fromSite ? <Globe className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
      {fromSite ? "טופס האתר" : "פנייה טלפונית"}
    </span>
  );

  return (
    <>
      {/* במחשב הפעמון צף בפינה השמאלית העליונה — משאירים לו מקום (lg:me-12). */}
      <header className="rise-anim rounded-2xl border border-border bg-card px-5 py-4 shadow-[0_4px_18px_rgba(16,24,58,0.05)]">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 lg:me-12">
          <div className="flex min-w-0 max-w-full items-center gap-3">
            <Link
              to="/dashboard"
              title={backLabel}
              aria-label={backLabel}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            >
              <ArrowRight className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-[24px] font-bold leading-tight tracking-tight text-foreground">{title}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted-foreground">
                {number && <span className="font-semibold tabular-nums">פנייה {number}</span>}
                {sourceTag}
                {accountId && (
                  <Link
                    to="/accounts/$accountId"
                    params={{ accountId }}
                    search={{ from: pathname }}
                    className="inline-flex items-center gap-1 font-semibold transition-colors hover:text-primary"
                  >
                    <ExternalLink className="h-3 w-3" /> כרטיס הלקוח
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-3 lg:justify-end lg:gap-x-5">
            {contact && <div className="min-w-0 lg:border-s lg:border-border/70 lg:ps-5">{contact}</div>}
            <Cell icon={CalendarDays} label={stageNum >= 5 ? "מועד ההרצאה" : "מועד מבוקש"}>
              {date ? (
                <span className="whitespace-nowrap tabular-nums">
                  {fmtDate(date)}
                  {time && <span className="text-muted-foreground"> · {time}</span>}
                </span>
              ) : (
                <span className="font-normal text-muted-foreground">טרם נקבע</span>
              )}
              {urgency && (
                <span className={cn("ms-2 inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 align-middle text-[11.5px] font-bold", urgency.tone)}>
                  <Clock className="h-3 w-3" /> {urgency.label}
                </span>
              )}
            </Cell>
            <Cell icon={PlaceIcon} label="מיקום" className="max-w-[240px]">
              <span title={place || undefined} className={cn("block truncate", !place && "font-normal text-muted-foreground")}>
                {place || "טרם נקבע"}
              </span>
            </Cell>
            {opportunityId && (
              <div className="ms-auto lg:ms-0">
                <InquiryMenu opportunityId={opportunityId} />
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
