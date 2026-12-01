import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, GitMerge, Check, AlertCircle, Building2, ArrowLeftRight } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { adminSaveRecord, adminDeleteRecord } from "@/lib/data-fns";
import { toast } from "sonner";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

export function MergeAccountsDialog({ open, onClose, preselectedId }) {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState([]);
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [merging, setMerging] = useState(false);
  const [primaryId, setPrimaryId] = useState(preselectedId || null);
  const [duplicateId, setDuplicateId] = useState(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) return;
    setPrimaryId(preselectedId || null);
    setDuplicateId(null);
    setSearch("");
    setLoading(true);
    Promise.all([
      base44.entities.Account.filter({}, { limit: 500, sort: "account_name" }),
      base44.entities.ContactAccount.filter({}, { limit: 1000 }),
    ]).then(([accs, lnks]) => {
      setAccounts(rowsOf(accs));
      setLinks(rowsOf(lnks));
      setLoading(false);
    });
  }, [open, preselectedId]);

  const contactsByAccount = useMemo(() => {
    const m = {};
    links.forEach((l) => {
      if (!m[l.account_id]) m[l.account_id] = [];
      m[l.account_id].push(l);
    });
    return m;
  }, [links]);

  const primaryAccount = accounts.find((a) => a.id === primaryId);
  const duplicateAccount = accounts.find((a) => a.id === duplicateId);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((a) => {
      if (a.id === primaryId) return false;
      if (q && !a.account_name?.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [accounts, search, primaryId]);

  const canMerge = primaryId && duplicateId && primaryId !== duplicateId;

  const handleMerge = async () => {
    if (!canMerge) return;
    setMerging(true);
    try {
      // 1. העברת כל הפניות מהכפיל ללקוח הראשי
      const dupOpps = rowsOf(await base44.entities.Opportunity.filter({ account_id: duplicateId }, { limit: 500 }));
      // מעבר על איש קשר עכשווי של הלקוח הראשי לבדיקת תקינות
      const primaryCurrentLinks = (contactsByAccount[primaryId] || []).filter((l) => l.contact_account_status === "current");
      const primaryCurrentContactId = primaryCurrentLinks[0]?.contact_id || null;

      for (const opp of dupOpps) {
        const patch = { account_id: primaryId };
        // אם איש הקשר של הפנייה אינו איש קשר עכשווי של הלקוח הראשי, ננקה או נחליף
        if (opp.requester_contact_id && opp.requester_contact_id !== primaryCurrentContactId) {
          const isCurrent = (contactsByAccount[primaryId] || []).some(
            (l) => l.contact_id === opp.requester_contact_id && l.contact_account_status === "current"
          );
          if (!isCurrent) patch.requester_contact_id = primaryCurrentContactId || null;
        }
        const res = await adminSaveRecord({ data: { entity: "Opportunity", id: opp.id, data: patch } });
        if (!res.ok) {
          // נסיון עם ניקוי איש קשר
          if (patch.requester_contact_id !== null) {
            await adminSaveRecord({ data: { entity: "Opportunity", id: opp.id, data: { account_id: primaryId, requester_contact_id: null } } });
          }
        }
      }

      // 2. העברת קישורי אנשי קשר: הפיכת קישורי הכפיל ל"היסטורי", יצירת קישורים חדשים ללקוח הראשי
      const dupLinks = contactsByAccount[duplicateId] || [];
      const primaryContactIds = new Set((contactsByAccount[primaryId] || []).map((l) => l.contact_id));

      for (const link of dupLinks) {
        if (!primaryContactIds.has(link.contact_id)) {
          // יצירת קישור חדש ללקוח הראשי — ננסה "current", אם נכשל ננסה "historical"
          let res = await adminSaveRecord({
            data: { entity: "ContactAccount", data: { contact_id: link.contact_id, account_id: primaryId, contact_account_status: link.contact_account_status || "historical" } },
          });
          if (!res.ok && link.contact_account_status === "current") {
            res = await adminSaveRecord({
              data: { entity: "ContactAccount", data: { contact_id: link.contact_id, account_id: primaryId, contact_account_status: "historical" } },
            });
          }
        }
        // מחיקת הקישור הישן מהכפיל
        await adminDeleteRecord({ data: { entity: "ContactAccount", id: link.id } });
      }

      // 3. עדכון איש קשר ראשי בלקוח הראשי אם אין
      if (!primaryCurrentContactId && dupLinks.length > 0) {
        const firstCurrent = dupLinks.find((l) => l.contact_account_status === "current");
        if (firstCurrent) {
          await adminSaveRecord({ data: { entity: "Account", id: primaryId, data: { primary_contact_id: firstCurrent.contact_id } } });
        }
      }

      // 4. מחיקת הלקוח הכפיל
      const delRes = await adminDeleteRecord({ data: { entity: "Account", id: duplicateId } });
      if (!delRes.ok) {
        toast.error("המיזוג הושלם חלקית", { description: Object.values(delRes.errors || {})[0] || "לא ניתן למחוק את הלקוח הכפיל" });
        setMerging(false);
        onClose();
        return;
      }

      toast.success("הכרטיסים אוחדו בהצלחה");
      setMerging(false);
      onClose();
      navigate({ to: "/accounts/$accountId", params: { accountId: primaryId } });
    } catch (e) {
      toast.error("שגיאה במיזוג", { description: e.message });
      setMerging(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[560px] max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-right">
          <DialogTitle className="text-right text-[20px]">איחוד כרטיסי לקוח</DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="mr-2 text-[15px] text-muted-foreground">טוען…</span>
          </div>
        )}

        {!loading && (
          <div className="space-y-5">
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>כל הפניות ואנשי הקשר של הלקוח הכפיל יועברו ללקוח הראשי, והלקוח הכפיל יימחק. פעולה זו אינה הפיכה.</span>
            </div>

            {/* לקוח ראשי */}
            <div>
              <Label>לקוח ראשי (יישאר)</Label>
              {primaryAccount ? (
                <div className="mt-1 flex items-center gap-3 rounded-lg border border-primary bg-accent p-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                    <Check className="h-4 w-4" />
                  </span>
                  <span className="text-[15px] font-bold text-foreground">{primaryAccount.account_name}</span>
                  <button onClick={() => setPrimaryId(null)} className="mr-auto text-[13px] text-muted-foreground hover:text-foreground">
                    החלפה
                  </button>
                </div>
              ) : (
                <AccountPicker
                  accounts={accounts.filter((a) => a.id !== duplicateId)}
                  search={search}
                  setSearch={setSearch}
                  onSelect={(id) => setPrimaryId(id)}
                />
              )}
            </div>

            {/* לקוח כפיל */}
            <div>
              <Label>לקוח כפיל (יימחק)</Label>
              {duplicateAccount ? (
                <div className="mt-1 flex items-center gap-3 rounded-lg border border-destructive bg-red-50 p-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-destructive text-white">
                    <ArrowLeftRight className="h-4 w-4" />
                  </span>
                  <span className="text-[15px] font-bold text-foreground">{duplicateAccount.account_name}</span>
                  <button onClick={() => setDuplicateId(null)} className="mr-auto text-[13px] text-muted-foreground hover:text-foreground">
                    החלפה
                  </button>
                </div>
              ) : (
                <AccountPicker
                  accounts={filteredAccounts}
                  search={search}
                  setSearch={setSearch}
                  onSelect={(id) => setDuplicateId(id)}
                />
              )}
            </div>

            {canMerge && (
              <div className="rounded-lg border border-border bg-muted/50 p-3 text-[14px] text-muted-foreground">
                <b className="text-foreground">{(contactsByAccount[duplicateId] || []).length}</b> אנשי קשר ו<b className="text-foreground">{(contactsByAccount[duplicateId] || []).length}</b> קישורים יועברו מ-<b className="text-foreground">{duplicateAccount.account_name}</b> ל-<b className="text-foreground">{primaryAccount.account_name}</b>.
              </div>
            )}

            <div className="flex gap-2">
              <button onClick={onClose} className="btn-ghost flex-1">ביטול</button>
              <button onClick={handleMerge} disabled={!canMerge || merging} className="btn-primary flex-[2]">
                {merging ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitMerge className="h-4 w-4" />}
                {merging ? "ממזג…" : "איחוד כרטיסים"}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Label({ children }) {
  return <div className="text-[13px] font-semibold text-muted-foreground">{children}</div>;
}

function AccountPicker({ accounts, search, setSearch, onSelect }) {
  return (
    <div className="mt-1">
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="חיפוש לקוח…"
        className="mb-2 h-9 w-full rounded-lg border border-border bg-background px-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-ring"
      />
      <div className="max-h-[200px] space-y-1 overflow-y-auto">
        {accounts.length === 0 ? (
          <p className="py-3 text-center text-[14px] text-muted-foreground">אין תוצאות</p>
        ) : (
          accounts.slice(0, 20).map((a) => (
            <button
              key={a.id}
              onClick={() => onSelect(a.id)}
              className="flex w-full items-center gap-3 rounded-lg border border-border p-2.5 text-right transition-colors hover:bg-accent hover:border-primary"
            >
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span className="text-[14px] font-semibold text-foreground">{a.account_name}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

export default MergeAccountsDialog;