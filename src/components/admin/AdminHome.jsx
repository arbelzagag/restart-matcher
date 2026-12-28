import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { BOARD_GROUPS } from "@/lib/board-groups";
import { AssignmentRiskAlert } from "./AssignmentRiskAlert";
import BoardToolbar from "./board/BoardToolbar";
import BoardFilters from "./board/BoardFilters";
import BoardOverview from "./board/BoardOverview";
import BoardGroup from "./board/BoardGroup";
import BoardEmptyState from "./board/BoardEmptyState";

import { LANE_SORT, recentDone } from "@/lib/board-cards";
import { FILTERS, filterTest, inCategory, emptyMessage } from "@/lib/board-filters";
import { readBoardPrefs, writeBoardPrefs } from "@/lib/board-prefs";
import { inDisplayScope } from "@/lib/display-scope";

export function AdminHome() {
  const navigate = useNavigate();
  const { opportunities, lecturers } = useOpportunityStore();
  // פרטי המרצה (שם וטלפון) — לחלוניות ולוואטסאפ מתוך הכרטיס.
  const lecturerOf = useMemo(() => {
    const byId = new Map(lecturers.map((l) => [l.id, l]));
    return (id) => byId.get(id) || null;
  }, [lecturers]);
  const [filter, setFilter] = useState("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState({});
  const [expanded, setExpanded] = useState({});
  const [range, setRange] = useState(30);
  const [ready, setReady] = useState(false);
  const scrollRestored = useRef(false);

  // שחזור סביבת העבודה — מסנן, קטגוריה, חיפוש והשלבים שנפתחו — גם אחרי רענון.
  useEffect(() => {
    const prefs = readBoardPrefs();
    setFilter(prefs.filter);
    setCategory(prefs.category);
    setQuery(prefs.query);
    setCollapsed(prefs.collapsed);
    setExpanded(prefs.expanded);
    setRange(prefs.range);
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) writeBoardPrefs({ filter, category, query, collapsed, expanded, range });
  }, [ready, filter, category, query, collapsed, expanded, range]);

  // שמירת מיקום הגלילה בזמן הגלילה, לחזרה מדויקת ללוח.
  useEffect(() => {
    let timer;
    const save = () => {
      clearTimeout(timer);
      timer = setTimeout(() => writeBoardPrefs({ scroll: window.scrollY }), 250);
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
    requestAnimationFrame(() => window.scrollTo(0, prefs.scroll || 0));
  }, [ready, opportunities.length]);

  // תצוגה בלבד: היקף התצוגה (נתוני הדמו מוסתרים) מוגדר במקום אחד, משותף ללוח ולמסך ״לוח הרצאות״.
  const shown = useMemo(() => opportunities.filter(inDisplayScope), [opportunities]);
  const opps = useMemo(() => shown.filter((o) => o.boardState === "open"), [shown]);
  // ״התקיימו לאחרונה״ — מחוץ לספירת הפעילות.
  const done = useMemo(() => recentDone(shown.filter((o) => o.boardState === "done"), range), [shown, range]);
  const openOpp = (o) => {
    writeBoardPrefs({ scroll: window.scrollY });
    navigate({ to: "/inquiries/$id", params: { id: o.id } });
  };

  // הקטגוריה והחיפוש חלים על הכל — גם על מוני המסננים, כך שהמונה על כל מסנן תואם למה שיוצג בלחיצה עליו.
  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const keep = (o) => inCategory(o, category) && (!q || [o.org, o.contact, o.topic, o.number].some((v) => String(v || "").toLowerCase().includes(q)));
    return { open: opps.filter(keep), done: done.filter(keep) };
  }, [opps, done, category, query]);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.key, scoped.open.filter(f.test).length])), [scoped]);
  // הסיכום בכותרת — תמיד על כל הפניות הפעילות בלוח, בלי קשר לסינון.
  const totals = useMemo(() => ({ all: opps.length }), [opps]);

  const byStatus = useMemo(() => {
    const test = filterTest(filter);
    const m = {};
    scoped.open.filter(test).forEach((o) => (m[o.status] ||= []).push(o));
    Object.entries(LANE_SORT).forEach(([status, sort]) => m[status]?.sort(sort));
    m["בוצעה"] = filter === "all" ? scoped.done : [];
    return m;
  }, [scoped, filter]);

  const groups = category === "all" ? BOARD_GROUPS : BOARD_GROUPS.filter((g) => g.key === category);
  const results = groups.reduce((n, g) => n + g.lanes.reduce((k, l) => k + (byStatus[l.status]?.length || 0), 0), 0);

  // חיפוש או מסנן פעילים מציגים את כל התוצאות. בחירת קטגוריה מציגה אותה לבדה — שלושה כרטיסים ו״עוד N״ כרגיל.
  const narrowed = filter !== "all" || query.trim() !== "";
  const filtering = narrowed || category !== "all";
  const clearFilters = () => {
    setFilter("all");
    setCategory("all");
    setQuery("");
  };
  const toggleLane = (status) => setExpanded((e) => ({ ...e, [status]: !e[status] }));
  // בסינון, קטגוריה שיש בה תוצאות תמיד פתוחה; ניקוי הסינון מחזיר את המצב השמור.
  const groupOpen = (g) => (filtering && g.lanes.some((l) => byStatus[l.status]?.length) ? true : !collapsed[g.key]);
  const onNew = () => navigate({ to: "/inquiries/new" });

  return (
    <div className="board-cq min-h-screen bg-board-page pb-6">
      <div className="z-20 flex flex-col gap-2 border-b border-board-line bg-board-page/95 px-4 py-2 backdrop-blur lg:sticky lg:top-0 lg:px-6">
        <BoardToolbar totals={totals} query={query} setQuery={setQuery} onNew={onNew} />
        <BoardFilters counts={counts} filter={filter} setFilter={setFilter} category={category} setCategory={setCategory} onClear={filtering ? clearFilters : null} />
      </div>
      <div className="flex flex-col gap-3 px-4 pt-3 lg:px-6">
        <AssignmentRiskAlert opps={opps} />
        <BoardOverview opps={shown} lecturerOf={lecturerOf} onAllTasks={() => { clearFilters(); setFilter("mine"); }} />
        {results === 0 ? (
          <BoardEmptyState {...emptyMessage({ filter, category, query })} onClear={filtering ? clearFilters : null} onNew={onNew} />
        ) : (
          <div className="flex flex-col gap-3">
            {groups.map((g) => (
              <BoardGroup
                key={g.key}
                group={g}
                open={groupOpen(g)}
                onToggle={() => setCollapsed((c) => ({ ...c, [g.key]: !c[g.key] }))}
                byStatus={byStatus}
                expanded={expanded}
                onToggleLane={toggleLane}
                lecturerOf={lecturerOf}
                onOpen={openOpp}
                range={range}
                onRangeChange={setRange}
                filtering={narrowed}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminHome;
