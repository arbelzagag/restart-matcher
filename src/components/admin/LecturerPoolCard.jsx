// כרטיס מרצה אופקי למאגר המרצים — זהות ונושאים מימין, מדדי הרצאות ודירוג משמאל.
import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { Image } from "@/components/ui/image";

const MAX_TAGS = 5;

export function LecturerPoolCard({ lecturer, rank, index }) {
  const tags = lecturer.topics || [];
  const shown = tags.slice(0, MAX_TAGS);
  const extra = tags.length - shown.length;
  const hasRating = lecturer.ratingCount > 0;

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
              {extra > 0 && (
                <span
                  className="rounded-full px-[11px] py-[4px] text-[13px] font-semibold"
                  style={{ background: "#fbf1d9", color: "#8a6414" }}
                >
                  ועוד {extra}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* שמאל: מדדים */}
      <div className="flex items-center gap-3.5">
        <div
          className="flex min-w-[96px] flex-col items-center rounded-[14px] px-[18px] py-3"
          style={{ background: "#fff", border: "1.5px solid #00707A" }}
        >
          <span className="text-[26px] font-bold leading-none" style={{ color: "#00707A" }}>
            {lecturer.lecturesDone || 0}
          </span>
          <span className="mt-1 text-[13px]" style={{ color: "#4b6468" }}>הרצאות</span>
        </div>
        <div
          className="flex min-w-[96px] flex-col items-center rounded-[14px] px-[18px] py-3"
          style={{ background: "#F3F6F6" }}
        >
          <span className="flex items-center gap-1.5 text-[20px] font-bold leading-none" style={{ color: "#12363b" }}>
            <Star className="h-5 w-5" style={{ fill: "#D6A84F", color: "#D6A84F" }} />
            {hasRating ? lecturer.rating.toFixed(1) : "—"}
          </span>
          <span className="mt-1 text-[13px]" style={{ color: "#4b6468" }}>
            {hasRating ? `${lecturer.ratingCount} דירוגים` : "אין דירוג"}
          </span>
        </div>
      </div>
    </div>
  );
}

function RankBadge({ rank }) {
  if (!rank) return null;
  const styles = {
    1: { background: "#fbf1d9", color: "#8a6414", ring: "#D6A84F" },
    2: { background: "#eceff1", color: "#56636a", ring: "#c3ccd1" },
    3: { background: "#f8e8dc", color: "#9a5326", ring: "#dfb090" },
  };
  const s = styles[rank] || { background: "#eef2f2", color: "#4b6468", ring: "#cfd9da" };
  return (
    <div
      className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-[16px] font-bold"
      style={{ background: s.background, color: s.color, boxShadow: `inset 0 0 0 1px ${s.ring}` }}
    >
      {rank}
    </div>
  );
}

function Avatar({ url, name }) {
  if (url) {
    return (
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full" style={{ boxShadow: "0 0 0 1.5px #00707A" }}>
        <Image src={url} alt={name} fittingType="fill" className="h-full w-full" />
      </div>
    );
  }
  const initial = (name || "?").trim().charAt(0);
  return (
    <div
      className="flex h-16 w-16 shrink-0 items-end justify-center overflow-hidden rounded-full text-2xl font-bold"
      style={{
        background: "linear-gradient(135deg,#cfe6e8,#e9f3f4)",
        color: "#00707A",
        boxShadow: "0 0 0 1.5px #00707A",
        border: "2px solid #fff",
      }}
    >
      {initial}
    </div>
  );
}

export default LecturerPoolCard;