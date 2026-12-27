import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useOpportunityStore } from "@/lib/opportunityStore";
import { BOARD_GROUPS } from "@/lib/board-groups";
import { AssignmentRiskAlert } from "./AssignmentRiskAlert";
import BoardToolbar from "./board/BoardToolbar";
import BoardGroup from "./board/BoardGroup";
import BoardEmptyState from "./board/BoardEmptyState";

import { LANE_SORT, recentDone } from "@/lib/board-cards";
import { FILTERS, filterTest, inCategory, emptyMessage } from "@/lib/board-filters";
import { readBoardPrefs, writeBoardPrefs, readLaneScroll } from "@/lib/board-prefs";
import { inDisplayScope } from "@/lib/display-scope";

export function AdminHome() {
  const navigate = useNavigate();
  const { opportunities, lecturers } = useOpportunityStore();
  const nameOf = useMemo(() => {
    const names = new Map(lecturers.map((l) => [l.id, l.name]));
    return (id) => names.get(id) || "";
  }, [lecturers]);
  // פרטי המרצה (שם וטלפון) — לחלוניות ולוואטסאפ מתוך הכרטיס.
  const lecturerOf = useMemo(() => {
    const byId = new Map(lecturers.map((l) => [l.id, l]));
    return (id) => byId.get(id) || null;
  }, [lecturers]);
  const [filter, setFilter] = useState("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState({});
  const [range, setRange] = useState(30);
  const [ready, setReady] = useState(false);
  const scrollRestored = useRef(false);

  // שחזור סביבת העבודה — מסנן, קטגוריה, חיפוש ומצב קטגוריות — גם אחרי רענון.
  useEffect(() => {
    const prefs = readBoardPrefs();
    setFilter(prefs.filter);
    setCategory(prefs.category);
    setQuery(prefs.query);
    setCollapsed(prefs.collapsed);
    setRange(prefs.range);
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) writeBoardPrefs({ filter, category, query, collapsed, range });
  }, [ready, filter, category, query, collapsed, range]);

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

  // תצוגה בלבד: היקף התצוגה (נתוני הדמו מוסתרים) מוגדר במקום אחד, משותף ללוח ולמסך ״לוח הרצאות״.
  const shown = useMemo(() => opportunities.filter(inDisplayScope), [opportunities]);
  const opps = useMemo(() => shown.filter((o) => o.boardState === "open"), [shown]);
  // ״התקיימו לאחרונה״ — מחוץ לספירת הפעילות.
  // הרצאה נשארת כאן עד שמסמנים שהלקוח שילם (או שהטיפול הסתיים); אחר כך היא ברשימת ״הושלמו״ בלוח ההרצאות.
  const allDone = useMemo(() => shown.filter((o) => o.boardState === "done" && !o.closed), [shown]);
  const openOpp = (o) => {
    writeBoardPrefs({ scroll: window.scrollY, lanes: readLaneScroll() });
    navigate({ to: "/inquiries/$id", params: { id: o.id } });
  };

  // הקטגוריה והחיפוש חלים על הכל — גם על מוני המסננים, כך שהמונה על כל מסנן תואם למה שיוצג בלחיצה עליו.
  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const keep = (o) => inCategory(o, category) && (!q || [o.org, o.contact, o.topic].some((v) => String(v || "").toLowerCase().includes(q)));
    const unpaid = allDone.filter(keep);
    const done = recentDone(unpaid, range);
    return { open: opps.filter(keep), done, olderUnpaid: unpaid.length - done.length };
  }, [opps, allDone, range, category, query]);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.key, scoped.open.filter(f.test).length])), [scoped]);
  // הסיכום בכותרת — תמיד על כל הפניות הפעילות בלוח, בלי קשר לסינון.
  const totals = useMemo(() => ({ all: opps.length, mine: opps.filter(filterTest("mine")).length }), [opps]);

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

  // חיפוש או סינון פעילים פותחים כל קטגוריה שיש בה תוצאות; ניקויים מחזיר את המצב השמור.
  const filtering = filter !== "all" || category !== "all" || query.trim() !== "";
  const clearFilters = () => {
    setFilter("all");
    setCategory("all");
    setQuery("");
  };
  const groupOpen = (g) => (filtering && g.lanes.some((l) => (byStatus[l.status] || []).length) ? true : collapsed[g.key] !== true);
  const toggleGroup = (g) => setCollapsed((c) => ({ ...c, [g.key]: c[g.key] !== true }));

  return (
    <div className="min-h-screen bg-board-page pb-6">
      <div className="sticky top-14 z-20 border-b border-board-line bg-board-page/95 px-4 py-2 backdrop-blur lg:top-0 lg:px-6">
        <BoardToolbar
          counts={counts}
          totals={totals}
          filter={filter}
          setFilter={setFilter}
          category={category}
          setCategory={setCategory}
          query={query}
          setQuery={setQuery}
          onClear={filtering ? clearFilters : null}
          onNew={() => navigate({ to: "/inquiries/new" })}
        />
      </div>
      <div className="px-4 pt-3 lg:px-6">
        <AssignmentRiskAlert opps={opps} onOpen={openOpp} />
        {results === 0 ? (
          <BoardEmptyState
            {...emptyMessage({ filter, category, query })}
            onClear={filtering ? clearFilters : null}
            onNew={() => navigate({ to: "/inquiries/new" })}
          />
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            {groups.map((g) => (
              <BoardGroup
                key={g.key}
                group={g}
                open={groupOpen(g)}
                onToggle={() => toggleGroup(g)}
                byStatus={byStatus}
                nameOf={nameOf}
                lecturerOf={lecturerOf}
                onOpen={openOpp}
                range={range}
                onRangeChange={setRange}
                olderUnpaid={filter === "all" ? scoped.olderUnpaid : 0}
                filtering={filtering}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminHome;