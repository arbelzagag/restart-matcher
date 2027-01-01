// ── כלי פיתוח: דוח צל. למנהל בלבד, קריאה בלבד — לא כותב לא ל-Monday ולא ל-Base44. ──
// מהדפדפן מגיע רק שם הבורד מתוך רשימה סגורה. הבורד, העמודות והשאילתה קבועים בקוד.
// ב-Monday נקראים רק בורדי ה-test_sync. ב-Base44 נקראות הרשומות, וחוזרים לדפדפן רק השדות של הסנכרון.
// התשובה כוללת גם את הנתונים כפי שנקראו (source), כדי לאתר תקלות בפענוח. בבורדי test_sync הפרטים פיקטיביים.
// פרטי בנק לא יוצאים: מ-Base44 חוזר רק אם מולאו (bank_filled), ובעמודת הבנק ב-Monday התוכן מוחלף ב"(מולא)".
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { SHADOW_BOARD_KEYS } from "@/lib/monday/shadow/boards";
import { buildShadowReport } from "@/lib/monday/shadow/reports.server";

export const readMondayShadow = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SHADOW_BOARD_KEYS) }))
  .handler(async ({ context, data }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const { board, report } = await buildShadowReport(context.getBase44().asServiceRole, data.board);
    return { readAt: new Date().toISOString(), board: { key: board.key, id: board.id, name: board.name }, ...report };
  });
