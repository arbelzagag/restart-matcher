export const LOGO_URL = "https://base44.app/api/apps/6b087298172b0231dc9c3b19/files/mp/public/6b087298172b0231dc9c3b19/c44b987f1f8912cf28312022fc96c295_restart-logo.png";

export function RestartLogo({ size = "md" }) {
  const dim = size === "sm" ? 28 : 36;
  return (
    <div className="flex items-center gap-2.5">
      <img src={LOGO_URL} alt="RESTART" width={dim} height={dim} className="shrink-0 rounded-full" />
      <div className="flex flex-col leading-none">
        <span className="text-base font-bold tracking-wide text-foreground">RESTART</span>
        <span className="text-[13px] text-muted-foreground">מרכז המרצים</span>
      </div>
    </div>
  );
}

export default RestartLogo;