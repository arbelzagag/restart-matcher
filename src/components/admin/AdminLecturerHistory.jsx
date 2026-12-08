import { useEffect, useState } from "react";
import { History, Loader2 } from "lucide-react";
import { adminLoadLecturerHistory } from "@/lib/view-fns";
import { LecturerHistoryPanel } from "@/components/lecturer/LecturerHistoryPanel";

export function AdminLecturerHistory({ lecturerId }) {
  const [items, setItems] = useState(null);

  useEffect(() => {
    let alive = true;
    setItems(null);
    adminLoadLecturerHistory({ data: { lecturerId } })
      .then((rows) => { if (alive) setItems(rows || []); })
      .catch(() => { if (alive) setItems([]); });
    return () => { alive = false; };
  }, [lecturerId]);

  return (
    <div className="lp-card lp-card-d3 rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8">
      <div className="mb-5 flex items-center gap-3">
        <History className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-bold text-foreground">היסטוריית הרצאות</h2>
      </div>

      {!items ? (
        <div className="flex items-center justify-center py-10 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" /><span className="mr-2 text-sm">טוען…</span>
        </div>
      ) : (
        <LecturerHistoryPanel lectures={items} showFee />
      )}
    </div>
  );
}

export default AdminLecturerHistory;