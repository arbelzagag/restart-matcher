// שמירה במערכת מעדכנת את מאנדי ברקע: מה נשלח, לאילו בורדים, ומה קורה כשמאנדי לא עונה.
import { beforeEach, describe, expect, it } from "vitest";
import { inquiryScenario } from "./support/scenario.js";
import { boardIdOf, installMondayBoards } from "./support/fake-monday-boards.js";
import { clearSecrets, flushBackground, setSecret } from "./support/base44-runtime.js";
import { MONDAY_AUTO } from "@/lib/monday/sync/config";
import { queueMondaySync, runEvents, saveEvent, targetsOf } from "@/lib/monday/sync/auto.server";
import { openErrors } from "@/lib/monday/sync/items.server";
import { syncBoard } from "@/lib/monday/sync/run.server";
import { saveRecord } from "@/lib/schema/writer.server";

const phone = (n) => ({ phone: n, countryShortName: "IL" });
let monday;
let fake;
beforeEach(() => {
  clearSecrets();
  setSecret("MondayApi", "test-monday-token");
  monday = installMondayBoards();
  fake = inquiryScenario();
  // קישור אחד קיים, כדי שהסנכרון ידע מה כתובת המערכת לפריטים חדשים.
  monday.addItem("lecturers", 101, "דנה כהן", { phone: phone("0521111111") }, { record: "lec_a" });
});

const change = (entity, id, fields) => saveEvent({ entity, record: fake.row(entity, id), before: {}, changed: (f) => fields.includes(f) });
const now = { ...MONDAY_AUTO, background: false };

describe("saving in the app updates Monday", () => {
  it("a real save: the answer comes first, and Monday is updated in the background", async () => {
    await syncBoard(fake.service, "lecturers");
    monday.calls.length = 0;
    const res = await saveRecord({ service: fake.service, entity: "Lecturer", id: "lec_a", data: { phone: "052-333-3333" }, actor: { isAdmin: true } });
    expect(res.ok).toBe(true);
    expect(monday.writes()).toEqual([]);
    await flushBackground();
    expect(monday.text(101, "phone")).toBe("972523333333");
  });

  it("a new inquiry gets one item in the sales board, linked to it, however many times it is saved", async () => {
    await queueMondaySync(fake.service, change("Opportunity", "opp_1", ["sales_status"]), now);
    await queueMondaySync(fake.service, change("Opportunity", "opp_1", ["sales_status"]), now);
    const items = monday.items("sales");
    expect(items).toHaveLength(1);
    expect(items[0].name).toBe("חברת בדיקה");
    expect(monday.text(items[0].id, "link")).toContain("/opportunities/opp_1");
    expect(monday.text(items[0].id, "sales_status")).toBe("ליד חדש");
    expect(monday.text(items[0].id, "requester_name")).toBe("רונית ישראלי");
  });

  it("an inquiry reaches the lectures board only once a lecturer is assigned", async () => {
    await queueMondaySync(fake.service, change("Opportunity", "opp_1", ["sales_status"]), now);
    expect(monday.items("lectures")).toHaveLength(0);
    await fake.service.entities.Opportunity.update("opp_1", { sales_status: "approved", operational_status: "assigned", assigned_lecturer_id: "lec_a", confirmed_datetime: "2027-03-10T10:00:00" });
    await queueMondaySync(fake.service, change("Opportunity", "opp_1", ["operational_status"]), now);
    const [item] = monday.items("lectures");
    expect(monday.text(item.id, "operational_status")).toBe("נסגר");
    // 10:00 בשעון ישראל (חורף) = 08:00 UTC, כמו ש-Monday שומר.
    expect(monday.text(item.id, "confirmed_datetime")).toBe("2027-03-10 08:00:00");
    expect(item.cells.board_relation_mm1zq15n.linked_item_ids).toEqual(["101"]);
  });

  it("a cancelled lecture moves to the cancelled group, and back when it is restored", async () => {
    const save = async (data) => {
      await fake.service.entities.Opportunity.update("opp_1", data);
      await queueMondaySync(fake.service, change("Opportunity", "opp_1", ["operational_status"]), now);
      return monday.items("lectures")[0];
    };
    expect((await save({ sales_status: "approved", operational_status: "assigned", assigned_lecturer_id: "lec_a", confirmed_datetime: "2027-03-10T10:00:00" })).group).toBe("topics");
    expect((await save({ operational_status: "cancelled" })).group).toBe("group_mkp0nrwc");
    expect((await save({ operational_status: "assigned" })).group).toBe("topics");
    expect(monday.items("lectures")).toHaveLength(1);
  });

  it("a client that looks like a duplicate (same name) gets no second item, and it is reported", async () => {
    await queueMondaySync(fake.service, change("Account", "acc_1", ["account_name"]), now);
    fake.insert("Account", { id: "acc_dup", account_name: "חברת  בדיקה", customer_type: "organization", account_status: "initial" });
    const note = await queueMondaySync(fake.service, change("Account", "acc_dup", ["account_name"]), now);
    expect(note).toContain("הרשומה נראית כפולה");
    expect(monday.items("customers")).toHaveLength(1);
  });

  it("a contact's change goes to the contact, their client and their inquiries", async () => {
    const targets = await targetsOf(fake.service, [change("Contact", "con_1", ["phone"])]);
    expect(Object.fromEntries([...targets].map(([k, v]) => [k, [...v]]))).toEqual({ contacts: ["con_1"], customers: ["acc_1"], sales: ["opp_1"], lectures: ["opp_1"] });
  });

  it("a field Monday does not show sends nothing", () => {
    expect(change("Lecturer", "lec_a", ["bio"])).toBeNull();
  });
});

describe("Monday does not answer", () => {
  it("the save still succeeds, the error is kept for the screen, and the next sync clears it", async () => {
    monday.fail(() => true);
    const note = await queueMondaySync(fake.service, change("Lecturer", "lec_a", ["phone"]), now);
    expect(note).toContain("נשמר, אבל העדכון ב-Monday נכשל");
    expect((await openErrors(fake.service, ["lecturers"])).lecturers).toMatchObject({ count: 1, recent: [{ recordId: "lec_a" }] });
    monday.heal();
    expect(await queueMondaySync(fake.service, change("Lecturer", "lec_a", ["phone"]), now)).toBeNull();
    expect((await openErrors(fake.service, ["lecturers"])).lecturers.count).toBe(0);
  });

  it("one board failing does not stop the others", async () => {
    monday.fail((q, v) => v.board === boardIdOf("customers") && q.includes("create_item"));
    const results = await runEvents(fake.service, [change("Account", "acc_1", ["account_name"])], now);
    const by = Object.fromEntries(results.map((r) => [r.board, r.records[0].status]));
    expect(by).toMatchObject({ customers: "failed", sales: "created" });
  });
});
