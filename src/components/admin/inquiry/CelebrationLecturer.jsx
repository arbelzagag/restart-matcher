import { Link } from "@tanstack/react-router";
import { CircleCheck, User } from "lucide-react";
import { Image } from "@/components/ui/image";
import { useSignedPhoto } from "@/lib/lecturer-photo";

// המרצה ששובץ זה עתה — תמונה (או אייקון), ״המרצה המשובץ״, שם, ״השיבוץ אושר״ והחלפת מרצה.
export default function CelebrationLecturer({ lecturerId, lecturer, onReplace }) {
  const photo = useSignedPhoto(lecturer?.profile_media_url || null);
  const name = lecturer?.name || "מרצה";
  return (
    <div className="flex items-center gap-4 py-5">
      {photo ? (
        <Image src={photo} alt={name} className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-full" />
      ) : (
        <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-signal-ok-soft">
          <User className="h-7 w-7 text-board-ops" aria-hidden="true" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-[14px] text-muted-foreground">המרצה המשובץ</div>
        <Link to="/lecturers/$lecturerId" params={{ lecturerId }} className="block truncate text-[20px] font-bold text-foreground hover:text-primary">
          {name}
        </Link>
        <span className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-board-ops">
          <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" /> השיבוץ אושר
        </span>
      </div>
      {onReplace && (
        <button type="button" onClick={onReplace} className="h-11 shrink-0 rounded-[10px] border border-border bg-card px-3.5 text-[14px] font-medium text-foreground transition-colors hover:bg-accent">
          החלפת מרצה
        </button>
      )}
    </div>
  );
}