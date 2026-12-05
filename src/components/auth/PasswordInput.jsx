import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";

// שדה סיסמה עם כפתור עין להצגה/הסתרה.
export default function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input type={show ? "text" : "password"} dir="ltr" placeholder="••••••••" className="h-12 rounded-xl bg-card pl-11 text-right text-[15px]" {...props} />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "הסתרת הסיסמה" : "הצגת הסיסמה"} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-primary">
        {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
      </button>
    </div>
  );
}