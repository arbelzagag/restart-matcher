const LABELS = { saving: "שומר…", saved: "נשמר", error: "השמירה נכשלה" };
const TONE = { saving: "text-muted-foreground", saved: "text-primary", error: "text-destructive" };

// תווית מצב השמירה האוטומטית.
export default function SaveStatus({ state }) {
  if (!state) return null;
  return (
    <span className={`text-[12px] font-semibold ${TONE[state] || "text-muted-foreground"}`} role="status">
      {LABELS[state]}
    </span>
  );
}