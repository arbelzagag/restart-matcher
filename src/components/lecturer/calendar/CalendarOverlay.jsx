import { Loader2 } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useMyCalendar } from "@/lib/use-my-calendar";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import LectureCalendar from "@/components/lecturer/calendar/LectureCalendar";
import { useBackToClose } from "@/lib/back-closes-overlay";

// הלוח מעל מסך הפניות: חלון במסך רחב, מגירה תחתונה במובייל.
export default function CalendarOverlay({ focus, onClose }) {
  const isMobile = useIsMobile();
  const open = !!focus;
  const events = useMyCalendar(open);
  // ״חזור״ בטלפון סוגר את הלוח (ולא יוצא מהעמוד).
  useBackToClose(open, onClose);

  const body =
    events === null ? (
      <div className="flex items-center justify-center py-16 text-[#5d7378]">
        <Loader2 className="h-6 w-6 animate-spin text-[#00ACC1]" />
      </div>
    ) : (
      <LectureCalendar key={focus?.id} events={events} focusDate={focus?.date} highlightId={focus?.id} />
    );

  if (isMobile)
    return (
      <Drawer open={open} onOpenChange={(v) => !v && onClose()}>
        <DrawerContent dir="rtl" className="max-h-[92vh] bg-[#f7fafa]">
          <DrawerTitle className="sr-only">לוח הרצאות</DrawerTitle>
          <div className="overflow-y-auto px-4 pb-6 pt-3">{body}</div>
        </DrawerContent>
      </Drawer>
    );

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent dir="rtl" className="max-h-[90vh] max-w-[820px] overflow-y-auto rounded-[18px] bg-[#f7fafa] p-6">
        <DialogTitle className="sr-only">לוח הרצאות</DialogTitle>
        {body}
      </DialogContent>
    </Dialog>
  );
}