import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { OPPORTUNITY_STATUSES, lecturerById } from "@/lib/sample-data";

const PER_PAGE = 8;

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
    OPPORTUNITY_STATUSES.forEach((s) => (c[s] = rows.filter((r) => r.status === s).length));
    return c;
  }, [rows]);

  const filtered = useMemo(() => {
    const list = filter === "all" ? rows : rows.filter((r) => r.status === filter);
    const sorted = [...list].sort((a, b) => {
      let av, bv;
      if (sortKey === "id") { av = +a.id; bv = +b.id; }
      else if (sortKey === "participants") { av = a.participants; bv = b.participants; }
      else if (sortKey === "status") { av = OPPORTUNITY_STATUSES.indexOf(a.status); bv = OPPORTUNITY_STATUSES.indexOf(b.status); }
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

  const pills = [{ key: "all", label: "הכל", dot: null }, ...OPPORTUNITY_STATUSES.map((s) => ({ key: s, label: s, dot: true }))];

  return (
    <div className="rounded-xl border border-border bg-card shadow-sm">
      {/* Filter pills */}
      <div className="flex flex-wrap gap-2 border-b border-border p-4">
        {pills.map((p) => {
          const active = filter === p.key;
          return (
            <button
              key={p.key}
              onClick={() => { setFilter(p.key); setPage(1); }}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition-colors ${
                active ? "bg-primary text-primary-foreground ring-primary" : "bg-card text-foreground/75 ring-border hover:bg-accent hover:text-accent-foreground"
              }`}
            >
              {p.dot && <StatusDot status={p.key} active={active} />}
              {p.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${active ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground"}`}>
                {counts[p.key] || 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
              {COLUMNS.map((col) => (
                <th key={col.key} scope="col" className={`px-4 py-3 font-medium ${col.align === "center" ? "text-center" : "text-start"}`}>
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
                  className="cursor-pointer border-b border-border/60 transition-colors hover:bg-accent/50"
                >
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">#{o.id}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-foreground">{o.org}</div>
                    <div className="text-xs text-muted-foreground">{o.contact}</div>
                  </td>
                  <td className="px-4 py-3 text-foreground/80">{o.topic}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-foreground/80">
                    <div>{formatDate(o.date)}</div>
                    <div className="text-xs text-muted-foreground">{o.time}</div>
                  </td>
                  <td className="px-4 py-3 text-center text-foreground/80">{o.participants}</td>
                  <td className="px-4 py-3 text-center"><StatusBadge status={o.status} size="sm" /></td>
                  <td className="px-4 py-3">
                    {lec ? (
                      <span className="text-foreground/80">{lec.name}</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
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
              className={`h-8 min-w-8 rounded-md px-2 text-sm font-medium transition-colors ${
                n === curPage ? "bg-primary text-primary-foreground" : "text-foreground/70 hover:bg-accent"
              }`}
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
      className="flex h-8 w-8 items-center justify-center rounded-md text-foreground/70 transition-colors hover:bg-accent disabled:opacity-40 disabled:hover:bg-transparent"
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

function StatusDot({ status, active }) {
  const map = {
    "חדשה": "bg-blue-500",
    "פרטים אושרו": "bg-amber-500",
    "ממתין לתשובות": "bg-purple-500",
    "מרצה נבחר": "bg-primary",
    "אושרה": "bg-emerald-500",
    "בוצעה": "bg-muted-foreground",
  };
  return <span className={`h-1.5 w-1.5 rounded-full ${map[status] || "bg-muted-foreground"} ${active ? "ring-2 ring-primary-foreground/30" : ""}`} aria-hidden="true" />;
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

export default OpportunitiesTable;