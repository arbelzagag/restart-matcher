import { createFileRoute } from "@tanstack/react-router";
import { LecturerProfilePage } from "@/components/lecturer/LecturerProfilePage";

export const Route = createFileRoute("/_authed/lecturer/profile")({
  ssr: false,
  head: () => ({ meta: [{ title: "הפרופיל שלי — RESTART" }] }),
  component: LecturerProfilePage,
});