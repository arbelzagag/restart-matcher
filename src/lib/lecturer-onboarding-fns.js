// פעולות השמירה של שלבי הפתיחה של המרצה. כל פעולה פועלת רק על המרצה המחובר עצמו.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { findMyLecturer } from "@/lib/lecturer-access.server";
import { recordConsent } from "@/lib/legal-documents.server";

// אישור הגרסה הנוכחית של מסמך משפטי (כרגע: מדיניות פרטיות).
export const acceptLegalDocument = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ document_id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const me = await findMyLecturer(context);
    if (!me) return { ok: false, errors: { _form: "לא נמצא פרופיל מרצה למשתמש הזה" } };
    const res = await recordConsent({ service: context.getBase44().asServiceRole, lecturer: me, userId: context.user.id, documentId: data.document_id });
    return res.ok ? { ok: true } : res;
  });
