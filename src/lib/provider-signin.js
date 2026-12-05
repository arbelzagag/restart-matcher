import { signInWithProvider } from "@/lib/authMfaFlow";
import { markPendingSocialLogin, clearPendingSocialLogin } from "@/lib/app-session";

// כל התחברות חיצונית (Google, Microsoft, Facebook, Apple, SSO) עוברת מכאן:
// מסמנים שהתחברות יצאה, כדי שהטוקן שיחזור ב-URL יישמר כזהות המשתמש — ולא יתבלבל עם טוקן הבונה.
export async function startProviderSignIn(provider, returnTo, options) {
  markPendingSocialLogin();
  try {
    return await signInWithProvider(provider, returnTo, options);
  } catch (err) {
    clearPendingSocialLogin();
    throw err;
  }
}