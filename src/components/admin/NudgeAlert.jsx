import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bell, ChevronDown, Loader2 } from "lucide-react";
import { overdueInvites } from "@/lib/nudge";
import { adminNudgeLecturers } from "@/lib/inquiry-fns";
import { useOpportunityStore } from "@/lib/opportunityStore";

// התראה בלוח: בקשות זמינות בלי תשובה כבר 24 שעות, עם נדנוד שמוצג למרצה.
export function NudgeAlert({ opps, onOpen }) {
  const nudge = useServerFn(adminNudgeLecturers);
  const { reload } = useOpportunityStore();
  const [busyId, setBusyId] = useState(null);
  const [open, setOpen] = useState(true);
  const rows = opps
    .map((o) => ({ o, waiting: overdueInvites(o) }))
    .filter((row) => row.waiting.length);

  if (!rows.length) return null;

  const send = async (o, waiting) => {
    setBusyId(o.id);
    const res = await nudge({ data: { id: String(o.id), lecturerIds: waiting.map((r) => r.lecturerId) } }).catch(() => ({ ok: false, errors: { _form: "הנדנוד נכשל" } }));
    setBusyId(null);
    if (res?.ok === false) {
      toast.error("הנדנוד לא נשלח", { description: Object.values(res.errors || {})[0] });
      return;
    }
    const quiet = (res.nudged || []).filter((n) => !n.inApp).map((n) => n.name);
    toast.success(res.nudged.length > 1 ? `התזכורת מוצגת ל־${res.nudged.length} מרצים` : "התזכורת מוצגת למרצה", {
      description: quiet.length ? `ל־${quiet.join(", ")} אין משתמש באפליקציה — אפשר גם לפתוח וואטסאפ` : "המרצה רואה «תזכורת מניר» בפניות אליו",
    });
    await reload();
  };

  return (
    <div className="rise-anim mt-5 rounded-[14px] border border-amber-200 bg-amber-50 p-4">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center gap-2 text-right text-amber-900">
        <Bell className="h-5 w-5" />
        <h2 className="flex-1 text-lg font-bold">לא ענו כבר 24 שעות ({rows.length})</h2>
        <ChevronDown className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <>
      <p className="mt-1 text-sm text-amber-800">נדנוד מציג למרצה תזכורת באזור הפניות שלו, בלי לשנות את הבקשה</p>
      <div className="mt-3 space-y-2">
        {rows.map(({ o, waiting }) => (
          <div key={o.id} className="flex flex-wrap items-center gap-3 rounded-[10px] bg-white px-4 py-2.5">
            <button type="button" onClick={() => onOpen(o)} className="min-w-0 flex-1 text-right text-[15px] font-semibold text-foreground hover:text-primary">
              {o.org || o.contact || "פנייה"}{o.topic ? ` · ${o.topic}` : ""} · {waiting.length} ממתינים
            </button>
            <button type="button" onClick={() => send(o, waiting)} disabled={busyId === o.id} className="btn-primary h-9 px-4">
              {busyId === o.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}
              נדנד
            </button>
          </div>
        ))}
      </div>
      </>}
    </div>
  );
}

export default NudgeAlert;