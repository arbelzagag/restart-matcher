// מעקב לקוחות: לשוניות מוכנות לפי מצב הטיפול, וטבלה שקטה — לקוח, שלב, עדכון אחרון, מעקב הבא.
// כמו ״תצוגות שמורות״ בסיילספורס והאבספוט. ״לחזור מאוחר יותר״ — המאגר הקיים, כלשונית.
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { ComeBackPool } from "@/components/admin/ComeBackPool";
import { listTreatmentRows, listComeBack } from "@/lib/comeback-fns";
import { BOARD_GROUPS } from "@/lib/board-groups";
import { nowIL } from "@/lib/il-time";
import { toDate } from "@/lib/treatment-history";
import { cn } from "@/lib/utils";

const LANE = new Map(BOARD_GROUPS.flatMap((g) => g.lanes.map((l) => [l.status, l.label])));
const BEFORE_ASSIGN = new Set(["חדשה", "פרטים אושרו", "ממתין לתשובות", "מרצה נבחר"]);

const TABS = [
  { key: "no_answer", label: "אין מענה", test: (r) => r.state === "no_answer", empty: "אין פניות במצב ״אין מענה״" },
  { key: "awaiting_client", label: "ממתין לתשובת לקוח", test: (r) => r.state === "awaiting_client", empty: "אין פניות שממתינות ללקוח" },
  { key: "in_progress", label: "בטיפול", test: (r) => r.state === "in_progress", empty: "אין פניות במצב ״בטיפול״" },
  { key: "no_followup", label: "בלי מעקב", test: (r) => BEFORE_ASSIGN.has(r.status) && !r.followupAt, empty: "לכל הפניות הפתוחות יש מעקב" },
  { key: "later", label: "לחזור מאוחר יותר" },
];

const ddmm = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;
const ago = (iso) => {
  if (!iso) return "";
  const days = Math.floor((Date.now() - toDate(iso)) / 864e5);
  return days <= 0 ? "היום" : days === 1 ? "אתמול" : `לפני ${days} ימים`;
};

export function TreatmentViews() {
  const [tab, setTab] = useState("no_answer");
  const navigate = useNavigate();
  const listFn = useServerFn(listTreatmentRows);
  const laterFn = useServerFn(listComeBack);
  const { data: rows = [], isLoading } = useQuery({ queryKey: ["treatment-rows"], queryFn: () => listFn() });
  const { data: later = [] } = useQuery({ queryKey: ["come-back"], queryFn: () => laterFn() });

  const now = nowIL();
  const count = (t) => (t.key === "later" ? later.length : rows.filter(t.test).length);
  const current = TABS.find((t) => t.key === tab);
  const shown = current.test
    ? rows.filter(current.test).sort((a, b) => (a.followupAt || "9").localeCompare(b.followupAt || "9"))
    : [];

  return (
    <PageShell title="מעקב לקוחות" subtitle="כל הפניות הפתוחות לפי מצב הטיפול">
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "rounded-full border px-3 py-1 text-[13px] font-medium transition-colors",
              tab === t.key ? "border-primary/40 bg-accent text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label} <span className="tabular-nums opacity-70">· {count(t)}</span>
          </button>
        ))}
      </div>

      {tab === "later" ? (
        <ComeBackPool embedded />
      ) : isLoading ? (
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-hidden="true" />
      ) : !shown.length ? (
        <p className="text-[14px] text-muted-foreground">{current.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[640px] text-[13.5px]">
            <thead>
              <tr className="text-right text-[12px] text-muted-foreground">
                <th className="px-4 py-2 font-medium">לקוח</th>
                <th className="px-4 py-2 font-medium">שלב</th>
                <th className="px-4 py-2 font-medium">עדכון אחרון</th>
                <th className="px-4 py-2 font-medium">מעקב הבא</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const late = r.followupAt && r.followupAt.slice(0, 19) <= now;
                return (
                  <tr
                    key={r.id}
                    onClick={() => navigate({ to: "/inquiries/$id", params: { id: r.id }, hash: "treatment-heading" })}
                    className="cursor-pointer border-t border-border transition-colors hover:bg-accent/50"
                  >
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-foreground">{r.name}</p>
                      {r.topic && <p className="truncate text-[12px] text-muted-foreground">{r.topic}</p>}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{LANE.get(r.status) || r.status}</td>
                    <td className="max-w-[260px] px-4 py-2.5">
                      {r.lastAt ? (
                        <>
                          <p className="text-[12px] text-muted-foreground">{ago(r.lastAt)}</p>
                          <p className="truncate text-foreground/85">{r.lastText}</p>
                        </>
                      ) : (
                        <span className="text-muted-foreground">אין עדכון</span>
                      )}
                    </td>
                    <td className={cn("px-4 py-2.5 tabular-nums", late ? "font-semibold text-destructive" : "text-foreground")}>
                      {r.followupAt ? (
                        <>
                          {late && "באיחור · "}
                          <span dir="ltr">{late ? ddmm(r.followupAt) : `${ddmm(r.followupAt)} · ${r.followupAt.slice(11, 16)}`}</span>
                        </>
                      ) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </PageShell>
  );
}
