import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { LecturerCard } from "@/components/LecturerCard";
import { PageShell } from "@/components/PageShell";
import { Pagination } from "@/components/Pagination";
import { TOPIC_THEMES } from "@/lib/live-data";
import { useLecturersPool } from "@/lib/lecturers-pool";

export function LecturersPool() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(16);
  const lecturers = useLecturersPool();

  const filtered = useMemo(() => {
    const q = query.trim();
    return lecturers
      .map((l, i) => ({ l, rank: i + 1 }))
      .filter(({ l }) => {
        const matchQ = !q || l.name.includes(q) || l.topics.some((t) => t.includes(q));
        const matchT = topic === "all" || l.topics.includes(topic);
        return matchQ && matchT;
      });
  }, [query, topic, lecturers]);

  // איפוס לעמוד 1 כשהחיפוש/נושא משתנים
  useEffect(() => setPage(1), [query, topic]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <PageShell title="מאגר מרצים" subtitle="מדורגים לפי כמות הרצאות שבוצעו בלבד — אחיד בכל המסכים">

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 right-3 my-auto h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש לפי שם או נושא…"
            className="rounded-[10px] border border-border bg-card py-2.5 pr-9 pl-3 text-[15px] text-foreground outline-none transition-colors focus:border-primary"
            style={{ width: 280 }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <TopicChip active={topic === "all"} onClick={() => setTopic("all")}>הכל</TopicChip>
          {TOPIC_THEMES.map((t) => (
            <TopicChip key={t} active={topic === t} onClick={() => setTopic(t)}>{t}</TopicChip>
          ))}
        </div>
        <span className="mr-auto text-[14px] text-muted-foreground">{filtered.length} מרצים</span>
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-[15px] text-muted-foreground">
          {lecturers.length === 0 ? "עדיין אין מרצים במאגר" : "לא נמצאו מרצים שמתאימים לחיפוש"}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {paged.map(({ l, rank }) => (
          <LecturerCard key={l.id} lecturer={l} rank={rank} compact to={`/lecturers/${l.id}`} />
        ))}
      </div>

      <Pagination
        page={safePage}
        pageCount={pageCount}
        pageSize={pageSize}
        total={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
      />
    </PageShell>
  );
}

function TopicChip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className="rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors"
      style={{
        background: active ? "hsl(var(--primary))" : "hsl(var(--card))",
        color: active ? "hsl(var(--primary-foreground))" : "hsl(var(--muted-foreground))",
        border: active ? "1px solid hsl(var(--primary))" : "1px solid hsl(var(--border))",
      }}
    >
      {children}
    </button>
  );
}

export default LecturersPool;