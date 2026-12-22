import { describe, it, expect } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ChecklistGroup from "../src/components/admin/inquiry/ChecklistGroup.jsx";
import ChecklistRow from "../src/components/admin/inquiry/ChecklistRow.jsx";
import MissingFieldsHint, { MissingFieldsBanner } from "../src/components/admin/inquiry/MissingFieldsHint.jsx";
import { GROUP_TITLES, groupOf } from "../src/lib/inquiry.js";

const logistics = groupOf(GROUP_TITLES.logistics);
const base = { form: { date: "", time: "10:00" }, confirmed: ["time"], set: () => {}, errors: {}, skip: [], open: true, onToggle: () => {}, editable: true };
const rowHtml = (html, key) => {
  const start = html.indexOf(`id="field-${key}"`);
  return html.slice(start, html.indexOf('id="field-', start + 10) === -1 ? undefined : html.indexOf('id="field-', start + 10));
};

describe("הבלטת פרטים חסרים באדום", () => {
  it("פרט חסר שמעכב את הפעולה הבאה מודגש באדום", () => {
    const html = renderToStaticMarkup(h(ChecklistGroup, { ...base, group: logistics, flagKeys: ["date"] }));
    const date = rowHtml(html, "date");
    expect(date).toContain('data-flagged="true"');
    expect(date).toContain("ring-destructive");
    expect(date).toContain("bg-destructive text-destructive-foreground");
    // פרט שאינו חסר — בלי הדגשה
    expect(rowHtml(html, "time")).not.toContain("data-flagged");
  });

  it("כותרת הקבוצה אומרת כמה פרטים חסרים, באדום", () => {
    const html = renderToStaticMarkup(h(ChecklistGroup, { ...base, group: logistics, flagKeys: ["date", "location"] }));
    expect(html).toContain("חסרים 2 פרטים");
    const one = renderToStaticMarkup(h(ChecklistGroup, { ...base, group: logistics, flagKeys: ["date"] }));
    expect(one).toContain("חסר פרט אחד");
  });

  it("בלי פרטים חסרים — אין אדום", () => {
    const html = renderToStaticMarkup(h(ChecklistGroup, { ...base, group: logistics }));
    expect(html).not.toContain("data-flagged");
    expect(html).not.toContain("חסר פרט");
  });

  it("בהרצאה שהתקיימה אין הדגשה", () => {
    const html = renderToStaticMarkup(h(ChecklistGroup, { ...base, group: logistics, flagKeys: ["date"], completed: true }));
    expect(html).not.toContain("data-flagged");
  });

  it("שורה בודדת: תווית אדומה ותג ״טרם נקבע״ אדום", () => {
    const field = logistics.fields.find((f) => f.key === "date");
    const html = renderToStaticMarkup(h(ChecklistRow, { field, value: "", has: false, confirmed: false, required: true, readOnly: true, flagged: true }));
    expect(html).toContain("text-destructive");
    expect(html).toContain("טרם נקבע");
  });

  it("ההתראה בראש העמוד מציגה את הפרטים כלחצנים", () => {
    const html = renderToStaticMarkup(h(MissingFieldsBanner, null, h(MissingFieldsHint, {
      prefix: "לפני שליחת בקשות זמינות נדרש להשלים", fields: [{ key: "date", label: "תאריך" }, { key: "fee", label: "מחיר ללקוח" }], onPick: () => {},
    })));
    expect(html).toContain('role="alert"');
    expect(html).toContain("לפני שליחת בקשות זמינות נדרש להשלים");
    expect((html.match(/<button/g) || []).length).toBe(2);
  });
});
