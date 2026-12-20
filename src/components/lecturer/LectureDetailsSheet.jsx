import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useIsMobile } from "@/hooks/use-mobile";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { getMyLectureDetails } from "@/lib/view-fns";
import LectureDetailsView from "@/components/lecturer/LectureDetailsView";
import { useBackToClose } from "@/lib/back-closes-overlay";

// חלון ״פרטי ההרצאה״: חלון במסך רחב, מגירה תחתונה (bottom sheet) במובייל — כמו הלוח בשכבה (CalendarOverlay).
// הפרטים נטענים מהשרת בכל פתיחה (getMyLectureDetails), כך שהם תמיד עדכניים; הכותרת מוצגת מיד מנתוני הכרטיס.
export default function LectureDetailsSheet({ target, onClose, onShowCalendar }) {
  const isMobile = useIsMobile();
  // בזמן אנימציית הסגירה target כבר null — ממשיכים להציג את ההרצאה האחרונה עד שהחלון נעלם.
  const last = useRef(target);
  if (target) last.current = target;
  const shown = target || last.current;
  const id = shown?.opportunityId;

  const query = useQuery({
    queryKey: ["my-lecture-details", id],
    queryFn: () => getMyLectureDetails({ data: { opportunityId: id } }),
    enabled: !!id,
  });

  const open = !!target;
  const onOpenChange = (v) => !v && onClose();
  // ״חזור״ בטלפון סוגר את החלון (ולא יוצא מהעמוד).
  useBackToClose(open, onClose);
  const body = (
    <LectureDetailsView
      preview={shown?.preview}
      details={query.data}
      loading={query.isPending}
      error={query.isError}
      onRetry={() => query.refetch()}
      onShowCalendar={onShowCalendar}
    />
  );

  if (isMobile)
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent dir="rtl" className="max-h-[92vh] bg-white">
          <DrawerTitle className="sr-only">פרטי ההרצאה</DrawerTitle>
          <DrawerDescription className="sr-only">כל הפרטים על ההרצאה</DrawerDescription>
          <div className="overflow-y-auto px-5 pb-8 pt-4">{body}</div>
        </DrawerContent>
      </Drawer>
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* כפתור הסגירה (X) עובר לצד שמאל — בעברית הכותרת מתחילה מימין. */}
      <DialogContent
        dir="rtl"
        className="max-h-[88vh] max-w-[580px] overflow-y-auto rounded-[18px] bg-white p-6 [&>button.absolute]:left-4 [&>button.absolute]:right-auto"
      >
        <DialogTitle className="sr-only">פרטי ההרצאה</DialogTitle>
        <DialogDescription className="sr-only">כל הפרטים על ההרצאה</DialogDescription>
        {body}
      </DialogContent>
    </Dialog>
  );
}
