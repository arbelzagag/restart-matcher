// היומן של פנייה: בלי רעש, ועריכות רצופות של אותו אדם בשורה אחת.
import { describe, it, expect } from "vitest";
import { compactInquiryLog, categoryCounts, whenLabel } from "@/lib/inquiry-log";

const row = (id, at, extra = {}) => ({ id, at, action: "update", category: "price", who: "ניר", summary: "s", changes: [], ...extra });

describe("יומן פנייה מסודר", () => {
  it("שינויים טכניים לא מוצגים", () => {
    expect(compactInquiryLog([row("a", "2026-12-21T10:00:00Z", { quiet: true })])).toEqual([]);
  });

  it("עריכות רצופות של אותו אדם בתוך 10 דקות מתאחדות לשורה אחת", () => {
    const out = compactInquiryLog([
      row("a", "2026-12-21T10:05:00Z", { category: "schedule", changes: ["שעה: 10:00 ← 11:00"] }),
      row("b", "2026-12-21T10:01:00Z", { category: "price", changes: ["מחיר ללקוח: 3000 ← 3500"] }),
    ]);
    expect(out).toHaveLength(1);
    expect(out[0].summary).toBe("עודכנו 2 פרטים: שעה, מחיר ללקוח");
    expect(out[0].changes).toHaveLength(2);
    expect(out[0].category).toBe("details");
  });

  it("לא מאחדים: אדם אחר, הפרש גדול, או שלב/שיבוץ/זמינות", () => {
    const out = compactInquiryLog([
      row("a", "2026-12-21T10:05:00Z"),
      row("b", "2026-12-21T10:04:00Z", { who: "המערכת" }),
      row("c", "2026-12-21T09:00:00Z"),
      row("d", "2026-12-21T08:59:00Z", { category: "assignment" }),
      row("e", "2026-12-21T08:58:00Z", { category: "availability" }),
    ]);
    expect(out.map((r) => r.id)).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("בקשות זמינות שנשלחו יחד: שורה אחת עם כל השמות", () => {
    const sent = (id, at, name) => row(id, at, { action: "create", category: "availability", tag: "sent", summary: `נשלחה בקשת זמינות ל${name}` });
    const out = compactInquiryLog([sent("a", "2026-12-21T10:02:00Z", "דנה כהן"), sent("b", "2026-12-21T10:01:00Z", "יוסי ברק"), sent("c", "2026-12-21T10:00:00Z", "אבי מזרחי")]);
    expect(out).toHaveLength(1);
    expect(out[0].summary).toBe("נשלחו בקשות זמינות ל-3 מרצים: דנה כהן, יוסי ברק, אבי מזרחי");
    expect(out[0].tag).toBe("sent");
    const again = compactInquiryLog([sent("a", "2026-12-21T10:02:00Z", "דנה כהן"), row("b", "2026-12-21T10:01:00Z", { action: "update", category: "availability", tag: "sent", summary: "נשלחה ליוסי ברק בקשה חוזרת למועד חדש" })]);
    expect(again[0].summary).toBe("נשלחו בקשות זמינות ל-2 מרצים: דנה כהן, יוסי ברק");
  });

  it("מונים לכל קטגוריה", () => {
    expect(categoryCounts([{ category: "price" }, { category: "price" }, { category: "stage" }])).toEqual({ price: 2, stage: 1 });
  });

  it("תאריך קצר: היום, אתמול, או יום/חודש", () => {
    const now = new Date("2026-12-21T12:00:00+02:00");
    expect(whenLabel("2026-12-21T10:51:00+02:00", now)).toBe("היום 10:51");
    expect(whenLabel("2026-12-20T11:58:00+02:00", now)).toBe("אתמול 11:58");
    expect(whenLabel("2026-12-17T10:34:00+02:00", now)).toBe("17/12 10:34");
    expect(whenLabel("2025-12-17T10:34:00+02:00", now)).toBe("17/12/25 10:34");
  });
});
