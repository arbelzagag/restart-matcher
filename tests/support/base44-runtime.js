// תחליף ל-base44:runtime בבדיקות: סודות נקבעים מהבדיקה עצמה עם setSecret.
const store = new Map();

export const secrets = { get: (name) => store.get(name) };
export const setSecret = (name, value) => (value == null ? store.delete(name) : store.set(name, value));
export const clearSecrets = () => store.clear();

// עבודת רקע שהשרת ביקש להמשיך אחרי התשובה (waitUntil). flushBackground מחכה שהיא תסתיים.
const background = [];
export const waitUntil = (promise) => void background.push(promise);
export const flushBackground = async () => {
  while (background.length) await background.shift();
};
