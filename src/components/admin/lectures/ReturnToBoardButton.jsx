import { useState } from "react";
import { Loader2, Undo2 } from "lucide-react";
import { useClientPaid } from "@/components/admin/useClientPaid";

// ברשימת ״הושלמו״: מבטל את סימון התשלום (או ״סיום הטיפול״), והפנייה חוזרת ל״הרצאות שהתקיימו״ בלוח.
export default function ReturnToBoardButton({ opportunityId, org }) {
  const { reopen } = useClientPaid();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      aria-label={`החזרה ללוח${org ? ` של ${org}` : ""}`}
      onClick={async () => {
        setBusy(true);
        await reopen(opportunityId);
        setBusy(false);
      }}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-board-line bg-card px-3 text-[12.5px] font-semibold text-board-ink transition-colors hover:border-primary/40 hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60"
    >
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Undo2 className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />}
      החזרה ללוח
    </button>
  );
}
