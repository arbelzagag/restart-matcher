import { topicLine } from "@/lib/topic-label";

import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Bell, CheckCircle2, XCircle, Check, Inbox, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { labelOf } from "@/lib/enum-labels";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  loadUpdates,
  markUpdateRead,
  markAllUpdatesRead,
  subscribeUpdates,
} from "@/lib/updatesService";

// כפתור „עדכונים” עם מונה שלא נקראו + חלונית נפתחת של תגובות מרצים.
// מקור העדכונים: רשומות LecturerInvitation עם תגובה (approved/declined).
// מצב קריאה נשמר ב-DB (admin_read_at) — עמיד מול רענון ומעבר מסך.
export function UpdatesPopover() {
  const [open, setOpen] = useState(false);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const rows = await loadUpdates();
    setUpdates(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    // הרבה עדכונים ברצף מתקבצים לטעינה אחת (לכל היותר כל 3 שניות); כשל טעינה לא מפיל את הדף.
    let timer = null;
    const safeReload = () => reload().catch(() => null);
    safeReload();
    const off = subscribeUpdates(() => {
      if (timer) return;
      timer = setTimeout(() => { timer = null; safeReload(); }, 3000);
    });
    return () => { clearTimeout(timer); if (typeof off === "function") off(); };
  }, [reload]);

  const unreadCount = updates.filter((u) => !u.admin_read_at).length;

  const openUpdate = async (u) => {
    if (!u.admin_read_at) {
      await markUpdateRead(u.id);
    }
    setOpen(false);
    // ניווט לפנייה הרלוונטית.
    window.location.href = `/opportunities/${u.opportunity_id}`;
  };

  const handleMarkAllRead = async () => {
    const unread = updates.filter((u) => !u.admin_read_at);
    if (unread.length === 0) return;
    const ok = await markAllUpdatesRead(unread.map((u) => u.id));
    toast.success(`${ok} עדכונים סומנו כנקראו`);
    reload();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="btn-secondary relative">
          <Bell className="h-4 w-4" /> עדכונים
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -left-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[12px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[380px] max-w-[calc(100vw-2rem)] p-0"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <span className="text-[15px] font-bold text-foreground">עדכונים</span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[12px] font-semibold text-primary">
                {unreadCount} חדשים
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary transition-colors hover:text-primary-hover"
            >
              <CheckCheck className="h-3.5 w-3.5" /> סמן הכל כנקרא
            </button>
          )}
        </div>

        <div className="max-h-[420px] overflow-y-auto">
          {loading ? (
            <div className="px-4 py-10 text-center text-[14px] text-muted-foreground">טוען…</div>
          ) : updates.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Inbox className="h-6 w-6" />
              </span>
              <p className="mt-4 text-[15px] font-semibold text-foreground">אין עדכונים חדשים</p>
              <p className="mt-1 text-[13px] text-muted-foreground">תשובות מרצים לבקשות זמינות יופיעו כאן</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {updates.map((u) => {
                const isApproved = u.status === "approved";
                const Icon = isApproved ? CheckCircle2 : XCircle;
                const color = isApproved ? "text-green-600" : "text-red-500";
                const unread = !u.admin_read_at;
                return (
                  <li key={u.id}>
                    <button
                      onClick={() => openUpdate(u)}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-right transition-colors hover:bg-accent/50 ${
                        unread ? "bg-primary/5" : ""
                      }`}
                    >
                      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${color}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[14px] font-semibold text-foreground">
                            {u.lecturer_name || "מרצה"}
                          </span>
                          {unread && (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                          )}
                        </div>
                        <p className="text-[13px] text-muted-foreground">
                          {labelOf("availability_request_status", isApproved ? "available" : "unavailable")} · {u.org_name || "—"}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                          {topicLine(u.topic)} · {formatResponseDate(u.response_at)}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function formatResponseDate(d) {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleString("he-IL", {
      day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jerusalem",
    });
  } catch {
    return "";
  }
}

export default UpdatesPopover;