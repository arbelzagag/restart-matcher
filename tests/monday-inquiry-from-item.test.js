// פתיחת פנייה מפריט שמישהו פתח במאנדי ("צור באפליקציה"): הטופס מתמלא מהפריט, והפריט מקושר לפנייה בלי כפילות.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN, STAFF } from "./support/fake-base44.js";
import { inquiryScenario } from "./support/scenario.js";
import { ORIGIN, installMondayBoards } from "./support/fake-monday-boards.js";
import { clearSecrets, flushBackground, setSecret } from "./support/base44-runtime.js";
import { EMPTY_FORM, toOpportunityData } from "@/lib/new-inquiry";
import { MONDAY_AUTO } from "@/lib/monday/sync/config";
import { adminCreateFromMondayItem, mondayItemDraft, mondayUnlinkedItems, syncBoardWithMonday, syncRecordWithMonday } from "@/lib/monday-auto-fns";

let monday;
let fake;
const VALUES = {
  requester_name: "רונית ישראלי",
  requester_phone: { phone: "0501234567", countryShortName: "IL" },
  requester_email: { email: "ronit@example.test", text: "ronit@example.test" },
  account_category: { label: "חברה" },
  // 07:30 UTC בקיץ = 10:30 בישראל.
  requested_date: { date: "2027-07-10", time: "07:30:00" },
  requested_address: "חיפה",
  event_purpose: "יום עובדים",
  audience_description: "צוות שיווק",
};
// תאריך קבוע, כדי שהמועד שבבדיקות לא יהפוך לתאריך שעבר. רק התאריך מוקפא, לא הטיימרים.
afterEach(() => vi.useRealTimers());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-05T09:00:00Z") });
  clearSecrets();
  setSecret("MondayApi", "test-monday-token");
  monday = installMondayBoards();
  fake = inquiryScenario();
  fake.service.entities.Opportunity.delete("opp_1");
  monday.addItem("sales", 201, "חברת בדיקה", VALUES);
});

const draft = (itemId = "201") => mondayItemDraft({ context: fake.contextFor(ADMIN), data: { board: "sales", itemId } });
// מה שהטופס "פנייה חדשה" שולח בשמירה, כשהוא מלא מהפריט.
const DATA = {
  ...toOpportunityData({ ...EMPTY_FORM, orgName: "חברת בדיקה", contactName: "רונית ישראלי", date: "2027-07-10", time: "10:30", location: "חיפה" }, { accountId: "acc_1", contactId: "con_1", complete: false }),
  requester_name: "רונית ישראלי", requester_phone: "0501234567", requester_email: "ronit@example.test",
};
const create = (data = DATA, itemId = "201") =>
  adminCreateFromMondayItem({ context: fake.contextFor(ADMIN), data: { board: "sales", itemId, origin: ORIGIN, data } });

describe("the form filled from a Monday item", () => {
  it("brings the client, contact, date in Israel time, place and audience", async () => {
    const res = await draft();
    expect(res).toMatchObject({ ok: true, missing: [] });
    expect(res.form).toMatchObject({
      customerType: "organization", orgName: "חברת בדיקה", contactName: "רונית ישראלי", phone: "0501234567", email: "ronit@example.test",
      date: "2027-07-10", time: "10:30", location: "חיפה", audience: "צוות שיווק",
    });
    expect(monday.writes()).toEqual([]);
  });

  it("a private client: the item's name is the person, not an organization", async () => {
    monday.addItem("sales", 202, "יעל לוי", { account_category: { label: "פרטי" } });
    const res = await draft("202");
    expect(res.form).toMatchObject({ customerType: "individual", orgName: "", contactName: "יעל לוי" });
    expect(res.missing).toEqual(["טלפון"]);
  });

  it("an item that is already linked, or was deleted, opens no form", async () => {
    monday.addItem("sales", 203, "מקושר", VALUES, { record: "opp_x" });
    expect(await draft("203")).toMatchObject({ ok: false, error: expect.stringContaining("כבר מקושר") });
    monday.remove(201);
    expect(await draft()).toMatchObject({ ok: false, error: expect.stringContaining("לא נמצא") });
  });

  it("the list shows only unlinked items, with what is missing in each", async () => {
    monday.addItem("sales", 202, "בלי טלפון");
    monday.addItem("sales", 203, "מקושר", VALUES, { record: "opp_x" });
    const { items } = await mondayUnlinkedItems({ context: fake.contextFor(ADMIN), data: { board: "sales" } });
    expect(items.map((i) => [i.itemId, i.missing])).toEqual([["201", []], ["202", ["טלפון"]]]);
  });
});

describe("saving the inquiry", () => {
  it("links the same item, fills in what was only in Monday, and creates no second item", async () => {
    const res = await create();
    expect(res.errors).toBeUndefined();
    expect(res).toMatchObject({ ok: true, monday: { ok: true, itemId: "201" } });
    await flushBackground();
    expect(monday.items("sales").map((i) => i.id)).toEqual(["201"]);
    expect(monday.text(201, "link")).toContain(`/opportunities/${res.record.id}`);
    expect(monday.text(201, "sync_status")).toBe("מסונכרן");
    expect(fake.rows("Opportunity")).toHaveLength(1);
    expect(fake.row("Opportunity", res.record.id)).toMatchObject({ event_purpose: "יום עובדים", audience_description: "צוות שיווק" });
  });

  it("Monday answers slowly while the item is being linked: still no second item", async () => {
    // פריט שלא דומה לפנייה (שם אחר, בלי מייל ותאריך), כך שרק ההמתנה לקישור מונעת פריט נוסף.
    monday.remove(201);
    // קישור קיים בבורד אחר: ממנו הסנכרון ברקע לומד את כתובת המערכת, ואז הוא יכול ליצור פריט.
    monday.addItem("lecturers", 101, "דנה כהן", {}, { record: "lec_a" });
    monday.addItem("sales", 202, "ליד מהטלפון", { requester_phone: VALUES.requester_phone });
    // איחור ארוך יותר מההמתנה של הסנכרון ברקע (debounceMs).
    monday.delayOnce((q) => q.includes("items(ids"), MONDAY_AUTO.debounceMs + 300);
    const res = await create(DATA, "202");
    expect(res.monday).toMatchObject({ ok: true, itemId: "202" });
    await flushBackground();
    expect(monday.items("sales").map((i) => i.id)).toEqual(["202"]);
  });

  it("an inquiry the app refuses is not saved, and the item stays unlinked", async () => {
    const res = await create({ ...DATA, account_id: "no_such_account" });
    expect(res.ok).toBe(false);
    await flushBackground();
    expect(fake.rows("Opportunity")).toEqual([]);
    expect(monday.writes()).toEqual([]);
  });

  it("the item was linked to another inquiry meanwhile: its link is not overwritten", async () => {
    monday.edit(201, { link: { url: `${ORIGIN}/opportunities/opp_other`, text: "Base44" } });
    const res = await create();
    expect(res).toMatchObject({ ok: true, monday: { ok: false } });
    expect(monday.text(201, "link")).toContain("opp_other");
    await flushBackground();
  });
});

describe("who may use the sync", () => {
  it("only an admin, and nothing is sent to Monday otherwise", async () => {
    const calls = [
      [mondayItemDraft, { board: "sales", itemId: "201" }],
      [mondayUnlinkedItems, { board: "sales" }],
      [adminCreateFromMondayItem, { board: "sales", itemId: "201", origin: ORIGIN, data: DATA }],
      [syncBoardWithMonday, { board: "sales", origin: ORIGIN }],
      [syncRecordWithMonday, { entity: "Opportunity", id: "opp_1", origin: ORIGIN }],
    ];
    for (const [fn, data] of calls) {
      await expect(fn({ context: fake.contextFor(STAFF), data })).rejects.toMatchObject({ status: 403 });
      await expect(fn({ context: fake.contextFor(null), data })).rejects.toMatchObject({ status: 401 });
    }
    expect(monday.calls).toEqual([]);
    expect(fake.rows("Opportunity")).toEqual([]);
  });
});
