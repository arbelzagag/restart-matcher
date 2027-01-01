import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminSetActivityFollowup, adminClearActivityFollowup } from "@/lib/activity-fns";
import { fmtNaive } from "@/lib/customer-activity";
import { useOpportunityStore } from "@/lib/opportunityStore";
import ReminderButton, { followupDate } from "./ReminderButton";
import { actionErrorText } from "@/lib/action-error";

const NONE = { choice: "none", date: "", time: "09:00" };

// תזכורת על תיעוד קיים — הפעמון שבמעבר עכבר. אותו תפריט כמו בתיבת הכתיבה.
// כשכבר יש תזכורת פעילה בפנייה — שואלים לפני שמחליפים.
export default function EntryReminder({ activity, opportunityId, trigger }) {
  const [value, setValue] = useState(NONE);
  const setFn = useServerFn(adminSetActivityFollowup);
  const qc = useQueryClient();
  const { reload } = useOpportunityStore();

  const save = async (when, replace = false) => {
    const res = await setFn({ data: { activityId: activity.id, ...when, ...(replace ? { replace } : {}) } }).catch((e) => ({ ok: false, errors: { _form: actionErrorText(e) } }));
    if (res?.conflict) {
      toast(`כבר יש תזכורת פעילה · ${fmtNaive(res.conflict.at)}`, { action: { label: "להחליף", onClick: () => save(when, true) } });
      return;
    }
    if (!res?.ok) return toast.error(Object.values(res?.errors || {})[0] || "התזכורת לא נשמרה");
    await qc.invalidateQueries({ queryKey: ["inquiry-activities", opportunityId] });
    reload?.();
    toast.success(`נקבעה תזכורת · ${fmtNaive(`${when.date}T${when.time}:00`)}`);
  };

  const onChange = (v) => {
    setValue(NONE);
    const when = followupDate(v);
    if (when) save(when);
  };

  return <ReminderButton value={value} onChange={onChange} trigger={trigger} />;
}

// הסרת התזכורת מתיעוד — ה-✕ על התגית ו״הסרת התזכורת״ בעריכה.
export function useRemoveReminder(opportunityId) {
  const clearFn = useServerFn(adminClearActivityFollowup);
  const qc = useQueryClient();
  const { reload } = useOpportunityStore();
  return async (activity) => {
    const res = await clearFn({ data: { activityId: activity.id } }).catch((e) => ({ ok: false, errors: { _form: actionErrorText(e) } }));
    if (!res?.ok) { toast.error(Object.values(res?.errors || {})[0] || "התזכורת לא הוסרה"); return false; }
    await qc.invalidateQueries({ queryKey: ["inquiry-activities", opportunityId] });
    reload?.();
    toast.success("התזכורת הוסרה");
    return true;
  };
}
