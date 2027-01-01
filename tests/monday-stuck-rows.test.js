// שורה ממאנדי שלא נכנסה למערכת: לכל שורה תקועה — הבורד, הארגון או המרצה, פרטים שמבדילים בין פניות, מה חסר, וקישורים לתיק ולמאנדי.
import { describe, it, expect, beforeEach, vi } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario } from "./support/scenario.js";
import { installFakeMonday } from "./support/fake-monday.js";
import { setSecret, clearSecrets } from "./support/base44-runtime.js";
import { syncInquiriesWithMonday, syncLecturersWithMonday } from "@/lib/monday-fns";
import { LECTURERS_BOARD_ID, SALES_BOARD_ID } from "@/lib/monday/boards";
import { clearSalesMetaCache, timing } from "@/lib/monday/sales-sync.server";
import { problemLine, problemText, stuckEntry } from "@/lib/monday/stuck";

vi.mock("@/components/ui/dialog", () => {
  const pass = (tag) => ({ children }) => h(tag, null, children);
  return { Dialog: pass("div"), DialogContent: pass("div"), DialogHeader: pass("div"), DialogTitle: pass("h2"), DialogDescription: pass("p") };
});
const { MondayStuckChip, MondayStuckDialog } = await import("@/components/admin/board/MondayStuckNotice");

const META = { [SALES_BOARD_ID]: {
  columns: [{ id: "status", title: "סטטוס ליד", type: "status" }, { id: "req_date", title: "תאריך מבוקש להרצאה", type: "date" }],
  groups: [{ id: "g_review", title: "בירור והתאמה" }],
} };
const salesItem = { id: "802", name: "חברת בדיקה", group: { id: "g_review", title: "בירור והתאמה" },
  column_values: [{ id: "status", text: "בירור והתאמה", value: null }, { id: "req_date", text: "2027-03-10", value: JSON.stringify({ date: "2027-03-10", time: "08:00:00" }) }] };

beforeEach(() => {
  timing.gapMs = 0;
  clearSecrets();
  clearSalesMetaCache();
  setSecret("MondayApi", "test-monday-token");
});

describe("שורות תקועות — הפרטים", () => {
  it("פנייה שאיש הקשר שלה נמחק: הארגון, תאריך, איש קשר, נושא, מה חסר וקישורים", async () => {
    installFakeMonday({ boards: { [SALES_BOARD_ID]: [salesItem] }, meta: META });
    const fake = inquiryScenario({ opportunity: { requester_name: "רונית" } });
    await fake.service.entities.Contact.delete("con_1");
    const res = await syncInquiriesWithMonday({ data: {}, context: fake.contextFor(ADMIN) });
    expect(res.failed).toHaveLength(1);
    const [p] = res.failed;
    expect(p).toMatchObject({ board: "sales", name: "חברת בדיקה", itemId: "802", recordId: "opp_1", field: "requester_contact_id",
      date: "2027-03-10", contact: "רונית", topic: "חוסן" });
    expect(problemText(p)).toBe("איש הקשר שמקושר לרשומה נמחק מהמערכת");
    expect(problemLine(p)).toBe("מכירת הרצאות · ארגון חברת בדיקה: איש הקשר שמקושר לרשומה נמחק מהמערכת");
  });

  it("מרצה שהמשתמש המקושר אליו נמחק: בורד מרצים, שם המרצה, קישור לתיק ולפריט", async () => {
    installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [{ id: "55", name: "דנה כהן", column_values: [] }] } });
    const fake = inquiryScenario();
    await fake.service.entities.Lecturer.update("lec_a", { user_id: "user_gone" });
    const res = await syncLecturersWithMonday({ data: {}, context: fake.contextFor(ADMIN) });
    expect(res.pulled.failed).toEqual([expect.objectContaining({ board: "lecturers", name: "דנה כהן", itemId: "55", recordId: "lec_a", field: "user_id" })]);
    expect(problemText(res.pulled.failed[0])).toBe("המשתמש של המרצה שמקושר לרשומה נמחק מהמערכת");
  });

  it("מרצה מבוקש שנמחק לא תוקע את השורה — הפנייה מתחברת לשורה במאנדי", async () => {
    installFakeMonday({ boards: { [SALES_BOARD_ID]: [salesItem] }, meta: META });
    const fake = inquiryScenario({ opportunity: { requested_lecturer_id: "lec_b" } });
    await fake.service.entities.Lecturer.delete("lec_b");
    const res = await syncInquiriesWithMonday({ data: {}, context: fake.contextFor(ADMIN) });
    expect(res.failed).toEqual([]);
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ monday_item_id: "802", requested_lecturer_id: "lec_b" });
  });

  it("שגיאה שאינה קישור שבור מוצגת כמו שהיא", () => {
    expect(problemText(stuckEntry({ board: "sales", item: { id: "1", name: "א" }, errors: { phone: "טלפון לא תקין" } }))).toBe("טלפון לא תקין");
    expect(problemText(stuckEntry({ board: "sales", item: { id: "1", name: "א" }, errors: { account_id: "הרשומה המקושרת לא קיימת" } })))
      .toBe("הארגון (הלקוח) שמקושר לרשומה נמחק מהמערכת");
  });
});

describe("התצוגה", () => {
  const problems = [
    { board: "sales", name: "TEST", itemId: "802", recordId: "opp_9", field: "account_id", message: "הרשומה המקושרת לא קיימת", date: "2026-12-24", contact: "ביבי נתניהו", topic: "התמודדות עם משברים" },
    { board: "lecturers", name: "נועה", itemId: "55", recordId: null, field: "email", message: "אימייל לא תקין" },
  ];

  it("תווית בסרגל עם מספר השורות, ובלי שורות — כלום", () => {
    expect(renderToStaticMarkup(h(MondayStuckChip, { count: 2, onOpen() {} }))).toContain("2 שורות ממאנדי לא נכנסו למערכת");
    expect(renderToStaticMarkup(h(MondayStuckChip, { count: 1, onOpen() {} }))).toContain("שורה ממאנדי לא נכנסה למערכת");
    expect(renderToStaticMarkup(h(MondayStuckChip, { count: 0, onOpen() {} }))).toBe("");
  });

  it("כל השורות מופיעות, עם הפרטים והקישורים", () => {
    const html = renderToStaticMarkup(h(MondayStuckDialog, { problems, open: true, onOpenChange() {} }));
    expect(html).toContain("בורד מכירת הרצאות");
    expect(html).toContain("ארגון: TEST");
    expect(html).toContain("תאריך ההרצאה 24/12/2026 · איש קשר: ביבי נתניהו · נושא: התמודדות עם משברים");
    expect(html).toContain("הארגון (הלקוח) שמקושר לרשומה נמחק מהמערכת");
    expect(html).toContain('href="/inquiries/opp_9"');
    expect(html).toContain(`boards/${SALES_BOARD_ID}/pulses/802`);
    expect(html).toContain("מרצה: נועה");
    expect(html).toContain(`boards/${LECTURERS_BOARD_ID}/pulses/55`);
    // בלי רשומה אצלנו — אין כפתור «פתיחה בתיק» לשורה הזו.
    expect(html.match(/פתיחה בתיק/g)).toHaveLength(1);
  });
});
