// כרטיס לקוח — מציג פרטי ארגון, ספירת הזדמנויות, פס התקדמות ותווית שלב.
import { Link } from "@tanstack/react-router";
import { labelOf } from "@/lib/enum-labels";

const AVATAR_COLORS = [
  { bg: "#e8def5", fg: "#7b61a8" },
  { bg: "#f9e3e8", fg: "#b85569" },
  { bg: "#dce8f4", fg: "#4a7c95" },
  { bg: "#f5ead0", fg: "#9a7d3a" },
  { bg: "#dfeae0", fg: "#4a7a52" },
  { bg: "#f9e8da", fg: "#a8703a" },
  { bg: "#e0eaf2", fg: "#5a7a99" },
  { bg: "#f2dfe8", fg: "#a04a72" },
];

function initials(name) {
  const words = (name || "").trim().split(/\s+/);
  const a = words[0]?.[0] || "";
  const b = words[1]?.[0] || "";
  return (a + b) || "?";
}

function avatarColor(name) {
  const hash = (name || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function cityOf(address) {
  if (!address) return "";
  const parts = address.split(",").map((s) => s.trim());
  return parts[parts.length - 1] || "";
}

function accountIdDisplay(account) {
  if (account.monday_item_id && /^\d+$/.test(account.monday_item_id)) {
    return `ACC-${account.monday_item_id}`;
  }
  const hash = (account.id || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return `ACC-${String(1000 + (hash % 9000))}`;
}

function contactCountLabel(n) {
  if (n === 0) return "אין אנשי קשר";
  if (n === 1) return "איש קשר אחד";
  if (n === 2) return "2 אנשי קשר";
  return `${n} אנשי קשר`;
}

export function AccountCard({ account, contacts, stats, stageInfo }) {
  const color = avatarColor(account.account_name);
  const init = initials(account.account_name);
  const category = labelOf("account_category", account.account_category);
  const city = cityOf(account.address);
  const accId = accountIdDisplay(account);
  const lastContact = contacts[contacts.length - 1];

  return (
    <Link
      to="/accounts/$accountId"
      params={{ accountId: account.id }}
      className="group flex flex-col rounded-2xl border border-border bg-card p-4 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
    >
      {/* כותרת: אווטר + שם + סוג/מיקום */}
      <div className="flex items-start gap-3">
        <span
          style={{ background: color.bg, color: color.fg }}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[16px] font-bold"
        >
          {init}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[16px] font-bold leading-tight text-foreground group-hover:text-primary">
            {account.account_name}
          </h3>
          <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
            {[category, city].filter(Boolean).join(" · ") || "—"}
          </p>
        </div>
      </div>

      {/* מזהה לקוח */}
      <div className="mt-3">
        <span className="inline-block rounded-md border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
          {accId}
        </span>
      </div>

      {/* אנשי קשר */}
      <div className="mt-2.5 truncate text-[12.5px] text-muted-foreground">
        {contactCountLabel(contacts.length)}
        {lastContact && <> · אחרון: {lastContact.full_name}</>}
      </div>

      {/* ספירת הזדמנויות */}
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-[22px] font-bold leading-none text-foreground">{stats.total}</span>
        <span className="text-[13px] text-muted-foreground">הזדמנויות</span>
      </div>

      {/* פס התקדמות */}
      <div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
        {stats.total > 0 && (
          <>
            {stats.active > 0 && (
              <div style={{ width: `${(stats.active / stats.total) * 100}%` }} className="bg-[#1e6c56]" />
            )}
            {stats.completed > 0 && (
              <div style={{ width: `${(stats.completed / stats.total) * 100}%` }} className="bg-[#7ba899]" />
            )}
            {stats.cancelled > 0 && (
              <div style={{ width: `${(stats.cancelled / stats.total) * 100}%` }} className="bg-[#a63c32]" />
            )}
          </>
        )}
      </div>

      {/* מקרא */}
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#1e6c56]" /> פעילות
        </span>
        <span className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#7ba899]" /> התקיימו
        </span>
        <span className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-[#a63c32]" /> בוטלו
        </span>
      </div>

      {/* תווית שלב */}
      <div className="mt-3 pt-1">
        {stageInfo ? (
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold"
            style={{
              background: `hsl(${stageInfo.bg})`,
              color: `hsl(${stageInfo.fg})`,
            }}
          >
            שלב {stageInfo.num} · {stageInfo.label}
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-muted px-3 py-1 text-[12px] font-medium text-muted-foreground">
            אין הזדמנויות פעילות
          </span>
        )}
      </div>
    </Link>
  );
}

export default AccountCard;