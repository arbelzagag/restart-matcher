import { Link } from "@tanstack/react-router";
import { ChevronLeft, Star } from "lucide-react";
import { lecturerById } from "@/lib/live-data";

// המרצים שהלקוח בחר בטופס — העדפה בלבד. בקשות הזמינות נשלחות אחרי שניר מאשר את הפנייה.
export function ClientPreferredLecturers({ opportunity }) {
  const list = (opportunity.preferred || []).map((id) => lecturerById(id) || { id, name: "מרצה לא זמין במאגר" });
  if (!opportunity.fromWebsiteForm || list.length === 0) return null;
  return (
    <section className="rounded-2xl border border-primary/30 bg-accent/40 p-4">
      <div className="flex items-center gap-2">
        <Star className="h-4 w-4 text-primary" />
        <h3 className="text-[16px] font-bold text-foreground">המרצים שהלקוח ביקש</h3>
        <span className="rounded-full bg-card px-2 py-0.5 text-[12px] font-semibold text-muted-foreground">מטופס האתר</span>
      </div>
      <p className="mt-1 text-[13px] text-muted-foreground">
        אחרי אישור הפנייה הם יסומנו מראש לשליחת בקשת זמינות. ההחלטה על השיבוץ נשארת שלך.
      </p>
      <ol className="mt-3 space-y-2">
        {list.map((l, i) => (
          <li key={l.id} className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[12px] font-bold text-primary-foreground">{i + 1}</span>
              <Link to="/lecturers/$lecturerId" params={{ lecturerId: l.id }} className="inline-flex items-center gap-1 text-[15px] font-semibold text-primary hover:underline">
                {l.name}
                <ChevronLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
            {l.lecturesDone != null && <span className="text-[13px] text-muted-foreground">{l.lecturesDone} הרצאות</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default ClientPreferredLecturers;