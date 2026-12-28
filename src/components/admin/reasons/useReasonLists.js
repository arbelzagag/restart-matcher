import { useQuery } from "@tanstack/react-query";
import { getReasonLists } from "@/lib/settings-fns";
import { REASON_LISTS, activeReasons, sanitizeReasons } from "@/lib/answer-reasons";

// רשימות הסיבות מההגדרות. עד שנטענו (או אם הטעינה נכשלה) — ברירת המחדל, כדי שהחלון לא ייתקע.
export default function useReasonLists() {
  const { data } = useQuery({ queryKey: ["reason-lists"], queryFn: () => getReasonLists(), staleTime: 5 * 60_000 });
  const of = (kind) => activeReasons(data?.[kind] || sanitizeReasons(kind, REASON_LISTS[kind].defaults));
  return { decline: of("decline_reasons"), dateChange: of("date_change_reasons") };
}
