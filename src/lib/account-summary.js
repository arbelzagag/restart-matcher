// סיכום הלקוח לפי הפניות שלו — אותו חישוב בטבלת הלקוחות ובכרטיס הלקוח.
import { boardOf } from "@/lib/board";
import { STAGES } from "@/lib/stages";
import { nowIL } from "@/lib/il-time";

export const dayOf = (o) => String(o.confirmed_datetime || o.requested_date || "").slice(0, 10);

export const NO_SUMMARY = { active: 0, completed: 0, stage: null, last: "", next: "" };

// active — פניות בטיפול · stage — השלב המתקדם מביניהן · completed / last — הרצאות שהתקיימו והאחרונה בהן ·
// next — ההרצאה המשובצת הקרובה, מהיום והלאה (כמו ״ההרצאה הבאה״ בלוח הראשי).
export function accountSummary(opportunities, today = nowIL().slice(0, 10)) {
  const s = { ...NO_SUMMARY };
  for (const o of opportunities) {
    const { boardState, stage } = boardOf(o);
    const day = dayOf(o);
    if (boardState === "open") {
      s.active++;
      const step = STAGES.find((x) => x.status === stage);
      if (step && (!s.stage || step.num > s.stage.num)) s.stage = step;
      if (stage === "אושרה" && o.assigned_lecturer_id && day >= today && (!s.next || day < s.next)) s.next = day;
    } else if (boardState === "done") {
      s.completed++;
      if (day > s.last) s.last = day;
    }
  }
  return s;
}

// אנשי הקשר לפי לקוח: העכשוויים; אם אין — מי שהיה מקושר בעבר. לפי סדר ההוספה.
export function contactsByAccount(links, contacts) {
  const byId = new Map(contacts.map((c) => [c.id, c]));
  const groups = new Map();
  for (const l of links) {
    const c = byId.get(l.contact_id);
    if (!c) continue;
    if (!groups.has(l.account_id)) groups.set(l.account_id, { current: [], past: [] });
    groups.get(l.account_id)[l.contact_account_status === "historical" ? "past" : "current"].push(c);
  }
  return new Map([...groups].map(([id, g]) => [
    id,
    (g.current.length ? g.current : g.past).sort((a, b) => (a.created_date || "").localeCompare(b.created_date || "")),
  ]));
}

// איש הקשר הראשי: מי שסומן ★, ואם לא סומן — הראשון שנוסף.
export const mainContactOf = (account, contacts = []) => contacts.find((c) => c.id === account?.primary_contact_id) || contacts[0] || null;
