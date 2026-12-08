import { useMemo } from "react";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { candidatesOf } from "@/lib/lecturer-candidates";
import RequestedSlot from "./RequestedSlot";
import LecturerTabs from "./LecturerTabs";
import ClientPreferenceStrip from "./ClientPreferenceStrip";
import CandidatesView from "./CandidatesView";
import RequestsView from "./RequestsView";

// מרכז התאמת המרצים והזמינות (שלבים 1–4): המועד המבוקש, ושתי תצוגות — בחירת מרצים ובקשות זמינות.
// ברירת המחדל לפי השלב (בירור — בחירת מרצים; ממתינה לתשובות ולשיבוץ — בקשות הזמינות).
// בחירה ידנית של לשונית נשמרת אצל ההורה ואינה מתאפסת ברענון נתונים. מרצה עם בקשה פעילה אינו מופיע שוב כמועמד.
export default function LecturerSection({
  opportunity, valueNames, selected, toggle, onSend, onCancelInvite, onAltDate,
  canSend, blockers, busy, waDetails, stageNum = 1, allowAlternatives, view: chosenView, onView,
}) {
  const { lecturers } = useOpportunityStore();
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
      <LecturerTabs tabs={tabs} value={view} onChange={onView} />
      <ClientPreferenceStrip
        preferred={preferred}
        live={live}
        nameOf={(id) => byId.get(id)?.name || "מרצה"}
        allowAlternatives={allowAlternatives}
      />

      {view === "candidates" ? (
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
          busy={busy}
        />
      ) : (
        <RequestsView
          live={live}
          byId={byId}
          preferred={new Set(preferred)}
          onMore={() => onView("candidates")}
          canAssign={stageNum >= 3}
          onCancelInvite={onCancelInvite}
          onAltDate={onAltDate}
          busy={busy}
          waDetails={waDetails}
        />
      )}
    </section>
  );
}