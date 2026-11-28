// מיפוי סטטוסים פנימיים לשלבי תצוגה — הנתונים עצמם אינם משתנים, רק התווית והצבע.
export const STAGES = [
  {
    num: 1,
    status: "חדשה",
    label: "פנייה חדשה",
    fg: "212 69% 39%",
    bg: "213 69% 94%",
  },
  {
    num: 2,
    status: "פרטים אושרו",
    label: "בירור ומחיר",
    fg: "267 44% 44%",
    bg: "264 52% 94%",
  },
  {
    num: 3,
    status: "ממתין לתשובות",
    label: "בקשות למרצים",
    fg: "327 54% 41%",
    bg: "330 71% 95%",
  },
  {
    num: 4,
    status: "מרצה נבחר",
    label: "בחירת מרצה",
    fg: "45 100% 24%",
    bg: "47 85% 89%",
  },
  {
    num: 5,
    status: "אושרה",
    label: "מתוכננת",
    fg: "116 44% 29%",
    bg: "105 38% 92%",
  },
  {
    num: 6,
    status: "בוצעה",
    label: "אחרי ההרצאה",
    fg: "194 13% 33%",
    bg: "190 17% 93%",
  },
];

export const stageByStatus = (status) => STAGES.find((s) => s.status === status) || STAGES[0];
export const stageByNum = (num) => STAGES.find((s) => s.num === num) || STAGES[0];