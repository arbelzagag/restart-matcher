import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { RestartLogo } from "@/components/RestartLogo";

export function AppLayout({ navItems, role, userName, area, avatarUrl, children }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="flex min-h-screen bg-background" dir="rtl">
      <aside className="flex w-64 shrink-0 flex-col border-l border-border bg-card">
        <div className="flex h-16 items-center border-b border-border px-5">
          <RestartLogo />
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {area && (
            <div className="px-3 pb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">{area}</div>
          )}
          {navItems.map((item) => {
            const active = pathname === item.to || (item.to !== "/" && pathname.startsWith(item.to));
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[15px] font-semibold transition-colors ${
                  active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {item.label}
                {item.badge ? (
                  <span className={`mr-auto rounded-full px-2 py-0.5 text-[13px] font-bold ${active ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}>
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-3 rounded-[10px] px-2 py-2">
            {avatarUrl ? (
              <img src={avatarUrl} alt={userName || "תמונת משתמש"} className="h-9 w-9 shrink-0 rounded-full object-cover" />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">
                {userName?.charAt(0) || "נ"}
              </div>
            )}
            <div className="flex flex-1 flex-col leading-tight">
              <span className="text-[15px] font-semibold text-foreground">{userName || "ניר"}</span>
              <span className="text-[13px] text-muted-foreground">{role}</span>
            </div>
            <button className="text-muted-foreground transition-colors hover:text-foreground" aria-label="התנתק">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1 overflow-x-hidden">{children}</main>
    </div>
  );
}

export default AppLayout;