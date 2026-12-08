import { cn } from "@/lib/utils";

// כותרת ראשית של עמודה במרחב העבודה — אותה טיפוגרפיה בשתי העמודות, על אותו קו בסיס.
export default function WorkspaceHeading({ id, bar, className, children }) {
  return (
    <h2 id={id} className={cn("flex items-center gap-2 px-0.5 text-[18px] font-bold leading-tight tracking-tight", className)}>
      <span aria-hidden="true" className={cn("h-4 w-[3px] shrink-0 rounded-full", bar)} />
      {children}
    </h2>
  );
}