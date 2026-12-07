import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { nextActionOf } from "@/lib/next-action";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { BOARD_GROUPS } from "@/lib/board-groups";
import { AssignmentRiskAlert } from "./AssignmentRiskAlert";
import BoardToolbar from "./board/BoardToolbar";
import BoardGroup from "./board/BoardGroup";
import IconStyleShowcase from "./board/IconStyleShowcase";

import { LANE_SORT, recentDone, RECENT_MAX, isUrgentCard } from "@/lib/board-cards";
import { readBoardPrefs, writeBoardPrefs, readLaneScroll } from "@/lib/board-prefs";

const SHOWN_ORGS = ["test", "test1"];
const SHOWN_FROM = "2026-12-05";

const needsNir = (o) => o.assignmentAtRisk || nextActionOf(o)?.needsNir;
const PREDICATES = { all: () => true, mine: needsNir, urgent: isUrgentCard, risk: (o) => o.assignmentAtRisk };

export function AdminHome() {
  const navigate = useNavigate();
  const { opportunities, lecturers } = useOpportunityStore();
  const nameOf = useMemo(() => {
    const names = new Map(lecturers.map((l) => [l.id, l.name]));
    return (id) => names.get(id) || "";
  }, [lecturers]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState({});
  const [range, setRange] = useState(30);
  const [ready, setReady] = useState(false);
  const [showIcons, setShowIcons] = useState(true);
  const scrollRestored = useRef(false);

  // שחזור סביבת העבודה — מסנן, חיפוש ומצב קטגוריות — גם אחרי רענון.
  useEffect(() => {
    const prefs = readBoardPrefs();
    setFilter(prefs.filter);
    setQuery(prefs.query);
    setCollapsed(prefs.collapsed);
    setRange(prefs.range);
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) writeBoardPrefs({ filter, query, collapsed, range });
  }, [ready, filter, query, collapsed, range]);

  // שמירת מיקום הגלילה (עמוד ורשימות) בזמן הגלילה, לחזרה מדויקת ללוח.
  useEffect(() => {
    let timer;
    const save = () => {
      clearTimeout(timer);
      timer = setTimeout(() => writeBoardPrefs({ scroll: window.scrollY, lanes: readLaneScroll() }), 250);
    };
    window.addEventListener("scroll", save, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", save, true);
    };
  }, []);

  // שחזור מיקום הגלילה לאחר שהנתונים נטענו.
  useEffect(() => {
    if (!ready || scrollRestored.current || !opportunities.length) return;
    scrollRestored.current = true;
    const prefs = readBoardPrefs();
    requestAnimationFrame(() => {
      window.scrollTo(0, prefs.scroll || 0);
      document.querySelectorAll("[data-board-lane]").forEach((el) => {
        const top = prefs.lanes[el.getAttribute("data-board-lane")];
        if (top) el.scrollTop = top;
      });
    });
  }, [ready, opportunities.length]);

  // תצוגה בלבד: בלוח מוצגות רק הפניות של TEST ו-TEST1. שאר הנתונים נשמרים במערכת.
  // פניות חדשות (מהיום והלאה) מוצגות תמיד.
  const shown = useMemo(() => opportunities.filter((o) => SHOWN_ORGS.includes(String(o.org || "").trim().toLowerCase()) || String(o.createdDate || "") >= SHOWN_FROM), [opportunities]);
  const opps = useMemo(() => shown.filter((o) => o.boardState === "open"), [shown]);
  // ״התקיימו לאחרונה״ — מחוץ לספירת הפעילות.
  const done = useMemo(() => recentDone(shown.filter((o) => o.boardState === "done"), range), [shown, range]);
  const openOpp = (o) => {
    writeBoardPrefs({ scroll: window.scrollY, lanes: readLaneScroll() });
    navigate({ to: "/inquiries/$id", params: { id: o.id } });
  };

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

  // חיפוש או סינון פעילים פותחים כל קטגוריה שיש בה תוצאות; ניקויים מחזיר את המצב השמור.
  const filtering = filter !== "all" || query.trim() !== "";
  const groupOpen = (g) => (filtering && g.lanes.some((l) => (byStatus[l.status] || []).length) ? true : collapsed[g.key] !== true);
  const toggleGroup = (g) => setCollapsed((c) => ({ ...c, [g.key]: c[g.key] !== true }));

  return (
    <div className="min-h-screen bg-board-page pb-6">
      <div className="sticky top-14 z-20 border-b border-board-line bg-board-page/95 px-4 py-2 backdrop-blur lg:top-0 lg:px-6">
        <BoardToolbar counts={counts} filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} onNew={() => navigate({ to: "/inquiries/new" })} />
      </div>
      <div className="px-4 pt-3 lg:px-6">
        <AssignmentRiskAlert opps={opps} onOpen={openOpp} />
        {showIcons ? (
          <IconStyleShowcase
            countOf={(g) => g.lanes.filter((l) => !l.history).reduce((n, l) => n + (byStatus[l.status]?.length || 0), 0)}
            onHide={() => setShowIcons(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setShowIcons(true)}
            className="mt-3 text-[12.5px] font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            הצג דוגמאות לשילוב האייקונים
          </button>
        )}
        <div className="mt-3 flex flex-col gap-3">
          {BOARD_GROUPS.map((g) => (
            <BoardGroup
              key={g.key}
              group={g}
              open={groupOpen(g)}
              onToggle={() => toggleGroup(g)}
              byStatus={byStatus}
              nameOf={nameOf}
              onOpen={openOpp}
              range={range}
              onRangeChange={setRange}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default AdminHome;