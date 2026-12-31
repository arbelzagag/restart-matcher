// ייצוא של הדוח שפתוח על המסך.
import { describe, it, expect } from "vitest";
import { viewCsv } from "@/lib/reports";

const report = { opportunities: [], accounts: new Map() };

describe("export of the open report", () => {
  it("writes the title, the answer, the table behind the chart and the side list", () => {
    const csv = viewCsv(report, [], {
      title: "כמה בוטלו, ולמה?", range: "השנה", answer: "3 הרצאות בוטלו", byLabel: "מרצה",
      visual: { legend: [{ label: "התקיימו" }, { label: "בוטלו" }], groups: [{ label: "דנה", parts: [{ label: "התקיימו", value: 5, ids: [] }, { label: "בוטלו", value: 2, ids: [] }] }] },
      side: { title: "ההרצאות שבוטלו", rows: [], cancelled: [{ label: "עירייה", day: "2026-12-01", lecturer: "דנה", reason: "תקציב" }] },
    });
    const lines = csv.replace(/^\uFEFF/, "").split("\r\n");
    expect(lines.slice(0, 3)).toEqual(["דוח,\"כמה בוטלו, ולמה?\"", "תקופה,השנה", "תשובה,3 הרצאות בוטלו"]);
    expect(lines).toContain("מרצה,התקיימו,בוטלו,סה״כ");
    expect(lines).toContain("דנה,5,2,7");
    expect(lines).toContain("עירייה,2026-12-01,דנה,תקציב");
  });

  it("a funnel exports its steps", () => {
    const csv = viewCsv(report, [], { title: "פניות", visual: { steps: [{ label: "נכנסו", value: 10 }, { label: "נסגרו", value: 4 }] } });
    expect(csv).toContain("נכנסו,10");
    expect(csv).toContain("נסגרו,4");
  });
});
