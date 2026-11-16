"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/ui/Form";
import { requireRole } from "@/lib/auth";
import { fileTypeOf } from "@/lib/data/resources";
import { flash } from "@/lib/flash";
import { hasFile, uploadFile } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

const failed = (title: string): FormState => ({
  error: "Data belum tersimpan karena koneksi terputus. Isian kamu tetap aman.",
  toast: { title, message: "Koneksi ke server terputus. Isian kamu tidak hilang, silakan coba lagi." },
  nonce: Date.now(),
});

export async function saveResourceForm(_prev: FormState, fd: FormData): Promise<FormState> {
  const { user } = await requireRole(["admin", "instructor"]);
  const id = String(fd.get("id") ?? "");
  const title = String(fd.get("title") ?? "").trim();
  const category = String(fd.get("category") ?? "");
  const file = fd.get("file");
  const keep = fd.get("keep_file") === "1";

  const fields: Record<string, string> = {};
  if (!hasFile(file) && !(id && keep)) fields.file = "File wajib diunggah.";
  if (!title) fields.title = "Judul wajib diisi.";
  if (!category) fields.category = "Pilih kategori resource.";
  if (Object.keys(fields).length) return { fields, nonce: Date.now() };

  const courseId = String(fd.get("course_id") ?? "") || null;
  const row: Record<string, unknown> = {
    title,
    category,
    description: String(fd.get("description") ?? "").trim() || null,
    course_id: courseId,
    tags: String(fd.get("tags") ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 6),
  };
  if (hasFile(file)) {
    try {
      row.file_url = await uploadFile("resources", courseId ?? "general", file);
    } catch {
      return failed(id ? "Gagal menyimpan resource" : "Gagal mengunggah resource");
    }
    row.size_bytes = file.size;
    row.file_type = fileTypeOf(file.name);
  }

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("resources").update(row).eq("id", id)
    : await supabase.from("resources").insert({ ...row, uploaded_by: user.id });
  if (error) return failed(id ? "Gagal menyimpan resource" : "Gagal mengunggah resource");
  revalidatePath("/", "layout");
  if (id) flash("/resources", "ok", "Resource berhasil diperbarui", `Perubahan pada "${title}" sudah disimpan.`);
  flash("/resources", "ok", "Resource berhasil ditambahkan", `"${title}" sudah bisa diunduh peserta.`);
}

export async function removeResource(fd: FormData) {
  await requireRole(["admin", "instructor"]);
  const id = String(fd.get("id"));
  const title = String(fd.get("title") ?? "");
  const supabase = await createClient();
  const { data } = await supabase.from("resources").select("file_url").eq("id", id).maybeSingle();
  const { error } = await supabase.from("resources").delete().eq("id", id);
  if (error) flash("/resources", "error", "Gagal menghapus resource", "Resource masih tersimpan. Coba lagi beberapa saat.");
  if (data?.file_url && !/^https?:/.test(data.file_url)) await supabase.storage.from("resources").remove([data.file_url]);
  revalidatePath("/", "layout");
  flash("/resources", "ok", "Resource berhasil dihapus", `"${title}" sudah dihapus dari daftar resource.`);
}
