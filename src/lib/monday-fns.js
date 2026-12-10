// חיבור מאגר המרצים ל-Monday — למנהל בלבד.
// כל קריאה ל-Monday יוצאת משכבת השרת, שנבדקת מול רשימת הבורדים המורשית.
import { createServerFn } from "@tanstack/react-start";
import { requireUser } from "@/lib/auth-middleware";
import { syncLecturerPool } from "@/lib/monday/lecturer-sync.server";
import { LECTURERS_BOARD_URL } from "@/lib/monday/boards";

export const syncLecturersWithMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    if (context.user.role !== "admin") throw Object.assign(new Error("Forbidden"), { status: 403 });
    const result = await syncLecturerPool(context.getBase44().asServiceRole);
    return { ...result, boardUrl: LECTURERS_BOARD_URL };
  });