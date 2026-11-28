import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { MyLectures } from "@/components/lecturer/MyLectures";
import { lecturerNav } from "@/lib/nav";
import { currentLecturer } from "@/lib/sample-data";

export const Route = createFileRoute("/_authed/my-lectures")({
  ssr: false,
  head: () => ({ meta: [{ title: "לוח בקרה — RESTART" }] }),
  component: MyLecturesPage,
});

function MyLecturesPage() {
  return (
    <AppLayout navItems={lecturerNav()} role="מרצה" userName={currentLecturer.name}>
      <MyLectures />
    </AppLayout>
  );
}