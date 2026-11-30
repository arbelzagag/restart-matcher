// הסכום שמוצע למרצה בבקשת הזמינות (offered_fee). בשיבוץ הוא הופך לתשלום למרצה.
export default function OfferedFeeInput({ value, onChange, disabled }) {
  return (
    <div>
      <label className="mb-2 block text-[15px] font-bold text-foreground">סכום מוצע למרצה (₪)</label>
      <input
        type="number"
        min={0}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={disabled ? "הרצאה בהתנדבות" : "למשל 2500"}
        className="h-10 w-48 rounded-[10px] border border-border bg-card px-3 text-[15px] outline-none focus:border-primary disabled:opacity-60"
      />
    </div>
  );
}