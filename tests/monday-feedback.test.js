// משוב לקוח → פריט בבורד «משובים הרצאות» במאנדי, עם הקבצים, ועדכון על פריט ההרצאה. הכול מול מאנדי מדומה.
import { afterEach, describe, it, expect, vi } from "vitest";
import { ADMIN } from "./support/fake-base44.js";
import { inquiryScenario, awaitingAssignment } from "./support/scenario.js";
import { installFakeMonday } from "./support/fake-monday.js";
import { setSecret, clearSecrets } from "./support/base44-runtime.js";
import {
  adminSendFeedbackRequest, adminGetFeedback, adminPushFeedbackToMonday, submitPublicFeedback, syncPublicFeedbackToMonday, uploadPublicFeedbackMedia,
} from "@/lib/feedback-fns";
import { FEEDBACK_BOARD_ID, SALES_BOARD_ID } from "@/lib/monday/boards";
import { retryFeedbackToMonday } from "@/lib/monday-fns";
import { feedbackItemOf, lecturerLabelFor } from "@/lib/monday/feedback-map";

const status = (labels) => JSON.stringify({ labels: Object.fromEntries(labels.map((l, i) => [String(i), l])) });
// כמו בבורד בצילום של ארבל: כותרות השאלות של טופס המאנדי, והמרצים כתוויות סטטוס.
const META = {
  columns: [
    { id: "name", title: "Name", type: "name" },
    { id: "lecturer", title: "שם המרצה", type: "status", settings_str: status(["אורי בן חיים", "דנה כהן", "רפאל כהן - מרצה", "TEST"]) },
    { id: "date", title: "תאריך ההרצאה", type: "date" },
    { id: "filler", title: "שם ממלא הטופס", type: "text" },
    { id: "rating", title: "מה הדירוג שהיית נותן להרצאה?", type: "rating" },
    { id: "keep", title: "מה הייתם ממליצים לנו לשמר?", type: "long_text" },
    { id: "improve", title: "במה לדעתכם ניתן לשפר בהרצאה ?", type: "long_text" },
    { id: "files", title: "נשמח שתעלו תמונות וסרטונים מההרצאה", type: "file" },
    { id: "recommend", title: "מה הייתם אומרים למי ששוקל להזמין הרצאה ?", type: "long_text" },
    { id: "takeaway", title: "מה לקחת מההרצאה ?", type: "long_text" },
    { id: "more", title: "על איזה חלק מההרצאה היית רוצה לשמוע עוד?", type: "text" },
    { id: "people", title: "מספר האנשים שנכחו בהרצאה", type: "numbers" },
  ],
  groups: [{ id: "topics", title: "משובים ישנים" }, { id: "new_group", title: "משובים חדשים" }],
};

const held = { ...awaitingAssignment, operational_status: "completed", assigned_lecturer_id: "lec_a", confirmed_datetime: "2027-03-10T10:00:00",
  lecturer_payment_status: "pending", completed_at: "2027-03-10T12:00:00.000Z", actual_attendees: 70, monday_item_id: "501" };
const answers = { takeaway_text: "לא לוותר", improve_text: "עוד זמן לשאלות", keep_text: "את הסיפור האישי" };
const full = (token, over = {}) => ({ token, orgName: "חברת בדיקה בע״מ", fillerName: "רונית", lecturerName: "דנה כהן", lectureDate: "2027-03-10", attendees: 65, rating: 4, answers, ...over });

async function setup({ media = false, meta = META, old = false } = {}) {
  const fake = inquiryScenario({ opportunity: held });
  fake.service.integrations = { Core: {
    SendEmail: vi.fn(async () => ({ success: true })),
    UploadPrivateFile: vi.fn(async ({ file }) => ({ file_uri: `private/${file.name}` })),
    CreateFileSignedUrl: vi.fn(async ({ file_uri }) => ({ signed_url: `https://files.example/${file_uri}?sig=1` })),
  } };
  const ctx = fake.contextFor(ADMIN);
  await adminSendFeedbackRequest({ data: { opportunityId: "opp_1", channel: "whatsapp", origin: "https://app.example" }, context: ctx });
  const { token } = fake.rows("LectureFeedback")[0];
  const pub = { getBase44: () => ({ asServiceRole: fake.service }) };
  if (old) oldTable(fake);
  if (media) {
    for (const name of ["stage.jpg", "clip.mp4"]) {
      const fd = new FormData();
      fd.append("token", token);
      fd.append("file", new File(["x"], name, { type: name.endsWith("mp4") ? "video/mp4" : "image/jpeg" }));
      await uploadPublicFeedbackMedia({ data: fd, context: pub });
    }
  }
  setSecret("MondayApi", "test-monday-token");
  const monday = installFakeMonday({ boards: { [FEEDBACK_BOARD_ID]: [], [SALES_BOARD_ID]: [{ id: "501", name: "חברת בדיקה" }] }, meta: { [FEEDBACK_BOARD_ID]: meta } });
  return { fake, ctx, pub, token, monday, row: () => fake.rows("LectureFeedback")[0] };
}

afterEach(() => {
  clearSecrets();
  vi.unstubAllGlobals();
});

describe("משוב לקוח → בורד המשובים במאנדי", () => {
  it("שליחת הטופס יוצרת פריט בקבוצה «משובים חדשים», כל תשובה בעמודה שלה", async () => {
    const { pub, token, monday, row } = await setup();
    expect(await submitPublicFeedback({ data: full(token), context: pub })).toEqual({ ok: true });
    const [item] = monday.state[FEEDBACK_BOARD_ID];
    expect(item.name).toBe("חברת בדיקה בע״מ");
    expect(item.group.id).toBe("new_group");
    expect(item.written).toEqual({
      lecturer: { label: "דנה כהן" }, date: { date: "2027-03-10" }, filler: "רונית", rating: { rating: 4 },
      keep: { text: "את הסיפור האישי" }, improve: { text: "עוד זמן לשאלות" }, takeaway: { text: "לא לוותר" }, people: "65",
    });
    // לא נוצרות תוויות חדשות בבורד.
    expect(monday.calls.find((c) => c.query.includes("create_item")).query).not.toContain("create_labels_if_missing");
    expect(row()).toMatchObject({ monday_item_id: item.id, monday_note_posted: true, monday_error: null });
    // על פריט ההרצאה בבורד המכירות: הדירוג וקישור לפריט המשוב.
    const lecture = monday.updates.filter((u) => u.item === "501");
    expect(lecture).toEqual([{ item: "501", body: expect.stringContaining(`boards/${FEEDBACK_BOARD_ID}/pulses/${item.id}`) }]);
    expect(lecture[0].body).toContain("★★★★☆ 4/5");
    // על פריט המשוב: עדכון עם מזהה המשוב שלנו — כך מזהים אותו בוודאות בשליחה חוזרת.
    expect(monday.updates.find((u) => u.item === item.id).body).toContain(`מזהה משוב במערכת: ${row().id}`);
  });

  it("התמונות והסרטונים עולים לעמודת הקבצים, פעם אחת בלבד", async () => {
    const { pub, token, monday, row, ctx } = await setup({ media: true });
    await submitPublicFeedback({ data: full(token), context: pub });
    expect(monday.uploads).toEqual([]);
    expect(await syncPublicFeedbackToMonday({ data: { token }, context: pub })).toEqual({ ok: true });
    const itemId = row().monday_item_id;
    expect(monday.uploads).toEqual([
      { item: itemId, column: "files", name: "stage.jpg", size: 3 },
      { item: itemId, column: "files", name: "clip.mp4", size: 3 },
    ]);
    expect(row().media.every((m) => m.in_monday)).toBe(true);
    await syncPublicFeedbackToMonday({ data: { token }, context: pub });
    await adminPushFeedbackToMonday({ data: { id: row().id }, context: ctx });
    expect(monday.uploads).toHaveLength(2);
    expect(monday.state[FEEDBACK_BOARD_ID]).toHaveLength(1);
    expect(monday.updates.filter((u) => u.item === "501")).toHaveLength(1);
  });

  it("מרצה בלי תווית תואמת: העמודה נשארת ריקה, ונכתב עדכון על פריט המשוב", async () => {
    const { pub, token, monday } = await setup();
    await submitPublicFeedback({ data: full(token, { lecturerName: "מרצה חדשה" }), context: pub });
    const [item] = monday.state[FEEDBACK_BOARD_ID];
    expect(item.written.lecturer).toBeUndefined();
    const note = monday.updates.find((u) => u.item === item.id);
    expect(note.body).toContain("מרצה חדשה");
    expect(note.body).toContain("אין תווית תואמת");
  });

  it("כתיבה שנכשלה (למשל בלי הרשאה): המשוב נשמר, השגיאה מוצגת לניר, ושליחה חוזרת מצליחה בלי כפילות", async () => {
    const { pub, token, monday, row, ctx } = await setup();
    monday.fetchMock.mockImplementationOnce(async () => ({ ok: true, status: 200, json: async () => ({ errors: [{ message: "User unauthorized to perform action" }] }) }));
    expect(await submitPublicFeedback({ data: full(token), context: pub })).toEqual({ ok: true });
    expect(row()).toMatchObject({ rating: 4, monday_error: "User unauthorized to perform action" });
    expect(row().monday_item_id).toBeFalsy();
    const view = await adminGetFeedback({ data: { opportunityId: "opp_1" }, context: ctx });
    expect(view.monday).toEqual({ itemUrl: "", syncedAt: null, error: "User unauthorized to perform action" });

    const res = await adminPushFeedbackToMonday({ data: { id: row().id }, context: ctx });
    expect(res.ok).toBe(true);
    expect(res.feedback.monday.itemUrl).toContain(`/pulses/${row().monday_item_id}`);
    expect(res.feedback.monday.error).toBe("");
    expect(monday.state[FEEDBACK_BOARD_ID]).toHaveLength(1);
  });

  it("בלי מפתח מאנדי — לא נשלח כלום והטופס עובד כרגיל", async () => {
    const { pub, token, monday, row } = await setup();
    clearSecrets();
    expect(await submitPublicFeedback({ data: full(token), context: pub })).toEqual({ ok: true });
    expect(monday.calls).toHaveLength(0);
    expect(row().monday_item_id).toBeFalsy();
  });

  it("רק מנהל יכול לשלוח שוב, ורק משוב שהתקבל", async () => {
    const { fake, row } = await setup();
    await expect(adminPushFeedbackToMonday({ data: { id: row().id }, context: fake.contextFor({ ...ADMIN, role: "user" }) })).rejects.toThrow();
    const res = await adminPushFeedbackToMonday({ data: { id: row().id }, context: fake.contextFor(ADMIN) });
    expect(res).toMatchObject({ ok: false, message: "המשוב עוד לא נשלח" });
  });
});

// טבלה ישנה ב-Base44: שדות שאין בה נזרקים בשקט בשמירה (כמו אצל ארבל ב-27.12).
const OLD_FIELDS = new Set(["filler_name", "attendees_count", "recommend_text", "takeaway_text", "hear_more_text", "keep_text", "improve_text",
  "media", "monday_item_id", "monday_note_posted", "monday_synced_at", "monday_error", "monday_claim_at"]);
function oldTable(fake) {
  const orig = fake.service.entities;
  const strip = (data) => Object.fromEntries(Object.entries(data).filter(([k]) => !OLD_FIELDS.has(k)));
  fake.service.entities = new Proxy({}, { get: (_, name) => {
    const e = orig[name];
    return name === "LectureFeedback" ? { ...e, update: (id, data) => e.update(id, strip(data)) } : e;
  } });
}

describe("טבלה ישנה ב-Base44 (בלי העמודות החדשות)", () => {
  it("התשובות נלקחות מההערה, ושליחה חוזרת משלימה את אותה שורה בלי ליצור כפולה", async () => {
    const { fake, pub, token, monday, row, ctx } = await setup();
    oldTable(fake);
    expect(await submitPublicFeedback({ data: full(token), context: pub })).toEqual({ ok: true });
    expect(row().takeaway_text).toBeUndefined();
    expect(row().comment).toContain("לא לוותר");
    const [item] = monday.state[FEEDBACK_BOARD_ID];
    expect(item.written).toMatchObject({ filler: "רונית", people: "65", takeaway: { text: "לא לוותר" }, improve: { text: "עוד זמן לשאלות" } });
    // הבורד מחזיר את הערכים שנכתבו — כמו מאנדי אמיתי.
    item.column_values = Object.entries(item.written).map(([id, v]) => ({ id, value: JSON.stringify(v), text: "" }));

    await syncPublicFeedbackToMonday({ data: { token }, context: pub });
    const res = await adminPushFeedbackToMonday({ data: { id: row().id }, context: ctx });
    expect(res.ok).toBe(true);
    expect(monday.state[FEEDBACK_BOARD_ID]).toHaveLength(1);
    expect(monday.updates.filter((u) => u.item === "501")).toHaveLength(1);
    expect(res.itemId).toBe(item.id);
  });

  it("ניסיון חוזר אוטומטי מהלוח: שולח משוב שנכשל, ובפעם הבאה לא כותב כלום שוב", async () => {
    const { fake, pub, token, monday, ctx } = await setup();
    oldTable(fake);
    monday.fetchMock.mockImplementationOnce(async () => ({ ok: false, status: 500, json: async () => ({}) }));
    await submitPublicFeedback({ data: full(token), context: pub });
    expect(monday.state[FEEDBACK_BOARD_ID]).toHaveLength(0);

    const first = await retryFeedbackToMonday({ context: ctx });
    expect(first).toMatchObject({ checked: 1, sent: 1, failed: [] });
    const [item] = monday.state[FEEDBACK_BOARD_ID];
    item.column_values = Object.entries(item.written).map(([id, v]) => ({ id, value: JSON.stringify(v), text: typeof v === "string" ? v : v.text || v.label || "" }));
    const writes = () => monday.calls.filter((c) => /create_item|change_multiple|create_update/.test(c.query)).length;
    const before = writes();
    await retryFeedbackToMonday({ context: ctx });
    expect(writes()).toBe(before);
    expect(monday.state[FEEDBACK_BOARD_ID]).toHaveLength(1);
    await expect(retryFeedbackToMonday({ context: fake.contextFor({ ...ADMIN, role: "user" }) })).rejects.toThrow();
  });

  it("תמונות בטבלה ישנה: נקראות מההערה, עולות למאנדי, ולא עולות פעמיים", async () => {
    const { pub, token, monday, ctx, row } = await setup({ media: true, old: true });
    expect(row().media).toBeUndefined();
    await submitPublicFeedback({ data: full(token), context: pub });
    await syncPublicFeedbackToMonday({ data: { token }, context: pub });
    expect(monday.uploads.map((u) => u.name)).toEqual(["stage.jpg", "clip.mp4"]);
    await retryFeedbackToMonday({ context: ctx });
    await syncPublicFeedbackToMonday({ data: { token }, context: pub });
    expect(monday.uploads).toHaveLength(2);
    expect(monday.state[FEEDBACK_BOARD_ID]).toHaveLength(1);
  });

  it("שורה אחרת עם אותו שם, תאריך ודירוג (למשל מהטופס של מאנדי) לא נוגעים בה — נוצרת שורה משלנו", async () => {
    const { fake, pub, token, monday } = await setup();
    oldTable(fake);
    const other = { id: "77", name: "חברת בדיקה בע״מ", column_values: [{ id: "date", value: JSON.stringify({ date: "2027-03-10" }), text: "2027-03-10" }, { id: "rating", value: JSON.stringify({ rating: 4 }), text: "4" }] };
    monday.state[FEEDBACK_BOARD_ID].push(other);
    monday.updates.push({ item: "77", body: "מזהה משוב במערכת: משוב_אחר" });
    await submitPublicFeedback({ data: full(token), context: pub });
    expect(monday.state[FEEDBACK_BOARD_ID]).toHaveLength(2);
    expect(other.written).toBeUndefined();
    expect(monday.calls.some((c) => c.query.includes("change_multiple_column_values"))).toBe(false);
  });
});

describe("מיפוי לעמודות הבורד", () => {
  it("שם מרצה: התאמה מדויקת, או לפני המקף, ורק כשהיא יחידה", () => {
    const labels = ["אורי בן חיים", "רפאל כהן - מרצה", "דניאל כהן", "test", "חן חפץ test"];
    expect(lecturerLabelFor("אורי  בן חיים", labels)).toBe("אורי בן חיים");
    expect(lecturerLabelFor("רפאל כהן", labels)).toBe("רפאל כהן - מרצה");
    expect(lecturerLabelFor("כהן", labels)).toBeNull();
    expect(lecturerLabelFor("", labels)).toBeNull();
    expect(lecturerLabelFor("נועה", ["נועה - א", "נועה - ב"])).toBeNull();
  });

  it("עמודה שחסרה בבורד לא נכתבת ונרשמת כחסרה", () => {
    const meta = { columns: META.columns.filter((c) => c.id !== "keep" && c.id !== "files"), groups: [] };
    const out = feedbackItemOf({ org_name: "מוסד", keep_text: "הכול", rating: 5 }, meta);
    expect(out.missing).toEqual(["keep_text"]);
    expect(out.fileColumn).toBeNull();
    expect(out.values).toEqual({ rating: { rating: 5 } });
  });
});
