import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { History, MoreVertical, Phone } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { adminInquiryLog } from "@/lib/inquiry-log-fns";
import { MondayLinkItems } from "@/components/admin/MondayLinkItems";
import ActivityLogPanel from "./ActivityLogPanel";

const fmt = (at) => (at ? `${String(at).slice(0, 10).split("-").reverse().join("/")} · ${String(at).slice(11, 16)}` : "");

// תפריט ⋮ בכותרת הפנייה: יומן פעילות, ומתחתיו "פתיחה ב-Monday" לכל בורד (מכירות, הרצאות, איש קשר).
// הקישורים ל-Monday נטענים רק כשפותחים את התפריט. "סנכרון עכשיו" לא כאן — רק בתגית "בעיה בסנכרון" (החלטה 28.12).
export function InquiryMenu({ opportunityId }) {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <>
      <DropdownMenu dir="rtl" modal={false} open={menuOpen} onOpenChange={setMenuOpen}>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label="עוד פעולות" className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
            <MoreVertical className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[230px]">
          <DropdownMenuItem onSelect={() => setOpen(true)} className="gap-2 text-[13px]">
            <History className="h-3.5 w-3.5" /> יומן פעילות
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <MondayLinkItems entity="Opportunity" id={opportunityId} enabled={menuOpen} iconFirst className="text-[13px]" />
        </DropdownMenuContent>
      </DropdownMenu>
      <ActivityLogPanel opportunityId={opportunityId} open={open} onOpenChange={setOpen} />
    </>
  );
}

// תגית ״פנייה טלפונית״: בריחוף — מי פתח ומתי (נטען בפעם הראשונה שמרחפים).
export function PhoneSourceTag({ opportunityId }) {
  const load = useServerFn(adminInquiryLog);
  const [info, setInfo] = useState(null);
  const onOpenChange = (o) => {
    if (o && !info) load({ data: { opportunityId } }).then((r) => setInfo(r.createdBy)).catch(() => setInfo({ name: "", at: "" }));
  };
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip onOpenChange={onOpenChange}>
        <TooltipTrigger asChild>
          <span tabIndex={0} className="inline-flex cursor-default items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[12px] font-semibold text-muted-foreground">
            <Phone className="h-3 w-3" /> פנייה טלפונית
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-[12px]">
          {!info ? "טוען…" : info.name ? <>נפתחה על ידי {info.name} · <span dir="ltr">{fmt(info.at)}</span></> : <>נפתחה ידנית · <span dir="ltr">{fmt(info.at)}</span></>}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
