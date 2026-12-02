// מיפוי סטטוסים פנימיים לשלבי תצוגה — הנתונים עצמם אינם משתנים, רק התווית והצבע.
export const STAGES = [
  {
    num: 1,
    status: "חדשה",
    label: "פנייה חדשה",
    fg: "184 71% 26%",
    bg: "200 29% 97%",
  },
  {
    num: 2,
    status: "פרטים אושרו",
    label: "בירור ומחיר",
    fg: "202 56% 38%",
    bg: "200 29% 97%",
  },
  {
    num: 3,
    status: "ממתין לתשובות",
    label: "בקשות למרצים",
    fg: "267 33% 44%",
    bg: "200 29% 97%",
  },
  {
    num: 4,
    status: "מרצה נבחר",
    label: "בחירת מרצה",
    fg: "38 75% 31%",
    bg: "200 29% 97%",
  },
  {
    num: 5,
    status: "אושרה",
    label: "מתוכננת",
    fg: "144 56% 27%",
    bg: "200 29% 97%",
  },
  {
    num: 6,
    status: "בוצעה",
    label: "אחרי ההרצאה",
    fg: "202 12% 40%",
    bg: "200 29% 97%",
  },
];

export const stageByStatus = (status) => STAGES.find((s) => s.status === status) || STAGES[0];
export const stageByNum = (num) => STAGES.find((s) => s.num === num) || STAGES[0];