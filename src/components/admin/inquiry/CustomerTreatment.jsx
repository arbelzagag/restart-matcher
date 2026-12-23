import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus } from "lucide-react";
import { listInquiryActivities } from "@/lib/activity-fns";
import { ACTIVITY_TYPES, OUTCOMES, labelOf, currentStateOf, changesState, fmtNaive } from "@/lib/customer-activity";
import { fmtDateTime, toDate } from "@/lib/treatment-history";
import TreatmentTimeline from "./TreatmentTimeline";
import TreatmentStatus from "./TreatmentStatus";
import FollowupRow from "./FollowupRow";
import ActivityForm from "./ActivityForm";

// כותרת: תוצאת הטיפול. הערה פנימית — ״הערה פנימית״; פעולה בלי שינוי במצב — סוג הפעולה עצמו.
// שורת משנה: סוג הפעולה (כשאינו הכותרת) ומי תיעד.
const activityEvent = (a) => {
  const note = a.activity_type === "internal_note";
  const outcome = changesState(a) ? labelOf(OUTCOMES, a.outcome) : "";
  const type = labelOf(ACTIVITY_TYPES, a.activity_type);
  return {
    key: a.id,
    at: a.created_date,
    when: fmtDateTime(a.created_date),
    title: note ? "הערה פנימית" : outcome || type,
    meta: [outcome && type, a.author_name].filter(Boolean).join(" · "),
    detail: a.summary,
    followup: a.followup_at ? `נקבע מעקב · ${fmtNaive(a.followup_at)}${a.followup_action ? ` · ${a.followup_action}` : ""}` : "",
  };
};

// קשר עם הלקוח: מצב הטיפול, המעקב הפעיל, היסטוריית הטיפול עם תיעוד חדש, וסיכום השיחה הקיים.
export default function CustomerTreatment({ opportunityId, stage = 1, events = [], children }) {
  const [adding, setAdding] = useState(false);
  const listFn = useServerFn(listInquiryActivities);
  const { data, isLoading } = useQuery({
    queryKey: ["inquiry-activities", opportunityId],
    queryFn: () => listFn({ data: { id: opportunityId } }),
    enabled: !!opportunityId,
  });
  if (!opportunityId) return <div>{children}</div>;

  const activities = data?.activities || [];
  const timeline = [...activities.map(activityEvent), ...events].sort((a, b) => toDate(b.at) - toDate(a.at));

  return (
    <div className="space-y-3">
      <TreatmentStatus state={currentStateOf(activities)} stage={stage} loading={isLoading} />
      <FollowupRow opportunityId={opportunityId} followup={data?.followup} />

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <p className="text-[12px] font-semibold text-muted-foreground">היסטוריית טיפול</p>
          {!adding && (
            <button type="button" onClick={() => setAdding(true)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12.5px] font-bold text-primary transition-colors hover:bg-accent">
              <Plus className="h-3.5 w-3.5" /> תיעוד חדש
            </button>
          )}
        </div>
        {adding && (
          <div className="mb-2.5">
            <ActivityForm opportunityId={opportunityId} activeFollowup={data?.followup} canClose={stage <= 2} onDone={() => setAdding(false)} />
          </div>
        )}
        <TreatmentTimeline events={timeline} />
      </div>

      <div className="border-t border-border/60 pt-2.5">{children}</div>
    </div>
  );
}