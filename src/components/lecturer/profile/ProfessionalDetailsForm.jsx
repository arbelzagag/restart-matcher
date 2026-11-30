import { useEffect, useState } from "react";
import { SectionCard, SaveBar } from "@/components/lecturer/profile/ProfileSection";
import { Field, FIELD, SelectField } from "@/components/lecturer/profile/ProfileFields";
import { ChipSelect } from "@/components/lecturer/profile/ChipSelect";

import { LECTURE_MODES, REGIONS as REGION_OPTS, LANGUAGES as LANGUAGE_OPTS } from "@/lib/lecturer-enums";

const MODES = LECTURE_MODES.map((o) => o.label);
const REGIONS = REGION_OPTS.map((o) => o.label);
const LANGUAGES = LANGUAGE_OPTS.map((o) => o.label);

// פרטים מקצועיים — מה שעוזר לשבץ את המרצה במקומות שמתאימים לו.
export function ProfessionalDetailsForm({ profile, saving, onSave }) {
  const [bio, setBio] = useState(profile.bio || "");
  const [modes, setModes] = useState(profile.lecture_modes || []);
  const [regions, setRegions] = useState(profile.regions || []);
  const [languages, setLanguages] = useState(profile.languages || []);
  const [duration, setDuration] = useState(profile.duration_minutes ? String(profile.duration_minutes) : "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setBio(profile.bio || "");
    setModes(profile.lecture_modes || []);
    setRegions(profile.regions || []);
    setLanguages(profile.languages || []);
    setDuration(profile.duration_minutes ? String(profile.duration_minutes) : "");
  }, [profile.bio, profile.lecture_modes, profile.regions, profile.languages, profile.duration_minutes]);

  const change = (setter) => (value) => {
    setter(value);
    setSaved(false);
  };

  const submit = async () => {
    if (saving) return;
    try {
      await onSave({
        bio: bio.trim(),
        lecture_modes: modes,
        regions,
        languages,
      });
      setSaved(true);
    } catch {
      // ההודעה מוצגת ברמת העמוד
    }
  };

  return (
    <SectionCard title="פרטים מקצועיים" description="כמה מילים עליך ואיך אתה מעביר הרצאות — כדי שנשבץ אותך במקומות שמתאימים לך">
      <div className="grid gap-5">
        <Field label="קצת עליי" hint="שתיים־שלוש שורות שיעזרו לניר להכיר אותך לפני שהוא פונה">
          <textarea
            dir="rtl"
            rows={4}
            value={bio}
            onChange={(e) => change(setBio)(e.target.value)}
            placeholder="מה מביא אותך להרצות, ומה הקהל מקבל מההרצאה שלך?"
            className={`${FIELD} h-auto resize-y py-3 leading-6`}
          />
        </Field>

        <Field label="אופן ההעברה">
          <ChipSelect options={MODES} value={modes} onChange={change(setModes)} />
        </Field>

        <Field label="אזורי פעילות" hint="אפשר לסמן כמה אזורים">
          <ChipSelect options={REGIONS} value={regions} onChange={change(setRegions)} />
        </Field>

        <Field label="שפות הרצאה">
          <ChipSelect options={LANGUAGES} value={languages} onChange={change(setLanguages)} />
        </Field>
      </div>

      <SaveBar onSave={submit} saving={saving} saved={saved} />
    </SectionCard>
  );
}

export default ProfessionalDetailsForm;