import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import SettingsPage from "@/components/admin/settings/SettingsPage";
import { getSettings } from "@/lib/settings-fns";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/settings")({
  beforeLoad: requireAdminRoute,
  ssr: false,
  loader: () => getSettings(),
  head: () => ({ meta: [{ title: "הגדרות — RESTART" }] }),
  component: Settings,
});

function Settings() {
  const settings = Route.useLoaderData();
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <SettingsPage settings={settings} />
    </AppLayout>
  );
}
