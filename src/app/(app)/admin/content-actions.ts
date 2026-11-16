"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { fileTypeOf } from "@/lib/data/resources";
import { hasFile, publicUrl, uploadFile } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { fromLocalInput, slugify } from "@/lib/utils";

const STAFF = ["admin", "instructor"] as const;
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const opt = (fd: FormData, k: string) => str(fd, k) || null;
const go = (path: string, kind: "ok" | "error", msg: string): never => redirect(`${path}?${kind}=${encodeURIComponent(msg)}`);

export async function saveSession(fd: FormData) {
  const { user } = await requireRole([...STAFF]);
  const id = str(fd, "id");
  const back = id ? `/admin/live-sessions/${id}` : "/admin/live-sessions";
  const starts = fromLocalInput(fd.get("starts_at"));
  const ends = fromLocalInput(fd.get("ends_at"));
  if (!str(fd, "title") || !starts || !ends) go(back, "error", "Judul, waktu mulai, dan waktu selesai wajib diisi.");
  if (ends! <= starts!) go(back, "error", "Waktu selesai harus setelah waktu mulai.");
  const row: Record<string, unknown> = {
    title: str(fd, "title"),
    description: opt(fd, "description"),
    course_id: opt(fd, "course_id"),
    category_id: opt(fd, "category_id"),
    instructor_id: opt(fd, "instructor_id") ?? user.id,
    level: str(fd, "level") || "all_level",
    starts_at: starts,
    ends_at: ends,
    meeting_url: opt(fd, "meeting_url"),
    recording_url: opt(fd, "recording_url"),
    capacity: Number(fd.get("capacity")) || null,
  };
  const thumb = fd.get("thumbnail");
  if (hasFile(thumb)) row.thumbnail_url = await publicUrl("thumbnails", await uploadFile("thumbnails", "sessions", thumb));
  const supabase = await createClient();
  const { error } = id ? await supabase.from("live_sessions").update(row).eq("id", id) : await supabase.from("live_sessions").insert(row);
  revalidatePath("/", "layout");
  go(back, error ? "error" : "ok", error ? error.message : id ? "Sesi berhasil diperbarui" : "Sesi live berhasil ditambahkan");
}

export async function deleteSession(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("live_sessions").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  go("/admin/live-sessions", "ok", "Sesi berhasil dihapus");
}

export async function setAttendance(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase
    .from("live_session_registrations")
    .update({ attended: fd.get("value") === "true" })
    .eq("session_id", str(fd, "session_id"))
    .eq("user_id", str(fd, "user_id"));
  revalidatePath(`/admin/live-sessions/${str(fd, "session_id")}`);
}

export async function saveResource(fd: FormData) {
  const { user } = await requireRole([...STAFF]);
  const file = fd.get("file");
  const link = opt(fd, "link");
  if (!str(fd, "title")) go("/admin/resources", "error", "Judul wajib diisi.");
  if (!hasFile(file) && !link) go("/admin/resources", "error", "Unggah file atau isi link.");
  const courseId = opt(fd, "course_id");
  let fileUrl = link!;
  let size: number | null = null;
  let type = link ? fileTypeOf(new URL(link).pathname) : null;
  if (hasFile(file)) {
    try {
      fileUrl = await uploadFile("resources", courseId ?? "general", file);
    } catch (e) {
      go("/admin/resources", "error", `Gagal mengunggah file: ${(e as Error).message}`);
    }
    size = file.size;
    type = fileTypeOf(file.name);
  }
  const supabase = await createClient();
  const { error } = await supabase.from("resources").insert({
    title: str(fd, "title"),
    description: opt(fd, "description"),
    category: str(fd, "category") || "Documents",
    file_type: type,
    file_url: fileUrl,
    size_bytes: size,
    course_id: courseId,
    uploaded_by: user.id,
    tags: str(fd, "tags").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 6),
  });
  revalidatePath("/", "layout");
  go("/admin/resources", error ? "error" : "ok", error ? error.message : "Resource berhasil ditambahkan");
}

export async function deleteResource(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  const { data } = await supabase.from("resources").select("file_url").eq("id", str(fd, "id")).maybeSingle();
  if (data?.file_url && !/^https?:/.test(data.file_url)) await supabase.storage.from("resources").remove([data.file_url]);
  await supabase.from("resources").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
}

export async function savePath(fd: FormData) {
  await requireRole([...STAFF]);
  const id = str(fd, "id");
  const title = str(fd, "title");
  const back = id ? `/admin/learning-paths/${id}` : "/admin/learning-paths";
  if (!title) go(back, "error", "Judul wajib diisi.");
  const row: Record<string, unknown> = {
    title,
    slug: slugify(str(fd, "slug") || title),
    description: opt(fd, "description"),
    category_id: opt(fd, "category_id"),
    is_published: fd.get("is_published") === "on",
  };
  const thumb = fd.get("thumbnail");
  if (hasFile(thumb)) row.thumbnail_url = await publicUrl("thumbnails", await uploadFile("thumbnails", "paths", thumb));
  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("learning_paths").update(row).eq("id", id).select("id").single()
    : await supabase.from("learning_paths").insert(row).select("id").single();
  revalidatePath("/", "layout");
  if (error || !data) go(back, "error", error?.code === "23505" ? "Slug sudah dipakai." : (error?.message ?? "Gagal menyimpan."));
  go(`/admin/learning-paths/${data!.id}`, "ok", id ? "Learning path berhasil diperbarui" : "Learning path berhasil ditambahkan");
}

export async function deletePath(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("learning_paths").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  go("/admin/learning-paths", "ok", "Learning path berhasil dihapus");
}

export async function addPathCourse(fd: FormData) {
  await requireRole([...STAFF]);
  const pathId = str(fd, "path_id");
  const back = `/admin/learning-paths/${pathId}`;
  if (!str(fd, "course_id")) go(back, "error", "Pilih course.");
  const supabase = await createClient();
  const { count } = await supabase.from("learning_path_courses").select("course_id", { count: "exact", head: true }).eq("path_id", pathId);
  const { error } = await supabase.from("learning_path_courses").upsert({
    path_id: pathId,
    course_id: str(fd, "course_id"),
    level: str(fd, "level") || "basic",
    position: Number(fd.get("position")) || (count ?? 0) + 1,
  });
  revalidatePath("/", "layout");
  go(back, error ? "error" : "ok", error ? error.message : "Course ditambahkan ke learning path");
}

export async function removePathCourse(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("learning_path_courses").delete().eq("path_id", str(fd, "path_id")).eq("course_id", str(fd, "course_id"));
  revalidatePath("/", "layout");
}
