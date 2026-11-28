import { useState } from "react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck } from "lucide-react";
import { myAvailabilityRequests, myUpcomingLectures, currentLecturer } from "@/lib/sample-data";
import { AvailabilityRequestCard } from "@/components/lecturer/AvailabilityRequestCard";
import { AnsweredRequestRow } from "@/components/lecturer/AnsweredRequestRow";
import { RequestsHeader } from "@/components/lecturer/RequestsHeader";
import { SectionHeading } from "@/components/lecturer/SectionHeading";
import { UpcomingLecturesRail } from "@/components/lecturer/UpcomingLecturesRail";
import { useLecturerPhoto } from "@/lib/lecturer-photo";

const ITEM = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, scale: 0.98 },
  transition: { duration: 0.25, ease: "easeOut" },
};

const sortedRequests = [...myAvailabilityRequests].sort((a, b) => a.date.localeCompare(b.date));

export function LecturerHome() {
  const [answers, setAnswers] = useState({});
  const photoUrl = useLecturerPhoto();

  const pending = sortedRequests.filter((r) => !answers[r.id]);
  const answered = sortedRequests.filter((r) => answers[r.id]);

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
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 lg:px-12 lg:py-10">
      <RequestsHeader
        name={currentLecturer.name}
        photoUrl={photoUrl}
        total={sortedRequests.length}
        answeredCount={answered.length}
      />

      <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-12 lg:col-span-8">
          {sortedRequests.length === 0 ? (
            <div className="mx-auto max-w-[420px] py-16 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <CalendarCheck className="h-8 w-8" />
              </span>
              <p className="mt-6 text-2xl font-semibold text-foreground">אין פניות חדשות כרגע</p>
              <p className="mt-2 text-muted-foreground">נעדכן אותך כשתגיע פנייה חדשה.</p>
            </div>
          ) : (
            <>
              {pending.length > 0 && (
                <section>
                  <SectionHeading title="ממתינות לתשובה" count={pending.length} />
                  <div className="space-y-6">
                    <AnimatePresence initial={false} mode="popLayout">
                      {pending.map((r, i) => (
                        <motion.div key={r.id} layout {...ITEM}>
                          <AvailabilityRequestCard request={r} primary={i === 0} onRespond={(p) => respond(r.id, p)} />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </section>
              )}

              {answered.length > 0 && (
                <section>
                  <SectionHeading title="כבר ענית" />
                  <div className="space-y-3">
                    <AnimatePresence initial={false} mode="popLayout">
                      {answered.map((r) => (
                        <motion.div key={r.id} layout {...ITEM}>
                          <AnsweredRequestRow request={r} answer={answers[r.id]} onUndo={() => undo(r.id)} />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-6">
            <UpcomingLecturesRail lectures={myUpcomingLectures} />
          </div>
        </aside>
      </div>
    </div>
  );
}

export default LecturerHome;