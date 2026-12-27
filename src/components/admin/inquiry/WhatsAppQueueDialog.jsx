import { useState } from "react";
import { MessageCircle, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { normalizePhone, personalizeMessage } from "@/lib/summons";
import { requestLink } from "@/lib/whatsapp-template";

// ההודעה האישית למרצה: השם שלו וקישור ישיר לבקשה שלו באזור המרצה.
export const queueMessage = (queue, l) =>
  personalizeMessage(queue.message, l.name).replace(/\{\{\s*קישור\s*\}\}/g, requestLink(queue.origin || "", l.checkId));

// פתיחת וואטסאפ נפרדת לכל מרצה — כל לחיצה פותחת שיחה אחת, כך שהדפדפן לא חוסם.
export default function WhatsAppQueueDialog({ queue, onClose }) {
  const [opened, setOpened] = useState([]);
  const open = (l) => {
    const text = queueMessage(queue, l);
    window.open(`https://wa.me/${normalizePhone(l.phone)}?text=${encodeURIComponent(text)}`, "_blank");
    setOpened((o) => [...o, l.id]);
  };
  const close = () => { setOpened([]); onClose(); };

  return (
    <Dialog open={!!queue} onOpenChange={(v) => !v && close()}>
      <DialogContent dir="rtl" className="text-right">
        <DialogHeader className="text-right sm:text-right">
          <DialogTitle>שליחת הודעות וואטסאפ</DialogTitle>
          <DialogDescription>לחצו על כל מרצה כדי לפתוח שיחה עם ההודעה האישית שלו, ושלחו מתוך וואטסאפ</DialogDescription>
        </DialogHeader>
        <div className="divide-y divide-border/70">
          {(queue?.lecturers || []).map((l) => {
            const done = opened.includes(l.id);
            const hasPhone = !!normalizePhone(l.phone);
            return (
              <div key={l.id} className="flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-foreground">{l.name}</span>
                  <span className="block text-[12px] text-muted-foreground" dir="ltr">{l.phone || "אין מספר טלפון"}</span>
                </span>
                {hasPhone ? (
                  <button type="button" onClick={() => open(l)} className={done ? "btn-ghost h-9" : "btn-primary h-9"}>
                    {done ? <Check className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
                    {done ? "נפתח · לפתוח שוב" : "פתיחת וואטסאפ"}
                  </button>
                ) : (
                  <span className="text-[12px] font-semibold text-destructive">חסר מספר</span>
                )}
              </div>
            );
          })}
        </div>
        <button type="button" onClick={close} className="btn-ghost mt-2 w-full">סיום</button>
      </DialogContent>
    </Dialog>
  );
}