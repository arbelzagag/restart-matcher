import { Search, Plus, Hand, AlertCircle, LayoutGrid, AlertTriangle, Bell, ChevronUp, ChevronDown } from "lucide-react";

const FILTERS = [
  { key: "all", label: "כל הפעילות", icon: LayoutGrid },
  { key: "mine", label: "דורש טיפול", icon: Hand },
  { key: "urgent", label: "דחופות", icon: AlertCircle },
  { key: "risk", label: "בסיכון", icon: AlertTriangle },
];

// שורת הכותרת: כותרת, חיפוש, פנייה חדשה ומסנני מיקוד עם מונים.
export default function BoardToolbar({ counts, filter, setFilter, query, setQuery, onNew, nudgeCount, nudgeOpen, onToggleNudge }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="me-auto">
        <h1 className="text-[24px] font-bold leading-tight text-foreground">לוח ראשי</h1>
        <p className="text-[13px] text-muted-foreground">{counts.all} פניות פעילות · {counts.mine} דורשות את טיפולך</p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1">
        {FILTERS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition-colors ${
              filter === key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
            <span className={`text-[12px] ${filter === key ? "opacity-90" : "text-foreground"}`}>{counts[key]}</span>
          </button>
        ))}
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="חיפוש לקוח או נושא"
          className="h-10 w-56 rounded-xl border border-border bg-card ps-9 pe-3 text-[14px] outline-none focus:border-primary"
        />
      </div>
      {nudgeCount > 0 && (
        <button type="button" onClick={onToggleNudge} aria-pressed={nudgeOpen} title={nudgeOpen ? "צמצום לוח הנדנוד" : "פתיחת לוח הנדנוד"}
          className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-[14px] font-semibold transition-colors ${nudgeOpen ? "border-amber-300 bg-amber-100 text-amber-900" : "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100"}`}>
          <Bell className="h-4 w-4" /> נדנוד {nudgeCount}
          {nudgeOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      )}
      <button type="button" onClick={onNew} className="btn-primary">
        <Plus className="h-4 w-4" /> פנייה חדשה
      </button>
    </div>
  );
}