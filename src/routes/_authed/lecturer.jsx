import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { lecturerNav } from "@/lib/nav";
import { useLecturerPhoto } from "@/lib/lecturer-photo";
import { useLecturerProfile } from "@/lib/lecturer-record";
import { getLecturerAccess } from "@/lib/server-fns";
import TestModeBanner from "@/components/lecturer/TestModeBanner";
import PendingLinkScreen from "@/components/lecturer/PendingLinkScreen";

export const Route = createFileRoute("/_authed/lecturer")({
  ssr: false,
  loader: () => getLecturerAccess(),
  component: LecturerLayout,
});

function LecturerLayout() {
  const access = Route.useLoaderData();
  const photoUrl = useLecturerPhoto();
  const { profile } = useLecturerProfile();

  if (access.status === "denied") return <PendingLinkScreen email={access.email} />;

  return (
    <AppLayout
      navItems={lecturerNav()}
      role="מרצה"
      userName={profile.name}
      area="אזור המרצה"
      profileTo="/lecturer/profile"
      avatarUrl={photoUrl}
    >
      {access.status === "test" && <TestModeBanner name={access.name} />}
      {access.status === "test_missing" && <Notice text={access.message} />}
      {(access.status === "test" || access.status === "lecturer") && <Outlet />}
    </AppLayout>
  );
}

function Notice({ text }) {
  return <div className="surface-card p-6 text-center text-base font-semibold text-destructive">{text}</div>;
}