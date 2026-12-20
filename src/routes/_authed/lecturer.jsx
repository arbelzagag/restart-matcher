import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";
import LectureDetailsProvider from "@/components/lecturer/LectureDetailsProvider";
import { lecturerNav } from "@/lib/nav";
import { useLecturerPhoto } from "@/lib/lecturer-photo";
import { useLecturerProfile } from "@/lib/lecturer-record";
import { getLecturerAccess } from "@/lib/server-fns";
import PendingLinkScreen from "@/components/lecturer/PendingLinkScreen";

export const Route = createFileRoute("/_authed/lecturer")({
  ssr: false,
  // סטטוס הגישה תמיד מתעדכן מהשרת — לא מופעל מטמון שעלול להראות סטטוס של משתמש אחר.
  loader: () => getLecturerAccess(),
  staleTime: 0,
  component: LecturerLayout,
});

function LecturerLayout() {
  const access = Route.useLoaderData();
  const photoUrl = useLecturerPhoto();
  const { profile } = useLecturerProfile();

  if (access.status === "denied") return <PendingLinkScreen email={access.email} />;
  if (access.status === "admin") return <AdminNotice />;

  return (
    <AppLayout
      navItems={lecturerNav()}
      role="מרצה"
      userName={profile.name}
      area="אזור המרצה"
      profileTo="/lecturer/profile"
      avatarUrl={photoUrl}
    >
      {/* חלון ״פרטי ההרצאה״ אחד לכל עמודי המרצה — כל כרטיס הרצאה פותח אותו (lecture-details-context.js). */}
      <LectureDetailsProvider>
        <Outlet />
      </LectureDetailsProvider>
    </AppLayout>
  );
}

// מנהל אינו פועל בשם מרצה — אזור המרצה מיועד למרצים המקושרים לכרטיס שלהם בלבד.
function AdminNotice() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5" dir="rtl">
      <div className="surface-card w-full max-w-[460px] px-8 py-12 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <ShieldAlert className="h-8 w-8" />
        </span>
        <h1 className="mt-6 text-2xl font-bold text-foreground">אזור המרצה מיועד למרצים</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          חשבון מנהל אינו פועל בשם מרצה, כדי לעדכן תשובה או פרטים של מרצה, אפשר לעשות זאת ממסכי הניהול
        </p>
        <Link to="/dashboard" className="btn-primary mt-8 w-full">חזרה ללוח הניהול</Link>
      </div>
    </div>
  );
}