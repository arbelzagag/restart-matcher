// ── זמני: קריאת מבנה הבורדים לצורכי פיתוח. הבראנץ' הזה נמחק אחרי שהנתונים נאספו — לא למזג ל-main. ──
// למנהל בלבד. קריאה בלבד: השאילתה קבועה בקוד (אין קלט מהדפדפן), עוברת בבדיקת הרשימה המורשית ובבדיקת «רק query».
import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { getBoardsStructure } from "@/lib/monday/client.server";
import { STRUCTURE_BOARDS, sameBoardName } from "@/lib/monday/structure-boards";

export const readMondayStructure = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const wanted = STRUCTURE_BOARDS.filter((b) => b.allowed);
    const { boards, basic, apiVersion } = await getBoardsStructure(wanted.map((b) => b.id));
    const byId = new Map(boards.map((b) => [String(b.id), b]));
    return {
      readAt: new Date().toISOString(),
      apiVersion,
      basicFieldsOnly: basic,
      boards: STRUCTURE_BOARDS.map((expected) => {
        const board = expected.allowed ? byId.get(expected.id) || null : null;
        return {
          id: expected.id,
          expectedName: expected.name,
          allowed: expected.allowed,
          found: !!board,
          nameMatches: board ? sameBoardName(board.name, expected.name) : null,
          structure: board,
        };
      }),
    };
  });
