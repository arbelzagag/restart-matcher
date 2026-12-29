import { useRef } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { formatDateLong } from "@/lib/lecturer-format";
import CalendarDayTimeline from "@/components/lecturer/calendar/CalendarDayTimeline";
import { useBackToClose } from "@/lib/back-closes-overlay";

// תצוגת השעות של היום שנבחר בלוח.
// מחשב: חלונית צד עם X (נוחה לציר שעות בגובה מלא ליד הלוח).
// מובייל: מגירה תחתונה (bottom sheet) כמו חלון ״פרטי ההרצאה״ — בלי X; סוגרים בהחלקה למטה או בלחיצה מחוץ לה.
// הגובה קבוע (90% מהמסך) כדי שציר השעות ייגלל בתוכה בנוחות, גם כשיש ביום אירוע אחד בלבד.
export default function CalendarDaySheet({ date, events, highlightId, onClose }) {
  const isMobile = useIsMobile();
  // בזמן אנימציית הסגירה date כבר null — ממשיכים להציג את היום האחרון עד שהחלונית נעלמת.
  const last = useRef({ date, events });
  if (date) last.current = { date, events };
  const shown = last.current;

  const open = !!date;
  const onOpenChange = (o) => !o && onClose();
  // ״חזור״ בטלפון סוגר את חלונית היום (ולא יוצא מהעמוד).
  useBackToClose(open, onClose);
  const title = shown.date ? formatDateLong(shown.date) : "";
  const description = shown.events.length === 1 ? "אירוע אחד ביום הזה" : shown.events.length ? `${shown.events.length} אירועים ביום הזה` : "אין הרצאות או פניות ביום הזה";
  const timeline = shown.date && <CalendarDayTimeline key={shown.date} events={shown.events} highlightId={highlightId} />;

  if (isMobile)
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent dir="rtl" className="h-[90dvh] bg-white">
          <div className="border-b border-[#e3ecee] px-5 pb-3 pt-3 text-start">
            <DrawerTitle className="text-[18px] font-bold text-[#25383D]">{title}</DrawerTitle>
            <DrawerDescription className="mt-1 text-[13px] text-[#5d7378]">{description}</DrawerDescription>
          </div>
          {timeline}
        </DrawerContent>
      </Drawer>
    );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" dir="rtl" className="flex w-full flex-col gap-0 p-0 sm:max-w-[420px]">
        <SheetHeader className="border-b border-[#e3ecee] px-5 py-4 text-start">
          <SheetTitle className="text-[18px] font-bold text-[#25383D]">{title}</SheetTitle>
          <SheetDescription className="text-[13px] text-[#5d7378]">{description}</SheetDescription>
        </SheetHeader>
        {timeline}
      </SheetContent>
    </Sheet>
  );
}
