import { Phone, Mail, CalendarCheck, Star } from "lucide-react";
import { currentLecturer } from "@/lib/sample-data";
import { LecturerProfileCard } from "@/components/lecturer/LecturerProfileCard";

export function LecturerProfilePage() {
  const lecturer = currentLecturer;

  return (
    <div className="mx-auto max-w-3xl px-6 py-6">
      <h1 className="mb-1 text-2xl font-semibold text-foreground">הפרופיל שלי</h1>
      <p className="mb-6 text-sm text-muted-foreground">כך הפרטים שלך מופיעים אצל צוות RESTART</p>

      <LecturerProfileCard lecturer={lecturer} />

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <InfoRow icon={Phone} label="טלפון" value={lecturer.phone} />
        <InfoRow icon={Mail} label="אימייל" value={lecturer.email} />
        <InfoRow icon={CalendarCheck} label="הרצאות שבוצעו" value={String(lecturer.lecturesDone)} />
        <InfoRow icon={Star} label="דירוג ממוצע" value={String(lecturer.rating)} />
      </div>

      <p className="mt-4 text-xs text-muted-foreground">רוצה לעדכן פרט? כתוב לניר ונעדכן אצלנו.</p>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <div className="text-[11px] text-muted-foreground">{label}</div>
        <div className="truncate text-sm font-medium text-foreground">{value || "—"}</div>
      </div>
    </div>
  );
}

export default LecturerProfilePage;