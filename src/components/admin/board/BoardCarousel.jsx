import { useEffect, useRef, useState } from "react";

// רשימת כרטיסים אנכית: עד שלושה כרטיסים מלאים בתצוגה, ומעבר לכך גלילה פנימית עצמאית.
const VISIBLE = 3;

export default function BoardCarousel({ children }) {
  const ref = useRef(null);
  const [maxH, setMaxH] = useState(undefined);

  useEffect(() => {
    const el = ref.current;
    const measure = () => {
      const kids = [...el.children];
      if (kids.length <= VISIBLE) return setMaxH(undefined);
      const last = kids[VISIBLE - 1];
      setMaxH(last.offsetTop + last.offsetHeight - kids[0].offsetTop + 2);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    [...el.children].forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  }, [children]);

  return (
    <div ref={ref} style={{ maxHeight: maxH }} className="board-scroll flex flex-col gap-2 overflow-y-auto overscroll-contain pe-1">
      {children}
    </div>
  );
}