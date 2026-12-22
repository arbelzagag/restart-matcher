import { describe, it, expect, vi, afterEach } from "vitest";
import { formFailure } from "../src/lib/contact-form.server.js";

afterEach(() => vi.restoreAllMocks());

describe("טופס פנייה: שמירה שנכשלה", () => {
  it("הפונה רואה הודעה כללית, והסיבה האמיתית נרשמת ביומן השרת", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = formFailure("Opportunity", { ok: false, errors: { attendees_range: "ערך לא חוקי" } });
    expect(res).toEqual({ ok: false, errors: { _form: "לא הצלחנו לשמור את הפנייה, נסו שוב או צרו קשר בטלפון" } });
    expect(log).toHaveBeenCalledWith("[contact-form] save failed: Opportunity", "attendees_range: ערך לא חוקי");
  });
});
