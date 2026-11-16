"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { flash } from "@/lib/flash";
import { createClient } from "@/lib/supabase/server";

export async function registerSession(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("session_id"));
  const supabase = await createClient();
  const title = String(formData.get("title") ?? "");
  const { error } = await supabase
    .from("live_session_registrations")
    .upsert({ session_id: id, user_id: user.id }, { onConflict: "session_id,user_id" });
  revalidatePath("/live-session");
  if (error) flash("/live-session", "error", "Gagal mendaftar sesi", `Pendaftaran "${title}" belum tercatat. Coba lagi.`);
  flash("/live-session", "ok", "Berhasil mendaftar sesi", `Kamu terdaftar di "${title}".`);
}

export async function cancelSession(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("session_id"));
  const supabase = await createClient();
  const title = String(formData.get("title") ?? "");
  const { error } = await supabase.from("live_session_registrations").delete().eq("session_id", id).eq("user_id", user.id);
  revalidatePath("/live-session");
  if (error) flash("/live-session", "error", "Gagal membatalkan pendaftaran", "Coba lagi beberapa saat lagi.");
  flash("/live-session", "ok", "Pendaftaran berhasil dibatalkan", `Kamu tidak lagi terdaftar di "${title}".`);
}

export async function joinSession(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("session_id"));
  const supabase = await createClient();
  const { data: session } = await supabase.from("live_sessions").select("meeting_url").eq("id", id).maybeSingle();
  await supabase
    .from("live_session_registrations")
    .upsert({ session_id: id, user_id: user.id, attended: true }, { onConflict: "session_id,user_id" });
  if (!session?.meeting_url) flash("/live-session", "error", "Link sesi belum tersedia", "Instruktur belum mengatur link meeting untuk sesi ini.");
  redirect(session.meeting_url);
}
