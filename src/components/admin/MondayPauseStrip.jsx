// ── פס למנהל, מעל כל מסך, כל עוד הסנכרון עם Monday מושבת (כולו או בורד אחד) — כדי שלא יישאר מושבת בטעות. ──
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PauseCircle } from "lucide-react";
import { getMondayPause } from "@/lib/monday-status-fns";
import { syncedText } from "@/lib/monday/sync-problem";

export default function MondayPauseStrip() {
  const { data } = useQuery({ queryKey: ["monday-pause"], queryFn: () => getMondayPause(), staleTime: 60_000, refetchOnWindowFocus: true, retry: false });
  if (!data?.all && !data?.boards?.length) return null;
  const text = data.all ? `הסנכרון עם Monday מושבת מאז ${syncedText(data.at)}${data.name ? ` (${data.name})` : ""}` : `הסנכרון עם Monday מושבת בבורדים: ${data.boards.join(", ")}`;
  return (
    // ריווח משמאל במחשב: פעמון ההתראות צף שם (AppLayout).
    <div dir="rtl" role="status" className="flex flex-wrap items-center gap-x-3 gap-y-0.5 bg-amber-100 px-4 py-2 text-[13.5px] text-amber-950 lg:pl-24">
      <span className="flex items-center gap-2 font-semibold">
        <PauseCircle className="size-4 shrink-0" aria-hidden />
        {text}
      </span>
      <Link to="/settings/monday" className="font-semibold underline underline-offset-2">למצב הסנכרון</Link>
    </div>
  );
}
