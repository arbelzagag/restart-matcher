import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const { default: ReadyToAssignNote, readyToAssignState, priceStatusText } = await import("../src/components/admin/inquiry/ReadyToAssignNote.jsx");

const live = [{ status: "approved" }, { status: "pending" }, { status: "declined" }];

describe("ממתינה לשיבוץ: כרטיס הצעד הבא", () => {
  it("מחיר: סכום, ללא חיוב, בהתנדבות, או חסר", () => {
    expect(priceStatusText({ fee: "3000" })).toBe(`₪${(3000).toLocaleString("he-IL")}`);
    expect(priceStatusText({ fee: "", noClientCharge: true })).toBe("ללא חיוב ללקוח");
    expect(priceStatusText({ fee: "", isVolunteer: true })).toBe("בהתנדבות");
    expect(priceStatusText({ fee: "" })).toBeNull();
  });

  it("אפשר לשבץ רק כשיש מרצה זמין וגם מחיר", () => {
    expect(readyToAssignState(live, { fee: "3000" })).toMatchObject({ approved: 1, pending: 1, priced: true, canAssign: true });
    expect(readyToAssignState(live, { fee: "" })).toMatchObject({ priced: false, canAssign: false });
    expect(readyToAssignState([{ status: "pending" }], { fee: "3000" }).canAssign).toBe(false);
  });

  it("בלי מחיר: כותרת 'חסר רק מחיר' וכפתור הזנת מחיר", () => {
    const html = renderToStaticMarkup(createElement(ReadyToAssignNote, { live, opportunity: { fee: "" }, onFixPrice: () => {} }));
    expect(html).toContain("חסר רק מחיר");
    expect(html).toContain("הזנת מחיר");
    expect(html).toContain("מרצה אחד עוד לא השיב");
  });

  it("עם מחיר: 'הכול מוכן', המחיר מוצג ואין כפתור הזנת מחיר", () => {
    const html = renderToStaticMarkup(createElement(ReadyToAssignNote, { live, opportunity: { fee: "3000" }, onFixPrice: () => {} }));
    expect(html).toContain("הכול מוכן");
    expect(html).toContain("3,000");
    expect(html).not.toContain("הזנת מחיר");
  });

  it("לא מוצג כשאף מרצה עוד לא אישר", () => {
    expect(renderToStaticMarkup(createElement(ReadyToAssignNote, { live: [{ status: "pending" }], opportunity: { fee: "1" } }))).toBe("");
  });
});
