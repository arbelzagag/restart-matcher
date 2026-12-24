import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { MondaySyncBar } from "@/components/admin/MondaySyncBar";
import { LecturersPool } from "@/components/admin/LecturersPool";
import { adminNav } from "@/lib/nav";
import { requireAdminRoute } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/lecturers")({
  beforeLoad: requireAdminRoute,
  head: () => ({ meta: [{ title: "מאגר מרצים — RESTART" }] }),
  component: LecturersPage,
});

function LecturersPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" area="אזור הניהול">
      <MondaySyncBar boards={["lecturers"]} />
      <LecturersPool />
    </AppLayout>
  );
}