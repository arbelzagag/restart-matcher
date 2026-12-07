import { useMemo, useState } from "react";
import { ChevronDown, Search, Star, Users } from "lucide-react";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { textMatch } from "@/lib/text-match";
import { rankLecturers, ELIGIBLE_STAGES, MAX_CANDIDATES } from "@/lib/lecturer-ranking";
import { cn } from "@/lib/utils";
import LecturerPickRow from "./LecturerPickRow";
import LecturerResponses from "./LecturerResponses";
import LecturerSendBar from "./LecturerSendBar";
import LecturerCounters from "./LecturerCounters";
import PreferredLecturers from "./PreferredLecturers";

const matches = (l, t) => !t || textMatch(l.name, t) || (l.topics || []).some((x) => textMatch(x, t));

// אזור המרצים: שתי תצוגות — מועמדים לפנייה ובקשות זמינות.
// מרצה שנשלחה לו בקשה אינו מופיע שוב כמועמד.
export default function LecturerSection({
  opportunity, valueNames, selected, toggle, onSend, onCancelInvite, onAltDate, onNudge,
  canSend, blockers, busy, nudgeBusyId, waDetails, stageNum = 1, allowAlternatives,
}) {
  const { lecturers } = useOpportunityStore();
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState("all");
  // שלב 3–4: ההתאמה והזמינות הן העבודה המרכזית. לפני כן — מי כבר נשלח, אם יש בקשות.
  const [view, setView] = useState(() => {
    const active = (opportunity?.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled");
    return stageNum >= 3 || !active.length ? "candidates" : "requests";
  });

  const byId = useMemo(() => new Map(lecturers.map((l) => [l.id, l])), [lecturers]);
  const preferred = useMemo(() => opportunity?.preferred || [], [opportunity]);
  const nameOf = (id) => byId.get(id)?.name || "מרצה";
  // בקשות פעילות בלבד — טיוטה או בקשה שבוטלה אינן תשובה.
  const live = useMemo(
    () => (opportunity?.invited || []).filter((r) => r.sendStatus !== "draft" && r.status !== "cancelled"),
    [opportunity]
  );
  const responded = useMemo(() => new Set(live.map((r) => r.lecturerId)), [live]);

  const valuesKey = (valueNames || []).join("|");
  const { featured, pool } = useMemo(() => {
    const values = valueNames || [];
    const eligible = lecturers.filter((l) => ELIGIBLE_STAGES.includes(l.stageKey));
    const rank = (list) => rankLecturers(list, values, eligible);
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
    const taken = new Set([...source.keys(), ...responded]);
    const rest = rank(eligible.filter((l) => !taken.has(l.id))).map((r) => ({ ...r, position: null, source: null }));
    return { featured: items, pool: rest };
  }, [byId, lecturers, live, responded, preferred, valuesKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const requestRows = useMemo(
    () =>
      live
        .filter((r) => filter === "all" || (filter === "alt" ? !!r.altDate : r.status === filter))
        .filter((r) => byId.get(r.lecturerId))
        .map((r) => ({ invite: r, lecturer: byId.get(r.lecturerId) })),
    [live, filter, byId]
  );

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

  const tabs = [
    { key: "candidates", label: "בחירת מרצים", count: featured.length },
    { key: "requests", label: "תשובות מרצים", count: live.length },
  ];

  return (
    <section id="lecturers" className="scroll-mt-6 space-y-2.5 rounded-xl border border-board-match/25 bg-card p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-board-match/15 bg-board-match-soft/70 px-3 py-2">
        <h2 className="flex items-center gap-1.5 text-[18px] font-bold tracking-tight text-board-match">
          <Users className="h-4 w-4" strokeWidth={2.1} /> התאמת מרצים וזמינות
        </h2>
        <div
          className="inline-flex rounded-lg bg-card/70 p-0.5 ring-1 ring-inset ring-board-match/20"
          role="tablist"
          aria-label="תצוגת מרצים"
        >
          {tabs.map((tab) => {
            const on = view === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setView(tab.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-bold transition-colors",
                  on ? "bg-card text-board-match shadow-sm" : "text-board-match/70 hover:text-board-match"
                )}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span className={cn("tabular-nums text-[11px] font-bold", on ? "text-board-match" : "text-board-match/60")}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {(preferred.length > 0 || allowAlternatives === false) && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-board-sales/20 bg-board-sales-soft/70 px-2.5 py-1.5">
          <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-bold text-board-sales">
            <Star className="h-3 w-3" aria-hidden="true" /> העדפת הלקוח
          </span>
          {preferred.length > 0 ? (
            <PreferredLecturers preferred={preferred} invited={live} nameOf={nameOf} />
          ) : (
            <span className="text-[12px] text-muted-foreground">לא צוינו מרצים מועדפים</span>
          )}
          {allowAlternatives === false && (
            <span className="text-[11.5px] font-semibold text-board-sales/80">· הלקוח ביקש מרצה זה בלבד</span>
          )}
        </div>
      )}

      {view === "candidates" ? (
        <>
          <div className="space-y-1.5">
            {shownFeatured.map(row)}
            {!shownFeatured.length && (
              <p className="py-1.5 text-[13px] text-muted-foreground">
                {t ? "אין התאמה בין המועמדים המובילים" : "כל המועמדים הרלוונטיים כבר קיבלו בקשת זמינות"}
              </p>
            )}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="חיפוש מרצה לפי שם או נושא בכל המאגר"
              className="w-full border-0 border-b border-border bg-transparent py-2 pr-7 text-[14px] placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus-visible:outline-none"
            />
          </div>

          {!t && pool.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="flex items-center gap-1.5 text-[13px] font-semibold text-primary transition-opacity hover:opacity-75"
            >
              <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${showAll ? "rotate-180" : ""}`} />
              {showAll ? "הסתרת שאר המאגר" : `שאר המאגר (${pool.length})`}
            </button>
          )}

          {poolOpen && (
            <div className="max-h-[340px] space-y-1.5 overflow-y-auto overscroll-contain rounded-xl bg-muted/30 p-2">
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
        </>
      ) : (
        <>
          <LecturerCounters invited={live} filter={filter} onFilter={setFilter} />
          {requestRows.length ? (
            <LecturerResponses
              rows={requestRows}
              preferred={new Set(preferred)}
              onCancelInvite={onCancelInvite}
              onAltDate={onAltDate}
              onNudge={onNudge}
              busy={busy}
              nudgeBusyId={nudgeBusyId}
              waDetails={waDetails}
            />
          ) : (
            <p className="py-2 text-[13px] text-muted-foreground">
              {live.length ? "אין בקשות במצב שנבחר" : "עוד לא נשלחו בקשות זמינות"}
            </p>
          )}
        </>
      )}
    </section>
  );
}