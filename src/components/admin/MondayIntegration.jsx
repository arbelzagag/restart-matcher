import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { runMondayDiscovery as discoverMondayFn } from "@/lib/server-fns";
import {
  Loader2, Plug, AlertTriangle, CheckCircle2, Database, Link2,
  ChevronDown, ChevronLeft, RefreshCw, Copy, ShieldCheck, Clock, Gauge,
} from "lucide-react";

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
        setOpenBoard(result.boards?.[0]?.id || null);
      } else {
        setError(result?.error || { source: "unknown", message: "החיבור ל־Monday נכשל" });
        setPhase("error");
      }
    },
    onError: (err) => {
      setError({ source: "unknown", message: err?.message || "שגיאה לא צפויה" });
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
        <p className="mt-1 text-sm text-muted-foreground">
          אבחון חיבור וגילוי לוחות. בכשל, ניתן להעתיק דוח אבחון מלא ולשתף אותו. המפתח נשמר בשרת בלבד ולעולם לא מופיע בתוצאות.
        </p>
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
                {phase === "ready" && discovery?.account
                  ? `מחובר כ־${discovery.account.user} · ${discovery.account.name}`
                  : "מפתח monday_api-key נקרא בצד השרת בלבד"}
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

        {phase === "error" && error && (
          <ErrorDiagnostics error={error} running={phase === "loading"} />
        )}
      </section>

      {/* Discovery results */}
      {phase === "ready" && discovery && (
        <>
          {discovery.rateLimit && (
            <div className="mt-4 flex flex-wrap items-center gap-4 rounded-lg border border-border bg-accent/30 px-4 py-3 text-xs text-accent-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium"><Gauge className="h-3.5 w-3.5" /> מגבלת קצב</span>
              <span>נותרו: <b>{discovery.rateLimit.remaining ?? "—"}</b></span>
              <span>מכסה: <b>{discovery.rateLimit.limit ?? "—"}</b></span>
              {discovery.rateLimit.reset && <span>איפוס: <b>{discovery.rateLimit.reset}</b></span>}
            </div>
          )}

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
          <p className="text-sm text-muted-foreground">לחץ „הפעל בדיקת חיבור וגילוי” כדי לקרוא את כל הלוחות הנגישים, העמודות, הטיפוסים והקשרים מ־Monday.</p>
        </div>
      )}
    </div>
  );
}

function ErrorDiagnostics({ error }) {
  const [showBody, setShowBody] = useState(false);
  const sourceLabel = SOURCE_LABELS[error.source] || { label: "לא ידוע", cls: "bg-muted text-muted-foreground" };
  const recommendation = recommend(error);

  const copyReport = async () => {
    const text = buildReport(error);
    try {
      await navigator.clipboard.writeText(text);
      toast.success("דוח האבחון הועתק ללוח");
    } catch {
      toast.error("לא הצלחתי להעתיק — סמן והעתק ידנית");
    }
  };

  return (
    <div className="mt-4 space-y-4">
      {/* Top row: type + status + copy */}
      <div className="flex flex-wrap items-center gap-3">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${sourceLabel.cls}`}>
          <AlertTriangle className="h-3.5 w-3.5" />
          {sourceLabel.label}
        </span>
        {error.status != null && (
          <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700 ring-1 ring-red-200">
            HTTP {error.status}
          </span>
        )}
        {error.stage && (
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            שלב: {STAGE_LABEL[error.stage] || error.stage}
          </span>
        )}
        <button
          onClick={copyReport}
          className="mr-auto inline-flex items-center gap-2 rounded-lg border border-primary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-accent"
        >
          <Copy className="h-3.5 w-3.5" /> העתק דוח אבחון
        </button>
      </div>

      {/* Message */}
      <div className="rounded-lg bg-red-50 p-4 text-sm text-red-800 ring-1 ring-red-200">
        <div className="font-semibold">הודעה</div>
        <p className="mt-1 break-words font-mono text-[13px] leading-relaxed">{error.message}</p>
      </div>

      {/* Recommendation */}
      {recommendation && (
        <div className="flex items-start gap-2.5 rounded-lg bg-amber-50 p-4 text-sm text-amber-800 ring-1 ring-amber-200">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <span className="font-semibold">צעד מומלץ: </span>
            {recommendation}
          </div>
        </div>
      )}

      {/* Rate limit / retry info */}
      {(error.retryAfter || error.rateLimit) && (
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-muted/30 px-4 py-3 text-xs text-foreground/80">
          {error.retryAfter != null && (
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
              <Clock className="h-3.5 w-3.5" /> Retry-After: <b>{error.retryAfter}</b> שניות
            </span>
          )}
          {error.rateLimit && (
            <>
              <span className="inline-flex items-center gap-1.5"><Gauge className="h-3.5 w-3.5" /> נותרו: <b>{error.rateLimit.remaining ?? "—"}</b></span>
              <span>מכסה: <b>{error.rateLimit.limit ?? "—"}</b></span>
              {error.rateLimit.reset && <span>איפוס: <b>{error.rateLimit.reset}</b></span>}
            </>
          )}
        </div>
      )}

      {/* GraphQL errors */}
      {error.graphqlErrors?.length > 0 && (
        <DetailBlock title="שגיאות GraphQL">
          <ul className="list-disc space-y-1 pr-5 font-mono text-[13px]">
            {error.graphqlErrors.map((m, i) => <li key={i}>{m}</li>)}
          </ul>
        </DetailBlock>
      )}

      {/* Response body */}
      {error.body && (
        <div>
          <button
            onClick={() => setShowBody((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            {showBody ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
            גוף התגובה מ־Monday ({error.body.length} תווים)
          </button>
          {showBody && (
            <pre dir="ltr" className="mt-2 max-h-72 overflow-auto rounded-lg border border-border bg-muted/40 p-3 text-left text-[12px] leading-relaxed text-foreground/80">
              {error.body}
            </pre>
          )}
        </div>
      )}

      {/* Timestamp */}
      {error.at && (
        <div className="text-[11px] text-muted-foreground">תזמון: {formatTime(error.at)}</div>
      )}
    </div>
  );
}

function DetailBlock({ title, children }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-2 text-xs font-semibold text-muted-foreground">{title}</div>
      {children}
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
                    <td className="px-3 py-2.5"><code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground/80">{c.type}</code></td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {c.settings?.labels?.length ? (
                        <div className="flex flex-wrap gap-1">
                          {c.settings.labels.map((v, i) => (<span key={i} className="rounded bg-muted px-1.5 py-0.5">{v}</span>))}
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

const SOURCE_LABELS = {
  config: { label: "הגדרה חסרה", cls: "bg-amber-100 text-amber-700" },
  http: { label: "שגיאת HTTP", cls: "bg-red-100 text-red-700" },
  graphql: { label: "שגיאת GraphQL", cls: "bg-purple-100 text-purple-700" },
  network: { label: "שגיאת רשת", cls: "bg-orange-100 text-orange-700" },
  unknown: { label: "שגיאה לא ידועה", cls: "bg-muted text-muted-foreground" },
};

const STAGE_LABEL = { discovery: "גילוי לוחות" };

function recommend(err) {
  if (err.source === "config") return "הגדר/י את הסוד monday_api-key בדף Secrets של האפליקציה ולחצ/י שוב על הבדיקה.";
  if (err.status === 401 || err.status === 403) return "מפתח ה־API שגוי, פג תוקף או חסר הרשאה. ודא/י שהסוד monday_api-key תקין ופעיל בחשבון Monday.";
  if (err.status === 429) return `הגבלת קצב מ־Monday. ${err.retryAfter ? `המתן/י כ־${err.retryAfter} שניות ` : "המתן/י דקה"} לפני ניסיון נוסף. אל תלחצ/י „גילוי מחדש” ברצף — זה רק מחמיר את ההגבלה.`;
  if (err.source === "network") return "בעיית רשת או חומת אש מונעת גישה ל־api.monday.com. נסה/י שוב מאוחר יותר.";
  if (err.source === "graphql") return "השאילתה נכשלה אצל Monday. העתק/י את דוח האבחון ושתפ/י אותו לניתוח.";
  if (err.status >= 500) return "שגיאה אצל Monday. נסה/י שוב מאוחר יותר.";
  return "העתק/י את דוח האבחון ושתפ/י אותו בשיחה לצורך ניתוח.";
}

function buildReport(err) {
  const lines = [
    "דוח אבחון חיבור Monday — RESTART Matcher",
    "========================================",
    `תאריך: ${formatTime(err.at)}`,
    `שלב: ${STAGE_LABEL[err.stage] || err.stage || "—"}`,
    `מקור: ${err.source || "—"}`,
    `קוד סטטוס HTTP: ${err.status ?? "—"}`,
    `הודעה: ${err.message || "—"}`,
  ];
  if (err.retryAfter != null) lines.push(`Retry-After (שניות): ${err.retryAfter}`);
  if (err.rateLimit) {
    lines.push(`מגבלת קצב — נותרו: ${err.rateLimit.remaining ?? "?"} / מכסה: ${err.rateLimit.limit ?? "?"} / איפוס: ${err.rateLimit.reset ?? "?"}`);
  }
  if (err.graphqlErrors?.length) {
    lines.push("", "שגיאות GraphQL:");
    err.graphqlErrors.forEach((m) => lines.push(`  - ${m}`));
  }
  if (err.body) {
    lines.push("", "גוף תגובה מ־Monday:", "-----", err.body, "-----");
  }
  lines.push("", "(דוח זה אינו כולל את מפתח ה־API, שנשמר בשרת בלבד.)");
  return lines.join("\n");
}

function formatTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" });
  } catch {
    return iso;
  }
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