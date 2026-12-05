// מאגר לקוחות — רשימת כרטיסים עם סיכום, מסנני פעילות, חיפוש וכפתור לקוח חדש.
import { useState, useEffect, useMemo } from "react";
import { UserPlus, Loader2 } from "lucide-react";
import AccountFilters from "./AccountFilters";
import { optionsOf } from "@/lib/enum-labels";
import { base44 } from "@/api/base44Client";
import { PageShell } from "@/components/PageShell";
import { AccountCard } from "./AccountCard";
import { NewAccountDialog } from "./NewAccountDialog";
import { Pagination } from "@/components/Pagination";
import { boardOf } from "@/lib/board";
import { textMatch } from "@/lib/text-match";
import { STAGES } from "@/lib/stages";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
// כל מסנן = רשימת ערכים שנבחרו (או בתוך אותו מאפיין, וגם בין מאפיינים). ריק = הכול.
const EMPTY_FILTERS = { activity: [], stage: [], account_status: [], customer_type: [], account_category: [], industry: [] };
const ENUM_FILTERS = [
  { key: "account_status", label: "סטטוס" },
  { key: "customer_type", label: "סוג לקוח" },
  { key: "account_category", label: "קטגוריה" },
  { key: "industry", label: "תעשייה" },
];
const fieldMatch = (a, key, v) => (Array.isArray(a[key]) ? a[key].includes(v) : a[key] === v);

export function AccountsList() {
  const [accounts, setAccounts] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [links, setLinks] = useState([]);
  const [opps, setOpps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const setFilter = (key, v) => setFilters((f) => ({ ...f, [key]: v }));
  const [sortBy, setSortBy] = useState("recent"); // recent | active | total | name
  const [newOpen, setNewOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);

  useEffect(() => {
    Promise.all([
      base44.entities.Account.filter({}, { limit: 500, sort: "account_name" }),
      base44.entities.Contact.filter({}, { limit: 500 }),
      base44.entities.ContactAccount.filter({}, { limit: 1000 }),
      base44.entities.Opportunity.filter({}, { limit: 2000, sort: "-created_date" }),
    ]).then(([accs, cons, lnks, op]) => {
      setAccounts(rowsOf(accs));
      setContacts(rowsOf(cons));
      setLinks(rowsOf(lnks));
      setOpps(rowsOf(op));
      setLoading(false);
    });
  }, []);

  // מפת אנשי קשר לפי account_id
  const contactsByAccount = useMemo(() => {
    const byId = new Map(contacts.map((c) => [c.id, c]));
    const m = {};
    links.forEach((l) => {
      if (!m[l.account_id]) m[l.account_id] = [];
      const c = byId.get(l.contact_id);
      if (c) m[l.account_id].push(c);
    });
    // מיון אנשי קשר לפי created_date
    Object.values(m).forEach((arr) => arr.sort((a, b) => (a.created_date || "").localeCompare(b.created_date || "")));
    return m;
  }, [links, contacts]);

  // רק פניות שמקושרות ללקוח קיים ב-DB — יתומות לא נספרות.
  const validOpps = useMemo(() => {
    const accIds = new Set(accounts.map((a) => a.id));
    return opps.filter((o) => o.account_id && accIds.has(o.account_id));
  }, [opps, accounts]);

  // סטטיסטיקות הזדמנויות לפי account_id
  const statsByAccount = useMemo(() => {
    const m = {};
    validOpps.forEach((o) => {
      if (!o.account_id) return;
      if (!m[o.account_id]) m[o.account_id] = { active: 0, completed: 0, cancelled: 0, total: 0, activeStages: [] };
      const s = m[o.account_id];
      s.total++;
      const { boardState, stage } = boardOf(o);
      if (boardState === "open") {
        s.active++;
        if (stage) s.activeStages.push(stage);
      } else if (boardState === "done") {
        s.completed++;
      } else if (boardState === "closed") {
        s.cancelled++;
      }
    });
    return m;
  }, [validOpps]);

  // פעילות אחרונה — העדכון האחרון בהזדמנויות הלקוח, או בלקוח עצמו.
  const lastActivityByAccount = useMemo(() => {
    const m = {};
    accounts.forEach((a) => { m[a.id] = a.updated_date || a.created_date || ""; });
    validOpps.forEach((o) => {
      const d = o.updated_date || o.created_date || "";
      if (d > (m[o.account_id] || "")) m[o.account_id] = d;
    });
    return m;
  }, [accounts, validOpps]);

  // תווית השלב לכרטיס — השלב המתקדם ביותר מבין ההזדמנויות הפעילות
  const stageInfoByAccount = useMemo(() => {
    const m = {};
    for (const [accId, stats] of Object.entries(statsByAccount)) {
      if (stats.activeStages.length === 0) {
        m[accId] = null;
        continue;
      }
      let best = null;
      stats.activeStages.forEach((st) => {
        const s = STAGES.find((x) => x.status === st);
        if (s && (!best || s.num > best.num)) best = s;
      });
      m[accId] = best;
    }
    return m;
  }, [statsByAccount]);

  // סיכום כללי
  const summary = useMemo(() => {
    const total = validOpps.length;
    let active = 0, completed = 0, cancelled = 0;
    validOpps.forEach((o) => {
      const { boardState } = boardOf(o);
      if (boardState === "open") active++;
      else if (boardState === "done") completed++;
      else if (boardState === "closed") cancelled++;
    });
    return { accounts: accounts.length, total, active, completed, cancelled };
  }, [validOpps, accounts]);

  // התאמת לקוח לערך במסנן אחד.
  const matchOne = (a, key, v) => {
    if (key === "activity") return ((statsByAccount[a.id]?.active || 0) > 0) === (v === "active");
    if (key === "stage") return stageInfoByAccount[a.id]?.status === v;
    return fieldMatch(a, key, v);
  };
  // חיפוש לפי שם, מזהה או איש קשר.
  const q = search.trim().toLowerCase();
  const searchMatch = (a) =>
    !q ||
    (a.account_name || "").toLowerCase().includes(q) ||
    textMatch(a.monday_item_id, q) ||
    (contactsByAccount[a.id] || []).some((c) => (c.full_name || "").toLowerCase().includes(q));
  // עומד בחיפוש ובכל המסננים, חוץ מהמסנן skip (לספירה לפי שאר הסינון).
  const passes = (a, skip) => searchMatch(a) && Object.entries(filters).every(([k, vals]) => k === skip || !vals.length || vals.some((v) => matchOne(a, k, v)));

  // קבוצות הסינון — הספירה לכל אפשרות לפי הסינון הנוכחי (שאר המסננים + חיפוש).
  const groups = useMemo(() => {
    const base = [
      { key: "activity", label: "פעילות", options: [{ value: "active", label: "עם הזדמנות פעילה" }, { value: "inactive", label: "ללא פעילות" }] },
      { key: "stage", label: "שלב", options: STAGES.map((s) => ({ value: s.status, label: s.label })) },
      ...ENUM_FILTERS.map((f) => ({ ...f, options: optionsOf(f.key) })),
    ];
    return base.map((g) => {
      const pool = accounts.filter((a) => passes(a, g.key));
      const options = g.options
        .filter((o) => accounts.some((a) => matchOne(a, g.key, o.value)))
        .map((o) => ({ ...o, count: pool.filter((a) => matchOne(a, g.key, o.value)).length }))
        .filter((o) => o.count > 0 || filters[g.key].includes(o.value));
      return { ...g, options };
    }).filter((g) => g.options.length);
  }, [accounts, statsByAccount, stageInfoByAccount, contactsByAccount, filters, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const activeCount = Object.values(filters).filter((v) => v.length).length;

  // סינון ומיון
  const filtered = useMemo(() => {
    const list = accounts.filter((a) => passes(a, null));

    // מיון
    const sorted = [...list];
    if (sortBy === "recent") {
      sorted.sort((a, b) => (lastActivityByAccount[b.id] || "").localeCompare(lastActivityByAccount[a.id] || ""));
    } else if (sortBy === "active") {
      sorted.sort((a, b) => (statsByAccount[b.id]?.active || 0) - (statsByAccount[a.id]?.active || 0));
    } else if (sortBy === "total") {
      sorted.sort((a, b) => (statsByAccount[b.id]?.total || 0) - (statsByAccount[a.id]?.total || 0));
    } else {
      sorted.sort((a, b) => (a.account_name || "").localeCompare(b.account_name || "", "he"));
    }

    return sorted;
  }, [accounts, search, filters, sortBy, statsByAccount, stageInfoByAccount, contactsByAccount, lastActivityByAccount]); // eslint-disable-line react-hooks/exhaustive-deps

  // איפוס לעמוד 1 כשחיפוש/מסנן/מיון משתנים
  useEffect(() => setPage(1), [search, filters, sortBy]);

  // עמוד נוכחי מתוך הרשימה המסוננת
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const subtitle = `${summary.accounts} לקוחות · ${summary.total} הזדמנויות: ${summary.active} פעילות, ${summary.completed} התקיימו, ${summary.cancelled} בוטלו`;


  return (
    <PageShell
      title="לקוחות"
      subtitle={subtitle}
      width="wide"
      actions={
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setNewOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-[15px] font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: "#365866" }}
          >
            <UserPlus className="h-4 w-4" /> לקוח חדש
          </button>
        </div>
      }
    >
      <AccountFilters
        search={search}
        setSearch={setSearch}
        filters={filters}
        setFilter={setFilter}
        groups={groups}
        sortBy={sortBy}
        setSortBy={setSortBy}
        activeCount={activeCount}
        onClear={() => { setFilters(EMPTY_FILTERS); setSearch(""); }}
        shown={filtered.length}
        total={accounts.length}
      />

      {/* רשימת כרטיסים */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="mr-2 text-[15px] text-muted-foreground">טוען…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border py-16 text-center">
          <p className="text-[16px] font-semibold text-foreground">לא נמצאו לקוחות מתאימים</p>
          <p className="mt-1 text-[14px] text-muted-foreground">אפשר לשנות את הסינון או לנקות אותו</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {paged.map((a) => (
            <AccountCard
              key={a.id}
              account={a}
              stats={statsByAccount[a.id] || { active: 0, completed: 0, cancelled: 0, total: 0 }}
              lastActivity={lastActivityByAccount[a.id]}
            />
          ))}
        </div>
      )}

      <Pagination
        page={safePage}
        pageCount={pageCount}
        pageSize={pageSize}
        total={filtered.length}
        onPageChange={setPage}
        onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
      />

      <NewAccountDialog open={newOpen} onClose={() => setNewOpen(false)} />
    </PageShell>
  );
}

export default AccountsList;