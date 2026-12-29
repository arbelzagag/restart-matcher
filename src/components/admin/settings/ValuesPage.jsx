import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Plus, Search } from "lucide-react";
import { adminHideValue, adminUndoValueChange } from "@/lib/values-admin-fns";
import { textMatch } from "@/lib/text-match";
import ValueDialogs from "./ValueDialogs";
import ValueHistory from "./ValueHistory";
import { valueStatus, lecturersText, inquiriesText } from "./value-status";

const TABS = [
  ["shown", "ברשימה", (v) => !v.hidden],
  ["attention", "לא מופיעים ללקוחות", (v) => valueStatus(v).key === "unlinked"],
  ["hidden", "מוסתרים", (v) => v.hidden],
];
const CHIP = { shown: "bg-accent text-accent-foreground", unlinked: "bg-amber-100 text-amber-900", inactive: "bg-amber-100 text-amber-900", hidden: "bg-muted text-muted-foreground" };
const ACTION = "h-9 rounded-lg border border-border px-3 text-[14px] font-semibold hover:bg-muted disabled:opacity-50";

// מסך ״ערכים ונושאים״: מה הלקוחות והמרצים יכולים לבחור. שום דבר לא נמחק, וכל שינוי אפשר להחזיר.
export default function ValuesPage({ initial }) {
  const client = useQueryClient();
  const [state, setState] = useState(initial);
  const [tab, setTab] = useState("shown");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);
  const [busyId, setBusyId] = useState(null);

  // מחזיר הודעת שגיאה, או null כשהשינוי נשמר.
  const apply = async (action, done) => {
    try {
      const res = await action();
      if (res.state) setState(res.state);
      if (!res.ok) return Object.values(res.errors || {})[0] || "השמירה נכשלה";
      for (const key of ["value-names", "contact-form-options"]) client.invalidateQueries({ queryKey: [key] });
      toast.success(done);
      if (res.warning) toast.warning(`חלק מהמרצים לא עודכנו. ${res.warning}`, { duration: 10000 });
      return null;
    } catch {
      return "השמירה נכשלה. בדקו את החיבור ונסו שוב";
    }
  };
  const direct = async (id, action, done) => {
    setBusyId(id);
    const message = await apply(action, done);
    setBusyId(null);
    if (message) toast.error(message);
  };

  const rows = state.values.filter(TABS.find(([k]) => k === tab)[2]).filter((v) => textMatch(v.name, q));
  return (
    <div className="mx-auto max-w-[1100px] space-y-6 px-5 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to="/settings" className="mb-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary"><ArrowRight className="h-4 w-4" /> חזרה להגדרות</Link>
          <h1 className="text-[28px] font-bold text-foreground">ערכים ונושאים</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">הרשימה שממנה לקוחות ומרצים בוחרים. שום דבר לא נמחק, וכל שינוי אפשר להחזיר.</p>
        </div>
        <button type="button" onClick={() => setOpen({ kind: "create" })} className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground hover:bg-primary-hover"><Plus className="h-4 w-4" /> הוספה</button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map(([k, label, match]) => (
            <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`h-10 rounded-lg px-4 text-[14px] font-semibold ${tab === k ? "bg-primary text-primary-foreground" : "border border-border bg-card hover:bg-muted"}`}>
              {label} ({state.values.filter(match).length})
            </button>
          ))}
        </div>
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="חיפוש ערך או נושא" placeholder="חיפוש ערך או נושא" className="h-10 w-full rounded-lg border border-border bg-card pe-3 ps-9 text-[15px] focus:border-primary focus:outline-none" />
        </div>
      </div>

      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {rows.map((v) => {
          const status = valueStatus(v);
          return (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3.5">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="text-[16px] font-bold text-foreground">{v.name}</span>
                  <span className="text-[13px] text-muted-foreground">{v.typeLabel}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold ${CHIP[status.key]}`}>{status.label}</span>
                </p>
                <p className="mt-0.5 text-[14px] text-muted-foreground">{lecturersText(v.lecturerIds.length)} · {inquiriesText(v.inquiries)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {v.hidden ? (
                  <button type="button" disabled={!!busyId} onClick={() => direct(v.id, () => adminHideValue({ data: { id: v.id, hidden: false } }), "הערך חזר לרשימה")} className={ACTION}>{busyId === v.id ? "מחזיר…" : "החזרה לרשימה"}</button>
                ) : [["lecturers", "מרצים"], ["rename", "שינוי שם"], ["merge", "איחוד"], ["hide", "הסתרה"]].map(([kind, label]) => (
                  <button key={kind} type="button" aria-label={`${label}: ${v.name}`} onClick={() => setOpen({ kind, value: v })} className={ACTION}>{label}</button>
                ))}
              </div>
            </li>
          );
        })}
        {!rows.length && <li className="p-6 text-center text-[15px] text-muted-foreground">{q ? "לא נמצא ערך בשם הזה" : "אין כאן ערכים"}</li>}
      </ul>

      <ValueHistory history={state.history} busyId={busyId} onUndo={(h) => direct(h.id, () => adminUndoValueChange({ data: { changeId: h.id } }), "השינוי הוחזר")} />
      {open && <ValueDialogs open={open} values={state.values} lecturers={state.lecturers} apply={apply} onClose={() => setOpen(null)} />}
    </div>
  );
}
