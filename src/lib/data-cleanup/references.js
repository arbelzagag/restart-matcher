// ── בדיקה לפני מחיקה: אילו רשומות מצביעות על רשומה שרוצים למחוק. ──
// Base44 לא מוחק רשומות מקושרות: רשומה שמצביעה על רשומה שנמחקה נשארת ומצביעה על כלום.
// ההגדרות (מי מצביע על מי) הן נתונים בלבד, והלוגיקה מקבלת אותן כפרמטר, כדי שאפשר יהיה להרחיב בלי לשנות אותה.
// מקור ההגדרות: השדות בסכמה (base44/entities) שהתיאור שלהם "קישור → Opportunity" או "קישור → Account", ו-Project.account_id.

export const DELETABLE = {
  Opportunity: { label: "פנייה", nameField: "opportunity_title", route: "/inquiries" },
  Account: { label: "לקוח", nameField: "account_name", route: "/accounts" },
};

export const REFERENCES = {
  Opportunity: [
    { entity: "AvailabilityCheck", field: "opportunity_id", label: "בדיקות זמינות" },
    { entity: "CustomerActivity", field: "opportunity_id", label: "פעילות לקוח" },
    { entity: "LectureFeedback", field: "opportunity_id", label: "משובים" },
    { entity: "LecturerNotification", field: "opportunity_id", label: "התראות למרצים" },
    { entity: "OpportunityValue", field: "opportunity_id", label: "ערכים" },
  ],
  Account: [
    { entity: "Opportunity", field: "account_id", label: "פניות" },
    { entity: "ContactAccount", field: "account_id", label: "קישורי אנשי קשר" },
    { entity: "Project", field: "account_id", label: "פרויקטים" },
  ],
};

export const MAX_IDS = 200;
// מזהה רשומה ב-Base44: 24 תווים הקסדצימליים.
const ID = /\b[0-9a-f]{24}\b/gi;

// מזהים מתוך טקסט חופשי (רשימה, טבלה, קישורים). בלי כפילויות, לפי סדר ההופעה.
export function parseIds(text) {
  return [...new Set((String(text ?? "").match(ID) || []).map((s) => s.toLowerCase()))];
}

const SAMPLE = 20;

// found: { Opportunity: [רשומות], Account: [רשומות] } — הרשומות מהרשימה שנמצאו.
// refRows: { "AvailabilityCheck.opportunity_id": [רשומות שמצביעות] } — לפי ישות ושדה.
// רשומה שמצביעה, וגם היא ברשימה למחיקה (למשל פנייה של לקוח שנמחק יחד איתה), לא חוסמת: נספרת בנפרד.
export function referenceReport({ ids, found, refRows, refs = REFERENCES, deletable = DELETABLE }) {
  const inList = new Set(ids);
  const where = new Map();
  for (const [entity, rows] of Object.entries(found || {})) for (const r of rows || []) where.set(String(r.id), { entity, rec: r });

  const rows = ids.map((id) => {
    const hit = where.get(id);
    if (!hit) return { id, entity: null, status: "not_found", refs: [], blocking: 0 };
    const def = deletable[hit.entity];
    const list = (refs[hit.entity] || []).map((ref) => {
      const pointing = (refRows[`${ref.entity}.${ref.field}`] || []).filter((r) => String(r[ref.field]) === id);
      const alsoDeleted = pointing.filter((r) => inList.has(String(r.id)));
      const others = pointing.filter((r) => !inList.has(String(r.id)));
      return { entity: ref.entity, label: ref.label, count: others.length, inList: alsoDeleted.length, ids: others.slice(0, SAMPLE).map((r) => String(r.id)) };
    });
    const blocking = list.reduce((n, r) => n + r.count, 0);
    return {
      id,
      entity: hit.entity,
      label: def?.label || hit.entity,
      name: hit.rec[def?.nameField] ?? null,
      url: def?.route ? `${def.route}/${id}` : null,
      created: hit.rec.created_date ?? null,
      status: blocking ? "referenced" : "clear",
      refs: list.filter((r) => r.count || r.inList),
      blocking,
    };
  });

  const count = (s) => rows.filter((r) => r.status === s).length;
  return { rows, summary: { total: rows.length, clear: count("clear"), referenced: count("referenced"), notFound: count("not_found") } };
}

// ── מחיקה: הכל או כלום. ──
// תוכנית מחיקה מתוך דוח הבדיקה. אם יש ברשימה רשומה שמצביעים עליה — אין תוכנית, ולא נמחק כלום.
// מזהה שלא נמצא (אולי כבר נמחק) מדולג. הסדר לפי DELETABLE: קודם פניות ואחר כך לקוחות,
// כדי שלקוח יימחק רק אחרי שהפניות שלו שברשימה כבר נמחקו.
export function deletePlan(report, order = Object.keys(DELETABLE)) {
  const ids = (s) => report.rows.filter((r) => r.status === s).map((r) => r.id);
  const blocked = ids("referenced");
  const skipped = ids("not_found");
  if (blocked.length) return { ok: false, blocked, skipped, steps: [] };
  const steps = order.flatMap((entity) => report.rows.filter((r) => r.status === "clear" && r.entity === entity).map((r) => ({ id: r.id, entity, name: r.name ?? null })));
  return { ok: steps.length > 0, blocked, skipped, steps };
}

// ביצוע לפי הסדר. ב-Base44 אין מחיקה של כמה רשומות כפעולה אחת, ולכן בכשל הראשון עוצרים
// ומחזירים בדיוק מה נמחק, מה נכשל ומה לא נוסה. הרצה חוזרת בטוחה: מה שנמחק יופיע "לא נמצא" וידולג.
export async function runDeletes(steps, remove) {
  const deleted = [];
  for (let i = 0; i < steps.length; i++) {
    try {
      await remove(steps[i].entity, steps[i].id);
      deleted.push(steps[i]);
    } catch (e) {
      return { deleted, failed: { ...steps[i], error: e?.message || String(e) }, notAttempted: steps.slice(i + 1) };
    }
  }
  return { deleted, failed: null, notAttempted: [] };
}
