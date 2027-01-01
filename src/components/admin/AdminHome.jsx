import { BellRing, Phone, UserRoundCheck } from "lucide-react";
import { LogoBars } from "@/components/RestoryWordmark";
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

import { LANE_SORT, recentDone, isFollowupDue } from "@/lib/board-cards";
import { stageByStatus } from "@/lib/stages";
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
  // הרצאה נשארת כאן עד שמסמנים שהלקוח שילם (או שהטיפול הסתיים); אחר כך היא ברשימת ״הושלמו״ בלוח ההרצאות.
  const allDone = useMemo(() => shown.filter((o) => o.boardState === "done" && !o.closed), [shown]);
  const openOpp = (o, search = {}) => {
    writeBoardPrefs({ scroll: window.scrollY });
    navigate({ to: "/inquiries/$id", params: { id: o.id }, search });
  };

  // הקטגוריה והחיפוש חלים על הכל — גם על מוני המסננים, כך שהמונה על כל מסנן תואם למה שיוצג בלחיצה עליו.
  const scoped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const keep = (o) => inCategory(o, category) && (!q || [o.org, o.contact, o.topic, o.number].some((v) => String(v || "").toLowerCase().includes(q)));
    const unpaid = allDone.filter(keep);
    const done = recentDone(unpaid, range);
    return { open: opps.filter(keep), done, olderUnpaid: unpaid.length - done.length };
  }, [opps, allDone, range, category, query]);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.key, scoped.open.filter(f.test).length])), [scoped]);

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

  // חיפוש מציג את כל התוצאות. מסנן או קטגוריה — תמיד שלוש פניות פתוחות בכל שלב, והשאר ב״עוד N״.
  const searching = query.trim() !== "";
  const narrowed = filter !== "all" || searching;
  const filtering = narrowed || category !== "all";
  const clearFilters = () => {
    setFilter("all");
    setCategory("all");
    setQuery("");
  };
  const toggleLane = (status) => setExpanded((e) => ({ ...e, [status]: !e[status] }));
  // בסינון, קטגוריה שיש בה תוצאות תמיד פתוחה; ניקוי הסינון מחזיר את המצב השמור.
  const groupOpen = (g) => (filtering && g.lanes.some((l) => byStatus[l.status]?.length) ? true : !collapsed[g.key]);
  // מספר בפתיח: פותח את השלב במקומו וגולל אליו.
  const goToStage = (g, status) => {
    clearFilters();
    setCollapsed((c) => ({ ...c, [g]: false }));
    setExpanded((e) => ({ ...e, [status]: true }));
    setTimeout(() => document.getElementById(`board-lane-${stageByStatus(status).num}`)?.closest("section")?.scrollIntoView({ block: "start" }), 60);
  };
  const countOf = (status) => opps.filter((o) => o.status === status).length;
  // מעקב שהגיע מועדו דורש פעולה עכשיו — ולכן המספר אדום רק כשיש כזה.
  const due = opps.filter(isFollowupDue).length;
  const tiles = [
    { key: "call", label: "מחכות לשיחה", icon: Phone, value: countOf("חדשה"), onClick: () => goToStage(BOARD_GROUPS[0].key, "חדשה") },
    { key: "assign", label: "אפשר לשבץ", icon: UserRoundCheck, value: countOf("מרצה נבחר"), onClick: () => goToStage(BOARD_GROUPS[1].key, "מרצה נבחר") },
    { key: "followup", label: "מעקבים להיום", icon: BellRing, value: due, alert: due > 0, onClick: () => { clearFilters(); setFilter("followup"); } },
  ];
  const onNew = () => navigate({ to: "/inquiries/new" });

  return (
    <div className="board-cq min-h-screen bg-board-page pb-10">
      <div className="board-hero board-frame">
        <LogoBars className="board-hero-mark" />
        <div className="board-topbar py-2 lg:pb-3.5 lg:pt-[18px]"><BoardToolbar query={query} setQuery={setQuery} onNew={onNew} /></div>
        <BoardOverview tiles={tiles} opps={shown} lecturerOf={lecturerOf} />
      </div>
      <div className="board-frame z-20 bg-board-page/95 py-1.5 backdrop-blur lg:sticky lg:top-0">
        <BoardFilters counts={counts} filter={filter} setFilter={setFilter} category={category} setCategory={setCategory} onClear={filtering ? clearFilters : null} />
      </div>
      <div className="board-frame flex flex-col gap-5 pt-1">
        <AssignmentRiskAlert opps={opps} />
        {results === 0 ? (
          <BoardEmptyState {...emptyMessage({ filter, category, query })} onClear={filtering ? clearFilters : null} onNew={onNew} />
        ) : (
          <div className="flex flex-col gap-5">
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
                onOpen={(o) => openOpp(o)}
                onLog={(o) => openOpp(o, { log: true })}
                range={range}
                onRangeChange={setRange}
                olderUnpaid={filter === "all" ? scoped.olderUnpaid : 0}
                filtering={searching}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminHome;