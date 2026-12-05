import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { OrDivider } from "@/components/auth/parts";
import { loadSignInOptions } from "@/lib/authMfaFlow";
import { startProviderSignIn } from "@/lib/provider-signin";

const PROVIDERS = [
  { id: "google", flag: "enable_google_login", name: "Google" },
  { id: "microsoft", flag: "enable_microsoft_login", name: "Microsoft" },
  { id: "facebook", flag: "enable_facebook_login", name: "Facebook" },
  { id: "apple", flag: "enable_apple_login", name: "Apple" },
];

// השיטות שמוצגות כרגע במסך הכניסה. להחזרת שיטה — מוסיפים אותה לכאן (והיא חייבת להיות מופעלת גם בהגדרות האפליקציה).
const SHOWN_IN_UI = ["google"];
const SHOW_SSO = false;

// כפתורי ההתחברות החיצונית — רק השיטות שמופעלות באפליקציה ומוצגות במסך.
// after: הכפתורים מוצגים מתחת לטופס (הקו המפריד מעליהם).
export function SocialButtons({ returnTo, onError, after = false }) {
  const [options, setOptions] = useState(null);

  useEffect(() => {
    loadSignInOptions()
      .then((info) => setOptions(info?.auth_config || {}))
      .catch(() => setOptions({ enable_google_login: true }));
  }, []);

  if (!options) return <div className={after ? "mt-6 h-12" : "mb-6 h-12"} />;
  const providers = PROVIDERS.filter((p) => SHOWN_IN_UI.includes(p.id) && (options[p.flag] ?? p.id === "google"));
  const sso = SHOW_SSO && (options.enable_sso_login || options.use_workspace_sso);
  if (!providers.length && !sso) return null;

  const go = (id) => startProviderSignIn(id, returnTo).catch((err) => onError(err.message || "ההתחברות נכשלה, נסו שוב"));

  return (
    <>
      {after && (
        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />או<span className="h-px flex-1 bg-border" />
        </div>
      )}
      <div className={after ? "space-y-3" : "mb-6 space-y-3"}>
        {providers.map((p) => (
          <Button key={p.id} type="button" variant="outline" className={after ? "h-12 w-full rounded-xl bg-card text-[15px] font-medium" : "h-12 w-full text-sm font-medium"} onClick={() => go(p.id)}>
            {p.id === "google" && <GoogleIcon className="ml-2 h-5 w-5" />}
            כניסה עם {p.name}
          </Button>
        ))}
        {sso && (
          <Button type="button" variant="outline" className="h-12 w-full text-sm font-medium" onClick={() => go("sso")}>
            כניסה עם SSO
          </Button>
        )}
      </div>
      {!after && <OrDivider />}
    </>
  );
}

export default SocialButtons;