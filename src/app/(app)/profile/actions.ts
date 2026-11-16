"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/Form";
import { requireUser } from "@/lib/auth";
import { flash } from "@/lib/flash";
import { hasFile, publicUrl, uploadFile } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireUser();
  const full_name = String(formData.get("full_name") ?? "").trim();
  const department = String(formData.get("department") ?? "").trim() || null;
  const avatar = formData.get("avatar");
  const fields: Record<string, string> = {};
  if (full_name.length < 2) fields.full_name = "Nama lengkap wajib diisi.";
  if (hasFile(avatar) && (!avatar.type.startsWith("image/") || avatar.size > 2 * 1024 * 1024)) fields.avatar = "Foto harus JPG atau PNG, maks. 2 MB.";
  if (Object.keys(fields).length) return { fields, nonce: Date.now() };

  const failed: FormState = {
    error: "Data belum tersimpan karena koneksi terputus. Isian kamu tetap aman.",
    toast: { title: "Gagal menyimpan profil", message: "Koneksi ke server terputus. Isian kamu tidak hilang, silakan coba lagi." },
    nonce: Date.now(),
  };
  const update: Record<string, string | null> = { full_name, department };
  if (formData.get("remove_avatar") === "1") update.avatar_url = null;
  if (hasFile(avatar)) {
    try {
      update.avatar_url = await publicUrl("avatars", await uploadFile("avatars", user.id, avatar));
    } catch {
      return failed;
    }
  }
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) return failed;
  revalidatePath("/", "layout");
  flash("/profile", "ok", "Profil berhasil diperbarui", "Perubahan informasi pribadimu sudah disimpan.");
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireUser();
  const current = String(formData.get("current") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const fields: Record<string, string> = {};
  if (!current) fields.current = "Password lama wajib diisi.";
  if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    fields.password = "Gunakan minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.";
  }
  if (password !== confirm) fields.confirm = "Konfirmasi password tidak sama.";
  if (Object.keys(fields).length) return { fields, nonce: Date.now() };

  const supabase = await createClient();
  const { error: wrong } = await supabase.auth.signInWithPassword({ email: user.email!, password: current });
  if (wrong) return { fields: { current: "Password lama salah." }, nonce: Date.now() };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return {
      error: "Password belum diubah. Password lama masih berlaku.",
      toast: { title: "Gagal mengubah password", message: "Server sedang bermasalah. Password lama masih berlaku." },
      nonce: Date.now(),
    };
  }
  flash("/profile", "ok", "Password berhasil diubah", "Gunakan password baru saat login berikutnya.");
}
