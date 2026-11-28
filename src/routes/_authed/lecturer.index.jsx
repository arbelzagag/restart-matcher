import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authed/lecturer/")({
  beforeLoad: () => {
    throw redirect({ to: "/lecturer/requests" });
  },
});