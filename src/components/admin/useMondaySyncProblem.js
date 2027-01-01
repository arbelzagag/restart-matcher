// ── מצב הסנכרון של רשומה עם Monday, לתגית "בעיה בסנכרון" (MondaySyncTag). ──
// מקורות: מצב הסנכרון השמור (מזיכרון הסנכרון בשרת, בלי קריאה ל-Monday), והתוצאה של "סנכרון עכשיו" בעמוד.
// "סנכרון עכשיו" ננעל אחרי לחיצה למשך MONDAY_UI.syncNowLockMs (החלטה 28.12), כדי שלחיצות חוזרות לא יעמיסו על Monday.
// הנעילה נשמרת בדפדפן לכל רשומה, ולכן גם רענון של העמוד לא פותח אותה.
// אחרי כל שמירה של הרשומה (גם של מנהל אחר), וגם כשהיא נפתחת לפני שנוצר לה פריט, המצב נקרא שוב כשהסנכרון ברקע אמור
// להסתיים (MONDAY_UI.afterSaveMs). בלי זה, סנכרון שנכשל אחרי שמירה היה מוצג רק אחרי רענון של העמוד.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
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

  const qc = useQueryClient();
  const timers = useRef([]);
  const checkLater = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = MONDAY_UI.afterSaveMs.map((ms) => setTimeout(() => qc.invalidateQueries({ queryKey: mondayLinksQuery(entity, key).queryKey }), ms));
  }, [qc, entity, key]);
  useEffect(() => {
    if (!key) return undefined;
    const off = base44.entities[entity]?.subscribe?.((event) => {
      if (String(event?.id ?? "") === key) checkLater();
    });
    return () => {
      off?.();
      timers.current.forEach(clearTimeout);
    };
  }, [entity, key, checkLater]);
  // הבורד של הרשומה עצמה הוא הראשון. אין בו פריט ואין שגיאה — אולי הרשומה נוצרה הרגע.
  const main = links.data?.links?.[0];
  const notYet = Boolean(main && !main.url && !main.syncError);
  useEffect(() => {
    if (notYet) checkLater();
  }, [notYet, checkLater]);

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
