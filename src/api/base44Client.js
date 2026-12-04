import { createClient } from "@base44/sdk";
import { getAppParams } from "@/lib/app-params";
import { clearAppUserToken } from "@/lib/app-session";

const { appId, token, functionsVersion, appBaseUrl } = getAppParams();

export const base44 = createClient({ appId, token: token ?? undefined, functionsVersion, serverUrl: "", appBaseUrl });

// עוטף את ההתנתקות כדי לנקות גם את המפתח העצמאי של טוקן המשתמש.
// ה-SDK מנקה רק את base44_access_token ו-token; בלי ניקוי המפתח הזה, המרצה
// היה נשאר מזוהה אחרי התנתקות בגלל העדפת המפתח העצמאי ב-app-params.
// סשן שפג תוקפו: מוחקים את הטוקן השמור כדי שלא יישלח שוב ולא יגבר על התחברות חדשה.
const _sdkMe = base44.auth.me.bind(base44.auth);
base44.auth.me = async (...args) => {
  try {
    return await _sdkMe(...args);
  } catch (err) {
    if (err?.status === 401) clearAppUserToken();
    throw err;
  }
};

const _sdkLogout = base44.auth.logout.bind(base44.auth);
base44.auth.logout = (redirectUrl) => {
  clearAppUserToken();
  return _sdkLogout(redirectUrl);
};