import { useMemo, useState } from "react";
import { Search, ChevronDown } from "lucide-react";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { textMatch } from "@/lib/text-match";
import { rankLecturers, ELIGIBLE_STAGES, MAX_CANDIDATES } from "@/lib/lecturer-ranking";
import LecturerPickRow from "./LecturerPickRow";
import LecturerResponses from "./LecturerResponses";
import LecturerSendBar from "./LecturerSendBar";
import LecturerCounters from "./LecturerCounters";
import MatchExplainer from "./MatchExplainer";

const matches = (l, t) => !t || textMatch(l.name, t) || (l.topics || []).some((x) => textMatch(x, t));

// אזור המרצים: מועמדים לפנייה, התשובות שהתקבלו, ושאר המאגר.
// מרצה ששלחו לו בקשה אינו מופיע שוב כמועמד — כל מרצה במקום אחד בלבד.
export default function LecturerSection({ opportunity, valueNames, selected, toggle, onSend, onCancelInvite, onAltDate, canSend, blockers, busy, waDetails }) {
  const { lecturers } = useOpportunityStore();
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);
  const byId = useMemo(() => new Map(lecturers.map((l) => [l.id, l])), [lecturers]);
  const preferred = useMemo(() => opportunity?.preferred || [], [opportunity]);
  // בקשות פעילות בלבד — טיוטה או בקשה שבוטלה אינן תשובה.
  const live = useMemo(
    () => (opportunity?.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled"),
    [opportunity]
  );
  const responded = useMemo(() => new Set(live.map((r) => r.lecturerId)), [live]);

  // הערכים הנוכחיים בטופס — שינוי ערכי הלקוח מעדכן מיד את ההמלצות.
  const valuesKey = (valueNames || []).join("|");
  const { featured, responses, pool } = useMemo(() => {
    const values = valueNames || [];
    const eligible = lecturers.filter((l) => ELIGIBLE_STAGES.includes(l.stageKey));
    const rank = (list) => rankLecturers(list, values, eligible);
    // מועמדים לפנייה: מבוקשי הלקוח קודם (עד 3), והשלמה בהמלצות המערכת עד 3.
    const source = new Map();
    preferred.forEach((id) => byId.get(id) && !responded.has(id) && source.size < MAX_CANDIDATES && source.set(id, "customer"));
    const missing = MAX_CANDIDATES - source.size;
    if (missing > 0) {
      rank(eligible)
        .filter((r) => !responded.has(r.lecturer.id) && !source.has(r.lecturer.id))
        .slice(0, missing)
        .forEach((r) => source.set(r.lecturer.id, "system"));
    }
    const items = rank([...source.keys()].map((id) => byId.get(id)))
      .map((r) => ({ ...r, source: source.get(r.lecturer.id) }))
      .sort((a, b) => (a.source === "customer" ? 0 : 1) - (b.source === "customer" ? 0 : 1));
    // תשובות פתוחות: ממתינים ולא זמינים. מי שאישר זמינות מוצג באזור השיבוץ.
    const responses = live
      .filter((r) => r.status !== "approved" && byId.get(r.lecturerId))
      .map((r) => ({ invite: r, lecturer: byId.get(r.lecturerId) }));
    const taken = new Set([...source.keys(), ...responded]);
    const rest = rank(eligible.filter((l) => !taken.has(l.id))).map((r) => ({ ...r, position: null, source: null }));
    return { featured: items, responses, pool: rest };
  }, [byId, lecturers, live, responded, preferred, valuesKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const t = q.trim();
  const shownFeatured = featured.filter((r) => matches(r.lecturer, t));
  const shownPool = pool.filter((r) => matches(r.lecturer, t));
  const poolOpen = showAll || !!t;
  const chosen = selected.map((id) => byId.get(id)).filter(Boolean);
  const row = (r) => (
    <LecturerPickRow
      key={r.lecturer.id}
      lecturer={r.lecturer}
      rank={r}
      source={r.source}
      selected={selected.includes(r.lecturer.id)}
      onToggle={() => toggle(r.lecturer.id)}
    />
  );

  return (
    <section id="lecturers" className="scroll-mt-6 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold text-foreground">מרצים</h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">מועמדים לפנייה, התשובות שהתקבלו ושאר המאגר</p>
        </div>
        <LecturerCounters invited={live} />
      </div>

      <LecturerResponses
        rows={responses}
        preferred={new Set(preferred)}
        onCancelInvite={onCancelInvite}
        onAltDate={onAltDate}
        busy={busy}
        waDetails={waDetails}
      />

      <div className="space-y-2">
        <h3 className="text-[13px] font-bold text-muted-foreground">מועמדים לפנייה</h3>
        <MatchExplainer />
        <div className="space-y-1.5">
          {shownFeatured.map(row)}
          {!shownFeatured.length && (
            <p className="py-2 text-[13px] text-muted-foreground">
              {t ? "אין התאמה בין המועמדים המובילים" : "כל המועמדים הרלוונטיים כבר קיבלו בקשת זמינות"}
            </p>
          )}
        </div>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="חיפוש מרצה לפי שם או נושא בכל המאגר"
          className="w-full border-0 border-b border-border bg-transparent py-2.5 pr-7 text-[14px] placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus-visible:outline-none"
        />
      </div>

      {!t && pool.length > 0 && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="flex items-center gap-1.5 text-[14px] font-semibold text-primary transition-opacity hover:opacity-75"
        >
          <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${showAll ? "rotate-180" : ""}`} />
          {showAll ? "הסתרת שאר המאגר" : `שאר המאגר (${pool.length})`}
        </button>
      )}

      {poolOpen && (
        <div className="max-h-[360px] space-y-1.5 overflow-y-auto overscroll-contain rounded-xl bg-muted/30 p-2">
          {shownPool.map(row)}
          {!shownPool.length && <p className="px-2 py-4 text-[13px] text-muted-foreground">לא נמצאו מרצים מתאימים</p>}
        </div>
      )}

      <LecturerSendBar
        chosen={chosen}
        sentIds={new Set(live.map((r) => r.lecturerId))}
        onRemove={toggle}
        onSend={onSend}
        canSend={canSend}
        blockers={blockers}
        busy={busy}
      />
    </section>
  );
}