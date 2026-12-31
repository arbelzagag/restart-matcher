// ── "סנכרון עם Monday · מצב ובעיות" (/settings/monday): השבתה והפעלה, מה לא הסתנכרן, ופריטים חדשים מ-Monday. למנהל בלבד. ──
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MondayFromItemsCard } from "@/components/admin/MondayFromItemsCard";
import MondayPageHeader from "@/components/admin/settings/MondayPageHeader";
import MondayPauseSection from "@/components/admin/settings/MondayPauseSection";
import MondayProblemsSection from "@/components/admin/settings/MondayProblemsSection";
import { getMondayStatus } from "@/lib/monday-status-fns";
import { errorText } from "@/lib/monday/ui-errors";

function Failed({ text }) {
  return (
    <p role="alert" className="flex items-center gap-2 rounded-xl border border-border bg-card p-4 text-[14px] text-destructive">
      <TriangleAlert className="size-4 shrink-0" aria-hidden />
      {text}
    </p>
  );
}

export default function MondayStatusPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["monday-status"], queryFn: () => getMondayStatus(), staleTime: 0, retry: 1 });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["monday-status"] });
    qc.invalidateQueries({ queryKey: ["monday-pause"] });
  };
  const d = q.data;
  const salesPaused = Boolean(d?.pause.ok && (d.pause.all || d.pause.boards.find((b) => b.key === "sales")?.paused));
  return (
    <div className="mx-auto max-w-[1100px] space-y-6 px-5 py-8 md:px-8">
      <MondayPageHeader active="status" />
      <div className="flex justify-end">
        <Button size="sm" variant="ghost" onClick={refresh} disabled={q.isFetching}>
          {q.isFetching ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <RefreshCw className="size-3.5" aria-hidden />}
          רענון
        </Button>
      </div>
      {q.isLoading ? (
        <p role="status" className="flex items-center gap-2 text-[14px] text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          טוען את מצב הסנכרון…
        </p>
      ) : !d ? (
        <Failed text={errorText(q.error)} />
      ) : (
        <>
          {d.pause.ok ? (
            <MondayPauseSection pause={d.pause} counts={d.problems.counts} tick={d.tick} onChanged={refresh} />
          ) : (
            <Failed text={`לא ידוע אם הסנכרון מושבת, ולכן הוא לא רץ. כדאי לרענן. (${d.pause.error})`} />
          )}
          <MondayProblemsSection data={d.problems} pause={d.pause} onChanged={refresh} />
          <MondayFromItemsCard paused={salesPaused} />
        </>
      )}
    </div>
  );
}
