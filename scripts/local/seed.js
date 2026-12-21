/* global base44 */
// נתוני דוגמה למסד המקומי של `base44 dev` (בזיכרון, נמחק כשהשרת נעצר).
// הרצה, כשהשרת המקומי רץ בטרמינל אחר:
//   npx base44 exec --local < scripts/local/seed.js
// הסקריפט מסרב לרוץ מול כל כתובת שאינה localhost — כך שאי אפשר בטעות לכתוב לנתוני הייצור.
const url = (globalThis.Deno?.env.get("BASE44_APP_BASE_URL") || "").trim();
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(url)) {
  throw new Error(`seed.js רץ רק מול השרת המקומי (התקבל: "${url || "ללא כתובת"}"). הריצי עם --local.`);
}

const E = base44.entities;
const rows = (r) => (Array.isArray(r) ? r : r?.items || []);

if (rows(await E.Lecturer.list()).length) {
  console.log("במסד המקומי כבר יש מרצים — לא נוספו נתונים. עצרי והפעילי מחדש את base44 dev כדי להתחיל נקי.");
} else {
  const values = {};
  for (const name of ["חוסן", "מנהיגות", "תקשורת"]) {
    values[name] = (await E.Value.create({ value_name: name, value_type: "value" })).id;
  }

  const dana = await E.Lecturer.create({ full_name: "דנה כהן (דוגמה)", email: "dana@example.test", phone: "+972521111111", lecturer_stage: "active" });
  const avi = await E.Lecturer.create({ full_name: "אבי מזרחי (דוגמה)", email: "avi@example.test", phone: "+972522222222", lecturer_stage: "active" });
  await E.Lecturer.create({ full_name: "נועה ברק (בקליטה)", lecturer_stage: "onboarding" });

  await E.LecturerTopic.create({ lecturer_id: dana.id, value_id: values["חוסן"], is_active: true });
  await E.LecturerTopic.create({ lecturer_id: dana.id, value_id: values["מנהיגות"], is_active: true });
  await E.LecturerTopic.create({ lecturer_id: avi.id, value_id: values["תקשורת"], is_active: true });

  console.log("נוספו 3 ערכים, 3 מרצים (2 פעילים) ו-3 קישורי מרצה-ערך.");
}

console.log("עכשיו אפשר לפתוח את /form בכתובת שהשרת המקומי הדפיס, ולשלוח פנייה לדוגמה.");
