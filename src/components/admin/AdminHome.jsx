import { useState, useMemo } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, AlertCircle, Plus } from "lucide-react";
import { nextActionOf, daysUntil } from "@/lib/next-action";
import { useOpenOpportunities, useOpportunityStore } from "@/lib/opportunityStore";
import { STAGES, stageByStatus } from "@/lib/stages";
import { CardActionDialog } from "./CardActionDialog";
import { UpdatesPopover } from "./UpdatesPopover";
import { AssignmentRiskAlert } from "./AssignmentRiskAlert";

const BG_IMG =
  "https://media.base44.com/images/public/6b087298172b0231dc9c3b19/0765fa5c69e676909cf439e4af4747d0_generated_44617e8a.jpg";

export function AdminHome() {
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [expandedCols, setExpandedCols] = useState({});
  const navigate = useNavigate();
  const { updateOpportunity } = useOpportunityStore();
  const opps = useOpenOpportunities();
  const [dialogOpp, setDialogOpp] = useState(null);

  const updateOpp = updateOpportunity;
  const openDialog = (o) => setDialogOpp(o);
  const closeDialog = () => setDialogOpp(null);

  const tasks = useMemo(() => buildTasks(opps), [opps]);
  const urgentCount = useMemo(() => opps.filter(isUrgent).length, [opps]);
  const visibleTasks = showAllTasks ? tasks : tasks.slice(0, 5);
  const hiddenTasks = tasks.length - 5;
  const yourTurnCount = tasks.length;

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
              שלום, ניר
            </h1>
            <p className="mt-1.5 text-[15px] font-medium" style={{ color: "#466b78" }}>
              {opps.length} פניות פתוחות · {yourTurnCount} דורשות את טיפולך{urgentCount > 0 && <> · {urgentCount} בשבועיים הקרובים</>}
            </p>
          </div>
          <div className="flex gap-2.5">
            <HeroStat value={opps.length} label="פתוחות" />
            <HeroStat value={yourTurnCount} label="לטיפולך" />
            <HeroStat value={urgentCount} label="דחופות" />
          </div>
          <button onClick={() => navigate({ to: "/inquiries/new" })} className="btn-primary">
            <Plus className="h-4 w-4" /> הוספת פנייה
          </button>
          <div className="updates-hero">
            <UpdatesPopover />
          </div>
        </div>

        <AssignmentRiskAlert opps={opps} onOpen={openDialog} />

        {/* ── דורש את טיפולך ── */}
        <h2 className="mb-2.5 mt-7 text-xl font-bold" style={{ color: "#23404b" }}>
          דורש את טיפולך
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
              אין כרגע פניות שדורשות את טיפולך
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
            const yourTurn = items.filter((o) => nextActionOf(o)?.needsNir).length;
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
                  <span className="min-w-[120px] text-base font-bold md:min-w-[190px]" style={{ color: fg }}>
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
                    {yourTurn > 0 && <span>{yourTurn} לטיפולך</span>}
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
            אישר זמינות
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full" style={{ background: "#b83a1e" }} />
            לא זמין
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full border-2 bg-white" style={{ borderColor: "#7a8d97" }} />
            טרם השיב
          </span>
        </div>

        <CardActionDialog opportunity={dialogOppCurrent} onClose={closeDialog} onUpdate={updateOpp} />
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
          to={pageOf(task)}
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
  const next = nextActionOf(o);
  const actionLabel = next?.action;
  const fg = `hsl(${stage.fg})`;
  return (
    <div
      onClick={onAction}
      className="flex w-[196px] max-w-full cursor-pointer flex-col gap-1.5 rounded-[10px] border border-[#d5e1e5] p-2.5 transition-all hover:border-[#466b78] hover:shadow-[0_4px_12px_rgba(70,107,120,0.15)]"
      style={{ background: "#fff" }}
    >
      <div className="flex items-start justify-between gap-1.5">
        <Link
          to={pageOf(o)}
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
      {next && (
        <div className="text-xs font-semibold" style={{ color: next.needsNir ? "#a8341c" : "#466b78" }}>
          {next.waiting}
        </div>
      )}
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
          className={`mt-0.5 inline-flex h-[30px] w-full items-center justify-center gap-1.5 rounded-[8px] text-[13px] font-semibold transition-opacity hover:opacity-90 ${next.needsNir ? "text-white" : "border"}`}
          style={next.needsNir ? { background: fg } : { borderColor: fg, color: fg, background: "#fff" }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

// פניות שהצעד הבא בהן הוא של ניר — מהקרובה ביותר.
function buildTasks(rows) {
  return rows
    .map((o) => ({ o, next: nextActionOf(o) }))
    .filter(({ next }) => next?.needsNir)
    .map(({ o, next }) => {
      const daysLeft = daysUntil(o.date);
      return {
        ...o,
        desc: next.desc,
        action: next.action,
        icon: next.icon,
        daysLeft,
        urgent: o.boardState === "open" && daysLeft <= 14 && daysLeft >= 0,
      };
    })
    .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
}

// דחוף — רק להזדמנות פתוחה, לפי כלל התאריך הקיים.
function isUrgent(o) {
  return o.boardState === "open" && daysUntil(o.date) <= 14;
}



// פניות בשלבי הבירור נפתחות בעמוד הפנייה; מהשלב הבא — בתיק הפנייה.
const pageOf = (o) => (["חדשה", "פרטים אושרו"].includes(o.status) ? "/inquiries/$id" : "/opportunities/$id");

function formatDate(d) {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${day}/${m}`;
}

export default AdminHome;