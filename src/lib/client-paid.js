// ״הושלמה״ — הרצאה שהתקיימה והלקוח שילם עליה: יוצאת מהלוח ועוברת לרשימת ״הושלמו״ בלוח ההרצאות.
// אין שדה חדש: הסימון הוא client_payment_status = paid, שכבר קיים בטבלה (ולא נכתב למאנדי).
// הרצאה ללא חיוב (התנדבות / ״ללא חיוב״) — אין תשלום לסמן. ״סיום טיפול״ שומר את אותו ערך, והמסכים מציגים ״הטיפול הסתיים״.
// ההבחנה נחוצה כי not_required נקבע אוטומטית כבר באישור ההזמנה, ולכן לא מעיד שהטיפול הסתיים.
export const PAID = "paid";

export const isFreeRecord = (o) => o.is_volunteer === true || o.no_client_charge === true;
export const isClosedRecord = (o) => o.sales_status === "approved" && o.operational_status === "completed" && o.client_payment_status === PAID;

// הסטטוס שאליו חוזרים כשמבטלים את הסימון, אם לא ידוע מה היה קודם.
export const openPaymentStatus = (o) => (isFreeRecord(o) ? "not_required" : "pending");

export const amountText = (fee) => (fee == null || fee === "" ? "" : `₪${Number(fee).toLocaleString("he-IL")}`);
