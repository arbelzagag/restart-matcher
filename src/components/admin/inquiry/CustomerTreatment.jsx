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
import { adminCan } from "@/lib/admin-policy";
import { isAutoNote } from "@/lib/system-notes";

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
    editable: !isAutoNote(a),
    detail: a.summary,
    // מעקב שתיאורו הוא העדכון עצמו — מציגים רק את המועד.
    followup: a.followup_at ? `תזכורת · ${fmtNaive(a.followup_at)}` : "",
  };
};

// קשר עם הלקוח: מצב הטיפול, המעקב הפעיל, היסטוריית הטיפול עם תיעוד חדש, וסיכום השיחה הקיים.
export default function CustomerTreatment({ opportunityId, stage = 1, events = [], children }) {
  const [editingKey, setEditingKey] = useState(null);
  // הגעה מ״תיעוד״ בלוח הראשי — העדכון נפתח מיד לכתיבה.
  const wantsLog = !!useSearch({ strict: false })?.log;
  const removeReminder = useRemoveReminder(opportunityId);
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
      {/* רק היסטוריית הטיפול: תיבות ״מצב הטיפול״ ו״מעקב״ הוסרו — המצב והתזכורת מופיעים על התיעוד עצמו. */}

      <div>
        <p className="mb-1.5 text-[12px] font-semibold text-muted-foreground">היסטוריית טיפול</p>
        <div className="mb-2.5">
          <ActivityForm opportunityId={opportunityId} activeFollowup={data?.followup} stage={stage} autoOpen={wantsLog && !isLoading} currentOutcome={currentStateOf(activities)?.outcome || ""} />
        </div>
        <TreatmentTimeline
          events={timeline}
          editingKey={editingKey}
          onEdit={adminCan("editActivity") ? setEditingKey : undefined}
          renderEditor={(e) => <ActivityEditor activity={e.activity} opportunityId={opportunityId} onDone={() => setEditingKey(null)} ended={stage >= 6} />}
          renderReminder={adminCan("changeActivityReminder") ? (e, trigger) => <EntryReminder activity={e.activity} opportunityId={opportunityId} trigger={trigger} /> : undefined}
          onRemoveReminder={adminCan("changeActivityReminder") ? (e) => removeReminder(e.activity) : undefined}
        />
      </div>

      <div className="border-t border-border/60 pt-2.5">{children}</div>
    </div>
  );
}