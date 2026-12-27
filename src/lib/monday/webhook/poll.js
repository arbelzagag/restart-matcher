// הטיפול בהתראות שנמשכו מ-n8n. טהור: מקבל את השורות כנתונים, ואת השמירה ביומן מבחוץ.
// כל שורה מ-n8n: { id, json (ה-JSON שהתקבל מ-Monday, כטקסט), createdAt }. שורה בלי json (תשובה ריקה של n8n) מדולגת.
import { payloadKey, processPayload } from "@/lib/monday/webhook/handle";

const validIso = (v) => {
  const d = new Date(v);
  return v && !Number.isNaN(d.getTime()) ? d.toISOString() : null;
};

// deps: { log(entry) → Promise, now() → ISO, seen: מפתחות של התראות שכבר ביומן }.
// לא מעבירים הלאה (אין forward): ההתראה כבר עברה דרך n8n.
export async function processPolledRows(rows, config, deps) {
  const summary = { received: 0, logged: 0, duplicate: 0, otherBoard: 0, challenge: 0, empty: 0, invalid: 0, failed: 0 };
  const seen = new Set(deps.seen ?? []);
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row !== "object" || row.json === undefined || row.json === null) continue;
    summary.received++;
    const text = typeof row.json === "string" ? row.json : null;
    if (text === null || new TextEncoder().encode(text).length > config.maxBodyBytes) {
      summary.invalid++;
      continue;
    }
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      summary.invalid++;
      continue;
    }
    const key = payloadKey(payload);
    if (key && seen.has(key)) {
      summary.duplicate++;
      continue;
    }
    // זמן ההגעה: מתי n8n קיבל את ההתראה, לא מתי נמשכה.
    const receivedAt = validIso(row.createdAt) ?? deps.now();
    const { status, body } = await processPayload(payload, text, null, config, { log: deps.log, now: () => receivedAt });
    if (status === 500) summary.failed++;
    else if (status !== 200) summary.invalid++;
    else if (body.challenge !== undefined) summary.challenge++;
    else if (body.reason === "board") summary.otherBoard++;
    else if (body.reason === "no_event") summary.empty++;
    else if (body.logged) summary.logged++;
    if (key && status === 200) seen.add(key);
  }
  return summary;
}
