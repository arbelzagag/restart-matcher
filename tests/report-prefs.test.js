import { describe, it, expect } from "vitest";
import { sanitizePrefs, sanitizeView, moveCard, DEFAULT_VIEW, BUILT_IN_VIEWS } from "@/lib/report-prefs";

describe("report prefs", () => {
  it("falls back to defaults for broken saved values", () => {
    const p = sanitizePrefs({ view: { preset: "nope", compare: "x", grain: 5, order: ["bad"], filters: { lecturer: 7 } }, yearStart: 4, savedViews: "x" });
    expect(p.view).toEqual(DEFAULT_VIEW);
    expect(p.yearStart).toBe(1);
    expect(p.savedViews).toEqual([]);
  });

  it("keeps valid choices", () => {
    const v = sanitizeView({ preset: "custom", custom: { unit: "custom", start: "2026-09-01", end: "2026-12-19" }, compare: "last_year", grain: "week", order: ["held", "trend", "held"], filters: { lecturer: "L1" } });
    expect(v).toMatchObject({ preset: "custom", compare: "last_year", grain: "week", order: ["held", "trend"] });
    expect(v.filters.lecturer).toBe("L1");
    expect(v.custom.start).toBe("2026-09-01");
  });

  it("keeps saved views and a September year", () => {
    const p = sanitizePrefs({ yearStart: 9, activeViewId: "v1", savedViews: [{ id: "v1", name: " ישיבת צוות ", state: { preset: "this_year" } }, { id: "v2", name: "" }] });
    expect(p.yearStart).toBe(9);
    expect(p.savedViews).toHaveLength(1);
    expect(p.savedViews[0]).toMatchObject({ name: "ישיבת צוות", state: { preset: "this_year" } });
    expect(p.activeViewId).toBe("v1");
  });

  it("every built-in view is valid", () => {
    for (const v of BUILT_IN_VIEWS) expect(sanitizeView(v.state)).toEqual(v.state);
  });

  it("moves a card among cards of the same kind only", () => {
    const order = ["held", "trend", "newInquiries", "loss"];
    expect(moveCard(order, "newInquiries", -1)).toEqual(["newInquiries", "trend", "held", "loss"]);
    expect(moveCard(order, "held", -1)).toEqual(order);
    expect(moveCard(order, "loss", -1)).toEqual(["held", "loss", "newInquiries", "trend"]);
  });
});
