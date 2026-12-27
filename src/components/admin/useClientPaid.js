import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { adminSetClientPaid } from "@/lib/client-paid-fns";

const UNDO_MS = 8000;
const UNDO_STYLE = { height: 28, padding: "0 12px", borderRadius: 9999, background: "hsl(var(--accent))", color: "hsl(var(--accent-foreground))", fontWeight: 600 };

// סימון ״הלקוח שילם״ / ״סיום טיפול״, וחזרה ללוח. אחרי כל פעולה הלוח ורשימת ״הושלמו״ נטענים מחדש.
export function useClientPaid() {
  const { reload } = useOpportunityStore();
  const queryClient = useQueryClient();
  const setPaid = useServerFn(adminSetClientPaid);

  const save = async (data, failTitle) => {
    const res = await setPaid({ data }).catch(() => ({ ok: false, errors: { _form: "בדקו את החיבור ונסו שוב" } }));
    if (!res?.ok) {
      toast.error(failTitle, { description: Object.values(res?.errors || {})[0] });
      return { ok: false };
    }
    // כשל ברענון לא אומר שהסימון נכשל — הנתונים יתעדכנו בטעינה הבאה.
    await Promise.all([reload().catch(() => null), queryClient.invalidateQueries({ queryKey: ["lectures"] }),
      queryClient.invalidateQueries({ queryKey: ["client-paid-at", data.id] })]);
    return res;
  };

  const reopen = async (id, restoreTo) => {
    const res = await save({ id: String(id), closed: false, ...(restoreTo ? { restoreTo } : {}) }, "הפנייה לא חזרה ללוח");
    if (res.ok) toast.success("הפנייה חזרה ללוח");
    return res;
  };

  const close = async (id, { free = false } = {}) => {
    const res = await save({ id: String(id), closed: true }, "הסימון לא נשמר");
    if (res.ok) {
      const restoreTo = ["pending", "invoiced", "not_required"].includes(res.previous) ? res.previous : undefined;
      toast.success(free ? "הטיפול הסתיים · הפנייה הושלמה" : "סומן שהלקוח שילם · הפנייה הושלמה", {
        duration: UNDO_MS,
        actionButtonStyle: UNDO_STYLE,
        action: { label: "ביטול", onClick: () => reopen(id, restoreTo) },
      });
    }
    return res;
  };

  return { close, reopen };
}
