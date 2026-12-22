// ── זמני: קריאת מבנה הבורדים לצורכי פיתוח. הבראנץ' הזה נמחק אחרי שהנתונים נאספו — לא למזג ל-main. ──
// למנהל בלבד. קריאה בלבד: השאילתות קבועות בקוד (אין קלט מהדפדפן), עוברות בבדיקת הרשימה המורשית ובבדיקת «רק query».
import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { getBoardsStructure, getBoardContent } from "@/lib/monday/client.server";
import { STRUCTURE_BOARDS, SUBITEM_BOARDS, sameBoardName, isSubitemsBoardOf } from "@/lib/monday/structure-boards";

const adminOnly = (context) => {
  if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
};

export const readMondayStructure = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    adminOnly(context);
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

// תתי-הפריטים (Subitems), כולל התוכן — כדי לבדוק אם הם משמשים בפועל.
// שלב 1: מבנה ושם של כל בורד Subitems. שלב 2: התוכן נקרא רק מבורד ששמו מאשר שהוא ה-Subitems של הבורד הראשי שלו.
export const readMondaySubitems = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    adminOnly(context);
    const wanted = SUBITEM_BOARDS.filter((b) => b.allowed);
    const { boards, apiVersion } = await getBoardsStructure(wanted.map((b) => b.id));
    const byId = new Map(boards.map((b) => [String(b.id), b]));
    const results = [];
    // אחד אחרי השני — בלי עומס על מכסת הקריאות של מאנדי.
    for (const expected of SUBITEM_BOARDS) {
      const board = expected.allowed ? byId.get(expected.id) || null : null;
      const verified = !!board && isSubitemsBoardOf(board.name, expected.parentName);
      const row = {
        id: expected.id,
        parentId: expected.parentId,
        parentName: expected.parentName,
        allowed: expected.allowed,
        found: !!board,
        name: board?.name ?? null,
        verified,
        itemsCount: board?.items_count ?? null,
        columns: (board?.columns || []).map(({ id, title, type, settings_str }) => ({ id, title, type, settings_str })),
        groups: board?.groups || [],
        content: null,
        error: null,
      };
      if (verified) {
        try {
          row.content = await getBoardContent(expected.id);
        } catch (error) {
          row.error = error?.message || "קריאת התוכן נכשלה";
        }
      }
      results.push(row);
    }
    return { readAt: new Date().toISOString(), apiVersion, boards: results };
  });
