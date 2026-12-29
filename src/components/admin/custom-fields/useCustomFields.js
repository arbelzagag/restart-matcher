import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useServerFn } from "@tanstack/react-start";
import { adminLoadLecturerFields, adminCreateLecturerField, adminUpdateLecturerField, adminSaveLecturerFieldValue } from "@/lib/custom-fields-fns";

const FAILED = { ok: false, errors: { _form: "השמירה נכשלה. בדקו את החיבור ונסו שוב" } };

// השדות שאדמינים הוסיפו לכרטיס המרצה, והערכים של המרצה הזה.
export function useCustomFields(lecturerId) {
  const load = useServerFn(adminLoadLecturerFields);
  const create = useServerFn(adminCreateLecturerField);
  const change = useServerFn(adminUpdateLecturerField);
  const store = useServerFn(adminSaveLecturerFieldValue);
  const [state, setState] = useState({ fields: [], values: {} });

  useEffect(() => {
    if (!lecturerId) return undefined;
    let live = true;
    let timer = null;
    let unsubscribe = null;
    const reload = () => load({ data: { lecturerId } }).then((r) => live && setState(r)).catch(() => null);
    reload();
    // המרצה מילא שדה בפרופיל שלו בזמן שהכרטיס פתוח — מופיע כאן מיד. בלי זמן-אמת: בחזרה לחלון.
    try {
      unsubscribe = base44.entities.CustomFieldValue.subscribe((event) => {
        if (event?.data?.record_id && event.data.record_id !== lecturerId) return;
        clearTimeout(timer);
        timer = setTimeout(reload, 400);
      });
    } catch { /* אין זמן-אמת */ }
    window.addEventListener("focus", reload);
    return () => {
      live = false;
      clearTimeout(timer);
      window.removeEventListener("focus", reload);
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [lecturerId]); // eslint-disable-line react-hooks/exhaustive-deps

  const add = async (data) => {
    const res = await create({ data: { ...data, recordId: lecturerId } }).catch(() => FAILED);
    if (res.ok) setState((s) => ({ ...s, fields: [...s.fields, res.field] }));
    return res;
  };
  const update = async (data) => {
    const res = await change({ data }).catch(() => FAILED);
    if (res.ok) setState((s) => ({ ...s, fields: s.fields.map((f) => (f.id === res.field.id ? res.field : f)) }));
    return res;
  };
  const setValue = useCallback((id, value) => setState((s) => ({ ...s, values: { ...s.values, [id]: value } })), []);
  const save = (fieldId, value) => store({ data: { fieldId, recordId: lecturerId, value } });
  return { ...state, save, add, update, setValue };
}
