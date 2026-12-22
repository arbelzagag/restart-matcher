import { AlertTriangle, CheckCircle2, Clock, Wallet } from "lucide-react";
import { hasPriceDecision } from "@/lib/assign-gate";
import { fmtMoney } from "@/lib/client-confirmation";

// מה מצב המחיר, בניסוח של ניר. null כשאין עדיין החלטת מחיר.
export function priceStatusText(o) {
  if (!o) return null;
  if (o.isVolunteer === true) return "בהתנדבות";
  if (o.noClientCharge === true) return "ללא חיוב ללקוח";
  const n = Number(String(o.fee ?? "").replace(/[^\d.]/g, ""));
  return o.fee != null && String(o.fee).trim() !== "" && Number.isFinite(n) ? fmtMoney(n) : null;
}

// מצב "ממתינה לשיבוץ" בכרטיס אחד: מה כבר מוכן, מה חסר, ומה הצעד הבא.
export function readyToAssignState(live, opportunity) {
  const approved = live.filter((r) => r.status === "approved").length;
  const pending = live.filter((r) => r.status === "pending").length;
  const priced = !opportunity || hasPriceDecision(opportunity);
  return { approved, pending, priced, price: priceStatusText(opportunity), canAssign: approved > 0 && priced };
}

function Row({ ok, icon: Icon, children, action }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${ok ? "bg-signal-ok text-white" : "bg-destructive/15 text-destructive"}`} aria-hidden="true">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0 flex-1 text-[13.5px] text-foreground">{children}</span>
      {action}
    </li>
  );
}

export default function ReadyToAssignNote({ live, opportunity, onFixPrice }) {
  const s = readyToAssignState(live, opportunity);
  if (!s.approved) return null;
  return (
    <div role="status" className={`rounded-xl border px-4 py-3 ${s.canAssign ? "border-signal-ok/30 bg-signal-ok-soft" : "border-amber-300/60 bg-amber-50"}`}>
      <p className="mb-2.5 text-[14.5px] font-bold text-foreground">
        {s.canAssign ? "אפשר לשבץ: הכול מוכן" : "כמעט שם: חסר רק מחיר כדי לשבץ"}
      </p>
      <ul className="space-y-2">
        <Row
          ok
          icon={CheckCircle2}
          action={s.pending > 0 && (
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {s.pending === 1 ? "מרצה אחד עוד לא השיב" : `${s.pending} מרצים עוד לא השיבו`}
            </span>
          )}
        >
          <span className="font-bold">{s.approved === 1 ? "מרצה אחד אישר זמינות" : `${s.approved} מרצים אישרו זמינות`}</span>
        </Row>
        <Row
          ok={s.priced}
          icon={s.priced ? Wallet : AlertTriangle}
          action={!s.priced && onFixPrice && (
            <button type="button" onClick={onFixPrice} className="btn-primary h-8 px-3 text-[13px]">הזנת מחיר</button>
          )}
        >
          {s.priced
            ? <>מחיר ללקוח: <bdi className="font-bold tabular-nums">{s.price || "סוכם"}</bdi></>
            : <><span className="font-bold">עוד לא סוכם מחיר.</span> בלי מחיר (או ״ללא חיוב ללקוח״) אי אפשר לשבץ</>}
        </Row>
      </ul>
      <p className="mt-2.5 text-[12.5px] text-muted-foreground">
        {s.canAssign
          ? "הצעד הבא: ללחוץ ״שיבוץ להרצאה״ ליד המרצה שנבחר. אפשר גם להמתין לתשובות נוספות, והפנייה תישאר כאן עד ההחלטה."
          : "אחרי שסוגרים את המחיר מול הלקוח וממלאים אותו, אפשר לשבץ את המרצה."}
      </p>
    </div>
  );
}
