import { Link } from "@tanstack/react-router";
import { ROW, nameOf } from "./overview-styles";

// שורה אחת: השעה (או ״אין מרצה״) ושם הארגון. הרצאה סגורה בקו ירוק מלא, מועד בלי מרצה בקו כתום מקווקו.
export default function WeekEvent({ e: { o, closed }, lecturerOf }) {
  const who = closed ? lecturerOf(o.lecturer)?.name || "מרצה" : "מועד מבוקש, עוד אין מרצה";
  return (
    <Link
      to="/inquiries/$id"
      params={{ id: o.id }}
      title={[nameOf(o), o.time, who].filter(Boolean).join(" · ")}
      className={`${ROW} block min-w-0 rounded-sm border-s-2 ps-2 text-[13px] leading-snug ${closed ? "border-solid border-board-ops" : "border-dashed border-board-match-fill"}`}
    >
      <span className={`block truncate font-bold tabular-nums ${closed ? "text-board-ink" : "text-board-match"}`}>{closed ? o.time || "בלי שעה" : "אין מרצה"}</span>
      <span className="block truncate text-board-muted">{nameOf(o)}</span>
    </Link>
  );
}