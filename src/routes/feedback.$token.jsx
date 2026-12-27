import { createFileRoute } from "@tanstack/react-router";
import PublicFeedbackForm from "@/components/feedback/PublicFeedbackForm";
import FormHero from "@/components/contact-form/FormHero";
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
    <div dir="rtl" className="min-h-screen bg-background pb-10">
      <FormHero title="משוב לאחר הרצאה" description="תודה שבחרתם ב-RESTART! הדעה שלכם עוזרת לנו להשתפר, לדייק ולפתח את המרצים והמרכז. נשמח לדקה מזמנכם 🙂" />
      <div className="relative -mt-16 px-4">
        <PublicFeedbackForm token={token} info={info} />
      </div>
    </div>
  );
}
