// ── מצב הסנכרון של רשומה עם Monday, לתגית "בעיה בסנכרון" (MondaySyncTag). ──
// מקורות: מצב הסנכרון השמור (מזיכרון הסנכרון בשרת, בלי קריאה ל-Monday), והתוצאה של "סנכרון עכשיו" בעמוד.
// "סנכרון עכשיו" ננעל אחרי לחיצה למשך MONDAY_UI.syncNowLockMs (החלטה 28.12), כדי שלחיצות חוזרות לא יעמיסו על Monday.
// הנעילה נשמרת בדפדפן לכל רשומה, ולכן גם רענון של העמוד לא פותח אותה.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useMondayRecordSync } from "@/components/admin/useMondayRecordSync";
import { mondayLinksQuery } from "@/components/admin/MondayLinkItems";
import { MONDAY_UI } from "@/lib/monday/sync/config";
import { lockLeft, syncProblem } from "@/lib/monday/sync-problem";

const lockKey = (entity, id) => `monday-sync-now:${entity}:${id}`;

function readLock(key) {
  try {
    return Number(window.localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}

function writeLock(key, at) {
  try {
    window.localStorage.setItem(key, String(at));
  } catch {
    /* זיכרון הדפדפן לא זמין — הנעילה נשמרת רק בעמוד הזה */
  }
}

// entity, id — הרשומה. בלי id (פנייה חדשה) — אין מה לבדוק, ואין תגית.
export function useMondaySyncProblem({ entity, id }) {
  const key = id ? String(id) : null;
  const sync = useMondayRecordSync(key ? { entity, id: key } : null);
  const links = useQuery({ ...mondayLinksQuery(entity, key), enabled: Boolean(key) });
  const problem = useMemo(
    () => (key ? syncProblem({ links: links.data?.links || [], run: sync.run }) : null),
    [key, links.data, sync.run],
  );

  const storeKey = key ? lockKey(entity, key) : null;
  const [lockedAt, setLockedAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setLockedAt(storeKey ? readLock(storeKey) : 0);
    setNow(Date.now());
  }, [storeKey]);
  const left = lockLeft(lockedAt, MONDAY_UI.syncNowLockMs, now);
  const locked = left > 0;
  // ספירה לאחור: עדכון כל שנייה, רק בזמן הנעילה.
  useEffect(() => {
    if (!locked) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [locked]);

  const { start: syncStart, busy } = sync;
  const start = useCallback(() => {
    if (!storeKey || busy) return;
    // הנעילה נבדקת שוב מהדפדפן — אולי לחצו בלשונית אחרת.
    if (lockLeft(readLock(storeKey), MONDAY_UI.syncNowLockMs) > 0) return;
    const at = Date.now();
    writeLock(storeKey, at);
    setLockedAt(at);
    setNow(at);
    syncStart();
  }, [storeKey, busy, syncStart]);

  return { problem, start, busy, lockLeft: left };
}
