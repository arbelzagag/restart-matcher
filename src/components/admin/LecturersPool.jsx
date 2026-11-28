import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { LecturerCard } from "@/components/LecturerCard";
import { TOPIC_THEMES } from "@/lib/sample-data";
import { useLecturersPool } from "@/lib/lecturers-pool";

export function LecturersPool() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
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

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <div className="mb-5">
        <h1 className="text-2xl font-semibold text-foreground">מאגר מרצים</h1>
        <p className="mt-1 text-sm text-muted-foreground">מדורגים לפי כמות הרצאות שבוצעו בלבד — אחיד בכל המסכים</p>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 right-3 my-auto h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש לפי שם או נושא…"
            className="w-64 rounded-lg border border-input bg-card py-2 pr-9 pl-3 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <TopicChip active={topic === "all"} onClick={() => setTopic("all")}>הכל</TopicChip>
          {TOPIC_THEMES.map((t) => (
            <TopicChip key={t} active={topic === t} onClick={() => setTopic(t)}>{t}</TopicChip>
          ))}
        </div>
        <span className="mr-auto text-xs text-muted-foreground">{filtered.length} מרצים</span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(({ l, rank }) => (
          <LecturerCard key={l.id} lecturer={l} rank={rank} compact />
        ))}
      </div>
    </div>
  );
}

function TopicChip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-medium ring-1 transition-colors ${
        active ? "bg-primary text-primary-foreground ring-primary" : "bg-card text-foreground/75 ring-border hover:bg-accent"
      }`}
    >
      {children}
    </button>
  );
}

export default LecturersPool;