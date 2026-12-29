import { Link } from "@tanstack/react-router";
import { ROW, nameOf } from "./overview-styles";

// שורה אחת: השעה (או ״אין מרצה״) ושם הארגון. המצב כתוב במילים, בלי פס צבעוני.
export default function WeekEvent({ e: { o, closed }, lecturerOf }) {
  const who = closed ? lecturerOf(o.lecturer)?.name || "מרצה" : "מועד מבוקש, עוד אין מרצה";
  return (
    <Link
      to="/inquiries/$id"
      params={{ id: o.id }}
      title={[nameOf(o), o.time, who].filter(Boolean).join(" · ")}
      className={`${ROW} block min-w-0 rounded-lg border border-board-line px-2.5 py-1.5 text-[13px] leading-snug`}
    >
      <span className={`block truncate font-bold tabular-nums ${closed ? "text-board-ink" : "text-board-match"}`}>{closed ? o.time || "בלי שעה" : "אין מרצה"}</span>
      <span className="block truncate text-board-ink">{nameOf(o)}</span>
    </Link>
  );
}