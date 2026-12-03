// תווית שלב מרצה עם צבע עקבי — משמשת בפרופיל, במאגר וברשימות.
import { LECTURER_STAGES, toKey } from "@/lib/lecturer-enums";

// פלטה: התחלתיים (כחול/אפור), הכשרה (צהוב/כתום), מוכן (סגול), פעיל (ירוק), לא פעיל (אדום).
const STAGE_COLORS = {
  new: { bg: "#e0f2fe", color: "#0369a1", ring: "#bae6fd" },
  awaiting_onboarding: { bg: "#f1f5f9", color: "#475569", ring: "#cbd5e1" },
  in_training: { bg: "#fef3c7", color: "#92400e", ring: "#fde68a" },
  building_presentation: { bg: "#ffedd5", color: "#9a3412", ring: "#fed7aa" },
  ready: { bg: "#ede9fe", color: "#6d28d9", ring: "#ddd6fe" },
  lecturer: { bg: "#dcfce7", color: "#15803d", ring: "#bbf7d0" },
  senior_lecturer: { bg: "#d1fae5", color: "#047857", ring: "#a7f3d0" },
  inactive: { bg: "#fee2e2", color: "#991b1b", ring: "#fecaca" },
};

const DEFAULT_COLOR = { bg: "#eef2f2", color: "#4b6468", ring: "#cfd9da" };

// מחזיר את צבעי השלב (bg, color, ring) לפי מפתח/תווית — לשימוש ברכיבים אחרים (למשל עיגול המספר).
export function getStageColor(stage) {
  const key = toKey(LECTURER_STAGES, stage);
  return STAGE_COLORS[key] || DEFAULT_COLOR;
}

export function StageBadge({ stage, size = "md", className = "" }) {
  const key = toKey(LECTURER_STAGES, stage);
  const c = STAGE_COLORS[key] || DEFAULT_COLOR;
  const pad = size === "sm" ? "px-2 py-0.5 text-[12px]" : "px-2.5 py-1 text-[13px]";
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full font-semibold ${pad} ${className}`}
      style={{ background: c.bg, color: c.color, boxShadow: `inset 0 0 0 1px ${c.ring}` }}
    >
      {stage}
    </span>
  );
}

export default StageBadge;