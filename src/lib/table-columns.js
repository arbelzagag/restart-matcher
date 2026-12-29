// בחירת עמודות בטבלה: מה מוצג נשמר בדפדפן בלבד, ומה שלא נכנס ברוחב המסך יורד לפי החשיבות — בלי גלילה הצידה.
// עמודה: { key, label, min (px), fr, rank (קטן = חשוב יותר), locked (תמיד מוצגת), off (כבויה כברירת מחדל), sort, first, cell }.
import { useRef, useState } from "react";
import { useSize } from "@/hooks/use-size";

const GAP = 16;
const PADDING = 40;
const ARROW = 16;
const keyOf = (id) => `restart:columns:${id}:v1`;
const defaultsOf = (columns) => columns.filter((c) => !c.off).map((c) => c.key);

function read(id, columns) {
  try {
    const saved = JSON.parse(window.localStorage.getItem(keyOf(id)) || "null");
    if (Array.isArray(saved)) return saved.filter((k) => columns.some((c) => c.key === k));
  } catch { /* אחסון חסום — ברירת המחדל */ }
  return defaultsOf(columns);
}

// העמודות שנכנסות ברוחב הנתון. עמודה שהמשתמש הוסיף בעצמו (off) קודמת לעמודות ברירת המחדל.
export function fitColumns(columns, chosen, width) {
  const wanted = columns.filter((c) => c.locked || chosen.includes(c.key));
  const order = [...wanted].sort((a, b) => Number(!!b.locked) - Number(!!a.locked) || Number(!!b.off) - Number(!!a.off) || a.rank - b.rank);
  let left = width - PADDING - ARROW;
  const fits = new Set();
  for (const c of order) {
    if (!c.locked && left < c.min + GAP) continue;
    left -= c.min + GAP;
    fits.add(c.key);
  }
  return wanted.filter((c) => fits.has(c.key));
}

export const templateOf = (columns) => [...columns.map((c) => (c.fr ? `minmax(${c.locked ? 0 : c.min}px, ${c.fr}fr)` : `${c.min}px`)), `${ARROW}px`].join(" ");

// ref — על האלמנט שעוטף את הטבלה (לא נעלם בזמן טעינה), כדי למדוד את הרוחב שלה.
export function useTableColumns(id, columns) {
  const ref = useRef(null);
  const size = useSize(ref);
  const [chosen, setChosen] = useState(() => read(id, columns));
  const save = (next) => {
    setChosen(next);
    try { window.localStorage.setItem(keyOf(id), JSON.stringify(next)); } catch { /* אחסון חסום */ }
  };
  const visible = fitColumns(columns, chosen, size?.width || 1100);
  return {
    ref, columns, chosen, visible,
    // נבחרה ואין לה מקום (טלפון) — השורה מציגה את הפרט החשוב מתחת לשם.
    squeezed: (key) => chosen.includes(key) && !visible.some((c) => c.key === key),
    template: templateOf(visible),
    toggle: (key) => save(chosen.includes(key) ? chosen.filter((k) => k !== key) : [...chosen, key]),
    reset: () => save(defaultsOf(columns)),
    isDefault: columns.every((c) => chosen.includes(c.key) === !c.off),
  };
}
