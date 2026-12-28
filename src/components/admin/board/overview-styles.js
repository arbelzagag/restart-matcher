// סגנונות משותפים לכרטיסי ראש הלוח.
export const CARD = "flex min-w-0 flex-col rounded-xl border border-board-line bg-card px-4 py-3 shadow-[0_1px_3px_rgba(36,50,74,.10)]";
export const TITLE = "text-[16px] font-bold leading-tight text-board-ink";
export const LINK = "shrink-0 rounded-sm text-[13px] font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
export const ROW = "transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
export const nameOf = (o) => o.org || o.contact || "פנייה";