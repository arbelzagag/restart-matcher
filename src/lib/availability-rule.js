// הכלל: הלקוח בחר מרצים וציין תאריך ושעה — אפשר לשלוח בקשות זמינות כבר כשהפנייה חדשה.
// הכלל משמש את השליחה האוטומטית מהטופס, ובנגזרת ממנו גם מנהל התפעול רשאי לשלוח למרצה נוסף.
export const clientScheduleReady = (opp) =>
  !!opp && (opp.preferred_lecturer_ids?.length || 0) > 0 && !!opp.requested_date && !!opp.requested_time;