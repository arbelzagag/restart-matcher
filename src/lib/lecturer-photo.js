import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { getLecturerAccess, saveMyLecturerPhoto } from "@/lib/server-fns";
import { unwrap } from "@/lib/schema/client";

// תמונת המרצה נשמרת כ-file_uri פרטי בכרטיס המרצה (profile_media_url), ובתצוגה נחתם עבורה קישור זמני.
const EVENT = "restart:lecturer-photo-change";

export async function saveLecturerPhoto(fileUri) {
  const saved = unwrap(await saveMyLecturerPhoto({ data: { file_uri: fileUri } }));
  window.dispatchEvent(new CustomEvent(EVENT, { detail: saved.profile_media_url }));
}

// הופך ערך שמור לקישור להצגה: כתובת ישנה מוצגת כמו שהיא, file_uri נחתם לשעה.
export function useSignedPhoto(value) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!value) return setUrl(null);
    if (/^https?:/i.test(value)) return setUrl(value);
    let active = true;
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: value, expires_in: 3600 })
      .then(({ signed_url }) => active && setUrl(signed_url))
      .catch(() => active && setUrl(null));
    return () => { active = false; };
  }, [value]);
  return url;
}

// תמונת המרצה המחובר — מהכרטיס שלו, מסונכרנת בין מכשירים.
export function useLecturerPhoto() {
  const [fileUri, setFileUri] = useState(null);

  useEffect(() => {
    let active = true;
    getLecturerAccess()
      .then((access) => active && setFileUri(access?.record?.profile_media_url || null))
      .catch(() => {});
    const sync = (event) => setFileUri(event.detail || null);
    window.addEventListener(EVENT, sync);
    return () => {
      active = false;
      window.removeEventListener(EVENT, sync);
    };
  }, []);

  return useSignedPhoto(fileUri);
}