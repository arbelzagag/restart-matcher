// ── כלי פיתוח: קריאת מבנה הבורדים. נשאר גם ב-main (רפאל, 1.1), כבסיס להמשך פיתוח ניהול הסנכרון. ──
// למנהל בלבד. קריאה בלבד: השאילתה קבועה בקוד, ומהדפדפן מגיע רק מזהה בורד.
// boardId: אחד מבורדי ה-test_sync שברשימה. בלי מזהה נקראים כל הבורדים שברשימה.
// customBoardId (27.12): מזהה ידני. בורד שאסור לקרוא נדחה לפני הבקשה; משאר הבורדים נקרא קודם רק השם,
// והמבנה המלא נקרא רק אם השם כולל test_sync.
// בורד שלא חזר: מוחזר גם משתמש מפתח ה-API, כי בדרך כלל הסיבה היא שאין לו גישה לבורד.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getBoardStructureById, getBoardsStructure, getKeyUser } from "@/lib/monday/client.server";
import { STRUCTURE_BOARDS, isStructureBoard, sameBoardName } from "@/lib/monday/structure-boards";

const boardIdSchema = z.string().regex(/^\d{1,20}$/);
const keyUserOrNull = () => getKeyUser().catch(() => null);

export const readMondayStructure = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ boardId: boardIdSchema.optional(), customBoardId: boardIdSchema.optional() }))
  .handler(async ({ context, data }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const readAt = new Date().toISOString();

    // מזהה ידני שהוא בעצם אחד מהבורדים שברשימה — נקרא כמו בורד מהרשימה.
    const custom = data?.customBoardId && !isStructureBoard(data.customBoardId) ? data.customBoardId : null;
    if (custom) {
      const r = await getBoardStructureById(custom);
      return {
        readAt,
        apiVersion: r.apiVersion,
        basicFieldsOnly: r.basic,
        scope: custom,
        custom: true,
        keyUser: r.found ? null : await keyUserOrNull(),
        boards: [
          {
            id: custom,
            expectedName: null,
            actualName: r.header?.name ?? null,
            found: r.found,
            refused: r.refused,
            nameMatches: null,
            structure: r.structure,
          },
        ],
      };
    }

    const boardId = data?.boardId || data?.customBoardId;
    if (boardId && !isStructureBoard(boardId)) {
      throw Object.assign(new Error("בורד Monday אינו ברשימת הקריאה"), { status: 403 });
    }
    const wanted = boardId ? STRUCTURE_BOARDS.filter((b) => b.id === boardId) : STRUCTURE_BOARDS;
    const { boards, basic, apiVersion } = await getBoardsStructure(wanted.map((b) => b.id));
    const byId = new Map(boards.map((b) => [String(b.id), b]));
    const rows = wanted.map((expected) => {
      const board = byId.get(expected.id) || null;
      return {
        id: expected.id,
        expectedName: expected.name,
        actualName: board?.name ?? null,
        found: !!board,
        refused: false,
        nameMatches: board ? sameBoardName(board.name, expected.name) : null,
        structure: board,
      };
    });
    return {
      readAt,
      apiVersion,
      basicFieldsOnly: basic,
      // "all" — כל הבורדים שברשימה; אחרת מזהה הבורד היחיד שנקרא.
      scope: boardId || "all",
      custom: false,
      keyUser: rows.some((r) => !r.found) ? await keyUserOrNull() : null,
      boards: rows,
    };
  });
