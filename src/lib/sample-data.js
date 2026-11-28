// נתוני דוגמה ריאליים לשלב הראשון (לפני חיבור ל-Monday).
// נושאי RESTART: סיפורים אישיים והשראה, כלים לחיים ולהתמודדות, מודעות ושינוי חברתי.
// קהל ההרצאות: הקהל הרחב.

export const OPPORTUNITY_STATUSES = [
  "חדשה",
  "פרטים אושרו",
  "ממתין לתשובות",
  "מרצה נבחר",
  "אושרה",
  "בוצעה",
];

// נושאי RESTART — משמשים לתיוג מרצים והזמנות
export const TOPIC_THEMES = [
  "סיפורים אישיים והשראה",
  "כלים לחיים ולהתמודדות",
  "מודעות ושינוי חברתי",
];

// מרצים — בסיס הדירוג הוא כמות ההרצאות שבוצעו בלבד.
export const lecturers = [
  { id: "L1", name: "ד״ר מיכל אבני", topics: ["סיפורים אישיים והשראה", "כלים לחיים ולהתמודדות"], lecturesDone: 48, stage: "מרצה בכיר", phone: "050-1234567", email: "michal.avni@example.com", rating: 4.9 },
  { id: "L2", name: "יואב דרור", topics: ["כלים להתמודדות", "מודעות ושינוי חברתי"], lecturesDone: 41, stage: "מרצה בכיר", phone: "052-2223344", email: "yoav.dror@example.com", rating: 4.7 },
  { id: "L3", name: "נועה פרץ", topics: ["כלים לחיים ולהתמודדות", "סיפורים אישיים והשראה"], lecturesDone: 37, stage: "מרצה", phone: "054-4455667", email: "noa.perez@example.com", rating: 4.8 },
  { id: "L4", name: "איתי ברק", topics: ["מודעות ושינוי חברתי", "כלים להתמודדות"], lecturesDone: 29, stage: "מרצה", phone: "053-7788990", email: "itai.barak@example.com", rating: 4.5 },
  { id: "L5", name: "שירה לוי", topics: ["כלים לחיים ולהתמודדות", "מודעות ושינוי חברתי"], lecturesDone: 25, stage: "מרצה", phone: "050-9988776", email: "shira.levy@example.com", rating: 4.6 },
  { id: "L6", name: "רון מזרחי", topics: ["סיפורים אישיים והשראה"], lecturesDone: 22, stage: "מרצה", phone: "052-3344556", email: "ron.mizrahi@example.com", rating: 4.4 },
  { id: "L7", name: "טליה חן", topics: ["כלים לחיים ולהתמודדות"], lecturesDone: 18, stage: "מרצה", phone: "054-1122334", email: "talia.chen@example.com", rating: 4.3 },
  { id: "L8", name: "עמית שגב", topics: ["מודעות ושינוי חברתי"], lecturesDone: 14, stage: "מרצה מתחיל", phone: "050-6677889", email: "amit.shegav@example.com", rating: 4.2 },
];

const ans = (pending, approved, declined, alt) => ({ pending, approved, declined, alt });

// הזמנות / פניות — מקבילות לפריטים בבורד "מכירת הרצאות" ב-Monday.
export const opportunities = [
  { id: "1042", org: "עמותת אור", contact: "דנה כהן", topic: "סיפורים אישיים והשראה", audience: "הקהל הרחב", date: "2026-12-10", time: "10:00", participants: 80, status: "חדשה", lecturer: null, fee: null, preferred: [], answers: ans(0,0,0,0), source: "טופס Monday" },
  { id: "1041", org: "רשת מתנ״סים גוש דן", contact: "אורית שמש", topic: "מודעות ושינוי חברתי", audience: "הקהל הרחב", date: "2026-12-15", time: "18:00", participants: 45, status: "חדשה", lecturer: null, fee: null, preferred: [], answers: ans(0,0,0,0), source: "טופס Monday" },
  { id: "1040", org: "חברת טק אוף", contact: "לירן פריגרין", topic: "כלים לחיים ולהתמודדות", audience: "הקהל הרחב", date: "2026-12-18", time: "09:30", participants: 30, status: "פרטים אושרו", lecturer: null, fee: 3500, preferred: ["L1","L2","L3"], answers: ans(0,0,0,0), source: "טופס Monday" },
  { id: "1039", org: "משרד הרווחה", contact: "שלומית הלוורסן", topic: "כלים להתמודדות", audience: "הקהל הרחב", date: "2026-12-20", time: "11:00", participants: 120, status: "פרטים אושרו", lecturer: null, fee: 5200, preferred: [], answers: ans(0,0,0,0), source: "טלפון" },
  { id: "1038", org: "בית ספר אלון", contact: "רונה בהט", topic: "סיפורים אישיים והשראה", audience: "הקהל הרחב", date: "2026-12-22", time: "13:00", participants: 200, status: "ממתין לתשובות", lecturer: null, fee: 2800, preferred: ["L3","L5"], answers: ans(2,0,0,0), source: "טופס Monday" },
  { id: "1037", org: "עיריית רעננה", contact: "יואב ויטפילד", topic: "מודעות ושינוי חברתי", audience: "הקהל הרחב", date: "2026-12-24", time: "10:00", participants: 60, status: "ממתין לתשובות", lecturer: null, fee: 4000, preferred: ["L1","L4","L6"], answers: ans(3,0,0,0), source: "טופס Monday" },
  { id: "1036", org: "מכללת רופין", contact: "ניר הולנד", topic: "כלים לחיים ולהתמודדות", audience: "הקהל הרחב", date: "2026-12-28", time: "16:00", participants: 90, status: "ממתין לתשובות", lecturer: null, fee: 3200, preferred: ["L4","L7"], answers: ans(1,1,0,0), source: "טופס Monday" },
  { id: "1035", org: "קופת חולים מאוחדת", contact: "טל אדימי", topic: "כלים לחיים ולהתמודדות", audience: "הקהל הרחב", date: "2027-01-05", time: "08:30", participants: 35, status: "מרצה נבחר", lecturer: "L5", fee: 3000, preferred: ["L5","L1"], answers: ans(0,1,1,0), source: "טופס Monday" },
  { id: "1034", org: "מרכז קהילתי ירושלים", contact: "קנג ימאדה", topic: "סיפורים אישיים והשראה", audience: "הקהל הרחב", date: "2027-01-08", time: "19:00", participants: 70, status: "אושרה", lecturer: "L6", fee: 2600, preferred: ["L6"], answers: ans(0,1,0,0), source: "טופס Monday" },
  { id: "1033", org: "תנועת הצופים", contact: "דניאל רוסי", topic: "מודעות ושינוי חברתי", audience: "הקהל הרחב", date: "2027-01-12", time: "15:00", participants: 50, status: "אושרה", lecturer: "L2", fee: 3800, preferred: ["L2","L3"], answers: ans(0,1,0,0), source: "טופס Monday" },
  { id: "1032", org: "חברת סטארט-אפ נקמורה", contact: "איי נקאמורה", topic: "כלים לחיים ולהתמודדות", audience: "הקהל הרחב", date: "2026-11-30", time: "12:00", participants: 25, status: "בוצעה", lecturer: "L7", fee: 2400, preferred: ["L7"], answers: ans(0,1,0,0), source: "טלפון", executionDate: "2026-11-30", paymentStatus: "שולם" },
  { id: "1031", org: "אוניברסיטת בן גוריון", contact: "פטר אנדרסון", topic: "מודעות ושינוי חברתי", audience: "הקהל הרחב", date: "2026-11-26", time: "14:00", participants: 110, status: "בוצעה", lecturer: "L8", fee: 2200, preferred: ["L8","L1"], answers: ans(0,1,0,0), source: "טופס Monday", executionDate: "2026-11-26", paymentStatus: "ממתין" },
  { id: "1030", org: "בנק מזרחי טפחות", contact: "כריס מבקי", topic: "כלים להתמודדות", audience: "הקהל הרחב", date: "2027-01-15", time: "09:00", participants: 40, status: "ממתין לתשובות", lecturer: null, fee: 4500, preferred: ["L1","L2"], answers: ans(2,0,0,0), source: "טופס Monday" },
  { id: "1029", org: "עמותת בת עדן", contact: "הארי קאור", topic: "סיפורים אישיים והשראה", audience: "הקהל הרחב", date: "2027-01-20", time: "17:30", participants: 55, status: "חדשה", lecturer: null, fee: null, preferred: [], answers: ans(0,0,0,0), source: "טופס Monday" },
];

export const statusOrder = (s) => OPPORTUNITY_STATUSES.indexOf(s);

// דירוג מרצים — רק על פי כמות הרצאות שבוצעו, יורד.
export const rankedLecturers = [...lecturers].sort((a, b) => b.lecturesDone - a.lecturesDone);

export const lecturerById = (id) => lecturers.find((l) => l.id === id);

export const opportunityById = (id) => opportunities.find((o) => o.id === String(id));

// "פתוחות" = כל מה שלא בוצעה.
export const openOpportunities = opportunities.filter((o) => o.status !== "בוצעה");

// 3 המומלצים לפי נושא (התאמת נושאים + דירוג לפי כמות הרצאות).
export function recommendLecturers(opportunity, n = 3) {
  const topic = opportunity?.topic;
  const scored = lecturers.map((l) => ({
    l,
    match: l.topics.includes(topic) ? 1 : 0,
  }));
  scored.sort((a, b) => b.match - a.match || b.l.lecturesDone - a.l.lecturesDone);
  return scored.slice(0, n).map((s) => s.l);
}

// המרצה הנוכחי (דמו) — בשלב החיבור ל-Monday ייקבע מהמשתמש המחובר.
export const CURRENT_LECTURER_ID = "L1";
export const currentLecturer = lecturerById(CURRENT_LECTURER_ID);

// פניות זמינות פתוחות למרצה הנוכחי (ממתינות לתשובה).
export const myAvailabilityRequests = [
  { id: "R1", opportunityId: "1037", org: "עיריית רעננה", topic: "מודעות ושינוי חברתי", date: "2026-12-24", time: "10:00", location: "רעננה", participants: 60, fee: 4000, status: "ממתין" },
  { id: "R2", opportunityId: "1040", org: "חברת טק אוף", topic: "כלים לחיים ולהתמודדות", date: "2026-12-18", time: "09:30", location: "ת״א", participants: 30, fee: 3500, status: "ממתין" },
  { id: "R3", opportunityId: "1030", org: "בנק מזרחי טפחות", topic: "כלים להתמודדות", date: "2027-01-15", time: "09:00", location: "ת״א", participants: 40, fee: 4500, status: "ממתין" },
];

// הרצאות שאושרו למרצה הנוכחי ומתקרבות.
export const myUpcomingLectures = [
  { id: "U1", org: "קופת חולים מאוחדת", topic: "כלים לחיים ולהתמודדות", date: "2026-12-09", time: "09:00", location: "ת״א", participants: 35, fee: 3000 },
  { id: "U2", org: "מרכז קהילתי מודיעין", topic: "סיפורים אישיים והשראה", date: "2026-12-21", time: "18:30", location: "מודיעין", participants: 70, fee: 3400 },
  { id: "U3", org: "קופת חולים מאוחדת", topic: "כלים לחיים ולהתמודדות", date: "2027-01-05", time: "08:30", location: "ת״א", participants: 35, fee: 3000 },
];

// הרצאות שביצע המרצה הנוכחי — ללוח הבקרה (מחושב מהנתונים, ללא טבלת סיכום מקומית).
export const myPerformedLectures = [
  { id: "P1", date: "2026-11-20", topic: "סיפורים אישיים והשראה", org: "אוניברסיטת ת״א", location: "ת״א", participants: 150, fee: 3800, rating: 5, paymentStatus: "שולם" },
  { id: "P2", date: "2026-11-12", topic: "כלים לחיים ולהתמודדות", org: "עיריית חולון", location: "חולון", participants: 80, fee: 3200, rating: 4.8, paymentStatus: "שולם" },
  { id: "P3", date: "2026-10-28", topic: "מודעות ושינוי חברתי", org: "מכללת ספיר", location: "שדרות", participants: 95, fee: 3000, rating: 4.9, paymentStatus: "ממתין" },
  { id: "P4", date: "2026-10-15", topic: "סיפורים אישיים והשראה", org: "בית ספר הרצוג", location: "ירושלים", participants: 110, fee: 2600, rating: 4.7, paymentStatus: "ממתין" },
  { id: "P5", date: "2026-09-30", topic: "כלים להתמודדות", org: "מרכז קהילתי באר שבע", location: "באר שבע", participants: 60, fee: 2800, rating: 5, paymentStatus: "שולם" },
  { id: "P6", date: "2026-09-18", topic: "כלים לחיים ולהתמודדות", org: "מתנ״ס רעננה", location: "רעננה", participants: 70, fee: 2900, rating: 4.6, paymentStatus: "שולם" },
];