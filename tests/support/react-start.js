// תחליף ל-createServerFn בבדיקות: פונקציית השרת נקראת ישירות עם { data, context }.
// הוולידטור (zod) רץ כמו בשרת, ו-requireUser דוחה קריאה בלי context.user.
import { requireUser } from "./auth-middleware.js";

export function createServerFn() {
  let middleware = [];
  let validator = null;
  const builder = {
    middleware(list) { middleware = list; return builder; },
    validator(v) { validator = v; return builder; },
    inputValidator(v) { validator = v; return builder; },
    handler(fn) {
      return async ({ data, context = {} } = {}) => {
        if (middleware.includes(requireUser) && !context.user) {
          throw Object.assign(new Error("Unauthorized"), { status: 401 });
        }
        const parsed = validator ? (typeof validator === "function" ? validator(data) : validator.parse(data)) : data;
        return fn({ data: parsed, context });
      };
    },
  };
  return builder;
}

export const createMiddleware = () => {
  const m = { client: () => m, server: () => m };
  return m;
};
