// הגדרות הבדיקות האוטומטיות (npm test). נפרד מ-vite.config.js, כדי שהבדיקות ירוצו בלי שרת האפליקציה.
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/**/*.test.js"], environment: "node" },
});
