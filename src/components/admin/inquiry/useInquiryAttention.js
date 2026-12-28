// ── "דורש תשומת לב" בפנייה (28.12): אוסף את הפריטים לאייקון שבכותרת. הכללים עצמם — inquiry-attention. ──
// מקורות: מועד הפנייה (כמו התגית שהייתה בכותרת), מצב הסנכרון השמור + "סנכרן עכשיו" בעמוד, איש קשר לבדיקה,
// מועד לשליחה למרצים, והמעקב הפעיל. השאילתות באותם מפתחות כמו התפריט ו"קשר עם הלקוח" — בלי טעינה כפולה.
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listInquiryActivities } from "@/lib/activity-fns";
import { mondayRecordLinks } from "@/lib/monday-auto-fns";
import { useMondayRecordSync } from "@/components/admin/useMondayRecordSync";
import { useClearFollowup } from "./FollowupRow";
import { contactReviewItem, dateItem, dateResendItem, followupItem, israelDay, mondayItem, sortAttention } from "@/lib/inquiry-attention";

export function useInquiryAttention({ opportunity, date, time, stageNum, isNew, closed }) {
  const id = !isNew && opportunity?.id ? String(opportunity.id) : null;
  const sync = useMondayRecordSync(id ? { entity: "Opportunity", id } : null);
  // אותו מפתח כמו "פתיחה ב-Monday" בתפריט (RecordMenu).
  const links = useQuery({
    queryKey: ["monday-record-links", "Opportunity", id],
    queryFn: () => mondayRecordLinks({ data: { entity: "Opportunity", id } }),
    enabled: Boolean(id),
    staleTime: 60_000,
  });
  // אותו מפתח כמו "קשר עם הלקוח" (CustomerTreatment): המעקב הפעיל.
  const listFn = useServerFn(listInquiryActivities);
  const activities = useQuery({
    queryKey: ["inquiry-activities", id],
    queryFn: () => listFn({ data: { id } }),
    enabled: Boolean(id),
  });
  const followup = useClearFollowup(id);

  const items = useMemo(
    () =>
      sortAttention([
        dateItem({ date, time, stageNum, isNew, closed }),
        id ? mondayItem({ links: links.data?.links || [], run: sync.run }) : null,
        id ? contactReviewItem(opportunity) : null,
        // כמו אזור המרצים בפנייה (lecturersBlock): לפני שיבוץ, בפנייה פתוחה.
        dateResendItem({ opportunity, shown: Boolean(id) && !closed && stageNum <= 4 && !opportunity?.lecturer }),
        id ? followupItem(activities.data?.followup, israelDay()) : null,
      ]),
    [date, time, stageNum, isNew, closed, id, links.data, sync.run, opportunity, activities.data],
  );

  return { items, sync, followup };
}
