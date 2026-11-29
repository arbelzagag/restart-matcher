import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { opportunities as sampleOpportunities } from "@/lib/sample-data";

const OpportunityStoreContext = createContext(null);
const STORAGE_KEY = "restart_opportunities_v1";

function loadStored() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// מתחיל מנתוני הדגימה ומשלב דריסות שמורות לפי מזהה — שומר על כל השדות המקוריים.
// מעבר אוטומטי ל"מרצה נבחר" (שלב "בחירת מרצה") ברגע שלפחות מרצה אחד אישר זמינות —
// גם אם מרצים נוספים עדיין לא ענו, כדי שניר ידע שהוא צריך לסגור את השיבוץ.
function normalizeAdvance(o) {
  if (o.status !== "ממתין לתשובות") return o;
  const invitedApproved = (o.invited || []).filter((r) => r.status === "approved").length;
  const approvedCount = invitedApproved || (o.answers?.approved || 0);
  if (approvedCount > 0) return { ...o, status: "מרצה נבחר" };
  return o;
}

function buildInitial() {
  const stored = loadStored();
  const map = new Map(sampleOpportunities.map((o) => [o.id, { ...o }]));
  if (stored) {
    for (const s of stored) {
      if (map.has(s.id)) map.set(s.id, { ...map.get(s.id), ...s });
    }
  }
  return Array.from(map.values()).map(normalizeAdvance);
}

export function OpportunityStoreProvider({ children }) {
  const [opportunities, setOpportunities] = useState(buildInitial);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(opportunities));
    } catch {
      /* נכשל בשקיטה — אין מקום באחסון */
    }
  }, [opportunities]);

  const updateOpportunity = useCallback((id, patch) => {
    setOpportunities((prev) =>
      prev.map((o) => {
        if (o.id !== String(id)) return o;
        return normalizeAdvance({ ...o, ...patch });
      })
    );
  }, []);

  const resetStore = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setOpportunities(sampleOpportunities.map((o) => ({ ...o })));
  }, []);

  const value = { opportunities, updateOpportunity, resetStore };
  return (
    <OpportunityStoreContext.Provider value={value}>
      {children}
    </OpportunityStoreContext.Provider>
  );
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
  return opportunities.filter((o) => o.status !== "בוצעה");
}

export default OpportunityStoreProvider;