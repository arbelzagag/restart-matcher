// שכבת נתונים לבקשות זמינות — מקור האמת: ישות AvailabilityCheck.
// הממשק ממשיך לעבוד עם הסטטוסים approved/declined/pending; כאן הם מתורגמים לערכי הסכמה.

import { base44 } from "@/api/base44Client";
import { lecturerById } from "@/lib/sample-data";
import { listMyAvailabilityChecks, respondToAvailabilityCheck } from "@/lib/server-fns";
import { adminSaveRecord } from "@/lib/data-fns";
import { unwrap } from "@/lib/schema/client";

const save = async (id, data) => unwrap(await adminSaveRecord({ data: { entity: "AvailabilityCheck", id, data } }));

const ENTITY = base44.entities.AvailabilityCheck;

const TO_DB = { approved: "available", declined: "unavailable", pending: "pending" };
const FROM_DB = { available: "approved", unavailable: "declined", pending: "pending", cancelled: "pending" };
const CHANNEL_TO_DB = { email: "email", whatsapp: "whatsapp", app: "app" };
const SEND_TO_DB = { sent: "sent", opened: "opened", failed: "failed", delivered: "delivered", draft: "draft" };

function toList(result) {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

// מאתר את רשומת ה-Lecturer במסד לפי שם המרצה (אין עוד מפתח מקור נפרד).
async function findLecturerRecordId(lecturerId) {
  if (String(lecturerId).startsWith("db-")) return String(lecturerId).slice(3);
  const sample = lecturerById(lecturerId);
  if (!sample) return null;
  const rows = toList(await base44.entities.Lecturer.filter({ full_name: sample.name }));
  return rows[0]?.id || null;
}

// מחזיר רשומה בפורמט שהממשק מכיר.
function normalize(row, lecturerKey) {
  return {
    ...row,
    lecturer_id: lecturerKey ?? row.lecturer_id,
    status: FROM_DB[row.availability_request_status] || "pending",
    channel: row.delivery_channel,
    send_status: row.delivery_status,
    response_at: row.responded_at,
    fee: row.offered_fee,
  };
}

export async function loadOpportunityInvitations(opportunityId) {
  try {
    const rows = toList(await ENTITY.filter({ opportunity_id: String(opportunityId) }, { sort: "-created_date", limit: 100 }));
    return rows.map((r) => normalize(r));
  } catch {
    return [];
  }
}

export async function loadMyInvitations() {
  try {
    const rows = await listMyAvailabilityChecks();
    return rows.map((r) => normalize(r));
  } catch {
    return [];
  }
}

export async function upsertInvitation(opportunity, lecturerId, channel, sendStatus) {
  const lecturerDbId = await findLecturerRecordId(lecturerId);
  if (!lecturerDbId) return null;

  const oppId = String(opportunity.id);
  const patch = {
    delivery_channel: CHANNEL_TO_DB[channel] || null,
    delivery_status: SEND_TO_DB[sendStatus] || "sent",
    sent_at: new Date().toISOString(),
  };

  // שליחה חוזרת מעדכנת רק בקשה שעוד לא נענתה; תשובה קיימת לא נדרסת — נוצרת בקשה חדשה.
  const rows = toList(await ENTITY.filter({ opportunity_id: oppId, lecturer_id: lecturerDbId }, { sort: "-created_date", limit: 1 }));
  const open = rows[0]?.availability_request_status === "pending" ? rows[0] : null;
  if (open) return save(open.id, patch);

  return save(undefined, {
    opportunity_id: oppId,
    lecturer_id: lecturerDbId,
    availability_request_status: "pending",
    offered_fee: typeof opportunity.fee === "number" ? opportunity.fee : null,
    ...patch,
  });
}

export async function updateInvitationResponse(invitationId, status) {
  return unwrap(await respondToAvailabilityCheck({ data: { id: invitationId, status: TO_DB[status] || "pending" } }));
}

// מועד התשובה מתעדכן אוטומטית בשרת לפי הסטטוס.
export async function updateInvitationStatus(invitationId, status) {
  return save(invitationId, { availability_request_status: TO_DB[status] || "pending" });
}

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

export function dbToRequest(inv) {
  return {
    id: inv.id,
    opportunityId: inv.opportunity_id,
    topic: "—",
    org: "—",
    date: inv.proposed_datetime ? inv.proposed_datetime.slice(0, 10) : "",
    time: inv.proposed_datetime ? inv.proposed_datetime.slice(11, 16) : "",
    location: "",
    participants: 0,
    fee: inv.fee ?? null,
    status: inv.status || "pending",
  };
}

export function dbStatusToAnswer(status) {
  if (status === "approved") return { answer: "available" };
  if (status === "declined") return { answer: "unavailable" };
  return null;
}

export function subscribeOpportunityInvitations(opportunityId, onUpdate) {
  return ENTITY.subscribe((event) => {
    if (event?.data?.opportunity_id === String(opportunityId)) onUpdate?.(event);
  });
}

export function subscribeMyInvitations(onUpdate) {
  return ENTITY.subscribe((event) => onUpdate?.(event));
}