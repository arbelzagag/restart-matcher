import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { stageByStatus } from "@/lib/stages";
import { StageNew } from "./card-actions/StageNew";
import { StageDetails } from "./card-actions/StageDetails";
import { StageWaiting } from "./card-actions/StageWaiting";
import { StageSelected } from "./card-actions/StageSelected";
import { StageConfirmed } from "./card-actions/StageConfirmed";
import { StageProgress } from "./card-actions/StageProgress";

const STAGE_VIEWS = {
  "חדשה": { comp: StageNew, label: "חזרה ללקוח" },
  "פרטים אושרו": { comp: StageDetails, label: "שליחת בקשות זמינות" },
  "ממתין לתשובות": { comp: StageWaiting, label: "תשובות מרצים" },
  "מרצה נבחר": { comp: StageSelected, label: "שיבוץ מרצה" },
  "אושרה": { comp: StageConfirmed, label: "פרטי ההרצאה ותיעוד ביצוע" },
};

export function CardActionDialog({ opportunity, onClose, onUpdate }) {
  const open = !!opportunity;
  const stage = open ? stageByStatus(opportunity.status) : null;
  const view = open ? STAGE_VIEWS[opportunity.status] : null;
  const StageComp = view?.comp;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[620px] max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle className="text-right text-[20px]">
            {view?.label} — {opportunity?.org}
          </DialogTitle>
        </DialogHeader>
        {opportunity && <StageProgress currentStatus={opportunity.status} />}
        {StageComp && (
          <StageComp
            opportunity={opportunity}
            stage={stage}
            onClose={onClose}
            onUpdate={onUpdate}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export default CardActionDialog;