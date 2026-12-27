import { Activity, AlertCircle, CalendarClock, MapPin, Phone, SearchX, Users, UsersRound } from "lucide-react";
import LectureCardHead from "@/components/lecturer/LectureCardHead";
import { FactRow, placeOf } from "@/components/lecturer/LectureCardFacts";
import ShowInCalendarButton from "@/components/lecturer/calendar/ShowInCalendarButton";
import LocationLinks from "@/components/LocationLinks";
import { formatDateLong } from "@/lib/lecturer-format";
import { formatIlPhone } from "@/lib/phone-format";
import { topicText } from "@/lib/topic-label";
import OpenDateBadge from "@/components/OpenDateBadge";

// תוכן חלון ״פרטי ההרצאה״ — אותה שפה עיצובית כמו כרטיסי ההרצאה (LectureCardHead + שורות FactRow),
// עם כל הפרטים שמותר למרצה לראות. הנתונים מגיעים מ-lecture-details.server.js.
// ערך חסר מוצג כ״יימסר בהמשך״ — כמו בכרטיסים.
const LATER = "יימסר בהמשך";

// צבע הנקודה במצב ההרצאה — אותם צבעים כמו בלוח (calendar-kinds.js): ירוק נקבעה, כחול זמין, ענבר ממתין.
const STATE_DOT = {
  scheduled: "bg-[#1a7f5a]",
  performed: "bg-[#1a7f5a]",
  available: "bg-[#2f6fd6]",
  pending: "bg-[#d99a1e]",
  alternative: "bg-[#d99a1e]",
  unavailable: "bg-[#8a9ca0]",
  closed: "bg-[#8a9ca0]",
  cancelled: "bg-[#c2410c]",
};

// מספר משתתפים, טווח (״50-99״) או טקסט חופשי (״עד 50״).
function participantsText(p) {
  if (p == null || p === "") return LATER;
  const s = String(p);
  return s.includes("משתתפ") ? s : `${s} משתתפים`;
}

export default function LectureDetailsView({ preview, details, loading, error, onRetry, onShowCalendar }) {
  // הכותרת מנתוני הכרטיס עד שהפרטים המלאים מגיעים מהשרת.
  const head = details || preview || {};
  return (
    <div dir="rtl" className="text-start">
      <div className="pe-8">
        {head.openDate && <OpenDateBadge size="md" className="mb-2" />}
        <LectureCardHead item={head} size="lg" />
      </div>
      {details ? (
        <Body d={details} onShowCalendar={onShowCalendar} />
      ) : loading ? (
        <Loading />
      ) : error ? (
        <Notice icon={AlertCircle} title="טעינת הפרטים נכשלה" text="אפשר לנסות שוב בעוד רגע">
          <button type="button" onClick={onRetry} className="mt-3 text-[14px] font-semibold text-[#00808f] underline-offset-2 hover:underline">
            לנסות שוב
          </button>
        </Notice>
      ) : (
        <Notice icon={SearchX} title="לא נמצאו פרטים להרצאה הזו" text="ייתכן שההרצאה כבר לא משויכת אליך" />
      )}
    </div>
  );
}

function Body({ d, onShowCalendar }) {
  const values = d.values || [];
  const contact = [d.contact, d.contactPhone && formatIlPhone(d.contactPhone)].filter(Boolean).join(" · ");
  const physical = d.format !== "virtual" && (d.location || d.locationLat != null);
  return (
    <>
      <section className="mt-4 rounded-xl bg-[#f4f9f9] px-4 py-3">
        <p className="m-0 text-xs text-[#7b8f93]">נושא ההרצאה</p>
        <p className="m-0 mt-0.5 text-[16px] font-semibold leading-snug text-[#3d5458]">{topicText(d.topic)}</p>
        {values.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#7b8f93]">ערכים שהלקוח ביקש:</span>
            {values.map((v) => (
              <span key={v} className="rounded-md bg-[#e0f4f7] px-2 py-0.5 text-[12.5px] font-semibold text-[#00808f]">{v}</span>
            ))}
          </div>
        )}
      </section>

      <dl className="m-0 mt-4 grid grid-cols-1 gap-y-3.5">
        <FactRow icon={Activity} label="מצב ותיאום">
          <span className="inline-flex items-center gap-2">
            <span className={`h-2 w-2 shrink-0 rounded-full ${STATE_DOT[d.stateKey] || STATE_DOT.closed}`} aria-hidden />
            {d.stateLabel}
          </span>
        </FactRow>

        {d.altDate && (
          <FactRow icon={CalendarClock} label="המועד שהצעת">
            {formatDateLong(d.altDate)}{d.altTime ? ` · ${d.altTime}` : ""}
            {d.note && <span className="mt-0.5 block text-[13.5px] text-[#5d7378]">{d.note}</span>}
          </FactRow>
        )}

        <FactRow icon={MapPin} label="מקום ופורמט">
          {placeOf(d)}
          {physical && (
            <div className="mt-2">
              <LocationLinks address={d.location} placeId={d.locationPlaceId} lat={d.locationLat} lng={d.locationLng} />
            </div>
          )}
        </FactRow>

        <FactRow icon={Users} label={d.participantsActual ? "משתתפים בפועל" : "משתתפים"}>
          {participantsText(d.participants)}
        </FactRow>

        <FactRow icon={UsersRound} label="קהל יעד">{d.audience || LATER}</FactRow>

        {/* פרטי קשר — רק בהרצאה שהמרצה שובץ אליה (השרת לא שולח אותם במקרה אחר). */}
        {contact && (
          <FactRow icon={Phone} label="פרטי קשר">
            {d.contact}
            {d.contact && d.contactPhone ? " · " : ""}
            {d.contactPhone && (
              <a href={`tel:${d.contactPhone}`} dir="ltr" className="font-semibold text-[#00808f] underline-offset-2 hover:underline">
                {formatIlPhone(d.contactPhone)}
              </a>
            )}
          </FactRow>
        )}
      </dl>

      {/* ״הצג בלוח״ — רק לאירוע שמופיע בלוח (השרת מחזיר calendarId), ולא כשהחלון נפתח מתוך הלוח עצמו. */}
      {onShowCalendar && d.calendarId && (
        <div className="mt-5 flex border-t border-[#e3ecee] pt-4">
          <ShowInCalendarButton onClick={() => onShowCalendar(d)} />
        </div>
      )}
    </>
  );
}

function Loading() {
  return (
    <div className="mt-4 space-y-3" aria-busy="true" aria-label="טוען את פרטי ההרצאה">
      <div className="h-16 animate-pulse rounded-xl bg-[#eef4f4]" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="h-4 w-4 animate-pulse rounded bg-[#eef4f4]" />
          <div className="h-9 flex-1 animate-pulse rounded-lg bg-[#eef4f4]" />
        </div>
      ))}
    </div>
  );
}

function Notice({ icon: Icon, title, text, children }) {
  return (
    <div className="mt-4 flex items-start gap-3 rounded-xl bg-[#f4f9f9] px-4 py-4">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#5d7378]" />
      <div>
        <p className="m-0 text-[15px] font-semibold text-[#25383D]">{title}</p>
        <p className="m-0 mt-0.5 text-[14px] text-[#5d7378]">{text}</p>
        {children}
      </div>
    </div>
  );
}
