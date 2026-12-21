import { Building2, EyeOff, GraduationCap } from "lucide-react";
import { fmtMoney } from "@/lib/client-confirmation";

const fmtDate = (d) => (d ? d.split("-").reverse().join("/") : "");

// כרטיס של צד אחד: הסכום שהצד הזה רואה בגדול, מתחתיו הפרטים, ובסוף מה שמוסתר ממנו.
function Side({ icon: Icon, title, how, amountLabel, amount, warn, rows, hidden }) {
  return (
    <div className="flex-1 rounded-lg border border-border bg-card p-3">
      <p className="flex items-center gap-1.5 text-[14px] font-bold text-foreground"><Icon className="h-4 w-4 text-primary" aria-hidden="true" /> {title}</p>
      <p className="text-[12px] text-muted-foreground">{how}</p>

      <div className={warn ? "mt-2.5 rounded-md bg-amber-50 px-2.5 py-1.5" : "mt-2.5 rounded-md bg-primary/5 px-2.5 py-1.5"}>
        <p className="text-[12px] font-semibold text-muted-foreground">{amountLabel}</p>
        <p className={warn ? "text-[18px] font-bold text-amber-700" : "text-[20px] font-bold tabular-nums text-foreground"}>{amount}</p>
      </div>

      <dl className="mt-2.5 space-y-1.5 text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[11.5px] text-muted-foreground">{k}</dt>
            <dd className="font-semibold text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2.5 flex items-start gap-1.5 border-t border-border pt-2 text-[12px] text-muted-foreground">
        <EyeOff className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {hidden}
      </p>
    </div>
  );
}

// מה יישלח לכל צד אחרי השיבוץ — לפני שניר מאשר.
// ללקוח: המחיר המלא. למרצה: התגמול שלו אחרי החלק של העמותה, ופרטי איש הקשר.
export default function WhatWillBeSent({ opportunity: o, lecturer, fee, free, lecturerFee }) {
  const when = [fmtDate(o.date), o.time].filter(Boolean).join(" · ") || "טרם נקבע";
  const where = o.format === "virtual" ? "וירטואלי" : o.location || "טרם נקבע";
  const priced = String(fee ?? "").trim() !== "";
  const clientPrice = free ? "ללא חיוב" : priced ? fmtMoney(fee) : "חסר מחיר";
  const pay = o.isVolunteer ? "התנדבות" : lecturerFee != null ? fmtMoney(lecturerFee) : "ייקבע בתיאום";
  const contact = o.contact || o.contactPhone
    ? <>{o.contact}{o.contact && o.contactPhone && " · "}<bdi dir="ltr">{o.contactPhone}</bdi></>
    : "—";
  return (
    <section aria-label="מה יישלח לכל צד" className="rounded-xl bg-muted/40 p-3">
      <p className="mb-2 text-[14px] font-bold text-foreground">מה יישלח לכל צד</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Side icon={Building2} title="ללקוח" how="מייל אישור שיבוץ, בלחיצה במסך הבא"
          amountLabel="מחיר מלא" amount={clientPrice} warn={!free && !priced}
          rows={[["המרצה", lecturer.name]]}
          hidden="לא רואה את התגמול למרצה ואת פרטי הקשר שלו" />
        <Side icon={GraduationCap} title="למרצה" how="הודעה במערכת, ובמסך הבא גם WhatsApp ומייל"
          amountLabel="תגמול למרצה" amount={pay}
          rows={[["איש קשר אצל הלקוח", contact], ["ארגון", o.org || o.title || "—"]]}
          hidden="לא רואה את המחיר המלא שהלקוח משלם" />
      </div>
      <p className="mt-2 text-[12px] text-muted-foreground">שני הצדדים מקבלים גם את המועד ({when}) והמיקום ({where})</p>
    </section>
  );
}
