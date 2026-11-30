// עדכוני לוח הבקרה — נגזרים מתשובות מרצים בישות AvailabilityCheck.
// לסכמה אין שדה "נקרא ע״י אדמין", ולכן מצב הקריאה נשמר בדפדפן.

import { base44 } from "@/api/base44Client";

const ENTITY = base44.entities.AvailabilityCheck;
const READ_KEY = "restart:updates-read";
const FROM_DB = { available: "approved", unavailable: "declined" };

function toList(result) {
  if (Array.isArray(result)) return result;
  return result?.items || [];
}

function readIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

function saveIds(ids) {
  localStorage.setItem(READ_KEY, JSON.stringify([...ids]));
}

export async function loadUpdates() {
  try {
    const rows = toList(await ENTITY.filter(
      { availability_request_status: { $in: ["available", "unavailable"] } },
      { sort: "-responded_at", limit: 50 }
    ));
    const read = readIds();
    return rows.map((r) => ({
      ...r,
      status: FROM_DB[r.availability_request_status],
      response_at: r.responded_at,
      admin_read_at: read.has(r.id) ? true : null,
    }));
  } catch {
    return [];
  }
}

export async function countUnreadUpdates() {
  const rows = await loadUpdates();
  return rows.filter((r) => !r.admin_read_at).length;
}

export async function markUpdateRead(id) {
  const ids = readIds();
  ids.add(id);
  saveIds(ids);
  return true;
}

export async function markAllUpdatesRead(list) {
  const ids = readIds();
  list.forEach((id) => ids.add(id));
  saveIds(ids);
  return list.length;
}

export function subscribeUpdates(onUpdate) {
  return ENTITY.subscribe((event) => onUpdate?.(event));
}