import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import FormBuilder from "@/components/contact-form/FormBuilder";
import { getContactForm } from "@/lib/contact-form-fns";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/contact-form")({
  // המסך מוסתר כרגע — כניסה ישירה מועברת ללוח הראשי.
  beforeLoad: (ctx) => {
    requireAdminRoute(ctx);
    throw redirect({ to: "/dashboard" });
  },
  ssr: false,
  loader: () => getContactForm(),
  head: () => ({ meta: [{ title: "טופס פנייה — RESTART" }] }),
  component: ContactFormPage,
});

function ContactFormPage() {
  const config = Route.useLoaderData();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <div className="mx-auto max-w-[1400px] px-5 py-8 md:px-8">
        <h1 className="text-[28px] font-bold text-foreground">טופס פנייה לאתר</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">כל שליחה של הטופס פותחת פנייה חדשה בלוח הראשי, בשלב "חדשה".</p>
        <div className="mt-6"><FormBuilder initial={config} /></div>
      </div>
    </AppLayout>
  );
}