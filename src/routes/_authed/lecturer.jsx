import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { lecturerNav } from "@/lib/nav";
import { currentLecturer } from "@/lib/sample-data";
import { useLecturerPhoto } from "@/lib/lecturer-photo";

export const Route = createFileRoute("/_authed/lecturer")({
  ssr: false,
  component: LecturerLayout,
});

function LecturerLayout() {
  const photoUrl = useLecturerPhoto();

  return (
    <AppLayout
      navItems={lecturerNav()}
      role="מרצה"
      userName={currentLecturer.name}
      area="אזור המרצה"
      avatarUrl={photoUrl}
    >
      <Outlet />
    </AppLayout>
  );
}