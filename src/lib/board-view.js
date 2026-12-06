import { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";

// מצב הפתיחה/כיווץ של קבוצות ותתי־שלבים בלוח — נשמר על המשתמש, זמין בכל המכשירים.
// collapsed: { [key]: true } — מפתח קבוצה (group.key) או "lane:<status>".
export function useBoardView() {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState({});
  const loaded = useRef(false);
  const timer = useRef(null);

  useEffect(() => {
    if (!user || loaded.current) return;
    loaded.current = true;
    setCollapsed(user.board_view?.collapsed || {});
  }, [user]);

  const save = (next) => {
    setCollapsed(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => base44.auth.updateMe({ board_view: { collapsed: next } }), 600);
  };

  const isOpen = (key) => !collapsed[key];
  const toggle = (key) => save({ ...collapsed, [key]: !collapsed[key] });
  const setAll = (keys, open) => save(open ? {} : Object.fromEntries(keys.map((k) => [k, true])));
  return { isOpen, toggle, setAll, anyOpen: (keys) => keys.some((k) => !collapsed[k]) };
}