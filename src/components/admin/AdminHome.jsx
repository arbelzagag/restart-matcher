import { useState, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronDown, Phone, Send, Clock, UserCheck, CheckCircle2, Bell, HelpCircle, AlertCircle, X } from "lucide-react";
import { toast } from "sonner";
import { openOpportunities } from "@/lib/sample-data";
import { STAGES, stageByStatus } from "@/lib/stages";

export function AdminHome() {
  const navigate = useNavigate();
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [expandedCols, setExpandedCols] = useState({});
  const [opps, setOpps] = useState(() => openOpportunities.map((o) => ({ ...o })));

  const updateStatus = (id, newStatus, label) => {
    setOpps((prev) => prev.map((o) => (o.id === id ? { ...o, status: newStatus } : o)));
    toast.success(label ? label + " — סטטוס עודכן" : "הסטטוס עודכן");
  };

  const handleTaskAction = (task) => {
    if (!task.nextStatus) {
      toast.success("נשלחה תזכורת ל-" + task.org);
      return;
    }
    updateStatus(task.id, task.nextStatus, task.action);
  };

  const handleCardAction = (o, next, label) => {
    if (!next) {
      toast.success("נשלחה תזכורת ל-" + o.org);
      return;
    }
    updateStatus(o.id, next, label);
  };

  const tasks = useMemo(() => buildTasks(opps), [opps]);
  const urgentCount = tasks.filter((t) => t.urgent).length;
  const visibleTasks = showAllTasks ? tasks : tasks.slice(0, 5);
  const hiddenTasks = tasks.length - 5;

  // Group opportunities by stage
  const byStage = useMemo(() => {
    const m = {};
    STAGES.forEach((s) => (m[s.num] = []));
    opps.forEach((o) => {
      const stage = STAGES.find((s) => s.status === o.status);
      if (stage) m[stage.num].push(o);
    });
    return m;
  }, [opps]);

  const goTo = (id) => navigate({ to: "/opportunities/$id", params: { id } });

  return (
    <div className="mx-auto max-w-[1200px] px-8 py-8">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold text-foreground">בוקר טוב, ניר</h1>
          <p className="mt-1 text-[16px] text-muted-foreground">
            {tasks.length} פניות מחכות לך
            {urgentCount > 0 && <span>, <span className="font-semibold text-foreground">{urgentCount} דחופות</span></span>}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost">
            <HelpCircle className="h-4 w-4" /> איך זה עובד
          </button>
          <button className="btn-secondary">
            <Bell className="h-4 w-4" /> {urgentCount} עדכונים
          </button>
        </div>
      </div>

      {/* תורך עכשיו */}
      <section className="mb-8">
        <h2 className="mb-4 text-[20px] font-bold text-foreground">תורך עכשיו</h2>
        <div className="surface-card overflow-hidden">
          {visibleTasks.map((t, i) => (
            <TaskRow key={t.id} task={t} index={i} onClick={() => goTo(t.id)} onAction={handleTaskAction} />
          ))}
          {hiddenTasks > 0 && !showAllTasks && (
            <button
              onClick={() => setShowAllTasks(true)}
              className="flex w-full items-center justify-center gap-2 border-t border-border py-3 text-[14px] font-semibold text-primary transition-colors hover:bg-accent"
            >
              <ChevronDown className="h-4 w-4" />
              הצגת עוד {hiddenTasks} משימות
            </button>
          )}
          {showAllTasks && tasks.length > 5 && (
            <button
              onClick={() => setShowAllTasks(false)}
              className="flex w-full items-center justify-center gap-2 border-t border-border py-3 text-[14px] font-semibold text-primary transition-colors hover:bg-accent"
            >
              <ChevronDown className="h-4 w-4 rotate-180" />
              הצג פחות
            </button>
          )}
          {tasks.length === 0 && (
            <div className="py-12 text-center text-[16px] text-muted-foreground">אין פניות שדורשות פעולה כרגע</div>
          )}
        </div>
      </section>

      {/* כל הפניות */}
      <section>
        <h2 className="mb-4 text-[20px] font-bold text-foreground">כל הפניות</h2>
        <div className="flex gap-4 overflow-x-auto pb-2">
          {STAGES.map((stage) => {
            const items = byStage[stage.num] || [];
            const expanded = expandedCols[stage.num];
            const shown = expanded ? items : items.slice(0, 4);
            const hidden = items.length - shown.length;
            const yourTurn = items.filter((o) => isYourTurn(o)).length;
            const urgent = items.filter((o) => daysUntil(o.date) <= 14 && o.status !== "בוצעה").length;
            return (
              <div key={stage.num} className="flex w-[210px] shrink-0 flex-col">
                {/* Column header */}
                <div
                  className="rounded-2xl px-3 py-3"
                  style={{ background: `hsl(${stage.bg})` }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-bold"
                      style={{ background: `hsl(${stage.fg})`, color: "#fff" }}
                    >
                      {stage.num}
                    </span>
                    <span className="text-[15px] font-bold" style={{ color: `hsl(${stage.fg})` }}>
                      {stage.label}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-[13px]" style={{ color: `hsl(${stage.fg})` }}>
                    {yourTurn > 0 && <span className="font-semibold">{yourTurn} תורך</span>}
                    {urgent > 0 && (
                      <>
                        {yourTurn > 0 && <span>·</span>}
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <AlertCircle className="h-3 w-3" />
                          {urgent} דחוף
                        </span>
                      </>
                    )}
                    {yourTurn === 0 && urgent === 0 && <span className="opacity-60">{items.length} פניות</span>}
                  </div>
                </div>

                {/* Cards */}
                <div className="mt-3 space-y-2">
                  {shown.map((o) => (
                    <KanbanCard key={o.id} opportunity={o} stage={stage} onClick={() => goTo(o.id)} onAction={handleCardAction} />
                  ))}
                  {shown.length === 0 && (
                    <div className="rounded-xl border border-dashed border-border py-8 text-center text-[13px] text-muted-foreground">
                      אין פניות
                    </div>
                  )}
                  {hidden > 0 && (
                    <button
                      onClick={() => setExpandedCols((p) => ({ ...p, [stage.num]: !p[stage.num] }))}
                      className="flex w-full items-center justify-center rounded-xl border border-border bg-card py-2.5 text-[14px] font-semibold text-primary transition-colors hover:bg-accent"
                    >
                      עוד {hidden}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 flex items-center gap-6 text-[14px] text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-full" style={{ background: "hsl(142 52% 30%)" }} />
            זמין
          </span>
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-full" style={{ background: "hsl(11 74% 45%)" }} />
            לא זמין
          </span>
          <span className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-full border-2 border-muted-foreground/50 bg-card" />
            טרם ענה
          </span>
        </div>
      </section>
    </div>
  );
}

function TaskRow({ task, index, onClick, onAction }) {
  const Icon = task.icon;
  const stage = stageByStatus(task.status);
  return (
    <div
      onClick={onClick}
      className={`flex cursor-pointer items-center gap-4 px-5 py-4 transition-colors hover:bg-accent/50 ${index > 0 ? "border-t border-border" : ""}`}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[15px] font-bold text-white" style={{ background: `hsl(${stage.fg})` }}>
        {index + 1}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[16px] font-bold text-foreground">{task.org}</span>
          {task.urgent && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-semibold"
              style={{ color: "hsl(11 74% 40%)", background: "hsl(13 88% 94%)" }}
            >
              <AlertCircle className="h-3 w-3" />
              דחוף · בעוד {task.daysLeft} יום
            </span>
          )}
        </div>
        <p className="mt-0.5 text-[14px] text-muted-foreground">{task.desc}</p>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onAction(task); }}
        className="shrink-0 inline-flex items-center justify-center gap-2 rounded-[10px] px-4 text-[15px] font-semibold text-white transition-opacity hover:opacity-90"
        style={{ height: 40, background: `hsl(${stage.fg})` }}
      >
        <Icon className="h-4 w-4" />
        {task.action}
      </button>
    </div>
  );
}

function KanbanCard({ opportunity, stage, onClick, onAction }) {
  const o = opportunity;
  const urgent = daysUntil(o.date) <= 14 && o.status !== "בוצעה";
  const noApprovals = o.status === "ממתין לתשובות" && o.answers.approved === 0;
  const actionLabel = noApprovals ? "שליחת תזכורת" : ACTION_LABELS[o.status];
  const next = noApprovals ? null : NEXT_STATUS[o.status];
  return (
    <div
      onClick={onClick}
      className="w-full cursor-pointer rounded-xl border border-border bg-card p-3 text-right transition-all hover:border-primary/40 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[15px] font-bold text-foreground leading-tight">{o.org}</span>
        {urgent && (
          <span
            className="shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-bold"
            style={{ color: "hsl(11 74% 40%)", background: "hsl(13 88% 94%)" }}
          >
            דחוף
          </span>
        )}
      </div>
      <div className="mt-1.5 text-[13px] text-muted-foreground">
        {formatDate(o.date)} · {o.time}
      </div>
      {/* Answer indicators for stages 3-4 */}
      {(stage.num === 3 || stage.num === 4) && (o.answers.approved > 0 || o.answers.declined > 0 || o.answers.pending > 0) && (
        <div className="mt-2.5 flex items-center gap-2">
          {Array.from({ length: o.answers.approved }).map((_, i) => (
            <span key={`a${i}`} className="h-4 w-4 rounded-full ring-2 ring-white" style={{ background: "hsl(142 52% 30%)" }} />
          ))}
          {Array.from({ length: o.answers.declined }).map((_, i) => (
            <span key={`d${i}`} className="h-4 w-4 rounded-full ring-2 ring-white" style={{ background: "hsl(11 74% 45%)" }} />
          ))}
          {Array.from({ length: o.answers.pending }).map((_, i) => (
            <span key={`p${i}`} className="h-4 w-4 rounded-full border-2 border-muted-foreground/50 bg-card ring-2 ring-white" />
          ))}
        </div>
      )}
      {/* Status action buttons */}
      {actionLabel && (
        <div className="mt-3 flex gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); onAction(o, next, actionLabel); }}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-[10px] px-3 text-[14px] font-semibold text-white transition-opacity hover:opacity-90"
            style={{ height: 36, background: `hsl(${stage.fg})` }}
          >
            {actionLabel}
          </button>
          {NEXT_STATUS[o.status] && (
            <button
              onClick={(e) => { e.stopPropagation(); onAction(o, "בוטלה", "ביטול הזמנה"); }}
              className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border px-2.5 text-[13px] font-semibold transition-colors hover:bg-accent"
              style={{ height: 36, borderColor: `hsl(${stage.fg})`, color: `hsl(${stage.fg})`, background: "hsl(var(--card))" }}
            >
              <X className="h-3.5 w-3.5" />
              בוטלה
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function buildTasks(rows) {
  const tasks = [];
  rows.forEach((o) => {
    let action, desc, icon, nextStatus;
    switch (o.status) {
      case "חדשה":
        action = "חזרה ללקוח"; desc = "שיחת אימות פרטים ומחיר"; icon = Phone; nextStatus = "פרטים אושרו";
        break;
      case "פרטים אושרו":
        action = "פנייה למרצים"; desc = "שליחת זימוני זמינות"; icon = Send; nextStatus = "ממתין לתשובות";
        break;
      case "ממתין לתשובות":
        if (o.answers.approved > 0) {
          action = "בחירת מרצה"; desc = `${o.answers.approved} מרצים אישרו זמינות`; icon = UserCheck; nextStatus = "מרצה נבחר";
        } else {
          action = "שליחת תזכורת"; desc = `${o.answers.pending} מרצים טרם ענו`; icon = Clock; nextStatus = null;
        }
        break;
      case "מרצה נבחר":
        action = "אישור הזמנה"; desc = "לאשר את ההזמנה מול הלקוח"; icon = CheckCircle2; nextStatus = "אושרה";
        break;
      case "אושרה":
        action = "סימון בוצעה"; desc = "לסמן כבוצעה לאחר ההרצאה"; icon = CheckCircle2; nextStatus = "בוצעה";
        break;
      default:
        return;
    }
    const daysLeft = daysUntil(o.date);
    tasks.push({ id: o.id, org: o.org, desc, action, icon, date: o.date, daysLeft, urgent: daysLeft <= 14 && daysLeft >= 0, status: o.status, nextStatus });
  });
  tasks.sort((a, b) => a.date.localeCompare(b.date));
  return tasks;
}

const NEXT_STATUS = {
  "חדשה": "פרטים אושרו",
  "פרטים אושרו": "ממתין לתשובות",
  "ממתין לתשובות": "מרצה נבחר",
  "מרצה נבחר": "אושרה",
  "אושרה": "בוצעה",
};

const ACTION_LABELS = {
  "חדשה": "חזרה ללקוח",
  "פרטים אושרו": "פנייה למרצים",
  "ממתין לתשובות": "בחירת מרצה",
  "מרצה נבחר": "אישור הזמנה",
  "אושרה": "סימון בוצעה",
};

function isYourTurn(o) {
  switch (o.status) {
    case "חדשה":
    case "פרטים אושרו":
    case "מרצה נבחר":
      return true;
    case "ממתין לתשובות":
      return o.answers.approved === 0;
    case "אושרה":
      return daysUntil(o.date) <= 0;
    default:
      return false;
  }
}

function daysUntil(dateStr) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - now) / (1000 * 60 * 60 * 24));
}

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}`;
}

export default AdminHome;