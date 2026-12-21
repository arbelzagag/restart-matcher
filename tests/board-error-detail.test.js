// מסך השגיאה של הלוח מציג את פרטי הכשל — כדי לדעת מה קרה.
import { describe, it, expect } from "vitest";
import { errorDetail } from "@/lib/opportunityStore";

describe("פרטי שגיאת טעינה", () => {
  it("קוד ה-HTTP והודעת השגיאה", () => {
    expect(errorDetail(Object.assign(new Error("Rate limit exceeded: entity_list allows 350 requests per 60s"), { status: 429 })))
      .toBe("429 · Rate limit exceeded: entity_list allows 350 requests per 60s");
    expect(errorDetail(new Error("fetch failed"))).toBe("fetch failed");
    expect(errorDetail(null)).toBe("שגיאה לא ידועה");
  });
});
