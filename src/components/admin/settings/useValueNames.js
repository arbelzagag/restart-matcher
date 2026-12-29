import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { adminValueNames } from "@/lib/values-admin-fns";

// מזהה ← שם, לכל הערכים כולל מוסתרים.
export function useValueNames() {
  const { data } = useQuery({ queryKey: ["value-names"], queryFn: () => adminValueNames(), staleTime: 5 * 60 * 1000 });
  return useMemo(() => new Map((data || []).map((v) => [v.id, v.name])), [data]);
}
