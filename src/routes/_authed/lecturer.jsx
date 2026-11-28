import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { lecturerNav } from "@/lib/nav";
import { useLecturerPhoto } from "@/lib/lecturer-photo";
import { useLecturerProfile } from "@/lib/lecturer-record";

export const Route = createFileRoute("/_authed/lecturer")({
  ssr: false,
  component: LecturerLayout,
});

function LecturerLayout() {
  const photoUrl = useLecturerPhoto();
  const { profile } = useLecturerProfile();

  return (
    <AppLayout
      navItems={lecturerNav()}
      role="מרצה"
      userName={profile.name}
      area="אזור המרצה"
      avatarUrl={photoUrl}
    >
      <Outlet />
    </AppLayout>
  );
}