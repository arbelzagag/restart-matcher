import { SlidersHorizontal } from "lucide-react";

// כפתור פתיחת פאנל הסינון, עם מספר המסננים הפעילים.
export default function PoolFilters({ count, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`inline-flex h-10 items-center gap-2 rounded-[10px] border px-4 text-[14px] font-semibold transition-colors ${
        count ? "border-primary bg-accent text-primary" : "border-border bg-card text-foreground hover:bg-accent"
      }`}
    >
      <SlidersHorizontal className="h-4 w-4" />
      סינון
      {count > 0 && (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[12px] text-primary-foreground">
          {count}
        </span>
      )}
    </button>
  );
}