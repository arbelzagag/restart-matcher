// תפריט שלוש נקודות בכותרת של רשומה (פנייה, כרטיס לקוח, פרופיל מרצה). למנהל בלבד — העמודים האלה כבר מוגנים למנהל.
// links: קישורים פנימיים במערכת (למשל ״כרטיס הלקוח״). אחריהם — ״פתיחה ב-Monday״ לכל בורד שהרשומה מסונכרנת אליו.
// הקישורים ל-Monday נטענים רק כשפותחים את התפריט (מזיכרון הסנכרון בשרת), ונפתחים בלשונית חדשה.
// רשומה בלי פריט מקושר — שורה אפורה ״לא מקושר ב-Monday״, כדי שיהיה ברור שהסנכרון עוד לא קישר אותה.
// איש הקשר (בפנייה ובכרטיס הלקוח, כשבורד אנשי הקשר פתוח) — עם שמו בשורה שנייה.
// sync (בפנייה, 28.12): "סנכרון עם Monday" בראש הקישורים, ומתחתיו מתי סונכרן לאחרונה. { start, busy } — useMondayRecordSync.
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { EllipsisVertical, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { mondayRecordLinks } from "@/lib/monday-auto-fns";
import { lastSyncedAt, syncedText } from "@/lib/inquiry-attention";
import { cn } from "@/lib/utils";

const itemClass = "flex items-center justify-between gap-3 text-[13.5px]";

export default function RecordMenu({ entity, id, links = [], sync = null, className }) {
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["monday-record-links", entity, id],
    queryFn: () => mondayRecordLinks({ data: { entity, id } }),
    enabled: open && Boolean(id),
    staleTime: 60_000,
  });
  const boards = data?.links || [];
  const last = lastSyncedAt(boards);
  // בורד אחד (לקוח, מרצה) — ״פתיחה ב-Monday״; כמה בורדים (פנייה) — עם שם הבורד.
  const labelOf = (b) => (boards.length > 1 ? `פתיחה ב-Monday · ${b.label}` : "פתיחה ב-Monday");
  const noteOf = (b) => (b.error ? "הקישור לא נטען" : b.none ? "אין איש קשר ברשומה" : [b.name, "לא מקושר ב-Monday"].filter(Boolean).join(" · "));

  return (
    <DropdownMenu dir="rtl" open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="פעולות נוספות"
          title="פעולות נוספות"
          className={cn(
            "grid h-8 w-8 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
        >
          <EllipsisVertical className="h-4 w-4" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {links.map((l) => (
          <DropdownMenuItem key={l.label} asChild className={itemClass}>
            <Link to={l.to} params={l.params}>
              {l.label}
              {l.icon && <l.icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />}
            </Link>
          </DropdownMenuItem>
        ))}
        {links.length > 0 && <DropdownMenuSeparator />}
        {sync && (
          <DropdownMenuItem onSelect={() => sync.start()} disabled={sync.busy} className={itemClass}>
            <span className="flex min-w-0 flex-col">
              <span>{sync.busy ? "מסנכרן עם Monday…" : "סנכרון עם Monday"}</span>
              {last && <span className="text-[12px] text-muted-foreground">סונכרן לאחרונה: {syncedText(last)}</span>}
            </span>
            {sync.busy ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            )}
          </DropdownMenuItem>
        )}
        {isLoading && (
          <DropdownMenuLabel className="flex items-center gap-2 text-[12.5px] font-normal text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> טוען קישורים ל-Monday…
          </DropdownMenuLabel>
        )}
        {isError && <DropdownMenuLabel className="text-[12.5px] font-normal text-muted-foreground">הקישורים ל-Monday לא נטענו</DropdownMenuLabel>}
        {boards.map((b) =>
          b.url ? (
            <DropdownMenuItem key={b.key} asChild className={itemClass}>
              <a href={b.url} target="_blank" rel="noreferrer">
                <span className="flex min-w-0 flex-col">
                  <span>{labelOf(b)}</span>
                  {b.name && <span className="truncate text-[12px] text-muted-foreground">{b.name}</span>}
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </a>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem key={b.key} disabled className={cn(itemClass, "flex-col items-start gap-0")}>
              <span>{labelOf(b)}</span>
              <span className="text-[12px] text-muted-foreground">{noteOf(b)}</span>
            </DropdownMenuItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
