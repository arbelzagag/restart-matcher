// עמוד תיק לקוח — שורת ארגון קומפקטית וטבלת הזדמנויות. אנשי קשר מוסתרים.
import { useState, useEffect } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowRight, Loader2, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import RecordMenu from "@/components/admin/RecordMenu";
import MondaySyncTag from "@/components/admin/MondaySyncTag";
import { AccountDossier } from "./AccountDossier";
import { OpportunitiesLedger } from "./OpportunitiesLedger";
import { AccountEditDialog } from "./AccountEditDialog";

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);

// from — העמוד שממנו נכנסו (פנייה, לוח): כפתור החזרה מחזיר לשם, במקום ״חזרה ללקוחות״.
const backLabel = (from) => (from.startsWith("/inquiries") || from.startsWith("/opportunities") ? "חזרה לפנייה" : from === "/" || from.startsWith("/dashboard") ? "חזרה ללוח" : "חזרה");

export function AccountDetail({ accountId, from }) {
  const navigate = useNavigate();
  const router = useRouter();
  // חזרה: אחורה בהיסטוריה (אותו מקום בעמוד הקודם); בלי היסטוריה — מעבר לעמוד עצמו.
  const goBack = () => {
    if (!from) return navigate({ to: "/accounts" });
    if (router.history.canGoBack()) return router.history.back();
    return navigate({ to: from });
  };
  const [account, setAccount] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      base44.entities.Account.get(accountId).catch(() => null),
      base44.entities.ContactAccount.filter({ account_id: accountId }, { limit: 100 }).then((r) => {
        const links = rowsOf(r);
        if (!links.length) return [];
        return base44.entities.Contact.filter({ id: { $in: links.map((l) => l.contact_id) } }, { limit: 100 }).then(rowsOf);
      }),
      base44.entities.Opportunity.filter({ account_id: accountId }, { limit: 200, sort: "-created_date" }).then(rowsOf),
      base44.entities.Lecturer.filter({}, { limit: 500 }).then(rowsOf),
    ]).then(([acc, cons, opps, lecs]) => {
      setAccount(acc);
      setContacts(cons);
      setOpportunities(opps);
      setLecturers(lecs);
      setLoading(false);
    });
  }, [accountId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6f6]">
        <Loader2 className="h-6 w-6 animate-spin text-[#00707a]" />
        <span className="mr-3 text-base text-[#4d646b]">טוען…</span>
      </div>
    );
  }

  if (!account) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f3f6f6]">
        <p className="text-base text-[#4d646b]">הלקוח לא נמצא</p>
        <button onClick={() => navigate({ to: "/accounts" })} className="btn-secondary">חזרה ללקוחות</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f6f6] px-6 py-10 md:px-12 lg:px-16">
      <div className="mx-auto max-w-[1400px]">
        {/* כותרת עליונה */}
        <div className="rise-anim" style={{ animationDelay: "0.05s" }}>
          {/* החזרה, ובצד השני תפריט הפעולות (פתיחה ב-Monday). */}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={goBack}
              className="inline-flex items-center gap-2.5 text-lg font-normal text-[#4d646b] transition-colors hover:text-[#00707a] focus-visible:outline-none focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#00707a]"
            >
              <ArrowRight className="h-5 w-5" /> {from ? backLabel(from) : "חזרה ללקוחות"}
            </button>
            <RecordMenu entity="Account" id={account.id} />
          </div>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-5xl font-extrabold leading-tight text-[#1c2c31] md:text-6xl">{account.account_name}</h1>
              {/* בעיה בסנכרון עם Monday — רק כשיש (החלטה 28.12). */}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-xl font-light text-[#4d646b]">כרטיס לקוח והיסטוריית פניות</p>
                <MondaySyncTag entity="Account" id={account.id} size="lg" />
              </div>
            </div>
            {/* הזמנה חוזרת — לקוח פרטי וארגון באותו אופן: פנייה חדשה שנשמרת בכרטיס הזה. */}
            <button
              onClick={() => navigate({ to: "/inquiries/new", search: { account: account.id } })}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#00707a] px-5 text-base font-semibold text-white transition-colors hover:bg-[#005d66]"
            >
              <Plus className="h-5 w-5" /> פנייה חדשה ללקוח
            </button>
          </div>
        </div>

        {/* שורת פרטי ארגון */}
        <div className="mt-8" style={{ animationDelay: "0.2s" }}>
          <AccountDossier account={account} opportunityCount={opportunities.length} onEdit={() => setEditOpen(true)} />
        </div>

        {/* טבלת הזדמנויות */}
        <div className="mt-6" style={{ animationDelay: "0.35s" }}>
          <OpportunitiesLedger opportunities={opportunities} contacts={contacts} lecturers={lecturers} accountName={account.account_name} />
        </div>
      </div>

      <AccountEditDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        account={account}
        onSaved={(updated) => setAccount(updated)}
      />
    </div>
  );
}

export default AccountDetail;