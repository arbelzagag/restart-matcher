import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { PageShell } from "@/components/PageShell";
import { RowsSkeleton } from "@/components/Rows";
import { formatDate } from "@/lib/lecturer-format";
import { invitationErrorText } from "@/lib/invitation-errors";
import { AvailabilityRequestCard } from "@/components/lecturer/AvailabilityRequestCard";
import { AnsweredRequestRow } from "@/components/lecturer/AnsweredRequestRow";
import RequestsSummary from "@/components/lecturer/RequestsSummary";
import CollapsibleSection from "@/components/lecturer/CollapsibleSection";
import AwaitingFilter from "@/components/lecturer/AwaitingFilter";
import HistoryRow from "@/components/lecturer/HistoryRow";
import CalendarOverlay from "@/components/lecturer/calendar/CalendarOverlay";
import FocusedRequest from "@/components/lecturer/FocusedRequest";
import ClosureNotices from "@/components/lecturer/ClosureNotices";
import { base44 } from "@/api/base44Client";
import { listMyNotifications, dismissMyNotification } from "@/lib/server-fns";
import {
  loadMyInvitations,
  updateInvitationResponse,
  subscribeMyInvitations,
  dbStatusToAnswer,
} from "@/lib/invitationService";

// כרטיס שנענה יוצא מהרשימה; אין אנימציית כניסה.
const ITEM = {
  exit: { opacity: 0, scale: 0.98 },
  transition: { duration: 0.2, ease: "easeOut" },
};
const scrollTo = (id) => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }));

export function LecturerHome({ focusId }) {
  const [dbInvitations, setDbInvitations] = useState([]);
  const [dbLoaded, setDbLoaded] = useState(false);
  const [responding, setResponding] = useState(false);
  const [awaitingFilter, setAwaitingFilter] = useState("all");
  const [calendarFocus, setCalendarFocus] = useState(null);
  const [awaitingOpen, setAwaitingOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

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
      else if (payload.answer === "unavailable") toast.info("תודה על העדכון 🙏");
      else toast.success("המועדים שהצעת נשלחו לניר — תודה!");
      return;
    }
    if (payload.answer === "available") toast.success("תודה! עדכנת שהמועד מתאים לך — ניר יחזור אליך לאישור");
    else if (payload.answer === "unavailable") toast.info("נשמח לשתף אותך בהזדמנויות הבאות 🙏");
    else toast.success("הצעת המועד נשלחה לניר — תודה!");
  };

  const focusedPending = focused?.status === "pending" && !focused.outcome && !focused.locked;
  const openPending = pending.filter((r) => !r.openDate).length > 0;
  const awaitingNames = awaitingAssignment.slice(0, 2).map((r) => [r.org, r.date && formatDate(r.date)].filter(Boolean).join(", ")).filter(Boolean).join(" · ");

  return (
    <PageShell title="פניות אליי">
      {!dbLoaded ? (
        <RowsSkeleton rows={4} size="lg" head={false} tail={2} />
      ) : (
        <>
          <RequestsSummary
            pending={pending.length + (focusedPending ? 1 : 0)}
            awaiting={awaitingAssignment.length}
            onPending={() => scrollTo(focusedPending ? "request-focused" : "requests-pending")}
            onAwaiting={() => { setAwaitingOpen(true); scrollTo("requests-awaiting"); }}
          />
          <ClosureNotices notices={notices} onDismiss={dismissNotice} />
          {focused !== undefined && (
            <div id="request-focused" className="mb-6 scroll-mt-20">
              <FocusedRequest request={focused} onRespond={(p) => respond(focused, p)} onShowCalendar={() => setCalendarFocus(focused)} />
            </div>
          )}

          {pending.length > 0 ? (
            <section id="requests-pending" aria-label="ממתינות לזמינות" className="scroll-mt-20">
              {openPending && <p className="mb-3 text-[13.5px] text-muted-foreground">אישור זמינות אינו שיבוץ סופי. ניר יעדכן אותך אם נבחרת להרצאה.</p>}
              <AnimatePresence initial={false} mode="popLayout">
                {pending.map((r) => (
                  <motion.div key={r.id} layout {...ITEM}>
                    <AvailabilityRequestCard request={r} onRespond={(p) => respond(r, p)} onShowCalendar={() => setCalendarFocus(r)} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </section>
          ) : !focused && (
            <div className="rounded-xl border border-border bg-card px-6 py-10 text-center">
              <p className="text-[16px] font-semibold text-foreground">אין פניות חדשות כרגע</p>
              <p className="mt-1 text-[14px] text-muted-foreground">נעדכן אותך כשתגיע פנייה חדשה</p>
            </div>
          )}

          {awaitingAssignment.length > 0 && (
            <CollapsibleSection id="requests-awaiting" title="ממתינות לשיבוץ" count={awaitingAssignment.length} summary={awaitingNames} open={awaitingOpen} onToggle={() => setAwaitingOpen((v) => !v)}>
              <AwaitingFilter value={awaitingFilter} onChange={setAwaitingFilter} counts={{ all: awaitingAssignment.length, available: awaitingAvailable.length }} />
              {awaitingShown.length === 0 && <p className="py-4 text-[15px] text-muted-foreground">אין פניות שאישרת בהן זמינות</p>}
              {awaitingShown.map((r) => (
                <AnsweredRequestRow key={r.id} request={r} answer={r.altDate ? { answer: "alternative", date: r.altDate, time: r.altTime, note: r.note } : dbStatusToAnswer(r.status) || {}} onChange={(p) => respond(r, p)} onShowCalendar={() => setCalendarFocus(r)} />
              ))}
            </CollapsibleSection>
          )}

          {history.length > 0 && (
            <CollapsibleSection title="היסטוריית פניות" count={history.length} open={historyOpen} onToggle={() => setHistoryOpen((v) => !v)}>
              {history.map((r) => <HistoryRow key={r.id} request={r} />)}
            </CollapsibleSection>
          )}
        </>
      )}
      <CalendarOverlay focus={calendarFocus} onClose={() => setCalendarFocus(null)} />
    </PageShell>
  );
}

export default LecturerHome;