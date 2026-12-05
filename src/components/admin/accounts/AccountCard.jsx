// כרטיס לקוח — שם, סטטוס ונתוני פעילות בהיררכיה ברורה.
import { Link } from "@tanstack/react-router";
import { ChevronLeft, User } from "lucide-react";
import { labelOf } from "@/lib/enum-labels";

const STATUS_STYLE = {
  active: "bg-[#e3f1ea] text-[#1e6c56]",
  initial: "bg-[#e3eef6] text-[#3b6a8c]",
  inactive: "bg-muted text-muted-foreground",
};

function initials(name) {
  const words = (name || "").trim().split(/\s+/);
  return ((words[0]?.[0] || "") + (words[1]?.[0] || "")) || "?";
}

function Stat({ value, label, tone }) {
  return (
    <div className="rounded-xl bg-muted/50 px-3 py-2.5 text-center">
      <span className={`block text-[22px] font-bold leading-none ${tone}`}>{value}</span>
      <span className="mt-1 block text-[12px] text-muted-foreground">{label}</span>
    </div>
  );
}

export function AccountCard({ account, contacts, stats, stageInfo }) {
  const category = labelOf("account_category", account.account_category) || labelOf("customer_type", account.customer_type);
  const status = account.account_status;
  const contact = contacts[contacts.length - 1];

  return (
    <Link
      to="/accounts/$accountId"
      params={{ accountId: account.id }}
      className="group flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-[16px] font-bold text-accent-foreground">
          {initials(account.account_name)}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[17px] font-bold leading-tight text-foreground group-hover:text-primary">{account.account_name}</h3>
          <p className="mt-1 truncate text-[13px] text-muted-foreground">{category || "ללא סיווג"}</p>
        </div>
        {status && (
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${STATUS_STYLE[status] || STATUS_STYLE.inactive}`}>
            {labelOf("account_status", status)}
          </span>
        )}
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        <Stat value={stats.active} label="פעילות" tone="text-primary" />
        <Stat value={stats.completed} label="התקיימו" tone="text-foreground" />
        <Stat value={stats.cancelled} label="בוטלו" tone="text-muted-foreground" />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
        {stageInfo ? (
          <span className="truncate rounded-full px-3 py-1 text-[12px] font-semibold" style={{ background: `hsl(${stageInfo.bg})`, color: `hsl(${stageInfo.fg})` }}>
            {stageInfo.label}
          </span>
        ) : (
          <span className="text-[13px] text-muted-foreground">אין הזדמנות פעילה</span>
        )}
        <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">
          {contact && <><User className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{contact.full_name}</span></>}
          <ChevronLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

export default AccountCard;