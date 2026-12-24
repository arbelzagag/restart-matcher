import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, BookOpen, ChevronLeft, CalendarDays, Clock, ExternalLink, Globe, MapPin, Phone, Video } from "lucide-react";
import StageTrack from "./StageTrack";
import FormAnswersPanel from "./FormAnswersPanel";
import { InquiryMenu, PhoneSourceTag } from "./InquiryMenu";
import { cn } from "@/lib/utils";

const fmtDate = (d) => (d ? String(d).split("-").reverse().join("/") : "");

// כותרת הפנייה: שם הלקוח כאלומנט החזותי החזק, ומתחתיו שני פרטים מתויגים —
// נושא ההרצאה והמועד המבוקש — כדי שלא יתערבבו בשורת מטא-דאטה אחת מעורפלת.
// סרגל השלבים נשאר כרטיס נפרד מתחת לכותרת, כמו בעיצוב הקודם.
// מיקום: הרצאה וירטואלית — ״הרצאה מקוונת״ בלי כתובת; פיזית בלי מיקום — ״טרם נקבע״.
export default function InquiryHeader({ opportunityId, title, number, topic, date, time, format, location, source, formAnswers = [], submittedAt, accountId, stageNum, onSelectStage, lockBefore, busy, pendingStage, urgency, closedNotice, contact }) {
  const { pathname } = useLocation();
  const fromSite = source === "website";
  const virtual = format === "virtual";
  const PlaceIcon = virtual ? Video : MapPin;
  const place = virtual ? "הרצאה מקוונת" : String(location || "").trim();
  return (
    <>
      <header className="rise-anim overflow-hidden rounded-2xl border border-border bg-card">
        <div className="px-5 pb-3 pt-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
            >
              <ArrowRight className="h-3.5 w-3.5" /> ללוח הראשי
            </Link>
            {/* במחשב הפעמון צף בפינה השמאלית העליונה — משאירים לו מקום */}
            <div className="flex flex-wrap items-center gap-2 lg:me-12">
              {/* טופס האתר עם תשובות — התגית נלחצת ופותחת את כל התשובות בלוח צד */}
              {source && fromSite && formAnswers.length > 0 ? (
                <FormAnswersPanel
                  answers={formAnswers}
                  submittedAt={submittedAt}
                  trigger={
                    <button type="button" title="כל התשובות מהטופס" className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[12px] font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-primary">
                      <Globe className="h-3 w-3" /> טופס האתר <ChevronLeft className="h-3 w-3" />
                    </button>
                  }
                />
              ) : source && !fromSite && opportunityId ? (
                <PhoneSourceTag opportunityId={opportunityId} />
              ) : source && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[12px] font-semibold text-muted-foreground">
                  {fromSite ? <Globe className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
                  {fromSite ? "טופס האתר" : "פנייה טלפונית"}
                </span>
              )}
              {urgency && (
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold", urgency.tone)}>
                  <Clock className="h-3 w-3" /> {urgency.label}
                </span>
              )}
              {accountId && (
                <Link
                  to="/accounts/$accountId"
                  params={{ accountId }}
                  search={{ from: pathname }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[12px] font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <ExternalLink className="h-3 w-3" /> כרטיס הלקוח
                </Link>
              )}
              {opportunityId && <InquiryMenu opportunityId={opportunityId} />}
            </div>
          </div>

          {/* קשר עם הלקוח (וואטסאפ / חיוג / מייל) — ליד השם, בכל השלבים. */}
          {/* במובייל — שורה משלו מתחת לשם; ממסך בינוני — ליד השם. */}
          <div className="mt-2 flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-x-4 md:gap-y-2">
            <div className="min-w-0">
              <h1 className="text-[27px] font-bold leading-tight tracking-tight text-foreground md:text-[30px]">{title}</h1>
              {number && <p className="mt-0.5 text-[13px] text-muted-foreground tabular-nums">פנייה {number}</p>}
            </div>
            {contact}
          </div>

          {(topic || date || format || place) && (
            <div className="mt-2 flex flex-wrap items-start gap-x-9 gap-y-2">
              {topic && (
                <div className="min-w-0">
                  <span className="flex items-center gap-1 text-[11.5px] font-bold text-muted-foreground">
                    <BookOpen className="h-3 w-3" /> נושא ההרצאה
                  </span>
                  <p className="mt-0.5 text-[15px] font-semibold leading-snug text-foreground">{topic}</p>
                </div>
              )}
              {date && (
                <div className="shrink-0">
                  <span className="flex items-center gap-1 text-[11.5px] font-bold text-muted-foreground">
                    {/* לפני השיבוץ — ״מועד מבוקש״, כדי שלא ייראה שההרצאה כבר מתוכננת. */}
                    <CalendarDays className="h-3 w-3" /> {stageNum >= 5 ? "מועד ההרצאה" : "מועד מבוקש"}
                  </span>
                  <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-foreground">
                    {fmtDate(date)}
                    {time && <span className="text-muted-foreground"> · {time}</span>}
                  </p>
                </div>
              )}
              <div className="min-w-0 max-w-[420px]">
                <span className="flex items-center gap-1 text-[11.5px] font-bold text-muted-foreground">
                  <PlaceIcon className="h-3 w-3" /> מיקום
                </span>
                <p title={place || undefined} className={cn("mt-0.5 truncate text-[15px] leading-snug", place ? "font-semibold text-foreground" : "text-muted-foreground")}>
                  {place || "טרם נקבע"}
                </p>
              </div>
            </div>
          )}
        </div>
      </header>

      <div className="mt-3">
        {/* פנייה שנסגרה (בוטלה / לא התקיימה) — מצב יציאה ולא שלב: במקום מחוון השלבים. */}
        {closedNotice || <StageTrack current={stageNum} onSelect={onSelectStage} lockBefore={lockBefore} busy={busy} pending={pendingStage} />}
      </div>
    </>
  );
}