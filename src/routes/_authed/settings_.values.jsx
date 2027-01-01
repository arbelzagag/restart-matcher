import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import ValuesPage from "@/components/admin/settings/ValuesPage";
import { adminLoadValues } from "@/lib/values-admin-fns";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/settings_/values")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  loader: () => adminLoadValues(),
  head: () => ({ meta: [{ title: "ערכים ונושאים — RESTART" }] }),
  component: ValuesRoute,
});

function ValuesRoute() {
  const initial = Route.useLoaderData();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <ValuesPage initial={initial} />
    </AppLayout>
  );
}
