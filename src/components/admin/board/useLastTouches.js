import { useMemo } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { adminLastTouches } from "@/lib/last-touch-fns";
import { STALE_DAYS } from "@/lib/board-cards";

// מועד הטיפול האחרון בפניות של שלבים 1–4. עד שהנתון נטען (או אם נכשל) — undefined, והלוח לא מציג סימון.
export function useLastTouches(opps) {
  const load = useServerFn(adminLastTouches);
  const ids = useMemo(() => opps.filter((o) => STALE_DAYS[o.status]).map((o) => String(o.id)).sort().slice(0, 500), [opps]);
  const { data } = useQuery({
    queryKey: ["board-last-touches", ids],
    queryFn: () => load({ data: { ids } }),
    enabled: ids.length > 0,
    placeholderData: (prev) => prev,
    refetchOnMount: "always",
  });
  return data;
}
