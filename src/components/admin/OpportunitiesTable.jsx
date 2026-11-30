import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import EnumBadge from "@/components/EnumBadge";
import { lecturerById } from "@/lib/live-data";
import { optionsOf } from "@/lib/enum-labels";

const PER_PAGE = 8;

// הסטטוסים העסקיים בסדר הקובץ: מכירה (עד האישור) ואז תפעול (אחרי האישור).
const STATUS_OPTIONS = [
  ...optionsOf("sales_status").filter((o) => o.value !== "approved").map((o) => ({ ...o, enumName: "sales_status" })),
  ...optionsOf("operational_status").map((o) => ({ ...o, enumName: "operational_status" })),
];
const statusKey = (r) => `${r.statusEnum}:${r.statusValue}`;
const optionKey = (o) => `${o.enumName}:${o.value}`;

const COLUMNS = [
  { key: "id", label: "מזהה", sortable: true, align: "start" },
  { key: "org", label: "ארגון", sortable: true, align: "start" },
  { key: "topic", label: "נושא", sortable: false, align: "start" },
  { key: "date", label: "תאריך", sortable: true, align: "start" },
  { key: "participants", label: "משתתפים", sortable: true, align: "center" },
  { key: "status", label: "סטטוס", sortable: true, align: "center" },
  { key: "lecturer", label: "מרצה", sortable: false, align: "start" },
];

export function OpportunitiesTable({ rows, onRowClick }) {
  const [filter, setFilter] = useState("all");
  const [sortKey, setSortKey] = useState("date");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);

  const counts = useMemo(() => {
    const c = { all: rows.length };
    rows.forEach((r) => { c[statusKey(r)] = (c[statusKey(r)] || 0) + 1; });
    return c;
  }, [rows]);

  const filtered = useMemo(() => {
    const list = filter === "all" ? rows : rows.filter((r) => statusKey(r) === filter);
    const sorted = [...list].sort((a, b) => {
      let av, bv;
      if (sortKey === "id") { av = +a.id; bv = +b.id; }
      else if (sortKey === "participants") { av = a.participants; bv = b.participants; }
      else if (sortKey === "status") { av = STATUS_OPTIONS.findIndex((o) => optionKey(o) === statusKey(a)); bv = STATUS_OPTIONS.findIndex((o) => optionKey(o) === statusKey(b)); }
      else if (sortKey === "date") { av = a.date; bv = b.date; }
      else { av = (a[sortKey] || "").toString(); bv = (b[sortKey] || "").toString(); }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [rows, filter, sortKey, sortDir]);

  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const curPage = Math.min(page, pages);
  const slice = filtered.slice((curPage - 1) * PER_PAGE, curPage * PER_PAGE);

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
    setPage(1);
  };

  const pills = [
    { key: "all", label: "הכל" },
    ...STATUS_OPTIONS.filter((o) => counts[optionKey(o)]).map((o) => ({ key: optionKey(o), label: o.label, note: o.note })),
  ];

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      {/* Filter pills */}
      <div className="flex flex-wrap gap-2 border-b border-border p-4">
        {pills.map((p) => {
          const active = filter === p.key;
          return (
            <button
              key={p.key}
              title={p.note || undefined}
              onClick={() => { setFilter(p.key); setPage(1); }}
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors"
              style={{
                background: active ? "hsl(var(--primary))" : "hsl(var(--card))",
                color: active ? "hsl(var(--primary-foreground))" : "hsl(var(--muted-foreground))",
                border: active ? "1px solid hsl(var(--primary))" : "1px solid hsl(var(--border))",
              }}
            >
              {p.label}
              <span className="rounded-full px-1.5 py-0.5 text-[13px] font-bold" style={{
                background: active ? "hsl(var(--primary-foreground) / 0.2)" : "hsl(var(--muted))",
                color: active ? "hsl(var(--primary-foreground))" : "hsl(var(--muted-foreground))",
              }}>
                {counts[p.key] || 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-[15px]">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-[13px] text-muted-foreground">
              {COLUMNS.map((col) => (
                <th key={col.key} scope="col" className={`px-4 py-3 font-semibold ${col.align === "center" ? "text-center" : "text-start"}`}>
                  {col.sortable ? (
                    <button onClick={() => toggleSort(col.key)} className={`inline-flex items-center gap-1 ${col.align === "center" ? "justify-center" : ""} hover:text-foreground`}>
                      {col.label}
                      <SortIcon active={sortKey === col.key} dir={sortDir} />
                    </button>
                  ) : col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slice.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-4 py-12 text-center text-muted-foreground">
                  אין הזמנות בסטטוס זה
                </td>
              </tr>
            ) : slice.map((o) => {
              const lec = o.lecturer ? lecturerById(o.lecturer) : null;
              return (
                <tr
                  key={o.id}
                  onClick={() => onRowClick?.(o)}
                  className="cursor-pointer border-b border-border transition-colors hover:bg-accent/50"
                >
                  <td className="px-4 py-3.5 font-mono text-[13px] text-muted-foreground">#{o.id}</td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-foreground">{o.org}</div>
                    <div className="text-[13px] text-muted-foreground">{o.contact}</div>
                  </td>
                  <td className="px-4 py-3.5 text-foreground">{o.topic}</td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-foreground">
                    <div>{formatDate(o.date)}</div>
                    <div className="text-[13px] text-muted-foreground">{o.time}</div>
                  </td>
                  <td className="px-4 py-3.5 text-center text-foreground">{o.participants}</td>
                  <td className="px-4 py-3.5 text-center"><EnumBadge enumName={o.statusEnum} value={o.statusValue} size="sm" showNote /></td>
                  <td className="px-4 py-3.5">
                    {lec ? (
                      <span className="text-foreground">{lec.name}</span>
                    ) : (
                      <span className="text-[13px] text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-[14px]">
        <span className="text-muted-foreground">
          מציג {slice.length} מתוך {filtered.length}
        </span>
        <div className="flex items-center gap-1">
          <PagerBtn disabled={curPage <= 1} onClick={() => setPage(curPage - 1)} aria-label="הקודם">
            <ChevronRight className="h-4 w-4" />
          </PagerBtn>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => setPage(n)}
              className="h-8 min-w-8 rounded-[8px] px-2 text-[14px] font-semibold transition-colors"
              style={{
                background: n === curPage ? "hsl(var(--primary))" : "transparent",
                color: n === curPage ? "hsl(var(--primary-foreground))" : "hsl(var(--muted-foreground))",
              }}
            >
              {n}
            </button>
          ))}
          <PagerBtn disabled={curPage >= pages} onClick={() => setPage(curPage + 1)} aria-label="הבא">
            <ChevronLeft className="h-4 w-4" />
          </PagerBtn>
        </div>
      </div>
    </div>
  );
}

function PagerBtn({ disabled, onClick, children, ...rest }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className="flex h-8 w-8 items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-accent disabled:opacity-40 disabled:hover:bg-transparent"
      {...rest}
    >
      {children}
    </button>
  );
}

function SortIcon({ active, dir }) {
  if (!active) return <ChevronsUpDown className="h-3 w-3 opacity-40" />;
  return dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />;
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default OpportunitiesTable;