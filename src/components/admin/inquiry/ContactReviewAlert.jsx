import { AlertTriangle, Loader2, Mail, Phone } from "lucide-react";

// פנייה מהאתר שהפונה בה משויך ללקוח אחר: הפרטים שהזין, למי הוא משויך כרגע, והחלטת ניר על השיוך.
export default function ContactReviewAlert({ opportunity, busy, onResolve }) {
  if (!opportunity?.contactReview) return null;
  const { contact, contactPhone, contactEmail, contactReviewNote } = opportunity;
  const working = busy === "contact_review";
  return (
    <div id="contact-review" role="alert" className="scroll-mt-6 rounded-[14px] border border-amber-300 bg-amber-50 p-4">
      <div className="flex items-center gap-2 text-amber-800">
        <AlertTriangle className="h-5 w-5 shrink-0" />
        <h2 className="text-[16px] font-bold">יש לבדוק את איש הקשר לפני שמקשרים אותו לפנייה</h2>
      </div>
      {contactReviewNote && <p className="mt-1 text-[14px] text-amber-900">{contactReviewNote}</p>}
      <div className="mt-3 rounded-[10px] bg-white px-4 py-3 text-[14px] text-foreground">
        <div className="font-bold">{contact || "פונה מהאתר"}</div>
        <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
          {contactPhone && <a href={`tel:${contactPhone}`} dir="ltr" className="inline-flex items-center gap-1.5 hover:text-primary"><Phone className="h-3.5 w-3.5" />{contactPhone}</a>}
          {contactEmail && <a href={`mailto:${contactEmail}`} dir="ltr" className="inline-flex items-center gap-1.5 hover:text-primary"><Mail className="h-3.5 w-3.5" />{contactEmail}</a>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={!!busy} onClick={() => onResolve("move")} className="btn-primary h-9">
          {working && <Loader2 className="h-4 w-4 animate-spin" />} העברת איש הקשר לארגון הזה
        </button>
        <button type="button" disabled={!!busy} onClick={() => onResolve("keep")} className="btn-secondary h-9">השארת השיוך הקיים</button>
      </div>
    </div>
  );
}
