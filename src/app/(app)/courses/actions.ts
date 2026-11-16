"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { flash } from "@/lib/flash";
import { requireUser } from "@/lib/auth";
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
  if (done && course && before !== "completed" && (await enrollment()) === "completed") redirect(`/courses/${course.slug}/selesai`);
  if (next) redirect(next);
}
