import { Loader2, RotateCcw } from "lucide-react";

// אחרי שיבוץ שבוטל: מרצים שאמרו ״זמין״ לפני השיבוץ. התשובה שלהם כבר לא בתוקף (נאמר להם שזה לא הסתדר),
// אז שואלים אותם שוב — רק כשניר לוחץ. מי שאמר ״לא זמין״ לא מופיע כאן.
export const reaskRows = (invited = [], assignedId) => {
  if (assignedId) return [];
  const live = new Set(invited.filter((r) => r.status !== "cancelled").map((r) => r.lecturerId));
  const seen = new Set();
  return invited.filter((r) => r.status === "cancelled" && r.previousAnswer === "available" && r.sendStatus !== "draft" &&
    !live.has(r.lecturerId) && !seen.has(r.lecturerId) && seen.add(r.lecturerId));
};

export default function ReaskBanner({ rows, nameOf, busy, onReask }) {
  if (!rows.length) return null;
  const n = rows.length;
  return (
    <div className="space-y-2 rounded-lg border border-dashed border-[#9d92e6] bg-[#f6f5fe] px-3.5 py-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="flex min-w-0 flex-1 items-center gap-1.5 text-[13px] font-semibold text-[#3d3394]">
          <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          {n === 1 ? "מרצה אחד אמר כן לפני השיבוץ הקודם" : `${n} מרצים אמרו כן לפני השיבוץ הקודם`}
        </p>
        <button type="button" disabled={!!busy} onClick={onReask} className="btn-secondary h-8 px-3 text-[13px]">
          {busy === "reask" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          לשאול אם עדיין זמינים
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {rows.map((r) => (
          <span key={r.lecturerId} className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[12.5px] text-foreground">
            {nameOf(r.lecturerId)}
            <span className="rounded-full bg-muted px-1.5 text-[11.5px] text-muted-foreground">צריך לוודא שוב</span>
          </span>
        ))}
      </div>
    </div>
  );
}
