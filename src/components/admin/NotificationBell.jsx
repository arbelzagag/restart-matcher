import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Bell, Clock, Inbox, UserCheck, UserX, Users, CircleCheck, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { BOARD_GROUPS } from "@/lib/board-groups";
import { listAdminNotifications, markAdminNotificationsRead } from "@/lib/admin-notify-fns";
import { nowIL } from "@/lib/il-time";
import { cn } from "@/lib/utils";

const KEY = ["admin-notifications"];

// צבע העיגול = החלק בלוח שבו הפנייה נמצאת עכשיו. פנייה שנסגרה — אפור.
const CIRCLE = {
  sales: "bg-board-sales/15 text-board-sales",
  match: "bg-board-match/15 text-board-match",
  ops: "bg-board-ops/15 text-board-ops",
  none: "bg-muted text-muted-foreground",
};
const groupOf = (status) => BOARD_GROUPS.find((g) => g.lanes.some((l) => l.status === status))?.key || "none";

// מה קרה — שורה מודגשת אחת, ואייקון. דחופות (משולש) באדום עד שמטפלים; ״מרצה חזר בו״ באדום.
function whatOf(n) {
  switch (n.kind) {
    case "new_inquiry":
      return { icon: Inbox, title: "פנייה חדשה" };
    case "lecturer_answered":
      return n.answer === "available"
        ? { icon: UserCheck, title: "מרצה ענה: זמין" }
        : { icon: UserX, title: "מרצה ענה: לא זמין" };
    case "lecturer_withdrew":
      return { icon: UserX, title: "מרצה חזר בו", danger: true };
    case "lecture_ended":
      return { icon: CircleCheck, title: "ההרצאה הסתיימה" };
    case "reminder":
      return { icon: Bell, title: "תזכורת שלך" };
    case "assignment_at_risk":
      return { icon: AlertTriangle, title: "שיבוץ בסיכון" };
    case "no_answer":
      return { icon: AlertTriangle, title: "48 שעות בלי תשובה" };
    case "no_lecturer_soon":
      return { icon: AlertTriangle, title: "בעוד 3 ימים, אין מרצה" };
    case "all_unavailable":
      return { icon: Users, title: n.note === "0" ? "אין בקשות פתוחות למרצים" : "כל המרצים לא זמינים" };
    case "untouched":
      return { icon: Clock, title: "פנייה ממתינה 24 שעות" };
    default:
      return { icon: Bell, title: "עדכון" };
  }
}

// דחופה שעוד לא טופלה — אדום, גם אחרי שנקראה.
const hot = (n) => n.urgent && !n.resolved;

const dayOf = (at) => String(at).slice(0, 10);
const shiftDay = (day, d) => new Date(Date.parse(`${day}T12:00:00Z`) + d * 864e5).toISOString().slice(0, 10);
const hhmm = (at) => String(at).slice(11, 16);
const ddmm = (at) => `${String(at).slice(8, 10)}/${String(at).slice(5, 7)}`;

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const listFn = useServerFn(listAdminNotifications);
  const markFn = useServerFn(markAdminNotificationsRead);
  const { opportunities, lecturers } = useOpportunityStore();

  const { data: rows = [] } = useQuery({ queryKey: KEY, queryFn: () => listFn(), refetchInterval: 60_000 });

  // התראה חדשה נכנסת מיד, בלי לחכות לרענון.
  useEffect(() => {
    const off = base44.entities.AdminNotification?.subscribe?.(() => qc.invalidateQueries({ queryKey: KEY }));
    return () => off?.();
  }, [qc]);

  const items = useMemo(() => {
    const oppOf = new Map(opportunities.map((o) => [o.id, o]));
    const nameOf = new Map(lecturers.map((l) => [l.id, l.name]));
    return rows.map((n) => {
      const opp = oppOf.get(n.opportunityId);
      const lecturer = nameOf.get(n.lecturerId) || "";
      const client = opp?.org || opp?.title || "פנייה";
      const second =
        n.kind === "reminder" ? [client, n.note]
        : n.kind.startsWith("lecturer") ? [client, lecturer]
        : n.kind === "assignment_at_risk" ? [client, lecturer && `${lecturer} ביטל`]
        : n.kind === "no_answer" ? [client, `${n.note} ממתינים`]
        : n.kind === "no_lecturer_soon" ? [client, n.note && ddmm(n.note)]
        : n.kind === "all_unavailable" ? [client, n.note === "0" ? "צריך לשלוח למרצים" : `${n.note} מרצים`]
        : n.kind === "untouched" ? [client, "עוד לא התקשרו"]
        : [client];
      return { ...n, ...whatOf(n), group: groupOf(opp?.status), second: second.filter(Boolean).join(" · "), search: `${client} ${lecturer} ${n.note}` };
    });
  }, [rows, opportunities, lecturers]);

  const unread = items.filter((n) => !n.read);
  const shown = items.filter((n) =>
    (tab === "all" || n.kind === "reminder") && (!unreadOnly || !n.read) && (!q.trim() || n.search.includes(q.trim())),
  );

  const today = dayOf(nowIL());
  const yesterday = shiftDay(today, -1);
  const sections = [
    { label: "היום", rows: shown.filter((n) => dayOf(n.at) === today) },
    { label: "אתמול", rows: shown.filter((n) => dayOf(n.at) === yesterday) },
    { label: "מוקדם יותר", rows: shown.filter((n) => dayOf(n.at) < yesterday) },
  ].filter((s) => s.rows.length);

  const mark = async (ids) => {
    if (!ids.length) return;
    qc.setQueryData(KEY, (old = []) => old.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)));
    await markFn({ data: { ids } }).catch(() => null);
    qc.invalidateQueries({ queryKey: KEY });
  };

  const openItem = (n) => {
    setOpen(false);
    if (!n.read) mark([n.id]);
    navigate({ to: "/inquiries/$id", params: { id: n.opportunityId }, hash: "treatment-heading" });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label={unread.length ? `התראות, ${unread.length} לא נקראו` : "התראות"}
          title="התראות"
        >
          <Bell className="h-[18px] w-[18px]" />
          {unread.length > 0 && (
            <span className="absolute -left-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10.5px] font-bold text-primary-foreground">
              {unread.length > 99 ? "99+" : unread.length}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} dir="rtl" className="w-[360px] max-w-[calc(100vw-1.5rem)] p-0">
        <div className="flex items-baseline justify-between px-4 pb-1 pt-3">
          <h2 className="text-[17px] font-bold text-foreground">התראות</h2>
          {unread.length > 0 && (
            <button type="button" onClick={() => mark(unread.map((n) => n.id))} className="text-[12.5px] font-semibold text-primary hover:opacity-75">
              סמן הכול כנקרא
            </button>
          )}
        </div>

        <div className="flex gap-4 border-b border-border px-4 text-[13.5px]" role="tablist">
          {[["all", "הכול"], ["reminders", "תזכורות שלי"]].map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn("-mb-px border-b-2 pb-2 pt-1 font-semibold transition-colors", tab === k ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 px-4 py-2.5">
          <label className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 focus-within:border-primary">
            <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="חיפוש לפי לקוח או מרצה"
              className="min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-muted-foreground"
            />
          </label>
          <label className="flex shrink-0 items-center gap-1.5 text-[12px] text-muted-foreground">
            לא נקראו בלבד
            <span dir="ltr"><Switch checked={unreadOnly} onCheckedChange={setUnreadOnly} aria-label="לא נקראו בלבד" /></span>
          </label>
        </div>

        <div className="max-h-[440px] overflow-y-auto pb-1">
          {sections.length === 0 ? (
            <p className="px-6 py-10 text-center text-[13.5px] text-muted-foreground">
              {tab === "reminders" ? "אין תזכורות. תזכורת נקבעת מתוך הפנייה, במעקב בתיעוד הטיפול" : unreadOnly ? "אין התראות שלא נקראו" : "אין התראות"}
            </p>
          ) : (
            sections.map((s) => (
              <section key={s.label}>
                <h3 className="px-4 pb-1 pt-2.5 text-[12px] font-bold text-foreground">{s.label}</h3>
                <ul>
                  {s.rows.map((n) => {
                    const Icon = n.icon;
                    return (
                      <li key={n.id} className="border-t border-border/70">
                        <button
                          type="button"
                          onClick={() => openItem(n)}
                          className={cn(
                            "flex w-full items-center gap-2.5 px-4 py-2.5 text-right transition-colors hover:bg-accent/60",
                            hot(n) ? "bg-destructive/[0.07] hover:bg-destructive/[0.1]" : !n.read && "bg-primary/[0.06]",
                          )}
                        >
                          <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", hot(n) ? "bg-destructive/10 text-destructive" : n.urgent ? "bg-muted text-muted-foreground" : CIRCLE[n.group])}>
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1 leading-snug">
                            <span className={cn("block text-[13.5px] font-bold", hot(n) || (n.danger && !n.resolved) ? "text-destructive" : n.resolved ? "text-muted-foreground" : "text-foreground")}>{n.title}</span>
                            <span className={cn("block truncate text-[12.5px]", n.read || n.resolved ? "text-muted-foreground" : "text-foreground")}>
                              {n.second}
                              {n.resolved && <span className="text-board-ops"> · טופל ✓</span>}
                            </span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end gap-1 text-[11.5px] tabular-nums text-muted-foreground">
                            <span dir="ltr">{s.label === "מוקדם יותר" ? `${ddmm(n.at)} · ${hhmm(n.at)}` : hhmm(n.at)}</span>
                            {!n.read && <span className="h-2 w-2 rounded-full bg-primary" aria-label="לא נקראה" />}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
