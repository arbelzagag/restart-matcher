import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, UserCheck } from "lucide-react";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { rankLecturers, ELIGIBLE_STAGES } from "@/lib/lecturer-ranking";
import { approvalValid } from "@/lib/approval-validity";
import { ConfirmationSendDialog } from "@/components/admin/profile/ConfirmationSendDialog";
import LecturerThumb from "./LecturerThumb";
import { PreferredMark } from "./LecturerMarks";
import ApprovedLecturerRow from "./ApprovedLecturerRow";

// כותרת אזור השיבוץ — מוצגת בשורת הכותרות של מרחב העבודה.
export const assignmentTitle = (stageNum) => (stageNum >= 6 ? "סיכום ההרצאה" : stageNum >= 5 ? "ההרצאה מתוכננת" : "שיבוץ מרצה");

// אזור השיבוץ: המרצה שנבחר, או המרצים שאישרו זמינות ומחכים להחלטה — אישור תקף קודם.
// editor — הטופס ושמירת הפנייה, להשלמת פרטים מתוך חלון השיבוץ.
export default function AssignmentSection({ opportunity: o, stageNum, valueNames = [], editor }) {
  const { lecturers, updateOpportunity, reload } = useOpportunityStore();
  const [pick, setPick] = useState(null);
  const [busy, setBusy] = useState(false);
  const byId = (id) => lecturers.find((l) => l.id === id);
  const nameOf = (id) => byId(id)?.name || "מרצה";
  const preferred = new Set(o.preferred || []);
  const approved = (o.invited || [])
    .filter((r) => r.status === "approved" && r.sendStatus !== "draft")
    .map((r) => ({ invite: r, valid: approvalValid(r, o) }))
    .sort((a, b) => Number(b.valid) - Number(a.valid));
  // נתוני ההתאמה הקיימים (אותו דירוג) — לעזרה בבחירה בין מי שאישרו.
  const eligible = lecturers.filter((l) => ELIGIBLE_STAGES.includes(l.stageKey));
  const ranks = new Map(
    rankLecturers(approved.map((a) => byId(a.invite.lecturerId)).filter(Boolean), valueNames, eligible).map((r) => [r.lecturer.id, r])
  );
  const release = async () => {
    setBusy(true);
    await updateOpportunity(o.id, { lecturer: "", status: "ממתין לתשובות" });
    setBusy(false);
  };

  return (
    <section id="assign" className="scroll-mt-6 rounded-2xl border border-board-match/30 bg-board-match-soft/60 p-4 md:p-5">
      <p className="text-[13px] text-muted-foreground">
        {o.lecturer
          ? "המרצה שנבחר להרצאה"
          : approved.length
          ? "המרצים האלה אישרו זמינות — בוחרים אחד ומשבצים"
          : "כאן יופיעו המרצים שיאשרו זמינות, ומכאן משבצים"}
      </p>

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
              {approved.map(({ invite, valid }) => (
                <ApprovedLecturerRow
                  key={invite.lecturerId}
                  lecturer={byId(invite.lecturerId)}
                  invite={invite}
                  preferred={preferred.has(invite.lecturerId)}
                  rank={ranks.get(invite.lecturerId)}
                  valid={valid}
                  onAssign={() => setPick(invite.lecturerId)}
                />
              ))}
            </div>
          </div>
        ) : (
          <p className="py-4 text-[13px] text-muted-foreground">עדיין אין מרצה שאישר זמינות</p>
        )}
      </div>

      <ConfirmationSendDialog opportunity={o} lecturerId={pick} open={!!pick} editor={editor} onClose={() => setPick(null)} onConfirm={reload} />
    </section>
  );
}