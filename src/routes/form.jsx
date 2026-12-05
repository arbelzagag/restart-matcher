import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import PublicContactForm from "@/components/contact-form/PublicContactForm";
import FormHero from "@/components/contact-form/FormHero";
import { getContactForm, submitContactForm } from "@/lib/contact-form-fns";

export const Route = createFileRoute("/form")({
  loader: () => getContactForm(),
  head: () => ({ meta: [{ title: "הזמנת הרצאה — RESTART" }] }),
  component: FormPage,
});

function FormPage() {
  const config = Route.useLoaderData();
  const submit = useServerFn(submitContactForm);
  return (
    <div className="min-h-screen bg-background pb-10">
      <FormHero title={config.title} description={config.description} />
      <div className="relative -mt-16 px-4">
        <PublicContactForm config={config} hideHeader onSubmit={(answers) => submit({ data: { answers } })} />
      </div>
    </div>
  );
}