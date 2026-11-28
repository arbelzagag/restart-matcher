import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { LecturerHome } from "@/components/lecturer/LecturerHome";
import { lecturerNav } from "@/lib/nav";
import { currentLecturer } from "@/lib/sample-data";

export const Route = createFileRoute("/_authed/my-home")({
  ssr: false,
  head: () => ({ meta: [{ title: "הפניות שלי — RESTART" }] }),
  component: MyHomePage,
});

function MyHomePage() {
  return (
    <AppLayout navItems={lecturerNav()} role="מרצה" userName={currentLecturer.name}>
      <LecturerHome />
    </AppLayout>
  );
}