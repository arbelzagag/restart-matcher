// הגדרות הבדיקות (Vitest) — נפרדות מ-vite.config.js כדי שהבדיקות ירוצו ב-Node בלי תוספי Base44 ו-Cloudflare.
// הבדיקות לא פונות לשום שירות חיצוני: Base44, Monday ו-fetch מוחלפים בגרסאות בזיכרון (tests/support).
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^base44:runtime$/, replacement: here("./tests/support/base44-runtime.js") },
      { find: /^@tanstack\/react-start$/, replacement: here("./tests/support/react-start.js") },
      { find: /^@\/lib\/auth-middleware$/, replacement: here("./tests/support/auth-middleware.js") },
      { find: /^@\//, replacement: here("./src/") + "/" },
    ],
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
    restoreMocks: true,
    unstubGlobals: true,
  },
});
