// שכבת נתונים לעדכוני לוח הבקרה — נגזרת מתגובות מרצים במסד הנתונים.
// מקור האמת: רשומות LecturerInvitation שקיבלו תגובה (approved/declined).
// מצב הקריאה נשמר בשדה admin_read_at של אותה רשומה — עמיד מול רענון ומעבר מסך.

import { base44 } from "@/api/base44Client";

const ENTITY = base44.entities.LecturerInvitation;

function toList(result) {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

// טעינת כל העדכונים — תגובות מרצים (approved/declined) ממוינות לפי תאריך התגובה.
export async function loadUpdates() {
  try {
    const result = await ENTITY.filter(
      { status: { $in: ["approved", "declined"] } },
      { sort: "-response_at", limit: 50 }
    );
    return toList(result);
  } catch {
    return [];
  }
}

// ספירת עדכונים שלא נקראו — לתצוגת המונה על הכפתור.
export async function countUnreadUpdates() {
  try {
    // רשומות עם תגובה וללא admin_read_at.
    const result = await ENTITY.filter({
      status: { $in: ["approved", "declined"] },
      admin_read_at: { $exists: false },
    });
    return toList(result).length;
  } catch {
    return 0;
  }
}

// סימון עדכון כנקרא — מעדכן את admin_read_at ברשומת ה-DB.
export async function markUpdateRead(id) {
  try {
    await ENTITY.update(id, { admin_read_at: new Date().toISOString() });
    return true;
  } catch {
    return false;
  }
}

// סימון כל העדכונים כנקראו.
export async function markAllUpdatesRead(ids) {
  const now = new Date().toISOString();
  let ok = 0;
  for (const id of ids) {
    try {
      await ENTITY.update(id, { admin_read_at: now });
      ok += 1;
    } catch {
      /* ממשיכים עם השאר */
    }
  }
  return ok;
}

// הרשמה לעדכוני זמן אמת על רשומות LecturerInvitation.
export function subscribeUpdates(onUpdate) {
  return ENTITY.subscribe((event) => {
    if (event?.data?.status === "approved" || event?.data?.status === "declined" || event?.type === "create") {
      onUpdate?.(event);
    }
  });
}