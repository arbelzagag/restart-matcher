export function RestartLogo({ size = "md" }) {
  const dim = size === "sm" ? { w: 30, h: 24 } : { w: 40, h: 32 };
  return (
    <div className="flex items-center gap-2.5">
      <svg width={dim.w} height={dim.h} viewBox="0 0 40 32" fill="none" aria-hidden="true">
        <g fill="hsl(var(--logo))">
          <rect x="3" y="3" width="7" height="26" rx="3.5" transform="rotate(-22 6.5 16)" />
          <rect x="16.5" y="3" width="7" height="26" rx="3.5" transform="rotate(-22 20 16)" />
          <rect x="30" y="3" width="7" height="26" rx="3.5" transform="rotate(-22 33.5 16)" />
        </g>
      </svg>
      <div className="flex flex-col leading-none">
        <span className="text-base font-bold tracking-wide text-foreground">RESTART</span>
        <span className="text-[13px] text-muted-foreground">מרכז המרצים</span>
      </div>
    </div>
  );
}

export default RestartLogo;