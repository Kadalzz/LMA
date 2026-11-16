"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { flash } from "@/lib/flash";
import { DEFAULT_SETTINGS, getSettings, type AppSettings } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";

type Key = keyof AppSettings;

const GROUP: Partial<Record<Key, string>> = {
  organization: "Organization Profile",
  preferences: "System Preferences",
  branding: "Appearance & Branding",
  defaults: "Default Settings",
  email_notifications: "Email Notifications",
};

export async function saveSettings(fd: FormData) {
  await requireRole(["admin"]);
  const key = String(fd.get("_key")) as Key;
  const tab = String(fd.get("_tab") ?? "general");
  const back = `/admin/settings?tab=${tab}`;
  if (!(key in DEFAULT_SETTINGS)) flash(back, "error", "Gagal menyimpan pengaturan", "Grup pengaturan tidak dikenal.");
  const current = (await getSettings())[key] as unknown as Record<string, unknown>;
  const next: Record<string, unknown> = { ...current };
  for (const [field, def] of Object.entries(DEFAULT_SETTINGS[key])) {
    if (typeof def === "boolean") next[field] = fd.get(field) === "on";
    else if (typeof def === "number") next[field] = Number(fd.get(field)) || def;
    else if (fd.has(field)) next[field] = String(fd.get(field)).trim();
  }
  if (key === "branding") {
    for (const f of ["primary_color", "secondary_color"]) {
      if (!/^#[0-9a-fA-F]{6}$/.test(String(next[f]))) flash(back, "error", "Gagal menyimpan pengaturan", "Warna harus berupa kode hex, misalnya #1565E0.");
    }
  }
  const supabase = await createClient();
  const { error } = await supabase.from("app_settings").upsert({ key, value: next, updated_at: new Date().toISOString() });
  revalidatePath("/", "layout");
  const name = GROUP[key] ?? "pengaturan";
  if (error) flash(back, "error", "Gagal menyimpan pengaturan", `Perubahan ${name} belum diterapkan. Coba lagi.`);
  flash(back, "ok", "Pengaturan berhasil disimpan", `Perubahan ${name} sudah diterapkan.`);
}

export async function resetBranding() {
  await requireRole(["admin"]);
  const supabase = await createClient();
  await supabase.from("app_settings").upsert({ key: "branding", value: DEFAULT_SETTINGS.branding });
  revalidatePath("/", "layout");
  flash("/admin/settings?tab=appearance", "ok", "Warna brand dikembalikan", "Warna kembali ke default LMA.");
}

export async function createAnnouncement(fd: FormData) {
  const { user } = await requireRole(["admin"]);
  const title = String(fd.get("title") ?? "").trim();
  const body = String(fd.get("body") ?? "").trim();
  if (!title || !body) flash("/admin/settings?tab=notifications", "error", "Gagal menerbitkan pengumuman", "Judul dan isi pengumuman wajib diisi.");
  const supabase = await createClient();
  const { error } = await supabase.from("announcements").insert({ title, body, category: String(fd.get("category") ?? "news"), created_by: user.id });
  revalidatePath("/", "layout");
  if (error) flash("/admin/settings?tab=notifications", "error", "Gagal menerbitkan pengumuman", "Coba lagi beberapa saat lagi.");
  flash("/admin/settings?tab=notifications", "ok", "Pengumuman diterbitkan", "Semua pengguna sudah diberi notifikasi.");
}

export async function deleteAnnouncement(fd: FormData) {
  await requireRole(["admin"]);
  const supabase = await createClient();
  await supabase.from("announcements").delete().eq("id", String(fd.get("id")));
  revalidatePath("/", "layout");
}
