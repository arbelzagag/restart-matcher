// סנכרון הפניות עם בורד «מכירת הרצאות» — כל הקריאות ל-Monday מדומות, אין יציאה לרשת.
import { describe, it, expect, beforeEach } from "vitest";
import { ADMIN, STAFF } from "./support/fake-base44.js";
import { inquiryScenario } from "./support/scenario.js";
import { installFakeMonday } from "./support/fake-monday.js";
import { setSecret, clearSecrets } from "./support/base44-runtime.js";
import { syncInquiriesWithMonday, SALES_WEBHOOK_EVENTS } from "@/lib/monday-fns";
import { saveRecord } from "@/lib/schema/writer.server";
import { SALES_BOARD_ID } from "@/lib/monday/boards";
import { clearSalesMetaCache, handleSalesEvent } from "@/lib/monday/sales-sync.server";
import { stagePatchFor, stageLabelOf, localToIso, isoToLocal, STAGE } from "@/lib/monday/sales-map";
import { handleMondayWebhook } from "@/routes/api/monday-webhook";
import { webhookKey } from "@/lib/monday/client.server";

// מבנה הבורד כפי שהוא במאנדי (העמודות לפי הייצוא ששלחה ארבל).
const COLUMNS = [
  ["status", "סטטוס ליד", "status"], ["followup", "תאריך לפולואפ", "date"], ["notes", "הערות", "long_text"],
  ["purpose", "מטרת האירוע", "text"], ["audience", "קהל", "text"], ["attendees", "כמות משתתפים", "status"],
  ["req_date", "תאריך מבוקש להרצאה", "date"], ["values", "ערכים", "dropdown"], ["lecturers", "רשימת מרצים - הרצאות", "board_relation"],
  ["price", "מחיר פוטנציאלי", "numbers"], ["location", "מיקום", "location"], ["contact", "שם איש קשר", "text"],
  ["phone", "טלפון", "phone"], ["email", "מייל", "email"], ["source", "מקור הליד", "status"], ["lead_date", "תאריך כניסת הליד", "date"],
  ["close_date", "תאריך סגירה", "date"], ["loss", "סיבת הדחייה", "status"], ["customer_kind", "סוג לקוח", "status"],
].map(([id, title, type]) => ({ id, title, type }));
const GROUPS = [
  ["g_review", "בירור והתאמה"], ["g_decision", "החלטת לקוח"], ["g_closing", "תיאומים וסגירה"], ["g_won", "נסגר ניצחון"],
  ["g_lost", "נסגר הפסד"], ["g_future", "קשרים והזדמנויות בעתיד"], ["g_pause", "לידים בהשהייה"],
].map(([id, title]) => ({ id, title }));
const META = { [SALES_BOARD_ID]: { columns: COLUMNS, groups: GROUPS } };
const group = (id) => GROUPS.find((g) => g.id === id);

// פריט בבורד: cells = { columnId: text } או { columnId: { text, value } }.
const item = (id, name, groupId, cells = {}) => ({
  id: String(id),
  name,
  group: group(groupId),
  column_values: Object.entries(cells).map(([cid, v]) => (typeof v === "object" ? { id: cid, ...v } : { id: cid, text: v, value: null })),
});
const dateCell = (date, time) => ({ text: date, value: JSON.stringify({ date, time: time || null }) });

const monday = (items = [], extra = {}) => installFakeMonday({ boards: { [SALES_BOARD_ID]: items }, meta: META, ...extra });
const sync = (fake, data = {}, user = ADMIN) => syncInquiriesWithMonday({ data, context: fake.contextFor(user) });
const saveOpp = (fake, data, actor = { userId: "user_admin", isAdmin: true }) =>
  saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data, actor });

beforeEach(() => {
  clearSecrets();
  clearSalesMetaCache();
  setSecret("MondayApi", "test-monday-token");
});

describe("stage mapping (Base44 ↔ Monday groups)", () => {
  it("maps every sales status to one Monday stage, and any cancellation to «נסגר הפסד»", () => {
    expect(stageLabelOf({ sales_status: "new" })).toBe(STAGE.review);
    expect(stageLabelOf({ sales_status: "in_review" })).toBe(STAGE.review);
    expect(stageLabelOf({ sales_status: "proposal" })).toBe(STAGE.decision);
    expect(stageLabelOf({ sales_status: "closing" })).toBe(STAGE.closing);
    expect(stageLabelOf({ sales_status: "approved", operational_status: "assigned" })).toBe(STAGE.won);
    expect(stageLabelOf({ sales_status: "approved", operational_status: "cancelled" })).toBe(STAGE.lost);
    expect(stageLabelOf({ sales_status: "did_not_happen" })).toBe(STAGE.lost);
    expect(stageLabelOf({ sales_status: "future_opportunity" })).toBe(STAGE.future);
  });

  it("turns a Monday stage into the same change the admin would make", () => {
    const open = { sales_status: "in_review", operational_status: "not_started" };
    expect(stagePatchFor(open, "החלטת לקוח")).toEqual({ patch: { sales_status: "proposal" } });
    expect(stagePatchFor(open, "נסגר ניצחון")).toEqual({ patch: { sales_status: "approved" } });
    expect(stagePatchFor(open, "נסגר הפסד")).toEqual({ patch: { sales_status: "did_not_happen", operational_status: "not_started" } });
    expect(stagePatchFor(open, "קשרים והזדמנויות בעתיד")).toEqual({ patch: { sales_status: "future_opportunity" } });
    expect(stagePatchFor(open, "בירור והתאמה")).toBeNull();
    expect(stagePatchFor(open, "לידים בהשהייה")).toBeNull();
    // ביטול אחרי אישור — ההרצאה מבוטלת (כמו «ביטול הפנייה» באדמין).
    expect(stagePatchFor({ sales_status: "approved", operational_status: "assigned" }, "נסגר הפסד")).toEqual({ patch: { operational_status: "cancelled" } });
  });

  it("refuses moves the system does not allow", () => {
    const assigned = { sales_status: "approved", operational_status: "assigned" };
    expect(stagePatchFor(assigned, "תיאומים וסגירה").error).toMatch(/כבר אושרה/);
    expect(stagePatchFor({ sales_status: "approved", operational_status: "completed" }, "נסגר הפסד").error).toMatch(/התקיימה/);
    expect(stagePatchFor({ sales_status: "did_not_happen", operational_status: "not_started" }, "נסגר ניצחון").error).toMatch(/בוטלה/);
  });

  it("reopens a cancelled (not yet approved) inquiry and clears the loss reason", () => {
    expect(stagePatchFor({ sales_status: "did_not_happen", operational_status: "not_started", loss_reason: "budget" }, "תיאומים וסגירה"))
      .toEqual({ patch: { sales_status: "closing", loss_reason: null } });
  });

  it("converts Israel local time to Monday's UTC and back (summer and winter)", () => {
    expect(localToIso("2027-01-10", "10:00")).toBe("2027-01-10T08:00:00.000Z");
    expect(localToIso("2027-07-10", "10:00")).toBe("2027-07-10T07:00:00.000Z");
    expect(isoToLocal("2027-07-10T07:00:00.000Z")).toEqual({ date: "2027-07-10", time: "10:00" });
  });
});

describe("Base44 → Monday (every save of an inquiry)", () => {
  it("creates a board item in the right group and stores its id", async () => {
    const m = monday();
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review", lead_source: "restart_website" } });
    const res = await saveOpp(fake, { sales_status: "proposal" });
    expect(res.ok).toBe(true);
    expect(res.warnings).toBeUndefined();
    const create = m.calls.find((c) => c.query.includes("create_item"));
    expect(create.variables).toMatchObject({ board: SALES_BOARD_ID, name: "חברת בדיקה", group: "g_decision" });
    const values = JSON.parse(create.variables.values);
    expect(values).toMatchObject({
      status: { label: "החלטת לקוח" },
      price: "3000",
      attendees: { label: "50-99" },
      req_date: { date: "2027-03-10", time: "08:00:00" },
      contact: "רונית ישראלי",
      phone: { phone: "972501234567", countryShortName: "IL" },
      email: { email: "ronit@example.test", text: "ronit@example.test" },
      source: { label: "אתר ריסטארט" },
    });
    // עמודה שנשארת במאנדי בלבד — לא נכתבת.
    expect(values.customer_kind).toBeUndefined();
    // מיקום בלי קואורדינטות לא נכתב לעמודת מיקום (מאנדי דורש קואורדינטות).
    expect(values.location).toBeUndefined();
    expect(fake.row("Opportunity", "opp_1").monday_item_id).toBe("9000");
  });

  it("updates the linked item and moves it to the new group when the stage changes", async () => {
    const m = monday([item(501, "חברת בדיקה", "g_review")]);
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review", monday_item_id: "501" } });
    await saveOpp(fake, { sales_status: "closing" });
    const update = m.calls.find((c) => c.query.includes("change_multiple_column_values"));
    expect(update.variables.item).toBe("501");
    expect(JSON.parse(update.variables.values).status).toEqual({ label: "תיאומים וסגירה" });
    expect(m.state[SALES_BOARD_ID][0].group.id).toBe("g_closing");
  });

  it("marks a cancelled inquiry as lost, with the reason", async () => {
    const m = monday([item(501, "חברת בדיקה", "g_review")]);
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review", monday_item_id: "501" } });
    await saveOpp(fake, { sales_status: "did_not_happen", loss_reason: "budget" });
    expect(m.state[SALES_BOARD_ID][0].written).toMatchObject({ status: { label: "נסגר הפסד" }, loss: { label: "תקציב" } });
    expect(m.state[SALES_BOARD_ID][0].group.id).toBe("g_lost");
  });

  it("does not call Monday when only fields that stay in the system change", async () => {
    const m = monday([item(501, "חברת בדיקה", "g_review")]);
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review", monday_item_id: "501" } });
    await saveOpp(fake, { client_notes: "הערה פנימית ללקוח" });
    expect(m.calls).toEqual([]);
  });

  it("keeps the save and returns a warning when Monday fails", async () => {
    monday([], { failWith: "Rate limit exceeded" });
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review" } });
    const res = await saveOpp(fake, { sales_status: "proposal" });
    expect(res.ok).toBe(true);
    expect(res.warnings._form).toContain("Rate limit exceeded");
    expect(fake.row("Opportunity", "opp_1").sales_status).toBe("proposal");
  });

  it("does nothing without a Monday key (development)", async () => {
    clearSecrets();
    const m = monday();
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review" } });
    const res = await saveOpp(fake, { sales_status: "proposal" });
    expect(res).toMatchObject({ ok: true });
    expect(m.calls).toEqual([]);
  });
});

describe("Monday → Base44 (webhook events)", () => {
  it("a stage move in Monday moves the inquiry, and is logged as coming from Monday", async () => {
    monday([item(501, "חברת בדיקה", "g_closing", { status: "בירור והתאמה" })]);
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review", monday_item_id: "501" } });
    const res = await handleSalesEvent(fake.service, { type: "move_pulse_into_group", boardId: Number(SALES_BOARD_ID), pulseId: 501 });
    expect(res.status).toBe("updated");
    expect(fake.row("Opportunity", "opp_1").sales_status).toBe("closing");
    const log = fake.rows("ActivityLog").find((r) => r.opportunity_id === "opp_1");
    expect(log.actor_kind).toBe("monday");
  });

  it("a status change in Monday updates the inquiry; empty cells never erase data", async () => {
    monday([item(501, "חברת בדיקה", "g_review", {
      status: "החלטת לקוח", price: "4500", notes: "", purpose: "יום גיבוש", req_date: dateCell("2027-03-11", "07:30:00"),
    })]);
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review", monday_item_id: "501", internal_notes: "סיכום שיחה" } });
    await handleSalesEvent(fake.service, { type: "update_column_value", boardId: SALES_BOARD_ID, pulseId: "501" });
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({
      sales_status: "proposal", quoted_amount: 4500, event_purpose: "יום גיבוש", internal_notes: "סיכום שיחה",
      requested_date: "2027-03-11", requested_time: "09:30",
    });
  });

  it("a forbidden move is not applied: the item goes back and gets a note explaining why", async () => {
    const m = monday([item(501, "חברת בדיקה", "g_closing", { status: "תיאומים וסגירה" })]);
    const fake = inquiryScenario({ opportunity: { sales_status: "approved", approved_at: "2026-11-01T07:00:00.000Z", operational_status: "assigned", assigned_lecturer_id: "lec_a", confirmed_datetime: "2027-03-10T08:00:00.000Z", monday_item_id: "501" } });
    const res = await handleSalesEvent(fake.service, { type: "update_column_value", boardId: SALES_BOARD_ID, pulseId: "501" });
    expect(res.status).toBe("rejected");
    expect(fake.row("Opportunity", "opp_1").sales_status).toBe("approved");
    expect(m.state[SALES_BOARD_ID][0].group.id).toBe("g_won");
    expect(m.updates[0].body).toContain("כבר אושרה");
  });

  it("«נסגר הפסד» in Monday cancels the inquiry with the reason from «סיבת הדחייה»", async () => {
    monday([item(501, "חברת בדיקה", "g_lost", { status: "נסגר הפסד", loss: "הפסיקו לענות" })]);
    const fake = inquiryScenario({ opportunity: { sales_status: "closing", monday_item_id: "501" } });
    await handleSalesEvent(fake.service, { type: "update_column_value", boardId: SALES_BOARD_ID, pulseId: "501" });
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ sales_status: "did_not_happen", loss_reason: "stopped_responding" });
  });

  it("a new item in Monday opens a new inquiry, linked to an existing client with the same name", async () => {
    monday([item(777, "חברת בדיקה", "g_decision", {
      status: "החלטת לקוח", contact: "יעל לוי", phone: "972521234567", email: "yael@example.test", price: "2000",
    })]);
    const fake = inquiryScenario({ opportunity: { monday_item_id: "500" } });
    const res = await handleSalesEvent(fake.service, { type: "create_pulse", boardId: SALES_BOARD_ID, pulseId: 777 });
    expect(res).toEqual({ status: "created" });
    const created = fake.rows("Opportunity").find((o) => o.monday_item_id === "777");
    expect(created).toMatchObject({
      account_id: "acc_1", sales_status: "proposal", quoted_amount: 2000,
      requester_name: "יעל לוי", requester_phone: "+972521234567", requester_email: "yael@example.test",
    });
    expect(fake.rows("Account")).toHaveLength(1);
  });

  it("ignores events from any other board", async () => {
    const m = monday();
    const fake = inquiryScenario();
    expect(await handleSalesEvent(fake.service, { type: "create_pulse", boardId: "18441120103", pulseId: 1 })).toEqual({ status: "ignored" });
    expect(m.calls).toEqual([]);
  });
});

describe("webhook endpoint", () => {
  const call = async (fake, body, key) => {
    const request = new Request(`https://app.example.test/api/monday-webhook?key=${key}`, { method: "POST", body: JSON.stringify(body) });
    const res = await handleMondayWebhook({ request, context: fake.contextFor(null) });
    return { status: res.status, body: await res.json() };
  };

  it("rejects a request without the right key", async () => {
    const m = monday();
    const res = await call(inquiryScenario(), { event: { boardId: SALES_BOARD_ID, pulseId: 1 } }, "wrong");
    expect(res.status).toBe(401);
    expect(m.calls).toEqual([]);
  });

  it("answers Monday's challenge, then handles events", async () => {
    monday([item(501, "חברת בדיקה", "g_decision", { status: "החלטת לקוח" })]);
    const fake = inquiryScenario({ opportunity: { sales_status: "in_review", monday_item_id: "501" } });
    const key = await webhookKey();
    expect((await call(fake, { challenge: "abc" }, key)).body).toEqual({ challenge: "abc" });
    const res = await call(fake, { event: { type: "update_column_value", boardId: SALES_BOARD_ID, pulseId: 501 } }, key);
    expect(res.body).toEqual({ ok: true, status: "updated" });
    expect(fake.row("Opportunity", "opp_1").sales_status).toBe("proposal");
  });
});

describe("«סנכרון עם מאנדי» button", () => {
  it("only admins may run it", async () => {
    const m = monday();
    await expect(sync(inquiryScenario(), {}, STAFF)).rejects.toMatchObject({ status: 403 });
    expect(m.calls).toEqual([]);
  });

  it("preview counts what will happen and writes nothing", async () => {
    const m = monday([item(801, "לקוח חדש מהבורד", "g_review", { status: "בירור והתאמה" })]);
    const fake = inquiryScenario();
    const res = await sync(fake, { preview: true });
    expect(res).toMatchObject({ created: 1, linked: 0, updated: 0, pushed: 1 });
    expect(fake.rows("Opportunity")).toHaveLength(1);
    expect(m.calls.some((c) => /create_item|change_multiple|create_webhook/.test(c.query))).toBe(false);
  });

  it("links an existing inquiry to its item by client name and date instead of creating a duplicate", async () => {
    monday([item(802, "חברת בדיקה", "g_review", { status: "בירור והתאמה", req_date: dateCell("2027-03-10", "08:00:00") })]);
    const fake = inquiryScenario();
    const res = await sync(fake, {});
    expect(res).toMatchObject({ created: 0, linked: 1, pushed: 0 });
    expect(fake.rows("Opportunity")).toHaveLength(1);
    expect(fake.row("Opportunity", "opp_1").monday_item_id).toBe("802");
  });

  it("connects the live updates once, with the secret key in the address", async () => {
    const m = monday([], { webhooks: [{ id: "1", event: "create_item" }] });
    const fake = inquiryScenario({ opportunity: { monday_item_id: "999" } });
    const res = await sync(fake, { origin: "https://app.example.test" });
    expect(res.live).toEqual({ connected: true, added: SALES_WEBHOOK_EVENTS.length - 1 });
    const created = m.hooks.filter((h) => h.url);
    expect(created.map((h) => h.event)).toEqual(SALES_WEBHOOK_EVENTS.filter((e) => e !== "create_item"));
    expect(created[0].url).toBe(`https://app.example.test/api/monday-webhook?key=${await webhookKey()}`);
    // הרצה שנייה לא מוסיפה webhooks כפולים.
    const again = await sync(fake, { origin: "https://app.example.test" });
    expect(again.live).toEqual({ connected: true, added: 0 });
  });
});
