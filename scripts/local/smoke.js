/* global base44 */
// בדיקת עשן למסד המקומי של `base44 dev`, אחרי seed.js ואחרי שליחת פנייה אחת מ-/form.
//   npx base44 exec --local < scripts/local/smoke.js
// קורא בלבד, ורק מול localhost.
const url = (globalThis.Deno?.env.get("BASE44_APP_BASE_URL") || "").trim();
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(url)) {
  throw new Error(`smoke.js רץ רק מול השרת המקומי (התקבל: "${url || "ללא כתובת"}"). הריצי עם --local.`);
}

const E = base44.entities;
const rows = (r) => (Array.isArray(r) ? r : r?.items || []);
const failures = [];
const check = (ok, label) => {
  console.log(`${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failures.push(label);
};

const lecturers = rows(await E.Lecturer.list());
check(lecturers.some((l) => l.lecturer_stage === "active"), `יש מרצים פעילים במסד המקומי (${lecturers.length} מרצים)`);
check(rows(await E.Value.list()).length > 0, "יש ערכים לבחירה בטופס");

const opps = rows(await E.Opportunity.list("-created_date", 5));
check(opps.length > 0, `נוצרה לפחות פנייה אחת (${opps.length})`);
const latest = opps[0];
if (latest) {
  check(latest.inquiry_source === "website", "הפנייה האחרונה הגיעה מהטופס הציבורי");
  check(latest.sales_status === "new", "הפנייה האחרונה נמצאת בשלב «חדשה»");
  const account = latest.account_id ? await E.Account.get(latest.account_id).catch(() => null) : null;
  check(!!account, `הפנייה מקושרת ללקוח${account ? ` (${account.account_name})` : ""}`);
  check(rows(await E.OpportunityValue.filter({ opportunity_id: latest.id })).length > 0, "הערכים שנבחרו נשמרו על הפנייה");
}

if (failures.length) throw new Error(`${failures.length} בדיקות נכשלו`);
console.log("הכל תקין.");
