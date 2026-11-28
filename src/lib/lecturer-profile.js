import { useEffect, useState } from "react";
import { currentLecturer } from "@/lib/sample-data";

// פרטי המרצה שנשמרים מהדפדפן (כמו התמונה), עד לחיבור לרשומת Lecturer אמיתית.
const KEY = "restart:lecturer-profile";
const EVENT = "restart:lecturer-profile-change";

export const PROFILE_DEFAULTS = {
  name: currentLecturer.name,
  phone: currentLecturer.phone,
  email: currentLecturer.email,
  topics: currentLecturer.topics,
};

function readSaved() {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

export function saveLecturerProfile(patch) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readSaved(), ...patch }));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // אין אחסון מקומי — לא קריטי
  }
}

export function useLecturerProfile() {
  const [profile, setProfile] = useState(PROFILE_DEFAULTS);

  useEffect(() => {
    const sync = () => setProfile({ ...PROFILE_DEFAULTS, ...readSaved() });
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  return profile;
}