// כרטיס מרצה אופקי למאגר המרצים — זהות (תמונה + סטטוס מתחתיה) ונושאים מימין, פנייה ומספר הרצאות משמאל.
import { useState } from "react";
import { UserPen } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { useSignedPhoto } from "@/lib/lecturer-photo";
import { LecturesDialog } from "@/components/admin/LecturesDialog";
import LecturerContactButtons from "@/components/admin/LecturerContactButtons";
import { LECTURER_STAGES, toKey } from "@/lib/lecturer-enums";

const MAX_TAGS = 5;

// צבע הנקודה לפי שלב המרצה — פעיל ירוק, בקליטה ענבר, לא פעיל אפור.
const DOT = {
  active: { bg: "#4e9b76", ring: "#e1eee7" },
  onboarding: { bg: "#d19a2a", ring: "#f6ecd6" },
  inactive: { bg: "#94a3a5", ring: "#e9eeee" },
};

export function LecturerPoolCard({ lecturer, rank, index, hasChanges }) {
  const [lecturesOpen, setLecturesOpen] = useState(false);
  const tags = lecturer.topics || [];
  const shown = tags.slice(0, MAX_TAGS);
  const dot = DOT[toKey(LECTURER_STAGES, lecturer.stage)] || DOT.inactive;

  return (
    <div
      className="lpc-card grid grid-cols-1 items-center gap-4 rounded-[20px] border border-[#d6e4e5] bg-[#f3f8f8] px-4 py-5 text-[#12363b] sm:grid-cols-[1fr_auto] sm:gap-[30px] sm:px-7 sm:py-6"
      style={{ animation: `lpcRise .65s cubic-bezier(.2,.8,.2,1) ${0.3 + index * 0.1}s both` }}
    >
      <div className="flex min-w-0 items-start gap-3 sm:items-center sm:gap-[18px]">
        {rank ? (
          <div className="w-5 flex-none self-center text-center sm:w-6 text-[15px] font-semibold tabular-nums text-[#9aaeb0]">
            {rank}
          </div>
        ) : null}
        <div className="flex flex-none flex-col items-center gap-2">
          <Portrait url={lecturer.profile_media_url} name={lecturer.name} />
          <div className="lpc-status flex items-center gap-1.5 text-[11px] font-semibold leading-[1.3] tracking-[.035em] text-[#637679]">
            <span className="h-[7px] w-[7px] flex-none rounded-full" style={{ background: dot.bg, boxShadow: `0 0 0 3px ${dot.ring}` }} />
            <span>{lecturer.stage}</span>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <Link
            to={`/lecturers/${lecturer.id}`}
            className="text-[18px] font-bold sm:text-[20px] leading-[1.2] tracking-[-.02em] text-[#12363b] transition-colors hover:text-[#00707a] hover:underline"
          >
            {lecturer.name}
          </Link>
          {/* המרצה עדכן פרטים בפרופיל ועוד לא נצפו — הכניסה לעמוד המרצה מציגה מה השתנה ומורידה את התווית. */}
          {hasChanges && (
            <Link
              to={`/lecturers/${lecturer.id}`}
              className="inline-flex w-fit items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[12px] font-semibold text-amber-800 transition-colors hover:bg-amber-100"
            >
              <UserPen className="h-3.5 w-3.5" /> פרטים עודכנו
            </Link>
          )}
          {lecturer.bio && (
            <p className="m-0 line-clamp-3 max-w-[560px] text-[14px] leading-[1.55] text-[#536a6d] sm:line-clamp-none">{lecturer.bio}</p>
          )}
          {shown.length > 0 && (
            <div className="flex flex-wrap gap-[7px]">
              {shown.map((t) => (
                <span key={t} className="rounded-[7px] border border-[#d6e4e5] bg-white px-[9px] py-1 text-[12px] font-semibold text-[#486165]">
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3.5 border-t border-[#d6e4e5] pt-4 sm:justify-start sm:border-0 sm:pt-0">
        <LecturerContactButtons phone={lecturer.phone} name={lecturer.name} lecturerId={lecturer.id} />
        <button
          type="button"
          onClick={() => setLecturesOpen(true)}
          className="lpc-lecture flex cursor-pointer flex-row items-center gap-1.5 rounded-[12px] border border-[#83aaac] bg-white px-3.5 py-2 text-[#00707a] sm:min-w-[96px] sm:flex-col sm:gap-[5px] sm:rounded-[14px] sm:px-[17px] sm:py-2.5"
          aria-label={`הצג הרצאות שהעביר — ${lecturer.name}`}
        >
          <span className="text-[19px] font-bold leading-none sm:text-[25px]">{lecturer.lecturesDone || 0}</span>
          <span className="text-[13px] leading-[1.2] text-[#617679]">הרצאות</span>
        </button>
      </div>

      <LecturesDialog lecturerId={lecturer.id} lecturerName={lecturer.name} open={lecturesOpen} onOpenChange={setLecturesOpen} />
    </div>
  );
}

// תמונת הפרופיל של המרצה, או לוגו RESTART כשאין תמונה.
const DEFAULT_LECTURER_LOGO =
  "https://base44.app/api/apps/6b087298172b0231dc9c3b19/files/mp/public/6b087298172b0231dc9c3b19/94b0e48861f6de2858332b3aa8f72b5a_restart-default-lecturer.png";

function Portrait({ url: stored, name }) {
  const url = useSignedPhoto(stored);
  const frame = "h-[92px] w-[92px] overflow-hidden rounded-full border-[3px] border-white shadow-[0_3px_12px_rgba(18,54,59,.16)]";
  if (url) {
    return (
      <div className={frame}>
        <Image src={url} alt={name} fittingType="fill" className="h-full w-full" />
      </div>
    );
  }
  return (
    <div className={`${frame} flex items-center justify-center bg-[linear-gradient(135deg,#cfe6e8,#e9f3f4)]`}>
      <img src={DEFAULT_LECTURER_LOGO} alt={name ? `לוגו RESTART — ${name}` : "לוגו RESTART"} className="h-[70px] w-[70px] rounded-full object-cover" />
    </div>
  );
}

export default LecturerPoolCard;