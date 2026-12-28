import { useState } from "react";
import { cn } from "@/lib/utils";
import { responseGroupOf } from "@/lib/response-groups";
import FoldCard, { FoldPreview } from "./FoldCard";
import LecturerLink from "./LecturerLink";
import LecturerThumb from "./LecturerThumb";

const fmt = (d) => (d ? String(d).slice(0, 10).split("-").reverse().join("/") : "");
const STATUS = {
  approved: { label: "אישר זמינות", tone: "bg-signal-ok-soft text-signal-ok" },
  interested: { label: "יש עניין · מועד פתוח", tone: "bg-[#efedfc] text-[#4b3db0]" },
  alt: { label: "הציע מועד חלופי", tone: "bg-board-sales-soft text-board-sales" },
  declined: { label: "אין זמינות", tone: "bg-muted text-muted-foreground" },
  pending: { label: "לא התקבלה תשובה", tone: "bg-muted text-muted-foreground" },
  cancelled: { label: "הבקשה בוטלה", tone: "bg-muted text-muted-foreground" },
};

// היסטוריית השיבוץ בהרצאה שהתקיימה: מי קיבל בקשת זמינות, מה השיב ומי שובץ. לקריאה בלבד, מכווץ כברירת מחדל.
export default function AssignmentHistory({ invited = [], assignedId, lecturerOf }) {
  const [open, setOpen] = useState(false);
  const rows = invited.filter((r) => r.sendStatus !== "draft");
  if (!rows.length) return null;

  return (
    <FoldCard
      id="assignment-history-heading"
      title="היסטוריית השיבוץ"
      tone="text-board-match"
      open={open}
      onToggle={() => setOpen((v) => !v)}
      preview={
        <FoldPreview
          items={[
            { key: "count", label: "בקשות זמינות", value: rows.length },
            { key: "assigned", label: "שובץ", value: assignedId ? lecturerOf(assignedId)?.name : "" },
          ]}
        />
      }
    >
        <ul className="divide-y divide-border/60">
          {rows.map((r) => {
            const s = STATUS[r.status === "cancelled" ? "cancelled" : responseGroupOf(r)];
            const l = lecturerOf(r.lecturerId);
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <LecturerThumb lecturer={l} />
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-foreground">
                  <LecturerLink lecturerId={l ? r.lecturerId : null} title={`לכרטיס של ${l?.name || "המרצה"}`}>{l?.name || "מרצה"}</LecturerLink>
                </span>
                {r.lecturerId === assignedId && (
                  <span className="rounded-full bg-board-ops-soft px-2 py-0.5 text-[11.5px] font-bold text-board-ops">שובץ להרצאה</span>
                )}
                <span className={cn("rounded-full px-2 py-0.5 text-[11.5px] font-semibold", s.tone)}>{s.label}</span>
                {r.sentAt && <span className="text-[12px] tabular-nums text-muted-foreground">נשלחה {fmt(r.sentAt)}</span>}
              </li>
            );
          })}
        </ul>
    </FoldCard>
  );
}