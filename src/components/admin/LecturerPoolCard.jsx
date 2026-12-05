// כרטיס מרצה אופקי למאגר המרצים — זהות ונושאים מימין, מספר הרצאות לחיצן משמאל.
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { useSignedPhoto } from "@/lib/lecturer-photo";
import { LecturesDialog } from "@/components/admin/LecturesDialog";
import LecturerContactButtons from "@/components/admin/LecturerContactButtons";
import { StageBadge, getStageColor } from "@/components/lecturer/StageBadge";

const MAX_TAGS = 5;

export function LecturerPoolCard({ lecturer, rank, index }) {
  const [lecturesOpen, setLecturesOpen] = useState(false);
  const tags = lecturer.topics || [];
  const shown = tags.slice(0, MAX_TAGS);

  return (
    <div
      className="lecturer-pool-card grid grid-cols-[1fr_auto] items-center gap-6 rounded-2xl bg-card p-[22px_26px]"
      style={{
        border: "1px solid hsl(187 16% 89%)",
        boxShadow: "0 6px 22px rgba(0,80,90,.07)",
        animation: `lpRise .7s cubic-bezier(.2,.8,.2,1) ${0.3 + index * 0.1}s both`,
      }}
    >
      {/* ימין: תמונה, שם, סטטוס, תיאור, נושאים */}
      <div className="flex items-start gap-4 min-w-0">
        <RankBadge rank={rank} stage={lecturer.stage} />
        <Avatar url={lecturer.profile_media_url} name={lecturer.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={`/lecturers/${lecturer.id}`}
              className="text-[19px] font-bold text-foreground transition-colors hover:text-primary hover:underline"
              style={{ color: "#12363b" }}
            >
              {lecturer.name}
            </Link>
            <StageBadge stage={lecturer.stage} />
          </div>
          {lecturer.bio && (
            <p className="mt-1.5 text-[14px] leading-[1.5] max-w-[560px]" style={{ color: "#4b6468" }}>
              {lecturer.bio}
            </p>
          )}
          {shown.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {shown.map((t) => (
                <span
                  key={t}
                  className="rounded-full px-[11px] py-[4px] text-[13px] font-semibold"
                  style={{ background: "#e3f1f2", color: "#00707A" }}
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* שמאל: פנייה מהירה + מספר הרצאות לחיצן */}
      <div className="flex items-center gap-4">
      <LecturerContactButtons phone={lecturer.phone} name={lecturer.name} />
      <button
        type="button"
        onClick={() => setLecturesOpen(true)}
        className="flex min-w-[96px] cursor-pointer flex-col items-center rounded-[14px] px-[18px] py-3 transition-colors hover:bg-accent"
        style={{ background: "#fff", border: "1.5px solid #00707A" }}
        aria-label={`הצג הרצאות שהעביר — ${lecturer.name}`}
      >
        <span className="text-[26px] font-bold leading-none" style={{ color: "#00707A" }}>
          {lecturer.lecturesDone || 0}
        </span>
        <span className="mt-1 text-[13px]" style={{ color: "#4b6468" }}>הרצאות</span>
      </button>
      </div>

      <LecturesDialog
        lecturerId={lecturer.id}
        lecturerName={lecturer.name}
        open={lecturesOpen}
        onOpenChange={setLecturesOpen}
      />
    </div>
  );
}

function RankBadge({ rank, stage }) {
  if (!rank) return null;
  // צבע המספר תואם לצבע השלב של המרצה — מקנה עקביות חזותית עם תווית השלב.
  const c = getStageColor(stage);
  return (
    <div
      className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-white text-[17px] font-bold"
      style={{ color: c.color, boxShadow: `inset 0 0 0 1.5px ${c.ring}` }}
    >
      {rank}
    </div>
  );
}

// תמונת הפרופיל של המרצה, או לוגו RESTART כשאין תמונה — על רקע תכלת תואם לרקע הקיים.
const DEFAULT_LECTURER_LOGO =
  "https://base44.app/api/apps/6b087298172b0231dc9c3b19/files/mp/public/6b087298172b0231dc9c3b19/94b0e48861f6de2858332b3aa8f72b5a_restart-default-lecturer.png";

function Avatar({ url: stored, name }) {
  const url = useSignedPhoto(stored);
  if (url) {
    return (
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full" style={{ boxShadow: "0 0 0 1.5px #00707A" }}>
        <Image src={url} alt={name} fittingType="fill" className="h-full w-full" />
      </div>
    );
  }
  return (
    <div
      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full"
      style={{
        background: "linear-gradient(135deg,#cfe6e8,#e9f3f4)",
        boxShadow: "0 0 0 1.5px #00707A",
        border: "2px solid #fff",
      }}
      aria-label={name || "מרצה"}
    >
      <img
        src={DEFAULT_LECTURER_LOGO}
        alt={name ? `לוגו RESTART — ${name}` : "לוגו RESTART"}
        className="h-[52px] w-[52px] rounded-full object-cover"
      />
    </div>
  );
}

export default LecturerPoolCard;