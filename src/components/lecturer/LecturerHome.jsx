import { useState } from "react";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { myAvailabilityRequests, myUpcomingLectures, currentLecturer } from "@/lib/sample-data";
import { AvailabilityRequestCard } from "@/components/lecturer/AvailabilityRequestCard";
import { UpcomingLectureRow } from "@/components/lecturer/UpcomingLectureRow";
import { LecturerProfileCard } from "@/components/lecturer/LecturerProfileCard";

export function LecturerHome() {
  const [answers, setAnswers] = useState({});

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
    <div className="mx-auto max-w-4xl px-6 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">
          היי {currentLecturer.name.replace("ד״ר ", "")} 👋
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {pending.length > 0
            ? `יש לך ${pending.length} פניות זמינות שממתינות לתשובתך`
            : "ענית לכל הפניות — תודה! נעדכן אותך בפנייה הבאה."}
        </p>
        {answeredCount > 0 && pending.length > 0 && (
          <p className="mt-1 text-xs text-primary">כבר ענית ל־{answeredCount} מתוך {myAvailabilityRequests.length} פניות</p>
        )}
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-foreground">פניות זמינות פתוחות</h2>
        {myAvailabilityRequests.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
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

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-foreground">הרצאות שאושרו לך ומתקרבות</h2>
        {myUpcomingLectures.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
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

      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">הפרופיל שלי</h2>
        <LecturerProfileCard lecturer={currentLecturer} />
      </section>
    </div>
  );
}

export default LecturerHome;