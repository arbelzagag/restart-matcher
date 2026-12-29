// ── מגבלת הקצב של Base44 בקוד הסנכרון (דוח החריגות, 29.12). ──
// Base44 מגביל קריאות (למשל "entity_list allows 350 requests per 60s"). קריאה שנדחתה בגלל המגבלה לא בוצעה,
// ולכן בטוח לנסות אותה שוב. בלי זה, סנכרון ברקע שנתקל במגבלה נעצר בשקט: בלי שגיאה שמורה, בלי תגית ובלי ניסיון חוזר.
// steadyService: עוטף את לקוח השרת, כך שכל פעולה על ישות מנסה שוב אחרי המתנה כשהתשובה היא מגבלת קצב.
// שגיאה אחרת עוברת מיד, כמו קודם. עטיפה כפולה לא מוסיפה ניסיונות.
const MARK = Symbol.for("monday.steady");

// waitsMs: ההמתנות לפני כל ניסיון חוזר. כשהשרת אומר כמה לחכות (Retry-After), מחכים כך, עד maxWaitMs.
export const STEADY = { waitsMs: [1500, 4000, 8000], maxWaitMs: 15000 };

export const isRateLimit = (error) => error?.status === 429 || /rate limit/i.test(String(error?.message || ""));

function retryAfterMs(error) {
  const headers = error?.originalError?.response?.headers;
  const raw = typeof headers?.get === "function" ? headers.get("retry-after") : headers?.["retry-after"];
  const sec = Number(raw);
  return Number.isFinite(sec) && sec > 0 ? sec * 1000 : null;
}

export async function withRateLimitRetry(fn, { config = STEADY, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (!isRateLimit(error) || attempt >= config.waitsMs.length) throw error;
      await sleep(Math.min(retryAfterMs(error) ?? config.waitsMs[attempt], config.maxWaitMs));
    }
  }
}

export function steadyService(service, options = {}) {
  if (!service || service[MARK]) return service;
  const wrapEntity = (entity) =>
    new Proxy(entity, {
      get(target, prop) {
        const value = target[prop];
        if (typeof value !== "function") return value;
        return (...args) => withRateLimitRetry(() => value.apply(target, args), options);
      },
    });
  const entities = new Proxy(service.entities || {}, {
    get(target, name) {
      const entity = target[name];
      return typeof name === "string" && entity && typeof entity === "object" ? wrapEntity(entity) : entity;
    },
  });
  return new Proxy(service, {
    get(target, prop) {
      if (prop === MARK) return true;
      if (prop === "entities") return entities;
      return target[prop];
    },
  });
}
