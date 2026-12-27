// נושא ההרצאה — שדה רשות. הכותרת הראשית היא תמיד שם הארגון (בלקוח פרטי: שם הפונה);
// הנושא מוצג כשורת משנה אחידה: ״נושא: …״, וכשאין — ״נושא: טרם הושלם״ (מידע בלבד, לא חובה).
export const TOPIC_PENDING = "טרם הושלם";
export const topicText = (topic) => String(topic || "").trim() || TOPIC_PENDING;
export const topicLine = (topic) => `נושא: ${topicText(topic)}`;
