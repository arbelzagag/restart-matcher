import { describe, it, expect } from "vitest";
import { sanitizePrefs, sanitizeSaved, DEFAULT_PREFS } from "@/lib/report-prefs";

describe("report prefs", () => {
  it("falls back to defaults for broken saved values", () => {
    const p = sanitizePrefs({ preset: "nope", filters: { lecturer: 7 }, yearStart: 4, saved: "x" });
    expect(p).toEqual(DEFAULT_PREFS);
  });

  it("keeps valid choices", () => {
    const p = sanitizePrefs({ preset: "this_quarter", filters: { lecturer: "L1" }, yearStart: 9 });
    expect(p).toMatchObject({ preset: "this_quarter", yearStart: 9 });
    expect(p.filters.lecturer).toBe("L1");
  });

  it("keeps a custom range only when it is valid", () => {
    expect(sanitizePrefs({ preset: "custom", custom: { unit: "custom", start: "2026-09-01", end: "2026-12-19" } })).toMatchObject({ preset: "custom", custom: { start: "2026-09-01", end: "2026-12-19" } });
    expect(sanitizePrefs({ preset: "custom", custom: { start: "2026-12-19", end: "2026-09-01" } })).toMatchObject({ preset: "this_month", custom: null });
  });

  it("keeps saved reports, fixing a 'show by' the question does not allow", () => {
    const p = sanitizePrefs({ saved: [
      { id: "s1", name: " מרצים לפי חודש ", q: "lecturers", by: "time", kind: "columns" },
      { id: "s2", name: "שבור", q: "lecturers", by: "source", kind: "pie" },
      { id: "s3", name: "שאלה שלא קיימת", q: "nope" },
      { id: "s4", name: "" },
    ] });
    expect(p.saved).toEqual([
      { id: "s1", name: "מרצים לפי חודש", q: "lecturers", by: "time", kind: "columns" },
      { id: "s2", name: "שבור", q: "lecturers", by: "lecturer", kind: "rows" },
    ]);
    expect(sanitizeSaved(null)).toBeNull();
  });
});
