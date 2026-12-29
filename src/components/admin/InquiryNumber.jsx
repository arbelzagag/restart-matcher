// מספר הפנייה, כמקובל במערכות אחרות: ‎#1005. לקורא מסך — ״פנייה 1005״.
export default function InquiryNumber({ number, className = "" }) {
  if (!number) return null;
  return (
    <span className={`tabular-nums ${className}`}>
      <span className="sr-only">פנייה {number}</span>
      <bdi dir="ltr" aria-hidden="true">#{number}</bdi>
    </span>
  );
}
