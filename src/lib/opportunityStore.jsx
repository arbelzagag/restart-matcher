import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { adminLoadBoard, adminUpdateOpportunity } from "@/lib/view-fns";
import { setLiveData } from "@/lib/live-data";

const OpportunityStoreContext = createContext(null);
const FIELD_LABELS = { actual_attendees: "משתתפים בפועל" };

// פרטי הכשל כטקסט קצר: קוד ה-HTTP (אם יש) והודעת השגיאה.
export function errorDetail(error) {
  const status = error?.status || error?.response?.status || error?.statusCode;
  const message = String(error?.message || error || "שגיאה לא ידועה").replace(/\s+/g, " ").slice(0, 300);
  return status ? `${status} · ${message}` : message;
}

// נתוני הלוח מגיעים מהשרת (Opportunity + Account + Contact + AvailabilityCheck), ומתרעננים בכל שינוי.
export function OpportunityStoreProvider({ isAdmin, children }) {
  const [board, setBoard] = useState({ opportunities: [], lecturers: [], topicValues: [] });
  const [loading, setLoading] = useState(isAdmin);
  // שגיאה בטעינה הראשונה — מוצגת במפורש, כדי שלא תתפרש כ״אין פניות״.
  // false, או הפרטים הטכניים של הכשל (מוצגים בקטן, כדי שנדע מה קרה).
  const [loadError, setLoadError] = useState(false);
  const timer = useRef(null);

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
    // עומס רגעי (מגבלת קריאות) — מנסים שוב אחרי 2 ו-5 שניות לפני שמציגים שגיאה.
    const attempt = (left) => reload().catch((error) => {
      if (left.length) return new Promise((r) => setTimeout(r, left[0])).then(() => attempt(left.slice(1)));
      setLoadError(errorDetail(error));
      setLoading(false);
    });
    attempt([2000, 5000]);
  }, [reload]);

  useEffect(() => {
    if (!isAdmin) return;
    firstLoad();
    // עדכון בזמן אמת: הרבה שינויים ברצף (למשל סנכרון עם מאנדי) מתקבצים לטעינה אחת לכל היותר כל 3 שניות,
    // כדי לא לחרוג ממגבלת הקריאות של Base44. טעינה שנכשלה (למשל עומס רגעי) לא מפילה את הדף — מנסים שוב.
    let lastAt = 0;
    const run = () => {
      lastAt = Date.now();
      reload().catch(() => { timer.current = setTimeout(run, 5000); });
    };
    const later = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(run, Math.max(400, lastAt + 3000 - Date.now()));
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

  // במסך השגיאה ממשיכים לנסות ברקע כל 15 שניות — כשהעומס עובר, הלוח עולה לבד.
  useEffect(() => {
    if (!loadError) return;
    const t = setInterval(() => reload().then(() => setLoadError(false)).catch(() => null), 15000);
    return () => clearInterval(t);
  }, [loadError, reload]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <span className="mr-3 text-[15px]">טוען נתונים…</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-[16px] font-semibold text-foreground">לא הצלחנו לטעון את הפניות</p>
        <p className="text-[13.5px] text-muted-foreground">הנתונים לא נמחקו. כדאי לנסות שוב בעוד רגע.</p>
        <button type="button" onClick={firstLoad} className="btn-primary h-9 text-[13.5px]">נסו שוב</button>
        <p className="text-[12px] text-muted-foreground">ננסה שוב אוטומטית כל כמה שניות.</p>
        <p dir="ltr" className="max-w-[560px] break-words rounded-md bg-muted px-3 py-1.5 font-mono text-[11.5px] text-muted-foreground">{loadError}</p>
      </div>
    );
  }

  const value = { ...board, updateOpportunity, reload };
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