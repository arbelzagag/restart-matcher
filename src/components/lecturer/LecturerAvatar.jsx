const DEFAULT_LECTURER_LOGO =
  "https://base44.app/api/apps/6b087298172b0231dc9c3b19/files/mp/public/6b087298172b0231dc9c3b19/94b0e48861f6de2858332b3aa8f72b5a_restart-default-lecturer.png";

const SIZES = {
  face: "h-6 w-6 text-[9px]",
  list: "h-[38px] w-[38px] text-xs",
  sm: "h-8 w-8 text-xs",
  row: "h-[52px] w-[52px] text-sm",
  md: "h-11 w-11 text-sm",
  lg: "h-24 w-24 text-3xl",
  header: "h-11 w-11 text-base md:h-16 md:w-16 md:text-xl",
};

export function LecturerAvatar({ name, photoUrl, size = "md" }) {
  const sizeCls = SIZES[size] || SIZES.md;

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name || "תמונת מרצה"}
        className={`${sizeCls} shrink-0 rounded-full object-cover ring-2 ring-card`}
      />
    );
  }

  return (
    <div
      className={`${sizeCls} flex shrink-0 items-center justify-center rounded-full`}
      style={{
        background: "linear-gradient(135deg,#cfe6e8,#e9f3f4)",
        boxShadow: "0 0 0 1.5px #00707A",
        border: "2px solid #fff",
      }}
      aria-label={name || "מרצה"}
    >
      <img
        src={DEFAULT_LECTURER_LOGO}
        alt={name ? `לוגו RESTART — ${name}` : "לוגו RESTART"}
        className="rounded-full object-cover"
        style={{ width: "80%", height: "80%" }}
      />
    </div>
  );
}

export { DEFAULT_LECTURER_LOGO };
export default LecturerAvatar;