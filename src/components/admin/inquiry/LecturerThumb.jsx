import { LecturerAvatar } from "@/components/lecturer/LecturerAvatar";
import { useSignedPhoto } from "@/lib/lecturer-photo";

// תמונת המרצה בשורה — נחתמת רק כשיש תמונה שמורה, אחרת לוגו ברירת המחדל.
export default function LecturerThumb({ lecturer, size = "sm" }) {
  const url = useSignedPhoto(lecturer?.profile_media_url || null);
  return <LecturerAvatar name={lecturer?.name} photoUrl={url} size={size} />;
}