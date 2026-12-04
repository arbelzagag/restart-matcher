import { useCallback, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { LECTURE_MODES, REGIONS, LANGUAGES, toLabels } from "@/lib/lecturer-enums";
import {
  saveMyLecturerProfile,
  saveMyLecturerProfessional,
  saveMyLecturerPayment,
  getLecturerAccess,
} from "@/lib/server-fns";
import { unwrap } from "@/lib/schema/client";

// פרטי המרצה מגיעים מרשומת ה-Lecturer המרכזית — המקור האחיד לכל המסכים.
// עד שיש רשומה (או כשאין הרשאת קריאה), מוצגים פרטי ברירת המחדל.
const DEFAULTS = {
  name: "",
  phone: "",
  email: "",
  bio: "",
  lecture_modes: [],
  regions: [],
  languages: [],
  duration_minutes: null,
  account_holder: "",
  bank_name: "",
  bank_branch: "",
  bank_branch_name: "",
  bank_account_number: "",
  invoice_type: "",
  invoice_name: "",
  business_id: "",
};

const EVENT = "restart:lecturer-profile-change";

const toProfile = (record) => ({
  name: record.full_name || DEFAULTS.name,
  phone: record.phone || "",
  email: record.email || "",
  bio: record.bio || "",
  lecture_modes: toLabels(LECTURE_MODES, record.lecture_modes),
  regions: toLabels(REGIONS, record.regions),
  languages: toLabels(LANGUAGES, record.languages),
  duration_minutes: null,
  account_holder: record.account_holder || "",
  bank_name: record.bank_name || "",
  bank_branch: record.bank_branch || "",
  bank_branch_name: record.bank_branch_name || "",
  bank_account_number: record.bank_account_number || "",
  invoice_type: record.invoice_type || "",
  invoice_name: record.invoice_name || "",
  business_id: record.business_id || "",
});


export function useLecturerProfile() {
  const [profile, setProfile] = useState(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const recordIdRef = useRef(null);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const access = await getLecturerAccess();
        const record = access?.record;
        if (active && record) {
          recordIdRef.current = record.id;
          setProfile(toProfile(record));
        }
      } catch {
        // אין רשומה זמינה — נשארים עם ברירת המחדל
      } finally {
        if (active) setLoading(false);
      }
    })();

    const sync = (event) => event.detail && setProfile((prev) => ({ ...prev, ...event.detail }));
    window.addEventListener(EVENT, sync);

    // סנכרון בזמן-אמת: עדכון רשומת המרצה ממסך אחר (למשל עריכת ניר בתיק) מרענן את הפרופיל.
    const unsubscribe = base44.entities.Lecturer.subscribe((event) => {
      if (event.type !== "update") return;
      if (!recordIdRef.current || event.id !== recordIdRef.current) return;
      const updated = toProfile(event.data);
      setProfile((prev) => ({ ...prev, ...updated }));
      window.dispatchEvent(new CustomEvent(EVENT, { detail: updated }));
    });

    return () => {
      active = false;
      window.removeEventListener(EVENT, sync);
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, []);

  const save = useCallback(async (patch) => {
    setSaving(true);
    try {
      const saved = unwrap(await saveMyLecturerProfile({
        data: {
          full_name: patch.name,
          phone: patch.phone || "",
        },
      }));
      const next = { name: saved.full_name, phone: saved.phone };
      setProfile((prev) => ({ ...prev, ...next }));
      window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
      return next;
    } finally {
      setSaving(false);
    }
  }, []);

  const saveProfessional = useCallback(async (patch) => {
    setSaving(true);
    try {
      const saved = unwrap(await saveMyLecturerProfessional({ data: patch }));
      setProfile((prev) => ({ ...prev, ...saved }));
      window.dispatchEvent(new CustomEvent(EVENT, { detail: saved }));
      return saved;
    } finally {
      setSaving(false);
    }
  }, []);

  const savePayment = useCallback(async (patch) => {
    setSaving(true);
    try {
      const saved = unwrap(await saveMyLecturerPayment({ data: patch }));
      setProfile((prev) => ({ ...prev, ...saved }));
      window.dispatchEvent(new CustomEvent(EVENT, { detail: saved }));
      return saved;
    } finally {
      setSaving(false);
    }
  }, []);

  return { profile, loading, saving, save, saveProfessional, savePayment };
}