import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { currentLecturer, CURRENT_LECTURER_ID } from "@/lib/sample-data";
import { saveMyLecturerProfile } from "@/lib/server-fns";

// פרטי המרצה מגיעים מרשומת ה-Lecturer המרכזית — המקור האחיד לכל המסכים.
// עד שיש רשומה (או כשאין הרשאת קריאה), מוצגים פרטי ברירת המחדל.
const DEFAULTS = {
  name: currentLecturer.name,
  phone: currentLecturer.phone,
  email: currentLecturer.email,
};

const EVENT = "restart:lecturer-profile-change";

const toProfile = (record) => ({
  name: record.full_name || DEFAULTS.name,
  phone: record.phone || "",
  email: record.email || "",
});

function pickMine(rows, userId) {
  return (
    rows.find((r) => r.source_key === CURRENT_LECTURER_ID) ||
    (userId ? rows.find((r) => r.user_id === userId) : null) ||
    null
  );
}

export function useLecturerProfile() {
  const [profile, setProfile] = useState(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const [rows, me] = await Promise.all([
          base44.entities.Lecturer.list(),
          base44.auth.me().catch(() => null),
        ]);
        const record = pickMine(Array.isArray(rows) ? rows : [], me?.id);
        if (active && record) setProfile(toProfile(record));
      } catch {
        // אין רשומה זמינה — נשארים עם ברירת המחדל
      } finally {
        if (active) setLoading(false);
      }
    })();

    const sync = (event) => event.detail && setProfile(event.detail);
    window.addEventListener(EVENT, sync);
    return () => {
      active = false;
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  const save = useCallback(async (patch) => {
    setSaving(true);
    try {
      const saved = await saveMyLecturerProfile({
        data: {
          full_name: patch.name,
          phone: patch.phone || "",
          email: patch.email || "",
          source_key: CURRENT_LECTURER_ID,
        },
      });
      const next = { name: saved.full_name, phone: saved.phone, email: saved.email };
      setProfile(next);
      window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
      return next;
    } finally {
      setSaving(false);
    }
  }, []);

  return { profile, loading, saving, save };
}