import { useMemo, useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
import DateResendBanner from "./DateResendBanner";
import ReaskBanner, { reaskRows } from "./ReaskBanner";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { candidatesOf } from "@/lib/lecturer-candidates";
import { rankLecturers, ELIGIBLE_STAGES } from "@/lib/lecturer-ranking";
import { ConfirmationSendDialog } from "@/components/admin/profile/ConfirmationSendDialog";
import CandidatesView from "./CandidatesView";
import RequestsView from "./RequestsView";
import RecordAnswerDialog from "@/components/admin/RecordAnswerDialog";

// אזור המרצים (שלבים 1–4), כרטיס אחד עם שתי תצוגות — בחירת מרצים ובקשות זמינות — וכפתור אחד שעובר ביניהן.
// המועד והמיקום מוצגים בכותרת הפנייה, שקפואה בגלילה.
// ברירת המחדל לפי השלב (בירור — בחירת מרצים; ממתינה לתשובות ולשיבוץ — בקשות הזמינות).
// בחירה ידנית של תצוגה נשמרת אצל ההורה ואינה מתאפסת ברענון נתונים. מרצה עם בקשה פעילה אינו מופיע שוב כמועמד.
// משלב 3 השיבוץ נעשה מכאן — מכרטיס המרצה שאישר זמינות, דרך חלון אישור השיבוץ הקיים (editor — השלמת פרטים מהחלון).
export default function LecturerSection({
  opportunity, valueNames, selected, toggle, onSend, onCancelInvite, onAltDate, onRecordAnswer, onClearAnswer,
  canSend, blockers, override, busy, waDetails, onResendDate, onReask, stageNum = 1, allowAlternatives, assignMissing, view: chosenView, onView, editor,
}) {
  const { lecturers, reload } = useOpportunityStore();
  const [pick, setPick] = useState(null);
  // תיעוד תשובה בשם מרצה: { lecturerId, direct, assign } — direct = שיבוץ ישיר למרצה שלא קיבל בקשה;
  // assign = שיבוץ ישיר למרצה שכבר קיבל בקשה (התשובה ״זמין״ קבועה והחלון ממשיך לשיבוץ).
  const [record, setRecord] = useState(null);
  // שיבוץ ישיר: עד האישור בחלון השיבוץ לא נשמר כלום — הפרטים מחכים כאן ונשלחים יחד עם השיבוץ.
  const [direct, setDirect] = useState(null);
  const saveRecord = async ({ outcome, channel, assign, date, time, declineReason, declineNote }) => {
    if (record.direct || record.assign) {
      setDirect({ channel, ...(date && time ? { date, time } : {}) });
      setPick(record.lecturerId);
      return true;
    }
    const ok = await onRecordAnswer?.({ lecturerId: record.lecturerId, outcome, channel, date, time, declineReason, declineNote });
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
    () => candidatesOf({ lecturers, preferred, liveIds, values: valueNames || [] }),
    [lecturers, preferred, liveIds, valuesKey] // eslint-disable-line react-hooks/exhaustive-deps
  );
  // אותו דירוג ואותה קבוצת ייחוס כמו במועמדים — לסיכום ההתאמה של מי שכבר קיבל בקשה.
  const ranks = useMemo(() => {
    const eligible = lecturers.filter((l) => ELIGIBLE_STAGES.includes(l.stageKey));
    const list = live.map((r) => byId.get(r.lecturerId)).filter(Boolean);
    return new Map(rankLecturers(list, valueNames || [], eligible).map((r) => [r.lecturer.id, r]));
  }, [lecturers, live, byId, valuesKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const sent = live.length > 0;
  const view = chosenView || (stageNum >= 3 && sent ? "requests" : "candidates");
  const picking = view === "candidates";
  const nameOf = (id) => byId.get(id)?.name || (lecturers.length > 0 && !byId.has(id) ? "מרצה שנמחק מהמערכת" : "מרצה");
  // המרצה שהלקוח ביקש ועוד לא קיבל בקשה — שלא יישכח אחרי ששלחו לאחרים.
  const unsent = preferred.filter((id) => byId.has(id) && !liveIds.has(id));
  const title = !picking ? "המרצים" : sent ? "מרצים נוספים" : stageNum === 1 ? "מרצים מתאימים" : "בחירת מרצים";

  return (
    <section id="lecturers" aria-labelledby="lecturers-heading" className="lec-area rounded-2xl border border-border/70 bg-card shadow-[0_2px_10px_rgba(16,24,58,0.04)]">
      <div className="space-y-3 p-3.5">
      <div className="flex min-h-8 flex-wrap items-center gap-2.5">
        <h2 id="lecturers-heading" className="text-[17px] font-bold text-board-match">{title}</h2>
        <span className="text-[13px] text-muted-foreground">{picking ? "עד 3 מומלצים" : live.length === 1 ? "בקשה אחת" : `${live.length} בקשות`}</span>
        {sent && (
          <button type="button" onClick={() => onView(picking ? "requests" : "candidates")} className="btn-ghost ms-auto h-8 px-3 text-[13px]">
            {picking ? <><ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /> חזרה לבקשות ({live.length})</> : <><Plus className="h-3.5 w-3.5" aria-hidden="true" /> מרצים נוספים</>}
          </button>
        )}
      </div>
      {onResendDate && (
        <DateResendBanner live={live} date={opportunity?.date} time={opportunity?.time} dirty={!!editor?.scheduleDirty} busy={busy} onResend={onResendDate} />
      )}
      {onReask && (
        <ReaskBanner rows={reaskRows(opportunity?.invited, opportunity?.lecturer)} nameOf={nameOf} busy={busy} onReask={onReask} />
      )}
      {!picking && (unsent.length > 0 || (allowAlternatives === false && preferred.length > 0)) && (
        <p className="text-[13px] font-semibold text-[#8a5a12]">
          ★ הלקוח ביקש את {(unsent.length ? unsent : preferred).map(nameOf).join(", ")}
          {allowAlternatives === false && " בלבד"}
          {unsent.length > 0 && " · עוד לא נשלחה בקשה"}
        </p>
      )}

      {picking ? (
        <CandidatesView
          featured={featured}
          pool={pool}
          selected={selected}
          toggle={toggle}
          byId={byId}
          liveIds={liveIds}
          more={sent}
          stageNum={stageNum}
          valueNames={valueNames}
          onlyPreferred={allowAlternatives === false}
          onSend={onSend}
          canSend={canSend}
          blockers={blockers}
          override={override}
          busy={busy}
          onDirect={onRecordAnswer ? (lecturerId) => setRecord({ lecturerId, direct: true }) : undefined}
        />
      ) : (
        <RequestsView
          live={live}
          byId={byId}
          preferred={new Set(preferred)}
          opportunity={opportunity}
          onAssign={stageNum >= 3 ? setPick : undefined}
          assignMissing={assignMissing}
          ranks={ranks}
          onCancelInvite={onCancelInvite}
          onAltDate={onAltDate}
          onRecord={onRecordAnswer ? (lecturerId, opts) => setRecord({ lecturerId, direct: false, assign: !!opts?.assign }) : undefined}
          onClearAnswer={onClearAnswer}
          busy={busy}
          waDetails={waDetails}
        />
      )}
      </div>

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
        onConfirm={() => reload()}
      />
    </section>
  );
}