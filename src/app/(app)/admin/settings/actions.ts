"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { DEFAULT_SETTINGS, getSettings, type AppSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

type Key = keyof AppSettings;

export async function saveSettings(fd: FormData) {
  await requireRole(["admin"]);
  const key = String(fd.get("_key")) as Key;
  const tab = String(fd.get("_tab") ?? "general");
  if (!(key in DEFAULT_SETTINGS)) redirect(`/admin/settings?tab=${tab}&error=${encodeURIComponent("Unknown settings group.")}`);
  const current = (await getSettings())[key] as unknown as Record<string, unknown>;
  const next: Record<string, unknown> = { ...current };
  for (const [field, def] of Object.entries(DEFAULT_SETTINGS[key])) {
    if (typeof def === "boolean") next[field] = fd.get(field) === "on";
    else if (typeof def === "number") next[field] = Number(fd.get(field)) || def;
    else if (fd.has(field)) next[field] = String(fd.get(field)).trim();
  }
  if (key === "branding") {
    for (const f of ["primary_color", "secondary_color"]) {
      if (!/^#[0-9a-fA-F]{6}$/.test(String(next[f]))) redirect(`/admin/settings?tab=${tab}&error=${encodeURIComponent("Colors must be hex values like #1565E0.")}`);
    }
  }
  const supabase = await createClient();
  const { error } = await supabase.from("app_settings").upsert({ key, value: next, updated_at: new Date().toISOString() });
  revalidatePath("/", "layout");
  redirect(`/admin/settings?tab=${tab}&${error ? `error=${encodeURIComponent(error.message)}` : `ok=${encodeURIComponent("Settings saved.")}`}`);
}

export async function resetBranding() {
  await requireRole(["admin"]);
  const supabase = await createClient();
  await supabase.from("app_settings").upsert({ key: "branding", value: DEFAULT_SETTINGS.branding });
  revalidatePath("/", "layout");
  redirect(`/admin/settings?tab=appearance&ok=${encodeURIComponent("Branding reset to default.")}`);
}

export async function createAnnouncement(fd: FormData) {
  const { user } = await requireRole(["admin"]);
  const title = String(fd.get("title") ?? "").trim();
  const body = String(fd.get("body") ?? "").trim();
  if (!title || !body) redirect(`/admin/settings?tab=notifications&error=${encodeURIComponent("Title and message are required.")}`);
  const supabase = await createClient();
  const { error } = await supabase.from("announcements").insert({ title, body, category: String(fd.get("category") ?? "news"), created_by: user.id });
  revalidatePath("/", "layout");
  redirect(`/admin/settings?tab=notifications&${error ? `error=${encodeURIComponent(error.message)}` : `ok=${encodeURIComponent("Announcement published and all users notified.")}`}`);
}

export async function deleteAnnouncement(fd: FormData) {
  await requireRole(["admin"]);
  const supabase = await createClient();
  await supabase.from("announcements").delete().eq("id", String(fd.get("id")));
  revalidatePath("/", "layout");
}
