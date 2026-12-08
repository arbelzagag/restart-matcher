import { Image } from "@/components/ui/image";
import { cn } from "@/lib/utils";

// הלוגו המקורי (RESTART · מרכז המרצים | RESTORY) על הרקע הכהה שלו — אותו קובץ בכל מקום.
const LOCKUP_URL = "https://media.base44.com/images/public/6b087298172b0231dc9c3b19/b3139ceb4cd484cc2b8dfb1498a60a8d_6e6090161b8c8fbaa5095c5662d8fcc0_a4f1c974061b737f50354fb8fdf37574b60540bdf87d1a6b59d9444454fe876d.png";

// tone="dark" — בתוך אזור המיתוג הכהה. tone="light" — על רקע בהיר, בתוך משטח בצבע הלוגו.
export default function BrandMark({ tone = "light" }) {
  const img = <Image src={LOCKUP_URL} alt="RESTART — מרכז המרצים | RESTORY" fittingType="fit" className="h-12 w-[99px]" />;
  if (tone === "dark") return img;
  return <div className={cn("inline-flex rounded-lg bg-brand-band px-1.5")}>{img}</div>;
}