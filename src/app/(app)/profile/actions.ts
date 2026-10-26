"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { hasFile, publicUrl, uploadFile } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export async function updateProfile(formData: FormData) {
  const { user } = await requireUser();
  const full_name = String(formData.get("full_name") ?? "").trim();
  const department = String(formData.get("department") ?? "").trim() || null;
  if (full_name.length < 2) redirect(`/profile?error=${encodeURIComponent("Please enter your full name.")}`);
  const update: Record<string, string | null> = { full_name, department };
  const avatar = formData.get("avatar");
  if (hasFile(avatar)) {
    if (!avatar.type.startsWith("image/")) redirect(`/profile?error=${encodeURIComponent("Avatar must be an image.")}`);
    try {
      const path = await uploadFile("avatars", user.id, avatar);
      update.avatar_url = await publicUrl("avatars", path);
    } catch (e) {
      redirect(`/profile?error=${encodeURIComponent(`Upload failed: ${(e as Error).message}`)}`);
    }
  }
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  revalidatePath("/", "layout");
  redirect(error ? `/profile?error=${encodeURIComponent(error.message)}` : `/profile?ok=${encodeURIComponent("Profile updated.")}`);
}

export async function changePassword(formData: FormData) {
  await requireUser();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) redirect(`/profile?error=${encodeURIComponent("Password must be at least 8 characters.")}`);
  if (password !== confirm) redirect(`/profile?error=${encodeURIComponent("Password confirmation does not match.")}`);
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  redirect(error ? `/profile?error=${encodeURIComponent(error.message)}` : `/profile?ok=${encodeURIComponent("Password changed.")}`);
}
