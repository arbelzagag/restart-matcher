import { describe, it, expect } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { candidatesOf } from "@/lib/lecturer-candidates";
import MoreRecommended from "../src/components/admin/inquiry/MoreRecommended.jsx";

const L = (id, recentDone = 0) => ({ id, name: `מרצה ${id}`, stageKey: "active", recentDone, values: [] });
// a הכי מומלץ (הכי הרבה הרצאות), אחריו b, c, d, e
const lecturers = [L("a", 9), L("b", 8), L("c", 7), L("d", 6), L("e", 5)];
const ids = (r) => r.featured.map((x) => x.lecturer.id);

describe("ממתינה לתשובות מרצים: מרצים מומלצים נוספים", () => {
  it("לפני שליחה (ובלי refill) ההתנהגות לא השתנתה: מי שנשלח לא מוחלף", () => {
    const top = ids(candidatesOf({ lecturers }));
    expect(top).toHaveLength(3);
    const live = new Set(top.slice(0, 2));
    expect(ids(candidatesOf({ lecturers, liveIds: live }))).toEqual([top[2]]);
  });

  it("אחרי שליחה (refill) ממליצים מחדש על 3 מרצים שעוד לא קיבלו בקשה", () => {
    const top = ids(candidatesOf({ lecturers }));
    const live = new Set(top.slice(0, 2));
    const r = candidatesOf({ lecturers, liveIds: live, refill: true });
    expect(ids(r)).toHaveLength(3);
    expect(ids(r).some((id) => live.has(id))).toBe(false);
    expect(r.featured.every((x) => x.source === "system")).toBe(true);
  });

  it("העדפת לקוח שעוד לא נשלחה נשארת ראשונה", () => {
    const r = candidatesOf({ lecturers, preferred: ["e"], liveIds: new Set(["a"]), refill: true });
    expect(ids(r)[0]).toBe("e");
    expect(ids(r)).not.toContain("a");
  });

  it("הכרטיס מציג את המומלצים, ובלי המלצות מפנה לכל המאגר", () => {
    const featured = [{ lecturer: L("c"), source: "system" }];
    const html = renderToStaticMarkup(h(MoreRecommended, { featured, onPick: () => {}, onAll: () => {} }));
    expect(html).toContain("רוצים לשלוח למרצים נוספים?");
    expect(html).toContain("מרצה c");
    expect(html).toContain("המלצת המערכת");
    expect(renderToStaticMarkup(h(MoreRecommended, { featured: [], onPick: () => {}, onAll: () => {} }))).toContain("אין כרגע המלצות נוספות");
  });
});
