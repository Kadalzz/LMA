"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fromLocalInput } from "@/lib/utils";

function readForm(formData: FormData) {
  return {
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim() || null,
    type: String(formData.get("type") ?? "other"),
    starts_at: fromLocalInput(formData.get("starts_at")),
    ends_at: fromLocalInput(formData.get("ends_at")),
  };
}

function invalid(v: ReturnType<typeof readForm>) {
  if (!v.title) return "Title is required.";
  if (!v.starts_at) return "Start time is required.";
  if (v.ends_at && v.ends_at < v.starts_at) return "End time must be after the start time.";
  return null;
}

export async function saveEvent(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("id") ?? "");
  const v = readForm(formData);
  const err = invalid(v);
  const back = id ? `/calendar/${id}` : "/calendar/new";
  if (err) redirect(`${back}?error=${encodeURIComponent(err)}`);
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("calendar_events").update(v).eq("id", id).eq("user_id", user.id)
    : await supabase.from("calendar_events").insert({ ...v, user_id: user.id });
  if (error) redirect(`${back}?error=${encodeURIComponent("Failed to save the event.")}`);
  revalidatePath("/calendar");
  const month = v.starts_at!.slice(0, 7);
  redirect(`/calendar?month=${month}&ok=${encodeURIComponent(id ? "Event updated." : "Event added to your calendar.")}`);
}

export async function deleteEvent(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("id"));
  const supabase = await createClient();
  await supabase.from("calendar_events").delete().eq("id", id).eq("user_id", user.id);
  revalidatePath("/calendar");
  redirect(`/calendar?ok=${encodeURIComponent("Event deleted.")}`);
}
