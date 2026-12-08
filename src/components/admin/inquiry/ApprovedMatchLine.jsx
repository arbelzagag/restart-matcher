import { MEASUREMENT_MONTHS } from "@/lib/lecturer-ranking";

// סיכום ההתאמה למרצה שאישר זמינות — מהדירוג הקיים בלבד (ערכים תואמים והרצאות שהתקיימו), בלי ציון או אחוזים.
export default function ApprovedMatchLine({ rank }) {
  const got = rank.matched.length;
  const values = rank.total ? `${got} מתוך ${rank.total} ערכים תואמים` : "לא נבחרו ערכים ללקוח";
  const done = `${rank.done === 1 ? "הרצאה אחת" : `${rank.done} הרצאות`} שהתקיימו ב־${MEASUREMENT_MONTHS} החודשים האחרונים`;
  const names = got ? rank.matched.join(", ") : "";
  return (
    <p className="truncate text-[12px] text-muted-foreground" title={[values, names, done].filter(Boolean).join(" · ")}>
      <span className="font-semibold text-foreground">{values}</span>
      {names && <> · {names}</>}
      {" · "}
      {done}
    </p>
  );
}