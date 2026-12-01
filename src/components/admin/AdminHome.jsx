import { useState, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Phone, Send, Clock, UserCheck, CheckCircle2, AlertCircle } from "lucide-react";
import { useOpenOpportunities, useOpportunityStore } from "@/lib/opportunityStore";
import { STAGES, stageByStatus } from "@/lib/stages";
import { CardActionDialog } from "./CardActionDialog";
import { UpdatesPopover } from "./UpdatesPopover";

export function AdminHome() {
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [expandedCols, setExpandedCols] = useState({});
  const { updateOpportunity } = useOpportunityStore();
  const opps = useOpenOpportunities();
  const [dialogOpp, setDialogOpp] = useState(null);

  const updateOpp = updateOpportunity;
  const openDialog = (o) => setDialogOpp(o);
  const closeDialog = () => setDialogOpp(null);

  const tasks = useMemo(() => buildTasks(opps).filter((t) => t.urgent), [opps]);
  const urgentCount = tasks.length;
  const visibleTasks = showAllTasks ? tasks : tasks.slice(0, 5);
  const hiddenTasks = tasks.length - 5;
  const yourTurnCount = useMemo(() => opps.filter(isYourTurn).length, [opps]);

  const dialogOppCurrent = dialogOpp ? opps.find((o) => o.id === dialogOpp.id) : null;

  const byStage = useMemo(() => {
    const m = {};
    STAGES.forEach((s) => (m[s.num] = []));
    opps.forEach((o) => {
      const stage = STAGES.find((s) => s.status === o.status);
      if (stage) m[stage.num].push(o);
    });
    return m;
  }, [opps]);

  return (
    <div className="px-6 py-7 md:px-10 md:py-9">
      {/* ── Hero ── */}
      <div
        className="rise-anim-hero mb-10 rounded-3xl p-7 text-white md:px-13 md:py-11"
        style={{
          background: "linear-gradient(135deg,#172E3B 0%,#126C72 100%)",
          boxShadow: "0 18px 40px rgba(23,46,59,0.18)",
        }}
      >
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div className="min-w-0">
            <h1 className="text-[32px] font-black leading-[1.1] tracking-tight md:text-[60px]">בוקר טוב, ניר</h1>
            <p className="mt-3 text-lg font-semibold md:text-2xl" style={{ color: "#CFE6E8" }}>
              {opps.length} פניות מחכות לך{urgentCount > 0 && <>, {urgentCount} דחופות</>}
            </p>
          </div>
          <div className="flex gap-4 md:gap-5">
            <HeroStat value={opps.length} label="פניות" />
            <HeroStat value={urgentCount} label="דחוף" />
            <HeroStat value={yourTurnCount} label="תורך" />
          </div>
          <div className="updates-hero">
            <UpdatesPopover />
          </div>
        </div>
      </div>

      {/* ── תורך עכשיו ── */}
      <h2 className="mb-4 mt-10 text-[24px] font-black leading-tight md:text-[34px]">תורך עכשיו</h2>
      <div
        className="overflow-hidden rounded-[20px] border border-border bg-card"
        style={{ boxShadow: "0 6px 20px rgba(23,46,59,0.06)" }}
      >
        {visibleTasks.map((t, i) => (
          <TaskRow key={t.id} task={t} index={i} onClick={() => openDialog(t)} />
        ))}
        {hiddenTasks > 0 && !showAllTasks && (
          <button
            onClick={() => setShowAllTasks(true)}
            className="flex w-full items-center justify-center gap-2 border-t border-border py-3.5 text-base font-bold text-primary transition-colors hover:bg-accent"
          >
            <ChevronDown className="h-4 w-4" />
            הצגת עוד {hiddenTasks} משימות
          </button>
        )}
        {showAllTasks && tasks.length > 5 && (
          <button
            onClick={() => setShowAllTasks(false)}
            className="flex w-full items-center justify-center gap-2 border-t border-border py-3.5 text-base font-bold text-primary transition-colors hover:bg-accent"
          >
            <ChevronDown className="h-4 w-4 rotate-180" />
            הצג פחות
          </button>
        )}
        {tasks.length === 0 && (
          <div className="border-t border-border py-6 text-center text-base text-muted-foreground">
            אין פניות דחופות כרגע
          </div>
        )}
      </div>

      {/* ── כל הפניות ── */}
      <h2 className="mb-4 mt-10 text-[24px] font-black leading-tight md:text-[34px]">כל הפניות</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:flex xl:gap-[18px] xl:overflow-x-auto xl:pb-2">
        {STAGES.map((stage) => {
          const items = byStage[stage.num] || [];
          const expanded = expandedCols[stage.num];
          const shown = expanded ? items : items.slice(0, 4);
          const hidden = items.length - shown.length;
          const yourTurn = items.filter((o) => isYourTurn(o)).length;
          const urgent = items.filter((o) => isUrgent(o)).length;
          const fg = `hsl(${stage.fg})`;
          const bg = `hsl(${stage.bg})`;
          return (
            <div key={stage.num} className="flex flex-col xl:min-w-0 xl:flex-1">
              {/* progress bar */}
              <div
                className="mb-3 h-2 overflow-hidden rounded-full"
                style={{ background: "#DCE4E8" }}
              >
                <div
                  className="fill-anim h-full rounded-full"
                  style={{
                    background: fg,
                    transformOrigin: "right",
                    animationDelay: `${0.1 + stage.num * 0.1}s`,
                  }}
                />
              </div>

              {/* column header */}
              <div className="rounded-2xl px-4 py-4" style={{ background: bg }}>
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-[30px] w-[30px] items-center justify-center rounded-full text-base font-black text-white"
                    style={{ background: fg }}
                  >
                    {stage.num}
                  </span>
                  <span className="text-lg font-black md:text-xl" style={{ color: fg }}>
                    {stage.label}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-2.5 text-base font-bold" style={{ color: fg }}>
                  <big className="text-[36px] leading-none font-black md:text-[44px]">{items.length}</big>
                  {yourTurn > 0 && <span>{yourTurn} תורך</span>}
                  {yourTurn > 0 && urgent > 0 && <span>·</span>}
                  {urgent > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {urgent} דחוף
                    </span>
                  )}
                  {yourTurn === 0 && urgent === 0 && (
                    <span className="opacity-70">{items.length} פניות</span>
                  )}
                </div>
              </div>

              {/* cards */}
              <div className="mt-3.5 flex flex-col gap-2.5">
                {shown.map((o) => (
                  <KanbanCard key={o.id} opportunity={o} stage={stage} onAction={() => openDialog(o)} />
                ))}
                {shown.length === 0 && (
                  <div
                    className="rounded-[14px] border-[1.5px] border-dashed py-7 text-center text-[15px] text-muted-foreground"
                    style={{ borderColor: "#C6D2D8" }}
                  >
                    אין פניות
                  </div>
                )}
                {hidden > 0 && (
                  <button
                    onClick={() => setExpandedCols((p) => ({ ...p, [stage.num]: !p[stage.num] }))}
                    className="rounded-[14px] border border-border bg-card py-3 text-center text-[15px] font-bold text-primary transition-colors hover:bg-accent"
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
      <div className="mt-6 flex flex-wrap gap-7 text-base font-semibold text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="h-[18px] w-[18px] rounded-full" style={{ background: "#1F6B3A" }} />
          זמין
        </span>
        <span className="flex items-center gap-2">
          <span className="h-[18px] w-[18px] rounded-full" style={{ background: "#B83A1E" }} />
          לא זמין
        </span>
        <span className="flex items-center gap-2">
          <span
            className="h-[18px] w-[18px] rounded-full border-2 bg-card"
            style={{ borderColor: "#7A8D97" }}
          />
          טרם ענה
        </span>
      </div>

      <CardActionDialog opportunity={dialogOppCurrent} onClose={closeDialog} onUpdate={updateOpp} />
    </div>
  );
}

function HeroStat({ value, label }) {
  return (
    <div
      className="min-w-[130px] rounded-[18px] px-7 py-5 text-center md:min-w-[170px] md:px-8"
      style={{
        background: "rgba(255,255,255,0.1)",
        border: "1px solid rgba(255,255,255,0.22)",
      }}
    >
      <b className="block text-[52px] leading-none font-black md:text-[76px]">{value}</b>
      <span className="mt-2.5 block text-base font-bold md:text-lg" style={{ color: "#CFE6E8" }}>
        {label}
      </span>
    </div>
  );
}

function TaskRow({ task, index, onClick }) {
  const Icon = task.icon;
  const stage = stageByStatus(task.status);
  const fg = `hsl(${stage.fg})`;
  return (
    <div
      onClick={onClick}
      className={`rise-anim flex cursor-pointer items-center gap-4 px-5 py-5 transition-colors hover:bg-[#F3F9F9] md:gap-5 md:px-7 ${index > 0 ? "border-t border-border" : ""}`}
      style={{ animationDelay: `${0.1 + index * 0.08}s` }}
    >
      <span
        className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-xl font-black text-white"
        style={{ background: fg }}
      >
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <Link
            to="/opportunities/$id"
            params={{ id: task.id }}
            onClick={(e) => e.stopPropagation()}
            className="text-[18px] font-extrabold text-foreground transition-colors hover:text-primary hover:underline md:text-[21px]"
          >
            {task.org}
          </Link>
          {task.urgent && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[14px] font-bold md:text-[15px]"
              style={{ background: "#FDE8E2", color: "#A8341C" }}
            >
              <AlertCircle className="h-3.5 w-3.5" />
              דחוף · בעוד {task.daysLeft} יום
            </span>
          )}
        </div>
        <div className="mt-1 flex items-center gap-2.5 text-[15px] text-muted-foreground md:text-[17px]">
          <span>{task.desc}</span>
          <span>·</span>
          <b className="font-semibold text-foreground">{formatDate(task.date)}</b>
        </div>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        className="inline-flex h-11 shrink-0 items-center gap-2 rounded-[10px] px-5 text-[15px] font-bold text-white transition-opacity hover:opacity-90 md:text-base"
        style={{ background: fg }}
      >
        <Icon className="h-4 w-4" />
        <span className="hidden min-[420px]:inline">{task.action}</span>
      </button>
    </div>
  );
}

function KanbanCard({ opportunity, stage, onAction }) {
  const o = opportunity;
  const urgent = isUrgent(o);
  const actionLabel =
    o.status === "מרצה נבחר" && !o.lecturer ? "בחירת מרצה" : ACTION_LABELS[o.status];
  const fg = `hsl(${stage.fg})`;
  return (
    <div
      onClick={onAction}
      className="cursor-pointer rounded-[14px] border border-border bg-card p-3.5 transition-all hover:border-primary hover:shadow-[0_6px_16px_rgba(23,46,59,0.1)]"
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          to="/opportunities/$id"
          params={{ id: o.id }}
          onClick={(e) => e.stopPropagation()}
          className="text-[16px] font-extrabold leading-tight text-foreground transition-colors hover:text-primary hover:underline md:text-[18px]"
        >
          {o.org}
        </Link>
        {urgent && (
          <span
            className="shrink-0 rounded-full px-2 py-0.5 text-[12px] font-bold md:text-[13px]"
            style={{ background: "#FDE8E2", color: "#A8341C" }}
          >
            דחוף
          </span>
        )}
      </div>
      <div className="mt-2 text-[14px] text-muted-foreground md:text-[15px]">
        {formatDate(o.date)}{o.time ? ` · ${o.time}` : ""}
      </div>
      {/* Answer dots for stages 3-4 */}
      {(stage.num === 3 || stage.num === 4) &&
        (o.answers?.approved > 0 || o.answers?.declined > 0 || o.answers?.pending > 0) && (
          <div className="mt-2.5 flex gap-2">
            {Array.from({ length: o.answers.approved }).map((_, i) => (
              <span
                key={`a${i}`}
                className="h-[18px] w-[18px] rounded-full"
                style={{ background: "#1F6B3A", boxShadow: "0 0 0 2px #fff" }}
              />
            ))}
            {Array.from({ length: o.answers.declined }).map((_, i) => (
              <span
                key={`d${i}`}
                className="h-[18px] w-[18px] rounded-full"
                style={{ background: "#B83A1E", boxShadow: "0 0 0 2px #fff" }}
              />
            ))}
            {Array.from({ length: o.answers.pending }).map((_, i) => (
              <span
                key={`p${i}`}
                className="h-[18px] w-[18px] rounded-full border-2 bg-card"
                style={{ borderColor: "#7A8D97", boxShadow: "0 0 0 2px #fff" }}
              />
            ))}
          </div>
        )}
      {actionLabel && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onAction();
          }}
          className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] px-3 text-[14px] font-bold text-white transition-opacity hover:opacity-90 md:text-[15px]"
          style={{ background: fg }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function buildTasks(rows) {
  const tasks = [];
  rows.forEach((o) => {
    let action, desc, icon;
    switch (o.status) {
      case "חדשה":
        action = "חזרה ללקוח";
        desc = "שיחת אימות פרטים ומחיר";
        icon = Phone;
        break;
      case "פרטים אושרו":
        action = "פנייה למרצים";
        desc = "שליחת זימוני זמינות";
        icon = Send;
        break;
      case "ממתין לתשובות":
        if (o.answers?.approved > 0) {
          action = "בחירת מרצה";
          desc = `${o.answers.approved} מרצים אישרו זמינות`;
          icon = UserCheck;
        } else {
          action = "שליחת תזכורת";
          desc = `${o.answers?.pending || 0} מרצים טרם ענו`;
          icon = Clock;
        }
        break;
      case "מרצה נבחר":
        if (o.lecturer) {
          action = "אישור ושליחה";
          desc = "שליחת פרטים למרצה וללקוח";
          icon = Send;
        } else {
          action = "בחירת מרצה";
          desc = `${o.answers?.approved || 0} מרצים אישרו זמינות`;
          icon = UserCheck;
        }
        break;
      case "אושרה":
        action = "סימון בוצעה";
        desc = "לסמן כבוצעה לאחר ההרצאה";
        icon = CheckCircle2;
        break;
      default:
        return;
    }
    const daysLeft = daysUntil(o.date);
    tasks.push({
      id: o.id,
      org: o.org,
      desc,
      action,
      icon,
      date: o.date,
      daysLeft,
      urgent: o.boardState === "open" && daysLeft <= 14 && daysLeft >= 0,
      status: o.status,
    });
  });
  tasks.sort((a, b) => a.date.localeCompare(b.date));
  return tasks;
}

const ACTION_LABELS = {
  חדשה: "חזרה ללקוח",
  "פרטים אושרו": "פנייה למרצים",
  "ממתין לתשובות": "בחירת מרצה",
  "מרצה נבחר": "אישור ושליחה",
  אושרה: "סימון בוצעה",
};

function isYourTurn(o) {
  switch (o.status) {
    case "חדשה":
    case "פרטים אושרו":
    case "מרצה נבחר":
      return true;
    case "ממתין לתשובות":
      return o.answers?.approved === 0;
    case "אושרה":
      return daysUntil(o.date) <= 0;
    default:
      return false;
  }
}

// דחוף — רק להזדמנות פתוחה, לפי כלל התאריך הקיים.
function isUrgent(o) {
  return o.boardState === "open" && daysUntil(o.date) <= 14;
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