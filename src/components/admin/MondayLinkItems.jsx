// ── "פתיחה ב-Monday" בתפריט ⋮ של רשומה: שורה לכל בורד שהרשומה מסונכרנת אליו. ──
// משותף לתפריט הפנייה (InquiryMenu) ולתפריט של כרטיס לקוח ומרצה (RecordMenu). בפנייה: מכירות, הרצאות ואיש קשר.
// הקישורים נטענים מזיכרון הסנכרון בשרת, בלי קריאה ל-Monday, ונפתחים בלשונית חדשה.
// רשומה בלי פריט מקושר — שורה אפורה "לא מקושר ב-Monday", כדי שיהיה ברור שהסנכרון עוד לא קישר אותה.
// אותו מפתח שאילתה כמו תגית "בעיה בסנכרון" (useMondaySyncProblem). בכל פתיחה של התפריט הקישורים נקראים שוב: הסנכרון
// אחרי שמירה רץ ברקע, ולכן פריט שנוצר עכשיו (למשל הרצאה ששובצה) לא נמצא במה שנטען כשהעמוד נפתח.
// בורד שעדיין לא מקושר — נבדק שוב כל כמה שניות כל עוד התפריט פתוח (MONDAY_UI.linksPollMs).
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Loader2 } from "lucide-react";
import { DropdownMenuItem, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { mondayRecordLinks } from "@/lib/monday-auto-fns";
import { MONDAY_UI } from "@/lib/monday/sync/config";
import { cn } from "@/lib/utils";

export const mondayLinksQuery = (entity, id) => ({
  queryKey: ["monday-record-links", entity, id ? String(id) : null],
  queryFn: () => mondayRecordLinks({ data: { entity, id: String(id) } }),
  staleTime: 60_000,
});

// enabled — רק כשהתפריט פתוח. iconFirst — האייקון לפני הטקסט (כמו בתפריט הפנייה); אחרת בקצה השורה.
export function MondayLinkItems({ entity, id, enabled, iconFirst = false, className }) {
  // הרכיב נוצר מחדש בכל פתיחה של התפריט.
  const [openedAt] = useState(() => Date.now());
  const { data, isLoading, isError, isFetching, dataUpdatedAt } = useQuery({
    ...mondayLinksQuery(entity, id),
    enabled: Boolean(enabled && id),
    refetchOnMount: "always",
    refetchInterval: (query) =>
      (query.state.data?.links || []).some((b) => !b.url && !b.none) && Date.now() - openedAt < MONDAY_UI.linksPollForMs ? MONDAY_UI.linksPollMs : false,
  });
  // מה שמוצג עוד מלפני פתיחת התפריט, והקריאה החדשה בדרך.
  const checking = isFetching && dataUpdatedAt < openedAt;
  const boards = data?.links || [];
  // בורד אחד (לקוח, מרצה) — "פתיחה ב-Monday"; כמה בורדים (פנייה) — עם שם הבורד.
  const labelOf = (b) => (boards.length > 1 ? `פתיחה ב-Monday · ${b.label}` : "פתיחה ב-Monday");
  const noteOf = (b) => (b.error ? "הקישור לא נטען" : b.none ? "אין איש קשר ברשומה" : [b.name, checking ? "בודק…" : "לא מקושר ב-Monday"].filter(Boolean).join(" · "));
  const icon = <ExternalLink className={cn("h-3.5 w-3.5 shrink-0", iconFirst ? "mt-0.5" : "text-muted-foreground")} aria-hidden="true" />;
  const row = cn(iconFirst ? "items-start gap-2" : "items-center justify-between gap-3", className);

  if (isLoading) {
    return (
      <DropdownMenuLabel className="flex items-center gap-2 text-[12.5px] font-normal text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> טוען קישורים ל-Monday…
      </DropdownMenuLabel>
    );
  }
  if (isError && !data) return <DropdownMenuLabel className="text-[12.5px] font-normal text-muted-foreground">הקישורים ל-Monday לא נטענו</DropdownMenuLabel>;

  return boards.map((b) => {
    const text = (sub) => (
      <span className="flex min-w-0 flex-col">
        <span>{labelOf(b)}</span>
        {sub && <span className="truncate text-[12px] text-muted-foreground">{sub}</span>}
      </span>
    );
    if (!b.url) {
      return (
        <DropdownMenuItem key={b.key} disabled className={row}>
          {iconFirst && icon}
          {text(noteOf(b))}
        </DropdownMenuItem>
      );
    }
    return (
      <DropdownMenuItem key={b.key} asChild className={row}>
        <a href={b.url} target="_blank" rel="noreferrer">
          {iconFirst && icon}
          {text(b.name)}
          {!iconFirst && icon}
        </a>
      </DropdownMenuItem>
    );
  });
}
