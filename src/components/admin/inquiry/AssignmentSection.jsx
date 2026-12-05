import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, UserCheck } from "lucide-react";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { ConfirmationSendDialog } from "@/components/admin/profile/ConfirmationSendDialog";
import LectureSummaryRow from "./LectureSummaryRow";

// שיבוץ — באותה שפה של רשימת הבירור: המרצה המשובץ, או מי שאישרו זמינות ומחכים להחלטה.
export default function AssignmentSection({ opportunity: o, stageNum }) {
  const { lecturers, updateOpportunity, reload } = useOpportunityStore();
  const [pick, setPick] = useState(null);
  const [busy, setBusy] = useState(false);
  const nameOf = (id) => lecturers.find((l) => l.id === id)?.name || "מרצה";
  const approved = (o.invited || []).filter((r) => r.status === "approved");
  const release = async () => {
    setBusy(true);
    await updateOpportunity(o.id, { lecturer: "", status: "ממתין לתשובות" });
    setBusy(false);
  };

  return (
    <section id="assign" className="scroll-mt-6 rounded-2xl border border-primary/25 bg-accent/50 p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[22px] font-bold text-foreground">שיבוץ מרצה</h2>
          <p className="mt-1 text-[14px] text-muted-foreground">
            {o.lecturer ? "המרצה שנבחר להרצאה." : approved.length ? "המרצים האלה אישרו זמינות. בוחרים אחד ומשבצים." : "כאן יופיעו המרצים שיאשרו זמינות, ומכאן משבצים."}
          </p>
        </div>
        {!o.lecturer && approved.length > 0 && (
          <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-[13px] font-semibold text-primary-foreground">{approved.length} אישרו</span>
        )}
      </div>
      <div className="mt-4 divide-y divide-border/60 rounded-xl bg-card px-4">
        {o.lecturer ? (
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground"><UserCheck className="h-4 w-4" /></span>
              <div>
                <Link to="/lecturers/$lecturerId" params={{ lecturerId: o.lecturer }} className="text-[16px] font-semibold text-foreground hover:text-primary">{nameOf(o.lecturer)}</Link>
                <div className="text-[12px] text-primary">שובץ</div>
              </div>
            </div>
            {stageNum < 6 && (
              <button type="button" onClick={release} disabled={busy} className="text-[13px] font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "החלפת מרצה"}
              </button>
            )}
          </div>
        ) : approved.length ? (
          approved.map((r) => (
            <div key={r.lecturerId} className="flex items-center justify-between gap-4 py-4">
              <span className="text-[16px] font-semibold text-foreground">{nameOf(r.lecturerId)}</span>
              <button type="button" onClick={() => setPick(r.lecturerId)} className="btn-primary h-9 px-4 text-[14px]">שיבוץ להרצאה</button>
            </div>
          ))
        ) : (
          <p className="py-5 text-[13px] text-muted-foreground">עדיין אין מרצה שאישר זמינות.</p>
        )}
        {o.opStatus === "completed" && <LectureSummaryRow opportunity={o} />}
      </div>
      <ConfirmationSendDialog opportunity={o} lecturerId={pick} open={!!pick} onClose={() => setPick(null)} onConfirm={reload} />
    </section>
  );
}