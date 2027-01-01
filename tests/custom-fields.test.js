// שדות שאדמין מוסיף ישירות בכרטיס המרצה.
import { describe, it, expect } from "vitest";
import { createFakeBase44, ADMIN, STAFF } from "./support/fake-base44.js";
import { adminLoadLecturerFields, adminCreateLecturerField, adminUpdateLecturerField, adminSaveLecturerFieldValue, getMySharedFields, saveMySharedField } from "@/lib/custom-fields-fns";
import { adminLoadLecturerChange, adminChangedLecturers } from "@/lib/lecturer-change-fns";
import { displayValue } from "@/lib/custom-fields";
import { deleteRecord } from "@/lib/schema/writer.server";

const setup = () => createFakeBase44({ Lecturer: [{ id: "a", full_name: "דנה" }, { id: "b", full_name: "אבי" }] });
const call = (fake, fn, data) => fn({ data, context: fake.contextFor(ADMIN) });
const add = async (fake, over = {}) => (await call(fake, adminCreateLecturerField, { recordId: "a", forAll: true, section: "personal", label: "מגיע עם רכב", type: "boolean", ...over })).field;
const put = (fake, field, value, recordId = "a") => call(fake, adminSaveLecturerFieldValue, { fieldId: field.id, recordId, value });
const load = (fake, lecturerId) => call(fake, adminLoadLecturerFields, { lecturerId });

describe("custom lecturer fields", () => {
  it("a new field appears for every lecturer, each with its own value", async () => {
    const fake = setup();
    const f = await add(fake);
    expect((await put(fake, f, "true")).ok).toBe(true);
    expect(await load(fake, "a")).toMatchObject({ fields: [{ label: "מגיע עם רכב", section: "personal", type: "boolean" }], values: { [f.id]: "true" } });
    expect(await load(fake, "b")).toMatchObject({ fields: [{ id: f.id }], values: {} });
    expect(displayValue(f, "true")).toBe("כן");
    expect(fake.rows("SettingChange")[0].summary).toContain("מגיע עם רכב");
  });

  it("updates and clears the same value without duplicates", async () => {
    const fake = setup();
    const f = await add(fake, { label: "עיר", type: "text" });
    await put(fake, f, "חיפה"); await put(fake, f, " עכו "); 
    expect((await load(fake, "a")).values[f.id]).toBe("עכו");
    await put(fake, f, "");
    expect((await load(fake, "a")).values[f.id]).toBe("");
    expect(fake.rows("CustomFieldValue")).toHaveLength(1);
  });

  it("checks the value by the type of the field", async () => {
    const fake = setup();
    const n = await add(fake, { label: "גיל", type: "number" });
    const d = await add(fake, { label: "תאריך הכשרה", type: "date" });
    const c = await add(fake, { label: "מידה", type: "choice", options: ["קטן", " גדול ", "גדול"] });
    expect(c.options).toEqual(["קטן", "גדול"]);
    expect((await put(fake, n, "abc")).ok).toBe(false);
    expect((await put(fake, n, "3.5")).ok).toBe(true);
    expect((await put(fake, d, "2026-02-31")).ok).toBe(false);
    expect((await put(fake, d, "2026-02-28")).ok).toBe(true);
    expect((await put(fake, c, "ענק")).ok).toBe(false);
    expect((await put(fake, c, "קטן")).ok).toBe(true);
    // אפשרות שהוסרה נשארת אצל מי שכבר נבחרה אצלו, ולא ניתנת לבחירה אצל אחרים.
    await call(fake, adminUpdateLecturerField, { id: c.id, options: ["גדול", "בינוני"] });
    expect((await put(fake, c, "קטן")).ok).toBe(true);
    expect((await put(fake, c, "קטן", "b")).ok).toBe(false);
  });

  it("refuses an empty or duplicate name and a list with one option", async () => {
    const fake = setup();
    const f = await add(fake);
    const make = (over) => call(fake, adminCreateLecturerField, { recordId: "a", forAll: true, section: "professional", label: "אחר", type: "text", ...over });
    expect((await make({ label: "  " })).errors.label).toBeTruthy();
    expect((await make({ label: "מגיע  עם רכב" })).errors.label).toContain("כבר קיים");
    expect((await make({ type: "choice", options: ["אחת"] })).errors.options).toBeTruthy();
    await call(fake, adminUpdateLecturerField, { id: f.id, hidden: true });
    expect((await make({ label: "מגיע עם רכב" })).errors.label).toContain("מוסתר");
    expect(fake.rows("CustomField")).toHaveLength(1);
  });

  it("rename, hide and restore keep what was filled", async () => {
    const fake = setup();
    const f = await add(fake);
    await put(fake, f, "false");
    expect((await call(fake, adminUpdateLecturerField, { id: f.id, label: "יש רכב" })).field.label).toBe("יש רכב");
    expect((await call(fake, adminUpdateLecturerField, { id: f.id, hidden: true })).field.hidden).toBe(true);
    expect((await put(fake, f, "true")).ok).toBe(false);
    await call(fake, adminUpdateLecturerField, { id: f.id, hidden: false });
    expect(await load(fake, "a")).toMatchObject({ fields: [{ label: "יש רכב", hidden: false }], values: { [f.id]: "false" } });
  });

  it("is for admins only, and has no payment section", async () => {
    const fake = setup();
    const f = await add(fake);
    const context = fake.contextFor(STAFF);
    await expect(adminLoadLecturerFields({ data: { lecturerId: "a" }, context })).rejects.toThrow("Forbidden");
    await expect(adminSaveLecturerFieldValue({ data: { fieldId: f.id, recordId: "a", value: "true" }, context })).rejects.toThrow("Forbidden");
    await expect(call(fake, adminCreateLecturerField, { recordId: "a", forAll: true, section: "payment", label: "x", type: "text" })).rejects.toThrow();
  });

  it("before the tables exist the profile loads, and adding explains what is missing", async () => {
    const fake = setup();
    fake.failOn("CustomFieldValue", "filter");
    expect(await load(fake, "a")).toEqual({ fields: [], values: {} });
    const res = await call(fake, adminCreateLecturerField, { recordId: "a", forAll: false, section: "personal", label: "x", type: "text" });
    expect(res.errors._form).toContain("CustomFieldValue");
    expect(fake.rows("CustomField")).toEqual([]);
  });

  it("deleting a lecturer deletes the values, and only that lecturer's", async () => {
    const fake = setup();
    const f = await add(fake);
    await put(fake, f, "true"); await put(fake, f, "true", "b");
    expect((await deleteRecord({ service: fake.service, entity: "Lecturer", id: "a" })).ok).toBe(true);
    expect(fake.rows("CustomFieldValue").map((r) => r.record_id)).toEqual(["b"]);
  });

  it("a field for one lecturer stays on that profile, and can be opened to everyone later", async () => {
    const fake = setup();
    const f = await add(fake, { forAll: false });
    await put(fake, f, "true");
    expect((await load(fake, "a")).fields).toMatchObject([{ id: f.id, recordId: "a" }]);
    expect((await load(fake, "b")).fields).toEqual([]);
    expect((await put(fake, f, "true", "b")).ok).toBe(false);
    expect((await call(fake, adminUpdateLecturerField, { id: f.id, forAll: true })).field.recordId).toBe("");
    expect((await load(fake, "b")).fields).toMatchObject([{ id: f.id }]);
    expect((await load(fake, "a")).values[f.id]).toBe("true");
  });

  it("opening to everyone joins the same field of other lecturers and keeps what they had", async () => {
    const fake = setup();
    const a = await add(fake, { forAll: false, type: "choice", options: ["קטן", "גדול"] });
    const b = await add(fake, { forAll: false, recordId: "b", type: "choice", options: ["גדול", "ענק"] });
    await put(fake, a, "קטן"); await put(fake, b, "ענק", "b");
    const { field } = await call(fake, adminUpdateLecturerField, { id: a.id, forAll: true });
    expect(field.options).toEqual(["קטן", "גדול", "ענק"]);
    expect(await load(fake, "b")).toMatchObject({ fields: [{ id: a.id }], values: { [a.id]: "ענק" } });
    expect((await load(fake, "b")).fields).toHaveLength(1);
    expect((await load(fake, "a")).values[a.id]).toBe("קטן");
  });

  it("creating for everyone joins too, but refuses when the type is different", async () => {
    const fake = setup();
    const b = await add(fake, { forAll: false, recordId: "b" });
    await put(fake, b, "true", "b");
    const text = await call(fake, adminCreateLecturerField, { recordId: "a", forAll: true, section: "personal", label: "מגיע עם רכב", type: "text" });
    expect(text.errors.label).toContain("מסוג אחר");
    const f = await add(fake);
    expect(await load(fake, "b")).toMatchObject({ fields: [{ id: f.id }], values: { [f.id]: "true" } });
    // ומכאן אי אפשר ליצור שדה אישי באותו שם.
    expect((await call(fake, adminCreateLecturerField, { recordId: "b", forAll: false, section: "personal", label: "מגיע עם רכב", type: "text" })).ok).toBe(false);
  });

  it("never turns a one-lecturer field into everyone's when the column is missing", async () => {
    const fake = setup();
    fake.dropFields("CustomField", ["record_id"]);
    const res = await call(fake, adminCreateLecturerField, { recordId: "a", forAll: false, section: "personal", label: "x", type: "text" });
    expect(res.ok).toBe(false);
    expect(fake.rows("CustomField")).toEqual([]);
  });

  it("a stop in the middle of opening keeps everything and can be repeated", async () => {
    const fake = setup();
    const a = await add(fake, { forAll: false });
    const b = await add(fake, { forAll: false, recordId: "b" });
    await put(fake, b, "false", "b");
    fake.failOn("CustomFieldValue", "update");
    await expect(call(fake, adminUpdateLecturerField, { id: a.id, forAll: true })).rejects.toThrow();
    expect((await load(fake, "b")).values[b.id]).toBe("false");
    fake.failOn("CustomFieldValue", "update", null);
    expect((await call(fake, adminUpdateLecturerField, { id: a.id, forAll: true })).ok).toBe(true);
    expect((await load(fake, "b")).values[a.id]).toBe("false");
  });

  // מה שהמרצה עצמו רואה בפרופיל שלו.
  const DANA = { id: "user_dana", role: "user", email: "dana@example.test" };
  const mine = (fake, user = DANA) => getMySharedFields({ context: fake.contextFor(user) });
  const linked = () => createFakeBase44({ Lecturer: [{ id: "a", full_name: "דנה", user_id: "user_dana" }, { id: "b", full_name: "אבי", user_id: "user_avi" }] });

  it("a lecturer sees only shared fields, and only their own value", async () => {
    const fake = linked();
    const open = await add(fake, { shared: true });
    const secret = await add(fake, { label: "הערה פנימית", type: "text" });
    const avi = await add(fake, { label: "רק לאבי", type: "text", recordId: "b", forAll: false, shared: true });
    await put(fake, open, "true"); await put(fake, open, "false", "b"); await put(fake, secret, "סוד"); await put(fake, avi, "x", "b");
    expect(await mine(fake)).toEqual([{ id: open.id, section: "personal", label: "מגיע עם רכב", type: "boolean", options: [], value: "true" }]);
    expect(await mine(fake, STAFF)).toEqual([]);
    expect(await mine(fake, ADMIN)).toEqual([]);
    await call(fake, adminUpdateLecturerField, { id: open.id, shared: false });
    expect(await mine(fake)).toEqual([]);
    await call(fake, adminUpdateLecturerField, { id: secret.id, shared: true });
    expect(await mine(fake)).toMatchObject([{ value: "סוד" }]);
    await call(fake, adminUpdateLecturerField, { id: secret.id, hidden: true });
    expect(await mine(fake)).toEqual([]);
  });

  it("fields are admin-only unless chosen, and renaming keeps the choice", async () => {
    const fake = linked();
    expect((await add(fake)).shared).toBe(false);
    const f = await add(fake, { label: "עיר", type: "text", shared: true });
    expect((await call(fake, adminUpdateLecturerField, { id: f.id, label: "יישוב" })).field.shared).toBe(true);
  });

  it("joining an admin-only field of another lecturer does not reveal it", async () => {
    const fake = linked();
    const a = await add(fake, { forAll: false });
    await put(fake, a, "true");
    const res = await call(fake, adminCreateLecturerField, { recordId: "b", forAll: true, shared: true, section: "personal", label: "מגיע עם רכב", type: "boolean" });
    expect(res.field.shared).toBe(false);
    expect(res.warning).toContain("רק אדמין רואה");
    expect(await mine(fake)).toEqual([]);
  });

  it("before the new column exists the field stays admin-only and says so", async () => {
    const fake = linked();
    fake.dropFields("CustomField", ["lecturer_access"]);
    const res = await call(fake, adminCreateLecturerField, { recordId: "a", forAll: true, shared: true, section: "personal", label: "עיר", type: "text" });
    expect(res).toMatchObject({ ok: true, field: { shared: false } });
    expect(res.warning).toContain("lecturer_access");
    expect((await call(fake, adminUpdateLecturerField, { id: res.field.id, shared: true })).warning).toContain("lecturer_access");
    expect((await call(fake, adminUpdateLecturerField, { id: res.field.id, label: "יישוב" })).warning).toBeUndefined();
    expect(await mine(fake)).toEqual([]);
  });

  it("what the lecturer fills shows on the admin card and the other way round", async () => {
    const fake = linked();
    const f = await add(fake, { label: "עיר", type: "text", shared: true });
    const fill = (value, fieldId = f.id, user = DANA) => saveMySharedField({ data: { fieldId, value }, context: fake.contextFor(user) });
    expect((await fill("חיפה")).ok).toBe(true);
    expect((await load(fake, "a")).values[f.id]).toBe("חיפה");
    expect((await load(fake, "b")).values).toEqual({});
    await put(fake, f, "עכו");
    expect((await mine(fake))[0].value).toBe("עכו");
    expect(fake.rows("CustomFieldValue")).toHaveLength(1);
  });

  it("a lecturer cannot fill an admin-only, hidden or another lecturer's field", async () => {
    const fake = linked();
    const fill = (f, user = DANA) => saveMySharedField({ data: { fieldId: f.id, value: "x" }, context: fake.contextFor(user) });
    const secret = await add(fake, { label: "פנימי", type: "text" });
    const avi = await add(fake, { label: "רק לאבי", type: "text", recordId: "b", forAll: false, shared: true });
    const open = await add(fake, { label: "עיר", type: "text", shared: true });
    expect((await fill(secret)).ok).toBe(false);
    expect((await fill(avi)).ok).toBe(false);
    expect((await fill(open, STAFF)).ok).toBe(false);
    await call(fake, adminUpdateLecturerField, { id: open.id, hidden: true });
    expect((await fill(open)).ok).toBe(false);
    expect(fake.rows("CustomFieldValue")).toEqual([]);
  });

  it("tells the team what the lecturer changed", async () => {
    const fake = linked();
    const f = await add(fake, { shared: true });
    await put(fake, f, "false");
    expect(await call(fake, adminChangedLecturers)).toEqual([]);
    await saveMySharedField({ data: { fieldId: f.id, value: "true" }, context: fake.contextFor(DANA) });
    expect(await call(fake, adminChangedLecturers)).toEqual(["a"]);
    expect((await call(fake, adminLoadLecturerChange, { lecturer_id: "a" })).items).toEqual([{ field: `custom:${f.id}`, label: "מגיע עם רכב", from: "לא", to: "כן" }]);
  });
});
