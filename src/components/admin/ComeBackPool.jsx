// מאגר ״לחזור אליהם״ — פניות שנדחו לתאריך מאוחר. שקט: שורה לפנייה, קבוצות לפי מועד החזרה.
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { RowsSkeleton } from "@/components/Rows";
import { listComeBack, adminReturnToBoard } from "@/lib/comeback-fns";
import { useOpportunityStore } from "@/lib/opportunityStore";

const todayIL = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(Date.now());
const fmt = (d) => String(d).slice(0, 10).split("-").reverse().join("/");
const days = (d) => Math.round((Date.parse(String(d).slice(0, 10)) - Date.parse(todayIL())) / 864e5);
const GROUPS = [
  { key: "due", label: "הגיע הזמן לחזור", test: (n) => n != null && n <= 0 },
  { key: "week", label: "בשבוע הקרוב", test: (n) => n != null && n <= 7 },
  { key: "later", label: "בהמשך", test: (n) => n != null },
  { key: "none", label: "בלי תאריך", test: () => true },
];

export function ComeBackPool({ embedded = false }) {
  const list = useServerFn(listComeBack);
  const back = useServerFn(adminReturnToBoard);
  const qc = useQueryClient();
  const { reload } = useOpportunityStore();
  const [busy, setBusy] = useState("");
  const { data = [], isLoading } = useQuery({ queryKey: ["come-back"], queryFn: () => list() });

  const rows = data.map((r) => ({ ...r, n: r.returnAt ? days(r.returnAt) : null })).sort((a, b) => (a.returnAt || "9").localeCompare(b.returnAt || "9"));
  const groups = GROUPS.map((g) => ({ ...g, items: [] }));
  rows.forEach((r) => groups.find((g) => g.test(r.n)).items.push(r));

  const give = async (id) => {
    setBusy(id);
    try {
      const res = await back({ data: { id } });
      if (!res.ok) return toast.error("ההחזרה נכשלה", { description: Object.values(res.errors || {})[0] });
      await Promise.all([qc.invalidateQueries({ queryKey: ["come-back"] }), reload()]);
      toast.success("הפנייה חזרה ללוח");
    } finally {
      setBusy("");
    }
  };

  const body = isLoading ? (
        <RowsSkeleton rows={4} size="lg" head={false} tail={1} />
      ) : !rows.length ? (
        <p className="text-[15px] text-muted-foreground">אין פניות במאגר.</p>
      ) : (
        <div className="space-y-6">
          {groups.filter((g) => g.items.length).map((g) => (
            <section key={g.key}>
              <h2 className={`mb-2 text-[13px] font-semibold ${g.key === "due" ? "text-signal-pending" : "text-muted-foreground"}`}>{g.label}</h2>
              <ul className="divide-y divide-border rounded-lg border border-border bg-card">
                {g.items.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                    <Link to="/inquiries/$id" params={{ id: r.id }} className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-foreground">{r.name}</p>
                      <p className="truncate text-[13px] text-muted-foreground">{[r.why, r.returnAt && `לחזור ב-${fmt(r.returnAt)}`].filter(Boolean).join(" · ")}</p>
                    </Link>
                    <button type="button" disabled={busy === r.id} onClick={() => give(r.id)} className="btn-secondary !h-8 !px-3 !text-[13px]">
                      {busy === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "החזר ללוח"}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      );
  if (embedded) return body;
  return (
    <PageShell title="לחזור אליהם" count={isLoading ? null : rows.length}>
      {body}
    </PageShell>
  );
}
