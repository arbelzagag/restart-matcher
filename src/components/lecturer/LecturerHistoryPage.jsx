import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { listMyLectureHistory } from "@/lib/view-fns";
import { PageShell } from "@/components/PageShell";
import { LecturerHistoryPanel } from "@/components/lecturer/LecturerHistoryPanel";

export function LecturerHistoryPage() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    listMyLectureHistory().then((rows) => setItems(rows || []));
  }, []);

  if (!items) {
    return (
      <PageShell title="היסטוריית הרצאות">
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /><span className="mr-2 text-sm">טוען…</span>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="היסטוריית הרצאות" subtitle="כל ההרצאות שלך — מה שהתקיים, מה שבוטל ומה שמתוכנן">
      <LecturerHistoryPanel lectures={items} />
    </PageShell>
  );
}

export default LecturerHistoryPage;