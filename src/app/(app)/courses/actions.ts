"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/ui/Form";
import { flash } from "@/lib/flash";
import { requireUser } from "@/lib/auth";
import { getCourseTests } from "@/lib/data/course-flow";
import { createClient } from "@/lib/supabase/server";

export async function enroll(formData: FormData) {
  const { user } = await requireUser();
  const courseId = String(formData.get("course_id"));
  const slug = String(formData.get("slug"));
  const supabase = await createClient();
  const { error } = await supabase
    .from("enrollments")
    .upsert({ user_id: user.id, course_id: courseId, last_accessed_at: new Date().toISOString() }, { onConflict: "user_id,course_id" });
  if (error) flash(`/courses/${slug}`, "error", "Gagal mendaftar course", "Coba lagi beberapa saat lagi.");
  revalidatePath("/", "layout");
  flash(`/courses/${slug}`, "ok", "Berhasil mendaftar course", "Selamat belajar!");
}

export async function unenroll(formData: FormData) {
  const { user } = await requireUser();
  const courseId = String(formData.get("course_id"));
  const supabase = await createClient();
  await supabase.from("enrollments").delete().eq("user_id", user.id).eq("course_id", courseId);
  revalidatePath("/", "layout");
  redirect("/my-learning");
}

export async function toggleFavorite(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("enrollment_id"));
  const value = formData.get("value") === "true";
  const supabase = await createClient();
  await supabase.from("enrollments").update({ is_favorite: value }).eq("id", id).eq("user_id", user.id);
  revalidatePath("/my-learning");
}

export async function setLessonComplete(formData: FormData) {
  const { user } = await requireUser();
  const lessonId = String(formData.get("lesson_id"));
  const done = formData.get("done") === "true";
  const next = String(formData.get("next") ?? "");
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons").select("module:modules(course:courses(id, slug))").eq("id", lessonId).maybeSingle();
  const course = (lesson?.module as unknown as { course: { id: string; slug: string } | null } | null)?.course;
  const enrollment = async () =>
    course ? (await supabase.from("enrollments").select("status").eq("user_id", user.id).eq("course_id", course.id).maybeSingle()).data?.status : undefined;
  const before = await enrollment();
  if (done) {
    await supabase.from("lesson_progress").upsert({ user_id: user.id, lesson_id: lessonId }, { onConflict: "user_id,lesson_id" });
  } else {
    await supabase.from("lesson_progress").delete().eq("user_id", user.id).eq("lesson_id", lessonId);
  }
  revalidatePath("/", "layout");
  const after = await enrollment();
  if (done && course && before !== "completed" && after === "completed") redirect(`/courses/${course.slug}/selesai`);
  if (done && course && after !== "completed") {
    const { post } = await getCourseTests(course.id, user.id);
    if (post && !post.passed) {
      const { data: open } = await supabase.rpc("quiz_is_open", { p_quiz: post.id });
      if (open) flash(`/quizzes/${post.id}`, "ok", "Semua materi selesai", "Lanjutkan dengan post-test untuk menyelesaikan course.");
    }
  }
  if (next) redirect(next);
}

export async function requestAccess(formData: FormData) {
  const { user } = await requireUser();
  const courseId = String(formData.get("course_id"));
  const slug = String(formData.get("slug"));
  const supabase = await createClient();
  const { data: again } = await supabase
    .from("enrollment_requests")
    .update({ status: "pending", requested_at: new Date().toISOString(), decided_at: null, decided_by: null })
    .eq("user_id", user.id)
    .eq("course_id", courseId)
    .eq("status", "rejected")
    .select("id");
  const { error } = again?.length ? { error: null } : await supabase.from("enrollment_requests").insert({ user_id: user.id, course_id: courseId });
  if (error) flash(`/courses/${slug}`, "error", "Gagal mengirim permintaan", "Coba lagi beberapa saat lagi.");
  revalidatePath("/", "layout");
  flash(`/courses/${slug}`, "ok", "Permintaan terkirim", "Kamu akan mendapat notifikasi setelah admin memprosesnya.");
}

export async function cancelRequest(formData: FormData) {
  const { user } = await requireUser();
  const courseId = String(formData.get("course_id"));
  const slug = String(formData.get("slug"));
  const supabase = await createClient();
  await supabase.from("enrollment_requests").delete().eq("user_id", user.id).eq("course_id", courseId).eq("status", "pending");
  revalidatePath("/", "layout");
  flash(`/courses/${slug}`, "ok", "Permintaan dibatalkan");
}

const score = (fd: FormData, key: string) => {
  const n = Number(fd.get(key));
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
};
const note = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim().slice(0, 1000) || null;

export async function saveReview(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireUser();
  const courseId = String(formData.get("course_id"));
  const slug = String(formData.get("slug"));
  const rating = score(formData, "rating");
  if (!rating) return { fields: { rating: "Pilih rating 1 sampai 5." }, nonce: Date.now() };
  const supabase = await createClient();
  const { error } = await supabase
    .from("course_reviews")
    .upsert({ user_id: user.id, course_id: courseId, rating, comment: note(formData, "comment") }, { onConflict: "user_id,course_id" });
  if (error) return { error: "Ulasan belum tersimpan. Coba lagi.", nonce: Date.now() };
  revalidatePath(`/courses/${slug}`);
  flash(`/courses/${slug}`, "ok", "Ulasan tersimpan", "Terima kasih atas ulasanmu.");
}

export async function saveFeedback(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireUser();
  const courseId = String(formData.get("course_id"));
  const slug = String(formData.get("slug"));
  const material = score(formData, "material_score");
  const instructor = score(formData, "instructor_score");
  const fields: Record<string, string> = {};
  if (!material) fields.material_score = "Pilih nilai materi.";
  if (!instructor) fields.instructor_score = "Pilih nilai instruktur.";
  if (Object.keys(fields).length) return { fields, nonce: Date.now() };
  const supabase = await createClient();
  const { error } = await supabase
    .from("course_feedback")
    .upsert(
      { user_id: user.id, course_id: courseId, material_score: material, instructor_score: instructor, suggestion: note(formData, "suggestion") },
      { onConflict: "user_id,course_id" },
    );
  if (error) return { error: "Feedback belum terkirim. Coba lagi.", nonce: Date.now() };
  revalidatePath(`/courses/${slug}`);
  flash(`/courses/${slug}`, "ok", "Feedback terkirim", "Masukanmu membantu kami memperbaiki course ini.");
}
