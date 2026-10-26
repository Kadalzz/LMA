import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventForm } from "@/components/learner/EventForm";
import { Card } from "@/components/ui/Card";
import { Flash } from "@/components/ui/Flash";
import { ConfirmSubmit } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { deleteEvent, saveEvent } from "../actions";

export const metadata: Metadata = { title: "Edit Event" };

export default async function EditEvent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { user } = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("calendar_events")
    .select("id, title, description, type, starts_at, ends_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!data) notFound();
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHeader title="Edit Event" crumbs={[{ label: "Calendar", href: "/calendar" }, { label: data.title }]} banner={false} />
      <Flash error={sp.error} />
      <EventForm action={saveEvent} initial={data} />
      <Card className="flex items-center justify-between">
        <p className="text-[13px] text-muted">Remove this event from your calendar.</p>
        <form action={deleteEvent}>
          <input type="hidden" name="id" value={data.id} />
          <ConfirmSubmit variant="danger" message="Delete this event?">
            Delete Event
          </ConfirmSubmit>
        </form>
      </Card>
    </div>
  );
}
