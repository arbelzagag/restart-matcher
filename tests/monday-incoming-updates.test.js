// עדכונים שמגיעים ממאנדי: קבלת ההתראה (מפתח, תקינות, כפילויות) ומה היא מפעילה במערכת.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeBase44 } from "./support/fake-base44.js";
import { KEY_USER, boardIdOf, colOf, installMondayBoards } from "./support/fake-monday-boards.js";
import { clearSecrets, setSecret } from "./support/base44-runtime.js";
import { MONDAY_WEBHOOK } from "@/lib/monday/webhook/config";
import { mondayWebhook } from "@/lib/monday/webhook/route.server";
import { pollWebhookEvents } from "@/lib/monday/webhook/poll.server";
import { actOnEvents, resetKeyUserCache } from "@/lib/monday/webhook/act.server";
import { eventFacts } from "@/lib/monday/webhook/act";
import { runTick, tickStatus } from "@/lib/monday/sync/tick.server";
import { mondaySyncTick } from "@/lib/monday/sync/tick-route.server";
import { syncBoard } from "@/lib/monday/sync/run.server";

const KEY = "k".repeat(43);
const LECTURERS = boardIdOf("lecturers");
const PHONE = colOf("lecturers", "phone");
const phone = (n) => ({ phone: n, countryShortName: "IL" });

let monday;
let fake;
beforeEach(async () => {
  clearSecrets();
  resetKeyUserCache();
  setSecret("MondayApi", "test-monday-token");
  setSecret(MONDAY_WEBHOOK.keysSecret, KEY);
  monday = installMondayBoards();
  fake = createFakeBase44({ Lecturer: [{ id: "lec_a", full_name: "דנה כהן", phone: "+972521111111", email: "dana@example.test", lecturer_stage: "active" }] });
  monday.addItem("lecturers", 101, "דנה כהן", { phone: phone("0521111111"), email: { email: "dana@example.test", text: "dana@example.test" }, lecturer_stage: { label: "מוכן" }, sync_status: { label: "מסונכרן" } }, { record: "lec_a" });
  await syncBoard(fake.service, "lecturers");
  monday.calls.length = 0;
});

const event = (over = {}) => ({ event: { type: "update_column_value", boardId: Number(LECTURERS), pulseId: 101, columnId: PHONE, userId: 1, triggerUuid: "t1", ...over } });
const log = () => fake.rows("MondayWebhookEvent");
const post = (body, { key = KEY, headers = {} } = {}) =>
  mondayWebhook(new Request(`https://app.example.test${MONDAY_WEBHOOK.path}${key ? `?key=${key}` : ""}`, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers }), fake.contextFor(null));

describe("receiving a notification from Monday", () => {
  it("a wrong or missing key is refused and nothing is stored", async () => {
    expect((await post(event(), { key: "x".repeat(43) })).status).toBe(401);
    expect((await post(event(), { key: null })).status).toBe(401);
    expect(log()).toEqual([]);
  });

  it("no key configured, or one that is too short: refuses everyone", async () => {
    setSecret(MONDAY_WEBHOOK.keysSecret, "short");
    expect((await post(event(), { key: "short" })).status).toBe(503);
    expect(log()).toEqual([]);
  });

  it("two keys work side by side while a key is being replaced", async () => {
    setSecret(MONDAY_WEBHOOK.keysSecret, `${KEY}, ${"n".repeat(43)}`);
    expect((await post(event())).status).toBe(200);
    expect((await post(event(), { key: "n".repeat(43) })).status).toBe(200);
  });

  it("broken JSON is refused, and an oversized body too", async () => {
    expect((await post("{oops")).status).toBe(400);
    expect((await post("[]")).status).toBe(400);
    expect((await post("x".repeat(MONDAY_WEBHOOK.maxBodyBytes + 1))).status).toBe(413);
    expect(log()).toEqual([]);
  });

  it("Monday's address check is echoed back", async () => {
    const res = await post({ challenge: "abc" });
    expect(await res.json()).toEqual({ challenge: "abc" });
  });

  it("a notification is stored with its ids", async () => {
    expect((await post(event())).status).toBe(200);
    expect(log()).toEqual([expect.objectContaining({ outcome: "logged", board_id: LECTURERS, item_id: "101", column_id: PHONE })]);
  });

  it("another board: only the ids are stored, never the content", async () => {
    const res = await post(event({ boardId: 555, value: "תוכן פרטי" }));
    expect(res.status).toBe(200);
    expect(log()).toEqual([expect.objectContaining({ outcome: "other_board", board_id: "555" })]);
    expect(JSON.stringify(log())).not.toContain("תוכן פרטי");
  });

  it("storing failed: answers with an error so Monday sends it again", async () => {
    fake.failOn("MondayWebhookEvent", "create");
    expect((await post(event())).status).toBe(500);
  });
});

describe("what a notification does", () => {
  const act = (...events) => actOnEvents(fake.service, events.map((e) => ({ facts: eventFacts(e) })));

  it("a phone changed in Monday reaches the lecturer in the app", async () => {
    monday.edit(101, { phone: phone("0524444444") });
    const { outcomes } = await act(event());
    expect(outcomes[0]).toMatchObject({ status: "synced", recordId: "lec_a" });
    expect(fake.row("Lecturer", "lec_a").phone).toBe("+972524444444");
  });

  it("the value is read from Monday again: a late notification with an old value does no harm", async () => {
    monday.edit(101, { phone: phone("0524444444") });
    await act(event({ value: { phone: "0520000000" } }));
    expect(fake.row("Lecturer", "lec_a").phone).toBe("+972524444444");
  });

  it("two notifications on one item sync it once", async () => {
    monday.edit(101, { phone: phone("0524444444"), name: "דנה כהן-לוי" });
    const { summary } = await act(event(), event({ type: "update_name", columnId: undefined, triggerUuid: "t2" }));
    expect(summary).toMatchObject({ acted: 2, items: 1, synced: 1 });
    expect(fake.row("Lecturer", "lec_a")).toMatchObject({ phone: "+972524444444", full_name: "דנה כהן-לוי" });
  });

  it("the sync's own writes do not start another sync", async () => {
    const { outcomes } = await act(event({ userId: Number(KEY_USER) }));
    expect(outcomes[0]).toMatchObject({ status: "skipped", reason: "own" });
    expect(monday.calls).toHaveLength(1); // רק השאלה מי בעל המפתח
  });

  it("deleting, archiving, moving a group and unsynced columns or boards change nothing", async () => {
    const before = fake.row("Lecturer", "lec_a");
    const { outcomes } = await act(
      event({ type: "delete_pulse" }), event({ type: "archive_pulse" }), event({ type: "move_pulse_into_group" }),
      event({ columnId: "files_x" }), event({ boardId: 555 }), event({ type: "something_new" }),
    );
    expect(outcomes.map((o) => o.reason)).toEqual(["archive", "archive", "group", "column", "board", "type"]);
    expect(fake.row("Lecturer", "lec_a")).toEqual(before);
    expect(monday.calls).toEqual([]);
  });

  it("an item that is not linked to anyone does not create a lecturer", async () => {
    monday.addItem("lecturers", 150, "מישהי חדשה");
    const { outcomes } = await act(event({ type: "create_pulse", pulseId: 150 }));
    expect(outcomes[0].status).toBe("unlinked");
    expect(fake.rows("Lecturer")).toHaveLength(1);
  });

  it("Monday is down: reported as failed, and the lecturer is untouched", async () => {
    monday.fail((q) => q.includes("items("));
    const { outcomes, summary } = await act(event({ userId: undefined }));
    expect(outcomes[0].status).toBe("failed");
    expect(summary.failed).toBe(1);
    expect(fake.row("Lecturer", "lec_a").phone).toBe("+972521111111");
  });
});

describe("collecting the notifications that wait in n8n", () => {
  const row = (id, payload) => ({ id, json: typeof payload === "string" ? payload : JSON.stringify(payload), createdAt: "2026-12-29T10:00:00Z" });
  beforeEach(() => {
    setSecret("MondayN8nPollUrl", "https://n8n.example.test/hook");
    setSecret("MondayN8nPollKey", "poll-key");
  });
  const poll = (rows, sent = []) => pollWebhookEvents(fake.service, { fetchRows: async () => rows, sendResults: async (_s, r) => { sent.push(...r); return null; } });

  it("the same notification twice is stored once, now and in the next round", async () => {
    const first = await poll([row(1, event()), row(2, event())]);
    expect(first).toMatchObject({ logged: 1, duplicate: 1 });
    expect(await poll([row(3, event())])).toMatchObject({ logged: 0, duplicate: 1 });
    expect(log()).toHaveLength(1);
  });

  it("one broken row does not stop the others, and each row gets its own answer", async () => {
    monday.edit(101, { phone: phone("0524444444") });
    const sent = [];
    const res = await poll([row(1, "{oops"), row(2, event())], sent);
    expect(res).toMatchObject({ invalid: 1, logged: 1, reported: 2 });
    expect(sent.map((r) => [r.id, r.success])).toEqual([[1, false], [2, true]]);
    expect(fake.row("Lecturer", "lec_a").phone).toBe("+972524444444");
  });

  it("without an address or a key nothing is fetched", async () => {
    setSecret("MondayN8nPollKey", null);
    const fetchRows = vi.fn();
    expect(await pollWebhookEvents(fake.service, { fetchRows })).toMatchObject({ configured: false });
    expect(fetchRows).not.toHaveBeenCalled();
  });
});

describe("the scheduled run", () => {
  const T0 = Date.parse("2026-12-29T10:00:00Z");
  const MIN = 60 * 1000;

  it("picks up what changed in Monday, and skips the sync's own changes", async () => {
    monday.edit(101, { phone: phone("0524444444") });
    monday.log("lecturers", 101, { user: KEY_USER });
    expect(await runTick(fake.service, { now: T0 })).toMatchObject({ status: "ok", events: 0 });
    expect(fake.row("Lecturer", "lec_a").phone).toBe("+972521111111");
    monday.log("lecturers", 101);
    expect(await runTick(fake.service, { now: T0 + 5 * MIN })).toMatchObject({ status: "ok", events: 1 });
    expect(fake.row("Lecturer", "lec_a").phone).toBe("+972524444444");
  });

  it("does not run twice within a few minutes", async () => {
    await runTick(fake.service, { now: T0 });
    monday.calls.length = 0;
    expect(await runTick(fake.service, { now: T0 + MIN })).toMatchObject({ status: "too_soon" });
    expect(monday.calls).toEqual([]);
  });

  it("after a failure the next run goes back to the last successful time, so nothing is missed", async () => {
    await runTick(fake.service, { now: T0 });
    monday.fail((q) => q.includes("activity_logs"));
    expect((await runTick(fake.service, { now: T0 + 5 * MIN })).status).toBe("failed");
    expect((await tickStatus(fake.service)).error).toContain("Monday is down");
    monday.heal();
    const res = await runTick(fake.service, { now: T0 + 10 * MIN });
    expect(res).toMatchObject({ status: "ok", from: new Date(T0 - 2 * MIN).toISOString() });
    expect((await tickStatus(fake.service)).error).toBeNull();
  });

  it("the public address asks for its key when one is set, and never returns names or values", async () => {
    setSecret("MondaySyncTickKey", KEY);
    const call = (headers = {}) => mondaySyncTick(new Request("https://app.example.test/api/public-routes/monday-sync-tick", { headers }), fake.contextFor(null));
    expect((await call()).status).toBe(401);
    monday.log("lecturers", 101);
    const res = await call({ "x-api-key": KEY });
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toContain("דנה");
    expect(text).not.toContain("0521111111");
  });
});
