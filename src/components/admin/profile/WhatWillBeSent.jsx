import { Building2, GraduationCap } from "lucide-react";
import { fmtMoney } from "@/lib/client-confirmation";

const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "");

function Side({ icon: Icon, title, how, rows, hidden }) {
  return (
    <div className="flex-1 rounded-lg border border-border bg-card p-3">
      <p className="flex items-center gap-1.5 text-[13px] font-bold text-foreground"><Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> {title}</p>
      <p className="text-[11.5px] text-muted-foreground">{how}</p>
      <dl className="mt-2 space-y-1 text-[12.5px]">
        {rows.map(([k, v, tone]) => (
          <div key={k} className="flex gap-2">
            <dt className="w-[64px] shrink-0 text-muted-foreground">{k}</dt>
            <dd className={tone === "warn" ? "font-semibold text-amber-700" : "font-semibold text-foreground"}>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 border-t border-border pt-1.5 text-[11.5px] text-muted-foreground">{hidden}</p>
    </div>
  );
}

// מה יישלח לכל צד אחרי השיבוץ — לפני שניר מאשר. ללקוח: המחיר המלא. למרצה: השכר שלו ופרטי איש הקשר.
export default function WhatWillBeSent({ opportunity: o, lecturer, fee, free }) {
  const when = [fmtDate(o.date), o.time].filter(Boolean).join(" · ") || "טרם נקבע";
  const where = o.format === "virtual" ? "וירטואלי" : o.location || "טרם נקבע";
  const clientPrice = free ? "ללא חיוב" : String(fee ?? "").trim() ? fmtMoney(fee) : "חסר מחיר";
  const lecturerFee = o.isVolunteer ? "התנדבות" : o.lecturerFee != null ? fmtMoney(o.lecturerFee) : "ייקבע בתיאום";
  return (
    <section aria-label="מה יישלח לכל צד" className="rounded-xl bg-muted/40 p-3">
      <p className="mb-2 text-[13.5px] font-bold text-foreground">מה יישלח לכל צד</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Side icon={Building2} title="ללקוח" how="מייל אישור שיבוץ, נשלח בלחיצה מהמסך הבא"
          rows={[["מרצה", lecturer.name], ["מועד", when], ["מיקום", where], ["מחיר", clientPrice, clientPrice === "חסר מחיר" ? "warn" : ""]]}
          hidden="הלקוח לא רואה את שכר המרצה ואת פרטי הקשר של המרצה" />
        <Side icon={GraduationCap} title="למרצה" how="הודעה במערכת, ומהמסך הבא גם WhatsApp ומייל זימון"
          rows={[["ארגון", o.org || o.title || "—"], ["מועד", when], ["מיקום", where], ["איש קשר", o.contact || o.contactPhone ? <>{o.contact}{o.contact && o.contactPhone && " · "}<bdi dir="ltr">{o.contactPhone}</bdi></> : "—"], ["שכר", lecturerFee]]}
          hidden="המרצה לא רואה את המחיר שהלקוח משלם" />
      </div>
    </section>
  );
}
