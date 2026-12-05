import { readAppUserToken, clearAppUserToken, claimSocialLoginToken } from "@/lib/app-session";

const isBrowser = typeof window !== "undefined";

const isClearAccessTokenRequested = () =>
  isBrowser && new URLSearchParams(window.location.search).get("clear_access_token") === "true";

const clearStoredAccessToken = () => {
  window.localStorage.removeItem("base44_access_token");
  window.localStorage.removeItem("token");
  clearAppUserToken();
};

// הטוקן שה-SDK שמר (base44_access_token) — עלול להיות משכתב על-ידי getAccessToken
// שקורא את טוקן הבונה מה-URL, ולכן הוא אמין פחות מהמפתח העצמאי של האפליקציה.
function resolveSdkToken() {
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

// מסיר את טוקן הבונה מה-URL כשיש כבר משתמש מחובר, כדי ש-getAccessToken של ה-SDK
// לא ימצא אותו ב-URL ולא ישכתב אותו על גבי הטוקן השמור.
function stripUrlAccessToken() {
  if (!isBrowser || !window.location) return;
  try {
    const params = new URLSearchParams(window.location.search);
    if (!params.has("access_token")) return;
    params.delete("access_token");
    const rest = params.toString();
    const hash = window.location.hash || "";
    window.history.replaceState({}, document.title, `${window.location.pathname}${rest ? `?${rest}` : ""}${hash}`);
  } catch {
    // שגיאת היסטוריה — מתעלמים
  }
}

export function getAppParams() {
  if (isClearAccessTokenRequested()) clearStoredAccessToken();
  const urlToken = resolveUrlToken();
  // חזרה מהתחברות Google: הטוקן ב-URL שייך למשתמש שהתחבר — נשמר כטוקן האפליקציה.
  const appUserToken = claimSocialLoginToken(urlToken) || readAppUserToken();
  const sdkToken = resolveSdkToken();
  // עדיפות לטוקן המשתמש המחובר (מפתח עצמאי), אחריו הטוקן של ה-SDK, ורק לבסוף טוקן הבונה מה-URL.
  const token = appUserToken || sdkToken || urlToken;
  // כשיש משתמש מחובר, מנקים את טוקן הבונה מה-URL כדי למנוע השתלטות על הזהות בטעות.
  if (appUserToken && urlToken) stripUrlAccessToken();
  return {
    appId: import.meta.env.VITE_BASE44_APP_ID,
    token: token ?? undefined,
    functionsVersion:
      (isBrowser && new URLSearchParams(window.location.search).get("functions_version")?.trim()) ||
      import.meta.env.VITE_BASE44_FUNCTIONS_VERSION,
    appBaseUrl: import.meta.env.VITE_BASE44_APP_BASE_URL,
  };
}