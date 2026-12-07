// כרטיס לקוח — שם ומדדי פעילות, בצבע לפי קיום פנייה פעילה בלוח של ניר.
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

// תכלת = יש פנייה פעילה; אפור = אין פנייה פעילה.
const TONES = {
  active: { card: "bg-[#e9f6f8] border-[#b7dfe3]", bar: "bg-[#2a9aa6]" },
  inactive: { card: "bg-[#f6f7f8] border-[#dfe3e5]", bar: "bg-[#b3bfc3]" },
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
  const hasActive = (stats?.active || 0) > 0;
  const tone = hasActive ? TONES.active : TONES.inactive;

  return (
    <Link
      to="/accounts/$accountId"
      params={{ accountId: account.id }}
      className={`group relative flex flex-col overflow-hidden rounded-2xl border p-5 pr-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(18,54,59,0.10)] ${tone.card}`}
    >
      <span className={`absolute inset-y-0 right-0 w-1.5 ${tone.bar}`} aria-hidden />
      <div className="flex items-start justify-between gap-3">
        <h3 className="line-clamp-2 text-[17px] font-bold leading-snug text-foreground">{account.account_name}</h3>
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