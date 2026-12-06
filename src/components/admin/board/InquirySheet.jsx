import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import InquiryWorkspace from "@/components/admin/inquiry/InquiryWorkspace";
import { useOpportunity } from "@/lib/opportunityStore";

// פרטי פנייה בפאנל צדדי — הלוח נשאר מאחור, עם אותו מצב ואותו מיקום גלילה.
export default function InquirySheet({ id, onClose }) {
  const opportunity = useOpportunity(id || "");
  return (
    <Sheet open={!!id} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="left" className="w-full overflow-y-auto bg-background p-0 sm:max-w-[960px]">
        <SheetTitle className="sr-only">פרטי פנייה</SheetTitle>
        {opportunity && <InquiryWorkspace key={opportunity.id} opportunity={opportunity} />}
      </SheetContent>
    </Sheet>
  );
}