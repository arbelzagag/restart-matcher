import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck, Loader2 } from "lucide-react";
import { myAvailabilityRequests, myUpcomingLectures } from "@/lib/sample-data";
import { useLecturerProfile } from "@/lib/lecturer-record";
import { AvailabilityRequestCard } from "@/components/lecturer/AvailabilityRequestCard";
import { AnsweredRequestRow } from "@/components/lecturer/AnsweredRequestRow";
import { RequestsHeader } from "@/components/lecturer/RequestsHeader";
import { SectionHeading } from "@/components/lecturer/SectionHeading";
import { UpcomingLecturesRail } from "@/components/lecturer/UpcomingLecturesRail";
import { useLecturerPhoto } from "@/lib/lecturer-photo";
import {
  loadMyInvitations,
  updateInvitationResponse,
  subscribeMyInvitations,
  dbToRequest,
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
  const photoUrl = useLecturerPhoto();
  const { profile } = useLecturerProfile();

  const reload = useCallback(async () => {
    const rows = await loadMyInvitations();
    setDbInvitations(rows);
    setDbLoaded(true);
  }, []);

  useEffect(() => {
    reload();
    const unsubscribe = subscribeMyInvitations(() => {
      reload();
    });
    return unsubscribe;
  }, [reload]);

  // פניות ממסד הנתונים, עם נפילה לנתוני דגמה כשאין רשומות.
  const dbRequests = dbInvitations.map(dbToRequest);
  const hasDb = dbLoaded && dbRequests.length > 0;
  const allRequests = hasDb
    ? dbRequests
    : [...myAvailabilityRequests].sort((a, b) => a.date.localeCompare(b.date));

  const pending = allRequests.filter((r) => !hasDb || r.status === "pending");
  const answered = hasDb
    ? allRequests.filter((r) => r.status === "approved" || r.status === "declined")
    : [];

  const respond = async (req, payload) => {
    if (hasDb && req.id) {
      setResponding(true);
      try {
        const status = payload.answer === "available" ? "approved" : "declined";
        await updateInvitationResponse(req.id, status);
        reload();
      } catch (err) {
        toast.error(err?.fieldErrors ? Object.values(err.fieldErrors)[0] : "שמירת התגובה נכשלה — נסה שוב");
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
    if (hasDb && req.id) {
      try {
        await updateInvitationResponse(req.id, "pending");
        reload();
      } catch (err) {
        toast.error(err?.fieldErrors ? Object.values(err.fieldErrors)[0] : "עדכון התגובה נכשל");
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
          total={allRequests.length}
          answeredCount={answered.length}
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
                  <motion.section
                    {...SECTION}
                    transition={{ duration: 0.6, ease: "easeOut", delay: 0.15 }}
                    className="mb-11"
                  >
                    <SectionHeading title="ממתינות לתשובה" count={pending.length} />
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
                  </motion.section>
                )}

                {answered.length > 0 && (
                  <motion.section
                    {...SECTION}
                    transition={{ duration: 0.6, ease: "easeOut", delay: 0.3 }}
                  >
                    <SectionHeading title="כבר ענית" />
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
                  </motion.section>
                )}
              </>
            )}
          </div>

          <aside>
            <motion.div {...SECTION} transition={{ duration: 0.6, ease: "easeOut", delay: 0.4 }} className="lg:sticky lg:top-6">
              <UpcomingLecturesRail lectures={myUpcomingLectures} />
            </motion.div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default LecturerHome;