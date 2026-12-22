// ״דורש תשומת לב״ מקובץ: רמות דחיפות, וקבוצה לכל סוג בתוך כל רמה.
import { describe, it, expect } from "vitest";
import { groupAttention, groupKeyOf, LEVELS } from "@/lib/attention-groups";

const item = (kind, extra = {}) => ({ kind, opportunityId: `o_${Math.random()}`, title: "פנייה", ...extra });

describe("קיבוץ ״דורש תשומת לב״", () => {
  it("שלוש רמות תמיד, עם מונה לכל אחת", () => {
    const levels = groupAttention([item("withdrawn", { urgency: "urgent" }), item("no_price", { urgency: "today" })]);
    expect(levels.map((l) => [l.key, l.count])).toEqual([["urgent", 1], ["today", 1], ["later", 0]]);
  });

  it("מעקב באיחור ומעקב להיום הן שתי קבוצות נפרדות", () => {
    expect(groupKeyOf({ kind: "followup_due", due: "overdue" })).toBe("followup_overdue");
    expect(groupKeyOf({ kind: "followup_due", due: "today" })).toBe("followup_today");
  });

  it("פריטים מאותו סוג בקבוצה אחת, הקרוב ביותר ראשון, בלי תאריך בסוף", () => {
    const [, , later] = groupAttention([
      item("feedback_missing", { urgency: "later", date: "2026-12-10" }),
      item("feedback_missing", { urgency: "later" }),
      item("feedback_missing", { urgency: "later", date: "2026-12-01" }),
      item("feedback_new", { urgency: "later", date: "2026-12-05" }),
    ]);
    expect(later.groups.map((g) => [g.key, g.items.length])).toEqual([["feedback_new", 1], ["feedback_missing", 3]]);
    expect(later.groups[1].items.map((i) => i.date)).toEqual(["2026-12-01", "2026-12-10", undefined]);
  });

  it("דחוף פתוח עם 5 ראשונים; להיום פתוח עם 3 ראשונים; כשיש זמן סגור", () => {
    expect(LEVELS.map((l) => [l.key, l.open, l.preview])).toEqual([["urgent", true, 5], ["today", true, 3], ["later", false, 5]]);
  });

  it("מעקב שנשכח (יותר משבוע) בקבוצה משלו", () => {
    expect(groupKeyOf({ kind: "followup_due", due: "overdue", stale: true })).toBe("followup_stale");
  });

  it("אותה פנייה פעמיים: שורה אחת עם שני עותקים", () => {
    const dup = { kind: "followup_due", due: "overdue", urgency: "urgent", title: "עדי שכם", date: "2026-11-21", time: "09:00", text: "מעקב: לחזור" };
    const [urgent] = groupAttention([{ ...dup, opportunityId: "a" }, { ...dup, opportunityId: "b" }, { ...dup, title: "אחר", opportunityId: "c" }]);
    expect(urgent.count).toBe(2);
    expect(urgent.groups[0].items[0].copies.map((c) => c.opportunityId)).toEqual(["a", "b"]);
  });
});
