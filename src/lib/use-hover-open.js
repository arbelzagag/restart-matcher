// חלונית שנפתחת במעבר עכבר ונסגרת ביציאה. השהיה בפתיחה — כדי שמעבר מהיר על הטבלה לא יקפיץ חלוניות;
// ובסגירה — כדי להספיק להגיע אליה. במגע ובמקלדת פותחים בלחיצה.
// held — החלונית נשארת פתוחה גם כשהעכבר יוצא (למשל בזמן עריכה).
import { useEffect, useRef, useState } from "react";

export function useHoverOpen({ held = false, delay = 250 } = {}) {
  const [open, setOpenState] = useState(false);
  const timer = useRef(null);
  const clicked = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  const setOpen = (next, byClick = false) => {
    clearTimeout(timer.current);
    clicked.current = next && byClick;
    setOpenState(next);
  };
  const on = (next) => (e) => {
    if (e.pointerType !== "mouse" || (!next && held)) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), next ? delay : 200);
  };
  return { open, setOpen, clicked, hover: { onPointerEnter: on(true), onPointerLeave: on(false) } };
}
