import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ExternalLink, LogOut, Menu, PanelRightClose, PanelRightOpen } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useSecureLogout } from "@/lib/use-secure-logout";
import BrandMark from "@/components/BrandMark";
import CopyLinkButton from "@/components/CopyLinkButton";
import NotificationBell from "@/components/admin/NotificationBell";
import { useChangedLecturers } from "@/lib/lecturer-changes-pending";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

function SidebarNav({ navItems, area, pathname, onNavigate, collapsed }) {
  return (
    <>
      {area && !collapsed && (
        <div className="px-3 pb-2 text-[11px] font-semibold tracking-wide text-muted-foreground">{area}</div>
      )}
      {navItems.filter((item) => !item.cta).map((item) => {
        const active = pathname === item.to || (!item.exact && item.to !== "/" && pathname.startsWith(item.to));
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={`relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-[15px] font-semibold transition-colors ${
              collapsed ? "justify-center" : ""
            } ${
              active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
            }`}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && item.label}
            {collapsed && item.badge ? (
              <span className="absolute left-1.5 top-1.5 h-2 w-2 rounded-full bg-primary" />
            ) : null}
            {!collapsed && item.badge ? (
              <span className={`mr-auto rounded-full px-2 py-0.5 text-[13px] font-bold ${active ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}>
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
      {navItems.filter((item) => item.cta).map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.to} className={`mt-2 flex items-center gap-1 border-t border-border pt-2 ${collapsed ? "flex-col" : ""}`}>
            {collapsed ? (
              <CopyLinkButton path={item.to} icon={Icon} label={`העתקת קישור ל${item.label}`} />
            ) : (
            <>
            <Link
              to={item.to}
              target="_blank"
              onClick={onNavigate}
              title={collapsed ? item.label : "נפתח בלשונית חדשה"}
              className={`flex min-w-0 flex-1 items-center gap-3 rounded-[10px] px-3 py-2.5 text-[15px] font-semibold text-primary transition-colors hover:bg-accent/60 ${collapsed ? "justify-center" : ""}`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
              {!collapsed && <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" />}
            </Link>
            <CopyLinkButton path={item.to} />
            </>
            )}
          </div>
        );
      })}
    </>
  );
}

function Avatar({ displayName, avatarUrl }) {
  return avatarUrl ? (
    <img src={avatarUrl} alt={displayName || "תמונת משתמש"} className="h-9 w-9 shrink-0 rounded-full object-cover" />
  ) : (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">
      {displayName?.charAt(0) || "מ"}
    </div>
  );
}

function UserCard({ userName, role, avatarUrl, collapsed, profileTo, pathname, onNavigate }) {
  const { user } = useAuth();
  const logout = useSecureLogout();
  // השם נגזר מהחשבון הפעיל — לא מוקשח למנהל. נופלים לאימייל רק אם אין שם מלא.
  const displayName = userName || user?.full_name || user?.email || "";
  if (profileTo) {
    return (
      <div className={`flex items-center gap-2 ${collapsed ? "flex-col" : ""}`}>
        <div className={`flex min-w-0 flex-1 items-center gap-3 px-2 py-2 ${collapsed ? "justify-center" : ""}`}>
          <Avatar displayName={displayName} avatarUrl={avatarUrl} />
          {!collapsed && (
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-foreground">{displayName || "משתמש"}</span>
          )}
        </div>
        {!collapsed && <span className="h-8 w-px shrink-0 bg-border" aria-hidden />}
        <button
          onClick={() => logout("/login")}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
          aria-label="התנתק"
          title="התנתק"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    );
  }
  if (collapsed) {
    return (
      <button
        onClick={() => logout("/login")}
        className="flex w-full justify-center py-2 text-muted-foreground transition-colors hover:text-foreground"
        aria-label="התנתק"
        title="התנתק"
      >
        <LogOut className="h-4 w-4" />
      </button>
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-[10px] px-2 py-2">
      <Avatar displayName={displayName} avatarUrl={avatarUrl} />
      <div className="flex flex-1 flex-col leading-tight">
        <span className="text-[15px] font-semibold text-foreground">{displayName || "משתמש"}</span>
        <span className="text-[13px] text-muted-foreground">{role}</span>
      </div>
      <button
        onClick={() => logout("/login")}
        className="text-muted-foreground transition-colors hover:text-foreground"
        aria-label="התנתק"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

// הסרגל הצדדי סגור כברירת מחדל ונפתח רק בלחיצה. הבחירה נשמרת במעבר בין מסכים, עד רענון הדף.
let sidebarCollapsed = true;

export function AppLayout({ navItems: baseNavItems, role, userName, area, avatarUrl, profileTo, children }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // מונה מרצים שעדכנו פרטים ועוד לא נצפו — רק כשהתפריט כולל את מאגר המרצים (אזור הניהול). 0 → בלי מונה.
  const changedLecturers = useChangedLecturers(baseNavItems.some((i) => i.badgeKey === "lecturerChanges"));
  const navItems = baseNavItems.map((i) => (i.badgeKey === "lecturerChanges" && changedLecturers.size ? { ...i, badge: changedLecturers.size } : i));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(sidebarCollapsed);
  const toggleSidebar = () => {
    sidebarCollapsed = !collapsed;
    setCollapsed(sidebarCollapsed);
  };
  // פעמון ההתראות — לצוות הניהול בלבד.
  const { user } = useAuth();
  const bell = user?.role === "admin" ? <NotificationBell /> : null;

  return (
    <div className="flex min-h-screen bg-background" dir="rtl" data-nav={collapsed ? "collapsed" : "open"}>
      {/* סרגל צדי קבוע — מסך רחב בלבד */}
      <aside className={`sticky top-0 hidden h-screen shrink-0 flex-col overflow-y-auto overflow-x-hidden border-l border-border bg-card transition-[width] duration-200 lg:flex ${collapsed ? "w-[72px]" : "w-64"}`}>
        {/* אזור המיתוג — על הרקע הלבן של הסרגל; במצב מכווץ נשאר רק כפתור ההרחבה */}
        <div className={`flex shrink-0 items-center border-b border-border ${collapsed ? "flex-col justify-center gap-2 px-2 py-3" : "justify-between gap-2 px-5 py-4"}`}>
          {!collapsed && <BrandMark />}
          <button
            onClick={toggleSidebar}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label={collapsed ? "הרחב תפריט" : "צמצם תפריט"}
            title={collapsed ? "הרחב תפריט" : "צמצם תפריט"}
          >
            {collapsed ? <PanelRightOpen className="h-[18px] w-[18px]" /> : <PanelRightClose className="h-[18px] w-[18px]" />}
          </button>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          <SidebarNav navItems={navItems} area={area} pathname={pathname} collapsed={collapsed} />
        </nav>
        <div className="border-t border-border p-3">
          <UserCard userName={userName} role={role} avatarUrl={avatarUrl} collapsed={collapsed} profileTo={profileTo} pathname={pathname} />
        </div>
      </aside>

      {/* תוכן ראשי */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* פס עליון למובייל/טאבלט */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card px-4 lg:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-border text-foreground" aria-label="פתח תפריט">
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-72 flex-col p-0">
              <SheetHeader className="flex h-16 items-center border-b border-border px-5">
                <SheetTitle className="text-right">
                  <BrandMark size="sm" />
                </SheetTitle>
              </SheetHeader>
              <nav className="flex-1 space-y-1 px-3 py-4">
                <SidebarNav
                  navItems={navItems}
                  area={area}
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                />
              </nav>
              <div className="border-t border-border p-3">
                <UserCard userName={userName} role={role} avatarUrl={avatarUrl} profileTo={profileTo} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>
          <BrandMark size="sm" />
          {bell && <span className="mr-auto">{bell}</span>}
        </header>

        {/* פעמון ההתראות במחשב — צף בפינה השמאלית העליונה, כמו בטלפון */}
        {bell && (
          <div className="app-bell fixed left-4 top-3 z-40 hidden rounded-[10px] border border-border bg-card shadow-sm lg:block">{bell}</div>
        )}

        <main className="flex-1 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}

export default AppLayout;