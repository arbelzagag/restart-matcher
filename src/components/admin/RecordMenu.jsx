// תפריט שלוש נקודות בכותרת של כרטיס לקוח ופרופיל מרצה. למנהל בלבד — העמודים האלה כבר מוגנים למנהל.
// links: קישורים פנימיים במערכת. אחריהם — "פתיחה ב-Monday" לכל בורד שהרשומה מסונכרנת אליו (MondayLinkItems).
// אין כאן "סנכרון עם Monday" (החלטה 28.12): "סנכרון עכשיו" רק בחלון של תגית "בעיה בסנכרון", כשיש בעיה.
// בפנייה התפריט הוא של חן (InquiryMenu), עם אותם קישורים ל-Monday.
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { EllipsisVertical } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MondayLinkItems } from "@/components/admin/MondayLinkItems";
import { cn } from "@/lib/utils";

const itemClass = "flex items-center justify-between gap-3 text-[13.5px]";

export default function RecordMenu({ entity, id, links = [], className }) {
  const [open, setOpen] = useState(false);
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
        <MondayLinkItems entity={entity} id={id} enabled={open} className="text-[13.5px]" />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
