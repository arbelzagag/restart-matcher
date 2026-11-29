// שכבת נתונים לזימוני מרצים — מקור האמת במסד הנתונים.
// מאפשרת סנכרון בין ממשק האדמין לממשק המרצה בזמן אמת.
// כאשר אין רשומות במסד (או שהחיבור נכשל), הממשק נופל בחזרה לנתוני הדגמה.

import { base44 } from "@/api/base44Client";
import { lecturerById } from "@/lib/sample-data";

const ENTITY = base44.entities.LecturerInvitation;

// נרמול תוצאת filter/list — תמיד מחזיר מערך.
function toList(result) {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

// שליפת user_id של מרצה מתוך רשומת ה-Lecturer במסד (לפי source_key).
async function getLecturerUserId(sourceKey) {
  try {
    const rows = await base44.entities.Lecturer.filter({ source_key: sourceKey });
    const list = toList(rows);
    return list[0]?.user_id || null;
  } catch {
    return null;
  }
}

// טעינת כל הזימונים להזדמנות — לתצוגת האדמין.
export async function loadOpportunityInvitations(opportunityId) {
  try {
    const result = await ENTITY.filter(
      { opportunity_id: String(opportunityId) },
      { sort: "-created_date", limit: 100 }
    );
    return toList(result);
  } catch {
    return [];
  }
}

// טעינת הזימונים של המרצה המחובר — לתצוגת המרצה.
export async function loadMyInvitations() {
  try {
    const me = await base44.auth.me();
    if (!me) return [];
    const result = await ENTITY.filter(
      { lecturer_user_id: me.id },
      { sort: "-created_date", limit: 100 }
    );
    return toList(result);
  } catch {
    return [];
  }
}

// יצירת או עדכון זימון — נקרא כשהאדמין שולח זימון.
// אם כבר קיים זימון לאותו מרצה+הזדמנות, מעדכן את ערוץ/סטטוס השליחה.
export async function upsertInvitation(opportunity, lecturerId, channel, sendStatus) {
  const lecturer = lecturerById(lecturerId);
  if (!lecturer) return null;

  const now = new Date().toISOString();
  const oppId = String(opportunity.id);

  // בדיקה אם כבר קיים זימון
  const existing = await ENTITY.filter({ opportunity_id: oppId, lecturer_id: lecturerId });
  const existingList = toList(existing);
  const existingRecord = existingList[0];

  if (existingRecord) {
    return ENTITY.update(existingRecord.id, {
      channel,
      send_status: sendStatus,
      sent_at: now,
    });
  }

  // יצירת רשומה חדשה
  const userId = await getLecturerUserId(lecturerId);
  return ENTITY.create({
    opportunity_id: oppId,
    lecturer_id: lecturerId,
    lecturer_user_id: userId,
    lecturer_name: lecturer.name,
    topic: opportunity.topic || "",
    org_name: opportunity.org || "",
    date: opportunity.date || "",
    time: opportunity.time || "",
    location: opportunity.location || "",
    participants: opportunity.participants || 0,
    audience: opportunity.audience || "",
    fee: opportunity.fee ?? null,
    status: "pending",
    channel,
    send_status: sendStatus,
    sent_at: now,
  });
}

// עדכון תגובת מרצה — נקרא מתצוגת המרצה.
export async function updateInvitationResponse(invitationId, status) {
  return ENTITY.update(invitationId, {
    status,
    response_at: new Date().toISOString(),
  });
}

// עדכון סטטוס ידני — נקרא מתצוגת האדמין (סימון ידני של תגובה).
export async function updateInvitationStatus(invitationId, status) {
  return ENTITY.update(invitationId, {
    status,
    response_at: new Date().toISOString(),
  });
}

// המרת רשומת DB לפורמט התגובה שמציגה האדמין (ProfileLecturers).
export function dbToResponse(inv) {
  return {
    id: inv.id,
    lecturerId: inv.lecturer_id,
    status: inv.status || "pending",
    channel: inv.channel,
    sendStatus: inv.send_status,
    sentAt: inv.sent_at,
  };
}

// המרת רשומת DB לפורמט הבקשה שמציג המרצה (AvailabilityRequestCard).
export function dbToRequest(inv) {
  return {
    id: inv.id,
    opportunityId: inv.opportunity_id,
    topic: inv.topic || "—",
    org: inv.org_name || "—",
    date: inv.date || "",
    time: inv.time || "",
    location: inv.location || "",
    participants: inv.participants || 0,
    fee: inv.fee ?? null,
    status: inv.status || "pending",
  };
}

// המרת סטטוס DB לפורמט התשובה של המרצה (AnsweredRequestRow).
export function dbStatusToAnswer(status) {
  if (status === "approved") return { answer: "available" };
  if (status === "declined") return { answer: "unavailable" };
  return null;
}

// הרשמה לעדכוני זמן אמת על זימוני הזדמנות — לאדמין.
export function subscribeOpportunityInvitations(opportunityId, onUpdate) {
  return ENTITY.subscribe((event) => {
    // האירוע מכיל data עם opportunity_id — מסנן רק את הרלוונטיים.
    if (event?.data?.opportunity_id === String(opportunityId)) {
      onUpdate?.(event);
    }
  });
}

// הרשמה לעדכוני זמן אמת על הזימונים של המרצה המחובר.
export function subscribeMyInvitations(onUpdate) {
  return ENTITY.subscribe((event) => {
    onUpdate?.(event);
  });
}