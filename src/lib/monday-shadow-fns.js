// ── כלי פיתוח: דוח צל. למנהל בלבד, קריאה בלבד — לא כותב לא ל-Monday ולא ל-Base44. ──
// מהדפדפן מגיע רק שם הבורד מתוך רשימה סגורה. הבורד, העמודות והשאילתה קבועים בקוד.
// ב-Monday נקראים רק בורדי ה-test_sync. ב-Base44 נקראות הרשומות, וחוזרים לדפדפן רק השדות של הסנכרון.
// התשובה כוללת גם את הנתונים כפי שנקראו (source), כדי לאתר תקלות בפענוח. בבורדי test_sync הפרטים פיקטיביים.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getBoardsStructure, listShadowItems } from "@/lib/monday/client.server";
import { SHADOW_BOARD_KEYS, shadowBoard } from "@/lib/monday/shadow/boards";
import { LECTURER_COLUMNS, LECTURER_COLUMN_IDS, lecturersShadow } from "@/lib/monday/shadow/lecturers";

const BASE44_LIMIT = 500;
const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

async function lecturersReport(service, board) {
  const [structure, { items, truncated }, records] = await Promise.all([
    getBoardsStructure([board.id]),
    listShadowItems(board.id, LECTURER_COLUMN_IDS),
    service.entities.Lecturer.filter({}, { limit: BASE44_LIMIT }),
  ]);
  const columns = structure.boards?.[0]?.columns || [];
  // רק השדות שהסנכרון משתמש בהם. פרטי בנק ושאר הפרופיל לא יוצאים מהשרת.
  const lecturers = rowsOf(records).map((l) => ({
    id: l.id,
    full_name: l.full_name,
    email: l.email,
    phone: l.phone,
    lecturer_stage: l.lecturer_stage,
    monday_item_id: l.monday_item_id,
  }));
  const report = lecturersShadow({ items, lecturers, stageColumn: columns.find((c) => c.id === LECTURER_COLUMNS.stage) });
  return {
    ...report,
    source: { mondayItems: items, base44Records: lecturers },
    truncated: { monday: truncated, base44: lecturers.length >= BASE44_LIMIT },
  };
}

const REPORTS = { lecturers: lecturersReport };

export const readMondayShadow = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ board: z.enum(SHADOW_BOARD_KEYS) }))
  .handler(async ({ context, data }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const board = shadowBoard(data.board);
    const build = REPORTS[board?.key];
    if (!board?.ready || !build) throw Object.assign(new Error("הבורד הזה עוד לא נכנס לדוח הצל"), { status: 400 });
    const report = await build(context.getBase44().asServiceRole, board);
    return { readAt: new Date().toISOString(), board: { key: board.key, id: board.id, name: board.name }, ...report };
  });
