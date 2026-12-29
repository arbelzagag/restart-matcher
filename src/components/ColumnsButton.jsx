// ״עמודות״: בוחרים מה מוצג בטבלה. הבחירה נשמרת במחשב הזה.
import { Columns3 } from "lucide-react";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function ColumnsButton({ table }) {
  const { columns, chosen, visible, toggle, reset, isDefault } = table;
  return (
    <DropdownMenu modal={false} dir="rtl">
      <DropdownMenuTrigger asChild>
        <button type="button" className="btn-ghost max-md:!hidden !px-3.5 !text-[13.5px]"><Columns3 className="h-4 w-4 text-muted-foreground" aria-hidden="true" /> עמודות</button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[220px]">
        {columns.filter((c) => !c.locked).map((c) => {
          const on = chosen.includes(c.key);
          return (
            <DropdownMenuCheckboxItem key={c.key} checked={on} onCheckedChange={() => toggle(c.key)} onSelect={(e) => e.preventDefault()} className="text-[14px]">
              {c.label}
              {on && !visible.some((v) => v.key === c.key) && <span className="ms-auto ps-4 text-[12px] text-muted-foreground">אין מקום במסך</span>}
            </DropdownMenuCheckboxItem>
          );
        })}
        {!isDefault && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={(e) => { e.preventDefault(); reset(); }} className="text-[13px] text-primary">חזרה לברירת המחדל</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
