// ── ה-webhook מ-Monday: מצב, ויצירת מפתח. למנהל בלבד. ──
// המפתח נוצר בדפדפן ולא נשמר בשום מקום: שומרים אותו בסוד ב-Base44, ואצל השולח בכותרת x-api-key.
import { useEffect, useState } from "react";
import { CircleCheck, CircleAlert, Copy, KeyRound, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MONDAY_WEBHOOK } from "@/lib/monday/webhook/config";
import { newKey } from "@/lib/monday/webhook/keys";
import { mondayWebhookStatus } from "@/lib/monday-webhook-fns";

function StatusLine({ ok, children }) {
  const Icon = ok ? CircleCheck : CircleAlert;
  return (
    <li className="flex items-start gap-2">
      <Icon className={`mt-0.5 size-4 shrink-0 ${ok ? "text-emerald-700" : "text-amber-700"}`} aria-hidden />
      <span>{children}</span>
    </li>
  );
}

function CopyField({ label, value }) {
  const copy = async () => {
    await navigator.clipboard.writeText(value);
    toast.success("הועתק");
  };
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="flex items-start gap-2">
        <code dir="ltr" className="min-w-0 flex-1 break-all rounded-lg bg-muted p-2 text-left text-xs">
          {value}
        </code>
        <Button type="button" variant="outline" size="sm" onClick={copy} aria-label={`העתקה: ${label}`}>
          <Copy className="size-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}

export function MondayWebhookCard() {
  const [origin, setOrigin] = useState("");
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(null);

  const load = async () => {
    setBusy(true);
    setError(null);
    try {
      setStatus(await mondayWebhookStatus());
    } catch (e) {
      setError(e?.message || "שגיאה בקריאת המצב");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    setOrigin(window.location.origin);
    load();
  }, []);

  const url = `${origin}${MONDAY_WEBHOOK.path}`;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-3 p-4">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">Webhook מ-Monday</h2>
        <p className="text-sm text-muted-foreground">
          הכתובת מקבלת התראות מבורדי test_sync, ומעבירה את ה-JSON שהתקבל לכתובת ההעברה. היא לא עושה שום פעולה על סמך ההתראה. ערכים בעמודות פרטי הבנק
          מוחלפים ב"(מולא)". המפתח נשלח בכותרת <code dir="ltr">{MONDAY_WEBHOOK.tokenHeader}</code>.
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {origin && <CopyField label="הכתובת (POST)" value={url} />}

      {status && (
        <ul className="space-y-1 text-sm">
          <StatusLine ok={status.keys > 0}>
            {status.keys > 0 ? `מפתחות פעילים: ${status.keys}` : "אין מפתח פעיל"} (סוד <code dir="ltr">{MONDAY_WEBHOOK.keysSecret}</code>)
          </StatusLine>
          <StatusLine ok={Boolean(status.forwardHost)}>
            {status.forwardHost ? (
              <>
                כתובת ההעברה: <code dir="ltr">{status.forwardHost}</code>
              </>
            ) : status.forwardSet ? (
              "כתובת ההעברה לא תקינה (צריכה להתחיל ב-https://)"
            ) : (
              "אין כתובת העברה"
            )}{" "}
            (סוד <code dir="ltr">{MONDAY_WEBHOOK.forwardSecret}</code>)
          </StatusLine>
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => setKey(newKey())}>
          <KeyRound className="size-4" aria-hidden />
          יצירת מפתח חדש
        </Button>
        <Button type="button" variant="outline" onClick={load} disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
          בדיקת מצב
        </Button>
      </div>

      {key && (
        <div className="space-y-3 rounded-lg border p-3">
          <CopyField label={`המפתח: לשמירה בסוד ${MONDAY_WEBHOOK.keysSecret}, ואצל השולח בכותרת ${MONDAY_WEBHOOK.tokenHeader}`} value={key} />
          <p className="text-xs text-muted-foreground">
            המפתח לא נשמר בשום מקום, ונעלם ברענון העמוד. כדי להחליף מפתח בלי הפסקה: שומרים בסוד את החדש ואת הישן מופרדים בפסיק, מעדכנים את הכותרת אצל
            השולח, ואז מוחקים את הישן מהסוד.
          </p>
        </div>
      )}
    </section>
  );
}
