// מרצה שונה במאנדי: השיבוץ נעשה רק במערכת, אבל כשבמאנדי בחרו מרצה אחר — מתריעים, ולא משנים את הפנייה.
import { describe, it, expect, beforeEach, vi } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, awaitingAssignment } from "./support/scenario.js";
import { installFakeMonday } from "./support/fake-monday.js";
import { setSecret, clearSecrets } from "./support/base44-runtime.js";
import { liveSync } from "@/lib/monday/live";
import { syncInquiriesWithMonday } from "@/lib/monday-fns";
import { SALES_BOARD_ID } from "@/lib/monday/boards";
import { clearSalesMetaCache, timing } from "@/lib/monday/sales-sync.server";
import { lecturerMismatchOf } from "@/lib/monday/sales-map";
import { systemSide, mondaySide, mismatchTitle } from "@/lib/monday/lecturer-mismatch";

vi.mock("@/components/ui/dialog", () => {
  const pass = ({ children }) => h("div", null, children);
  return { Dialog: pass, DialogContent: pass, DialogDescription: pass, DialogHeader: pass, DialogTitle: pass };
});
const { MondayMismatchChip, MondayMismatchDialog } = await import("@/components/admin/board/MondayLecturerMismatch");

const META = { columns: [{ id: "status", title: "סטטוס ליד", type: "status" }, { id: "lecturers", title: "רשימת מרצים - הרצאות", type: "board_relation" }], groups: [{ id: "g_closing", title: "תיאומים וסגירה" }, { id: "g_won", title: "נסגר ניצחון" }] };
// עמודת «קישור לבורד»: text ריק ב-API, השמות והמזהים ב-display_value ו-linked_item_ids.
const relation = (names, ids = []) => ({ id: "lecturers", text: null, value: null, display_value: names.join(", "), linked_item_ids: ids });
const item = (cells, groupId = "g_won", status = "נסגר ניצחון") => ({
  id: "900", name: "חברת בדיקה", group: META.groups.find((g) => g.id === groupId),
  column_values: [{ id: "status", text: status, value: null }, ...cells],
});
const dana = { id: "lec_a", full_name: "דנה כהן", monday_item_id: "5001" };
const assigned = { ...awaitingAssignment, operational_status: "assigned", assigned_lecturer_id: "lec_a", confirmed_datetime: "2027-03-10T10:00:00", lecturer_payment_status: "pending" };

describe("השוואת המרצה במאנדי למערכת", () => {
  it("אותו מרצה — אין התראה (לפי מזהה בבורד המרצים, או לפי השם)", () => {
    expect(lecturerMismatchOf(item([relation(["דנה כהן"], ["5001"])]), META, assigned, dana)).toBeNull();
    expect(lecturerMismatchOf(item([relation(["דנה כהן - חוסן"])]), META, assigned, { ...dana, monday_item_id: null })).toBeNull();
  });

  it("עמודה ריקה במאנדי — אין התראה", () => {
    expect(lecturerMismatchOf(item([relation([])]), META, assigned, dana)).toBeNull();
  });

  it("מרצה אחר במאנדי — התראה עם שני הצדדים", () => {
    const d = lecturerMismatchOf(item([relation(["אבי מזרחי"], ["5002"])]), META, assigned, dana);
    expect(d).toEqual({ mondayNames: ["אבי מזרחי"], systemName: "דנה כהן", role: "assigned" });
    expect(systemSide(d)).toBe("במערכת משובץ: דנה כהן");
    expect(mondaySide(d)).toBe("במאנדי: אבי מזרחי");
  });

  it("במערכת לא שובץ אף מרצה, או שהמרצה נמחק — התראה", () => {
    const none = lecturerMismatchOf(item([relation(["אבי מזרחי"])]), META, { ...awaitingAssignment }, null);
    expect(systemSide(none)).toBe("במערכת עוד לא שובץ מרצה");
    const gone = lecturerMismatchOf(item([relation(["אבי מזרחי"])]), META, { ...assigned, assigned_lecturer_id: "lec_gone" }, null);
    expect(gone.role).toBe("deleted");
  });

  it("פנייה מבוטלת — אין התראה", () => {
    expect(lecturerMismatchOf(item([relation(["אבי מזרחי"])]), META, { ...assigned, operational_status: "cancelled" }, dana)).toBeNull();
  });
});

describe("הסנכרון עם מאנדי", () => {
  beforeEach(() => {
    liveSync.inbound = true;
    timing.gapMs = 0;
    clearSecrets();
    clearSalesMetaCache();
    setSecret("MondayApi", "test-monday-token");
  });

  it("מחזיר את הפער ולא משנה את המרצה בפנייה", async () => {
    // הפריט במאנדי מקושר למרצה ב׳ (לפי מזהה בבורד המרצים), ובמערכת משובצת מרצה א׳.
    installFakeMonday({ boards: { [SALES_BOARD_ID]: [item([{ id: "lecturers", text: null, value: null, display_value: "", linked_item_ids: ["5002"] }])] }, meta: { [SALES_BOARD_ID]: META } });
    const fake = inquiryScenario({ opportunity: { ...assigned, monday_item_id: "900" } });
    await fake.service.entities.Lecturer.update("lec_a", { monday_item_id: "5001" });
    await fake.service.entities.Lecturer.update("lec_b", { monday_item_id: "5002" });
    const res = await syncInquiriesWithMonday({ data: {}, context: fake.contextFor(ADMIN) });
    expect(res.lecturerMismatch).toEqual([
      expect.objectContaining({ recordId: "opp_1", itemId: "900", mondayNames: ["אבי מזרחי"], systemName: "דנה כהן", role: "assigned" }),
    ]);
    expect(fake.row("Opportunity", "opp_1").assigned_lecturer_id).toBe("lec_a");
  });
});

describe("התצוגה בלוח", () => {
  const m = { recordId: "opp_1", itemId: "900", name: "test1", date: "2026-12-22", mondayNames: ["אבי מזרחי"], systemName: "", role: "deleted" };
  it("תווית בסרגל רק כשיש פער", () => {
    expect(renderToStaticMarkup(h(MondayMismatchChip, { count: 0, onOpen() {} }))).toBe("");
    expect(renderToStaticMarkup(h(MondayMismatchChip, { count: 1, onOpen() {} }))).toContain(mismatchTitle(1));
  });
  it("הרשימה: מי במאנדי, מי במערכת, וקישורים לפנייה ולמאנדי", () => {
    const html = renderToStaticMarkup(h(MondayMismatchDialog, { mismatches: [m], open: true, onOpenChange() {} }));
    expect(html).toContain("במאנדי: אבי מזרחי");
    expect(html).toContain("המרצה שהיה מקושר נמחק מהמערכת");
    expect(html).toContain("/inquiries/opp_1");
    expect(html).toContain("22/12/2026");
  });
});
