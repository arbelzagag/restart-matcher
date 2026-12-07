import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, UserCheck } from "lucide-react";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { ConfirmationSendDialog } from "@/components/admin/profile/ConfirmationSendDialog";
import LectureSummaryRow from "./LectureSummaryRow";
import LecturerThumb from "./LecturerThumb";
import { PreferredMark } from "./LecturerMarks";

// אזור השיבוץ: המרצה שנבחר, או המרצים שאישרו זמינות ומחכים להחלטה.
// מרצה שאישר זמינות מופיע כאן בלבד — לא ברשימת המועמדים.
export default function AssignmentSection({ opportunity: o, stageNum }) {
  const { lecturers, updateOpportunity, reload } = useOpportunityStore();
  const [pick, setPick] = useState(null);
  const [busy, setBusy] = useState(false);
  const byId = (id) => lecturers.find((l) => l.id === id);
  const nameOf = (id) => byId(id)?.name || "מרצה";
  const approved = (o.invited || []).filter((r) => r.status === "approved" && r.sendStatus !== "draft");
  const preferred = new Set(o.preferred || []);
  const title = stageNum >= 6 ? "סיכום ההרצאה" : stageNum >= 5 ? "ההרצאה מתוכננת" : "שיבוץ מרצה";
  const release = async () => {
    setBusy(true);
    await updateOpportunity(o.id, { lecturer: "", status: "ממתין לתשובות" });
    setBusy(false);
  };

  return (
    <section id="assign" className="scroll-mt-6 rounded-2xl border border-board-match/30 bg-board-match-soft/60 p-4 md:p-5">
      <div>
        <h2 className="flex items-center gap-2 text-[18px] font-bold text-board-match">
          <span aria-hidden="true" className="h-4 w-[3px] rounded-full bg-board-match" />
          {title}
        </h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          {o.lecturer
            ? "המרצה שנבחר להרצאה"
            : approved.length
            ? "המרצים האלה אישרו זמינות — בוחרים אחד ומשבצים"
            : "כאן יופיעו המרצים שיאשרו זמינות, ומכאן משבצים"}
        </p>
      </div>

      <div className="mt-3 rounded-xl bg-card px-3.5">
        {o.lecturer ? (
          <div className="flex items-center justify-between gap-4 py-3">
            <div className="flex items-center gap-2.5">
              <LecturerThumb lecturer={byId(o.lecturer)} />
              <div>
                <Link
                  to="/lecturers/$lecturerId"
                  params={{ lecturerId: o.lecturer }}
                  className="text-[15px] font-semibold text-foreground hover:text-primary"
                >
                  {nameOf(o.lecturer)}
                </Link>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-board-match">
                  <UserCheck className="h-3 w-3" /> נבחר לשיבוץ
                  {preferred.has(o.lecturer) && <PreferredMark />}
                </div>
              </div>
            </div>
            {stageNum < 6 && (
              <button
                type="button"
                onClick={release}
                disabled={busy}
                className="text-[13px] font-semibold text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "החלפת מרצה"}
              </button>
            )}
          </div>
        ) : approved.length ? (
          <div>
            <div className="flex items-center gap-2 pb-1 pt-3">
              <span className="h-1.5 w-1.5 rounded-full bg-[hsl(144_56%_34%)]" />
              <h3 className="text-[13px] font-bold text-[hsl(144_56%_27%)]">אישרו זמינות</h3>
              <span className="rounded-full bg-[hsl(144_45%_92%)] px-1.5 text-[11px] font-bold text-[hsl(144_56%_27%)]">
                {approved.length}
              </span>
            </div>
            <div className="divide-y divide-border/60">
              {approved.map((r) => (
                <div key={r.lecturerId} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <LecturerThumb lecturer={byId(r.lecturerId)} />
                    <span className="truncate text-[15px] font-semibold text-foreground">{nameOf(r.lecturerId)}</span>
                    {preferred.has(r.lecturerId) && <PreferredMark />}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPick(r.lecturerId)}
                    className="btn-primary h-8 shrink-0 px-3.5 text-[13px]"
                  >
                    שיבוץ להרצאה
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="py-4 text-[13px] text-muted-foreground">עדיין אין מרצה שאישר זמינות</p>
        )}
        {o.opStatus === "completed" && <LectureSummaryRow opportunity={o} />}
      </div>

      <ConfirmationSendDialog opportunity={o} lecturerId={pick} open={!!pick} onClose={() => setPick(null)} onConfirm={reload} />
    </section>
  );
}