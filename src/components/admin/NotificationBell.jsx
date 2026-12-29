import InquiryNumber from "@/components/admin/InquiryNumber";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, AlertTriangle, Bell, CalendarClock, Clock, Inbox, PartyPopper, UserCheck, UserX, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { listAdminNotifications, markAdminNotificationsRead } from "@/lib/admin-notify-fns";
import { nowIL } from "@/lib/il-time";
import { cn } from "@/lib/utils";

const KEY = ["admin-notifications"];

// ארבעה צבעים, כל אחד עם משמעות אחת: אדום = דחוף, ירוק = חדשות טובות, כחול = התזכורות שלך, אפור = ממתין / לידיעה.
// הצבע רק באייקון ובקטגוריה, וכל עוד ההתראה לא נקראה. רקע אחיד לכל מה שלא נקרא, כדי שיהיה קל להבדיל נקרא / לא נקרא.
const TONE = {
  danger: { circle: "bg-destructive/10 text-destructive", text: "text-destructive font-semibold", row: "bg-primary/[0.06]" },
  success: { circle: "bg-green-50 text-green-700", text: "text-green-700 font-semibold", row: "bg-primary/[0.06]" },
  accent: { circle: "bg-board-sales/10 text-board-sales", text: "text-board-sales font-semibold", row: "bg-primary/[0.06]" },
  neutral: { circle: "bg-muted text-muted-foreground", text: "text-muted-foreground", row: "bg-primary/[0.06]" },
};

const count = (n, one, many) => (Number(n) === 1 ? one : `${n} ${many}`);

// מה קרה: קטגוריה קבועה · סיבה קצרה. שם הארגון מוצג בגדול מתחת.
function whatOf(n, lecturer) {
  switch (n.kind) {
    case "assignment_at_risk":
      return { icon: AlertTriangle, tone: "danger", title: "שיבוץ בסיכון", reason: "המרצה ביטל" };
    case "no_lecturer_soon":
      return { icon: CalendarClock, tone: "danger", title: "אין מרצה", reason: n.note ? `ההרצאה ב-${dayText(n.note)}` : "ההרצאה בעוד 3 ימים" };
    case "lecturer_answered":
      return { icon: UserCheck, tone: "success", title: "מרצה אישר", reason: lecturer ? `${lecturer} · אפשר לשבץ` : "אפשר לשבץ" };
    case "lecture_ended":
      return { icon: PartyPopper, tone: "success", title: "ההרצאה הסתיימה" };
    case "reminder":
      return { icon: Bell, tone: "accent", title: "תזכורת", reason: n.note };
    case "all_unavailable":
      return { icon: AlertCircle, tone: "neutral", title: "הפנייה נתקעה", reason: n.note === "0" ? "כל הבקשות נסגרו" : "כל המרצים סירבו" };
    case "no_answer":
      return { icon: Clock, tone: "neutral", title: "אין תשובה", reason: `${count(n.note, "מרצה אחד", "מרצים")}, 48 שעות` };
    case "untouched":
      return { icon: Inbox, tone: "neutral", title: "פנייה לא טופלה", reason: "24 שעות" };
    case "lecturer_withdrew":
      return { icon: UserX, tone: "neutral", title: "מרצה חזר בו", reason: lecturer };
    default:
      return { icon: Bell, tone: "neutral", title: "עדכון", reason: "" };
  }
}

const dayOf = (at) => String(at).slice(0, 10);
const shiftDay = (day, d) => new Date(Date.parse(`${day}T12:00:00Z`) + d * 864e5).toISOString().slice(0, 10);
const hhmm = (at) => String(at).slice(11, 16);
const dayText = (at) => `${String(at).slice(8, 10)}/${String(at).slice(5, 7)}/${String(at).slice(0, 4)}`;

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
      const number = opp?.number || null;
      return { ...n, ...whatOf(n, lecturer), client, number, search: `${client} ${number || ""} ${lecturer} ${n.note}` };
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

  const mark = async (ids, unread = false) => {
    if (!ids.length) return;
    qc.setQueryData(KEY, (old = []) => old.map((n) => (ids.includes(n.id) ? { ...n, read: !unread } : n)));
    await markFn({ data: unread ? { ids, unread } : { ids } }).catch(() => null);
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
          <h2 className="text-[17px] font-bold text-foreground">
            התראות
            {unread.length > 0 && <span className="ms-1.5 text-[12.5px] font-normal text-muted-foreground">· {unread.length} לא נקראו</span>}
          </h2>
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
              placeholder="חיפוש לפי לקוח, מספר פנייה או מרצה"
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
                    const t = TONE[n.tone];
                    return (
                      <li key={n.id} className="group relative border-t border-border/70">
                        <button
                          type="button"
                          onClick={() => openItem(n)}
                          className={cn("flex w-full items-center gap-2.5 px-4 py-2.5 text-right transition-colors hover:bg-accent/60", !n.read && t.row)}
                        >
                          <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", t.circle)}>
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1 leading-snug">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className={cn("truncate text-[12px]", t.text)}>
                                {[n.title, n.reason].filter(Boolean).join(" · ")}
                              </span>
                              <span dir="ltr" className={cn("shrink-0 text-[11.5px] tabular-nums text-muted-foreground", n.read && "group-hover:invisible group-focus-within:invisible")}>
                                {s.label === "מוקדם יותר" ? dayText(n.at) : hhmm(n.at)}
                              </span>
                            </span>
                            <span className={cn("mt-0.5 block truncate text-[15px] font-bold", n.read ? "text-muted-foreground" : "text-foreground")}>
                              {n.client}
                              <InquiryNumber number={n.number} className="ms-1.5 text-[12px] font-normal text-muted-foreground" />
                            </span>
                          </span>
                        </button>
                        {/* נקראה — רק במעבר עכבר: במקום השעה, החזרה ל״לא נקראה״. */}
                        {n.read && (
                          <button
                            type="button"
                            onClick={() => mark([n.id], true)}
                            className="absolute end-4 top-2 hidden items-center gap-1.5 rounded px-1 text-[11.5px] font-medium text-primary hover:underline focus-visible:flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 group-hover:flex"
                          >
                            <span className="h-3 w-3 rounded-full border-[1.5px] border-current" aria-hidden="true" />
                            סימון כלא נקראה
                          </button>
                        )}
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
