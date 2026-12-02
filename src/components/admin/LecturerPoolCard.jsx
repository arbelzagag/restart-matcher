// כרטיס מרצה אופקי למאגר המרצים — זהות ונושאים מימין, מספר הרצאות לחיצן משמאל.
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { LecturesDialog } from "@/components/admin/LecturesDialog";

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
      {/* ימין: דירוג, תמונה, שם, סטטוס, תיאור, נושאים */}
      <div className="flex items-start gap-4 min-w-0">
        <RankBadge rank={rank} />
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
            <span
              className="rounded-full px-[11px] py-[3px] text-[13px] font-semibold"
              style={{ background: "#eef2f2", color: "#4b6468" }}
            >
              {lecturer.stage}
            </span>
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

      {/* שמאל: מספר הרצאות לחיצן */}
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

      <LecturesDialog
        lecturerId={lecturer.id}
        lecturerName={lecturer.name}
        open={lecturesOpen}
        onOpenChange={setLecturesOpen}
      />
    </div>
  );
}

function RankBadge({ rank }) {
  if (!rank) return null;
  const styles = {
    1: { bg: "linear-gradient(135deg,#f8e8dc,#fdf4ec)", color: "#9a5326", ring: "#dfb090" },
    2: { bg: "linear-gradient(135deg,#eceff1,#f5f7f8)", color: "#56636a", ring: "#c3ccd1" },
    3: { bg: "linear-gradient(135deg,#e3f1f2,#eef7f8)", color: "#00707A", ring: "#9fcfd3" },
  };
  const s = styles[rank] || { bg: "linear-gradient(135deg,#eef2f2,#f4f7f7)", color: "#4b6468", ring: "#cfd9da" };
  return (
    <div
      className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-[17px] font-bold"
      style={{ background: s.bg, color: s.color, boxShadow: `inset 0 0 0 1px ${s.ring}` }}
    >
      {rank}
    </div>
  );
}

// תמונת הפרופיל של המרצה, או לוגו RESTART (סמל ה-3 פסים) כשאין תמונה.
function Avatar({ url, name }) {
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
      <svg width="26" height="22" viewBox="0 0 40 32" fill="none" aria-hidden="true">
        <g fill="#00707A">
          <rect x="3" y="3" width="7" height="26" rx="3.5" transform="rotate(-22 6.5 16)" />
          <rect x="16.5" y="3" width="7" height="26" rx="3.5" transform="rotate(-22 20 16)" />
          <rect x="30" y="3" width="7" height="26" rx="3.5" transform="rotate(-22 33.5 16)" />
        </g>
      </svg>
    </div>
  );
}

export default LecturerPoolCard;