import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { LecturersPool } from "@/components/admin/LecturersPool";
import { adminNav } from "@/lib/nav";

export const Route = createFileRoute("/_authed/lecturers")({
  head: () => ({ meta: [{ title: "מאגר מרצים — RESTART" }] }),
  component: LecturersPage,
});

function LecturersPage() {
  return (
    <AppLayout navItems={adminNav()} role="אדמין" userName="ניר" area="אזור הניהול">
      <LecturersPool />
    </AppLayout>
  );
}