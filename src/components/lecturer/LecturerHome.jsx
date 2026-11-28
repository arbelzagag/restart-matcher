import { useState } from "react";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { myAvailabilityRequests, myUpcomingLectures, currentLecturer } from "@/lib/sample-data";
import { AvailabilityRequestCard } from "@/components/lecturer/AvailabilityRequestCard";
import { UpcomingLectureRow } from "@/components/lecturer/UpcomingLectureRow";
import { LecturerAvatar } from "@/components/lecturer/LecturerAvatar";
import { useLecturerPhoto } from "@/lib/lecturer-photo";

export function LecturerHome() {
  const [answers, setAnswers] = useState({});
  const photoUrl = useLecturerPhoto();

  const pending = myAvailabilityRequests.filter((r) => !answers[r.id]);
  const answeredCount = myAvailabilityRequests.length - pending.length;

  const respond = (id, payload) => {
    setAnswers((prev) => ({ ...prev, [id]: payload }));
    if (payload.answer === "available") toast.success("תודה! עדכנת שאתה זמין — ניר יחזור אליך לאישור.");
    else if (payload.answer === "unavailable") toast.info("נשמח לשתף אותך בהזדמנויות הבאות 🙏");
    else toast.success("הצעת המועד נשלחה לניר — תודה!");
  };

  const undo = (id) => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <header className="mb-8 flex items-start gap-4">
        <LecturerAvatar name={currentLecturer.name} photoUrl={photoUrl} size="md" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold text-foreground">
            היי {currentLecturer.name.replace("ד״ר ", "")} 👋
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {pending.length > 0
              ? `יש לך ${pending.length} פניות שממתינות לתשובתך`
              : "ענית לכל הפניות — תודה! נעדכן אותך בפנייה הבאה."}
          </p>
          {myAvailabilityRequests.length > 0 && (
            <div className="mt-4 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
                  style={{ width: `${(answeredCount / myAvailabilityRequests.length) * 100}%` }}
                />
              </div>
              <span className={`text-xs transition-colors duration-300 ${pending.length === 0 ? "font-medium text-primary" : "text-muted-foreground"}`}>
                {pending.length === 0 ? "הכל נענה ✓" : `נענו ${answeredCount} מתוך ${myAvailabilityRequests.length}`}
              </span>
            </div>
          )}
        </div>
      </header>

      <section className="mb-8">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-semibold text-foreground">פניות אליי</h2>
          <span className="text-xs text-muted-foreground">
            {pending.length > 0 ? `${pending.length} ממתינות` : "הכל נענה"}
          </span>
        </div>

        {myAvailabilityRequests.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <Sparkles className="mx-auto mb-2 h-6 w-6 text-primary" />
            <p className="text-sm text-foreground">אין פניות חדשות כרגע</p>
            <p className="mt-1 text-xs text-muted-foreground">כשתגיע הרצאה שיכולה להתאים לך — נשמח לדעת.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {myAvailabilityRequests.map((r) => (
              <AvailabilityRequestCard
                key={r.id}
                request={r}
                answer={answers[r.id]}
                onRespond={(payload) => respond(r.id, payload)}
                onUndo={() => undo(r.id)}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-sm font-semibold text-foreground">הרצאות שאושרו לך ומתקרבות</h2>
        {myUpcomingLectures.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            אין הרצאות מאושרות כרגע
          </div>
        ) : (
          <div className="space-y-2">
            {myUpcomingLectures.map((u) => (
              <UpcomingLectureRow key={u.id} lecture={u} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default LecturerHome;