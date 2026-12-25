import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, UserX } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { AppLayout } from "@/components/AppLayout";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

// הקישור מבורד "אנשי קשר" ב-Monday (עמודת base44). אין עמוד לאיש קשר — מועברים לכרטיס הלקוח העכשווי שלו.
export const Route = createFileRoute("/_authed/contacts/$id")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  head: () => ({ meta: [{ title: "איש קשר — RESTART" }] }),
  component: ContactRedirectPage,
});

const rowsOf = (r) => (Array.isArray(r) ? r : r?.items || []);
const order = (a, b) => String(b.created_date || "").localeCompare(String(a.created_date || ""));

function ContactRedirectPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [contact, setContact] = useState(undefined);

  useEffect(() => {
    let alive = true;
    Promise.all([
      base44.entities.Contact.get(id).catch(() => null),
      base44.entities.ContactAccount.filter({ contact_id: id }, { limit: 50 }).then(rowsOf).catch(() => []),
    ]).then(([c, links]) => {
      if (!alive) return;
      // הלקוח העכשווי, ואם אין — הלקוח האחרון ששויך.
      const sorted = [...links].sort(order);
      const link = sorted.find((l) => l.contact_account_status === "current") || sorted[0];
      if (c && link?.account_id) navigate({ to: "/accounts/$accountId", params: { accountId: link.account_id }, replace: true });
      else setContact(c);
    });
    return () => {
      alive = false;
    };
  }, [id, navigate]);

  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      {contact === undefined ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      ) : (
        <div className="mx-auto max-w-md py-16 text-center space-y-3">
          <UserX className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="font-medium">{contact ? `${contact.full_name} לא משויך/ת ללקוח` : "איש הקשר לא נמצא"}</p>
          <Link to="/accounts" className="text-sm text-primary underline">
            לרשימת הלקוחות
          </Link>
        </div>
      )}
    </AppLayout>
  );
}
