import { useEffect, useState } from "react";

const TZ = "Asia/Jerusalem";
const DAY = new Intl.DateTimeFormat("he-IL", { timeZone: TZ, weekday: "long" });
const DATE = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
const TIME = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });

// היום, התאריך והשעה — תמיד לפי שעון ישראל, גם אם המחשב באזור זמן אחר. מתעדכן עם תחילת כל דקה.
export default function IsraelClock() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    let timer;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, 60000 - (Date.now() % 60000));
    };
    tick();
    return () => clearTimeout(timer);
  }, []);
  return (
    <p className="h-[18px] whitespace-nowrap text-[13px] leading-snug tabular-nums text-muted-foreground">
      {now && <time dateTime={now.toISOString()} title="שעון ישראל">{DAY.format(now)} · {DATE.format(now)} · <b className="font-semibold">{TIME.format(now)}</b></time>}
    </p>
  );
}
