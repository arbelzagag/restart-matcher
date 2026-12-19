import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { History, Loader2, Search } from "lucide-react";
import { adminListActivity } from "@/lib/activity-log-fns";
import { cn } from "@/lib/utils";
import ActivityFeed from "./ActivityFeed";

const KINDS = [
  { key: "", label: "הכל" },
  { key: "admin", label: "מנהלים" },
  { key: "lecturer", label: "מרצים" },
  { key: "system", label: "אוטומטי" },
  { key: "public_form", label: "טופס האתר" },
];

// יומן הפעילות של כל המערכת: 200 הפעולות האחרונות, סינון לפי מי ביצע וחיפוש חופשי.
export function ActivityLogPage() {
  const list = useServerFn(adminListActivity);
  const [kind, setKind] = useState("");
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setRows(null);
    setFailed(false);
    list({ data: { ...(kind ? { kind } : {}), limit: 200 } }).then(setRows).catch(() => { setFailed(true); setRows([]); });
  }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    const q = query.trim();
    if (!q || !rows) return rows;
    return rows.filter((r) => [r.summary, r.who, r.opportunityTitle, ...r.changes].some((t) => String(t || "").includes(q)));
  }, [rows, query]);

  return (
    <div className="mx-auto max-w-[900px] px-5 py-8">
      <h1 className="flex items-center gap-2 text-[26px] font-bold text-foreground">
        <History className="h-6 w-6 text-primary" aria-hidden="true" /> יומן פעילות
      </h1>
      <p className="mt-1 text-[14px] text-muted-foreground">כל הפעולות והשינויים במערכת: מי עשה מה, ומתי. ההיסטוריה נשמרת מרגע הפעלת היומן.</p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-full border border-border bg-card p-1">
          {KINDS.map((k) => (
            <button key={k.key} type="button" onClick={() => setKind(k.key)} aria-pressed={kind === k.key}
              className={cn("rounded-full px-3 py-1 text-[13px] font-semibold", kind === k.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
              {k.label}
            </button>
          ))}
        </div>
        <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
          <Search className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="חיפוש: לקוח, מרצה, פעולה" className="w-full bg-transparent text-[14px] focus:outline-none" />
        </label>
      </div>

      <section className="mt-4 rounded-xl border border-border bg-card px-4 py-1">
        {failed ? (
          <p role="alert" className="py-8 text-center text-[14px] font-medium text-destructive">לא הצלחנו לטעון את היומן. נסו לרענן את העמוד</p>
        ) : shown === null ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /><span className="mr-2 text-sm">טוען…</span></div>
        ) : (
          <ActivityFeed rows={shown} showInquiry empty={query ? "לא נמצאו פעולות שמתאימות לחיפוש" : "עוד אין פעולות ביומן"} />
        )}
      </section>
    </div>
  );
}

export default ActivityLogPage;
