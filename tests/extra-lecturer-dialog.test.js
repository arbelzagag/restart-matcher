// אזהרת מרצה נוסף: הכפתור שסוגר בלי לשלוח נקרא ״ביטול״ (החלטת Drop 1).
import { describe, it, expect, vi } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// רכיבי הדיאלוג מוצגים כרגיל בלי חלון צף, כדי שאפשר יהיה לקרוא את הטקסט.
vi.mock("@/components/ui/alert-dialog", () => {
  const pass = (tag) => ({ children }) => h(tag, null, children);
  return {
    AlertDialog: pass("div"), AlertDialogContent: pass("div"), AlertDialogHeader: pass("div"), AlertDialogTitle: pass("h2"),
    AlertDialogDescription: pass("div"), AlertDialogFooter: pass("div"), AlertDialogAction: pass("button"), AlertDialogCancel: pass("button"),
  };
});

const { default: ExtraLecturerConfirmDialog } = await import("@/components/admin/inquiry/ExtraLecturerConfirmDialog");

describe("אזהרת מרצה נוסף", () => {
  it("הכפתורים: ״שלח בכל זאת״ ו״ביטול״", () => {
    const html = renderToStaticMarkup(h(ExtraLecturerConfirmDialog, { open: true, preferredNames: ["דנה כהן"], extraNames: ["אבי מזרחי"], onConfirm() {}, onCancel() {} }));
    expect(html).toContain("<button>שלח בכל זאת</button>");
    expect(html).toContain("<button>ביטול</button>");
    expect(html).not.toContain("לא עכשיו");
  });
});
