// ״על הלקוח״ — הערה קבועה שנכתבת ביד, בשדה הקיים internal_notes.
// באותו שדה יש ברשומות ישנות גם שורה אוטומטית מהייבוא: היא לא מוצגת, ונשמרת כמו שהיא כשכותבים הערה.
const AUTO = [/^נתוני דמו — לא מ/, /^נוצר במיגרציה מבורד/];
const linesOf = (text) => String(text || "").split("\n");
const isAuto = (line) => AUTO.some((re) => re.test(line.trim()));

export const accountNoteOf = (account) => linesOf(account?.internal_notes).filter((l) => !isAuto(l)).join("\n").trim();

export const withAccountNote = (account, note) =>
  [String(note || "").trim(), ...linesOf(account?.internal_notes).filter(isAuto)].filter(Boolean).join("\n");
