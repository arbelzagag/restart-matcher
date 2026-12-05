const LABELS = { saving: "שומר…", saved: "נשמר", error: "השמירה נכשלה" };

// תווית מצב השמירה האוטומטית.
export default function SaveStatus({ state }) {
  if (!state) return null;
  return (
    <span className={`text-[12px] font-semibold ${state === "error" ? "text-destructive" : "text-muted-foreground"}`}>
      {LABELS[state]}
    </span>
  );
}