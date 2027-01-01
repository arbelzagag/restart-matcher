// ── ה-webhook מ-Monday: מצב, יצירת מפתח והיומן. למנהל בלבד. ──
// המפתח נוצר בדפדפן ולא נשמר בשום מקום: שומרים אותו בסוד ב-Base44, ואצל Monday בתוך הכתובת (?key=).
import { useEffect, useRef, useState } from "react";
import { Bot, CircleCheck, CircleAlert, Copy, Download, ExternalLink, KeyRound, Loader2, Pause, Play, RefreshCw, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MONDAY_WEBHOOK, WEBHOOK_EVENT_LABELS } from "@/lib/monday/webhook/config";
import { newKey } from "@/lib/monday/webhook/keys";
import { MONDAY_WEBHOOK_POLL } from "@/lib/monday/webhook/poll-config";
import { MONDAY_BACKGROUND } from "@/lib/monday/background";
import { mondayWebhookEvents, mondayWebhookPoll, mondayWebhookStatus } from "@/lib/monday-webhook-fns";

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

const timeText = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
};

const prettyJson = (text) => {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return String(text);
  }
};

// כמה פעולות של הסנכרון נשמרות ברשימה בעמוד (רק בזמן שהעמוד פתוח).
const ACTIONS_KEEP = 30;

// מה הסנכרון עשה במשיכה אחת, במילים.
function syncText(s) {
  if (!s) return null;
  const parts = [];
  if (s.synced) parts.push(`סונכרנו ${s.synced}`);
  if (s.unchanged) parts.push(`בלי שינוי ${s.unchanged}`);
  if (s.failed) parts.push(`נכשלו ${s.failed}`);
  if (s.other) parts.push(`לא סונכרנו ${s.other}`);
  const skipped = Object.values(s.skipped || {}).reduce((a, b) => a + b, 0);
  if (skipped) parts.push(`דולגו ${skipped}${s.skipped?.own ? ` (מהן ${s.skipped.own} של הסנכרון עצמו)` : ""}`);
  if (s.toBase44 || s.toMonday) parts.push(`שדות ל-Base44: ${s.toBase44 || 0}, ל-Monday: ${s.toMonday || 0}`);
  if (s.propagated) parts.push(`עודכנו בבורדים אחרים: ${s.propagated}`);
  return parts.length ? `סנכרון: ${parts.join(", ")}` : null;
}

// סיכום משיכה אחת, במילים.
function pollText(r) {
  const parts = [`התקבלו ${r.received}`, `נשמרו ${r.logged}`];
  if (r.duplicate) parts.push(`כפולות ${r.duplicate}`);
  if (r.otherBoard) parts.push(`מבורד אחר ${r.otherBoard}`);
  if (r.challenge) parts.push(`אימות כתובת ${r.challenge}`);
  if (r.empty) parts.push(`ריקות ${r.empty}`);
  if (r.invalid) parts.push(`לא תקינות ${r.invalid}`);
  if (r.failed) parts.push(`לא נשמרו ${r.failed}`);
  if (r.reportError) parts.push(`הדיווח ל-n8n נכשל: ${r.reportError}`);
  return parts.join(", ");
}

function Tag({ children, tone = "muted" }) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    sync: "bg-sky-100 text-sky-900",
    warn: "bg-amber-100 text-amber-900",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${tones[tone]}`}>{children}</span>;
}

const ACTION_TONE = { synced: "sync", failed: "warn", not_attempted: "warn" };
const ACTION_LABEL = { synced: "סונכרן", unchanged: "בלי שינוי", failed: "נכשל", not_attempted: "לא הספיק", skipped: "דולג", unlinked: "לא מקושר", other_item: "פריט אחר", copy_unlinked: "העתק — נותק" };

// פעולה אחת של הסנכרון: ההתראה, מה נעשה, וקישור לרשומה באפליקציה.
function ActionRow({ a }) {
  const label = WEBHOOK_EVENT_LABELS[a.type] || a.type || "לא ידוע";
  const board = MONDAY_WEBHOOK.boardNames[a.boardId] || (a.boardId ? `בורד ${a.boardId}` : null);
  return (
    <li className="space-y-1 rounded-lg border p-2 text-sm">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Tag tone={ACTION_TONE[a.status] || "muted"}>{ACTION_LABEL[a.status] || a.status}</Tag>
        <span className="font-medium">{label}</span>
        {board && <span className="text-muted-foreground">· {board}</span>}
        {a.itemId && (
          <span className="text-muted-foreground">
            · פריט <span dir="ltr">{a.itemId}</span>
          </span>
        )}
        <span className="ms-auto text-xs text-muted-foreground">{timeText(a.at)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span>{a.note}</span>
        {a.route && a.recordId && (
          <a href={`/${a.route}/${a.recordId}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary underline-offset-2 hover:underline">
            <ExternalLink className="size-3" aria-hidden />
            פתיחת הרשומה
          </a>
        )}
      </div>
    </li>
  );
}

function EventRow({ e, keyUserId }) {
  const label = WEBHOOK_EVENT_LABELS[e.type] || e.type || "לא ידוע";
  const board = MONDAY_WEBHOOK.boardNames[e.boardId] || (e.boardId ? `בורד ${e.boardId}` : null);
  const bySync = Boolean(keyUserId && e.userId && e.userId === keyUserId);
  return (
    <li className="space-y-1 rounded-lg border p-2 text-sm">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-medium">{label}</span>
        {board && <span className="text-muted-foreground">· {board}</span>}
        {e.itemId && (
          <span className="text-muted-foreground">
            · פריט <span dir="ltr">{e.itemId}</span>
          </span>
        )}
        {e.columnId && (
          <span className="text-muted-foreground">
            · עמודה <code dir="ltr">{e.columnId}</code>
          </span>
        )}
        <span className="ms-auto text-xs text-muted-foreground">{timeText(e.receivedAt)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {e.userId && (
          <Tag tone={bySync ? "sync" : "muted"}>
            {bySync && <Bot className="size-3" aria-hidden />}
            {bySync ? "הסנכרון" : "משתמש"} <span dir="ltr">{e.userId}</span>
          </Tag>
        )}
        {e.subscriptionId && (
          <Tag>
            webhook <span dir="ltr">{e.subscriptionId}</span>
          </Tag>
        )}
        {e.retry && (
          <Tag tone="warn">
            <RotateCcw className="size-3" aria-hidden />
            שליחה חוזרת
          </Tag>
        )}
        {e.outcome === "other_board" && <Tag tone="warn">בורד שאינו ברשימה: נשמרו רק המזהים</Tag>}
      </div>
      {e.payload && (
        <details>
          <summary className="cursor-pointer text-xs text-muted-foreground">ה-JSON שהתקבל</summary>
          <pre dir="ltr" className="mt-1 max-h-64 overflow-auto rounded-lg bg-muted p-2 text-left text-xs">
            {prettyJson(e.payload)}
          </pre>
        </details>
      )}
    </li>
  );
}

export function MondayWebhookCard() {
  const [origin, setOrigin] = useState("");
  const [status, setStatus] = useState(null);
  const [log, setLog] = useState(null);
  const [error, setError] = useState(null);
  const [logError, setLogError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(null);
  const [auto, setAuto] = useState(false);
  const [polling, setPolling] = useState(false);
  const [pollResult, setPollResult] = useState(null);
  const [pollError, setPollError] = useState(null);
  const [actions, setActions] = useState([]);
  const inFlight = useRef(false);

  const load = async () => {
    setBusy(true);
    setError(null);
    setLogError(null);
    const [s, l] = await Promise.allSettled([mondayWebhookStatus(), mondayWebhookEvents()]);
    if (s.status === "fulfilled") setStatus(s.value);
    else setError(s.reason?.message || "שגיאה בקריאת המצב");
    if (l.status === "fulfilled") setLog(l.value);
    else setLogError(l.reason?.message || "שגיאה בקריאת היומן");
    setBusy(false);
  };

  // רענון היומן בלבד, בלי קריאה ל-Monday: משתמש מפתח ה-API כבר ידוע.
  const reloadEvents = async () => {
    try {
      const l = await mondayWebhookEvents({ data: { withKeyUser: false } });
      setLog((prev) => ({ ...l, keyUser: prev?.keyUser ?? null, keyUserError: prev?.keyUserError ?? null }));
    } catch (e) {
      setLogError(e?.message || "שגיאה בקריאת היומן");
    }
  };

  // משיכה אחת מ-n8n. לא מתחילים משיכה חדשה לפני שהקודמת הסתיימה.
  const pollOnce = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setPolling(true);
    try {
      const r = await mondayWebhookPoll();
      setPollError(r.configured ? null : "המשיכה לא מוגדרת: חסרים הסודות של n8n");
      if (r.configured) {
        setPollResult(r);
        // החדשות למעלה. ההד של הכתיבה של הסנכרון לא מגיע לכאן (רק נספר בסיכום).
        if (r.actions?.length) setActions((prev) => [...[...r.actions].reverse(), ...prev].slice(0, ACTIONS_KEEP));
        if (r.logged + r.otherBoard + r.challenge > 0) await reloadEvents();
      } else setAuto(false);
    } catch (e) {
      setPollError(e?.message || "שגיאה במשיכה מ-n8n");
    } finally {
      inFlight.current = false;
      setPolling(false);
    }
  };

  useEffect(() => {
    setOrigin(window.location.origin);
    load();
  }, []);

  // משיכה אוטומטית: מיד, ואחר כך כל כמה שניות. רק כשהעמוד פתוח.
  useEffect(() => {
    if (!auto) return undefined;
    pollOnce();
    const id = setInterval(pollOnce, MONDAY_WEBHOOK_POLL.intervalSec * 1000);
    return () => clearInterval(id);
  }, [auto]);

  const url = `${origin}${MONDAY_WEBHOOK.path}`;
  const keyUser = log?.keyUser || null;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-3 p-4">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold">Webhook מ-Monday</h2>
        <p className="text-sm text-muted-foreground">
          התראות מבורדי test_sync נשמרות ביומן ({MONDAY_WEBHOOK.log.keep} האחרונות). התראה שנמשכת מ-n8n מפעילה סנכרון של הפריט שבה, לפי אותם כללים של
          כפתור הסנכרון: הפריט נקרא מחדש מ-Monday, והערך שבהתראה לא משמש. התראה שמגיעה ישירות לכתובת רק נשמרת ביומן, עד הפרסום. ערכים בעמודות
          פרטי הבנק מוחלפים ב"(מולא)". Monday לא שולח כותרות, ולכן המפתח נמצא בתוך הכתובת.
        </p>
      </header>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {origin && <CopyField label="הכתובת (POST, בלי המפתח)" value={url} />}

      {status && (
        <ul className="space-y-1 text-sm">
          <StatusLine ok={status.keys > 0}>
            {status.keys > 0 ? `מפתחות פעילים: ${status.keys}` : "אין מפתח פעיל"} (סוד <code dir="ltr">{MONDAY_WEBHOOK.keysSecret}</code>)
          </StatusLine>
          {status.forwardSet && (
            <StatusLine ok={Boolean(status.forwardHost)}>
              {status.forwardHost ? (
                <>
                  ההתראות מועברות גם אל <code dir="ltr">{status.forwardHost}</code>
                </>
              ) : (
                "כתובת ההעברה לא תקינה (צריכה להתחיל ב-https://)"
              )}{" "}
              (סוד <code dir="ltr">{MONDAY_WEBHOOK.forwardSecret}</code>, לא חובה)
            </StatusLine>
          )}
          {log && (
            <StatusLine ok={Boolean(keyUser)}>
              {keyUser ? (
                <>
                  משתמש מפתח ה-API: {keyUser.name || "בלי שם"} (<span dir="ltr">{keyUser.id}</span>). התראות שלו מסומנות "הסנכרון".
                </>
              ) : (
                `לא נקרא משתמש מפתח ה-API${log.keyUserError ? `: ${log.keyUserError}` : ""}`
              )}
            </StatusLine>
          )}
        </ul>
      )}

      {status?.poll && (
        <div className="space-y-2 rounded-lg border p-3">
          <h3 className="text-sm font-semibold">משיכה מ-n8n (מעקף זמני)</h3>
          <ul className="space-y-1 text-sm">
            <StatusLine ok={Boolean(status.poll.host && status.poll.keySet)}>
              {status.poll.host ? (
                <>
                  מושכים מ-<code dir="ltr">{status.poll.host}</code>
                </>
              ) : status.poll.urlSet ? (
                "כתובת המשיכה לא תקינה (צריכה להתחיל ב-https://)"
              ) : (
                "חסרה כתובת המשיכה"
              )}{" "}
              (סוד <code dir="ltr">{MONDAY_WEBHOOK_POLL.urlSecret}</code>)
              {!status.poll.keySet && (
                <>
                  . חסר המפתח (סוד <code dir="ltr">{MONDAY_WEBHOOK_POLL.keySecret}</code>)
                </>
              )}
            </StatusLine>
          </ul>
          <p className="text-xs text-muted-foreground">
            n8n מסמן כל התראה שנמשכה כנקראה, ומקבל חזרה מה נעשה בה: אם נשמרה, ומה הסנכרון עשה (או את השגיאה). שינוי שהסנכרון עצמו כתב ב-Monday מדולג.
            {MONDAY_BACKGROUND.enabled
              ? `המשיכה רצה ברקע מכל מסך, כל ${MONDAY_BACKGROUND.pollEverySec} שניות, כל עוד מנהל מחובר (זמני, עד שה-webhook האמיתי יעלה). כאן אפשר למשוך מיד ולראות את התוצאה.`
              : `המשיכה האוטומטית פועלת רק כשהעמוד פתוח, כל ${MONDAY_WEBHOOK_POLL.intervalSec} שניות.`}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={pollOnce} disabled={polling || !status.poll.host || !status.poll.keySet}>
              {polling ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
              משיכה עכשיו
            </Button>
            {/* כשהמשיכה רצה ברקע מכל מסך (lib/monday/background) — אין צורך במשיכה אוטומטית מהעמוד. */}
            {!MONDAY_BACKGROUND.enabled && (
              <Button
                type="button"
                variant={auto ? "default" : "outline"}
                onClick={() => setAuto((v) => !v)}
                disabled={!status.poll.host || !status.poll.keySet}
                aria-pressed={auto}
              >
                {auto ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
                {auto ? "עצירת המשיכה האוטומטית" : "הפעלת משיכה אוטומטית"}
              </Button>
            )}
          </div>
          {pollResult && (
            <p className="text-sm text-muted-foreground">
              משיכה אחרונה {timeText(pollResult.at)}: {pollText(pollResult)}
              {syncText(pollResult.sync) && <>. {syncText(pollResult.sync)}</>}
            </p>
          )}
          {pollResult?.sync?.problems?.length > 0 && (
            <ul role="alert" className="space-y-1 rounded-lg border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900">
              {pollResult.sync.problems.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          )}
          {actions.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">מה הסנכרון עשה</h4>
              <ul className="space-y-2">
                {actions.map((a, i) => (
                  <ActionRow key={`${a.at}-${a.itemId}-${a.columnId}-${i}`} a={a} />
                ))}
              </ul>
            </div>
          )}
          {pollError && (
            <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-2 text-sm text-destructive">
              {pollError}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => setKey(newKey())}>
          <KeyRound className="size-4" aria-hidden />
          יצירת מפתח חדש
        </Button>
        <Button type="button" variant="outline" onClick={load} disabled={busy}>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
          רענון
        </Button>
      </div>

      {key && origin && (
        <div className="space-y-3 rounded-lg border p-3">
          <CopyField label={`1. המפתח: לשמירה בסוד ${MONDAY_WEBHOOK.keysSecret}`} value={key} />
          <CopyField label="2. הכתובת ל-Monday (כוללת את המפתח)" value={`${url}?${MONDAY_WEBHOOK.tokenParam}=${key}`} />
          <p className="text-xs text-muted-foreground">
            קודם שומרים את המפתח בסוד, ורק אחר כך יוצרים את ה-webhook ב-Monday: אחרת האימות של Monday נכשל. המפתח לא נשמר בשום מקום ונעלם ברענון העמוד.
            כדי להחליף מפתח בלי הפסקה: שומרים בסוד את החדש ואת הישן מופרדים בפסיק, מחליפים את הכתובות ב-Monday, ואז מוחקים את הישן מהסוד.
          </p>
        </div>
      )}

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">התראות אחרונות</h3>
        {logError && (
          <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
            {logError}
          </p>
        )}
        {log && !log.events.length && <p className="text-sm text-muted-foreground">עוד לא התקבלו התראות.</p>}
        {log?.events.length > 0 && (
          <ul className="space-y-2">
            {log.events.map((e) => (
              <EventRow key={e.id} e={e} keyUserId={keyUser?.id} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
