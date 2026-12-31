// סנכרון מאגר המרצים עם Monday — כל הקריאות ל-Monday מדומות, אין יציאה לרשת.
import { describe, it, expect, beforeEach } from "vitest";
import { ADMIN, STAFF, createFakeBase44 } from "./support/fake-base44.js";
import { installFakeMonday, boardItem } from "./support/fake-monday.js";
import { setSecret, clearSecrets } from "./support/base44-runtime.js";
import { syncLecturersWithMonday } from "@/lib/monday-fns";
import { saveRecord } from "@/lib/schema/writer.server";
import { assertBoard } from "@/lib/monday/client.server";
import { LECTURERS_BOARD_ID } from "@/lib/monday/boards";
import { appPhone, columnsFromLecturer, patchFromItem } from "@/lib/monday/lecturer-map";

const sync = (fake, user = ADMIN) => syncLecturersWithMonday({ context: fake.contextFor(user) });

beforeEach(() => {
  clearSecrets();
  setSecret("MondayApi", "test-monday-token");
});

describe("Monday sync (admin button)", () => {
  it("only admins may run the sync, and nothing is sent to Monday otherwise", async () => {
    const monday = installFakeMonday();
    await expect(sync(createFakeBase44(), STAFF)).rejects.toMatchObject({ status: 403 });
    await expect(sync(createFakeBase44(), null)).rejects.toMatchObject({ status: 401 });
    expect(monday.calls).toEqual([]);
  });

  it("pulls new board items into the lecturer pool", async () => {
    const monday = installFakeMonday({
      boards: { [LECTURERS_BOARD_ID]: [boardItem(101, "נועה ברק", { email: "noa@example.test", phone: "972503635666", stage: "מוכן" })] },
    });
    const fake = createFakeBase44();
    const res = await sync(fake);

    expect(res.pulled).toMatchObject({ created: 1, linked: 0, updated: 0, failed: [] });
    expect(res.pushed).toEqual({ created: 0, failed: [] });
    expect(res.boardUrl).toContain(LECTURERS_BOARD_ID);
    expect(fake.rows("Lecturer")).toEqual([
      expect.objectContaining({ full_name: "נועה ברק", email: "noa@example.test", phone: "+972503635666", lecturer_stage: "active", monday_item_id: "101" }),
    ]);
    expect(monday.calls[0].headers.Authorization).toBe("test-monday-token");
  });

  it("links an existing lecturer by email instead of creating a duplicate", async () => {
    installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [boardItem(102, "דנה כהן", { email: "Dana@Example.test" })] } });
    const fake = createFakeBase44({ Lecturer: [{ id: "lec_a", full_name: "דנה כהן", email: "dana@example.test", lecturer_stage: "active" }] });
    const res = await sync(fake);
    expect(res.pulled).toMatchObject({ created: 0, linked: 1 });
    expect(fake.rows("Lecturer")).toHaveLength(1);
    expect(fake.row("Lecturer", "lec_a").monday_item_id).toBe("102");
  });

  it("updates only changed fields, and an empty board cell never erases data", async () => {
    installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [boardItem(103, "דנה כהן-לוי", { email: "", stage: "מחכה לקליטת מרצים" })] } });
    const fake = createFakeBase44({
      Lecturer: [{ id: "lec_a", full_name: "דנה כהן", email: "dana@example.test", lecturer_stage: "active", monday_item_id: "103" }],
    });
    const res = await sync(fake);
    expect(res.pulled).toMatchObject({ updated: 1 });
    expect(fake.row("Lecturer", "lec_a")).toMatchObject({ full_name: "דנה כהן-לוי", email: "dana@example.test", lecturer_stage: "onboarding" });
  });

  it("pushes lecturers that are not on the board yet and stores the new item id", async () => {
    const monday = installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [] } });
    const fake = createFakeBase44({ Lecturer: [{ id: "lec_new", full_name: "אבי מזרחי", phone: "+972521111111", lecturer_stage: "active" }] });
    const res = await sync(fake);
    expect(res.pushed).toEqual({ created: 1, failed: [] });
    const create = monday.calls.find((c) => c.query.includes("create_item"));
    expect(create.variables).toMatchObject({ board: LECTURERS_BOARD_ID, name: "אבי מזרחי" });
    expect(JSON.parse(create.variables.values)).toMatchObject({ phonevwhqmkrh: { phone: "972521111111" }, color_mm1ag645: { label: "מוכן" } });
    expect(fake.row("Lecturer", "lec_new").monday_item_id).toBe("9000");
  });

  it("skips board items without a name", async () => {
    installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [boardItem(104, "  ")] } });
    const res = await sync(createFakeBase44());
    expect(res.pulled).toMatchObject({ skipped: 1, created: 0 });
  });

  it("surfaces Monday API errors", async () => {
    installFakeMonday({ failWith: "Rate limit exceeded" });
    await expect(sync(createFakeBase44())).rejects.toThrow("Rate limit exceeded");
  });

  it("fails clearly when the Monday API key secret is missing", async () => {
    clearSecrets();
    const monday = installFakeMonday();
    await expect(sync(createFakeBase44())).rejects.toThrow("MondayApi");
    expect(monday.calls).toEqual([]);
  });
});

describe("saving a lecturer in the app pushes to Monday", () => {
  it("updates the linked board item when identity fields change", async () => {
    const monday = installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [boardItem(200, "דנה כהן")] } });
    const fake = createFakeBase44({ Lecturer: [{ id: "lec_a", full_name: "דנה כהן", lecturer_stage: "active", monday_item_id: "200" }] });
    const res = await saveRecord({ service: fake.service, entity: "Lecturer", id: "lec_a", data: { email: "dana@example.test" }, actor: { isAdmin: true } });
    expect(res.ok).toBe(true);
    const update = monday.calls.find((c) => c.query.includes("change_multiple_column_values"));
    expect(update.variables).toMatchObject({ board: LECTURERS_BOARD_ID, item: "200" });
  });

  it("does not call Monday when only internal fields change", async () => {
    const monday = installFakeMonday();
    const fake = createFakeBase44({ Lecturer: [{ id: "lec_a", full_name: "דנה כהן", lecturer_stage: "active", monday_item_id: "200" }] });
    const res = await saveRecord({ service: fake.service, entity: "Lecturer", id: "lec_a", data: { bio: "ביוגרפיה" }, actor: { isAdmin: true } });
    expect(res.ok).toBe(true);
    expect(monday.calls).toEqual([]);
  });

  it("keeps the save and returns a warning when Monday fails", async () => {
    installFakeMonday({ failWith: "Monday is down" });
    const fake = createFakeBase44({ Lecturer: [{ id: "lec_a", full_name: "דנה כהן", lecturer_stage: "active", monday_item_id: "200" }] });
    const res = await saveRecord({ service: fake.service, entity: "Lecturer", id: "lec_a", data: { full_name: "דנה כהן-לוי" }, actor: { isAdmin: true } });
    expect(res.ok).toBe(true);
    expect(res.warnings._form).toContain("Monday is down");
    expect(fake.row("Lecturer", "lec_a").full_name).toBe("דנה כהן-לוי");
  });

  it("refuses a monday_item_id typed in by hand", async () => {
    installFakeMonday();
    const fake = createFakeBase44();
    const res = await saveRecord({ service: fake.service, entity: "Lecturer", data: { full_name: "חדש", monday_item_id: "123" }, actor: { isAdmin: true } });
    expect(res.ok).toBe(false);
    expect(res.errors.monday_item_id).toBeTruthy();
  });
});

describe("Monday mapping and board allow-list", () => {
  it("rejects any board that is not on the allow-list", () => {
    expect(() => assertBoard("999")).toThrow("בורד Monday אינו מורשה");
    expect(assertBoard(LECTURERS_BOARD_ID)).toBe(LECTURERS_BOARD_ID);
  });

  it("normalizes board phone formats to E.164", () => {
    expect(appPhone("527310000")).toBe("+972527310000");
    expect(appPhone("972503635666")).toBe("+972503635666");
    expect(appPhone("+972503635666")).toBe("+972503635666");
    expect(appPhone("abc")).toBeNull();
  });

  it("never sends bank or internal fields to Monday", () => {
    const values = columnsFromLecturer({ full_name: "דנה", bank_account_number: "123456", internal_notes: "סודי", lecturer_stage: "active" });
    expect(JSON.stringify(values)).not.toContain("123456");
    expect(JSON.stringify(values)).not.toContain("סודי");
  });

  it("skips an invalid email cell without blocking the rest", () => {
    expect(patchFromItem(boardItem(1, "דנה", { email: "a@x.com, b@y.com" }))).toEqual({ full_name: "דנה" });
  });
});
