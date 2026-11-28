import { createFileRoute } from "@tanstack/react-router";
import { InviteResponse } from "@/components/invite/InviteResponse";

export const Route = createFileRoute("/invite/$token")({
  ssr: false,
  head: () => ({ meta: [{ title: "זימון זמינות — RESTART" }] }),
  component: InvitePage,
});

function InvitePage() {
  const { token } = Route.useParams();
  return <InviteResponse token={token} />;
}