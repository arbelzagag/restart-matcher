import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

// קישורים חתומים לתמונות מרצים — נשמרים לשעה, כדי שכל כרטיס בלוח לא יבקש שוב את אותה תמונה.
const signed = new Map();
function signedUrl(value) {
  if (/^https?:/i.test(value)) return Promise.resolve(value);
  const hit = signed.get(value);
  if (hit && hit.until > Date.now()) return hit.promise;
  const promise = base44.integrations.Core.CreateFileSignedUrl({ file_uri: value, expires_in: 3600 })
    .then(({ signed_url }) => signed_url)
    .catch(() => null);
  signed.set(value, { promise, until: Date.now() + 50 * 60 * 1000 });
  return promise;
}

// תמונה קטנה של המרצה בתוך שורת השם. בלי תמונה — עיגול עם האות הראשונה, כדי שהשורות ייראו אחידות.
export default function LecturerAvatar({ lecturer, size = 22, className = "" }) {
  const value = lecturer?.profile_media_url || "";
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!value) return setUrl(null);
    let active = true;
    signedUrl(value).then((u) => active && setUrl(u));
    return () => { active = false; };
  }, [value]);
  const initial = String(lecturer?.name || "").trim().charAt(0);
  // האות גדלה יחד עם העיגול.
  const style = { width: size, height: size, fontSize: Math.max(11, Math.round(size * 0.38)) };
  return url ? (
    <img src={url} alt="" aria-hidden="true" style={style} className={`shrink-0 rounded-full object-cover ${className}`} onError={() => setUrl(null)} />
  ) : (
    <span aria-hidden="true" style={style} className={`grid shrink-0 place-items-center rounded-full bg-secondary font-bold text-board-muted ${className}`}>
      {initial}
    </span>
  );
}
