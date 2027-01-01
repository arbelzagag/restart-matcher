// מרצה מבוקש שנמחק מהמערכת (למשל בלוח הבקרה של Base44): לא חוסם שמירה של שאר הפרטים בפנייה,
// הקישור הישן נשמר כמו שהוא, ומרצה משובץ שנמחק עדיין נבדק במלואו.
import { describe, it, expect, vi } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { inquiryScenario } from "./support/scenario.js";
import { saveRecord } from "@/lib/schema/writer.server";
vi.mock("@/components/admin/inquiry/LecturerLink", () => ({ default: ({ children }) => children }));
const { default: PreferredLecturers } = await import("@/components/admin/inquiry/PreferredLecturers");

const actor = { userId: "user_admin", isAdmin: true };
const save = (fake, data, a = actor) => saveRecord({ service: fake.service, entity: "Opportunity", id: "opp_1", data, actor: a });

describe("מרצה מבוקש שנמחק", () => {
  it("שינוי בפרט אחר נשמר, והקישור למרצה שנמחק נשאר כמו שהוא", async () => {
    const fake = inquiryScenario({ opportunity: { requested_lecturer_id: "lec_b", preferred_lecturer_ids: ["lec_b"] } });
    await fake.service.entities.Lecturer.delete("lec_b");
    const res = await save(fake, { requested_location: "חיפה", requested_lecturer_id: "lec_b" });
    expect(res.ok).toBe(true);
    expect(fake.row("Opportunity", "opp_1")).toMatchObject({ requested_location: "חיפה", requested_lecturer_id: "lec_b" });
  });

  it("גם שינוי שמגיע ממאנדי (כמו ביטול) נשמר", async () => {
    const fake = inquiryScenario({ opportunity: { requested_lecturer_id: "lec_b" } });
    await fake.service.entities.Lecturer.delete("lec_b");
    const res = await save(fake, { client_notes: "עודכן ממאנדי" }, { system: true, isAdmin: true, monday: true });
    expect(res.ok).toBe(true);
  });

  it("בחירה חדשה של מרצה שלא קיים — נחסמת", async () => {
    const fake = inquiryScenario();
    const res = await save(fake, { requested_lecturer_id: "lec_missing" });
    expect(res.ok).toBe(false);
    expect(res.errors.requested_lecturer_id).toBe("הרשומה המקושרת לא קיימת");
  });

  it("מרצה משובץ שנמחק — עדיין חוסם (בדיקה מלאה)", async () => {
    const fake = inquiryScenario({ opportunity: { assigned_lecturer_id: "lec_b" } });
    await fake.service.entities.Lecturer.delete("lec_b");
    const res = await save(fake, { requested_location: "חיפה" });
    expect(res.ok).toBe(false);
    expect(res.errors.assigned_lecturer_id).toBe("הרשומה המקושרת לא קיימת");
  });
});

describe("תצוגה", () => {
  it("מרצה מבוקש שנמחק מוצג כ«מרצה שנמחק מהמערכת», בלי קישור", () => {
    const html = renderToStaticMarkup(h(PreferredLecturers, {
      preferred: ["lec_a", "lec_gone"], nameOf: (id) => (id === "lec_a" ? "דנה כהן" : "מרצה"), isRemoved: (id) => id === "lec_gone",
    }));
    expect(html).toContain("דנה כהן");
    expect(html).toContain("מרצה שנמחק מהמערכת");
    expect(html).not.toContain("lec_gone");
  });
});
