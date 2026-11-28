import { createFileRoute } from "@tanstack/react-router";
import { MyLectures } from "@/components/lecturer/MyLectures";

export const Route = createFileRoute("/_authed/lecturer/lectures")({
  ssr: false,
  head: () => ({ meta: [{ title: "הרצאות ושכר — RESTART" }] }),
  component: MyLectures,
});