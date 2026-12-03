import { saveRecord } from "@/lib/schema/writer.server";
import { TEST_LECTURER_MODE, TEST_LECTURER_ID, TEST_LECTURER_NAME, TEST_LECTURER_MISSING } from "@/lib/test-lecturer";

export const isTestAdmin = (context) => TEST_LECTURER_MODE && context.user.role === "admin";

// מרצה הבדיקה, רק אם המזהה קיים ושייך לשם הצפוי. אחרת null.
export async function loadTestLecturer(service) {
  const rec = await service.entities.Lecturer.get(TEST_LECTURER_ID).catch((e) => {
    if (e?.status === 404) return null;
    throw e;
  });
  return rec && rec.full_name?.trim() === TEST_LECTURER_NAME ? rec : null;
}

const asList = (rows) => (Array.isArray(rows) ? rows : rows?.items || []);

// שיוך ראשון: רשומת מרצה אחת בלבד, ללא משתמש מקושר, עם אותה כתובת מייל מאומתת. אחרת — אין שיוך.
async function linkByVerifiedEmail(context, service) {
  const email = context.user.email?.trim();
  if (!email || context.user.role === "admin") return null;
  const candidates = asList(
    await service.entities.Lecturer.filter({ email: { $in: [...new Set([email, email.toLowerCase()])] } })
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

// המרצה שעמודי המרצה פועלים עליו: למנהל במצב בדיקה — מרצה הבדיקה; לאחרים — לפי user_id או שיוך לפי מייל.
export async function findMyLecturer(context) {
  const service = context.getBase44().asServiceRole;
  if (isTestAdmin(context)) {
    const rec = await loadTestLecturer(service);
    if (!rec) throw new Error(TEST_LECTURER_MISSING);
    return rec;
  }
  const linked = asList(await service.entities.Lecturer.filter({ user_id: context.user.id }))[0];
  return linked || linkByVerifiedEmail(context, service);
}