// הפרטים שנדרשים לפני הפעולה — כל פרט לחיץ: פותח את הקבוצה שלו ומעביר אליו את המיקוד.
export default function MissingFieldsHint({ prefix, fields, onPick }) {
  return (
    <>
      {prefix}:{" "}
      {fields.map((f, i) => (
        <span key={f.key}>
          {i > 0 && ", "}
          <button
            type="button"
            onClick={() => onPick(f.key)}
            className="font-bold underline decoration-dotted underline-offset-2 transition-colors hover:decoration-solid"
          >
            {f.label}
          </button>
        </span>
      ))}
    </>
  );
}