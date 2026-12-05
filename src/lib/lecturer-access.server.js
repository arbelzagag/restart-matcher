import { saveRecord } from "@/lib/schema/writer.server";
import { exactInsensitive } from "@/lib/text-match";

const asList = (rows) => (Array.isArray(rows) ? rows : rows?.items || []);

// שיוך ראשון: רשומת מרצה אחת בלבד, ללא משתמש מקושר, עם אותה כתובת מייל מאומתת. אחרת — אין שיוך.
async function linkByVerifiedEmail(context, service) {
  const email = context.user.email?.trim();
  if (!email) return null;
  const candidates = asList(
    await service.entities.Lecturer.filter({ email: exactInsensitive(email) })
  ).filter((l) => l.email?.trim().toLowerCase() === email.toLowerCase());
  if (candidates.length !== 1 || candidates[0].user_id) return null;
  const res = await saveRecord({
    service,
    entity: "Lecturer",
    id: candidates[0].id,
    data: { user_id: context.user.id },
    actor: { userId: context.user.id, lecturerId: candidates[0].id },
  });
  return res.ok ? res.record : null;
}

// המרצה שעמודי המרצה פועלים עליו — רק הרשומה שמקושרת למשתמש המחובר. מנהל לא פועל בשם אף מרצה.
export async function findMyLecturer(context) {
  if (context.user.role === "admin") return null;
  const service = context.getBase44().asServiceRole;
  const linked = asList(await service.entities.Lecturer.filter({ user_id: context.user.id }))[0];
  return linked || linkByVerifiedEmail(context, service);
}