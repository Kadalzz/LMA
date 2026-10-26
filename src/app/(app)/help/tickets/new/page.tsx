import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, SelectField, SubmitButton, TextareaField } from "@/components/ui/Form";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { HELP_TOPICS } from "@/lib/data/help";
import { createTicket } from "../../actions";

export const metadata: Metadata = { title: "Submit a Ticket" };

export default async function NewTicket({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  await requireUser();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHeader title="Submit a Ticket" crumbs={[{ label: "Help & Support", href: "/help" }, { label: "New Ticket" }]} banner={false} />
      <Flash error={sp.error} />
      <Card>
        <form action={createTicket} className="flex flex-col gap-4">
          <Field label="Subject" name="subject" required minLength={5} placeholder="e.g. I cannot open the Civil 3D lesson video" />
          <SelectField label="Category" name="category" placeholder="Select a category" options={HELP_TOPICS.map((t) => ({ value: t.key, label: t.key }))} />
          <TextareaField label="Describe the issue" name="body" required minLength={10} rows={7} placeholder="What happened? What did you expect? Include the course or page name." />
          <div className="flex justify-end gap-2">
            <LinkButton href="/help" variant="outline">
              Cancel
            </LinkButton>
            <SubmitButton pendingText="Submitting...">Submit Ticket</SubmitButton>
          </div>
        </form>
      </Card>
    </div>
  );
}
