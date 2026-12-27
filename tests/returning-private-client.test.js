// פנייה ידנית ללקוח פרטי קיים: הפנייה נפתחת באותו כרטיס לקוח, בדיוק כמו בארגון — בלי לקוח או איש קשר כפולים.
import { describe, it, expect, vi } from "vitest";
import { createFakeBase44 } from "./support/fake-base44.js";
import { saveRecord } from "@/lib/schema/writer.server";

const holder = {};
vi.mock("@/api/base44Client", () => ({ get base44() { return holder.fake.service; } }));
vi.mock("@/lib/data-fns", () => ({
  adminSaveRecord: ({ data }) => saveRecord({ service: holder.fake.service, entity: data.entity, id: data.id, data: data.data, mode: "app", actor: { userId: "admin", isAdmin: true } }),
}));
const { createInquiry } = await import("@/lib/create-inquiry");

const form = (over = {}) => ({
  customerType: "individual", orgName: "", contactName: "רונית ישראלי", phone: "+972501234567", email: "ronit@example.test",
  topic: "", format: "", date: "", time: "", location: "", participants: "", audience: "", ...over,
});
const privateClient = (over = {}) => ({
  Account: [{ id: "acc_ronit", account_name: "רונית ישראלי", customer_type: "individual", email: "ronit@example.test", phone: "+972501234567", primary_contact_id: "con_ronit", account_status: "active", ...over }],
  Contact: [{ id: "con_ronit", full_name: "רונית ישראלי", email: "ronit@example.test", phone: "+972501234567", contact_status: "active" }],
  ContactAccount: [{ id: "ca_ronit", contact_id: "con_ronit", account_id: "acc_ronit", contact_account_status: "current" }],
  // הזמנה קודמת שכבר התקיימה — לפני שנה.
  Opportunity: [{ id: "opp_last_year", account_id: "acc_ronit", requester_contact_id: "con_ronit", opportunity_title: "רונית ישראלי", sales_status: "approved", operational_status: "completed" }],
});
const open = (args) => createInquiry({ complete: false, selectedContactId: null, phoneMatch: null, ...args });

describe("לקוח פרטי חוזר", () => {
  it("נבחר מכרטיס הלקוח: הפנייה החדשה נשמרת באותו כרטיס, עם איש הקשר הקיים", async () => {
    holder.fake = createFakeBase44(privateClient());
    const res = await open({ form: form(), selectedAccountId: "acc_ronit" });
    expect(res).toMatchObject({ ok: true, accountId: "acc_ronit" });
    expect(holder.fake.row("Opportunity", res.opportunityId)).toMatchObject({ account_id: "acc_ronit", requester_contact_id: "con_ronit" });
    expect(holder.fake.row("Opportunity", res.opportunityId).contact_review_needed).toBeFalsy();
    expect(holder.fake.rows("Account")).toHaveLength(1);
    expect(holder.fake.rows("Contact")).toHaveLength(1);
    expect(holder.fake.rows("Opportunity").filter((o) => o.account_id === "acc_ronit")).toHaveLength(2);
  });

  it("לא נבחר לקוח, אבל האימייל או הטלפון שייכים ללקוח פרטי קיים: אותו כרטיס", async () => {
    holder.fake = createFakeBase44(privateClient());
    // טלפון זהה בכתיבה אחרת, אימייל אחר.
    const res = await open({ form: form({ email: "ronit.new@example.test", phone: "050-1234567" }), selectedAccountId: null });
    expect(res).toMatchObject({ ok: true, accountId: "acc_ronit" });
    expect(holder.fake.rows("Account")).toHaveLength(1);
  });

  it("שתי הזמנות ברצף (החודש ובעוד שנה): שתיהן באותו כרטיס", async () => {
    holder.fake = createFakeBase44(privateClient());
    const a = await open({ form: form({ date: "2027-01-15" }), selectedAccountId: "acc_ronit" });
    const b = await open({ form: form({ date: "2028-01-15" }), selectedAccountId: null });
    expect([a.accountId, b.accountId]).toEqual(["acc_ronit", "acc_ronit"]);
    expect(holder.fake.rows("Opportunity").filter((o) => o.account_id === "acc_ronit")).toHaveLength(3);
    expect(holder.fake.rows("Contact")).toHaveLength(1);
  });

  it("איש הקשר הראשי נמחק: נוצר איש קשר, משויך ונקבע כראשי, והפנייה נשמרת", async () => {
    holder.fake = createFakeBase44({ ...privateClient({ primary_contact_id: "con_gone" }), Contact: [], ContactAccount: [] });
    const res = await open({ form: form(), selectedAccountId: "acc_ronit" });
    expect(res.ok).toBe(true);
    const [contact] = holder.fake.rows("Contact");
    expect(holder.fake.row("Opportunity", res.opportunityId).requester_contact_id).toBe(contact.id);
    expect(holder.fake.row("Account", "acc_ronit").primary_contact_id).toBe(contact.id);
  });

  it("בחירה מפורשת ב״לקוח חדש״: נוצר כרטיס חדש", async () => {
    holder.fake = createFakeBase44(privateClient());
    const res = await open({ form: form(), selectedAccountId: "new" });
    expect(res.ok).toBe(true);
    expect(res.accountId).not.toBe("acc_ronit");
    expect(holder.fake.rows("Account")).toHaveLength(2);
  });

  it("לקוח פרטי חדש לגמרי: נוצר לקוח עם איש קשר, כמו קודם", async () => {
    holder.fake = createFakeBase44({});
    const res = await open({ form: form(), selectedAccountId: null });
    expect(res.ok).toBe(true);
    expect(holder.fake.row("Account", res.accountId)).toMatchObject({ customer_type: "individual", account_name: "רונית ישראלי" });
    expect(holder.fake.row("Opportunity", res.opportunityId).requester_contact_id).toBe(holder.fake.rows("Contact")[0].id);
  });

  it("ארגון קיים ממשיך לעבוד כמו קודם", async () => {
    holder.fake = createFakeBase44({
      Account: [{ id: "acc_org", account_name: "חברת בדיקה", customer_type: "organization", account_status: "active" }],
    });
    const res = await open({ form: form({ customerType: "organization", orgName: "חברת בדיקה" }), selectedAccountId: "acc_org" });
    expect(res).toMatchObject({ ok: true, accountId: "acc_org" });
    expect(holder.fake.rows("Account")).toHaveLength(1);
  });
});
