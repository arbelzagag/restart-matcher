import { useState, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { nextActionOf, daysUntil } from "@/lib/next-action";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { BOARD_GROUPS } from "@/lib/board-groups";
import { AssignmentRiskAlert } from "./AssignmentRiskAlert";
import BoardToolbar from "./board/BoardToolbar";
import BoardGroup from "./board/BoardGroup";
import InquirySheet from "./board/InquirySheet";
import { useBoardView } from "@/lib/board-view";
import { ChevronsDownUp, ChevronsUpDown } from "lucide-react";

const SHOWN_ORGS = ["test", "test1"];
const RECENT_DONE = 6;
const SHOWN_FROM = "2026-12-05";

const isUrgent = (o) => o.boardState === "open" && daysUntil(o.date) <= 14;
const needsNir = (o) => o.assignmentAtRisk || nextActionOf(o)?.needsNir;
const PREDICATES = { all: () => true, mine: needsNir, urgent: isUrgent, risk: (o) => o.assignmentAtRisk };
const byDate = (a, b) => (a.date || "9999").localeCompare(b.date || "9999");

export function AdminHome() {
  const navigate = useNavigate();
  const { opportunities } = useOpportunityStore();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  // תצוגה בלבד: בלוח מוצגות רק הפניות של TEST ו-TEST1. שאר הנתונים נשמרים במערכת.
  // פניות חדשות (מהיום והלאה) מוצגות תמיד.
  const shown = useMemo(() => opportunities.filter((o) => SHOWN_ORGS.includes(String(o.org || "").trim().toLowerCase()) || String(o.createdDate || "") >= SHOWN_FROM), [opportunities]);
  const opps = useMemo(() => shown.filter((o) => o.boardState === "open"), [shown]);
  // ״התקיימו לאחרונה״ — מחוץ לספירת הפעילות.
  const done = useMemo(() => shown.filter((o) => o.boardState === "done").sort((a, b) => byDate(b, a)).slice(0, RECENT_DONE), [shown]);
  const [openId, setOpenId] = useState(null);
  const openOpp = (o) => setOpenId(o.id);
  const view = useBoardView();
  const viewKeys = BOARD_GROUPS.flatMap((g) => [g.key, ...g.lanes.map((l) => `lane:${l.status}`)]);
  const anyOpen = view.anyOpen(viewKeys);

  const counts = useMemo(() => Object.fromEntries(Object.entries(PREDICATES).map(([k, p]) => [k, opps.filter(p).length])), [opps]);

  const byStatus = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (o) => !q || [o.org, o.contact, o.topic].some((v) => String(v || "").toLowerCase().includes(q));
    const m = {};
    opps.filter((o) => PREDICATES[filter](o) && match(o)).sort(byDate).forEach((o) => (m[o.status] ||= []).push(o));
    m["בוצעה"] = filter === "all" ? done.filter(match) : [];
    return m;
  }, [opps, done, filter, query]);

  return (
    <div className="min-h-screen bg-background px-5 py-6 md:px-8">
      <BoardToolbar counts={counts} filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} onNew={() => navigate({ to: "/inquiries/new" })} />
      <AssignmentRiskAlert opps={opps} onOpen={openOpp} />
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => view.setAll(viewKeys, !anyOpen)}
          className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-muted-foreground transition-colors hover:text-primary"
        >
          {anyOpen ? <ChevronsDownUp className="h-3.5 w-3.5" /> : <ChevronsUpDown className="h-3.5 w-3.5" />}
          {anyOpen ? "כווץ הכל" : "הרחב הכל"}
        </button>
      </div>
      <div className="mt-6 grid items-start gap-x-4 gap-y-8 xl:grid-cols-3">
        {BOARD_GROUPS.map((g) => (
          <BoardGroup key={g.key} group={g} byStatus={byStatus} isUrgent={isUrgent} onOpen={openOpp} view={view} />
        ))}
      </div>
      <InquirySheet id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

export default AdminHome;