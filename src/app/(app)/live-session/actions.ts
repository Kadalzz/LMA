"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function registerSession(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("session_id"));
  const supabase = await createClient();
  const { error } = await supabase
    .from("live_session_registrations")
    .upsert({ session_id: id, user_id: user.id }, { onConflict: "session_id,user_id" });
  revalidatePath("/live-session");
  redirect(error ? `/live-session?error=${encodeURIComponent("Registration failed. Please try again.")}` : `/live-session?ok=${encodeURIComponent("You are registered for the session.")}`);
}

export async function cancelSession(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("session_id"));
  const supabase = await createClient();
  await supabase.from("live_session_registrations").delete().eq("session_id", id).eq("user_id", user.id);
  revalidatePath("/live-session");
  redirect(`/live-session?tab=registrations&ok=${encodeURIComponent("Registration cancelled.")}`);
}

export async function joinSession(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("session_id"));
  const supabase = await createClient();
  const { data: session } = await supabase.from("live_sessions").select("meeting_url").eq("id", id).maybeSingle();
  await supabase
    .from("live_session_registrations")
    .upsert({ session_id: id, user_id: user.id, attended: true }, { onConflict: "session_id,user_id" });
  if (!session?.meeting_url) redirect(`/live-session?error=${encodeURIComponent("The meeting link has not been set by the instructor yet.")}`);
  redirect(session.meeting_url);
}
