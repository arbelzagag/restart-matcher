// פרטי הבנק של מרצה בסנכרון של רפאל: רק המערכת קובעת אותם, והתוכן לא מופיע בשום מקום חוץ מהעמודה עצמה.
// הבדיקות רק מתעדות את מה שכבר בנוי. כל הפרטים כאן מומצאים.
import { beforeEach, describe, expect, it } from "vitest";
import { createFakeBase44 } from "./support/fake-base44.js";
import { boardIdOf, colOf, installMondayBoards } from "./support/fake-monday-boards.js";
import { clearSecrets, setSecret } from "./support/base44-runtime.js";
import { bankText } from "@/lib/monday/sync/bank-text";
import { syncBoard } from "@/lib/monday/sync/run.server";
import { buildShadowReport } from "@/lib/monday/shadow/reports.server";
import { MONDAY_WEBHOOK } from "@/lib/monday/webhook/config";
import { mondayWebhook } from "@/lib/monday/webhook/route.server";

const BANK = { account_holder: "ישראלה בדיקה", bank_name: "בנק לדוגמה", bank_branch: "999", bank_branch_name: "סניף מומצא", bank_account_number: "000111222" };
const LINE = "בעל החשבון: ישראלה בדיקה | בנק: בנק לדוגמה | סניף: 999 (סניף מומצא) | חשבון: 000111222";
let monday;
let fake;
const sync = () => syncBoard(fake.service, "lecturers");
const setBank = (data) => fake.service.entities.Lecturer.update("lec_a", data);
const secretParts = ["000111222", "ישראלה בדיקה", "סניף מומצא"];
const expectNoBank = (value) => { for (const s of secretParts) expect(JSON.stringify(value)).not.toContain(s); };

beforeEach(() => {
  clearSecrets();
  setSecret("MondayApi", "test-monday-token");
  monday = installMondayBoards();
  fake = createFakeBase44({ Lecturer: [{ id: "lec_a", full_name: "דנה כהן", lecturer_stage: "active", ...BANK }] });
  monday.addItem("lecturers", 101, "דנה כהן", { lecturer_stage: { label: "מוכן" } }, { record: "lec_a" });
});

describe("the line written to Monday", () => {
  it("all details in one line, skipping what is missing", () => {
    expect(bankText(BANK)).toBe(LINE);
    expect(bankText({ bank_name: " בנק   לדוגמה ", bank_account_number: "000111222" })).toBe("בנק: בנק לדוגמה | חשבון: 000111222");
    expect(bankText({})).toBeNull();
  });
});

describe("the app always decides", () => {
  it("details from the app are written to the right lecturer's item only", async () => {
    fake.insert("Lecturer", { id: "lec_b", full_name: "אבי מזרחי", lecturer_stage: "active" });
    monday.addItem("lecturers", 102, "אבי מזרחי", { lecturer_stage: { label: "מוכן" } }, { record: "lec_b" });
    await sync();
    expect(monday.text(101, "bank_details")).toBe(LINE);
    expect(monday.text(102, "bank_details")).toBe("");
  });

  it("an edit in Monday is overwritten and never enters the app", async () => {
    await sync();
    monday.edit(101, { bank_details: "חשבון: 666" });
    await sync();
    expect(monday.text(101, "bank_details")).toBe(LINE);
    expect(fake.row("Lecturer", "lec_a")).toMatchObject(BANK);
  });

  it("details removed in the app are removed in Monday", async () => {
    await sync();
    await setBank(Object.fromEntries(Object.keys(BANK).map((k) => [k, null])));
    await sync();
    expect(monday.text(101, "bank_details")).toBe("");
  });

  it("an unchanged line is not written again", async () => {
    await sync();
    monday.calls.length = 0;
    await sync();
    expect(monday.writes()).toEqual([]);
  });
});

describe("the content does not leak", () => {
  it("not in the sync result, the sync memory or the comparison report", async () => {
    expectNoBank(await sync());
    expectNoBank(fake.rows("MondaySyncItem"));
    await setBank({ bank_account_number: "333444555" });
    const { report } = await buildShadowReport(fake.service, "lecturers");
    expectNoBank(report);
    expect(JSON.stringify(report)).not.toContain("333444555");
  });

  it("not in the notification log: neither on a change nor on a new item", async () => {
    const key = "k".repeat(43);
    setSecret(MONDAY_WEBHOOK.keysSecret, key);
    const base = { boardId: Number(boardIdOf("lecturers")), pulseId: 101, userId: 1 };
    const send = (event) => mondayWebhook(new Request(`https://app.example.test/x?key=${key}`, { method: "POST", body: JSON.stringify({ event }) }), fake.contextFor(null));
    const col = colOf("lecturers", "bank_details");
    await send({ ...base, type: "update_column_value", columnId: col, value: { value: LINE }, previousValue: { value: LINE } });
    await send({ ...base, type: "create_pulse", columnValues: { [col]: { value: LINE } } });
    expect(fake.rows("MondayWebhookEvent")).toHaveLength(2);
    expectNoBank(fake.rows("MondayWebhookEvent"));
  });
});
