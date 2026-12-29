import { useEffect } from "react";
import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import { OpportunityStoreProvider } from "@/lib/opportunityStore";
import { recordLastPath } from "@/lib/last-page";
import AssignmentOutcomeHost from "@/components/admin/profile/AssignmentOutcomeHost";
import MondayBackgroundSync from "@/components/admin/MondayBackgroundSync";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const { user } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // שומר את הנתיב האחרון בתחום המחובר — כדי שרענון שנוחת על "/" ידע לאן להחזיר מרצה.
  useEffect(() => { recordLastPath(pathname); }, [pathname]);
  return (
    <OpportunityStoreProvider isAdmin={user?.role === "admin"}>
      <Outlet />
      {user?.role === "admin" && <AssignmentOutcomeHost />}
      {/* זמני (29.12): סנכרון Monday ברקע מכל מסך, עד שה-webhook האמיתי יעלה. להסרה: lib/monday/background. */}
      {user?.role === "admin" && <MondayBackgroundSync />}
    </OpportunityStoreProvider>
  );
}