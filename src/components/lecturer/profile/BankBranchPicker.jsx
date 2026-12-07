import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, ChevronDown, Loader2, MapPin } from "lucide-react";
import { listIsraeliBanks, listBankBranches } from "@/lib/server-fns";
import { textMatch } from "@/lib/text-match";
import { Field, FIELD } from "@/components/lecturer/profile/ProfileFields";

// בחירת בנק וסניף מתוך רשימת הסניפים הרשמית של בנק ישראל,
// כך שאי אפשר להקליד שם בנק או מספר סניף שגוי.
export function BankBranchPicker({ value, onChange, disabled, error }) {
  const fetchBanks = useServerFn(listIsraeliBanks);
  const fetchBranches = useServerFn(listBankBranches);
  const [banks, setBanks] = useState(null);
  const [failed, setFailed] = useState(false);
  const [branches, setBranches] = useState([]);
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetchBanks()
      .then((rows) => active && setBanks(rows || []))
      .catch(() => {
        if (!active) return;
        setFailed(true);
        setBanks([]);
      });
    return () => {
      active = false;
    };
  }, [fetchBanks]);

  const selectedBank = useMemo(
    () => (banks || []).find((b) => b.name === value.bank_name) || null,
    [banks, value.bank_name]
  );

  useEffect(() => {
    if (!selectedBank) {
      setBranches([]);
      return;
    }
    let active = true;
    setLoadingBranches(true);
    fetchBranches({ data: { bank_code: selectedBank.code } })
      .then((rows) => active && setBranches(rows || []))
      .catch(() => active && setBranches([]))
      .finally(() => active && setLoadingBranches(false));
    return () => {
      active = false;
    };
  }, [fetchBranches, selectedBank]);

  const matches = useMemo(() => {
    const q = query.trim();
    if (!q) return branches.slice(0, 8);
    return branches
      .filter((b) => textMatch(b.branch_code, q) || textMatch(b.city, q) || textMatch(b.address, q))
      .slice(0, 8);
  }, [branches, query]);

  const choose = (branch) => {
    onChange({
      bank_branch: branch.branch_code,
      bank_branch_name: [branch.city, branch.address].filter(Boolean).join(" — "),
    });
    setQuery("");
    setOpen(false);
  };

  if (failed) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="בנק">
          <input
            value={value.bank_name || ""}
            onChange={(e) => onChange({ bank_name: e.target.value, bank_branch: "", bank_branch_name: "" })}
            className={FIELD}
          />
        </Field>
        <Field label="סניף">
          <input
            value={value.bank_branch || ""}
            inputMode="numeric"
            onChange={(e) => onChange({ bank_branch: e.target.value.replace(/[^0-9]/g, "") })}
            className={FIELD}
          />
        </Field>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* הבנק מימין והסניף משמאל — סדר קבוע בכל רוחב מסך */}
      <div className="flex flex-col gap-4 sm:flex-row sm:[direction:ltr]">
        <div className="order-1 sm:order-2 sm:flex-1">
          <Field label="בנק" hint={banks === null ? "טוען את רשימת הבנקים…" : "מתוך רשימת הבנקים הרשמית"}>
            <select
              dir="rtl"
              value={value.bank_name || ""}
              disabled={disabled || banks === null}
              onChange={(e) => onChange({ bank_name: e.target.value, bank_branch: "", bank_branch_name: "" })}
              className={`${FIELD} cursor-pointer`}
            >
              <option value="">בחירת בנק</option>
              {(banks || []).map((bank) => (
                <option key={bank.code} value={bank.name}>
                  {bank.name}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <div className="order-2 sm:order-1 sm:flex-1">
          <Field
            label="סניף"
            error={error}
            hint={
              !selectedBank
                ? "אפשר לבחור סניף אחרי בחירת הבנק"
                : loadingBranches
                  ? "טוען את סניפי הבנק…"
                  : "אפשר לחפש לפי מספר סניף, עיר או כתובת"
            }
          >
            <div className="relative">
              <input
                dir="rtl"
                value={query}
                disabled={disabled || !selectedBank}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOpen(true);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => setTimeout(() => setOpen(false), 150)}
                placeholder={value.bank_branch ? `סניף ${value.bank_branch}` : "בחירת סניף"}
                className={`${FIELD} pl-9 disabled:cursor-not-allowed disabled:opacity-60`}
              />
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {loadingBranches ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronDown className="h-4 w-4" />}
              </span>

              {open && selectedBank && (
                <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-border bg-card py-1 shadow-lg">
                  {matches.length === 0 && (
                    <li className="px-3 py-2 text-sm text-muted-foreground">לא נמצא סניף מתאים</li>
                  )}
                  {matches.map((branch) => {
                    const active = branch.branch_code === value.bank_branch;
                    return (
                      <li key={branch.branch_code}>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => choose(branch)}
                          className="flex w-full items-start gap-2 px-3 py-2 text-right transition hover:bg-accent"
                        >
                          <span className="mt-0.5 shrink-0 text-[13px] font-semibold text-primary">
                            {branch.branch_code}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm text-foreground">
                              {[branch.city, branch.address].filter(Boolean).join(" — ")}
                            </span>
                          </span>
                          {active && <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Field>
        </div>
      </div>

      {value.bank_branch && (
        <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          סניף {value.bank_branch}
          {value.bank_branch_name ? ` · ${value.bank_branch_name}` : ""}
        </p>
      )}
    </div>
  );
}

export default BankBranchPicker;