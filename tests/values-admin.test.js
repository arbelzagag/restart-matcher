// מסך ״ערכים ונושאים״: הוספה, שינוי שם, הסתרה, שיוך מרצים, איחוד והחזרה.
import { describe, it, expect } from "vitest";
import { createFakeBase44, ADMIN, STAFF } from "./support/fake-base44.js";
import {
  adminLoadValues, adminCreateValue, adminRenameValue, adminHideValue, adminSetValueLecturers, adminMergeValues, adminUndoValueChange, adminValueNames,
} from "@/lib/values-admin-fns";
import { adminLoadLecturerValues, adminSetLecturerValues } from "@/lib/lecturer-values-fns";
import { loadFormValues } from "@/lib/contact-form.server";

const topic = (id, lecturer_id, value_id, is_active = true) => ({ id, lecturer_id, value_id, is_active });
const scenario = (over = {}) => createFakeBase44({
  Value: [
    { id: "v1", value_name: "חוסן", value_type: "value" },
    { id: "v2", value_name: "חוסן אישי", value_type: "value" },
    { id: "v3", value_name: "תקשורת", value_type: "topic" },
  ],
  Lecturer: [
    { id: "a", full_name: "דנה", lecturer_stage: "active" },
    { id: "b", full_name: "אבי", lecturer_stage: "active" },
    { id: "c", full_name: "נועה", lecturer_stage: "inactive" },
  ],
  LecturerTopic: [topic("t1", "a", "v1"), topic("t2", "b", "v2"), topic("t3", "a", "v2"), topic("t4", "c", "v3")],
  Opportunity: ["o1", "o2", "o3"].map((id) => ({ id, opportunity_title: id })),
  OpportunityValue: [
    { id: "x1", opportunity_id: "o1", value_id: "v1" },
    { id: "x2", opportunity_id: "o2", value_id: "v2" },
    { id: "x3", opportunity_id: "o1", value_id: "v2" },
  ],
  ...over,
});
const call = (fake, fn, data) => fn({ data, context: fake.contextFor(ADMIN) });
const find = (state, id) => state.values.find((v) => v.id === id);
const activeOf = (fake, valueId) => fake.rows("LecturerTopic").filter((t) => t.value_id === valueId && t.is_active).map((t) => t.lecturer_id).sort();
const inquiriesOf = (fake, valueId) => fake.rows("OpportunityValue").filter((t) => t.value_id === valueId).map((t) => t.opportunity_id).sort();
const undoLast = async (fake) => {
  const { history } = await call(fake, adminLoadValues);
  return call(fake, adminUndoValueChange, { changeId: history.find((h) => !h.undone).id });
};

describe("values admin", () => {
  it("shows how many lecturers and inquiries use each value", async () => {
    const state = await call(scenario(), adminLoadValues);
    expect(find(state, "v2")).toMatchObject({ lecturerIds: ["b", "a"], activeLecturers: 2, inquiries: 2, hidden: false });
    expect(find(state, "v3")).toMatchObject({ activeLecturers: 0, inquiries: 0 });
    expect(state.lecturers.find((l) => l.id === "a").count).toBe(2);
  });

  it("is for admins only", async () => {
    const context = scenario().contextFor(STAFF);
    await expect(adminLoadValues({ context })).rejects.toThrow("Forbidden");
    await expect(adminCreateValue({ data: { name: "x", type: "value", lecturerIds: [] }, context })).rejects.toThrow("Forbidden");
    await expect(adminUndoValueChange({ data: { changeId: "x" }, context })).rejects.toThrow("Forbidden");
    await expect(adminValueNames({ context })).rejects.toThrow("Forbidden");
  });

  it("a new value with a lecturer appears on the booking form, and undo hides it", async () => {
    const fake = scenario();
    const res = await call(fake, adminCreateValue, { name: "  מנהיגות   צעירה ", type: "value", lecturerIds: ["a"] });
    expect(res.ok).toBe(true);
    expect((await loadFormValues(fake.service)).map((v) => v.name)).toContain("מנהיגות צעירה");
    expect(res.state.history[0]).toMatchObject({ action: "create", undone: false });
    expect((await undoLast(fake)).ok).toBe(true);
    expect(fake.row("Value", res.id).is_hidden).toBe(true);
    expect((await loadFormValues(fake.service)).map((v) => v.name)).not.toContain("מנהיגות צעירה");
  });

  it("refuses a duplicate name, also against a hidden value", async () => {
    const fake = scenario();
    expect((await call(fake, adminCreateValue, { name: "חוסן  אישי", type: "topic", lecturerIds: [] })).errors.name).toContain("כבר קיים");
    await call(fake, adminHideValue, { id: "v1", hidden: true });
    expect((await call(fake, adminRenameValue, { id: "v3", name: "חוסן" })).errors.name).toContain("מוסתר");
    expect(fake.rows("Value")).toHaveLength(3);
  });

  it("renames and restores the old name; refuses when the name changed again", async () => {
    const fake = scenario();
    expect((await call(fake, adminRenameValue, { id: "v1", name: "חוסן נפשי" })).ok).toBe(true);
    const first = (await call(fake, adminLoadValues)).history[0].id;
    expect((await call(fake, adminRenameValue, { id: "v1", name: "חוסן רגשי" })).ok).toBe(true);
    expect((await call(fake, adminUndoValueChange, { changeId: first })).ok).toBe(false);
    expect((await undoLast(fake)).ok).toBe(true);
    expect((await call(fake, adminUndoValueChange, { changeId: first })).ok).toBe(true);
    expect(fake.row("Value", "v1").value_name).toBe("חוסן");
    expect((await call(fake, adminUndoValueChange, { changeId: first })).errors._form).toContain("כבר הוחזר");
  });

  it("a hidden value leaves the pickers but keeps its name and its inquiries", async () => {
    const fake = scenario();
    expect((await call(fake, adminHideValue, { id: "v1", hidden: true })).ok).toBe(true);
    expect((await loadFormValues(fake.service)).map((v) => v.id)).not.toContain("v1");
    // מרצה שכבר בחר אותו רואה אותו ויכול להסיר; מרצה אחר לא מקבל אותו לבחירה.
    expect((await call(fake, adminLoadLecturerValues, { lecturer_id: "a" })).values.map((v) => v.id)).toContain("v1");
    expect((await call(fake, adminLoadLecturerValues, { lecturer_id: "b" })).values.map((v) => v.id)).not.toContain("v1");
    expect(await call(fake, adminValueNames)).toContainEqual({ id: "v1", name: "חוסן" });
    expect(inquiriesOf(fake, "v1")).toEqual(["o1"]);
    expect((await undoLast(fake)).ok).toBe(true);
    expect(fake.row("Value", "v1").is_hidden).toBe(false);
  });

  it("assigns and removes lecturers, and undo touches only what changed", async () => {
    const fake = scenario();
    expect((await call(fake, adminSetValueLecturers, { id: "v2", lecturerIds: ["a", "c"] })).ok).toBe(true);
    expect(activeOf(fake, "v2")).toEqual(["a", "c"]);
    expect((await undoLast(fake)).ok).toBe(true);
    expect(activeOf(fake, "v2")).toEqual(["a", "b"]);
  });

  it("a lecturer with 5 values is not given a sixth, from either screen", async () => {
    const ids = ["p1", "p2", "p3", "p4", "p5"];
    const fake = scenario({
      Value: [...ids, "v1"].map((id) => ({ id, value_name: id, value_type: "value" })),
      LecturerTopic: ids.map((id) => topic(`t_${id}`, "a", id)),
    });
    const res = await call(fake, adminSetValueLecturers, { id: "v1", lecturerIds: ["a", "b"] });
    expect(res.ok).toBe(true);
    expect(res.warning).toContain("דנה");
    expect(activeOf(fake, "v1")).toEqual(["b"]);
    expect(res.state.history[0].summary).toContain("נוספו 1");
    const only = await call(fake, adminSetValueLecturers, { id: "v1", lecturerIds: ["a", "b"] });
    expect(only.ok).toBe(false);
    expect(only.state.history).toHaveLength(1);
    // החלפה של ערך אחד באחר במסך המרצה ממשיכה לעבוד גם כשיש 5.
    expect((await call(fake, adminSetLecturerValues, { lecturer_id: "a", value_ids: ["p1", "p2", "p3", "p4", "v1"] })).ok).toBe(true);
  });

  it("merges duplicates without doubling, and undo puts everything back", async () => {
    const fake = scenario();
    expect((await call(fake, adminMergeValues, { fromId: "v2", intoId: "v1" })).ok).toBe(true);
    expect(activeOf(fake, "v1")).toEqual(["a", "b"]);
    expect(activeOf(fake, "v2")).toEqual([]);
    expect(inquiriesOf(fake, "v1")).toEqual(["o1", "o2"]);
    expect(inquiriesOf(fake, "v2")).toEqual([]);
    expect(fake.row("Value", "v2").is_hidden).toBe(true);
    expect((await undoLast(fake)).ok).toBe(true);
    expect(activeOf(fake, "v1")).toEqual(["a"]);
    expect(activeOf(fake, "v2")).toEqual(["a", "b"]);
    expect(inquiriesOf(fake, "v1")).toEqual(["o1"]);
    expect(inquiriesOf(fake, "v2")).toEqual(["o1", "o2"]);
    expect(fake.row("Value", "v2").is_hidden).toBe(false);
  });

  it("a merge that stopped halfway says so and can be undone", async () => {
    const fake = scenario();
    fake.failOn("OpportunityValue", "update");
    const res = await call(fake, adminMergeValues, { fromId: "v2", intoId: "v1" });
    expect(res.errors._form).toContain("נעצר באמצע");
    fake.failOn("OpportunityValue", "update", null);
    expect((await undoLast(fake)).ok).toBe(true);
    expect(inquiriesOf(fake, "v2")).toEqual(["o1", "o2"]);
    expect(activeOf(fake, "v2")).toEqual(["a", "b"]);
  });

  it("an older change waits for a later merge of the same value", async () => {
    const fake = scenario();
    await call(fake, adminSetValueLecturers, { id: "v2", lecturerIds: ["a"] });
    const older = (await call(fake, adminLoadValues)).history[0].id;
    await call(fake, adminMergeValues, { fromId: "v2", intoId: "v1" });
    expect((await call(fake, adminUndoValueChange, { changeId: older })).errors._form).toContain("קודם צריך להחזיר");
  });

  it("before the new tables are published nothing changes and the message says what to do", async () => {
    const fake = scenario();
    fake.dropFields("Value", ["is_hidden"]);
    const hide = await call(fake, adminHideValue, { id: "v1", hidden: true });
    expect(hide.errors._form).toContain("SettingChange");
    expect(hide.state.history).toEqual([]);
    expect((await call(fake, adminMergeValues, { fromId: "v2", intoId: "v1" })).ok).toBe(false);
    expect(activeOf(fake, "v2")).toEqual(["a", "b"]);
    fake.failOn("SettingChange", "create");
    expect((await call(fake, adminRenameValue, { id: "v1", name: "אחר" })).ok).toBe(false);
    expect((await call(fake, adminCreateValue, { name: "חדש", type: "value", lecturerIds: [] })).ok).toBe(false);
    expect(fake.rows("Value").map((v) => v.value_name)).toEqual(["חוסן", "חוסן אישי", "תקשורת"]);
    fake.failOn("SettingChange", "filter");
    expect((await call(fake, adminLoadValues)).values).toHaveLength(3);
  });
});
