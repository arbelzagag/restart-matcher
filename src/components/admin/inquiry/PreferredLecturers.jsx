import { cn } from "@/lib/utils";
import LecturerLink from "./LecturerLink";

// העדפות המרצים של הלקוח — תצוגה בלבד, בשורה אחת ליד כותרת אזור המרצים.
export default function PreferredLecturers({ preferred = [], invited = [], nameOf }) {
  const sent = new Set(
    invited.filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled").map((r) => r.lecturerId)
  );
  if (!preferred.length) return null;
  return (
    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      {preferred.map((id) => (
        <span
          key={id}
          className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-foreground"
          title={sent.has(id) ? "נשלחה בקשת זמינות" : "טרם נשלחה בקשת זמינות"}
        >
          <LecturerLink lecturerId={id} title={`לכרטיס של ${nameOf(id)}`}>{nameOf(id)}</LecturerLink>
          <span className={cn("h-1.5 w-1.5 rounded-full", sent.has(id) ? "bg-primary" : "bg-muted-foreground/40")} />
        </span>
      ))}
    </span>
  );
}