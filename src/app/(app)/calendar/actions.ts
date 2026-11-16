"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/Form";
import { requireUser } from "@/lib/auth";
import { flash } from "@/lib/flash";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

const at = (date: string, time: string) => (date && time ? new Date(`${date}T${time}:00+07:00`).toISOString() : null);

export async function saveEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireUser();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  const start = String(formData.get("start_time") ?? "");
  const end = String(formData.get("end_time") ?? "");
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

  const fields: Record<string, string> = {};
  if (!title) fields.title = "Judul event wajib diisi.";
  if (!date) fields.date = "Tanggal wajib diisi.";
  else if (!id && date < today) fields.date = "Tanggal tidak boleh di masa lalu.";
  if (!start) fields.start_time = "Jam mulai wajib diisi.";
  if (!end) fields.end_time = "Jam selesai wajib diisi.";
  else if (start && end <= start) fields.end_time = "Jam selesai harus setelah jam mulai.";
  if (Object.keys(fields).length) return { fields, nonce: Date.now() };

  const row = {
    title,
    description: String(formData.get("description") ?? "").trim() || null,
    type: String(formData.get("type") ?? "other"),
    starts_at: at(date, start)!,
    ends_at: at(date, end),
  };
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("calendar_events").update(row).eq("id", id).eq("user_id", user.id)
    : await supabase.from("calendar_events").insert({ ...row, user_id: user.id });
  if (error) {
    return {
      error: "Data belum tersimpan karena koneksi terputus. Isian kamu tetap aman.",
      toast: { title: "Gagal menyimpan event", message: "Koneksi ke server terputus. Isian kamu tidak hilang, silakan coba lagi." },
      nonce: Date.now(),
    };
  }
  revalidatePath("/calendar");
  const back = `/calendar?month=${date.slice(0, 7)}`;
  if (id) flash(back, "ok", "Event berhasil diperbarui", `"${title}" sekarang tercatat pada ${formatDate(row.starts_at)}.`);
  flash(back, "ok", "Event berhasil ditambahkan", `"${title}" tercatat pada ${formatDate(row.starts_at)}.`);
}

export async function deleteEvent(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("id"));
  const title = String(formData.get("title") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_events").delete().eq("id", id).eq("user_id", user.id);
  revalidatePath("/calendar");
  if (error) flash("/calendar", "error", "Gagal menghapus event", "Event masih tersimpan. Coba lagi beberapa saat.");
  flash("/calendar", "ok", "Event berhasil dihapus", `"${title}" sudah dihapus dari kalendermu.`);
}
