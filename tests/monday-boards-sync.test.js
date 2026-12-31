// הסנכרון של רפאל עם בורדי test_sync: מה עובר לאן כששדה משתנה באחד הצדדים או בשניהם.
// בורד המרצים משמש דוגמה: שם וטלפון נערכים בשני הצדדים; שלב ומייל נקבעים רק במערכת. הכול על מאנדי מדומה ונתונים מומצאים.
import { beforeEach, describe, expect, it } from "vitest";
import { createFakeBase44 } from "./support/fake-base44.js";
import { ORIGIN, installMondayBoards, linkTo } from "./support/fake-monday-boards.js";
import { clearSecrets, setSecret } from "./support/base44-runtime.js";
import { syncBoard } from "@/lib/monday/sync/run.server";

const LECTURER = { id: "lec_a", full_name: "דנה כהן", phone: "+972521111111", email: "dana@example.test", lecturer_stage: "active" };
const ITEM = { phone: { phone: "+972521111111", countryShortName: "IL" }, email: { email: "dana@example.test", text: "dana@example.test" }, lecturer_stage: { label: "מוכן" }, sync_status: { label: "מסונכרן" } };

let monday;
let fake;
const sync = (opts = {}) => syncBoard(fake.service, "lecturers", { creates: true, origin: ORIGIN, ...opts });
const lecturer = () => fake.row("Lecturer", "lec_a");
const editApp = (data) => fake.service.entities.Lecturer.update("lec_a", data);
const phone = (n) => ({ phone: n, countryShortName: "IL" });

beforeEach(async () => {
  clearSecrets();
  setSecret("MondayApi", "test-monday-token");
  monday = installMondayBoards();
  fake = createFakeBase44({ Lecturer: [LECTURER] });
  monday.addItem("lecturers", 101, "דנה כהן", ITEM, { record: "lec_a" });
});

// סנכרון ראשון שבו שני הצדדים זהים — מכאן המערכת זוכרת מה סונכרן.
const inSync = async () => {
  const res = await sync();
  expect(res.memorySaved.saved).toBe(true);
  monday.calls.length = 0;
};

describe("a linked lecturer: which side wins", () => {
  it("identical sides: nothing is written anywhere, however many times it runs", async () => {
    await sync();
    const before = lecturer();
    await sync();
    expect(monday.writes()).toEqual([]);
    expect(lecturer()).toEqual(before);
  });

  it("changed only in the app: goes to Monday", async () => {
    await inSync();
    await editApp({ phone: "+972523333333" });
    await sync();
    expect(monday.text(101, "phone")).toBe("972523333333");
    expect(lecturer().phone).toBe("+972523333333");
  });

  it("changed only in Monday: comes into the app, and is not sent back", async () => {
    await inSync();
    monday.edit(101, { phone: phone("0524444444"), name: "דנה כהן-לוי" });
    await sync();
    expect(lecturer()).toMatchObject({ phone: "+972524444444", full_name: "דנה כהן-לוי" });
    expect(monday.writes()).toEqual([]);
  });

  it("changed on both sides: the app wins, and the overwritten value is reported", async () => {
    await inSync();
    await editApp({ phone: "+972523333333" });
    monday.edit(101, { phone: phone("0524444444") });
    const res = await sync();
    expect(lecturer().phone).toBe("+972523333333");
    expect(monday.text(101, "phone")).toBe("972523333333");
    expect(res.results[0].conflicts).toEqual([expect.objectContaining({ field: "phone", monday: "0524444444", base44: "+972523333333", conflict: "both_changed" })]);
  });

  it("different fields changed on each side: both changes survive", async () => {
    await inSync();
    await editApp({ phone: "+972523333333" });
    monday.edit(101, { name: "דנה כהן-לוי" });
    await sync();
    expect(lecturer()).toMatchObject({ phone: "+972523333333", full_name: "דנה כהן-לוי" });
    expect(monday.text(101, "phone")).toBe("972523333333");
    expect(monday.text(101, "name")).toBe("דנה כהן-לוי");
  });

  it("never synced before and the sides differ: the app wins", async () => {
    monday.edit(101, { phone: phone("0524444444") });
    await sync();
    expect(lecturer().phone).toBe("+972521111111");
    expect(monday.text(101, "phone")).toBe("972521111111");
  });

  it("an empty app field is filled from Monday", async () => {
    await editApp({ phone: null });
    await sync();
    expect(lecturer().phone).toBe("+972521111111");
  });
});

describe("edits in Monday that the app does not accept", () => {
  it("stage and email are decided in the app: a Monday edit is put back", async () => {
    await inSync();
    monday.edit(101, { lecturer_stage: { label: "לא פעיל" }, email: { email: "other@example.test", text: "other@example.test" } });
    await sync();
    expect(lecturer()).toMatchObject({ lecturer_stage: "active", email: "dana@example.test" });
    expect(monday.text(101, "lecturer_stage")).toBe("מוכן");
    expect(monday.text(101, "email")).toBe("dana@example.test");
  });

  it("an invalid phone never reaches the app, and the valid one is put back", async () => {
    await inSync();
    monday.edit(101, { phone: phone("12") });
    await sync();
    expect(lecturer().phone).toBe("+972521111111");
    expect(monday.text(101, "phone")).toBe("972521111111");
  });

  it("a phone cleared in Monday is not cleared in the app, and comes back", async () => {
    await inSync();
    monday.edit(101, { phone: null });
    await sync();
    expect(lecturer().phone).toBe("+972521111111");
    expect(monday.text(101, "phone")).toBe("972521111111");
  });

  it("the sync status column edited by hand is put back", async () => {
    await inSync();
    monday.edit(101, { sync_status: { label: "לא מקושר" } });
    await sync();
    expect(monday.text(101, "sync_status")).toBe("מסונכרן");
  });
});

describe("clearing a phone in the app", () => {
  it("clears it in Monday too", async () => {
    await inSync();
    await editApp({ phone: null });
    await sync();
    expect(monday.text(101, "phone")).toBe("");
    expect(lecturer().phone ?? null).toBeNull();
  });

  it("does not delete a newer number that someone typed in Monday meanwhile", async () => {
    await inSync();
    await editApp({ phone: null });
    monday.edit(101, { phone: phone("0524444444") });
    const res = await sync();
    expect(monday.text(101, "phone")).toBe("0524444444");
    expect(res.held).toEqual([expect.objectContaining({ reason: "base44_cleared" })]);
  });
});

describe("new, deleted and duplicated items", () => {
  it("a lecturer without an item gets one, linked back, exactly once", async () => {
    fake.insert("Lecturer", { id: "lec_new", full_name: "אבי מזרחי", phone: "+972522222222", lecturer_stage: "onboarding" });
    const res = await sync();
    expect(res.created.results).toEqual([expect.objectContaining({ recordId: "lec_new", status: "created" })]);
    await sync();
    const items = monday.items("lecturers").filter((i) => i.name === "אבי מזרחי");
    expect(items).toHaveLength(1);
    expect(monday.text(items[0].id, "link")).toContain(linkTo("lecturers", "lec_new"));
    expect(monday.text(items[0].id, "lecturer_stage")).toBe("מחכה לקליטת מרצים");
    expect(monday.text(items[0].id, "sync_status")).toBe("מסונכרן");
  });

  it("an item deleted in Monday is not created again, and the lecturer stays", async () => {
    await inSync();
    monday.remove(101);
    const res = await sync();
    expect(monday.items("lecturers")).toEqual([]);
    expect(res.created.excluded).toBe(1);
    expect(lecturer()).toMatchObject({ full_name: "דנה כהן" });
  });

  it("a duplicated item is unlinked, and only the original keeps syncing", async () => {
    await inSync();
    monday.addItem("lecturers", 102, "דנה כהן (copy)", { ...ITEM, phone: phone("0529999999") }, { record: "lec_a" });
    const res = await sync();
    expect(res.copies).toEqual([expect.objectContaining({ itemId: "102", original: "101", status: "unlinked" })]);
    expect(monday.text(102, "link")).toBe("");
    expect(monday.text(102, "sync_status")).toBe("לא מקושר");
    expect(monday.text(101, "link")).toContain("lec_a");
    expect(lecturer()).toMatchObject({ full_name: "דנה כהן", phone: "+972521111111" });
  });

  it("an unlinked Monday item never creates a lecturer", async () => {
    monday.addItem("lecturers", 103, "מישהי חדשה", { email: { email: "new@example.test", text: "new@example.test" } });
    await sync();
    expect(fake.rows("Lecturer")).toHaveLength(1);
    expect(monday.text(103, "sync_status")).toBe("לא מקושר");
  });
});

describe("when something goes wrong", () => {
  it("a partial read of the app stops the sync before any write", async () => {
    await inSync();
    for (let i = 0; i < 500; i++) fake.insert("Lecturer", { id: `lec_${i}`, full_name: `מרצה ${i}`, lecturer_stage: "active" });
    await expect(sync()).rejects.toMatchObject({ status: 409 });
    expect(monday.writes()).toEqual([]);
  });

  it("Monday rejects a write: it is reported, and the next sync completes it", async () => {
    await inSync();
    await editApp({ phone: "+972523333333" });
    monday.fail((q) => q.includes("change_multiple_column_values"), "rate limited");
    const res = await sync();
    expect(res.results).toEqual([expect.objectContaining({ status: "failed", error: "rate limited" })]);
    monday.heal();
    await sync();
    expect(monday.text(101, "phone")).toBe("972523333333");
    expect(lecturer().phone).toBe("+972523333333");
  });

  it("sync memory is unavailable: different values are held, neither side is overwritten", async () => {
    fake.failOn("MondaySyncItem", "filter");
    fake.failOn("MondaySyncState", "filter");
    monday.edit(101, { phone: phone("0524444444") });
    const res = await sync();
    expect(res.held).toEqual([expect.objectContaining({ reason: "memory_unavailable" })]);
    expect(lecturer().phone).toBe("+972521111111");
    expect(monday.text(101, "phone")).toBe("0524444444");
  });

  it("the plan changed since the preview was approved: nothing is written", async () => {
    await inSync();
    await editApp({ phone: "+972523333333" });
    const res = await sync({ sig: "stale" });
    expect(res).toMatchObject({ changed: true, written: 0 });
    expect(monday.writes()).toEqual([]);
  });
});
