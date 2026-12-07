// בחירה אחת מתוך כמה אפשרויות — עיגולי בחירה בשורה.
export default function RadioOptions({ id, value, options = [], onChange, invalid, aria }) {
  return (
    <div id={id} role="radiogroup" {...aria} className="flex flex-wrap gap-x-8 gap-y-3 pt-1">
      {options.map((o) => {
        const on = value === o;
        return (
          <label key={o} className="flex cursor-pointer items-center gap-2.5 text-[16px] font-semibold text-foreground">
            <input type="radio" name={id} value={o} checked={on} onChange={() => onChange(o)} className="peer sr-only" />
            <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 ${on ? "border-primary" : invalid ? "border-destructive" : "border-input"}`}>
              {on && <span className="h-3 w-3 rounded-full bg-primary" />}
            </span>
            {o}
          </label>
        );
      })}
    </div>
  );
}