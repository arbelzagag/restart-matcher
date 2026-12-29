// שם השלב עם נקודה בצבע הקטגוריה שלו בלוח: כחול — מכירה, חום — התאמה, ירוק — תפעול.
import { BOARD_GROUPS } from "@/lib/board-groups";
import { stageByStatus } from "@/lib/stages";
import { cn } from "@/lib/utils";

export default function StageLabel({ status, className }) {
  const tone = BOARD_GROUPS.find((g) => g.lanes.some((l) => l.status === status))?.tone;
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5", className)}>
      <span className={cn("h-2 w-2 shrink-0 rounded-full", tone?.bar)} aria-hidden="true" />
      <span className="truncate">{stageByStatus(status).label}</span>
    </span>
  );
}

// תאריך ההרצאה הבאה — ירוק עדין, כמו ״מתוכננת״ בלוח.
export const NextDate = ({ children }) => <span className="inline-block whitespace-nowrap rounded-full bg-board-ops-soft px-2.5 py-0.5 text-[13px] font-medium tabular-nums text-board-ops">{children}</span>;
