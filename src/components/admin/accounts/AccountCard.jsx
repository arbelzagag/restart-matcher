// כרטיס לקוח — שם, סטטוס ומדדי פעילות, בצבע רקע עדין לפי סטטוס.
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { labelOf } from "@/lib/enum-labels";

const TONES = {
  active: { card: "bg-[#f3faf6] border-[#cfe8db]", bar: "bg-[#3f9a78]", chip: "bg-[#dcf0e5] text-[#1e6c56]" },
  initial: { card: "bg-[#f3f7fc] border-[#d3e2f1]", bar: "bg-[#5a8fbf]", chip: "bg-[#dfeaf6] text-[#3b6a8c]" },
  inactive: { card: "bg-[#f7f8f8] border-[#e2e6e7]", bar: "bg-[#a9b4b7]", chip: "bg-[#eceff0] text-[#5d6b6f]" },
};

const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "2-digit", timeZone: "Asia/Jerusalem" }) : "—");

function Metric({ value, label, strong }) {
  return (
    <div className="min-w-0">
      <span className={`block truncate text-[20px] font-bold leading-none ${strong ? "text-primary" : "text-foreground"}`}>{value}</span>
      <span className="mt-1.5 block text-[12px] text-muted-foreground">{label}</span>
    </div>
  );
}

export function AccountCard({ account, stats, lastActivity }) {
  const status = account.account_status;
  const tone = TONES[status] || TONES.inactive;

  return (
    <Link
      to="/accounts/$accountId"
      params={{ accountId: account.id }}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border p-5 pr-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(18,54,59,0.10)] ${tone.card}`}
    >
      <span className={`absolute inset-y-0 right-0 w-1.5 ${tone.bar}`} aria-hidden />
      <div className="flex items-start justify-between gap-3">
        <h3 className="line-clamp-2 text-[17px] font-bold leading-snug text-foreground">{account.account_name}</h3>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${tone.chip}`}>
          {status ? labelOf("account_status", status) : "ללא סטטוס"}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-black/5 pt-4">
        <Metric value={stats.active} label="פניות פעילות" strong={stats.active > 0} />
        <Metric value={stats.completed} label="התקיימו" />
        <Metric value={fmtDate(lastActivity)} label="פעילות אחרונה" />
      </div>

      <span className="mt-4 inline-flex items-center gap-1.5 self-end text-[13px] font-semibold text-primary opacity-70 transition-opacity group-hover:opacity-100">
        לתיק הלקוח
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
      </span>
    </Link>
  );
}

export default AccountCard;