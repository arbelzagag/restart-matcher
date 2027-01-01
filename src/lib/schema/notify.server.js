// הודעה אישית למרצה בתוך המערכת. לכל מרצה + הזדמנות + סוג יש רשומה אחת בלבד (צירוף ייחודי).
// הודעה שכבר קיימת ״מתחדשת״ (טקסט חדש, מוצגת שוב כלא נקראה) רק אם קרה משהו חדש אחריה — since.
// בלי since: הודעה קיימת לא נשלחת שוב.

// מועד כמספר. מועדי המערכת נשמרים לפעמים בלי אזור זמן — הם תמיד UTC.
export const toMs = (d) => {
  if (!d) return 0;
  const s = String(d);
  const ms = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`);
  return Number.isNaN(ms) ? 0 : ms;
};

// המועד האחרון שבו ההודעה נכתבה או חודשה.
export const noticeTime = (n) => (n ? Math.max(toMs(n.created_date), toMs(n.updated_date)) : 0);

export const findNotice = async (db, lecturerId, opportunityId, kind) =>
  (await db.find("LecturerNotification", { lecturer_id: lecturerId, opportunity_id: opportunityId, kind }, 1))[0] || null;

export async function notifyLecturer({ db, save, lecturerId, opportunityId, kind, title, message, since = 0 }) {
  const existing = await findNotice(db, lecturerId, opportunityId, kind);
  if (!existing) {
    return save({ entity: "LecturerNotification", data: { lecturer_id: lecturerId, opportunity_id: opportunityId, kind, title, message } });
  }
  if (!since || noticeTime(existing) >= since) return null;
  return save({ entity: "LecturerNotification", id: existing.id, data: { title, message, read_at: null } });
}

// הודעות סגירה (״הפעם זה לא הסתדר״, ״עדכון לגבי ההרצאה״, ״ההרצאה בוטלה״) של מרצה שההרצאה חזרה אליו —
// כבר לא נכונות, ויורדות מהמסך לפני ההודעה החדשה.
export const CLOSURE_KINDS = ["lecturer_selected", "assignment_released", "lecture_cancelled"];

export async function retireClosureNotices({ db, save, lecturerId, opportunityId }) {
  for (const kind of CLOSURE_KINDS) await retireNotice({ db, save, lecturerId, opportunityId, kind });
}

// הודעה שכבר לא נכונה (למשל ״מחכה לך הרצאה חדשה״ אחרי שהשיבוץ בוטל) מסומנת כנקראה ולא מוצגת עוד — לא נמחקת.
// לקרוא לפני שליחת ההודעה החדשה, כדי שמועד ההודעה החדשה יהיה מאוחר יותר (חשוב לשיבוץ מחדש).
export async function retireNotice({ db, save, lecturerId, opportunityId, kind }) {
  const existing = await findNotice(db, lecturerId, opportunityId, kind);
  if (!existing || existing.read_at) return;
  await save({ entity: "LecturerNotification", id: existing.id, data: { read_at: new Date().toISOString() } }).catch(() => null);
}
