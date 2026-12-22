// ── זמני: קריאת מבנה הבורדים לצורכי פיתוח. לא למזג ל-main — עושים revert אחרי שהנתונים נאספו. ──
// למנהל בלבד. קריאה בלבד: השאילתה קבועה בקוד, ומהדפדפן מגיע רק מזהה בורד אופציונלי —
// והוא חייב להיות אחד מבורדי ה-test_sync שברשימה. בלי מזהה נקראים כל הבורדים שברשימה.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { getBoardsStructure } from "@/lib/monday/client.server";
import { STRUCTURE_BOARDS, isStructureBoard, sameBoardName } from "@/lib/monday/structure-boards";

export const readMondayStructure = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ boardId: z.string().regex(/^\d{1,20}$/).optional() }))
  .handler(async ({ context, data }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const boardId = data?.boardId;
    if (boardId && !isStructureBoard(boardId)) {
      throw Object.assign(new Error("בורד Monday אינו ברשימת הקריאה"), { status: 403 });
    }
    const wanted = boardId ? STRUCTURE_BOARDS.filter((b) => b.id === boardId) : STRUCTURE_BOARDS;
    const { boards, basic, apiVersion } = await getBoardsStructure(wanted.map((b) => b.id));
    const byId = new Map(boards.map((b) => [String(b.id), b]));
    return {
      readAt: new Date().toISOString(),
      apiVersion,
      basicFieldsOnly: basic,
      // "all" — כל הבורדים שברשימה; אחרת מזהה הבורד היחיד שנקרא.
      scope: boardId || "all",
      boards: wanted.map((expected) => {
        const board = byId.get(expected.id) || null;
        return {
          id: expected.id,
          expectedName: expected.name,
          found: !!board,
          nameMatches: board ? sameBoardName(board.name, expected.name) : null,
          structure: board,
        };
      }),
    };
  });
