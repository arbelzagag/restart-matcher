export function SectionHeading({ title, count }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <h2 className="text-lg font-semibold text-foreground md:text-[22px]">{title}</h2>
      {count !== undefined && (
        <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">{count}</span>
      )}
    </div>
  );
}

export default SectionHeading;