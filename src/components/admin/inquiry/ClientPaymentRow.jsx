import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminClientPaidAt } from "@/lib/client-paid-fns";
import { fmtDate } from "@/lib/treatment-history";
import { OpenPayment, State } from "@/components/admin/board/ClientPaidButton";
import ReturnToBoardButton from "@/components/admin/lectures/ReturnToBoardButton";

// תשלום הלקוח בתוך תיק הפנייה, בהרצאה שהתקיימה — אותו סימון ואותו חלון אישור כמו בלוח.
// מוצג גם כשכרטיס המחיר מכווץ, כדי שהמצב ייראה מיד.
export default function ClientPaymentRow({ o }) {
  const paidAtFn = useServerFn(adminClientPaidAt);
  const { data } = useQuery({
    queryKey: ["client-paid-at", String(o.id)],
    queryFn: () => paidAtFn({ data: { id: String(o.id) } }),
    enabled: o.closed,
  });
  const free = o.isVolunteer || o.noClientCharge;
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-2 border-t border-border/60 py-2.5">
      {o.closed ? (
        <>
          <State dot="bg-signal-ok">
            <span className="font-semibold text-board-ink">{free ? "הטיפול הסתיים" : "שולם"}</span>
            {data?.at && <span className="tabular-nums">{fmtDate(data.at)}</span>}
          </State>
          <ReturnToBoardButton opportunityId={o.id} org={o.org} />
        </>
      ) : (
        <OpenPayment o={o} />
      )}
    </div>
  );
}
