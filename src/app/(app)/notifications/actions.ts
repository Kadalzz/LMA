"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const REMOVED_PAGES = /^\/(certificates|discussion|live-session)(\/|$|\?)/;

export async function markAllRead() {
  const { user } = await requireUser();
  const supabase = await createClient();
  await supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false);
  revalidatePath("/", "layout");
}

export async function openNotification(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("id"));
  const link = String(formData.get("link") ?? "") || "/notifications";
  const supabase = await createClient();
  await supabase.from("notifications").update({ is_read: true }).eq("id", id).eq("user_id", user.id);
  revalidatePath("/", "layout");
  redirect(link.startsWith("/") && !REMOVED_PAGES.test(link) ? link : "/notifications");
}

export async function clearRead() {
  const { user } = await requireUser();
  const supabase = await createClient();
  await supabase.from("notifications").delete().eq("user_id", user.id).eq("is_read", true);
  revalidatePath("/", "layout");
}
