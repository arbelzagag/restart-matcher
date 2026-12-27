import { useMemo, useState } from "react";
import DateResendBanner from "./DateResendBanner";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { candidatesOf } from "@/lib/lecturer-candidates";
import { rankLecturers, ELIGIBLE_STAGES } from "@/lib/lecturer-ranking";
import { ConfirmationSendDialog } from "@/components/admin/profile/ConfirmationSendDialog";
import RequestedSlot from "./RequestedSlot";
import LecturerTabs from "./LecturerTabs";
import ClientPreferenceStrip from "./ClientPreferenceStrip";
import CandidatesView from "./CandidatesView";
import RequestsView from "./RequestsView";
import ReadyToAssignNote from "./ReadyToAssignNote";
import CallFirstNotice from "./CallFirstNotice";
import MoreRecommended from "./MoreRecommended";
import RecordAnswerDialog from "@/components/admin/RecordAnswerDialog";

// מרכז התאמת המרצים והזמינות (שלבים 1–4): המועד המבוקש, ושתי תצוגות — בחירת מרצים ובקשות זמינות.
// ברירת המחדל לפי השלב (בירור — בחירת מרצים; ממתינה לתשובות ולשיבוץ — בקשות הזמינות).
// בחירה ידנית של לשונית נשמרת אצל ההורה ואינה מתאפסת ברענון נתונים. מרצה עם בקשה פעילה אינו מופיע שוב כמועמד.
// משלב 3 השיבוץ נעשה מכאן — מכרטיס המרצה שאישר זמינות, דרך חלון אישור השיבוץ הקיים (editor — השלמת פרטים מהחלון).
export default function LecturerSection({
  opportunity, valueNames, selected, toggle, onSend, onCancelInvite, onAltDate, onRecordAnswer, onClearAnswer,
  canSend, blockers, override, busy, waDetails, onResendDate, stageNum = 1, allowAlternatives, view: chosenView, onView, editor, onAssigned, onFixPrice, callPending,
}) {
  const { lecturers, reload } = useOpportunityStore();
  const [pick, setPick] = useState(null);
  // תיעוד תשובה בשם מרצה: { lecturerId, direct, assign } — direct = שיבוץ ישיר למרצה שלא קיבל בקשה;
  // assign = שיבוץ ישיר למרצה שכבר קיבל בקשה (התשובה ״זמין״ קבועה והחלון ממשיך לשיבוץ).
  const [record, setRecord] = useState(null);
  // שיבוץ ישיר: עד האישור בחלון השיבוץ לא נשמר כלום — הפרטים מחכים כאן ונשלחים יחד עם השיבוץ.
  const [direct, setDirect] = useState(null);
  const saveRecord = async ({ outcome, channel, assign, date, time }) => {
    if (record.direct || record.assign) {
      setDirect({ channel, ...(date && time ? { date, time } : {}) });
      setPick(record.lecturerId);
      return true;
    }
    const ok = await onRecordAnswer?.({ lecturerId: record.lecturerId, outcome, channel, date, time });
    // ״שמירה ושיבוץ״ — אחרי השמירה נפתח חלון השיבוץ הרגיל (מחיר, אישור הלקוח, הודעות).
    if (ok && assign) setPick(record.lecturerId);
    return !!ok;
  };
  const byId = useMemo(() => new Map(lecturers.map((l) => [l.id, l])), [lecturers]);
  const preferred = useMemo(() => opportunity?.preferred || [], [opportunity]);
  // בקשות פעילות בלבד — טיוטה או בקשה שבוטלה אינן בקשה פתוחה.
  const live = useMemo(
    () => (opportunity?.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled"),
    [opportunity]
  );
  const liveIds = useMemo(() => new Set(live.map((r) => r.lecturerId)), [live]);
  const valuesKey = (valueNames || []).join("|");
  const { featured, pool } = useMemo(
    () => candidatesOf({ lecturers, preferred, liveIds, values: valueNames || [], refill: stageNum === 3 }),
    [lecturers, preferred, liveIds, valuesKey, stageNum] // eslint-disable-line react-hooks/exhaustive-deps
  );
  // אותו דירוג ואותה קבוצת ייחוס כמו במועמדים — לסיכום ההתאמה של מי שכבר קיבל בקשה.
  const ranks = useMemo(() => {
    const eligible = lecturers.filter((l) => ELIGIBLE_STAGES.includes(l.stageKey));
    const list = live.map((r) => byId.get(r.lecturerId)).filter(Boolean);
    return new Map(rankLecturers(list, valueNames || [], eligible).map((r) => [r.lecturer.id, r]));
  }, [lecturers, live, byId, valuesKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const sent = live.length > 0;
  const view = chosenView || (stageNum >= 3 && sent ? "requests" : "candidates");
  const tabs = sent
    ? [
        { key: "requests", label: "בקשות זמינות", count: live.length },
        { key: "candidates", label: "בחירת מרצים נוספים", count: featured.length },
      ]
    : [
        { key: "candidates", label: "בחירת מרצים", count: featured.length },
        { key: "requests", label: "בקשות זמינות", count: 0 },
      ];

  return (
    <section id="lecturers" aria-labelledby="lecturers-heading" className="scroll-mt-6 space-y-2.5 rounded-xl border border-board-match/25 bg-card p-3.5">
      <RequestedSlot details={waDetails} />
      {onResendDate && (
        <DateResendBanner live={live} date={opportunity?.date} time={opportunity?.time} dirty={!!editor?.scheduleDirty} busy={busy} onResend={onResendDate} />
      )}
      {callPending && <CallFirstNotice />}
      {stageNum === 4 && <ReadyToAssignNote live={live} opportunity={opportunity} onFixPrice={onFixPrice} />}
      <LecturerTabs tabs={tabs} value={view} onChange={onView} />
      <ClientPreferenceStrip
        preferred={preferred}
        live={live}
        nameOf={(id) => byId.get(id)?.name || "מרצה"}
        allowAlternatives={allowAlternatives}
      />

      {view === "candidates" ? (
        <div inert={callPending || undefined} aria-disabled={callPending || undefined} className={callPending ? "pointer-events-none select-none opacity-50" : undefined}>
        <CandidatesView
          featured={featured}
          pool={pool}
          selected={selected}
          toggle={toggle}
          byId={byId}
          liveIds={liveIds}
          more={sent}
          onSend={onSend}
          canSend={canSend}
          blockers={blockers}
          override={override}
          busy={busy}
          onDirect={onRecordAnswer ? (lecturerId) => setRecord({ lecturerId, direct: true }) : undefined}
        />
        </div>
      ) : (
        <RequestsView
          live={live}
          byId={byId}
          preferred={new Set(preferred)}
          onMore={() => onView("candidates")}
          opportunity={opportunity}
          onAssign={stageNum >= 3 ? setPick : undefined}
          ranks={ranks}
          onCancelInvite={onCancelInvite}
          onAltDate={onAltDate}
          onRecord={onRecordAnswer ? (lecturerId, opts) => setRecord({ lecturerId, direct: false, assign: !!opts?.assign }) : undefined}
          onClearAnswer={onClearAnswer}
          busy={busy}
          waDetails={waDetails}
        />
      )}
      {view === "requests" && stageNum === 3 && (
        <MoreRecommended featured={featured} onPick={(id) => { if (!selected.includes(id)) toggle(id); onView("candidates"); }} onAll={() => onView("candidates")} />
      )}

      <RecordAnswerDialog
        open={!!record}
        onOpenChange={(v) => !v && setRecord(null)}
        lecturerName={record ? byId.get(record.lecturerId)?.name : ""}
        org={opportunity?.org || opportunity?.contact}
        date={opportunity?.date}
        time={opportunity?.time}
        direct={!!record?.direct}
        assignOnly={!!record?.assign}
        onSave={saveRecord}
      />

      <ConfirmationSendDialog
        opportunity={direct?.date ? { ...opportunity, date: direct.date, time: direct.time } : opportunity}
        lecturerId={pick}
        open={!!pick}
        editor={editor}
        direct={direct}
        onClose={() => { setPick(null); setDirect(null); }}
        onConfirm={(outcome) => { onAssigned?.(outcome); return reload(); }}
      />
    </section>
  );
}