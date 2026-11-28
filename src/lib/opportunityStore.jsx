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
function buildInitial() {
  const stored = loadStored();
  const map = new Map(sampleOpportunities.map((o) => [o.id, { ...o }]));
  if (stored) {
    for (const s of stored) {
      if (map.has(s.id)) map.set(s.id, { ...map.get(s.id), ...s });
    }
  }
  return Array.from(map.values());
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
      prev.map((o) => (o.id === String(id) ? { ...o, ...patch } : o))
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