import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { CardSkeleton } from "@/components/Rows";
import { loadInquiryClient } from "@/lib/inquiry-client";
import { AppLayout } from "@/components/AppLayout";
import InquiryWorkspace from "@/components/admin/inquiry/InquiryWorkspace";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/inquiries/new")({
  beforeLoad: requireAdminRoute,
  // accountId — פנייה שנפתחת מכרטיס לקוח: פרטי הלקוח כבר מלאים. בכתובת רק המזהה, בלי פרטים אישיים.
  validateSearch: (search) => (typeof search.accountId === "string" && /^[\w-]{1,64}$/.test(search.accountId) ? { accountId: search.accountId, from: "account" } : {}),
  ssr: false,
  head: () => ({ meta: [{ title: "פנייה חדשה — RESTART" }] }),
  component: NewInquiryPage,
});

function NewInquiryPage() {
  const { accountId } = Route.useSearch();
  // null — עוד נטען. לקוח שלא נמצא — פנייה חדשה רגילה.
  const [initial, setInitial] = useState(accountId ? null : {});
  useEffect(() => {
    if (accountId) loadInquiryClient(accountId).then(setInitial).catch(() => setInitial({}));
  }, [accountId]);
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      {initial ? <InquiryWorkspace initial={initial.form ? initial : undefined} /> : <PageShell><CardSkeleton lines={2} className="mb-4" /><CardSkeleton lines={5} /></PageShell>}
    </AppLayout>
  );
}