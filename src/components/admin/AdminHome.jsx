import { useState, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Phone, Send, Clock, UserCheck, CheckCircle2, AlertCircle, Plus } from "lucide-react";
import { useOpenOpportunities, useOpportunityStore } from "@/lib/opportunityStore";
import { STAGES, stageByStatus } from "@/lib/stages";
import { CardActionDialog } from "./CardActionDialog";
import { UpdatesPopover } from "./UpdatesPopover";
import { NewOpportunityDialog } from "./NewOpportunityDialog";
import { AssignmentRiskAlert } from "./AssignmentRiskAlert";

const BG_IMG =
  "https://media.base44.com/images/public/6b087298172b0231dc9c3b19/0765fa5c69e676909cf439e4af4747d0_generated_44617e8a.jpg";

export function AdminHome() {
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [expandedCols, setExpandedCols] = useState({});
  const [newOppOpen, setNewOppOpen] = useState(false);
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
    <div className="relative min-h-screen" style={{ background: "#edf3f5" }}>
      {/* Background image + scrim */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[400px]"
        style={{
          backgroundImage: `url(${BG_IMG})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          opacity: 0.55,
        }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[400px]"
        style={{ background: "linear-gradient(180deg, rgba(237,243,245,.2), #edf3f5)" }}
      />

      {/* Content */}
      <div className="relative px-6 py-8 md:px-10">
        {/* ── Hero ── */}
        <div
          className="rise-anim flex flex-wrap items-center gap-5 rounded-2xl border p-4 md:p-5"
          style={{ background: "rgba(255,255,255,.72)", borderColor: "#d5e1e5" }}
        >
          <div className="min-w-0 flex-1">
            <h1 className="text-[26px] font-bold leading-tight md:text-[30px]" style={{ color: "#23404b" }}>
              בוקר טוב, ניר
            </h1>
            <p className="mt-1.5 text-[15px] font-medium" style={{ color: "#466b78" }}>
              {opps.length} פניות מחכות לך{urgentCount > 0 && <>, {urgentCount} דחופות</>}
            </p>
          </div>
          <div className="flex gap-2.5">
            <HeroStat value={opps.length} label="פניות" />
            <HeroStat value={urgentCount} label="דחוף" />
            <HeroStat value={yourTurnCount} label="תורך" />
          </div>
          <button onClick={() => setNewOppOpen(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> הוספת פנייה
          </button>
          <div className="updates-hero">
            <UpdatesPopover />
          </div>
        </div>

        <AssignmentRiskAlert opps={opps} onOpen={openDialog} />

        {/* ── תורך עכשיו ── */}
        <h2 className="mb-2.5 mt-7 text-xl font-bold" style={{ color: "#23404b" }}>
          תורך עכשיו
        </h2>
        <div
          className="overflow-hidden rounded-[14px] border"
          style={{ background: "#fff", borderColor: "#d5e1e5", boxShadow: "0 2px 10px rgba(70,107,120,.07)" }}
        >
          {visibleTasks.map((t, i) => (
            <TaskRow key={t.id} task={t} index={i} onClick={() => openDialog(t)} />
          ))}
          {hiddenTasks > 0 && !showAllTasks && (
            <button
              onClick={() => setShowAllTasks(true)}
              className="flex w-full items-center justify-center gap-1.5 border-t py-2.5 text-sm font-semibold transition-colors hover:bg-[#edf3f5]"
              style={{ borderColor: "#e3ecef", color: "#466b78" }}
            >
              <ChevronDown className="h-3.5 w-3.5" />
              הצגת עוד {hiddenTasks} משימות
            </button>
          )}
          {showAllTasks && tasks.length > 5 && (
            <button
              onClick={() => setShowAllTasks(false)}
              className="flex w-full items-center justify-center gap-1.5 border-t py-2.5 text-sm font-semibold transition-colors hover:bg-[#edf3f5]"
              style={{ borderColor: "#e3ecef", color: "#466b78" }}
            >
              <ChevronDown className="h-3.5 w-3.5 rotate-180" />
              הצג פחות
            </button>
          )}
          {tasks.length === 0 && (
            <div className="border-t py-5 text-center text-sm" style={{ borderColor: "#e3ecef", color: "#466b78" }}>
              אין פניות דחופות כרגע
            </div>
          )}
        </div>

        {/* ── כל הפניות ── */}
        <h2 className="mb-2.5 mt-7 text-xl font-bold" style={{ color: "#23404b" }}>
          כל הפניות
        </h2>
        <div className="space-y-2.5">
          {STAGES.map((stage, idx) => {
            const items = byStage[stage.num] || [];
            const expanded = expandedCols[stage.num];
            const shown = expanded ? items : items.slice(0, 4);
            const hidden = items.length - shown.length;
            const yourTurn = items.filter((o) => isYourTurn(o)).length;
            const urgent = items.filter((o) => isUrgent(o)).length;
            const fg = `hsl(${stage.fg})`;
            return (
              <div
                key={stage.num}
                className="rise-anim overflow-hidden rounded-[14px] border"
                style={{
                  background: "#fff",
                  borderColor: "#d5e1e5",
                  boxShadow: "0 2px 10px rgba(70,107,120,.06)",
                  animationDelay: `${0.2 + idx * 0.1}s`,
                }}
              >
                {/* Stage header */}
                <div
                  className="flex items-center gap-3.5 px-4 py-2.5"
                  style={{ background: "hsl(200 29% 97%)", borderBottom: "1px solid #e3ecef" }}
                >
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                    style={{ background: fg }}
                  >
                    {stage.num}
                  </span>
                  <span className="min-w-[100px] text-base font-bold md:min-w-[120px]" style={{ color: fg }}>
                    {stage.label}
                  </span>
                  {/* Progress bar */}
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: "#d5e1e5" }}>
                    <div
                      className="fill-anim h-full rounded-full"
                      style={{ background: fg, transformOrigin: "right", animationDelay: `${0.2 + idx * 0.1}s` }}
                    />
                  </div>
                  {/* Count */}
                  <span className="text-[22px] font-bold leading-none" style={{ color: fg }}>
                    {items.length}
                  </span>
                  {/* Meta */}
                  <div
                    className="hidden min-w-[130px] items-center gap-2 text-[13px] font-semibold md:flex"
                    style={{ color: "#466b78" }}
                  >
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

                {/* Cards */}
                <div className="flex flex-wrap gap-2.5 p-3 md:px-4">
                  {shown.map((o) => (
                    <MiniCard key={o.id} opportunity={o} stage={stage} onAction={() => openDialog(o)} />
                  ))}
                  {shown.length === 0 && (
                    <div
                      className="w-full rounded-[10px] border-[1.5px] border-dashed py-3 text-center text-sm"
                      style={{ borderColor: "#c6d2d8", color: "#466b78" }}
                    >
                      אין פניות
                    </div>
                  )}
                  {hidden > 0 && (
                    <button
                      onClick={() => setExpandedCols((p) => ({ ...p, [stage.num]: !p[stage.num] }))}
                      className="self-stretch rounded-[10px] border px-4 text-sm font-semibold transition-colors hover:bg-[#edf3f5]"
                      style={{ borderColor: "#d5e1e5", color: "#466b78" }}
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
        <div className="mt-4 flex flex-wrap gap-6 text-sm font-semibold" style={{ color: "#466b78" }}>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full" style={{ background: "#1f6b3a" }} />
            זמין
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full" style={{ background: "#b83a1e" }} />
            לא זמין
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full border-2 bg-white" style={{ borderColor: "#7a8d97" }} />
            טרם ענה
          </span>
        </div>

        <CardActionDialog opportunity={dialogOppCurrent} onClose={closeDialog} onUpdate={updateOpp} />
        <NewOpportunityDialog open={newOppOpen} onClose={() => setNewOppOpen(false)} />
      </div>
    </div>
  );
}

function HeroStat({ value, label }) {
  return (
    <div
      className="min-w-[84px] rounded-xl border px-4 py-2 text-center"
      style={{ background: "#fff", borderColor: "#d5e1e5" }}
    >
      <b className="block text-2xl font-bold leading-tight" style={{ color: "#23404b" }}>
        {value}
      </b>
      <span className="text-xs font-medium" style={{ color: "#466b78" }}>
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
      className={`rise-anim flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors hover:bg-[#f3f8f9] ${
        index > 0 ? "border-t" : ""
      }`}
      style={{ animationDelay: `${0.1 + index * 0.08}s`, borderColor: "#e3ecef" }}
    >
      <span
        className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-white"
        style={{ background: fg }}
      >
        {index + 1}
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
        <Link
          to="/opportunities/$id"
          params={{ id: task.id }}
          onClick={(e) => e.stopPropagation()}
          className="text-[15px] font-bold transition-colors hover:underline"
          style={{ color: "#23404b" }}
        >
          {task.org}
        </Link>
        {task.urgent && (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
            style={{ background: "#fde8e2", color: "#a8341c" }}
          >
            <AlertCircle className="h-3 w-3" />
            דחוף · בעוד {task.daysLeft} יום
          </span>
        )}
        <span className="text-[13px] font-medium" style={{ color: "#466b78" }}>
          {task.desc} · <b className="font-semibold" style={{ color: "#23404b" }}>{formatDate(task.date)}</b>
        </span>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[9px] px-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        style={{ background: fg }}
      >
        <Icon className="h-3.5 w-3.5" />
        <span className="hidden min-[420px]:inline">{task.action}</span>
      </button>
    </div>
  );
}

function MiniCard({ opportunity, stage, onAction }) {
  const o = opportunity;
  const urgent = isUrgent(o);
  const actionLabel =
    o.status === "מרצה נבחר" && !o.lecturer ? "בחירת מרצה" : ACTION_LABELS[o.status];
  const fg = `hsl(${stage.fg})`;
  return (
    <div
      onClick={onAction}
      className="flex w-[196px] max-w-full cursor-pointer flex-col gap-1.5 rounded-[10px] border border-[#d5e1e5] p-2.5 transition-all hover:border-[#466b78] hover:shadow-[0_4px_12px_rgba(70,107,120,0.15)]"
      style={{ background: "#fff" }}
    >
      <div className="flex items-start justify-between gap-1.5">
        <Link
          to="/opportunities/$id"
          params={{ id: o.id }}
          onClick={(e) => e.stopPropagation()}
          className="text-sm font-bold leading-tight transition-colors hover:underline"
          style={{ color: "#23404b" }}
        >
          {o.org}
        </Link>
        {urgent && (
          <span
            className="shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-bold"
            style={{ background: "#fde8e2", color: "#a8341c" }}
          >
            דחוף
          </span>
        )}
      </div>
      <div className="text-xs font-medium" style={{ color: "#466b78" }}>
        {formatDate(o.date)}{o.time ? ` · ${o.time}` : ""}
      </div>
      {/* Answer dots for stages 3-4 */}
      {(stage.num === 3 || stage.num === 4) &&
        (o.answers?.approved > 0 || o.answers?.declined > 0 || o.answers?.pending > 0) && (
          <div className="flex gap-1.5">
            {Array.from({ length: o.answers.approved }).map((_, i) => (
              <span
                key={`a${i}`}
                className="h-3 w-3 rounded-full"
                style={{ background: "#1f6b3a", boxShadow: "0 0 0 2px #fff" }}
              />
            ))}
            {Array.from({ length: o.answers.declined }).map((_, i) => (
              <span
                key={`d${i}`}
                className="h-3 w-3 rounded-full"
                style={{ background: "#b83a1e", boxShadow: "0 0 0 2px #fff" }}
              />
            ))}
            {Array.from({ length: o.answers.pending }).map((_, i) => (
              <span
                key={`p${i}`}
                className="h-3 w-3 rounded-full border-2 bg-white"
                style={{ borderColor: "#7a8d97", boxShadow: "0 0 0 2px #fff" }}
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
          className="mt-0.5 inline-flex h-[30px] w-full items-center justify-center gap-1.5 rounded-[8px] text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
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