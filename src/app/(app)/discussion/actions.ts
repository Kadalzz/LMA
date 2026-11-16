"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/ui/Form";
import { requireUser } from "@/lib/auth";
import { flash } from "@/lib/flash";
import { createClient } from "@/lib/supabase/server";

function readForm(formData: FormData) {
  return {
    title: String(formData.get("title") ?? "").trim(),
    body: String(formData.get("body") ?? "").trim(),
    type: String(formData.get("type") ?? "discussion"),
    course_id: String(formData.get("course_id") ?? "") || null,
    tags: String(formData.get("tags") ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
  };
}

export async function saveDiscussion(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireUser();
  const id = String(formData.get("id") ?? "");
  const v = readForm(formData);
  const fields: Record<string, string> = {};
  if (v.title.length < 10) fields.title = "Judul minimal 10 karakter.";
  if (!v.body) fields.body = "Isi diskusi wajib diisi.";
  if (v.tags.length > 3) fields.tags = "Maksimal 3 tag.";
  if (Object.keys(fields).length) return { fields, nonce: Date.now() };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("discussions").update(v).eq("id", id)
    : await supabase.from("discussions").insert({ ...v, author_id: user.id });
  if (error) {
    return {
      error: "Data belum tersimpan karena koneksi terputus. Isian kamu tetap aman.",
      toast: { title: "Gagal menyimpan diskusi", message: "Koneksi ke server terputus. Isian kamu tidak hilang, silakan coba lagi." },
      nonce: Date.now(),
    };
  }
  revalidatePath("/discussion");
  if (id) flash("/discussion", "ok", "Diskusi berhasil diperbarui", `Perubahan pada "${v.title}" sudah disimpan.`);
  flash("/discussion", "ok", "Diskusi berhasil ditambahkan", `"${v.title}" sudah tampil di forum.`);
}

export async function deleteDiscussion(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  const title = String(formData.get("title") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("discussions").delete().eq("id", id);
  revalidatePath("/discussion");
  if (error) flash(`/discussion/${id}`, "error", "Gagal menghapus diskusi", "Diskusi masih tersimpan. Coba lagi beberapa saat.");
  flash("/discussion", "ok", "Diskusi berhasil dihapus", `"${title}" beserta komentarnya sudah dihapus.`);
}

export async function addReply(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("discussion_id"));
  const body = String(formData.get("body") ?? "").trim();
  if (!body) flash(`/discussion/${id}`, "error", "Jawaban masih kosong", "Tulis jawabanmu sebelum mengirim.");
  const supabase = await createClient();
  const { error } = await supabase.from("discussion_replies").insert({ discussion_id: id, author_id: user.id, body });
  if (error) flash(`/discussion/${id}`, "error", "Gagal mengirim jawaban", "Coba lagi beberapa saat lagi.");
  revalidatePath(`/discussion/${id}`);
  redirect(`/discussion/${id}#replies`);
}

export async function deleteReply(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  const discussionId = String(formData.get("discussion_id"));
  const supabase = await createClient();
  await supabase.from("discussion_replies").delete().eq("id", id);
  revalidatePath(`/discussion/${discussionId}`);
}

export async function toggleResolved(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  const value = formData.get("value") === "true";
  const supabase = await createClient();
  await supabase.from("discussions").update({ is_resolved: value }).eq("id", id);
  revalidatePath(`/discussion/${id}`);
  revalidatePath("/discussion");
}

export async function toggleBookmark(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("id"));
  const on = formData.get("value") === "true";
  const supabase = await createClient();
  if (on) await supabase.from("discussion_bookmarks").upsert({ user_id: user.id, discussion_id: id }, { onConflict: "user_id,discussion_id" });
  else await supabase.from("discussion_bookmarks").delete().eq("user_id", user.id).eq("discussion_id", id);
  revalidatePath("/discussion");
  revalidatePath(`/discussion/${id}`);
}
