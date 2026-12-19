import { createFileRoute } from "@tanstack/react-router";
import PublicFeedbackForm from "@/components/feedback/PublicFeedbackForm";
import { getPublicFeedback } from "@/lib/feedback-fns";

// טופס המשוב הציבורי — נפתח מהקישור האישי שניר שלח ללקוח, בלי התחברות.
export const Route = createFileRoute("/feedback/$token")({
  loader: ({ params }) => (/^[A-Za-z0-9_-]{20,80}$/.test(params.token) ? getPublicFeedback({ data: { token: params.token } }) : { found: false }),
  head: () => ({ meta: [{ title: "משוב על ההרצאה — RESTART" }, { name: "robots", content: "noindex" }] }),
  component: FeedbackPage,
});

function FeedbackPage() {
  const info = Route.useLoaderData();
  const { token } = Route.useParams();
  return (
    <div dir="rtl" className="min-h-screen bg-background px-4 py-10">
      <PublicFeedbackForm token={token} info={info} />
    </div>
  );
}
