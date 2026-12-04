import { Sparkles, CheckCircle2, Clock, UserCheck, CircleDot, Check } from "lucide-react";
import { stageByStatus } from "@/lib/stages";

const STATUS_META = {
  "חדשה": { type: "neutral", icon: CircleDot },
  "פרטים אושרו": { type: "positive", icon: CheckCircle2 },
  "ממתין לתשובות": { type: "warning", icon: Clock },
  "מרצה נבחר": { type: "positive", icon: UserCheck },
  "אושרה": { type: "positive", icon: Check },
  "בוצעה": { type: "neutral", icon: Check },
};

export const TYPE_STYLES = {
  positive: { fg: "168 81% 23%", bg: "163 43% 92%" },
  warning: { fg: "36 100% 27%", bg: "41 91% 91%" },
  urgent: { fg: "11 74% 40%", bg: "13 88% 94%" },
  neutral: { fg: "194 13% 33%", bg: "190 17% 93%" },
};

export function StatusBadge({ status, size = "md" }) {
  const meta = STATUS_META[status] || STATUS_META["חדשה"];
  const style = TYPE_STYLES[meta.type] || TYPE_STYLES.neutral;
  const Icon = meta.icon;
  const pad = size === "sm" ? "px-2.5" : "px-3";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap ${pad}`}
      style={{
        height: size === "sm" ? 22 : 24,
        fontSize: size === "sm" ? "13px" : "14px",
        color: `hsl(${style.fg})`,
        background: `hsl(${style.bg})`,
      }}
    >
      <Icon className="h-3.5 w-3.5" style={{ color: `hsl(${style.fg})` }} />
      {stageByStatus(status).label}
    </span>
  );
}

export function StageBadge({ status, size = "md" }) {
  const stage = stageByStatus(status);
  const pad = size === "sm" ? "px-2.5" : "px-3";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap ${pad}`}
      style={{
        height: size === "sm" ? 22 : 24,
        fontSize: size === "sm" ? "13px" : "14px",
        color: `hsl(${stage.fg})`,
        background: `hsl(${stage.bg})`,
      }}
    >
      <Sparkles className="h-3.5 w-3.5" style={{ color: `hsl(${stage.fg})` }} />
      {stage.label}
    </span>
  );
}

export default StatusBadge;