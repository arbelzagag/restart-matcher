// עדכונים מיידיים ממאנדי (webhooks) לבורד המרצים, וההשלמה היומית ברקע. כל הקריאות ל-Monday מדומות.
import { describe, it, expect, beforeEach, vi } from "vitest";
import { ADMIN, createFakeBase44 } from "./support/fake-base44.js";
import { installFakeMonday, boardItem } from "./support/fake-monday.js";
import { setSecret, clearSecrets } from "./support/base44-runtime.js";
import { liveSync } from "@/lib/monday/live";
import { syncLecturersWithMonday, syncInquiriesWithMonday, LECTURER_WEBHOOK_EVENTS } from "@/lib/monday-fns";
import { LECTURERS_BOARD_ID, SALES_BOARD_ID } from "@/lib/monday/boards";
import { handleLecturerEvent } from "@/lib/monday/lecturer-sync.server";
import { clearSalesMetaCache } from "@/lib/monday/sales-sync.server";
import { handleMondayWebhook } from "@/routes/api/monday-webhook";
import { webhookKey } from "@/lib/monday/client.server";
import { markMondaySynced, catchUpDue, runDailyCatchUp, DAY_MS } from "@/lib/monday-catch-up";

const META = { [SALES_BOARD_ID]: { columns: [{ id: "status", title: "סטטוס ליד", type: "status" }], groups: [] } };

beforeEach(() => {
  liveSync.inbound = true;
  clearSecrets();
  clearSalesMetaCache();
  setSecret("MondayApi", "test-monday-token");
});

describe("lecturers board, live", () => {
  it("a lecturer added in Monday appears in the pool right away", async () => {
    installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [boardItem(301, "מיכל אברהם", { email: "michal@example.test", stage: "מוכן" })] } });
    const fake = createFakeBase44();
    const res = await handleLecturerEvent(fake.service, { type: "create_pulse", boardId: Number(LECTURERS_BOARD_ID), pulseId: 301 });
    expect(res).toEqual({ status: "created" });
    expect(fake.rows("Lecturer")).toEqual([expect.objectContaining({ full_name: "מיכל אברהם", lecturer_stage: "active", monday_item_id: "301" })]);
  });

  it("a change in Monday updates the linked lecturer", async () => {
    installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [boardItem(302, "דנה כהן", { stage: "מחכה לקליטת מרצים" })] } });
    const fake = createFakeBase44({ Lecturer: [{ id: "lec_a", full_name: "דנה כהן", lecturer_stage: "active", monday_item_id: "302" }] });
    expect(await handleLecturerEvent(fake.service, { boardId: LECTURERS_BOARD_ID, pulseId: "302" })).toEqual({ status: "updated" });
    expect(fake.row("Lecturer", "lec_a").lecturer_stage).toBe("onboarding");
  });

  it("the webhook address sends lecturer-board events to the lecturer pool", async () => {
    installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [boardItem(303, "יוסי לוי")] } });
    const fake = createFakeBase44();
    const request = new Request(`https://app.example.test/api/monday-webhook?key=${await webhookKey()}`, {
      method: "POST", body: JSON.stringify({ event: { type: "create_pulse", boardId: Number(LECTURERS_BOARD_ID), pulseId: 303 } }),
    });
    const res = await handleMondayWebhook({ request, context: fake.contextFor(null) });
    expect(await res.json()).toEqual({ ok: true, status: "created" });
    expect(fake.rows("Lecturer")[0].full_name).toBe("יוסי לוי");
  });

  it("the lecturers button connects live updates for the lecturers board only", async () => {
    const m = installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [] } });
    const res = await syncLecturersWithMonday({ data: { origin: "https://app.example.test" }, context: createFakeBase44().contextFor(ADMIN) });
    expect(res.live).toEqual({ connected: true, added: LECTURER_WEBHOOK_EVENTS.length });
    const created = m.calls.filter((c) => c.query.includes("create_webhook"));
    expect(created.every((c) => c.variables.board === LECTURERS_BOARD_ID)).toBe(true);
  });

  it("the lecturers button still works without an address (no live updates connected)", async () => {
    installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [] } });
    const res = await syncLecturersWithMonday({ context: createFakeBase44().contextFor(ADMIN) });
    expect(res.live).toBeNull();
  });
});

describe("daily catch-up", () => {
  const storage = () => {
    const store = new Map();
    vi.stubGlobal("localStorage", { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) });
    return store;
  };

  it("never runs before a manual sync was confirmed in this browser", async () => {
    storage();
    expect(catchUpDue("inquiries")).toBe(false);
    expect(await runDailyCatchUp("https://app.example.test")).toBeNull();
  });

  it("runs at most once a day, only for the boards that were synced here", async () => {
    storage();
    const now = Date.parse("2026-12-21T08:00:00Z");
    markMondaySynced("lecturers", now - DAY_MS - 1);
    expect(catchUpDue("lecturers", now)).toBe(true);
    expect(catchUpDue("inquiries", now)).toBe(false);
    expect(catchUpDue("lecturers", now - 2 * 60 * 60 * 1000)).toBe(false);
  });

  it("the server side of the catch-up is the same admin-only sync", async () => {
    installFakeMonday({ boards: { [SALES_BOARD_ID]: [] }, meta: META });
    await expect(syncInquiriesWithMonday({ data: {}, context: createFakeBase44().contextFor({ id: "u", role: "user" }) })).rejects.toMatchObject({ status: 403 });
  });
});

describe("lecturer stages", () => {
  it("reads a stage label whatever its spacing, and «לא פעיל» both ways", async () => {
    const { patchFromItem, columnsFromLecturer } = await import("@/lib/monday/lecturer-map");
    expect(patchFromItem(boardItem(1, "איתי מזרחי", { stage: "עובדים על מצגת +הרחבת הרצאה" })).lecturer_stage).toBe("onboarding");
    expect(patchFromItem(boardItem(1, "איתי מזרחי", { stage: " מחכה  לקליטת מרצים " })).lecturer_stage).toBe("onboarding");
    expect(patchFromItem(boardItem(1, "איתי מזרחי", { stage: "לא פעיל" })).lecturer_stage).toBe("inactive");
    expect(columnsFromLecturer({ full_name: "א", lecturer_stage: "inactive" }).color_mm1ag645).toEqual({ label: "לא פעיל" });
  });

  it("writes to the lecturers board allowing a new label (so «לא פעיל» is added on first use)", async () => {
    const m = installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [] } });
    const { pushLecturer } = await import("@/lib/monday/lecturer-sync.server");
    const fake = createFakeBase44({ Lecturer: [{ id: "lec_x", full_name: "רון", lecturer_stage: "inactive" }] });
    await pushLecturer(fake.service, "lec_x");
    expect(m.calls.find((c) => c.query.includes("create_item")).query).toContain("create_labels_if_missing: true");
  });
});

describe("inbound switch", () => {
  it("while paused, the webhook answers at once and touches nothing", async () => {
    liveSync.inbound = false;
    const m = installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [boardItem(303, "יוסי לוי")] } });
    const fake = createFakeBase44();
    const request = new Request(`https://app.example.test/api/monday-webhook?key=${await webhookKey()}`, {
      method: "POST", body: JSON.stringify({ event: { boardId: Number(LECTURERS_BOARD_ID), pulseId: 303 } }),
    });
    const res = await handleMondayWebhook({ request, context: fake.contextFor(null) });
    expect(await res.json()).toEqual({ ok: true, status: "paused" });
    expect(fake.rows("Lecturer")).toEqual([]);
    expect(m.calls).toEqual([]);
  });

  it("while paused, the buttons remove the webhooks already on the board and create none", async () => {
    liveSync.inbound = false;
    const m = installFakeMonday({ boards: { [LECTURERS_BOARD_ID]: [] }, webhooks: [{ id: "11", event: "create_item" }, { id: "12", event: "change_name" }] });
    const res = await syncLecturersWithMonday({ data: { origin: "https://app.example.test" }, context: createFakeBase44().contextFor(ADMIN) });
    expect(res.live).toEqual({ connected: false, removed: 2 });
    expect(m.hooks).toEqual([]);
    expect(m.calls.some((c) => c.query.includes("create_webhook"))).toBe(false);
  });

  it("while paused, even the inquiries preview removes the webhooks (it writes nothing else)", async () => {
    liveSync.inbound = false;
    const m = installFakeMonday({ boards: { [SALES_BOARD_ID]: [] }, meta: META, webhooks: [{ id: "21", event: "create_item" }] });
    const fake = createFakeBase44();
    const res = await syncInquiriesWithMonday({ data: { preview: true }, context: fake.contextFor(ADMIN) });
    expect(res.live).toEqual({ connected: false, removed: 1 });
    expect(m.hooks).toEqual([]);
  });
});
