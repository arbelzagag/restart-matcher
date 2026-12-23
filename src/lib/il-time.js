// מועדים בשעון ישראל, בפורמט של שאר המועדים במערכת (YYYY-MM-DDTHH:MM:SS, בלי אזור זמן).
export function nowIL(date = new Date()) {
  return date.toLocaleString("sv-SE", { timeZone: "Asia/Jerusalem", hour12: false }).replace(" ", "T").slice(0, 19);
}

// מועד בשעון ישראל + שעות, באותו פורמט.
export function addHoursIL(naive, hours) {
  const t = Date.parse(`${String(naive).slice(0, 19)}Z`);
  if (!Number.isFinite(t)) return null;
  return new Date(t + hours * 36e5).toISOString().slice(0, 19);
}
