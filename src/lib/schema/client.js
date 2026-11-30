// צד לקוח: הופך תשובת שמירה שנדחתה לשגיאה עם שגיאות לפי שדה.
export class FieldErrorsError extends Error {
  constructor(errors) {
    super(errors?._form || "יש שדות שצריך לתקן");
    this.fieldErrors = errors || {};
  }
}

export function unwrap(result) {
  if (result?.ok === false) throw new FieldErrorsError(result.errors);
  return result?.ok === true ? result.record : result;
}

export const fieldErrorsOf = (error) => error?.fieldErrors || null;

// טקסט אחד לטוסט: הודעה כללית או השגיאה הראשונה.
export function errorText(error) {
  const fe = fieldErrorsOf(error);
  if (!fe) return null;
  return fe._form || Object.values(fe)[0] || "יש שדות שצריך לתקן";
}