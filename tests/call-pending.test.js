import { describe, it, expect } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ContextPanel from "../src/components/admin/inquiry/ContextPanel.jsx";
import CallDoneButton from "../src/components/admin/inquiry/CallDoneButton.jsx";
import CallFirstNotice from "../src/components/admin/inquiry/CallFirstNotice.jsx";

describe("ממתינה לשיחה", () => {
  it("הכפתור «השיחה התקיימה» מופיע מתחת ל«ביטול הפנייה»", () => {
    const html = renderToStaticMarkup(h(ContextPanel, {
      openOf: () => false, toggle: () => {}, contact: null, deal: null,
      cancel: h("button", null, "ביטול הפנייה"),
      callAction: h(CallDoneButton, { onClick: () => {} }),
    }));
    expect(html.indexOf("ביטול הפנייה")).toBeGreaterThan(-1);
    expect(html.indexOf("השיחה התקיימה")).toBeGreaterThan(html.indexOf("ביטול הפנייה"));
  });

  it("בלי callAction (אחרי השיחה) אין כפתור", () => {
    const html = renderToStaticMarkup(h(ContextPanel, { openOf: () => false, toggle: () => {}, cancel: h("button", null, "ביטול הפנייה") }));
    expect(html).not.toContain("השיחה התקיימה");
  });

  it("ההסבר אומר למה אי אפשר לשלוח בקשות, ושהשיבוץ הישיר פתוח", () => {
    const html = renderToStaticMarkup(h(CallFirstNotice));
    expect(html).toContain("אי אפשר לשלוח בקשות זמינות עדיין");
    expect(html).toContain("שיבוץ ישיר");
    expect(html).toContain("השיחה עם הלקוח עוד לא התקיימה");
    expect(html).toContain("השיחה התקיימה");
  });
});
