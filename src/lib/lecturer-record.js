import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { currentLecturer, CURRENT_LECTURER_ID } from "@/lib/sample-data";
import { LECTURE_MODES, REGIONS, LANGUAGES, INVOICE_TYPES, toLabel, toLabels } from "@/lib/lecturer-enums";
import {
  saveMyLecturerProfile,
  saveMyLecturerProfessional,
  saveMyLecturerPayment,
} from "@/lib/server-fns";
import { unwrap } from "@/lib/schema/client";

// פרטי המרצה מגיעים מרשומת ה-Lecturer המרכזית — המקור האחיד לכל המסכים.
// עד שיש רשומה (או כשאין הרשאת קריאה), מוצגים פרטי ברירת המחדל.
const DEFAULTS = {
  name: currentLecturer.name,
  phone: currentLecturer.phone,
  email: currentLecturer.email,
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
  invoice_type: toLabel(INVOICE_TYPES, record.invoice_type),
  invoice_name: record.invoice_name || "",
  business_id: record.business_id || "",
});

function pickMine(rows, userId) {
  return (
    (userId ? rows.find((r) => r.user_id === userId) : null) ||
    rows.find((r) => r.full_name === currentLecturer.name) ||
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

    const sync = (event) => event.detail && setProfile((prev) => ({ ...prev, ...event.detail }));
    window.addEventListener(EVENT, sync);
    return () => {
      active = false;
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  const save = useCallback(async (patch) => {
    setSaving(true);
    try {
      const saved = unwrap(await saveMyLecturerProfile({
        data: {
          full_name: patch.name,
          phone: patch.phone || "",
          email: patch.email || "",
          source_key: CURRENT_LECTURER_ID,
        },
      }));
      const next = { name: saved.full_name, phone: saved.phone, email: saved.email };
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
      const saved = unwrap(await saveMyLecturerProfessional({
        data: { ...patch, source_key: CURRENT_LECTURER_ID },
      }));
      setProfile((prev) => ({ ...prev, ...saved }));
      return saved;
    } finally {
      setSaving(false);
    }
  }, []);

  const savePayment = useCallback(async (patch) => {
    setSaving(true);
    try {
      const saved = unwrap(await saveMyLecturerPayment({
        data: { ...patch, source_key: CURRENT_LECTURER_ID },
      }));
      setProfile((prev) => ({ ...prev, ...saved }));
      return saved;
    } finally {
      setSaving(false);
    }
  }, []);

  return { profile, loading, saving, save, saveProfessional, savePayment };
}