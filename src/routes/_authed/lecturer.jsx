import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { lecturerNav } from "@/lib/nav";
import { currentLecturer } from "@/lib/sample-data";

export const Route = createFileRoute("/_authed/lecturer")({
  ssr: false,
  component: LecturerLayout,
});

function LecturerLayout() {
  return (
    <AppLayout navItems={lecturerNav()} role="מרצה" userName={currentLecturer.name} area="אזור המרצה">
      <Outlet />
    </AppLayout>
  );
}