import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

// תמונת המרצה נשמרת כ-file_uri פרטי, ובתצוגה נחתם עבורה קישור זמני.
// בדמו הזה האחסון הוא מקומי בדפדפן; כשהמרצה יחובר לרשומה אמיתית — השדה יעבור ל-Lecturer.
const KEY = "restart:lecturer-photo";
const EVENT = "restart:lecturer-photo-change";

export function saveLecturerPhoto(fileUri) {
  try {
    window.localStorage.setItem(KEY, fileUri);
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // אין אחסון מקומי — לא קריטי לתצוגה
  }
}

export function useLecturerPhoto() {
  const [fileUri, setFileUri] = useState(null);
  const [url, setUrl] = useState(null);

  useEffect(() => {
    const sync = () => {
      try {
        setFileUri(window.localStorage.getItem(KEY));
      } catch {
        setFileUri(null);
      }
    };
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  useEffect(() => {
    if (!fileUri) {
      setUrl(null);
      return;
    }
    let active = true;
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUri, expires_in: 3600 })
      .then(({ signed_url }) => active && setUrl(signed_url))
      .catch(() => active && setUrl(null));
    return () => {
      active = false;
    };
  }, [fileUri]);

  return url;
}