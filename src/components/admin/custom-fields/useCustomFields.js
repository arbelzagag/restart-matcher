import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminLoadLecturerFields, adminCreateLecturerField, adminUpdateLecturerField } from "@/lib/custom-fields-fns";

const FAILED = { ok: false, errors: { _form: "השמירה נכשלה. בדקו את החיבור ונסו שוב" } };

// השדות שאדמינים הוסיפו לכרטיס המרצה, והערכים של המרצה הזה.
export function useCustomFields(lecturerId) {
  const load = useServerFn(adminLoadLecturerFields);
  const create = useServerFn(adminCreateLecturerField);
  const change = useServerFn(adminUpdateLecturerField);
  const [state, setState] = useState({ fields: [], values: {} });

  useEffect(() => {
    if (!lecturerId) return undefined;
    let live = true;
    load({ data: { lecturerId } }).then((r) => live && setState(r)).catch(() => null);
    return () => { live = false; };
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
  return { ...state, add, update, setValue };
}
