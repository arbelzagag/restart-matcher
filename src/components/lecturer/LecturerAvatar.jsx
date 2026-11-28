const SIZES = {
  sm: "h-8 w-8 text-xs",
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
    <div className={`${sizeCls} flex shrink-0 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary`}>
      {name?.charAt(0) || "מ"}
    </div>
  );
}

export default LecturerAvatar;