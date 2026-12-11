"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/ui/Form";
import { requireRole } from "@/lib/auth";
import { flash } from "@/lib/flash";
import { hasFile, publicUrl, uploadFile } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { fromLocalInput, slugify } from "@/lib/utils";

const STAFF = ["admin", "instructor"] as const;
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const opt = (fd: FormData, k: string) => str(fd, k) || null;
const num = (fd: FormData, k: string, d = 0) => {
  const n = Number(fd.get(k));
  return Number.isFinite(n) ? n : d;
};
const go = (path: string, kind: "ok" | "error", msg: string): never => redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(msg)}`);

const endsBeforeStart = (fd: FormData) => Boolean(str(fd, "start_date") && str(fd, "end_date") && str(fd, "end_date") < str(fd, "start_date"));

export async function saveCourse(fd: FormData) {
  await requireRole([...STAFF]);
  const id = str(fd, "id");
  const title = str(fd, "title");
  if (title.length < 3) go(id ? `/admin/courses/${id}` : "/admin/courses/new", "error", "Judul wajib diisi.");
  const supabase = await createClient();
  const row: Record<string, unknown> = {
    title,
    slug: slugify(str(fd, "slug") || title),
    description: opt(fd, "description"),
    category_id: opt(fd, "category_id"),
    instructor_id: opt(fd, "instructor_id"),
    level: str(fd, "level") || "beginner",
    type: str(fd, "type") || "self_paced",
    status: str(fd, "status") || "draft",
    language: str(fd, "language") || "id",
    is_featured: fd.get("is_featured") === "on",
    start_date: opt(fd, "start_date"),
    end_date: opt(fd, "end_date"),
    requires_approval: fd.get("requires_approval") === "on",
  };
  if (endsBeforeStart(fd)) go(id ? `/admin/courses/${id}` : "/admin/courses/new", "error", "Tanggal selesai tidak boleh sebelum tanggal mulai.");
  const thumb = fd.get("thumbnail");
  if (hasFile(thumb)) {
    const path = await uploadFile("thumbnails", "courses", thumb);
    row.thumbnail_url = await publicUrl("thumbnails", path);
  }
  const { data, error } = id
    ? await supabase.from("courses").update(row).eq("id", id).select("id").single()
    : await supabase.from("courses").insert(row).select("id").single();
  if (error || !data) go(id ? `/admin/courses/${id}` : "/admin/courses/new", "error", error?.code === "23505" ? "Slug sudah dipakai course lain." : (error?.message ?? "Gagal menyimpan."));
  revalidatePath("/", "layout");
  go(id ? `/admin/courses/${data!.id}` : `/admin/courses/${data!.id}/content`, "ok", id ? "Course berhasil diperbarui" : "Course berhasil ditambahkan");
}

export async function saveCourseForm(_prev: FormState, fd: FormData): Promise<FormState> {
  const { user } = await requireRole([...STAFF]);
  const id = str(fd, "id");
  const title = str(fd, "title");
  const fields: Record<string, string> = {};
  if (title.length < 3) fields.title = "Judul course wajib diisi.";
  if (!str(fd, "category_id")) fields.category_id = "Pilih kategori course.";
  if (!str(fd, "instructor_id")) fields.instructor_id = "Pilih instructor.";
  if (endsBeforeStart(fd)) fields.end_date = "Tanggal selesai tidak boleh sebelum tanggal mulai.";
  if (Object.keys(fields).length) return { fields, nonce: Date.now() };

  const row: Record<string, unknown> = {
    title,
    description: opt(fd, "description"),
    category_id: str(fd, "category_id"),
    instructor_id: str(fd, "instructor_id") || user.id,
    level: str(fd, "level") || "beginner",
    type: str(fd, "type") || "self_paced",
    start_date: opt(fd, "start_date"),
    end_date: opt(fd, "end_date"),
    requires_approval: fd.get("requires_approval") === "on",
  };
  if (!id) Object.assign(row, { slug: `${slugify(title)}-${Date.now().toString(36)}`, status: "draft" });
  const failed: FormState = {
    error: "Data belum tersimpan karena koneksi terputus. Isian kamu tetap aman.",
    toast: { title: "Gagal menyimpan course", message: "Koneksi ke server terputus. Isian kamu tidak hilang, silakan coba lagi." },
    nonce: Date.now(),
  };
  const thumb = fd.get("thumbnail");
  if (hasFile(thumb)) {
    try {
      row.thumbnail_url = await publicUrl("thumbnails", await uploadFile("thumbnails", "courses", thumb));
    } catch {
      return failed;
    }
  }
  const supabase = await createClient();
  const { error } = id ? await supabase.from("courses").update(row).eq("id", id) : await supabase.from("courses").insert(row);
  if (error) return failed;
  revalidatePath("/", "layout");
  if (id) flash("/admin/courses", "ok", "Course berhasil diperbarui", `Perubahan pada "${title}" sudah disimpan.`);
  flash("/admin/courses", "ok", "Course berhasil ditambahkan", `"${title}" tersimpan sebagai Draft.`);
}

export async function setCourseStatus(fd: FormData) {
  await requireRole([...STAFF]);
  const status = str(fd, "status");
  const title = str(fd, "title");
  const supabase = await createClient();
  const { error } = await supabase.from("courses").update({ status }).eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  if (error) flash("/admin/courses", "error", "Gagal mengubah status course", "Coba lagi beberapa saat lagi.");
  if (status === "archived") flash("/admin/courses", "ok", "Course diarsipkan", `"${title}" disembunyikan dari katalog.`);
  flash("/admin/courses", "ok", "Course dipublikasikan", `"${title}" sekarang tampil di katalog.`);
}

export async function deleteCourse(fd: FormData) {
  await requireRole([...STAFF]);
  const title = str(fd, "title");
  const supabase = await createClient();
  const { error } = await supabase.from("courses").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  if (error) flash("/admin/courses", "error", "Gagal menghapus course", `"${title}" belum terhapus. Coba lagi beberapa saat.`);
  flash("/admin/courses", "ok", "Course berhasil dihapus", `"${title}" telah dihapus dari daftar course.`);
}

export async function saveCategory(fd: FormData) {
  await requireRole([...STAFF]);
  const name = str(fd, "name");
  if (!name) flash("/admin/courses", "error", "Nama kategori wajib diisi");
  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({ name, slug: slugify(name) });
  revalidatePath("/", "layout");
  if (error) flash("/admin/courses", "error", "Gagal menambah kategori", "Kategori dengan nama itu sudah ada.");
  flash("/admin/courses", "ok", "Kategori ditambahkan", `Kategori "${name}" siap digunakan.`);
}

export async function deleteCategory(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("categories").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
}

export async function saveModule(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const id = str(fd, "id");
  const back = `/admin/courses/${courseId}/content`;
  const title = str(fd, "title");
  if (!title) go(back, "error", "Judul modul wajib diisi.");
  const supabase = await createClient();
  if (id) {
    await supabase.from("modules").update({ title, description: opt(fd, "description") }).eq("id", id);
  } else {
    const { count } = await supabase.from("modules").select("id", { count: "exact", head: true }).eq("course_id", courseId);
    await supabase.from("modules").insert({ course_id: courseId, title, description: opt(fd, "description"), position: (count ?? 0) + 1 });
  }
  revalidatePath("/", "layout");
  go(back, "ok", id ? "Modul berhasil diperbarui" : "Modul berhasil ditambahkan");
}

export async function moveModule(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const id = str(fd, "id");
  const dir = num(fd, "dir");
  const supabase = await createClient();
  const { data } = await supabase.from("modules").select("id, position").eq("course_id", courseId).order("position");
  const list = data ?? [];
  const i = list.findIndex((m) => m.id === id);
  const j = i + dir;
  if (i >= 0 && j >= 0 && j < list.length) {
    await supabase.from("modules").update({ position: j + 1 }).eq("id", list[i]!.id);
    await supabase.from("modules").update({ position: i + 1 }).eq("id", list[j]!.id);
  }
  revalidatePath(`/admin/courses/${courseId}/content`);
}

export async function deleteModule(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("modules").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
}

export async function saveLesson(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const moduleId = str(fd, "module_id");
  const id = str(fd, "id");
  const back = `/admin/courses/${courseId}/content`;
  const title = str(fd, "title");
  if (!title) go(back, "error", "Judul lesson wajib diisi.");
  const supabase = await createClient();
  const row: Record<string, unknown> = {
    title,
    type: str(fd, "type") || "video",
    body: opt(fd, "body"),
    duration_minutes: Math.max(0, Math.round(num(fd, "duration_minutes"))),
  };
  const url = opt(fd, "content_url");
  if (url) row.content_url = url;
  const file = fd.get("file");
  if (hasFile(file)) {
    try {
      row.content_url = await uploadFile("course-content", courseId, file);
    } catch (e) {
      go(back, "error", `Gagal mengunggah file: ${(e as Error).message}`);
    }
  }
  if (id) {
    await supabase.from("lessons").update(row).eq("id", id);
  } else {
    const { count } = await supabase.from("lessons").select("id", { count: "exact", head: true }).eq("module_id", moduleId);
    await supabase.from("lessons").insert({ ...row, module_id: moduleId, position: (count ?? 0) + 1 });
  }
  revalidatePath("/", "layout");
  go(back, "ok", id ? "Lesson berhasil diperbarui" : "Lesson berhasil ditambahkan");
}

export async function deleteLesson(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("lessons").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
}

export async function saveAssignment(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const id = str(fd, "id");
  const back = id ? `/admin/courses/${courseId}/assignments/${id}` : `/admin/courses/${courseId}/assignments`;
  const title = str(fd, "title");
  if (!title) go(back, "error", "Judul wajib diisi.");
  const supabase = await createClient();
  const row = {
    course_id: courseId,
    title,
    description: opt(fd, "description"),
    type: str(fd, "type") || "individual",
    due_at: fromLocalInput(fd.get("due_at")),
    max_score: Math.max(1, Math.round(num(fd, "max_score", 100))),
  };
  const { error } = id ? await supabase.from("assignments").update(row).eq("id", id) : await supabase.from("assignments").insert(row);
  revalidatePath("/", "layout");
  go(back, error ? "error" : "ok", error ? error.message : id ? "Assignment berhasil diperbarui" : "Assignment berhasil ditambahkan");
}

export async function deleteAssignment(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const supabase = await createClient();
  await supabase.from("assignments").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  go(`/admin/courses/${courseId}/assignments`, "ok", "Assignment berhasil dihapus");
}

export async function gradeSubmission(fd: FormData) {
  const { user } = await requireRole([...STAFF]);
  const back = str(fd, "back");
  const max = num(fd, "max_score", 100);
  const score = num(fd, "score", -1);
  if (score < 0 || score > max) go(back, "error", `Nilai harus antara 0 dan ${max}.`);
  const supabase = await createClient();
  const { error } = await supabase
    .from("assignment_submissions")
    .update({ score, feedback: opt(fd, "feedback"), status: "graded", graded_at: new Date().toISOString(), graded_by: user.id })
    .eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  go(back, error ? "error" : "ok", error ? error.message : "Nilai tersimpan. Peserta sudah diberi notifikasi.");
}

export async function saveQuiz(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const id = str(fd, "id");
  const title = str(fd, "title");
  const listPath = `/admin/courses/${courseId}/quizzes`;
  if (!title) go(id ? `${listPath}/${id}` : listPath, "error", "Judul wajib diisi.");
  const supabase = await createClient();
  const row = {
    course_id: courseId,
    title,
    kind: str(fd, "kind") || "quiz",
    description: opt(fd, "description"),
    time_limit_minutes: Math.max(1, Math.round(num(fd, "time_limit_minutes", 30))),
    passing_score: Math.min(100, Math.max(0, Math.round(num(fd, "passing_score", 70)))),
    due_at: fromLocalInput(fd.get("due_at")),
    is_published: fd.get("is_published") === "on",
  };
  const { data, error } = id
    ? await supabase.from("quizzes").update(row).eq("id", id).select("id").single()
    : await supabase.from("quizzes").insert(row).select("id").single();
  revalidatePath("/", "layout");
  if (error || !data) go(id ? `${listPath}/${id}` : listPath, "error", error?.code === "23505" ? "Course ini sudah punya Pre-test atau Post-test dengan jenis tersebut." : (error?.message ?? "Gagal menyimpan."));
  go(`${listPath}/${data!.id}`, "ok", id ? "Quiz berhasil diperbarui" : "Quiz berhasil ditambahkan");
}

export async function deleteQuiz(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const supabase = await createClient();
  await supabase.from("quizzes").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  go(`/admin/courses/${courseId}/quizzes`, "ok", "Quiz berhasil dihapus");
}

export async function saveQuestion(fd: FormData) {
  await requireRole([...STAFF]);
  const back = str(fd, "back");
  const quizId = str(fd, "quiz_id");
  const id = str(fd, "id");
  const question = str(fd, "question");
  const options = fd.getAll("options").map((o) => String(o).trim()).filter(Boolean);
  const correct = num(fd, "correct", -1);
  if (!question || options.length < 2) go(back, "error", "Soal butuh teks dan minimal dua pilihan jawaban.");
  if (correct < 0 || correct >= options.length) go(back, "error", "Pilih jawaban benar di antara pilihan yang terisi.");
  const supabase = await createClient();
  let questionId = id;
  if (id) {
    await supabase.from("quiz_questions").update({ question, options, points: Math.max(1, num(fd, "points", 1)) }).eq("id", id);
  } else {
    const { count } = await supabase.from("quiz_questions").select("id", { count: "exact", head: true }).eq("quiz_id", quizId);
    const { data } = await supabase
      .from("quiz_questions")
      .insert({ quiz_id: quizId, question, options, points: Math.max(1, num(fd, "points", 1)), position: (count ?? 0) + 1 })
      .select("id")
      .single();
    questionId = data?.id ?? "";
  }
  if (questionId) await supabase.from("quiz_answer_keys").upsert({ question_id: questionId, correct_option: correct });
  revalidatePath(back);
  go(back, "ok", id ? "Soal berhasil diperbarui" : "Soal berhasil ditambahkan");
}

export async function deleteQuestion(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("quiz_questions").delete().eq("id", str(fd, "id"));
  revalidatePath(str(fd, "back"));
}

export async function enrollLearner(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const back = `/admin/courses/${courseId}/learners`;
  const userId = str(fd, "user_id");
  if (!userId) go(back, "error", "Pilih peserta.");
  const supabase = await createClient();
  const { error } = await supabase.from("enrollments").upsert({ course_id: courseId, user_id: userId }, { onConflict: "user_id,course_id" });
  revalidatePath("/", "layout");
  go(back, error ? "error" : "ok", error ? error.message : "Peserta berhasil didaftarkan");
}

export async function removeEnrollment(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("enrollments").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
}

export async function decideRequest(fd: FormData) {
  const { user } = await requireRole([...STAFF]);
  const back = `/admin/courses/${str(fd, "course_id")}/requests`;
  const status = str(fd, "decision") === "approved" ? "approved" : "rejected";
  const supabase = await createClient();
  const { error } = await supabase
    .from("enrollment_requests")
    .update({ status, decided_at: new Date().toISOString(), decided_by: user.id })
    .eq("id", str(fd, "id"))
    .eq("status", "pending");
  revalidatePath("/", "layout");
  if (error) flash(back, "error", "Gagal memproses permintaan", "Coba lagi beberapa saat lagi.");
  flash(back, "ok", status === "approved" ? "Permintaan disetujui" : "Permintaan ditolak", "Peserta sudah diberi notifikasi.");
}

export async function deleteReview(fd: FormData) {
  await requireRole([...STAFF]);
  const back = `/admin/courses/${str(fd, "course_id")}/feedback`;
  const supabase = await createClient();
  const { error } = await supabase.from("course_reviews").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  if (error) flash(back, "error", "Gagal menghapus ulasan", "Coba lagi beberapa saat lagi.");
  flash(back, "ok", "Ulasan dihapus");
}
