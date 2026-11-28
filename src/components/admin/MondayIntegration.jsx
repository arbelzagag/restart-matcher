import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { runMondayDiscovery as discoverMondayFn } from "@/lib/server-fns";
import { Loader2, Plug, AlertTriangle, CheckCircle2, Database, Link2, ChevronDown, ChevronLeft, RefreshCw } from "lucide-react";

const ROLE_STYLE = {
  drop1: { label: "Drop 1", cls: "bg-primary/10 text-primary" },
  linked: { label: "מקושר", cls: "bg-blue-50 text-blue-600" },
  other: { label: "אחר", cls: "bg-muted text-muted-foreground" },
};

export function MondayIntegration() {
  const [phase, setPhase] = useState("idle"); // idle | loading | ready | error
  const [discovery, setDiscovery] = useState(null);
  const [error, setError] = useState(null);
  const [openBoard, setOpenBoard] = useState(null);

  const discover = useServerFn(discoverMondayFn);
  const mutation = useMutation({
    mutationFn: () => discover({ data: {} }),
    onSuccess: (result) => {
      if (result?.connected) {
        setDiscovery(result);
        setPhase("ready");
        setOpenBoard(result.boards[0]?.id || null);
      } else {
        setError(result?.error || "החיבור ל־Monday נכשל");
        setPhase("error");
      }
    },
    onError: (err) => {
      setError(err?.message || "שגיאה לא צפויה");
      setPhase("error");
    },
  });

  const runDiscovery = () => {
    setPhase("loading");
    setError(null);
    mutation.mutate({});
  };

  const drop1Count = discovery?.boards?.filter((b) => b.role === "drop1").length || 0;
  const otherCount = discovery?.boards?.filter((b) => b.role === "other").length || 0;
  const relationsCount = discovery?.boards?.reduce((s, b) => s + (b.relations?.length || 0), 0) || 0;

  return (
    <div className="mx-auto max-w-6xl px-6 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">חיבור ל־Monday</h1>
        <p className="mt-1 text-sm text-muted-foreground">שכבת אינטגרציה כללית לקריאה וכתיבה מול Monday — גילוי לוחות, מיפוי שדות וסנכרון דו־כיווני.</p>
      </div>

      {/* Connection card */}
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className={`flex h-11 w-11 items-center justify-center rounded-lg ${discovery?.connected ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
              <Plug className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">מצב חיבור</span>
                <StatusPill phase={phase} connected={discovery?.connected} />
              </div>
              <p className="text-xs text-muted-foreground">
                {phase === "ready" && discovery?.account ? `מחובר כ־${discovery.account.user} · ${discovery.account.name}` : "מפתח monday_api-key נקרא בצד השרת בלבד"}
              </p>
            </div>
          </div>
          <button
            onClick={runDiscovery}
            disabled={phase === "loading"}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 disabled:opacity-50"
          >
            {phase === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {phase === "loading" ? "בודק לוחות…" : phase === "ready" ? "בצע גילוי מחדש" : "הפעל בדיקת חיבור וגילוי"}
          </button>
        </div>

        {phase === "error" && (
          <div className="mt-4 flex items-start gap-3 rounded-lg bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <div className="font-medium">החיבור נכשל</div>
              <p className="mt-0.5 text-red-600/90">{error}</p>
            </div>
          </div>
        )}
      </section>

      {/* Discovery results */}
      {phase === "ready" && discovery && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <MetricCard icon={Database} label="לוחות שהתגלו" value={discovery.boards.length} sub={`${drop1Count} ל־Drop 1`} />
            <MetricCard icon={Link2} label="קשרים בין לוחות" value={relationsCount} sub="board_relation" />
            <MetricCard icon={AlertTriangle} label="לוחות אחרים" value={otherCount} sub="לא מזוהים כ־Drop 1 או מקושרים" />
          </div>

          <div className="mt-6 space-y-3">
            {discovery.boards.map((board) => (
              <BoardCard
                key={board.id}
                board={board}
                open={openBoard === board.id}
                onToggle={() => setOpenBoard((v) => (v === board.id ? null : board.id))}
              />
            ))}
          </div>

          <p className="mt-6 rounded-lg bg-accent/40 p-4 text-xs text-accent-foreground">
            השלב הבא: אישור מיפוי העמודות לשדות האפליקציה. לאחר אישור, שכבת השרת תחשוף פעולות קריאה וכתיבה אחידות למסכים, ותחובר נקודת Webhook לסנכרון בזמן אמת. לא נוצרים או משתנים לוחות ב־Monday ללא אישור מפורש.
          </p>
        </>
      )}

      {phase === "idle" && (
        <div className="mt-10 rounded-xl border border-dashed border-border bg-card/50 p-12 text-center">
          <Plug className="mx-auto mb-3 h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">לחץ "הפעל בדיקת חיבור וגילוי" כדי לקרוא את כל הלוחות הנגישים, העמודות, הטיפוסים והקשרים מ־Monday.</p>
        </div>
      )}
    </div>
  );
}

function BoardCard({ board, open, onToggle }) {
  const role = ROLE_STYLE[board.role] || ROLE_STYLE.other;
  return (
    <section className="rounded-xl border border-border bg-card shadow-sm">
      <button onClick={onToggle} className="flex w-full items-center justify-between gap-3 p-4 text-start">
        <div className="flex items-center gap-3">
          <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${board.role === "drop1" ? "bg-primary/10 text-primary" : "bg-blue-50 text-blue-600"}`}>
            <Database className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-foreground">{board.name}</span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${role.cls}`}>{role.label}</span>
              {!board.accessible && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-600">לא נגיש</span>}
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">מזהה: {board.id} · {board.item_count} פריטים · {board.columns.length} עמודות</div>
          </div>
        </div>
        {open ? <ChevronDown className="h-5 w-5 text-muted-foreground" /> : <ChevronLeft className="h-5 w-5 text-muted-foreground" />}
      </button>

      {open && (
        <div className="border-t border-border px-4 pb-4 pt-3">
          {/* Relations */}
          {board.relations?.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {board.relations.map((r, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
                  <Link2 className="h-3.5 w-3.5" />
                  {r.columnTitle}: <span className="font-semibold">{r.toBoardName}</span>
                  <span className="text-blue-400">#{r.toBoardId}</span>
                </span>
              ))}
            </div>
          )}

          {/* Columns table */}
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/40 text-xs text-muted-foreground">
                  <th className="px-3 py-2 text-start font-medium">עמודה ב־Monday</th>
                  <th className="px-3 py-2 text-start font-medium">מזהה</th>
                  <th className="px-3 py-2 text-start font-medium">טיפוס</th>
                  <th className="px-3 py-2 text-start font-medium">ערכים / סטטוסים / קישור</th>
                </tr>
              </thead>
              <tbody>
                {board.columns.map((c) => (
                  <tr key={c.id} className="border-t border-border/60">
                    <td className="px-3 py-2.5 font-medium text-foreground">{c.title}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">{c.id}</td>
                    <td className="px-3 py-2.5">
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground/80">{c.type}</code>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {c.settings?.labels?.length ? (
                        <div className="flex flex-wrap gap-1">
                          {c.settings.labels.map((v, i) => (
                            <span key={i} className="rounded bg-muted px-1.5 py-0.5">{v}</span>
                          ))}
                        </div>
                      ) : c.settings?.linkedBoardIds?.length ? (
                        <span className="text-blue-600">קישור ללוחות: {c.settings.linkedBoardIds.join(", ")}</span>
                      ) : c.settings?.mirrorColumnId ? (
                        <span className="text-blue-600">מראה עמודה {c.settings.mirrorColumnId}</span>
                      ) : (
                        <span className="text-muted-foreground/60">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

function StatusPill({ phase, connected }) {
  if (phase === "loading") return <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200"><Loader2 className="h-3 w-3 animate-spin" /> בודק</span>;
  if (phase === "ready" && connected) return <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200"><CheckCircle2 className="h-3 w-3" /> מחובר</span>;
  if (phase === "error") return <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-600 ring-1 ring-red-200"><AlertTriangle className="h-3 w-3" /> שגיאה</span>;
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">ממתין</span>;
}

function MetricCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
        <div>
          <div className="text-2xl font-bold text-foreground">{value}</div>
          <div className="text-xs text-muted-foreground">{label}</div>
          {sub && <div className="text-[11px] text-muted-foreground/80">{sub}</div>}
        </div>
      </div>
    </div>
  );
}

export default MondayIntegration;