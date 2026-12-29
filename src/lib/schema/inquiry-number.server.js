// מספר פנייה קבוע: ניתן בפתיחה, לא משתנה ולא חוזר (גם אחרי מחיקה).
// מונה בטבלת Counter זוכר את המספר האחרון שניתן. אין במסד פעולה אטומית, ולכן אחרי
// השמירה בודקים שאין פנייה אחרת עם אותו מספר — ואם יש, הפנייה המאוחרת מקבלת מספר חדש.
export const FIRST_INQUIRY_NUMBER = 1001;
const KEY = "inquiry_number";
const MAX_TRIES = 10;

async function topNumber(db) {
  const [c] = await db.find("Counter", { key: KEY }, 1);
  const [top] = await db.find("Opportunity", {}, 1, "-inquiry_number");
  return { counter: c || null, last: Math.max(c?.value || 0, top?.inquiry_number || 0, FIRST_INQUIRY_NUMBER - 1) };
}

// שומר את המספר החדש במונה ומחזיר אותו.
export async function takeInquiryNumber(db) {
  const { counter, last } = await topNumber(db);
  const next = last + 1;
  if (counter) await db.update("Counter", counter.id, { value: next });
  else await db.create("Counter", { key: KEY, value: next });
  return next;
}

// התנגשות: כל פנייה שמגלה שמישהו כבר מחזיק את המספר שלה מוותרת עליו ולוקחת מספר חדש,
// אחרי המתנה אקראית קצרה (כדי ששתי פניות שהתנגשו לא ייקחו שוב את אותו מספר).
// פנייה שכבר סיימה את הבדיקה לא נבדקת שוב — ולכן מי שמגיע אחריה תמיד הוא זה שמוותר.
const pause = () => new Promise((r) => setTimeout(r, 15 + Math.floor(Math.random() * 60)));

export async function settleInquiryNumber(db, record) {
  let rec = record;
  for (let i = 0; i < MAX_TRIES; i++) {
    const same = await db.find("Opportunity", { inquiry_number: rec.inquiry_number }, 10);
    if (!same.some((r) => r.id !== rec.id)) return rec;
    await pause();
    const n = await takeInquiryNumber(db);
    rec = { ...rec, ...(await db.update("Opportunity", rec.id, { inquiry_number: n })), inquiry_number: n };
  }
  return rec;
}
