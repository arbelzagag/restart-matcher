import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { useRouterState } from "@tanstack/react-router";
import AppLoading from "@/components/AppLoading";
import { base44 } from "@/api/base44Client";
import { adminLoadBoard, adminUpdateOpportunity } from "@/lib/view-fns";
import { setLiveData } from "@/lib/live-data";

const OpportunityStoreContext = createContext(null);
// מסכים שמציגים בעצמם שורות טעינה (לא צריכים את נתוני הלוח כדי להופיע). בשאר — AppLoading: התפריט והכותרת מיד.
const OWN_LOADING = /^\/(accounts(\/.*)?|lecturers|come-back)\/?$/;
const FIELD_LABELS = { actual_attendees: "משתתפים בפועל" };

// נתוני הלוח מגיעים מהשרת (Opportunity + Account + Contact + AvailabilityCheck), ומתרעננים בכל שינוי.
export function OpportunityStoreProvider({ isAdmin, children }) {
  const [board, setBoard] = useState({ opportunities: [], lecturers: [], topicValues: [] });
  const [loading, setLoading] = useState(isAdmin);
  // שגיאה בטעינה הראשונה — מוצגת במפורש, כדי שלא תתפרש כ״אין פניות״.
  const [loadError, setLoadError] = useState(false);
  const timer = useRef(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const reload = useCallback(async () => {
    const data = await adminLoadBoard();
    data.opportunities
      .filter((o) => o.boardState === "unknown")
      .forEach((o) => console.error("צירוף סטטוסים לא מוכר — לא מוצג בלוח", { id: o.id, sales_status: o.salesStatus, operational_status: o.opStatus }));
    setLiveData(data);
    setBoard(data);
    setLoading(false);
  }, []);

  const firstLoad = useCallback(() => {
    setLoadError(false);
    setLoading(true);
    reload().catch(() => {
      setLoadError(true);
      setLoading(false);
    });
  }, [reload]);

  useEffect(() => {
    if (!isAdmin) return;
    firstLoad();
    const later = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(reload, 400);
    };
    const offs = ["Opportunity", "AvailabilityCheck", "Lecturer", "Account", "Contact"].map((e) => base44.entities[e].subscribe(later));
    return () => { clearTimeout(timer.current); offs.forEach((off) => off()); };
  }, [isAdmin, reload, firstLoad]);

  // כל עדכון עובר בשרת דרך שכבת השמירה; אחרי שמירה הלוח נטען מחדש עם הסטטוסים המחושבים.
  const updateOpportunity = useCallback(async (id, patch) => {
    const res = await adminUpdateOpportunity({ data: { id: String(id), patch } });
    if (res?.ok === false) {
      const [field, msg] = Object.entries(res.errors || {})[0] || [];
      toast.error(msg || "השמירה נכשלה", { description: FIELD_LABELS[field] });
      return res;
    }
    if (res?.changed) await reload();
    return res;
  }, [reload]);

  if (loadError) {
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-[16px] font-semibold text-foreground">לא הצלחנו לטעון את הפניות</p>
        <p className="text-[13.5px] text-muted-foreground">הנתונים לא נמחקו. כדאי לנסות שוב בעוד רגע.</p>
        <button type="button" onClick={firstLoad} className="btn-primary h-9 text-[13.5px]">נסו שוב</button>
      </div>
    );
  }

  const value = { ...board, loading, updateOpportunity, reload };
  if (loading && !OWN_LOADING.test(pathname)) {
    return <OpportunityStoreContext.Provider value={value}><AppLoading pathname={pathname} /></OpportunityStoreContext.Provider>;
  }
  return <OpportunityStoreContext.Provider value={value}>{children}</OpportunityStoreContext.Provider>;
}

export function useOpportunityStore() {
  const ctx = useContext(OpportunityStoreContext);
  if (!ctx) throw new Error("useOpportunityStore must be used within OpportunityStoreProvider");
  return ctx;
}

export function useOpportunity(id) {
  const { opportunities } = useOpportunityStore();
  return opportunities.find((o) => o.id === String(id));
}

export function useOpenOpportunities() {
  const { opportunities } = useOpportunityStore();
  return opportunities.filter((o) => o.boardState === "open");
}

export default OpportunityStoreProvider;