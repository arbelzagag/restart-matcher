// הודעת בקשת עדכון פרטי בנק מהאדמין — המרצה רואה ומאשר/דוחה. לא משנה את טופס התשלום הקיים.
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Check, X, Building2 } from "lucide-react";
import { toast } from "sonner";
import { listMyBankUpdateRequests, decideMyBankUpdate } from "@/lib/server-fns";
import { INVOICE_TYPES, toLabel } from "@/lib/lecturer-enums";

const EVENT = "restart:lecturer-profile-change";

export function BankUpdateRequestNotice() {
  const loadRequests = useServerFn(listMyBankUpdateRequests);
  const decide = useServerFn(decideMyBankUpdate);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");

  const reload = async () => {
    try {
      const rows = await loadRequests();
      setRequests(rows || []);
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { reload(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pending = requests.find((r) => r.request_status === "pending");

  const onDecide = async (id, decision) => {
    setBusy(`${id}:${decision}`);
    try {
      const res = await decide({ data: { request_id: id, decision } });
      if (res && !res.ok) {
        toast.error(res.errors?._form || "הפעולה נכשלה");
      } else if (decision === "approved" && pending) {
        // עדכון מיידי של פרטי הבנק בטופס הקיים
        window.dispatchEvent(new CustomEvent(EVENT, {
          detail: {
            account_holder: pending.account_holder || "",
            bank_name: pending.bank_name || "",
            bank_branch: pending.bank_branch || "",
            bank_branch_name: pending.bank_branch_name || "",
            bank_account_number: pending.bank_account_number || "",
            invoice_type: toLabel(INVOICE_TYPES, pending.invoice_type),
            invoice_name: pending.invoice_name || "",
            business_id: pending.business_id || "",
          },
        }));
        toast.success("פרטי הבנק עודכנו");
      } else {
        toast.success("הבקשה נדחתה");
      }
      reload();
    } catch {
      toast.error("הפעולה נכשלה — נסה שוב");
    } finally {
      setBusy("");
    }
  };

  if (loading || !pending) return null;

  return (
    <div className="mb-5 rounded-2xl border border-primary/30 bg-accent/40 p-5">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-card text-primary">
          <Building2 className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-[15px] font-bold text-foreground">בקשת עדכון פרטי בנק</h3>
          <p className="text-[13px] text-muted-foreground">צוות RESTART ביקש לעדכן את פרטי החשבון שלך — נא לאשר או לדחות.</p>
        </div>
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-2 text-[14px] sm:grid-cols-2">
        <Row label="בעל החשבון" value={pending.account_holder} />
        <Row label="בנק" value={pending.bank_name} />
        <Row label="מספר סניף" value={[pending.bank_branch, pending.bank_branch_name].filter(Boolean).join(" — ")} />
        <Row label="מספר חשבון" value={pending.bank_account_number} />
        <Row label="סוג עוסק" value={toLabel(INVOICE_TYPES, pending.invoice_type)} />
        <Row label="שם לחשבונית" value={pending.invoice_name} />
        <Row label="עוסק/חברה" value={pending.business_id} />
      </dl>

      <div className="mt-5 flex gap-2">
        <button
          type="button"
          onClick={() => onDecide(pending.id, "approved")}
          disabled={!!busy}
          className="btn-primary"
        >
          {busy === `${pending.id}:approved` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          אשר עדכון
        </button>
        <button
          type="button"
          onClick={() => onDecide(pending.id, "rejected")}
          disabled={!!busy}
          className="btn-ghost"
        >
          {busy === `${pending.id}:rejected` ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
          דחה
        </button>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex flex-col">
      <dt className="text-[12px] text-muted-foreground">{label}</dt>
      <dd className={`font-medium ${value ? "text-foreground" : "text-muted-foreground/50"}`}>{value || "—"}</dd>
    </div>
  );
}

export default BankUpdateRequestNotice;