// מאגר מרצים — עיצוב "טורקיז אלגנטי": hero, חיפוש, מסנני נושא, כרטיסים אופקיים וניווט עמודים.
import { useEffect, useMemo, useState } from "react";
import { Search, UserPlus } from "lucide-react";
import { LecturerPoolCard } from "@/components/admin/LecturerPoolCard";
import { AddLecturerDialog } from "@/components/admin/AddLecturerDialog";
import MondaySyncButton from "@/components/admin/MondaySyncButton";
import PoolFilters from "@/components/admin/PoolFilters";
import PoolStatusTabs from "@/components/admin/PoolStatusTabs";
import PoolSort from "@/components/admin/PoolSort";
import PoolFilterSheet from "@/components/admin/PoolFilterSheet";
import ActiveFilterChips from "@/components/admin/ActiveFilterChips";
import { EMPTY_FILTERS, poolFilterDefs, matchesGroups, sortPool, activeGroupCount } from "@/lib/lecturer-pool-filters";
import { useLecturersPool } from "@/lib/lecturers-pool";
import { textMatch } from "@/lib/text-match";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { usePendingLecturerRequests } from "@/lib/lecturer-requests-pending";

const HERO_IMG = "https://media.base44.com/images/public/6b087298172b0231dc9c3b19/cdc91d7380e1aa97a7f8daeef4d1df98_generated_4ac5a4b3.jpg";
const PAGE_SIZES = [9, 16, 24];

export function LecturersPool() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState("rank");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(16);
  const [addOpen, setAddOpen] = useState(false);
  const lecturers = useLecturersPool();
  const { reload } = useOpportunityStore();
  const pendingRequests = usePendingLecturerRequests();

  // מפת אימיילים → מזהה מרצה, למניעת כפילות בטרם שמירה.
  const existingEmails = useMemo(
    () =>
      lecturers
        .filter((l) => l.email)
        .map((l) => ({ email: l.email.trim().toLowerCase(), id: l.id })),
    [lecturers]
  );

  const filterDefs = useMemo(() => poolFilterDefs(lecturers), [lecturers]);

  // חיפוש חופשי → סטטוס → קבוצות הפאנל → מיון. הדירוג נשמר לפי מקום המרצה במאגר המלא.
  const searched = useMemo(() => {
    const q = query.trim();
    return lecturers
      .map((l, i) => ({ l, rank: i + 1 }))
      .filter(({ l }) => !q || textMatch(l.name, q) || textMatch(l.email, q) || l.topics.some((t) => textMatch(t, q)));
  }, [query, lecturers]);

  const stageCounts = useMemo(() => {
    const out = { all: searched.length };
    searched.forEach(({ l }) => { out[l.stageKey] = (out[l.stageKey] || 0) + 1; });
    return out;
  }, [searched]);

  const staged = useMemo(() => searched.filter(({ l }) => !filters.stage || l.stageKey === filters.stage), [searched, filters.stage]);

  // מרצים עם הצעת שינוי שממתינה לאישור — בראש הרשימה, ובתוך כל קבוצה לפי המיון שנבחר.
  const filtered = useMemo(() => {
    const sorted = sortPool(staged.filter(({ l }) => matchesGroups(l, filterDefs, filters)), sort);
    if (!pendingRequests.size) return sorted;
    return [...sorted.filter(({ l }) => pendingRequests.has(l.id)), ...sorted.filter(({ l }) => !pendingRequests.has(l.id))];
  }, [staged, filterDefs, filters, sort, pendingRequests]);

  // איפוס לעמוד 1 כשהחיפוש/המסננים/המיון משתנים
  useEffect(() => setPage(1), [query, filters, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const pages = buildPages(safePage, pageCount);

  return (
    <div className="relative min-h-screen" style={{ background: "#F3F6F6" }}>
      {/* Hero — קצר */}
      <div className="relative h-[36px] w-full overflow-hidden sm:h-[64px]">
        <img src={HERO_IMG} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg,rgba(243,246,246,.7),#F3F6F6)" }} />
      </div>
      <div className="relative mx-auto max-w-[1100px] px-4 pb-10 pt-2 sm:px-8 sm:pb-16">
        {/* כותרת + פעולה */}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:items-end sm:gap-4">
          <div>
            <h1
              className="text-[30px] font-semibold leading-tight sm:text-[40px]"
              style={{ color: "#00707A", animation: "lpRise .7s cubic-bezier(.2,.8,.2,1) both" }}
            >
              מאגר מרצים
            </h1>
          </div>
          <div
            className="flex flex-wrap items-center gap-2"
            style={{ animation: "lpRise .7s .1s cubic-bezier(.2,.8,.2,1) both" }}
          >
            <MondaySyncButton />
            <button onClick={() => setAddOpen(true)} className="btn-primary">
              <UserPlus className="h-4 w-4" />
              הוספת מרצה
            </button>
          </div>
        </div>
        <AddLecturerDialog
          open={addOpen}
          onOpenChange={setAddOpen}
          existingEmails={existingEmails}
          onCreated={async () => { await reload(); }}
        />

        {/* חיפוש + מסננים */}
        <div
          className="mt-5 flex flex-wrap items-center gap-3 sm:mt-[30px] sm:gap-3.5"
          style={{ animation: "lpRise .7s .2s cubic-bezier(.2,.8,.2,1) both" }}
        >
          <div className="relative w-full sm:w-auto">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: "#4b6468" }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חיפוש לפי שם או נושא…"
              className="lp-search w-full sm:w-[280px] rounded-[10px] bg-card py-[11px] pr-[38px] pl-3 text-[15px] outline-none transition-colors"
              style={{ border: "1px solid #cddcde", color: "#1f3a3e", boxShadow: "0 2px 8px rgba(0,112,122,.07)" }}
            />
          </div>
          <div className="w-full sm:w-auto">
            <PoolStatusTabs value={filters.stage} onChange={(stage) => setFilters({ ...filters, stage })} counts={stageCounts} />
          </div>
          <div className="flex w-full items-center gap-2 sm:mr-auto sm:w-auto">
            <div className="flex-1 sm:flex-none">
              <PoolSort value={sort} onChange={setSort} />
            </div>
            <PoolFilters count={activeGroupCount(filterDefs, filters)} onOpen={() => setSheetOpen(true)} />
          </div>
        </div>
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <ActiveFilterChips defs={filterDefs} filters={filters} onChange={setFilters} />
          <span className="mr-auto text-[14px]" style={{ color: "#4b6468" }}>{filtered.length} מרצים</span>
        </div>
        <PoolFilterSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          defs={filterDefs}
          filters={filters}
          onChange={setFilters}
          base={staged.map(({ l }) => l)}
          resultCount={filtered.length}
        />

        {/* רשימת כרטיסים */}
        {filtered.length === 0 ? (
          <div
            className="mt-7 rounded-2xl bg-card p-10 text-center text-[15px]"
            style={{ border: "1px dashed #cddcde", color: "#4b6468" }}
          >
            {lecturers.length === 0 ? "עדיין אין מרצים במאגר" : "לא נמצאו מרצים שמתאימים לחיפוש"}
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-3 sm:mt-7 sm:gap-4">
            {paged.map(({ l, rank }, i) => (
              <LecturerPoolCard key={l.id} lecturer={l} rank={rank} index={i} pendingRequest={pendingRequests.has(l.id)} />
            ))}
          </div>
        )}

        {/* ניווט עמודים */}
        {filtered.length > 0 && (
          <div
            className="mt-[34px] flex flex-wrap items-center justify-center gap-3.5 sm:justify-between"
            style={{ animation: "lpRise .7s .9s cubic-bezier(.2,.8,.2,1) both" }}
          >
            <div className="hidden items-center gap-2 text-[14px] sm:flex" style={{ color: "#4b6468" }}>
              <span>תוצאות בעמוד:</span>
              {PAGE_SIZES.map((s) => (
                <button
                  key={s}
                  onClick={() => { setPageSize(s); setPage(1); }}
                  className={`lp-pgbtn rounded-lg px-[11px] py-[5px] text-[14px] font-semibold transition-colors ${pageSize === s ? "on" : ""}`}
                >
                  {s}
                </button>
              ))}
              <span className="mr-2">{filtered.length} סה״כ</span>
            </div>

            <div className="flex items-center gap-1.5">
              <NavBtn disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} label="הקודם">
                <ChevronRight />
              </NavBtn>
              {pages.map((p, i) =>
                p === "…" ? (
                  <span key={`e${i}`} className="px-1.5 text-[14px]" style={{ color: "#4b6468" }}>…</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`lp-pgbtn inline-flex h-9 min-w-[36px] items-center justify-center rounded-[9px] px-2 text-[14px] font-semibold transition-colors ${p === safePage ? "on" : ""}`}
                  >
                    {p}
                  </button>
                )
              )}
              <NavBtn disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)} label="הבא">
                <ChevronLeft />
              </NavBtn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


function NavBtn({ disabled, onClick, label, children }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="lp-pgbtn inline-flex h-9 w-9 items-center justify-center rounded-[9px] transition-colors"
    >
      {children}
    </button>
  );
}

function ChevronRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

function ChevronLeft() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

// בונה רצף עמודים עם אליפסיס למספרים גדולים.
function buildPages(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) out.push("…");
  for (let p = start; p <= end; p++) out.push(p);
  if (end < total - 1) out.push("…");
  out.push(total);
  return out;
}

export default LecturersPool;