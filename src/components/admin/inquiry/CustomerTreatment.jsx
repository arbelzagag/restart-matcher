import { useState } from "react";
import { useSearch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listInquiryActivities } from "@/lib/activity-fns";
import { ACTIVITY_TYPES, OUTCOMES, labelOf, currentStateOf, changesState, fmtNaive } from "@/lib/customer-activity";
import { fmtDateTime, toDate } from "@/lib/treatment-history";
import TreatmentTimeline from "./TreatmentTimeline";
import ActivityForm from "./ActivityForm";
import ActivityEditor from "./ActivityEditor";
import EntryReminder, { useRemoveReminder } from "./EntryReminder";

// תיעוד שתוקן אחרי שנשמר — יותר מדקה בין היצירה לעדכון האחרון.
const wasEdited = (a) => toDate(a.updated_date) - toDate(a.created_date) > 60_000;

// כותרת: תוצאת הטיפול. הערה פנימית — ״הערה פנימית״; פעולה בלי שינוי במצב — סוג הפעולה עצמו.
// שורת משנה: מי תיעד, ו״נערך״ כשתוקן.
const activityEvent = (a) => {
  const note = a.activity_type === "internal_note";
  const outcome = changesState(a) ? labelOf(OUTCOMES, a.outcome) : "";
  const type = labelOf(ACTIVITY_TYPES, a.activity_type);
  return {
    key: a.id,
    at: a.created_date,
    // שעה · שם רק כשכתב מישהו אחר · ״נערך״. ריחוף על השורה — מי כתב, מתי, ומי ערך.
    when: fmtDateTime(a.created_date),
    author: a.author_name || "",
    authorMine: a.mine,
    whenTitle: [a.author_name, fmtDateTime(a.created_date), a.edited && `נערך ע״י ${a.edited.by || "—"} · ${fmtNaive(a.edited.at)}`].filter(Boolean).join(" · "),
    title: note ? "הערה פנימית" : outcome || type,
    // נערך — עם השם רק כשערך מישהו אחר. תיקון ישן בלי רישום ביומן — רק ״נערך״.
    edited: a.edited || wasEdited(a) ? "נערך" : "",
    editedBy: a.edited?.by || "",
    editedMine: !!a.edited?.mine,
    activity: a,
    detail: a.summary,
    // מעקב שתיאורו הוא העדכון עצמו — מציגים רק את המועד.
    followup: a.followup_at ? `תזכורת · ${fmtNaive(a.followup_at)}` : "",
  };
};

const useActivities = (opportunityId) => {
  const listFn = useServerFn(listInquiryActivities);
  return useQuery({
    queryKey: ["inquiry-activities", opportunityId],
    queryFn: () => listFn({ data: { id: opportunityId } }),
    enabled: !!opportunityId,
  });
};
const timelineOf = (activities, events) => [...activities.map(activityEvent), ...events].sort((a, b) => toDate(b.at) - toDate(a.at));

// הכרטיס סגור: העדכון האחרון בלבד — מה קרה, מתי, והתוכן בשתי שורות. תזכורת שנקבעה עליו מוצגת מתחתיו.
export function TreatmentPreview({ opportunityId, events = [] }) {
  const { data } = useActivities(opportunityId);
  const last = timelineOf(data?.activities || [], events)[0];
  if (!last) return <p className="pb-3 pe-4 ps-10 text-[12.5px] text-muted-foreground">עדיין אין עדכונים</p>;
  return (
    <div className="pb-3 pe-4 ps-10 text-[12.5px] leading-snug">
      <p className="flex flex-wrap items-baseline gap-x-1.5">
        <span className="font-semibold text-foreground">{last.title}</span>
        <span className="tabular-nums text-muted-foreground">{last.when}</span>
      </p>
      {last.detail && <p className="mt-0.5 line-clamp-2 text-muted-foreground [overflow-wrap:anywhere]">{last.detail}</p>}
      {last.followup && <p className="mt-0.5 tabular-nums text-muted-foreground">{last.followup}</p>}
    </div>
  );
}

// קשר עם הלקוח: מצב הטיפול, המעקב הפעיל, היסטוריית הטיפול עם תיעוד חדש, וסיכום השיחה הקיים.
export default function CustomerTreatment({ opportunityId, stage = 1, events = [], children }) {
  const [editingKey, setEditingKey] = useState(null);
  // הגעה מ״תיעוד״ בלוח הראשי — העדכון נפתח מיד לכתיבה.
  const wantsLog = !!useSearch({ strict: false })?.log;
  const removeReminder = useRemoveReminder(opportunityId);
  const { data, isLoading } = useActivities(opportunityId);
  if (!opportunityId) return <div>{children}</div>;

  const activities = data?.activities || [];
  const timeline = timelineOf(activities, events);

  return (
    <div className="space-y-3">
      {/* רק היסטוריית הטיפול: תיבות ״מצב הטיפול״ ו״מעקב״ הוסרו — המצב והתזכורת מופיעים על התיעוד עצמו. */}

      <div>
        <p className="mb-1.5 text-[12px] font-semibold text-muted-foreground">היסטוריית טיפול</p>
        <div className="mb-2.5">
          <ActivityForm opportunityId={opportunityId} activeFollowup={data?.followup} stage={stage} autoOpen={wantsLog && !isLoading} currentOutcome={currentStateOf(activities)?.outcome || ""} />
        </div>
        <TreatmentTimeline
          events={timeline}
          editingKey={editingKey}
          onEdit={setEditingKey}
          renderEditor={(e) => <ActivityEditor activity={e.activity} opportunityId={opportunityId} onDone={() => setEditingKey(null)} ended={stage >= 6} />}
          renderReminder={(e, trigger) => <EntryReminder activity={e.activity} opportunityId={opportunityId} trigger={trigger} />}
          onRemoveReminder={(e) => removeReminder(e.activity)}
        />
      </div>

      <div className="border-t border-border/60 pt-2.5">{children}</div>
    </div>
  );
}