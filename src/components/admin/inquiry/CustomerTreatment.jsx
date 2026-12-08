import { CircleCheck, CircleDashed } from "lucide-react";
import { fmtDateTime } from "@/lib/treatment-history";
import CustomerContactActions from "./CustomerContactActions";

// מצב מול הלקוח: מה שכבר מתועד בפנייה (סימון «השיחה התקיימה»), איש הקשר ופעולות הפנייה אליו.
// אין כאן סטטוס חדש — רק הצגה של נתונים קיימים.
export default function CustomerTreatment({ contact, phone, email, callCompletedAt }) {
  return (
    <div className="space-y-2.5">
      <p className="flex items-start gap-2 text-[13.5px] font-semibold leading-snug text-foreground">
        {callCompletedAt ? (
          <CircleCheck className="mt-px h-4 w-4 shrink-0 text-board-ops" aria-hidden="true" />
        ) : (
          <CircleDashed className="mt-px h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        <span className="min-w-0">
          {callCompletedAt ? "השיחה עם הלקוח התקיימה" : "טרם סומנה שיחה עם הלקוח"}
          {callCompletedAt && (
            <span className="block text-[12px] font-medium text-muted-foreground">
              סומן <span dir="ltr" className="tabular-nums">{fmtDateTime(callCompletedAt)}</span>
            </span>
          )}
        </span>
      </p>

      <div className="flex items-center gap-3 rounded-lg bg-muted/50 px-2.5 py-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-semibold text-foreground">{contact || "לא הוזן איש קשר"}</p>
          {(phone || email) && (
            <p className="truncate text-[12px] text-muted-foreground">
              <span dir="ltr" className="tabular-nums">{phone || email}</span>
            </p>
          )}
        </div>
        <CustomerContactActions name={contact} phone={phone} email={email} />
      </div>
    </div>
  );
}