import { Loader2, Send, X, CheckCircle2, AlertCircle } from "lucide-react";
import WhatsAppComposer from "./WhatsAppComposer";

// סיכום הבחירה: מי נבחר, מצב פרטי ההזמנה, נוסח וואטסאפ ושליחה אחת.
export default function LecturerSendBar({ chosen, onRemove, onSend, canSend, missingCount, busy, whatsapp, setWhatsapp, waMessage, setWaMessage, previewValues }) {
  return (
    <div className="sticky bottom-4 z-10 rounded-2xl bg-card px-5 py-4 shadow-[0_10px_34px_rgba(0,112,122,0.12)]">
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-primary px-2 text-[14px] font-bold text-primary-foreground">{chosen.length}</span>
            <span className="text-[15px] font-bold text-foreground">{chosen.length ? "מרצים נבחרו לשליחה" : "עוד לא נבחרו מרצים"}</span>
          </div>
          {chosen.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {chosen.map((l) => (
                <button key={l.id} type="button" onClick={() => onRemove(l.id)} className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[12px] font-semibold text-primary transition-opacity hover:opacity-75">
                  {l.name} <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}
          <p className={`mt-2 flex items-center gap-1.5 text-[12px] font-medium ${canSend ? "text-primary" : "text-muted-foreground"}`}>
            {canSend ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
            {canSend ? "כל פרטי ההזמנה אושרו" : `${missingCount} פרטים עוד לא אושרו — אפשר לשלוח בכל זאת`}
          </p>
          <label className="mt-1.5 flex cursor-pointer items-center gap-2 text-[12px] text-muted-foreground">
            <input type="checkbox" checked={whatsapp} onChange={(e) => setWhatsapp(e.target.checked)} className="h-3.5 w-3.5 accent-[hsl(var(--primary))]" />
            לשלוח גם הודעת וואטסאפ שמחכה להם בקשה באפליקציה
          </label>
        </div>
        <button type="button" onClick={onSend} disabled={!chosen.length || !!busy} className="btn-primary h-12 px-6">
          {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {chosen.length > 1 ? `שליחת ${chosen.length} בקשות זמינות` : "שליחת בקשת זמינות"}
        </button>
      </div>
      {whatsapp && <WhatsAppComposer value={waMessage} onChange={setWaMessage} previewValues={previewValues} />}
    </div>
  );
}