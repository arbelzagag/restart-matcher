// סנכרון מאגר המרצים עם הבורד במאנדי + קישור ישיר לבורד.
import { useState } from "react";
import { RefreshCw, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { syncLecturersWithMonday } from "@/lib/monday-fns";
import { LECTURERS_BOARD_URL } from "@/lib/monday/boards";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { markMondaySynced } from "@/lib/monday-catch-up";

function summaryOf({ pulled, pushed }) {
  const parts = [];
  if (pulled.created) parts.push(`${pulled.created} מרצים חדשים ממאנדי`);
  if (pulled.updated) parts.push(`${pulled.updated} עודכנו ממאנדי`);
  if (pulled.linked) parts.push(`${pulled.linked} קושרו לפריט קיים`);
  if (pushed.created) parts.push(`${pushed.created} נכתבו למאנדי`);
  const failed = pulled.failed.length + pushed.failed.length;
  if (failed) parts.push(`${failed} לא סונכרנו`);
  return parts.length ? parts.join(" · ") : "המאגר כבר מעודכן";
}

export default function MondaySyncButton() {
  const [busy, setBusy] = useState(false);
  const { reload } = useOpportunityStore();

  const sync = async () => {
    setBusy(true);
    try {
      // הסנכרון הידני מחבר גם את העדכונים המיידיים מבורד המרצים.
      const result = await syncLecturersWithMonday({ data: { origin: window.location.origin } });
      markMondaySynced("lecturers");
      await reload();
      const failed = [...result.pulled.failed, ...result.pushed.failed];
      if (failed.length) {
        toast.warning("הסנכרון הושלם חלקית", {
          description: `${summaryOf(result)} — ${failed[0].name}: ${failed[0].message}`,
        });
      } else {
        toast.success("המאגר סונכרן עם מאנדי", { description: summaryOf(result) });
      }
    } catch (error) {
      toast.error("הסנכרון נכשל", { description: error?.message || "נסו שוב בעוד רגע" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <button type="button" onClick={sync} disabled={busy} className="btn-ghost">
        <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} />
        {busy ? "מסנכרן…" : "סנכרון עם מאנדי"}
      </button>
      <a
        href={LECTURERS_BOARD_URL}
        target="_blank"
        rel="noreferrer"
        title="פתיחת הבורד במאנדי"
        aria-label="פתיחת הבורד במאנדי"
        className="btn-ghost w-10 px-0"
      >
        <ExternalLink className="h-4 w-4" />
      </a>
    </div>
  );
}