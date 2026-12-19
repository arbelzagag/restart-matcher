// מסמכים משפטיים ואישורי מרצים — לוגיקת שרת בלבד.
//
// מבנה (חשוב למי שמשנה את הקוד):
// - LegalDocument: גרסאות של מסמך לפי document_type (כרגע privacy_policy). הגרסה הנוכחית = is_current.
//   "לכל היותר אחת נוכחית לכל סוג" נאכף כאן (setCurrentLegalDocument) ולא במסד. אם בכל זאת יש כמה מסומנות
//   (למשל עריכה ידנית בלשונית Data), נבחרת האחרונה לפי effective_date ואז לפי created_date.
// - LecturerConsent: רשומה לכל אישור, מקושרת לגרסה (document_id) ושומרת גם את הקישור שאושר (document_url).
//   מרצה "מאושר" כשיש לו רשומת אישור לגרסה הנוכחית. גרסה חדשה = כל המרצים מתבקשים לאשר שוב.
// - אין גרסה נוכחית בכלל → לא חוסמים את המרצים (החלטה מכוונת: תקלת הגדרה לא משביתה את אזור המרצים),
//   ונרשמת שגיאה בלוג השרת.
// - שתי הטבלאות עצמאיות: לא משנות טבלאות אחרות, RLS קריאה למנהל בלבד, כל כתיבה עוברת דרך פונקציות שרת.
import { saveRecord } from "@/lib/schema/writer.server";

const items = (rows) => (Array.isArray(rows) ? rows : rows?.items || []);
const newestFirst = (a, b) =>
  String(b.effective_date || "").localeCompare(String(a.effective_date || "")) ||
  String(b.created_date || "").localeCompare(String(a.created_date || ""));

// הגרסה הנוכחית של סוג מסמך, או null.
export async function currentLegalDocument(service, documentType) {
  const rows = items(await service.entities.LegalDocument.filter({ document_type: documentType, is_current: true }, { limit: 20 }));
  if (rows.length > 1) console.error(`LegalDocument: ${rows.length} current versions for ${documentType}, using the newest`);
  return rows.sort(newestFirst)[0] || null;
}

export async function hasConsent(service, lecturerId, documentId) {
  const rows = items(await service.entities.LecturerConsent.filter({ lecturer_id: lecturerId, document_id: documentId }, { limit: 1 }));
  return rows.length > 0;
}

// האם המרצה אישר בעבר גרסה כלשהי של סוג המסמך — כדי להבחין בין "מרצה חדש" ל"המסמך עודכן".
export async function hasAnyConsent(service, lecturerId, documentType) {
  const rows = items(await service.entities.LecturerConsent.filter({ lecturer_id: lecturerId, document_type: documentType }, { limit: 1 }));
  return rows.length > 0;
}

// רישום אישור של המרצה לגרסה הנוכחית. לא יוצר כפילות אם כבר אישר.
export async function recordConsent({ service, lecturer, userId, documentId }) {
  const doc = await service.entities.LegalDocument.get(documentId).catch(() => null);
  if (!doc) return { ok: false, errors: { _form: "המסמך לא נמצא" } };
  const current = await currentLegalDocument(service, doc.document_type);
  if (current?.id !== doc.id) return { ok: false, errors: { _form: "המסמך עודכן בינתיים, נא לרענן את העמוד" } };
  if (await hasConsent(service, lecturer.id, doc.id)) return { ok: true };
  return saveRecord({
    service,
    entity: "LecturerConsent",
    data: {
      lecturer_id: lecturer.id,
      document_id: doc.id,
      document_type: doc.document_type,
      document_url: doc.url,
      accepted_at: new Date().toISOString(),
      user_id: userId,
    },
    actor: { userId, lecturerId: lecturer.id },
  });
}

// סימון גרסה כנוכחית ומחיקת הסימון מכל גרסה אחרת מאותו סוג. לשימוש מסך ההגדרות העתידי של המנהל.
export async function setCurrentLegalDocument({ service, documentId, actor }) {
  const doc = await service.entities.LegalDocument.get(documentId).catch(() => null);
  if (!doc) return { ok: false, errors: { _form: "המסמך לא נמצא" } };
  const others = items(await service.entities.LegalDocument.filter({ document_type: doc.document_type, is_current: true }, { limit: 50 }));
  for (const o of others) {
    if (o.id === doc.id) continue;
    const res = await saveRecord({ service, entity: "LegalDocument", id: o.id, data: { is_current: false }, actor });
    if (!res.ok) return res;
  }
  return saveRecord({ service, entity: "LegalDocument", id: doc.id, data: { is_current: true }, actor });
}
