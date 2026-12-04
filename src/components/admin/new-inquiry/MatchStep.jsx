import { Building2, Phone, Plus, AlertCircle, Check } from "lucide-react";

// זיהוי לקוח ואיש קשר קיימים לפני השמירה.
export default function MatchStep({ orgName, accountMatches, selectedAccountId, setSelectedAccountId, phoneMatch, phoneMatchAccounts, selectedContactId, setSelectedContactId }) {
  const otherAccount = phoneMatchAccounts.length > 0 && selectedAccountId && selectedAccountId !== "new" && !phoneMatchAccounts.some((a) => a.id === selectedAccountId);
  return (
    <div className="space-y-5">
      <Section icon={Building2} title="זיהוי לקוח">
        {accountMatches.length === 0 ? (
          <Empty>לא נמצא לקוח קיים. ייווצר לקוח חדש: <b>{orgName}</b></Empty>
        ) : (
          <div className="space-y-2">
            {accountMatches.map((a) => (
              <Choice key={a.id} on={selectedAccountId === a.id} onClick={() => setSelectedAccountId(selectedAccountId === a.id ? null : a.id)} title={a.account_name} sub={a.phone} />
            ))}
            <Choice plus on={selectedAccountId === "new"} onClick={() => setSelectedAccountId("new")} title={`יצירת לקוח חדש: ${orgName}`} />
          </div>
        )}
      </Section>

      <Section icon={Phone} title="זיהוי איש קשר לפי טלפון">
        {phoneMatch ? (
          <div className="space-y-2">
            <div className="rounded-xl border border-green-200 bg-green-50 p-3">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-green-800"><Check className="h-4 w-4" /> נמצא איש קשר קיים</div>
              <div className="mt-1.5 text-[15px] font-bold text-foreground">{phoneMatch.full_name}</div>
              <div className="text-[13px] text-muted-foreground" dir="ltr">{phoneMatch.phone}</div>
              {phoneMatchAccounts.length > 0 && <div className="mt-1 text-[13px] text-muted-foreground">משויך ל: {phoneMatchAccounts.map((a) => a.account_name).join(", ")}</div>}
            </div>
            {otherAccount && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[13px] text-amber-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>איש הקשר משויך ללקוח אחר. הוא ישויך גם ללקוח הנבחר כאיש קשר היסטורי.</span>
              </div>
            )}
            <Choice on={selectedContactId === phoneMatch.id} onClick={() => setSelectedContactId(selectedContactId === phoneMatch.id ? null : phoneMatch.id)} title="שיוך לאיש הקשר הקיים" />
            <Choice plus on={selectedContactId === "new"} onClick={() => setSelectedContactId("new")} title="יצירת איש קשר חדש" />
          </div>
        ) : (
          <Empty>לא נמצא איש קשר עם הטלפון הזה. ייווצר איש קשר חדש.</Empty>
        )}
      </Section>
    </div>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2"><Icon className="h-4 w-4 text-primary" /><h3 className="text-[15px] font-bold text-foreground">{title}</h3></div>
      {children}
    </div>
  );
}

function Empty({ children }) {
  return <div className="rounded-xl border border-dashed border-border p-4 text-center text-[14px] text-muted-foreground">{children}</div>;
}

function Choice({ on, onClick, title, sub, plus }) {
  return (
    <button type="button" onClick={onClick} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-right transition-colors ${on ? "border-primary bg-accent" : "border-border hover:bg-muted"}`}>
      {plus ? (
        <Plus className="h-5 w-5 shrink-0 text-primary" />
      ) : (
        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-primary bg-primary" : "border-muted-foreground"}`}>
          {on && <Check className="h-3 w-3 text-primary-foreground" />}
        </span>
      )}
      <div className="flex-1">
        <div className="text-[15px] font-semibold text-foreground">{title}</div>
        {sub && <div className="text-[13px] text-muted-foreground" dir="ltr">{sub}</div>}
      </div>
    </button>
  );
}