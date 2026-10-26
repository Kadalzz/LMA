import type { Metadata } from "next";
import { EventForm } from "@/components/learner/EventForm";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { saveEvent } from "../actions";

export const metadata: Metadata = { title: "Add Event" };

export default async function NewEvent({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  await requireUser();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHeader title="Add to Calendar" crumbs={[{ label: "Calendar", href: "/calendar" }, { label: "New Event" }]} banner={false} />
      <Flash error={sp.error} />
      <EventForm action={saveEvent} />
    </div>
  );
}
