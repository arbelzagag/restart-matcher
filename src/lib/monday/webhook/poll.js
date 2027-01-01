// הטיפול בהתראות שנמשכו מ-n8n. טהור: מקבל את השורות כנתונים, ואת השמירה ביומן מבחוץ.
// כל שורה מ-n8n: { id, json (ה-JSON שהתקבל מ-Monday, כטקסט), createdAt }. שורה בלי json (תשובה ריקה של n8n) מדולגת.
// לכל שורה עם מזהה חוזרת תוצאה ל-n8n: { id, success, notes }, כדי שאפשר יהיה לעבור על הכשלים בטבלה.
// events: ההתראות שנשמרו ביומן (רק המזהים שבהן), לסנכרון הפריטים. result: מקום התוצאה של השורה ב-results, או -1.
import { eventFacts } from "@/lib/monday/webhook/act";
import { payloadKey, processPayload } from "@/lib/monday/webhook/handle";

const validIso = (v) => {
  const d = new Date(v);
  return v && !Number.isNaN(d.getTime()) ? d.toISOString() : null;
};

const errText = (error) => String(error?.message || error || "שגיאה לא ידועה").slice(0, 300);

// deps: { log(entry) → Promise, now() → ISO, seen: מפתחות של התראות שכבר ביומן }.
// לא מעבירים הלאה (אין forward): ההתראה כבר עברה דרך n8n.
export async function processPolledRows(rows, config, deps) {
  const summary = { received: 0, logged: 0, duplicate: 0, otherBoard: 0, challenge: 0, empty: 0, invalid: 0, failed: 0 };
  const results = [];
  const events = [];
  const seen = new Set(deps.seen ?? []);
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row !== "object" || row.json === undefined || row.json === null) continue;
    summary.received++;
    const done = (kind, success, notes) => {
      summary[kind]++;
      if (row.id === undefined || row.id === null) return -1;
      results.push({ id: row.id, success, notes });
      return results.length - 1;
    };
    if (typeof row.json !== "string") {
      done("invalid", false, "השדה json אינו טקסט");
      continue;
    }
    const text = row.json;
    if (new TextEncoder().encode(text).length > config.maxBodyBytes) {
      done("invalid", false, "ההודעה גדולה מדי");
      continue;
    }
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      done("invalid", false, "JSON לא תקין");
      continue;
    }
    const key = payloadKey(payload);
    if (key && seen.has(key)) {
      done("duplicate", true, "כפולה: כבר ביומן");
      continue;
    }
    // זמן ההגעה: מתי n8n קיבל את ההתראה, לא מתי נמשכה.
    const receivedAt = validIso(row.createdAt) ?? deps.now();
    let logError = null;
    const log = async (entry) => {
      try {
        await deps.log(entry);
      } catch (error) {
        logError = error;
        throw error;
      }
    };
    const { status, body } = await processPayload(payload, text, null, config, { log, now: () => receivedAt });
    if (status === 500) done("failed", false, `השמירה ביומן נכשלה: ${errText(logError)}`);
    else if (status !== 200) done("invalid", false, "JSON לא תקין");
    else if (body.challenge !== undefined) done("challenge", true, "אימות כתובת");
    else if (body.reason === "board") done("otherBoard", true, "בורד שאינו ברשימה: נשמרו רק המזהים");
    else if (body.reason === "no_event") done("empty", true, "אין event בהודעה");
    else events.push({ result: done("logged", true, "נשמר ביומן"), facts: eventFacts(payload) });
    if (key && status === 200) seen.add(key);
  }
  return { ...summary, results, events };
}
