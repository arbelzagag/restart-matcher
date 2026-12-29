import { useQuery } from "@tanstack/react-query";
import { Inbox, CalendarDays, CheckCircle2 } from "lucide-react";
import { listMyRequestCards, listMyLectures } from "@/lib/view-fns";
import { useLecturerProfile } from "@/lib/lecturer-record";
import { PAGE_TITLE } from "@/components/PageHeader";
import { CardSkeleton } from "@/components/Rows";
import OverviewCard from "./OverviewCard";
import OverviewItem from "./OverviewItem";

const SHOWN = 3;
const byDate = (a, b) => String(a.date || "9999").localeCompare(String(b.date || "9999"));

// עמוד הבית של המרצה: מבט תמציתי על פניות, הרצאות קרובות והרצאות שהתקיימו.
export default function LecturerOverview() {
  const { profile } = useLecturerProfile();
  const requests = useQuery({ queryKey: ["my-request-cards"], queryFn: () => listMyRequestCards() });
  const lectures = useQuery({ queryKey: ["my-lectures"], queryFn: () => listMyLectures() });

  const loading = requests.isLoading || lectures.isLoading;
  const cards = requests.data || [];
  const pending = cards.filter((r) => r.status === "pending" && !r.outcome && !r.locked).sort(byDate);
  const awaiting = cards.filter((r) => r.awaitingAssignment && !r.outcome);
  const upcoming = [...(lectures.data?.upcoming || [])].sort(byDate);
  const performed = [...(lectures.data?.performed || [])].sort((a, b) => byDate(b, a));

  return (
    <div className="mx-auto max-w-[1180px] px-5 py-7 md:px-8 md:py-8">
      <header className="rise-anim">
        <p className="text-[14px] font-semibold text-primary">אזור המרצה</p>
        <h1 className={`mt-1 ${PAGE_TITLE}`}>שלום{profile.name ? `, ${profile.name.split(" ")[0]}` : ""}</h1>
        <p className="mt-2 text-[15px] text-muted-foreground">כאן רואים בקצרה מה מחכה לך, מה בדרך ומה כבר מאחוריך</p>
      </header>

      <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {loading ? [0, 1, 2].map((i) => <CardSkeleton key={i} lines={5} className="min-h-[280px]" />) : <>
        <OverviewCard icon={Inbox} title="פניות אליי" count={pending.length} countLabel="ממתינות לתשובה" to="/lecturer/requests" linkLabel="לכל הפניות" delay={0.05}
          empty={!pending.length && (awaiting.length ? `${awaiting.length} פניות ממתינות להחלטת שיבוץ` : "אין פניות שממתינות לתשובה")}>
          {pending.slice(0, SHOWN).map((r) => (
            <OverviewItem key={r.id} to="/lecturer/requests" search={{ request: r.id }} item={r} />
          ))}
          {pending.length > 0 && awaiting.length > 0 && <p className="px-3 pt-1 text-[13px] text-muted-foreground">ועוד {awaiting.length} ממתינות להחלטת שיבוץ</p>}
        </OverviewCard>

        <OverviewCard icon={CalendarDays} title="הרצאות קרובות" count={upcoming.length} countLabel="משובצות" to="/lecturer/calendar" linkLabel="ללוח ההרצאות" delay={0.12}
          empty={!upcoming.length && "אין הרצאות משובצות כרגע"}>
          {upcoming.slice(0, SHOWN).map((l) => (
            <OverviewItem key={l.id} to="/lecturer/lectures" item={l} />
          ))}
        </OverviewCard>

        <OverviewCard icon={CheckCircle2} title="הרצאות שהתקיימו" count={performed.length} countLabel="סה״כ" to="/lecturer/lectures" linkLabel="לכל ההרצאות" delay={0.19}
          empty={!performed.length && "עוד לא התקיימו הרצאות"}>
          {performed.slice(0, SHOWN).map((l) => (
            <OverviewItem key={l.id} to="/lecturer/lectures" item={l} />
          ))}
        </OverviewCard>
        </>}
      </div>
    </div>
  );
}