// לוגיקת שלבי הלוח — גרסת קליינט (טהורה, ללא תלויות שרת).
// משוכפל מ-views.server.js לשימוש בצד הלקוח.

const CLOSED = "closed";
const STAGE_BY_SALES = {
  new: "חדשה",
  in_review: "פרטים אושרו",
  proposal: "פרטים אושרו",
  closing: "פרטים אושרו",
  did_not_happen: CLOSED,
  future_opportunity: CLOSED,
};
const STAGE_BY_APPROVED_OP = {
  not_started: "ממתין לתשובות",
  awaiting_assignment: "ממתין לתשובות",
  coordinating: "ממתין לתשובות",
  availability_received: "מרצה נבחר",
  assigned: "אושרה",
  completed: "בוצעה",
  cancelled: CLOSED,
  not_held: CLOSED,
};

export function boardOf(o) {
  const stage = o.sales_status === "approved" ? STAGE_BY_APPROVED_OP[o.operational_status] : STAGE_BY_SALES[o.sales_status];
  if (!stage) return { boardState: "unknown", stage: null };
  if (stage === CLOSED) return { boardState: "closed", stage: null };
  return { boardState: stage === "בוצעה" ? "done" : "open", stage };
}

const STAGE_BY_OP = {
  not_started: "פרטים אושרו",
  awaiting_assignment: "פרטים אושרו",
  coordinating: "ממתין לתשובות",
  availability_received: "מרצה נבחר",
  assigned: "אושרה",
  completed: "בוצעה",
  not_held: "בוצעה",
  cancelled: "בוטלה",
};
const legacyStageOf = (o) => (o.sales_status !== "approved" ? "חדשה" : STAGE_BY_OP[o.operational_status] || "חדשה");

export const stageOf = (o) => boardOf(o).stage || legacyStageOf(o);