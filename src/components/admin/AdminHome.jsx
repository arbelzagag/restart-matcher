import { useState, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { nextActionOf, daysUntil } from "@/lib/next-action";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { BOARD_GROUPS } from "@/lib/board-groups";
import { AssignmentRiskAlert } from "./AssignmentRiskAlert";
import BoardToolbar from "./board/BoardToolbar";
import BoardGroup from "./board/BoardGroup";

import { LANE_SORT, recentDone, RECENT_MAX } from "@/lib/board-cards";

const SHOWN_ORGS = ["test", "test1"];
const SHOWN_FROM = "2026-12-05";

const isUrgent = (o) => o.boardState === "open" && daysUntil(o.date) <= 14;
const needsNir = (o) => o.assignmentAtRisk || nextActionOf(o)?.needsNir;
const PREDICATES = { all: () => true, mine: needsNir, urgent: isUrgent, risk: (o) => o.assignmentAtRisk };

export function AdminHome() {
  const navigate = useNavigate();
  const { opportunities, lecturers } = useOpportunityStore();
  const nameOf = useMemo(() => {
    const names = new Map(lecturers.map((l) => [l.id, l.name]));
    return (id) => names.get(id) || "";
  }, [lecturers]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  // תצוגה בלבד: בלוח מוצגות רק הפניות של TEST ו-TEST1. שאר הנתונים נשמרים במערכת.
  // פניות חדשות (מהיום והלאה) מוצגות תמיד.
  const shown = useMemo(() => opportunities.filter((o) => SHOWN_ORGS.includes(String(o.org || "").trim().toLowerCase()) || String(o.createdDate || "") >= SHOWN_FROM), [opportunities]);
  const opps = useMemo(() => shown.filter((o) => o.boardState === "open"), [shown]);
  // ״התקיימו לאחרונה״ — מחוץ לספירת הפעילות.
  const done = useMemo(() => recentDone(shown.filter((o) => o.boardState === "done")), [shown]);
  const openOpp = (o) => navigate({ to: "/inquiries/$id", params: { id: o.id } });

  const counts = useMemo(() => Object.fromEntries(Object.entries(PREDICATES).map(([k, p]) => [k, opps.filter(p).length])), [opps]);

  const byStatus = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (o) => !q || [o.org, o.contact, o.topic].some((v) => String(v || "").toLowerCase().includes(q));
    const m = {};
    opps.filter((o) => PREDICATES[filter](o) && match(o)).forEach((o) => (m[o.status] ||= []).push(o));
    Object.entries(LANE_SORT).forEach(([status, sort]) => m[status]?.sort(sort));
    m["בוצעה"] = filter === "all" ? done.filter(match).slice(0, RECENT_MAX) : [];
    return m;
  }, [opps, done, filter, query]);

  return (
    <div className="min-h-screen bg-background px-4 py-5 lg:px-6">
      <BoardToolbar counts={counts} filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} onNew={() => navigate({ to: "/inquiries/new" })} />
      <AssignmentRiskAlert opps={opps} onOpen={openOpp} />
      <div className="mt-4 flex flex-col gap-3">
        {BOARD_GROUPS.map((g) => (
          <BoardGroup key={g.key} group={g} byStatus={byStatus} nameOf={nameOf} onOpen={openOpp} />
        ))}
      </div>
    </div>
  );
}

export default AdminHome;