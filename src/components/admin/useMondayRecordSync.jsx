// ── "סנכרון עכשיו" לרשומה אחת — מהחלון של תגית "בעיה בסנכרון", ובתקופת הבדיקות גם מהכפתור שלידה (MondaySyncTag). ──
// הפעולה (syncRecordWithMonday): הרשומות הקשורות, הרשומה עצמה, וההעברה לבורדים האחרים.
// התוצאה: הודעה קופצת עם שורה לכל בורד, ו-run — לשורות שבתגית. הנעילה אחרי לחיצה: useMondaySyncProblem.
import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { syncRecordWithMonday } from "@/lib/monday-auto-fns";
import { errorText } from "@/lib/monday/ui-errors";
import { propagationLine, recordLine } from "@/components/admin/MondaySyncBar";

function Lines({ lines }) {
  if (!lines.length) return null;
  return (
    <ul className="mt-1 space-y-0.5 text-[12.5px]">
      {lines.map((l, i) => (
        <li key={i}>{l}</li>
      ))}
    </ul>
  );
}

// record: { entity, id } או null (פנייה חדשה — אין מה לסנכרן).
export function useMondayRecordSync(record) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState(null);
  // לחיצה כפולה (מהתפריט ומהרשימה) לא מריצה פעמיים.
  const running = useRef(false);
  const entity = record?.entity || null;
  const id = record?.id ? String(record.id) : null;

  const start = useCallback(async () => {
    if (running.current || !entity || !id) return;
    running.current = true;
    setBusy(true);
    const toastId = toast.loading("מסנכרן עם Monday…");
    try {
      const res = await syncRecordWithMonday({ data: { entity, id, origin: window.location.origin } });
      setRun(res);
      const lines = [...(res.boards || []).map(recordLine), propagationLine(res.propagation)].filter(Boolean);
      const failed = (res.boards || []).some((b) => b.status === "failed" || b.unsent) || (res.propagation?.errors?.length || 0) > 0;
      const paused = (res.boards || []).length > 0 && res.boards.every((b) => b.status === "paused");
      const show = failed ? toast.error : paused ? toast.info : toast.success;
      show(failed ? "הסנכרון עם Monday לא הושלם" : paused ? "הסנכרון עם Monday מושבת כרגע" : "הסנכרון עם Monday הסתיים", { id: toastId, duration: 10000, description: <Lines lines={lines} /> });
    } catch (error) {
      const text = errorText(error, { write: true });
      setRun({ error: text });
      toast.error("הסנכרון עם Monday נכשל", { id: toastId, duration: 10000, description: text });
    } finally {
      running.current = false;
      setBusy(false);
      // כמו הכפתור: מה שנמשך מ-Monday מוצג מיד, ומצב הסנכרון (השגיאות) מתעדכן.
      qc.invalidateQueries();
    }
  }, [entity, id, qc]);

  return { start, busy, run };
}
