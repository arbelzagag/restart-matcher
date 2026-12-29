// החלפת מרצה משובץ שנמחק מהמערכת: הבקשה שלו נסגרת, השיבוץ משתחרר והפנייה חוזרת לשיבוץ — בלי הודעה, כי אין למי.
import { describe, it, expect, vi } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, awaitingAssignment, sentCheck } from "./support/scenario.js";
import { adminReleaseAssignment } from "@/lib/release-fns";

vi.mock("@/components/admin/inquiry/LecturerLink", () => ({ default: ({ children }) => children }));
vi.mock("@/components/admin/inquiry/LecturerContacts", () => ({ default: () => h("span", null, "contact-buttons") }));
vi.mock("@/components/admin/inquiry/LecturerThumb", () => ({ default: () => null }));
const { default: PlannedLecturerRow } = await import("@/components/admin/inquiry/PlannedLecturerRow");

const assigned = { ...awaitingAssignment, operational_status: "assigned", assigned_lecturer_id: "lec_b", confirmed_datetime: "2027-03-10T10:00:00", lecturer_payment_status: "pending" };
const payload = { id: "opp_1", reason: "lecturer_cancelled", title: "ביטול שיבוץ", message: "ההרצאה בוטלה" };

describe("החלפת מרצה משובץ שנמחק", () => {
  it("הבקשה נסגרת, השיבוץ משתחרר, ולא נשלחת הודעה", async () => {
    const fake = inquiryScenario({ opportunity: assigned, checks: [sentCheck("chk_b", "lec_b", "available"), sentCheck("chk_a", "lec_a", "available")] });
    await fake.service.entities.Lecturer.delete("lec_b");
    const res = await adminReleaseAssignment({ data: payload, context: fake.contextFor(ADMIN) });
    expect(res).toMatchObject({ ok: true, lecturerGone: true });
    expect(fake.row("Opportunity", "opp_1").assigned_lecturer_id ?? null).toBeNull();
    expect(fake.row("AvailabilityCheck", "chk_b").availability_request_status).toBe("cancelled");
    expect(fake.rows("LecturerNotification")).toHaveLength(0);
    // מרצה א׳ כבר אישר את המועד — הפנייה חוזרת ל״ממתינה לשיבוץ״.
    expect(res.stage).toBe(4);
    expect(fake.rows("InquiryLog").some((r) => r.text.includes("המרצה נמחק מהמערכת"))).toBe(true);
  });

  it("מרצה קיים שאישר זמינות: ההחלפה עובדת (קודם נכשלה על מועד התשובה) והודעה נשלחת", async () => {
    const fake = inquiryScenario({ opportunity: assigned, checks: [sentCheck("chk_b", "lec_b", "available")] });
    const res = await adminReleaseAssignment({ data: payload, context: fake.contextFor(ADMIN) });
    expect(res).toMatchObject({ ok: true, lecturerGone: false });
    expect(fake.rows("LecturerNotification").length).toBeGreaterThan(0);
  });
});

describe("תצוגת המרצה המשובץ", () => {
  it("מרצה שנמחק: כתוב במפורש, בלי כפתורי קשר, ו«החלפת מרצה» זמינה", () => {
    const html = renderToStaticMarkup(h(PlannedLecturerRow, { lecturerId: "lec_gone", lecturer: undefined, removed: true, onReplace() {} }));
    expect(html).toContain("מרצה שנמחק מהמערכת");
    expect(html).toContain("המרצה המשובץ נמחק מהמערכת");
    expect(html).toContain("החלפת מרצה");
    expect(html).not.toContain("contact-buttons");
  });

  it("בזמן טעינת רשימת המרצים לא כתוב שנמחק", () => {
    const html = renderToStaticMarkup(h(PlannedLecturerRow, { lecturerId: "lec_a", lecturer: undefined, onReplace() {} }));
    expect(html).not.toContain("נמחק");
  });

  it("מרצה קיים: כמו קודם", () => {
    const html = renderToStaticMarkup(h(PlannedLecturerRow, { lecturerId: "lec_a", lecturer: { name: "דנה כהן", phone: "+972521111111" }, onReplace() {} }));
    expect(html).toContain("דנה כהן");
    expect(html).toContain("מרצה משובץ");
    expect(html).toContain("contact-buttons");
  });
});

describe("חלון ביטול השיבוץ", () => {
  it("מרצה שנמחק: בלי תיבת הודעה ובלי מייל ליומן", async () => {
    vi.doMock("@/components/ui/dialog", () => {
      const pass = ({ children }) => h("div", null, children);
      return { Dialog: pass, DialogContent: pass, DialogDescription: pass, DialogFooter: pass, DialogHeader: pass, DialogTitle: pass };
    });
    vi.doMock("@/components/ui/select", () => {
      const pass = ({ children }) => h("div", null, children);
      return { Select: pass, SelectContent: pass, SelectItem: pass, SelectTrigger: pass, SelectValue: () => null };
    });
    const { default: ReleaseAssignmentDialog } = await import("@/components/admin/inquiry/ReleaseAssignmentDialog");
    const props = { open: true, org: "test1", date: "2026-12-22", onClose() {}, onRelease: async () => ({ ok: true }), onPick() {} };
    const gone = renderToStaticMarkup(h(ReleaseAssignmentDialog, { ...props, removed: true }));
    expect(gone).toContain("המרצה המשובץ נמחק מהמערכת");
    expect(gone).not.toContain("ביטול ליומן");
    expect(gone).not.toContain("כותרת ההודעה");
    const live = renderToStaticMarkup(h(ReleaseAssignmentDialog, { ...props, lecturer: { name: "דנה כהן", email: "d@x.test" } }));
    expect(live).toContain("ביטול ליומן");
    expect(live).toContain("כותרת ההודעה");
  });
});