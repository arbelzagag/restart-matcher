import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import { OpportunityStoreProvider } from "@/lib/opportunityStore";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const { user } = Route.useRouteContext();
  return (
    <OpportunityStoreProvider isAdmin={user?.role === "admin"}>
      <Outlet />
    </OpportunityStoreProvider>
  );
}