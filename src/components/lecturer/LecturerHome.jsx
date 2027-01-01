import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck, Loader2 } from "lucide-react";
import { invitationErrorText } from "@/lib/invitation-errors";
import { useLecturerProfile } from "@/lib/lecturer-record";
import { AvailabilityRequestCard } from "@/components/lecturer/AvailabilityRequestCard";
import { AnsweredRequestRow } from "@/components/lecturer/AnsweredRequestRow";
import { RequestsHeader } from "@/components/lecturer/RequestsHeader";
import CollapsibleSection from "@/components/lecturer/CollapsibleSection";
import AwaitingFilter from "@/components/lecturer/AwaitingFilter";
import HistoryRow from "@/components/lecturer/HistoryRow";
import { useLecturerPhoto } from "@/lib/lecturer-photo";
import CalendarOverlay from "@/components/lecturer/calendar/CalendarOverlay";
import FocusedRequest from "@/components/lecturer/FocusedRequest";
import DeclineReasonPrompt from "@/components/lecturer/DeclineReasonPrompt";
import ClosureNotices from "@/components/lecturer/ClosureNotices";
import { base44 } from "@/api/base44Client";
import { listMyNotifications, dismissMyNotification } from "@/lib/server-fns";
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

export function LecturerHome({ focusId }) {
  const [dbInvitations, setDbInvitations] = useState([]);
  const [dbLoaded, setDbLoaded] = useState(false);
  const [responding, setResponding] = useState(false);
  const [awaitingFilter, setAwaitingFilter] = useState("all");
  const [calendarFocus, setCalendarFocus] = useState(null);
  // אחרי ״המועד לא מתאים לי״ — שאלה קצרה (לא חובה) למה.
  const [askReason, setAskReason] = useState(null);
  const photoUrl = useLecturerPhoto();
  const { profile } = useLecturerProfile();

  const [notices, setNotices] = useState([]);

  const reload = useCallback(async () => {
    const [rows, unread] = await Promise.all([loadMyInvitations(), listMyNotifications()]);
    setDbInvitations(rows);
    setNotices(unread);
    setDbLoaded(true);
  }, []);

  const dismissNotice = async (id) => {
    setNotices((list) => list.filter((n) => n.id !== id));
    await dismissMyNotification({ data: { id } });
  };

  useEffect(() => {
    reload();
    const unsubscribe = subscribeMyInvitations(() => {
      reload();
    });
    const offNotices = base44.entities.LecturerNotification.subscribe(() => reload());
    return () => { unsubscribe?.(); offNotices?.(); };
  }, [reload]);

  // כרטיסי הבקשות — מהשרת, רק השדות שמותר למרצה לראות.
  const allRequests = dbInvitations;
  const focused = focusId ? allRequests.find((r) => r.id === focusId) || null : undefined;
  const pending = allRequests.filter((r) => r.status === "pending" && !r.outcome && !r.locked && r.id !== focusId);
  // ההזדמנות בסטטוס "התקבלה זמינות" והמרצה ענה זמין — ממתין להחלטת השיבוץ.
  const awaitingAssignment = allRequests.filter((r) => r.awaitingAssignment && !r.outcome);
  const awaitingAvailable = awaitingAssignment.filter((r) => r.status === "approved");
  const awaitingShown = awaitingFilter === "available" ? awaitingAvailable : awaitingAssignment;
  // היסטוריית פניות: כל מה שכבר לא בתור פעיל.
  const history = allRequests.filter((r) => r.outcome);

  const respond = async (req, payload) => {
    if (req.id) {
      setResponding(true);
      try {
        const status = payload.answer === "available" ? "approved" : "declined";
        const alt = payload.answer === "alternative" ? { alt_date: payload.date, alt_time: payload.time, note: payload.note || undefined } : null;
        await updateInvitationResponse(req.id, status, alt);
        reload();
      } catch (err) {
        toast.error("שמירת התגובה נכשלה", { description: invitationErrorText(err) });
        reload();
        return;
      } finally {
        setResponding(false);
      }
    }
    // מועד פתוח: ניסוח של עניין, בלי הבטחה להמשך.
    if (req.openDate) {
      if (payload.answer === "available") toast.success("תודה! סימנת שיש לך עניין");
      else if (payload.answer === "unavailable") setAskReason({ id: req.id, title: req.org || "" });
      else toast.success("המועדים שהצעת נשלחו לניר — תודה!");
      return;
    }
    if (payload.answer === "unavailable" && req.id) return setAskReason({ id: req.id, title: req.org || "" });
    if (payload.answer === "available") toast.success("תודה! עדכנת שהמועד מתאים לך — ניר יחזור אליך לאישור");
    else if (payload.answer === "unavailable") toast.info("נשמח לשתף אותך בהזדמנויות הבאות 🙏");
    else toast.success("הצעת המועד נשלחה לניר — תודה!");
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

        <div className="mx-auto max-w-[860px]">
          <div>
            <ClosureNotices notices={notices} onDismiss={dismissNotice} />
            {!dbLoaded ? (
              <div className="flex items-center justify-center py-20 text-[#5d7378]">
                <Loader2 className="h-6 w-6 animate-spin text-[#00ACC1]" />
                <span className="mr-3 text-[15px]">טוען פניות…</span>
              </div>
            ) : focused !== undefined && (
              <div className="mb-11">
                <FocusedRequest request={focused} onRespond={(p) => respond(focused, p)} onShowCalendar={() => setCalendarFocus(focused)} />
              </div>
            )}
            {!dbLoaded ? null : allRequests.length === 0 ? (
              <div className="mx-auto max-w-[420px] rounded-2xl border border-[#d5e2e4] bg-white px-8 py-16 text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e0f4f7] text-[#00808f]">
                  <CalendarCheck className="h-8 w-8" />
                </span>
                <p className="mt-6 text-2xl font-bold text-[#25383D]">אין פניות חדשות כרגע</p>
                <p className="mt-2 text-[#5d7378]">נעדכן אותך כשתגיע פנייה חדשה</p>
              </div>
            ) : (
              <>
                {pending.length > 0 && (
                  <motion.div {...SECTION} transition={{ duration: 0.6, ease: "easeOut", delay: 0.15 }}>
                  <CollapsibleSection title="ממתינות לאישור" count={pending.length} className="mb-11">
                    <AnimatePresence initial={false} mode="popLayout">
                      {pending.map((r, i) => (
                        <motion.div key={r.id} layout {...ITEM}>
                          <AvailabilityRequestCard
                            request={r}
                            primary={i === 0}
                            onRespond={(p) => respond(r, p)}
                            onShowCalendar={() => setCalendarFocus(r)}
                          />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </CollapsibleSection>
                  </motion.div>
                )}

                {awaitingAssignment.length > 0 && (
                  <motion.div {...SECTION} transition={{ duration: 0.6, ease: "easeOut", delay: 0.22 }}>
                    <CollapsibleSection title="הרצאות מתוזמנות" count={awaitingAssignment.length} className="mb-11">
                      <AwaitingFilter
                        value={awaitingFilter}
                        onChange={setAwaitingFilter}
                        counts={{ all: awaitingAssignment.length, available: awaitingAvailable.length }}
                      />
                      {awaitingShown.length === 0 && (
                        <p className="py-4 text-[15px] text-[#5d7378]">אין פניות שאישרת בהן זמינות</p>
                      )}
                      <AnimatePresence initial={false} mode="popLayout">
                        {awaitingShown.map((r) => (
                          <motion.div key={r.id} layout {...ITEM}>
                            <AnsweredRequestRow request={r} answer={r.altDate ? { answer: "alternative", date: r.altDate, time: r.altTime, note: r.note } : dbStatusToAnswer(r.status) || {}} onChange={(p) => respond(r, p)} onShowCalendar={() => setCalendarFocus(r)} />
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </CollapsibleSection>
                  </motion.div>
                )}

                {history.length > 0 && (
                  <motion.section {...SECTION} transition={{ duration: 0.6, ease: "easeOut", delay: 0.3 }}>
                    <CollapsibleSection title="היסטוריית פניות" count={history.length}>
                      {history.map((r) => (
                        <HistoryRow key={r.id} request={r} />
                      ))}
                    </CollapsibleSection>
                  </motion.section>
                )}
              </>
            )}
          </div>

        </div>
      </div>
      <CalendarOverlay focus={calendarFocus} onClose={() => setCalendarFocus(null)} />
      <DeclineReasonPrompt request={askReason} onDone={() => setAskReason(null)} />
    </div>
  );
}

export default LecturerHome;