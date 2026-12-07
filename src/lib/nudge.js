// בקשת זמינות שנשלחה ועדיין בלי תשובה — אחרי 24 שעות ניר יכול לנדנד, והתזכורת מוצגת למרצה.
export const NUDGE_AFTER_MS = 24 * 60 * 60 * 1000;
export const NUDGE_KIND = "availability_nudge";

export function isOverdueInvite(invite, now = Date.now()) {
  if (!invite || invite.status !== "pending" || invite.altDate) return false;
  if (!invite.sendStatus || invite.sendStatus === "draft" || invite.sendStatus === "failed") return false;
  const sent = Date.parse(invite.sentAt || "");
  return Number.isFinite(sent) && now - sent >= NUDGE_AFTER_MS;
}

export function overdueInvites(opportunity, now = Date.now()) {
  return (opportunity?.invited || []).filter((invite) => isOverdueInvite(invite, now));
}
