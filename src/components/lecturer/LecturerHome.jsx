import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck, Loader2 } from "lucide-react";
import { listMyLectures } from "@/lib/view-fns";
import { errorText } from "@/lib/schema/client";
import { useLecturerProfile } from "@/lib/lecturer-record";
import { AvailabilityRequestCard } from "@/components/lecturer/AvailabilityRequestCard";
import { AnsweredRequestRow } from "@/components/lecturer/AnsweredRequestRow";
import { RequestsHeader } from "@/components/lecturer/RequestsHeader";
import CollapsibleSection from "@/components/lecturer/CollapsibleSection";
import AwaitingFilter from "@/components/lecturer/AwaitingFilter";
import { UpcomingLecturesRail } from "@/components/lecturer/UpcomingLecturesRail";
import { useLecturerPhoto } from "@/lib/lecturer-photo";
import {
  loadMyInvitations,
  updateInvitationResponse,
  subscribeMyInvitations,
  dbStatusToAnswer,
} from "@/lib/invitationService";

const ITEM = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, scale: 0.98 },
  transition: { duration: 0.25, ease: "easeOut" },
};

const SECTION = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

export function LecturerHome() {
  const [dbInvitations, setDbInvitations] = useState([]);
  const [dbLoaded, setDbLoaded] = useState(false);
  const [responding, setResponding] = useState(false);
  const [awaitingFilter, setAwaitingFilter] = useState("all");
  const photoUrl = useLecturerPhoto();
  const { profile } = useLecturerProfile();

  const [upcoming, setUpcoming] = useState([]);

  const reload = useCallback(async () => {
    const [rows, lectures] = await Promise.all([loadMyInvitations(), listMyLectures()]);
    setDbInvitations(rows);
    setUpcoming(lectures.upcoming);
    setDbLoaded(true);
  }, []);

  useEffect(() => {
    reload();
    const unsubscribe = subscribeMyInvitations(() => {
      reload();
    });
    return unsubscribe;
  }, [reload]);

  // כרטיסי הבקשות — מהשרת, רק השדות שמותר למרצה לראות.
  const allRequests = dbInvitations;
  const pending = allRequests.filter((r) => r.status === "pending");
  // ההזדמנות בסטטוס "התקבלה זמינות" והמרצה ענה (זמין / לא זמין) — ממתין להחלטת השיבוץ.
  const awaitingAssignment = allRequests.filter((r) => r.awaitingAssignment);
  const awaitingAvailable = awaitingAssignment.filter((r) => r.status === "approved");
  const awaitingShown = awaitingFilter === "available" ? awaitingAvailable : awaitingAssignment;
  // תשובות אחרות (ההזדמנות כבר התקדמה או נסגרה).
  const answered = allRequests.filter((r) => !r.awaitingAssignment && (r.status === "approved" || r.status === "declined"));
  const closed = allRequests.filter((r) => r.status === "cancelled");

  const respond = async (req, payload) => {
    if (req.id) {
      setResponding(true);
      try {
        const status = payload.answer === "available" ? "approved" : "declined";
        await updateInvitationResponse(req.id, status);
        reload();
      } catch (err) {
        toast.error(errorText(err) || "שמירת התגובה נכשלה — נסה שוב");
        reload();
        return;
      } finally {
        setResponding(false);
      }
    }
    if (payload.answer === "available") toast.success("תודה! עדכנת שאתה זמין — ניר יחזור אליך לאישור.");
    else if (payload.answer === "unavailable") toast.info("נשמח לשתף אותך בהזדמנויות הבאות 🙏");
    else toast.success("הצעת המועד נשלחה לניר — תודה!");
  };

  const undo = async (req) => {
    if (req.id) {
      try {
        await updateInvitationResponse(req.id, "pending");
        reload();
      } catch (err) {
        toast.error(errorText(err) || "עדכון התגובה נכשל");
      }
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#EEF4F4] px-5 py-8 md:px-10 md:py-10 lg:px-16">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-[#dcecee] to-[#EEF4F4]" />

      <div className="relative mx-auto max-w-[1180px]">
        <RequestsHeader
          name={profile.name}
          photoUrl={photoUrl}
          pendingCount={pending.length}
          awaitingCount={awaitingAssignment.length}
        />

        <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
          <div>
            {!dbLoaded ? (
              <div className="flex items-center justify-center py-20 text-[#5d7378]">
                <Loader2 className="h-6 w-6 animate-spin text-[#00ACC1]" />
                <span className="mr-3 text-[15px]">טוען פניות…</span>
              </div>
            ) : allRequests.length === 0 ? (
              <div className="mx-auto max-w-[420px] rounded-2xl border border-[#d5e2e4] bg-white px-8 py-16 text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e0f4f7] text-[#00808f]">
                  <CalendarCheck className="h-8 w-8" />
                </span>
                <p className="mt-6 text-2xl font-bold text-[#25383D]">אין פניות חדשות כרגע</p>
                <p className="mt-2 text-[#5d7378]">נעדכן אותך כשתגיע פנייה חדשה.</p>
              </div>
            ) : (
              <>
                {pending.length > 0 && (
                  <motion.div {...SECTION} transition={{ duration: 0.6, ease: "easeOut", delay: 0.15 }}>
                  <CollapsibleSection title="ממתינות לבירור זמינות" count={pending.length} className="mb-11">
                    <AnimatePresence initial={false} mode="popLayout">
                      {pending.map((r, i) => (
                        <motion.div key={r.id} layout {...ITEM}>
                          <AvailabilityRequestCard
                            request={r}
                            primary={i === 0}
                            onRespond={(p) => respond(r, p)}
                          />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </CollapsibleSection>
                  </motion.div>
                )}

                {awaitingAssignment.length > 0 && (
                  <motion.div {...SECTION} transition={{ duration: 0.6, ease: "easeOut", delay: 0.22 }}>
                    <CollapsibleSection title="ממתינות לאישור שיבוץ" count={awaitingAssignment.length} className="mb-11">
                      <AwaitingFilter
                        value={awaitingFilter}
                        onChange={setAwaitingFilter}
                        counts={{ all: awaitingAssignment.length, available: awaitingAvailable.length }}
                      />
                      {awaitingShown.length === 0 && (
                        <p className="py-4 text-[15px] text-[#5d7378]">אין פניות שאישרת בהן זמינות.</p>
                      )}
                      <AnimatePresence initial={false} mode="popLayout">
                        {awaitingShown.map((r) => (
                          <motion.div key={r.id} layout {...ITEM}>
                            <AnsweredRequestRow request={r} answer={dbStatusToAnswer(r.status)} onUndo={() => undo(r)} />
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </CollapsibleSection>
                  </motion.div>
                )}

                {answered.length > 0 && (
                  <motion.section
                    {...SECTION}
                    transition={{ duration: 0.6, ease: "easeOut", delay: 0.3 }}
                  >
                    <CollapsibleSection title="כבר ענית" count={answered.length}>
                    <AnimatePresence initial={false} mode="popLayout">
                      {answered.map((r) => {
                        const ans = dbStatusToAnswer(r.status);
                        return (
                          <motion.div key={r.id} layout {...ITEM}>
                            <AnsweredRequestRow
                              request={r}
                              answer={ans}
                              onUndo={() => undo(r)}
                            />
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                    </CollapsibleSection>
                  </motion.section>
                )}

                {closed.length > 0 && (
                  <section className="mt-11">
                    <CollapsibleSection title="בקשות שנסגרו" count={closed.length}>
                    {closed.map((r) => (
                      <AnsweredRequestRow key={r.id} request={r} answer={{ answer: "closed" }} />
                    ))}
                    </CollapsibleSection>
                  </section>
                )}
              </>
            )}
          </div>

          <aside>
            <motion.div {...SECTION} transition={{ duration: 0.6, ease: "easeOut", delay: 0.4 }} className="lg:sticky lg:top-6">
              <UpcomingLecturesRail lectures={upcoming} />
            </motion.div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default LecturerHome;