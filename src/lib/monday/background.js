// ── ריצה ברקע מכל מסך (רכיב זמני, החלטה 29.12): הגדרות והלולאה. ──
// למה: ה-Workflow המתוזמן של Base44 קורא לאפליקציה של main, ו-Monday ו-n8n לא יכולים לקרוא לבראנץ'
// (התצוגה המקדימה דורשת התחברות). לכן, כל עוד מנהל מחובר פותח מסך כלשהו, הדפדפן שלו מפעיל ברקע:
//   1. משיכה מ-n8n ("הפעמון") כל pollEverySec שניות.
//   2. הסנכרון הרגיל (runTick) כל tickEveryMin דקות.
// הגנות מהתנגשויות: לשונית אחת בכל דפדפן (navigator.locks — כשהיא נסגרת, לשונית אחרת ממשיכה),
// ובין משתמשים — השרת מדלג אם מישהו משך זה עתה (background.server; לריצה הרגילה יש הגנה משלה).
// שקט: בלי הודעות. שגיאה — המתנה וניסיון חוזר. אין חפיפה: הפעם הבאה נקבעת רק אחרי שהקודמת הסתיימה.
// הסרה כשה-webhook האמיתי יעלה: הקובץ הזה, background.server.js, lib/monday-background-fns.js,
// components/admin/MondayBackgroundSync.jsx, השורה שלו ב-routes/_authed.jsx, וההתייחסות ל-MONDAY_BACKGROUND
// ב-MondayWebhookCard. ואז גם המעקף של n8n.
import { MONDAY_WEBHOOK_POLL } from "@/lib/monday/webhook/poll-config";

export const MONDAY_BACKGROUND = {
  // מתג אחד לכל הרכיב (גם בשרת).
  enabled: true,
  pollEverySec: MONDAY_WEBHOOK_POLL.intervalSec,
  tickEveryMin: 5,
  // בשרת: משיכה שמתחילה פחות מזה אחרי משיכה קודמת (של כל משתמש) — מדלגים. קצר מ-pollEverySec.
  pollLeaseSec: 10,
  // אחרי שגיאה (רשת, שרת): המתנה לפני ניסיון חוזר.
  errorBackoffSec: 60,
  // כשהמשיכה לא מוגדרת (חסרים הסודות) או כבויה: בודקים שוב רק מדי פעם.
  idleRetrySec: 300,
  lockName: "monday-background-sync",
};

// מצבים שאין בהם מה לעשות עכשיו — בודקים שוב רק מדי פעם.
const IDLE = new Set(["off", "not_configured"]);

// מפעילה את שתי הלולאות ומחזירה פונקציה שעוצרת הכול. poll / tick: הפעולות בשרת.
// locks / timers: ניתנים להחלפה בבדיקות.
export function startBackground({ poll, tick, config = MONDAY_BACKGROUND, locks = globalThis.navigator?.locks, timers = globalThis }) {
  if (!config.enabled) return () => {};
  let stopped = false;
  let release = null;
  const pending = new Set();
  const abort = typeof AbortController === "function" ? new AbortController() : null;

  const later = (fn, ms) => {
    const id = timers.setTimeout(() => {
      pending.delete(id);
      fn();
    }, ms);
    pending.add(id);
  };
  const loop = (fn, everyMs) => {
    const step = async () => {
      if (stopped) return;
      let wait = everyMs;
      try {
        const res = await fn();
        if (IDLE.has(res?.status)) wait = config.idleRetrySec * 1000;
      } catch {
        wait = config.errorBackoffSec * 1000;
      }
      if (!stopped) later(step, wait);
    };
    step();
  };
  const begin = () => {
    loop(poll, config.pollEverySec * 1000);
    loop(tick, config.tickEveryMin * 60 * 1000);
  };

  if (locks?.request) {
    // הנעילה מוחזקת כל עוד הרכיב פעיל. לשונית נוספת ממתינה בתור, ומתחילה כשהנעילה מתפנה.
    const options = abort ? { signal: abort.signal } : {};
    locks
      .request(config.lockName, options, () =>
        new Promise((resolve) => {
          release = resolve;
          if (stopped) resolve();
          else begin();
        }),
      )
      .catch(() => null);
  } else {
    begin();
  }

  return () => {
    stopped = true;
    for (const id of pending) timers.clearTimeout(id);
    pending.clear();
    abort?.abort();
    release?.();
  };
}
