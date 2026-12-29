// מעקב לקוחות: לשוניות מוכנות לפי מצב הטיפול, וטבלה שקטה — לקוח, שלב, עדכון אחרון, מעקב הבא.
// כמו ״תצוגות שמורות״ בסיילספורס והאבספוט. ״לחזור מאוחר יותר״ — המאגר הקיים, כלשונית.
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { PageShell } from "@/components/PageShell";
import PageTabs from "@/components/PageTabs";
import { Cell, Row, RowLink, Rows, RowsSkeleton } from "@/components/Rows";
import { formatDate } from "@/lib/lecturer-format";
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

const day = (d) => formatDate(String(d).slice(0, 10));
const COLS = "grid-cols-[minmax(0,1fr)_auto_16px] md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.4fr)_170px_16px]";
const ago = (iso) => {
  if (!iso) return "";
  const days = Math.floor((Date.now() - toDate(iso)) / 864e5);
  return days <= 0 ? "היום" : days === 1 ? "אתמול" : `לפני ${days} ימים`;
};

export function TreatmentViews() {
  const [tab, setTab] = useState("no_answer");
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
    <PageShell title="מעקב לקוחות">
      <PageTabs tabs={TABS.map((t) => ({ ...t, count: isLoading ? null : count(t) }))} value={tab} onChange={setTab} label="מצב הטיפול" className="mb-4" />

      {tab === "later" ? (
        <ComeBackPool embedded />
      ) : isLoading ? (
        <RowsSkeleton rows={6} size="lg" />
      ) : !shown.length ? (
        <p className="text-[14px] text-muted-foreground">{current.empty}</p>
      ) : (
        <Rows label={current.label} cols={COLS} head={["לקוח", "שלב", "עדכון אחרון", "מעקב הבא", ""]}>
          {shown.map((r) => {
            const late = r.followupAt && r.followupAt.slice(0, 19) <= now;
            return (
              <Row key={r.id} cols={COLS} size="lg">
                <Cell>
                  <RowLink to="/inquiries/$id" params={{ id: r.id }} hash="treatment-heading">{r.name}</RowLink>
                  <span className="block truncate text-[12.5px] text-muted-foreground md:hidden">{LANE.get(r.status) || r.status}</span>
                </Cell>
                <Cell className="text-[13.5px] text-muted-foreground max-md:hidden">{LANE.get(r.status) || r.status}</Cell>
                <Cell className="text-[13.5px] max-md:hidden">
                  {r.lastAt ? (
                    <>
                      <p className="text-[12.5px] text-muted-foreground">{ago(r.lastAt)}</p>
                      <p className="truncate">{r.lastText}</p>
                    </>
                  ) : (
                    <span className="text-muted-foreground">אין עדכון</span>
                  )}
                </Cell>
                <Cell className={cn("whitespace-nowrap text-[13.5px] tabular-nums", late && "font-semibold text-destructive")}>
                  {r.followupAt ? <>{late && "באיחור · "}<span dir="ltr">{late ? day(r.followupAt) : `${day(r.followupAt)} · ${r.followupAt.slice(11, 16)}`}</span></> : "–"}
                </Cell>
              </Row>
            );
          })}
        </Rows>
      )}
    </PageShell>
  );
}
