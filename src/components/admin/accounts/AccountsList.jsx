// מאגר לקוחות — רשימת כרטיסים עם סיכום, מסנני פעילות, חיפוש וכפתור לקוח חדש.
import { useState, useEffect, useMemo } from "react";
import { UserPlus, Loader2, Search, ChevronDown } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { PageShell } from "@/components/PageShell";
import { AccountCard } from "./AccountCard";
import { NewAccountDialog } from "./NewAccountDialog";
import { Pagination } from "@/components/Pagination";
import { boardOf } from "@/lib/board";
import { textMatch } from "@/lib/text-match";
import { STAGES } from "@/lib/stages";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export function AccountsList() {
  const [accounts, setAccounts] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [links, setLinks] = useState([]);
  const [opps, setOpps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all"); // all | active | inactive
  const [sortBy, setSortBy] = useState("active"); // active | total | name
  const [newOpen, setNewOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(16);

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

  // ספירות מסננים
  const filterCounts = useMemo(() => {
    let withActive = 0, withoutActive = 0;
    accounts.forEach((a) => {
      const s = statsByAccount[a.id];
      if (s && s.active > 0) withActive++;
      else withoutActive++;
    });
    return { all: accounts.length, active: withActive, inactive: withoutActive };
  }, [accounts, statsByAccount]);

  // סינון ומיון
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = accounts;

    // סינון לפי חיפוש (שם, מזהה, איש קשר)
    if (q) {
      list = list.filter((a) => {
        if ((a.account_name || "").toLowerCase().includes(q)) return true;
        if (textMatch(a.monday_item_id, q)) return true;
        const accContacts = contactsByAccount[a.id] || [];
        return accContacts.some((c) => (c.full_name || "").toLowerCase().includes(q));
      });
    }

    // סינון לפי פעילות
    if (filter === "active") {
      list = list.filter((a) => (statsByAccount[a.id]?.active || 0) > 0);
    } else if (filter === "inactive") {
      list = list.filter((a) => (statsByAccount[a.id]?.active || 0) === 0);
    }

    // מיון
    const sorted = [...list];
    if (sortBy === "active") {
      sorted.sort((a, b) => (statsByAccount[b.id]?.active || 0) - (statsByAccount[a.id]?.active || 0));
    } else if (sortBy === "total") {
      sorted.sort((a, b) => (statsByAccount[b.id]?.total || 0) - (statsByAccount[a.id]?.total || 0));
    } else {
      sorted.sort((a, b) => (a.account_name || "").localeCompare(b.account_name || "", "he"));
    }

    return sorted;
  }, [accounts, search, filter, sortBy, statsByAccount, contactsByAccount]);

  // איפוס לעמוד 1 כשחיפוש/מסנן/מיון משתנים
  useEffect(() => setPage(1), [search, filter, sortBy]);

  // עמוד נוכחי מתוך הרשימה המסוננת
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const subtitle = `${summary.accounts} לקוחות · ${summary.total} הזדמנויות: ${summary.active} פעילות, ${summary.completed} התקיימו, ${summary.cancelled} בוטלו`;

  const filterButtons = [
    { key: "all", label: "הכול", count: filterCounts.all },
    { key: "active", label: "עם הזדמנויות פעילה", count: filterCounts.active },
    { key: "inactive", label: "ללא פעילות", count: filterCounts.inactive },
  ];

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
      {/* שורת מסננים וחיפוש */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-9 appearance-none rounded-lg border border-border bg-card pl-8 pr-3 text-[14px] font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="active">הזדמנויות פעילות</option>
            <option value="total">מספר הזדמנויות</option>
            <option value="name">שם ארגון</option>
          </select>
          <ChevronDown className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>

        <div className="flex gap-1.5">
          {filterButtons.map((b) => (
            <button
              key={b.key}
              onClick={() => setFilter(b.key)}
              className={`rounded-lg px-3 py-1.5 text-[14px] font-medium transition-all ${
                filter === b.key
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-foreground hover:bg-accent"
              }`}
            >
              {b.label} <span className="opacity-70">{b.count}</span>
            </button>
          ))}
        </div>

        <div className="relative mr-auto min-w-[240px] flex-1 max-w-xs">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="שם, מספר לקוח או איש קשר"
            className="h-9 w-full rounded-lg border border-border bg-card pr-10 pl-4 text-[14px] focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      {/* רשימת כרטיסים */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="mr-2 text-[15px] text-muted-foreground">טוען…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center text-[15px] text-muted-foreground">אין לקוחות</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {paged.map((a) => (
            <AccountCard
              key={a.id}
              account={a}
              contacts={contactsByAccount[a.id] || []}
              stats={statsByAccount[a.id] || { active: 0, completed: 0, cancelled: 0, total: 0 }}
              stageInfo={stageInfoByAccount[a.id]}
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