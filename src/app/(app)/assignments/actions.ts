"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/Form";
import { requireUser } from "@/lib/auth";
import { flash } from "@/lib/flash";
import { hasFile, uploadFile } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

const ALLOWED = ["pdf", "doc", "docx", "dwg", "xls", "xlsx", "ppt", "pptx", "pbix", "zip", "png", "jpg", "jpeg"];
const MAX_BYTES = 50 * 1024 * 1024;

const failed = (title: string): FormState => ({
  error: "Data belum tersimpan karena koneksi terputus. Isian kamu tetap aman.",
  toast: { title, message: "File belum terkirim karena koneksi terputus. Jangan tutup halaman, lalu coba lagi." },
  nonce: Date.now(),
});

export async function submitAssignment(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireUser();
  const assignmentId = String(formData.get("assignment_id"));
  const back = String(formData.get("back") || "/assignments");
  const draft = formData.get("intent") === "draft";
  const note = String(formData.get("note") ?? "").trim() || null;
  const file = formData.get("file");
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("assignment_submissions")
    .select("id, status, file_url")
    .eq("assignment_id", assignmentId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (existing?.status === "graded") return { error: "Tugas ini sudah dinilai dan tidak bisa diubah lagi.", nonce: Date.now() };

  const keep = formData.get("keep_file") === "1";
  if (hasFile(file)) {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED.includes(ext) || file.size > MAX_BYTES) {
      return { fields: { file: "Format file tidak didukung. Gunakan PDF, DWG, PBIX, atau ZIP (maks. 50 MB)." }, nonce: Date.now() };
    }
  } else if (!draft && !(keep && existing?.file_url)) {
    return { fields: { file: "Lampirkan file tugas sebelum mengirim." }, nonce: Date.now() };
  }

  let fileUrl = keep ? (existing?.file_url ?? null) : null;
  if (hasFile(file)) {
    try {
      fileUrl = await uploadFile("submissions", `${user.id}/${assignmentId}`, file);
    } catch {
      return failed("Gagal mengirim tugas");
    }
  }

  const wasSubmitted = existing?.status === "submitted";
  const { error } = await supabase.from("assignment_submissions").upsert(
    {
      assignment_id: assignmentId,
      user_id: user.id,
      file_url: fileUrl,
      note,
      status: draft ? "in_progress" : "submitted",
      submitted_at: draft ? null : new Date().toISOString(),
    },
    { onConflict: "assignment_id,user_id" },
  );
  if (error) return failed(draft ? "Gagal menyimpan draft" : "Gagal mengirim tugas");

  const { data: a } = await supabase.from("assignments").select("title").eq("id", assignmentId).maybeSingle();
  revalidatePath("/assignments");
  if (draft) flash(back, "ok", "Draft tersimpan", `Draft untuk "${a?.title}" sudah disimpan.`);
  if (wasSubmitted) flash(back, "ok", "Submission berhasil diperbarui", `File untuk "${a?.title}" sudah diganti.`);
  flash(back, "ok", "Tugas berhasil dikirim", `"${a?.title}" sudah dikirim ke instruktur.`);
}

export async function deleteSubmission(formData: FormData) {
  const { user } = await requireUser();
  const assignmentId = String(formData.get("assignment_id"));
  const supabase = await createClient();
  const [{ data: existing }, { data: a }] = await Promise.all([
    supabase.from("assignment_submissions").select("id, status, file_url").eq("assignment_id", assignmentId).eq("user_id", user.id).maybeSingle(),
    supabase.from("assignments").select("title").eq("id", assignmentId).maybeSingle(),
  ]);
  if (!existing || existing.status === "graded") flash("/assignments", "error", "Gagal membatalkan submission", "Submission sudah dinilai atau tidak ditemukan.");
  const { error } = await supabase.from("assignment_submissions").delete().eq("id", existing.id);
  if (error) flash("/assignments", "error", "Gagal membatalkan submission", "Submission masih tersimpan. Coba lagi beberapa saat.");
  if (existing.file_url) await supabase.storage.from("submissions").remove([existing.file_url]);
  revalidatePath("/assignments");
  flash("/assignments", "ok", "Submission berhasil dihapus", `File untuk "${a?.title}" dibatalkan. Status kembali ke To Do.`);
}
