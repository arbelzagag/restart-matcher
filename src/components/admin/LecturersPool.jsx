// מאגר מרצים — לשוניות סטטוס, חיפוש, סינון ומיון, וטבלת שורות.
import { useEffect, useMemo, useState } from "react";
import { Search, UserPlus } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Pagination } from "@/components/Pagination";
import { Rows, RowsSkeleton } from "@/components/Rows";
import LecturerPoolRow, { POOL_COLS, POOL_HEAD } from "@/components/admin/LecturerPoolRow";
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
import { useChangedLecturers } from "@/lib/lecturer-changes-pending";

export function LecturersPool() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState("rank");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(16);
  const [addOpen, setAddOpen] = useState(false);
  const lecturers = useLecturersPool();
  const { reload, loading } = useOpportunityStore();
  const changedLecturers = useChangedLecturers();

  // מפת אימיילים → מזהה מרצה, למניעת כפילות בטרם שמירה.
  const existingEmails = useMemo(
    () =>
      lecturers
        .filter((l) => l.email)
        .map((l) => ({ email: l.email.trim().toLowerCase(), id: l.id })),
    [lecturers]
  );

  const filterDefs = useMemo(() => poolFilterDefs(lecturers), [lecturers]);

  // חיפוש חופשי → סטטוס → קבוצות הפאנל → מיון.
  const searched = useMemo(() => {
    const q = query.trim();
    return lecturers
      .map((l) => ({ l }))
      .filter(({ l }) => !q || textMatch(l.name, q) || textMatch(l.email, q) || l.topics.some((t) => textMatch(t, q)));
  }, [query, lecturers]);

  const stageCounts = useMemo(() => {
    const out = { all: searched.length };
    searched.forEach(({ l }) => { out[l.stageKey] = (out[l.stageKey] || 0) + 1; });
    return out;
  }, [searched]);

  const staged = useMemo(() => searched.filter(({ l }) => !filters.stage || l.stageKey === filters.stage), [searched, filters.stage]);

  // מרצים שעדכנו פרטים בפרופיל ועוד לא נצפו — בראש הרשימה, ובתוך כל קבוצה לפי המיון שנבחר.
  const filtered = useMemo(() => {
    const sorted = sortPool(staged.filter(({ l }) => matchesGroups(l, filterDefs, filters)), sort);
    if (!changedLecturers.size) return sorted;
    return [...sorted.filter(({ l }) => changedLecturers.has(l.id)), ...sorted.filter(({ l }) => !changedLecturers.has(l.id))];
  }, [staged, filterDefs, filters, sort, changedLecturers]);

  // איפוס לעמוד 1 כשהחיפוש/המסננים/המיון משתנים
  useEffect(() => setPage(1), [query, filters, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <PageShell
      title="מאגר מרצים"
      count={loading ? null : lecturers.length}
      actions={
        <>
          <MondaySyncButton />
          <button type="button" onClick={() => setAddOpen(true)} className="btn-primary">
            <UserPlus className="h-4 w-4" aria-hidden="true" /> הוספת מרצה
          </button>
        </>
      }
    >
      <AddLecturerDialog open={addOpen} onOpenChange={setAddOpen} existingEmails={existingEmails} onCreated={async () => { await reload(); }} />

      <PoolStatusTabs value={filters.stage} onChange={(stage) => setFilters({ ...filters, stage })} counts={loading ? null : stageCounts} />
      <div className="mb-4 mt-3 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-auto">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="חיפוש מרצה"
            placeholder="חיפוש לפי שם או נושא…"
            className="h-10 w-full rounded-lg border border-border bg-card pe-3 ps-9 text-[14px] outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 sm:w-[280px]"
          />
        </div>
        <div className="flex w-full items-center gap-2 sm:ms-auto sm:w-auto">
          <div className="flex-1 sm:flex-none"><PoolSort value={sort} onChange={setSort} /></div>
          <PoolFilters count={activeGroupCount(filterDefs, filters)} onOpen={() => setSheetOpen(true)} />
        </div>
      </div>
      <div className="mb-4 empty:hidden"><ActiveFilterChips defs={filterDefs} filters={filters} onChange={setFilters} /></div>
      <PoolFilterSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        defs={filterDefs}
        filters={filters}
        onChange={setFilters}
        base={staged.map(({ l }) => l)}
        resultCount={filtered.length}
      />

      {loading ? (
        <RowsSkeleton rows={8} size="lg" avatar tail={3} />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-[15px] text-muted-foreground">
          {lecturers.length === 0 ? "עדיין אין מרצים במאגר" : "לא נמצאו מרצים שמתאימים לחיפוש"}
        </div>
      ) : (
        <Rows label="מאגר מרצים" cols={POOL_COLS} head={POOL_HEAD}>
          {paged.map(({ l }) => <LecturerPoolRow key={l.id} lecturer={l} hasChanges={changedLecturers.has(l.id)} />)}
        </Rows>
      )}

      <Pagination
        page={safePage}
        pageCount={pageCount}
        pageSize={pageSize}
        total={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={(n) => { setPageSize(n); setPage(1); }}
      />
    </PageShell>
  );
}

export default LecturersPool;
