// שכבת נתונים לבקשות זמינות — מקור האמת: ישות AvailabilityCheck.
// הממשק עובד עם הסטטוסים approved/declined/pending; כאן הם מתורגמים לערכי הסכמה.

import { base44 } from "@/api/base44Client";
import { respondToAvailabilityCheck } from "@/lib/server-fns";
import { listMyRequestCards } from "@/lib/view-fns";
import { adminSaveRecord } from "@/lib/data-fns";
import { unwrap } from "@/lib/schema/client";

const save = async (id, data) => unwrap(await adminSaveRecord({ data: { entity: "AvailabilityCheck", id, data } }));

const ENTITY = base44.entities.AvailabilityCheck;
const TO_DB = { approved: "available", declined: "unavailable", pending: "pending" };

const toList = (result) => (Array.isArray(result) ? result : result?.items || []);

// כרטיסי הבקשות של המרצה המחובר — כבר בתצוגה המותרת לו בלבד.
export async function loadMyInvitations() {
  return listMyRequestCards();
}

// שליחה (או שליחה חוזרת) — אידמפוטנטית: בקשה קיימת שלא בוטלה מתעדכנת רק בפרטי השליחה, בלי לגעת בתשובה.
export async function upsertInvitation(opportunity, lecturerId, channel, sendStatus, offeredFee = null) {
  const oppId = String(opportunity.id);
  const patch = {
    delivery_channel: channel || null,
    delivery_status: sendStatus || "sent",
    ...(offeredFee != null ? { offered_fee: offeredFee } : {}),
  };

  const rows = toList(await ENTITY.filter({ opportunity_id: oppId, lecturer_id: lecturerId }, { sort: "-created_date", limit: 5 }));
  const open = rows.find((r) => r.availability_request_status !== "cancelled");
  if (open) return save(open.id, patch);

  // המועד שמוצע למרצה = המועד שהלקוח ביקש.
  const proposed = opportunity.date && opportunity.time ? `${opportunity.date}T${opportunity.time}:00` : null;
  return save(undefined, {
    opportunity_id: oppId,
    lecturer_id: lecturerId,
    availability_request_status: "pending",
    proposed_datetime: proposed,
    ...patch,
  });
}

export async function updateInvitationResponse(invitationId, status, alt = null) {
  return unwrap(await respondToAvailabilityCheck({ data: { id: invitationId, status: TO_DB[status] || "pending", ...(alt || {}) } }));
}

// מנהל מעדכן תשובה בשם המרצה. מועד התשובה מתעדכן אוטומטית בשרת.
export async function updateInvitationStatus(invitationId, status) {
  return save(invitationId, { availability_request_status: TO_DB[status] || "pending" });
}

export function dbStatusToAnswer(status) {
  if (status === "approved") return { answer: "available" };
  if (status === "declined") return { answer: "unavailable" };
  return null;
}

export function subscribeMyInvitations(onUpdate) {
  return ENTITY.subscribe((event) => onUpdate?.(event));
}