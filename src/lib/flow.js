// מקור האמת לרצף השלבים ותנאי המעבר ביניהם — משותף לכל פופאפי הלוח.
// כל שלב: מספר, סטטוס, תווית, השלב הבא, תנאי מעבר, ותיאור קצר.
// השלבים מתייחסים לסטטוסים הפנימיים מתוך stages.js.

export const FLOW = {
  "חדשה": {
    num: 1,
    status: "חדשה",
    label: "חזרה ללקוח",
    short: "אימות פרטים ומחיר מול הלקוח",
    nextStatus: "פרטים אושרו",
    canAdvance: (o) => !!(o.org && o.date),
  },
  "פרטים אושרו": {
    num: 2,
    status: "פרטים אושרו",
    label: "פנייה למרצים",
    short: "בחירת מרצים ושליחת בקשות זמינות",
    nextStatus: "ממתין לתשובות",
    canAdvance: (o) => (o.invited?.length || o.preferred?.length || 0) > 0,
  },
  "ממתין לתשובות": {
    num: 3,
    status: "ממתין לתשובות",
    label: "בחירת מרצה",
    short: "מעקב תשובות ובחירת מרצה מתוך המאשרים",
    nextStatus: "מרצה נבחר",
    canAdvance: (o) => {
      // ״מעוניין/ת״ במועד פתוח (בלי מועד שמור) אינו אישור זמינות.
      const approved = (o.invited || []).filter((r) => r.status === "approved" && r.proposedDate).length;
      return approved > 0 || (o.answers?.approved || 0) > 0;
    },
  },
  "מרצה נבחר": {
    num: 4,
    status: "מרצה נבחר",
    label: "אישור ושליחה",
    short: "שליחת אישור למרצה הנבחר וללקוח",
    nextStatus: "אושרה",
    canAdvance: (o) => !!o.lecturer,
  },
  "אושרה": {
    num: 5,
    status: "אושרה",
    label: "סימון בוצעה",
    short: "סימון כבוצעה לאחר ההרצאה",
    nextStatus: "בוצעה",
    canAdvance: () => true,
  },
};

// שלבי התהליך הפעילים לתצוגת התקדמות (השלב הסופי "בוצעה" אינו חלק מהרצף הפעיל).
export const FLOW_STEPS = ["חדשה", "פרטים אושרו", "ממתין לתשובות", "מרצה נבחר", "אושרה"]
  .map((s) => FLOW[s]);

// מסנכרן ספירת תשובות ממערך invited — שומר על עקביות בין החלונות ללוח (הנקודות בכרטיסים).
// בקשות שבוטלו וטיוטות אינן נספרות כבקשות פעילות.
export function syncAnswers(invited = []) {
  const answers = { approved: 0, declined: 0, pending: 0, interested: 0, alt: 0 };
  invited.forEach((r) => {
    if (r.status === "cancelled" || r.sendStatus === "draft") return;
    if (r.status === "approved" && !r.proposedDate) answers.interested += 1;
    else if (r.status === "approved") answers.approved += 1;
    else if (r.status === "declined" && r.altDate) answers.alt += 1;
    else if (r.status === "declined") answers.declined += 1;
    else answers.pending += 1;
  });
  return answers;
}