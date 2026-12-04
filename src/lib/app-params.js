const isBrowser = typeof window !== "undefined";

const isClearAccessTokenRequested = () =>
  isBrowser && new URLSearchParams(window.location.search).get("clear_access_token") === "true";

const clearStoredAccessToken = () => {
  window.localStorage.removeItem("base44_access_token");
  window.localStorage.removeItem("token");
};

// בפריוויו של העורך מוזרק טוקן הבונה (?access_token=...) בכל רענון. ברירת המחדל של ה־SDK
// (getAccessToken) קוראת את הטוקן מה־URL לפני localStorage ומשכתבת את הטוקן של המשתמש
// שהתחבר לאפליקציה. לכן קוראים ישירות מ־localStorage: אם יש טוקן של משתמש אפליקציה — הוא
// מנצח את טוקן הבונה מה־URL; רק אם אין טוקן שמור נופלים בחזרה לטוקן ה־URL כדי שהפריוויו
// ימשיך לעבוד כשאין משתמש אפליקציה מחובר.
function resolveStoredToken() {
  if (!isBrowser) return null;
  try {
    return window.localStorage.getItem("base44_access_token");
  } catch {
    return null;
  }
}

function resolveUrlToken() {
  if (!isBrowser || !window.location) return null;
  try {
    return new URLSearchParams(window.location.search).get("access_token");
  } catch {
    return null;
  }
}

export function getAppParams() {
  if (isClearAccessTokenRequested()) clearStoredAccessToken();
  const stored = resolveStoredToken();
  const urlToken = resolveUrlToken();
  // עדיפות לטוקן המשתמש שהתחבר לאפליקציה (localStorage) על פני טוקן הבונה מה־URL.
  const token = stored || urlToken;
  return {
    appId: import.meta.env.VITE_BASE44_APP_ID,
    token: token ?? undefined,
    functionsVersion: (isBrowser && new URLSearchParams(window.location.search).get("functions_version")?.trim()) || import.meta.env.VITE_BASE44_FUNCTIONS_VERSION,
    appBaseUrl: import.meta.env.VITE_BASE44_APP_BASE_URL,
  };
}