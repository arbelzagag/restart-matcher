import { useCallback, useEffect, useState } from "react";
import { SectionCard } from "@/components/lecturer/profile/ProfileSection";
import CustomFieldInput from "@/components/admin/custom-fields/CustomFieldInput";
import { getMySharedFields, saveMySharedField } from "@/lib/custom-fields-fns";

const save = (fieldId, value) => saveMySharedField({ data: { fieldId, value } });

// השדות שאדמין הוסיף ופתח למרצה, עם הערכים של המרצה המחובר. נטענים שוב בחזרה לחלון, כדי להציג מה שהצוות שינה.
export function useSharedFields() {
  const [fields, setFields] = useState([]);
  useEffect(() => {
    let live = true;
    const reload = () => getMySharedFields().then((r) => live && setFields(r)).catch(() => null);
    reload();
    window.addEventListener("focus", reload);
    return () => { live = false; window.removeEventListener("focus", reload); };
  }, []);
  const setValue = useCallback((id, value) => setFields((all) => all.map((f) => (f.id === id ? { ...f, value } : f))), []);
  return { fields, setValue };
}

export function SharedFields({ section, shared }) {
  const fields = shared.fields.filter((f) => f.section === section);
  if (!fields.length) return null;
  return (
    <SectionCard title="פרטים נוספים" description="הפרטים נשמרים אוטומטית, וגם הצוות של RESTART רואה אותם" className="mt-5">
      <div className="grid gap-x-4 gap-y-4 sm:grid-cols-2">
        {fields.map((f) => <CustomFieldInput key={f.id} field={f} save={save} saved={f.value} onSaved={shared.setValue} />)}
      </div>
    </SectionCard>
  );
}
